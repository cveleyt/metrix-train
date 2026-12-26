/* MetriX Train: In-app program editor and overload hint. Classic script, shares one global scope with the other app files. Load order matters. */
'use strict';
/* The edited program is saved in settings.prog ({weeks, days}) and applied over the bundled one at startup. Exercise ids stay stable so history keeps matching. */
const cloneJ = o => JSON.parse(JSON.stringify(o));
let pdraft = null, pdi = 0;
const PROG_NOW = () => ({ weeks: P.weeks, days: cloneJ(DAYS) });
function applyProg(src) {
  P.weeks = src.weeks;
  DAYS.length = 0; src.days.forEach(d => DAYS.push(cloneJ(d)));
  Object.keys(slot).forEach(k => delete slot[k]);
  DAYS.forEach(d => d.exercises.forEach((e, n) => { e.id = e.id || (d.key + '-' + n); slot[e.id] = e; }));
}
/* one rest time for the whole plan: writes it into every exercise, so a single one can still be changed after */
const RESTS = [60, 90, 120, 150, 180];
const restAll = () => { const a = new Set(DAYS.flatMap(d => d.exercises.map(e => (e.rest || [90])[0]))); return a.size === 1 ? [...a][0] : 0; };
function setRestAll(v) { DAYS.forEach(d => d.exercises.forEach(e => { e.rest = [v, v + 30]; })); settings.prog = PROG_NOW(); saveSettings(); }
function progWarn() {
  const bad = []; pdraft.days.forEach(d => pairsOk(d.exercises));
  pdraft.days.forEach(d => { if (!d.name.trim()) bad.push('A day has no name'); if (!d.exercises.length) bad.push(d.name + ' has no exercises'); d.exercises.forEach(e => { if (!e.name.trim()) bad.push('An exercise in ' + d.name + ' has no name'); if (!(e.sets >= 1)) bad.push(e.name + ' needs at least 1 set'); if (e.hi && e.lo > e.hi) bad.push(e.name + ': low reps is above high reps'); }); });
  if (!(pdraft.weeks >= 1)) bad.push('Weeks must be at least 1');
  return bad;
}
/* overload hint: grey suggested weight under a set that is below it */
function progAct(a, el) {
  const i = +el.dataset.i, d = pdraft && pdraft.days[pdi];
  const mv = (arr, i, n) => { const k = i + n; if (k < 0 || k >= arr.length) return false; [arr[i], arr[k]] = [arr[k], arr[i]]; return true; };
  switch (a) {
  }
  return false;
}
