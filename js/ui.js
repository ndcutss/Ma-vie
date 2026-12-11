// Petits outils d'interface partagés par toutes les sections.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const ICONS = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  lang: '<path d="M4 5h8M8 3v2M6 5c0 4 3 7 6 8M10 5c-1 4-4 7-6 8"/><path d="M13 21l4-9 4 9M14.5 18h5"/>',
  sport: '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10z"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>',
  heart: '<path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1z"/>',
  brief: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  house: '<path d="M4 21V9l8-6 8 6v12"/><path d="M9 21v-6h6v6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  run: '<circle cx="14" cy="4" r="2"/><path d="M6 20l4-6 3 2v5M10 14l1-5 4 3 3-1M8 9l3-2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  euro: '<path d="M17 6a7 7 0 1 0 0 12M4 10h9M4 14h9"/>',
  fire: '<path d="M12 2s5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 1-3.5S9 11 11 11c0-4 1-9 1-9z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chart: '<path d="M3 20h18M6 16V9M11 16V5M16 16v-5"/>',
  star: '<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h12L22 7H6.5"/>',
  doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  spk: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
};
export const ic = (k, cls = '') => `<svg viewBox="0 0 24 24" class="${cls}">${ICONS[k] || ''}</svg>`;

// Carte avec en-tête
export const card = ({ title, icon = 'star', silver = false, right = '', body = '', cls = '' }) => `
  <section class="card ${cls}">
    ${title ? `<div class="card-h"><div class="card-t"><span class="ic ${silver ? 's' : ''}">${ic(icon)}</span>${title}</div>${right}</div>` : ''}
    ${body}
  </section>`;

export const fmtDate = (s, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  s ? new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', opts) : '';
export const fmtMoney = n => (Number(n) || 0).toLocaleString('fr-FR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';

// ---------- Feuille (bottom sheet) ----------
let sheetEl, scrimEl;
export function initSheet() {
  scrimEl = document.getElementById('scrim');
  sheetEl = document.getElementById('sheet');
  scrimEl.addEventListener('click', closeSheet);
}
export function openSheet(html, onMount) {
  sheetEl.innerHTML = `<div class="grab"></div>${html}`;
  document.body.classList.add('sheet-open');
  sheetEl.scrollTop = 0;
  sheetEl.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeSheet));
  onMount && onMount(sheetEl);
}
export function closeSheet() { document.body.classList.remove('sheet-open'); }

// ---------- Formulaires ----------
// fields: [{name,label,type:'text'|'textarea'|'date'|'time'|'number'|'chips'|'select', options:[[value,label]], value, placeholder, half}]
export function formSheet(opts) {
  const { title, fields, submit = 'Enregistrer', onSubmit, onDelete } = opts;
  const delLabel = opts.delLabel ?? fields.find(f => ['title', 'name', 'label', 'what', 'client', 't', 'fr', 'text'].includes(f.name) && f.value)?.value;
  const f = fields.map(fd => {
    const v = fd.value ?? '';
    let input;
    if (fd.type === 'textarea') input = `<textarea class="inp" name="${fd.name}" placeholder="${esc(fd.placeholder || '')}">${esc(v)}</textarea>`;
    else if (fd.type === 'chips') input = `<div class="chips one" data-name="${fd.name}">${fd.options.map(([val, lab]) => `<span class="chip ${String(val) === String(v) ? 'on' : ''}" data-v="${esc(val)}">${esc(lab)}</span>`).join('')}</div>`;
    else if (fd.type === 'multi') input = `<div class="chips multi" data-name="${fd.name}">${fd.options.map(([val, lab]) => `<span class="chip ${(v || []).includes(val) ? 'on' : ''}" data-v="${esc(val)}">${esc(lab)}</span>`).join('')}</div>`;
    else if (fd.type === 'select') input = `<select class="inp" name="${fd.name}">${fd.options.map(([val, lab]) => `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(lab)}</option>`).join('')}</select>`;
    else input = `<input class="inp" name="${fd.name}" type="${fd.type || 'text'}" value="${esc(v)}" placeholder="${esc(fd.placeholder || '')}" ${fd.type === 'number' ? 'inputmode="decimal" step="any"' : ''}>`;
    return `<div class="fld ${fd.half ? 'half' : ''}">${fd.label ? `<div class="fl">${esc(fd.label)}</div>` : ''}${input}</div>`;
  }).join('');
  openSheet(`
    <div class="fh"><span data-close>Annuler</span><b>${esc(title)}</b><span class="save gold-t">OK</span></div>
    <form class="form">${f}
      <button class="btn gold wide" type="submit">${esc(submit)}</button>
      ${onDelete ? `<button class="btn danger wide" type="button" data-del>${ic('trash')} Supprimer</button>` : ''}
    </form>`, el => {
    const form = el.querySelector('form');
    el.querySelectorAll('.chips').forEach(c => c.addEventListener('click', e => {
      const ch = e.target.closest('.chip'); if (!ch) return;
      if (c.classList.contains('one')) c.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === ch));
      else ch.classList.toggle('on');
    }));
    const doSubmit = e => {
      e && e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      el.querySelectorAll('.chips.one').forEach(c => { const on = c.querySelector('.chip.on'); data[c.dataset.name] = on ? on.dataset.v : ''; });
      el.querySelectorAll('.chips.multi').forEach(c => { data[c.dataset.name] = [...c.querySelectorAll('.chip.on')].map(x => x.dataset.v); });
      if (onSubmit(data) !== false) closeSheet();
    };
    form.addEventListener('submit', doSubmit);
    el.querySelector('.save').addEventListener('click', doSubmit);
    const del = el.querySelector('[data-del]');
    if (del) del.addEventListener('click', () => askDelete(delLabel ? String(delLabel).slice(0, 60) : '', () => { onDelete(); toast('Supprimé'); }, () => formSheet(opts)));
    const first = form.querySelector('input[type=text],textarea');
    if (first && !first.value) setTimeout(() => first.focus(), 350);
  });
}

// ---------- Confirmation avant de supprimer ----------
// onNo : rouvrir la fiche précédente (sinon on ferme simplement).
export function askDelete(what, onYes, onNo) {
  openSheet(`
    <div class="confirm">
      <div class="cf-ic">${ic('trash')}</div>
      <div class="cf-t">Supprimer ${what ? `« ${esc(what)} »` : 'cet élément'} ?</div>
      <div class="cf-d">Cette action est définitive.</div>
      <button class="btn danger-full wide" data-yes>Oui, supprimer</button>
      <button class="btn ghost wide" data-no>Non, garder</button>
    </div>`, el => {
    el.querySelector('[data-yes]').addEventListener('click', () => { closeSheet(); onYes(); });
    el.querySelector('[data-no]').addEventListener('click', () => { if (onNo) onNo(); else closeSheet(); });
  });
}

// ---------- Liste « Tout voir » pour retrouver et corriger une ancienne saisie ----------
// rows: [{ id, t (titre), m (détail), r (à droite) }] ; onPick(id) ouvre la fiche de modification.
export function historySheet(title, rows, onPick, emptyTxt = 'Rien pour le moment.') {
  openSheet(`<div class="fh"><span data-close>Fermer</span><b>${esc(title)}</b><span></span></div>
    <div class="edhint" style="margin:0 0 10px">${ic('edit')} Touche une ligne pour la modifier ou la supprimer</div>
    ${rows.map(x => `<div class="sitem hrow" data-hid="${esc(x.id)}"><div class="tx"><div class="tt">${esc(x.t)}</div>${x.m ? `<div class="mt">${esc(x.m)}</div>` : ''}</div>${x.r ? `<span class="hr-r">${esc(x.r)}</span>` : ''}<span class="xbtn">${ic('edit')}</span></div>`).join('') || `<div class="empty small">${esc(emptyTxt)}</div>`}`,
    el => el.querySelectorAll('[data-hid]').forEach(b => b.addEventListener('click', () => { closeSheet(); setTimeout(() => onPick(b.dataset.hid), 260); })));
}

// ---------- Toast ----------
let toastT;
export function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200);
}

// ---------- Divers ----------
export const ring = (pct, size = 96, stroke = 7, label = '') => {
  const r = size / 2 - stroke, c = 2 * Math.PI * r, off = c - c * Math.max(0, Math.min(1, pct));
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}" style="width:${size}px;height:${size}px">
    <circle class="bg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}"/>
    <circle class="fgc" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" stroke-dasharray="${c}" stroke-dashoffset="${off}"/></svg>
    <div class="val">${label}</div></div>`;
};
export const bar = (pct, cls = '') => `<div class="pbar ${cls}"><i style="width:${Math.round(Math.max(0, Math.min(1, pct)) * 100)}%"></i></div>`;
export const empty = (txt, btn = '') => `<div class="empty">${esc(txt)}${btn}</div>`;
export const chk = (on) => `<div class="chk ${on ? 'on' : ''}">${ic('check')}</div>`;

// Courbe simple : pts = [[label, valeur], ...]
export function lineChart(pts, { w = 320, h = 110, fmt = v => v } = {}) {
  if (pts.length < 2) return `<div class="empty small">Ajoute au moins 2 mesures pour voir la courbe.</div>`;
  const ys = pts.map(p => p[1]), mn = Math.min(...ys), mx = Math.max(...ys), pad = (mx - mn) * .2 || 1;
  const lo = mn - pad, hi = mx + pad, X = i => 14 + i * (w - 28) / (pts.length - 1), Y = v => 10 + (h - 32) * (1 - (v - lo) / (hi - lo));
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('');
  const step = Math.ceil(pts.length / 6);
  return `<svg class="lc" viewBox="0 0 ${w} ${h}">
    ${[0, 1, 2].map(k => `<line class="gl" x1="0" x2="${w}" y1="${10 + k * (h - 32) / 2}" y2="${10 + k * (h - 32) / 2}"/>`).join('')}
    <path class="ar2" d="${d}L${X(pts.length - 1)},${h - 22}L${X(0)},${h - 22}Z"/><path class="ln" d="${d}"/>
    ${pts.map((p, i) => (i % step === 0 || i === pts.length - 1) ? `<circle cx="${X(i)}" cy="${Y(p[1])}" r="${i === pts.length - 1 ? 3.5 : 2.2}"/><text x="${X(i)}" y="${h - 6}" text-anchor="middle">${p[0]}</text>` : '').join('')}
    <text x="${X(pts.length - 1)}" y="${Y(ys.at(-1)) - 8}" text-anchor="end" style="fill:var(--gold);font-size:10px">${fmt(ys.at(-1))}</text>
  </svg>`;
}
