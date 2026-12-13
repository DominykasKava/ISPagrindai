import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { FieldError, Klaida, Sekme, fc } from '../../components/Forma.jsx';

// Įvažiavimo tikrinimo langas: Atpažinti automobilio numerius ir duoti leidimą (2.2.8).
// 1) nuotrauka -> serveris patikrina formatą ir atpažįsta numerį; 2) vairuotojas patvirtina (ar pataiso) numerį ->
// serveris ieško jo aikštelės leidžiamų automobilių sąraše ir užfiksuoja įvažiavimą.
export default function Ivaz_tikr() {
  const [aiksteles, setAiksteles] = useState([]);
  const [aikstele, setAikstele] = useState('');
  const [klaida, setKlaida] = useState('');
  const [nuotrauka, setNuotrauka] = useState(null); // { url }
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
    form.append('Nuotrauka', blob, blob.name);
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
          </div>
          <div style={{ marginTop: 12 }}><Klaida>{klaida}</Klaida></div>
          {nuotrauka && (
            <div style={{ marginTop: 14 }}>
              <img className="photo-preview" src={nuotrauka.url} alt="Įkelta automobilio nuotrauka" />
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
