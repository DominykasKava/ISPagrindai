import Realizuos from '../../components/Realizuos.jsx';

// PaySera sąsaja (išorinė sistema) – statinis vaizdas. Realizuos Kasparas.
export default function PaySera_sas() {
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

        <Realizuos kas="Kasparas" />

        <section className="card">
          <h2>Mokėjimas</h2>
          <dl className="kv">
            <dt>Gavėjas</dt><dd>Parkavimo vietų informacinė sistema</dd>
            <dt>Paskirtis</dt><dd>Parkavimas</dd>
            <dt>Suma</dt><dd>—</dd>
          </dl>
          <h2 style={{ marginTop: 16 }}>Mokėjimo būdas</h2>
          <div className="stack">
            <label className="choice"><input type="radio" name="m" defaultChecked /> Elektroninė bankininkystė</label>
            <label className="choice"><input type="radio" name="m" /> Mokėjimo kortelė</label>
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-primary">Mokėti</button>
            <button type="button" className="btn btn-secondary">Atšaukti mokėjimą</button>
          </div>
        </section>
      </main>
    </>
  );
}
