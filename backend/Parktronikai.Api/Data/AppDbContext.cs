using Microsoft.EntityFrameworkCore;
using Parktronikai.Api.Models;

namespace Parktronikai.Api.Data;

// DB struktūra kuriama SQL skriptais (database/schema.sql) – čia jokių migracijų.
// DbSet pavadinimai = lentelių pavadinimai, savybės = stulpelių pavadinimai.
public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    // Žinynai
    public DbSet<Mokejimo_tipas> Mokejimo_tipas { get; set; }
    public DbSet<Savaites_diena> Savaites_diena { get; set; }
    public DbSet<Sistemos_role> Sistemos_role { get; set; }
    public DbSet<Uzklausos_busena> Uzklausos_busena { get; set; }

    // Pagrindinės lentelės
    public DbSet<Parkavimo_zona> Parkavimo_zona { get; set; }
    public DbSet<Transporto_priemone> Transporto_priemone { get; set; }
    public DbSet<Apmokestinimo_laikas> Apmokestinimo_laikas { get; set; }
    public DbSet<Naudotojas> Naudotojas { get; set; }
    public DbSet<Parkavimo_zonos_koordinate> Parkavimo_zonos_koordinate { get; set; }
    public DbSet<Parkavimo_sesija> Parkavimo_sesija { get; set; }
    public DbSet<Pranesimo_sablonas> Pranesimo_sablonas { get; set; }
    public DbSet<Privati_aikstele> Privati_aikstele { get; set; }
    public DbSet<Naudotojo_transporto_priemone> Naudotojo_transporto_priemone { get; set; }
    public DbSet<Aiksteles_registravimo_uzklausa> Aiksteles_registravimo_uzklausa { get; set; }
    public DbSet<Automobilio_registravimo_uzklausa> Automobilio_registravimo_uzklausa { get; set; }
    public DbSet<Ivaziavimo_irasas> Ivaziavimo_irasas { get; set; }
    public DbSet<Mokejimas> Mokejimas { get; set; }
    public DbSet<Pranesimas> Pranesimas { get; set; }
    public DbSet<Pranesimo_gavejas> Pranesimo_gavejas { get; set; }
    public DbSet<Uzklausos_automobilis> Uzklausos_automobilis { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Sudėtinis pirminis raktas
        modelBuilder.Entity<Naudotojo_transporto_priemone>().HasKey(x => new
        {
            x.fk_Transporto_priemoneid_Transporto_priemone,
            x.fk_Naudotojasid_Naudotojas
        });
    }

    // Naudotojo ir visų su juo susijusių duomenų šalinimas.
    // Kai kurie FK neturi ON DELETE CASCADE, todėl priklausomi įrašai trinami ranka.
    // (Naudotojo_transporto_priemone ir Pranesimo_gavejas išsitrina kaskadiškai.)
    public async Task TrintiNaudotojaAsync(int id)
    {
        var sesijos = Parkavimo_sesija.Where(s => s.fk_Naudotojasid_Naudotojas == id).Select(s => s.id_Parkavimo_sesija);
        await Mokejimas.Where(m => sesijos.Contains(m.fk_Parkavimo_sesijaid_Parkavimo_sesija)).ExecuteDeleteAsync();
        await Parkavimo_sesija.Where(s => s.fk_Naudotojasid_Naudotojas == id).ExecuteDeleteAsync();
        await Aiksteles_registravimo_uzklausa.Where(u => u.fk_Naudotojasid_Naudotojas == id).ExecuteDeleteAsync();
        await Automobilio_registravimo_uzklausa.Where(u => u.fk_Naudotojasid_Naudotojas == id).ExecuteDeleteAsync();
        // Aikštelės (jų užklausos ir įvažiavimų įrašai išsitrina kaskadiškai)
        await Privati_aikstele.Where(a => a.fk_Naudotojasid_Naudotojas == id).ExecuteDeleteAsync();
        // Šablonai (pranešimų FK į šabloną tampa NULL)
        await Pranesimo_sablonas.Where(p => p.fk_Naudotojasid_Naudotojas == id).ExecuteDeleteAsync();
        await Naudotojas.Where(n => n.id_Naudotojas == id).ExecuteDeleteAsync();
    }
}
