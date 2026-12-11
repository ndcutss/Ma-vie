import * as S from '../store.js';
import { ic, esc, formSheet, openSheet, closeSheet, toast, fmtDate, fmtMoney, askDelete, historySheet } from '../ui.js';
import { ensureFinances } from './finances.js';

const NETS = [['IG', 'Instagram'], ['TT', 'TikTok'], ['SC', 'Snapchat'], ['FB', 'Facebook'], ['YT', 'YouTube']];
const PST = [['contacte', 'Contacté', 'p'], ['repondu', 'A répondu', ''], ['interesse', 'Intéressé', 'c'], ['client', 'Client', 'c'], ['perdu', 'Pas intéressé', '']];
const OST = [['new', 'Nouvelle', 'p'], ['doing', 'En cours', 'c'], ['delivered', 'À encaisser', 'a'], ['done', 'Terminée', '']];
const B = () => S.ensure('business', () => ({
  name: 'NDCUTS',
  steps: ['Définir mes prestations et mes prix', 'Créer le logo et les comptes réseaux', 'Publier 3 fois par semaine pendant 1 mois', 'Trouver mes 10 premiers clients', 'Créer un portfolio (avant / après)', 'Mettre en place le paiement', 'Créer un devis type', 'Demander des avis à mes clients', 'Lancer une offre de parrainage'].map(t => ({ id: S.uid(), t, done: false })),
  posts: [], weekGoal: { IG: 3, TT: 2 }, followers: [], prospects: [], orders: [], clients: [],
}));
let showAllSteps = false, again = () => {};
const initials = s => { const w = (s || '?').trim().split(/\s+/); return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase(); };
const monday = d => S.addDays(d, -((new Date(d + 'T12:00:00').getDay() + 6) % 7));
const ensureClient = (st, name, via) => { if (name && !st.business.clients.some(c => c.name.toLowerCase() === name.toLowerCase())) st.business.clients.push({ id: S.uid(), name, via: via || '', since: S.today() }); };

function editPost(id, preset = {}) {
  const p = id ? B().posts.find(x => x.id === id) : { net: 'IG', date: S.today(), title: '', done: false, ...preset };
  formSheet({ title: id ? 'Modifier le post' : 'Nouveau post', fields: [
    { name: 'net', label: 'Réseau', type: 'chips', options: NETS, value: p.net }, { name: 'title', label: 'Sujet', value: p.title, placeholder: 'Ex. : Avant / après' },
    { name: 'date', label: 'Date', type: 'date', value: p.date, half: true }, { name: 'done', label: 'Statut', type: 'chips', options: [['0', 'Prévu'], ['1', 'Publié']], value: p.done ? '1' : '0', half: true }],
    onSubmit: d => { const v = { ...d, done: d.done === '1' }; S.update(st => { if (id) Object.assign(st.business.posts.find(x => x.id === id), v); else st.business.posts.push({ id: S.uid(), ...v }); }); again(); },
    onDelete: id ? () => { S.update(st => st.business.posts = st.business.posts.filter(x => x.id !== id)); again(); } : null });
}
function editProspect(id) {
  const p = id ? B().prospects.find(x => x.id === id) : { name: '', via: 'Instagram', date: S.today(), status: 'contacte', note: '' };
  formSheet({ title: id ? p.name : 'Nouveau prospect', fields: [
    { name: 'name', label: 'Nom', value: p.name }, { name: 'via', label: 'Contacté via', value: p.via, half: true }, { name: 'date', label: 'Le', type: 'date', value: p.date, half: true },
    { name: 'status', label: 'Où on en est', type: 'chips', options: PST.map(s => [s[0], s[1]]), value: p.status }, { name: 'note', label: 'Note', value: p.note, placeholder: 'Ex. : attend mes tarifs' }],
    onSubmit: d => { if (!d.name.trim()) return false; S.update(st => { if (id) { const x = st.business.prospects.find(k => k.id === id); if (x.status !== d.status) d.date = S.today(); Object.assign(x, d); } else st.business.prospects.push({ id: S.uid(), ...d }); if (d.status === 'client') ensureClient(st, d.name.trim(), d.via); }); if (d.status === 'client') toast('Nouveau client 🎉'); again(); },
    onDelete: id ? () => { S.update(st => st.business.prospects = st.business.prospects.filter(x => x.id !== id)); again(); } : null });
}
function editOrder(id) {
  const o = id ? B().orders.find(x => x.id === id) : { client: '', title: '', amount: '', date: S.today(), due: '', status: 'new' };
  formSheet({ title: id ? 'Commande · ' + o.client : 'Nouvelle commande', fields: [
    { name: 'client', label: 'Client', value: o.client }, { name: 'title', label: 'Prestation', value: o.title, placeholder: 'Ce qui est commandé' },
    { name: 'amount', label: 'Prix (€)', type: 'number', value: o.amount, half: true }, { name: 'due', label: 'À rendre le', type: 'date', value: o.due, half: true },
    { name: 'status', label: 'Statut', type: 'chips', options: OST.map(s => [s[0], s[1]]), value: o.status }],
    onSubmit: d => {
      if (!d.client.trim()) { toast('Indique le client'); return false; }
      const v = { ...d, client: d.client.trim(), amount: +String(d.amount).replace(',', '.') || 0 };
      ensureFinances();
      S.update(st => {
        const x = id ? st.business.orders.find(k => k.id === id) : null;
        if (v.status === 'delivered' && (!x || x.status !== 'delivered')) v.delivered = S.today();
        if (v.status === 'done' && (!x || x.status !== 'done')) v.paidDate = S.today();
        if (x) Object.assign(x, v); else st.business.orders.push({ id: S.uid(), ...v });
        ensureClient(st, v.client);
        if (v.status === 'done' && (!x || !x.inFinances) && v.amount) { st.finances?.ops?.push({ id: S.uid(), type: 'rev', amount: v.amount, label: `NDCUTS · ${v.client}`, date: S.today() }); (x || st.business.orders.at(-1)).inFinances = true; }
      });
      if (v.status === 'done') toast(`Encaissé ${fmtMoney(v.amount)} ✓`); again();
    },
    onDelete: id ? () => { S.update(st => st.business.orders = st.business.orders.filter(x => x.id !== id)); again(); } : null });
}
function editClient(id) {
  const c = B().clients.find(x => x.id === id);
  formSheet({ title: c.name, fields: [{ name: 'name', label: 'Nom', value: c.name }, { name: 'via', label: 'Venu(e) via', value: c.via }, { name: 'note', label: 'Notes', type: 'textarea', value: c.note || '' }],
    onSubmit: d => { S.update(st => Object.assign(st.business.clients.find(x => x.id === id), d)); again(); },
    onDelete: () => { S.update(st => st.business.clients = st.business.clients.filter(x => x.id !== id)); again(); } });
}
function stepsSheet() {
  const b = B();
  openSheet(`<div class="fh"><span data-close>Fermer</span><b>Étapes de ${esc(b.name)}</b><span></span></div>
    ${b.steps.map((s, i) => `<div class="sitem" data-st="${s.id}"><span class="num" style="${s.done ? 'background:var(--gold);color:#1a1408' : ''}">${s.done ? '✓' : i + 1}</span><div class="tx"><div class="tt" style="${s.done ? 'opacity:.55;text-decoration:line-through' : ''}">${esc(s.t)}</div></div><span class="xbtn" data-stedit="${s.id}">${ic('edit')}</span><span class="xbtn" data-stdel="${s.id}">${ic('trash')}</span></div>`).join('')}
    <div class="form" style="margin-top:10px"><input class="inp" id="newst" placeholder="Nouvelle étape…"><button class="btn gold wide" id="addst" style="margin-top:8px">Ajouter l'étape</button></div>`, el => {
    el.querySelectorAll('[data-st]').forEach(r => r.addEventListener('click', e => { const id = r.dataset.st; const stp = B().steps.find(k => k.id === id);
      if (e.target.closest('[data-stdel]')) { askDelete(stp.t, () => { S.update(st => st.business.steps = st.business.steps.filter(x => x.id !== id)); again(); stepsSheet(); }, stepsSheet); return; }
      if (e.target.closest('[data-stedit]')) { formSheet({ title: 'Modifier l\'étape', fields: [{ name: 't', label: 'Étape', value: stp.t }], onSubmit: d => { if (!d.t.trim()) return false; S.update(st => st.business.steps.find(k => k.id === id).t = d.t.trim()); again(); setTimeout(stepsSheet, 260); }, onDelete: () => { S.update(st => st.business.steps = st.business.steps.filter(x => x.id !== id)); again(); }, delLabel: stp.t }); return; }
      S.update(st => { const x = st.business.steps.find(k => k.id === id); x.done = !x.done; }); again(); stepsSheet(); }));
    el.querySelector('#addst').addEventListener('click', () => { const v = el.querySelector('#newst').value.trim(); if (!v) return; S.update(st => st.business.steps.push({ id: S.uid(), t: v, done: false })); again(); stepsSheet(); });
  });
}

export default {
  id: 'business',
  quick: [['Commande', 'brief', () => editOrder(null)], ['Post', 'star', () => editPost(null)], ['Prospect', 'user', () => editProspect(null)]],
  search(q) {
    const b = B(), r = [];
    b.clients.forEach(c => { if (c.name.toLowerCase().includes(q)) r.push({ title: c.name, meta: 'client NDCUTS' }); });
    b.orders.forEach(o => { if ((o.client + ' ' + o.title).toLowerCase().includes(q)) r.push({ title: `${o.client} · ${o.title || 'commande'}`, meta: (OST.find(s => s[0] === o.status) || OST[0])[1] }); });
    b.prospects.forEach(p => { if (p.name.toLowerCase().includes(q)) r.push({ title: p.name, meta: 'prospect' }); });
    return r.slice(0, 8);
  },
  render(el) {
    again = () => this.render(el);
    const b = B(), td = S.today(), mon = monday(td);
    const done = b.steps.filter(s => s.done).length, pct = b.steps.length ? Math.round(done / b.steps.length * 100) : 0;
    const firstTodo = b.steps.findIndex(s => !s.done);
    const visible = showAllSteps ? b.steps : b.steps.filter((s, i) => i >= Math.max(0, firstTodo - 2) && i <= firstTodo + 1);
    // À consulter aujourd'hui
    const todo = [];
    const newO = b.orders.filter(o => o.status === 'new'); if (newO.length) todo.push(['r', `${newO.length} nouvelle${newO.length > 1 ? 's' : ''} commande${newO.length > 1 ? 's' : ''} à confirmer`, newO.map(o => o.client).join(', '), 'orders']);
    const unpaid = b.orders.filter(o => o.status === 'delivered'); if (unpaid.length) todo.push(['r', `${unpaid.length} commande${unpaid.length > 1 ? 's' : ''} livrée${unpaid.length > 1 ? 's' : ''}, pas encore payée${unpaid.length > 1 ? 's' : ''}`, unpaid.map(o => `${o.client}${o.delivered ? ' · depuis ' + Math.max(0, S.daysBetween(o.delivered, td)) + ' j' : ''}`).join(', '), 'orders']);
    const dueSoon = b.orders.filter(o => o.status === 'doing' && o.due && o.due <= S.addDays(td, 1)); if (dueSoon.length) todo.push(['r', `${dueSoon.length} commande${dueSoon.length > 1 ? 's' : ''} à rendre ${dueSoon.some(o => o.due < td) ? '(en retard)' : 'bientôt'}`, dueSoon.map(o => `${o.client} · ${fmtDate(o.due)}`).join(', '), 'orders']);
    const postsT = b.posts.filter(p => p.date === td && !p.done); postsT.forEach(p => todo.push(['g', `Post prévu aujourd'hui sur ${(NETS.find(n => n[0] === p.net) || NETS[0])[1]}`, `« ${p.title || 'sans titre'} » · pas encore publié`, 'post:' + p.id]));
    const relance = b.prospects.filter(p => ['contacte', 'interesse'].includes(p.status) && S.daysBetween(p.date, td) >= 5); if (relance.length) todo.push(['s', `${relance.length} prospect${relance.length > 1 ? 's' : ''} à relancer`, 'Contactés il y a plus de 5 jours', 'prospects']);
    // réseaux
    const wk = b.posts.filter(p => p.done && p.date >= mon && p.date <= S.addDays(mon, 6));
    const fol = b.followers.at(-1), folPrev = b.followers.filter(f => f.date < td.slice(0, 7) + '-01').at(-1);
    let pstreak = 0; for (let i = 1; i < 52; i++) { const m = S.addDays(mon, -7 * i); if (b.posts.filter(p => p.done && p.date >= m && p.date <= S.addDays(m, 6)).length >= 3) pstreak++; else break; }
    // entonnoir
    const P = b.prospects, rep = P.filter(p => ['repondu', 'interesse', 'client'].includes(p.status)).length, int = P.filter(p => ['interesse', 'client'].includes(p.status)).length, cl = b.clients.length;
    const mx = Math.max(1, P.length, cl);
    const paidMonth = b.orders.filter(o => o.status === 'done' && (o.paidDate || '').startsWith(td.slice(0, 7))).reduce((a, o) => a + (+o.amount || 0), 0);
    const ordersAct = b.orders.filter(o => o.status !== 'done').sort((a, b2) => OST.findIndex(s => s[0] === a.status) - OST.findIndex(s => s[0] === b2.status));
    const clientInfo = c => { const os = b.orders.filter(o => o.client.toLowerCase() === c.name.toLowerCase()); return { n: os.length, last: os.map(o => o.date).sort().at(-1) }; };

    el.innerHTML = `
      <header class="top"><div><div class="date">Business / Projets</div><h1 class="hello">Mes projets</h1></div>
        <button class="icon-btn" data-search aria-label="Rechercher">${ic('search')}</button></header>
      <section class="card">
        <div class="brand"><div class="lo">${esc(initials(b.name))}</div><div><div class="tt">${esc(b.name)}</div><div class="mt">Mon projet · ${done} étape${done > 1 ? 's' : ''} sur ${b.steps.length}</div></div><div class="pc"><b>${pct} %</b><small>avancement</small></div></div>
        <div class="pbar" style="height:8px;border-radius:8px;background:rgba(255,255,255,.06);overflow:hidden;margin:14px 0 4px"><i style="display:block;height:100%;width:${pct}%;border-radius:8px;background:linear-gradient(90deg,#e2c992,#b8965a)"></i></div>
        <div class="steps" style="margin-top:12px">
          ${visible.map(s => { const i = b.steps.indexOf(s); return `<div class="stp ${s.done ? 'd' : i === firstTodo ? 'n' : ''}" data-step="${s.id}"><i></i>${esc(s.t)}${i === firstTodo ? '<b>en cours</b>' : ''}</div>`; }).join('')}
          <div class="mini2" data-allsteps>${showAllSteps ? 'Réduire' : `Voir les ${b.steps.length} étapes`} · Modifier</div>
        </div>
      </section>
      <section class="card todo">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('bulb')}</span>À consulter aujourd'hui</div><span class="count">${todo.length}</span></div>
        ${todo.map(t => `<div class="tdi" data-todo="${t[3]}"><span class="dot ${t[0]}"></span><div class="tx"><div class="tt">${esc(t[1])}</div><div class="mt">${esc(t[2])}</div></div><span class="link">›</span></div>`).join('') || '<div class="empty small">Rien d\'urgent. C\'est le moment de publier ou de prospecter ✨</div>'}
      </section>
      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic s">${ic('star')}</span>Mes réseaux</div><span class="link" data-addpost>+ Post</span></div>
        <div class="soc">
          ${Object.entries(b.weekGoal).map(([n, g]) => { const c = wk.filter(p => p.net === n).length; return `<div class="sc ${c >= g ? 'g' : ''}" data-wgoal="${n}"><div class="nm">${(NETS.find(x => x[0] === n) || [, n])[1]}</div><b>${c}/${g}</b><small>posts cette semaine</small></div>`; }).join('')}
          <div class="sc" data-fol><div class="nm">Abonnés</div><b>${fol ? fol.n : '–'}</b><small>${fol && folPrev ? `${fol.n - folPrev.n >= 0 ? '+' : ''}${fol.n - folPrev.n} ce mois` : 'toucher pour noter'}</small></div>
        </div>
        <div class="cal7">${Array.from({ length: 7 }, (_, i) => { const d = S.addDays(mon, i), ps = b.posts.filter(p => p.date === d); return `<div data-cday="${d}">${['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'][i]}${ps.length ? ps.slice(0, 2).map(p => `<span class="${p.done ? 'p' : 'pl'} ${d === td ? 't' : ''}" data-post="${p.id}">${p.net}</span>`).join('') : '<span>—</span>'}</div>`; }).join('')}</div>
        <div class="mini2"><span class="link gold-t" data-allposts>Tous mes posts ›</span> · Plein : publié · pointillés : prévu${pstreak ? ` · série : ${pstreak} semaine${pstreak > 1 ? 's' : ''} avec au moins 3 posts` : ''}</div>
      </section>
      <section class="card" id="prospects">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('user')}</span>Recherche de clients</div><span class="link" data-addpros>+ Prospect</span></div>
        <div class="funnel">
          <div class="fu"><span class="lb">Contactés</span><div class="br"><i style="width:${Math.max(8, P.length / mx * 100)}%">${P.length}</i></div></div>
          <div class="fu"><span class="lb">Ont répondu</span><div class="br"><i style="width:${Math.max(8, rep / mx * 100)}%">${rep}</i></div></div>
          <div class="fu"><span class="lb">Intéressés</span><div class="br"><i style="width:${Math.max(8, int / mx * 100)}%">${int}</i></div></div>
          <div class="fu g"><span class="lb">Devenus clients</span><div class="br"><i style="width:${Math.max(8, cl / mx * 100)}%">${cl}</i></div></div>
        </div>
        <div style="margin-top:12px">${P.filter(p => !['client', 'perdu'].includes(p.status)).sort((a, c) => a.date.localeCompare(c.date)).map(p => { const late = S.daysBetween(p.date, td) >= 5 && p.status !== 'repondu'; const s = late ? ['', 'À relancer', 'p'] : PST.find(x => x[0] === p.status); return `<div class="prs" data-pros="${p.id}"><div class="tx"><div class="tt">${esc(p.name)}</div><div class="mt">${esc(PST.find(x => x[0] === p.status)[1])} ${p.via ? 'via ' + esc(p.via) : ''} le ${fmtDate(p.date, { day: 'numeric', month: 'short' })}${p.note ? ' · ' + esc(p.note) : ''}</div></div><span class="st ${s[2]}">${s[1]}</span></div>`; }).join('') || '<div class="muted small">Ajoute les personnes que tu contactes pour suivre tes relances.</div>'}${P.length ? `<div class="mini2" style="margin-top:10px"><span class="link gold-t" data-allpros>Tous mes prospects (${P.length}) ›</span></div>` : ''}</div>
      </section>
      <section class="card" id="orders">
        <div class="card-h"><div class="card-t"><span class="ic s">${ic('brief')}</span>Commandes</div><span class="link" data-addord>+ Commande</span></div>
        <div class="kan">${OST.map(([k, l], i) => `<div class="${i === 0 ? 'r' : i === 1 ? 'g' : ''}"><b>${b.orders.filter(o => o.status === k).length}</b><small>${k === 'delivered' ? 'Livrée, à encaisser' : k === 'done' ? 'Terminées' : l}</small></div>`).join('')}</div>
        ${ordersAct.map(o => { const s = OST.find(x => x[0] === o.status); const mt = o.status === 'new' ? `Reçue ${o.date === td ? "aujourd'hui" : 'le ' + fmtDate(o.date, { day: 'numeric', month: 'short' })} · à confirmer` : o.status === 'doing' ? (o.due ? `À rendre le ${fmtDate(o.due, { day: 'numeric', month: 'short' })}` : 'En cours') : `Livrée le ${fmtDate(o.delivered || o.date, { day: 'numeric', month: 'short' })}`;
          return `<div class="od" data-ord="${o.id}"><div class="av">${esc(initials(o.client))}</div><div class="tx"><div class="tt">${esc(o.client)}</div><div class="mt">${esc((o.title ? o.title + ' · ' : '') + mt)}</div></div><div class="r"><div class="am">${fmtMoney(o.amount)}</div><span class="st ${s[2]}">${s[1]}</span></div></div>`; }).join('') || '<div class="muted small">Aucune commande en cours.</div>'}
        <div class="tot" style="display:flex;justify-content:space-between;margin-top:12px;padding-top:12px;border-top:1px solid var(--line);font-size:13px;color:var(--muted)"><span>Encaissé en ${new Date().toLocaleDateString('fr-FR', { month: 'long' })}</span><b style="color:var(--gold);font-size:17px">${fmtMoney(paidMonth)}</b></div>
        <div class="muted small" style="margin-top:6px">Une commande « Terminée » est ajoutée à tes revenus dans Finances.${b.orders.length ? ` <span class="link gold-t" data-allord>Toutes les commandes (${b.orders.length}) ›</span>` : ''}</div>
      </section>
      <section class="card full">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('heart')}</span>Mes clients</div><span class="count">${cl} client${cl > 1 ? 's' : ''} · ${b.clients.filter(c => clientInfo(c).n >= 2).length} fidèle${b.clients.filter(c => clientInfo(c).n >= 2).length > 1 ? 's' : ''}</span></div>
        ${b.clients.map(c => { const k = clientInfo(c); return `<div class="od" data-cli="${c.id}"><div class="av">${esc(initials(c.name))}</div><div class="tx"><div class="tt">${esc(c.name)}</div><div class="mt">${k.n} commande${k.n > 1 ? 's' : ''}${k.last ? ' · dernière le ' + fmtDate(k.last, { day: 'numeric', month: 'short' }) : ''}${c.via ? ' · via ' + esc(c.via) : ''}</div></div><span class="st ${k.n >= 2 ? 'c' : 'a'}">${k.n >= 2 ? 'Fidèle' : 'Nouvelle'}</span></div>`; }).join('') || '<div class="muted small">Tes clients apparaîtront ici automatiquement.</div>'}
      </section>`;
    const $ = (s, f) => el.querySelectorAll(s).forEach(x => x.addEventListener('click', f));
    $('[data-step]', e => { const id = e.currentTarget.dataset.step; S.update(st => { const x = st.business.steps.find(k => k.id === id); x.done = !x.done; }); again(); });
    $('[data-allsteps]', () => { if (showAllSteps) { showAllSteps = false; again(); } else { showAllSteps = true; again(); stepsSheet(); } });
    $('[data-todo]', e => { const t = e.currentTarget.dataset.todo; if (t.startsWith('post:')) editPost(t.slice(5)); else el.querySelector('#' + t)?.scrollIntoView({ behavior: 'smooth' }); });
    $('[data-addpost]', () => editPost(null));
    $('[data-post]', e => { e.stopPropagation(); editPost(e.currentTarget.dataset.post); });
    $('[data-cday]', e => editPost(null, { date: e.currentTarget.dataset.cday }));
    $('[data-wgoal]', e => { const n = e.currentTarget.dataset.wgoal; formSheet({ title: 'Objectif ' + (NETS.find(x => x[0] === n) || [, n])[1], fields: [{ name: 'g', label: 'Posts par semaine (0 pour retirer)', type: 'number', value: b.weekGoal[n] }], onSubmit: d => { S.update(st => { if (+d.g > 0) st.business.weekGoal[n] = +d.g; else delete st.business.weekGoal[n]; }); again(); } }); });
    $('[data-fol]', () => formSheet({ title: 'Mes abonnés', fields: [{ name: 'n', label: 'Nombre d\'abonnés aujourd\'hui', type: 'number', value: fol?.n || '' }, { name: 'net', label: 'Ajouter un réseau à suivre', type: 'chips', options: [['', 'Non'], ...NETS.filter(x => !b.weekGoal[x[0]])], value: '' }],
      onSubmit: d => { S.update(st => { if (+d.n) { st.business.followers = st.business.followers.filter(f => f.date !== td); st.business.followers.push({ date: td, n: +d.n }); } if (d.net) st.business.weekGoal[d.net] = 2; }); again(); } }));
    $('[data-addpros]', () => editProspect(null));
    $('[data-pros]', e => editProspect(e.currentTarget.dataset.pros));
    $('[data-addord]', () => editOrder(null));
    $('[data-ord]', e => editOrder(e.currentTarget.dataset.ord));
    $('[data-cli]', e => editClient(e.currentTarget.dataset.cli));
    $('[data-allposts]', () => historySheet('Tous mes posts', [...B().posts].sort((a, c) => c.date.localeCompare(a.date)).map(p => ({ id: p.id, t: p.title || (NETS.find(x => x[0] === p.net) || [, p.net])[1], m: `${(NETS.find(x => x[0] === p.net) || [, p.net])[1]} · ${fmtDate(p.date)}`, r: p.done ? 'Publié' : 'Prévu' })), editPost, 'Aucun post pour le moment.'));
    $('[data-allpros]', () => historySheet('Tous mes prospects', [...B().prospects].sort((a, c) => c.date.localeCompare(a.date)).map(p => ({ id: p.id, t: p.name, m: `${p.via ? 'via ' + p.via + ' · ' : ''}${fmtDate(p.date)}`, r: (PST.find(x => x[0] === p.status) || [, ''])[1] })), editProspect));
    $('[data-allord]', () => historySheet('Toutes les commandes', [...B().orders].sort((a, c) => (c.date || '').localeCompare(a.date || '')).map(o => ({ id: o.id, t: o.client + (o.title ? ' · ' + o.title : ''), m: fmtDate(o.date), r: fmtMoney(o.amount) + ' · ' + (OST.find(x => x[0] === o.status) || [, ''])[1] })), editOrder));
  },
};
