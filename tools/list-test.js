// Workout list: one tap logging, any order, undo, do it later, skip, swap, finish. Sets must stay with the exercise they were done on.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/list-test.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const src = fs.readFileSync(path.join(__dirname, 'smoke.js'), 'utf8'), VV = fs.readFileSync(path.join(__dirname, '..', 'js-core.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
const seed = eval('(' + src.match(/function seed[\s\S]*?\n}\n/)[0] + ')'), out = [];
const eq = (n, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); out.push(g === w); if (g !== w) console.log('FAIL', n, 'got', g, 'want', w); };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 384, height: 832 }, serviceWorkers: 'block' }), p = await c.newPage(), ev = (f, a) => p.evaluate(f, a);
  p.on('pageerror', e => { out.push(false); console.log('PAGE ERROR', e.message); }); p.on('dialog', d => { out.push(false); console.log('UNEXPECTED DIALOG', d.message()); d.accept(); });
  await p.route(/supabase|googleapis/, r => r.abort()); await p.clock.install({ time: new Date(2026, 10, 26, 13, 30) });
  await p.addInitScript(`if (!localStorage.getItem('mx.settings')) { ${seed('dark')} }`);
  await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(500);
  const names = () => ev(() => active.exercises.map(x => x.name)), op = () => ev(() => open), dn = () => ev(() => active.exercises.map(x => x.sets.filter(t => t.done).length)), log = '.dock [data-act=done]', un = '#toast .wx-un', pick = async i => { if (await op() !== i) await p.click(`.wl-x[data-i="${i}"]`, { timeout: 4000 }); }, chg = async a => { await p.click('[data-act=wl-chg]'); await p.click(`#mdl [data-act=${a}]`); };
  await ev(() => startPicked('lowerA')); const N = await names();
  await p.fill('#wl-w', '100'); eq('label follows typing', await p.textContent('.dock .r1go'), 'Log set 1: 100 \u00d7 8');
  await p.click(log); eq('one tap logs', await dn(), [1, 0, 0, 0, 0, 0]); eq('weight carries to the next sets', await ev(() => active.exercises[0].sets.map(t => t.w)), [100, 100, 100, 100]); eq('rest started', await ev(() => timer.state + timer.min), 'run120');
  eq('message does not cover the dock', await ev(() => $('#toast').getBoundingClientRect().bottom < $('.dock').getBoundingClientRect().top - 300), true);
  await p.click(un); eq('undo a log', [await dn(), await ev(() => [timer, active.exercises[0].sets[0].at || null])], [[0, 0, 0, 0, 0, 0], [null, null]]);
  await p.click(log); await p.click('.wl-p .d'); eq('tap a logged set opens it again', (await dn())[0], 0); await p.click(un); eq('and undo', [(await dn())[0], await ev(() => !!active.exercises[0].sets[0].at)], [1, true]);
  await pick(2); eq('open any exercise', await op(), 2); await p.fill('#wl-w', '40'); await p.click(log); await p.click(log); eq('last set opens the next one', [await op(), await dn()], [3, [1, 0, 2, 0, 0, 0]]);
  // rest row: focus stays while the timer runs out
  await p.focus('#wl-w'); await p.clock.runFor(125000); eq('rest over, field keeps focus', [/^0:\d\dSet 1 of \d is onHide$/.test(await p.textContent('#rs')), await ev(() => document.activeElement.id)], [true, 'wl-w']); await p.click('#rs [data-act=tskip]'); eq('hide', await p.textContent('#rs'), 'Rest starts by itself after each set');
  // later: the timer keeps pointing at its set
  await pick(0); await p.click(log); await chg('wl-later'); eq('do it later moves to the end', await names(), [...N.slice(1), N[0]]); eq('timer follows', await ev(() => active.exercises[timer.ref.i].name + timer.ref.j), N[0] + '1'); eq('next one open', await op(), 0);
  await p.click(un); eq('undo later', [await names(), await op(), await ev(() => timer.ref)], [N, 0, { i: 0, j: 1 }]);
  await pick(1); await chg('wl-skip'); eq('skip', [await ev(() => active.exercises[1].skipped), await op(), await ev(() => totalCount(active))], [true, 3, 15]); await p.click(un); eq('undo skip', await ev(() => [active.exercises[1].skipped || false, totalCount(active)]), [false, 18]);
  // swap with nothing logged, back again
  await pick(1); await p.click('[data-act=wl-chg]'); await p.click('#mdl [data-act=wl-swap] >> nth=0'); const sw = await ev(() => [active.exercises[1].name, active.exercises[1].orig, active.exercises[1].sets.length]); eq('swap', [sw[0] !== N[1], sw[1], sw[2]], [true, N[1], 3]);
  await p.click('[data-act=wl-chg]'); eq('same muscle offered', await ev(() => { const m = n => musOf(n)[0][0]; return [...document.querySelectorAll('#mdl [data-act=wl-swap]')].every(e => m(e.dataset.n) === m('Romanian Deadlift')); }), true); await p.click(`#mdl [data-n="${N[1]}"]`); eq('swap back', await ev(() => [active.exercises[1].name, active.exercises[1].orig || null]), [N[1], null]);
  // swap half way: logged sets stay where they were done
  await pick(0); await p.click('[data-act=wl-chg]'); await p.click('#mdl [data-act=wl-find]'); await p.fill('#wl-q', 'belt squat'); await p.click('#mdl [data-new]');
  eq('swap half way', await ev(() => active.exercises.slice(0, 2).map(x => [x.name, x.sets.map(t => t.done), x.slotId != null])), [[N[0], [true, true], true], ['belt squat', [false, false], false]]); await p.click(un); eq('undo swap', [await names(), await ev(() => active.exercises[0].sets.length)], [N, 4]);
  await p.click('[data-act=wl-chg]'); await p.click('#mdl [data-a=addset]'); eq('add a set', await ev(() => active.exercises[0].sets.length), 5); await p.click('[data-act=wl-chg]'); await p.click('#mdl [data-a=ps-tog]'); eq('each side, sheet stays', [await p.locator('#mdl .wl-tools').count(), await ev(() => exOpt('Leg Press').ps)], [1, true]); await ev(() => closeModal());
  await p.reload(); await p.waitForTimeout(400); eq('kept after reload', [await ev(() => view.name), await dn()], ['workout', [2, 0, 2, 0, 0, 0]]);
  // Pallof Press: reps only
  await pick(5); eq('reps only has no weight', [await p.locator('#wl-w').count(), await p.textContent('.dock .r1go')], [0, 'Log set 1: 10 reps']);
  for (let i = 0; i < 3; i++) await p.click(log); eq('after the last exercise it goes back to the first open one', await op(), 0);
  // layout in every look, theme and size
  let bad = 0;
  for (const [look, th] of [['classic', 'dark'], ['classic', 'light'], ['carbon', 'dark'], ['dusk', 'dark'], ['horizon', 'dark']]) for (const [w, z] of [[360, 0.82], [384, 0.82], [412, 1], [360, 1]]) {
    await p.setViewportSize({ width: w, height: 832 }); await ev(([l, t, z]) => { settings.look = l; settings.theme = t; settings.scale = z; applyTheme(); }, [look, th, z]);
    for (const s of ['open', 'done', 'warm', 'sheet']) {
      const r = await ev(s => {
        closeModal(); open = s === 'done' ? 2 : 0; active.exercises[1].skipped = true; active.exercises[0].warm = s === 'warm' ? [{ w: 40, r: 8, done: false }] : []; settings.rpe = s === 'warm'; active.exercises[0].sets.forEach(t => { t.w = 142.5; }); render(); if (s === 'sheet') wlChange(0);
        const o = []; if (document.documentElement.scrollWidth > innerWidth + 1) o.push('page overflow');
        document.querySelectorAll('#app *, #mdl *').forEach(e => { if (e.closest('svg,.sk-reps') || !e.offsetParent && !e.closest('.dock,#mdl')) return; const r = e.getBoundingClientRect(), t = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()); if (r.width && (r.right > innerWidth + 1 || r.left < -1)) o.push('wide ' + e.className); if (t && parseFloat(getComputedStyle(e).fontSize) < 11.9) o.push('small ' + e.textContent.slice(0, 20)); if (e.tagName === 'INPUT' && e.type === 'number' && e.scrollWidth > e.clientWidth + 1) o.push('cut number ' + e.id); if (e.tagName === 'BUTTON' && r.height && r.height < 40 && !e.matches('.wl-try,.mx')) o.push('low button ' + e.textContent.trim().slice(0, 20)); });
        return [...new Set(o)];
      }, s);
      if (r.length) { bad += r.length; console.log(look, th, w, z, s, r.join(' | ')); }
      if (w === 384 || z === 1 && w === 360) await p.screenshot({ path: `/tmp/list_${look}_${th}_${w}_${s}.png` });
    }
  }
  eq('layout problems', bad, 0);
  await ev(() => { settings.look = 'classic'; applyTheme(); closeModal(); delete active.exercises[1].skipped; settings.rpe = undefined; render(); });
  await p.click('.wl-h [data-act=finish]'); await p.click('#mdl [data-act=finish-ok]'); eq('finish saves what was logged', await ev(() => { const s = sessions[sessions.length - 1]; return [active, view.name, s.exercises.map(x => x.name + x.sets.length)]; }), [null, 'summary', [N[0] + 2, N[2] + 2, N[5] + 3]]);
  // editing a finished workout keeps the old screen
  await ev(() => act('edit-session', { dataset: { id: sessions[sessions.length - 1].id } })); await p.waitForTimeout(100); eq('edit a finished workout', [await ev(() => view.name + !!view.params.edit), await p.locator('.ex.editing').count(), await p.locator('.dock').count()], ['workouttrue', 3, 0]);
  await p.screenshot({ path: '/tmp/list_edit.png' }); const o0 = await p.locator('.set .dn').count(); await p.click('.ex.editing .set .stp button >> nth=1'); await p.click('[data-act=save-edit]'); eq('edit saves', [o0, await ev(() => { const x = sessions[sessions.length - 1].exercises; return [x.length, x[0].sets[0].w > 142.5]; })], [2, [3, true]]);
  await b.close(); const f = out.filter(x => !x).length; console.log(f ? f + ' FAILED' : 'OK: all ' + out.length + ' workout list checks'); process.exit(f ? 1 : 0);
})();
