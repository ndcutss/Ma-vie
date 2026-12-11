import * as S from '../store.js';
import { ic, esc, formSheet, openSheet, closeSheet, toast, fmtDate, chk, bar } from '../ui.js';

export const COMPS = [
  [1, 'Veille commerciale'], [2, "Plan d'action"], [3, "Prospection d'un secteur"], [4, 'Analyse et action corrective'],
  [5, "Image de l'entreprise"], [6, 'Proposition technique et commerciale'], [7, 'Négociation'], [8, 'Bilan et compte-rendu'],
  [9, 'Gestion de la relation client'],
];
const compName = n => `C${n} · ${COMPS[n - 1][1]}`;
const STATUS = [['todo', 'À envoyer', 'wt'], ['sent', 'Envoyée', ''], ['relance', 'À relancer', 'rel'], ['interview', 'Entretien', 'int'], ['accepted', 'Acceptée', 'int'], ['refused', 'Refusée', '']];
const stLabel = k => (STATUS.find(s => s[0] === k) || STATUS[1])[1];
const LEVELS = [['0', 'À revoir'], ['1', 'Ça va'], ['2', 'Maîtrisé']];
const LVW = [20, 60, 100];

const SC = () => S.ensure('school', () => ({
  apps: [], weekGoal: 5, docs: [], notions: [], work: [], grades: [], tests: { ok: 0, n: 0 },
  comps: COMPS.map(([n]) => ({ n, mastery: 0 })),
}));

let tab = 'rech', filter = null, curComp = 1, again = () => {};

// ---------- Maîtrise des compétences ----------
function mastery(n) {
  const ns = SC().notions.filter(x => +x.comp === n);
  if (!ns.length) return 0;
  return Math.round(ns.reduce((a, x) => { const lv = LVW[+x.level || 0]; const q = x.qn ? (x.qok / x.qn) * 100 : null; return a + (q == null ? lv : lv * .5 + q * .5); }, 0) / ns.length);
}
function syncComps() { S.update(s => { s.school.comps = COMPS.map(([n]) => ({ n, mastery: mastery(n) })); }); }

// ---------- Notions ----------
export function addNotion(comp) { editNotion(null, comp); }
function editNotion(id, comp) {
  const sc = SC();
  const n = id ? sc.notions.find(x => x.id === id) : { comp: comp || curComp, title: '', summary: '', example: '', date: S.today(), source: '', level: '1', review: 'yes' };
  formSheet({
    title: id ? 'Modifier la notion' : 'Nouvelle notion',
    submit: 'Enregistrer la notion',
    fields: [
      { name: 'comp', label: 'Compétence', type: 'chips', options: COMPS.map(([k]) => [k, 'C' + k]), value: n.comp },
      { name: 'title', label: 'Titre', value: n.title, placeholder: 'Ex. : Traiter une objection prix' },
      { name: 'summary', label: "Ce que j'ai appris (résumé)", type: 'textarea', value: n.summary },
      { name: 'example', label: 'Exemple', type: 'textarea', value: n.example, placeholder: 'Un exemple concret (optionnel)' },
      { name: 'date', label: 'Date', type: 'date', value: n.date, half: true },
      { name: 'source', label: 'Source', value: n.source, placeholder: 'Cours, livre…', half: true },
      { name: 'level', label: 'Je me sens…', type: 'chips', options: LEVELS, value: String(n.level) },
      { name: 'review', label: 'Ajouter à la révision du jour', type: 'chips', options: [['yes', 'Oui'], ['no', 'Non']], value: n.review === false ? 'no' : (n.review === 'no' ? 'no' : 'yes') },
    ],
    onSubmit: d => {
      if (!d.title.trim()) { toast('Donne un titre à la notion'); return false; }
      const v = { ...d, comp: +d.comp || 1, title: d.title.trim(), level: +d.level || 0, review: d.review !== 'no' };
      S.update(s => { if (id) Object.assign(s.school.notions.find(x => x.id === id), v); else s.school.notions.push({ id: S.uid(), qok: 0, qn: 0, seen: null, ...v }); });
      curComp = v.comp; tab = 'cours'; syncComps(); toast(id ? 'Notion modifiée' : 'Notion ajoutée'); again();
    },
    onDelete: id ? () => { S.update(s => s.school.notions = s.school.notions.filter(x => x.id !== id)); syncComps(); again(); } : null,
  });
}

// Révision du jour : les notions marquées « à réviser », les moins maîtrisées et les moins vues d'abord
function reviewList() {
  return SC().notions.filter(n => n.review !== false)
    .sort((a, b) => (a.seen === S.today()) - (b.seen === S.today()) || (a.level - b.level) || (a.seen || '').localeCompare(b.seen || ''));
}
export function reviewToday() {
  const l = reviewList().filter(n => n.seen !== S.today()); if (!l.length) return null;
  const n = l[0];
  return { count: Math.min(3, l.length), item: { sub: compName(n.comp), title: n.title, meta: `Ajoutée le ${fmtDate(n.date, { day: 'numeric', month: 'short' })} · ${LEVELS[n.level || 0][1].toLowerCase()}` } };
}

// ---------- Teste-moi : questions créées uniquement à partir des notions ----------
function quiz(pool, label) {
  const all = SC().notions;
  if (!pool.length) { toast('Ajoute d\'abord des notions'); return; }
  const qs = [...pool].sort(() => Math.random() - .5).slice(0, 5);
  let i = 0, score = 0;
  const mark = (id, ok) => S.update(s => { const n = s.school.notions.find(x => x.id === id); if (!n) return; n.qn = (n.qn || 0) + 1; if (ok) n.qok = (n.qok || 0) + 1; n.seen = S.today(); s.school.tests.n++; if (ok) s.school.tests.ok++; });
  const head = () => `<div class="fh"><span data-close>Fermer</span><b>Question ${i + 1} sur ${qs.length}</b><span>${score} pt</span></div><div class="muted small" style="margin:-4px 0 10px">${esc(label)}</div>`;
  const next = () => { i++; setTimeout(ask, 1100); };
  const ask = () => {
    if (i >= qs.length) {
      syncComps();
      openSheet(`<div class="fh"><span data-close>Fermer</span><b>Résultat</b><span></span></div><div class="timer"><div class="big">${score}/${qs.length}</div><p class="muted p">${score === qs.length ? 'Parfait, tu maîtrises !' : 'Les notions ratées reviendront dans ta révision.'}</p></div>`, null);
      again(); return;
    }
    const n = qs[i], others = all.filter(x => x.id !== n.id && x.summary);
    const type = others.length >= 2 && n.summary ? ['qcm', 'vf', 'court'][i % 3] : 'court';
    if (type === 'qcm') {
      const opts = [n, ...others.sort(() => Math.random() - .5).slice(0, 2)].sort(() => Math.random() - .5);
      openSheet(`${head()}<div class="qtype">QCM · ${esc(compName(n.comp))}</div><div class="qq">À quelle notion correspond ce résumé ?</div><div class="qsum">${esc(n.summary)}</div>
        <div class="qopts">${opts.map(o => `<div class="opt" data-o="${o.id}">${esc(o.title)}</div>`).join('')}</div>`, el => {
        el.querySelectorAll('[data-o]').forEach(o => o.addEventListener('click', () => {
          const ok = o.dataset.o === n.id; if (ok) score++; mark(n.id, ok);
          o.classList.add(ok ? 'good' : 'bad'); el.querySelector(`[data-o="${n.id}"]`).classList.add('good'); next();
        }, { once: true }));
      });
    } else if (type === 'vf') {
      const truth = Math.random() < .5, shown = truth ? n.summary : others[Math.floor(Math.random() * others.length)].summary;
      openSheet(`${head()}<div class="qtype">Vrai ou faux · ${esc(compName(n.comp))}</div><div class="qq">« ${esc(n.title)} » : ce résumé est-il le bon ?</div><div class="qsum">${esc(shown)}</div>
        <div class="qopts"><div class="opt" data-v="1">Vrai</div><div class="opt" data-v="0">Faux</div></div>`, el => {
        el.querySelectorAll('[data-v]').forEach(o => o.addEventListener('click', () => {
          const ok = (o.dataset.v === '1') === (truth || shown === n.summary); if (ok) score++; mark(n.id, ok);
          o.classList.add(ok ? 'good' : 'bad'); if (!ok) el.querySelector(`[data-v="${o.dataset.v === '1' ? 0 : 1}"]`).classList.add('good'); next();
        }, { once: true }));
      });
    } else {
      openSheet(`${head()}<div class="qtype">Réponse courte · ${esc(compName(n.comp))}</div><div class="qq">Explique « ${esc(n.title)} » avec tes mots, puis vérifie.</div>
        <textarea class="inp" placeholder="Ta réponse (optionnel)"></textarea>
        <button class="btn ghost wide" data-show style="margin-top:10px">Voir la réponse</button><div id="ans"></div>`, el => {
        el.querySelector('[data-show]').addEventListener('click', e => {
          e.target.remove();
          el.querySelector('#ans').innerHTML = `<div class="qsum">${esc(n.summary || '(pas de résumé)')}${n.example ? `<br><br><b>Exemple :</b> ${esc(n.example)}` : ''}</div><div class="qopts"><div class="opt" data-k="1">Je savais ✓</div><div class="opt" data-k="0">À revoir</div></div>`;
          el.querySelectorAll('[data-k]').forEach(o => o.addEventListener('click', () => { const ok = o.dataset.k === '1'; if (ok) score++; mark(n.id, ok); o.classList.add(ok ? 'good' : 'bad'); next(); }, { once: true }));
        });
      });
    }
  };
  ask();
}

// ---------- Candidatures ----------
function editApp(id) {
  const a = id ? SC().apps.find(x => x.id === id) : { company: '', role: '', city: '', status: 'todo', date: '', next: '', nextTime: '', via: '', note: '' };
  formSheet({
    title: id ? a.company : 'Nouvelle candidature',
    fields: [
      { name: 'company', label: 'Entreprise', value: a.company, placeholder: 'Nom de l\'entreprise' },
      { name: 'role', label: 'Poste', value: a.role, placeholder: 'Ex. : Technico-commercial', half: true },
      { name: 'city', label: 'Ville', value: a.city, half: true },
      { name: 'status', label: 'Statut', type: 'chips', options: STATUS.map(s => [s[0], s[1]]), value: a.status },
      { name: 'date', label: 'Envoyée le', type: 'date', value: a.date, half: true },
      { name: 'via', label: 'Via', value: a.via, placeholder: 'LinkedIn, Indeed…', half: true },
      { name: 'next', label: 'Prochaine étape (relance, entretien, limite)', type: 'date', value: a.next, half: true },
      { name: 'nextTime', label: 'Heure', type: 'time', value: a.nextTime, half: true },
      { name: 'note', label: 'Notes', type: 'textarea', value: a.note },
    ],
    onSubmit: d => {
      if (!d.company.trim()) { toast("Indique le nom de l'entreprise"); return false; }
      if (d.status !== 'todo' && !d.date) d.date = S.today();
      if (d.status === 'sent' && !d.next) d.next = S.addDays(d.date, 7); // relance automatique 7 jours après
      S.update(s => {
        if (id) { const x = s.school.apps.find(k => k.id === id); Object.assign(x, d); if (d.status === 'interview' && !x.prep) x.prep = defPrep(); }
        else s.school.apps.push({ id: S.uid(), ...d, prep: d.status === 'interview' ? defPrep() : null });
      });
      if (d.status === 'accepted') toast('Félicitations 🎉'); again();
    },
    onDelete: id ? () => { S.update(s => s.school.apps = s.school.apps.filter(x => x.id !== id)); again(); } : null,
  });
}
const defPrep = () => [{ t: "Étudier l'entreprise et ses produits (C1 veille)", d: false }, { t: 'Préparer mon pitch de 2 minutes', d: false }, { t: 'Lister 3 questions à poser', d: false }];
function editDoc(id) {
  const d0 = id ? SC().docs.find(x => x.id === id) : { title: '', meta: '' };
  formSheet({ title: id ? 'Document' : 'Nouveau document', fields: [{ name: 'title', label: 'Nom', value: d0.title, placeholder: 'CV, lettre, pitch…' }, { name: 'meta', label: 'Détail', value: d0.meta, placeholder: 'Version, date, lien…' }],
    onSubmit: d => { if (!d.title.trim()) return false; S.update(s => { if (id) Object.assign(s.school.docs.find(x => x.id === id), d); else s.school.docs.push({ id: S.uid(), ...d }); }); again(); },
    onDelete: id ? () => { S.update(s => s.school.docs = s.school.docs.filter(x => x.id !== id)); again(); } : null });
}
function editWork(id) {
  const w = id ? SC().work.find(x => x.id === id) : { title: '', comp: curComp, kind: 'devoir', date: S.addDays(S.today(), 7) };
  formSheet({ title: id ? 'Modifier' : 'Devoir ou examen', fields: [
    { name: 'title', label: 'Intitulé', value: w.title }, { name: 'kind', label: 'Type', type: 'chips', options: [['devoir', 'Devoir'], ['examen', 'Examen']], value: w.kind },
    { name: 'comp', label: 'Compétence', type: 'chips', options: COMPS.map(([k]) => [k, 'C' + k]), value: w.comp }, { name: 'date', label: 'Pour le', type: 'date', value: w.date }],
    onSubmit: d => { if (!d.title.trim()) return false; S.update(s => { if (id) Object.assign(s.school.work.find(x => x.id === id), d); else s.school.work.push({ id: S.uid(), done: false, ...d }); }); again(); },
    onDelete: id ? () => { S.update(s => s.school.work = s.school.work.filter(x => x.id !== id)); again(); } : null });
}
function editGrade(id) {
  const g = id ? SC().grades.find(x => x.id === id) : { title: '', comp: curComp, date: S.today(), value: '', max: 20 };
  formSheet({ title: id ? 'Modifier la note' : 'Nouvelle note', fields: [
    { name: 'title', label: 'Évaluation', value: g.title }, { name: 'comp', label: 'Compétence', type: 'chips', options: COMPS.map(([k]) => [k, 'C' + k]), value: g.comp },
    { name: 'value', label: 'Note', type: 'number', value: g.value, half: true }, { name: 'max', label: 'Sur', type: 'number', value: g.max, half: true }, { name: 'date', label: 'Date', type: 'date', value: g.date }],
    onSubmit: d => { if (!d.title.trim() || d.value === '') return false; d.value = +String(d.value).replace(',', '.'); d.max = +d.max || 20; S.update(s => { if (id) Object.assign(s.school.grades.find(x => x.id === id), d); else s.school.grades.push({ id: S.uid(), ...d }); }); again(); },
    onDelete: id ? () => { S.update(s => s.school.grades = s.school.grades.filter(x => x.id !== id)); again(); } : null });
}

const initials = s => (s || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const fr = n => String(Math.round(n * 10) / 10).replace('.', ',');

function rechPane() {
  const sc = SC(), apps = sc.apps, td = S.today();
  const sent = apps.filter(a => a.status !== 'todo').length, resp = apps.filter(a => ['interview', 'accepted', 'refused'].includes(a.status)).length;
  const inter = apps.filter(a => ['interview', 'accepted'].includes(a.status)).length;
  const mon = S.addDays(td, -((new Date().getDay() + 6) % 7)), week = apps.filter(a => a.date && a.date >= mon && a.status !== 'todo').length;
  const cnt = k => apps.filter(a => a.status === k || (k === 'relance' && a.status === 'sent' && a.next && a.next <= td)).length;
  const list = apps.filter(a => !filter || a.status === filter || (filter === 'relance' && a.status === 'sent' && a.next && a.next <= td))
    .sort((a, b) => STATUS.findIndex(s => s[0] === a.status) - STATUS.findIndex(s => s[0] === b.status) || (a.next || '9').localeCompare(b.next || '9'));
  const meta = a => {
    const p = [a.role, a.city].filter(Boolean);
    if (a.status === 'interview' && a.next) p.push(`entretien ${fmtDate(a.next)}${a.nextTime ? ' ' + a.nextTime : ''}`);
    else if (a.status === 'todo') p.push(a.next ? `à envoyer avant le ${fmtDate(a.next, { day: 'numeric', month: 'short' })}` : 'à envoyer');
    else { if (a.date) p.push(`envoyée le ${fmtDate(a.date, { day: 'numeric', month: 'short' })}`); if (['sent', 'relance'].includes(a.status) && a.next) p.push(a.next <= td ? 'relance prévue aujourd\'hui' : `relance le ${fmtDate(a.next, { day: 'numeric', month: 'short' })}`); if (a.via) p.push('via ' + a.via); }
    return p.join(' · ');
  };
  const stt = a => { const late = a.status === 'sent' && a.next && a.next <= td; const s = STATUS.find(x => x[0] === (late ? 'relance' : a.status)); return `<span class="stt ${s[2]}">${s[1]}</span>`; };
  const nextInt = apps.filter(a => a.status === 'interview' && a.prep && (!a.next || a.next >= td)).sort((a, b) => (a.next || '').localeCompare(b.next || ''))[0];
  return `
    <section class="card">
      <div class="kpi">
        <div><div class="n">${sent}</div><div class="l">Candidatures envoyées</div></div>
        <div><div class="n">${resp}</div><div class="l">Réponses</div></div>
        <div><div class="n" style="color:var(--gold)">${inter}</div><div class="l">Entretiens</div></div>
        <div><div class="n">${sent ? Math.round(resp / sent * 100) : 0}<i>%</i></div><div class="l">Taux de réponse</div></div>
      </div>
      <div class="goal"><div class="pl"><span data-wgoal>Objectif de la semaine : ${sc.weekGoal} candidatures ✎</span><span>${week}/${sc.weekGoal}</span></div>${bar(week / sc.weekGoal)}</div>
    </section>
    <div class="pipe">${STATUS.map(([k, l]) => `<div class="pp ${filter === k ? 'on' : ''}" data-f="${k}"><b>${cnt(k)}</b><span>${l === 'Envoyée' ? 'Envoyées' : l === 'Acceptée' ? 'Acceptées' : l === 'Refusée' ? 'Refusées' : l === 'Entretien' ? 'Entretiens' : l}</span></div>`).join('')}</div>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic">${ic('brief')}</span>Mes candidatures${filter ? ` · ${stLabel(filter)}` : ''}</div><span class="link" data-addapp>+ Entreprise</span></div>
      ${list.map(a => `<div class="co" data-app="${a.id}"><div class="lo">${esc(initials(a.company))}</div><div class="tx"><div class="tt">${esc(a.company)}</div><div class="mt">${esc(meta(a))}</div></div>${stt(a)}</div>`).join('')
        || `<div class="empty small">${filter ? 'Aucune candidature ici.' : 'Ajoute les entreprises où tu postules : tu verras quand relancer.'}</div>`}
    </section>
    ${nextInt ? `<section class="card">
      <div class="card-h"><div class="card-t"><span class="ic s">${ic('user')}</span>Préparer l'entretien · ${esc(nextInt.company)}</div><span class="count">${nextInt.next ? fmtDate(nextInt.next, { weekday: 'short' }) + (nextInt.nextTime ? ' ' + nextInt.nextTime : '') : ''}</span></div>
      ${nextInt.prep.map((p, i) => `<div class="it" data-prep="${nextInt.id}:${i}">${chk(p.d)}<div class="tx"><div class="tt" style="${p.d ? 'opacity:.5;text-decoration:line-through' : ''}">${esc(p.t)}</div></div><span class="xbtn" data-prepedit="${nextInt.id}:${i}">${ic('edit')}</span></div>`).join('')}
      <div class="more-l" data-prepadd="${nextInt.id}">+ Ajouter un point</div>
    </section>` : ''}
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic s">${ic('doc')}</span>Mes documents</div><span class="link" data-adddoc>+ Ajouter</span></div>
      ${sc.docs.length ? `<div class="docs">${sc.docs.map(d => `<div class="doc" data-doc="${d.id}"><div class="tt">${esc(d.title)}</div><div class="mt">${esc(d.meta)}</div></div>`).join('')}</div>` : '<div class="empty small">CV, lettre type, pitch, sites d\'offres…</div>'}
    </section>`;
}

function coursPane() {
  const sc = SC(), ns = sc.notions, td = S.today();
  const ms = COMPS.map(([n]) => mastery(n)), mastered = ms.filter(m => m >= 75).length;
  const gr = sc.grades, avg = gr.length ? gr.reduce((a, g) => a + g.value / g.max * 20, 0) / gr.length : null;
  const row = ([n, l]) => { const c = ns.filter(x => +x.comp === n).length, m = ms[n - 1]; return `<div class="cp ${curComp === n ? 'on' : ''}" data-comp="${n}"><div class="num">C${n}</div><div class="tx"><div class="tt">${esc(l)}</div><div class="mt">${c} notion${c > 1 ? 's' : ''} · ${m >= 75 ? 'maîtrisée' : c ? 'en cours' : 'à commencer'}</div><div class="mini"><i style="width:${m}%"></i></div></div><div class="pc">${m}%</div></div>`; };
  const cn = ns.filter(x => +x.comp === curComp).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const rev = reviewList();
  const work = [...sc.work].sort((a, b) => a.done - b.done || (a.date || '').localeCompare(b.date || ''));
  const due = d => { const k = S.daysBetween(td, d); return k < 0 ? ['En retard', 'u'] : k === 0 ? ["Aujourd'hui", 'u'] : k === 1 ? ['Demain', 'u'] : [`${k} jours`, '']; };
  return `
    <section class="card">
      <div class="kpi">
        <div><div class="n">${mastered}<i>/9</i></div><div class="l">Compétences maîtrisées</div></div>
        <div><div class="n">${ns.length}</div><div class="l">Notions apprises</div></div>
        <div><div class="n">${sc.tests.n ? Math.round(sc.tests.ok / sc.tests.n * 100) : 0}<i>%</i></div><div class="l">Score moyen aux tests</div></div>
        <div><div class="n">${avg == null ? '–' : fr(avg)}</div><div class="l">Moyenne</div></div>
      </div>
      <div class="goal"><div class="pl"><span>Progression du titre NTC</span><span>${Math.round(ms.reduce((a, b) => a + b, 0) / 9)} %</span></div>${bar(ms.reduce((a, b) => a + b, 0) / 900)}</div>
    </section>
    <section class="card">
      <div class="bloc">Bloc 1 · Prospection</div>${COMPS.slice(0, 5).map(row).join('')}
      <div class="bloc">Bloc 2 · Négociation et relation client</div>${COMPS.slice(5).map(row).join('')}
    </section>
    <section class="card" id="compcard">
      <div class="card-h"><div class="card-t"><span class="ic">${ic('book')}</span>${esc(compName(curComp))}</div><span class="link" data-addnot>+ Notion</span></div>
      ${cn.map(n => `<div class="no" data-not="${n.id}"><div class="hd"><div class="tt">${esc(n.title)}</div><div class="dt">${fmtDate(n.date, { day: 'numeric', month: 'short' })}</div></div>
        ${n.summary ? `<div class="rs">${esc(n.summary)}</div>` : ''}${n.example ? `<div class="exm"><b>Exemple</b>${esc(n.example)}</div>` : ''}
        <div class="nmeta"><span class="tag">${LEVELS[n.level || 0][1]}</span>${n.source ? `<span>${esc(n.source)}</span>` : ''}${n.qn ? `<span>tests ${n.qok}/${n.qn}</span>` : ''}</div></div>`).join('')
        || `<div class="empty small">Aucune notion pour cette compétence. Ajoute ce que tu as appris en cours.</div>`}
      ${cn.length ? `<button class="btn gold wide" data-qcomp style="margin-top:14px">Teste-moi sur la C${curComp}</button>` : ''}
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic s">${ic('target')}</span>Teste-moi</div><span class="count">${rev.length} à réviser</span></div>
      <p class="muted p">Questions créées uniquement à partir de tes notions : QCM, vrai/faux, réponse courte.</p>
      <div class="row2"><button class="btn gold" data-qrev ${rev.length ? '' : 'disabled'}>Révision du jour</button><button class="btn ghost" data-qall ${ns.length ? '' : 'disabled'}>Toutes les notions</button></div>
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic s">${ic('cal')}</span>Devoirs et examens</div><span class="link" data-addwork>+ Ajouter</span></div>
      ${work.map(w => { const [l, c] = due(w.date); return `<div class="it" data-work="${w.id}">${chk(w.done)}<div class="tx"><div class="tt" style="${w.done ? 'opacity:.5;text-decoration:line-through' : ''}">${esc(w.title)}</div><div class="mt">C${w.comp} · ${w.kind === 'examen' ? 'Examen · ' : ''}${fmtDate(w.date)}</div></div>${w.done ? '' : `<span class="due ${c}">${l}</span>`}</div>`; }).join('') || '<div class="empty small">Aucun devoir prévu.</div>'}
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic s">${ic('star')}</span>Notes</div><span class="link" data-addgrade>+ Note</span></div>
      ${[...gr].sort((a, b) => (b.date || '').localeCompare(a.date || '')).map(g => `<div class="it" data-grade="${g.id}"><div class="tx"><div class="tt">${esc(g.title)}</div><div class="mt">C${g.comp} · ${fmtDate(g.date, { day: 'numeric', month: 'short' })}</div></div><div class="gr">${fr(g.value)}<i>/${g.max}</i></div></div>`).join('') || '<div class="empty small">Aucune note pour l\'instant.</div>'}
    </section>`;
}

export default {
  id: 'ecole',
  addNotion, reviewToday,
  quick: [['Notion', 'book', () => addNotion()], ['Candidature', 'brief', () => editApp(null)], ['Devoir', 'cal', () => editWork(null)], ['Note de cours', 'star', () => editGrade(null)]],
  search(q) {
    const sc = SC(), r = [];
    sc.notions.forEach(n => { if ((n.title + ' ' + n.summary + ' ' + n.example).toLowerCase().includes(q)) r.push({ title: n.title, meta: 'notion C' + n.comp, sub: 'cours' }); });
    sc.apps.forEach(a => { if ((a.company + ' ' + a.role).toLowerCase().includes(q)) r.push({ title: a.company, meta: 'candidature · ' + stLabel(a.status) }); });
    COMPS.forEach(([n, l]) => { if (l.toLowerCase().includes(q)) r.push({ title: compName(n), meta: 'compétence', sub: 'cours' }); });
    return r.slice(0, 10);
  },
  render(el, ctx = {}) {
    again = () => this.render(el, {});
    SC();
    if (ctx.sub === 'cours') tab = 'cours';
    if (ctx.sub === 'revision') { tab = 'cours'; setTimeout(() => quiz(reviewList().slice(0, 5), 'Révision du jour'), 50); history.replaceState(null, '', '#ecole'); }
    el.innerHTML = `
      <header class="top"><div><div class="date">École / Alternance</div><h1 class="hello">Mes études</h1></div>
        <button class="icon-btn" data-search aria-label="Rechercher">${ic('search')}</button></header>
      <div class="seg2"><span data-tab="rech" class="${tab === 'rech' ? 'on' : ''}">Recherche d'alternance</span><span data-tab="cours" class="${tab === 'cours' ? 'on' : ''}">Cours NTC</span></div>
      <div class="pane on full">${tab === 'rech' ? rechPane() : coursPane()}</div>`;
    const $ = (s, f) => el.querySelectorAll(s).forEach(b => b.addEventListener('click', f));
    $('[data-tab]', e => { tab = e.currentTarget.dataset.tab; again(); });
    $('[data-f]', e => { const f = e.currentTarget.dataset.f; filter = filter === f ? null : f; again(); });
    $('[data-addapp]', () => editApp(null));
    $('[data-app]', e => editApp(e.currentTarget.dataset.app));
    $('[data-adddoc]', () => editDoc(null));
    $('[data-doc]', e => editDoc(e.currentTarget.dataset.doc));
    $('[data-wgoal]', () => formSheet({ title: 'Objectif de la semaine', fields: [{ name: 'g', label: 'Candidatures par semaine', type: 'number', value: SC().weekGoal }], onSubmit: d => { S.update(s => s.school.weekGoal = Math.max(1, +d.g || 5)); again(); } }));
    $('[data-prepedit]', e => { e.stopPropagation(); const [id, i] = e.currentTarget.dataset.prepedit.split(':'); const p = SC().apps.find(x => x.id === id).prep[i];
      formSheet({ title: 'Modifier', fields: [{ name: 't', label: 'À préparer', value: p.t }], onSubmit: d => { if (!d.t.trim()) return false; S.update(s => s.school.apps.find(x => x.id === id).prep[i].t = d.t.trim()); again(); },
        onDelete: () => { S.update(s => s.school.apps.find(x => x.id === id).prep.splice(+i, 1)); again(); } }); });
    $('[data-prep]', e => { const [id, i] = e.currentTarget.dataset.prep.split(':'); S.update(s => { const p = s.school.apps.find(x => x.id === id).prep[i]; p.d = !p.d; }); again(); });
    $('[data-prepadd]', e => { const id = e.currentTarget.dataset.prepadd; formSheet({ title: 'Préparer l\'entretien', fields: [{ name: 't', placeholder: 'Ex. : Relire mon CV' }], onSubmit: d => { if (!d.t.trim()) return false; S.update(s => s.school.apps.find(x => x.id === id).prep.push({ t: d.t.trim(), d: false })); again(); } }); });
    $('[data-comp]', e => { curComp = +e.currentTarget.dataset.comp; again(); setTimeout(() => el.querySelector('#compcard')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); });
    $('[data-addnot]', () => addNotion(curComp));
    $('[data-not]', e => editNotion(e.currentTarget.dataset.not));
    $('[data-qcomp]', () => quiz(SC().notions.filter(n => +n.comp === curComp), compName(curComp)));
    $('[data-qrev]', () => quiz(reviewList().slice(0, 5), 'Révision du jour'));
    $('[data-qall]', () => quiz(SC().notions, 'Toutes les notions'));
    $('[data-addwork]', () => editWork(null));
    $('[data-work]', e => { const id = e.currentTarget.dataset.work; if (e.target.closest('.chk')) { S.update(s => { const w = s.school.work.find(x => x.id === id); w.done = !w.done; }); again(); } else editWork(id); });
    $('[data-addgrade]', () => editGrade(null));
    $('[data-grade]', e => editGrade(e.currentTarget.dataset.grade));
  },
};
