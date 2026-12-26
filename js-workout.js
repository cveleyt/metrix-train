/* MetriX Train: Workout screen: sets, exercise cards, rest timer popup, summary. Classic script, shares one global scope with the other app files. Load order matters. */
'use strict';
function exOf(x) {
  const b = slot[x.slotId] || { name: x.name, sets: x.sets.length, lo: x.extra ? 8 : 0, hi: x.extra ? 12 : 0, rest: [90, 120], cue: '', noWeight: isNW(x.name) };
  if (!x.orig && x.nw == null && !x.rt) return b;
  return Object.assign({}, b, { name: x.name, id: x.orig || x.nw != null ? null : b.id, rest: x.rt ? [x.rt, x.rt] : b.rest, noWeight: x.nw != null ? x.nw : b.noWeight, side: x.orig ? false : b.side, wlabel: x.orig ? undefined : b.wlabel, cue: x.orig ? '' : b.cue, note: x.orig ? 'replaced for today' : b.note });
}
function resetSets(x) {
  const ex = exOf(x), prev = prevFor(ex, active && active.id), n = x.sets.length;
  x.sets = [...Array(n)].map((_, k) => {
    const p = prev ? (prev.sets[k] || prev.sets[prev.sets.length - 1]) : null;
    return { w: ex.noWeight ? 0 : (p ? bellW(x.name, p.w) : 0), r: p ? p.r : (ex.lo || 8), done: false };
  });
}
/* Set rows for editing a finished workout. */
/* One rule for a personal record, used on every screen: more weight, or same weight and more reps.
   Bodyweight exercises compare reps only. Only sessions finished before `before` count. */
function beats(t, b, nw) { return !!t && !!b && (nw ? t.r > b.r : (t.w > b.w || (t.w === b.w && t.r > b.r))); }
function bestSet(name, excludeId, before) {
  let b = null; const nw = isNW(name);
  sessions.forEach(se => { if (se.id === excludeId || (before && (se.finishedAt || 0) >= before)) return; (se.exercises || []).forEach(e => { if (e.name !== name || e.skipped) return; sideConv(e, (e.sets || []).filter(t => t.done), name).forEach(t => { if (!b || beats(t, b, nw)) b = t; }); }); });
  return b;
}
function isPR(x, s) { if (!x || x.skipped) return false; const ts = topSet(x); return !!ts && beats(sideConv(x, [ts], x.name)[0], bestSet(x.name, s.id, s.finishedAt), isNW(x.name)); }
function topSet(x) { return x.sets.filter(t => t.done).reduce((b, t) => (!b || t.w > b.w || (t.w === b.w && t.r > b.r)) ? t : b, null); }
let zeroOk = null;
/* One exercise while editing a finished workout. A workout in progress uses the list below (wlHTML). */

/* ---------- workout in progress: every exercise in one list, the open one in place ----------
   Approved sample: docs/samples/looks-and-workout-list.html. `open` is the open exercise, -1 for none. */
const wlOp = x => !x.skipped && x.sets.some(t => !t.done);
/* the next exercise with sets left, looking down the list first and then from the top */
function wlNext(c, from) { const n = c.exercises.length; for (let k = 1; k <= n; k++) { const i = (from + k) % n; if (wlOp(c.exercises[i])) return i; } return -1; }
/* ---------- supersets ----------
   Two exercises of one workout that carry the same `pair` text, in the program and in the workout. They take turns set by set, with rest only after both.
   The other one is still in play while it has sets left. Skipped, finished or removed, the one that is left goes on as a normal exercise. */
const wlMate = (c, i) => { const p = c.exercises[i] && c.exercises[i].pair; return p ? c.exercises.findIndex((y, k) => k !== i && y.pair === p) : -1; };
/* after a set on i: which exercise is next, and whether to rest first */
function wlAfter(c, i) {
  const dn = k => c.exercises[k].sets.filter(t => t.done).length, m = wlMate(c, i), x = c.exercises[i];
  if (m < 0 || !wlOp(c.exercises[m])) return { n: wlOp(x) ? i : wlNext(c, i), rest: true };
  if (dn(m) < dn(i)) return { n: m, rest: false };
  return { n: wlOp(x) && (dn(i) < dn(m) || i < m) ? i : m, rest: true };
}
const wlPairTxt = (c, i) => { const m = wlMate(c, i); return m < 0 ? '' : 'Superset with ' + c.exercises[m].name; };
function wlUnpair(l, p) { l.forEach(e => { if (e.pair === p) delete e.pair; }); }
/* puts b right after a and joins them. Works on a workout and on a day of the program */
function wlPair(l, a, b) { [a, b].forEach(e => e.pair && wlUnpair(l, e.pair)); a.pair = b.pair = 'p' + uid(); l.splice(l.indexOf(b), 1); l.splice(l.indexOf(a) + 1, 0, b); }
/* a pair that lost one of its two is no pair */
const pairsOk = l => l.forEach(e => { if (e.pair && l.filter(y => y.pair === e.pair).length !== 2) wlUnpair(l, e.pair); });
/* today only. Undo gives both back as they were */
function wlPairDo(i, j) {
  const c = active, x = c.exercises[i], y = c.exercises[j], was = c.exercises.map(e => [e, e.pair]), un = wlEdit(x, () => { if (y) wlPair(c.exercises, x, y); else wlUnpair(c.exercises, x.pair); open = c.exercises.indexOf(x); });
  return () => { un(); was.forEach(([e, q]) => { if (q) e.pair = q; else delete e.pair; }); persist(); render(); };
}
/* top set of the last times this exercise was done, oldest first */
const wlTop = pv => pv && pv.sets.reduce((b, t) => (t.w > b.w || (t.w === b.w && t.r > b.r)) ? t : b, pv.sets[0]);
/* Dock label, also used when weight or reps change: "Log set 2: 26 x 12". */
/* Rest row in the dock. Buttons are drawn again only when the state changes, so tick() never moves them under the finger. */
function restRow() {
  const r = $('#rs'); if (!r) return;
  const st = timer ? timer.state || 'run' : '', s = timer ? tel(timer) : 0, over = st && st !== 'idle' && s >= timer.min, k = !st ? 'none' : over ? 'over' : st, b = (a, t) => `<button class="wl-b" data-act="${a}">${t}</button>`;
  if (r.dataset.k !== k) {
    r.dataset.k = k;
    r.innerHTML = k === 'none' ? `<span class="wl-s">${settings.autoStart === false ? 'Rest is ready to start after each set' : 'Rest starts by itself after each set'}</span>` : `<b></b><span>${k === 'over' ? (setOn() ? ((r => r ? r.title + ' is on' : 'Set started')(restNext())) : 'Rest is over') : k === 'pause' ? 'Paused' : 'Rest'}</span>${k === 'over' ? '' : k === 'idle' ? b('tstart', 'Start') : k === 'pause' ? b('tresume', 'Resume') : b('t+30', '+30 s')}${b('tskip', k === 'over' ? 'Hide' : 'Skip')}`;
  }
  const n = r.querySelector('b'); if (n) n.textContent = over ? (setOn() ? fdur((s - timer.min) * 1000) : 'Go') : fdur(Math.ceil(Math.max(0, timer.min - s)) * 1000);
}
const wlJump = () => setTimeout(() => { const e = $('.wl-o'); if (e) e.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }, 30);

/* ---------- Change: do it later, skip it, swap it ---------- */
const SWAPS = ['Smith Bench Press', 'Flat Dumbbell Press', 'Push-up', 'Cable Fly', 'Seated Cable Row', 'Lat Pulldown', 'Pull-up', 'Hack Squat', 'Leg Extension', 'Walking Lunge', 'Lying Leg Curl', 'Dumbbell Romanian Deadlift', 'Back Extension', 'Hip Thrust', 'Cable Pull-through', 'Dumbbell Lateral Raise', 'Machine Lateral Raise', 'Machine Shoulder Press', 'Cable Rear Delt Fly', 'Dumbbell Curl', 'Cable Curl', 'Preacher Curl', 'Overhead Triceps Extension', 'Triceps Pushdown', 'Dips', 'Seated Calf Raise', 'Smith Calf Raise', 'Cable Crunch', 'Plank', 'Hanging Leg Raise', 'Tibialis Raise'];
const wlNW = n => isNW(n) || !/weighted/i.test(n) && /push-?up|pull-?up|plank|^dips$|leg raise|back extension/i.test(n) && !sessions.some(s => s.exercises.some(e => e.name === n && e.sets.some(t => t.done && t.w > 0)));
function wlNames() { const h = sessions.flatMap(s => s.exercises.map(e => e.name)), p = DAYS.flatMap(d => d.exercises.map(e => e.name)); return [...new Set([...p, ...h, ...SWAPS])]; }
function wlLast(n) { const lt = wlTop(prevFor({ name: n, id: null })); return lt ? 'Last time ' + (lt.w ? r1(dw(lt.w)) + ' &times; ' + lt.r : lt.r + ' reps') : 'Not done yet'; }
/* same main muscle, not in today's workout: ones done before first, then the same kind of movement */
function wlSwaps(c, x) {
  const m = (musOf(x.name)[0] || [])[0], kind = n => MRULES.findIndex(r => r[0].test(n)), h = new Set(sessions.flatMap(s => s.exercises.map(e => e.name))), k = kind(x.name);
  const l = wlNames().filter(n => m && (musOf(n)[0] || [])[0] === m && !c.exercises.some(e => e.name === n) && n !== x.orig).sort((a, b) => (h.has(b) * 2 + (kind(b) === k)) - (h.has(a) * 2 + (kind(a) === k)));
  return (x.orig ? [x.orig] : []).concat(l).slice(0, 3);
}
const wlLi = (a, t, s, at, em) => `<button class="wl-li" data-act="${a}" ${at}><span>${t}${s ? `<small>${s}</small>` : ''}</span>${em ? `<em>${em}</em>` : ''}</button>`;
const wlFindList = (i, q) => { q = (q || '').trim(); const l = wlNames().filter(n => n.toLowerCase().includes(q.toLowerCase()) && !active.exercises.some(e => e.name === n)).sort().slice(0, 40), at = `data-i="${i}"`; return (q && !wlNames().some(n => n.toLowerCase() === q.toLowerCase()) ? wlLi('wl-swap', 'Use "' + esc(q) + '"', 'A new exercise', `${at} data-n="${esc(q)}" data-new="1"`, 'Swap') : '') + l.map(n => wlLi('wl-swap', esc(n), wlLast(n), `${at} data-n="${esc(n)}"`, 'Swap')).join(''); };
/* Changes the list and returns the undo. The rest timer points at a set by position, so it follows its exercise when positions move. */
function wlEdit(x, fn) {
  const c = active, arr = c.exercises.slice(), was = JSON.stringify(x), o = open, rx = timer && timer.ref ? c.exercises[timer.ref.i] : null;
  const fix = () => { if (timer && timer.ref && rx) { const n = c.exercises.indexOf(rx); timer.ref = n >= 0 ? { i: n, j: timer.ref.j } : null; saveTimer(); } };
  fn(c); fix(); persist(); render(); wlJump();
  return () => { if (active !== c) return; Object.keys(x).forEach(k => delete x[k]); Object.assign(x, JSON.parse(was)); c.exercises = arr; open = o; fix(); persist(); render(); };
}
/* Skipped sets leave x.sets, so everything that counts sets is right by itself. They wait in x.cut {at: place in the row, w, r} and can come back. */
function cutRow(x) { const cut = x.cut || [], out = [], n = x.sets.length + cut.length; let j = 0; for (let p = 0; p < n; p++) { const k = cut.findIndex(q => q.at === p); if (k >= 0) out.push({ k }); else if (j < x.sets.length) out.push({ j: j++ }); } cut.forEach((q, k) => { if (q.at >= n) out.push({ k }); }); return out; }
function cutSet(x, j) { const at = cutRow(x).findIndex(q => q.j === j), t = x.sets.splice(j, 1)[0], f = timer && timer.ref; x.cut = (x.cut || []).concat({ at, w: t.w, r: t.r }); if (f && active.exercises[f.i] === x && f.j > j) f.j--; }
const wlLeft = x => x.sets.filter(t => !t.done).length, nCut = n => n + (n === 1 ? ' set' : ' sets') + ' skipped';
/* skip one set. The last one left of an exercise with nothing logged skips the exercise */
function wlCut(i, j) {
  const c = active, x = c.exercises[i], j0 = timer && timer.ref ? timer.ref.j : 0; if (!x.sets[j] || x.sets[j].done) return null;
  const un = wlEdit(x, () => { if (x.sets.length < 2) x.skipped = true; else cutSet(x, j); if (!wlOp(x)) { const n = wlNext(c, i); if (n >= 0) open = n; } }); return () => { if (timer && timer.ref) timer.ref.j = j0; un(); };
}
/* the exercise ends here: the sets you logged stay, the rest is skipped */
function wlCutRest(i) { const c = active, x = c.exercises[i]; return wlEdit(x, () => { for (let j = x.sets.length; j--;) { if (!x.sets[j].done) cutSet(x, j); } const n = wlNext(c, i); if (n >= 0) open = n; }); }
function wlUncut(i, k) {
  const x = active.exercises[i], row = cutRow(x), p = row.findIndex(q => q.k === k); if (p < 0) return; const j = row.slice(0, p).filter(q => q.j != null).length, q = x.cut[k], f = timer && timer.ref;
  wlEdit(x, () => { x.sets.splice(j, 0, { w: q.w, r: q.r, done: false }); x.cut = x.cut.filter(z => z !== q); if (!x.cut.length) delete x.cut; if (f && active.exercises[f.i] === x && f.j >= j) f.j++; open = i; });
}
function wlSwap(i, name, nw) {
  const x = active.exercises[i], dn = x.sets.filter(t => t.done).length, left = x.sets.length - dn;
  return wlEdit(x, c => {
    if (!dn) { if (name === x.orig) { x.name = x.orig; delete x.orig; delete x.nw; } else { if (!x.orig) x.orig = x.name; x.name = name; x.nw = nw; } resetSets(x); open = i; return; }
    /* sets already logged stay with the exercise they were done on, the rest goes to the new one */
    x.sets = x.sets.filter(t => t.done); const y = { slotId: null, name, sets: [...Array(left)].map(() => ({})), extra: true, nw: nw || undefined }; if (x.pair) { y.pair = x.pair; delete x.pair; } resetSets(y); c.exercises.splice(i + 1, 0, y); open = i + 1;
  });
}
function listAct(a, el, i, j) {
  if (!/^wl-/.test(a) || !active) return false; const c = active, x = c.exercises[i], D = el.dataset;
  switch (a) {
    case 'wl-un': { const t = x.sets[j], at = t.at; t.done = false; delete t.at; persist(); render(); wToast('Set ' + (j + 1) + ' is open again', () => { t.done = true; if (at) t.at = at; persist(); render(); }); break; }
    case 'wl-later': { closeModal(); if (wlNext(c, i) === i) { toast('This is the last one'); break; } const un = wlEdit(x, () => { const m = wlMate(c, i), g = m < 0 ? [x] : [c.exercises[Math.min(i, m)], c.exercises[Math.max(i, m)]]; let n = wlNext(c, i); if (n === m && m >= 0) n = c.exercises.findIndex((e, k) => k > m && !g.includes(e) && wlOp(e)); if (n < 0) n = c.exercises.findIndex(e => !g.includes(e) && wlOp(e)); n = c.exercises[n] || x; c.exercises = c.exercises.filter(e => !g.includes(e)).concat(g); open = c.exercises.indexOf(n); }); wToast(wlMate(c, c.exercises.indexOf(x)) < 0 ? 'Moved to the end' : 'Both moved to the end', un); break; }
    case 'wl-skip': { closeModal(); const part = x.sets.some(t => t.done), n0 = wlLeft(x), un = part ? wlCutRest(i) : wlEdit(x, () => { x.skipped = true; const n = wlNext(c, i); if (n >= 0) open = n; }); wToast(part ? nCut(n0) : x.name + ' skipped', un); break; }
    case 'wl-swap': { const n = D.n, b = $('#wl-nw'), nw = D.new ? !!(b && b.checked) : wlNW(n); closeModal(); wToast('Swapped to ' + n, wlSwap(i, n, nw)); break; }
  }
  return true;
}
const TK = 90;
function setTicks(frac) {
  const ls = $('#pp-tk'); if (!ls) return; const k = Math.round(TK * Math.max(0, Math.min(1, frac)));
  [...ls.children].forEach((l, i) => { l.style.stroke = i < k ? 'var(--acc)' : 'var(--bar)'; });
}


