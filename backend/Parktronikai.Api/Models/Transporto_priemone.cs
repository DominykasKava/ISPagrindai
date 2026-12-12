using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

public class Transporto_priemone
{
    public string Valstybinis_numeris { get; set; } = "";
    public string? Marke { get; set; }
    public string? Modelis { get; set; }
    public string? Transporto_priemones_tipas { get; set; }
    public string? Kuro_tipas { get; set; }
    [Key] public int id_Transporto_priemone { get; set; }
}
