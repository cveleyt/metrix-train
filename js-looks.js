/* MetriX Train: app looks (Classic, Carbon, Dusk). Classic script, shares one global scope with the other app files. Load order matters.
   The look is settings.look (synced). Colors live in index.html under :root[data-look]. This file holds what CSS cannot do:
   the home widgets with their small charts, sentence case labels and the switch. Classic never runs any of it.
   Approved sample: docs/samples/looks-and-workout-list.html. Widget order and sizes always come from settings.home. */
'use strict';

/* ---------- sentence case: the sample writes "To do", the older screens write "TO DO" ---------- */
const SC_KEEP = { ai: 'AI', rpe: 'RPE', '1rm': '1RM', csv: 'CSV', mx: 'MX', am: 'AM', pm: 'PM', id: 'ID', excel: 'Excel' }, SC_UNIT = /^\s*(g|kg|kcal|lb|cm|hours|steps)\b/;
'Mon Tue Wed Thu Fri Sat Sun Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April June July August September October November December'.split(' ').forEach(x => { SC_KEEP[x.toLowerCase()] = x; });
function sc(t, mid) {
  if (!t || /[a-z]/.test(t.replace(/ x /g, ' '))) return t;
  t = t.replace(/ X /gi, ' \u00d7 '); if (!/[A-Z]{2}/.test(t)) return t;
  let s = t.toLowerCase().replace(/[a-z0-9]+/g, w => SC_KEEP[w] || (/^w\d+$/.test(w) ? w.toUpperCase() : w));
  DAYS.forEach(d => { const n = d.name.toLowerCase(), i = (' ' + s.toLowerCase() + ' ').search(new RegExp('[^a-z]' + n.replace(/[^a-z0-9 ]/g, '.') + '[^a-z]')); if (i >= 0) s = s.slice(0, i) + d.name + s.slice(i + n.length); });
  return mid || SC_UNIT.test(s) ? s : s.replace(/^[^a-zA-Z0-9]*[a-z]/, x => x.toUpperCase());
}
const SC_IN = '.m,.cap,.tag,.t,.otg,.tg,.ntg,.tblk,.wsheet,.mono,.chip,.wkd,.tb,.gl,.gs,.dh,.cal,.wk,.sgl,.cnt,.dtag,.nbt,.pl,.dmb,.eachtg,.wx-t,.wx-p,.wh small,.cmp small,#sync-st,svg text';
function scNode(n) {
  if (n.nodeType === 1) { if (/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.tagName)) return; for (const c of n.childNodes) scNode(c); return; }
  const p = n.parentElement; if (n.nodeType !== 3 || !/[A-Z]/.test(n.data) || !p || !p.closest(SC_IN)) return;
  const v = sc(n.data, !!(n.previousSibling && n.previousSibling.textContent.trim())); if (v !== n.data) n.data = v;
}
new MutationObserver(l => { if (lookOn()) l.forEach(m => m.type === 'characterData' ? scNode(m.target) : m.addedNodes.forEach(scNode)); }).observe(document.body, { childList: true, subtree: true, characterData: true });

/* ---------- small charts, drawn like the sample ---------- */
const lkSvg = s => `<svg class="wx-v" viewBox="0 0 100 46" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`;
const lkGoal = y => `<line x1="0" x2="100" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--a)" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>`;
/* a day with nothing logged is a faint stub, never a zero */
function lkBars(v, goal, bright) {
  const m = Math.max(...v.map(x => x || 0), goal || 0) || 1, b = 100 / v.length;
  return lkSvg(v.map((y, i) => { const h = y > 0 ? Math.max(4, y / m * 44) : 4; return `<rect x="${(i * b + b * 0.14).toFixed(1)}" y="${(46 - h).toFixed(1)}" width="${(b * 0.72).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="var(--a)" opacity="${!(y > 0) ? 0.3 : (bright ? bright(i) : i === v.length - 1) ? 1 : 0.5}"/>`; }).join('') + (goal > 0 ? lkGoal(46 - goal / m * 44) : ''));
}
function lkArea(v, goal) {
  const p = v.filter(x => x != null); if (p.length < 2) return lkBars(v.slice(-7).map(() => null));
  const all = goal > 0 ? p.concat(goal) : p, h = Math.max(...all), l = Math.min(...all), Y = y => 6 + (h - y) / (h - l || 1) * 32;
  const pts = v.map((y, i) => y == null ? null : (i * 100 / (v.length - 1)).toFixed(1) + ',' + Y(y).toFixed(1)).filter(Boolean), x0 = pts[0].split(',')[0], x1 = pts[pts.length - 1].split(',')[0];
  return lkSvg(`<polygon points="${x0},46 ${pts.join(' ')} ${x1},46" fill="var(--a)" opacity=".22"/><polyline points="${pts.join(' ')}" fill="none" stroke="var(--a)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>${goal > 0 ? lkGoal(Y(goal)) : ''}`);
}
const lkDays = f => lastDays(7).map(k => { const v = (daily[k] || {})[f]; return v > 0 ? v : null; });
const lkNum = (v, u, attr) => `<${attr ? 'button ' + attr : 'div'} class="wx-n">${v}${u ? `<small> ${u}</small>` : ''}</${attr ? 'button' : 'div'}>`;
/* "Show progress as" still decides: a small chart (default), a bar or a ring */
const lkShow = (o, chart, p, val, unit, attr) => o.s === 'ring' && o.z !== 'mini' ? wBig(o, val, unit, p) : (o.s === 'bar' || o.s === 'ring' ? wBar(p) : chart) + lkNum(val, unit, attr);
const lkHm = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''); };
function lkRate() {
  const tk = todayKey(), av = a => { const v = [0, 1, 2, 3, 4, 5, 6].map(i => (daily[kAdd(tk, -a - i)] || {}).weight).filter(x => x > 0); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; }, n = av(0), p = av(7);
  if (n == null || p == null) return ''; const d = r1(dw(n - p)); return Math.abs(d) < 0.05 ? 'Flat this week' : (d < 0 ? 'Down ' : 'Up ') + Math.abs(d) + ' a week';
}
/* middle of the last three times, else about 3.3 minutes a set */
function lkMins(d) {
  const t = sortedDesc().filter(s => s.dayKey === d.key).map(s => (s.finishedAt - s.startedAt) / 6e4).filter(m => m >= 15 && m <= 180).slice(0, 3).sort((a, b) => a - b);
  return Math.round((t.length ? t[t.length >> 1] : d.exercises.reduce((a, e) => a + e.sets, 0) * 3.3) / 5) * 5;
}
function lkSub(bd) {
  if (active) return active.name + ' in progress'; const t = doneToday(); if (t) return t.name + ' done today'; if (bd === 'rest') return 'Rest day';
  const d = dayOf(DAYS.some(x => x.key === tapeSel) ? tapeSel : nextWorkout().dayKey) || DAYS[0]; return d.name + ' day, about ' + lkMins(d) + ' minutes';
}

/* ---------- widgets in Carbon and Dusk. A widget that is not here uses its Classic layout ---------- */
const WVL = {
  train(o) {
    const n = nextWorkout(); if (active || o.z === 'sq' || (doneToday() && !tapeSel)) return WV.train(o);
    const wk = sessions.filter(s => s.week === n.week), sel = DAYS.some(x => x.key === tapeSel) ? tapeSel : n.dayKey, d = dayOf(sel) || DAYS[0], did = wk.some(s => s.dayKey === sel), c = DAYS.filter(x => wk.some(s => s.dayKey === x.key)).length;
    return wLab(did ? 'Done this week' : sel === n.dayKey ? 'Next workout' : 'Picked', `Week ${n.week}, ${c} of ${DAYS.length} done`)
      + `<div class="wx-r" style="justify-content:space-between"><div class="wx-n wx-nm">${esc(d.name)}</div><div class="wx-r">${wBtn('w-prev', '&#8249;', 'ar', 'aria-label="Previous workout"')}${wBtn('w-next', '&#8250;', 'ar', 'aria-label="Next workout"')}</div></div>`
      + `<div>${d.exercises.slice(0, o.z === 'big' ? 6 : 3).map(e => `<div class="wx-e"><button data-act="ex-open" data-n="${esc(e.name)}">${esc(e.name)}</button><span>${lastTry(e)}</span></div>`).join('')}</div>`
      + `<div class="wx-r">${wBtn('start', did ? 'Do ' + esc(d.name) + ' again' : 'Start ' + esc(d.name), 'go', `data-k="${esc(sel)}"`)}</div>`;
  },
  protein(o) {
    const k = todayKey(), q = (daily[k] || {}).pq || {}, g = settings.goals.protein, tot = Math.round(foodTot(k).p), F = PQM.map(m => pqFood(k, m)), ans = PQM.map((m, i) => q[m[0]] != null || F[i].length > 0);
    const gr = PQM.map((m, i) => F[i].length ? F[i].reduce((a, e) => a + (e.p || 0), 0) : pqG(q[m[0]])), i = ans.indexOf(false), m = PQM[i], last = Object.keys(q).length, met = metV(tot, g);
    const tag = met ? 'Met' : i < 0 ? 'Low' : g > 0 ? 'Goal ' + g : '', chart = lkBars(gr, g > 0 ? g / 4 : 0, () => true), undo = last ? '<button class="wx-u" data-act="w-pqu">Undo</button>' : '';
    const btns = m => `<div class="wx-r">${[1, 2, 3].map(v => wBtn('w-pq', PQL[v], q[m[0]] === v ? 'sel' : '', `data-m="${m[0]}" data-v="${v}" aria-pressed="${q[m[0]] === v}" aria-label="${m[1]} protein ${PQL[v]}"`)).join('')}</div>`;
    if (o.z === 'big') return wLab('Protein', tag) + (o.s && o.s !== 'num' ? lkNum(tot, 'g') + wBar(tot / g) : `<div class="wx-nc">${lkNum(tot, 'g')}${chart}</div>`) + PQM.map((m, j) => `<div class="wx-m"><span>${m[1]}</span>${F[j].length ? `<button class="wx-k" data-go="fuel">${Math.round(gr[j])} g logged</button>` : btns(m)}</div>`).join('');
    if (o.z === 'bar') return wLab(m ? 'Protein, how was ' + m[1].toLowerCase() + '?' : 'Protein', met || !m ? tag : tot + ' g') + `<div class="wx-nc">${o.s && o.s !== 'num' ? wBar(tot / g) : chart}${m ? btns(m) : lkNum(tot, 'g')}</div>`;
    return wLab('Protein', tag) + (o.s === 'ring' ? lkShow(o, '', tot / g, tot, 'g') + undo : (o.s === 'bar' ? wBar(tot / g) : chart) + `<div class="wx-r" style="justify-content:space-between">${lkNum(tot, 'g')}${undo}</div>`)
      + (m ? `<div class="wx-r wx-s" style="justify-content:space-between"><span>How was ${m[1].toLowerCase()}?</span><button class="wx-u" data-act="w-pq" data-m="${m[0]}" data-v="0" aria-label="Skip ${m[1]}">Skip</button></div>` + btns(m) : '<div class="wx-s">All meals answered</div>');
  },
  weight(o) {
    const k = todayKey(), lk = Object.keys(daily).filter(x => daily[x].weight > 0).sort(), on = (daily[k] || {}).weight > 0, g = settings.goals.weight; if (!lk.length) return WV.weight(o);
    const v = daily[lk[lk.length - 1]].weight, ch = lkArea(lk.slice(-8).map(x => daily[x].weight)), t = r1(dw(v));
    if (o.z === 'mini') return wLab('Weight', on ? 'Logged' : 'Tap: same') + ch + lkNum(t, UW()) + `<button class="wx-tap" data-act="${on ? 'log-tile' : 'w-kg'}" data-f="weight" data-d="0" aria-label="${on ? 'Edit weight' : 'Log the same weight, ' + t + ' ' + UW()}"></button>`;
    return wLab('Weight', g > 0 ? 'Goal ' + r1(dw(g)) : '') + ch + lkNum(t, UW(), 'data-act="log-tile" data-f="weight" aria-label="Type an exact weight"') + `<div class="wx-s">${on ? 'Logged today' : lkRate() || 'Last time'}</div>`
      + `<div class="wx-r">${wBtn('w-kg', '&minus;', 'nd', 'data-d="-1" aria-label="0.1 less"')}${on ? wBtn('w-kgu', 'Undo') : wBtn('w-kg', 'Same', 'sel', 'data-d="0" aria-label="Same today"')}${wBtn('w-kg', '+', 'nd', 'data-d="1" aria-label="0.1 more"')}</div>`;
  },
  steps(o) { return lkPick(o, 'steps', 'Steps', wStepO(), wKf, (v, g) => 'To go ' + wKf(Math.round((g - v) / 100) * 100)); },
  sleep(o) { return lkPick(o, 'sleep', 'Sleep', wSleepO(), lkHm, (v, g) => lkHm(g - v) .replace(/^0h /, '') + (g - v < 1 ? ' min' : '') + ' short'); },
  supp(o) {
    const l = suppList(), h = WV.supp(o); if (!l.length || o.z !== 'bar') return h.replace('</div>', '</div>' + (l.length ? lkSupp(l) : ''));
    return h.replace('<div class="wx-r', '<div class="wx-nc">' + lkSupp(l) + '<div class="wx-r') + '</div>';
  },
  week() {
    const n = nextWorkout(), S = DAYS.map(d => sortedDesc().find(s => s.week === n.week && s.dayKey === d.key)), vol = s => s ? volume(s) : 0, v = S.map(vol), t = v.reduce((a, b) => a + b, 0);
    const mx = Math.max(...v, ...DAYS.map(d => vol(sortedDesc().find(s => s.week === n.week - 1 && s.dayKey === d.key))), 1);
    return wLab('Weight moved this week', Math.round(dw(t)).toLocaleString() + ' ' + UW()) + `<div class="wx-wk">${DAYS.map((d, i) => `<button data-act="w-week" data-k="${esc(d.key)}" aria-label="${esc(d.name)}, ${S[i] ? 'done, ' + Math.round(dw(v[i])).toLocaleString() + ' ' + UW() : 'to do'}"><i>${S[i] ? `<u style="height:${Math.max(18, Math.round(v[i] / mx * 92))}%"></u>` : ''}</i><span class="wx-el">${esc(d.name)}</span></button>`).join('')}</div>`;
  },
  rest(o) {
    const l = sortedDesc().slice(0, 3).reverse().flatMap(s => s.exercises.flatMap(e => e.sets.map(t => t.done && t.rest))).filter(x => x > 0).slice(-7), h = WV.rest(o);
    return l.length > 1 ? h.replace('<div class="wx-n"', lkBars(l) + '<div class="wx-n"') : h;
  },
  energy(o) {
    const f = foodTot(todayKey()).kcal, g = settings.goals.calories, p = g > 0 ? f / g : 0, tag = !f ? 'Not logged' : !(g > 0) ? '' : p > 1.1 ? 'High' : p >= 0.9 ? 'Met' : 'So far';
    return wLab('Energy', o.z === 'mini' && !f ? '' : tag) + lkShow(o, lkBars(lastDays(7).map(k => foodTot(k).kcal || null), g), p, f ? Math.round(f).toLocaleString() : '-', o.z === 'mini' ? '' : 'kcal') + (o.z === 'sq' ? `<div class="wx-r">${wBtn('qa-food', 'Add food', 'sel')}</div>` : '<button class="wx-tap" data-go="fuel" aria-label="Open Fuel"></button>');
  },
  ci(o) {
    const h = WV.ci(o), ch = lkBars(lastDays(7).map(k => { const c = (daily[k] || {}).ci, v = c ? CI.map(([f]) => c[f]).filter(Boolean) : []; return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }), 5);
    return o.z === 'mini' ? h.replace('<div class="wx-n"', ch + '<div class="wx-n"') : h.replace('<div class="wx-r"', '<div class="wx-nc">' + ch + '<div class="wx-r"') + '</div>';
  }
};
const lkSupp = l => lkBars(lastDays(7).map(k => { const t = (daily[k] || {}).supp || {}; return l.filter(s => t[s.id]).length || null; }), l.length);
function lkPick(o, f, name, opts, fmt, left) {
  const v = (daily[todayKey()] || {})[f], g = settings.goals[f], on = v != null, tag = !on ? (o.z === 'mini' ? 'Tap to log' : 'Not logged') : metV(v, g) ? 'Met' : g > v ? left(v, g) : 'Logged', ex = on && !opts.includes(v);
  const body = a => lkShow(o, lkBars(lkDays(f), g), on && g > 0 ? v / g : 0, on ? fmt(v) : '?', '', a);
  if (o.z === 'mini') return wLab(name, tag) + body() + `<button class="wx-tap" data-act="${ex ? 'log-tile' : 'w-cyc'}" data-f="${f}" aria-label="${name}, ${on ? fmt(v) + ', tap to change' : 'not logged, tap to log'}"></button>`;
  const typ = `data-act="log-tile" data-f="${f}" aria-label="Type the exact ${f}"`;
  return wLab(name, tag) + (o.s === 'ring' ? `<button ${typ}>${body()}</button>` : body(typ)) + `<div class="wx-r">${opts.map(x => wBtn('w-set', fmt(x), v === x ? 'sel' : '', `data-f="${f}" data-v="${x}" aria-pressed="${v === x}"`)).join('')}</div>`;
}

/* ---------- the switch: Me and Board looks ---------- */
const lookSeg = () => `<div class="seg" role="group" aria-label="Look">${Object.keys(LOOKS).map(k => `<button class="mini${lookOf() === k ? ' on' : ''}" data-act="look-set" data-v="${k}" aria-pressed="${lookOf() === k}">${LOOKS[k][0]}</button>`).join('')}</div>`;
const lookList = () => Object.keys(LOOKS).map(k => `<button class="wx-gi lk-b" data-act="look-set" data-w="board" data-v="${k}" aria-pressed="${lookOf() === k}"><i class="lk lk-${k}" aria-hidden="true"><u></u><u></u><u></u></i><span style="flex:1"><b>${LOOKS[k][0]}</b><small>${LOOKS[k][1]}</small></span>${lookOf() === k ? '<span class="tag fill" style="margin:0">ON</span>' : ''}</button>`).join('');
