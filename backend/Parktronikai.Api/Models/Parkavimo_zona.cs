using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

public class Parkavimo_zona
{
    public string Zonos_pavadinimas { get; set; } = "";
    public string? Adresas { get; set; }
    public double Tarifas_val { get; set; }
    public int? Skaiciuojama_intervalas_min { get; set; }
    public string? Mokejimo_gavejas { get; set; }
    public bool? Ar_aktyvi { get; set; }
    [Key] public int id_Parkavimo_zona { get; set; }
}
