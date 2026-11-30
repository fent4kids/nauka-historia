'use strict';
/* =====================================================================
   MATERIAŁ – dokładnie to, co było w dwóch tabelach z lekcji
   (represje po upadku powstania styczniowego + germanizacja).
   Wszystkie fakty, daty i liczby z tabel; tylko podzielone na kawałki.
   ===================================================================== */

const TEST_DAY = '2026-12-10';      // czwartek, sprawdzian o 7:25
const ZNAME = {ru: 'Zabór rosyjski', pr: 'Zabór pruski'};
const ZSHORT = {ru: 'Rosja', pr: 'Prusy'};
const ZTOPIC = {
  ru: 'Rusyfikacja · represje po upadku powstania styczniowego',
  pr: 'Germanizacja · najważniejsze działania władz niemieckich'
};

const CHUNKS = [
  {id: 'r1', z: 'ru', s: 'Powstańcy', title: 'Represje wobec powstańców i osób związanych z powstaniem', items: [{p: [
    'Wielu powstańców **rozstrzelano lub powieszono** zaraz po schwytaniu – **bez wyroku sądowego**.',
    '**Publiczne egzekucje** ponad **tysiąca** powstańców skazanych na śmierć.',
    'Kary **więzienia**; wielu skazanych zmarło w czasie odbywania wyroku.',
    '**Zesłania** w głąb Rosji – na **katorgę** albo do **karnych oddziałów armii carskiej**. Razem ok. **33 tys.** ludzi, w tym ponad **10 tys.** z Królestwa Polskiego.',
    '**Konfiskaty majątków** powstańców i osób wspierających walkę o niepodległość.',
    'Najsurowsze represje na **ziemiach zabranych**. Na samej **Litwie**: **700** osób rozstrzelanych lub powieszonych, masowe zsyłki na katorgę na **Sybir**, **1660** skonfiskowanych majątków.'
  ]}]},
  {id: 'r2a', z: 'ru', s: 'Królestwo: urzędy i prawo', title: 'Wobec Królestwa Polskiego: urzędy, prawo, bank', items: [{p: [
    '1864 – powstaje **Komitet Urządzający**. Zadanie: zlikwidować **odrębność ustrojową i prawną** Królestwa Polskiego.',
    'Od 1866 znoszono polskie **autonomiczne instytucje i urzędy**, a język polski zastępowano **rosyjskim**.',
    'Zlikwidowano **centralne organy państwowe w Warszawie**. Do nowych urzędów sprowadzano **urzędników rosyjskich**.',
    'Nowy podział administracyjny: liczba guberni wzrosła **z 5 do 10**, więc rosyjskich urzędników i policjantów było **dwa razy więcej**.',
    'Wprowadzono rosyjską **administrację lokalną, pocztę, system sądów i prawo**.',
    '1885 – zlikwidowano **Bank Polski**. Bank w Warszawie był odtąd tylko oddziałem rosyjskiego **Banku Państwowego**.'
  ]}]},
  {id: 'r2b', z: 'ru', s: 'Królestwo: generał-gubernator', title: 'Wobec Królestwa Polskiego: generał-gubernator', items: [{p: [
    '1874 – po śmierci **Teodora Berga** zamiast namiestnika wprowadzono urząd **generała-gubernatora**. Miał szerokie uprawnienia: **cywilne, policyjne i wojskowe**.',
    'Od 1879 generał-gubernator mógł oddawać cywilów pod **sąd wojskowy** i **zsyłać bez wyroku** sądowego za działalność antypaństwową.',
    'Szczególnie antypolską działalność prowadził generał-gubernator **Iosif Hurko** (1883–1894).'
  ]}]},
  {id: 'r3', z: 'ru', s: 'Szkoły (Rosja)', title: 'Wobec polskiego szkolnictwa', items: [{p: [
    'Obowiązkowy w szkołach był **język rosyjski**. Polski stał się przedmiotem **nadobowiązkowym** i uczono go **po rosyjsku**. Po polsku – tylko **religia**.',
    '**Zwalniano polskich nauczycieli**, a na ich miejsce przychodzili **Rosjanie**.',
    'Działał system **szpiegowania i dozorowania uczniów**.',
    'Od 1879 nad wszystkim czuwał kurator **Aleksandr Apuchtin** – jego rządy nazwano **„nocą apuchtinowską”**. Karano każdą próbę nielegalnej nauki po polsku.',
    '1869 – zamknięto **Szkołę Główną**, a potem przekształcono ją w rosyjski **Cesarski Uniwersytet Warszawski**.'
  ]}]},
  {id: 'r4a', z: 'ru', s: 'Kościół katolicki', title: 'Wobec Kościoła katolickiego', items: [{p: [
    '**30 księży** skazano na śmierć. **400**, w tym **8 biskupów**, zesłano na Syberię.',
    '1867 – polski Kościół katolicki podporządkowano **Kolegium Duchownemu w Petersburgu**.',
    'Protestujących przeciw temu biskupów – **Wincentego Popiela** i **Konstantego Ireneusza Łubieńskiego** – zesłano na Sybir.',
    'Do 1870 usunięto **wszystkich** dotychczasowych biskupów diecezjalnych.',
    'Zaczęto **likwidować klasztory** i **konfiskować dobra kościelne**.',
    'Księży związano z państwem rosyjskim – państwo wypłacało im **pensje**.'
  ]}]},
  {id: 'r4b', z: 'ru', s: 'Kościół unicki', title: 'Wobec Kościoła unickiego', items: [{p: [
    '1875 – mimo **ogromnego oporu wiernych** zaczęto likwidować **Kościół unicki** w Królestwie.',
    'Protestujące parafie **pacyfikowano z udziałem wojska** – byli zabici i ranni.',
    'Prześladowania ludności unickiej trwały do 1905. Na **ziemiach zabranych** Kościół unicki zlikwidowano już po 1831.'
  ]}]},
  {id: 'g1', z: 'pr', s: 'Kulturkampf', title: 'Walka z Kościołem – Kulturkampf', sub: '„walka o kulturę”', items: [
    {act: 'Ustawy sejmu Rzeszy oraz ustawy sejmu pruskiego', date: '1873–1875', p: [
      'Duchowny musiał mieć **obywatelstwo niemieckie** i – w ocenie władz – działać **w interesie państwa**.',
      'Za działalność antypaństwową groziło **więzienie**.',
      '**Władza świecka** miała wpływ na obsadzanie stanowisk kościelnych.',
      '**Szkolnictwo kościelne** podporządkowano państwu.'
    ]}
  ]},
  {id: 'g2', z: 'pr', s: 'Język polski', title: 'Walka z językiem polskim', items: [
    {act: 'Ustawa o języku państwowym', date: '1876', p: [
      'Niemiecki ustanowiono **językiem urzędowym**.',
      'Po polsku można było mówić tylko podczas **zebrań publicznych**.'
    ]},
    {act: 'Ustawa kagańcowa', date: '1908', p: [
      '**Wszystkie zgromadzenia publiczne** miały odbywać się po niemiecku.',
      'Wyjątek: zgromadzenia **wyborcze**, gdy Polacy stanowili **60%** mieszkańców powiatu.'
    ]}
  ]},
  {id: 'g3', z: 'pr', s: 'Szkoły (Prusy)', title: 'Germanizacja szkolnictwa', items: [
    {act: 'Ustawa o nadzorze szkolnym; zarządzenia pruskich władz oświatowych', date: '1873', p: [
      'Niemiecki ustanowiono **językiem wykładowym** na wszystkich szczeblach edukacji.',
      'Po polsku można było uczyć tylko **religii**.',
      'Nauczyciele narodowości polskiej nie mogli należeć do **polskich stowarzyszeń**.'
    ]},
    {act: 'Zarządzenia pruskich władz oświatowych', date: '1887', p: [
      'Polski **usunięto z programu szkół elementarnych**.',
      'Na krótko wrócił jako przedmiot **nadobowiązkowy** w niektórych szkołach – na **początku lat 90.**'
    ]}
  ]},
  {id: 'g4', z: 'pr', s: 'Walka ekonomiczna', title: 'Walka ekonomiczna', items: [
    {act: 'Rugi pruskie', date: '1885–1890', p: [
      '**Przymusowe wysiedlenia** z Niemiec osób bez **obywatelstwa niemieckiego**.'
    ]},
    {act: 'Komisja Kolonizacyjna', date: '1886', p: [
      'Instytucja powołana przez **sejm pruski**, by **przejmować ziemię** z rąk polskich właścicieli.',
      'W **Wielkopolsce** i na **Pomorzu Gdańskim** osiedlono ok. **20 tys. rodzin niemieckich**.'
    ]},
    {act: 'Nowela osadnicza', date: '1904', p: [
      'Prawo zakazujące tworzenia **nowych osad rolnych** oraz stawiania budynków **mieszkalnych i gospodarskich**.'
    ]},
    {act: 'Ustawa wywłaszczeniowa', date: '1908', p: [
      'Komisja Kolonizacyjna dostała prawo **przymusowego wywłaszczania** polskich posiadaczy ziemskich.'
    ]}
  ]},
  {id: 'g5', z: 'pr', s: 'Hakata', title: 'Antypolska działalność nacjonalistów niemieckich', items: [
    {act: 'Hakata', date: '1894', p: [
      'Niemiecka organizacja, która inicjowała działania wymierzone w **polską wspólnotę**.',
      'Zwalczano język polski w **szkołach, sądach i urzędach**.'
    ]}
  ]}
];
const CH = {};
CHUNKS.forEach((c, i) => { c.i = i; CH[c.id] = c; });

/* Fiszki: [kawałek, pytanie, odpowiedź] */
const CARDS = [
  ['r1', 'Co spotkało wielu powstańców zaraz po schwytaniu?', '**Rozstrzelanie lub powieszenie** – bez wyroku sądowego.'],
  ['r1', 'Ilu skazanych na śmierć powstańców stracono w publicznych egzekucjach?', '**Ponad tysiąc.**'],
  ['r1', 'Jakie kary spotykały skazanych powstańców oprócz egzekucji?', '**Więzienie** – wielu skazanych zmarło w czasie odbywania wyroku.'],
  ['r1', 'Dokąd zsyłano powstańców i ilu ich było?', 'W głąb Rosji: na **katorgę** lub do **karnych oddziałów armii carskiej**. Razem ok. **33 tys.** ludzi, z Królestwa Polskiego ponad **10 tys.**'],
  ['r1', 'Co konfiskowano powstańcom i osobom wspierającym walkę o niepodległość?', '**Majątki.**'],
  ['r1', 'Gdzie represje były szczególnie surowe?', 'Na **ziemiach zabranych**.'],
  ['r1', 'Litwa: ile osób stracono i ile majątków skonfiskowano?', '**700** osób rozstrzelanych lub powieszonych, **1660** majątków. Do tego masowe zsyłki na katorgę na **Sybir**.'],
  ['r2a', 'Komitet Urządzający: kiedy powstał i po co?', '1864. Miał zlikwidować **odrębność ustrojową i prawną** Królestwa Polskiego.'],
  ['r2a', 'Co działo się od 1866 r. z polskimi instytucjami?', 'Znoszono polskie **autonomiczne instytucje i urzędy**, a polski zastępowano **rosyjskim**.'],
  ['r2a', 'Co zrobiono z centralnymi organami państwowymi w Warszawie?', '**Zlikwidowano** je. Do nowych urzędów sprowadzano **urzędników rosyjskich**.'],
  ['r2a', 'Nowy podział administracyjny: ile guberni i jaki skutek?', 'Z **5 do 10** guberni → **dwa razy więcej** rosyjskich urzędników i policjantów.'],
  ['r2a', 'Jakie 4 rosyjskie rzeczy wprowadzono w Królestwie?', '**Administrację lokalną, pocztę, system sądów i prawo** rosyjskie.'],
  ['r2a', 'Co stało się z Bankiem Polskim?', '1885 – zlikwidowany. Bank w Warszawie był już tylko oddziałem rosyjskiego **Banku Państwowego**.'],
  ['r2b', 'Jaki urząd wprowadzono po śmierci Teodora Berga (1874)?', '**Generała-gubernatora** zamiast namiestnika – z szerokimi uprawnieniami **cywilnymi, policyjnymi i wojskowymi**.'],
  ['r2b', 'Jakie prawo miał generał-gubernator od 1879 r.?', 'Mógł oddawać cywilów pod **sąd wojskowy** i **zsyłać bez wyroku** za działalność antypaństwową.'],
  ['r2b', 'Który generał-gubernator prowadził szczególnie antypolską działalność i kiedy?', '**Iosif Hurko**, 1883–1894.'],
  ['r3', 'Jaki język był obowiązkowy w szkołach i jaki status miał polski?', 'Obowiązkowy **rosyjski**. Polski – przedmiot **nadobowiązkowy**, wykładany **po rosyjsku**.'],
  ['r3', 'Którego przedmiotu uczono po polsku w szkołach zaboru rosyjskiego?', 'Tylko **religii**.'],
  ['r3', 'Co robiono z polskimi nauczycielami?', '**Zwalniano** ich i zastępowano **Rosjanami**.'],
  ['r3', 'Jak kontrolowano uczniów?', 'System **szpiegowania i dozorowania** uczniów.'],
  ['r3', 'Co to była „noc apuchtinowska”?', 'Okres rządów kuratora **Aleksandra Apuchtina** (od 1879). Karano każdą próbę **nielegalnej nauki po polsku**.'],
  ['r3', 'Co stało się ze Szkołą Główną?', '1869 – zamknięta, potem przekształcona w rosyjski **Cesarski Uniwersytet Warszawski**.'],
  ['r4a', 'Ilu księży skazano na śmierć, a ilu zesłano?', '**30** na śmierć. **400** (w tym **8 biskupów**) zesłano na Syberię.'],
  ['r4a', 'Komu podporządkowano polski Kościół katolicki w 1867 r.?', '**Kolegium Duchownemu w Petersburgu**.'],
  ['r4a', 'Którzy biskupi protestowali przeciw podporządkowaniu Kościoła i co ich spotkało?', '**Wincenty Popiel** i **Konstanty Ireneusz Łubieński** – zesłanie na **Sybir**.'],
  ['r4a', 'Co zrobiono do 1870 r. z biskupami diecezjalnymi?', 'Usunięto **wszystkich** dotychczasowych biskupów diecezjalnych.'],
  ['r4a', 'Co działo się z klasztorami i majątkiem Kościoła?', '**Likwidacja klasztorów** i **konfiskata dóbr kościelnych**.'],
  ['r4a', 'Jak związano księży z państwem rosyjskim?', 'Państwo wypłacało im **pensje**.'],
  ['r4b', 'Kiedy zaczęto likwidować Kościół unicki w Królestwie i jak to wyglądało?', '1875, przy **ogromnym oporze wiernych**. Protestujące parafie **pacyfikowało wojsko** – byli zabici i ranni.'],
  ['r4b', 'Do kiedy trwały prześladowania ludności unickiej?', 'Do 1905 r.'],
  ['r4b', 'Kiedy zlikwidowano Kościół unicki na ziemiach zabranych?', 'Już po 1831 r.'],
  ['g1', 'Kulturkampf: co to było i kiedy?', '**Walka z Kościołem** („walka o kulturę”), 1873–1875. Ustawy **sejmu Rzeszy** i **sejmu pruskiego**.'],
  ['g1', 'Kulturkampf: jaki warunek musiał spełnić duchowny?', 'Musiał mieć **obywatelstwo niemieckie** i (w ocenie władz) działać **w interesie państwa**.'],
  ['g1', 'Kulturkampf: jaka kara groziła za działalność antypaństwową?', '**Więzienie.**'],
  ['g1', 'Kulturkampf: co ze stanowiskami kościelnymi i szkołami kościelnymi?', 'Na obsadzanie stanowisk wpływ miała **władza świecka**. **Szkolnictwo kościelne** podporządkowano państwu.'],
  ['g2', 'Ustawa o języku państwowym: rok i skutki?', '1876. Niemiecki – **językiem urzędowym**. Polskiego wolno było używać tylko podczas **zebrań publicznych**.'],
  ['g2', 'Ustawa kagańcowa: rok i skutek?', '1908. **Wszystkie zgromadzenia publiczne** miały być po niemiecku.'],
  ['g2', 'Jaki wyjątek przewidywała ustawa kagańcowa?', 'Zgromadzenia **wyborcze**, gdy Polacy stanowili **60%** mieszkańców powiatu.'],
  ['g3', 'Ustawa o nadzorze szkolnym (1873): skutki?', 'Niemiecki **językiem wykładowym** na wszystkich szczeblach. Po polsku tylko **religia**. Nauczyciele-Polacy nie mogli należeć do **polskich stowarzyszeń**.'],
  ['g3', 'Co zmieniły zarządzenia pruskich władz oświatowych z 1887 r.?', 'Polski **usunięto z programu szkół elementarnych**.'],
  ['g3', 'Kiedy i jako co polski na krótko wrócił do szkół w zaborze pruskim?', 'Na **początku lat 90.**, jako przedmiot **nadobowiązkowy** w niektórych szkołach.'],
  ['g4', 'Rugi pruskie: kiedy i co?', '1885–1890. **Przymusowe wysiedlenia** z Niemiec osób bez **obywatelstwa niemieckiego**.'],
  ['g4', 'Komisja Kolonizacyjna: rok, kto ją powołał, po co?', '1886, **sejm pruski**. Miała **przejmować ziemię** z rąk polskich właścicieli.'],
  ['g4', 'Ile rodzin niemieckich osiedliła Komisja Kolonizacyjna i gdzie?', 'Ok. **20 tys.** rodzin – w **Wielkopolsce** i na **Pomorzu Gdańskim**.'],
  ['g4', 'Nowela osadnicza: rok i treść?', '1904. Zakaz tworzenia **nowych osad rolnych** oraz stawiania budynków **mieszkalnych i gospodarskich**.'],
  ['g4', 'Ustawa wywłaszczeniowa: rok i treść?', '1908. Komisja Kolonizacyjna mogła **przymusowo wywłaszczać** polskich posiadaczy ziemskich.'],
  ['g5', 'Hakata: rok i czym była?', '1894. Niemiecka organizacja nacjonalistów – inicjowała działania wymierzone w **polską wspólnotę**.'],
  ['g5', 'Gdzie Hakata zwalczała język polski?', 'W **szkołach, sądach i urzędach**.']
].map((c, k) => ({id: 'c' + (k + 1), c: c[0], q: c[1], a: c[2]}));

/* Daty: y = rok z tabeli, e = wydarzenie, sh = krótka nazwa (do gier),
   qa = własne pytanie, nb = nie zadawaj pytania „co się stało w tym roku?” */
const DATES = [
  {y: '1831', c: 'r4b', e: 'Po tym roku zlikwidowano Kościół unicki na ziemiach zabranych', sh: 'Unici na ziemiach zabranych zlikwidowani (po…)', qa: 'Po którym roku zlikwidowano Kościół unicki na ziemiach zabranych?', nb: 1},
  {y: '1864', c: 'r2a', e: 'Utworzenie Komitetu Urządzającego', sh: 'Komitet Urządzający'},
  {y: '1866', c: 'r2a', e: 'Początek znoszenia polskich autonomicznych instytucji i urzędów', sh: 'Znoszenie polskich instytucji (od…)'},
  {y: '1867', c: 'r4a', e: 'Podporządkowanie polskiego Kościoła katolickiego Kolegium Duchownemu w Petersburgu', sh: 'Kościół pod Kolegium Duchownym w Petersburgu'},
  {y: '1869', c: 'r3', e: 'Zamknięcie Szkoły Głównej', sh: 'Zamknięcie Szkoły Głównej'},
  {y: '1870', c: 'r4a', e: 'Do tego roku usunięto wszystkich dotychczasowych biskupów diecezjalnych', sh: 'Usunięcie wszystkich biskupów diecezjalnych (do…)', qa: 'Do którego roku usunięto wszystkich dotychczasowych biskupów diecezjalnych?', nb: 1},
  {y: '1874', c: 'r2b', e: 'Śmierć Teodora Berga – zamiast namiestnika jest generał-gubernator', sh: 'Generał-gubernator zamiast namiestnika'},
  {y: '1875', c: 'r4b', e: 'Początek likwidacji Kościoła unickiego w Królestwie', sh: 'Początek likwidacji Kościoła unickiego'},
  {y: '1879', c: 'r2b', e: 'Generał-gubernator może oddawać cywilów pod sąd wojskowy i zsyłać bez wyroku', sh: 'Sąd wojskowy dla cywilów'},
  {y: '1879', c: 'r3', e: 'Kurator Aleksandr Apuchtin zaczyna czuwać nad szkolnictwem', sh: 'Apuchtin pilnuje szkół (od…)'},
  {y: '1883–1894', c: 'r2b', e: 'Generał-gubernator Iosif Hurko', sh: 'Rządy Hurki'},
  {y: '1885', c: 'r2a', e: 'Likwidacja Banku Polskiego', sh: 'Likwidacja Banku Polskiego'},
  {y: '1905', c: 'r4b', e: 'Do tego roku trwały prześladowania ludności unickiej', sh: 'Koniec prześladowań unitów (do…)', qa: 'Do którego roku trwały prześladowania ludności unickiej?', nb: 1},
  {y: '1873', c: 'g3', e: 'Ustawa o nadzorze szkolnym', sh: 'Ustawa o nadzorze szkolnym'},
  {y: '1873–1875', c: 'g1', e: 'Kulturkampf – ustawy sejmu Rzeszy i sejmu pruskiego', sh: 'Kulturkampf'},
  {y: '1876', c: 'g2', e: 'Ustawa o języku państwowym', sh: 'Ustawa o języku państwowym'},
  {y: '1885–1890', c: 'g4', e: 'Rugi pruskie', sh: 'Rugi pruskie'},
  {y: '1886', c: 'g4', e: 'Komisja Kolonizacyjna', sh: 'Komisja Kolonizacyjna'},
  {y: '1887', c: 'g3', e: 'Usunięcie języka polskiego z programu szkół elementarnych', sh: 'Polski usunięty ze szkół elementarnych'},
  {y: '1894', c: 'g5', e: 'Hakata', sh: 'Hakata'},
  {y: '1904', c: 'g4', e: 'Nowela osadnicza', sh: 'Nowela osadnicza'},
  {y: '1908', c: 'g2', e: 'Ustawa kagańcowa', sh: 'Ustawa kagańcowa'},
  {y: '1908', c: 'g4', e: 'Ustawa wywłaszczeniowa', sh: 'Ustawa wywłaszczeniowa'}
];

const NUMS = [
  {c: 'r1', q: 'Ilu powstańców skazanych na śmierć stracono w publicznych egzekucjach?', a: 'ponad 1000'},
  {c: 'r1', q: 'Ilu ludzi łącznie zesłano w głąb Rosji – na katorgę lub do karnych oddziałów armii?', a: 'ok. 33 tys.'},
  {c: 'r1', q: 'Ilu zesłańców pochodziło z Królestwa Polskiego?', a: 'ponad 10 tys.'},
  {c: 'r1', q: 'Ile osób rozstrzelano lub powieszono na samej Litwie?', a: '700'},
  {c: 'r1', q: 'Ile majątków skonfiskowano na Litwie?', a: '1660'},
  {c: 'r4a', q: 'Ilu księży skazano na śmierć?', a: '30'},
  {c: 'r4a', q: 'Ilu duchownych (w tym 8 biskupów) zesłano na Syberię?', a: '400'},
  {c: 'r4a', q: 'Ilu biskupów było wśród zesłanych na Syberię?', a: '8'},
  {c: 'g4', q: 'Ile rodzin niemieckich osiedlono w Wielkopolsce i na Pomorzu Gdańskim?', a: 'ok. 20 tys.'},
  {c: 'r2a', q: 'Nowy podział administracyjny: jak zmieniła się liczba guberni?', a: 'z 5 do 10', alt: ['z 10 do 5', 'z 5 do 20', 'z 10 do 20']},
  {c: 'r2a', q: 'Jak zmieniła się liczba rosyjskich urzędników i policjantów po nowym podziale?', a: 'wzrosła dwukrotnie', alt: ['wzrosła trzykrotnie', 'spadła o połowę', 'nie zmieniła się']},
  {c: 'g2', q: 'Ustawa kagańcowa: jaki odsetek Polaków w powiecie pozwalał na zgromadzenie wyborcze po polsku?', a: '60%', alt: ['33%', '10%', '20%']}
];

const TERMS = [
  {c: 'r2a', n: 'Komitet Urządzający', d: 'Miał zlikwidować odrębność ustrojową i prawną Królestwa Polskiego.'},
  {c: 'r4a', n: 'Kolegium Duchowne w Petersburgu', d: 'Od 1867 r. był mu podporządkowany polski Kościół katolicki.'},
  {c: 'r2b', n: 'Generał-gubernator', d: 'Urząd wprowadzony zamiast namiestnika, z szerokimi uprawnieniami cywilnymi, policyjnymi i wojskowymi.'},
  {c: 'r3', n: 'Noc apuchtinowska', d: 'Okres rządów kuratora szkolnego, gdy karano każdą próbę nielegalnej nauki po polsku.'},
  {c: 'r3', n: 'Cesarski Uniwersytet Warszawski', d: 'Rosyjska uczelnia, w którą przekształcono zamkniętą Szkołę Główną.'},
  {c: 'g1', n: 'Kulturkampf', d: 'Walka z Kościołem („walka o kulturę”) prowadzona ustawami sejmu Rzeszy i sejmu pruskiego.'},
  {c: 'g2', n: 'Ustawa o języku państwowym', d: 'Uczyniła niemiecki językiem urzędowym; po polsku tylko podczas zebrań publicznych.'},
  {c: 'g2', n: 'Ustawa kagańcowa', d: 'Nakazała prowadzić wszystkie zgromadzenia publiczne po niemiecku.'},
  {c: 'g3', n: 'Ustawa o nadzorze szkolnym', d: 'Wprowadziła niemiecki jako język wykładowy na wszystkich szczeblach edukacji.'},
  {c: 'g4', n: 'Rugi pruskie', d: 'Przymusowe wysiedlenia z Niemiec osób bez obywatelstwa niemieckiego.'},
  {c: 'g4', n: 'Komisja Kolonizacyjna', d: 'Instytucja powołana przez sejm pruski do przejmowania ziemi z rąk polskich właścicieli.'},
  {c: 'g4', n: 'Nowela osadnicza', d: 'Zakazała tworzenia nowych osad rolnych oraz stawiania budynków mieszkalnych i gospodarskich.'},
  {c: 'g4', n: 'Ustawa wywłaszczeniowa', d: 'Dała prawo przymusowego wywłaszczania polskich posiadaczy ziemskich.'},
  {c: 'g5', n: 'Hakata', d: 'Niemiecka organizacja nacjonalistów; zwalczała język polski w szkołach, sądach i urzędach.'}
];

/* „Który zabór?” – krótkie hasła do sortowania */
const SORT = [
  {c: 'r2a', t: 'Komitet Urządzający likwiduje odrębność Królestwa'},
  {c: 'r2a', t: 'Liczba guberni rośnie z 5 do 10'},
  {c: 'r2a', t: 'Likwidacja Banku Polskiego'},
  {c: 'r2b', t: 'Generał-gubernator może zsyłać bez wyroku sądowego'},
  {c: 'r3', t: 'Kurator karze każdą próbę nielegalnej nauki po polsku'},
  {c: 'r3', t: 'Zamknięcie Szkoły Głównej'},
  {c: 'r3', t: 'Szpiegowanie i dozorowanie uczniów'},
  {c: 'r4a', t: 'Kościół podporządkowany Kolegium Duchownemu w Petersburgu'},
  {c: 'r4a', t: 'Księża dostają pensje od państwa'},
  {c: 'r4b', t: 'Likwidacja Kościoła unickiego'},
  {c: 'r1', t: 'Zesłania na katorgę i do karnych oddziałów armii'},
  {c: 'r1', t: 'Egzekucje powstańców bez wyroku sądowego'},
  {c: 'g1', t: 'Kulturkampf – walka z Kościołem'},
  {c: 'g1', t: 'Duchowny musi mieć obywatelstwo niemieckie'},
  {c: 'g1', t: 'Władza świecka wpływa na obsadzanie stanowisk kościelnych'},
  {c: 'g2', t: 'Ustawa kagańcowa'},
  {c: 'g4', t: 'Rugi – wysiedlenia osób bez obywatelstwa'},
  {c: 'g4', t: 'Komisja Kolonizacyjna przejmuje polską ziemię'},
  {c: 'g4', t: 'Nowela osadnicza'},
  {c: 'g4', t: 'Przymusowe wywłaszczanie polskich posiadaczy ziemskich'},
  {c: 'g4', t: 'Osiedlenie ok. 20 tys. rodzin niemieckich'},
  {c: 'g5', t: 'Hakata'},
  {c: 'g3', t: 'Polski usunięty z programu szkół elementarnych'},
  {c: 'g3', t: 'Nauczyciele-Polacy nie mogą należeć do polskich stowarzyszeń'}
];

/* Pytania otwarte (Egzaminator) – c = kawałki, z których bierze się odpowiedź */
const OPEN = [
  {c: ['r1'], q: 'Opisz represje wobec powstańców i osób związanych z powstaniem styczniowym.'},
  {c: ['r2a', 'r2b'], q: 'Jakie zmiany wprowadzili Rosjanie w Królestwie Polskim po upadku powstania styczniowego?'},
  {c: ['r2b'], q: 'Jaką rolę odgrywał generał-gubernator w Królestwie Polskim? Podaj daty i nazwiska.'},
  {c: ['r3'], q: 'Na czym polegała rusyfikacja szkolnictwa? Wyjaśnij, czym była „noc apuchtinowska”.'},
  {c: ['r4a', 'r4b'], q: 'Przedstaw represje wobec Kościoła katolickiego i unickiego w zaborze rosyjskim.'},
  {c: ['g1'], q: 'Czym był Kulturkampf i jakie miał skutki dla Polaków?'},
  {c: ['g2'], q: 'Jak władze niemieckie walczyły z językiem polskim? Podaj nazwy ustaw i daty.'},
  {c: ['g3'], q: 'Opisz germanizację szkolnictwa w zaborze pruskim.'},
  {c: ['g4'], q: 'Na czym polegała walka ekonomiczna władz pruskich z Polakami? Wymień instytucje i ustawy z datami.'},
  {c: ['g5'], q: 'Czym była Hakata i czym się zajmowała?'},
  {c: ['r3', 'g3'], q: 'Porównaj rusyfikację i germanizację szkolnictwa. Co było podobne, a co różne?'},
  {c: ['r4a', 'g1'], q: 'Porównaj politykę wobec Kościoła katolickiego w zaborze rosyjskim i pruskim.'}
];

/* Oś czasu = wszystkie daty z obu tabel */
const TL = DATES.map(d => ({y: d.y, s: parseInt(d.y, 10), e: d.e, sh: d.sh, c: d.c}))
  .concat([{y: 'pocz. lat 90.', s: 1890.5, e: 'Polski na krótko wraca do niektórych szkół jako przedmiot nadobowiązkowy', sh: 'Polski wraca jako przedmiot nadobowiązkowy', c: 'g3'}])
  .map(t => Object.assign(t, {z: CH[t.c].z}))
  .sort((a, b) => a.s - b.s || (a.z === b.z ? 0 : a.z === 'ru' ? -1 : 1));
