// The Android app side (js-native.js) with a fake native half: steps and sleep, rest alarm, scanner, share, permissions.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/native-test.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const VV = fs.readFileSync(path.join(__dirname, '..', 'js-core.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
let bad = 0;
const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
const seed = v => {
  const L = localStorage; if (L.getItem('mx.user')) return;
  L.setItem('mx.seenVer', v); L.setItem('mx.cloud', '{"access_token":"x","user":{"id":"u"}}'); L.setItem('mx.user', 'elie'); L.setItem('mx.auth', 'cloud'); L.setItem('mx.pfx', 'mx.');
  L.setItem('mx.daily', JSON.stringify({ '2026-11-25': { steps: 7000 }, '2026-11-24': { steps: 100, as: 100 } }));
};
const fake = () => {
  window.calls = []; window.grant = window.grant || { steps: false, sleep: false, alarm: false };
  window.hc = { steps: { '2026-11-26': 5240, '2026-11-25': 9999, '2026-11-24': 8000 }, sleep: { '2026-11-26': 435 } };
  const st = () => Object.assign({ version: '1.0.0', health: true }, window.grant);
  window.Capacitor = { isNativePlatform: () => true, nativePromise: async (p, m, o) => {
    window.calls.push([m, o]);
    if (m === 'status') return st();
    if (m === 'askHealth') { window.grant.steps = window.grant.sleep = true; return st(); }
    if (m === 'askAlarm') { window.grant.alarm = true; return st(); }
    if (m === 'health') { if (window.refuse) { window.refuse = false; throw new Error('must be in foreground'); } return window.hc; }
    if (m === 'scan') return { code: '' };
    return {};
  } };
};
(async () => {
  const b = await chromium.launch();
  const open = async nat => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' }), p = await ctx.newPage();
    await p.route(/fonts\.g|supabase|googleapis/, r => r.abort());
    await p.clock.install({ time: new Date(2026, 10, 26, 13, 30) });
    if (nat) await p.addInitScript(fake);
    await p.addInitScript(seed, VV);
    p.on('pageerror', e => { bad++; console.log('PAGE ERROR', e.message); });
    await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(500);
    return p;
  };
  const w = await open(false);
  ok('browser: nothing native shows', await w.evaluate(() => { go('me'); return !NX.on && !/PHONE APP/.test(document.body.textContent); }));
  const p = await open(true), last = m => p.evaluate(m => (calls.filter(c => c[0] === m).pop() || [])[1], m);
  const day = k => p.evaluate(k => daily[k], k);
  ok('first open asks once', await p.isVisible('[data-act=nx-setup]'));
  ok('nothing read before he allows it', !(await last('health')));
  await p.screenshot({ path: '/tmp/native_setup.png' });
  await p.click('[data-act=nx-setup]'); await p.waitForTimeout(400);
  let d = await day('2026-11-26');
  ok('steps and sleep fill in', d && d.steps === 5240 && d.sleep === 7.25, d);
  d = await day('2026-11-25'); ok('typed number wins', d.steps === 7000 && d.as == null, d);
  d = await day('2026-11-24'); ok('earlier automatic number is updated', d.steps === 8000, d);
  await p.screenshot({ path: '/tmp/native_home.png' });
  await p.evaluate(() => { hc.steps['2026-11-26'] = 6100; return NX.pull(); }); d = await day('2026-11-26'); ok('later steps replace earlier ones', d.steps === 6100, d);
  await p.evaluate(async () => { hc.steps['2026-11-26'] = 6200; refuse = true; NX.pull(); }); await p.clock.runFor(3000); await p.waitForTimeout(100); d = await day('2026-11-26'); ok('asks again when Health Connect refuses once', d.steps === 6200, d);
  await p.evaluate(() => { daily['2026-11-26'].steps = 9000; saveDaily(); return NX.pull(); }); d = await day('2026-11-26'); ok('a number typed over it stays', d.steps === 9000, d);
  await p.evaluate(() => { delete daily['2026-11-26'].steps; saveDaily(); return NX.pull(); }); d = await day('2026-11-26'); ok('clearing it goes back to automatic', d.steps === 6200, d);
  await p.evaluate(() => { daily['2026-11-26'].steps = 7000; daily['2026-11-26'].sleep = 5; saveDaily(); go('me'); });
  ok('Me says what was found', /Found steps on 3 and sleep on 1 of 7 days/.test(await p.textContent('[data-act=nx-health]')));
  await p.click('[data-act=nx-health]'); await p.waitForTimeout(150); await p.screenshot({ path: '/tmp/native_sheet.png' });
  await p.click('[data-act=nx-use]'); await p.waitForTimeout(150); d = await day('2026-11-26'); const e5 = await day('2026-11-25');
  ok('typed numbers can be replaced', d.steps === 6200 && d.sleep === 7.25 && e5.steps === 9999, [d, e5]);
  await p.evaluate(() => { startTimer(120, 180, 'Leg Press', null, true); });
  let r = await last('rest'); const t0 = await p.evaluate(() => Date.now());
  ok('rest alarm is set for min and max', Math.abs(r.minAt - t0 - 120e3) < 50 && r.maxAt - r.minAt === 60e3 && r.next === 'Leg Press', r);
  const n0 = await p.evaluate(() => { const n = () => calls.filter(c => c[0] === 'rest').length, a = n(); saveTimer(); saveTimer(); return n() - a; });
  ok('saving the same timer sends nothing', n0 === 0, n0);
  await p.evaluate(() => { timer.acc = tel(timer); timer.state = 'pause'; timer.start = null; saveTimer(); }); r = await last('rest'); ok('pause cancels it', r.minAt === 0, r);
  await p.clock.runFor(30000);
  await p.evaluate(() => { timer.state = 'run'; timer.start = Date.now(); saveTimer(); }); r = await last('rest'); const t1 = await p.evaluate(() => Date.now());
  ok('resume sets the time that is left', Math.abs(r.minAt - t1 - 120e3) < 3000 && r.minAt > t1, [r, t1]);
  await p.evaluate(() => stopTimer(false)); r = await last('rest'); ok('stop cancels it', r.minAt === 0, r);
  const rang = await p.evaluate(() => { startTimer(10, 20, '', null, true); timer.start = Date.now() - 11000; const a = NX.rang(1); timer.start = Date.now() - 60000; const z = NX.rang(1); stopTimer(false); return [a, z]; });
  ok('no second beep when the phone already rang', !rang[0] && rang[1], rang);
  await p.evaluate(() => { go('fuel'); openScan(); }); await p.waitForTimeout(100); ok('scanner opens, number can be typed', await last('scan') && await p.isVisible('#sc-num'));
  await p.evaluate(() => { closeModal(); return exportData(); }); r = await last('share'); ok('backup goes to the share sheet', r && /\.json$/.test(r.name) && JSON.parse(Buffer.from(r.data, 'base64')).app === 'metrix-train');
  await p.evaluate(() => { go('me'); }); await p.waitForTimeout(150);
  ok('Me shows both as ON', await p.evaluate(() => [...document.querySelectorAll('[data-act^=nx-] .otg')].map(e => e.textContent).join() === 'ON,ON'));
  await (await p.$('[data-act=nx-health]')).scrollIntoViewIfNeeded(); await p.screenshot({ path: '/tmp/native_me.png' });
  await p.reload(); await p.waitForTimeout(500); ok('does not ask again', !(await p.isVisible('[data-act=nx-setup]')));
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 40, bottom: 24 } });
  for (const v of ['home', 'workout']) { await p.evaluate(v => v === 'home' ? go('home') : startPicked(DAYS[0].key), v); await p.waitForTimeout(400); await p.screenshot({ path: `/tmp/native_inset_${v}.png` }); }
  ok('nothing under the status bar', await p.evaluate(() => { scrollTo(0, 0); return Math.min(...[...document.querySelectorAll('button,h1,h2,b')].filter(e => e.offsetParent && e.getBoundingClientRect().height).map(e => e.getBoundingClientRect().top)); }) >= 40);
  await b.close(); console.log(bad ? bad + ' problem(s)' : 'OK', '| version', VV);
  process.exitCode = bad ? 1 : 0;
})();
