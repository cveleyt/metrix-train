/* MetriX Train: private usage counter and after-workout notes. Classic script, shares one global scope with the other app files. Load order matters. */
'use strict';
/* Counts live only on this phone (mx.usage, not synced). Feedback notes sync like other data. */
const FEATURES = [
  ['Log a set', 'a:done'], ['Rest timer', 'a:tstart'], ['Exercise notes', 'a:note-save'], ['Warm-up sets', 'a:warm-add'], ['Skip exercise', 'a:skip-do'], ['Switch workout', 'a:sw-go'], ['Add exercise', 'a:add-do'],
  ['Fuel, add food', 'a:food-add'], ['Saved foods used', 'a:food-pick'], ['AI food estimate', 'a:food-ai'], ['Barcode scan', 'a:scan-open'], ['Search food database', 'a:food-db'],
  ['Supplements ticked', 'a:supp-tick'], ['Check-in', 'a:ci-save'], ['Sleep times', 'a:sl-in'], ['Steps or weight log', 'a:daily-in'],
  ['Trends', 'v:trends'], ['Weekly review AI note', 'a:rv-ai'], ['Body measurements', 'a:meas-in'], ['Progress photos', 'a:ph-pick'], ['CSV export', 'a:csv'], ['Backup export', 'a:export'], ['Sync now', 'a:sync-now']
];
const USAGE_KEY = () => K('mx.usage');
let feedback = LSget('mx.feedback', []);
const saveFeedback = () => LSset('mx.feedback', feedback);
function track(key) {
  try {
    const u = JSON.parse(localStorage.getItem(USAGE_KEY()) || '{}'), d = todayKey();
    (u[d] = u[d] || {})[key] = (u[d][key] || 0) + 1;
    const cut = kAdd(d, -30); Object.keys(u).forEach(k => { if (k < cut) delete u[k]; });
    localStorage.setItem(USAGE_KEY(), JSON.stringify(u));
  } catch (e) { /* storage full or blocked, skip */ }
}
function usageTotals() {
  const t = {};
  try { const u = JSON.parse(localStorage.getItem(USAGE_KEY()) || '{}'); Object.values(u).forEach(day => Object.keys(day).forEach(k => { t[k] = (t[k] || 0) + day[k]; })); } catch (e) {}
  return t;
}
function usageText() {
  const t = usageTotals(), used = FEATURES.filter(f => t[f[1]]).sort((a, b) => t[b[1]] - t[a[1]]), never = FEATURES.filter(f => !t[f[1]]);
  return 'MetriX Train ' + VERSION + ' usage, last 30 days\n' + used.map(f => f[0] + ': ' + t[f[1]]).join('\n') + '\nNever used: ' + (never.map(f => f[0]).join(', ') || 'none')
    + '\n\nNotes:\n' + (feedback.slice(-30).map(n => new Date(n.t).toISOString().slice(0, 10) + (n.tags && n.tags.length ? ' [' + n.tags.join(', ') + '] ' : ' ') + (n.note || '')).join('\n') || 'none');
}
const FB_TAGS = ['Pain', 'Form', 'Felt strong', 'Bug', 'Confusing', 'Idea'];
function usageAct(a, el) {
  switch (a) {
    case 'usage-share': {
      const txt = usageText();
      (async () => { try { if (navigator.share) { await navigator.share({ text: txt, title: 'MetriX Train usage' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(txt); toast('Copied. Paste it to Claude'); } catch (e) { toast('Could not share'); } })();
      return true;
    }
  }
  return false;
}
