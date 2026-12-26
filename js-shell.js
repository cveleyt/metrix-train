/* MetriX Train: Shell: login screen, render(), shared widgets (rings, charts, food helpers). Classic script, shares one global scope with the other app files. Load order matters. */
'use strict';
/* ---------- login gate (device lock, not server security) ---------- */
const isAuthed = () => !!USER;
async function sha256(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const loginHTML = (err, msg) => `<form id="login" autocomplete="on" style="padding-top:8vh;text-align:center">
  <div style="display:flex;justify-content:center">${tickRing(150, 1, 'var(--acc)', '<div class="n" style="font-size:3.375rem;color:var(--acct)">MX</div>', 60, 3, 12)}</div>
  <h2 style="margin:18px 0 4px;font-size:2.875rem">MetriX Train</h2><p>Log in to your own program</p>
  <div style="text-align:left;margin-top:22px"><label>Username<input id="lg-u" name="username" autocomplete="username" autocapitalize="none" required style="height:54px"></label>
  <label>Password<input id="lg-p" name="password" type="password" autocomplete="current-password" required style="height:54px"></label>
  ${err ? '<p role="alert" class="tg" style="color:var(--rest);margin:8px 0 12px">' + ({ net: 'NO CONNECTION, TRY AGAIN', noprog: 'NO PROGRAM ASSIGNED TO THIS USER YET' }[err] || 'WRONG USERNAME OR PASSWORD') + '</p>' + (msg && !/invalid login credentials/i.test(msg) ? '<p style="margin:0 0 10px"><small>' + esc(msg) + '</small></p>' : '') : ''}</div>
  <button class="btn" type="submit">Log in</button></form>`;
/* First sign in of a tester: the temporary password is replaced before anything else opens. */
let firstIn = null;
const newPwHTML = msg => `<form id="newpw" autocomplete="on" style="padding-top:8vh">
  <h2 style="margin:0 0 4px;font-size:2.875rem">Choose your password</h2><p>It replaces the one you were given. Nobody else can see it, so keep it somewhere safe.</p>
  <input type="text" name="username" autocomplete="username" value="${esc(firstIn.t.user)}" hidden>
  <label>New password<input id="np-1" type="password" autocomplete="new-password" minlength="8" required style="height:54px"></label>
  <label>Same password again<input id="np-2" type="password" autocomplete="new-password" minlength="8" required style="height:54px"></label>
  <p><small>At least 8 characters.</small></p>
  ${msg ? '<p role="alert"><b>' + esc(msg) + '</b></p>' : ''}
  <button class="btn" type="submit">Save and start</button></form>`;
function enter(t, who) {
  if (who) { localStorage.setItem('mx.who', JSON.stringify(who)); if (!localStorage.getItem('mx.seenVer')) localStorage.setItem('mx.seenVer', VERSION); }   // a new tester has no old version to compare with
  localStorage.setItem('mx.auth', 'cloud'); localStorage.setItem('mx.user', t.user); localStorage.setItem('mx.pfx', who ? 'mx.' + t.user + '.' : 'mx.');
  window.MXSYNC.keep(t);   // last, so sync never runs without the right prefix
  location.replace(location.pathname);
}
document.addEventListener('submit', async e => {
  if (e.target.id !== 'newpw') return;
  e.preventDefault();
  const a = $('#np-1').value, b = $('#np-2').value;
  if (a !== b) { $('#app').innerHTML = newPwHTML('The two passwords are not the same'); return; }
  const s = e.target.querySelector('button[type=submit]'); s.disabled = true; s.textContent = 'Saving...';
  try { await window.MXSYNC.setPassword(firstIn.t, a); enter(firstIn.t, firstIn.who); }
  catch (x) { $('#app').innerHTML = newPwHTML(x && x.net ? 'No connection, try again' : (x && x.message) || 'Could not save, try again'); }
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'login') return;
  e.preventDefault();
  const u = $('#lg-u').value.trim().toLowerCase(), p = $('#lg-p').value;
  if (window.MXSYNC) {
    const b = e.target.querySelector('button[type=submit]'); if (b) { b.disabled = true; b.textContent = 'Logging in...'; }
    try {
      const t = await window.MXSYNC.signIn(u, p), own = USERS.find(x => x.id === u && x.owner);
      if (own) { enter(t); return; }
      const who = /^[a-z0-9_-]+$/.test(u) ? await window.MXSYNC.profile(t) : null;
      if (!who) { $('#app').innerHTML = loginHTML('noprog'); return; }
      if (!t.meta.pw_set) { firstIn = { t, who }; $('#app').innerHTML = newPwHTML(); return; }
      enter(t, who);
    } catch (x) { $('#app').innerHTML = loginHTML(x && x.net ? 'net' : 'bad', x && x.message); }
    return;
  }
  let h = ''; try { h = await sha256('mx-train|' + u + '|' + p); } catch (x) {}
  const u2 = USERS.find(x => x.hash === h);
  if (h && u2) { try { localStorage.setItem('mx.auth', h); localStorage.setItem('mx.user', u2.id); localStorage.setItem('mx.pfx', u2.legacy ? 'mx.' : 'mx.' + u2.id + '.'); } catch (x) {} location.replace(location.pathname); }
  else { $('#app').innerHTML = loginHTML(true); }
});

function render() {
  if (!isAuthed()) $('#app').innerHTML = loginHTML(false); else { $('#app').innerHTML = ''; wake(); }
  skPaint();
}

/* ---------- views ---------- */

const sleepTxt = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm'; };
function tickRing(sz, pct, col, ctr, n, w, ln, track) {
  n = n || 60; w = w || 3; ln = ln || 10;
  const r2 = sz / 2 - 2, r1 = r2 - ln, c = sz / 2, k = Math.round(n * Math.max(0, Math.min(1, pct || 0))); let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i * 360 / n - 90) * Math.PI / 180;
    s += `<line x1="${(c + r1 * Math.cos(a)).toFixed(1)}" y1="${(c + r1 * Math.sin(a)).toFixed(1)}" x2="${(c + r2 * Math.cos(a)).toFixed(1)}" y2="${(c + r2 * Math.sin(a)).toFixed(1)}" style="stroke:${i < k ? col : (track || 'var(--bar)')}" stroke-width="${w}" stroke-linecap="round"/>`;
  }
  return `<div style="position:relative;width:${sz}px;height:${sz}px;flex:none"><svg width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}" aria-hidden="true">${s}</svg><div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">${ctr}</div></div>`;
}
const lastDays = n => { const o = []; for (let i = n - 1; i >= 0; i--) o.push(kAdd(todayKey(), -i)); return o; };
const dayFood = k => food[k] || [];
const foodTot = k => dayFood(k).reduce((a, e) => ({ kcal: a.kcal + (e.kcal || 0), p: a.p + (e.p || 0), c: a.c + (e.c || 0), f: a.f + (e.f || 0), fi: a.fi + (e.fi || 0) }), { kcal: 0, p: roughP(k), c: 0, f: 0, fi: 0 });
const r1 = v => Math.round(v * 10) / 10;
function applyDb() {
  const p = window.__dbp, g = parseFloat(($('#fd-g') || {}).value); if (!p || isNaN(g)) return;
  const n = p.nutriments, f = g / 100;
  revealNums(); $('#fd-kcal').value = Math.round((n['energy-kcal_100g'] || 0) * f);
  $('#fd-p').value = r1((n.proteins_100g || 0) * f);
  $('#fd-c').value = r1((n.carbohydrates_100g || 0) * f);
  $('#fd-f').value = r1((n.fat_100g || 0) * f);
  $('#fd-fi').value = r1((n.fiber_100g || 0) * f);
}
const MEALS = [['b', 'Breakfast'], ['s1', 'Snack AM'], ['l', 'Lunch'], ['s2', 'Snack PM'], ['d', 'Dinner'], ['s3', 'Snack night']];
let mealSel = 'auto';
function mealByTime(t) { const h = new Date(t).getHours() + new Date(t).getMinutes() / 60; return h < 10.5 ? 'b' : h < 12 ? 's1' : h < 15 ? 'l' : h < 18 ? 's2' : h < 21 ? 'd' : 's3'; }
const MEAL_RE = /^\s*(?:(morning|am|afternoon|pm|evening|night|late)\s+)?(breakfast|brunch|lunch|dinner|supper|snack)\s*(?:[:\-]\s*)?/i;
function mealParse(txt) {
  const m = MEAL_RE.exec(txt || ''); if (!m) return { key: null, clean: (txt || '').trim() };
  const w = m[2].toLowerCase(), q = (m[1] || '').toLowerCase(); let key;
  if (w === 'breakfast' || w === 'brunch') key = 'b'; else if (w === 'lunch') key = 'l'; else if (w === 'dinner' || w === 'supper') key = 'd';
  else key = q === 'morning' || q === 'am' ? 's1' : q === 'afternoon' || q === 'pm' ? 's2' : q === 'evening' || q === 'night' || q === 'late' ? 's3' : null;
  const rest = txt.slice(m[0].length).trim();
  if (w === 'snack' && !key) key = '*';
  return { key, clean: rest || txt.trim() };
}
const mealOf = e => e.m || mealByTime(e.t);
function sugHTML(q) {
  q = (q || '').trim().toLowerCase();
  const list = q ? myfoods.filter(f => f.name.toLowerCase().includes(q)).sort((a, b) => b.n - a.n).slice(0, 5) : [];
  if (!list.length) return '';
  return (q ? '' : '') + list.map(f => `<button data-act="food-pick" data-id="${f.id}">${esc(f.name)} <small>${f.kcal} kcal</small></button>`).join('');
}
let foodsOpen = false;
const TOL = () => { const t = +(settings.tol || 80); return (t >= 70 && t <= 100 ? t : 80) / 100; };
const metV = (v, goal) => goal > 0 && v != null && v >= goal * TOL() - 1e-9;
const fatR = g => g.fat > 0 ? [g.fatLo > 0 ? g.fatLo : Math.round(g.fat * 0.9), g.fatHi > 0 ? g.fatHi : Math.round(g.fat * 1.1)] : null;
const lastKg = () => { const k = Object.keys(daily).sort().map(x => daily[x].weight).filter(v => v != null).pop(); return k || settings.goals.weight || 70; };
const fatRec = (kcal, kg) => { const lo = Math.round(kcal * 0.25 / 9), hi = Math.round(kcal * 0.30 / 9), fl = Math.round(0.6 * kg); return { lo, hi, fl, ok: lo >= fl }; };
function showMore() { const m = $('#fd-more'); if (m) m.hidden = false; }
function revealNums() { showMore(); const b = $('#fd-numbers'); if (b && b.hidden) { b.hidden = false; const t = $('#fd-numbtn'); if (t) { t.setAttribute('aria-expanded', 'true'); t.innerHTML = 'Edit numbers \u25B4'; } } }
function foodsList(q) {
  q = (q || '').trim().toLowerCase();
  const l = myfoods.filter(f => !q || f.name.toLowerCase().includes(q)).sort((a, b) => b.last - a.last).slice(0, 40);
  return l.length ? l.map(f => `<button class="li" data-act="food-pick" data-id="${f.id}" style="width:100%;padding:10px 0;text-align:left"><span style="font-size:0.875rem">${esc(f.name)}</span><span class="dim" style="font-size:max(12px,0.75rem);flex:none;margin-left:10px">${f.kcal} kcal</span></button>`).join('') : '<small>No match.</small>';
}
function foodsFold() {
  if (!myfoods.length || !foodsOpen) return '';
  return `<div style="border:1px solid var(--line);border-radius:14px;padding:10px 14px 4px;margin:10px 0 0"><input id="fd-fq" type="search" autocomplete="off" placeholder="Search your foods" aria-label="Search your foods" style="width:100%;margin-bottom:6px"><div id="fd-fl" style="max-height:300px;overflow:auto">${foodsList('')}</div><small style="display:block;padding:6px 0 8px">Tap one to fill the numbers instantly.</small></div>`;
}

