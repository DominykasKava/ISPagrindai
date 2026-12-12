import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida } from '../../components/Forma.jsx';

// Šablonų sąrašo langas
export default function Sabl_perz() {
  const [sablonai, setSablonai] = useState([]);
  const [klaida, setKlaida] = useState('');

  useEffect(() => {
    api('/sablonai').then(setSablonai).catch((e) => setKlaida(e.message));
  }, []);

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Šablonų sąrašo langas</h1>
          <p className="window-desc">Pranešimų šablonai.</p>
        </div>
        <BackLink to="/Administravimas/Admin_pagr" />
      </div>

      <div className="toolbar">
        <Link className="btn btn-primary" to="/Administravimas/Sabl_kur" title="Šablono kūrimo langas">Kurti šabloną</Link>
      </div>

      <Klaida>{klaida}</Klaida>

      <section className="card">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Pavadinimas</th><th>Tipas</th><th>Aprašymas</th><th>Sukūrimo data</th><th>Dizainas</th><th></th></tr></thead>
            <tbody>
              {sablonai.map((s) => (
                <tr key={s.id_Pranesimo_sablonas}>
                  <td><strong>{s.Pavadinimas}</strong></td>
                  <td>{s.Tipas || '—'}</td>
                  <td>{s.Aprasymas || '—'}</td>
                  <td>{s.Sukurimo_data || '—'}</td>
                  <td>{s.Fono_spalva ? <span className="badge" style={{ background: s.Fono_spalva }}>{s.Fono_spalva}</span> : '—'}</td>
                  <td>
                    <div className="row-actions">
                      <Link className="btn btn-secondary btn-sm" to={'/Administravimas/Sabl_red?id=' + s.id_Pranesimo_sablonas} title="Šablono redagavimo langas">Redaguoti</Link>
                      <Link className="btn btn-danger btn-sm" to={'/Administravimas/Sabl_sal?id=' + s.id_Pranesimo_sablonas} title="Šablono šalinimo patvirtinimo langas">Šalinti</Link>
                    </div>
                  </td>
                </tr>
              ))}
              {sablonai.length === 0 && !klaida && <tr><td colSpan={6} className="muted">Šablonų nėra.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
