import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { BUSENOS, dataLaikas, hm } from '../../utils.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida } from '../../components/Forma.jsx';

// Aikštelės informacijos langas: Sekti laisvas parkavimo vietas (2.2.16)
export default function Aiks_info() {
  const [params] = useSearchParams();
  const id = Number(params.get('id'));
  const [d, setD] = useState(null);
  const [klaida, setKlaida] = useState('');

  useEffect(() => {
    api('/aiksteles/' + id).then(setD).catch((e) => setKlaida(e.message));
  }, [id]);

  const a = d?.Aikstele;
  const viso = a?.Vietu_skaicius || 0;
  const laisva = a ? (a.Laisvu_vietu_skaicius ?? viso) : 0;
  const uzimta = viso - laisva;
  const proc = viso ? Math.round(uzimta / viso * 100) : 0;
  const pilna = a && laisva <= 0;
  const busena = pilna ? { badge: 'badge-danger', label: 'Visos vietos užimtos', meter: 'full' }
    : proc >= 80 ? { badge: 'badge-warn', label: 'Beveik pilna', meter: 'warn' }
    : { badge: 'badge-ok', label: 'Laisvų vietų yra', meter: '' };

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Aikštelės informacijos langas</h1>
          <p className="window-desc">{a && `${a.Pavadinimas} – laisvų vietų sekimas.`}</p>
        </div>
        <BackLink to="/Privacios_parkavimo_vietos/Aiks_sav_pagr" />
      </div>

      <Klaida>{klaida}</Klaida>

      {a && (
        <>
          {pilna && <div className="alert alert-warning"><span className="icon">⚠</span><span>Visos aikštelės vietos užimtos.</span></div>}
          <section className="card">
            <h2>Užimtumas</h2>
            <div className="stats">
              <div className="stat"><span className="hint label">Laisvos vietos</span><span className="big-number">{laisva}</span></div>
              <div className="stat"><span className="hint label">Užimtos vietos</span><span className="big-number">{uzimta}</span></div>
              <div className="stat"><span className="hint label">Iš viso vietų</span><span className="big-number">{viso}</span></div>
            </div>
            <p style={{ margin: '14px 0 6px' }}><span className={'badge ' + busena.badge}>{busena.label}</span> užimta {proc} %</p>
            <div className={'meter ' + busena.meter} role="img" aria-label={`Užimta ${proc} procentų`}><span style={{ width: proc + '%' }}></span></div>
          </section>

          <div className="grid-2">
            <section className="card">
              <h2>Aikštelės duomenys</h2>
              <dl className="kv">
                <dt>Pavadinimas</dt><dd>{a.Pavadinimas}</dd>
                <dt>Adresas</dt><dd>{a.Adresas}</dd>
                <dt>Įvažiavimo taškas</dt><dd>{a.Ivaziavimo_tasko_platuma != null ? `${a.Ivaziavimo_tasko_platuma}, ${a.Ivaziavimo_tasko_Ilguma}` : '—'}</dd>
                <dt>Vietų skaičius</dt><dd>{a.Vietu_skaicius}</dd>
                <dt>Darbo laikas</dt><dd>{a.Darbo_pradzios_laikas ? `${hm(a.Darbo_pradzios_laikas)}–${hm(a.Darbo_pabaigos_laikas)}` : '—'}</dd>
                <dt>Registracija</dt><dd>{d.Busena ? <span className={'badge ' + BUSENOS[d.Busena].badge}>{BUSENOS[d.Busena].label}</span> : '—'}</dd>
              </dl>
            </section>
            <section className="card">
              <h2>Leidžiami automobiliai</h2>
              <table className="table">
                <thead><tr><th>Valstybinis numeris</th><th>Būsena</th></tr></thead>
                <tbody>
                  {d.Automobiliai.map((x, i) => (
                    <tr key={i}><td><span className="plate">{x.Valstybinis_numeris}</span></td>
                      <td><span className={'badge ' + BUSENOS[x.Busena].badge}>{BUSENOS[x.Busena].label}</span></td></tr>
                  ))}
                  {d.Automobiliai.length === 0 && <tr><td colSpan={2} className="muted">Automobilių nėra.</td></tr>}
                </tbody>
              </table>
            </section>
          </div>

          <section className="card">
            <h2>Paskutiniai įvažiavimai</h2>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Laikas</th><th>Atpažintas numeris</th><th className="num">Patikimumas</th><th>Sprendimas</th></tr></thead>
                <tbody>
                  {d.Ivaziavimai.map((x) => (
                    <tr key={x.id_Ivaziavimo_irasas}>
                      <td>{dataLaikas(x.Laikas)}</td>
                      <td>{x.Atpazintas_numeris ? <span className="plate">{x.Atpazintas_numeris}</span> : '—'}</td>
                      <td className="num">{x.Atpazinimo_patikimumas != null ? Math.round(x.Atpazinimo_patikimumas * 100) + ' %' : '—'}</td>
                      <td>{x.Ar_leista_ivaziuoti ? <span className="badge badge-ok">Leista</span> : <span className="badge badge-danger">Draudžiama</span>}</td>
                    </tr>
                  ))}
                  {d.Ivaziavimai.length === 0 && <tr><td colSpan={4} className="muted">Įvažiavimų nėra.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
