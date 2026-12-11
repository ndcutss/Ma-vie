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

// Requête GitHub avec délai maximum : un réseau faible ne bloque jamais la synchro.
async function call(u, opts = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 20000);
  try { return await fetch(u, { ...opts, signal: ctl.signal }); }
  catch { throw Object.assign(new Error('Hors ligne'), { offline: true }); }
  finally { clearTimeout(t); }
}
async function getRemote() {
  const r = await call(url() + '?t=' + Date.now(), { headers: headers(), cache: 'no-store' });
  if (r.status === 404) return null;
  if (r.status === 401 || r.status === 403) throw new Error('Clé refusée : vérifie la clé et ses droits sur le dépôt');
  if (!r.ok) throw new Error('GitHub a répondu ' + r.status);
  const j = await r.json();
  return { sha: j.sha, data: JSON.parse(b64d(j.content)) };
}
async function putRemote(sha) {
  // Copie figée de ce qui part : une saisie faite pendant l'envoi partira au tour suivant.
  const json = JSON.stringify(S.get()), sentAt = S.get().updatedAt;
  const body = { message: `Synchro ${new Date().toISOString()}`, content: b64e(json), ...(sha ? { sha } : {}) };
  const r = await call(url(), { method: 'PUT', headers: { ...headers(), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (r.status === 409 || r.status === 422) return false;
  if (!r.ok) throw new Error('Envoi refusé (' + r.status + ')');
  const j = await r.json(); cfg.sha = j.content.sha; cfg.pushedAt = sentAt; cfg.lastSync = new Date().toISOString(); persist();
  try { localStorage.setItem(BASE, json); } catch { localStorage.removeItem(BASE); }
  return true;
}

// « Base » = dernière version commune aux deux appareils. Elle permet de savoir
// ce que chaque appareil a changé depuis, et donc de fusionner sans rien perdre.
const BASE = 'mavie.sync.base';
function saveBase(st) { try { localStorage.setItem(BASE, JSON.stringify(st)); } catch { localStorage.removeItem(BASE); } }
function loadBase() { try { return JSON.parse(localStorage.getItem(BASE)); } catch { return null; } }

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const hasIds = arr => arr.every(x => isObj(x) && x.id != null);

// Fusion à 3 : garde les ajouts, modifications et suppressions des DEUX appareils.
// Si la même donnée a été changée des deux côtés, la modification la plus récente gagne.
export function merge(base, a, b, aWins) {
  if (same(a, b)) return a;
  if (same(base, a)) return b;
  if (same(base, b)) return a;
  if (isObj(a) && isObj(b)) {
    const bs = isObj(base) ? base : {}, out = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (k in a && k in b) out[k] = merge(bs[k], a[k], b[k], aWins);
      else if (k in a) { if (!(k in bs) || !same(bs[k], a[k])) out[k] = a[k]; }
      else if (!(k in bs) || !same(bs[k], b[k])) out[k] = b[k];
    }
    return out;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const bl = Array.isArray(base) ? base : [];
    if (hasIds(a) && hasIds(b) && hasIds(bl)) {
      const ma = new Map(a.map(x => [x.id, x])), mb = new Map(b.map(x => [x.id, x])), m0 = new Map(bl.map(x => [x.id, x]));
      const out = [];
      for (const x of a) {
        if (mb.has(x.id)) out.push(merge(m0.get(x.id), x, mb.get(x.id), aWins));
        else if (!m0.has(x.id) || !same(m0.get(x.id), x)) out.push(x); // ajouté ici, ou modifié ici alors que supprimé là-bas
      }
      for (const x of b) if (!ma.has(x.id) && (!m0.has(x.id) || !same(m0.get(x.id), x))) out.push(x);
      return out;
    }
    if ([a, b, bl].every(l => l.every(x => x === null || typeof x !== 'object'))) {
      const k = x => JSON.stringify(x), sa = new Set(a.map(k)), sb = new Set(b.map(k)), s0 = new Set(bl.map(k));
      return [...a.filter(x => sb.has(k(x)) || !s0.has(k(x))), ...b.filter(x => !sa.has(k(x)) && !s0.has(k(x)))];
    }
  }
  return aWins ? a : b;
}

// Réessai automatique quand le réseau ne répond pas : 30 s, 1 min, 2 min… jusqu'à 10 min.
let retryTimer = null, retryDelay = 30000;
function scheduleRetry() {
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => syncNow('retry'), retryDelay);
  retryDelay = Math.min(retryDelay * 2, 600000);
}
const pending = () => isOn() && S.get().updatedAt !== cfg.pushedAt;
const OFFLINE = () => pending() ? 'Hors ligne · tes changements sont gardés sur l\'appareil et partiront au retour du réseau' : 'Hors ligne';

let again = false;
export async function syncNow(reason = '') {
  if (!isOn()) return;
  if (busy) { again = true; return; } // une synchro tourne déjà : on en relancera une juste après
  if (!navigator.onLine) { setStatus(OFFLINE()); return; } // l'évènement « online » relancera la synchro
  busy = true; setStatus('Synchronisation…');
  try {
    const remote = await getRemote();
    const local = S.get();
    const localChanged = local.updatedAt !== cfg.pushedAt;
    const remoteChanged = !!remote && remote.sha !== cfg.sha;
    if (remoteChanged) {
      const base = loadBase();
      if (!localChanged || (!base && remote.data?.updatedAt > local.updatedAt)) {
        // Seul l'autre appareil a changé : on prend sa version (copie de secours gardée).
        if (localChanged) localStorage.setItem('mavie.backup', JSON.stringify(local));
        applying = true; S.replaceState(remote.data); applying = false;
        cfg.sha = remote.sha; cfg.pushedAt = S.get().updatedAt; cfg.lastSync = new Date().toISOString(); persist();
        saveBase(S.get());
        setStatus('À jour'); retryDelay = 30000; window.__app?.render(); return finish('pulled');
      }
      if (base) {
        // Les deux appareils ont changé (par ex. l'un était hors ligne) : on fusionne.
        localStorage.setItem('mavie.backup', JSON.stringify(local));
        const merged = merge(base, local, remote.data, local.updatedAt >= (remote.data?.updatedAt || ''));
        merged.updatedAt = new Date().toISOString();
        applying = true; S.replaceState(merged); applying = false;
        cfg.sha = remote.sha; persist();
        window.__app?.render();
      }
    }
    if (!remote || localChanged || remoteChanged) {
      let ok = await putRemote(remote?.sha);
      if (!ok) { again = true; } // l'autre appareil vient d'envoyer en même temps : on refusionne juste après
    } else { cfg.lastSync = new Date().toISOString(); persist(); if (!loadBase()) saveBase(local); }
    setStatus('À jour'); retryDelay = 30000; clearTimeout(retryTimer);
  } catch (e) {
    if (e.offline) { setStatus(OFFLINE()); scheduleRetry(); }
    else setStatus(e.message || 'Erreur de synchro');
  }
  return finish();
}
function finish(result) {
  busy = false;
  if (again) { again = false; setTimeout(() => syncNow('again'), 1000); }
  return result;
}
export async function connect({ owner, repo, token }) {
  cfg = { owner: owner.trim(), repo: repo.trim(), token: token.trim(), path: 'donnees.json' };
  const r = await call(`${API}/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`, { headers: headers() });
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
      cfg.sha = remote.sha; cfg.pushedAt = S.get().updatedAt; cfg.lastSync = new Date().toISOString(); persist(); saveBase(S.get()); setStatus('À jour');
      return 'pulled';
    }
    cfg.sha = remote.sha; persist();
    await putRemote(remote.sha); setStatus('À jour'); return 'pushed';
  }
  await putRemote(null); setStatus('À jour'); return 'pushed';
}
export function disconnect() { cfg = null; persist(); localStorage.removeItem(BASE); clearTimeout(retryTimer); setStatus(''); }

export function initSync() {
  S.onChange(() => { if (applying || !isOn()) return; clearTimeout(timer); timer = setTimeout(() => syncNow('change'), 4000); });
  document.addEventListener('visibilitychange', () => { if (!isOn()) return; if (document.visibilityState === 'visible') syncNow('open'); else { clearTimeout(timer); syncNow('hide'); } });
  window.addEventListener('online', () => { retryDelay = 30000; isOn() && syncNow('online'); });
  window.addEventListener('offline', () => isOn() && setStatus(OFFLINE()));
  if (isOn()) setTimeout(() => syncNow('start'), 800);
}
