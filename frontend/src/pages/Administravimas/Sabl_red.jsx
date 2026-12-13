import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { FieldError, Klaida, Sekme, fc, useForma } from '../../components/Forma.jsx';
import { TIPAI } from './Sabl_kur.jsx';

// Šablono redagavimo langas (2.2.25)
export default function Sabl_red() {
  const [params] = useSearchParams();
  const id = Number(params.get('id'));
  const [f, keisti, setF] = useForma(null);
  const [pavadinimas, setPavadinimas] = useState('');
  const [spalva, setSpalva] = useState(null);
  const [klaida, setKlaida] = useState('');
  const [errors, setErrors] = useState({});
  const [sekme, setSekme] = useState('');

  useEffect(() => {
    api('/sablonai/' + id).then((s) => {
      setPavadinimas(s.Pavadinimas);
      setSpalva(s.Fono_spalva);
      setF({ Pavadinimas: s.Pavadinimas, Tipas: s.Tipas || '', Aprasymas: s.Aprasymas || '' });
    }).catch((e) => setKlaida(e.message));
  }, [id, setF]);

  async function issaugoti(e) {
    e.preventDefault();
    setKlaida(''); setErrors({}); setSekme('');
    try {
      const r = await api('/sablonai/' + id, { method: 'PUT', body: f });
      setSekme(r.message);
      setPavadinimas(f.Pavadinimas);
    } catch (err) {
      setKlaida(err.message);
      setErrors(err.errors);
    }
  }

  // Tipų sąraše paliekamas ir esamas šablono tipas
  const tipai = f && f.Tipas && !TIPAI.includes(f.Tipas) ? [...TIPAI, f.Tipas] : TIPAI;

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Šablono redagavimo langas</h1>
          <p className="window-desc">{pavadinimas && `Redaguojamas šablonas: ${pavadinimas}.`}</p>
        </div>
        <BackLink to="/Administravimas/Sabl_perz" />
      </div>

      {!f && <Klaida>{klaida}</Klaida>}
      {f && (
        <form noValidate onSubmit={issaugoti}>
          <Sekme>{sekme}</Sekme>
          <Klaida>{klaida}</Klaida>
          <div className="grid-2">
            <section className="card">
              <h2>Šablono duomenys</h2>
              <div className="stack">
                <div className={fc(errors, 'Pavadinimas')}>
                  <label htmlFor="t-name">Pavadinimas</label>
                  <input id="t-name" type="text" value={f.Pavadinimas} onChange={keisti('Pavadinimas')} />
                  <FieldError errors={errors} name="Pavadinimas" />
                </div>
                <div className="field">
                  <label htmlFor="t-type">Tipas</label>
                  <select id="t-type" value={f.Tipas} onChange={keisti('Tipas')}>
                    {tipai.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className={fc(errors, 'Aprasymas')}>
                  <label htmlFor="t-body">Aprašymas</label>
                  <textarea id="t-body" maxLength={255} value={f.Aprasymas} onChange={keisti('Aprasymas')}></textarea>
                  <FieldError errors={errors} name="Aprasymas" />
                </div>
              </div>
            </section>
            <section className="card">
              <h2>Peržiūra</h2>
              <div className="tpl-preview tpl-plain">
                <div className="tpl-head" style={spalva ? { background: spalva } : undefined}>{f.Pavadinimas}</div>
                <div className="tpl-body">{f.Aprasymas}</div>
                <div className="tpl-foot">Parktronikai · Parkavimo vietų informacinė sistema</div>
              </div>
              <p className="hint" style={{ marginTop: 10 }}>Šablono dizainas (fono spalva) keičiamas <Link to={'/Administravimas/Sabl_diz?id=' + id} title="Šablono dizaino langas">šablono dizaino lange</Link>.</p>
            </section>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit">Išsaugoti</button>
            <BackLink to="/Administravimas/Sabl_perz" className="btn btn-secondary">Atšaukti</BackLink>
          </div>
        </form>
      )}
    </main>
  );
}
