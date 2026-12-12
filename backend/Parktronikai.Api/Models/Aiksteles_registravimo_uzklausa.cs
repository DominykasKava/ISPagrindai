using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

public class Aiksteles_registravimo_uzklausa
{
    public DateOnly? Pateikimo_data { get; set; }
    public string? Administratoriaus_komentaras { get; set; }
    public DateOnly? Patvirtinimo_data { get; set; }
    public int Busena { get; set; } // -> Uzklausos_busena
    [Key] public int id_Aiksteles_registravimo_uzklausa { get; set; }
    public int fk_Naudotojasid_Naudotojas { get; set; }
    public int fk_Privati_aiksteleid_Privati_aikstele { get; set; }
}
