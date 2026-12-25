// Supersets: two exercises take turns, rest comes after both. Classic list and Stack, with undo, skip, later, swap, uneven sets, the program editor and a finished workout.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/superset-test.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const src = fs.readFileSync(path.join(__dirname, 'smoke.js'), 'utf8'), VV = fs.readFileSync(path.join(__dirname, '..', 'js-core.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
const seed = eval('(' + src.match(/function seed[\s\S]*?\n}\n/)[0] + ')'), out = [];
const eq = (n, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); out.push(g === w); if (g !== w) console.log('FAIL', n, 'got', g, 'want', w); };
async function open_(b, look) {
  const c = await b.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(4000);
  p.on('pageerror', e => { out.push(false); console.log('PAGE ERROR', e.message, (e.stack || '').split('\n')[1]); }); p.on('dialog', d => d.accept()); await p.route(/supabase|googleapis/, r => r.abort());
  await p.addInitScript(`if (!localStorage.getItem('mx.settings')) { ${seed('dark')}; const s = JSON.parse(localStorage.getItem('mx.settings')); s.look = '${look}'; localStorage.setItem('mx.settings', JSON.stringify(s)); localStorage.setItem('mx.seenVer', '${VV}'); }`);
  await p.goto('http://localhost:8123/index.html'); await p.waitForTimeout(900); return { p, ev: (f, a) => p.evaluate(f, a), T: n => p.waitForTimeout(n) };
}
async function list(b) {
  const { p, ev } = await open_(b, 'classic'), log = '.dock [data-act=done]', un = '#toast .wx-un', S = () => ev(() => [active.exercises.map(x => x.sets.filter(t => t.done).length).join(''), open, timer ? timer.min : 0]), names = () => ev(() => active.exercises.map(x => x.name)), RN = () => ev(() => { const r = restNext(); return r && [r.title, r.after]; }), pairs = () => ev(() => active.exercises.map(x => x.pair ? 1 : 0).join('')), chg = async a => { await p.click('[data-act=wl-chg]'); await p.click(`#mdl [data-act=${a}]`); };
  await ev(() => { startPicked('lowerA'); active.exercises.forEach(x => x.sets.forEach(t => { t.w = t.w || 20; t.r = t.r || 8; })); render(); }); const N = await names();
  await chg('wl-pairs'); await p.click('#mdl [data-act=wl-pair][data-j="3"]'); eq('pair: the partner moves next to it', [(await names()).slice(0, 3), await pairs()], [[N[0], N[3], N[1]], '110000']); await p.click(un); eq('undo a pair', [await names(), await pairs()], [N, '000000']);
  await chg('wl-pairs'); await p.click('#mdl [data-act=wl-pair][data-j="3"]'); eq('4 sets with 2 sets', await ev(() => active.exercises.slice(0, 2).map(x => x.sets.length)), [4, 2]);
  await p.click(log); eq('first: straight on, no rest', await S(), ['100000', 1, 0]); eq('no rest, nothing on the lock screen', await RN(), null); await p.click(log); eq('second: back to the first, longer rest', await S(), ['110000', 0, 120]); eq('lock screen names the partner', await RN(), ['Set 2 of 4', 'Then ' + N[3] + ', no rest']);
  await p.click(un); eq('undo the second', await S(), ['100000', 1, 0]); await p.click(log); await p.click(log); eq('round two', await S(), ['210000', 1, 0]); await p.click(log); eq('partner is done: rest, back to the first', await S(), ['220000', 0, 120]); eq('lock screen, partner done', await RN(), ['Set 3 of 4', '']);
  await p.click(log); eq('alone it is a normal exercise', await S(), ['320000', 0, 120]); eq('lock screen, last set', await RN(), ['Set 4 of 4', 'Last set. Then ' + N[1]]); await p.click(log); eq('then the next exercise', await S(), ['420000', 2, 120]);
  // the second one first, then skip, swap, later
  await ev(() => { wlPairDo(3, 4); act('wl-go', { dataset: { i: 4 } }); }); await p.click(log); eq('started with the second: go to the first', (await S()).slice(1), [3, 0]); await p.click(log); eq('then rest and the first again', [(await S())[1], (await S())[2] > 0], [3, true]);
  const five = (await names()).slice(3, 5); await chg('wl-later'); eq('later moves both', [(await names()).slice(-2), await pairs()], [five, '110011']); await p.click(un);
  await ev(() => act('wl-go', { dataset: { i: 3 } })); await p.click('[data-act=wl-chg]'); await p.click('#mdl [data-act=wl-swap] >> nth=0'); eq('swap half way: the new one takes the turn', await ev(() => { const l = active.exercises, m = wlMate(active, open); return [l[3].pair || null, !!l[4].pair, m, l[4].name === l[open].name]; }), [null, true, 5, true]); await p.click(un); eq('undo swap', await pairs(), '110110');
  await ev(() => act('wl-go', { dataset: { i: 4 } })); await chg('wl-skip'); await ev(() => act('wl-go', { dataset: { i: 3 } })); await p.click(log); eq('partner skipped: rest as normal', [(await S())[1], (await S())[2] > 0], [await ev(() => wlOp(active.exercises[3]) ? 3 : wlNext(active, 3)), true]);
  await ev(() => finishWorkout(true)); eq('saved with the pair', await ev(() => { const l = sessions[sessions.length - 1].exercises; return !!l[0].pair && l[0].pair === l[1].pair; }), true);
  // the program
  await ev(() => { act('prog-open', { dataset: {} }); act('pd-open', { dataset: { i: 1 } }); }); await p.click('[data-act=pe-pair][data-i="0"]'); eq('program: paired', await ev(() => pdraft.days[1].exercises.map(e => e.pair ? 1 : 0).join('').slice(0, 3)), '110'); await p.screenshot({ path: '/tmp/ss_prog.png' });
  await ev(() => act('prog-save', { dataset: {} })); eq('the next workout starts paired', await ev(() => { const l = newSession({ week: 1, dayKey: DAYS[1].key }).exercises; return !!l[0].pair && l[0].pair === l[1].pair && !l[2].pair; }), true);
  eq('half a pair is no pair', await ev(() => { pdraft = PROG_NOW(); pdraft.days[1].exercises.splice(0, 1); progWarn(); const r = pdraft.days[1].exercises.some(e => e.pair); pdraft = null; return r; }), false);
}
async function stack(b) {
  const { p, ev, T } = await open_(b, 'stack'), S = () => ev(() => [active.exercises.map(x => x.sets.filter(t => t.done).length).join(''), SX.ex, timer ? timer.min : 0]);
  await ev(() => { SX.useDay('lowerA'); SX.show('train'); }); await T(900); await ev(() => SX.go('opt')); await T(500); await p.click('[data-do=pairs]'); await T(400); await p.click('[data-do="pair:3"]'); await T(900);
  await ev(() => { active.exercises.forEach(x => x.sets.forEach(t => { t.w = t.w || 20; })); persist(); render(); SX.loadSet(true); });
  eq('Stack: both on screen', await ev(() => SX.$$('.pair button').map(q => q.getAttribute('aria-pressed') + q.querySelector('i').textContent)), ['true0 of 4', 'false0 of 2']);
  await p.click('#log'); await T(1200); eq('Stack: straight on', await S(), ['100000', 1, 0]); await p.click('#log'); await T(1200); eq('Stack: rest, back', await S(), ['110000', 0, 120]);
  await p.click('#toast button').catch(() => {}); await p.click('.pair button >> nth=1'); await T(400); eq('Stack: tap the other one', await ev(() => SX.ex), 1);
  await p.reload(); await T(1200); eq('Stack: survives a reload', await ev(() => [!!active.exercises[0].pair, SX.$$('.pair button').length]), [true, 2]);
  await ev(() => SX.go('opt')); await T(500); await p.click('[data-do=unpair]'); await T(800); eq('Stack: apart again', await ev(() => [active.exercises.some(x => x.pair), SX.$$('.pair button').length]), [false, 0]);
  const wide = await ev(() => [...SX.phone.querySelectorAll('#train *')].filter(e => { const r = e.getBoundingClientRect(); return e.closest('.pair,.cap') && r.width && r.right > innerWidth + 1; }).length); eq('Stack: nothing too wide', wide, 0);
}
(async () => { const b = await chromium.launch(); await Promise.all([list(b), stack(b)]); await b.close(); const f = out.filter(x => !x).length; console.log(f ? f + ' FAILED' : 'OK: all ' + out.length + ' superset checks | version ' + VV); process.exit(f ? 1 : 0); })().catch(e => { console.log('FAIL', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
