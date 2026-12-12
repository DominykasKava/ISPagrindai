using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

// Žinynas: 1 = Vairuotojas, 2 = Administratorius, 3 = Aiksteles_savininkas
public class Sistemos_role
{
    [Key] public int id_Sistemos_role { get; set; }
    public string name { get; set; } = "";
}
