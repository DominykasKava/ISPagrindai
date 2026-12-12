using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

public class Apmokestinimo_laikas
{
    public TimeOnly Pradzios_laikas { get; set; }
    public TimeOnly Pabaigos_laikas { get; set; }
    public int Diena { get; set; } // -> Savaites_diena
    [Key] public int id_Apmokestinimo_laikas { get; set; }
    public int fk_Parkavimo_zonaid_Parkavimo_zona { get; set; }
}
