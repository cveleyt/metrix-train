// Looks: the switch in Me and Board looks, the widget layout stays, every page and every widget size in Carbon and Dusk.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/looks-test.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const src = fs.readFileSync(path.join(__dirname, 'smoke.js'), 'utf8'), VV = fs.readFileSync(path.join(__dirname, '..', 'js-core.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
const seed = eval('(' + src.match(/function seed[\s\S]*?\n}\n/)[0] + ')'), out = [];
const eq = (n, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); out.push(g === w); if (g !== w) console.log('FAIL', n, 'got', g, 'want', w); };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 384, height: 832 }, serviceWorkers: 'block' }), p = await c.newPage(), ev = (f, a) => p.evaluate(f, a);
  p.on('pageerror', e => { out.push(false); console.log('PAGE ERROR', e.message); });
  await p.route(/supabase|googleapis/, r => r.abort()); await p.clock.install({ time: new Date(2026, 10, 26, 13, 30) });
  await p.addInitScript(`if (!localStorage.getItem('mx.settings')) { ${seed('light')} }`);
  await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(600);
  const doc = () => ev(() => [document.documentElement.dataset.look || '', document.documentElement.dataset.theme]);
  eq('Classic at first, light theme kept', await doc(), ['', 'light']);
  // an arranged board: order, sizes and own colors must survive every switch
  await ev(() => { const h = wDef(); h.gym.reverse(); h.gym[2].c = 'magenta'; h.gym[2].d = 'soft'; h.gym.find(o => o.w === 'steps').z = 'sq'; wSave(h); render(); });
  const home = await ev(() => JSON.stringify(settings.home)), order = () => ev(() => [...document.querySelectorAll('#wg .wx')].map(t => t.dataset.w + [...t.classList].find(x => x.startsWith('z-'))).join()), was = await order();
  await ev(() => go('me')); await p.click('[data-act=look-set][data-v=carbon]'); eq('Me: Carbon', await doc(), ['carbon', 'dark']);
  await ev(() => go('home')); eq('Carbon keeps order and sizes', await order(), was);
  await p.reload(); await p.waitForTimeout(400); eq('Carbon after reload', await doc(), ['carbon', 'dark']);
  await p.click('[data-act=w-edit]'); await p.click('[data-act=w-looks]'); await p.click('#mdl [data-act=look-set][data-v=dusk]'); eq('Board looks: Dusk, sheet stays open', [await doc(), await p.locator('#mdl .lk-b[aria-pressed=true]').textContent().then(t => /Dusk/.test(t))], [['dusk', 'dark'], true]);
  await ev(() => { closeModal(); wEd = false; render(); }); eq('Dusk keeps order and sizes', await order(), was);
  await ev(() => { act('look-set', { dataset: { v: 'classic' } }); }); eq('Classic again, light theme back', await doc(), ['', 'light']); eq('board never changed', await ev(() => JSON.stringify(settings.home)), home);
  eq('sentence case', await ev(() => [sc('WEEK 5, 2 OF 5 DONE'), sc('AI'), sc('46 G TO GO'), sc('REST, THEN SET 2'), sc('LOWER A DONE'), sc('Lower A')]), ['Week 5, 2 of 5 done', 'AI', '46 g to go', 'Rest, then set 2', 'Lower A done', 'Lower A']);
  // logging from the widgets in a new look
  await ev(() => { delete settings.home; food = {}; daily = { [kAdd(todayKey(), -1)]: { weight: 78.2 } }; settings.look = 'carbon'; saveSettings(); applyTheme(); saveFood(); saveDaily(); render(); });
  const T = '#wg .w-', day = () => ev(() => daily[todayKey()]);
  await p.click(T + 'protein [data-v="2"]'); await p.click(T + 'weight .sel'); await p.click(T + 'steps .wx-tap'); eq('one tap each', await day(), { pq: { b: 2 }, weight: 78.2, steps: 5000 });
  await p.click(T + 'protein [data-act=w-pqu]'); eq('undo', (await day()).pq, undefined);
  // Horizon: the sky follows the clock, the ground rises with the sets, one tile stands out, a new best shows, other looks stay clean
  {
    const V = n => ev(n => document.documentElement.style.getPropertyValue(n), n), sky0 = (await ev(() => { food = {}; daily = {}; settings.look = 'horizon'; applyTheme(); go('home'); }), await V('--sky')), g0 = +await V('--gl');
    eq('Horizon: one tile at most stands out', await ev(() => document.querySelectorAll('#wg .hz-1').length <= 1), true);
    await ev(() => startPicked(nextWorkout().dayKey)); const g1 = +await V('--gl'); await p.click('.dock .r1go'); await p.click('.dock .r1go'); const g2 = +await V('--gl'); eq('Horizon: every set raises the ground', [g1 < g0, g2 > g1], [true, true]);
    eq('Horizon: rest bar runs, open exercise stands out', await ev(() => [document.querySelector('.dock').dataset.r, document.querySelectorAll('.wl-o.hz-1').length]), ['run', 1]);
    await ev(() => { timer.start -= (timer.min - 5) * 1000; tick(); }); const last = await ev(() => document.querySelector('.dock').dataset.r); await ev(() => { timer.start -= 6000; tick(); }); eq('Horizon: last seconds, then Go', [last, await ev(() => [document.querySelector('.dock').dataset.r, document.querySelector('#rs b').textContent])], ['last', ['over', 'Go']]);
    const nb = await ev(() => { const x = active.exercises[open], b = bestSet(x.name, active.id), j = x.sets.findIndex(t => !t.done); if (!b) return null; x.sets[j].w = b.w; x.sets[j].r = b.r + 1; act('done', { dataset: { i: open, j } }); return [x.name, j]; });
    if (nb) { await p.waitForTimeout(700); eq('Horizon: new best banner is full width, off the Log button, with Undo', await ev(() => { const t = document.querySelector('#toast').getBoundingClientRect(), l = document.querySelector('.dock .r1go').getBoundingClientRect(); return [Math.round(t.left), Math.round(t.width) === innerWidth, t.bottom < l.top, !!document.querySelector('#toast .wx-un')]; }), [0, true, true, true]);
      await p.click('#toast .wx-un'); eq('Horizon: Undo takes the set back', await ev(([n, j]) => active.exercises.find(x => x.name === n).sets[j].done, nb), false); } else eq('seed has a best to beat', nb, 'a set');
    await ev(() => { active = null; timer = null; persist(); go('home'); }); await p.clock.setFixedTime(new Date(2026, 10, 26, 23, 0)); await ev(() => tick()); eq('Horizon: the sky follows the clock', await V('--sky') !== sky0, true); await p.clock.setFixedTime(new Date(2026, 10, 26, 13, 30));
    await ev(() => { settings.look = 'dusk'; applyTheme(); render(); }); eq('Dusk is clean after Horizon', [await V('--sky'), await V('--bg'), await ev(() => document.querySelectorAll('.hz-1,.hz-up').length)], ['', '', 0]);
  }
  // every page, then every widget in every size
  let bad = 0; const chk = () => ev(() => {
    const o = [], w = document.createTreeWalker(document.querySelector('#app'), 4); let n;
    while ((n = w.nextNode())) { const e = n.parentElement, t = n.data.trim(); if (!t || !e.offsetParent || e.closest('svg,option')) continue; if (parseFloat(getComputedStyle(e).fontSize) < 11.9) o.push('small ' + t.slice(0, 20)); if (/[A-Z]{3}/.test(t) && !/[a-z]/.test(t)) o.push('capitals ' + t.slice(0, 20)); }
    if (document.documentElement.scrollWidth > innerWidth + 1) o.push('page overflow');
    document.querySelectorAll('#wg .wx').forEach(t => { const R = t.getBoundingClientRect(); if (t.scrollHeight > t.clientHeight + 1) o.push(t.className + ' tall'); if (/Error/.test(t.textContent)) o.push(t.className + ' ERROR');
      t.querySelectorAll('*').forEach(e => { if (e.closest('svg') || e.closest('.wx-co') || e.classList.contains('wx-tap')) return; const r = e.getBoundingClientRect(); if (r.width && (r.right > R.right + 1 || r.left < R.left - 1)) o.push(t.className + ' wide ' + e.className); if (e.matches('.wx-k') && e.scrollWidth > e.clientWidth + 1 && !e.querySelector('.wx-el')) o.push(t.className + ' cut ' + e.textContent); }); });
    return [...new Set(o)];
  });
  await ev(s => { (0, eval)(s); }, seed('dark')); await ev(() => { reloadData(); });
  for (const look of ['carbon', 'dusk', 'horizon', 'stack']) for (const [w, z] of [[360, 0.82], [384, 0.82], [390, 0.9], [412, 1]]) {
    await p.setViewportSize({ width: w, height: 832 }); await ev(([l, z]) => { settings.look = l; settings.scale = z; settings.home = undefined; wBd = null; applyTheme(); }, [look, z]);
    for (const v of ['home', 'train', 'fuel', 'trends', 'me', 'goals', 'datasync'].concat(look === 'stack' ? ['skbody', 'skweek'] : [])) { await ev(v => go(v), v); await p.waitForTimeout(30); const r = await chk(); if (r.length) { bad += r.length; console.log(look, w, v, r.join(' | ')); } }
    for (let n = 0; n < 9; n++) {
      await ev(n => {
        settings.supps = [{ id: 'a', name: 'Creatine monohydrate' }, { id: 'b', name: 'Whey' }, { id: 'c', name: 'Vitamin D3' }, { id: 'd', name: 'Omega 3' }]; settings.review = { at: todayKey(), text: 'Good week. Keep the sleep up.' };
        settings.home = { gym: Object.keys(WG).map(k => ({ w: k, z: WG[k][2][n % WG[k][2].length], c: 'plain', d: 'solid', s: ['num', 'bar', 'ring'][n / 3 | 0] })), rest: [] }; wBd = 'gym'; go('home', { board: 1 });
      }, n); await p.waitForTimeout(20);
      const r = await chk(); if (r.length) { bad += r.length; console.log(look, w, 'widgets', n, r.join(' | ')); }
      if (w === 384 && n < 3) await p.screenshot({ path: `/tmp/looks_${look}_${n}.png`, fullPage: true });
    }
  }
  eq('layout problems', bad, 0);
  await b.close(); const f = out.filter(x => !x).length; console.log(f ? f + ' FAILED' : 'OK: all ' + out.length + ' look checks'); process.exit(f ? 1 : 0);
})();
