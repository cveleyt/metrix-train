/* MetriX Train: the Stack look. Classic script, shares one global scope with the other app files. Load order matters.
   Home is four solid slabs (workout, food, body, weeks) in a fixed layer, #sk. The slab that matters now is in front, a tap makes it
   grow into its page, and the page itself is the normal view inside #app on the same color. Pages that did not exist are skbody and
   skweek; the workout screen gets a weight stack and a rep slider that write to the same sets as the list screen.
   One text box takes food, weight, sleep, steps and supplements. Nothing here stores anything new. Class prefix sk-.
   Everything moves with springs in one loop that stops when nothing moves. The other looks never run any of it.
   Approved direction: "MetriX, one stack". */
'use strict';
const skOn = () => lookOf() === 'stack';
const SK_IDS = ['train', 'food', 'body', 'week'], SK_NAME = { train: 'Workout', food: 'Food', body: 'Body', week: 'Weeks' };
const SK = { at: null, order: SK_IDS, Y: {}, H: 0, top: 88, strip: 68, foot: 92, first: null, via: false, fresh: [], ask: false, g: null, st: null, sets: '', pend: null, hour: -1 };
const SK_DOWN = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>';
const skCalm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, skClamp = (v, a, b) => Math.min(b, Math.max(a, v)), skNum = v => String(r1(v)), skHave = v => v != null && v > 0;
const skWait = f => { clearTimeout(SK.first && SK.first.t); if (f) SK.first = { id: f, t: setTimeout(() => { SK.first = null; if (SK.at === 'home' && !SK.ask) { skWords(); skArrange(); } }, 3600) }; else SK.first = null; };

/* ---------- springs: a thing you grab keeps its speed when you let go ---------- */
const skMove = new Set(); let skRaf = 0, skT = 0;
class SkSpring {
  constructor(k, c, eps, paint) { Object.assign(this, { v: 0, to: 0, s: 0, k, c, eps, paint, end: null }); }
  go(to, s) { this.to = to; if (s != null) this.s = s; if (skCalm()) { this.set(to); return; } skMove.add(this); if (!skRaf) { skT = performance.now(); skRaf = requestAnimationFrame(skStep); } }
  set(v) { skMove.delete(this); this.v = this.to = v; this.s = 0; this.paint(); this.fin(); }
  fin() { const f = this.end; this.end = null; if (f) f(); }
}
function skStep(t) {
  const dt = Math.min(0.032, Math.max(0.001, (t - skT) / 1000)); skT = t;
  for (const p of [...skMove]) {
    for (let i = 0; i < 4; i++) { p.s += (p.k * (p.to - p.v) - p.c * p.s) * dt / 4; p.v += p.s * dt / 4; }
    if (Math.abs(p.s) < p.eps * 4 && Math.abs(p.to - p.v) < p.eps) { p.v = p.to; p.s = 0; skMove.delete(p); p.paint(); p.fin(); } else p.paint();
  }
  skRaf = skMove.size ? requestAnimationFrame(skStep) : 0;
}

/* ---------- the weight stack: plates you push a pin into. Used live in a workout and as a picture on the home screen ---------- */
class SkStack {
  constructor(el, on) {
    this.el = el; this.on = on; this.n = 10; this.pitch = 32; this.head = 40; this.m = null; this.drag = null;
    el.innerHTML = '<div class="sk-rod"></div>' + '<div class="sk-pl"></div>'.repeat(22) + '<div class="sk-pin"></div>';
    this.pool = [...el.querySelectorAll('.sk-pl')]; this.rod = el.firstChild; this.pinE = el.lastChild; this.kg = null;
    const p = () => this.paint(); this.pin = new SkSpring(420, 32, 0.004, p); this.sc = new SkSpring(200, 28, 0.004, p); this.up = new SkSpring(260, 15, 0.15, p);
    if (on) this.touch();
  }
  /* m: {v weight shown, step, marks {weight: word}}. The plates line up with the current weight, so a typed 41.3 is a plate too */
  model(m, jump) {
    const off = rnd(m.v % m.step); this.off = off > m.step - 0.01 ? 0 : off; this.m = m; this.pool.forEach(e => { e.k = ''; });
    const i = this.idx(m.v); if (jump) { this.pin.set(i); this.sc.set(this.rest(i)); } else { if (this.pin.to !== i) this.pin.go(i); this.follow(i); this.paint(); }
  }
  at(i) { return rnd(this.off + i * this.m.step); }
  idx(v) { return Math.max(0, Math.round((v - this.off) / this.m.step)); }
  rest(i) { return Math.max(0, i - (this.on ? Math.floor(this.n * 0.62) : 2)); }
  follow(i) { let t = this.sc.to; if (i < t + 2) t = i - 2; if (i > t + this.n - 3) t = i - this.n + 3; t = Math.max(0, t); if (t !== this.sc.to) this.sc.go(t); }
  size(h) { this.h = h; this.el.style.height = h + 'px'; this.n = skClamp(Math.floor((h - this.head) / 32), 4, 14); this.pitch = (h - this.head) / this.n; this.pool.forEach(e => { e.style.height = this.pitch - 4 + 'px'; }); }
  paint() {
    if (!this.m) return; const sc = this.sc.v, f = Math.floor(sc), sel = Math.max(0, Math.round(this.pin.v)), up = this.up.v, T = (e, y) => { e.style.transform = `translate3d(0,${y.toFixed(2)}px,0)`; };
    this.pool.forEach((e, k) => {
      const i = f + k, on = i <= sel, y = this.head + (i - sc) * this.pitch + (on ? up : 0); if (i < 0 || y > this.h) { if (e.o !== 0) e.style.opacity = e.o = 0; return; } if (e.o !== 1) e.style.opacity = e.o = 1;
      T(e, y); if (e.s !== on) { e.s = on; e.classList.toggle('on', on); } if (e.k !== i) { e.k = i; const v = this.at(i); e.innerHTML = `${skNum(v)}<i>${this.m.marks[v] || ''}</i>`; }
    });
    const y = this.head + (this.pin.v - sc) * this.pitch + up + this.pitch / 2; T(this.pinE, y - 8); T(this.rod, this.head + Math.max(0, -sc) * this.pitch + up + 4);
    if (this.kg) T(this.kg, skClamp(y - 40, 0, this.h - 84));
    if (this.drag && sel !== this.drag.sel) { this.drag.sel = sel; buzz(6); this.on(this.at(sel)); }
  }
  lift(first) { if (skCalm()) return; this.up.k = 300; this.up.c = 30; this.up.end = () => { this.up.k = 420; this.up.c = 17; this.up.go(0); setTimeout(() => buzz(22), 130); }; this.up.v = first ? -20 : this.up.v; this.up.go(-40); }
  /* a finger anywhere on the plates moves the pin by as much as the finger moves; a tap picks that plate */
  touch() {
    const E = this.el, end = e => {
      const d = this.drag; if (!d || e.pointerId !== d.id) return; this.drag = null; if (e.type === 'pointercancel' && d.m < 5) return;
      if (d.m < 5) { if (e.target.closest('input')) return; const i = Math.max(0, Math.floor(this.sc.v + (e.clientY - E.getBoundingClientRect().top - this.head) / this.pitch)); this.pin.go(i); this.follow(i); buzz(6); this.on(this.at(i), 1); } else { const i = Math.max(0, Math.round(this.pin.v)); this.pin.go(i); this.on(this.at(i), 1); }
    };
    E.addEventListener('pointerdown', e => { if (E.dataset.off || this.drag) return; this.drag = { id: e.pointerId, y: e.clientY, i: this.pin.v, m: 0, sel: Math.round(this.pin.v) }; });
    E.addEventListener('pointermove', e => {
      const d = this.drag; if (!d || e.pointerId !== d.id) return; const dy = e.clientY - d.y; d.m = Math.max(d.m, Math.abs(dy)); if (d.m < 5) return;
      if (!d.c) { d.c = 1; try { E.setPointerCapture(e.pointerId); } catch (x) {} if (document.activeElement && document.activeElement.id === 'wl-w') document.activeElement.blur(); }
      const i = d.i + dy / this.pitch; skMove.delete(this.pin); this.pin.v = this.pin.to = i < 0 ? i * 0.3 : i; this.pin.s = 0; this.follow(Math.max(0, Math.round(i))); this.paint();
    });
    E.addEventListener('pointerup', end); E.addEventListener('pointercancel', end);
  }
}

/* ---------- what each slab says, from logged data only ---------- */
const skDay = k => { const n = hzDays(k); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n < 7 ? 'on ' + kDate(k).toLocaleDateString(undefined, { weekday: 'long' }) : 'on ' + kDate(k).toLocaleDateString(undefined, { day: 'numeric', month: 'long' }); };
const skLastW = () => Object.keys(daily).filter(k => daily[k].weight > 0 && k <= todayKey()).sort().pop();
/* the weeks of the program: how many of its workouts are in, by week */
function skWeeks() { const w = nextWorkout().week, W = Math.max(P.weeks || 8, w), by = n => DAYS.filter(d => sessions.some(s => s.week === n && s.dayKey === d.key)).length; const all = [...Array(W)].map((_, i) => i + 1).slice(W > 8 ? Math.min(W - 8, Math.max(0, w - 6)) : 0).slice(0, 8); return { w, n: by(w), of: DAYS.length, l: all.map(x => [x, by(x)]) }; }
function skFront() {
  if (SK.first) return SK.first.id; if (active) return 'train';
  if (!doneToday() && !restInfo()) return 'train';
  const g = settings.goals, lw = skLastW(); if (g.protein > 0 && !metV(foodTot(todayKey()).p, g.protein)) return 'food';
  return !lw || hzDays(lw) >= 7 ? 'body' : 'week';
}
/* the exercise the home stack shows: the open one, or the first of the next workout with a weight */
function skNextEx() {
  if (active) { const i = active.exercises[open] && wlOp(active.exercises[open]) ? open : wlNext(active, -1), x = active.exercises[i]; if (!x) return null; const t = x.sets.find(q => !q.done); return { ex: exOf(x), name: x.name, w: t.w, r: t.r }; }
  const d = dayOf(nextWorkout().dayKey) || DAYS[0]; for (const ex of d ? d.exercises : []) { const pv = prevFor(ex), t = wlTop(pv), sg = pv && suggest(ex, pv); if (t && t.w && !ex.noWeight) return { ex, name: ex.name, w: sg.apply || t.w, r: t.r, last: t, up: sg.apply }; } return null;
}
/* exercise names inside a sentence: small letters, but names of people and places keep theirs */
const skLow = s => s.replace(/\b(?!Romanian|Smith|Bulgarian|Pallof|Arnold|Nordic|Pendlay|Zercher|Swiss)[A-Z][a-z]+/g, w => w.toLowerCase());
function skSay(id) {
  const k = todayKey(), d = daily[k] || {}, g = settings.goals, big = (t, s) => `<div class="sk-big">${t}</div>${s ? `<div class="sk-sub">${s}</div>` : ''}`;
  if (id === 'train') {
    const n = nextWorkout(), day = dayOf(n.dayKey) || DAYS[0], dn = doneToday(), ri = restInfo(), x = skNextEx();
    if (active) { const c = doneCount(active); return { a: esc(active.name), b: `${c} of ${totalCount(active)} sets`, h: big(x ? `Back to ${esc(skLow(x.name))}.` : 'All sets are in.', c ? `${c} ${c === 1 ? 'set' : 'sets'} in. Everything is where you left it.` : 'Nothing logged yet.') + '<button class="sk-go" data-act="resume">Carry on</button>' }; }
    if (dn) return { a: esc(dn.name) + ', done', b: doneCount(dn) + ' sets', h: big(esc(dn.name) + ' is done.', `${doneCount(dn)} sets, ${Math.round(dw(volume(dn))).toLocaleString()} ${UW()} moved. ${esc(day.name)} is next.`) };
    const sub = x ? (x.up ? `Every set of ${esc(skLow(x.name))} was at the top last time. Try ${skNum(dw(x.up))} ${UW()}.` : `Last time you did ${wlSet(x.ex, x.last)} on ${esc(skLow(x.name))}. One more rep is the job.`) : `${day.exercises.length} exercises. The first time only finds your weights.`;
    return { a: esc(day.name), b: ri ? 'Rest day' : 'Next', h: big(`${esc(day.name)}${ri ? ' is next.' : hzHour() >= 17 ? ' tonight.' : ' today.'}`, sub) + `<button class="sk-go" data-act="start">Start</button>` };
  }
  if (id === 'food') {
    const p = Math.round(foodTot(k).p), l = Math.round(g.protein - p); if (!(g.protein > 0)) return { a: 'Protein', b: p + ' g', h: big(p + ' g of protein today.', 'Set a protein goal in Me to see how much is left.') };
    if (metV(p, g.protein) || l <= 0) return { a: 'Protein', b: p + ' g, met', h: big('Protein is met.', `${p} g today. Nothing else to do here.`) };
    return { a: 'Protein', b: l + ' g to go', h: big(`${l} g of protein to go.`, (doneToday() ? 'You trained today, so this is the one that counts now. ' : '') + (l > 60 ? 'Two proper meals would do it.' : l > 25 ? 'One plate of chicken gets you there or close.' : 'A yogurt or a shake closes it.')) };
  }
  if (id === 'body') {
    const lw = skLastW(); if (!lw) return { a: 'Weight', b: 'Not logged', h: big('What do you weigh?', 'Say the number below and a line starts here.') };
    const v = r1(dw(daily[lw].weight)), ds = hzDays(lw), gw = g.weight > 0 ? r1(Math.abs(dw(g.weight) - v)) : 0, to = g.weight > 0 ? (gw ? `${gw} ${UW()} from your goal of ${r1(dw(g.weight))}.` : 'Right on your goal.') : '';
    return { a: 'Weight', b: v + ' ' + UW(), h: ds >= 7 ? big('When did you last weigh in?', `${skDay(lw).replace(/^on /, '')}, at ${v}. Say a number below and the line picks up again.`) : big(`${v} ${UW()} ${skDay(lw)}.`, to) };
  }
  const w = skWeeks(), nd = dayOf(nextWorkout().dayKey) || DAYS[0]; return { a: 'Week ' + w.w, b: `${w.n} of ${w.of}`, h: big(w.n ? `${w.n} of ${w.of} this week.` : `Week ${w.w} starts here.`, `${esc(nd.name)} is next.`) };
}

/* ---------- pictures that live both on a slab and on its page ---------- */
function skPlates(k, h) {
  const g = settings.goals.protein || 0, l = dayFood(k).slice().sort((a, b) => a.t - b.t).map(e => ({ id: e.id, n: e.name || 'Food', p: e.p || 0 })), rp = roughP(k); if (rp) l.push({ n: 'Quick answers', p: rp });
  const tot = l.reduce((a, m) => a + m.p, 0), mx = Math.max(g, tot) || 1, hs = l.map(m => Math.max(30, m.p / mx * h - 4)), sum = hs.reduce((a, v) => a + v + 4, 0), f = sum > h ? h / sum : 1;
  return `<div class="sk-plates" style="height:${h}px">${g > 0 && sum < h - 28 ? `<div class="sk-goal">${Math.round(g)} g</div>` : ''}<div class="sk-col">${l.map((m, i) => { const t = m.id ? 'button' : 'div'; return `<${t} class="sk-meal${SK.fresh.includes(m.id) ? ' new' : ''}" ${m.id ? `data-act="food-edit" data-id="${esc(m.id)}" aria-label="Edit ${esc(m.n)}, ${r1(m.p)} g protein"` : ''} style="height:${(hs[i] * f).toFixed(1)}px"><span>${esc(m.n)}</span><span>${Math.round(m.p)} g</span></${t}>`; }).join('')}</div></div>`;
}
function skCols() { const w = skWeeks(); return `<div class="sk-cols" role="img" aria-label="Workouts done, by week: ${w.l.map(([n, d]) => `week ${n}, ${d} of ${w.of}`).join('. ')}">${w.l.map(([n, d]) => `<div class="${n === w.w ? 'cur' : ''}"><span>${n}</span>${[...Array(w.of)].map((_, j) => `<i class="${j < d ? 'on' : ''}"></i>`).join('')}</div>`).join('')}</div>`; }
/* weigh-ins of the last 120 days (or the last ten). A gap of more than two weeks is dotted, not guessed */
function skLine(w, h, sel) {
  const all = Object.keys(daily).filter(k => daily[k].weight > 0 && k <= todayKey()).sort(), cut = kAdd(todayKey(), -120), rec = all.filter(k => k >= cut), ks = rec.length > 1 ? rec : all.slice(-10); if (!ks.length) return { h: '', p: [] };
  const D = k => -hzDays(k), a = D(ks[0]), b = D(ks[ks.length - 1]), vs = ks.map(k => dw(daily[k].weight)), lo0 = Math.min(...vs), hi0 = Math.max(...vs), mid = (lo0 + hi0) / 2, half = Math.max(UW() === 'lb' ? 2.2 : 1, (hi0 - lo0) * 0.7);
  const P2 = ks.map((k, i) => ({ k, v: r1(vs[i]), x: b > a ? 12 + (D(k) - a) / (b - a) * (w - 24) : w / 2, y: h - 10 - (vs[i] - mid + half) / (2 * half) * (h - 24) })), c = P2[sel == null ? P2.length - 1 : sel];
  let s = ''; for (let i = 1; i < P2.length; i++) { const g = hzDays(P2[i - 1].k) - hzDays(P2[i].k) > 14; s += `<path d="M${P2[i - 1].x.toFixed(1)},${P2[i - 1].y.toFixed(1)}L${P2[i].x.toFixed(1)},${P2[i].y.toFixed(1)}"${g ? ' stroke-dasharray="1 10"' : ''}/>`; }
  return { p: P2, h: `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Weight, ${P2.length} weigh-ins"><g fill="none" stroke="#cbdeff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${s}</g><path d="M${c.x},0V${h}" stroke="#fff" stroke-width="2" opacity=".4"/><circle cx="${c.x}" cy="${c.y}" r="11" fill="#fff"/></svg>` };
}

/* ---------- the layer: four slabs and the box ---------- */
function skBuild() {
  const L = document.createElement('div'); L.id = 'sk';
  L.innerHTML = `<div class="sk-top"></div>${SK_IDS.map(i => `<section class="sk-slab ${i}" data-s="${i}" aria-label="${SK_NAME[i]}"><button class="sk-cover" data-sk="${i}"></button><div class="sk-strip"></div><div class="sk-hero"></div><div class="sk-pic"></div></section>`).join('')}`;
  $('#app').before(L);
  const B = document.createElement('div'); B.id = 'skb'; B.innerHTML = `<div class="sk-veil"></div><div class="sk-ideas"></div><form class="sk-box" autocomplete="off"><input id="sk-say" enterkeyhint="done" aria-label="Food, weight, sleep or steps, in your own words"><button aria-label="Save"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></form>`; $('#app').after(B);
  SK.el = {}; L.querySelectorAll('.sk-slab').forEach(e => { const i = e.dataset.s; SK.el[i] = e; SK.Y[i] = new SkSpring(260, 27, 0.15, () => { e.style.transform = `translate3d(0,${SK.Y[i].v.toFixed(2)}px,0)`; }); });
  const box = B.querySelector('.sk-box'); SK.box = new SkSpring(260, 27, 0.15, () => { box.style.transform = `translate3d(0,${SK.box.v.toFixed(2)}px,0)`; });
  SK.home = new SkStack(SK.el.train.querySelector('.sk-pic'), null); SK.at = null;
  box.addEventListener('submit', e => { e.preventDefault(); const i = $('#sk-say'), q = i.value.trim(); if (!q) { i.focus(); return; } i.value = ''; i.blur(); skAsk(false); skTell(q); });
  $('#sk-say').addEventListener('focus', () => skAsk(true)); B.querySelector('.sk-veil').addEventListener('click', () => { $('#sk-say').blur(); skAsk(false); });
  skDrag(L); skSize();
}
function skSize() { SK.H = innerHeight; SK.sb = parseFloat(getComputedStyle($('#skb')).paddingBottom) || 0; SK.foot = 92 + SK.sb; }
const skRestY = () => SK.H - 60 - 16 - SK.sb;
function skBox(jump) { const y = SK.ask ? 24 + (parseFloat(getComputedStyle($('#skb')).paddingTop) || 0) : ['home', 'food', 'body'].includes(SK.at) ? skRestY() : SK.H + 40; if (jump) SK.box.set(y); else if (SK.box.to !== y) SK.box.go(y); const i = $('#sk-say'); if (i) i.placeholder = SK.at === 'food' ? 'What did you eat?' : SK.at === 'body' ? 'Weight, sleep or steps' : 'Tell me anything'; }
function skWords() {
  const top = $('#sk .sk-top'), login = window.MXSYNC && window.MXSYNC.status && window.MXSYNC.status().state === 'login';
  top.innerHTML = `<div class="sk-h"><h1>${esc(new Date().toLocaleDateString(undefined, { weekday: 'long' }))}</h1><button class="wx-p" data-act="sk-board">Widgets</button>${avBtn()}</div>${login ? '<div class="dlrow"><span>Sync is paused. Your data here is safe</span><button class="mini lnk" data-act="relogin">Sign in</button></div>' : ''}${backupBanner()}${deloadLine()}`;
  SK_IDS.forEach(i => { const s = skSay(i), e = SK.el[i]; e.querySelector('.sk-strip').innerHTML = `<span>${s.a}</span><b>${s.b}</b>`; e.querySelector('.sk-hero').innerHTML = s.h; e.querySelector('.sk-cover').setAttribute('aria-label', SK_NAME[i] + ': ' + s.a.replace(/&[a-z]+;/g, '') + ', ' + s.b); });
  SK.hour = new Date().getHours();
}
function skArrange(jump) {
  const f = skFront(); SK.order = [f, ...SK_IDS.filter(i => i !== f)]; SK.top = $('#sk .sk-top').offsetHeight + 14; const at = SK.at === 'home' ? null : SK.at, pos = SK.order.indexOf(at);
  SK.order.forEach((id, i) => {
    const e = SK.el[id]; e.style.zIndex = i + 1; e.className = `sk-slab ${id} ${at === id ? 'is-open' : i ? 'is-strip' : 'is-hero'}`;
    const y = at === id ? 0 : at && i > pos ? SK.H + 40 : i ? SK.H - SK.foot - SK.strip * (4 - i) : SK.top; if (jump) SK.Y[id].set(y); else SK.Y[id].go(y);
  });
  if (!at) skPics();
}
function skPics() {
  const room = SK.H - SK.foot - SK.strip * 3 - SK.top; SK_IDS.forEach(id => {
    const e = SK.el[id], c = e.querySelector('.sk-pic'), h = e.querySelector('.sk-hero'), last = h.lastElementChild, y = last ? last.offsetTop + last.offsetHeight + 14 : 0, H = room - y - (id === 'train' ? 0 : 16), show = id === SK.order[0] && H >= 56; c.style.top = y + 'px'; c.style.visibility = show ? '' : 'hidden'; if (!show) return;
    if (id === 'train') { const x = skNextEx(); if (!x || x.ex.noWeight || !x.w) { c.style.visibility = 'hidden'; return; } SK.home.head = 14; SK.home.size(H + SK.strip); SK.home.model(skModel(x.ex, x.name, dw(x.w), null, x.last), true); SK.home.pool.forEach(p => { p.style.height = '28px'; }); }
    else if (id === 'food') c.innerHTML = skPlates(todayKey(), H); else if (id === 'week') { c.innerHTML = skCols(); c.firstChild.style.height = H + 'px'; } else c.innerHTML = skLine(c.clientWidth, H).h;
  });
}
/* plate labels: what was done last time, the best, and the weight to try */
function skModel(ex, name, v, cid, lt) { const pv = lt ? null : prevFor(ex, cid), l = lt || wlTop(pv), b = bestSet(name, cid), sg = pv && suggest(ex, pv), m = {}; if (b) m[r1(dw(b.w))] = 'best'; if (l) m[r1(dw(l.w))] = 'last time'; if (sg && sg.apply) m[r1(dw(sg.apply))] = 'try'; return { v, step: incD(ex) || 2.5, marks: m }; }

/* ---------- fingers on the slabs, and on the bar of an open page ---------- */
function skDrag(L) {
  const down = (id, e, page) => { SK.g = { id, page, pid: e.pointerId, y: e.clientY, base: SK.Y[id] ? SK.Y[id].v : 0, ly: e.clientY, lt: e.timeStamp, vy: 0, m: 0 }; };
  L.addEventListener('pointerdown', e => { const s = e.target.closest('.sk-slab'); SK.moved = false; if (s && SK.at === 'home' && !SK.g) down(s.dataset.s, e); });
  if (!skDrag.once) {
    skDrag.once = 1;
    document.addEventListener('pointerdown', e => { if (skOn() && !SK.g && SK.at !== 'home' && e.target.closest('[data-grab]') && !e.target.closest('[data-act=finish]') && scrollY < 4) down(SK.at, e, 1); });
    addEventListener('pointermove', e => {
      const g = SK.g; if (!g || e.pointerId !== g.pid) return; const dy = e.clientY - g.y, dt = e.timeStamp - g.lt; g.m = Math.max(g.m, Math.abs(dy)); if (g.m < 7) return; SK.moved = true;
      if (dt > 0) { g.vy = 0.7 * (e.clientY - g.ly) / dt * 1000 + 0.3 * g.vy; g.ly = e.clientY; g.lt = e.timeStamp; }
      if (g.page) { const y = Math.max(0, dy); skShow(true); if (SK.Y[g.id]) SK.Y[g.id].set(y); const a = $('#app'); a.style.transform = `translate3d(0,${y}px,0)`; a.classList.add('sk-pull'); } else SK.Y[g.id].set(Math.max(0, g.base + (dy < 0 ? dy : dy * 0.25)));
    });
    const up = e => {
      const g = SK.g; if (!g || e.pointerId !== g.pid) return; SK.g = null; if (g.m < 7) return; const dy = e.clientY - g.y, ok = e.type === 'pointerup';
      if (g.page) { const a = $('#app'); a.style.transform = ''; a.classList.remove('sk-pull'); if (ok && (dy > 110 || g.vy > 600)) { buzz(8); skClose(); } else if (SK.Y[g.id]) { SK.Y[g.id].end = () => skShow(false); SK.Y[g.id].go(0, g.vy); } else skShow(false); setTimeout(() => { SK.moved = false; }, 60); return; }
      if (ok && (dy < -50 || g.vy < -500)) { skOpen(g.id); SK.Y[g.id].s = skClamp(g.vy, -3000, 0); } else SK.Y[g.id].go(g.base, skClamp(g.vy, -2500, 2500));
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    document.addEventListener('click', e => { if (skOn() && SK.moved && e.target.closest('[data-grab],#sk')) { e.stopPropagation(); e.preventDefault(); SK.moved = false; } }, true);
    let w = innerWidth; addEventListener('resize', () => { if (!skOn() || !$('#sk') || SK.ask && innerWidth === w) return; const t = document.activeElement; if (innerWidth === w && t && /INPUT|TEXTAREA/.test(t.tagName)) return; w = innerWidth; skSize(); skBox(true); skArrange(true); if (SK.st) skStage(true); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && SK.ask) { $('#sk-say').blur(); skAsk(false); } });
  }
  L.addEventListener('click', e => { const s = e.target.closest('.sk-slab'); if (s && SK.at === 'home' && !e.target.closest('[data-act]')) skOpen(s.dataset.s); });
}
function skOpen(id) { buzz(8); if (id === 'train' && active) act('resume', { dataset: {} }); else go({ train: 'train', food: 'fuel', body: 'skbody', week: 'skweek' }[id]); }
/* back to the slabs: the same as the phone's back button when the page was opened from there */
function skClose() { if (SK.via && history.length > 1) history.back(); else go('home'); }
const skShow = on => { const L = $('#sk'); if (L) L.classList.toggle('off', !on); };

/* ---------- called after every render ---------- */
const skBoard = () => view.name === 'home' && (wEd || !!(view.params && view.params.board));
function skPlace() {
  const n = view.name; if (n === 'home') return skBoard() ? 'night' : 'home'; if (n === 'fuel') return 'food'; if (n === 'skbody' || n === 'trends' && hist.mode === 'body') return 'body';
  if (['skweek', 'trends', 'day', 'exsheet', 'session'].includes(n)) return 'week'; return ['workout', 'train', 'summary', 'info', 'prog', 'progday'].includes(n) ? 'train' : 'night';
}
function skPaint() {
  const R = document.documentElement; if (!skOn() || !isAuthed()) { if ($('#sk')) { $('#sk').remove(); $('#skb').remove(); SK.st = null; } delete R.dataset.sk; return; }
  if (!$('#sk')) skBuild();
  const was = SK.at, at = skPlace(), first = was == null, key = view.name + JSON.stringify(view.params || {}); if (SK.key !== key) { SK.via = was === 'home' && at !== 'home'; SK.key = key; }
  SK.at = at; R.dataset.sk = at; const tc = $('#tc'); if (tc) tc.content = { train: '#2150e6', food: '#cbdeff', body: '#4d3196', week: '#182544' }[at] || '#070a16'; NX.bars(at === 'food');
  if (at === 'home') { if (was !== 'home') { skSize(); SK_IDS.forEach(i => { SK.Y[i].end = null; }); if (was === 'night') SK_IDS.forEach(i => SK.Y[i].set(SK.H + 40)); if (first) SK_IDS.forEach(i => { SK.Y[i].v = SK.H + 40; }); } skShow(true); skWords(); skArrange(); }
  else if (was === 'home' && SK.Y[at]) { skShow(true); skArrange(); SK.Y[at].end = () => { if (SK.at === at && !SK.g) skShow(false); }; if (!skMove.has(SK.Y[at])) SK.Y[at].fin(); if (!skCalm()) $('#app').animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], 380); }
  else if (was !== at) { skShow(false); SK_IDS.forEach(i => { SK.Y[i].end = null; SK.Y[i].set(i === at ? 0 : SK.H + 40); }); }
  if (view.name !== 'workout') skBestOff();
  if (at !== 'home' && !['workout', 'summary'].includes(view.name)) $('#app').insertAdjacentHTML('afterbegin', `<div class="sk-bar" data-grab><button data-act="sk-close" aria-label="Back to the stack">${SK_DOWN}</button><i aria-hidden="true"></i></div>`);
  skBox(first); if (view.name === 'workout' && active && !view.params.edit) skStage(); else SK.st = null; if (view.name === 'skbody') skScrub(); SK.fresh = [];
}
function skTick() {
  if (SK.at === 'home' && SK.hour !== new Date().getHours() && !SK.ask && !SK.g) { skWords(); skArrange(); }
  const f = $('.sk-dock .r1go i'); if (!f) return; const run = timer && timer.state !== 'idle', v = run ? Math.min(1, tel(timer) / (timer.min || 1)) : 1, s = `scaleX(${v.toFixed(3)})`; if (f.style.transform !== s) f.style.transform = s;
}

/* ---------- pages ---------- */
const skWas = { home: views.home, fuel: views.fuel };
views.home = p => skOn() && !skBoard() ? '' : skWas.home(p);
views.fuel = p => {
  if (!skOn()) return skWas.fuel(p);
  const k = fuelK(), past = k !== todayKey(), t = foodTot(k), g = settings.goals, l = Math.round(g.protein - t.p), prevK = kAdd(k, -1), date = kDate(k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }), list = dayFood(k), kc = Math.round(t.kcal);
  return `<div class="sk-big">${!(g.protein > 0) ? Math.round(t.p) + ' g of protein.' : l > 0 && !metV(t.p, g.protein) ? l + ' g to go.' : Math.round(t.p) + ' g, met.'}</div>
  <div class="sk-sub">${kc ? `About ${kc.toLocaleString()} kcal${g.calories > 0 ? ' of ' + Math.round(g.calories).toLocaleString() : ''}${past ? '' : ' so far'}. ` : ''}${list.length ? 'Tap a plate to change it.' : past ? 'Nothing logged on this day.' : 'Say what you ate in the box below.'}</div>
  <div class="dstep"><button class="mini" data-act="fuel-day" data-k="${prevK}" ${prevK < kAdd(todayKey(), -7) ? 'disabled' : ''} aria-label="Previous day">&lsaquo;</button><b>${past ? '' : 'Today, '}${esc(date)}</b><button class="mini" data-act="fuel-day" data-k="${kAdd(k, 1)}" ${past ? '' : 'disabled'} aria-label="Next day">&rsaquo;</button></div>
  ${past ? '<button class="btn ghost" style="margin:4px 0 0" data-act="fuel-today">Back to today</button>' : ''}${skPlates(k, skClamp(innerHeight - 440, 170, 340))}
  <div class="sk-row2"><button class="btn ghost" data-act="sk-saved">Saved foods</button><button class="btn ghost" data-act="sk-scan">Scan a barcode</button></div>
  ${past ? '' : fuelStatus(t, g, k)}<h3 class="sk-t">Search, estimate or type numbers</h3>${foodBox(past, date)}${mealList(list, past, date)}${fuelWeek()}`;
};
const skRow = (t, v, at) => `<button class="sk-r" ${at}><span>${t}</span><span>${v}<em aria-hidden="true">&rsaquo;</em></span></button>`;
views.skbody = () => {
  if (!skOn()) { hist.mode = 'body'; return views.trends(); }
  const d = daily[todayKey()] || {}, g = settings.goals, lw = skLastW();
  return `<div class="sk-big" id="sk-wn">${lw ? r1(dw(daily[lw].weight)) + ' ' + UW() : 'No weight yet.'}</div><div class="sk-sub" id="sk-wd">${lw ? skDay(lw).replace(/^on /, '').replace(/^./, c => c.toUpperCase()) + '. Slide along the line.' : 'Say the number in the box below.'}</div>
  <div class="sk-line" id="sk-line"></div>
  <div class="sk-rows">${skRow('Weight today', d.weight ? r1(dw(d.weight)) + ' ' + UW() : 'Add', 'data-act="log-tile" data-f="weight"')}${skRow('Sleep last night', d.sleep == null ? 'Add' : sleepTxt(d.sleep) + (metV(d.sleep, g.sleep) ? ', met' : ''), 'data-act="log-tile" data-f="sleep"')}${skRow('Steps today', d.steps == null ? 'Add' : d.steps.toLocaleString() + (metV(d.steps, g.steps) ? ', met' : ''), 'data-act="log-tile" data-f="steps"')}${skRow('Goals', g.weight > 0 ? r1(dw(g.weight)) + ' ' + UW() : 'Set', 'data-go="goals"')}${skRow('Measurements and photos', '', 'data-act="sk-prog" data-m="body"')}</div>
  ${stackCard()}${checkinCard()}${sleepCard()}`;
};
views.skweek = () => {
  if (!skOn()) return views.trends();
  const w = skWeeks(), nd = dayOf(nextWorkout().dayKey) || DAYS[0], pk = w.l.slice(0, -1).filter(x => x[0] < w.w).reduce((a, x) => Math.max(a, x[1]), 0), seen = {}; sortedDesc().forEach(s => s.exercises.forEach(x => { if (!x.skipped && x.sets.some(t => t.done) && (seen[x.name] = (seen[x.name] || 0) + 1)) {} }));
  const ls = Object.keys(seen).filter(n => seen[n] > 1).sort((a, b) => seen[b] - seen[a]).slice(0, 6);
  return `<div class="sk-big">${w.n} of ${w.of} done.</div><div class="sk-sub">Week ${w.w}${P.weeks ? ' of ' + P.weeks : ''}. ${w.n > pk && pk ? 'Your fullest week so far. ' : ''}${esc(nd.name)} is next.</div><div class="sk-cb">${skCols()}</div>
  <div class="sk-rows">${skRow('This week in detail', '', 'data-act="sk-prog" data-m="review"')}${skRow('Strength and muscles', '', 'data-act="sk-prog" data-m="trends"')}${skRow('Calendar', '', 'data-act="sk-prog" data-m="cal"')}${skRow('All workouts', sessions.length, 'data-act="sk-prog" data-m="list"')}${skRow('Notes', '', 'data-act="sk-prog" data-m="notes"')}</div>
  ${ls.length ? `<h3 class="sk-t">Lifts you do most</h3>${ls.map(n => { const nw = wlNW(n), b = bestSet(n), v = wlHist(n, nw, 8), lo = Math.min(...v), hi = Math.max(...v); return `<button class="sk-lift" data-act="ex-open" data-n="${esc(n)}"><b>${esc(n)}</b><span>Best ${b ? nw ? b.r + ' reps' : wlSet({}, b) : '-'}</span><svg viewBox="0 0 84 38" aria-hidden="true"><polyline points="${v.map((q, i) => `${(3 + i * 78 / Math.max(1, v.length - 1)).toFixed(1)},${(hi > lo ? 34 - (q - lo) / (hi - lo) * 30 : 19).toFixed(1)}`).join(' ')}"/></svg></button>`; }).join('')}` : ''}`;
};
function skScrub() {
  const e = $('#sk-line'); if (!e) return; const h = skClamp(Math.round(innerHeight * 0.26), 130, 230); let q = skLine(e.clientWidth, h); if (!q.p.length) { e.remove(); return; } e.innerHTML = q.h; let at = q.p.length - 1;
  const mv = x => { if (x.type === 'pointermove' && !x.buttons) return; const px = x.clientX - e.getBoundingClientRect().left; let b = 0; q.p.forEach((p, i) => { if (Math.abs(p.x - px) < Math.abs(q.p[b].x - px)) b = i; }); if (b === at) return; at = b; e.innerHTML = skLine(e.clientWidth, h, b).h; const p = q.p[b]; $('#sk-wn').textContent = p.v + ' ' + UW(); $('#sk-wd').textContent = kDate(p.k).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }); buzz(5); };
  e.addEventListener('pointerdown', x => { try { e.setPointerCapture(x.pointerId); } catch (y) {} mv(x); }); e.addEventListener('pointermove', mv);
}

/* ---------- the workout: name, sets, plates, reps, one button ---------- */
function skWork(c) {
  const x = c.exercises[open] || c.exercises[0], i = c.exercises.indexOf(x), ex = exOf(x), j = x.skipped ? -1 : x.sets.findIndex(t => !t.done), pv = prevFor(ex, c.id), lt = wlTop(pv), sg = j < 0 || ex.noWeight ? null : suggest(ex, pv), t = x.sets[j < 0 ? x.sets.length - 1 : j], k = j < 0 ? x.sets.length - 1 : j, nt = notes[x.name], last = x.sets.reduce((m, q, n) => q.done ? n : m, -1), at = `data-i="${i}" data-j="${k}"${j < 0 ? ' disabled' : ''}`, n = wlNext(c, i);
  const mid = x.skipped ? '<p class="sk-sub">Skipped today, not counted as missed.</p><button class="btn ghost" data-act="skip-undo" data-i="' + i + '" style="margin-top:14px">Undo skip</button>'
    : `<div class="wl-p" role="group" aria-label="Sets">${x.sets.map((q, m) => q.done ? `<button class="d" data-act="wl-un" data-i="${i}" data-j="${m}" aria-label="Set ${m + 1} logged, ${wlSet(ex, q)}. Tap to undo">${wlSet(ex, q)}</button>` : `<span class="${m === j ? 'q' : 'z'}" aria-label="Set ${m + 1}, ${m === j ? 'now' : 'to do'}" role="img">${m === j ? 'Set ' + (m + 1) : m + 1}</span>`).join('')}</div>
    ${rpeOn() && last >= 0 ? rpeRow(i, last, x.sets[last]).replace('HOW HARD', 'HOW HARD WAS SET ' + (last + 1) + '?') : ''}${(x.warm || []).map((q, m) => warmRow(ex, q, i, m)).join('')}`;
  const num = ex.noWeight || x.skipped ? '' : `<div class="sk-kg"><input id="wl-w" class="${String(r1(dw(t.w || 0))).length > 4 ? 'lg' : ''}" data-act="w-in" ${at} type="number" inputmode="decimal" step="any" min="0" value="${t.w ? r1(dw(t.w)) : ''}" placeholder="0" aria-label="Weight"><label for="wl-w">${esc(ex.wlabel || UW() + (exOpt(x.name).ps ? ' each side' : ''))}</label></div>`;
  const b = j >= 0 ? `<button class="r1go dk" data-act="done" data-i="${i}" data-j="${j}"><i></i><span id="r1go-t-${i}">${logTxt(x, j)}</span></button>` : n >= 0 ? `<button class="r1go dk" data-act="wl-go" data-i="${n}"><i></i><span>Next: ${esc(c.exercises[n].name)}</span></button>` : '<button class="r1go dk" data-act="finish"><i></i><span>Finish workout</span></button>';
  return `<div class="sk-w"><div class="sk-bar" data-grab><button data-act="exit" aria-label="Back to the stack, the workout stays open">${SK_DOWN}</button><span><b>${i + 1} of ${c.exercises.length}</b>, <span id="elapsed"></span></span><button class="sk-fin" data-act="finish">Finish</button></div>
  <button class="sk-name" data-act="sk-list" aria-label="${esc(x.name)}. See all exercises"><span>${esc(x.name)}</span>${SK_DOWN}</button>
  <div class="sk-inf"><div class="wl-s">${ex.lo ? ex.lo + ' to ' + ex.hi + ' reps' + (ex.side ? ' per side' : '') + '. ' : ''}${lt ? 'Last time ' + wlSet(ex, lt) : 'First time'}${nt && (nt.machine || nt.note) ? `<br>Note: ${esc([nt.machine, nt.note].filter(Boolean).join('. '))}` : ''}</div>${sg && sg.apply && sg.apply !== t.w ? `<button class="wl-b" data-act="wchip" ${at} data-w="${sg.apply}">Try ${r1(dw(sg.apply))}</button>` : ''}${x.skipped ? '' : `<button class="wl-b" data-act="wl-chg" data-i="${i}" aria-label="Change ${esc(x.name)}">Change</button>`}</div>${mid}
  ${x.skipped ? '' : `<div class="sk-stage" ${j < 0 ? 'data-off="1"' : ''}>${num}</div>`}</div>
  <div class="dock sk-dock"><div>${j >= 0 ? `<div class="sk-reps" role="group" aria-label="${ex.side ? 'Reps per side' : 'Reps'}">${[...Array(Math.max(41, (t.r || 0) + 11))].map((_, r) => `<button data-act="sk-rep" data-i="${i}" data-j="${j}" data-v="${r}"${r === (t.r || 0) ? ' class="on" aria-pressed="true"' : ''}>${r}</button>`).join('')}</div><div class="sk-rl">${ex.side ? 'reps per side' : 'reps'}</div>` : ''}<div id="rs" role="timer" aria-live="off"></div>${b}</div></div>${popupHTML()}`;
}
/* after the page is drawn: size the plates to the room that is left, put the pin where it was and let it travel */
function skStage(jump) {
  const c = active, x = c.exercises[open] || c.exercises[0], i = c.exercises.indexOf(x), ex = exOf(x), box = $('.sk-stage'), rb = $('.sk-reps'), sig = c.id + x.name, n = doneCount(c), old = SK.st, j = x.sets.findIndex(t => !t.done), t = x.sets[j < 0 ? x.sets.length - 1 : j];
  if (rb && !rb.on) skReps(rb, t.r || 0);
  if (!box) { SK.st = null; SK.sets = c.id + ':' + n; return; }
  const dk = $('.sk-dock').offsetHeight, h = Math.max(150, innerHeight - (box.getBoundingClientRect().top + scrollY) - dk - 4); $('.sk-w').style.paddingBottom = Math.max(0, dk - 110) + 'px';
  if (ex.noWeight) { box.style.height = h + 'px'; box.innerHTML = `<div class="sk-only"><b>${t.r || 0}</b><span>${ex.side ? 'reps per side' : 'reps'}, no weight to set</span></div>`; SK.st = null; SK.sets = c.id + ':' + n; return; }
  let s = jump ? old : null; if (!s) {
    const kg = box.querySelector('.sk-kg'); s = new SkStack(box, (v, done) => { const q = active && active.exercises[i], a = q && q.sets.findIndex(z => !z.done), w = $('#wl-w'); if (!q || a < 0 || !w) return; setW(active, i, a, rnd(fw(v))); w.value = skNum(v); w.classList.toggle('lg', w.value.length > 4); updGo(i, a); if (done) persist(); });
    box.append(kg); s.kg = kg; s.sig = sig;
  }
  s.size(h); const m = skModel(ex, x.name, r1(dw(t.w || 0)), c.id);
  if (old && old !== s && old.sig === sig) { s.model({ ...m, v: old.at(Math.max(0, Math.round(old.pin.to))) }, true); s.sc.set(old.sc.v); s.pin.set(old.pin.v); s.up.v = s.up.to = 0; s.model(m); } else s.model(m, true);
  if (SK.sets === c.id + ':' + (n - 1)) s.lift(); else if (old && old.sig !== sig) { s.up.v = -46; s.up.go(0); } SK.sets = c.id + ':' + n; SK.st = s;
}
const SK_CELL = 64;
function skReps(e, r) {
  e.on = 1; e.scrollLeft = r * SK_CELL; let user = false, cur = r, h = 0; const set = v => { if (v === cur) return; cur = v; buzz(6); skRep(v); };
  ['pointerdown', 'wheel'].forEach(k => e.addEventListener(k, () => { user = true; }, { passive: true }));
  e.addEventListener('scroll', () => { if (!user) return; set(skClamp(Math.round(e.scrollLeft / SK_CELL), 0, e.children.length - 1)); clearTimeout(h); h = setTimeout(() => { if (active) persist(); }, 250); }, { passive: true });
  e.pick = v => { user = false; set(v); e.scrollTo({ left: v * SK_CELL, behavior: skCalm() ? 'instant' : 'smooth' }); persist(); };
}
function skRep(v) {
  const x = active && active.exercises[open], j = x ? x.sets.findIndex(t => !t.done) : -1; if (j < 0) return; x.sets[j].r = v; updGo(open, j);
  document.querySelectorAll('.sk-reps button').forEach((b, k) => { const on = k === v; if (on !== b.classList.contains('on')) { b.classList.toggle('on', on); if (on) b.setAttribute('aria-pressed', 'true'); else b.removeAttribute('aria-pressed'); } }); const o = $('.sk-only b'); if (o) o.textContent = v;
}

/* ---------- one box: works out what you mean ---------- */
/* plain foods: usual serving in grams, then per 100 g: kcal, protein, carbs, fat, fiber. Rounded from common food tables, cooked weights. First match wins, so longer names come first */
const SK_FOOD = [['egg', 50, 143, 12.6, 0.7, 9.5, 0], ['labneh', 60, 160, 8, 5, 12, 0], ['greek yogurt', 170, 73, 10, 3.9, 1.9, 0], ['yogurt', 200, 61, 3.5, 4.7, 3.3, 0], ['chicken wrap', 250, 205, 13, 20, 8, 1.5], ['shawarma', 300, 190, 12, 18, 8, 1.5], ['chicken', 150, 165, 31, 0, 3.6, 0], ['kafta', 120, 240, 17, 3, 18, 0.5], ['tuna', 120, 116, 26, 0, 0.8, 0], ['salmon', 150, 206, 22, 0, 12, 0], ['burger', 220, 255, 13, 19, 13, 1.2], ['steak', 150, 217, 26, 0, 12, 0], ['beef', 150, 217, 26, 0, 12, 0], ['turkey', 100, 135, 29, 0, 1.7, 0], ['rice', 180, 130, 2.7, 28, 0.3, 0.4], ['bread', 60, 275, 9, 55, 1.2, 2.2], ['manakish', 160, 310, 7.5, 40, 13.5, 3], ['hummus', 60, 166, 7.9, 14, 9.6, 6], ['falafel', 100, 333, 13, 32, 18, 5], ['foul', 200, 110, 7.6, 19.7, 0.4, 5.4], ['lentil', 200, 116, 9, 20, 0.4, 7.9], ['oat', 60, 379, 13, 67, 6.5, 10], ['milk', 250, 61, 3.2, 4.8, 3.3, 0], ['protein bar', 60, 350, 33, 35, 11, 8], ['protein shake', 30, 390, 78, 8, 5, 0], ['whey', 30, 390, 78, 8, 5, 0], ['cheese', 30, 350, 22, 2, 28, 0], ['peanut butter', 32, 588, 25, 20, 50, 6], ['almond', 30, 579, 21, 22, 50, 12.5], ['banana', 118, 89, 1.1, 23, 0.3, 2.6], ['apple', 180, 52, 0.3, 14, 0.2, 2.4], ['date', 24, 277, 1.8, 75, 0.2, 6.7], ['salad', 200, 60, 1.2, 5, 4, 1.8], ['pasta', 200, 158, 5.8, 31, 0.9, 1.8], ['potato', 170, 87, 1.9, 20, 0.1, 1.8]];
const skF = (n, src, k, p, c, f, fi) => ({ name: n.charAt(0).toUpperCase() + n.slice(1), src, kcal: Math.round(k), p: r1(p), c: r1(c), f: r1(f), fi: r1(fi) });
/* one food: a saved one first, then the plain list. Anything else is not guessed here */
function skFood(s) {
  const t = s.toLowerCase().trim(), sv = (f, x) => skF(x === 1 ? f.name : s, 'Saved', (f.kcal || 0) * x, (f.p || 0) * x, (f.c || 0) * x, (f.f || 0) * x, (f.fi || 0) * x), ex = myfoods.find(f => f.name.toLowerCase() === t); if (ex) return { ...sv(ex, 1), id: ex.id };
  const m = t.match(/^(\d+(?:[.,]\d+)?|half|an?|one|two|three|four)\s*(kg|g|gr|grams?|x)?\s+(?:of\s+)?(.+)$/) || t.match(/^(\d+)\s*(g)\s*(.+)$/), W = { half: 0.5, a: 1, an: 1, one: 1, two: 2, three: 3, four: 4 }, q = m ? W[m[1]] || parseFloat(m[1].replace(',', '.')) : null, gr = m && /^(g|gr|gram|kg)/.test(m[2] || ''), base = m ? m[3] : t;
  if (!gr) { const b = myfoods.filter(f => !/\d/.test(f.name) && (f.name.toLowerCase() === base || base.length > 3 && f.name.toLowerCase().startsWith(base))).sort((a, c) => (c.n || 0) - (a.n || 0))[0]; if (b) return { ...sv(b, q || 1), id: b.id }; }
  const f = SK_FOOD.find(z => new RegExp('\\b' + z[0] + '(e?s)?\\b').test(base)); if (!f) return null;
  const g = gr ? q * (/^kg/.test(m[2]) ? 1000 : 1) : f[1] * (q || (/\beggs\b/.test(base) ? 2 : 1)), z = g / 100; return skF(s, 'Food list', f[2] * z, f[3] * z, f[4] * z, f[5] * z, f[6] * z);
}
function skTell(q) {
  const t = q.toLowerCase().trim(), k = todayKey(), nm = t.match(/\d+(?:[.,]\d+)?/), v = nm ? parseFloat(nm[0].replace(',', '.')) : null, lb = UW() === 'lb';
  const put = (o, msg, id) => { const d = ensureDay(k), was = {}; for (const f in o) { was[f] = d[f]; d[f] = o[f]; } saveDaily(); const kept = Object.keys(o).every(f => JSON.stringify((daily[k] || {})[f]) === JSON.stringify(o[f])); skWait(id); render(); wToast(kept ? msg : 'Health Connect already has this one, so its number stays', kept ? () => { const e = ensureDay(k); for (const f in was) if (was[f] == null) delete e[f]; else e[f] = was[f]; tidyDay(k); saveDaily(); skWait(null); render(); } : null); };
  if (/^(start|gym|train|workout)\b/.test(t) && t.split(' ').length < 4) { active ? act('resume', { dataset: {} }) : act('start', { dataset: {} }); return; }
  if (/\b(sle(pt|ep)|asleep)\b/.test(t) && v) { const m = t.match(/(\d{1,2})\s*(?:h(?:ours?|rs?)?|:)\s*(?:and\s*)?(\d{1,2})\b/), h = m ? +m[1] + +m[2] / 60 : v; if (h > 0 && h <= 16) return put({ sleep: Math.round(h * 100) / 100 }, 'Slept ' + sleepTxt(h), 'body'); return toast('Type the hours, like slept 7h30'); }
  if (/\bsteps?\b/.test(t) && v) { const m = t.replace(/(\d)[,. ](\d{3})\b/g, '$1$2').match(/\d+(?:[.,]\d+)?/), n = Math.round(parseFloat(m[0].replace(',', '.')) * (/\d\s*k\b/.test(t) ? 1000 : 1)); if (n > 0 && n <= 100000) return put({ steps: n }, n.toLocaleString() + ' steps', 'body'); return toast('That is not a step count MetriX can save'); }
  const u = /\blbs?\b|pound/.test(t) ? 'lb' : /\bkg|kilo/.test(t) ? 'kg' : lb ? 'lb' : 'kg', kg = v && (u === 'lb' ? v / 2.20462 : v); if (v && /^(?:i|am|i'm|weigh(?:ed|t|s|-?in)?|today|at|is|my|:|\s)*\d+(?:[.,]\d+)?\s*(?:kg|kilos?|lbs?|pounds?)?\s*(?:today)?$/.test(t) && (/weigh|kg|kilo|lb|pound/.test(t) || kg >= 35)) { if (kg >= 30 && kg <= 250) return put({ weight: rnd(kg) }, r1(dw(kg)) + ' ' + UW() + ' saved', 'body'); return toast('That weight looks off, so it was not saved'); }
  if (/^\d+([.,]\d+)?$/.test(t)) return toast('Say what it is, like ' + t + ' steps');
  const sup = suppList().filter(s => s.name && new RegExp('(^|\\W)' + s.name.toLowerCase().replace(/[^a-z0-9 ]/g, '.') + '($|\\W)').test(t)), left = sup.reduce((a, s) => a.replace(s.name.toLowerCase(), ''), t).replace(/\b(took|take|had|my|and|the)\b|[\s,+&]/g, '');
  if (sup.length && !left) return put({ supp: Object.assign({}, dayD(k).supp, ...sup.map(s => ({ [s.id]: 1 }))) }, sup.map(s => s.name).join(', ') + ' taken', 'body');
  const mp = mealParse(q), parts = mp.clean.split(/\s*(?:,(?!\d)|\+|&|\band\b|\bwith\b)\s*/i).map(s => s.trim()).filter(Boolean), l = parts.map(s => skFood(s) || { name: s.charAt(0).toUpperCase() + s.slice(1), src: '' }); if (!l.length) return;
  SK.pend = { k: fuelK(), m: mp.key && mp.key !== '*' ? mp.key : mealByTime(Date.now()), l };
  if (l.every(f => f.src === 'Saved')) return skAdd(); if (l.some(f => !f.src)) return skGuess(); skCheck();
}
/* the AI only gets the names it has to guess, after the same consent as everywhere else */
async function skGuess() {
  const S = SK.pend; if (!S) return; const un = S.l.filter(f => !f.src); if (!settings.ai.key) { S.msg = 'Not in your foods or the list. Add your free Gemini key in Me, or type the numbers.'; skCheck(); return; } if (!settings.aiOk) { askAi('sk-ai'); return; }
  S.msg = 'Asking the AI...'; skCheck(); const r = await aiText('Estimate the nutrition of each food in this JSON list: ' + JSON.stringify(un.map(f => f.name)) + '. Use the amounts given. If an amount is missing, assume one typical serving. Cooked weights unless stated otherwise. Return only a JSON array, one object per food in the same order, with kcal, p (protein g), c (carbs g), f (fat g) and fi (fiber g) as numbers.');
  let a = []; try { a = JSON.parse((r.match(/\[[\s\S]*\]/) || ['[]'])[0]); } catch (e) {} un.forEach((f, i) => { const o = a[i], n = x => Math.max(0, +x || 0); if (o && (n(o.kcal) || n(o.p))) Object.assign(f, skF(f.name, 'AI guess', n(o.kcal), n(o.p), n(o.c), n(o.f), n(o.fi))); });
  S.msg = S.l.some(f => !f.src) ? 'The AI had no answer for this one. Type the numbers instead.' : ''; if (SK.pend === S && $('#sk-chk')) skCheck();
}
function skCheck() {
  const S = SK.pend, ok = S.l.filter(f => f.src), bad = S.l.length - ok.length; wSheet(`<h3 class="wl-q" id="sk-chk">Is this right?</h3><div class="sk-rows">${S.l.map((f, i) => `<div class="sk-chk"><span><b>${esc(f.name)}</b><small>${f.src ? `${r1(f.p)} g protein, ${f.kcal} kcal. ${f.src}` : 'No numbers yet'}</small></span><button class="wl-b" data-act="sk-drop" data-i="${i}" aria-label="Remove ${esc(f.name)}">Remove</button></div>`).join('')}</div>${S.msg ? `<p style="margin:12px 0 0">${esc(S.msg)}</p>` : ''}
  ${ok.length ? `<button class="btn" style="margin-top:14px" data-act="sk-add">Add ${ok.length > 1 ? ok.length + ' foods' : esc(ok[0].name)}, ${Math.round(ok.reduce((a, f) => a + f.p, 0))} g protein</button>` : ''}${bad && S.msg !== 'Asking the AI...' ? '<button class="btn ghost" style="margin-top:8px" data-act="sk-type">Type the numbers</button>' : ''}`);
}
function skAdd() {
  const S = SK.pend; if (!S) return; SK.pend = null; closeModal(); const k = S.k, past = k !== todayKey(), l = S.l.filter(f => f.src), ids = [];
  food[k] = food[k] || []; l.forEach((f, i) => { const e = { id: uid(), t: tOnDay(k) + i, m: S.m, name: f.name, kcal: f.kcal, p: f.p, c: f.c, f: f.f, fi: f.fi }, s = f.id && myfoods.find(x => x.id === f.id); ids.push(e.id); food[k].push(e); if (s) { s.n = (s.n || 0) + 1; s.last = Date.now(); } else keepFood(e); });
  saveMy(); saveFood(); SK.fresh = ids; if (!past) skWait('food'); render();
  wToast(`${Math.round(l.reduce((a, f) => a + f.p, 0))} g of protein in`, () => { ids.forEach(markFoodDel); food[k] = dayFood(k).filter(e => !ids.includes(e.id)); if (!food[k].length) delete food[k]; saveFood(); skWait(null); render(); });
}
function skAsk(on) {
  if (SK.ask === on) return; SK.ask = on; $('#skb').classList.toggle('on', on); skBox(); if (!on) return;
  const lw = skLastW(), w = lw ? r1(dw(daily[lw].weight)) + ' ' + UW() : '70 kg', f = myfoods.slice().sort((a, b) => (b.n || 0) - (a.n || 0))[0], eg = SK.at === 'body' ? [w, 'Slept 7h30', '8400 steps'] : SK.at === 'food' ? ['Chicken and rice', '3 eggs and labneh', f ? f.name : 'Greek yogurt'] : ['3 eggs and labneh', w, 'Slept 7h30'], b = (a, t) => `<button data-act="${a}">${t}</button>`;
  $('#skb .sk-ideas').innerHTML = `<p>Food, weight, sleep, steps or a supplement, in your own words. Like this:</p>${[...new Set(eg)].map(x => `<button data-act="sk-eg">${esc(x)}</button>`).join('')}<p>Or open</p><div>${b('sk-saved', 'Saved foods')}${b('sk-scan', 'Scan a barcode')}${b('ci-open', 'Check-in')}${b('qa-daily', 'Supplements')}${b('qa-open', 'More')}</div>`;
}
function skSaved(q) { const s = (q || '').trim().toLowerCase(), m = SK.savedM; return myfoods.filter(f => f.name.toLowerCase().includes(s)).sort((a, b) => (b.n || 0) - (a.n || 0)).slice(0, 60).map(f => `<button class="sk-r" data-act="sk-sv" data-id="${esc(f.id)}" data-m="${m}"><span>${esc(f.name)}<small>${Math.round(f.kcal || 0)} kcal</small></span><span>${r1(f.p || 0)} g</span></button>`).join('') || `<p style="margin:12px 0">${myfoods.length ? 'No saved food with that name.' : 'Foods you add are saved here by themselves.'}</p>`; }

/* the new best covers buttons, so a tap on it only puts it away. It never follows you to another page */
function skBestOff() { const t = $('#toast'); if (t && t.classList.contains('hz-best')) { t.className = ''; HZ.best = 0; clearTimeout(toast.h); } }
document.addEventListener('click', e => { if (skOn() && e.target.closest && e.target.closest('#toast.hz-best')) skBestOff(); });

/* ---------- buttons ---------- */
function skAct(a, el) {
  if (!skOn()) return false;
  if (SK.ask && el.closest && el.closest('.sk-ideas')) { $('#sk-say').blur(); skAsk(false); }
  if (/^(wl-go|add-open|sw-open|cancel-workout)$/.test(a) && el.closest && el.closest('#mdl')) closeModal();
  if (a === 'w-in') { setTimeout(() => { const s = SK.st, x = active && active.exercises[open], t = x && (x.sets.find(q => !q.done)); if (s && t) s.model(skModel(exOf(x), x.name, r1(dw(t.w || 0)), active.id)); }, 0); return false; }
  if (!/^sk-/.test(a)) return false;
  switch (a) {
    case 'sk-close': skClose(); break;
    case 'sk-board': go('home', { board: 1 }); break;
    case 'sk-prog': hist.mode = el.dataset.m; if (LOGM.includes(hist.mode)) hist.logm = hist.mode; go('trends'); break;
    case 'sk-rep': { const r = el.closest('.sk-reps'); if (r && r.pick) r.pick(+el.dataset.v); break; }
    case 'sk-list': { const c = active; wSheet(`<h3 class="wl-q">${esc(c.name)}</h3><div class="wl-s" style="margin:4px 0 12px">${doneCount(c)} of ${totalCount(c)} sets</div>${c.exercises.map((x, i) => wlRow(c, x, i)).join('')}<button class="wl-b wl-w" data-act="add-open">+ Add exercise</button><button class="wl-b wl-w" data-act="sw-open">Do another workout instead</button><button class="wl-b wl-w dg" data-act="cancel-workout">Cancel workout</button>`); break; }
    case 'sk-eg': skTell(el.textContent); break;
    case 'sk-saved': SK.savedM = mealByTime(Date.now()); wSheet(`<h3 class="wl-q">Saved foods</h3><label style="margin:12px 0 0;clear:both">Search<input id="sk-svq" type="search" autocomplete="off"></label><div class="sk-rows" id="sk-svl">${skSaved('')}</div>`); $('#sk-svq').oninput = e => { $('#sk-svl').innerHTML = skSaved(e.target.value); }; break;
    case 'sk-sv': { const f = myfoods.find(x => x.id === el.dataset.id); if (f) { SK.pend = { k: fuelK(), m: el.dataset.m, l: [{ ...skF(f.name, 'Saved', f.kcal || 0, f.p || 0, f.c || 0, f.f || 0, f.fi || 0), id: f.id }] }; skAdd(); } break; }
    case 'sk-scan': if (view.name !== 'fuel') go('fuel'); act('scan-open', el); break;
    case 'sk-ai': skGuess(); break;
    case 'sk-add': skAdd(); break;
    case 'sk-drop': SK.pend.l.splice(+el.dataset.i, 1); if (SK.pend.l.length) { if (SK.pend.l.every(f => f.src)) SK.pend.msg = ''; skCheck(); } else { SK.pend = null; closeModal(); } break;
    case 'sk-type': { const S = SK.pend, n = S.l.filter(f => !f.src).map(f => f.name).join(', '); SK.pend = { ...S, l: S.l.filter(f => f.src) }; if (SK.pend.l.length) skAdd(); else { SK.pend = null; closeModal(); } if (view.name !== 'fuel') go('fuel'); $('#fd-name').value = n; showMore(); revealNums(); $('#fd-name').scrollIntoView({ block: 'center' }); $('#fd-kcal').focus(); break; }
  }
  return true;
}
