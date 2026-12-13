import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import {
  DIENOS,
  arDabarMokama,
  hm,
  money,
  zonosSpalvaIrPavadinimas
} from '../../utils.js';
import { Klaida } from '../../components/Forma.jsx';
import ZonuZemelapis from '../../components/ZonuZemelapis.jsx';

const POPUP_BACKDROP = {
  position: 'absolute',
  inset: 0,
  zIndex: 1100,
  background: 'rgba(31, 45, 58, 0.42)',
  backdropFilter: 'blur(2px)',
  display: 'grid',
  placeItems: 'center',
  padding: 16,
  overflow: 'auto'
};

const POPUP_CARD = {
  width: 'min(680px, 100%)',
  maxHeight: 'calc(100% - 16px)',
  overflowY: 'auto',
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: 10,
  boxShadow: 'var(--shadow-lg)'
};

// Zonos informacijos popupas virš pilno ekrano žemėlapio (2.2.7, 2.2.9)
export default function Zon_info() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const id = Number(params.get('id'));
  const autoId = Number(params.get('auto')) || null;
  const [duom, setDuom] = useState(null);
  const [zonos, setZonos] = useState([]);
  const [automobiliai, setAutomobiliai] = useState([]);
  const [klaida, setKlaida] = useState('');
  const [poslinkis, setPoslinkis] = useState(0);
  const [topH, setTopH] = useState(52);

  useEffect(() => {
    const matuoti = () => setTopH(document.querySelector('header.topbar')?.offsetHeight || 52);
    matuoti();
    window.addEventListener('resize', matuoti);
    const onKey = (e) => { if (e.key === 'Escape') navigate('/Klientu_dalis/Vair_pagr'); };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', matuoti);
      window.removeEventListener('keydown', onKey);
    };
  }, [navigate]);

  useEffect(() => {
    api('/zonos/' + id).then(setDuom).catch((e) => setKlaida(e.message));
    api('/zonos/zemelapis')
      .then((d) => {
        if (d.Serverio_laikas) setPoslinkis(new Date(d.Serverio_laikas).getTime() - Date.now());
        setZonos((d.Zonos || []).filter(({ Zona }) => Boolean(Zona.Ar_aktyvi)));
      })
      .catch(() => {});
    api('/paskyra').then((p) => setAutomobiliai(p.Automobiliai)).catch(() => {});
  }, [id]);

  const z = duom?.Zona;
  const info = z ? zonosSpalvaIrPavadinimas(z) : null;
  const mok = z ? arDabarMokama(duom?.Apmokestinimo_laikai, new Date(Date.now() + poslinkis)) : null;
  const auto = automobiliai.find((a) => a.id_Transporto_priemone === autoId);

  // „Pasirinkti zoną“: jei automobilių daugiau nei vienas – automobilio pasirinkimo langas
  async function pasirinkti() {
    setKlaida('');
    if (automobiliai.length === 0) {
      setKlaida('Paskyroje nėra automobilių. Pridėkite automobilį paskyros redagavimo lange.');
      return;
    }
    if (automobiliai.length > 1) {
      navigate('/Klientu_dalis/Auto_pas?zona=' + id);
      return;
    }
    const vienas = automobiliai[0].id_Transporto_priemone;
    try {
      await api('/parkavimas/tikrinti', { method: 'POST', body: { id_Parkavimo_zona: id, id_Transporto_priemone: vienas } });
      setParams({ id, auto: vienas }, { replace: true });
    } catch (e) {
      setKlaida(e.message);
    }
  }

  // „Pradėti parkavimą“: sukuriama aktyvi sesija ir atidaromas laikmatis
  async function pradeti() {
    setKlaida('');
    try {
      const r = await api('/parkavimas/pradeti', { method: 'POST', body: { id_Parkavimo_zona: id, id_Transporto_priemone: autoId } });
      navigate('/Aktyvus_parkavimas/Laikm?id=' + r.id_Parkavimo_sesija);
    } catch (e) {
      setKlaida(e.message);
    }
  }

  const uzdaryti = () => navigate('/Klientu_dalis/Vair_pagr');

  return (
    <main style={{ position: 'relative', width: '100%', height: `calc(100dvh - ${topH}px)`, overflow: 'hidden' }}>
      {/* Fone – pilno ekrano žemėlapis, priartintas prie pasirinktos zonos */}
      <ZonuZemelapis
        zonos={zonos}
        focusZona={id ? { id, ts: id } : null}
        height="100%"
        borderless
        ariaLabel="Parkavimo zonų žemėlapis"
      />

      {/* Zonos informacijos popupas ant žemėlapio viršaus */}
      <div style={POPUP_BACKDROP} onClick={uzdaryti}>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="zon-info-title"
          style={{
            ...POPUP_CARD,
            borderTop: info ? `6px solid ${info.spalva.fill}` : '6px solid var(--color-primary)'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '16px 20px', borderBottom: '1px solid var(--color-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              {info && (
                <span
                  aria-hidden="true"
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    flexShrink: 0,
                    background: info.spalva.fill,
                    border: `2px solid ${info.spalva.stroke}`
                  }}
                />
              )}
              <div>
                <h1 id="zon-info-title" style={{ margin: 0, fontSize: 22, color: 'var(--color-primary)', lineHeight: 1.2 }}>
                  {info ? info.pavadinimas : 'Zonos informacija'}
                </h1>
                {info && (
                  <div className="hint" style={{ marginTop: 2 }}>
                    {info.spalva.label} zona{z?.Adresas ? ' · ' + z.Adresas : ''}
                  </div>
                )}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {mok && (mok.mokama
                ? <span className="badge badge-warn">{mok.tekstas}</span>
                : <span className="badge badge-ok">{mok.tekstas}</span>)}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={uzdaryti}
                aria-label="Uždaryti"
                style={{ padding: '5px 10px' }}
              >
                ✕
              </button>
            </div>
          </div>

          <div style={{ padding: '18px 20px 20px' }}>
            <Klaida>{klaida}</Klaida>

            {z && (
              <>
                <div className="grid-2" style={{ marginBottom: 16 }}>
                  <div>
                    <h2>Zonos duomenys</h2>
                    <dl className="kv">
                      <dt>Tarifas</dt><dd>{money(z.Tarifas_val)} / val.</dd>
                      <dt>Intervalas</dt><dd>{z.Skaiciuojama_intervalas_min ? z.Skaiciuojama_intervalas_min + ' min.' : '1 min.'}</dd>
                      <dt>Mokėjimo gavėjas</dt><dd>{z.Mokejimo_gavejas || '—'}</dd>
                      <dt>Būsena</dt>
                      <dd>{z.Ar_aktyvi ? <span className="badge badge-ok">Aktyvi</span> : <span className="badge badge-off">Neaktyvi</span>}</dd>
                    </dl>
                  </div>
                  <div>
                    <h2>Apmokestinimo laikas</h2>
                    <table className="table">
                      <thead><tr><th>Diena</th><th>Pradžia</th><th>Pabaiga</th></tr></thead>
                      <tbody>
                        {duom.Apmokestinimo_laikai.map((l, i) => (
                          <tr key={i}>
                            <td style={{ padding: '6px 8px' }}>{DIENOS[l.Diena] || l.Dienos_pavadinimas}</td>
                            <td style={{ padding: '6px 8px' }}>{hm(l.Pradzios_laikas)}</td>
                            <td style={{ padding: '6px 8px' }}>{hm(l.Pabaigos_laikas)}</td>
                          </tr>
                        ))}
                        {duom.Apmokestinimo_laikai.length === 0 && <tr><td colSpan={3} className="muted">Nenurodytas.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: 14 }}>
                  {!auto && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <p className="hint" style={{ margin: 0 }}>
                        {z.Ar_aktyvi
                          ? 'Pasirinkite zoną parkavimui. Jei paskyroje yra keli automobiliai, pasirinksite automobilį.'
                          : 'Zona neaktyvi – parkavimo pradėti negalima.'}
                      </p>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="btn btn-secondary" onClick={uzdaryti}>Uždaryti</button>
                        <button
                          className="btn btn-primary"
                          type="button"
                          onClick={pasirinkti}
                          disabled={!z.Ar_aktyvi}
                          title="Automobilio pasirinkimo langas"
                        >
                          Pasirinkti zoną
                        </button>
                      </div>
                    </div>
                  )}

                  {auto && z.Ar_aktyvi && (
                    <div>
                      <div className="alert alert-success" style={{ marginBottom: 12 }}>
                        <span className="icon">✓</span>
                        <span>Zona pasirinkta. Automobilis: <span className="plate">{auto.Valstybinis_numeris}</span> {[auto.Marke, auto.Modelis].filter(Boolean).join(' ')}</span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' }}>
                        {automobiliai.length > 1 && (
                          <Link className="btn btn-secondary" to={`/Klientu_dalis/Auto_pas?zona=${id}&auto=${autoId}`} title="Automobilio pasirinkimo langas">
                            Keisti automobilį
                          </Link>
                        )}
                        <button className="btn btn-park" type="button" onClick={pradeti} title="Laikmačio langas">
                          Pradėti parkavimą
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
