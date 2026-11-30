'use strict';
/* =====================================================================
   Wspólne narzędzia: formatowanie, stan (localStorage), XP i dukaty,
   dźwięki, timer skupienia z przerwą na ruch, czytanie na głos, fiszki.
   ===================================================================== */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/* **słowo** -> wyróżnienie, lata 18xx/19xx -> kolor zaboru */
const fmt = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<mark class="k">$1</mark>')
  .replace(/\b(1[89]\d\d(?:–\d{4})?)\b/g, '<span class="yr">$1</span>');
const plain = s => String(s).replace(/\*\*/g, '');
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const uniq = a => [...new Set(a)];
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const dayFmt = new Intl.DateTimeFormat('pl-PL', {weekday: 'long', day: 'numeric', month: 'long'});
const shortFmt = new Intl.DateTimeFormat('pl-PL', {weekday: 'short', day: 'numeric', month: 'short'});
const pct = x => Math.round(x * 100) + '%';
const reducedMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function plural(n, one, few, many) {
  if (n === 1) return one;
  const t = n % 10, h = n % 100;
  return (t >= 2 && t <= 4 && !(h >= 12 && h <= 14)) ? few : many;
}
const zOK = (item, f) => f === 'all' || CH[item.c].z === f;
const duk = n => n + ' ' + plural(Math.abs(n), 'dukat', 'dukaty', 'dukatów');

/* ---------- stan: zapisywany tylko w tej przeglądarce ---------- */
const STORE = 'zabory-adhd-v2';
function defaults() {
  return {xp: 0, coins: 100, coinsMax: 100, cards: {}, recall: {}, done: {}, days: {}, block: 15, sound: true,
    quizBest: 0, planMode: 'day', planDays: 3, planStart: null, aiModel: 'auto', aiCache: {},
    best: {hilo: 0, memory: 0, speed: 0, exam: 0}};
}
let S = defaults();
try {
  const raw = localStorage.getItem(STORE);
  if (raw) { const o = JSON.parse(raw); S = Object.assign(defaults(), o); S.best = Object.assign(defaults().best, o.best || {}); }
} catch (e) { /* prywatne okno albo zablokowane dane – działa bez zapisu */ }
function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} }

const boxOf = id => (S.cards[id] && S.cards[id].b) || 0;
function mastery(chId) {
  const cs = CARDS.filter(c => c.c === chId); let s = 0;
  cs.forEach(c => { const b = boxOf(c.id); s += b === 3 ? 1 : b === 2 ? .5 : 0; });
  return cs.length ? s / cs.length : 0;
}
const zMastery = z => { const ch = CHUNKS.filter(c => c.z === z); return ch.reduce((a, c) => a + mastery(c.id), 0) / ch.length; };
function streak() {
  const d = new Date(); let n = 0;
  if (!S.days[ymd(d)]) d.setDate(d.getDate() - 1);
  while (S.days[ymd(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function daysLeft() {
  const t = new Date(), a = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
  const b = parseYmd(TEST_DAY);
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - a) / 864e5);
}

/* ---------- XP i dukaty ---------- */
function bump(el, text, cls) {
  if (!el) return;
  el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  const f = document.createElement('span'); f.className = 'xpf' + (cls ? ' ' + cls : ''); f.textContent = text; el.appendChild(f);
  setTimeout(() => f.remove(), 900);
}
function renderHud() { $('#xpv').textContent = S.xp + ' XP'; }
function addXp(n) {
  S.xp += n; S.days[ymd(new Date())] = 1; save(); renderHud(); bump($('#xp'), '+' + n);
}
function addCoins(n) {
  S.coins = Math.max(0, S.coins + n); if (S.coins > S.coinsMax) S.coinsMax = S.coins; save();
  const w = $('#coins'); if (w) { w.textContent = S.coins; $('#coins-l').textContent = plural(S.coins, 'dukat', 'dukaty', 'dukatów'); bump(w.parentElement, (n > 0 ? '+' : '') + n, n < 0 ? 'neg' : 'gold'); }
}

/* ---------- komunikat na dole ekranu ---------- */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}

/* ---------- dźwięki (WebAudio, startują dopiero po kliknięciu) ---------- */
let AC = null;
function ensureAudio() {
  try { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); } if (AC && AC.state === 'suspended') AC.resume(); } catch (e) {}
}
function tone(freq, start, dur, type = 'sine', vol = .16) {
  const t = AC.currentTime + start, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + .05);
}
function sfx(kind) {
  if (!S.sound) return;
  ensureAudio(); if (!AC) return;
  try {
    if (kind === 'ok') { tone(660, 0, .12); tone(990, .09, .18); }
    else if (kind === 'bad') tone(196, 0, .25, 'triangle', .15);
    else if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .2, 'triangle', .14));
    else if (kind === 'jackpot') [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * .08, .22, 'triangle', .14));
    else if (kind === 'bell') { tone(660, 0, .3); tone(880, .24, .45); }
    else if (kind === 'tick') tone(1400, 0, .025, 'square', .04);
  } catch (e) {}
}

/* ---------- timer skupienia ---------- */
const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
const ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z" fill="currentColor"/></svg>';
const T = {state: 'idle', end: 0, left: 0, len: 900, iv: null};
const BREAK_TIPS = [
  'Wstań i porządnie się przeciągnij.',
  'Zrób 10 przysiadów albo pajacyków.',
  'Napij się wody i przejdź się po pokoju.',
  'Popatrz przez okno w dal przez 20 sekund.',
  'Rozruszaj barki i szyję, potrząśnij dłońmi.'
];
const mmss = s => Math.floor(s / 60) + ':' + pad(s % 60);
function drawTimer() {
  const b = $('#timerBtn');
  if (T.state === 'idle') {
    b.className = 'tbtn'; b.innerHTML = ICON_PLAY + S.block + ' min';
    b.setAttribute('aria-label', 'Zacznij blok skupienia: ' + S.block + ' minut');
    $('#timerReset').hidden = true; $('#tprog').style.width = '0';
  } else {
    b.className = 'tbtn' + (T.state === 'run' ? ' run' : '');
    b.innerHTML = (T.state === 'run' ? ICON_PAUSE : ICON_PLAY) + mmss(T.left);
    b.setAttribute('aria-label', (T.state === 'run' ? 'Pauza' : 'Wznów') + ', zostało ' + mmss(T.left));
    $('#timerReset').hidden = false;
    $('#tprog').style.width = (100 * (1 - T.left / T.len)) + '%';
  }
}
function startFocus() {
  ensureAudio(); closeBreak();
  T.len = S.block * 60; T.left = T.len; T.end = Date.now() + T.len * 1000; T.state = 'run';
  clearInterval(T.iv); T.iv = setInterval(tick, 500); drawTimer();
}
function tick() {
  if (T.state !== 'run') return;
  T.left = Math.max(0, Math.round((T.end - Date.now()) / 1000));
  if (T.left <= 0) { clearInterval(T.iv); T.state = 'idle'; drawTimer(); sfx('bell'); addXp(15); openBreak(); return; }
  drawTimer();
}
function stopTimer() { clearInterval(T.iv); T.state = 'idle'; drawTimer(); }
function toggleTimer() {
  if (T.state === 'idle') startFocus();
  else if (T.state === 'run') { T.state = 'pause'; T.left = Math.max(0, Math.round((T.end - Date.now()) / 1000)); drawTimer(); }
  else { ensureAudio(); T.state = 'run'; T.end = Date.now() + T.left * 1000; clearInterval(T.iv); T.iv = setInterval(tick, 500); drawTimer(); }
}
const B = {iv: null, end: 0};
function openBreak() {
  $('#breakTip').textContent = pick(BREAK_TIPS);
  $('#breakTitle').textContent = 'Przerwa na ruch';
  $('#breakModal').hidden = false;
  B.end = Date.now() + 180000; clearInterval(B.iv);
  const run = () => {
    const l = Math.max(0, Math.round((B.end - Date.now()) / 1000));
    $('#breakLeft').textContent = mmss(l);
    if (l <= 0) { clearInterval(B.iv); sfx('bell'); $('#breakTitle').textContent = 'Przerwa skończona'; $('#breakTip').textContent = 'Wracamy? Jeden krótki blok i masz kolejne punkty.'; }
  };
  run(); B.iv = setInterval(run, 500);
  $('#breakNext').focus();
}
function closeBreak() { clearInterval(B.iv); $('#breakModal').hidden = true; }

/* ---------- czytanie na głos ---------- */
const canSpeak = 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
function speechStop() { if (canSpeak) { try { speechSynthesis.cancel(); } catch (e) {} } }
function speak(text, btn) {
  if (!canSpeak) return;
  try {
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); if (btn) btn.textContent = 'Czytaj na głos'; return; }
    const u = new SpeechSynthesisUtterance(text); u.lang = 'pl-PL'; u.rate = .95;
    const v = speechSynthesis.getVoices().find(x => /^pl/i.test(x.lang)); if (v) u.voice = v;
    u.onend = u.onerror = () => { if (btn) btn.textContent = 'Czytaj na głos'; };
    speechSynthesis.speak(u); if (btn) btn.textContent = 'Zatrzymaj czytanie';
  } catch (e) {}
}
const chunkText = ch => ch.title + '. ' + ch.items.map(it => (it.act ? it.act + ', ' + it.date + '. ' : '') + it.p.map(plain).join(' ')).join(' ');

/* ---------- fiszki: wspólny silnik (Fiszki + „Zakryj i sprawdź się”) ---------- */
let keyHandler = null;
function runCards(host, list, onDone, onRate) {
  list = list.slice(); let i = 0, flipped = false; const tally = {1: 0, 2: 0, 3: 0}; const again = new Set();
  function draw() {
    if (i >= list.length) { keyHandler = null; onDone(tally, host); return; }
    const c = list[i], ch = CH[c.c];
    host.innerHTML = `<div class="fc z-${ch.z}">
      <div class="fc-top"><span class="chip">${ZSHORT[ch.z]}</span><span class="fc-t">${esc(ch.s)}</span><span class="fc-n">${i + 1} / ${list.length}</span></div>
      <button type="button" class="flash" data-flip>
        <span class="fq">${fmt(c.q)}</span>
        ${flipped ? `<span class="fa">${fmt(c.a)}</span>` : '<span class="hint">Odpowiedz w głowie albo na głos, potem dotknij karty.<kbd>Spacja</kbd></span>'}
      </button>
      <div class="rate" ${flipped ? '' : 'hidden'}>
        <button type="button" class="btn r-bad" data-r="1">Nie wiem<kbd>1</kbd></button>
        <button type="button" class="btn" data-r="2">Prawie<kbd>2</kbd></button>
        <button type="button" class="btn r-ok" data-r="3">Wiem<kbd>3</kbd></button>
      </div></div>`;
  }
  function flip() { if (!flipped) { flipped = true; draw(); } }
  function rate(r) {
    if (!flipped) return;
    const c = list[i]; S.cards[c.id] = {b: r, t: Date.now()}; tally[r]++;
    if (r === 1 && !again.has(c.id)) { again.add(c.id); list.push(c); }
    addXp(r === 3 ? 5 : r === 2 ? 3 : 1);
    if (onRate) onRate();
    i++; flipped = false; draw();
  }
  host.onclick = e => {
    if (e.target.closest('[data-flip]')) flip();
    const rb = e.target.closest('[data-r]'); if (rb) rate(+rb.dataset.r);
  };
  keyHandler = e => {
    if ((e.key === ' ' || e.key === 'Enter') && !flipped) { e.preventDefault(); flip(); }
    else if (e.key === '1' || e.key === '2' || e.key === '3') rate(+e.key);
  };
  draw();
}

/* ---------- wspólne pytanie wielokrotnego wyboru (quiz + gry) ---------- */
function mcCard(q, ans, extra) {
  const answered = ans !== null && ans !== undefined;
  const ch = CH[q.c];
  const opts = q.opts.map((o, k) => {
    let cls = 'opt' + (q.two ? ' z-' + (o === ZNAME.ru ? 'ru' : 'pr') : '');
    if (answered) cls += o === q.ok ? ' is-ok' : k === ans ? ' is-bad' : ' dim';
    return `<button type="button" class="${cls}" data-o="${k}" ${answered ? 'disabled' : ''}>${q.two ? '' : `<span class="key">${k + 1}</span>`}<span>${fmt(o)}</span></button>`;
  }).join('');
  return `<div class="card q-card ${q.two ? '' : 'z-' + ch.z}"><span class="q-label">${esc(q.label)}${q.two ? '' : ' · ' + ZSHORT[ch.z]}</span>
    <p class="q-text">${fmt(q.text)}</p>
    <div class="opts${q.two ? ' two' : ''}">${opts}</div>${extra || ''}</div>`;
}
/* Jedno pytanie w podanym miejscu; done(ok) po odpowiedzi. */
function askMC(host, q, done) {
  let ans = null;
  const fb = () => {
    if (ans === null) return '';
    return q.opts[ans] === q.ok
      ? '<div class="fb"><p><b class="ok-t">Dobrze!</b></p></div>'
      : `<div class="fb"><p><b class="bad-t">Nie tym razem.</b> Dobra odpowiedź: <b>${fmt(q.ok)}</b></p></div>`;
  };
  const draw = () => { host.innerHTML = mcCard(q, ans, fb()); };
  const answer = k => {
    if (ans !== null) return;
    ans = k; const ok = q.opts[k] === q.ok;
    sfx(ok ? 'ok' : 'bad'); if (ok) addXp(10);
    draw(); keyHandler = null; done(ok);
  };
  host.onclick = e => { const o = e.target.closest('[data-o]'); if (o && !o.disabled) answer(+o.dataset.o); };
  keyHandler = e => { const k = +e.key - 1; if (ans === null && k >= 0 && k < q.opts.length) answer(k); };
  draw();
  host.scrollIntoView({block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth'});
}
