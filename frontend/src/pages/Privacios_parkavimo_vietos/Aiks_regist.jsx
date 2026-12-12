import { useState } from 'react';
import { api } from '../../api.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida, useForma } from '../../components/Forma.jsx';
import AikstelesLaukai, { aikstelesDuomenys } from '../../components/AikstelesLaukai.jsx';

// Aikštelės registravimo forma (2.2.17): sukuriama aikštelė ir užklausa administratoriui
export default function Aiks_regist() {
  const [f, keisti] = useForma({
    Pavadinimas: '', Adresas: '', Ivaziavimo_tasko_platuma: '', Ivaziavimo_tasko_Ilguma: '',
    Vietu_skaicius: '', Darbo_pradzios_laikas: '08:00', Darbo_pabaigos_laikas: '18:00'
  });
  const [klaida, setKlaida] = useState('');
  const [errors, setErrors] = useState({});
  const [issiusta, setIssiusta] = useState(false);

  async function pateikti(e) {
    e.preventDefault();
    setKlaida(''); setErrors({});
    try {
      await api('/aiksteles', { method: 'POST', body: aikstelesDuomenys(f) });
      setIssiusta(true);
    } catch (err) {
      setKlaida(err.message);
      setErrors(err.errors);
    }
  }

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Aikštelės registravimo forma</h1>
          <p className="window-desc">Nauja aikštelė įsigalios tik administratoriui patvirtinus užklausą.</p>
        </div>
        <BackLink to="/Privacios_parkavimo_vietos/Aiks_sav_pagr" />
      </div>

      <form className="card" noValidate onSubmit={pateikti}>
        {issiusta && (
          <div className="alert alert-success"><span className="icon">✓</span>
            <span>Užklausa išsiųsta administratoriui. Būsena: <span className="badge badge-warn">Laukia patvirtinimo</span></span>
          </div>
        )}
        <Klaida>{klaida}</Klaida>
        <AikstelesLaukai f={f} keisti={keisti} errors={errors} />
        <div className="form-actions">
          {!issiusta && <button className="btn btn-primary" type="submit">Pateikti užklausą</button>}
          <BackLink to="/Privacios_parkavimo_vietos/Aiks_sav_pagr" className="btn btn-secondary">{issiusta ? 'Grįžti' : 'Atšaukti'}</BackLink>
        </div>
      </form>
    </main>
  );
}
