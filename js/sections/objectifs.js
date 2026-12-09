import * as S from '../store.js';
import { ic, esc, formSheet, toast, fmtDate, bar } from '../ui.js';

const H_ICONS = [['drop', 'Eau'], ['book', 'Lecture'], ['lang', 'Langue'], ['run', 'Sport'], ['moon', 'Sommeil'], ['sun', 'Gratitude'], ['star', 'Étoile'], ['heart', 'Cœur'], ['target', 'Cible'], ['pen', 'Écrire']];
const DEFAULT_HABITS = () => [
  { id: 'h-eau', title: "Boire 2 L d'eau", icon: 'drop', freq: 7, auto: 'water' },
  { id: 'h-coran', title: 'Lire le Coran', icon: 'book', freq: 7, auto: 'quran', note: 'au moins 1 page' },
  { id: 'h-langue', title: '15 min de langue', icon: 'lang', freq: 7 },
  { id: 'h-sport', title: 'Sport', icon: 'run', freq: 3, auto: 'sport' },
  { id: 'h-coucher', title: 'Coucher avant 23 h', icon: 'moon', freq: 7 },
  { id: 'h-grat', title: '3 gratitudes', icon: 'sun', freq: 7, auto: 'gratitude' },
];
const AUTO_GOALS = () => [
  { id: 'g-alt', title: 'Trouver mon alternance', auto: 'alternance', section: 'École' },
  { id: 'g-ntc', title: 'Valider les 9 compétences NTC', auto: 'ntc', section: 'École' },
  { id: 'g-99', title: "Apprendre les 99 noms d'Allah", auto: 'names', section: 'Religion' },
  { id: 'g-b2', title: 'Atteindre le B2 dans mes 4 langues', auto: 'langs', section: 'Langues' },
  { id: 'g-nd', title: 'NDCUTS : 10 premiers clients', auto: 'ndcuts', section: 'Business' },
  { id: 'g-ep', title: "Fonds d'urgence", auto: 'savings', section: 'Finances' },
];

export function habits() {
  const s = S.get();
  if (!s.habits) { s.habits = DEFAULT_HABITS(); s.goals = s.goals?.length ? s.goals : AUTO_GOALS(); S.saveNow(); }
  return s.habits;
}
function autoDone(h, d) {
  const s = S.get();
  if (h.auto === 'quran') return (s.religion?.quran?.log?.[d] || 0) > 0;
  if (h.auto === 'water') return (s.health?.water?.[d] || 0) >= 8;
  if (h.auto === 'gratitude') return ((s.journal?.gratitude?.[d] || []).filter(Boolean).length) >= 3;
  if (h.auto === 'sport') return (s.sport?.sessions || []).some(x => x.date === d && x.done !== false);
  return false;
}
export const habitDone = (h, d = S.today()) => !!(S.get().habitLog[d]?.[h.id]) || autoDone(h, d);
export function toggleHabit(id, d = S.today()) { S.update(s => { const l = s.habitLog[d] = s.habitLog[d] || {}; l[id] = !l[id]; }); }
export function habitStreak(h) {
  let n = 0;
  if (h.freq >= 7) { for (let i = 0; i < 1000; i++) { const d = S.addDays(S.today(), -i); if (habitDone(h, d)) n++; else if (i > 0) break; } return n; }
  // habitude X fois par semaine : série en semaines
  const dow = (new Date().getDay() + 6) % 7; let mon = S.addDays(S.today(), -dow);
  for (let w = 0; w < 200; w++) { let c = 0; for (let i = 0; i < 7; i++) if (habitDone(h, S.addDays(mon, i))) c++; if (c >= h.freq) n++; else if (w > 0) break; mon = S.addDays(mon, -7); }
  return n;
}

export function goalProgress(g) {
  const s = S.get();
  switch (g.auto) {
    case 'alternance': { const c = s.school?.apps || []; const acc = c.filter(x => x.status === 'accepted').length, it = c.filter(x => x.status === 'interview').length; return { pct: acc ? 1 : Math.min(.9, (c.filter(x => x.status !== 'todo').length * .03) + it * .15), label: acc ? 'Trouvée 🎉' : `${it} entretien${it > 1 ? 's' : ''}` }; }
    case 'ntc': { const c = s.school?.comps || []; const m = c.filter(x => (x.mastery || 0) >= 75).length; return { pct: m / 9, label: `${m}/9` }; }
    case 'names': { const l = s.religion?.names?.learned?.length || 0; return { pct: l / 99, label: `${l}/99` }; }
    case 'langs': { const L = s.langs?.levels || {}; const v = ['en', 'ar', 'wo', 'es'].map(k => L[k] || 0); const avg = v.reduce((a, b) => a + b, 0) / 4; return { pct: avg / 4, label: ['A1', 'A2', 'B1', 'B2', 'B2 ✓'][Math.floor(Math.min(...v))] }; }
    case 'ndcuts': { const n = (s.business?.clients || []).length; return { pct: Math.min(1, n / 10), label: `${n}/10` }; }
    case 'savings': { const g2 = (s.finances?.savings || [])[0]; return g2 ? { pct: g2.saved / g2.target, label: `${Math.round(g2.saved)} / ${g2.target} €` } : { pct: 0, label: '—' }; }
    default: return { pct: g.target ? (Number(g.current) || 0) / Number(g.target) : 0, label: `${g.current || 0}/${g.target || '?'} ${g.unit || ''}` };
  }
}

export function habitsStripHTML() {
  return `<div class="habits">${habits().map(h => { const done = habitDone(h); const st = habitStreak(h);
    return `<div class="hb ${done ? 'done' : ''}" data-hab="${h.id}"><div class="e">${ic(done ? 'check' : h.icon)}</div><div class="n">${esc(h.title)}</div><div class="s">${st ? `Série ${st} ${h.freq >= 7 ? 'j' : 'sem.'}` : (h.freq < 7 ? `${h.freq}×/semaine` : 'Chaque jour')}</div></div>`; }).join('')}</div>`;
}
export function bindHabits(root, after) {
  root.querySelectorAll('[data-hab]').forEach(b => b.addEventListener('click', () => {
    const h = habits().find(x => x.id === b.dataset.hab);
    if (autoDone(h, S.today()) && !S.get().habitLog[S.today()]?.[h.id]) { toast('Validée automatiquement depuis ton suivi'); return; }
    toggleHabit(h.id); after();
  }));
}

function editHabit(id, after) {
  const h = id ? habits().find(x => x.id === id) : { title: '', icon: 'star', freq: 7 };
  formSheet({
    title: id ? "Modifier l'habitude" : 'Nouvelle habitude',
    fields: [
      { name: 'title', placeholder: 'Ex. : Lire 10 pages', value: h.title },
      { name: 'icon', label: 'Icône', type: 'chips', options: H_ICONS, value: h.icon },
      { name: 'freq', label: 'Fréquence', type: 'chips', options: [['7', 'Chaque jour'], ['5', '5×/semaine'], ['3', '3×/semaine'], ['2', '2×/semaine'], ['1', '1×/semaine']], value: String(h.freq) },
    ],
    onSubmit: d => {
      if (!d.title.trim()) return false;
      S.update(s => { if (id) Object.assign(s.habits.find(x => x.id === id), { title: d.title.trim(), icon: d.icon, freq: +d.freq }); else s.habits.push({ id: S.uid(), title: d.title.trim(), icon: d.icon, freq: +d.freq }); });
      after();
    },
    onDelete: id ? () => { S.update(s => s.habits = s.habits.filter(x => x.id !== id)); after(); } : null,
  });
}
function editGoal(id, after) {
  const g = id ? S.get().goals.find(x => x.id === id) : { title: '', current: 0, target: 100, unit: '', deadline: '' };
  if (g.auto) {
    formSheet({ title: g.title, fields: [{ name: 'title', label: 'Titre', value: g.title }], submit: 'Enregistrer',
      onSubmit: d => { S.update(s => s.goals.find(x => x.id === id).title = d.title); after(); },
      onDelete: () => { S.update(s => s.goals = s.goals.filter(x => x.id !== id)); after(); } });
    return;
  }
  formSheet({
    title: id ? "Modifier l'objectif" : 'Nouvel objectif',
    fields: [
      { name: 'title', placeholder: 'Ex. : Lire 12 livres cette année', value: g.title },
      { name: 'current', label: 'Où j\'en suis', type: 'number', value: g.current, half: true },
      { name: 'target', label: 'Objectif', type: 'number', value: g.target, half: true },
      { name: 'unit', label: 'Unité (optionnel)', value: g.unit, placeholder: 'livres, kg, €…', half: true },
      { name: 'deadline', label: 'Échéance', type: 'date', value: g.deadline, half: true },
    ],
    onSubmit: d => {
      if (!d.title.trim()) return false;
      S.update(s => { const v = { title: d.title.trim(), current: +d.current || 0, target: +d.target || 1, unit: d.unit, deadline: d.deadline, section: 'Perso' }; if (id) Object.assign(s.goals.find(x => x.id === id), v); else s.goals.push({ id: S.uid(), ...v }); });
      after();
    },
    onDelete: id ? () => { S.update(s => s.goals = s.goals.filter(x => x.id !== id)); after(); } : null,
  });
}

export default {
  id: 'objectifs',
  quick: [['Habitude', 'target', function () { editHabit(null, () => window.__app.render()); }], ['Objectif', 'star', () => editGoal(null, () => window.__app.render())]],
  search(q) { habits(); return [...S.get().habits.map(h => ({ title: h.title, meta: 'habitude' })), ...S.get().goals.map(g => ({ title: g.title, meta: 'objectif' }))].filter(x => x.title.toLowerCase().includes(q)); },
  render(el) {
    const again = () => this.render(el);
    const hs = habits(), td = S.today();
    const doneToday = hs.filter(h => habitDone(h)).length;
    // Réussite du mois et meilleure série
    const month = td.slice(0, 7); let tot = 0, ok = 0;
    for (let i = 0; i < +td.slice(8); i++) { const d = S.addDays(td, -i); hs.filter(h => h.freq >= 7).forEach(h => { tot++; if (habitDone(h, d)) ok++; }); }
    const best = Math.max(0, ...hs.map(habitStreak));
    const first = month + '-01', dim = new Date(+td.slice(0, 4), +td.slice(5, 7), 0).getDate(), off = (new Date(first + 'T12:00:00').getDay() + 6) % 7;
    const heat = Array.from({ length: dim }, (_, i) => { const d = S.addDays(first, i); if (d > td) return `<i></i>`; const r = hs.length ? hs.filter(h => habitDone(h, d)).length / hs.length : 0; return `<i class="l${r === 0 ? 0 : Math.ceil(r * 4)} ${d === td ? 't' : ''}" title="${d}"></i>`; }).join('');
    el.innerHTML = `
      <header class="top"><div><div class="date">Objectifs / Habitudes</div><h1 class="hello">Mes objectifs</h1></div>
        <button class="icon-btn" data-search aria-label="Rechercher">${ic('search')}</button></header>
      <section class="card"><div class="st3">
        <div><div class="n">${doneToday}<i>/${hs.length}</i></div><div class="l">Habitudes aujourd'hui</div></div>
        <div><div class="n">${tot ? Math.round(ok / tot * 100) : 0}<i> %</i></div><div class="l">Réussite ce mois</div></div>
        <div><div class="n" style="color:var(--gold)">${best}<i> j</i></div><div class="l">Meilleure série</div></div></div></section>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('sun')}</span>Habitudes du jour</div><span class="link" data-hadd>+ Habitude</span></div>
        ${hs.map(h => { const done = habitDone(h), st = habitStreak(h); const dots = Array.from({ length: 7 }, (_, i) => `<i class="${habitDone(h, S.addDays(td, i - 6)) ? 'g' : ''}"></i>`).join('');
          return `<div class="hab ${done ? 'done' : ''}" data-hab="${h.id}"><div class="e">${ic(done ? 'check' : h.icon)}</div><div class="tx"><div class="tt">${esc(h.title)}</div><div class="mt">${h.freq >= 7 ? 'Chaque jour' : `${h.freq} fois par semaine`}${h.auto ? ' · automatique' : ''}</div><div class="dots">${dots}</div></div>${st ? `<span class="sk">${ic('fire')}${st} ${h.freq >= 7 ? 'j' : 'sem.'}</span>` : ''}<span class="more" data-hedit="${h.id}">⋯</span></div>`; }).join('') || '<div class="empty">Ajoute ta première habitude.</div>'}
      </section>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic s">${ic('cal')}</span>Ma régularité · ${fmtDate(td, { month: 'long' })}</div></div>
        <div class="heat">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<b>${x}</b>`).join('')}${'<i style="background:none"></i>'.repeat(off)}${heat}</div>
        <div class="hl"><span>1 ${fmtDate(td, { month: 'short' })}</span><span>Plus c'est doré, plus tu as tenu tes habitudes</span></div>
      </section>
      <section class="card full">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('target')}</span>Mes grands objectifs</div><span class="link" data-gadd>+ Objectif</span></div>
        ${S.get().goals.map(g => { const p = goalProgress(g); return `<div class="gl" data-gedit="${g.id}"><div class="hd"><div class="tt">${esc(g.title)}</div><div class="v">${esc(p.label)}</div></div><div class="mt"><span class="src">${esc(g.section || 'Perso')}</span>${g.auto ? '<span class="auto">mis à jour automatiquement</span>' : g.deadline ? `<span>échéance ${fmtDate(g.deadline)}</span>` : ''}</div>${bar(p.pct)}</div>`; }).join('') || '<div class="empty">Ajoute ton premier objectif.</div>'}
      </section>`;
    el.querySelectorAll('[data-hab]').forEach(b => b.addEventListener('click', e => {
      if (e.target.closest('[data-hedit]')) return editHabit(e.target.closest('[data-hedit]').dataset.hedit, again);
      const h = hs.find(x => x.id === b.dataset.hab);
      if (autoDone(h, td) && !S.get().habitLog[td]?.[h.id]) { toast('Validée automatiquement depuis ton suivi'); return; }
      toggleHabit(h.id); again();
    }));
    el.querySelector('[data-hadd]').addEventListener('click', () => editHabit(null, again));
    el.querySelector('[data-gadd]').addEventListener('click', () => editGoal(null, again));
    el.querySelectorAll('[data-gedit]').forEach(b => b.addEventListener('click', () => editGoal(b.dataset.gedit, again)));
  },
};
