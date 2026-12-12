import { useState } from 'react';

// Formos būsena: [reikšmės, lauko keitimo funkcija, setter]
export function useForma(pradines) {
  const [f, setF] = useState(pradines);
  const keisti = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  return [f, keisti, setF];
}

// .field klasė (su .invalid, jei laukas turi klaidą)
export function fc(errors, name, extra = '') {
  return 'field' + (extra ? ' ' + extra : '') + (errors?.[name] ? ' invalid' : '');
}

// Lauko klaidos tekstas
export function FieldError({ errors, name }) {
  return errors?.[name] ? <span className="field-error">{errors[name]}</span> : null;
}

// Klaidos / sėkmės pranešimai
export function Klaida({ children }) {
  return children ? <div className="alert alert-error"><span className="icon">✕</span><span>{children}</span></div> : null;
}

export function Sekme({ children }) {
  return children ? <div className="alert alert-success"><span className="icon">✓</span><span>{children}</span></div> : null;
}
