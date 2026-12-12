import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../auth.js';
import DialogPage from '../../components/DialogPage.jsx';
import { useGrizti } from '../../components/Navigacija.jsx';
import { FieldError, fc } from '../../components/Forma.jsx';

// Paskyros šalinimo patvirtinimo langas (2.2.6)
export default function Pask_sal() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const grizti = useGrizti();
  const [slaptazodis, setSlaptazodis] = useState('');
  const [klaida, setKlaida] = useState('');
  const [errors, setErrors] = useState({});
  const [atlikta, setAtlikta] = useState(false);

  async function salinti(e) {
    e.preventDefault();
    setKlaida(''); setErrors({});
    try {
      await api('/paskyra/salinti', { method: 'POST', body: { Slaptazodis: slaptazodis } });
      setAtlikta(true);
      // Paskyra pašalinta – po trumpo pranešimo grąžinama į prisijungimo langą
      setTimeout(() => { setUser(null); navigate('/', { replace: true }); }, 1200);
    } catch (err) {
      if (err.errors.Slaptazodis) setErrors(err.errors);
      else setKlaida(err.message);
    }
  }

  return (
    <DialogPage fonas="/Klientu_dalis/Pask_perz">
      <form className="dialog danger" role="dialog" aria-modal="true" aria-labelledby="dlg-title" noValidate onSubmit={salinti}>
        <div className="window-header">
          <div>
            <div className="window-kind">Dialogas</div>
            <h1 id="dlg-title">Paskyros šalinimo patvirtinimo langas</h1>
          </div>
        </div>
        <div className="dialog-body">
          {atlikta && <div className="alert alert-success"><span className="icon">✓</span><span>Paskyra pašalinta. Nukreipiama į Prisijungimo langą…</span></div>}
          {klaida && <div className="alert alert-error"><span className="icon">✕</span><span>{klaida}</span></div>}
          {!atlikta && (
            <div>
              <p>Paskyra ir visi su ja susiję duomenys bus pašalinti negrįžtamai. Patvirtinkite įvesdami slaptažodį.</p>
              <div className={fc(errors, 'Slaptazodis')}>
                <label htmlFor="del-pass">Slaptažodis</label>
                <input id="del-pass" type="password" value={slaptazodis} onChange={(e) => setSlaptazodis(e.target.value)} />
                <FieldError errors={errors} name="Slaptazodis" />
              </div>
            </div>
          )}
        </div>
        {!atlikta && (
          <div className="dialog-actions">
            <a className="btn btn-secondary" href="/Klientu_dalis/Pask_perz" onClick={(e) => { e.preventDefault(); grizti('/Klientu_dalis/Pask_perz'); }}>Atšaukti</a>
            <button className="btn btn-danger" type="submit">Patvirtinti šalinimą</button>
          </div>
        )}
      </form>
    </DialogPage>
  );
}
