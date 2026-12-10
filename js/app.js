import * as store from './store.js';
import { ic, esc, initSheet, openSheet, closeSheet, toast, formSheet } from './ui.js';
import * as sync from './sync.js';
import * as lock from './lock.js';

// Les 12 espaces de l'app
export const TABS = [
  ['aujourdhui', "Aujourd'hui", 'home'],
  ['religion', 'Religion', 'moon'],
  ['ecole', 'École / Alternance', 'book'],
  ['langues', 'Langues', 'lang'],
  ['sport', 'Sport', 'sport'],
  ['planning', 'Planning / Tâches', 'list'],
  ['finances', 'Finances', 'wallet'],
  ['sante', 'Santé / Bien-être', 'heart'],
  ['business', 'Business / Projets', 'brief'],
  ['maison', 'Maison / Admin', 'house'],
  ['objectifs', 'Objectifs / Habitudes', 'target'],
  ['journal', 'Journal / Idées', 'pen'],
];
const SHORT = { aujourdhui: "Aujourd'hui", planning: 'Planning', ecole: 'École', sante: 'Santé', business: 'Business', maison: 'Maison', objectifs: 'Objectifs', journal: 'Journal' };
const short = id => SHORT[id] || TABS.find(t => t[0] === id)?.[1] || id;

const modules = {};
async function load(id) {
  if (!modules[id]) {
    try { modules[id] = (await import(`./sections/${id}.js`)).default; }
    catch (e) { console.error(e); modules[id] = { render: el => { el.innerHTML = `<div class="empty">Section en construction</div>`; } }; }
  }
  return modules[id];
}

let current = null, sub = null;
const main = () => document.getElementById('main');

export function go(id, subview = null) {
  const h = '#' + id + (subview ? '/' + subview : '');
  if (location.hash !== h) location.hash = h; else route();
}

async function route() {
  const [id, ...rest] = (location.hash.slice(1) || 'aujourdhui').split('/');
  const tab = TABS.find(t => t[0] === id) ? id : (id === 'reglages' ? 'reglages' : 'aujourdhui');
  const changed = tab !== current;
  current = tab; sub = rest.join('/') || null;
  closeSheet();
  buildNav();
  await render();
  if (changed) window.scrollTo(0, 0);
}

export async function render() {
  const el = main();
  if (current === 'reglages') { renderSettings(el); return; }
  const m = await load(current);
  const ctx = { go, sub, rerender: render };
  el.className = 'app sec-' + current;
  m.render(el, ctx);
}

store.onChange(() => { /* les sections appellent render() elles-mêmes après une action */ });

// ---------- Navigation ----------
function buildNav() {
  const st = store.get().settings;
  const pins = ['aujourdhui', ...st.pinned.filter(p => p !== 'aujourdhui').slice(0, 3)];
  const nav = document.getElementById('nav');
  const inPins = pins.includes(current);
  nav.innerHTML = pins.map(id => {
    const t = TABS.find(x => x[0] === id);
    return `<button class="nv ${current === id ? 'on' : ''}" data-go="${id}">${ic(t[2])}${short(id)}</button>`;
  }).join('') + `<button class="nv ${!inPins ? 'on' : ''}" data-more>${ic('grid')}Tout</button>`;

  const side = document.getElementById('sidelist');
  side.innerHTML = TABS.map(t => `<div class="it ${current === t[0] ? 'on' : ''}" data-go="${t[0]}" title="${esc(t[1])}">${ic(t[2])}<span>${esc(t[1])}</span></div>`).join('')
    + `<div class="it ${current === 'reglages' ? 'on' : ''}" data-go="reglages">${ic('gear')}<span>Réglages</span></div>`;
}

function openMenu() {
  openSheet(`
    <div class="search-in">${ic('search')}<input id="gsearch" placeholder="Rechercher partout…" autocomplete="off"></div>
    <div id="gresults"></div>
    <h3 class="sh">Mes espaces</h3>
    <div class="grid">${TABS.map(t => `<div class="gi ${current === t[0] ? 'on' : ''}" data-go="${t[0]}"><div class="sq">${ic(t[2])}</div><span>${esc(t[1])}</span></div>`).join('')}</div>
    <div class="menu-foot"><span data-go="reglages">${ic('gear')} Réglages et sauvegarde</span></div>
  `, el => bindSearch(el.querySelector('#gsearch'), el.querySelector('#gresults')));
}

// ---------- Recherche globale ----------
function bindSearch(input, out) {
  let t;
  input.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(async () => {
      const q = input.value.trim().toLowerCase();
      if (q.length < 2) { out.innerHTML = ''; return; }
      const res = [];
      for (const [id, label] of TABS) {
        const m = await load(id);
        if (m.search) for (const r of m.search(q) || []) res.push({ ...r, sec: label, id });
      }
      out.innerHTML = res.length ? `<div class="sres">${res.slice(0, 30).map(r => `<div class="sr" data-go="${r.id}${r.sub ? '/' + r.sub : ''}"><div class="tt">${esc(r.title)}</div><div class="mt">${esc(r.sec)}${r.meta ? ' · ' + esc(r.meta) : ''}</div></div>`).join('')}</div>`
        : `<div class="empty small">Aucun résultat pour « ${esc(input.value)} »</div>`;
    }, 150);
  });
}
export function openSearch() {
  openSheet(`<div class="search-in">${ic('search')}<input id="gsearch" placeholder="Rechercher partout…" autocomplete="off"></div><div id="gresults"></div>`,
    el => { const i = el.querySelector('#gsearch'); bindSearch(i, el.querySelector('#gresults')); setTimeout(() => i.focus(), 300); });
}

// ---------- Ajout rapide (bouton +) ----------
async function quickAdd() {
  const m = await load(current === 'reglages' ? 'aujourdhui' : current);
  const own = (m.quick || []);
  const common = [
    ['Tâche', 'list', () => load('planning').then(p => p.addTask())],
    ['Rendez-vous', 'cal', () => load('maison').then(p => p.addAppointment())],
    ['Dépense', 'euro', () => load('finances').then(p => p.addOp('dep'))],
    ['Notion', 'book', () => load('ecole').then(p => p.addNotion())],
    ['Note', 'pen', () => load('journal').then(p => p.addNote())],
    ['Idée', 'bulb', () => load('journal').then(p => p.addNote('idee'))],
  ];
  const items = [...own, ...common.filter(c => !own.some(o => o[0] === c[0]))].slice(0, 9);
  openSheet(`<h3 class="sh">Ajouter rapidement</h3>
    <div class="grid g3">${items.map((it, i) => `<div class="gi" data-qa="${i}"><div class="sq">${ic(it[1])}</div><span>${esc(it[0])}</span></div>`).join('')}</div>`,
    el => el.querySelectorAll('[data-qa]').forEach(b => b.addEventListener('click', () => { closeSheet(); setTimeout(() => items[+b.dataset.qa][2](), 260); })));
}

// ---------- Réglages ----------
function renderSettings(el) {
  const st = store.get().settings;
  el.className = 'app sec-reglages';
  el.innerHTML = `
    <header class="top"><div><div class="date">Réglages</div><h1 class="hello">Mon app</h1></div></header>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic">${ic('user')}</span>Mon prénom</div></div>
      <input class="inp" id="s-name" value="${esc(st.name)}" placeholder="Ton prénom">
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic s">${ic('grid')}</span>Onglets épinglés en bas</div><span class="count">3 au choix</span></div>
      <div class="chips multi" id="s-pins">${TABS.slice(1).map(t => `<span class="chip ${st.pinned.includes(t[0]) ? 'on' : ''}" data-v="${t[0]}">${esc(short(t[0]))}</span>`).join('')}</div>
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic">${ic('download')}</span>Sauvegarde de mes données</div></div>
      <p class="muted p">Tes données sont enregistrées sur cet appareil. Exporte régulièrement un fichier de sauvegarde pour ne jamais les perdre.</p>
      <div class="row2"><button class="btn gold" id="s-exp">Exporter</button><label class="btn ghost" style="text-align:center">Importer<input type="file" id="s-imp" accept="application/json,.json" hidden></label></div>
      <p class="muted small" style="margin-top:10px">Dernière modification : ${new Date(store.get().updatedAt).toLocaleString('fr-FR')}</p>
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic">${ic('upload')}</span>Synchro iPhone ↔ iPad</div><span class="count">${sync.isOn() ? 'activée' : 'désactivée'}</span></div>
      ${sync.isOn() ? `<p class="muted p">Tes données sont enregistrées dans ton dépôt privé <b>${esc(sync.getConfig().owner)}/${esc(sync.getConfig().repo)}</b> et se mettent à jour toutes seules sur tes deux appareils.</p>
        <p class="muted small" id="s-sst" style="margin-top:8px">${esc(sync.getStatus() || '')}${sync.getConfig().lastSync ? ' · dernière synchro ' + new Date(sync.getConfig().lastSync).toLocaleString('fr-FR') : ''}</p>
        <div class="row2" style="margin-top:12px"><button class="btn gold" id="s-snow">Synchroniser</button><button class="btn ghost" id="s-soff">Déconnecter</button></div>`
      : `<p class="muted p">Relie l'app à un dépôt GitHub <b>privé</b> pour retrouver tes données sur ton iPhone et ton iPad. L'app continue de marcher sans internet.</p>
        <button class="btn gold wide" id="s-son" style="margin-top:12px">Activer la synchro</button>`}
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic">${ic('lock')}</span>Code d'ouverture</div><span class="count">${lock.isSet() ? 'activé' : 'désactivé'}</span></div>
      <p class="muted p">${lock.isSet() ? "L'app demande ton code à chaque ouverture sur cet appareil." : "Demande un code à 4 chiffres à chaque ouverture de l'app. À activer sur l'iPhone et sur l'iPad."}</p>
      <div class="row2" style="margin-top:12px">${lock.isSet() ? `<button class="btn ghost" id="s-lchg">Changer le code</button><button class="btn ghost" id="s-loff">Retirer</button>` : `<button class="btn gold" id="s-lon" style="grid-column:1/-1">Activer le code</button>`}</div>
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic s">${ic('sport')}</span>Options</div></div>
      <div class="tg"><div><div class="tt">Activer le foot (matchs)</div><div class="de">Désactivé pour l'instant</div></div><div class="sw ${st.footballEnabled ? 'on' : ''}" data-set="footballEnabled"></div></div>
      <div class="tg"><div><div class="tt">Masquer le cycle sur Aujourd'hui</div><div class="de">Pour plus de discrétion</div></div><div class="sw ${st.hideCycleOnToday ? 'on' : ''}" data-set="hideCycleOnToday"></div></div>
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic s">${ic('trash')}</span>Tout effacer</div></div>
      <button class="btn danger wide" id="s-reset">Effacer toutes mes données de cet appareil</button>
    </section>`;
  el.querySelector('#s-name').addEventListener('change', e => store.update(s => s.settings.name = e.target.value.trim()));
  el.querySelector('#s-pins').addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (!c) return;
    const pins = store.get().settings.pinned;
    if (c.classList.contains('on')) store.update(s => s.settings.pinned = pins.filter(p => p !== c.dataset.v));
    else if (pins.length >= 3) { toast('3 onglets maximum : retire-en un d\'abord'); return; }
    else store.update(s => s.settings.pinned = [...pins, c.dataset.v]);
    c.classList.toggle('on'); buildNav();
  });
  el.querySelectorAll('[data-set]').forEach(sw => sw.addEventListener('click', () => {
    store.update(s => s.settings[sw.dataset.set] = !s.settings[sw.dataset.set]); sw.classList.toggle('on');
  }));
  el.querySelector('#s-exp').addEventListener('click', () => { store.exportData(); toast('Sauvegarde téléchargée'); });
  el.querySelector('#s-imp').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    if (!confirm('Remplacer les données de cet appareil par celles du fichier ?')) return;
    try { store.importData(await f.text()); toast('Données importées'); render(); } catch (err) { alert('Import impossible : ' + err.message); }
  });
  const newPin = async () => {
    const a = await lock.askPin({ title: 'Choisis ton code', cancel: true }); if (!a) return;
    const b = await lock.askPin({ title: 'Confirme ton code', cancel: true }); if (!b) return;
    if (a !== b) { toast('Les deux codes ne sont pas pareils'); return; }
    await lock.setPin(a); toast('Code activé 🔒'); render();
  };
  const lon = el.querySelector('#s-lon'); if (lon) lon.addEventListener('click', newPin);
  const lchg = el.querySelector('#s-lchg'); if (lchg) lchg.addEventListener('click', async () => { const o = await lock.askPin({ title: 'Ton code actuel', cancel: true }); if (o && await lock.check(o)) newPin(); else if (o) toast('Code incorrect'); });
  const loff = el.querySelector('#s-loff'); if (loff) loff.addEventListener('click', async () => { const o = await lock.askPin({ title: 'Ton code actuel', cancel: true }); if (o && await lock.check(o)) { lock.clearPin(); toast('Code retiré'); render(); } else if (o) toast('Code incorrect'); });
  const son = el.querySelector('#s-son');
  if (son) son.addEventListener('click', () => formSheet({
    title: 'Activer la synchro', submit: 'Connecter',
    fields: [
      { name: 'owner', label: 'Ton nom d\'utilisateur GitHub', value: 'ndcutss' },
      { name: 'repo', label: 'Nom du dépôt privé', value: 'ma-vie-donnees' },
      { name: 'token', label: 'Clé d\'accès (token)', placeholder: 'github_pat_…' },
    ],
    onSubmit: d => {
      if (!d.owner || !d.repo || !d.token) { toast('Remplis les 3 champs'); return false; }
      toast('Connexion…');
      sync.connect(d).then(r => { toast(r === 'pulled' ? 'Données récupérées ✓' : 'Synchro activée ✓'); render(); }).catch(e => { alert(e.message); render(); });
    },
  }));
  const snow = el.querySelector('#s-snow'); if (snow) snow.addEventListener('click', async () => { await sync.syncNow('manual'); toast(sync.getStatus()); render(); });
  const soff = el.querySelector('#s-soff'); if (soff) soff.addEventListener('click', () => { if (confirm('Arrêter la synchro sur cet appareil ? Tes données restent ici et en ligne.')) { sync.disconnect(); render(); } });
  el.querySelector('#s-reset').addEventListener('click', () => {
    if (confirm('Effacer TOUTES tes données de cet appareil ? Pense à exporter avant.') && confirm('Vraiment tout effacer ?')) {
      localStorage.clear(); location.reload();
    }
  });
}

// ---------- Démarrage ----------
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g) { e.preventDefault(); const [id, ...r] = g.dataset.go.split('/'); go(id, r.join('/') || null); return; }
  if (e.target.closest('[data-more]')) { openMenu(); return; }
  if (e.target.closest('#fab')) { quickAdd(); return; }
  if (e.target.closest('[data-search]')) { openSearch(); return; }
});
window.addEventListener('hashchange', route);
initSheet();
await lock.gate();
route();
sync.initSync();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
window.__app = { go, render, store };
