# Užduočių tekstai komandai (AI asistentui)

Kiekvienas skyrius – **savarankiškas** tekstas: nukopijuokite visą savo skyrių (nuo „Tu dirbi…“ iki pabaigos) į AI asistentą (pvz., Claude Code), atidarytą repozitorijos šakniniame kataloge. Prieš pradėdami:

1. Paimkite naujausią kodą ir pasidarykite savo šaką (pvz., `git checkout -b <vardas>-funkcija`).
2. Paleiskite sistemą pagal `README.md` (phpMyAdmin → importuoti `database/schema.sql`, po to `database/seed.sql`; `cd backend/Parktronikai.Api && dotnet run`; `cd frontend && npm install && npm run dev`; http://localhost:5173, slaptažodis visiems `Test123!`).
3. Pasiruoškite L4 ataskaitą (`new_L4_Parkavimo_Sistema_Ataskaita.docx`): savo panaudojimo atvejo aprašą, robastumo ir sekų diagramas. AI asistentas ataskaitos nemato – kartu su užduoties tekstu įklijuokite atitinkamų skyrių tekstą arba diagramų paveikslėlius.

---

## 1. Julius – parkavimo zonų pridėjimas / redagavimas su koordinatėmis žemėlapyje

```text
Tu dirbi su komandiniu KTU ISP projektu „Parkavimo vietų informacinė sistema“ (komanda „Parktronikai“).
Repozitorijos šaknyje: database/ (schema.sql, seed.sql), backend/Parktronikai.Api/ (ASP.NET Core 8 Web API,
EF Core + Pomelo MySQL, BCrypt), frontend/ (React + Vite + react-router-dom, be UI bibliotekų),
Parktronikai/ (statinis HTML prototipas – išvaizdos šaltinis). Pirmiausia perskaityk README.md
(skyriai „Architektūra ir kaip tęsti“, „Prielaidos“) – ten aprašytos konvencijos.

KAS JAU VEIKIA (nekeisk to elgesio):
- Prisijungimas/registracija, paskyra, parkavimo pradžia/pabaiga, aikštelės, naudotojai, šablonai, ataskaitos.
- backend/Parktronikai.Api/Controllers/ZonosController.cs ([Route("api/zonos")], [Authorize]):
  GET /api/zonos – zonų sąrašas (Parkavimo_zona įrašai, be koordinačių);
  GET /api/zonos/{id} – { Zona, Apmokestinimo_laikai: [{ Diena, Dienos_pavadinimas, Pradzios_laikas, Pabaigos_laikas }] };
  DELETE /api/zonos/{id} – tik administratoriui (Roles.AdministratoriusVardas); draudžia, jei yra aktyvių sesijų.
- Frontend: Zon_vald.jsx (zonų sąrašas + kortelė „Zonų žemėlapis – realizuos Julius“), Zon_sal.jsx (šalinimas),
  Vair_pagr.jsx (vairuotojo zonų sąrašas + kortelė „Zonų žemėlapis – realizuos Julius“), Zon_info.jsx
  (zonos informacija, „Pasirinkti zoną“ -> parkavimas; atidaroma /Klientu_dalis/Zon_info?id=<id_Parkavimo_zona>).

TAVO UŽDUOTIS (ataskaitos panaudojimo atvejai 2.2.19 „Pridėti zoną“, 2.2.20 „Redaguoti zoną“, 2.2.18/2.2.7
– zonų atvaizdavimas žemėlapyje):
1. Backend (išplėsk ZonosController.cs, administratoriaus metodams [Authorize(Roles = Roles.AdministratoriusVardas)]):
   - POST /api/zonos – sukuria Parkavimo_zona + Parkavimo_zonos_koordinate (bent 3 taškai, Eiliskumo_numeris 1..n)
     + Apmokestinimo_laikas eilutes; validacija (pavadinimas privalomas, Tarifas_val > 0, laikai pradžia < pabaiga, Diena 1..7);
   - PUT /api/zonos/{id} – atnaujina zoną; koordinates ir apmokestinimo laikus paprasčiausia ištrinti ir įrašyti iš naujo;
   - koordinačių grąžinimas žemėlapiui: arba GET /api/zonos/{id} papildyk lauku Koordinates, arba naujas
     GET /api/zonos/zemelapis, grąžinantis visas zonas su koordinatėmis (seed.sql jau turi 20 koordinačių 5 zonoms).
2. Frontend:
   - frontend/src/pages/Parkavimo_zonos/Zon_kur.jsx – dabar statinis (yra <Realizuos kas="Julius" />). Padaryk veikiančią
     formą su taškų žymėjimu žemėlapyje; „Išsaugoti zoną“ veda į Zon_prid_patv (dialogas);
   - Zon_prid_patv.jsx (dialogas, <DialogPage fonas=...>) – patvirtinimas ir POST; po sėkmės grįžti į Zon_vald;
   - Zon_red.jsx (atidaroma ?id=<id>) ir Zon_red_patv.jsx (dialogas) – redagavimas su PUT;
   - Zon_vald.jsx ir Vair_pagr.jsx – vietoje kortelės „Zonų žemėlapis – realizuos Julius“ – žemėlapis su zonų
     poligonais; Vair_pagr paspaudus zoną -> /Klientu_dalis/Zon_info?id=<id>;
   - pašalink <Realizuos kas="Julius" /> ir neberealizuotų vietų komentarus tik savo languose.
   Prototipas žemėlapiui naudoja <svg class="map"> (stiliai jau yra styles.css: .map, .map.muted ir kt.) –
   pirmenybė paprastam SVG (platuma/ilguma projektuojamos į viewBox). Papildomų bibliotekų projekte nenaudojame;
   jei manai, kad būtina (pvz., Leaflet), pirma paklausk manęs, nediek savavališkai.

DB LENTELĖS (stulpelių pavadinimai – tiksliai tokie):
- Parkavimo_zona(Zonos_pavadinimas, Adresas, Tarifas_val, Skaiciuojama_intervalas_min, Mokejimo_gavejas, Ar_aktyvi, id_Parkavimo_zona)
- Parkavimo_zonos_koordinate(Eiliskumo_numeris, Platuma, Ilguma, id_Parkavimo_zonos_koordinate, fk_Parkavimo_zonaid_Parkavimo_zona) – ON DELETE CASCADE
- Apmokestinimo_laikas(Pradzios_laikas time, Pabaigos_laikas time, Diena -> Savaites_diena 1..7, id_Apmokestinimo_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) – ON DELETE CASCADE
Modeliai jau yra: backend/Parktronikai.Api/Models/*.cs, DbSet'ai – Data/AppDbContext.cs.

TAISYKLĖS (privaloma):
- DB schemos NEKEISK (jokių migracijų, naujų lentelių/stulpelių; database/*.sql nekeičiami).
- Nekeisk kitų narių funkcijų ir jau veikiančių endpoint'ų elgesio (Kasparas – mokėjimai, Gustas – pranešimai,
  Dominykas – automobilių užklausos, Domas – įvažiavimo tikrinimas).
- Išvaizda kaip prototipe (Parktronikai/Parkavimo_zonos/*.html, Parktronikai/Klientų_dalis/Vair_pagr.html):
  markup'ą kopijuok, frontend/src/styles.css NEKEISK, tekstai lietuviškai.
- Konvencijos: savybių/JSON laukų pavadinimai = DB stulpeliai; klaidos {message} arba {message, errors:{Laukas: tekstas}};
  laikas JSON'e "HH:mm:ss" (frontend'e utils.js laikasDB()); dienų pavadinimai – utils.js DIENOS.
- Be repository/service sluoksnių, be testų, trumpi lietuviški komentarai.

KĄ GRĄŽINTI IR KAIP PATIKRINTI:
- Pakeitimai tik minėtuose failuose (+ prireikus src/utils.js pagalbinės funkcijos).
- `dotnet build` (backend/Parktronikai.Api) ir `npm run build` (frontend) – be klaidų.
- Rankiniu būdu (admin@parkavimas.lt / Test123!): sukurti zoną su ≥3 taškais ir apmokestinimo laikais -> ji matoma
  Zon_vald sąraše ir žemėlapyje; redaguoti ją; vairuotojas (jonas@parkavimas.lt) mato ją Vair_pagr žemėlapyje ir
  paspaudęs atidaro Zon_info, gali pradėti parkavimą; netinkami duomenys rodo lietuviškas klaidas prie laukų.
- README.md lentelėje „Funkcijų būsena“ pakeisk savo eilučių būseną į „Realizuota“, „Prielaidos“ papildyk, jei priėmei sprendimų.
- Pabaigoje trumpai surašyk, kuriuos failus pakeitei ir kokius endpoint'us pridėjai.
```

---

## 2. Kasparas – mokėjimo forma (PaySera) ir automatinis nuskaitymas (bankas)

```text
Tu dirbi su komandiniu KTU ISP projektu „Parkavimo vietų informacinė sistema“ (komanda „Parktronikai“).
Repozitorijos šaknyje: database/ (schema.sql, seed.sql), backend/Parktronikai.Api/ (ASP.NET Core 8 Web API,
EF Core + Pomelo MySQL, BCrypt), frontend/ (React + Vite + react-router-dom, be UI bibliotekų),
Parktronikai/ (statinis HTML prototipas – išvaizdos šaltinis). Pirmiausia perskaityk README.md
(skyriai „Architektūra ir kaip tęsti“, „Prielaidos“) – ten aprašytos konvencijos.

KAS JAU VEIKIA (nekeisk to elgesio):
- backend/Parktronikai.Api/Controllers/ParkavimasController.cs ([Route("api/parkavimas")], [Authorize]):
  POST tikrinti / POST pradeti – neleidžia pradėti parkavimo, jei automobilis turi aktyvią sesiją ARBA
  sesiją su Mokejimas.Ar_apmoketa != true (2.2.7);
  GET aktyvios; GET {id} – sesijos duomenys: id_Parkavimo_sesija, Pradzia, Pabaiga, Mokejimo_suma, Ar_aktyvi,
  id_Parkavimo_zona, Zonos_pavadinimas, Tarifas_val, Skaiciuojama_intervalas_min, id_Transporto_priemone,
  Valstybinis_numeris, Marke, Modelis, Mokejimo_budas, Ar_apmoketa, Serverio_laikas;
  POST {id}/uzbaigti – užbaigia sesiją, apskaičiuoja Mokejimo_suma ir sukuria Mokejimas įrašą su
  Ar_apmoketa = false, Mokejimo_budas = 1 (Susieta_kortele), jei Naudotojas.Mokejimo_tokenas netuščias, kitaip 2 (PaySera);
  grąžina tuos pačius sesijos duomenis.
- frontend/src/pages/Aktyvus_parkavimas/Laikm.jsx – po „Užbaigti“ daro navigate('/Aktyvus_parkavimas/Mok', { state: <sesijos duomenys> }).
- Mok.jsx – rodo suvestinę iš location.state (atidarius tiesiogiai – brūkšniai), mokėjimo dalis statinė, yra <Realizuos kas="Kasparas" />.
- PaySera_sas.jsx ir Banko_sas.jsx – statiniai „išorinių sistemų“ langai (maršrutai su isorinis: true, be viršutinės juostos).
- Pask_perz.jsx rodo „Mokėjimo kortelė: Susieta/Nesusieta“ (GET /api/paskyra grąžina Kortele_susieta).
  Kortelės susiejimo (Mokejimo_tokenas įrašymo) UI dabar nėra niekur.

TAVO UŽDUOTIS (ataskaitos 2.2.11 „Apmokėti sumą“, 2.2.12 „Automatiškai nuskaityti sumą“, extend ryšiai iš 2.2.10):
1. Backend – naujas MokejimaiController.cs ([Route("api/mokejimai")], [Authorize]) arba metodai ParkavimasController.cs:
   - mokėjimo inicijavimas sesijai (tik savo sesijai, tik jei Mokejimas.Ar_apmoketa == false);
   - PaySera kelias: grąžina duomenis PaySera_sas langui, o „patvirtinus“ PaySera lange – Mokejimas: Ar_apmoketa = true,
     Mokejimo_data = šiandien (Pagalba.Siandien()), Transakcijos_id = sugeneruotas id; atšaukus – lieka neapmokėta;
   - banko kelias (Mokejimo_budas 1): automatinis nuskaitymas per Banko_sas imitaciją tuo pačiu principu;
   - (jei reikia pagal ataskaitą) kortelės susiejimas – Naudotojas.Mokejimo_tokenas įrašymas/išvalymas.
   Tikros PaySera/banko integracijos su raktais nedaryk be mano sutikimo – PaySera_sas ir Banko_sas prototipe yra
   imituojami išorinių sistemų langai; jokių slaptų raktų į repozitoriją nekelk.
2. Frontend:
   - Mok.jsx – patikimiau imti sesiją per ?id=<id_Parkavimo_sesija> ir GET /api/parkavimas/{id} (state gali būti
     paliktas kaip greitas kelias; tuomet Laikm.jsx navigate papildyk ?id=); „Apmokėti“ – pagal Mokejimo_budas veda į
     PaySera_sas arba Banko_sas; jau apmokėtai sesijai rodomas pranešimas;
   - PaySera_sas.jsx, Banko_sas.jsx – veikiantys imitaciniai langai (patvirtinti/atšaukti) su grįžimu į sistemą
     (pvz., į Vair_pagr su sėkmės pranešimu arba atgal į Mok su klaida);
   - pašalink <Realizuos kas="Kasparas" /> tik savo languose.

DB LENTELĖS (stulpelių pavadinimai – tiksliai tokie):
- Mokejimas(Mokejimo_data date, Transakcijos_id, Ar_apmoketa, Mokejimo_budas -> Mokejimo_tipas, id_Mokejimas,
  fk_Parkavimo_sesijaid_Parkavimo_sesija UNIQUE) – vienai sesijai vienas mokėjimas (jau sukuriamas užbaigiant).
- Mokejimo_tipas: 1 Susieta_kortele, 2 PaySera (konstantos Models/Konstantos.cs -> MokejimoBudai).
- Parkavimo_sesija(Pradzia, Pabaiga, Mokejimo_suma, Ar_aktyvi, ..., fk_Naudotojasid_Naudotojas, ...).
- Naudotojas.Mokejimo_tokenas.
Modeliai jau yra: backend/Parktronikai.Api/Models/*.cs, DbSet'ai – Data/AppDbContext.cs.

TAISYKLĖS (privaloma):
- DB schemos NEKEISK (jokių migracijų, naujų lentelių/stulpelių; database/*.sql nekeičiami).
- Nekeisk sumos skaičiavimo ir parkavimo pradžios/pabaigos logikos (bendra dalis), nebent rastum klaidą – tada pranešk.
- Nekeisk kitų narių funkcijų (Julius – zonos/žemėlapis, Gustas – pranešimai, Dominykas – automobilių užklausos, Domas – įvažiavimas).
- Išvaizda kaip prototipe (Parktronikai/Aktyvus_parkavimas/Mok.html, PaySera_sas.html, Banko_sas.html):
  frontend/src/styles.css NEKEISK, tekstai lietuviškai.
- Konvencijos: savybių/JSON laukų pavadinimai = DB stulpeliai; klaidos {message} arba {message, errors}; laikas – Pagalba.Dabar().
- Be repository/service sluoksnių, be papildomų bibliotekų, be testų, trumpi lietuviški komentarai.

KĄ GRĄŽINTI IR KAIP PATIKRINTI:
- `dotnet build` ir `npm run build` – be klaidų.
- Rankiniu būdu: jonas@parkavimas.lt / Test123! -> pradėti parkavimą -> užbaigti -> Mok -> apmokėti (PaySera kelias);
  po apmokėjimo DB Mokejimas.Ar_apmoketa = 1, užpildyti Mokejimo_data ir Transakcijos_id, ir tuo pačiu automobiliu vėl
  galima pradėti parkavimą (prieš apmokėjimą – neleidžiama). Patikrink ir banko kelią naudotojui su Mokejimo_tokenas.
  Svetimos sesijos apmokėti neleidžiama (404/403), dvigubas apmokėjimas – klaida.
- README.md lentelėje „Funkcijų būsena“ pakeisk savo eilučių būseną, „Prielaidos“ papildyk savo sprendimais.
- Pabaigoje trumpai surašyk pakeistus failus ir naujus endpoint'us.
```

---

## 3. Gustas – pranešimų siuntimas ir šablono dizainas

```text
Tu dirbi su komandiniu KTU ISP projektu „Parkavimo vietų informacinė sistema“ (komanda „Parktronikai“).
Repozitorijos šaknyje: database/ (schema.sql, seed.sql), backend/Parktronikai.Api/ (ASP.NET Core 8 Web API,
EF Core + Pomelo MySQL, BCrypt), frontend/ (React + Vite + react-router-dom, be UI bibliotekų),
Parktronikai/ (statinis HTML prototipas – išvaizdos šaltinis). Pirmiausia perskaityk README.md
(skyriai „Architektūra ir kaip tęsti“, „Prielaidos“) – ten aprašytos konvencijos.

KAS JAU VEIKIA (nekeisk to elgesio):
- backend/Parktronikai.Api/Controllers/SablonaiController.cs ([Route("api/sablonai")], tik administratoriui):
  GET, GET {id}, POST, PUT {id}, DELETE {id}. Redaguojami laukai: Pavadinimas (privalomas, unikalus), Tipas, Aprasymas;
  Sukurimo_data = šiandien, fk_Naudotojasid_Naudotojas = dabartinis administratorius. Fono_spalva formoje NEREDAGUOJAMA.
- Frontend: Sabl_perz.jsx (sąrašas), Sabl_kur.jsx (kūrimas – išsaugo iškart ir grįžta į Sabl_perz; prototipe forma
  vedė į Sabl_diz.html), Sabl_red.jsx (redagavimas; peržiūroje Fono_spalva naudojama kaip antraštės fonas),
  Sabl_sal.jsx (šalinimas). Prielaida: prototipo „Tema“/„Turinys“ laukų DB nėra, naudojami Pavadinimas/Tipas/Aprasymas.
- Statiniai langai su <Realizuos kas="Gustas" />: Administravimas/Sabl_diz.jsx, Pran_siunt.jsx (forma veda į Pran_perz),
  Pran_perz.jsx. Admin_pagr.jsx turi nuorodą į Pran_siunt.
- UzklausosController.cs, patvirtinus/atmetus aikštelės užklausą, jau kuria Pranesimas (Tema, Tekstas, Issiuntimo_data,
  be šablono, Gaveju_grupe = NULL) + Pranesimo_gavejas (Perskaitytas = false) aikštelės savininkui. seed.sql turi 3 pranešimus.

TAVO UŽDUOTIS (ataskaitos 2.2.23 „Siųsti pranešimus“ ir 2.2.24 šablono dizaino dalis – „estetiško šablono generavimas“):
1. Backend:
   - SablonaiController.cs – papildyk dizaino išsaugojimu (Fono_spalva ir kt. dizaino nustatymai, tik esamuose stulpeliuose);
   - naujas PranesimaiController.cs ([Route("api/pranesimai")], [Authorize(Roles = Roles.AdministratoriusVardas)]):
     siuntimas – sukuria Pranesimas (Tema, Tekstas ≤ 255 simb., Issiuntimo_data, Gaveju_grupe = rolės id arba NULL,
     fk_Pranesimo_sablonasid_Pranesimo_sablonas) ir po vieną Pranesimo_gavejas kiekvienam gavėjui (pagal grupę/pasirinktus
     naudotojus); peržiūra – išsiųstų pranešimų sąrašas/informacija su gavėjų skaičiumi ir perskaitymo būsena;
   - validacija su lietuviškomis klaidomis {message, errors:{Laukas: tekstas}}.
2. Frontend:
   - Sabl_kur.jsx -> Sabl_diz.jsx srautas kaip prototipe (sukūrus šabloną – dizaino žingsnis, pvz. ?id=<id>);
     Sabl_diz.jsx – stiliaus pasirinkimas ir gyva peržiūra, išsaugojimas;
   - Pran_siunt.jsx – šablono (GET /api/sablonai) ir gavėjų pasirinkimas, siuntimas; Pran_perz.jsx – peržiūra;
   - pašalink <Realizuos kas="Gustas" /> tik savo languose.
   - (neprivaloma, jei ataskaita to reikalauja) naudotojo gautų pranešimų rodymas – suderink su manimi, nes prototipe tokio lango nėra.

DB LENTELĖS (stulpelių pavadinimai – tiksliai tokie):
- Pranesimo_sablonas(Pavadinimas, Aprasymas, Tipas, Sukurimo_data, Fono_spalva, id_Pranesimo_sablonas, fk_Naudotojasid_Naudotojas)
- Pranesimas(Tema, Tekstas NOT NULL varchar(255), Issiuntimo_data, Gaveju_grupe -> Sistemos_role, id_Pranesimas,
  fk_Pranesimo_sablonasid_Pranesimo_sablonas – ON DELETE SET NULL)
- Pranesimo_gavejas(Perskaitytas, Perskaitymo_data, id_Pranesimo_gavejas, fk_Pranesimasid_Pranesimas (CASCADE),
  fk_Naudotojasid_Naudotojas (CASCADE))
- Sistemos_role: 1 Vairuotojas, 2 Administratorius, 3 Aiksteles_savininkas (Models/Konstantos.cs -> Roles).
Modeliai jau yra: backend/Parktronikai.Api/Models/*.cs, DbSet'ai – Data/AppDbContext.cs.

TAISYKLĖS (privaloma):
- DB schemos NEKEISK (jokių migracijų, naujų lentelių/stulpelių; database/*.sql nekeičiami). Dizaino nustatymus, kuriems nėra
  stulpelio, laikyk kode (pvz., keli iš anksto apibrėžti stiliai pagal Tipas/Fono_spalva), ne DB.
- Nekeisk esamo šablonų CRUD elgesio (unikalus pavadinimas ir kt.) ir pranešimo kūrimo UzklausosController.cs.
- Nekeisk kitų narių funkcijų (Julius – zonos, Kasparas – mokėjimai, Dominykas – automobilių užklausos, Domas – įvažiavimas).
- Išvaizda kaip prototipe (Parktronikai/Administravimas/Sabl_diz.html, Pran_siunt.html, Pran_perz.html):
  frontend/src/styles.css NEKEISK, tekstai lietuviškai.
- Konvencijos: savybių/JSON laukų pavadinimai = DB stulpeliai; data – Pagalba.Siandien(); dabartinis naudotojas – User.NaudotojoId().
- Be repository/service sluoksnių, be papildomų bibliotekų (ir el. pašto siuntimo bibliotekų), be testų, trumpi lietuviški komentarai.

KĄ GRĄŽINTI IR KAIP PATIKRINTI:
- `dotnet build` ir `npm run build` – be klaidų.
- Rankiniu būdu (admin@parkavimas.lt / Test123!): sukurti šabloną -> dizaino langas -> išsaugoti, Fono_spalva matoma Sabl_red
  peržiūroje; išsiųsti pranešimą grupei „Vairuotojai“ -> DB atsiranda Pranesimas ir po Pranesimo_gavejas kiekvienam vairuotojui;
  Pran_perz rodo išsiųstą pranešimą; pašalinus šabloną pranešimai lieka (SET NULL).
- README.md lentelėje „Funkcijų būsena“ pakeisk savo eilučių būseną, „Prielaidos“ papildyk savo sprendimais.
- Pabaigoje trumpai surašyk pakeistus failus ir naujus endpoint'us.
```

---

## 4. Dominykas – automobilių įtraukimo į privačią aikštelę užklausa ir jos tvirtinimas

```text
Tu dirbi su komandiniu KTU ISP projektu „Parkavimo vietų informacinė sistema“ (komanda „Parktronikai“).
Repozitorijos šaknyje: database/ (schema.sql, seed.sql), backend/Parktronikai.Api/ (ASP.NET Core 8 Web API,
EF Core + Pomelo MySQL, BCrypt), frontend/ (React + Vite + react-router-dom, be UI bibliotekų),
Parktronikai/ (statinis HTML prototipas – išvaizdos šaltinis). Pirmiausia perskaityk README.md
(skyriai „Architektūra ir kaip tęsti“, „Prielaidos“) – ten aprašytos konvencijos.

KAS JAU VEIKIA (nekeisk to elgesio):
- AikstelesController.cs ([Route("api/aiksteles")], roles Aiksteles_savininkas ir Administratorius, tik savo aikštelės):
  GET, GET {id} -> { Aikstele, Busena, Automobiliai: [{ Valstybinis_numeris, Busena, Galioja_iki }] (iš Uzklausos_automobilis
  per Automobilio_registravimo_uzklausa), Ivaziavimai (10 naujausių) }, POST, PUT {id}, DELETE {id}.
- UzklausosController.cs ([Route("api/uzklausos")], tik administratoriui):
  GET – abiejų tipų užklausos: { Tipas: "aikstele" | "automobiliai", Id, id_Naudotojas, Naudotojas, Aikstele,
  Pateikimo_data, Busena, Automobiliu_sk }. Automobilių užklausos Busena IŠVEDAMA (metodas BendraBusena): jei bent vienas
  Uzklausos_automobilis laukia arba jų nėra – 1 Laukiama, kitaip jei bent vienas patvirtintas – 2, kitaip – 3;
  GET automobiliai/{id} -> { Uzklausa, Naudotojas, Aikstele, Automobiliai: [Uzklausos_automobilis] };
  POST aikstele/{id}/sprendimas { Patvirtinti, Administratoriaus_komentaras } – tik AIKŠTELIŲ užklausoms; sukuria Pranesimas
  + Pranesimo_gavejas savininkui (tą patį principą naudok ir automobiliams).
- Frontend: Aiks_sav_pagr.jsx – „Registruoti automobilius“: jei aikštelėje nėra laisvų vietų, rodo klaidą, kitaip
  navigate('/Privacios_parkavimo_vietos/Auto_nr_ived?id=<id_Privati_aikstele>'); Auto_nr_ived.jsx – statinis
  (<Realizuos kas="Dominykas" />); Aiks_info.jsx rodo leidžiamų automobilių lentelę; Uzkl_perz.jsx – sąrašas;
  Uzkl_patv.jsx (dialogas, ?tipas=aikstele|automobiliai&id=) – aikštelėms tvirtina/atmeta, automobiliams tik rodo
  duomenis + <Realizuos kas="Dominykas" />.

TAVO UŽDUOTIS (ataskaitos 2.2.13 „Siųsti užklausą automobilių registravimui“ ir 2.2.28 automobilių užklausų tvirtinimas):
1. Backend:
   - AikstelesController.cs – POST /api/aiksteles/{id}/automobiliai (savininkui, tik savo aikštelei): sukuria
     Automobilio_registravimo_uzklausa (Pateikimo_data = šiandien, Galioja_iki, fk aikštelė, fk naudotojas) ir po vieną
     Uzklausos_automobilis kiekvienam numeriui (Busena = 1 Laukiama, fk_Transporto_priemoneid_Transporto_priemone – jei
     toks Valstybinis_numeris jau yra Transporto_priemone, kitaip NULL); validacija (bent vienas numeris, dublikatai,
     pilna aikštelė – kaip ataskaitoje);
   - UzklausosController.cs – POST /api/uzklausos/automobiliai/{id}/sprendimas: patvirtinti/atmesti (visą užklausą arba
     kiekvieną automobilį – kaip aprašyta ataskaitos sekų diagramoje), Administratoriaus_komentaras; sprendimas tik
     laukiantiems; pranešimas savininkui (Pranesimas + Pranesimo_gavejas), kaip aikštelių užklausoms.
2. Frontend:
   - Auto_nr_ived.jsx – veikianti numerių įvedimo forma (aikštelė iš ?id=), siuntimas, sėkmės/klaidų pranešimai;
   - Uzkl_patv.jsx – automobilių užklausų tvirtinimas/atmetimas (aikštelių dalies nekeisk);
   - pašalink <Realizuos kas="Dominykas" /> tik savo vietose.

DB LENTELĖS (stulpelių pavadinimai – tiksliai tokie):
- Automobilio_registravimo_uzklausa(Pateikimo_data, Administratoriaus_komentaras, Galioja_iki, id_Automobilio_registravimo_uzklausa,
  fk_Privati_aiksteleid_Privati_aikstele (CASCADE), fk_Naudotojasid_Naudotojas) – BŪSENOS STULPELIO NĖRA.
- Uzklausos_automobilis(Valstybinis_numeris, Busena -> Uzklausos_busena, id_Uzklausos_automobilis,
  fk_Transporto_priemoneid_Transporto_priemone (nullable, SET NULL), fk_Automobilio_registravimo_uzklausa (CASCADE))
- Uzklausos_busena: 1 Laukiama, 2 Patvirtinta, 3 Atmesta (Models/Konstantos.cs -> Busenos).
- Transporto_priemone, Privati_aikstele(Vietu_skaicius, Laisvu_vietu_skaicius, ...), Pranesimas, Pranesimo_gavejas.
Modeliai jau yra: backend/Parktronikai.Api/Models/*.cs, DbSet'ai – Data/AppDbContext.cs. seed.sql turi 2 automobilių užklausas.

TAISYKLĖS (privaloma):
- DB schemos NEKEISK (jokių migracijų, naujų lentelių/stulpelių; database/*.sql nekeičiami).
- Nekeisk aikštelių registravimo užklausų tvirtinimo ir kitų esamų endpoint'ų elgesio.
- Patvirtinti automobiliai (Uzklausos_automobilis.Busena = 2, Galioja_iki >= šiandien) yra tai, ką naudos Domo įvažiavimo
  tikrinimas – nekeisk šios reikšmės prasmės.
- Nekeisk kitų narių funkcijų (Julius – zonos, Kasparas – mokėjimai, Gustas – pranešimų siuntimas/šablonai, Domas – įvažiavimas).
- Išvaizda kaip prototipe (Parktronikai/Privačios_parkavimo_vietos/Auto_nr_ived.html, Parktronikai/Administravimas/Uzkl_patv.html):
  frontend/src/styles.css NEKEISK, tekstai lietuviškai.
- Konvencijos: savybių/JSON laukų pavadinimai = DB stulpeliai; klaidos {message} arba {message, errors:{Laukas: tekstas}}
  (sąrašo laukams pvz. "Numeriai[0]"); data – Pagalba.Siandien().
- Be repository/service sluoksnių, be papildomų bibliotekų, be testų, trumpi lietuviški komentarai.

KĄ GRĄŽINTI IR KAIP PATIKRINTI:
- `dotnet build` ir `npm run build` – be klaidų.
- Rankiniu būdu: ruta.savininke@parkavimas.lt / Test123! -> Aiks_sav_pagr -> „Registruoti automobilius“ -> įvesti 2 numerius ->
  admin@parkavimas.lt -> Uzkl_perz rodo naują „Laukiama“ užklausą -> Uzkl_patv patvirtinti -> Uzkl_perz būsena „Patvirtinta“,
  savininko Aiks_info lentelėje automobiliai patvirtinti, DB sukurtas pranešimas savininkui; antrą kartą spręsti neleidžiama;
  kitas savininkas (tomas.savininkas@parkavimas.lt) negali siųsti užklausos svetimai aikštelei.
- README.md lentelėje „Funkcijų būsena“ pakeisk savo eilučių būseną, „Prielaidos“ papildyk savo sprendimais.
- Pabaigoje trumpai surašyk pakeistus failus ir naujus endpoint'us.
```

---

## 5. Domas – automobilio numerio atpažinimas iš nuotraukos ir leidimas įvažiuoti

```text
Tu dirbi su komandiniu KTU ISP projektu „Parkavimo vietų informacinė sistema“ (komanda „Parktronikai“).
Repozitorijos šaknyje: database/ (schema.sql, seed.sql), backend/Parktronikai.Api/ (ASP.NET Core 8 Web API,
EF Core + Pomelo MySQL, BCrypt), frontend/ (React + Vite + react-router-dom, be UI bibliotekų),
Parktronikai/ (statinis HTML prototipas – išvaizdos šaltinis). Pirmiausia perskaityk README.md
(skyriai „Architektūra ir kaip tęsti“, „Prielaidos“) – ten aprašytos konvencijos.

KAS JAU VEIKIA (nekeisk to elgesio):
- frontend/src/pages/Klientu_dalis/Ivaz_tikr.jsx – STATINIS langas su <Realizuos kas="Domas" />: aikštelės pasirinkimas
  (dvi įrašytos <option>, nesusietos su DB), nuotraukos įkėlimo zona, rezultatų kortelė. Viršutinėje navigacijoje
  „Įvažiavimo tikrinimas“ matomas visoms rolėms (components/Layout.jsx, NAV, roles: VISI); maršrutas – be rolių apribojimo.
- AikstelesController.cs GET /api/aiksteles/{id} jau grąžina Ivaziavimai (10 naujausių Ivaziavimo_irasas), o
  Privacios_parkavimo_vietos/Aiks_info.jsx juos rodo lentelėje – tavo sukurti įrašai ten atsiras automatiškai.
  GET /api/aiksteles grąžina TIK prisijungusio savininko/administratoriaus aikšteles (vairuotojui – 403).
- Leidžiami automobiliai saugomi Uzklausos_automobilis (Busena = 2 Patvirtinta) per Automobilio_registravimo_uzklausa
  (Galioja_iki, fk aikštelė). Šių įrašų kūrimą/tvirtinimą realizuoja Dominykas; seed.sql jau turi tokių duomenų testavimui.
- Program.cs NĖRA UseStaticFiles – įkeltų nuotraukų rodymui reikės to pasirūpinti (arba grąžinti per endpoint'ą).

TAVO UŽDUOTIS (ataskaitos 2.2.8 „Atpažinti automobilio numerius ir duoti leidimą“):
1. Backend – naujas IvaziavimaiController.cs ([Route("api/ivaziavimai")]; rolės – kaip nurodyta ataskaitoje):
   - aikštelių sąrašas Ivaz_tikr pasirinkimui (atskiras endpoint'as, nes /api/aiksteles grąžina tik savas);
   - POST (multipart/form-data: aikštelės id + nuotrauka): išsaugo nuotrauką (seed.sql naudoja kelius „uploads/ivaziavimai/<data>_<laikas>.jpg“ –
     laikykis to paties formato, kelią įrašyk į Nuotraukos_path; uploads/ įtrauk į .gitignore), atpažįsta numerį, nustato Atpazinimo_patikimumas, suranda Transporto_priemone
     pagal Valstybinis_numeris (gali nebūti -> NULL), patikrina leidimą (yra Uzklausos_automobilis su Busena = 2 tai aikštelei ir
     Galioja_iki >= šiandien ar NULL; aikštelė darbo laiku ir yra laisvų vietų – kaip ataskaitoje), sukuria Ivaziavimo_irasas
     (Laikas = Pagalba.Dabar(), Ar_leista_ivaziuoti) ir, jei leista, sumažina Privati_aikstele.Laisvu_vietu_skaicius (jei taip
     numatyta ataskaitoje); grąžina rezultatą (numeris, patikimumas, leista/neleista ir priežastis).
   - Numerio atpažinimas: projekte papildomų bibliotekų nenaudojame. Prieš pasirenkant OCR sprendimą (biblioteka, išorinis API
     ar paprasta imitacija) – paklausk manęs. Jokių API raktų nekomituok (naudok aplinkos kintamąjį / user-secrets).
2. Frontend – Ivaz_tikr.jsx: aikštelių sąrašas iš API, nuotraukos įkėlimas (fetch su FormData – esamas src/api.js siunčia tik JSON,
   todėl multipart'ui parašyk atskirą nedidelę funkciją arba praplėsk api.js nesulaužydamas esamų kvietimų), rezultatų atvaizdavimas
   kaip prototipe (leista/neleista, atpažintas numeris, patikimumas); pašalink <Realizuos kas="Domas" />.

DB LENTELĖS (stulpelių pavadinimai – tiksliai tokie):
- Ivaziavimo_irasas(Laikas timestamp, Nuotraukos_path, Atpazintas_numeris, Atpazinimo_patikimumas double, Ar_leista_ivaziuoti NOT NULL,
  id_Ivaziavimo_irasas, fk_Privati_aiksteleid_Privati_aikstele (CASCADE), fk_Transporto_priemoneid_Transporto_priemone (nullable, SET NULL))
- Privati_aikstele(Pavadinimas, Adresas, Vietu_skaicius, Laisvu_vietu_skaicius, Darbo_pradzios_laikas, Darbo_pabaigos_laikas, ...)
- Automobilio_registravimo_uzklausa(Galioja_iki, fk_Privati_aiksteleid_Privati_aikstele, ...), Uzklausos_automobilis(Valstybinis_numeris,
  Busena, fk_Transporto_priemoneid_Transporto_priemone, fk_Automobilio_registravimo_uzklausa), Transporto_priemone(Valstybinis_numeris, ...)
Modeliai jau yra: backend/Parktronikai.Api/Models/*.cs, DbSet'ai – Data/AppDbContext.cs.

TAISYKLĖS (privaloma):
- DB schemos NEKEISK (jokių migracijų, naujų lentelių/stulpelių; database/*.sql nekeičiami).
- Nekeisk esamų endpoint'ų elgesio (ypač AikstelesController – jo PUT jau perskaičiuoja Laisvu_vietu_skaicius pagal užimtas vietas).
- Nekeisk kitų narių funkcijų (Julius – zonos, Kasparas – mokėjimai, Gustas – pranešimai, Dominykas – automobilių užklausos);
  patvirtintų automobilių duomenis tik skaityk.
- Išvaizda kaip prototipe (Parktronikai/Klientų_dalis/Ivaz_tikr.html): frontend/src/styles.css NEKEISK, tekstai lietuviškai.
- Konvencijos: savybių/JSON laukų pavadinimai = DB stulpeliai; klaidos {message} arba {message, errors:{Laukas: tekstas}}.
- Be repository/service sluoksnių, be testų, trumpi lietuviški komentarai.

KĄ GRĄŽINTI IR KAIP PATIKRINTI:
- `dotnet build` ir `npm run build` – be klaidų.
- Rankiniu būdu: pasirinkti seed aikštelę, įkelti nuotrauką su patvirtintu numeriu -> „Leista įvažiuoti“, DB naujas Ivaziavimo_irasas
  su Ar_leista_ivaziuoti = 1 ir susietu fk_Transporto_priemoneid; nuotrauka su nepatvirtintu numeriu -> „Neleista“, įrašas su 0;
  netinkamas failas / be nuotraukos -> lietuviška klaida; savininkas Aiks_info lange mato naujus įvažiavimus.
- README.md lentelėje „Funkcijų būsena“ pakeisk savo eilutės būseną, „Prielaidos“ papildyk savo sprendimais.
- Pabaigoje trumpai surašyk pakeistus failus ir naujus endpoint'us.
```
