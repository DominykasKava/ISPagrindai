import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { FieldError, Klaida, fc, useForma } from '../../components/Forma.jsx';

const ATGAL = '/Administravimas/Sabl_perz';
export const TIPAI = ['Priminimas', 'Įspėjimas', 'Informacinis'];

// Šablono kūrimo langas (2.2.24). Duomenys patikrinami serveryje ir perduodami dizaino langui (Sabl_diz),
// kuris šabloną išsaugo patvirtinus dizainą (kaip ataskaitos sekos diagramoje ir prototipe).
export default function Sabl_kur() {
  const navigate = useNavigate();
  const location = useLocation();
  // Grįžus iš dizaino lango įvesti duomenys atkuriami
  const [f, keisti] = useForma(location.state?.sablonas || { Pavadinimas: '', Tipas: 'Informacinis', Aprasymas: '' });
  const [klaida, setKlaida] = useState('');
  const [errors, setErrors] = useState({});

  async function toliau(e) {
    e.preventDefault();
    setKlaida(''); setErrors({});
    try {
      await api('/sablonai/tikrinti', { method: 'POST', body: f });
      navigate(location.pathname, { replace: true, state: { sablonas: f } });
      navigate('/Administravimas/Sabl_diz', { state: { sablonas: f } });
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
          <p className="window-desc">Įveskite šablono duomenis. Kitame žingsnyje pasirinksite dizainą.</p>
        </div>
        <BackLink to={ATGAL} />
      </div>

      {/* Po sėkmingos validacijos -> Šablono dizaino langas */}
      <form className="card" noValidate onSubmit={toliau}>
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
          <button className="btn btn-primary" type="submit" title="Šablono dizaino langas">Toliau: dizainas</button>
          <BackLink to={ATGAL} className="btn btn-secondary">Atšaukti</BackLink>
        </div>
      </form>
    </main>
  );
}
