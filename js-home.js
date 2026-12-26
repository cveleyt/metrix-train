/* MetriX Train: rough protein answers from earlier versions, sheets of the page itself, starting and changing a workout. Classic script, shares one global scope with the other app files. Load order matters. */
'use strict';
/* daily[day].pq = { b, l, d, s } with 0 none, 1 low, 2 ok, 3 high. Nothing writes it since 3.52.0; days that have it still count. */

/* ---------- rough protein ---------- */
const PQM = [['b', 'Breakfast', ['b']], ['l', 'Lunch', ['l']], ['d', 'Dinner', ['d']], ['s', 'Snacks', ['s1', 's2', 's3']]];
/* OK four times a day reaches the goal. Low is half of that, High is one and a half. */
const pqG = v => Math.round((settings.goals.protein > 0 ? settings.goals.protein : 140) / 4 * [0, 0.5, 1, 1.5][v || 0]);
const pqFood = (k, m) => dayFood(k).filter(e => m[2].includes(mealOf(e)));
/* a meal with real food logged is never counted twice */
function roughP(k) { const q = (daily[k] || {}).pq; return q ? PQM.reduce((a, m) => a + (q[m[0]] && !pqFood(k, m).length ? pqG(q[m[0]]) : 0), 0) : 0; }
const hasPro = k => dayFood(k).length > 0 || !!(daily[k] || {}).pq;

function wLifts() { const c = {}; sessions.forEach(s => s.exercises.forEach(e => { if (!isNW(e.name) && e.sets.some(t => t.done && t.w > 0)) c[e.name] = (c[e.name] || 0) + 1; })); return Object.keys(c).filter(n => c[n] > 1).sort((a, b) => c[b] - c[a]); }

function wToast(m, un) {
  if (skUp()) { SX.toast(m, un); return; }
  toast(m); const t = $('#toast'); if (!un || !t) return;
  const b = document.createElement('button'); b.textContent = 'Undo'; b.className = 'wx-un'; b.onclick = e => { e.stopPropagation(); un(); t.className = ''; }; t.append(b);
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.className = ''; }, 5000);
}
const wSheet = html => { showModal(html); const m = $('#mdl'); if (m) m.classList.add('sheet'); };
/* ---------- change workout while one is open ---------- */
function startPicked(k, how, made) {
  const d = dayOf(k); if (!d) return;
  if (active && active.dayKey === k && !how) { act('resume', { dataset: {} }); return; }
  const n = active ? doneCount(active) : 0;
  if (active && n && !how) {
    wSheet(`<div class="n" style="font-size:1.5rem;margin:6px 0 6px">${esc(active.name)} is still open</div><p>You logged ${n} set${n === 1 ? '' : 's'}. What should happen to ${n === 1 ? 'it' : 'them'}?</p><button class="btn" data-act="sw-go" data-k="${esc(k)}" data-h="save">Save ${esc(active.name)}, start ${esc(d.name)}</button><button class="btn ghost" style="margin-top:8px" data-act="sw-go" data-k="${esc(k)}" data-h="drop">Throw ${esc(active.name)} away, start ${esc(d.name)}</button><button class="btn ghost" style="margin-top:8px" data-act="mdl-close">Keep ${esc(active.name)} open</button>`); return;
  }
  closeModal();
  if (active) { if (n && how === 'save') finishWorkout(true); else { active = null; timer = null; saveTimer(); } }
  startSession({ week: nextWorkout().week, dayKey: k }, made);
}
function switchSheet() {
  const wk0 = nextWorkout().week;
  wSheet(`<div class="n" style="font-size:1.5rem;margin:6px 0 10px">Do another workout</div><div class="card list2">${DAYS.filter(d => !active || d.key !== active.dayKey).map(d => `<button class="li2" data-act="sw-go" data-k="${esc(d.key)}"><div><b>${esc(d.name)}</b><div class="dim sm">${d.exercises.length} exercises</div></div><span class="tag dash">${sessions.some(s => s.week === wk0 && s.dayKey === d.key) ? 'DONE' : 'TO DO'}</span></button>`).join('')}</div>`);
}
/* ---------- actions (return true when handled) ---------- */
function widgetAct(a, el) {
  if (a === 'sw-open') { switchSheet(); return true; }
  if (a === 'sw-go') { startPicked(el.dataset.k, el.dataset.h); return true; }
  if (a === 'w-rt') { unlockAudio(); startTimer(+el.dataset.s, +el.dataset.s, '', null, true); render(); return true; }
  if (a === 'w-rx') { stopTimer(false); render(); return true; }
  return false;
}
