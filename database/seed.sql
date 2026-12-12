-- =====================================================================
-- Parkavimo vietų informacinė sistema – testiniai duomenys
-- Paleisti PO schema.sql. Visų naudotojų slaptažodis: Test123!
--   admin@parkavimas.lt              – Administratorius
--   ruta.savininke@parkavimas.lt     – Aikštelės savininkas
--   tomas.savininkas@parkavimas.lt   – Aikštelės savininkas
--   jonas@ / egle@ / mantas@ / gabija@ / lukas@parkavimas.lt – Vairuotojai
-- Slaptažodžiai saugomi BCrypt maiša (suderinama su BCrypt.Net-Next).
-- =====================================================================
USE parkavimo_sistema;
SET NAMES utf8mb4;

-- Naudotojai
INSERT INTO Naudotojas (id_Naudotojas, Vardas, Pavarde, Slaptazodis_hash, El_pastas, Tel_numeris, Registracijos_data, Mokejimo_tokenas, Role) VALUES (1, 'Domas', 'Stanislauskas', '$2a$11$FVxq2CZ.Xd8seCDwpIK6pOtr89wdsvyPxfG95K7U0dx2rfHGfErY.', 'admin@parkavimas.lt', '+37060000001', '2026-09-01', NULL, 2);
INSERT INTO Naudotojas (id_Naudotojas, Vardas, Pavarde, Slaptazodis_hash, El_pastas, Tel_numeris, Registracijos_data, Mokejimo_tokenas, Role) VALUES (2, 'Rūta', 'Kazlauskienė', '$2a$11$FVxq2CZ.Xd8seCDwpIK6pOtr89wdsvyPxfG95K7U0dx2rfHGfErY.', 'ruta.savininke@parkavimas.lt', '+37060000002', '2026-09-15', NULL, 3);
INSERT INTO Naudotojas (id_Naudotojas, Vardas, Pavarde, Slaptazodis_hash, El_pastas, Tel_numeris, Registracijos_data, Mokejimo_tokenas, Role) VALUES (3, 'Tomas', 'Petrauskas', '$2a$11$FVxq2CZ.Xd8seCDwpIK6pOtr89wdsvyPxfG95K7U0dx2rfHGfErY.', 'tomas.savininkas@parkavimas.lt', '+37060000003', '2026-09-20', 'tok_test_tomas', 3);
INSERT INTO Naudotojas (id_Naudotojas, Vardas, Pavarde, Slaptazodis_hash, El_pastas, Tel_numeris, Registracijos_data, Mokejimo_tokenas, Role) VALUES (4, 'Jonas', 'Jonaitis', '$2a$11$FVxq2CZ.Xd8seCDwpIK6pOtr89wdsvyPxfG95K7U0dx2rfHGfErY.', 'jonas@parkavimas.lt', '+37061111111', '2026-10-01', 'tok_test_jonas', 1);
INSERT INTO Naudotojas (id_Naudotojas, Vardas, Pavarde, Slaptazodis_hash, El_pastas, Tel_numeris, Registracijos_data, Mokejimo_tokenas, Role) VALUES (5, 'Eglė', 'Vaitkutė', '$2a$11$FVxq2CZ.Xd8seCDwpIK6pOtr89wdsvyPxfG95K7U0dx2rfHGfErY.', 'egle@parkavimas.lt', '+37062222222', '2026-10-03', NULL, 1);
INSERT INTO Naudotojas (id_Naudotojas, Vardas, Pavarde, Slaptazodis_hash, El_pastas, Tel_numeris, Registracijos_data, Mokejimo_tokenas, Role) VALUES (6, 'Mantas', 'Žukauskas', '$2a$11$FVxq2CZ.Xd8seCDwpIK6pOtr89wdsvyPxfG95K7U0dx2rfHGfErY.', 'mantas@parkavimas.lt', '+37063333333', '2026-10-10', 'tok_test_mantas', 1);
INSERT INTO Naudotojas (id_Naudotojas, Vardas, Pavarde, Slaptazodis_hash, El_pastas, Tel_numeris, Registracijos_data, Mokejimo_tokenas, Role) VALUES (7, 'Gabija', 'Šimkutė', '$2a$11$FVxq2CZ.Xd8seCDwpIK6pOtr89wdsvyPxfG95K7U0dx2rfHGfErY.', 'gabija@parkavimas.lt', '+37064444444', '2026-10-18', NULL, 1);
INSERT INTO Naudotojas (id_Naudotojas, Vardas, Pavarde, Slaptazodis_hash, El_pastas, Tel_numeris, Registracijos_data, Mokejimo_tokenas, Role) VALUES (8, 'Lukas', 'Butkus', '$2a$11$FVxq2CZ.Xd8seCDwpIK6pOtr89wdsvyPxfG95K7U0dx2rfHGfErY.', 'lukas@parkavimas.lt', NULL, '2026-11-02', NULL, 1);

-- Transporto priemonės
INSERT INTO Transporto_priemone (id_Transporto_priemone, Valstybinis_numeris, Marke, Modelis, Transporto_priemones_tipas, Kuro_tipas) VALUES (1, 'LKA 123', 'Toyota', 'Corolla', 'Lengvasis', 'Benzinas');
INSERT INTO Transporto_priemone (id_Transporto_priemone, Valstybinis_numeris, Marke, Modelis, Transporto_priemones_tipas, Kuro_tipas) VALUES (2, 'MBN 456', 'Volkswagen', 'Golf', 'Lengvasis', 'Dyzelinas');
INSERT INTO Transporto_priemone (id_Transporto_priemone, Valstybinis_numeris, Marke, Modelis, Transporto_priemones_tipas, Kuro_tipas) VALUES (3, 'HZR 789', 'Tesla', 'Model 3', 'Lengvasis', 'Elektra');
INSERT INTO Transporto_priemone (id_Transporto_priemone, Valstybinis_numeris, Marke, Modelis, Transporto_priemones_tipas, Kuro_tipas) VALUES (4, 'JTE 321', 'Škoda', 'Octavia', 'Lengvasis', 'Dyzelinas');
INSERT INTO Transporto_priemone (id_Transporto_priemone, Valstybinis_numeris, Marke, Modelis, Transporto_priemones_tipas, Kuro_tipas) VALUES (5, 'GKL 654', 'BMW', '320d', 'Lengvasis', 'Dyzelinas');
INSERT INTO Transporto_priemone (id_Transporto_priemone, Valstybinis_numeris, Marke, Modelis, Transporto_priemones_tipas, Kuro_tipas) VALUES (6, 'KAS 987', 'Renault', 'Kangoo', 'Krovininis', 'Dyzelinas');
INSERT INTO Transporto_priemone (id_Transporto_priemone, Valstybinis_numeris, Marke, Modelis, Transporto_priemones_tipas, Kuro_tipas) VALUES (7, 'EVA 111', 'Nissan', 'Leaf', 'Lengvasis', 'Elektra');
INSERT INTO Transporto_priemone (id_Transporto_priemone, Valstybinis_numeris, Marke, Modelis, Transporto_priemones_tipas, Kuro_tipas) VALUES (8, 'RUT 222', 'Audi', 'A4', 'Lengvasis', 'Benzinas');

-- Naudotojų transporto priemonės (daug su daug)
INSERT INTO Naudotojo_transporto_priemone (fk_Transporto_priemoneid_Transporto_priemone, fk_Naudotojasid_Naudotojas) VALUES (1, 4);
INSERT INTO Naudotojo_transporto_priemone (fk_Transporto_priemoneid_Transporto_priemone, fk_Naudotojasid_Naudotojas) VALUES (2, 4);
INSERT INTO Naudotojo_transporto_priemone (fk_Transporto_priemoneid_Transporto_priemone, fk_Naudotojasid_Naudotojas) VALUES (3, 5);
INSERT INTO Naudotojo_transporto_priemone (fk_Transporto_priemoneid_Transporto_priemone, fk_Naudotojasid_Naudotojas) VALUES (4, 6);
INSERT INTO Naudotojo_transporto_priemone (fk_Transporto_priemoneid_Transporto_priemone, fk_Naudotojasid_Naudotojas) VALUES (5, 6);
INSERT INTO Naudotojo_transporto_priemone (fk_Transporto_priemoneid_Transporto_priemone, fk_Naudotojasid_Naudotojas) VALUES (6, 7);
INSERT INTO Naudotojo_transporto_priemone (fk_Transporto_priemoneid_Transporto_priemone, fk_Naudotojasid_Naudotojas) VALUES (7, 8);
INSERT INTO Naudotojo_transporto_priemone (fk_Transporto_priemoneid_Transporto_priemone, fk_Naudotojasid_Naudotojas) VALUES (8, 2);
INSERT INTO Naudotojo_transporto_priemone (fk_Transporto_priemoneid_Transporto_priemone, fk_Naudotojasid_Naudotojas) VALUES (2, 5);

-- Parkavimo zonos ir jų ribų koordinatės (stačiakampiai daugiakampiai Kaune)
INSERT INTO Parkavimo_zona (id_Parkavimo_zona, Zonos_pavadinimas, Adresas, Tarifas_val, Skaiciuojama_intervalas_min, Mokejimo_gavejas, Ar_aktyvi) VALUES (1, 'Raudonoji zona – Senamiestis', 'Rotušės a., Kaunas', 2.5, 15, 'Kauno miesto savivaldybė', 1);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (1, 1, 54.899, 23.8823, 1);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (2, 2, 54.899, 23.8893, 1);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (3, 3, 54.8954, 23.8893, 1);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (4, 4, 54.8954, 23.8823, 1);
INSERT INTO Parkavimo_zona (id_Parkavimo_zona, Zonos_pavadinimas, Adresas, Tarifas_val, Skaiciuojama_intervalas_min, Mokejimo_gavejas, Ar_aktyvi) VALUES (2, 'Geltonoji zona – Laisvės alėja', 'Laisvės al., Kaunas', 1.8, 15, 'Kauno miesto savivaldybė', 1);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (5, 1, 54.8995, 23.905, 2);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (6, 2, 54.8995, 23.912, 2);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (7, 3, 54.8959, 23.912, 2);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (8, 4, 54.8959, 23.905, 2);
INSERT INTO Parkavimo_zona (id_Parkavimo_zona, Zonos_pavadinimas, Adresas, Tarifas_val, Skaiciuojama_intervalas_min, Mokejimo_gavejas, Ar_aktyvi) VALUES (3, 'Žalioji zona – Žaliakalnis', 'Savanorių pr., Kaunas', 1.0, 30, 'Kauno miesto savivaldybė', 1);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (9, 1, 54.9063, 23.929, 3);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (10, 2, 54.9063, 23.936, 3);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (11, 3, 54.9027, 23.936, 3);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (12, 4, 54.9027, 23.929, 3);
INSERT INTO Parkavimo_zona (id_Parkavimo_zona, Zonos_pavadinimas, Adresas, Tarifas_val, Skaiciuojama_intervalas_min, Mokejimo_gavejas, Ar_aktyvi) VALUES (4, 'Mėlynoji zona – Naujamiestis', 'Kęstučio g., Kaunas', 1.2, 30, 'Kauno miesto savivaldybė', 1);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (13, 1, 54.8953, 23.9145, 4);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (14, 2, 54.8953, 23.9215, 4);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (15, 3, 54.8917, 23.9215, 4);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (16, 4, 54.8917, 23.9145, 4);
INSERT INTO Parkavimo_zona (id_Parkavimo_zona, Zonos_pavadinimas, Adresas, Tarifas_val, Skaiciuojama_intervalas_min, Mokejimo_gavejas, Ar_aktyvi) VALUES (5, 'Oranžinė zona – Vilijampolė', 'Raudondvario pl., Kaunas', 0.6, 60, 'Kauno miesto savivaldybė', 0);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (17, 1, 54.9123, 23.881, 5);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (18, 2, 54.9123, 23.888, 5);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (19, 3, 54.9087, 23.888, 5);
INSERT INTO Parkavimo_zonos_koordinate (id_Parkavimo_zonos_koordinate, Eiliskumo_numeris, Platuma, Ilguma, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (20, 4, 54.9087, 23.881, 5);

-- Apmokestinimo laikai (1=Pirmadienis ... 7=Sekmadienis)
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (1, 1, '08:00:00', '20:00:00', 1);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (2, 2, '08:00:00', '20:00:00', 1);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (3, 3, '08:00:00', '20:00:00', 1);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (4, 4, '08:00:00', '20:00:00', 1);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (5, 5, '08:00:00', '20:00:00', 1);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (6, 6, '09:00:00', '15:00:00', 1);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (7, 1, '08:00:00', '20:00:00', 2);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (8, 2, '08:00:00', '20:00:00', 2);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (9, 3, '08:00:00', '20:00:00', 2);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (10, 4, '08:00:00', '20:00:00', 2);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (11, 5, '08:00:00', '20:00:00', 2);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (12, 6, '09:00:00', '15:00:00', 2);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (13, 1, '08:00:00', '18:00:00', 3);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (14, 2, '08:00:00', '18:00:00', 3);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (15, 3, '08:00:00', '18:00:00', 3);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (16, 4, '08:00:00', '18:00:00', 3);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (17, 5, '08:00:00', '18:00:00', 3);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (18, 1, '08:00:00', '18:00:00', 4);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (19, 2, '08:00:00', '18:00:00', 4);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (20, 3, '08:00:00', '18:00:00', 4);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (21, 4, '08:00:00', '18:00:00', 4);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (22, 5, '08:00:00', '18:00:00', 4);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (23, 1, '08:00:00', '18:00:00', 5);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (24, 2, '08:00:00', '18:00:00', 5);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (25, 3, '08:00:00', '18:00:00', 5);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (26, 4, '08:00:00', '18:00:00', 5);
INSERT INTO Apmokestinimo_laikas (id_Apmokestinimo_laikas, Diena, Pradzios_laikas, Pabaigos_laikas, fk_Parkavimo_zonaid_Parkavimo_zona) VALUES (27, 5, '08:00:00', '18:00:00', 5);

-- Privačios aikštelės
INSERT INTO Privati_aikstele (id_Privati_aikstele, Pavadinimas, Adresas, Ivaziavimo_tasko_platuma, Ivaziavimo_tasko_Ilguma, Vietu_skaicius, Laisvu_vietu_skaicius, Darbo_pradzios_laikas, Darbo_pabaigos_laikas, fk_Naudotojasid_Naudotojas) VALUES (1, 'Verslo centras „Ąžuolas“', 'Savanorių pr. 123, Kaunas', 54.9001, 23.9402, 40, 12, '07:00:00', '21:00:00', 2);
INSERT INTO Privati_aikstele (id_Privati_aikstele, Pavadinimas, Adresas, Ivaziavimo_tasko_platuma, Ivaziavimo_tasko_Ilguma, Vietu_skaicius, Laisvu_vietu_skaicius, Darbo_pradzios_laikas, Darbo_pabaigos_laikas, fk_Naudotojasid_Naudotojas) VALUES (2, 'Gyvenamojo namo kiemas', 'Kęstučio g. 45, Kaunas', 54.8941, 23.9201, 12, 3, '00:00:00', '23:59:00', 2);
INSERT INTO Privati_aikstele (id_Privati_aikstele, Pavadinimas, Adresas, Ivaziavimo_tasko_platuma, Ivaziavimo_tasko_Ilguma, Vietu_skaicius, Laisvu_vietu_skaicius, Darbo_pradzios_laikas, Darbo_pabaigos_laikas, fk_Naudotojasid_Naudotojas) VALUES (3, 'Biuro aikštelė „Nemunas“', 'Karaliaus Mindaugo pr. 50, Kaunas', 54.8902, 23.915, 25, 0, '08:00:00', '19:00:00', 3);

-- Aikštelių registravimo užklausos (1=Laukiama, 2=Patvirtinta, 3=Atmesta)
INSERT INTO Aiksteles_registravimo_uzklausa (id_Aiksteles_registravimo_uzklausa, Pateikimo_data, Administratoriaus_komentaras, Patvirtinimo_data, Busena, fk_Naudotojasid_Naudotojas, fk_Privati_aiksteleid_Privati_aikstele) VALUES (1, '2026-10-05', 'Dokumentai tvarkingi', '2026-10-07', 2, 2, 1);
INSERT INTO Aiksteles_registravimo_uzklausa (id_Aiksteles_registravimo_uzklausa, Pateikimo_data, Administratoriaus_komentaras, Patvirtinimo_data, Busena, fk_Naudotojasid_Naudotojas, fk_Privati_aiksteleid_Privati_aikstele) VALUES (2, '2026-11-20', NULL, NULL, 1, 2, 2);
INSERT INTO Aiksteles_registravimo_uzklausa (id_Aiksteles_registravimo_uzklausa, Pateikimo_data, Administratoriaus_komentaras, Patvirtinimo_data, Busena, fk_Naudotojasid_Naudotojas, fk_Privati_aiksteleid_Privati_aikstele) VALUES (3, '2026-11-02', 'Patvirtinta po patikrinimo', '2026-11-04', 2, 3, 3);

-- Automobilių registravimo į privačią aikštelę užklausos ir jose esantys automobiliai
INSERT INTO Automobilio_registravimo_uzklausa (id_Automobilio_registravimo_uzklausa, Pateikimo_data, Administratoriaus_komentaras, Galioja_iki, fk_Privati_aiksteleid_Privati_aikstele, fk_Naudotojasid_Naudotojas) VALUES (1, '2026-10-10', 'Darbuotojų automobiliai', '2027-10-10', 1, 2);
INSERT INTO Automobilio_registravimo_uzklausa (id_Automobilio_registravimo_uzklausa, Pateikimo_data, Administratoriaus_komentaras, Galioja_iki, fk_Privati_aiksteleid_Privati_aikstele, fk_Naudotojasid_Naudotojas) VALUES (2, '2026-12-01', NULL, '2027-06-01', 3, 3);
INSERT INTO Uzklausos_automobilis (id_Uzklausos_automobilis, Valstybinis_numeris, Busena, fk_Transporto_priemoneid_Transporto_priemone, fk_Automobilio_registravimo_uzklausa) VALUES (1, 'LKA 123', 2, 1, 1);
INSERT INTO Uzklausos_automobilis (id_Uzklausos_automobilis, Valstybinis_numeris, Busena, fk_Transporto_priemoneid_Transporto_priemone, fk_Automobilio_registravimo_uzklausa) VALUES (2, 'MBN 456', 2, 2, 1);
INSERT INTO Uzklausos_automobilis (id_Uzklausos_automobilis, Valstybinis_numeris, Busena, fk_Transporto_priemoneid_Transporto_priemone, fk_Automobilio_registravimo_uzklausa) VALUES (3, 'HZR 789', 3, 3, 1);
INSERT INTO Uzklausos_automobilis (id_Uzklausos_automobilis, Valstybinis_numeris, Busena, fk_Transporto_priemoneid_Transporto_priemone, fk_Automobilio_registravimo_uzklausa) VALUES (4, 'JTE 321', 1, 4, 2);
INSERT INTO Uzklausos_automobilis (id_Uzklausos_automobilis, Valstybinis_numeris, Busena, fk_Transporto_priemoneid_Transporto_priemone, fk_Automobilio_registravimo_uzklausa) VALUES (5, 'ZZZ 000', 1, NULL, 2);

-- Įvažiavimo į privačią aikštelę įrašai (vienas su neatpažintu automobiliu – FK NULL)
INSERT INTO Ivaziavimo_irasas (id_Ivaziavimo_irasas, Laikas, Nuotraukos_path, Atpazintas_numeris, Atpazinimo_patikimumas, Ar_leista_ivaziuoti, fk_Privati_aiksteleid_Privati_aikstele, fk_Transporto_priemoneid_Transporto_priemone) VALUES (1, '2026-12-10 08:05:12', 'uploads/ivaziavimai/2026-12-10_080512.jpg', 'LKA 123', 0.97, 1, 1, 1);
INSERT INTO Ivaziavimo_irasas (id_Ivaziavimo_irasas, Laikas, Nuotraukos_path, Atpazintas_numeris, Atpazinimo_patikimumas, Ar_leista_ivaziuoti, fk_Privati_aiksteleid_Privati_aikstele, fk_Transporto_priemoneid_Transporto_priemone) VALUES (2, '2026-12-10 08:17:40', 'uploads/ivaziavimai/2026-12-10_081740.jpg', 'MBN 456', 0.92, 1, 1, 2);
INSERT INTO Ivaziavimo_irasas (id_Ivaziavimo_irasas, Laikas, Nuotraukos_path, Atpazintas_numeris, Atpazinimo_patikimumas, Ar_leista_ivaziuoti, fk_Privati_aiksteleid_Privati_aikstele, fk_Transporto_priemoneid_Transporto_priemone) VALUES (3, '2026-12-10 09:02:03', 'uploads/ivaziavimai/2026-12-10_090203.jpg', 'HZR 789', 0.88, 0, 1, 3);
INSERT INTO Ivaziavimo_irasas (id_Ivaziavimo_irasas, Laikas, Nuotraukos_path, Atpazintas_numeris, Atpazinimo_patikimumas, Ar_leista_ivaziuoti, fk_Privati_aiksteleid_Privati_aikstele, fk_Transporto_priemoneid_Transporto_priemone) VALUES (4, '2026-12-11 07:58:55', 'uploads/ivaziavimai/2026-12-11_075855.jpg', 'XYZ 999', 0.61, 0, 1, NULL);

-- Parkavimo sesijos: aktyvios (Pabaiga NULL), užbaigtos apmokėtos ir užbaigta neapmokėta
INSERT INTO Parkavimo_sesija (id_Parkavimo_sesija, Pradzia, Pabaiga, Mokejimo_suma, Ar_aktyvi, fk_Parkavimo_zonaid_Parkavimo_zona, fk_Naudotojasid_Naudotojas, fk_Transporto_priemoneid_Transporto_priemone) VALUES (1, '2026-12-12 09:30:00', NULL, NULL, 1, 1, 4, 1);
INSERT INTO Parkavimo_sesija (id_Parkavimo_sesija, Pradzia, Pabaiga, Mokejimo_suma, Ar_aktyvi, fk_Parkavimo_zonaid_Parkavimo_zona, fk_Naudotojasid_Naudotojas, fk_Transporto_priemoneid_Transporto_priemone) VALUES (2, '2026-12-12 10:15:00', NULL, NULL, 1, 2, 5, 3);
INSERT INTO Parkavimo_sesija (id_Parkavimo_sesija, Pradzia, Pabaiga, Mokejimo_suma, Ar_aktyvi, fk_Parkavimo_zonaid_Parkavimo_zona, fk_Naudotojasid_Naudotojas, fk_Transporto_priemoneid_Transporto_priemone) VALUES (3, '2026-12-08 08:00:00', '2026-12-08 10:30:00', 6.25, 0, 1, 4, 2);
INSERT INTO Parkavimo_sesija (id_Parkavimo_sesija, Pradzia, Pabaiga, Mokejimo_suma, Ar_aktyvi, fk_Parkavimo_zonaid_Parkavimo_zona, fk_Naudotojasid_Naudotojas, fk_Transporto_priemoneid_Transporto_priemone) VALUES (4, '2026-12-09 12:00:00', '2026-12-09 13:00:00', 1.8, 0, 2, 6, 4);
INSERT INTO Parkavimo_sesija (id_Parkavimo_sesija, Pradzia, Pabaiga, Mokejimo_suma, Ar_aktyvi, fk_Parkavimo_zonaid_Parkavimo_zona, fk_Naudotojasid_Naudotojas, fk_Transporto_priemoneid_Transporto_priemone) VALUES (5, '2026-12-10 14:10:00', '2026-12-10 17:40:00', 3.5, 0, 3, 7, 6);
INSERT INTO Parkavimo_sesija (id_Parkavimo_sesija, Pradzia, Pabaiga, Mokejimo_suma, Ar_aktyvi, fk_Parkavimo_zonaid_Parkavimo_zona, fk_Naudotojasid_Naudotojas, fk_Transporto_priemoneid_Transporto_priemone) VALUES (6, '2026-12-11 18:00:00', '2026-12-11 19:30:00', 2.7, 0, 2, 8, 7);

-- Mokėjimai (1=Susieta_kortele, 2=PaySera). Sesija 6 – neapmokėta (Ar_apmoketa=0)
INSERT INTO Mokejimas (id_Mokejimas, Mokejimo_data, Transakcijos_id, Ar_apmoketa, Mokejimo_budas, fk_Parkavimo_sesijaid_Parkavimo_sesija) VALUES (1, '2026-12-08', 'BANK-TX-100231', 1, 1, 3);
INSERT INTO Mokejimas (id_Mokejimas, Mokejimo_data, Transakcijos_id, Ar_apmoketa, Mokejimo_budas, fk_Parkavimo_sesijaid_Parkavimo_sesija) VALUES (2, '2026-12-09', 'PAYSERA-55810', 1, 2, 4);
INSERT INTO Mokejimas (id_Mokejimas, Mokejimo_data, Transakcijos_id, Ar_apmoketa, Mokejimo_budas, fk_Parkavimo_sesijaid_Parkavimo_sesija) VALUES (3, '2026-12-10', 'BANK-TX-100877', 1, 1, 5);
INSERT INTO Mokejimas (id_Mokejimas, Mokejimo_data, Transakcijos_id, Ar_apmoketa, Mokejimo_budas, fk_Parkavimo_sesijaid_Parkavimo_sesija) VALUES (4, '2026-12-11', 'PAYSERA-55902', 0, 2, 6);

-- Pranešimų šablonai ir pranešimai
INSERT INTO Pranesimo_sablonas (id_Pranesimo_sablonas, Pavadinimas, Aprasymas, Tipas, Sukurimo_data, Fono_spalva, fk_Naudotojasid_Naudotojas) VALUES (1, 'Parkavimo laikas baigiasi', 'Priminimas, kad apmokestinamas laikas zonoje baigiasi', 'Priminimas', '2026-10-01', '#FFF3CD', 1);
INSERT INTO Pranesimo_sablonas (id_Pranesimo_sablonas, Pavadinimas, Aprasymas, Tipas, Sukurimo_data, Fono_spalva, fk_Naudotojasid_Naudotojas) VALUES (2, 'Neapmokėtas parkavimas', 'Pranešimas apie praleistą mokėjimą', 'Skola', '2026-10-01', '#F8D7DA', 1);
INSERT INTO Pranesimo_sablonas (id_Pranesimo_sablonas, Pavadinimas, Aprasymas, Tipas, Sukurimo_data, Fono_spalva, fk_Naudotojasid_Naudotojas) VALUES (3, 'Sistemos naujienos', 'Bendras informacinis pranešimas visiems naudotojams', 'Informacija', '2026-11-15', '#D1ECF1', 1);
INSERT INTO Pranesimas (id_Pranesimas, Tema, Tekstas, Issiuntimo_data, Gaveju_grupe, fk_Pranesimo_sablonasid_Pranesimo_sablonas) VALUES (1, 'Neapmokėtas parkavimas', 'Jūsų 2026-12-11 parkavimas zonoje „Geltonoji zona“ neapmokėtas. Kol jis neapmokėtas, naujo parkavimo pradėti negalima.', '2026-12-11', NULL, 2);
INSERT INTO Pranesimas (id_Pranesimas, Tema, Tekstas, Issiuntimo_data, Gaveju_grupe, fk_Pranesimo_sablonasid_Pranesimo_sablonas) VALUES (2, 'Sistemos naujienos', 'Nuo sausio 1 d. Žaliojoje zonoje keičiasi tarifas.', '2026-12-01', 1, 3);
INSERT INTO Pranesimas (id_Pranesimas, Tema, Tekstas, Issiuntimo_data, Gaveju_grupe, fk_Pranesimo_sablonasid_Pranesimo_sablonas) VALUES (3, 'Aikštelių savininkams', 'Primename atnaujinti aikštelių darbo laiką prieš šventes.', '2026-12-05', 3, NULL);
INSERT INTO Pranesimo_gavejas (id_Pranesimo_gavejas, Perskaitytas, Perskaitymo_data, fk_Pranesimasid_Pranesimas, fk_Naudotojasid_Naudotojas) VALUES (1, 0, NULL, 1, 8);
INSERT INTO Pranesimo_gavejas (id_Pranesimo_gavejas, Perskaitytas, Perskaitymo_data, fk_Pranesimasid_Pranesimas, fk_Naudotojasid_Naudotojas) VALUES (2, 1, '2026-12-02', 2, 4);
INSERT INTO Pranesimo_gavejas (id_Pranesimo_gavejas, Perskaitytas, Perskaitymo_data, fk_Pranesimasid_Pranesimas, fk_Naudotojasid_Naudotojas) VALUES (3, 0, NULL, 2, 5);
INSERT INTO Pranesimo_gavejas (id_Pranesimo_gavejas, Perskaitytas, Perskaitymo_data, fk_Pranesimasid_Pranesimas, fk_Naudotojasid_Naudotojas) VALUES (4, 1, '2026-12-03', 2, 6);
INSERT INTO Pranesimo_gavejas (id_Pranesimo_gavejas, Perskaitytas, Perskaitymo_data, fk_Pranesimasid_Pranesimas, fk_Naudotojasid_Naudotojas) VALUES (5, 0, NULL, 2, 7);
INSERT INTO Pranesimo_gavejas (id_Pranesimo_gavejas, Perskaitytas, Perskaitymo_data, fk_Pranesimasid_Pranesimas, fk_Naudotojasid_Naudotojas) VALUES (6, 0, NULL, 2, 8);
INSERT INTO Pranesimo_gavejas (id_Pranesimo_gavejas, Perskaitytas, Perskaitymo_data, fk_Pranesimasid_Pranesimas, fk_Naudotojasid_Naudotojas) VALUES (7, 1, '2026-12-06', 3, 2);
INSERT INTO Pranesimo_gavejas (id_Pranesimo_gavejas, Perskaitytas, Perskaitymo_data, fk_Pranesimasid_Pranesimas, fk_Naudotojasid_Naudotojas) VALUES (8, 0, NULL, 3, 3);
