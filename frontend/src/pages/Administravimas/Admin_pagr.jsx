import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';

// Administratoriaus pagrindinis langas
export default function Admin_pagr() {
  const [laukia, setLaukia] = useState(0);

  useEffect(() => {
    api('/uzklausos').then((u) => setLaukia(u.filter((x) => x.Busena === 1).length)).catch(() => {});
  }, []);

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Administratoriaus pagrindinis langas</h1>
          <p className="window-desc">Parkavimo infrastruktūros, naudotojų ir pranešimų valdymas.</p>
        </div>
      </div>

      <div className="tiles">
        <Link className="tile" to="/Parkavimo_zonos/Zon_vald">
          <span className="tile-title">Zonos</span>
          <span className="muted">Pridėti, redaguoti ir šalinti parkavimo zonas</span>
        </Link>
        <Link className="tile" to="/Administravimas/Naud_perz">
          <span className="tile-title">Naudotojai</span>
          <span className="muted">Naudotojų sąrašas, paskyrų redagavimas ir šalinimas</span>
        </Link>
        <Link className="tile" to="/Administravimas/Uzkl_perz">
          <span className="tile-title">Užklausos {laukia > 0 && <span className="badge badge-warn">{laukia} laukia</span>}</span>
          <span className="muted">Aikštelių ir automobilių registravimo užklausos</span>
        </Link>
        <Link className="tile" to="/Administravimas/Atask_gen">
          <span className="tile-title">Ataskaitos</span>
          <span className="muted">Generuoti zonų ataskaitas</span>
        </Link>
        <Link className="tile" to="/Administravimas/Pran_siunt">
          <span className="tile-title">Pranešimai</span>
          <span className="muted">Siųsti pranešimą naudotojams</span>
        </Link>
        <Link className="tile" to="/Administravimas/Sabl_perz">
          <span className="tile-title">Pranešimų šablonai</span>
          <span className="muted">Šablonų kūrimas, redagavimas ir šalinimas</span>
        </Link>
      </div>
    </main>
  );
}
