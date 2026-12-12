import { BackLink } from '../../components/Navigacija.jsx';
import Realizuos from '../../components/Realizuos.jsx';

// Įvažiavimo tikrinimo langas – statinis vaizdas.
// Automobilio numerio atpažinimą iš nuotraukos realizuos Domas.
export default function Ivaz_tikr() {
  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Įvažiavimo tikrinimo langas</h1>
          <p className="window-desc">Įkelkite automobilio nuotrauką – sistema atpažins valstybinį numerį ir patikrins leidimą įvažiuoti.</p>
        </div>
        <BackLink to="/Klientu_dalis/Vair_pagr" />
      </div>

      <Realizuos kas="Domas" />

      <div className="grid-2">
        <section className="card">
          <h2>1. Nuotraukos įkėlimas</h2>
          <div className="field" style={{ marginBottom: 12 }}>
            <label htmlFor="lot">Privati aikštelė</label>
            <select id="lot">
              <option>Verslo centras „Nemunas“ – K. Donelaičio g. 62</option>
              <option>Gyvenamojo namo kiemas – Savanorių pr. 145</option>
            </select>
          </div>
          <div className="dropzone">
            <label className="btn btn-primary" htmlFor="photo">Įkelti nuotrauką</label>
            <input id="photo" type="file" accept="image/*" hidden />
            <span className="hint">Leidžiami formatai: JPG, PNG</span>
          </div>
          <div className="alert alert-error" hidden style={{ marginTop: 12 }}><span className="icon">✕</span><span>Netinkamas nuotraukos formatas. Įkelkite JPG arba PNG failą.</span></div>
        </section>

        <section className="card" hidden>
          <h2>2. Atpažintas valstybinis numeris</h2>
          <div className="field">
            <label htmlFor="plate">Valstybinis numeris (galima pataisyti rankiniu būdu)</label>
            <input id="plate" type="text" />
          </div>
          <div className="form-actions"><button type="button" className="btn btn-primary">Patvirtinti numerį</button></div>
          <div className="result result-ok" hidden><span className="result-icon">✓</span><span>Įvažiuoti leidžiama</span></div>
          <div className="result result-no" hidden><span className="result-icon">✕</span><span>Įvažiuoti draudžiama</span></div>
        </section>
      </div>
    </main>
  );
}
