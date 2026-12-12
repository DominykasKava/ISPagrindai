import { useNavigate } from 'react-router-dom';
import { BackLink } from '../../components/Navigacija.jsx';
import Realizuos from '../../components/Realizuos.jsx';

// Pranešimo siuntimo langas – statinis vaizdas. Pranešimų siuntimą realizuos Gustas.
export default function Pran_siunt() {
  const navigate = useNavigate();
  return (
    <main className="container narrow">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Pranešimo siuntimo langas</h1>
          <p className="window-desc">Pasirinkite pranešimo šabloną ir gavėjus.</p>
        </div>
        <BackLink to="/Administravimas/Admin_pagr" />
      </div>

      <Realizuos kas="Gustas" />

      {/* Peržiūrėti -> Pranešimų peržiūros langas */}
      <form className="card" noValidate onSubmit={(e) => { e.preventDefault(); navigate('/Administravimas/Pran_perz'); }}>
        <div className="stack">
          <div className="field">
            <label htmlFor="tpl">Pranešimo šablonas</label>
            <select id="tpl"><option>Be šablono</option></select>
          </div>
          <div className="field">
            <label>Gavėjai</label>
            <label className="choice"><input type="radio" name="to" defaultChecked /> Visi vairuotojai</label>
            <label className="choice"><input type="radio" name="to" /> Aikštelių savininkai</label>
            <label className="choice"><input type="radio" name="to" /> Pasirinkti naudotojai</label>
          </div>
          <div className="field"><label htmlFor="subject">Tema</label><input id="subject" type="text" /></div>
          <div className="field"><label htmlFor="body">Tekstas</label><textarea id="body"></textarea></div>
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" title="Pranešimų peržiūros langas">Peržiūrėti pranešimą</button>
          <BackLink to="/Administravimas/Admin_pagr" className="btn btn-secondary">Atšaukti</BackLink>
        </div>
      </form>
    </main>
  );
}
