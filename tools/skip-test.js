// Skipping sets in Stack: Finish here, hold a set, bring it back, and what is saved.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/skip-test.js
const fs = require('fs'), { chromium } = require('playwright');
const VV = fs.readFileSync(__dirname + '/../js-core.js', 'utf8').match(/VERSION = '([^']+)'/)[1];
const seed = eval('(' + fs.readFileSync(__dirname + '/smoke.js', 'utf8').match(/function seed[\s\S]*?\n}\n/)[0] + ')');
const out = [], eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); out.push(ok); console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : `got ${JSON.stringify(a)} want ${JSON.stringify(b)}`); };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(4000);
  p.on('pageerror', e => eq('page error', e.message, '')); await p.route(/supabase|googleapis|openfood/, r => r.abort());
  await p.addInitScript(`if (!localStorage.getItem('mx.settings')) { ${seed('dark')}; const s = JSON.parse(localStorage.getItem('mx.settings')); s.look = 'stack'; localStorage.setItem('mx.settings', JSON.stringify(s));
    const l = JSON.parse(localStorage.getItem('mx.sessions')), t = Date.now() - 5e7, q = (w, r) => ({ w, r, done: true }); l.push({ id: 'z', week: 4, dayKey: 'pull', name: 'Pull', startedAt: t - 3e6, finishedAt: t, exercises: [{ name: 'Weighted Pull-Up', sets: [q(7.5, 8), q(7.5, 8), q(7.5, 7)] }, { name: 'Incline Smith Machine Press', ps: true, sets: [q(20, 10)] }] }); localStorage.setItem('mx.sessions', JSON.stringify(l)); }`);
  await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(1200);
  const ev = (f, a) => p.evaluate(f, a), T = n => p.waitForTimeout(n), log = () => ev(() => SX.$('#log span').textContent), row = () => ev(() => SX.$$('.sets > *').map(q => q.textContent).join('|')), at = () => ev(() => [SX.ex, SX.$('#endx').offsetHeight > 0]), un = () => p.click('#toast button');
  const hold = async n => { const r = await ev(n => { const r = SX.$$('.sets > *')[n].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, n); await p.mouse.move(r.x, r.y); await p.mouse.down(); await T(600); await p.mouse.up(); await T(500); };
  await ev(() => { startPicked('pull', 'drop'); SX.ex = 0; SX.show('train'); }); await T(1000);
  eq('nothing logged: no Finish here', [await row(), await at()], ['Set 1|Set 2|Set 3', [0, false]]);
  await p.click('.sets > * >> nth=2'); await T(400); eq('a tap skips nothing', await row(), 'Set 1|Set 2|Set 3');
  await hold(2); eq('hold set 3: only that one', await row(), 'Set 1|Set 2|Skipped'); await un(); await T(400); eq('undo', await row(), 'Set 1|Set 2|Set 3');
  await hold(1); eq('hold the middle one', [await row(), await ev(() => totalCount(active) - totalCount(newSession({ week: 5, dayKey: 'pull' })))], ['Set 1|Skipped|Set 3', -1]); await p.click('.sets .cut'); await T(400); eq('tap brings it back', [await row(), await ev(() => active.exercises[0].sets.map(t => t.r).join())], ['Set 1|Set 2|Set 3', '8,8,7']);
  await p.click('#log'); await T(2800); eq('one logged: Finish here shows', [await row(), await at()], ['+7.5 × 8|Set 2|Set 3', [0, true]]); await p.screenshot({ path: '/tmp/ss_skip1.png' });
  await p.click('#endx'); await T(900); eq('Finish here: on to the next exercise', [(await at())[0], await ev(() => [active.exercises[0].sets.length, active.exercises[0].cut.length, wlOp(active.exercises[0]), !!timer])], [1, [1, 2, false, true]]);
  await un(); await T(500); eq('undo goes back', [await row(), await at()], ['+7.5 × 8|Set 2|Set 3', [0, true]]); await p.click('#endx'); await T(900);
  await ev(() => { SX.ex = 0; SX.loadSet(true); }); await T(400); eq('shown as skipped, not as done', await row(), '+7.5 × 8|Skipped|Skipped'); await p.screenshot({ path: '/tmp/ss_skip2.png' }); await p.click('.sets .cut'); await T(400); eq('one back', [await row(), await at()], ['+7.5 × 8|Set 2|Skipped', [0, true]]);
  await p.click('#log'); await T(2600); eq('two of three is finished', [(await at())[0], await ev(() => [active.exercises[0].sets.length, active.exercises[0].cut.length])], [1, [2, 1]]);
  await ev(() => finishWorkout(true)); await T(500); const s = await ev(() => { const s = sessions[sessions.length - 1]; return [s.exercises[0].sets.length, s.exercises[0].cut, s.id]; }); eq('saved: two sets, one skipped', s.slice(0, 2), [2, 1]);
  await ev(id => { SX.allOff(); SX.go('ses:' + id); }, s[2]); await T(700); eq('history says so', await ev(() => /1 set skipped/.test(SX.top.b.innerText)), true);
  eq('next time it is three sets again', await ev(() => newSession({ week: 6, dayKey: 'pull' }).exercises[0].sets.length), 3);
  await b.close(); const f = out.filter(x => !x).length; console.log(f ? f + ' FAILED' : 'OK: all ' + out.length + ' skip checks', '| version', VV); process.exit(f ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
