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
let replacing = -1;
function exOf(x) {
  const b = slot[x.slotId] || { name: x.name, sets: x.sets.length, lo: x.extra ? 8 : 0, hi: x.extra ? 12 : 0, rest: [90, 120], cue: '', noWeight: isNW(x.name) };
  if (!x.orig && x.nw == null) return b;
  return Object.assign({}, b, { name: x.name, id: null, noWeight: x.nw != null ? x.nw : b.noWeight, side: x.orig ? false : b.side, cue: x.orig ? '' : b.cue, note: x.orig ? 'replaced for today' : b.note });
}
function replacePanel(x, i) {
  if (replacing !== i) return `<div class="row" style="margin:0 0 8px"><button class="mini" data-act="rep-open" data-i="${i}">Replace exercise</button>${x.orig ? `<button class="mini" data-act="rep-undo" data-i="${i}">Back to ${esc(x.orig)}</button>` : ''}</div>`;
  const names = [...new Set(DAYS.flatMap(d => d.exercises.map(e => e.name)))].sort();
  return `<div class="sug"><b>Replace for this workout only</b>
  <label style="margin:8px 0">New exercise<input id="rep-in" list="exlist" placeholder="Type or pick a name" autocomplete="off"></label>
  <datalist id="exlist">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
  <label class="chk" style="margin-bottom:8px"><input type="checkbox" id="rep-nw" ${x.nw ? 'checked' : ''}> Reps only, no weight</label>
  <div class="row" style="margin:0"><button class="mini" data-act="rep-apply" data-i="${i}" style="margin:0;display:inline-block;background:var(--accf);border-color:var(--accf);color:var(--onacc)">Replace</button><button class="mini" data-act="rep-cancel" data-i="${i}" style="margin:0;display:inline-block">Cancel</button></div></div>`;
}
function resetSets(x) {
  const ex = exOf(x), prev = prevFor(ex, active && active.id), n = x.sets.length;
  x.sets = [...Array(n)].map((_, k) => {
    const p = prev ? (prev.sets[k] || prev.sets[prev.sets.length - 1]) : null;
    return { w: ex.noWeight ? 0 : (p ? p.w : 0), r: p ? p.r : (ex.lo || 8), done: false };
  });
}
/* R1 set card (v3.5): finished sets as compact rows, one big card for the current set. */
function old_rows(ex, x, i, sg) {
  const po = { ps: !!x.ps };
  return (ex.noWeight ? '' : `<div class="wrow" style="margin-bottom:8px"><button class="eachtg${po.ps ? ' on' : ''}" data-act="ps-tog-e" data-i="${i}" aria-pressed="${!!po.ps}">${po.ps ? '&#10003; ' : ''}EACH SIDE</button><small class="dim">${po.ps ? 'Weights below are per side, this workout only' : 'Turn on if the weights below were per side'}</small></div>`) + `<div class="cols ${ex.noWeight ? 'nw' : ''}"><span></span>${ex.noWeight ? '' : `<span>${esc(ex.wlabel || UW())}</span>`}<span>${ex.side ? 'reps per side' : 'reps'}</span><span></span></div>`
    + x.sets.map((t, j) => setRow(ex, t, i, j)).join('');
}
function centerReps() { document.querySelectorAll('.rnums').forEach(r => { const s = r.querySelector('.rn.s'); if (s) r.scrollLeft = s.offsetLeft - (r.clientWidth - s.offsetWidth) / 2; }); }
function psTot(x, w) { const o = exOpt(x.name); if (!o.ps) return ''; const t = 2 * w + (o.bar || 0); return (o.bar ? '+ bar ' + r1(dw(o.bar)) + ' ' + UW() + ' = ' : '') + r1(dw(t)) + ' ' + UW() + ' total'; }
const edit_ = () => !!(view && view.params && view.params.edit);
function r1Sets(ex, x, i, sg, prev) {
  const sets = x.sets, cj = sets.findIndex(t => !t.done);
  const dtxt = (t, j) => {
    const p = prev ? (prev.sets[j] || prev.sets[prev.sets.length - 1]) : null; if (!p) return '';
    if (!ex.noWeight && t.w !== p.w) return (t.w > p.w ? '+' : '') + r1(dw(t.w - p.w)) + ' ' + UW() + ' vs last';
    return t.r === p.r ? 'same as last time' : (t.r > p.r ? '+' : '') + (t.r - p.r) + (Math.abs(t.r - p.r) === 1 ? ' rep' : ' reps') + ' vs last';
  };
  const po = exOpt(x.name), lastDone = sets.reduce((m, t, j) => t.done ? j : m, -1);
  const fresh = j => flashSet && flashSet.i === i && flashSet.j === j && Date.now() - flashSet.t < 1700;
  const eff = t => t.rpe ? 'RPE ' + t.rpe + (RPE_W[t.rpe] || '') : '&#10003; LOGGED';
  const doneRows = sets.map((t, j) => !t.done ? '' : `<button class="sdone${fresh(j) ? ' sfresh' : ''}" data-act="done" data-i="${i}" data-j="${j}" aria-label="Set ${j + 1} logged, ${ex.noWeight ? '' : r1(dw(t.w)) + ' ' + UW() + ', '}${t.r} reps. Tap to undo"><span class="mono dim">${j + 1}</span><span><b>${ex.noWeight ? '' : r1(dw(t.w)) + ' ' + UW() + (po.ps ? ' each' : '') + ' x '}${t.r}</b> <small class="dim">${esc(dtxt(t, j))}</small></span><span class="mono" style="color:var(--ok);font-weight:700">${eff(t)}</span></button>`).join('');
  const lt = lastDone >= 0 ? sets[lastDone] : null;
  const resultPanel = !lt || edit_() ? '' : (() => {
    const bs = bestSet(x.name, cur().id), nb = beats(lt, bs, !!ex.noWeight);
    const rest = '';
    return `<div class="resl"><div>Set ${lastDone + 1} &middot; ${esc(dtxt(lt, lastDone) || 'logged')}.${nb ? ` <span class="nbt${fresh(lastDone) ? ' pop' : ''}">NEW BEST</span>` : ''}</div>${nb ? `<div class="dim" style="font-size:0.875rem;margin-top:4px">${lt.w > bs.w ? '+' + r1(dw(lt.w - bs.w)) + ' ' + UW() : '+' + (lt.r - bs.r) + (lt.r - bs.r === 1 ? ' rep' : ' reps')} on your best (${r1(dw(bs.w))} x ${bs.r})</div>` : ''}${rpeOn() ? rpeRow(i, lastDone, lt).replace('HOW HARD', 'HOW HARD?') : ''}</div>`;
  })();
  if (cj < 0) return resultPanel + `<div class="sug" style="margin-top:8px"><span class="tag">ALL SETS LOGGED</span> Add a set below, or move to the next exercise.</div>`;
  const t = sets[cj], pv = prev ? (prev.sets[cj] || prev.sets[prev.sets.length - 1]) : null, st = incD(ex);
  const lo = ex.lo || 8, hi = ex.hi || 12;
  const cur_ = r1(dw(t.w || 0)), tryW = sg && sg.apply ? sg.apply : 0, lastW = pv ? pv.w : 0, prevW = cj > 0 && sets[cj - 1].done && sets[cj - 1].w ? sets[cj - 1].w : 0;
  const chip = (lab, w, d, on) => `<button class="rchip${on ? ' on' : ''}" data-act="wchip" data-i="${i}" data-j="${cj}" ${w != null ? 'data-w="' + w + '"' : 'data-d="' + d + '"'}>${lab}</button>`;
  const stepBtns = (act, extra) => `<div class="fstep"><button data-act="${act}" ${extra} data-d="-" aria-label="Decrease">&minus;</button><button data-act="${act}" ${extra} data-d="+" aria-label="Increase">+</button></div>`;
  const wfield = ex.noWeight ? '' : `<div class="ffield"><div class="m wrow"><span>${esc(ex.wlabel || 'WEIGHT')}</span><button class="eachtg${po.ps ? ' on' : ''}" data-act="ps-tog" data-n="${esc(x.name)}" aria-pressed="${!!po.ps}">${po.ps ? '&#10003; ' : ''}EACH SIDE</button></div><label class="fnum"><input data-act="w-in" data-i="${i}" data-j="${cj}" type="number" inputmode="decimal" step="any" min="0" value="${t.w ? cur_ : ''}" placeholder="0" aria-label="Weight of set ${cj + 1}"><span class="dim">${UW()}</span></label><div class="dim fsub" id="pstot-${i}">${po.ps ? psTot(x, t.w || 0) : (pv ? 'last time ' + r1(dw(pv.w)) : '')}</div>${stepBtns('wchip', 'data-i="' + i + '" data-j="' + cj + '"')}</div>`;
  const rfield = `<div class="ffield"><div class="m">${ex.side ? 'REPS PER SIDE' : 'REPS'}</div><label class="fnum"><input data-act="r-in" data-i="${i}" data-j="${cj}" type="number" inputmode="numeric" min="0" value="${t.r || ''}" placeholder="0" aria-label="Reps of set ${cj + 1}"></label><div class="dim fsub">${pv ? 'last time ' + pv.r : 'target ' + lo + ' to ' + hi}</div>${stepBtns('rstep', 'data-i="' + i + '" data-j="' + cj + '"')}</div>`;
  const chips = ex.noWeight ? '' : `<div class="rchips" style="margin-top:10px">${prevW && prevW !== lastW ? chip('Set ' + cj + ': ' + r1(dw(prevW)), prevW, 0, t.w === prevW) : ''}${lastW ? chip('Last ' + r1(dw(lastW)), lastW, 0, t.w === lastW) : ''}${tryW && tryW !== lastW ? chip('Try ' + r1(dw(tryW)), tryW, 0, t.w === tryW) : ''}</div>`;
  return resultPanel + `<div class="r1c"><div class="fgrid">${wfield}${rfield}</div>${chips}</div>`;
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
function logLine(ex, x, i) {
  const po = exOpt(x.name), ds = x.sets.map((t, j) => [t, j]).filter(a => a[0].done);
  if (!ds.length) return '';
  const chips = ds.map(([t, j]) => `<button class="lgc${fixSet && fixSet.i === i && fixSet.j === j ? ' on' : ''}${flashSet && flashSet.i === i && flashSet.j === j && Date.now() - flashSet.t < 1700 ? ' sfresh' : ''}" data-act="fix-open" data-i="${i}" data-j="${j}" aria-label="Set ${j + 1}: ${ex.noWeight ? '' : r1(dw(t.w)) + ' ' + UW() + ', '}${t.r} reps. Tap to fix">${ex.noWeight ? '' : r1(dw(t.w)) + (po.ps ? ' each' : '') + ' x '}${t.r}</button>`).join('');
  let panel = '';
  if (fixSet && fixSet.i === i && x.sets[fixSet.j] && x.sets[fixSet.j].done) {
    const j = fixSet.j, t = x.sets[j];
    panel = `<div class="fixp"><div class="m">FIXING SET ${j + 1}</div><div class="fgrid">${ex.noWeight ? '' : `<div class="ffield"><div class="m">${po.ps ? UW().toUpperCase() + ' EACH SIDE' : esc(ex.wlabel || 'WEIGHT')}</div><label class="fnum"><input id="fx-w" type="number" inputmode="decimal" step="any" min="0" value="${t.w ? r1(dw(t.w)) : ''}" aria-label="Weight of set ${j + 1}"><span class="dim">${UW()}</span></label></div>`}<div class="ffield"><div class="m">${ex.side ? 'REPS PER SIDE' : 'REPS'}</div><label class="fnum"><input id="fx-r" type="number" inputmode="numeric" min="0" value="${t.r || ''}" aria-label="Reps of set ${j + 1}"></label></div></div>
    <div class="row" style="gap:8px;margin-top:10px"><button class="r1go fxs" style="margin:0;height:50px;flex:1" data-act="fix-save" data-i="${i}" data-j="${j}"><span>Save set ${j + 1}</span></button><button class="mini" data-act="fix-cancel">Cancel</button><button class="mini" data-act="fix-undo" data-i="${i}" data-j="${j}">Remove log</button></div></div>`;
  }
  return panel;
}
let fixSet = null, zeroOk = null;
function setRail(ex, x, i) {
  const cj = x.sets.findIndex(t => !t.done), po = exOpt(x.name);
  const val = t => ex.noWeight ? t.r + ' reps' : r1(dw(t.w)) + ' &times; ' + t.r;
  const cells = x.sets.map((t, j) => t.done
    ? `<button class="rc f${fixSet && fixSet.i === i && fixSet.j === j ? ' on' : ''}${flashSet && flashSet.i === i && flashSet.j === j && Date.now() - flashSet.t < 1700 ? ' sfresh' : ''}" data-act="fix-open" data-i="${i}" data-j="${j}" aria-label="Set ${j + 1} logged, ${ex.noWeight ? '' : r1(dw(t.w)) + ' ' + UW() + (po.ps ? ' each' : '') + ', '}${t.r} reps. Tap to fix"><span class="rck" aria-hidden="true">${CK_S}</span>${val(t)}</button>`
    : `<span role="img" class="rc ${j === cj ? 'n' : 'u'}" aria-label="Set ${j + 1}, ${j === cj ? 'now' : 'to do'}">${j === cj ? 'Set ' + (j + 1) : j + 1}</span>`);
  return `<div class="rail" role="group" aria-label="Sets">${cells.join('<span class="rj" aria-hidden="true"></span>')}</div>`;
}
let flashSet = null, moreOpen = -1;
function exCard(c, x, i, edit) {
  const ex = exOf(x);
  const isOpen = open === i, dn = x.sets.filter(t => t.done).length, all = dn === x.sets.length && !x.skipped;
  let body = '';
  if (isOpen && x.skipped) body = `<div class="bd"><p style="margin:0 0 8px">Skipped${x.skipWhy ? ': ' + esc(x.skipWhy) : ''}. It is not counted as missed.</p><button class="mini" data-act="skip-undo" data-i="${i}">Undo skip</button></div>`;
  else if (isOpen) {
    const prev = prevFor(ex, c.id), sg = suggest(ex, prev);
    const nt = notes[x.name];
    const more = `${edit ? '' : replacePanel(x, i)}${nt ? `<div class="sug"><span class="tag">YOUR NOTE</span> ${nt.machine ? '<b>Machine:</b> ' + esc(nt.machine) + '<br>' : ''}${esc(nt.note || '')} ${(nt.tags || []).map(g => `<span class="t" style="color:${g === 'Pain' ? 'var(--rest)' : 'var(--dim)'}">${esc(g.toUpperCase())}</span>`).join(' ')} <small>(${fd(nt.at)})</small></div>` : ''}${ex.note ? `<div class="cue">${esc(ex.note)}</div>` : ''}${ex.cue ? `<div class="cue">${esc(ex.cue)}</div>` : ''}
    ${edit ? '' : `<div class="sug"><span class="tag">${sg.tag}</span> ${esc(sg.text)}${sg.apply ? `<button class="mini" data-act="apply" data-i="${i}" data-w="${sg.apply}">Use ${r1(dw(sg.apply))} ${UW()}</button>` : ''}</div>`}
    ${edit || exOf(x).noWeight ? '' : `<div class="row" style="align-items:center;margin:8px 0">${exOpt(x.name).ps ? `<label class="mono dim" style="font-size:max(12px,0.6875rem)">BAR <input data-act="bar-in" data-n="${esc(x.name)}" type="number" inputmode="decimal" step="any" min="0" value="${exOpt(x.name).bar ? r1(dw(exOpt(x.name).bar)) : ''}" placeholder="0" style="width:64px"> ${UW()}</label>` : ''}</div>`}
    <div class="row"><button class="mini" data-act="ex-open" data-n="${esc(x.name)}">History</button><button class="mini" data-act="addset" data-i="${i}">+ Set</button><button class="mini" data-act="rmset" data-i="${i}">- Set</button>${edit ? '' : `<button class="mini" data-act="warm-add" data-i="${i}">+ Warm-up</button>${(x.warm || []).length ? `<button class="mini" data-act="warm-rm" data-i="${i}">- Warm-up</button>` : ''}`}
    ${ex.noWeight ? '' : `<button class="mini" data-act="inc" data-i="${i}">Step: ${incD(ex)} ${UW()}</button>`}${edit ? '' : `<button class="mini" data-act="skip-open" data-i="${i}">Skip exercise</button>`}</div>`;
    const mo = edit || moreOpen === i;
    body = `<div class="bd">${edit ? '' : setRail(ex, x, i)}${edit ? '' : (x.warm || []).map((t, j) => warmRow(ex, t, i, j)).join('')}${edit ? old_rows(ex, x, i, sg) : logLine(ex, x, i) + r1Sets(ex, x, i, sg, prev)}
    ${edit ? '' : `<button class="morerow" data-act="more" data-i="${i}" aria-expanded="${mo}"><span>More</span><small>${mo ? 'hide' : 'notes, replace, add set, step'}</small><span aria-hidden="true">${mo ? '&#9652;' : '&#9662;'}</span></button>`}${mo ? `<div class="morebox">${more}</div>` : ''}</div>`;
  }
  const n = x.sets.length, cj = x.sets.findIndex(t => !t.done), ts = all ? topSet(x) : null;
  let nb = false;
  if (all && ts) { nb = beats(ts, bestSet(x.name, c.id, c.finishedAt), !!ex.noWeight); }
  const spec = (x.orig || x.extra || !ex.lo) ? n + (n === 1 ? ' set' : ' sets') : n + ' &times; ' + ex.lo + '-' + ex.hi + (ex.side ? ' per side' : '');
  const lab = x.skipped ? 'Skipped' : all ? 'Done' : dn > 0 || isOpen ? 'Set ' + (cj + 1) + ' of ' + n : n + (n === 1 ? ' set' : ' sets');
  const sub = all && ts ? n + ' sets, top set ' + (ex.noWeight ? '' : r1(dw(ts.w)) + ' ' + UW() + ' x ') + ts.r : (x.orig || x.extra ? n + (n === 1 ? ' set' : ' sets') : ex.sets + ' x ' + ex.lo + '-' + ex.hi) + (ex.side ? ' per side' : '') + ' &middot; rest ' + restTxt(ex.rest);
  if (!edit && !isOpen) {
    const right = x.skipped ? '<span class="m" style="margin:0">SKIPPED</span>' : all ? `${nb ? '<span class="nbt">NEW BEST</span> ' : ''}<span class="m" style="margin:0">${ts ? (ex.noWeight ? ts.r + ' REPS' : r1(dw(ts.w)) + ' X ' + ts.r) : 'DONE'}</span>` : `<span class="dim" style="white-space:nowrap">${dn ? dn + ' of ' + n + ' sets' : spec}</span>`;
    return `<button class="uprow${all ? ' done' : ''}${x.skipped ? ' skp' : ''}" data-act="toggle" data-i="${i}" aria-label="${esc(x.name)}${all ? ', done' : x.skipped ? ', skipped' : ', open'}"><span style="display:flex;align-items:center;gap:8px;min-width:0">${all ? `<span class="ck2" aria-hidden="true">${CK_S}</span>` : ''}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.name)}</span></span>${right}</button>`;
  }
  return `<section class="ex ${isOpen ? 'open' : ''} ${all ? 'complete' : ''} ${edit ? 'editing' : ''} ${x.skipped ? 'skipped' : ''}">
  <div class="exw"><button class="exh" data-act="toggle" data-i="${i}" aria-expanded="${isOpen}"><div style="flex:1;min-width:0"><b>${esc(x.name)}</b>${isOpen && !edit ? `<div class="sub">${spec}${ex.rest ? ' &middot; rest ' + fdur(ex.rest[0] * 1000) + (ex.rest[1] > ex.rest[0] ? '-' + fdur(ex.rest[1] * 1000) : '') : ''}${exOpt(x.name).ps ? ' &middot; ' + UW() + ' each side' : ''}</div>` : ` <span class="spec">&middot; ${spec}</span>`}
  ${all && ts ? `<div class="sub">${sub}</div>` : ''}${x.skipped ? '' : isOpen && !edit ? '' : `<div class="sgrow">${setStrip(x)}<span class="sgl">${all ? '&#10003; DONE' : lab}</span></div>`}${nb ? '<div class="nbest"><span class="nbt">NEW BEST</span></div>' : ''}</div>
  ${x.skipped ? '<span class="cnt">SKIPPED</span>' : ''}</button>${edit ? '' : `<button class="ndot${notes[x.name] ? ' has' : ''}" data-act="note-open" data-i="${i}" aria-label="${notes[x.name] ? 'Edit note' : 'Add note'} for ${esc(x.name)}">${notes[x.name] ? 'Note' : '+ Note'}</button>`}</div>${body}</section>`;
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
/* Dock label, also used when weight or reps change: "Log set 2 · 26 each × 12", or "Log set 2: 26 × 12" in Carbon and Dusk. */
function logTxt(x, j) {
  const t = x.sets[j], ex = exOf(x);
  if (lookOn()) return 'Log set ' + (j + 1) + ': ' + (ex.noWeight ? (t.r || 0) + ' reps' : r1(dw(t.w || 0)) + ' \u00d7 ' + (t.r || 0));
  return 'Log set ' + (j + 1) + ' \u00b7 ' + (ex.noWeight ? (t.r || 0) + ' reps' : r1(dw(t.w || 0)) + ' ' + (exOpt(x.name).ps ? 'each' : UW()) + ' \u00d7 ' + (t.r || 0));
}
function dockHTML(c) {
  const oi = open != null && c.exercises[open] && !c.exercises[open].skipped ? open : -1;
  let btn = '';
  if (oi >= 0) {
    const x = c.exercises[oi], cj = x.sets.findIndex(t => !t.done);
    if (cj >= 0) btn = `<button class="r1go dk" id="r1go-${oi}" data-act="done" data-i="${oi}" data-j="${cj}"><span id="r1go-t-${oi}">${logTxt(x, cj)}</span><span aria-hidden="true">&#10003;</span></button>`;
  }
  if (!btn) {
    const ni = c.exercises.findIndex((x, k) => k !== oi && !x.skipped && x.sets.some(t => !t.done));
    btn = ni >= 0 ? `<button class="r1go dk" data-act="toggle" data-i="${ni}"><span>Next: ${esc(c.exercises[ni].name)}</span><span aria-hidden="true">&#8594;</span></button>` : `<button class="r1go dk" data-act="finish"><span>Finish workout</span><span aria-hidden="true">&#10003;</span></button>`;
  }
  return `<div class="dock">${timer ? timerBar() : ''}<div class="dkb">${btn}</div></div>`;
}
function timerBar() {
  if (timer) {
    const st = timer.state || 'run';
    const ctl = st === 'idle' ? '<button class="mini" data-act="tstart">Start</button>' : st === 'pause' ? '<button class="mini" data-act="tresume">Resume</button>' : '<button class="mini" data-act="t+30">+30 s</button>';
    const mn = timer.min, mx = Math.max(timer.max, timer.min), pm = mx ? mn / mx * 100 : 100;
    return `<div class="tbar rb" id="rbar" role="timer" aria-live="off"><div class="tin2"><div class="row" style="flex-wrap:nowrap;justify-content:space-between;align-items:flex-end">
    <div style="min-width:0"><div class="m" id="rb-lab" style="margin:0">REST${timer.next ? ', THEN ' + esc(timer.next.replace(/,.*$/, '').toUpperCase()) : ''}</div><b id="rb-time" class="rbt">${fdur(mn * 1000)}</b></div>
    <div class="row" style="flex-wrap:nowrap;gap:8px">${ctl}<button class="mini" data-act="tskip">Skip</button></div></div>
    <div class="rbtrack"><i id="rb-fill"></i>${mx > mn ? `<b style="left:${pm.toFixed(1)}%"></b>` : ''}<b style="left:calc(100% - 2px)"></b></div>
    <div class="row m" style="margin:0;justify-content:space-between;flex-wrap:nowrap"><span>0:00</span>${mx > mn ? `<span>READY ${fdur(mn * 1000)}</span>` : ''}<span>${mx > mn ? 'MAX ' : 'READY '}${fdur(mx * 1000)}</span></div></div></div>`;
  }
  return `<div class="tbar"><div class="tin"><small>Rest timer</small><div class="row">${[60, 90, 120, 180].map(s => `<button class="mini" data-act="tpre" data-s="${s}">${fdur(s * 1000)}</button>`).join('')}</div></div></div>`;
}
views.workout = p => {
  const c = cur();
  if (!c) return '<div class="card"><h3>No workout open</h3>' + homeBtn + '</div>';
  const edit = !!p.edit;
  const cards = c.exercises.map((x, i) => exCard(c, x, i, edit));
  if (!edit) { const k = c.exercises.findIndex((x, i) => i !== open && i > (open == null || open < 0 ? -1 : open) && !x.skipped && x.sets.some(t => !t.done)); if (k >= 0) cards[k] = '<div class="m" style="margin:14px 2px 4px">UP NEXT</div>' + cards[k]; }
  return `<div class="wh"><button class="mini" data-act="exit">${edit ? 'Cancel' : 'End'}</button>
  <div style="text-align:center"><b>${edit ? 'Editing ' : ''}${esc(c.name)}</b><small>${edit ? 'Week ' + c.week + ' &middot; ' + fd(c.finishedAt) : '<span id="elapsed"></span> &middot; SET ' + Math.min(doneCount(c) + 1, totalCount(c)) + ' OF ' + totalCount(c)}</small></div><span style="width:56px" aria-hidden="true"></span>
  <div class="pbar"><i style="width:${totalCount(c) ? Math.round(doneCount(c) / totalCount(c) * 100) : 0}%"></i></div></div>
  <div class="pad">${cards.join('')}
  ${edit ? '' : '<button class="btn ghost" data-act="add-open" style="margin-top:6px">+ Add exercise</button>'}
  <button class="btn" data-act="${edit ? 'save-edit' : 'finish'}" style="margin-top:6px">${edit ? 'Save changes' : 'Finish workout'}</button>
  ${edit ? '' : '<button class="btn ghost" data-act="sw-open" style="margin-top:10px">Do another workout instead</button><button class="btn danger" data-act="cancel-workout" style="margin-top:10px">Cancel workout</button>'}</div>${edit ? '' : dockHTML(c) + popupHTML()}`;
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

