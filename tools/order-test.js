// Workouts can be done in any order. Needs: python3 -m http.server 8123 in repo root.
// Run: NODE_PATH=$(npm root -g) node tools/order-test.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const VV = fs.readFileSync(path.join(__dirname, '..', 'js-core.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.route(/fonts|supabase/, r => r.abort());
  await p.addInitScript(`localStorage.setItem('mx.seenVer','${VV}');localStorage.setItem('mx.cloud','{"access":"x","exp":9e15,"uid":"u"}');localStorage.setItem('mx.user','elie');localStorage.setItem('mx.auth','cloud');localStorage.setItem('mx.pfx','mx.')`);
  await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(500);
  const next = done => p.evaluate(done => { settings.override = null; sessions = done.map(([week, dayKey], i) => ({ id: 's' + i, week, dayKey, name: dayKey, startedAt: i * 1e7 + 1, finishedAt: i * 1e7 + 36e5, exercises: [] })); const n = nextWorkout(); return n.week + ' ' + n.dayKey; }, done);
  const W = (w, l) => l.map(k => [w, k]), all = ['lowerA', 'upper', 'lowerB', 'push', 'pull'], out = [];
  const eq = (n, got, want) => out.push([n, got === want, got, want]);
  eq('no workouts', await next([]), '1 lowerA');
  eq('in order', await next(W(5, ['lowerA', 'upper', 'lowerB'])), '5 push');
  eq('missed one comes back', await next(W(5, ['lowerA', 'push'])), '5 upper');
  eq('last one done early', await next(W(5, ['pull'])), '5 lowerA');
  eq('shuffled full week', await next(W(5, ['pull', 'upper', 'lowerA', 'push', 'lowerB'])), '6 lowerA');
  eq('jumped to a new week', await next([...W(5, ['lowerA', 'upper']), ...W(6, ['lowerA'])]), '6 upper');
  eq('full week in order', await next(W(5, all)), '6 lowerA');
  await next(W(5, ['lowerA', 'upper']));
  await p.evaluate(() => { active = null; go('train'); }); await p.click('[data-act=train-pick][data-k=pull]'); await p.waitForTimeout(150);
  await p.screenshot({ path: '/tmp/order_pick.png' });
  await p.click('.hero2 [data-act=start]'); await p.waitForTimeout(200);
  eq('Start on a picked day starts that day', await p.evaluate(() => active.week + ' ' + active.dayKey), '5 pull');
  await p.evaluate(() => { active = null; LSset('mx.active', null); go('home'); act('start', { dataset: {} }); });
  eq('Start with nothing picked', await p.evaluate(() => active.week + ' ' + active.dayKey), '5 lowerB');
  await b.close();
  const bad = out.filter(o => !o[1]); bad.forEach(o => console.log('FAIL', o[0], 'got', o[2], 'want', o[3])); errs.forEach(e => console.log('PAGE ERROR', e));
  console.log(bad.length || errs.length ? 'FAILED' : 'OK: all ' + out.length + ' order cases'); process.exit(bad.length || errs.length ? 1 : 0);
})();
