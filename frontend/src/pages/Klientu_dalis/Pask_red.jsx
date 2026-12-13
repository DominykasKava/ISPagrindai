import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { useAuth } from '../../auth.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { FieldError, Klaida, Sekme, fc, useForma } from '../../components/Forma.jsx';

let raktas = 0; // React raktai automobilių eilutėms

// Paskyros redagavimo langas (2.2.5): asmeniniai duomenys, automobiliai, slaptažodžio keitimas
export default function Pask_red() {
  const { user, setUser } = useAuth();
  const [f, keisti, setF] = useForma({
    Vardas: '', Pavarde: '', El_pastas: '', Tel_numeris: '',
    Dabartinis_slaptazodis: '', Naujas_slaptazodis: '', Naujas_slaptazodis2: ''
  });
  const [auto, setAuto] = useState([]);
  const [klaida, setKlaida] = useState('');
  const [errors, setErrors] = useState({});
  const [sekme, setSekme] = useState('');
  const [slaptazodis, setSlaptazodis] = useState(false); // ar išskleista slaptažodžio dalis

  useEffect(() => {
    api('/paskyra').then((p) => {
      setF((s) => ({ ...s, Vardas: p.Vardas, Pavarde: p.Pavarde, El_pastas: p.El_pastas, Tel_numeris: p.Tel_numeris || '' }));
      setAuto(p.Automobiliai.map((a) => ({ ...a, raktas: ++raktas })));
    }).catch((e) => setKlaida(e.message));
  }, []);

  const keistiAuto = (i, k) => (e) => setAuto(auto.map((a, j) => (j === i ? { ...a, [k]: e.target.value } : a)));
  const pridetiAuto = () => setAuto([...auto, {
    raktas: ++raktas, id_Transporto_priemone: null, Valstybinis_numeris: '', Marke: '', Modelis: '', Transporto_priemones_tipas: '', Kuro_tipas: ''
  }]);
  const salintiAuto = (i) => setAuto(auto.filter((_, j) => j !== i));

  async function issaugoti(e) {
    e.preventDefault();
    setKlaida(''); setSekme(''); setErrors({});
    try {
      const r = await api('/paskyra', { method: 'PUT', body: { ...f, Automobiliai: auto } });
      setSekme(r.message);
      setUser({ ...user, Vardas: f.Vardas, Pavarde: f.Pavarde, El_pastas: f.El_pastas });
      setF((s) => ({ ...s, Dabartinis_slaptazodis: '', Naujas_slaptazodis: '', Naujas_slaptazodis2: '' }));
      // Atnaujinami automobilių id (nauji automobiliai gavo id)
      const p = await api('/paskyra');
      setAuto(p.Automobiliai.map((a) => ({ ...a, raktas: ++raktas })));
    } catch (err) {
      setKlaida(err.message);
      setErrors(err.errors);
      if (Object.keys(err.errors).some((k) => k.includes('slaptazodis'))) setSlaptazodis(true);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const laukas = (name, id, label, type = 'text') => (
    <div className={fc(errors, name)}>
      <label htmlFor={id}>{label}</label>
      <input id={id} type={type} value={f[name]} onChange={keisti(name)} />
      <FieldError errors={errors} name={name} />
    </div>
  );

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Paskyros redagavimo langas</h1>
          <p className="window-desc">Redagavimo forma su esamais duomenimis.</p>
        </div>
        <BackLink to="/Klientu_dalis/Pask_perz" />
      </div>

      <form noValidate onSubmit={issaugoti}>
        <Sekme>{sekme}</Sekme>
        <Klaida>{klaida}</Klaida>

        <section className="card">
          <h2>Asmeniniai duomenys</h2>
          <div className="form-grid">
            {laukas('Vardas', 'p-vardas', 'Vardas')}
            {laukas('Pavarde', 'p-pavarde', 'Pavardė')}
            {laukas('El_pastas', 'p-email', 'El. paštas', 'email')}
            {laukas('Tel_numeris', 'p-tel', 'Telefono numeris', 'tel')}
          </div>
        </section>

        <section className="card">
          <h2>Transporto priemonės</h2>
          {errors.Automobiliai && <p className="field-error">{errors.Automobiliai}</p>}
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Valstybinis numeris</th><th>Markė</th><th>Modelis</th><th>Tipas</th><th>Kuras</th><th></th></tr></thead>
              <tbody>
                {auto.map((a, i) => {
                  const nrKlaida = `Automobiliai[${i}].Valstybinis_numeris`;
                  return (
                    <tr key={a.raktas}>
                      <td>
                        <div className={fc(errors, nrKlaida)}>
                          <input type="text" value={a.Valstybinis_numeris} onChange={keistiAuto(i, 'Valstybinis_numeris')} aria-label="Valstybinis numeris" />
                          <FieldError errors={errors} name={nrKlaida} />
                        </div>
                      </td>
                      <td><input type="text" value={a.Marke || ''} onChange={keistiAuto(i, 'Marke')} aria-label="Markė" /></td>
                      <td><input type="text" value={a.Modelis || ''} onChange={keistiAuto(i, 'Modelis')} aria-label="Modelis" /></td>
                      <td><input type="text" value={a.Transporto_priemones_tipas || ''} onChange={keistiAuto(i, 'Transporto_priemones_tipas')} aria-label="Tipas" /></td>
                      <td><input type="text" value={a.Kuro_tipas || ''} onChange={keistiAuto(i, 'Kuro_tipas')} aria-label="Kuro tipas" /></td>
                      <td><button type="button" className="btn btn-secondary btn-sm" onClick={() => salintiAuto(i)}>Pašalinti</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="form-actions"><button type="button" className="btn btn-secondary btn-sm" onClick={pridetiAuto}>+ Pridėti transporto priemonę</button></div>
        </section>

        <details className="card" open={slaptazodis} onToggle={(e) => setSlaptazodis(e.currentTarget.open)}>
          <summary>Keisti slaptažodį (neprivaloma)</summary>
          <div className="form-grid">
            {laukas('Dabartinis_slaptazodis', 'p-old', 'Dabartinis slaptažodis', 'password')}
            {laukas('Naujas_slaptazodis', 'p-new', 'Naujas slaptažodis', 'password')}
            {laukas('Naujas_slaptazodis2', 'p-new2', 'Pakartokite naują slaptažodį', 'password')}
          </div>
          {/* 2.2.5, 6 žingsnis: įvedus dabartinį ir naują slaptažodžius pranešama, kad slaptažodis keičiamas */}
          {f.Dabartinis_slaptazodis && f.Naujas_slaptazodis && (
            <div className="alert alert-info" style={{ marginTop: 12 }}><span className="icon">ℹ</span>
              <span>Keičiamas paskyros slaptažodis – naujas slaptažodis įsigalios išsaugojus pakeitimus.</span>
            </div>
          )}
        </details>

        <div className="form-actions">
          <button className="btn btn-primary" type="submit">Išsaugoti</button>
          <BackLink to="/Klientu_dalis/Pask_perz" className="btn btn-secondary">Atšaukti</BackLink>
        </div>
      </form>
    </main>
  );
}
