/* MetriX Train: Exercise notes, skip and add exercise, floating timer drag. Classic script, shares one global scope with the other app files. Load order matters. */
'use strict';
/* ---------- v2.8: notes, skip, add ---------- */
function notesList(q) {
  const cur = Object.keys(notes).filter(n => !q || (n + ' ' + (notes[n].machine || '') + ' ' + (notes[n].note || '') + ' ' + (notes[n].tags || []).join(' ')).toLowerCase().includes(q)).sort();
  const log = notelog.slice().reverse().filter(n => !q || (n.name + ' ' + (n.note || '') + ' ' + (n.tags || []).join(' ')).toLowerCase().includes(q));
  const tg = a => (a || []).map(g => `<span class="t" style="color:${g === 'Pain' ? 'var(--rest)' : 'var(--dim)'}">${esc(g.toUpperCase())}</span>`).join(' ');
  return `<div class="card" style="padding:6px 16px"><div class="m" style="padding:10px 0 2px">CURRENT, PER EXERCISE</div>${cur.length ? cur.map(n => `<div class="li" style="align-items:flex-start"><span><b>${esc(n)}</b><br><small>${notes[n].machine ? 'Machine: ' + esc(notes[n].machine) + '. ' : ''}${esc(notes[n].note || '')}</small></span><span>${tg(notes[n].tags)}</span></div>`).join('') : '<p style="margin:8px 0">No notes yet. Tap the dot on an exercise during a workout.</p>'}</div>
  <div class="card" style="padding:6px 16px"><div class="m" style="padding:10px 0 2px">HISTORY</div>${log.length ? log.slice(0, 60).map(n => `<div class="li" style="align-items:flex-start"><span><b>${esc(n.name)}</b> <small>${fd(n.t)}</small><br><small>${esc(n.note || '')}</small></span><span>${tg(n.tags)}</span></div>`).join('') : '<p style="margin:8px 0">Nothing yet.</p>'}</div>`;
}
(function () {
  let d = null;
  document.addEventListener('pointerdown', e => { const f = e.target.closest && e.target.closest('.tfab'); if (f) d = { x: e.clientX, y: e.clientY, moved: false, f }; });
  document.addEventListener('pointermove', e => {
    if (!d) return; if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
    d.moved = true; const fx = Math.min(0.92, Math.max(0.08, e.clientX / innerWidth)), fy = Math.min(0.9, Math.max(0.1, e.clientY / innerHeight));
    d.f.style.left = fx * 100 + '%'; d.f.style.top = fy * 100 + '%'; d.pos = { fx, fy };
  });
  document.addEventListener('pointerup', () => { if (d && d.moved) { fabMoved = true; setTimeout(() => { fabMoved = false; }, 350); try { localStorage.setItem('mx.fab', JSON.stringify(d.pos)); } catch (e) {} } d = null; });
})();

