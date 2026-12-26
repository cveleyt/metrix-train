// The shake (Stack): scoops, totals, the usual mix, what a taken shake writes and takes back, labels read both ways round, new tubs.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/shake-test.js
const fs = require('fs'), { chromium } = require('playwright');
const VV = fs.readFileSync(__dirname + '/../js-core.js', 'utf8').match(/VERSION = '([^']+)'/)[1];
const seed = eval('(' + fs.readFileSync(__dirname + '/smoke.js', 'utf8').match(/function seed[\s\S]*?\n}\n/)[0] + ')');
const out = [], eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); out.push(ok); console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : `got ${JSON.stringify(a)} want ${JSON.stringify(b)}`); };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 360, height: 640 }, serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(4000); let reply = '';
  p.on('pageerror', e => eq('page error', e.message, '')); await p.route(/supabase|googleapis|openfood/, r => /generateContent/.test(r.request().url()) && reply ? r.fulfill({ json: { candidates: [{ content: { parts: [{ text: reply }] } }] } }) : r.abort());
  await p.addInitScript(`if (!localStorage.getItem('mx.settings')) { ${seed('dark')}; const s = JSON.parse(localStorage.getItem('mx.settings')); s.look = 'stack'; s.supps = [{ id: 'pw', name: 'Test booster', dose: '80% of a scoop', when: 'Before workout', auto: 'train', facts: ['2400 mg L-Citrulline', '1600 mg Beta-Alanine', '240 mg Caffeine', '80 mcg Vitamin B12'], src: 'Based on: label serving size 9.5g. Estimate, compare with your tub.' }, { id: 'd3', name: 'Vitamin D3', dose: '1 pill', when: 'Morning', facts: ['Vitamin D3 1000 IU'] }]; localStorage.setItem('mx.settings', JSON.stringify(s)); for (const k of ['sessions', 'daily', 'food']) localStorage.setItem('mx.' + k, k === 'sessions' ? '[]' : '{}'); localStorage.setItem('mx.seenVer', '${VV}'); }`);
  await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(1200);
  const ev = (f, a) => p.evaluate(f, a), T = n => p.waitForTimeout(n), txt = s => ev(s => { const e = SX.$(s); return e && e.innerText.replace(/\s+/g, ' ').trim(); }, s), day = () => ev(() => daily[todayKey()] || {}), box = s => p.locator(s).boundingBox(), shot = n => p.screenshot({ path: `/tmp/shake_${n}.png` });
  const drag = async (x, y, l) => { await p.mouse.move(x, y); await p.mouse.down(); for (const [a, b] of l) await p.mouse.move(a, b, { steps: 5 }); await p.mouse.up(); };

  /* caffeine, whichever way round the label was written */
  eq('caffeine from "240 mg Caffeine"', await ev(() => { const f = suppList()[0].facts; ensureDay(todayKey()).supp = { pw: 1 }; const a = caffToday(); f[2] = 'Caffeine 240 mg'; const b = caffToday(); f[2] = '240 mg Caffeine'; daily = {}; return [a, b, caffToday()]; }), [240, 240, 0]);
  await ev(() => SX.go('shake')); await T(700);
  eq('opens on Before gym, vitamins stay out', await ev(() => [SX.$('.ktb [aria-pressed=true]').textContent, SX.$$('.ksh button').map(e => e.querySelector('span').innerText), SX.$('.kgo').textContent]), ['Before gym', ['Test booster', 'New tub'], 'Pour my usual']); await shot('0');
  await p.click('.kgo'); await T(1500); eq('the usual is 0.8 of a scoop', [await txt('.klb'), await txt('.kln')], ['Test booster 0.8 scoop', '7.6 g of powder']); eq('nothing saved before the shake', await day(), {});
  eq('an AI label says so', /AI GUESS/.test(await txt('.kst')), true);
  await p.click('.ksh [data-do=shnew]'); await T(400); await shot('new'); await p.click('[data-do="shplain:2"]'); await T(500); await p.click('.ksh button:nth-child(2)'); await T(1300);
  eq('two tubs, one total', await txt('[data-k=Citrulline]'), '5.4 g citrulline'); await p.click('[data-k=Citrulline]'); eq('and where it comes from', await txt('.kst'), 'Citrulline: 2.4 g from Test booster, 3 g from Citrulline'); await shot('1');
  let q = await box('.klb [data-l=pw]'); await drag(q.x + 60, q.y + 25, [[q.x + 62, q.y - 11]]); await T(500); eq('slide a layer up: more', [await txt('.klb [data-l=pw] small'), await txt('[data-k=Caffeine]')], ['1.2 scoops', '360 mg caffeine']);
  await p.click('.kst [data-n="1"]'); await p.click('.kst [data-n="1"]'); eq('over the day limit says so', await txt('[data-k=Caffeine]'), '420 mg caffeine OVER 400 TODAY'); for (let i = 0; i < 6; i++) await p.click('.kst [data-n="-1"]'); eq('and back with minus', await txt('[data-k=Caffeine]'), '240 mg caffeine');
  q = await box('.ksh [data-t=pw]'); await drag(q.x + 40, q.y + 40, [[q.x + 50, q.y - 40], [330, q.y - 10]]); await T(600); eq('a scoop let go beside the shaker goes back', await txt('.klb [data-l=pw] small'), '0.8 scoop');
  await drag(q.x + 40, q.y + 40, [[q.x + 50, q.y - 40], [110, 220]]); await T(1200); eq('a scoop carried over goes in', await txt('.klb [data-l=pw] small'), '1.6 scoops'); for (let i = 0; i < 8; i++) await p.click('.kst [data-n="-1"]');
  await p.click('.kgo'); await T(2700); await shot('2'); const D = await day(); eq('taken: both ticked, scoops kept, no food', [Object.values(D.supp), D.shk.pre.m.map(m => m[1]), !!D.shk.pre.f, await ev(() => caffToday()), (await txt('.kln')).slice(0, 8)], [[1, 1], [.8, 1], false, 240, 'Taken at']);
  await T(1200); eq('still while nothing moves', await ev(() => SX.shakeT.busy), false); eq('the new tub is usual by its timing', await ev(() => !!SX.$('.kst [data-keep]')), false);
  await p.click('.kgo'); await T(400); eq('undo leaves the day as it was', await day(), {}); await p.click('.kem'); await T(300); await p.click('#toast button'); await T(500); eq('emptied and back', await ev(() => SX.$$('.klb button').length), 2);

  /* after the gym: whey goes into Food */
  await p.click('.ktb [data-sh=post]'); await T(300); eq('no usual yet: asks for a tub', await txt('.kgo'), 'Add a tub'); await p.click('.kgo'); await T(400); await p.click('[data-do="shplain:0"]'); await T(400); await p.click('.kgo'); await T(1500);
  q = await box('.klb button'); await drag(q.x + 50, q.y + 20, [[q.x + 110, q.y + 20], [q.x + 10, q.y + 20], [q.x + 110, q.y + 20], [q.x + 10, q.y + 20], [q.x + 110, q.y + 20]]);
  await T(2800); eq('rocking it by hand takes it, protein is in Food', await ev(() => dayFood(todayKey()).map(e => [e.name, e.p, e.kcal])), [['Whey shake', 24, 118]]); eq('and it says so', /24 g protein is in Food/.test(await txt('.kln')), true); await shot('3');
  await p.reload(); await T(1300); await ev(() => SX.go('shake')); await T(600); await p.click('.ktb [data-sh=post]'); await T(200); eq('still taken after a reload', await txt('.kgo'), 'Undo'); await p.click('.kgo'); await T(400); eq('undo takes the food back', await ev(() => [dayFood(todayKey()).length, !!daily[todayKey()]]), [0, false]);

  /* the usual, and the label */
  await p.click('.ktb [data-sh=pre]'); await T(300); await p.click('.ksh [data-t=pw]'); await T(1200); await p.click('.kgo'); await T(2700); await p.click('.kst [data-keep]'); await T(200); eq('a different mix can become the usual', await ev(() => settings.shake), { pre: [['pw', .8]] }); await p.click('.kgo'); await T(300);
  await p.click('.kst [data-do^=shlab]'); await T(400); await shot('label'); eq('the label is for one full scoop', await ev(() => SX.$$('#sheet input').map(i => i.value)), ['9.5', '3000', '2000', '300', '100']); await p.fill('#sheet [data-fi="2"]', '200'); await p.click('[data-do="shok:1"]'); await T(400);
  eq('fixed and checked', await ev(() => [suppList()[0].ok, suppList()[0].facts, SX.$('[data-k=Caffeine]').innerText.split('\n')[0]]), [1, ['Citrulline 2400 mg', 'Beta-alanine 1600 mg', 'Caffeine 160 mg', 'Vitamin B12 80 mcg'], '160 mg']);
  eq('editing the dose by hand wins', await ev(() => { const o = suppList()[0], x = suppFix(o, { dose: '2 scoops', facts: o.facts }); return [!!x.sc, tubOf(x).n]; }), [false, 2]);
  await ev(() => { settings.ai.key = 'x'; settings.aiOk = true; }); reply = 'Sodium 500 mg\nPotassium 200 mg\nSCOOP: 7 g\nSOURCE: label.'; await p.click('.ksh [data-do=shnew]'); await T(300); await p.fill('#shn', '<b>Salts</b>'); await p.click('[data-do=shlook]'); await T(700); eq('a new tub from its label', await ev(() => SX.$$('#sheet input').map(i => i.value)), ['7', '500', '200']); await p.click('[data-do="shok:0"]'); await T(400);
  eq('on the shelf as a guess, text stays text', await ev(() => { const s = suppList().slice(-1)[0]; return [s.name, !!s.ok, SX.$$('.ksh b').length]; }), ['<b>Salts</b>', false, 0]);
  await ev(() => SX.back()); await T(900); eq('closed: nothing runs', await ev(() => SX.shakeT.busy), false);
  await b.close(); const f = out.filter(x => !x).length; console.log(f ? f + ' FAILED' : 'OK: all ' + out.length + ' shake checks', '| version', VV); process.exit(f ? 1 : 0);
})();
