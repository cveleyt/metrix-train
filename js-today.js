/* MetriX Train: what today is about: done or not, training days, usual food. Classic script, shares one global scope with the other app files. Load order matters. */
'use strict';
/* ---------- today ---------- */
function usualFor(slot) {
  const since = kAdd(todayKey(), -60), cnt = {};
  Object.keys(food).filter(k => k >= since && k < todayKey()).forEach(k => dayFood(k).forEach(e => {
    if (mealOf(e) !== slot || !e.name) return; const n = e.name.trim().toLowerCase();
    const c = cnt[n] || (cnt[n] = { n: 0, e: null }); c.n++; if (!c.e || e.t > c.e.t) c.e = e;
  }));
  const best = Object.values(cnt).filter(c => c.n >= 2).sort((a, b) => b.n - a.n || b.e.t - a.e.t)[0];
  return best ? best.e : null;
}
const SVG_CK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function doneToday() { const k = todayKey(); return sortedDesc().find(s => dkey(s.finishedAt) === k) || null; }
function tdays() { const s = settings.tdays; if (Array.isArray(s) && s.length) return s; const n = DAYS.length; return n <= 3 ? [1, 3, 5] : n === 4 ? [1, 2, 4, 5] : n === 5 ? [1, 2, 3, 4, 5] : n === 6 ? [1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4, 5, 6]; }

/* ---------- fuel ---------- */
function fuelK() { return (view && view.name === 'fuel' && view.params && view.params.k) || todayKey(); }
function tOnDay(k) { const tk = todayKey(); return k === tk ? Date.now() : kDate(k).getTime() + (Date.now() - kDate(tk).getTime()); }

