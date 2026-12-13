using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parktronikai.Api.Data;
using Parktronikai.Api.Models;

namespace Parktronikai.Api.Controllers;

// Imitacinio išorinės sistemos lango grąžinama mokėjimo būsena
public record MokejimoBusena(bool? Ar_apmoketa);
// Stripe Checkout (kortelės susiejimo) sesijos id
public record KortelesPatvirtinimas(string? session_id);

// Apmokėti sumą (2.2.11, PaySera) ir Automatiškai nuskaityti sumą (2.2.12, bankas – Stripe).
// Abi sistemos jungiamos TIK bandomuoju režimu (pinigai neimami):
//  - PaySera Checkout (Modern): bandomasis režimas įjungiamas projekto nustatymuose (Paysera savitarnoje);
//  - Stripe: priimami tik test raktai (sk_test_ / rk_test_).
// Raktai – konfigūracijoje „Mokejimai“ (user-secrets / aplinkos kintamieji), ne repozitorijoje.
// Jei raktų nėra, veikia imitaciniai langai PaySera_sas ir Banko_sas.
[ApiController]
[Route("api/mokejimai")]
[Authorize]
public class MokejimaiController : ControllerBase
{
    private static readonly HttpClient http = new() { Timeout = TimeSpan.FromSeconds(30) };

    private readonly AppDbContext db;
    private readonly IConfiguration cfg;
    public MokejimaiController(AppDbContext db, IConfiguration cfg) { this.db = db; this.cfg = cfg; }

    // ---------- Konfigūracija ----------

    private string? StripeRaktas => cfg["Mokejimai:Stripe:SecretKey"];
    private bool StripeYra => StripeRaktas is { } k && (k.StartsWith("sk_test_") || k.StartsWith("rk_test_"));
    // Paysera Checkout (Modern) OAuth2 kliento duomenys
    private string? PayseraKlientas => cfg["Mokejimai:PaySera:ClientId"];
    private string? PayseraSlaptas => cfg["Mokejimai:PaySera:ClientSecret"];
    private bool PayseraYra => !string.IsNullOrWhiteSpace(PayseraKlientas) && !string.IsNullOrWhiteSpace(PayseraSlaptas);
    private string FrontendUrl => (cfg["Mokejimai:FrontendUrl"] is { Length: > 0 } u ? u : "http://localhost:5173").TrimEnd('/');

    // ---------- Skolos (paskyros peržiūros langas) ----------

    // Naudotojo užbaigti, bet neapmokėti parkavimai
    [HttpGet("skolos")]
    public async Task<IActionResult> Skolos()
    {
        var uid = User.NaudotojoId();
        var skolos = await (from s in db.Parkavimo_sesija
                            join m in db.Mokejimas on s.id_Parkavimo_sesija equals m.fk_Parkavimo_sesijaid_Parkavimo_sesija
                            join z in db.Parkavimo_zona on s.fk_Parkavimo_zonaid_Parkavimo_zona equals z.id_Parkavimo_zona
                            join t in db.Transporto_priemone on s.fk_Transporto_priemoneid_Transporto_priemone equals t.id_Transporto_priemone
                            where s.fk_Naudotojasid_Naudotojas == uid && !s.Ar_aktyvi && m.Ar_apmoketa != true
                            orderby s.Pabaiga
                            select new { s.id_Parkavimo_sesija, s.Pabaiga, s.Mokejimo_suma, z.Zonos_pavadinimas, t.Valstybinis_numeris })
                           .ToListAsync();
        return Ok(skolos);
    }

    // ---------- Mokėjimo inicijavimas (Mok langas) ----------

    // Inicijuoti mokėjimą. Mokėjimo būdas suderinamas su dabartine kortelės būsena.
    // Isorine: paysera (nuoroda į paysera.com), stripe (nuskaitoma serveryje), paysera_imitacija, banko_imitacija.
    [HttpPost("{id:int}/inicijuoti")]
    public async Task<IActionResult> Inicijuoti(int id)
    {
        var (s, m, klaida) = await Neapmoketas(id);
        if (klaida != null) return klaida;

        var n = await db.Naudotojas.FindAsync(s!.fk_Naudotojasid_Naudotojas);
        var budas = string.IsNullOrEmpty(n!.Mokejimo_tokenas) ? MokejimoBudai.PaySera : MokejimoBudai.Susieta_kortele;
        if (m!.Mokejimo_budas != budas)
        {
            m.Mokejimo_budas = budas;
            await db.SaveChangesAsync();
        }

        var z = await db.Parkavimo_zona.FindAsync(s.fk_Parkavimo_zonaid_Parkavimo_zona);
        var t = await db.Transporto_priemone.FindAsync(s.fk_Transporto_priemoneid_Transporto_priemone);

        string isorine;
        string? nuoroda = null;
        if (budas == MokejimoBudai.PaySera)
        {
            isorine = PayseraYra ? "paysera" : "paysera_imitacija";
            if (PayseraYra)
            {
                string? pKlaida;
                (nuoroda, pKlaida) = await PayseraNuoroda(m, s, z!.Zonos_pavadinimas, t!.Valstybinis_numeris);
                if (nuoroda == null) return StatusCode(502, new { message = pKlaida });
            }
        }
        else isorine = StripeYra ? "stripe" : "banko_imitacija";

        return Ok(new
        {
            s.id_Parkavimo_sesija,
            m.id_Mokejimas,
            m.Mokejimo_budas,
            s.Mokejimo_suma,
            z!.Zonos_pavadinimas,
            t!.Valstybinis_numeris,
            Isorine = isorine,
            Nuoroda = nuoroda,
            // Bankui rodomas tik paslėptas tokenas
            Mokejimo_tokenas = budas == MokejimoBudai.Susieta_kortele ? Paslepti(n.Mokejimo_tokenas!) : null
        });
    }

    // ---------- PaySera (2.2.11) ----------

    // Imitacinis PaySera langas praneša būseną (tik kai tikra PaySera nesukonfigūruota)
    [HttpPost("{id:int}/paysera")]
    public async Task<IActionResult> PayseraImitacija(int id, MokejimoBusena d)
    {
        if (PayseraYra) return BadRequest(new { message = "Naudojama tikra PaySera sistema – mokėkite per atsiskaitymo langą." });
        var (_, m, klaida) = await Neapmoketas(id);
        if (klaida != null) return klaida;
        if (m!.Mokejimo_budas != MokejimoBudai.PaySera) return KitasBudas();
        if (d.Ar_apmoketa != true)
            return BadRequest(new { message = "Mokėjimas atšauktas. " + Skola });

        await Apmoketi(m, "PAYSERA-" + AtsitiktinisId());
        return Ok(new { message = "Sumokėta sėkmingai. Apmokėta per PaySera.", m.Transakcijos_id, m.Mokejimo_data });
    }

    // Grįžus iš PaySera: užsakymo būsena paklausiama PaySera API (GET orders/{id})
    [HttpPost("{id:int}/paysera/tikrinti")]
    public async Task<IActionResult> PayseraTikrinti(int id)
    {
        var s = await db.Parkavimo_sesija.FirstOrDefaultAsync(x => x.id_Parkavimo_sesija == id && x.fk_Naudotojasid_Naudotojas == User.NaudotojoId());
        if (s == null) return NotFound(new { message = "Parkavimo sesija nerasta." });
        var m = await db.Mokejimas.FirstOrDefaultAsync(x => x.fk_Parkavimo_sesijaid_Parkavimo_sesija == id);
        if (m == null) return NotFound(new { message = "Šios sesijos mokėjimas nerastas." });
        if (m.Ar_apmoketa == true) return Ok(new { message = "Šis parkavimas jau apmokėtas.", Apmoketa = true });
        if (!PayseraYra) return BadRequest(new { message = "PaySera nesukonfigūruota." });
        if (string.IsNullOrEmpty(m.Transakcijos_id)) return BadRequest(new { message = "PaySera mokėjimas nepradėtas." });

        var (kodas, o) = await PayseraUzklausa(HttpMethod.Get, "merchant-order/integration/v1/orders/" + Uri.EscapeDataString(m.Transakcijos_id), null);
        if (kodas == 0) return StatusCode(502, new { message = "Nepavyko susisiekti su PaySera." });
        if (kodas >= 400) return StatusCode(502, new { message = "PaySera klaida: " + PayseraKlaida(o, kodas) });

        if (await PayseraPazymeti(m, s, Laukas(o, "order") ?? o, m.Transakcijos_id))
            return Ok(new { message = "Sumokėta sėkmingai. Apmokėta per PaySera (bandomasis mokėjimas).", Apmoketa = true });
        return Ok(new { message = "PaySera mokėjimas dar neatliktas.", Apmoketa = false, Busena = Tekstas(Laukas(o, "order") ?? o, "status") });
    }

    // PaySera webhook (callback_url): be prisijungimo, parašas X-Paysera-Signature = HMAC-SHA256(kūnas, ClientSecret)
    [AllowAnonymous]
    [HttpPost("paysera/callback")]
    public async Task<IActionResult> PayseraCallback()
    {
        if (!PayseraYra) return NotFound();
        using var ms = new MemoryStream();
        await Request.Body.CopyToAsync(ms);
        var kunas = ms.ToArray();

        var parasas = Request.Headers["X-Paysera-Signature"].ToString().Trim().ToLowerInvariant();
        var tiketinas = Convert.ToHexString(HMACSHA256.HashData(Encoding.UTF8.GetBytes(PayseraSlaptas!), kunas)).ToLowerInvariant();
        if (parasas.Length == 0 || !CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(parasas), Encoding.ASCII.GetBytes(tiketinas)))
            return Unauthorized();

        JsonElement o;
        try { o = JsonDocument.Parse(kunas).RootElement.Clone(); }
        catch (JsonException) { return BadRequest(); }
        var order = Laukas(o, "order") ?? o;
        var payseraId = Tekstas(order, "paysera_order_id") ?? Tekstas(order, "id");
        var nuoroda = Tekstas(order, "merchant_order_id") ?? Tekstas(Laukas(order, "purchase") ?? order, "reference");

        // Mokėjimas pagal PaySera užsakymo id (Transakcijos_id) arba mūsų nuorodą „<id_Mokejimas>-<laikas>“
        Mokejimas? m = payseraId != null ? await db.Mokejimas.FirstOrDefaultAsync(x => x.Transakcijos_id == payseraId) : null;
        if (m == null && int.TryParse(nuoroda?.Split('-')[0], out var mokId)) m = await db.Mokejimas.FindAsync(mokId);
        if (m == null) return Ok(); // ne mūsų mokėjimas – PaySera nebekartoja
        if (m.Ar_apmoketa != true)
        {
            var s = await db.Parkavimo_sesija.FindAsync(m.fk_Parkavimo_sesijaid_Parkavimo_sesija);
            await PayseraPazymeti(m, s!, order, payseraId ?? m.Transakcijos_id ?? "PAYSERA");
        }
        return Ok();
    }

    // Sukuriamas PaySera užsakymas ir mokėjimo nuoroda. Užsakymo id įrašomas į Transakcijos_id (kol neapmokėta – laukiama).
    private async Task<(string?, string?)> PayseraNuoroda(Mokejimas m, Parkavimo_sesija s, string zona, string numeris)
    {
        var grizti = $"{FrontendUrl}/Aktyvus_parkavimas/Mok?id={s.id_Parkavimo_sesija}";
        var callback = cfg["Mokejimai:ViesasApiUrl"] is { Length: > 0 } v
            ? v.TrimEnd('/') + "/api/mokejimai/paysera/callback"
            : $"{Request.Scheme}://{Request.Host}/api/mokejimai/paysera/callback";
        var centai = Centai(s.Mokejimo_suma);

        var (k1, uzs) = await PayseraUzklausa(HttpMethod.Post, "merchant-order/integration/v1/orders", new
        {
            redirect_urls = new { success_url = grizti + "&paysera=grizo", failure_url = grizti + "&paysera=atsaukta", callback_url = callback },
            // referrer nesiunčiamas: jis turi sutapti su projekte patvirtinta svetaine (localhost tokia nebūna)
            metadata = new { platform = "custom", platform_version = "1.0.0" },
            // Kiekvienam bandymui – nauja nuoroda (mokėjimo id + laikas)
            purchase = new { reference = $"{m.id_Mokejimas}-{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}", amount = centai, currency = "EUR" }
        });
        if (k1 == 0) return (null, "Nepavyko susisiekti su PaySera.");
        if (k1 >= 400) return (null, "Nepavyko sukurti PaySera užsakymo: " + PayseraKlaida(uzs, k1));
        var orderId = Tekstas(uzs, "order_id");
        if (orderId == null) return (null, "PaySera negrąžino užsakymo id.");

        var (k2, nuor) = await PayseraUzklausa(HttpMethod.Post, "checkout-payment-link/integration/v1/payment-links", new
        {
            order_id = orderId,
            name = $"Parkavimas: {zona}, {numeris}",
            lifetime = 3600,
            experience = new { language = "lt" },
            purchase = new { amount = centai }
        });
        if (k2 == 0) return (null, "Nepavyko susisiekti su PaySera.");
        if (k2 >= 400) return (null, "Nepavyko sukurti PaySera mokėjimo nuorodos: " + PayseraKlaida(nuor, k2));
        var url = Tekstas(nuor, "payment_url");
        if (url == null) return (null, "PaySera negrąžino mokėjimo nuorodos.");

        m.Transakcijos_id = orderId;
        await db.SaveChangesAsync();
        return (url, null);
    }

    // Užsakymas apmokėtas, jei būsena „paid“, valiuta EUR ir apmokėta suma ne mažesnė už mokėtiną
    private async Task<bool> PayseraPazymeti(Mokejimas m, Parkavimo_sesija s, JsonElement order, string transakcija)
    {
        if (Tekstas(order, "status") != "paid") return false;
        var valiuta = Tekstas(order, "currency") ?? Tekstas(Laukas(order, "purchase") ?? order, "currency");
        if (valiuta != null && valiuta != "EUR") return false;
        if (Laukas(order, "amount_paid") is { ValueKind: JsonValueKind.Number } ap && ap.GetInt64() < Centai(s.Mokejimo_suma)) return false;
        await Apmoketi(m, transakcija);
        return true;
    }

    // ---------- Bankas / susieta kortelė (2.2.12) ----------

    // Automatinis nuskaitymas. Su Stripe raktu – tikras bandomasis nuskaitymas (off-session PaymentIntent),
    // be jo – imitacinio Banko_sas lango atsakymas (Ar_apmoketa).
    [HttpPost("{id:int}/bankas")]
    public async Task<IActionResult> Bankas(int id, MokejimoBusena d)
    {
        var (s, m, klaida) = await Neapmoketas(id);
        if (klaida != null) return klaida;
        if (m!.Mokejimo_budas != MokejimoBudai.Susieta_kortele) return KitasBudas();

        if (!StripeYra)
        {
            if (d.Ar_apmoketa != true) return BadRequest(new { message = "Kortelėje trūksta lėšų. " + Skola });
            await Apmoketi(m, "BANK-TX-" + AtsitiktinisId());
            return Ok(new { message = "Sumokėta sėkmingai. Suma nuskaityta nuo susietos kortelės.", m.Transakcijos_id, m.Mokejimo_data });
        }

        var n = await db.Naudotojas.FindAsync(s!.fk_Naudotojasid_Naudotojas);
        var (cus, pm) = StripeTokenas(n!.Mokejimo_tokenas);
        if (cus == null) return BadRequest(new { message = "Susieta kortelė nėra Stripe kortelė. Susiekite kortelę iš naujo paskyros peržiūros lange." });

        // Idempotency-Key – tas pats mokėjimas ta pačia kortele nenuskaitomas du kartus
        var (kodas, json) = await StripeUzklausa(HttpMethod.Post, "payment_intents", new()
        {
            ["amount"] = Centai(s.Mokejimo_suma).ToString(),
            ["currency"] = "eur",
            ["customer"] = cus,
            ["payment_method"] = pm!,
            ["off_session"] = "true",
            ["confirm"] = "true",
            ["description"] = $"Parkavimas, sesija {s.id_Parkavimo_sesija}",
            ["metadata[id_Mokejimas]"] = m.id_Mokejimas.ToString()
        }, $"parktronikai-mok-{m.id_Mokejimas}-{pm}");
        if (kodas == 0) return StatusCode(502, new { message = "Nepavyko susisiekti su mokėjimo sistema." });
        if (kodas >= 400) return BadRequest(new { message = StripeKlaida(json) + " " + Skola });
        if (json.GetProperty("status").GetString() != "succeeded")
            return BadRequest(new { message = "Bankas mokėjimo nepatvirtino. " + Skola });

        await Apmoketi(m, json.GetProperty("id").GetString()!);
        return Ok(new { message = "Sumokėta sėkmingai. Suma nuskaityta nuo susietos kortelės (bandomasis mokėjimas).", m.Transakcijos_id, m.Mokejimo_data });
    }

    // ---------- Kortelės susiejimas (Pask_perz) ----------

    [HttpGet("kortele")]
    public async Task<IActionResult> Kortele()
    {
        var n = await db.Naudotojas.FindAsync(User.NaudotojoId());
        return Ok(new { Susieta = !string.IsNullOrEmpty(n!.Mokejimo_tokenas), Aprasas = await KortelesAprasas(n.Mokejimo_tokenas), Stripe = StripeYra });
    }

    // Su Stripe – grąžinama Stripe Checkout (setup) nuoroda kortelei įvesti; be jo – susiejama imitacinė kortelė
    [HttpPost("kortele/susieti")]
    public async Task<IActionResult> Susieti()
    {
        var n = await db.Naudotojas.FindAsync(User.NaudotojoId());
        if (!StripeYra)
        {
            n!.Mokejimo_tokenas = "tok_demo_" + AtsitiktinisId().ToLowerInvariant();
            await db.SaveChangesAsync();
            return Ok(new { message = "Susieta imitacinė mokėjimo kortelė (Stripe nesukonfigūruotas)." });
        }

        // Stripe klientas – esamas arba naujas (asmens duomenys Stripe nesiunčiami, tik naudotojo id)
        var (cus, _) = StripeTokenas(n!.Mokejimo_tokenas);
        if (cus == null)
        {
            var (k1, c) = await StripeUzklausa(HttpMethod.Post, "customers", new() { ["metadata[id_Naudotojas]"] = n.id_Naudotojas.ToString() });
            if (k1 is 0 or >= 400) return StatusCode(502, new { message = "Nepavyko sukurti Stripe kliento. " + StripeKlaida(c) });
            cus = c.GetProperty("id").GetString();
        }

        var grizti = $"{FrontendUrl}/Klientu_dalis/Pask_perz";
        var (k2, sesija) = await StripeUzklausa(HttpMethod.Post, "checkout/sessions", new()
        {
            ["mode"] = "setup",
            ["customer"] = cus!,
            ["allowed_payment_method_types[0]"] = "card",
            ["success_url"] = grizti + "?kortele=ok&session_id={CHECKOUT_SESSION_ID}",
            ["cancel_url"] = grizti + "?kortele=atsaukta",
            ["metadata[id_Naudotojas]"] = n.id_Naudotojas.ToString()
        });
        if (k2 is 0 or >= 400) return StatusCode(502, new { message = "Nepavyko pradėti kortelės susiejimo. " + StripeKlaida(sesija) });
        return Ok(new { Nuoroda = sesija.GetProperty("url").GetString() });
    }

    // Grįžus iš Stripe Checkout: patikrinama sesija ir įrašomas tokenas „cus_…|pm_…“
    [HttpPost("kortele/patvirtinti")]
    public async Task<IActionResult> Patvirtinti(KortelesPatvirtinimas d)
    {
        if (!StripeYra) return BadRequest(new { message = "Stripe nesukonfigūruotas." });
        if (string.IsNullOrEmpty(d.session_id) || !d.session_id.StartsWith("cs_")) return BadRequest(new { message = "Neteisinga Stripe sesija." });

        var (kodas, s) = await StripeUzklausa(HttpMethod.Get, $"checkout/sessions/{Uri.EscapeDataString(d.session_id)}?expand[]=setup_intent", null);
        if (kodas is 0 or >= 400) return BadRequest(new { message = "Stripe sesija nerasta. " + StripeKlaida(s) });

        var id = User.NaudotojoId();
        if (!s.TryGetProperty("metadata", out var md) || !md.TryGetProperty("id_Naudotojas", out var mid) || mid.GetString() != id.ToString())
            return BadRequest(new { message = "Ši Stripe sesija priklauso kitam naudotojui." });
        if (s.GetProperty("status").GetString() != "complete") return BadRequest(new { message = "Kortelės susiejimas nebaigtas." });

        var pm = s.GetProperty("setup_intent").GetProperty("payment_method").GetString();
        var cus = s.GetProperty("customer").GetString();
        var n = await db.Naudotojas.FindAsync(id);
        n!.Mokejimo_tokenas = $"{cus}|{pm}";
        await db.SaveChangesAsync();
        return Ok(new { message = "Mokėjimo kortelė susieta.", Aprasas = await KortelesAprasas(n.Mokejimo_tokenas) });
    }

    // Atsieti kortelę (Stripe – kortelė atjungiama ir nuo Stripe kliento)
    [HttpDelete("kortele")]
    public async Task<IActionResult> Atsieti()
    {
        var n = await db.Naudotojas.FindAsync(User.NaudotojoId());
        var (_, pm) = StripeTokenas(n!.Mokejimo_tokenas);
        if (pm != null && StripeYra) await StripeUzklausa(HttpMethod.Post, $"payment_methods/{pm}/detach", new());
        n.Mokejimo_tokenas = null;
        await db.SaveChangesAsync();
        return Ok(new { message = "Mokėjimo kortelė atsieta." });
    }

    // ---------- Pagalbiniai ----------

    private const string Skola = "Parkavimas liko neapmokėtas – naujo parkavimo šiuo automobiliu pradėti negalėsite, kol neapmokėsite šios sumos.";

    private BadRequestObjectResult KitasBudas() =>
        BadRequest(new { message = "Šiam parkavimui taikomas kitas mokėjimo būdas. Grįžkite į atsiskaitymo langą." });

    private async Task Apmoketi(Mokejimas m, string transakcija)
    {
        m.Ar_apmoketa = true;
        m.Mokejimo_data = Pagalba.Siandien();
        m.Transakcijos_id = transakcija;
        await db.SaveChangesAsync();
    }

    // Savo užbaigta ir dar neapmokėta sesija su jos mokėjimu; kitaip – klaida
    private async Task<(Parkavimo_sesija?, Mokejimas?, IActionResult?)> Neapmoketas(int id)
    {
        var s = await db.Parkavimo_sesija.FirstOrDefaultAsync(x => x.id_Parkavimo_sesija == id && x.fk_Naudotojasid_Naudotojas == User.NaudotojoId());
        if (s == null) return (null, null, NotFound(new { message = "Parkavimo sesija nerasta." }));
        if (s.Ar_aktyvi) return (s, null, BadRequest(new { message = "Parkavimas dar neužbaigtas." }));

        var m = await db.Mokejimas.FirstOrDefaultAsync(x => x.fk_Parkavimo_sesijaid_Parkavimo_sesija == id);
        if (m == null) return (s, null, NotFound(new { message = "Šios sesijos mokėjimas nerastas." }));
        if (m.Ar_apmoketa == true) return (s, m, BadRequest(new { message = "Šis parkavimas jau apmokėtas." }));
        return (s, m, null);
    }

    private static long Centai(double? suma) => (long)Math.Round((suma ?? 0) * 100, MidpointRounding.AwayFromZero);
    private static string AtsitiktinisId() => Guid.NewGuid().ToString("N")[..10].ToUpperInvariant();

    // PaySera OAuth2 tokenas (client_credentials) laikomas atmintyje, kol galioja
    private static string? payseraTokenas;
    private static DateTime payseraTokenasIki;

    private async Task<string?> PayseraTokenas()
    {
        if (payseraTokenas != null && DateTime.UtcNow < payseraTokenasIki) return payseraTokenas;
        using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.paysera.com/auth/realms/Paysera/protocol/openid-connect/token")
        {
            Content = new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["grant_type"] = "client_credentials",
                ["client_id"] = PayseraKlientas!,
                ["client_secret"] = PayseraSlaptas!
            })
        };
        try
        {
            using var res = await http.SendAsync(req);
            if (!res.IsSuccessStatusCode) return null;
            var j = JsonDocument.Parse(await res.Content.ReadAsStringAsync()).RootElement;
            var galioja = j.TryGetProperty("expires_in", out var e) && e.ValueKind == JsonValueKind.Number ? e.GetInt32() : 300;
            payseraTokenasIki = DateTime.UtcNow.AddSeconds(Math.Max(30, galioja - 60));
            return payseraTokenas = j.GetProperty("access_token").GetString();
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException or JsonException or KeyNotFoundException)
        {
            return null;
        }
    }

    // PaySera REST užklausa (JSON). Grąžina HTTP kodą (0 – ryšio klaida) ir JSON. Pasibaigus tokenui – vienas pakartojimas.
    private async Task<(int, JsonElement)> PayseraUzklausa(HttpMethod metodas, string kelias, object? kunas)
    {
        for (var bandymas = 0; bandymas < 2; bandymas++)
        {
            var tokenas = await PayseraTokenas();
            if (tokenas == null)
                return (401, JsonDocument.Parse("{\"message\":\"nepavyko gauti prieigos tokeno – patikrinkite Mokejimai:PaySera:ClientId ir ClientSecret\"}").RootElement.Clone());
            using var req = new HttpRequestMessage(metodas, "https://api.paysera.com/" + kelias);
            req.Headers.Authorization = new("Bearer", tokenas);
            if (kunas != null) req.Content = new StringContent(JsonSerializer.Serialize(kunas), Encoding.UTF8, "application/json");
            try
            {
                using var res = await http.SendAsync(req);
                if ((int)res.StatusCode == 401 && bandymas == 0) { payseraTokenas = null; continue; }
                var tekstas = await res.Content.ReadAsStringAsync();
                var json = tekstas.Length > 0 ? JsonDocument.Parse(tekstas).RootElement.Clone() : default;
                return ((int)res.StatusCode, json);
            }
            catch (JsonException) { return (502, default); }
            catch (Exception e) when (e is HttpRequestException or TaskCanceledException) { return (0, default); }
        }
        return (401, default);
    }

    // PaySera klaidos tekstas (formatas nežinomas – ieškoma įprastų laukų)
    private static string PayseraKlaida(JsonElement j, int kodas)
    {
        foreach (var k in new[] { "message", "error_description", "detail", "title", "error" })
            if (Tekstas(j, k) is { Length: > 0 } t) return t + $" (HTTP {kodas})";
        return $"HTTP {kodas}";
    }

    // JSON laukas pagal pavadinimą (be didžiųjų / mažųjų raidžių skirtumo)
    private static JsonElement? Laukas(JsonElement j, string vardas)
    {
        if (j.ValueKind != JsonValueKind.Object) return null;
        foreach (var p in j.EnumerateObject())
            if (string.Equals(p.Name, vardas, StringComparison.OrdinalIgnoreCase)) return p.Value;
        return null;
    }

    private static string? Tekstas(JsonElement j, string vardas) =>
        Laukas(j, vardas) is { } v ? (v.ValueKind == JsonValueKind.String ? v.GetString() : v.ValueKind == JsonValueKind.Number ? v.GetRawText() : null) : null;

    private static string Paslepti(string tokenas) =>
        tokenas.Length <= 4 ? "••••" : tokenas[..Math.Min(4, tokenas.Length - 4)] + "••••" + tokenas[^4..];

    // Stripe tokenas saugomas Naudotojas.Mokejimo_tokenas kaip „cus_…|pm_…“
    private static (string?, string?) StripeTokenas(string? t)
    {
        var d = t?.Split('|');
        return d is { Length: 2 } && d[0].StartsWith("cus_") && d[1].StartsWith("pm_") ? (d[0], d[1]) : (null, null);
    }

    private async Task<string?> KortelesAprasas(string? tokenas)
    {
        if (string.IsNullOrEmpty(tokenas)) return null;
        var (_, pm) = StripeTokenas(tokenas);
        if (pm == null || !StripeYra) return "Imitacinė kortelė (" + Paslepti(tokenas) + ")";
        var (kodas, j) = await StripeUzklausa(HttpMethod.Get, $"payment_methods/{pm}", null);
        if (kodas is 0 or >= 400 || !j.TryGetProperty("card", out var c)) return "Stripe kortelė";
        return $"{c.GetProperty("brand").GetString()?.ToUpperInvariant()} •••• {c.GetProperty("last4").GetString()} (Stripe, bandomoji)";
    }

    // Stripe REST užklausa (be SDK). Grąžina HTTP kodą (0 – ryšio klaida) ir JSON.
    private async Task<(int, JsonElement)> StripeUzklausa(HttpMethod metodas, string kelias, Dictionary<string, string>? forma, string? idempotencija = null)
    {
        using var req = new HttpRequestMessage(metodas, "https://api.stripe.com/v1/" + kelias);
        req.Headers.Authorization = new("Bearer", StripeRaktas);
        if (idempotencija != null) req.Headers.Add("Idempotency-Key", idempotencija);
        if (forma != null) req.Content = new FormUrlEncodedContent(forma);
        try
        {
            using var res = await http.SendAsync(req);
            var json = JsonDocument.Parse(await res.Content.ReadAsStringAsync()).RootElement.Clone();
            return ((int)res.StatusCode, json);
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException or JsonException)
        {
            return (0, default);
        }
    }

    // Stripe klaidos -> lietuviškas pranešimas
    private static string StripeKlaida(JsonElement j)
    {
        if (j.ValueKind != JsonValueKind.Object || !j.TryGetProperty("error", out var e)) return "";
        string? Lauk(string k) => e.TryGetProperty(k, out var v) ? v.GetString() : null;
        return (Lauk("decline_code") ?? Lauk("code")) switch
        {
            "insufficient_funds" => "Kortelėje trūksta lėšų.",
            "authentication_required" => "Bankas reikalauja papildomo patvirtinimo – susiekite kitą kortelę arba atsiekite kortelę ir mokėkite per PaySera.",
            "expired_card" => "Kortelės galiojimas pasibaigęs.",
            "amount_too_small" => "Suma per maža automatiniam nuskaitymui (Stripe minimumas – 0,50 €).",
            "card_declined" or "generic_decline" => "Bankas kortelę atmetė.",
            _ => "Mokėjimo sistemos klaida: " + Lauk("message")
        };
    }
}
