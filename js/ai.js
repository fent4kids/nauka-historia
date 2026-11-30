'use strict';
/* =====================================================================
   Gemini (darmowy plan Google AI Studio) – wywołania prosto z przeglądarki.
   Klucz zostaje w localStorage tej przeglądarki i idzie tylko do Google.
   Modele z darmowym limitem (lista sprawdzona 2026-11-26);
   gdy jeden jest zajęty / bez limitu / niedostępny, pyta następnego.
   ===================================================================== */

const AI_STORE = 'zabory-gemini-key';
const AI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/';
const AI_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite'];
let AI_MEM_KEY = '';
let AI_LAST_MODEL = '';

function aiKey() { try { return localStorage.getItem(AI_STORE) || AI_MEM_KEY; } catch (e) { return AI_MEM_KEY; } }
function aiSetKey(k) {
  k = (k || '').trim(); AI_MEM_KEY = k;
  try { if (k) localStorage.setItem(AI_STORE, k); else localStorage.removeItem(AI_STORE); } catch (e) {}
}
const aiReady = () => !!aiKey();
/* Gemini 3+ (bez Flash-Lite) myśli krótko – szybsze odpowiedzi; 2.x nie zna tego pola. */
function aiThinking(m) {
  m = m.toLowerCase();
  if (!m.startsWith('gemini-') || m.startsWith('gemini-2') || m.startsWith('gemini-1') || m.includes('flash-lite')) return '';
  return 'low';
}

class AiError extends Error { constructor(kind, msg) { super(msg); this.kind = kind; } }

async function aiFetch(model, body, key) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 45000);
  try {
    const res = await fetch(AI_URL + encodeURIComponent(model) + ':generateContent', {
      method: 'POST', signal: ctrl.signal, body: JSON.stringify(body),
      headers: {'Content-Type': 'application/json', 'x-goog-api-key': key}
    });
    return {status: res.status, text: await res.text()};
  } catch (e) { return {status: 0, text: '', aborted: e.name === 'AbortError'}; }
  finally { clearTimeout(t); }
}
const aiErrText = r => { try { const j = JSON.parse(r.text); return ((j.error && j.error.message) || '').toLowerCase(); } catch (e) { return ''; } };

const AI_SYS = 'Jesteś cierpliwym korepetytorem historii dla ucznia szkoły średniej, który ma ADHD. ' +
  'Piszesz po polsku, krótko i konkretnie: krótkie zdania, proste słowa, zero lania wody. ' +
  'Twoim jedynym źródłem jest MATERIAŁ podany w wiadomości (notatki z lekcji). ' +
  'Nie dodawaj dat, liczb, nazwisk ani faktów, których nie ma w materiale. ' +
  'Zwracaj się do ucznia na „ty”, ale bez form zależnych od płci (unikaj np. „zrobiłeś/zrobiłaś”).';

async function aiJSON(prompt, schema, opts = {}) {
  const key = aiKey();
  if (!key) throw new AiError('nokey', 'Brak klucza Gemini. Dodaj go na stronie Start → „AI (Gemini)”.');
  const order = S.aiModel === 'auto' ? AI_MODELS : [S.aiModel].concat(AI_MODELS.filter(m => m !== S.aiModel));
  let last = null;
  for (const model of order) {
    const cfg = {responseMimeType: 'application/json', responseSchema: schema, temperature: opts.temperature == null ? .5 : opts.temperature};
    const tl = aiThinking(model); if (tl) cfg.thinkingConfig = {thinkingLevel: tl};
    const body = {systemInstruction: {parts: [{text: opts.system || AI_SYS}]}, contents: [{role: 'user', parts: [{text: prompt}]}], generationConfig: cfg};
    const r = await aiFetch(model, body, key);
    if (r.status === 200) {
      try {
        const j = JSON.parse(r.text);
        const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
        const txt = parts.filter(p => !p.thought && typeof p.text === 'string').map(p => p.text).join('')
          .trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
        const out = JSON.parse(txt); AI_LAST_MODEL = model; return out;
      } catch (e) { last = new AiError('bad', 'Odpowiedź AI była nieczytelna. Spróbuj jeszcze raz.'); continue; }
    }
    const m = aiErrText(r);
    if (r.status === 400 && (m.includes('api key') || m.includes('api_key'))) throw new AiError('key', 'Google odrzucił klucz. Sprawdź, czy wkleił się w całości.');
    if (r.status === 401 || r.status === 403) throw new AiError('key', 'Ten klucz nie ma dostępu do Gemini API. Utwórz nowy w Google AI Studio.');
    if (r.status === 0) {
      last = new AiError(r.aborted ? 'timeout' : 'net', r.aborted ? 'AI nie odpowiedziało na czas. Spróbuj jeszcze raz.' : 'Brak połączenia z internetem – AI nie działa offline. Reszta strony działa.');
      if (!r.aborted) break; continue;
    }
    if (r.status === 429) last = new AiError('quota', m.includes('per day') || m.includes('perday')
      ? 'Skończył się dzienny darmowy limit. Google odnawia go następnego dnia – do tego czasu strona działa bez AI.'
      : 'Za dużo zapytań naraz (limit na minutę). Odczekaj chwilę i spróbuj ponownie.');
    else if (r.status === 404) last = new AiError('model', 'Wybrany model jest niedostępny. Zostaw „Automatycznie” w ustawieniach AI.');
    else last = new AiError('server', 'Serwery AI są teraz przeciążone. Spróbuj za chwilę.');
  }
  throw last || new AiError('server', 'AI nie odpowiedziało.');
}

const aiErrorHTML = e => `<p class="ai-err" role="alert">${esc(e && e.message ? e.message : 'Coś poszło nie tak z AI.')}</p>`;
const aiLoadHTML = txt => `<p class="ai-load" role="status">${esc(txt || 'AI myśli…')}</p>`;

/* Materiał jako zwykły tekst dla modelu */
function materialText(ids) {
  return ids.map(id => {
    const c = CH[id];
    return `## ${c.title} (${ZNAME[c.z]})\n` + c.items.map(it => (it.act ? `${it.act} – ${it.date}:\n` : '') + it.p.map(p => '- ' + plain(p)).join('\n')).join('\n');
  }).join('\n\n');
}
const S_STR = {type: 'string'};
const S_STRS = {type: 'array', items: {type: 'string'}};
const S_INTS = {type: 'array', items: {type: 'integer'}};

/* 1. Prostsze wyjaśnienie + skojarzenia do dat (Nauka) */
function aiExplain(ch) {
  const prompt = `MATERIAŁ:\n${materialText([ch.id])}\n\nZADANIE:\n` +
    '1) „wyjasnienie”: wyjaśnij ten fragment prostym językiem w 3–4 krótkich zdaniach – o co chodziło i dlaczego to było ważne dla Polaków. Bez nowych faktów.\n' +
    '2) „skojarzenia”: 3–5 zabawnych, łatwych do zapamiętania skojarzeń (mnemotechnik) do najtrudniejszych dat, liczb i nazw z materiału. „fakt” = co zapamiętać (z datą/liczbą z materiału), „skojarzenie” = jak to zapamiętać.\n' +
    '3) „pytanie”: jedno krótkie pytanie sprawdzające, które uczeń może zadać sobie na głos.';
  return aiJSON(prompt, {type: 'object', properties: {
    wyjasnienie: S_STR,
    skojarzenia: {type: 'array', items: {type: 'object', properties: {fakt: S_STR, skojarzenie: S_STR}, required: ['fakt', 'skojarzenie']}},
    pytanie: S_STR
  }, required: ['wyjasnienie', 'skojarzenia', 'pytanie']}, {temperature: .8});
}

/* 2. Pytanie ucznia o kawałek */
function aiAsk(ch, question) {
  const sys = AI_SYS + ' Odpowiadasz na pytanie ucznia o ten materiał, maksymalnie 5 zdań. Najpierw korzystaj z materiału. ' +
    'Jeśli pytanie dotyczy czegoś, czego w materiale nie ma (np. znaczenia jakiegoś słowa), możesz to krótko wyjaśnić, ale wtedy ustaw poza_materialem = true.';
  const prompt = `MATERIAŁ:\n${materialText([ch.id])}\n\nPYTANIE UCZNIA: ${question}`;
  return aiJSON(prompt, {type: 'object', properties: {odpowiedz: S_STR, poza_materialem: {type: 'boolean'}}, required: ['odpowiedz', 'poza_materialem']}, {system: sys, temperature: .4});
}

/* 3. Sprawdzenie notatek „Z głowy” */
function aiCheckRecall(ch, notes, list) {
  const prompt = `PUNKTY DO PRZYPOMNIENIA (numerowane od 0):\n${list.map((e, i) => `${i}. ${plain(e)}`).join('\n')}\n\n` +
    `NOTATKI UCZNIA (pisane z pamięci, mogą mieć literówki i skróty):\n"""${notes}"""\n\nZADANIE: oceń, które punkty uczeń sobie przypomniał.\n` +
    '„zaliczone” – numery punktów, których sens jest w notatkach (wystarczą hasła; kolejność i dokładne słowa nie mają znaczenia). Jeśli punkt zawiera datę lub liczbę, a uczeń podał złą – nie zaliczaj go, tylko opisz pomyłkę w „bledy”.\n' +
    '„czesciowo” – numery punktów przypomnianych tylko w części.\n' +
    '„bledy” – konkretne pomyłki w notatkach, krótko, z poprawką z materiału.\n' +
    '„komentarz” – 1–2 zdania: co poszło dobrze i co jeszcze powtórzyć.';
  return aiJSON(prompt, {type: 'object', properties: {zaliczone: S_INTS, czesciowo: S_INTS, bledy: S_STRS, komentarz: S_STR},
    required: ['zaliczone', 'czesciowo', 'bledy', 'komentarz']}, {temperature: .2});
}

/* 4. Egzaminator: ocena odpowiedzi na pytanie otwarte */
function aiGrade(oq, answer) {
  const prompt = `MATERIAŁ:\n${materialText(oq.c)}\n\nPYTANIE (jak na sprawdzianie): ${oq.q}\n\nODPOWIEDŹ UCZNIA:\n"""${answer}"""\n\n` +
    'ZADANIE: oceń odpowiedź jak życzliwy, ale rzetelny nauczyciel, w skali 0–5 punktów (5 = pełna, poprawna odpowiedź z najważniejszymi faktami i datami z materiału). Oceniaj tylko według materiału.\n' +
    '„ocena” – jedno zdanie podsumowania. „dobrze” – co jest poprawne. „brakuje” – najważniejsze rzeczy z materiału, których zabrakło. ' +
    '„bledy” – pomyłki z poprawką. „wzorcowa” – wzorcowa odpowiedź na 5 punktów, 3–6 zdań, tylko fakty z materiału.';
  return aiJSON(prompt, {type: 'object', properties: {punkty: {type: 'integer'}, ocena: S_STR, dobrze: S_STRS, brakuje: S_STRS, bledy: S_STRS, wzorcowa: S_STR},
    required: ['punkty', 'ocena', 'dobrze', 'brakuje', 'bledy', 'wzorcowa']}, {temperature: .2});
}

/* 5. Test połączenia */
function aiTest() {
  return aiJSON('Odpowiedz krótko po polsku jednym zdaniem zachęty do nauki historii (pole „tekst”).',
    {type: 'object', properties: {tekst: S_STR}, required: ['tekst']}, {temperature: .9});
}
