/* MetriX Train: widget home (Today). Classic script, shares one global scope with the other app files. Load order matters. */
'use strict';
/* Two boards the owner arranges, saved in settings.home (synced): { gym: [w...], rest: [w...] }.
   A widget is { w: id, z: size, c: color, d: design, s: show, x: lift name }.
   Rough protein lives in daily[day].pq = { b, l, d, s } with 0 none, 1 low, 2 ok, 3 high. */
let wEd = false, wBd = null, wDrag = false, wSwallow = false;

/* ---------- rough protein ---------- */
const PQM = [['b', 'Breakfast', ['b']], ['l', 'Lunch', ['l']], ['d', 'Dinner', ['d']], ['s', 'Snacks', ['s1', 's2', 's3']]], PQL = ['None', 'Low', 'OK', 'High'];
/* OK four times a day reaches the goal. Low is half of that, High is one and a half. */
const pqG = v => Math.round((settings.goals.protein > 0 ? settings.goals.protein : 140) / 4 * [0, 0.5, 1, 1.5][v || 0]);
const pqFood = (k, m) => dayFood(k).filter(e => m[2].includes(mealOf(e)));
/* a meal with real food logged is never counted twice */
function roughP(k) { const q = (daily[k] || {}).pq; return q ? PQM.reduce((a, m) => a + (q[m[0]] && !pqFood(k, m).length ? pqG(q[m[0]]) : 0), 0) : 0; }
const hasPro = k => dayFood(k).length > 0 || !!(daily[k] || {}).pq;

/* ---------- catalog ---------- */
const WG = {
  train: ['Next workout', 'Pick any day with the arrows, then start', ['wide', 'big', 'sq'], 'violet'],
  protein: ['Protein check', 'Low, OK or High. No typing, no grams', ['sq', 'bar', 'big'], 'blue', 1],
  weight: ['Weight', 'Same as last time, or nudge it', ['sq', 'mini'], 'amber'],
  steps: ['Steps', 'Three quick choices, or the exact number', ['mini', 'sq'], 'contrast', 1],
  sleep: ['Sleep', 'Three quick choices, or the exact time', ['mini', 'sq'], 'slate', 1],
  supp: ['Supplements', 'Tick them off', ['bar', 'wide', 'sq'], 'plain'],
  week: ['This week', 'All your workouts, done or to do', ['bar'], 'plain'],
  rings: ['Today rings', 'Move, rest, protein and energy', ['wide'], 'plain'],
  body: ['Weight trend', 'Last 4 weeks and your goal', ['wide'], 'plain'],
  lift: ['Lift trend', 'One lift, first session to now', ['sq', 'wide'], 'plain'],
  rest: ['Rest timer', 'Start and stop from home', ['mini', 'sq'], 'plain'],
  energy: ['Energy', 'Calories today. Opens Fuel', ['mini', 'sq'], 'orange', 1],
  usual: ['Your usual meal', 'Shows only when there is one to add', ['bar'], 'plain'],
  ci: ['Check-in', 'Energy, soreness, stress and sleep quality', ['bar', 'mini'], 'plain'],
  coach: ['Coach note', 'Shows only when there is one this week', ['wide'], 'plain']
};
const WSZ = { mini: 'S', sq: 'M', bar: 'Strip', wide: 'L', big: 'XL' };
const WCO = { violet: 'Violet', blue: 'Blue', sky: 'Sky', amber: 'Amber', orange: 'Orange', magenta: 'Magenta', sand: 'Sand', contrast: 'Contrast', slate: 'Slate', plain: 'Plain' };
const WDE = { solid: 'Solid', soft: 'Soft', outline: 'Outline' }, WSH = { num: 'Number', bar: 'Bar', ring: 'Ring' };
const WLK = {
  plates: ['Gym plates', 'Solid blocks, one color each', w => [WG[w][3], 'solid']],
  night: ['Night', 'Outlines on black', w => [WG[w][3], 'outline']],
  soft: ['Soft', 'Calm tints', w => [WG[w][3], 'soft']],
  mono: ['Mono', 'Black and white, violet workout', w => w === 'train' ? ['violet', 'solid'] : w === 'protein' || w === 'steps' ? ['contrast', 'solid'] : ['plain', 'solid']],
  iron: ['Iron', 'Sand, slate and amber', w => w === 'train' ? ['amber', 'solid'] : ['sand', 'slate', 'plain'].map(c => [c, 'solid'])[{ protein: 0, weight: 1, steps: 1, sleep: 0 }[w] == null ? 2 : { protein: 0, weight: 1, steps: 1, sleep: 0 }[w]]]
};
const WSUG = { train: [['amber', 'solid'], ['magenta', 'solid'], ['contrast', 'solid']], protein: [['sky', 'solid'], ['blue', 'soft'], ['sand', 'solid']], weight: [['sand', 'solid'], ['amber', 'outline'], ['orange', 'solid']] };
const wNew = (w, z) => ({ w, z: z || WG[w][2][0], c: WG[w][3], d: 'solid' });
const wDef = () => ({
  gym: [wNew('train'), wNew('protein'), wNew('weight'), wNew('usual'), wNew('week'), wNew('steps'), wNew('sleep'), wNew('supp'), wNew('coach')],
  rest: [wNew('protein', 'big'), wNew('usual'), wNew('sleep', 'sq'), wNew('steps', 'sq'), wNew('body'), wNew('weight', 'mini'), wNew('ci', 'mini'), wNew('week'), wNew('supp'), wNew('coach')]
});
/* read a saved board safely: unknown widgets, sizes or colors from another version are fixed or dropped */
function wBoards() {
  const h = settings.home, d = wDef(); if (!h) return d;
  const fix = (l, f) => { if (!Array.isArray(l)) return f; const seen = {}; return l.filter(o => o && WG[o.w] && !seen[o.w] && (seen[o.w] = 1)).map(o => Object.assign({}, o, { z: WG[o.w][2].includes(o.z) ? o.z : WG[o.w][2][0], c: WCO[o.c] ? o.c : WG[o.w][3], d: WDE[o.d] ? o.d : 'solid' })); };
  return { gym: fix(h.gym, d.gym), rest: fix(h.rest, d.rest) };
}
function wSave(b) { settings.home = b; saveSettings(); }
const wAuto = () => { try { return restInfo() ? 'rest' : 'gym'; } catch (e) { return 'gym'; } };
const wCur = () => wBd || wAuto();

/* ---------- widget parts ---------- */
const wLab = (a, b) => `<div class="wx-l"><span>${a}</span>${b ? `<span class="wx-t">${b}</span>` : ''}</div>`;
const wBtn = (act, t, cls, attr) => `<button class="wx-k ${cls || ''}" data-act="${act}" ${attr || ''}>${t}</button>`;
const wCk = '<span aria-hidden="true">&#10003;</span> ';
const wBar = p => `<div class="wx-b" aria-hidden="true"><i style="width:${Math.round(Math.max(0, Math.min(1, p || 0)) * 100)}%"></i></div>`;
function wBig(o, val, unit, p) {
  if (o.s === 'ring' && o.z !== 'mini') { const c = 2 * Math.PI * 34, f = Math.max(0, Math.min(1, p || 0)); return `<div class="wx-ring"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="none" stroke="currentColor" stroke-width="8" opacity=".2"/>${f ? `<circle cx="40" cy="40" r="34" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 40 40)"/>` : ''}</svg><b>${val}</b></div>`; }
  return `<div><div class="wx-n">${val}${unit ? `<small> ${unit}</small>` : ''}</div>${o.s === 'bar' || (o.s === 'ring' && o.z === 'mini') ? wBar(p) : ''}</div>`;
}
function wLine(v, goal) {
  if (lookOn()) return lkArea(v, goal);
  const pts = v.map((y, i) => [i, y]).filter(q => q[1] != null); if (pts.length < 2) return '<div style="flex:1"></div>';
  const ys = pts.map(q => q[1]).concat(goal ? [goal] : []), lo = Math.min(...ys), hi = Math.max(...ys), rg = hi - lo || 1, X = i => 3 + i / (v.length - 1) * 294, Y = y => 6 + (hi - y) / rg * 68;
  return `<svg class="wx-c" viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true">${goal ? `<line x1="0" x2="300" y1="${Y(goal).toFixed(1)}" y2="${Y(goal).toFixed(1)}" stroke="currentColor" opacity=".45" stroke-dasharray="4 5" vector-effect="non-scaling-stroke"/>` : ''}<polyline points="${pts.map(q => X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1)).join(' ')}" fill="none" stroke="currentColor" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
const wKf = v => v >= 1000 ? +(v / 1000).toFixed(1) + 'k' : String(v);
const wStepO = () => { const g = settings.goals.steps > 0 ? settings.goals.steps : 10000; return [0.5, 0.8, 1].map(x => Math.round(g * x / 500) * 500); };
const wSleepO = () => { const g = settings.goals.sleep > 0 ? settings.goals.sleep : 8; return [g - 2, g - 1, g]; };
const wHm = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : ''); };
function wLifts() { const c = {}; sessions.forEach(s => s.exercises.forEach(e => { if (!isNW(e.name) && e.sets.some(t => t.done && t.w > 0)) c[e.name] = (c[e.name] || 0) + 1; })); return Object.keys(c).filter(n => c[n] > 1).sort((a, b) => c[b] - c[a]); }

/* ---------- widgets ---------- */
const WV = {
  train(o) {
    if (active) {
      const dn = doneCount(active), tt = totalCount(active);
      return wLab('In progress', dn + ' OF ' + tt + ' SETS') + `<div><div class="wx-n wx-nm">${esc(active.name)}</div>${wBar(dn / tt)}</div><div class="wx-r">${wBtn('sw-open', 'Switch')}${wBtn('resume', 'Resume', 'go')}</div>`;
    }
    const n = nextWorkout(), dtd = doneToday(), wk0 = sessions.filter(s => s.week === n.week), sel = DAYS.some(x => x.key === tapeSel) ? tapeSel : n.dayKey, d = dayOf(sel) || DAYS[0], did = wk0.find(s => s.dayKey === sel), cnt = DAYS.filter(x => wk0.some(s => s.dayKey === x.key)).length;
    if (dtd && !tapeSel) {
      const mins = Math.max(1, Math.round((dtd.finishedAt - dtd.startedAt) / 6e4));
      return wLab('Done today', cnt + ' OF ' + DAYS.length) + `<div><div class="wx-n wx-nm">${esc(dtd.name)}</div><span class="wx-s">${doneCount(dtd)} ${doneCount(dtd) === 1 ? 'set' : 'sets'}, ${mins} min${prCount(dtd) ? ', NEW BEST x' + prCount(dtd) : ''}</span></div><div class="wx-r">${wBtn('w-pick', o.z === 'sq' ? 'Next' : 'Next: ' + esc(d.name), '', `data-k="${esc(n.dayKey)}"`)}${wBtn('view-sum', o.z === 'sq' ? 'View' : 'Summary', 'go', `data-id="${esc(dtd.id)}"`)}</div>`;
    }
    const sets = d.exercises.reduce((a, e) => a + e.sets, 0), st = did ? 'DONE' : sel === n.dayKey ? 'NEXT' : 'PICKED', go = wBtn('start', o.z === 'sq' ? 'Start' : (did ? 'Do ' + esc(d.name) + ' again' : 'Start ' + esc(d.name)), 'go', `data-k="${esc(sel)}"`);
    const head = wLab('Week ' + n.week + ', ' + cnt + ' of ' + DAYS.length + ' done', o.z === 'sq' ? '' : st);
    if (o.z === 'sq') return wLab(st === 'NEXT' ? 'Next workout' : st === 'DONE' ? 'Done' : 'Picked', cnt + ' OF ' + DAYS.length) + `<div><div class="wx-n wx-nm">${esc(d.name)}</div><span class="wx-s">${sets} sets</span></div><div class="wx-r">${wBtn('w-next', 'Swap')}${go}</div>`;
    return head + `<div class="wx-r" style="justify-content:space-between"><div style="min-width:0"><div class="wx-n wx-nm"${d.name.length > 10 ? ' style="white-space:normal;font-size:2rem!important;line-height:1"' : ''}>${esc(d.name)}</div>${o.z === 'big' ? '' : `<span class="wx-s">${d.exercises.length} exercises, ${sets} sets</span>`}</div><div class="wx-r" style="flex:none">${wBtn('w-prev', '&#8249;', 'ar', 'aria-label="Previous workout"')}${wBtn('w-next', '&#8250;', 'ar', 'aria-label="Next workout"')}</div></div>`
      + (o.z === 'big' ? `<div>${d.exercises.slice(0, 3).map(e => `<div class="wx-e"><button data-act="ex-open" data-n="${esc(e.name)}">${esc(e.name)}</button><span>${lastTry(e)}</span></div>`).join('')}</div>` : '') + `<div class="wx-r">${go}</div>`;
  },
  protein(o) {
    const k = todayKey(), q = (daily[k] || {}).pq || {}, g = settings.goals.protein, tot = Math.round(foodTot(k).p), ro = roughP(k) > 0, ab = (ro ? 'about ' : '') + tot + ' g', met = metV(tot, g), ans = m => q[m[0]] != null || pqFood(k, m).length > 0;
    const btns = m => `<div class="wx-r">${[1, 2, 3].map(v => wBtn('w-pq', PQL[v], q[m[0]] === v ? 'sel' : '', `data-m="${m[0]}" data-v="${v}" aria-pressed="${q[m[0]] === v}" aria-label="${m[1]} protein ${PQL[v]}"`)).join('')}</div>`;
    if (o.z === 'big') return wLab('Protein, ' + ab, met ? 'MET' : g > 0 ? 'GOAL ' + g : '') + (o.s && o.s !== 'num' ? wBar(tot / g) : '') + PQM.map(m => { const f = pqFood(k, m); return `<div class="wx-m"><span>${m[1]}</span>${f.length ? `<button class="wx-k" data-go="fuel">${wCk}${Math.round(f.reduce((a, e) => a + (e.p || 0), 0))} g logged</button>` : btns(m)}</div>`; }).join('');
    const n = PQM.find(m => !ans(m)), c = PQM.filter(ans).length, last = Object.keys(q).length;
    if (!n) return wLab('Protein', met ? 'MET' : 'LOW') + wBig(o, tot, ro ? 'g, rough' : 'g', tot / g) + (o.z === 'sq' && last ? `<div class="wx-r">${wBtn('w-pqu', 'Undo last')}</div>` : '');
    if (o.z === 'bar') return wLab('Protein at ' + (n[0] === 's' ? 'snacks' : n[1].toLowerCase()) + '?', met ? 'MET' : ab.toUpperCase()) + btns(n);
    return wLab('Protein', met ? 'MET' : tot + ' G') + `<div><div class="wx-n wx-nm" style="font-size:2.5rem">${n[1]}?</div>${o.s && o.s !== 'num' ? wBar(tot / g) : ''}<div class="wx-r wx-s" style="gap:0;justify-content:space-between"><span>${c} of 4</span><span>${last ? `<button class="wx-u" data-act="w-pqu">Undo</button>` : ''}<button class="wx-u" data-act="w-pq" data-m="${n[0]}" data-v="0" aria-label="Skip ${n[1]}">Skip</button></span></div></div>` + btns(n);
  },
  weight(o) {
    const k = todayKey(), t = (daily[k] || {}).weight, lk = Object.keys(daily).filter(x => daily[x].weight > 0).sort().pop(), v = t > 0 ? t : lk ? daily[lk].weight : null, on = t > 0;
    if (v == null) return wLab('Weight', 'NOT LOGGED') + '<div class="wx-n">-</div>' + (o.z === 'mini' ? '<button class="wx-tap" data-act="log-tile" data-f="weight" aria-label="Log weight"></button>' : `<div class="wx-r">${wBtn('log-tile', 'Log it', 'sel', 'data-f="weight"')}</div>`);
    const n = `<button class="wx-n" ${o.z === 'mini' ? 'tabindex="-1"' : 'data-act="log-tile" data-f="weight" aria-label="Type an exact weight"'}>${r1(dw(v))}<small> ${UW()}</small></button>`;
    if (o.z === 'mini') return wLab('Weight', on ? 'LOGGED' : 'TAP: SAME') + n + `<button class="wx-tap" data-act="${on ? 'log-tile' : 'w-kg'}" data-f="weight" data-d="0" aria-label="${on ? 'Edit weight' : 'Log the same weight, ' + r1(dw(v)) + ' ' + UW()}"></button>`;
    return wLab('Weight', on ? 'LOGGED' : 'LAST TIME') + n + `<div class="wx-r">${wBtn('w-kg', '&minus;', '', 'data-d="-1" aria-label="0.1 less"')}${on ? wBtn('w-kgu', 'Undo') : wBtn('w-kg', 'Same', 'sel', 'data-d="0"')}${wBtn('w-kg', '+', '', 'data-d="1" aria-label="0.1 more"')}</div>`;
  },
  steps(o) { return wPick(o, 'steps', 'Steps', wStepO(), wKf); },
  sleep(o) { return wPick(o, 'sleep', 'Sleep', wSleepO(), wHm); },
  supp(o) {
    const l = suppList(), t = dayD(todayKey()).supp || {}, n = l.filter(s => t[s.id]).length, mx = o.z === 'bar' ? 3 : o.z === 'sq' ? 2 : 4;
    if (!l.length) return wLab('Supplements') + `<div class="wx-r">${wBtn('supp-edit', 'Add one', '', 'data-i="-1"')}</div>`;
    const sh = l.length > mx ? l.slice(0, mx - 1) : l;
    return wLab('Supplements', n === l.length ? 'ALL TAKEN' : n + ' OF ' + l.length) + `<div class="wx-r${o.z === 'bar' ? '' : ' wx-g' + (o.z === 'sq' ? 1 : 2)}">${sh.map(s => wBtn('supp-tick', (t[s.id] ? wCk : '') + `<span class="wx-el">${esc(s.name)}</span>`, t[s.id] ? 'sel' : '', `data-id="${esc(s.id)}" role="checkbox" aria-checked="${!!t[s.id]}"`)).join('')}${l.length > mx ? wBtn('w-supps', '+' + (l.length - sh.length) + ' more') : ''}</div>`;
  },
  week() {
    const n = nextWorkout(), dn = DAYS.map(d => sessions.some(s => s.week === n.week && s.dayKey === d.key)), c = dn.filter(Boolean).length;
    return wLab('Week ' + n.week + ' of ' + (P.weeks || 8), c >= DAYS.length ? 'ALL DONE' : DAYS.length - c + ' TO GO') + `<div class="wx-w">${DAYS.map((d, i) => `<button class="${dn[i] ? 'd' : ''}" data-act="w-week" data-k="${esc(d.key)}" aria-label="${esc(d.name)}, ${dn[i] ? 'done' : 'to do'}"><span class="wx-el">${esc(d.name)}</span><span>${dn[i] ? '&#10003;' : 'to do'}</span></button>`).join('')}</div>`;
  },
  rings() { return `<div id="tg" class="wx-rg">${todayGauges()}</div>`; },
  body() {
    const tk = todayKey(), v = []; for (let i = -27; i <= 0; i++) { const w = (daily[kAdd(tk, i)] || {}).weight; v.push(w > 0 ? w : null); }
    const avg = l => { const h = l.filter(x => x != null); return h.length ? h.reduce((a, b) => a + b, 0) / h.length : null; }, now = avg(v.slice(-7)), pv = avg(v.slice(-14, -7)), r = now != null && pv != null ? now - pv : null, lt = v.filter(x => x != null).pop(), g = settings.goals.weight;
    if (lt == null) return wLab('Weight, 4 weeks', 'NO DATA') + '<p class="wx-s">Your trend shows here after a few weigh-ins.</p>';
    return wLab('Weight, 4 weeks', r == null ? 'NEED 2 WEEKS' : Math.abs(r) < 0.05 ? 'FLAT' : (r < 0 ? 'DOWN ' : 'UP ') + r1(Math.abs(dw(r))) + ' A WEEK') + wLine(v, g > 0 ? g : 0) + `<div class="wx-n" style="font-size:2.5rem">${r1(dw(now != null ? now : lt))}<small> ${UW()}${now != null ? ' average' : ' last'}${g > 0 ? ', goal ' + r1(dw(g)) : ''}</small></div>`;
  },
  lift(o) {
    const l = wLifts(), nm = l.includes(o.x) ? o.x : l[0]; if (!nm) return wLab('Lift trend', 'NO DATA') + '<p class="wx-s">Log a lift in two workouts to see it here.</p>';
    const v = sessions.slice().sort((a, b) => a.finishedAt - b.finishedAt).map(s => { const x = s.exercises.find(e => e.name === nm && !e.skipped), ds = x && x.sets.filter(t => t.done && t.w > 0); return ds && ds.length ? Math.max(...sideConv(x, ds, nm).map(t => score(t.w, t.r))) : null; }).filter(x => x != null), a = v[0], b = v[v.length - 1], pc = Math.round((b / a - 1) * 100);
    return wLab(`<span class="wx-el">${esc(nm)}</span>`, (pc > 0 ? '+' : '') + pc + '%') + wLine(v) + `<button class="wx-n" style="font-size:2.375rem" data-act="ex-open" data-n="${esc(nm)}" aria-label="Open ${esc(nm)}">${Math.round(dw(b))}<small> ${UW()} max${exOpt(nm).ps ? ', each' : ''}</small></button>`;
  },
  rest(o) {
    const t = timer, n = `<div class="wx-n" data-wt>${t ? fdur(Math.ceil(Math.max(0, t.min - tel(t))) * 1000) : '2:00'}</div>`;
    if (o.z === 'mini') return wLab('Rest', t ? 'STOP' : 'START') + n + `<button class="wx-tap" data-act="${t ? 'w-rx' : 'w-rt'}" data-s="120" aria-label="${t ? 'Stop' : 'Start'} rest timer"></button>`;
    return wLab('Rest timer', t ? 'RUNNING' : '') + n + `<div class="wx-r">${t ? wBtn('w-rx', 'Stop', 'sel') : [60, 120, 180].map(s => wBtn('w-rt', s / 60 + ' m', '', `data-s="${s}" aria-label="Start ${s / 60} minutes"`)).join('')}</div>`;
  },
  energy(o) {
    const f = foodTot(todayKey()), g = settings.goals.calories, p = f.kcal / g, tag = !f.kcal ? 'NOT LOGGED' : !(g > 0) ? '' : p > 1.1 ? 'HIGH' : p >= 0.9 ? 'MET' : 'SO FAR';
    return wLab('Energy', o.z === 'mini' && tag === 'NOT LOGGED' ? '' : tag) + wBig(o, f.kcal ? Math.round(f.kcal).toLocaleString() : '-', o.z === 'mini' ? '' : 'kcal', g > 0 ? p : 0) + (o.z === 'sq' ? `<div class="wx-r">${wBtn('qa-food', 'Add food', 'sel')}</div>` : '<button class="wx-tap" data-go="fuel" aria-label="Open Fuel"></button>');
  },
  usual() {
    const h = new Date().getHours(), s = h < 10 ? null : h < 12 ? 'b' : h < 16 ? 'l' : h < 21 ? 'd' : null, k = todayKey(), e = s && settings.nu !== k && !dayFood(k).some(x => mealOf(x) === s) ? usualFor(s) : null; if (!e) return '';
    return wLab('Your usual ' + MEALS.find(m => m[0] === s)[1].toLowerCase(), Math.round(e.p || 0) + ' G PROTEIN') + `<div class="wx-r"><b class="wx-el" style="flex:1">${esc(e.name)}</b>${wBtn('nu-no', '&times;', 'ar', 'aria-label="Hide for today"')}${wBtn('nu-usual', 'Add', 'sel ad', `data-id="${esc(e.id)}" data-m="${s}"`)}</div>`;
  },
  ci(o) {
    const c = dayD(todayKey()).ci, n = c ? CI.filter(([f]) => c[f]).length : 0;
    if (o.z === 'mini') return wLab('Check-in', n === 4 ? 'DONE' : 'TAP') + `<div class="wx-n">${n}<small> of 4</small></div><button class="wx-tap" data-act="ci-open" aria-label="Open check-in"></button>`;
    return wLab('Check-in', n === 4 ? 'DONE' : n ? n + ' OF 4' : '') + `<div class="wx-r">${wBtn('ci-open', n === 4 ? CI.map(([f, , w]) => w[c[f] - 1]).join(', ') : 'How do you feel? Four taps')}</div>`;
  },
  coach() { const r = settings.review; return !r || !r.text || r.at < kAdd(todayKey(), -7) ? '' : wLab('Coach note', 'THIS WEEK') + `<div class="wx-co">${esc(r.text)}</div>`; }
};
function wPick(o, f, name, opts, fmt) {
  const v = (daily[todayKey()] || {})[f], g = settings.goals[f], on = v != null, tag = !on ? '' : metV(v, g) ? 'MET' : 'LOGGED', ex = on && !opts.includes(v);
  if (o.z === 'mini') return wLab(name, on ? tag : 'TAP') + wBig(o, on ? fmt(v) : '?', '', on ? v / g : 0) + `<button class="wx-tap" data-act="${ex ? 'log-tile' : 'w-cyc'}" data-f="${f}" aria-label="${name}, ${on ? fmt(v) + ', tap to change' : 'not logged, tap to log'}"></button>`;
  return wLab(name, on ? tag : 'NOT LOGGED') + `<button data-act="log-tile" data-f="${f}" style="text-align:left" aria-label="Type the exact ${f}">${wBig(o, on ? fmt(v) : '?', '', on ? v / g : 0)}</button><div class="wx-r">${opts.map(x => wBtn('w-set', fmt(x), v === x ? 'sel' : '', `data-f="${f}" data-v="${x}" aria-pressed="${v === x}"`)).join('')}</div>`;
}

/* ---------- board ---------- */
const WDOTS = '<svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="5" cy="3" r="1.6"/><circle cx="11" cy="3" r="1.6"/><circle cx="5" cy="8" r="1.6"/><circle cx="11" cy="8" r="1.6"/><circle cx="5" cy="13" r="1.6"/><circle cx="11" cy="13" r="1.6"/></svg>';
function wTile(o, i, tools) {
  let h = ''; try { h = ((lookOn() && WVL[o.w]) || WV[o.w])(o); } catch (e) { logErr('widget ' + o.w + ': ' + e.message, 'js-home'); h = wLab(WG[o.w][0], 'ERROR'); }
  if (!h && !tools) return '';
  if (!h) h = wLab(WG[o.w][0]) + `<span class="wx-s">${WG[o.w][1]}</span>`;
  return `<section class="wx z-${o.z} c-${o.c} d-${o.d} w-${o.w}" style="order:${i}" data-w="${o.w}" aria-label="${WG[o.w][0]}">${h}${tools === 1 ? `<div class="wx-tools"><button class="mv" aria-label="Move ${WG[o.w][0]}. Drag, or use the arrow keys">${WDOTS}</button>${WG[o.w][2].length > 1 ? `<button data-act="w-size" aria-label="Size ${WSZ[o.z]}, tap to change">${WSZ[o.z]}</button>` : ''}<button data-act="w-style">Style</button><button data-act="w-rm" aria-label="Remove ${WG[o.w][0]}">&#10005;</button></div>` : ''}</section>`;
}
views.home = () => {
  const dt = new Date(), bd = wCur(), au = wAuto(), L = wBoards()[bd];
  const login = window.MXSYNC && window.MXSYNC.status && window.MXSYNC.status().state === 'login';
  return `<div class="wx-h"><div><h2>${esc(dt.toLocaleDateString(undefined, { weekday: 'long' }))}</h2><div class="dim">${esc(lookOn() ? lkSub(bd) : dt.toLocaleDateString(undefined, { day: 'numeric', month: 'long' }))}</div></div><div class="wx-r"><button class="wx-p${wEd ? ' on' : ''}" data-act="w-edit">${wEd ? 'Done' : 'Edit'}</button><button class="ibtn" data-go="me" aria-label="Open Me"><span class="n" style="font-size:1.0625rem">${esc((USER ? USER.name : 'E').charAt(0).toUpperCase())}</span></button></div></div>
  ${login ? '<div class="card" style="display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:nowrap"><div><span class="m" style="margin:0">SYNC PAUSED</span><div style="font-size:0.875rem;margin-top:2px">Your login expired. Your data here is safe.</div></div><button class="mini" style="min-height:44px;flex:none" data-act="relogin">Sign in</button></div>' : ''}${wEd ? '' : backupBanner() + deloadLine()}
  <div class="wx-tabs" role="group" aria-label="Board">${[['gym', 'Gym day'], ['rest', 'Rest day']].map(([k, l]) => `<button class="wx-p${bd === k ? ' on' : ''}" data-act="w-board" data-k="${k}" aria-pressed="${bd === k}">${l}${au === k ? ' <small>TODAY</small>' : ''}</button>`).join('')}</div>
  ${wEd ? `<div class="wx-hint"><p>Drag the dots to move. ${lookOn() ? 'Style changes size and progress.' : 'Style changes the color and design.'}</p><button class="wx-p" data-act="w-looks">Board looks</button></div>` : ''}
  <div class="wx-grid${wEd ? ' ed' : ''}" id="wg">${L.map((o, i) => wTile(o, i, wEd ? 1 : 0)).join('')}${wEd || !L.length ? '<button class="wx-add" style="order:99" data-act="w-add">+ Add a widget</button>' : ''}</div>`;
};
function wToast(m, un) {
  if (skUp()) { SX.toast(m, un); return; }
  toast(m); const t = $('#toast'); if (!un || !t) return;
  const b = document.createElement('button'); b.textContent = 'Undo'; b.className = 'wx-un'; b.onclick = e => { e.stopPropagation(); un(); t.className = ''; }; t.append(b);
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.className = ''; }, 5000);
  if (hzOn() && active && /NEW BEST/.test(m)) hzBest(un);
}
const wSheet = html => { showModal(html); const m = $('#mdl'); if (m) m.classList.add('sheet'); };
function wStyle(w) {
  const o = wBoards()[wCur()].find(x => x.w === w); if (!o) return;
  const seg = (t, f, m, v) => `<div class="m" style="margin:16px 0 8px">${t}</div><div class="wx-r" style="flex-wrap:wrap">${Object.keys(m).map(k => `<button class="wx-o${v === k ? ' on' : ''}" data-act="w-opt" data-w="${w}" data-f="${f}" data-v="${k}" aria-pressed="${v === k}">${m[k]}</button>`).join('')}</div>`;
  const sug = (WSUG[w] || [['violet', 'soft'], ['contrast', 'solid'], ['sky', 'outline']]).concat([[WG[w][3], 'solid']]), lf = w === 'lift' ? wLifts() : [], b = $('#mdl .mdl-box'), y = b ? b.scrollTop : 0;
  wSheet(`<div class="n" style="font-size:1.5rem;margin:6px 0 12px">${WG[w][0]}</div><div class="wx-grid" inert>${wTile(o, 0, 2)}</div>
  ${lookOn() ? `<p style="margin:14px 0 0">Colors are part of ${LOOKS[lookOf()][0]}. Your own colors are kept for Classic.</p>` : `<div class="m" style="margin:16px 0 8px">SUGGESTED</div><div class="wx-r" style="flex-wrap:wrap">${sug.map(([c, d]) => `<button class="wx-o" data-act="w-sug" data-w="${w}" data-c="${c}" data-d="${d}"><i class="wx-i c-${c} d-${d}"></i>${WCO[c]} ${WDE[d].toLowerCase()}</button>`).join('')}</div>
  <div class="m" style="margin:16px 0 8px">COLOR</div><div class="wx-cs">${Object.keys(WCO).map(c => `<button class="${o.c === c ? 'on' : ''}" data-act="w-opt" data-w="${w}" data-f="c" data-v="${c}" aria-pressed="${o.c === c}"><i class="wx-i c-${c} d-solid">${o.c === c ? '&#10003;' : ''}</i>${WCO[c]}</button>`).join('')}</div>
  ${seg('DESIGN', 'd', WDE, o.d)}`}${WG[w][4] ? seg('SHOW PROGRESS AS', 's', lookOn() ? Object.assign({}, WSH, { num: 'Chart' }) : WSH, o.s || 'num') : ''}${WG[w][2].length > 1 ? seg('SIZE', 'z', Object.fromEntries(WG[w][2].map(z => [z, WSZ[z]])), o.z) : ''}
  ${lf.length > 1 ? `<label style="margin-top:16px">Lift<select data-act="w-lift">${lf.map(n => `<option ${n === (lf.includes(o.x) ? o.x : lf[0]) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}
  <button class="btn" style="margin-top:18px" data-act="mdl-close">Done</button>`);
  const nb = $('#mdl .mdl-box'); if (nb) nb.scrollTop = y;
}
/* ---------- change workout while one is open ---------- */
function startPicked(k, how, made) {
  const d = dayOf(k); if (!d) return;
  if (active && active.dayKey === k && !how) { act('resume', { dataset: {} }); return; }
  const n = active ? doneCount(active) : 0;
  if (active && n && !how) {
    wSheet(`<div class="n" style="font-size:1.5rem;margin:6px 0 6px">${esc(active.name)} is still open</div><p>You logged ${n} set${n === 1 ? '' : 's'}. What should happen to ${n === 1 ? 'it' : 'them'}?</p><button class="btn" data-act="sw-go" data-k="${esc(k)}" data-h="save">Save ${esc(active.name)}, start ${esc(d.name)}</button><button class="btn ghost" style="margin-top:8px" data-act="sw-go" data-k="${esc(k)}" data-h="drop">Throw ${esc(active.name)} away, start ${esc(d.name)}</button><button class="btn ghost" style="margin-top:8px" data-act="mdl-close">Keep ${esc(active.name)} open</button>`); return;
  }
  closeModal();
  if (active) { if (n && how === 'save') finishWorkout(true); else { active = null; timer = null; saveTimer(); } }
  tapeSel = null; trainSel = null; startSession({ week: nextWorkout().week, dayKey: k }, made);
}
function switchSheet() {
  const wk0 = nextWorkout().week;
  wSheet(`<div class="n" style="font-size:1.5rem;margin:6px 0 10px">Do another workout</div><div class="card list2">${DAYS.filter(d => !active || d.key !== active.dayKey).map(d => `<button class="li2" data-act="sw-go" data-k="${esc(d.key)}"><div><b>${esc(d.name)}</b><div class="dim sm">${d.exercises.length} exercises</div></div><span class="tag dash">${sessions.some(s => s.week === wk0 && s.dayKey === d.key) ? 'DONE' : 'TO DO'}</span></button>`).join('')}</div>`);
}
/* ---------- actions (return true when handled) ---------- */
function widgetAct(a, el) {
  if (a === 'sw-open') { switchSheet(); return true; }
  if (a === 'sw-go') { startPicked(el.dataset.k, el.dataset.h); return true; }
  if (!a.startsWith('w-') || !/^w-(edit|board|size|style|rm|add|new|opt|sug|lift|looks|look|reset|pick|prev|next|week|pq|pqu|kg|kgu|cyc|set|supps|rt|rx)$/.test(a)) return false;
  const k = todayKey(), D = el.dataset || {}, B = wBoards(), bd = wCur(), L = B[bd], te = el.closest && el.closest('.wx'), id = D.w || (te && te.dataset.w), i = L.findIndex(o => o.w === id);
  const put = (f, v) => { const d = ensureDay(k); if (v == null) delete d[f]; else d[f] = v; tidyDay(k); saveDaily(); render(); };
  const step = n => { const nx = nextWorkout(), c = DAYS.findIndex(d => d.key === (DAYS.some(x => x.key === tapeSel) ? tapeSel : nx.dayKey)); tapeSel = DAYS[(c + n + DAYS.length) % DAYS.length].key; render(); };
  switch (a) {
    case 'w-edit': wEd = !wEd; render(); break;
    case 'w-board': wBd = D.k; render(); break;
    case 'w-size': { const z = WG[id][2]; L[i].z = z[(z.indexOf(L[i].z) + 1) % z.length]; wSave(B); render(); break; }
    case 'w-style': wStyle(id); break;
    case 'w-rm': { const o = L.splice(i, 1)[0]; wSave(B); render(); wToast(WG[id][0] + ' removed', () => { const b = wBoards(); if (!b[bd].some(x => x.w === id)) b[bd].splice(i, 0, o); wSave(b); render(); }); break; }
    case 'w-add': { const l = Object.keys(WG).filter(w => !L.some(o => o.w === w)); wSheet(`<div class="n" style="font-size:1.5rem;margin:6px 0 10px">Add a widget</div>${l.map(w => `<button class="wx-gi" data-act="w-new" data-w="${w}"><i class="wx-i c-${WG[w][3]} d-solid w-${w}"></i><span><b>${WG[w][0]}</b><small>${WG[w][1]}</small></span></button>`).join('') || '<p>Every widget is already on this board.</p>'}`); break; }
    case 'w-new': { L.push(wNew(id)); wSave(B); closeModal(); render(); const t = document.querySelector('.wx[data-w="' + id + '"]'); if (t) t.scrollIntoView({ block: 'center' }); toast(WG[id][0] + ' added'); break; }
    case 'w-opt': L[i][D.f] = D.v; wSave(B); render(); wStyle(id); break;
    case 'w-sug': L[i].c = D.c; L[i].d = D.d; wSave(B); render(); wStyle(id); break;
    case 'w-lift': { const o = L.find(x => x.w === 'lift'); if (o) { o.x = el.value; wSave(B); render(); wStyle('lift'); } break; }
    case 'w-looks': wSheet(`<div class="n" style="font-size:1.5rem;margin:6px 0 4px">Board looks</div><p>The look changes every page. Your widget layout stays.</p>${lookList()}${lookOn() ? '<p style="margin:14px 0 0">Widget colors are part of ' + LOOKS[lookOf()][0] + '. Your own colors are kept for Classic.</p>' : '<div class="m" style="margin:18px 0 0">WIDGET COLORS, THIS BOARD</div>'}${lookOn() ? '' : Object.keys(WLK).map(x => `<button class="wx-gi" data-act="w-look" data-v="${x}"><span class="wx-sw">${['train', 'protein', 'weight', 'steps'].map(w => { const [c, d] = WLK[x][2](w); return `<i class="wx-i c-${c} d-${d}"></i>`; }).join('')}</span><span><b>${WLK[x][0]}</b><small>${WLK[x][1]}</small></span></button>`).join('')}<button class="btn ghost" style="margin-top:12px" data-act="w-reset">Reset this board</button>`); break;
    case 'w-look': case 'w-reset': { const old = JSON.parse(JSON.stringify(L)); if (a === 'w-reset') B[bd] = wDef()[bd]; else L.forEach(o => { [o.c, o.d] = WLK[D.v][2](o.w); }); wSave(B); closeModal(); render(); wToast(a === 'w-reset' ? 'Board reset' : WLK[D.v][0] + ' applied', () => { const b = wBoards(); b[bd] = old; wSave(b); render(); }); break; }
    case 'w-pick': tapeSel = D.k; render(); break;
    case 'w-prev': step(-1); break;
    case 'w-next': step(1); break;
    case 'w-week': { const n = nextWorkout(), s = sortedDesc().find(x => x.week === n.week && x.dayKey === D.k); if (s) go('summary', { id: s.id }); else if (active) startPicked(D.k); else { tapeSel = D.k; if (L.some(o => o.w === 'train')) { render(); toast(dayOf(D.k).name + ' picked. Tap Start'); } else { trainSel = D.k; trainSeg = 'plan'; go('train'); } } break; }
    case 'w-pq': { const d = ensureDay(k), v = +D.v, q = Object.assign({}, d.pq); if (q[D.m] === v) delete q[D.m]; else q[D.m] = v; if (Object.keys(q).length) d.pq = q; else delete d.pq; tidyDay(k); saveDaily(); buzz(15); render(); break; }
    case 'w-pqu': { const d = ensureDay(k), q = Object.assign({}, d.pq), l = PQM.filter(m => q[m[0]] != null).pop(); if (l) delete q[l[0]]; if (Object.keys(q).length) d.pq = q; else delete d.pq; tidyDay(k); saveDaily(); render(); break; }
    case 'w-kg': { const t = (daily[k] || {}).weight, lk = Object.keys(daily).filter(x => daily[x].weight > 0).sort().pop(), v = t > 0 ? t : lk && daily[lk].weight; if (!(v > 0)) break; const s = Math.round((dw(v) + 0.1 * +D.d) * 10) / 10; put('weight', +D.d ? (UW() === 'lb' ? rnd(fw(s)) : r1(s)) : v); break; }
    case 'w-kgu': put('weight', null); break;
    case 'w-set': put(D.f, (daily[k] || {})[D.f] === +D.v ? null : +D.v); break;
    case 'w-cyc': { const o = D.f === 'steps' ? wStepO() : wSleepO(), c = o.indexOf((daily[k] || {})[D.f]); put(D.f, c === o.length - 1 ? null : o[c + 1]); break; }
    case 'w-supps': wSheet(stackCard()); break;
    case 'w-rt': unlockAudio(); startTimer(+D.s, +D.s, '', null, true); render(); break;
    case 'w-rx': stopTimer(false); render(); break;
  }
  return true;
}
/* ---------- hold to edit, drag to move ---------- */
(() => {
  let hold = 0, hx = 0, hy = 0;
  document.addEventListener('pointerdown', e => {
    wSwallow = false; const t = e.target.closest('#wg .wx'); if (!t || $('#mdl')) return;
    const mv = e.target.closest('.mv'); if (mv) { wMove(e, mv); return; }
    if (wEd) return; hx = e.clientX; hy = e.clientY; clearTimeout(hold);
    hold = setTimeout(() => { wSwallow = true; wEd = true; buzz(20); render(); }, 550);
  });
  document.addEventListener('pointermove', e => { if (hold && Math.hypot(e.clientX - hx, e.clientY - hy) > 10) { clearTimeout(hold); hold = 0; } });
  ['pointerup', 'pointercancel'].forEach(x => document.addEventListener(x, () => { clearTimeout(hold); hold = 0; if (wSwallow) setTimeout(() => { wSwallow = false; }, 80); }));
  document.addEventListener('click', e => { if (wSwallow) { wSwallow = false; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest('#wg .wx')) e.preventDefault(); });
  document.addEventListener('keydown', e => {
    const m = e.target.closest && e.target.closest('#wg .mv'), d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!m || !d) return; e.preventDefault();
    const w = m.closest('.wx').dataset.w, B = wBoards(), L = B[wCur()], i = L.findIndex(o => o.w === w), j = i + d; if (j < 0 || j >= L.length) return;
    L.splice(j, 0, L.splice(i, 1)[0]); wSave(B); render(); const f = document.querySelector('.wx[data-w="' + w + '"] .mv'); if (f) f.focus();
  });
})();
/* Only the CSS order changes while dragging, so the finger never loses the widget. Saved on drop. */
function wMove(e, mv) {
  e.preventDefault(); const t = mv.closest('.wx'), r = t.getBoundingClientRect(), gh = t.cloneNode(true), dx = e.clientX - r.left, dy = e.clientY - r.top, B = wBoards(), L = B[wCur()];
  let last = 0, x = e.clientX, y = e.clientY; wDrag = true;
  gh.classList.add('wx-gh'); gh.style.width = r.width + 'px'; gh.style.height = r.height + 'px'; const w = document.createElement('div'); w.className = 'ed'; w.append(gh); document.body.append(w); t.classList.add('wx-dg');
  try { mv.setPointerCapture(e.pointerId); } catch (er) {}
  const place = () => {
    gh.style.left = x - dx + 'px'; gh.style.top = y - dy + 'px'; if (performance.now() - last < 220) return;
    const o = document.elementsFromPoint(x, y).map(n => n.closest('#wg .wx')).find(Boolean); if (!o || o === t) return;
    const a = L.findIndex(q => q.w === t.dataset.w), b = L.findIndex(q => q.w === o.dataset.w); L.splice(b, 0, L.splice(a, 1)[0]); last = performance.now();
    const all = [...document.querySelectorAll('#wg .wx')], was = all.map(n => n.getBoundingClientRect()); all.forEach(n => { n.style.order = L.findIndex(q => q.w === n.dataset.w); });
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) all.forEach((n, i) => { const c = n.getBoundingClientRect(), mx = was[i].left - c.left, my = was[i].top - c.top; if ((mx || my) && n.animate) n.animate([{ transform: `translate(${mx}px,${my}px)` }, { transform: 'none' }], { duration: 200, easing: 'ease-out' }); });
  };
  const loop = () => { if (!wDrag) return; const s = y < 90 ? -7 : y > innerHeight - 130 ? 7 : 0; if (s) { window.scrollBy(0, s); place(); } requestAnimationFrame(loop); };
  const move = v => { x = v.clientX; y = v.clientY; place(); };
  const end = () => { if (!wDrag) return; wDrag = false; w.remove(); mv.removeEventListener('pointermove', move); wSave(B); window.mxNeedRender = false; render(); };
  mv.addEventListener('pointermove', move); mv.addEventListener('pointerup', end); mv.addEventListener('pointercancel', end); mv.addEventListener('lostpointercapture', end); place(); loop();
}
