-- =====================================================================
-- Parkavimo vietų informacinė sistema – duomenų bazės schema (MySQL / MariaDB)
-- Sugeneruota iš MSOSA (Code Engineering Set „script (MySQL DDL)“,
-- paketas 7 Duomenų bazės schema / Parkavimo_sistemos_DB) ir pritaikyta MySQL:
--   * pridėti trūkstami FK stulpelių tipai (Aiksteles_registravimo_uzklausa);
--   * pridėtas trūkstamas FK Naudotojo_transporto_priemone -> Naudotojas;
--   * pasikartojantys / ne ASCII ryšių (constraint) vardai padaryti unikalūs;
--   * pirminiams raktams pridėtas AUTO_INCREMENT;
--   * Uzklausos_automobilis FK stulpelis sutrumpintas iki
--     fk_Automobilio_registravimo_uzklausa (MySQL leidžia max 64 simbolius);
--   * TIMESTAMP stulpeliams nurodyti aiškūs DEFAULT (kad MariaDB jų
--     automatiškai nekeistų atnaujinant eilutę);
--   * ENGINE=InnoDB ir utf8mb4 (lietuviškoms raidėms).
-- Lentelių, stulpelių pavadinimai ir tipai atitinka DB schemą.
-- =====================================================================

DROP DATABASE IF EXISTS parkavimo_sistema;
CREATE DATABASE parkavimo_sistema CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE parkavimo_sistema;
SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- Enumeracijų (žinynų) lentelės
-- ---------------------------------------------------------------------
CREATE TABLE Mokejimo_tipas
(
	id_Mokejimo_tipas integer NOT NULL,
	name varchar (25) NOT NULL,
	PRIMARY KEY(id_Mokejimo_tipas)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO Mokejimo_tipas(id_Mokejimo_tipas, name) VALUES(1, 'Susieta_kortele');
INSERT INTO Mokejimo_tipas(id_Mokejimo_tipas, name) VALUES(2, 'PaySera');

CREATE TABLE Savaites_diena
(
	id_Savaites_diena integer NOT NULL,
	name varchar (14) NOT NULL,
	PRIMARY KEY(id_Savaites_diena)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO Savaites_diena(id_Savaites_diena, name) VALUES(1, 'Pirmadienis');
INSERT INTO Savaites_diena(id_Savaites_diena, name) VALUES(2, 'Antradienis');
INSERT INTO Savaites_diena(id_Savaites_diena, name) VALUES(3, 'Treciadienis');
INSERT INTO Savaites_diena(id_Savaites_diena, name) VALUES(4, 'Ketvirtadienis');
INSERT INTO Savaites_diena(id_Savaites_diena, name) VALUES(5, 'Penktadienis');
INSERT INTO Savaites_diena(id_Savaites_diena, name) VALUES(6, 'Sestadienis');
INSERT INTO Savaites_diena(id_Savaites_diena, name) VALUES(7, 'Sekmadienis');

CREATE TABLE Sistemos_role
(
	id_Sistemos_role integer NOT NULL,
	name varchar (30) NOT NULL,
	PRIMARY KEY(id_Sistemos_role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO Sistemos_role(id_Sistemos_role, name) VALUES(1, 'Vairuotojas');
INSERT INTO Sistemos_role(id_Sistemos_role, name) VALUES(2, 'Administratorius');
INSERT INTO Sistemos_role(id_Sistemos_role, name) VALUES(3, 'Aiksteles_savininkas');

CREATE TABLE Uzklausos_busena
(
	id_Uzklausos_busena integer NOT NULL,
	name varchar (15) NOT NULL,
	PRIMARY KEY(id_Uzklausos_busena)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO Uzklausos_busena(id_Uzklausos_busena, name) VALUES(1, 'Laukiama');
INSERT INTO Uzklausos_busena(id_Uzklausos_busena, name) VALUES(2, 'Patvirtinta');
INSERT INTO Uzklausos_busena(id_Uzklausos_busena, name) VALUES(3, 'Atmesta');

-- ---------------------------------------------------------------------
-- Pagrindinės lentelės
-- ---------------------------------------------------------------------
CREATE TABLE Parkavimo_zona
(
	Zonos_pavadinimas varchar (255) NOT NULL,
	Adresas varchar (255),
	Tarifas_val double precision NOT NULL,
	Skaiciuojama_intervalas_min integer,
	Mokejimo_gavejas varchar (255),
	Ar_aktyvi boolean,
	id_Parkavimo_zona integer NOT NULL AUTO_INCREMENT,
	PRIMARY KEY(id_Parkavimo_zona)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE Transporto_priemone
(
	Valstybinis_numeris varchar (255) NOT NULL,
	Marke varchar (255),
	Modelis varchar (255),
	Transporto_priemones_tipas varchar (255),
	Kuro_tipas varchar (255),
	id_Transporto_priemone integer NOT NULL AUTO_INCREMENT,
	PRIMARY KEY(id_Transporto_priemone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE Apmokestinimo_laikas
(
	Pradzios_laikas time NOT NULL,
	Pabaigos_laikas time NOT NULL,
	Diena integer NOT NULL,
	id_Apmokestinimo_laikas integer NOT NULL AUTO_INCREMENT,
	fk_Parkavimo_zonaid_Parkavimo_zona integer NOT NULL,
	PRIMARY KEY(id_Apmokestinimo_laikas),
	CONSTRAINT Apmokestinimo_laikas_Diena FOREIGN KEY(Diena) REFERENCES Savaites_diena (id_Savaites_diena),
	CONSTRAINT Turi FOREIGN KEY(fk_Parkavimo_zonaid_Parkavimo_zona) REFERENCES Parkavimo_zona (id_Parkavimo_zona) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE Naudotojas
(
	Vardas varchar (255) NOT NULL,
	Pavarde varchar (255) NOT NULL,
	Slaptazodis_hash varchar (255) NOT NULL,
	El_pastas varchar (255) NOT NULL,
	Tel_numeris varchar (255),
	Registracijos_data date NOT NULL,
	Mokejimo_tokenas varchar (255),
	Role integer NOT NULL,
	id_Naudotojas integer NOT NULL AUTO_INCREMENT,
	PRIMARY KEY(id_Naudotojas),
	CONSTRAINT Naudotojas_Role FOREIGN KEY(Role) REFERENCES Sistemos_role (id_Sistemos_role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE Parkavimo_zonos_koordinate
(
	Eiliskumo_numeris integer NOT NULL,
	Platuma double precision NOT NULL,
	Ilguma double precision NOT NULL,
	id_Parkavimo_zonos_koordinate integer NOT NULL AUTO_INCREMENT,
	fk_Parkavimo_zonaid_Parkavimo_zona integer NOT NULL,
	PRIMARY KEY(id_Parkavimo_zonos_koordinate),
	CONSTRAINT Apibrezia FOREIGN KEY(fk_Parkavimo_zonaid_Parkavimo_zona) REFERENCES Parkavimo_zona (id_Parkavimo_zona) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE Parkavimo_sesija
(
	Pradzia timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	Pabaiga timestamp NULL DEFAULT NULL,
	Mokejimo_suma double precision,
	Ar_aktyvi boolean NOT NULL,
	id_Parkavimo_sesija integer NOT NULL AUTO_INCREMENT,
	fk_Parkavimo_zonaid_Parkavimo_zona integer NOT NULL,
	fk_Naudotojasid_Naudotojas integer NOT NULL,
	fk_Transporto_priemoneid_Transporto_priemone integer NOT NULL,
	PRIMARY KEY(id_Parkavimo_sesija),
	CONSTRAINT Apima FOREIGN KEY(fk_Parkavimo_zonaid_Parkavimo_zona) REFERENCES Parkavimo_zona (id_Parkavimo_zona),
	CONSTRAINT Pradeda FOREIGN KEY(fk_Naudotojasid_Naudotojas) REFERENCES Naudotojas (id_Naudotojas),
	CONSTRAINT Parkuojama FOREIGN KEY(fk_Transporto_priemoneid_Transporto_priemone) REFERENCES Transporto_priemone (id_Transporto_priemone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE Pranesimo_sablonas
(
	Pavadinimas varchar (255) NOT NULL,
	Aprasymas varchar (255),
	Tipas varchar (255),
	Sukurimo_data date,
	Fono_spalva varchar (255),
	id_Pranesimo_sablonas integer NOT NULL AUTO_INCREMENT,
	fk_Naudotojasid_Naudotojas integer NOT NULL,
	PRIMARY KEY(id_Pranesimo_sablonas),
	CONSTRAINT Kuria FOREIGN KEY(fk_Naudotojasid_Naudotojas) REFERENCES Naudotojas (id_Naudotojas)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE Privati_aikstele
(
	Pavadinimas varchar (255) NOT NULL,
	Adresas varchar (255) NOT NULL,
	Ivaziavimo_tasko_platuma double precision,
	Ivaziavimo_tasko_Ilguma double precision,
	Vietu_skaicius integer NOT NULL,
	Laisvu_vietu_skaicius integer,
	Darbo_pradzios_laikas time,
	Darbo_pabaigos_laikas time,
	id_Privati_aikstele integer NOT NULL AUTO_INCREMENT,
	fk_Naudotojasid_Naudotojas integer NOT NULL,
	PRIMARY KEY(id_Privati_aikstele),
	CONSTRAINT Administruoja FOREIGN KEY(fk_Naudotojasid_Naudotojas) REFERENCES Naudotojas (id_Naudotojas)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE Naudotojo_transporto_priemone
(
	fk_Transporto_priemoneid_Transporto_priemone integer NOT NULL,
	fk_Naudotojasid_Naudotojas integer NOT NULL,
	PRIMARY KEY(fk_Transporto_priemoneid_Transporto_priemone, fk_Naudotojasid_Naudotojas),
	CONSTRAINT Eksploatuoja FOREIGN KEY(fk_Transporto_priemoneid_Transporto_priemone) REFERENCES Transporto_priemone (id_Transporto_priemone) ON DELETE CASCADE,
	CONSTRAINT Eksploatuoja_Naudotojas FOREIGN KEY(fk_Naudotojasid_Naudotojas) REFERENCES Naudotojas (id_Naudotojas) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE Aiksteles_registravimo_uzklausa
(
	Pateikimo_data date,
	Administratoriaus_komentaras varchar (255),
	Patvirtinimo_data date,
	Busena integer NOT NULL,
	id_Aiksteles_registravimo_uzklausa integer NOT NULL AUTO_INCREMENT,
	fk_Naudotojasid_Naudotojas integer NOT NULL,
	fk_Privati_aiksteleid_Privati_aikstele integer NOT NULL,
	PRIMARY KEY(id_Aiksteles_registravimo_uzklausa),
	CONSTRAINT Aiksteles_uzklausa_Busena FOREIGN KEY(Busena) REFERENCES Uzklausos_busena (id_Uzklausos_busena),
	CONSTRAINT Pateikia_aiksteles_uzklausa FOREIGN KEY(fk_Naudotojasid_Naudotojas) REFERENCES Naudotojas (id_Naudotojas),
	CONSTRAINT Registruoja FOREIGN KEY(fk_Privati_aiksteleid_Privati_aikstele) REFERENCES Privati_aikstele (id_Privati_aikstele) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE Automobilio_registravimo_uzklausa
(
	Pateikimo_data date,
	Administratoriaus_komentaras varchar (255),
	Galioja_iki date,
	id_Automobilio_registravimo_uzklausa integer NOT NULL AUTO_INCREMENT,
	fk_Privati_aiksteleid_Privati_aikstele integer NOT NULL,
	fk_Naudotojasid_Naudotojas integer NOT NULL,
	PRIMARY KEY(id_Automobilio_registravimo_uzklausa),
	CONSTRAINT Teikiama FOREIGN KEY(fk_Privati_aiksteleid_Privati_aikstele) REFERENCES Privati_aikstele (id_Privati_aikstele) ON DELETE CASCADE,
	CONSTRAINT Pateikia_automobilio_uzklausa FOREIGN KEY(fk_Naudotojasid_Naudotojas) REFERENCES Naudotojas (id_Naudotojas)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE Ivaziavimo_irasas
(
	Laikas timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	Nuotraukos_path varchar (255),
	Atpazintas_numeris varchar (255),
	Atpazinimo_patikimumas double precision,
	Ar_leista_ivaziuoti boolean NOT NULL,
	id_Ivaziavimo_irasas integer NOT NULL AUTO_INCREMENT,
	fk_Privati_aiksteleid_Privati_aikstele integer NOT NULL,
	fk_Transporto_priemoneid_Transporto_priemone integer NULL,
	PRIMARY KEY(id_Ivaziavimo_irasas),
	CONSTRAINT Fiksuoja FOREIGN KEY(fk_Privati_aiksteleid_Privati_aikstele) REFERENCES Privati_aikstele (id_Privati_aikstele) ON DELETE CASCADE,
	CONSTRAINT Identifikuoja FOREIGN KEY(fk_Transporto_priemoneid_Transporto_priemone) REFERENCES Transporto_priemone (id_Transporto_priemone) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE Mokejimas
(
	Mokejimo_data date,
	Transakcijos_id varchar (255),
	Ar_apmoketa boolean,
	Mokejimo_budas integer NOT NULL,
	id_Mokejimas integer NOT NULL AUTO_INCREMENT,
	fk_Parkavimo_sesijaid_Parkavimo_sesija integer NOT NULL,
	PRIMARY KEY(id_Mokejimas),
	UNIQUE(fk_Parkavimo_sesijaid_Parkavimo_sesija),
	CONSTRAINT Mokejimas_Mokejimo_budas FOREIGN KEY(Mokejimo_budas) REFERENCES Mokejimo_tipas (id_Mokejimo_tipas),
	CONSTRAINT Apmokama FOREIGN KEY(fk_Parkavimo_sesijaid_Parkavimo_sesija) REFERENCES Parkavimo_sesija (id_Parkavimo_sesija)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE Pranesimas
(
	Tema varchar (255),
	Tekstas varchar (255) NOT NULL,
	Issiuntimo_data date,
	Gaveju_grupe integer,
	id_Pranesimas integer NOT NULL AUTO_INCREMENT,
	fk_Pranesimo_sablonasid_Pranesimo_sablonas integer,
	PRIMARY KEY(id_Pranesimas),
	CONSTRAINT Pranesimas_Gaveju_grupe FOREIGN KEY(Gaveju_grupe) REFERENCES Sistemos_role (id_Sistemos_role),
	CONSTRAINT Naudojamas FOREIGN KEY(fk_Pranesimo_sablonasid_Pranesimo_sablonas) REFERENCES Pranesimo_sablonas (id_Pranesimo_sablonas) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE Pranesimo_gavejas
(
	Perskaitytas boolean,
	Perskaitymo_data date,
	id_Pranesimo_gavejas integer NOT NULL AUTO_INCREMENT,
	fk_Pranesimasid_Pranesimas integer NOT NULL,
	fk_Naudotojasid_Naudotojas integer NOT NULL,
	PRIMARY KEY(id_Pranesimo_gavejas),
	CONSTRAINT Siunciamas FOREIGN KEY(fk_Pranesimasid_Pranesimas) REFERENCES Pranesimas (id_Pranesimas) ON DELETE CASCADE,
	CONSTRAINT Gauna FOREIGN KEY(fk_Naudotojasid_Naudotojas) REFERENCES Naudotojas (id_Naudotojas) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE Uzklausos_automobilis
(
	Valstybinis_numeris varchar (255) NOT NULL,
	Busena integer NOT NULL,
	id_Uzklausos_automobilis integer NOT NULL AUTO_INCREMENT,
	fk_Transporto_priemoneid_Transporto_priemone integer,
	fk_Automobilio_registravimo_uzklausa integer NOT NULL,
	PRIMARY KEY(id_Uzklausos_automobilis),
	CONSTRAINT Uzklausos_automobilis_Busena FOREIGN KEY(Busena) REFERENCES Uzklausos_busena (id_Uzklausos_busena),
	CONSTRAINT Atitinka FOREIGN KEY(fk_Transporto_priemoneid_Transporto_priemone) REFERENCES Transporto_priemone (id_Transporto_priemone) ON DELETE SET NULL,
	CONSTRAINT Apima_automobili FOREIGN KEY(fk_Automobilio_registravimo_uzklausa) REFERENCES Automobilio_registravimo_uzklausa (id_Automobilio_registravimo_uzklausa) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
