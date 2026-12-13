using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parktronikai.Api.Data;
using Parktronikai.Api.Models;

namespace Parktronikai.Api.Controllers;

public record AutomobilioDuomenys(
    int? id_Transporto_priemone, string? Valstybinis_numeris, string? Marke, string? Modelis,
    string? Transporto_priemones_tipas, string? Kuro_tipas);

public record PaskyrosRedagavimas(
    string? Vardas, string? Pavarde, string? El_pastas, string? Tel_numeris,
    List<AutomobilioDuomenys>? Automobiliai,
    string? Dabartinis_slaptazodis, string? Naujas_slaptazodis, string? Naujas_slaptazodis2);

public record SlaptazodzioPatvirtinimas(string? Slaptazodis);

// Klientų dalis: paskyros peržiūra, redagavimas, šalinimas
[ApiController]
[Route("api/paskyra")]
[Authorize]
public class PaskyraController : ControllerBase
{
    private readonly AppDbContext db;
    public PaskyraController(AppDbContext db) { this.db = db; }

    // Peržiūrėti paskyrą (2.2.4): naudotojo duomenys + jo transporto priemonės
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var id = User.NaudotojoId();
        var n = await db.Naudotojas.FindAsync(id);
        if (n == null) return NotFound(new { message = "Naudotojas nerastas." });

        var automobiliai = await Automobiliai(id);
        var aktyvi = await db.Parkavimo_sesija.AnyAsync(s => s.fk_Naudotojasid_Naudotojas == id && s.Ar_aktyvi);
        return Ok(new
        {
            n.id_Naudotojas, n.Vardas, n.Pavarde, n.El_pastas, n.Tel_numeris, n.Registracijos_data, n.Role,
            Kortele_susieta = !string.IsNullOrEmpty(n.Mokejimo_tokenas),
            Turi_aktyvia_sesija = aktyvi,
            Automobiliai = automobiliai
        });
    }

    // Redaguoti paskyrą (2.2.5)
    [HttpPut]
    public async Task<IActionResult> Put(PaskyrosRedagavimas d)
    {
        var id = User.NaudotojoId();
        var n = await db.Naudotojas.FindAsync(id);
        if (n == null) return NotFound(new { message = "Naudotojas nerastas." });

        var errors = new Dictionary<string, string>();
        var email = (d.El_pastas ?? "").Trim();
        if (string.IsNullOrWhiteSpace(d.Vardas)) errors["Vardas"] = "Šis laukas privalomas.";
        if (string.IsNullOrWhiteSpace(d.Pavarde)) errors["Pavarde"] = "Šis laukas privalomas.";
        if (email == "") errors["El_pastas"] = "Šis laukas privalomas.";
        else if (!Pagalba.TinkamasElPastas(email)) errors["El_pastas"] = "Neteisingas el. pašto formatas.";
        else if (await db.Naudotojas.AnyAsync(x => x.El_pastas == email && x.id_Naudotojas != id))
            errors["El_pastas"] = "Naudotojas su tokiu el. paštu jau egzistuoja.";

        // Slaptažodžio keitimas – tik įvedus dabartinį slaptažodį
        var keicia = !string.IsNullOrEmpty(d.Naujas_slaptazodis) || !string.IsNullOrEmpty(d.Naujas_slaptazodis2);
        if (keicia)
        {
            if (string.IsNullOrEmpty(d.Dabartinis_slaptazodis)) errors["Dabartinis_slaptazodis"] = "Įveskite dabartinį slaptažodį.";
            else if (!BCrypt.Net.BCrypt.Verify(d.Dabartinis_slaptazodis, n.Slaptazodis_hash)) errors["Dabartinis_slaptazodis"] = "Dabartinis slaptažodis neteisingas.";
            if (string.IsNullOrEmpty(d.Naujas_slaptazodis)) errors["Naujas_slaptazodis"] = "Įveskite naują slaptažodį.";
            else if (d.Naujas_slaptazodis.Length < 6) errors["Naujas_slaptazodis"] = "Slaptažodis turi būti bent 6 simbolių.";
            if (d.Naujas_slaptazodis != d.Naujas_slaptazodis2) errors["Naujas_slaptazodis2"] = "Slaptažodžiai nesutampa.";
        }

        // Automobiliai: tikrinami numeriai (laukų raktai: Automobiliai[0].Valstybinis_numeris ir t. t.)
        var naujiAuto = d.Automobiliai ?? new List<AutomobilioDuomenys>();
        var dabartiniai = await db.Naudotojo_transporto_priemone
            .Where(x => x.fk_Naudotojasid_Naudotojas == id)
            .Select(x => x.fk_Transporto_priemoneid_Transporto_priemone).ToListAsync();
        var matyti = new HashSet<string>();
        for (int i = 0; i < naujiAuto.Count; i++)
        {
            var a = naujiAuto[i];
            var key = $"Automobiliai[{i}].Valstybinis_numeris";
            var raktas = Numeriai.Raktas(a.Valstybinis_numeris);
            if (raktas == "") { errors[key] = "Įveskite valstybinį numerį."; continue; }
            if (!Numeriai.Tinkamas(raktas)) { errors[key] = Numeriai.FormatoKlaida; continue; }
            if (!matyti.Add(raktas)) { errors[key] = "Numeris kartojasi."; continue; }
            if (a.id_Transporto_priemone is int tid)
            {
                if (!dabartiniai.Contains(tid)) { errors[key] = "Automobilis nepriklauso jūsų paskyrai."; continue; }
                // Pakeistas numeris negali sutapti su kitu sistemoje esančiu automobiliu
                if (await db.Transporto_priemone.AnyAsync(t => t.Valstybinis_numeris.Replace(" ", "").Replace("-", "") == raktas
                        && t.id_Transporto_priemone != tid))
                    errors[key] = "Automobilis tokiu numeriu jau registruotas sistemoje.";
            }
        }
        // Šalinamas automobilis negali turėti aktyvaus parkavimo
        var paliekami = naujiAuto.Where(a => a.id_Transporto_priemone != null).Select(a => a.id_Transporto_priemone!.Value).ToList();
        var salinami = dabartiniai.Where(x => !paliekami.Contains(x)).ToList();
        if (salinami.Count > 0 && await db.Parkavimo_sesija.AnyAsync(s => s.Ar_aktyvi && s.fk_Naudotojasid_Naudotojas == id
                && salinami.Contains(s.fk_Transporto_priemoneid_Transporto_priemone)))
            errors["Automobiliai"] = "Negalima pašalinti automobilio, kuris šiuo metu parkuojamas.";

        if (errors.Count > 0)
            return BadRequest(new { message = "Pažymėtų laukų negalima išsaugoti.", errors });

        // Išsaugojimas
        n.Vardas = d.Vardas!.Trim();
        n.Pavarde = d.Pavarde!.Trim();
        n.El_pastas = email;
        n.Tel_numeris = Tuscias(d.Tel_numeris);
        if (keicia) n.Slaptazodis_hash = BCrypt.Net.BCrypt.HashPassword(d.Naujas_slaptazodis);

        // Pašalinti automobiliai – ištrinamas tik ryšys su naudotoju (automobilis lieka parkavimų istorijai)
        await db.Naudotojo_transporto_priemone
            .Where(x => x.fk_Naudotojasid_Naudotojas == id && salinami.Contains(x.fk_Transporto_priemoneid_Transporto_priemone))
            .ExecuteDeleteAsync();

        foreach (var a in naujiAuto)
        {
            var raktas = Numeriai.Raktas(a.Valstybinis_numeris);
            Transporto_priemone? tp;
            if (a.id_Transporto_priemone is int tid)
            {
                // Savo paskyros automobilis – atnaujinami visi duomenys
                tp = await db.Transporto_priemone.FindAsync(tid);
                if (tp == null) continue;
                tp.Valstybinis_numeris = Numeriai.Formatuoti(raktas);
                tp.Marke = Tuscias(a.Marke);
                tp.Modelis = Tuscias(a.Modelis);
                tp.Transporto_priemones_tipas = Tuscias(a.Transporto_priemones_tipas);
                tp.Kuro_tipas = Tuscias(a.Kuro_tipas);
            }
            else
            {
                // Naujas automobilis: jei toks numeris jau yra – susiejama su esamu (ryšys daug su daug).
                // Esamo automobilio duomenys nekeičiami (jie priklauso ir kitiems savininkams) – užpildomi tik tušti laukai.
                tp = await db.Transporto_priemone
                    .FirstOrDefaultAsync(t => t.Valstybinis_numeris.Replace(" ", "").Replace("-", "") == raktas);
                if (tp == null)
                {
                    tp = new Transporto_priemone { Valstybinis_numeris = Numeriai.Formatuoti(raktas) };
                    db.Transporto_priemone.Add(tp);
                }
                tp.Marke ??= Tuscias(a.Marke);
                tp.Modelis ??= Tuscias(a.Modelis);
                tp.Transporto_priemones_tipas ??= Tuscias(a.Transporto_priemones_tipas);
                tp.Kuro_tipas ??= Tuscias(a.Kuro_tipas);
            }
            await db.SaveChangesAsync();

            if (!await db.Naudotojo_transporto_priemone.AnyAsync(x => x.fk_Naudotojasid_Naudotojas == id
                    && x.fk_Transporto_priemoneid_Transporto_priemone == tp.id_Transporto_priemone))
            {
                db.Naudotojo_transporto_priemone.Add(new Naudotojo_transporto_priemone
                {
                    fk_Naudotojasid_Naudotojas = id,
                    fk_Transporto_priemoneid_Transporto_priemone = tp.id_Transporto_priemone
                });
            }
        }
        await db.SaveChangesAsync();
        return Ok(new { message = "Paskyros duomenys sėkmingai atnaujinti." + (keicia ? " Slaptažodis pakeistas." : "") });
    }

    // Šalinti paskyrą (2.2.6)
    [HttpPost("salinti")]
    public async Task<IActionResult> Delete(SlaptazodzioPatvirtinimas d)
    {
        var id = User.NaudotojoId();
        var n = await db.Naudotojas.FindAsync(id);
        if (n == null) return NotFound(new { message = "Naudotojas nerastas." });

        if (await db.Parkavimo_sesija.AnyAsync(s => s.fk_Naudotojasid_Naudotojas == id && s.Ar_aktyvi))
            return BadRequest(new { message = "Paskyros pašalinti negalima, kol yra aktyvus parkavimas." });
        if (string.IsNullOrEmpty(d.Slaptazodis) || !BCrypt.Net.BCrypt.Verify(d.Slaptazodis, n.Slaptazodis_hash))
            return BadRequest(new { message = "Įvestas slaptažodis neteisingas.", errors = new { Slaptazodis = "Įvestas slaptažodis neteisingas." } });

        await db.TrintiNaudotojaAsync(id);
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return Ok(new { message = "Paskyra pašalinta." });
    }

    // Gauti pranešimai (pvz. aikštelės savininkui apie užklausos sprendimą – 2.2.28, administratoriaus pranešimai – 2.2.23)
    [HttpGet("pranesimai")]
    public async Task<IActionResult> Pranesimai()
    {
        var id = User.NaudotojoId();
        return Ok(await (from g in db.Pranesimo_gavejas
                         join p in db.Pranesimas on g.fk_Pranesimasid_Pranesimas equals p.id_Pranesimas
                         where g.fk_Naudotojasid_Naudotojas == id
                         orderby p.Issiuntimo_data descending, p.id_Pranesimas descending
                         select new { g.id_Pranesimo_gavejas, p.Tema, p.Tekstas, p.Issiuntimo_data, g.Perskaitytas, g.Perskaitymo_data })
                        .ToListAsync());
    }

    // Pažymėti savo pranešimą perskaitytu
    [HttpPost("pranesimai/{id:int}/perskaitytas")]
    public async Task<IActionResult> Perskaitytas(int id)
    {
        var g = await db.Pranesimo_gavejas.FirstOrDefaultAsync(x => x.id_Pranesimo_gavejas == id && x.fk_Naudotojasid_Naudotojas == User.NaudotojoId());
        if (g == null) return NotFound(new { message = "Pranešimas nerastas." });
        if (g.Perskaitytas != true)
        {
            g.Perskaitytas = true;
            g.Perskaitymo_data = Pagalba.Siandien();
            await db.SaveChangesAsync();
        }
        return Ok(new { message = "Pranešimas pažymėtas perskaitytu." });
    }

    private Task<List<Transporto_priemone>> Automobiliai(int naudotojoId) =>
        (from x in db.Naudotojo_transporto_priemone
         join t in db.Transporto_priemone on x.fk_Transporto_priemoneid_Transporto_priemone equals t.id_Transporto_priemone
         where x.fk_Naudotojasid_Naudotojas == naudotojoId
         orderby t.Valstybinis_numeris
         select t).ToListAsync();

    private static string? Tuscias(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();
}
