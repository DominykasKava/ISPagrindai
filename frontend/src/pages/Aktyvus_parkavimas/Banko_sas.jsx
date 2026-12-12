import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { money } from '../../utils.js';
import { Klaida } from '../../components/Forma.jsx';

// Banko sąsaja (išorinės sistemos imitacija, 2.2.12): sistema siunčia nuskaitymo užklausą su
// mokėjimo tokenu, bankas perveda pinigus arba praneša, kad trūksta lėšų.
// Naudojama tik kai Stripe (bandomasis režimas) nesukonfigūruotas.
export default function Banko_sas() {
  const [params] = useSearchParams();
  const id = params.get('id');
  const navigate = useNavigate();
  const [d, setD] = useState(null);
  const [klaida, setKlaida] = useState('');
  const [rez, setRez] = useState(null); // { rezultatas: 'ok' | 'fail', tekstas }
  const [siunciama, setSiunciama] = useState(false);

  useEffect(() => {
    if (!id) { setKlaida('Nenurodytas mokėjimas.'); return; }
    api(`/mokejimai/${id}/inicijuoti`, { method: 'POST' })
      .then((m) => {
        if (m.Isorine === 'banko_imitacija') setD(m);
        else if (m.Isorine === 'stripe') setKlaida('Naudojamas tikras kortelės nuskaitymas per Stripe (bandomasis režimas) – mokėkite per atsiskaitymo langą.');
        else setKlaida('Su paskyra nesusieta mokėjimo kortelė – mokėkite per PaySera.');
      })
      .catch((e) => setKlaida(e.message));
  }, [id]);

  // Banko atsakymas perduodamas sistemai
  async function pranesti(apmoketa) {
    setKlaida('');
    setSiunciama(true);
    try {
      await api(`/mokejimai/${id}/bankas`, { method: 'POST', body: { Ar_apmoketa: apmoketa } });
      setRez({ rezultatas: 'ok', tekstas: 'Suma nuskaityta nuo susietos kortelės.' });
    } catch (e) {
      if (apmoketa) setKlaida(e.message);
      else setRez({ rezultatas: 'fail', tekstas: e.message });
    }
    setSiunciama(false);
  }

  const grizti = () => navigate('/Aktyvus_parkavimas/Mok?id=' + id, { state: rez || undefined });

  return (
    <>
      <header className="topbar external">
        <div className="brand">Bankas <small>išorinė sistema</small></div>
      </header>
      <div className="external-banner">
        Išorinės sistemos imitacija. Į šį langą nuorodų nėra – navigavimo plane „Banko sąsaja“ sąmoningai neprijungta (dėstytojų nurodymu).
      </div>

      <main className="container narrow">
        <div className="window-header external">
          <div>
            <div className="window-kind">Išorinės sistemos imitacija</div>
            <h1>Banko sąsaja</h1>
            <p className="window-desc">Automatinis sumos nuskaitymas iš susietos mokėjimo kortelės.</p>
          </div>
        </div>

        <Klaida>{klaida}</Klaida>

        <section className="card">
          <h2>Nuskaitymo užklausa</h2>
          <dl className="kv">
            <dt>Gavėjas</dt><dd>Parkavimo vietų informacinė sistema</dd>
            <dt>Suma</dt><dd>{d ? money(d.Mokejimo_suma) : '—'}</dd>
            <dt>Kortelė</dt><dd>{d ? 'Susieta su paskyra' : '—'}</dd>
            <dt>Mokėjimo tokenas</dt><dd>{d?.Mokejimo_tokenas || '—'}</dd>
          </dl>
          <div className="form-actions">
            {d && !rez ? (
              <>
                <button type="button" className="btn btn-primary" onClick={() => pranesti(true)} disabled={siunciama}>Pervesti pinigus</button>
                <button type="button" className="btn btn-secondary" onClick={() => pranesti(false)} disabled={siunciama}>Trūksta lėšų</button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" onClick={grizti}>Grįžti į parkavimo sistemą</button>
            )}
          </div>
        </section>
        {rez?.rezultatas === 'ok' && <div className="alert alert-success"><span className="icon">✓</span><span>Pinigai pervesti. Mokėjimo būsena grąžinta sistemai.</span></div>}
        {rez?.rezultatas === 'fail' && <div className="alert alert-error"><span className="icon">✕</span><span>Kortelėje trūksta lėšų. Mokėjimo būsena grąžinta sistemai.</span></div>}
      </main>
    </>
  );
}
