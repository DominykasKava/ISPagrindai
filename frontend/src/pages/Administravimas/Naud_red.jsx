import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../auth.js';
import { ROLES } from '../../utils.js';
import { BackLink, useGrizti } from '../../components/Navigacija.jsx';
import { FieldError, Klaida, Sekme, fc, useForma } from '../../components/Forma.jsx';

const ATGAL = '/Administravimas/Naud_perz';

// Naudotojo paskyros redagavimo langas (2.2.30)
export default function Naud_red() {
  const [params] = useSearchParams();
  const id = Number(params.get('id'));
  const { user, setUser } = useAuth();
  const grizti = useGrizti();
  const [f, keisti, setF] = useForma(null);
  const [vardas, setVardas] = useState('');
  const [klaida, setKlaida] = useState('');
  const [errors, setErrors] = useState({});
  const [sekme, setSekme] = useState('');

  useEffect(() => {
    api('/naudotojai/' + id).then((n) => {
      setVardas(n.Vardas + ' ' + n.Pavarde);
      setF({ Vardas: n.Vardas, Pavarde: n.Pavarde, El_pastas: n.El_pastas, Tel_numeris: n.Tel_numeris || '', Role: n.Role });
    }).catch((e) => setKlaida(e.message));
  }, [id, setF]);

  async function issaugoti(e) {
    e.preventDefault();
    setKlaida(''); setErrors({});
    try {
      const r = await api('/naudotojai/' + id, { method: 'PUT', body: { ...f, Role: Number(f.Role) } });
      if (id === user.id_Naudotojas) setUser({ ...user, Vardas: f.Vardas, Pavarde: f.Pavarde, El_pastas: f.El_pastas });
      setSekme(r.message + ' Grąžinama į naudotojų sąrašą…');
      // Išsaugojus grąžinama į naudotojų sąrašą
      setTimeout(() => grizti(ATGAL), 1200);
    } catch (err) {
      setKlaida(err.message);
      setErrors(err.errors);
    }
  }

  const laukas = (name, id2, label, type = 'text') => (
    <div className={fc(errors, name)}>
      <label htmlFor={id2}>{label}</label>
      <input id={id2} type={type} value={f[name]} onChange={keisti(name)} />
      <FieldError errors={errors} name={name} />
    </div>
  );

  return (
    <main className="container narrow">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Naudotojo paskyros redagavimo langas</h1>
          <p className="window-desc">{vardas && `Redaguojamas naudotojas: ${vardas}.`}</p>
        </div>
        <BackLink to={ATGAL} />
      </div>

      {!f && <Klaida>{klaida}</Klaida>}
      {f && (
        <form className="card" noValidate onSubmit={issaugoti}>
          <Sekme>{sekme}</Sekme>
          <Klaida>{klaida}</Klaida>
          <div className="form-grid">
            {laukas('Vardas', 'u-vardas', 'Vardas')}
            {laukas('Pavarde', 'u-pavarde', 'Pavardė')}
            {laukas('El_pastas', 'u-email', 'El. paštas', 'email')}
            {laukas('Tel_numeris', 'u-tel', 'Telefono numeris', 'tel')}
            <div className={fc(errors, 'Role', 'full')}>
              <label htmlFor="u-role">Rolė sistemoje</label>
              <select id="u-role" value={f.Role} onChange={keisti('Role')}>
                {[1, 3, 2].map((r) => <option key={r} value={r}>{ROLES[r]}</option>)}
              </select>
              <FieldError errors={errors} name="Role" />
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={!!sekme}>Išsaugoti</button>
            <BackLink to={ATGAL} className="btn btn-secondary">Atšaukti</BackLink>
          </div>
        </form>
      )}
    </main>
  );
}
