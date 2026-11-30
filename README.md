# Rusyfikacja i germanizacja – strona do nauki

Strona do nauki na sprawdzian z historii (czwartek, 10 grudnia 2026, 7:25), ułożona pod ADHD.
Materiał to wyłącznie dwie tabele z lekcji: represje po upadku powstania styczniowego (zabór
rosyjski) i najważniejsze działania władz niemieckich w procesie germanizacji (zabór pruski).

## Jak otworzyć

Dwuklik na `index.html` – otworzy się w przeglądarce (Chrome, Edge, Firefox). Nic nie trzeba
instalować. Działa też bez internetu; bez sieci nie działa tylko AI (a czcionki są wtedy zwykłe).

Postęp (fiszki, punkty, dukaty, plan) zapisuje się w tej przeglądarce na tym komputerze.
Inna przeglądarka albo inne urządzenie = osobny postęp.

**Na telefonie:** plik otwarty lokalnie na telefonie zwykle nie działa dobrze. Najprościej
wrzucić folder na darmowy hosting (np. GitHub Pages) i otworzyć link.

## Zakładki

| Zakładka | Co robi |
|---|---|
| **Start** | Odliczanie do sprawdzianu, postęp obu zaborów, „Teraz” (następny krok planu), plan nauki, ustawienia AI i timera. |
| **Nauka** | *Po kawałku* (11 małych kawałków + „Zakryj i sprawdź się” + pomoc AI), *Wszystko* (cały materiał na jednej stronie), *Oś czasu* (wszystkie daty, można zakrywać wydarzenia albo lata). |
| **Fiszki** | 48 fiszek; „Nie wiem” wraca w tej samej sesji i jako pierwsze następnym razem. |
| **Quiz** | *Zamknięte*: rundy po 10 pytań (daty, liczby, pojęcia, „który zabór?”). *Egzaminator*: 12 pytań otwartych jak na sprawdzianie – AI ocenia 0–5 pkt; bez AI pokazuje, co powinno się znaleźć w odpowiedzi. |
| **Z głowy** | Wypisujesz z pamięci cały kawałek, potem odhaczasz, co się udało (albo robi to AI i wyłapuje pomyłki w datach). |
| **Gry** | „Kasyno” na dukaty, bez prawdziwych pieniędzy: **Automat** i **Ruletka dat** (zakręcić można tylko po dobrej odpowiedzi), **Wcześniej czy później**, **Pary**, **Rosja czy Prusy?** (60 s). „Zarób +10” zawsze daje dukaty za dobrą odpowiedź. |

## Plan nauki (Start → Plan nauki)

- **Jeden dzień** (domyślnie): bloki po kilkanaście minut z przerwami; każdy zabór wraca kilka
  razy w ciągu dnia, wieczorem ostatnia runda, rano przed sprawdzianem 5 minut osi czasu.
- **Na kilka dni**: wybierasz liczbę dni (2–14). Najpierw nowe kawałki, potem powtórki
  (oś czasu, „Z głowy”, kasyno, egzaminator, próba generalna). Strona ostrzega, gdy plan
  wychodzi poza dzień sprawdzianu.
- **Wszystko od razu**: wszystkie kawałki jednym ciągiem, potem quiz i gry.

Timer na górze (10–25 min) po każdym bloku daje 3 minuty przerwy na ruch.

## AI (Gemini, darmowy plan) – opcjonalnie

1. Wejdź na <https://aistudio.google.com/apikey>, zaloguj się kontem Google, kliknij „Create API key”.
2. Na stronie: **Start → AI (Gemini)** → wklej klucz → **Zapisz klucz** (od razu sprawdza połączenie).

Co daje AI:
- **Nauka:** prostsze wyjaśnienie kawałka, skojarzenia (mnemotechniki) do dat, odpowiedzi na pytania.
- **Z głowy:** automatyczne sprawdzenie notatek z pamięci.
- **Quiz → Egzaminator:** ocena odpowiedzi otwartych jak u nauczyciela, z listą braków i pomyłek.

Klucz jest zapisany tylko w tej przeglądarce i wysyłany wyłącznie do Google
(`generativelanguage.googleapis.com`). Nie udostępniaj go nikomu i nie wrzucaj tego folderu
z kluczem nigdzie – klucz nie jest w żadnym pliku, tylko w pamięci przeglądarki.
Modele (od najlepszego): `gemini-3.8-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`,
`gemini-2.5-flash-lite` – gdy jeden jest zajęty albo skończy się jego limit, strona pyta następny.
W darmowym planie Google może używać zapytań do ulepszania swoich usług, więc nie wpisuj danych osobowych.

## Pliki

```
index.html        szkielet strony
css/style.css     wygląd (jasny i ciemny motyw)
js/data.js        MATERIAŁ: kawałki, fiszki, daty, pytania – tu zmienia się treść
js/core.js        narzędzia, zapis postępu, XP/dukaty, timer, dźwięki, fiszki
js/ai.js          Gemini: wywołania, prompty, obsługa błędów
js/start.js       Start i generator planu
js/learn.js       Nauka + oś czasu
js/practice.js    Fiszki, Quiz, Egzaminator, Z głowy
js/games.js       Gry
js/app.js         nawigacja i start
```

Czysty HTML/CSS/JavaScript, bez bibliotek i bez budowania.
