import * as S from '../store.js';
import { ic, esc, formSheet, openSheet, closeSheet, toast, bar } from '../ui.js';
import { LANGS, LEVELS, SITS, ROLES, CONTENT, GRAMMAR, VOCAB } from '../data/langs.js';

const KEYS = Object.keys(LANGS);
// Le prénom n'est pas écrit dans le code public : il vient des Réglages
const NOM = (S.get().settings.name || 'Sara').trim();
(function fill(o) { for (const k in o) { if (typeof o[k] === 'string') o[k] = o[k].replace(/\{nom\}/g, NOM); else if (o[k] && typeof o[k] === 'object') fill(o[k]); } })(CONTENT);
const L = () => S.ensure('langs', () => ({
  cur: 'en', levels: { en: 0, ar: 0, wo: 0, es: 0 }, known: {}, log: {}, custom: {}, cards: {}, gram: {},
}));
const INTERVALS = [1, 2, 4, 8, 16, 32];
let orderIdx = {}, built = [], again = () => {};

// ---------- Outils ----------
const isAr = l => LANGS[l].rtl;
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ًͯ-ٰٟـ]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/[.,!?¡¿;:«»"'’()…،؟]/g, ' ').replace(/\s+/g, ' ').trim();
export function speak(text, l) {
  const code = LANGS[l]?.tts; if (!code || !window.speechSynthesis) { toast('Pas de voix disponible pour cette langue'); return; }
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(text).replace(/\.\.\.|…/g, '')); u.lang = code; u.rate = .85; speechSynthesis.speak(u);
}
const spk = (t, l) => LANGS[l].tts ? `<span class="spk" data-say="${esc(t)}">${ic('spk')}</span>` : '';
function logActivity(l) { S.update(s => { const g = s.langs.log[l] = s.langs.log[l] || {}; g[S.today()] = 1; }); }
function streak(l) {
  const g = L().log[l] || {}; let n = 0;
  for (let i = 0; i < 1000; i++) { const d = S.addDays(S.today(), -i); if (g[d]) n++; else if (i > 0) break; }
  return n;
}
const knownOf = (l, sit) => (L().known[l] || {})[sit] || [];
function setKnown(l, sit, i, on) {
  S.update(s => { const k = s.langs.known[l] = s.langs.known[l] || {}; const a = k[sit] = k[sit] || []; const at = a.indexOf(i); if (on && at < 0) a.push(i); if (!on && at >= 0) a.splice(at, 1); });
}
const sitPct = (l, sit) => { const n = CONTENT[l][sit].phrases.length; return n ? knownOf(l, sit).length / n : 0; };
const a1Pct = l => SITS.reduce((a, [k]) => a + sitPct(l, k), 0) / SITS.length;

// Toutes les cartes d'une langue : phrases des situations, vocabulaire, mes ajouts
function items(l) {
  const out = [];
  SITS.forEach(([k, name]) => CONTENT[l][k].phrases.forEach((p, i) => out.push({ key: `${l}|p|${k}|${i}`, t: p[0], tr: p[1], fr: p[2], src: name, sit: k, i })));
  VOCAB[l].forEach((v, i) => out.push({ key: `${l}|v|${i}`, t: v[0], tr: v[1], fr: v[2], src: 'Vocabulaire' }));
  (L().custom[l] || []).forEach(c => out.push({ key: `${l}|c|${c.id}`, t: c.t, tr: c.tr, fr: c.fr, src: 'Mes expressions', custom: c.id }));
  return out;
}
function dueItems(l, max = 12) {
  const c = L().cards, td = S.today(), all = items(l);
  const due = all.filter(x => c[x.key] && c[x.key].due <= td);
  const fresh = all.filter(x => !c[x.key]).slice(0, Math.max(0, 6 - due.length));
  return [...due, ...fresh].slice(0, max);
}

export function wordOfDay() {
  const n = S.daysBetween('2026-01-01', S.today()), order = ['ar', 'en', 'es', 'wo'];
  const l = order[((n % 4) + 4) % 4], v = VOCAB[l][((Math.floor(n / 4) % VOCAB[l].length) + VOCAB[l].length) % VOCAB[l].length];
  return { lang: LANGS[l].name, word: v[0], tr: v[1], fr: v[2], rtl: isAr(l) };
}

// ---------- Accueil ----------
function homeView(l) {
  const st = L(), lv = st.levels[l] || 0, pct = a1Pct(l);
  const desc = lv >= 1 ? `Bravo, le niveau <b>A1</b> est validé. Le contenu <b>A2</b> arrive bientôt dans l'app. Continue à réviser pour garder tes acquis.`
    : l === 'en' ? `Tu repars de <b>A1</b> pour consolider tes bases. Comme tu en as déjà, tu avanceras plus vite : chaque situation se valide niveau par niveau jusqu'au <b>B2</b>.`
      : `Tu commences en <b>A1</b> : des phrases simples pour te présenter, saluer et te débrouiller. Chaque situation se débloque niveau par niveau jusqu'au <b>B2</b>.`;
  const due = dueItems(l, 99).length;
  const gdone = st.gram[l] || [];
  return `
    <header class="top"><div><div class="date">Langues</div><h1 class="hello">Mes langues</h1></div>
      <button class="icon-btn" data-search aria-label="Rechercher">${ic('search')}</button></header>
    <div class="langs full">${KEYS.map(k => { const s = streak(k); return `<div class="lg ${k === l ? 'on' : ''}" data-l="${k}"><div class="top2"><span class="cd">${LANGS[k].code}</span><span class="sk">${ic('fire')}${s} j</span></div><div class="nm">${LANGS[k].name}</div><div class="mt" style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><span class="lv">${LEVELS[Math.min(3, st.levels[k] || 0)]}</span><span>objectif B2</span></div></div>`; }).join('')}</div>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic">${ic('chart')}</span>Mon niveau · ${LANGS[l].name}</div><span class="count">A1 : ${Math.round(pct * 100)} %</span></div>
      <div class="ladder">${LEVELS.map((v, i) => `<div class="st ${i < lv ? 'done' : i === lv ? 'cur' : ''} ${v === 'B2' && i !== lv ? 'goal' : ''}"><b>${v}</b><small>${i < lv ? 'acquis' : i === lv ? 'en cours' : v === 'B2' ? 'objectif' : ''}</small></div>`).join('')}</div>
      <div class="lvtxt">${desc}</div>
      ${lv === 0 && pct >= .8 ? `<button class="btn gold wide" data-validate style="margin-top:12px">Valider mon niveau A1</button>` : ''}
      ${l === 'wo' ? `<p class="muted small" style="margin-top:10px">Wolof écrit selon l'orthographe officielle. Fais vérifier la prononciation par un proche, il n'y a pas de voix de lecture pour le wolof.</p>` : ''}
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic s">${ic('chat')}</span>Situations du quotidien</div><span class="count">Niveau ${LEVELS[Math.min(lv, 0)]}</span></div>
      ${SITS.map(([k, name, icn]) => { const p = sitPct(l, k), n = CONTENT[l][k].phrases.length, kn = knownOf(l, k).length; return `<div class="sit" data-go="langues/sit/${k}"><div class="ic2">${ic(icn)}</div><div class="tx"><div class="tt">${name}</div><div class="mt">${kn ? `${Math.round(p * 100)} % · ${kn} phrase${kn > 1 ? 's' : ''} sur ${n}` : 'À commencer'}</div><div class="mini"><i style="width:${Math.round(p * 100)}%"></i></div></div><span class="ch">›</span></div>`; }).join('')}
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic">${ic('book')}</span>Les bases des phrases</div><span class="count">${gdone.length}/${GRAMMAR[l].length} vues</span></div>
      <div class="gram">${GRAMMAR[l].map((g, i) => `<span class="${gdone.includes(i) ? 'ok' : ''}" data-gram="${i}">${gdone.includes(i) ? '✓ ' : ''}${esc(g[0])}</span>`).join('')}<span class="lock">Le passé (A2)</span></div>
    </section>
    <section class="card">
      <div class="rv"><div class="tx"><div class="tt">Révision du jour</div><div class="mt">${due ? `${Math.min(12, due)} carte${due > 1 ? 's' : ''} à revoir · ${Math.max(2, Math.round(Math.min(12, due) / 2))} min` : 'Rien à revoir, reviens demain ✨'}</div></div><button class="btn gold" data-go="langues/review" ${due ? '' : 'disabled'}>Réviser</button></div>
      <div class="rv" data-go="langues/vocab" style="margin-top:14px;padding-top:14px;border-top:1px solid var(--line)"><div class="tx"><div class="tt">Mon vocabulaire et mes expressions</div><div class="mt">${VOCAB[l].length + (L().custom[l] || []).length} mots et expressions · flashcards et quiz</div></div><span class="ch" style="color:var(--dim);font-size:20px">›</span></div>
    </section>`;
}

// ---------- Situation ----------
function sitView(l, k) {
  const si = SITS.findIndex(s => s[0] === k), [, name] = SITS[si], c = CONTENT[l][k], kn = knownOf(l, k), ar = isAr(l);
  const cands = c.phrases.map((p, i) => [p, i]).filter(([p]) => { const n = p[0].split(' ').length; return n >= 2 && n <= 7 && !p[0].includes('...'); });
  const oi = (orderIdx[l + k] ?? 0) % Math.max(1, cands.length), target = cands[oi];
  let toks = '';
  if (target) {
    const words = target[0][0].split(' ');
    const extra = VOCAB[l][(si * 3 + oi) % VOCAB[l].length][0].split(' ')[0];
    built = [];
    toks = [...words.map((w, i) => ({ w, i })), { w: extra, i: -1 }].sort((a, b) => (a.w + a.i).localeCompare(b.w + b.i)).map(x => `<span class="tok ${ar ? 'ar' : ''}" data-tok="${x.i}">${esc(x.w)}</span>`).join('');
  }
  return `
    <div class="back" data-go="langues">‹ ${LANGS[l].name}</div>
    <header class="top" style="margin-bottom:16px"><div><div class="date">Situation ${si + 1} sur 6</div><h1 class="hello">${name}</h1></div>
      <button class="icon-btn" data-addexp="${k}" aria-label="Ajouter une expression">${ic('plus')}</button></header>
    <div class="lvls full"><span class="on">A1</span><span class="lock">A2</span><span class="lock">B1</span><span class="lock">B2</span></div>
    <section class="card">
      <div class="step">1 · Phrases clés <span>${kn.length} sur ${c.phrases.length} sues</span></div>
      ${c.phrases.map((p, i) => `<div class="kp">${spk(p[0], l)}<div class="tx"><span class="${ar ? 'ar' : 'tg'}">${esc(p[0])}</span>${p[1] ? `<div class="tl">${esc(p[1])}</div>` : ''}<div class="fr">${esc(p[2])}</div></div><span class="kn ${kn.includes(i) ? 'on' : ''}" data-kn="${i}" title="Je la sais">${ic('check')}</span></div>`).join('')}
      <div class="note2">Coche une phrase quand tu la sais par cœur. Les flashcards la cochent aussi automatiquement.</div>
    </section>
    <section class="card">
      <div class="step">2 · Dialogue modèle ${LANGS[l].tts ? '<span data-playdlg>▶ Écouter</span>' : ''}</div>
      <div class="chat">${c.dialogue.map(d => `<div class="bub ${d[0] === 'm' ? 'me' : ''}"><div class="who">${d[0] === 'm' ? 'Moi' : 'Personne'}</div><span class="${ar ? 'ar' : 'tg'}">${esc(d[1])}</span>${d[2] ? `<div class="tl">${esc(d[2])}</div>` : ''}<div class="fr">${esc(d[3])}</div></div>`).join('')}</div>
    </section>
    ${target ? `<section class="card ex">
      <div class="step">3 · À toi <span>Remets dans l'ordre</span></div>
      <div class="q">« ${esc(target[0][2])} »</div>
      <div class="slot ${ar ? '' : 'ltr'}" id="slot"></div>
      <div class="toks ${ar ? '' : 'ltr'}" id="toks">${toks}</div>
      <div class="row2" style="margin-top:12px"><button class="btn ghost" data-oreset>Recommencer</button><button class="btn ghost" data-onext>Autre phrase</button></div>
    </section>` : ''}
    <section class="card">
      <div class="step">4 · Mise en situation <span>Jeu de rôle</span></div>
      <div class="role"><b>${esc(ROLES[k].split('.')[0])}.</b>${esc(ROLES[k].slice(ROLES[k].indexOf('.') + 1))}</div>
      <div class="row2" style="margin-top:12px"><button class="btn ghost" data-write>Écrire ma réponse</button><button class="btn gold" data-voice ${l === 'wo' ? 'disabled' : ''}>Répondre à voix haute</button></div>
      <div class="note2">Ta réponse est comparée aux phrases clés de la situation.</div>
      <div id="rolefb"></div>
    </section>`;
}
function evalAnswer(l, k, text, el) {
  const ans = ' ' + norm(text) + ' ';
  const res = CONTENT[l][k].phrases.map(p => { const w = norm(p[0].replace('...', '')).split(' ').filter(x => x.length > 1); const hit = w.filter(x => ans.includes(' ' + x + ' ')).length; return [p, w.length ? hit / w.length : 0]; });
  const used = res.filter(r => r[1] >= .6);
  logActivity(l);
  el.querySelector('#rolefb').innerHTML = `<div class="qsum" style="margin-top:12px"><b>${used.length} phrase${used.length > 1 ? 's' : ''} clé${used.length > 1 ? 's' : ''} utilisée${used.length > 1 ? 's' : ''}</b> sur ${res.length}${used.length >= 3 ? ' · très bien !' : ''}<br>${res.map(([p, s]) => `<div style="margin-top:6px;${s >= .6 ? 'color:var(--gold)' : 'color:var(--muted)'}">${s >= .6 ? '✓' : '○'} ${esc(p[2])}</div>`).join('')}</div>`;
}

// ---------- Vocabulaire ----------
function vocabView(l) {
  const ar = isAr(l), c = L().cards, cust = L().custom[l] || [];
  const row = (t, tr, fr, key, id) => { const b = c[key]?.box || 0; return `<div class="vc" ${id ? `data-cedit="${id}"` : ''}>${spk(t, l)}<div class="tx">${ar ? `<div class="arw">${esc(t)}</div>` : `<div class="tt">${esc(t)}</div>`}<div class="mt">${tr ? `<i>${esc(tr)}</i> · ` : ''}${esc(fr)}</div></div><span class="lvl ${b >= 3 ? 'k' : ''}">${b >= 3 ? 'su' : b ? 'en cours' : 'nouveau'}</span></div>`; };
  return `
    <div class="back" data-go="langues">‹ ${LANGS[l].name}</div>
    <header class="top"><div><div class="date">${LANGS[l].name}</div><h1 class="hello">Vocabulaire</h1></div>
      <button class="icon-btn" data-addexp="" aria-label="Ajouter">${ic('plus')}</button></header>
    <section class="card"><div class="row2"><button class="btn gold" data-go="langues/review">Flashcards</button><button class="btn ghost" data-quiz>Quiz</button></div></section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic">${ic('pen')}</span>Mes expressions</div><span class="link" data-addexp="">+ Ajouter</span></div>
      ${cust.map(x => row(x.t, x.tr, x.fr, `${l}|c|${x.id}`, x.id)).join('') || '<div class="empty small">Ajoute les mots et expressions que tu entends.</div>'}
    </section>
    <section class="card">
      <div class="card-h"><div class="card-t"><span class="ic s">${ic('book')}</span>Mots de base · A1</div><span class="count">${VOCAB[l].length}</span></div>
      ${VOCAB[l].map((v, i) => row(v[0], v[1], v[2], `${l}|v|${i}`)).join('')}
    </section>`;
}
function editExp(l, id, sit) {
  const x = id ? (L().custom[l] || []).find(c => c.id === id) : { t: '', tr: '', fr: '' };
  formSheet({ title: id ? 'Modifier' : `Nouvelle expression · ${LANGS[l].name}`, fields: [
    { name: 't', label: LANGS[l].name, value: x.t }, ...(isAr(l) ? [{ name: 'tr', label: 'Translittération', value: x.tr }] : []), { name: 'fr', label: 'Français', value: x.fr }],
    onSubmit: d => { if (!d.t.trim() || !d.fr.trim()) { toast('Remplis les deux champs'); return false; }
      S.update(s => { const a = s.langs.custom[l] = s.langs.custom[l] || []; if (id) Object.assign(a.find(c => c.id === id), d); else a.push({ id: S.uid(), sit: sit || '', tr: '', ...d }); }); toast(id ? 'Expression modifiée' : 'Ajoutée à tes flashcards'); again(); },
    onDelete: id ? () => { S.update(s => s.langs.custom[l] = s.langs.custom[l].filter(c => c.id !== id)); again(); } : null });
}

// ---------- Flashcards ----------
let session = null;
function reviewView(l) {
  if (!session || session.l !== l) session = { l, list: dueItems(l), i: 0, ok: 0 };
  const ar = isAr(l);
  if (session.i >= session.list.length) {
    const r = session; session = null;
    return `<div class="back" data-go="langues">‹ ${LANGS[l].name}</div><header class="top"><div><div class="date">Révision</div><h1 class="hello">Terminé ✨</h1></div></header>
      <section class="card"><div class="timer"><div class="big">${r.ok}/${r.list.length}</div><p class="muted p">${r.list.length ? 'Les cartes ratées reviendront demain.' : 'Rien à revoir aujourd\'hui.'}</p></div><button class="btn gold wide" data-go="langues">Retour</button></section>`;
  }
  const x = session.list[session.i];
  return `
    <div class="back" data-go="langues">‹ ${LANGS[l].name}</div>
    <header class="top"><div><div class="date">Révision du jour</div><h1 class="hello">Flashcards</h1></div></header>
    <section class="card full">
      <div class="cnt"><span>Carte ${session.i + 1} sur ${session.list.length}</span><span>${esc(x.src)}</span></div>
      <div class="flip" id="flip"><div class="in">
        <div class="face"><div class="w ${ar ? 'ar' : ''}">${esc(x.t)}</div>${x.tr ? `<div class="tl">${esc(x.tr)}</div>` : ''}<div class="hint">Touche pour retourner</div></div>
        <div class="face b"><div class="tr">${esc(x.fr)}</div><div class="ex">${ar ? `<span class="ar">${esc(x.t)}</span>` : esc(x.t)}</div></div>
      </div></div>
      <div style="display:flex;justify-content:center;margin-top:10px">${spk(x.t, l)}</div>
      <div class="know"><button class="btn ghost" data-ans="0">À revoir</button><button class="btn gold" data-ans="1">Je savais</button></div>
    </section>`;
}
function answer(l, ok) {
  const x = session.list[session.i];
  S.update(s => { const c = s.langs.cards[x.key] || { box: 0 }; c.box = ok ? Math.min(5, c.box + 1) : 0; c.due = S.addDays(S.today(), ok ? INTERVALS[c.box - 1] || 1 : 1); s.langs.cards[x.key] = c; });
  if (ok && x.sit != null && L().cards[x.key].box >= 1) setKnown(l, x.sit, x.i, true);
  if (ok) session.ok++;
  session.i++; logActivity(l); again();
}

// ---------- Quiz ----------
function quiz(l) {
  const all = items(l); if (all.length < 4) return;
  const qs = [...all].sort(() => Math.random() - .5).slice(0, 8); let i = 0, score = 0;
  const ask = () => {
    if (i >= qs.length) { logActivity(l); openSheet(`<div class="fh"><span data-close>Fermer</span><b>Résultat</b><span></span></div><div class="timer"><div class="big">${score}/${qs.length}</div><p class="muted p">${score >= 6 ? 'Excellent !' : 'Continue avec les flashcards chaque jour.'}</p></div>`); return; }
    const x = qs[i], opts = [x, ...all.filter(y => y.key !== x.key && y.fr !== x.fr).sort(() => Math.random() - .5).slice(0, 3)].sort(() => Math.random() - .5);
    openSheet(`<div class="fh"><span data-close>Fermer</span><b>Question ${i + 1} sur ${qs.length}</b><span>${score} pt</span></div>
      <div class="qtype">Comment dit-on en ${LANGS[l].name.toLowerCase()} ?</div><div class="qq">${esc(x.fr)}</div>
      <div class="qopts">${opts.map(o => `<div class="opt ${isAr(l) ? 'ar-opt' : ''}" data-k="${esc(o.key)}">${esc(o.t)}</div>`).join('')}</div>`, el => {
      el.querySelectorAll('[data-k]').forEach(o => o.addEventListener('click', () => {
        const ok = o.dataset.k === x.key; if (ok) score++; o.classList.add(ok ? 'good' : 'bad');
        if (!ok) el.querySelector(`[data-k="${CSS.escape(x.key)}"]`).classList.add('good');
        i++; setTimeout(ask, 900);
      }, { once: true }));
    });
  };
  ask();
}

export default {
  id: 'langues',
  quick: [['Expression', 'lang', () => editExp(L().cur, null)]],
  search(q) {
    const r = [];
    KEYS.forEach(l => {
      SITS.forEach(([k, name]) => CONTENT[l][k].phrases.forEach(p => { if ((p[0] + ' ' + p[2]).toLowerCase().includes(q)) r.push({ title: `${p[0]} — ${p[2]}`, meta: `${LANGS[l].name} · ${name}`, sub: 'sit/' + k }); }));
      (L().custom[l] || []).forEach(c => { if ((c.t + ' ' + c.fr).toLowerCase().includes(q)) r.push({ title: `${c.t} — ${c.fr}`, meta: LANGS[l].name, sub: 'vocab' }); });
    });
    return r.slice(0, 10);
  },
  render(el, ctx = {}) {
    const st = L(); const sub = (ctx.sub || '').split('/');
    again = () => this.render(el, ctx);
    const l = st.cur;
    if (sub[0] !== 'review') session = null;
    el.innerHTML = sub[0] === 'sit' && CONTENT[l][sub[1]] ? sitView(l, sub[1]) : sub[0] === 'vocab' ? vocabView(l) : sub[0] === 'review' ? reviewView(l) : homeView(l);
    const $ = (s, f) => el.querySelectorAll(s).forEach(b => b.addEventListener('click', f));
    $('[data-l]', e => { S.update(s => s.langs.cur = e.currentTarget.dataset.l); again(); });
    $('[data-say]', e => { e.stopPropagation(); speak(e.currentTarget.dataset.say, l); });
    $('[data-validate]', () => { S.update(s => s.langs.levels[l] = 1); toast('Niveau A1 validé 🎉'); again(); });
    $('[data-gram]', e => { const i = +e.currentTarget.dataset.gram, g = GRAMMAR[l][i];
      openSheet(`<div class="fh"><span data-close>Fermer</span><b>Les bases</b><span></span></div><h3 class="sh" style="margin-top:4px">${esc(g[0])}</h3><p class="p" style="line-height:1.55">${esc(g[1])}</p>
        <div class="qsum" style="margin-top:12px"><div style="font-size:${isAr(l) ? 26 : 18}px;color:var(--gold);${isAr(l) ? 'direction:rtl;text-align:right' : ''}">${esc(g[2])}</div><div class="muted" style="margin-top:4px">${esc(g[3])}</div></div>
        <button class="btn gold wide" data-gok style="margin-top:16px">J'ai compris</button>`, sh => sh.querySelector('[data-gok]').addEventListener('click', () => { S.update(s => { const a = s.langs.gram[l] = s.langs.gram[l] || []; if (!a.includes(i)) a.push(i); }); logActivity(l); closeSheet(); again(); }));
    });
    $('[data-addexp]', e => editExp(l, null, e.currentTarget.dataset.addexp));
    $('[data-cedit]', e => editExp(l, e.currentTarget.dataset.cedit));
    $('[data-quiz]', () => quiz(l));
    $('[data-kn]', e => { const i = +e.currentTarget.dataset.kn, on = !knownOf(l, sub[1]).includes(i); setKnown(l, sub[1], i, on); logActivity(l); again(); });
    $('[data-playdlg]', () => { const d = CONTENT[l][sub[1]].dialogue; speechSynthesis.cancel(); d.forEach(x => { const u = new SpeechSynthesisUtterance(x[1].replace(/\.\.\.|…/g, '')); u.lang = LANGS[l].tts; u.rate = .85; speechSynthesis.speak(u); }); });
    // Remettre dans l'ordre
    const slot = el.querySelector('#slot'), toks = el.querySelector('#toks');
    if (slot) {
      const words = () => [...slot.querySelectorAll('.tok')].map(t => t.textContent).join(' ');
      el.querySelectorAll('[data-tok]').forEach(t => t.addEventListener('click', () => {
        (t.parentElement === toks ? slot : toks).appendChild(t);
        const cands = CONTENT[l][sub[1]].phrases.filter(p => { const n = p[0].split(' ').length; return n >= 2 && n <= 7 && !p[0].includes('...'); });
        const target = cands[(orderIdx[l + sub[1]] ?? 0) % cands.length][0];
        if (slot.querySelectorAll('.tok').length === target.split(' ').length) {
          if (words() === target) { slot.style.borderColor = 'var(--gold)'; toast('Bravo, c\'est juste ✓'); logActivity(l); speak && LANGS[l].tts && speak(target, l); setTimeout(() => { orderIdx[l + sub[1]] = (orderIdx[l + sub[1]] ?? 0) + 1; again(); }, 1400); }
          else { slot.style.borderColor = '#e66e6e'; toast('Pas tout à fait, réessaie'); }
        } else slot.style.borderColor = '';
      }));
      $('[data-oreset]', () => again());
      $('[data-onext]', () => { orderIdx[l + sub[1]] = (orderIdx[l + sub[1]] ?? 0) + 1; again(); });
    }
    $('[data-write]', () => formSheet({ title: 'Ma réponse', submit: 'Comparer', fields: [{ name: 'a', type: 'textarea', placeholder: `Écris en ${LANGS[l].name.toLowerCase()}…` }], onSubmit: d => { evalAnswer(l, sub[1], d.a, el); } }));
    $('[data-voice]', () => {
      const R = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!R) { toast('La dictée vocale n\'est pas disponible ici'); return; }
      const r = new R(); r.lang = LANGS[l].tts; r.interimResults = false; toast('Je t\'écoute…');
      r.onresult = ev => evalAnswer(l, sub[1], ev.results[0][0].transcript, el);
      r.onerror = () => toast('Je n\'ai pas pu t\'entendre'); r.start();
    });
    $('[data-ans]', e => answer(l, e.currentTarget.dataset.ans === '1'));
    const fl = el.querySelector('#flip'); if (fl) fl.addEventListener('click', () => { fl.classList.toggle('f'); });
  },
};
