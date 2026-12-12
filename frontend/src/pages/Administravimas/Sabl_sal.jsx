import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import DialogPage from '../../components/DialogPage.jsx';
import { useGrizti } from '../../components/Navigacija.jsx';

const ATGAL = '/Administravimas/Sabl_perz';

// Šablono šalinimo patvirtinimo langas (2.2.26)
export default function Sabl_sal() {
  const [params] = useSearchParams();
  const grizti = useGrizti();
  const id = Number(params.get('id'));
  const [s, setS] = useState(null);
  const [klaida, setKlaida] = useState('');
  const [atlikta, setAtlikta] = useState(false);

  useEffect(() => {
    api('/sablonai/' + id).then(setS).catch((e) => setKlaida(e.message));
  }, [id]);

  async function salinti(e) {
    e.preventDefault();
    setKlaida('');
    try {
      await api('/sablonai/' + id, { method: 'DELETE' });
      setAtlikta(true);
    } catch (err) {
      setKlaida(err.message);
    }
  }

  const uzdaryti = (e) => { e.preventDefault(); grizti(ATGAL); };

  return (
    <DialogPage fonas={ATGAL}>
      <form className="dialog danger" role="dialog" aria-modal="true" aria-labelledby="dlg-title" noValidate onSubmit={salinti}>
        <div className="window-header">
          <div>
            <div className="window-kind">Dialogas</div>
            <h1 id="dlg-title">Šablono šalinimo patvirtinimo langas</h1>
          </div>
        </div>
        <div className="dialog-body">
          {atlikta && <div className="alert alert-success"><span className="icon">✓</span><span>Šablonas sėkmingai pašalintas.</span></div>}
          {klaida && <div className="alert alert-error"><span className="icon">✕</span><span>{klaida}</span></div>}
          {!atlikta && s && <p>Ar tikrai norite pašalinti šabloną <strong>„{s.Pavadinimas}“</strong>?</p>}
        </div>
        <div className="dialog-actions">
          {atlikta ? (
            <a className="btn btn-secondary" href={ATGAL} onClick={uzdaryti}>Uždaryti</a>
          ) : (
            <>
              <a className="btn btn-secondary" href={ATGAL} onClick={uzdaryti}>Atšaukti</a>
              <button className="btn btn-danger" type="submit" disabled={!s}>Šalinti šabloną</button>
            </>
          )}
        </div>
      </form>
    </DialogPage>
  );
}
