// Synchronisation iPhone ↔ iPad via un dépôt GitHub PRIVÉ (fichier donnees.json).
// La clé d'accès reste uniquement sur l'appareil (jamais dans l'export).
import * as S from './store.js';

const KEY = 'mavie.sync';
const API = 'https://api.github.com';
let cfg = load(), timer = null, busy = false, applying = false, status = '';
const listeners = new Set();

function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } }
function persist() { if (cfg) localStorage.setItem(KEY, JSON.stringify(cfg)); else localStorage.removeItem(KEY); }
function setStatus(s) { status = s; listeners.forEach(f => f(s)); }
export const onStatus = f => { listeners.add(f); return () => listeners.delete(f); };
export const getConfig = () => cfg && { owner: cfg.owner, repo: cfg.repo, lastSync: cfg.lastSync };
export const getStatus = () => status;
export const isOn = () => !!(cfg && cfg.token);

const b64e = s => btoa(unescape(encodeURIComponent(s)));
const b64d = s => decodeURIComponent(escape(atob(s.replace(/\n/g, ''))));
const url = () => `${API}/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${cfg.path || 'donnees.json'}`;
const headers = () => ({ Authorization: `Bearer ${cfg.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' });

async function getRemote() {
  const r = await fetch(url() + '?t=' + Date.now(), { headers: headers(), cache: 'no-store' });
  if (r.status === 404) return null;
  if (r.status === 401 || r.status === 403) throw new Error('Clé refusée : vérifie la clé et ses droits sur le dépôt');
  if (!r.ok) throw new Error('GitHub a répondu ' + r.status);
  const j = await r.json();
  return { sha: j.sha, data: JSON.parse(b64d(j.content)) };
}
async function putRemote(sha) {
  const st = S.get();
  const body = { message: `Synchro ${new Date().toISOString()}`, content: b64e(JSON.stringify(st)), ...(sha ? { sha } : {}) };
  const r = await fetch(url(), { method: 'PUT', headers: { ...headers(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (r.status === 409 || r.status === 422) return false;
  if (!r.ok) throw new Error('Envoi refusé (' + r.status + ')');
  const j = await r.json(); cfg.sha = j.content.sha; cfg.pushedAt = st.updatedAt; cfg.lastSync = new Date().toISOString(); persist();
  return true;
}

// Fusion simple : la version modifiée le plus récemment gagne.
// L'ancienne version locale est gardée en copie de secours sur l'appareil.
export async function syncNow(reason = '') {
  if (!isOn() || busy || !navigator.onLine) { if (!navigator.onLine) setStatus('Hors ligne · synchro au retour du réseau'); return; }
  busy = true; setStatus('Synchronisation…');
  try {
    const remote = await getRemote();
    const local = S.get();
    const localChanged = local.updatedAt !== cfg.pushedAt;
    if (remote && remote.sha !== cfg.sha && remote.data?.updatedAt > local.updatedAt) {
      // Une version plus récente vient de l'autre appareil
      localStorage.setItem('mavie.backup', JSON.stringify(local));
      applying = true; S.replaceState(remote.data); applying = false;
      cfg.sha = remote.sha; cfg.pushedAt = S.get().updatedAt; cfg.lastSync = new Date().toISOString(); persist();
      setStatus('À jour'); window.__app?.render(); busy = false; return 'pulled';
    }
    if (!remote || localChanged || remote.sha !== cfg.sha) {
      let ok = await putRemote(remote?.sha);
      if (!ok) { const again = await getRemote(); ok = await putRemote(again?.sha); }
    } else { cfg.lastSync = new Date().toISOString(); persist(); }
    setStatus('À jour');
  } catch (e) { setStatus(e.message || 'Erreur de synchro'); }
  busy = false;
}
export async function connect({ owner, repo, token }) {
  cfg = { owner: owner.trim(), repo: repo.trim(), token: token.trim(), path: 'donnees.json' };
  const r = await fetch(`${API}/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`, { headers: headers() });
  if (!r.ok) { cfg = null; throw new Error(r.status === 404 ? 'Dépôt introuvable : vérifie le nom, et que la clé a accès à ce dépôt' : 'Clé refusée (' + r.status + ')'); }
  const info = await r.json();
  if (!info.private) { cfg = null; throw new Error('Ce dépôt est public : pour protéger tes données, utilise un dépôt PRIVÉ'); }
  persist();
  const remote = await getRemote();
  if (remote) {
    const when = new Date(remote.data?.updatedAt || 0).toLocaleString('fr-FR');
    const takeRemote = confirm(`Des données existent déjà en ligne (modifiées le ${when}).\n\nOK : les récupérer sur cet appareil (conseillé pour ton 2e appareil).\nAnnuler : les remplacer par les données de cet appareil.`);
    if (takeRemote) {
      localStorage.setItem('mavie.backup', JSON.stringify(S.get()));
      applying = true; S.replaceState(remote.data); applying = false;
      cfg.sha = remote.sha; cfg.pushedAt = S.get().updatedAt; cfg.lastSync = new Date().toISOString(); persist(); setStatus('À jour');
      return 'pulled';
    }
    cfg.sha = remote.sha; persist();
    await putRemote(remote.sha); setStatus('À jour'); return 'pushed';
  }
  await putRemote(null); setStatus('À jour'); return 'pushed';
}
export function disconnect() { cfg = null; persist(); setStatus(''); }

export function initSync() {
  S.onChange(() => { if (applying || !isOn()) return; clearTimeout(timer); timer = setTimeout(() => syncNow('change'), 4000); });
  document.addEventListener('visibilitychange', () => { if (!isOn()) return; if (document.visibilityState === 'visible') syncNow('open'); else { clearTimeout(timer); syncNow('hide'); } });
  window.addEventListener('online', () => isOn() && syncNow('online'));
  if (isOn()) setTimeout(() => syncNow('start'), 800);
}
