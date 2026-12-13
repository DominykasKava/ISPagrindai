# Parkavimo vietų informacinė sistema – „Parktronikai“

KTU ISP komandinis projektas. Darbinė sistema sukurta pagal GUI prototipą (`Parktronikai/`) ir L4 ataskaitą.

| Dalis | Technologija | Katalogas |
|---|---|---|
| Duomenų bazė | MySQL / MariaDB (XAMPP) | `database/` (`schema.sql`, `seed.sql`) |
| Backend | ASP.NET Core Web API (.NET 8), EF Core + `Pomelo.EntityFrameworkCore.MySql`, `BCrypt.Net-Next`, `Tesseract` (numerių OCR) | `backend/Parktronikai.Api/` |
| Frontend | React + Vite, `react-router-dom`, `leaflet` (OpenStreetMap žemėlapis, be UI bibliotekų) | `frontend/` |
| Prototipas (nekeičiamas, tik nuoroda) | statinis HTML | `Parktronikai/` |

---

## Paleidimas

### Reikalavimai
- **XAMPP** (MySQL/MariaDB + phpMyAdmin).
- **.NET 8 SDK** (`dotnet --version` turi rodyti 8.x arba naujesnę SDK su .NET 8 runtime).
- **Node.js 20.19+ arba 22.12+** (to reikalauja Vite 8) ir npm.
- Numerių atpažinimui (`Tesseract` NuGet paketas) – **Windows x64/x86** ir **Microsoft Visual C++ 2015–2022 Redistributable** (dažniausiai jau įdiegtas). Kalbos modelis `backend/Parktronikai.Api/tessdata/eng.traineddata` yra repozitorijoje, internetas nereikalingas.

### 1. Duomenų bazė (phpMyAdmin)
1. XAMPP Control Panel paleiskite **MySQL** (ir Apache, jei naudojate phpMyAdmin).
2. Atidarykite http://localhost/phpmyadmin.
3. **Nepasirinkę jokios duomenų bazės** spauskite *Import* (Importuoti) ir importuokite `database/schema.sql`.
   Skriptas pats ištrina (jei yra) ir sukuria DB `parkavimo_sistema`, todėl jos kurti ranka nereikia.
4. Tada tuo pačiu būdu importuokite `database/seed.sql` (testiniai duomenys).

Norint atstatyti pradinius duomenis, tiesiog dar kartą importuokite abu failus ta pačia tvarka.

### 2. Backend
```bash
cd backend/Parktronikai.Api
dotnet run
```
Svarbu: `dotnet run` reikia leisti aplanke `backend/Parktronikai.Api` (ten yra `.csproj`), o ne `backend/`. Iš `backend/` galima `dotnet run --project Parktronikai.Api`.

API veikia adresu http://localhost:5000 (profilis `http` iš `Properties/launchSettings.json`, aplinka `Development`).

**Prisijungimas prie DB** nustatytas `appsettings.Development.json`:
```
Server=localhost;Port=3306;Database=parkavimo_sistema;User=root;Password=;
```
Tai standartinis XAMPP nustatymas (root be slaptažodžio). Jei jūsų MySQL `root` turi slaptažodį arba kitą prievadą:
- pakeiskite `ConnectionStrings:Parkavimas` faile `backend/Parktronikai.Api/appsettings.Development.json` (šio pakeitimo nekomituokite), **arba**
- nustatykite aplinkos kintamąjį `ConnectionStrings__Parkavimas` (PowerShell: `$env:ConnectionStrings__Parkavimas="Server=...;Password=...;"`).

Serverio versija nustatoma automatiškai (`ServerVersion.AutoDetect`), todėl tinka ir MariaDB (XAMPP), ir MySQL. **MySQL turi būti paleistas prieš `dotnet run`**, kitaip programa iškart nutrūks su prisijungimo klaida.

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
Atidarykite **http://localhost:5173**. Vite `/api` užklausas peradresuoja į `http://localhost:5000` (`vite.config.js`), todėl backend ir frontend turi veikti kartu.

Gamybinis rinkinys: `npm run build` → `frontend/dist/`.

### 4. Mokėjimai (nebūtina) – PaySera ir Stripe bandomuoju režimu
Be raktų sistema veikia su **imitaciniais** `PaySera_sas` / `Banko_sas` langais. Norint tikrų mokėjimo sistemų **bandomuoju režimu (pinigai neimami)**:

1. **PaySera** (vienkartinis mokėjimas, naujoji *Paysera Checkout* / Checkout Modern API): Paysera savitarnoje sukurkite projektą ir laikykite jį **„Testavimo režime“** (projekto ⋮ meniu → *Enable Test Mode*). Projekto integracijos nustatymuose gaukite **Client ID** ir **Client Secret**. Bandomąjį režimą valdo pats projektas – kol jis įjungtas, pinigai nerenkami.
2. **Stripe** (susieta kortelė ir automatinis nuskaitymas): susikurkite Stripe paskyrą, *Developers → API keys* nukopijuokite **test** raktą `sk_test_…`. Kiti raktai (pvz., `sk_live_…`) sąmoningai ignoruojami – tada naudojama imitacija.
3. Raktus įrašykite **user-secrets** (saugomi jūsų kompiuteryje, ne repozitorijoje; niekada nerašykite jų į `appsettings*.json`):
   ```bash
   cd backend/Parktronikai.Api
   dotnet user-secrets set "Mokejimai:PaySera:ClientId" "<Client ID>"
   dotnet user-secrets set "Mokejimai:PaySera:ClientSecret" "<Client Secret>"
   dotnet user-secrets set "Mokejimai:Stripe:SecretKey" "sk_test_..."
   ```
   (arba aplinkos kintamaisiais `Mokejimai__PaySera__ClientId`, `Mokejimai__PaySera__ClientSecret`, `Mokejimai__Stripe__SecretKey`).
4. Paleiskite backend'ą iš naujo.

Testavimas:
- Kortelė susiejama **Paskyros peržiūros** lange („Susieti kortelę“ → Stripe puslapis). Stripe bandomosios kortelės: `4242 4242 4242 4242` – sėkmė; `4000 0000 0000 9995` – „trūksta lėšų“; galiojimas – bet kuri būsima data, CVC – bet kokie 3 skaitmenys.
- Kortelės nesusiejus `Mok` → „Apmokėti“ nukreipia į paysera.com bandomąjį mokėjimą.
- PaySera bandomosios kortelės: `4111 1111 1111 1111` (Visa) arba `5555 5555 5555 4444` (Mastercard), galiojimas `03/2030`, CVC `737`. Nesėkmei imituoti kortelės savininko vardu įrašykite `DECLINED`. Kitiems būdams (bankams) rodomas simuliatorius su sėkmės / nesėkmės pasirinkimu. Riba – 60 bandomųjų mokėjimų per valandą.
- **PaySera webhook** (`/api/mokejimai/paysera/callback`) turi būti pasiekiamas iš interneto, todėl lokaliai jis neateina. Tai netrukdo: grįžus į `Mok`, užsakymo būsena paklausiama PaySera API (`GET orders/{id}`). Jei norite ir webhook, nurodykite viešą backend'o adresą (pvz., per tunelį) `Mokejimai:ViesasApiUrl`.
- Stripe mažiausia nuskaitoma suma – 0,50 €; mažesnei sumai automatinis nuskaitymas grąžina klaidą (tokiu atveju atsiekite kortelę ir mokėkite per PaySera).

### Testiniai naudotojai (slaptažodis visiems: `Test123!`)
| El. paštas | Rolė |
|---|---|
| admin@parkavimas.lt | Administratorius |
| ruta.savininke@parkavimas.lt | Aikštelės savininkas |
| tomas.savininkas@parkavimas.lt | Aikštelės savininkas |
| jonas@parkavimas.lt, egle@parkavimas.lt, mantas@parkavimas.lt, gabija@parkavimas.lt, lukas@parkavimas.lt | Vairuotojas |

Prisijungus nukreipiama į rolės pagrindinį langą: vairuotojas → `Vair_pagr`, savininkas → `Aiks_sav_pagr`, administratorius → `Admin_pagr`.

---

## Funkcijų būsena

Panaudojimo atvejai sunumeruoti kaip ataskaitos 2.2 skyriuje. „Bendra dalis“ – funkcijos, kurių ataskaita nepriskiria konkrečiam nariui (realizuotos bendrai).
Neatliktų funkcijų langai yra statiniai (išdėstymas kaip prototipe) ir rodo pranešimą „Funkciją realizuos: &lt;Vardas&gt;“; backend'o jiems nėra.

| Funkcija | Langai | Būsena | Atsakingas |
|---|---|---|---|
| 2.2.1 Prisiregistruoti | `Regsit` | Realizuota | Bendra dalis |
| 2.2.2 Prisijungti | `/` (Prisijungimas) | Realizuota | Bendra dalis |
| 2.2.3 Atsijungti | `Ats_patv` | Realizuota | Bendra dalis |
| 2.2.4 Peržiūrėti paskyrą | `Pask_perz` | Realizuota | Bendra dalis |
| 2.2.5 Redaguoti paskyrą (su automobiliais) | `Pask_red` | Realizuota | Bendra dalis |
| 2.2.6 Šalinti paskyrą | `Pask_sal` | Realizuota | Bendra dalis |
| 2.2.7 Pasirinkti parkavimo zoną (iš sąrašo) | `Vair_pagr`, `Zon_info`, `Auto_pas` | Realizuota | Bendra dalis |
| 2.2.7 Zonų žemėlapis vairuotojo lange | `Vair_pagr` (žemėlapio kortelė) | Realizuota | Julius |
| 2.2.8 Atpažinti automobilio numerius ir duoti leidimą | `Ivaz_tikr` | Realizuota | Domas |
| 2.2.9 Aktyvuoti laikmatį | `Zon_info`, `Laikm` | Realizuota | Bendra dalis |
| 2.2.10 Užbaigti aktyvų parkavimą (sumos skaičiavimas, `Mokejimas` įrašas) | `Laikm`, `Mok` (suvestinė) | Realizuota | Bendra dalis |
| 2.2.11 Apmokėti sumą (PaySera bandomasis režimas; be raktų – imitacija) | `Mok`, `PaySera_sas` | Realizuota | Kasparas |
| 2.2.12 Automatiškai nuskaityti sumą (Stripe bandomasis režimas; be raktų – imitacija), kortelės susiejimas | `Mok`, `Banko_sas`, `Pask_perz` | Realizuota | Kasparas |
| 2.2.13 Siųsti užklausą automobilių registravimui | `Aiks_sav_pagr` → `Auto_nr_ived` | Neatlikta | Dominykas |
| 2.2.14 Redaguoti aikštelę | `Aiks_red` | Realizuota | Bendra dalis |
| 2.2.15 Pašalinti aikštelę | `Aiks_sal` | Realizuota | Bendra dalis |
| 2.2.16 Sekti laisvas parkavimo vietas | `Aiks_sav_pagr`, `Aiks_info` | Realizuota | Bendra dalis |
| 2.2.17 Registruoti aikštelę | `Aiks_regist` | Realizuota | Bendra dalis |
| 2.2.18 Peržiūrėti zonas (sąrašas ir žemėlapis) | `Zon_vald`, `Vair_pagr` | Realizuota | Bendra dalis / Julius |
| 2.2.19 Pridėti zoną (su koordinatėmis žemėlapyje) | `Zon_kur`, `Zon_prid_patv` | Realizuota | Julius |
| 2.2.20 Redaguoti zoną | `Zon_red`, `Zon_red_patv` | Realizuota | Julius |
| 2.2.21 Šalinti zoną | `Zon_sal` | Realizuota | Bendra dalis |
| 2.2.22 Generuoti ataskaitas | `Atask_gen`, `Atask_perz` | Realizuota | Bendra dalis |
| 2.2.23 Siųsti pranešimus (ir išsiųstų pranešimų peržiūra) | `Pran_siunt`, `Pran_perz` | Realizuota | Gustas |
| 2.2.24 Kurti pranešimų šablonus (duomenys) | `Sabl_kur` | Realizuota | Bendra dalis |
| 2.2.24 Šablono dizainas (estetiško šablono generavimas) | `Sabl_kur` → `Sabl_diz` | Realizuota | Gustas |
| 2.2.25 Redaguoti pranešimų šablonus | `Sabl_red` | Realizuota | Bendra dalis |
| 2.2.26 Šalinti pranešimų šablonus | `Sabl_sal` | Realizuota | Bendra dalis |
| 2.2.27 Peržiūrėti užklausas (abiejų tipų) | `Uzkl_perz` | Realizuota | Bendra dalis |
| 2.2.28 Patvirtinti aikštelės registravimo užklausas | `Uzkl_patv` (`?tipas=aikstele`) | Realizuota | Bendra dalis |
| 2.2.28 Patvirtinti automobilių registravimo užklausas | `Uzkl_patv` (`?tipas=automobiliai`, dabar tik peržiūra) | Neatlikta | Dominykas |
| 2.2.29 Peržiūrėti naudotojus | `Naud_perz` | Realizuota | Bendra dalis |
| 2.2.30 Redaguoti naudotojų paskyras | `Naud_red` | Realizuota | Bendra dalis |
| 2.2.31 Šalinti naudotojų paskyras | `Naud_sal` | Realizuota | Bendra dalis |

Kiekvienam neatliktos funkcijos atsakingajam paruoštas atskiras užduoties tekstas: [KOLEGOMS_PROMPTAS.md](KOLEGOMS_PROMPTAS.md).

---

## Architektūra ir kaip tęsti

### Struktūra
```
database/                     schema.sql, seed.sql – GALUTINIAI, nekeičiami
Parktronikai/                 HTML prototipas (išvaizdos šaltinis)
backend/Parktronikai.Api/
  Program.cs                  DB, JSON nustatymai, cookie autentifikacija
  appsettings.Development.json  connection string „Parkavimas“
  Data/AppDbContext.cs        DbSet'ai (pavadinimai = DB lentelės), sudėtinis raktas,
                              TrintiNaudotojaAsync() – naudotojo ir jo duomenų šalinimas
  Models/                     po vieną klasę kiekvienai DB lentelei (20 vnt.)
  Models/Konstantos.cs        Roles, Busenos, MokejimoBudai, Pagalba (NaudotojoId, Dabar, Siandien, TinkamasElPastas)
  Controllers/                AuthController, PaskyraController, ZonosController, ParkavimasController,
                              AikstelesController, UzklausosController, NaudotojaiController,
                              SablonaiController, AtaskaitosController, IvaziavimaiController, MokejimaiController
                              AikstelesController, UzklausosController, NaudotojaiController, PranesimaiController,
                              SablonaiController, AtaskaitosController, IvaziavimaiController
  tessdata/eng.traineddata    Tesseract OCR modelis (tessdata_fast) – numerių atpažinimui
  uploads/ivaziavimai/        įkeltos įvažiavimų nuotraukos (sukuriama automatiškai, ne git'e)
frontend/
  vite.config.js              prievadas 5173, /api → http://localhost:5000
  src/main.jsx                BrowserRouter + App + styles.css
  src/App.jsx                 ROUTES lentelė (visi 41 langai) ir /auth/me užkrovimas
  src/api.js                  api(path, {method, body, form}) – vienintelis būdas kreiptis į backend'ą (form – FormData failams)
  src/auth.js                 AuthContext, useAuth()
  src/utils.js                ROLE, ROLES, BUSENOS, DIENOS, formatavimo funkcijos (money, laikas, laikasDB, ...)
  src/styles.css              prototipo assets/styles.css kopija (baitas į baitą, NEKEISTI)
  src/components/
    Layout.jsx                viršutinė juosta + navigacija (NAV), prieigos apsauga pagal rolę
    DialogPage.jsx            dialogo langas virš „fono“ puslapio (kaip prototipe)
    Navigacija.jsx            useGrizti(), BackLink
    Forma.jsx                 useForma, fc(), FieldError, Klaida, Sekme – formos ir klaidų rodymas
    Realizuos.jsx             pranešimas „Funkciją realizuos: …“
    AikstelesLaukai.jsx       bendri aikštelės formos laukai (Aiks_regist, Aiks_red)
    MokejimoKortele.jsx       mokėjimo kortelės susiejimas / atsiejimas (Pask_perz)
  src/pages/<Prototipo katalogas>/<Langas>.jsx   – vienas failas = vienas prototipo langas
```

Sąmoningai **nėra** repository/service sluoksnių: kontroleris tiesiogiai naudoja `AppDbContext`. Testų nėra.

### Kaip pridėti endpoint'ą
1. Visos 20 DB lentelių jau turi modelius `Models/` ir DbSet'us `AppDbContext` – naujų kurti nereikia. **DB schemos keisti negalima**, migracijų nenaudojame.
2. Esamame kontroleryje (arba naujame `Controllers/XxxController.cs`) pridėkite metodą:
   ```csharp
   [ApiController]
   [Route("api/xxx")]
   [Authorize(Roles = Roles.AdministratoriusVardas)]   // arba [Authorize] – bet kuris prisijungęs
   public class XxxController : ControllerBase
   {
       private readonly AppDbContext db;
       public XxxController(AppDbContext db) { this.db = db; }

       [HttpGet("{id:int}")]
       public async Task<IActionResult> Get(int id)
       {
           var z = await db.Parkavimo_zona.FindAsync(id);
           if (z == null) return NotFound(new { message = "Zona nerasta." });
           return Ok(z);
       }
   }
   ```
3. Klaidas grąžinkite tokiu formatu (frontend'as jį moka parodyti):
   - bendra klaida: `BadRequest(new { message = "Lietuviškas pranešimas." })`;
   - laukų klaidos: `BadRequest(new { message = "...", errors = new Dictionary<string,string> { ["Lauko_pavadinimas"] = "..." } })`.
4. Prisijungusio naudotojo id: `User.NaudotojoId()`. Dabartinis laikas DB'ei: `Pagalba.Dabar()` (be laiko zonos, sekundžių tikslumu), data: `Pagalba.Siandien()`.
5. Patikrinkite: `dotnet build`, tada `curl` arba naršyklėje per frontend'ą.

### Kaip pridėti / pakeisti puslapį
1. Langas jau turi failą `frontend/src/pages/<Katalogas>/<Langas>.jsx` ir maršrutą `App.jsx` `ROUTES` lentelėje – dažniausiai reikia tik pakeisti tą failą.
2. HTML markup'ą imkite iš atitinkamo `Parktronikai/<Katalogas>/<Langas>.html` (prototipo kataloguose yra lietuviškos raidės: `Klientų_dalis`, `Privačios_parkavimo_vietos`; frontend'e – be jų) (`class` → `className`, `for` → `htmlFor`, uždaromos žymės). Naujų CSS taisyklių nerašykite – naudokite esamas klases.
3. Duomenys: `const d = await api('/xxx/1')`; siuntimas: `await api('/xxx', { method: 'POST', body: {...} })`. Klaida turi `e.message` ir `e.errors` (laukų klaidos).
4. Formoms naudokite `useForma` + `fc(errors, 'Laukas')` + `<FieldError>` (žr. `Pask_red.jsx`, `Aiks_regist.jsx`).
5. Naujas maršrutas (jei reikia) – eilutė `ROUTES` masyve: `{ path, element, roles?, dialogas?, viesas?, isorinis? }`.
   - `roles` – leidžiamų rolių id (`ADMIN`, `SAVININKAS`); be jo – bet kuris prisijungęs;
   - `dialogas: true` – rodomas be viršutinės juostos, komponentas apgaubiamas `<DialogPage fonas="/kelias/į/foną">`;
   - `isorinis: true` – išorinės sistemos langas (PaySera, bankas), be juostos;
   - `viesas: true` – tik neprisijungusiems.
6. Navigacija tarp langų – `<Link to="/Katalogas/Langas?id=..">`; „Atgal“ – `useGrizti()` / `<BackLink to="..">`.
7. Patikrinkite: `npm run build` ir rankiniu būdu naršyklėje.

### Autentifikacija ir rolės
- Cookie autentifikacija (`Parktronikai.Auth`, HttpOnly, 8 val., slenkantis galiojimas). Prisijungimas: `POST /api/auth/login`, atsijungimas: `POST /api/auth/logout`, dabartinis naudotojas: `GET /api/auth/me`.
- Slaptažodžiai saugomi `Naudotojas.Slaptazodis_hash` kaip BCrypt hash.
- Cookie claim'ai: `NameIdentifier` = `id_Naudotojas`, `Name` = `Vardas`, `Role` = rolės pavadinimas (`Vairuotojas`, `Administratorius`, `Aiksteles_savininkas`).
- Backend'as neperadresuoja: neprisijungus grąžina **401**, neturint teisių – **403**.
- Frontend'e `Layout.jsx` saugo maršrutus: neprisijungęs → `/`; prisijungęs viešame lange → rolės pagrindinis langas; netinkama rolė → „Prieiga negalima“. `api.js` gavęs 401 (ne `/auth/` užklausai) grąžina į prisijungimą.
- Administratorius gali atidaryti ir savininko langus (mato tik savo aikšteles).

### Kodo konvencijos
- **Pavadinimai = DB stulpeliai.** Modelių savybės, DbSet'ai ir JSON laukai rašomi tiksliai kaip `schema.sql` (pvz., `Zonos_pavadinimas`, `fk_Naudotojasid_Naudotojas`). JSON nekeičiamas į camelCase (`PropertyNamingPolicy = null`).
- Laikas (`TimeOnly`) JSON'e siunčiamas `HH:mm:ss` formatu (frontend'e `laikasDB()`), `"07:30"` backend'as atmes.
- Visi naudotojui matomi tekstai ir klaidų pranešimai – **lietuviškai**, kaip prototipe. Komentarai trumpi, lietuviški.
- Be papildomų bibliotekų, be abstrakcijų sluoksnių. `styles.css` nekeičiamas.
- Kaskadinis šalinimas, kur DB FK neturi `ON DELETE CASCADE`, daromas ranka (`ExecuteDeleteAsync`) – žr. `AppDbContext.TrintiNaudotojaAsync`, `ZonosController.Delete`.

---

## Prielaidos

Sprendimai, kurių ataskaita ar DB schema tiesiogiai neapibrėžia:

1. **Zonos šalinimas** draudžiamas, jei zonoje yra aktyvių parkavimų. Kitu atveju kartu ištrinamos zonos baigtos sesijos ir jų mokėjimai (FK `Parkavimo_sesija → Parkavimo_zona` neturi kaskados). Koordinatės ir apmokestinimo laikai trinami DB kaskada.
2. **Naudotojo / paskyros šalinimas** ištrina visus susijusius duomenis: sesijų mokėjimus, sesijas, aikštelių ir automobilių užklausas, aikšteles, sukurtus šablonus. Savo paskyros pašalinti negalima, kol yra aktyvus parkavimas; reikia įvesti slaptažodį. Administratorius negali pašalinti savęs ir pakeisti savo rolės.
3. **Automobilio pašalinimas iš paskyros** ištrina tik ryšį `Naudotojo_transporto_priemone`, ne patį `Transporto_priemone` įrašą (jis gali būti naudojamas sesijose ar kitų naudotojų). Automobilio su aktyviu parkavimu pašalinti negalima.
4. **Pridedant automobilį**, kurio valstybinis numeris jau yra DB, susiejama su esamu įrašu (ryšys M:N), naujas nekuriamas.
5. **Pranešimų šablonas**: prototipo laukų „Tema“ / „Turinys“ DB lentelėje `Pranesimo_sablonas` nėra, todėl naudojami `Pavadinimas`, `Tipas`, `Aprasymas`. `Fono_spalva` redagavimo formoje neredaguojama (rodoma peržiūroje) – ją keičia šablono dizaino langas (žr. 20 p.). Šablono pavadinimas turi būti unikalus.
6. **Automobilių užklausos būsena**: lentelė `Automobilio_registravimo_uzklausa` neturi `Busena` stulpelio, todėl sąraše būsena išvedama iš `Uzklausos_automobilis`: jei yra bent vienas laukiantis (arba automobilių nėra) – „Laukiama“, kitaip jei yra bent vienas patvirtintas – „Patvirtinta“, kitaip – „Atmesta“.
7. **Patvirtinus / atmetus aikštelės užklausą** sukuriamas `Pranesimas` ir `Pranesimo_gavejas` aikštelės savininkui. Sprendimą galima priimti tik užklausai, kurios būsena „Laukiama“.
8. **Parkavimo suma** = trukmė, suapvalinta **į viršų** iki zonos `Skaiciuojama_intervalas_min` (jei nenurodytas – 1 min.), mažiausiai vienas intervalas, × `Tarifas_val` / 60, suapvalinta iki centų. `Apmokestinimo_laikas` (apmokestinimo valandos) sumai **įtakos neturi** – jos tik rodomos zonos lange.
9. **Užbaigus parkavimą** sukuriamas `Mokejimas` su `Ar_apmoketa = false`; `Mokejimo_budas` = 1 (susieta kortelė), jei naudotojas turi `Mokejimo_tokenas`, kitaip 2 (PaySera). Kol automobilis turi neapmokėtą sesiją, naujo parkavimo su juo pradėti negalima.
10. **Mok langas** atidaromas `Mok?id=<id_Parkavimo_sesija>` ir sesiją gauna per `GET /api/parkavimas/{id}` (maršruto `state` iš „Užbaigti parkavimą“ – tik greitas kelias, kol užkraunama). Be `id` rodomi brūkšniai. Jau apmokėtai sesijai rodomas pranešimas, mokėjimo dalis paslepiama. Užbaigto, bet neapmokėto parkavimo `Laikm` lange rodoma nuoroda „Apmokėti“.
11. **Rolės pakeitimas** (administratoriaus) įsigalioja naudotojui prisijungus iš naujo (rolė saugoma cookie). `GET /api/auth/me` rolę visada skaito iš DB.
12. **Administratorius** paveldi aikštelės savininko langus; mato ir valdo tik savo aikšteles.
13. **Aikštelė**: registruojant `Laisvu_vietu_skaicius` = `Vietu_skaicius` ir sukuriama užklausa „Laukiama“. Redaguojant vietų skaičius negali būti mažesnis už užimtų; laisvų vietų skaičius perskaičiuojamas. Šalinti galima tik kai aikštelėje nėra automobilių (laisvų = visų). Darbo pradžia turi būti ankstesnė už pabaigą.
14. **Ataskaitos**: yra tik vienas tipas – „Zonų užimtumo“ (parkavimų skaičius, suma, vidutinė trukmė pagal zonas). Įtraukiamos sesijos, kurių `Pradzia` patenka į [nuo; iki] (imtinai, visa „iki“ diena).
15. **Savaitės dienų** pavadinimai rodomi su lietuviškomis raidėmis pagal `id` (DB `name` stulpelyje jos be diakritikų).
16. Prototipe yra **41** HTML langas (ne 42) – realizuoti visi 41 maršrutai.
17. Minimalus slaptažodžio ilgis – 6 simboliai. El. pašto formatas tikrinamas paprastu šablonu, el. paštas turi būti unikalus.
18. **Įvažiavimo tikrinimas** (`Ivaz_tikr`, 2.2.8) vykdomas dviem žingsniais, kaip sekos diagramoje: `POST /api/ivaziavimai/atpazinti` (nuotrauka) grąžina atpažintą numerį patvirtinti, `POST /api/ivaziavimai` (patvirtintas / pataisytas numeris) priima sprendimą ir sukuria `Ivaziavimo_irasas`. Įrašas kuriamas tik patvirtinus numerį; atpažinimo rezultatas iki patvirtinimo laikomas serverio atmintyje 30 min. (vienas patvirtinimas vienai nuotraukai).
    - Funkciją gali naudoti **visos rolės**: aktorius ataskaitoje – vairuotojas, o aikštelės savininkas ir administratorius paveldi vairuotojo galimybes (apibendrinimo ryšys PA diagramoje). Pasirinkti galima tik administratoriaus patvirtintas aikšteles.
    - **Leidimas** = numeris yra aikštelės `Uzklausos_automobilis` su `Busena` = Patvirtinta ir `Galioja_iki` ≥ šiandien (arba NULL). Darbo laikas ir laisvų vietų skaičius ataskaitoje netikrinami, todėl į sprendimą neįtraukti, o `Laisvu_vietu_skaicius` nekeičiamas (įvažiavimas fiksuoja tik bandymą).
    - Numeriai lyginami be tarpų ir brūkšnelių, didžiosiomis raidėmis; `Atpazintas_numeris` saugomas patvirtintas numeris formatu `ABC 123`. Jei vairuotojas numerį pataisė rankiniu būdu, `Atpazinimo_patikimumas` = NULL (OCR patikimumas jam netaikomas). `fk_Transporto_priemoneid` – pagal `Transporto_priemone.Valstybinis_numeris` (nėra – NULL).
    - **OCR** – lokali `Tesseract` biblioteka (`tessdata_fast` anglų modelis, tik A–Z ir 0–9): keli bandymai (skirtingi segmentavimo režimai; neradus patikimo numerio – nuotrauka pasukama ±8° ir ±15°, naudojami dvispalviai Otsu ir Sauvola vaizdai), greta esantys žodžiai sujungiami (Tesseract numerį dažnai suskaido į „EBO“ ir „666“), panašūs simboliai taisomi (0↔O, 1↔I, 8↔B…, daugiausia 2 simboliai). Laimi LT formato numeris (3 raidės + 3 skaitmenys), kurį rado daugiausia bandymų; kai tą patį numerį randa du bandymai, kiti nebevykdomi. Nepatikimi kandidatai (fono triukšmas) atmetami: LT numeris be taisymų – nuo 30 %, su taisymais – nuo 50 %, kito formato – nuo 60 %. Patikimumas – didžiausias to numerio Tesseract patikimumas (0–1). Numerio neradus vairuotojas jį įveda ranka. Tikslumas vidutinis: geriausiai veikia, kai numeris užima didesnę kadro dalį ir pasuktas ne daugiau nei ~20°; vardiniai numeriai (pvz., „JUSTO“) automatiškai neatpažįstami.
    - Formatas tikrinamas pagal failo turinį (JPG / PNG), daugiausia 10 MB. Nuotrauka išsaugoma `uploads/ivaziavimai/<data>_<laikas>.jpg|png` (tos pačios sekundės failams pridedama `_2`, `_3`). Nuotraukos per API neteikiamos (`UseStaticFiles` nėra) – jos saugomos tik įrašo istorijai; lange rodoma vietinė peržiūra.
    - Mygtukas „Naudoti pavyzdinę nuotrauką“ (kaip prototipe) sugeneruoja automobilio paveikslėlį su numeriu `LKA 123` ir jį tikrina tuo pačiu keliu.
19. Visi laikai serveryje saugomi kaip vietinis serverio laikas be laiko zonos; laikmatis frontend'e koreguojamas pagal serverio laiką (`Serverio_laikas`).
20. **Šablono kūrimas su dizainu** (2.2.24, kaip sekos diagramoje ir prototipe): `Sabl_kur` duomenis tik patikrina (`POST /api/sablonai/tikrinti` – privalomas ir unikalus pavadinimas) ir perduoda juos `Sabl_diz` (per maršruto `state`). Šablonas išsaugomas (`POST /api/sablonai` su `Fono_spalva`) tik `Sabl_diz` lange paspaudus „Patvirtinti šabloną“; grįžus iš dizaino lango įvesti duomenys atkuriami. Atidarius `Sabl_diz` tiesiogiai (be duomenų) siūloma grįžti į kūrimo langą.
    - DB dizainui turi tik `Fono_spalva`, todėl **stiliai apibrėžti kode** (`SablonaiController.Stiliai` ir `Sabl_diz.jsx` `STILIAI`): Mėlynas `#D1ECF1`, Žalias `#D4EDDA`, Gintarinis `#FFF3CD`, Rausvas `#F8D7DA`, Paprastas `#FFFFFF`. Kitos reikšmės atmetamos. Prototipo 4 stiliams pridėtas „Rausvas“, nes jį naudoja `seed.sql` šablonas „Neapmokėtas parkavimas“.
    - Numatytasis stilius parenkamas pagal `Tipas` („Priminimas“, „Įspėjimas“ – gintarinis, kiti – mėlynas). Peržiūroje (`Sabl_diz`, `Sabl_red`, `Pran_perz`) šablono antraštės fonas = `Fono_spalva`, antraštė – `Pavadinimas`, turinys – `Aprasymas`.
    - Esamo šablono dizainą galima keisti `Sabl_diz?id=<id>` (nuoroda iš `Sabl_red` peržiūros) – `PUT /api/sablonai/{id}/dizainas`.
21. **Pranešimų siuntimas** (2.2.23): `Pran_siunt` → `Pran_perz` (peržiūra) → „Patvirtinti siuntimą“ (`POST /api/pranesimai`). Pranešimas „siunčiamas“ sistemos viduje – sukuriamas `Pranesimas` ir po vieną `Pranesimo_gavejas` (`Perskaitytas` = false) kiekvienam gavėjui; el. paštu nesiunčiama.
    - Pasirinkus šabloną, tema ir tekstas užpildomi šablono `Pavadinimas` ir `Aprasymas` (juos galima pakeisti); galima siųsti ir „Be šablono“. `Pranesimas` saugo galutinę temą ir tekstą, todėl pašalinus šabloną pranešimai lieka (FK `SET NULL`).
    - Gavėjai: „Visi vairuotojai“ / „Aikštelių savininkai“ – `Gaveju_grupe` = rolės id, gavėjai – visi tos rolės naudotojai siuntimo metu; „Pasirinkti naudotojai“ – `Gaveju_grupe` = NULL, gavėjai – pažymėti naudotojai (bet kurios rolės, sąrašas iš `GET /api/naudotojai`).
    - Validacija: tema ir tekstas privalomi, ne ilgesni nei 255 simboliai; grupėje turi būti bent vienas naudotojas arba pasirinktas bent vienas gavėjas; šablonas (jei nurodytas) turi egzistuoti. Klaida rodoma peržiūros lange, kaip prototipe.
    - `Pran_perz` be parametrų rodo **išsiųstų pranešimų sąrašą** (gavėjų skaičius, kiek perskaitė), `Pran_perz?id=<id>` – pranešimo informaciją ir gavėjus su perskaitymo būsena (į sąrašą patenka ir automatiniai pranešimai apie aikštelių užklausas). Į sąrašą veda mygtukas „Išsiųsti pranešimai“ siuntimo lange (prototipe jo nėra).
    - Naudotojo gautų pranešimų langas nerealizuotas – prototipe tokio lango nėra; perskaitymo būsena DB keičiama tik `seed.sql` duomenyse.
22. **Zonų žemėlapis ir valdymas** (`Vair_pagr`, `Zon_vald`, `Zon_kur`, `Zon_prid_patv`, `Zon_red`, `Zon_red_patv`, 2.2.7 / 2.2.18–2.2.20):
    - Žemėlapis realizuotas naudojant `leaflet` su nemokamais OpenStreetMap sluoksniais (`tile.openstreetmap.org`, be API rakto ir prisijungimo), veikia per visą ekraną po navigacijos juosta su suskleidžiamais overlay langais (sąrašas, kūrimas, redagavimas, apmokestinimo laikų ir zonos informacijos popupai), GPS vietos nustatymu ir gyvu serverio laikrodžiu (mokamo/nemokamo laiko būsena). Vairuotojas mato tik aktyvias zonas.
    - Kadangi DB lentelė `Parkavimo_zona` neturi atskiro spalvos stulpelio, standartinės spalvos (Raudonoji, Geltonoji, Mėlynoji, Žalioji, Oranžinė) koduojamos `Zonos_pavadinimas` priešdėlyje (kaip `seed.sql`), o bet kuri kita pasirinkta spalva – `[#RRGGBB]` priešdėliu; sąsajoje rodoma spalvinė žymė ir švarus pavadinimas. Neaktyvios zonos administratoriui žymimos brūkšnine linija.
    - Pridedant arba redaguojant zoną būtini bent 3 ribos taškai; taškus galima pridėti spaudžiant žemėlapyje, perkelti tempiant pele arba pašalinti dešiniuoju pelės klavišu (arba mygtukais „Atšaukti paskutinį tašką“ / „Išvalyti taškus“). Serveris tikrina, ar naujos / pakeistos zonos daugiakampis nesikerta su kitomis esamomis zonomis.
    - Apmokestinimo laikų parinktis „Pirmadienis–Penktadienis“ formoje išskleidžiama į 5 `Apmokestinimo_laikas` įrašus (`Diena` 1–5). Redaguojant zoną esamos koordinatės ir apmokestinimo laikai ištrinami ir įrašomi iš naujo.
23. **Apmokėjimas (2.2.11, 2.2.12)** – `MokejimaiController` (`api/mokejimai`). Tikros išorinės sistemos jungiamos **tik bandomuoju režimu** (pinigai neimami): **PaySera Checkout** (naujasis API, projektas „Testavimo režime“) vienkartiniam mokėjimui, **Stripe** (test raktai) susietai kortelei ir automatiniam nuskaitymui – PaySera viešai neteikia kortelių išsaugojimo pakartotiniams nuskaitymams, todėl ataskaitos aktorių „Bankas“ realizuoja Stripe. Be raktų (žr. „Paleidimas → 4. Mokėjimai“) veikia imitaciniai `PaySera_sas` / `Banko_sas` langai. Integracija be SDK (REST per `HttpClient`), papildomų bibliotekų nėra. Mokėti galima tik savo užbaigtą ir neapmokėtą sesiją (svetima – 404, jau apmokėta – 400).
    - Mokėjimo būdo vairuotojas nesirenka: kaip ataskaitos «extend» ryšiuose, jis nustatomas pagal tai, ar `Naudotojas.Mokejimo_tokenas` netuščias. `POST {id}/inicijuoti` būdą suderina su dabartine kortelės būsena (kortelė galėjo būti susieta / atsieta po užbaigimo) ir grąžina `Isorine`: `paysera` (su `Nuoroda` į paysera.com), `stripe`, `paysera_imitacija` arba `banko_imitacija`.
    - **PaySera**: OAuth2 `client_credentials` žetonas (`ClientId` / `ClientSecret`, laikomas atmintyje iki galiojimo pabaigos) → `POST merchant-order/integration/v1/orders` (suma centais, `EUR`, `reference` = `<id_Mokejimas>-<unix laikas>`, grįžimo ir webhook adresai) → `POST checkout-payment-link/integration/v1/payment-links` (grąžina `payment_url`, į kurį nukreipiamas vairuotojas). PaySera užsakymo id saugomas `Transakcijos_id` (kol neapmokėta – tai tik nuoroda į užsakymą). Patvirtinimas: grįžus į `Mok` (`POST {id}/paysera/tikrinti` → `GET orders/{id}`, būsena `paid`) arba per webhook (`POST paysera/callback`, be prisijungimo; tikrinamas `X-Paysera-Signature` = HMAC-SHA256(kūnas, `ClientSecret`), būsena, suma ir `EUR`). `referrer` nesiunčiamas, todėl svetainės patvirtinimas nereikalingas.
    - **Stripe**: kortelė susiejama per Stripe Checkout (`mode=setup`, `allowed_payment_method_types[]=card`) – kortelės duomenys į mūsų sistemą nepatenka; `Mokejimo_tokenas` = `cus_…|pm_…` (DB schema nekeičiama). Stripe siunčiamas tik naudotojo id (metadata), ne vardas ar el. paštas. Nuskaitymas – `PaymentIntent` su `off_session=true, confirm=true`, `Idempotency-Key` pagal mokėjimą ir kortelę (dvigubo nuskaitymo apsauga). `Transakcijos_id` = PaymentIntent id (`pi_…`). Seed tokenai (`tok_test_…`) nėra Stripe – su Stripe raktu kortelę reikia susieti iš naujo.
    - Nesėkmingas mokėjimas (atšaukta, trūksta lėšų, kortelė atmesta) nieko nekeičia – mokėjimas lieka neapmokėtas („skola“), todėl tuo automobiliu naujo parkavimo pradėti negalima, kol nebus apmokėta (bandyti galima kartoti iš `Mok`).
    - Imitacijos (be raktų): `POST {id}/paysera` / `POST {id}/bankas` su `{ Ar_apmoketa }`, `Transakcijos_id` = `PAYSERA-…` / `BANK-TX-…`. Kai tikra sistema sukonfigūruota, imitacinis `paysera` endpoint'as atmetamas, o `bankas` vykdo tikrą Stripe nuskaitymą.
    - **Skolos**: paskyros peržiūros lange rodoma lentelė „Neapmokėti parkavimai“ (`GET api/mokejimai/skolos` – savo užbaigtos sesijos su `Ar_apmoketa != true`) su mygtuku „Sumokėti skolą“, kuris atidaro `Mok?id=…`. Jei skolų nėra, lentelė nerodoma.
    - **Kortelės susiejimas** (ataskaitoje atskiro panaudojimo atvejo nėra, bet jo reikia sąlygai „susieta kortelė“) – paskyros peržiūros lange, komponentas `components/MokejimoKortele.jsx`: `GET/DELETE kortele`, `POST kortele/susieti`, `POST kortele/patvirtinti`. Be Stripe susiejama imitacinė kortelė `tok_demo_…`.