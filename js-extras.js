/* MetriX Train: Units, muscles, body and photos, weekly review, deload, warm-up, barcode, CSV. Classic script, shares one global scope with the other app files. Load order matters. */
'use strict';
/* ---------- v2.7: units, muscles, body, review, deload, scan, csv ---------- */
const UW = () => (settings.units && settings.units.w) === 'lb' ? 'lb' : 'kg';
const UL = () => (settings.units && settings.units.l) === 'in' ? 'in' : 'cm';
const dw = v => UW() === 'lb' ? Math.round(v * 2.20462 * 10) / 10 : v;     // kg to display number
const fw = v => UW() === 'lb' ? v / 2.20462 : v;                            // display number to kg
const dl = v => UL() === 'in' ? Math.round(v / 2.54 * 10) / 10 : v;        // cm to display number
const fl = v => UL() === 'in' ? v * 2.54 : v;                               // display number to cm
const wt = v => r1(dw(v)) + ' ' + UW();
const rd = v => UW() === 'lb' ? r1(v) : rnd(v);
const incD = ex => UW() === 'kg' ? getInc(ex) : ((settings.incLb || {})[ex.name] || [1, 2.5, 5, 10].reduce((b, s) => Math.abs(s - getInc(ex) * 2.20462) < Math.abs(b - getInc(ex) * 2.20462) ? s : b, 5));
let meas = LSget('mx.meas', {});                                            // {mondayKey: {waist, chest, ...} in cm}
const saveMeas = () => LSset('mx.meas', meas);
const fday = k => kDate(k).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/* muscles */
const MUSCLES = ['Chest', 'Back', 'Quads', 'Hamstrings', 'Glutes', 'Delts', 'Biceps', 'Triceps', 'Calves', 'Core', 'Shins'];
const MAIN7 = ['Chest', 'Back', 'Quads', 'Hamstrings', 'Delts', 'Biceps', 'Triceps'];
const MRULES = [
  [/reverse pec|rear delt|face pull/i, [['Delts', 1], ['Back', 0.5]]],
  [/pec deck|\bfly|flye|crossover/i, [['Chest', 1]]],
  [/triceps|skull|pressdown|pushdown|\bdip/i, [['Triceps', 1]]],
  [/leg curl|hamstring curl/i, [['Hamstrings', 1]]],
  [/curl/i, [['Biceps', 1]]],
  [/lateral raise|front raise|upright row/i, [['Delts', 1]]],
  [/shoulder press|overhead press|military|arnold/i, [['Delts', 1], ['Triceps', 0.5]]],
  [/chest press|bench|incline.*press|press.*incline|flat.*press|push-?up/i, [['Chest', 1], ['Triceps', 0.5], ['Delts', 0.5]]],
  [/pull-?up|chin-?up|pulldown|\brow\b/i, [['Back', 1], ['Biceps', 0.5]]],
  [/leg extension|squat|leg press|lunge|hack/i, [['Quads', 1], ['Glutes', 0.5]]],
  [/pull-?through|hip thrust|glute/i, [['Glutes', 1], ['Hamstrings', 0.5]]],
  [/deadlift|good morning|back extension|hyperextension/i, [['Hamstrings', 1], ['Glutes', 0.5], ['Back', 0.5]]],
  [/calf/i, [['Calves', 1]]],
  [/tibialis/i, [['Shins', 1]]],
  [/pallof|plank|crunch|\bab\b|sit-?up|leg raise|woodchop|core/i, [['Core', 1]]]
];
const musOf = n => { const r = MRULES.find(x => x[0].test(n || '')); return r ? r[1] : []; };
const inWeek = (s, mon) => mondayOf(dkey(s.finishedAt)) === mon;
function weekSets(mon) {
  const out = {}, lost = new Set();
  sessions.filter(s => inWeek(s, mon)).forEach(s => s.exercises.forEach(x => {
    const n = x.sets.filter(t => t.done).length; if (!n) return;
    const m = musOf(x.name); if (!m.length) lost.add(x.name);
    m.forEach(([k, w]) => { out[k] = (out[k] || 0) + n * w; });
  }));
  return { out, lost: [...lost] };
}

/* body measurements and photos */
const MEAS = [['waist', 'Waist'], ['chest', 'Chest'], ['shoulders', 'Shoulders'], ['arm', 'Arm'], ['thigh', 'Thigh'], ['hips', 'Hips']];
const POSES = [['front', 'Front'], ['side', 'Side'], ['back', 'Back']];
let phKeys = [];
const phDB = () => new Promise((res, rej) => { const r = indexedDB.open('mx-photos-' + (USER ? USER.id : 'x'), 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const phOp = (mode, fn) => phDB().then(db => new Promise((res, rej) => { const tx = db.transaction('p', mode), rq = fn(tx.objectStore('p')); tx.oncomplete = () => { db.close(); res(rq && rq.result); }; tx.onerror = () => rej(tx.error); }));
function phLoad() { phOp('readonly', s => s.getAllKeys()).then(k => { phKeys = (k || []).map(String); if (view.name === 'trends' && hist.mode === 'body') render(); }).catch(() => {}); }
async function phCompress(file) {
  const bmp = await createImageBitmap(file), sc = Math.min(1, 900 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('Could not read the photo')), 'image/jpeg', 0.8));
}

/* weekly review */
function reviewData() {
  const tk = todayKey(), g = settings.goals, d7 = lastDays(7), p7 = [...Array(7)].map((_, i) => kAdd(tk, -(13 - i))), q7 = [...Array(7)].map((_, i) => kAdd(tk, -(20 - i)));
  const avg = (ks, f) => { const v = ks.map(f).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const fo = k => hasPro(k) ? foodTot(k) : null, dd = k => daily[k] || {};
  const wk0 = mondayOf(tk), R = { tr: sessions.filter(s => { const k = dkey(s.finishedAt); return k >= wk0 && k <= tk; }).length, tot: DAYS.length, sun: kDate(tk).getDay() === 0 };
  R.pro = avg(d7, k => fo(k) ? fo(k).p : null); R.kc = avg(d7, k => dayFood(k).length && !roughP(k) ? foodTot(k).kcal : null);
  R.st = avg(d7, k => dd(k).steps); R.sl = avg(d7, k => dd(k).sleep);
  R.w0 = avg(d7, k => dd(k).weight); R.w1 = avg(p7, k => dd(k).weight); R.w2 = avg(q7, k => dd(k).weight);
  R.slope = R.w0 != null && R.w2 != null ? (R.w0 - R.w2) / 2 : R.w0 != null && R.w1 != null ? R.w0 - R.w1 : null;
  R.three = R.w0 != null && R.w1 != null && R.w2 != null;
  const tips = [], p = settings.profile || {}, goal = p.goal;
  if (R.tr < R.tot) tips.push({ t: 'You trained ' + R.tr + ' of ' + R.tot + ' days this week so far. Plan the missing sessions on fixed days and keep them short if needed.' });
  if (g.protein > 0 && R.pro != null && !metV(R.pro, g.protein)) tips.push({ t: 'Protein averaged ' + Math.round(R.pro) + ' g, ' + Math.round(g.protein - R.pro) + ' g under your goal. A protein snack or shake closes most of that.' });
  if (g.steps > 0 && R.st != null && R.st < g.steps * 0.8) tips.push({ t: 'Steps averaged ' + Math.round(R.st).toLocaleString() + ', under 80% of your goal. A 15 minute walk after a meal adds about 1,500 steps.' });
  if (g.sleep > 0 && R.sl != null && R.sl < g.sleep - 0.75) tips.push({ t: 'Sleep averaged ' + sleepTxt(R.sl) + ', short of your ' + g.sleep + ' h goal. Poor sleep slows recovery and raises hunger.' });
  const mon0 = mondayOf(tk), pains = names => names, painWk = o => new Set(notelog.filter(n => (n.tags || []).includes('Pain') && mondayOf(dkey(n.t)) === kAdd(mon0, 7 * o)).map(n => n.name));
  const p0 = painWk(0), p1 = painWk(-1), pain = [...p0].filter(n => p1.has(n));
  if (pain.length) tips.unshift({ t: pain.slice(0, 2).join(' and ') + ' was tagged Pain two weeks in a row. Consider swapping it, lowering the weight, or having someone check your form.' });
  const floor = p.sex === 'f' ? 1200 : 1500;
  if (R.three && R.slope != null && g.calories > 0 && ['lose', 'gain'].includes(goal)) {
    const pct = R.slope / R.w0 * 100;
    if (goal === 'lose' && R.slope > -0.1 && g.calories - 150 >= floor) tips.push({ t: 'Weight has not dropped over 3 weeks. If you were consistent, lower calories by 150 kcal.', apply: -150 });
    else if (goal === 'lose' && pct < -1) tips.push({ t: 'Weight is falling faster than 1% a week, which can cost muscle. Consider adding 150 kcal.', apply: 150 });
    else if (goal === 'gain' && R.slope < 0.1) tips.push({ t: 'Weight has not risen over 3 weeks. If you were consistent, add 150 kcal.', apply: 150 });
    else if (goal === 'gain' && pct > 0.7) tips.push({ t: 'Weight is rising faster than 0.7% a week, which adds more fat than muscle. Consider lowering calories by 150 kcal.', apply: -150 });
  }
  if (!R.three && R.slope == null) tips.push({ t: 'Log your weight on 3 or more days a week to get a weight trend and calorie advice.' });
  R.tips = tips.slice(0, 3);
  return R;
}
async function reviewAi() {
  const R = reviewData(), g = settings.goals, p = settings.profile || {}, b = $('#rv-ai'); if (b) { b.disabled = true; b.textContent = 'Writing...'; }
  const f = (n, v, u) => v == null ? n + ': no data' : n + ': ' + v + u;
  const prompt = 'Write a short weekly coach note of 3 or 4 plain sentences for someone who lifts weights. Be warm and specific, no lists, no dashes, no medical claims, no new numbers. Goal: ' + (GOALTXT[p.goal] || 'general fitness') + '. Last 7 days: trained ' + R.tr + ' of ' + R.tot + ' days; ' + f('protein average', R.pro == null ? null : Math.round(R.pro), ' g (goal ' + (g.protein || 'none') + ')') + '; ' + f('calorie average', R.kc == null ? null : Math.round(R.kc), ' (goal ' + (g.calories || 'none') + ')') + '; ' + f('steps average', R.st == null ? null : Math.round(R.st), ' (goal ' + g.steps + ')') + '; ' + f('sleep average', R.sl == null ? null : r1(R.sl), ' h (goal ' + g.sleep + ')') + '; weight trend ' + (R.slope == null ? 'unknown' : r1(R.slope) + ' kg per week') + '.';
  const t = await aiText(prompt);
  if (t) { settings.review = { at: todayKey(), text: t }; saveSettings(); } else toast('The AI did not answer. Check your key and connection.');
  if (view.name === 'trends' && hist.mode === 'review') render();
}

/* deload */
const deloadOn = () => !!(settings.deload && settings.deload.week === mondayOf(todayKey()));
function deloadSuggest() {
  const mon = mondayOf(todayKey()), need = Math.max(2, Math.ceil(DAYS.length * 0.6));
  if (deloadOn() || settings.deloadNo === mon) return null;
  const cnt = o => sessions.filter(s => inWeek(s, kAdd(mon, 7 * o))).length;
  for (let o = -1; o >= -4; o--) if (cnt(o) < need) return null;
  if (settings.deload && settings.deload.week >= kAdd(mon, -28)) return null;
  const best = (o, n) => sessions.filter(s => inWeek(s, kAdd(mon, 7 * o))).reduce((m, s) => s.exercises.filter(x => x.name === n && !x.adj).reduce((m2, x) => x.sets.reduce((m3, t) => t.done ? Math.max(m3, score(t.w, t.r)) : m3, m2), m), 0);
  const names = [...new Set(DAYS.flatMap(d => d.exercises.map(e => e.name)))];
  const drops = names.filter(n => { const a = best(-1, n), b = best(-2, n); return a > 0 && b > 0 && a < b * 0.97; });
  return { drops };
}

/* warm-up and how hard */
const rpeOn = () => settings.rpe === true;   // off unless turned on in Me: 15 of 450 sets ever used it

/* barcode */
let scanStream = null, scanTimer = null;
function stopScan() { clearInterval(scanTimer); scanTimer = null; if (scanStream) { scanStream.getTracks().forEach(t => t.stop()); scanStream = null; } }
const scMsg = h => { const e = $('#sc-msg'); if (e) e.innerHTML = '<small>' + h + '</small>'; };
async function openScan() {
  const sup = !NX.on && 'BarcodeDetector' in window && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
  showModal(`<div class="m" style="color:var(--acct)">SCAN BARCODE</div>${sup ? '<video id="sc-v" playsinline muted style="width:100%;border-radius:14px;margin:10px 0;background:#000;aspect-ratio:4/3;object-fit:cover"></video>' : ''}
  <p id="sc-msg" role="status" style="margin:6px 0"><small>${sup ? 'Starting the camera...' : NX.on ? 'Opening the scanner...' : 'This browser cannot scan. Type the number under the barcode.'}</small></p>
  <label>Or type the barcode number<input id="sc-num" type="number" inputmode="numeric" placeholder="for example 5449000000996"></label>
  <div class="mrow"><button class="btn ghost" data-act="mdl-close">Close</button><button class="btn" data-act="scan-go">Look up</button></div>`);
  if (NX.on) { NX.scan(); return; }
  if (!sup) return;
  try {
    scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    const v = $('#sc-v'); if (!v) { stopScan(); return; }
    v.srcObject = scanStream; await v.play(); scMsg('Point the camera at the barcode.');
    const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
    scanTimer = setInterval(async () => { try { const r = await det.detect(v); if (r.length) { stopScan(); buzz(40); lookupCode(r[0].rawValue); } } catch (e) {} }, 350);
  } catch (e) { scMsg(esc(e && e.name === 'NotAllowedError' ? 'Camera permission was denied. Allow the camera for this site in Chrome, or type the number.' : 'Could not start the camera. Type the number instead.')); }
}
let scanBC = null;
function fillFood(name, v) {
  const n = $('#fd-name'); if (n) n.value = name || '';
  showMore(); const box = $('#fd-numbers'); if (box) box.hidden = false;
  [['fd-kcal', Math.round(v.kcal || 0)], ['fd-p', v.p], ['fd-c', v.c], ['fd-f', v.f], ['fd-fi', v.fi]].forEach(([id, val]) => { const i = $('#' + id); if (i) i.value = val == null ? '' : Math.round(val * 10) / 10; });
  const b = $('[data-act=food-add]'); if (b) b.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
const LABEL_ASK = 'Read this food package nutrition table. Return the values for ONE WHOLE PACK as printed (use the per pack or per serving column that matches the full package; if only per 100 g is printed, scale by the net weight). Also give a short product name with brand. If a value is not printed, use 0.';
/* asks the AI about a photo and returns its JSON, or null. The photo is made smaller first and goes only to Google, with the user's own key */
async function aiImage(file, prompt, schema, ok) {
  let b64, type = 'image/jpeg';
  try {
    const bmp = await createImageBitmap(file), sc = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), cv = document.createElement('canvas');
    cv.width = Math.round(bmp.width * sc); cv.height = Math.round(bmp.height * sc); cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
    b64 = cv.toDataURL('image/jpeg', 0.85).split(',')[1];
  } catch (e) { type = file.type || type; try { b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(file); }); } catch (x) { return null; } }
  const body = JSON.stringify({ contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: type, data: b64 } }] }], generationConfig: { temperature: 0, responseMimeType: 'application/json', responseSchema: schema } });
  for (const m of [...new Set([settings.ai.model, 'gemini-2.5-flash', 'gemini-flash-latest'])]) {
    try {
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 25000);
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(m) + ':generateContent', { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': settings.ai.key }, body });
      clearTimeout(to); if (!r.ok) continue;
      const j = await r.json(), t = j.candidates && j.candidates[0] && j.candidates[0].content.parts[0].text, d = JSON.parse(t || 'null'); if (ok(d)) return d;
    } catch (e) { /* next model */ }
  }
  return null;
}
async function readLabel(file) {
  scMsg('Reading the label...');
  const d = await aiImage(file, LABEL_ASK, { type: 'OBJECT', properties: { name: { type: 'STRING' }, grams: { type: 'NUMBER' }, kcal: { type: 'NUMBER' }, protein_g: { type: 'NUMBER' }, carbs_g: { type: 'NUMBER' }, fat_g: { type: 'NUMBER' }, fiber_g: { type: 'NUMBER' } }, required: ['name', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'fiber_g'] }, x => x && x.kcal > 0);
  if (!d) { scMsg('Could not read the label. Try a sharper photo of the table, flat and well lit, or type the numbers in Fuel.'); return; }
  closeModal();
  fillFood((d.name || 'Scanned product') + (d.grams ? ' (' + Math.round(d.grams) + ' g)' : ''), { kcal: d.kcal, p: d.protein_g, c: d.carbs_g, f: d.fat_g, fi: d.fiber_g });
  toast('Check the numbers, then add. The barcode is saved with it.');
}
async function lookupCode(code) {
  code = String(code || '').replace(/\D/g, '');
  if (code.length < 6) { scMsg('Type the full number printed under the barcode.'); return; }
  const mine = myfoods.find(f => f.bc === code);
  if (mine) { closeModal(); fillFood(mine.name, mine); toast('Found in your saved foods'); return; }
  scMsg('Looking up ' + esc(code) + '...');
  try {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 10000);
    const r = await fetch('https://world.openfoodfacts.org/api/v2/product/' + code + '.json?fields=product_name,brands,nutriments,serving_quantity', { signal: ctl.signal });
    clearTimeout(to);
    const j = await r.json(), p = j && j.product;
    if (j && j.status === 1 && p && p.product_name && p.nutriments && p.nutriments['energy-kcal_100g'] != null) { closeModal(); pickProduct(p); }
    else { scanBC = code; scMsg('Not in the food database. Take a photo of the nutrition table and AI will read it.' + (settings.ai.key ? '<button class="btn" style="margin-top:10px" data-act="label-read">Read the label</button><input id="lbl-file" type="file" accept="image/*" capture="environment" hidden>' : ' Add an AI key in Me to use this, or type the numbers in Fuel.')); }
  } catch (e) { scMsg(esc(e.name === 'AbortError' ? 'The database is slow right now. Try again.' : 'No connection.')); }
}
function pickProduct(p) {
  const box = $('#fd-res'); if (!box) return;
  box.innerHTML = `<div class="card sm" style="margin-bottom:10px"><b>${esc(p.product_name)}</b>${p.brands ? ' <small>' + esc(p.brands.split(',')[0]) + '</small>' : ''}<label style="margin:8px 0 0">Grams eaten<input id="fd-g" type="number" inputmode="decimal" min="0" value="${Math.round(p.serving_quantity) || 100}"></label></div>`;
  window.__dbp = p; if (!$('#fd-name').value.trim()) $('#fd-name').value = p.product_name;
  applyDb(); const m = $('#fd-aimsg'); if (m) m.innerHTML = '<small>Values are per 100 g from the database. Change the grams if needed, then tap Add to today.</small>';
}

/* csv export */
const csvEsc = v => { v = v == null ? '' : String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
function csvRows(kind) {
  const rows = [];
  if (kind === 'workouts') {
    rows.push(['date', 'week', 'day', 'exercise', 'set', 'weight_kg', 'reps', 'how_hard', 'warm_up', 'per_side', 'total_load_kg']);
    sortedDesc().slice().reverse().forEach(s => s.exercises.forEach(x => {
      (x.warm || []).forEach((t, j) => rows.push([dkey(s.finishedAt), s.week, s.name, x.name, j + 1, t.w, t.r, '', 'yes', x.ps ? 'yes' : 'no', loadOf(x, t)]));
      x.sets.forEach((t, j) => rows.push([dkey(s.finishedAt), s.week, s.name, x.name, j + 1, t.w, t.r, t.rpe || '', 'no', x.ps ? 'yes' : 'no', loadOf(x, t)]));
    }));
  } else if (kind === 'food') {
    rows.push(['date', 'time', 'meal', 'food', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'fiber_g']);
    Object.keys(food).sort().forEach(k => food[k].forEach(e => rows.push([k, new Date(e.t).toTimeString().slice(0, 5), (MEALS.find(m => m[0] === mealOf(e)) || ['', ''])[1], e.name, e.kcal, e.p, e.c, e.f, e.fi])));
  } else {
    rows.push(['date', 'weight_kg', 'steps', 'sleep_h', 'waist_cm', 'chest_cm', 'shoulders_cm', 'arm_cm', 'thigh_cm', 'hips_cm']);
    [...new Set([...Object.keys(daily), ...Object.keys(meas)])].sort().forEach(k => { const d = daily[k] || {}, m = meas[k] || {}; rows.push([k, d.weight, d.steps, d.sleep, ...MEAS.map(([f]) => m[f])]); });
  }
  return rows;
}
async function shareFile(blob, name, mime, title) {
  if (NX.on) return NX.share(blob, name, mime);
  try {
    const f = new File([blob], name, { type: mime });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
}
function exportCsv(kind) {
  const rows = csvRows(kind);
  if (rows.length < 2) { toast('Nothing to export yet.'); return; }
  const txt = '﻿' + rows.map(r => r.map(csvEsc).join(',')).join('\r\n');
  shareFile(new Blob([txt], { type: 'text/csv' }), 'metrix-' + kind + '-' + todayKey() + '.csv', 'text/csv', 'MetriX ' + kind);
}

