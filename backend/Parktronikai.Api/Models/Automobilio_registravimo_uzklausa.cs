using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

public class Automobilio_registravimo_uzklausa
{
    public DateOnly? Pateikimo_data { get; set; }
    public string? Administratoriaus_komentaras { get; set; }
    public DateOnly? Galioja_iki { get; set; }
    [Key] public int id_Automobilio_registravimo_uzklausa { get; set; }
    public int fk_Privati_aiksteleid_Privati_aikstele { get; set; }
    public int fk_Naudotojasid_Naudotojas { get; set; }
}
