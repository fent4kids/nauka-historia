'use strict';
/* =====================================================================
   GRY („kasyno” bez prawdziwych pieniędzy): dukaty zdobywa się tylko
   dobrymi odpowiedziami. Automat, ruletka dat, wcześniej/później,
   pary (memory), „Rosja czy Prusy?” na czas.
   ===================================================================== */

const G = {g: null, filter: 'all'};
const GAMES = [
  {id: 'slot', icon: '7', t: 'Automat', x: 'Postaw dukaty. Bębny ruszą dopiero po dobrej odpowiedzi.'},
  {id: 'wheel', icon: '◎', t: 'Ruletka dat', x: 'Dobra odpowiedź = obrót. Koło losuje rok – powiedz, co się wtedy stało.'},
  {id: 'hilo', icon: '⇅', t: 'Wcześniej czy później', x: 'Seria kart z wydarzeniami. Ile ustawisz po kolei bez błędu?'},
  {id: 'memory', icon: '▦', t: 'Pary', x: 'Odkrywaj karty i łącz lata z wydarzeniami.'},
  {id: 'speed', icon: '⇆', t: 'Rosja czy Prusy?', x: '60 sekund. Szybko przypisz hasło do zaboru.'}
];
const bestText = id => id === 'hilo' ? (S.best.hilo ? `Rekord: ${S.best.hilo}` : '')
  : id === 'memory' ? (S.best.memory ? `Rekord: ${S.best.memory} ruchów` : '')
  : id === 'speed' ? (S.best.speed ? `Rekord: ${S.best.speed} pkt` : '') : '';

function stopGames() {
  clearInterval(SP.iv); if (SP.phase === 'run') SP.phase = 'ready';
  clearTimeout(HL.timer); if (HL.reveal && !HL.over && HL.a) { HL.a = HL.b; HL.b = hiloPickB(HL.a); HL.reveal = false; HL.ok = null; }
  MM.lock = false; MM.open = [];
  /* pytanie porzucone w połowie: odblokuj automat i ruletkę (stawka przepada) */
  if (SL.phase === 'q') { SL.phase = null; SL.busy = false; SL.msg = 'Pytanie przerwane – stawka przepadła.'; SL.cls = 'bad'; }
  if (WH.phase === 'q' || WH.phase === 'q2') { WH.phase = null; WH.busy = false; WH.msg = 'Pytanie przerwane.'; WH.cls = 'bad'; }
}

function renderGry() {
  const host = $('#v-gry');
  stopGames();
  const scope = `<div class="seg" role="group" aria-label="Zakres pytań">${[['all', 'Wszystko'], ['ru', 'Rosja'], ['pr', 'Prusy']].map(([k, l]) => `<button type="button" data-gf="${k}" aria-pressed="${G.filter === k}">${l}</button>`).join('')}</div>`;
  host.innerHTML = `<div class="vhead"><h1 class="vh">Gry</h1><div class="wallet" title="Dukaty"><span class="coin" aria-hidden="true"></span><b id="coins">${S.coins}</b><span id="coins-l">${plural(S.coins, 'dukat', 'dukaty', 'dukatów')}</span></div></div>
    <p class="lede">Dukaty zdobywasz tylko dobrymi odpowiedziami. To gra do nauki – prawdziwych pieniędzy tu nie ma.</p>
    <div class="row between">${scope}<button type="button" class="btn btn-sm" data-earn>Zarób +10 dukatów</button></div>
    <div id="earn-box"></div>
    <div id="game-area" class="stack"></div>`;
  renderGame();
}
function renderGame() {
  const area = $('#game-area'); if (!area) return;
  keyHandler = null;
  if (!G.g) {
    area.innerHTML = `<div class="games">${GAMES.map(g => `<button type="button" class="gcard" data-game="${g.id}"><span class="gicon" aria-hidden="true">${g.icon}</span><span class="gt">${g.t}</span><span class="gx">${g.x}</span><span class="gb">${bestText(g.id)}</span></button>`).join('')}</div>
      <p class="muted small">Rekord dukatów: ${S.coinsMax}. Gdy dukaty się skończą, „Zarób +10” zawsze działa – wystarczy dobra odpowiedź.</p>`;
    return;
  }
  const back = '<button type="button" class="btn btn-sm" data-game="">← Wszystkie gry</button>';
  if (G.g === 'slot') { area.innerHTML = back + slotHTML(); }
  else if (G.g === 'wheel') { area.innerHTML = back + wheelHTML(); }
  else if (G.g === 'hilo') { if (!HL.a) hiloNew(); area.innerHTML = back + '<div id="hilo-host"></div>'; hiloDraw(); }
  else if (G.g === 'memory') { if (!MM.cards.length || MM.filter !== G.filter) memNew(); area.innerHTML = back + '<div id="mem-host"></div>'; memDraw(); }
  else if (G.g === 'speed') { area.innerHTML = back + '<div id="speed-host"></div>'; speedDraw(); }
}

/* ---------- Zarób dukaty ---------- */
function earn() {
  const box = $('#earn-box');
  askMC(box, randomQuestion(G.filter), ok => {
    if (ok) addCoins(10);
    box.insertAdjacentHTML('beforeend', `<div class="row" style="margin-top:10px"><button type="button" class="btn btn-sm btn-primary" data-earn>${ok ? 'Jeszcze jedno (+10)' : 'Spróbuj jeszcze raz'}</button><button type="button" class="btn btn-sm" data-earnclose>Zamknij</button></div>`);
  });
}

/* ---------- AUTOMAT ---------- */
const SYMS = [{s: '7', w: 1, m: 25}, {s: '♛', w: 2, m: 12}, {s: '★', w: 3, m: 8}, {s: '♦', w: 4, m: 5}, {s: '♣', w: 5, m: 4}];
const SL = {bet: 10, busy: false, phase: null, last: ['7', '★', '♦'], msg: '', cls: ''};
const symIdx = s => SYMS.findIndex(x => x.s === s);
const symSpan = s => `<span class="sym s${symIdx(s)}">${s}</span>`;
function weightedSym() { const tot = SYMS.reduce((a, x) => a + x.w, 0); let r = Math.random() * tot; for (const x of SYMS) { if ((r -= x.w) < 0) return x.s; } return SYMS[SYMS.length - 1].s; }
function slotHTML() {
  return `<div class="table slot">
    <div class="reels">${[0, 1, 2].map(i => `<div class="reel"><div class="strip" id="strip${i}">${symSpan(SL.last[i])}</div></div>`).join('')}</div>
    <p class="slot-msg ${SL.cls}" id="slot-msg" aria-live="polite">${SL.msg || 'Wybierz stawkę i zakręć. Najpierw pytanie – dobra odpowiedź uruchamia bębny.'}</p>
    <div class="bets" role="group" aria-label="Stawka">${[5, 10, 25, 50].map(b => `<button type="button" class="chipbtn c${b}" data-bet="${b}" aria-pressed="${SL.bet === b}" ${SL.busy ? 'disabled' : ''}>${b}</button>`).join('')}</div>
    <button type="button" class="btn btn-gold btn-big" data-spin ${SL.busy ? 'disabled' : ''}>Zakręć za ${SL.bet}</button>
    <details class="pay"><summary>Wygrane</summary><table><tbody>
      ${SYMS.map(x => `<tr><td>${x.s} ${x.s} ${x.s}</td><td>× ${x.m}</td></tr>`).join('')}<tr><td>dowolna para</td><td>× 2</td></tr></tbody></table></details>
  </div><div id="slot-q"></div>`;
}
function slotMsg(msg, cls) { SL.msg = msg; SL.cls = cls || ''; const m = $('#slot-msg'); if (m) { m.textContent = msg; m.className = 'slot-msg ' + SL.cls; } }
function slotLock(on) { SL.busy = on; $$('#game-area [data-spin], #game-area [data-bet]').forEach(b => { b.disabled = on; }); }
function slotSpin() {
  if (SL.busy) return;
  if (S.coins < SL.bet) { slotMsg('Za mało dukatów. Zarób je przyciskiem „Zarób +10” albo zmniejsz stawkę.', 'bad'); return; }
  ensureAudio(); addCoins(-SL.bet); slotLock(true);
  slotMsg(`Postawione: ${SL.bet}. Odpowiedz, żeby zakręcić!`, '');
  SL.phase = 'q';
  askMC($('#slot-q'), randomQuestion(G.filter), ok => {
    if (!ok) { SL.phase = null; slotMsg(`Zła odpowiedź – ${duk(SL.bet)} przepada. Następnym razem!`, 'bad'); slotLock(false); return; }
    SL.phase = 'spin';
    slotMsg('Kręcimy…', '');
    spinReels(res => {
      SL.phase = null;
      const [a, b, c] = res;
      const mult = a === b && b === c ? SYMS[symIdx(a)].m : (a === b || b === c || a === c) ? 2 : 0;
      if (mult) {
        addCoins(SL.bet * mult); sfx(mult >= 12 ? 'jackpot' : 'win');
        slotMsg(`${mult >= 25 ? 'JACKPOT! ' : 'Wygrana! '}${a} ${b} ${c} → +${duk(SL.bet * mult)} (×${mult})`, 'win');
      } else slotMsg(`${a} ${b} ${c} – tym razem nic. Dobra odpowiedź i tak dała +10 XP.`, '');
      slotLock(false);
      if (S.coins < 5) slotMsg(SL.msg + ' Dukaty się skończyły – „Zarób +10” je odda.', SL.cls);
    });
  });
}
function spinReels(cb) {
  const res = [0, 1, 2].map(weightedSym);
  const instant = reducedMotion();
  const first = $('#strip0 .sym'); const H = first ? first.getBoundingClientRect().height : 88;
  res.forEach((sym, i) => {
    const strip = $('#strip' + i); if (!strip) return;
    const n = 14 + i * 6; let html = symSpan(SL.last[i]);
    for (let k = 0; k < n; k++) html += symSpan(weightedSym());
    html += symSpan(sym);
    strip.innerHTML = html; strip.style.transition = 'none'; strip.style.transform = 'translateY(0)'; void strip.offsetHeight;
    const dur = instant ? 0 : 900 + i * 380;
    strip.style.transition = `transform ${dur}ms cubic-bezier(.12,.75,.25,1)`;
    strip.style.transform = `translateY(${-(n + 1) * H}px)`;
    if (!instant) setTimeout(() => sfx('tick'), dur);
  });
  setTimeout(() => {
    res.forEach((s, i) => { const st = $('#strip' + i); if (st) { st.style.transition = 'none'; st.style.transform = 'translateY(0)'; st.innerHTML = symSpan(s); } });
    SL.last = res; cb(res);
  }, instant ? 30 : 900 + 2 * 380 + 120);
}

/* ---------- RULETKA DAT ---------- */
const MULTS = [2, 3, 2, 4, 2, 3, 2, 5, 2, 3, 4];
const WHEEL = uniq(DATES.map(d => d.y)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || a.length - b.length)
  .map((y, i) => ({y, label: y.replace(/^(\d{4})–\d\d(\d\d)$/, '$1–$2'), z: CH[DATES.find(d => d.y === y).c].z, m: MULTS[i % MULTS.length]}));
const WH = {bet: 10, busy: false, phase: null, angle: 0, msg: '', cls: ''};
function wheelSVG() {
  const n = WHEEL.length, a = 360 / n, R = 148;
  const pt = (deg, r) => { const t = deg * Math.PI / 180; return [(r * Math.sin(t)).toFixed(2), (-r * Math.cos(t)).toFixed(2)]; };
  const segs = WHEEL.map((s, i) => {
    const [x1, y1] = pt(i * a, R), [x2, y2] = pt((i + 1) * a, R), mid = (i + .5) * a;
    return `<path class="seg-${s.z}" d="M0 0 L${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2} Z"/>
      <text class="segt-${s.z}" transform="rotate(${mid.toFixed(2)}) translate(0 ${-R * .66}) rotate(-90)" text-anchor="middle" dominant-baseline="middle">${s.label}</text>`;
  }).join('');
  return `<svg id="wheel-svg" viewBox="-160 -160 320 320" role="img" aria-label="Koło z latami z materiału" style="transform:rotate(${WH.angle}deg)">
    <circle r="156" class="wheel-rim"/>${segs}<circle r="30" class="wheel-hub"/></svg>`;
}
function wheelHTML() {
  return `<div class="table wheel">
    <div class="wheel-wrap"><span class="pointer" aria-hidden="true"></span>${wheelSVG()}</div>
    <p class="slot-msg ${WH.cls}" id="wheel-msg" aria-live="polite">${WH.msg || 'Dobra odpowiedź = obrót koła. Wylosowany rok ma mnożnik – powiedz, co się wtedy stało, a wygrana się mnoży.'}</p>
    <div class="bets" role="group" aria-label="Stawka">${[5, 10, 25, 50].map(b => `<button type="button" class="chipbtn c${b}" data-wbet="${b}" aria-pressed="${WH.bet === b}" ${WH.busy ? 'disabled' : ''}>${b}</button>`).join('')}</div>
    <button type="button" class="btn btn-gold btn-big" data-wspin ${WH.busy ? 'disabled' : ''}>Zakręć za ${WH.bet}</button>
  </div><div id="wheel-q"></div>`;
}
function wheelMsg(msg, cls) { WH.msg = msg; WH.cls = cls || ''; const m = $('#wheel-msg'); if (m) { m.textContent = msg; m.className = 'slot-msg ' + WH.cls; } }
function wheelLock(on) { WH.busy = on; $$('#game-area [data-wspin], #game-area [data-wbet]').forEach(b => { b.disabled = on; }); }
function yearQuestion(y) {
  const evs = DATES.filter(d => d.y === y), corr = pick(evs);
  const dis = shuffle(DATES.filter(d => d.y !== y)).slice(0, 3).map(d => d.e);
  return {key: 'wy' + y, label: 'Co łączy się z tym rokiem?', text: y, opts: shuffle([corr.e].concat(dis)), ok: corr.e, c: corr.c};
}
function wheelSpin() {
  if (WH.busy) return;
  if (S.coins < WH.bet) { wheelMsg('Za mało dukatów. Zarób je przyciskiem „Zarób +10” albo zmniejsz stawkę.', 'bad'); return; }
  ensureAudio(); addCoins(-WH.bet); wheelLock(true);
  wheelMsg(`Postawione: ${WH.bet}. Odpowiedz, żeby zakręcić kołem!`, '');
  WH.phase = 'q';
  askMC($('#wheel-q'), randomQuestion(G.filter), ok => {
    if (!ok) { WH.phase = null; wheelMsg(`Zła odpowiedź – ${duk(WH.bet)} przepada.`, 'bad'); wheelLock(false); return; }
    WH.phase = 'spin';
    const n = WHEEL.length, a = 360 / n, k = Math.floor(Math.random() * n);
    const jitter = (Math.random() - .5) * a * .6;
    WH.angle = Math.ceil(WH.angle / 360) * 360 + 360 * 5 + (360 - (k + .5) * a - jitter);
    const svg = $('#wheel-svg'), instant = reducedMotion();
    if (svg) { svg.style.transition = instant ? 'none' : 'transform 3.4s cubic-bezier(.15,.7,.2,1)'; svg.style.transform = `rotate(${WH.angle}deg)`; }
    wheelMsg('Koło się kręci…', '');
    setTimeout(() => {
      const seg = WHEEL[k], wq = $('#wheel-q');
      if (!wq || current !== 'gry' || G.g !== 'wheel') { WH.phase = null; WH.busy = false; addCoins(WH.bet); WH.msg = `Gra przerwana – stawka (${WH.bet}) wraca.`; return; }
      WH.phase = 'q2';
      wheelMsg(`Wypadło: ${seg.y} · mnożnik ×${seg.m}. Co się wtedy stało?`, 'win'); sfx('tick');
      askMC(wq, yearQuestion(seg.y), ok2 => {
        WH.phase = null;
        if (ok2) { addCoins(WH.bet * seg.m); sfx('win'); wheelMsg(`Trafione! ${seg.y} → +${duk(WH.bet * seg.m)} (×${seg.m}).`, 'win'); }
        else { addCoins(WH.bet); wheelMsg(`Nie tym razem – stawka (${WH.bet}) wraca do Ciebie.`, ''); }
        wheelLock(false);
      });
    }, instant ? 50 : 3500);
  });
}

/* ---------- WCZEŚNIEJ CZY PÓŹNIEJ ---------- */
const HL = {a: null, b: null, streak: 0, reveal: false, over: false, timer: null, ok: null};
function hiloPool() { return TL.filter(t => zOK(t, G.filter)); }
function hiloPickB(a) { return pick(hiloPool().filter(t => Math.floor(t.s) !== Math.floor(a.s))); }
function hiloNew() { const p = hiloPool(); HL.a = pick(p); HL.b = hiloPickB(HL.a); HL.streak = 0; HL.reveal = false; HL.over = false; HL.ok = null; }
function hcard(t, showYear) {
  return `<div class="hcard z-${t.z}"><span class="chip">${ZSHORT[t.z]}</span><span class="hy${showYear ? '' : ' q'}">${showYear ? esc(t.y) : '? ? ? ?'}</span><span class="he">${fmt(t.e)}</span></div>`;
}
function hiloDraw() {
  const h = $('#hilo-host'); if (!h) return;
  const over = HL.over;
  h.innerHTML = `<div class="table">
    <div class="hilo">${hcard(HL.a, true)}<span class="hvs" aria-hidden="true">vs</span>${hcard(HL.b, HL.reveal)}</div>
    <p class="slot-msg ${HL.ok === true ? 'win' : HL.ok === false ? 'bad' : ''}" aria-live="polite">${over ? `Koniec serii: ${HL.streak}. Rekord: ${S.best.hilo}.` : HL.ok === true ? 'Dobrze! +3 dukaty' : 'Drugie wydarzenie było wcześniej czy później? (liczy się pierwszy rok)'}</p>
    ${over ? '<button type="button" class="btn btn-gold btn-big" data-hlnew>Jeszcze raz</button>'
      : `<div class="big2"><button type="button" class="btn" data-hl="-1" ${HL.reveal ? 'disabled' : ''}>← Wcześniej</button><button type="button" class="btn" data-hl="1" ${HL.reveal ? 'disabled' : ''}>Później →</button></div>`}
    <p class="small" style="color:var(--on-felt)">Seria: <b>${HL.streak}</b> · Rekord: <b>${S.best.hilo}</b></p></div>`;
  keyHandler = e => {
    if (HL.over) { if (e.key === 'Enter') { hiloNew(); hiloDraw(); } return; }
    if (e.key === 'ArrowLeft') hiloAnswer(-1); else if (e.key === 'ArrowRight') hiloAnswer(1);
  };
}
function hiloAnswer(dir) {
  if (HL.reveal || HL.over) return;
  const ok = dir < 0 ? HL.b.s < HL.a.s : HL.b.s > HL.a.s;
  HL.reveal = true; HL.ok = ok;
  if (ok) {
    HL.streak++; addCoins(3); addXp(2); sfx('ok');
    hiloDraw();
    HL.timer = setTimeout(() => { HL.a = HL.b; HL.b = hiloPickB(HL.a); HL.reveal = false; HL.ok = null; hiloDraw(); }, 1100);
  } else {
    sfx('bad'); HL.over = true;
    if (HL.streak > S.best.hilo) { S.best.hilo = HL.streak; save(); }
    hiloDraw();
  }
}

/* ---------- PARY ---------- */
const MM = {cards: [], open: [], matched: new Set(), moves: 0, lock: false, done: false, filter: null};
function memNew() {
  const chosen = [], ys = new Set();
  for (const t of shuffle(TL.filter(t => zOK(t, G.filter)))) { if (ys.has(t.y)) continue; ys.add(t.y); chosen.push(t); if (chosen.length === 6) break; }
  MM.cards = shuffle(chosen.flatMap((t, i) => [{p: i, k: 'y', txt: t.y, z: t.z}, {p: i, k: 'e', txt: t.sh, z: t.z}]));
  MM.open = []; MM.matched = new Set(); MM.moves = 0; MM.lock = false; MM.done = false; MM.filter = G.filter;
}
function memDraw() {
  const h = $('#mem-host'); if (!h) return;
  keyHandler = null;
  h.innerHTML = `<div class="table">
    <p class="slot-msg ${MM.done ? 'win' : ''}" aria-live="polite">${MM.done ? `Wszystkie pary w ${MM.moves} ruchach! +${duk(MM.reward)}` : 'Odkryj dwie karty: rok i pasujące wydarzenie.'}</p>
    <div class="mgrid">${MM.cards.map((c, i) => {
      const up = MM.open.includes(i) || MM.matched.has(c.p);
      return `<button type="button" class="mcard z-${c.z}${up ? ' up' : ''}${up && c.k === 'y' ? ' y' : ''}${MM.matched.has(c.p) ? ' matched' : ''}" data-mc="${i}" aria-label="${up ? esc(c.txt) : 'Zakryta karta ' + (i + 1)}" ${MM.matched.has(c.p) ? 'disabled' : ''}>${up ? esc(c.txt) : ''}</button>`;
    }).join('')}</div>
    <p class="small" style="color:var(--on-felt)">Ruchy: <b>${MM.moves}</b>${S.best.memory ? ` · Rekord: <b>${S.best.memory}</b>` : ''}</p>
    ${MM.done ? '<button type="button" class="btn btn-gold btn-big" data-memnew>Nowa plansza</button>' : ''}</div>`;
}
function memFlip(i) {
  if (MM.lock || MM.done || MM.open.includes(i) || MM.matched.has(MM.cards[i].p)) return;
  MM.open.push(i);
  if (MM.open.length === 2) {
    MM.moves++;
    const [a, b] = MM.open;
    if (MM.cards[a].p === MM.cards[b].p && a !== b) {
      MM.matched.add(MM.cards[a].p); MM.open = []; sfx('ok'); addXp(2);
      if (MM.matched.size === MM.cards.length / 2) {
        MM.done = true; const reward = Math.max(5, 40 - 3 * (MM.moves - 6));
        MM.reward = reward; addCoins(reward); addXp(10); sfx('win');
        if (!S.best.memory || MM.moves < S.best.memory) { S.best.memory = MM.moves; save(); }
      }
    } else {
      MM.lock = true; memDraw();
      setTimeout(() => { MM.open = []; MM.lock = false; if (current === 'gry' && G.g === 'memory') memDraw(); }, 950);
      return;
    }
  }
  memDraw();
}

/* ---------- ROSJA CZY PRUSY? (60 s) ---------- */
const SP = {phase: 'ready', score: 0, right: 0, wrong: 0, left: 60, end: 0, iv: null, queue: [], cur: null, flash: '', reward: 0};
function speedPool() {
  const seen = new Set(), out = [];
  SORT.map(s => ({t: s.t, z: CH[s.c].z})).concat(DATES.map(d => ({t: d.sh, z: CH[d.c].z}))).forEach(x => { if (!seen.has(x.t)) { seen.add(x.t); out.push(x); } });
  return out;
}
function speedStart() {
  ensureAudio();
  SP.phase = 'run'; SP.score = 0; SP.right = 0; SP.wrong = 0; SP.flash = ''; SP.queue = shuffle(speedPool()); SP.cur = SP.queue.pop();
  SP.end = Date.now() + 60000; SP.left = 60; clearInterval(SP.iv);
  SP.iv = setInterval(() => {
    SP.left = Math.max(0, Math.ceil((SP.end - Date.now()) / 1000));
    const bar = $('#sp-bar'); if (bar) bar.style.width = (SP.left / 60 * 100) + '%';
    const lt = $('#sp-left'); if (lt) lt.textContent = SP.left + ' s';
    if (SP.left <= 0) speedOver();
  }, 200);
  speedDraw();
}
function speedOver() {
  clearInterval(SP.iv); SP.phase = 'over';
  SP.reward = Math.max(0, SP.score);
  if (SP.reward) addCoins(SP.reward);
  addXp(Math.max(1, SP.right));
  if (SP.score > S.best.speed) { S.best.speed = SP.score; save(); }
  sfx('bell'); if (current === 'gry' && G.g === 'speed') speedDraw();
}
function speedAnswer(z) {
  if (SP.phase !== 'run') return;
  if (z === SP.cur.z) { SP.score++; SP.right++; SP.flash = ''; sfx('tick'); }
  else { SP.score = Math.max(0, SP.score - 1); SP.wrong++; SP.flash = `„${SP.cur.t}” – to ${ZNAME[SP.cur.z].toLowerCase()}`; sfx('bad'); }
  if (!SP.queue.length) SP.queue = shuffle(speedPool());
  SP.cur = SP.queue.pop();
  speedDraw(!!SP.flash);
}
function speedDraw(shake) {
  const h = $('#speed-host'); if (!h) return;
  if (SP.phase === 'ready') {
    h.innerHTML = `<div class="table"><p class="slot-msg">Hasło pojawia się na środku. Dotknij zaboru, do którego pasuje. Dobrze: +1, źle: −1. Masz 60 sekund.</p>
      <p class="small" style="color:var(--on-felt)">Na komputerze: strzałki ← i →.${S.best.speed ? ` Rekord: <b>${S.best.speed}</b>.` : ''}</p>
      <button type="button" class="btn btn-gold btn-big" data-spstart>Start</button></div>`;
    keyHandler = e => { if (e.key === 'Enter') speedStart(); };
    return;
  }
  if (SP.phase === 'over') {
    h.innerHTML = `<div class="table"><span class="count-big" style="color:var(--gold)">${SP.score}</span>
      <p class="slot-msg win">Trafienia: ${SP.right} · Pomyłki: ${SP.wrong} · +${duk(SP.reward)}</p>
      <p class="small" style="color:var(--on-felt)">Rekord: <b>${S.best.speed}</b></p>
      <button type="button" class="btn btn-gold btn-big" data-spstart>Jeszcze raz</button></div>`;
    keyHandler = e => { if (e.key === 'Enter') speedStart(); };
    return;
  }
  h.innerHTML = `<div class="table">
    <div class="tbar2"><i id="sp-bar" style="width:${SP.left / 60 * 100}%"></i></div>
    <div class="row between" style="width:100%;color:var(--on-felt)"><span>Punkty: <b>${SP.score}</b></span><span id="sp-left">${SP.left} s</span></div>
    <div class="speed-card${shake ? ' shake' : ''}" aria-live="polite">${esc(SP.cur.t)}</div>
    <p class="slot-msg bad" style="min-height:1.5em">${esc(SP.flash)}</p>
    <div class="big2"><button type="button" class="btn z-ru opt-z" data-sp="ru">← Zabór rosyjski</button><button type="button" class="btn z-pr opt-z" data-sp="pr">Zabór pruski →</button></div></div>`;
  keyHandler = e => { if (e.key === 'ArrowLeft' || e.key === '1') speedAnswer('ru'); else if (e.key === 'ArrowRight' || e.key === '2') speedAnswer('pr'); };
}

function initGames() {
  const host = $('#v-gry');
  host.addEventListener('click', e => {
    const t = e.target;
    const gm = t.closest('[data-game]');
    if (gm) { stopGames(); G.g = gm.dataset.game || null; renderGame(); scrollTo(0, 0); return; }
    const gf = t.closest('[data-gf]');
    if (gf) { G.filter = gf.dataset.gf; HL.a = null; MM.cards = []; renderGry(); return; }
    if (t.closest('[data-earn]')) { earn(); return; }
    if (t.closest('[data-earnclose]')) { $('#earn-box').innerHTML = ''; renderGame(); return; }
    const b = t.closest('[data-bet]'); if (b && !SL.busy) { SL.bet = +b.dataset.bet; $$('#game-area [data-bet]').forEach(x => x.setAttribute('aria-pressed', x === b)); const s = $('#game-area [data-spin]'); if (s) s.textContent = `Zakręć za ${SL.bet}`; return; }
    if (t.closest('[data-spin]')) { slotSpin(); return; }
    const wb = t.closest('[data-wbet]'); if (wb && !WH.busy) { WH.bet = +wb.dataset.wbet; $$('#game-area [data-wbet]').forEach(x => x.setAttribute('aria-pressed', x === wb)); const s = $('#game-area [data-wspin]'); if (s) s.textContent = `Zakręć za ${WH.bet}`; return; }
    if (t.closest('[data-wspin]')) { wheelSpin(); return; }
    const hl = t.closest('[data-hl]'); if (hl) { hiloAnswer(+hl.dataset.hl); return; }
    if (t.closest('[data-hlnew]')) { hiloNew(); hiloDraw(); return; }
    const mc = t.closest('[data-mc]'); if (mc) { memFlip(+mc.dataset.mc); return; }
    if (t.closest('[data-memnew]')) { memNew(); memDraw(); return; }
    if (t.closest('[data-spstart]')) { speedStart(); return; }
    const sp = t.closest('[data-sp]'); if (sp) speedAnswer(sp.dataset.sp);
  });
}
