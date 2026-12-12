import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';

// Mokėjimo kortelės susiejimas (Kasparas, 2.2.12 sąlyga „susieta kortelė“). Rodoma paskyros peržiūros lange.
// Su Stripe (bandomasis režimas) kortelė įvedama Stripe puslapyje; grįžus ?kortele=ok&session_id=… patvirtinama.
export default function MokejimoKortele() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [k, setK] = useState(null);
  const [zinute, setZinute] = useState('');
  const [klaida, setKlaida] = useState('');
  const [siunciama, setSiunciama] = useState(false);

  async function ikelti() {
    setK(await api('/mokejimai/kortele'));
  }

  useEffect(() => {
    const busena = params.get('kortele');
    const sessionId = params.get('session_id');
    async function pradzia() {
      if (busena) {
        navigate('/Klientu_dalis/Pask_perz', { replace: true });
        if (busena === 'atsaukta') setKlaida('Kortelės susiejimas atšauktas.');
        else if (sessionId) {
          try { setZinute((await api('/mokejimai/kortele/patvirtinti', { method: 'POST', body: { session_id: sessionId } })).message); }
          catch (e) { setKlaida(e.message); }
        }
      }
      await ikelti();
    }
    pradzia().catch((e) => setKlaida(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function susieti() {
    setZinute(''); setKlaida(''); setSiunciama(true);
    try {
      const r = await api('/mokejimai/kortele/susieti', { method: 'POST' });
      if (r.Nuoroda) { window.location.assign(r.Nuoroda); return; }
      setZinute(r.message);
      await ikelti();
    } catch (e) { setKlaida(e.message); }
    setSiunciama(false);
  }

  async function atsieti() {
    setZinute(''); setKlaida(''); setSiunciama(true);
    try {
      setZinute((await api('/mokejimai/kortele', { method: 'DELETE' })).message);
      await ikelti();
    } catch (e) { setKlaida(e.message); }
    setSiunciama(false);
  }

  if (!k) return <span className="muted">{klaida || '—'}</span>;
  return (
    <>
      {k.Susieta ? <span className="badge badge-ok">Susieta</span> : <span className="badge badge-off">Nesusieta</span>}
      {k.Aprasas && <> {k.Aprasas}</>}
      <div style={{ marginTop: 6 }}>
        {k.Susieta
          ? <button type="button" className="btn btn-secondary btn-sm" onClick={atsieti} disabled={siunciama}>Atsieti kortelę</button>
          : <button type="button" className="btn btn-secondary btn-sm" onClick={susieti} disabled={siunciama}>Susieti kortelę</button>}
      </div>
      {!k.Susieta && <div className="hint">{k.Stripe ? 'Kortelė įvedama Stripe bandomajame puslapyje (pvz., 4242 4242 4242 4242) – pinigai nenuskaitomi.' : 'Mokėjimų sistema nesukonfigūruota – bus susieta imitacinė kortelė.'}</div>}
      {zinute && <div className="hint">✓ {zinute}</div>}
      {klaida && <span className="field-error">{klaida}</span>}
    </>
  );
}
