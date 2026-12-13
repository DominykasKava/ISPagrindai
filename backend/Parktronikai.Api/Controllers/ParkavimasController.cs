using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parktronikai.Api.Data;
using Parktronikai.Api.Models;

namespace Parktronikai.Api.Controllers;

public record ParkavimoPasirinkimas(int? id_Parkavimo_zona, int? id_Transporto_priemone);

// Zonos pasirinkimas ir aktyvus parkavimas (laikmatis, užbaigimas).
// Patį apmokėjimą (PaySera / bankas) vykdo MokejimaiController.
[ApiController]
[Route("api/parkavimas")]
[Authorize]
public class ParkavimasController : ControllerBase
{
    private readonly AppDbContext db;
    public ParkavimasController(AppDbContext db) { this.db = db; }

    // Pasirinkti parkavimo zoną (2.2.7): ar galima parkuotis pasirinktu automobiliu
    [HttpPost("tikrinti")]
    public async Task<IActionResult> Tikrinti(ParkavimoPasirinkimas d)
    {
        var klaida = await Patikrinti(d);
        return klaida == null ? Ok(new { message = "Zona pasirinkta." }) : BadRequest(new { message = klaida });
    }

    // Aktyvuoti laikmatį (2.2.9): sukuriama aktyvi parkavimo sesija
    [HttpPost("pradeti")]
    public async Task<IActionResult> Pradeti(ParkavimoPasirinkimas d)
    {
        var klaida = await Patikrinti(d);
        if (klaida != null) return BadRequest(new { message = klaida });

        var s = new Parkavimo_sesija
        {
            Pradzia = Pagalba.Dabar(),
            Ar_aktyvi = true,
            fk_Parkavimo_zonaid_Parkavimo_zona = d.id_Parkavimo_zona!.Value,
            fk_Naudotojasid_Naudotojas = User.NaudotojoId(),
            fk_Transporto_priemoneid_Transporto_priemone = d.id_Transporto_priemone!.Value
        };
        db.Parkavimo_sesija.Add(s);
        await db.SaveChangesAsync();
        return Ok(new { s.id_Parkavimo_sesija });
    }

    // Naudotojo aktyvios sesijos (nuoroda į laikmatį vairuotojo pagrindiniame lange)
    [HttpGet("aktyvios")]
    public async Task<IActionResult> Aktyvios()
    {
        var id = User.NaudotojoId();
        var sesijos = await (from s in db.Parkavimo_sesija
                             join z in db.Parkavimo_zona on s.fk_Parkavimo_zonaid_Parkavimo_zona equals z.id_Parkavimo_zona
                             join t in db.Transporto_priemone on s.fk_Transporto_priemoneid_Transporto_priemone equals t.id_Transporto_priemone
                             where s.fk_Naudotojasid_Naudotojas == id && s.Ar_aktyvi
                             orderby s.Pradzia
                             select new { s.id_Parkavimo_sesija, s.Pradzia, z.Zonos_pavadinimas, t.Valstybinis_numeris })
                            .ToListAsync();
        return Ok(sesijos);
    }

    // Sesijos duomenys laikmačio langui. Serverio laikas grąžinamas, kad laikmatis nepriklausytų nuo kliento laikrodžio.
    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var duom = await Sesija(id);
        if (duom == null) return NotFound(new { message = "Parkavimo sesija nerasta." });
        return Ok(duom);
    }

    // Užbaigti parkavimą (2.2.10): apskaičiuojama suma ir sukuriamas neapmokėtas mokėjimas
    [HttpPost("{id:int}/uzbaigti")]
    public async Task<IActionResult> Uzbaigti(int id)
    {
        var s = await db.Parkavimo_sesija.FirstOrDefaultAsync(x => x.id_Parkavimo_sesija == id && x.fk_Naudotojasid_Naudotojas == User.NaudotojoId());
        if (s == null) return NotFound(new { message = "Parkavimo sesija nerasta." });
        if (!s.Ar_aktyvi) return BadRequest(new { message = "Šis parkavimas jau užbaigtas." });

        var z = await db.Parkavimo_zona.FindAsync(s.fk_Parkavimo_zonaid_Parkavimo_zona);
        var n = await db.Naudotojas.FindAsync(s.fk_Naudotojasid_Naudotojas);

        // 2 žingsnis: sustabdomas laikmatis ir apskaičiuojama suma
        s.Pabaiga = Pagalba.Dabar();
        s.Ar_aktyvi = false;
        s.Mokejimo_suma = await Suma(z!, s.Pradzia, s.Pabaiga.Value);

        db.Mokejimas.Add(new Mokejimas
        {
            // Stovėta tik nemokamu laiku (suma 0) – mokėti nereikia, mokėjimas iškart laikomas sumokėtu
            Ar_apmoketa = s.Mokejimo_suma == 0,
            Mokejimo_data = Pagalba.Siandien(),
            // Jei su paskyra susieta kortelė – automatinis nuskaitymas, kitu atveju PaySera
            Mokejimo_budas = string.IsNullOrEmpty(n!.Mokejimo_tokenas) ? MokejimoBudai.PaySera : MokejimoBudai.Susieta_kortele,
            fk_Parkavimo_sesijaid_Parkavimo_sesija = s.id_Parkavimo_sesija
        });
        await db.SaveChangesAsync();

        return Ok(await Sesija(id));
    }

    // Suma: apmokestinamos tik minutės, patenkančios į zonos apmokestinimo laikus (Apmokestinimo_laikas –
    // kuriomis savaitės dienomis ir valandomis taikomas mokestis). Jų trukmė suapvalinama AUKŠTYN iki zonos
    // intervalo (jei nenurodytas – iki minutės) × tarifas / 60 min. Nemokamu laiku – 0.
    private async Task<double> Suma(Parkavimo_zona z, DateTime pradzia, DateTime pabaiga)
    {
        var laikai = await db.Apmokestinimo_laikas
            .Where(l => l.fk_Parkavimo_zonaid_Parkavimo_zona == z.id_Parkavimo_zona).ToListAsync();
        var minutes = MokamosMinutes(laikai, pradzia, pabaiga);
        if (minutes <= 0) return 0;
        var intervalas = z.Skaiciuojama_intervalas_min is > 0 ? z.Skaiciuojama_intervalas_min.Value : 1;
        var intervalai = (int)Math.Ceiling(minutes / intervalas);
        return Math.Round(intervalai * intervalas * z.Tarifas_val / 60.0, 2, MidpointRounding.AwayFromZero);
    }

    // Kiek minučių laikotarpyje [nuo; iki] patenka į apmokestinimo laikus.
    // Diena: 1 – pirmadienis … 7 – sekmadienis (Savaites_diena); pabaiga 23:59 reiškia iki paros galo.
    private static double MokamosMinutes(List<Apmokestinimo_laikas> laikai, DateTime nuo, DateTime iki)
    {
        var intervalai = new List<(DateTime Nuo, DateTime Iki)>();
        for (var d = nuo.Date; d <= iki.Date; d = d.AddDays(1))
        {
            var diena = d.DayOfWeek == DayOfWeek.Sunday ? 7 : (int)d.DayOfWeek;
            foreach (var l in laikai.Where(x => x.Diena == diena))
            {
                var p = d + l.Pradzios_laikas.ToTimeSpan();
                var g = l.Pabaigos_laikas >= new TimeOnly(23, 59) ? d.AddDays(1) : d + l.Pabaigos_laikas.ToTimeSpan();
                var a = p > nuo ? p : nuo;
                var b = g < iki ? g : iki;
                if (b > a) intervalai.Add((a, b));
            }
        }
        // Persidengiantys laikai skaičiuojami vieną kartą
        double viso = 0;
        DateTime? pab = null;
        foreach (var (a, b) in intervalai.OrderBy(x => x.Nuo))
        {
            var pradzia = pab is DateTime pp && pp > a ? pp : a;
            if (b > pradzia) viso += (b - pradzia).TotalMinutes;
            if (pab == null || b > pab) pab = b;
        }
        return viso;
    }

    // Bendri patikrinimai prieš pradedant parkavimą
    private async Task<string?> Patikrinti(ParkavimoPasirinkimas d)
    {
        var naudotojoId = User.NaudotojoId();
        if (d.id_Parkavimo_zona == null) return "Nepasirinkta zona.";
        var z = await db.Parkavimo_zona.FindAsync(d.id_Parkavimo_zona.Value);
        if (z == null) return "Zona nerasta.";
        if (z.Ar_aktyvi != true) return "Zona neaktyvi – parkavimo pradėti negalima.";

        if (d.id_Transporto_priemone == null) return "Nepasirinktas automobilis.";
        var autoId = d.id_Transporto_priemone.Value;
        if (!await db.Naudotojo_transporto_priemone.AnyAsync(x => x.fk_Naudotojasid_Naudotojas == naudotojoId
                && x.fk_Transporto_priemoneid_Transporto_priemone == autoId))
            return "Automobilis nepriklauso jūsų paskyrai.";

        // Pasirinktas automobilis neturi aktyvių arba neapmokėtų parkavimų
        var aktyvus = await db.Parkavimo_sesija.AnyAsync(s => s.fk_Transporto_priemoneid_Transporto_priemone == autoId && s.Ar_aktyvi);
        var neapmoketas = await (from m in db.Mokejimas
                                 join s in db.Parkavimo_sesija on m.fk_Parkavimo_sesijaid_Parkavimo_sesija equals s.id_Parkavimo_sesija
                                 where s.fk_Transporto_priemoneid_Transporto_priemone == autoId && m.Ar_apmoketa != true
                                 select m).AnyAsync();
        if (aktyvus || neapmoketas)
            return "Su pasirinktu automobiliu yra aktyvus arba neapmokėtas parkavimas. Pasirinkite kitą automobilį.";
        return null;
    }

    private async Task<object?> Sesija(int id)
    {
        var naudotojoId = User.NaudotojoId();
        var r = await (from s in db.Parkavimo_sesija
                       join z in db.Parkavimo_zona on s.fk_Parkavimo_zonaid_Parkavimo_zona equals z.id_Parkavimo_zona
                       join t in db.Transporto_priemone on s.fk_Transporto_priemoneid_Transporto_priemone equals t.id_Transporto_priemone
                       where s.id_Parkavimo_sesija == id && s.fk_Naudotojasid_Naudotojas == naudotojoId
                       select new { s, z, t }).FirstOrDefaultAsync();
        if (r == null) return null;
        var m = await db.Mokejimas.FirstOrDefaultAsync(x => x.fk_Parkavimo_sesijaid_Parkavimo_sesija == id);
        var dabar = Pagalba.Dabar();
        return new
        {
            r.s.id_Parkavimo_sesija, r.s.Pradzia, r.s.Pabaiga, r.s.Mokejimo_suma, r.s.Ar_aktyvi,
            // Laikmačio langui: suma, jei parkavimas būtų užbaigtas dabar (skaičiuoja tik serveris)
            Preliminari_suma = r.s.Ar_aktyvi ? await Suma(r.z, r.s.Pradzia, dabar) : r.s.Mokejimo_suma,
            r.z.id_Parkavimo_zona, r.z.Zonos_pavadinimas, r.z.Tarifas_val, r.z.Skaiciuojama_intervalas_min,
            r.t.id_Transporto_priemone, r.t.Valstybinis_numeris, r.t.Marke, r.t.Modelis,
            Mokejimo_budas = m?.Mokejimo_budas,
            Ar_apmoketa = m?.Ar_apmoketa,
            Serverio_laikas = dabar
        };
    }
}
