import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { hms, laikas, money } from '../../utils.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida } from '../../components/Forma.jsx';

const KORTELE = 1;
const SKOLA = 'Parkavimas liko neapmokėtas – naujo parkavimo šiuo automobiliu pradėti negalėsite, kol neapmokėsite šios sumos.';

// Atsiskaitymo langas (2.2.10 → 2.2.11 / 2.2.12). Sesija gaunama pagal ?id=; maršruto state –
// greitas kelias iš „Užbaigti parkavimą“ arba mokėjimo rezultatas ({ rezultatas: 'ok' | 'fail', tekstas }).
// Grįžus iš PaySera URL turi ?paysera=grizo|atsaukta – tada būsena tikrinama per PaySera API.
export default function Mok() {
  const [params] = useSearchParams();
  const id = params.get('id');
  const location = useLocation();
  const state = location.state;
  const navigate = useNavigate();
  const [s, setS] = useState(state?.id_Parkavimo_sesija ? state : null);
  const [klaida, setKlaida] = useState('');
  const [siunciama, setSiunciama] = useState(false);
  const [laukiama, setLaukiama] = useState(false); // laukiama PaySera patvirtinimo
  const rezultatas = state?.rezultatas;

  // Rezultatas parodomas tame pačiame lange, URL išvalomas
  const rodyti = (rez) => navigate('/Aktyvus_parkavimas/Mok?id=' + id, { replace: true, state: rez });

  useEffect(() => {
    if (!id) return;
    api('/parkavimas/' + id).then(setS).catch((e) => setKlaida(e.message));
  }, [id, location.key]);

  // Grįžimas iš PaySera
  useEffect(() => {
    const ps = params.get('paysera');
    if (!id || !ps) return;
    if (ps === 'atsaukta') { rodyti({ rezultatas: 'fail', tekstas: 'Mokėjimas atšauktas. ' + SKOLA }); return; }

    let atsaukta = false;
    async function patvirtinti() {
      // Užsakymo būsena klausiama PaySera API kelis kartus (mokėjimas gali būti dar apdorojamas)
      setLaukiama(true);
      let klaidosTekstas = '';
      for (let i = 0; i < 10 && !atsaukta; i++) {
        try {
          const r = await api(`/mokejimai/${id}/paysera/tikrinti`, { method: 'POST' });
          if (r.Apmoketa) { if (!atsaukta) rodyti({ rezultatas: 'ok', tekstas: 'Apmokėta per PaySera (bandomasis mokėjimas).' }); return; }
        } catch (e) { klaidosTekstas = e.message; }
        await new Promise((r) => setTimeout(r, 2000));
      }
      if (!atsaukta) {
        setLaukiama(false);
        rodyti({ rezultatas: 'fail', tekstas: klaidosTekstas || 'PaySera dar nepatvirtino mokėjimo. Jei mokėjimą atlikote, patikrinkite vėliau; kitu atveju bandykite dar kartą.' });
      }
    }
    patvirtinti();
    return () => { atsaukta = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Inicijuoti mokėjimą ir pagal sistemą: PaySera puslapis, Stripe nuskaitymas arba imitacinis langas
  async function apmoketi() {
    setKlaida('');
    setSiunciama(true);
    try {
      const m = await api(`/mokejimai/${s.id_Parkavimo_sesija}/inicijuoti`, { method: 'POST' });
      if (m.Isorine === 'paysera') { window.location.assign(m.Nuoroda); return; }
      if (m.Isorine === 'paysera_imitacija') { navigate('/Aktyvus_parkavimas/PaySera_sas?id=' + m.id_Parkavimo_sesija); return; }
      if (m.Isorine === 'banko_imitacija') { navigate('/Aktyvus_parkavimas/Banko_sas?id=' + m.id_Parkavimo_sesija); return; }
      // Stripe: suma nuskaitoma serveryje nuo susietos kortelės
      try {
        await api(`/mokejimai/${m.id_Parkavimo_sesija}/bankas`, { method: 'POST', body: {} });
        rodyti({ rezultatas: 'ok', tekstas: 'Suma nuskaityta nuo susietos kortelės (bandomasis mokėjimas).' });
      } catch (e) {
        rodyti({ rezultatas: 'fail', tekstas: e.message });
      }
    } catch (e) {
      setKlaida(e.message);
    }
    setSiunciama(false);
  }

  // 2.2.10 → 2.2.12: ką tik užbaigus parkavimą, kai su paskyra susieta kortelė, sistema pati pradeda
  // sumos nuskaitymą (vairuotojui nieko spausti nereikia). Mygtukas lieka pakartotiniam bandymui.
  const automatinis = useRef(state?.automatinis === true);
  useEffect(() => {
    if (!automatinis.current || !s || s.Ar_aktyvi || s.Ar_apmoketa !== false || s.Mokejimo_budas !== KORTELE) return;
    automatinis.current = false;
    apmoketi();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s]);

  const trukme = s?.Pabaiga ? new Date(s.Pabaiga).getTime() - new Date(s.Pradzia).getTime() : null;
  const apmoketa = s?.Ar_apmoketa === true;

  return (
    <main className="container narrow">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Atsiskaitymo langas</h1>
          <p className="window-desc">Parkavimas užbaigtas. Apmokėkite apskaičiuotą sumą.</p>
        </div>
        <BackLink to="/Klientu_dalis/Vair_pagr" />
      </div>

      {!id && !s && (
        <div className="alert alert-info"><span className="icon">ℹ</span>
          <span>Nenurodytas parkavimas. Užbaikite parkavimą <Link to="/Aktyvus_parkavimas/Laikm">laikmačio lange</Link>.</span>
        </div>
      )}
      <Klaida>{klaida}</Klaida>

      <section className="card">
        <h2>Parkavimo suvestinė</h2>
        <dl className="kv">
          <dt>Zona</dt><dd>{s?.Zonos_pavadinimas || '—'}</dd>
          <dt>Automobilis</dt><dd>{s ? <span className="plate">{s.Valstybinis_numeris}</span> : '—'}</dd>
          <dt>Pradžia</dt><dd>{s ? laikas(s.Pradzia) : '—'}</dd>
          <dt>Pabaiga</dt><dd>{s?.Pabaiga ? laikas(s.Pabaiga) : '—'}</dd>
          <dt>Trukmė</dt><dd>{trukme != null ? hms(trukme) : '—'}</dd>
          <dt>Tarifas</dt><dd>{s ? money(s.Tarifas_val) + ' / val.' : '—'}</dd>
        </dl>
        <p style={{ marginTop: 14 }}>Mokėtina suma: <span className="big-number">{s?.Mokejimo_suma != null ? money(s.Mokejimo_suma) : '—'}</span></p>
      </section>

      {s?.Ar_aktyvi && (
        <div className="alert alert-warning"><span className="icon">⚠</span>
          <span>Parkavimas dar neužbaigtas. <Link to={'/Aktyvus_parkavimas/Laikm?id=' + s.id_Parkavimo_sesija}>Atidaryti laikmatį</Link></span>
        </div>
      )}

      {laukiama && <div className="alert alert-info"><span className="icon">⏱</span><span>Laukiama PaySera mokėjimo patvirtinimo…</span></div>}

      {s && !s.Ar_aktyvi && !apmoketa && !laukiama && (
        <section className="card">
          <h2>Mokėjimo būdas</h2>
          <div className="stack">
            <label className="choice"><input type="radio" name="method" checked={s.Mokejimo_budas === KORTELE} disabled readOnly /> Susieta mokėjimo kortelė – suma nuskaitoma automatiškai per banką</label>
            <label className="choice"><input type="radio" name="method" checked={s.Mokejimo_budas !== KORTELE} disabled readOnly /> Kortelė nesusieta – vienkartinis mokėjimas per PaySera</label>
          </div>
          <p className="hint" style={{ marginTop: 10 }}>
            Mokėjimo būdas nustatomas pagal tai, ar su paskyra susieta mokėjimo kortelė (<Link to="/Klientu_dalis/Pask_perz">paskyros peržiūra</Link>).
            Mokėjimai vykdomi bandomuoju režimu – pinigai nenuskaitomi.
          </p>
          <div className="form-actions">
            <button type="button" className="btn btn-primary" onClick={apmoketi} disabled={siunciama}>
              {siunciama && s.Mokejimo_budas === KORTELE ? 'Nuskaitoma nuo kortelės…'
                : s.Mokejimo_budas === KORTELE ? 'Nuskaityti nuo kortelės dar kartą' : 'Apmokėti'}
            </button>
          </div>
        </section>
      )}

      {apmoketa && (
        <div className="alert alert-success"><span className="icon">✓</span>
          <span>
            {rezultatas === 'ok' ? 'Sumokėta sėkmingai. ' + (state.tekstas || '')
              : s.Mokejimo_suma === 0 ? 'Parkuota tik nemokamu zonos laiku – mokėti nereikia.'
              : 'Šis parkavimas jau apmokėtas.'}{' '}
            <Link to="/Klientu_dalis/Vair_pagr" title="Vairuotojo pagrindinis langas">Grįžti į pagrindinį langą</Link>
          </span>
        </div>
      )}
      {rezultatas === 'fail' && !apmoketa && (
        <div className="alert alert-error"><span className="icon">✕</span>
          <span>{state.tekstas || 'Mokėjimas nesėkmingas. ' + SKOLA}</span>
        </div>
      )}
    </main>
  );
}
