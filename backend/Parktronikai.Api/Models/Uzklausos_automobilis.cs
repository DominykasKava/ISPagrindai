using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

public class Uzklausos_automobilis
{
    public string Valstybinis_numeris { get; set; } = "";
    public int Busena { get; set; } // -> Uzklausos_busena
    [Key] public int id_Uzklausos_automobilis { get; set; }
    public int? fk_Transporto_priemoneid_Transporto_priemone { get; set; }
    public int fk_Automobilio_registravimo_uzklausa { get; set; }
}
