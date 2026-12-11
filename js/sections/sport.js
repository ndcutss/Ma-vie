import * as S from '../store.js';
import { ic, esc, formSheet, toast, fmtDate, bar, lineChart, historySheet } from '../ui.js';

const TYPES = [['course', 'Course'], ['muscu', 'Muscu'], ['marche', 'Marche'], ['natation', 'Natation'], ['velo', 'Vélo'], ['autre', 'Autre']];
const tLabel = k => (TYPES.find(t => t[0] === k) || [, k === 'foot' ? 'Foot' : 'Autre'])[1];
const SP = () => S.ensure('sport', () => ({
  sessions: [], body: [], weekTarget: 3, targetWeight: '',
  goals: [
    { id: 'sg-week', title: '3 séances par semaine', kind: 'weekly' },
    { id: 'sg-5k', title: 'Courir 5 km en moins de 30 min', kind: 'time', target: 30, current: '', unit: 'min', lower: true },
  ],
}));
let filter = 'all', bodyTab = 'weight', again = () => {};

const done = () => SP().sessions.filter(s => s.done !== false);
const monday = d => S.addDays(d, -((new Date(d + 'T12:00:00').getDay() + 6) % 7));
const fr1 = n => String(Math.round(n * 10) / 10).replace('.', ',');
const mm = m => { m = +m || 0; return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}` : `${m} min`; };
function weekStreak() {
  const t = SP().weekTarget; let n = 0, w = monday(S.today());
  const cnt = m => done().filter(s => s.date >= m && s.date <= S.addDays(m, 6)).length;
  if (cnt(w) >= t) n++;
  for (let i = 1; i < 200; i++) { const m = S.addDays(w, -7 * i); if (cnt(m) >= t) n++; else break; }
  return n;
}

function editSession(id, preset = {}) {
  const sp = SP(), s = id ? sp.sessions.find(x => x.id === id) : { type: 'course', date: S.today(), time: '', duration: 30, distance: '', score: '7', goal: '', comment: '', done: true, ...preset };
  const types = S.get().settings.footballEnabled ? [...TYPES.slice(0, 5), ['foot', 'Foot'], TYPES[5]] : TYPES;
  formSheet({
    title: id ? 'Modifier la séance' : (s.done === false ? 'Planifier une séance' : 'Nouvelle séance'),
    submit: 'Enregistrer la séance',
    fields: [
      { name: 'type', label: 'Sport', type: 'chips', options: types, value: s.type },
      { name: 'title', label: 'Nom (optionnel)', value: s.title || '', placeholder: 'Ex. : Course + gainage' },
      { name: 'date', label: 'Date', type: 'date', value: s.date, half: true },
      { name: 'time', label: 'Heure', type: 'time', value: s.time, half: true },
      { name: 'duration', label: 'Durée (min)', type: 'number', value: s.duration, half: true },
      { name: 'distance', label: 'Distance (km, optionnel)', type: 'number', value: s.distance, half: true },
      { name: 'done', label: 'Statut', type: 'chips', options: [['1', 'Faite'], ['0', 'Prévue']], value: s.done === false ? '0' : '1' },
      { name: 'score', label: 'Note de la séance (ressenti /10)', type: 'chips', options: ['4', '5', '6', '7', '8', '9', '10'].map(v => [v, v]), value: String(s.score || '') },
      { name: 'goal', label: 'Objectif lié', type: 'chips', options: [['', 'Aucun'], ...sp.goals.map(g => [g.id, g.title])], value: s.goal || '' },
      { name: 'result', label: 'Résultat pour cet objectif (ex. 31.5 min, 1.25 min)', type: 'number', value: s.result || '' },
      { name: 'comment', label: 'Commentaire', value: s.comment },
    ],
    onSubmit: d => {
      const v = { ...d, done: d.done !== '0', duration: +d.duration || 0, distance: d.distance ? +d.distance : '', score: d.score ? +d.score : '', result: d.result ? +d.result : '' };
      let record = false;
      S.update(st => {
        if (id) Object.assign(st.sport.sessions.find(x => x.id === id), v); else st.sport.sessions.push({ id: S.uid(), ...v });
        const g = st.sport.goals.find(x => x.id === v.goal);
        if (g && v.result && v.done) { const best = g.current === '' || g.current == null ? null : +g.current; if (best == null || (g.lower ? v.result < best : v.result > best)) { g.current = v.result; record = true; v.record = true; if (!id) st.sport.sessions.at(-1).record = true; } }
      });
      toast(record ? 'Nouveau record 🏆' : v.done ? 'Séance enregistrée 💪' : 'Séance prévue'); again();
    },
    onDelete: id ? () => { S.update(st => st.sport.sessions = st.sport.sessions.filter(x => x.id !== id)); again(); } : null,
  });
}
function addMeasure(id = null) {
  const last = SP().body.at(-1) || {}, m = id ? SP().body.find(x => x.id === id) : null;
  if (id && !m) return;
  const v0 = k => m ? (m[k] ?? '') : '';
  formSheet({
    title: id ? 'Modifier la mesure' : 'Nouvelle mesure', submit: 'Enregistrer la mesure',
    delLabel: m ? 'la mesure du ' + fmtDate(m.date, { day: 'numeric', month: 'long' }) : '',
    onDelete: id ? () => { S.update(st => st.sport.body = st.sport.body.filter(x => x.id !== id)); again(); } : null,
    fields: [
      { name: 'date', label: 'Date', type: 'date', value: m ? m.date : S.today() },
      { name: 'weight', label: 'Poids (kg)', type: 'number', value: v0('weight'), placeholder: last.weight ? String(last.weight) : '', half: true },
      { name: 'height', label: 'Taille (cm)', type: 'number', value: m ? v0('height') : (last.height || ''), half: true },
      { name: 'fat', label: 'Masse grasse (%)', type: 'number', value: v0('fat'), placeholder: last.fat ? String(last.fat) : '', half: true },
      { name: 'muscle', label: 'Masse musculaire (%)', type: 'number', value: v0('muscle'), placeholder: last.muscle ? String(last.muscle) : '', half: true },
      { name: 'targetWeight', label: 'Objectif de poids (kg, optionnel)', type: 'number', value: SP().targetWeight },
    ],
    onSubmit: d => {
      const n = k => d[k] === '' ? null : +String(d[k]).replace(',', '.');
      if ([n('weight'), n('fat'), n('muscle'), n('height')].every(v => v == null)) { toast('Indique au moins une valeur'); return false; }
      S.update(st => { const v = { date: d.date || S.today(), weight: n('weight'), height: n('height'), fat: n('fat'), muscle: n('muscle') }; if (id) Object.assign(st.sport.body.find(x => x.id === id), v); else st.sport.body.push({ id: S.uid(), ...v }); st.sport.body.sort((a, b) => a.date.localeCompare(b.date)); st.sport.targetWeight = d.targetWeight; });
      toast(id ? 'Mesure modifiée' : 'Mesure enregistrée'); again();
    },
  });
}
function editGoal(id) {
  const g = id ? SP().goals.find(x => x.id === id) : { title: '', kind: 'record', target: '', current: '', unit: '', lower: false };
  formSheet({
    title: id ? 'Modifier l\'objectif' : 'Nouvel objectif sportif',
    fields: [
      { name: 'title', label: 'Objectif', value: g.title, placeholder: 'Ex. : Gainage 2 minutes' },
      ...(g.kind === 'weekly' ? [{ name: 'weekTarget', label: 'Séances par semaine', type: 'number', value: SP().weekTarget }] : [
        { name: 'target', label: 'Cible', type: 'number', value: g.target, half: true }, { name: 'unit', label: 'Unité', value: g.unit, placeholder: 'min, km, kg…', half: true },
        { name: 'current', label: 'Meilleur résultat actuel', type: 'number', value: g.current, half: true },
        { name: 'lower', label: 'Le mieux, c\'est', type: 'chips', options: [['0', 'Plus haut'], ['1', 'Plus bas (temps)']], value: g.lower ? '1' : '0', half: true }]),
    ],
    onSubmit: d => {
      if (!d.title.trim()) return false;
      S.update(st => {
        if (g.kind === 'weekly') { st.sport.weekTarget = Math.max(1, +d.weekTarget || 3); Object.assign(st.sport.goals.find(x => x.id === id), { title: d.title }); return; }
        const v = { title: d.title.trim(), target: +d.target || 0, unit: d.unit, current: d.current === '' ? '' : +d.current, lower: d.lower === '1', kind: 'record' };
        if (id) Object.assign(st.sport.goals.find(x => x.id === id), v); else st.sport.goals.push({ id: S.uid(), ...v });
      });
      again();
    },
    onDelete: id ? () => { S.update(st => st.sport.goals = st.sport.goals.filter(x => x.id !== id)); again(); } : null,
  });
}

function goalHTML(g) {
  const sp = SP();
  if (g.kind === 'weekly') { const ws = weekStreak(), wk = done().filter(s => s.date >= monday(S.today())).length; return `<div class="ob" data-goal="${g.id}"><div class="hd"><div class="tt">${esc(g.title)}</div><div class="v">${ws} sem.</div></div><div class="mt">${ws ? `Tenu ${ws} semaine${ws > 1 ? 's' : ''} de suite` : 'Commence cette semaine'} · ${wk}/${sp.weekTarget} cette semaine</div>${bar(wk / sp.weekTarget)}</div>`; }
  const has = g.current !== '' && g.current != null, t = +g.target || 0, c = +g.current;
  const pct = !has || !t ? 0 : g.lower ? Math.min(1, t / c) : Math.min(1, c / t);
  const fmt = v => g.unit === 'min' ? `${Math.floor(v)}:${String(Math.round((v % 1) * 60)).padStart(2, '0')}` : `${fr1(v)} ${g.unit || ''}`;
  const rest = has && t ? (g.lower ? (c > t ? `il reste ${fmt(c - t)} à gagner` : 'objectif atteint 🎉') : (c < t ? `encore ${fmt(t - c)}` : 'objectif atteint 🎉')) : 'Ajoute un résultat dans une séance';
  return `<div class="ob" data-goal="${g.id}"><div class="hd"><div class="tt">${esc(g.title)}</div><div class="v">${has ? fmt(c) : '–'}</div></div><div class="mt">${has ? 'Meilleur résultat · ' : ''}${rest}</div>${bar(pct)}</div>`;
}

export default {
  id: 'sport',
  quick: [['Séance', 'run', () => editSession(null)], ['Mesure', 'chart', () => addMeasure()]],
  search(q) {
    return SP().sessions.filter(s => ((s.title || tLabel(s.type)) + ' ' + (s.comment || '')).toLowerCase().includes(q)).map(s => ({ title: s.title || tLabel(s.type), meta: fmtDate(s.date) }));
  },
  render(el) {
    again = () => this.render(el);
    const sp = SP(), td = S.today(), month = td.slice(0, 7);
    const ds = done(), mon = ds.filter(s => s.date.startsWith(month));
    const scored = mon.filter(s => s.score), wk = ds.filter(s => s.date >= monday(td)).length;
    const next = sp.sessions.filter(s => s.done === false && s.date >= td).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))[0];
    // minutes par semaine (8 semaines)
    const weeks = Array.from({ length: 8 }, (_, i) => { const m = S.addDays(monday(td), -7 * (7 - i)); const min = ds.filter(s => s.date >= m && s.date <= S.addDays(m, 6)).reduce((a, s) => a + (+s.duration || 0), 0); const d = new Date(m + 'T12:00:00'); const on = new Date(d.getFullYear(), 0, 4); const wn = 1 + Math.round(((d - on) / 864e5 - 3 + ((on.getDay() + 6) % 7)) / 7); return [`S${wn}`, min]; });
    const wmax = Math.max(60, ...weeks.map(w => w[1]));
    // corps
    const B = sp.body, lastOf = k => [...B].reverse().find(m => m[k] != null);
    const lw = lastOf('weight'), lh = lastOf('height'), lf = lastOf('fat'), lm = lastOf('muscle');
    const delta = (k, unit) => { const l = lastOf(k); if (!l) return ''; const from = B.find(m => m[k] != null && m.date >= S.addDays(l.date, -62)); if (!from || from === l) return ''; const d = l[k] - from[k]; const mo = Math.max(1, Math.round(S.daysBetween(from.date, l.date) / 30)); return `${d > 0 ? '+' : d < 0 ? '−' : ''}${fr1(Math.abs(d))} ${unit} en ${mo} mois`; };
    const bmi = lw && lh ? lw.weight / ((lh.height / 100) ** 2) : null;
    const series = B.filter(m => m[bodyTab] != null).slice(-12).map(m => [fmtDate(m.date, { day: 'numeric', month: 'numeric' }), m[bodyTab]]);
    const hist = [...ds].filter(s => filter === 'all' || s.type === filter).sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || ''))).slice(0, 20);
    const icn = t => t === 'course' || t === 'marche' ? 'run' : t === 'muscu' ? 'fire' : 'sport';

    el.innerHTML = `
      <header class="top"><div><div class="date">Sport</div><h1 class="hello">Mon sport</h1></div>
        <button class="icon-btn" data-search aria-label="Rechercher">${ic('search')}</button></header>
      <section class="card">
        <div class="kpi">
          <div><div class="n">${mon.length}</div><div class="l">Séances ce mois</div></div>
          <div><div class="n">${mm(mon.reduce((a, s) => a + (+s.duration || 0), 0)).replace(' min', '<i> min</i>').replace(' h', '<i> h</i>')}</div><div class="l">Temps total</div></div>
          <div><div class="n">${scored.length ? fr1(scored.reduce((a, s) => a + s.score, 0) / scored.length) : '–'}<i>/10</i></div><div class="l">Ressenti moyen</div></div>
          <div><div class="n" style="color:var(--gold)">${weekStreak()}</div><div class="l">Semaines d'affilée</div></div>
        </div>
        <div class="goal"><div class="pl"><span>Cette semaine : ${sp.weekTarget} séances</span><span>${wk}/${sp.weekTarget}</span></div>${bar(wk / sp.weekTarget)}</div>
      </section>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('clock')}</span>Prochaine séance</div><span class="link" data-plan>+ Planifier</span></div>
        ${next ? `<div class="next"><div class="h"><b>${next.time || '–'}</b><small>${next.date === td ? ((next.time || '') >= '18:00' ? 'Ce soir' : "Aujourd'hui") : fmtDate(next.date, { weekday: 'short', day: 'numeric' })}</small></div><div class="tx" data-sess="${next.id}"><div class="tt">${esc(next.title || tLabel(next.type))}</div><div class="mt">${[mm(next.duration), next.distance ? fr1(next.distance) + ' km' : '', next.comment].filter(Boolean).map(esc).join(' · ')}</div></div><button class="btn ghost" data-did="${next.id}" style="padding:9px 12px;font-size:12.5px">Fait ✓</button></div>`
          : `<div class="empty small">Aucune séance prévue. Planifie la prochaine pour ne pas repousser.</div>`}
      </section>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic s">${ic('chart')}</span>Progression</div><span class="count">minutes par semaine</span></div>
        <div class="chart">${weeks.map(([l, m], i) => `<div><b>${m || ''}</b><i class="${i >= 5 ? 'g' : ''}" style="height:${Math.max(3, Math.round(m / wmax * 84))}px;${i === 7 ? 'opacity:.6' : ''}"></i>${l}</div>`).join('')}</div>
      </section>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('user')}</span>Mon corps</div><span class="link" data-measure>+ Mesure</span></div>
        <div class="body4">
          <div class="bm"><small>Poids</small><b>${lw ? fr1(lw.weight) : '–'}<i> kg</i></b><div class="d">${delta('weight', 'kg')}</div></div>
          <div class="bm s"><small>Taille</small><b>${lh ? Math.round(lh.height) : '–'}<i> cm</i></b><div class="d">${bmi ? 'IMC ' + fr1(bmi) : ''}</div></div>
          <div class="bm"><small>Masse grasse</small><b>${lf ? fr1(lf.fat) : '–'}<i> %</i></b><div class="d">${delta('fat', 'pt')}</div></div>
          <div class="bm"><small>Masse musculaire</small><b>${lm ? fr1(lm.muscle) : '–'}<i> %</i></b><div class="d g">${delta('muscle', 'pt')}</div></div>
        </div>
        ${lineChart(series, { fmt: v => fr1(v) + (bodyTab === 'weight' ? ' kg' : ' %') })}
        <div class="btabs">${[['weight', 'Poids'], ['fat', 'Graisse'], ['muscle', 'Muscle']].map(([k, l]) => `<span class="${bodyTab === k ? 'on' : ''}" data-bt="${k}">${l}</span>`).join('')}</div>
        ${sp.body.length ? `<div class="edhint link" data-allm>${ic('edit')} Voir, modifier ou supprimer mes mesures (${sp.body.length})</div>` : ''}
        <div class="pl" style="margin-top:8px"><span>${B.length ? 'Dernière mesure : ' + fmtDate(B.at(-1).date) : 'Aucune mesure pour l\'instant'}</span><span>${sp.targetWeight ? 'Objectif : ' + sp.targetWeight + ' kg' : ''}</span></div>
      </section>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('target')}</span>Mes objectifs</div><span class="link" data-addgoal>+ Objectif</span></div>
        ${sp.goals.map(goalHTML).join('')}
      </section>
      <section class="card full">
        <div class="card-h"><div class="card-t"><span class="ic s">${ic('cal')}</span>Historique</div><span class="link" data-addsess>+ Séance</span></div>
        <div class="filters">${[['all', 'Tout'], ...TYPES.slice(0, 3)].map(([k, l]) => `<span class="${filter === k ? 'on' : ''}" data-flt="${k}">${l}</span>`).join('')}</div>
        ${hist.map(s => `<div class="se" data-sess="${s.id}"><div class="ic2">${ic(icn(s.type))}</div><div class="tx"><div class="hd"><div class="tt">${esc(s.title || tLabel(s.type))}${s.distance ? ' ' + fr1(s.distance) + ' km' : ''}</div><div class="dt">${fmtDate(s.date)}</div></div><div class="mt"><span class="pill">${mm(s.duration)}</span>${s.record ? '<span class="pill g">Record</span>' : ''}${s.score ? `<span class="pill">Note ${s.score}/10</span>` : ''}</div>${s.comment ? `<div class="cm">${esc(s.comment)}</div>` : ''}</div></div>`).join('') || '<div class="empty small">Aucune séance enregistrée.</div>'}
        ${sp.sessions.length ? `<div class="edhint link" data-allsess>${ic('edit')} Toutes mes séances (${sp.sessions.length}) · modifier ou supprimer</div>` : ''}
        ${S.get().settings.footballEnabled ? '' : '<div class="muted small" style="margin-top:10px">Foot désactivé · réactivable dans Réglages</div>'}
      </section>`;
    const $ = (s, f) => el.querySelectorAll(s).forEach(b => b.addEventListener('click', f));
    $('[data-plan]', () => editSession(null, { done: false, date: S.addDays(td, 1), score: '' }));
    $('[data-did]', e => { e.stopPropagation(); const id = e.currentTarget.dataset.did; S.update(st => { const s = st.sport.sessions.find(x => x.id === id); s.done = true; s.date = td; }); toast('Bravo 💪 Note ta séance'); editSession(id); again(); });
    $('[data-sess]', e => editSession(e.currentTarget.dataset.sess));
    $('[data-measure]', () => addMeasure());
    $('[data-allm]', () => historySheet('Mes mesures', [...SP().body].reverse().map(m => ({ id: m.id, t: fmtDate(m.date, { day: 'numeric', month: 'long', year: 'numeric' }), m: [m.weight != null ? fr1(m.weight) + ' kg' : '', m.height != null ? m.height + ' cm' : '', m.fat != null ? 'graisse ' + fr1(m.fat) + ' %' : '', m.muscle != null ? 'muscle ' + fr1(m.muscle) + ' %' : ''].filter(Boolean).join(' · ') })), addMeasure, 'Aucune mesure pour le moment.'));
    $('[data-allsess]', () => historySheet('Toutes mes séances', [...SP().sessions].sort((a, b) => b.date.localeCompare(a.date)).map(s => ({ id: s.id, t: s.title || tLabel(s.type), m: fmtDate(s.date) + ' · ' + mm(s.duration) + (s.distance ? ' · ' + fr1(s.distance) + ' km' : ''), r: s.done === false ? 'Prévue' : '' })), editSession, 'Aucune séance.'));
    $('[data-bt]', e => { bodyTab = e.currentTarget.dataset.bt; again(); });
    $('[data-addgoal]', () => editGoal(null));
    $('[data-goal]', e => editGoal(e.currentTarget.dataset.goal));
    $('[data-addsess]', () => editSession(null));
    $('[data-flt]', e => { filter = e.currentTarget.dataset.flt; again(); });
  },
};
