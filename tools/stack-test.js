// Stack look: slabs, back button, weight stack, rep slider, one box, nothing lost compared with Classic, readable colors.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/stack-test.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const src = fs.readFileSync(path.join(__dirname, 'smoke.js'), 'utf8'), VV = fs.readFileSync(path.join(__dirname, '..', 'js-core.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
const seed = eval('(' + src.match(/function seed[\s\S]*?\n}\n/)[0] + ')'), out = [];
const eq = (n, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); out.push(g === w); if (g !== w) console.log('FAIL', n, 'got', g, 'want', w); };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 384, height: 800 }, serviceWorkers: 'block' }), p = await c.newPage(), ev = (f, a) => p.evaluate(f, a), T = n => p.waitForTimeout(n);
  p.on('pageerror', e => { out.push(false); console.log('PAGE ERROR', e.message, (e.stack || '').split('\n').slice(1, 4).join(' ')); }); p.on('dialog', d => d.accept());
  let ai = 0; await p.route(/supabase|googleapis/, r => { if (!/generateContent/.test(r.request().url())) return r.abort(); ai++; r.fulfill({ json: { candidates: [{ content: { parts: [{ text: '```json\n[{"kcal":410,"p":21,"c":40,"f":16,"fi":3}]\n```' }] } }] } }); });
  await p.clock.install({ time: new Date(2026, 10, 26, 13, 30) }); await p.addInitScript(`if (!localStorage.getItem('mx.settings')) { ${seed('dark')} }`);
  await p.goto('http://localhost:8123/index.html'); await T(400);

  // nothing lost: every button of Classic is somewhere in Stack
  const acts = look => ev(look => {
    settings.look = look; applyTheme(); const S = new Set(), add = () => document.querySelectorAll('#app [data-act],#app [data-go],#sk [data-act],#sk [data-go],#skb [data-act],#mdl [data-act],#mdl [data-go]').forEach(e => S.add(e.dataset.act || 'go:' + e.dataset.go)), V = (v, q) => { go(v, q); add(); };
    V('home', look === 'stack' ? { board: 1 } : {}); if (look === 'stack') { V('home'); skAsk(true); add(); skAsk(false); V('skbody'); V('skweek'); }
    quickAdd(); add(); closeModal(); ['plan', 'history', 'exercises'].forEach(s => { trainSeg = s; V('train'); }); trainSeg = 'plan'; V('fuel'); V('fuel', { k: kAdd(todayKey(), -1) }); ['review', 'trends', 'body', 'cal', 'week', 'list', 'notes'].forEach(m => { hist.mode = m; V('trends'); }); hist.mode = 'review';
    ['me', 'goals', 'nutai', 'datasync', 'profile', 'usage', 'prog', 'info'].forEach(v => V(v)); V('day', { k: kAdd(todayKey(), -2) }); V('exsheet', { n: 'Leg Press' }); V('summary', { id: sessions[0].id });
    startPicked(DAYS[0].key); add(); if (look === 'stack') { act('sk-list', { dataset: {} }); add(); closeModal(); } wlChange(0); add(); closeModal(); act('done', { dataset: { i: 0, j: 0 } }); act('done', { dataset: { i: 0, j: 0 } }); add(); active = null; timer = null; saveTimer(); persist(); render(); return [...S];
  }, look);
  const A = await acts('classic'), B = await acts('stack'); await T(100);
  /* rstep and r-in: the slider. wchip: the pin. go:trends: the weeks slab and its rows. cs-set, theme and color choices belong to Classic only */
  const gone = A.filter(x => !B.includes(x) && !['rstep', 'r-in', 'wchip', 'go:trends', 'theme-set', 'cs-set', 'w-color', 'theme'].includes(x)); eq('nothing lost against Classic', gone, []);
  await ev(() => { settings.look = 'stack'; saveSettings(); }); await p.reload(); await T(900);

  // home, pages and the way back
  const at = () => ev(() => [view.name, SK.at, document.querySelector('#sk').classList.contains('off')]), slab = id => p.click(`.sk-slab.${id} .sk-cover`, { position: { x: 150, y: 24 } });
  eq('workout in front, no tab bar', await ev(() => [SK.order, getComputedStyle(document.querySelector('#tabs')).display]), [['train', 'food', 'body', 'week'], 'none']);
  for (const [id, v] of [['food', 'fuel'], ['body', 'skbody'], ['week', 'skweek']]) { await slab(id); await T(900); eq('open ' + id, await at(), [v, id, true]); if (id === 'body') await p.goBack(); else await p.click('[data-act=sk-close]'); await T(900); eq('back from ' + id, await at(), ['home', 'home', false]); }
  await slab('food'); await T(900); await p.mouse.move(190, 24); await p.mouse.down(); await p.mouse.move(190, 90, { steps: 4 }); await p.mouse.move(190, 230, { steps: 4 }); await p.mouse.up(); await T(900); eq('pull a page down', await at(), ['home', 'home', false]);
  await ev(() => { const h = wDef(); h.gym.reverse(); wSave(h); }); const brd = await ev(() => JSON.stringify(settings.home)); await p.click('[data-act=sk-board]'); await T(200); eq('widgets are kept and shown', [await p.locator('#wg .wx').count() > 3, await ev(() => JSON.stringify(settings.home))], [true, brd]); await p.click('[data-act=w-edit]'); eq('and can be edited', await p.locator('#wg.ed').count(), 1); await p.click('[data-act=w-edit]'); await p.goBack(); await T(600);

  // the box
  eq('its hint is readable', await ev(() => getComputedStyle(document.querySelector('#sk-say'), '::placeholder').color), 'rgb(74, 84, 120)');
  const day = () => ev(() => daily[todayKey()]), say = async q => { await p.fill('#sk-say', q); await p.press('#sk-say', 'Enter'); await T(120); }, toast = () => p.textContent('#toast'), undo = () => p.click('#toast .wx-un'), eaten = () => ev(() => dayFood(todayKey()).map(e => [e.name, e.p, e.kcal])), n0 = (await eaten()).length;
  const D0 = await day(); await say('77.6'); eq('weight', (await day()).weight, 77.6); await undo(); eq('undo weight', (await day()).weight, D0.weight);
  for (const [q, f, v] of [['I weigh 77.2 kg today', 'weight', 77.2], ['170 lb', 'weight', 77.11], ['slept 7h30', 'sleep', 7.5], ['slept 6.5', 'sleep', 6.5], ['Slept 7 h 05', 'sleep', 7.08], ['8,400 steps', 'steps', 8400], ['8.4k steps', 'steps', 8400]]) { await say(q); eq(q, (await day())[f], v); }
  await say('3 steps to 900000 steps'); await say('20'); eq('a bare small number is not guessed', [/Say what it is/.test(await toast()), (await day()).weight], [true, 77.11]);
  await say('whey'); eq('a supplement', [(await day()).supp.w, (await eaten()).length], [1, n0]);
  await ev(() => { myfoods.push({ id: 'sv', name: 'Chicken bowl', kcal: 600, p: 45, c: 50, f: 20, fi: 5, n: 3, last: 1 }); saveMy(); render(); });
  await say('chicken bowl'); eq('a saved food goes straight in', (await eaten()).slice(n0), [['Chicken bowl', 45, 600]]); await undo(); eq('undo food', (await eaten()).length, n0);
  await say('200 g chicken and 3 eggs'); eq('list foods are checked first', [await p.locator('#mdl .sk-chk').count(), (await eaten()).length], [2, n0]); await p.click('[data-act=sk-add]'); eq('then added', (await eaten()).slice(n0), [['200 g chicken', 62, 330], ['3 eggs', 18.9, 215]]);
  await ev(() => { food[todayKey()].length = 1; saveFood(); settings.ai = {}; render(); }); await say('mystery stew'); eq('no key: says so, saves nothing', [/Gemini key/.test(await p.textContent('#mdl')), ai, (await eaten()).length], [true, 0, n0]); await p.click('[data-act=sk-type]'); await T(100); eq('type the numbers', [await ev(() => view.name), await p.inputValue('#fd-name')], ['fuel', 'Mystery stew']);
  await ev(() => { settings.ai = { key: 'x' }; delete settings.aiOk; go('home'); }); await T(500); await say('mystery stew'); eq('AI asks for consent first', [ai, await p.locator('[data-act=ai-agree]').count()], [0, 1]); await p.click('[data-act=ai-agree]'); await T(300); eq('then marked as a guess', [ai, /21 g protein, 410 kcal. AI guess/.test(await p.textContent('#mdl'))], [1, true]); await p.click('[data-act=sk-add]'); eq('AI food added', (await eaten()).slice(n0), [['Mystery stew', 21, 410]]); eq('and saved for next time', await ev(() => myfoods.some(f => f.name === 'Mystery stew')), true);
  await say('<img src=x onerror=alert(1)>'); eq('text stays text', await p.locator('#mdl img').count(), 0); await ev(() => closeModal());

  // workout: pin, slider, typing, one tap, undo, list
  await say('start'); await T(900); const W = () => ev(() => { const x = active.exercises[open], t = x.sets.find(q => !q.done); return [x.name, t && t.w, t && t.r]; }), btn = () => p.textContent('.dock .r1go'); eq('the box starts the workout', await ev(() => view.name), 'workout');
  const w0 = await W(), g = await ev(() => { const r = document.querySelector('.sk-stage').getBoundingClientRect(); return [r.left + 90, r.top + r.height / 2, SK.st.pitch, SK.st.m.step]; });
  await p.mouse.move(g[0], g[1]); await p.mouse.down(); await p.mouse.move(g[0], g[1] + 12, { steps: 3 }); await p.mouse.move(g[0], g[1] + 2 * g[2], { steps: 4 }); await p.mouse.up(); await T(300); eq('drag the pin two plates', [(await W())[1], +await p.inputValue('#wl-w')], [w0[1] + 2 * g[3], w0[1] + 2 * g[3]]);
  await p.click('.sk-reps [data-v="9"]'); await T(400); eq('pick reps', (await W())[2], 9); await p.fill('#wl-w', '61.3'); await p.press('#wl-w', 'Enter'); await ev(() => document.activeElement.blur()); await T(300); eq('type any weight', [(await W())[1], await ev(() => SK.st.at(Math.round(SK.st.pin.to)))], [61.3, 61.3]);
  await p.click('.dock .r1go'); eq('one tap logs', await ev(() => active.exercises[0].sets.map(t => [t.w, t.done]).slice(0, 2)), [[61.3, true], [61.3, false]]); eq('rest runs in the button', await ev(() => { timer.start -= 60000; tick(); return document.querySelector('.r1go i').style.transform !== 'scaleX(1)'; }), true); await undo(); eq('undo the set', await ev(() => doneCount(active)), 0);
  await ev(() => { const x = active.exercises[0], b = bestSet(x.name, active.id); x.sets[0].w = b.w + 5; persist(); render(); }); await p.click('.dock .r1go'); await T(700); eq('new best, button free', await ev(() => { const t = document.querySelector('#toast'), r = t.getBoundingClientRect(); return [t.classList.contains('hz-best'), r.bottom < document.querySelector('.dock .r1go').getBoundingClientRect().top]; }), [true, true]);
  await p.click('#toast .hz-pb'); await T(150); eq('a tap puts the new best away, nothing behind it is pressed', await ev(() => [document.querySelector('#toast').className, view.name, doneCount(active), document.querySelectorAll('#mdl').length]), ['', 'workout', 1, 0]);
  await p.click('.sk-name'); await p.click('#mdl [data-act=wl-go][data-i="5"]'); await T(100); eq('open another from the list', [await ev(() => open), await p.locator('#mdl').count(), await p.locator('#wl-w').count(), await btn()], [5, 0, 0, 'Log set 1: 10 reps']);
  await p.waitForTimeout(400); eq('nothing runs while idle', await ev(() => skRaf), 0); await p.click('[data-act=exit]'); await T(700); eq('the workout stays open', await ev(() => [view.name, !!active, document.querySelector('.sk-go').textContent]), ['home', true, 'Carry on']);
  await p.reload(); await T(500); eq('reload returns to it', await ev(() => [view.name, doneCount(active)]), ['workout', 1]);

  // layout and contrast on every page, small and large phone
  let bad = 0; for (const [w, h, z] of [[360, 640, 1], [412, 900, 0.82]]) {
    await p.setViewportSize({ width: w, height: h }); for (const s of ['home', 'home:food', 'home:body', 'home:week', 'fuel', 'skbody', 'skweek', 'train', 'review', 'trends', 'body', 'cal', 'list', 'me', 'goals', 'summary', 'exsheet', 'workout', 'sheet', 'saved', 'supps', 'switch']) {
      await ev(([s, z]) => { closeModal(); settings.scale = z; applyTheme(); const tt = document.querySelector('#toast'); if (tt) tt.className = ''; SK.first = null; const [v, f] = s.split(':'), M = ['review', 'trends', 'body', 'cal', 'list'];
        if (v === 'home') { SK.first = f ? { id: f } : null; go('home'); } else if (M.includes(v)) { hist.mode = v; go('trends'); } else if (v === 'summary') go(v, { id: sessions[0].id }); else if (v === 'exsheet') go(v, { n: 'Leg Press' }); else if (v === 'sheet') { go('workout'); act('sk-list', { dataset: {} }); } else if (v === 'saved') { go('fuel'); act('sk-saved', { dataset: {} }); } else if (v === 'supps') { go('skbody'); act('qa-daily', { dataset: {} }); } else if (v === 'switch') { go('train'); switchSheet(); } else { if (v === 'workout') open = 0; go(v); } }, [s, z]);
      await T(850); const r = await ev(() => {
        const o = [], L = q => { const a = q.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; }, P = s => { const m = s.match(/[\d.]+/g).map(Number); return m.length < 4 ? [...m, 1] : m; }, root = document.querySelector('#mdl') || (SK.at === 'home' ? document.querySelector('#sk') : document.querySelector('#app'));
        if (document.documentElement.scrollWidth > innerWidth + 1) o.push('overflow'); const tw = document.createTreeWalker(root, 4); let n; while ((n = tw.nextNode())) {
          const e = n.parentElement, t = n.data.trim(); if (!t || !e.getClientRects().length || e.closest('svg,option,[hidden],.sk-reps,:disabled,.is-strip .sk-hero,.is-hero .sk-strip,.sk-pl') || getComputedStyle(e).visibility === 'hidden') continue; const cs = getComputedStyle(e); if (parseFloat(cs.fontSize) < 11.9) o.push('small ' + t.slice(0, 16)); const st = []; let q = e; while (q) { const s = getComputedStyle(q), k = P(s.backgroundColor); if (/gradient/.test(s.backgroundImage)) { st.length = 0; q = 0; break; } if (k[3] > 0) { st.push(k); if (k[3] === 1) break; } q = q.parentElement; } if (!q || !st.length) { if (q === 0) continue; }
          let bg = [0, 0, 0]; st.reverse().forEach(k => { bg = bg.map((v, i) => v * (1 - k[3]) + k[i] * k[3]); }); const f = P(cs.color), c = bg.map((v, i) => v * (1 - f[3]) + f[i] * f[3]), a = L(c), b = L(bg), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (r < 4.5) o.push('contrast ' + r.toFixed(1) + ' "' + t.slice(0, 18) + '" ' + e.className);
        } return [...new Set(o)].slice(0, 6); });
      if (r.length) { bad += r.length; console.log(w, s, r.join(' | ')); } if (w === 412 || /home|workout/.test(s)) await p.screenshot({ path: `/tmp/stack_${w}_${s.replace(':', '_')}.png` });
    }
  }
  eq('layout and contrast problems', bad, 0);
  await ev(() => { settings.look = 'classic'; applyTheme(); go('home'); }); eq('Classic is clean after Stack', await ev(() => [document.querySelector('#sk'), document.querySelector('#skb'), document.documentElement.dataset.sk || '', document.querySelectorAll('[class*=sk-]').length, JSON.stringify(settings.home)]), [null, null, '', 0, brd]);
  await b.close(); const f = out.filter(x => !x).length; console.log(f ? f + ' FAILED' : 'OK: all ' + out.length + ' stack checks'); process.exit(f ? 1 : 0);
})();
