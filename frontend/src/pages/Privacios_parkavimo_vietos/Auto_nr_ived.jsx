import { BackLink } from '../../components/Navigacija.jsx';
import Realizuos from '../../components/Realizuos.jsx';

// Automobilio numerių įvedimo forma – statinis vaizdas.
// Automobilių įtraukimo į privačią aikštelę užklausų siuntimą realizuos Dominykas.
export default function Auto_nr_ived() {
  return (
    <main className="container narrow">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Automobilio numerių įvedimo forma</h1>
          <p className="window-desc">Įveskite automobilių, kuriuos norite įtraukti į aikštelę, numerius.</p>
        </div>
        <BackLink to="/Privacios_parkavimo_vietos/Aiks_sav_pagr" />
      </div>

      <Realizuos kas="Dominykas" />

      <form className="card" noValidate onSubmit={(e) => e.preventDefault()}>
        <div className="field">
          <label htmlFor="numbers">Valstybiniai numeriai (po vieną eilutėje)</label>
          <textarea id="numbers"></textarea>
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label htmlFor="valid">Leidimas galioja iki</label>
          <input id="valid" type="date" />
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" type="submit">Siųsti užklausą</button>
          <BackLink to="/Privacios_parkavimo_vietos/Aiks_sav_pagr" className="btn btn-secondary">Atšaukti</BackLink>
        </div>
      </form>
    </main>
  );
}
