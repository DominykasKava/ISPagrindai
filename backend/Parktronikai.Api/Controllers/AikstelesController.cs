using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parktronikai.Api.Data;
using Parktronikai.Api.Models;

namespace Parktronikai.Api.Controllers;

public record AikstelesDuomenys(
    string? Pavadinimas, string? Adresas, double? Ivaziavimo_tasko_platuma, double? Ivaziavimo_tasko_Ilguma,
    int? Vietu_skaicius, TimeOnly? Darbo_pradzios_laikas, TimeOnly? Darbo_pabaigos_laikas);

// Privačios parkavimo vietos (aikštelės savininkas; administratorius paveldi savininko galimybes).
// Visi veiksmai – tik su prisijungusio naudotojo aikštelėmis.
// Automobilių užklausų siuntimą realizuos Dominykas, numerių atpažinimą – Domas.
[ApiController]
[Route("api/aiksteles")]
[Authorize(Roles = Roles.SavininkasVardas + "," + Roles.AdministratoriusVardas)]
public class AikstelesController : ControllerBase
{
    private readonly AppDbContext db;
    public AikstelesController(AppDbContext db) { this.db = db; }

    // Savininko aikštelių sąrašas su paskutinės registravimo užklausos būsena (Aiks_sav_pagr)
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var id = User.NaudotojoId();
        var aiksteles = await db.Privati_aikstele.Where(a => a.fk_Naudotojasid_Naudotojas == id)
            .OrderBy(a => a.Pavadinimas).ToListAsync();
        var ids = aiksteles.Select(a => a.id_Privati_aikstele).ToList();
        var uzklausos = await db.Aiksteles_registravimo_uzklausa
            .Where(u => ids.Contains(u.fk_Privati_aiksteleid_Privati_aikstele)).ToListAsync();

        return Ok(aiksteles.Select(a => new
        {
            Aikstele = a,
            Busena = uzklausos.Where(u => u.fk_Privati_aiksteleid_Privati_aikstele == a.id_Privati_aikstele)
                              .OrderByDescending(u => u.id_Aiksteles_registravimo_uzklausa)
                              .Select(u => (int?)u.Busena).FirstOrDefault()
        }));
    }

    // Aikštelės informacija: užimtumas, leidžiami automobiliai, įvažiavimai (Aiks_info, Aiks_red)
    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id)
    {
        var a = await Mano(id);
        if (a == null) return NotFound(new { message = "Aikštelė nerasta." });

        var automobiliai = await (from ua in db.Uzklausos_automobilis
                                  join u in db.Automobilio_registravimo_uzklausa on ua.fk_Automobilio_registravimo_uzklausa equals u.id_Automobilio_registravimo_uzklausa
                                  where u.fk_Privati_aiksteleid_Privati_aikstele == id
                                  orderby ua.Valstybinis_numeris
                                  select new { ua.Valstybinis_numeris, ua.Busena, u.Galioja_iki }).ToListAsync();
        var ivaziavimai = await db.Ivaziavimo_irasas.Where(i => i.fk_Privati_aiksteleid_Privati_aikstele == id)
            .OrderByDescending(i => i.Laikas).Take(10).ToListAsync();
        var busena = await db.Aiksteles_registravimo_uzklausa.Where(u => u.fk_Privati_aiksteleid_Privati_aikstele == id)
            .OrderByDescending(u => u.id_Aiksteles_registravimo_uzklausa).Select(u => (int?)u.Busena).FirstOrDefaultAsync();

        return Ok(new { Aikstele = a, Busena = busena, Automobiliai = automobiliai, Ivaziavimai = ivaziavimai });
    }

    // Registruoti aikštelę (2.2.17): sukuriama aikštelė ir užklausa administratoriui
    [HttpPost]
    public async Task<IActionResult> Post(AikstelesDuomenys d)
    {
        var errors = Validuoti(d);
        if (errors.Count > 0) return BadRequest(new { message = "Įvesti duomenys netinkami.", errors });

        var a = new Privati_aikstele { fk_Naudotojasid_Naudotojas = User.NaudotojoId() };
        Priskirti(a, d);
        a.Laisvu_vietu_skaicius = a.Vietu_skaicius;
        db.Privati_aikstele.Add(a);
        await db.SaveChangesAsync();

        db.Aiksteles_registravimo_uzklausa.Add(new Aiksteles_registravimo_uzklausa
        {
            Busena = Busenos.Laukiama,
            Pateikimo_data = Pagalba.Siandien(),
            fk_Naudotojasid_Naudotojas = a.fk_Naudotojasid_Naudotojas,
            fk_Privati_aiksteleid_Privati_aikstele = a.id_Privati_aikstele
        });
        await db.SaveChangesAsync();
        return Ok(new { message = "Užklausa išsiųsta administratoriui.", a.id_Privati_aikstele });
    }

    // Redaguoti aikštelę (2.2.14)
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Put(int id, AikstelesDuomenys d)
    {
        var a = await Mano(id);
        if (a == null) return NotFound(new { message = "Aikštelė nerasta." });

        var errors = Validuoti(d);
        // Užimtų vietų skaičius išlaikomas – vietų negali būti mažiau nei užimta
        var uzimta = a.Vietu_skaicius - (a.Laisvu_vietu_skaicius ?? a.Vietu_skaicius);
        if (!errors.ContainsKey("Vietu_skaicius") && d.Vietu_skaicius < uzimta)
            errors["Vietu_skaicius"] = $"Vietų skaičius negali būti mažesnis už užimtų vietų skaičių ({uzimta}).";
        if (errors.Count > 0) return BadRequest(new { message = "Pažymėti laukai neteisingi.", errors });

        Priskirti(a, d);
        a.Laisvu_vietu_skaicius = a.Vietu_skaicius - uzimta;
        await db.SaveChangesAsync();
        return Ok(new { message = "Aikštelės duomenys sėkmingai pakeisti." });
    }

    // Pašalinti aikštelę (2.2.15): neleidžiama, jei aikštelėje yra automobilių
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var a = await Mano(id);
        if (a == null) return NotFound(new { message = "Aikštelė nerasta." });
        if ((a.Laisvu_vietu_skaicius ?? a.Vietu_skaicius) < a.Vietu_skaicius)
            return BadRequest(new { message = "Aikštelėje yra automobilių – šalinti neleidžiama." });

        // Užklausos ir įvažiavimų įrašai išsitrina kaskadiškai
        db.Privati_aikstele.Remove(a);
        await db.SaveChangesAsync();
        return Ok(new { message = "Aikštelė pašalinta." });
    }

    private Task<Privati_aikstele?> Mano(int id)
    {
        var naudotojoId = User.NaudotojoId();
        return db.Privati_aikstele.FirstOrDefaultAsync(a => a.id_Privati_aikstele == id && a.fk_Naudotojasid_Naudotojas == naudotojoId);
    }

    private static Dictionary<string, string> Validuoti(AikstelesDuomenys d)
    {
        var e = new Dictionary<string, string>();
        if (string.IsNullOrWhiteSpace(d.Pavadinimas)) e["Pavadinimas"] = "Šis laukas privalomas.";
        if (string.IsNullOrWhiteSpace(d.Adresas)) e["Adresas"] = "Šis laukas privalomas.";
        if (d.Ivaziavimo_tasko_platuma == null) e["Ivaziavimo_tasko_platuma"] = "Šis laukas privalomas.";
        else if (d.Ivaziavimo_tasko_platuma is < -90 or > 90) e["Ivaziavimo_tasko_platuma"] = "Platuma turi būti tarp -90 ir 90.";
        if (d.Ivaziavimo_tasko_Ilguma == null) e["Ivaziavimo_tasko_Ilguma"] = "Šis laukas privalomas.";
        else if (d.Ivaziavimo_tasko_Ilguma is < -180 or > 180) e["Ivaziavimo_tasko_Ilguma"] = "Ilguma turi būti tarp -180 ir 180.";
        if (d.Vietu_skaicius == null) e["Vietu_skaicius"] = "Šis laukas privalomas.";
        else if (d.Vietu_skaicius < 1) e["Vietu_skaicius"] = "Vietų skaičius turi būti bent 1.";
        if (d.Darbo_pradzios_laikas != null && d.Darbo_pabaigos_laikas != null && d.Darbo_pradzios_laikas >= d.Darbo_pabaigos_laikas)
            e["Darbo_pabaigos_laikas"] = "Darbo pabaiga turi būti vėlesnė už pradžią.";
        return e;
    }

    private static void Priskirti(Privati_aikstele a, AikstelesDuomenys d)
    {
        a.Pavadinimas = d.Pavadinimas!.Trim();
        a.Adresas = d.Adresas!.Trim();
        a.Ivaziavimo_tasko_platuma = d.Ivaziavimo_tasko_platuma;
        a.Ivaziavimo_tasko_Ilguma = d.Ivaziavimo_tasko_Ilguma;
        a.Vietu_skaicius = d.Vietu_skaicius!.Value;
        a.Darbo_pradzios_laikas = d.Darbo_pradzios_laikas;
        a.Darbo_pabaigos_laikas = d.Darbo_pabaigos_laikas;
    }
}
