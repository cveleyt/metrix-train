// Widget home: logging, editing, dragging, switching workouts, and every widget in every size and design.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/home-test.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const src = fs.readFileSync(path.join(__dirname, 'smoke.js'), 'utf8'), VV = fs.readFileSync(path.join(__dirname, '..', 'js-core.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
const seed = eval('(' + src.match(/function seed[\s\S]*?\n}\n/)[0] + ')'), out = [];
const eq = (n, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); out.push(g === w); if (g !== w) console.log('FAIL', n, 'got', g, 'want', w); };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', hasTouch: true }), p = await c.newPage();
  p.on('pageerror', e => { out.push(false); console.log('PAGE ERROR', e.message); }); p.on('dialog', d => d.accept());
  await p.route(/supabase|googleapis/, r => r.abort()); await p.clock.install({ time: new Date(2026, 10, 26, 13, 30) });
  await p.addInitScript(`if (!localStorage.getItem('mx.settings')) { ${seed('dark')} }`);
  await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(600);
  const ev = f => p.evaluate(f), T = '#wg .w-', day = () => ev(() => daily[todayKey()]);
  await ev(() => { food = {}; daily = { [kAdd(todayKey(), -1)]: { weight: 78.2 } }; saveFood(); saveDaily(); render(); });
  // logging
  eq('board today', await ev(() => wCur()), 'gym');
  await p.click(T + 'protein [data-v="2"]'); await p.click(T + 'protein [data-v="3"]');
  eq('protein answers', (await day()).pq, { b: 2, l: 3 }); eq('protein grams', await ev(() => foodTot(todayKey()).p), 35 + 53);
  await p.click(T + 'protein [data-act=w-pqu]'); eq('protein undo', (await day()).pq, { b: 2 });
  await ev(() => { food[todayKey()] = [{ id: 'q', t: Date.now(), m: 'b', name: 'Eggs', kcal: 300, p: 20 }]; saveFood(); render(); });
  eq('real food replaces the answer', await ev(() => foodTot(todayKey()).p), 20);
  await p.click(T + 'protein [data-v="0"]'); eq('skip a meal', (await day()).pq, { b: 2, l: 0 });
  await p.click(T + 'weight .sel'); eq('weight same', (await day()).weight, 78.2); await p.click(T + 'weight [data-d="1"]'); eq('weight plus', (await day()).weight, 78.3);
  await p.click(T + 'steps .wx-tap'); await p.click(T + 'steps .wx-tap'); eq('steps cycle', (await day()).steps, 8000);
  await ev(() => { daily[todayKey()].steps = 7341; saveDaily(); render(); }); await p.click(T + 'steps .wx-tap'); eq('exact steps are not overwritten', [(await day()).steps, await p.inputValue('#lt-in')], [7341, '7341']); await ev(() => closeModal());
  // edit mode
  await p.click('[data-act=w-edit]'); const ids = () => ev(() => wBoards().gym.map(o => o.w).join());
  const m = await p.locator(T + 'weight .mv').boundingBox(), q = await p.locator(T + 'train').boundingBox();
  await p.mouse.move(m.x + 20, m.y + 20); await p.mouse.down(); await p.mouse.move(q.x + 80, q.y + 60, { steps: 10 }); await p.waitForTimeout(260); await p.mouse.move(q.x + 82, q.y + 50); await p.screenshot({ path: '/tmp/home_drag.png' }); await p.mouse.up();
  eq('drag moves weight first', (await ids()).startsWith('weight,train,protein'), true); eq('drag leaves nothing behind', await p.locator('.wx-gh').count(), 0);
  await p.click(T + 'train [data-act=w-size]'); eq('size', await ev(() => wBoards().gym[1].z), 'big');
  await p.click(T + 'train [data-act=w-style]'); await p.click('[data-f=c][data-v=magenta]'); await p.click('[data-f=d][data-v=soft]'); await p.screenshot({ path: '/tmp/home_style.png' }); await p.click('#mdl .btn[data-act=mdl-close]');
  eq('style', await ev(() => { const o = wBoards().gym[1]; return [o.c, o.d]; }), ['magenta', 'soft']);
  await p.click(T + 'week [data-act=w-rm]'); await p.click('.wx-un'); eq('remove and undo', (await ids()).includes('week'), true);
  await p.click(T + 'week [data-act=w-rm]'); await p.click('[data-act=w-add]'); await p.screenshot({ path: '/tmp/home_add.png' }); await p.click('[data-w=week]'); eq('add', (await ids()).endsWith('week'), true);
  await p.click('[data-act=w-looks]'); await p.click('[data-v=night]'); eq('board look', await ev(() => wBoards().gym.every(o => o.d === 'outline')), true); await p.screenshot({ path: '/tmp/home_night.png', fullPage: true });
  eq('rest board untouched', await ev(() => wBoards().rest[0].d), 'solid');
  await p.reload(); await p.waitForTimeout(500); eq('kept after reload', await ev(() => wBoards().gym[0].w + wBoards().gym[0].d), 'weightoutline');
  eq('broken saved board is repaired', await ev(() => { settings.home = { gym: [{ w: 'nope' }, { w: 'steps', z: 'huge', c: 'red' }, { w: 'steps' }, null], rest: 5 }; const x = wBoards(); return [x.gym.length, x.gym[0].z, x.gym[0].c, x.rest.length > 3]; }), [1, 'mini', 'contrast', true]);
  await ev(() => { delete settings.home; saveSettings(); render(); });
  const h = await p.locator(T + 'protein .wx-l').boundingBox(); await p.mouse.move(h.x + 5, h.y + 5); await p.mouse.down(); await p.waitForTimeout(100); await p.clock.fastForward(700); await p.waitForTimeout(100); await p.mouse.up(); eq('hold opens edit', await ev(() => wEd), true); await ev(() => { wEd = false; render(); });
  // workouts: pick, switch with nothing logged, switch with sets logged
  const wo = () => ev(() => active && active.dayKey), nx = await ev(() => nextWorkout().dayKey), other = await ev(() => DAYS.map(d => d.key).filter(k => k !== nextWorkout().dayKey));
  await p.clock.runFor(200); await p.click(T + 'train [data-act=w-next]'); const pk = await ev(() => tapeSel); await p.click(T + 'train .go'); eq('start the picked day', await wo(), pk); eq('picked is not next', pk !== nx, true);
  const t2 = other.find(k => k !== pk), t3 = other.find(k => k !== pk && k !== t2);
  await ev(() => go('train')); await p.click(`[data-act=train-pick][data-k=${t2}]`); eq('switch from Train, nothing logged', await wo(), t2);
  await ev(() => { active.exercises[0].sets[0].done = true; active.exercises[0].sets[0].at = Date.now(); persist(); go('home'); }); const cnt = await ev(() => sessions.length);
  await p.click(T + 'train [data-act=sw-open]'); await p.click(`#mdl [data-k=${t3}]`); await p.screenshot({ path: '/tmp/home_switch.png' }); eq('asks first when sets are logged', await wo(), t2); await p.click('[data-h=save]');
  eq('save and switch', [await wo(), await ev(() => sessions.length), await ev(() => sessions[sessions.length - 1].dayKey)], [t3, cnt + 1, t2]);
  await p.click('[data-act=sw-open]'); await p.click(`#mdl [data-k=${t2}]`); eq('switch inside the workout screen', await wo(), t2);
  await ev(() => { active = null; LSset('mx.active', null); go('home'); });
  // every widget, size, design and color
  let bad = 0;
  for (const theme of ['dark', 'light']) for (const [w, sc] of [[360, 0.9], [390, 0.82], [390, 0.9], [412, 1]]) {
    await p.setViewportSize({ width: w, height: 844 });
    for (let n = 0; n < 3; n++) {
      const r = await p.evaluate(([n, theme, sc]) => {
        settings.theme = theme; settings.scale = sc; settings.supps = [{ id: 'a', name: 'Creatine monohydrate' }, { id: 'b', name: 'Whey' }, { id: 'c', name: 'Vitamin D3' }, { id: 'd', name: 'Omega 3' }, { id: 'e', name: 'Magnesium' }]; settings.review = { at: todayKey(), text: 'Good week. Keep the sleep up and add one set to rows.' };
        const co = Object.keys(WCO), de = ['solid', 'soft', 'outline'], sh = ['num', 'bar', 'ring'];
        settings.home = { gym: Object.keys(WG).map((k, i) => ({ w: k, z: WG[k][2][n % WG[k][2].length], c: co[(i + n * 3) % co.length], d: de[(n + i) % 3], s: sh[n] })), rest: [] }; wBd = 'gym'; applyTheme(); render();
        const o = [], fine = e => e.closest('svg') || e.closest('.wx-co');
        document.querySelectorAll('#wg .wx').forEach(t => { const R = t.getBoundingClientRect(); if (t.scrollHeight > t.clientHeight + 1) o.push(t.className + ' tall ' + t.scrollHeight + '/' + t.clientHeight);
          t.querySelectorAll('*').forEach(e => { if (fine(e) || e.classList.contains('wx-tap')) return; const r = e.getBoundingClientRect(); if (r.width && (r.right > R.right + 1 || r.left < R.left - 1)) o.push(t.className + ' wide ' + (e.className || e.tagName)); }); if (/ERROR/.test(t.textContent)) o.push(t.className + ' ERROR'); });
        document.querySelectorAll('#app *').forEach(e => { if ([...e.childNodes].some(x => x.nodeType === 3 && x.textContent.trim()) && e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 11.9) o.push('small ' + e.textContent.slice(0, 20)); });
        if (document.documentElement.scrollWidth > innerWidth + 1) o.push('page overflow'); return o;
      }, [n, theme, sc]);
      if (r.length) { bad += r.length; console.log(theme, w, sc, n, [...new Set(r)].join(' | ')); }
      await p.screenshot({ path: `/tmp/home_${theme}_${w}_${sc}_${n}.png`, fullPage: true });
    }
  }
  eq('layout problems', bad, 0);
  await b.close(); const f = out.filter(x => !x).length; console.log(f ? f + ' FAILED' : 'OK: all ' + out.length + ' widget home checks'); process.exit(f ? 1 : 0);
})();
