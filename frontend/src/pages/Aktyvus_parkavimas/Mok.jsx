import { useLocation } from 'react-router-dom';
import { hms, laikas, money } from '../../utils.js';
import { BackLink } from '../../components/Navigacija.jsx';
import Realizuos from '../../components/Realizuos.jsx';

// Atsiskaitymo langas. Parkavimo suvestinė gaunama iš „Užbaigti parkavimą“ rezultato,
// o patį apmokėjimą (PaySera / automatinis nuskaitymas iš banko) realizuos Kasparas.
export default function Mok() {
  const s = useLocation().state;
  const trukme = s ? new Date(s.Pabaiga).getTime() - new Date(s.Pradzia).getTime() : null;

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

      <Realizuos kas="Kasparas" />

      <section className="card">
        <h2>Parkavimo suvestinė</h2>
        <dl className="kv">
          <dt>Zona</dt><dd>{s?.Zonos_pavadinimas || '—'}</dd>
          <dt>Automobilis</dt><dd>{s ? <span className="plate">{s.Valstybinis_numeris}</span> : '—'}</dd>
          <dt>Pradžia</dt><dd>{s ? laikas(s.Pradzia) : '—'}</dd>
          <dt>Pabaiga</dt><dd>{s ? laikas(s.Pabaiga) : '—'}</dd>
          <dt>Trukmė</dt><dd>{s ? hms(trukme) : '—'}</dd>
          <dt>Tarifas</dt><dd>{s ? money(s.Tarifas_val) + ' / val.' : '—'}</dd>
        </dl>
        <p style={{ marginTop: 14 }}>Mokėtina suma: <span className="big-number">{s ? money(s.Mokejimo_suma) : '—'}</span></p>
      </section>

      <section className="card">
        <h2>Mokėjimo būdas</h2>
        <div className="stack">
          <label className="choice"><input type="radio" name="method" defaultChecked={s?.Mokejimo_budas !== 2} /> Susieta mokėjimo kortelė – suma nuskaitoma automatiškai per banką</label>
          <label className="choice"><input type="radio" name="method" defaultChecked={s?.Mokejimo_budas === 2} /> Kortelė nesusieta – vienkartinis mokėjimas per PaySera</label>
        </div>
        <p className="hint" style={{ marginTop: 10 }}>Mokėjimą vykdo išorinės sistemos (Banko sąsaja / PaySera sąsaja).</p>
        <div className="form-actions"><button type="button" className="btn btn-primary">Apmokėti</button></div>
      </section>
    </main>
  );
}
