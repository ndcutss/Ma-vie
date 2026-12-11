import * as S from '../store.js';
import { ic, esc, openSheet, closeSheet, formSheet, toast, fmtDate, bar } from '../ui.js';
import { prayerTimes, METHODS } from '../prayertimes.js';
import { SURAHS, TOTAL_PAGES } from '../data/surahs.js';
import { NAMES99 } from '../data/names99.js';

export const PRAYERS = [['fajr', 'Fajr'], ['dhuhr', 'Dhuhr'], ['asr', 'Asr'], ['maghrib', 'Maghrib'], ['isha', 'Isha']];
const DHIKR = [
  ['subhan', 'SubhanAllah', 'سُبْحَانَ ٱللَّٰهِ'], ['hamd', 'Alhamdulillah', 'ٱلْحَمْدُ لِلَّٰهِ'], ['akbar', 'Allahu Akbar', 'ٱللَّٰهُ أَكْبَرُ'],
  ['tahlil', 'La ilaha illa Allah', 'لَا إِلَٰهَ إِلَّا ٱللَّٰهُ'], ['istighfar', 'Astaghfirullah', 'أَسْتَغْفِرُ ٱللَّٰهَ'], ['salat', 'Salawat sur le Prophète ﷺ', 'ٱللَّٰهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ'],
];

const R = () => S.ensure('religion', () => ({
  prayers: {}, method: 'UOIF', offsets: {}, loc: { lat: 48.8566, lng: 2.3522, city: 'Paris' },
  quran: { surah: 1, page: 1, log: {} },
  dhikr: { cur: 'subhan', target: 33, counts: {} },
  fast: { days: {}, toMakeUp: 0, madeUp: 0, sunnah: true },
  surahs: [{ n: 1, status: 'learned', verses: 7 }],
  names: { start: S.today(), learned: [] },
}));

// ---------- Prières ----------
export function todayTimes(date = new Date()) { const r = R(); return prayerTimes(date, r.loc.lat, r.loc.lng, r.method, r.offsets); }
export function prayersOn(d) { return R().prayers[d] || {}; }
export function isPaused(d = S.today()) {
  const c = S.get().cycle; if (!c || !c.pausePrayers) return false;
  return (c.periods || []).some(p => p.start <= d && (p.end ? d <= p.end : S.daysBetween(p.start, d) < (c.avgPeriod || 5)));
}
export function togglePrayer(k, d = S.today()) {
  S.update(s => { const p = s.religion.prayers[d] = s.religion.prayers[d] || {}; p[k] = !p[k]; });
}
export function prayerStreak() {
  let n = 0;
  for (let i = 0; i < 2000; i++) {
    const d = S.addDays(S.today(), -i), p = prayersOn(d), all = PRAYERS.every(([k]) => p[k]);
    if (all || isPaused(d)) { if (all) n++; continue; }
    if (i === 0) continue; // aujourd'hui pas fini : ne casse pas la série
    break;
  }
  return n;
}
export function prayersHTML() {
  const t = todayTimes(), p = prayersOn(S.today()), now = new Date().toTimeString().slice(0, 5);
  const nx = PRAYERS.findIndex(([k]) => !p[k] && t[k] >= now) ;
  if (isPaused()) return `<div class="paused">Prières en pause pendant tes règles · ta série est conservée</div>`;
  return `<div class="prayers">${PRAYERS.map(([k, l], i) => `<div class="pr ${p[k] ? 'done' : ''} ${i === nx ? 'next' : ''}" data-pr="${k}"><div class="dot">${ic('check')}</div><div class="nm">${l}</div><div class="tm">${t[k]}</div></div>`).join('')}</div>`;
}
export function bindPrayers(root, after) {
  root.querySelectorAll('[data-pr]').forEach(b => b.addEventListener('click', () => {
    togglePrayer(b.dataset.pr);
    const n = PRAYERS.filter(([k]) => prayersOn(S.today())[k]).length;
    if (n === 5) toast('Les 5 prières sont faites, qu\'Allah les accepte 🤲');
    after();
  }));
}

// ---------- 99 noms ----------
export function nameOfDay() {
  const r = R(); const idx = Math.min(98, Math.max(0, S.daysBetween(r.names.start, S.today())));
  return { idx, name: NAMES99[idx], learned: r.names.learned.includes(idx), count: r.names.learned.length };
}
let nameView = null;
function names99Card() {
  const r = R(), nd = nameOfDay(); const i = nameView ?? nd.idx; const [ar, tr, fr] = NAMES99[i];
  const end = S.addDays(r.names.start, 98);
  const prev = i > 0 ? NAMES99[i - 1] : null, next = i < 98 ? NAMES99[i + 1] : null;
  return `<section class="card n99">
    <div class="card-h"><div class="card-t"><span class="ic">${ic('star')}</span>Les 99 noms d'Allah</div><span class="count">${r.names.learned.length}/99 appris</span></div>
    <div class="nm99"><div class="num">${i === nd.idx ? 'Nom du jour' : i > nd.idx ? 'À venir' : 'Déjà vu'} · n° ${i + 1}</div>
      <div class="ar">${ar}</div><div class="tr">${esc(tr)}</div><div class="fr">${esc(fr)}</div></div>
    <div class="nav99"><span data-nm="-1">${prev ? `‹ <span class="ar">${prev[0]}</span> n° ${i}` : ''}</span><span data-nm="1">${next ? `n° ${i + 2} <span class="ar">${next[0]}</span> ›` : ''}</span></div>
    <div class="dots99">${Array.from({ length: 99 }, (_, k) => `<i class="${r.names.learned.includes(k) ? 'l' : ''} ${k === nd.idx ? 't' : ''}"></i>`).join('')}</div>
    <div class="pl" style="margin-bottom:14px"><span>Fin prévue : ${fmtDate(end, { day: 'numeric', month: 'long', year: 'numeric' })}</span><span>${r.names.learned.length} appris</span></div>
    <div class="row2"><button class="btn ${r.names.learned.includes(i) ? 'ghost' : 'gold'}" data-learn="${i}">${r.names.learned.includes(i) ? 'Appris ✓' : "Je l'ai appris"}</button><button class="btn ghost" data-nquiz>Réviser (quiz)</button></div>
  </section>`;
}
function namesQuiz() {
  const r = R(); const pool = r.names.learned.length >= 4 ? r.names.learned : Array.from({ length: Math.max(4, nameOfDay().idx + 1) }, (_, k) => k);
  let score = 0, q = 0; const N = Math.min(5, pool.length);
  const ask = () => {
    if (q >= N) { openSheet(`<div class="fh"><span data-close>Fermer</span><b>Résultat</b><span></span></div><div class="timer"><div class="big">${score}/${N}</div><p class="muted p">${score === N ? 'Parfait, mâ shâ Allah !' : 'Continue à réviser chaque jour 🌙'}</p></div>`); return; }
    const ans = pool[Math.floor(Math.random() * pool.length)];
    const opts = new Set([ans]); while (opts.size < 4) opts.add(Math.floor(Math.random() * 99));
    const arr = [...opts].sort(() => Math.random() - .5);
    openSheet(`<div class="fh"><span data-close>Fermer</span><b>Question ${q + 1} sur ${N}</b><span>${score} pt</span></div>
      <div class="nm99"><div class="ar">${NAMES99[ans][0]}</div><div class="tr">${esc(NAMES99[ans][1])}</div></div>
      <div class="qopts">${arr.map(k => `<div class="opt" data-k="${k}">${esc(NAMES99[k][2])}</div>`).join('')}</div>`, el => {
      el.querySelectorAll('.opt').forEach(o => o.addEventListener('click', () => {
        const ok = +o.dataset.k === ans; if (ok) score++;
        o.classList.add(ok ? 'good' : 'bad'); if (!ok) el.querySelector(`[data-k="${ans}"]`).classList.add('good');
        q++; setTimeout(ask, 900);
      }, { once: true }));
    });
  };
  ask();
}

// ---------- Coran ----------
function quranCard() {
  const q = R().quran, s = SURAHS[q.surah - 1];
  const inS = Math.max(0, Math.min(s.end - s.start + 1, q.page - s.start));
  const totS = s.end - s.start + 1;
  const last = Object.keys(q.log).sort().pop();
  return `<section class="card">
    <div class="card-h"><div class="card-t"><span class="ic">${ic('book')}</span>Lecture du Coran</div><span class="link" data-qsurah>Changer ›</span></div>
    <div class="quran"><div class="tx" style="flex:1"><div class="nm">${esc(s.tr)} · sourate ${s.n}</div><div class="de">${last ? `Dernière lecture : ${fmtDate(last)} · ` : ''}prochaine page ${q.page}</div></div><div class="ar">${s.ar}</div></div>
    <div class="pages"><div class="pg"><small>Page de début</small><b>${s.start}</b></div><div class="pg"><small>Page de fin</small><b>${s.end}</b></div></div>
    <div class="pl"><span>Sourate : ${inS} page${inS > 1 ? 's' : ''} sur ${totS}</span><span>${Math.round(inS / totS * 100)} %</span></div>
    ${bar(inS / totS)}
    <div class="pl" style="margin-top:10px"><span>Khatma : ${q.page - 1} pages sur ${TOTAL_PAGES}</span><span>${Math.round((q.page - 1) / TOTAL_PAGES * 100)} %</span></div>
    ${bar((q.page - 1) / TOTAL_PAGES)}
    <button class="btn gold wide" style="margin-top:14px" data-qresume>Reprendre où j'en étais · page ${q.page}</button>
  </section>`;
}
function readPages(n) {
  S.update(s => {
    const q = s.religion.quran; q.page = Math.min(TOTAL_PAGES + 1, q.page + n);
    q.log[S.today()] = (q.log[S.today()] || 0) + n;
    const cur = SURAHS.findLast(x => x.start <= Math.min(q.page, TOTAL_PAGES)); if (cur) q.surah = cur.n;
    if (q.page > TOTAL_PAGES) { q.khatmas = (q.khatmas || 0) + 1; }
  });
}
function resumeQuran(after) {
  const q = R().quran;
  openSheet(`<div class="fh"><span data-close>Fermer</span><b>Reprendre ma lecture</b><span></span></div>
    <p class="muted p">Ouvre ton mushaf à la <b style="color:var(--gold)">page ${q.page}</b> (${esc(SURAHS[q.surah - 1].tr)}). Quand tu as fini, indique combien de pages tu as lues.</p>
    <div class="chips">${[1, 2, 4, 10, 20].map(n => `<span class="chip" data-p="${n}">+ ${n} page${n > 1 ? 's' : ''}</span>`).join('')}</div>
    <div class="fl">Ou : j'ai lu jusqu'à la page (une page plus petite corrige une erreur)</div><input class="inp" type="number" inputmode="numeric" id="qp" value="${q.page}">
    <button class="btn gold wide" style="margin-top:14px" id="qok">Enregistrer</button>
    ${q.khatmas ? `<p class="muted small" style="margin-top:10px">Khatmas terminées : ${q.khatmas}</p>` : ''}
    <button class="btn ghost wide" style="margin-top:10px" id="qrestart">Recommencer une khatma depuis la page 1</button>`, el => {
    el.querySelectorAll('[data-p]').forEach(c => c.addEventListener('click', () => { readPages(+c.dataset.p); closeSheet(); toast('Lecture enregistrée 📖'); after(); }));
    el.querySelector('#qok').addEventListener('click', () => { const v = Math.round(+el.querySelector('#qp').value); if (!v || v < 1) return;
      if (v >= q.page) readPages(v - q.page + 1);
      else { const back = q.page - (v + 1); S.update(s => { const Q = s.religion.quran; Q.page = Math.max(1, v + 1); const t = S.today(); if (Q.log[t]) { Q.log[t] = Math.max(0, Q.log[t] - back); if (!Q.log[t]) delete Q.log[t]; } const cur = SURAHS.findLast(x => x.start <= Math.min(Q.page, TOTAL_PAGES)); if (cur) Q.surah = cur.n; }); toast(`Corrigé · prochaine page ${v + 1}`); }
      closeSheet(); after(); });
    el.querySelector('#qrestart').addEventListener('click', () => { if (confirm('Repartir de la page 1 ?')) { S.update(s => { s.religion.quran.page = 1; s.religion.quran.surah = 1; }); closeSheet(); after(); } });
  });
}
function chooseSurah(after, forLearning = false) {
  openSheet(`<div class="fh"><span data-close>Fermer</span><b>${forLearning ? 'Sourate à apprendre' : 'Choisir la sourate'}</b><span></span></div>
    <div class="search-in">${ic('search')}<input id="sq" placeholder="Nom ou numéro…"></div>
    <div class="slist">${SURAHS.map(s => `<div class="sitem" data-s="${s.n}" data-q="${(s.n + ' ' + s.tr).toLowerCase()}"><span class="num">${s.n}</span><div class="tx"><div class="tt">${esc(s.tr)}</div><div class="mt">${s.v} versets · page ${s.start}</div></div><span class="ar">${s.ar}</span></div>`).join('')}</div>`, el => {
    el.querySelector('#sq').addEventListener('input', e => { const v = e.target.value.toLowerCase(); el.querySelectorAll('.sitem').forEach(x => x.style.display = x.dataset.q.includes(v) ? '' : 'none'); });
    el.querySelectorAll('[data-s]').forEach(x => x.addEventListener('click', () => {
      const n = +x.dataset.s;
      if (forLearning) S.update(s => { if (!s.religion.surahs.some(k => k.n === n)) s.religion.surahs.push({ n, status: 'todo', verses: 0 }); });
      else S.update(s => { s.religion.quran.surah = n; s.religion.quran.page = SURAHS[n - 1].start; });
      closeSheet(); after();
    }));
  });
}

// ---------- Dhikr ----------
function dhikrCard() {
  const d = R().dhikr, c = (d.counts[S.today()] || {})[d.cur] || 0, cur = DHIKR.find(x => x[0] === d.cur);
  const inRound = c % d.target || (c ? d.target : 0), rounds = Math.floor(c / d.target);
  const dayTotal = Object.values(d.counts[S.today()] || {}).reduce((a, b) => a + b, 0);
  let week = 0; for (let i = 0; i < 7; i++) week += Object.values(d.counts[S.addDays(S.today(), -i)] || {}).reduce((a, b) => a + b, 0);
  const C = 295, off = C - C * (inRound / d.target);
  return `<section class="card dhikr">
    <div class="card-h"><div class="card-t"><span class="ic s"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2"/><circle cx="18" cy="10" r="2"/><circle cx="16" cy="17" r="2"/><circle cx="8" cy="17" r="2"/><circle cx="6" cy="10" r="2"/></svg></span>Dhikr</div><span class="link" data-dreset>Remettre à 0</span></div>
    <div class="dsel">${DHIKR.map(x => `<span class="${x[0] === d.cur ? 'on' : ''}" data-dk="${x[0]}">${x[1]}</span>`).join('')}</div>
    <div class="tap" data-tap><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" stroke="rgba(255,255,255,.06)"/><circle cx="50" cy="50" r="47" stroke="url(#g)" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${off}" id="dring"/></svg>
      <div><div class="ar">${cur[2]}</div><b id="dc">${inRound}</b><small>sur ${d.target}${rounds ? ` · ${rounds} tour${rounds > 1 ? 's' : ''}` : ''}</small></div></div>
    <div class="dtot">Touche le cercle pour compter · objectif <span class="link gold-t" data-dtarget>${d.target}</span><br>Aujourd'hui : <b>${dayTotal}</b> dhikr · 7 jours : <b>${week}</b></div>
  </section>`;
}

// ---------- Jeûne ----------
function fastCard() {
  const f = R().fast, td = S.today(), month = td.slice(0, 7);
  const monthCount = Object.entries(f.days).filter(([d, v]) => d.startsWith(month) && v === 'fast').length;
  const dow = (new Date().getDay() + 6) % 7, mon = S.addDays(td, -dow);
  const auto = (S.get().cycle?.makeUpAuto) ? (S.get().cycle?.makeUpDays || 0) : 0;
  return `<section class="card">
    <div class="card-h"><div class="card-t"><span class="ic">${ic('sun')}</span>Jeûne</div><span class="count">${monthCount} ce mois</span></div>
    <div class="fast">
      <div><div class="n">${monthCount}</div><div class="l">Jeûnés ce mois</div></div>
      <div><div class="n g">${Math.max(0, f.toMakeUp + auto - f.madeUp)}</div><div class="l">Jours à rattraper</div></div>
      <div><div class="n">${f.madeUp}</div><div class="l">Rattrapés</div></div>
    </div>
    <div class="wk">${Array.from({ length: 7 }, (_, i) => { const d = S.addDays(mon, i); const v = f.days[d]; const sunnah = f.sunnah && (i === 0 || i === 3) && d >= td && v !== 'fast';
      return `<div>${['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'][i]}<span class="${v === 'fast' ? 'f' : ''} ${sunnah ? 's' : ''}" data-fd="${d}">${+d.slice(8)}</span></div>`; }).join('')}</div>
    <div class="row2" style="margin-top:12px"><button class="btn ghost sm" data-mk="+">+1 à rattraper</button><button class="btn ghost sm" data-mk="done">J'ai rattrapé 1 jour</button></div>
    <div class="dtot" style="text-align:left;margin-top:10px">Touche un jour pour le marquer jeûné (ou le retirer). Pointillés : lundi et jeudi (sunna).</div>
    <div class="edhint link" data-mkfix>${ic('edit')} Corriger les jours à rattraper</div>
  </section>`;
}

// ---------- Sourates à apprendre ----------
let sFilter = 'all';
function surahsCard() {
  const list = R().surahs.map(x => ({ ...x, s: SURAHS[x.n - 1] })).filter(x => sFilter === 'all' || x.status === sFilter);
  const learned = R().surahs.filter(x => x.status === 'learned').length;
  const lab = { learned: ['Apprise', 'a'], doing: ['En cours', 'c'], todo: ['À commencer', 'n'] };
  return `<section class="card">
    <div class="card-h"><div class="card-t"><span class="ic s">${ic('pen')}</span>Sourates à apprendre</div><span class="link" data-sadd>+ Ajouter</span></div>
    <div class="filters">${[['all', 'Toutes'], ['doing', 'En cours'], ['learned', 'Apprises'], ['todo', 'À commencer']].map(([k, l]) => `<span class="${sFilter === k ? 'on' : ''}" data-sf="${k}">${l}</span>`).join('')}</div>
    ${list.length ? list.map(x => `<div class="sr" data-sedit="${x.n}"><div class="num">${x.n}</div><div class="tx"><div class="tt">${esc(x.s.tr)}</div><div class="mt">${x.status === 'learned' ? `${x.s.v} versets` : `${x.verses || 0} versets sur ${x.s.v}`}</div>${x.status === 'doing' ? `<div class="mini"><i style="width:${Math.round((x.verses || 0) / x.s.v * 100)}%"></i></div>` : ''}</div><span class="st ${lab[x.status][1]}">${lab[x.status][0]}</span><span class="ar">${x.s.ar}</span></div>`).join('') : `<div class="empty small">Aucune sourate ici.</div>`}
    <div class="muted small" style="margin-top:8px">${learned} sourate${learned > 1 ? 's' : ''} apprise${learned > 1 ? 's' : ''}</div>
  </section>`;
}
function editSurah(n, after) {
  const x = R().surahs.find(k => k.n === n), s = SURAHS[n - 1];
  formSheet({
    title: s.tr, fields: [
      { name: 'status', label: 'Statut', type: 'chips', options: [['todo', 'À commencer'], ['doing', 'En cours'], ['learned', 'Apprise']], value: x.status },
      { name: 'verses', label: `Versets appris (sur ${s.v})`, type: 'number', value: x.verses || 0 },
    ],
    onSubmit: d => { S.update(st => { const k = st.religion.surahs.find(z => z.n === n); k.status = d.status; k.verses = Math.min(s.v, +d.verses || 0); if (k.status === 'learned') k.verses = s.v; }); after(); },
    onDelete: () => { S.update(st => st.religion.surahs = st.religion.surahs.filter(z => z.n !== n)); after(); },
  });
}

// ---------- Réglages des prières ----------
function prayerSettings(after) {
  const r = R();
  openSheet(`<div class="fh"><span data-close>Fermer</span><b>Horaires de prière</b><span></span></div>
    <div class="fl">Ville</div><input class="inp" id="pcity" value="${esc(r.loc.city)}">
    <div class="form"><div class="fld half"><div class="fl">Latitude</div><input class="inp" id="plat" type="number" step="any" value="${r.loc.lat}"></div>
    <div class="fld half"><div class="fl">Longitude</div><input class="inp" id="plng" type="number" step="any" value="${r.loc.lng}"></div></div>
    <button class="btn ghost wide" style="margin-top:10px" id="pgeo">Utiliser ma position actuelle</button>
    <div class="fl">Méthode de calcul</div><div class="chips one" id="pm">${Object.entries(METHODS).map(([k, m]) => `<span class="chip ${r.method === k ? 'on' : ''}" data-v="${k}">${m.label}</span>`).join('')}</div>
    <div class="fl">Ajuster (minutes, pour suivre ta mosquée)</div>
    <div class="form">${PRAYERS.map(([k, l]) => `<div class="fld half"><div class="fl" style="margin-top:4px">${l}</div><input class="inp" type="number" data-off="${k}" value="${r.offsets[k] || 0}"></div>`).join('')}</div>
    <button class="btn gold wide" style="margin-top:16px" id="pok">Enregistrer</button>`, el => {
    el.querySelector('#pm').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) el.querySelectorAll('#pm .chip').forEach(x => x.classList.toggle('on', x === c)); });
    el.querySelector('#pgeo').addEventListener('click', () => {
      if (!navigator.geolocation) return toast('Position indisponible');
      navigator.geolocation.getCurrentPosition(p => { el.querySelector('#plat').value = p.coords.latitude.toFixed(4); el.querySelector('#plng').value = p.coords.longitude.toFixed(4); el.querySelector('#pcity').value = 'Ma position'; toast('Position trouvée'); }, () => toast('Autorise la localisation pour cette app'));
    });
    el.querySelector('#pok').addEventListener('click', () => {
      S.update(s => {
        const rr = s.religion; rr.loc = { city: el.querySelector('#pcity').value, lat: +el.querySelector('#plat').value || 48.8566, lng: +el.querySelector('#plng').value || 2.3522 };
        rr.method = el.querySelector('#pm .chip.on')?.dataset.v || 'UOIF';
        el.querySelectorAll('[data-off]').forEach(i => rr.offsets[i.dataset.off] = +i.value || 0);
      });
      closeSheet(); after();
    });
  });
}

export default {
  id: 'religion',
  quick: [['Dhikr', 'star', () => { location.hash = '#religion'; }]],
  search(q) {
    const r = R(), res = [];
    NAMES99.forEach(([a, t, f], i) => { if ((t + ' ' + f).toLowerCase().includes(q)) res.push({ title: `${t} — ${f}`, meta: `nom n° ${i + 1}` }); });
    r.surahs.forEach(x => { const s = SURAHS[x.n - 1]; if (s.tr.toLowerCase().includes(q)) res.push({ title: s.tr, meta: 'sourate à apprendre' }); });
    return res.slice(0, 8);
  },
  render(el) {
    R();
    const again = () => this.render(el);
    const p = prayersOn(S.today()), n = PRAYERS.filter(([k]) => p[k]).length, streak = prayerStreak();
    const dow = (new Date().getDay() + 6) % 7, mon = S.addDays(S.today(), -6);
    const week = Array.from({ length: 7 }, (_, i) => { const d = S.addDays(mon, i), q = prayersOn(d), c = PRAYERS.filter(([k]) => q[k]).length; return `<div><i class="${c === 5 ? 'f' : c ? 'h' : ''}" style="${c && c < 5 ? `background:linear-gradient(90deg,var(--gold) ${c * 20}%,rgba(255,255,255,.08) ${c * 20}%)` : ''}"></i>${i === 6 ? 'Auj.' : fmtDate(d, { weekday: 'short' }).replace('.', '')}</div>`; }).join('');
    el.innerHTML = `
      <header class="top"><div><div class="date">${fmtDate(S.today(), { weekday: 'long', day: 'numeric', month: 'long' })}</div><h1 class="hello">Religion</h1></div>
        <button class="icon-btn" data-psettings aria-label="Réglages des prières">${ic('gear')}</button></header>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('moon')}</span>Prières du jour</div><span class="count">${n}/5 · ${esc(R().loc.city)}</span></div>
        ${prayersHTML()}
        <div class="weekp">${week}</div>
        <div class="streak">${ic('fire')}<span>Série : <b>${streak} jour${streak > 1 ? 's' : ''}</b> avec les 5 prières</span></div>
      </section>
      ${names99Card()}
      ${quranCard()}
      ${dhikrCard()}
      ${fastCard()}
      ${surahsCard()}`;
    bindPrayers(el, again);
    el.querySelector('[data-psettings]').addEventListener('click', () => prayerSettings(again));
    el.querySelectorAll('[data-nm]').forEach(b => b.addEventListener('click', () => { const i = (nameView ?? nameOfDay().idx) + +b.dataset.nm; if (i >= 0 && i < 99) { nameView = i; again(); } }));
    el.querySelectorAll('[data-learn]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.learn; S.update(s => { const l = s.religion.names.learned; if (l.includes(i)) l.splice(l.indexOf(i), 1); else { l.push(i); } }); if (R().names.learned.includes(i)) toast('Nom appris ✓'); again(); }));
    el.querySelector('[data-nquiz]').addEventListener('click', namesQuiz);
    el.querySelector('[data-qsurah]').addEventListener('click', () => chooseSurah(again));
    el.querySelector('[data-qresume]').addEventListener('click', () => resumeQuran(again));
    el.querySelectorAll('[data-dk]').forEach(b => b.addEventListener('click', () => { S.update(s => s.religion.dhikr.cur = b.dataset.dk); again(); }));
    el.querySelector('[data-tap]').addEventListener('click', () => {
      S.update(s => { const d = s.religion.dhikr; const c = d.counts[S.today()] = d.counts[S.today()] || {}; c[d.cur] = (c[d.cur] || 0) + 1; });
      const d = R().dhikr, c = d.counts[S.today()][d.cur]; navigator.vibrate && navigator.vibrate(c % d.target === 0 ? [60, 60, 60] : 8);
      const inR = c % d.target || d.target; el.querySelector('#dc').textContent = inR; el.querySelector('#dring').style.strokeDashoffset = 295 - 295 * inR / d.target;
      if (c % d.target === 0) { toast(`${d.target} ✓`); setTimeout(again, 400); }
    });
    el.querySelector('[data-dreset]').addEventListener('click', () => { if (confirm('Remettre ce compteur à 0 pour aujourd\'hui ?')) { S.update(s => { const c = s.religion.dhikr.counts[S.today()]; if (c) c[s.religion.dhikr.cur] = 0; }); again(); } });
    el.querySelector('[data-dtarget]').addEventListener('click', () => { S.update(s => { const t = s.religion.dhikr.target; s.religion.dhikr.target = t === 33 ? 100 : t === 100 ? 99 : 33; }); again(); });
    el.querySelectorAll('[data-fd]').forEach(b => b.addEventListener('click', () => { const d = b.dataset.fd; S.update(s => { const f = s.religion.fast.days; f[d] = f[d] === 'fast' ? undefined : 'fast'; if (!f[d]) delete f[d]; }); again(); }));
    el.querySelector('[data-mkfix]')?.addEventListener('click', () => { const f = R().fast; formSheet({ title: 'Corriger mes jours', fields: [
      { name: 'to', label: 'Jours à rattraper ajoutés à la main', type: 'number', value: f.toMakeUp, half: true }, { name: 'done', label: 'Jours déjà rattrapés', type: 'number', value: f.madeUp, half: true }],
      onSubmit: d => { S.update(s => { s.religion.fast.toMakeUp = Math.max(0, Math.round(+d.to || 0)); s.religion.fast.madeUp = Math.max(0, Math.round(+d.done || 0)); }); toast('Corrigé ✓'); again(); } }); });
    el.querySelectorAll('[data-mk]').forEach(b => b.addEventListener('click', () => { S.update(s => { const f = s.religion.fast; if (b.dataset.mk === '+') f.toMakeUp++; else f.madeUp++; }); again(); }));
    el.querySelectorAll('[data-sf]').forEach(b => b.addEventListener('click', () => { sFilter = b.dataset.sf; again(); }));
    el.querySelector('[data-sadd]').addEventListener('click', () => chooseSurah(again, true));
    el.querySelectorAll('[data-sedit]').forEach(b => b.addEventListener('click', () => editSurah(+b.dataset.sedit, again)));
  },
};
