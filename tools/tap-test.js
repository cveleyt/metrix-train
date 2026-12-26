// Walks the whole app like a finger: opens every page and every sheet it can reach, taps every button once with a real touch, and reports
//   DEAD      a button that changed nothing on the screen or in the data
//   COVERED   a button whose middle is under something else, or out of reach
//   STUCK     something that scrolls, but not when the finger starts on this part
//   KEYBOARD  a field that is not in sight once the keyboard is open
//   CUT, OVERLAP, WIDE, SMALL   layout, at every size asked for
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/tap-test.js [taps | fit] [width height scale text]
//   taps: every button, 360 x 640. fit: every page and sheet at 320, 360 and 412 wide, Large text, and with the phone's own text size at 130%.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const VV = fs.readFileSync(path.join(__dirname, '..', 'js-core.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
const seed = eval('(' + fs.readFileSync(path.join(__dirname, 'smoke.js'), 'utf8').match(/function seed[\s\S]*?\n}\n/)[0] + ')');
const what = process.argv[2] || 'all', one = process.argv.slice(3).map(Number), bad = new Map(), say = (k, at) => { if (!bad.has(k)) { bad.set(k, at); console.log(k + '   [' + at + ']'); } };

/* what runs inside the page: the layer in front, its buttons, and a print of everything that can change */
function lib() {
  const X = window.__x = {}, deep = r => { const o = []; const go = n => { n.querySelectorAll('*').forEach(e => { o.push(e); if (e.shadowRoot) go(e.shadowRoot); }); }; go(r); return o; };
  const root = () => SX.host.shadowRoot, con = () => SX.con && SX.con.host && SX.con.host.shadowRoot, shown = e => { if (!e) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && +s.opacity > .05 && r.top < innerHeight - 2 && r.bottom > 2; };
  X.layer = () => {
    const m = document.querySelector('#mdl .mdl-box'); if (m) return ['modal ' + (m.querySelector('.n,.m,h2') || {}).textContent, m];
    const s = root().querySelector('#sheet'), h = s && s.querySelector('h2'); if (s && s.children.length && shown(s)) return ['sheet ' + (h ? h.textContent.replace(/\d+/g, '#') : s.textContent.slice(0, 20)), s];
    const c = con(); if (c && SX.con.host.classList.contains('off') === false && !SX.con.host.inert && root().querySelector('#phone').classList.contains('cn') && !SX.top) { const cs = c.querySelector('#sheet'), op = c.querySelector('.op'); if (op && cs && shown(cs)) return ['console sheet ' + (cs.querySelector('h2,b') || cs).textContent.slice(0, 24), cs]; return ['console ' + SX.con.S.v + (SX.con.S.tour != null ? ' tour' : ''), c.querySelector('#con') || c]; }
    if (SX.top) return ['page ' + SX.top.id, SX.top.e]; const pal = [...root().querySelector('#phone').children].find(e => e.id === 'edit' && shown(e)); if (pal) return ['edit widgets', pal];
    if (SX.open) return ['open ' + SX.open + (SX.open === 'train' ? ' ' + SX.L().kind : ''), root().querySelector('#' + SX.open)]; return ['home', root().querySelector('#phone')];
  };
  X.name = e => { const d = e.dataset, k = e.id ? '#' + e.id : Object.keys(d).filter(a => !/^(i|rl)$/.test(a)).map(a => a + '=' + d[a]).join(' '); return ((e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 26) + ' {' + k.slice(0, 40) + '}'); };
  X.btns = () => { const L = X.layer()[1]; return [...L.querySelectorAll('button,[role=button],[data-a],[data-do],[data-pg],[data-act]')].filter(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.pointerEvents !== 'none' && !e.disabled && !e.closest('[inert],#keys') && +s.opacity > .05; }); };
  X.kind = e => X.name(e).replace(/\d+/g, '#').replace(/^.*\{/, m => Object.keys(e.dataset).length && !/^(a|do|pg)$/.test('') ? '{' : m).replace(/([:=][\w#]+):.*(\})$/, '$1$2');
  X.hit = (x, y) => { let e = document.elementFromPoint(x, y); while (e && e.shadowRoot) { const f = e.shadowRoot.elementFromPoint(x, y); if (!f || f === e) break; e = f; } return e; };
  const up = e => e.parentNode && e.parentNode.host ? e.parentNode.host : e.parentElement; X.in = (a, b) => { for (let e = a; e; e = up(e)) if (e === b) return true; return false; };
  X.scroller = e => { for (let p = up(e); p; p = up(p)) { const s = getComputedStyle(p); if (/auto|scroll/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 1) return p; } return null; };
  X.show = e => { const s = X.scroller(e); if (s) { const r = e.getBoundingClientRect(), q = s.getBoundingClientRect(); s.scrollTop += r.top - q.top - q.height / 2 + r.height / 2; } for (let p = up(e); p; p = up(p)) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth + 1) { const r = e.getBoundingClientRect(), q = p.getBoundingClientRect(); p.scrollLeft += r.left - q.left - q.width / 2 + r.width / 2; break; } };
  X.print = () => { const clean = h => h.replace(/style="[^"]*"/g, m => /width|height|background|flex/.test(m) ? m : '').replace(/<canvas[^>]*>/g, '').replace(/\.\d+/g, ''); const o = [clean(root().innerHTML), con() ? clean(con().innerHTML) : '', document.querySelector('#mdl') ? 'm' : '', SX.top && SX.top.id, SX.open, JSON.stringify([...root().querySelectorAll('input')].map(i => i.value + i.checked)), [...root().querySelectorAll('.pb,.ks,.sg,#sheet')].map(e => Math.round(e.scrollTop)).join()]; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!/usage|seenVer|sync/.test(k)) o.push(k + localStorage[k]); } return o.join('|'); };
  X.pick = (n, i) => X.btns().filter(e => X.name(e) === n)[i || 0];
  X.fit = () => {
    const [nm, L] = X.layer(), o = [], W = innerWidth, H = innerHeight, svg = e => e.closest('svg');
    if (document.documentElement.scrollWidth > W + 1) o.push('WIDE the page itself');
    const sc = [L, ...L.querySelectorAll('*')].filter(e => { const s = getComputedStyle(e); return /auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 8 && e.clientHeight > 40; });
    sc.forEach(s => { const r = s.getBoundingClientRect(), top0 = s.scrollTop; [0, .5, 1].forEach(f => { s.scrollTop = f * s.scrollHeight; for (let y = Math.max(r.top, 0) + 12; y < Math.min(r.bottom, H) - 8; y += 26) for (const x of [.1, .3, .5, .7, .9]) { const h = X.hit(r.left + r.width * x, y); if (!h || !X.in(h, s)) continue; for (let e = h; e && e !== s; e = up(e)) { const t = getComputedStyle(e).touchAction; if (/none|pan-x$/.test(t) && !/pan-y/.test(t)) { o.push('STUCK ' + (e.id || e.className || e.tagName) + ' in ' + (s.id || s.className)); break; } } } }); s.scrollTop = top0; });
    const vis = e => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && +s.opacity > .05; }, boxes = [], tw = document.createTreeWalker(L, 4); let n;
    while ((n = tw.nextNode())) {
      const e = n.parentElement; if (!n.data.trim() || svg(e) || !e.getClientRects().length || !vis(e) || /STYLE|OPTION/.test(e.tagName) || e.closest('[aria-hidden=true],[inert]')) continue; let hid = 0; for (let p = e; p && p !== L; p = p.parentElement) if (!vis(p)) hid = 1; if (hid) continue;
      const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (!r.width) continue; const t = n.data.trim().slice(0, 24);
      let side = 0; for (let p = e; p && p !== L.parentElement; p = p.parentElement) { const s = getComputedStyle(p), q = p.getBoundingClientRect(); if (/auto|scroll/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 1) { side = 1; break; } if (/hidden|clip/.test(s.overflowX) && r.right > q.right + 2 && r.left < q.right && p !== L) { if (s.textOverflow === 'ellipsis') side = 1; else o.push('CUT ' + t); break; } if (/hidden|clip/.test(s.overflowY) && !/auto|scroll/.test(s.overflowY) && p !== L && q.height > 4 && r.bottom > q.bottom + 3 && r.top < q.bottom - 3) { o.push('CUT below ' + t); break; } }
      if (!side && (r.right > W + 1 || r.left < -1)) o.push('WIDE ' + t); if (parseFloat(getComputedStyle(e).fontSize) < 12) o.push('SMALL text ' + t); if (r.top < H && r.bottom > 0) boxes.push([r, t, e]);
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const [a, s, e] = boxes[i], [b, t, f] = boxes[j], x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (x > 3 && y > Math.min(a.height, b.height) * .45 && !e.contains(f) && !f.contains(e)) { const h = X.hit((Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2, (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2); if (h && !e.closest('.fd2') !== !f.closest('.fd2')) continue; if (h && (X.in(e, h) || X.in(h, e) || X.in(f, h) || X.in(h, f))) o.push('OVERLAP ' + s + ' / ' + t); } }
    X.btns().forEach(e => { if (nm === 'home' && (e.closest('.slab') || e.closest('#sheet,#edit,.pg')) || nm.startsWith('open') && e.classList.contains('slab')) return; const k = X.name(e); X.show(e); const r = e.getBoundingClientRect(); if (r.width < 32 || r.height < 32) o.push(`SMALL button ${Math.round(r.width)}x${Math.round(r.height)} ${k}`);
      const y = Math.min(H - 1, Math.max(1, r.top + r.height / 2)), x = r.left + r.width / 2; if (r.top + r.height / 2 > H || r.top + r.height / 2 < 0 || x < 0 || x > W) { o.push('COVERED out of reach ' + k); return; } const h = X.hit(x, y); if (h && !X.in(h, e) && !X.in(e, h)) o.push('COVERED ' + k + ' by ' + (h.id || h.className || h.tagName)); });
    return [nm, [...new Set(o)]];
  };
}
const args = () => { const s = (sessions[sessions.length - 1] || {}).id, n = DAYS[0].exercises[0].name, A = { ex: n, ses: s, edits: s, wo: DAYS[0].key, pday: '0', addx: 'today', mex: 'Quads', supp: '0', fooded: 'f1' }; return Object.keys(SX.PG).map(k => k + (A[k] ? ':' + A[k] : '')); };
/* where a walk starts: home, each slab open, a workout under way, resting, on each kind of equipment, every page, every view of the console */
const starts = pages => ['home', 'train', 'food', 'live', 'rest', 'done', 'edit', 'kind:bar', 'kind:bell', 'kind:body', 'kind:stack', ...pages.map(p => 'pg:' + p), ...['root', 'where', 'plan', 'time', 'body', 'mea', 'goal', 'write', 'build', 'heart'].map(v => 'con:' + v)];
async function begin(p, s) {
  await p.goto('http://localhost:8123/index.html'); await p.waitForFunction(() => typeof SX === 'object' && SX.ready, null, { timeout: 8000 }); await p.waitForTimeout(350);
  await p.evaluate(async s => {
    const T = n => new Promise(r => setTimeout(r, n)), [k, a] = [s.split(':')[0], s.slice(s.indexOf(':') + 1)], log = () => SX.$('#log') ? SX.$('#log').click() : 0;
    if (/^(train|live|rest|done|kind)$/.test(k)) { SX.show('train'); await T(700); }
    if (k === 'kind') { const l = SX.L(); settings.exKind = Object.assign({}, settings.exKind, { [l.id]: a }); saveSettings(); SX.sync(); SX.drawEx(); SX.loadSet(true); render(); await T(700); }
    if (/^(live|rest)$/.test(k)) { startPicked(SX.dayK); await T(300); render(); await T(300); if (k === 'rest') { act('done', { dataset: { i: 0, j: 0 }, closest: () => null, classList: { toggle() {}, contains: () => false }, setAttribute() {} }); await T(400); SX.$('#toast').classList.remove('on'); await T(250); } }
    if (k === 'food') { SX.show('food'); await T(700); } if (k === 'edit') { SX.$('#ed').click(); await T(800); }
    if (k === 'pg') { const S = SX.S, id = a.split(':')[0]; if (id === 'check') S.chk = { k: todayKey(), m: 'l', msg: 'Test', l: [{ name: 'Rice', src: 'Food list', p: 4, kcal: 200 }, { name: 'Stew', src: '' }] }; if (id === 'nocode') S.bc = '123456'; if (id === 'fix') SX.fixToday('my knee hurts and I slept badly', 1); else SX.go(a); await T(650); }
    if (k === 'con') { SX.con.open(a === 'mea' ? 'body' : a); await T(1100); if (a === 'mea') SX.con.act('mea', 'waist'); await T(200); }
  }, s);
}
async function ctx(b, w, h, scale, text, fresh) {
  const c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: true, isMobile: true, acceptDownloads: true }), p = await c.newPage(); p.setDefaultTimeout(6000); p.w = w; p.h = h;
  p.on('pageerror', e => say('ERROR ' + e.message, p.at + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ').replace(/http:\/\/localhost:8123\//g, ''))); p.on('dialog', d => { p.ev++; d.dismiss(); }); p.on('filechooser', () => { p.ev++; }); p.on('download', () => { p.ev++; }); c.on('page', q => { if (q !== p) { p.ev++; q.close().catch(() => {}); } });
  await c.route(/supabase|googleapis|openfood|aistudio/, r => r.abort());
  if (text > 1) await c.route(/stack(-console)?\.css|index\.html/, async r => { const q = await r.fetch(), t = (await q.text()).replace(/(font-size:|font:[^;}"]*?)([\d.]+)px/g, (m, a, n) => a + n * text + 'px').replace(/max\(([\d.]+)px,/g, (m, n) => `max(${n * text}px,`).replace(/min\(([\d.]+)px,([\d.]+)vw\)/g, (m, a, v) => `min(${a}px,${v * text}vw)`); await r.fulfill({ response: q, body: t }); });
  await p.addInitScript(`${lib}; lib(); { localStorage.clear(); ${seed('dark')}; const s = JSON.parse(localStorage.getItem('mx.settings')), g = [{ d: 'steps', s: 'ring', c: 2 }, { d: 'energy', s: 'ring', c: 0 }, { d: 'sleep', s: 'bar', c: 1 }, { d: 'weight', s: 'num', c: 3 }]; s.look = 'stack'; s.conMet = 1; s.scale = ${scale}; s.supps = [{ id: 'c', name: 'Creatine', dose: '5 g' }, { id: 'v', name: 'Vitamin D', dose: '1 capsule' }]; s.rec = { vals: { calories: 2400, protein: 150, carbs: 250, fat: 70, fiber: 30, steps: 9000, sleep: 8 }, why: '', note: '' }; localStorage.setItem('mx.settings', JSON.stringify(s)); localStorage.setItem('mx.seenVer', '${VV}'); const f = JSON.parse(localStorage.getItem('mx.food') || '{}'), d = new Date(), k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); f[k] = [{ id: 'f1', t: Date.now(), m: 'l', name: 'Chicken with rice and vegetables', p: 40, kcal: 300, c: 1, f: 6, fi: 0 }]; localStorage.setItem('mx.food', JSON.stringify(f)); } ${fresh ? "for (const k of ['daily', 'food', 'sessions']) localStorage.removeItem('mx.' + k); localStorage.setItem('mx.settings', '{}');" : ''} { const L = Date.prototype.toLocaleDateString; Date.prototype.toLocaleDateString = function (l, o) { return o && o.weekday === 'long' && Object.keys(o).length === 1 ? 'Wednesday' : L.call(this, l, o); }; }`);
  return p;
}
const SKIP = /logout|wipe|Yes, delete|Log out|upnow|update|do=yes/i;
async function taps(b, only) {
  const p0 = await ctx(b, 360, 640, .9, 1); p0.at = 'start'; await begin(p0, 'home'); const Q = starts(await p0.evaluate(args)).map(s => [s, []]), seen = new Set(), tapped = new Set(); await p0.context().close(); let n = 0, on = 0;
  const work = async () => {
    const p = await ctx(b, 360, 640, .9, 1), run = async (s, way) => { p.at = s + way.map(x => ' > ' + x[0]).join(''); await begin(p, s); for (const x of way) { await tap(x); } }, tap = async ([k, i]) => { const r = await p.evaluate(([k, i]) => { const e = __x.pick(k, i); if (!e) return null; __x.show(e); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, e.getAttribute('aria-pressed')]; }, [k, i]); if (!r) return null; await p.waitForTimeout(60); let was = await p.evaluate(() => __x.print()), q = 0; for (; q < 12; q++) { await p.waitForTimeout(90); const w = await p.evaluate(() => __x.print()); if (w === was) break; was = w; } if (q > 11) say('RESTLESS ' + k, p.at); p.ev = 0; await p.touchscreen.tap(r[0], r[1]); await p.waitForTimeout(550); const now = await p.evaluate(() => window.__x && typeof SX === 'object' && SX.ready ? __x.print() : 'reload').catch(() => 'reload'); return [was !== now || p.ev > 0, r[2]]; };
    for (;;) {
      const job = Q.shift(); if (!job) { if (!on) break; await p.waitForTimeout(300); continue; } on++;
      try {
        const [s, way] = job; await run(s, way); const nm = await p.evaluate(() => __x.layer()[0]); if (way.length && seen.has(nm)) { on--; continue; } seen.add(nm);
        const list = await p.evaluate(() => { const c = {}, L = __x.layer()[0]; return __x.btns().filter(e => !(L === 'home' && (e.closest('.slab') && !e.classList.contains('slab') || e.closest('#sheet,#edit,.pg,#ideas')) || L.startsWith('open') && e.classList.contains('slab'))).map(e => { const k = __x.name(e), i = c[k] = (c[k] == null ? -1 : c[k]) + 1; return [k, i, __x.kind(e)]; }); });
        for (const [k, i, kind] of list) {
          const id = nm + '|' + kind + (k.match(/\{(?:a|do|pg)=/) ? '' : k); if (tapped.has(id) || SKIP.test(k)) continue; tapped.add(id); n++; if (p.dirty) { await run(s, way); } p.dirty = 1; const at = p.at; p.at = at + ' > ' + k; const r = await tap([k, i]); p.at = at;
          if (!r) { say('GONE ' + k, at); continue; } if (!r[0] && r[1] !== 'true') say('DEAD ' + k, at); const to = await p.evaluate(() => typeof SX === 'object' && SX.ready ? __x.layer()[0] : '').catch(() => ''); if (to && !seen.has(to) && way.length < 3 && !/^(home|console sheet undefined)/.test(to)) Q.push([s, [...way, [k, i]]]);
        }
      } catch (e) { say('STOPPED ' + e.message.split('\n')[0], p.at); }
      p.dirty = 1; on--;
    }
  };
  await Promise.all(Array.from({ length: 6 }, work)); console.log(`${n} buttons tapped on ${seen.size} screens: ${[...seen].join(', ')}`);
}
async function fit(b, w, h, scale, text, fresh, part, of) {
  const p = await ctx(b, w, h, scale, text, fresh), tag = `${w}x${h} size ${scale} text ${text}${fresh ? ' new user' : ''}`; p.at = tag; await begin(p, 'home');
  for (const s of starts(await p.evaluate(args)).filter((q, i) => i % of === part)) {
    p.at = tag + ' ' + s;
    try {
      await begin(p, s); if (process.env.SHOT) await p.screenshot({ path: `/tmp/fit_${w}_${text}_${s.replace(/\W+/g, '_').slice(0, 24)}.png` }); const [nm, l] = await p.evaluate(() => __x.fit()); l.forEach(x => say(x + ' <' + nm + '>', tag));
      const f = await p.evaluate(() => { const L = __x.layer()[1], l = [...L.querySelectorAll('input,textarea')].filter(e => !/checkbox|file|range|hidden/.test(e.type) && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.slab:not(.is-open)')); return l.map((e, i) => { e.dataset.tt = i; return i; }); });
      for (const i of [f[0], f[f.length - 1]].filter((x, j, a) => x != null && a.indexOf(x) === j)) {
        const r = await p.evaluate(i => { const e = [...__x.layer()[1].querySelectorAll('[data-tt]')].find(q => +q.dataset.tt === i); if (!e) return null; __x.show(e); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, e.getAttribute('aria-label') || e.id || e.name || e.placeholder]; }, i); if (!r) continue;
        await p.touchscreen.tap(r[0], r[1]); await p.waitForTimeout(150); await p.setViewportSize({ width: w, height: h - 300 }); await p.waitForTimeout(600);
        const v = await p.evaluate(() => { let a = document.activeElement; while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement; if (!a || !/INPUT|TEXTAREA/.test(a.tagName)) return 'no focus'; const r = a.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) return `at ${Math.round(r.top)} to ${Math.round(r.bottom)} of ${innerHeight}`; const q = __x.hit(r.left + r.width / 2, r.top + r.height / 2); return q === a || __x.in(q, a) || __x.in(a, q) ? '' : 'under ' + (q && (q.id || q.className)); });
        if (v) say(`KEYBOARD ${r[2]} ${v} <${nm}>`, tag); await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(200);
      }
    } catch (e) { say('STOPPED ' + e.message.split('\n')[0], p.at); }
  }
  await p.context().close();
}
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  if (what !== 'taps') { const l = one.length ? [one] : [[320, 568, .9, 1], [360, 640, 1, 1], [412, 915, .9, 1], [384, 800, .9, 1.3], [360, 740, .9, 1, 1]]; const of = l.length > 1 ? 1 : 4; await Promise.all(l.flatMap(x => Array.from({ length: of }, (_, i) => fit(b, x[0], x[1], x[2], x[3], x[4], i, of)))); }
  if (what !== 'fit') await taps(b);
  await b.close(); console.log(bad.size ? bad.size + ' findings' : 'OK, nothing found', '| version', VV); process.exit(bad.size ? 1 : 0);
})();
