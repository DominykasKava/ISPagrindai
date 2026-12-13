import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { FieldError, Klaida, fc } from '../../components/Forma.jsx';
import { ROLE } from '../../utils.js';

// Gavėjų grupės (Gaveju_grupe = rolės id)
export const GRUPES = { [ROLE.Vairuotojas]: 'Visi vairuotojai', [ROLE.Aiksteles_savininkas]: 'Aikštelių savininkai', [ROLE.Administratorius]: 'Administratoriai' };

// Pranešimo siuntimo langas (2.2.23): šablono ir gavėjų pasirinkimas. Siunčiama patvirtinus peržiūros lange (Pran_perz).
export default function Pran_siunt() {
  const navigate = useNavigate();
  const location = useLocation();
  const atkurta = location.state?.forma; // grįžus iš peržiūros lango
  const [sablonai, setSablonai] = useState([]);
  const [naudotojai, setNaudotojai] = useState([]);
  const [f, setF] = useState(atkurta || { sablonas: '', gavejai: String(ROLE.Vairuotojas), pasirinkti: [], Tema: '', Tekstas: '' });
  const [klaida, setKlaida] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    api('/sablonai').then((s) => {
      setSablonai(s);
      // Kaip prototipe – iškart parenkamas šablonas ir užpildoma tema / tekstas
      if (!atkurta && s.length > 0) setF((x) => ({ ...x, sablonas: String(s[0].id_Pranesimo_sablonas), Tema: s[0].Pavadinimas, Tekstas: s[0].Aprasymas || '' }));
    }).catch((e) => setKlaida(e.message));
    api('/naudotojai').then(setNaudotojai).catch((e) => setKlaida(e.message));
  }, [atkurta]);

  function keistiSablona(e) {
    const s = sablonai.find((x) => String(x.id_Pranesimo_sablonas) === e.target.value);
    setF({ ...f, sablonas: e.target.value, Tema: s ? s.Pavadinimas : '', Tekstas: s ? s.Aprasymas || '' : '' });
  }

  function keistiNaudotoja(id) {
    setF({ ...f, pasirinkti: f.pasirinkti.includes(id) ? f.pasirinkti.filter((x) => x !== id) : [...f.pasirinkti, id] });
  }

  const kiek = (role) => naudotojai.filter((n) => n.Role === role).length;

  function perziureti(e) {
    e.preventDefault();
    const er = {};
    if (!f.Tema.trim()) er.Tema = 'Įveskite pranešimo temą.';
    if (!f.Tekstas.trim()) er.Tekstas = 'Įveskite pranešimo tekstą.';
    else if (f.Tekstas.trim().length > 255) er.Tekstas = 'Tekstas per ilgas (daugiausia 255 simboliai).';
    if (f.gavejai === 'pasirinkti' && f.pasirinkti.length === 0) er.Gavejai = 'Pasirinkite bent vieną gavėją.';
    setErrors(er);
    if (Object.keys(er).length > 0) { setKlaida(er.Tema || er.Tekstas ? 'Užpildykite pranešimo temą ir tekstą.' : er.Gavejai); return; }
    setKlaida('');

    const s = sablonai.find((x) => String(x.id_Pranesimo_sablonas) === f.sablonas);
    const grupe = f.gavejai === 'pasirinkti' ? null : Number(f.gavejai);
    const pranesimas = {
      fk_Pranesimo_sablonasid_Pranesimo_sablonas: s ? s.id_Pranesimo_sablonas : null,
      Tema: f.Tema.trim(),
      Tekstas: f.Tekstas.trim(),
      Gaveju_grupe: grupe,
      Gavejai: grupe ? [] : f.pasirinkti
    };
    const rodymas = {
      Sablonas: s ? s.Pavadinimas : 'Be šablono',
      Fono_spalva: s?.Fono_spalva || null,
      Gavejai: grupe
        ? `${GRUPES[grupe]} (${kiek(grupe)})`
        : naudotojai.filter((n) => f.pasirinkti.includes(n.id_Naudotojas)).map((n) => n.Vardas + ' ' + n.Pavarde).join(', ')
    };
    navigate(location.pathname, { replace: true, state: { forma: f } });
    navigate('/Administravimas/Pran_perz', { state: { pranesimas, rodymas } });
  }

  return (
    <main className="container narrow">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Pranešimo siuntimo langas</h1>
          <p className="window-desc">Pasirinkite pranešimo šabloną ir gavėjus.</p>
        </div>
        <BackLink to="/Administravimas/Admin_pagr" />
      </div>

      <div className="toolbar">
        <Link className="btn btn-secondary" to="/Administravimas/Pran_perz" title="Pranešimų peržiūros langas">Išsiųsti pranešimai</Link>
      </div>

      {/* Peržiūrėti -> Pranešimų peržiūros langas */}
      <form className="card" noValidate onSubmit={perziureti}>
        <Klaida>{klaida}</Klaida>
        <div className="stack">
          <div className="field">
            <label htmlFor="tpl">Pranešimo šablonas</label>
            <select id="tpl" value={f.sablonas} onChange={keistiSablona}>
              {sablonai.map((s) => <option key={s.id_Pranesimo_sablonas} value={s.id_Pranesimo_sablonas}>{s.Pavadinimas}</option>)}
              <option value="">Be šablono</option>
            </select>
          </div>
          <div className={fc(errors, 'Gavejai')}>
            <label>Gavėjai</label>
            {[ROLE.Vairuotojas, ROLE.Aiksteles_savininkas].map((r) => (
              <label className="choice" key={r}>
                <input type="radio" name="to" checked={f.gavejai === String(r)} onChange={() => setF({ ...f, gavejai: String(r) })} /> {GRUPES[r]} ({kiek(r)})
              </label>
            ))}
            <label className="choice">
              <input type="radio" name="to" checked={f.gavejai === 'pasirinkti'} onChange={() => setF({ ...f, gavejai: 'pasirinkti' })} /> Pasirinkti naudotojai
              {f.pasirinkti.length > 0 && ` (${f.pasirinkti.length})`}
            </label>
            {f.gavejai === 'pasirinkti' && (
              <div className="stack">
                {naudotojai.map((n) => (
                  <label className="choice" key={n.id_Naudotojas}>
                    <input type="checkbox" checked={f.pasirinkti.includes(n.id_Naudotojas)} onChange={() => keistiNaudotoja(n.id_Naudotojas)} />
                    {' '}{n.Vardas} {n.Pavarde} <span className="muted">({n.El_pastas})</span>
                  </label>
                ))}
              </div>
            )}
            <FieldError errors={errors} name="Gavejai" />
          </div>
          <div className={fc(errors, 'Tema')}>
            <label htmlFor="subject">Tema</label>
            <input id="subject" type="text" maxLength={255} value={f.Tema} onChange={(e) => setF({ ...f, Tema: e.target.value })} />
            <FieldError errors={errors} name="Tema" />
          </div>
          <div className={fc(errors, 'Tekstas')}>
            <label htmlFor="body">Tekstas</label>
            <textarea id="body" maxLength={255} value={f.Tekstas} onChange={(e) => setF({ ...f, Tekstas: e.target.value })}></textarea>
            <FieldError errors={errors} name="Tekstas" />
          </div>
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" title="Pranešimų peržiūros langas">Peržiūrėti pranešimą</button>
          <BackLink to="/Administravimas/Admin_pagr" className="btn btn-secondary">Atšaukti</BackLink>
        </div>
      </form>
    </main>
  );
}
