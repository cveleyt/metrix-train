// A workout finished days late must keep the day it was trained. Needs: python3 -m http.server 8123 in repo root.
// Run: NODE_PATH=$(npm root -g) node tools/late-finish.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ serviceWorkers: 'block' })).newPage();
  await p.route(/fonts|supabase/, r => r.abort());
  await p.goto('http://localhost:8123/index.html');
  const r = await p.evaluate(() => {
    const H = 36e5, n = Date.now(), w = (start, ats) => { const x = workoutTimes({ startedAt: n - start * H, exercises: [{ sets: ats.map(a => ({ done: true, at: a == null ? undefined : n - a * H })) }] }, n); return [(n - x.start) / H, (n - x.end) / H].map(v => Math.round(v * 100) / 100).join(); };
    return { normal: [w(1, [0.9, 0.5, 0.1]), '1,0'], twoDaysLate: [w(50, [49.8, 49.4, 49]), '50,49'], lastSetLoggedLate: [w(50, [49.8, 49.4, 49, 0.1]), '50,49'], openedEarlyTrainedLater: [w(48, [1, 0.5]), '1,0'], noTimesOld: [w(48, [null]), '48,47'], noTimesToday: [w(1, [null]), '1,0'] };
  });
  await b.close();
  const bad = Object.entries(r).filter(([, v]) => v[0] !== v[1]);
  bad.forEach(([k, v]) => console.log('FAIL', k, 'got', v[0], 'want', v[1]));
  console.log(bad.length ? bad.length + ' failed' : 'OK: all ' + Object.keys(r).length + ' finish cases');
  process.exit(bad.length ? 1 : 0);
})();
