import { FieldError, fc } from './Forma.jsx';
import { laikasDB, skaicius } from '../utils.js';

// Aikštelės formos laukai (naudojami registravimo ir redagavimo formose)
export default function AikstelesLaukai({ f, keisti, errors }) {
  const laukas = (name, id, label, props = {}) => (
    <div className={fc(errors, name)}>
      <label htmlFor={id}>{label}</label>
      <input id={id} value={f[name]} onChange={keisti(name)} {...props} />
      <FieldError errors={errors} name={name} />
    </div>
  );
  return (
    <div className="form-grid">
      {laukas('Pavadinimas', 'a-name', 'Pavadinimas', { type: 'text', placeholder: 'pvz. Biuro aikštelė „Rasa“' })}
      {laukas('Adresas', 'a-addr', 'Adresas', { type: 'text', placeholder: 'Gatvė, namo nr., miestas' })}
      {laukas('Ivaziavimo_tasko_platuma', 'a-lat', 'Įvažiavimo taško platuma', { type: 'number', step: '0.0001', placeholder: '54.8985' })}
      {laukas('Ivaziavimo_tasko_Ilguma', 'a-lng', 'Įvažiavimo taško ilguma', { type: 'number', step: '0.0001', placeholder: '23.9036' })}
      {laukas('Vietu_skaicius', 'a-count', 'Vietų skaičius', { type: 'number', min: '1' })}
      {laukas('Darbo_pradzios_laikas', 'a-from', 'Darbo pradžios laikas', { type: 'time' })}
      {laukas('Darbo_pabaigos_laikas', 'a-to', 'Darbo pabaigos laikas', { type: 'time' })}
    </div>
  );
}

// Formos reikšmės -> API užklausos kūnas
export function aikstelesDuomenys(f) {
  return {
    Pavadinimas: f.Pavadinimas,
    Adresas: f.Adresas,
    Ivaziavimo_tasko_platuma: skaicius(f.Ivaziavimo_tasko_platuma),
    Ivaziavimo_tasko_Ilguma: skaicius(f.Ivaziavimo_tasko_Ilguma),
    Vietu_skaicius: skaicius(f.Vietu_skaicius),
    Darbo_pradzios_laikas: laikasDB(f.Darbo_pradzios_laikas),
    Darbo_pabaigos_laikas: laikasDB(f.Darbo_pabaigos_laikas)
  };
}
