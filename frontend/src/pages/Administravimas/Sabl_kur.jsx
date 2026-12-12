import { useState } from 'react';
import { api } from '../../api.js';
import { BackLink, useGrizti } from '../../components/Navigacija.jsx';
import { FieldError, Klaida, Sekme, fc, useForma } from '../../components/Forma.jsx';

const ATGAL = '/Administravimas/Sabl_perz';
export const TIPAI = ['Priminimas', 'Įspėjimas', 'Informacinis'];

// Šablono kūrimo langas (2.2.24). Šablonas išsaugomas iškart; dizaino žingsnį (Sabl_diz) realizuos Gustas.
export default function Sabl_kur() {
  const grizti = useGrizti();
  const [f, keisti] = useForma({ Pavadinimas: '', Tipas: 'Informacinis', Aprasymas: '' });
  const [klaida, setKlaida] = useState('');
  const [errors, setErrors] = useState({});
  const [sekme, setSekme] = useState('');

  async function sukurti(e) {
    e.preventDefault();
    setKlaida(''); setErrors({});
    try {
      const r = await api('/sablonai', { method: 'POST', body: f });
      setSekme(r.message);
      setTimeout(() => grizti(ATGAL), 1200);
    } catch (err) {
      setKlaida(err.message);
      setErrors(err.errors);
    }
  }

  return (
    <main className="container narrow">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Šablono kūrimo langas</h1>
          <p className="window-desc">Įveskite šablono duomenis.</p>
        </div>
        <BackLink to={ATGAL} />
      </div>

      <form className="card" noValidate onSubmit={sukurti}>
        <Sekme>{sekme}</Sekme>
        <Klaida>{klaida}</Klaida>
        <div className="stack">
          <div className={fc(errors, 'Pavadinimas')}>
            <label htmlFor="t-name">Pavadinimas</label>
            <input id="t-name" type="text" placeholder="pvz. Zonos tarifo pakeitimas" value={f.Pavadinimas} onChange={keisti('Pavadinimas')} />
            <FieldError errors={errors} name="Pavadinimas" />
          </div>
          <div className="field">
            <label htmlFor="t-type">Tipas</label>
            <select id="t-type" value={f.Tipas} onChange={keisti('Tipas')}>
              {TIPAI.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className={fc(errors, 'Aprasymas')}>
            <label htmlFor="t-body">Aprašymas</label>
            <textarea id="t-body" maxLength={255} value={f.Aprasymas} onChange={keisti('Aprasymas')}></textarea>
            <FieldError errors={errors} name="Aprasymas" />
          </div>
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={!!sekme}>Sukurti šabloną</button>
          <BackLink to={ATGAL} className="btn btn-secondary">Atšaukti</BackLink>
        </div>
      </form>
    </main>
  );
}
