// Code d'ouverture : demandé à chaque ouverture de l'app sur cet appareil.
// Seule une empreinte du code est gardée (jamais le code lui-même).
const KEY = 'mavie.lock';
const RELOCK_MS = 60 * 1000; // reverrouille après 1 min en arrière-plan
let hiddenAt = 0;

const get = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
export const isSet = () => !!get();
async function hash(pin, salt) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export async function setPin(pin) { const salt = crypto.getRandomValues(new Uint32Array(4)).join('-'); localStorage.setItem(KEY, JSON.stringify({ salt, hash: await hash(pin, salt) })); }
export function clearPin() { localStorage.removeItem(KEY); }
export async function check(pin) { const l = get(); return !l || (await hash(pin, l.salt)) === l.hash; }

// Pavé numérique plein écran
export function askPin({ title = 'Entre ton code', cancel = false, forgot = true } = {}) {
  return new Promise(resolve => {
    const el = document.createElement('div');
    el.className = 'lockscr';
    el.innerHTML = `<div class="lk-in"><div class="lk-logo">Ma Vie</div><div class="lk-t">${title}</div><div class="lk-dots">${'<i></i>'.repeat(4)}</div>
      <div class="lk-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-n="${n}">${n}</button>`).join('')}<button data-x="${cancel ? 'cancel' : 'forgot'}" class="lk-s">${cancel ? 'Annuler' : forgot ? 'Oublié ?' : ''}</button><button data-n="0">0</button><button data-x="del" class="lk-s">⌫</button></div></div>`;
    document.body.appendChild(el); document.body.classList.add('locked');
    let v = '';
    const dots = () => el.querySelectorAll('.lk-dots i').forEach((d, i) => d.classList.toggle('on', i < v.length));
    const done = r => { el.remove(); document.body.classList.remove('locked'); resolve(r); };
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.x === 'del') { v = v.slice(0, -1); dots(); return; }
      if (b.dataset.x === 'cancel') return done(null);
      if (b.dataset.x === 'forgot') {
        if (confirm("Code oublié ?\n\nPour ta sécurité, la seule solution est d'effacer l'app sur cet appareil. Tu récupéreras tout en réactivant la synchro avec ta clé GitHub.\n\nEffacer maintenant ?") && confirm('Vraiment tout effacer sur cet appareil ?')) { localStorage.clear(); location.reload(); }
        return;
      }
      if (v.length >= 4) return;
      v += b.dataset.n; dots();
      if (v.length === 4) setTimeout(() => done(v), 120);
    });
  });
}
async function unlockLoop() {
  for (;;) {
    const p = await askPin();
    if (await check(p)) return;
    navigator.vibrate && navigator.vibrate(120);
  }
}
// À appeler avant d'afficher l'app
export async function gate() {
  if (isSet()) await unlockLoop();
  document.addEventListener('visibilitychange', async () => {
    if (!isSet()) return;
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); document.body.classList.add('blur'); }
    else { document.body.classList.remove('blur'); if (hiddenAt && Date.now() - hiddenAt > RELOCK_MS && !document.querySelector('.lockscr')) await unlockLoop(); }
  });
}
