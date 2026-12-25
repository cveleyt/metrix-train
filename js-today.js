/* MetriX Train: Today and Fuel screens. Classic script, shares one global scope with the other app files. Load order matters. */
'use strict';
/* ---------- today ---------- */
/* Avatar on every root page, opens Me. */
const avBtn = () => `<button class="ibtn" data-go="me" aria-label="Open Me"><span class="n" style="font-size:1.0625rem">${esc((USER ? USER.name : 'E').charAt(0).toUpperCase())}</span></button>`;
function tilesHTML() {
  const g = settings.goals, ds = lastDays(7), t = daily[todayKey()] || {};
  const tile = (ic, col, lab, big, unit, sub, tag, chart) => `<div class="card" style="padding:14px;margin:0"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><span class="ic" style="background:color-mix(in srgb,${col} 18%,transparent);color:${col}">${ic}</span><span class="t" style="color:${col}">${tag}</span></div>
  <div class="m" style="margin-top:10px">${lab}</div><div class="n" style="font-size:2rem;margin:2px 0">${big}<span style="font-size:0.875rem;color:var(--dim)"> ${unit}</span></div><div class="dim" style="font-size:max(12px,0.75rem);margin-bottom:8px">${sub}</div>${chart}</div>`;
  const sp = t.steps == null ? 0 : Math.round(t.steps / g.steps * 100);
  return `<div class="two">${tile('MV', 'var(--move)', 'MOVE', t.steps == null ? '-' : t.steps.toLocaleString(), 'steps', 'Goal ' + g.steps.toLocaleString(), t.steps == null ? 'NOT LOGGED' : sp + '%', miniBars(ds.map(k => (daily[k] || {}).steps), 'var(--move)', 130, 40, g.steps, 'Steps, last 7 days'))}
  ${tile('RS', 'var(--rest)', 'REST', t.sleep == null ? '-' : sleepTxt(t.sleep), '', 'Goal ' + g.sleep + ' h, last night', t.sleep == null ? 'NOT LOGGED' : metV(t.sleep, g.sleep) ? 'MET' : 'SHORT', miniBars(ds.map(k => (daily[k] || {}).sleep), 'var(--rest)', 130, 40, g.sleep, 'Sleep, last 7 days'))}</div>`;
}
const tilesAll = () => tilesHTML() + bodyTile();
function weekStrip() {
  const mon = mondayOf(todayKey()), tk = todayKey();
  return `<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:16px 0">${[0, 1, 2, 3, 4, 5, 6].map(n => {
    const k = kAdd(mon, n), i = dayInfo(k), today = k === tk, fut = k > tk;
    return `<button data-act="open-day" data-k="${k}" style="text-align:center" aria-label="${kLong(k)}${i.logged ? ', ' + i.hit + ' of ' + i.of : ''}"><div class="m" style="${today ? 'color:var(--ink)' : ''}">${kDate(k).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 1)}</div>${tickRing(42, i.logged && i.of ? i.hit / i.of : 0, today ? 'var(--acc)' : 'var(--move)', '', 24, 2.5, 7)}<div class="m" style="margin-top:2px;${today ? 'color:var(--ink)' : ''}">${fut ? '' : i.logged ? i.hit + '/' + i.of : '-'}</div></button>`;
  }).join('')}</div>`;
}
function resumeCard() {
  return active ? `<div class="card hl"><span class="tag">IN PROGRESS</span><h3>${esc(active.name)}</h3><p>Week ${active.week}, ${doneCount(active)}/${totalCount(active)} sets done</p>
  <div class="row"><button class="btn" data-act="resume">Resume</button><button class="btn ghost" data-act="discard">Discard</button></div></div>` : '';
}
function refreshRings() { const a = $('#tg'); if (a) a.innerHTML = todayGauges(); }
function backupBanner() {
  if (!sessions.length) return '';
  const lb = settings.lastBackup || 0, d = Math.floor((Date.now() - lb) / 864e5);
  if (lb && d < 7) return '';
  return `<div class="card" style="margin:12px 0 0"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:10px"><div><b>Backup due</b><br><small>${lb ? 'Last backup ' + d + ' days ago.' : 'No backup yet.'} ${window.MXSYNC && window.MXSYNC.has() ? 'Cloud sync keeps a copy, but a file backup is your safety net.' : 'Your data lives only on this phone.'}</small></div><div style="display:flex;gap:6px"><button class="mini" data-act="backup-later">Later</button><button class="mini" data-act="export">Export</button></div></div></div>`;
}
/* ---------- Today (direction A) ---------- */
let tapeSel = null, sessOpen = false;
const SVG_BM = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4z"/></svg>', SVG_SCAN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16"/></svg>', SVG_SRCH = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4-4"/></svg>';
const SVG_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const SVG_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>';
function gaugeData() {
  const k = todayKey(), g = settings.goals, d = daily[k] || {}, f = foodTot(k), out = [];
  if (g.steps > 0) out.push({ id: 'move', lab: 'Move', col: 'var(--move)', v: d.steps, pct: d.steps == null ? 0 : d.steps / g.steps, big: d.steps == null ? '-' : d.steps >= 1000 ? (d.steps / 1000).toFixed(1) + 'k' : String(d.steps), sub: 'of ' + (+(g.steps / 1000).toFixed(1)) + 'k steps today', tgt: (g.steps >= 1000 ? g.steps / 1000 + 'k' : g.steps), esub: 'steps to go today', say: 'steps', gap: g.steps - (d.steps || 0), unit: ' steps' });
  if (g.sleep > 0) out.push({ id: 'rest', lab: 'Rest', col: 'var(--rest)', v: d.sleep, pct: d.sleep == null ? 0 : d.sleep / g.sleep, big: d.sleep == null ? '-' : sleepTxt(d.sleep).replace(' ', '').replace(/m$/, ''), sub: 'of ' + g.sleep + ' h last night', tgt: g.sleep + 'h', esub: 'to log, last night', say: 'sleep', gap: 0, unit: '' });
  if (g.protein > 0) out.push({ id: 'prot', lab: 'Protein', col: 'var(--prot)', v: f.p || null, pct: f.p / g.protein, big: f.p ? Math.round(f.p) + '' : '-', sub: 'of ' + g.protein + ' g today', tgt: String(g.protein), esub: 'g to go today', say: 'protein', gap: g.protein - f.p, unit: ' g of protein' });
  if (g.calories > 0) out.push({ id: 'kcal', lab: 'Energy', col: 'var(--kcal)', v: f.kcal || null, pct: f.kcal / g.calories, big: f.kcal ? Math.round(f.kcal).toLocaleString() : '-', sub: 'of ' + g.calories.toLocaleString() + ' kcal today', tgt: g.calories.toLocaleString(), esub: 'kcal to go today', say: 'energy', gap: g.calories - f.kcal, unit: ' kcal' });
  return out;
}
function todaySentence(gs) {
  const have = gs.filter(x => x.v != null);
  if (!gs.length) return 'Set your targets in Me to see how today is going.';
  const hr = new Date().getHours(), td = daily[todayKey()] || {}, wts = Object.keys(daily).some(k => daily[k] && daily[k].weight > 0);
  if (hr < 11 && wts && !(td.weight > 0)) return 'Morning. Log your weigh-in first.';
  if (!have.length) return hr < 18 ? 'Nothing logged yet today. Start with your first meal.' : 'Nothing logged yet today. Add your meals and steps.';
  const open = gs.filter(x => x.pct < TOL() - 1e-9 && x.id !== 'rest' && x.id !== 'kcal' && !(x.id === 'move' && x.v == null && hr < 18));
  if (!open.length) return gs.every(x => x.pct >= TOL() - 1e-9 || x.v == null) ? 'Every target you have logged today is met at ' + Math.round(TOL() * 100) + '%.' : 'Protein and steps are on target today.';
  const w = open.sort((a, b) => a.pct - b.pct)[0];
  if (w.v == null) return (w.lab === 'Move' ? 'Steps are' : w.lab + ' is') + ' not logged yet today.';
  { const gl = Math.round(w.v + w.gap), u = w.say === 'protein' ? ' g' : ''; return (w.lab === 'Move' ? 'Steps are' : w.lab + ' is') + ' the gap: ' + Math.round(w.v).toLocaleString() + ' of ' + gl.toLocaleString() + u + ', ' + Math.round(w.gap).toLocaleString() + u + ' to go.'; }
}
function solidRing(p, col, txt, sz = 72, w = 8, empty) {
  const r = (sz - w) / 2, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, p));
  if (empty) return `<svg width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}" aria-hidden="true"><circle cx="${sz / 2}" cy="${sz / 2}" r="${r}" fill="none" stroke-width="2" stroke-dasharray="4 5" style="stroke:var(--dim)"/><text x="50%" y="50%" dy=".35em" text-anchor="middle" style="fill:var(--dim);font-size:0.9375rem;font-weight:700">${txt}</text></svg>`;
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}" aria-hidden="true"><circle cx="${sz / 2}" cy="${sz / 2}" r="${r}" fill="none" stroke-width="${w}" style="stroke:var(--g3)"/>${f > 0 ? `<circle cx="${sz / 2}" cy="${sz / 2}" r="${r}" fill="none" stroke-width="${w}" stroke-linecap="round" style="stroke:${col}" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${sz / 2} ${sz / 2})"/>` : ''}<text x="50%" y="52%" text-anchor="middle" dominant-baseline="middle" style="fill:var(--ink)" font-size="16" font-weight="800" font-family="inherit">${esc(txt)}</text></svg>`;
}
function todayGauges() {
  const gs = gaugeData();
  const cells = gs.map(x => {
    const emp = x.v == null, big = emp ? '-' : x.big, g0 = settings.goals, gl = x.id === 'prot' ? g0.protein : x.id === 'move' ? g0.steps : x.id === 'kcal' ? g0.calories : g0.sleep;
    const sub = emp ? 'NOT LOGGED' : x.id === 'kcal' ? (x.pct > 1.1 ? 'HIGH' : x.pct >= 0.9 ? 'MET' : new Date().getHours() < 21 ? 'SO FAR' : 'LOW') : metV(x.v, gl) ? 'MET' : x.id === 'move' ? (Math.round((gl - x.v) / 100) / 10) + 'K TO GO' : x.id === 'prot' ? Math.round(gl - x.v) + ' G TO GO' : Math.round((gl - x.v) * 60) + ' MIN SHORT';
    const st = emp ? 'not logged' : x.id === 'kcal' ? (x.pct < 0.9 ? 'low' : x.pct > 1.1 ? 'high' : 'in band') : metV(x.v, x.id === 'prot' ? settings.goals.protein : x.id === 'move' ? settings.goals.steps : settings.goals.sleep) ? 'met at ' + Math.round(TOL() * 100) + '%' : 'to go';
    const lab = x.lab + ', ' + (emp ? 'not logged, goal ' + x.tgt : x.big + ', ' + x.sub + ', ' + st);
    return `<button class="gc" data-act="ring-info" data-t="${esc(lab)}" aria-label="${esc(lab)}">${solidRing(emp ? 0 : Math.min(1, x.pct), x.col, big, undefined, undefined, emp)}<div style="font-size:0.875rem;font-weight:700;margin-top:6px">${x.lab}</div><div class="gs m" style="margin:2px 0 0">${esc(sub)}</div></button>`;
  }).join('');
  return `<p class="sent" id="tsent">${esc(todaySentence(gs))}</p><div class="gg">${cells}</div>`;
}
function usualFor(slot) {
  const since = kAdd(todayKey(), -60), cnt = {};
  Object.keys(food).filter(k => k >= since && k < todayKey()).forEach(k => dayFood(k).forEach(e => {
    if (mealOf(e) !== slot || !e.name) return; const n = e.name.trim().toLowerCase();
    const c = cnt[n] || (cnt[n] = { n: 0, e: null }); c.n++; if (!c.e || e.t > c.e.t) c.e = e;
  }));
  const best = Object.values(cnt).filter(c => c.n >= 2).sort((a, b) => b.n - a.n || b.e.t - a.e.t)[0];
  return best ? best.e : null;
}
function weekStrip() {
  const tk = todayKey(), idx = (kDate(tk).getDay() + 6) % 7, keys = [...Array(7).keys()].map(i => kAdd(tk, i - idx)), tot = DAYS.length || 5;
  const did = keys.filter(k => sessions.some(s => dkey(s.finishedAt) === k)).length;
  const cells = keys.map((k, i) => {
    const tr = sessions.some(s => dkey(s.finishedAt) === k), td = k === tk, fu = k > tk;
    const mk = tr ? `<span class="wd on"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>` : td ? '<span class="wd td"></span>' : '<span class="wd fu"></span>';
    return `<div><div class="mono dim" style="font-size:max(12px,0.625rem)">${'MTWTFSS'[i]}</div><div style="margin:5px 0">${mk}</div><div class="mono" style="font-size:max(12px,0.625rem);${td ? 'color:var(--acc);font-weight:700' : 'color:var(--dim)'}">${td ? 'TODAY' : kDate(k).getDate()}</div></div>`;
  }).join('');
  return `<div class="card" style="margin-top:12px"><div class="row"><span class="m">THIS WEEK</span><span class="mono dim" style="font-size:max(12px,0.6875rem)">${did} OF ${tot} WORKOUTS</span></div><div class="wk7" role="img" aria-label="${did} of ${tot} workouts this week">${cells}</div><div class="dim" style="font-size:max(12px,0.7812rem);margin-top:10px">Filled = trained. Ring = today. Dashed = not yet.</div></div>`;
}
function bodyStrip() {
  const tk = todayKey(), pts = [];
  for (let n = -27; n <= 0; n++) { const k = kAdd(tk, n), d = daily[k]; if (d && d.weight > 0) pts.push([n, d.weight]); }
  const goal = settings.goals.weight > 0 ? settings.goals.weight : 0;
  if (!pts.length) return `<div class="card" style="margin-top:12px"><span class="m">BODY, 7-DAY AVERAGE</span><p style="margin:8px 0 0">Your weight trend appears here after a few weigh-ins. Tap Weigh-in above.</p></div>`;
  const avg = (a, b) => { const w = pts.filter(p => p[0] > a && p[0] <= b); return w.length ? w.reduce((s, p) => s + p[1], 0) / w.length : null; };
  const now = avg(-7, 0), prev = avg(-14, -7), rate = now != null && prev != null ? now - prev : null;
  const rtag = rate == null ? 'NEED 2 WEEKS' : Math.abs(rate) < 0.05 ? 'FLAT' : (rate < 0 ? 'DOWN ' : 'UP ') + r1(Math.abs(dw(rate))) + ' ' + UW().toUpperCase() + ' / WK';
  let eta = '';
  if (goal && now != null && rate != null && Math.abs(rate) >= 0.05 && Math.sign(goal - now) === Math.sign(rate)) eta = 'about ' + Math.max(1, Math.round(Math.abs((goal - now) / rate))) + ' weeks at this rate';
  let chart = '';
  if (pts.length >= 3) {
    const W = 340, H = 70, vs = pts.map(p => p[1]).concat(goal ? [goal] : []), lo = Math.min(...vs), hi = Math.max(...vs), rg = (hi - lo) || 1;
    const X = n => 4 + (n + 27) / 27 * (W - 8), Y = v => 8 + (hi - v) / rg * (H - 22);
    const ma = pts.map((p, i) => { const w = pts.slice(Math.max(0, i - 6), i + 1); return [X(p[0]), Y(w.reduce((a, q) => a + q[1], 0) / w.length)]; });
    const gy = goal ? Y(goal) : 0;
    chart = `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;margin-top:10px" role="img" aria-label="Weight trend, last 4 weeks">${goal ? `<defs><pattern id="hz" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.4" height="6" style="fill:var(--dim)"/></pattern></defs><rect x="0" y="${(gy - 6).toFixed(1)}" width="${W}" height="12" fill="url(#hz)" opacity=".45"/><line x1="0" y1="${gy.toFixed(1)}" x2="${W}" y2="${gy.toFixed(1)}" style="stroke:var(--dim)" stroke-dasharray="4 4"/><text x="${W - 2}" y="${Math.max(10, gy - 8).toFixed(1)}" text-anchor="end" style="fill:var(--dim);font:600 11px var(--mono)">GOAL ${esc(String(r1(dw(goal))))}</text>` : ''}${pts.map(p => `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="1.8" style="fill:var(--dim)"/>`).join('')}<polyline points="${ma.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}" fill="none" style="stroke:var(--acct)" stroke-width="2.5"/></svg>`;
  }
  return `<div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><span class="m" style="margin:0">BODY, 7-DAY AVERAGE</span><span class="otg">${rtag}</span></div>
  <div class="row" style="align-items:flex-end;justify-content:space-between;margin-top:8px;flex-wrap:nowrap"><span class="n" style="font-size:2.25rem;line-height:1">${r1(dw(now != null ? now : pts[pts.length - 1][1]))} <small class="dim" style="font-size:0.9375rem;font-weight:500">${UW()}</small></span>${goal ? `<span class="dim" style="font-size:max(12px,0.8125rem);text-align:right">Goal ${esc(String(r1(dw(goal))))} ${UW()}${eta ? '<br>' + eta : ''}</span>` : ''}</div>${chart}</div>`;
}
const SVG_CK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function doneToday() { const k = todayKey(); return sortedDesc().find(s => dkey(s.finishedAt) === k) || null; }
function doneCard(s) {
  const nb = []; s.exercises.forEach(x => { if (x.skipped) return; const ts = topSet(x); if (isPR(x, s)) nb.push(x.name); });
  const mins = s.startedAt && s.finishedAt > s.startedAt ? Math.round((s.finishedAt - s.startedAt) / 60000) : 0;
  return `<div class="sess dnc"><div class="row" style="justify-content:space-between"><span class="m dtag">${SVG_CK} DONE TODAY</span><span class="m">${esc(fd(s.finishedAt).toUpperCase())}${mins ? ' &middot; ' + mins + ' MIN' : ''}</span></div>
  <div class="n" style="font-size:2.125rem;margin:8px 0 4px">${esc(s.name)}</div><div style="font-weight:600">${doneCount(s)} sets &middot; ${Math.round(dw(volume(s))).toLocaleString()} ${UW()} volume</div>
  ${nb.length ? `<div style="margin-top:8px"><span class="tag">NEW BEST</span> <small class="dim">${esc(nb.slice(0, 3).join(', '))}</small></div>` : ''}
  <div class="row" style="gap:8px;margin-top:14px;flex-wrap:nowrap"><button class="btn" style="flex:1" data-act="view-sum" data-id="${esc(s.id)}">View summary</button><button class="btn ghost" style="flex:1" data-act="edit-session" data-id="${esc(s.id)}">Edit</button></div></div>`;
}
function tdays() { const s = settings.tdays; if (Array.isArray(s) && s.length) return s; const n = DAYS.length; return n <= 3 ? [1, 3, 5] : n === 4 ? [1, 2, 4, 5] : n === 5 ? [1, 2, 3, 4, 5] : n === 6 ? [1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4, 5, 6]; }
const WDN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function restInfo() {
  if (active || doneToday()) return null;
  const tk = todayKey(), wd = kDate(tk).getDay(), td = tdays(), wk0 = mondayOf(tk);
  const doneWk = sessions.filter(s => { const k = dkey(s.finishedAt); return k >= wk0 && k <= tk; }).length;
  if (td.includes(wd) && doneWk < DAYS.length) return null;
  let nd = 1; while (nd < 8 && !td.includes((wd + nd) % 7)) nd++;
  return { when: nd === 1 ? 'tomorrow' : 'on ' + WDN[(wd + nd) % 7], weekDone: doneWk >= DAYS.length };
}
function deloadLine() {
  if (typeof deloadOn === 'function' && deloadOn()) return '<div class="dlrow"><span>Deload week is on: half the sets, same weights</span><button class="mini lnk" data-act="deload-review">Details</button></div>';
  return typeof deloadSuggest === 'function' && deloadSuggest() ? '<div class="dlrow"><span>Deload suggested after 4 hard weeks</span><button class="mini lnk" data-act="deload-review">Review</button></div>' : '';
}
const QI = { food: '<path d="M12 3c4 4 6 7 6 10a6 6 0 0 1-12 0c0-3 2-6 6-10z"/>', wt: '<path d="M5 20h14l-2-12H7zM9 8a3 3 0 0 1 6 0"/>', ci: '<circle cx="12" cy="12" r="9"/><path d="M8 14c1 2 7 2 8 0M9 9.5h.01M15 9.5h.01"/>', pill: '<rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-35 12 12)"/>', tr: '<path d="M3 9v6M7 6v12M17 6v12M21 9v6M7 12h10"/>', me: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>' };
function quickAdd() {
  const row = (ic, t, s, a, tag, data) => `<button class="qa" data-act="${a}" ${data || ''}><span class="ic"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${QI[ic]}</svg></span><span style="flex:1">${t}<small class="dim">${s}</small></span>${tag ? `<span class="m" style="color:var(--ok);font-weight:700">${tag}</span>` : ''}</button>`;
  const dtd = !active && doneToday(), nn = esc((dayOf(nextWorkout().dayKey) || DAYS[0]).name);
  showModal(`<div class="m" style="color:var(--acct)">QUICK ADD</div><div style="margin-top:6px">
  ${row('food', 'Log food', 'Type, scan or pick a saved food', 'qa-food')}${row('wt', 'Weight and steps', 'Today\'s numbers', 'qa-log')}${row('ci', 'Check-in', 'Four taps on how you feel', 'qa-ci')}
  ${row('pill', 'Supplements', 'Tick your stack, sleep times', 'qa-daily')}${dtd ? row('tr', esc(dtd.name) + ' done today', 'Next: ' + nn + '. Tap to see the summary', 'view-sum', 'DONE', 'data-id="' + esc(dtd.id) + '"') : row('tr', active ? 'Resume workout' : 'Start workout', active ? esc(active.name) : 'Next up: ' + nn, active ? 'resume' : 'qa-start')}${row('me', 'Settings', 'Profile, goals, program, theme', 'qa-me')}</div>`);
  const m = $('#mdl'); if (m) m.classList.add('sheet');
}
function homeAct(a, el) {
  switch (a) {
    case 'theme-flip': { const light = document.documentElement.dataset.theme === 'light'; settings.theme = light ? 'dark' : 'light'; saveSettings(); applyTheme(); render(); return true; }
    case 'tape-sel': tapeSel = el.dataset.k; render(); return true;
    case 'food-edit': foodEdit(el.dataset.id); return true;
    case 'ef-meal': efMeal = el.dataset.v; el.parentNode.querySelectorAll('button').forEach(b => { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); return true;
    case 'food-save': {
      const k = fuelK(), e = dayFood(k).find(x => x.id === el.dataset.id); if (!e) { closeModal(); return true; }
      const num = key => { const v = parseFloat(String($('#ef-' + key).value).replace(',', '.')); return isNaN(v) || v < 0 ? 0 : Math.round(v * 10) / 10; };
      const nm = ($('#ef-name').value || '').trim();
      Object.assign(e, { name: nm, kcal: Math.round(num('kcal')), p: num('p'), c: num('c'), f: num('f'), fi: num('fi'), m: efMeal || mealOf(e), u: Date.now() });
      saveFood(); closeModal(); toast('Entry updated'); render(); return true;
    }
    case 'food-rm': { const k = fuelK(); markFoodDel(el.dataset.id); food[k] = dayFood(k).filter(e => e.id !== el.dataset.id); if (!food[k].length) delete food[k]; saveFood(); closeModal(); toast('Entry removed'); render(); return true; }
    case 'fd-quick': revealNums(); setTimeout(() => { const i = $('#fd-kcal'); if (i) i.focus(); }, 50); return true;
    case 'fd-nums': case 'fd-mealtog': { const box = $(a === 'fd-nums' ? '#fd-numbers' : '#fd-mealbox'); if (box) { box.hidden = !box.hidden; el.setAttribute('aria-expanded', !box.hidden); el.innerHTML = el.innerHTML.replace(/[\u25BE\u25B4]|&#9662;|&#9652;/, box.hidden ? '\u25BE' : '\u25B4'); } return true; }
    case 'train-more': trainAll = !trainAll; render(); return true;
    case 'sess-toggle': sessOpen = !sessOpen; render(); return true;
    case 'qa-open': quickAdd(); return true;
    case 'qa-food': closeModal(); go('fuel'); setTimeout(() => { const i = $('#fd-name'); if (i) i.focus(); }, 80); return true;
    case 'qa-log': closeModal(); go('home'); setTimeout(() => act('log-tile', { dataset: { f: 'weight' } }), 80); return true;
    case 'qa-ci': closeModal(); ciModal(); return true;
    case 'qa-daily': closeModal(); wSheet(stackCard() + sleepCard()); return true;
    case 'qa-start': closeModal(); act('start', el); return true;
    case 'qa-me': closeModal(); go('me'); return true;
    case 'go-trends': go('trends'); return true;
    case 'view-sum': closeModal(); go('summary', { id: el.dataset.id }); return true;
  }
  return false;
}
function recentList() {
  const l = sortedDesc().slice(0, 3); if (!l.length) return '<p>No workouts logged yet. Your first one sets the baseline.</p>';
  return l.map(s => `<button class="card rcw" data-act="view-sum" data-id="${esc(s.id)}"><div><b>${esc(s.name)}</b><br><small class="dim">${esc(fd(s.finishedAt))} &middot; ${doneCount(s)} sets, ${Math.round(dw(volume(s))).toLocaleString()} ${UW()}</small></div><span class="dim">&rsaquo;</span></button>`).join('');
}
let trainSeg = 'plan', trainSel = null, trainAll = false;
/* "Mon 23" inside this calendar week, the full date before it, so an old week never reads as this one. */
const fdWk = t => mondayOf(dkey(t)) === mondayOf(todayKey()) ? new Date(t).toLocaleDateString(undefined, { weekday: 'short' }) + ' ' + new Date(t).getDate() : fd(t);
function lastTry(e) {
  const pv = prevFor(e); if (!pv || e.noWeight) return pv ? (pv.sets.reduce((b, t) => t.r > b.r ? t : b, pv.sets[0]).r + ' reps') : 'first time';
  const top = pv.sets.reduce((b, t) => (t.w > b.w || (t.w === b.w && t.r > b.r)) ? t : b, pv.sets[0]), sg = suggest(e, pv), tw = sg.apply || top.w;
  return tw !== top.w ? r1(dw(top.w)) + ' &rarr; ' + r1(dw(tw)) : r1(dw(top.w)) + ' &times; ' + top.r;
}
views.train = p => {
  const n = nextWorkout(), dtd = doneToday();
  const picker = p.picker ? `<div class="card"><h3>Change what is next</h3><label>Week<input id="pk-week" type="number" min="1" inputmode="numeric" value="${n.week}"></label>
    <label>Workout<select id="pk-day">${DAYS.map(x => `<option value="${x.key}" ${x.key === n.dayKey ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    <div class="row"><button class="btn" data-act="pick-apply">Use this</button><button class="btn ghost" data-act="pick-cancel">Cancel</button></div></div>` : '';
  const W = P.weeks || 8, cw = Math.min(n.week, W);
  const bar = `<div class="blk" role="img" aria-label="Week ${cw} of ${W}">${[...Array(W)].map((_, k) => `<i class="${k + 1 < cw ? 'f' : k + 1 === cw ? 'n' : 'h'}"></i>`).join('')}</div><div class="row m" style="justify-content:space-between;margin:4px 0 0"><span>W1</span><span>W${cw} NOW</span><span>W${W} REVIEW</span></div>`;
  const seg = `<div class="seg3" role="tablist">${[['plan', 'Plan'], ['history', 'History'], ['exercises', 'Exercises']].map(([k, l]) => `<button role="tab" aria-selected="${trainSeg === k}" class="${trainSeg === k ? 'on' : ''}" data-act="train-seg" data-k="${k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (trainSeg === 'plan') {
    const done = {}; sessions.filter(s => s.week === n.week).forEach(s => { done[s.dayKey] = s; });
    const sel = trainSel && DAYS.some(d => d.key === trainSel) && !done[trainSel] ? trainSel : n.dayKey;
    const rows = DAYS.map(d => {
      const s = done[d.key];
      if (s) return `<button class="li2" data-act="open-session" data-id="${esc(s.id)}"><div><b>${esc(d.name)}</b><div class="dim sm">${esc(fdWk(s.finishedAt))} &middot; ${doneCount(s)} sets &middot; ${Math.round(dw(volume(s))).toLocaleString()} ${UW()}</div></div><span class="tag dn2"><span class="ck2" aria-hidden="true">${CK_S}</span>DONE</span></button>`;
      if (d.key === sel && !active) {
        const ex = d.exercises;
        return `<div class="card hero2"><div class="row" style="justify-content:space-between"><b style="font-size:1.375rem">${esc(d.name)}</b><span class="tag fill">${d.key === n.dayKey ? (dtd ? 'NEXT' : 'NEXT, TODAY') : 'PICKED'}</span></div>
        <div class="row m" style="justify-content:space-between;margin:12px 0 4px"><span>EXERCISE</span><span>LAST &rarr; TRY</span></div>
        ${(trainAll ? ex : ex.slice(0, 3)).map(e => `<div class="li2 st"><span><button class="exlink" data-act="ex-open" data-n="${esc(e.name)}">${esc(e.name)}</button> <span class="dim sm nw">${e.sets} &times; ${e.lo === e.hi ? e.lo : e.lo + '-' + e.hi}</span></span><b class="nw">${lastTry(e)}</b></div>`).join('')}
        ${ex.length > 3 ? `<button class="li2 st" data-act="train-more" aria-expanded="${trainAll}"><span class="dim">${trainAll ? 'Show less' : 'and ' + (ex.length - 3) + ' more'}</span><span class="chev" aria-hidden="true">${trainAll ? '&#9652;' : '&rsaquo;'}</span></button>` : ''}
        <button class="btn" style="margin-top:10px" data-act="start" data-k="${d.key}">Start ${esc(d.name)} &#8594;</button></div>`;
      }
      return `<button class="li2" data-act="train-pick" data-k="${d.key}"><div><b>${esc(d.name)}</b><div class="dim sm">${d.exercises.length} exercises &middot; ${d.exercises.reduce((a, e) => a + e.sets, 0)} sets</div></div><span class="tag dash">TO DO</span></button>`;
    });
    const isH = r => r.startsWith('<div class="card hero2'), dn = rows.filter(r => r.includes('data-act="open-session"')), td = rows.filter(r => !isH(r) && !r.includes('data-act="open-session"'));
    body = `${resumeCard()}${picker}${dn.length ? `<div class="card list2">${dn.join('')}</div>` : ''}${rows.find(isH) || ''}${td.length ? `<div class="card list2">${td.join('')}</div>` : ''}
    <div class="card list2"><button class="li2" data-go="prog"><span>Edit program</span><span class="chev">&rsaquo;</span></button><button class="li2" data-go="info"><span>Program guide and pain rules</span><span class="chev">&rsaquo;</span></button><button class="li2" data-act="tdays-open"><span>Training days</span><span class="dim sm">${tdays().length} a week <span class="chev">&rsaquo;</span></span></button><button class="li2" data-act="picker"><span>Change what is next</span><span class="chev">&rsaquo;</span></button></div>`;
  } else if (trainSeg === 'history') {
    body = recentList();
  } else {
    const names = [...new Set([...DAYS.flatMap(d => d.exercises.map(e => e.name)), ...sessions.flatMap(s => s.exercises.map(x => x.name))])];
    body = `<div class="card list2">${names.map(nm => { const b = bestSet(nm); return `<button class="li2" data-act="ex-open" data-n="${esc(nm)}"><span>${esc(nm)}</span><span class="dim sm" style="white-space:nowrap">${b ? (isNW(nm) ? b.r + ' reps' : r1(dw(b.w)) + ' &times; ' + b.r) : 'not logged'} <span class="chev">&rsaquo;</span></span></button>`; }).join('')}</div>`;
  }
  return `<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div><h2 style="margin:0">Train</h2><div class="dim" style="margin-top:4px">${esc((P.name || 'Program').replace(/ program$/i, ''))} &middot; week ${cw} of ${W}</div></div>${avBtn()}</div>
  ${bar}${seg}${body}`;
};

/* ---------- shared data patterns (v3.7): tick gauge line, goal bars (filled = hit, outline = missed) ---------- */
function goalBars(vals, goal, col, labels, label) {
  const W = 300, H = 70, mx = Math.max(goal, ...vals.filter(v => v != null), 1) * 1.12, n = vals.length, bw = W / n;
  const bars = vals.map((v, i) => { if (v == null) return `<circle cx="${(i * bw + bw / 2).toFixed(1)}" cy="${H - 4}" r="2.5" style="fill:var(--dim)" opacity=".6"/>`; const bh = Math.max(3, v / mx * (H - 4)), x = i * bw + 5, w = bw - 10, y = H - bh; return metV(v, goal) ? `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" style="fill:${col}"/>` : `<rect x="${(x + 1).toFixed(1)}" y="${(y + 1).toFixed(1)}" width="${(w - 2).toFixed(1)}" height="${(bh - 2).toFixed(1)}" rx="4" fill="none" style="stroke:${col}" stroke-width="2"/>`; }).join('');
  const gy = H - goal / mx * (H - 4);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block" role="img" aria-label="${esc(label)}">${bars}<line x1="0" x2="${W}" y1="${gy.toFixed(1)}" y2="${gy.toFixed(1)}" stroke="var(--dim)" stroke-dasharray="4 4"/></svg><div class="mono dim" style="display:flex;font-size:max(12px,0.5938rem);margin-top:4px">${labels.map(l => `<span style="flex:1;text-align:center">${l}</span>`).join('')}</div>`;
}
const dayInit = k => 'SMTWTFS'[kDate(k).getDay()];
function pbar(v, goal, col, h) {
  const over = goal > 0 && v > goal * 1.1;
  return `<div style="height:${h}px;border-radius:99px;background:var(--g3);overflow:hidden" aria-hidden="true"><div style="width:${goal > 0 ? Math.min(100, v / goal * 100).toFixed(0) : 0}%;height:100%;border-radius:99px;background:${col}"></div></div>`;
}
function leftTxt(v, goal, unit) {
  if (!(goal > 0)) return 'No goal set';
  const r = goal - v, u = unit ? ' ' + unit : '';
  if (r <= 0) return 'Met' + (v - goal >= 1 ? ', ' + Math.round(v - goal).toLocaleString() + u + ' above' : '');
  return Math.round(r).toLocaleString() + u + ' to go' + (metV(v, goal) ? ', met' : '');
}
function fuelStatus(t, g, k0) {
  const head = '';
  let say;
  if (!t.kcal && !t.p) say = 'Nothing logged yet today. Add what you ate below.';
  else if (g.protein > 0) {
    const fr = fatR(g);
    say = metV(t.p, g.protein) ? 'Protein is met at ' + Math.round(t.p) + ' of ' + g.protein + ' g.' : 'Protein is the gap: ' + Math.round(t.p) + ' of ' + g.protein + ' g, ' + Math.round(g.protein - t.p) + ' g to go.';
    if (metV(t.p, g.protein) && fr && t.f > 0 && t.f < fr[0]) say += ' Fat is the gap: ' + Math.round(fr[0] - t.f) + ' g to reach the low end of your range.';
  }
  else say = Math.round(t.kcal).toLocaleString() + ' kcal logged today.';
  const tolP = Math.round((g.protein || 0) * TOL()), pp = g.protein > 0 ? Math.min(100, t.p / g.protein * 100) : 0;
  const ptag = !(g.protein > 0) ? '' : !t.p ? '<span class="otg dash">NOT LOGGED</span>' : metV(t.p, g.protein) ? '<span class="otg fill">MET</span>' : otag(Math.round(g.protein - t.p) + ' G TO GO', false);
  const hero = `<div role="img" aria-label="Protein ${Math.round(t.p)} grams${g.protein > 0 ? ' of ' + g.protein + ', ' + leftTxt(t.p, g.protein, 'g') : ''}"><div class="m" style="margin:0">PROTEIN</div>
  <div class="row" style="align-items:baseline;justify-content:flex-start;gap:8px;margin-top:6px;flex-wrap:nowrap"><span class="n" style="font-size:3.25rem;line-height:1">${Math.round(t.p)}</span><span class="dim">${g.protein > 0 ? 'of ' + g.protein + ' g' : 'g'}</span><span style="margin-left:auto">${ptag}</span></div>
  ${g.protein > 0 ? `<div class="gbar" style="margin:14px 0 4px;height:12px"><i style="width:${pp.toFixed(0)}%;background:var(--prot)"></i><b style="left:${(TOL() * 100).toFixed(0)}%"></b></div><div style="position:relative;height:18px"><span class="m" style="position:absolute;margin:0;left:${(TOL() * 100).toFixed(0)}%;transform:translateX(-60%);white-space:nowrap">MET FROM ${tolP}</span></div>` : ''}</div>`;
  const ktag = !(g.calories > 0) ? '' : !t.kcal ? '' : t.kcal > g.calories * 1.1 ? otag('HIGH', false) : t.kcal >= g.calories * 0.9 ? '<span class="otg fill">MET</span>' : new Date().getHours() < 21 && k0 === todayKey() ? otag('SO FAR', false) : otag('LOW', false);
  const en = `<div style="border-top:1px solid var(--line);margin-top:12px;padding-top:12px" role="img" aria-label="Energy ${Math.round(t.kcal)} kilocalories${g.calories > 0 ? ' of ' + g.calories : ''}"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><span style="font-weight:600">Energy</span><span style="white-space:nowrap"><b>${Math.round(t.kcal).toLocaleString()}</b> <span class="dim">${g.calories > 0 ? '/ ' + g.calories.toLocaleString() + ' ' : ''}kcal</span> ${ktag}</span></div>${g.calories > 0 ? `<div class="gbar" style="margin-top:8px"><i style="width:${Math.min(100, t.kcal / g.calories * 100).toFixed(0)}%;background:var(--kcal)"></i></div>` : ''}</div>`;
  const mrow = (l, v, goalTxt, pct) => `<span>${l}</span><div class="gbar" style="height:6px"><i style="width:${Math.min(100, pct).toFixed(0)}%;background:var(--ink2)"></i></div><span style="white-space:nowrap"><b>${Math.round(v)}</b> <span class="dim">${goalTxt}</span></span>`;
  const fr = fatR(g);
  const macros = `<div class="mgrid">${mrow('Carbs', t.c, g.carbs > 0 ? '/ ' + g.carbs : 'g', g.carbs > 0 ? t.c / g.carbs * 100 : 0)}${mrow('Fat', t.f, fr ? fr[0] + '-' + fr[1] : (g.fat > 0 ? '/ ' + g.fat : 'g'), fr ? t.f / fr[1] * 100 : g.fat > 0 ? t.f / g.fat * 100 : 0)}${mrow('Fiber', t.fi || 0, g.fiber > 0 ? '/ ' + g.fiber : 'g', g.fiber > 0 ? (t.fi || 0) / g.fiber * 100 : 0)}</div>`;
  return `<p class="sent" style="margin-bottom:10px">${esc(say)}</p><div class="card">${hero}${en}${macros}</div>`;
}
let efMeal = null;
function foodEdit(id) {
  const k = fuelK(), e = dayFood(k).find(x => x.id === id); if (!e) return;
  efMeal = mealOf(e);
  const n = (key, lab) => `<label>${lab}<input id="ef-${key}" type="number" inputmode="decimal" step="any" min="0" value="${e[key] || 0}"></label>`;
  showModal(`<div class="m" style="color:var(--acct)">EDIT ENTRY</div><div class="n" style="font-size:1.875rem;margin:6px 0 10px">Edit food</div>
  <label>Name<input id="ef-name" type="text" autocomplete="off" value="${esc(e.name || '')}"></label>
  <div class="m" style="margin:4px 0 6px">MEAL</div><div class="row" style="gap:6px;margin-bottom:12px">${MEALS.map(([mk, ml]) => `<button class="mini${mk === efMeal ? ' on' : ''}" data-act="ef-meal" data-v="${mk}" aria-pressed="${mk === efMeal}">${ml}</button>`).join('')}</div>
  <div class="five">${n('kcal', 'Kcal')}${n('p', 'Prot')}${n('c', 'Carb')}${n('f', 'Fat')}${n('fi', 'Fiber')}</div>
  <div class="mrow" style="margin-top:14px"><button class="btn ghost" data-act="food-rm" data-id="${esc(id)}" style="border-color:var(--dtx);color:var(--dtx)">Remove meal</button><button class="btn" data-act="food-save" data-id="${esc(id)}">Save</button></div>`);
}
function fuelWeek() {
  const g = settings.goals; if (!(g.protein > 0)) return '';
  const ds = lastDays(7), vals = ds.map(k => (hasPro(k) ? foodTot(k).p : null));
  const hit = vals.filter(v => v != null && metV(v, g.protein)).length, have = vals.filter(v => v != null).length;
  const sq = ds.map((k, n) => { const v = vals[n], st = v == null ? 'h' : metV(v, g.protein) ? 'f' : 'o'; return `<span class="sq ${st}" title="${esc(fd(kDate(k).getTime()))}: ${v == null ? 'not logged' : Math.round(v) + ' g'}"></span>`; }).join('');
  return `<div class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between"><span style="font-weight:600">${have ? 'Protein met ' + hit + ' of ' + have + ' days' : 'No food logged this week'}</span><span class="m" style="margin:0">LAST 7</span></div><div style="margin-top:10px;display:flex;gap:6px">${sq}</div><div class="m" style="margin:8px 0 0">FILLED MET &middot; OUTLINE SHORT &middot; DASHED NOT LOGGED</div></div>`;
}
/* ---------- fuel ---------- */
function fuelK() { return (view && view.name === 'fuel' && view.params && view.params.k) || todayKey(); }
function tOnDay(k) { const tk = todayKey(); return k === tk ? Date.now() : kDate(k).getTime() + (Date.now() - kDate(tk).getTime()); }
/* the form to search, scan, estimate or type food */
const foodBox = (past, date) => `<div class="card foodbox2" style="margin-top:12px;padding:12px"><div class="fin"><textarea id="fd-name" rows="1" placeholder="Search or describe a meal" autocomplete="off" aria-label="Search or describe a meal"></textarea><button class="mini" data-act="scan-open" aria-label="Scan barcode">${SVG_SCAN}</button><button class="mini fai" data-act="food-ai" id="fd-ai" aria-label="Estimate with AI">AI</button></div>
  <div class="qchips">${myfoods.slice().sort((a, b) => (b.n || 0) - (a.n || 0)).slice(0, 2).map(f => `<button class="chip" data-act="nu-add" data-id="${esc(f.id)}" data-m="${mealByTime(Date.now())}">+ ${esc(f.name.length > 22 ? f.name.slice(0, 21) + '...' : f.name)}, ${Math.round(f.kcal || 0)} kcal</button>`).join('')}<button class="chip" data-act="foods-toggle" aria-expanded="${foodsOpen}" ${myfoods.length ? '' : 'disabled'}>Saved (${myfoods.length})</button><button class="chip" data-act="food-db" id="fd-db">Search database</button><button class="chip" data-act="fd-quick">Quick macros</button></div>
  <p id="fd-aimsg" style="margin:8px 2px 0;min-height:0"><small></small></p><div id="fd-res"></div>
  <div class="sugs" id="fd-sug"></div>
  <div id="fd-fold">${foodsFold()}</div>
  <div id="fd-more" hidden><div class="row" style="margin:12px 0 0;gap:8px;justify-content:flex-start"><button class="mini" id="fd-mealbtn" data-act="fd-mealtog" aria-expanded="false">Meal: ${esc(mealSel === 'auto' ? 'Auto' : (MEALS.find(m => m[0] === mealSel) || ['', 'Auto'])[1])} &#9662;</button><button class="mini" data-act="fd-nums" aria-expanded="false" id="fd-numbtn">Edit numbers &#9662;</button></div>
  <div id="fd-mealbox" hidden style="margin-top:10px">${mealChips()}<p class="m" style="margin:0 0 6px;font-size:max(12px,0.5938rem)">AUTO PICKS FROM YOUR TEXT, OR FROM THE TIME OF DAY</p></div>
  <div id="fd-numbers" hidden style="margin-top:6px"><div class="five"><label>Kcal<input id="fd-kcal" type="number" inputmode="numeric" min="0" placeholder="0"></label><label style="color:var(--prot)">Prot<input id="fd-p" type="number" inputmode="decimal" step="any" min="0" placeholder="0"></label><label style="color:var(--carb)">Carb<input id="fd-c" type="number" inputmode="decimal" step="any" min="0" placeholder="0"></label><label style="color:var(--fat)">Fat<input id="fd-f" type="number" inputmode="decimal" step="any" min="0" placeholder="0"></label><label style="color:var(--fib)">Fiber<input id="fd-fi" type="number" inputmode="decimal" step="any" min="0" placeholder="0"></label></div></div>
  <button class="btn" data-act="food-add" style="margin-top:12px">${past ? 'Add to ' + esc(date) : 'Add to today'}</button></div></div>`;
/* what was eaten, by meal */
const mealList = (list, past, date) => `<div class="dl"><b></b><span class="m">${past ? esc(date) : 'TODAY'} BY MEAL</span><b></b></div>${list.length ? '<div class="card mealcard">' : ''}${MEALS.map(([mk, ml]) => {
    const es = list.filter(e => mealOf(e) === mk).sort((x, y) => x.t - y.t);
    if (!es.length) return '';
    const kc = es.reduce((a, e) => a + (e.kcal || 0), 0);
    return `<div class="mealsec"><div class="row" style="justify-content:space-between"><span class="m">${ml.toUpperCase()}</span><span class="n kc" style="font-size:1.25rem">${Math.round(kc)}<span style="font-size:max(12px,0.6875rem);color:var(--dim)"> kcal</span></span></div>${es.map(e => `<button class="frow" data-act="food-edit" data-id="${e.id}" aria-label="Edit ${esc(e.name || 'entry')}" style="width:100%;text-align:left;background:none"><div style="min-width:0"><div class="fname">${esc(e.name || 'Food')}</div><small>P ${r1(e.p || 0)} &nbsp;C ${r1(e.c || 0)} &nbsp;F ${r1(e.f || 0)} &nbsp;Fi ${r1(e.fi || 0)}</small></div><span class="dim" style="font-size:1.25rem;flex:none" aria-hidden="true">&rsaquo;</span></button>`).join('')}</div>`;
  }).join('')}${list.length ? '</div>' : ''}${(em => em.length ? `<p class="dim" style="font-size:0.875rem;margin:12px 4px 0">${esc(em.map((x, n) => n ? x.charAt(0).toLowerCase() + x.slice(1) : x).join(', ').replace(/, ([^,]*)$/, ' and $1'))}: nothing yet.</p>` : '')(MEALS.filter(([mk]) => !list.some(e => mealOf(e) === mk)).map(([, ml]) => ml))}`;
views.fuel = () => {
  const k = fuelK(), past = k !== todayKey(), t = foodTot(k), g = settings.goals, list = dayFood(k);
  const date = kDate(k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();
  const energy = g.calories > 0
    ? `<div style="display:flex;align-items:center;gap:18px;margin-top:10px">${tickRing(150, t.kcal / g.calories, 'var(--kcal)', `<div class="n" style="font-size:2.25rem">${Math.round(t.kcal).toLocaleString()}</div><div class="m">KCAL</div>`, 60, 3, 12)}<div style="flex:1"><div class="m">${g.calories - t.kcal >= 0 ? 'REMAINING' : 'OVER BY'}</div><div class="n" style="font-size:2.5rem;margin:4px 0 8px">${Math.abs(Math.round(g.calories - t.kcal)).toLocaleString()}</div><span class="t" style="color:var(--kcal)">${Math.round(t.kcal / g.calories * 100)}% OF GOAL</span></div></div>`
    : `<div class="n" style="font-size:3.5rem;margin:8px 0 4px">${Math.round(t.kcal).toLocaleString()} <span style="font-size:1.125rem;color:var(--dim)">kcal</span></div><small>Set an energy goal in Me, Goals and targets, to see a ring here.</small>`;
  const kmin = kAdd(todayKey(), -7), prevK = kAdd(k, -1), nextK = kAdd(k, 1), lbl = (past ? '' : 'Today, ') + kDate(k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  return `<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h2 style="margin:0">Fuel</h2>${avBtn()}</div>
  <div class="dstep"><button class="mini" data-act="fuel-day" data-k="${prevK}" ${prevK < kmin ? 'disabled' : ''} aria-label="Previous day">&lsaquo;</button><b>${esc(lbl)}</b><button class="mini" data-act="fuel-day" data-k="${nextK}" ${past ? '' : 'disabled'} aria-label="Next day">&rsaquo;</button></div>

  ${past ? `<div class="card" style="border-color:var(--acct);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:nowrap"><div><span class="m" style="margin:0">EDITING A PAST DAY</span><div style="font-weight:700;margin-top:2px">${esc(date)}</div></div><button class="mini" style="min-height:44px" data-act="fuel-today">Back to today</button></div>` : fuelStatus(t, g, k)}${roughP(k) ? `<p class="dim" style="font-size:0.875rem;margin:8px 4px 0">Protein includes about ${roughP(k)} g from your quick answers on Today. Food you log here replaces the answer for that meal.</p>` : ''}
  ${foodBox(past, date)}
  ${mealList(list, past, date)}${fuelWeek()}`;
};

