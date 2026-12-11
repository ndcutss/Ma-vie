import * as S from '../store.js';
import { ic, esc, formSheet, openSheet, closeSheet, toast, fmtDate } from '../ui.js';

const MOODS = [['Difficile', 'M8 16s1.5-2 4-2 4 2 4 2'], ['Bof', 'M8 15.5s1.5-1 4-1 4 1 4 1'], ['Neutre', 'M8 15h8'], ['Bien', 'M8 14s1.5 2 4 2 4-2 4-2'], ['Super', 'M7.5 13.5s1.5 3 4.5 3 4.5-3 4.5-3']];
const TYPES = [['note', 'Note'], ['idee', 'Idée'], ['journal', 'Journal']];
const TAGS = [['Perso', 'Perso'], ['École', 'École'], ['NDCUTS', 'NDCUTS'], ['Religion', 'Religion'], ['Langues', 'Langues'], ['Sport', 'Sport'], ['Finances', 'Finances'], ['Motivation', 'Motivation']];
const J = () => S.ensure('journal', () => ({ entries: [], gratitude: {}, lock: false, pin: '' }));
const healthMood = d => S.get().health?.mood?.[d]?.m;
let qtype = 'note', query = '', showAll = false, unlocked = false, again = () => {};

export function addNote(type = 'note', id = null) {
  const e = id ? J().entries.find(x => x.id === id) : { type, text: '', tags: [], date: S.today() };
  formSheet({
    title: id ? 'Modifier' : type === 'idee' ? 'Nouvelle idée' : type === 'journal' ? 'Page de journal' : 'Nouvelle note',
    fields: [
      { name: 'type', label: 'Type', type: 'chips', options: TYPES, value: e.type },
      { name: 'text', type: 'textarea', value: e.text, placeholder: 'Une idée, une pensée, une chose à ne pas oublier…' },
      { name: 'tags', label: 'Thèmes', type: 'multi', options: TAGS, value: e.tags || [] },
      { name: 'date', label: 'Date', type: 'date', value: e.date },
    ],
    onSubmit: d => {
      if (!d.text.trim()) return false;
      S.update(st => { st.journal = st.journal || J(); if (id) Object.assign(st.journal.entries.find(x => x.id === id), d, { text: d.text.trim() }); else st.journal.entries.push({ id: S.uid(), ...d, text: d.text.trim(), created: new Date().toISOString() }); });
      toast(id ? 'Modifié' : 'Enregistré ✓'); window.__app.render();
    },
    onDelete: id ? () => { S.update(st => st.journal.entries = st.journal.entries.filter(x => x.id !== id)); window.__app.render(); } : null,
  });
}
function setMood(i) {
  const td = S.today();
  S.update(st => { st.health = st.health || { mood: {}, sleep: {}, water: {}, meals: {}, waterGoal: 8 }; const o = st.health.mood[td] = st.health.mood[td] || {}; o.m = i; });
}
function gratStreak() {
  const g = J().gratitude; let n = 0;
  for (let i = 0; i < 999; i++) { const d = S.addDays(S.today(), -i); if ((g[d] || []).filter(Boolean).length >= 3) n++; else if (i > 0) break; }
  return n;
}
function convert(id, to) {
  const e = J().entries.find(x => x.id === id);
  if (to === 'task') import('./planning.js').then(m => m.addTask({ title: e.text.slice(0, 120), section: e.tags?.includes('NDCUTS') ? 'business' : e.tags?.includes('École') ? 'ecole' : 'perso' }));
  if (to === 'habit') import('./objectifs.js').then(m => { m.habits(); S.update(st => st.habits.push({ id: S.uid(), title: e.text.slice(0, 40), icon: 'star', freq: 7 })); toast('Ajoutée à tes habitudes'); });
  if (to === 'project') { import('./business.js').then(() => { S.update(st => { if (st.business) st.business.steps.push({ id: S.uid(), t: e.text.slice(0, 120), done: false }); }); toast(S.get().business ? 'Ajoutée aux étapes de NDCUTS' : 'Ouvre Business une fois puis réessaie'); }); }
  S.update(st => { const x = st.journal.entries.find(k => k.id === id); x.converted = to; });
  again();
}
function pinSheet(title, ok) {
  openSheet(`<div class="fh"><span data-close>Annuler</span><b>${title}</b><span></span></div><input class="inp" id="pin" type="password" inputmode="numeric" maxlength="4" placeholder="••••" style="text-align:center;font-size:28px;letter-spacing:.5em"><button class="btn gold wide" id="pinok" style="margin-top:14px">Valider</button>`,
    el => { const i = el.querySelector('#pin'); setTimeout(() => i.focus(), 300); el.querySelector('#pinok').addEventListener('click', () => { if (!/^\d{4}$/.test(i.value)) { toast('4 chiffres'); return; } closeSheet(); ok(i.value); }); });
}

export default {
  id: 'journal',
  addNote,
  quick: [['Note', 'pen', () => addNote('note')], ['Idée', 'bulb', () => addNote('idee')], ['Journal', 'book', () => addNote('journal')]],
  search(q) {
    const j = S.get().journal; if (!j || j.lock) return [];
    return j.entries.filter(e => e.text.toLowerCase().includes(q)).slice(0, 8).map(e => ({ title: e.text.slice(0, 70), meta: `${TYPES.find(t => t[0] === e.type)[1]} · ${fmtDate(e.date)}` }));
  },
  render(el) {
    again = () => this.render(el);
    const j = J(), td = S.today();
    const head = `<header class="top"><div><div class="date">Journal / Idées</div><h1 class="hello">Mon journal</h1></div>
      <button class="icon-btn" data-lock aria-label="Verrouiller">${ic('lock')}</button></header>`;
    if (j.lock && j.pin && !unlocked) {
      el.innerHTML = head + `<section class="card full"><div class="empty">${ic('lock')}<br>Ton journal est verrouillé.<br><button class="btn gold" data-unlock style="margin-top:14px">Entrer mon code</button></div></section>`;
      el.querySelector('[data-unlock]').addEventListener('click', () => pinSheet('Mon code', p => { if (p === j.pin) { unlocked = true; again(); } else toast('Code incorrect'); }));
      el.querySelector('[data-lock]').addEventListener('click', () => toast('Entre ton code pour ouvrir'));
      return;
    }
    const m = healthMood(td), g = j.gratitude[td] || [], gs = gratStreak();
    const pages = j.entries.filter(e => e.type !== 'idee').filter(e => !query || (e.text + ' ' + (e.tags || []).join(' ')).toLowerCase().includes(query)).sort((a, b) => (b.date + (b.created || '')).localeCompare(a.date + (a.created || '')));
    const ideas = j.entries.filter(e => e.type === 'idee').sort((a, b) => b.date.localeCompare(a.date));
    el.innerHTML = head + `
      <section class="card">
        <div class="quick"><textarea id="qtext" placeholder="Une idée, une pensée, une chose à ne pas oublier…"></textarea></div>
        <div class="qt">${TYPES.map(([k, l]) => `<span class="${qtype === k ? 'on' : ''}" data-qt="${k}">${l}</span>`).join('')}<button class="btn gold" data-qsave style="margin-left:auto;padding:8px 16px">Enregistrer</button></div>
      </section>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('heart')}</span>Humeur du jour</div><span class="count">partagée avec Santé</span></div>
        <div class="moods">${MOODS.map(([l, p], i) => `<div class="md ${m === i ? 'on' : ''}" data-mood="${i}"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="${p}"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="2.4"/></svg>${l}</div>`).join('')}</div>
      </section>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('sun')}</span>Gratitude · 3 choses</div><span class="count">${gs ? `série ${gs} j` : "aujourd'hui"}</span></div>
        ${[0, 1, 2].map(i => `<div class="gr ${g[i] ? '' : 'empty'}" data-gr="${i}"><span class="n">${i + 1}</span><div class="tx">${g[i] ? esc(g[i]) : 'Touche pour écrire…'}</div></div>`).join('')}
      </section>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic s">${ic('book')}</span>Mes pages</div><span class="link" data-all>${showAll ? 'Réduire' : 'Tout voir ›'}</span></div>
        <input class="srch inp" id="jq" placeholder="Rechercher dans mon journal…" value="${esc(query)}" style="width:100%">
        ${pages.slice(0, showAll ? 200 : 4).map(e => { const mm = e.type === 'journal' ? healthMood(e.date) : null; return `<div class="ent" data-ent="${e.id}"><div class="hd">${fmtDate(e.date, { weekday: 'long', day: 'numeric', month: 'short' })}${mm != null ? ' · ' + MOODS[mm][0] : ''} · ${TYPES.find(t => t[0] === e.type)[1]}</div><div class="tx">${esc(e.text.length > 220 && !showAll ? e.text.slice(0, 220) + '…' : e.text)}</div>${(e.tags || []).length ? `<div class="tags">${e.tags.map(t => `<span class="tg">${esc(t)}</span>`).join('')}</div>` : ''}</div>`; }).join('') || `<div class="muted small" style="margin-top:10px">${query ? 'Aucun résultat.' : 'Écris ta première page : comment s\'est passée ta journée ?'}</div>`}
      </section>
      <section class="card full">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('bulb')}</span>Mes idées</div><span class="count">${ideas.length} idée${ideas.length > 1 ? 's' : ''}</span></div>
        ${ideas.map(e => `<div class="idl" data-ent="${e.id}"><span class="b" style="${(e.tags || []).includes('NDCUTS') ? '' : 'background:var(--silver)'}"></span><div class="tx"><div class="tt">${esc(e.text)}</div><div class="mt">${(e.tags || []).map(t => `<span class="tg ${t === 'NDCUTS' ? 'g' : ''}">${esc(t)}</span>`).join('')}<span>${fmtDate(e.date, { day: 'numeric', month: 'short' })}</span>${e.converted ? `<span class="cv">✓ ${e.converted === 'task' ? 'Tâche' : e.converted === 'habit' ? 'Habitude' : 'Projet'}</span>` : `<span class="cv" data-conv="${e.id}">→ Transformer</span>`}</div></div></div>`).join('') || '<div class="muted small">Note tes idées ici : tu pourras les transformer en tâche, en habitude ou en étape de projet.</div>'}
      </section>`;
    const $ = (s, f) => el.querySelectorAll(s).forEach(b => b.addEventListener('click', f));
    $('[data-qt]', e => { qtype = e.currentTarget.dataset.qt; el.querySelectorAll('[data-qt]').forEach(x => x.classList.toggle('on', x === e.currentTarget)); });
    $('[data-qsave]', () => { const t = el.querySelector('#qtext').value.trim(); if (!t) { toast('Écris quelque chose'); return; } S.update(st => st.journal.entries.push({ id: S.uid(), type: qtype, text: t, tags: [], date: td, created: new Date().toISOString() })); toast('Enregistré ✓'); again(); });
    $('[data-mood]', e => { setMood(+e.currentTarget.dataset.mood); again(); });
    $('[data-gr]', e => { const i = +e.currentTarget.dataset.gr; formSheet({ title: `Gratitude ${i + 1}`, fields: [{ name: 't', type: 'textarea', value: g[i] || '', placeholder: 'Je suis reconnaissante pour…' }], onSubmit: d => { S.update(st => { const a = st.journal.gratitude[td] = st.journal.gratitude[td] || ['', '', '']; a[i] = d.t.trim(); }); if ((J().gratitude[td] || []).filter(Boolean).length === 3) toast('Al hamdoulillah 🤍'); again(); },
      onDelete: g[i] ? () => { S.update(st => { const a = st.journal.gratitude[td]; if (a) a[i] = ''; }); again(); } : null, delLabel: `la gratitude ${i + 1}` }); });
    $('[data-all]', () => { showAll = !showAll; again(); });
    const jq = el.querySelector('#jq'); jq.addEventListener('input', () => { query = jq.value.trim().toLowerCase(); clearTimeout(jq._t); jq._t = setTimeout(() => { again(); const n = el.querySelector('#jq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 300); });
    $('[data-ent]', e => { if (e.target.closest('[data-conv]')) return; addNote(null, e.currentTarget.dataset.ent); });
    $('[data-conv]', e => { e.stopPropagation(); const id = e.currentTarget.dataset.conv;
      openSheet(`<div class="fh"><span data-close>Annuler</span><b>Transformer l'idée en…</b><span></span></div><div class="qopts"><div class="opt" data-to="task">Une tâche (Planning)</div><div class="opt" data-to="habit">Une habitude (Objectifs)</div><div class="opt" data-to="project">Une étape du projet NDCUTS</div></div>`,
        sh => sh.querySelectorAll('[data-to]').forEach(o => o.addEventListener('click', () => { closeSheet(); setTimeout(() => convert(id, o.dataset.to), 260); }))); });
    $('[data-lock]', () => {
      if (j.lock) { if (confirm('Retirer le code du journal ? (Annuler = juste reverrouiller)')) { S.update(st => { st.journal.lock = false; st.journal.pin = ''; }); toast('Code retiré'); } else { unlocked = false; toast('Journal verrouillé 🔒'); } again(); }
      else pinSheet('Choisis un code', p => { S.update(st => { st.journal.lock = true; st.journal.pin = p; }); unlocked = false; toast('Journal verrouillé 🔒'); again(); });
    });
  },
};
