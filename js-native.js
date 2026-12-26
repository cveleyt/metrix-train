/* MetriX Train: the Android app side (steps and sleep from Health Connect, rest alarm, scanner, share). In a browser NX.on is false and nothing here runs. The native half is apk/. Classic script, shares one global scope with the other app files. Load order matters. */
'use strict';
const NX = (() => {
  const C = window.Capacitor, on = !!(C && C.isNativePlatform && C.isNativePlatform() && C.nativePromise);
  const call = (m, o) => C.nativePromise('MetriX', m, o || {});
  const N = { on, st: null };   // st: what Android allows right now {version, health, steps, sleep, alarm}
  const mem = () => { try { return JSON.parse(localStorage.getItem('mx.nx')) || {}; } catch (e) { return {}; } };
  const keep = o => { try { localStorage.setItem('mx.nx', JSON.stringify(Object.assign(mem(), o))); } catch (e) {} };   // this phone only, never synced
  if (on) {
    document.documentElement.classList.add('nx');
    try { if (!localStorage.getItem('mx.seenVer') && !localStorage.getItem('mx.fromVer')) localStorage.setItem('mx.seenVer', VERSION); } catch (e) {}   // a new install has no old version to compare with
  }

  /* status bar icons: light on dark looks, dark on the light theme */
  N.bars = light => { if (on) C.nativePromise('SystemBars', 'setStyle', { style: light ? 'LIGHT' : 'DARK' }).catch(() => {}); };

  /* rest alarm: runs on every save of the timer, sends only real changes */
  let sent = 'x';
  N.rest = () => {
    if (!on) return;
    const t = timer && timer.state === 'run' && timer.start ? timer : null, base = t ? t.start - (t.acc || 0) * 1000 : 0;
    const o = t ? Object.assign({ minAt: Math.round(base + t.min * 1000), maxAt: 0, next: String(t.next || ''), sound: !!settings.sound, vibrate: !!settings.vibrate }, restNext()) : { minAt: 0 };
    const k = JSON.stringify(o); if (k === sent) return;
    sent = k; call('rest', o).catch(e => { sent = 'x'; logErr('rest alarm: ' + (e && e.message), 'js-native.js'); });
  };
  /* The phone alarm already rang when the app was closed or the screen was off. */
  N.rang = left => on && !!(N.st && N.st.alarm) && (document.hidden || (timer && tel(timer) - timer.min + left > 3));
  /* t: milliseconds starting with a pause, a: strength 0 to 255 for each. For looks that want more than on and off. Needs app 1.1.0, falls back to the page. */
  N.buzz = (t, a) => { if (!settings.vibrate) return; if (on) call('vibrate', { t, a }).catch(() => buzz(t.slice(1))); else buzz(t.slice(1)); };
  N.awake = v => { if (on && N.awk !== v) { N.awk = v; call('awake', { on: v }).catch(() => {}); } };

  /* steps and sleep. Health Connect always wins. A typed number stays only on a day Health Connect has nothing for. as and al mark numbers that came from here. */
  const put = (k, f, a, v) => {
    const d = daily[k] || {}; if (d[f] === v && d[a] === v) return false;
    daily[k] = Object.assign(d, { [f]: v, [a]: v }); return true;
  };
  const fill = r => {
    let ch = false;
    Object.keys(r.steps || {}).forEach(k => { if (put(k, 'steps', 'as', Math.round(r.steps[k]))) ch = true; });
    Object.keys(r.sleep || {}).forEach(k => { if (put(k, 'sleep', 'al', rnd(r.sleep[k] / 60))) ch = true; });
    return ch;
  };
  /* runs before every save of the days, so a tap cannot replace a number from Health Connect */
  N.hold = () => { if (on && N.last && !N.last.err && N.st && fill({ steps: N.st.steps ? N.last.steps : {}, sleep: N.st.sleep ? N.last.sleep : {} })) toast('This number comes from Health Connect'); };
  let pulling = false, told = false;
  N.pull = async () => {
    if (!on || !USER || !isAuthed() || pulling || !N.st || !(N.st.steps || N.st.sleep)) return;
    pulling = true;
    try {
      // Health Connect refuses for a moment while the app is still coming to the front, so ask a second time
      const ask = () => call('health', { days: 7 }), r = await ask().catch(() => new Promise(res => setTimeout(res, 2500)).then(ask)); let ch = false;
      const n = [r.steps, r.sleep].map(o => Object.keys(o || {}).length); N.last = { at: Date.now(), steps: r.steps || {}, sleep: r.sleep || {}, apps: r.apps || '', by: r.by || {} };
      if (!told && !(n[0] && n[1])) { told = true; logErr('health found steps ' + n[0] + ' days, sleep ' + n[1] + ' days' + (r.apps ? ', ' + r.apps : '') + ', apk ' + N.st.version + (N.st.sdk ? ', android ' + N.st.sdk + (N.st.live ? ', live' : '') : ''), 'js-native.js'); }   // counts only, so a missing number can be traced
      ch = fill(r);
      if (ch) { saveDaily(); if (view.name !== 'workout') window.mxReloadData(); }
    } catch (e) { N.last = { at: Date.now(), err: true }; logErr('health: ' + (e && e.message), 'js-native.js'); }
    pulling = false;
  };
  N.refresh = async () => { if (!on) return; try { N.st = await call('status'); } catch (e) { return; } await N.pull(); };

  /* permissions */
  N.askHealth = async () => {
    try {
      if (N.st && N.st.steps && N.st.sleep) { await N.pull(); if (!skHere()) sheet(); return; }
      const t = Date.now(); N.st = await call('askHealth');
      if (!(N.st.steps || N.st.sleep) && Date.now() - t < 1200) await call('openSettings', { page: 'health' });   // Android no longer shows the question
    } catch (e) { toast(e && e.message || 'Could not open Health Connect'); }
    await N.pull();
  };
  N.askAlarm = async () => {
    try {
      if (N.st && N.st.alarm) { await call('openSettings', { page: 'alarm' }); return; }
      const t = Date.now(); N.st = await call('askAlarm');
      if (!N.st.alarm && Date.now() - t < 1200) await call('openSettings', { page: 'alarm' });
      sent = 'x'; N.rest();
    } catch (e) { toast('Could not open the settings'); }
  };
  N.setup = async () => { keep({ setup: 1 }); closeModal(); await N.askHealth(); await N.askAlarm(); render(); };
  /* what Health Connect gave for each day */
  const days = () => { const o = kDate(todayKey()); return [0, 1, 2, 3, 4, 5, 6].map(i => dkey(new Date(o.getFullYear(), o.getMonth(), o.getDate() - i, 12).getTime())); };
  const lastTxt = () => { const l = N.last; if (!l) return 'From Health Connect, last 7 days'; if (l.err) return 'Health Connect did not answer'; const a = Object.keys(l.steps).length, b = Object.keys(l.sleep).length; return a || b ? 'Found steps on ' + a + ' and sleep on ' + b + ' of 7 days' : 'Health Connect has no steps or sleep'; };
  const APPS = { 'com.sec.android.app.shealth': 'Samsung Health', 'com.google.android.apps.fitness': 'Google Fit' };
  const appName = p => APPS[p] || (/^com\.android\.healthconnect\.phone/.test(p) || p === 'android' ? 'this phone' : p);
  N.appName = appName; N.code = () => call('scan');
  function sheet() {
    const l = N.last || {}, say = (f, v) => v == null ? 'none' : f === 'steps' ? Math.round(v).toLocaleString() : sleepTxt(v / 60);
    const line = k => `<div class="nx-d"><span>${k === todayKey() ? 'Today' : fd(kDate(k))}</span>${['steps', 'sleep'].map(f => `<b>${say(f, (l[f] || {})[k])}</b>`).join('')}</div>`;
    const by = Object.keys(l.by || {}).map(p => esc(appName(p)) + ' ' + Math.round(l.by[p]).toLocaleString()).join(', ');
    showModal(`<div class="m" style="color:var(--acct)">HEALTH CONNECT</div><div class="n" style="font-size:2.125rem;margin:8px 0;text-transform:uppercase">What it gave</div>${l.err ? '<p>Health Connect did not answer. Close this and try again.</p>' : `<div class="nx-d m"><span>DAY</span><span>STEPS</span><span>SLEEP</span></div>${days().map(line).join('')}`}
      ${by ? `<p style="margin-top:12px">Steps today by app: ${by}.</p>` : ''}
      ${l.err ? '' : `<p style="margin-top:12px">${Object.keys(l.steps || {}).length ? '' : 'No steps were shared with Health Connect. In Samsung Health open Settings, Health Connect, App permissions, Samsung Health, and allow Steps and Sleep. '}These fill in by themselves. On a day with none, the number you type stays.</p>`}
      <button class="btn ghost" style="margin-top:8px" data-act="nx-open">Open Health Connect</button>`);
  }
  /* a newer Android app: a row in Me and one message per version. Raise APK with every new download/MetriX.apk */
  const APK = '1.2.0', APKURL = 'https://github.com/cveleyt/metrix-train/raw/main/download/MetriX.apk';
  N.newApk = () => on && N.st && N.st.version && vnum(APK) > vnum(N.st.version) ? APK : '';
  N.getApk = () => { closeModal(); location.href = APKURL; };   // another site, so Android opens it in the browser, which can download
  N.tellApk = () => {
    const v = N.newApk(); if (!v || mem().apk === v || !USER || !isAuthed() || active || $('#mdl')) return;
    keep({ apk: v });
    showModal(`<div class="m" style="color:var(--acct)">PHONE APP</div><div class="n" style="font-size:2.125rem;margin:8px 0;text-transform:uppercase">New Android app</div><p>Version ${v} is ready. You have ${esc(N.st.version)}. Download it, open the file and tap Install. Your data stays.</p><button class="btn" data-act="nx-apk">Download</button><button class="btn ghost" style="margin-top:8px" data-act="mdl-close">Later</button><p style="margin:10px 0 0"><small>It also stays in Me, under Phone app.</small></p>`);
  };
  N.open = () => call('openSettings', { page: 'health' }).catch(() => toast('Could not open Health Connect'));
  const row = (l, s, act, ok) => `<button class="li" data-act="${act}"><span><b>${l}</b><br><small class="dim">${s}</small></span><span><span class="otg${ok ? ' fill' : ''}">${ok ? 'ON' : 'TURN ON'}</span>${CHEV}</span></button>`;
  N.rows = () => {
    if (!on) return '';
    const s = N.st || {}, part = !!s.steps !== !!s.sleep;
    const nv = N.newApk();
    return grp('PHONE APP', (nv ? `<button class="li" data-act="nx-apk"><span><b>New Android app ${nv}</b><br><small class="dim">You have ${esc(s.version)}</small></span><span><span class="otg">DOWNLOAD</span>${CHEV}</span></button>` : '') + (s.health === false ? '<div class="li"><span><b>Steps and sleep</b><br><small class="dim">Health Connect is not on this phone</small></span></div>'
      : row('Steps and sleep', part ? 'Only ' + (s.steps ? 'steps are' : 'sleep is') + ' allowed' : s.steps ? lastTxt() : 'From Health Connect, last 7 days', 'nx-health', s.steps && s.sleep))
      + row('Rest alarm', 'On the lock screen', 'nx-alarm', s.alarm));
  };

  /* files and barcode */
  N.share = async (blob, name, mime) => {
    try {
      const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(blob); });
      await call('share', { name, mime, data });
    } catch (e) { toast('Could not share the file'); logErr('share: ' + (e && e.message), 'js-native.js'); }
  };
  N.scan = async () => {
    try { const r = await call('scan'); if (!$('#sc-num')) return; if (r.code) { buzz(40); lookupCode(r.code); } else scMsg('Type the number under the barcode.'); }
    catch (e) { scMsg('The scanner could not open. Type the number under the barcode.'); }
  };

  N.boot = async () => {
    if (!on) return;
    N.rest();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) N.refresh(); });
    setInterval(() => { if (!document.hidden) N.pull(); }, 600000);
    await N.refresh();
    if (view.name === 'me') render();
    if (USER && isAuthed() && !mem().setup && !active && !$('#mdl')) showModal(`<div class="m" style="color:var(--acct)">PHONE APP</div><div class="n" style="font-size:2.125rem;margin:8px 0;text-transform:uppercase">Two permissions</div><p>Steps and sleep fill in by themselves from Health Connect. MetriX only reads them. You only type a number on a day Health Connect has none.</p><p>The rest timer shows on your lock screen and rings when it is time for the next set.</p><div class="mrow"><button class="btn ghost" data-act="nx-later">Not now</button><button class="btn" data-act="nx-setup">Allow</button></div>`);
    N.tellApk();
  };
  N.later = () => { keep({ setup: 1 }); closeModal(); };
  return N;
})();
