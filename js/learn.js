'use strict';
/* =====================================================================
   NAUKA: po kawałku (z „Zakryj i sprawdź się” i pomocą AI),
   cały materiał na jednej stronie, oś czasu z zakrywaniem.
   ===================================================================== */

const L = {idx: 0, mode: 'one', check: false};
const O = {mode: 'show', open: new Set()};
const AIL = {busy: false, out: {}, token: 0};   // wyniki AI per kawałek (w pamięci)

function chunkHTML(ch, o = {}) {
  const list = p => `<ul class="pts">${p.map(x => `<li>${fmt(x)}</li>`).join('')}</ul>`;
  const body = ch.items[0].act
    ? `<div class="acts">${ch.items.map(it => `<div class="act"><div class="act-h"><span class="date">${esc(it.date)}</span><span class="name">${esc(it.act)}</span></div>${list(it.p)}</div>`).join('')}</div>`
    : list(ch.items[0].p);
  return `<article class="card chunk z-${ch.z}">
    <div class="chunk-top"><span class="chip">${ZNAME[ch.z]}</span><span class="muted small">kawałek ${ch.i + 1} z ${CHUNKS.length}</span></div>
    <div><p class="topic">${esc(ZTOPIC[ch.z])}</p><h2>${esc(ch.title)}</h2>${ch.sub ? `<p class="muted">${esc(ch.sub)}</p>` : ''}</div>
    ${body}
    ${o.actions ? `<div class="row actions"><button type="button" class="btn btn-primary" data-check>Zakryj i sprawdź się</button>${canSpeak ? '<button type="button" class="btn" data-speak>Czytaj na głos</button>' : ''}</div>` : ''}
    ${o.mini ? `<div class="row actions"><button type="button" class="btn btn-sm" data-check-at="${ch.i}">Sprawdź się z tego kawałka</button></div>` : ''}
  </article>`;
}

function renderNauka() {
  const host = $('#v-nauka');
  const lede = {one: 'Jeden kawałek naraz. Przeczytaj go (najlepiej na głos), potem zakryj i sprawdź, co zostało w głowie.',
    all: 'Cały materiał na jednej stronie – do szybkiego przejrzenia.',
    os: O.mode === 'show' ? 'Wszystkie daty z obu tabel na jednej osi. Kolor mówi, który zabór.' : 'Najpierw powiedz odpowiedź, potem dotknij szarego pola, żeby sprawdzić.'}[L.mode];
  host.innerHTML = `<div class="vhead"><h1 class="vh">Nauka</h1>
      <div class="seg" role="group" aria-label="Widok">${[['one', 'Po kawałku'], ['all', 'Wszystko'], ['os', 'Oś czasu']].map(([k, l]) => `<button type="button" data-lmode="${k}" aria-pressed="${L.mode === k}">${l}</button>`).join('')}</div></div>
    <p class="lede">${lede}</p>
    <div id="learn-body" class="stack"></div>`;
  renderLearnBody();
}

function renderLearnBody() {
  const body = $('#learn-body'); if (!body) return;
  speechStop();
  if (L.mode === 'os') { keyHandler = null; body.innerHTML = osHTML(); return; }
  if (L.mode === 'all') {
    keyHandler = null;
    body.innerHTML = ['ru', 'pr'].map(z => `<h2 class="group-h z-${z}"><span class="chip">${ZNAME[z]}</span>${esc(ZTOPIC[z].split(' · ')[1])}</h2>` +
      CHUNKS.filter(c => c.z === z).map(c => chunkHTML(c, {mini: true})).join('')).join('');
    return;
  }
  const ch = CHUNKS[L.idx];
  const dots = CHUNKS.map((c, k) => (k > 0 && c.z !== CHUNKS[k - 1].z ? '<span class="sep"></span>' : '') +
    `<button type="button" class="z-${c.z}${k === L.idx ? ' now' : ''}${mastery(c.id) >= .8 ? ' good' : ''}" data-goto="${k}" aria-label="Kawałek ${k + 1}: ${esc(c.s)}"${k === L.idx ? ' aria-current="true"' : ''}>${k + 1}</button>`).join('');
  body.innerHTML = `<nav class="cdots" aria-label="Kawałki materiału">${dots}</nav>
    <div id="learn-card"></div>
    <div id="ai-box-wrap"></div>
    <div class="row between"><button type="button" class="btn" data-step="-1" ${L.idx === 0 ? 'disabled' : ''}>← Poprzedni</button><button type="button" class="btn" data-step="1" ${L.idx === CHUNKS.length - 1 ? 'disabled' : ''}>Następny →</button></div>`;
  const lc = $('#learn-card');
  if (!L.check) { keyHandler = null; lc.innerHTML = chunkHTML(ch, {actions: true}); renderAiBox(); return; }
  lc.innerHTML = `<div class="check-head"><span class="eyebrow">Sprawdź się · ${esc(ch.s)}</span><button type="button" class="btn btn-sm" data-uncheck>Pokaż tekst</button></div><div id="lrun"></div>`;
  runCards($('#lrun'), shuffle(CARDS.filter(c => c.c === ch.id)), (t, h) => {
    const last = L.idx === CHUNKS.length - 1;
    h.innerHTML = `<div class="card done-card z-${ch.z}"><span class="chip" style="justify-self:start">${esc(ch.s)}</span>
      <p class="big">Kawałek sprawdzony.</p>
      <p>Wiem: <b>${t[3]}</b> · Prawie: <b>${t[2]}</b> · Nie wiem: <b>${t[1]}</b></p>
      ${t[1] ? '<p class="muted">Karty z „Nie wiem” wrócą w Fiszkach jako pierwsze.</p>' : ''}
      <div class="row">${last ? '<a class="btn btn-primary" href="#quiz">Wszystko przeczytane – quiz</a>' : '<button type="button" class="btn btn-primary" data-step="1">Następny kawałek →</button>'}
      <button type="button" class="btn" data-uncheck>Przeczytaj jeszcze raz</button></div></div>`;
  });
}

/* ---------- pomoc AI pod kawałkiem ---------- */
function renderAiBox() {
  const wrap = $('#ai-box-wrap'); if (!wrap) return;
  const ch = CHUNKS[L.idx];
  if (!aiReady()) {
    wrap.innerHTML = `<div class="card ai-box"><span class="eyebrow">Pomoc AI</span>
      <p class="muted">Z darmowym kluczem Gemini AI wyjaśni ten kawałek prościej, wymyśli skojarzenia do dat i odpowie na pytania.</p>
      <div class="row"><button type="button" class="btn btn-sm" data-openai>Dodaj klucz Gemini</button></div></div>`;
    return;
  }
  const res = AIL.out[ch.id] || (S.aiCache[ch.id] ? {explain: S.aiCache[ch.id]} : {});
  let out = '';
  if (res.loading) out = aiLoadHTML(res.loading);
  else if (res.error) out = aiErrorHTML(res.error);
  if (res.explain) {
    const r = res.explain;
    out += `<div class="ai-out z-${ch.z}">
      <p>${esc(r.wyjasnienie)}</p>
      ${r.skojarzenia && r.skojarzenia.length ? `<h4>Skojarzenia</h4><ul class="pts">${r.skojarzenia.map(s => `<li><b>${esc(s.fakt)}</b> – ${esc(s.skojarzenie)}</li>`).join('')}</ul>` : ''}
      ${r.pytanie ? `<p class="ai-note"><b>Zapytaj siebie na głos:</b> ${esc(r.pytanie)}</p>` : ''}
    </div>`;
  }
  if (res.answer) {
    out += `<div class="ai-out"><p class="eyebrow">Pytanie: ${esc(res.answer.q)}</p><p>${esc(res.answer.r.odpowiedz)}</p>
      ${res.answer.r.poza_materialem ? '<p class="small muted">Uwaga: tego nie ma w notatkach z lekcji – na sprawdzianie liczy się materiał z tabel.</p>' : ''}</div>`;
  }
  wrap.innerHTML = `<div class="card ai-box"><div class="row between"><span class="eyebrow">Pomoc AI · Gemini</span>${AI_LAST_MODEL ? `<span class="muted small">${esc(AI_LAST_MODEL)}</span>` : ''}</div>
    <div class="row"><button type="button" class="btn btn-sm" data-aiexplain ${AIL.busy ? 'disabled' : ''}>${res.explain ? 'Inne skojarzenia' : 'Wyjaśnij prościej + skojarzenia'}</button></div>
    <form class="askf" data-aiask><label class="sr" for="ai-q">Pytanie do AI o ten kawałek</label><input id="ai-q" type="text" autocomplete="off" placeholder="Zapytaj o ten kawałek, np. „co to katorga?”" ${AIL.busy ? 'disabled' : ''}><button type="submit" class="btn btn-sm" ${AIL.busy ? 'disabled' : ''}>Zapytaj</button></form>
    ${out}</div>`;
}
async function aiRun(kind, question) {
  const ch = CHUNKS[L.idx], id = ch.id, tok = ++AIL.token;
  const st = AIL.out[id] = Object.assign({}, AIL.out[id] || (S.aiCache[id] ? {explain: S.aiCache[id]} : {}));
  st.error = null; st.loading = kind === 'explain' ? 'AI tłumaczy i wymyśla skojarzenia…' : 'AI odpowiada…';
  AIL.busy = true; renderAiBox();
  try {
    if (kind === 'explain') { st.explain = await aiExplain(ch); S.aiCache[id] = st.explain; save(); }
    else st.answer = {q: question, r: await aiAsk(ch, question)};
    addXp(2);
  } catch (e) { st.error = e; }
  st.loading = null; AIL.busy = false;
  if (tok === AIL.token && current === 'nauka' && L.mode === 'one' && !L.check && CHUNKS[L.idx].id === id) renderAiBox();
}

/* ---------- oś czasu ---------- */
function osHTML() {
  const covE = O.mode === 'e', covY = O.mode === 'y';
  return `<div class="row between"><div class="seg" role="group" aria-label="Tryb osi">${[['show', 'Wszystko widać'], ['e', 'Zakryj wydarzenia'], ['y', 'Zakryj lata']].map(([k, l]) => `<button type="button" data-om="${k}" aria-pressed="${O.mode === k}">${l}</button>`).join('')}</div>
    <div class="legend"><span class="chip z-ru">${ZNAME.ru}</span><span class="chip z-pr">${ZNAME.pr}</span></div></div>
    <div class="card"><ol class="tl">${TL.map((t, k) => {
      const open = O.open.has(k);
      const yCls = covY && !open ? ' cov' : '', eCls = covE && !open ? ' cov' : '';
      return `<li class="z-${t.z}">
        ${covY ? `<button type="button" class="y${yCls}" data-tl="${k}" aria-label="${open ? esc(t.y) : 'Pokaż rok'}">${esc(t.y)}</button>` : `<span class="y">${esc(t.y)}</span>`}
        <span class="dot"></span>
        ${covE ? `<button type="button" class="e${eCls}" data-tl="${k}"${open ? '' : ' aria-label="Pokaż wydarzenie"'}><small>${ZSHORT[t.z]}</small>${fmt(t.e)}</button>` : `<div class="e"><small>${ZSHORT[t.z]}</small>${fmt(t.e)}</div>`}
      </li>`;
    }).join('')}</ol></div>
    ${O.mode !== 'show' ? `<div class="row"><button type="button" class="btn" data-oreset>Zakryj wszystko od nowa</button><span class="muted small">Odsłonięte: ${O.open.size} / ${TL.length}</span></div>` : ''}`;
}

function initLearn() {
  const host = $('#v-nauka');
  host.addEventListener('click', e => {
    const t = e.target;
    const m = t.closest('[data-lmode]'); if (m) { L.mode = m.dataset.lmode; L.check = false; renderNauka(); return; }
    const g = t.closest('[data-goto]'); if (g) { L.idx = +g.dataset.goto; L.check = false; renderLearnBody(); return; }
    const s = t.closest('[data-step]'); if (s) { L.idx = Math.min(CHUNKS.length - 1, Math.max(0, L.idx + +s.dataset.step)); L.check = false; renderLearnBody(); scrollTo(0, 0); return; }
    if (t.closest('[data-check]')) { L.check = true; renderLearnBody(); return; }
    const ca = t.closest('[data-check-at]'); if (ca) { L.mode = 'one'; L.idx = +ca.dataset.checkAt; L.check = true; renderNauka(); scrollTo(0, 0); return; }
    if (t.closest('[data-uncheck]')) { L.check = false; renderLearnBody(); return; }
    const sp = t.closest('[data-speak]'); if (sp) { speak(chunkText(CHUNKS[L.idx]), sp); return; }
    if (t.closest('[data-openai]')) { openAi(); return; }
    if (t.closest('[data-aiexplain]')) { if (!AIL.busy) aiRun('explain'); return; }
    const om = t.closest('[data-om]'); if (om) { O.mode = om.dataset.om; O.open.clear(); renderNauka(); return; }
    const tl = t.closest('[data-tl]'); if (tl) { const k = +tl.dataset.tl; if (!O.open.has(k)) { O.open.add(k); addXp(1); } renderLearnBody(); return; }
    if (t.closest('[data-oreset]')) { O.open.clear(); renderLearnBody(); }
  });
  host.addEventListener('submit', e => {
    if (!e.target.matches('[data-aiask]')) return;
    e.preventDefault();
    const q = ($('#ai-q').value || '').trim();
    if (q && !AIL.busy) aiRun('ask', q.slice(0, 400));
  });
}
