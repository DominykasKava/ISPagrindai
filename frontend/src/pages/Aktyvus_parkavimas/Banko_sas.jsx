import Realizuos from '../../components/Realizuos.jsx';

// Banko sąsaja (išorinė sistema) – statinis vaizdas. Realizuos Kasparas.
export default function Banko_sas() {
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

        <Realizuos kas="Kasparas" />

        <section className="card">
          <h2>Nuskaitymo užklausa</h2>
          <dl className="kv">
            <dt>Gavėjas</dt><dd>Parkavimo vietų informacinė sistema</dd>
            <dt>Suma</dt><dd>—</dd>
            <dt>Kortelė</dt><dd>—</dd>
            <dt>Mokėjimo tokenas</dt><dd>—</dd>
          </dl>
          <div className="form-actions">
            <button type="button" className="btn btn-primary">Pervesti pinigus</button>
            <button type="button" className="btn btn-secondary">Trūksta lėšų</button>
          </div>
        </section>
      </main>
    </>
  );
}
