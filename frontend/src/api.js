// Vienas mažas API helper'is: fetch su cookie, JSON ir klaidos pranešimu.
// Klaida turi .message (lietuviškas pranešimas), .status ir .errors (laukų klaidos).
// form – FormData (multipart/form-data, pvz., nuotraukos įkėlimas); tada body nenaudojamas.
export async function api(path, { method = 'GET', body, form } = {}) {
  let res;
  try {
    res = await fetch('/api' + path, {
      method,
      credentials: 'include',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
      body: form !== undefined ? form : body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch {
    throw klaida('Nepavyko susisiekti su serveriu.', 0);
  }

  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* ne JSON atsakymas */ }

  if (!res.ok) {
    // Sesija pasibaigė – grąžinama į prisijungimo langą
    if (res.status === 401 && !path.startsWith('/auth/')) window.location.assign('/');
    let msg = data?.message;
    if (!msg) {
      if (res.status === 401) msg = 'Prisijunkite prie sistemos.';
      else if (res.status === 403) msg = 'Neturite teisių šiam veiksmui.';
      else if (res.status >= 500) msg = 'Serverio klaida. Patikrinkite, ar paleistas backend\'as ir duomenų bazė.';
      else msg = 'Įvyko klaida (' + res.status + ').';
    }
    throw klaida(msg, res.status, data?.errors);
  }
  return data;
}

function klaida(message, status, errors) {
  const e = new Error(message);
  e.status = status;
  e.errors = errors || {};
  return e;
}
