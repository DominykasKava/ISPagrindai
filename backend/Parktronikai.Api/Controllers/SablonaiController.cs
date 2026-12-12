using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parktronikai.Api.Data;
using Parktronikai.Api.Models;

namespace Parktronikai.Api.Controllers;

public record SablonoDuomenys(string? Pavadinimas, string? Tipas, string? Aprasymas);

// Administravimas: pranešimų šablonų sąrašas, kūrimas, redagavimas, šalinimas.
// Šablono dizainą (Fono_spalva) ir pranešimų siuntimą realizuos Gustas.
[ApiController]
[Route("api/sablonai")]
[Authorize(Roles = Roles.AdministratoriusVardas)]
public class SablonaiController : ControllerBase
{
    private readonly AppDbContext db;
    public SablonaiController(AppDbContext db) { this.db = db; }

    [HttpGet]
    public async Task<IActionResult> GetAll() =>
        Ok(await db.Pranesimo_sablonas.OrderBy(s => s.Pavadinimas).ToListAsync());

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var s = await db.Pranesimo_sablonas.FindAsync(id);
        return s == null ? NotFound(new { message = "Šablonas nerastas." }) : Ok(s);
    }

    // Kurti pranešimų šabloną (2.2.24) – išsaugoma iškart, be dizaino žingsnio
    [HttpPost]
    public async Task<IActionResult> Post(SablonoDuomenys d)
    {
        var errors = await Validuoti(d, null);
        if (errors.Count > 0) return BadRequest(new { message = errors.Values.First(), errors });

        var s = new Pranesimo_sablonas
        {
            Sukurimo_data = Pagalba.Siandien(),
            fk_Naudotojasid_Naudotojas = User.NaudotojoId()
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

    private static void Priskirti(Pranesimo_sablonas s, SablonoDuomenys d)
    {
        s.Pavadinimas = d.Pavadinimas!.Trim();
        s.Tipas = string.IsNullOrWhiteSpace(d.Tipas) ? null : d.Tipas.Trim();
        s.Aprasymas = string.IsNullOrWhiteSpace(d.Aprasymas) ? null : d.Aprasymas.Trim();
    }
}
