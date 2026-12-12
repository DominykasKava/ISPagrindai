using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

public class Naudotojas
{
    public string Vardas { get; set; } = "";
    public string Pavarde { get; set; } = "";
    public string Slaptazodis_hash { get; set; } = "";
    public string El_pastas { get; set; } = "";
    public string? Tel_numeris { get; set; }
    public DateOnly Registracijos_data { get; set; }
    public string? Mokejimo_tokenas { get; set; }
    public int Role { get; set; } // -> Sistemos_role
    [Key] public int id_Naudotojas { get; set; }
}
