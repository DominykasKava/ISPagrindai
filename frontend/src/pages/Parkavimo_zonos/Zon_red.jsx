import { Link, useSearchParams } from 'react-router-dom';
import { BackLink } from '../../components/Navigacija.jsx';
import Realizuos from '../../components/Realizuos.jsx';

// Zonos duomenų redagavimo langas – statinis vaizdas. Zonų redagavimą su koordinačių taškais realizuos Julius.
export default function Zon_red() {
  const [params] = useSearchParams();
  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Zonos duomenų redagavimo langas</h1>
          <p className="window-desc"></p>
        </div>
        <BackLink to="/Parkavimo_zonos/Zon_vald" />
      </div>

      <Realizuos kas="Julius" />

      <div className="layout-side">
        <section className="card">
          <h2>Zonos ribos</h2>
          <p className="hint">Galite pridėti naujų ribos taškų spausdami žemėlapyje. Ribos taškų: <strong>0</strong></p>
          <svg className="map muted" viewBox="0 0 800 480" role="img" aria-label="Zonos ribų redagavimas žemėlapyje"></svg>
          <div className="form-actions">
            <button type="button" className="btn btn-secondary btn-sm">Atšaukti paskutinį tašką</button>
          </div>
        </section>

        <section className="card">
          <h2>Zonos duomenys</h2>
          <div className="stack">
            <div className="field"><label htmlFor="z-name">Zonos pavadinimas</label><input id="z-name" type="text" /></div>
            <div className="field"><label htmlFor="z-addr">Adresas</label><input id="z-addr" type="text" /></div>
            <div className="field"><label htmlFor="z-tarif">Tarifas (€/val.)</label><input id="z-tarif" type="number" step="0.05" /></div>
            <div className="field"><label htmlFor="z-int">Skaičiuojamas intervalas (min.)</label><input id="z-int" type="number" /></div>
            <div className="field"><label htmlFor="z-pay">Mokėjimo gavėjas</label><input id="z-pay" type="text" /></div>
            <label className="choice"><input type="checkbox" /> Zona aktyvi</label>
          </div>
        </section>
      </div>

      <section className="card">
        <h2>Apmokestinimo laikas</h2>
        <table className="table">
          <thead><tr><th>Diena</th><th>Pradžios laikas</th><th>Pabaigos laikas</th></tr></thead>
          <tbody></tbody>
        </table>
      </section>

      <div className="form-actions">
        <Link className="btn btn-primary" to={'/Parkavimo_zonos/Zon_red_patv?id=' + (params.get('id') || '')} title="Zonos redagavimo patvirtinimo langas">Išsaugoti pakeitimus</Link>
        <BackLink to="/Parkavimo_zonos/Zon_vald" className="btn btn-secondary">Atšaukti</BackLink>
      </div>
    </main>
  );
}
