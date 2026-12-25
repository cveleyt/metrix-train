/* Sample only. Loaded first: private storage and a movable clock, so nothing leaves the page or touches the real app. */
{
  const mem = {}, st = { getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }, clear() { for (const k in mem) delete mem[k]; }, key: i => Object.keys(mem)[i], get length() { return Object.keys(mem).length; } };
  Object.defineProperty(window, 'localStorage', { value: st, configurable: true });
  const RD = Date; window.CLK = 0;
  window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + CLK); } static now() { return RD.now() + CLK; } };
  window.setClock = h => { const d = new RD(2026, 11, 25, Math.floor(h), Math.round(h % 1 * 60)); CLK = +d - RD.now(); };
  setClock(8); const D = window.SAMPLE, js = (k, v) => st.setItem('mx.' + k, JSON.stringify(v)), ps = {}, nm = {};
  PROGRAM.days.forEach(d => d.exercises.forEach((e, n) => { nm[d.key + '|' + e.name] = d.key + '-' + n; }));
  D.sessions.forEach(s => s.exercises.forEach(e => { ps[e.name] = { ps: !!e.ps, bar: 0 }; e.slotId = nm[s.dayKey + '|' + e.name] || null; }));
  D.sessions.forEach(s => { s.name = PROGRAM.days.find(d => d.key === s.dayKey).name; });
  D.settings.exOpts = ps; D.settings.look = (location.hash.slice(1) || 'forge'); D.settings.lastBackup = Date.now(); D.settings.sound = false; D.settings.vibrate = false;
  ['settings', 'sessions', 'daily', 'food'].forEach(k => js(k, D[k])); 
  st.setItem('mx.user', 'elie'); st.setItem('mx.auth', ''); st.setItem('mx.pfx', 'mx.');
  try { navigator.serviceWorker; } catch (e) { Object.defineProperty(navigator, 'serviceWorker', { value: { addEventListener() {}, register: () => Promise.reject(e), ready: new Promise(() => {}) } }); }
  window.fetch = () => Promise.reject(new TypeError('off in the sample'));
}
