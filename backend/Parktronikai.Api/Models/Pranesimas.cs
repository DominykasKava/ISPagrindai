using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

public class Pranesimas
{
    public string? Tema { get; set; }
    public string Tekstas { get; set; } = "";
    public DateOnly? Issiuntimo_data { get; set; }
    public int? Gaveju_grupe { get; set; } // -> Sistemos_role
    [Key] public int id_Pranesimas { get; set; }
    public int? fk_Pranesimo_sablonasid_Pranesimo_sablonas { get; set; }
}
