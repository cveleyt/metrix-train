/* MetriX Train: the shake, a page of the Stack look. Supplements are scooped into a shaker and the page says what is inside. Classic script, loaded after js-stack-food.js.
   A tub is one of settings.supps (js-daily.js: tubOf turns it into amounts for one scoop). The usual mix is settings.shake {pre, post}: lists of [id, scoops].
   A shake that was taken is daily[day].shk.pre or .post: {t time, m [[id, scoops]], p ticks from before, f id of its food entry}. It ticks its supplements, and its protein goes into Food.
   The powder in the shaker is a draft until Shake it. Nothing is drawn while everything is still. */
'use strict';
SX.parts.push(() => {
const { root, $, phone, buzz, clamp, toast, sheet, calm, PG, DO, TOP } = SX, TK = () => todayKey(), ease = p => 1 - (1 - p) ** 3;
const TOP5 = ['Caffeine', 'Citrulline', 'Beta-alanine', 'Protein', 'Creatine'], MAXN = 6;
/* plain powders everyone knows, so the first tubs need no typing. Typical amounts, marked as such until compared with the tub */
const PLAIN = [['Whey', 30, ['Protein 24 g', 'Carbs 2 g', 'Fat 1.5 g', 'Energy 118 kcal'], 'post'], ['Creatine', 5, ['Creatine 5 g'], 'post'], ['Citrulline', 3, ['Citrulline 3 g'], 'pre'], ['Beta-alanine', 2, ['Beta-alanine 2 g'], 'pre']];
const KNOWN = [[/whey|casein|protein|isolate/i, '#e3b98a'], [/creatine/i, '#f4f3ee'], [/citrulline/i, '#c6e36c'], [/beta.?alanine/i, '#8fd0ff'], [/pre.?workout|superhero|booster|pump/i, '#ff8a4c']], MORE = ['#f1d36b', '#e79bf0', '#62d5cb', '#ff9a94', '#b9a0ff', '#ffb3d1'];

/* ---------- Data ---------- */
let T = {}, day = '', sh = 'pre', sel = null, ing = null, ask = null, D = null; const mixes = { pre: [], post: [] };
const PRE = /before|during/i, isTub = s => /workout/i.test(s.when || '') || /scoop/i.test(s.dose || '') || !!s.sc || KNOWN.some(k => k[0].test(s.name || '')) || ['pre', 'post'].some(k => ((settings.shake || {})[k] || []).some(x => x[0] === s.id));
function tubs() { let i = 0; T = {}; suppList().forEach(s => { if (!isTub(s)) return; const k = KNOWN.find(q => q[0].test(s.name || '')), t = tubOf(s); T[s.id] = { s, id: s.id, name: s.name || 'Tub', c: k ? k[1] : MORE[i++ % MORE.length], g: t.g, w: t.g || t.f.reduce((a, f) => a + (f.u === 'mg' ? f.v / 1000 : 0), 0) || 5, n: clamp(t.n, .1, MAXN), f: t.f }; }); }
const usual = k => { const u = (settings.shake || {})[k]; return u ? u.filter(x => T[x[0]]) : Object.values(T).filter(t => (k === 'pre' ? PRE : /after/i).test(t.s.when || '')).map(t => [t.id, t.n]); };
const taken = k => ((daily[TK()] || {}).shk || {})[k || sh], mix = () => mixes[sh], lay = id => mix().find(m => m.id === id), grams = m => T[m.id].w * m.n;
/* every tub adds to the same total, so beta-alanine from two tubs is one number */
const sum = () => { const t = {}; mix().forEach(m => T[m.id].f.forEach(f => { const k = t[f.n] && t[f.n].u !== f.u ? `${f.n} (${f.u})` : f.n, x = t[k] = t[k] || { v: 0, u: f.u, from: [] }; x.v += f.v * m.n; x.from.push([m.id, f.v * m.n]); })); return t; };
const fmt = (v, u) => u !== 'mg' ? Math.round(v) + ' ' + u : v >= 1000 ? r1(v / 1000) + ' g' : v >= 1 ? Math.round(v) + ' mg' : Math.round(v * 1000) + ' mcg', scT = scoopT;
const rank = n => { const i = TOP5.indexOf(n); return i < 0 ? 9 : i; }, order = t => Object.keys(t).filter(k => t[k].v > 0).sort((a, b) => rank(a) - rank(b) || (t[b].u === 'mg' ? t[b].v : 0) - (t[a].u === 'mg' ? t[a].v : 0));
/* today's caffeine with this draft counted in */
const caffAll = () => { if (taken()) return caffToday(); const ids = new Set(mix().map(m => m.id)), c = sum().Caffeine; return caffToday(id => !ids.has(id) || !!taken(sh === 'pre' ? 'post' : 'pre')) + (c ? c.v : 0); };
const trust = s => s.ok || !s.src ? '' : /^Typical/.test(s.src) ? 'TYPICAL' : 'AI GUESS';

function newDay() { const k = TK(); if (k === day) return; day = k; mixes.pre = []; mixes.post = []; sel = ing = ask = null; }
function load() { tubs(); newDay(); ['pre', 'post'].forEach(k => { const t = taken(k); mixes[k] = (t ? t.m.map(([id, n]) => ({ id, n })) : mixes[k]).filter(m => T[m.id]); }); if (sel && !lay(sel)) sel = null; if (ing && !sum()[ing]) ing = null; }
function take() {
  const k = TK(), d = ensureDay(k), t = sum(), p = {}, g = f => t[f] && t[f].u === (f === 'Energy' ? 'kcal' : 'mg') ? t[f].v / (f === 'Energy' ? 1 : 1000) : 0; d.supp = Object.assign({}, d.supp);
  const o = { t: Date.now(), m: mix().map(m => [m.id, r1(m.n)]) }; mix().forEach(m => { if (d.supp[m.id]) p[m.id] = d.supp[m.id]; d.supp[m.id] = 1; }); if (Object.keys(p).length) o.p = p;
  if (g('Protein') >= 1) { const e = { id: uid(), t: o.t, m: mealByTime(o.t), name: t.Protein.from.map(f => T[f[0]].name).join(', ') + ' shake', p: r1(g('Protein')), c: r1(g('Carbs')), f: r1(g('Fat')), fi: r1(g('Fiber')) }; e.kcal = Math.round(g('Energy') || e.p * 4 + e.c * 4 + e.f * 9); food[k] = [...dayFood(k), e]; o.f = e.id; saveFood(); }
  d.shk = Object.assign({}, d.shk, { [sh]: o }); saveDaily(); track('a:shake');
  const a = JSON.stringify(o.m.slice().sort()), b = JSON.stringify(usual(sh).map(([i, n]) => [i, r1(n)]).sort()); ask = a !== b ? sh : null;
}
function untake() {
  const k = TK(), d = ensureDay(k), o = taken(), other = taken(sh === 'pre' ? 'post' : 'pre'); if (!o) return; d.supp = Object.assign({}, d.supp);
  o.m.forEach(([id]) => { if (other && other.m.some(m => m[0] === id)) return; if (o.p && o.p[id]) d.supp[id] = o.p[id]; else delete d.supp[id]; }); if (!Object.keys(d.supp).length) delete d.supp;
  d.shk = Object.assign({}, d.shk); delete d.shk[sh]; if (!Object.keys(d.shk).length) delete d.shk; tidyDay(k); saveDaily();
  if (o.f && dayFood(k).some(e => e.id === o.f)) { markFoodDel(o.f); food[k] = dayFood(k).filter(e => e.id !== o.f); if (!food[k].length) delete food[k]; saveFood(); } ask = null;
}

/* ---------- The page ---------- */
let R = null, cv, cx, W, H, cup, dpr = 1, q$ = s => R.querySelector(s);
PG.shake = { t: 'Shake', f: 'you', a: 'shake shaker scoop', h: () => { load(); return `<div class="shk"><div class="kgl" aria-hidden="true"><i></i><i></i><i></i></div><p class="kln" role="status"></p><button class="kem">Empty</button><section class="kin" aria-label="Inside this shake"></section><div class="klb"></div><div class="kst"></div><div class="ksh" role="group" aria-label="Your tubs"></div><button class="kgo"></button><canvas class="kcv" aria-hidden="true"></canvas></div>`; },
  on: q => {
    const h = q.e.querySelector('.ph0'); if (!h.querySelector('.ktb')) { h.insertAdjacentHTML('beforeend', '<div class="ktb" role="group" aria-label="Which shake"><button data-sh="pre">Before gym</button><button data-sh="post">After gym</button></div>'); h.querySelector('.ktb').addEventListener('click', e => { const b = e.target.closest('[data-sh]'); if (b) turn(b.dataset.sh); }); sh = taken('pre') || sessions.some(s => dkey(s.finishedAt) === TK()) ? taken('post') && !taken('pre') ? 'pre' : 'post' : 'pre'; sel = ing = null; }
    R = q.b.querySelector('.shk'); cv = q$('.kcv'); cx = cv.getContext('2d'); R.addEventListener('pointerdown', down); R.addEventListener('click', tap); new ResizeObserver(() => { if (R && R.isConnected) size(); }).observe(R);
    bits = []; scoops = []; V = []; M.anim = null; M.tto = M.tilt = 0; taken() ? full1() : empty1(); shelf(); size(1); paint(); document.fonts.ready.then(() => R && draw());
  }, off: () => { if (raf) cancelAnimationFrame(raf); raf = 0; R = null; d = null; scoops = []; bits = []; M.anim = null; } };
const q2 = () => { load(); shelf(); aim(); paint(); };

/* ---------- Colors ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), css = (c, a = 1) => `rgba(${c.map(Math.round).join()},${a})`, blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), INK = '#161513';
const mixC = () => { let w = 0; const c = [0, 0, 0]; mix().forEach(m => { const k = Math.sqrt(grams(m)); w += k; rgb(T[m.id].c).forEach((v, i) => { c[i] += v * k; }); }); return w ? c.map(v => v / w) : [60, 60, 58]; };

/* ---------- Things that move ---------- */
let V = [], bits = [], scoops = [], raf = 0, last = 0; const M = { tilt: 0, ts: 0, tto: 0, ball: 0, bs: 0, wat: 0, bl: 0, lid: 0, wave: 0, ws: 0, anim: null };
const full1 = () => { M.wat = M.bl = M.lid = 1; }, empty1 = () => { M.wat = M.bl = M.lid = 0; }, wake = () => { if (!raf && R) { last = performance.now(); raf = requestAnimationFrame(tick); } };
function size(jump) {
  W = R.clientWidth; H = R.clientHeight; if (!W || !H) return; dpr = Math.min(3, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
  const s = H - 16 - 66 - 12 - 124, st = s - 66, w = Math.min(200, W * .47); cup = { x: 24, w, t: Math.max(100, st - 390), b: st - 12, tp: w * .1 };
  q$('.ksh').style.top = s + 'px'; q$('.kst').style.top = st + 'px'; Object.assign(q$('.kin').style, { left: cup.x + w + 16 + 'px', top: '36px', bottom: H - cup.b + 'px' }); R.style.setProperty('--gx', cup.x + w / 2 + 'px'); R.style.setProperty('--gy', (cup.t + cup.b) / 2 + 30 + 'px'); aim(jump); draw();
}
const inX = y => cup.tp * clamp((y - cup.t) / (cup.b - cup.t), 0, 1) + 5;
/* how tall a layer is: by weight, softened so 3 g next to 30 g is still something to hold */
function aim(jump) {
  if (!cup) return; const L = mix().map(m => 24 + 16 * Math.sqrt(grams(m))), k = Math.min(1, (cup.b - cup.t) * .8 / (L.reduce((a, b) => a + b, 0) || 1));
  V.forEach(v => { v.to = 0; }); mix().forEach((m, i) => { let v = V.find(x => x.id === m.id); if (!v) V.push(v = { id: m.id, c: T[m.id].c, h: 0, s: 0 }); v.to = L[i] * k; }); if (jump || calm) { V = V.filter(v => v.to); V.forEach(v => { v.h = v.to; v.s = 0; }); } wake();
}
const topY = () => cup.b - 5 - V.reduce((a, v) => a + v.h, 0);
function tick(t) {
  raf = 0; if (!R || !R.isConnected || !cup) return; const dt = Math.min(.033, (t - last) / 1000); last = t; let busy = 0;
  for (let i = 0; i < 3; i++) { const h = dt / 3;
    V.forEach(v => { v.s += (150 * (v.to - v.h) - 15 * v.s) * h; v.h = Math.max(0, v.h + v.s * h); });
    M.ts += (170 * (M.tto - M.tilt) - 10 * M.ts) * h; M.tilt += M.ts * h; M.ws += (-120 * M.wave - 5 * M.ws) * h; M.wave += M.ws * h;
    M.bs += 1500 * h; M.ball += M.bs * h; if (M.ball > 0) { M.ball = 0; M.bs = M.bs > 90 ? -M.bs * .45 : 0; } }
  V.forEach(v => { if (Math.abs(v.to - v.h) > .2 || Math.abs(v.s) > 2) busy = 1; else { v.h = v.to; v.s = 0; } }); V = V.filter(v => v.to || v.h > .3);
  if (Math.abs(M.tilt - M.tto) > .002 || Math.abs(M.ts) > .02) busy = 1; else { M.tilt = M.tto; M.ts = 0; }
  if (Math.abs(M.wave) > .15 || Math.abs(M.ws) > 1) busy = 1; else M.wave = M.ws = 0; if (M.ball < -.3 || Math.abs(M.bs) > 60) busy = 1; else M.ball = M.bs = 0;
  const y = topY(); bits = bits.filter(b => { b.vy += 1700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const i = inX(b.y); b.x = clamp(b.x, cup.x + i + 2, cup.x + cup.w - i - 2); return b.y < y; });
  scoops = scoops.filter(s => move(s, t)); if (M.anim) { const p = clamp((t - M.anim.t0) / M.anim.ms, 0, 1); M.anim.f(p); if (p === 1) { const e = M.anim.end; M.anim = null; e(); } }
  if (bits.length || M.anim || scoops.some(s => s.st !== 'hand' || Math.abs(s.x - s.px) > .3 || Math.abs(s.y + 58 - s.py) > .3)) busy = 1; draw(); if (busy) wake2();
}
const wake2 = () => { if (!raf) raf = requestAnimationFrame(tick); };

/* ---------- The scoop ---------- */
function move(s, t) {
  if (s.st === 'hand') { s.x += (s.px - s.x) * .45; s.y += (s.py - 58 - s.y) * .45; return true; }
  const p = (t - s.t0) / s.ms, e = ease(clamp(p, 0, 1)); if (p < 0) return true;
  if (s.st === 'fly') { s.x = s.x0 + (cup.x + cup.w * .5 + 14 - s.x0) * e; s.y = s.y0 + (cup.t - 20 - s.y0) * e - Math.sin(Math.min(1, p) * Math.PI) * 26; if (p >= 1) { s.st = 'pour'; s.t0 = t; s.ms = 340; } }
  else if (s.st === 'pour') { const u = Math.min(1, p); s.rot = -2.1 * ease(Math.min(1, u * 1.6)); s.fill = s.n * (1 - u); for (let i = 0; i < 5; i++) bits.push({ x: s.x - 20 + (Math.random() - .5) * 20, y: s.y + 10 + Math.random() * 10, vx: (Math.random() - .5) * 70, vy: 60 + Math.random() * 120, c: s.c, r: 1.3 + Math.random() * 2.2 }); if (!s.in && u > .5) { s.in = 1; land(s); } if (p >= 1) { s.st = 'gone'; s.t0 = t; s.ms = 200; } }
  else if (s.st === 'gone') { s.a = 1 - e; s.y -= 1.5; s.rot *= .9; return p < 1; }
  else { s.x = s.x0 + (s.hx - s.x0) * e; s.y = s.y0 + (s.hy - s.y0) * e; s.a = 1 - e * .8; return p < 1; }
  return true;
}
/* the powder lands: only now is it in the shake */
function land(s) {
  if (!T[s.id] || taken()) return; const m = lay(s.id); if (m) m.n = r1(Math.min(MAXN, m.n + s.n)); else mix().push({ id: s.id, n: s.n });
  M.bs = -230; M.ws += 40; buzz([10, 25, 16]); ing = null; if (!s.auto) sel = s.id; aim(); paint();
}
const tubAt = id => { const b = q$(`.ksh [data-t="${CSS.escape(id)}"]`), r = b && b.getBoundingClientRect(), p = R.getBoundingClientRect(); return r ? [clamp(r.left - p.left + 40, 20, W - 20), r.top - p.top + 10] : [W / 2, H - 120]; };
function throwIn(id, n, wait = 0, auto = 0) { if (calm) return land({ id, n, auto }); const [x, y] = tubAt(id); if (!auto) buzz(8); scoops.push({ id, c: T[id].c, n, fill: n, x, y, x0: x, y0: y, rot: 0, a: 1, st: 'fly', t0: performance.now() + wait, ms: 300, auto }); wake(); }
const one = id => { const u = usual(sh).find(x => x[0] === id); return r1(clamp(u ? u[1] : T[id].n, .1, 1)); };
const full = id => { const air = scoops.filter(s => !s.in && s.st !== 'back' && s.st !== 'hand'), m = lay(id); return mix().reduce((a, x) => a + x.n, 0) + air.reduce((a, s) => a + s.n, 0) > 9 || (m ? m.n : 0) + air.filter(s => s.id === id).reduce((a, s) => a + s.n, 0) >= MAXN; };
function pourUsual() { let w = 0; usual(sh).forEach(([id, n]) => { n = r1(n); while (n > .04) { const k = r1(Math.min(1, n)); throwIn(id, k, w, 1); n = r1(n - k); w += 300; } }); }
function turn(k) { if (k === sh || M.anim || !R) return; sh = k; sel = ing = null; bits = []; scoops = []; V = []; d = null; taken() ? full1() : empty1(); shelf(); aim(1); paint(); draw(); buzz(8); }
function shake() {
  if (M.anim || !mix().length || taken()) return; sel = ing = null; take(); const end = () => { full1(); M.tto = 0; shelf(); paint(); draw(); buzz([20, 40, 60]); render(); }; let k = -1; if (calm) return end(); paint(); q$('.kgo').textContent = 'Shaking';
  M.anim = { t0: performance.now(), ms: 2100, end, f: p => { M.wat = ease(clamp(p / .3, 0, 1)); M.lid = ease(clamp((p - .2) / .15, 0, 1)); M.bl = clamp((p - .35) / .6, 0, 1); const i = Math.floor((p - .35) * 14); if (p > .35 && p < .92) { M.tto = Math.sin(p * 44) * .17; if (i !== k) { k = i; buzz(14); M.ws += i % 2 ? 90 : -90; } } else M.tto = 0; } }; wake();
}

/* ---------- Drawing ---------- */
const rr = (x, y, w, h, r) => { cx.beginPath(); cx.roundRect(x, y, w, h, r); };
function cupPath() { const { x, w, t, b, tp } = cup, r = 20; cx.beginPath(); cx.moveTo(x, t); cx.lineTo(x + tp - 1, b - r); cx.quadraticCurveTo(x + tp, b, x + tp + r, b); cx.lineTo(x + w - tp - r, b); cx.quadraticCurveTo(x + w - tp, b, x + w - tp + 1, b - r); cx.lineTo(x + w, t); cx.closePath(); }
const surf = (y, amp, k) => { cx.beginPath(); cx.moveTo(cup.x - 60, cup.b + 60); for (let i = 0; i <= 18; i++) { const u = i / 18; cx.lineTo(cup.x - 60 + (cup.w + 120) * u, y + Math.sin(u * 5.2 + k) * amp); } cx.lineTo(cup.x + cup.w + 60, cup.b + 60); cx.closePath(); };
function draw() {
  if (!R || !cup) return; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); const { x, w, t, b } = cup, mid = x + w / 2, m = mixC(), mt = M.bl;
  cx.save(); cx.translate(mid, b); cx.rotate(M.tilt); cx.translate(-mid, -b); cupPath(); cx.fillStyle = 'rgba(255,255,255,.1)'; cx.fill(); cx.save(); cx.clip();
  const wy = b - (b - t) * .84 * M.wat; if (M.wat > 0) { cx.fillStyle = css(blend([190, 215, 228], m, mt)); surf(wy, 3 + Math.abs(M.wave), M.tilt * 8); cx.fill(); }
  /* from the top layer down: each one covers what lies under its own edge */
  if (mt < 1) { let y = topY(); const all = wy - y; cx.globalAlpha = 1 - mt * mt; for (let i = V.length - 1; i >= 0; i--) { const v = V[i]; cx.fillStyle = css(blend(rgb(v.c), m, mt * .8)); surf(y + mt * all * (i + 1) / V.length, 2.5 + Math.min(5, Math.abs(v.s) * .02) + mt * 26, i * 2.1 + mt * 9 + M.tilt * 5); cx.fill(); y += v.h; } cx.globalAlpha = 1; }
  if (M.wat > .5 && mt > .6) { cx.fillStyle = css(blend(m, [255, 255, 255], .45), (mt - .6) * 2.5); for (let i = 0; i < 9; i++) { cx.beginPath(); cx.arc(x + w * (.1 + i * .1), wy + 2 + (i % 3) * 2, 9 + (i * 7 % 5), 0, 7); cx.fill(); } cx.fillStyle = 'rgba(255,255,255,.35)'; [[.3, .3, 3], [.62, .22, 4], [.5, .5, 2.5], [.7, .62, 3], [.36, .74, 2.5]].forEach(q => { cx.beginPath(); cx.arc(x + w * q[0], wy + (b - wy) * q[1], q[2], 0, 7); cx.fill(); }); }
  bits.forEach(q => { cx.fillStyle = q.c; cx.fillRect(q.x - q.r, q.y - q.r, q.r * 2, q.r * 2); });
  if (M.wat < .9) { const by = (V.length ? topY() : b - 4) - 15 + M.ball + M.wat * (b - 20 - topY()) * .4, bx = x + w * .72; cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.globalAlpha = 1 - M.wat; [15, 9, 3].forEach(q => { cx.beginPath(); cx.ellipse(bx, by, q, 15, .5, 0, 7); cx.stroke(); }); cx.beginPath(); cx.ellipse(bx, by, 15, 6, .5, 0, 7); cx.stroke(); cx.globalAlpha = 1; }
  cx.restore(); cx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 1; i < 6; i++) { const Y = b - (b - t) * i * .15; cx.fillRect(x + w - inX(Y) - (i % 2 ? 12 : 18), Y, i % 2 ? 8 : 14, 2); }
  cx.fillStyle = '#fff'; rr(x - 5, t - 5, w + 10, 9, 4.5); cx.fill();
  if (M.lid > 0) { cx.globalAlpha = Math.min(1, M.lid * 2); const L = t - 5 - (1 - M.lid) * 60; rr(x - 5, L - 26, w + 10, 32, 9); cx.fill(); rr(x + w * .16, L - 46, 46, 24, 8); cx.fill(); cx.lineWidth = 7; cx.strokeStyle = '#fff'; cx.beginPath(); cx.arc(x + w * .72, L - 26, 17, Math.PI, 0); cx.stroke(); cx.fillStyle = 'rgba(22,21,19,.16)'; for (let i = 0; i < 12; i++) cx.fillRect(x + 6 + i * (w - 12) / 11.4, L - 18, 3, 16); cx.globalAlpha = 1; }
  cx.restore(); const now = performance.now();
  scoops.forEach(s => { if (s.st === 'fly' && now < s.t0) return; cx.save(); cx.globalAlpha = s.a; cx.translate(s.x, s.y); cx.rotate(s.rot); const f = Math.min(1, s.fill);
    if (f > .02) { cx.fillStyle = s.c; cx.beginPath(); cx.ellipse(0, -6, 21, 4 + 15 * f, 0, Math.PI, 0); cx.fill(); } cx.fillStyle = '#fff'; rr(18, -8, 62, 9, 4.5); cx.fill(); rr(-24, -8, 48, 32, [4, 4, 15, 15]); cx.fill(); cx.restore();
    if (s.st === 'hand') { cx.font = '700 15px Figtree,sans-serif'; cx.textAlign = 'center'; const g = T[s.id] && T[s.id].g, tx = scT(s.n) + (g ? `, ${r1(g * s.n)} g` : ''), tw = cx.measureText(tx).width + 22, X = clamp(s.x, tw / 2 + 8, W - tw / 2 - 8), Y = Math.max(34, s.y - 32); cx.fillStyle = '#fff'; rr(X - tw / 2, Y - 30, tw, 30, 15); cx.fill(); cx.fillStyle = INK; cx.fillText(tx, X, Y - 10); } });
  place();
}
/* names lie on the layers as real text and real buttons */
function place() { if (!R || !cup) return; let y = cup.b - 5; V.forEach(v => { const y0 = y - v.h, e = q$(`.klb [data-l="${CSS.escape(v.id)}"]`); if (e) { const i = inX(y); e.style.transform = `translate(${cup.x + i}px,${y0 + 3}px)`; e.style.width = cup.w - i * 2 + 'px'; e.style.height = Math.max(0, v.h - 3) + 'px'; e.style.visibility = M.wat > 0 || v.h < 22 ? 'hidden' : 'visible'; e.classList.toggle('t1', v.h < 38); } y = y0; }); }

/* ---------- Words ---------- */
const nm = id => esc(T[id].name), wt = L => L.every(m => T[m.id].g) ? `${r1(L.reduce((a, m) => a + T[m.id].g * m.n, 0))} g of powder` : `${L.length} ${L.length > 1 ? 'things' : 'thing'} inside`;
function paint() {
  if (!R) return; const t = sum(), keys = order(t), five = keys.filter(k => TOP5.includes(k)), show = five.length ? five : keys.slice(0, 4), rest = keys.length - show.length, dn = taken(), L = mix(), caf = caffAll();
  TOP().e.querySelectorAll('.ktb button').forEach(b => b.setAttribute('aria-pressed', b.dataset.sh === sh)); q$('.kem').hidden = !L.length || !!dn;
  q$('.kln').classList.toggle('w', !!dn); q$('.kln').textContent = dn ? `Taken at ${new Date(dn.t).toTimeString().slice(0, 5)}.${dn.f && t.Protein ? ` ${fmt(t.Protein.v, t.Protein.u)} protein is in Food.` : ''}` : L.length ? wt(L) : 'Nothing in it yet.';
  q$('.kin').innerHTML = show.map(k => `<button data-k="${esc(k)}" class="${ing === k ? 'on' : ''}"><b>${fmt(t[k].v, t[k].u)}</b><span>${esc(k.toLowerCase())}</span>${k === 'Caffeine' && caf > 400 ? '<i class="tg">OVER 400 TODAY</i>' : ''}</button>`).join('') + (rest > 0 ? `<button class="more" data-do="shall">${rest} more inside</button>` : '');
  const lb = q$('.klb'); [...lb.children].forEach(e => { if (!L.some(m => m.id === e.dataset.l)) e.remove(); });
  L.forEach(m => { let e = [...lb.children].find(x => x.dataset.l === m.id); if (!e) { e = document.createElement('button'); e.dataset.l = m.id; lb.append(e); } const f = ing && t[ing].from.find(f => f[0] === m.id); e.className = sel === m.id ? 'on' : ing && !f ? 'dim' : ''; e.innerHTML = `<b>${nm(m.id)}</b><small>${f ? fmt(f[1], t[ing].u) : scT(m.n)}</small>`; });
  const s = !dn && sel && lay(sel), g = L.find(m => trust(T[m.id].s)), st = q$('.kst'), say = x => `<div class="t">${x}</div>`;
  st.innerHTML = ing ? say(`${esc(ing)}: ${t[ing].from.map(f => `${fmt(f[1], t[ing].u)} from ${nm(f[0])}`).join(', ')}${ing === 'Caffeine' ? `<small>${Math.round(caf)} of 400 mg today, a common limit for adults</small>` : ''}`)
    : s ? say(`${scT(s.n)}<small>${T[s.id].g ? r1(T[s.id].g * s.n) + ' g, ' : ''}${nm(s.id)}</small>`) + `<button class="r" data-n="-1" aria-label="A little less">&minus;</button><button class="r" data-n="1" aria-label="A little more">+</button><button data-do="shlab:${esc(s.id)}">Label</button>`
    : dn && ask === sh ? say('Not your usual mix<small>Pour it like this next time?</small>') + '<button data-keep>Make it my usual</button>'
    : g ? say(`${nm(g.id)} <i class="tg">${trust(T[g.id].s)}</i><small>Compare it once with your tub</small>`) + `<button data-do="shlab:${esc(g.id)}">Check</button>`
    : say(dn ? 'Tap a number to see where it comes from.' : L.length ? 'Slide a layer up or down to change it.' : Object.keys(T).length ? 'Tap a tub for one scoop, or lift the scoop into the shaker.' : 'Add the tubs you own. Then you only scoop.');
  q$('.ksh').classList.toggle('off', !!dn); const b = q$('.kgo'); b.className = 'kgo' + (dn ? ' dn' : ''); b.textContent = dn ? 'Undo' : L.length ? 'Shake it' : usual(sh).length ? 'Pour my usual' : 'Add a tub';
  R.style.setProperty('--mix', css(mixC())); R.style.setProperty('--amt', L.length ? clamp(.5 + L.reduce((a, m) => a + Math.sqrt(grams(m)), 0) * .065, .5, 1.25) : 0); place();
}
const tubSvg = t => `<svg viewBox="0 0 80 84" aria-hidden="true"><rect x="14" y="8" width="52" height="14" rx="5" fill="#fff"/><path d="M10 28a6 6 0 0 1 6-6h48a6 6 0 0 1 6 6v46a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8z" fill="${t.c}"/><path d="M10 40h60v26H10z" fill="${INK}" opacity=".88"/><text x="40" y="58" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">${t.g ? r1(t.g) + ' g' : 'scoop'}</text></svg>`;
function shelf() { if (!R) return; const u = usual(sh).map(x => x[0]), ids = [...u, ...Object.keys(T).filter(i => !u.includes(i))], e = q$('.ksh'), x = e.scrollLeft; e.innerHTML = ids.map(i => `<button data-t="${esc(i)}" aria-label="One scoop of ${nm(i)}">${tubSvg(T[i])}<span>${nm(i)}</span></button>`).join('') + '<button data-do="shnew"><svg class="nw" viewBox="0 0 80 84" aria-hidden="true"><rect x="11" y="23" width="58" height="58" rx="8" stroke-dasharray="5 7"/><path d="M40 41v22M29 52h22"/></svg><span>New tub</span></button>'; e.scrollLeft = x; }

/* ---------- Touch ---------- */
let d = null, skip = 0; const at = e => { const p = R.getBoundingClientRect(); return [e.clientX - p.left, e.clientY - p.top]; }, over = (x, y) => x < cup.x + cup.w + 34 && y < cup.b - 20;
function down(e) {
  if (e.button || d || taken() || M.anim) return; const tb = e.target.closest('[data-t]'), l = e.target.closest('[data-l]'), [x, y] = at(e);
  if (tb) d = { k: 'tub', id: tb.dataset.t, x, y, pid: e.pointerId }; else if (l && lay(l.dataset.l)) { d = { k: 'lay', id: l.dataset.l, x, y, n: lay(l.dataset.l).n, pid: e.pointerId }; try { l.setPointerCapture(e.pointerId); } catch (q) {} }
}
addEventListener('pointermove', e => {
  if (!d || !R || e.pointerId !== d.pid) return; const [x, y] = at(e), up = d.y - y, dx = x - d.x;
  if (d.k === 'tub') {
    if (!d.s && up > 9 && up > Math.abs(dx) && !full(d.id)) { const [tx, ty] = tubAt(d.id), n = one(d.id); scoops.push(d.s = { id: d.id, c: T[d.id].c, n, fill: n, x: tx, y: ty, rot: 0, a: 1, st: 'hand' }); buzz(12); }
    if (d.s) { d.s.px = x; d.s.py = y; const o = over(x, y); if (o !== d.o) { d.o = o; if (o) buzz(10); } wake(); } return;
  }
  if (!d.go) { if (Math.abs(up) > 7 && Math.abs(up) > Math.abs(dx)) d.go = 'n'; else if (Math.abs(dx) > 9) Object.assign(d, { go: 's', lx: x, c: 0, dir: 0 }); else return; sel = d.go === 'n' ? d.id : null; ing = null; paint(); }
  if (d.go === 'n') { const n = r1(clamp(d.n + Math.round(up / 9) / 10, .1, MAXN)), m = lay(d.id); if (m && n !== m.n) { m.n = n; buzz(6); aim(); paint(); } return; }
  M.tto = clamp(dx / 260, -.3, .3); const v = x - d.lx; if (Math.abs(v) > 5) { const q = Math.sign(v); if (q !== d.dir) { d.dir = q; d.c++; buzz(14); M.bs = -160; } d.lx = x; } wake(); if (d.c >= 4) { M.tto = 0; d = null; skip = Date.now(); shake(); }
}, { passive: true });
const drop = (s, ok) => { s.x0 = s.x; s.y0 = s.y; s.t0 = performance.now(); if (ok) { s.st = 'fly'; s.ms = 170; } else { [s.hx, s.hy] = tubAt(s.id); s.st = 'back'; s.ms = 220; } wake(); };
const lift = e => { if (!d || e.pointerId !== d.pid) return; const o = d; d = null; if (!R) return; if (o.s) { skip = Date.now(); drop(o.s, e.type === 'pointerup' && over(o.s.px, o.s.py)); } else if (o.go) { skip = Date.now(); M.tto = 0; wake(); } };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
function tap(e) {
  const q = s => e.target.closest(s); let b; if (Date.now() - skip < 80 || M.anim) return;
  if (b = q('[data-t]')) { if (taken()) return toast('This one is already taken'); if (full(b.dataset.t)) return toast('The shaker is full'); return throwIn(b.dataset.t, one(b.dataset.t)); }
  if (b = q('[data-l]')) { sel = sel === b.dataset.l ? null : b.dataset.l; ing = null; buzz(8); return paint(); }
  if (b = q('[data-k]')) { ing = ing === b.dataset.k ? null : b.dataset.k; sel = null; buzz(8); return paint(); }
  if (b = q('[data-n]')) { const m = lay(sel), z = b.dataset.n; if (!m) return; m.n = r1(Math.min(MAXN, m.n + z * .1)); buzz(8); if (m.n < .05) { mixes[sh] = mix().filter(x => x !== m); sel = null; toast(T[m.id].name + ' is out'); } aim(); paint(); const f = q$(`.kst [data-n="${z}"]`); if (f) f.focus({ preventScroll: true }); return; }
  if (q('[data-keep]')) { settings.shake = Object.assign({}, settings.shake, { [sh]: mix().map(m => [m.id, r1(m.n)]) }); saveSettings(); ask = null; shelf(); paint(); return toast('Saved as your usual'); }
  if (q('.kem')) { const old = mix(), k = sh; mixes[k] = []; sel = ing = null; scoops = []; aim(); paint(); return toast('Emptied', () => { if (taken(k)) return; mixes[k] = old.filter(m => T[m.id]); if (R && sh === k) { aim(); paint(); } }); }
  if (q('.kgo')) { if (taken()) { untake(); empty1(); aim(1); shelf(); paint(); draw(); return render(); } if (scoops.length) return; if (mix().length) return shake(); if (usual(sh).length) return pourUsual(); e.stopPropagation(); return DO.shnew(); }
  if (sel || ing) { sel = ing = null; paint(); }
}

/* ---------- Labels and new tubs ---------- */
let N = null; const box = (v, u) => u !== 'mg' ? [v, u, 1] : v < 1 && v > 0 ? [v * 1000, 'mcg', .001] : [v, 'mg', 1];
/* o is a supplement: one of the list, or a new one that is not on the shelf yet */
function label(o, fresh) { D = { o, fresh }; const t = tubOf(o), tr = trust(o); sheet(`<h2>${esc(o.name)}</h2><p>What one full scoop holds. ${tr ? `<i class="tg">${tr}</i> Fix a number if your tub says something else.` : '<i class="tg">CHECKED</i>'}</p><label class="shf"><span>One scoop weighs</span><span><input id="shg" inputmode="decimal" value="${t.g ? r1(t.g) : ''}"> g</span></label>` + t.f.map((f, i) => { const u = box(f.v, f.u); return `<label class="shf"><span>${esc(f.n)}</span><span><input data-fi="${i}" data-u="${u[2]}" inputmode="decimal" value="${r1(u[0])}"> ${u[1]}</span></label>`; }).join('') + (t.f.length ? '' : '<p>No amounts yet. Open it in Supplements to type them.</p>') + `<button class="act" data-do="shok:1">${tr ? 'It matches my tub' : 'Save'}</button>` + (fresh ? '<button class="lnk" data-do="shok:0">Put it on the shelf, check later</button>' : `<button class="lnk" data-do="shedit:${esc(o.id)}">Open in Supplements</button>`)); }
const put1 = s => { const l = suppList().slice(), i = l.findIndex(x => x.id === s.id); if (i < 0) l.push(s); else l[i] = s; settings.supps = l; saveSettings(); };
const made = (name, facts, src, g) => ({ id: 's' + Date.now().toString(36), name, dose: '1 scoop', when: sh === 'pre' ? 'Before workout' : 'After workout', auto: 'manual', facts, src, sc: { g, n: 1, f: facts.map(factOf).filter(Boolean).map(f => [f.n, f.v, f.u]) } });
const end1 = msg => { sheet(); if (R) { q2(); q$('.ksh').scrollLeft = 0; } else { tubs(); SX.re(); } render(); if (msg) toast(msg); };
Object.assign(DO, {
  shlab: id => { if (T[id]) label(T[id].s); }, shedit: id => { const i = suppList().findIndex(s => s.id === id); sheet(); if (i >= 0) SX.go('supp:' + i); },
  shall: () => { const t = sum(); sheet(`<h2>Everything inside</h2><p>${mix().map(m => `${scT(m.n)} ${nm(m.id)}`).join(', ')}</p>` + order(t).map(k => `<div class="shf"><span>${esc(k)}<small>${t[k].from.map(f => (t[k].from.length > 1 ? fmt(f[1], t[k].u) + ' ' : '') + nm(f[0])).join(', ')}</small></span><span>${fmt(t[k].v, t[k].u)}</span></div>`).join('') + '<button class="act" data-a="sheet-x">Close</button>'); },
  shok: ok => {
    if (!D) return; const num = i => parseFloat(i.value.replace(',', '.')), t = tubOf(D.o), g = num($('#shg')), f = t.f.map((x, i) => { const e = $(`#sheet [data-fi="${i}"]`), v = num(e); return [x.n, v >= 0 ? (r1(v) === +e.defaultValue ? x.v : v * e.dataset.u) : x.v, x.u]; });
    const s = Object.assign({}, D.o, { sc: { g: g > 0 ? g : 0, n: t.n, f } }); if (+ok) s.ok = 1; s.facts = factsOf(s.sc); put1(s); D = null; end1(+ok ? s.name + ' is checked' : s.name + ' is on the shelf');
  },
  shnew: () => { const own = suppList().map(s => (s.name || '').toLowerCase()), l = PLAIN.map((p, i) => [p, i]).filter(([p]) => !own.some(n => n.includes(p[0].toLowerCase()))).sort((a, b) => (b[0][3] === sh) - (a[0][3] === sh)); sheet(`<h2>New tub</h2>${l.length ? `<p>One tap for the plain ones, with typical amounts.</p><div class="cs">${l.map(([p, i]) => `<button data-do="shplain:${i}">${p[0]}</button>`).join('')}</div>` : ''}<p>For anything else, type what it says on the front.</p><input class="fi" id="shn" autocomplete="off" aria-label="Name and brand" placeholder="Name and brand"><button class="act" data-do="shlook">Look up the label</button><button class="lnk" data-do="shtype">Type the numbers myself</button>`); },
  shplain: i => { const [n, g, f, k] = PLAIN[i], s = made(n, f, 'Typical amounts, compare with your tub.', g); s.when = k === 'pre' ? 'Before workout' : 'After workout'; put1(s); end1(n + ' is on the shelf'); },
  shtype: () => { sheet(); SX.go('supp:new'); },
  shlook: () => { const n = $('#shn').value.trim(); if (!n) return toast('Type the name first'); if (root.activeElement) root.activeElement.blur(); sheet(); SX.consent(async () => {
    const me = N = {}, here = () => N === me && !!$('#shw'); sheet(`<h2>${esc(n)}</h2><p id="shw" role="status">Searching for the label...</p>`); const r = await suppAsk(n, '1 full level scoop'); if (!here()) return; const f = r && r.facts.map(factOf).filter(Boolean);
    if (!f || !f.length) return sheet(`<h2>${esc(n)}</h2><p>Could not find it. Check the name, or type the amounts yourself.</p><button class="act" data-do="shnew">Try another name</button><button class="lnk" data-do="shtype">Type the numbers myself</button>`); label(made(n, r.facts, r.src, r.g), 1); }); }
});
SX.shakeT = { get V() { return V; }, get busy() { return !!raf; }, sum };
});
