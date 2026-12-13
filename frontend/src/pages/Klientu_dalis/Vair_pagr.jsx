import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import {
  ZONOS_SPALVOS,
  arDabarMokama,
  formatServerioLaikas,
  laikas,
  money,
  taskasZonoje,
  zonosSpalvaIrPavadinimas
} from '../../utils.js';
import ZonuZemelapis from '../../components/ZonuZemelapis.jsx';

const CLOCK_PILL = {
  position: 'absolute',
  top: 12,
  left: 54,
  zIndex: 1000,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  padding: '6px 12px',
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
  top: 54,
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
  width: 'min(360px, calc(100% - 24px))',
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

const LEGEND_PILL = {
  position: 'absolute',
  bottom: 14,
  left: 14,
  zIndex: 1000,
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

// Vairuotojo pagrindinis langas: pilno ekrano žemėlapis su suskleidžiamu sąrašu, GPS ir gyvu serverio laikrodžiu (2.2.7, 2.2.18)
export default function Vair_pagr() {
  const [zonos, setZonos] = useState([]);
  const [aktyvios, setAktyvios] = useState([]);
  const [klaida, setKlaida] = useState('');
  const [gpsKlaida, setGpsKlaida] = useState('');
  const [sarasasAtviras, setSarasasAtviras] = useState(true);
  const [focusZona, setFocusZona] = useState(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [userLocation, setUserLocation] = useState(null);
  const [ieskoGps, setIeskoGps] = useState(false);
  const [poslinkis, setPoslinkis] = useState(0);
  const [dabar, setDabar] = useState(Date.now());
  const [topH, setTopH] = useState(52);

  useEffect(() => {
    const matuoti = () => setTopH(document.querySelector('header.topbar')?.offsetHeight || 52);
    matuoti();
    window.addEventListener('resize', matuoti);
    return () => window.removeEventListener('resize', matuoti);
  }, []);

  useEffect(() => {
    api('/zonos/zemelapis')
      .then((d) => {
        if (d.Serverio_laikas) setPoslinkis(new Date(d.Serverio_laikas).getTime() - Date.now());
        // Vairuotojui rodomos tik aktyvios zonos
        setZonos((d.Zonos || []).filter(({ Zona }) => Boolean(Zona.Ar_aktyvi)));
      })
      .catch((e) => setKlaida('Nepavyko įkelti parkavimo zonų. ' + e.message));
    api('/parkavimas/aktyvios').then(setAktyvios).catch(() => {});
  }, []);

  // Gyvas serverio laikrodis kas sekundę
  useEffect(() => {
    const t = setInterval(() => setDabar(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const serverioDate = new Date(dabar + poslinkis);

  // Naudotojo GPS vietos nustatymas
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
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy
        });
      },
      (err) => {
        setIeskoGps(false);
        setGpsKlaida(
          err.code === 1
            ? 'GPS prieiga atmesta. Leiskite naršyklei nustatyti jūsų buvimo vietą.'
            : 'Nepavyko nustatyti GPS vietos. Bandykite dar kartą.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  }

  const esamaZona = userLocation
    ? zonos.find((z) => taskasZonoje(userLocation.lat, userLocation.lng, z.Koordinates))
    : null;

  return (
    <main
      style={{ position: 'relative', width: '100%', height: `calc(100dvh - ${topH}px)`, overflow: 'hidden' }}
      aria-label="Parkavimo zonos žemėlapyje"
    >
      <ZonuZemelapis
        zonos={zonos}
        linkFn={(z) => '/Klientu_dalis/Zon_info?id=' + z.id_Parkavimo_zona}
        focusZona={focusZona}
        resetSignal={resetSignal}
        userLocation={userLocation}
        onLocate={nustatytiVieta}
        locating={ieskoGps}
        serverioDate={serverioDate}
        height="100%"
        borderless
        hasOverlay={sarasasAtviras}
        ariaLabel="Parkavimo zonų žemėlapis"
      />

      {/* Gyvas serverio laikrodis */}
      <div style={CLOCK_PILL} onClick={(e) => e.stopPropagation()} title="Serverio laikas (pagal jį skaičiuojama, kada zona mokama)">
        <span>🕒 {formatServerioLaikas(serverioDate)}</span>
      </div>

      {/* Plaukiojantys pranešimai tik kai aktualu (aktyvus parkavimas, esama GPS zona, klaida) */}
      {(aktyvios.length > 0 || esamaZona || klaida || gpsKlaida) && (
        <div style={TOP_TOASTS} onClick={(e) => e.stopPropagation()}>
          {aktyvios.map((s) => (
            <div className="alert alert-info" key={s.id_Parkavimo_sesija} style={{ margin: 0, boxShadow: 'var(--shadow-sm)' }}>
              <span className="icon">⏱</span>
              <span>
                Vykdomas parkavimas: {s.Zonos_pavadinimas}, <span className="plate">{s.Valstybinis_numeris}</span> nuo {laikas(s.Pradzia)}.{' '}
                <Link to={'/Aktyvus_parkavimas/Laikm?id=' + s.id_Parkavimo_sesija} title="Laikmačio langas">Atidaryti laikmatį</Link>
              </span>
            </div>
          ))}
          {esamaZona && (() => {
            const { pavadinimas } = zonosSpalvaIrPavadinimas(esamaZona.Zona);
            const mok = arDabarMokama(esamaZona.Apmokestinimo_laikai, serverioDate);
            return (
              <div className="alert alert-success" style={{ margin: 0, boxShadow: 'var(--shadow-sm)' }}>
                <span className="icon">✓</span>
                <span>
                  Esate zonoje <strong>{pavadinimas}</strong> ({mok.tekstas}).{' '}
                  <Link to={'/Klientu_dalis/Zon_info?id=' + esamaZona.Zona.id_Parkavimo_zona}>Atidaryti</Link>
                </span>
              </div>
            );
          })()}
          {(klaida || gpsKlaida) && (
            <div className="alert alert-error" style={{ margin: 0, boxShadow: 'var(--shadow-sm)' }}>
              <span className="icon">✕</span>
              <span>{klaida || gpsKlaida}</span>
            </div>
          )}
        </div>
      )}

      {/* Suskleidžiamas aktyvių zonų sąrašas ant žemėlapio viršaus */}
      {sarasasAtviras ? (
        <aside
          style={OVERLAY_PANEL}
          onClick={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          aria-label="Zonų sąrašas"
        >
          <div style={OVERLAY_HEAD}>
            <h2 style={{ margin: 0, fontSize: 16 }}>Zonų sąrašas ({zonos.length})</h2>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSarasasAtviras(false)}
            >
              Suskleisti
            </button>
          </div>
          <div style={{ overflowY: 'auto', padding: '4px 12px 10px' }}>
            <ul className="zone-list">
              {zonos.map(({ Zona: z, Apmokestinimo_laikai: zLaikai }) => {
                const { spalva, pavadinimas } = zonosSpalvaIrPavadinimas(z);
                const mok = arDabarMokama(zLaikai, serverioDate);
                return (
                  <li key={z.id_Parkavimo_zona} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Link
                      to={'/Klientu_dalis/Zon_info?id=' + z.id_Parkavimo_zona}
                      title="Zonos informacijos langas"
                      style={{ flex: 1, minWidth: 0 }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span
                          aria-hidden="true"
                          style={{
                            width: 12,
                            height: 12,
                            borderRadius: '50%',
                            flexShrink: 0,
                            background: spalva.fill,
                            border: `1.5px solid ${spalva.stroke}`
                          }}
                        />
                        <span>
                          <strong>{pavadinimas}</strong><br />
                          <span className="hint">{money(z.Tarifas_val)}/val. · {mok.tekstas}</span>
                        </span>
                      </span>
                      {mok.mokama
                        ? <span className="badge badge-warn">Mokama</span>
                        : <span className="badge badge-ok">Nemokama</span>}
                    </Link>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      title="Parodyti zoną žemėlapyje"
                      aria-label={'Parodyti ' + pavadinimas + ' žemėlapyje'}
                      onClick={() => setFocusZona({ id: z.id_Parkavimo_zona, ts: Date.now() })}
                      style={{ padding: '4px 8px' }}
                    >
                      ⌖
                    </button>
                  </li>
                );
              })}
            </ul>
            {zonos.length === 0 && !klaida && <p className="muted" style={{ padding: '8px 0' }}>Aktyvių zonų nėra.</p>}
            <p className="hint" style={{ margin: '8px 0 0' }}>Zoną galima pasirinkti žemėlapyje arba sąraše.</p>
          </div>
        </aside>
      ) : (
        <button
          type="button"
          className="btn btn-primary"
          style={OVERLAY_TOGGLE}
          onClick={() => setSarasasAtviras(true)}
        >
          Zonų sąrašas ({zonos.length})
        </button>
      )}

      {/* Legenda ir visų zonų apžvalgos mygtukas */}
      <div
        className="legend"
        style={{ ...LEGEND_PILL, marginTop: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        {ZONOS_SPALVOS.map((sp) => (
          <span key={sp.key}>
            <i style={{ background: sp.fill, border: `1px solid ${sp.stroke}` }} />
            {sp.label}
          </span>
        ))}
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
    </main>
  );
}
