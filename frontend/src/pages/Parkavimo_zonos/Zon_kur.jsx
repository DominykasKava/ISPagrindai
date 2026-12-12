import { Link } from 'react-router-dom';
import { BackLink } from '../../components/Navigacija.jsx';
import Realizuos from '../../components/Realizuos.jsx';

// Zonos duomenų įvedimo langas – statinis vaizdas. Zonų pridėjimą su koordinačių taškais realizuos Julius.
export default function Zon_kur() {
  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Zonos duomenų įvedimo langas</h1>
          <p className="window-desc">Pažymėkite naujos zonos ribas žemėlapyje ir įveskite zonos duomenis.</p>
        </div>
        <BackLink to="/Parkavimo_zonos/Zon_vald" />
      </div>

      <Realizuos kas="Julius" />

      <div className="layout-side">
        <section className="card">
          <h2>Zonos ribos</h2>
          <p className="hint">Spauskite žemėlapyje, kad pažymėtumėte ribos taškus (reikia bent 3). Pažymėta taškų: <strong>0</strong></p>
          <svg className="map muted" viewBox="0 0 800 480" role="img" aria-label="Zonos ribų žymėjimas žemėlapyje"></svg>
          <div className="form-actions">
            <button type="button" className="btn btn-secondary btn-sm">Atšaukti paskutinį tašką</button>
            <button type="button" className="btn btn-secondary btn-sm">Išvalyti taškus</button>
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
            <label className="choice"><input type="checkbox" defaultChecked /> Zona aktyvi</label>
          </div>
        </section>
      </div>

      <section className="card">
        <h2>Apmokestinimo laikas</h2>
        <table className="table">
          <thead><tr><th>Diena</th><th>Pradžios laikas</th><th>Pabaigos laikas</th></tr></thead>
          <tbody>
            <tr>
              <td><select aria-label="Diena"><option>Pirmadienis–Penktadienis</option><option>Šeštadienis</option><option>Sekmadienis</option></select></td>
              <td><input type="time" defaultValue="08:00" aria-label="Pradžios laikas" /></td>
              <td><input type="time" defaultValue="18:00" aria-label="Pabaigos laikas" /></td>
            </tr>
          </tbody>
        </table>
      </section>

      <div className="form-actions">
        <Link className="btn btn-primary" to="/Parkavimo_zonos/Zon_prid_patv" title="Zonos pridėjimo patvirtinimo langas">Išsaugoti zoną</Link>
        <BackLink to="/Parkavimo_zonos/Zon_vald" className="btn btn-secondary">Atšaukti</BackLink>
      </div>
    </main>
  );
}
