using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

public class Parkavimo_sesija
{
    public DateTime Pradzia { get; set; }
    public DateTime? Pabaiga { get; set; }
    public double? Mokejimo_suma { get; set; }
    public bool Ar_aktyvi { get; set; }
    [Key] public int id_Parkavimo_sesija { get; set; }
    public int fk_Parkavimo_zonaid_Parkavimo_zona { get; set; }
    public int fk_Naudotojasid_Naudotojas { get; set; }
    public int fk_Transporto_priemoneid_Transporto_priemone { get; set; }
}
