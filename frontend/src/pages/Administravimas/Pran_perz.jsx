import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida, Sekme } from '../../components/Forma.jsx';
import { SablonoPerziura } from './Sabl_diz.jsx';
import { GRUPES } from './Pran_siunt.jsx';

const SIUNTIMAS = '/Administravimas/Pran_siunt';
const grupe = (p) => (p.Gaveju_grupe ? GRUPES[p.Gaveju_grupe] || 'Rolė ' + p.Gaveju_grupe : 'Pasirinkti naudotojai');

// Pranešimų peržiūros langas (2.2.23). Trys būsenos:
//  - atėjus iš Pran_siunt (route state) – pranešimo peržiūra ir siuntimo patvirtinimas;
//  - ?id= – išsiųsto pranešimo informacija: gavėjai ir perskaitymo būsena;
//  - be parametrų – išsiųstų pranešimų sąrašas.
export default function Pran_perz() {
  const [params] = useSearchParams();
  const id = Number(params.get('id')) || null;
  const location = useLocation();
  const navigate = useNavigate();
  const juodrastis = !id ? location.state?.pranesimas : null;
  const rodymas = location.state?.rodymas;

  const [info, setInfo] = useState(null);
  const [sarasas, setSarasas] = useState(null);
  const [klaida, setKlaida] = useState('');
  const [siunciama, setSiunciama] = useState(false);
  const sekme = location.state?.sekme || '';

  useEffect(() => {
    setKlaida('');
    if (id) api('/pranesimai/' + id).then(setInfo).catch((e) => setKlaida(e.message));
    else if (!juodrastis) api('/pranesimai').then(setSarasas).catch((e) => setKlaida(e.message));
  }, [id, juodrastis]);

  async function patvirtinti() {
    setKlaida(''); setSiunciama(true);
    try {
      const r = await api('/pranesimai', { method: 'POST', body: juodrastis });
      // Išsiųstas pranešimas parodomas su gavėjais; grįžimas – į siuntimo langą
      navigate('/Administravimas/Pran_perz?id=' + r.id_Pranesimas, { replace: true, state: { sekme: r.message } });
    } catch (e) {
      const laukai = Object.values(e.errors || {});
      setKlaida(laukai.length ? e.message + ' ' + laukai.join(' ') : e.message);
    } finally {
      setSiunciama(false);
    }
  }

  return (
    <main className="container narrow">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Pranešimų peržiūros langas</h1>
          <p className="window-desc">
            {juodrastis ? 'Peržiūrėkite pranešimą ir patvirtinkite siuntimą.' : id ? 'Išsiųsto pranešimo informacija.' : 'Išsiųsti pranešimai.'}
          </p>
        </div>
        <BackLink to={id ? '/Administravimas/Pran_perz' : SIUNTIMAS} />
      </div>

      <Sekme>{sekme}</Sekme>
      <Klaida>{klaida}</Klaida>

      {juodrastis && (
        <section className="card">
          <dl className="kv" style={{ marginBottom: 14 }}>
            <dt>Šablonas</dt><dd>{rodymas?.Sablonas || '—'}</dd>
            <dt>Gavėjai</dt><dd>{rodymas?.Gavejai || '—'}</dd>
          </dl>
          <SablonoPerziura spalva={rodymas?.Fono_spalva} tema={juodrastis.Tema} tekstas={juodrastis.Tekstas} />
          <div className="form-actions">
            <button className="btn btn-primary" type="button" disabled={siunciama} onClick={patvirtinti}>Patvirtinti siuntimą</button>
            <BackLink to={SIUNTIMAS} className="btn btn-secondary">Atšaukti</BackLink>
          </div>
        </section>
      )}

      {info && (
        <>
          <section className="card">
            <dl className="kv" style={{ marginBottom: 14 }}>
              <dt>Šablonas</dt><dd>{info.Pranesimas.Sablono_pavadinimas || 'Be šablono'}</dd>
              <dt>Gavėjai</dt><dd>{grupe(info.Pranesimas)}</dd>
              <dt>Išsiuntimo data</dt><dd>{info.Pranesimas.Issiuntimo_data || '—'}</dd>
              <dt>Perskaitė</dt><dd>{info.Pranesimas.Perskaite} iš {info.Pranesimas.Gaveju_skaicius}</dd>
            </dl>
            <SablonoPerziura spalva={info.Pranesimas.Fono_spalva} tema={info.Pranesimas.Tema} tekstas={info.Pranesimas.Tekstas} />
          </section>
          <section className="card">
            <h2>Gavėjai ({info.Gavejai.length})</h2>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Naudotojas</th><th>El. paštas</th><th>Būsena</th></tr></thead>
                <tbody>
                  {info.Gavejai.map((g) => (
                    <tr key={g.id_Naudotojas}>
                      <td>{g.Vardas} {g.Pavarde}</td>
                      <td>{g.El_pastas}</td>
                      <td>
                        {g.Perskaitytas
                          ? <span className="badge badge-ok">Perskaitytas{g.Perskaitymo_data ? ' ' + g.Perskaitymo_data : ''}</span>
                          : <span className="badge badge-off">Neperskaitytas</span>}
                      </td>
                    </tr>
                  ))}
                  {info.Gavejai.length === 0 && <tr><td colSpan={3} className="muted">Gavėjų nėra.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
          <div className="form-actions">
            <Link className="btn btn-primary" to={SIUNTIMAS} title="Pranešimo siuntimo langas">Siųsti naują pranešimą</Link>
            <Link className="btn btn-secondary" to="/Administravimas/Pran_perz">Visi išsiųsti pranešimai</Link>
          </div>
        </>
      )}

      {sarasas && (
        <section className="card">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Data</th><th>Tema</th><th>Gavėjai</th><th className="num">Perskaitė</th><th></th></tr></thead>
              <tbody>
                {sarasas.map((p) => (
                  <tr key={p.id_Pranesimas}>
                    <td>{p.Issiuntimo_data || '—'}</td>
                    <td><strong>{p.Tema || '—'}</strong><br /><span className="muted">{p.Sablono_pavadinimas || 'Be šablono'}</span></td>
                    <td>{grupe(p)}</td>
                    <td className="num">{p.Perskaite} / {p.Gaveju_skaicius}</td>
                    <td><Link className="btn btn-secondary btn-sm" to={'/Administravimas/Pran_perz?id=' + p.id_Pranesimas}>Peržiūrėti</Link></td>
                  </tr>
                ))}
                {sarasas.length === 0 && <tr><td colSpan={5} className="muted">Išsiųstų pranešimų nėra.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
