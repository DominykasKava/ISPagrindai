import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import {
  ZONOS_SPALVOS,
  arDabarMokama,
  formatServerioLaikas,
  money,
  zonosSpalvaIrPavadinimas
} from '../../utils.js';
import ZonuZemelapis from '../../components/ZonuZemelapis.jsx';
import { NAUJA_FORMA, PRADINIAI_LAIKAI, formaIsZonos } from '../../components/ZonosDuomenuForma.jsx';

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

// Zonų valdymo langas (2.2.18–2.2.21): pilno ekrano žemėlapis su zonų sąrašu.
// „Pridėti zoną“ (2.2.19) ir zonos pasirinkimas redaguoti (2.2.20) įjungia zonos ribų žymėjimo režimą žemėlapyje;
// „Užbaigti zonos ribų žymėjimą“ atidaro zonos duomenų įvedimo (Zon_kur) / redagavimo (Zon_red) langą.
// Grįžus iš duomenų lango („Keisti zonos ribas“) maršruto state: { rezimas, id, forma }.
export default function Zon_vald() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [zonos, setZonos] = useState([]);
  const [klaida, setKlaida] = useState('');
  const [sekme, setSekme] = useState(state?.sekme || '');
  const [gpsKlaida, setGpsKlaida] = useState('');

  // Režimas tame pačiame žemėlapyje: 'sarasas' | 'kurti' (ribų žymėjimas) | 'redaguoti' (ribų redagavimas)
  const [rezimas, setRezimas] = useState(state?.rezimas || 'sarasas');
  const [redId, setRedId] = useState(state?.id || null);
  const [overlayAtviras, setOverlayAtviras] = useState(true);

  // Žemėlapio būsena
  const [focusZona, setFocusZona] = useState(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [userLocation, setUserLocation] = useState(null);
  const [ieskoGps, setIeskoGps] = useState(false);
  const [poslinkis, setPoslinkis] = useState(0);
  const [dabar, setDabar] = useState(Date.now());
  const [topH, setTopH] = useState(52);

  // Zonos duomenys, perduodami į duomenų įvedimo / redagavimo langą (f – formos laukai, taskai – ribos, laikai – apmokestinimas)
  const [f, setF] = useState(state?.forma?.f || NAUJA_FORMA);
  const [taskai, setTaskai] = useState(state?.forma?.taskai || []);
  const [laikai, setLaikai] = useState(state?.forma?.laikai || PRADINIAI_LAIKAI);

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
    ikeltiZonas();
  }, []);

  useEffect(() => {
    const t = setInterval(() => setDabar(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const serverioDate = new Date(dabar + poslinkis);
  const redaguojama = rezimas === 'kurti' || rezimas === 'redaguoti';

  // 2.2.20, 4–5 žingsniai: gaunami pasirinktos zonos duomenys, įjungiamas ribų redagavimo režimas
  function pritaikytiRedagavimui(id, z, koords, zLaikai) {
    const forma = formaIsZonos(z, koords, zLaikai);
    setRedId(id);
    setF(forma.f);
    setTaskai(forma.taskai);
    setLaikai(forma.laikai);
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

  // 2.2.19, 3–4 žingsniai: „Pridėti zoną“ – įjungiamas zonos ribų žymėjimo režimas
  function pradetiKurima() {
    setRedId(null);
    setF(NAUJA_FORMA);
    setTaskai([]);
    setLaikai(PRADINIAI_LAIKAI);
    setKlaida('');
    setSekme('');
    setRezimas('kurti');
    setOverlayAtviras(true);
  }

  function griztiISarasa() {
    setRezimas('sarasas');
    setRedId(null);
    setKlaida('');
    setOverlayAtviras(true);
  }

  // 2.2.19, 8–9 žingsniai / 2.2.20, 9–10 žingsniai: užbaigti ribų žymėjimą -> zonos duomenų langas
  function uzbaigtiZymejima() {
    const forma = { f, taskai, laikai };
    if (rezimas === 'kurti') navigate('/Parkavimo_zonos/Zon_kur', { state: { forma } });
    else navigate('/Parkavimo_zonos/Zon_red?id=' + redId, { state: { forma } });
  }

  function pridetiTaska(coord) {
    setTaskai((t) => [...t, coord]);
  }

  function perkeltiTaska(idx, coord) {
    setTaskai((t) => t.map((p, i) => (i === idx ? coord : p)));
  }

  function salintiTaska(idx) {
    setTaskai((t) => t.filter((_, i) => i !== idx));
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

  const redaguojamaZona = rezimas === 'redaguoti' ? zonos.find((z) => z.Zona.id_Parkavimo_zona === redId) : null;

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

      {/* Dešinysis suskleidžiamas overlay: zonų sąrašas arba ribų žymėjimo instrukcijos */}
      {overlayAtviras ? (
        <aside
          style={OVERLAY_PANEL}
          onClick={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          aria-label={rezimas === 'sarasas' ? 'Registruotos zonos' : 'Zonos ribų žymėjimas'}
        >
          <div style={OVERLAY_HEAD}>
            <h2 style={{ margin: 0, fontSize: 16 }}>
              {rezimas === 'sarasas' && `Registruotos zonos (${zonos.length})`}
              {rezimas === 'kurti' && 'Pridėti zoną: zonos ribų žymėjimas'}
              {rezimas === 'redaguoti' && 'Redaguoti zoną: zonos ribos'}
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
            <div className="stack" style={{ overflowY: 'auto', padding: '12px 14px 14px' }}>
              {rezimas === 'kurti' ? (
                <p style={{ margin: 0 }}>
                  Spauskite žemėlapyje ir pažymėkite zonos ribos taškus (ne mažiau kaip 3) – kiekvienas taškas sujungiamas su kaimynais.
                  Taškus galima tempti, dešiniuoju pelės klavišu – pašalinti.
                </p>
              ) : (
                <p style={{ margin: 0 }}>
                  Zona <strong>„{redaguojamaZona ? zonosSpalvaIrPavadinimas(redaguojamaZona.Zona).pavadinimas : f.Zonos_pavadinimas}“</strong>.
                  Jei reikia, perkelkite arba pridėkite zonos ribos taškų (spauskite žemėlapyje, tempkite, dešiniuoju klavišu šalinkite).
                  Jei ribų keisti nereikia – iškart užbaikite žymėjimą.
                </p>
              )}
              <p style={{ margin: 0 }}>Pažymėta taškų: <strong>{taskai.length}</strong>{taskai.length < 3 && ' (reikia bent 3)'}</p>
              <div style={{ display: 'flex', gap: 8, paddingTop: 4 }}>
                <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={taskai.length < 3} onClick={uzbaigtiZymejima}
                  title={rezimas === 'kurti' ? 'Zonos duomenų įvedimo langas' : 'Zonos duomenų redagavimo langas'}>
                  Užbaigti zonos ribų žymėjimą
                </button>
                <button type="button" className="btn btn-secondary" onClick={griztiISarasa}>
                  Atšaukti
                </button>
              </div>
            </div>
          )}
        </aside>
      ) : (
        <button
          type="button"
          className="btn btn-primary"
          style={OVERLAY_TOGGLE}
          onClick={() => setOverlayAtviras(true)}
        >
          {rezimas === 'sarasas' ? `Registruotos zonos (${zonos.length})` : 'Zonos ribų žymėjimas'}
        </button>
      )}

      {/* Apatinė kairioji juosta: peržiūroje – legenda, žymėjime – ribos taškų įrankiai */}
      {redaguojama ? (
        <div style={BOTTOM_PILL} onClick={(e) => e.stopPropagation()}>
          <span style={{ fontSize: 13 }}>
            Taškų: <strong>{taskai.length}</strong> (min. 3) · Spauskite žemėlapyje, tempkite taškus arba dešiniuoju klavišu šalinkite
          </span>
          <button type="button" className="btn btn-secondary btn-sm" disabled={taskai.length === 0}
            onClick={() => setTaskai((t) => t.slice(0, -1))}>Atšaukti paskutinį</button>
          <button type="button" className="btn btn-secondary btn-sm" disabled={taskai.length === 0}
            onClick={() => setTaskai([])}>Išvalyti taškus</button>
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
    </main>
  );
}
