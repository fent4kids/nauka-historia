'use strict';
/* =====================================================================
   Nawigacja (#start, #nauka, #fiszki, #quiz, #pamiec, #gry),
   skróty klawiszowe, start aplikacji.
   ===================================================================== */

const RENDER = {start: renderStart, nauka: renderNauka, fiszki: renderFiszki, quiz: renderQuiz, pamiec: renderPamiec, gry: renderGry};
let current = 'start';

function show(v) {
  if (current === 'gry' && v !== 'gry') stopGames();
  keyHandler = null; current = v; speechStop();
  $$('[data-view]').forEach(s => { s.hidden = s.dataset.view !== v; });
  $$('.nav a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + v ? 'page' : 'false'));
  RENDER[v]();
  scrollTo(0, 0);
}
function route() { const v = location.hash.slice(1); show(RENDER[v] ? v : 'start'); }
function go(v) { if (location.hash === '#' + v) show(v); else location.hash = v; }

window.addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const ck = e.target.closest('[data-chunk]');
  if (ck) { L.idx = CH[ck.dataset.chunk].i; L.mode = 'one'; L.check = false; }
  const a = e.target.closest('a[href^="#"]');
  if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); show(location.hash.slice(1)); }
});
document.addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('textarea, input, select')) return;
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (!$('#breakModal').hidden) { if (e.key === 'Escape') closeBreak(); return; }
  if (keyHandler) keyHandler(e);
});

$('#timerBtn').addEventListener('click', toggleTimer);
$('#timerReset').addEventListener('click', stopTimer);
$('#breakNext').addEventListener('click', startFocus);
$('#breakClose').addEventListener('click', closeBreak);

initStart(); initLearn(); initPractice(); initGames();
renderHud(); drawTimer(); route();
