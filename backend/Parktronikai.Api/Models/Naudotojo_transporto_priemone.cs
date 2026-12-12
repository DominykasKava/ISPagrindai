namespace Parktronikai.Api.Models;

// Daug su daug ryšys tarp Naudotojas ir Transporto_priemone (sudėtinis raktas – žr. AppDbContext)
public class Naudotojo_transporto_priemone
{
    public int fk_Transporto_priemoneid_Transporto_priemone { get; set; }
    public int fk_Naudotojasid_Naudotojas { get; set; }
}
