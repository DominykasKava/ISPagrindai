import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { ROLES, ROLE_BADGE } from '../../utils.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida } from '../../components/Forma.jsx';

// Naudotojų peržiūros langas (2.2.29)
export default function Naud_perz() {
  const [naudotojai, setNaudotojai] = useState([]);
  const [paieska, setPaieska] = useState('');
  const [klaida, setKlaida] = useState('');

  useEffect(() => {
    api('/naudotojai').then(setNaudotojai).catch((e) => setKlaida(e.message));
  }, []);

  const q = paieska.trim().toLowerCase();
  const rodomi = naudotojai.filter((n) => !q || `${n.Vardas} ${n.Pavarde} ${n.El_pastas}`.toLowerCase().includes(q));

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Naudotojų peržiūros langas</h1>
          <p className="window-desc">Visų sistemos naudotojų sąrašas.</p>
        </div>
        <BackLink to="/Administravimas/Admin_pagr" />
      </div>

      <Klaida>{klaida}</Klaida>

      <section className="card">
        <div className="field" style={{ maxWidth: 320, marginBottom: 12 }}>
          <label htmlFor="search">Paieška</label>
          <input id="search" type="search" placeholder="Vardas, pavardė arba el. paštas" value={paieska} onChange={(e) => setPaieska(e.target.value)} />
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Vardas, pavardė</th><th>El. paštas</th><th>Telefono numeris</th><th>Rolė</th><th>Registracijos data</th><th></th></tr></thead>
            <tbody>
              {rodomi.map((n) => (
                <tr key={n.id_Naudotojas}>
                  <td>{n.Vardas} {n.Pavarde}</td>
                  <td>{n.El_pastas}</td>
                  <td>{n.Tel_numeris || '—'}</td>
                  <td><span className={'badge ' + ROLE_BADGE[n.Role]}>{ROLES[n.Role]}</span></td>
                  <td>{n.Registracijos_data}</td>
                  <td>
                    <div className="row-actions">
                      <Link className="btn btn-secondary btn-sm" to={'/Administravimas/Naud_red?id=' + n.id_Naudotojas} title="Naudotojo paskyros redagavimo langas">Redaguoti</Link>
                      <Link className="btn btn-danger btn-sm" to={'/Administravimas/Naud_sal?id=' + n.id_Naudotojas} title="Naudotojo paskyros šalinimo langas">Šalinti</Link>
                    </div>
                  </td>
                </tr>
              ))}
              {rodomi.length === 0 && !klaida && <tr><td colSpan={6} className="muted">Naudotojų nerasta.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
