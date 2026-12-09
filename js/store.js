// Stockage local : tout reste sur l'appareil (localStorage), avec sauvegarde automatique.
const KEY = 'mavie.v1';
const listeners = new Set();

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const iso = (d = new Date()) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
export const today = () => iso();
export const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);

const DEFAULT = () => ({
  version: 1,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  settings: { name: '', pinned: ['planning', 'religion', 'ecole'], hideCycleOnToday: false, footballEnabled: false },
  tasks: [],          // {id,title,section,date,time,priority,done,doneAt,postponed,repeat,remind,duration}
  appointments: [],   // {id,title,date,time,place,section,bring}
  habits: null,       // initialisé par la section Objectifs
  habitLog: {},       // {date: {habitId:true}}
  goals: [],
  religion: null,
  school: null,
  langs: null,
  sport: null,
  finances: null,
  health: null,
  cycle: null,
  business: null,
  home: null,
  journal: null,
});

let state;
try { state = JSON.parse(localStorage.getItem(KEY)) || DEFAULT(); }
catch { state = DEFAULT(); }
state = { ...DEFAULT(), ...state, settings: { ...DEFAULT().settings, ...(state.settings || {}) } };

let saveTimer;
export function save() {
  state.updatedAt = new Date().toISOString();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.error(e); }
  }, 120);
  listeners.forEach(f => f(state));
}
export function saveNow() { clearTimeout(saveTimer); localStorage.setItem(KEY, JSON.stringify(state)); }
window.addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveNow(); });

export const get = () => state;
export function update(fn) { fn(state); save(); }
export function onChange(f) { listeners.add(f); return () => listeners.delete(f); }

// Initialise une partie de l'état si elle n'existe pas encore.
export function ensure(key, init) {
  if (state[key] == null) { state[key] = init(); saveNow(); }
  return state[key];
}

export function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `ma-vie-sauvegarde-${today()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function importData(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || !('settings' in data)) throw new Error('Fichier non reconnu');
  state = { ...DEFAULT(), ...data };
  saveNow();
  listeners.forEach(f => f(state));
}

export function replaceState(data) { state = { ...DEFAULT(), ...data }; saveNow(); listeners.forEach(f => f(state)); }
