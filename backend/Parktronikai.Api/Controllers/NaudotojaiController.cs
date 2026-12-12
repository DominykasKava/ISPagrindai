using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parktronikai.Api.Data;
using Parktronikai.Api.Models;

namespace Parktronikai.Api.Controllers;

public record NaudotojoRedagavimas(string? Vardas, string? Pavarde, string? El_pastas, string? Tel_numeris, int? Role);

// Administravimas: naudotojų peržiūra, redagavimas (įskaitant rolę), šalinimas
[ApiController]
[Route("api/naudotojai")]
[Authorize(Roles = Roles.AdministratoriusVardas)]
public class NaudotojaiController : ControllerBase
{
    private readonly AppDbContext db;
    public NaudotojaiController(AppDbContext db) { this.db = db; }

    // Peržiūrėti naudotojus (2.2.29)
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var sarasas = await db.Naudotojas.OrderBy(n => n.Pavarde).ThenBy(n => n.Vardas)
            .Select(n => new { n.id_Naudotojas, n.Vardas, n.Pavarde, n.El_pastas, n.Tel_numeris, n.Role, n.Registracijos_data })
            .ToListAsync();
        return Ok(sarasas);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var n = await db.Naudotojas.Where(x => x.id_Naudotojas == id)
            .Select(n => new { n.id_Naudotojas, n.Vardas, n.Pavarde, n.El_pastas, n.Tel_numeris, n.Role, n.Registracijos_data })
            .FirstOrDefaultAsync();
        if (n == null) return NotFound(new { message = "Naudotojas nerastas." });
        return Ok(n);
    }

    // Redaguoti naudotojo paskyrą (2.2.30)
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Put(int id, NaudotojoRedagavimas d)
    {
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
        if (d.Role is not (Roles.Vairuotojas or Roles.Administratorius or Roles.Aiksteles_savininkas))
            errors["Role"] = "Pasirinkite rolę.";
        else if (id == User.NaudotojoId() && d.Role != Roles.Administratorius)
            errors["Role"] = "Negalima pakeisti savo paties administratoriaus rolės.";
        if (errors.Count > 0) return BadRequest(new { message = "Pažymėti laukai užpildyti netinkamai.", errors });

        n.Vardas = d.Vardas!.Trim();
        n.Pavarde = d.Pavarde!.Trim();
        n.El_pastas = email;
        n.Tel_numeris = string.IsNullOrWhiteSpace(d.Tel_numeris) ? null : d.Tel_numeris.Trim();
        n.Role = d.Role!.Value;
        await db.SaveChangesAsync();
        return Ok(new { message = "Naudotojo duomenys išsaugoti." });
    }

    // Šalinti naudotojo paskyrą (2.2.31)
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        if (id == User.NaudotojoId())
            return BadRequest(new { message = "Savo paskyros čia pašalinti negalima – naudokite paskyros šalinimą." });
        if (!await db.Naudotojas.AnyAsync(n => n.id_Naudotojas == id))
            return NotFound(new { message = "Naudotojas nerastas." });

        await db.TrintiNaudotojaAsync(id);
        return Ok(new { message = "Naudotojas sėkmingai pašalintas." });
    }
}
