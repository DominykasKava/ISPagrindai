using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

public class Pranesimo_sablonas
{
    public string Pavadinimas { get; set; } = "";
    public string? Aprasymas { get; set; }
    public string? Tipas { get; set; }
    public DateOnly? Sukurimo_data { get; set; }
    public string? Fono_spalva { get; set; }
    [Key] public int id_Pranesimo_sablonas { get; set; }
    public int fk_Naudotojasid_Naudotojas { get; set; }
}
