import { useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../auth.js';
import DialogPage from '../../components/DialogPage.jsx';
import { paskutinisPuslapis } from '../../components/Layout.jsx';
import { useGrizti } from '../../components/Navigacija.jsx';

// Atsijungimo patvirtinimo langas (2.2.3)
export default function Ats_patv() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const grizti = useGrizti();
  const fonas = paskutinisPuslapis(user);

  async function atsijungti() {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* sesija vis tiek baigiama */ }
    setUser(null);
    navigate('/', { replace: true });
  }

  return (
    <DialogPage fonas={fonas}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title">
        <div className="window-header">
          <div>
            <div className="window-kind">Dialogas</div>
            <h1 id="dlg-title">Atsijungimo patvirtinimo langas</h1>
          </div>
        </div>
        <div className="dialog-body">
          <p>Ar tikrai norite atsijungti nuo sistemos?</p>
        </div>
        <div className="dialog-actions">
          <a className="btn btn-secondary" href={fonas} onClick={(e) => { e.preventDefault(); grizti(fonas); }}>Atšaukti</a>
          <button className="btn btn-primary" type="button" title="Prisijungimo langas" onClick={atsijungti}>Atsijungti</button>
        </div>
      </div>
    </DialogPage>
  );
}
