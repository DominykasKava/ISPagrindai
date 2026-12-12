import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { money } from '../../utils.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida } from '../../components/Forma.jsx';

// Zonų valdymo langas (administratorius). Žemėlapį ir zonų pridėjimą / redagavimą realizuos Julius.
export default function Zon_vald() {
  const [zonos, setZonos] = useState([]);
  const [klaida, setKlaida] = useState('');

  useEffect(() => {
    api('/zonos').then(setZonos).catch((e) => setKlaida(e.message));
  }, []);

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Zonų valdymo langas</h1>
          <p className="window-desc">Parkavimo zonų pridėjimas, redagavimas ir šalinimas.</p>
        </div>
        <BackLink to="/Administravimas/Admin_pagr" />
      </div>

      <div className="toolbar">
        <Link className="btn btn-primary" to="/Parkavimo_zonos/Zon_kur" title="Zonos duomenų įvedimo langas">Pridėti zoną</Link>
      </div>

      <Klaida>{klaida}</Klaida>

      <div className="layout-side">
        <section className="card">
          <h2>Zonų žemėlapis</h2>
          <div className="alert alert-info"><span className="icon">ℹ</span><span>Zonų žemėlapis – realizuos Julius</span></div>
        </section>
        <section className="card">
          <h2>Registruotos zonos</h2>
          <table className="table">
            <thead><tr><th>Zona</th><th></th></tr></thead>
            <tbody>
              {zonos.map((z) => (
                <tr key={z.id_Parkavimo_zona}>
                  <td>
                    <strong>{z.Zonos_pavadinimas}</strong><br />
                    <span className="hint">{money(z.Tarifas_val)}/val. · {z.Skaiciuojama_intervalas_min || 1} min.</span><br />
                    {z.Ar_aktyvi ? <span className="badge badge-ok">Aktyvi</span> : <span className="badge badge-off">Neaktyvi</span>}
                  </td>
                  <td>
                    <div className="row-actions">
                      <Link className="btn btn-secondary btn-sm" to={'/Parkavimo_zonos/Zon_red?id=' + z.id_Parkavimo_zona} title="Zonos duomenų redagavimo langas">Redaguoti</Link>
                      <Link className="btn btn-danger btn-sm" to={'/Parkavimo_zonos/Zon_sal?id=' + z.id_Parkavimo_zona} title="Zonos šalinimo patvirtinimo langas">Šalinti zoną</Link>
                    </div>
                  </td>
                </tr>
              ))}
              {zonos.length === 0 && !klaida && <tr><td colSpan={2} className="muted">Zonų nėra.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}
