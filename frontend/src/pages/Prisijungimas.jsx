import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.js';
import { pagrindinis } from '../utils.js';
import { Klaida, useForma } from '../components/Forma.jsx';

// Prisijungimo langas (2.2.2)
export default function Prisijungimas() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [f, keisti] = useForma({ El_pastas: '', Slaptazodis: '' });
  const [klaida, setKlaida] = useState('');

  async function prisijungti(e) {
    e.preventDefault();
    setKlaida('');
    try {
      const u = await api('/auth/login', { method: 'POST', body: f });
      setUser(u);
      // Administratorius -> administratoriaus pagrindinis langas, kiti -> vairuotojo
      navigate(pagrindinis(u), { replace: true });
    } catch (err) {
      setKlaida(err.message);
    }
  }

  return (
    <main className="container narrow">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Prisijungimo langas</h1>
          <p className="window-desc">Įveskite prisijungimo duomenis.</p>
        </div>
      </div>

      <form className="card stack" onSubmit={prisijungti} noValidate>
        <Klaida>{klaida}</Klaida>
        <div className="field">
          <label htmlFor="login-user">Prisijungimo vardas (el. paštas)</label>
          <input id="login-user" type="text" autoComplete="username" placeholder="pvz. jonas.jonaitis@example.lt"
            value={f.El_pastas} onChange={keisti('El_pastas')} />
        </div>
        <div className="field">
          <label htmlFor="login-pass">Slaptažodis</label>
          <input id="login-pass" type="password" autoComplete="current-password" value={f.Slaptazodis} onChange={keisti('Slaptazodis')} />
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" title="Vairuotojo pagrindinis langas">Prisijungti</button>
          <Link className="btn btn-secondary" to="/Klientu_dalis/Regsit" title="Registracijos langas">Registruotis</Link>
        </div>
      </form>
    </main>
  );
}
