using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

public class Privati_aikstele
{
    public string Pavadinimas { get; set; } = "";
    public string Adresas { get; set; } = "";
    public double? Ivaziavimo_tasko_platuma { get; set; }
    public double? Ivaziavimo_tasko_Ilguma { get; set; }
    public int Vietu_skaicius { get; set; }
    public int? Laisvu_vietu_skaicius { get; set; }
    public TimeOnly? Darbo_pradzios_laikas { get; set; }
    public TimeOnly? Darbo_pabaigos_laikas { get; set; }
    [Key] public int id_Privati_aikstele { get; set; }
    public int fk_Naudotojasid_Naudotojas { get; set; }
}
