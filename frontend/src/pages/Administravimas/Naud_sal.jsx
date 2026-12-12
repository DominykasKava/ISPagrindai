import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import DialogPage from '../../components/DialogPage.jsx';
import { useGrizti } from '../../components/Navigacija.jsx';

const ATGAL = '/Administravimas/Naud_perz';

// Naudotojo paskyros šalinimo langas (2.2.31)
export default function Naud_sal() {
  const [params] = useSearchParams();
  const grizti = useGrizti();
  const id = Number(params.get('id'));
  const [n, setN] = useState(null);
  const [klaida, setKlaida] = useState('');
  const [atlikta, setAtlikta] = useState(false);

  useEffect(() => {
    api('/naudotojai/' + id).then(setN).catch((e) => setKlaida(e.message));
  }, [id]);

  async function salinti(e) {
    e.preventDefault();
    setKlaida('');
    try {
      await api('/naudotojai/' + id, { method: 'DELETE' });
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
            <h1 id="dlg-title">Naudotojo paskyros šalinimo langas</h1>
          </div>
        </div>
        <div className="dialog-body">
          {atlikta && <div className="alert alert-success"><span className="icon">✓</span><span>Naudotojas sėkmingai pašalintas.</span></div>}
          {klaida && <div className="alert alert-error"><span className="icon">✕</span><span>{klaida}</span></div>}
          {!atlikta && n && <p>Ar tikrai norite pašalinti naudotoją <strong>{n.Vardas} {n.Pavarde}</strong> ({n.El_pastas})? Bus pašalinti ir visi su juo susiję duomenys.</p>}
        </div>
        <div className="dialog-actions">
          {atlikta ? (
            <a className="btn btn-secondary" href={ATGAL} onClick={uzdaryti}>Uždaryti</a>
          ) : (
            <>
              <a className="btn btn-secondary" href={ATGAL} onClick={uzdaryti}>Atšaukti</a>
              <button className="btn btn-danger" type="submit" disabled={!n}>Patvirtinti šalinimą</button>
            </>
          )}
        </div>
      </form>
    </DialogPage>
  );
}
