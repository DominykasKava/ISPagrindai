import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { money } from '../../utils.js';
import { Klaida } from '../../components/Forma.jsx';

// PaySera sąsaja (išorinės sistemos imitacija, 2.2.11): sistema inicijuoja mokėjimą,
// PaySera praneša mokėjimo statusą, rezultatas grąžinamas į atsiskaitymo langą.
// Naudojama tik kai tikra PaySera (bandomasis režimas) nesukonfigūruota.
export default function PaySera_sas() {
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
        if (m.Isorine === 'paysera_imitacija') setD(m);
        else if (m.Isorine === 'paysera') setKlaida('Naudojama tikra PaySera sistema (bandomasis režimas) – mokėkite per atsiskaitymo langą.');
        else setKlaida('Šiam parkavimui taikomas automatinis nuskaitymas iš susietos kortelės.');
      })
      .catch((e) => setKlaida(e.message));
  }, [id]);

  // Mokėjimo statusas perduodamas sistemai
  async function pranesti(apmoketa) {
    setKlaida('');
    setSiunciama(true);
    try {
      await api(`/mokejimai/${id}/paysera`, { method: 'POST', body: { Ar_apmoketa: apmoketa } });
      setRez({ rezultatas: 'ok', tekstas: 'Apmokėta per PaySera.' });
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
        <div className="brand">Mokėjimų sistema <small>išorinė sistema</small></div>
      </header>
      <div className="external-banner">
        Išorinės sistemos imitacija. Į šį langą nuorodų nėra – navigavimo plane „PaySera sąsaja“ sąmoningai neprijungta (dėstytojų nurodymu).
      </div>

      <main className="container narrow">
        <div className="window-header external">
          <div>
            <div className="window-kind">Išorinės sistemos imitacija</div>
            <h1>PaySera sąsaja</h1>
            <p className="window-desc">Vienkartinis mokėjimas per trečiosios šalies mokėjimo sistemą.</p>
          </div>
        </div>

        <Klaida>{klaida}</Klaida>

        <section className="card">
          <h2>Mokėjimas</h2>
          <dl className="kv">
            <dt>Gavėjas</dt><dd>Parkavimo vietų informacinė sistema</dd>
            <dt>Paskirtis</dt><dd>{d ? `Parkavimas, ${d.Zonos_pavadinimas} (${d.Valstybinis_numeris})` : '—'}</dd>
            <dt>Suma</dt><dd>{d ? money(d.Mokejimo_suma) : '—'}</dd>
          </dl>
          <h2 style={{ marginTop: 16 }}>Mokėjimo būdas</h2>
          <div className="stack">
            <label className="choice"><input type="radio" name="m" defaultChecked /> Elektroninė bankininkystė</label>
            <label className="choice"><input type="radio" name="m" /> Mokėjimo kortelė</label>
          </div>
          <div className="form-actions">
            {d && !rez ? (
              <>
                <button type="button" className="btn btn-primary" onClick={() => pranesti(true)} disabled={siunciama}>Mokėti</button>
                <button type="button" className="btn btn-secondary" onClick={() => pranesti(false)} disabled={siunciama}>Atšaukti mokėjimą</button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" onClick={grizti}>Grįžti į parkavimo sistemą</button>
            )}
          </div>
        </section>
        {rez?.rezultatas === 'ok' && <div className="alert alert-success"><span className="icon">✓</span><span>Mokėjimas atliktas. Mokėjimo būsena perduota sistemai.</span></div>}
        {rez?.rezultatas === 'fail' && <div className="alert alert-error"><span className="icon">✕</span><span>Mokėjimas atšauktas. Mokėjimo būsena perduota sistemai.</span></div>}
      </main>
    </>
  );
}
