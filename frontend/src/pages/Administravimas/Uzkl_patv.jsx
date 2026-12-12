import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { BUSENOS } from '../../utils.js';
import DialogPage from '../../components/DialogPage.jsx';
import { useGrizti } from '../../components/Navigacija.jsx';
import Realizuos from '../../components/Realizuos.jsx';

const ATGAL = '/Administravimas/Uzkl_perz';

// Užklausos patvirtinimo langas (2.2.28). Tvirtinamos tik aikštelių registravimo užklausos;
// automobilių užklausų tvirtinimą realizuos Dominykas (čia – tik peržiūra).
export default function Uzkl_patv() {
  const [params] = useSearchParams();
  const grizti = useGrizti();
  const tipas = params.get('tipas') === 'automobiliai' ? 'automobiliai' : 'aikstele';
  const id = Number(params.get('id'));
  const [d, setD] = useState(null);
  const [komentaras, setKomentaras] = useState('');
  const [klaida, setKlaida] = useState('');
  const [rezultatas, setRezultatas] = useState(null); // 'patvirtinta' | 'atmesta'

  useEffect(() => {
    api(`/uzklausos/${tipas}/${id}`).then(setD).catch((e) => setKlaida(e.message));
  }, [tipas, id]);

  async function spresti(patvirtinti) {
    setKlaida('');
    try {
      await api(`/uzklausos/aikstele/${id}/sprendimas`, { method: 'POST', body: { Patvirtinti: patvirtinti, Administratoriaus_komentaras: komentaras } });
      setRezultatas(patvirtinti ? 'patvirtinta' : 'atmesta');
    } catch (e) {
      setKlaida(e.message);
    }
  }

  const u = d?.Uzklausa;
  const laukia = tipas === 'aikstele' && u?.Busena === 1 && !rezultatas;
  const uzdaryti = (e) => { e.preventDefault(); grizti(ATGAL); };

  return (
    <DialogPage fonas={ATGAL}>
      <form className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title" noValidate onSubmit={(e) => { e.preventDefault(); spresti(true); }}>
        <div className="window-header">
          <div>
            <div className="window-kind">Dialogas</div>
            <h1 id="dlg-title">Užklausos patvirtinimo langas</h1>
          </div>
        </div>
        <div className="dialog-body">
          {rezultatas === 'patvirtinta' && <div className="alert alert-success"><span className="icon">✓</span><span>Užklausa patvirtinta. Aikštelės savininkui išsiųstas pranešimas.</span></div>}
          {rezultatas === 'atmesta' && <div className="alert alert-error"><span className="icon">✕</span><span>Užklausa atmesta. Aikštelės savininkui pranešta, kad užklausa nepatvirtinta.</span></div>}
          {klaida && <div className="alert alert-error"><span className="icon">✕</span><span>{klaida}</span></div>}
          {tipas === 'automobiliai' && <Realizuos kas="Dominykas" />}

          {d && !rezultatas && (
            <div>
              <dl className="kv">
                <dt>Tipas</dt><dd>{tipas === 'aikstele' ? 'Aikštelės registravimas' : 'Automobilių registravimas'}</dd>
                <dt>Naudotojas</dt><dd>{d.Naudotojas}</dd>
                <dt>Aikštelė</dt><dd>{d.Aikstele.Pavadinimas}</dd>
                <dt>Adresas</dt><dd>{d.Aikstele.Adresas}</dd>
                {tipas === 'aikstele' && <><dt>Vietų skaičius</dt><dd>{d.Aikstele.Vietu_skaicius}</dd></>}
                <dt>Pateikimo data</dt><dd>{u.Pateikimo_data || '—'}</dd>
                {tipas === 'aikstele' && (
                  <><dt>Būsena</dt><dd><span className={'badge ' + BUSENOS[u.Busena].badge}>{BUSENOS[u.Busena].label}</span></dd></>
                )}
                {tipas === 'aikstele' && u.Patvirtinimo_data && <><dt>Patvirtinimo data</dt><dd>{u.Patvirtinimo_data}</dd></>}
                {tipas === 'automobiliai' && <><dt>Galioja iki</dt><dd>{u.Galioja_iki || '—'}</dd></>}
                {u.Administratoriaus_komentaras && <><dt>Komentaras</dt><dd>{u.Administratoriaus_komentaras}</dd></>}
              </dl>

              {tipas === 'automobiliai' && (
                <>
                  <h2 style={{ marginTop: 14 }}>Automobiliai</h2>
                  <table className="table">
                    <thead><tr><th>Valstybinis numeris</th><th>Būsena</th></tr></thead>
                    <tbody>
                      {d.Automobiliai.map((a) => (
                        <tr key={a.id_Uzklausos_automobilis}>
                          <td><span className="plate">{a.Valstybinis_numeris}</span></td>
                          <td><span className={'badge ' + BUSENOS[a.Busena].badge}>{BUSENOS[a.Busena].label}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}

              {laukia && (
                <div className="field" style={{ marginTop: 12 }}>
                  <label htmlFor="comment">Administratoriaus komentaras</label>
                  <textarea id="comment" placeholder="Neprivaloma" maxLength={255} value={komentaras} onChange={(e) => setKomentaras(e.target.value)}></textarea>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="dialog-actions">
          {laukia ? (
            <>
              <a className="btn btn-secondary" href={ATGAL} onClick={uzdaryti}>Atšaukti</a>
              <button className="btn btn-danger" type="button" onClick={() => spresti(false)}>Atmesti užklausą</button>
              <button className="btn btn-primary" type="submit">Patvirtinti užklausą</button>
            </>
          ) : (
            <a className="btn btn-secondary" href={ATGAL} onClick={uzdaryti}>Uždaryti</a>
          )}
        </div>
      </form>
    </DialogPage>
  );
}
