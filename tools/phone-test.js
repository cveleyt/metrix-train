// The phone itself (Stack): the keyboard makes the page shorter, as in the Android app, and what you type must stay in sight. A real finger must be able to scroll the widget editor.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/phone-test.js
const fs = require('fs'), { chromium } = require('playwright');
const VV = fs.readFileSync(__dirname + '/../js-core.js', 'utf8').match(/VERSION = '([^']+)'/)[1];
const seed = eval('(' + fs.readFileSync(__dirname + '/smoke.js', 'utf8').match(/function seed[\s\S]*?\n}\n/)[0] + ')');
let bad = 0; const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : `got ${JSON.stringify(a)} want ${JSON.stringify(b)}`); };
async function phone(b, W, FULL, KEYS) {
  const c = await b.newContext({ viewport: { width: W, height: FULL }, serviceWorkers: 'block', hasTouch: true, isMobile: true }), p = await c.newPage(), at = W + ' wide: ';
  p.setDefaultTimeout(5000); p.on('pageerror', e => eq(at + 'page error', e.message, '')); await p.route(/supabase|googleapis|openfood/, r => r.abort());
  await p.addInitScript(`${seed('dark')}; { const s = JSON.parse(localStorage.getItem('mx.settings')), g = [{ d: 'steps', s: 'ring', c: 2 }, { d: 'energy', s: 'ring', c: 0 }]; s.look = 'stack'; s.sxc = { all: '#8fd0ff' }; s.top = { two: 1, gym: g, rest: g }; localStorage.setItem('mx.settings', JSON.stringify(s)); localStorage.setItem('mx.seenVer', '${VV}'); }`);
  await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(1300);
  const ev = (f, a) => p.evaluate(f, a), T = n => p.waitForTimeout(n), size = h => p.setViewportSize({ width: W, height: h });
  const seen = () => ev(() => { let a = document.activeElement; while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement; const r = a.getBoundingClientRect(); return [/INPUT|TEXTAREA/.test(a.tagName), r.top >= 0 && r.bottom <= innerHeight]; });
  const keys = async (n, shot) => { await T(150); await size(KEYS); await T(700); await p.keyboard.type('12'); await T(150); eq(at + n, await seen(), [true, true]); if (shot) await p.screenshot({ path: `/tmp/phone_${shot}_${W}.png` }); };
  const drop = () => ev(() => { let a = document.activeElement; while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement; a.blur(); });

  /* the text box, on home and in Food */
  await p.tap('#say'); await keys('text box on home stays in sight', 'home'); await ev(() => SX.$('#veil').click()); await size(FULL); await T(700);
  eq(at + 'and goes back down', await ev(() => Math.round(innerHeight - SX.$('#box').getBoundingClientRect().bottom)), 16);
  await ev(() => { SX.$('#say').value = ''; SX.route('fuel', {}); }); await T(900); await p.tap('#say'); await keys('text box in Food stays in sight', 'food');
  await size(FULL); await T(500); eq(at + 'keyboard closed, box still in sight', await seen(), [true, true]); await ev(() => SX.$('#veil').click()); await T(300);

  /* the line of the console, and a field on a page */
  await ev(() => { settings.conMet = 1; SX.allOff(); SX.con.open(); }); await T(1500); await p.tap('#conh #ask'); await keys('line of the console stays in sight', 'console'); await drop(); await size(FULL); await ev(() => { SX.con.shut(true); }); await T(500);
  await ev(() => { SX.go('targets'); }); await T(700); const f = p.locator('.pg input:visible').first();
  if (await f.count()) { await f.scrollIntoViewIfNeeded(); await f.tap(); await keys('a field on a page stays in sight', 'page'); await drop(); await size(FULL); await T(300); }
  await ev(() => SX.allOff()); await T(500); await p.keyboard.press('Escape'); await T(700);

  /* the editor: a finger that starts on a row of choices still scrolls the panel, and every widget can have its own color */
  await p.tap('#ed'); await T(800); eq(at + 'colors are in sight without scrolling', await ev(() => SX.$('#edit [data-a=w-c]').getBoundingClientRect().top < innerHeight - 10), true);
  await p.screenshot({ path: `/tmp/phone_edit_${W}.png` });
  const cd = await c.newCDPSession(p), r = await ev(() => { const q = SX.$('#edit [data-a=w-c]').parentNode.getBoundingClientRect(); return [q.left + 60, q.top + 20]; }), touch = (type, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: r[0], y }] });
  await touch('touchStart', r[1]); for (let i = 1; i < 11; i++) { await touch('touchMove', r[1] - i * 14); await T(16); } await touch('touchEnd'); await T(500);
  eq(at + 'a finger on a row scrolls the editor', await ev(() => SX.$('#edit').scrollTop > 40), true);
  const mark = () => ev(() => SX.$('#edit [data-a=w-c].on').style.getPropertyValue('--c'));
  eq(at + 'orange is offered', await ev(() => { const x = [...SX.$$('#edit [data-a=w-c]')].find(q => q.style.getPropertyValue('--c') === '#ff8a4c'); if (x) x.click(); return !!x; }), true); await T(500);
  eq(at + 'with one color for the whole app, a widget still takes its own', await ev(() => SX.$('#w .wd .m').getAttribute('stroke')), '#ff8a4c'); eq(at + 'and it is marked', await mark(), '#ff8a4c');
  await ev(() => { settings.sxc = {}; SX.$('#edit [data-a=w-2][data-k=protein]').click(); }); await T(400);
  eq(at + 'a second value goes in, the color stays', [await ev(() => (settings.top.gym[0].d2 || settings.top.rest[0].d2)), await mark()], ['protein', '#ff8a4c']);
  await c.close();
}
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  await Promise.all([phone(b, 411, 850, 465), phone(b, 360, 640, 340)]);
  await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
