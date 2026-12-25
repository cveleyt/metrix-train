/* Sample only, not loaded by the live app. Candidates for a fourth look: Forge, Waterline, First Light, and Horizon, the mix of the three built on Dusk.
   Runs after js-looks.js. It adds no screens: it reads the state the app already has (hour, sets logged, rest timer, new best,
   targets) and turns it into colors. Colors change only when one of those changes, so nothing repaints while the phone is idle. */
'use strict';
LOOKS.forge = ['Forge', 'Cold steel that heats up with every set'];
LOOKS.water = ['Waterline', 'Every tile fills up as you get things done'];
LOOKS.light = ['First Light', 'Runs on daylight, and each rest is a short night'];
LOOKS.horizon = ['Horizon', 'Dusk that moves with your day and your sets'];
const AL = { on: () => ['forge', 'water', 'light', 'horizon'].includes(lookOf()), pb: 0, seen: {}, rk: '' };

/* ---------- color: stops mixed in OKLab, ink picked by contrast ---------- */
const alLin = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4, alGam = c => c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
const alRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
function alLab(h) { const [r, g, b] = alRgb(h).map(alLin), l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; }
function alHex([L, a, b]) { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return '#' + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(v => Math.round(Math.max(0, Math.min(1, alGam(Math.max(0, v)))) * 255).toString(16).padStart(2, '0')).join(''); }
function alMix(st, t) { t = Math.max(st[0][0], Math.min(st[st.length - 1][0], t)); const i = Math.max(1, st.findIndex(s => s[0] >= t)), [a, x] = st[i - 1], [b, y] = st[i], k = (t - a) / (b - a || 1), p = alLab(x), q = alLab(y); return alHex(p.map((v, n) => v + (q[n] - v) * k)); }
const alY = h => { const [r, g, b] = alRgb(h).map(alLin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, alCr = (a, b) => { const x = alY(a), y = alY(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const alInk = (bg, dark) => alCr('#ffffff', bg) >= alCr(dark, bg) ? '#ffffff' : dark;

/* ---------- what is happening, from logged data only ---------- */
/* usual start: middle of the last ten workouts */
function alUsual() { const h = sortedDesc().slice(0, 10).map(s => { const d = new Date(s.startedAt); return d.getHours() + d.getMinutes() / 60; }).sort((a, b) => a - b); return h.length ? h[h.length >> 1] : 17; }
const alAgo = k => Math.round((kDate(todayKey()) - kDate(k)) / 864e5);
/* the one thing: [widget, sentence] */
function alOne() {
  const k = todayKey(), d = daily[k] || {}, g = settings.goals, D = new Date(), h = D.getHours() + D.getMinutes() / 60, dtd = doneToday(), n = nextWorkout(), day = dayOf(n.dayKey);
  if (active) { const i = firstIncomplete(active), x = active.exercises[i], j = x ? x.sets.findIndex(t => !t.done) : -1; return ['train', j < 0 ? 'All sets logged. Finish the workout' : x.name + ', set ' + (j + 1) + ' is next']; }
  if (!dtd && !restInfo() && day && h >= alUsual() - 2) { const l = sortedDesc().find(s => s.dayKey === n.dayKey); return ['train', day.name + ' is next' + (l ? '. Last done ' + alAgo(dkey(l.finishedAt)) + ' days ago' : '')]; }
  const lw = Object.keys(daily).filter(x => daily[x].weight > 0).sort().pop();
  if (h < 11 && lw && alAgo(lw) >= 7) return ['weight', 'Last weigh-in was ' + alAgo(lw) + ' days ago'];
  const o = [['protein', g.protein, foodTot(k).p, 'protein', ' g'], ['steps', g.steps, d.steps || 0, 'steps', '']].filter(q => q[1] > 0 && q[2] < q[1]).sort((a, b) => a[2] / a[1] - b[2] / b[1])[0];
  if (o) return [o[0], o[2] > 0 ? Math.round(o[1] - o[2]).toLocaleString() + o[4] + ' ' + o[3] + ' to go today' : 'No ' + o[3] + ' logged yet today'];
  return ['', 'Everything for today is done'];
}
function alState() {
  const D = new Date(), h = D.getHours() + D.getMinutes() / 60, dtd = doneToday(), p = active ? doneCount(active) / (totalCount(active) || 1) : dtd ? 1 : 0;
  return { h, p, busy: !!active, done: !active && !!dtd };
}
/* share of the goal per widget, for the levels in Waterline */
function alLevel(w) {
  const k = todayKey(), d = daily[k] || {}, g = settings.goals, r = (v, t) => t > 0 ? Math.min(1, (v || 0) / t) : 0;
  if (w === 'train') return alState().p;
  if (w === 'protein') return r(foodTot(k).p, g.protein); if (w === 'steps') return r(d.steps, g.steps); if (w === 'sleep') return r(d.sleep, g.sleep);
  if (w === 'weight') return d.weight > 0 ? 1 : 0; if (w === 'energy') return r(foodTot(k).kcal, g.calories);
  if (w === 'supp') { const l = suppList(), t = d.supp || {}; return l.length ? l.filter(s => t[s.id]).length / l.length : 0; }
  return 0;
}

/* ---------- the three palettes. s = state, r = rest: null or { e: share elapsed, last, over } ---------- */
const HOT = [[0, '#a9c4d6'], [0.12, '#d9b3a6'], [0.35, '#ff8a6b'], [0.7, '#ff7043'], [1, '#ffb59c']], IRON = [[0, '#5a2a22'], [0.4, '#7d2d18'], [1, '#b03c12']];
const PAL = {
  forge: {
    dark: '#1c0d08',
    base(s) {
      const st = [[0, '#171d24'], [6, '#2c4150'], [9, '#314855'], [13, '#434e55'], [18, '#29323f'], [22, '#1a2129'], [24, '#171d24']], cold = alMix(st, s.h), bg = alMix([[0, cold], [1, '#3b150d']], s.busy ? s.p * 0.8 : 0), g1 = alMix([[0, cold], [1, '#ffffff']], 0.1);
      return { bg, g1, solid: alMix([[0, bg], [1, '#ffffff']], 0.05), ink: '#ffffff', dim: '#dbe3e8', line: 'rgba(255,255,255,.16)', acc: alMix(HOT, s.busy ? 0.12 + s.p * 0.88 : 0.55), sel: '#e8eef2', onsel: '#1b232a', one: alMix(IRON, s.busy ? 0.25 + s.p * 0.75 : 0.8), oneInk: '#ffffff', oneDim: '#ffe3d9', oneSel: '#ffe6dc' };
    },
    row: (s, q, n) => alMix(IRON, n < 2 ? 1 : q / (n - 1)),
    rest(r) { const bg = r.over ? '#dfeaf1' : r.last ? '#2b5a72' : alMix([[0, '#a03512'], [0.4, '#743a2c'], [0.75, '#444d55'], [1, '#2c4c5e']], r.e); return { bg, ink: r.over ? '#12222c' : '#ffffff' }; },
    pb: ['#fff3ed', '#2a0f06']
  },
  water: {
    dark: '#0a1f24',
    base(s) {
      const st = c => alMix(c, s.h), bg0 = st([[0, '#071a2c'], [6, '#0b3b40'], [12, '#07424f'], [18, '#0b2c4a'], [22, '#081e33'], [24, '#071a2c']]), up = s.busy ? s.p * 0.5 : 0, bg = alMix([[0, bg0], [1, '#0d6672']], up);
      return { bg, g1: alMix([[0, bg], [1, '#ffffff']], 0.1), solid: alMix([[0, bg], [1, '#ffffff']], 0.06), fill: st([[0, '#1b5076'], [6, '#0c6660'], [12, '#0a6472'], [18, '#1c5a8c'], [22, '#1b5076'], [24, '#1b5076']]), crest: st([[0, '#6fb4dc'], [6, '#6fdccb'], [12, '#66d6e4'], [18, '#85c4f5'], [24, '#6fb4dc']]), ink: '#ffffff', dim: '#e2f0f3', line: 'transparent', acc: alMix([[0, '#e8b8ac'], [0.3, '#ffa28e'], [1, '#ff7f66']], s.busy ? s.p : 0.8), sel: '#e2f6f5', onsel: '#0a2a33', one: '#ff9480', oneInk: '#2b0c05', oneDim: '#4a170c', oneSel: '#2b0c05' };
    },
    rest(r) { return r.over ? { bg: '#ff9480', ink: '#2b0c05' } : { bg: r.last ? '#7d2c1f' : '#0a2b3a', ink: '#ffffff' }; },
    pb: ['#eafffb', '#06343c']
  },
  light: {
    dark: '#0d1b38',
    base(s) {
      const h = s.h, n = h < 5 || h >= 19, bg = n ? '#142750' : h < 10 ? '#ffcdbf' : h < 16 ? '#b4dcff' : '#ff9f82', dk = '#0d1b38';
      return n ? { bg, g1: '#243d73', solid: '#1c3263', ink: '#ffffff', dim: '#d3def5', line: 'transparent', acc: alMix([[0, '#7f9ad6'], [1, '#c4dcff']], s.busy ? s.p : 0.8), sel: '#eaf1ff', onsel: dk, one: '#eaf1ff', oneInk: dk, oneDim: '#33456e', oneSel: '#2440c9', row0: '#2f4c8c', row1: '#c4dcff' }
        : { bg, g1: h < 10 ? '#fff5f2' : h < 16 ? '#f7fbff' : '#fff3ef', solid: '#ffffff', ink: dk, dim: '#33405e', line: 'transparent', acc: alMix([[0, '#5a6fae'], [1, '#1f3ae0']], s.busy ? s.p : 0.8), sel: dk, onsel: '#ffffff', one: dk, oneInk: '#ffffff', oneDim: '#d3def5', oneSel: '#ffffff', row0: '#c9d3f7', row1: '#2743e0' };
    },
    row: (s, q, n, b) => q / Math.max(1, n - 1) < 0.5 ? alMix([[0, b.row0], [1, b.row1]], q / Math.max(1, n - 1) * 0.5) : alMix([[0, b.row0], [1, b.row1]], 0.75 + (q / Math.max(1, n - 1) - 0.5) * 0.5),
    rest(r) { const bg = r.over ? '#ffffff' : r.last ? '#ffc4b3' : r.e < 0.6 ? alMix([[0, '#0a1631'], [0.6, '#2c5596']], r.e) : alMix([[0.6, '#f08a6c'], [1, '#ffb39d']], r.e); return { bg, ink: alInk(bg, '#0d1b38') }; },
    pb: ['#1f3ae0', '#ffffff']
  },
  /* sky = time of day, ground = the workout: it rises and heats with every set. Warm means now or done, cool means waiting */
  horizon: {
    dark: '#2b0f07',
    base(s) {
      const st = c => alMix(c, s.h), sky = st([[0, '#0a1430'], [5, '#0f2147'], [8, '#1d5580'], [12, '#13639c'], [16, '#1b5590'], [18.5, '#17386b'], [21, '#0d1c40'], [24, '#0a1430']]), sky2 = st([[0, '#10264c'], [5, '#1c4270'], [8, '#2c7391'], [12, '#1b7a9e'], [16, '#2a6f9d'], [18.5, '#22568a'], [21, '#15315c'], [24, '#10264c']]);
      const w = s.busy || s.done, p = s.p, rest = [[0, '#1b3a63'], [5, '#8a4634'], [8, '#b0573a'], [11, '#1f7f96'], [15, '#2c7ba4'], [17.5, '#b0502c'], [20, '#7c3626'], [22, '#1b3a63'], [24, '#1b3a63']];
      const gr = w ? alMix([[0, '#8a3f2a'], [0.5, '#a5451f'], [1, '#b84a1a']], p) : st(rest), gr2 = alMix([[0, gr], [1, '#1a0d12']], w ? 0.45 : 0.3);
      return { bg: sky, sky, sky2, gr, gr2, gl: s.done ? 0.68 : w ? 0.2 + p ** 1.4 * 0.8 : 0.3, dock: w ? alMix([[0, gr], [1, '#1a0d12']], 0.68) : alMix([[0, sky], [1, '#0a1026']], 0.45), g1: 'rgba(6,14,38,.44)', solid: alMix([[0, sky], [1, '#0a1026']], 0.45), fill: 'rgba(150,205,240,.26)', ink: '#ffffff', dim: '#e8eef8', line: 'transparent', acc: s.busy ? alMix([[0, '#ffd9c8'], [0.5, '#ffa67e'], [1, '#ff8450']], p) : '#ffffff', sel: '#ffffff', onsel: '#14183a', one: '#ffab84', one2: '#ffd0b8', oneInk: '#2b0f07', oneDim: '#4d2113', oneSel: '#2b0f07' };
    },
    row: (s, q, n) => alMix([[0, '#7d3524'], [1, '#b34719']], n < 2 ? 1 : q / (n - 1)),
    rest(r) { return r.over ? { bg: '#fff4ee', ink: '#2b0f07' } : r.last ? { bg: '#ffb594', ink: '#2b0f07' } : { bg: '#0d1a3a', ink: '#ffffff', fill: alMix([[0, '#a6411a'], [0.5, '#8f3b20'], [1, '#5e2c20']], r.e) }; },
    pb: ['#fff4ee', '#2b0f07']
  }
};
const alSet = (el, o) => { for (const k in o) el.style.setProperty(k, o[k]); };
function alPaint() {
  const R = document.documentElement; if (!AL.on()) return;
  const L = lookOf(), P0 = PAL[L], s = alState(), b = P0.base(s), hot = Date.now() < AL.pb, accInk = alInk(b.acc, P0.dark);
  AL.b = b; AL.s = s; const fills = L === 'water' || L === 'horizon';
  if (L === 'horizon') alSet(R, { '--sky': b.sky, '--sky2': b.sky2, '--gr': b.gr, '--gr2': b.gr2, '--gl': b.gl, '--dock': b.dock, '--one2': b.one2 });
  alSet(R, { '--bg': b.bg, '--g1': b.g1, '--g2': b.g1, '--hero': b.g1, '--solid': b.solid, '--ink': b.ink, '--ink2': b.ink, '--dim': b.dim, '--line': b.line, '--acc': b.acc, '--acc2': b.acc, '--accf': b.acc, '--accf2': b.acc, '--onacc': accInk, '--sel': b.sel, '--onsel': b.onsel, '--one': b.one, '--onei': b.oneInk, '--oned': b.oneDim, '--ones': b.oneSel, '--onesi': alInk(b.oneSel, P0.dark), '--fill': b.fill || b.g1, '--crest': b.crest || b.g1, '--tab': b.solid, '--acct': b.ink, '--dk': b.bg });
  R.style.colorScheme = alY(b.bg) > 0.3 ? 'light' : 'dark'; R.dataset.pb = hot ? 1 : 0; const tc = $('#tc'); if (tc) tc.content = b.bg;
  const lift = (el, key, v) => { alSet(el, { '--lv': v, '--fe': v >= 1 ? '0%' : '30%', '--l0': AL.seen[key] == null ? v : AL.seen[key] }); if (AL.seen[key] !== v) el.classList.add('al-up'); AL.seen[key] = v; };
  if (view.name === 'home') {
    const o = alOne(), t = o[0] && $('#wg .w-' + o[0]), sub = $('.wx-h .dim'); if (t && !wEd) t.classList.add('al-1'); if (sub) sub.textContent = o[1];
    if (fills) document.querySelectorAll('#wg .wx').forEach(e => { const v = alLevel(e.dataset.w); lift(e, 'w' + e.dataset.w, v); if (L === 'horizon' && v >= 1 && !e.classList.contains('al-1')) alSet(e, { '--fill': P0.row(s, 1, 2) }); });
  }
  if (view.name === 'workout' && active) {
    const X = active.exercises, el = [...document.querySelectorAll('.wl-x,.wl-o')], done = X.filter(x => !wlOp(x) && !x.skipped);
    X.forEach((x, i) => {
      const e = el[i]; if (!e) return; const c = x.sets.filter(t => t.done).length;
      if (e.classList.contains('wl-o')) e.classList.add('al-1');
      if (fills) { lift(e, 'x' + x.name, x.skipped ? 0 : c / x.sets.length); if (L === 'horizon' && e.classList.contains('wl-x')) alSet(e, { '--fill': P0.row(s, done.includes(x) ? done.indexOf(x) : 0, X.length) }); }
      else if (done.includes(x) && e.classList.contains('wl-x')) { const bg = P0.row(s, done.indexOf(x), X.length, b), k = alInk(bg, P0.dark); alSet(e, { background: bg, color: k, '--ink': k, '--dim': k, '--a': k, '--acct': k }); }
    });
    const ls = $('.wl-o .wl-t .wl-s'); if (ls && !ls.querySelector('b')) ls.innerHTML = ls.innerHTML.replace(/Last time (.+)$/, '<b class="al-lt">Last time $1</b>');
  }
  AL.rk = ''; alRest();
}
/* the rest bar: a new color about every 2 seconds, one step at a time and without a running animation, the last ten seconds and Go are their own states */
function alRest() {
  if (!AL.on()) return; const d = $('.dock'); if (!d) return;
  const st = timer ? timer.state || 'run' : '', s = timer ? tel(timer) : 0, over = !!st && st !== 'idle' && s >= timer.min, e = timer ? Math.min(1, s / timer.min) : 0, last = !over && !!st && timer.min - s <= 10, k = !st ? 'none' : over ? 'over' : last ? 'last' : 'r' + Math.round(e * 40);
  if (AL.rk === k) return; AL.rk = k; d.dataset.r = k[0] === 'r' ? 'run' : k;
  if (!st) { ['--rb', '--ri', '--rl', '--rf'].forEach(v => d.style.removeProperty(v)); return; }
  const c = PAL[lookOf()].rest({ e, last, over }); alSet(d, { '--rb': c.bg, '--ri': c.ink, '--rl': over ? 0 : Math.max(0, 1 - e), '--rf': c.fill || 'transparent' });
  const t = d.querySelector('#rs>span'), i = active ? firstIncomplete(active) : -1, x = active && (wlOp(active.exercises[open] || {sets: []}) ? active.exercises[open] : active.exercises[i]), j = x ? x.sets.findIndex(q => !q.done) : -1;
  if (t && st !== 'pause') t.innerHTML = (over ? 'Rest is over, now' : last ? 'Get ready' : 'Rest, then') + (j >= 0 ? '<small>' + wlSet(exOf(x), x.sets[j]) + '</small>' : '');
}

/* ---------- a new best: the normal "Set logged" message, made big. It never covers the Log button and never waits ---------- */
function alBest(un) {
  let x, t; active.exercises.forEach(e => e.sets.forEach(q => { if (q.done && (!t || (q.at || 0) >= (t.at || 0))) { x = e; t = q; } })); if (!t) return;
  const ex = exOf(x), b = bestSet(x.name, active.id), T = $('#toast'), s = b && sortedDesc().reverse().find(s => s.exercises.some(e => e.name === x.name && sideConv(e, e.sets, x.name).some(q => q.w === b.w && q.r === b.r)));
  T.innerHTML = `<div class="al-pb"><span>New best</span><b>${ex.noWeight ? t.r + ' reps' : r1(dw(t.w)) + ' ' + UW() + ' &times; ' + t.r}</b><em>${esc(x.name)}${b ? '. Was ' + wlSet(ex, b) + (s ? ' on ' + new Date(s.finishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : '') : ''}</em></div>`;
  const u = document.createElement('button'); u.textContent = 'Undo'; u.className = 'wx-un'; u.onclick = e => { e.stopPropagation(); AL.pb = 0; un(); T.className = ''; }; T.append(u);
  const c = PAL[lookOf()].pb; alSet(T, { '--pb': c[0], '--pbi': c[1] }); T.className = 'show best';
  AL.pb = Date.now() + 6000; document.documentElement.dataset.pb = 1; clearTimeout(toast.h); toast.h = setTimeout(() => { T.className = ''; document.documentElement.dataset.pb = 0; }, 6000);
}
{
  const r0 = render, t0 = tick, w0 = wToast, a0 = applyTheme;
  render = function () { r0(); alPaint(); }; tick = function () { t0(); const D = new Date(), q = D.getHours() * 4 + (D.getMinutes() / 15 | 0); if (AL.on() && AL.q !== q) { AL.q = q; alPaint(); } else alRest(); };
  wToast = function (m, un) { w0(m, un); if (AL.on() && un && active && /NEW BEST/.test(m)) alBest(un); };
  applyTheme = function () { const R = document.documentElement; R.removeAttribute('style'); a0(); alPaint(); };
}
