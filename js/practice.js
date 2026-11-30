'use strict';
/* =====================================================================
   ĆWICZENIA: Fiszki (Leitner), Quiz (zamknięte + Egzaminator AI),
   Z głowy (przypominanie całego kawałka, z opcjonalnym sprawdzeniem AI).
   ===================================================================== */

/* ---------- FISZKI ---------- */
const F = {filter: 'all'};
function pickCards(f) {
  const pool = CARDS.filter(c => f === 'rev' ? [1, 2].includes(boxOf(c.id)) : f === 'all' || CH[c.c].z === f);
  const pri = c => { const b = boxOf(c.id); return b === 1 ? 0 : b === 0 ? 1 : b === 2 ? 2 : 3; };
  const seen = c => (S.cards[c.id] && S.cards[c.id].t) || 0;
  return shuffle(shuffle(pool).sort((a, b) => pri(a) - pri(b) || seen(a) - seen(b)).slice(0, 10));
}
function boxStats() {
  const pool = CARDS.filter(c => F.filter === 'all' || F.filter === 'rev' || CH[c.c].z === F.filter);
  const n = b => pool.filter(c => boxOf(c.id) === b).length;
  return `<span><i style="background:var(--surface-2);border:1px solid var(--line)"></i>Nowe <b>${n(0)}</b></span>
    <span><i style="background:var(--bad)"></i>Nie wiem <b>${n(1)}</b></span>
    <span><i style="background:var(--muted)"></i>Prawie <b>${n(2)}</b></span>
    <span><i style="background:var(--ok)"></i>Wiem <b>${n(3)}</b></span>`;
}
function renderFiszki() {
  const host = $('#v-fiszki');
  host.innerHTML = `<div class="vhead"><h1 class="vh">Fiszki</h1>
      <div class="seg" role="group" aria-label="Które fiszki">${[['all', 'Wszystkie'], ['ru', 'Rosja'], ['pr', 'Prusy'], ['rev', 'Do powtórki']].map(([k, l]) => `<button type="button" data-ff="${k}" aria-pressed="${F.filter === k}">${l}</button>`).join('')}</div></div>
    <p class="lede">Przeczytaj pytanie, odpowiedz w głowie albo na głos, odwróć kartę i oceń się uczciwie. „Nie wiem” wraca jeszcze w tej samej sesji i jako pierwsze następnym razem.</p>
    <div class="boxes" id="boxes">${boxStats()}</div>
    <div id="fc-host"></div>`;
  startFc();
}
function startFc() {
  const h = $('#fc-host'); const list = pickCards(F.filter);
  if (!list.length) { keyHandler = null; h.innerHTML = '<div class="card done-card"><p class="big">Nic do powtórki.</p><p>Nie masz kart z „Nie wiem” ani „Prawie”. Wybierz „Wszystkie”, żeby utrwalić.</p></div>'; return; }
  runCards(h, list, (t, host) => {
    host.innerHTML = `<div class="card done-card"><span class="eyebrow">Sesja skończona</span><p class="big">Wiem: ${t[3]} · Prawie: ${t[2]} · Nie wiem: ${t[1]}</p>
      <p class="muted">Opanowane w sumie: ${CARDS.filter(c => boxOf(c.id) === 3).length} z ${CARDS.length}.</p>
      <div class="row"><button type="button" class="btn btn-primary" data-fc-again>Kolejne 10</button><a class="btn" href="#gry">Gry</a></div></div>`;
  }, () => { const b = $('#boxes'); if (b) b.innerHTML = boxStats(); });
}

/* ---------- generator pytań (quiz + gry) ---------- */
const GEN = {
  dA(f) {
    const d = pick(DATES.filter(x => zOK(x, f))); const isR = d.y.includes('–');
    const others = uniq(DATES.map(x => x.y)).filter(y => y !== d.y);
    const dis = shuffle(others.filter(y => y.includes('–') === isR)).concat(shuffle(others.filter(y => y.includes('–') !== isR))).slice(0, 3);
    return {key: 'dA' + d.e, label: 'Który rok?', text: d.qa || d.e, opts: shuffle([d.y].concat(dis)), ok: d.y, c: d.c};
  },
  dB(f) {
    const d = pick(DATES.filter(x => zOK(x, f) && !x.nb));
    const dis = shuffle(DATES.filter(x => x.y !== d.y && !x.nb)).slice(0, 3).map(x => x.e);
    return {key: 'dB' + d.e, label: 'Co wydarzyło się w tym roku?', text: d.y, opts: shuffle([d.e].concat(dis)), ok: d.e, c: d.c};
  },
  num(f) {
    const n = pick(NUMS.filter(x => zOK(x, f)));
    const dis = n.alt ? n.alt : shuffle(NUMS.filter(x => !x.alt && x.a !== n.a).map(x => x.a)).slice(0, 3);
    return {key: 'n' + n.q, label: 'Liczby', text: n.q, opts: shuffle([n.a].concat(dis)), ok: n.a, c: n.c};
  },
  tA(f) {
    const t = pick(TERMS.filter(x => zOK(x, f)));
    const same = shuffle(TERMS.filter(x => x !== t && CH[x.c].z === CH[t.c].z)), rest = shuffle(TERMS.filter(x => CH[x.c].z !== CH[t.c].z));
    return {key: 'tA' + t.n, label: 'Jak to się nazywa?', text: t.d, opts: shuffle([t.n].concat(same.concat(rest).slice(0, 3).map(x => x.n))), ok: t.n, c: t.c};
  },
  tB(f) {
    const t = pick(TERMS.filter(x => zOK(x, f)));
    const same = shuffle(TERMS.filter(x => x !== t && CH[x.c].z === CH[t.c].z)), rest = shuffle(TERMS.filter(x => CH[x.c].z !== CH[t.c].z));
    return {key: 'tB' + t.n, label: 'Co to było?', text: t.n, opts: shuffle([t.d].concat(same.concat(rest).slice(0, 3).map(x => x.d))), ok: t.d, c: t.c};
  },
  sort() {
    const s = pick(SORT);
    return {key: 's' + s.t, label: 'Który zabór?', text: s.t, opts: [ZNAME.ru, ZNAME.pr], ok: ZNAME[CH[s.c].z], c: s.c, two: true};
  }
};
function randomQuestion(f) {
  const types = f === 'all' ? ['dA', 'dA', 'dB', 'num', 'tA', 'tB', 'sort'] : ['dA', 'dA', 'dB', 'num', 'tA', 'tB'];
  return GEN[pick(types)](f);
}
function buildRound(f) {
  const types = f === 'all' ? ['dA', 'dA', 'dB', 'num', 'num', 'tA', 'tB', 'tA', 'sort', 'sort'] : ['dA', 'dA', 'dB', 'num', 'num', 'tA', 'tB', 'tA', 'dA', 'tB'];
  const out = [], used = new Set();
  shuffle(types).forEach(t => { let q, n = 0; do { q = GEN[t](f); n++; } while (used.has(q.key) && n < 40); used.add(q.key); out.push(q); });
  return out;
}

/* ---------- QUIZ ---------- */
const Q = {filter: 'all', tab: 'mc', run: null};
function renderQuiz() {
  const host = $('#v-quiz');
  host.innerHTML = `<div class="vhead"><h1 class="vh">Quiz</h1>
      <div class="seg" role="group" aria-label="Rodzaj">${[['mc', 'Zamknięte'], ['exam', 'Egzaminator']].map(([k, l]) => `<button type="button" data-qtab="${k}" aria-pressed="${Q.tab === k}">${l}</button>`).join('')}</div></div>
    <div class="seg" role="group" aria-label="Zakres">${[['all', 'Wszystko'], ['ru', 'Rosja'], ['pr', 'Prusy']].map(([k, l]) => `<button type="button" data-qf="${k}" aria-pressed="${Q.filter === k}">${l}</button>`).join('')}</div>
    <div id="quiz-host" class="stack"></div>`;
  if (Q.tab === 'exam') examDraw(); else quizDraw();
}
function quizDraw() {
  const host = $('#quiz-host'); if (!host) return;
  const R = Q.run;
  if (!R) {
    host.innerHTML = `<div class="card done-card"><span class="eyebrow">Runda = 10 pytań</span>
      <p class="big">Daty, liczby, pojęcia i „który zabór?”.</p>
      <p class="muted">Od razu widzisz, czy dobrze. Dobra odpowiedź: +10 XP, za serię bonus.${S.quizBest ? ` Najlepszy wynik: <b>${S.quizBest} / 10</b>.` : ''}</p>
      <div class="row"><button type="button" class="btn btn-primary" data-qstart>Start<kbd>Enter</kbd></button></div></div>`;
    keyHandler = e => { if (e.key === 'Enter') { e.preventDefault(); quizStart(); } };
    return;
  }
  if (R.i >= R.qs.length) { quizEnd(); return; }
  const q = R.qs[R.i], answered = R.ans !== null;
  const dots = R.qs.map((_, k) => `<i class="${k < R.i ? (R.res[k] ? 'ok' : 'bad') : k === R.i ? 'now' : ''}"></i>`).join('');
  let fb = '';
  if (answered) {
    fb = R.res[R.i]
      ? `<div class="fb"><p><b class="ok-t">Dobrze!</b>${R.combo >= 3 ? ` Seria ${R.combo} z rzędu.` : ''}</p></div>`
      : `<div class="fb"><p><b class="bad-t">Nie tym razem.</b> Dobra odpowiedź: <b>${fmt(q.ok)}</b></p>
         <div class="row"><button type="button" class="btn btn-primary" data-next>Dalej<kbd>Enter</kbd></button><a class="btn" href="#nauka" data-chunk="${q.c}">Przeczytaj ten kawałek</a></div></div>`;
  }
  host.innerHTML = `<div class="q-top"><div class="qdots" aria-label="Pytanie ${R.i + 1} z ${R.qs.length}">${dots}</div><span class="combo" ${R.combo >= 2 ? '' : 'hidden'}>Seria ×${R.combo}</span></div>
    ${mcCard(q, answered ? R.ans : null, fb)}`;
  keyHandler = e => {
    if (!answered) { const k = +e.key - 1; if (k >= 0 && k < q.opts.length) quizAnswer(k); }
    else if (e.key === 'Enter' && !R.res[R.i]) { e.preventDefault(); quizNext(); }
  };
}
function quizStart() { Q.run = {qs: buildRound(Q.filter), i: 0, ans: null, res: [], combo: 0, best: 0, score: 0}; quizDraw(); }
function quizAnswer(k) {
  const R = Q.run; if (!R || R.ans !== null) return;
  const q = R.qs[R.i]; const ok = q.opts[k] === q.ok;
  R.ans = k; R.res[R.i] = ok; sfx(ok ? 'ok' : 'bad');
  if (ok) { R.score++; R.combo++; R.best = Math.max(R.best, R.combo); addXp(10 + Math.min(R.combo - 1, 5) * 2); }
  else R.combo = 0;
  quizDraw();
  if (ok) { const i = R.i; setTimeout(() => { if (Q.run === R && R.i === i && R.ans !== null && current === 'quiz' && Q.tab === 'mc') quizNext(); }, 950); }
}
function quizNext() { const R = Q.run; if (!R) return; R.i++; R.ans = null; quizDraw(); }
function quizEnd() {
  const R = Q.run, host = $('#quiz-host');
  if (!R.saved) { R.saved = true; S.quizBest = Math.max(S.quizBest || 0, R.score); save(); addCoins(R.score * 2); }
  const msg = R.score === 10 ? 'Komplet! Tak trzymaj.' : R.score >= 8 ? 'Bardzo dobrze.' : R.score >= 5 ? 'Nieźle. Przejrzyj pomyłki poniżej na spokojnie.' : 'To dopiero rozgrzewka. Przejrzyj pomyłki i zagraj jeszcze raz.';
  const wrong = R.qs.filter((_, k) => !R.res[k]);
  host.innerHTML = `<div class="card done-card"><span class="eyebrow">Koniec rundy</span>
    <div class="score"><span class="count-big">${R.score}</span><span>/ ${R.qs.length}</span></div>
    <p>${msg}</p><p class="muted">Najdłuższa seria: ${R.best}. Najlepszy wynik: ${S.quizBest} / 10. Bonus do kasyna: +${duk(R.score * 2)}.</p>
    ${wrong.length ? `<h3 class="sec-h">Do poprawki</h3><ul class="wrong">${wrong.map(q => `<li class="z-${CH[q.c].z}"><span class="q-label">${esc(q.label)}</span><br>${fmt(q.text)}<br>→ <b>${fmt(q.ok)}</b></li>`).join('')}</ul>` : ''}
    <div class="row"><button type="button" class="btn btn-primary" data-qstart>Nowa runda<kbd>Enter</kbd></button><a class="btn" href="#gry">Gry</a></div></div>`;
  keyHandler = e => { if (e.key === 'Enter') { e.preventDefault(); quizStart(); } };
}

/* ---------- EGZAMINATOR (pytania otwarte) ---------- */
const E = {order: null, filter: null, pos: 0, text: {}, res: {}, err: {}, model: {}, busy: false};
function examList() {
  if (!E.order || E.filter !== Q.filter) {
    E.filter = Q.filter;
    E.order = shuffle(OPEN.map((_, i) => i).filter(i => Q.filter === 'all' || OPEN[i].c.every(c => CH[c].z === Q.filter)));
    E.pos = 0;
  }
  return E.order;
}
function examDraw() {
  const host = $('#quiz-host'); if (!host) return;
  keyHandler = null;
  const list = examList(), idx = list[E.pos], oq = OPEN[idx];
  const zs = uniq(oq.c.map(c => CH[c].z));
  const r = E.res[idx];
  const entriesOf = ids => ids.flatMap(id => entries(CH[id]));
  host.innerHTML = `<div class="card exam ${zs.length === 1 ? 'z-' + zs[0] : ''}">
      <div class="row between"><span class="q-label">Pytanie otwarte · ${E.pos + 1} / ${list.length}</span><span class="row">${zs.map(z => `<span class="chip z-${z}">${ZSHORT[z]}</span>`).join('')}</span></div>
      <p class="q-text">${esc(oq.q)}</p>
      <label class="eyebrow" for="exam-text">Twoja odpowiedź (pełnymi zdaniami albo w punktach)</label>
      <textarea id="exam-text" placeholder="Napisz tak, jak na sprawdzianie…">${esc(E.text[idx] || '')}</textarea>
      <div class="row">
        ${aiReady() ? `<button type="button" class="btn btn-primary" data-exam="grade" ${E.busy ? 'disabled' : ''}>Oceń (AI)</button>` : '<button type="button" class="btn btn-sm" data-openai>Dodaj klucz Gemini, żeby AI oceniało</button>'}
        <button type="button" class="btn" data-exam="model">${E.model[idx] ? 'Ukryj' : 'Pokaż'}, co powinno się znaleźć</button>
        <button type="button" class="btn" data-exam="next">Następne pytanie →</button>
      </div>
      ${E.busy ? aiLoadHTML('AI czyta odpowiedź i ocenia…') : ''}
      ${E.err[idx] ? aiErrorHTML(E.err[idx]) : ''}
    </div>
    ${r ? `<div class="card exam-res">
      <div class="score"><span class="count-big">${r.punkty}</span><span>/ 5 pkt</span></div>
      <p><b>${esc(r.ocena)}</b></p>
      ${r.dobrze.length ? `<h4 class="ok-t">Dobrze</h4><ul class="pts">${r.dobrze.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${r.brakuje.length ? `<h4>Brakuje</h4><ul class="pts">${r.brakuje.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${r.bledy.length ? `<h4 class="bad-t">Pomyłki</h4><ul class="pts">${r.bledy.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <details><summary class="eyebrow">Wzorcowa odpowiedź na 5 pkt</summary><p style="margin-top:8px">${esc(r.wzorcowa)}</p></details>
    </div>` : ''}
    ${E.model[idx] ? `<div class="card"><span class="eyebrow">Co powinno się znaleźć (z materiału)</span><ul class="pts" style="margin-top:10px">${entriesOf(oq.c).map(x => `<li>${fmt(x)}</li>`).join('')}</ul></div>` : ''}`;
}
async function examGrade() {
  const list = examList(), idx = list[E.pos], oq = OPEN[idx];
  const ans = (E.text[idx] || '').trim();
  if (ans.length < 15) { E.err[idx] = new AiError('short', 'Napisz trochę więcej – przynajmniej jedno pełne zdanie.'); examDraw(); return; }
  E.busy = true; E.err[idx] = null; examDraw();
  try {
    const r = await aiGrade(oq, ans.slice(0, 4000));
    r.punkty = Math.max(0, Math.min(5, Math.round(+r.punkty || 0)));
    ['dobrze', 'brakuje', 'bledy'].forEach(k => { if (!Array.isArray(r[k])) r[k] = []; });
    E.res[idx] = r; S.best.exam = Math.max(S.best.exam || 0, r.punkty); save();
    addXp(5 + r.punkty * 4); addCoins(r.punkty * 3); sfx(r.punkty >= 4 ? 'win' : 'ok');
  } catch (e) { E.err[idx] = e; }
  E.busy = false;
  if (current === 'quiz' && Q.tab === 'exam') examDraw();
}

/* ---------- Z GŁOWY ---------- */
const RC = {id: null, phase: 'pick', text: {}, checked: [], part: new Set(), note: null, busy: false, err: null};
function entries(ch) {
  const out = [];
  ch.items.forEach(it => { if (it.act) out.push(`**${it.act}** – ${it.date}`); it.p.forEach(p => out.push(p)); });
  return out;
}
function renderPamiec() {
  const host = $('#v-pamiec'); keyHandler = null;
  const head = '<div class="vhead"><h1 class="vh">Z głowy</h1></div>';
  if (RC.phase === 'pick' || !RC.id) {
    const grp = z => `<span class="chip z-${z}" style="justify-self:start">${ZNAME[z]}</span>` + CHUNKS.filter(c => c.z === z).map(c => {
      const b = S.recall[c.id];
      return `<button type="button" class="z-${c.z}" data-rc="${c.id}"><span>${esc(c.s)}<small class="muted"> · ${esc(c.title)}</small></span><span class="best${b == null ? ' none' : ''}">${b == null ? 'jeszcze nie' : 'najlepiej ' + pct(b)}</span></button>`;
    }).join('');
    host.innerHTML = head + `<p class="lede">Wybierz kawałek i wypisz o nim wszystko, co pamiętasz – bez zaglądania. Potem odhaczysz, co się udało${aiReady() ? ' (albo AI zrobi to za Ciebie)' : ''}. To najmocniejsze ćwiczenie przed sprawdzianem.</p>
      <div class="pick">${grp('ru')}${grp('pr')}</div>`;
    return;
  }
  const ch = CH[RC.id], list = entries(ch);
  if (RC.phase === 'write') {
    host.innerHTML = head + `<div class="card z-${ch.z} stack">
      <span class="chip" style="justify-self:start">${ZNAME[ch.z]}</span>
      <h2 class="big">${esc(ch.title)}</h2>
      <p>Napisz wszystko, co pamiętasz. Hasła wystarczą. Możesz też mówić na głos albo pisać na kartce.</p>
      <p class="muted small">Do przypomnienia: ${list.length} ${plural(list.length, 'rzecz', 'rzeczy', 'rzeczy')}.</p>
      <label class="eyebrow" for="recall-text">Twoje notatki</label>
      <textarea id="recall-text" placeholder="np. 1864 – Komitet Urządzający…">${esc(RC.text[ch.id] || '')}</textarea>
      <div class="row">
        ${aiReady() ? `<button type="button" class="btn btn-primary" data-rcai ${RC.busy ? 'disabled' : ''}>Sprawdź z AI</button><button type="button" class="btn" data-rcgo="check">Sprawdź sam</button>`
          : '<button type="button" class="btn btn-primary" data-rcgo="check">Sprawdź</button>'}
        <button type="button" class="btn" data-rcgo="pick">Inny kawałek</button></div>
      ${RC.busy ? aiLoadHTML('AI porównuje notatki z materiałem…') : ''}
      ${RC.err ? aiErrorHTML(RC.err) : ''}</div>`;
    return;
  }
  if (RC.phase === 'check') {
    const mine = (RC.text[ch.id] || '').trim();
    host.innerHTML = head + `<div class="card z-${ch.z} stack">
      <span class="chip" style="justify-self:start">${esc(ch.s)}</span>
      <h2 class="big">${RC.note ? 'AI zaznaczyło, co jest w notatkach' : 'Zaznacz, co udało się przypomnieć'}</h2>
      ${RC.note ? `<div class="ai-note"><p>${esc(RC.note.komentarz)}</p>${RC.note.bledy.length ? `<p class="bad-t" style="margin-top:6px"><b>Pomyłki:</b></p><ul class="pts">${RC.note.bledy.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<p class="small muted" style="margin-top:6px">Możesz poprawić zaznaczenia, jeśli AI się pomyliło.</p></div>` : ''}
      ${mine ? `<div><span class="eyebrow">Twoje notatki</span><div class="mytext">${esc(mine)}</div></div>` : ''}
      <div class="check">${list.map((x, k) => `<label class="${RC.part.has(k) && !RC.checked[k] ? 'part' : ''}"><input type="checkbox" id="rc-${ch.id}-${k}" data-rcc="${k}" ${RC.checked[k] ? 'checked' : ''}><span>${fmt(x)}${RC.part.has(k) ? ' <span class="tag">częściowo</span>' : ''}</span></label>`).join('')}</div>
      <div class="row"><button type="button" class="btn btn-primary" data-rcgo="done">Policz wynik</button><button type="button" class="btn" data-rcgo="write">Wróć do pisania</button></div></div>`;
    return;
  }
  const got = RC.checked.filter(Boolean).length, ratio = got / list.length;
  const missed = list.filter((_, k) => !RC.checked[k]);
  host.innerHTML = head + `<div class="card done-card z-${ch.z}">
    <span class="chip" style="justify-self:start">${esc(ch.s)}</span>
    <div class="score"><span class="count-big">${got}</span><span>/ ${list.length}</span></div>
    <p>${ratio === 1 ? 'Wszystko z głowy. Świetnie!' : ratio >= .7 ? 'Bardzo dużo zostało w głowie.' : ratio >= .4 ? 'Dobra baza. Przeczytaj brakujące punkty i spróbuj jeszcze raz za jakiś czas.' : 'Ten kawałek potrzebuje jeszcze jednego czytania. To normalne.'}</p>
    ${missed.length ? `<h3 class="sec-h">Tego zabrakło</h3><ul class="pts">${missed.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>` : ''}
    <div class="row"><a class="btn btn-primary" href="#nauka" data-chunk="${ch.id}">Przeczytaj ten kawałek</a><button type="button" class="btn" data-rcgo="again">Jeszcze raz</button><button type="button" class="btn" data-rcgo="pick">Inny kawałek</button></div></div>`;
}
async function recallAi() {
  const ch = CH[RC.id], list = entries(ch), notes = (RC.text[ch.id] || '').trim();
  if (notes.length < 5) { RC.err = new AiError('short', 'Najpierw napisz coś w notatkach – choćby kilka haseł.'); renderPamiec(); return; }
  RC.busy = true; RC.err = null; renderPamiec();
  try {
    const r = await aiCheckRecall(ch, notes.slice(0, 4000), list);
    const ok = new Set((r.zaliczone || []).filter(i => Number.isInteger(i) && i >= 0 && i < list.length));
    RC.checked = list.map((_, k) => ok.has(k));
    RC.part = new Set((r.czesciowo || []).filter(i => Number.isInteger(i) && i >= 0 && i < list.length && !ok.has(i)));
    RC.note = {komentarz: r.komentarz || '', bledy: Array.isArray(r.bledy) ? r.bledy : []};
    RC.phase = 'check';
  } catch (e) { RC.err = e; }
  RC.busy = false;
  if (current === 'pamiec') { renderPamiec(); scrollTo(0, 0); }
}

function initPractice() {
  $('#v-fiszki').addEventListener('click', e => {
    const f = e.target.closest('[data-ff]'); if (f) { F.filter = f.dataset.ff; renderFiszki(); return; }
    if (e.target.closest('[data-fc-again]')) startFc();
  });
  const qv = $('#v-quiz');
  qv.addEventListener('click', e => {
    const t = e.target;
    const tab = t.closest('[data-qtab]'); if (tab) { Q.tab = tab.dataset.qtab; renderQuiz(); return; }
    const f = t.closest('[data-qf]'); if (f) { Q.filter = f.dataset.qf; Q.run = null; renderQuiz(); return; }
    if (t.closest('[data-qstart]')) { quizStart(); return; }
    const o = t.closest('[data-o]'); if (o && !o.disabled && Q.tab === 'mc') { quizAnswer(+o.dataset.o); return; }
    if (t.closest('[data-next]')) { quizNext(); return; }
    if (t.closest('[data-openai]')) { openAi(); return; }
    const ex = t.closest('[data-exam]');
    if (ex) {
      const list = examList(), idx = list[E.pos];
      if (ex.dataset.exam === 'grade') { if (!E.busy) examGrade(); }
      else if (ex.dataset.exam === 'model') { E.model[idx] = !E.model[idx]; examDraw(); }
      else if (ex.dataset.exam === 'next') { E.pos = (E.pos + 1) % list.length; examDraw(); scrollTo(0, 0); }
    }
  });
  qv.addEventListener('input', e => { if (e.target.id === 'exam-text') { const list = examList(); E.text[list[E.pos]] = e.target.value; } });

  const pv = $('#v-pamiec');
  pv.addEventListener('click', e => {
    const t = e.target;
    const c = t.closest('[data-rc]');
    if (c) { RC.id = c.dataset.rc; RC.phase = 'write'; RC.checked = []; RC.part = new Set(); RC.note = null; RC.err = null; renderPamiec(); scrollTo(0, 0); const ta = $('#recall-text'); if (ta) ta.focus({preventScroll: true}); return; }
    if (t.closest('[data-rcai]')) { if (!RC.busy) recallAi(); return; }
    const g = t.closest('[data-rcgo]'); if (!g) return;
    const to = g.dataset.rcgo;
    if (to === 'done') {
      const ch = CH[RC.id], n = entries(ch).length, got = RC.checked.filter(Boolean).length;
      S.recall[ch.id] = Math.max(S.recall[ch.id] || 0, got / n); save();
      addXp(3 * got + (got === n ? 10 : 0) + 2); addCoins(got);
    }
    if (to === 'check' && !RC.note) RC.checked = RC.checked || [];
    if (to === 'again') { RC.text[RC.id] = ''; RC.checked = []; RC.part = new Set(); RC.note = null; RC.phase = 'write'; }
    else if (to === 'write') { RC.note = null; RC.part = new Set(); RC.phase = 'write'; }
    else RC.phase = to;
    RC.err = null;
    renderPamiec(); scrollTo(0, 0);
  });
  pv.addEventListener('input', e => { if (e.target.id === 'recall-text') RC.text[RC.id] = e.target.value; });
  pv.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.rcc; if (k != null) RC.checked[+k] = e.target.checked; });
}
