/* MetriX Train: the Horizon look. Classic script, shares one global scope with the other app files. Load order matters.
   Horizon is the one look that reacts: the sky follows the clock, a ground of blue rises and brightens with every set, tiles fill
   toward their goal, the rest bar drains, and one light tile marks what matters now. It only reads what is already logged.
   This file turns that state into CSS variables; index.html holds the styles under [data-look=horizon]. Class prefix hz-.
   Colors change only when the state changes, so nothing repaints while the phone is idle. The other looks never run any of it.
   Approved sample: docs/samples/alive-look (palette "Ice"). */
'use strict';
const hzOn = () => lookOf() === 'horizon', HZ = { best: 0, seen: {}, rest: '', quarter: -1 };

/* ---------- colors, mixed in OKLab so the steps look even ---------- */
const hzLin = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4, hzGam = c => c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
function hzLab(h) {
  const [r, g, b] = [1, 3, 5].map(i => hzLin(parseInt(h.slice(i, i + 2), 16) / 255)), l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function hzHex([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return '#' + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(v => Math.round(Math.max(0, Math.min(1, hzGam(Math.max(0, v)))) * 255).toString(16).padStart(2, '0')).join('');
}
/* where t falls between stops [[position, value], ...], as [value before, value after, share] */
function hzAt(st, t) { t = Math.max(st[0][0], Math.min(st[st.length - 1][0], t)); const i = Math.max(1, st.findIndex(s => s[0] >= t)), [a, x] = st[i - 1], [b, y] = st[i]; return [x, y, (t - a) / (b - a || 1)]; }
function hzMix(st, t) { const [x, y, k] = hzAt(st, t), p = hzLab(x), q = hzLab(y); return hzHex(p.map((v, n) => v + (q[n] - v) * k)); }

/* skies by hour: top and bottom of the screen. heat: first set, middle, last set. Light text stays above 4.5 to 1 on all of them */
const HZC = {
  sky: [[0, '#050a16'], [5, '#050a16'], [8, '#17304a'], [12, '#1b3d5c'], [16, '#142c49'], [18.5, '#0a1730'], [21, '#050a16'], [24, '#050a16']],
  sky2: [[0, '#081226'], [5, '#081226'], [8, '#1f4767'], [12, '#22557a'], [16, '#1b4068'], [18.5, '#0f2348'], [21, '#081226'], [24, '#081226']],
  /* how much blue shows low on the screen with no workout: strongest at dawn and before the evening */
  glow: [[0, 0.1], [5, 0.5], [8, 0.8], [12, 0.35], [16, 0.55], [18, 0.85], [21, 0.3], [24, 0.1]],
  heat: [[0, '#143a7c'], [0.5, '#1449ab'], [1, '#1459dc']], acc: [[0, '#dcecff'], [0.5, '#9ccbff'], [1, '#5fabff']],
  deep: '#040a1c', night: '#050b1a', ink: '#04122e', one: '#bcdcff'
};
const hzHeat = (n, of) => hzMix([[0, HZC.heat[0][1]], [1, HZC.heat[2][1]]], of < 2 ? 1 : n / (of - 1));

/* ---------- what is happening, from logged data only ---------- */
const hzHour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
/* usual start: middle of the last ten workouts */
function hzUsual() { const h = sortedDesc().slice(0, 10).map(s => { const d = new Date(s.startedAt); return d.getHours() + d.getMinutes() / 60; }).sort((a, b) => a - b); return h.length ? h[h.length >> 1] : 17; }
const hzDays = k => Math.round((kDate(todayKey()) - kDate(k)) / 864e5), hzAgo = n => n <= 0 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago';
/* the one thing that matters now: [widget, sentence]. A workout in progress, then the workout from 2 hours before to 4 hours after its usual start, then a late weigh-in in the morning, then the target furthest behind */
function hzOne() {
  const k = todayKey(), d = daily[k] || {}, g = settings.goals, h = hzHour(), n = nextWorkout(), day = dayOf(n.dayKey);
  if (active) { const i = active.exercises[open] && wlOp(active.exercises[open]) ? open : wlNext(active, -1), x = active.exercises[i]; return ['train', x ? x.name + ', set ' + (x.sets.findIndex(t => !t.done) + 1) + ' is next' : 'All sets logged. Finish the workout']; }
  if (!doneToday() && !restInfo() && day && Math.abs(h - hzUsual() - 1) <= 3) { const l = sortedDesc().find(s => s.dayKey === n.dayKey); return ['train', day.name + ' is next' + (l ? '. Last done ' + hzAgo(hzDays(dkey(l.finishedAt))) : '')]; }
  const lw = Object.keys(daily).filter(x => daily[x].weight > 0).sort().pop();
  if (h < 11 && lw && hzDays(lw) >= 7) return ['weight', 'Last weigh-in was ' + hzAgo(hzDays(lw))];
  const o = [['protein', g.protein, foodTot(k).p, ' g protein'], ['steps', g.steps, d.steps || 0, ' steps']].filter(q => q[1] > 0 && !metV(q[2], q[1])).sort((a, b) => a[2] / a[1] - b[2] / b[1])[0];
  if (o) return [o[0], o[2] > 0 ? Math.round(o[1] - o[2]).toLocaleString() + o[3] + ' to go today' : 'No ' + o[0] + ' logged yet today'];
  return ['', 'Everything for today is done'];
}
/* share of the goal reached, per widget */
function hzLevel(w) {
  const k = todayKey(), d = daily[k] || {}, g = settings.goals, r = (v, t) => t > 0 ? Math.min(1, (v || 0) / t) : 0;
  if (w === 'train') return active ? doneCount(active) / (totalCount(active) || 1) : doneToday() ? 1 : 0;
  if (w === 'protein') return r(foodTot(k).p, g.protein); if (w === 'steps') return r(d.steps, g.steps); if (w === 'sleep') return r(d.sleep, g.sleep);
  if (w === 'weight') return d.weight > 0 ? 1 : 0; if (w === 'energy') return r(foodTot(k).kcal, g.calories);
  if (w === 'supp') { const l = suppList(), t = d.supp || {}; return l.length ? l.filter(s => t[s.id]).length / l.length : 0; }
  return 0;
}

/* ---------- painting ---------- */
const hzSet = (el, o) => { for (const k in o) el.style.setProperty(k, o[k]); };
const HZV = ['--bg', '--sky', '--sky2', '--gr', '--gr2', '--gl', '--dock', '--solid', '--tab', '--dk', '--acc'];
/* --lv is the level, --l0 where it was before, so only a real change moves */
function hzLift(el, key, v) { hzSet(el, { '--lv': v, '--fe': v >= 1 ? '0%' : '30%', '--l0': HZ.seen[key] == null ? v : HZ.seen[key] }); if (HZ.seen[key] !== v) el.classList.add('hz-up'); HZ.seen[key] = v; }
/* called by applyTheme: paints Horizon, or clears it for the other looks */
function hzTheme() { const R = document.documentElement; if (hzOn()) hzPaint(); else { HZV.forEach(v => R.style.removeProperty(v)); delete R.dataset.best; } }
function hzPaint() {
  if (!hzOn()) return;
  const R = document.documentElement, h = hzHour(), done = !active && !!doneToday(), w = !!active || done, p = active ? doneCount(active) / (totalCount(active) || 1) : 1, C = HZC, sky = hzMix(C.sky, h), sky2 = hzMix(C.sky2, h);
  const [g0, g1, gk] = hzAt(C.glow, h), gr = w ? hzMix(C.heat, p) : hzMix([[0, sky2], [1, C.heat[1][1]]], g0 + (g1 - g0) * gk), solid = hzMix([[0, sky], [1, C.deep]], 0.45), dock = w ? hzMix([[0, gr], [1, C.deep]], 0.68) : solid;
  hzSet(R, { '--bg': sky, '--sky': sky, '--sky2': sky2, '--gr': gr, '--gr2': hzMix([[0, gr], [1, C.deep]], w ? 0.45 : 0.3), '--gl': done ? 0.68 : w ? 0.2 + p ** 1.4 * 0.8 : 0.3, '--dock': dock, '--solid': solid, '--tab': dock, '--dk': dock, '--acc': active ? hzMix(C.acc, p) : '#ffffff' });
  R.dataset.best = Date.now() < HZ.best ? 1 : 0; const tc = $('#tc'); if (tc) tc.content = sky;
  document.querySelectorAll('.wx.hz-1').forEach(e => e.classList.remove('hz-1'));
  if (view.name === 'home' && !wEd) {
    const o = hzOne(), t = o[0] && $('#wg .w-' + o[0]), sub = $('.wx-h .dim'); if (t) t.classList.add('hz-1'); if (sub) sub.textContent = o[1];
    document.querySelectorAll('#wg .wx').forEach(e => { const v = hzLevel(e.dataset.w); hzLift(e, 'w' + e.dataset.w, v); if (v >= 1 && e !== t) hzSet(e, { '--fill': C.heat[2][1] }); });
  }
  if (view.name === 'workout' && active && !view.params.edit) {
    const X = active.exercises, el = document.querySelectorAll('#app .wl-x,#app .wl-o'), over = X.filter(x => !wlOp(x) && !x.skipped);
    X.forEach((x, i) => {
      const e = el[i]; if (!e) return; hzLift(e, active.id + x.name, x.skipped ? 0 : x.sets.filter(t => t.done).length / x.sets.length);
      if (e.classList.contains('wl-o')) e.classList.add('hz-1'); else hzSet(e, { '--fill': hzHeat(Math.max(0, over.indexOf(x)), X.length) });
    });
    const ls = $('.wl-o .wl-t .wl-s'); if (ls && !ls.querySelector('b')) ls.innerHTML = ls.innerHTML.replace(/Last time (.+)$/, '<b class="hz-lt">Last time $1</b>');
  }
  HZ.rest = ''; hzRest();
}
/* the rest bar: a new color about every 2 seconds, one step at a time and with no running animation. The last ten seconds and Go are their own states */
function hzRest() {
  const d = $('.dock'); if (!d) return;
  const st = timer ? timer.state || 'run' : '', run = !!st && st !== 'idle', s = run ? tel(timer) : 0, over = run && s >= timer.min, e = run ? Math.min(1, s / timer.min) : 0, last = run && !over && timer.min - s <= 10, k = !run ? 'none' : over ? 'over' : last ? 'last' : 'run' + Math.round(e * 40), id = k + st;
  if (HZ.rest === id) return; HZ.rest = id; d.dataset.r = k.replace(/\d+/, '');
  if (!run) { ['--rb', '--ri', '--rl', '--rf'].forEach(v => d.style.removeProperty(v)); return; }
  hzSet(d, { '--rb': over ? '#ffffff' : last ? HZC.one : HZC.night, '--ri': over || last ? HZC.ink : '#ffffff', '--rl': 1 - e, '--rf': hzMix(HZC.heat, 1 - e) });
  const t = d.querySelector('#rs>span'), x = active && active.exercises[open], j = x && wlOp(x) ? x.sets.findIndex(q => !q.done) : -1;
  if (t && st !== 'pause') t.innerHTML = (over ? j < 0 ? 'Rest is over' : 'Rest is over, now' : last ? 'Get ready' : j < 0 ? 'Rest' : 'Rest, then') + (j < 0 ? '' : '<small>' + wlSet(exOf(x), x.sets[j]) + '</small>');
}
/* called twice a second by tick: the sky moves on every quarter of an hour, the rest bar when it has to */
function hzTick() { const q = Math.floor(hzHour() * 4); if (HZ.quarter !== q) { HZ.quarter = q; hzPaint(); } else hzRest(); }

/* ---------- a new best: the "Set logged" message made big. It leaves the Log button free, waits for nothing and keeps its Undo ---------- */
function hzBest(un) {
  let x, t; active.exercises.forEach(e => e.sets.forEach(q => { if (q.done && (!t || (q.at || 0) >= (t.at || 0))) { x = e; t = q; } })); if (!t) return;
  const R = document.documentElement, ex = exOf(x), b = bestSet(x.name, active.id), T = $('#toast'), s = b && sortedDesc().reverse().find(s => s.exercises.some(e => e.name === x.name && sideConv(e, e.sets, x.name).some(q => q.done && q.w === b.w && q.r === b.r)));
  T.innerHTML = `<div class="hz-pb"><span>New best</span><b>${ex.noWeight ? t.r + ' reps' : r1(dw(t.w)) + ' ' + UW() + ' &times; ' + t.r}</b><em>${esc(x.name)}${b ? '. Was ' + wlSet(ex, b) + (s ? ' on ' + new Date(s.finishedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long' }) : '') : ''}</em></div>`;
  const end = () => { HZ.best = 0; T.className = ''; R.dataset.best = 0; }, u = document.createElement('button'); u.textContent = 'Undo'; u.className = 'wx-un'; u.onclick = e => { e.stopPropagation(); end(); un(); }; T.append(u);
  T.className = 'show hz-best'; HZ.best = Date.now() + 6000; R.dataset.best = 1; clearTimeout(toast.h); toast.h = setTimeout(end, 6000);
}
