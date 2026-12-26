/* MetriX Train: History: trends, calendar, week, day and session views, program info. Classic script, shares one global scope with the other app files. Load order matters. */
'use strict';
/* ---------- daily performance ---------- */
const dkey = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const kDate = k => { const [y, m, d] = k.split('-'); return new Date(+y, +m - 1, +d); };
const kAdd = (k, n) => { const d = kDate(k); d.setDate(d.getDate() + n); return dkey(d); };
let hist = { nq: '', mw: 0, bw: 0, pose: 'front', mode: 'review', logm: 'cal', range: 8, ex: null, metric: 'top', y: new Date().getFullYear(), m: new Date().getMonth(), wk: null, sel: null };
const SC_DEF = { workout: true, steps: true, sleep: true, protein: true, kcal: false, macros: false };
const scoreCfg = () => Object.assign({}, SC_DEF, settings.score || {});
function dayInfo(k) {
  const g = settings.goals, d = daily[k] || {}, f = foodTot(k), ss = sessions.filter(s => dkey(s.finishedAt) === k), sc = scoreCfg();
  const logged = ss.length || d.steps != null || d.sleep != null || d.weight != null || hasPro(k);
  const t = [];
  if (sc.workout && (ss.length || (k === todayKey() && active))) t.push(['Workout', ss.length > 0]);
  if (sc.steps) t.push(['Steps', d.steps != null && metV(d.steps, g.steps)]);
  if (sc.sleep) t.push(['Sleep', d.sleep != null && metV(d.sleep, g.sleep)]);
  if (sc.protein && g.protein > 0) t.push(['Protein', metV(f.p, g.protein)]);
  if (sc.kcal && g.calories > 0) t.push(['Energy', f.kcal > 0 && Math.abs(f.kcal - g.calories) <= 0.1 * g.calories]);
  if (sc.macros) {
    if (g.carbs > 0) t.push(['Carbs', f.c > 0 && Math.abs(f.c - g.carbs) <= 0.1 * g.carbs]);
    if (g.fat > 0) t.push(['Fat', f.f > 0 && f.f >= Math.floor(fatR(g)[0] * 0.95) && f.f <= Math.ceil(fatR(g)[1] * 1.05)]);
    if (g.fiber > 0) t.push(['Fiber', metV(f.fi, g.fiber)]);
  }
  return { k, d, f, ss, logged, hit: t.filter(x => x[1]).length, of: t.length, t };
}
const mondayOf = k => { const d = kDate(k), w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return dkey(d); };


function chart(points, labels) {
  const W = 320, H = 150, L = 38, R = 10, T = 14, B = 24;
  const mn = Math.min(...points), mx = Math.max(...points);
  const lo = mn === mx ? mn - 1 : mn, hi = mn === mx ? mx + 1 : mx;
  const x = i => L + (points.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (points.length - 1));
  const y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const pl = points.map((v, i) => x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Progress chart">
  <line x1="${L}" y1="${y(lo)}" x2="${W - R}" y2="${y(lo)}" style="stroke:var(--line2)"/>
  <polyline points="${pl}" fill="none" style="stroke:var(--move)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
  ${points.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3.5" style="fill:var(--move)"/>`).join('')}
  <text x="${L - 6}" y="${y(hi) + 4}" text-anchor="end" style="fill:var(--dim)" font-size="11">${rnd(mx)}</text>
  <text x="${L - 6}" y="${y(lo) + 4}" text-anchor="end" style="fill:var(--dim)" font-size="11">${rnd(mn)}</text>
  <text x="${L}" y="${H - 6}" style="fill:var(--dim)" font-size="11">${esc(labels[0])}</text>
  <text x="${W - R}" y="${H - 6}" text-anchor="end" style="fill:var(--dim)" font-size="11">${esc(labels[labels.length - 1])}</text></svg>`;
}


/* Exercise sheet: one exercise's best, trend, recent sessions and note. Opened by tapping an exercise name. */
