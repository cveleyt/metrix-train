// Stack look on real data: every page opens and reads well, a set is one tap, food only leaves through the bin, a changed day stays for one day, nothing runs while idle.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/stack-test.js [flow | pages 360 | pages 412]. No argument runs all three.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const src = fs.readFileSync(path.join(__dirname, 'smoke.js'), 'utf8'), VV = fs.readFileSync(path.join(__dirname, '..', 'js-core.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
const seed = eval('(' + src.match(/function seed[\s\S]*?\n}\n/)[0] + ')'), out = [], what = process.argv[2] || 'all';
const eq = (n, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); out.push(g === w); if (g !== w) console.log('FAIL', n, 'got', g, 'want', w); };
const shotDir = '/tmp/stack_';
async function open(b, w, h) {
  const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(4000);
  p.on('pageerror', e => { out.push(false); console.log('PAGE ERROR', e.message, (e.stack || '').split('\n').slice(1, 4).join(' ')); }); p.on('dialog', d => d.accept());
  p.ai = 0; await p.route(/supabase|googleapis|openfoodfacts/, r => { if (!/generateContent/.test(r.request().url())) return r.abort(); p.ai++; return r.fulfill({ json: { candidates: [{ content: { parts: [{ text: '```json\n[{"kcal":410,"p":21,"c":40,"f":16,"fi":3}]\n```' }] } }] } }); });
  await p.clock.install({ time: new Date(2026, 10, 26, 13, 30) });
  await p.addInitScript(`window.rafs = 0; { const r = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => { window.rafs++; return r(f); }; } try { if (!localStorage.getItem('mx.settings')) { ${seed('dark')}; const s = JSON.parse(localStorage.getItem('mx.settings')); s.look = 'stack'; localStorage.setItem('mx.settings', JSON.stringify(s)); } } catch (e) {}`);
  await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(1300);
  /* a second day of history for every exercise, so nothing is a first time */
  await p.evaluate(() => { DAYS.forEach((d, i) => sessions.push({ id: 'z' + i, week: 1, dayKey: d.key, name: d.name, startedAt: Date.now() - (20 + i) * 864e5, finishedAt: Date.now() - (20 + i) * 864e5 + 3e6, note: '', skipped: [], exercises: d.exercises.map(e => ({ slotId: e.id, name: e.name, sets: Array.from({ length: e.sets }, () => ({ w: e.noWeight ? 0 : 40, r: e.lo, done: true })), warm: [] })) })); saveSessions(); render(); });
  return { c, p, ev: (f, a) => p.evaluate(f, a), T: n => p.waitForTimeout(n) };
}

async function flow(b) {
  const { c, p, ev, T } = await open(b, 384, 800), top = () => ev(() => SX.top && SX.top.id), day = () => ev(() => daily[todayKey()] || {}), eaten = () => ev(() => dayFood(todayKey()).map(e => [e.name, e.p, e.kcal])), toast = () => ev(() => SX.$('#toast').textContent), undo = async () => { await p.click('#toast button'); await T(150); };
  const board = await ev(() => JSON.stringify(settings.home || null)), say = async q => { await ev(q => { SX.allOff(); if (SX.open) SX.shut(); SX.tell(q); }, q); await T(450); };
  eq('home: four widgets, all of the stack in sight', await ev(() => [SX.$$('#w .wd').length, SX.$$('.slab').filter(s => s.getBoundingClientRect().top < innerHeight - 60).length]), [4, 3]);
  await T(3200); await ev(() => { window.rafs = 0; }); await T(1200); eq('nothing runs while idle on home', await ev(() => window.rafs), 0);
  /* a newer version on the site: one Update button, only then */
  let site = VV; await p.route(/js-core\.js\?fresh=/, r => site ? r.fulfill({ body: `const VERSION = '${site}';` }) : r.abort());
  const upd = async v => { site = v; await ev(async () => { newAt = 0; await checkNew(); SX.go('you'); }); await T(500); const t = await ev(() => SX.$$('.upd').map(q => q.textContent)); await ev(() => SX.allOff()); await T(500); return t; };
  eq('actions work without an element (Update, Log out, Export)', await ev(() => act('mdl-close').then(() => 'ok', e => e.message)), 'ok');
  eq('same version: no Update button', await upd(VV), []); eq('newer version: Update', await upd('99.10.0'), ['Update to 99.10.0']); eq('older one on the site, or offline: quiet', [await upd('1.0.0'), await upd('')], [[], []]);

  // the box
  const D0 = await day(); await say('77.6'); eq('weight', (await day()).weight, 77.6); await undo(); eq('undo weight', (await day()).weight, D0.weight);
  for (const [q, f, v] of [['I weigh 77.2 kg today', 'weight', 77.2], ['170 lb', 'weight', 77.11], ['slept 7h30', 'sleep', 7.5], ['slept 6.5', 'sleep', 6.5], ['Slept 7 h 05', 'sleep', 7.08], ['8,400 steps', 'steps', 8400], ['8.4k steps', 'steps', 8400]]) { await say(q); eq(q, (await day())[f], v); }
  await say('20'); eq('a bare small number is not guessed', [/Say what it is/.test(await toast()), (await day()).weight], [true, 77.11]); await say('whey'); eq('a supplement', (await day()).supp.w, 1); await say('targets'); eq('a page by name', await top(), 'targets');
  const n0 = (await eaten()).length; await say('200 g chicken and 3 eggs'); eq('list foods go straight in', (await eaten()).slice(n0), [['200 g chicken', 62, 330], ['3 eggs', 18.9, 215]]); await undo(); eq('undo food', (await eaten()).length, n0);
  await say('mystery stew'); eq('no key: says so, saves nothing', [await top(), p.ai, (await eaten()).length, /Gemini key/.test(await ev(() => SX.top.b.innerText))], ['check', 0, n0, true]);
  await ev(() => { settings.ai.key = 'x'; delete settings.aiOk; saveSettings(); }); await say('mystery stew'); eq('AI asks for consent first', [p.ai, await p.locator('[data-do=yes]').count()], [0, 1]); await p.click('[data-do=yes]'); await T(500); eq('then guesses, and waits for you', [p.ai, (await eaten()).length, /AI GUESS/.test(await ev(() => SX.top.b.innerText))], [1, n0, true]); await p.click('[data-do=chkadd]'); await T(700); eq('then adds', (await eaten()).slice(n0), [['Mystery stew', 21, 410]]);
  await say('<img src=x onerror=alert(1)>'); eq('text stays text', await p.locator('#pgs img').count(), 0); await ev(() => { SX.allOff(); settings.ai.key = ''; saveSettings(); });

  // food: only the bin deletes
  await ev(() => SX.show('food')); await T(900); const m = await p.locator('.meal').last().boundingBox(), n1 = (await eaten()).length, x = m.x + m.width / 2, y = m.y + m.height / 2;
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 150, y - 10, { steps: 4 }); await p.mouse.up(); await T(500); eq('a swipe never deletes', (await eaten()).length, n1);
  await p.mouse.move(x, y); await p.mouse.down(); await T(650); await p.mouse.move(x, 300, { steps: 5 }); await T(250); await p.mouse.move(x + 2, 301); await p.mouse.up(); await T(600); eq('held but dropped elsewhere: stays', (await eaten()).length, n1);
  const m2 = await p.locator('.meal').last().boundingBox(), x2 = m2.x + m2.width / 2, y2 = m2.y + m2.height / 2; await p.mouse.move(x2, y2); await p.mouse.down(); await T(650); await p.mouse.move(192, 200, { steps: 5 }); await p.mouse.move(192, 60, { steps: 5 }); await T(100); await p.mouse.up(); await T(700); eq('held and dropped in the bin: gone', (await eaten()).length, n1 - 1); await undo(); eq('and back with undo', (await eaten()).length, n1);
  await ev(() => SX.shut()); await T(600);

  // workout: one tap logs, type, undo, back button, reload
  await ev(() => { SX.useDay(DAYS[0].key); SX.show('train'); }); await T(900); await p.click('#log'); await T(400); eq('one tap logs and starts the rest', await ev(() => [active.exercises[0].sets.map(t => !!t.done), timer.state]), [[true, false, false, false], 'run']);
  await ev(() => { window.t0 = timer.start; timer.start = Date.now() - timer.min * 1000 + 700; }); await T(2600); eq('rest over: the next set is on, and the rest is written', await ev(() => [/^Set 2 of 4 is on, 0:0\d$/.test(SX.$('.cap').textContent), active.exercises[0].sets[0].rest === timer.min, SX.restNow().k]), [true, true, 'over']); await p.screenshot({ path: '/tmp/stack_on.png' }); await ev(() => { timer.start = t0; timer.f1 = 0; saveTimer(); });
  await T(1200); const k = await p.locator('#kg').boundingBox(); await p.mouse.click(k.x + 40, k.y + 30); await T(200); await p.fill('#tw', '61.3'); await p.click('[data-a=type-ok]'); await T(300); await p.click('#log'); await T(400); eq('type any weight', await ev(() => active.exercises[0].sets[1].w), 61.3); eq('nothing scrolled away', await ev(() => [SX.phone.scrollTop, SX.$('.slab.train').scrollTop]), [0, 0]);
  await T(1500); await p.locator('.sets .done').first().click(); await T(200); eq('tap a set to open it again', await ev(() => active.exercises[0].sets.map(t => !!t.done)), [false, true, false, false]); await undo();
  await ev(() => SX.go('opt')); await T(500); await p.click('[data-do=later]'); await T(700); eq('later moves it, with its sets', await ev(() => { const l = active.exercises[active.exercises.length - 1]; return [l.name === DAYS[0].exercises[0].name, l.sets.filter(t => t.done).length]; }), [true, 2]);
  await ev(() => SX.go('you')); await T(400); await ev(() => SX.go('look')); await T(500); await p.goBack(); await T(700); eq('back: one page', [await top(), await ev(() => SX.open)], ['you', 'train']); await p.goBack(); await T(700); eq('back: to the workout', [await top(), await ev(() => SX.open)], [null, 'train']); await p.goBack(); await T(700); eq('back: home, still in the app', await ev(() => [SX.open, !!active]), [null, true]);
  await p.reload(); await T(1300); eq('reload keeps the workout', await ev(() => [SX.open, doneCount(active)]), ['train', 2]);

  // the bar has a weight, and a workout has a color
  await ev(() => { const i = SX.C.exercises.findIndex(x => x.name === 'Romanian Deadlift'); settings.exOpts = Object.assign({}, settings.exOpts, { 'Romanian Deadlift': { ps: true, bar: 0 } }); saveSettings(); render(); SX.$('[data-a=list]').click(); SX.$$('#sheet [data-a=pick]')[i].click(); }); await T(700); const bar = () => ev(() => [barOf('Romanian Deadlift'), SX.$('#barb').innerText.trim(), SX.$('#kg').innerText.split('\n').pop() === r1(SX.kgAt(SX.st.w) * 2 + barOf('Romanian Deadlift')) + ' in all']);
  eq('a barbell starts with the big bar', await bar(), [20, '20 kg bar', true]); await p.click('#barb'); await T(400); await p.click('[data-do^="barp:10:"]'); await T(300); eq('one tap picks another bar', await bar(), [10, '10 kg bar', true]); await p.click('#barb'); await T(400); await p.click('[data-do^="barp:0:"]'); await T(300); eq('no bar stays no bar', await bar(), [0, 'No bar counted', true]);
  eq('guesses and totals', await ev(() => [barOf('Barbell Curl'), barOf('Extended-Back Skull Crusher'), barOf('Leg Press'), barOf('Incline Smith Machine Press'), barOf('Incline Dumbbell Press'), loadOf({ name: 'Barbell Row', ps: true }, { w: 30 }), loadOf({ name: 'Barbell Row', ps: true, bar: 0 }, { w: 30 }), loadOf({ name: 'Barbell Row' }, { w: 30 })]), [10, 10, 0, 0, 0, 80, 60, 30]);
  const wk0 = await ev(() => SX.C.dayKey); await p.click('[data-a=list]'); await T(400); await p.click('[data-do=color]'); await T(300); await p.click('[data-do="hue:#62d5cb"]'); await T(300); eq('a workout keeps its color', await ev(k => [settings.wcol[k], SX.colorOf(k), DAYS.filter(d => SX.colorOf(d.key) === '#62d5cb').length], wk0), ['#62d5cb', '#62d5cb', 1]); await p.click('#sheet [data-a=sheet-x]'); await T(400);

  // a changed day
  const plan0 = await ev(() => JSON.stringify(DAYS)); await ev(() => SX.fixToday('my knee hurts', 1)); await T(600); eq('the knee is heard', await top(), 'fix'); await p.click('[data-do=fxok]'); await T(900);
  eq('lifts change, logged sets and the program do not', await ev(() => [active.exercises.some(x => x.off), doneCount(active)]).then(async r => [...r, await ev(() => JSON.stringify(DAYS)) === plan0]), [true, 2, true]);
  await p.click('#log'); await T(400); await ev(() => SX.$('[data-a=finish]').click()); await T(200); await p.click('[data-a=fin-ok]'); await T(1700); eq('it asks once how it felt', await p.locator('[data-do="felt:Same"]').count(), 1); await p.click('[data-do="felt:Same"]');
  eq('a lighter lift does not set the next weights', await ev(() => { const s = sortedDesc()[0], l = s.exercises.filter(x => x.adj); return [s.adj, l.length > 0, l.every(x => prevFor({ id: x.slotId, name: x.name }).s.id !== s.id), settings.fx[0].f]; }), [1, true, true, 'Same']);
  const heard = await ev(() => ['chicken and rice', 'a cold coffee', '2 eggs, extra rice', 'knee is fine', 'chest pain', 'no equipment today', 'I only have 30 minutes'].map(q => SX.read(q).got.map(g => g.t).join())); eq('what it hears', heard, ['', '', '', '', 'red', 'gear', 'time']);
  const alarm = await ev(() => { const bad = []; for (const d of DAYS) for (const v of ['knee', 'back', 'shoulder', 'elbow', 'wrist', 'hip', 'ankle', 'neck']) for (const lv of [1, 2, 3]) SX.planFor([{ t: 'pain', v, n: v, lv }], d.key).forEach(x => { if (!x.out && x.l.last.some(([w], j) => w > Math.max(...x.b.last.map(t => t[0])) + .01) && !x.sw) bad.push([d.key, v, lv, x.l.n]); }); return bad; }); eq('pain never makes a lift heavier', alarm, []);

  eq('the other looks keep their widgets', await ev(() => JSON.stringify(settings.home || null)), board);
  await ev(() => { SX.allOff(); settings.look = 'classic'; applyTheme(); go('home'); }); await T(300); eq('Classic is clean after Stack', await ev(() => [SX.host.hidden, document.documentElement.classList.contains('sx-on'), document.querySelector('#app').children.length > 0]), [true, false, true]); await c.close();
}

/* every page: overflow, small text, contrast against what is really behind it, dead links */
async function pages(b, w, h) {
  const { c, p, ev, T } = await open(b, w, h); await ev(() => { settings.rec = { vals: { calories: 2400, protein: 150, carbs: 250, fat: 70, fiber: 30, steps: 9000, sleep: 8 }, why: '', note: '' }; food[todayKey()] = [{ id: 'f1', t: Date.now(), m: 'l', name: 'Chicken', p: 40, kcal: 300, c: 1, f: 6, fi: 0 }]; settings.supps = [{ id: 'c', name: 'Creatine' }]; settings.scale = innerWidth < 380 ? 1 : .82; render(); });
  const list = await ev(() => { const s = sessions[sessions.length - 1].id, A = { ex: DAYS[0].exercises[0].name, ses: s, edits: s, wo: DAYS[0].key, pday: '0', addx: 'today', mex: 'Quads', supp: '0', fooded: 'f1' }; return Object.keys(SX.PG).map(k => k + (A[k] ? ':' + A[k] : '')); }); let bad = 0; if (w === 360) list.reverse();
  for (const a of list) {
    const r = await ev(async a => {
      const id = a.split(':')[0], o = [], S = SX.S; if (id === 'check') S.chk = { k: todayKey(), m: 'l', msg: 'Test', l: [{ name: 'Rice', src: 'Food list', p: 4, kcal: 200 }, { name: 'Stew', src: '' }] }; if (id === 'nocode') S.bc = '123456'; if (id === 'fix') SX.fixToday('my knee hurts and I slept badly', 1); else SX.go(a); await new Promise(r => setTimeout(r, 620)); const q = SX.top; if (!q) return ['did not open'];
      const P = q.b.getBoundingClientRect(), cv = SX.FD.pg.c, g = cv.getContext('2d'), kx = cv.width / cv.clientWidth, ky = cv.height / cv.clientHeight, lum = c => { const a = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; }, rgba = s => { const m = (s.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number); if (/^color\(/.test(s)) return [m[0] * 255, m[1] * 255, m[2] * 255, m[3] == null ? 1 : m[3]]; return m.length > 3 ? m : [...m, 1]; };
      if (q.b.scrollWidth > q.b.clientWidth + 1) o.push('overflow'); if (/undefined|NaN|\bnull\b/.test(q.b.innerText)) o.push('bad text'); if (/[\u2013\u2014]/.test(q.b.innerText)) o.push('dash');
      q.b.querySelectorAll('[data-pg],[data-do]').forEach(e => { const d = e.dataset; if (d.pg != null && !/^con:/.test(d.pg) && !SX.PG[d.pg.split(':')[0]] || d.do != null && !SX.DO[d.do.split(':')[0]]) o.push('dead ' + (d.pg || d.do)); const R = e.getBoundingClientRect(); if (R.width && R.height < 32 && !e.classList.contains('ln2')) o.push('small target ' + e.textContent.slice(0, 20)); });
      const tw = document.createTreeWalker(q.b, 4); let n; while ((n = tw.nextNode())) {
        const e = n.parentElement, t = n.data.trim(); if (!t || !e.getClientRects().length || e.closest('svg,:disabled,s,.out,.fd2')) continue; const cs = getComputedStyle(e), R = e.getBoundingClientRect(); if (parseFloat(cs.fontSize) < 12) o.push('text ' + cs.fontSize + ' ' + t.slice(0, 16)); if (!e.closest('.wd7 .sg') && R.right > P.right + 1 || R.left < P.left - 1) o.push('off screen ' + t.slice(0, 20)); if (R.top > innerHeight - 4 || R.top < 0) continue;
        const st = []; let x = e, op = 1; while (x && x !== q.e) { const s = getComputedStyle(x), k = rgba(s.backgroundColor); op *= +s.opacity; if (k[3]) { st.push(k); if (k[3] > .99) break; } x = x.parentElement; } const px = g.getImageData(Math.min(cv.width - 1, Math.max(0, (R.left + R.width / 2) * kx)), Math.min(cv.height - 1, (R.top + R.height / 2) * ky), 1, 1).data; let bg = [px[0], px[1], px[2]]; st.reverse().forEach(k => { bg = bg.map((v, i) => v * (1 - k[3]) + k[i] * k[3]); });
        const f = rgba(cs.color), z = f[3] * op, a1 = lum(bg.map((v, i) => v * (1 - z) + f[i] * z)), b1 = lum(bg), c1 = (Math.max(a1, b1) + .05) / (Math.min(a1, b1) + .05); if (c1 < (parseFloat(cs.fontSize) >= 24 ? 3 : 4.5)) o.push('contrast ' + c1.toFixed(1) + ' ' + t.slice(0, 20));
      } return [...new Set(o)].slice(0, 6);
    }, a);
    if (r.length) { bad += r.length; console.log(w, a, r.join(' | ')); } if (w === 412) await p.screenshot({ path: shotDir + a.split(':')[0] + '.png' }); await ev(async () => { SX.allOff(); await new Promise(r => setTimeout(r, 40)); });
  }
  eq('pages at ' + w, bad, 0); await c.close();
}

(async () => {
  const b = await chromium.launch(), run = []; if (what === 'all' || what === 'flow') run.push(flow(b)); for (const [w, h] of [[360, 640], [412, 900]]) if (what === 'all' || what === 'pages' && (!process.argv[3] || +process.argv[3] === w)) run.push(pages(b, w, h));
  try { await Promise.all(run); } catch (e) { out.push(false); console.log('STOPPED', e.message.split('\n').slice(0, 3).join(' ')); }
  await b.close(); const f = out.filter(x => !x).length; console.log(f ? f + ' FAILED' : 'OK: all ' + out.length + ' stack checks', '| version', VV); process.exit(f ? 1 : 0);
})();
