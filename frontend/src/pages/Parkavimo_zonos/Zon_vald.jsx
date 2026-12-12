import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../../api.js';
import {
  DIENOS,
  ZONOS_SPALVOS,
  arDabarMokama,
  formatServerioLaikas,
  hm,
  laikuSantrauka,
  money,
  paruostiZonosDuomenis,
  spalvaPagalRakta,
  zonosSpalvaIrPavadinimas
} from '../../utils.js';
import { FieldError, Klaida, fc } from '../../components/Forma.jsx';
import ZonuZemelapis from '../../components/ZonuZemelapis.jsx';

const NAUJA_FORMA = {
  Zonos_pavadinimas: '',
  Spalva: 'zalia',
  Adresas: '',
  Tarifas_val: '',
  Skaiciuojama_intervalas_min: '15',
  Mokejimo_gavejas: 'Kauno miesto savivaldybė',
  Ar_aktyvi: true
};

const PRADINIAI_LAIKAI = [{ Diena: '1-5', Pradzios_laikas: '08:00', Pabaigos_laikas: '18:00' }];

const TOP_CONTROLS = {
  position: 'absolute',
  top: 12,
  left: 54,
  zIndex: 1000,
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 8
};

const CLOCK_PILL = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  padding: '7px 12px',
  background: 'rgba(255, 255, 255, 0.95)',
  backdropFilter: 'blur(6px)',
  border: '1px solid var(--color-border)',
  borderRadius: 6,
  boxShadow: 'var(--shadow-sm)',
  fontSize: 13,
  fontWeight: 600,
  fontVariantNumeric: 'tabular-nums'
};

const TOP_TOASTS = {
  position: 'absolute',
  top: 58,
  left: 54,
  zIndex: 1000,
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  maxWidth: 'min(440px, calc(100% - 108px))'
};

const OVERLAY_PANEL = {
  position: 'absolute',
  top: 12,
  right: 12,
  zIndex: 1000,
  width: 'min(395px, calc(100% - 24px))',
  maxHeight: 'calc(100% - 76px)',
  display: 'flex',
  flexDirection: 'column',
  background: 'rgba(255, 255, 255, 0.96)',
  backdropFilter: 'blur(8px)',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius)',
  boxShadow: 'var(--shadow-lg)',
  overflow: 'hidden'
};

const OVERLAY_HEAD = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  padding: '12px 14px',
  borderBottom: '1px solid var(--color-border)',
  background: 'var(--color-surface)'
};

const OVERLAY_TOGGLE = {
  position: 'absolute',
  top: 12,
  right: 12,
  zIndex: 1000,
  boxShadow: 'var(--shadow-lg)'
};

const BOTTOM_PILL = {
  position: 'absolute',
  bottom: 14,
  left: 14,
  zIndex: 1000,
  maxWidth: 'calc(100% - 160px)',
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '8px 12px',
  padding: '7px 12px',
  background: 'rgba(255, 255, 255, 0.95)',
  backdropFilter: 'blur(6px)',
  border: '1px solid var(--color-border)',
  borderRadius: 6,
  boxShadow: 'var(--shadow-sm)'
};

const MODAL_BACKDROP = {
  position: 'absolute',
  inset: 0,
  zIndex: 1150,
  background: 'rgba(31, 45, 58, 0.45)',
  backdropFilter: 'blur(2px)',
  display: 'grid',
  placeItems: 'center',
  padding: 16,
  overflow: 'auto'
};

const MODAL_CARD = {
  width: 'min(580px, 100%)',
  maxHeight: 'calc(100% - 16px)',
  overflowY: 'auto',
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: 10,
  boxShadow: 'var(--shadow-lg)'
};

function isplestiLaikusSantraukai(eilutes) {
  const res = [];
  for (const r of eilutes || []) {
    if (!r.Pradzios_laikas || !r.Pabaigos_laikas) continue;
    const dienos = r.Diena === '1-5' ? [1, 2, 3, 4, 5] : [Number(r.Diena)];
    for (const d of dienos) {
      res.push({ Diena: d, Pradzios_laikas: r.Pradzios_laikas, Pabaigos_laikas: r.Pabaigos_laikas });
    }
  }
  return res;
}

// Zonų valdymo langas: pilno ekrano žemėlapis su integruotu pridėjimu, redagavimu, laikų ir patvirtinimo popupais (2.2.18–2.2.21)
export default function Zon_vald({ pradinisRezimas = 'sarasas', pradinisId = null }) {
  const { state } = useLocation();
  const [zonos, setZonos] = useState([]);
  const [klaida, setKlaida] = useState('');
  const [sekme, setSekme] = useState(state?.sekme || '');
  const [gpsKlaida, setGpsKlaida] = useState('');

  // Režimas tame pačiame žemėlapyje: 'sarasas' | 'kurti' | 'redaguoti'
  const [rezimas, setRezimas] = useState(pradinisRezimas);
  const [redId, setRedId] = useState(pradinisId);
  const [overlayAtviras, setOverlayAtviras] = useState(true);

  // Žemėlapio būsena
  const [focusZona, setFocusZona] = useState(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [userLocation, setUserLocation] = useState(null);
  const [ieskoGps, setIeskoGps] = useState(false);
  const [poslinkis, setPoslinkis] = useState(0);
  const [dabar, setDabar] = useState(Date.now());
  const [topH, setTopH] = useState(52);

  // Kūrimo / redagavimo formos būsena
  const [f, setF] = useState(NAUJA_FORMA);
  const [taskai, setTaskai] = useState([]);
  const [laikai, setLaikai] = useState(PRADINIAI_LAIKAI);
  const [errors, setErrors] = useState({});

  // Apmokestinimo laikų popup overlay
  const [laikuPopup, setLaikuPopup] = useState(false);
  const [laikuJuodrastis, setLaikuJuodrastis] = useState([]);
  const [laikuKlaida, setLaikuKlaida] = useState('');

  // Patvirtinimo popup overlay (POST / PUT)
  const [patvirtinimas, setPatvirtinimas] = useState(null);
  const [patvKlaida, setPatvKlaida] = useState('');
  const [siunciama, setSiunciama] = useState(false);

  const keisti = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setF((s) => ({ ...s, [k]: v }));
    setErrors((err) => ({ ...err, [k]: undefined }));
  };

  useEffect(() => {
    const matuoti = () => setTopH(document.querySelector('header.topbar')?.offsetHeight || 52);
    matuoti();
    window.addEventListener('resize', matuoti);
    return () => window.removeEventListener('resize', matuoti);
  }, []);

  function ikeltiZonas() {
    return api('/zonos/zemelapis')
      .then((d) => {
        if (d.Serverio_laikas) setPoslinkis(new Date(d.Serverio_laikas).getTime() - Date.now());
        setZonos(d.Zonos || []);
        return d.Zonos || [];
      })
      .catch((e) => { setKlaida(e.message); return []; });
  }

  useEffect(() => {
    ikeltiZonas().then((sarasas) => {
      if (pradinisRezimas === 'redaguoti' && pradinisId) {
        uzpildytiRedagavimui(pradinisId, sarasas);
      }
    });
  }, []);

  useEffect(() => {
    const t = setInterval(() => setDabar(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const serverioDate = new Date(dabar + poslinkis);
  const redaguojama = rezimas === 'kurti' || rezimas === 'redaguoti';

  function pritaikytiRedagavimui(id, z, koords, zLaikai) {
    const { spalva, pavadinimas } = zonosSpalvaIrPavadinimas(z);
    setRedId(id);
    setF({
      Zonos_pavadinimas: pavadinimas,
      Spalva: spalva.key,
      Adresas: z.Adresas || '',
      Tarifas_val: z.Tarifas_val != null ? String(z.Tarifas_val) : '',
      Skaiciuojama_intervalas_min: z.Skaiciuojama_intervalas_min != null ? String(z.Skaiciuojama_intervalas_min) : '',
      Mokejimo_gavejas: z.Mokejimo_gavejas || '',
      Ar_aktyvi: Boolean(z.Ar_aktyvi)
    });
    setTaskai((koords || []).map((k) => ({ Platuma: k.Platuma, Ilguma: k.Ilguma })));
    setLaikai((zLaikai || []).map((l) => ({
      Diena: String(l.Diena),
      Pradzios_laikas: hm(l.Pradzios_laikas),
      Pabaigos_laikas: hm(l.Pabaigos_laikas)
    })));
    setErrors({});
    setKlaida('');
    setSekme('');
    setRezimas('redaguoti');
    setOverlayAtviras(true);
  }

  function uzpildytiRedagavimui(id, sarasas = zonos) {
    const rasta = sarasas.find((x) => x.Zona.id_Parkavimo_zona === id);
    if (!rasta) {
      api('/zonos/' + id)
        .then((d) => pritaikytiRedagavimui(id, d.Zona, d.Koordinates, d.Apmokestinimo_laikai))
        .catch((e) => setKlaida(e.message));
      return;
    }
    pritaikytiRedagavimui(id, rasta.Zona, rasta.Koordinates, rasta.Apmokestinimo_laikai);
  }

  function pradetiKurima() {
    setRedId(null);
    setF(NAUJA_FORMA);
    setTaskai([]);
    setLaikai(PRADINIAI_LAIKAI);
    setErrors({});
    setKlaida('');
    setSekme('');
    setRezimas('kurti');
    setOverlayAtviras(true);
  }

  function griztiISarasa() {
    setRezimas('sarasas');
    setRedId(null);
    setErrors({});
    setKlaida('');
    setLaikuPopup(false);
    setPatvirtinimas(null);
    setOverlayAtviras(true);
  }

  function pridetiTaska(coord) {
    setTaskai((t) => [...t, coord]);
    setErrors((e) => ({ ...e, Koordinates: undefined }));
  }

  function perkeltiTaska(idx, coord) {
    setTaskai((t) => t.map((p, i) => (i === idx ? coord : p)));
    setErrors((e) => ({ ...e, Koordinates: undefined }));
  }

  function salintiTaska(idx) {
    setTaskai((t) => t.filter((_, i) => i !== idx));
  }

  // Apmokestinimo laikų popup valdymas
  function atidarytiLaikus() {
    setLaikuJuodrastis(laikai.map((r) => ({ ...r })));
    setLaikuKlaida('');
    setLaikuPopup(true);
  }

  function keistiJuodrasti(idx, laukas, reiksme) {
    setLaikuJuodrastis((arr) => arr.map((r, i) => (i === idx ? { ...r, [laukas]: reiksme } : r)));
    setLaikuKlaida('');
  }

  function issaugotiLaikus() {
    for (const r of laikuJuodrastis) {
      if (!r.Pradzios_laikas || !r.Pabaigos_laikas) {
        setLaikuKlaida('Nurodykite apmokestinimo pradžios ir pabaigos laiką.');
        return;
      }
      if (r.Pradzios_laikas >= r.Pabaigos_laikas) {
        setLaikuKlaida('Pradžios laikas turi būti ankstesnis už pabaigos laiką.');
        return;
      }
    }
    setLaikai(laikuJuodrastis);
    setErrors((e) => ({ ...e, Apmokestinimo_laikai: undefined }));
    setLaikuPopup(false);
  }

  // Zonos formos pateikimas -> patvirtinimo popupas
  function pateiktiForma(e) {
    e.preventDefault();
    const { errors: err, duomenys } = paruostiZonosDuomenis(f, taskai, laikai);
    if (Object.keys(err).length > 0) {
      setErrors(err);
      setKlaida('Įvesti duomenys netinkami. Patikrinkite pažymėtus laukus.');
      setOverlayAtviras(true);
      return;
    }
    setErrors({});
    setKlaida('');
    setPatvKlaida('');
    setPatvirtinimas(duomenys);
  }

  async function patvirtintiIssaugojima(e) {
    e.preventDefault();
    if (!patvirtinimas || siunciama) return;
    setPatvKlaida('');
    setSiunciama(true);
    try {
      if (rezimas === 'redaguoti' && redId) {
        await api('/zonos/' + redId, { method: 'PUT', body: patvirtinimas });
        setSekme('Zona sėkmingai atnaujinta.');
      } else {
        await api('/zonos', { method: 'POST', body: patvirtinimas });
        setSekme('Zona sėkmingai pridėta.');
      }
      await ikeltiZonas();
      setPatvirtinimas(null);
      setRezimas('sarasas');
      setRedId(null);
      setSiunciama(false);
    } catch (err) {
      setPatvKlaida(err.message);
      setSiunciama(false);
    }
  }

  function nustatytiVieta() {
    setGpsKlaida('');
    if (!navigator.geolocation) {
      setGpsKlaida('Naršyklė nepalaiko GPS vietos nustatymo.');
      return;
    }
    setIeskoGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIeskoGps(false);
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy });
      },
      (err) => {
        setIeskoGps(false);
        setGpsKlaida(err.code === 1 ? 'GPS prieiga atmesta.' : 'Nepavyko nustatyti GPS vietos.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  }

  const aktyviSpalva = spalvaPagalRakta(f.Spalva);
  const arCustomHex = typeof f.Spalva === 'string' && /^#[0-9a-fA-F]{6}$/.test(f.Spalva);
  const patvInfo = patvirtinimas ? zonosSpalvaIrPavadinimas(patvirtinimas) : null;

  return (
    <main
      style={{ position: 'relative', width: '100%', height: `calc(100dvh - ${topH}px)`, overflow: 'hidden' }}
      aria-label="Zonų valdymo žemėlapis"
    >
      {/* Vienas nuolatinis pilno ekrano žemėlapis – nepersikrauna perjungiant sąrašą / kūrimą / redagavimą */}
      <ZonuZemelapis
        zonos={zonos}
        muted={redaguojama}
        editable={redaguojama}
        editColor={f.Spalva}
        excludeId={rezimas === 'redaguoti' ? redId : null}
        taskai={taskai}
        onAddPoint={pridetiTaska}
        onMovePoint={perkeltiTaska}
        onRemovePoint={salintiTaska}
        onSelectZone={(z) => uzpildytiRedagavimui(z.id_Parkavimo_zona)}
        focusZona={focusZona}
        resetSignal={resetSignal}
        userLocation={userLocation}
        onLocate={nustatytiVieta}
        locating={ieskoGps}
        serverioDate={serverioDate}
        height="100%"
        borderless
        hasOverlay={overlayAtviras}
        ariaLabel="Parkavimo zonų žemėlapis"
      />

      {/* Viršutiniai valdikliai: gyvas laikrodis ir pagrindinis režimo mygtukas */}
      <div style={TOP_CONTROLS} onClick={(e) => e.stopPropagation()}>
        <div style={CLOCK_PILL} title="Serverio laikas">
          <span>🕒 {formatServerioLaikas(serverioDate)}</span>
        </div>
        {rezimas === 'sarasas' ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={pradetiKurima}
            style={{ padding: '7px 14px', boxShadow: 'var(--shadow-sm)' }}
          >
            + Pridėti zoną
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={griztiISarasa}
            style={{ padding: '7px 14px', boxShadow: 'var(--shadow-sm)' }}
          >
            ← Grįžti į sąrašą
          </button>
        )}
      </div>

      {/* Plaukiojantys sėkmės / klaidos pranešimai */}
      {(sekme || klaida || gpsKlaida) && (
        <div style={TOP_TOASTS} onClick={(e) => e.stopPropagation()}>
          {sekme && (
            <div className="alert alert-success" style={{ margin: 0, boxShadow: 'var(--shadow-sm)' }}>
              <span className="icon">✓</span><span>{sekme}</span>
            </div>
          )}
          {(klaida || gpsKlaida) && (
            <div className="alert alert-error" style={{ margin: 0, boxShadow: 'var(--shadow-sm)' }}>
              <span className="icon">✕</span><span>{klaida || gpsKlaida}</span>
            </div>
          )}
        </div>
      )}

      {/* Dešinysis suskleidžiamas overlay: keičiasi tarp sąrašo ir kūrimo/redagavimo formos */}
      {overlayAtviras ? (
        <aside
          style={OVERLAY_PANEL}
          onClick={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          aria-label={rezimas === 'sarasas' ? 'Registruotos zonos' : 'Zonos duomenys'}
        >
          <div style={OVERLAY_HEAD}>
            <h2 style={{ margin: 0, fontSize: 16 }}>
              {rezimas === 'sarasas' && `Registruotos zonos (${zonos.length})`}
              {rezimas === 'kurti' && 'Pridėti zoną'}
              {rezimas === 'redaguoti' && 'Redaguoti zoną'}
            </h2>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setOverlayAtviras(false)}
            >
              Suskleisti
            </button>
          </div>

          {rezimas === 'sarasas' ? (
            <div style={{ overflowY: 'auto', padding: '0 12px 8px' }}>
              <table className="table" style={{ background: 'transparent' }}>
                <tbody>
                  {zonos.map(({ Zona: z, Apmokestinimo_laikai: zLaikai }) => {
                    const { spalva, pavadinimas } = zonosSpalvaIrPavadinimas(z);
                    const mok = z.Ar_aktyvi ? arDabarMokama(zLaikai, serverioDate) : null;
                    return (
                      <tr key={z.id_Parkavimo_zona}>
                        <td style={{ paddingLeft: 2, paddingRight: 6 }}>
                          <button
                            type="button"
                            onClick={() => setFocusZona({ id: z.id_Parkavimo_zona, ts: Date.now() })}
                            title="Parodyti zoną žemėlapyje"
                            style={{
                              background: 'none',
                              border: 0,
                              padding: 0,
                              textAlign: 'left',
                              font: 'inherit',
                              color: 'var(--color-primary)',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 7
                            }}
                          >
                            <span
                              aria-hidden="true"
                              style={{
                                width: 11,
                                height: 11,
                                borderRadius: '50%',
                                flexShrink: 0,
                                background: spalva.fill,
                                border: `1.5px solid ${spalva.stroke}`,
                                opacity: z.Ar_aktyvi ? 1 : 0.45
                              }}
                            />
                            <strong>{pavadinimas}</strong>
                          </button>
                          <br />
                          <span className="hint">{money(z.Tarifas_val)}/val. · {z.Skaiciuojama_intervalas_min || 1} min.</span><br />
                          <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
                            {z.Ar_aktyvi ? <span className="badge badge-ok">Aktyvi</span> : <span className="badge badge-off">Neaktyvi</span>}
                            {mok && (mok.mokama
                              ? <span className="badge badge-warn">Mokama</span>
                              : <span className="badge badge-info">Nemokama</span>)}
                          </span>
                        </td>
                        <td style={{ paddingRight: 2 }}>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => uzpildytiRedagavimui(z.id_Parkavimo_zona)}
                            >
                              Redaguoti
                            </button>
                            <Link className="btn btn-danger btn-sm" to={'/Parkavimo_zonos/Zon_sal?id=' + z.id_Parkavimo_zona} title="Zonos šalinimo patvirtinimo langas">
                              Šalinti
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {zonos.length === 0 && !klaida && <tr><td colSpan={2} className="muted">Zonų nėra.</td></tr>}
                </tbody>
              </table>
            </div>
          ) : (
            <form noValidate onSubmit={pateiktiForma} className="stack" style={{ overflowY: 'auto', padding: '12px 14px 14px' }}>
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
                      <button
                        key={sp.key}
                        type="button"
                        onClick={() => setF((s) => ({ ...s, Spalva: sp.key }))}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '4px 8px',
                          borderRadius: 6,
                          font: 'inherit',
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                          background: aktyvi ? 'var(--color-primary-light)' : 'var(--color-surface)',
                          color: 'var(--color-text)',
                          border: aktyvi ? `2px solid ${sp.stroke}` : '1px solid var(--color-border)'
                        }}
                      >
                        <span style={{ width: 10, height: 10, borderRadius: '50%', background: sp.fill, border: `1px solid ${sp.stroke}` }} />
                        {sp.label}
                      </button>
                    );
                  })}
                  <label
                    title="Pasirinkti bet kokią spalvą"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '4px 8px',
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      background: arCustomHex ? 'var(--color-primary-light)' : 'var(--color-surface)',
                      color: 'var(--color-text)',
                      border: arCustomHex ? `2px solid ${aktyviSpalva.stroke}` : '1px solid var(--color-border)'
                    }}
                  >
                    <input
                      type="color"
                      value={aktyviSpalva.fill}
                      onChange={(e) => setF((s) => ({ ...s, Spalva: e.target.value.toUpperCase() }))}
                      style={{ width: 18, height: 18, padding: 0, border: 0, background: 'none', cursor: 'pointer' }}
                    />
                    Kita
                  </label>
                </div>
              </div>

              <div className={fc(errors, 'Adresas')}>
                <label htmlFor="z-addr">Adresas</label>
                <input id="z-addr" type="text" value={f.Adresas} onChange={keisti('Adresas')} placeholder="pvz. Veiverių g., Kaunas" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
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
              </div>

              {/* Apmokestinimo laikų santrauka ir mygtukas atidaryti redagavimo popupą */}
              <div
                style={{
                  border: '1px solid var(--color-border)',
                  borderRadius: 6,
                  padding: '10px 12px',
                  background: 'var(--color-bg)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                  <span className="label">Apmokestinimo laikas</span>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={atidarytiLaikus}>
                    Keisti laikus
                  </button>
                </div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>
                  {laikuSantrauka(isplestiLaikusSantraukai(laikai))}
                </div>
                <FieldError errors={errors} name="Apmokestinimo_laikai" />
              </div>

              <label className="choice">
                <input type="checkbox" checked={f.Ar_aktyvi} onChange={keisti('Ar_aktyvi')} /> Zona aktyvi
              </label>

              <div style={{ display: 'flex', gap: 8, paddingTop: 4 }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  {rezimas === 'kurti' ? 'Išsaugoti zoną' : 'Išsaugoti pakeitimus'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={griztiISarasa}>
                  Atšaukti
                </button>
              </div>
            </form>
          )}
        </aside>
      ) : (
        <button
          type="button"
          className="btn btn-primary"
          style={OVERLAY_TOGGLE}
          onClick={() => setOverlayAtviras(true)}
        >
          {rezimas === 'sarasas' ? `Registruotos zonos (${zonos.length})` : 'Zonos duomenys'}
        </button>
      )}

      {/* Apatinė kairioji juosta: peržiūroje – legenda, redagavime – ribos taškų įrankiai */}
      {redaguojama ? (
        <div style={BOTTOM_PILL} onClick={(e) => e.stopPropagation()}>
          <span style={{ fontSize: 13 }}>
            Taškų: <strong>{taskai.length}</strong> (min. 3) · Spauskite žemėlapyje, tempkite taškus arba dešiniuoju klavišu šalinkite
          </span>
          <button type="button" className="btn btn-secondary btn-sm" disabled={taskai.length === 0}
            onClick={() => setTaskai((t) => t.slice(0, -1))}>Atšaukti paskutinį</button>
          <button type="button" className="btn btn-secondary btn-sm" disabled={taskai.length === 0}
            onClick={() => setTaskai([])}>Išvalyti taškus</button>
          <FieldError errors={errors} name="Koordinates" />
        </div>
      ) : (
        <div className="legend" style={{ ...BOTTOM_PILL, marginTop: 0 }} onClick={(e) => e.stopPropagation()}>
          {ZONOS_SPALVOS.map((sp) => (
            <span key={sp.key}>
              <i style={{ background: sp.fill, border: `1px solid ${sp.stroke}` }} />
              {sp.label}
            </span>
          ))}
          <span>
            <i style={{ background: 'transparent', border: '2px dashed var(--color-text-muted)' }} />
            Neaktyvi
          </span>
          {zonos.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setResetSignal((n) => n + 1)}
              style={{ padding: '3px 9px', fontSize: 12 }}
            >
              Visos zonos
            </button>
          )}
        </div>
      )}

      {/* Apmokestinimo laikų redagavimo popup overlay */}
      {laikuPopup && (
        <div style={MODAL_BACKDROP} onClick={() => setLaikuPopup(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="laikai-dlg-title"
            style={MODAL_CARD}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={OVERLAY_HEAD}>
              <h2 id="laikai-dlg-title" style={{ margin: 0, fontSize: 18 }}>Apmokestinimo laikas</h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setLaikuPopup(false)} aria-label="Uždaryti">✕</button>
            </div>
            <div style={{ padding: '14px 18px' }}>
              <Klaida>{laikuKlaida}</Klaida>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Diena</th><th>Pradžia</th><th>Pabaiga</th><th></th></tr></thead>
                  <tbody>
                    {laikuJuodrastis.map((r, i) => (
                      <tr key={i}>
                        <td>
                          <select aria-label="Diena" value={r.Diena} onChange={(e) => keistiJuodrasti(i, 'Diena', e.target.value)}>
                            <option value="1-5">Pirmadienis–Penktadienis</option>
                            {Object.entries(DIENOS).map(([k, v]) => (
                              <option key={k} value={k}>{v}</option>
                            ))}
                          </select>
                        </td>
                        <td><input type="time" value={r.Pradzios_laikas} onChange={(e) => keistiJuodrasti(i, 'Pradzios_laikas', e.target.value)} aria-label="Pradžios laikas" /></td>
                        <td><input type="time" value={r.Pabaigos_laikas} onChange={(e) => keistiJuodrasti(i, 'Pabaigos_laikas', e.target.value)} aria-label="Pabaigos laikas" /></td>
                        <td>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setLaikuJuodrastis((a) => a.filter((_, idx) => idx !== i))}>
                            Šalinti
                          </button>
                        </td>
                      </tr>
                    ))}
                    {laikuJuodrastis.length === 0 && <tr><td colSpan={4} className="muted">Apmokestinimo laikas nenurodytas (zona bus nemokama).</td></tr>}
                  </tbody>
                </table>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setLaikuJuodrastis((a) => [...a, { Diena: '6', Pradzios_laikas: '09:00', Pabaigos_laikas: '15:00' }])}
                >
                  + Pridėti laiką
                </button>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setLaikuPopup(false)}>Atšaukti</button>
                  <button type="button" className="btn btn-primary" onClick={issaugotiLaikus}>Išsaugoti laikus</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Zonos pridėjimo / redagavimo patvirtinimo popup overlay */}
      {patvirtinimas && patvInfo && (
        <div style={{ ...MODAL_BACKDROP, zIndex: 1200 }} onClick={() => !siunciama && setPatvirtinimas(null)}>
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="patv-dlg-title"
            className="dialog"
            noValidate
            onSubmit={patvirtintiIssaugojima}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="window-header">
              <div>
                <div className="window-kind">Dialogas</div>
                <h1 id="patv-dlg-title">
                  {rezimas === 'kurti' ? 'Zonos pridėjimo patvirtinimas' : 'Zonos redagavimo patvirtinimas'}
                </h1>
              </div>
            </div>
            <div className="dialog-body">
              <Klaida>{patvKlaida}</Klaida>
              <p>
                {rezimas === 'kurti'
                  ? 'Ar patvirtinate naujos zonos sukūrimą?'
                  : <>Ar patvirtinate zonos <strong>„{patvInfo.pavadinimas}“</strong> pakeitimus?</>}
              </p>
              <dl className="kv">
                <dt>Zona</dt>
                <dd style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  <span style={{ width: 11, height: 11, borderRadius: '50%', background: patvInfo.spalva.fill, border: `1.5px solid ${patvInfo.spalva.stroke}` }} />
                  {patvInfo.pavadinimas}
                </dd>
                <dt>Tarifas</dt><dd>{money(patvirtinimas.Tarifas_val)} / val.</dd>
                <dt>Ribos taškų</dt><dd>{patvirtinimas.Koordinates.length}</dd>
                <dt>Apmokestinimo laikas</dt><dd>{laikuSantrauka(patvirtinimas.Apmokestinimo_laikai)}</dd>
              </dl>
            </div>
            <div className="dialog-actions">
              <button type="button" className="btn btn-secondary" disabled={siunciama} onClick={() => setPatvirtinimas(null)}>
                Atšaukti
              </button>
              <button className="btn btn-primary" type="submit" disabled={siunciama}>
                {siunciama ? 'Saugoma…' : rezimas === 'kurti' ? 'Patvirtinti' : 'Patvirtinti pakeitimus'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
