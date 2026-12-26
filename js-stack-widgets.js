/* Stack, home widgets: the heartbeat, more designs, and two values in one widget.
   SX.SH2[name](e, o, w, h, t) draws once and returns (p, value, slosh, p2, value2) => moves it. o: {d, s, c, x, t, d2, c2} */
SX.parts.push(() => {
const { $, phone, mix, clamp, calm } = SX, OFF = 'rgba(255,255,255,.13)', owner = !!(USER && USER.owner);

/* ---------- heartbeat. No watch is connected yet, so the owner sees a made-up number, marked as a demo. Nobody else is offered it ---------- */
let bpm = 66; SX.demoHeart = owner;
SX.WD.heart = () => ({ n: 'Heart rate', heart: 1, g: 180, v: () => bpm, f: v => String(Math.round(v)), l: 'bpm, demo', h: [], tap: () => beatHard() });
SX.WD.heart.hide = !owner;
const beats = new Set(); let bt = 0, nth = 0;
const seenHome = () => !!SX.ready && !SX.host.hidden && !document.hidden && !SX.isOpen() && !(SX.con && SX.con.on) && !SX.top && !phone.classList.contains('up'), seen = () => seenHome() && beats.size;
/* One beat starts the next, so the speed is always the number shown. Nothing runs once home is out of sight */
function beat() {
  beats.forEach(b => { if (!b.e.isConnected) beats.delete(b); }); bt = 0; if (!seen()) return; const ms = 60000 / bpm; beats.forEach(b => b.play(ms)); bt = setTimeout(beat, ms);
  if (++nth % 6 === 0) { bpm = clamp(Math.round(bpm + (Math.random() - .5) * 7), 58, 79); SX.fresh4(); }
}
SX.beat = fresh => { if (calm) return; if (fresh === 1) { clearTimeout(bt); bt = 0; } if (!bt) beat(); }; document.addEventListener('visibilitychange', () => { SX.beat(); SX.water(); });
function beatHard() { beats.forEach(b => b.hard && b.hard()); SX.buzz([14, 90, 9]); }
/* ---------- water: it stays level when the phone tilts. SX.lean is the angle in radians, right side down is plus.
   The phone only reports its tilt while home is in sight and something on it holds water; at rest nothing is drawn ---------- */
SX.lean = 0; const LIQ = ['tile', 'tube', 'tubes2'], tilt = new SX.Spring(0, 46, 3.4, () => { SX.lean = clamp(tilt.v, -.8, .8); SX.drawWater(LIQ); }); tilt.eps0 = .004;
const sign = /iPhone|iPad/.test(navigator.userAgent) ? -1 : 1; let hears = false, aim = 0;
const leanTo = SX.leanTo = a => { a = clamp(a, -.7, .7); if (Math.abs(a - aim) < .018) return; aim = a; tilt.go(a); };
/* held upright it follows fully, lying flat on a table the water is calm */
const hear = e => { const g = e.accelerationIncludingGravity; if (!g || g.x == null) return; const x = -g.x * sign, y = Math.max(0, g.y * sign), m = Math.hypot(x, y); leanTo(m < .6 ? 0 : Math.atan2(x, Math.max(y, 1.5)) * Math.min(1, m / 5)); };
SX.water = () => { const w = !calm && seenHome() && SX.boards()[SX.bdK()].some(o => LIQ.includes(o.s)); if (w === hears) return; hears = w; (w ? addEventListener : removeEventListener)('devicemotion', hear); if (!w && aim) { aim = 0; tilt.set(0); } };
/* the water's edge: same amount of water at any angle, with a small wave while it moves */
function surface(p, w, h, k, wave) {
  if (p <= 0 || p >= 1) return `inset(${p <= 0 ? h : 0}px 0 0 0)`; const N = 16, u = i => i / N * 2 - 1, f = (c, i) => clamp(c - k * u(i) + wave * Math.cos(u(i) * 4.7), 0, h), want = h * (1 - p); let a = -h * 2, b = h * 3;
  for (let j = 0; j < 14; j++) { const c = (a + b) / 2; let t = 0; for (let i = 0; i <= N; i++) t += f(c, i) * (i && i < N ? 1 : .5); t / N < want ? a = c : b = c; }
  let s = ''; for (let i = 0; i <= N; i++) s += `${(i / N * 100).toFixed(2)}% ${f(b, i).toFixed(1)}px,`; return `polygon(${s}100% 100%,0 100%)`;
}
const txt = (o, m, x, y, W, al, cls = '') => `<div class="tx ${al} ${cls}" style="left:${x}px;top:${y}px;width:${W}px"><b></b><span>${esc(m.l)}</span></div>`;
const S2 = SX.SH2 = {
  /* a soft crown of light behind the number: quick up, a second smaller lift, then a slow fall, like a real beat */
  glow(e, o, w, h, { m, c, fit }) {
    const s = Math.min(w, h) * 1.12, fs = fit(s * .5, Math.min(64, s * .36)), at = `left:${(w - s) / 2}px;top:${(h - s) / 2}px;width:${s}px;height:${s}px;--c:${c}`; e.innerHTML = `<i class="hg2" style="${at}"></i><i class="hg1" style="${at}"></i>` + txt(o, m, 0, h / 2 - fs * .62, w, 'c');
    const a = e.children[1], b = e.children[0], ease = 'cubic-bezier(.3,.1,.3,1)'; let k = 1;
    beats.add({ e, play: ms => { const z = k; k = 1; b.animate([{ transform: 'scale(.86)', opacity: .16, offset: 0 }, { transform: `scale(${1 + .16 * z})`, opacity: .55, offset: .2 }, { transform: 'scale(.98)', opacity: .3, offset: .5 }, { transform: 'scale(.86)', opacity: .16, offset: 1 }], { duration: ms, easing: ease }); return a.animate([{ transform: 'scale(.9)', opacity: .5, offset: 0 }, { transform: `scale(${1 + .05 * z})`, opacity: 1, offset: .13 }, { transform: 'scale(.955)', opacity: .74, offset: .27 }, { transform: 'scale(1)', opacity: .9, offset: .38 }, { transform: 'scale(.9)', opacity: .5, offset: 1 }], { duration: ms, easing: ease }); }, hard: () => { k = 2.2; } }); setTimeout(SX.beat, 60, 1); return { fs, set: () => {} };
  },
  /* each beat sends one thin ring outwards */
  ripple(e, o, w, h, { m, c, fit }) {
    const s = Math.min(w, h), fs = fit(s * .44, Math.min(54, s * .3)); e.innerHTML = [0, 1, 2].map(() => `<i class="hr1" style="left:${(w - s) / 2}px;top:${(h - s) / 2}px;width:${s}px;height:${s}px;--c:${c}"></i>`).join('') + `<i class="hr0" style="left:${w / 2 - s * .39}px;top:${h / 2 - s * .39}px;width:${s * .78}px;height:${s * .78}px;--c:${c}"></i>` + txt(o, m, 0, h / 2 - fs * .74, w, 'c');
    const R = [...e.querySelectorAll('.hr1')], core = e.querySelector('.hr0'); let n = 0;
    beats.add({ e, play: ms => { R[n++ % 3].animate([{ transform: 'scale(.78)', opacity: .9 }, { transform: 'scale(1.18)', opacity: 0 }], { duration: ms * 2.4, easing: 'cubic-bezier(.15,.6,.4,1)' }); return core.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.09)', offset: .13 }, { transform: 'scale(1.01)', offset: .27 }, { transform: 'scale(1.045)', offset: .38 }, { transform: 'scale(1)' }], { duration: ms, easing: 'ease-out' }); }, hard: () => { R.forEach((r, i) => r.animate([{ transform: 'scale(.78)', opacity: 1 }, { transform: 'scale(1.3)', opacity: 0 }], { duration: 900, delay: i * 130, easing: 'cubic-bezier(.15,.6,.4,1)' })); } }); setTimeout(SX.beat, 60, 1); return { fs, set: () => {} };
  },
  /* the whole tile fills up, the number turns dark where the color has reached it */
  tile(e, o, w, h, { m, c, fit }) {
    const fs = fit(w - 36, Math.min(56, h * .42)), t = k => `<div class="tx l" style="left:18px;top:${h - fs - 42}px;width:${w - 30}px;color:${k ? '#161513' : '#fff'}"><b></b><span>${esc(m.l)}</span></div>`; e.innerHTML = `<div class="wtl" style="background:${OFF}">${t(0)}<div class="wtf" style="background:${c}">${t(1)}</div></div>`; const F = e.querySelector('.wtf');
    return { fs, set: (p, sl) => { F.style.clipPath = surface(clamp(p, 0, 1), w, h, Math.tan(SX.lean) * w / 2 + sl * 9, clamp(tilt.s * 1.6, -5, 5)); } };
  },
  /* a field of dots, lit from the bottom */
  dots(e, o, w, h, { m, c, fit }) {
    const fs = fit(w, 30), top = fs + 26, g = clamp(Math.round(Math.sqrt(w * (h - top) / 50)), 13, 20), nx = Math.floor(w / g), ny = Math.max(2, Math.floor((h - top) / g)), dx = w / nx, dy = (h - top) / ny, N = nx * ny;
    e.innerHTML = txt(o, m, 0, 0, w, 'l', 'rw') + `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${[...Array(N)].map((_, i) => `<circle cx="${(i % nx * dx + dx / 2).toFixed(1)}" cy="${(h - (Math.floor(i / nx) + .5) * dy).toFixed(1)}" r="${(g * .3).toFixed(1)}"/>`).join('')}</svg>`; const D = [...e.querySelectorAll('circle')];
    return { fs, set: p => { const n = Math.round(clamp(p, 0, 1) * N); D.forEach((d, i) => { const y = i < n; if (d.on !== y) { d.on = y; d.style.fill = y ? c : OFF; } }); } };
  },
  /* steps up a staircase */
  stairs(e, o, w, h, { m, c, fit }) {
    const N = 7, fs = fit(w * .62, 34), gw = w / N, H2 = h - 4; e.innerHTML = [...Array(N)].map((_, i) => { const y = H2 * (.2 + .8 * (i + 1) / N) * .74; return `<div class="wst" style="left:${i * gw + 1.5}px;width:${gw - 3}px;height:${y}px;background:${OFF}"><i style="background:${c}"></i></div>`; }).join('') + txt(o, m, 0, 0, w * .66, 'l'); const F = [...e.querySelectorAll('.wst i')];
    return { fs, set: p => { const n = clamp(p, 0, 1) * N; F.forEach((f, i) => { f.style.transform = `scaleY(${clamp(n - i, 0, 1)})`; }); } };
  },
  /* a moon that grows to full */
  moon(e, o, w, h, { m, c, fit, wide }) {
    const s = wide ? h - 8 : Math.min(w * .74, h - 62), r = s / 2, cx = wide ? r + 4 : r + 2, cy = r + 3, fs = wide ? fit(w - s - 30, 46) : fit(w, 32); e.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${OFF}"/><path class="m" fill="${c}"/></svg>` + (wide ? txt(o, m, s + 24, h / 2 - fs * .75, w - s - 24, 'l') : txt(o, m, 0, h - fs - 20, w, 'l', 'rw')); const M = e.querySelector('.m');
    return { fs, set: p => { const v = clamp(p, 0, 1), k = Math.cos(v * Math.PI) * r; M.setAttribute('d', v < .01 ? '' : `M${cx},${cy - r}A${r},${r} 0 0 1 ${cx},${cy + r}A${Math.abs(k).toFixed(2)},${r} 0 0 ${k > 0 ? 0 : 1} ${cx},${cy - r}Z`); } };
  },
  /* ---------- two in one ---------- */
  rings2(e, o, w, h, x) {
    const s = x.wide ? h : Math.min(w, h - 44), sw = s < 120 ? 11 : 15, r1 = s / 2 - sw / 2 - 1, r2 = r1 - sw - 4, cx = x.wide ? s / 2 : w / 2, cy = s / 2, ring = (r, c) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${OFF}" stroke-width="${sw}"/><circle class="m" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * r}" transform="rotate(-90 ${cx} ${cy})"/>`;
    e.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${ring(r1, x.c)}${ring(r2, x.c2)}</svg>` + x.legend(x.wide ? s + 22 : 0, x.wide ? h / 2 - 48 : h - 38, x.wide ? w - s - 22 : w, x.wide); const M = [...e.querySelectorAll('.m')], one = (i, p, r) => { const v = clamp(p, 0, 1); M[i].style.strokeDashoffset = 2 * Math.PI * r * (1 - v); M[i].style.opacity = v < .004 ? 0 : 1; };
    return { set: (p, sl, q) => { one(0, p, r1); one(1, q, r2); } };
  },
  tubes2(e, o, w, h, x) {
    const H2 = x.wide ? h : h - 46, n = x.wide ? Math.min(58, w * .2) : Math.min(50, w * .34), g = 12, X0 = x.wide ? 0 : (w - n * 2 - g) / 2, tube = (i, c) => `<div class="wtb" style="left:${X0 + i * (n + g)}px;width:${n}px;height:${H2}px;background:${OFF}"><i style="background:${c}"></i></div>`; e.innerHTML = tube(0, x.c) + tube(1, x.c2) + x.legend(x.wide ? n * 2 + g + 22 : 0, x.wide ? h / 2 - 48 : h - 38, x.wide ? w - n * 2 - g - 22 : w, x.wide); const F = [...e.querySelectorAll('.wtb i')];
    return { set: (p, sl, q) => [p, q].forEach((v, i) => { F[i].style.transform = `translateY(${(1 - clamp(v, 0, 1)) * 100}%) skewY(${clamp(sl * (i ? -5 : 5) - SX.lean * 57.3, -24, 24).toFixed(2)}deg)`; }) };
  },
  split(e, o, w, h, x) {
    const g = 8, tall = !x.wide, W = tall ? w : (w - g) / 2, H2 = tall ? (h - g) / 2 : h; e.innerHTML = [0, 1].map(i => `<div class="wtl wsp t${i + 1}" style="inset:auto;left:${tall ? 0 : i * (W + g)}px;top:${tall ? i * (H2 + g) : 0}px;width:${W}px;height:${H2}px;background:${OFF}">${[0, 1].map(k => `${k ? `<div class="wtf" style="background:${i ? x.c2 : x.c}">` : ''}<div class="wsx" style="color:${k ? '#161513' : '#fff'}"><b class="n${i}"></b><span>${esc(i ? x.m2.l : x.m.l)}</span></div>${k ? '</div>' : ''}`).join('')}</div>`).join(''); const F = [...e.querySelectorAll('.wtf')];
    return { set: (p, sl, q) => [p, q].forEach((v, i) => { F[i].style.clipPath = `inset(0 ${((1 - clamp(v, 0, 1)) * 100).toFixed(2)}% 0 0)`; }) };
  }
};
Object.assign(SX.SHAPES, { tile: 'Tile', dots: 'Dots', stairs: 'Stairs', moon: 'Moon', glow: 'Glow', ripple: 'Ripple', rings2: 'Rings', tubes2: 'Tubes', split: 'Split' });
SX.legend = (o, c, c2, m, m2) => (x, y, W, big) => `<div class="wlg${big ? ' big2' : ''}" style="left:${x}px;top:${y}px;width:${W}px"><div class="t1"><i style="background:${c}"></i><span><b class="n0"></b><small>${esc(m.l)}</small></span></div><div class="t2"><i class="r" style="border-color:${c2}"></i><span><b class="n1"></b><small>${esc(m2.l)}</small></span></div></div>`;
});
