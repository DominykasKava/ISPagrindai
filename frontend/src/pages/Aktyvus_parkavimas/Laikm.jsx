import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { hms, laikas, money } from '../../utils.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida } from '../../components/Forma.jsx';

// Laikmačio langas: Aktyvuoti laikmatį (2.2.9) ir Užbaigti parkavimą (2.2.10)
export default function Laikm() {
  const [params] = useSearchParams();
  const idParam = params.get('id');
  const navigate = useNavigate();
  const [s, setS] = useState(null);
  const [nera, setNera] = useState(false);
  const [poslinkis, setPoslinkis] = useState(0); // serverio ir kliento laikrodžių skirtumas
  const [dabar, setDabar] = useState(Date.now());
  const [klaida, setKlaida] = useState('');

  useEffect(() => {
    async function ikelti() {
      let id = idParam;
      if (!id) {
        // Be id – rodoma paskutinė naudotojo aktyvi sesija
        const aktyvios = await api('/parkavimas/aktyvios');
        if (aktyvios.length === 0) { setNera(true); return; }
        id = aktyvios[aktyvios.length - 1].id_Parkavimo_sesija;
      }
      const d = await api('/parkavimas/' + id);
      setPoslinkis(new Date(d.Serverio_laikas).getTime() - Date.now());
      setS(d);
    }
    ikelti().catch((e) => setKlaida(e.message));
  }, [idParam]);

  // Laikmatis tiksi kas sekundę (pradžios laikas iš serverio, todėl išlieka perkrovus puslapį)
  useEffect(() => {
    const t = setInterval(() => setDabar(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Preliminarią sumą (pagal zonos tarifą ir apmokestinimo laikus) skaičiuoja serveris – atnaujinama periodiškai
  const sesijosId = s?.Ar_aktyvi ? s.id_Parkavimo_sesija : null;
  useEffect(() => {
    if (!sesijosId) return;
    const t = setInterval(() => {
      api('/parkavimas/' + sesijosId).then((d) => {
        setPoslinkis(new Date(d.Serverio_laikas).getTime() - Date.now());
        setS(d);
      }).catch(() => {});
    }, 15000);
    return () => clearInterval(t);
  }, [sesijosId]);

  async function uzbaigti() {
    setKlaida('');
    try {
      const r = await api(`/parkavimas/${s.id_Parkavimo_sesija}/uzbaigti`, { method: 'POST' });
      // automatinis – atsiskaitymo langas iškart pradeda nuskaitymą nuo susietos kortelės (2.2.10 → 2.2.12)
      navigate('/Aktyvus_parkavimas/Mok?id=' + r.id_Parkavimo_sesija, { state: { ...r, automatinis: true } });
    } catch (e) {
      setKlaida(e.message);
    }
  }

  const pradzia = s ? new Date(s.Pradzia).getTime() : 0;
  const pabaiga = s?.Pabaiga ? new Date(s.Pabaiga).getTime() : dabar + poslinkis;
  const ms = pabaiga - pradzia;

  return (
    <main className="container narrow">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Laikmačio langas</h1>
          <p className="window-desc">Parkavimo trukmė skaičiuojama nuo parkavimo pradžios.</p>
        </div>
        <BackLink to="/Klientu_dalis/Vair_pagr" />
      </div>

      <Klaida>{klaida}</Klaida>
      {nera && (
        <div className="alert alert-info"><span className="icon">ℹ</span>
          <span>Aktyvaus parkavimo nėra. <Link to="/Klientu_dalis/Vair_pagr">Pasirinkite zoną</Link>, kad pradėtumėte parkavimą.</span>
        </div>
      )}

      {s && (
        <>
          {!s.Ar_aktyvi && (
            <div className="alert alert-warning"><span className="icon">⚠</span>
              <span>Šis parkavimas jau užbaigtas.{s.Ar_apmoketa === false && <> <Link to={'/Aktyvus_parkavimas/Mok?id=' + s.id_Parkavimo_sesija} title="Atsiskaitymo langas">Apmokėti</Link></>}</span>
            </div>
          )}
          <section className="card" style={{ textAlign: 'center' }}>
            {s.Ar_aktyvi ? <span className="badge badge-ok">Aktyvus parkavimas</span> : <span className="badge badge-off">Užbaigtas parkavimas</span>}
            <div className="timer" aria-live="off">{hms(ms)}</div>
            <p className="muted">
              {s.Ar_aktyvi ? 'Preliminari suma: ' : 'Suma: '}
              <strong>{money(s.Ar_aktyvi ? s.Preliminari_suma : s.Mokejimo_suma)}</strong>
            </p>
            {s.Ar_aktyvi && <p className="hint">Mokestis skaičiuojamas tik zonos apmokestinimo laiku.</p>}
          </section>

          <section className="card">
            <h2>Parkavimo sesija</h2>
            <dl className="kv">
              <dt>Zona</dt><dd>{s.Zonos_pavadinimas}</dd>
              <dt>Automobilis</dt><dd><span className="plate">{s.Valstybinis_numeris}</span></dd>
              <dt>Tarifas</dt><dd>{money(s.Tarifas_val)} / val. (intervalas {s.Skaiciuojama_intervalas_min || 1} min.)</dd>
              <dt>Pradžia</dt><dd>{laikas(s.Pradzia)}</dd>
            </dl>
          </section>

          {s.Ar_aktyvi && (
            <div className="form-actions">
              <button className="btn btn-primary btn-lg" type="button" onClick={uzbaigti} title="Atsiskaitymo langas">Užbaigti parkavimą</button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
