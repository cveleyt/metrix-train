/* MetriX Train: the console. Your body in the middle, and everything about you around it: program, progress, body, goal, settings.
   Classic script, loaded after js-stack-plan.js. The slabs are for doing, the console is for seeing and changing.
   It is a layer of its own inside Stack (its own shadow root, styles in stack-console.css), built the first time it is opened. `SX.con` is what the rest
   of Stack uses: on, open(view), back(), shut(), fresh(). Pages (js-stack-pages.js) open on top of it with SX.go.
   Nothing here keeps its own copy of the data: `D` is read again by load() every time something may have changed. A program being changed waits in S.draft.
   The 3D body (body/body.js, js-stack-body.js) is loaded with the first opening. Without WebGL 2 the same muscles are shown as a list. */
'use strict';
SX.parts.push(() => {
const { phone, buzz: tap, calm, colorOf, DO } = SX, { sum, count, direct, mins, setMuscle, diff, readPlan, buildPlan } = SX.rules, sx$ = SX.$;
const WHITE = '#f1eee6', HOT = '#ffc46b', TK = () => todayKey(), say = SX.low, mid = SX.mid, hv = v => String(r1(v)), kg = v => `${r1(dw(v))} ${UW()}`, cm = v => `${r1(dl(v))} ${UL()}`, num = SX.num, sets = n => `${n} ${n === 1 ? 'set' : 'sets'}`;
const SAY = m => ({ Delts: 'Shoulders', Quads: 'Front thighs', Hamstrings: 'Back thighs' }[m] || m);
const TAPE = [['shoulders', 'Shoulders', 'l'], ['arm', 'Arm', 'l'], ['thigh', 'Thigh', 'l'], ['chest', 'Chest', 'r'], ['waist', 'Waist', 'r'], ['hips', 'Hips', 'r']], tape = k => TAPE.find(m => m[0] === k), GOALS = { gain: 'Build muscle', lose: 'Lose fat', recomp: 'Both at once', maintain: 'Stay as I am' };
const S = { v: 'root', mus: null, hurt: null, lv: 2, day: null, draft: null, mea: null, val: 0, t: 0, more: [], opt: { days: 4, min: 60, gear: 'gym' }, hint: null, load: false, text: '', pace: 62 };
let D = {}, app, $, con, F, ready = 0, on = false;
const day = k => D.days.find(d => d.key === k), col = k => colorOf(k), setsN = l => sum(l.flatMap(x => x.exercises.map(e => e.sets))), heartOn = () => !!SX.demoHeart;

/* ---------- What is known, read from the app ---------- */
const monday = () => mondayOf(TK());
/* the last number known at the end of a day, and the first one ever */
const upTo = (l, k) => { let v = null; for (const [q, x] of l) { if (q > k && v != null) break; v = x; } return v; };
function load() {
  SX.sync(); const st = SX.st, rest = SX.restDay(), dn = {}, out = weekSets(monday()).out; MUSCLES.forEach(m => { dn[m] = out[m] || 0; });
  if (active) active.exercises.forEach(x => { const n = x.sets.filter(t => t.done).length; if (n && !x.skipped) musOf(x.name).forEach(([m, w]) => { dn[m] += n * w; }); });
  const mk = Object.keys(meas).sort(), md = {}; TAPE.forEach(([k]) => { md[k] = mk.filter(q => meas[q][k] > 0).map(q => [q, meas[q][k]]); });
  const wl = Object.keys(daily).filter(k => daily[k].weight > 0).sort().map(k => [k, daily[k].weight]), p = settings.profile || {};
  const first = [monday(), ...sessions.map(s => dkey(s.finishedAt)), ...wl.slice(0, 1).map(x => x[0]), ...mk.slice(0, 1)].sort()[0], n = Math.max(1, Math.min(26, Math.round((kDate(monday()) - kDate(mondayOf(first))) / 6048e5) + 1));
  D = { days: DAYS, plan: count(DAYS), dn, day0: SX.dayK, today: st.done || rest ? null : SX.dayK, done: st.done, rest, name: (SX.C || {}).name || '', wl, md, w: weightNow(), m: Object.fromEntries(TAPE.map(([k]) => [k, md[k].length ? md[k][md[k].length - 1][1] : null])), h: +p.h || 175, f: p.sex === 'f', n, fx: active && active.fx ? ((settings.fx || [])[0] || {}).w || '' : '' };
  D.key = JSON.stringify([D.today, D.done, D.plan, dn]); S.t = Math.min(S.t, n - 1); WK = {}; LF = null; RG = {};
}
/* week i of the timeline, oldest first: weight, tape, sets for each muscle, best weight on the main lifts */
let WK = {}; const wkMon = i => kAdd(monday(), -7 * (D.n - 1 - i)), week = i => WK[i] = WK[i] || (() => { const a = wkMon(i), z = kAdd(a, 6), o = weekSets(a).out; return { w: upTo(D.wl, z), m: Object.fromEntries(TAPE.map(([k]) => [k, upTo(D.md[k], z)])), hit: o }; })();
const mixN = (a, b, t) => a == null || b == null ? a == null ? b : a : a + (b - a) * t, at = t => { const i = Math.floor(t), a = week(i), b = week(Math.min(D.n - 1, i + 1)), q = t - i; return { w: mixN(a.w, b.w, q), m: Object.fromEntries(TAPE.map(([k]) => [k, mixN(a.m[k], b.m[k], q)])), hit: m => mixN(a.hit[m] || 0, b.hit[m] || 0, q) }; };
/* the lifts done most often: the heaviest set of each week, carried on until the next one */
let LF = null; const lifts = () => LF = LF || SX.topL().slice(0, 3).map(({ n }) => { const v = Array(D.n).fill(null); sessions.forEach(s => s.exercises.forEach(x => { if (x.name !== n || x.skipped || s.adj) return; const t = topSet(x); if (!t || !(t.w > 0)) return; const i = D.n - 1 - Math.round((kDate(monday()) - kDate(mondayOf(dkey(s.finishedAt)))) / 6048e5), w = sideConv(x, [t], n)[0].w; if (i >= 0) v[i] = Math.max(v[i] || 0, w); })); const f = v.find(x => x != null) || 0; let l = f; return { n, v: v.map(x => { if (x != null) l = x; return l; }) }; }).filter(l => l.v.some(x => x > 0));
/* the last time a muscle was trained, and the best set on its main exercise */
const lastOf = m => { const s = sessions.filter(s => s.exercises.some(x => direct(x, m) && x.sets.some(t => t.done))).sort((a, b) => b.finishedAt - a.finishedAt)[0]; if (!s) return ''; const k = dkey(s.finishedAt), n = Math.round((kDate(TK()) - kDate(k)) / 864e5); return n === 0 ? 'today' : n === 1 ? 'yesterday' : n < 7 ? 'on ' + kDate(k).toLocaleDateString('en-GB', { weekday: 'long' }) : 'on ' + fday(k); };
const bestOf = m => { const c = {}; sessions.forEach(s => s.exercises.forEach(x => { if (direct(x, m) && x.sets.some(t => t.done)) c[x.name] = (c[x.name] || 0) + 1; })); const n = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return n ? [n, SX.bestTxt(n)] : null; };

/* ---------- The figure ---------- */
/* what stands in for it while it loads, and for good on a phone that cannot draw it */
const NUL = wait => ({ none: 1, wait, yaw: 0, room: 0, f: {}, lv: Array.from({ length: 12 }, () => [0, 0, 1, 0]), MU: ['', ...MUSCLES], J: null, W: 0, H: 0, xray: 0, light: 1, size() { const r = $('#stage').getBoundingClientRect(); this.W = r.width; this.H = r.height; }, draw() { this.after && this.after(); }, paper() {}, fit() {}, pick: () => null, ring: () => [], project: () => [0, 0, 0], spot: () => null });
const use = f => { F = f; F.colK = HOT; F.after = over; const h = SX.theme('home'); F.paper(h ? h.a : '#0d0d0c'); F.size(); };
const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.head.append(s); });
let asked = 0; const fetchBody = () => { if (asked) return; asked = 1; Promise.all([window.BODY3 || script('body/body.js?b=1'), typeof GL3 === 'function' || script(`js-stack-body.js?v=${VERSION}`)]).then(() => { let f = null; try { f = GL3($('#fig'), window.BODY3); } catch (e) {} use(f || NUL()); arrive(); }).catch(() => { asked = 0; use(NUL()); if (on) paint(); }); };
/* the body turns towards you when it is first there */
const arrive = () => { if (!on) return; if (!F.none && !calm) { F.yaw = -1.3; F.light = .15; F.xray = heartOn() ? 1 : 0; } paint(); };
/* the plain figure is a lean man of 180 cm with these measures. A part that was never measured keeps the plain shape */
const REF = { shoulders: 124, chest: 99, waist: 81, hips: 95, arm: 33, thigh: 55 }, WOM = { shoulders: .9, chest: .93, waist: .9, hips: 1.05, arm: .86, thigh: 1 }, facs = m => { const o = {}; TAPE.forEach(([k]) => o[k] = m[k] ? Math.max(.72, Math.min(1.5, m[k] / (REF[k] * D.h / 180) * (D.f ? WOM[k] : 1))) : 1); return o; }, IDX = m => F.MU.indexOf(m), shape = () => S.v === 'time' ? at(S.t).m : S.v === 'mea' ? { ...D.m, [S.mea]: S.val } : D.m;
let raf = 0, t0 = 0, from = null, tgt = [], yawT = null, roomT = 0, fT = null, spin = 0, lT = 1, xT = 0;
const frame = t => {
  raf = 0; if (!on) return; let more = false; const k = Math.min(1, Math.max(0, (t - t0) / 520)), e = calm ? 1 : 1 - (1 - k) ** 3;
  if (from) { F.light = from.l + (lT - from.l) * e; F.xray = from.x + (xT - from.x) * e; F.lv.forEach((v, i) => { for (let q = 0; q < 4; q++) v[q] = from.n[i][q] + (tgt[i][q] - from.n[i][q]) * e; }); if (fT) Object.keys(fT).forEach(q => F.f[q] = from.f[q] + (fT[q] - from.f[q]) * e); F.fit(from.r + (roomT - from.r) * e); if (yawT != null) F.yaw = from.y + (yawT - from.y) * e; if (k < 1 && !calm) more = true; else { from = null; yawT = null; } }
  if (Math.abs(spin) > .002) { F.yaw += spin; spin *= .93; more = true; } F.draw(); if (more) raf = requestAnimationFrame(frame);
}, kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
/* It lives: the chest breathes, the body sways a little, and for the owner the heart beats inside (a demo number, there is no watch yet).
   30 pictures a second, only while the body is in sight, and it holds still after half a minute without a touch. */
let slow = 40, many = 0, calm0 = 0, hbT = 0, hb0 = 0, seen = 0, hw = 0, bl = 0, p0 = 0;
const living = () => on && (S.v === 'root' || S.v === 'heart') && !F.none && !document.hidden && !SX.host.hidden && !SX.top && !sx$('#sheet').classList.contains('on') && !app.classList.contains('op');
const beat = () => {
  hbT = 0; const now = performance.now(), T = 60 / S.pace, t = ((now - hb0) / 1000) % T, dt = Math.min(.1, (now - bl) / 1000), dub = Math.min(.3, T * .36), g = (x, w) => x < 0 ? Math.exp(-((x / .045) ** 2)) : Math.exp(-((x / w) ** 2)), full = !heartOn() ? 0 : S.v === 'heart' ? 1 : .7, live = living();
  /* a slow phone gets fewer pixels, not fewer pictures */
  if (F.ready && live && !calm0) { slow = slow * .9 + (now - bl) * .1; if (slow > 62 && F.ss > 1 && ++many > 25) { F.ss = 1; slow = 40; F.size(); } }
  bl = now; if (!live) { hw = 0; F.beat = [0, -99, -99, 0]; F.breath = 0; if (!raf && on) kick(); return; }
  hw += (full - hw) * .12; const still = calm || now - seen > 30000; calm0 = still;
  F.beat = !full ? [0, -99, -99, 0] : still ? [.2, -99, -99, full] : [Math.min(1, g(t - .06, .16) + .62 * g(t - .06 - dub, .2)), (t - .06) * 125, (T < .72 ? t - .06 + T : t - .06 - dub) * 125, hw];
  if (!still) { F.breath = .011 * Math.sin(now / (S.pace > 120 ? 420 : 760)); if (!raf && !p0) F.yaw += .07 * Math.cos(now / 1500) * dt; } if (!raf) F.draw(); if (!still) hbT = setTimeout(() => requestAnimationFrame(beat), 24);
}, pulse = () => { if (hbT) return; hb0 = bl = performance.now(); hbT = 1; beat(); }, wakeUp = () => { seen = performance.now(); if (living()) pulse(); };
document.addEventListener('visibilitychange', () => { if (on) wakeUp(); });
const BEHIND = ['Back', 'Hamstrings', 'Glutes', 'Triceps', 'Calves'], turnTo = b => { spin = 0; const want = b === true ? Math.PI - .3 : b || 0; yawT = want + Math.round((F.yaw - want) / (2 * Math.PI)) * 2 * Math.PI; };
/* what a muscle has left this week, in words */
const left = m => { const t = D.today && day(D.today), p = D.plan[m], n = p - D.dn[m]; if (t && t.exercises.some(e => direct(e, m))) return 'Today'; if (!p) return D.dn[m] ? sets(Math.round(D.dn[m])) : 'Not planned'; return n < .75 ? 'Done' : `${sets(Math.round(n))} to go`; };
/* where every muscle goes: [trained, colored, present, hurts] */
const aim = (o = {}) => {
  const now = D.plan, pl = S.draft ? count(S.draft) : now, L = F.MU.map(() => [0, 0, 1, 0]), set = (m, a, b = 0, z = 1, w = 0) => L[IDX(m)] = [Math.min(1, a), b, z, w], each = f => MUSCLES.forEach(m => set(m, ...f(m))), done = m => .12 + .88 * Math.min(1, D.dn[m] / (now[m] || 1)); F.colB = col(D.today || D.day0); F.flex = [0, 0];
  if (S.v === 'write') each(m => [pl[m] / 16]); else if (S.v === 'build') { F.colB = HOT; each(m => [pl[m] / 18, S.more.includes(m) ? .9 : 0]); }
  else if (S.v === 'mus') { F.colB = HOT; F.flex = [IDX(S.mus), .35]; each(m => [m === S.mus ? 1 : .2, Math.max(0, Math.min(.9, (pl[m] - now[m]) / 5)), m === S.mus ? 1 : .3]); }
  else if (S.v === 'hurt') each(m => [.2, 0, S.hurt.m === m ? 1 : .55, S.hurt.m === m ? .9 : 0]); else if (S.v === 'where') each(() => [.25, 0, .75]);
  else if (S.v === 'plan') { const c = S.day && day(S.day); if (c) { F.colB = col(S.day); const n = count([c]); each(m => { const d = c.exercises.some(e => direct(e, m)); return [d ? 1 : .15, d ? .85 : n[m] ? .3 : 0, d ? 1 : .5]; }); } else each(m => [pl[m] / 16]); }
  else if (S.v === 'time') { const a = at(S.t); each(m => [.12 + .88 * Math.min(1, a.hit(m) / (now[m] || 12))]); }
  else if (S.v === 'root') each(m => [done(m), left(m) === 'Today' ? .8 : 0, S.hint && !S.hint.includes(m) ? .3 : 1]); else each(() => [S.v === 'heart' ? .1 : .45]);
  lT = S.v === 'heart' ? .32 : 1; xT = !heartOn() ? 0 : S.v === 'heart' ? 1 : S.v === 'root' ? .2 : 0;
  tgt = L; fT = facs(shape()); from = { n: F.lv.map(v => v.slice()), f: { ...fT, ...F.f }, y: F.yaw, r: F.room, l: F.light, x: F.xray }; roomT = S.load ? F.room : $('#pan').offsetHeight + 12; t0 = performance.now(); if (o.fast) t0 -= 300; kick();
};

/* ---------- Drawn over the body: the tape, the joints, the names with their lines ---------- */
let spots = {}; const JO = { knee: ['Shin', 'Knee', 'knee'], elbow: ['ForeArm', 'Elbow', 'elbow'], wrist: ['Hand', 'Wrist', 'wrist'], ankle: ['Foot', 'Ankle', 'ankle'], shoulder: ['UpperArm', 'Shoulder', 'shoulder'], hip: ['Thigh', 'Hip', 'hip'], neck: ['Neck', 'Neck', 'neck'], back: ['Spine_Lower', 'Lower back', 'back'] };
const jat = k => !F.J ? [] : k === 'neck' || k === 'back' ? [k === 'back' ? [0, 60, -7] : F.J.Neck] : ['_L', '_R'].map(s => F.J[JO[k][0] + s]);
const over = () => {
  const o = $('#ov'), d = Math.min(2.5, devicePixelRatio || 1), W = F.W, H = F.H; if (o.width !== Math.round(W * d) || o.height !== Math.round(H * d)) { o.width = Math.round(W * d); o.height = Math.round(H * d); } const g = o.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H); spots = {}; g.lineCap = 'round';
  const ring = (j, r, w) => { const q = F.project(...j); g.strokeStyle = HOT; g.lineWidth = w; g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.stroke(); };
  if (S.v === 'body' || S.v === 'mea') {
    TAPE.forEach(([k, , s]) => { const me = S.mea === k, off = S.mea && !me || !me && !D.m[k], p = F.ring(k); if (!p.length) return; const mz = p.reduce((a, q) => a + q[2], 0) / p.length; g.lineWidth = me ? 5 : 3; g.strokeStyle = off ? '#5a554c' : WHITE; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if ((a[2] + b[2]) / 2 < mz) continue; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } spots[k] = Object.assign(p.reduce((b, q) => s === 'l' ? q[0] < b[0] ? q : b : q[0] > b[0] ? q : b), { all: p }); });
    const y = labY(); let nl = 0, nr = 0; TAPE.forEach(([k, , s]) => { const b = $(`#lab [data-m=${k}]`); if (b) b.style.top = (y[k] != null ? y[k] : 40 + (s === 'l' ? nl++ : nr++) * 66) + 'px'; if (S.mea && S.mea !== k || !spots[k]) return; const e = spots[k], x = s === 'l' ? 92 : W - 92; if (s === 'l' ? e[0] - x < 4 : x - e[0] < 4) return; g.strokeStyle = '#8f897d'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y[k]); g.lineTo(s === 'l' ? e[0] - 4 : e[0] + 4, e[1]); g.stroke(); });
  }
  if (S.v === 'root') callouts(g, W);
  if (S.v === 'where') { const back = Math.cos(F.yaw) < 0; Object.keys(JO).forEach(k => { if (k !== 'back' || back) jat(k).forEach(j => ring(j, Math.max(11, W * .036), 2.5)); }); }
  if (S.v === 'hurt' && S.hurt.j) jat(S.hurt.j).forEach(j => ring(j, Math.max(13, W * .045), 4));
};
/* front or back, whichever is seen: a name, what is left of it this week, and a line to the muscle */
const SEEN = { f: [['Delts', 'l'], ['Biceps', 'l'], ['Quads', 'l'], ['Chest', 'r'], ['Core', 'r'], ['Shins', 'r']], b: [['Back', 'l'], ['Glutes', 'l'], ['Calves', 'l'], ['Triceps', 'r'], ['Hamstrings', 'r']] }; SEEN.n = [...SEEN.f, ...SEEN.b]; let cSide = '';
const callouts = (g, W) => {
  const el = $('#words'); if (F.wait) { el.innerHTML = ''; return; } const c = Math.cos(F.yaw), s = F.none ? 'n' : c >= 0 ? 'f' : 'b', a = F.none ? 1 : Math.min(1, Math.max(0, (Math.abs(c) - .45) * 4)), key = s + D.key;
  if (cSide !== key || !el.children.length) { cSide = key; el.innerHTML = SEEN[s].map(([m, d]) => { const t = left(m); return `<button class="${d}" data-a="mu:${m}" data-m="${m}"><b>${SAY(m)}</b><span class="${t === 'Today' ? 'td' : ''}">${t}</span></button>`; }).join(''); }
  el.style.opacity = a; el.style.pointerEvents = a < .3 ? 'none' : ''; if (F.none) return ['l', 'r'].forEach(d => el.querySelectorAll('.' + d).forEach((b, i) => b.style.top = 34 + i * 56 + 'px'));
  ['l', 'r'].forEach(d => { let last = -99; SEEN[s].filter(q => q[1] === d).map(([m]) => { const f = s === 'f' ? 1 : -1; return [m, F.spot(m, (d === 'l' ? -1 : 1) * f, f)]; }).filter(q => q[1]).sort((x, y) => x[1][1] - y[1][1]).forEach(([m, q]) => { const y = Math.max(q[1], last + 52, 26); last = y; const b = el.querySelector(`[data-m=${m}]`); if (!b) return; b.style.top = y + 'px'; const x = d === 'l' ? 20 + b.offsetWidth + 6 : W - 26 - b.offsetWidth; g.globalAlpha = a; g.strokeStyle = left(m) === 'Today' ? col(D.today) : '#8f897d'; g.fillStyle = g.strokeStyle; g.lineWidth = 1.5; if (d === 'l' ? q[0] > x + 6 : q[0] < x - 6) { g.beginPath(); g.moveTo(x, y); g.lineTo(q[0], q[1]); g.stroke(); } g.beginPath(); g.arc(q[0], q[1], 3.5, 0, 7); g.fill(); g.globalAlpha = 1; }); });
};
const labY = () => { const o = {}; ['l', 'r'].forEach(s => { let last = -99; const l = TAPE.filter(m => m[2] === s && spots[m[0]]).map(m => [m[0], spots[m[0]][1]]); if (s === 'r' && l[1]) l[0][1] = Math.min(l[0][1], l[1][1] - 54); l.forEach(q => { q[1] = Math.max(q[1], last + 54, 26); last = q[1]; o[q[0]] = q[1]; }); }); return o; };

/* ---------- Parts ---------- */
const btn = (a, l, c = '') => `<button class="bt ${c}" data-a="${a}">${l}</button>`, two = (...b) => `<div class="two">${b.join('')}</div>`, chips = l => `<div class="ch">${l.join('')}</div>`, chip = (a, l, sel, d) => `<button data-a="${a}" aria-pressed="${!!sel}" ${d ? `style="--d:${d}"` : ''}>${d ? '<i></i>' : ''}${l}</button>`, rngT = v => v < 10 ? 'LOW' : v <= 20 ? 'IN RANGE' : 'HIGH', tg = (t, k) => `<span class="tg ${k ? 'k' : ''}">${t}</span>`;
const row = (l, v, a, sm) => `<${a ? 'button' : 'div'} class="rw" ${a ? `data-a="${esc(a)}"` : ''}><span>${l}${sm ? `<small>${sm}</small>` : ''}</span><b>${v || ''}</b></${a ? 'button' : 'div'}>`, fact = (l, v) => `<div class="fc"><span>${l}</span><b>${v}</b></div>`;
const reps = e => `${e.lo === e.hi ? e.lo : `${e.lo} to ${e.hi}`} reps${musOf(e.name).length ? `, ${SAY(musOf(e.name)[0][0]).toLowerCase()}` : ''}`;
const head = (h, s) => { $('#h').textContent = h; $('#s').textContent = s || ''; };
/* a ruler: slide it, the number ticks in the hand */
const RL = {}, rul = (id, l, v, st, lo, hi, f, set) => { RL[id] = { v, st, lo, hi, f, set }; return `<div class="rl" data-r="${id}" role="slider" tabindex="0" aria-label="${l}" aria-valuemin="${lo}" aria-valuemax="${hi}" aria-valuenow="${v}" aria-valuetext="${f(v)}"><div class="rh"><span>${l}</span><b>${f(v)}</b></div><div class="rt"></div></div>`; };
const setR = (el, v) => { const r = RL[el.dataset.r]; v = r1(Math.max(r.lo, Math.min(r.hi, Math.round(v / r.st) * r.st))); if (v === r.v) return; r.v = v; tap(6); el.querySelector('b').textContent = r.f(v); el.setAttribute('aria-valuenow', v); el.setAttribute('aria-valuetext', r.f(v)); r.set(v); };
const setT = v => { v = Math.max(0, Math.min(D.n - 1, v)); const a = Math.round(S.t); S.t = v; if (Math.round(v) !== a) tap(7); timeHead(); aim({ fast: 1 }); };
let lastF = null; const sheet = h => { const s = $('#sheet'); if (h == null) { app.classList.remove('op'); if (lastF && lastF.isConnected) lastF.focus({ preventScroll: true }); wakeUp(); return; } if (!app.classList.contains('op')) lastF = app.getRootNode().activeElement; s.innerHTML = h; s.scrollTop = 0; app.classList.add('op'); s.focus({ preventScroll: true }); };
let tT, undo = null; const hush = () => { $('#toast').classList.remove('on'); app.classList.remove('ts'); }, toast = (t, un) => { undo = un || null; $('#toast').innerHTML = `<span>${esc(t)}</span>${un ? '<button data-a="undo">Undo</button>' : ''}`; $('#toast').classList.add('on'); app.classList.add('ts'); clearTimeout(tT); tT = setTimeout(hush, un ? 7000 : 4500); };

/* ---------- Views ---------- */
const HEART = '<svg viewBox="0 0 24 24"><path d="M12 20S4 14.700 4 9.200A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.200C20 14.700 12 20 12 20z"/></svg>';
const kcalTxt = (k, p) => [settings.hideCal || !(k > 0) ? '' : `${num(k)} kcal`, p > 0 ? `${p} g protein` : ''].filter(Boolean).join(', ');
const recFor = g => { const p = settings.profile, t = Object.assign({}, p, { goal: g }); settings.profile = t; let r; try { r = recCalc(); } finally { settings.profile = p; } return r; };
const VIEW = {
  root: () => {
    const nm = D.name; head(D.done ? `${nm}, done.` : D.rest ? 'Rest day.' : D.fx ? `${nm}, changed.` : `${nm} today.`, D.fx ? `Today only: ${D.fx.toLowerCase()}.` : F.wait ? 'Getting your body ready.' : D.rest ? `Next is ${nm}.` : F.none ? 'Tap a muscle to see its week.' : 'Tap a muscle. Turn the body.');
    $('#act').innerHTML = (D.done ? '' : '<button data-a="v:where">Something hurts</button>') + (heartOn() ? `<button data-a="v:heart" aria-label="Heart, ${S.pace} beats a minute">${HEART}${S.pace}</button>` : '') + '<button data-a="tour">Show me</button>'; return '';
  },
  where: () => { head('Where does it hurt?', F.none ? 'Pick the closest one.' : 'Tap a ring, or a muscle that is sore.'); return `<div class="ch">${Object.keys(JO).map(k => `<button data-k="${k}">${JO[k][1]}</button>`).join('')}</div>` + (F.none ? `<div class="ch">${MUSCLES.filter(m => m !== 'Shins').map(k => `<button data-k="${k}">${SAY(k)}, sore</button>`).join('')}</div>` : ''); },
  heart: () => { head(`${S.pace} beats a minute`, 'A demo number, until there is a watch.'); return chips([[62, 'At rest'], [96, 'Walking'], [148, 'In a set']].map(q => chip('pace:' + q[0], q[1], S.pace === q[0]))); },
  mus: () => {
    const m = S.mus, v0 = Math.round(D.plan[m]), v = Math.round(count(S.draft || D.days)[m]), ch = S.draft ? diff(D.days, S.draft) : [], l = lastOf(m), b = bestOf(m); head(SAY(m), ch.length ? `${v0} to ${v} sets a week.` : l ? `Trained ${l}.` : 'Not trained yet.'); $('#num b').textContent = v; if (S.load) return null; const g = range(m);
    return (ch.length ? `<div class="chg">${ch.slice(0, 2).map(c => `<div>${esc(c)}</div>`).join('')}${ch.length > 2 ? `<div>and ${ch.length - 2} more</div>` : ''}</div>` : `<div>${fact('This week', `${r1(D.dn[m])} of ${sets(r1(D.plan[m]))}`)}${b ? fact('Best', esc(`${say(b[0])}, ${b[1]}`)) : ''}</div>`) + `<div class="stp"><button class="bt" data-a="step:-1" ${v <= g[0] ? 'disabled' : ''}>Less</button><b>${v}<small>${MAIN7.includes(m) ? rngT(v) : 'sets a week'}</small></b><button class="bt" data-a="step:1" ${v >= g[1] ? 'disabled' : ''}>More</button></div>` + (ch.length ? two(btn('leave', 'Leave it', 'f'), btn('keep', 'Keep it', 'on f')) : two(btn('hurts', m === 'Delts' ? 'It hurts' : 'It is sore', 'f'), btn('exm', 'Its exercises', 'f')));
  },
  hurt: () => {
    const w = S.hurt; head(w.m ? SAY(w.m) : JO[w.j][1], 'How is it today?'); const a = w.m ? [[1, 'A bit'], [2, 'Sore'], [3, 'Very']] : [[1, 'Careful'], [2, 'Aches'], [3, 'Hurts'], [4, 'Sharp']], lv = `<div class="lv" role="group" aria-label="How bad">${a.map(([k, n]) => `<button data-a="lv:${k}" aria-pressed="${S.lv === k}">${n}</button>`).join('')}</div>`;
    if (S.lv === 4) return lv + `<div class="chg">No workout for it today. Rest, and see a doctor if it is swollen, numb or will not carry you.</div>` + btn('done', 'All right', 'on');
    if (D.done) return lv + `<div class="chg">Today is finished. Tell it again before your next workout, and that one gets easier.</div>` + btn('done', 'Good', 'on');
    const P = SX.hurt.plan(w.m ? { t: 'sore', v: w.m, lv: S.lv } : { t: 'pain', v: w.j, n: w.t, lv: S.lv }), c = P.filter(x => !/SAME|DONE|KEPT/.test(x.tag));
    return lv + (c.length ? `<div class="lst">${c.map(x => `<div class="ex"><span>${esc(say(x.b.n))}<small>${esc(x.sw ? `${say(x.l.n)} instead` : x.why)}</small></span>${tg(x.tag)}</div>`).join('')}</div>` + two(btn('done', 'Leave it', 'f'), btn('ease', 'Use for today', 'on f')) : `<div class="chg">${esc(D.name)} does not load it. Nothing changes.</div>` + btn('done', 'Good', 'on'));
  },
  plan: () => { const d = S.day && day(S.day); head(d ? d.name : `${D.days.length} days, ${sets(setsN(D.days))}.`, d ? `${d.exercises.length} exercises, about ${mins(d)} minutes.` : 'Tap a day to see what it trains.'); return chips(D.days.map(q => chip('day:' + q.key, esc(q.name), S.day === q.key, col(q.key)))) + two(btn('list', 'Exercises', 'f'), btn('pg:mywk', 'My week', 'f'), btn('new', 'New', 'f')); },
  time: () => { const end = two(btn('pg:review', 'Summary', 'f'), btn('pg:cal', 'Calendar', 'f')); if (D.n < 2) { head('Your first week.', 'From next week you can slide back in time here.'); return end; } timeHead(); return `<div id="lf"></div><div class="tl" role="slider" tabindex="0" aria-label="Weeks" aria-valuemin="0" aria-valuemax="${D.n - 1}" style="--p:${S.t / (D.n - 1) * 100}"><i>${Array.from({ length: D.n }, () => '<u></u>').join('')}</i></div><div class="tb"><span>${esc(fday(wkMon(0)))}</span><span>Now</span></div>` + end; },
  body: () => { const n = TAPE.filter(([k]) => D.m[k]).length; head(D.w ? kg(D.w) : 'Your body', F.none ? 'Tap a number to change it.' : n ? 'Pull a ring, or tap its number.' : 'Tap Add when you have a tape.'); return chips([['weight', 'Weight'], ['sleep', 'Sleep'], ['steps', 'Steps'], ['photos', 'Photos'], ['checkin', 'Check-in']].map(([p, l]) => chip('pg:' + p, l))); },
  mea: () => { meaHead(); const inch = UL() === 'in'; return rul('m', tape(S.mea)[1], r1(dl(S.val)), .5, inch ? 7 : 20, inch ? 80 : 200, v => `${v} ${UL()}`, v => setMea(fl(v))) + two(btn('mno', 'Cancel', 'f'), btn('mok', 'Save', 'on f')); },
  goal: () => { goalHead(); const g = S.goal, lb = UW() === 'lb'; return chips(Object.keys(GOALS).map(k => chip('g:' + k, GOALS[k], g.goal === k))) + (/gain|lose/.test(g.goal) ? rul('gw', 'Goal weight', r1(dw(g.w)), .5, lb ? 66 : 30, lb ? 440 : 200, v => `${v} ${UW()}`, x => { g.w = fw(x); goalHead(); }) : '') + two(btn('pg:targets', 'Food and me', 'f'), btn('gok', 'Save', 'on f')); },
  build: () => { const o = S.opt; S.draft = buildPlan({ ...o, more: S.more }); const g = (k, n, l) => `<div class="ch"><span class="lb">${n}</span>${l.map(([v, x]) => chip(`o:${k}:${v}`, x, o[k] == v)).join('')}</div>`; head('What do you want more of?', `${S.more.length ? S.more.map(SAY).join(' and ') + ' first. ' : F.none ? '' : 'Tap up to two muscles. '}${setsN(S.draft)} sets a week.`); return `<div class="pick">${F.none ? `<div class="ch">${MUSCLES.filter(m => m !== 'Shins').map(m => chip('mu:' + m, SAY(m), S.more.includes(m))).join('')}</div>` : ''}${g('days', 'Days', [2, 3, 4, 5, 6].map(v => [v, v])) + g('min', 'Minutes', [30, 45, 60, 75].map(v => [v, v])) + g('gear', 'With', [['gym', 'Gym'], ['bells', 'Dumbbells'], ['home', 'Home']])}</div>` + two(btn('back', 'Cancel', 'f'), btn('use', 'See it', 'on f')); }
};
const paint = o => {
  if (!ready) return; con.classList.toggle('root', S.v === 'root'); con.classList.toggle('load', S.load); cSide = ''; $('#words').innerHTML = ''; $('#act').innerHTML = ''; if (S.tour != null) { S.tour = null; tourUI(); }
  $('#lab').innerHTML = S.v === 'body' || S.v === 'mea' ? TAPE.filter(m => !S.mea || S.mea === m[0]).map(([k, l, s]) => { const v = S.v === 'mea' ? S.val : D.m[k]; return `<button class="${s}" data-a="mea:${k}" data-m="${k}" aria-pressed="${S.mea === k}"><span>${l}</span><b class="${v ? '' : 'ad'}">${v ? r1(dl(v)) : 'Add'}</b></button>`; }).join('') : '';
  const st = $('#strip'); if (S.v === 'write') writeUI(); else { const h = VIEW[S.v](); if (h != null) st.innerHTML = h; } if (S.v === 'time' && D.n > 1) timeHead();
  const c = S.v === 'plan' && st.querySelector('.ch [aria-pressed=true]'); if (c) { const w = c.parentNode; w.scrollLeft = c.offsetLeft - (w.clientWidth - c.offsetWidth) / 2; } aim(o); if (living()) wakeUp();
};
const timeHead = () => {
  const k = Math.round(S.t), a = at(k), n = D.n - 1 - k, l = $('#lf'), t = $('.tl'); head(n ? n === 1 ? 'Last week' : `${n} weeks ago` : 'Now', [a.w ? kg(a.w) : '', ...[['waist', 'waist'], ['arm', 'arm']].map(([m, s]) => a.m[m] ? `${s} ${cm(a.m[m])}` : '')].filter(Boolean).join(', ') || 'No weight or tape yet.'); if (!l || !t) return;
  l.innerHTML = lifts().map(q => { const up = r1(dw(q.v[k]) - dw(q.v[0])); return fact(esc(say(q.n)), `${kg(q.v[k])}${n || Math.abs(up) < .05 ? '' : up > 0 ? `, up ${up}` : `, down ${-up}`}`); }).join('') || fact('Your lifts', 'show here after three workouts'); t.style.setProperty('--p', S.t / (D.n - 1) * 100); t.setAttribute('aria-valuenow', k); t.setAttribute('aria-valuetext', $('#h').textContent); t.querySelectorAll('u').forEach((u, i) => u.className = i <= S.t + .3 ? 'k' : '');
};
const goalHead = () => { const g = S.goal, a = Math.abs(r1(dw(g.w) - dw(D.w))), r = g.goal && g.goal !== g.was ? recFor(g.goal) : null, t = r ? r.err ? 'Fill in Food and me for your numbers.' : `Changes your day to ${kcalTxt(r.vals.calories, r.vals.protein)}.` : kcalTxt(settings.goals.calories, settings.goals.protein) ? `${kcalTxt(settings.goals.calories, settings.goals.protein)} a day.` : ''; head(!g.goal ? 'What do you want?' : /gain|lose/.test(g.goal) ? !D.w ? GOALS[g.goal] + '.' : a ? `${a} ${UW()} to go.` : 'You are there.' : GOALS[g.goal] + '.', t); };
const meaHead = () => { const l = D.md[S.mea], q = l.length ? r1(dl(S.val) - dl(l[0][1])) : 0; head(`${tape(S.mea)[1]}, ${cm(S.val)}`, !l.length ? 'Your first time. Same spot every time.' : Math.abs(q) < .1 ? `The same as on ${fday(l[0][0])}.` : `${q > 0 ? 'Up' : 'Down'} ${Math.abs(q)} ${UL()} since ${fday(l[0][0])}.`); };
const setMea = v => { S.val = v; const b = $('#lab b'); if (b) { b.textContent = r1(dl(v)); b.className = ''; } meaHead(); F.f = facs(shape()); fT = null; kick(); };
let RG = {}; const range = m => RG[m] = RG[m] || [0, 30].map(w => Math.round(count(setMuscle(D.days, m, w))[m])), setMus = x => { S.draft = setMuscle(D.days, S.mus, x); if (!diff(D.days, S.draft).length) S.draft = null; };
const writeUI = () => { if (!$('#write')) { $('#strip').innerHTML = `<textarea id="write" aria-label="Your program" placeholder="Push&#10;Bench press 4 x 8-10&#10;Lateral raise 3 x 15&#10;&#10;Pull&#10;Barbell row 4 x 8">${esc(S.text)}</textarea>` + two(btn('paste', 'Paste', 'f'), btn('photo', 'Photo', 'f'), btn('use', 'Next', 'on f')); $('#write').addEventListener('input', e => { S.text = e.target.value; readIt(); }); } readIt(); };
const readIt = () => { const r = readPlan(S.text), n = sum(r.days.map(d => d.exercises.length)), q = r.miss.length ? `No sets found for: ${r.miss.slice(0, 2).join(', ')}${r.miss.length > 2 ? ` and ${r.miss.length - 2} more` : ''}` : r.ask.length ? `Not sure about ${r.ask.length}: ${r.ask[0]}` : 'Every line understood.'; S.draft = r.days; S.asks = r.ask; n ? head(`${r.days.length} ${r.days.length > 1 ? 'days' : 'day'}, ${n} ${n > 1 ? 'exercises' : 'exercise'}.`, q) : head('Write it like a note.', r.miss.length && !/^\S+$/.test(S.text.trim()) ? q : 'Or paste one. A day, then its exercises.'); $('[data-a=use]').disabled = !n; aim(); };
/* four short steps, the first time and with Show me */
const tourUI = () => {
  const e = $('#tour'), rc = q => { const b = $(q); return b && b.getBoundingClientRect(); }, L = [...F.none ? [] : [['Tap a muscle', 'See its week, and change how much it trains.', () => rc('#words [data-m=Chest]') || rc('#words button')]], ...D.done ? [] : [['Something hurts?', "Say where, and today's workout gets easier.", () => rc('#act button')]], ['Or just say it', 'More back. Waist 83. My knee hurts.', () => rc('#box')], ['The rest is here', 'Your program, progress, body and goal. Settings are at the top.', () => rc('#tabs')]], q = S.tour == null || S.v !== 'root' ? null : L[S.tour], r = q && q[2](), A = app.getBoundingClientRect();
  if (!r) { S.tour = null; e.innerHTML = ''; e.className = ''; return; } const top = r.top - A.top, lo = top > A.height * .55; e.className = 'on'; e.innerHTML = `<i style="left:${r.left - A.left - 8}px;top:${top - 6}px;width:${r.width + 16}px;height:${r.height + 12}px"></i><div style="${lo ? `bottom:${A.height - top + 18}px` : `top:${top + r.height + 18}px`}"><b>${q[0]}</b><p>${q[1]}</p><div class="two"><button class="bt" data-a="tx">Skip</button><button class="bt on f" data-a="tn">${S.tour === L.length - 1 ? 'Got it' : 'Next'}</button></div></div>`; seen = performance.now();
};

/* ---------- Sheets: the exercises, a new program ---------- */
const exR = (e, i, j) => i == null ? row(esc(say(e.name)), musOf(e.name).length ? sets(e.sets) : tg('CHECK', 1), '', reps(e)) : `<div class="rw"><button class="nm" data-a="pe:${i}:${j}">${esc(say(e.name))}<small>${reps(e)}</small></button><span class="st"><button data-a="st:${i}:${j}:-1" aria-label="One set less" ${e.sets < 2 ? 'disabled' : ''}>−</button><b>${e.sets}</b><button data-a="st:${i}:${j}:1" aria-label="One set more" ${e.sets > 9 ? 'disabled' : ''}>+</button></span></div>`;
const list = () => {
  const m = S.v === 'mus' && S.mus, y = app.classList.contains('op') ? $('#sheet').scrollTop : 0, one = !m && S.day;
  sheet(`<h2>${m ? SAY(m) : one ? esc(day(S.day).name) : 'Exercises'}</h2><p>Plus and minus change the sets. Tap a name for reps, rest or to remove it.</p>` + D.days.map((d, i) => { const l = d.exercises.map((e, j) => [e, j]).filter(([e]) => !m || direct(e, m)); return one && d.key !== S.day || !l.length ? '' : `<h3>${esc(d.name)}</h3>` + l.map(([e, j]) => exR(e, i, j)).join(''); }).join('') + (m ? row('Every exercise you did for it', '', 'pg:mex:' + m) : '<h3>More</h3>' + row('Edit the days', '', 'pg:prog', 'Names, order, add an exercise, length of the program') + row('All exercises and their history', '', 'pg:exs')) + (m || one ? '' : `<h3>Muscles, sets a week</h3>` + MUSCLES.map(q => { const v = D.plan[q]; return `<button class="mb" data-a="mfl:${q}"><span>${SAY(q)}</span><i><u style="width:${Math.min(100, v / 26 * 100)}%"></u></i><b>${r1(v)}</b></button>`; }).join('')) + btn('shut', 'Done', 'on')); $('#sheet').scrollTop = y;
};
const newSheet = () => { const o = settings.progOld; sheet(`<h2>New program</h2><p>Your history stays, and the program you have now is kept.</p>${row('I have one', '', 'mode:write', 'Write it, paste it or take a photo')}${row('Build one with me', '', 'mode:build', 'Say the days, the time and the muscles you want more of')}${o && o.days ? row('Back to the last one', '', 'old', `${o.days.length} days, ${sets(setsN(o.days))}`) : ''}${btn('shut', 'Close')}`); };
const check = () => { const c = count(S.draft), l = MAIN7.filter(m => c[m] < 8), un = S.v === 'write' ? S.asks : []; sheet(`<h2>${S.draft.length} ${S.draft.length > 1 ? 'days' : 'day'}, ${sets(setsN(S.draft))}.</h2><p>${un.length ? 'Marked CHECK: the app does not know what it trains. You can still use it. ' : ''}${l.length ? `Light on ${l.map(SAY).join(', ').toLowerCase()}.` : 'All seven big muscles get 8 sets or more.'}</p>${btn('take', 'Use it from the next workout', 'on')}${btn('shut', 'Change something')}${S.draft.map(d => `<h3>${esc(d.name)}</h3>` + d.exercises.map(e => exR(e)).join('')).join('')}`); };

/* ---------- Saving ---------- */
/* the program and everything that hangs on it, so one tap brings it all back */
const KEEP = ['prog', 'progOld', 'wplan', 'tdays', 'override'], snap = () => { const o = {}; KEEP.forEach(k => { o[k] = settings[k] == null ? settings[k] : cloneJ(settings[k]); }); return () => { KEEP.forEach(k => { if (o[k] === undefined) delete settings[k]; else settings[k] = o[k]; }); applied(settings.prog || PROG_ORIG); }; };
const applied = p => { saveSettings(); applyProg(p); pdraft = null; if (!active) SX.pick = null; render(); fresh(1); };
const saveProg = (days, weeks) => { days = cloneJ(days); days.forEach(d => { d.exercises.forEach(e => { if (!e.id) { e.id = 'x' + uid(); if (wlNW(e.name)) e.noWeight = true; } }); pairsOk(d.exercises); }); settings.prog = { weeks: weeks || P.weeks, days }; applied(settings.prog); };
const good = () => tap([12, 40, 20]);
const take = () => {
  const un = snap(), id = Date.now().toString(36), days = cloneJ(S.draft).map((d, i) => ({ ...d, key: 'n' + id + i, name: d.name.replace(/^(mon|tues|wednes|thurs|fri|satur|sun)day\W+(?=\w)/i, ''), blurb: '' })), n = Math.min(7, days.length), sp = { 1: [4], 2: [1, 4], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] }[n];
  settings.progOld = Object.assign(cloneJ(PROG_NOW()), { wplan: SX.plan() }); settings.override = null; settings.wplan = Array.from({ length: 7 }, (_, i) => sp.includes(i) ? days[sp.indexOf(i)].key : null); settings.tdays = settings.wplan.map((k, i) => k ? (i + 1) % 7 : -1).filter(x => x >= 0).sort(); saveProg(days); sheet(); good(); track('a:newprog'); to('root'); toast('Your new program is in.', un);
};

/* ---------- Moving around ---------- */
const clear = () => { S.mus = S.draft = S.mea = S.hint = S.hurt = S.day = S.goal = null; S.load = false; S.more = []; S.t = D.n - 1; };
const to = v => { clear(); if (v !== 'write') S.text = ''; S.v = v; if (v === 'goal') { const p = settings.profile || {}; S.goal = { goal: p.goal || '', was: p.goal || '', w: settings.goals.weight || D.w || 75 }; } if (v === 'heart') tap([14, 150, 9]); else S.pace = 62; if (/^(body|time|root|heart)$/.test(v)) turnTo(v === 'time' ? -.5 : 0); track('v:con-' + v); paint(); };
const back = () => {
  if (S.tour != null) return ACT.tx(); if (app.classList.contains('op')) return sheet(); if (S.v === 'root') return shut(); if (S.v === 'mea') return to('body'); if (S.v === 'write' || S.v === 'build') return to('plan'); if (S.v === 'hurt' && S.hurt.ask) return to('where'); if (S.v === 'hurt' && S.hurt.from) { const m = S.hurt.from; clear(); S.v = 'root'; return focusM(m); } if (S.v === 'plan' && S.day) { S.day = null; return paint(); } to('root');
};
const focusM = m => { if (S.v === 'build') { S.more = S.more.includes(m) ? S.more.filter(x => x !== m) : [...S.more, m].slice(-2); tap(12); return paint(); } if (S.v === 'where') { if (m === 'Shins') m = 'Calves'; clear(); S.v = 'mus'; S.mus = m; ACT.hurts(); S.hurt.ask = 1; return turnTo(BEHIND.includes(m)); } if (!/^(root|mus|plan)$/.test(S.v) || S.mus === m) return; clear(); S.v = 'mus'; S.mus = m; tap(12); turnTo(BEHIND.includes(m) || (m === 'Delts' ? -.5 : 0)); paint(); };
const hurtJ = (j, lv) => { const ask = S.v === 'where'; clear(); S.v = 'hurt'; S.lv = lv || 2; S.hurt = { j, t: JO[j][2], ask }; tap(12); turnTo(j === 'back'); paint(); };
const page = p => { sheet(); SX.go(p); };
const ACT = {
  mu: m => focusM(m), done: () => to('root'), back, v: to, pg: (...p) => page(p.join(':')), shut: () => { sheet(); paint(); }, undo: () => { const u = undo; undo = null; hush(); if (u) { u(); to(S.v === 'body' ? 'body' : 'root'); } },
  tour: () => { S.tour = 0; tourUI(); }, tn: () => { S.tour++; tourUI(); }, tx: () => { S.tour = null; tourUI(); },
  step: d => { const m = S.mus, v = Math.round(count(S.draft || D.days)[m]), g = range(m); tap(d > 0 ? 14 : 7); setMus(Math.max(g[0], Math.min(g[1], v + +d))); paint({ fast: 1 }); }, leave: () => { S.draft = null; paint(); }, keep: () => { const m = S.mus, n = Math.round(count(S.draft)[m]), un = snap(); saveProg(S.draft); good(); track('a:con-sets'); to('root'); toast(`${SAY(m)}: ${n} sets a week`, un); }, exm: list, list,
  hurts: () => { const m = S.mus; clear(); S.v = 'hurt'; S.lv = 2; S.hurt = m === 'Delts' ? { j: 'shoulder', t: 'shoulder', from: m } : { m: m === 'Shins' ? 'Calves' : m, from: m }; paint(); }, lv: k => { S.lv = +k; tap(8); paint({ fast: 1 }); }, ease: () => { track('a:con-hurt'); shut(1); SX.hurt.use(); },
  pace: n => { S.pace = +n; hb0 = performance.now(); tap([14, 120, 9]); paint(); }, day: k => { S.day = S.day === k ? null : k; if (S.day) { const c = count([day(k)]); turnTo(c.Back + c.Hamstrings > c.Chest + c.Quads); } paint(); }, new: newSheet,
  st: (i, j, d) => { const l = cloneJ(D.days), e = l[i].exercises[j], n = Math.max(1, Math.min(10, e.sets + +d)); if (n === e.sets) return; e.sets = n; tap(8); saveProg(l); list(); }, pe: (i, j) => { SX.S.pe = i + ':' + j; page('pday:' + i); }, mfl: m => { sheet(); clear(); S.v = 'plan'; focusM(m); },
  mode: m => { sheet(); clear(); S.v = m; if (m === 'write') $('#strip').innerHTML = ''; paint(); }, old: () => { const o = settings.progOld, un = snap(); if (!o) return; settings.progOld = Object.assign(cloneJ(PROG_NOW()), { wplan: SX.plan() }); if (o.wplan) { settings.wplan = o.wplan; settings.tdays = o.wplan.map((k, i) => k ? (i + 1) % 7 : -1).filter(x => x >= 0).sort(); } settings.override = null; saveProg(o.days, o.weeks); sheet(); good(); to('plan'); toast('Your last program is back.', un); },
  paste: async () => { const w = $('#write'); let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) {} if (!t.trim()) { w.focus(); return toast('Hold a finger on the box and tap Paste.'); } S.text = w.value = (S.text.trim() ? S.text.trim() + '\n' : '') + t; readIt(); },
  photo: () => SX.consent(() => SX.pickFile('image/*', async f => { head('Reading the photo.', 'This takes a few seconds.'); const l = await aiImage(f, 'This is a photo or screenshot of a gym program. Copy it as lines. For each training day one line with only its name, then one line per exercise in exactly this form: "Exercise name 4 x 8-10, 90 sec". Use the sets, reps and rest that are written. If the reps are missing write 10, if the sets are missing write 3, if the rest is missing leave it out. Do not add exercises that are not on it. Return an empty list if it is not a program.', { type: 'ARRAY', items: { type: 'STRING' } }, x => Array.isArray(x)), w = $('#write'); if (!w || S.v !== 'write') return; if (!l || !l.length) { readIt(); return toast(l ? 'No program found on that photo.' : 'Could not read it. Check your connection and key.'); } S.text = w.value = l.join('\n'); readIt(); toast('Read. Check it before you use it.'); })),
  use: check, o: (k, v) => { S.opt[k] = isNaN(v) ? v : +v; tap(8); paint(); }, take,
  mea: k => { if (S.mea === k) return; S.v = 'mea'; S.mea = k; S.val = D.m[k] || REF[k] * D.h / 180 / (D.f ? WOM[k] : 1); paint(); }, mno: () => to('body'),
  mok: () => { const k = S.mea, v = S.val, m = monday(), was = meas[m] ? { ...meas[m] } : null; meas[m] = Object.assign({}, meas[m], { [k]: Math.round(v * 100) / 100 }); saveMeas(); track('a:meas-in'); good(); load(); to('body'); toast(`${tape(k)[1]}: ${cm(v)}`, () => { if (was) meas[m] = was; else delete meas[m]; saveMeas(); load(); }); },
  g: k => { const g = S.goal; g.goal = k; if (D.w) g.w = k === 'lose' ? g.w < D.w ? g.w : Math.round(D.w * .94) : k === 'gain' ? g.w > D.w ? g.w : Math.round(D.w * 1.05) : g.w; tap(12); paint(); },
  gok: () => { const g = S.goal; if (!g.goal) return toast('Pick one first.'); const o = { profile: settings.profile && { ...settings.profile }, goals: { ...settings.goals } }, r = g.goal !== g.was ? recFor(g.goal) : null, G = settings.goals; settings.profile = Object.assign({}, settings.profile, { goal: g.goal }); if (/gain|lose/.test(g.goal)) G.weight = Math.round(g.w * 100) / 100; if (r && !r.err) ['calories', 'protein', 'carbs', 'fat', 'fiber'].forEach(k => { if (G[k] > 0 || k === 'protein') G[k] = r.vals[k]; }); if (r && !r.err) { delete G.fatLo; delete G.fatHi; } saveSettings(); good(); track('a:con-goal'); render(); load(); to('root'); toast(`Goal: ${GOALS[g.goal].toLowerCase()}`, () => { if (o.profile) settings.profile = o.profile; else delete settings.profile; settings.goals = o.goals; saveSettings(); render(); load(); }); },
  mic: () => SX.listen('Listening', tell, () => $('#ask').focus())
};

/* ---------- The one line. Program, body and goal are read here, everything else goes to the text box of Stack ---------- */
const NAMES = [[/\b(chest|pecs?)\b/, 'Chest'], [/\b(back|lats?)\b/, 'Back'], [/\b(quads?|front thighs?)\b/, 'Quads'], [/\b(hamstrings?|back thighs?)\b/, 'Hamstrings'], [/\b(glutes?|butt)\b/, 'Glutes'], [/\b(shoulders?|delts?)\b/, 'Delts'], [/\bbiceps?\b/, 'Biceps'], [/\btriceps?\b/, 'Triceps'], [/\b(calf|calves)\b/, 'Calves'], [/\b(abs|core)\b/, 'Core'], [/\bshins?\b/, 'Shins']], musIn = t => { const m = /\blegs?\b/.test(t) ? ['Quads', 'Hamstrings'] : /\barms?\b/.test(t) ? ['Biceps', 'Triceps'] : null; if (m) return m; const h = [...NAMES].reverse().find(([r]) => r.test(t)); return h ? [h[1]] : null; };
const tell = q => {
  const t = q.toLowerCase().trim().replace(/[.!?]+$/, ''), ms = musIn(t), sw = t.match(/^(?:swap|replace|change)\s+(?:the |my )?(.+?)\s+(?:with|to|for|by)\s+(.+)$/), me = t.match(/^(?:my )?(shoulders?|arms?|thighs?|chest|waist|hips?)(?: is| are| now|:| =)*\s+(\d+(?:[.,]\d+)?)\s*(cm|in|inch|inches)?$/); clear(); S.v = 'root';
  if (sw) { const hit = D.days.flatMap(d => d.exercises.filter(e => e.name.toLowerCase().includes(sw[1]))); if (hit.length) { const nm = SX.names().find(n => n.toLowerCase() === sw[2]) || sw[2].replace(/\b[a-z]/g, c => c.toUpperCase()), un = snap(), old = hit[0].name; saveProg(D.days.map(d => ({ ...d, exercises: d.exercises.map(e => e.name === old ? { name: nm, sets: e.sets, lo: e.lo, hi: e.hi, rest: e.rest, pair: e.pair } : e) }))); paint(); toast(`${say(old)} is now ${mid(nm)}, in your program.`, un); if (!SX.classify(nm) && !(settings.exKind || {})[nm] && SX.askKind) SX.askKind(nm); return; } }
  if (me) { const k = TAPE.find(([k]) => me[1].startsWith(k.replace(/s$/, '')))[0], n = parseFloat(me[2].replace(',', '.')), v = /^in/.test(me[3] || '') ? n * 2.54 : me[3] ? n : fl(n); if (v >= 15 && v <= 220) { S.v = 'mea'; S.mea = k; S.val = v; return ACT.mok(); } }
  const f = SX.read(q).got, p = f.length === 1 && f[0], j = p && p.t === 'pain' && JO[p.v]; if (j) return hurtJ(p.v, p.lv); if (p && p.t === 'sore' && MUSCLES.includes(p.v)) { S.mus = p.v; ACT.hurts(); S.lv = p.lv; return paint(); }
  if (!f.length || p && /add|skip/.test(p.t)) {
    if (/^(import|paste|write)\b|my own (program|plan)|\bmy trainer\b/.test(t)) return ACT.mode('write');
    const dy = t.match(/\b([2-6]) ?days?\b/); if (/\b(build|make|new|another|change)\b.*\b(program|plan|split)\b/.test(t) || dy && /\bdays? a week\b|\bprogram\b|\bplan\b|\bsplit\b|^[2-6] days?$/.test(t)) { ACT.mode('build'); if (dy) S.opt.days = +dy[1]; if (/dumbbell/.test(t)) S.opt.gear = 'bells'; if (/\bhome\b/.test(t)) S.opt.gear = 'home'; if (ms) S.more = ms; return paint(); }
    const dir = /\b(more|focus|grow|bigger|extra|add)\b/.test(t) ? 4 : /\b(less|fewer)\b/.test(t) ? -4 : 0; if (dir && ms && t.split(/\s+/).length < 8 && !/today/.test(t)) { let dr = D.days; ms.forEach(m => { dr = setMuscle(dr, m, Math.max(0, Math.round(count(dr)[m]) + dir)); }); S.v = 'root'; focusM(ms[0]); S.draft = diff(D.days, dr).length ? dr : null; return paint(); }
    const g = /\b(lose|losing) (weight|fat)\b|\bfat loss\b|^(i want to )?(start )?(a )?cut(ting)?$/.test(t) ? 'lose' : /\b(gain|build) (weight|muscle)\b|\bmuscle gain\b|^(i want to )?(start )?(a )?bulk(ing)?$/.test(t) ? 'gain' : /^maintain/.test(t) ? 'maintain' : ''; if (g) { to('goal'); return ACT.g(g); }
    if (ms && /^(my )?[a-z]+( thighs?)?$/.test(t)) return focusM(ms[0]); if (/^(progress|how am i doing)$/.test(t)) return to('time'); if (/^(program|my program|exercises)$/.test(t)) return to('plan'); if (/^(body|measurements)$/.test(t)) return to('body'); if (/^(goal|my goal)$/.test(t)) return to('goal'); if (/^(heart|pulse)$/.test(t) && heartOn()) return to('heart');
  }
  paint(); SX.tell(q);
};

/* ---------- The body in your hand ---------- */
/* sideways turns it, a tap asks a muscle or a joint, up or down on a muscle is the shortcut for more or less, a ring is pulled */
function hand(c) {
  let p = null; const ringAt = (x, y) => { let b = null, d = 26; if (S.v === 'body' || S.v === 'mea') Object.keys(spots).forEach(k => { if (!S.mea || S.mea === k) spots[k].all.forEach(q => { const h = Math.hypot(q[0] - x, q[1] - y); if (h < d) { d = h; b = k; } }); }); return b; };
  const jointAt = (x, y, m) => { if (!/^(root|mus|where)$/.test(S.v)) return null; const w = S.v === 'where'; let b = null, d = 1e3; ['knee', 'elbow', 'wrist', 'ankle', 'neck', ...(w ? ['shoulder', 'hip', 'back'] : [])].forEach(k => jat(k).forEach(j => { const q = F.project(...j), h = Math.hypot(q[0] - x, q[1] - y); if (h < (w ? 34 : m ? 11 : 30) && h < d) { d = h; b = k; } })); return b; };
  c.addEventListener('pointerdown', e => { const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = F.pick(x, y); p = { x: e.clientX, y: e.clientY, l: e.clientX, t: e.timeStamp, v: 0, do: '', h, m: h && h.m, ring: ringAt(x, y), j: jointAt(x, y, h && h.m), side: x < F.W / 2 ? -1 : 1 }; spin = 0; yawT = null; p0 = 1; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => {
    if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (!p.do) { if (Math.hypot(dx, dy) < 9) return; if (p.ring && Math.abs(dx) > Math.abs(dy)) { p.do = 'ring'; ACT.mea(p.ring); p.v0 = S.val; p.x = e.clientX; } else if (p.m && (S.v === 'root' || S.v === 'mus' && S.mus === p.m) && Math.abs(dy) > Math.abs(dx) * 1.2) { p.do = 'load'; if (S.v !== 'mus') { clear(); S.v = 'mus'; S.mus = p.m; } S.load = true; p.y = e.clientY; p.v0 = p.was = Math.round(count(S.draft || D.days)[p.m]); p.g = range(p.m); tap(12); return paint(); } else { p.do = 'turn'; p.l = e.clientX; } }
    if (p.do === 'turn') { const d = e.clientX - p.l; F.yaw += d * .0125; p.v = d * .0125; p.l = e.clientX; p.t = e.timeStamp; return kick(); }
    if (p.do === 'ring') { const v = Math.max(15, Math.min(200, Math.round((p.v0 + (e.clientX - p.x) * p.side / 7 * .5) * 2) / 2)); if (v !== S.val) { tap(6); setMea(v); } return; }
    const v = Math.max(p.g[0], Math.min(p.g[1], Math.round(p.v0 - (e.clientY - p.y) / 13))); if (v !== p.was) { tap(v > p.was ? 14 : 7); p.was = v; setMus(v); VIEW.mus(); aim({ fast: 1 }); }
  });
  const up = e => { p0 = 0; if (!p) return; const q = p; p = null; if (!q.do) { if (e.type === 'pointercancel') return; if (q.ring) { if (S.mea !== q.ring) { tap(12); ACT.mea(q.ring); } } else if (q.j && S.v !== 'build') hurtJ(q.j); else if (q.m) focusM(q.m); else if (S.v === 'mus' && !q.h && !S.draft) back(); return; } if (q.do === 'load') { S.load = false; return S.draft ? paint() : back(); } if (q.do === 'ring') return paint(); if (!calm && e.timeStamp - q.t < 60) { spin = Math.max(-.16, Math.min(.16, q.v)); kick(); } };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
}

/* ---------- Building it, once ---------- */
const I = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
function build() {
  const h = document.createElement('div'); h.id = 'conh'; sx$('#pgs').before(h); const r = h.attachShadow({ mode: 'open' });
  r.innerHTML = `<link rel="stylesheet" href="stack-console.css?v=${VERSION}"><div id="app"><section id="con" class="off" aria-label="You">
<header><button class="ic" id="bk" aria-label="Back">${I('M15 5l-7 7 7 7')}</button><div class="hd"><h1 id="h" aria-live="polite"></h1><p id="s"></p></div><button class="ic" id="gear" aria-label="Settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg></button></header>
<div id="stage"><canvas id="fig" role="img" aria-label="Your body. Slide sideways to turn it. Tap a muscle or a joint."></canvas><canvas id="ov" aria-hidden="true"></canvas><div id="lab"></div><div id="words"></div><div id="num" aria-hidden="true"><b></b><span>sets a week</span></div><div id="keys"></div>
<div id="pan"><section id="strip"></section><div id="act"></div><form id="box"><input id="ask" autocomplete="off" enterkeyhint="send" aria-label="Type a change" placeholder="Type a change"><button type="button" data-a="mic" class="mic" aria-label="Say it"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg></button><button type="submit" class="snd" aria-label="Send">${I('M12 19V5M5.5 11.5 12 5l6.5 6.5')}</button></form>
<nav id="tabs" aria-label="More about you"><button data-a="v:plan">${I('M4 9v6M7 6.5v11M17 6.5v11M20 9v6M7 12h10')}Program</button><button data-a="v:time">${I('M4 18l5-6 4 3 7-9M20 6h-4.5M20 6v4.5')}Progress</button><button data-a="v:body">${I('M4 8h16v8H4zM8 8v3M12 8v4M16 8v3')}Body</button><button data-a="v:goal">${I('M6 21V4M6 5h11l-2.5 3.5L17 12H6')}Goal</button></nav></div></div>
</section><div id="tour"></div><div id="toast" role="status"></div><div id="veil"></div><div id="sheet" role="dialog" aria-modal="true" aria-label="Choices" tabindex="-1"></div></div>`;
  $ = s => r.querySelector(s); app = $('#app'); con = $('#con'); SX.con.host = h; h.inert = true;
  app.addEventListener('pointerdown', e => {
    wakeUp(); const el = e.target.closest('.rl,.tl'); if (!el) return; el.setPointerCapture(e.pointerId); let mv, end;
    if (el.matches('.rl')) { const x0 = e.clientX, q = RL[el.dataset.r], v0 = q.v, t = el.querySelector('.rt'); mv = m => { const d = m.clientX - x0; setR(el, v0 - d / 11 * q.st); t.style.setProperty('--o', Math.max(-(q.hi - v0) / q.st * 11, Math.min((v0 - q.lo) / q.st * 11, d)) + 'px'); }; end = () => t.style.setProperty('--o', '0px'); }
    else { mv = m => { const b = el.getBoundingClientRect(); setT((m.clientX - b.left) / b.width * (D.n - 1)); }; end = () => setT(Math.round(S.t)); mv(e); }
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); end(); }; el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
  app.addEventListener('keydown', e => { const t = e.target.closest('.rl,.tl'); if (!t || !/Arrow/.test(e.key)) return; e.preventDefault(); const d = /Right|Up/.test(e.key) ? 1 : -1; if (t.matches('.tl')) setT(Math.round(S.t) + d); else setR(t, RL[t.dataset.r].v + d * RL[t.dataset.r].st); });
  app.addEventListener('click', e => {
    if (!e.target.closest('#toast')) hush(); const b = e.target.closest('[data-a]'); if (b) { const [a, ...x] = b.dataset.a.split(':'); return ACT[a](...x); }
    if (e.target.closest('#bk')) return back(); if (e.target.closest('#gear')) return page('you'); if (e.target.closest('#veil')) { sheet(); return paint(); } const k = e.target.closest('[data-k]'); if (k) k.dataset.k in JO ? hurtJ(k.dataset.k) : focusM(k.dataset.k);
  });
  $('#ask').addEventListener('input', e => { const v = e.target.value, h = musIn(v.toLowerCase()); $('#box').classList.toggle('has', !!v.trim()); if (String(h) === String(S.hint) || S.v !== 'root') return; S.hint = h; turnTo(!!h && BEHIND.includes(h[0])); aim(); });
  $('#box').addEventListener('submit', e => { e.preventDefault(); const i = $('#ask'), q = i.value.trim(); if (!q) return i.focus(); i.value = ''; $('#box').classList.remove('has'); i.blur(); tell(q); });
  $('#keys').innerHTML = MUSCLES.map(m => `<button class="bt" data-k="${m}">${SAY(m)}</button>`).join('') + Object.keys(JO).map(j => `<button class="bt" data-k="${j}">${JO[j][1]} hurts</button>`).join('');
  hand($('#fig')); const fg = $('#fig'); fg.addEventListener('webglcontextlost', e => { e.preventDefault(); use(NUL(1)); }); fg.addEventListener('webglcontextrestored', () => { let f = null; try { f = GL3(fg, window.BODY3); } catch (e) {} use(f || NUL()); if (on) paint(); });
  F = NUL(1); new ResizeObserver(() => { if (!on) return; F.size(); if (!typing()) aim(); }).observe($('#stage'));
  return new Promise(ok => { const l = r.querySelector('link'); l.onload = l.onerror = ok; });
}
const typing = () => { const a = app && app.getRootNode().activeElement; return !!(a && /INPUT|TEXTAREA/.test(a.tagName)); };

/* ---------- What the rest of Stack uses ---------- */
const open = async v => {
  v = VIEW[v] || v === 'write' ? v : 'root'; tap(12); if (!ready) { ready = 1; await build(); use(F); void con.offsetHeight; }
  const was = on; on = true; phone.classList.add('cn'); SX.con.host.inert = false; con.classList.remove('off'); load(); const h = SX.theme('home'); app.style.setProperty('--bg', h ? h.a : ''); app.style.setProperty('--pn', h ? SX.mix(h.a, '#ffffff', .1) : ''); F.paper(h ? h.a : '#0d0d0c'); F.size(); if (!was && !F.none && !calm && v === 'root') { F.yaw = -1.3; F.light = .15; F.xray = heartOn() ? 1 : 0; } to(v); fetchBody(); SX.guard();
  if (!settings.conMet && v === 'root') { settings.conMet = 1; saveSettings(); let n = 0; const go = () => { if (!on || S.v !== 'root' || SX.top) return; if (F.wait && ++n < 20) return setTimeout(go, 400); ACT.tour(); }; setTimeout(go, calm ? 0 : 1100); }
};
const shut = quiet => { if (!on) return; on = false; if (S.tour != null) ACT.tx(); sheet(); hush(); clear(); S.v = 'root'; con.classList.add('off'); SX.con.host.inert = true; phone.classList.remove('cn'); cancelAnimationFrame(raf); raf = 0; $('#ask').blur(); if (!quiet) { tap(8); SX.sync(); SX.words(); SX.place(); } SX.guard(); };
/* something changed elsewhere (a sync, a page on top, midnight): read again, but never under a finger or over a change that waits */
const fresh = force => { if (!on || !ready) return; if (!force && (p0 || typing() || S.draft || S.v === 'mea' || S.v === 'goal' || S.v === 'write')) return; load(); if (S.day && !day(S.day)) S.day = null; if (!force) paint({ fast: 1 }); };
SX.con = { get on() { return on; }, open, shut, back, fresh, host: null, get S() { return S; }, get D() { return D; }, get F() { return F; }, tell, act: (a, ...x) => ACT[a](...x) };
});
