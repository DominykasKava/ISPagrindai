import { useEffect } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth.js';
import { ROLE, ROLES, pagrindinis } from '../utils.js';

// Paskutinis atidarytas (ne dialogo) langas – rodomas atsijungimo dialogo fone
let paskutinis = null;
export function paskutinisPuslapis(user) {
  return paskutinis || pagrindinis(user);
}

const VISI = [ROLE.Vairuotojas, ROLE.Administratorius, ROLE.Aiksteles_savininkas];

// Navigacija pagal rolę (perimta iš prototipo assets/app.js buildNav)
const NAV = [
  { label: 'Vairuotojo langas', window: 'Vairuotojo pagrindinis langas', href: '/Klientu_dalis/Vair_pagr', roles: VISI,
    match: ['/Klientu_dalis/Vair_pagr', '/Klientu_dalis/Zon_info', '/Klientu_dalis/Auto_pas', '/Aktyvus_parkavimas/'] },
  { label: 'Įvažiavimo tikrinimas', window: 'Įvažiavimo tikrinimo langas', href: '/Klientu_dalis/Ivaz_tikr', roles: VISI,
    match: ['/Klientu_dalis/Ivaz_tikr'] },
  { label: 'Aikštelės savininko langas', window: 'Aikštelės savininko pagrindinis langas', href: '/Privacios_parkavimo_vietos/Aiks_sav_pagr',
    roles: [ROLE.Aiksteles_savininkas, ROLE.Administratorius], match: ['/Privacios_parkavimo_vietos/'] },
  { label: 'Administratoriaus langas', window: 'Administratoriaus pagrindinis langas', href: '/Administravimas/Admin_pagr',
    roles: [ROLE.Administratorius], match: ['/Administravimas/', '/Parkavimo_zonos/'] }
];

function NavLink({ to, title, active, className, children }) {
  return (
    <Link to={to} title={title} className={className + (active ? ' active' : '')} aria-current={active ? 'page' : undefined}>
      {children}
    </Link>
  );
}

// Bendras karkasas: prieigos patikrinimas, viršutinė juosta su navigacija ir puslapio turinys.
// route: { path, element, viesas (be prisijungimo), roles (leidžiamos rolės), dialogas / isorinis (be juostos) }
export default function Layout({ route }) {
  const { user } = useAuth();
  const location = useLocation();
  const beJuostos = route.dialogas || route.isorinis;

  useEffect(() => {
    if (!beJuostos) paskutinis = location.pathname + location.search;
  }, [beJuostos, location]);

  // Neprisijungęs naudotojas nukreipiamas į prisijungimo langą, prisijungęs – iš jo į pagrindinį langą
  if (!route.viesas && !user) return <Navigate to="/" replace />;
  if (route.viesas && user) return <Navigate to={pagrindinis(user)} replace />;

  const leidziama = !route.roles || route.roles.includes(user?.Role);
  const turinys = leidziama ? route.element : (
    <main className="container narrow">
      <div className="window-header"><div><div className="window-kind">Klaida</div><h1>Prieiga negalima</h1></div></div>
      <div className="alert alert-error"><span className="icon">✕</span><span>Neturite teisių atidaryti šio lango.</span></div>
      <Link className="btn btn-secondary" to={pagrindinis(user)}>Į pagrindinį langą</Link>
    </main>
  );
  if (beJuostos) return turinys;

  const kelias = location.pathname;
  const aktyvus = (m) => m.some((x) => kelias.startsWith(x));

  return (
    <>
      <header className={'topbar' + (user ? ' has-nav' : '')}>
        <div className="brand"><span className="brand-mark">P</span>Parktronikai <small>Parkavimo vietų informacinė sistema</small></div>
        {user ? (
          <>
            <nav className="mainnav" aria-label="Pagrindinė navigacija">
              {NAV.filter((n) => n.roles.includes(user.Role)).map((n) => (
                <NavLink key={n.href} to={n.href} title={n.window} active={aktyvus(n.match)} className="nav-link">{n.label}</NavLink>
              ))}
            </nav>
            <div className="nav-right">
              <span className="role-badge" title={user.Vardas + ' ' + user.Pavarde}>Rolė: {ROLES[user.Role]}</span>
              <NavLink to="/Klientu_dalis/Pask_perz" title="Paskyros peržiūros langas" active={aktyvus(['/Klientu_dalis/Pask_'])} className="nav-link nav-account">
                <svg className="icon-user" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
                </svg>
                <span>Paskyra</span>
              </NavLink>
              <NavLink to="/Klientu_dalis/Ats_patv" title="Atsijungimo patvirtinimo langas" className="nav-link nav-logout">Atsijungti</NavLink>
            </div>
          </>
        ) : (
          <span className="role-badge">Svečias (neprisijungęs)</span>
        )}
      </header>
      {turinys}
    </>
  );
}
