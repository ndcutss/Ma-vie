// Calcul des horaires de prière, entièrement hors-ligne (méthode astronomique classique).
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };

export const METHODS = {
  UOIF: { label: 'UOIF / France (12°)', fajr: 12, isha: 12 },
  MWL: { label: 'Ligue islamique mondiale (18° / 17°)', fajr: 18, isha: 17 },
  A15: { label: 'Angle 15°', fajr: 15, isha: 15 },
};

function sunPosition(jd) {
  const D = jd - 2451545.0;
  const g = fix(357.529 + 0.98560028 * D, 360);
  const q = fix(280.459 + 0.98564736 * D, 360);
  const L = fix(q + 1.915 * Math.sin(rad(g)) + 0.020 * Math.sin(rad(2 * g)), 360);
  const e = 23.439 - 0.00000036 * D;
  const RA = fix(deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))) / 15, 24);
  return { decl: deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L)))), eqt: q / 15 - RA };
}

function julian(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

export function prayerTimes(date, lat, lng, methodKey = 'UOIF', offsets = {}) {
  const m = METHODS[methodKey] || METHODS.UOIF;
  const y = date.getFullYear(), mo = date.getMonth() + 1, d = date.getDate();
  const tz = -new Date(y, mo - 1, d, 12).getTimezoneOffset() / 60;
  const jd = julian(y, mo, d) - lng / (15 * 24);
  const { decl, eqt } = sunPosition(jd + 0.5);
  const noon = fix(12 - eqt, 24);
  const T = angle => deg(Math.acos((-Math.sin(rad(angle)) - Math.sin(rad(decl)) * Math.sin(rad(lat))) / (Math.cos(rad(decl)) * Math.cos(rad(lat))))) / 15;
  const asrAngle = -deg(Math.atan(1 / (1 + Math.tan(rad(Math.abs(lat - decl))))));
  let fajr = noon - T(m.fajr), sunrise = noon - T(0.833), dhuhr = noon, asr = noon + T(asrAngle), maghrib = noon + T(0.833), isha = noon + T(m.isha);
  // Hautes latitudes (été en France) : règle de la portion de nuit.
  const night = 24 - (maghrib - sunrise);
  if (isNaN(fajr) || sunrise - fajr > m.fajr / 60 * night) fajr = sunrise - m.fajr / 60 * night;
  if (isNaN(isha) || isha - maghrib > m.isha / 60 * night) isha = maghrib + m.isha / 60 * night;
  const adj = h => h + tz - lng / 15;
  const out = { fajr, sunrise, dhuhr, asr, maghrib, isha };
  const res = {};
  for (const k in out) {
    let mins = Math.round(adj(out[k]) * 60) + (k === 'dhuhr' ? 1 : 0) + (Number(offsets[k]) || 0);
    mins = ((mins % 1440) + 1440) % 1440;
    res[k] = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  }
  return res;
}
