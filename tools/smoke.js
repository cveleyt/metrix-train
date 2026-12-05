// Smoke test: every main view, dark and light, phone size, seeded data.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/smoke.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const VV = fs.readFileSync(path.join(root, 'js-core.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
const VIEWS = ['home', 'train', 'fuel', 'trends', 'me', 'goals', 'datasync'];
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

async function check(p, label) {
  const r = await p.evaluate(() => {
    const small = [];
    document.querySelectorAll('body *').forEach(e => {
      if (!e.offsetParent || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
      const fs = parseFloat(getComputedStyle(e).fontSize);
      if (fs < 11.9) small.push(e.textContent.trim().slice(0, 20) + ' ' + fs + 'px');
    });
    return { small: small.slice(0, 5), over: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  if (r.small.length) { problems++; console.log(label, 'TEXT UNDER 12px:', r.small.join(' | ')); }
  if (r.over) { problems++; console.log(label, 'HORIZONTAL OVERFLOW'); }
}

(async () => {
  const b = await chromium.launch();
  for (const theme of ['dark', 'light']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await p.route(/fonts|supabase|googleapis/, r => r.abort());
    await p.clock.install({ time: new Date(2026, 10, 26, 13, 30) });
    await p.addInitScript(seed(theme));
    p.on('pageerror', e => { problems++; console.log(theme, 'PAGE ERROR', e.message); });
    await p.goto('http://localhost:8123/index.html');
    await p.waitForTimeout(900);
    for (const v of VIEWS) {
      await p.evaluate(v => go(v), v); await p.waitForTimeout(250);
      await check(p, theme + ' ' + v);
      await p.screenshot({ path: `/tmp/smoke_${theme}_${v}.png`, fullPage: true });
    }
    // Start a workout and log one set
    await p.evaluate(() => go('home')); await p.waitForTimeout(200);
    const start = await p.$('[data-act=start]');
    if (start) {
      await start.click(); await p.waitForTimeout(300);
      const w = await p.$('input[data-act=w-in]'); if (w) await w.fill('100');
      const go1 = await p.$('.dock .r1go'); if (go1) await go1.click();
      await p.waitForTimeout(400); await check(p, theme + ' workout');
      await p.screenshot({ path: `/tmp/smoke_${theme}_workout.png` });
    } else { problems++; console.log(theme, 'no Start button on Today'); }
    await ctx.close();
  }
  await b.close();
  console.log(problems ? problems + ' problem(s)' : 'OK: no errors, no tiny text, no overflow', '| version', VV);
  process.exit(problems ? 1 : 0);
})();
