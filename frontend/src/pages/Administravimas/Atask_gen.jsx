import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida, useForma } from '../../components/Forma.jsx';

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Ataskaitų generavimo langas (2.2.22): ataskaitos tipas, objektas ir laikotarpis
export default function Atask_gen() {
  const navigate = useNavigate();
  const siandien = new Date();
  const [f, keisti] = useForma({ zona: '', nuo: iso(new Date(siandien.getFullYear(), siandien.getMonth(), 1)), iki: iso(siandien) });
  const [zonos, setZonos] = useState([]);
  const [klaida, setKlaida] = useState('');

  useEffect(() => {
    api('/zonos').then(setZonos).catch(() => {});
  }, []);

  async function generuoti(e) {
    e.preventDefault();
    setKlaida('');
    const q = new URLSearchParams({ nuo: f.nuo, iki: f.iki });
    if (f.zona) q.set('zona', f.zona);
    try {
      // Parametrai patikrinami serveryje; jei teisingi – atidaromas ataskaitų langas
      await api('/ataskaitos?' + q);
      navigate('/Administravimas/Atask_perz?' + q);
    } catch (err) {
      setKlaida(err.message);
    }
  }

  return (
    <main className="container narrow">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Ataskaitų generavimo langas</h1>
          <p className="window-desc">Pasirinkite ataskaitos tipą ir laikotarpį.</p>
        </div>
        <BackLink to="/Administravimas/Admin_pagr" />
      </div>

      <form className="card" noValidate onSubmit={generuoti}>
        <Klaida>{klaida}</Klaida>
        <div className="stack">
          <div className="field">
            <label htmlFor="type">Ataskaitos tipas</label>
            <select id="type"><option>Zonų užimtumo</option></select>
          </div>
          <div className="field">
            <label htmlFor="obj">Objektas</label>
            <select id="obj" value={f.zona} onChange={keisti('zona')}>
              <option value="">Visos zonos</option>
              {zonos.map((z) => <option key={z.id_Parkavimo_zona} value={z.id_Parkavimo_zona}>{z.Zonos_pavadinimas}</option>)}
            </select>
          </div>
          <div className="form-grid">
            <div className="field"><label htmlFor="from">Pradžios data</label><input id="from" type="date" value={f.nuo} onChange={keisti('nuo')} /></div>
            <div className="field"><label htmlFor="to">Pabaigos data</label><input id="to" type="date" value={f.iki} onChange={keisti('iki')} /></div>
          </div>
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" title="Ataskaitų langas">Generuoti ataskaitą</button>
        </div>
      </form>
    </main>
  );
}
