import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api.js';
import { money, trukme } from '../../utils.js';
import { BackLink } from '../../components/Navigacija.jsx';
import { Klaida } from '../../components/Forma.jsx';

// Ataskaitų langas: parkavimų skaičius ir bendra suma pagal zonas
export default function Atask_perz() {
  const [params] = useSearchParams();
  const uzklausa = params.toString();
  const [r, setR] = useState(null);
  const [klaida, setKlaida] = useState('');

  useEffect(() => {
    api('/ataskaitos?' + uzklausa).then(setR).catch((e) => setKlaida(e.message));
  }, [uzklausa]);

  const sk = (n) => n.toLocaleString('lt-LT');

  return (
    <main className="container">
      <div className="window-header">
        <div>
          <div className="window-kind">Puslapis</div>
          <h1>Ataskaitų langas</h1>
          <p className="window-desc">Sugeneruota ataskaita.</p>
        </div>
        <BackLink to="/Administravimas/Atask_gen" />
      </div>

      <Klaida>{klaida}</Klaida>

      {r && (
        <>
          <section className="card">
            <dl className="kv">
              <dt>Ataskaitos tipas</dt><dd>Zonų užimtumo</dd>
              <dt>Objektas</dt><dd>{params.get('zona') ? r.Zonos[0]?.Zonos_pavadinimas : 'Visos zonos'}</dd>
              <dt>Laikotarpis</dt><dd>{r.Nuo} – {r.Iki}</dd>
              <dt>Sugeneruota</dt><dd>{r.Sugeneruota}</dd>
            </dl>
          </section>

          <section className="card">
            <div className="stats" style={{ marginBottom: 16 }}>
              <div className="stat"><span className="hint label">Pasiparkavusių automobilių</span><span className="big-number">{sk(r.Is_viso_parkavimu)}</span></div>
              <div className="stat"><span className="hint label">Bendra suma</span><span className="big-number">{money(r.Is_viso_suma)}</span></div>
              <div className="stat"><span className="hint label">Vid. trukmė</span><span className="big-number">{trukme(r.Vid_trukme_min)}</span></div>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Zona</th><th className="num">Pasiparkavusių automobilių</th><th className="num">Vid. trukmė</th><th className="num">Bendra suma</th></tr></thead>
                <tbody>
                  {r.Zonos.map((z) => (
                    <tr key={z.id_Parkavimo_zona}>
                      <td>{z.Zonos_pavadinimas}</td>
                      <td className="num">{sk(z.Parkavimu_skaicius)}</td>
                      <td className="num">{trukme(z.Vid_trukme_min)}</td>
                      <td className="num">{money(z.Bendra_suma)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr><td>Iš viso</td><td className="num">{sk(r.Is_viso_parkavimu)}</td><td className="num">{trukme(r.Vid_trukme_min)}</td><td className="num">{money(r.Is_viso_suma)}</td></tr></tfoot>
              </table>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
