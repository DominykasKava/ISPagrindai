using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Parktronikai.Api.Data;
using Parktronikai.Api.Models;
using Tesseract;

namespace Parktronikai.Api.Controllers;

public record NumerioPatvirtinimas(string? Atpazinimo_id, string? Valstybinis_numeris);

// Atpažinti automobilio numerius ir duoti leidimą (2.2.8), Ivaz_tikr langas. Vykdo vairuotojas; pagal ataskaitą
// aikštelės savininkas paveldi vairuotojo, o administratorius – savininko galimybes, todėl leidžiama visoms rolėms.
// Eiga pagal sekos diagramą: 1) įkelta nuotrauka -> formato patikra -> numerio atpažinimas (Tesseract OCR);
// 2) vairuotojas patvirtina (ar pataiso) numerį -> paieška leidžiamų automobilių sąraše -> Ivaziavimo_irasas.
[ApiController]
[Route("api/ivaziavimai")]
[Authorize]
public class IvaziavimaiController : ControllerBase
{
    private const long MaksDydis = 10 * 1024 * 1024;
    private const string Raides = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    private const string NetinkamasFormatas = "Netinkamas nuotraukos formatas. Įkelkite JPG arba PNG failą.";

    // Atpažinimo rezultatas laukia vairuotojo patvirtinimo
    private record Atpazinimas(int Aikstele, int Naudotojas, string Kelias, string? Numeris, double? Patikimumas);

    private readonly AppDbContext db;
    private readonly IMemoryCache cache;
    private readonly IWebHostEnvironment env;
    private readonly ILogger<IvaziavimaiController> log;

    public IvaziavimaiController(AppDbContext db, IMemoryCache cache, IWebHostEnvironment env, ILogger<IvaziavimaiController> log)
    {
        this.db = db; this.cache = cache; this.env = env; this.log = log;
    }

    // Aikštelių sąrašas pasirinkimui: tik administratoriaus patvirtintos aikštelės
    [HttpGet("aiksteles")]
    public async Task<IActionResult> Aiksteles()
    {
        var aiksteles = await db.Privati_aikstele.OrderBy(a => a.Pavadinimas).ToListAsync();
        var patvirtintos = await PatvirtintuIds();
        return Ok(aiksteles.Where(a => patvirtintos.Contains(a.id_Privati_aikstele))
            .Select(a => new { a.id_Privati_aikstele, a.Pavadinimas, a.Adresas }));
    }

    // 1 žingsnis: įkelti nuotrauką, patikrinti formatą, atpažinti numerį (multipart/form-data)
    [HttpPost("atpazinti")]
    public async Task<IActionResult> Atpazinti([FromForm] int? fk_Privati_aiksteleid_Privati_aikstele, IFormFile? Nuotrauka)
    {
        var aiksteleId = fk_Privati_aiksteleid_Privati_aikstele ?? 0;
        if (!await db.Privati_aikstele.AnyAsync(a => a.id_Privati_aikstele == aiksteleId) || !(await PatvirtintuIds()).Contains(aiksteleId))
            return BadRequest(new { message = "Pasirinkite aikštelę.", errors = new Dictionary<string, string> { ["fk_Privati_aiksteleid_Privati_aikstele"] = "Aikštelė nerasta." } });
        if (Nuotrauka == null || Nuotrauka.Length == 0)
            return BadRequest(new { message = "Įkelkite automobilio nuotrauką." });
        if (Nuotrauka.Length > MaksDydis)
            return BadRequest(new { message = "Nuotrauka per didelė (daugiausia 10 MB)." });

        byte[] baitai;
        using (var ms = new MemoryStream())
        {
            await Nuotrauka.CopyToAsync(ms);
            baitai = ms.ToArray();
        }
        // Formatas tikrinamas pagal failo turinį, ne pavadinimą
        var pletinys = Formatas(baitai);
        if (pletinys == null) return BadRequest(new { message = NetinkamasFormatas });

        string? numeris;
        double? patikimumas;
        try
        {
            (numeris, patikimumas) = AtpazintiNumeri(baitai);
        }
        catch (FormatException)
        {
            return BadRequest(new { message = NetinkamasFormatas });
        }
        catch (Exception e)
        {
            log.LogError(e, "Tesseract OCR klaida");
            return StatusCode(500, new { message = "Numerio atpažinimo modulis (Tesseract) neveikia. Patikrinkite, ar yra tessdata/eng.traineddata." });
        }

        // Nuotrauka išsaugoma kaip seed.sql: uploads/ivaziavimai/<data>_<laikas>.<plėtinys>
        var kelias = await IssaugotiNuotrauka(baitai, pletinys);

        var id = Guid.NewGuid().ToString("N");
        cache.Set(Raktas(id), new Atpazinimas(aiksteleId, User.NaudotojoId(), kelias, numeris, patikimumas), TimeSpan.FromMinutes(30));

        return Ok(new
        {
            Atpazinimo_id = id,
            Atpazintas_numeris = numeris,
            Atpazinimo_patikimumas = patikimumas,
            message = numeris == null ? "Numerio atpažinti nepavyko – įveskite jį rankiniu būdu." : null
        });
    }

    // 2 žingsnis: patvirtintą numerį ieškoti leidžiamų automobilių sąraše ir užfiksuoti įvažiavimo bandymą
    [HttpPost]
    public async Task<IActionResult> Patvirtinti(NumerioPatvirtinimas d)
    {
        if (string.IsNullOrEmpty(d.Atpazinimo_id) || !cache.TryGetValue(Raktas(d.Atpazinimo_id), out Atpazinimas? a)
            || a == null || a.Naudotojas != User.NaudotojoId())
            return BadRequest(new { message = "Atpažinimo duomenys nebegalioja – įkelkite nuotrauką iš naujo." });

        var numeris = Normalizuoti(d.Valstybinis_numeris);
        if (numeris.Length == 0)
            return BadRequest(new { message = "Įveskite valstybinį numerį.", errors = new Dictionary<string, string> { ["Valstybinis_numeris"] = "Šis laukas privalomas." } });
        if (!Regex.IsMatch(numeris, "^[A-Z0-9]{2,10}$"))
            return BadRequest(new { message = "Neteisingas valstybinis numeris.", errors = new Dictionary<string, string> { ["Valstybinis_numeris"] = "Numerį gali sudaryti tik lotyniškos raidės ir skaitmenys (2–10 simbolių)." } });

        var aikstele = await db.Privati_aikstele.FindAsync(a.Aikstele);
        if (aikstele == null) return NotFound(new { message = "Aikštelė nerasta." });

        // Aikštelės leidžiamų automobilių sąrašas: patvirtinti Uzklausos_automobilis įrašai
        var leidimai = (await (from ua in db.Uzklausos_automobilis
                               join u in db.Automobilio_registravimo_uzklausa on ua.fk_Automobilio_registravimo_uzklausa equals u.id_Automobilio_registravimo_uzklausa
                               where u.fk_Privati_aiksteleid_Privati_aikstele == a.Aikstele && ua.Busena == Busenos.Patvirtinta
                               select new { ua.Valstybinis_numeris, ua.fk_Transporto_priemoneid_Transporto_priemone, u.Galioja_iki }).ToListAsync())
            .Where(x => Normalizuoti(x.Valstybinis_numeris) == numeris).ToList();
        var siandien = Pagalba.Siandien();
        var galiojantis = leidimai.FirstOrDefault(x => x.Galioja_iki == null || x.Galioja_iki >= siandien);
        var leista = galiojantis != null;
        var priezastis = leista ? "Automobilis yra aikštelės leidžiamų automobilių sąraše."
            : leidimai.Count > 0 ? $"Automobilio leidimas šiai aikštelei nebegalioja (galiojo iki {leidimai.Max(x => x.Galioja_iki):yyyy-MM-dd})."
            : "Automobilio nėra aikštelės leidžiamų automobilių sąraše.";

        // Transporto priemonė pagal numerį (jei sistemoje nėra – NULL)
        var tpId = await db.Transporto_priemone
            .Where(t => t.Valstybinis_numeris.Replace(" ", "").Replace("-", "") == numeris)
            .Select(t => (int?)t.id_Transporto_priemone).FirstOrDefaultAsync()
            ?? leidimai.Select(x => x.fk_Transporto_priemoneid_Transporto_priemone).FirstOrDefault(x => x != null);

        // Pataisius numerį rankiniu būdu OCR patikimumas jam nebetaikomas
        var pataisytas = numeris != Normalizuoti(a.Numeris);
        var irasas = new Ivaziavimo_irasas
        {
            Laikas = Pagalba.Dabar(),
            Nuotraukos_path = a.Kelias,
            Atpazintas_numeris = Formatuoti(numeris),
            Atpazinimo_patikimumas = pataisytas ? null : a.Patikimumas,
            Ar_leista_ivaziuoti = leista,
            fk_Privati_aiksteleid_Privati_aikstele = a.Aikstele,
            fk_Transporto_priemoneid_Transporto_priemone = tpId
        };
        db.Ivaziavimo_irasas.Add(irasas);
        await db.SaveChangesAsync();
        cache.Remove(Raktas(d.Atpazinimo_id));

        return Ok(new
        {
            irasas.id_Ivaziavimo_irasas,
            irasas.Atpazintas_numeris,
            irasas.Atpazinimo_patikimumas,
            irasas.Ar_leista_ivaziuoti,
            aikstele.Pavadinimas,
            Priezastis = priezastis
        });
    }

    private static string Raktas(string id) => "ivaziavimas:" + id;

    // Aikštelės, kurių paskutinė registravimo užklausa patvirtinta
    private async Task<HashSet<int>> PatvirtintuIds()
    {
        var uzklausos = await db.Aiksteles_registravimo_uzklausa.ToListAsync();
        return uzklausos.GroupBy(u => u.fk_Privati_aiksteleid_Privati_aikstele)
            .Where(g => g.OrderByDescending(u => u.id_Aiksteles_registravimo_uzklausa).First().Busena == Busenos.Patvirtinta)
            .Select(g => g.Key).ToHashSet();
    }

    // JPG / PNG atpažįstami pagal pirmuosius baitus
    private static string? Formatas(byte[] b)
    {
        if (b.Length > 3 && b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF) return ".jpg";
        if (b.Length > 8 && b[0] == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47) return ".png";
        return null;
    }

    private async Task<string> IssaugotiNuotrauka(byte[] baitai, string pletinys)
    {
        var katalogas = Path.Combine(env.ContentRootPath, "uploads", "ivaziavimai");
        Directory.CreateDirectory(katalogas);
        var vardas = Pagalba.Dabar().ToString("yyyy-MM-dd_HHmmss");
        var failas = vardas + pletinys;
        // Ta pačia sekunde įkeltos nuotraukos gauna priesagą _2, _3, ...
        for (var i = 2; System.IO.File.Exists(Path.Combine(katalogas, failas)); i++) failas = $"{vardas}_{i}{pletinys}";
        await System.IO.File.WriteAllBytesAsync(Path.Combine(katalogas, failas), baitai);
        return "uploads/ivaziavimai/" + failas;
    }

    // "lka-123 " -> "LKA123"
    private static string Normalizuoti(string? s) =>
        Regex.Replace((s ?? "").ToUpperInvariant(), @"[\s\-]", "");

    // "LKA123" -> "LKA 123" (Lietuvos numerio formatas, kaip DB)
    private static string Formatuoti(string n) =>
        Regex.IsMatch(n, "^[A-Z]{3}[0-9]{3}$") ? n[..3] + " " + n[3..] : n;

    // ---- Numerio atpažinimas (Tesseract OCR, veikia lokaliai) ----

    private record Kandidatas(string Numeris, double Patikimumas, int Balas);

    // Grąžina numerį ir patikimumą 0..1; (null, null), jei numerio nerasta. FormatException – paveikslėlio nepavyko nuskaityti.
    // Daroma keletas bandymų; laimi LT formato numeris, kurį rado daugiausia bandymų (po to – didžiausias patikimumas).
    private (string?, double?) AtpazintiNumeri(byte[] baitai)
    {
        Pix originalas;
        try { originalas = Pix.LoadFromMemory(baitai); }
        catch (Exception) { throw new FormatException(); }

        using var engine = new TesseractEngine(Path.Combine(env.ContentRootPath, "tessdata"), "eng", EngineMode.LstmOnly);
        engine.SetVariable("tessedit_char_whitelist", Raides + "0123456789 -");

        var visi = new List<Kandidatas>();
        using (originalas)
        using (var pilka = originalas.Depth == 32 ? originalas.ConvertRGBToGray() : originalas.Clone())
        {
            // Didelės nuotraukos sumažinamos, mažos – padidinamos
            var mastelis = pilka.Width > 2000 ? 2000f / pilka.Width : pilka.Width < 1000 ? 2f : 1f;
            using var vaizdas = mastelis == 1f ? pilka.Clone() : pilka.Scale(mastelis, mastelis);

            // 1) visa nuotrauka: išsibarstęs tekstas, automatinis maketas, viena eilutė (numerio iškarpa)
            foreach (var rezimas in new[] { PageSegMode.SparseText, PageSegMode.Auto, PageSegMode.SingleLine })
                visi.AddRange(Kandidatai(engine, vaizdas, rezimas));

            // 2) neradus patikimo numerio – pasukta nuotrauka (numeris fotografuotas kampu) ir dvispalviai vaizdai
            if (!visi.Any(k => k.Balas == 2 && k.Patikimumas >= 0.8))
                foreach (var laipsniai in new[] { 0, 8, -8, 15, -15 })
                {
                    using var pasuktas = laipsniai == 0 ? vaizdas.Clone()
                        : vaizdas.Rotate((float)(laipsniai * Math.PI / 180), RotationMethod.AreaMap, RotationFill.White);
                    if (laipsniai != 0) visi.AddRange(Kandidatai(engine, pasuktas, PageSegMode.SparseText));
                    // Dvispalvis vaizdas: Otsu (bendras kontrastas) ir Sauvola (prisitaiko prie vietinio apšvietimo, atspindžių)
                    using var otsu = pasuktas.BinarizeOtsuAdaptiveThreshold(pasuktas.Width / 4, pasuktas.Height / 4, 2, 2, 0.1f);
                    visi.AddRange(Kandidatai(engine, otsu, PageSegMode.SparseText));
                    using var sauvola = pasuktas.BinarizeSauvola(Math.Max(10, pasuktas.Width / 50), 0.35f, true);
                    visi.AddRange(Kandidatai(engine, sauvola, PageSegMode.SparseText));
                    // Tą patį LT numerį rado bent du bandymai – kiti kampai nebebandomi
                    if (visi.Where(k => k.Balas == 2).GroupBy(k => k.Numeris).Any(g => g.Count() >= 2)) break;
                }
        }

        var geriausias = visi.GroupBy(k => k.Numeris)
            .OrderByDescending(g => g.Max(k => k.Balas)).ThenByDescending(g => g.Count()).ThenByDescending(g => g.Max(k => k.Patikimumas))
            .FirstOrDefault();
        return geriausias == null ? (null, null) : (Formatuoti(geriausias.Key), Math.Round(geriausias.Max(k => k.Patikimumas), 2));
    }

    // Numerio kandidatai iš teksto eilučių ir iš greta esančių žodžių grupių.
    // Balas: 2 – LT formatas (ABC 123), 1 – kitas raidžių ir skaitmenų derinys.
    private static List<Kandidatas> Kandidatai(TesseractEngine engine, Pix vaizdas, PageSegMode rezimas)
    {
        var sarasas = new List<Kandidatas>();
        var zodziai = new List<(string Tekstas, Rect Ribos, double Patikimumas)>();
        using (var page = engine.Process(vaizdas, rezimas))
        using (var it = page.GetIterator())
        {
            it.Begin();
            do
            {
                if (it.IsAtBeginningOf(PageIteratorLevel.TextLine))
                    Prideti(sarasas, it.GetText(PageIteratorLevel.TextLine), it.GetConfidence(PageIteratorLevel.TextLine) / 100.0);
                var zodis = Normalizuoti(it.GetText(PageIteratorLevel.Word));
                if (zodis.Length > 0 && it.TryGetBoundingBox(PageIteratorLevel.Word, out var r))
                    zodziai.Add((zodis, r, it.GetConfidence(PageIteratorLevel.Word) / 100.0));
            } while (it.Next(PageIteratorLevel.Word));
        }

        // Tesseract numerį dažnai suskaido („EBO“ + „666“) – greta toje pačioje eilutėje esantys panašaus aukščio žodžiai sujungiami
        var grupes = new List<(string Tekstas, Rect Ribos, List<double> P)>();
        foreach (var z in zodziai.OrderBy(z => z.Ribos.X1))
        {
            var i = grupes.FindIndex(g =>
            {
                var h = Math.Max(g.Ribos.Height, z.Ribos.Height);
                var persidengia = Math.Min(g.Ribos.Y2, z.Ribos.Y2) - Math.Max(g.Ribos.Y1, z.Ribos.Y1);
                return persidengia > 0.5 * Math.Min(g.Ribos.Height, z.Ribos.Height)
                    && z.Ribos.X1 - g.Ribos.X2 < 1.5 * h && Math.Abs(g.Ribos.Height - z.Ribos.Height) < 0.5 * h;
            });
            if (i < 0) { grupes.Add((z.Tekstas, z.Ribos, new List<double> { z.Patikimumas })); continue; }
            var g = grupes[i];
            g.P.Add(z.Patikimumas);
            grupes[i] = (g.Tekstas + z.Tekstas, Rect.FromCoords(Math.Min(g.Ribos.X1, z.Ribos.X1), Math.Min(g.Ribos.Y1, z.Ribos.Y1),
                Math.Max(g.Ribos.X2, z.Ribos.X2), Math.Max(g.Ribos.Y2, z.Ribos.Y2)), g.P);
        }
        foreach (var g in grupes.Where(g => g.P.Count > 1)) Prideti(sarasas, g.Tekstas, g.P.Average());
        return sarasas;
    }

    private static void Prideti(List<Kandidatas> sarasas, string? tekstas, double patikimumas)
    {
        var t = Normalizuoti(tekstas);
        if (t.Length < 2) return;
        // Nepatikimas tekstas (dažniausiai fono triukšmas) atmetamas; tikram LT numeriui riba žemesnė
        var (lt, pataisyta) = LtNumeris(t);
        if (lt != null && patikimumas >= (pataisyta == 0 ? 0.3 : 0.5)) sarasas.Add(new(lt, patikimumas, 2));
        else if (lt == null && patikimumas >= 0.6 && Regex.IsMatch(t, "^(?=.*[A-Z])(?=.*[0-9])[A-Z0-9]{4,8}$")) sarasas.Add(new(t, patikimumas, 1));
    }

    // Ieško LT numerio (3 raidės + 3 skaitmenys); 6 simbolių eilutėje taiso panašius simbolius (0↔O, 1↔I, 8↔B ...).
    // Grąžina numerį ir pataisytų simbolių skaičių
    private static (string?, int) LtNumeris(string s)
    {
        var m = Regex.Match(s, "[A-Z]{3}[0-9]{3}");
        if (m.Success) return (m.Value, 0);
        if (s.StartsWith("LT") && s.Length == 8) s = s[2..]; // ES juostelė „LT“ prieš numerį
        if (s.Length != 6) return (null, 0);

        const string IRaide = "0125846", RaideIs = "OIZSBAG";
        const string ISkaitmeni = "OQDIZSBG", SkaitmuoIs = "00012586";
        var r = s.ToCharArray();
        var pataisyta = 0;
        for (var i = 0; i < 6; i++)
        {
            var j = i < 3 ? IRaide.IndexOf(r[i]) : ISkaitmeni.IndexOf(r[i]);
            if (j >= 0) { r[i] = i < 3 ? RaideIs[j] : SkaitmuoIs[j]; pataisyta++; }
        }
        var n = new string(r);
        // Daugiau nei 2 pataisyti simboliai – greičiausiai ne numeris (pvz., „SLSSSS“ -> „SLS555“)
        return pataisyta <= 2 && Regex.IsMatch(n, "^[A-Z]{3}[0-9]{3}$") ? (n, pataisyta) : (null, 0);
    }
}
