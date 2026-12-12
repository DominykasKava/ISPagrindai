import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import DialogPage from '../../components/DialogPage.jsx';
import { useGrizti } from '../../components/Navigacija.jsx';

// Automobilio pasirinkimo langas (2.2.7, kai paskyroje daugiau nei vienas automobilis)
export default function Auto_pas() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const grizti = useGrizti();
  const zonaId = Number(params.get('zona'));
  const atgal = '/Klientu_dalis/Zon_info?id=' + zonaId;
  const [zona, setZona] = useState(null);
  const [automobiliai, setAutomobiliai] = useState([]);
  const [pasirinktas, setPasirinktas] = useState(Number(params.get('auto')) || null);
  const [klaida, setKlaida] = useState('');

  useEffect(() => {
    api('/zonos/' + zonaId).then((d) => setZona(d.Zona)).catch((e) => setKlaida(e.message));
    api('/paskyra').then((p) => {
      setAutomobiliai(p.Automobiliai);
      setPasirinktas((x) => x || p.Automobiliai[0]?.id_Transporto_priemone || null);
    }).catch((e) => setKlaida(e.message));
  }, [zonaId]);

  // Tikrinama, ar pasirinktas automobilis neturi aktyvių arba neapmokėtų parkavimų
  async function pasirinkti(e) {
    e.preventDefault();
    setKlaida('');
    try {
      await api('/parkavimas/tikrinti', { method: 'POST', body: { id_Parkavimo_zona: zonaId, id_Transporto_priemone: pasirinktas } });
      // Dialogas uždaromas – grąžinama į Zonos informacijos langą
      navigate(`${atgal}&auto=${pasirinktas}`, { replace: true });
    } catch (err) {
      setKlaida(err.message);
    }
  }

  return (
    <DialogPage fonas={atgal}>
      <form className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title" onSubmit={pasirinkti}>
        <div className="window-header">
          <div>
            <div className="window-kind">Dialogas</div>
            <h1 id="dlg-title">Automobilio pasirinkimo langas</h1>
          </div>
        </div>
        <div className="dialog-body">
          {klaida && <div className="alert alert-error"><span className="icon">✕</span><span>{klaida}</span></div>}
          <p>Paskyroje yra daugiau nei vienas automobilis. Pasirinkite, kuriuo automobiliu parkuositės zonoje <strong>{zona?.Zonos_pavadinimas}</strong>.</p>
          <div className="stack">
            {automobiliai.map((a) => (
              <label className="choice" key={a.id_Transporto_priemone}>
                <input type="radio" name="car" checked={pasirinktas === a.id_Transporto_priemone}
                  onChange={() => setPasirinktas(a.id_Transporto_priemone)} />{' '}
                <span className="plate">{a.Valstybinis_numeris}</span> {[a.Marke, a.Modelis].filter(Boolean).join(' ')}{' '}
                {a.Kuro_tipas && <span className="hint">({a.Kuro_tipas})</span>}
              </label>
            ))}
          </div>
        </div>
        <div className="dialog-actions">
          <a className="btn btn-secondary" href={atgal} onClick={(e) => { e.preventDefault(); grizti(atgal); }}>Atšaukti</a>
          <button className="btn btn-primary" type="submit" disabled={!pasirinktas}>Pasirinkti</button>
        </div>
      </form>
    </DialogPage>
  );
}
