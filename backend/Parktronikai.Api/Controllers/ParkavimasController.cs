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

        s.Pabaiga = Pagalba.Dabar();
        s.Ar_aktyvi = false;
        s.Mokejimo_suma = Suma(s.Pradzia, s.Pabaiga.Value, z!.Tarifas_val, z.Skaiciuojama_intervalas_min);

        db.Mokejimas.Add(new Mokejimas
        {
            Ar_apmoketa = false,
            Mokejimo_data = Pagalba.Siandien(),
            // Jei su paskyra susieta kortelė – automatinis nuskaitymas, kitu atveju PaySera
            Mokejimo_budas = string.IsNullOrEmpty(n!.Mokejimo_tokenas) ? MokejimoBudai.PaySera : MokejimoBudai.Susieta_kortele,
            fk_Parkavimo_sesijaid_Parkavimo_sesija = s.id_Parkavimo_sesija
        });
        await db.SaveChangesAsync();

        return Ok(await Sesija(id));
    }

    // Suma: trukmė suapvalinama AUKŠTYN iki zonos intervalo (jei nenurodytas – iki minutės) × tarifas / 60 min.
    // Apmokestinimo laikas sumai neįtakoja (supaprastinimas).
    private static double Suma(DateTime pradzia, DateTime pabaiga, double tarifasVal, int? intervalasMin)
    {
        var intervalas = intervalasMin is > 0 ? intervalasMin.Value : 1;
        var minutes = Math.Max(0, (pabaiga - pradzia).TotalMinutes);
        var intervalai = Math.Max(1, (int)Math.Ceiling(minutes / intervalas));
        return Math.Round(intervalai * intervalas * tarifasVal / 60.0, 2, MidpointRounding.AwayFromZero);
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
        return new
        {
            r.s.id_Parkavimo_sesija, r.s.Pradzia, r.s.Pabaiga, r.s.Mokejimo_suma, r.s.Ar_aktyvi,
            r.z.id_Parkavimo_zona, r.z.Zonos_pavadinimas, r.z.Tarifas_val, r.z.Skaiciuojama_intervalas_min,
            r.t.id_Transporto_priemone, r.t.Valstybinis_numeris, r.t.Marke, r.t.Modelis,
            Mokejimo_budas = m?.Mokejimo_budas,
            Ar_apmoketa = m?.Ar_apmoketa,
            Serverio_laikas = Pagalba.Dabar()
        };
    }
}
