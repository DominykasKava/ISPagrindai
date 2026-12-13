using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parktronikai.Api.Data;
using Parktronikai.Api.Models;

namespace Parktronikai.Api.Controllers;

public record UzklausosSprendimas(bool Patvirtinti, string? Administratoriaus_komentaras);

public record AutomobiliuSprendimas(bool Patvirtinti, string? Administratoriaus_komentaras, List<int>? Atmesti_automobiliai);

// Administravimas: užklausų peržiūra ir aikštelių registravimo užklausų tvirtinimas.
// Automobilių užklausų tvirtinimą realizuos Dominykas.
[ApiController]
[Route("api/uzklausos")]
[Authorize(Roles = Roles.AdministratoriusVardas)]
public class UzklausosController : ControllerBase
{
    private readonly AppDbContext db;
    public UzklausosController(AppDbContext db) { this.db = db; }

    // Peržiūrėti užklausas (2.2.27): abiejų tipų užklausų sąrašas (filtras pagal naudotoją – ?naudotojas=id)
    [HttpGet]
    public async Task<IActionResult> GetAll(int? naudotojas)
    {
        var aiksteliu = await (from u in db.Aiksteles_registravimo_uzklausa
                               join n in db.Naudotojas on u.fk_Naudotojasid_Naudotojas equals n.id_Naudotojas
                               join a in db.Privati_aikstele on u.fk_Privati_aiksteleid_Privati_aikstele equals a.id_Privati_aikstele
                               where naudotojas == null || u.fk_Naudotojasid_Naudotojas == naudotojas
                               select new
                               {
                                   Tipas = "aikstele",
                                   Id = u.id_Aiksteles_registravimo_uzklausa,
                                   n.id_Naudotojas, Naudotojas = n.Vardas + " " + n.Pavarde,
                                   Aikstele = a.Pavadinimas, u.Pateikimo_data, u.Busena,
                                   Automobiliu_sk = 0
                               }).ToListAsync();

        var automobiliu = await (from u in db.Automobilio_registravimo_uzklausa
                                 join n in db.Naudotojas on u.fk_Naudotojasid_Naudotojas equals n.id_Naudotojas
                                 join a in db.Privati_aikstele on u.fk_Privati_aiksteleid_Privati_aikstele equals a.id_Privati_aikstele
                                 where naudotojas == null || u.fk_Naudotojasid_Naudotojas == naudotojas
                                 select new { u, n, a }).ToListAsync();
        var uzklIds = automobiliu.Select(x => x.u.id_Automobilio_registravimo_uzklausa).ToList();
        var auto = await db.Uzklausos_automobilis.Where(x => uzklIds.Contains(x.fk_Automobilio_registravimo_uzklausa)).ToListAsync();

        var automobiliuSarasas = automobiliu.Select(x =>
        {
            var mano = auto.Where(a => a.fk_Automobilio_registravimo_uzklausa == x.u.id_Automobilio_registravimo_uzklausa).ToList();
            return new
            {
                Tipas = "automobiliai",
                Id = x.u.id_Automobilio_registravimo_uzklausa,
                x.n.id_Naudotojas, Naudotojas = x.n.Vardas + " " + x.n.Pavarde,
                Aikstele = x.a.Pavadinimas, x.u.Pateikimo_data, Busena = BendraBusena(mano),
                Automobiliu_sk = mano.Count
            };
        });

        var visos = aiksteliu.Concat(automobiliuSarasas).OrderByDescending(x => x.Pateikimo_data).ToList();
        return Ok(visos);
    }

    // Aikštelės registravimo užklausos informacija
    [HttpGet("aikstele/{id:int}")]
    public async Task<IActionResult> GetAikstele(int id)
    {
        var r = await (from u in db.Aiksteles_registravimo_uzklausa
                       join n in db.Naudotojas on u.fk_Naudotojasid_Naudotojas equals n.id_Naudotojas
                       join a in db.Privati_aikstele on u.fk_Privati_aiksteleid_Privati_aikstele equals a.id_Privati_aikstele
                       where u.id_Aiksteles_registravimo_uzklausa == id
                       select new { Uzklausa = u, Naudotojas = n.Vardas + " " + n.Pavarde, Aikstele = a }).FirstOrDefaultAsync();
        if (r == null) return NotFound(new { message = "Užklausa nerasta." });
        return Ok(r);
    }

    // Automobilių registravimo užklausos informacija su automobiliais
    [HttpGet("automobiliai/{id:int}")]
    public async Task<IActionResult> GetAutomobiliai(int id)
    {
        var r = await (from u in db.Automobilio_registravimo_uzklausa
                       join n in db.Naudotojas on u.fk_Naudotojasid_Naudotojas equals n.id_Naudotojas
                       join a in db.Privati_aikstele on u.fk_Privati_aiksteleid_Privati_aikstele equals a.id_Privati_aikstele
                       where u.id_Automobilio_registravimo_uzklausa == id
                       select new { Uzklausa = u, Naudotojas = n.Vardas + " " + n.Pavarde, Aikstele = a }).FirstOrDefaultAsync();
        if (r == null) return NotFound(new { message = "Užklausa nerasta." });
        var auto = await db.Uzklausos_automobilis.Where(x => x.fk_Automobilio_registravimo_uzklausa == id)
            .OrderBy(x => x.Valstybinis_numeris).ToListAsync();
        return Ok(new { r.Uzklausa, r.Naudotojas, r.Aikstele, Automobiliai = auto });
    }

    // Patvirtinti / atmesti aikštelės registravimo užklausą (2.2.28)
    [HttpPost("aikstele/{id:int}/sprendimas")]
    public async Task<IActionResult> Sprendimas(int id, UzklausosSprendimas d)
    {
        var u = await db.Aiksteles_registravimo_uzklausa.FindAsync(id);
        if (u == null) return NotFound(new { message = "Užklausa nerasta." });
        if (u.Busena != Busenos.Laukiama) return BadRequest(new { message = "Ši užklausa jau išnagrinėta." });
        var komentaras = string.IsNullOrWhiteSpace(d.Administratoriaus_komentaras) ? null : d.Administratoriaus_komentaras.Trim();
        if (komentaras?.Length > 255) return BadRequest(new { message = "Komentaras per ilgas (daugiausia 255 simboliai)." });

        u.Busena = d.Patvirtinti ? Busenos.Patvirtinta : Busenos.Atmesta;
        u.Patvirtinimo_data = Pagalba.Siandien();
        u.Administratoriaus_komentaras = komentaras;

        // Aikštelės savininkui sukuriamas pranešimas apie sprendimą
        var aikstele = await db.Privati_aikstele.FindAsync(u.fk_Privati_aiksteleid_Privati_aikstele);
        var p = new Pranesimas
        {
            Tema = d.Patvirtinti ? "Aikštelės registravimo užklausa patvirtinta" : "Aikštelės registravimo užklausa atmesta",
            Tekstas = $"Aikštelės „{aikstele?.Pavadinimas}“ registravimo užklausa " + (d.Patvirtinti ? "patvirtinta." : "nepatvirtinta.")
                      + (komentaras != null ? " Komentaras: " + komentaras : ""),
            Issiuntimo_data = Pagalba.Siandien()
        };
        if (p.Tekstas.Length > 255) p.Tekstas = p.Tekstas[..255];
        db.Pranesimas.Add(p);
        await db.SaveChangesAsync();
        db.Pranesimo_gavejas.Add(new Pranesimo_gavejas
        {
            Perskaitytas = false,
            fk_Pranesimasid_Pranesimas = p.id_Pranesimas,
            fk_Naudotojasid_Naudotojas = u.fk_Naudotojasid_Naudotojas
        });
        await db.SaveChangesAsync();

        return Ok(new { message = d.Patvirtinti ? "Užklausa patvirtinta." : "Užklausa atmesta." });
    }
    
    // Patvirtinti / atmesti automobilių registravimo užklausą.
    // Patvirtinus: laukiantys automobiliai tampa leidžiami, sumažinamas laisvų vietų skaičius.
    // Pasirinktinai galima atmesti kai kuriuos automobilius (Atmesti_automobiliai).
    [HttpPost("automobiliai/{id:int}/sprendimas")]
    public async Task<IActionResult> AutomobiliuSprendimasPost(int id, AutomobiliuSprendimas d)
    {
        var u = await db.Automobilio_registravimo_uzklausa.FindAsync(id);
        if (u == null) return NotFound(new { message = "Užklausa nerasta." });

        var laukiantys = await db.Uzklausos_automobilis
            .Where(x => x.fk_Automobilio_registravimo_uzklausa == id && x.Busena == Busenos.Laukiama).ToListAsync();
        if (laukiantys.Count == 0) return BadRequest(new { message = "Ši užklausa jau išnagrinėta." });

        var komentaras = string.IsNullOrWhiteSpace(d.Administratoriaus_komentaras) ? null : d.Administratoriaus_komentaras.Trim();
        if (komentaras?.Length > 255) return BadRequest(new { message = "Komentaras per ilgas (daugiausia 255 simboliai)." });

        var aikstele = await db.Privati_aikstele.FindAsync(u.fk_Privati_aiksteleid_Privati_aikstele);
        if (aikstele == null) return NotFound(new { message = "Aikštelė nerasta." });

        var atmesti = d.Patvirtinti ? (d.Atmesti_automobiliai ?? new()) : laukiantys.Select(x => x.id_Uzklausos_automobilis).ToList();
        var tvirtinami = laukiantys.Where(x => !atmesti.Contains(x.id_Uzklausos_automobilis)).ToList();

        if (tvirtinami.Count > 0)
        {
            var laisvos = aikstele.Laisvu_vietu_skaicius ?? aikstele.Vietu_skaicius;
            if (laisvos < tvirtinami.Count)
                return BadRequest(new { message = $"Nepakanka laisvų vietų: reikia {tvirtinami.Count}, yra {laisvos}." });
            aikstele.Laisvu_vietu_skaicius = laisvos - tvirtinami.Count;
        }

        foreach (var a in laukiantys)
            a.Busena = tvirtinami.Contains(a) ? Busenos.Patvirtinta : Busenos.Atmesta;
        u.Administratoriaus_komentaras = komentaras;

        // Pranešimas savininkui
        var p = new Pranesimas
        {
            Tema = tvirtinami.Count > 0 ? "Automobilių registravimo užklausa patvirtinta" : "Automobilių registravimo užklausa atmesta",
            Tekstas = $"Aikštelė „{aikstele.Pavadinimas}“: patvirtinta automobilių – {tvirtinami.Count}, atmesta – {laukiantys.Count - tvirtinami.Count}."
                      + (komentaras != null ? " Komentaras: " + komentaras : ""),
            Issiuntimo_data = Pagalba.Siandien()
        };
        if (p.Tekstas.Length > 255) p.Tekstas = p.Tekstas[..255];
        db.Pranesimas.Add(p);
        await db.SaveChangesAsync();
        db.Pranesimo_gavejas.Add(new Pranesimo_gavejas
        {
            Perskaitytas = false,
            fk_Pranesimasid_Pranesimas = p.id_Pranesimas,
            fk_Naudotojasid_Naudotojas = u.fk_Naudotojasid_Naudotojas
        });
        await db.SaveChangesAsync();

        return Ok(new { message = tvirtinami.Count > 0 ? "Užklausa patvirtinta." : "Užklausa atmesta." });
    }

    // Automobilių užklausos būsena: kol yra laukiančių automobilių – Laukiama, kitaip Patvirtinta (jei bent vienas patvirtintas) arba Atmesta
    private static int BendraBusena(List<Uzklausos_automobilis> auto)
    {
        if (auto.Count == 0 || auto.Any(a => a.Busena == Busenos.Laukiama)) return Busenos.Laukiama;
        return auto.Any(a => a.Busena == Busenos.Patvirtinta) ? Busenos.Patvirtinta : Busenos.Atmesta;
    }
}
