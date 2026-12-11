import * as S from '../store.js';
import { ic, esc, formSheet, toast, fmtDate, chk, askDelete, historySheet } from '../ui.js';

const AISLES = ['Frais', 'Fruits et légumes', 'Épicerie', 'Boissons', 'Hygiène', 'Maison', 'Autres'];
const GUESS = [
  ['Frais', /lait|œuf|oeuf|yaourt|fromage|beurre|poulet|viande|poisson|crème|jambon/i],
  ['Fruits et légumes', /pomme|banane|orange|oignon|tomate|carotte|salade|citron|ail|pomme de terre|légume|fruit|manioc|piment|gombo/i],
  ['Épicerie', /riz|pâte|huile|farine|sucre|sel|café|thé|conserve|céréale|pain|épice|bouillon|lentille|haricot/i],
  ['Boissons', /eau|jus|soda|bissap/i],
  ['Hygiène', /dentifrice|savon|shampo|gel|déo|coton|serviette|brosse|crème main|rasoir/i],
  ['Maison', /lessive|éponge|sac|papier|liquide vaisselle|javel|ampoule/i],
];
const H = () => S.ensure('home', () => ({
  shop: [],
  chores: [{ id: S.uid(), title: 'Changer les draps', every: 7, last: '' }, { id: S.uid(), title: 'Lessive', every: 7, last: '' }, { id: S.uid(), title: 'Ménage salle de bain', every: 7, last: '' }, { id: S.uid(), title: 'Nettoyer le frigo', every: 28, last: '' }],
  docs: [],
}));
let seg = 'all', again = () => {};
const freq = n => n === 1 ? 'Tous les jours' : n === 7 ? 'Toutes les semaines' : n === 14 ? 'Toutes les 2 semaines' : n % 7 === 0 ? `Toutes les ${n / 7} semaines` : `Tous les ${n} jours`;

export function addAppointment(preset = {}, id = null) {
  const a = id ? S.get().appointments.find(x => x.id === id) : { title: '', date: S.addDays(S.today(), 1), time: '', place: '', section: 'maison', bring: '', ...preset };
  formSheet({
    title: id ? 'Modifier le rendez-vous' : 'Nouveau rendez-vous',
    fields: [
      { name: 'title', label: 'Avec qui / pourquoi', value: a.title, placeholder: 'Ex. : Médecin généraliste' },
      { name: 'date', label: 'Date', type: 'date', value: a.date, half: true }, { name: 'time', label: 'Heure', type: 'time', value: a.time, half: true },
      { name: 'place', label: 'Lieu', value: a.place, placeholder: 'Adresse, cabinet…' },
      { name: 'section', label: 'Catégorie', type: 'chips', options: [['maison', 'Admin'], ['sante', 'Santé'], ['ecole', 'École'], ['business', 'Business'], ['finances', 'Banque'], ['perso', 'Perso']], value: a.section },
      { name: 'bring', label: 'À emporter', value: a.bring, placeholder: 'Ex. : carte vitale, ordonnance' },
    ],
    onSubmit: d => {
      if (!d.title.trim() || !d.date) { toast('Indique le titre et la date'); return false; }
      S.update(st => { if (id) Object.assign(st.appointments.find(x => x.id === id), d); else st.appointments.push({ id: S.uid(), ...d }); });
      toast('Rendez-vous enregistré'); window.__app.render();
    },
    onDelete: id ? () => { S.update(st => st.appointments = st.appointments.filter(x => x.id !== id)); window.__app.render(); } : null,
  });
}
function editChore(id) {
  const c = id ? H().chores.find(x => x.id === id) : { title: '', every: 7, last: '' };
  formSheet({ title: id ? c.title : 'Nouvelle tâche maison', fields: [
    { name: 'title', label: 'Tâche', value: c.title }, { name: 'every', label: 'Fréquence', type: 'chips', options: [['1', 'Chaque jour'], ['3', 'Tous les 3 j'], ['7', 'Chaque semaine'], ['14', 'Toutes les 2 sem.'], ['28', 'Chaque mois']], value: String(c.every) },
    { name: 'last', label: 'Faite la dernière fois le', type: 'date', value: c.last }],
    onSubmit: d => { if (!d.title.trim()) return false; S.update(st => { const v = { title: d.title.trim(), every: +d.every || 7, last: d.last }; if (id) Object.assign(st.home.chores.find(x => x.id === id), v); else st.home.chores.push({ id: S.uid(), ...v }); }); again(); },
    onDelete: id ? () => { S.update(st => st.home.chores = st.home.chores.filter(x => x.id !== id)); again(); } : null });
}
function editDoc(id) {
  const d0 = id ? H().docs.find(x => x.id === id) : { title: '', expiry: '', action: '', note: '' };
  formSheet({ title: id ? d0.title : 'Nouveau document', fields: [
    { name: 'title', label: 'Document', value: d0.title, placeholder: 'Ex. : Titre de séjour, carte vitale…' },
    { name: 'expiry', label: 'Expire le', type: 'date', value: d0.expiry, half: true }, { name: 'action', label: 'Démarche à faire avant le', type: 'date', value: d0.action, half: true },
    { name: 'note', label: 'Où il est rangé / note', value: d0.note, placeholder: 'Ex. : classeur bleu, photo dans Fichiers' }],
    onSubmit: d => { if (!d.title.trim()) return false; S.update(st => { if (id) Object.assign(st.home.docs.find(x => x.id === id), d); else st.home.docs.push({ id: S.uid(), ...d }); }); again(); },
    onDelete: id ? () => { S.update(st => st.home.docs = st.home.docs.filter(x => x.id !== id)); again(); } : null });
}
function editItem(id) {
  const it = H().shop.find(x => x.id === id);
  formSheet({ title: it.name, fields: [{ name: 'name', label: 'Article', value: it.name }, { name: 'qty', label: 'Quantité', value: it.qty, half: true }, { name: 'aisle', label: 'Rayon', type: 'select', options: AISLES.map(a => [a, a]), value: it.aisle, half: true }],
    onSubmit: d => { S.update(st => Object.assign(st.home.shop.find(x => x.id === id), d)); again(); },
    onDelete: () => { S.update(st => st.home.shop = st.home.shop.filter(x => x.id !== id)); again(); } });
}
function docState(d) {
  const td = S.today();
  if (d.expiry && d.expiry < td) return ['Expiré', 'u'];
  if (d.action && d.action >= td && S.daysBetween(td, d.action) <= 30) return ['À renouveler', 'g'];
  if (d.expiry) { const n = S.daysBetween(td, d.expiry); if (n <= 120) return [n < 45 ? `Dans ${n} j` : `Dans ${Math.round(n / 30)} mois`, 'u']; }
  return ['À jour', ''];
}

export default {
  id: 'maison',
  addAppointment,
  quick: [['Rendez-vous', 'cal', () => addAppointment()], ['Courses', 'cart', () => { seg = 'shop'; location.hash = '#maison'; setTimeout(() => document.querySelector('#addi')?.focus(), 300); }], ['Document', 'doc', () => editDoc(null)]],
  search(q) {
    const h = H(), r = [];
    S.get().appointments.forEach(a => { if ((a.title + ' ' + (a.place || '')).toLowerCase().includes(q)) r.push({ title: a.title, meta: 'rendez-vous · ' + fmtDate(a.date) }); });
    h.docs.forEach(d => { if ((d.title + ' ' + d.note).toLowerCase().includes(q)) r.push({ title: d.title, meta: 'document' }); });
    h.shop.forEach(i => { if (i.name.toLowerCase().includes(q)) r.push({ title: i.name, meta: 'liste de courses' }); });
    return r.slice(0, 8);
  },
  render(el) {
    again = () => this.render(el);
    const h = H(), td = S.today();
    const show = k => seg === 'all' || seg === k;
    const groups = AISLES.map(a => [a, h.shop.filter(i => i.aisle === a).sort((x, y) => x.done - y.done)]).filter(g => g[1].length);
    const appts = S.get().appointments.filter(a => a.date >= td).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
    const chores = [...h.chores].map(c => { const since = c.last ? S.daysBetween(c.last, td) : null; const st = since == null || since >= c.every ? ['À faire', 'u'] : since >= c.every - Math.max(1, Math.round(c.every / 4)) ? ['Bientôt', 'g'] : ['À jour', '']; return { ...c, since, st }; }).sort((a, b) => (a.st[1] === 'u' ? 0 : a.st[1] === 'g' ? 1 : 2) - (b.st[1] === 'u' ? 0 : b.st[1] === 'g' ? 1 : 2));
    el.innerHTML = `
      <header class="top"><div><div class="date">Maison / Admin</div><h1 class="hello">Ma maison</h1></div>
        <button class="icon-btn" data-search aria-label="Rechercher">${ic('search')}</button></header>
      <div class="seg full">${[['all', 'Tout'], ['shop', 'Courses'], ['chores', 'Maison'], ['docs', 'Papiers'], ['rdv', 'RDV']].map(([k, l]) => `<span class="${seg === k ? 'on' : ''}" data-seg="${k}">${l}</span>`).join('')}</div>
      ${show('shop') ? `<section class="card">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('cart')}</span>Liste de courses</div><span class="count">${h.shop.filter(i => i.done).length}/${h.shop.length}</span></div>
        ${groups.map(([a, items]) => `<div class="ray">${a}</div>` + items.map(i => `<div class="ci ${i.done ? 'done' : ''}" data-it="${i.id}">${chk(i.done)}<div class="tt">${esc(i.name)}</div><span class="q">${esc(i.qty || '')}</span><span class="more" data-itedit="${i.id}">⋯</span></div>`).join('')).join('') || '<div class="muted small">Ta liste est vide.</div>'}
        <form class="addl" id="addf"><input id="addi" placeholder="Ajouter un article… (ex. Riz 5 kg)" autocomplete="off"><button class="btn gold" style="padding:10px 16px">+</button></form>
        ${h.shop.some(i => i.done) ? `<div class="more-l" data-clear>Retirer les articles cochés</div>` : ''}
      </section>` : ''}
      ${show('chores') ? `<section class="card">
        <div class="card-h"><div class="card-t"><span class="ic s">${ic('house')}</span>Tâches maison</div><span class="link" data-addch>+ Tâche</span></div>
        ${chores.map(c => `<div class="ch" data-ch="${c.id}"><div class="rg" data-chdone="${c.id}" title="Marquer comme faite"><svg viewBox="0 0 42 42"><circle cx="21" cy="21" r="17" stroke="rgba(255,255,255,.07)"/><circle cx="21" cy="21" r="17" stroke="${c.st[1] === 'u' ? '#c98f80' : c.st[1] === 'g' ? 'var(--gold)' : 'var(--silver)'}" stroke-linecap="round" stroke-dasharray="106.8" stroke-dashoffset="${106.8 - 106.8 * Math.min(1, c.since == null ? 1 : c.since / c.every)}"/></svg><span>${c.since == null ? '–' : c.since + ' j'}</span></div><div class="tx"><div class="tt">${esc(c.title)}</div><div class="mt">${freq(c.every)} · ${c.since == null ? 'jamais notée' : c.since === 0 ? "faite aujourd'hui" : c.since === 1 ? 'faite hier' : `faite il y a ${c.since} jours`}</div></div><span class="due ${c.st[1]}">${c.st[0]}</span></div>`).join('')}
        <div class="muted small" style="margin-top:8px">Touche le rond quand c'est fait.</div>
      </section>` : ''}
      ${show('docs') ? `<section class="card">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('doc')}</span>Mes papiers</div><span class="link" data-adddoc>+ Document</span></div>
        ${h.docs.map(d => { const [l, c] = docState(d); return `<div class="doc" data-doc="${d.id}"><div class="ic2">${ic('doc')}</div><div class="tx"><div class="tt">${esc(d.title)}</div><div class="mt">${[d.expiry ? 'Expire le ' + fmtDate(d.expiry, { day: 'numeric', month: 'long', year: 'numeric' }) : '', d.action ? 'à faire avant le ' + fmtDate(d.action, { day: 'numeric', month: 'short' }) : '', d.note].filter(Boolean).map(esc).join(' · ')}</div></div><span class="due ${c}">${l}</span></div>`; }).join('') || '<div class="muted small">Ajoute tes papiers importants avec leur date d\'expiration : je te préviens à l\'avance.</div>'}
      </section>` : ''}
      ${show('rdv') ? `<section class="card">
        <div class="card-h"><div class="card-t"><span class="ic s">${ic('cal')}</span>Rendez-vous</div><span class="link" data-addrdv>+ Rendez-vous</span></div>
        ${appts.map(a => `<div class="rdv2" data-rdv="${a.id}"><div class="d"><small>${fmtDate(a.date, { weekday: 'short' }).replace('.', '')}</small><b>${+a.date.slice(8)}</b></div><div class="tx"><div class="tt">${esc(a.title)}${a.time ? ' · ' + a.time : ''}</div><div class="mt">${esc(a.place || '')}${a.date === S.addDays(td, 1) ? (a.place ? ' · ' : '') + 'demain' : a.date === td ? (a.place ? ' · ' : '') + "aujourd'hui" : ''}</div>${a.bring ? `<div class="prep">À emporter : ${esc(a.bring)}</div>` : ''}</div></div>`).join('') || '<div class="muted small">Aucun rendez-vous à venir.</div>'}
        ${S.get().appointments.some(a => a.date < td) ? `<div class="more-l" data-pastrdv>Rendez-vous passés ›</div>` : ''}
      </section>` : ''}`;
    const $ = (s, f) => el.querySelectorAll(s).forEach(b => b.addEventListener('click', f));
    $('[data-seg]', e => { seg = e.currentTarget.dataset.seg; again(); });
    $('[data-it]', e => { const id = e.currentTarget.dataset.it; if (e.target.closest('[data-itedit]')) return editItem(id); S.update(st => { const i = st.home.shop.find(x => x.id === id); i.done = !i.done; }); again(); });
    const f = el.querySelector('#addf');
    if (f) f.addEventListener('submit', e => {
      e.preventDefault(); const v = el.querySelector('#addi').value.trim(); if (!v) return;
      const m = v.match(/^(.*?)\s+((?:x\s?)?\d+[\d,.]*\s*(?:kg|g|l|cl|ml|x)?)$/i), name = (m ? m[1] : v).trim(), qty = m ? m[2] : '';
      const aisle = (GUESS.find(g => g[1].test(name)) || ['Autres'])[0];
      S.update(st => st.home.shop.push({ id: S.uid(), name: name[0].toUpperCase() + name.slice(1), qty, aisle, done: false }));
      again(); setTimeout(() => el.querySelector('#addi')?.focus(), 30);
    });
    $('[data-clear]', () => { const n = H().shop.filter(i => i.done).length; askDelete(`${n} article${n > 1 ? 's' : ''} coché${n > 1 ? 's' : ''} de la liste`, () => { S.update(st => st.home.shop = st.home.shop.filter(i => !i.done)); again(); }); });
    $('[data-pastrdv]', () => historySheet('Rendez-vous passés', S.get().appointments.filter(a => a.date < td).sort((a, b) => b.date.localeCompare(a.date)).map(a => ({ id: a.id, t: a.title, m: fmtDate(a.date) + (a.time ? ' · ' + a.time : '') + (a.place ? ' · ' + a.place : '') })), id => addAppointment({}, id)));
    $('[data-addch]', () => editChore(null));
    $('[data-ch]', e => { const id = e.currentTarget.dataset.ch; if (e.target.closest('[data-chdone]')) { S.update(st => st.home.chores.find(x => x.id === id).last = td); toast('Bien joué ✓'); again(); } else editChore(id); });
    $('[data-adddoc]', () => editDoc(null));
    $('[data-doc]', e => editDoc(e.currentTarget.dataset.doc));
    $('[data-addrdv]', () => addAppointment());
    $('[data-rdv]', e => addAppointment({}, e.currentTarget.dataset.rdv));
  },
};
