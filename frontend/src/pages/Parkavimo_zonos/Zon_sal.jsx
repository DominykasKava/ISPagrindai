import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import DialogPage from '../../components/DialogPage.jsx';
import { useGrizti } from '../../components/Navigacija.jsx';

const ATGAL = '/Parkavimo_zonos/Zon_vald';

// Zonos šalinimo patvirtinimo langas (2.2.21)
export default function Zon_sal() {
  const [params] = useSearchParams();
  const grizti = useGrizti();
  const id = Number(params.get('id'));
  const [zona, setZona] = useState(null);
  const [klaida, setKlaida] = useState('');
  const [atlikta, setAtlikta] = useState(false);

  useEffect(() => {
    api('/zonos/' + id).then((d) => setZona(d.Zona)).catch((e) => setKlaida(e.message));
  }, [id]);

  // Patvirtinus tikrinama, ar zonoje nėra aktyvių parkavimų (backend'e)
  async function salinti(e) {
    e.preventDefault();
    setKlaida('');
    try {
      await api('/zonos/' + id, { method: 'DELETE' });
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
            <h1 id="dlg-title">Zonos šalinimo patvirtinimo langas</h1>
          </div>
        </div>
        <div className="dialog-body">
          {atlikta && <div className="alert alert-success"><span className="icon">✓</span><span>Zona sėkmingai pašalinta.</span></div>}
          {klaida && <div className="alert alert-error"><span className="icon">✕</span><span>{klaida}</span></div>}
          {!atlikta && <p>Ar tikrai norite pašalinti zoną <strong>„{zona?.Zonos_pavadinimas}“</strong>?</p>}
        </div>
        <div className="dialog-actions">
          {atlikta ? (
            <a className="btn btn-secondary" href={ATGAL} onClick={uzdaryti}>Uždaryti</a>
          ) : (
            <>
              <a className="btn btn-secondary" href={ATGAL} onClick={uzdaryti}>Atšaukti</a>
              <button className="btn btn-danger" type="submit" disabled={!zona}>Šalinti zoną</button>
            </>
          )}
        </div>
      </form>
    </DialogPage>
  );
}
