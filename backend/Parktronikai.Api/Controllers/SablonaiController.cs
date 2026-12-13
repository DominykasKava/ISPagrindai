using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parktronikai.Api.Data;
using Parktronikai.Api.Models;

namespace Parktronikai.Api.Controllers;

public record SablonoDuomenys(string? Pavadinimas, string? Tipas, string? Aprasymas, string? Fono_spalva = null);
public record SablonoDizainas(string? Fono_spalva);

// Administravimas: pranešimų šablonų sąrašas, kūrimas (su dizaino žingsniu), redagavimas, šalinimas.
// Dizaino nustatymai DB saugomi tik Fono_spalva stulpelyje; galimi stiliai apibrėžti kode (Stiliai).
[ApiController]
[Route("api/sablonai")]
[Authorize(Roles = Roles.AdministratoriusVardas)]
public class SablonaiController : ControllerBase
{
    private readonly AppDbContext db;
    public SablonaiController(AppDbContext db) { this.db = db; }

    // Šablono stiliai (kaip prototipe Sabl_diz): Fono_spalva -> pavadinimas. Frontend'e – tas pats sąrašas (Sabl_diz.jsx STILIAI).
    public static readonly Dictionary<string, string> Stiliai = new(StringComparer.OrdinalIgnoreCase)
    {
        ["#D1ECF1"] = "Mėlynas (informacinis)",
        ["#D4EDDA"] = "Žalias (sėkmė, patvirtinimas)",
        ["#FFF3CD"] = "Gintarinis (priminimas, įspėjimas)",
        ["#F8D7DA"] = "Rausvas (skola, svarbus pranešimas)",
        ["#FFFFFF"] = "Paprastas (be spalvų)"
    };

    // Kurti šabloną, 1 žingsnis (2.2.24): tik patikrinami duomenys, išsaugoma patvirtinus dizainą (POST)
    [HttpPost("tikrinti")]
    public async Task<IActionResult> Tikrinti(SablonoDuomenys d)
    {
        var errors = await Validuoti(d, null);
        if (errors.Count > 0) return BadRequest(new { message = errors.Values.First(), errors });
        return Ok(new { message = "Duomenys teisingi. Pasirinkite šablono dizainą." });
    }

    // Keisti esamo šablono dizainą (Sabl_diz?id=)
    [HttpPut("{id:int}/dizainas")]
    public async Task<IActionResult> Dizainas(int id, SablonoDizainas d)
    {
        var s = await db.Pranesimo_sablonas.FindAsync(id);
        if (s == null) return NotFound(new { message = "Šablonas nerastas." });
        var klaida = TikrintiStiliu(d.Fono_spalva);
        if (klaida != null)
            return BadRequest(new { message = klaida, errors = new Dictionary<string, string> { ["Fono_spalva"] = klaida } });
        s.Fono_spalva = d.Fono_spalva!.ToUpperInvariant();
        await db.SaveChangesAsync();
        return Ok(new { message = "Šablono dizainas išsaugotas." });
    }

    [HttpGet]
    public async Task<IActionResult> GetAll() =>
        Ok(await db.Pranesimo_sablonas.OrderBy(s => s.Pavadinimas).ToListAsync());

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var s = await db.Pranesimo_sablonas.FindAsync(id);
        return s == null ? NotFound(new { message = "Šablonas nerastas." }) : Ok(s);
    }

    // Kurti pranešimų šabloną (2.2.24) – kviečiama patvirtinus šabloną dizaino lange; Fono_spalva neprivaloma
    [HttpPost]
    public async Task<IActionResult> Post(SablonoDuomenys d)
    {
        var errors = await Validuoti(d, null);
        if (d.Fono_spalva != null && TikrintiStiliu(d.Fono_spalva) is string k) errors["Fono_spalva"] = k;
        if (errors.Count > 0) return BadRequest(new { message = errors.Values.First(), errors });

        var s = new Pranesimo_sablonas
        {
            Sukurimo_data = Pagalba.Siandien(),
            fk_Naudotojasid_Naudotojas = User.NaudotojoId(),
            Fono_spalva = d.Fono_spalva?.ToUpperInvariant()
        };
        Priskirti(s, d);
        db.Pranesimo_sablonas.Add(s);
        await db.SaveChangesAsync();
        return Ok(new { message = "Šablonas sėkmingai sukurtas.", s.id_Pranesimo_sablonas });
    }

    // Redaguoti pranešimų šabloną (2.2.25)
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Put(int id, SablonoDuomenys d)
    {
        var s = await db.Pranesimo_sablonas.FindAsync(id);
        if (s == null) return NotFound(new { message = "Šablonas nerastas." });

        var errors = await Validuoti(d, id);
        if (errors.Count > 0) return BadRequest(new { message = "Neteisingi šablono duomenys.", errors });

        Priskirti(s, d);
        await db.SaveChangesAsync();
        return Ok(new { message = "Šablonas sėkmingai atnaujintas." });
    }

    // Šalinti pranešimų šabloną (2.2.26); su juo susijusių pranešimų FK tampa NULL
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var s = await db.Pranesimo_sablonas.FindAsync(id);
        if (s == null) return NotFound(new { message = "Šablonas nerastas." });
        db.Pranesimo_sablonas.Remove(s);
        await db.SaveChangesAsync();
        return Ok(new { message = "Šablonas sėkmingai pašalintas." });
    }

    // Privalomas pavadinimas, jis turi būti unikalus
    private async Task<Dictionary<string, string>> Validuoti(SablonoDuomenys d, int? id)
    {
        var e = new Dictionary<string, string>();
        var pav = (d.Pavadinimas ?? "").Trim();
        if (pav == "") e["Pavadinimas"] = "Užpildykite privalomus laukus.";
        else if (await db.Pranesimo_sablonas.AnyAsync(s => s.Pavadinimas == pav && s.id_Pranesimo_sablonas != id))
            e["Pavadinimas"] = "Šablonas tokiu pavadinimu jau egzistuoja – pavadinimas turi būti unikalus.";
        if (d.Aprasymas?.Length > 255) e["Aprasymas"] = "Aprašymas per ilgas (daugiausia 255 simboliai).";
        return e;
    }

    private static string? TikrintiStiliu(string? spalva) =>
        string.IsNullOrWhiteSpace(spalva) ? "Pasirinkite šablono stilių."
        : Stiliai.ContainsKey(spalva) ? null : "Pasirinktas netinkamas šablono stilius.";

    private static void Priskirti(Pranesimo_sablonas s, SablonoDuomenys d)
    {
        s.Pavadinimas = d.Pavadinimas!.Trim();
        s.Tipas = string.IsNullOrWhiteSpace(d.Tipas) ? null : d.Tipas.Trim();
        s.Aprasymas = string.IsNullOrWhiteSpace(d.Aprasymas) ? null : d.Aprasymas.Trim();
    }
}
