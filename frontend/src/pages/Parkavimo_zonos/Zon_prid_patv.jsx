import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { laikuSantrauka, money, zonosSpalvaIrPavadinimas } from '../../utils.js';
import DialogPage from '../../components/DialogPage.jsx';
import { Klaida } from '../../components/Forma.jsx';

// Zonos pridėjimo patvirtinimo langas (2.2.19)
export default function Zon_prid_patv() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const duomenys = state?.duomenys;
  const forma = state?.forma;
  const info = duomenys ? zonosSpalvaIrPavadinimas(duomenys) : null;
  const [klaida, setKlaida] = useState('');
  const [errors, setErrors] = useState({});
  const [siunciama, setSiunciama] = useState(false);

  async function patvirtinti(e) {
    e.preventDefault();
    if (!duomenys || siunciama) return;
    setKlaida('');
    setSiunciama(true);
    try {
      await api('/zonos', { method: 'POST', body: duomenys });
      navigate('/Parkavimo_zonos/Zon_vald', { replace: true, state: { sekme: 'Zona sėkmingai pridėta.' } });
    } catch (err) {
      setKlaida(err.message);
      setErrors(err.errors || {});
      setSiunciama(false);
    }
  }

  function atsaukti(e) {
    e.preventDefault();
    navigate('/Parkavimo_zonos/Zon_kur', { replace: true, state: forma ? { forma, errors } : undefined });
  }

  return (
    <DialogPage fonas="/Parkavimo_zonos/Zon_kur">
      <form className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title" noValidate onSubmit={patvirtinti}>
        <div className="window-header">
          <div>
            <div className="window-kind">Dialogas</div>
            <h1 id="dlg-title">Zonos pridėjimo patvirtinimo langas</h1>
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
              <p>Ar patvirtinate naujos zonos sukūrimą?</p>
              <dl className="kv">
                <dt>Zona</dt>
                <dd style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  <span style={{ width: 11, height: 11, borderRadius: '50%', background: info.spalva.fill, border: `1.5px solid ${info.spalva.stroke}` }} />
                  {info.pavadinimas} ({info.spalva.label})
                </dd>
                <dt>Tarifas</dt><dd>{money(duomenys.Tarifas_val)} / val.</dd>
                <dt>Ribos taškų</dt><dd>{duomenys.Koordinates.length}</dd>
                <dt>Apmokestinimo laikas</dt><dd>{laikuSantrauka(duomenys.Apmokestinimo_laikai)}</dd>
              </dl>
            </>
          ) : (
            <p className="muted">Nėra zonos duomenų patvirtinimui. Grįžkite į zonos įvedimo langą.</p>
          )}
        </div>
        <div className="dialog-actions">
          <a className="btn btn-secondary" href="/Parkavimo_zonos/Zon_kur" onClick={atsaukti}>{klaida ? 'Grįžti ir taisyti' : 'Atšaukti'}</a>
          <button className="btn btn-primary" type="submit" disabled={!duomenys || siunciama}>
            {siunciama ? 'Saugoma…' : 'Patvirtinti'}
          </button>
        </div>
      </form>
    </DialogPage>
  );
}
