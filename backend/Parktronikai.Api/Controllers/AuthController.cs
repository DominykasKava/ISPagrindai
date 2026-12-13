using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parktronikai.Api.Data;
using Parktronikai.Api.Models;

namespace Parktronikai.Api.Controllers;

public record PrisijungimoDuomenys(string? El_pastas, string? Slaptazodis);

public record RegistracijosDuomenys(
    string? Vardas, string? Pavarde, string? El_pastas, string? Tel_numeris,
    string? Slaptazodis, string? Slaptazodis2,
    string? Valstybinis_numeris, string? Marke, string? Modelis);

// Klientų dalis: prisijungimas, registracija, atsijungimas
[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext db;
    public AuthController(AppDbContext db) { this.db = db; }

    // Prisijungti (2.2.2)
    [HttpPost("login")]
    public async Task<IActionResult> Login(PrisijungimoDuomenys d)
    {
        var email = (d.El_pastas ?? "").Trim();
        var n = await db.Naudotojas.FirstOrDefaultAsync(x => x.El_pastas == email);
        if (n == null || string.IsNullOrEmpty(d.Slaptazodis) || !BCrypt.Net.BCrypt.Verify(d.Slaptazodis, n.Slaptazodis_hash))
            return BadRequest(new { message = "Neteisingas el. paštas arba slaptažodis." });

        await Prijungti(n);
        return Ok(Info(n));
    }

    // Prisiregistruoti (2.2.1) – sukuriamas vairuotojas ir iškart prijungiamas
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegistracijosDuomenys d)
    {
        var errors = new Dictionary<string, string>();
        var email = (d.El_pastas ?? "").Trim();
        if (string.IsNullOrWhiteSpace(d.Vardas)) errors["Vardas"] = "Šis laukas privalomas.";
        if (string.IsNullOrWhiteSpace(d.Pavarde)) errors["Pavarde"] = "Šis laukas privalomas.";
        if (email == "") errors["El_pastas"] = "Šis laukas privalomas.";
        else if (!Pagalba.TinkamasElPastas(email)) errors["El_pastas"] = "Neteisingas el. pašto formatas.";
        else if (await db.Naudotojas.AnyAsync(x => x.El_pastas == email)) errors["El_pastas"] = "Naudotojas su tokiu el. paštu jau egzistuoja.";
        if (string.IsNullOrEmpty(d.Slaptazodis)) errors["Slaptazodis"] = "Šis laukas privalomas.";
        else if (d.Slaptazodis.Length < 6) errors["Slaptazodis"] = "Slaptažodis turi būti bent 6 simbolių.";
        if (string.IsNullOrEmpty(d.Slaptazodis2)) errors["Slaptazodis2"] = "Šis laukas privalomas.";
        else if (d.Slaptazodis != d.Slaptazodis2) errors["Slaptazodis2"] = "Slaptažodžiai nesutampa.";
        var raktas = Numeriai.Raktas(d.Valstybinis_numeris);
        if (raktas == "" && (!string.IsNullOrWhiteSpace(d.Marke) || !string.IsNullOrWhiteSpace(d.Modelis)))
            errors["Valstybinis_numeris"] = "Nurodykite valstybinį numerį.";
        else if (raktas != "" && !Numeriai.Tinkamas(raktas))
            errors["Valstybinis_numeris"] = Numeriai.FormatoKlaida;
        if (errors.Count > 0)
            return BadRequest(new { message = "Kai kurie registracijos formos laukai užpildyti netinkamai.", errors });

        var n = new Naudotojas
        {
            Vardas = d.Vardas!.Trim(),
            Pavarde = d.Pavarde!.Trim(),
            El_pastas = email,
            Tel_numeris = string.IsNullOrWhiteSpace(d.Tel_numeris) ? null : d.Tel_numeris.Trim(),
            Slaptazodis_hash = BCrypt.Net.BCrypt.HashPassword(d.Slaptazodis),
            Registracijos_data = Pagalba.Siandien(),
            Role = Roles.Vairuotojas
        };
        db.Naudotojas.Add(n);
        await db.SaveChangesAsync();

        // Neprivaloma transporto priemonė (jei toks numeris jau yra – susiejama su esama, jos duomenys nekeičiami)
        if (raktas != "")
        {
            var tp = await db.Transporto_priemone
                .FirstOrDefaultAsync(t => t.Valstybinis_numeris.Replace(" ", "").Replace("-", "") == raktas);
            if (tp == null)
            {
                tp = new Transporto_priemone { Valstybinis_numeris = Numeriai.Formatuoti(raktas), Marke = Tuscias(d.Marke), Modelis = Tuscias(d.Modelis) };
                db.Transporto_priemone.Add(tp);
                await db.SaveChangesAsync();
            }
            db.Naudotojo_transporto_priemone.Add(new Naudotojo_transporto_priemone
            {
                fk_Naudotojasid_Naudotojas = n.id_Naudotojas,
                fk_Transporto_priemoneid_Transporto_priemone = tp.id_Transporto_priemone
            });
            await db.SaveChangesAsync();
        }

        await Prijungti(n);
        return Ok(Info(n));
    }

    // Atsijungti (2.2.3) – sesija panaikinama
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return Ok();
    }

    // Prisijungęs naudotojas (duomenys imami iš DB, kad rolė būtų aktuali)
    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        var n = await db.Naudotojas.FindAsync(User.NaudotojoId());
        if (n == null)
        {
            await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return Unauthorized();
        }
        return Ok(Info(n));
    }

    private async Task Prijungti(Naudotojas n)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, n.id_Naudotojas.ToString()),
            new(ClaimTypes.Name, n.Vardas),
            new(ClaimTypes.Role, Roles.Pavadinimas(n.Role))
        };
        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        await HttpContext.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, new ClaimsPrincipal(identity));
    }

    private static object Info(Naudotojas n) => new { n.id_Naudotojas, n.Vardas, n.Pavarde, n.El_pastas, n.Role };

    private static string? Tuscias(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();
}
