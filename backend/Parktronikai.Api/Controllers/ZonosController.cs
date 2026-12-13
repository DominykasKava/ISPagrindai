using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parktronikai.Api.Data;
using Parktronikai.Api.Models;

namespace Parktronikai.Api.Controllers;

public record ZonosKoordinateDto(double Platuma, double Ilguma);
public record ApmokestinimoLaikasDto(int Diena, TimeOnly? Pradzios_laikas, TimeOnly? Pabaigos_laikas);
public record ZonosDuomenys(
    string? Zonos_pavadinimas,
    string? Adresas,
    double? Tarifas_val,
    int? Skaiciuojama_intervalas_min,
    string? Mokejimo_gavejas,
    bool? Ar_aktyvi,
    List<ZonosKoordinateDto>? Koordinates,
    List<ApmokestinimoLaikasDto>? Apmokestinimo_laikai);

// Parkavimo zonos: sąrašas, žemėlapis, zonos informacija, pridėjimas (2.2.19), redagavimas (2.2.20), šalinimas (2.2.21).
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

    // Visos zonos su koordinatėmis, apmokestinimo laikais ir serverio laiku žemėlapiui (Vair_pagr, Zon_vald, Zon_kur, Zon_red)
    [HttpGet("zemelapis")]
    public async Task<IActionResult> Zemelapis()
    {
        var zonos = await db.Parkavimo_zona.OrderBy(z => z.Zonos_pavadinimas).ToListAsync();
        var koordinates = await db.Parkavimo_zonos_koordinate
            .OrderBy(k => k.fk_Parkavimo_zonaid_Parkavimo_zona)
            .ThenBy(k => k.Eiliskumo_numeris)
            .ToListAsync();
        var laikai = await db.Apmokestinimo_laikas
            .OrderBy(l => l.fk_Parkavimo_zonaid_Parkavimo_zona)
            .ThenBy(l => l.Diena)
            .ThenBy(l => l.Pradzios_laikas)
            .ToListAsync();

        var koordPagalZona = koordinates.GroupBy(k => k.fk_Parkavimo_zonaid_Parkavimo_zona)
            .ToDictionary(g => g.Key, g => g.Select(k => new { k.Eiliskumo_numeris, k.Platuma, k.Ilguma }).ToList());
        var laikaiPagalZona = laikai.GroupBy(l => l.fk_Parkavimo_zonaid_Parkavimo_zona)
            .ToDictionary(g => g.Key, g => g.Select(l => new { l.Diena, l.Pradzios_laikas, l.Pabaigos_laikas }).ToList());

        return Ok(new
        {
            Serverio_laikas = Pagalba.Dabar(),
            Zonos = zonos.Select(z => new
            {
                Zona = z,
                Koordinates = koordPagalZona.TryGetValue(z.id_Parkavimo_zona, out var k) ? k : [],
                Apmokestinimo_laikai = laikaiPagalZona.TryGetValue(z.id_Parkavimo_zona, out var l) ? l : []
            })
        });
    }

    // Zonos informacija su apmokestinimo laikais ir koordinatėmis (Zon_info, Zon_red)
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

        var koordinates = await db.Parkavimo_zonos_koordinate
            .Where(k => k.fk_Parkavimo_zonaid_Parkavimo_zona == id)
            .OrderBy(k => k.Eiliskumo_numeris)
            .Select(k => new { k.Eiliskumo_numeris, k.Platuma, k.Ilguma })
            .ToListAsync();

        return Ok(new { Zona = z, Apmokestinimo_laikai = laikai, Koordinates = koordinates });
    }

    // Pridėti zoną (2.2.19)
    [Authorize(Roles = Roles.AdministratoriusVardas)]
    [HttpPost]
    public async Task<IActionResult> Post(ZonosDuomenys d)
    {
        var (message, errors) = await ValiduotiAsync(d, null);
        if (errors.Count > 0) return BadRequest(new { message, errors });

        var z = new Parkavimo_zona();
        Priskirti(z, d);
        db.Parkavimo_zona.Add(z);
        await db.SaveChangesAsync();

        PridetiSusijusius(z.id_Parkavimo_zona, d);
        await db.SaveChangesAsync();

        return Ok(new { message = "Zona sėkmingai pridėta.", z.id_Parkavimo_zona });
    }

    // Redaguoti zoną (2.2.20)
    [Authorize(Roles = Roles.AdministratoriusVardas)]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Put(int id, ZonosDuomenys d)
    {
        var z = await db.Parkavimo_zona.FindAsync(id);
        if (z == null) return NotFound(new { message = "Zona nerasta." });

        var (message, errors) = await ValiduotiAsync(d, id);
        if (errors.Count > 0) return BadRequest(new { message, errors });

        await using var tx = await db.Database.BeginTransactionAsync();
        Priskirti(z, d);
        // Esamos koordinatės ir apmokestinimo laikai ištrinami ir įrašomi iš naujo
        await db.Parkavimo_zonos_koordinate.Where(k => k.fk_Parkavimo_zonaid_Parkavimo_zona == id).ExecuteDeleteAsync();
        await db.Apmokestinimo_laikas.Where(l => l.fk_Parkavimo_zonaid_Parkavimo_zona == id).ExecuteDeleteAsync();
        PridetiSusijusius(id, d);
        await db.SaveChangesAsync();
        await tx.CommitAsync();

        return Ok(new { message = "Zona sėkmingai atnaujinta.", z.id_Parkavimo_zona });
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

    private void Priskirti(Parkavimo_zona z, ZonosDuomenys d)
    {
        z.Zonos_pavadinimas = d.Zonos_pavadinimas!.Trim();
        z.Adresas = string.IsNullOrWhiteSpace(d.Adresas) ? null : d.Adresas.Trim();
        z.Tarifas_val = d.Tarifas_val!.Value;
        z.Skaiciuojama_intervalas_min = d.Skaiciuojama_intervalas_min;
        z.Mokejimo_gavejas = string.IsNullOrWhiteSpace(d.Mokejimo_gavejas) ? null : d.Mokejimo_gavejas.Trim();
        z.Ar_aktyvi = d.Ar_aktyvi ?? true;
    }

    private void PridetiSusijusius(int zonosId, ZonosDuomenys d)
    {
        for (var i = 0; i < d.Koordinates!.Count; i++)
        {
            db.Parkavimo_zonos_koordinate.Add(new Parkavimo_zonos_koordinate
            {
                Eiliskumo_numeris = i + 1,
                Platuma = Math.Round(d.Koordinates[i].Platuma, 6),
                Ilguma = Math.Round(d.Koordinates[i].Ilguma, 6),
                fk_Parkavimo_zonaid_Parkavimo_zona = zonosId
            });
        }

        if (d.Apmokestinimo_laikai == null) return;
        foreach (var l in d.Apmokestinimo_laikai)
        {
            db.Apmokestinimo_laikas.Add(new Apmokestinimo_laikas
            {
                Diena = l.Diena,
                Pradzios_laikas = l.Pradzios_laikas!.Value,
                Pabaigos_laikas = l.Pabaigos_laikas!.Value,
                fk_Parkavimo_zonaid_Parkavimo_zona = zonosId
            });
        }
    }

    private async Task<(string message, Dictionary<string, string> errors)> ValiduotiAsync(ZonosDuomenys d, int? redaguojamosId)
    {
        var e = new Dictionary<string, string>();

        if (string.IsNullOrWhiteSpace(d.Zonos_pavadinimas))
            e["Zonos_pavadinimas"] = "Šis laukas privalomas.";
        else if (d.Zonos_pavadinimas.Trim().Length > 255)
            e["Zonos_pavadinimas"] = "Pavadinimas negali būti ilgesnis nei 255 simboliai.";

        if (d.Tarifas_val == null)
            e["Tarifas_val"] = "Šis laukas privalomas.";
        else if (double.IsNaN(d.Tarifas_val.Value) || double.IsInfinity(d.Tarifas_val.Value) || d.Tarifas_val <= 0)
            e["Tarifas_val"] = "Tarifas turi būti didesnis už 0.";

        if (d.Skaiciuojama_intervalas_min != null && d.Skaiciuojama_intervalas_min < 1)
            e["Skaiciuojama_intervalas_min"] = "Skaičiuojamas intervalas turi būti bent 1 min.";

        // Koordinačių validacija (bent 3 taškai)
        if (d.Koordinates == null || d.Koordinates.Count < 3)
        {
            e["Koordinates"] = "Pažymėkite bent 3 zonos ribos taškus žemėlapyje.";
        }
        else if (d.Koordinates.Any(k =>
            double.IsNaN(k.Platuma) || double.IsInfinity(k.Platuma) || k.Platuma is < -90 or > 90 ||
            double.IsNaN(k.Ilguma) || double.IsInfinity(k.Ilguma) || k.Ilguma is < -180 or > 180))
        {
            e["Koordinates"] = "Netinkamos koordinačių reikšmės (platuma −90..90, ilguma −180..180).";
        }

        // Apmokestinimo laikų validacija
        if (d.Apmokestinimo_laikai != null)
        {
            foreach (var l in d.Apmokestinimo_laikai)
            {
                if (l.Diena is < 1 or > 7)
                {
                    e["Apmokestinimo_laikai"] = "Netinkama savaitės diena (turi būti 1–7).";
                    break;
                }
                if (l.Pradzios_laikas == null || l.Pabaigos_laikas == null)
                {
                    e["Apmokestinimo_laikai"] = "Nurodykite apmokestinimo pradžios ir pabaigos laiką.";
                    break;
                }
                if (l.Pradzios_laikas >= l.Pabaigos_laikas)
                {
                    e["Apmokestinimo_laikai"] = "Apmokestinimo pradžios laikas turi būti ankstesnis už pabaigos laiką.";
                    break;
                }
            }
        }

        // Tikrinama, ar zonos daugiakampis nesikerta su savimi ir kitomis zonomis
        if (!e.ContainsKey("Koordinates"))
        {
            var naujas = d.Koordinates!.Select(k => (x: k.Ilguma, y: k.Platuma)).ToList();
            if (DaugiakampisKertasiSuSavimi(naujas))
            {
                const string tekstas = "Netinkami duomenys: zonos ribos negali kirstis pačios su savimi.";
                e["Koordinates"] = tekstas;
                return (tekstas, e);
            }

            var kitosZonos = await db.Parkavimo_zona
                .Where(z => redaguojamosId == null || z.id_Parkavimo_zona != redaguojamosId)
                .Select(z => new { z.id_Parkavimo_zona, z.Zonos_pavadinimas })
                .ToListAsync();
            var kitosKoord = await db.Parkavimo_zonos_koordinate
                .Where(k => redaguojamosId == null || k.fk_Parkavimo_zonaid_Parkavimo_zona != redaguojamosId)
                .OrderBy(k => k.Eiliskumo_numeris)
                .ToListAsync();

            foreach (var kita in kitosZonos)
            {
                var poly = kitosKoord
                    .Where(k => k.fk_Parkavimo_zonaid_Parkavimo_zona == kita.id_Parkavimo_zona)
                    .Select(k => (x: k.Ilguma, y: k.Platuma))
                    .ToList();
                if (poly.Count >= 3 && DaugiakampiaiKertasi(naujas, poly))
                {
                    var tekstas = $"Netinkami duomenys: zonos ribos kertasi su „{kita.Zonos_pavadinimas}“.";
                    e["Koordinates"] = tekstas;
                    return (tekstas, e);
                }
            }
        }

        return ("Įvesti duomenys netinkami.", e);
    }

    // Ar daugiakampio kraštinės kertasi tarpusavyje arba plotas lygus nuliui
    private static bool DaugiakampisKertasiSuSavimi(List<(double x, double y)> poly)
    {
        const double eps = 1e-12;
        var n = poly.Count;
        for (var i = 0; i < n; i++)
        {
            var a1 = poly[i];
            var a2 = poly[(i + 1) % n];
            if (Math.Abs(a1.x - a2.x) <= eps && Math.Abs(a1.y - a2.y) <= eps) return true;
            for (var j = i + 2; j < n; j++)
            {
                if (i == 0 && j == n - 1) continue;
                var b1 = poly[j];
                var b2 = poly[(j + 1) % n];
                if (AtkarposKertasi(a1, a2, b1, b2)) return true;
            }
        }
        double plotas2 = 0;
        for (var i = 0; i < n; i++)
        {
            var p1 = poly[i];
            var p2 = poly[(i + 1) % n];
            plotas2 += p1.x * p2.y - p2.x * p1.y;
        }
        return Math.Abs(plotas2) <= eps;
    }

    // Ar du 2D daugiakampiai kertasi arba vienas yra kito viduje
    private static bool DaugiakampiaiKertasi(List<(double x, double y)> a, List<(double x, double y)> b)
    {
        for (var i = 0; i < a.Count; i++)
        {
            var a1 = a[i];
            var a2 = a[(i + 1) % a.Count];
            for (var j = 0; j < b.Count; j++)
            {
                var b1 = b[j];
                var b2 = b[(j + 1) % b.Count];
                if (AtkarposKertasi(a1, a2, b1, b2)) return true;
            }
        }
        return a.Any(p => TaskasViduje(p, b)) || b.Any(p => TaskasViduje(p, a));
    }

    private static bool AtkarposKertasi((double x, double y) p1, (double x, double y) p2, (double x, double y) p3, (double x, double y) p4)
    {
        const double eps = 1e-12;
        static double Orient((double x, double y) a, (double x, double y) b, (double x, double y) c)
            => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
        static bool AntAtkarpos((double x, double y) a, (double x, double y) b, (double x, double y) p)
            => p.x >= Math.Min(a.x, b.x) - eps && p.x <= Math.Max(a.x, b.x) + eps &&
               p.y >= Math.Min(a.y, b.y) - eps && p.y <= Math.Max(a.y, b.y) + eps;

        var d1 = Orient(p1, p2, p3);
        var d2 = Orient(p1, p2, p4);
        var d3 = Orient(p3, p4, p1);
        var d4 = Orient(p3, p4, p2);

        if (((d1 > eps && d2 < -eps) || (d1 < -eps && d2 > eps)) &&
            ((d3 > eps && d4 < -eps) || (d3 < -eps && d4 > eps)))
            return true;

        if (Math.Abs(d1) <= eps && AntAtkarpos(p1, p2, p3)) return true;
        if (Math.Abs(d2) <= eps && AntAtkarpos(p1, p2, p4)) return true;
        if (Math.Abs(d3) <= eps && AntAtkarpos(p3, p4, p1)) return true;
        if (Math.Abs(d4) <= eps && AntAtkarpos(p3, p4, p2)) return true;
        return false;
    }

    private static bool TaskasViduje((double x, double y) p, List<(double x, double y)> poly)
    {
        var viduje = false;
        for (int i = 0, j = poly.Count - 1; i < poly.Count; j = i++)
        {
            var pi = poly[i];
            var pj = poly[j];
            var kerta = ((pi.y > p.y) != (pj.y > p.y)) &&
                        (p.x < (pj.x - pi.x) * (p.y - pi.y) / (pj.y - pi.y) + pi.x);
            if (kerta) viduje = !viduje;
        }
        return viduje;
    }
}
