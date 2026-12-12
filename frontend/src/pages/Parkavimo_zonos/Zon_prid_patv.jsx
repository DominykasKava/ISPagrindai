import DialogPage from '../../components/DialogPage.jsx';
import { BackLink } from '../../components/Navigacija.jsx';
import Realizuos from '../../components/Realizuos.jsx';

// Zonos pridėjimo patvirtinimo langas – statinis vaizdas. Realizuos Julius.
export default function Zon_prid_patv() {
  return (
    <DialogPage fonas="/Parkavimo_zonos/Zon_kur">
      <form className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title" onSubmit={(e) => e.preventDefault()}>
        <div className="window-header">
          <div>
            <div className="window-kind">Dialogas</div>
            <h1 id="dlg-title">Zonos pridėjimo patvirtinimo langas</h1>
          </div>
        </div>
        <div className="dialog-body">
          <Realizuos kas="Julius" />
          <p>Ar patvirtinate naujos zonos sukūrimą?</p>
          <dl className="kv">
            <dt>Zona</dt><dd>—</dd>
            <dt>Tarifas</dt><dd>—</dd>
            <dt>Apmokestinimo laikas</dt><dd>—</dd>
          </dl>
        </div>
        <div className="dialog-actions">
          <BackLink to="/Parkavimo_zonos/Zon_kur" className="btn btn-secondary">Atšaukti</BackLink>
          <button className="btn btn-primary" type="submit">Patvirtinti</button>
        </div>
      </form>
    </DialogPage>
  );
}
