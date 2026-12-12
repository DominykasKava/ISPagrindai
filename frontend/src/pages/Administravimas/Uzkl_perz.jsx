import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { BUSENOS } from '../../utils.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida } from '../../components/Forma.jsx';

function automobiliu(n) {
  if (n % 10 === 1 && n % 100 !== 11) return n + ' automobilis';
  if (n % 10 === 0 || (n % 100 > 10 && n % 100 < 20)) return n + ' automobilių';
  return n + ' automobiliai';
}

// Užklausų langas (2.2.27): aikštelių ir automobilių registravimo užklausos, filtras pagal naudotoją
export default function Uzkl_perz() {
  const [uzklausos, setUzklausos] = useState([]);
  const [filtras, setFiltras] = useState('');
  const [klaida, setKlaida] = useState('');

  useEffect(() => {
    api('/uzklausos').then(setUzklausos).catch((e) => setKlaida(e.message));
  }, []);

  // Naudotojai filtrui (be pasikartojimų)
  const naudotojai = [...new Map(uzklausos.map((u) => [u.id_Naudotojas, u.Naudotojas])).entries()];
  const rodomos = uzklausos.filter((u) => !filtras || u.id_Naudotojas === Number(filtras));

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Užklausų langas</h1>
          <p className="window-desc">Gautos aikštelių ir automobilių registravimo užklausos.</p>
        </div>
        <BackLink to="/Administravimas/Admin_pagr" />
      </div>

      <Klaida>{klaida}</Klaida>

      <section className="card">
        <div className="field" style={{ maxWidth: 320, marginBottom: 12 }}>
          <label htmlFor="filter">Filtruoti pagal naudotoją</label>
          <select id="filter" value={filtras} onChange={(e) => setFiltras(e.target.value)}>
            <option value="">Visi naudotojai</option>
            {naudotojai.map(([id, vardas]) => <option key={id} value={id}>{vardas}</option>)}
          </select>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Tipas</th><th>Naudotojas</th><th>Aikštelė</th><th>Pateikimo data</th><th>Būsena</th><th></th></tr></thead>
            <tbody>
              {rodomos.map((u) => (
                <tr key={u.Tipas + u.Id}>
                  <td>{u.Tipas === 'aikstele' ? 'Aikštelės registravimas' : `Automobilių registravimas (${automobiliu(u.Automobiliu_sk)})`}</td>
                  <td>{u.Naudotojas}</td>
                  <td>{u.Aikstele}</td>
                  <td>{u.Pateikimo_data || '—'}</td>
                  <td><span className={'badge ' + BUSENOS[u.Busena].badge}>{BUSENOS[u.Busena].label}</span></td>
                  <td>
                    <div className="row-actions">
                      <Link className="btn btn-secondary btn-sm" to={`/Administravimas/Uzkl_patv?tipas=${u.Tipas}&id=${u.Id}`} title="Užklausos patvirtinimo langas">Peržiūrėti</Link>
                    </div>
                  </td>
                </tr>
              ))}
              {rodomos.length === 0 && !klaida && <tr><td colSpan={6} className="muted">Užklausų nėra.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
