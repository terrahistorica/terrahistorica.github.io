// Teczka 4: „Ostatni pionek” (bardzo trudne). Opis pól i reguł: logika.js. Notki i źródła: tlo.js. Sprawdzenie: narzedzia/sprawdz-zagadki.js
ZAGADKI.dodaj(3, [
  {
    id: 'stol', rodzaj: 'tabela', rok: 1989, miejsce: 'Warszawa, luty 1989', tytul: 'Pięć notesów', zapas: 1,
    wstep: 'W Warszawie trwają rozmowy Okrągłego Stołu. Pięcioro reporterów pracuje dla redakcji z pięciu miast. Każde opisuje inny podstolik i każde wysyła tekst innego dnia.',
    pytanie: 'Kto, dla kogo, o czym i kiedy napisał?',
    kat: [{ id: 'osoba', nazwa: 'Reporter', w: ['Anna', 'Jan', 'Ewa', 'Piotr', 'Marta'] },
      { id: 'red', nazwa: 'Redakcja', w: ['Londyn', 'Paryż', 'Rzym', 'Nowy Jork', 'Kraków'] },
      { id: 'temat', nazwa: 'Podstolik', w: ['górniczy', 'rolny', 'młodzieżowy', 'zdrowie', 'media'] },
      { id: 'dzien', nazwa: 'Dzień', w: ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek'] }],
    wsk: [
      { t: 'Tekst o podstoliku górniczym wysłano dwa dni po tekście dla Paryża.', r: ['rel', 'Paryż', 'górniczy', 'dzien', 'wczesniejo', 2] },
      { t: 'Marta wysłała tekst dzień po osobie, która pisała o mediach.', r: ['rel', 'media', 'Marta', 'dzien', 'tuzprzed'] },
      { t: 'Z dwojga reporterów, Ewy i Piotra, jedno pisało dla Londynu, a drugie o podstoliku młodzieżowym.', r: ['warianty', [['=', 'Ewa', 'Londyn'], ['=', 'Piotr', 'młodzieżowy']], [['=', 'Piotr', 'Londyn'], ['=', 'Ewa', 'młodzieżowy']]] },
      { t: 'Jan nie pisał dla żadnej redakcji zagranicznej.', r: ['=', 'Jan', 'Kraków'] },
      { t: 'Tekst dla Londynu wysłano wcześniej niż tekst dla Rzymu, a ten wcześniej niż tekst dla Krakowa.', r: ['i', ['rel', 'Londyn', 'Rzym', 'dzien', 'przed'], ['rel', 'Rzym', 'Kraków', 'dzien', 'przed']] },
      { t: 'Anna nie pisała ani o zdrowiu, ani o rolnictwie, ani dla Nowego Jorku.', r: ['nie', ['lub', 'Anna', ['zdrowie', 'rolny', 'Nowy Jork']]] },
      { t: 'Tekst o podstoliku młodzieżowym wysłano później niż tekst o rolnym.', r: ['rel', 'rolny', 'młodzieżowy', 'dzien', 'przed'] },
      { t: 'Między wysłaniem tekstu o zdrowiu a wysłaniem tekstu Jana były dokładnie dwa dni przerwy.', r: ['rel', 'zdrowie', 'Jan', 'dzien', 'odstep', 3] },
      { t: 'Ewa wysłała tekst wcześniej niż Anna.', r: ['rel', 'Ewa', 'Anna', 'dzien', 'przed'] },
      { t: 'Dla Nowego Jorku nie pisała ani Marta, ani Ewa.', r: ['nie', ['lub', 'Nowy Jork', ['Marta', 'Ewa']]] }
    ]
  },
  {
    id: 'kontiki', rodzaj: 'os', os: 'noc', rok: 1947, miejsce: 'Ocean Spokojny, lato 1947', tytul: 'Sygnał z tratwy',
    wstep: 'Z tratwy na środku oceanu nadaje mała radiostacja. Przez siedem kolejnych nocy odbiera ją za każdym razem inny krótkofalowiec.',
    pytanie: 'Kto której nocy usłyszał tratwę?',
    kat: [{ id: 'osoba', nazwa: 'Krótkofalowiec', w: ['Al', 'Burt', 'Carl', 'Diego', 'Earl', 'Finn', 'Gus'] },
      { id: 'noc', nazwa: 'Noc', w: ['1', '2', '3', '4', '5', '6', '7'] }],
    wsk: [
      { t: 'Między nocą Ala a nocą Burta były dokładnie dwie inne noce.', r: ['rel', 'Al', 'Burt', 'noc', 'odstep', 3] },
      { t: 'Diego odebrał sygnał dokładnie dwie noce przed Carlem.', r: ['rel', 'Diego', 'Carl', 'noc', 'wczesniejo', 2] },
      { t: 'Earl usłyszał tratwę wcześniej niż Diego, a Diego wcześniej niż Finn.', r: ['i', ['rel', 'Earl', 'Diego', 'noc', 'przed'], ['rel', 'Diego', 'Finn', 'noc', 'przed']] },
      { t: 'Al odebrał sygnał co najmniej trzy noce po Earlu.', r: ['rel', 'Earl', 'Al', 'noc', 'przedconajmniej', 3] },
      { t: 'Albo Gus był trzeci, albo Burt był czwarty. Nie jedno i drugie.', r: ['albo', ['=', 'Gus', '3'], ['=', 'Burt', '4']] },
      { t: 'Diego nie był ani trzeci, ani piąty.', r: ['nie', ['lub', 'Diego', ['3', '5']]] }
    ]
  },
  {
    id: 'mostszpiegow', rodzaj: 'plan', plan: 'miejsce', rok: 1962, miejsce: 'Most Glienicke, 10 lutego 1962', tytul: 'Biała linia',
    wstep: 'Poranek na moście. Po trzy osoby z każdej strony białej linii czekają na wymianę więźniów. Miejsca 1–3 są po stronie zachodniej, 4–6 po wschodniej.',
    pytanie: 'Kto stoi na którym miejscu i co trzyma?',
    kat: [{ id: 'osoba', nazwa: 'Osoba', w: ['Baker', 'Collins', 'Evans', 'Gromow', 'Lebiediew', 'Orłow'] },
      { id: 'rzecz', nazwa: 'W ręku', w: ['lornetka', 'latarka', 'teczka', 'aparat', 'radiotelefon', 'zegarek'] },
      { id: 'miejsce', nazwa: 'Miejsce', w: ['1', '2', '3', '4', '5', '6'], xy: [[100, 100], [200, 100], [300, 100], [400, 100], [500, 100], [600, 100]], strony: [0, 0, 0, 1, 1, 1], lacza: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] }],
    wsk: [
      { t: 'Baker, Collins i Evans stoją po tej samej stronie białej linii.', r: ['i', ['rel', 'Baker', 'Collins', 'miejsce', 'tasamastrona'], ['rel', 'Collins', 'Evans', 'miejsce', 'tasamastrona']] },
      { t: 'Osoba z teczką i osoba z zegarkiem stoją obok siebie, ale dzieli je biała linia. Teczka jest po stronie zachodniej.', r: ['i', ['rel', 'teczka', 'zegarek', 'miejsce', 'tuzprzed'], ['rel', 'teczka', 'zegarek', 'miejsce', 'innastrona']] },
      { t: 'Osoba z latarką stoi na jednym z końców szeregu, a osoba z radiotelefonem na drugim.', r: ['warianty', [['=', 'latarka', '1'], ['=', 'radiotelefon', '6']], [['=', 'latarka', '6'], ['=', 'radiotelefon', '1']]] },
      { t: 'Baker stoi dalej na wschód niż osoba z lornetką, a ta dalej na wschód niż Collins.', r: ['i', ['rel', 'lornetka', 'Baker', 'miejsce', 'zachod'], ['rel', 'Collins', 'lornetka', 'miejsce', 'zachod']] },
      { t: 'Gromow ma aparat albo zegarek.', r: ['lub', 'Gromow', ['aparat', 'zegarek']] },
      { t: 'Lebiediew nie ma radiotelefonu i nie stoi przy samej białej linii.', r: ['nie', ['lub', 'Lebiediew', ['radiotelefon', '3', '4']]] },
      { t: 'Jeśli Collins ma radiotelefon, to Gromow stoi tuż obok Orłowa.', r: ['jesli', ['=', 'Collins', 'radiotelefon'], ['rel', 'Gromow', 'Orłow', 'miejsce', 'obok']] },
      { t: 'Osoba z aparatem stoi dalej na wschód niż osoba z teczką.', r: ['rel', 'teczka', 'aparat', 'miejsce', 'zachod'] },
      { t: 'Orłow nie ma ani aparatu, ani radiotelefonu.', r: ['nie', ['lub', 'Orłow', ['aparat', 'radiotelefon']]] }
    ]
  },
  {
    id: 'rimet', rodzaj: 'klamcy', rok: 1966, miejsce: 'Londyn, marzec 1966', tytul: 'Pusta gablota', pytanie: 'Kto wyniósł puchar?', zasada: 'Każda osoba mówi jedno zdanie prawdziwe i jedno fałszywe.', naOsobe: 1, osoby: ['Archer', 'Bell', 'Cole', 'Dunn', 'Eaton'], role: ['strażnik', 'elektryk', 'organista', 'sprzątacz', 'portier'],
    wstep: 'Z wystawy znaczków zniknął złoty puchar. Policja przesłuchała pięć osób. Każda powiedziała dwa zdania: jedno prawdziwe i jedno fałszywe. Nie wiadomo, które jest które.',
    zdania: [
      { kto: 0, t: 'To nie ja.', r: ['nie', ['win', 0]] },
      { kto: 0, t: 'Drugie zdanie Eatona jest fałszywe.', r: ['falsz', 9] },
      { kto: 1, t: 'To Cole albo Dunn.', r: ['win', 2, 3] },
      { kto: 1, t: 'Pierwsze zdanie Archera jest fałszywe.', r: ['falsz', 0] },
      { kto: 2, t: 'To nie ja.', r: ['nie', ['win', 2]] },
      { kto: 2, t: 'Pierwsze zdanie Eatona jest fałszywe.', r: ['falsz', 8] },
      { kto: 3, t: 'To Cole albo Eaton.', r: ['win', 2, 4] },
      { kto: 3, t: 'To nie Eaton.', r: ['nie', ['win', 4]] },
      { kto: 4, t: 'To Archer albo Cole.', r: ['win', 0, 2] },
      { kto: 4, t: 'Drugie zdanie Bella jest fałszywe.', r: ['falsz', 3] }
    ],
    rady: [
      'Weź jedną osobę i przyjmij, że to ona. Najpierw oceń zdania, które mówią wprost, kto to zrobił. Zdania o innych zdaniach zostaw na koniec.',
      'W każdej kolumnie sprawdzaj pary. Gdy oba zdania jednej osoby wychodzą prawdziwe albo oba fałszywe, to założenie odpada i nie musisz liczyć dalej.',
      'Dunn mówi tylko o ludziach, a nie o innych zdaniach. Od niego najłatwiej zacząć w każdej kolumnie.'
    ],
    droga: [
      'Zdania Dunna: „to Cole albo Eaton” i „to nie Eaton”. Gdyby winny był Cole, oba byłyby prawdziwe, więc to nie Cole.',
      'Załóżmy, że to nie Archer. Pierwsze zdanie Archera jest wtedy prawdziwe, więc drugie zdanie Bella jest fałszywe, a pierwsze musi być prawdziwe: to Cole albo Dunn. Cole już odpadł, zostaje Dunn.',
      'Sprawdźmy Dunna. Pierwsze zdanie Eatona jest wtedy fałszywe, więc drugie zdanie Cole’a jest prawdziwe. Pierwsze zdanie Cole’a też jest prawdziwe. Dwa prawdziwe zdania jednej osoby to za dużo.',
      'To założenie nie działa, więc winny jest Archer. Każda osoba ma wtedy dokładnie jedno zdanie prawdziwe.'
    ]
  },
  {
    id: 'drukarnia', rodzaj: 'tabela', rok: 1982, miejsce: 'Polska, jesień 1982', tytul: 'Farba na palcach',
    wstep: 'Trwa stan wojenny. Pięć ukrytych drukarni pracuje w pięciu miejscach. Każdą prowadzi kto inny, każda drukuje co innego i pracowała innej nocy. Nikt nie zna całej sieci. Ty musisz ją odtworzyć.',
    pytanie: 'Kto, gdzie, co i której nocy drukował?',
    kat: [{ id: 'osoba', nazwa: 'Pseudonim', w: ['„Szpak”', '„Mucha”', '„Kalina”', '„Bosman”', '„Ruda”'] },
      { id: 'miejsce', nazwa: 'Miejsce', w: ['piwnica', 'strych', 'garaż', 'altana', 'kuchnia'] },
      { id: 'druk', nazwa: 'Druk', w: ['tygodnik', 'ulotki', 'kalendarz', 'książka', 'znaczki'] },
      { id: 'noc', nazwa: 'Noc', w: ['1', '2', '3', '4', '5'] }],
    wsk: [
      { t: 'Tygodnik drukowano noc po znaczkach i noc przed ulotkami.', r: ['i', ['rel', 'znaczki', 'tygodnik', 'noc', 'tuzprzed'], ['rel', 'tygodnik', 'ulotki', 'noc', 'tuzprzed']] },
      { t: 'Drukarnia w altanie pracowała później niż drukarnia w garażu, ale wcześniej niż „Mucha”.', r: ['i', ['rel', 'garaż', 'altana', 'noc', 'przed'], ['rel', 'altana', '„Mucha”', 'noc', 'przed']] },
      { t: 'Z dwóch osób, „Kaliny” i „Bosmana”, jedna pracowała w kuchni, a druga drukowała tygodnik.', r: ['warianty', [['=', '„Kalina”', 'kuchnia'], ['=', '„Bosman”', 'tygodnik']], [['=', '„Bosman”', 'kuchnia'], ['=', '„Kalina”', 'tygodnik']]] },
      { t: '„Szpak” pracował dokładnie dwie noce po „Kalinie”.', r: ['rel', '„Kalina”', '„Szpak”', 'noc', 'wczesniejo', 2] },
      { t: 'Książki nie drukowano ani na strychu, ani w altanie, ani w kuchni.', r: ['nie', ['lub', 'książka', ['strych', 'altana', 'kuchnia']]] },
      { t: 'Jeśli w piwnicy drukowano książkę, to „Ruda” pracowała w altanie.', r: ['jesli', ['=', 'piwnica', 'książka'], ['=', '„Ruda”', 'altana']] },
      { t: '„Bosman” nie pracował w kuchni.', r: ['!=', '„Bosman”', 'kuchnia'] },
      { t: 'W garażu nie drukowano ani książki, ani ulotek.', r: ['nie', ['lub', 'garaż', ['książka', 'ulotki']]] }
    ]
  },
  {
    id: 'fortitude', rodzaj: 'tabela', falszywych: 1, rok: 1944, miejsce: 'Wielka Brytania, maj 1944', tytul: 'Fałszywy meldunek', rady: ['Znajdź grupę zdań, które nie mogą być prawdziwe naraz. Zmyślone zdanie musi być w tej grupie, a wszystkie pozostałe są prawdziwe.', 'Przyjrzyj się Brunonowi. Zdania 1, 3, 5, 6 i 8 mówią razem, gdzie mógł być i co mógł widzieć. Czy da się to pogodzić?', 'Sprawdzaj podejrzane zdania po kolei. Załóż, że jedno jest zmyślone, resztę uznaj za prawdę i szukaj sprzeczności. Gdy ją znajdziesz, to zdanie jest jednak prawdziwe.'], droga: ['Bruno widział barki albo szpital (3). Barki są w Southampton (5), a szpital w Edynburgu (8), więc musiałby być w jednym z tych portów. Według zdania 1 zostaje Edynburg, ale tam jest Fryga (6). Zmyślone jest więc jedno z tych pięciu zdań: 1, 3, 5, 6 albo 8.', 'Gdyby zmyślone było zdanie 1, Bruno widziałby barki w Southampton. Dantemu zostałby szpital (10), a szpital jest w Edynburgu u Frygi. Sprzeczność.', 'Gdyby zmyślone było 5, Bruno musiałby być w Dover, bo Edynburg ma Fryga. W Dover widziano czołgi (2), a on widział co innego (3). Sprzeczność.', 'Gdyby zmyślone było 6, Bruno widziałby szpital w Edynburgu, a Dante barki. Dla Frygi nie zostałoby nic, bo zdanie 7 wyklucza resztę.', 'Gdyby zmyślone było 8, Bruno musiałby być w Dover i widzieć czołgi. To znowu przeczy zdaniu 3.', 'Zmyślone jest zdanie 3. Bruno był w Dover i widział czołgi. Fryga widziała szpital w Edynburgu, a Dante barki w Southampton. Eol nie widział samolotów, więc widział spadochroniarzy, a samoloty zostają dla Cezara. W Portsmouth samolotów nie było (9), więc Cezar był w Ramsgate, a Eol w Portsmouth.'],
    wstep: 'Pięciu agentów melduje, co widzi w pięciu portach. Na biurku leży dziesięć zdań z ich raportów. Jedno, i tylko jedno, jest zmyślone.',
    pytanie: 'Kto, gdzie i co widział? I które zdanie jest fałszywe?',
    kat: [{ id: 'agent', nazwa: 'Agent', w: ['„Bruno”', '„Cezar”', '„Dante”', '„Eol”', '„Fryga”'] },
      { id: 'port', nazwa: 'Port', w: ['Dover', 'Ramsgate', 'Portsmouth', 'Southampton', 'Edynburg'] },
      { id: 'widzial', nazwa: 'Co widać', w: ['czołgi', 'barki', 'samoloty', 'spadochroniarze', 'szpital polowy'] }],
    wsk: [
      { t: '„Bruno” był w Dover albo w Edynburgu.', r: ['lub', '„Bruno”', ['Dover', 'Edynburg']] },
      { t: 'W Dover widziano czołgi.', r: ['=', 'Dover', 'czołgi'] },
      { t: '„Bruno” widział barki albo szpital polowy.', r: ['lub', '„Bruno”', ['barki', 'szpital polowy']] },
      { t: '„Eol” nie widział samolotów.', r: ['!=', '„Eol”', 'samoloty'] },
      { t: 'Barki stały w Southampton.', r: ['=', 'barki', 'Southampton'] },
      { t: '„Fryga” meldowała z Edynburga.', r: ['=', '„Fryga”', 'Edynburg'] },
      { t: '„Fryga” nie widziała czołgów, samolotów ani spadochroniarzy.', r: ['nie', ['lub', '„Fryga”', ['czołgi', 'samoloty', 'spadochroniarze']]] },
      { t: 'Szpital polowy rozstawiono w Edynburgu.', r: ['=', 'szpital polowy', 'Edynburg'] },
      { t: 'W Portsmouth nie było samolotów.', r: ['!=', 'Portsmouth', 'samoloty'] },
      { t: '„Dante” widział barki albo szpital polowy.', r: ['lub', '„Dante”', ['barki', 'szpital polowy']] }
    ]
  }
]);
