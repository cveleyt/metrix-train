/* MetriX Train: All button and input actions (act). Classic script, shares one global scope with the other app files. Load order matters. */
'use strict';
/* ---------- actions ---------- */
function firstIncomplete(c) { const i = c.exercises.findIndex(x => !x.skipped && x.sets.some(t => !t.done)); return i < 0 ? 0 : i; }

/* deletes everything on this phone and, through sync, in the cloud. The caller asks first */
function wipeAll() {
  ['mx.sessions', 'mx.active', 'mx.settings', 'mx.timer', 'mx.daily', 'mx.food', 'mx.myfoods', 'mx.meas', 'mx.notes', 'mx.notelog', 'mx.feedback', 'mx.usage'].forEach(k => localStorage.removeItem(K(k)));
  sessions = []; daily = {}; food = {}; myfoods = []; meas = {}; notes = {}; notelog = []; feedback = []; phKeys = []; try { indexedDB.deleteDatabase('mx-photos-' + (USER ? USER.id : 'x')); } catch (e) {} active = null; timer = null; settings = { inc: {}, sound: true, vibrate: true, override: null, theme: 'system', goals: { steps: 10000, sleep: 8, protein: 130 }, ai: { key: '', model: 'gemini-3.1-flash-lite' } };
  toast('All data deleted'); go('home', {}, true);
}

/* remember a food for next time, with its latest numbers */
function keepFood(e) {
  const m = myfoods.find(f => f.name.toLowerCase() === e.name.toLowerCase());
  if (m) { m.kcal = e.kcal; m.p = e.p; m.c = e.c; m.f = e.f; m.fi = e.fi; m.n++; m.last = Date.now(); }
  else { myfoods.push({ id: uid(), name: e.name, kcal: e.kcal, p: e.p, c: e.c, f: e.f, fi: e.fi, n: 1, last: Date.now() }); if (myfoods.length > 300) myfoods.sort((a, b) => b.last - a.last).length = 300; }
}

async function exportData() {
  settings.lastBackup = Date.now(); saveSettings();
  const data = { app: 'metrix-train', schema: 1, exportedAt: new Date().toISOString(), sessions, daily, food, myfoods, meas, notes, notelog, feedback, settings: Object.assign({}, settings, { ai: undefined }) };
  const name = 'metrix-train-' + new Date().toISOString().slice(0, 10) + '.json';
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  if (NX.on) return NX.share(blob, name, 'application/json');
  try {
    const f = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'MetriX Train backup' }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
}
function importData(file) {
  const fr = new FileReader();
  fr.onload = () => {
    try {
      const d = JSON.parse(fr.result);
      if (!d || !Array.isArray(d.sessions)) throw new Error('Not a MetriX Train backup');
      if (d.schema && d.schema > 1) throw new Error('This backup is from a newer version. Update the app first');
      let add = 0, upd = 0;
      d.sessions.forEach(s => {
        if (!s || !s.id || !Array.isArray(s.exercises)) return;
        const i = sessions.findIndex(x => x.id === s.id);
        if (i < 0) { sessions.push(s); add++; } else if ((s.updatedAt || 0) > (sessions[i].updatedAt || 0)) { sessions[i] = s; upd++; }
      });
      if (Array.isArray(d.myfoods)) { d.myfoods.forEach(f => { if (f && f.name && !myfoods.some(x => x.name.toLowerCase() === f.name.toLowerCase())) myfoods.push(f); }); saveMy(); }
      if (d.food && typeof d.food === 'object') {
        Object.keys(d.food).forEach(k => { if (!Array.isArray(d.food[k])) return; food[k] = food[k] || []; d.food[k].forEach(e => { if (e && e.id && !food[k].some(x => x.id === e.id)) food[k].push(e); }); });
        saveFood();
      }
      if (d.notes && typeof d.notes === 'object') { Object.keys(d.notes).forEach(k => { if (!notes[k]) notes[k] = d.notes[k]; }); }
      if (Array.isArray(d.notelog)) { d.notelog.forEach(n => { if (n && n.t && !notelog.some(x => x.t === n.t && x.name === n.name)) notelog.push(n); }); notelog.sort((a, b) => a.t - b.t); }
      saveNotes();
      if (Array.isArray(d.feedback)) { d.feedback.forEach(n => { if (n && n.t && !feedback.some(x => x.t === n.t)) feedback.push(n); }); feedback.sort((a, b) => a.t - b.t); saveFeedback(); }
      if (d.meas && typeof d.meas === 'object') { Object.keys(d.meas).forEach(k => { if (!meas[k]) meas[k] = d.meas[k]; }); saveMeas(); }
      if (d.daily && typeof d.daily === 'object') { Object.keys(d.daily).forEach(k => { if (!daily[k]) daily[k] = d.daily[k]; }); saveDaily(); }
      if (d.settings && typeof d.settings === 'object') {
        const ai = settings.ai, ns = Object.assign({}, settings, d.settings); ns.ai = ai;
        ns.goals = Object.assign({}, settings.goals, d.settings.goals || {}); settings = ns; saveSettings(); applyTheme();
      }
      saveSessions(); toast('Imported ' + add + ' new, ' + upd + ' updated' + (d.settings ? ', settings restored' : '')); render();
    } catch (e) { toast('Import failed: ' + e.message); }
  };
  fr.readAsText(file);
}

async function act(a, el = { dataset: {} }) {
  const i = +el.dataset.i, j = +el.dataset.j;
  track('a:' + a);
  if (dailyAct(a, el) || usageAct(a, el) || progAct(a, el) || widgetAct(a, el) || listAct(a, el, i, j)) return;
  switch (a) {
    case 'start':
      { const k = el && el.dataset && el.dataset.k; startPicked(k && dayOf(k) ? k : nextWorkout().dayKey); } break;
    case 'resume': closeModal(); open = firstIncomplete(active); go('workout'); break;
    case 'discard': if (confirm('Discard the workout in progress?')) { active = null; LSset('mx.active', null); render(); } break;
    case 'picker': go('train', { picker: true }, true); break;
    case 'toggle': open = open === i ? -1 : i; render(); break;
    case 'note-save': {
      const x = cur().exercises[i], machine = ($('#nt-machine').value || '').trim(), note = ($('#nt-text').value || '').trim(), tags = [...document.querySelectorAll('#mdl .ntg.on')].map(b => b.textContent);
      if (!machine && !note && !tags.length) delete notes[x.name];
      else { notes[x.name] = { machine, note, tags, at: Date.now() }; if (note || tags.length) notelog.push({ t: Date.now(), name: x.name, note, tags }); }
      saveNotes(); closeModal(); toast('Note saved'); render(); break;
    }
    case 'nq-in': { hist.nq = el.value; const l = $('#nt-list'); if (l) l.innerHTML = notesList((hist.nq || '').toLowerCase()); break; }
    case 'skip-undo': { const x = cur().exercises[i]; delete x.skipped; delete x.skipWhy; persist(); render(); break; }
    case 'add-do': {
      const name = ($('#ad-name').value || '').trim(), n = Math.max(1, Math.min(10, parseInt($('#ad-sets').value, 10) || 3));
      if (!name) { toast('Type the exercise name.'); break; }
      const nw = $('#ad-nw').checked || isNW(name), ex = { name, id: null, noWeight: nw, lo: 8, hi: 12 }, prev = prevFor(ex);
      const sets = [...Array(n)].map((_, k) => { const p = prev ? (prev.sets[k] || prev.sets[prev.sets.length - 1]) : null; return { w: nw ? 0 : (p ? bellW(name, p.w) : 0), r: p ? p.r : 10, done: false }; });
      const c = cur(); c.exercises.push({ slotId: null, name, sets, extra: true, nw: nw || undefined });
      open = c.exercises.length - 1; closeModal(); persist(); render();
      setTimeout(() => { wlJump(); }, 0); break;
    }
    case 'warm-add': {
      const x = cur().exercises[i], ex = exOf(x); x.warm = x.warm || [];
      const top = x.sets[0] ? dw(x.sets[0].w) : 0, d = incD(ex), f = x.warm.length ? 0.7 : 0.5;
      x.warm.push({ w: ex.noWeight ? 0 : Math.max(0, rnd(fw(rd(Math.round(top * f / d) * d)))), r: x.warm.length ? 5 : 8, done: false }); persist(); render(); break;
    }
    case 'warm-rm': { const x = cur().exercises[i]; if (x.warm && x.warm.length) x.warm.pop(); persist(); render(); break; }
    case 'wr+': case 'wr-': { const t = cur().exercises[i].warm[j]; t.r = Math.max(0, (t.r || 0) + (a === 'wr+' ? 1 : -1)); persist(); render(); break; }
    case 'wdone': { const t = cur().exercises[i].warm[j]; t.done = !t.done; if (t.done) buzz(20); persist(); render(); break; }
    case 'rpe': { const t = cur().exercises[i].sets[j], v = +el.dataset.v; t.rpe = t.rpe === v ? undefined : v; persist(); render(); break; }
    case 'bar-in': { const n = el.dataset.n, v = parseFloat(String(el.value).replace(',', '.')); setExOpt(n, { bar: v > 0 ? rnd(fw(v)) : 0, nb: v === 0 ? 1 : undefined }); render(); break; }
    case 'csv': exportCsv(el.dataset.k); break;
    case 'meas-in': {
      const mon = el.dataset.mon, f = el.dataset.f, v = parseFloat(String(el.value).replace(',', '.'));
      meas[mon] = meas[mon] || {};
      if (isNaN(v) || v <= 0) delete meas[mon][f]; else meas[mon][f] = rnd(fl(v));
      if (!Object.keys(meas[mon]).length) delete meas[mon];
      saveMeas(); break;
    }
    case 'ph-pick': $('#ph-file').click(); break;
    case 'rv-ai': if (!settings.aiOk) { askAi('rv-ai'); break; } await reviewAi(); break;
    case 'scan-open': scanBC = null; openScan(); break;
    case 'label-read': { const f = $('#lbl-file'); if (!f) break; f.onchange = () => { if (f.files && f.files[0]) readLabel(f.files[0]); }; f.click(); break; }
    case 'scan-go': lookupCode(($('#sc-num') || {}).value); break;
    case 'w+': case 'w-': {
      const c = cur(), x = c.exercises[i], d = incD(exOf(x));
      setW(c, i, j, Math.max(0, rnd(fw(rd(dw(x.sets[j].w || 0) + (a === 'w+' ? d : -d)))))); persist(); render(); break;
    }
    case 'r+': case 'r-': {
      const t = cur().exercises[i].sets[j]; t.r = Math.max(0, (t.r || 0) + (a === 'r+' ? 1 : -1)); persist(); render(); break;
    }
    case 'done': {
      const c = cur(), x = c.exercises[i], t = x.sets[j];
      if (!t.done && !view.params.edit) {
        const exz = exOf(x), zw = !exz.noWeight && !exz.wlabel && !t.w, zr = !t.r;
        if ((zw || zr) && !(zeroOk && zeroOk.i === i && zeroOk.j === j && Date.now() - zeroOk.t < 5000)) {
          zeroOk = { i, j, t: Date.now() };
          toast((zr ? 'Reps are 0.' : 'Weight is 0.') + ' Tap Log again to save it anyway.'); break;
        }
        zeroOk = null;
      }
      if (view.params.edit) { t.done = !t.done; if (t.done) { buzz(20); if (x.sets.every(s => s.done)) open = -1; } persist(); render(); break; }
      if (t.done) break;
      const oldW = x.sets.map(q => q.w), oldT = timer, ex = exOf(x), nb = beats(t, bestSet(x.name, c.id), !!ex.noWeight);
      t.done = true; t.at = Date.now(); buzz(20);
      if (t.w) x.sets.forEach((q, n) => { if (n > j && !q.done) q.w = t.w; });
      const { n, rest } = wlAfter(c, i), y = c.exercises[n], m = wlMate(c, i), mr = m >= 0 ? exOf(c.exercises[m]).rest : ex.rest;
      if (n >= 0) open = n;
      if (!rest || n < 0) { timer = null; saveTimer(); } else startTimer(Math.max(ex.rest[0], mr[0]), Math.max(ex.rest[1], mr[1]), 'set ' + (y.sets.findIndex(q => !q.done) + 1) + ', ' + y.name, { i, j });   // no rest inside a pair or after the last set
      persist(); render(); if (n !== i && n >= 0) wlJump();
      wToast('Set ' + (j + 1) + ' logged' + (nb ? '. NEW BEST' : ''), () => {
        if (active !== c) return; t.done = false; delete t.at; delete t.rpe; x.sets.forEach((q, m) => { if (!q.done) q.w = oldW[m]; }); timer = oldT; saveTimer(); open = c.exercises.indexOf(x); persist(); render();
      });
      break;
    }
    case 'apply': cur().exercises[i].sets.forEach(t => { if (!t.done) t.w = parseFloat(el.dataset.w); }); persist(); render(); break;
    case 'addset': { const s = cur().exercises[i].sets, l = s[s.length - 1] || { w: 0, r: 8 }; s.push({ w: l.w, r: l.r, done: false }); persist(); render(); break; }
    case 'rmset': {
      const s = cur().exercises[i].sets;
      if (s.length > 1 && !s[s.length - 1].done) { s.pop(); persist(); render(); } else toast('Only an unfinished last set can be removed.');
      break;
    }
    case 'inc': {
      const ex = exOf(cur().exercises[i]);
      if (UW() === 'lb') { const st = [1, 2.5, 5, 10]; settings.incLb = settings.incLb || {}; settings.incLb[ex.name] = st[(st.indexOf(incD(ex)) + 1) % st.length]; }
      else { const steps = [1, 1.25, 2, 2.5, 5, 10]; settings.inc[ex.name] = steps[(steps.indexOf(getInc(ex)) + 1) % steps.length]; }
      saveSettings(); render(); break;
    }
    case 'tskip': timer = null; saveTimer(); render(); break;
    case 'tstart': if (timer) { timer.state = 'run'; timer.start = Date.now(); timer.acc = 0; timer.f1 = 0; timer.w = 0; saveTimer(); render(); } break;
    case 'tpause': if (timer && timer.state === 'run') { timer.acc = tel(timer); timer.state = 'pause'; timer.start = null; saveTimer(); render(); } break;
    case 'tresume': if (timer && timer.state === 'pause') { timer.state = 'run'; timer.start = Date.now(); saveTimer(); render(); } break;
    case 't+30': case 't-30': {
      if (!timer) break;
      const d = a === 't+30' ? 30 : -30;
      timer.min = Math.max(10, timer.min + d); timer.max = Math.max(timer.min, timer.max + d);
      const s = tel(timer), run = (timer.state || 'run') === 'run'; timer.f1 = run && s >= timer.min ? 1 : 0; timer.w = 0;
      saveTimer(); tick(); break;
    }
    case 'finish': {
      const c = active, left = totalCount(c) - doneCount(c);
      if (doneCount(c) === 0) { toast('No sets logged yet.'); break; }
      if (left > 0) { wSheet(`<h3 class="wl-q">Finish ${esc(c.name)}?</h3><p style="margin:6px 0 16px">${doneCount(c)} of ${totalCount(c)} sets logged. Sets you did not log are not saved.</p><button class="btn" data-act="finish-ok">Finish</button><button class="btn ghost" style="margin-top:8px" data-act="mdl-close">Keep going</button>`); break; }
      finishWorkout(); break;
    }
    case 'finish-ok': closeModal(); if (active && doneCount(active)) finishWorkout(); break;
    case 'daily-in': {
      const k = el.dataset.k || todayKey(), f = el.dataset.f, v = parseFloat(String(el.value).replace(',', '.'));
      daily[k] = daily[k] || {};
      if (isNaN(v) || v < 0) delete daily[k][f]; else daily[k][f] = f === 'steps' ? Math.round(v) : f === 'weight' ? (UW() === 'lb' ? rnd(fw(v)) : r1(v)) : rnd(v);
      if (!Object.keys(daily[k]).length) delete daily[k];
      saveDaily(); if (el.dataset.k) { const ae = document.activeElement; if (!ae || ae === document.body || !/INPUT/.test(ae.tagName)) render(); } break;
    }
    case 'tol-in': {
      const v = Math.min(100, Math.max(70, parseInt(el.value, 10) || 80)); settings.tol = v; saveSettings();
      const a = $('#tol-v'), l = $('#tol-l'); if (a) a.textContent = v + '%'; if (l) l.innerHTML = tolList(); break;
    }
    case 'food-ai': {
      const txt = mealParse(($('#fd-name').value || '').trim()).clean, msg = $('#fd-aimsg'), btn = $('#fd-ai');
      const say = m => { if (msg) msg.innerHTML = '<small>' + esc(m) + '</small>'; };
      if (!txt) { say('Type what you ate first, with amounts if you know them.'); break; }
      const hit = myfoods.find(f => f.name.toLowerCase() === txt.toLowerCase());
      if (hit) { revealNums(); $('#fd-kcal').value = hit.kcal; $('#fd-p').value = hit.p; $('#fd-c').value = hit.c; $('#fd-f').value = hit.f || 0; $('#fd-fi').value = hit.fi || 0; say('From your foods, instant. Tap Add to today.'); break; }
      if (!settings.ai.key) { say('Add your free Gemini key in Me, under Nutrition and AI.'); break; }
      if (!settings.aiOk) { askAi('food-ai'); break; }
      btn.disabled = true; btn.textContent = '...'; showMore(); say('Asking the AI...');
      try {
        const prompt = 'Estimate the total nutrition for this meal or food: "' + txt + '". Use the amounts given. If an amount is missing, assume one typical serving. Cooked weights unless stated otherwise. Return JSON with kcal (calories), protein_g, carbs_g, fat_g and fiber_g as numbers for the whole thing combined.';
        const body = JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json',
            responseSchema: { type: 'OBJECT', properties: { kcal: { type: 'NUMBER' }, protein_g: { type: 'NUMBER' }, carbs_g: { type: 'NUMBER' }, fat_g: { type: 'NUMBER' }, fiber_g: { type: 'NUMBER' } }, required: ['kcal', 'protein_g', 'carbs_g', 'fat_g', 'fiber_g'] } }
        });
        const models = [...new Set([settings.ai.model, 'gemini-flash-lite-latest', 'gemini-2.5-flash-lite', 'gemini-flash-latest', 'gemini-2.5-flash'])];
        const ctls = []; let done = false;
        const sleep = ms => new Promise(res => setTimeout(res, ms));
        const tryModel = async m => {
          let last = 0;
          for (let a = 0; a < 2; a++) {
            const ctl = new AbortController(); ctls.push(ctl); const to = setTimeout(() => ctl.abort(), 15000);
            let r;
            try {
              r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(m) + ':generateContent', {
                method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': settings.ai.key }, body
              });
            } catch (err) { if (done) throw err; last = 0; continue; } finally { clearTimeout(to); }
            if (r.ok) { const j = await r.json(); return { m, j }; }
            last = r.status;
            if (r.status === 400 || r.status === 403) {
              const t = await r.clone().text().catch(() => ''); const e = new Error('x'); e.key = /api key|API_KEY|permission/i.test(t); e.status = r.status; throw e;
            }
            if (r.status === 404) { const e = new Error('x'); e.status = 404; throw e; }
            if (a === 0) await sleep(800);
          }
          const e = new Error('x'); e.status = last || 503; throw e;
        };
        const race = async list => {
          try { const w = await Promise.any(list.map(tryModel)); done = true; ctls.forEach(c => c.abort()); return w; }
          catch (agg) { return agg; }
        };
        let w = await race(models.slice(0, 3));
        if (w instanceof AggregateError && !w.errors.some(x => x.key)) { say('Those models are busy, trying others...'); w = await race(models.slice(3)); }
        if (w instanceof AggregateError) {
          const keyBad = w.errors.some(x => x.key), st = Math.max(0, ...w.errors.map(x => x.status || 0));
          throw new Error(keyBad ? 'Google rejected the key. Check it in Me.' : st === 429 ? 'Free limit reached or too many requests. Wait a minute and try again.' : 'Google\'s AI is overloaded on every model right now. Try the database search, or type the numbers.');
        }
        const used = w.m;
        const out = JSON.parse(w.j.candidates[0].content.parts[0].text);
        const k = Math.round(+out.kcal), p = r1(+out.protein_g), c = r1(+out.carbs_g), fa = r1(+out.fat_g || 0), fi = r1(+out.fiber_g || 0);
        if ([k, p, c, fa, fi].some(v => isNaN(v) || v < 0)) throw new Error('The AI gave an unusable answer. Try rewording.');
        revealNums(); $('#fd-kcal').value = k; $('#fd-p').value = p; $('#fd-c').value = c; $('#fd-f').value = fa; $('#fd-fi').value = fi;
        say('Estimate: ' + k + ' kcal, ' + p + ' g protein, ' + c + ' g carbs, ' + fa + ' g fat, ' + fi + ' g fiber. Edit if needed, then tap Add to today.' + (used && used !== settings.ai.model ? ' (answered by ' + used + ')' : ''));
      } catch (e) {
        say(e.name === 'AbortError' ? 'Timed out. Check your connection and try again.' : (e instanceof TypeError ? 'No connection. You can still type the numbers yourself.' : e.message));
      }
      btn.disabled = false; btn.textContent = 'AI';
      break;
    }
    case 'food-pick': {
      const f = myfoods.find(x => x.id === el.dataset.id); if (!f) break;
      $('#fd-name').value = f.name; revealNums(); $('#fd-kcal').value = f.kcal; $('#fd-p').value = f.p; $('#fd-c').value = f.c; $('#fd-f').value = f.f || 0; $('#fd-fi').value = f.fi || 0;
      $('#fd-aimsg').innerHTML = '<small>From your foods. Tap Add to today.</small>'; $('#fd-res').innerHTML = ''; if (foodsOpen) { foodsOpen = false; $('#fd-fold').innerHTML = foodsFold(); } break;
    }
    case 'food-db': {
      const q = ($('#fd-name').value || '').trim(), msg = $('#fd-aimsg'), box = $('#fd-res'), btn = $('#fd-db');
      if (!q) { msg.innerHTML = '<small>Type a food or product name first.</small>'; break; }
      btn.disabled = true; btn.textContent = 'Searching...'; msg.innerHTML = '<small>Searching Open Food Facts...</small>'; box.innerHTML = '';
      try {
        const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 10000);
        const r = await fetch('https://world.openfoodfacts.org/cgi/search.pl?search_terms=' + encodeURIComponent(q) + '&search_simple=1&action=process&json=1&page_size=8&fields=product_name,brands,nutriments,serving_quantity', { signal: ctl.signal });
        clearTimeout(to);
        if (!r.ok) throw new Error('The database returned an error (' + r.status + ').');
        const j = await r.json();
        dbRes = (j.products || []).filter(p => p.product_name && p.nutriments && p.nutriments['energy-kcal_100g'] != null).slice(0, 5);
        if (!dbRes.length) msg.innerHTML = '<small>No matches. Try the AI estimate or type the numbers.</small>';
        else {
          msg.innerHTML = '<small>Pick one, then set the grams you ate. Values are per 100 g from the database.</small>';
          box.innerHTML = dbRes.map((p, k) => `<button class="dbr" data-act="food-db-pick" data-i="${k}"><b>${esc(p.product_name)}</b>${p.brands ? ' <small>' + esc(p.brands.split(',')[0]) + '</small>' : ''}<small>${Math.round(p.nutriments['energy-kcal_100g'])} kcal, ${Math.round((p.nutriments.proteins_100g || 0) * 10) / 10} g protein, ${Math.round((p.nutriments.carbohydrates_100g || 0) * 10) / 10} g carbs per 100 g</small></button>`).join('');
        }
      } catch (err) {
        msg.innerHTML = '<small>' + esc(err.name === 'AbortError' ? 'The database is slow right now. Try the AI estimate or type the numbers.' : err instanceof TypeError ? 'No connection.' : err.message) + '</small>';
      }
      btn.disabled = false; btn.textContent = 'Search database';
      break;
    }
    case 'food-db-pick': {
      const p = dbRes[i]; if (!p) break;
      $('#fd-res').innerHTML = `<div class="card sm" style="margin-bottom:10px"><b>${esc(p.product_name)}</b><label style="margin:8px 0 0">Grams eaten<input id="fd-g" type="number" inputmode="decimal" min="0" value="${Math.round(p.serving_quantity) || 100}"></label></div>`;
      window.__dbp = p; if (!$('#fd-name').value.trim()) $('#fd-name').value = p.product_name;
      applyDb(); $('#fd-aimsg').innerHTML = '<small>Numbers fill from the database. Change the grams if needed, then tap Add to today.</small>';
      break;
    }
    case 'food-add': {
      const num = id => { const v = parseFloat(String($('#' + id).value).replace(',', '.')); return isNaN(v) || v < 0 ? 0 : Math.round(v * 10) / 10; };
      const mp = mealParse(($('#fd-name').value || '').trim()), now = Date.now(), mk = mealSel !== 'auto' ? mealSel : (mp.key && mp.key !== '*' ? mp.key : mealByTime(now));
      const e = { id: uid(), t: now, m: mk, name: mp.clean, kcal: Math.round(num('fd-kcal')), p: num('fd-p'), c: num('fd-c'), f: num('fd-f'), fi: num('fd-fi') };
      if (!e.kcal && !e.p && !e.c && !e.f && !e.fi) { toast('Enter calories or a nutrient.'); break; }
      const k = fuelK(); if (k !== todayKey()) e.t = tOnDay(k); food[k] = food[k] || []; food[k].push(e); saveFood();
      if (e.name) {
        keepFood(e);
        if (scanBC) { const s = myfoods.find(f => f.name.toLowerCase() === e.name.toLowerCase()); if (s) s.bc = scanBC; scanBC = null; }
        saveMy();
      }
      toast('Added to ' + (MEALS.find(x => x[0] === mk) || [0, 'today'])[1].toLowerCase()); mealSel = 'auto'; render(); break;
    }
    case 'metric': hist.metric = el.dataset.m; render(); break;
    case 'range': hist.range = +el.dataset.r; render(); break;
    case 'export': exportData(); break;
    case 'ai-agree': { settings.aiOk = true; saveSettings(); closeModal(); const nx = el.dataset.next; if (nx) act(nx, el); break; }
    case 'relogin': showModal(`<div class="m" style="color:var(--acct)">SIGN IN AGAIN</div><p style="margin:8px 0 12px">Your data on this phone is safe. Enter your password to start syncing again.</p><input id="rl-pass" type="password" autocomplete="current-password" placeholder="Password" class="big"><div class="row" style="gap:8px;margin-top:12px;flex-wrap:nowrap"><button class="btn ghost" style="flex:1" data-act="mdl-close">Cancel</button><button class="btn" style="flex:1.4" data-act="relogin-go">Sign in</button></div>`); setTimeout(() => { const i = $('#rl-pass'); if (i) i.focus(); }, 50); break;
    case 'relogin-go': {
      const pw = ($('#rl-pass') || {}).value || ''; if (!pw) { toast('Enter your password'); break; }
      el.disabled = true; window.MXSYNC.login(window.MXSYNC.user() || localStorage.getItem('mx.user') || '', pw).then(() => { closeModal(); toast('Signed in. Syncing.'); window.MXSYNC.now(); render(); }).catch(e => { el.disabled = false; toast(e.net ? 'No connection. Try again when online.' : 'Wrong password'); });
      break;
    }
    case 'sync-now': if (window.MXSYNC) { toast('Syncing...'); window.MXSYNC.now(); } break;
    case 'logout': try { if (window.MXSYNC) window.MXSYNC.logout(); ['mx.auth', 'mx.user', 'mx.pfx'].forEach(k => localStorage.removeItem(k)); } catch (x) {} location.replace(location.pathname); break;
    case 'update': showModal(`<div class="m" style="color:var(--acct)">UPDATE APP</div><div class="n" style="font-size:2.375rem;margin:8px 0;text-transform:uppercase">Are you sure?</div><p>The app reloads and gets the newest version. Your workouts, food and settings stay on this phone.</p><div class="mrow"><button class="btn ghost" data-act="mdl-close">Cancel</button><button class="btn" data-act="update-yes">Yes, update</button></div>`); break;
    case 'update-yes': {
      try { localStorage.setItem('mx.fromVer', VERSION); } catch (e) {}
      try {
        if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
        if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
      } catch (e) {}
      location.replace(location.pathname + '?r=' + Date.now()); break;
    }
    case 'nx-setup': NX.setup(); break;
    case 'nx-later': NX.later(); break;
    case 'nx-health': NX.askHealth().then(render); break;
    case 'nx-open': NX.open(); break;
    case 'nx-apk': NX.getApk(); break;
    case 'nx-alarm': NX.askAlarm().then(render); break;
    case 'mdl-close': closeModal(); break;
    case 'whatsnew-ok': try { localStorage.setItem('mx.seenVer', VERSION); localStorage.removeItem('mx.fromVer'); } catch (e) {} closeModal(); break;
  }
}

document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
  const a = e.target.closest('[data-act]');
  if (!a || ['INPUT', 'SELECT', 'TEXTAREA'].includes(a.tagName)) return;
  act(a.dataset.act, a);
});
document.addEventListener('change', e => {
  const a = e.target.closest('[data-act]');
  if (a && ['INPUT', 'SELECT', 'TEXTAREA'].includes(a.tagName)) act(a.dataset.act, a);
});
document.addEventListener('input', e => {
  if (e.target.id === 'fd-name') { const b = $('#fd-sug'); if (b) b.innerHTML = sugHTML(e.target.value); if (e.target.value.trim()) showMore(); }
  else if (e.target.id === 'fd-g') applyDb();
  else if (e.target.id === 'fd-fq') { $('#fd-fl').innerHTML = foodsList(e.target.value); }
  else if (e.target.id === 'wl-w' || e.target.id === 'wl-r') { const { i, j } = e.target.dataset, g = $('#r1go-t-' + i), w = $('#wl-w'), n = q => q ? r1(Math.max(0, parseFloat(q.value) || 0)) : active.exercises[i].sets[j].r || 0; if (w) w.classList.toggle('lg', w.value.length > 4); if (g) g.textContent = 'Log set ' + (+j + 1) + ': ' + (w ? n(w) + ' \u00d7 ' + n($('#wl-r')) : n($('#wl-r')) + ' reps'); } // label follows typing, saved on change
  else if (e.target.id === 'wl-q') $('#wl-ql').innerHTML = wlFindList(+e.target.dataset.i, e.target.value);
  else if (e.target.id === 'nt-q') act('nq-in', e.target);
  else if (e.target.id === 'tol-r') act('tol-in', e.target);
});
/* the sign-in ended: say it once per opening, on the home page only, never during a workout */
let toldLogin = false;
window.addEventListener('mxsync', () => {
  if (toldLogin || !window.MXSYNC || MXSYNC.status().state !== 'login' || !skUp() || active || SX.top || SX.open || SX.busy() || SX.typing() || $('#mdl')) return; toldLogin = true;
  SX.sheet('<h2>Sync is paused</h2><p>Your sign-in ended. What you log stays on this phone, and goes up once you sign in again.</p><button class="act" data-do="relogin">Sign in</button><button class="lnk" data-a="sheet-x">Not now</button>');
});
document.addEventListener('pointerdown', unlockAudio);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { wake(); tick(); autoSupps('daily'); } });

