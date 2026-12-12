import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import DialogPage from '../../components/DialogPage.jsx';
import { useGrizti } from '../../components/Navigacija.jsx';

const ATGAL = '/Privacios_parkavimo_vietos/Aiks_sav_pagr';

// Aikštelės šalinimo patvirtinimo langas (2.2.15)
export default function Aiks_sal() {
  const [params] = useSearchParams();
  const grizti = useGrizti();
  const id = Number(params.get('id'));
  const [a, setA] = useState(null);
  const [klaida, setKlaida] = useState('');
  const [atlikta, setAtlikta] = useState(false);

  useEffect(() => {
    api('/aiksteles/' + id).then((d) => {
      setA(d.Aikstele);
      // Pirmiausia tikrinama, ar aikštelėje nėra automobilių
      if ((d.Aikstele.Laisvu_vietu_skaicius ?? d.Aikstele.Vietu_skaicius) < d.Aikstele.Vietu_skaicius)
        setKlaida('Aikštelėje yra automobilių – šalinti neleidžiama.');
    }).catch((e) => setKlaida(e.message));
  }, [id]);

  async function salinti(e) {
    e.preventDefault();
    try {
      await api('/aiksteles/' + id, { method: 'DELETE' });
      setKlaida('');
      setAtlikta(true);
    } catch (err) {
      setKlaida(err.message);
    }
  }

  const uzdaryti = (e) => { e.preventDefault(); grizti(ATGAL); };
  const galima = a && !klaida;

  return (
    <DialogPage fonas={ATGAL}>
      <form className="dialog danger" role="dialog" aria-modal="true" aria-labelledby="dlg-title" noValidate onSubmit={salinti}>
        <div className="window-header">
          <div>
            <div className="window-kind">Dialogas</div>
            <h1 id="dlg-title">Aikštelės šalinimo patvirtinimo langas</h1>
          </div>
        </div>
        <div className="dialog-body">
          {atlikta && <div className="alert alert-success"><span className="icon">✓</span><span>Aikštelė pašalinta.</span></div>}
          {klaida && <div className="alert alert-error"><span className="icon">✕</span><span>{klaida}</span></div>}
          {!atlikta && a && <p>Ar tikrai norite pašalinti aikštelę <strong>„{a.Pavadinimas}“</strong>? Veiksmo atšaukti nebus galima.</p>}
        </div>
        <div className="dialog-actions">
          {atlikta || !galima ? (
            <a className="btn btn-secondary" href={ATGAL} onClick={uzdaryti}>{atlikta ? 'Uždaryti' : 'Atšaukti'}</a>
          ) : (
            <>
              <a className="btn btn-secondary" href={ATGAL} onClick={uzdaryti}>Atšaukti</a>
              <button className="btn btn-danger" type="submit">Patvirtinti šalinimą</button>
            </>
          )}
        </div>
      </form>
    </DialogPage>
  );
}
