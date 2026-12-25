/* Sample only. Jumps the app to a moment: { look, pal, hour, stage: rest|start|first|mid|end|done, view, rest: none|just|half|last|go, best } */
function sampleGo(o) {
  if (o.hour != null) { const a = CLK; setClock(o.hour); const d = CLK - a; if (timer && timer.start) timer.start += d; if (active) { active.startedAt += d; active.exercises.forEach(x => x.sets.forEach(t => { if (t.at) t.at += d; })); } }
  if (o.look) settings.look = o.look; if (o.pal) AL.pal = o.pal;
  if (o.stage) {
    sessions = SAMPLE.sessions.slice(); active = null; timer = null; zeroOk = null; tapeSel = null; AL.seen = {}; AL.pb = 0; const T = $('#toast'); if (T) T.className = '';
    if (o.stage !== 'rest') {
      startSession({ week: nextWorkout().week, dayKey: nextWorkout().dayKey });
      const all = active.exercises.flatMap(x => x.sets), n = { start: 0, first: 1, mid: 7, end: all.length, done: all.length }[o.stage];
      active.startedAt = Date.now() - n * 3.4 * 6e4 - 2e5; all.slice(0, n).forEach((t, i) => { t.done = true; t.rpe = 8; t.at = active.startedAt + (i + 1) * 3.4 * 6e4; });
      if (o.stage === 'done') { finishWorkout(true); $('#toast').className = ''; }
      else open = o.stage === 'end' ? active.exercises.length - 1 : firstIncomplete(active);
    }
  }
  if (active && o.rest) {
    const a = active.exercises.flatMap((x, i) => x.sets.map((t, j) => [x, t, i, j])).filter(q => q[1].done).pop();
    if (o.rest === 'none') timer = null;
    else { const mn = 90; startTimer(mn, 120, '', a ? { i: a[2], j: a[3] } : null); timer.start = Date.now() - 1000 * { just: 3, half: mn / 2, last: mn - 7, go: mn + 2 }[o.rest]; timer.f1 = timer.f2 = 1; }
  }
  if (o.view) view = { name: o.view === 'workout' && !active ? 'home' : o.view, params: {} };
  applyTheme(); render(); if (o.view === 'workout') { const e = $('.wl-o'); if (e && o.stage !== 'end') scrollTo(0, Math.max(0, e.offsetTop - (o.top == null ? 150 : o.top))); else scrollTo(0, 0); } else if (o.view) scrollTo(0, 0);
  if (o.best && active) {
    /* a pretend set: 1 rep above the best on the open exercise */
    const i = open, x = active.exercises[i], j = x ? x.sets.findIndex(t => !t.done) : -1, b = x && bestSet(x.name, active.id); if (j < 0 || !b) return;
    x.sets[j].w = b.w; x.sets[j].r = b.r + 1; act('done', { dataset: { i, j } });
  }
}
closeModal();
window.addEventListener('message', e => { if (e.source === parent && e.data && e.data.sample) sampleGo(e.data.sample); });
if (parent !== window) { parent.postMessage({ sampleReady: 1 }, '*'); }
