import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { BUSENOS } from '../../utils.js';
import DialogPage from '../../components/DialogPage.jsx';
import { useGrizti } from '../../components/Navigacija.jsx';

const ATGAL = '/Administravimas/Uzkl_perz';

// Užklausos patvirtinimo langas (2.2.28): aikštelių ir automobilių registravimo užklausos.
// Automobilių užklausoje galima atmesti pavienius automobilius, likusius patvirtinant.
export default function Uzkl_patv() {
  const [params] = useSearchParams();
  const grizti = useGrizti();
  const tipas = params.get('tipas') === 'automobiliai' ? 'automobiliai' : 'aikstele';
  const id = Number(params.get('id'));
  const [d, setD] = useState(null);
  const [komentaras, setKomentaras] = useState('');
  const [atmesti, setAtmesti] = useState([]); // atmetamų automobilių id
  const [klaida, setKlaida] = useState('');
  const [rezultatas, setRezultatas] = useState(null); // 'patvirtinta' | 'atmesta'

  useEffect(() => {
    api(`/uzklausos/${tipas}/${id}`).then(setD).catch((e) => setKlaida(e.message));
  }, [tipas, id]);

  const u = d?.Uzklausa;
  const laukiantys = tipas === 'automobiliai' ? (d?.Automobiliai || []).filter((a) => a.Busena === 1) : [];
  const laukia = !rezultatas && (tipas === 'aikstele' ? u?.Busena === 1 : laukiantys.length > 0);
  const uzdaryti = (e) => { e.preventDefault(); grizti(ATGAL); };

  const keistiAtmetima = (autoId) =>
      setAtmesti((s) => (s.includes(autoId) ? s.filter((x) => x !== autoId) : [...s, autoId]));

  async function spresti(patvirtinti) {
    setKlaida('');
    try {
      if (tipas === 'aikstele') {
        await api(`/uzklausos/aikstele/${id}/sprendimas`, {
          method: 'POST',
          body: { Patvirtinti: patvirtinti, Administratoriaus_komentaras: komentaras }
        });
        setRezultatas(patvirtinti ? 'patvirtinta' : 'atmesta');
      } else {
        // Jei pažymėti visi automobiliai – tai visos užklausos atmetimas
        const viskasAtmesta = !patvirtinti || atmesti.length >= laukiantys.length;
        await api(`/uzklausos/automobiliai/${id}/sprendimas`, {
          method: 'POST',
          body: {
            Patvirtinti: !viskasAtmesta,
            Administratoriaus_komentaras: komentaras,
            Atmesti_automobiliai: viskasAtmesta ? [] : atmesti
          }
        });
        setRezultatas(viskasAtmesta ? 'atmesta' : 'patvirtinta');
      }
    } catch (e) {
      setKlaida(e.message);
    }
  }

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

            {d && !rezultatas && (
                <div>
                  <dl className="kv">
                    <dt>Tipas</dt><dd>{tipas === 'aikstele' ? 'Aikštelės registravimas' : 'Automobilių registravimas'}</dd>
                    <dt>Naudotojas</dt><dd>{d.Naudotojas}</dd>
                    <dt>Aikštelė</dt><dd>{d.Aikstele.Pavadinimas}</dd>
                    <dt>Adresas</dt><dd>{d.Aikstele.Adresas}</dd>
                    {tipas === 'aikstele'
                        ? <><dt>Vietų skaičius</dt><dd>{d.Aikstele.Vietu_skaicius}</dd></>
                        : <><dt>Laisvos vietos</dt><dd>{d.Aikstele.Laisvu_vietu_skaicius ?? d.Aikstele.Vietu_skaicius} iš {d.Aikstele.Vietu_skaicius}</dd></>}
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
                          <thead>
                          <tr><th>Valstybinis numeris</th><th>Būsena</th>{laukia && <th>Atmesti</th>}</tr>
                          </thead>
                          <tbody>
                          {d.Automobiliai.map((a) => (
                              <tr key={a.id_Uzklausos_automobilis}>
                                <td><span className="plate">{a.Valstybinis_numeris}</span></td>
                                <td><span className={'badge ' + BUSENOS[a.Busena].badge}>{BUSENOS[a.Busena].label}</span></td>
                                {laukia && (
                                    <td>
                                      {a.Busena === 1 && (
                                          <input
                                              type="checkbox"
                                              aria-label={'Atmesti ' + a.Valstybinis_numeris}
                                              checked={atmesti.includes(a.id_Uzklausos_automobilis)}
                                              onChange={() => keistiAtmetima(a.id_Uzklausos_automobilis)}
                                          />
                                      )}
                                    </td>
                                )}
                              </tr>
                          ))}
                          </tbody>
                        </table>
                        {laukia && <p className="hint">Pažymėti automobiliai bus atmesti, likę – patvirtinti.</p>}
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