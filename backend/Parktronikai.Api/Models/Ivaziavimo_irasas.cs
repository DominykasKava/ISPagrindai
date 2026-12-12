using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

public class Ivaziavimo_irasas
{
    public DateTime Laikas { get; set; }
    public string? Nuotraukos_path { get; set; }
    public string? Atpazintas_numeris { get; set; }
    public double? Atpazinimo_patikimumas { get; set; }
    public bool Ar_leista_ivaziuoti { get; set; }
    [Key] public int id_Ivaziavimo_irasas { get; set; }
    public int fk_Privati_aiksteleid_Privati_aikstele { get; set; }
    public int? fk_Transporto_priemoneid_Transporto_priemone { get; set; }
}
