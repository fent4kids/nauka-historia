'use strict';
/* =====================================================================
   START: odliczanie, plan nauki (1 dzień / X dni / wszystko od razu),
   „co teraz”, kawałki z postępem, ustawienia AI i timera.
   ===================================================================== */

/* ---------- klocki planu ---------- */
const LEARN_GROUPS = [
  {t: 'Rusyfikacja: powstańcy i Królestwo', x: 'Kawałki: powstańcy, urzędy i prawo, generał-gubernator. Po każdym „Zakryj i sprawdź się”.', c: 'r1', z: 'ru', min: 20},
  {t: 'Rusyfikacja: szkoły i Kościół', x: 'Kawałki: szkoły, Kościół katolicki, Kościół unicki. Po każdym „Zakryj i sprawdź się”.', c: 'r3', z: 'ru', min: 20},
  {t: 'Germanizacja: Kościół, język, szkoły', x: 'Kawałki: Kulturkampf, walka z językiem polskim, szkoły.', c: 'g1', z: 'pr', min: 20},
  {t: 'Germanizacja: ziemia i Hakata', x: 'Kawałki: walka ekonomiczna, Hakata.', c: 'g4', z: 'pr', min: 15}
];
const learnStep = g => ({t: g.t, x: g.x, min: g.min, go: [{label: 'Nauka', v: 'nauka', c: g.c}]});
const GO = {
  fcRev: {label: 'Fiszki', v: 'fiszki', f: 'rev'},
  fcRu: {label: 'Fiszki', v: 'fiszki', f: 'ru'},
  fcPr: {label: 'Fiszki', v: 'fiszki', f: 'pr'},
  qAll: {label: 'Quiz', v: 'quiz', f: 'all'},
  qRu: {label: 'Quiz', v: 'quiz', f: 'ru'},
  qPr: {label: 'Quiz', v: 'quiz', f: 'pr'},
  os: {label: 'Oś czasu', v: 'nauka', mode: 'os', cover: 'e'},
  osShow: {label: 'Oś czasu', v: 'nauka', mode: 'os', cover: 'show'},
  recall: {label: 'Z głowy', v: 'pamiec'},
  exam: {label: 'Egzaminator', v: 'quiz', exam: true},
  slot: {label: 'Automat', v: 'gry', g: 'slot'},
  wheel: {label: 'Ruletka', v: 'gry', g: 'wheel'},
  hilo: {label: 'Wcześniej/później', v: 'gry', g: 'hilo'},
  memory: {label: 'Pary', v: 'gry', g: 'memory'},
  speed: {label: 'Rosja czy Prusy?', v: 'gry', g: 'speed'}
};
const ST = {
  warm: {t: 'Rozgrzewka: fiszki „Do powtórki”', x: 'Najpierw to, co ostatnio sprawiało kłopot.', min: 10, go: [GO.fcRev]},
  fixRu: {t: 'Utrwal Rosję', x: '10 fiszek „Rosja”, potem runda quizu „Rosja”.', min: 15, go: [GO.fcRu, GO.qRu]},
  fixPr: {t: 'Utrwal Prusy', x: '10 fiszek „Prusy”, potem runda quizu „Prusy”.', min: 15, go: [GO.fcPr, GO.qPr]},
  quizRu: {t: 'Quiz „Rosja”', x: 'Jedna runda – sprawdź, co zostało z rusyfikacji.', min: 5, go: [GO.qRu]},
  quizPr: {t: 'Quiz „Prusy”', x: 'Jedna runda – sprawdź, co zostało z germanizacji.', min: 5, go: [GO.qPr]},
  quizAll: {t: 'Quiz „Wszystko”', x: 'Runda 10 pytań z całego materiału.', min: 5, go: [GO.qAll]},
  dates: {t: 'Daty', x: 'Oś czasu z zakrytymi wydarzeniami, potem gra „Wcześniej czy później”.', min: 15, go: [GO.os, GO.hilo]},
  os: {t: 'Oś czasu z zakrytymi wydarzeniami', x: 'Powiedz, co się stało w danym roku, potem odsłoń.', min: 10, go: [GO.os]},
  memory: {t: 'Gra „Pary”', x: 'Połącz lata z wydarzeniami.', min: 5, go: [GO.memory]},
  speed: {t: 'Gra „Rosja czy Prusy?”', x: '60 sekund, jak najwięcej trafień.', min: 3, go: [GO.speed]},
  kasyno: {t: 'Kasyno', x: 'Automat i ruletka dat – zakręcić można tylko po dobrej odpowiedzi.', min: 15, go: [GO.slot, GO.wheel]},
  recall: {t: 'Z głowy', x: 'Wypisz z pamięci kawałki z najniższym procentem. Z kluczem Gemini AI sama sprawdzi notatki.', min: 20, go: [GO.recall]},
  recallRu: {t: 'Z głowy: rusyfikacja', x: 'Wypisz z pamięci kawałki o zaborze rosyjskim. Czego brakowało – przeczytaj jeszcze raz.', min: 20, go: [GO.recall]},
  recallPr: {t: 'Z głowy: germanizacja', x: 'Wypisz z pamięci kawałki o zaborze pruskim. Czego brakowało – przeczytaj jeszcze raz.', min: 20, go: [GO.recall]},
  exam: {t: 'Egzaminator', x: 'Pytania otwarte jak na sprawdzianie. Z kluczem Gemini dostajesz punkty i uwagi.', min: 15, go: [GO.exam]},
  evening: {t: 'Wieczorem: ostatnia runda', x: 'Quiz „Wszystko” i fiszki „Do powtórki”.', min: 20, go: [GO.qAll, GO.fcRev]},
  morning: {t: 'Rano przed sprawdzianem · 5 min', x: 'Szybki przegląd osi czasu. Bez nowego materiału.', min: 5, go: [GO.osShow]},
  sleep: {brk: 1, t: 'Sen', x: 'Normalna pora snu. Sen utrwala to, czego się uczysz – zarwana noc szkodzi bardziej, niż pomaga.'},
  brkLong: {brk: 1, t: 'Dłuższa przerwa · 15 min', x: 'Jedzenie, woda, ruch. Najlepiej bez telefonu – łatwo wsiąknąć.'},
  brk: {brk: 1, t: 'Przerwa · 5–10 min', x: 'Wstań, przejdź się, napij się wody.'}
};

function oneDaySteps() {
  return [learnStep(LEARN_GROUPS[0]), learnStep(LEARN_GROUPS[1]), ST.fixRu, ST.brkLong,
    learnStep(LEARN_GROUPS[2]), learnStep(LEARN_GROUPS[3]), ST.fixPr, ST.brk,
    ST.dates, ST.recall, ST.brk, ST.kasyno, ST.exam, ST.evening, ST.sleep, ST.morning];
}
function daysPlan(X) {
  const Ln = X <= 2 ? 1 : X <= 5 ? 2 : X <= 7 ? 3 : 4;
  const split = {1: [[0, 1, 2, 3]], 2: [[0, 1], [2, 3]], 3: [[0], [1], [2, 3]], 4: [[0], [1], [2], [3]]}[Ln];
  const days = [];
  split.forEach((gi, d) => {
    const steps = [];
    if (d > 0) steps.push(ST.warm);
    gi.forEach(i => steps.push(learnStep(LEARN_GROUPS[i])));
    if (gi.includes(1)) steps.push(ST.quizRu);
    if (gi.includes(3)) steps.push(ST.quizPr);
    if (Ln === 1) steps.push(ST.dates);
    days.push({title: 'Nowy materiał', steps});
  });
  const R = [
    {title: 'Daty', steps: [ST.warm, ST.os, ST.memory]},
    {title: 'Z głowy: rusyfikacja', steps: [ST.warm, ST.recallRu, ST.speed]},
    {title: 'Z głowy: germanizacja', steps: [ST.warm, ST.recallPr, ST.speed]},
    {title: 'Kasyno i quiz', steps: [ST.kasyno, ST.quizAll]},
    {title: 'Egzaminator', steps: [ST.warm, ST.exam]},
    {title: 'Próba generalna', steps: [ST.quizAll, ST.recall, ST.warm]}
  ];
  const rest = X - Ln;
  for (let k = 0; k < rest - 1; k++) days.push(R[k % R.length]);
  if (rest >= 1) days.push(rest === 1
    ? {title: 'Powtórka całości', steps: [ST.warm, ST.recall, ST.dates, ST.kasyno, ST.quizAll, ST.sleep]}
    : {title: 'Ostatnia, lekka powtórka', steps: [ST.os, ST.warm, ST.sleep]});
  return days;
}
function allSteps() {
  return CHUNKS.map(c => ({t: `Kawałek ${c.i + 1}: ${c.s}`, x: c.title + ' – przeczytaj i „Zakryj i sprawdź się”.', min: 6, go: [{label: 'Nauka', v: 'nauka', c: c.id}]}))
    .concat([ST.os, ST.quizAll, ST.kasyno, ST.recall]);
}
/* Model planu: {key, intro, days:[{title, date, steps:[{id,...}]}]} */
function planModel() {
  const today = ymd(new Date());
  const withIds = (steps, prefix) => steps.map((s, k) => Object.assign({}, s, {id: prefix + 's' + k}));
  if (S.planMode === 'days') {
    const X = S.planDays, start = S.planStart || today;
    return {mode: 'days', key: 'days' + X + '@' + start,
      intro: 'Materiał rozłożony na kilka dni: nowe kawałki na początku, potem powtórki z przerwami – tak zostaje w głowie najdłużej.',
      days: daysPlan(X).map((d, i) => ({title: d.title, date: addDays(start, i), steps: withIds(d.steps, 'd' + i)}))};
  }
  if (S.planMode === 'all') {
    return {mode: 'all', key: 'all',
      intro: 'Cały materiał jednym ciągiem, bez rozkładania. Co 2–3 kawałki zrób przerwę – timer na górze sam o niej przypomni.',
      days: [{title: 'Wszystko od razu', steps: withIds(allSteps(), 'a')}]};
  }
  return {mode: 'day', key: 'day',
    intro: 'Cały materiał w jeden dzień, w blokach po kilkanaście minut z przerwami. Każdy zabór wraca kilka razy w ciągu dnia – to powtórki rozłożone w czasie, tylko w skali jednego dnia.',
    days: [{title: 'Jeden dzień', steps: withIds(oneDaySteps(), 'o')}]};
}
let CUR_PLAN = null;
const doneKey = (P, s) => P.key + ':' + s.id;
function nextStep(P) {
  const today = ymd(new Date());
  for (const d of P.days) {
    if (P.mode === 'days' && d.date > today) break;
    for (const s of d.steps) if (!s.brk && !S.done[doneKey(P, s)]) return {d, s};
  }
  return null;
}

/* ---------- render ---------- */
let openAiSettings = false;
function stepHTML(P, s, isNext) {
  const done = !!S.done[doneKey(P, s)];
  if (s.brk) return `<li class="st brk"><div><div class="st-t">${esc(s.t)}</div><div class="st-x">${esc(s.x)}</div></div></li>`;
  return `<li class="st${done ? ' done' : ''}${isNext ? ' next' : ''}">
    <input type="checkbox" id="st-${esc(P.key)}-${s.id}" data-stepdone="${s.id}" ${done ? 'checked' : ''} aria-label="Zrobione: ${esc(s.t)}">
    <div><div class="st-t">${esc(s.t)}${s.min ? ` <span class="muted small">· ok. ${s.min} min</span>` : ''}</div><div class="st-x">${esc(s.x)}</div>
    <div class="row st-go">${s.go.map((g, k) => `<button type="button" class="btn btn-sm" data-go="${s.id}|${k}">${esc(g.label)}</button>`).join('')}</div></div></li>`;
}
function planHTML(P) {
  const nx = nextStep(P), today = ymd(new Date());
  const totalMin = P.days.reduce((a, d) => a + d.steps.reduce((b, s) => b + (s.min || 0), 0), 0);
  const doneCount = P.days.reduce((a, d) => a + d.steps.filter(s => !s.brk && S.done[doneKey(P, s)]).length, 0);
  const allCount = P.days.reduce((a, d) => a + d.steps.filter(s => !s.brk).length, 0);
  let controls = '';
  if (P.mode === 'days') {
    const last = P.days[P.days.length - 1].date;
    const warn = last > TEST_DAY ? '<p class="warn">Plan kończy się po sprawdzianie. Zmniejsz liczbę dni albo zacznij wcześniej.</p>'
      : last === TEST_DAY ? '<p class="warn">Ostatni dzień planu wypada w dniu sprawdzianu – lepiej o jeden dzień mniej.</p>' : '';
    controls = `<div class="row between">
      <div class="stepper"><span class="eyebrow">Liczba dni</span><button type="button" data-days="-1" aria-label="Mniej dni">−</button><output aria-live="polite">${S.planDays}</output><button type="button" data-days="1" aria-label="Więcej dni">+</button></div>
      <div class="row"><span class="muted small">od ${esc(shortFmt.format(parseYmd(P.days[0].date)))}</span><button type="button" class="btn btn-sm" data-plantoday>Zacznij od dziś</button></div></div>${warn}`;
  }
  const days = P.days.map(d => {
    const isToday = P.mode === 'days' && d.date === today;
    const head = P.mode === 'days'
      ? `<div class="day-h"><span>Dzień ${P.days.indexOf(d) + 1} · ${esc(d.title)}</span><span class="dd">${esc(shortFmt.format(parseYmd(d.date)))}${isToday ? ' · dziś' : ''}${d.date === TEST_DAY ? ' · sprawdzian!' : ''}</span></div>` : '';
    return `<div class="day${isToday ? ' today' : ''}">${head}<ol class="steps">${d.steps.map(s => stepHTML(P, s, nx && nx.s === s)).join('')}</ol></div>`;
  }).join('');
  return `<div class="card plan-card" id="plan">
    <div class="row between"><h2 class="sec-h">Plan nauki</h2><span class="muted small">${doneCount} / ${allCount} zrobione · ok. ${(Math.round(totalMin / 6) / 10).toLocaleString('pl-PL')} h nauki</span></div>
    <div class="seg" role="group" aria-label="Rodzaj planu">${[['day', 'Jeden dzień'], ['days', 'Na kilka dni'], ['all', 'Wszystko od razu']].map(([k, l]) => `<button type="button" data-pmode="${k}" aria-pressed="${S.planMode === k}">${l}</button>`).join('')}</div>
    <p class="muted">${esc(P.intro)}</p>
    ${controls}
    ${days}
  </div>`;
}
function nowHTML(P) {
  const nx = nextStep(P);
  if (!nx) {
    const msg = P.mode === 'days' ? 'Na dziś wszystko zrobione. Jutro kolejny dzień planu – albo zagraj w coś w zakładce Gry.' : 'Cały plan zrobiony. Zostają powtórki: fiszki „Do powtórki” i gry.';
    return `<div class="card today"><span class="eyebrow">Teraz</span><h2>Brawo!</h2><p>${msg}</p>
      <div class="row"><a class="btn btn-primary" href="#gry">Gry</a><a class="btn" href="#fiszki">Fiszki</a></div></div>`;
  }
  const s = nx.s;
  return `<div class="card today"><span class="eyebrow">Teraz${P.mode === 'days' ? ' · ' + esc(shortFmt.format(parseYmd(nx.d.date))) : ''}</span>
    <h2>${esc(s.t)}</h2><p>${esc(s.x)}</p>
    <div class="row">
      <button type="button" class="btn btn-primary" data-go="${s.id}|0" data-timer="1">${esc(s.go[0].label)} + blok ${S.block} min</button>
      ${s.go.map((g, k) => `<button type="button" class="btn" data-go="${s.id}|${k}">${esc(g.label)}</button>`).join('')}
    </div>
    <label class="donechk"><input type="checkbox" id="now-done" data-stepdone="${s.id}"> Zrobione – pokaż następny krok</label></div>`;
}
function aiSettingsHTML() {
  const k = aiKey();
  return `<details class="card" id="ai-settings" ${openAiSettings ? 'open' : ''}>
    <summary>AI (Gemini) – opcjonalnie${k ? ' · włączone' : ''}</summary>
    <div class="form">
      <p>Z darmowym kluczem Gemini strona dodatkowo:</p>
      <ul class="tips">
        <li><b>Nauka:</b> wyjaśnia kawałek prościej, wymyśla skojarzenia do dat i odpowiada na pytania.</li>
        <li><b>Z głowy:</b> sama sprawdza, co z kawałka jest w Twoich notatkach, i wyłapuje pomyłki w datach.</li>
        <li><b>Quiz → Egzaminator:</b> ocenia odpowiedzi na pytania otwarte jak nauczyciel (0–5 pkt) i pokazuje, czego brakuje.</li>
      </ul>
      <ol class="small">
        <li>Wejdź na <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> i zaloguj się kontem Google.</li>
        <li>Kliknij „Create API key”, skopiuj klucz i wklej go poniżej.</li>
      </ol>
      <p class="small"><b>Klucz:</b> ${k ? 'zapisany (…' + esc(k.slice(-4)) + ')' : 'brak – strona działa bez AI'}</p>
      <div class="field"><label for="ai-key">Klucz API Gemini</label><input id="ai-key" type="password" autocomplete="off" spellcheck="false" placeholder="${k ? 'Wklej nowy, żeby podmienić' : 'AIza…'}"></div>
      <div class="row"><button type="button" class="btn btn-primary btn-sm" data-ai="save">Zapisz klucz</button><button type="button" class="btn btn-sm" data-ai="test" ${k ? '' : 'disabled'}>Sprawdź połączenie</button><button type="button" class="btn btn-sm" data-ai="del" ${k ? '' : 'disabled'}>Usuń klucz</button></div>
      <div class="field"><label for="ai-model">Model</label><select id="ai-model">
        <option value="auto" ${S.aiModel === 'auto' ? 'selected' : ''}>Automatycznie (najlepszy dostępny)</option>
        ${AI_MODELS.map(m => `<option value="${m}" ${S.aiModel === m ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
      <div id="ai-status" aria-live="polite"></div>
      <p class="small muted">Klucz zostaje tylko w tej przeglądarce na tym urządzeniu i jest wysyłany wyłącznie do Google (generativelanguage.googleapis.com). Nie udostępniaj go nikomu. Darmowy plan ma limity zapytań – gdy się skończą, strona działa dalej, tylko bez AI. W darmowym planie Google może używać zapytań do ulepszania swoich usług, więc nie wpisuj tu danych osobowych.</p>
    </div></details>`;
}
function renderStart() {
  const host = $('#v-start');
  const dl = daysLeft(), P = planModel(); CUR_PLAN = P;
  const ru = zMastery('ru'), pr = zMastery('pr');
  const known = CARDS.filter(c => boxOf(c.id) === 3).length, st = streak();
  let countHTML;
  if (dl > 1) countHTML = `<span class="count-big">${dl}</span><span class="count-lbl">${plural(dl, 'dzień', 'dni', 'dni')} do sprawdzianu</span>`;
  else if (dl === 1) countHTML = '<span class="count-big">Jutro</span><span class="count-lbl">sprawdzian</span>';
  else if (dl === 0) countHTML = '<span class="count-big">Dziś</span><span class="count-lbl">sprawdzian o 7:25</span>';
  else countHTML = '<span class="count-big">Po</span><span class="count-lbl">sprawdzianie – możesz dalej ćwiczyć</span>';

  const group = z => `<div class="cgroup"><span class="chip z-${z}" style="justify-self:start">${ZNAME[z]}</span>` +
    CHUNKS.filter(c => c.z === z).map(c => { const m = mastery(c.id); return `<button type="button" class="crow z-${c.z}" data-open="${c.i}">
      <span class="crow-t">${esc(c.s)}<small>${esc(c.title)}</small></span><span class="bar"><i style="width:${pct(m)}"></i></span><span class="crow-p">${pct(m)}</span></button>`; }).join('') + '</div>';

  host.innerHTML = `
    <div class="card hero">
      <span class="eyebrow">Historia · sprawdzian w czwartek, 10 grudnia, 7:25</span>
      <div class="count">${countHTML}</div>
      <div class="split">
        <div class="z-ru"><div class="split-h"><span>Rusyfikacja</span><b>${pct(ru)}</b></div><div class="bar"><i style="width:${pct(ru)}"></i></div></div>
        <div class="z-pr"><div class="split-h"><span>Germanizacja</span><b>${pct(pr)}</b></div><div class="bar"><i style="width:${pct(pr)}"></i></div></div>
      </div>
      <div class="stats"><span>Fiszki „Wiem”: <b>${known} / ${CARDS.length}</b></span><span>Seria: <b>${st} ${plural(st, 'dzień', 'dni', 'dni')}</b></span><span>Punkty: <b>${S.xp} XP</b></span><span>Dukaty: <b>${S.coins}</b></span></div>
    </div>
    ${nowHTML(P)}
    ${planHTML(P)}
    <h2 class="sec-h">11 kawałków materiału</h2>
    <p class="lede" style="margin-top:-8px">Procent rośnie, gdy oznaczasz fiszki z danego kawałka jako „Wiem”. Dotknij, żeby się uczyć.</p>
    <div class="clist">${group('ru')}${group('pr')}</div>
    ${aiSettingsHTML()}
    <details class="card"><summary>Jak się tu uczyć (i dlaczego tak)</summary>
      <ol class="tips">
        <li><b>Wyciągaj z głowy, zamiast czytać w kółko.</b> Fiszki, quiz, gry i „Z głowy” każą przypominać sobie materiał. W badaniu ze studentami z ADHD takie ćwiczenie z przypominania poprawiało zapamiętywanie.</li>
        <li><b>Najpierw porządnie „wgraj” kawałek.</b> Przy ADHD częściej zawodzi zapamiętywanie na wejściu niż samo przypominanie. Dlatego materiał jest pocięty na małe kawałki, z kolorem zaboru i wyróżnionymi słowami-kluczami. Jeden kawałek, potem od razu „Zakryj i sprawdź się”.</li>
        <li><b>Powtórki z przerwami.</b> Nawet w jeden dzień każdy zabór wraca kilka razy. Fiszki z „Nie wiem” wracają częściej.</li>
        <li><b>Od razu wiesz, czy dobrze.</b> Natychmiastowa informacja zwrotna, punkty, dukaty i serie pomagają utrzymać motywację.</li>
        <li><b>Przerwa = ruch.</b> Timer na górze odmierza blok skupienia, a potem daje 3 minuty przerwy na ruch.</li>
        <li><b>Cały kawałek z pamięci.</b> W „Z głowy” wypisujesz wszystko o jednym kawałku naraz. Przypominanie całego tekstu, razem z porządkowaniem materiału, sprawdziło się w badaniu studentów z ADHD.</li>
      </ol>
      <p class="muted small" style="margin-top:12px">Pomaga też: telefon w innym pokoju, mówienie na głos, chodzenie przy fiszkach.</p>
      <div class="srcs small">
        <a href="https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10397724/" target="_blank" rel="noopener">Badanie 2023: praktyka przypominania u studentów z ADHD (Frontiers in Psychology)</a>
        <a href="https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10715433/" target="_blank" rel="noopener">Badanie 2023: przypominanie całego tekstu a fragmentów u studentów z ADHD</a>
        <a href="https://www.frontiersin.org/articles/10.3389/feduc.2025.1668260" target="_blank" rel="noopener">Badanie 2025: grywalizacja i natychmiastowa informacja zwrotna przy ADHD</a>
        <a href="https://ibe.edu.pl/files/BIBLIOTEKA/Wspieranie-dostepnosci-edukacji/Uczniowie%20z%20ADHD%20w%20klasie.%20Poradnik%20dla%20nauczycieli.pdf" target="_blank" rel="noopener">IBE: „Uczniowie z ADHD w klasie” – poradnik</a>
      </div>
    </details>
    <div class="card note">
      <div class="row between"><span class="eyebrow">Blok skupienia</span>
        <div class="seg" role="group" aria-label="Długość bloku">${[10, 15, 20, 25].map(m => `<button type="button" data-block="${m}" aria-pressed="${S.block === m}">${m} min</button>`).join('')}</div></div>
      <label class="donechk"><input type="checkbox" id="sound-on" data-sound ${S.sound ? 'checked' : ''}> Dźwięki (gry, koniec bloku)</label>
      <p>Materiał: dwie tabele z lekcji – represje po upadku powstania styczniowego (zabór rosyjski) i najważniejsze działania władz niemieckich w procesie germanizacji (zabór pruski). Treść jest ta sama, tylko podzielona na kawałki.</p>
      <p>Sprawdzian obejmuje też ideologie i ruchy społeczne, samo powstanie styczniowe i autonomię Galicji. Tych tematów nie było na zdjęciach, więc ich tu nie ma.</p>
      <p>Postęp zapisuje się tylko w tej przeglądarce. <button type="button" class="btn btn-sm" data-reset>Wyczyść postęp</button></p>
    </div>`;
  if (openAiSettings) { openAiSettings = false; const d = $('#ai-settings'); if (d) setTimeout(() => d.scrollIntoView({block: 'start'}), 30); }
}

function goTo(g, timer) {
  if (g.v === 'nauka') {
    if (g.mode === 'os') { L.mode = 'os'; O.mode = g.cover || 'show'; O.open.clear(); }
    else { L.mode = 'one'; L.check = false; if (g.c) L.idx = CH[g.c].i; }
  }
  if (g.v === 'fiszki' && g.f) F.filter = g.f;
  if (g.v === 'quiz') { Q.tab = g.exam ? 'exam' : 'mc'; if (g.f) Q.filter = g.f; Q.run = null; }
  if (g.v === 'gry') G.g = g.g || null;
  if (timer && T.state === 'idle') startFocus();
  go(g.v);
}
function findStep(id) { for (const d of CUR_PLAN.days) for (const s of d.steps) if (s.id === id) return s; return null; }
function openAi() { openAiSettings = true; go('start'); }

let resetArmed = false;
function initStart() {
  const host = $('#v-start');
  host.addEventListener('click', async e => {
    const t = e.target;
    const g = t.closest('[data-go]');
    if (g) { const [id, k] = g.dataset.go.split('|'); const s = findStep(id); if (s) goTo(s.go[+k], !!g.dataset.timer); return; }
    const o = t.closest('[data-open]');
    if (o) { L.idx = +o.dataset.open; L.mode = 'one'; L.check = false; go('nauka'); return; }
    const pm = t.closest('[data-pmode]');
    if (pm) { S.planMode = pm.dataset.pmode; if (S.planMode === 'days' && !S.planStart) S.planStart = ymd(new Date()); save(); renderStart(); $('#plan').scrollIntoView({block: 'start'}); return; }
    const dd = t.closest('[data-days]');
    if (dd) { S.planDays = Math.min(14, Math.max(2, S.planDays + +dd.dataset.days)); save(); renderStart(); $('#plan').scrollIntoView({block: 'start'}); return; }
    if (t.closest('[data-plantoday]')) { S.planStart = ymd(new Date()); save(); renderStart(); $('#plan').scrollIntoView({block: 'start'}); return; }
    const bl = t.closest('[data-block]');
    if (bl) { S.block = +bl.dataset.block; save(); if (T.state === 'idle') drawTimer(); renderStart(); return; }
    const ai = t.closest('[data-ai]');
    if (ai) {
      const st = $('#ai-status');
      if (ai.dataset.ai === 'save') {
        const v = $('#ai-key').value.trim();
        if (!v) { st.innerHTML = '<p class="ai-err">Najpierw wklej klucz w pole powyżej.</p>'; return; }
        aiSetKey(v); openAiSettings = true; renderStart(); toast('Klucz zapisany w tej przeglądarce');
        const st2 = $('#ai-status'); st2.innerHTML = aiLoadHTML('Sprawdzam połączenie…');
        try { const r = await aiTest(); st2.innerHTML = `<p class="ai-ok">Działa (${esc(AI_LAST_MODEL)}): „${esc(r.tekst)}”</p>`; } catch (err) { st2.innerHTML = aiErrorHTML(err); }
      } else if (ai.dataset.ai === 'test') {
        st.innerHTML = aiLoadHTML('Sprawdzam połączenie…');
        try { const r = await aiTest(); st.innerHTML = `<p class="ai-ok">Działa (${esc(AI_LAST_MODEL)}): „${esc(r.tekst)}”</p>`; } catch (err) { st.innerHTML = aiErrorHTML(err); }
      } else if (ai.dataset.ai === 'del') { aiSetKey(''); openAiSettings = true; renderStart(); toast('Klucz usunięty'); }
      return;
    }
    const r = t.closest('[data-reset]');
    if (r) {
      if (!resetArmed) { resetArmed = true; r.textContent = 'Na pewno? Kliknij jeszcze raz'; setTimeout(() => { resetArmed = false; if (r.isConnected) r.textContent = 'Wyczyść postęp'; }, 4000); }
      else { resetArmed = false; const keep = {block: S.block, sound: S.sound, aiModel: S.aiModel, planMode: S.planMode, planDays: S.planDays}; S = Object.assign(defaults(), keep); save(); renderHud(); renderStart(); toast('Postęp wyczyszczony'); }
    }
  });
  host.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.stepdone) { const s = findStep(t.dataset.stepdone); if (s) { const k = doneKey(CUR_PLAN, s); S.done[k] = t.checked; if (t.checked) addXp(5); save(); renderStart(); } return; }
    if (t.id === 'ai-model') { S.aiModel = t.value; save(); toast('Model zapisany'); return; }
    if (t.dataset.sound !== undefined) { S.sound = t.checked; save(); }
  });
}
