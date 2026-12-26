/* MetriX Train: the Stack look, the engine. Classic script, loaded after the other app files and before js-stack-food, js-stack-pages and js-stack-coach.
   Stack is a layer of its own in a shadow root (#sx, styles in stack.css). It reads the same data as every other look and writes it through the same
   actions, so nothing here is a second copy: `sync()` turns sessions, active, daily, food and settings into what is drawn, after every render().
   Home is up to four widgets over a wallet of four slabs (Train, Food, Body, Weeks). Everything else is a page (js-stack-pages.js).
   Everything moves with springs in one loop, and the background is one canvas per place. Both stop when nothing moves.
   Approved sample: the reactive sample, 2026-12-25. Colors: black page, one color per workout. */
'use strict';
const skOn = () => lookOf() === 'stack';
const skHere = () => skOn() && isAuthed();          // Stack draws the app
const skUp = () => skHere() && SX.ready;            // and its layer is on the screen
const SX = { parts: [], host: null, ready: false, route: (n, p) => { SX.want = [n, p]; skPaint(); } };
/* the open exercise belongs to the workout list (js-core.js). Stack has its own word "open", for the open slab */
const sxOpen = v => { if (v != null) open = v; return open; };
const sxAct = (a, d) => act(a, { dataset: Object.assign({}, d), closest: () => null, classList: { toggle() {}, contains: () => false }, setAttribute() {} });
function skPaint() {
  const on = skOn() && isAuthed(); if (SX.host) SX.host.hidden = !on; document.documentElement.classList.toggle('sx-on', on); if (!on) return;
  if (!SX.host) { SX.parts.forEach(f => f()); return; }
  if (SX.ready) SX.paint();
}
function skTick() { if (SX.ready && isAuthed()) SX.tick(); }

SX.parts.push(() => {
const host = SX.host = document.createElement('div'); host.id = 'sx'; host.style.visibility = 'hidden'; document.body.appendChild(host);
const root = host.attachShadow({ mode: 'open' });
root.innerHTML = `<link rel="stylesheet" href="stack.css?v=${VERSION}"><div id="phone"><header id="top"><h1></h1><button id="me" aria-label="You: profile, settings and every page"></button></header><div id="slabs"></div><div id="veil"></div>
<form id="box" autocomplete="off"><input id="say" aria-label="Tell MetriX anything" enterkeyhint="done"><button type="button" class="in" data-a="code" aria-label="Scan a barcode"><svg viewBox="0 0 24 24"><path d="M4 7V5h3M17 5h3v2M20 17v2h-3M7 19H4v-2M8 9v6M12 9v6M16 9v6"/></svg></button><button type="button" class="in" data-a="photo" aria-label="Photo of your food"><svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg></button><button type="button" class="in" data-a="voice" aria-label="Say it"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg></button><button class="snd" aria-label="Add"><svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button></form>
<div id="ideas"></div><div id="sheet" role="dialog" aria-label="Choices"></div><div id="toast" role="status"></div></div>`;
const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)], phone = $('#phone');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const buzz = p => { try { if (settings.vibrate && navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), X = '<svg viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></svg>';

/* Springs: every moving thing keeps its speed when you grab it. The loop stops when nothing moves. */
/* Springs: every moving thing keeps its speed when you grab it. The loop stops when nothing moves. */
const springs = new Set(); let raf = 0, tPrev = 0;
class Spring {
  constructor(v, k, c, paint) { Object.assign(this, { v, to: v, s: 0, k, c, paint }); }
  go(to, s) { this.to = to; if (s != null) this.s = s; if (calm) { this.v = to; this.s = 0; this.paint(); return; } springs.add(this); wake(); }
  set(v) { springs.delete(this); this.v = this.to = v; this.s = 0; this.paint(); }
}
function wake() { if (!raf) { tPrev = performance.now(); raf = requestAnimationFrame(step); } }
function step(t) {
  const dt = Math.min(.032, (t - tPrev) / 1000); tPrev = t;
  for (const p of springs) {
    for (let i = 0; i < 4; i++) { const h = dt / 4; p.s += (p.k * (p.to - p.v) - p.c * p.s) * h; p.v += p.s * h; }
    if (Math.abs(p.s) < 2 * p.eps0 && Math.abs(p.to - p.v) < p.eps0) { p.v = p.to; p.s = 0; springs.delete(p); }
    p.paint(); if (p.tick) p.tick();
  }
  raf = springs.size ? requestAnimationFrame(step) : 0;
}
Spring.prototype.eps0 = .15;


/* ---------- colors: every workout has its own, the page stays black ---------- */
const WC = { lowerB: '#ff8a4c', push: '#b9a0ff', pull: '#6fd392', lowerA: '#ffb3d1', upper: '#8fd0ff' }, WCX = ['#ff8a4c', '#b9a0ff', '#6fd392', '#ffb3d1', '#8fd0ff', '#f1d36b', '#e8e2d4'];
/* a color picked by hand is kept in settings.wcol, one per workout. All of them read well on black and carry dark text */
const HUES = [['Orange', '#ff8a4c'], ['Apricot', '#ffc08a'], ['Yellow', '#f1d36b'], ['Lime', '#c6e36c'], ['Green', '#6fd392'], ['Teal', '#62d5cb'], ['Sky', '#8fd0ff'], ['Violet', '#b9a0ff'], ['Orchid', '#e79bf0'], ['Pink', '#ffb3d1'], ['Coral', '#ff9a94'], ['Sand', '#e8e2d4']];
const colorOf = k => (settings.wcol || {})[k] || WC[k] || WCX[Math.max(0, DAYS.findIndex(d => d.key === k)) % WCX.length];
const PAL = { a: '#0d0d0c', b: '#23211f', k: .5 }, COLORS = ['#ff8a4c', '#f1eee6', '#b9a0ff', '#6fd392', '#8fd0ff'];
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lum = a => { const q = a.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * q[0] + .7152 * q[1] + .0722 * q[2]; };
const onC = () => colorOf(dayK), wcol = () => { host.style.setProperty('--wc', hmC()); if (SX.ready && SX.tint) SX.tint(); }, hmC = () => { const t = SX.theme && SX.theme('home'); return t ? t.h : onC(); };
const trC = () => { const t = SX.theme && SX.theme('train'); return t ? t.h : onC(); }, iron = () => hx(trC()), mix = (a, b, t) => { const p = hx(a), q = hx(b); t = clamp(t, 0, 1); return '#' + p.map((v, k) => Math.round(v + (q[k] - v) * t).toString(16).padStart(2, '0')).join(''); };

/* ---------- the week plan: which workout belongs to which weekday, Monday first. Saved in settings.wplan once it is changed.
   Until then it is read from the days each workout was really done on, then from the training days ---------- */
const DN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], wd0 = k => (kDate(k).getDay() + 6) % 7;
function plan() {
  const s = settings.wplan; if (Array.isArray(s) && s.length === 7) return s.map(k => k && dayOf(k) ? k : null);
  const out = Array(7).fill(null), since = kAdd(todayKey(), -35), c = {}; sessions.forEach(x => { const k = dkey(x.finishedAt); if (k >= since && dayOf(x.dayKey)) { const q = x.dayKey + '|' + wd0(k); c[q] = (c[q] || 0) + 1; } });
  const used = new Set(); Object.keys(c).filter(q => c[q] > 1).sort((a, b) => c[b] - c[a]).forEach(q => { const [k, d] = q.split('|'); if (!used.has(k) && !out[d]) { out[d] = k; used.add(k); } });
  const free = tdays().map(t => (t + 6) % 7).sort((a, b) => a - b).filter(d => !out[d]), more = [0, 1, 2, 3, 4, 5, 6].filter(d => !out[d] && !free.includes(d)); DAYS.filter(d => !used.has(d.key)).forEach(d => { const i = free.length ? free.shift() : more.shift(); if (i != null) out[i] = d.key; }); return out;
}
function savePlan(p) { settings.wplan = p; settings.tdays = p.map((k, i) => k ? (i + 1) % 7 : -1).filter(x => x >= 0).sort(); saveSettings(); }
const wkDone = k => { const w = nextWorkout().week; return sessions.some(s => s.week === w && s.dayKey === k); }, today0 = () => wd0(todayKey());
const planned = () => { if (settings.override) return settings.override.dayKey; const k = plan()[today0()]; return k && !wkDone(k) ? k : nextWorkout().dayKey; };
const restDay = () => !active && !doneToday() && !plan()[today0()];

/* ---------- what is drawn, read from the app's data ---------- */
let H = 0, W = 0, st = null, order = ['train', 'food', 'body', 'week'], open = null, pickT, dayK = DAYS[0].key, C = null, LIFTS = [], pick = null, dr = null;
const HOME = 88, STRIP = 68, FOOT = 92, IDS = ['train', 'food', 'body', 'week'];
const G = () => settings.goals, tk = () => todayKey(), num = v => Math.round(v).toLocaleString('en'), hmm = v => { const m = Math.round(v * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
/* exercise names inside a sentence: small letters, but names of people and places keep theirs */
const low = s => { const t = String(s).replace(/\b(?!Romanian|Smith|Bulgarian|Pallof|Arnold|Nordic|Pendlay|Zercher|Swiss|EZ|RDL)[A-Z][a-z]+/g, w => w.toLowerCase()); return t.charAt(0).toUpperCase() + t.slice(1); }, mid = s => { const t = low(s); return /^(Romanian|Smith|Bulgarian|Pallof|Arnold|Nordic|Pendlay|Zercher|Swiss|EZ|RDL)/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); };
const lastWk = () => Object.keys(daily).filter(k => daily[k].weight > 0 && k <= tk()).sort().pop();
/* the workout Stack shows before it is started: the same object startSession makes, kept until the first set, so sliding a weight never starts one */
function draft(k) {
  const key = [k, sessions.length, tk(), deloadOn(), JSON.stringify(settings.goals && settings.inc), settings.bellInc].join(); if (dr && dr.key === key) return dr.c;
  dr = { key, c: bump(newSession({ week: nextWorkout().week, dayKey: k })) }; return dr.c;
}
/* every set reached the top of its range last time: the heaviest sets start one step up. The lighter ones stay as they were */
function bump(c) { c.exercises.forEach(x => { const ex = exOf(x), pv = prevFor(ex, c.id), sg = pv && !ex.noWeight && !c.deload && suggest(ex, pv); if (sg && sg.apply) { const top = Math.max(...x.sets.map(t => t.w)); x.sets.forEach(t => { if (t.w === top) { t.w = sg.apply; t.r = ex.lo || t.r; } }); x.up = 1; } }); return c; }
SX.bump = bump;
const cid = () => active ? active.id : null;
function liftOf(x) {
  const ex = exOf(x), nw = !!ex.noWeight, pv = prevFor(ex, cid()), po = exOpt(x.name), d = t => [nw ? 0 : r1(dw(t.w || 0)), t.r], b = bestSet(x.name, cid()), j = x.sets.findIndex(t => !t.done), t = x.sets[j < 0 ? x.sets.length - 1 : j] || { w: 0, r: ex.lo || 8 }, kind = nw ? 'body' : (settings.exKind || {})[x.name] || classify(x.name) || 'stack', s = nw ? 0 : incD(ex), v = nw ? 0 : dw(t.w || 0), u = UW();
  const l = { id: x.name, n: low(x.name), s: x.sets.length, lo: ex.lo, hi: ex.hi, rest: (ex.rest || [90])[0], rest2: (ex.rest || [90, 90])[1], st: s, min: s ? rnd(v % s > s - .01 ? 0 : v % s) : 0, last: pv ? pv.sets.map(d) : [d(t)], best: b ? d(b) : [0, 0], first: !pv, kind, nw, ps: po.ps, bar: kind === 'bar' ? r1(dw(barOf(x.name))) : 0, side: ex.side, tip: ex.cue || '', note: notes[x.name], skip: !!x.skipped, up: x.up, warm: x.warm || [], off: x.off };
  l.unit = kind === 'body' ? '' : kind === 'bell' ? po.ps ? u + ' each hand' : u : po.ps ? u + ' each side' : ex.wlabel || u; return l;
}
let ex0 = 0;
function sync() {
  const dn = doneToday(), done = !active && !!dn && !pick; if (active) pick = null;
  dayK = active ? active.dayKey : done ? dn.dayKey : pick && dayOf(pick) ? pick : planned(); C = active || (done ? dn : draft(dayK)); wcol();
  LIFTS = C.exercises.map(liftOf); if (!LIFTS.length) LIFTS = [{ id: '', n: 'No exercises yet', s: 1, lo: 8, hi: 12, rest: 90, st: 0, min: 0, last: [[0, 8]], best: [0, 0], first: 1, kind: 'body', nw: 1, tip: '', warm: [], none: 1 }];
  ex0 = clamp(ex0, 0, LIFTS.length - 1); const d = daily[tk()] || {}, w = st ? st.w : 0;
  st = { log: C.exercises.map((x, i) => x.sets.filter(t => t.done).map(t => [LIFTS[i].nw ? 0 : r1(dw(t.w)), t.r])), get ex() { return ex0; }, set ex(v) { ex0 = v; if (active) sxOpen(v); }, w, done, sess: dn, meals: meals(tk()), weight: d.weight > 0 ? d.weight : null, sleep: d.sleep, steps: d.steps };
  if (!st.log.length) st.log = [[]]; MODS.clear();
}
/* one plate per food logged today. Kept between renders, so a plate that is already down does not fall again */
const plateOf = new Map();
function meals(k) { return dayFood(k).map(e => { let m = plateOf.get(e.id); if (!m) plateOf.set(e.id, m = { id: e.id }); return Object.assign(m, { e, n: e.name || 'Food', p: Math.round(e.p || 0), k: Math.round(e.kcal || 0) }); }); }
const prot = () => Math.round(foodTot(tk()).p), pGoal = () => G().protein > 0 ? G().protein : 0, pMet = () => pGoal() ? metV(prot(), pGoal()) : true;
const nSets = () => active ? doneCount(active) : 0, live = () => !!active;
const D0 = () => ({ n: C.name || (dayOf(dayK) || DAYS[0]).name });
const fs = (l, s) => l.kind === 'body' ? s[0] ? `+${s[0]} × ${s[1]}` : `${s[1]} reps` : `${s[0]} × ${s[1]}`;
const front = () => { const g = pGoal(), lw = lastWk(); if (active || !st.done && !restDay()) return 'train'; if (g && !pMet()) return 'food'; return !lw || Math.round((kDate(tk()) - kDate(lw)) / 864e5) >= 7 ? 'body' : 'week'; };
const wkOf = () => { const w = nextWorkout().week, all = Math.max(P.weeks || 8, w), by = n => DAYS.filter(d => sessions.some(s => s.week === n && s.dayKey === d.key)).length, from = all > 8 ? clamp(w - 5, 1, all - 7) : 1; return { w, n: by(w), of: DAYS.length, l: Array.from({ length: Math.min(8, all) }, (_, i) => [from + i, by(from + i)]) }; };

/* ---------- slabs ---------- */
$('#slabs').innerHTML = IDS.map(id => `<section class="slab ${id}" id="${id}" tabindex="0" role="button" aria-label="${id}"><div class="strip"></div><div class="peek"></div><div class="hero"></div><div class="full"></div></section>`).join('');
const el = {}, Y = {};
/* At rest the slabs sit low like cards in a wallet, each one behind a little narrower. They square up as the stack comes up */
const wallet = id => { const i = order.indexOf(id); return 1 - (3 - i) * .034 * clamp(1 - T.v, 0, 1) * (editing ? 0 : clamp(Y[id].v / topY(i), 0, 1)); };
IDS.forEach(id => { el[id] = $('#' + id); Y[id] = new Spring(900, 260, 27, () => { el[id].style.transform = `translate3d(0,${Y[id].v}px,0) scale(${wallet(id)})`; }); });
$('#train').insertAdjacentHTML('beforeend', `<div id="stage"><div id="shaft"></div><div id="rod"></div><div id="pin"></div><div id="bar"></div><div id="bells"><i class="shelf"></i></div><div id="tank"><i></i><em></em><span>Slide up to add weight</span></div><button id="barb" data-a="bar"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div id="kg"><b></b><span></span></div></div><div id="pr"></div>`);
$('#food').insertAdjacentHTML('beforeend', '<div class="area" id="plates"></div>');
$('#body').insertAdjacentHTML('beforeend', '<div class="area" id="wt"></div>');
$('#week').insertAdjacentHTML('beforeend', '<div class="area" id="wk"></div>');
const stage = $('#stage'), box = $('#box'), say = $('#say');
const vis = () => H - FOOT - STRIP * 3 - HOME;
const boxY = new Spring(0, 260, 27, () => { box.style.transform = `translate3d(0,${boxY.v}px,0)`; });
function arrange(jump) {
  order.forEach((id, i) => {
    const e = el[id], role = open === id ? 'open' : i ? 'strip' : 'hero';
    e.style.zIndex = i + 1; e.className = `slab ${id} is-${role}`;
    e.setAttribute('role', role === 'open' ? 'group' : 'button');
    const at = open ? order.indexOf(open) : -1;
    const y = editing ? H + 60 : open === id ? 0 : open && i > at ? H + 40 : homeY(i);
    jump ? Y[id].set(y) : Y[id].go(y);
  });
  const hide = open === 'train' || open === 'week' || editing || phone.classList.contains('pal');
  boxY.go(hide ? 140 : 0);
  if (!st.done && !jump) scroll.go(restTop(pinS.to));
  box.classList.toggle('bd', open === 'body'); say.placeholder = open === 'food' ? 'What did you eat?' : open === 'body' ? 'Weight, sleep or steps' : 'Tell me anything';
  place();
}
/* Same picture on the home screen and in the open page: only its room changes. */
const room = (e, top, h) => { e.style.top = top + 'px'; e.style.height = h + 'px'; };
function heroEnd(id) { const h = el[id].querySelector('.hero'), l = h.lastElementChild; return l ? l.offsetTop + l.offsetHeight : 0; }
function place() {
  if (W4.length) fresh4();
  for (const [id, a] of [['food', '#plates'], ['body', '#wt'], ['week', '#wk']]) {
    const e = $(a), isOpen = open === id, isHero = order[0] === id && !open;
    e.style.opacity = isOpen || isHero ? 1 : 0;
    if (isOpen) { const top = 72 + el[id].querySelector('.full .pad').offsetHeight + 18; room(e, top, id === 'food' ? H - top - 100 : Math.max(110, (H - top) * (id === 'week' ? .4 : .46))); }
    else if (isHero) { const top = heroEnd(id) + 18; room(e, top, Math.max(60, vis() - top - 18)); }
  }
  const bw = el.body.querySelector('.below'), kw = el.week.querySelector('.below');
  if (bw && open === 'body') bw.style.top = $('#wt').offsetTop + $('#wt').offsetHeight + 34 + 'px';
  if (kw && open === 'week') kw.style.top = $('#wk').offsetTop + $('#wk').offsetHeight + 18 + 'px';
  drawPlates(); drawWeight(); sizeStage(); stir();
}

/* ---------- words on each slab, from logged data only ---------- */
const dayTxt = k => { const n = Math.round((kDate(tk()) - kDate(k)) / 864e5); return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : kDate(k).toLocaleDateString('en-US', n < 7 ? { weekday: 'long' } : { month: 'long', day: 'numeric' }); };
const plate = (p, s) => p === 1 ? '1 ' + s : `${p} ${s}s`;
const MB = id => `<button class="x mb" data-pg="${id}" aria-label="Everything in here"><svg viewBox="0 0 24 24"><path d="M5 7.5h14M5 12h14M5 16.5h14"/></svg></button>`, lk = l => `<div class="lk">${l.map(([t, g]) => `<button data-pg="${g}">${t}</button>`).join('')}</div>`;
const barTop = (t, r) => `<div class="bar" data-grab><button class="x" data-a="close" aria-label="Close">${X}</button><span>${t}</span>${r}</div>`;
let done0 = null;
function words() {
  const p = prot(), g = pGoal(), left = Math.round(g - p), lw = lastWk(), kg1 = lw ? r1(dw(daily[lw].weight)) + ' ' + UW() : '', wk = wkOf(), l0 = LIFTS[0], on = live(), n = nSets(), rd = restDay(), dn = st.sess, late = new Date().getHours() >= 17;
  const wn = { train: 'Train', food: 'Food', body: 'Body', week: 'Weeks' }, S = (id, a, b) => { el[id].querySelector('.strip').innerHTML = `<span>${a}</span><b>${b}</b>`; };
  const Hh = (id, t, s, x) => { el[id].querySelector('.hero').innerHTML = `<div class="big">${t}</div><div class="sub">${s}</div>${x || ''}`; };
  const name = esc(D0().n), pl = plan()[today0()], food1 = !g ? p + ' g' : left > 0 && !pMet() ? left + ' g to go' : p + ' g, met';
  $('#top h1').textContent = new Date().toLocaleDateString('en-US', { weekday: 'long' }); $('#me').textContent = (USER ? USER.name : 'E').charAt(0).toUpperCase();
  S('train', wn.train, st.done ? name + ', done' : on ? plate(n, 'set') + ' in' : name); S('food', wn.food, food1); S('body', wn.body, kg1 || 'No weight yet'); S('week', wn.week, `${wk.n} of ${wk.of}`);
  const why = dayK === pl ? `It is what your plan has for ${DN[today0()]}.` : pick && pl ? `You swapped it in for ${esc((dayOf(pl) || {}).name)}.` : rd ? 'Today is a rest day, so only if you want to.' : 'It is the next one that is not done this week.';
  const first = l0.none ? 'Add exercises in Program.' : `First up, ${esc(mid(l0.id))}${l0.first ? ', for the first time.' : `, ${fs(l0, l0.last[0])} last time.`}`;
  if (st.done) Hh('train', `${name} is done.`, `${doneCount(dn)} sets, ${num(dw(volume(dn)))} ${UW()} moved.`);
  else Hh('train', on ? `Back to ${esc(mid(LIFTS[st.ex].id))}.` : rd ? `${name} is next.` : `${name} ${late ? 'tonight' : 'today'}.`, on ? n ? `${plate(n, 'set')} in. Everything is where you left it.` : 'Nothing logged yet.' : `${why} ${first}`, `<div class="go">${on ? 'Carry on' : 'Start'}</div>${on ? '' : '<button class="alt" data-a="plan">Train something else</button>'}`);
  Hh('food', !g ? `${p} g of protein today.` : left > 0 && !pMet() ? `${left} g of protein to go.` : 'Protein is done.', !g ? 'Set a protein goal in Targets to see how much is left.' : left > 0 && !pMet() ? (st.done ? 'You trained today, so this is the one that counts now.' : left > 60 ? 'Two proper meals would do it.' : left > 25 ? 'One plate of chicken gets you there or close.' : 'A yogurt or a shake closes it.') : `${p} g today. Nothing else to do here.`);
  const gw = G().weight; Hh('body', st.weight ? `${kg1} today.` : lw ? 'When did you last weigh in?' : 'No weight yet.', st.weight ? gw > 0 ? `${r1(Math.abs(dw(gw) - dw(st.weight)))} ${UW()} from your goal of ${r1(dw(gw))}.` : 'Set a goal in Targets to see the distance.' : lw ? `${dayTxt(lw)}, at ${kg1}. Say a number below and the line picks up again.` : 'Say a number below and your line starts.');
  const nx = nextWorkout(), nn = esc((dayOf(nx.dayKey) || DAYS[0]).name); Hh('week', `Week ${wk.w}, ${wk.n} of ${wk.of}.`, wk.n >= wk.of ? 'Every workout of this week is done.' : `${nn} is next.`);
  const Pk = (id, t, b) => { el[id].querySelector('.peek').innerHTML = `<em>${wn[id]}</em>${t}${b ? `<b>${b}</b>` : ''}`; };
  Pk('train', on ? `<span>${esc(LIFTS[st.ex].n)}</span>` : st.done ? `<span>${name}, done</span>` : `<button class="alt" data-a="plan" aria-label="${name}, change today's workout">${name}${X}</button>`, on ? 'Carry on' : st.done ? '' : 'Start'); Pk('food', `<span>${food1}</span>`); Pk('body', `<span>${kg1 || 'Weigh in'}</span>`); Pk('week', `<span>${wk.n} of ${wk.of}</span>`);
  IDS.forEach(id => el[id].setAttribute('aria-label', open === id ? wn[id] : 'Open ' + wn[id]));
  const tr = el.train.querySelector('.full'), key = st.done ? 'd' + dn.id + doneCount(dn) : 'w';
  if (st.done && done0 !== key) tr.innerHTML = barTop(name, MB('train')) + `<div class="pad"><div class="big">${num(dw(volume(dn)))} ${UW()} moved.</div><ul class="done-list">${LIFTS.map((l, i) => st.log[i].length ? `<li><button data-pg="ex:${esc(l.id)}"><span>${esc(l.n)}</span><span>${st.log[i].map(s => fs(l, s)).join(', ')}</span></button></li>` : '').join('')}</ul>${lk([['Summary', 'ses:' + dn.id], ['Edit', 'edits:' + dn.id]])}<button class="lnk2" data-a="plan">Train again today</button></div>`;
  else if (!st.done && !$('#log')) {
    tr.innerHTML = barTop('<button class="day" data-a="plan" id="cnt"></button>', `<div class="hr">${MB('train')}<button class="fin" data-a="finish">Finish</button></div>`) + `<div class="pad"><div class="nm"><button class="name" data-a="list"></button><button id="gear" data-a="gear"></button><button class="kind" data-pg="opt">Change</button></div><div class="pair" role="group" aria-label="Superset"></div><div class="sets"></div><div class="hardq"></div></div>
    <div class="dock"><div id="reps" role="group" aria-label="Reps">${Array.from({ length: 50 }, (_, i) => `<button data-a="rep" data-v="${i + 1}" tabindex="-1" aria-label="${i + 1} reps">${i + 1}</button>`).join('')}</div><div class="cpr"><button class="cap" data-a="cap"></button><button id="endx" data-a="endx" hidden>Finish here</button></div><div class="lgr"><button id="log" data-a="log"><i></i><span></span><em aria-hidden="true"></em></button><button id="mic" data-do="talk" aria-label="Something is different today"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg></button></div></div>`;
    $('#reps').addEventListener('scroll', repScroll, { passive: true });
  }
  done0 = key; stage.style.display = st.done ? 'none' : '';
  const kc = Math.round(foodTot(tk()).kcal);
  el.food.querySelector('.full').innerHTML = barTop('Today', MB('food')) + `<div class="pad"><div class="big">${!g ? p + ' g today.' : left > 0 && !pMet() ? left + ' g to go.' : p + ' g, met.'}</div><div class="sub">${settings.hideCal || !kc ? '' : `About ${num(kc)} kcal so far. `}${st.meals.length ? 'Hold a plate to pick it up, then drop it in the bin. Tap it to fix it.' : 'Nothing yet. Type, say, scan or photograph what you ate.'}</div>${lk([['Whole day', 'day'], ['Saved foods', 'saved'], ['Supplements', 'supps'], ['Targets', 'targets']])}</div>`;
  el.body.querySelector('.full').innerHTML = barTop('Body', MB('body')) + `<div class="pad"><div class="big" id="wnow">${kg1 || 'No weight yet.'}</div><div class="sub" id="wday">${lw ? `${dayTxt(lw)}. Slide along the line.` : 'Type it below, like 70 kg.'}</div>${lk([['Log weight', 'weight'], ['Photos', 'photos'], ['Measurements', 'measure'], ['Check-in', 'checkin']])}</div><div class="below"><button class="row" data-pg="sleep"><span>Sleep last night</span><span>${st.sleep > 0 ? hmm(st.sleep) : 'Not logged'}</span></button><button class="row" data-pg="steps"><span>Steps today</span><span>${st.steps > 0 ? num(st.steps) : 'Not logged'}</span></button><button class="row" data-pg="targets"><span>Goal</span><span>${gw > 0 ? r1(dw(gw)) + ' ' + UW() : 'Not set'}</span></button></div>`;
  const lf = wLifts().slice(0, 2).map(nm => { const v = liftLine(nm), b = bestSet(nm); if (v.length < 2) return ''; const lo = Math.min(...v), hi = Math.max(...v); return `<button class="lift" data-pg="ex:${esc(nm)}"><b>${esc(low(nm))}</b><span>Best ${r1(dw(b.w))} × ${b.r}</span><svg viewBox="0 0 84 38" aria-hidden="true"><polyline points="${v.map((x, i) => `${(3 + i * 78 / (v.length - 1)).toFixed(1)},${(34 - (x - lo) / (hi - lo || 1) * 30).toFixed(1)}`).join(' ')}"/></svg></button>`; }).join('');
  el.week.querySelector('.full').innerHTML = barTop(`${P.weeks || 8} week program`, MB('week')) + `<div class="pad"><div class="big">Week ${wk.w}, ${wk.n} of ${wk.of}.</div><div class="sub">${wk.n >= wk.of ? 'Every workout of this week is done.' : `${nn} is next.`}</div>${lk([['Review', 'review'], ['Calendar', 'cal'], ['Trends', 'trends'], ['Muscles', 'muscles']])}</div><div class="below">${lf || '<div class="row"><span>Your lifts show here after two workouts.</span></div>'}</div>`;
  $('#wk').innerHTML = `<div class="cols">${wk.l.map(([w, c]) => `<div class="${w === wk.w ? 'cur' : ''}"><span>${w}</span>${Array.from({ length: wk.of }, (_, j) => `<i class="${j < c ? 'on' : ''}"></i>`).join('')}</div>`).join('')}</div>`; wkSel = clamp(wk.l.findIndex(x => x[0] === wk.w), 0, 7);
}
/* estimated one rep max of a lift, one number per workout, oldest first */
const liftLine = nm => sessions.slice().sort((a, b) => a.finishedAt - b.finishedAt).map(s => { const x = s.exercises.find(e => e.name === nm && !e.skipped && !e.adj), d = x && x.sets.filter(t => t.done); return d && d.length ? Math.max(...sideConv(x, d, nm).map(t => score(t.w, t.r))) : null; }).filter(x => x != null);

/* ---------- food plates ---------- */
function drawPlates() {
  const a = $('#plates'), h = a.clientHeight; if (!h) return;
  const g = pGoal() || 140, tot = Math.max(g, st.meals.reduce((x, m) => x + m.p, 0)), min = 30; let y = 0;
  a.innerHTML = '<div class="goal">' + (prot() < pGoal() ? pGoal() + ' g' : '') + '</div>';
  const hs = st.meals.map(m => Math.max(min, m.p / tot * h - 4)), sum = hs.reduce((x, v) => x + v + 4, 0), f = sum > h ? h / sum : 1;
  if (sum > h - 30) a.firstChild.textContent = '';
  st.meals.forEach((m, i) => {
    const b = document.createElement('button'), mh = hs[i] * f; b.className = 'meal'; b.dataset.v = i; b.m = m;
    b.style.height = mh + 'px'; const base = -y; y += mh + 4;
    b.innerHTML = `<span>${esc(m.n)}</span><span>${m.src === 'est' ? '<small>estimate</small> ' : ''}${m.p} g</span>`; if (mh < 20) b.style.fontSize = '13px';
    a.append(b);
    b.base = base; const paint = () => { b.style.transform = `translate3d(0,${base + sp.v}px,0)`; };
    const sp = new Spring(0, 320, 20, paint); paint();
    if (m.y0 != null && m.y0 !== base && !m.fresh) { sp.set(m.y0 - base); let hit = 0; sp.tick = () => { if (!hit && sp.v > -2) { hit = 1; buzz(10); } }; sp.go(0); } m.y0 = base;
    if (m.fresh) { const d = m.fresh; delete m.fresh; sp.set(-h - 200); let hit = 0; sp.tick = () => { if (!hit && sp.v > -2) { hit = 1; buzz(14); FD.food.shock(W / 2, a.offsetTop + h + base); } }; setTimeout(() => sp.go(0), 180 + d * 110); }
  });
}
/* ---------- weight line: real weigh-ins only, dotted over a gap ---------- */
function drawWeight(sel) {
  const a = $('#wt'), w = a.clientWidth, h = a.clientHeight; if (!h) return; const since = kAdd(tk(), -90); let ks = Object.keys(daily).filter(k => daily[k].weight > 0 && k <= tk()).sort(); const rec = ks.filter(k => k >= since); ks = rec.length > 1 ? rec : ks.slice(-12);
  if (!ks.length) { a.innerHTML = ''; drawWeight.p = []; drawWeight.at = () => 0; return; }
  const t0 = kDate(ks[0]), day = k => Math.round((kDate(k) - t0) / 864e5), P = ks.map(k => [day(k), dw(daily[k].weight), k]), vs = P.map(p => p[1]), mid = (Math.min(...vs) + Math.max(...vs)) / 2, half = Math.max(1, (Math.max(...vs) - Math.min(...vs)) * .7), lo = mid - half, hi = mid + half, end = Math.max(1, P[P.length - 1][0]);
  const x = d => P.length < 2 ? w / 2 : 6 + d / end * (w - 12), y = v => h - 8 - (v - lo) / (hi - lo) * (h - 24), xy = p => `${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`, i = sel == null ? P.length - 1 : sel, c = P[i]; let solid = '', gap = '';
  P.forEach((p, k) => { const b = P[k - 1], far = b && p[0] - b[0] > 6; solid += (!b || far ? 'M' : 'L') + xy(p); if (far) gap += `M${xy(b)}L${xy(p)}`; });
  a.innerHTML = `<svg id="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Weight, ${P.length} weigh-ins"><path d="${solid}" fill="none" style="stroke:var(--line)" stroke-width="5" stroke-linecap="round"/><path d="${gap}" fill="none" style="stroke:var(--line)" stroke-width="4" stroke-dasharray="2 10" stroke-linecap="round"/><path d="M${x(c[0])},0V${h}" stroke="currentColor" stroke-width="2" opacity=".4"/><circle cx="${x(c[0])}" cy="${y(c[1])}" r="11" fill="currentColor"/></svg>`;
  drawWeight.at = px => { let b = 0; P.forEach((p, k) => { if (Math.abs(x(p[0]) - px) < Math.abs(x(P[b][0]) - px)) b = k; }); return b; };
  drawWeight.p = P; if (sel != null) FD.body.poke();
}

/* ---------- the weight stack ---------- */
let n = 10, pitch = 32, head = 46; const pool = [];
const L = () => LIFTS[st.ex], kgAt = i => +(L().min + i * L().st).toFixed(2), idxOf = v => L().st ? Math.max(0, Math.round((v - L().min) / L().st)) : 0;
const paintStack = () => {
  if (!st || st.done) return;
  if (kind() !== 'stack') { const q = Math.max(0, Math.round(pinS.v)); paintGear(); if (q !== st.w) { st.w = q; if (dragW) buzz(6); kgText(); } return; }
  const sc = scroll.v, f = Math.floor(sc), sel = Math.round(pinS.v), up = lift.v;
  pool.forEach((e, k) => {
    const i = f + k, on = i <= sel, y = head + (i - sc) * pitch + (on ? up : 0);
    if (i < 0) { e.style.opacity = 0; return; } e.style.opacity = 1;
    e.style.transform = `translate3d(0,${y}px,0)`; e.classList.toggle('on', on);
    const key = st.ex + ':' + i; if (e.k !== key) { e.k = key; const v = kgAt(i), l = lastSet(), m = L().first ? '' : v === l[0] ? 'last time' : v === L().best[0] ? 'best' : ''; e.innerHTML = `${v}<i>${m}</i>`; const c = iron(); e.style.setProperty('--hc', `rgb(${c})`); e.style.setProperty('--hi', lum(c) > .185 ? '#14100f' : '#fff'); }
  });
  const py = head + (pinS.v - sc) * pitch + up + pitch / 2; pinY = py - up * .4; FD.train.poke();
  $('#pin').style.transform = `translate3d(0,${py - 8}px,0)`;
  kgY = clamp(py - 38, 0, stage.clientHeight - 92); $('#kg').style.transform = `translate3d(0,${kgY}px,0)`;
  $('#rod').style.transform = `translate3d(0,${head + Math.max(0, -sc) * pitch + up + 4}px,0)`;
  if (sel !== st.w) { st.w = sel; if (dragW) buzz(6); kgText(); }
};
const sideKg = v => L().ps ? v : Math.max(0, (v - L().bar) / 2);
const kgText = () => {
  const v = kgAt(st.w), K = kind(), l = L(), x = l.nw ? heat(rep, l.best[1]) : heat(v, l.best[0]); el.train.style.setProperty('--glow', `rgb(${x[0]})`); el.train.style.setProperty('--e', clamp(x[1], .15, 1.1).toFixed(2));
  const b = $('#kg b'); b.textContent = l.nw ? rep : K === 'body' ? v ? '+' + v : 'Body' : v; b.classList.toggle('long', b.textContent.length > 3); $('#kg span').innerHTML = l.nw ? l.side ? 'reps a side' : 'reps' : K === 'body' ? v ? UW() + ' added' : 'no weight' : esc(l.unit) + (K !== 'bar' ? '' : l.ps ? `<br>${r1(v * 2 + l.bar)} in all` : l.bar ? ' with the bar' : ''); if (K === 'bar') $('#barb').firstChild.textContent = l.bar ? `${l.bar} ${UW()} bar` : 'No bar counted'; logText();
};
const pinS = new Spring(0, 420, 32, paintStack), scroll = new Spring(0, 200, 28, paintStack), lift = new Spring(0, 260, 15, paintStack);
pinS.eps0 = scroll.eps0 = .004;
let dragW = null;
const lastSet = () => { const l = L().last; return l[Math.min(st.log[st.ex].length, l.length - 1)]; };
function follow(i) { let t = scroll.to; if (i < t + 2) t = i - 2; if (i > t + n - 3) t = i - n + 3; t = Math.max(0, t); if (t !== scroll.to) scroll.go(t); }
function sizeStage() {
  if (st.done) return;
  const isOpen = open === 'train', isHero = order[0] === 'train' && !open;
  const full = el.train.querySelector('.full'), top = isOpen || !isHero ? 58 + full.querySelector('.pad').offsetHeight + 4 : heroEnd('train') + 8, bottom = 190;
  const h = isOpen || !isHero ? H - top - bottom : H - top;
  const oh = H - (58 + full.querySelector('.pad').offsetHeight + 4) - bottom;
  stage.className = 'k-' + kind() + (L().nw ? ' nw' : '') + (typeOf(L().id) === 'smith' ? ' smith' : ''); $('#gear').innerHTML = gearIc(typeOf(L().id)); $('#gear').setAttribute('aria-label', `Done with: ${TN[typeOf(L().id)]}. Change it for today`); $('#gear').hidden = !!L().none; tankN = tankMax(); head = isHero ? 34 : 44; n = clamp(Math.floor((oh - 44) / 32), 5, 13); pitch = (oh - 44) / n;
  room(stage, top, h);
  while (pool.length < 24) { const e = document.createElement('div'); e.className = 'pl'; $('#pin').before(e); pool.push(e); }
  pool.forEach(e => { e.style.height = pitch - 4 + 'px'; });
  paintStack();
}
/* On the home screen the stack shows the plates around the pin, so the next weight is always in sight. */
const restTop = i => Math.max(0, i - (open === 'train' ? Math.floor(n * .62) : 2));
/* the set you are on: its weight and reps come from the workout itself, so the list, the lock screen and this stack always agree */
const curX = () => C.exercises[st.ex], curJ = () => { const x = curX(); return x ? x.sets.findIndex(t => !t.done) : -1; };
function loadSet(jump) {
  const x = curX(), j = curJ(), t = x ? x.sets[j < 0 ? x.sets.length - 1 : j] : null, v = t && !L().nw ? r1(dw(t.w || 0)) : 0, i = idxOf(v), top = restTop(i);
  if (jump) { scroll.set(top); pinS.set(i); } else { pinS.go(i); follow(i); }
  pool.forEach(e => { e.k = ''; }); st.w = i; setRep(t ? t.r || 1 : 10, jump); drawEx(); sizeStage();
}
/* writes the weight and reps in your hand into the set, a moment after they stop moving */
let keepT; const keepSoon = () => { clearTimeout(keepT); keepT = setTimeout(keepSet, 260); };
function keepSet() {
  clearTimeout(keepT); if (!st || st.done || L().none) return; const x = curX(), j = curJ(); if (j < 0) return; const t = x.sets[j], w = L().nw ? 0 : rnd(fw(kgAt(st.w)));
  if (!L().nw && r1(dw(t.w || 0)) !== kgAt(st.w)) setW(C, st.ex, j, w); t.r = rep; if (active) persist();
}
let rep = 10, repUser = false;
function setRep(r, jump) { rep = clamp(r, 1, 50); const e = $('#reps'); if (!e) return; e.scrollTo({ left: (rep - 1) * 64, behavior: jump || calm ? 'instant' : 'smooth' }); markRep(); }
function markRep() { $$('#reps button').forEach((b, i) => b.classList.toggle('on', i + 1 === rep)); logText(); if (st && !st.done && L().nw) { kgText(); paintGear(); } }
function repScroll() { if (!repUser) return; const r = clamp(Math.round($('#reps').scrollLeft / 64) + 1, 1, 50); if (r !== rep) { rep = r; buzz(6); markRep(); keepSoon(); } }
root.addEventListener('pointerdown', e => { repUser = !!e.target.closest('#reps'); }, true);
root.addEventListener('wheel', e => { if (e.target.closest('#reps')) repUser = true; }, { capture: true, passive: true });
/* what the big button does now: log this set, go to the next exercise, or finish */
const mode = () => { if (L().none) return 'none'; if (curJ() >= 0 && !L().skip) return 'log'; return wlNext(C, st.ex) >= 0 ? 'next' : active && nSets() ? 'finish' : 'log'; };
function drawEx() {
  if (st.done || !$('#log')) return; const l = L(), x = curX(), j = curJ(), s = x ? x.sets : [];
  $('#cnt').innerHTML = `${esc(D0().n)}, ${st.ex + 1} of ${LIFTS.length}${X}`; $('.kind').setAttribute('aria-label', `Change ${l.n}: swap, skip, sets, rest, type`); $('.name').classList.toggle('lg', l.n.length > 10); $('.name').classList.toggle('xl', l.n.length > 24); $('.sets').classList.toggle('sm', s.length + l.warm.length + (x && x.cut || []).length > 4); $('#endx').hidden = !active || l.skip || j < 0 || !s.some(t => t.done);
  $('.name').innerHTML = `<span>${esc(l.n).replace(/-/g, '\u2011')}</span>${X}`; $('.name').setAttribute('aria-label', `${l.n}. All exercises of this workout`);
  const pm = wlMate(C, st.ex), pr2 = pm < 0 ? [] : [Math.min(st.ex, pm), Math.max(st.ex, pm)]; $('.pair').classList.toggle('on', pm >= 0);
  $('.pair').innerHTML = pr2.map(i => { const q = LIFTS[i], n = st.log[i].length; return `<button data-a="pick" data-v="${i}" aria-pressed="${i === st.ex}"><span>${esc(q.n)}</span><i>${q.skip ? 'Skipped' : n >= q.s ? 'Done' : n + ' of ' + q.s}</i></button>`; }).join('');
  $('.sets').innerHTML = l.warm.map((q, i) => `<button class="wm${q.done ? ' done' : ''}" data-a="warm" data-v="${i}" aria-label="Warm-up ${i + 1}, ${fs(l, [r1(dw(q.w)), q.r])}${q.done ? ', done' : ''}">W ${l.nw ? q.r : r1(dw(q.w)) + '×' + q.r}</button>`).join('') + (l.skip ? '<button data-a="unskip">Skipped. Undo</button>' : (x ? cutRow(x) : []).map((q, p) => { if (q.k != null) return `<button class="cut" data-a="uncut" data-v="${q.k}" aria-label="Set ${p + 1}, skipped. Tap to bring it back">Skipped</button>`; const i = q.j, t = s[i]; return t.done ? `<button class="done" data-a="undo" data-v="${i}" aria-label="Set ${p + 1}, ${fs(l, [l.nw ? 0 : r1(dw(t.w)), t.r])}, logged. Tap to open it again">${fs(l, [l.nw ? 0 : r1(dw(t.w)), t.r])}</button>` : `<button class="todo${i === j ? ' now' : ''}" data-a="held" data-v="${i}" aria-label="Set ${p + 1}. Hold to skip it">Set ${p + 1}</button>`; }).join('') + (j < 0 && !l.none && !(x.cut || []).length ? '<button data-a="more" aria-label="One more set">+ 1</button>' : ''));
  const lj = s.reduce((m, t, i) => t.done ? i : m, -1), hq = $('.hardq'); hq.innerHTML = active && rpeOn() && lj >= 0 ? `<span>How hard was set ${lj + 1}?</span>${[6, 7, 8, 9, 10].map(v => `<button data-a="hard" data-v="${v}" data-j="${lj}" aria-pressed="${s[lj].rpe === v}">${v}</button>`).join('')}` : '';
  kgText(); restText();
}
function logText() { const e = $('#log span'); if (!e) return; const m = mode(), n = m === 'next' ? LIFTS[wlNext(C, st.ex)] : null; e.textContent = $('#log em').textContent = m === 'next' ? 'Next, ' + mid(n.id) : m === 'finish' ? 'Finish workout' : 'Log ' + fs(L(), [L().nw ? 0 : kgAt(st.w), rep]); $('#log').classList.toggle('lng', e.textContent.length > 22); }
function fill(p, tr) { const f = $('#log i'), m = $('#log em'); if (!f) return; f.style.transition = tr ? 'transform 1s linear' : 'none'; m.style.transition = tr ? 'clip-path 1s linear' : 'none'; f.style.transform = `translateX(${(p - 1) * 100}%)`; m.style.clipPath = `inset(0 ${(1 - p) * 100}% 0 0)`; }
/* ---------- rest: the app's own timer (js-core.js), shown in the log button and in the line above it ---------- */
function restNow() { if (!timer) return { k: '' }; const s = tel(timer), k = timer.state || 'run', left = Math.max(0, timer.min - s); return { k: k === 'run' && left <= 0 ? 'over' : k, left, p: k === 'idle' ? 1 : clamp(s / timer.min, 0, 1) }; }
const mmss = v => { const s = Math.ceil(v); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
let restK = '';
function restText(force) {
  const c = $('.cap'); if (!c || st.done) return; const q = restNow(), l = L(), nt = l.note && [l.note.machine, l.note.note].filter(Boolean).join('. '), j = curJ(), pm = wlMate(C, st.ex), tn = pm >= 0 && j >= 0 && wlOp(C.exercises[pm]) ? st.log[pm].length <= st.log[st.ex].length ? `Then ${mid(LIFTS[pm].id)}, no rest` : 'Rest comes after this one' : '', tip = l.off || tn || (nt ? 'Your note: ' + nt : l.up && j === 0 ? 'Every set was at the top last time, so this is one step up.' : l.first && !st.log[st.ex].length ? 'First time. Find a weight you can move cleanly.' : (l.lo ? `${l.lo === l.hi ? l.lo : `${l.lo} to ${l.hi}`} reps${l.side ? ' a side' : ''}. ` : '') + l.tip);
  const t = q.k === 'run' ? 'Rest ' + mmss(q.left) : q.k === 'pause' ? `Rest is paused at ${mmss(q.left)}. Tap to go on` : q.k === 'idle' ? `Rest ${mmss(timer.min)}. Tap to start` : q.k === 'over' && tel(timer) < timer.max + 20 ? (setOn() && restNext() ? `${restNext().title} is on, ${mmss(Math.floor(tel(timer) - timer.min))}` : 'Rest is over. Go') : tip;
  if (restK === t && !force) return; const was = restK; restK = t; c.textContent = t; c.classList.toggle('on', q.k === 'run'); if (q.k === 'run') { fill(q.p, /^Rest \d/.test(was)); FD.train.tick(); } else fill(q.k === 'pause' ? q.p : 1);
}
let logAt = 0;
function logSet() {
  if (Date.now() - logAt < 300) return; const m = mode(); if (m === 'none') return toast('Add an exercise first'); if (m === 'next') { st.ex = wlNext(C, st.ex); loadSet(true); lift.set(-60); lift.go(0); return; } if (m === 'finish') return finish(); logAt = Date.now();
  keepSet(); if (!active) start(); const l = L(), ex = st.ex, x = active.exercises[ex], j = curJ(); if (j < 0) return; const t = x.sets[j], had = x.sets.filter(q => q.done), nw = l.nw, b = bestSet(x.name, active.id);
  if (l.kind === 'body') zeroOk = { i: ex, j, t: Date.now() }; quiet = 1; sxAct('done', { i: ex, j }); quiet = 0; if (!t.done) return; const nx = wlAfter(active, ex).n;
  const pr = beats(t, b, nw) && !had.some(q => !beats(t, q, nw)), set = [nw ? 0 : r1(dw(t.w)), t.r], nj = x.sets.findIndex(q => !q.done), lj = l.last[nj];
  if (nj >= 0 && !nw && !l.first && lj && set[0] < lj[0] && !l.off) { setW(active, ex, nj, rnd(fw(lj[0]))); persist(); }   // last time the next set was heavier, so the pin goes there
  let hit = 0; lift.k = 300; lift.c = 30; lift.go(-40);
  setTimeout(() => { lift.k = 420; lift.c = 17; lift.tick = () => { if (!hit && lift.v > -1) { hit = 1; buzz(22); } }; lift.go(0); }, calm ? 0 : 260);
  ex0 = ex; sync(); restK = ''; fill(0); if ($('#log i')) $('#log i').offsetWidth; drawEx(); words(); FD.train.shock(W / 2, H - 52);
  if (pr) { const o = $('#pr'); o.innerHTML = `<p>New best</p><b>${fs(l, set)}</b><p>It was ${fs(l, l.best)}</p>`; setTimeout(() => { o.classList.add('on'); buzz([20, 50, 40]); }, 420); setTimeout(() => o.classList.remove('on'), 2300); }
  const c = active; if (nj < 0 || nx !== ex) { const pr3 = c.exercises[nx] && wlMate(c, ex) === nx; setTimeout(() => { if (active !== c || st.ex !== ex || !t.done || curJ() !== nj) return; if (nx < 0) { drawEx(); return; } st.ex = nx; loadSet(true); lift.set(-60); lift.go(0); toast(pr3 && !timer ? `Now ${mid(LIFTS[nx].id)}, no rest` : `Next, ${mid(LIFTS[nx].id)}`); }, pr ? 2500 : pr3 ? 800 : 1100); }
  else { const w = st.w, r = rep; setTimeout(() => { if (active === c && st.ex === ex && st.w === w && rep === r) loadSet(); }, 700); }
}
let quiet = 0;
/* the first set starts the workout: the one on screen, with the weights already picked on it */
function start() { const ex = st.ex; startPicked(dayK, null, C); pick = null; dr = null; sync(); st.ex = ex; }
function finish(yes) {
  if (!active) return toast('Log a set first'); const n = nSets(), all = totalCount(active); if (!n) return toast('Log a set first');
  if (n < all && !yes) return sheet(`<h2>Finish ${esc(active.name)}?</h2><p>${n} of ${all} sets logged. Sets you did not log are not saved.</p><button class="act" data-a="fin-ok">Finish</button><button class="lnk" data-a="sheet-x">Keep going</button>`);
  sheet(); const c = active; restK = ''; ex0 = 0; finishWorkout(); buzz([20, 60, 20]); if (SX.after) setTimeout(() => SX.after(c), 900);
}
function typeSheet() {
  const l = L(); if (l.none || curJ() < 0) return; sheet(`<h2>${esc(l.n)}</h2>${l.nw ? '' : `<label class="fl2">${esc(l.unit || UW() + ' added')}<input class="fi" id="tw" type="number" inputmode="decimal" step="any" min="0" value="${kgAt(st.w) || ''}" placeholder="0"></label>`}<label class="fl2">Reps<input class="fi" id="tr" type="number" inputmode="numeric" min="1" value="${rep}"></label><button class="act" data-a="type-ok">Use these</button>`); const f = $(l.nw ? '#tr' : '#tw'); f.focus({ preventScroll: true }); f.select();
}
function typeOk() { const a = $('#tw'), v = a ? Math.max(0, parseFloat(String(a.value).replace(',', '.')) || 0) : 0, r = clamp(parseInt($('#tr').value, 10) || rep, 1, 50), j = curJ(); if (a) setW(C, st.ex, j, rnd(fw(v))); curX().sets[j].r = r; if (active) persist(); sheet(); sync(); loadSet(true); }

/* ---------- what you hold depends on the exercise ----------
   stack: pin in a machine. bar: plates on a sleeve. bell: a rack of dumbbells. body: a tank that fills with the weight you add, or with the reps when there is no weight.
   Reps only is always body. A type picked by hand is kept in settings.exKind */
const classify = gearOf, KN = { stack: 'Machine', bar: 'Barbell', bell: 'Dumbbell', body: 'Bodyweight' };
const kindOf = l => l.kind, kind = () => kindOf(L());
const heat = (v, b) => { const c = b > 0 ? iron() : iron(); return [c, b > 0 ? v / b : .5]; };
const DISCS = { kg: [[25, 1, 38], [20, .94, 34], [15, .82, 30], [10, .7, 28], [5, .54, 26], [2.5, .43, 25], [1.25, .35, 25]], lb: [[45, 1, 38], [35, .9, 34], [25, .8, 30], [10, .62, 28], [5, .48, 26], [2.5, .38, 25]] }, DISC = { forEach: f => DISCS[UW()].forEach(f) };
let discs = [];
/* bodyweight: slide up and the tank fills with the weight you add, slide down and it empties. Its height is the most it holds */
let tankN = 10; const tankMax = () => { const l = L(), i = v => idxOf(v); return l.nw ? Math.max(12, l.best[1] + 2, lastSet()[1] + 4) : Math.max(10, i(l.best[0]) + 4, i(lastSet()[0]) + 4, st.w + 2); };
function paintGear() {
  const K = kind(), h = stage.clientHeight, up = lift.v, i = Math.max(0, Math.round(pinS.v));
  if (!h) return; FD.train.poke();
  if (K === 'bar') {
    const kg = sideKg(kgAt(i)), cy = h * .5, Hm = Math.min(h * .82, 270), B = $('#bar'); let left = kg; const want = [];
    DISC.forEach(d => { while (left >= d[0] - .001 && want.length < 8) { want.push(d); left -= d[0]; } });
    if (!B.firstChild) B.innerHTML = '<i class="shaft"></i><i class="sleeve"></i><i class="collar"></i>';
    B.style.transform = `translate3d(0,${cy + up}px,0)`;
    let same = 0; while (same < discs.length && same < want.length && discs[same].d === want[same]) same++;
    discs.splice(same).forEach(o => { o.e.style.transform = `translate3d(${W + 40}px,-50%,0)`; setTimeout(() => o.e.remove(), 260); });
    want.slice(same).forEach(d => { const e = document.createElement('div'); e.className = 'disc'; e.textContent = d[0]; e.style.transform = `translate3d(${W}px,-50%,0)`; B.append(e); e.offsetWidth; discs.push({ d, e }); });
    const c = heat(kg, 1)[0], hi = lum(c) > .185 ? '#14100f' : '#fff'; let x = 60;
    discs.forEach(o => { const s = o.e.style; s.width = o.d[2] + 'px'; s.height = Hm * o.d[1] + 'px'; s.transform = `translate3d(${x}px,-50%,0)`; s.setProperty('--hc', `rgb(${c})`); s.setProperty('--hi', hi); x += o.d[2] + 2; });
    kgY = Math.max(0, cy - 118); $('#kg').style.transform = `translate3d(0,${kgY}px,0)`;
  } else if (K === 'bell') {
    const B = $('#bells'), sp = W * .33, v = pinS.v, y = h - 46, f0 = Math.floor(v) - 2;
    if (B.children.length < 7) B.insertAdjacentHTML('beforeend', '<div class="bell"><i></i><i></i><u></u><i></i><i></i><b></b></div>'.repeat(6));
    B.firstChild.style.transform = `translate3d(0,${y}px,0)`;
    for (let k = 0; k < 6; k++) {
      const n = f0 + k, e = B.children[k + 1], a = Math.abs(n - v), f = Math.max(0, 1 - a); if (n < 0 || n > 400) { e.style.opacity = 0; continue; } e.style.opacity = 1;
      const kg = kgAt(n), s = clamp(42 + kg * (UW() === 'lb' ? .6 : 1.35), 44, 104), on = Math.round(v) === n, sc = .56 + .5 * f;
      e.style.setProperty('--s', s + 'px'); e.classList.toggle('on', on); e.style.zIndex = on ? 3 : 1;
      const c = heat(kg, L().best[0])[0]; e.style.setProperty('--hc', on ? `rgb(${c})` : 'var(--off)');
      e.style.transform = `translate3d(${W / 2 - 70 + (n - v) * sp}px,${y - s / 2 * sc - 60 - f * 26 + (on ? up : 0)}px,0) scale(${sc})`; e.lastChild.textContent = on ? '' : kg;
    }
    kgY = h > 300 ? 40 : 2; $('#kg').style.transform = `translate3d(0,${kgY}px,0)`;
  } else {
    const l = L(), c = iron(), top = 52, th = h - top, v = l.nw ? rep : clamp(pinS.v, 0, tankN), y = th * (1 - Math.min(1, v / tankN)), last = l.nw ? lastSet()[1] : idxOf(lastSet()[0]), T = $('#tank'), E = T.children[1];
    T.style.setProperty('--hc', `rgb(${c})`); T.style.setProperty('--hi', lum(c) > .185 ? '#14100f' : '#fff'); T.style.transform = `translate3d(0,${up * .4}px,0)`; T.firstChild.style.transform = `translate3d(0,${y}px,0)`;
    const ly = th * (1 - last / tankN); E.hidden = l.first || !last; E.textContent = 'last time'; E.style.transform = `translate3d(0,${ly}px,0)`; E.classList.toggle('in', y <= ly + 1); T.lastChild.hidden = l.nw || v >= .5;
    pinY = top + y; const py = clamp(pinY, top + 8, h - 12); $('#pin').style.transform = `translate3d(0,${py - 7 + up * .4}px,0)`; kgY = clamp(py - 38, 0, h - 92); $('#kg').style.transform = `translate3d(0,${kgY}px,0)`;
  }
}
function gearMove(e) {
  const dx = e.clientX - dragW.x, K = kind(); dragW.m = Math.max(dragW.m, Math.abs(dx), K === 'body' ? Math.abs(e.clientY - dragW.y) : 0); if (dragW.m < 5) return;
  const dt = e.timeStamp - dragW.lt; if (dt > 0) { dragW.vx = .7 * (e.clientX - dragW.lx) / dt + .3 * dragW.vx; dragW.lx = e.clientX; dragW.lt = e.timeStamp; }
  if (K === 'body') { const up = (dragW.y - e.clientY) / ((stage.clientHeight - 52) / tankN); if (L().nw) { const r = clamp(Math.round(dragW.r + up), 1, 50); if (r !== rep) { buzz(6); setRep(r, true); } return; } springs.delete(pinS); pinS.v = pinS.to = clamp(dragW.i + up, 0, tankN); pinS.s = 0; paintStack(); return; }
  const i = clamp(dragW.i + (K === 'bar' ? dx / 22 : -dx / (W * .33)), -.4, 400); springs.delete(pinS); pinS.v = pinS.to = i; pinS.s = 0; paintStack();
}
function gearUp(e, d) {
  const K = kind(), x = e.clientX - phone.getBoundingClientRect().left;
  /* a tap above the line is one step more, below it one less */
  if (K === 'body') { const up = e.clientY - stage.getBoundingClientRect().top < pinY + 1 || (!L().nw && !st.w) ? 1 : -1; tankN = tankMax(); if (L().nw) { if (d.m < 5) { setRep(rep + up, true); buzz(6); keepSoon(); } else paintGear(); return; } if (d.m < 5) buzz(6); pinS.go(clamp(d.m < 5 ? st.w + up : Math.round(pinS.v), 0, 400)); return; }
  const go = i => pinS.go(clamp(Math.round(i), 0, 400));
  if (d.m < 5) { buzz(6); return go(st.w + (K === 'bar' ? x > W / 2 ? 1 : -1 : Math.round((x - W / 2) / (W * .33)))); }
  go(pinS.v - (K === 'bell' && e.timeStamp - d.lt < 60 ? clamp(d.vx * 2.2, -8, 8) : 0));
}

/* ---------- hold a set to skip it ---------- */
let press = null; const pressOff = () => { if (press) { clearTimeout(press.t); press.b.classList.remove('hold'); press = null; } };
el.train.addEventListener('pointerdown', e => {
  const b = e.target.closest('.sets .todo'); if (!b || open !== 'train' || L().skip) return; pressOff(); b.classList.add('hold');
  press = { b, x: e.clientX, y: e.clientY, t: setTimeout(() => { const j = +b.dataset.v; pressOff(); heldAt = Date.now(); buzz([24, 40, 12]); skipSet(j); }, HOLD) };
});
addEventListener('pointermove', e => { if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) pressOff(); }); ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, pressOff));
let heldAt = 0;
const moved = i => { sync(); loadSet(true); if (st.ex !== i) { lift.set(-60); lift.go(0); } };
function skipSet(j) { if (!active) start(); else keepSet(); const i = st.ex, p = cutRow(curX()).findIndex(q => q.j === j) + 1, un = wlCut(i, j); if (!un) return; ex0 = sxOpen(); moved(i); toast(`Set ${p} skipped`, () => { un(); ex0 = sxOpen(); moved(i); }); }

/* ---------- food in the hand ---------- */
let held = null;
const HOLD = 420, bin = document.createElement('div'); bin.id = 'bin'; bin.setAttribute('aria-hidden', 'true');
bin.innerHTML = '<i><svg viewBox="0 0 32 32"><g class="lid"><path d="M6 9.5h20M13 9V6.5h6V9"/></g><path d="M8.5 13l1.2 13h12.6l1.2-13M13.6 16.5l.4 6M18.4 16.5l-.4 6"/></svg></i><span></span>'; el.food.append(bin);
const binAt = () => ({ x: W / 2, y: bin.offsetTop + 38 });
/* Only a real long press picks a plate up. A tap fixes it, a swipe does nothing */
function mealDown(e) {
  if (held) return; const b = e.target.closest('.meal'), q = held = { b, m: b.m, id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: e.timeStamp, vx: 0, vy: 0, on: 0 };
  b.setPointerCapture(e.pointerId); q.h = setTimeout(() => { if (held === q) take(q); }, HOLD);
}
function take(q) {
  q.on = 1; q.x = q.lx; q.y = q.ly; const r = q.b.getBoundingClientRect(); q.b.style.transformOrigin = `${q.x - r.left}px ${q.y - r.top}px`; q.b.classList.add('held'); el.food.classList.add('carrying'); bin.lastChild.textContent = 'Drop it here'; buzz([24, 40, 12]);
  q.s = new Spring(1, 420, 26, () => carry(q)); q.s.eps0 = .002; q.r = new Spring(0, 260, 20, () => carry(q)); q.s.go(.8); FD.food.poke();
}
function carry(q) { if (q.gone) return; const p = q.near ? binAt() : null, f = phone.getBoundingClientRect(), dx = p ? p.x - (q.x - f.left) : q.lx - q.x, dy = p ? p.y - (q.y - f.top) : q.ly - q.y; q.b.style.transform = `translate3d(${dx}px,${q.b.base + dy}px,0) rotate(${q.r.v}deg) scale(${q.s.v})`; }
addEventListener('pointermove', e => {
  const q = held; if (!q || e.pointerId !== q.id) return;
  if (!q.on) { q.lx = e.clientX; q.ly = e.clientY; if (Math.hypot(e.clientX - q.x, e.clientY - q.y) > 10) { clearTimeout(q.h); q.no = 1; } return; }
  const dt = e.timeStamp - q.t; if (dt > 0) { q.vx = .7 * (e.clientX - q.lx) / dt + .3 * q.vx; q.vy = .7 * (e.clientY - q.ly) / dt + .3 * q.vy; q.lx = e.clientX; q.ly = e.clientY; q.t = e.timeStamp; }
  const f = finger(e), b = binAt(), near = Math.hypot(f.x - b.x, f.y - b.y) < (q.near ? 88 : 68); if (near !== !!q.near) { q.near = near; el.food.classList.toggle('over', near); bin.lastChild.textContent = near ? 'Let go to delete' : 'Drop it here'; buzz(near ? 22 : 8); q.s.go(near ? .2 : .8); }
  q.r.go(near ? 0 : clamp(q.vx * 8, -12, 12)); carry(q);
});
const mealUp = e => {
  const q = held; if (!q || e.pointerId !== q.id) return; held = null; clearTimeout(q.h);
  if (!q.on) { if (e.type === 'pointerup' && !q.no) setTimeout(() => fixMeal(q.m), 40); return; }
  const f = finger(e), b = binAt(); let into = q.near;
  if (!into && e.timeStamp - q.t < 130 && q.vy < -.45 && f.y > b.y) { const n = (b.y - f.y) / q.vy; into = Math.abs(f.x + q.vx * n - b.x) < 110; }
  el.food.classList.remove('over'); springs.delete(q.s); springs.delete(q.r);
  if (e.type === 'pointerup' && into) {
    q.gone = 1; const fly = q.near ? 120 : 260, r = phone.getBoundingClientRect(); el.food.classList.add('over'); q.b.style.transition = `transform ${fly}ms cubic-bezier(.3,.2,.4,1)`; q.b.style.transform = `translate3d(${b.x - (q.x - r.left)}px,${q.b.base + b.y - (q.y - r.top)}px,0) scale(0)`;
    setTimeout(() => { buzz([10, 30, 26]); el.food.classList.remove('over'); bin.classList.add('ate'); bin.lastChild.textContent = ''; FD.food.shock(b.x, b.y); dropMeal(q.m); setTimeout(() => { bin.classList.remove('ate'); el.food.classList.remove('carrying'); }, 380); }, calm ? 0 : fly);
  } else {
    el.food.classList.remove('carrying'); const x = q.near ? 0 : q.lx - q.x, y = q.near ? 0 : q.ly - q.y, s0 = q.s.v, r0 = q.r.v, k = new Spring(1, 260, 24, () => { q.b.style.transform = `translate3d(${x * k.v}px,${q.b.base + y * k.v}px,0) rotate(${r0 * k.v}deg) scale(${1 + (s0 - 1) * k.v})`; }); k.eps0 = .002; k.go(0); buzz(8); setTimeout(() => q.b.classList.remove('held'), 260);
  }
};
addEventListener('pointerup', mealUp); addEventListener('pointercancel', mealUp); phone.addEventListener('contextmenu', e => { if (!e.target.closest('input')) e.preventDefault(); });
/* only the bin deletes, and it can be undone. The tombstone keeps sync from bringing it back */
function dropMeal(m) {
  const k = tk(), e = m.e, i = dayFood(k).indexOf(e); if (i < 0) return; markFoodDel(e.id); food[k] = dayFood(k).filter(x => x !== e); if (!food[k].length) delete food[k]; saveFood(); render();
  toast(`${m.n} deleted`, () => { const n = Object.assign({}, e, { id: uid() }); food[k] = dayFood(k).slice(); food[k].splice(i, 0, n); saveFood(); plateOf.set(n.id, { id: n.id, fresh: 1 }); render(); });
}
const fixMeal = m => SX.go('fooded:' + m.id);
$('#slabs').addEventListener('click', e => { const m = e.target.closest('.meal'); if (m && !e.detail && open === 'food') { e.stopPropagation(); fixMeal(m.m); } });

/* ---------- which workout ---------- */
let swap = null;
function planSheet() {
  if (nSets()) { const k0 = planSheet.k; return sheet(`<h2>${esc(active.name)} is running</h2><p>${plate(nSets(), 'set')} in. Finish it first, or pick what happens to ${nSets() === 1 ? 'it' : 'them'}.</p><button class="act" data-a="go-on">Carry on</button>${DAYS.filter(d => d.key !== active.dayKey).map(d => `<button class="li" data-a="sw" data-k="${esc(d.key)}"><span>${esc(d.name)}<small>Start this one instead</small></span></button>`).join('')}`); }
  const ed = swap != null, P7 = plan(), t0 = today0(), out = DAYS.filter(d => !P7.includes(d.key)); sheet(`<h2>${ed ? 'Change your week' : 'What are you training?'}</h2><p>${ed ? swap >= 0 ? `Now tap the day to trade with ${DN[swap]}.` : 'Tap two days to trade their workouts.' : 'Tap any workout to do it today. Your week stays as it is.'}</p>${DN.map((d, i) => { const k = P7[i]; return `<button class="li dy${i === t0 ? ' td' : ''}${swap === i ? ' sw' : ''}" data-a="day" data-v="${i}" ${!k && !ed ? 'disabled' : ''}><span><small>${d}${i === t0 ? ', today' : ''}</small>${k ? esc(dayOf(k).name) : 'Rest'}</span><span>${ed || !k ? '' : k === dayK && !st.done ? 'Picked' : wkDone(k) ? 'Done' : ''}</span></button>`; }).join('')}${ed ? '' : out.map(d => `<button class="li" data-a="day" data-k="${esc(d.key)}"><span><small>No day yet</small>${esc(d.name)}</span><span></span></button>`).join('')}<button class="lnk" data-a="week-ed">${ed ? 'Done' : 'Change my week'}</button>`);
}
function useDay(k) { clearTimeout(keepT); if (active) { startPicked(k); return; } pick = k; ex0 = 0; dr = null; discs.splice(0).forEach(o => o.e.remove()); sync(); words(); loadSet(true); arrange(); lift.set(-60); lift.go(0); }
/* ---------- name and type of an exercise ---------- */
function editSheet() { const l = L(); if (l.none) return; editSheet.k = null; sheet(`<h2>Name and type</h2><input id="exn" class="fi" value="${esc(l.id)}" aria-label="Exercise name" autocomplete="off"><p id="gs" aria-live="polite"></p><div class="ks"></div><p class="nt">A new name is for today only. The type is remembered for the name.</p><button class="act" data-a="ex-ok">Save</button>`); $('#exn').oninput = () => { editSheet.k = null; guess(); }; guess(); }
function guess() { const n = $('#exn').value.trim(), nw = n === L().id && L().nw, c = nw ? 'body' : (settings.exKind || {})[n] || classify(n), k = editSheet.k || c; $('#gs').textContent = nw ? 'Reps only, no weight.' : editSheet.k ? 'You picked the type.' : c ? `${KN[c]}, worked out from the name. Wrong? Tap the right one.` : 'Not sure about this one. Tap the right type.'; $('.ks').innerHTML = nw ? '' : Object.keys(KN).map(x => `<button data-a="ex-k" data-k="${x}" aria-pressed="${x === k}">${KN[x]}</button>`).join(''); }
function saveEx() {
  const l = L(), n = $('#exn').value.trim() || l.id, k = editSheet.k; if (k) { settings.exKind = Object.assign({}, settings.exKind, { [n]: k }); saveSettings(); } SX.barNew(n); sheet(); discs.splice(0).forEach(q => q.e.remove());
  if (n !== l.id) { swapTo(n); return; } sync(); loadSet(true); lift.set(-60); lift.go(0); buzz(14); toast(`${low(n)}: ${KN[L().kind].toLowerCase()}`);
}
function swapTo(n) { if (!active) start(); const i = st.ex, was = LIFTS[i].id, un = wlSwap(i, n, wlNW(n)); ex0 = sxOpen(); discs.splice(0).forEach(q => q.e.remove()); if (!classify(n) && !(settings.exKind || {})[n] && SX.askKind) SX.askKind(n); SX.barNew(n); sync(); loadSet(true); lift.set(-60); lift.go(0); buzz(14); toast(`${low(n)} instead of ${mid(was)}`, () => { un(); ex0 = sxOpen(); sync(); loadSet(true); }); }

/* ---------- the same exercise with other equipment, for this workout only ----------
   Each type is an exercise of its own ("Incline Dumbbell Press" beside "Incline Smith Machine Press"), so weights and bests never mix. */
/* one small drawing per equipment type, for the button beside the exercise name */
const GI = { machine: '<path d="M10 2v4M3.500 6h13v5h-13zM3.500 11h13v5h-13zM3.500 16h13v5h-13zM16.500 13.500h5"/>', cable: '<circle cx="12" cy="5" r="2.500"/><path d="M12 7.500V15M3.500 19l3.500-4h10l3.500 4"/>', barbell: '<path d="M2 12h20M6 6.500v11M18 6.500v11M9 9v6M15 9v6"/>', smith: '<path d="M5 3v18M19 3v18M2 12h20M9 8.500v7M15 8.500v7"/>', dumbbell: '<path d="M8 12h8M8 6.500v11M16 6.500v11M4.500 9v6M19.500 9v6"/>', body: '<circle cx="12" cy="5" r="2.500"/><path d="M5 9.500h14M12 9.500v5.500M12 15l-3.500 6M12 15l3.500 6"/>' };
const gearIc = t => `<svg viewBox="0 0 24 24" aria-hidden="true">${GI[t]}</svg>`;
const TN = { machine: 'Machine', cable: 'Cable', barbell: 'Barbell', smith: 'Smith machine', dumbbell: 'Dumbbell', body: 'Bodyweight' }, TW = { machine: 'Machine', cable: 'Cable', barbell: 'Barbell', smith: 'Smith Machine', dumbbell: 'Dumbbell', body: 'Bodyweight' }, TK2 = { machine: 'stack', cable: 'stack', barbell: 'bar', smith: 'bar', dumbbell: 'bell', body: 'body' };
const GW = /\b(smith machine|smith|ez[- ]?bar|barbell|bb|dumbbells?|db|machine|cable|body ?weight|weighted)\b/i;
const repsOnly = n => !/smith|barbell|dumbbell|machine|cable/i.test(n) && wlNW(n), typeOf = n => { const k = repsOnly(n) ? 'body' : (settings.exKind || {})[n] || classify(n) || 'stack'; return k === 'bar' ? /smith/i.test(n) ? 'smith' : 'barbell' : k === 'bell' ? 'dumbbell' : k === 'body' ? 'body' : /cable|rope|pull.?down|push.?down|press.?down|pull.?through|pallof|crossover|face.?pull/i.test(n) ? 'cable' : 'machine'; };
const baseOf = n => n.toLowerCase().replace(new RegExp(GW.source, 'gi'), ' ').replace(/[^a-z0-9]+/g, ' ').trim();
function typeName(n, t) {
  if (typeOf(n) === t) return n; const b = baseOf(n), h = sessions.flatMap(s => s.exercises.map(e => e.name)), l = wlNames().filter(q => baseOf(q) === b && typeOf(q) === t); if (l.length) return l.find(q => h.includes(q)) || l[0];
  return (GW.test(n) ? n.replace(GW, TW[t]) : TW[t] + ' ' + n).replace(/\s+/g, ' ').trim();
}
function gearSheet() {
  const l = L(); if (l.none) return; const o = curX().orig || l.id, now = typeOf(l.id), dn = st.log[st.ex].length;
  sheet(`<h2>Done with</h2><p>${dn ? `The ${dn === 1 ? 'set' : dn + ' sets'} you logged ${dn === 1 ? 'stays' : 'stay'} with ${TN[now].toLowerCase()}. ` : ''}For this workout only.</p><div class="ks ty">${Object.keys(TN).map(t => { const n = t === now ? l.id : typeOf(o) === t ? o : typeName(o, t), i = LIFTS.findIndex((q, k) => k !== st.ex && q.id === n), no = i >= 0 && !st.log[i].length, pv = prevFor({ name: n, id: null }), p = pv && pv.sets[0]; return `<button data-a="gear-ok" data-k="${t}" aria-pressed="${t === now}" ${no ? 'disabled' : ''}>${gearIc(t)}${TN[t]}${no ? '<small>Already in this workout</small>' : p ? `<small>Last time ${p.w ? `${t === 'body' ? '+' : ''}${r1(dw(p.w))} × ${p.r}` : p.r + ' reps'}</small>` : ''}</button>`; }).join('')}</div>${now === 'dumbbell' && UW() === 'kg' ? `<div class="bst" role="group" aria-label="Dumbbells go up by"><span>Dumbbells go up by</span>${[2, 2.5].map(v => `<button data-a="bell-st" data-k="${v}" aria-pressed="${incD({ name: l.id }) === v}">${v} kg</button>`).join('')}</div>` : ''}`);
}
function toType(t) {
  const l = L(); if (typeOf(l.id) === t) return; clearTimeout(keepT); if (!active) start(); const i = st.ex, c = active, x = c.exercises[i], o = x.orig || x.name, ex = exOf(x), n = typeOf(o) === t ? o : typeName(o, t), dn = x.sets.filter(q => q.done).length, back = c.exercises.find(y => y !== x && y.name === n && y.sets.some(q => q.done)), was = JSON.stringify(c.exercises), ref = timer && timer.ref ? Object.assign({}, timer.ref) : null;
  if (TK2[t] !== (repsOnly(n) ? 'body' : (settings.exKind || {})[n] || classify(n) || 'stack')) { settings.exKind = Object.assign({}, settings.exKind, { [n]: TK2[t] }); saveSettings(); } SX.barNew(n);
  if (back) wlEdit(x, () => { const left = x.sets.length - dn; for (let q = 0; q < left; q++) { const p = back.sets[back.sets.length - 1]; back.sets.push({ w: p.w, r: p.r, done: false }); } x.sets = x.sets.filter(q => q.done); if (x.pair) { if (!back.pair) back.pair = x.pair; delete x.pair; } if (!x.sets.length) c.exercises.splice(i, 1); sxOpen(c.exercises.indexOf(back)); });
  else wlSwap(i, n, repsOnly(n));
  /* the plan's range and rest stay: only the equipment changed */
  const y = c.exercises[sxOpen()]; if (y && y !== back && y.name === n) { if (dn) { y.slotId = x.slotId; if (n !== o) y.orig = o; delete y.extra; } if (!prevFor({ name: n, id: null }) && !repsOnly(n)) y.sets.forEach(q => { q.r = ex.lo || q.r; q.w = rnd(fw(W0[UW()][TK2[t]])); }); persist(); }
  after(); toast(`${TN[t]}, today only`, () => { if (active !== c) return; c.exercises = JSON.parse(was); sxOpen(i); if (timer && ref) { timer.ref = ref; saveTimer(); } persist(); render(); after(); });
  function after() { ex0 = sxOpen(); discs.splice(0).forEach(q => q.e.remove()); sync(); loadSet(true); lift.set(-60); lift.go(0); buzz(14); }
}
/* a light start for a type never done before, the same as when the coach swaps */
const W0 = { kg: { stack: 20, bar: 10, bell: 10, body: 0 }, lb: { stack: 45, bar: 20, bell: 20, body: 0 } };

/* ---------- moving between places ---------- */
function restack(first) { const f = first || front(), rest = IDS.filter(i => i !== f && !(i === 'train' && st.done)); order = [f, ...rest]; if (f !== 'train' && st.done) order.push('train'); words(); arrange(); }
function show(id) { if (open === id) return; clearTimeout(pickT); open = id; track('v:' + { train: 'workout', food: 'fuel', body: 'body', week: 'trends' }[id]); words(); if (id === 'train' && !st.done) { drawEx(); arrange(); setRep(rep, true); } else arrange(); buzz(8); guard(); }
function shut() { const id = open; if (id === 'train') keepSet(); open = null; words(); arrange(); if (id && order[0] !== front()) restack(); guard(); }
let toastT; function toast(t, undo) { const e = $('#toast'); e.innerHTML = `<span>${esc(t)}${undo ? ' <button>Undo</button>' : ''}</span>`; if (undo) e.querySelector('button').onclick = x => { x.stopPropagation(); e.classList.remove('on'); undo(); }; e.classList.toggle('un', !!undo); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), undo ? 5000 : 2600); }
/* Bring the slab you just fed to the front, then go back to what matters now. */
function react(id) { clearTimeout(pickT); if (open) { if (open !== id) { open = id; restack(id); } else { words(); place(); } return; } restack(id); pickT = setTimeout(() => { if (!open && !phone.classList.contains('asking')) restack(); }, 3600); }
function ask(on) {
  phone.classList.toggle('asking', on); boxY.go(on ? -(H - 60 - 16 - 96) : open === 'train' || open === 'week' ? 140 : 0); if (!on) return;
  const lw = lastWk(), w = lw ? r1(dw(daily[lw].weight)) + ' ' + UW() : '70 kg', f = myfoods.slice().sort((a, b) => (b.n || 0) - (a.n || 0))[0], eg = open === 'body' ? [w, 'Slept 7 h 30', '8400 steps'] : open === 'food' ? [f ? f.name : 'Greek yogurt', 'Chicken and rice', '3 eggs and labneh'] : ['My knee hurts', 'I only have 30 minutes', '3 eggs and labneh', w];
  $('#ideas').innerHTML = `<p>Food, weight, sleep, a page, or how you feel, in your own words. Try one:</p>${[...new Set(eg)].map(x => `<button data-a="idea">${esc(x)}</button>`).join('')}`;
}
say.addEventListener('focus', () => ask(true)); $('#veil').addEventListener('click', () => { say.blur(); ask(false); });
box.addEventListener('input', () => { box.classList.toggle('has', !!say.value); SX.findPg(say.value); });
box.addEventListener('submit', e => { e.preventDefault(); const q = say.value; if (!q.trim()) return say.focus(); say.value = ''; box.classList.remove('has'); say.blur(); ask(false); SX.tell(q); });
function sheet(h) { const s = $('#sheet'); s.innerHTML = h || ''; s.scrollTop = 0; s.classList.toggle('on', !!h); if (!h && SX.sheetOff) { const f = SX.sheetOff; SX.sheetOff = null; f(); } guard(); }

/* ---------- touch ---------- */
let g = null;
$('#slabs').addEventListener('pointerdown', e => {
  const s = e.target.closest('.slab'); if (!s || g || e.target.closest('.alt')) return; const id = s.id;
  if (open === 'food' && e.target.closest('.meal')) return mealDown(e);
  if (open === id && id === 'train' && e.target.closest('#stage') && !e.target.closest('#barb,#gear')) { if (L().none) return; dragW = { y: e.clientY, x: e.clientX, i: pinS.v, r: rep, m: 0, lx: e.clientX, lt: e.timeStamp, vx: 0 }; g = { id, w: 1, pid: e.pointerId }; stage.setPointerCapture(e.pointerId); return; }
  if (open === 'week' && e.target.closest('#wk')) { g = { id, c: 1, wk: 1, pid: e.pointerId }; wkScrub(e); return; }
  if (open === 'body' && e.target.closest('#wt')) { g = { id, c: 1, pid: e.pointerId }; scrub(e); return; }
  if (open === id && (!e.target.closest('[data-grab]') || e.target.closest('button'))) return;
  g = { id, y: e.clientY, t: e.timeStamp, base: Y[id].v, ly: e.clientY, lt: e.timeStamp, vy: 0, m: 0, pid: e.pointerId };
});
addEventListener('pointermove', e => {
  if (!g || e.pointerId !== g.pid) return;
  if (g.c) return g.wk ? wkScrub(e) : scrub(e);
  if (g.w) {
    if (kind() !== 'stack') return gearMove(e);
    const dy = e.clientY - dragW.y; dragW.m = Math.max(dragW.m, Math.abs(dy)); if (dragW.m < 5) return;
    const i = dragW.i + dy / pitch; springs.delete(pinS); pinS.v = pinS.to = i < 0 ? i * .3 : i; pinS.s = 0; follow(Math.round(Math.max(0, i))); paintStack(); return;
  }
  const dy = e.clientY - g.y; g.m = Math.max(g.m, Math.abs(dy)); if (g.m < 6) return;
  if (!open && dy > 0) { Y[g.id].go(homeY(order.indexOf(g.id))); g = null; panStart(e); return; }
  const dt = e.timeStamp - g.lt; if (dt > 0) { g.vy = .7 * (e.clientY - g.ly) / dt * 1000 + .3 * g.vy; g.ly = e.clientY; g.lt = e.timeStamp; }
  Y[g.id].set(Math.max(0, g.base + (open ? Math.max(0, dy) : dy < 0 ? dy : dy * .25)));
});
const up = e => {
  if (!g || e.pointerId !== g.pid) return; const q = g; g = null;
  if (q.c) return;
  if (q.w) { const d = dragW, kb = $('#kg').getBoundingClientRect(); dragW = null; keepSoon(); if (d.m < 5 && e.clientX > kb.left && e.clientX < kb.right && e.clientY > kb.top && e.clientY < kb.bottom) return void setTimeout(typeSheet, 40); if (kind() !== 'stack') return gearUp(e, d); if (d.m < 5) { const i = Math.floor(scroll.v + (e.clientY - stage.getBoundingClientRect().top - head) / pitch); pinS.go(Math.max(0, i)); follow(i); buzz(6); } else pinS.go(Math.max(0, Math.round(pinS.v))); return; }
  const dy = e.clientY - q.y;
  if (open) { if (dy > 110 || q.vy > 600) { shut(); Y[q.id].s = clamp(q.vy, 0, 2500); } else Y[q.id].go(0, q.vy); return; }
  if (e.type !== 'pointercancel' && (q.m < 6 || dy < -50 || q.vy < -500)) { show(q.id); Y[q.id].s = clamp(q.vy, -3000, 0); } else Y[q.id].go(q.base, q.vy);
};
addEventListener('pointerup', up); addEventListener('pointercancel', up);
let wkSel = 4;
function wkScrub(e) { const q = $('#wk').getBoundingClientRect(), i = clamp(Math.floor((e.clientX - q.left) / q.width * 8), 0, 7), k = wkOf(), c = k.l[i]; if (!c || i === wkSel && $('.cols .sel')) return; wkSel = i; $$('.cols>div').forEach((x, j) => x.classList.toggle('sel', j === i)); const p = el.week.querySelector('.pad'), nx = dayOf(nextWorkout().dayKey) || DAYS[0], ah = c[0] > k.w; p.querySelector('.big').textContent = ah ? `Week ${c[0]} is ahead.` : `Week ${c[0]}, ${c[1]} of ${k.of}.`; p.querySelector('.sub').textContent = ah ? 'Nothing here yet.' : c[1] >= k.of ? 'Every workout done.' : c[0] === k.w ? `This week. ${nx.name} is next.` : `${k.of - c[1]} not done.`; buzz(8); FD.week.poke(); }
function scrub(e) { const r = $('#wt').getBoundingClientRect(), i = drawWeight.at(e.clientX - r.left); if (i === scrub.i) return; scrub.i = i; drawWeight(i); const p = drawWeight.p[i]; $('#wnow').textContent = r1(p[1]) + ' ' + UW(); $('#wday').textContent = new Date(p[2] + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' }); buzz(5); }
$('#slabs').addEventListener('keydown', e => { if (e.target.classList.contains('slab') && (e.key === 'Enter' || e.key === ' ') && open !== e.target.id) { e.preventDefault(); show(e.target.id); } });
addEventListener('keydown', e => { if (e.key !== 'Escape' || !deep()) return; if ($('#sheet').classList.contains('on')) sheet(); else if (phone.classList.contains('asking')) { say.blur(); ask(false); } else if (SX.top) SX.back(); else if (open) shut(); });
phone.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'), sh = $('#sheet'); if (sh.classList.contains('on') && !e.target.closest('#sheet') && !e.target.closest('#toast')) { sheet(); return; }
  if (e.target.closest('#me')) return SX.go('you'); if (!b) return; const a = b.dataset.a, v = +b.dataset.v, k = b.dataset.k; if (b.closest('.slab') && !open && a !== 'plan') return;
  const F = {
    close: shut, log: logSet, finish: () => finish(), 'fin-ok': () => finish(1), rep: () => { repUser = false; setRep(v); buzz(6); keepSoon(); }, cap: () => { const q = restNow().k; if (q === 'idle') sxAct('tstart'); else if (q === 'pause') sxAct('tresume'); else if (q === 'run') SX.rest(); else if (q !== 'over') SX.tip(); },
    undo: () => { quiet = 0; sxAct('wl-un', { i: st.ex, j: v }); }, more: () => { sxAct('addset', { i: st.ex }); loadSet(true); }, warm: () => { if (!active) start(); sxAct('wdone', { i: st.ex, j: v }); }, held: () => { if (Date.now() - heldAt > 700) toast('Hold a set to skip it'); }, uncut: () => { const i = st.ex; wlUncut(i, v); ex0 = sxOpen(); moved(i); buzz(14); }, endx: () => { keepSet(); buzz(14); const i = st.ex, n = wlLeft(curX()), un = wlCutRest(i); ex0 = sxOpen(); moved(i); toast(nCut(n), () => { un(); ex0 = sxOpen(); moved(st.ex === i ? -1 : i); }); },
    unskip: () => sxAct('skip-undo', { i: st.ex }), hard: () => sxAct('rpe', { i: st.ex, j: b.dataset.j, v }),
    list: () => sheet(`<h2>${esc(D0().n)}</h2>${LIFTS.map((l, i) => `<button class="li" data-a="pick" data-v="${i}"><span>${esc(l.n)}<small>${KN[l.kind]}${wlMate(C, i) >= 0 ? ', superset with ' + esc(mid(LIFTS[wlMate(C, i)].id)) : ''}</small></span><span>${l.skip ? 'Skipped' : st.log[i].length >= l.s ? 'Done' : st.log[i].length + ' of ' + l.s}</span></button>`).join('')}<button class="lnk" data-do="addx2">Add an exercise</button><button class="lnk" data-do="color">Color of ${esc(D0().n)}</button>`),
    pick: () => { sheet(); keepSet(); st.ex = v; loadSet(true); lift.set(-60); lift.go(0); }, idea: () => { say.value = ''; say.blur(); ask(false); SX.tell(b.textContent); },
    plan: () => { swap = null; planSheet(); }, 'week-ed': () => { swap = swap == null ? -1 : null; planSheet(); }, 'go-on': () => { sheet(); show('train'); },
    sw: () => sheet(`<h2>What about ${esc(active.name)}?</h2><p>${plate(nSets(), 'set')} logged.</p><button class="act" data-a="swg" data-k="${esc(k)}" data-h="save">Save it, start ${esc(dayOf(k).name)}</button><button class="lnk" data-a="swg" data-k="${esc(k)}" data-h="drop">Throw it away</button>`), swg: () => { sheet(); ex0 = 0; startPicked(k, b.dataset.h); },
    day: () => {
      if (swap != null) { if (swap < 0) swap = v; else { const p = plan(); [p[swap], p[v]] = [p[v], p[swap]]; swap = -1; buzz(12); savePlan(p); if (!active) { pick = null; dr = null; ex0 = 0; } render(); if (!st.done) loadSet(true); } return planSheet(); }
      const q = k || plan()[v]; sheet(); useDay(q); show('train'); toast(`${D0().n}${v === today0() ? ', as planned' : ' today'}`);
    },
    bar: () => SX.barSheet(L().id), gear: gearSheet, 'bell-st': () => { clearTimeout(keepT); keepSet(); setBell(+k); sync(); loadSet(true); gearSheet(); buzz(10); }, 'gear-ok': () => { sheet(); toType(k); }, edit: editSheet, 'ex-k': () => { editSheet.k = k; guess(); buzz(8); }, 'ex-ok': saveEx, 'type-ok': typeOk, 'sheet-x': () => sheet(), voice: () => SX.voice(), photo: () => SX.photo(), code: () => { ask(false); SX.go('scan'); }
  }; if (F[a]) F[a]();
});

/* ---------- the top of home: up to four widgets, then the stack ----------
   T runs from 0 (widgets) to 1 (stack) and follows the finger. Each widget is one number drawn as a thing.
   Saved in settings.top: two boards, gym day and rest day, like the board of the other looks, which is never touched from here. */
const seven = f => [6, 5, 4, 3, 2, 1].map(i => f(kAdd(tk(), -i)) || 0), clock = v => mmss(Math.max(0, v)), MODS = new Map();
const dayM = (n, u, f, l, g, to, base) => () => ({ n, g: g() > 0 ? g() : 0, v: () => (daily[tk()] || {})[u] || 0, f, l, h: seven(k => (daily[k] || {})[u]), to, base });
const WD = {
  steps: dayM('Steps', 'steps', num, 'steps', () => G().steps || 10000, 'body'),
  protein: () => ({ n: 'Protein', g: pGoal() || 140, v: prot, f: v => Math.round(v) + ' g', l: 'protein', h: seven(k => foodTot(k).p), to: 'food' }),
  sleep: dayM('Sleep', 'sleep', hmm, 'slept', () => G().sleep || 8, 'body'),
  week: () => { const w = wkOf(), c = i => sessions.filter(s => mondayOf(dkey(s.finishedAt)) === kAdd(mondayOf(tk()), -7 * i)).length; return { n: 'Workouts', g: w.of, v: () => w.n, f: v => `${Math.round(v)} of ${w.of}`, l: 'this week', h: [6, 5, 4, 3, 2, 1].map(c), to: 'week' }; },
  weight: () => { const lw = lastWk(), g = G().weight, v = lw ? dw(daily[lw].weight) : 0, a = Object.keys(daily).filter(k => daily[k].weight > 0).sort().slice(-7).map(k => dw(daily[k].weight)), lo = Math.min(v, g > 0 ? dw(g) : v, ...a), hi = Math.max(v + .1, g > 0 ? dw(g) : 0, ...a); return { n: 'Weight', g: g > v / 1 ? dw(g) : hi, v: () => v, f: x => x.toFixed(1), l: UW() + (lw && lw !== tk() ? ', ' + dayTxt(lw).toLowerCase() : ''), h: [...Array(6)].map((_, i) => a[a.length - 7 + i] || 0), line: a, to: 'body', base: Math.max(0, lo - (hi - lo) - 1) }; },
  energy: () => ({ n: 'Calories', g: G().calories > 0 ? G().calories : 2400, v: () => foodTot(tk()).kcal, f: num, l: 'kcal', h: seven(k => foodTot(k).kcal), to: 'food' }),
  sets: () => ({ n: 'Sets today', g: active ? totalCount(active) : st.done ? doneCount(st.sess) : LIFTS.reduce((a, l) => a + l.s, 0), v: () => active ? doneCount(active) : st.done ? doneCount(st.sess) : 0, f: v => String(Math.round(v)), l: 'sets today', h: seven(k => sessions.filter(s => dkey(s.finishedAt) === k).reduce((a, s) => a + doneCount(s), 0)), to: 'train' }),
  next: () => { const m = lkMins(dayOf(dayK) || DAYS[0]); return { n: 'Next workout', words: 1, t: st.done ? D0().n + ', done' : D0().n, l: active ? `${plate(nSets(), 'set')} in` : st.done ? 'today' : restDay() ? 'rest day' : `about ${m} min`, g: 1, v: () => 0, f: String, h: [], to: 'train' }; },
  lift: o => { const l = wLifts(), nm = l.includes(o.x) ? o.x : l[0], a = nm ? liftLine(nm).map(dw) : []; return { n: 'One lift', g: Math.max(1, ...a), v: () => a[a.length - 1] || 0, f: v => String(Math.round(v)), l: nm ? `${UW()} max, ${mid(nm)}` : 'no lift yet', h: [...Array(6)].map((_, i) => a[a.length - 7 + i] || 0), line: a.slice(-12), to: nm && 'pg:ex:' + nm, lifts: l }; },
  supps: () => { const l = suppList(), t = dayD(tk()).supp || {}; return { n: 'Supplements', g: l.length || 1, v: () => l.filter(s => t[s.id]).length, f: v => `${Math.round(v)} of ${l.length}`, l: 'taken', h: seven(k => l.filter(s => (dayD(k).supp || {})[s.id]).length), to: 'pg:supps' }; },
  rings: () => { const i = dayInfo(tk()); return { n: 'Targets met', g: i.of || 1, v: () => i.hit, f: v => `${Math.round(v)} of ${i.of}`, l: 'targets', h: seven(k => dayInfo(k).hit), to: 'pg:dayv' }; },
  rest: () => ({ n: 'Rest timer', g: timer ? timer.min : 120, v: () => timer ? Math.max(0, timer.min - tel(timer)) : 120, f: clock, l: timer ? 'tap to stop' : 'tap to rest', h: [], tap: () => { if (timer) sxAct('w-rx'); else sxAct('w-rt', { s: 120 }); } }),
  usual: () => { const h = new Date().getHours(), s = h < 12 ? 'b' : h < 16 ? 'l' : 'd', e = !dayFood(tk()).some(x => mealOf(x) === s) && usualFor(s), nm = { b: 'breakfast', l: 'lunch', d: 'dinner' }[s]; return { n: 'Usual meal', words: 1, t: e ? e.name : 'Nothing to add', l: e ? `usual ${nm}, tap adds ${Math.round(e.p || 0)} g` : `for ${nm}`, g: 1, v: () => 0, f: String, h: [], tap: () => e ? SX.addFoods([{ ...e, src: 'Saved' }], tk(), s) : show('food') }; },
  ci: () => { const c = dayD(tk()).ci || {}; return { n: 'Check-in', g: 4, v: () => CI.filter(([f]) => c[f]).length, f: v => `${Math.round(v)} of 4`, l: 'check-in', h: seven(k => CI.filter(([f]) => (dayD(k).ci || {})[f]).length), to: 'pg:checkin' }; },
  coach: () => { const r = settings.review, on = r && r.text && r.at >= kAdd(tk(), -7); return { n: 'Coach note', words: 1, small: 1, t: on ? r.text : 'No note this week', l: on ? 'this week' : 'tap to write one', g: 1, v: () => 0, f: String, h: [], to: 'pg:review' }; },
  streak: () => ({ n: 'Weeks in a row', g: 8, v: streakWeeks, f: v => String(Math.round(v)), l: streakWeeks() === 1 ? 'week in a row' : 'weeks in a row', h: [], to: 'pg:cal' })
};
const WCOL = [...COLORS, ...HUES.map(h => h[1]).filter(h => !COLORS.includes(h))];
/* the first five follow the color of the whole app or of home, the rest are always what they are */
const colOf = i => { const c = settings.sxc || {}, h = c.home || c.all; return !h || i > 4 ? WCOL[i] : [h, mix(h, '#ffffff', .75), mix(h, '#ffffff', .4), mix(h, '#ffffff', .6), mix(h, '#ffffff', .5)][i]; };
/* what the number says: the value, percent of the target, or what is left */
const SAYS = { n: 'Number', p: 'Percent', l: 'Left to go' }, says = o => /^(steps|protein|sleep|week|energy|sets|supps|rings)$/.test(o.d) && !o.d2;
const view = (m, o) => !o.t || o.t === 'n' || !says(o) ? m : Object.assign(Object.create(m), { v: m.v, f: o.t === 'p' ? v => Math.round(v / m.g * 100) + '%' : v => v >= m.g ? 'Done' : m.f(m.g - v), l: o.t === 'p' ? m.n.toLowerCase() : 'to go, ' + m.n.toLowerCase() });
const mod = o => { const k = o.d + '|' + (o.x || ''); if (!MODS.has(k)) MODS.set(k, WD[o.d](o)); return MODS.get(k); };
const SHAPES = { ring: 'Ring', tube: 'Tube', plates: 'Plates', dial: 'Dial', days: 'Days', line: 'Line', number: 'Number', words: 'Words' };
const ONE = ['tile', 'dots', 'stairs', 'moon'], shapesOf = o => { const m = mod(o); return o.d2 ? ['rings2', 'tubes2', 'split'] : m.heart ? ['glow', 'ripple', 'number'] : m.words ? ['words'] : ['ring', 'tube', 'tile', 'dots', 'stairs', 'moon', 'plates', 'dial', 'days', 'line', 'number'].filter(s => (!ONE.includes(s) || !m.line) && (s !== 'days' || m.h.length) && (s !== 'line' || m.line || m.h.length)); };
const START = () => ({ two: 0, gym: [{ d: 'steps', s: 'ring', c: 0 }, { d: 'protein', s: 'tube', c: 1 }, { d: 'sleep', s: 'dial', c: 2 }, SX.demoHeart ? { d: 'heart', s: 'glow', c: 0 } : { d: 'week', s: 'plates', c: 3 }], rest: [{ d: 'protein', s: 'ring', c: 1 }, { d: 'steps', s: 'days', c: 4 }, { d: 'sleep', s: 'tube', c: 2 }, { d: 'weight', s: 'line', c: 0 }] });
const boards = () => { const b = Object.assign(START(), settings.top); ['gym', 'rest'].forEach(k => { b[k] = (Array.isArray(b[k]) ? b[k] : START()[k]).filter(o => o && WD[o.d] && SHAPES[o.s] && WCOL[o.c] && (!o.d2 || WD[o.d2])).slice(0, 4).map(o => ({ ...o })); }); return b; };
let bdE = null; const bdK = () => bdE || (boards().two && restDay() ? 'rest' : 'gym');
let board = [], boardS = ''; const readBoard = () => { board = boards()[bdK()]; boardS = JSON.stringify(board); };
const keep = () => { const b = boards(); b[bdK()] = board; settings.top = b; boardS = JSON.stringify(board); saveSettings(); };
const frac = (m, v) => { const b = m.base || 0; return clamp((v - b) / ((m.g - b) || 1), 0, 1.15); };

/* Each shape draws itself once, then only moves its parts. w, h: room. p: how full, 0 to 1 */
const S$ = (n, a) => `<${n} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`;
function shape(e, o, w, h) {
  const m = view(mod(o), o), c = colOf(o.c), off = 'rgba(255,255,255,.13)', wide = w > h * 1.55 && w - h > 110, q = s => e.querySelector(s), svg = (s, W = w) => `<svg viewBox="0 0 ${W} ${h}" width="${W}" height="${h}">${s}</svg>`;
  const text = (x, y, W, al, cls = '') => `<div class="tx ${al} ${cls}" style="left:${x}px;top:${y}px;width:${W}px"><b></b><span>${esc(m.l)}</span></div>`;
  const fit = (W, max) => { const L = Math.max(m.f(m.v()).length, m.f(m.g).length, 2); return Math.floor(Math.min(max, W / (L * .56))); };
  let set = () => {}, fs = 30;
  if (SX.SH2[o.s]) {
    const m2 = o.d2 && mod({ d: o.d2, x: o.x2 }), c2 = colOf(o.c2 == null ? (o.c + 1) % 5 : o.c2), R = SX.SH2[o.s](e, o, w, h, { m, m2, c, c2, wide, fit, legend: m2 && SX.legend(o, c, c2, m, m2) }), B = [...e.querySelectorAll('.tx b')], N = [0, 1].map(i => [...e.querySelectorAll('.n' + i)]), w0 = []; B.forEach(b => { b.style.fontSize = R.fs + 'px'; });
    return (p, val, sl, q, v2) => { R.set(p, sl, q); [[B.concat(N[0]), m, val], [N[1], m2, v2]].forEach(([l, k, v], i) => { if (!k || !l.length) return; const t = k.f(Math.max(0, v)); if (t !== w0[i]) { w0[i] = t; l.forEach(b => { b.textContent = t; }); } }); };
  }
  if (o.s === 'ring') {
    const s = Math.min(h, w), sw = s < 110 ? 9 : 16, r = s / 2 - 10, cx = wide ? s / 2 : w / 2, C = 2 * Math.PI * r; fs = wide ? fit(w - s - 24, 46) : fit(r * 1.5, 40);
    e.innerHTML = svg(S$('circle', { cx, cy: h / 2, r, fill: 'none', stroke: off, 'stroke-width': sw }) + S$('circle', { class: 'm', cx, cy: h / 2, r, fill: 'none', stroke: c, 'stroke-width': sw, 'stroke-linecap': 'round', 'stroke-dasharray': C, transform: `rotate(-90 ${cx} ${h / 2})` }) + S$('circle', { class: 'k', r: 5, fill: 'var(--night)' })) + (wide ? text(s + 20, h / 2 - fs * .75, w - s - 20, 'l') : text(cx - r, h / 2 - fs * .72 - (s < 110 ? 3 : 0), r * 2, s < 110 ? 'c sm' : 'c'));
    const M = q('.m'), K = q('.k'); set = p => { const v = clamp(p, 0, 1); M.style.strokeDashoffset = C * (1 - v); M.style.opacity = v < .004 ? 0 : 1; const a = (v * 360 - 90) * Math.PI / 180; K.setAttribute('cx', cx + r * Math.cos(a)); K.setAttribute('cy', h / 2 + r * Math.sin(a)); K.style.opacity = v < .03 ? 0 : 1; };
  } else if (o.s === 'tube') {
    const W = wide ? w * .5 : Math.min(66, w * .42), id = 'c' + Math.random().toString(36).slice(2, 7); fs = fit(w - W - 14, 44);
    e.innerHTML = svg(`<clipPath id="${id}">${S$('rect', { x: 0, y: 2, width: W, height: h - 4, rx: Math.min(30, W / 2) })}</clipPath><g clip-path="url(#${id})">${S$('rect', { width: W, height: h, fill: off })}<path class="m2" fill="${c}" opacity=".45"/><path class="m" fill="${c}"/></g>`) + text(W + 14, h - fs * 1 - 34, w - W - 14, 'l');
    const A = q('.m'), B = q('.m2'); set = (p, sl) => { const y = h - 2 - (h - 4) * clamp(p, 0, 1), ln = clamp(Math.tan(SX.lean || 0) * W / 2, -W * .4, W * .4), d = s => { const t = sl * 16 * s + ln, b = 3 * Math.abs(sl); return `M0,${y + t} C${W * .33},${y + t * .33 - b} ${W * .67},${y - t * .33 + b} ${W},${y - t} V${h} H0Z`; }; A.setAttribute('d', d(1)); B.setAttribute('d', d(-1.2)); };
  } else if (o.s === 'plates') {
    const N = m.g <= 8 ? m.g : 8, W = wide ? w * .5 : Math.min(76, w * .48), ph = (h - 4) / N; fs = fit(w - W - 18, 42);
    e.innerHTML = [...Array(N)].map((_, i) => `<i class="pp" style="width:${W}px;height:${ph - 4}px;top:${h - 2 - ph * (i + 1) + 2}px;--c:${c}"></i>`).join('') + `<i class="pn" style="left:${W - 7}px"></i>` + text(W + 18, h - fs - 34, w - W - 18, 'l');
    const P = [...e.querySelectorAll('.pp')], pin = q('.pn'); set = p => { const n = clamp(p, 0, 1) * N; P.forEach((x, i) => { const on = n > i + .45; if (x.on !== on) { x.on = on; x.classList.toggle('on', on); } }); const y = Math.max(ph * .5, Math.min(n, N) * ph - ph / 2); pin.style.transform = `translate3d(0,${h - 2 - y - 5}px,0)`; pin.style.opacity = n < .45 ? 0 : 1; };
  } else if (o.s === 'dial') {
    const s = Math.min(w, h * 1.12), r = s / 2 - 4, cx = wide ? s / 2 : w / 2, cy = Math.min(h * .56, r + 4), T = 31; fs = wide ? fit(w - s - 24, 46) : fit(r * 1.15, 32); const an = i => (-210 + 240 * i) * Math.PI / 180;
    e.innerHTML = svg([...Array(T)].map((_, i) => { const a = an(i / (T - 1)), l = i % 5 ? 10 : 17; return `<line class="t" x1="${cx + r * Math.cos(a)}" y1="${cy + r * Math.sin(a)}" x2="${cx + (r - l) * Math.cos(a)}" y2="${cy + (r - l) * Math.sin(a)}" stroke-width="4" stroke-linecap="round"/>`; }).join('') + `<g class="m">${S$('rect', { x: cx - 3, y: cy - r + 24, width: 6, height: r - 24, rx: 3, fill: '#fff' })}</g>` + S$('circle', { cx, cy, r: 9, fill: '#fff' })) + (wide ? text(s + 20, h / 2 - fs * .75, w - s - 20, 'l') : text(0, cy + r * .28, w, 'c'));
    const L = [...e.querySelectorAll('.t')], N = q('.m'); set = p => { const v = clamp(p, -.03, 1.05); L.forEach((l, i) => { const on = v > 0 && i / (T - 1) <= v + .005; if (l.on !== on) { l.on = on; l.style.stroke = on ? c : off.replace('.13', '.25'); } }); N.setAttribute('transform', `rotate(${-120 + 240 * v} ${cx} ${cy})`); };
  } else if (o.s === 'days') {
    fs = fit(w, 34); const top = fs + 30, H2 = h - top - 2, v7 = [...m.h, 0], gw = w / 7, lo = m.base || 0; const mx = Math.max(m.g, ...m.h);
    e.innerHTML = text(0, 0, w, 'l', 'rw') + svg(v7.map((v, i) => { const y = v ? Math.max(8, (v - lo) / (mx - lo) * H2) : 0; return i < 6 ? v ? S$('rect', { x: i * gw + 2, y: h - 2 - y, width: gw - 4, height: y, rx: 5, fill: '#fff', opacity: .26 }) : S$('circle', { cx: i * gw + gw / 2, cy: h - 6, r: 3, fill: '#fff', opacity: .45 }) : S$('rect', { class: 'm', x: i * gw + 2, width: gw - 4, rx: 5, fill: c }); }).join(''));
    const M = q('.m'), k = (m.g - lo) / (mx - lo); set = p => { const y = Math.max(6, clamp(p, 0, 1.1) * k * H2); M.setAttribute('y', h - 2 - y); M.setAttribute('height', y); };
  } else if (o.s === 'number') {
    fs = fit(w, Math.min(96, h * .62)); e.innerHTML = text(0, Math.max(0, (h - fs - 44) / 2), w, 'l', 'huge') + `<i class="ln" style="top:${Math.min(h - 8, (h - fs - 44) / 2 + fs + 34)}px"><u style="background:${c}"></u></i>`; q('b').style.color = c; const U = q('u'); set = p => { U.style.transform = `scaleX(${clamp(p, 0, 1)})`; };
  } else if (o.s === 'line') {
    fs = fit(w, 34); const top = fs + 30, H2 = h - top - 8, a = (m.line || [...m.h, m.v()]).filter(x => x > 0), lo = Math.min(...a), hi = Math.max(...a), X = i => a.length < 2 ? w / 2 : 5 + i * (w - 10) / (a.length - 1), Yv = v => top + H2 - (v - lo) / (hi - lo || 1) * (H2 - 8);
    e.innerHTML = text(0, 0, w, 'l', 'rw') + svg(a.length ? `<polyline points="${a.map((v, i) => X(i).toFixed(1) + ',' + Yv(v).toFixed(1)).join(' ')}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${X(a.length - 1)}" cy="${Yv(a[a.length - 1])}" r="7" fill="#fff"/>` : `<path d="M4,${h - 20}H${w - 4}" stroke="${off}" stroke-width="4" stroke-dasharray="2 9"/>`);
  } else {
    const L = String(m.t).length, big = m.small ? 17 : Math.floor(clamp(w / Math.max(4.2, Math.min(L, 11) * .56), 20, 44)); fs = big; e.innerHTML = `<div class="wt${m.small ? ' sm' : ''}" style="--c:${c}"><b>${esc(m.t)}</b><span>${esc(m.l)}</span></div>`; e.querySelector('.wt b').style.fontSize = fs + 'px'; return () => {};
  }
  const b = q('.tx b'); b.style.fontSize = fs + 'px'; let was = ''; return (p, val, sl) => { set(p, sl); const t = m.f(Math.max(0, val)); if (t !== was) b.textContent = was = t; };
}

/* Live widgets */
const wBox = document.createElement('div'); wBox.id = 'w'; $('#top').after(wBox);
const edit = document.createElement('section'); edit.id = 'edit'; edit.setAttribute('aria-label', 'Edit widgets'); $('#box').before(edit);
let W4 = [], editing = false, wpick = 0, pan = null, hold = 0;
const F0 = 60, S0 = 44, topY = i => H - FOOT - S0 * 3 - (i ? S0 * (i - 1) * -1 : F0), stackY = i => i ? H - FOOT - STRIP * (4 - i) : HOME;
const T = new Spring(0, 190, 25, () => { phone.style.setProperty('--p', clamp(1 - T.v * 2.6, 0, 1)); phone.style.setProperty('--t', clamp(1 - T.v, 0, 1)); phone.style.setProperty('--h', clamp((T.v - .2) * 2.2, 0, 1)); phone.classList.toggle('up', T.v > .22); drawW(); FD.home.poke(); FD.train.poke(); if (!open && !editing) order.forEach((id, i) => { const y = homeY(i); if (i) Y[id].go(y); else Y[id].set(y); }); if (T.v < .22) SX.beat(); SX.water(); if (T.v > .9) T.far = 1; else if (T.v < .35 && T.far) { T.far = 0; wind(); } }); T.eps0 = .0015;
const homeY = i => { const a = topY(i), b = stackY(i), t = T.v; return a + (b - a) * (t > 1 ? 1 + (t - 1) * .25 : t); };
const slosh = new Spring(0, 90, 3.6, () => W4.forEach(w => w.draw())); slosh.eps0 = .006; 
const cells = n => { const top = 80, bot = editing ? top + Math.min(330, H * .42) : topY(0) - 20, L = 24, G = 22, w = (W - L * 2 - G) / 2, h = (bot - top - G) / 2, full = W - L * 2; return n === 1 ? [[L, top, full, bot - top]] : n === 2 ? [[L, top, full, h], [L, top + h + G, full, h]] : n === 3 ? [[L, top, w, h], [L + w + G, top, w, h], [L, top + h + G, full, h]] : [0, 1, 2, 3].map(i => [L + (i % 2) * (w + G), top + (i >> 1) * (h + G), w, h]); };
const two = o => o.d2 ? mod({ d: o.d2, x: o.x2 }) : null, sigOf = o => [mod(o), two(o)].map(m => m && [m.t, m.l, m.g, m.h, m.line].join('|')).join();
function buildW(jump = true) {
  setTimeout(() => SX.water(), 0); wBox.innerHTML = ''; const C = cells(board.length); W4 = board.map((o, i) => {
    const e = document.createElement('button'), m = mod(o), [x, y, w, h] = C[i]; e.className = 'wd'; e.style.cssText = `width:${w}px;height:${h}px`; e.innerHTML = '<div class="in"></div><svg class="mini" viewBox="0 0 40 40"><circle cx="20" cy="20" r="15"/><circle class="mm" cx="20" cy="20" r="15" pathLength="100" stroke-dasharray="100" transform="rotate(-90 20 20)"/></svg>'; wBox.append(e); e.dataset.i = i;
    const inn = e.firstChild, mm = e.querySelector('.mm'), draw = shape(inn, o, w, h), r = { o, e, w, h, i }; mm.style.stroke = colOf(o.c); r.m2 = two(o);
    r.val = new Spring(jump === 'wind' ? 0 : m.v(), 70, 11, () => r.draw()); r.val.eps0 = Math.max(.003, m.g / 900); r.draw = () => { const p = frac(m, r.val.v); draw(m.base && r.val.v < m.base ? 0 : p, r.val.v, slosh.v, r.m2 ? frac(r.m2, r.v2.v) : 0, r.v2 && r.v2.v); mm.style.strokeDashoffset = 100 - clamp(p, 0, 1) * 100; };
    if (r.m2) { r.v2 = new Spring(jump === 'wind' ? 0 : r.m2.v(), 70, 11, () => r.draw()); r.v2.eps0 = Math.max(.003, r.m2.g / 900); }
    r.x = new Spring(x, 300, 24, drawW); r.y = new Spring(y, 300, 24, drawW); r.press = new Spring(1, 500, 16, drawW); r.press.eps0 = .002; r.sig = sigOf(o); r.draw(); return r;
  }); label(); drawW();
}
function label() { W4.forEach(r => { const m = mod(r.o), v = m.v(); r.e.setAttribute('aria-label', `${m.n}, ${m.words ? m.t + ', ' + m.l : m.f(v) + ' ' + m.l}${r.m2 ? `. ${r.m2.n}, ${r.m2.f(two(r.o).v())} ${r.m2.l}` : ''}${!m.words && v >= m.g && /body|food|week/.test(m.to || '') && r.o.d !== 'weight' ? ', met' : ''}. ${editing ? 'Edit' : m.tap ? 'Tap' : 'Open'}`); r.e.classList.toggle('sel', editing && r.i === wpick); }); }
/* Scrolling up shrinks each widget into a small ring in the header, one after the other */
function drawW() {
  const t = editing ? 0 : clamp(T.v, 0, 1); W4.forEach((r, i) => {
    const k = clamp(t * 1.35 - i * .09, 0, 1), e = k * k * (3 - 2 * k), s = (1 - e) + e * (40 / Math.min(r.w, r.h)), X = 22 + i * 50, Y0 = 24, x = r.x.v + (X - r.x.v) * e + (Math.min(r.w, r.h) < r.w ? 0 : 0), y = r.y.v + (Y0 - r.y.v) * e;
    r.e.style.transform = `translate3d(${x}px,${y}px,0) scale(${s * r.press.v})`; r.e.style.transformOrigin = e > 0 ? '0 0' : '50% 50%'; r.e.firstChild.style.opacity = clamp(1.15 - e * 1.6, 0, 1); const mi = r.e.lastChild; mi.style.opacity = clamp((e - .55) * 2.6, 0, 1); mi.style.width = mi.style.height = Math.min(r.w, r.h) + 'px';
  });
}
/* Fill up from empty, with a tick in the hand as each one lands */
function wind() { SX.beat(); W4.forEach((r, i) => { r.val.set(0); if (r.m2) r.v2.set(0); setTimeout(() => { r.val.go(mod(r.o).v()); if (r.m2) r.v2.go(two(r.o).v()); if (calm) return; setTimeout(() => buzz(9), 260); }, 90 * i); }); slosh.go(0, 7); }
/* what a tap on a widget does: opens its page, or does its one thing */
function tapW(r, y) { const t2 = y != null && r.m2 && r.e.querySelector('.t2'), b2 = t2 && t2.getBoundingClientRect(), m = b2 && y > b2.top - 4 && (r.o.s !== 'split' || y < b2.bottom) && (r.o.s !== 'split' || F0x > b2.left) ? two(r.o) : mod(r.o); track('w:' + r.o.d); if (m.tap) m.tap(); else if (/^pg:/.test(m.to || '')) SX.go(m.to.slice(3)); else if (m.to) show(m.to); }
let F0x = 0; /* where the finger went down, for a widget with two values */
function fresh4() { let ch = 0; if (!editing && W4.some(r => r.sig !== sigOf(r.o))) { buildW(); return; } W4.forEach(r => { const v = mod(r.o).v(); if (Math.abs(r.val.to - v) > 1e-6) { if (r.o.d === 'heart') r.val.set(v); else { ch = 1; r.val.go(v); } } if (r.m2) { const u = two(r.o).v(); if (Math.abs(r.v2.to - u) > 1e-6) { ch = 1; r.v2.go(u); } } }); if (ch) slosh.go(0, 9); label(); }

/* Finger: the whole home screen is one surface */
const D = () => topY(0) - HOME;
function panStart(e, x) { pan = { id: e.pointerId, y: e.clientY, x: e.clientX, t: T.v, m: 0, ly: e.clientY, lt: e.timeStamp, vy: 0, w: null, ...x }; springs.delete(T); T.s = 0; }
phone.addEventListener('pointerdown', e => {
  if (SX.top || open || pan || g || e.target.closest('.alt,#toast.on,#box,#sheet.on,#veil,#ideas,#edit,#me,#ed,#palb,#cols') || phone.classList.contains('asking')) return; const we = e.target.closest('.wd'), sl = e.target.closest('.slab');
  if (editing) { if (we) { e.stopPropagation(); const r = W4[+we.dataset.i]; choose(r.i); pan = { id: e.pointerId, y: e.clientY, x: e.clientX, m: 0, drag: r, bx: r.x.v, by: r.y.v }; r.press.go(1.06); buzz(8); } return; }
  if (sl && T.v > .985) return; e.stopPropagation(); const r = we && W4[+we.dataset.i]; panStart(e, { w: r, sl: sl && sl.id });
  if (r) { r.press.go(.94); buzz(5); FD.home.shock(e.clientX - phone.getBoundingClientRect().left, e.clientY - phone.getBoundingClientRect().top); clearTimeout(hold); if (T.v < .1) hold = setTimeout(() => { if (pan && pan.w === r && pan.m < 6) { pan = null; r.press.go(1); buzz([10, 40, 20]); editOn(r.i); } }, 480); }
}, true);
addEventListener('pointermove', e => {
  if (!pan || e.pointerId !== pan.id) return; const dy = e.clientY - pan.y; pan.m = Math.max(pan.m, Math.abs(dy), Math.abs(e.clientX - pan.x)); if (pan.m < 6) return;
  if (pan.drag) { const r = pan.drag; r.x.set(pan.bx + e.clientX - pan.x); r.y.set(pan.by + dy); r.e.style.zIndex = 5; const C = cells(W4.length), cx = r.x.v + r.w / 2, cy = r.y.v + r.h / 2, j = C.findIndex(c => cx > c[0] && cx < c[0] + c[2] && cy > c[1] && cy < c[1] + c[3]); if (j >= 0 && j !== r.i) { const i = r.i, a = board[i]; board.splice(i, 1); board.splice(j, 0, a); wpick = j; buzz(12); keep(); const q = [e.clientX, e.clientY, r.x.v, r.y.v]; if (W4.length === 4) { W4.splice(i, 1); W4.splice(j, 0, r); W4.forEach((z, k) => { z.i = k; z.e.dataset.i = k; if (z !== r) { z.x.go(C[k][0]); z.y.go(C[k][1]); } }); label(); } else { buildW(); const n = W4[j]; n.x.set(q[2]); n.y.set(q[3]); n.press.set(1.06); pan = { id: pan.id, x: q[0], y: q[1], m: 9, drag: n, bx: q[2], by: q[3] }; } } return; }
  clearTimeout(hold); if (pan.w && T.v < .1 && (pan.hz || Math.abs(e.clientX - pan.x) > 14 && Math.abs(e.clientX - pan.x) > Math.abs(dy) * 1.6)) { const r = pan.w, dx = e.clientX - pan.x; if (!pan.hz) { pan.hz = 1; pan.bx = r.x.v; r.press.go(1); buzz(6); } r.x.set(pan.bx + dx * .45); return; }
  if (pan.w && !pan.hz && T.v < .1 && Math.abs(e.clientX - pan.x) > Math.abs(dy) * 1.6) return; /* still finding out where it is going */
  if (pan.w) { pan.w.press.go(1); pan.w = null; } pan.sl = null; const dt = e.timeStamp - pan.lt; if (dt > 0) { pan.vy = .7 * (e.clientY - pan.ly) / dt * 1000 + .3 * pan.vy; slosh.go(0, clamp(slosh.s - (e.clientY - pan.ly) * .22, -12, 12)); pan.ly = e.clientY; pan.lt = e.timeStamp; }
  let t = pan.t - (dy - Math.sign(dy) * 6) / D(); if (t < 0) t *= .25; if (t > 1) t = 1 + (t - 1) * .25; const half = T.v > .5; T.v = T.to = t; T.paint(); if (half !== t > .5) buzz(10);
});
const panEnd = e => {
  if (!pan || e.pointerId !== pan.id) return; const q = pan; pan = null; clearTimeout(hold); const ok = e.type === 'pointerup';
  if (q.drag) { const c = cells(W4.length)[q.drag.i]; q.drag.press.go(1); q.drag.x.go(c[0]); q.drag.y.go(c[1]); q.drag.e.style.zIndex = ''; return; }
  if (q.hz) { const r = q.w, dx = e.clientX - q.x; r.x.go(cells(W4.length)[r.i][0]); if (ok && Math.abs(dx) > 40) nextShape(r.i, dx < 0 ? 1 : -1); return; }
  if (q.w) q.w.press.go(1); if (q.m < 6) { if (!ok) return T.go(Math.round(T.v)); if (q.sl) return show(q.sl); if (T.v > .5) return T.go(0); if (q.w) { T.go(0); F0x = e.clientX; tapW(q.w, e.clientY); return; } return T.go(Math.round(T.v)); }
  const v = -q.vy / D(), to = T.v + v * .16 > .5 ? 1 : 0; T.go(to, clamp(v, -9, 9)); buzz(to ? 14 : 8);
}; addEventListener('pointerup', panEnd); addEventListener('pointercancel', panEnd);
let wheelT = 0; phone.addEventListener('wheel', e => { if (SX.top || open || editing || phone.classList.contains('asking') || Math.abs(e.deltaY) < 8 || Date.now() - wheelT < 500) return; const to = e.deltaY > 0 ? 1 : 0; if (to !== T.to) { wheelT = Date.now(); T.go(to); slosh.go(0, 8); } }, { passive: true });
addEventListener('keydown', e => { if (SX.top || open || phone.classList.contains('asking')) return; if (e.key === 'Escape' && editing) return editOff(); if (editing) return; if (e.key === 'ArrowDown') T.go(1); if (e.key === 'ArrowUp') T.go(0); });
wBox.addEventListener('click', e => { if (e.detail) return; const w = e.target.closest('.wd'); if (!w) return; const r = W4[+w.dataset.i]; if (editing) choose(r.i); else if (T.v > .5) T.go(0); else tapW(r); });

/* a swipe sideways on a widget shows its next design */
function nextShape(i, d) { const o = board[i], l = shapesOf(o); if (l.length < 2) return; o.s = l[(l.indexOf(o.s) + d + l.length) % l.length]; keep(); buildW(); const r = W4[i]; r.val.set(0); r.val.go(mod(o).v()); if (r.m2) { r.v2.set(0); r.v2.go(two(o).v()); } r.press.v = .88; r.press.go(1); buzz(12); toast(SHAPES[o.s]); }
/* Editor: the stack drops away, the widgets stay live while you change them */
function editOn(i) { editing = true; wpick = clamp(i || 0, 0, Math.max(0, board.length - 1)); phone.classList.add('ed'); T.set(0); arrange(); buildW(); panel(); guard(); }
function editOff() { editing = false; phone.classList.remove('ed'); keep(); bdE = null; readBoard(); guard(); arrange(); buildW('wind'); wind(); buzz(12); }
function choose(i) { wpick = i; label(); panel(); }
function panel() {
  const o = board[wpick], P = edit.scrollTop, sc = [...edit.querySelectorAll('.sl')].map(e => e.scrollLeft); if (!o) { edit.innerHTML = '<div class="hd"><b>No widgets</b><button data-a="w-done">Done</button></div><p>The stack starts right at the top now.</p><button class="ad" data-a="w-add">Add a widget</button>'; return; }
  const sh = shapesOf(o), b = boards(), m0 = mod(o), m2 = two(o), can = Object.keys(WD).filter(k => !WD[k].hide || k === o.d), day = b.two ? `<div class="sl bd2">${[['gym', 'Gym day'], ['rest', 'Rest day']].map(([k, n]) => `<button class="ch${k === bdK() ? ' on' : ''}" data-a="w-b" data-k="${k}" aria-pressed="${k === bdK()}">${n}</button>`).join('')}</div>` : '';
  const ch = (a, k, on, n) => `<button class="ch${on ? ' on' : ''}" data-a="${a}" data-k="${esc(k)}" aria-pressed="${on}">${n}</button>`, lb = t => `<h4>${t}</h4>`, cl = (a, i0) => `<div class="sl cl">${WCOL.map((c, i) => `<button data-a="${a}" data-k="${i}" aria-label="Color ${i + 1}" aria-pressed="${i === i0}" class="${i === i0 ? 'on' : ''}" style="--c:${colOf(i)}"></button>`).join('')}</div>`, c2 = o.c2 == null ? (o.c + 1) % 5 : o.c2;
  edit.innerHTML = `<div class="hd"><b>${m0.n}${m2 ? ' and ' + mid(m2.n) : ''}</b><button data-a="w-done">Done</button></div>${day}${lb('Shows')}<div class="sl">${can.map(k => ch('w-d', k, k === o.d, mod({ d: k }).n)).join('')}</div>${m0.lifts ? `<div class="sl">${m0.lifts.map(n => ch('w-x', n, n === (o.x || m0.lifts[0]), esc(low(n)))).join('')}</div>` : ''}
  ${m0.words ? '' : `${lb('Design')}<div class="sl sh">${sh.map(s => `<button class="${s === o.s ? 'on' : ''}" data-a="w-s" data-k="${s}" aria-pressed="${s === o.s}"><div class="pv" data-k="${s}"></div><span>${SHAPES[s]}</span></button>`).join('')}</div>`}
  ${m0.words ? '' : `${lb(m2 ? 'Second one, inside' : 'Add a second one to the same widget')}<div class="sl">${ch('w-2', '', !o.d2, 'None')}${m2 ? '<button class="ch" data-a="w-sw">Swap the two</button>' : ''}${can.filter(k => k !== o.d && k !== 'lift' && !mod({ d: k }).words).map(k => ch('w-2', k, k === o.d2, mod({ d: k }).n)).join('')}</div>`}
  ${lb(m2 ? 'Color of ' + mid(m0.n) : 'Color')}${cl('w-c', o.c)}${m2 ? lb('Color of ' + mid(m2.n)) + cl('w-c2', c2) : ''}
  ${says(o) ? `${lb('The number')}<div class="sl">${Object.keys(SAYS).map(k => ch('w-t', k, k === (o.t || 'n'), SAYS[k])).join('')}</div>` : ''}
  <div class="ft"><button data-a="w-rm">Remove</button>${board.length < 4 ? '<button data-a="w-add">Add a widget</button>' : '<span>Drag widgets to move them</span>'}<button data-a="w-two">${b.two ? 'One board for every day' : 'Different on rest days'}</button></div>`;
  edit.querySelectorAll('.pv').forEach(e => { const p = { ...o, s: e.dataset.k }, d = shape(e, p, 150, 150), v = Math.max(m0.v(), m0.g * .3); d(frac(m0, m0.base ? m0.v() : v), m0.v(), 0, m2 ? Math.max(.25, frac(m2, m2.v())) : 0, m2 ? m2.v() : 0); }); edit.querySelectorAll('.sl').forEach((e, i) => { e.scrollLeft = sc[i] || 0; }); edit.scrollTop = P;
}
$('#top').insertAdjacentHTML('beforeend', '<button id="ed">Edit</button>'); $('#me').before($('#ed')); $('#ed').onclick = () => editing ? editOff() : editOn(0);
edit.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; e.stopPropagation(); const o = board[wpick], a = b.dataset.a, k = b.dataset.k; buzz(8);
  if (a === 'w-done') return editOff(); if (a === 'w-b') { keep(); bdE = k; readBoard(); wpick = 0; } if (a === 'w-two') { const z = boards(); z.two = z.two ? 0 : 1; settings.top = z; saveSettings(); bdE = null; readBoard(); wpick = 0; } if (a === 'w-d') { o.d = k; delete o.x; if (o.d2 === k || mod(o).words) { delete o.d2; delete o.c2; } const l = shapesOf(o); if (!l.includes(o.s)) o.s = l[0]; } if (a === 'w-x') o.x = k; if (a === 'w-s') o.s = k; if (a === 'w-c') o.c = +k; if (a === 'w-c2') o.c2 = +k; if (a === 'w-t') o.t = k;
  if (a === 'w-2') { if (k) o.d2 = k; else { delete o.d2; delete o.c2; } const l = shapesOf(o); if (!l.includes(o.s)) o.s = l[0]; } if (a === 'w-sw') { const c2 = o.c2 == null ? (o.c + 1) % 5 : o.c2; [o.d, o.d2] = [o.d2, o.d]; o.c2 = o.c; o.c = c2; delete o.x; }
  if (a === 'w-rm') { board.splice(wpick, 1); wpick = Math.max(0, wpick - 1); } if (a === 'w-add') { const d = Object.keys(WD).find(x => !WD[x].hide && !board.some(q => q.d === x)); const z = { d, s: ['ring', 'number', 'dial', 'days'][board.length], c: board.length }, l = shapesOf(z); if (!l.includes(z.s)) z.s = l[0]; board.push(z); wpick = board.length - 1; }
  keep(); buildW(); const r = W4[wpick]; if (r) { r.val.set(0); r.val.go(mod(r.o).v()); if (r.m2) { r.v2.set(0); r.v2.go(two(r.o).v()); } r.press.v = .9; r.press.go(1); slosh.go(0, 8); } panel();
});

/* ---------- the background is part of the machine: Rings ----------
   Each place has one canvas. It aims at what you hold, follows with a little lag, and stops drawing when it has settled.
   Heavier spreads the rings, a rest pulls them in and lets them grow back. They stay away from the big number, the reps and the header. */
let pinY = 0, kgY = 0, F = null;
const finger = e => { const q = phone.getBoundingClientRect(); return { x: e.clientX - q.left, y: e.clientY - q.top }; };
phone.addEventListener('pointerdown', e => { F = finger(e); if (SX.top) return FD.pg.poke(); if (!open) FD.home.poke(); }, true);
addEventListener('pointermove', e => { if (!F || !e.buttons) return; F = finger(e); if (SX.top) return FD.pg.poke(); if (!open) FD.home.poke(); else if (held && held.on) FD.food.poke(); });
['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { if (F) { F = null; stir(); } }));
const AIM = {
  pg() { const T = SX.top; if (F) return { x: F.x, y: F.y, p: .5, l: H, rest: 1 }; return { x: W - 46, y: 128 - Math.min(170, T.y * .45), p: T.p, l: H, rest: 1 }; },
  train() {
    const t = stage.offsetTop, h = stage.clientHeight, K = kind(), p = L().nw ? rep / Math.max(1, L().best[1]) : kgAt(clamp(pinS.v, 0, 400)) / (L().best[0] || 1), q0 = restNow(), rest = q0.k === 'run' || q0.k === 'pause' ? q0.p : 1;
    const y = K === 'stack' || K === 'body' ? t + pinY : K === 'bar' ? t + h * .5 : t + h * .55, x = K === 'stack' || K === 'body' ? W * .5 + 30 : K === 'bar' ? 60 + discs.reduce((a, o) => a + o.d[2] + 2, 0) : W / 2;
    return { x, y, p: clamp(p, 0, 1.15), q: [K === 'stack' || K === 'body' ? W * .5 + 58 : K === 'bar' ? W - 150 : W / 2 - 80, t + kgY - 8, K === 'stack' || K === 'body' ? W * .5 - 62 : 160, 112], l: K === 'stack' || K === 'body' ? y : t + 24 + clamp(p, 0, 1) * (h - 40), rest };
  },
  food() { const a = $('#plates'), t = a.offsetTop, h = a.clientHeight, p = prot() / (pGoal() || 140); if (held && held.on && F) return { x: F.x, y: F.y, p: .8, l: t + h * (1 - clamp(p, 0, 1)), rest: 1, up: 1 }; return { x: W / 2, y: t + h * (1 - clamp(p, 0, 1)), p, l: t + h * (1 - clamp(p, 0, 1)), rest: 1, up: 1 }; },
  body() { const a = $('#wt'), c = a.querySelector('circle'); return { x: 26 + (c ? +c.getAttribute('cx') : W / 2), y: a.offsetTop + (c ? +c.getAttribute('cy') : 60), p: .6, l: a.offsetTop + (c ? +c.getAttribute('cy') : 60), rest: 1 }; },
  week() { const c = $('#wk').querySelectorAll('.cols>div')[wkSel], a = $('#wk'); if (!c) return { x: W / 2, y: H / 2, p: .5, l: H / 2, rest: 1 }; const n = (wkOf().l[wkSel] || [0, 0])[1]; return { x: a.offsetLeft + c.offsetLeft + c.offsetWidth / 2, y: a.offsetTop + a.clientHeight * (1 - n / wkOf().of), p: .25 + n / 7, l: a.offsetTop + a.clientHeight * (1 - n / wkOf().of), rest: 1 }; },
  home() { const y = topY(0) + (HOME - topY(0)) * T.v; if (F) return { x: F.x, y: F.y, p: .75, l: y * .52, rest: 1 }; return { x: W / 2, y, p: .5 + T.v * .4, l: y * .52, rest: 1 }; }
};
/* the rings stay a background: they melt into the page towards the edge, follow without overshooting, and a touch sends one thin wave. CALM: how much of their color shows */
const CALM = .62;
class Field {
  constructor(id, on) { this.id = id; this.c = document.createElement('canvas'); this.c.className = 'fd'; on.prepend(this.c); this.g = this.c.getContext('2d'); this.t = Array.from({ length: 6 }, () => ({ x: 0, y: 0, vx: 0, vy: 0 })); this.p = { v: 0, s: 0 }; this.w = 0; this.hit = null; this.raf = 0; }
  live() { if (!st || host.hidden || document.hidden) return false; if (this.id === 'pg') return !!SX.top; if (SX.top) return false; return !(this.id === 'train' && st.done) && (this.id === 'home' ? !open : open === this.id || (!open && order[0] === this.id)); }
  size() { const k = Math.min(2, devicePixelRatio || 1), w = Math.round(W * k), h = Math.round(H * k); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } this.g.setTransform(k, 0, 0, k, 0, 0); }
  poke(jump) { if (!this.live()) return; if (jump || calm || this.cold !== 1) { this.cold = 1; const a = AIM[this.id](); this.t.forEach(q => Object.assign(q, { x: a.x, y: a.y, vx: 0, vy: 0 })); this.p = { v: a.p, s: 0 }; this.a = a; this.draw(); return; } if (!this.raf) { this.at = performance.now(); this.raf = requestAnimationFrame(t => this.step(t)); } }
  tick() { if (this.raf || !this.live() || !this.cold) return; this.a = AIM[this.id](); this.draw(); }
  shock(x, y) { if (calm || !this.live()) return; if (this.id === 'train' && HB.on()) HB.hard(); this.hit = { x, y, r: 0 }; this.poke(); }
  step(now) {
    this.raf = 0; if (!this.live()) { this.cold = 0; this.hit = null; return; }
    const dt = clamp((now - this.at) / 1000, .004, .034), a = this.a = AIM[this.id](); this.at = now; let e = 0;
    for (let n = 0; n < 2; n++) { const d = dt / 2; this.t.forEach((q, i) => { const to = i ? this.t[i - 1] : a, k = i ? 130 : 260, c = i ? 23 : 32; q.vx += (-k * (q.x - to.x) - c * q.vx) * d; q.x += q.vx * d; q.vy += (-k * (q.y - to.y) - c * q.vy) * d; q.y += q.vy * d; }); this.p.s += (-120 * (this.p.v - a.p) - 18 * this.p.s) * d; this.p.v += this.p.s * d; }
    if (this.hit) { this.hit.r += dt * (460 + this.hit.r * .8); if (this.hit.r > H * 1.25) this.hit = null; }
    this.t.forEach((q, i) => { const to = i ? this.t[i - 1] : a; e = Math.max(e, Math.abs(q.x - to.x), Math.abs(q.y - to.y), Math.abs(q.vx) / 12, Math.abs(q.vy) / 12); }); e = Math.max(e, Math.abs(this.p.v - a.p) * 60);
    this.draw(); if (e > .45 || this.hit) this.raf = requestAnimationFrame(t => this.step(t));
  }
  draw() {
    this.size(); const g = this.g, id = this.id === 'pg' ? SX.top.f : this.id, V = Field.v || (Field.v = {}), v = n => V[n] || (V[n] = getComputedStyle(host).getPropertyValue(n).trim());
    const th = SX.theme(id === 'pg' ? 'home' : id), A = th ? th.a : id === 'train' ? PAL.a : id === 'food' ? v('--ice') : id === 'body' ? v('--violet') : id === 'week' ? v('--navy') : v('--night'), B = th ? th.b : id === 'train' ? PAL.b : id === 'food' ? v('--ice2') : id === 'body' ? v('--violet2') : id === 'week' ? v('--navy2') : v('--night2'), K = th ? th.k : id === 'train' ? mix(PAL.a, onC(), PAL.k) : mix(A, onC(), id === 'food' ? .6 : id === 'home' ? .27 : .36);
    const p = this.p.v, a = this.a, hot = clamp((p - .55) / .45, 0, 1), R = (48 + p * 44) * (.2 + .8 * a.rest); g.fillStyle = A; g.fillRect(0, 0, W, H);
    for (let i = 5; i >= 0; i--) { const q = this.t[i]; g.beginPath(); const b = this.id === 'train' && i === 2 ? HB.of(0) : 0; g.arc(q.x, q.y, Math.max(2, (i + 1) * R * (1 + b * .022)), 0, 7); g.fillStyle = mix(A, mix(B, K, clamp(hot * (1 - i / 7) + b * .1, 0, 1)), Math.min(.95, (CALM + b * .09) * Math.pow((6 - i) / 6, 1.45))); g.fill(); }
    if (this.hit && this.hit.r > 0) { const q = this.hit; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); const f = 1 - q.r / (H * 1.3); g.lineWidth = Math.max(1, 34 * f); g.globalAlpha = .42 * f; g.strokeStyle = K; g.stroke(); g.globalAlpha = 1; }
  }
}
/* One ring beats, the third one from the middle, and only just: it grows by two hundredths and gets a touch lighter. Nothing glows and the other rings hold still.
   Only the training page, only with a heart rate. After a set it is fast and slows down as you recover. It holds still 20 seconds after the last touch, and comes back for the last 10 seconds of a rest. */
const HB = { on: () => SX.demoHeart && SX.beatOn !== false && !calm, bpm: 72, t0: 0, seen: 0, id: 0, amp: 0, last: 0,
  knock(t) { if (t < 0) return 0; const T = 60 / this.bpm, d = Math.min(.29, T * .36), h = (x, w) => x < 0 ? Math.exp(-((x / .05) ** 2)) : Math.exp(-((x / w) ** 2)); return h(t - .07, .15) + .55 * h(t - .07 - d, .19); },
  /* how much ring i is swollen now: this beat, and what is left of the one before */
  of(i) { if (!this.amp) return 0; const t = (performance.now() - this.t0) / 1000 - i * .06; return this.amp * (t < 0 ? this.knock(t + 60 / this.bpm) : this.knock(t)); },
  want() { const q = restNow(), n = performance.now(); return FD.train.live() && this.on() && (n - this.seen < 20000 || (q.k === 'run' && q.left <= 10)); },
  wake() { this.seen = performance.now(); this.start(); },
  start() { if (!this.id && this.want()) { const n = performance.now(); if (this.last) this.bpm = 72 + (this.bpm - 72) * Math.exp(-(n - this.last) / 28000); this.t0 = this.last = n; this.id = requestAnimationFrame(t => this.go(t)); } },
  go(n) { this.id = 0; const w = this.want(), dt = Math.min(.1, (n - this.last) / 1000); if (dt < .028) { this.id = requestAnimationFrame(t => this.go(t)); return; } this.last = n; this.amp += ((w ? dragW ? 1.35 : 1 : 0) - this.amp) * Math.min(1, dt * 5); const goal = dragW ? 92 + 40 * FD.train.p.v : 72; this.bpm += (goal - this.bpm) * Math.min(1, dt / (goal > this.bpm ? 1.2 : 28)); if ((n - this.t0) / 1000 >= 60 / this.bpm) this.t0 = n; if (!w && this.amp < .02) { this.amp = 0; FD.train.tick(); return; } if (!FD.train.raf && FD.train.live()) FD.train.draw(); this.id = requestAnimationFrame(t => this.go(t)); },
  hard() { this.bpm = 148; this.t0 = performance.now(); this.wake(); } }; SX.HB = HB;
el.train.addEventListener('pointerdown', () => HB.wake(), true); addEventListener('pointermove', () => { if (dragW) HB.wake(); });
const FD = { home: new Field('home', phone), train: new Field('train', el.train), food: new Field('food', el.food), body: new Field('body', el.body), week: new Field('week', el.week), pg: new Field('pg', document.createElement('div')) }, stir = j => { for (const k in FD) FD[k].poke(j); };

/* ---------- the phone's back button: one entry in the history stands for everything that is open ---------- */
/* settles once per tick, and never while a step back is still on its way, so closing one thing and opening the next cannot walk out of the app */
let skip = 0, gT; const deep = () => $('#sheet').classList.contains('on') || !!SX.top || !!open || editing || phone.classList.contains('asking') || phone.classList.contains('pal'), ours = () => { try { return !!(history.state && history.state.sx); } catch (e) { return false; } };
function guard() { SX.beat(); SX.water(); clearTimeout(gT); gT = setTimeout(() => { if (!SX.ready || host.hidden || skip) return; try { if (deep()) { if (!ours()) history.pushState({ sx: 1 }, ''); } else if (ours()) { skip = 1; history.back(); setTimeout(() => { if (skip) { skip = 0; guard(); } }, 600); } } catch (e) {} }, 0); }
SX.pop = () => { if (skip) { skip = 0; return guard(); } if ($('#mdl', document)) closeModal(); if ($('#sheet').classList.contains('on')) sheet(); else if (phone.classList.contains('asking')) { say.blur(); ask(false); } else if (SX.top) SX.back(); else if (phone.classList.contains('pal')) SX.colorsOff(); else if (editing) editOff(); else if (open) shut(); guard(); };

/* ---------- the app asks for a page or a repaint ---------- */
SX.route = (name, p) => {
  if (!SX.ready) { SX.want = [name, p]; return; } sync();
  const pg = { summary: 'ses:' + p.id, session: 'ses:' + p.id, exsheet: 'ex:' + p.n, day: 'dayv:' + p.k, me: 'you', goals: 'targets', profile: 'profile', prog: 'prog', progday: 'prog', datasync: 'sync', nutai: 'ai', usage: 'usage', info: 'guide', trends: 'week' }[name];
  if (name === 'workout') { SX.allOff(); ex0 = clamp(sxOpen(), 0, LIFTS.length - 1); words(); if (open === 'train') { loadSet(true); arrange(); } else { loadSet(true); show('train'); } return; }
  if (name === 'home') { SX.allOff(); if (open) shut(); paint(); return; } if (name === 'fuel') { SX.allOff(); paint(); return show('food'); } if (name === 'train') { paint(); return SX.go('train'); }
  if (name === 'summary') { SX.allOff(); if (open) shut(); } paint(); if (pg) SX.go(pg);
};
let painted = '';
function paint() {
  if (dragW || held && held.on || pan) { SX.late = 1; return; } const was = st && [st.done, dayK, cid(), curX() && curX().name, curJ()].join(); clearTimeout(keepT); sync(); const now = [st.done, dayK, cid(), curX() && curX().name, curJ()].join();
  if (st.done && open !== 'train') order = order.filter(x => x !== 'train').concat('train'); if (!open && order[0] !== front() && !SX.first) restack(); else words();
  if (!st.done) { if (was !== now || !L().none && r1(dw((curX().sets[curJ()] || { w: 0 }).w || 0)) !== kgAt(st.w)) loadSet(!open || was.split(',')[3] !== now.split(',')[3]); else drawEx(); }
  SX.tint(); if (JSON.stringify(boards()[bdK()]) !== boardS && !editing) { readBoard(); buildW(); } arrange(); if (SX.re && !SX.typing()) SX.re();
}
SX.paint = paint; SX.typing = () => { const a = root.activeElement; return !!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)); };
SX.busy = () => SX.typing() || !!(dragW || held || pan || g);
let secs = ''; SX.tick = () => { if (SX.late && !SX.busy()) { SX.late = 0; paint(); } if (open === 'train') { restText(); HB.start(); } else if (timer && !open && W4.some(r => r.o.d === 'rest')) { MODS.delete('rest|'); W4.forEach(r => { if (r.o.d === 'rest') r.val.set(mod(r.o).v()); }); } const d = tk(); if (secs && secs !== d) { pick = null; dr = null; paint(); } secs = d; };
SX.toast = (m, un) => { if (quiet && /^Set \d+ logged/.test(m)) return; if (/tap Finish|^Set \d+ logged/.test(m)) return; toast(m, un); };

function measure() { H = phone.clientHeight; W = phone.clientWidth; }
function boot() {
  measure(); sync(); readBoard(); order = [...IDS]; words(); IDS.forEach(i => Y[i].set(H + 60)); if (!st.done) { el.train.className = 'slab train is-hero'; sizeStage(); loadSet(true); } T.set(0); T.far = 0; const f = front(); order = [f, ...IDS.filter(i => i !== f && !(i === 'train' && st.done))]; if (f !== 'train' && st.done) order.push('train'); words(); arrange(true); Y[f].set(H); SX.tint(1); buildW('wind'); arrange(); setTimeout(wind, calm ? 0 : 260);
  host.style.visibility = ''; SX.ready = true; SX.beat(); stir(1); if (SX.want) { const w = SX.want; SX.want = null; SX.route(...w); } else if (active) SX.route('workout', {});
}
let rw = 0; addEventListener('resize', () => { if (!SX.ready || host.hidden) return; if (phone.clientWidth === rw && (phone.classList.contains('asking') || SX.typing())) return; rw = phone.clientWidth; measure(); arrange(true); if (!st.done && open !== 'train') sizeStage(); buildW(); if (editing) panel(); stir(1); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && SX.ready && !host.hidden) stir(1); });
Object.assign(SX, { water: () => {}, lean: 0, bdK, drawWater: l => W4.forEach(r => { if (l.includes(r.o.s)) r.draw(); }), WD, SHAPES, shapesOf, el, arrange, fresh4: () => fresh4(), isOpen: () => open, wc0: onC, lumOf: h => lum(hx(h)), repaint: () => { discs.splice(0).forEach(o => o.e.remove()); pool.forEach(e => { e.k = ''; }); wcol(); SX.tint(1); buildW(); if (!st.done) { paintStack(); kgText(); } drawWeight(); }, HUES, wcol, root, $, $$, phone, buzz, clamp, X, calm, Spring, sheet, toast, mix, colorOf, KN, low, mid, show, shut, ask, useDay, words, place, sync, drawEx, loadSet, planSheet, editSheet, saveEx, swapTo, start, editOn, restText, restNow, mmss, arrange, prot, nSets, kgAt, FD, fs, finger, plan, savePlan, planned, wkDone, today0, DN, hmm, num, react, front, wkOf, lastWk, liftLine, boards, guard, paintBoards: () => { readBoard(); buildW(); }, plateOf, liftOf, L, classify, bdE: v => { bdE = v; } });
for (const [k, f, w] of [['st', () => st], ['H', () => H], ['W', () => W], ['open', () => open], ['dayK', () => dayK], ['LIFTS', () => LIFTS], ['C', () => C], ['ex', () => ex0, v => { st.ex = v; }], ['pick', () => pick, v => { pick = v; dr = null; }]]) Object.defineProperty(SX, k, { get: f, set: w || (() => {}) });
{ const l = root.querySelector('link'), ok = () => { rw = phone.clientWidth; SX.parts.length && boot(); if (document.fonts) document.fonts.ready.then(() => { if (!st.done) sizeStage(); place(); }); }; l.onload = ok; l.onerror = ok; }
});
