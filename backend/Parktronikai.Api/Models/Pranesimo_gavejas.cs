using System.ComponentModel.DataAnnotations;

namespace Parktronikai.Api.Models;

public class Pranesimo_gavejas
{
    public bool? Perskaitytas { get; set; }
    public DateOnly? Perskaitymo_data { get; set; }
    [Key] public int id_Pranesimo_gavejas { get; set; }
    public int fk_Pranesimasid_Pranesimas { get; set; }
    public int fk_Naudotojasid_Naudotojas { get; set; }
}
