import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { DIENOS, ZONOS_SPALVOS, hm, laikuSantrauka, paruostiZonosDuomenis, spalvaPagalRakta, zonosSpalvaIrPavadinimas } from '../utils.js';
import { FieldError, Klaida, fc } from './Forma.jsx';

export const NAUJA_FORMA = {
  Zonos_pavadinimas: '',
  Spalva: 'zalia',
  Adresas: '',
  Tarifas_val: '',
  Skaiciuojama_intervalas_min: '15',
  Mokejimo_gavejas: 'Kauno miesto savivaldybė',
  Ar_aktyvi: true
};

export const PRADINIAI_LAIKAI = [{ Diena: '1-5', Pradzios_laikas: '08:00', Pabaigos_laikas: '18:00' }];

// Esamos zonos duomenys -> formos būsena { f, taskai, laikai } (redagavimui)
export function formaIsZonos(z, koords, zLaikai) {
  const { spalva, pavadinimas } = zonosSpalvaIrPavadinimas(z);
  return {
    f: {
      Zonos_pavadinimas: pavadinimas,
      Spalva: spalva.key,
      Adresas: z.Adresas || '',
      Tarifas_val: z.Tarifas_val != null ? String(z.Tarifas_val) : '',
      Skaiciuojama_intervalas_min: z.Skaiciuojama_intervalas_min != null ? String(z.Skaiciuojama_intervalas_min) : '',
      Mokejimo_gavejas: z.Mokejimo_gavejas || '',
      Ar_aktyvi: Boolean(z.Ar_aktyvi)
    },
    taskai: (koords || []).map((k) => ({ Platuma: k.Platuma, Ilguma: k.Ilguma })),
    laikai: (zLaikai || []).map((l) => ({ Diena: String(l.Diena), Pradzios_laikas: hm(l.Pradzios_laikas), Pabaigos_laikas: hm(l.Pabaigos_laikas) }))
  };
}

function isplestiLaikusSantraukai(eilutes) {
  const res = [];
  for (const r of eilutes || []) {
    if (!r.Pradzios_laikas || !r.Pabaigos_laikas) continue;
    const dienos = r.Diena === '1-5' ? [1, 2, 3, 4, 5] : [Number(r.Diena)];
    for (const d of dienos) res.push({ Diena: d, Pradzios_laikas: r.Pradzios_laikas, Pabaigos_laikas: r.Pabaigos_laikas });
  }
  return res;
}

const VALDYMAS = '/Parkavimo_zonos/Zon_vald';

// Zonos duomenų įvedimo (2.2.19, 9–10 žingsniai) ir redagavimo (2.2.20, 10–11 žingsniai) langas.
// Ribos pažymimos zonų valdymo lango žemėlapyje; čia įvedami kiti duomenys, „Toliau“ – patvirtinimo langas.
// Duomenis ir ribų persidengimą tikrina serveris patvirtinus (žr. Zon_prid_patv / Zon_red_patv).
export default function ZonosDuomenuForma({ rezimas, id = null }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const kuriama = rezimas === 'kurti';
  const [forma, setForma] = useState(state?.forma || null);
  const [errors, setErrors] = useState(state?.errors || {});
  const [klaida, setKlaida] = useState(state?.errors && Object.keys(state.errors).length ? 'Pataisykite pažymėtus laukus.' : '');

  // Laikų redagavimo dialogas
  const [laikuPopup, setLaikuPopup] = useState(false);
  const [juodrastis, setJuodrastis] = useState([]);
  const [laikuKlaida, setLaikuKlaida] = useState('');

  // Atidarius redagavimo langą tiesiogiai (be ribų žymėjimo) – zonos duomenys gaunami iš serverio
  useEffect(() => {
    if (forma || kuriama || !id) return;
    api('/zonos/' + id)
      .then((d) => setForma(formaIsZonos(d.Zona, d.Koordinates, d.Apmokestinimo_laikai)))
      .catch((e) => setKlaida(e.message));
  }, [forma, kuriama, id]);

  const pavadinimas = kuriama ? 'Zonos duomenų įvedimo langas' : 'Zonos duomenų redagavimo langas';

  if (!forma) {
    return (
      <main className="container narrow">
        <div className="window-header">
          <div><div className="window-kind">Puslapis</div><h1>{pavadinimas}</h1></div>
          <Link className="btn btn-secondary btn-sm" to={VALDYMAS}>Grįžti</Link>
        </div>
        <Klaida>{klaida}</Klaida>
        {kuriama && (
          <div className="alert alert-info"><span className="icon">ℹ</span>
            <span>Pirmiausia pažymėkite zonos ribas žemėlapyje.{' '}
              <Link to={VALDYMAS} state={{ rezimas: 'kurti' }}>Žymėti zonos ribas</Link>
            </span>
          </div>
        )}
      </main>
    );
  }

  const { f, taskai, laikai } = forma;
  const setF = (fn) => setForma((s) => ({ ...s, f: fn(s.f) }));
  const keisti = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setF((s) => ({ ...s, [k]: v }));
    setErrors((err) => ({ ...err, [k]: undefined }));
  };

  const aktyviSpalva = spalvaPagalRakta(f.Spalva);
  const arCustomHex = typeof f.Spalva === 'string' && /^#[0-9a-fA-F]{6}$/.test(f.Spalva);

  function atidarytiLaikus() {
    setJuodrastis(laikai.map((r) => ({ ...r })));
    setLaikuKlaida('');
    setLaikuPopup(true);
  }

  function issaugotiLaikus() {
    for (const r of juodrastis) {
      if (!r.Pradzios_laikas || !r.Pabaigos_laikas) { setLaikuKlaida('Nurodykite apmokestinimo pradžios ir pabaigos laiką.'); return; }
    }
    setForma((s) => ({ ...s, laikai: juodrastis }));
    setErrors((e) => ({ ...e, Apmokestinimo_laikai: undefined }));
    setLaikuPopup(false);
  }

  const keistiJuodrasti = (i, k, v) => { setJuodrastis((a) => a.map((r, j) => (j === i ? { ...r, [k]: v } : r))); setLaikuKlaida(''); };

  // Grįžti į žemėlapį ribų keitimui (įvesti duomenys išsaugomi)
  const keistiRibas = () => navigate(VALDYMAS, { state: { rezimas, id, forma } });

  // 2.2.19, 11 žingsnis / 2.2.20, 12 žingsnis: paprašyti patvirtinimo
  function toliau(e) {
    e.preventDefault();
    const duomenys = paruostiZonosDuomenis(f, taskai, laikai);
    navigate(kuriama ? '/Parkavimo_zonos/Zon_prid_patv' : '/Parkavimo_zonos/Zon_red_patv?id=' + id, { state: { duomenys, forma } });
  }

  return (
    <main className="container narrow">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>{pavadinimas}</h1>
          <p className="window-desc">
            {kuriama ? 'Zonos ribos pažymėtos. Įveskite zonos duomenis.' : 'Redaguokite zonos duomenis.'}
          </p>
        </div>
        <Link className="btn btn-secondary btn-sm" to={VALDYMAS}>Grįžti</Link>
      </div>

      <Klaida>{klaida}</Klaida>

      <form className="card stack" noValidate onSubmit={toliau}>
        <div className={fc(errors, 'Koordinates')}>
          <span className="label">Zonos ribos</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span>Pažymėta taškų: <strong>{taskai.length}</strong></span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={keistiRibas} title="Zonų valdymo langas (ribų žymėjimas)">
              Keisti zonos ribas
            </button>
          </div>
          <FieldError errors={errors} name="Koordinates" />
        </div>

        <div className={fc(errors, 'Zonos_pavadinimas')}>
          <label htmlFor="z-name">Zonos pavadinimas</label>
          <input id="z-name" type="text" value={f.Zonos_pavadinimas} onChange={keisti('Zonos_pavadinimas')} placeholder="pvz. Aleksotas" />
          <FieldError errors={errors} name="Zonos_pavadinimas" />
        </div>

        <div className="field">
          <label>Zonos spalva žemėlapyje</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            {ZONOS_SPALVOS.map((sp) => {
              const aktyvi = f.Spalva === sp.key;
              return (
                <button key={sp.key} type="button" onClick={() => setF((s) => ({ ...s, Spalva: sp.key }))}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 8px', borderRadius: 6, font: 'inherit',
                    fontSize: 12, fontWeight: 600, cursor: 'pointer', color: 'var(--color-text)',
                    background: aktyvi ? 'var(--color-primary-light)' : 'var(--color-surface)',
                    border: aktyvi ? `2px solid ${sp.stroke}` : '1px solid var(--color-border)'
                  }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: sp.fill, border: `1px solid ${sp.stroke}` }} />
                  {sp.label}
                </button>
              );
            })}
            <label title="Pasirinkti bet kokią spalvą"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 8px', borderRadius: 6, fontSize: 12,
                fontWeight: 600, cursor: 'pointer', color: 'var(--color-text)',
                background: arCustomHex ? 'var(--color-primary-light)' : 'var(--color-surface)',
                border: arCustomHex ? `2px solid ${aktyviSpalva.stroke}` : '1px solid var(--color-border)'
              }}>
              <input type="color" value={aktyviSpalva.fill} onChange={(e) => setF((s) => ({ ...s, Spalva: e.target.value.toUpperCase() }))}
                style={{ width: 18, height: 18, padding: 0, border: 0, background: 'none', cursor: 'pointer' }} />
              Kita
            </label>
          </div>
        </div>

        <div className={fc(errors, 'Adresas')}>
          <label htmlFor="z-addr">Adresas</label>
          <input id="z-addr" type="text" value={f.Adresas} onChange={keisti('Adresas')} placeholder="pvz. Veiverių g., Kaunas" />
          <FieldError errors={errors} name="Adresas" />
        </div>

        <div className="form-grid">
          <div className={fc(errors, 'Tarifas_val')}>
            <label htmlFor="z-tarif">Tarifas (€/val.)</label>
            <input id="z-tarif" type="number" step="0.05" min="0.01" value={f.Tarifas_val} onChange={keisti('Tarifas_val')} placeholder="0.60" />
            <FieldError errors={errors} name="Tarifas_val" />
          </div>
          <div className={fc(errors, 'Skaiciuojama_intervalas_min')}>
            <label htmlFor="z-int">Intervalas (min.)</label>
            <input id="z-int" type="number" min="1" value={f.Skaiciuojama_intervalas_min} onChange={keisti('Skaiciuojama_intervalas_min')} />
            <FieldError errors={errors} name="Skaiciuojama_intervalas_min" />
          </div>
        </div>

        <div className={fc(errors, 'Mokejimo_gavejas')}>
          <label htmlFor="z-pay">Mokėjimo gavėjas</label>
          <input id="z-pay" type="text" value={f.Mokejimo_gavejas} onChange={keisti('Mokejimo_gavejas')} />
          <FieldError errors={errors} name="Mokejimo_gavejas" />
        </div>

        <div className={fc(errors, 'Apmokestinimo_laikai')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span className="label">Apmokestinimo laikas</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={atidarytiLaikus}>Keisti laikus</button>
          </div>
          <div style={{ fontSize: 13, fontWeight: 600 }}>{laikuSantrauka(isplestiLaikusSantraukai(laikai))}</div>
          <FieldError errors={errors} name="Apmokestinimo_laikai" />
        </div>

        <label className="choice">
          <input type="checkbox" checked={f.Ar_aktyvi} onChange={keisti('Ar_aktyvi')} /> Zona aktyvi
        </label>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary"
            title={kuriama ? 'Zonos pridėjimo patvirtinimo langas' : 'Zonos redagavimo patvirtinimo langas'}>
            Toliau
          </button>
          <Link className="btn btn-secondary" to={VALDYMAS}>Atšaukti</Link>
        </div>
      </form>

      {laikuPopup && (
        <div className="dialog-overlay" style={{ position: 'fixed', inset: 0, zIndex: 1200 }} onClick={() => setLaikuPopup(false)}>
          <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="laikai-dlg" onClick={(e) => e.stopPropagation()} style={{ width: 'min(580px, 100%)' }}>
            <div className="window-header">
              <div><div className="window-kind">Dialogas</div><h1 id="laikai-dlg">Apmokestinimo laikas</h1></div>
            </div>
            <div className="dialog-body">
              <Klaida>{laikuKlaida}</Klaida>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Diena</th><th>Pradžia</th><th>Pabaiga</th><th></th></tr></thead>
                  <tbody>
                    {juodrastis.map((r, i) => (
                      <tr key={i}>
                        <td>
                          <select aria-label="Diena" value={r.Diena} onChange={(e) => keistiJuodrasti(i, 'Diena', e.target.value)}>
                            <option value="1-5">Pirmadienis–Penktadienis</option>
                            {Object.entries(DIENOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                          </select>
                        </td>
                        <td><input type="time" value={r.Pradzios_laikas} onChange={(e) => keistiJuodrasti(i, 'Pradzios_laikas', e.target.value)} aria-label="Pradžios laikas" /></td>
                        <td><input type="time" value={r.Pabaigos_laikas} onChange={(e) => keistiJuodrasti(i, 'Pabaigos_laikas', e.target.value)} aria-label="Pabaigos laikas" /></td>
                        <td><button type="button" className="btn btn-secondary btn-sm" onClick={() => setJuodrastis((a) => a.filter((_, j) => j !== i))}>Šalinti</button></td>
                      </tr>
                    ))}
                    {juodrastis.length === 0 && <tr><td colSpan={4} className="muted">Apmokestinimo laikas nenurodytas (zona bus nemokama).</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="dialog-actions">
              <button type="button" className="btn btn-secondary btn-sm"
                onClick={() => setJuodrastis((a) => [...a, { Diena: '6', Pradzios_laikas: '09:00', Pabaigos_laikas: '15:00' }])}>
                + Pridėti laiką
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setLaikuPopup(false)}>Atšaukti</button>
              <button type="button" className="btn btn-primary" onClick={issaugotiLaikus}>Išsaugoti laikus</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
