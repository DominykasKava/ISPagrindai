using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

// Žinynas: 1 = Laukiama, 2 = Patvirtinta, 3 = Atmesta
public class Uzklausos_busena
{
    [Key] public int id_Uzklausos_busena { get; set; }
    public string name { get; set; } = "";
}
