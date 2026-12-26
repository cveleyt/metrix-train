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
  const st = () => Object.assign({ version: localStorage.getItem('t.ver') || '9.0.0', health: true }, window.grant);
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
  d = await day('2026-11-25'); ok('Health Connect replaces a number typed before', d.steps === 9999, d);
  d = await day('2026-11-24'); ok('earlier automatic number is updated', d.steps === 8000, d);
  await p.screenshot({ path: '/tmp/native_home.png' });
  await p.evaluate(() => { hc.steps['2026-11-26'] = 6100; return NX.pull(); }); d = await day('2026-11-26'); ok('later steps replace earlier ones', d.steps === 6100, d);
  await p.evaluate(async () => { hc.steps['2026-11-26'] = 6200; refuse = true; NX.pull(); }); await p.clock.runFor(3000); await p.waitForTimeout(100); d = await day('2026-11-26'); ok('asks again when Health Connect refuses once', d.steps === 6200, d);
  await p.evaluate(() => { go('home'); SX.put(todayKey(), { steps: 4000 }, 'x'); }); d = await day('2026-11-26');
  ok('a tap cannot replace it, and says why', d.steps === 6200 && /Health Connect/.test(await p.evaluate(() => SX.$('#toast').textContent)), d);
  await p.evaluate(() => { daily['2026-11-23'] = { steps: 3000 }; saveDaily(); return NX.pull(); }); d = await day('2026-11-23'); ok('typed number stays on a day without one', d.steps === 3000, d);
  await p.evaluate(() => { hc.by = { 'com.sec.android.app.shealth': 6200, 'com.android.healthconnect.phone.jf2e': 5100 }; SX.go('data'); }); await p.waitForTimeout(700); const page = () => p.evaluate(() => SX.top.b.innerText.replace(/\s+/g, ' '));
  await p.click('[data-do=nxr]'); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/native_sheet.png' });
  ok('Settings says what was found, day by day', /Today 6,200, 7 h 15 .*9,999, no sleep .*8,000, no sleep .*3,000, no sleep/.test(await page()), await page()); ok('steps today are listed per app', /Samsung Health 6,200 this phone 5,100/i.test(await page()), await page());
  await p.evaluate(async () => { window.h0 = hc; hc = { steps: {}, sleep: {} }; }); await p.click('[data-do=nxr]'); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/native_empty.png' });
  ok('empty Health Connect says what to do', /In Samsung Health open Settings/.test(await page()) && (await day('2026-11-26')).steps === 6200); await p.evaluate(() => SX.allOff());
  await p.evaluate(() => { hc = h0; closeModal(); return NX.pull(); });
  await p.evaluate(() => { startTimer(120, 180, 'Leg Press', null, true); });
  let r = await last('rest'); const t0 = await p.evaluate(() => Date.now());
  ok('rest alarm is set for the end of the rest, once', Math.abs(r.minAt - t0 - 120e3) < 50 && r.maxAt === 0 && r.next === 'Leg Press', r);
  const n0 = await p.evaluate(() => { const n = () => calls.filter(c => c[0] === 'rest').length, a = n(); saveTimer(); saveTimer(); return n() - a; });
  ok('saving the same timer sends nothing', n0 === 0, n0);
  await p.evaluate(() => { timer.acc = tel(timer); timer.state = 'pause'; timer.start = null; saveTimer(); }); r = await last('rest'); ok('pause cancels it', r.minAt === 0, r);
  await p.clock.runFor(30000);
  await p.evaluate(() => { timer.state = 'run'; timer.start = Date.now(); saveTimer(); }); r = await last('rest'); const t1 = await p.evaluate(() => Date.now());
  ok('resume sets the time that is left', Math.abs(r.minAt - t1 - 120e3) < 3000 && r.minAt > t1, [r, t1]);
  await p.evaluate(() => stopTimer(false)); r = await last('rest'); ok('stop cancels it', r.minAt === 0, r);
  const rang = await p.evaluate(() => { startTimer(10, 20, '', null, true); timer.start = Date.now() - 11000; const a = NX.rang(0); timer.start = Date.now() - 60000; const z = NX.rang(0); stopTimer(false); return [a, z]; });
  ok('no second beep when the phone already rang', !rang[0] && rang[1], rang);
  await p.evaluate(() => { SX.go('scan'); }); await p.waitForTimeout(700); ok('scanner opens, number can be typed', await last('scan') && await p.isVisible('#scn')); await p.evaluate(() => SX.allOff());
  await p.evaluate(() => { closeModal(); return exportData(); }); r = await last('share'); ok('backup goes to the share sheet', r && /\.json$/.test(r.name) && JSON.parse(Buffer.from(r.data, 'base64')).app === 'metrix-train');
  await p.evaluate(() => { SX.go('data'); }); await p.waitForTimeout(700);
  ok('Me shows both as ON', await p.evaluate(() => [...SX.$$('[data-do=nxh] .tg,[data-do=nxa] .tg')].map(e => e.textContent).join() === 'ON,ON,ON'));
  await p.screenshot({ path: '/tmp/native_me.png' });
  await p.reload(); await p.waitForTimeout(500); ok('does not ask again', !(await p.isVisible('[data-act=nx-setup]')));
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 40, bottom: 24 } });
  for (const v of ['home', 'workout']) { await p.evaluate(v => v === 'home' ? go('home') : startPicked(DAYS[0].key), v); await p.waitForTimeout(400); await p.screenshot({ path: `/tmp/native_inset_${v}.png` }); }
  ok('nothing under the status bar', await p.evaluate(() => { scrollTo(0, 0); return Math.min(...SX.$$('#top button,#top h1,#train .bar button').filter(e => getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().height).map(e => e.getBoundingClientRect().top)); }) >= 40);
  // one rest of a real workout: what the lock screen says, the marks, and the set that starts by itself
  const W = f => p.evaluate(f), log = async () => { await p.click('#log'); await p.waitForTimeout(60); await p.clock.runFor(320); };
  await W(() => { closeModal(); settings.vibrate = true; window.buzzes = []; Object.defineProperty(navigator, 'vibrate', { configurable: true, value: x => { buzzes.push(JSON.stringify(x)); return true; } }); active.exercises.forEach(x => x.sets.forEach(t => { t.w = 40; t.r = 10; })); render(); });
  const X = await W(() => active.exercises.map(x => [x.name, x.sets.length, exOf(x).rest[0], exOpt(x.name).ps])), kg = ps => '40 kg' + (ps ? ' each side' : '') + ' \u00d7 10';
  await log(); r = await last('rest'); ok('lock screen names the next set', r.title === 'Set 2 of ' + X[0][1] && r.text === X[0][0] + ', ' + kg(X[0][3]) && r.after === '', r);
  await W(() => { buzzes.length = 0; }); await p.clock.runFor((X[0][2] - 11) * 1000); ok('quiet until 10 seconds', (await W(() => buzzes.length)) === 0);
  await p.clock.runFor(7000); ok('vibrates at 10 and at 5', (await W(() => buzzes.join())) === '400,[250,150,250]', await W(() => buzzes));
  await p.clock.runFor(16500); ok('and when the set starts', (await W(() => buzzes.length)) === 3, await W(() => buzzes));
  ok('the next set starts by itself', /^Set 2 of \d is on, 0:\d\d/.test(await p.textContent('.cap')), await p.textContent('.cap')); await p.screenshot({ path: '/tmp/native_on.png' });
  ok('the rest is written down', (await W(() => active.exercises[0].sets[0].rest)) === X[0][2]);
  await W(() => { active.exercises[0].sets[1].w = 45; persist(); }); r = await last('rest'); ok('a new weight reaches the lock screen', /45 kg/.test(r.text), r);
  for (let n = 1; n < X[0][1] - 1; n++) await log(); r = await last('rest'); ok('last set says what follows', r.after === 'Last set. Then ' + X[1][0], r);
  await log(); r = await last('rest'); ok('then the next exercise', r.title === 'Set 1 of ' + X[1][1] && r.text.startsWith(X[1][0]), r);
  await W(() => { active.exercises.forEach((x, n, a) => { if (n < a.length - 1) x.sets.forEach(t => { t.done = true; }); else x.sets.forEach((t, m) => { t.done = m < x.sets.length - 1; }); }); open = active.exercises.length - 1; persist(); render(); SX.ex = open; SX.loadSet(true); });
  r = await last('rest'); ok('last set of the workout', r.after === 'Last set of the workout', r);
  await log(); r = await last('rest'); ok('no rest after the last set', r.minAt === 0 && (await W(() => timer)) === null, r);
  // a newer Android app
  await W(() => { active = null; persist(); localStorage.setItem('t.ver', '1.0.2'); }); await p.reload(); await p.waitForTimeout(500); ok('says once that a new Android app is out', await p.isVisible('#mdl [data-act=nx-apk]')); await p.screenshot({ path: '/tmp/native_apk.png' });
  await p.reload(); await p.waitForTimeout(500); ok('not again', !(await p.isVisible('#mdl [data-act=nx-apk]'))); await W(() => SX.go('you')); await p.waitForTimeout(700); ok('Settings keeps the download', /New Android app/.test(await p.textContent('[data-do=nxapk]')));
  await p.route('https://github.com/**', q => { p.gh = q.request().url(); q.fulfill({ status: 204 }); }); await p.click('[data-do=nxapk]'); await p.waitForTimeout(200); ok('download opens on another site', /download\/MetriX\.apk$/.test(p.gh || ''), p.gh);
  await b.close(); console.log(bad ? bad + ' problem(s)' : 'OK', '| version', VV);
  process.exitCode = bad ? 1 : 0;
})();
