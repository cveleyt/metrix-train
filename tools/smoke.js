// Smoke test: the app opens, whatever look a phone had before, the main places open, one tap logs a set and it is there after a reload. Seeded data; seed() is used by the other tests.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/smoke.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const VV = fs.readFileSync(path.join(root, 'js-core.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
let problems = 0;

function seed(theme) {
  return `(() => {
    const D = Date, L = localStorage;
    L.setItem('mx.seenVer', '${VV}');
    L.setItem('mx.cloud', '{"access_token":"x","user":{"id":"u"}}');
    L.setItem('mx.user', 'elie'); L.setItem('mx.auth', 'cloud'); L.setItem('mx.pfx', 'mx.');
    L.setItem('mx.settings', JSON.stringify({ theme: '${theme}', goals: { calories: 2400, protein: 140, steps: 10000, sleep: 8, weight: 76 },
      supps: [{ id: 'c', name: 'Creatine', auto: 'daily' }, { id: 'w', name: 'Whey' }] }));
    const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const dl = {}, f = {}, ss = [];
    for (let i = 0; i < 28; i++) {
      const d = new D(D.now() - i * 864e5);
      dl[key(d)] = { steps: i ? 9800 : 5240, sleep: 7.25, weight: 78.3 + i * 0.045 };
      f[key(d)] = [{ id: 'x' + i, t: +d, m: 'b', name: 'Oats', kcal: i ? 2150 : 1170, p: i ? 160 : 94 }];
      if (i > 0 && i % 2 === 0 && i < 20) ss.push({ id: 's' + i, week: 4, dayKey: ['lowerA', 'upper', 'lowerB', 'push', 'pull'][i % 5],
        name: ['Lower A', 'Upper', 'Lower B', 'Push', 'Pull'][i % 5], startedAt: +d - 3e6, finishedAt: +d,
        exercises: [{ name: 'Leg Press', sets: [{ w: 200 - i, r: 8, done: true }] }] });
    }
    L.setItem('mx.daily', JSON.stringify(dl)); L.setItem('mx.food', JSON.stringify(f)); L.setItem('mx.sessions', JSON.stringify(ss));
  })()`;
}

(async () => {
  const b = await chromium.launch();
  /* what a phone may still have saved from an older version: any look, the light theme, an old widget board. All of it opens in Stack and stays saved */
  await Promise.all([['light', null], ['dark', 'classic'], ['light', 'carbon'], ['dark', 'dusk'], ['dark', 'horizon'], ['dark', 'stack']].map(async ([theme, look], n) => {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage(), at = theme + ' ' + look, no = (t, x) => { problems++; console.log(at, t, x === undefined ? '' : JSON.stringify(x)); }, ev = f => p.evaluate(f);
    p.on('pageerror', e => no('PAGE ERROR', e.message)); await p.route(/fonts|supabase|googleapis/, r => r.abort()); await p.clock.install({ time: new Date(2026, 10, 26, 13, 30) });
    await p.addInitScript(`if (!localStorage.getItem('mx.settings')) { ${seed(theme)}; const s = JSON.parse(localStorage.getItem('mx.settings')); ${look ? `s.look = '${look}';` : ''} s.home = { gym: [{ w: 'coach', z: 'wide', c: 'violet', d: 'solid' }], rest: [] }; localStorage.setItem('mx.settings', JSON.stringify(s)); }`);
    await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(1300);
    const r = await ev(() => [SX.ready, SX.host.hidden, document.documentElement.dataset.theme, SX.$$('#w .wd').length, sessions.length, Object.keys(daily).length, Object.keys(food).length, settings.home.gym[0].w, document.documentElement.scrollWidth <= innerWidth]);
    if (JSON.stringify(r) !== JSON.stringify([true, false, 'dark', 4, 9, 28, 28, 'coach', true])) no('NOT AS EXPECTED', r); await p.screenshot({ path: `/tmp/smoke_${n}_home.png` });
    for (const [v, id] of [['train', 'train'], ['fuel', 'open food'], ['me', 'you'], ['goals', ''], ['trends', '']]) {
      await p.evaluate(v => { SX.allOff(); go(v); }, v); await p.waitForTimeout(800);
      const got = await ev(() => SX.top ? SX.top.id : SX.$('#phone.cn') ? 'console' : SX.open ? 'open ' + SX.open : 'home'); if (id && got !== id || !id && got === 'home') no('go ' + v, got); if (!n) await p.screenshot({ path: `/tmp/smoke_${v}.png` });
      if (got === 'console') { await ev(() => SX.con.shut(true)); await p.waitForTimeout(400); }
    }
    await ev(() => { SX.allOff(); SX.DO.start('lowerA'); }); await p.waitForTimeout(900); await p.click('#log'); await p.waitForTimeout(500); if (!n) await p.screenshot({ path: '/tmp/smoke_log.png' }); if (await ev(() => active ? doneCount(active) : 0) !== 1) no('one tap does not log a set', await ev(() => [SX.open, SX.top && SX.top.id, SX.$('#log').textContent, !!active]));
    await p.reload(); await p.waitForTimeout(1200); if (await ev(() => [active && doneCount(active), SX.open].join()) !== '1,train') no('the workout is not back after a reload');
  }));
  await b.close();
  console.log(problems ? problems + ' problem(s)' : 'OK: every older look opens in Stack with its data', '| version', VV);
  process.exit(problems ? 1 : 0);
})();
