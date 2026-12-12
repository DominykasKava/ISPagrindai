using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parktronikai.Api.Data;
using Parktronikai.Api.Models;

namespace Parktronikai.Api.Controllers;

// Administravimas: ataskaitų generavimas pagal zonas
[ApiController]
[Route("api/ataskaitos")]
[Authorize(Roles = Roles.AdministratoriusVardas)]
public class AtaskaitosController : ControllerBase
{
    private readonly AppDbContext db;
    public AtaskaitosController(AppDbContext db) { this.db = db; }

    // Generuoti ataskaitą (2.2.22): parkavimų skaičius ir bendra suma pagal zonas,
    // imamos sesijos, kurių Pradzia patenka į laikotarpį [nuo; iki] (imtinai).
    [HttpGet]
    public async Task<IActionResult> Get(DateOnly? nuo, DateOnly? iki, int? zona)
    {
        if (nuo == null || iki == null)
            return BadRequest(new { message = "Neteisingi ataskaitos parametrai: nurodykite laikotarpį." });
        if (nuo > iki)
            return BadRequest(new { message = "Neteisingi ataskaitos parametrai: pradžios data vėlesnė už pabaigos datą." });

        var pradzia = nuo.Value.ToDateTime(TimeOnly.MinValue);
        var pabaiga = iki.Value.AddDays(1).ToDateTime(TimeOnly.MinValue);

        var zonos = await db.Parkavimo_zona.Where(z => zona == null || z.id_Parkavimo_zona == zona)
            .OrderBy(z => z.Zonos_pavadinimas).ToListAsync();
        var sesijos = await db.Parkavimo_sesija
            .Where(s => s.Pradzia >= pradzia && s.Pradzia < pabaiga && (zona == null || s.fk_Parkavimo_zonaid_Parkavimo_zona == zona))
            .ToListAsync();

        var eilutes = zonos.Select(z =>
        {
            var zs = sesijos.Where(s => s.fk_Parkavimo_zonaid_Parkavimo_zona == z.id_Parkavimo_zona).ToList();
            var baigtos = zs.Where(s => s.Pabaiga != null).ToList();
            return new
            {
                z.id_Parkavimo_zona,
                z.Zonos_pavadinimas,
                Parkavimu_skaicius = zs.Count,
                Bendra_suma = Math.Round(zs.Sum(s => s.Mokejimo_suma ?? 0), 2),
                Vid_trukme_min = baigtos.Count == 0 ? (double?)null
                    : Math.Round(baigtos.Average(s => (s.Pabaiga!.Value - s.Pradzia).TotalMinutes))
            };
        }).ToList();

        var visosBaigtos = sesijos.Where(s => s.Pabaiga != null).ToList();
        return Ok(new
        {
            Nuo = nuo, Iki = iki,
            Sugeneruota = Pagalba.Siandien(),
            Zonos = eilutes,
            Is_viso_parkavimu = eilutes.Sum(e => e.Parkavimu_skaicius),
            Is_viso_suma = Math.Round(eilutes.Sum(e => e.Bendra_suma), 2),
            Vid_trukme_min = visosBaigtos.Count == 0 ? (double?)null
                : Math.Round(visosBaigtos.Average(s => (s.Pabaiga!.Value - s.Pradzia).TotalMinutes))
        });
    }
}
