import * as S from '../store.js';
import { ic, esc, fmtDate, chk, toast } from '../ui.js';
import { prayersHTML, bindPrayers, prayersOn, isPaused, prayerStreak, PRAYERS } from './religion.js';
import { tasksFor, overdue, toggleTask, editTaskFrom } from './planning.js';
import { addAppointment } from './maison.js';
import { habits, habitDone, habitsStripHTML, bindHabits } from './objectifs.js';

const SEC = { ecole: 'École', religion: 'Religion', langues: 'Langues', sport: 'Sport', finances: 'Finances', sante: 'Santé', business: 'Business', maison: 'Maison', perso: 'Perso' };

// Petits blocs fournis par d'autres sections (chargés à la demande, sans bloquer l'écran)
async function extra(mod, fn) { try { const m = await import(`./${mod}.js`); return m[fn] ? m[fn]() : null; } catch { return null; } }

function rdvLabel(a) {
  const td = S.today();
  if (a.date === td) return (a.time || '') >= '18:00' ? 'Ce soir' : "Auj.";
  if (a.date === S.addDays(td, 1)) return 'Demain';
  return fmtDate(a.date, { weekday: 'short' }).replace('.', '');
}

export default {
  id: 'aujourdhui',
  quick: [],
  search() { return []; },
  render(el, ctx) {
    const again = () => this.render(el, ctx);
    const st = S.get(), td = S.today(), hr = new Date().getHours();
    const paused = isPaused();
    // Tâches du jour : en retard + aujourd'hui
    const late = overdue();
    const todayT = tasksFor(td);
    const list = [...late, ...todayT].sort((a, b) => (a.done - b.done) || ((a.time || '99').localeCompare(b.time || '99')));
    const nt = todayT.filter(t => t.done).length, totT = todayT.length + late.length;
    const np = PRAYERS.filter(([k]) => prayersOn(td)[k]).length;
    const hs = habits(), nh = hs.filter(h => habitDone(h)).length;
    const appts = (st.appointments || []).filter(a => a.date >= td).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
    const apptsToday = appts.filter(a => a.date === td).length;
    const denom = (paused ? 0 : 5) + totT + hs.length;
    const pct = denom ? Math.round(((paused ? 0 : np) + nt + nh) / denom * 100) : 0;
    const month = td.slice(0, 7), doneMonth = st.tasks.filter(t => t.done && (t.doneAt || '').startsWith(month)).length;
    const streak = prayerStreak();

    const rows = list.slice(0, 6).map(t => {
      const isLate = !t.done && t.date < td;
      return `<div class="row ${t.done ? 'done' : ''}" data-t="${t.id}">${chk(t.done)}<div class="tx"><div class="tt">${esc(t.title)}</div><div class="meta"><span class="prio ${t.priority || 'm'}"></span><span class="tag">${SEC[t.section] || 'Perso'}</span>${isLate ? `<span class="late">En retard${t.postponed ? ` · reportée ${t.postponed} fois` : ''}</span>` : t.time ? `<span>${t.time}</span>` : ''}</div></div></div>`;
    }).join('');

    el.innerHTML = `
      <header class="top">
        <div><div class="date">${fmtDate(td, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 class="hello">${hr < 18 && hr > 4 ? 'Bonjour' : 'Bonsoir'}${st.settings.name ? ` <span>${esc(st.settings.name)}</span>` : ''}</h1></div>
        <div style="display:flex;gap:8px">
          <button class="icon-btn" data-search aria-label="Rechercher">${ic('search')}</button>
          <button class="icon-btn" data-go="reglages" aria-label="Réglages">${ic('gear')}</button>
        </div>
      </header>

      <section class="card">
        <div class="summary">
          <div class="ring"><svg viewBox="0 0 96 96"><circle class="bg" cx="48" cy="48" r="42"/><circle class="fg" id="ringfg" cx="48" cy="48" r="42"/></svg>
            <div class="val"><div><b>${pct}%</b><small>journée</small></div></div></div>
          <div class="stats">
            <div class="stat" data-go="planning"><div class="n">${nt}<i>/${totT}</i></div><div class="l">Tâches</div></div>
            <div class="stat" data-go="religion"><div class="n">${paused ? '–' : np}<i>${paused ? '' : '/5'}</i></div><div class="l">Prières</div></div>
            <div class="stat" data-go="objectifs"><div class="n">${nh}<i>/${hs.length}</i></div><div class="l">Habitudes</div></div>
            <div class="stat" data-go="maison"><div class="n">${apptsToday}</div><div class="l">Rendez-vous</div></div>
          </div>
        </div>
        <div class="streak">${ic('fire')}<span>Série de prières : <b>${streak} jour${streak > 1 ? 's' : ''}</b> · ${doneMonth} tâche${doneMonth > 1 ? 's' : ''} faite${doneMonth > 1 ? 's' : ''} ce mois</span></div>
      </section>

      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('moon')}</span>Prières du jour</div><span class="count">${paused ? 'en pause' : np + '/5'}</span></div>
        ${prayersHTML()}
      </section>

      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic s">${ic('list')}</span>Tâches du jour</div><span class="link" data-go="planning">Tout voir ›</span></div>
        ${rows || `<div class="empty small">Aucune tâche aujourd'hui. Touche + pour en ajouter une.</div>`}
        ${list.length > 6 ? `<div class="more-l" data-go="planning">+ ${list.length - 6} autre${list.length - 6 > 1 ? 's' : ''}</div>` : ''}
      </section>

      <section class="card" id="revcard">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('book')}</span>Révision du jour</div><span class="count" id="revcount"></span></div>
        <div id="revbody"><div class="empty small">Chargement…</div></div>
        <div id="wordday"></div>
      </section>

      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic s">${ic('sun')}</span>Habitudes</div><span class="count">${nh}/${hs.length}</span></div>
        ${habitsStripHTML()}
      </section>

      <section class="card">
        <div class="card-h"><div class="card-t"><span class="ic">${ic('cal')}</span>Rendez-vous</div><span class="link" data-go="maison">Agenda ›</span></div>
        ${appts.slice(0, 3).map((a, i) => `<div class="rdv" data-rdvx="${a.id}"><div class="h"><b>${a.time || '–'}</b><small>${rdvLabel(a)}</small></div><div class="bar ${i % 2 ? 's' : ''}"></div><div><div class="tt">${esc(a.title)}</div><div class="pl">${esc([SEC[a.section] || 'Maison / Admin', a.place].filter(Boolean).join(' · '))}</div></div></div>`).join('')
          || `<div class="empty small">Aucun rendez-vous à venir.</div>`}
      </section>
      <div id="cyclemini"></div>`;

    // Animation de l'anneau
    requestAnimationFrame(() => setTimeout(() => { const r = el.querySelector('#ringfg'); if (r) r.style.strokeDashoffset = 264 - 264 * pct / 100; }, 60));

    bindPrayers(el, again);
    bindHabits(el, again);
    el.querySelectorAll('[data-rdvx]').forEach(r => r.addEventListener('click', () => addAppointment({}, r.dataset.rdvx)));
    el.querySelectorAll('[data-t]').forEach(r => r.addEventListener('click', e => {
      if (e.target.closest('.chk')) { toggleTask(r.dataset.t); if (S.get().tasks.find(x => x.id === r.dataset.t)?.done) toast('Bien joué ✓'); again(); }
      else editTaskFrom(r.dataset.t, again);
    }));

    // Blocs des autres sections
    extra('ecole', 'reviewToday').then(rv => {
      const b = el.querySelector('#revbody'); if (!b) return;
      if (rv && rv.item) {
        el.querySelector('#revcount').textContent = `${rv.count} notion${rv.count > 1 ? 's' : ''}`;
        b.innerHTML = `<div class="rev"><div class="big"><div class="sub">${esc(rv.item.sub)}</div><div class="ti">${esc(rv.item.title)}</div><div class="de">${esc(rv.item.meta || '')}</div></div><button class="btn gold" data-go="ecole/revision">Teste-moi</button></div>`;
      } else b.innerHTML = `<div class="empty small">Aucune notion à réviser. Ajoute tes notions dans École.</div>`;
    });
    extra('langues', 'wordOfDay').then(w => {
      const b = el.querySelector('#wordday'); if (!b || !w) return;
      b.innerHTML = `<div class="wordday" data-go="langues"><div><div class="lt">Mot du jour · ${esc(w.lang)}${w.tr ? ` · <i>${esc(w.tr)}</i>` : ''}</div><div class="fr">${esc(w.fr)}</div></div><div class="ar ${w.rtl ? '' : 'lat'}" ${w.rtl ? 'dir="rtl"' : ''}>${esc(w.word)}</div></div>`;
    });
    if (!st.settings.hideCycleOnToday) extra('sante', 'cycleMini').then(c => {
      const b = el.querySelector('#cyclemini'); if (!b || !c) return;
      b.outerHTML = `<section class="card" data-go="sante/cycle"><div class="card-h"><div class="card-t"><span class="ic s">${ic('drop')}</span>Mon cycle</div><span class="count">${esc(c.right || '')}</span></div><div class="muted p">${esc(c.text)}</div></section>`;
    });
  },
};
