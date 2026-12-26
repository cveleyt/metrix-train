// Two-device sync test: two phones (browser contexts), one account, a mock Supabase in memory.
// The real Supabase is never contacted: every request that is not localhost is mocked or blocked.
// Needs: python3 -m http.server 8123 in repo root. Run: NODE_PATH=$(npm root -g) node tools/sync-test.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const VV = fs.readFileSync(path.join(root, 'js-core.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
const APP = 'http://localhost:8123/index.html', PW = 'test-password', UID = 'user-1';
const TODAY = '2026-11-26', YDAY = '2026-11-25';
let problems = 0, browser;

/* ---------- mock Supabase: just the calls sync.js makes, anything else is an error ---------- */
function mockCloud() {
  const PK = { sessions: 'id', day_logs: 'day', kv: 'key' };
  const db = { sessions: new Map(), day_logs: new Map(), kv: new Map() }, access = new Set(), refresh = new Set();
  let n = 0;
  const issue = () => { const a = 'access-' + (++n), r = 'refresh-' + n; access.add(a); refresh.add(r); return { access_token: a, refresh_token: r, expires_in: 3600, user: { id: UID } }; };
  function handle(method, url, headers, body) {
    const q = url.searchParams, bad = (status, message) => ({ status, body: { message } });
    if (url.pathname === '/auth/v1/token' && method === 'POST') {
      if (q.get('grant_type') === 'password') return body.password === PW ? { status: 200, body: issue() } : bad(400, 'Invalid login credentials');
      if (!refresh.delete(body.refresh_token)) return bad(400, 'Invalid Refresh Token');
      return { status: 200, body: issue() };
    }
    const tb = url.pathname.replace('/rest/v1/', ''), pk = PK[tb];
    if (!pk) return null;
    if (!access.has((headers.authorization || '').replace('Bearer ', ''))) return bad(401, 'JWT expired');
    if (method === 'GET') {
      const cols = q.get('select').split(','), off = +q.get('offset');
      const rows = [...db[tb].values()].sort((a, b) => (a[pk] < b[pk] ? -1 : 1)).slice(off, off + +q.get('limit'));
      return { status: 200, body: rows.map(r => Object.fromEntries(cols.map(c => [c, r[c] === undefined ? null : r[c]]))) };
    }
    if (method === 'POST') {
      if (q.get('on_conflict') !== 'user_id,' + pk || !/merge-duplicates/.test(headers.prefer || '')) return null;
      if (body.some(r => r.user_id !== UID)) return bad(403, 'row level security');
      body.forEach(r => db[tb].set(r[pk], Object.assign({}, db[tb].get(r[pk]), r)));
      return { status: 201 };
    }
    if (method === 'DELETE') {
      const m = /^in\.\((.+)\)$/.exec(q.get(pk) || ''); if (!m) return null;
      m[1].split(',').forEach(id => db[tb].delete(id));
      return { status: 204 };
    }
    return null;
  }
  return { db, handle, expire(t) { access.delete(t.access); refresh.delete(t.refresh); } };
}

/* ---------- a phone ---------- */
/* Its cloud is only reachable inside login and sync(), so the app's own background sync
   cannot change the order a case is testing. */
async function phone(cloud, name) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(), d = { p, name, net: true };
  await ctx.route('**/*', async r => {
    const q = r.request(), url = new URL(q.url());
    if (url.host === 'localhost:8123') return r.continue();
    if (!/\.supabase\.co$/.test(url.host) || !d.net) return r.abort();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
    const res = cloud.handle(q.method(), url, q.headers(), q.postData() ? JSON.parse(q.postData()) : null);
    if (!res) { problems++; console.log('  MOCK HAS NO ANSWER FOR', q.method(), url.pathname + url.search); return r.abort(); }
    return r.fulfill({ status: res.status, headers: cors, contentType: 'application/json', body: res.body ? JSON.stringify(res.body) : '' });
  });
  p.on('pageerror', e => { problems++; console.log('  PAGE ERROR on', name, e.message); });
  await p.clock.install({ time: new Date(2026, 10, 26, 13, 30) });
  await p.addInitScript(v => localStorage.setItem('mx.seenVer', v), VV);
  await p.goto(APP);
  await p.fill('#lg-u', 'elie'); await p.fill('#lg-p', PW);
  await Promise.all([p.waitForNavigation(), p.click('#login button[type=submit]')]);
  await p.waitForFunction(() => typeof SX === 'object' && SX.ready);
  await sync(d);
  return d;
}
const idle = d => d.p.waitForFunction(() => MXSYNC.status().state !== 'syncing');
async function sync(d, want = 'ok') {
  await idle(d); d.net = true;
  await d.p.evaluate(() => MXSYNC.now());
  await idle(d);   // a background sync can start right behind this one, so read the result when both are done
  const st = await d.p.evaluate(() => Object.assign({}, MXSYNC.status())); d.net = false;
  if (st.state !== want) throw new Error(`${d.name}: sync ended as ${st.state} (${st.err}), expected ${want}`);
}
/* Reads storage and checks the app's memory agrees with it. */
const read = d => d.p.evaluate(() => {
  const g = (k, v) => JSON.parse(localStorage.getItem('mx.' + k) || v);
  const o = { daily: g('daily', '{}'), food: g('food', '{}'), sessions: g('sessions', '[]') };
  if (JSON.stringify(o) !== JSON.stringify({ daily, food, sessions })) throw new Error('memory differs from storage');
  return o;
});

/* ---------- what a person does, through the app's own code ---------- */
const setDay = (d, day, f, v) => d.p.evaluate(([day, f, v]) => {   // type steps, sleep or weight; '' clears it
  const i = document.createElement('input'); i.dataset.act = 'daily-in'; i.dataset.k = day; i.dataset.f = f; i.value = v;
  document.body.appendChild(i); i.dispatchEvent(new Event('change', { bubbles: true })); i.remove();
}, [day, f, String(v)]);
const addFood = (d, day, id, kcal) => d.p.evaluate(([day, id, kcal]) => { (food[day] = food[day] || []).push({ id, t: Date.now(), m: 'l', name: id, kcal, p: 10 }); saveFood(); }, [day, id, kcal]);
const page = (d, a) => d.p.evaluate(a => { SX.allOff(); SX.go(a); }, a);
const delFood = async (d, id) => { await page(d, 'fooded:' + id); await d.p.evaluate(() => SX.DO.fdel()); };
const editFood = async (d, id, kcal) => { await page(d, 'fooded:' + id); await d.p.evaluate(kcal => { SX.S.f_k = kcal; SX.RU.f_k[7](kcal); SX.DO.fsave(); }, kcal); };
const tickSupp = (d, id) => d.p.evaluate(id => dailyAct('supp-tick', { dataset: { id } }), id);
const startWorkout = (d, w) => d.p.evaluate(w => { startSession(nextWorkout()); Object.assign(active.exercises[0].sets[0], { w, r: 8, done: true }); persist(); return active.id; }, w);
const endWorkout = d => d.p.evaluate(() => finishWorkout());

/* ---------- checks ---------- */
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(i => [i, x[i]])) : x));
function eq(what, got, want) {
  if (canon(got) === canon(want)) return;
  problems++; console.log(`  LOST ${what}: got ${canon(got)}, expected ${canon(want)}`);
}
const kcals = (o, day) => Object.fromEntries((o.food[day] || []).map(e => [e.id, e.kcal]));
/* Sync until everything has had a chance to travel, then both phones and the cloud must hold the same thing. */
async function settle(A, B, cloud) {
  for (const d of [A, B, A, B]) await sync(d);
  const a = await read(A), b = await read(B), byId = l => Object.fromEntries(l.map(s => [s.id, s]));
  eq('phones agree on daily', b.daily, a.daily); eq('phones agree on food', b.food, a.food); eq('phones agree on workouts', byId(b.sessions), byId(a.sessions));
  const cd = {}, cf = {}; cloud.db.day_logs.forEach(r => { if (r.daily) cd[r.day] = r.daily; if (r.food) cf[r.day] = r.food; });
  eq('cloud copy of daily', cd, a.daily); eq('cloud copy of food', cf, a.food);
  eq('cloud copy of workouts', Object.fromEntries([...cloud.db.sessions.values()].map(r => [r.id, r.data])), byId(a.sessions));
  return a;
}

const CASES = [
  ['Change on one device only', async (A, B, cloud) => {
    await setDay(A, TODAY, 'steps', 5000); await addFood(A, TODAY, 'oats', 400);
    const o = await settle(A, B, cloud);
    eq('steps', o.daily, { [TODAY]: { steps: 5000 } }); eq('food', kcals(o, TODAY), { oats: 400 });
  }],
  ['Automatic steps (Android app) on one device, weight and a typed number on the other', async (A, B, cloud) => {
    const auto = (d, n) => d.p.evaluate(([k, n]) => { daily[k] = Object.assign({}, daily[k], { steps: n, as: n }); saveDaily(); }, [TODAY, n]);
    await auto(A, 4000); await settle(A, B, cloud);
    await auto(A, 5200); await setDay(B, TODAY, 'weight', 78);
    let o = await settle(A, B, cloud); eq('automatic', o.daily[TODAY], { steps: 5200, as: 5200, weight: 78 });
    await setDay(B, TODAY, 'steps', 9000);
    o = await settle(A, B, cloud); eq('typed number', o.daily[TODAY], { steps: 9000, as: 5200, weight: 78 });
  }],
  ['Different days on each device', async (A, B, cloud) => {
    await setDay(A, TODAY, 'steps', 5000); await addFood(A, TODAY, 'oats', 400);
    await setDay(B, YDAY, 'sleep', 7.5); await addFood(B, YDAY, 'rice', 300);
    const o = await settle(A, B, cloud);
    eq('daily', o.daily, { [TODAY]: { steps: 5000 }, [YDAY]: { sleep: 7.5 } });
    eq('food today', kcals(o, TODAY), { oats: 400 }); eq('food yesterday', kcals(o, YDAY), { rice: 300 });
  }],
  ['Same day: new entries on each device', async (A, B, cloud) => {
    await setDay(A, TODAY, 'steps', 5000); await addFood(A, TODAY, 'oats', 400);
    await setDay(B, TODAY, 'weight', 78); await addFood(B, TODAY, 'rice', 300);
    const o = await settle(A, B, cloud);
    eq('daily', o.daily[TODAY], { steps: 5000, weight: 78 }); eq('food', kcals(o, TODAY), { oats: 400, rice: 300 });
  }],
  ['Same day: one device updates a number, the other adds a different one', async (A, B, cloud) => {
    await setDay(A, TODAY, 'steps', 5000); await settle(A, B, cloud);
    await setDay(A, TODAY, 'steps', 8000); await setDay(B, TODAY, 'weight', 78);
    const o = await settle(A, B, cloud);
    eq('daily', o.daily[TODAY], { steps: 8000, weight: 78 });
  }],
  ['Same day: one device clears a number, the other adds a different one', async (A, B, cloud) => {
    await setDay(A, TODAY, 'steps', 5000); await setDay(A, TODAY, 'sleep', 7); await settle(A, B, cloud);
    await setDay(A, TODAY, 'steps', ''); await setDay(B, TODAY, 'weight', 78);
    const o = await settle(A, B, cloud);
    eq('daily', o.daily[TODAY], { sleep: 7, weight: 78 });
  }],
  ['Same day: a different supplement ticked on each device', async (A, B, cloud) => {
    await tickSupp(A, 'creatine'); await tickSupp(B, 'whey');
    const o = await settle(A, B, cloud);
    eq('ticks', o.daily[TODAY], { supp: { creatine: 1, whey: 1 } });
  }],
  ['Same day: the shake before the gym on one device, the one after on the other', async (A, B, cloud) => {
    const shk = (dv, k, id) => dv.p.evaluate(([k, id]) => { const d = ensureDay(todayKey()); d.shk = Object.assign({}, d.shk, { [k]: { t: 1, m: [[id, 1]] } }); saveDaily(); }, [k, id]);
    await shk(A, 'pre', 'pw'); await shk(B, 'post', 'wh');
    const o = await settle(A, B, cloud);
    eq('shakes', o.daily[TODAY], { shk: { pre: { t: 1, m: [['pw', 1]] }, post: { t: 1, m: [['wh', 1]] } } });
  }],
  ['Same day: a pill taken in the morning on one device, one in the evening on the other', async (A, B, cloud) => {
    const pill = (dv, id, t) => dv.p.evaluate(([id, t]) => { const d = ensureDay(todayKey()); d.supp = Object.assign({}, d.supp, { [id]: 1 }); d.pt = Object.assign({}, d.pt, { [id]: t }); d.pl = Object.assign({}, d.pl, { [id]: 2 }); saveDaily(); }, [id, t]);
    await pill(A, 'd3', '08:10'); await pill(B, 'mg', '21:30');
    const o = await settle(A, B, cloud);
    eq('pills', o.daily[TODAY], { supp: { d3: 1, mg: 1 }, pt: { d3: '08:10', mg: '21:30' }, pl: { d3: 2, mg: 2 } });
  }],
  ['Same day: quick protein answers for different meals on each device', async (A, B, cloud) => {
    const pq = (dv, m, v) => dv.p.evaluate(([m, v]) => { const d = ensureDay(todayKey()); d.pq = Object.assign({}, d.pq, { [m]: v }); saveDaily(); }, [m, v]);
    await pq(A, 'b', 2); await pq(B, 'l', 3);
    const o = await settle(A, B, cloud);
    eq('answers', o.daily[TODAY], { pq: { b: 2, l: 3 } });
  }],
  ['Settings: a goal changed on one device, a home widget on the other', async (A, B, cloud) => {
    await settle(A, B, cloud);
    await A.p.evaluate(() => { settings.goals.protein = 155; saveSettings(); });
    await B.p.evaluate(() => { settings.top = { two: 0, gym: [{ d: 'steps', s: 'ring', c: 3 }], rest: [] }; saveSettings(); });
    await settle(A, B, cloud); await settle(A, B, cloud);
    const get = d => d.p.evaluate(() => { const s = JSON.parse(localStorage.getItem('mx.settings')); return [s.goals.protein, s.top && s.top.gym[0].c]; });
    eq('phone A', await get(A), [155, 3]); eq('phone B', await get(B), [155, 3]);
  }],
  ['Settings: a color picked on one device, a widget moved on the other', async (A, B, cloud) => {
    await settle(A, B, cloud);
    await A.p.evaluate(() => { settings.sxc = { all: '#8fd0ff' }; saveSettings(); });
    await B.p.evaluate(() => { settings.top = { two: 0, gym: [{ d: 'sleep', s: 'dial', c: 2 }], rest: [] }; saveSettings(); });
    await settle(A, B, cloud); await settle(A, B, cloud);
    const get = d => d.p.evaluate(() => { const s = JSON.parse(localStorage.getItem('mx.settings')); return [s.sxc && s.sxc.all, s.top && s.top.gym[0].d]; });
    eq('phone A', await get(A), ['#8fd0ff', 'sleep']); eq('phone B', await get(B), ['#8fd0ff', 'sleep']);
  }],
  ['Settings: Stack week, widgets, types and a changed day on different devices', async (A, B, cloud) => {
    await settle(A, B, cloud);
    await A.p.evaluate(() => { settings.wplan = ['a', null, 'b', null, null, null, null]; settings.exKind = { Row: 'bar' }; saveSettings(); });
    await B.p.evaluate(() => { settings.top = { two: 1, gym: [], rest: [] }; settings.fx = [{ k: '2026-01-02', w: 'Knee', d: 'test', q: 'knee', f: 'Worse' }]; saveSettings(); });
    await settle(A, B, cloud); await settle(A, B, cloud);
    const get = d => d.p.evaluate(() => { const s = JSON.parse(localStorage.getItem('mx.settings')); return [s.wplan && s.wplan[2], s.exKind && s.exKind.Row, s.top && s.top.two, s.fx && s.fx[0].f]; });
    eq('phone A', await get(A), ['b', 'bar', 1, 'Worse']); eq('phone B', await get(B), ['b', 'bar', 1, 'Worse']);
  }],
  ['Same day: one device corrects a meal, the other adds a meal', async (A, B, cloud) => {
    await addFood(A, TODAY, 'oats', 400); await settle(A, B, cloud);
    await editFood(A, 'oats', 550); await addFood(B, TODAY, 'rice', 300);
    const o = await settle(A, B, cloud);
    eq('food', kcals(o, TODAY), { oats: 550, rice: 300 });
  }],
  ['Workouts logged on both devices', async (A, B, cloud) => {
    const a = await startWorkout(A, 100), b = await startWorkout(B, 60);
    await endWorkout(A); await sync(A);
    await sync(B);   // B syncs in the middle of its workout
    eq('workout in progress on B', await B.p.evaluate(() => active && active.id), b);
    await endWorkout(B);
    const o = await settle(A, B, cloud);
    eq('workouts', Object.fromEntries(o.sessions.map(s => [s.id, s.exercises[0].sets[0].w])), { [a]: 100, [b]: 60 });
  }],
  ['Deleted food stays deleted', async (A, B, cloud) => {
    await addFood(A, TODAY, 'oats', 400); await addFood(A, TODAY, 'cake', 500); await settle(A, B, cloud);
    await delFood(A, 'cake');
    const o = await settle(A, B, cloud);
    eq('food', kcals(o, TODAY), { oats: 400 });
  }],
  ['Deleted food stays deleted when the other device adds food that day', async (A, B, cloud) => {
    await addFood(A, TODAY, 'oats', 400); await addFood(A, TODAY, 'cake', 500); await settle(A, B, cloud);
    await delFood(A, 'cake'); await addFood(B, TODAY, 'rice', 300);
    const o = await settle(A, B, cloud);
    eq('food', kcals(o, TODAY), { oats: 400, rice: 300 });
  }],
  ['Deleted food was the only entry, deleting device syncs first', async (A, B, cloud) => {
    await addFood(A, TODAY, 'cake', 500); await settle(A, B, cloud);
    await delFood(A, 'cake'); await addFood(B, TODAY, 'rice', 300);
    const o = await settle(A, B, cloud);
    eq('food', kcals(o, TODAY), { rice: 300 });
  }],
  ['Deleted food was the only entry, other device syncs first', async (A, B, cloud) => {
    await addFood(A, TODAY, 'cake', 500); await settle(A, B, cloud);
    await delFood(A, 'cake'); await addFood(B, TODAY, 'rice', 300);
    const o = await settle(B, A, cloud);
    eq('food', kcals(o, TODAY), { rice: 300 });
  }],
  ['Expired sign-in keeps local data', async (A, B, cloud) => {
    await setDay(A, TODAY, 'steps', 5000); const w = await startWorkout(A, 100); await endWorkout(A); await settle(A, B, cloud);
    cloud.expire(await A.p.evaluate(() => { const t = JSON.parse(localStorage.getItem('mx.cloud')); t.exp = 0; localStorage.setItem('mx.cloud', JSON.stringify(t)); return t; }));
    await setDay(B, TODAY, 'weight', 78); await sync(B);   // the other phone keeps working
    await setDay(A, TODAY, 'sleep', 7); await sync(A, 'login');
    await addFood(A, TODAY, 'oats', 400); await A.p.reload(); await A.p.waitForFunction(() => typeof SX === 'object' && SX.ready);   // not locked out
    await sync(A, 'login');
    const l = await read(A);
    eq('daily while expired', l.daily[TODAY], { steps: 5000, sleep: 7 }); eq('food while expired', kcals(l, TODAY), { oats: 400 }); eq('workouts while expired', l.sessions.map(s => s.id), [w]);
    eq('home says that sync is paused', await A.p.evaluate(() => /Sync is paused/.test(SX.$('#sheet').textContent)), true); await A.p.click('#sheet [data-do=relogin]'); await A.p.fill('#rlp', PW);
    A.net = true; await A.p.click('[data-do=relog]'); await A.p.waitForSelector('#rlp', { state: 'detached' });
    const o = await settle(A, B, cloud);
    eq('daily after signing in', o.daily[TODAY], { steps: 5000, sleep: 7, weight: 78 }); eq('food after signing in', kcals(o, TODAY), { oats: 400 }); eq('workouts after signing in', o.sessions.map(s => s.id), [w]);
  }]
];

(async () => {
  browser = await chromium.launch();
  let passed = 0;
  for (const [name, run] of CASES) {
    const cloud = mockCloud(), before = problems; let A, B;
    try { A = await phone(cloud, 'phone A'); B = await phone(cloud, 'phone B'); await run(A, B, cloud); }
    catch (e) { problems++; console.log('  ERROR', e.message); }
    for (const d of [A, B]) if (d) await d.p.context().close();
    if (problems === before) passed++;
    console.log(problems === before ? 'PASS' : 'FAIL', name);
  }
  await browser.close();
  console.log(`${passed} of ${CASES.length} cases passed | version ${VV}`);
  process.exit(problems ? 1 : 0);
})();
