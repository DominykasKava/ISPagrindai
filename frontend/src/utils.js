// Žinynų reikšmės (žr. database/schema.sql)
export const ROLE = { Vairuotojas: 1, Administratorius: 2, Aiksteles_savininkas: 3 };
export const ROLES = { 1: 'Vairuotojas', 2: 'Administratorius', 3: 'Aikštelės savininkas' };
export const ROLE_BADGE = { 1: 'badge-off', 2: 'badge-ok', 3: 'badge-info' };
export const BUSENOS = {
  1: { label: 'Laukia patvirtinimo', badge: 'badge-warn' },
  2: { label: 'Patvirtinta', badge: 'badge-ok' },
  3: { label: 'Atmesta', badge: 'badge-danger' }
};
export const DIENOS = { 1: 'Pirmadienis', 2: 'Antradienis', 3: 'Trečiadienis', 4: 'Ketvirtadienis', 5: 'Penktadienis', 6: 'Šeštadienis', 7: 'Sekmadienis' };

// Pagrindinis langas pagal rolę
export function pagrindinis(user) {
  return user?.Role === ROLE.Administratorius ? '/Administravimas/Admin_pagr' : '/Klientu_dalis/Vair_pagr';
}

export function money(v) {
  return Number(v || 0).toLocaleString('lt-LT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
}

function pad(n) { return String(n).padStart(2, '0'); }

export function hms(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60);
}

// "2026-12-12T09:30:00" -> "09:30"
export function laikas(iso) { return iso ? iso.slice(11, 16) : '—'; }
// "2026-12-12T09:30:00" -> "2026-12-12 09:30"
export function dataLaikas(iso) { return iso ? iso.slice(0, 10) + ' ' + iso.slice(11, 16) : '—'; }
// "08:00:00" -> "08:00"
export function hm(t) { return t ? t.slice(0, 5) : ''; }
// Laiko lauko reikšmė DB formatu ("08:00" -> "08:00:00")
export function laikasDB(t) { return t ? (t.length === 5 ? t + ':00' : t) : null; }
// Skaičiaus lauko reikšmė (tuščias -> null)
export function skaicius(v) { return v === '' || v === null || v === undefined ? null : Number(v); }

// Trukmė minutėmis -> "1 val. 9 min."
export function trukme(min) {
  if (min === null || min === undefined) return '—';
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return h > 0 ? `${h} val. ${m} min.` : `${m} min.`;
}

// Parkavimo suma (kaip backend'e): trukmė suapvalinama aukštyn iki zonos intervalo × tarifas / 60
export function suma(ms, tarifas, intervalas) {
  const iv = intervalas > 0 ? intervalas : 1;
  const intervalai = Math.max(1, Math.ceil(ms / 60000 / iv));
  return Math.round(intervalai * iv * tarifas / 60 * 100) / 100;
}

const DIENOS_TRUMP = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII' };

// Parkavimo zonų spalvos (išvedamos iš pavadinimo priešdėlio, nekeičiant DB schemos)
export const ZONOS_SPALVOS = [
  { key: 'raudona',  prefiksas: 'Raudonoji zona', label: 'Raudonoji', fill: '#D93829', stroke: '#9E2116' },
  { key: 'geltona',  prefiksas: 'Geltonoji zona', label: 'Geltonoji', fill: '#E9B949', stroke: '#B38314' },
  { key: 'melyna',   prefiksas: 'Mėlynoji zona',  label: 'Mėlynoji',  fill: '#2185D0', stroke: '#015A84' },
  { key: 'zalia',    prefiksas: 'Žalioji zona',   label: 'Žalioji',   fill: '#05B084', stroke: '#04785A' },
  { key: 'oranzine', prefiksas: 'Oranžinė zona',  label: 'Oranžinė',  fill: '#F08024', stroke: '#B85609' }
];

const SPALVOS_RE = /^(raudonoji|geltonoji|mėlynoji|melynoji|žalioji|zalioji|oranžinė|oranzine)\s+zona\s*[–-]\s*(.+)$/i;
const HEX_RE = /^\[(#[0-9a-fA-F]{6})\]\s*(.+)$/;

function patamsintiHex(hex, koef = 0.72) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * koef);
  const g = Math.round(((n >> 8) & 255) * koef);
  const b = Math.round((n & 255) * koef);
  return '#' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('');
}

function rastiSpalvaPagalZodi(tekstas) {
  const s = (tekstas || '').toLowerCase();
  if (s.includes('raudon')) return ZONOS_SPALVOS[0];
  if (s.includes('gelton')) return ZONOS_SPALVOS[1];
  if (s.includes('mėlyn') || s.includes('melyn')) return ZONOS_SPALVOS[2];
  if (s.includes('žali') || s.includes('zali')) return ZONOS_SPALVOS[3];
  if (s.includes('oranž') || s.includes('oranz')) return ZONOS_SPALVOS[4];
  return null;
}

export function spalvaPagalRakta(key) {
  if (typeof key === 'string' && /^#[0-9a-fA-F]{6}$/.test(key)) {
    const fill = key.toUpperCase();
    return { key: fill, prefiksas: null, label: 'Pasirinkta', fill, stroke: patamsintiHex(fill) };
  }
  return ZONOS_SPALVOS.find((c) => c.key === key) || ZONOS_SPALVOS[3];
}

// Iš DB įrašo ("Geltonoji zona – Laisvės alėja" arba "[#8E44AD] Centras") grąžina spalvą ir švarų pavadinimą
export function zonosSpalvaIrPavadinimas(zona) {
  const pilnas = zona?.Zonos_pavadinimas || '';
  const hmMatch = pilnas.match(HEX_RE);
  if (hmMatch) {
    return { spalva: spalvaPagalRakta(hmMatch[1]), pavadinimas: hmMatch[2].trim() };
  }
  const m = pilnas.match(SPALVOS_RE);
  if (m) {
    return { spalva: rastiSpalvaPagalZodi(m[1]) || ZONOS_SPALVOS[3], pavadinimas: m[2].trim() };
  }
  const isTeksto = rastiSpalvaPagalZodi(pilnas);
  if (isTeksto) return { spalva: isTeksto, pavadinimas: pilnas };
  const t = Number(zona?.Tarifas_val || 0);
  const pagalTarifa = t >= 2 ? ZONOS_SPALVOS[0] : t >= 1.5 ? ZONOS_SPALVOS[1] : t >= 1.1 ? ZONOS_SPALVOS[2] : t >= 0.8 ? ZONOS_SPALVOS[3] : ZONOS_SPALVOS[4];
  return { spalva: pagalTarifa, pavadinimas: pilnas };
}

// Sujungia spalvos priešdėlį (arba [#RRGGBB]) ir pavadinimą į DB lauką Zonos_pavadinimas
export function sujungtiZonosPavadinima(spalvosRaktas, pavadinimas) {
  const svarus = (pavadinimas || '').trim();
  if (!svarus) return '';
  if (SPALVOS_RE.test(svarus) || HEX_RE.test(svarus)) return svarus;
  if (typeof spalvosRaktas === 'string' && /^#[0-9a-fA-F]{6}$/.test(spalvosRaktas)) {
    return `[${spalvosRaktas.toUpperCase()}] ${svarus}`;
  }
  const sp = ZONOS_SPALVOS.find((c) => c.key === spalvosRaktas);
  return sp ? `${sp.prefiksas} – ${svarus}` : svarus;
}

// Ar zona šiuo metu apmokestinama pagal gyvą serverio laiką
export function arDabarMokama(laikai, serverioDate) {
  if (!laikai || laikai.length === 0 || !serverioDate) return { mokama: false, tekstas: 'Nemokama' };
  const diena = serverioDate.getDay() === 0 ? 7 : serverioDate.getDay();
  const dabar = pad(serverioDate.getHours()) + ':' + pad(serverioDate.getMinutes()) + ':' + pad(serverioDate.getSeconds());
  const aktyvus = laikai.find((l) => l.Diena === diena && dabar >= l.Pradzios_laikas && dabar <= l.Pabaigos_laikas);
  if (aktyvus) {
    if (hm(aktyvus.Pradzios_laikas) === '00:00' && hm(aktyvus.Pabaigos_laikas) >= '23:59') {
      return { mokama: true, tekstas: 'Mokama visą parą' };
    }
    return { mokama: true, tekstas: 'Mokama iki ' + hm(aktyvus.Pabaigos_laikas) };
  }
  return { mokama: false, tekstas: 'Šiuo metu nemokama' };
}

// Gyvo serverio laikrodžio tekstas (pvz., "Šeštadienis, 23:05:12")
export function formatServerioLaikas(d) {
  if (!d) return '';
  const diena = d.getDay() === 0 ? 7 : d.getDay();
  return `${DIENOS[diena]}, ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

// Ar GPS taškas (platuma, ilguma) patenka į zonos daugiakampį
export function taskasZonoje(platuma, ilguma, koordinates) {
  if (!koordinates || koordinates.length < 3) return false;
  let viduje = false;
  for (let i = 0, j = koordinates.length - 1; i < koordinates.length; j = i++) {
    const xi = koordinates[i].Ilguma, yi = koordinates[i].Platuma;
    const xj = koordinates[j].Ilguma, yj = koordinates[j].Platuma;
    const kerta = ((yi > platuma) !== (yj > platuma)) &&
      (ilguma < ((xj - xi) * (platuma - yi)) / (yj - yi) + xi);
    if (kerta) viduje = !viduje;
  }
  return viduje;
}

// Apmokestinimo laikų santrauka dialogui (pvz., "I–V 08:00–18:00, VI 10:00–16:00")
export function laikuSantrauka(laikai) {
  if (!laikai || laikai.length === 0) return 'Nenurodytas';
  const grupes = [];
  for (const l of [...laikai].sort((a, b) => a.Diena - b.Diena)) {
    const laikasStr = `${hm(l.Pradzios_laikas)}–${hm(l.Pabaigos_laikas)}`;
    const pask = grupes[grupes.length - 1];
    if (pask && pask.laikas === laikasStr && pask.iki === l.Diena - 1) {
      pask.iki = l.Diena;
    } else {
      grupes.push({ nuo: l.Diena, iki: l.Diena, laikas: laikasStr });
    }
  }
  return grupes
    .map((g) => (g.nuo === g.iki ? DIENOS_TRUMP[g.nuo] : `${DIENOS_TRUMP[g.nuo]}–${DIENOS_TRUMP[g.iki]}`) + ' ' + g.laikas)
    .join(', ');
}

// Formos duomenų validacija ir paruošimas API užklausai (Zon_kur, Zon_red)
export function paruostiZonosDuomenis(f, taskai, laikai) {
  const errors = {};
  if (!f.Zonos_pavadinimas || !f.Zonos_pavadinimas.trim()) errors.Zonos_pavadinimas = 'Šis laukas privalomas.';
  const tarifas = skaicius(f.Tarifas_val);
  if (tarifas === null || Number.isNaN(tarifas)) errors.Tarifas_val = 'Šis laukas privalomas.';
  else if (tarifas <= 0) errors.Tarifas_val = 'Tarifas turi būti didesnis už 0.';

  const intervalas = skaicius(f.Skaiciuojama_intervalas_min);
  if (intervalas !== null && (Number.isNaN(intervalas) || intervalas < 1))
    errors.Skaiciuojama_intervalas_min = 'Skaičiuojamas intervalas turi būti bent 1 min.';

  if (!taskai || taskai.length < 3) errors.Koordinates = 'Pažymėkite bent 3 zonos ribos taškus žemėlapyje.';

  const apmokestinimoLaikai = [];
  for (const r of laikai || []) {
    if (!r.Pradzios_laikas || !r.Pabaigos_laikas) {
      errors.Apmokestinimo_laikai = 'Nurodykite apmokestinimo pradžios ir pabaigos laiką.';
      break;
    }
    if (r.Pradzios_laikas >= r.Pabaigos_laikas) {
      errors.Apmokestinimo_laikai = 'Apmokestinimo pradžios laikas turi būti ankstesnis už pabaigos laiką.';
      break;
    }
    const dienos = r.Diena === '1-5' ? [1, 2, 3, 4, 5] : [Number(r.Diena)];
    for (const d of dienos) {
      apmokestinimoLaikai.push({
        Diena: d,
        Pradzios_laikas: laikasDB(r.Pradzios_laikas),
        Pabaigos_laikas: laikasDB(r.Pabaigos_laikas)
      });
    }
  }

  return {
    errors,
    duomenys: {
      Zonos_pavadinimas: sujungtiZonosPavadinima(f.Spalva, f.Zonos_pavadinimas),
      Adresas: f.Adresas?.trim() || null,
      Tarifas_val: tarifas,
      Skaiciuojama_intervalas_min: intervalas,
      Mokejimo_gavejas: f.Mokejimo_gavejas?.trim() || null,
      Ar_aktyvi: Boolean(f.Ar_aktyvi),
      Koordinates: taskai.map((t) => ({ Platuma: t.Platuma, Ilguma: t.Ilguma })),
      Apmokestinimo_laikai: apmokestinimoLaikai
    }
  };
}
