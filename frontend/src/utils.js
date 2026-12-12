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
