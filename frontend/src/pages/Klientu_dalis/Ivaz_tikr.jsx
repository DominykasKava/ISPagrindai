import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { FieldError, Klaida, Sekme, fc } from '../../components/Forma.jsx';

// Pavyzdinės nuotraukos numeris (seed.sql: leidžiamas aikštelėje „Verslo centras „Ąžuolas““)
const PAVYZDYS = 'LKA 123';
const KEBULAS = 'M40,150 L60,95 Q70,75 95,72 L265,72 Q290,75 300,95 L320,150 Q322,170 300,170 L60,170 Q38,170 40,150 Z';
const STIKLAS = 'M82,100 L96,82 L264,82 L278,100 Z';

// Įvažiavimo tikrinimo langas: Atpažinti automobilio numerius ir duoti leidimą (2.2.8).
// 1) nuotrauka -> serveris patikrina formatą ir atpažįsta numerį; 2) vairuotojas patvirtina (ar pataiso) numerį ->
// serveris ieško jo aikštelės leidžiamų automobilių sąraše ir užfiksuoja įvažiavimą.
export default function Ivaz_tikr() {
  const [aiksteles, setAiksteles] = useState([]);
  const [aikstele, setAikstele] = useState('');
  const [klaida, setKlaida] = useState('');
  const [nuotrauka, setNuotrauka] = useState(null); // { url } arba { pavyzdys: true }
  const [atpazinimas, setAtpazinimas] = useState(null);
  const [numeris, setNumeris] = useState('');
  const [pakeistas, setPakeistas] = useState(false);
  const [rezultatas, setRezultatas] = useState(null);
  const [klaida2, setKlaida2] = useState({ message: '', errors: {} });
  const [vyksta, setVyksta] = useState(false);

  useEffect(() => {
    api('/ivaziavimai/aiksteles')
      .then((s) => { setAiksteles(s); if (s.length) setAikstele(String(s[0].id_Privati_aikstele)); })
      .catch((e) => setKlaida(e.message));
  }, []);

  // Laikinas nuotraukos URL atlaisvinamas pakeitus nuotrauką
  useEffect(() => () => { if (nuotrauka?.url) URL.revokeObjectURL(nuotrauka.url); }, [nuotrauka]);

  function isvalyti() {
    setAtpazinimas(null); setRezultatas(null); setPakeistas(false);
    setKlaida2({ message: '', errors: {} });
  }

  // 1 žingsnis: nuotraukos įkėlimas ir numerio atpažinimas
  async function atpazinti(blob, rodymui) {
    setKlaida(''); isvalyti();
    if (!aikstele) { setKlaida('Pasirinkite aikštelę.'); return; }
    if (!/^image\/(jpeg|png)$/.test(blob.type)) {
      setNuotrauka(null);
      setKlaida('Netinkamas nuotraukos formatas. Įkelkite JPG arba PNG failą.');
      return;
    }
    setNuotrauka(rodymui);
    const form = new FormData();
    form.append('fk_Privati_aiksteleid_Privati_aikstele', aikstele);
    form.append('Nuotrauka', blob, blob.name || 'pavyzdys.png');
    setVyksta(true);
    try {
      const a = await api('/ivaziavimai/atpazinti', { method: 'POST', form });
      setAtpazinimas(a);
      setNumeris(a.Atpazintas_numeris || '');
    } catch (e) {
      setKlaida(e.message);
    } finally {
      setVyksta(false);
    }
  }

  function pasirinktasFailas(e) {
    const f = e.target.files[0];
    e.target.value = ''; // kad tą patį failą būtų galima įkelti dar kartą
    if (f) atpazinti(f, { url: URL.createObjectURL(f) });
  }

  async function pavyzdine() {
    atpazinti(await pavyzdinesNuotraukosFailas(), { pavyzdys: true });
  }

  // Pataisytas numeris (kaip prototipe – pranešama palikus lauką)
  function numerisPakeistas() {
    const n = numeris.trim();
    setPakeistas(!!n && n !== (atpazinimas.Atpazintas_numeris || ''));
  }

  // 2 žingsnis: patvirtinti numerį ir gauti sprendimą
  async function patvirtinti() {
    setKlaida2({ message: '', errors: {} }); setRezultatas(null);
    setVyksta(true);
    try {
      setRezultatas(await api('/ivaziavimai', {
        method: 'POST',
        body: { Atpazinimo_id: atpazinimas.Atpazinimo_id, Valstybinis_numeris: numeris }
      }));
    } catch (e) {
      setKlaida2({ message: e.message, errors: e.errors });
    } finally {
      setVyksta(false);
    }
  }

  const patikimumas = atpazinimas?.Atpazinimo_patikimumas;

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Įvažiavimo tikrinimo langas</h1>
          <p className="window-desc">Įkelkite automobilio nuotrauką – sistema atpažins valstybinį numerį ir patikrins leidimą įvažiuoti.</p>
        </div>
        <BackLink to="/Klientu_dalis/Vair_pagr" />
      </div>

      <div className="grid-2">
        <section className="card">
          <h2>1. Nuotraukos įkėlimas</h2>
          <div className="field" style={{ marginBottom: 12 }}>
            <label htmlFor="lot">Privati aikštelė</label>
            <select id="lot" value={aikstele} onChange={(e) => { setAikstele(e.target.value); isvalyti(); setNuotrauka(null); }}>
              {aiksteles.map((a) => (
                <option key={a.id_Privati_aikstele} value={a.id_Privati_aikstele}>{a.Pavadinimas} – {a.Adresas}</option>
              ))}
              {aiksteles.length === 0 && <option value="">Aikštelių nėra</option>}
            </select>
          </div>
          <div className="dropzone">
            <label className="btn btn-primary" htmlFor="photo">Įkelti nuotrauką</label>
            <input id="photo" type="file" accept="image/jpeg,image/png" hidden disabled={vyksta} onChange={pasirinktasFailas} />
            <span className="hint">Leidžiami formatai: JPG, PNG</span>
            <button type="button" className="btn btn-secondary btn-sm" disabled={vyksta} onClick={pavyzdine}>Naudoti pavyzdinę nuotrauką</button>
          </div>
          <div style={{ marginTop: 12 }}><Klaida>{klaida}</Klaida></div>
          {nuotrauka && (
            <div style={{ marginTop: 14 }}>
              {nuotrauka.url && <img className="photo-preview" src={nuotrauka.url} alt="Įkelta automobilio nuotrauka" />}
              {nuotrauka.pavyzdys && (
                <svg className="sample-car photo-preview" viewBox="0 0 360 200" role="img" aria-label="Pavyzdinė automobilio nuotrauka">
                  <rect className="car-ground" x="0" y="170" width="360" height="30" />
                  <path className="car-body" d={KEBULAS} />
                  <path className="car-glass" d={STIKLAS} />
                  <rect className="car-plate" x="125" y="130" width="110" height="30" rx="3" />
                  <text className="car-plate-text" x="180" y="152" textAnchor="middle">{PAVYZDYS}</text>
                </svg>
              )}
              {vyksta && !atpazinimas && <p className="hint">Atpažįstamas valstybinis numeris…</p>}
            </div>
          )}
        </section>

        {atpazinimas && (
          <section className="card">
            <h2>2. Atpažintas valstybinis numeris</h2>
            <div className={fc(klaida2.errors, 'Valstybinis_numeris')}>
              <label htmlFor="plate">Valstybinis numeris (galima pataisyti rankiniu būdu)</label>
              <input id="plate" type="text" value={numeris} disabled={!!rezultatas}
                onChange={(e) => setNumeris(e.target.value)} onBlur={numerisPakeistas} />
              <FieldError errors={klaida2.errors} name="Valstybinis_numeris" />
            </div>
            <p className="hint">
              {patikimumas != null ? `Atpažinimo patikimumas: ${Math.round(patikimumas * 100)} %` : atpazinimas.message}
            </p>
            {pakeistas && <Sekme>Numeris sėkmingai pakeistas.</Sekme>}
            <div className="form-actions">
              <button type="button" className="btn btn-primary" disabled={vyksta || !!rezultatas} onClick={patvirtinti}>Patvirtinti numerį</button>
            </div>
            <Klaida>{klaida2.message}</Klaida>

            {rezultatas && (
              <div className={'result ' + (rezultatas.Ar_leista_ivaziuoti ? 'result-ok' : 'result-no')}>
                <span className="result-icon">{rezultatas.Ar_leista_ivaziuoti ? '✓' : '✕'}</span>
                <span>
                  {rezultatas.Ar_leista_ivaziuoti ? 'Įvažiuoti leidžiama' : 'Įvažiuoti draudžiama'}<br />
                  <span className="hint">{rezultatas.Atpazintas_numeris} · {rezultatas.Pavadinimas}<br />{rezultatas.Priezastis}</span>
                </span>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

// Pavyzdinė nuotrauka (kaip prototipo SVG) nupiešiama drobėje ir siunčiama kaip PNG failas
function pavyzdinesNuotraukosFailas() {
  const css = getComputedStyle(document.documentElement);
  const spalva = (v) => css.getPropertyValue(v).trim();
  const k = 4; // didesnė raiška – lengviau atpažinti
  const c = document.createElement('canvas');
  c.width = 360 * k; c.height = 200 * k;
  const g = c.getContext('2d');
  g.scale(k, k);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 360, 200);
  g.fillStyle = spalva('--color-border'); g.fillRect(0, 170, 360, 30);
  g.fillStyle = spalva('--color-text-muted'); g.fill(new Path2D(KEBULAS));
  g.fillStyle = spalva('--color-primary-light'); g.fill(new Path2D(STIKLAS));
  g.fillStyle = spalva('--color-surface'); g.strokeStyle = spalva('--color-text'); g.lineWidth = 2;
  g.beginPath(); g.roundRect(125, 130, 110, 30, 3); g.fill(); g.stroke();
  g.fillStyle = spalva('--color-text'); g.font = '700 20px Consolas, monospace'; g.textAlign = 'center';
  g.fillText(PAVYZDYS, 180, 152);
  return new Promise((r) => c.toBlob((b) => r(new File([b], 'pavyzdys.png', { type: 'image/png' })), 'image/png'));
}
