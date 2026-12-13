import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { ROLES, money, dataLaikas } from '../../utils.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida } from '../../components/Forma.jsx';
import MokejimoKortele from '../../components/MokejimoKortele.jsx';

// Paskyros peržiūros langas (2.2.4)
export default function Pask_perz() {
  const navigate = useNavigate();
  const [p, setP] = useState(null);
  const [klaida, setKlaida] = useState('');
  const [aktyvi, setAktyvi] = useState(false);
  const [skolos, setSkolos] = useState([]);
  const [pranesimai, setPranesimai] = useState([]);

  useEffect(() => {
    api('/paskyra').then(setP).catch((e) => setKlaida(e.message));
    // Neapmokėti parkavimai – rodomi tik jei yra
    api('/mokejimai/skolos').then(setSkolos).catch(() => setSkolos([]));
    // Gauti pranešimai (pvz. apie aikštelės / automobilių užklausos sprendimą – 2.2.28)
    api('/paskyra/pranesimai').then(setPranesimai).catch(() => setPranesimai([]));
  }, []);

  function perskaityti(id) {
    api(`/paskyra/pranesimai/${id}/perskaitytas`, { method: 'POST' })
      .then(() => api('/paskyra/pranesimai').then(setPranesimai))
      .catch((e) => setKlaida(e.message));
  }

  const neperskaityti = pranesimai.filter((x) => !x.Perskaitytas).length;

  // Šalinti paskyrą (2.2.6): pirmiausia tikrinama, ar nėra aktyvaus parkavimo
  function salinti(e) {
    e.preventDefault();
    if (p.Turi_aktyvia_sesija) setAktyvi(true);
    else navigate('/Klientu_dalis/Pask_sal');
  }

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Paskyros peržiūros langas</h1>
          <p className="window-desc">Dabartiniai paskyros duomenys.</p>
        </div>
        <BackLink to="/Klientu_dalis/Vair_pagr" />
      </div>

      {aktyvi && (
        <div className="alert alert-warning">
          <span className="icon">⚠</span><span>Paskyros pašalinti negalima, kol yra aktyvus parkavimas.</span>
        </div>
      )}
      <Klaida>{klaida}</Klaida>

      {skolos.length > 0 && (
        <section className="card">
          <h2>Neapmokėti parkavimai</h2>
          <div className="alert alert-warning">
            <span className="icon">⚠</span>
            <span>Turite neapmokėtų parkavimų. Kol jie neapmokėti, tais automobiliais naujo parkavimo pradėti negalima.</span>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Pabaiga</th><th>Zona</th><th>Valstybinis numeris</th><th>Suma</th><th></th></tr></thead>
              <tbody>
                {skolos.map((s) => (
                  <tr key={s.id_Parkavimo_sesija}>
                    <td>{dataLaikas(s.Pabaiga)}</td>
                    <td>{s.Zonos_pavadinimas}</td>
                    <td><span className="plate">{s.Valstybinis_numeris}</span></td>
                    <td>{money(s.Mokejimo_suma)}</td>
                    <td>
                      <Link className="btn btn-primary" to={'/Aktyvus_parkavimas/Mok?id=' + s.id_Parkavimo_sesija} title="Mokėjimo langas">Sumokėti skolą</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {p && (
        <>
          <div className="grid-2">
            <section className="card">
              <h2>Naudotojo duomenys</h2>
              <dl className="kv">
                <dt>Vardas</dt><dd>{p.Vardas}</dd>
                <dt>Pavardė</dt><dd>{p.Pavarde}</dd>
                <dt>El. paštas</dt><dd>{p.El_pastas}</dd>
                <dt>Telefono numeris</dt><dd>{p.Tel_numeris || '—'}</dd>
                <dt>Rolė</dt><dd>{ROLES[p.Role]}</dd>
                <dt>Registracijos data</dt><dd>{p.Registracijos_data}</dd>
                <dt>Mokėjimo kortelė</dt>
                <dd><MokejimoKortele /></dd>
              </dl>
            </section>
            <section className="card">
              <h2>Transporto priemonės</h2>
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Valstybinis numeris</th><th>Markė</th><th>Modelis</th><th>Tipas</th><th>Kuras</th></tr></thead>
                  <tbody>
                    {p.Automobiliai.map((a) => (
                      <tr key={a.id_Transporto_priemone}>
                        <td><span className="plate">{a.Valstybinis_numeris}</span></td>
                        <td>{a.Marke || '—'}</td><td>{a.Modelis || '—'}</td>
                        <td>{a.Transporto_priemones_tipas || '—'}</td><td>{a.Kuro_tipas || '—'}</td>
                      </tr>
                    ))}
                    {p.Automobiliai.length === 0 && <tr><td colSpan={5} className="muted">Transporto priemonių nėra.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <section className="card">
            <h2>Pranešimai{neperskaityti > 0 && <> <span className="badge badge-warn">{neperskaityti} neperskaityti</span></>}</h2>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Data</th><th>Tema</th><th>Tekstas</th><th>Būsena</th></tr></thead>
                <tbody>
                  {pranesimai.map((x) => (
                    <tr key={x.id_Pranesimo_gavejas} style={x.Perskaitytas ? undefined : { fontWeight: 600 }}>
                      <td>{x.Issiuntimo_data}</td>
                      <td>{x.Tema}</td>
                      <td>{x.Tekstas}</td>
                      <td>
                        {x.Perskaitytas
                          ? <span className="badge badge-off">Perskaitytas</span>
                          : <button type="button" className="btn btn-secondary btn-sm" onClick={() => perskaityti(x.id_Pranesimo_gavejas)}>Pažymėti perskaitytu</button>}
                      </td>
                    </tr>
                  ))}
                  {pranesimai.length === 0 && <tr><td colSpan={4} className="muted">Pranešimų nėra.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>

          <div className="form-actions">
            <Link className="btn btn-primary" to="/Klientu_dalis/Pask_red" title="Paskyros redagavimo langas">Redaguoti</Link>
            <a className="btn btn-danger" href="/Klientu_dalis/Pask_sal" onClick={salinti} title="Paskyros šalinimo patvirtinimo langas">Šalinti paskyrą</a>
          </div>
        </>
      )}
    </main>
  );
}
