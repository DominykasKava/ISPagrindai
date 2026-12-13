using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parktronikai.Api.Data;
using Parktronikai.Api.Models;

namespace Parktronikai.Api.Controllers;

// Gaveju_grupe – rolės id (visi tos rolės naudotojai) arba NULL, tada gavėjai imami iš Gavejai (naudotojų id)
public record PranesimoSiuntimas(int? fk_Pranesimo_sablonasid_Pranesimo_sablonas, string? Tema, string? Tekstas,
    int? Gaveju_grupe, List<int>? Gavejai);

// Administravimas: pranešimų siuntimas (2.2.23) ir išsiųstų pranešimų peržiūra.
// Pranešimas siunčiamas sistemoje: kiekvienam gavėjui sukuriamas Pranesimo_gavejas (el. paštu nesiunčiama).
[ApiController]
[Route("api/pranesimai")]
[Authorize(Roles = Roles.AdministratoriusVardas)]
public class PranesimaiController : ControllerBase
{
    private readonly AppDbContext db;
    public PranesimaiController(AppDbContext db) { this.db = db; }

    // Išsiųstų pranešimų sąrašas su gavėjų skaičiumi ir perskaitymo būsena
    [HttpGet]
    public async Task<IActionResult> GetAll() =>
        Ok(await Uzklausa().OrderByDescending(p => p.Issiuntimo_data).ThenByDescending(p => p.id_Pranesimas).ToListAsync());

    // Vieno pranešimo informacija ir jo gavėjai
    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var p = await Uzklausa().FirstOrDefaultAsync(x => x.id_Pranesimas == id);
        if (p == null) return NotFound(new { message = "Pranešimas nerastas." });
        var gavejai = await (from g in db.Pranesimo_gavejas
                             join n in db.Naudotojas on g.fk_Naudotojasid_Naudotojas equals n.id_Naudotojas
                             where g.fk_Pranesimasid_Pranesimas == id
                             orderby n.Pavarde, n.Vardas
                             select new { n.id_Naudotojas, n.Vardas, n.Pavarde, n.El_pastas, g.Perskaitytas, g.Perskaitymo_data })
                            .ToListAsync();
        return Ok(new { Pranesimas = p, Gavejai = gavejai });
    }

    // Siųsti pranešimą (2.2.23): patikrinami gavėjai ir turinys, sukuriamas Pranesimas ir Pranesimo_gavejas kiekvienam gavėjui
    [HttpPost]
    public async Task<IActionResult> Post(PranesimoSiuntimas d)
    {
        var errors = new Dictionary<string, string>();
        var tema = (d.Tema ?? "").Trim();
        var tekstas = (d.Tekstas ?? "").Trim();
        if (tema == "") errors["Tema"] = "Įveskite pranešimo temą.";
        else if (tema.Length > 255) errors["Tema"] = "Tema per ilga (daugiausia 255 simboliai).";
        if (tekstas == "") errors["Tekstas"] = "Įveskite pranešimo tekstą.";
        else if (tekstas.Length > 255) errors["Tekstas"] = "Tekstas per ilgas (daugiausia 255 simboliai).";

        var sablonas = d.fk_Pranesimo_sablonasid_Pranesimo_sablonas;
        if (sablonas != null && !await db.Pranesimo_sablonas.AnyAsync(s => s.id_Pranesimo_sablonas == sablonas))
            errors["fk_Pranesimo_sablonasid_Pranesimo_sablonas"] = "Pasirinktas šablonas nerastas.";

        // Gavėjai: visa rolės grupė arba pasirinkti naudotojai
        var gavejai = new List<int>();
        if (d.Gaveju_grupe != null)
        {
            if (!await db.Sistemos_role.AnyAsync(r => r.id_Sistemos_role == d.Gaveju_grupe))
                errors["Gavejai"] = "Neteisinga gavėjų grupė.";
            else
            {
                gavejai = await db.Naudotojas.Where(n => n.Role == d.Gaveju_grupe).Select(n => n.id_Naudotojas).ToListAsync();
                if (gavejai.Count == 0) errors["Gavejai"] = "Pasirinktoje grupėje nėra naudotojų.";
            }
        }
        else
        {
            var ids = (d.Gavejai ?? new List<int>()).Distinct().ToList();
            if (ids.Count == 0) errors["Gavejai"] = "Pasirinkite bent vieną gavėją.";
            else
            {
                gavejai = await db.Naudotojas.Where(n => ids.Contains(n.id_Naudotojas)).Select(n => n.id_Naudotojas).ToListAsync();
                if (gavejai.Count != ids.Count) errors["Gavejai"] = "Kai kurie pasirinkti naudotojai nerasti.";
            }
        }

        if (errors.Count > 0)
            return BadRequest(new { message = "Klaida: neteisingi gavėjai arba pranešimo turinys. Pranešimas neišsiųstas.", errors });

        var p = new Pranesimas
        {
            Tema = tema,
            Tekstas = tekstas,
            Issiuntimo_data = Pagalba.Siandien(),
            Gaveju_grupe = d.Gaveju_grupe,
            fk_Pranesimo_sablonasid_Pranesimo_sablonas = sablonas
        };
        await using var tx = await db.Database.BeginTransactionAsync();
        db.Pranesimas.Add(p);
        await db.SaveChangesAsync();
        db.Pranesimo_gavejas.AddRange(gavejai.Select(id => new Pranesimo_gavejas
        {
            Perskaitytas = false,
            fk_Pranesimasid_Pranesimas = p.id_Pranesimas,
            fk_Naudotojasid_Naudotojas = id
        }));
        await db.SaveChangesAsync();
        await tx.CommitAsync();

        return Ok(new { message = $"Pranešimas sėkmingai išsiųstas ({gavejai.Count} gav.).", p.id_Pranesimas, Gaveju_skaicius = gavejai.Count });
    }

    // Pranešimai su šablono duomenimis ir gavėjų statistika
    private IQueryable<PranesimoInfo> Uzklausa() =>
        from p in db.Pranesimas
        join s in db.Pranesimo_sablonas on p.fk_Pranesimo_sablonasid_Pranesimo_sablonas equals s.id_Pranesimo_sablonas into ss
        from s in ss.DefaultIfEmpty()
        select new PranesimoInfo
        {
            id_Pranesimas = p.id_Pranesimas,
            Tema = p.Tema,
            Tekstas = p.Tekstas,
            Issiuntimo_data = p.Issiuntimo_data,
            Gaveju_grupe = p.Gaveju_grupe,
            fk_Pranesimo_sablonasid_Pranesimo_sablonas = p.fk_Pranesimo_sablonasid_Pranesimo_sablonas,
            Sablono_pavadinimas = s != null ? s.Pavadinimas : null,
            Fono_spalva = s != null ? s.Fono_spalva : null,
            Gaveju_skaicius = db.Pranesimo_gavejas.Count(g => g.fk_Pranesimasid_Pranesimas == p.id_Pranesimas),
            Perskaite = db.Pranesimo_gavejas.Count(g => g.fk_Pranesimasid_Pranesimas == p.id_Pranesimas && g.Perskaitytas == true)
        };

    public class PranesimoInfo
    {
        public int id_Pranesimas { get; set; }
        public string? Tema { get; set; }
        public string Tekstas { get; set; } = "";
        public DateOnly? Issiuntimo_data { get; set; }
        public int? Gaveju_grupe { get; set; }
        public int? fk_Pranesimo_sablonasid_Pranesimo_sablonas { get; set; }
        public string? Sablono_pavadinimas { get; set; }
        public string? Fono_spalva { get; set; }
        public int Gaveju_skaicius { get; set; }
        public int Perskaite { get; set; }
    }
}
