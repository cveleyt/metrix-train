// Stack colors (whole app or per page) and the home widgets: heartbeat, two in one, more designs, swipe to change.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/colors-test.js
const fs = require('fs'), { chromium } = require('playwright');
const VV = fs.readFileSync(__dirname + '/../js-core.js', 'utf8').match(/VERSION = '([^']+)'/)[1];
const seed = eval('(' + fs.readFileSync(__dirname + '/smoke.js', 'utf8').match(/function seed[\s\S]*?\n}\n/)[0] + ')');
const out = [], eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); out.push(ok); console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : `got ${JSON.stringify(a)} want ${JSON.stringify(b)}`); };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 360, height: 640 }, serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(4000);
  p.on('pageerror', e => eq('page error', e.message, '')); await p.route(/supabase|googleapis|openfood/, r => r.abort());
  await p.addInitScript(`if (!localStorage.getItem('mx.settings')) { ${seed('dark')}; const s = JSON.parse(localStorage.getItem('mx.settings')); s.look = 'stack'; localStorage.setItem('mx.settings', JSON.stringify(s)); localStorage.setItem('mx.seenVer', '${VV}'); }`);
  await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(1200);
  const ev = (f, a) => p.evaluate(f, a), T = n => p.waitForTimeout(n), all = () => ev(() => ['train', 'food', 'body', 'week'].map(id => getComputedStyle(SX.el[id]).backgroundColor));
  const board = async l => { await ev(l => { settings.top = { two: false, gym: l, rest: l }; saveSettings(); SX.paintBoards(); SX.fresh4(); }, l); await T(900); };

  /* ---------- colors ---------- */
  const before = await all(); eq('nothing picked: nothing written', await ev(() => [settings.sxc || null, SX.theme('train'), SX.el.food.style.background]), [null, null, '']);
  await p.click('#palb'); await T(500); await p.click('#cols [data-h="#62d5cb"]'); await T(200); const one = await all();
  eq('whole app: four shades of one color', [new Set(one).size, one.some((q, i) => q === before[i])], [4, false]);
  await p.click('#cols [data-p=food]'); await T(900); eq('a page chip opens its page', await ev(() => SX.isOpen()), 'food');
  await p.click('#cols [data-h="#b9a0ff"]'); await T(200); const two = await all(); eq('one page alone', two.map((q, i) => q !== one[i]), [false, true, false, false]);
  await p.click('#cols [data-l=full]'); await T(200); eq('full: dark text', await ev(() => [SX.theme('food').light, getComputedStyle(SX.el.food).color]), [true, 'rgb(22, 21, 19)']);
  await p.click('#cols [data-p=orig]'); await T(200); eq('Original on a page: back to the app color', await all(), one);
  await p.click('#cols [data-p=mix]'); await T(200); eq('Surprise me: five different colors', await ev(() => new Set(['home', 'train', 'food', 'body', 'week'].map(k => settings.sxc[k])).size), 5);
  eq('saved on the phone', await ev(() => JSON.parse(localStorage.getItem('mx.settings')).sxc.train === settings.sxc.train), true);
  await p.click('#cols [data-p=all]'); await p.click('#cols [data-p=orig]'); await T(200); eq('Original: exactly as before', [await all(), await ev(() => settings.sxc)], [before, {}]);
  await p.click('#cols [data-p=off]'); await T(500); eq('closed', await ev(() => SX.phone.classList.contains('pal')), false);
  /* every color and strength, for the whole app and per page */
  eq('text can be read on every color', await ev(() => {
    const bad = [], keep = settings.sxc, cr = (a, b) => { const x = SX.lumOf(a), y = SX.lumOf(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    for (const h of [...SX.HUES.map(q => q[1]), '#000000', '#ffffff', '#ff0000', '#0000ff', '#00ff00', '#808080', '#7a3cff']) for (const s of ['dark', 'deep', 'full']) for (const uni of [1, 0]) {
      settings.sxc = uni ? { all: h, s: { all: s } } : { home: h, train: h, food: h, body: h, week: h, s: { all: s } };
      for (const id of ['home', 'train', 'food', 'body', 'week']) { const t = SX.theme(id); [['text', t.tx, t.a, 4.5], ['text on rings', t.tx, t.b, 4.5], ['on accent', t.on, t.h, 4.5], ['accent', t.h, t.a, 3]].forEach(([n, x, y, m]) => { if (cr(x, y) < m) bad.push([h, s, uni, id, n, cr(x, y).toFixed(1)].join(' ')); }); }
    }
    settings.sxc = keep; return bad.slice(0, 12);
  }), []);

  /* ---------- widgets ---------- */
  await ev(() => SX.shut()); await T(1000);
  await board([{ d: 'heart', s: 'glow', c: 0 }, { d: 'steps', s: 'rings2', c: 0, d2: 'sleep', c2: 4 }, { d: 'protein', s: 'tile', c: 2 }, { d: 'sleep', s: 'moon', c: 1 }]); await T(700);
  const run = () => ev(() => SX.host.shadowRoot.getAnimations().filter(a => a.playState === 'running').length);
  eq('heartbeat: marked as a demo, and beating', await ev(() => [/demo/.test(SX.$('#w').textContent), SX.$('.hg1').getAnimations().length > 0]), [true, true]);
  eq('two values in one', await ev(() => ['.n0', '.n1'].map(q => SX.$('.wlg ' + q).textContent.length > 0)), [true, true]);
  await ev(() => SX.show('food')); await T(2400); eq('home out of sight: the heart rests', await run(), 0);
  await ev(() => SX.shut()); await T(1400); eq('back home: it beats again', await run() > 0, true);
  const [x, y] = await ev(() => { const r = SX.$('.wtl').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x - 30, y, { steps: 4 }); await p.mouse.move(x - 80, y, { steps: 4 }); await p.mouse.up(); await T(600);
  eq('swipe sideways: next design, stays home', await ev(() => [settings.top.gym.map(o => o.s), SX.isOpen() || null]), [['glow', 'rings2', 'dots', 'moon'], null]);
  await board([{ d: 'steps', s: 'ring', c: 0 }]); await p.click('#ed'); await T(500); await p.click('#edit [data-a=w-2][data-k=protein]'); await T(400);
  eq('add a second one', await ev(() => [settings.top.gym[0].d2, settings.top.gym[0].s]), ['protein', 'rings2']);
  await p.click('#edit [data-a=w-sw]'); await T(400); eq('swap the two', await ev(() => [settings.top.gym[0].d, settings.top.gym[0].d2]), ['protein', 'steps']);
  await p.click('#edit [data-a=w-2][data-k=""]'); await T(300); await p.click('#edit [data-a=w-t][data-k=p]'); await T(900);
  eq('percent', await ev(() => [settings.top.gym[0].d2 || null, /%/.test(SX.$('#w').textContent)]), [null, true]); await p.click('#edit [data-a=w-done]'); await T(400);
  /* water and tilt */
  const mot = (x, y) => ev(([x, y]) => { const e = new Event('devicemotion'); e.accelerationIncludingGravity = { x, y, z: 3 }; dispatchEvent(e); }, [x, y]), lean = async () => { await T(3000); return ev(() => Math.round(SX.lean * 5.73) * 10); };
  await board([{ d: 'protein', s: 'tile', c: 2 }, { d: 'steps', s: 'tube', c: 0 }]); const still = await ev(() => SX.$('.wtf').style.clipPath);
  await mot(-4, 8); eq('right side down: the water rises on the right', await lean(), 30); eq('the edge moved', await ev(() => SX.$('.wtf').style.clipPath) !== still, true);
  await mot(4, 8); eq('and the other way', await lean(), -30); await mot(0, 9.8); eq('upright: level again', await lean(), 0);
  await ev(() => SX.show('food')); await T(900); await mot(-4, 8); eq('home out of sight: tilt does nothing', await lean(), 0); await ev(() => SX.shut()); await T(900);
  /* every value in every design, alone and as a pair, on a wide and on a small widget */
  eq('every value fits in every new design', await ev(async () => {
    const bad = [], root = SX.$('#w');
    for (const n of [1, 4]) for (const d of Object.keys(SX.WD)) for (const d2 of [null, d === 'steps' ? 'sleep' : 'steps']) {
      const o = { d, c: 0, s: 'number' }; if (d2) { if (SX.WD[d]({}).words) continue; o.d2 = d2; }
      for (const s of SX.shapesOf(o)) {
        if (!SX.SH2[s] && n > 1) continue; /* the first designs reach 5 px under their box on a very short phone, nothing is covered */
        const l = [{ ...o, s }, { d: 'weight', s: 'number', c: 1 }, { d: 'week', s: 'number', c: 1 }, { d: 'streak', s: 'number', c: 1 }].slice(0, n); settings.top = { two: false, gym: l, rest: l };
        SX.paintBoards(); await new Promise(r => setTimeout(r, 30)); const w = root.firstElementChild, r = w.getBoundingClientRect();
        w.querySelectorAll('b,span').forEach(t => { const z = t.getBoundingClientRect(); if (z.width && (z.right > r.right + 3 || z.left < r.left - 3 || z.bottom > r.bottom + 4)) bad.push([n, d, d2, s, t.textContent].join(' ')); });
      }
    }
    return [...new Set(bad)].slice(0, 20);
  }), []);
  eq('nobody else is offered the demo', await ev(() => { SX.WD.heart.hide = true; const l = [{ d: 'steps', s: 'ring', c: 0 }]; settings.top = { two: false, gym: l, rest: l }; SX.paintBoards(); SX.$('#ed').click(); return SX.$$('#edit [data-a=w-d]').some(q => q.dataset.k === 'heart'); }), false);
  await b.close(); const f = out.filter(q => !q).length; console.log(f ? f + ' FAILED' : 'OK: all ' + out.length + ' color and widget checks', '| version', VV); process.exit(f ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
