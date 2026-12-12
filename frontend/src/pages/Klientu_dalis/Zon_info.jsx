import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { DIENOS, hm, money } from '../../utils.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida } from '../../components/Forma.jsx';

// Zonos informacijos langas: Pasirinkti parkavimo zoną (2.2.7) ir Aktyvuoti laikmatį (2.2.9)
export default function Zon_info() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const id = Number(params.get('id'));
  const autoId = Number(params.get('auto')) || null;
  const [duom, setDuom] = useState(null);
  const [automobiliai, setAutomobiliai] = useState([]);
  const [klaida, setKlaida] = useState('');

  useEffect(() => {
    api('/zonos/' + id).then(setDuom).catch((e) => setKlaida(e.message));
    api('/paskyra').then((p) => setAutomobiliai(p.Automobiliai)).catch(() => {});
  }, [id]);

  const z = duom?.Zona;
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

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Zonos informacijos langas</h1>
          <p className="window-desc">{z ? 'Zona: ' + z.Zonos_pavadinimas : ''}</p>
        </div>
        <BackLink to="/Klientu_dalis/Vair_pagr" />
      </div>

      <Klaida>{klaida}</Klaida>

      {z && (
        <>
          <div className="grid-2">
            <section className="card">
              <h2>Zonos duomenys</h2>
              <dl className="kv">
                <dt>Zonos pavadinimas</dt><dd>{z.Zonos_pavadinimas}</dd>
                <dt>Adresas</dt><dd>{z.Adresas || '—'}</dd>
                <dt>Tarifas</dt><dd>{money(z.Tarifas_val)} / val.</dd>
                <dt>Skaičiuojamas intervalas</dt><dd>{z.Skaiciuojama_intervalas_min ? z.Skaiciuojama_intervalas_min + ' min.' : '1 min.'}</dd>
                <dt>Mokėjimo gavėjas</dt><dd>{z.Mokejimo_gavejas || '—'}</dd>
                <dt>Būsena</dt>
                <dd>{z.Ar_aktyvi ? <span className="badge badge-ok">Aktyvi</span> : <span className="badge badge-off">Neaktyvi</span>}</dd>
              </dl>
            </section>
            <section className="card">
              <h2>Apmokestinimo laikas</h2>
              <table className="table">
                <thead><tr><th>Diena</th><th>Pradžia</th><th>Pabaiga</th></tr></thead>
                <tbody>
                  {duom.Apmokestinimo_laikai.map((l, i) => (
                    <tr key={i}><td>{DIENOS[l.Diena] || l.Dienos_pavadinimas}</td><td>{hm(l.Pradzios_laikas)}</td><td>{hm(l.Pabaigos_laikas)}</td></tr>
                  ))}
                  {duom.Apmokestinimo_laikai.length === 0 && <tr><td colSpan={3} className="muted">Apmokestinimo laikas nenurodytas.</td></tr>}
                </tbody>
              </table>
            </section>
          </div>

          <section className="card">
            <h2>Parkavimas šioje zonoje</h2>

            {/* 1 žingsnis: zonos pasirinkimas */}
            {!auto && (
              <div>
                <p className="muted">Pasirinkite zoną parkavimui. Jei paskyroje yra daugiau nei vienas automobilis, reikės pasirinkti automobilį.</p>
                <div className="form-actions">
                  <button className="btn btn-primary btn-lg" type="button" onClick={pasirinkti} disabled={!z.Ar_aktyvi}
                    title="Automobilio pasirinkimo langas">Pasirinkti zoną</button>
                </div>
              </div>
            )}

            {/* 2 žingsnis: po pasirinkimo -> Laikmačio langas */}
            {auto && z.Ar_aktyvi && (
              <div>
                <div className="alert alert-success">
                  <span className="icon">✓</span>
                  <span>Zona pasirinkta. Automobilis: <span className="plate">{auto.Valstybinis_numeris}</span> {[auto.Marke, auto.Modelis].filter(Boolean).join(' ')}</span>
                </div>
                <div className="form-actions">
                  <button className="btn btn-park btn-lg" type="button" onClick={pradeti} title="Laikmačio langas">Pradėti parkavimą</button>
                  {automobiliai.length > 1 && (
                    <Link className="btn btn-secondary" to={`/Klientu_dalis/Auto_pas?zona=${id}&auto=${autoId}`} title="Automobilio pasirinkimo langas">Keisti automobilį</Link>
                  )}
                </div>
              </div>
            )}

            {!z.Ar_aktyvi && <p className="hint">Zona neaktyvi – parkavimo pradėti negalima.</p>}
          </section>
        </>
      )}
    </main>
  );
}
