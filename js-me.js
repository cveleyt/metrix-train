/* MetriX Train: Me screen, profile and AI recommendations. Classic script, shares one global scope with the other app files. Load order matters. */
'use strict';
/* ---------- me ---------- */
const CHEV = '<svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M1 1l6 6-6 6"/></svg>';
const gl = title => `<div class="m gl2">${title}</div>`;
const grp = (title, inner) => `${gl(title)}<div class="card" style="padding:2px 16px">${inner}</div>`;
const GOALSHORT = { lose: 'Fat loss', gain: 'Muscle gain', recomp: 'Recomposition', maintain: 'Maintenance' };
/* ---------- profile and recommendations ---------- */
const ACT = { low: 1.4, med: 1.55, high: 1.7 };
function weightNow() { const ks = Object.keys(daily).filter(k => daily[k] && daily[k].weight > 0).sort(); return ks.length ? daily[ks[ks.length - 1]].weight : ((settings.profile || {}).w || 0); }
function recCalc() {
  const p = settings.profile || {}, w = weightNow(), h = +p.h, a = +p.age;
  if (!(w >= 30 && w <= 300 && h >= 120 && h <= 230 && a >= 14 && a <= 90) || !p.sex || !p.goal || !p.act) return { err: 'Fill in height, weight, age, sex, goal and activity first.' };
  if (a < 18) return { err: 'Targets for under 18 should come from a doctor or coach, so none are calculated here.' };
  if (!p.ok) return { err: 'Please read and tick the health check first.' };
  const g = p.goal, lose = g === 'lose' || g === 'recomp', bmi = w / Math.pow(h / 100, 2);
  if (lose && bmi < 18.5) return { err: 'Your BMI is under 18.5, so no fat loss targets are given. Pick Maintain or Build muscle, and talk to a doctor before trying to change your weight.' };
  const bmr = 10 * w + 6.25 * h - 5 * a + (p.sex === 'm' ? 5 : -161), tdee = bmr * ACT[p.act];
  let kcal = g === 'lose' ? Math.max(tdee * 0.8, bmr * 1.1) : g === 'gain' ? tdee * 1.1 : g === 'recomp' ? tdee * 0.95 : tdee;
  kcal = Math.round(kcal / 10) * 10;
  const floor = p.sex === 'm' ? 1500 : 1200; let note = '';
  if (lose && kcal < floor) { kcal = floor; note = 'Calories were raised to ' + floor + ', the lowest amount that is safe without a doctor.'; }
  const protein = Math.round(w * (lose ? 2.2 : g === 'gain' ? 2.0 : 1.8)), fat = Math.round(w * (lose ? 0.8 : 0.9));
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)), fiber = Math.min(40, Math.round(14 * kcal / 1000));
  return { w, tdee: Math.round(tdee), note, vals: { steps: lose ? 10000 : g === 'gain' ? 9000 : 8000, calories: kcal, protein, carbs, fat, fiber, sleep: 8 } };
}
const RECS = [['steps', 'Steps', ' /day'], ['calories', 'Calories', ' kcal'], ['protein', 'Protein', ' g'], ['carbs', 'Carbs', ' g'], ['fat', 'Fat', ' g'], ['fiber', 'Fiber', ' g'], ['sleep', 'Sleep', ' h']];
const GOALTXT = { lose: 'losing fat', gain: 'building muscle', recomp: 'losing fat and building muscle together', maintain: 'staying at the same weight' };
async function aiWhy(r) {
  const p = settings.profile, v = r.vals;
  const prompt = 'In 2 or 3 short plain sentences, explain why these daily targets suit this person. No lists, no dashes, no medical claims. Person: ' + p.age + ' years, ' + (p.sex === 'm' ? 'male' : 'female') + ', ' + p.h + ' cm, ' + r.w + ' kg, goal ' + GOALTXT[p.goal] + ', does strength training. Estimated daily burn ' + r.tdee + ' kcal. Targets: ' + v.calories + ' kcal, ' + v.protein + ' g protein, ' + v.carbs + ' g carbs, ' + v.fat + ' g fat, ' + v.fiber + ' g fiber, ' + v.steps + ' steps, ' + v.sleep + ' h sleep.';
  return aiText(prompt);
}
async function aiText(prompt, search) {
  const models = search ? ['gemini-2.5-flash', 'gemini-flash-latest'] : [...new Set([settings.ai.model, 'gemini-flash-lite-latest', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'])];
  for (const m of models) {
    try {
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 12000);
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(m) + ':generateContent', { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': settings.ai.key }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.2 }, ...(search ? { tools: [{ google_search: {} }] } : {}) }) });
      clearTimeout(to);
      if (res.status === 400 || res.status === 403) { if (search) break; return ''; }
      if (!res.ok) continue;
      const j = await res.json(); const t = j.candidates && j.candidates[0] && j.candidates[0].content.parts[0].text;
      if (t) return t.replace(/[–—]/g, ',').trim();
    } catch (e) { /* try next model */ }
  }
  return search ? aiText(prompt) : '';
}

function tolList() {
  const g = settings.goals, t = TOL(), li = (a, b) => `<div class="row" style="padding:10px 0;border-top:1px solid var(--line);font-size:0.9062rem"><span>${a}</span><span class="dim">${b}</span></div>`, o = [];
  if (g.protein > 0) o.push(li('Protein ' + g.protein + ' g', 'met from ' + Math.round(g.protein * t) + ' g'));
  if (g.steps > 0) o.push(li('Steps ' + g.steps.toLocaleString(), 'met from ' + Math.round(g.steps * t).toLocaleString()));
  if (g.sleep > 0) { const m = Math.round(g.sleep * t * 60); o.push(li('Sleep ' + g.sleep + ' h', 'met from ' + Math.floor(m / 60) + ' h ' + (m % 60) + ' m')); }
  o.push(li('Training, ' + DAYS.length + ' per week', 'met at ' + Math.round(DAYS.length * t)));
  return o.join('').replace('border-top:1px solid var(--line);', '');
}

