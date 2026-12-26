/* MetriX Train: Workout screen: sets, exercise cards, rest timer popup, summary. Classic script, shares one global scope with the other app files. Load order matters. */
'use strict';
function stepper(k, i, j, v) {
  const what = (k[0] === 'w' && k !== 'wr' ? 'weight' : 'reps') + (k === 'ww' || k === 'wr' ? ' of warm-up ' : ' of set ') + (j + 1);
  return `<div class="stp"><button data-act="${k}-" data-i="${i}" data-j="${j}" aria-label="Decrease ${what}">&minus;</button>
  <input data-act="${k}-in" data-i="${i}" data-j="${j}" type="number" inputmode="${k === 'w' || k === 'ww' ? 'decimal' : 'numeric'}" step="any" min="0" value="${v || ''}" placeholder="0" aria-label="${what[0].toUpperCase() + what.slice(1)}">
  <button data-act="${k}+" data-i="${i}" data-j="${j}" aria-label="Increase ${what}">+</button></div>`;
}
function setRow(ex, t, i, j) {
  return `<div class="set ${t.done ? 'done' : ''} ${ex.noWeight ? 'nw' : ''}"><span class="sn">${j + 1}</span>
  ${ex.noWeight ? '' : stepper('w', i, j, dw(t.w))}${stepper('r', i, j, t.r)}
  <button class="dn" data-act="done" data-i="${i}" data-j="${j}">${t.done ? 'DONE' : 'Done'}</button></div>${rpeOn() && t.done ? rpeRow(i, j, t) : ''}${t.rest ? `<div class="m" style="text-align:right;margin:-4px 2px 6px;font-size:max(12px,0.5938rem)">REST ${fdur(t.rest * 1000)}</div>` : ''}`;
}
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
function old_rows(ex, x, i, sg) {
  const po = { ps: !!x.ps };
  return (ex.noWeight ? '' : `<div class="wrow" style="margin-bottom:8px"><button class="eachtg${po.ps ? ' on' : ''}" data-act="ps-tog-e" data-i="${i}" aria-pressed="${!!po.ps}">${po.ps ? '&#10003; ' : ''}EACH SIDE</button><small class="dim">${po.ps ? 'Weights below are per side, this workout only' : 'Turn on if the weights below were per side'}</small></div>`) + `<div class="cols ${ex.noWeight ? 'nw' : ''}"><span></span>${ex.noWeight ? '' : `<span>${esc(ex.wlabel || UW())}</span>`}<span>${ex.side ? 'reps per side' : 'reps'}</span><span></span></div>`
    + x.sets.map((t, j) => setRow(ex, t, i, j)).join('');
}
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
const CK_S = '<svg viewBox="0 0 24 24" width="55%" height="55%" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function setStrip(x, big, i) {
  const cj = !big && !x.sets.some(t => t.done) ? -1 : x.sets.findIndex(t => !t.done);
  return `<div class="sdots${big ? ' big' : ''}${big && x.sets.length > 4 ? ' many' : ''}">${x.sets.map((t, j) => t.done ? `<span class="sd f"${big ? ` data-act="fix-open" data-i="${i}" data-j="${j}" role="button" aria-label="Set ${j + 1} logged. Tap to fix"` : ' aria-hidden="true"'}>${CK_S}</span>` : `<span class="sd ${j === cj ? 'c' : 'u'}" aria-hidden="true">${j + 1}</span>`).join('')}</div>`;
}
let zeroOk = null;
/* One exercise while editing a finished workout. A workout in progress uses the list below (wlHTML). */
function exCard(c, x, i) {
  const ex = exOf(x), isOpen = open === i, n = x.sets.length, dn = x.sets.filter(t => t.done).length, all = dn === n, ts = all ? topSet(x) : null, nt = notes[x.name];
  const nb = !!ts && beats(ts, bestSet(x.name, c.id, c.finishedAt), !!ex.noWeight), cj = x.sets.findIndex(t => !t.done);
  const spec = (x.orig || x.extra || !ex.lo) ? n + (n === 1 ? ' set' : ' sets') : n + ' &times; ' + (ex.lo === ex.hi ? ex.lo : ex.lo + '-' + ex.hi) + (ex.side ? ' per side' : '');
  const lab = all ? 'Done' : dn > 0 || isOpen ? 'Set ' + (cj + 1) + ' of ' + n : n + (n === 1 ? ' set' : ' sets');
  const body = !isOpen ? '' : `<div class="bd">${old_rows(ex, x, i)}${nt ? `<div class="sug"><span class="tag">YOUR NOTE</span> ${nt.machine ? '<b>Machine:</b> ' + esc(nt.machine) + '<br>' : ''}${esc(nt.note || '')}</div>` : ''}
    <div class="row"><button class="mini" data-act="ex-open" data-n="${esc(x.name)}">History</button><button class="mini" data-act="addset" data-i="${i}">+ Set</button><button class="mini" data-act="rmset" data-i="${i}">- Set</button>${ex.noWeight ? '' : `<button class="mini" data-act="inc" data-i="${i}">Step: ${incD(ex)} ${UW()}</button>`}</div></div>`;
  return `<section class="ex editing ${isOpen ? 'open' : ''} ${all ? 'complete' : ''}"><div class="exw"><button class="exh" data-act="toggle" data-i="${i}" aria-expanded="${isOpen}"><div style="flex:1;min-width:0"><b>${esc(x.name)}</b> <span class="spec">&middot; ${spec}</span>
  ${ts ? `<div class="sub">${n} sets, top set ${ex.noWeight ? '' : r1(dw(ts.w)) + ' ' + UW() + ' x '}${ts.r}</div>` : ''}<div class="sgrow">${setStrip(x)}<span class="sgl">${all ? '&#10003; DONE' : lab}</span></div>${nb ? '<div class="nbest"><span class="nbt">NEW BEST</span></div>' : ''}</div></button></div>${body}</section>`;
}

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
const wlSet = (ex, t) => (ex.noWeight || !t.w ? '' : r1(dw(t.w)) + ' &times; ') + t.r;
/* top set of the last times this exercise was done, oldest first */
function wlHist(name, nw, n) {
  const o = []; for (const s of sortedDesc()) { const x = s.exercises.find(e => e.name === name && !e.skipped), d = x && x.sets.filter(t => t.done); if (d && d.length) o.push(Math.max(...sideConv(x, d, name).map(t => nw ? t.r : t.w))); if (o.length === n) break; }
  return o.reverse();
}
const wlTop = pv => pv && pv.sets.reduce((b, t) => (t.w > b.w || (t.w === b.w && t.r > b.r)) ? t : b, pv.sets[0]);
function wlBars(v) {
  const m = Math.max(...v, 0); if (!m) return '';
  return `<svg viewBox="0 0 60 46" preserveAspectRatio="none" aria-hidden="true">${v.map((y, i) => { const h = Math.max(3, y / m * 44); return `<rect x="${(60 - (v.length - i) * 12 + 1.7).toFixed(1)}" y="${(46 - h).toFixed(1)}" width="8.6" height="${h.toFixed(1)}" rx="2" fill="var(--a)" opacity="${i === v.length - 1 ? 1 : 0.5}"/>`; }).join('')}</svg>`;
}
function wlRow(c, x, i) {
  const ex = exOf(x), d = x.sets.filter(t => t.done), n = x.sets.length, lt = wlTop(prevFor(ex, c.id)), ts = topSet(x), nb = !!ts && !x.skipped && beats(ts, bestSet(x.name, c.id), !!ex.noWeight), st = x.skipped ? 'Skipped' : !wlOp(x) ? 'Done' : d.length ? d.length + ' of ' + n : 'To do';
  return `<button class="wl-x${wlOp(x) ? '' : ' off'}" data-act="wl-go" data-i="${i}"><span><b>${esc(x.name)}</b><span class="wl-s">${d.length ? d.map(t => wlSet(ex, t)).join(', ') : n + (n === 1 ? ' set, ' : ' sets, ') + (lt ? 'last ' + wlSet(ex, lt) : 'first time')}${x.pair && wlMate(c, i) >= 0 ? '<br>' + esc(wlPairTxt(c, i)) : ''}${nb ? ' <b class="wl-nb">NEW BEST</b>' : ''}</span></span>${wlBars(wlHist(x.name, ex.noWeight, 5))}<em>${st}</em></button>`;
}
function wlOpen(c, x, i) {
  const ex = exOf(x), chg = `<button class="wl-b" data-act="wl-chg" data-i="${i}" aria-label="Change ${esc(x.name)}">Change</button>`, nt = notes[x.name];
  if (x.skipped) return `<section class="wl-o"><div class="wl-t"><div><h3>${esc(x.name)}</h3><div class="wl-s">Skipped today, not counted as missed</div></div><button class="wl-b" data-act="skip-undo" data-i="${i}">Undo</button></div></section>`;
  const pv = prevFor(ex, c.id), lt = wlTop(pv), j = x.sets.findIndex(t => !t.done), t = x.sets[j < 0 ? x.sets.length - 1 : j], k = j < 0 ? x.sets.length - 1 : j, sg = j < 0 || ex.noWeight ? null : suggest(ex, pv), dis = j < 0 ? ' disabled' : '';
  const last = x.sets.reduce((m, q, n) => q.done ? n : m, -1), at = `data-i="${i}" data-j="${k}"${dis}`;
  const pm = (a, w) => `<div class="wl-r"><button class="wl-b" data-act="${a}" ${at} data-d="-" aria-label="Less ${w}">&minus;</button><button class="wl-b" data-act="${a}" ${at} data-d="+" aria-label="More ${w}">+</button></div>`;
  return `<section class="wl-o" id="wl-o"><div class="wl-t"><div><h3>${esc(x.name)}</h3><div class="wl-s">${ex.lo ? (ex.lo === ex.hi ? ex.lo : ex.lo + ' to ' + ex.hi) + ' reps' + (ex.side ? ' per side' : '') + '. ' : ''}${lt ? 'Last time ' + wlSet(ex, lt) : 'First time'}</div>${x.pair && wlMate(c, i) >= 0 ? `<div class="wl-s">${esc(wlPairTxt(c, i))}, rest after both</div>` : ''}${nt && (nt.machine || nt.note) ? `<div class="wl-s">Note: ${esc([nt.machine, nt.note].filter(Boolean).join('. '))}</div>` : ''}</div>${chg}</div>
  <div class="wl-p" role="group" aria-label="Sets">${x.sets.map((q, n) => q.done ? `<button class="d" data-act="wl-un" data-i="${i}" data-j="${n}" aria-label="Set ${n + 1} logged, ${wlSet(ex, q)}. Tap to undo">${wlSet(ex, q)}</button>` : `<span class="${n === j ? 'q' : 'z'}" aria-label="Set ${n + 1}, ${n === j ? 'now' : 'to do'}" role="img">${n === j ? 'Set ' + (n + 1) : n + 1}</span>`).join('')}</div>
  ${rpeOn() && last >= 0 ? rpeRow(i, last, x.sets[last]).replace('HOW HARD', 'HOW HARD WAS SET ' + (last + 1) + '?') : ''}${(x.warm || []).map((q, n) => warmRow(ex, q, i, n)).join('')}
  <div class="wl-2${ex.noWeight ? ' one' : ''}">${ex.noWeight ? '' : `<div><div class="wl-lb"><label for="wl-w">${esc(ex.wlabel || UW() + (exOpt(x.name).ps ? ' each side' : ''))}</label>${sg && sg.apply && sg.apply !== t.w ? `<button class="wl-try" data-act="wchip" ${at} data-w="${sg.apply}">Try ${r1(dw(sg.apply))}</button>` : ''}</div><input id="wl-w"${String(r1(dw(t.w || 0))).length > 4 ? ' class="lg"' : ''} data-act="w-in" ${at} type="number" inputmode="decimal" step="any" min="0" value="${t.w ? r1(dw(t.w)) : ''}" placeholder="0">${pm('wchip', 'weight')}</div>`}
  <div><div class="wl-lb"><label for="wl-r">${ex.side ? 'reps per side' : 'reps'}</label></div><input id="wl-r" data-act="r-in" ${at} type="number" inputmode="numeric" min="0" value="${t.r || ''}" placeholder="0">${pm('rstep', 'reps')}</div></div></section>`;
}
/* Dock label, also used when weight or reps change: "Log set 2: 26 x 12". */
function logTxt(x, j) { const t = x.sets[j]; return 'Log set ' + (j + 1) + ': ' + (exOf(x).noWeight ? (t.r || 0) + ' reps' : r1(dw(t.w || 0)) + ' \u00d7 ' + (t.r || 0)); }
function wlDock(c) {
  const x = c.exercises[open], n = wlNext(c, open), j = x && wlOp(x) ? x.sets.findIndex(t => !t.done) : -1;
  const b = j >= 0 ? `<button class="r1go dk" data-act="done" data-i="${open}" data-j="${j}"><span id="r1go-t-${open}">${logTxt(x, j)}</span></button>` : n >= 0 ? `<button class="r1go dk" data-act="wl-go" data-i="${n}"><span>Next: ${esc(c.exercises[n].name)}</span></button>` : '<button class="r1go dk" data-act="finish"><span>Finish workout</span></button>';
  return `<div class="dock"><div><div id="rs" role="timer" aria-live="off"></div>${b}</div></div>`;
}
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
function wlHTML(c) {
  return `<div class="wl-h"><button class="ibtn" data-act="exit" aria-label="Back to Today, the workout stays open"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div><h2>${esc(c.name)}</h2><div class="wl-s"><span id="elapsed"></span>, ${doneCount(c)} of ${totalCount(c)} sets</div></div><button class="wl-b" data-act="finish">Finish</button></div>
  <div class="pad">${c.exercises.map((x, i) => i === open ? wlOpen(c, x, i) : wlRow(c, x, i)).join('')}
  <button class="wl-b wl-w" data-act="add-open">+ Add exercise</button><button class="wl-b wl-w" data-act="sw-open">Do another workout instead</button><button class="wl-b wl-w dg" data-act="cancel-workout">Cancel workout</button></div>${wlDock(c)}${popupHTML()}`;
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
function wlChange(i) {
  const c = active, x = c.exercises[i], ex = exOf(x), po = exOpt(x.name), dn = x.sets.filter(t => t.done).length, at = `data-i="${i}"`, pv = prevFor(ex, c.id), sg = suggest(ex, pv), sw = wlSwaps(c, x), box = $('#mdl .wl-tools') && $('#mdl .mdl-box'), y0 = box ? box.scrollTop : 0, tl = (a, t, keep) => `<button class="wl-b" data-act="wl-do" data-a="${a}" ${at} data-n="${esc(x.name)}" ${keep ? 'data-k="1"' : ''}>${t}</button>`;
  wSheet(`<h3 class="wl-q">${wlOp(x) ? 'Not ' + esc(x.name) + '?' : esc(x.name)}</h3>${wlOp(x) ? wlLi('wl-later', 'Do it later', 'Moves to the end of today', at) + (dn ? wlLi('wl-skip', 'Skip the rest', 'Keeps the ' + dn + (dn === 1 ? ' set' : ' sets') + ' you logged', at) : wlLi('wl-skip', 'Skip it today', 'Not counted as missed', at))
    + `<h4>${sw.length ? 'Swap for the same muscle, today only' : 'Swap, today only'}</h4>${sw.map(n => wlLi('wl-swap', esc(n), wlLast(n), `${at} data-n="${esc(n)}"`, n === x.orig ? 'Go back' : 'Swap')).join('')}${wlLi('wl-find', 'Search all exercises', '', at)}${wlMate(c, i) >= 0 ? wlLi('wl-unpair', 'Take the superset apart', esc(wlPairTxt(c, i)), at) : c.exercises.some((y, k) => k !== i && wlOp(y)) ? wlLi('wl-pairs', 'Make a superset', 'Take turns with another exercise, today only', at) : ''}` : ''}
  <h4>This exercise</h4><div class="wl-tools">${tl('note-open', notes[x.name] ? 'Edit note' : '+ Note')}${tl('ex-open', 'History')}${tl('addset', '+ Set')}${tl('rmset', '&minus; Set')}${tl('warm-add', '+ Warm-up')}${(x.warm || []).length ? tl('warm-rm', '&minus; Warm-up') : ''}${ex.noWeight ? '' : tl('inc', 'Step ' + incD(ex) + ' ' + UW(), 1) + tl('ps-tog', 'Each side: ' + (po.ps ? 'on' : 'off'), 1)}</div>
  ${!ex.noWeight && po.ps ? `<label style="margin:12px 0 0">Bar weight, ${UW()}<input data-act="bar-in" data-n="${esc(x.name)}" type="number" inputmode="decimal" step="any" min="0" value="${barOf(x.name) ? r1(dw(barOf(x.name))) : ''}" placeholder="0"></label>` : ''}
  <p class="wl-s" style="margin:14px 0 0">${esc([sg.text, ex.cue, ex.note].filter(Boolean).join(' '))}</p><button class="btn" style="margin-top:16px" data-act="mdl-close">Keep it</button>`);
  if (y0) $('#mdl .mdl-box').scrollTop = y0;
}
const wlFindList = (i, q) => { q = (q || '').trim(); const l = wlNames().filter(n => n.toLowerCase().includes(q.toLowerCase()) && !active.exercises.some(e => e.name === n)).sort().slice(0, 40), at = `data-i="${i}"`; return (q && !wlNames().some(n => n.toLowerCase() === q.toLowerCase()) ? wlLi('wl-swap', 'Use "' + esc(q) + '"', 'A new exercise', `${at} data-n="${esc(q)}" data-new="1"`, 'Swap') : '') + l.map(n => wlLi('wl-swap', esc(n), wlLast(n), `${at} data-n="${esc(n)}"`, 'Swap')).join(''); };
function wlFind(i) { wSheet(`<h3 class="wl-q">Search all exercises</h3><label style="margin:12px 0 0;clear:both">Name<input id="wl-q" data-i="${i}" type="search" autocomplete="off" placeholder="Type a name"></label><label class="chk" style="margin:12px 0 4px"><input type="checkbox" id="wl-nw"> A new one is reps only, no weight</label><div id="wl-ql">${wlFindList(i, '')}</div>`); }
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
    case 'wl-go': open = i; render(); wlJump(); break;
    case 'wl-chg': wlChange(i); break;
    case 'wl-find': wlFind(i); break;
    case 'wl-do': if (!D.k) closeModal(); act(D.a, el); if (D.k) wlChange(i); break;
    case 'wl-pairs': wSheet(`<h3 class="wl-q">Superset with</h3>${c.exercises.map((y, k) => k !== i && wlOp(y) ? wlLi('wl-pair', esc(y.name), y.pair ? esc(wlPairTxt(c, k)) : '', `data-i="${i}" data-j="${k}"`) : '').join('')}`); break;
    case 'wl-pair': closeModal(); wToast('Superset with ' + c.exercises[j].name, wlPairDo(i, j)); break;
    case 'wl-unpair': closeModal(); wToast('Superset taken apart', wlPairDo(i, -1)); break;
    case 'wl-un': { const t = x.sets[j], at = t.at; t.done = false; delete t.at; persist(); render(); wToast('Set ' + (j + 1) + ' is open again', () => { t.done = true; if (at) t.at = at; persist(); render(); }); break; }
    case 'wl-later': { closeModal(); if (wlNext(c, i) === i) { toast('This is the last one'); break; } const un = wlEdit(x, () => { const m = wlMate(c, i), g = m < 0 ? [x] : [c.exercises[Math.min(i, m)], c.exercises[Math.max(i, m)]]; let n = wlNext(c, i); if (n === m && m >= 0) n = c.exercises.findIndex((e, k) => k > m && !g.includes(e) && wlOp(e)); if (n < 0) n = c.exercises.findIndex(e => !g.includes(e) && wlOp(e)); n = c.exercises[n] || x; c.exercises = c.exercises.filter(e => !g.includes(e)).concat(g); open = c.exercises.indexOf(n); }); wToast(wlMate(c, c.exercises.indexOf(x)) < 0 ? 'Moved to the end' : 'Both moved to the end', un); break; }
    case 'wl-skip': { closeModal(); const part = x.sets.some(t => t.done), n0 = wlLeft(x), un = part ? wlCutRest(i) : wlEdit(x, () => { x.skipped = true; const n = wlNext(c, i); if (n >= 0) open = n; }); wToast(part ? nCut(n0) : x.name + ' skipped', un); break; }
    case 'wl-swap': { const n = D.n, b = $('#wl-nw'), nw = D.new ? !!(b && b.checked) : wlNW(n); closeModal(); wToast('Swapped to ' + n, wlSwap(i, n, nw)); break; }
  }
  return true;
}
const TK = 90;
function tkSvg(sz) {
  const r2 = sz / 2 - 2, r1 = r2 - 18, c = sz / 2; let o = '';
  for (let i = 0; i < TK; i++) { const a = (i * 360 / TK - 90) * Math.PI / 180; o += `<line x1="${(c + r1 * Math.cos(a)).toFixed(1)}" y1="${(c + r1 * Math.sin(a)).toFixed(1)}" x2="${(c + r2 * Math.cos(a)).toFixed(1)}" y2="${(c + r2 * Math.sin(a)).toFixed(1)}" stroke-width="3.5" stroke-linecap="round" style="stroke:var(--bar)"/>`; }
  return `<svg id="pp-tk" width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}" aria-hidden="true">${o}</svg>`;
}
function setTicks(frac) {
  const ls = $('#pp-tk'); if (!ls) return; const k = Math.round(TK * Math.max(0, Math.min(1, frac)));
  [...ls.children].forEach((l, i) => { l.style.stroke = i < k ? 'var(--acc)' : 'var(--bar)'; });
}
function popupHTML() {
  if (!timer || !timer.pop) return '';
  const st = timer.state || 'run';
  const main = st === 'idle' ? '<button class="btn" data-act="tstart">Start timer</button><div style="height:8px"></div><button class="btn ghost" data-act="tskip">Skip rest</button>'
    : st === 'run' ? '<div class="row"><button class="btn ghost" data-act="tpause">Pause</button><button class="btn" data-act="tstop">Stop</button></div>'
    : '<div class="row"><button class="btn" data-act="tresume">Resume</button><button class="btn ghost" data-act="tstop">Stop</button></div>';
  const hint = st === 'idle' ? 'Set the rest you want, then start. Applies to this set only.' : 'Hide keeps it running as a small button. Stop ends the rest and logs how long you rested.';
  return `<div class="ovl" data-act="tmin"></div>
  <div class="tpop" id="pp-card" role="dialog" aria-label="Rest timer"><button class="mini hide" data-act="tmin">Hide</button>
  <div class="pl" id="pp-label">REST</div>
  <div class="pw">${tkSvg(250)}
  <div class="pc"><b id="pp-time">0:00</b><small id="pp-sub"></small></div></div>
  ${timer.next ? `<div class="pn">Next: ${esc(timer.next)}</div>` : ''}
  <div class="row" style="margin-bottom:10px"><button class="btn ghost" data-act="t-30" style="font-size:1.125rem;padding:11px">- 30 s</button><button class="btn ghost" data-act="t+30" style="font-size:1.125rem;padding:11px">+ 30 s</button></div>
  ${main}<p style="margin:10px 0 0"><small>${hint}</small></p></div>`;
}
views.workout = p => {
  const c = cur();
  if (!c) return '<div class="card"><h3>No workout open</h3>' + homeBtn + '</div>';
  if (!p.edit) return wlHTML(c);
  return `<div class="wh"><button class="mini" data-act="exit">Cancel</button><div style="text-align:center"><b>Editing ${esc(c.name)}</b><small>Week ${c.week} &middot; ${fd(c.finishedAt)}</small></div><span style="width:56px" aria-hidden="true"></span></div>
  <div class="pad">${c.exercises.map((x, i) => exCard(c, x, i)).join('')}<button class="btn" data-act="save-edit" style="margin-top:6px">Save changes</button></div>`;
};

views.summary = p => {
  const s = sessions.find(x => x.id === p.id);
  if (!s) return '<div class="card"><h3>Session not found</h3>' + homeBtn + '</div>';
  const n = nextWorkout(), nd = dayOf(n.dayKey) || DAYS[0];
  const before = sessions.filter(o => o.id !== s.id && (o.finishedAt || 0) < (s.finishedAt || 0)).sort((a, b) => b.finishedAt - a.finishedAt);
  const lastOf = name => { for (const o of before) { const y = o.exercises.find(e => e.name === name && e.sets && e.sets.some(t => t.done)); if (y) return topSet(y); } return null; };
  const fmt = (name, t) => isNW(name) ? t.r + ' reps' : r1(dw(t.w)) + ' x ' + t.r;
  let nbN = 0;
  const rowsT = s.exercises.map(x => {
    const ts = topSet(x), sk = x.skipped || !ts;
    if (sk) return `<div class="fsx"><div class="row sumr"><b>${esc(x.name)}</b><span class="dim">Skipped</span></div></div>`;
    const bs = bestSet(x.name, s.id, s.finishedAt), nb = isPR(x, s);
    if (nb) nbN++;
    const lt = lastOf(x.name), sc = t => isNW(x.name) ? t.r : score(t.w, t.r), a = lt ? sc(lt) : 0, b = sc(ts), mx = Math.max(a, b) * 1.08 || 1;
    return `<div class="fsx"><div class="row sumr" style="flex-wrap:nowrap"><span>${nb ? '<span class="rvm" aria-label="New best"></span>' : ''}<button class="exlink" data-act="ex-open" data-n="${esc(x.name)}"><b>${esc(x.name)}</b></button></span><span class="sv">${fmt(x.name, ts)}</span></div>
    ${lt ? `<div class="dmb"><i style="width:${(a / mx * 100).toFixed(0)}%"></i><span>LAST ${fmt(x.name, lt)}</span></div>` : ''}<div class="dmb nw"><i style="width:${(b / mx * 100).toFixed(0)}%"></i><span>TODAY</span></div></div>`;
  }).join('');
  const prevSame = before.find(o => o.dayKey === s.dayKey), v1 = volume(s), v0 = prevSame ? volume(prevSame) : 0;
  const vt = v0 > 0 ? Math.round((v1 - v0) / v0 * 100) : null;
  const head = [nbN ? `<span class="rvm"></span>${nbN} new best${nbN > 1 ? 's' : ''}.` : '', vt == null ? 'First time logging this workout.' : vt === 0 ? 'Volume same as last ' + esc(s.name) + '.' : 'Volume ' + (vt > 0 ? 'up ' : 'down ') + Math.abs(vt) + '% on last ' + esc(s.name) + '.'].filter(Boolean).join(' ');
  const mins = Math.max(1, Math.round((s.finishedAt - s.startedAt) / 60000)), tm = mins >= 60 ? Math.floor(mins / 60) + ' h ' + String(mins % 60).padStart(2, '0') : mins + ' min';
  const saved = feedback.find(f => f.sid === s.id);
  const date = new Date(s.finishedAt).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();
  return `<div class="tblk"><span>MX / TRAIN</span><span>SHEET W${s.week} ${esc(s.name.toUpperCase())}</span><span>${esc(date)}</span></div>
  <h2 style="margin:0">${esc(s.name)}, week ${s.week}</h2>
  <p style="margin:8px 0 12px;font-size:1.0625rem;font-weight:600;line-height:1.35;color:var(--ink)">${head}</p>
  <div class="fst"><div><span class="m">TIME</span><b>${tm}</b></div><div><span class="m">SETS</span><b>${doneCount(s)}</b></div><div><span class="m">VOLUME</span><b>${Math.round(dw(v1)).toLocaleString()}</b></div></div>
  <div class="card" style="padding:14px 16px"><div class="row m" style="justify-content:space-between;margin:0 0 4px"><span>TOP SET VS LAST TIME</span><span>${UW().toUpperCase()} X REPS</span></div>${rowsT}
  <div class="m" style="margin:12px 0 0">TOP BAR = LAST TIME, BOTTOM BAR = TODAY, <span class="rvm" style="vertical-align:-1px"></span> = NEW BEST</div></div>
  <div class="card" id="fb-box"><b style="font-size:1rem">Anything to note?</b><textarea id="fb-text" class="big" style="margin-top:10px" placeholder="How did it feel? Pain, form, or something the app got wrong.">${esc(s.note || (saved && saved.note) || '')}</textarea>
  <div class="mchips" role="group" aria-label="Note type" style="margin-top:8px">${FB_TAGS.map(g => `<button type="button" class="ntg${saved && (saved.tags || []).includes(g) ? ' on' : ''}" data-act="nt-tag" aria-pressed="${!!(saved && (saved.tags || []).includes(g))}">${g}</button>`).join('')}</div>
  <small class="dim" style="display:block;margin-top:8px">Saved when you tap Done. Leave it empty to skip.</small></div>
  <div class="card"><span class="m">NEXT WORKOUT</span><h3 style="margin:4px 0 0">${esc(nd.name)}, week ${n.week}</h3></div>
  <div class="row sumbar" style="position:sticky;bottom:0;padding:14px 0 18px;background:linear-gradient(transparent,var(--bg) 30%);flex-wrap:nowrap;gap:8px"><button class="btn ghost" style="flex:1" data-act="edit-session" data-id="${esc(s.id)}">Edit</button><button class="btn" style="flex:1.6" data-act="summary-done" data-id="${esc(s.id)}">Done</button></div><button class="mini" style="display:block;margin:0 auto 20px;min-height:44px;background:none;border:0;color:var(--dtx)" data-act="delete-session" data-id="${esc(s.id)}">Delete this workout</button>`;
};

