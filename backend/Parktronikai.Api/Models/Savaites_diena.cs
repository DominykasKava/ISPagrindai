using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

// Žinynas: 1 = Pirmadienis ... 7 = Sekmadienis
public class Savaites_diena
{
    [Key] public int id_Savaites_diena { get; set; }
    public string name { get; set; } = "";
}
