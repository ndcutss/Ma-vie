import * as S from '../store.js';
import { ic, esc, formSheet, openSheet, closeSheet, toast, fmtDate, fmtMoney, bar, askDelete } from '../ui.js';

const KIND = { need: 'Besoins', want: 'Envies', save: 'Épargne et dons' };
const F = () => S.ensure('finances', () => ({
  cats: [
    { id: 'courses', name: 'Courses', budget: 300, kind: 'need' }, { id: 'transport', name: 'Transport', budget: 75, kind: 'need' },
    { id: 'factures', name: 'Logement et factures', budget: 0, kind: 'need' }, { id: 'sorties', name: 'Sorties et restos', budget: 100, kind: 'want' },
    { id: 'abos', name: 'Abonnements', budget: 60, kind: 'want' }, { id: 'shopping', name: 'Shopping', budget: 150, kind: 'want' },
    { id: 'sadaqa', name: 'Sadaqa / dons', budget: 20, kind: 'save' }, { id: 'autres', name: 'Autres', budget: 100, kind: 'need' },
  ],
  ops: [], savings: [{ id: 'urgence', title: "Fonds d'urgence", saved: 0, target: 1000, log: [] }], subs: [], wishes: [], payFirst: 10,
}));
export const ensureFinances = () => F();
let month = null, again = () => {};
const cur = () => month || S.today().slice(0, 7);
const catOf = id => F().cats.find(c => c.id === id) || { name: 'Autres', kind: 'need' };
const eur = n => fmtMoney(Math.round(n * 100) / 100);
const monthLabel = (m, o = { month: 'long', year: 'numeric' }) => { const s = new Date(m + '-15T12:00:00').toLocaleDateString('fr-FR', o); return s[0].toUpperCase() + s.slice(1); };
const shiftMonth = (m, n) => { const d = new Date(m + '-15T12:00:00'); d.setMonth(d.getMonth() + n); return S.iso(d).slice(0, 7); };

// Les abonnements sont ajoutés automatiquement aux dépenses le jour du prélèvement
function applySubs() {
  const td = S.today(), m = td.slice(0, 7), day = +td.slice(8);
  const f = F(); const add = [];
  f.subs.forEach(s => { if ((s.period || 'month') === 'month' && +s.day <= day && !f.ops.some(o => o.sub === s.id && o.date.startsWith(m))) add.push({ id: S.uid(), type: 'dep', amount: +s.amount, cat: 'abos', label: s.title, date: `${m}-${String(Math.min(+s.day, 28)).padStart(2, '0')}`, sub: s.id }); });
  if (add.length) S.update(st => st.finances.ops.push(...add));
}

export function addOp(type = 'dep', id = null) {
  const f = F(), o = id ? f.ops.find(x => x.id === id) : { type, amount: '', cat: type === 'dep' ? 'courses' : '', label: '', date: S.today() };
  const isDep = o.type === 'dep';
  formSheet({
    title: id ? 'Modifier' : isDep ? 'Nouvelle dépense' : 'Nouveau revenu',
    submit: 'Enregistrer',
    fields: [
      { name: 'type', label: 'Type', type: 'chips', options: [['dep', 'Dépense'], ['rev', 'Revenu']], value: o.type },
      { name: 'amount', label: 'Montant (€)', type: 'number', value: o.amount, placeholder: '0,00' },
      { name: 'label', label: 'Libellé', value: o.label, placeholder: isDep ? 'Ex. : Supermarché' : 'Ex. : Job étudiant' },
      { name: 'cat', label: 'Catégorie (dépense)', type: 'chips', options: f.cats.map(c => [c.id, c.name]), value: o.cat },
      { name: 'date', label: 'Date', type: 'date', value: o.date },
    ],
    onSubmit: d => {
      const amount = Math.abs(+String(d.amount).replace(',', '.'));
      if (!amount) { toast('Indique un montant'); return false; }
      const v = { type: d.type, amount, label: d.label.trim() || (d.type === 'rev' ? 'Revenu' : catOf(d.cat).name), cat: d.type === 'dep' ? (d.cat || 'autres') : '', date: d.date || S.today() };
      S.update(st => { if (id) Object.assign(st.finances.ops.find(x => x.id === id), v); else st.finances.ops.push({ id: S.uid(), ...v }); });
      if (!id && v.type === 'rev') toast(`Revenu ajouté · pense à mettre ${eur(amount * F().payFirst / 100)} de côté`);
      else { const c = catOf(v.cat), sp = spentIn(v.cat, v.date.slice(0, 7)); toast(c.budget && sp > c.budget ? `Attention : ${c.name} dépasse le budget` : 'Enregistré'); }
      again();
    },
    onDelete: id ? () => { S.update(st => st.finances.ops = st.finances.ops.filter(x => x.id !== id)); again(); } : null,
  });
}
const opsIn = m => F().ops.filter(o => o.date.startsWith(m));
const spentIn = (cat, m) => opsIn(m).filter(o => o.type === 'dep' && o.cat === cat).reduce((a, o) => a + o.amount, 0);
const savedIn = m => F().savings.reduce((a, s) => a + (s.log || []).filter(l => l.date.startsWith(m)).reduce((b, l) => b + l.amount, 0), 0);

function putAside(preset) {
  const f = F();
  formSheet({ title: 'Mettre de côté', submit: 'Mettre de côté', fields: [
    { name: 'goal', label: 'Vers', type: 'chips', options: f.savings.map(s => [s.id, s.title]), value: f.savings[0]?.id },
    { name: 'amount', label: 'Montant (€)', type: 'number', value: preset ? Math.round(preset) : '' }],
    onSubmit: d => { const a = +String(d.amount).replace(',', '.'); if (!a || !d.goal) return false;
      S.update(st => { const s = st.finances.savings.find(x => x.id === d.goal); s.saved = Math.round((s.saved + a) * 100) / 100; (s.log = s.log || []).push({ date: S.today(), amount: a }); });
      toast(`${eur(a)} mis de côté ✓`); again(); } });
}
function editSaving(id) {
  const s = id ? F().savings.find(x => x.id === id) : { title: '', saved: 0, target: '' };
  formSheet({ title: id ? s.title : 'Nouvel objectif d\'épargne', fields: [
    { name: 'title', label: 'Objectif', value: s.title, placeholder: 'Ex. : Voyage, permis…' },
    { name: 'target', label: 'Montant visé (€)', type: 'number', value: s.target, half: true }, { name: 'saved', label: 'Déjà de côté (€)', type: 'number', value: s.saved, half: true }],
    onSubmit: d => { if (!d.title.trim() || !+d.target) return false; S.update(st => { const v = { title: d.title.trim(), target: +d.target, saved: +d.saved || 0 }; if (id) Object.assign(st.finances.savings.find(x => x.id === id), v); else st.finances.savings.push({ id: S.uid(), log: [], ...v }); }); again(); },
    onDelete: id ? () => { S.update(st => st.finances.savings = st.finances.savings.filter(x => x.id !== id)); again(); } : null });
}
function editSub(id) {
  const s = id ? F().subs.find(x => x.id === id) : { title: '', amount: '', day: 1, check: false };
  formSheet({ title: id ? s.title : 'Nouvel abonnement', fields: [
    { name: 'title', label: 'Nom', value: s.title }, { name: 'amount', label: 'Montant par mois (€)', type: 'number', value: s.amount, half: true },
    { name: 'day', label: 'Prélevé le (jour)', type: 'number', value: s.day, half: true },
    { name: 'check', label: 'À vérifier ou résilier ?', type: 'chips', options: [['0', 'Non'], ['1', 'Oui']], value: s.check ? '1' : '0' }],
    onSubmit: d => { if (!d.title.trim() || !+d.amount) return false; const v = { title: d.title.trim(), amount: +String(d.amount).replace(',', '.'), day: Math.min(31, Math.max(1, +d.day || 1)), check: d.check === '1' };
      S.update(st => { if (id) Object.assign(st.finances.subs.find(x => x.id === id), v); else st.finances.subs.push({ id: S.uid(), ...v }); }); again(); },
    onDelete: id ? () => { S.update(st => st.finances.subs = st.finances.subs.filter(x => x.id !== id)); again(); } : null });
}
function editCats() {
  const f = F();
  openSheet(`<div class="fh"><span data-close>Annuler</span><b>Budgets du mois</b><span class="save gold-t" data-csave>OK</span></div>
    <p class="muted p" style="margin-bottom:10px">Montant prévu par mois pour chaque catégorie.</p>
    ${f.cats.map(c => `<div class="fld" style="display:flex;align-items:center;gap:6px;margin-bottom:8px"><input class="inp" data-cn="${c.id}" value="${esc(c.name)}" style="flex:1"><input class="inp" data-cb="${c.id}" type="number" inputmode="decimal" value="${c.budget}" style="width:74px"><select class="inp" data-ck="${c.id}" style="width:96px">${Object.entries(KIND).map(([k, l]) => `<option value="${k}" ${c.kind === k ? 'selected' : ''}>${l.split(' ')[0]}</option>`).join('')}</select>${c.id !== 'autres' ? `<span class="xbtn" data-cdel="${c.id}">${ic('trash')}</span>` : '<span class="xbtn"></span>'}</div>`).join('')}
    <button class="btn ghost wide" data-cadd>+ Catégorie</button>
    <button class="btn gold wide" data-csave style="margin-top:10px">Enregistrer</button>`, el => {
    const save = () => { S.update(st => st.finances.cats.forEach(c => { c.name = el.querySelector(`[data-cn="${c.id}"]`).value.trim() || c.name; c.budget = +el.querySelector(`[data-cb="${c.id}"]`).value || 0; c.kind = el.querySelector(`[data-ck="${c.id}"]`).value; })); closeSheet(); again(); };
    el.querySelectorAll('[data-csave]').forEach(b => b.addEventListener('click', save));
    el.querySelectorAll('[data-cdel]').forEach(b => b.addEventListener('click', () => { const id = b.dataset.cdel, c = F().cats.find(x => x.id === id), n = F().ops.filter(o => o.cat === id).length;
      askDelete('la catégorie ' + c.name, () => { S.update(st => { st.finances.cats = st.finances.cats.filter(x => x.id !== id); st.finances.ops.forEach(o => { if (o.cat === id) o.cat = 'autres'; }); }); toast(n ? `Catégorie supprimée · ${n} opération${n > 1 ? 's' : ''} rangée${n > 1 ? 's' : ''} dans Autres` : 'Catégorie supprimée'); again(); setTimeout(editCats, 300); }, editCats); }));
    el.querySelector('[data-cadd]').addEventListener('click', () => { S.update(st => st.finances.cats.push({ id: S.uid(), name: 'Nouvelle catégorie', budget: 0, kind: 'want' })); editCats(); });
  });
}
function allOps() {
  const list = [...opsIn(cur())].sort((a, b) => b.date.localeCompare(a.date));
  openSheet(`<div class="fh"><span data-close>Fermer</span><b>${monthLabel(cur())}</b><span></span></div>
    ${list.map(o => `<div class="sitem" data-op="${o.id}"><span class="num">${o.type === 'rev' ? '+' : '−'}</span><div class="tx"><div class="tt">${esc(o.label)}</div><div class="mt">${o.type === 'rev' ? 'Revenu' : esc(catOf(o.cat).name)} · ${fmtDate(o.date)}</div></div><span style="${o.type === 'rev' ? 'color:var(--gold)' : ''}">${o.type === 'rev' ? '+ ' : '− '}${eur(o.amount)}</span></div>`).join('') || '<div class="empty small">Aucune opération ce mois.</div>'}`,
    el => el.querySelectorAll('[data-op]').forEach(b => b.addEventListener('click', () => { closeSheet(); setTimeout(() => addOp(null, b.dataset.op), 260); })));
}

export default {
  id: 'finances',
  addOp,
  quick: [['Dépense', 'euro', () => addOp('dep')], ['Revenu', 'wallet', () => addOp('rev')], ['Envie', 'star', () => addWish()]],
  search(q) { return F().ops.filter(o => (o.label + ' ' + catOf(o.cat).name).toLowerCase().includes(q)).slice(-10).map(o => ({ title: `${o.label} · ${o.type === 'rev' ? '+' : '−'}${eur(o.amount)}`, meta: fmtDate(o.date) })); },
  render(el) {
    again = () => this.render(el);
    applySubs();
    const f = F(), m = cur(), td = S.today(), isNow = m === td.slice(0, 7);
    const ops = opsIn(m), dep = ops.filter(o => o.type === 'dep').reduce((a, o) => a + o.amount, 0), rev = ops.filter(o => o.type === 'rev').reduce((a, o) => a + o.amount, 0);
    const budget = f.cats.reduce((a, c) => a + (+c.budget || 0), 0), left = budget - dep;
    const dim = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate(), daysLeft = isNow ? dim - +td.slice(8) + 1 : dim;
    const pct = budget ? Math.min(1, dep / budget) : 0;
    // alertes
    const alerts = [];
    const over = f.cats.map(c => ({ c, sp: spentIn(c.id, m) })).filter(x => x.c.budget && x.sp > x.c.budget);
    over.forEach(({ c, sp }) => { const d = sp - c.budget; const donor = f.cats.filter(k => k.id !== c.id && k.budget - spentIn(k.id, m) >= d && k.kind !== 'save').sort((a, b) => (b.budget - spentIn(b.id, m)) - (a.budget - spentIn(a.id, m)))[0];
      alerts.push(`<div class="al w"><span class="e">${ic('fire')}</span><div><b>${esc(c.name)} : budget dépassé de ${eur(d)}.</b><small>${donor ? `Je retire ${eur(d)} de « ${esc(donor.name)} » pour équilibrer ? <span class="link" data-bal="${c.id}:${donor.id}:${Math.ceil(d)}">Oui, équilibrer</span>` : 'Ralentis sur cette catégorie jusqu\'à la fin du mois.'}</small></div></div>`); });
    const lastRev = ops.filter(o => o.type === 'rev').sort((a, b) => b.date.localeCompare(a.date))[0], toSave = rev * f.payFirst / 100, saved = savedIn(m);
    if (lastRev && saved < toSave - .5) alerts.push(`<div class="al"><span class="e">${ic('star')}</span><div><b>Revenu reçu le ${fmtDate(lastRev.date, { day: 'numeric', month: 'short' })} : mets ${f.payFirst} % de côté dès maintenant.</b><small>${eur(toSave - saved)} vers « ${esc(f.savings[0]?.title || 'Épargne')} », avant de dépenser. <span class="link" data-aside="${Math.round(toSave - saved)}">Mettre de côté</span></small></div></div>`);
    if (isNow && budget && daysLeft > 0 && left > 0 && dep / Math.max(1, +td.slice(8)) * dim > budget * 1.05) alerts.push(`<div class="al w"><span class="e">${ic('chart')}</span><div><b>À ce rythme, tu dépasseras ton budget ce mois-ci.</b><small>Essaie de rester sous ${eur(left / daysLeft)} par jour.</small></div></div>`);
    // 50/30/20
    const byKind = k => ops.filter(o => o.type === 'dep' && catOf(o.cat).kind === k).reduce((a, o) => a + o.amount, 0);
    const nd = byKind('need'), wt = byKind('want'), sv = byKind('save') + saved, tot = nd + wt + sv;
    const P = v => tot ? Math.round(v / tot * 100) : 0;
    // envies
    const now = Date.now();
    const wishes = f.wishes.map(w => { const h = (now - new Date(w.added).getTime()) / 36e5; return { ...w, h }; });
    const subsTot = f.subs.reduce((a, s) => a + (+s.amount || 0), 0);
    const recent = [...ops].sort((a, b) => b.date.localeCompare(a.date) || 0).slice(0, 4);
    const nextSub = s => { const d = +td.slice(8); const dt = new Date(+td.slice(0, 4), +td.slice(5, 7) - 1 + (s.day < d ? 1 : 0), Math.min(s.day, 28)); return s.day === d ? "aujourd'hui" : fmtDate(S.iso(dt), { day: 'numeric', month: 'short' }); };

    el.innerHTML = `
      <header class="top"><div><div class="date">Finances</div><h1 class="hello">Mon budget</h1></div>
        <button class="icon-btn" data-search aria-label="Rechercher">${ic('search')}</button></header>
      <div class="months full"><span data-m="-1">‹ ${monthLabel(shiftMonth(m, -1), { month: 'short' })}</span><b>${monthLabel(m)}</b><span data-m="1">${monthLabel(shiftMonth(m, 1), { month: 'short' })} ›</span></div>
      <section class="card">
        <div class="bal">
          <div class="ring big"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg2" cx="60" cy="60" r="52" style="stroke-dashoffset:${327 - 327 * pct};${dep > budget ? 'stroke:#c98f80' : ''}"/></svg>
            <div class="val"><div><small>dépensé</small><b>${eur(Math.round(dep))}</b><small>sur ${eur(budget)}</small></div></div></div>
          <div class="tx"><div class="sub">${left >= 0 ? 'Il te reste' : 'Dépassement'}</div><div class="big" style="${left < 0 ? 'color:#d9a898' : ''}">${eur(Math.abs(left))}</div>
            <div class="de">${isNow && left > 0 ? `soit <b>${eur(Math.floor(left / daysLeft))} par jour</b><br>jusqu'au ${dim} ${monthLabel(m, { month: 'long' }).toLowerCase()}` : isNow ? 'Réduis les envies jusqu\'à la fin du mois' : ''}</div></div>
        </div>
        <div class="io"><div class="p"><small>Revenus du mois</small><b>+ ${eur(rev)}</b></div><div><small>Dépenses du mois</small><b>− ${eur(dep)}</b></div></div>
        <div class="row2" style="margin-top:12px"><button class="btn ghost" data-add="dep">− Dépense</button><button class="btn ghost" data-add="rev">+ Revenu</button></div>
      </section>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('star')}</span>Mieux gérer mon argent</div><span class="count">ce mois</span></div>
        ${alerts.join('') || `<div class="al"><span class="e">${ic('check')}</span><div><b>Tout est sous contrôle.</b><small>Aucune catégorie dépassée. Continue comme ça.</small></div></div>`}
        <div class="fl" style="margin-top:16px">Ma répartition (règle 50 / 30 / 20)</div>
        ${tot ? `<div class="r532"><i style="width:${P(nd)}%;background:var(--silver)"></i><i style="width:${P(wt)}%;background:#8d8b87"></i><i style="width:${P(sv)}%;background:var(--gold)"></i></div>
        <div class="leg"><div><b>${P(nd)} %</b>Besoins · cible 50</div><div><b>${P(wt)} %</b>Envies · cible 30</div><div><b style="color:var(--gold)">${P(sv)} %</b>Épargne et dons · cible 20</div></div>` : '<div class="muted small">Ajoute tes dépenses pour voir ta répartition.</div>'}
        <div class="fl" style="margin-top:16px;display:flex;justify-content:space-between"><span>Liste d'envies · 48 h de réflexion</span><span class="link" data-wish>+ Envie</span></div>
        ${wishes.map(w => `<div class="wish" data-wedit="${w.id}"><div class="tx"><div class="tt">${esc(w.title)}</div><div class="mt">${w.h < 48 ? `Ajoutée ${w.h < 24 ? "aujourd'hui" : 'hier'} · encore ${Math.ceil(48 - w.h)} h à attendre` : `Délai passé · tu l'achètes, ou tu renonces ? <span class="link" data-buy="${w.id}">Acheter</span> · <span class="link" data-drop="${w.id}">Renoncer</span>`}</div></div><span class="am">${eur(w.amount)}</span></div>`).join('') || '<div class="muted small">Une envie d\'achat ? Note-la ici et attends 48 h avant de décider.</div>'}
      </section>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic s">${ic('chart')}</span>Budget par catégorie</div><span class="link" data-cats>Modifier</span></div>
        ${f.cats.filter(c => c.budget || spentIn(c.id, m)).map(c => { const sp = spentIn(c.id, m), o = c.budget && sp > c.budget; return `<div class="ct ${o ? 'o' : sp / (c.budget || 1) >= .7 ? 'w' : ''}"><div class="hd"><span>${esc(c.name)}</span><span>${eur(sp).replace(',00', '')} / ${eur(c.budget)}${o ? ' · dépassé' : ''}</span></div>${bar(c.budget ? sp / c.budget : 1)}</div>`; }).join('')}
      </section>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('euro')}</span>Dernières opérations</div><span class="link" data-all>Tout voir ›</span></div>
        ${recent.map(o => `<div class="op" data-op="${o.id}"><div class="ic2">${ic(o.type === 'rev' ? 'wallet' : o.cat === 'courses' ? 'cart' : o.cat === 'transport' ? 'run' : o.cat === 'sadaqa' ? 'heart' : 'euro')}</div><div class="tx"><div class="tt">${esc(o.label)}</div><div class="mt">${o.type === 'rev' ? 'Revenu' : esc(catOf(o.cat).name)} · ${o.date === td ? "aujourd'hui" : fmtDate(o.date, { day: 'numeric', month: 'short' })}</div></div><div class="am ${o.type === 'rev' ? 'p' : ''}">${o.type === 'rev' ? '+' : '−'} ${eur(o.amount)}</div></div>`).join('') || '<div class="empty small">Aucune opération ce mois. Touche + pour ajouter une dépense.</div>'}
      </section>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('target')}</span>Mon épargne</div><span class="link" data-sadd>+ Objectif</span></div>
        ${f.savings.map(s => { const mo = (s.log || []).filter(l => l.date.startsWith(m)).reduce((a, l) => a + l.amount, 0); const avg = (() => { const ls = s.log || []; if (!ls.length) return 0; const months = new Set(ls.map(l => l.date.slice(0, 7))).size; return ls.reduce((a, l) => a + l.amount, 0) / months; })(); const remain = s.target - s.saved; const eta = avg > 0 && remain > 0 ? monthLabel(shiftMonth(td.slice(0, 7), Math.ceil(remain / avg)), { month: 'long', year: 'numeric' }).toLowerCase() : null;
          return `<div class="sv" data-sv="${s.id}"><div class="hd"><div class="tt">${esc(s.title)}</div><div class="v">${eur(s.saved).replace(',00', '')} / ${eur(s.target)}</div></div><div class="mt">${mo ? `+ ${eur(mo)} ce mois` : 'Rien ce mois'}${remain <= 0 ? ' · objectif atteint 🎉' : eta ? ` · objectif atteint vers ${eta}` : ''}</div>${bar(s.saved / s.target)}</div>`; }).join('')}
        <button class="btn ghost wide" data-aside="" style="margin-top:12px">Mettre de côté</button>
      </section>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic s">${ic('cal')}</span>Abonnements</div><span class="link" data-subadd>+ Ajouter</span></div>
        ${f.subs.map(s => `<div class="op" data-sub="${s.id}"><div class="ic2">${ic('clock')}</div><div class="tx"><div class="tt">${esc(s.title)}</div><div class="mt" ${s.check ? 'style="color:#d9a898"' : ''}>${s.check ? `Prélevé le ${s.day} · à vérifier` : `Prochain : ${nextSub(s)}`}</div></div><div class="am">${eur(s.amount)}</div></div>`).join('') || '<div class="muted small">Ajoute tes abonnements : ils seront comptés automatiquement dans tes dépenses le jour du prélèvement.</div>'}
        ${f.subs.length ? `<div class="tot"><span>Total par mois · ${eur(Math.round(subsTot * 12))} par an</span><b>${eur(subsTot)}</b></div>` : ''}
      </section>`;
    const $ = (s, fn) => el.querySelectorAll(s).forEach(b => b.addEventListener('click', fn));
    $('[data-m]', e => { month = shiftMonth(m, +e.currentTarget.dataset.m); if (month === td.slice(0, 7)) month = null; again(); });
    $('[data-add]', e => addOp(e.currentTarget.dataset.add));
    $('[data-op]', e => addOp(null, e.currentTarget.dataset.op));
    $('[data-all]', allOps);
    $('[data-cats]', editCats);
    $('[data-bal]', e => { const [to, from, amt] = e.currentTarget.dataset.bal.split(':'); S.update(st => { st.finances.cats.find(c => c.id === to).budget += +amt; st.finances.cats.find(c => c.id === from).budget -= +amt; }); toast('Budget équilibré ✓'); again(); });
    $('[data-aside]', e => putAside(+e.currentTarget.dataset.aside || 0));
    $('[data-sadd]', () => editSaving(null));
    $('[data-sv]', e => editSaving(e.currentTarget.dataset.sv));
    $('[data-subadd]', () => editSub(null));
    $('[data-sub]', e => editSub(e.currentTarget.dataset.sub));
    $('[data-wish]', () => addWish());
    $('[data-wedit]', e => { if (e.target.closest('[data-buy],[data-drop]')) return; addWish(e.currentTarget.dataset.wedit); });
    $('[data-buy]', e => { const w = F().wishes.find(x => x.id === e.currentTarget.dataset.buy); S.update(st => { st.finances.wishes = st.finances.wishes.filter(x => x.id !== w.id); st.finances.ops.push({ id: S.uid(), type: 'dep', amount: +w.amount, cat: 'shopping', label: w.title, date: S.today() }); }); toast('Achat ajouté aux dépenses'); again(); });
    $('[data-drop]', e => { const w = F().wishes.find(x => x.id === e.currentTarget.dataset.drop); S.update(st => st.finances.wishes = st.finances.wishes.filter(x => x.id !== w.id)); toast(`${eur(w.amount)} économisés 👏`); again(); });
  },
};
function addWish(id = null) {
  const w = id ? F().wishes.find(x => x.id === id) : null;
  formSheet({ title: id ? 'Modifier l\'envie' : 'Nouvelle envie', submit: id ? 'Enregistrer' : 'Attendre 48 h', fields: [{ name: 'title', label: 'Quoi ?', placeholder: 'Ex. : Baskets', value: w?.title || '' }, { name: 'amount', label: 'Prix (€)', type: 'number', value: w?.amount ?? '' }],
    onSubmit: d => { const a = +String(d.amount).replace(',', '.'); if (!d.title.trim() || !a) return false;
      S.update(st => { if (id) Object.assign(st.finances.wishes.find(x => x.id === id), { title: d.title.trim(), amount: a }); else st.finances.wishes.push({ id: S.uid(), title: d.title.trim(), amount: a, added: new Date().toISOString() }); });
      toast(id ? 'Envie modifiée' : 'On en reparle dans 48 h ⏳'); again(); },
    onDelete: id ? () => { S.update(st => st.finances.wishes = st.finances.wishes.filter(x => x.id !== id)); again(); } : null });
}
