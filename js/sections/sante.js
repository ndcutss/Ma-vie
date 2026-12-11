import * as S from '../store.js';
import { ic, esc, formSheet, openSheet, closeSheet, toast, fmtDate, lineChart, historySheet } from '../ui.js';

const MOODS = [['Difficile', 'M8 16s1.5-2 4-2 4 2 4 2'], ['Bof', 'M8 15.5s1.5-1 4-1 4 1 4 1'], ['Neutre', 'M8 15h8'], ['Bien', 'M8 14s1.5 2 4 2 4-2 4-2'], ['Super', 'M7.5 13.5s1.5 3 4.5 3 4.5-3 4.5-3']];
const MEALS = [['pdj', 'Petit-déjeuner', '08:00'], ['dej', 'Déjeuner', '13:00'], ['col', 'Collation', '16:30'], ['din', 'Dîner', '20:00']];
const MTAG = [['eq', 'Équilibré'], ['cop', 'Copieux'], ['leg', 'Léger'], ['rap', 'Sur le pouce']];
const FLOW = [['none', 'Aucun'], ['spot', 'Spotting'], ['light', 'Léger'], ['med', 'Moyen'], ['heavy', 'Abondant']];
const SYM = ['Crampes', 'Fatigue', 'Maux de tête', 'Ballonnements', 'Douleur au dos', 'Seins sensibles', 'Acné', 'Fringales'];
const CMOOD = ['Calme', 'Irritable', 'Triste', 'Anxieuse', 'Énergique'];

const H = () => S.ensure('health', () => ({ mood: {}, sleep: {}, water: {}, meals: {}, waterGoal: 8 }));
const C = () => S.ensure('cycle', () => ({ periods: [], days: {}, pausePrayers: true, makeUpAuto: true, makeUpDays: 0, remind: true, lock: false, pin: '' }));
let tab = 'today', calMonth = null, unlocked = false, again = () => {};

// ---------- Sommeil ----------
const mins = t => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };
const sleepMin = s => s && s.bed && s.wake ? ((mins(s.wake) - mins(s.bed) + 1440) % 1440) : 0;
const hm = m => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
function editSleep(d = S.today()) {
  const had = !!H().sleep[d], s = H().sleep[d] || { bed: '23:00', wake: '07:00', q: '3' };
  formSheet({ title: 'Ma nuit', fields: [
    { name: 'date', label: 'Nuit se terminant le', type: 'date', value: d },
    { name: 'bed', label: 'Couchée à', type: 'time', value: s.bed, half: true }, { name: 'wake', label: 'Levée à', type: 'time', value: s.wake, half: true },
    { name: 'q', label: 'Qualité', type: 'chips', options: ['1', '2', '3', '4', '5'].map(v => [v, v + '/5']), value: String(s.q) }],
    onSubmit: v => { S.update(st => { if (had && v.date !== d) delete st.health.sleep[d]; st.health.sleep[v.date] = { bed: v.bed, wake: v.wake, q: +v.q || 3 }; }); toast('Nuit enregistrée'); again(); },
    onDelete: had ? () => { S.update(st => delete st.health.sleep[d]); again(); } : null, delLabel: 'la nuit du ' + fmtDate(d, { day: 'numeric', month: 'long' }) });
}
// ---------- Repas ----------
function editMeal(slot, d = S.today()) {
  const m = (H().meals[d] || []).find(x => x.slot === slot) || { slot, time: MEALS.find(x => x[0] === slot)[2], what: '', tag: 'eq' };
  formSheet({ title: MEALS.find(x => x[0] === slot)[1], fields: [
    { name: 'what', label: 'Qu\'as-tu mangé ?', value: m.what, placeholder: 'Ex. : Thiéboudienne' }, { name: 'time', label: 'Heure', type: 'time', value: m.time },
    { name: 'tag', label: 'C\'était…', type: 'chips', options: MTAG, value: m.tag }],
    onSubmit: v => { S.update(st => { const a = st.health.meals[d] = (st.health.meals[d] || []).filter(x => x.slot !== slot); a.push({ slot, ...v }); }); again(); },
    onDelete: m.what ? () => { S.update(st => st.health.meals[d] = (st.health.meals[d] || []).filter(x => x.slot !== slot)); again(); } : null });
}

// ---------- Cycle ----------
function cycleCalc() {
  const c = C(), P = [...c.periods].sort((a, b) => a.start.localeCompare(b.start)), td = S.today();
  const lens = P.slice(1).map((p, i) => S.daysBetween(P[i].start, p.start)).filter(n => n >= 15 && n <= 60).slice(-6);
  const avgCycle = lens.length ? Math.round(lens.reduce((a, b) => a + b, 0) / lens.length) : 28;
  const plens = P.filter(p => p.end).map(p => S.daysBetween(p.start, p.end) + 1).slice(-6);
  const avgPeriod = plens.length ? Math.round(plens.reduce((a, b) => a + b, 0) / plens.length) : 5;
  const sd = lens.length > 1 ? Math.round(Math.sqrt(lens.reduce((a, b) => a + (b - avgCycle) ** 2, 0) / lens.length)) : null;
  const last = P.at(-1);
  if (!last) return { P, avgCycle, avgPeriod, sd, lens };
  const day = S.daysBetween(last.start, td) + 1;
  let next = S.addDays(last.start, avgCycle); while (next < td) next = S.addDays(next, avgCycle);
  const inPeriod = !last.end ? day <= 10 : td <= last.end;
  const ovu = S.addDays(next, -14), fertStart = S.addDays(ovu, -5), fertEnd = S.addDays(ovu, 1);
  const phase = inPeriod ? 'Règles' : td < S.addDays(ovu, -1) ? 'Folliculaire' : td <= S.addDays(ovu, 1) ? 'Ovulation' : 'Lutéale';
  return { P, avgCycle, avgPeriod, sd, lens, last, day, next, inNext: S.daysBetween(td, next), inPeriod, ovu, fertStart, fertEnd, phase };
}
function editPeriod(i) {
  const p = C().periods[i]; if (!p) return;
  formSheet({ title: 'Modifier mes règles', fields: [{ name: 'start', label: 'Premier jour', type: 'date', value: p.start, half: true }, { name: 'end', label: 'Dernier jour', type: 'date', value: p.end || '', half: true }],
    onSubmit: d => { if (!d.start) return false; if (d.end && d.end < d.start) { toast('Le dernier jour est avant le premier'); return false; }
      S.update(st => { const x = st.cycle.periods[i]; x.start = d.start; x.end = d.end || null; st.cycle.periods.sort((a, b) => a.start.localeCompare(b.start)); }); toast('Règles modifiées'); again(); },
    onDelete: () => { S.update(st => st.cycle.periods.splice(i, 1)); again(); }, delLabel: 'les règles du ' + fmtDate(p.start, { day: 'numeric', month: 'long' }) });
}
function allPeriods() {
  const P = C().periods.map((p, i) => ({ p, i })).sort((a, b) => b.p.start.localeCompare(a.p.start));
  historySheet('Mes règles enregistrées', P.map(({ p, i }) => ({ id: String(i), t: 'Du ' + fmtDate(p.start, { day: 'numeric', month: 'long', year: 'numeric' }), m: p.end ? 'au ' + fmtDate(p.end, { day: 'numeric', month: 'long' }) + ` · ${S.daysBetween(p.start, p.end) + 1} jours` : 'en cours' })), id => editPeriod(+id), 'Aucunes règles enregistrées.');
}
const periodDays = (p, avg) => { const out = [], end = p.end || S.addDays(p.start, avg - 1); for (let d = p.start; d <= end; d = S.addDays(d, 1)) out.push(d); return out; };
// Jours de règles pendant le Ramadan = jours de jeûne à rattraper (calendrier hégirien Umm al-Qura)
function computeMakeUp() {
  const c = C(); let n = 0; const fmt = new Intl.DateTimeFormat('fr-FR-u-ca-islamic-umalqura', { month: 'numeric' });
  const td = S.today();
  c.periods.forEach(p => periodDays(p, cycleCalc().avgPeriod).forEach(d => { if (d <= td && +fmt.format(new Date(d + 'T12:00:00')).replace(/\D/g, '') === 9) n++; }));
  if (n !== c.makeUpDays) S.update(st => st.cycle.makeUpDays = n);
}
export function cycleMini() {
  const c = S.get().cycle; if (!c || !c.periods?.length) return null;
  if (c.lock) return { text: 'Espace protégé par code', right: '' };
  const k = cycleCalc();
  const txt = k.inPeriod ? `Jour ${k.day} · règles en cours` : `Jour ${k.day} · phase ${k.phase.toLowerCase()} · prochaines règles ${k.inNext <= 2 && c.remind ? '⚠ ' : ''}dans ${k.inNext} jour${k.inNext > 1 ? 's' : ''}`;
  return { text: txt, right: fmtDate(k.next, { day: 'numeric', month: 'short' }) };
}

function cycleView() {
  const c = C();
  if (c.lock && c.pin && !unlocked) return `<section class="card"><div class="empty">${ic('lock')}<br>Cet espace est verrouillé.<br><button class="btn gold" data-unlock style="margin-top:14px">Entrer mon code</button></div></section>`;
  const k = cycleCalc(), td = S.today(), dd = c.days[td] || {};
  const m = calMonth || td.slice(0, 7), first = m + '-01', dim = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(), off = (new Date(first + 'T12:00:00').getDay() + 6) % 7;
  const real = new Set(k.P.flatMap(p => periodDays(p, k.avgPeriod)));
  const pred = new Set(), fert = new Set();
  if (k.last) { let n = k.next; for (let i = 0; i < 3; i++) { for (let j = 0; j < k.avgPeriod; j++) pred.add(S.addDays(n, j)); const o = S.addDays(n, -14); for (let j = -5; j <= 1; j++) fert.add(S.addDays(o, j)); n = S.addDays(n, k.avgCycle); } }
  let cal = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(d => `<div class="dw">${d}</div>`).join('') + '<div></div>'.repeat(off);
  for (let i = 0; i < dim; i++) { const d = S.addDays(first, i); cal += `<div class="cd ${real.has(d) ? 'p' : pred.has(d) && d > td ? 'pp' : ''} ${fert.has(d) && !real.has(d) ? 'f' : ''} ${d === td ? 't' : ''} ${c.days[d] ? 'n' : ''}" data-cday="${d}"><span>${i + 1}</span></div>`; }
  const hist = k.P.slice(-6).reverse().map((p, i, a) => { const nxt = k.P[k.P.indexOf(p) + 1]; const len = nxt ? S.daysBetween(p.start, nxt.start) : null; const pl = p.end ? S.daysBetween(p.start, p.end) + 1 : k.avgPeriod; const L = len || k.avgCycle;
    return `<div class="hr"><span class="hd">${fmtDate(p.start, { day: 'numeric', month: 'short' })}</span><div class="hb2"><i class="pb" style="width:${pl / 40 * 100}%"></i><i class="rb" style="width:${Math.max(0, L - pl) / 40 * 100}%;${len ? '' : 'opacity:.4'}"></i></div><span class="hn">${len ? len + ' j' : '…'}</span></div>`; }).join('');
  const tg = (key, t, d) => `<div class="tg"><div><div class="tt">${t}</div><div class="de">${d}</div></div><div class="sw ${(key === 'hide' ? S.get().settings.hideCycleOnToday : c[key]) ? 'on' : ''}" data-ctg="${key}"></div></div>`;
  return `
    <section class="card">
      <div class="summary">
        <div class="ring big"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg2" cx="60" cy="60" r="52" style="stroke-dashoffset:${k.last ? 327 - 327 * Math.min(1, k.day / k.avgCycle) : 327}"/></svg>
          <div class="val"><div><small>Jour</small><b>${k.last ? k.day : '–'}</b><small>sur ${k.avgCycle}</small></div></div></div>
        <div class="cyc cycv">${k.last ? `<div class="sub">Phase actuelle</div><div class="ti">${k.phase}</div><div class="nx">Prochaines règles dans <b>${k.inNext} jour${k.inNext > 1 ? 's' : ''}</b></div><div class="de">vers le ${fmtDate(k.next, { weekday: 'long', day: 'numeric', month: 'long' })}</div>`
          : `<div class="sub">Pour commencer</div><div class="nx">Indique le premier jour de tes dernières règles pour calculer les prévisions.</div>`}</div>
      </div>
      <div class="actions">${k.last && !k.last.end && k.inPeriod ? `<button class="btn gold" data-pend>Mes règles sont finies</button>` : `<button class="btn gold" data-pstart>Mes règles ont commencé</button>`}<button class="btn ghost" data-ppast>Date passée</button></div>
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic">${ic('cal')}</span>${new Date(first + 'T12:00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }).replace(/^./, x => x.toUpperCase())}</div><span class="link"><span data-cm="-1">‹</span>&nbsp;&nbsp;&nbsp;<span data-cm="1">›</span></span></div>
      <div class="cal">${cal}</div>
      <div class="legend"><span><i class="lg p"></i>Règles</span><span><i class="lg pp"></i>Prévues</span><span><i class="lg f"></i>Fenêtre fertile estimée</span></div>
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic s">${ic('pen')}</span>Aujourd'hui</div><span class="count">${fmtDate(td)}</span></div>
      <div class="lbl">Flux</div><div class="chips one">${FLOW.map(([v, l]) => `<span class="chip ${(dd.flow || 'none') === v ? 'on' : ''}" data-flow="${v}">${l}</span>`).join('')}</div>
      <div class="lbl">Symptômes</div><div class="chips">${SYM.map(s => `<span class="chip ${(dd.sym || []).includes(s) ? 'on' : ''}" data-sym="${s}">${s}</span>`).join('')}</div>
      <div class="lbl">Humeur et énergie</div><div class="chips">${CMOOD.map(s => `<span class="chip ${(dd.mood || []).includes(s) ? 'on' : ''}" data-cmood="${s}">${s}</span>`).join('')}</div>
      <div class="lbl">Note</div><div class="note" data-cnote>${esc(dd.note || 'Ajouter une note…')}</div>
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic">${ic('chart')}</span>Statistiques</div><span class="count">${k.lens.length} cycle${k.lens.length > 1 ? 's' : ''} suivi${k.lens.length > 1 ? 's' : ''}</span></div>
      <div class="stats3"><div><div class="n">${k.avgCycle} <i>j</i></div><div class="l">Cycle moyen</div></div><div><div class="n">${k.avgPeriod} <i>j</i></div><div class="l">Règles en moyenne</div></div><div><div class="n">${k.sd == null ? '–' : '±' + k.sd} <i>j</i></div><div class="l">Régularité</div></div></div>
      ${hist || '<div class="muted small">L\'historique apparaîtra après tes premiers cycles.</div>'}
      ${k.P.length ? `<div class="edhint link" data-pall>${ic('edit')} Modifier ou supprimer une date de règles</div>` : ''}
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic">${ic('moon')}</span>Lien avec Religion</div><span class="count">optionnel</span></div>
      ${tg('pausePrayers', 'Mettre les prières en pause pendant les règles', 'Ta série de prières n\'est pas cassée')}
      ${tg('makeUpAuto', 'Compter les jours de jeûne à rattraper', `Jours de règles pendant le Ramadan${c.makeUpDays ? ` · ${c.makeUpDays} jour${c.makeUpDays > 1 ? 's' : ''} compté${c.makeUpDays > 1 ? 's' : ''}` : ''}`)}
    </section>
    <section class="card">
      ${tg('remind', 'Rappel 2 jours avant les règles', 'Affiché sur la page Aujourd\'hui')}
      ${tg('hide', 'Masquer sur la page Aujourd\'hui', 'Pour plus de discrétion')}
      ${tg('lock', 'Verrouiller cet espace par code', 'Code à 4 chiffres')}
      <p class="disc">Les prévisions sont des estimations calculées à partir de tes cycles enregistrés. Ce n'est pas un avis médical ni une méthode de contraception. Tes données restent sur ton appareil.</p>
    </section>`;
}
function pinSheet(title, onOk) {
  openSheet(`<div class="fh"><span data-close>Annuler</span><b>${title}</b><span></span></div><input class="inp" id="pin" type="password" inputmode="numeric" maxlength="4" placeholder="••••" style="text-align:center;font-size:28px;letter-spacing:.5em"><button class="btn gold wide" id="pinok" style="margin-top:14px">Valider</button>`,
    el => { const i = el.querySelector('#pin'); setTimeout(() => i.focus(), 300); el.querySelector('#pinok').addEventListener('click', () => { if (!/^\d{4}$/.test(i.value)) { toast('4 chiffres'); return; } closeSheet(); onOk(i.value); }); });
}
function dayEdit(d) {
  const dd = C().days[d] || {};
  formSheet({ title: fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' }), fields: [
    { name: 'flow', label: 'Flux', type: 'chips', options: FLOW, value: dd.flow || 'none' }, { name: 'sym', label: 'Symptômes', type: 'multi', options: SYM.map(s => [s, s]), value: dd.sym || [] },
    { name: 'note', label: 'Note', type: 'textarea', value: dd.note || '' }],
    onSubmit: v => { S.update(st => st.cycle.days[d] = { ...dd, ...v }); again(); },
    onDelete: C().days[d] ? () => { S.update(st => delete st.cycle.days[d]); again(); } : null, delLabel: 'les notes du ' + fmtDate(d, { day: 'numeric', month: 'long' }) });
}

// ---------- Vues Santé ----------
function moodCard(td) {
  const mo = H().mood[td] || {}, hr = new Date().getHours();
  return `<section class="card">
    <div class="card-h"><div class="card-t"><span class="ic">${ic('heart')}</span>Comment tu te sens ?</div><span class="count">${hr >= 18 ? 'ce soir' : hr >= 12 ? 'cet après-midi' : 'ce matin'}</span></div>
    <div class="moods">${MOODS.map(([l, p], i) => `<div class="md ${mo.m === i ? 'on' : ''}" data-mood="${i}"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="${p}"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="2.4"/></svg>${l}</div>`).join('')}</div>
    <div class="lbl">Énergie</div><div class="en">${[1, 2, 3, 4, 5].map(n => `<span class="${(mo.e || 0) >= n ? 'on' : ''}" data-en="${n}">${n}</span>`).join('')}</div>
  </section>`;
}
function sleepCard(td) {
  const h = H(), s = h.sleep[td], m = sleepMin(s);
  const days = Array.from({ length: 7 }, (_, i) => S.addDays(td, i - 6));
  const vals = days.map(d => sleepMin(h.sleep[d])), known = vals.filter(Boolean);
  return `<section class="card">
    <div class="card-h"><div class="card-t"><span class="ic s">${ic('moon')}</span>Sommeil</div><span class="link" data-sleep>+ Noter</span></div>
    ${s ? `<div class="sl"><div><div class="h">${Math.floor(m / 60)}<i> h </i>${String(m % 60).padStart(2, '0')}</div><div class="stars">${[1, 2, 3, 4, 5].map(n => `<i class="${s.q >= n ? 'g' : ''}"></i>`).join('')}</div></div>
      <div class="de">Couchée à <b>${s.bed}</b> · levée à <b>${s.wake}</b><br>Qualité ${s.q}/5${known.length > 1 ? ` · moyenne de la semaine <b>${hm(Math.round(known.reduce((a, b) => a + b, 0) / known.length))}</b>` : ''}</div></div>`
      : `<div class="empty small">Note ta nuit : heure du coucher, du lever et qualité.</div>`}
    <div class="bars">${days.map((d, i) => `<div><i class="${vals[i] >= 450 ? 'g' : ''}" style="height:${Math.max(3, Math.round(vals[i] / 600 * 78))}px"></i>${fmtDate(d, { weekday: 'narrow' })}</div>`).join('')}</div>
  </section>`;
}
function waterCard(td) {
  const h = H(), n = h.water[td] || 0, g = h.waterGoal || 8;
  return `<section class="card">
    <div class="card-h"><div class="card-t"><span class="ic s">${ic('drop')}</span>Eau</div><span class="count">verre de 25 cl</span></div>
    <div class="glass">${Array.from({ length: g }, (_, i) => `<span class="${i < n ? 'f' : ''}" data-glass="${i + 1}"></span>`).join('')}</div>
    <div class="wrow"><span><b>${n}</b> / ${g} verres · ${String(n * .25).replace('.', ',')} L</span><button class="btn ghost" data-wadd style="padding:9px 14px">+ 1 verre</button></div>
  </section>`;
}
function mealsCard(td) {
  const ms = H().meals[td] || [];
  return `<section class="card">
    <div class="card-h"><div class="card-t"><span class="ic">${ic('sun')}</span>Repas</div><span class="count">${ms.length}/4</span></div>
    ${MEALS.map(([k, l]) => { const m = ms.find(x => x.slot === k); return m ? `<div class="meal" data-meal="${k}"><span class="t">${m.time || ''}</span><div class="tx"><div class="tt">${l}</div><div class="mt">${esc(m.what)}</div></div><span class="tag2 ${m.tag === 'eq' ? 'g' : ''}">${(MTAG.find(t => t[0] === m.tag) || MTAG[0])[1]}</span></div>`
      : `<div class="meal empty" data-meal="${k}"><span class="t">—</span><div class="tx"><div class="tt">${l}</div></div><span class="add">+ Ajouter</span></div>`; }).join('')}
  </section>`;
}
function weekCard(td) {
  const h = H(), days = Array.from({ length: 14 }, (_, i) => S.addDays(td, i - 13));
  const pts = days.filter(d => h.mood[d]?.m != null).map(d => [fmtDate(d, { day: 'numeric' }), h.mood[d].m + 1]);
  const pe = days.filter(d => h.mood[d]?.e).map(d => [fmtDate(d, { day: 'numeric' }), h.mood[d].e]);
  const good = [], bad = [];
  Object.keys(h.mood).forEach(d => { const e = h.mood[d].e, s = sleepMin(h.sleep[d]); if (!e || !s) return; (s >= 450 ? good : bad).push(e); });
  const avg = a => String(Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10).replace('.', ',');
  return `<section class="card full">
    <div class="card-h"><div class="card-t"><span class="ic">${ic('chart')}</span>Ma semaine</div><span class="count">14 derniers jours</span></div>
    <div class="lg2"><span><i style="background:#c9a96b"></i>Humeur (1 à 5)</span></div>
    ${lineChart(pts, { fmt: v => MOODS[v - 1]?.[0] || v })}
    ${pe.length >= 2 ? `<div class="lg2" style="margin-top:8px"><span><i style="background:#b9bcc2"></i>Énergie (1 à 5)</span></div>${lineChart(pe, { fmt: v => v + '/5' })}` : ''}
    <div class="ins">${good.length >= 2 && bad.length >= 2 ? `Les jours où tu dors <b>plus de 7 h 30</b>, ton énergie est en moyenne de <b>${avg(good)}/5</b>, contre ${avg(bad)}/5 les autres jours.` : 'Note ton humeur, ton énergie et ton sommeil quelques jours : je te montrerai ce qui t\'aide à te sentir bien.'}</div>
  </section>`;
}
function cycleRow() {
  const c = S.get().cycle; if (!c || !c.periods?.length) return `<section class="card" data-tab="cycle"><div class="cyc"><div class="d"><div>${ic('drop')}</div></div><div class="tx"><div class="tt">Mon cycle</div><div class="mt">Commence le suivi de tes règles</div></div><span style="color:var(--dim);font-size:20px">›</span></div></section>`;
  const k = cycleCalc();
  return `<section class="card" data-tab="cycle"><div class="cyc"><div class="d"><div><b>${c.lock ? '•' : k.day}</b>jour</div></div><div class="tx"><div class="tt">Mon cycle</div><div class="mt">${c.lock ? 'Espace verrouillé' : `${k.inPeriod ? 'Règles en cours' : 'Phase ' + k.phase.toLowerCase()} · prochaines règles dans ${k.inNext} jours`}</div></div><span style="color:var(--dim);font-size:20px">›</span></div></section>`;
}

export default {
  id: 'sante',
  cycleMini,
  quick: [['Verre d\'eau', 'drop', () => { H(); S.update(st => st.health.water[S.today()] = (st.health.water[S.today()] || 0) + 1); toast('+1 verre 💧'); window.__app.render(); }], ['Sommeil', 'moon', () => editSleep()], ['Repas', 'sun', () => editMeal('dej')]],
  search(q) { const r = []; Object.entries(H().meals).forEach(([d, ms]) => ms.forEach(m => { if ((m.what || '').toLowerCase().includes(q)) r.push({ title: m.what, meta: 'repas · ' + fmtDate(d) }); })); return r.slice(0, 6); },
  render(el, ctx = {}) {
    again = () => this.render(el, {});
    H(); C();
    if (ctx.sub && ['today', 'sommeil', 'eau', 'repas', 'humeur', 'cycle'].includes(ctx.sub)) tab = ctx.sub;
    if (tab === 'cycle') computeMakeUp();
    const td = S.today();
    const tabs = [['today', "Aujourd'hui"], ['sommeil', 'Sommeil'], ['eau', 'Eau'], ['repas', 'Repas'], ['humeur', 'Humeur'], ['cycle', 'Cycle']];
    let body = '';
    if (tab === 'today') body = moodCard(td) + sleepCard(td) + waterCard(td) + mealsCard(td) + cycleRow() + weekCard(td);
    else if (tab === 'sommeil') body = sleepCard(td) + `<section class="card"><div class="card-h"><div class="card-t"><span class="ic s">${ic('cal')}</span>Mes nuits</div></div>${Array.from({ length: 14 }, (_, i) => S.addDays(td, -i)).filter(d => H().sleep[d]).map(d => { const s = H().sleep[d]; return `<div class="meal" data-sleepd="${d}"><span class="t">${fmtDate(d, { day: 'numeric', month: 'short' })}</span><div class="tx"><div class="tt">${hm(sleepMin(s))}</div><div class="mt">${s.bed} → ${s.wake}</div></div><span class="tag2 ${s.q >= 4 ? 'g' : ''}">${s.q}/5</span></div>`; }).join('') || '<div class="empty small">Aucune nuit notée.</div>'}</section>`;
    else if (tab === 'eau') { const h = H(); const days = Array.from({ length: 7 }, (_, i) => S.addDays(td, i - 6)); body = waterCard(td) + `<section class="card"><div class="card-h"><div class="card-t"><span class="ic s">${ic('chart')}</span>7 derniers jours</div><span class="link" data-wgoal>Objectif : ${h.waterGoal} verres</span></div><div class="bars" style="--x:0">${days.map(d => `<div><i class="${(h.water[d] || 0) >= h.waterGoal ? 'g' : ''}" style="height:${Math.max(3, Math.round((h.water[d] || 0) / 10 * 78))}px"></i>${fmtDate(d, { weekday: 'narrow' })}</div>`).join('')}</div></section>`; }
    else if (tab === 'repas') body = mealsCard(td) + `<section class="card"><div class="card-h"><div class="card-t"><span class="ic s">${ic('cal')}</span>Hier</div></div>${(H().meals[S.addDays(td, -1)] || []).map(m => `<div class="meal" data-mealy="${m.slot}"><span class="t">${m.time || ''}</span><div class="tx"><div class="tt">${MEALS.find(x => x[0] === m.slot)[1]}</div><div class="mt">${esc(m.what)}</div></div></div>`).join('') || '<div class="empty small">Rien de noté hier.</div>'}</section>`;
    else if (tab === 'humeur') body = moodCard(td) + weekCard(td);
    else body = cycleView();
    el.innerHTML = `
      <header class="top"><div><div class="date">Santé / Bien-être</div><h1 class="hello">${tab === 'cycle' ? 'Mon cycle' : 'Mon bien-être'}</h1></div>
        ${tab === 'cycle' ? `<button class="icon-btn" data-lockbtn aria-label="Verrouiller">${ic('lock')}</button>` : `<button class="icon-btn" data-search aria-label="Rechercher">${ic('search')}</button>`}</header>
      <div class="seg full">${tabs.map(([k, l]) => `<span class="${tab === k ? 'on' : ''}" data-tab="${k}">${l}</span>`).join('')}</div>
      ${body}`;
    const $ = (s, f) => el.querySelectorAll(s).forEach(b => b.addEventListener('click', f));
    $('[data-tab]', e => { tab = e.currentTarget.dataset.tab; again(); window.scrollTo(0, 0); });
    $('[data-mood]', e => { const m = +e.currentTarget.dataset.mood; S.update(st => { const o = st.health.mood[td] = st.health.mood[td] || {}; o.m = m; }); again(); });
    $('[data-en]', e => { const n = +e.currentTarget.dataset.en; S.update(st => { const o = st.health.mood[td] = st.health.mood[td] || {}; o.e = n; }); again(); });
    $('[data-sleep]', () => editSleep());
    $('[data-sleepd]', e => editSleep(e.currentTarget.dataset.sleepd));
    $('[data-wadd]', () => { S.update(st => st.health.water[td] = (st.health.water[td] || 0) + 1); if (H().water[td] === H().waterGoal) toast('Objectif d\'eau atteint 💧'); again(); });
    $('[data-glass]', e => { const n = +e.currentTarget.dataset.glass; S.update(st => st.health.water[td] = (st.health.water[td] || 0) === n ? n - 1 : n); again(); });
    $('[data-wgoal]', () => formSheet({ title: 'Objectif d\'eau', fields: [{ name: 'g', label: 'Verres de 25 cl par jour', type: 'number', value: H().waterGoal }], onSubmit: d => { S.update(st => st.health.waterGoal = Math.min(16, Math.max(1, +d.g || 8))); again(); } }));
    $('[data-meal]', e => editMeal(e.currentTarget.dataset.meal));
    $('[data-mealy]', e => editMeal(e.currentTarget.dataset.mealy, S.addDays(td, -1)));
    $('[data-pall]', allPeriods);
    // Cycle
    $('[data-unlock]', () => pinSheet('Mon code', p => { if (p === C().pin) { unlocked = true; again(); } else toast('Code incorrect'); }));
    $('[data-lockbtn]', () => { if (C().lock) { unlocked = false; again(); toast('Espace verrouillé'); } else toast('Active le verrouillage en bas de la page'); });
    $('[data-pstart]', () => { S.update(st => st.cycle.periods.push({ start: td, end: null })); toast('Noté. Prends soin de toi 🌙'); again(); });
    $('[data-pend]', () => { S.update(st => st.cycle.periods.at(-1).end = td); again(); });
    $('[data-ppast]', () => formSheet({ title: 'Règles passées', fields: [{ name: 'start', label: 'Premier jour', type: 'date', value: S.addDays(td, -28), half: true }, { name: 'end', label: 'Dernier jour', type: 'date', value: '', half: true }],
      onSubmit: d => { if (!d.start) return false; S.update(st => { st.cycle.periods.push({ start: d.start, end: d.end || S.addDays(d.start, 4) }); st.cycle.periods.sort((a, b) => a.start.localeCompare(b.start)); }); again(); } }));
    $('[data-cm]', e => { const d = new Date((calMonth || td.slice(0, 7)) + '-15T12:00:00'); d.setMonth(d.getMonth() + +e.currentTarget.dataset.cm); calMonth = S.iso(d).slice(0, 7); again(); });
    $('[data-cday]', e => dayEdit(e.currentTarget.dataset.cday));
    $('[data-flow]', e => { const v = e.currentTarget.dataset.flow; S.update(st => { const d = st.cycle.days[td] = st.cycle.days[td] || {}; d.flow = v; }); again(); });
    const tog = (attr, key) => $(`[data-${attr}]`, e => { const v = e.currentTarget.dataset[attr]; S.update(st => { const d = st.cycle.days[td] = st.cycle.days[td] || {}; const a = d[key] = d[key] || []; a.includes(v) ? a.splice(a.indexOf(v), 1) : a.push(v); }); again(); });
    tog('sym', 'sym'); tog('cmood', 'mood');
    $('[data-cnote]', () => formSheet({ title: 'Note du jour', fields: [{ name: 'note', type: 'textarea', value: C().days[td]?.note || '' }], onSubmit: d => { S.update(st => { const x = st.cycle.days[td] = st.cycle.days[td] || {}; x.note = d.note; }); again(); } }));
    $('[data-ctg]', e => {
      const k = e.currentTarget.dataset.ctg;
      if (k === 'hide') { S.update(st => st.settings.hideCycleOnToday = !st.settings.hideCycleOnToday); again(); return; }
      if (k === 'lock' && !C().lock) { pinSheet('Choisis un code', p => { S.update(st => { st.cycle.lock = true; st.cycle.pin = p; }); unlocked = true; toast('Espace verrouillé par code'); again(); }); return; }
      S.update(st => { st.cycle[k] = !st.cycle[k]; if (k === 'lock') st.cycle.pin = ''; }); if (k === 'makeUpAuto') computeMakeUp(); again();
    });
  },
};
