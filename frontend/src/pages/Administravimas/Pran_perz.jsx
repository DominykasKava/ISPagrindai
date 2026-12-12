import { BackLink } from '../../components/Navigacija.jsx';
import Realizuos from '../../components/Realizuos.jsx';

// Pranešimų peržiūros langas – statinis vaizdas. Pranešimų siuntimą realizuos Gustas.
export default function Pran_perz() {
  return (
    <main className="container narrow">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Pranešimų peržiūros langas</h1>
          <p className="window-desc">Peržiūrėkite pranešimą ir patvirtinkite siuntimą.</p>
        </div>
        <BackLink to="/Administravimas/Pran_siunt" />
      </div>

      <Realizuos kas="Gustas" />

      <section className="card">
        <dl className="kv" style={{ marginBottom: 14 }}>
          <dt>Šablonas</dt><dd>—</dd>
          <dt>Gavėjai</dt><dd>—</dd>
        </dl>
        <div className="tpl-preview tpl-blue">
          <div className="tpl-head"></div>
          <div className="tpl-body"></div>
          <div className="tpl-foot">Parktronikai · Parkavimo vietų informacinė sistema</div>
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" type="button">Patvirtinti siuntimą</button>
          <BackLink to="/Administravimas/Pran_siunt" className="btn btn-secondary">Atšaukti</BackLink>
        </div>
      </section>
    </main>
  );
}
