import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { hm } from '../../utils.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida, Sekme, useForma } from '../../components/Forma.jsx';
import AikstelesLaukai, { aikstelesDuomenys } from '../../components/AikstelesLaukai.jsx';

// Aikštelės redagavimo forma (2.2.14)
export default function Aiks_red() {
  const [params] = useSearchParams();
  const id = Number(params.get('id'));
  const [f, keisti, setF] = useForma(null);
  const [pavadinimas, setPavadinimas] = useState('');
  const [klaida, setKlaida] = useState('');
  const [errors, setErrors] = useState({});
  const [sekme, setSekme] = useState('');

  useEffect(() => {
    api('/aiksteles/' + id).then(({ Aikstele: a }) => {
      setPavadinimas(a.Pavadinimas);
      setF({
        Pavadinimas: a.Pavadinimas, Adresas: a.Adresas,
        Ivaziavimo_tasko_platuma: a.Ivaziavimo_tasko_platuma ?? '', Ivaziavimo_tasko_Ilguma: a.Ivaziavimo_tasko_Ilguma ?? '',
        Vietu_skaicius: a.Vietu_skaicius, Darbo_pradzios_laikas: hm(a.Darbo_pradzios_laikas), Darbo_pabaigos_laikas: hm(a.Darbo_pabaigos_laikas)
      });
    }).catch((e) => setKlaida(e.message));
  }, [id, setF]);

  async function issaugoti(e) {
    e.preventDefault();
    setKlaida(''); setErrors({}); setSekme('');
    try {
      const r = await api('/aiksteles/' + id, { method: 'PUT', body: aikstelesDuomenys(f) });
      setSekme(r.message);
      setPavadinimas(f.Pavadinimas);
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
          <h1>Aikštelės redagavimo forma</h1>
          <p className="window-desc">{pavadinimas && `Redaguojama aikštelė: ${pavadinimas}.`}</p>
        </div>
        <BackLink to="/Privacios_parkavimo_vietos/Aiks_sav_pagr" />
      </div>

      {!f && <Klaida>{klaida}</Klaida>}
      {f && (
        <form className="card" noValidate onSubmit={issaugoti}>
          <Sekme>{sekme}</Sekme>
          <Klaida>{klaida}</Klaida>
          <AikstelesLaukai f={f} keisti={keisti} errors={errors} />
          <div className="form-actions">
            <button className="btn btn-primary" type="submit">Išsaugoti</button>
            <BackLink to="/Privacios_parkavimo_vietos/Aiks_sav_pagr" className="btn btn-secondary">Atšaukti</BackLink>
          </div>
        </form>
      )}
    </main>
  );
}
