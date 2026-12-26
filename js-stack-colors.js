/* Stack, colors: one color for the whole app, or one for each page. Kept in settings.sxc:
   {all, home, train, food, body, week: hex, s: {all or a page: 'dark' | 'deep' | 'full'}}. Nothing picked: the usual colors.
   theme(id) turns the pick into what a page needs: a, b, k (rings), h (accent), tx (text), light (dark text on a full color). */
SX.parts.push(() => {
const { $, $$, phone, mix, buzz, root, el } = SX, IDP = ['home', 'train', 'food', 'body', 'week'], NAMES = { all: 'Whole app', home: 'Home', train: 'Train', food: 'Food', body: 'Body', week: 'Weeks' };
const INK = '#161513', NIGHT = '#0c0c0b', cfg = () => settings.sxc || {}, hueOf = id => cfg()[id] || cfg().all || null, HX = /^#[0-9a-f]{6}$/i;
const strOf = id => { const s = cfg().s || {}, v = s[id] || s.all || 'deep'; return id === 'home' && v === 'full' ? 'deep' : v; };
/* one color for everything still needs edges between the pages: each one is a shade of it */
const STEP = { home: -.17, train: .07, food: 0, body: -.07, week: -.13 }, DEEPER = { train: 0, food: .1, body: .2, week: .3, home: 0 };
const cr = (a, b) => { const x = SX.lumOf(a), y = SX.lumOf(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
let memo = {}, memoK = '';
const theme = SX.theme = id => {
  if (id === 'pg' || id === 'you') id = 'home'; const key = JSON.stringify(cfg()); if (key !== memoK) { memo = {}; memoK = key; } if (id in memo) return memo[id];
  const h = hueOf(id); if (!h || !HX.test(h)) return memo[id] = null; const s = strOf(id), uni = !cfg()[id];
  if (s === 'full') { let a = uni ? mix(h, '#000000', DEEPER[id]) : h; const light = cr(INK, a) > cr('#ffffff', a); while (light && cr(INK, a) < 4.8) a = mix(a, '#ffffff', .06); while (!light && cr('#ffffff', a) < 4.8) a = mix(a, '#000000', .06); return memo[id] = { a, b: mix(a, light ? '#ffffff' : '#000000', light ? .28 : .16), k: mix(a, light ? '#ffffff' : '#000000', light ? .6 : .4), h: light ? INK : '#ffffff', on: light ? '#ffffff' : INK, tx: light ? INK : '#ffffff', light, full: 1 }; }
  let p = s === 'dark' ? .11 + (uni ? STEP[id] * .35 : 0) : id === 'home' ? .17 : .34 + (uni ? STEP[id] : 0), h2 = h; const step = s === 'dark' ? .1 : .13; while (p > .05 && cr('#ffffff', mix(NIGHT, h, p + step)) < 5) p -= .02; while (cr(INK, h2) < 5 || cr(h2, mix(NIGHT, h, p)) < 3.1) h2 = mix(h2, '#ffffff', .1);
  return memo[id] = { a: mix(NIGHT, h, p), b: mix(NIGHT, h, p + step), k: mix(NIGHT, h, Math.min(.8, p + .3)), h: h2, on: INK, tx: '#ffffff', light: false };
};
const put = (e, o) => { for (const k in o) if (o[k] == null) e.style.removeProperty(k); else e.style.setProperty(k, o[k]); };
const V0 = ['--tx', '--wc', '--line', '--dn', '--dt', '--lf', '--lt', '--lb', '--lu', '--sb', '--pf', '--pf2', '--pt', '--off', '--cobalt', '--ice', '--act', '--night', '--navy', '--violet', '--pn', 'color', 'background'], none = () => Object.fromEntries(V0.map(k => [k, null]));
function vars(id) {
  const t = theme(id); if (!t) return none(); const d = (n, m = n) => mix(t.a, '#000000', t.light ? n : m);
  return Object.assign(none(), { background: t.a, color: t.tx, '--tx': t.tx, '--wc': t.h, '--line': t.h, '--dn': t.h, '--dt': t.on, '--lf': t.h, '--lt': t.on, '--lb': d(.16, .42), '--lu': t.tx, '--sb': d(.13, .38), '--pf': d(.15, .42), '--pf2': d(.24, .3), '--pt': t.tx, '--off': d(.22, .45), '--cobalt': t.a, '--ice': t.h, '--act': t.h, '--night': t.full ? INK : NIGHT, '--pn': '#ffffff' });
}
/* writes the colors on the page. Cheap, and does nothing when nothing changed */
let was = '';
SX.tint = force => {
  const key = JSON.stringify([cfg(), SX.wc0()]); if (key === was && !force) return; was = key;
  ['train', 'food', 'body', 'week'].forEach(id => { const e = el[id], t = theme(id); put(e, vars(id)); e.dataset.t = t ? t.light ? 'l' : 'd' : ''; });
  const h = theme('home'); phone.style.background = h ? h.a : ''; ['#top', '#w', '#edit', '#ideas'].forEach(q => put($(q), { '--navy': h ? mix(h.a, '#ffffff', .1) : null, '--night': h ? h.a : null })); const v = $('#veil'); if (v) v.style.background = h ? mix(h.a, '#000000', .3) + 'f5' : '';
  if (SX.pgTint) SX.pgTint(); for (const k in SX.FD) { SX.FD[k].cold = 0; SX.FD[k].poke(1); }
};
/* a page over the slabs: a full color uses the dark-text set that Food has, everything else the light-text one */
SX.pgLook = (e, f) => { const t = theme(f); e.className = e.className.replace(/\bf-\w+/, 'f-' + (!t ? f : t.light ? 'food' : f === 'food' ? 'body' : f)); put(e, { '--ps': t && t.a, '--ac': t && t.h, '--w': t && t.tx, '--wc': t && t.h, '--pga': t && t.a, '--on': t && (t.light ? '#ffffff' : INK) }); };

/* ---------- the panel: pick a page, pick a color, see it at once ---------- */
const pan = document.createElement('section'); pan.id = 'cols'; pan.setAttribute('aria-label', 'Colors'); $('#sheet').before(pan); let sel = 'all';
const LEVEL = [['dark', 'Dark'], ['deep', 'Deep'], ['full', 'Full']];
function draw() {
  const c = cfg(), x = pan.querySelector('.sl'), y = x ? x.scrollLeft : 0, now = sel === 'all' ? c.all : c[sel] || c.all, own = sel === 'train' && !hueOf('train') ? SX.wc0() : null, chip = id => { const t = id === 'all' ? c.all && { a: c.all, tx: SX.lumOf(c.all) > .2 ? INK : '#fff' } : theme(id), d = { all: '#e3e0d8', home: '#0d0d0c', train: '#171614', food: '#f1eee6', body: '#33302c', week: '#24221f' }[id], a = t ? t.a : d; return `<button data-p="${id}" aria-pressed="${id === sel}" style="background:${a};color:${t ? t.tx : SX.lumOf(a) > .2 ? INK : '#ffffff'}">${NAMES[id]}</button>`; };
  const lv = (c.s || {})[sel] || (c.s || {}).all || 'deep', any = now && !SX.HUES.some(q => q[1] === now);
  pan.innerHTML = `<div class="hd"><b>Colors</b><button data-p="mix" class="g">Surprise me</button><button data-p="off">Done</button></div><div class="sl hcp">${['all', ...IDP].map(chip).join('')}</div>
  <div class="hcg">${SX.HUES.map(([n, h]) => `<button data-h="${h}" aria-label="${n}" aria-pressed="${h === now}" class="${h === now ? 'on' : ''}" style="--c:${h}"></button>`).join('')}<label class="${any ? 'on' : ''}" style="--c:${any ? now : 'transparent'}"><input type="color" value="${now || '#ff8a4c'}" aria-label="Any other color"><span>${any ? '' : 'Any'}</span></label></div>
  <div class="hlr"><div class="hlv" role="group" aria-label="How strong">${LEVEL.filter(l => sel !== 'home' || l[0] !== 'full').map(([k, n]) => `<button data-l="${k}" aria-pressed="${!!now && k === (sel === 'home' ? strOf('home') : lv)}" ${now ? '' : 'disabled'}>${n}</button>`).join('')}</div><button data-p="orig" class="or">Original</button></div>${sel === 'train' ? `<p>${own ? 'Now each workout has its own color. Pick one here to use it for all of them.' : 'Used for every workout. Original brings their own colors back.'}</p>` : ''}`;
  pan.querySelector('.sl').scrollLeft = y;
}
const save = c => { settings.sxc = c; saveSettings(); was = ''; SX.repaint(); draw(); buzz(10); };
const pick = h => { const c = { ...cfg(), s: { ...cfg().s } }; if (sel === 'all') { IDP.forEach(k => { delete c[k]; delete c.s[k]; }); c.all = h; } else c[sel] = h; save(c); };
SX.colorsOn = () => { sel = 'all'; phone.classList.add('pal'); SX.arrange(); draw(); SX.guard(); };
const off = SX.colorsOff = () => { phone.classList.remove('pal'); SX.arrange(); SX.guard(); };
pan.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const d = b.dataset, c = { ...cfg(), s: { ...cfg().s } };
  if (d.h) return pick(d.h); if (d.l) { if (sel === 'all') c.s = { all: d.l }; else c.s[sel] = d.l; return save(c); }
  if (d.p === 'off') return off(); if (d.p === 'orig') { if (sel === 'all') return save({}); delete c[sel]; delete c.s[sel]; return save(c); }
  if (d.p === 'mix') { const l = SX.HUES.map(q => q[1]).sort(() => Math.random() - .5); delete c.all; IDP.forEach((k, i) => { c[k] = l[i]; delete c.s[k]; }); return save(c); }
  sel = d.p; buzz(8); if (IDP.includes(sel)) { SX.allOff(); if (sel === 'home') { if (SX.isOpen()) SX.shut(); } else SX.show(sel); } draw();
});
pan.addEventListener('input', e => { if (e.target.type === 'color') { clearTimeout(pan.t); pan.t = setTimeout(() => pick(e.target.value), 120); } });
['pointerdown', 'wheel'].forEach(n => pan.addEventListener(n, e => e.stopPropagation(), { passive: true }));
if (USER && USER.owner) { $('#ed').insertAdjacentHTML('beforebegin', '<button id="palb" aria-label="Colors"><svg viewBox="0 0 24 24"><path d="M12 3.5c3.4 4 5.6 6.700 5.600 10a5.600 5.600 0 0 1-11.200 0c0-3.300 2.200-6 5.600-10z"/></svg></button>'); $('#palb').onclick = () => phone.classList.contains('pal') ? off() : SX.colorsOn(); }
});
