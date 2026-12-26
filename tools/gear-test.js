// Stack: the bodyweight page (tank) and the button that changes the equipment for this workout.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/gear-test.js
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
  const ev = (f, a) => p.evaluate(f, a), T = n => p.waitForTimeout(n), log = () => ev(() => SX.$('#log span').textContent), X = () => ev(() => active.exercises.slice(0, 2).map(x => [x.name, x.sets.map(t => t.w + 'x' + t.r + (t.done ? '!' : '')).join(' ')]));
  const type = async t => { await p.click('#gear'); await T(300); await p.click(`#sheet [data-k=${t}]`); await T(700); }, go = async d => { await ev(d => { startPicked(d, 'drop'); SX.ex = 0; SX.show('train'); }, d); await T(1000); };
  await go('pull'); eq('starts at last time', await log(), 'Log +7.5 × 8'); eq('no belt, no tally, reps on the ruler', await ev(() => [SX.$$('#belt,#tally').length, SX.$('#reps').offsetHeight > 0]), [0, true]);
  const r = await ev(() => { const r = SX.$('#tank').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y, h: r.height }; }), drag = async (a, z) => { await p.mouse.move(r.x, r.y + r.h * a); await p.mouse.down(); for (let i = 1; i < 6; i++) await p.mouse.move(r.x, r.y + r.h * (a + (z - a) * i / 5)); await p.mouse.up(); await T(600); };
  await drag(.5, 1.6); eq('slide down: body only', [await log(), await ev(() => SX.$('#kg b').textContent)], ['Log 8 reps', 'Body']); await drag(.8, .3); eq('slide up adds weight', await log(), 'Log +12.5 × 8');
  await p.mouse.click(r.x, r.y + 20); await T(500); eq('tap above: one step more', await log(), 'Log +15 × 8'); await p.mouse.click(r.x, r.y + r.h - 10); await T(500); eq('tap below: one step less', await log(), 'Log +12.5 × 8');
  await p.click('#log'); await T(2800); eq('logged in one tap', (await X())[0], ['Weighted Pull-Up', '12.5x8! 12.5x8 12.5x7']);
  await type('machine'); eq('logged set stays, the rest changes', await X(), [['Weighted Pull-Up', '12.5x8!'], ['Machine Pull-Up', '20x6 20x6']]); eq('the page follows', await ev(() => [SX.$('#stage').className, SX.$('#gear').getAttribute('aria-label').split('. ')[0], SX.L().rest]), ['k-stack', 'Done with: Machine', await ev(() => active.exercises[0].slotId && exOf(active.exercises[0]).rest[0])]);
  await p.click('#toast button'); await T(500); eq('undo', (await X())[0], ['Weighted Pull-Up', '12.5x8! 12.5x8 12.5x7']);
  await type('dumbbell'); await type('body'); eq('going back joins the first ones', [(await X())[0], await ev(() => active.exercises.length)], [['Weighted Pull-Up', '12.5x8! 12.5x8 12.5x8'], 8]);
  await type('dumbbell'); await p.click('#log'); await T(1200); await ev(() => finishWorkout(true)); eq('saved apart', await ev(() => sessions[sessions.length - 1].exercises.map(x => [x.name, !!x.slotId, x.sets.length])), [['Weighted Pull-Up', true, 1], ['Dumbbell Pull-Up', false, 1]]); await T(1200);
  eq('the program is untouched', await ev(() => newSession({ week: 5, dayKey: 'pull' }).exercises[0].name), 'Weighted Pull-Up');
  await ev(() => SX.allOff()); await go('push'); await type('smith'); eq('Smith finds its own history', [(await X())[0], await ev(() => SX.$('#stage').className)], [['Incline Smith Machine Press', '20x10 20x10 20x10'], 'k-bar smith']);
  for (const [t, n, k] of [['barbell', 'Incline Barbell Press', 'k-bar'], ['cable', 'Incline Cable Press', 'k-stack'], ['body', 'Incline Bodyweight Press', 'k-body'], ['dumbbell', 'Incline Dumbbell Press', 'k-bell']]) { await type(t); eq(t, await ev(() => [active.exercises[0].name, SX.$('#stage').className]), [n, k]); }
  eq('back on the program', await ev(() => active.exercises[0].orig || null), null);
  /* the gym's dumbbell step */
  await ev(() => { sessions.push({ id: 'b', week: 4, dayKey: 'push', name: 'Push', startedAt: Date.now() - 4e6, finishedAt: Date.now() - 3e6, exercises: [{ name: 'Incline Dumbbell Press', ps: true, sets: [{ w: 42.5, r: 9, done: true }, { w: 42.5, r: 8, done: true }] }] }); settings.inc = { 'Incline Dumbbell Press': 2.5, 'Lateral Raise Dumbbell': 1 }; });
  await go('push'); await type('barbell'); await p.click('#gear'); await T(300); eq('no step choice for a barbell', await ev(() => SX.$$('.bst').length), 0); await ev(() => SX.$('#sheet [data-k=dumbbell]').click()); await T(700);
  const W = () => ev(() => { const x = active.exercises.find(q => q.name === 'Incline Dumbbell Press'); return [x.sets.map(t => t.w + (t.done ? '!' : '')).join(' '), SX.L().st]; });
  eq('steps of 2.5 at first', await W(), ['42.5 42.5 42.5', 2.5]); await p.click('#log'); await T(1000); await p.click('#gear'); await T(300); await p.click('.bst [data-k="2"]'); await T(400);
  eq('steps of 2: the rack changes, the logged set does not', await W(), ['42.5! 42 42', 2]); eq('marked in the list', await ev(() => SX.$('.bst [aria-pressed=true]').textContent), '2 kg'); await p.screenshot({ path: '/tmp/ss_bell.png' });
  eq('for every dumbbell, except one with its own step', await ev(() => [getInc({ name: 'Dumbbell Curl' }), getInc({ name: 'Lateral Raise Dumbbell' }), getInc({ name: 'Leg Press' })]), [2, 1, 2.5]);
  eq('next weight is one the gym has', await ev(() => suggest({ name: 'Incline Dumbbell Press', sets: 1, hi: 8 }, { same: true, sets: [{ w: 42.5, r: 8 }] }).apply), 44);
  await b.close(); const f = out.filter(x => !x).length; console.log(f ? f + ' FAILED' : 'OK: all ' + out.length + ' gear checks', '| version', VV); process.exit(f ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
