import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida, Sekme } from '../../components/Forma.jsx';

// Šablono stiliai: Fono_spalva -> pavadinimas (tas pats sąrašas – backend SablonaiController.Stiliai)
export const STILIAI = [
  ['#D1ECF1', 'Mėlynas (informacinis)'],
  ['#D4EDDA', 'Žalias (sėkmė, patvirtinimas)'],
  ['#FFF3CD', 'Gintarinis (priminimas, įspėjimas)'],
  ['#F8D7DA', 'Rausvas (skola, svarbus pranešimas)'],
  ['#FFFFFF', 'Paprastas (be spalvų)']
];

// Numatytasis stilius pagal šablono tipą
export function stiliusPagalTipa(tipas) {
  return tipas === 'Priminimas' || tipas === 'Įspėjimas' ? '#FFF3CD' : '#D1ECF1';
}

// Šablono / pranešimo peržiūra: antraštės fonas – Fono_spalva
export function SablonoPerziura({ spalva, tema, tekstas }) {
  return (
    <div className="tpl-preview tpl-plain">
      <div className="tpl-head" style={spalva ? { background: spalva } : undefined}>{tema}</div>
      <div className="tpl-body">{tekstas}</div>
      <div className="tpl-foot">Parktronikai · Parkavimo vietų informacinė sistema</div>
    </div>
  );
}

// Šablono dizaino langas (2.2.24): stiliaus pasirinkimas, gyva peržiūra ir šablono patvirtinimas.
// Naujas šablonas ateina iš Sabl_kur (route state) ir išsaugomas tik čia patvirtinus; ?id= – esamo šablono dizainas.
export default function Sabl_diz() {
  const [params] = useSearchParams();
  const id = Number(params.get('id')) || null;
  const naujas = useLocation().state?.sablonas || null;
  const navigate = useNavigate();
  const [sablonas, setSablonas] = useState(id ? null : naujas);
  const [spalva, setSpalva] = useState(naujas ? stiliusPagalTipa(naujas.Tipas) : null);
  const [klaida, setKlaida] = useState('');
  const [sekme, setSekme] = useState('');

  useEffect(() => {
    if (!id) return;
    api('/sablonai/' + id).then((s) => {
      setSablonas(s);
      setSpalva(STILIAI.some(([k]) => k === s.Fono_spalva?.toUpperCase()) ? s.Fono_spalva.toUpperCase() : stiliusPagalTipa(s.Tipas));
    }).catch((e) => setKlaida(e.message));
  }, [id]);

  async function patvirtinti() {
    setKlaida('');
    try {
      const r = id
        ? await api('/sablonai/' + id + '/dizainas', { method: 'PUT', body: { Fono_spalva: spalva } })
        : await api('/sablonai', { method: 'POST', body: { ...sablonas, Fono_spalva: spalva } });
      setSekme(r.message);
      if (!id) setTimeout(() => navigate('/Administravimas/Sabl_perz', { replace: true }), 1200);
    } catch (e) {
      setKlaida(e.message);
    }
  }

  const atgal = id ? '/Administravimas/Sabl_red?id=' + id : '/Administravimas/Sabl_kur';

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Šablono dizaino langas</h1>
          <p className="window-desc">Pasirinkite šablono stilių ir peržiūrėkite rezultatą.</p>
        </div>
        <BackLink to={atgal} />
      </div>

      <Sekme>{sekme}</Sekme>
      <Klaida>{klaida}</Klaida>

      {!sablonas && !id && (
        <div className="alert alert-info">
          <span className="icon">ℹ</span>
          <span>Pirmiausia įveskite šablono duomenis. <Link to="/Administravimas/Sabl_kur">Šablono kūrimo langas</Link></span>
        </div>
      )}

      {sablonas && (
        <>
          <div className="grid-2">
            <section className="card">
              <h2>Stilius</h2>
              <div className="stack">
                {STILIAI.map(([k, pav]) => (
                  <label className="choice" key={k}>
                    <input type="radio" name="style" value={k} checked={spalva === k} disabled={!!sekme} onChange={() => setSpalva(k)} /> {pav}
                  </label>
                ))}
              </div>
            </section>
            <section className="card">
              <h2>Šablono peržiūra</h2>
              <SablonoPerziura spalva={spalva} tema={sablonas.Pavadinimas} tekstas={sablonas.Aprasymas} />
            </section>
          </div>

          {!sekme && (
            <div className="form-actions">
              <button className="btn btn-primary" type="button" onClick={patvirtinti}>{id ? 'Išsaugoti dizainą' : 'Patvirtinti šabloną'}</button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
