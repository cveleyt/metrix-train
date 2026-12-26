// Two people on one phone: the owner and a tester. Checks the first sign in (choose your own password)
// and that neither ever sees or uploads the other's data. Mock Supabase, the real one is never contacted.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/users-test.js
const { chromium } = require('playwright');
const APP = 'http://localhost:8123/index.html', PK = { sessions: 'id', day_logs: 'day', kv: 'key' };
let bad = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) bad++; };
const E = (name, o) => Object.assign({ name, sets: 3, lo: 10, hi: 10, rest: [90, 120], cue: '' }, o);
const PROG = { id: 'guest1', name: 'Guest plan', data: { weeks: 8, days: [{ key: 'd1', name: 'Day one', blurb: '', exercises: [E('Machine Press'), E('Lat Pulldown')] }, { key: 'd2', name: 'Day two', blurb: '', exercises: [E('Shoulder Press')] }] } };
const acc = { elie: { pw: 'owner-pass', meta: {} }, guest1: { pw: 'temp-pass', meta: {}, prog: PROG }, guest2: { pw: 'temp-pass', meta: {} } }, db = {};
function cloud(m, u, hd, b) {
  const me = (hd.authorization || '').slice(7), t = u.pathname.split('/').pop();
  if (u.pathname === '/auth/v1/token') {
    const n = b.email ? b.email.split('@')[0] : b.refresh_token, a = acc[n];
    if (!a || b.email && a.pw !== b.password) return { s: 400, b: { msg: 'Invalid login credentials' } };
    return { s: 200, b: { access_token: n, refresh_token: n, expires_in: 3600, user: { id: 'uid-' + n, user_metadata: a.meta } } };
  }
  if (u.pathname === '/auth/v1/user' && m === 'PUT') {
    if (b.password === acc[me].pw) return { s: 422, b: { msg: 'New password should be different from the old password.' } };
    acc[me].pw = b.password; Object.assign(acc[me].meta, b.data); return { s: 200, b: {} };
  }
  if (t === 'profiles') return { s: 200, b: [{ display_name: me, program_id: acc[me].prog ? me : 'main' }] };
  if (t === 'programs') return { s: 200, b: acc[me].prog ? [acc[me].prog] : [] };
  const T = ((db[me] = db[me] || {})[t] = db[me][t] || new Map()), pk = PK[t];
  if (m === 'GET') return { s: 200, b: [...T.values()] };
  if (m === 'POST') { b.forEach(r => { if (r.user_id !== 'uid-' + me) ok(false, 'row of ' + r.user_id + ' sent as ' + me); T.set(r[pk], r); }); return { s: 201 }; }
  if (m === 'DELETE') { /\((.+)\)/.exec(u.searchParams.get(pk))[1].split(',').forEach(x => T.delete(x)); return { s: 204 }; }
}
(async () => {
  const br = await chromium.launch(), ctx = await br.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), p = await ctx.newPage();
  p.on('pageerror', e => ok(false, 'page error: ' + e.message));
  await ctx.route('**/*', async r => {
    const q = r.request(), u = new URL(q.url()); if (u.host === 'localhost:8123') return r.continue(); if (!/\.supabase\.co$/.test(u.host)) return r.abort();
    const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h });
    const x = cloud(q.method(), u, q.headers(), q.postData() ? JSON.parse(q.postData()) : null);
    return r.fulfill({ status: x.s, headers: h, contentType: 'application/json', body: x.b ? JSON.stringify(x.b) : '' });
  });
  const form = async (u, pw) => { await p.goto(APP); await p.fill('#lg-u', u); await p.fill('#lg-p', pw); await p.click('#login button[type=submit]'); };
  const sync = async () => { await p.waitForFunction(() => document.readyState === 'complete' && typeof act === 'function' && MXSYNC.has() && !!USER); await p.evaluate(() => MXSYNC.now()); await p.waitForFunction(() => MXSYNC.status().state === 'ok'); };
  const out = () => Promise.all([p.waitForNavigation(), p.evaluate(() => { act('logout', document.body); })]);
  const pick = async (a, b) => { await p.fill('#np-1', a); await p.fill('#np-2', b); await p.click('#newpw button'); };
  const alertHas = t => p.waitForFunction(t => (document.querySelector('[role=alert]') || {}).innerText?.toLowerCase().includes(t), t, { timeout: 5000 }).then(() => true, () => false);
  const put = t => p.evaluate(t => {
    sessions.push({ id: 's' + t, dayKey: DAYS[0].key, name: t, week: 1, startedAt: Date.now() - 9e5, finishedAt: Date.now(), exercises: [] }); saveSessions();
    daily[todayKey()] = { steps: t === 'AAA' ? 1111 : 2222 }; saveDaily(); notes[t] = { note: t }; saveNotes(); settings.mark = t; saveSettings();
  }, t);
  const st = () => p.evaluate(() => ({ mem: JSON.stringify([sessions, daily, food, notes, settings]), days: DAYS.map(d => d.name).join(), guide: SX.PG.guide.h(), name: USER.name }));
  const dump = u => JSON.stringify(Object.values(db[u] || {}).map(t => [...t.values()]));

  await form('guest1', 'temp-pass'); await p.waitForSelector('#newpw'); await pick('first-pass', 'first-pass'); await p.waitForFunction(() => typeof SX === 'object' && SX.ready); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => !/came from/i.test(document.body.innerText)), 'a new tester does not get old release notes'); await sync(); await out();
  await p.evaluate(() => localStorage.clear()); acc.guest1.pw = 'temp-pass'; acc.guest1.meta = {}; delete db.guest1;
  await form('elie', 'owner-pass'); await sync(); ok(true, 'owner signs in as before, no password step'); await put('AAA'); await sync(); await out();
  await form('guest1', 'wrong'); ok(await alertHas('wrong username'), 'wrong password refused');
  await form('guest2', 'temp-pass'); ok(await alertHas('no program'), 'a user without a program is refused');
  await form('guest1', 'temp-pass'); await p.waitForSelector('#newpw');
  await p.screenshot({ path: '/tmp/users_newpw.png' });
  ok(await p.evaluate(() => !localStorage.getItem('mx.cloud') && !MXSYNC.has()), 'nothing is signed in before the new password is saved');
  await p.evaluate(() => MXSYNC.now()); ok(!db.guest1, 'nothing of the owner is uploaded at that step');
  await pick('my-own-pass', 'other-pass'); ok(await alertHas('not the same'), 'two different passwords refused');
  await pick('temp-pass', 'temp-pass'); ok(await alertHas('different from the old'), 'the temporary password cannot be kept');
  await Promise.all([p.waitForNavigation(), pick('my-own-pass', 'my-own-pass')]); await sync();
  let s = await st();
  ok(!/AAA|"steps":1111\b/.test(s.mem), 'tester sees nothing of the owner'); ok(s.days === 'Day one,Day two', 'tester has their own program'); ok(!/knee|groin/i.test(s.guide), 'owner pain notes are not shown');
  await p.evaluate(() => SX.go('timer')); await p.waitForTimeout(600); await p.click('[data-seg=rall][data-v="60"]'); await p.waitForTimeout(200); if (await p.locator('#sheet [data-do=yes]').count()) await p.click('#sheet [data-do=yes]');
  ok(await p.evaluate(() => DAYS.every(d => d.exercises.every(e => e.rest[0] === 60)) && settings.prog.days[1].exercises[0].rest[1] === 90), 'one tap sets the rest of every exercise'); await p.screenshot({ path: '/tmp/users_me.png', fullPage: true });
  await put('BBB'); await sync(); await out();
  await form('guest1', 'temp-pass'); ok(await alertHas('wrong username'), 'temporary password no longer works');
  await form('elie', 'owner-pass'); await sync(); s = await st();
  ok(/AAA/.test(s.mem) && !/BBB|"steps":2222\b/.test(s.mem) && s.days !== 'Day one,Day two', 'owner back: own data and program only ' + (/AAA/.test(s.mem) ? '' : 'OWN DATA MISSING ') + (s.mem.match(/.{0,80}(BBB|"steps":2222\b)/) || [''])[0]); await out();
  await form('guest1', 'my-own-pass'); await sync(); s = await st(); ok(/BBB/.test(s.mem) && !/AAA|"steps":1111\b/.test(s.mem), 'tester back with the new password, no second password step');
  ok(!/BBB|"steps":2222\b/.test(dump('elie')) && !/AAA|"steps":1111\b/.test(dump('guest1')) && !/temp-pass|my-own-pass/.test(JSON.stringify(await p.evaluate(() => ({ ...localStorage })))), 'cloud copies are separate, no password on the phone');
  await br.close(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
