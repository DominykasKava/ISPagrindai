import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { laikuSantrauka, money, zonosSpalvaIrPavadinimas } from '../../utils.js';
import DialogPage from '../../components/DialogPage.jsx';
import { Klaida } from '../../components/Forma.jsx';

// Zonos redagavimo patvirtinimo langas (2.2.20)
export default function Zon_red_patv() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const id = Number(params.get('id'));
  const atgal = '/Parkavimo_zonos/Zon_red?id=' + (params.get('id') || '');
  const duomenys = state?.duomenys;
  const forma = state?.forma;
  const info = duomenys ? zonosSpalvaIrPavadinimas(duomenys) : null;
  const [klaida, setKlaida] = useState('');
  const [errors, setErrors] = useState({});
  const [siunciama, setSiunciama] = useState(false);

  async function patvirtinti(e) {
    e.preventDefault();
    if (!duomenys || !id || siunciama) return;
    setKlaida('');
    setSiunciama(true);
    try {
      await api('/zonos/' + id, { method: 'PUT', body: duomenys });
      navigate('/Parkavimo_zonos/Zon_vald', { replace: true, state: { sekme: 'Zona sėkmingai atnaujinta.' } });
    } catch (err) {
      setKlaida(err.message);
      setErrors(err.errors || {});
      setSiunciama(false);
    }
  }

  function atsaukti(e) {
    e.preventDefault();
    navigate(atgal, { replace: true, state: forma ? { forma, errors } : undefined });
  }

  return (
    <DialogPage fonas={atgal}>
      <form className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title" noValidate onSubmit={patvirtinti}>
        <div className="window-header">
          <div>
            <div className="window-kind">Dialogas</div>
            <h1 id="dlg-title">Zonos redagavimo patvirtinimo langas</h1>
          </div>
        </div>
        <div className="dialog-body">
          {/* Netinkami duomenys arba zona kertasi su esama – klaidos pranešimas su netinkamais duomenimis */}
          <Klaida>{klaida}</Klaida>
          {Object.keys(errors).length > 0 && (
            <ul className="field-error" style={{ marginTop: 0 }}>
              {[...new Set(Object.values(errors))].map((t) => <li key={t}>{t}</li>)}
            </ul>
          )}
          {duomenys ? (
            <>
              <p>Ar patvirtinate zonos <strong>„{info.pavadinimas}“</strong> pakeitimus?</p>
              <dl className="kv">
                <dt>Spalva</dt>
                <dd style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  <span style={{ width: 11, height: 11, borderRadius: '50%', background: info.spalva.fill, border: `1.5px solid ${info.spalva.stroke}` }} />
                  {info.spalva.label}
                </dd>
                <dt>Tarifas</dt><dd>{money(duomenys.Tarifas_val)} / val.</dd>
                <dt>Ribos taškų</dt><dd>{duomenys.Koordinates.length}</dd>
                <dt>Apmokestinimo laikas</dt><dd>{laikuSantrauka(duomenys.Apmokestinimo_laikai)}</dd>
              </dl>
            </>
          ) : (
            <p className="muted">Nėra zonos pakeitimų patvirtinimui. Grįžkite į redagavimo langą.</p>
          )}
        </div>
        <div className="dialog-actions">
          <a className="btn btn-secondary" href={atgal} onClick={atsaukti}>{klaida ? 'Grįžti ir taisyti' : 'Atšaukti'}</a>
          <button className="btn btn-primary" type="submit" disabled={!duomenys || !id || siunciama}>
            {siunciama ? 'Saugoma…' : 'Patvirtinti pakeitimus'}
          </button>
        </div>
      </form>
    </DialogPage>
  );
}
