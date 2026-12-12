import { BackLink } from '../../components/Navigacija.jsx';
import Realizuos from '../../components/Realizuos.jsx';

// Šablono dizaino langas – statinis vaizdas. Pranešimų šablonų dizainą realizuos Gustas.
export default function Sabl_diz() {
  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Šablono dizaino langas</h1>
          <p className="window-desc">Pasirinkite šablono stilių ir peržiūrėkite rezultatą.</p>
        </div>
        <BackLink to="/Administravimas/Sabl_kur" />
      </div>

      <Realizuos kas="Gustas" />

      <div className="grid-2">
        <section className="card">
          <h2>Stilius</h2>
          <div className="stack">
            <label className="choice"><input type="radio" name="style" defaultChecked /> Mėlynas (informacinis)</label>
            <label className="choice"><input type="radio" name="style" /> Žalias (sėkmė, patvirtinimas)</label>
            <label className="choice"><input type="radio" name="style" /> Gintarinis (priminimas, įspėjimas)</label>
            <label className="choice"><input type="radio" name="style" /> Paprastas (be spalvų)</label>
          </div>
        </section>
        <section className="card">
          <h2>Šablono peržiūra</h2>
          <div className="tpl-preview tpl-blue">
            <div className="tpl-head"></div>
            <div className="tpl-body"></div>
            <div className="tpl-foot">Parktronikai · Parkavimo vietų informacinė sistema</div>
          </div>
        </section>
      </div>

      <div className="form-actions">
        <button className="btn btn-primary" type="button">Patvirtinti šabloną</button>
      </div>
    </main>
  );
}
