import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida, Sekme, FieldError, fc, useForma } from '../../components/Forma.jsx';

// Automobilio numerių įvedimo forma: Siųsti automobilių registravimo užklausas
export default function Auto_nr_ived() {
  const [params] = useSearchParams();
  const id = Number(params.get('id'));

  const [info, setInfo] = useState(null);
  const [f, keisti, setF] = useForma({ numeriai: '', galioja: '' });
  const [errors, setErrors] = useState({});
  const [klaida, setKlaida] = useState('');
  const [rez, setRez] = useState(null);
  const [siunciama, setSiunciama] = useState(false);

  const kraunaInfo = () =>
      api(`/aiksteles/${id}/automobiliu-uzklausa`).then(setInfo).catch((e) => setKlaida(e.message));

  useEffect(() => { kraunaInfo(); }, [id]);

  async function siusti(e) {
    e.preventDefault();
    setKlaida(''); setErrors({}); setRez(null);

    const numeriai = f.numeriai.split(/[\n,;]+/).map((n) => n.trim()).filter(Boolean);
    if (numeriai.length === 0) {
      setErrors({ Numeriai: 'Įveskite bent vieną numerį.' });
      return;
    }

    setSiunciama(true);
    try {
      const r = await api(`/aiksteles/${id}/automobiliu-uzklausa`, {
        method: 'POST',
        body: { numeriai, galioja_iki: f.galioja || null }
      });
      setRez(r);
      if (r.Issiusta.length > 0) setF({ numeriai: '', galioja: '' });
      kraunaInfo();
    } catch (err) {
      setKlaida(err.message);
      setErrors(err.errors || {});
    } finally {
      setSiunciama(false);
    }
  }

  const pilna = info?.Pilna;
  const nepatvirtinta = info && !info.Aikstele_patvirtinta;

  return (
      <main className="container narrow">
        <div className="window-header">
          <div>
            <div className="window-kind">Puslapis</div>
            <h1>Automobilio numerių įvedimo forma</h1>
            <p className="window-desc">
              {info ? `${info.Pavadinimas} – įveskite automobilių, kuriuos norite įtraukti į aikštelę, numerius.` : 'Įveskite automobilių, kuriuos norite įtraukti į aikštelę, numerius.'}
            </p>
          </div>
          <BackLink to="/Privacios_parkavimo_vietos/Aiks_sav_pagr" />
        </div>

        <Klaida>{klaida}</Klaida>

        {/* Aikštelė pilna / nepatvirtinta – forma nerodoma */}
        {pilna && (
            <div className="alert alert-warning">
              <span className="icon">⚠</span>
              <span>Aikštelė pilna – automobilių registruoti negalima.</span>
            </div>
        )}
        {nepatvirtinta && (
            <div className="alert alert-warning">
              <span className="icon">⚠</span>
              <span>Aikštelė dar nepatvirtinta administratoriaus – automobilių registruoti negalima.</span>
            </div>
        )}

        {rez && (
            <>
              {rez.Issiusta.length > 0 ? <Sekme>{rez.message}</Sekme> : <Klaida>{rez.message}</Klaida>}
              {rez.Issiusta.length > 0 && (
                  <section className="card">
                    <h2>Išsiųsti numeriai</h2>
                    <p>{rez.Issiusta.map((n) => <span key={n} className="plate" style={{ marginRight: 6 }}>{n}</span>)}</p>
                  </section>
              )}
              {rez.Negalima.length > 0 && (
                  <section className="card">
                    <h2>Šių automobilių negalima registruoti</h2>
                    <p className="muted">Jie jau užregistruoti arba laukia patvirtinimo šioje aikštelėje.</p>
                    <p>{rez.Negalima.map((n) => <span key={n} className="plate" style={{ marginRight: 6 }}>{n}</span>)}</p>
                  </section>
              )}
            </>
        )}

        {info && !pilna && !nepatvirtinta && (
            <form className="card" noValidate onSubmit={siusti}>
              <p className="hint">Galima įtraukti dar iki {info.Galima_prideti} aut. (laisvų vietų: {info.Laisvu_vietu_skaicius}, laukia patvirtinimo: {info.Laukianciu_skaicius}).</p>
              <div className={fc(errors, 'Numeriai')}>
                <label htmlFor="numbers">Valstybiniai numeriai (po vieną eilutėje)</label>
                <textarea id="numbers" rows={5} value={f.numeriai} onChange={keisti('numeriai')} placeholder={'ABC123\nXYZ789'}></textarea>
                <FieldError errors={errors} name="Numeriai" />
              </div>
              <div className={fc(errors, 'Galioja_iki')} style={{ marginTop: 12 }}>
                <label htmlFor="valid">Leidimas galioja iki</label>
                <input id="valid" type="date" value={f.galioja} onChange={keisti('galioja')} min={new Date().toISOString().slice(0, 10)} />
                <FieldError errors={errors} name="Galioja_iki" />
              </div>
              <div className="form-actions">
                <button className="btn btn-primary" type="submit" disabled={siunciama}>
                  {siunciama ? 'Siunčiama…' : 'Siųsti užklausą'}
                </button>
                <BackLink to="/Privacios_parkavimo_vietos/Aiks_sav_pagr" className="btn btn-secondary">Atšaukti</BackLink>
              </div>
            </form>
        )}
      </main>
  );
}