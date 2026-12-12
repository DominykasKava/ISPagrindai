import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { BUSENOS, hm } from '../../utils.js';
import { Klaida } from '../../components/Forma.jsx';

// Aikštelės savininko pagrindinis langas: savininko aikštelių sąrašas su registravimo užklausos būsena
export default function Aiks_sav_pagr() {
  const navigate = useNavigate();
  const [aiksteles, setAiksteles] = useState([]);
  const [klaida, setKlaida] = useState('');
  const [pilna, setPilna] = useState(false);

  useEffect(() => {
    api('/aiksteles').then(setAiksteles).catch((e) => setKlaida(e.message));
  }, []);

  // Pilnoje aikštelėje automobilių registruoti neleidžiama (2.2.13)
  function registruotiAuto(e, a) {
    e.preventDefault();
    if ((a.Laisvu_vietu_skaicius ?? a.Vietu_skaicius) <= 0) {
      setPilna(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else navigate('/Privacios_parkavimo_vietos/Auto_nr_ived?id=' + a.id_Privati_aikstele);
  }

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Aikštelės savininko pagrindinis langas</h1>
          <p className="window-desc">Jūsų privačių aikštelių sąrašas.</p>
        </div>
      </div>

      <div className="toolbar">
        <Link className="btn btn-primary" to="/Privacios_parkavimo_vietos/Aiks_regist" title="Aikštelės registravimo forma">Registruoti naują aikštelę</Link>
      </div>

      {pilna && <div className="alert alert-error"><span className="icon">✕</span><span>Aikštelė pilna – automobilių registruoti negalima.</span></div>}
      <Klaida>{klaida}</Klaida>

      <section className="card">
        <h2>Mano aikštelės</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Pavadinimas</th><th>Adresas</th><th>Darbo laikas</th><th>Registracija</th><th></th></tr>
            </thead>
            <tbody>
              {aiksteles.map(({ Aikstele: a, Busena }) => {
                const id = a.id_Privati_aikstele;
                return (
                  <tr key={id}>
                    <td><strong>{a.Pavadinimas}</strong></td>
                    <td>{a.Adresas}</td>
                    <td>{a.Darbo_pradzios_laikas ? `${hm(a.Darbo_pradzios_laikas)}–${hm(a.Darbo_pabaigos_laikas)}` : '—'}</td>
                    <td>{Busena ? <span className={'badge ' + BUSENOS[Busena].badge}>{BUSENOS[Busena].label}</span> : '—'}</td>
                    <td>
                      <div className="row-actions">
                        <Link className="btn btn-secondary btn-sm" to={'/Privacios_parkavimo_vietos/Aiks_info?id=' + id} title="Aikštelės informacijos langas">Peržiūrėti</Link>
                        <Link className="btn btn-secondary btn-sm" to={'/Privacios_parkavimo_vietos/Aiks_red?id=' + id} title="Aikštelės redagavimo forma">Redaguoti aikštelę</Link>
                        <a className="btn btn-secondary btn-sm" href={'/Privacios_parkavimo_vietos/Auto_nr_ived?id=' + id} onClick={(e) => registruotiAuto(e, a)} title="Automobilio numerių įvedimo forma">Registruoti automobilius</a>
                        <Link className="btn btn-danger btn-sm" to={'/Privacios_parkavimo_vietos/Aiks_sal?id=' + id} title="Aikštelės šalinimo patvirtinimo langas">Šalinti aikštelę</Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {aiksteles.length === 0 && !klaida && <tr><td colSpan={5} className="muted">Aikštelių dar neturite.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
