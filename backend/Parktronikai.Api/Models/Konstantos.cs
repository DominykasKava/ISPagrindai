using System.Security.Claims;

namespace Parktronikai.Api.Models;

// Žinynų lentelių fiksuoti id (žr. database/schema.sql)
public static class Roles
{
    public const int Vairuotojas = 1;
    public const int Administratorius = 2;
    public const int Aiksteles_savininkas = 3;

    // Rolių pavadinimai – kaip Sistemos_role.name; naudojami [Authorize(Roles = ...)]
    public const string VairuotojasVardas = "Vairuotojas";
    public const string AdministratoriusVardas = "Administratorius";
    public const string SavininkasVardas = "Aiksteles_savininkas";

    public static string Pavadinimas(int role) => role switch
    {
        Administratorius => AdministratoriusVardas,
        Aiksteles_savininkas => SavininkasVardas,
        _ => VairuotojasVardas
    };
}

public static class Busenos
{
    public const int Laukiama = 1;
    public const int Patvirtinta = 2;
    public const int Atmesta = 3;
}

public static class MokejimoBudai
{
    public const int Susieta_kortele = 1;
    public const int PaySera = 2;
}

public static class Pagalba
{
    // Prisijungusio naudotojo id iš cookie claim'ų
    public static int NaudotojoId(this ClaimsPrincipal user) =>
        int.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // Dabartinis laikas be sekundės dalių (DB timestamp stulpeliai jų nesaugo)
    public static DateTime Dabar()
    {
        var t = DateTime.SpecifyKind(DateTime.Now, DateTimeKind.Unspecified);
        return t.AddTicks(-(t.Ticks % TimeSpan.TicksPerSecond));
    }

    public static DateOnly Siandien() => DateOnly.FromDateTime(DateTime.Now);

    public static bool TinkamasElPastas(string s) =>
        System.Text.RegularExpressions.Regex.IsMatch(s, @"^\S+@\S+\.\S+$");
}

// Valstybiniai numeriai: viena forma visoje sistemoje.
// Saugoma kaip DB pavyzdžiuose („LKA 123“), lyginama pagal raktą be tarpų ir brūkšnelių („LKA123“).
public static class Numeriai
{
    public const string FormatoKlaida = "Numerį gali sudaryti tik lotyniškos raidės ir skaitmenys (2–10 simbolių).";

    // " lka-123" -> "LKA123"
    public static string Raktas(string? s) =>
        System.Text.RegularExpressions.Regex.Replace((s ?? "").ToUpperInvariant(), @"[\s\-]", "");

    public static bool Tinkamas(string raktas) =>
        System.Text.RegularExpressions.Regex.IsMatch(raktas, "^[A-Z0-9]{2,10}$");

    // "lka123" -> "LKA 123" (Lietuvos numerio formatas); kiti numeriai – raktas be tarpų
    public static string Formatuoti(string? s)
    {
        var n = Raktas(s);
        return System.Text.RegularExpressions.Regex.IsMatch(n, "^[A-Z]{3}[0-9]{3}$") ? n[..3] + " " + n[3..] : n;
    }
}
