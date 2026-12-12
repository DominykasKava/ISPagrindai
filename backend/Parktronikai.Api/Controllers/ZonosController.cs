using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parktronikai.Api.Data;
using Parktronikai.Api.Models;

namespace Parktronikai.Api.Controllers;

// Parkavimo zonos: sąrašas, zonos informacija, šalinimas.
// Zonų pridėjimą / redagavimą su koordinatėmis realizuos Julius.
[ApiController]
[Route("api/zonos")]
[Authorize]
public class ZonosController : ControllerBase
{
    private readonly AppDbContext db;
    public ZonosController(AppDbContext db) { this.db = db; }

    // Zonų sąrašas (Vair_pagr, Zon_vald)
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var zonos = await db.Parkavimo_zona.OrderBy(z => z.Zonos_pavadinimas).ToListAsync();
        return Ok(zonos);
    }

    // Zonos informacija su apmokestinimo laikais (Zon_info)
    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var z = await db.Parkavimo_zona.FindAsync(id);
        if (z == null) return NotFound(new { message = "Zona nerasta." });

        var laikai = await (from l in db.Apmokestinimo_laikas
                            join d in db.Savaites_diena on l.Diena equals d.id_Savaites_diena
                            where l.fk_Parkavimo_zonaid_Parkavimo_zona == id
                            orderby l.Diena, l.Pradzios_laikas
                            select new { l.Diena, Dienos_pavadinimas = d.name, l.Pradzios_laikas, l.Pabaigos_laikas })
                           .ToListAsync();
        return Ok(new { Zona = z, Apmokestinimo_laikai = laikai });
    }

    // Šalinti zoną (2.2.21)
    [Authorize(Roles = Roles.AdministratoriusVardas)]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var z = await db.Parkavimo_zona.FindAsync(id);
        if (z == null) return NotFound(new { message = "Zona nerasta." });

        if (await db.Parkavimo_sesija.AnyAsync(s => s.fk_Parkavimo_zonaid_Parkavimo_zona == id && s.Ar_aktyvi))
            return BadRequest(new { message = "Zonos negalima pašalinti, joje yra aktyvių parkavimų." });

        // Užbaigtos zonos sesijos ir jų mokėjimai (FK be kaskados) trinami kartu su zona
        var sesijos = db.Parkavimo_sesija.Where(s => s.fk_Parkavimo_zonaid_Parkavimo_zona == id).Select(s => s.id_Parkavimo_sesija);
        await db.Mokejimas.Where(m => sesijos.Contains(m.fk_Parkavimo_sesijaid_Parkavimo_sesija)).ExecuteDeleteAsync();
        await db.Parkavimo_sesija.Where(s => s.fk_Parkavimo_zonaid_Parkavimo_zona == id).ExecuteDeleteAsync();
        // Koordinatės ir apmokestinimo laikai išsitrina kaskadiškai
        db.Parkavimo_zona.Remove(z);
        await db.SaveChangesAsync();
        return Ok(new { message = "Zona sėkmingai pašalinta." });
    }
}
