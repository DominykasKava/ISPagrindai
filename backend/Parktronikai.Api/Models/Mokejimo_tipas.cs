using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

// Žinynas: 1 = Susieta_kortele, 2 = PaySera
public class Mokejimo_tipas
{
    [Key] public int id_Mokejimo_tipas { get; set; }
    public string name { get; set; } = "";
}
