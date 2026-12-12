import { useSearchParams } from 'react-router-dom';
import DialogPage from '../../components/DialogPage.jsx';
import { BackLink } from '../../components/Navigacija.jsx';
import Realizuos from '../../components/Realizuos.jsx';

// Zonos redagavimo patvirtinimo langas – statinis vaizdas. Realizuos Julius.
export default function Zon_red_patv() {
  const [params] = useSearchParams();
  const atgal = '/Parkavimo_zonos/Zon_red?id=' + (params.get('id') || '');
  return (
    <DialogPage fonas={atgal}>
      <form className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title" onSubmit={(e) => e.preventDefault()}>
        <div className="window-header">
          <div>
            <div className="window-kind">Dialogas</div>
            <h1 id="dlg-title">Zonos redagavimo patvirtinimo langas</h1>
          </div>
        </div>
        <div className="dialog-body">
          <Realizuos kas="Julius" />
          <p>Ar patvirtinate zonos pakeitimus?</p>
        </div>
        <div className="dialog-actions">
          <BackLink to={atgal} className="btn btn-secondary">Atšaukti</BackLink>
          <button className="btn btn-primary" type="submit">Patvirtinti pakeitimus</button>
        </div>
      </form>
    </DialogPage>
  );
}
