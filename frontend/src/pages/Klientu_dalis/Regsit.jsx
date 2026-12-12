import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../auth.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { FieldError, Klaida, fc, useForma } from '../../components/Forma.jsx';

// Registracijos langas (2.2.1)
export default function Regsit() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [f, keisti] = useForma({
    Vardas: '', Pavarde: '', El_pastas: '', Tel_numeris: '', Slaptazodis: '', Slaptazodis2: '',
    Valstybinis_numeris: '', Marke: '', Modelis: ''
  });
  const [klaida, setKlaida] = useState('');
  const [errors, setErrors] = useState({});

  async function registruotis(e) {
    e.preventDefault();
    try {
      const u = await api('/auth/register', { method: 'POST', body: f });
      setUser(u);
      navigate('/Klientu_dalis/Vair_pagr', { replace: true });
    } catch (err) {
      setKlaida(err.message);
      setErrors(err.errors);
    }
  }

  const laukas = (name, id, label, type = 'text', placeholder) => (
    <div className={fc(errors, name)}>
      <label htmlFor={id}>{label}</label>
      <input id={id} type={type} placeholder={placeholder} value={f[name]} onChange={keisti(name)} />
      <FieldError errors={errors} name={name} />
    </div>
  );

  return (
    <main className="container narrow">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Registracijos langas</h1>
          <p className="window-desc">Registruojamasi kaip vairuotojas. Rolę gali pakeisti administratorius.</p>
        </div>
        <BackLink to="/" />
      </div>

      <form className="card" onSubmit={registruotis} noValidate>
        <Klaida>{klaida}</Klaida>
        <div className="form-grid">
          {laukas('Vardas', 'r-vardas', 'Vardas')}
          {laukas('Pavarde', 'r-pavarde', 'Pavardė')}
          {laukas('El_pastas', 'r-email', 'El. paštas', 'email', 'vardas@example.lt')}
          {laukas('Tel_numeris', 'r-tel', 'Telefono numeris', 'tel', '+370 6xx xxxxx')}
          {laukas('Slaptazodis', 'r-pass', 'Slaptažodis', 'password')}
          {laukas('Slaptazodis2', 'r-pass2', 'Pakartokite slaptažodį', 'password')}
        </div>
        <fieldset>
          <legend>Transporto priemonė (neprivaloma)</legend>
          <div className="form-grid">
            {laukas('Valstybinis_numeris', 'r-nr', 'Valstybinis numeris', 'text', 'ABC 123')}
            {laukas('Marke', 'r-marke', 'Markė', 'text', 'Toyota')}
            {laukas('Modelis', 'r-modelis', 'Modelis', 'text', 'Corolla')}
          </div>
        </fieldset>
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" title="Vairuotojo pagrindinis langas">Registruotis</button>
        </div>
      </form>
    </main>
  );
}
