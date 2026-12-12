using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

public class Mokejimas
{
    public DateOnly? Mokejimo_data { get; set; }
    public string? Transakcijos_id { get; set; }
    public bool? Ar_apmoketa { get; set; }
    public int Mokejimo_budas { get; set; } // -> Mokejimo_tipas
    [Key] public int id_Mokejimas { get; set; }
    public int fk_Parkavimo_sesijaid_Parkavimo_sesija { get; set; }
}
