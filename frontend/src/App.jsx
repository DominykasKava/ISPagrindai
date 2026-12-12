import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { api } from './api.js';
import { AuthContext } from './auth.js';
import { ROLE } from './utils.js';
import Layout from './components/Layout.jsx';

import Prisijungimas from './pages/Prisijungimas.jsx';
// Klientų dalis
import Regsit from './pages/Klientu_dalis/Regsit.jsx';
import Vair_pagr from './pages/Klientu_dalis/Vair_pagr.jsx';
import Zon_info from './pages/Klientu_dalis/Zon_info.jsx';
import Auto_pas from './pages/Klientu_dalis/Auto_pas.jsx';
import Pask_perz from './pages/Klientu_dalis/Pask_perz.jsx';
import Pask_red from './pages/Klientu_dalis/Pask_red.jsx';
import Pask_sal from './pages/Klientu_dalis/Pask_sal.jsx';
import Ats_patv from './pages/Klientu_dalis/Ats_patv.jsx';
import Ivaz_tikr from './pages/Klientu_dalis/Ivaz_tikr.jsx';
// Aktyvus parkavimas
import Laikm from './pages/Aktyvus_parkavimas/Laikm.jsx';
import Mok from './pages/Aktyvus_parkavimas/Mok.jsx';
import PaySera_sas from './pages/Aktyvus_parkavimas/PaySera_sas.jsx';
import Banko_sas from './pages/Aktyvus_parkavimas/Banko_sas.jsx';
// Parkavimo zonos
import Zon_vald from './pages/Parkavimo_zonos/Zon_vald.jsx';
import Zon_sal from './pages/Parkavimo_zonos/Zon_sal.jsx';
import Zon_kur from './pages/Parkavimo_zonos/Zon_kur.jsx';
import Zon_prid_patv from './pages/Parkavimo_zonos/Zon_prid_patv.jsx';
import Zon_red from './pages/Parkavimo_zonos/Zon_red.jsx';
import Zon_red_patv from './pages/Parkavimo_zonos/Zon_red_patv.jsx';
// Privačios parkavimo vietos
import Aiks_sav_pagr from './pages/Privacios_parkavimo_vietos/Aiks_sav_pagr.jsx';
import Aiks_regist from './pages/Privacios_parkavimo_vietos/Aiks_regist.jsx';
import Aiks_red from './pages/Privacios_parkavimo_vietos/Aiks_red.jsx';
import Aiks_info from './pages/Privacios_parkavimo_vietos/Aiks_info.jsx';
import Aiks_sal from './pages/Privacios_parkavimo_vietos/Aiks_sal.jsx';
import Auto_nr_ived from './pages/Privacios_parkavimo_vietos/Auto_nr_ived.jsx';
// Administravimas
import Admin_pagr from './pages/Administravimas/Admin_pagr.jsx';
import Naud_perz from './pages/Administravimas/Naud_perz.jsx';
import Naud_red from './pages/Administravimas/Naud_red.jsx';
import Naud_sal from './pages/Administravimas/Naud_sal.jsx';
import Uzkl_perz from './pages/Administravimas/Uzkl_perz.jsx';
import Uzkl_patv from './pages/Administravimas/Uzkl_patv.jsx';
import Atask_gen from './pages/Administravimas/Atask_gen.jsx';
import Atask_perz from './pages/Administravimas/Atask_perz.jsx';
import Sabl_perz from './pages/Administravimas/Sabl_perz.jsx';
import Sabl_kur from './pages/Administravimas/Sabl_kur.jsx';
import Sabl_red from './pages/Administravimas/Sabl_red.jsx';
import Sabl_sal from './pages/Administravimas/Sabl_sal.jsx';
import Sabl_diz from './pages/Administravimas/Sabl_diz.jsx';
import Pran_siunt from './pages/Administravimas/Pran_siunt.jsx';
import Pran_perz from './pages/Administravimas/Pran_perz.jsx';

const ADMIN = [ROLE.Administratorius];
const SAVININKAS = [ROLE.Aiksteles_savininkas, ROLE.Administratorius];

// Maršrutai – po vieną kiekvienam prototipo langui (navigavimo plano «boundary» klasei)
const ROUTES = [
  { path: '/', element: <Prisijungimas />, viesas: true },
  { path: '/Klientu_dalis/Regsit', element: <Regsit />, viesas: true },
  { path: '/Klientu_dalis/Vair_pagr', element: <Vair_pagr /> },
  { path: '/Klientu_dalis/Zon_info', element: <Zon_info /> },
  { path: '/Klientu_dalis/Auto_pas', element: <Auto_pas />, dialogas: true },
  { path: '/Klientu_dalis/Pask_perz', element: <Pask_perz /> },
  { path: '/Klientu_dalis/Pask_red', element: <Pask_red /> },
  { path: '/Klientu_dalis/Pask_sal', element: <Pask_sal />, dialogas: true },
  { path: '/Klientu_dalis/Ats_patv', element: <Ats_patv />, dialogas: true },
  { path: '/Klientu_dalis/Ivaz_tikr', element: <Ivaz_tikr /> },

  { path: '/Aktyvus_parkavimas/Laikm', element: <Laikm /> },
  { path: '/Aktyvus_parkavimas/Mok', element: <Mok /> },
  { path: '/Aktyvus_parkavimas/PaySera_sas', element: <PaySera_sas />, isorinis: true },
  { path: '/Aktyvus_parkavimas/Banko_sas', element: <Banko_sas />, isorinis: true },

  { path: '/Parkavimo_zonos/Zon_vald', element: <Zon_vald />, roles: ADMIN },
  { path: '/Parkavimo_zonos/Zon_sal', element: <Zon_sal />, roles: ADMIN, dialogas: true },
  { path: '/Parkavimo_zonos/Zon_kur', element: <Zon_kur />, roles: ADMIN },
  { path: '/Parkavimo_zonos/Zon_prid_patv', element: <Zon_prid_patv />, roles: ADMIN, dialogas: true },
  { path: '/Parkavimo_zonos/Zon_red', element: <Zon_red />, roles: ADMIN },
  { path: '/Parkavimo_zonos/Zon_red_patv', element: <Zon_red_patv />, roles: ADMIN, dialogas: true },

  { path: '/Privacios_parkavimo_vietos/Aiks_sav_pagr', element: <Aiks_sav_pagr />, roles: SAVININKAS },
  { path: '/Privacios_parkavimo_vietos/Aiks_regist', element: <Aiks_regist />, roles: SAVININKAS },
  { path: '/Privacios_parkavimo_vietos/Aiks_red', element: <Aiks_red />, roles: SAVININKAS },
  { path: '/Privacios_parkavimo_vietos/Aiks_info', element: <Aiks_info />, roles: SAVININKAS },
  { path: '/Privacios_parkavimo_vietos/Aiks_sal', element: <Aiks_sal />, roles: SAVININKAS, dialogas: true },
  { path: '/Privacios_parkavimo_vietos/Auto_nr_ived', element: <Auto_nr_ived />, roles: SAVININKAS },

  { path: '/Administravimas/Admin_pagr', element: <Admin_pagr />, roles: ADMIN },
  { path: '/Administravimas/Naud_perz', element: <Naud_perz />, roles: ADMIN },
  { path: '/Administravimas/Naud_red', element: <Naud_red />, roles: ADMIN },
  { path: '/Administravimas/Naud_sal', element: <Naud_sal />, roles: ADMIN, dialogas: true },
  { path: '/Administravimas/Uzkl_perz', element: <Uzkl_perz />, roles: ADMIN },
  { path: '/Administravimas/Uzkl_patv', element: <Uzkl_patv />, roles: ADMIN, dialogas: true },
  { path: '/Administravimas/Atask_gen', element: <Atask_gen />, roles: ADMIN },
  { path: '/Administravimas/Atask_perz', element: <Atask_perz />, roles: ADMIN },
  { path: '/Administravimas/Sabl_perz', element: <Sabl_perz />, roles: ADMIN },
  { path: '/Administravimas/Sabl_kur', element: <Sabl_kur />, roles: ADMIN },
  { path: '/Administravimas/Sabl_red', element: <Sabl_red />, roles: ADMIN },
  { path: '/Administravimas/Sabl_sal', element: <Sabl_sal />, roles: ADMIN, dialogas: true },
  { path: '/Administravimas/Sabl_diz', element: <Sabl_diz />, roles: ADMIN },
  { path: '/Administravimas/Pran_siunt', element: <Pran_siunt />, roles: ADMIN },
  { path: '/Administravimas/Pran_perz', element: <Pran_perz />, roles: ADMIN }
];

export default function App() {
  // undefined – dar tikrinama, null – neprisijungęs
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    api('/auth/me').then(setUser).catch(() => setUser(null));
  }, []);

  if (user === undefined) return null;

  return (
    <AuthContext.Provider value={{ user, setUser }}>
      <Routes>
        {ROUTES.map((r) => <Route key={r.path} path={r.path} element={<Layout route={r} />} />)}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthContext.Provider>
  );
}
