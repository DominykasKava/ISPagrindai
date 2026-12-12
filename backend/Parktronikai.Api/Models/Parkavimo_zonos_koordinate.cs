using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

public class Parkavimo_zonos_koordinate
{
    public int Eiliskumo_numeris { get; set; }
    public double Platuma { get; set; }
    public double Ilguma { get; set; }
    [Key] public int id_Parkavimo_zonos_koordinate { get; set; }
    public int fk_Parkavimo_zonaid_Parkavimo_zona { get; set; }
}
