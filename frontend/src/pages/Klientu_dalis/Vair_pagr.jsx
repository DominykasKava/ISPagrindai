import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../auth.js';
import { ROLE, laikas, money } from '../../utils.js';
import { Klaida } from '../../components/Forma.jsx';

// Vairuotojo pagrindinis langas: parkavimo zonų sąrašas (žemėlapį realizuos Julius)
export default function Vair_pagr() {
  const { user } = useAuth();
  const [zonos, setZonos] = useState([]);
  const [aktyvios, setAktyvios] = useState([]);
  const [klaida, setKlaida] = useState('');

  useEffect(() => {
    api('/zonos').then(setZonos).catch((e) => setKlaida('Nepavyko įkelti parkavimo zonų. ' + e.message));
    api('/parkavimas/aktyvios').then(setAktyvios).catch(() => {});
  }, []);

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Vairuotojo pagrindinis langas</h1>
          <p className="window-desc">Parkavimo zonos. Paspauskite zoną, kad atidarytumėte jos informaciją.</p>
        </div>
      </div>

      {user.Role === ROLE.Aiksteles_savininkas && (
        <div className="toolbar">
          <Link className="btn btn-primary" to="/Privacios_parkavimo_vietos/Aiks_sav_pagr" title="Aikštelės savininko pagrindinis langas">
            Aikštelės savininko langas
          </Link>
        </div>
      )}

      {aktyvios.map((s) => (
        <div className="alert alert-info" key={s.id_Parkavimo_sesija}>
          <span className="icon">⏱</span>
          <span>
            Vykdomas parkavimas: {s.Zonos_pavadinimas}, <span className="plate">{s.Valstybinis_numeris}</span> nuo {laikas(s.Pradzia)}.{' '}
            <Link to={'/Aktyvus_parkavimas/Laikm?id=' + s.id_Parkavimo_sesija} title="Laikmačio langas">Atidaryti laikmatį</Link>
          </span>
        </div>
      ))}

      <Klaida>{klaida}</Klaida>

      <div className="layout-side">
        <section className="card">
          <h2>Parkavimo zonos žemėlapyje</h2>
          <div className="alert alert-info"><span className="icon">ℹ</span><span>Zonų žemėlapis – realizuos Julius</span></div>
        </section>
        <section className="card">
          <h2>Zonų sąrašas</h2>
          <ul className="zone-list">
            {zonos.map((z) => (
              <li key={z.id_Parkavimo_zona}>
                <Link to={'/Klientu_dalis/Zon_info?id=' + z.id_Parkavimo_zona} title="Zonos informacijos langas">
                  <span><strong>{z.Zonos_pavadinimas}</strong><br /><span className="hint">{money(z.Tarifas_val)}/val.</span></span>
                  {z.Ar_aktyvi
                    ? <span className="badge badge-ok">Aktyvi</span>
                    : <span className="badge badge-off">Neaktyvi</span>}
                </Link>
              </li>
            ))}
          </ul>
          {zonos.length === 0 && !klaida && <p className="muted">Zonų nėra.</p>}
          <p className="hint">Zoną galima pasirinkti sąraše.</p>
        </section>
      </div>
    </main>
  );
}
