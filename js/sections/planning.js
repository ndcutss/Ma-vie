import * as S from '../store.js';
import { ic, esc, card, formSheet, openSheet, closeSheet, toast, fmtDate, chk, askDelete } from '../ui.js';

export const SECTIONS = [['ecole', 'École'], ['religion', 'Religion'], ['langues', 'Langues'], ['sport', 'Sport'], ['finances', 'Finances'], ['sante', 'Santé'], ['business', 'Business'], ['maison', 'Maison'], ['perso', 'Perso']];
const secLabel = s => (SECTIONS.find(x => x[0] === s) || [, 'Perso'])[1];
const PRIO = { h: 'Haute', m: 'Moyenne', l: 'Basse' };
const prioRank = { h: 0, m: 1, l: 2 };

let view = 'today', selDate = null, rerenderFn = () => {};

const tasks = () => S.get().tasks;
export const overdue = () => tasks().filter(t => !t.done && t.date && t.date < S.today());
export const tasksFor = d => tasks().filter(t => t.date === d);
const sortT = a => a.sort((x, y) => (x.done - y.done) || ((x.time || '99') < (y.time || '99') ? -1 : (x.time || '99') > (y.time || '99') ? 1 : 0) || (prioRank[x.priority] - prioRank[y.priority]));

export function toggleTask(id) {
  S.update(s => {
    const t = s.tasks.find(x => x.id === id); if (!t) return;
    t.done = !t.done; t.doneAt = t.done ? S.today() : null;
    if (t.done && t.repeat && t.repeat !== 'none' && !t.spawned) {
      const step = { day: 1, week: 7, month: 30 }[t.repeat] || 1;
      let nd = S.addDays(t.date || S.today(), step);
      if (t.repeat === 'month') { const d = new Date((t.date || S.today()) + 'T12:00:00'); d.setMonth(d.getMonth() + 1); nd = S.iso(d); }
      s.tasks.push({ ...t, id: S.uid(), date: nd, done: false, doneAt: null, postponed: 0, spawned: false, focus: false });
      t.spawned = true;
    }
  });
}

export function addTask(preset = {}) { editTask(null, preset); }
// Ouvrir la fiche d'une tâche depuis un autre écran (ex. Aujourd'hui).
export function editTaskFrom(id, after) { rerenderFn = after; editTask(id); }

function editTask(id, preset = {}) {
  const t = id ? tasks().find(x => x.id === id) : { title: '', section: 'perso', date: S.today(), time: '', duration: '', priority: 'm', repeat: 'none', remind: 'none', ...preset };
  formSheet({
    title: id ? 'Modifier la tâche' : 'Nouvelle tâche',
    submit: id ? 'Enregistrer' : 'Ajouter la tâche',
    fields: [
      { name: 'title', placeholder: 'Que dois-tu faire ?', value: t.title },
      { name: 'section', label: 'Section', type: 'chips', options: SECTIONS, value: t.section },
      { name: 'date', label: 'Date', type: 'date', value: t.date, half: true },
      { name: 'time', label: 'Heure', type: 'time', value: t.time, half: true },
      { name: 'priority', label: 'Priorité', type: 'chips', options: [['l', 'Basse'], ['m', 'Moyenne'], ['h', 'Haute']], value: t.priority },
      { name: 'duration', label: 'Durée estimée (min)', type: 'number', value: t.duration, half: true },
      { name: 'repeat', label: 'Répéter', type: 'select', options: [['none', 'Jamais'], ['day', 'Chaque jour'], ['week', 'Chaque semaine'], ['month', 'Chaque mois']], value: t.repeat, half: true },
      { name: 'note', label: 'Note', type: 'textarea', value: t.note || '', placeholder: 'Détails (optionnel)' },
    ],
    onSubmit: d => {
      if (!d.title.trim()) { toast('Donne un titre à la tâche'); return false; }
      S.update(s => {
        if (id) {
          const x = s.tasks.find(k => k.id === id);
          if (x.date && d.date && d.date > x.date && !x.done) x.postponed = (x.postponed || 0) + 1;
          Object.assign(x, d, { title: d.title.trim() });
        } else s.tasks.push({ id: S.uid(), done: false, postponed: 0, focus: false, ...d, title: d.title.trim(), createdAt: S.today() });
      });
      toast(id ? 'Tâche modifiée' : 'Tâche ajoutée'); rerenderFn();
    },
    onDelete: id ? () => { S.update(s => s.tasks = s.tasks.filter(k => k.id !== id)); rerenderFn(); } : null,
  });
}

function moveTask(id) {
  const t = tasks().find(x => x.id === id);
  const sat = (() => { const d = new Date(); const add = (6 - d.getDay() + 7) % 7 || 7; return S.addDays(S.today(), add); })();
  const mon = (() => { const d = new Date(); const add = (8 - d.getDay()) % 7 || 7; return S.addDays(S.today(), add); })();
  const opts = [['Aujourd\'hui', S.today()], ['Demain', S.addDays(S.today(), 1)], ['Ce week-end', sat], ['Semaine prochaine', mon]];
  openSheet(`<div class="fh"><span data-close>Annuler</span><b>Déplacer</b><span></span></div>
    <p class="muted p">« ${esc(t.title)} »</p>
    <div class="chips">${opts.map(([l, d]) => `<span class="chip" data-d="${d}">${l}</span>`).join('')}</div>
    <div class="fl">Ou choisir une date</div><input type="date" class="inp" id="mvd" value="${t.date || S.today()}">
    <button class="btn gold wide" style="margin-top:16px" id="mvok">Déplacer</button>`, el => {
    const apply = d => { S.update(s => { const x = s.tasks.find(k => k.id === id); if (d > (x.date || '')) x.postponed = (x.postponed || 0) + 1; x.date = d; }); closeSheet(); toast('Tâche déplacée au ' + fmtDate(d)); rerenderFn(); };
    el.querySelectorAll('[data-d]').forEach(c => c.addEventListener('click', () => apply(c.dataset.d)));
    el.querySelector('#mvok').addEventListener('click', () => apply(el.querySelector('#mvd').value));
  });
}

function taskMenu(id) {
  const t = tasks().find(x => x.id === id);
  const focusCount = tasks().filter(x => x.focus && x.date === S.today() && !x.done).length;
  openSheet(`<div class="fh"><span data-close>Fermer</span><b>${esc(t.title)}</b><span></span></div>
    <div class="tmenu">
      <div data-a="edit">${ic('edit')}Modifier</div>
      <div data-a="move">${ic('arrow')}Déplacer</div>
      <div data-a="focus">${ic('target')}${t.focus ? 'Retirer des 3 priorités' : 'Mettre dans mes 3 priorités'}</div>
      <div data-a="timer">${ic('play')}Lancer un minuteur de concentration</div>
      <div data-a="del" class="danger-t">${ic('trash')}Supprimer</div>
    </div>`, el => el.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.a; closeSheet();
      setTimeout(() => {
        if (a === 'edit') editTask(id);
        if (a === 'move') moveTask(id);
        if (a === 'timer') startTimer(t);
        if (a === 'focus') {
          if (!t.focus && focusCount >= 3) { toast('Tu as déjà 3 priorités aujourd\'hui'); return; }
          S.update(s => { const x = s.tasks.find(k => k.id === id); x.focus = !x.focus; if (x.focus) x.date = S.today(); }); rerenderFn();
        }
        if (a === 'del') askDelete(t.title, () => { S.update(s => s.tasks = s.tasks.filter(k => k.id !== id)); rerenderFn(); toast('Tâche supprimée'); });
      }, 250);
    })));
}

// ---------- Minuteur de concentration ----------
let timerInt;
export function startTimer(t) {
  const mins = Number(t?.duration) || 25;
  let end = Date.now() + mins * 60000;
  openSheet(`<div class="fh"><span data-close>Fermer</span><b>Concentration</b><span></span></div>
    <div class="timer"><div class="tt">${esc(t?.title || 'Session')}</div><div class="big" id="tm">${mins}:00</div>
    <div class="chips" style="justify-content:center">${[5, 15, 25, 45].map(m => `<span class="chip ${m === mins ? 'on' : ''}" data-m="${m}">${m} min</span>`).join('')}</div>
    <p class="muted p" style="margin-top:14px">Range ton téléphone et fais seulement cette tâche. Tu peux le faire 💪</p>
    ${t?.id ? `<button class="btn gold wide" id="tdone">J'ai fini la tâche</button>` : ''}</div>`, el => {
    clearInterval(timerInt);
    const tick = () => {
      const left = Math.max(0, end - Date.now()); const m = Math.floor(left / 60000), s = Math.floor(left % 60000 / 1000);
      const e = el.querySelector('#tm'); if (!e) { clearInterval(timerInt); return; }
      e.textContent = `${m}:${String(s).padStart(2, '0')}`;
      if (left <= 0) { clearInterval(timerInt); e.textContent = 'Terminé ✓'; navigator.vibrate && navigator.vibrate([200, 100, 200]); }
    };
    timerInt = setInterval(tick, 500); tick();
    el.querySelectorAll('[data-m]').forEach(c => c.addEventListener('click', () => { end = Date.now() + c.dataset.m * 60000; el.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === c)); tick(); }));
    const d = el.querySelector('#tdone'); if (d) d.addEventListener('click', () => { if (!tasks().find(x => x.id === t.id)?.done) toggleTask(t.id); clearInterval(timerInt); closeSheet(); toast('Bravo, tâche terminée !'); rerenderFn(); });
  });
}

// ---------- Rendu ----------
export function taskRow(t, opts = {}) {
  const late = !t.done && t.date && t.date < S.today();
  const meta = [`<span class="pp ${t.priority}">${PRIO[t.priority] || 'Moyenne'}</span>`, `<span class="tag">${secLabel(t.section)}</span>`];
  if (late) meta.push(`<span class="rep">${fmtDate(t.date)}${t.postponed ? ` · reportée ${t.postponed} fois` : ''}</span>`);
  else if (t.done && t.doneAt) meta.push(`<span>Faite ${t.doneAt === S.today() ? "aujourd'hui" : 'le ' + fmtDate(t.doneAt)}</span>`);
  else { if (opts.showDate && t.date) meta.push(`<span>${fmtDate(t.date)}</span>`); if (t.time) meta.push(`<span>${t.time}</span>`); if (t.postponed > 1) meta.push(`<span class="rep">reportée ${t.postponed} fois</span>`); }
  return `<div class="tk ${t.done ? 'done' : ''}" data-tid="${t.id}">
    <div class="acts"><span class="e" data-act="edit">${ic('edit')}Modifier</span><span class="m" data-act="move">${ic('arrow')}Déplacer</span><span class="d" data-act="del">${ic('trash')}Supprimer</span></div>
    <div class="fr">${chk(t.done)}<div class="tx"><div class="tt">${esc(t.title)}</div><div class="meta">${meta.join('')}</div></div></div></div>`;
}

export function bindTaskRows(root, after) {
  root.querySelectorAll('.tk').forEach(row => {
    const id = row.dataset.tid, fr = row.querySelector('.fr');
    let x0 = null, y0 = null, dx = 0, swiping = false;
    fr.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; swiping = false; fr.style.transition = 'none'; }, { passive: true });
    fr.addEventListener('touchmove', e => {
      if (x0 == null) return;
      const ddx = e.touches[0].clientX - x0, ddy = e.touches[0].clientY - y0;
      if (!swiping && Math.abs(ddx) > 12 && Math.abs(ddx) > Math.abs(ddy)) swiping = true;
      if (swiping) { dx = Math.min(0, Math.max(-216, ddx + (row.classList.contains('sw') ? -216 : 0))); fr.style.transform = `translateX(${dx}px)`; }
    }, { passive: true });
    fr.addEventListener('touchend', () => {
      fr.style.transition = ''; fr.style.transform = '';
      if (swiping) { root.querySelectorAll('.tk.sw').forEach(r => r !== row && r.classList.remove('sw')); row.classList.toggle('sw', dx < -80); }
      x0 = null;
    });
    fr.addEventListener('click', e => {
      if (swiping) { swiping = false; return; }
      if (row.classList.contains('sw')) { row.classList.remove('sw'); return; }
      if (e.target.closest('.chk')) { toggleTask(id); after ? after() : rerenderFn(); if (tasks().find(x => x.id === id)?.done) toast('Bien joué ✓'); return; }
      taskMenu(id);
    });
    row.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
      row.classList.remove('sw');
      const a = b.dataset.act;
      if (a === 'edit') editTask(id);
      if (a === 'move') moveTask(id);
      if (a === 'del') askDelete(tasks().find(x => x.id === id)?.title, () => { S.update(s => s.tasks = s.tasks.filter(k => k.id !== id)); (after || rerenderFn)(); toast('Tâche supprimée'); });
    }));
  });
}

function weekStrip() {
  const d0 = new Date(); const dow = (d0.getDay() + 6) % 7; const mon = S.addDays(S.today(), -dow);
  return `<section class="card full" style="padding:14px 14px 12px"><div class="wk">${Array.from({ length: 7 }, (_, i) => {
    const d = S.addDays(mon, i), n = tasksFor(d), nd = n.filter(t => t.done).length;
    const dots = n.slice(0, 4).map(t => `<i class="${t.done ? 'g' : ''}"></i>`).join('');
    return `<div data-day="${d}">${['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'][i]}<b class="${d === (selDate || (view === 'today' ? S.today() : '')) ? 't' : ''}">${+d.slice(8)}${n.length ? `<small>${dots}</small>` : ''}</b></div>`;
  }).join('')}</div></section>`;
}

function stats() {
  const t = tasks(), td = S.today();
  const weekAgo = S.addDays(td, -6);
  const doneWeek = t.filter(x => x.done && x.doneAt >= weekAgo).length;
  const planned = t.filter(x => x.date >= weekAgo && x.date <= td);
  const onTime = planned.length ? Math.round(planned.filter(x => x.done && x.doneAt && x.doneAt <= x.date).length / planned.length * 100) : 0;
  let streak = 0;
  for (let i = 1; i < 365; i++) {
    const d = S.addDays(td, -i), p = tasksFor(d);
    if (!p.length) { if (i > 30) break; continue; }
    if (p.every(x => x.done && x.doneAt <= d)) streak++; else break;
  }
  return { doneWeek, onTime, streak };
}

export default {
  id: 'planning',
  addTask, startTimer,
  quick: [['Tâche', 'list', () => addTask()]],
  search(q) { return tasks().filter(t => (t.title + ' ' + (t.note || '')).toLowerCase().includes(q)).map(t => ({ title: t.title, meta: (t.done ? 'faite' : fmtDate(t.date)), sub: '' })); },
  render(el, ctx) {
    rerenderFn = () => this.render(el, ctx);
    const td = S.today(), tm = S.addDays(td, 1);
    const all = tasks();
    const late = sortT(overdue());
    const todayT = sortT(all.filter(t => t.date === td && !t.done));
    const doneToday = all.filter(t => t.done && t.date === td);
    const tomorrow = sortT(all.filter(t => t.date === tm));
    const done = all.filter(t => t.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || ''));
    const nodate = sortT(all.filter(t => !t.date && !t.done));
    const focus = all.filter(t => t.focus && t.date === td);
    const st = stats();

    const tabs = [['today', "Aujourd'hui", todayT.length], ['tomorrow', 'Demain', tomorrow.filter(t => !t.done).length], ['late', 'En retard', late.length], ['done', 'Faites', done.length]];
    let list = '';
    const grp = (label, arr, cls = '', opts) => arr.length ? `<div class="grp ${cls}"><span>${label}</span><span>${arr.length}</span></div>${arr.map(t => taskRow(t, opts)).join('')}` : '';
    if (selDate) {
      list = grp(fmtDate(selDate, { weekday: 'long', day: 'numeric', month: 'long' }), sortT(tasksFor(selDate))) || `<div class="empty">Rien de prévu ce jour-là.</div>`;
    } else if (view === 'today') {
      list = grp('En retard', late, 'late') + grp("Aujourd'hui", todayT) + grp('Faites aujourd\'hui', doneToday) + grp('Sans date', nodate);
      if (!late.length && !todayT.length) list += `<div class="empty">Aucune tâche pour aujourd'hui 🎉<br>Touche + pour en ajouter.</div>`;
    } else if (view === 'tomorrow') list = grp('Demain', tomorrow) || `<div class="empty">Rien de prévu pour demain.</div>`;
    else if (view === 'late') list = grp('En retard', late, 'late', { showDate: true }) || `<div class="empty">Aucune tâche en retard. Continue comme ça ✨</div>`;
    else list = grp('Faites', done.slice(0, 60), '', {}) || `<div class="empty">Aucune tâche terminée pour l'instant.</div>`;

    const focusCard = `<section class="card focus full">
      <div class="card-h"><div class="card-t"><span class="ic">${ic('target')}</span>Mes 3 priorités</div><span class="count">${focus.filter(t => t.done).length}/${focus.length || 3} faite${focus.filter(t => t.done).length > 1 ? 's' : ''}</span></div>
      ${focus.length ? focus.map((t, i) => `<div class="ft" data-fid="${t.id}" style="${t.done ? 'opacity:.55' : ''}"><span class="num" style="${t.done ? 'background:var(--silver)' : ''}">${t.done ? '✓' : i + 1}</span><div class="tx"><div class="tt" style="${t.done ? 'text-decoration:line-through' : ''}">${esc(t.title)}</div><div class="mt">${secLabel(t.section)}${t.time ? ' · ' + t.time : ''}</div></div>${t.done ? '' : `<span class="go" data-timer="${t.id}">▶ ${t.duration || 25} min</span>`}</div>`).join('')
        : `<div class="empty small">Choisis jusqu'à 3 tâches importantes : touche une tâche puis « Mettre dans mes 3 priorités ».</div>`}
    </section>`;

    el.innerHTML = `
      <header class="top"><div><div class="date">${fmtDate(td, { weekday: 'long', day: 'numeric', month: 'long' })}</div><h1 class="hello">Planning</h1></div>
        <button class="icon-btn" data-search aria-label="Rechercher">${ic('search')}</button></header>
      ${weekStrip()}
      <div class="tabs4">${tabs.map(([k, l, n]) => `<span class="${!selDate && view === k ? 'on' : ''} ${k === 'late' && n ? 'late' : ''}" data-view="${k}">${l}<i>${n}</i></span>`).join('')}</div>
      ${!selDate && view === 'today' ? focusCard : ''}
      <div class="list full">${list}</div>
      <div class="hint full">Glisse une tâche vers la gauche, ou touche-la, pour la modifier, la déplacer ou la supprimer</div>
      <section class="card full" style="margin-top:6px">
        <div class="card-h"><div class="card-t"><span class="ic s">${ic('chart')}</span>Ma semaine</div><span class="count">anti-procrastination</span></div>
        <div class="st4"><div><div class="n">${st.doneWeek}</div><div class="l">Tâches faites (7 j)</div></div>
        <div><div class="n">${st.onTime}<i> %</i></div><div class="l">Faites le jour prévu</div></div>
        <div><div class="n" style="color:var(--gold)">${st.streak}<i> j</i></div><div class="l">Série sans retard</div></div></div>
      </section>`;
    el.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => { view = b.dataset.view; selDate = null; rerenderFn(); }));
    el.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => { const d = b.dataset.day; selDate = (d === S.today()) ? null : (selDate === d ? null : d); if (!selDate) view = 'today'; rerenderFn(); }));
    el.querySelectorAll('[data-timer]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); startTimer(tasks().find(t => t.id === b.dataset.timer)); }));
    el.querySelectorAll('[data-fid]').forEach(b => b.addEventListener('click', () => taskMenu(b.dataset.fid)));
    bindTaskRows(el);
  },
};
