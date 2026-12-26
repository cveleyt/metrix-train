/* MetriX Train: the fixed rules of the console. Classic script, loaded after js-stack-coach.js and before js-stack-console.js.
   No AI in here: it counts sets, moves sets between exercises, reads a written program and builds one. Nothing here saves anything. */
'use strict';
SX.parts.push(() => {
const sum = a => a.reduce((x, y) => x + y, 0);
const count = days => { const o = {}; MUSCLES.forEach(m => o[m] = 0); days.forEach(d => d.exercises.forEach(e => musOf(e.name).forEach(([m, w]) => o[m] += e.sets * w))); return o; };
const direct = (e, m) => musOf(e.name).some(q => q[0] === m && q[1] === 1);
const mins = d => Math.round(sum(d.exercises.map(e => e.sets * ((e.rest || [90])[0] + 45))) / 60);
const GO = { Chest: ['Incline Dumbbell Press', 'Pec Deck'], Back: ['Seated Cable Row', 'Lat Pulldown'], Quads: ['Leg Extension', 'Hack Squat'], Hamstrings: ['Seated Leg Curl', 'Romanian Deadlift'], Glutes: ['Hip Thrust', 'Cable Pull-Through'], Delts: ['Cable Lateral Raise', 'Shoulder Press'], Biceps: ['Preacher Curl', 'Hammer Curl'], Triceps: ['Cable Triceps Pressdown', 'Overhead Triceps Extension'], Calves: ['Standing Calf Raise', 'Seated Calf Raise'], Core: ['Cable Crunch', 'Pallof Press'], Shins: ['Tibialis Raise', 'Tibialis Raise'] };
const mk = (name, sets, lo, hi, rest) => ({ name, sets, lo: lo || 8, hi: hi || 12, rest: rest || [90, 120] });
/* Bring one muscle to a number of sets a week, touching only exercises that are really for it */
const setMuscle = (days, m, want) => {
  days = cloneJ(days); let g = 0;
  while (g++ < 60) {
    const now = count(days)[m]; if (Math.abs(now - want) < 1) break; const l = days.flatMap((d, i) => d.exercises.filter(e => direct(e, m)).map(e => ({ d, e, i })));
    if (now < want) { const c = l.filter(q => q.e.sets < 5).sort((a, b) => a.e.sets - b.e.sets)[0]; if (c) c.e.sets++; else { const have = days.map(d => sum(d.exercises.filter(e => direct(e, m)).map(e => e.sets))), k = days.map((d, i) => [i, have[i] ? have[i] : 50 + d.exercises.length]).sort((a, b) => a[1] - b[1])[0][0], nm = GO[m].find(n => !days[k].exercises.some(e => e.name === n)); if (!nm) break; days[k].exercises.push(mk(nm, 1, 10, 15)); } }
    else { const c = l.sort((a, b) => b.e.sets - a.e.sets)[0]; if (!c) break; if (c.e.sets > 1) c.e.sets--; else c.d.exercises.splice(c.d.exercises.indexOf(c.e), 1); }
  } return days;
};
/* What is different, in words */
const diff = (a, b) => { const out = []; b.forEach(d => { const o = a.find(x => x.key === d.key); if (!o) return; d.exercises.forEach(e => { const p = o.exercises.find(x => x.name === e.name); if (!p) out.push(`${d.name}: ${SX.low(e.name)}, new, ${e.sets} ${e.sets > 1 ? 'sets' : 'set'}`); else if (p.sets !== e.sets) out.push(`${d.name}: ${SX.low(e.name)}, ${p.sets} to ${e.sets} sets`); }); o.exercises.forEach(e => { if (!d.exercises.some(x => x.name === e.name)) out.push(`${d.name}: ${SX.low(e.name)}, out`); }); }); return out; };
/* Reads a program written like a note */
const readPlan = t => {
  const days = [], ask = [], miss = []; let d = null; const day = n => { d = { key: 'n' + days.length, name: n, exercises: [] }; days.push(d); };
  t.split('\n').map(l => l.replace(/^[\s\-*\u2022]+|^\s*\d+[.)]\s+/g, '').trim()).filter(Boolean).forEach(l => {
    const m = l.match(/^(.*?)[\s:,]*\(?(\d{1,2})\s*(?:x|\u00d7|sets?\s*(?:of|x)?)\s*(\d{1,3})(?:\s*(?:-|\u2013|to)\s*(\d{1,3}))?/i);
    if (m && m[1].trim() && +m[2] && +m[3]) { if (!d) day('Day 1'); const end = l.slice(m[0].length), rs = end.match(/(\d{2,3})\s*(?:s\b|sec)/i), rm = end.match(/(\d)\s*min/i), r = rs ? +rs[1] : rm ? rm[1] * 60 : 90, a = +m[3], b = +(m[4] || m[3]), e = mk(m[1].trim().replace(/^./, c => c.toUpperCase()), Math.min(10, +m[2]), Math.min(a, b), Math.max(a, b), [r, r + 30]); d.exercises.push(e); if (!musOf(e.name).length) ask.push(e.name); }
    else if (l.length < 40) { if (/\b(rest|off)\b/i.test(l) && !/push|pull|leg|upper|lower/i.test(l)) return; day(l.replace(/[:.]$/, '')); }
    else miss.push(l);
  });
  /* a line that looked like a day but has nothing under it was probably an exercise without its sets */
  days.filter(q => !q.exercises.length).forEach(q => miss.push(q.name));
  return { days: days.filter(q => q.exercises.length), ask, miss };
};
/* Builds one from days, minutes, equipment and what you want more of */
const GEAR = { gym: { Quads: ['Leg Press', 'Leg Extension'], Hamstrings: ['Romanian Deadlift', 'Seated Leg Curl'], Glutes: ['Hip Thrust', 'Cable Pull-Through'], Calves: ['Standing Calf Raise', 'Seated Calf Raise'], Chest: ['Incline Smith Machine Press', 'Pec Deck'], Back: ['Lat Pulldown', 'Seated Cable Row'], Delts: ['Cable Lateral Raise', 'Machine Shoulder Press'], Biceps: ['Preacher Curl', 'Cable Curl'], Triceps: ['Cable Triceps Pressdown', 'Overhead Cable Triceps Extension'], Core: ['Cable Crunch', 'Pallof Press'] }, bells: { Quads: ['Goblet Squat', 'Dumbbell Lunge'], Hamstrings: ['Dumbbell Romanian Deadlift', 'Dumbbell Leg Curl'], Glutes: ['Dumbbell Hip Thrust', 'Dumbbell Glute Bridge'], Calves: ['Dumbbell Calf Raise', 'Single-Leg Calf Raise'], Chest: ['Incline Dumbbell Press', 'Dumbbell Fly'], Back: ['Dumbbell Row', 'Chest-Supported Dumbbell Row'], Delts: ['Dumbbell Lateral Raise', 'Dumbbell Shoulder Press'], Biceps: ['Dumbbell Curl', 'Incline Dumbbell Curl'], Triceps: ['Dumbbell Skull Crusher', 'Dumbbell Triceps Extension'], Core: ['Plank', 'Crunch'] }, home: { Quads: ['Split Squat', 'Lunge'], Hamstrings: ['Sliding Leg Curl', 'Single-Leg Good Morning'], Glutes: ['Hip Thrust', 'Glute Bridge'], Calves: ['Single-Leg Calf Raise', 'Calf Raise'], Chest: ['Push-Up', 'Incline Push-Up'], Back: ['Pull-Up', 'Inverted Row'], Delts: ['Pike Shoulder Press', 'Band Lateral Raise'], Biceps: ['Band Curl', 'Towel Curl'], Triceps: ['Bench Dip', 'Bodyweight Triceps Extension'], Core: ['Plank', 'Leg Raise'] } };
const LO = ['Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core'], UP = ['Chest', 'Back', 'Delts', 'Biceps', 'Triceps'], PU = ['Chest', 'Delts', 'Triceps'], PL = ['Back', 'Biceps', 'Delts'], FU = ['Quads', 'Chest', 'Back', 'Hamstrings', 'Delts', 'Biceps', 'Triceps'];
const SPLIT = { 2: [['Full A', FU], ['Full B', FU]], 3: [['Full A', FU], ['Full B', FU], ['Full C', FU]], 4: [['Upper A', UP], ['Lower A', LO], ['Upper B', UP], ['Lower B', LO]], 5: [['Lower A', LO], ['Upper', UP], ['Lower B', LO], ['Push', PU], ['Pull', PL]], 6: [['Push A', PU], ['Pull A', PL], ['Legs A', LO], ['Push B', PU], ['Pull B', PL], ['Legs B', LO]] };
const COMP = /press|row|pull-?up|pulldown|squat|deadlift|thrust|push-?up|lunge/i;
const buildPlan = ({ days, min, gear, more }) => SPLIT[days].map(([name, ms], i) => {
  const d = { key: 'b' + i, name, exercises: [] }, turn = i % 2, big = days <= 3, add = (m, k, s) => { const n = GEAR[gear][m] && GEAR[gear][m][k]; if (n && !d.exercises.some(e => e.name === n)) d.exercises.push(COMP.test(n) ? mk(n, s, 6, 10, [120, 180]) : mk(n, s, 10, 15, [90, 120])); };
  ms.forEach(m => add(m, turn, more.includes(m) ? 4 : 3)); if (!big) ms.filter(m => !['Calves', 'Core', 'Biceps', 'Triceps', 'Glutes'].includes(m) || more.includes(m)).forEach(m => add(m, 1 - turn, 3)); else more.forEach(m => add(m, 1 - turn, 3));
  const keep = e => more.some(m => direct(e, m)); let g = 0; while (mins(d) > min && g++ < 50) { const l = d.exercises.filter(e => e.sets > 2 && !keep(e)).pop() || d.exercises.filter(e => e.sets > 2).pop(); if (l) l.sets--; else { const x = d.exercises.filter(e => !keep(e)).pop() || d.exercises[d.exercises.length - 1]; if (d.exercises.length < 3) break; d.exercises.splice(d.exercises.indexOf(x), 1); } } return d;
});
SX.rules = { sum, count, direct, mins, mk, setMuscle, diff, readPlan, buildPlan };
});
