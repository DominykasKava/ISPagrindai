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
