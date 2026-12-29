// ============================================================================
//  MOCARSTWA – kampania „Międzynarodowa firma”: projektowanie produktu i fabryka (zasady, bez okien; działa też w Node)
//  Ekran: js/kampanie/firma-ekran.js, wygląd: js/kampanie/firma.css, szkielet: js/kampanie/rdzen.js.
//
//  Rozdziały to osobne plansze jednej firmy:
//    r1 Garaż       projekt z pięciu części i tablica zleceń (tura = miesiąc)
//    r2 Linia       pięć stanowisk, ludzie, zapasy między stanowiskami, kontrakty (tydzień)
//    r3 Klienci     mapa rynku: grupy klientów, wyroby gigantów, własny katalog, reklama, patenty (miesiąc, raport co kwartał)
//    r4 Rekiny      sto akcji i ich właściciele, skup prowadzony przez rekina (tydzień)
//    r5 Wada        ściana skrzyń: szukanie przyczyny w danych z partii, wycofywanie (dzień)
//    r6 Druga noga  kalendarz trzech linii i dwóch branż, przezbrojenia, magazyn (tydzień)
//    r7 Przejęcie   trzy wieżowce, sprzeczne dokumenty, licytacje (dzień)
//    r8 Największa  rada, statut, podział zysku i cały rynek naraz (kwartał); cztery kierunki firmy
//
//  Stan k.g: { br (branża), nazwa, J, W (wspólnicy: { im, n }), wsp: { j, w } (0–100), rekin, sieci, projekt [5 numerów części], cena, zaufanie 0–100,
//              kasa, ludzie: [{ im, pl, um[5], cecha, zm, lo, post }], obietnice: [{ kto, co, st }], slady: { … decyzje do epilogu … }, poczta: [{ od, t, x, nr }], r: { … stan rozdziału … } }
//  Ruchy gracza: KG.GRY.firma.r1 … r8 oraz wspólne (dotrzymaj). Każdy oddaje { ok, blad?, tekst? }.
//  Pieniądze: r1–r3 w dolarach, r4–r7 w tysiącach (r7 w milionach), r8 w tysiącach (na ekranie miliony) – opis w JEDN.
// ============================================================================
(function (global) {
  'use strict';
  const KG = global.Mocarstwa.KG, { los, rzut, wybierz, tasuj, szansa, ogr, zaokr, liczba, odmiana, poz } = KG;

  // ==== LICZBY DO STROJENIA ======================================================================================================================
  // Kolejność w tablicach: łatwy, średni, trudny, legenda. „wzor” = jaka część wyniku wzorcowej partii (rozegranej po cichu przy losowaniu) wystarcza do wygranej.
  const S = {
    limitMiejsca: 11,
    r1: { mies: [7, 6, 6, 6], kasa: [900, 800, 760, 720], czynsz: 90, proto: 25, godz: 110, rozmowa: 3, targ: 12, wzor: [0.5, 0.6, 0.78, 0.86] },
    r2: { tyg: [12, 11, 10, 10], kasa: [15000, 13500, 12500, 12000], kredyt: 3000, pensja: 240, masz: [0, 2400, 4600], polka: 250, przeglad: 260, czesc: 350, mnoz: [1, 1.45, 2], wzor: [0.36, 0.64, 0.82, 1] },
    r3: { mies: 12, kasa: [30000, 26000, 24000, 22000], stale: 4200, ankieta: 700, reklama: 1300, badacz: 800, patent: 12, nowy: 900, czesc: 220, stan: 3600, moc: 8200, wzor: [0.45, 0.6, 0.7, 0.78], grupy: [2, 3, 3, 3] },
    r4: { tyg: 9, kasa: [150, 135, 120, 110], zysk: 13, budzet: [46, 52, 55, 58], ruchy: 3, cele: [2, 3, 3, 3], nas: [2, 2, 2, 1], dryf: [3, 3, 3, 3], presja: [4, 4, 5, 5] },
    r5: { dni: [13, 12, 11, 10], strata: 5.5, skrzyn: 28, ruchy: [4, 3, 3, 2], zapas: [1.7, 1.4, 1.25, 1.18], ufn: [30, 40, 42, 43] },
    r6: { tyg: 12, mag: 150, kasa: 60, wzor: [0.6, 0.86, 0.95, 1], naczas: [0.55, 0.65, 0.7, 0.75] },
    r7: { ludzie: 3, terminy: [3, 5, 8], wzor: [0.42, 0.54, 0.72, 0.82] },
    r8: { kw: [11, 10, 10, 10], wzor: [0.65, 0.88, 0.97, 1.03], opor: [2, 7, 9, 11], stale: 9000, stan: 5000, reklama: 1500, kasa: 30000, kredyt: 60000 }
  };
  const JEDN = [null, '$', '$', '$', 'tys. $', 'tys. $', 'tys. $', 'mln $', 'mln $'];

  // ==== BRANŻE =====================================================================================================================================
  // Część: nazwa | koszt | jakość | druga cecha | ryzyko wady % | miejsce | praca na pięciu stanowiskach. Kolejność: 3 zwykłe, 1 od rozdziału 3, 1 patent.
  // Grupa: nazwa | opis. Osiem grup w każdej branży ma ten sam układ potrzeb (WZORGR), a losowanie przesuwa je w każdej partii.
  const BR = {
    elektronika: {
      n: 'Elektronika', wyr: ['odtwarzacz', 'odtwarzacze', 'odtwarzaczy'], co: 'kieszonkowy odtwarzacz', J: 'Jakość', C: 'Wygoda', M: 'Miejsce w obudowie', osobliwosc: 'Elektronika się starzeje: co kwartał klienci chcą o 2 punkty więcej jakości.',
      stan: ['Obudowy', 'Płytki', 'Montaż', 'Testy', 'Pakowanie'], firmy: ['Garaż 14', 'Szum i Synowie', 'Cichy Prąd', 'Głośniej Proszę'], modele: ['Szept', 'Kieszonka', 'Trzask', 'Mruk', 'Nutka', 'Brzęk', 'Echo z garażu', 'Druga Strona'],
      sloty: ['Obudowa', 'Układ', 'Zasilanie', 'Ekran', 'Dodatek'],
      cz: [
        ['Puszka po herbacie|4|5|5|2|2|5,0,3,0,1', 'Plastik z katalogu|6|7|11|2|1|3,0,2,0,1', 'Toczone aluminium|15|18|7|1|3|11,0,2,0,1', 'Guma, którą można upuścić|12|10|17|1|2|7,0,2,0,1', 'Skorupa bez śrub|12|17|17|1|2|4,0,1,0,1'],
        ['Układ z odzysku|5|6|6|5|1|0,6,1,3,0', 'Układ katalogowy|9|11|9|2|1|0,5,1,2,0', 'Dwa układy naraz|17|19|5|3|3|0,11,2,3,0', 'Układ oszczędny|13|9|18|2|2|0,8,1,2,0', 'Układ, który sam się sprawdza|14|18|15|0|2|0,6,1,1,0'],
        ['Paluszki|3|4|7|1|2|0,0,2,1,1', 'Akumulator katalogowy|8|10|10|3|2|0,1,3,2,0', 'Akumulator na trzy doby|15|17|8|4|3|0,1,4,4,0', 'Korbka z boku|9|8|15|1|2|3,0,5,1,0', 'Ogniwo bez ładowarki|13|16|18|1|2|0,1,3,1,0'],
        ['Dwie diody|2|3|8|1|1|0,1,2,1,0', 'Ekran z kalkulatora|7|8|9|2|1|0,2,3,1,0', 'Ekran kolorowy|16|18|8|3|2|0,3,5,3,0', 'Wielkie cyfry|10|9|18|1|2|0,2,4,1,0', 'Ekran jak papier|12|17|16|1|1|0,2,3,1,0'],
        ['Nic, i to za darmo|0|0|4|0|0|0,0,0,0,3', 'Pudełko z instrukcją|4|3|10|0|1|0,0,0,0,6', 'Słuchawki z drutu|9|12|6|2|2|0,1,2,2,3', 'Przycisk „powtórz głośniej”|7|6|15|1|1|0,2,2,1,3', 'Głos, który odpowiada|13|15|15|2|1|0,3,1,2,3']],
      grupy: ['Studenci|Kupują rzeczy tańsze od obiadu.', 'Dojeżdżający|Czterdzieści minut w jedną stronę, bez zasięgu.', 'Audiofile|Słyszą kabel.', 'Seniorzy|Chcą jednego przycisku. Dużego.', 'Nocne pielęgniarki|Obsługa jedną ręką, po ciemku, bez dźwięków.', 'Szkoły|Kupują trzydzieści naraz i sprawdzają, czy wytrzyma przerwę.', 'Geolodzy w terenie|Spadnie ze skały i ma grać.', 'Rodzice małych dzieci|Ma przeżyć zupę.'],
      giganci: ['Wielki Wolt|Gerhard Blum|m|Robi wszystko, od żarówek po satelity.', 'Tessaro Audio|Bianca Tessaro|k|Drogie, czarne i zawsze trochę za ciężkie.', 'Hirano i Synowie|Kenji Hirano|m|Synowie są trzej i żaden nie chce tej firmy.']
    },
    zywnosc: {
      n: 'Żywność', wyr: ['karton zup', 'kartony zup', 'kartonów zup'], co: 'karton zup w słoikach', J: 'Smak', C: 'Naturalność', M: 'Miejsce w słoiku', osobliwosc: 'Żywność się psuje: co turę ubywa 15% zapasu w magazynie.',
      stan: ['Krojenie', 'Gotowanie', 'Nalewanie', 'Zakręcanie', 'Etykiety'], firmy: ['Druga Dokładka', 'Zupa z Garażu', 'Duża Łyżka', 'Garnek nr 14'], modele: ['Niedzielna', 'Od Sąsiadki', 'Krupnik Zero', 'Łycha', 'Poniedziałek', 'Bez Kości', 'Resztki Szefa', 'Czwarta Miska'],
      sloty: ['Baza', 'Wkład', 'Przyprawy', 'Utrwalanie', 'Opakowanie'],
      cz: [
        ['Woda i dobre chęci|2|3|8|1|2|0,4,2,0,0', 'Bulion z kostki|5|10|4|1|1|0,4,1,0,0', 'Wywar gotowany całą noc|14|19|9|2|3|2,11,1,0,0', 'Wywar z samych warzyw|11|9|18|2|2|5,6,1,0,0', 'Wywar odparowany|13|18|16|1|2|1,5,1,0,0'],
        ['Kluski|4|6|5|1|2|2,2,1,0,0', 'Ziemniak w kostkę|7|8|10|2|1|5,2,1,0,0', 'Wołowina, dużo wołowiny|17|19|6|4|3|7,5,2,0,0', 'Soczewica od pani Ireny|10|9|17|1|2|2,6,1,0,0', 'Warzywa krojone na mrozie|13|17|17|1|2|3,3,1,0,0'],
        ['Sól|1|4|5|0|0|0,1,0,0,1', 'Mieszanka nr 3|6|10|7|1|1|1,1,1,0,1', 'Szafran i odwaga|15|18|9|1|2|3,3,1,0,1', 'Zioła z doniczek|9|8|17|2|1|6,1,1,0,1', 'Smak bez soli|12|16|18|1|1|1,2,1,0,1'],
        ['Dużo octu|2|2|6|1|1|0,1,1,2,0', 'Pasteryzacja|7|8|9|2|1|0,3,1,3,0', 'Pasteryzacja powolna|14|17|10|1|2|0,7,1,5,0', 'Tłoczenie na zimno|12|9|18|4|2|0,1,3,6,0', 'Zamykanie w próżni|13|17|16|0|1|0,1,2,4,0'],
        ['Słoiki po czymś innym|1|0|6|4|1|0,0,2,3,3', 'Zwykły słoik|4|4|7|1|1|0,0,1,2,3', 'Słoik z grubym dnem|10|11|6|1|3|0,0,2,3,4', 'Słoik zwrotny|8|6|15|1|2|0,0,2,3,5', 'Wieczko, które klika|11|14|15|0|1|0,0,1,2,3']],
      grupy: ['Akademiki|Liczy się, ile, a nie co.', 'Rodziny w tygodniu|Osiemnasta, troje głodnych, jeden garnek.', 'Smakosze|Wąchają wieczko.', 'Emeryci z ogródkiem|Wiedzą, jak smakuje marchew.', 'Alergicy|Czytają etykiety dłużej niż umowy.', 'Stołówki|Czterysta porcji i kontrola sanepidu.', 'Schroniska górskie|Klient przyszedł pieszo i nie odpuści.', 'Biegacze|Zupa jako paliwo.'],
      giganci: ['Babcia Global|Preston Doyle|m|Babci nigdy nie było. Jest dział prawny.', 'Konserwy Północne|Sigrun Dahl|k|Słoik z ich zupą znaleziono we wraku. Była dobra.', 'Sopas Reunidas|Ignacio Lerma|m|Czternaście fabryk i jeden przepis.']
    },
    leki: {
      n: 'Leki', wyr: ['kuracja', 'kuracje', 'kuracji'], co: 'kuracja na kaszel', J: 'Skuteczność', C: 'Łagodność', M: 'Masa pastylki', osobliwosc: 'Leki czekają na pozwolenie: nowy albo zmieniony wyrób trafia do sprzedaży miesiąc później, za to wierni klienci odchodzą wolniej.',
      stan: ['Ważenie', 'Mieszanie', 'Prasowanie', 'Kontrola', 'Blistry'], firmy: ['Apteka w Garażu', 'Ulga', 'Cichy Kaszel', 'Trzy Pastylki'], modele: ['Kaszlin', 'Ulgin', 'Chrypka Stop', 'Pastylka nr 9', 'Sennik', 'Gardłowa', 'Szeptan', 'Dobranocka'],
      sloty: ['Składnik', 'Nośnik', 'Smak', 'Postać', 'Opakowanie'],
      cz: [
        ['Miód i wiara|4|4|9|1|2|4,3,0,1,0', 'Wyciąg z tymianku|8|11|8|1|1|3,3,0,2,0', 'Składnik AK-7|18|20|3|4|2|6,4,0,7,0', 'Porost islandzki|12|10|17|2|2|6,5,0,2,0', 'Składnik AK-9|15|19|15|1|2|4,3,0,3,0'],
        ['Cukier|2|4|6|0|2|1,2,1,0,0', 'Skrobia|5|7|9|1|1|2,2,2,0,0', 'Żel powolny|14|17|7|2|3|2,8,3,1,0', 'Guma arabska|10|8|16|1|2|2,5,3,0,0', 'Nośnik, co nie klei zębów|12|16|16|1|2|1,3,2,0,0'],
        ['Bez smaku|0|3|4|0|0|0,0,0,1,0', 'Mięta|5|8|9|1|1|1,2,0,0,0', 'Eukaliptus na całego|11|16|4|2|2|2,3,0,1,0', 'Malina dla dzieci|9|6|17|1|1|2,4,0,1,0', 'Smak, którego nie czuć|12|14|17|1|1|1,2,0,1,0'],
        ['Proszek w torebce|3|4|7|2|1|2,1,1,1,2', 'Zwykła pastylka|7|10|8|1|1|0,1,4,2,0', 'Pastylka z dwóch warstw|16|18|8|3|3|1,2,10,3,0', 'Krople|10|9|17|2|2|2,4,1,4,0', 'Płatek na język|13|17|17|1|1|0,1,5,1,0'],
        ['Papierowa torebka|1|1|5|3|0|0,0,0,1,3', 'Blister|4|6|7|1|1|0,0,0,1,4', 'Blister z kalendarzem|10|13|9|1|2|0,0,0,2,9', 'Słoiczek z lekkim korkiem|8|5|16|1|2|0,0,0,1,6', 'Pudełko, które przypomina|12|15|15|1|1|0,0,0,2,5']],
      grupy: ['Zmarznięci studenci|Leczą się tym, co leży przy kasie.', 'Kaszlące biura|Jedna osoba kaszle, dwanaście słucha.', 'Śpiewacy operowi|Premiera w piątek. Ma działać.', 'Dziadkowie|Biorą już osiem innych tabletek.', 'Rodzice przedszkolaków|Dziecko ma to połknąć, a nie wypluć.', 'Przychodnie|Kupują hurtem i proszą o wykresy.', 'Hutnicy i górnicy|Kaszel zawodowy, od 1987 roku.', 'Nauczyciele|Sześć lekcji dziennie na jednym gardle.'],
      giganci: ['Medivaro|Colette Marchand|k|Największa sieć reklam z lekiem w tle.', 'Instytut Kessela|Rudolf Kessel|m|Instytut ma więcej prawników niż probówek.', 'Lotos Remedia|Arjun Nadar|m|Tanio, dużo i zawsze na czas.']
    },
    pojazdy: {
      n: 'Pojazdy', wyr: ['hulajnoga', 'hulajnogi', 'hulajnóg'], co: 'składana hulajnoga', J: 'Trwałość', C: 'Lekkość', M: 'Udźwig ramy', osobliwosc: 'Pojazdy mają sezon: od marca do sierpnia popyt rośnie o jedną piątą, zimą spada o jedną piątą.',
      stan: ['Spawanie', 'Lakier', 'Montaż', 'Regulacja', 'Pakowanie'], firmy: ['Trzecie Koło', 'Z Górki', 'Kółko z Garażu', 'Pod Wiatr'], modele: ['Turkot', 'Szosa', 'Krawężnik', 'Z Górki', 'Mały Wóz', 'Skrót', 'Kurz', 'Ostatni Tramwaj'],
      sloty: ['Rama', 'Koła', 'Napęd', 'Hamulec', 'Wykończenie'],
      cz: [
        ['Rura od karnisza|4|4|7|4|2|5,1,1,1,0', 'Stal spawana|8|11|5|2|1|7,1,1,1,0', 'Stal chromowana|17|20|4|1|3|11,3,1,1,0', 'Aluminium|14|9|18|2|2|8,2,1,1,0', 'Rama z jednego kawałka|14|18|16|0|2|5,1,1,1,0'],
        ['Kółka od wózka|3|3|7|2|1|0,0,3,1,0', 'Pełna guma|7|11|6|1|2|0,0,3,1,0', 'Koła pompowane|14|17|9|3|3|0,0,6,4,0', 'Koła z pianki|10|8|17|1|2|0,0,4,1,0', 'Koła bez dziur|13|17|16|0|2|0,0,3,1,0'],
        ['Noga|0|3|9|0|0|0,0,1,0,0', 'Sprężyna|7|8|8|2|1|1,0,3,2,0', 'Silnik z wiertarki|16|19|3|5|3|1,0,6,6,0', 'Przekładnia nożna|10|9|15|2|2|1,0,5,3,0', 'Silniczek w kole|15|17|17|2|1|0,0,3,3,0'],
        ['Podeszwa|0|0|6|3|0|0,0,0,1,0', 'Blaszka nad kołem|4|7|7|1|1|1,0,2,1,0', 'Tarcza|12|16|6|1|2|1,0,3,6,0', 'Linka|8|7|16|2|1|0,0,3,4,0', 'Hamulec, co odzyskuje siły|12|15|16|1|1|0,0,2,3,0'],
        ['Goły metal|1|1|7|2|1|0,1,0,0,2', 'Lakier z puszki|4|5|6|1|1|0,4,0,0,2', 'Trzy warstwy lakieru|11|14|5|0|2|0,10,0,0,3', 'Naklejki i torba|8|6|15|0|2|0,3,1,0,5', 'Lakier widoczny po zmroku|11|14|14|0|1|0,5,0,0,2']],
      grupy: ['Uczniowie|Kieszonkowe wypłacają w piątek.', 'Dojeżdżający do biura|Od tramwaju zostaje kilometr.', 'Kolekcjonerzy|Nie jeżdżą. Polerują.', 'Ludzie bez windy|Czwarte piętro, dwa razy dziennie.', 'Kurierzy|Sto adresów i jeden kręgosłup.', 'Wypożyczalnie|Klient odda to w krzakach.', 'Magazynierzy|Hala ma osiemset metrów.', 'Turyści|Widzą miasto raz i boczną drogą.'],
      giganci: ['Toczydło International|Hector Vane|m|Kupili już dziewięć fabryk kół. Potrzebowali jednej.', 'Rollmeister|Ulrike Stamm|k|Każda śruba ma u nich numer i opiekuna.', 'Velocar|Rui Taveira|m|Najgłośniejsze reklamy i najcichsze serwisy.']
    }
  };
  const IDB = Object.keys(BR);
  for (const id of IDB) {
    const B = BR[id]; B.id = id;
    B.cz = B.cz.map(l => l.map(s => { const [n, k, q, c, r, m, t] = s.split('|'); return { n, k: +k, q: +q, c: +c, r: +r, m: +m, t: t.split(',').map(Number) }; }));
    B.grupy = B.grupy.map(s => { const [n, op] = s.split('|'); return { n, op }; });
    B.giganci = B.giganci.map(s => { const [n, szef, pl, op] = s.split('|'); return { n, szef, pl, op }; });
  }
  // potrzeby grup: miesięczna liczba kupujących, budżet, jakość, cecha, wagi (cena, jakość, cecha), jak trafiają do nich media (5)
  const WZORGR = [
    { N: 760, P: 44, Q: 24, C: 26, w: [1.4, 0.7, 0.6], med: [3, 1, 2, 0, 3] }, { N: 640, P: 66, Q: 45, C: 38, w: [1, 1, 0.9], med: [3, 3, 2, 0, 1] },
    { N: 260, P: 122, Q: 76, C: 34, w: [0.6, 1.5, 0.6], med: [0, 1, 0, 3, 1] }, { N: 300, P: 70, Q: 34, C: 66, w: [1, 0.7, 1.4], med: [1, 3, 3, 0, 0] },
    { N: 230, P: 108, Q: 50, C: 74, w: [0.7, 1, 1.4], med: [1, 1, 1, 2, 3] }, { N: 380, P: 64, Q: 56, C: 28, w: [1.2, 1.2, 0.5], med: [0, 0, 2, 3, 0] },
    { N: 210, P: 104, Q: 70, C: 20, w: [0.7, 1.5, 0.4], med: [0, 2, 1, 3, 0] }, { N: 340, P: 58, Q: 38, C: 52, w: [1.1, 0.9, 1.1], med: [2, 1, 3, 0, 3] }];
  const MEDIA = ['Plakaty w tramwajach', 'Radio lokalne', 'Ulotki w sklepach', 'Targi branżowe', 'Filmiki znanych twarzy'];

  // ==== LUDZIE =====================================================================================================================================
  const WSP_J = [['Ines', 'Ines Albuquerque'], ['Marit', 'Marit Solberg'], ['Halina', 'Halina Wrzos'], ['Noor', 'Noor Haddad']], WSP_W = [['Tobiasz', 'Tobiasz Krok'], ['Dario', 'Dario Fontana'], ['Kwame', 'Kwame Asante'], ['Milan', 'Milan Petrović']];
  const REKINY = [['Cornelius Haak', 'Fundusz Ławica'], ['Leopold Varga', 'Fundusz Płetwa'], ['Sebastian Moreau-Kline', 'Fundusz Głębia']];
  const PRACOWNICY = ['Agnieszka Rudzik|k', 'Bogdan Sowa|m', 'Chidi Okeke|m', 'Dorota Paczka|k', 'Emeka Nwosu|m', 'Fatima Benali|k', 'Grzegorz Młot|m', 'Hanne Lund|k', 'Ivo Marković|m', 'Jadwiga Szpilka|k', 'Kofi Mensah|m', 'Lena Vogt|k', 'Mateusz Ucho|m', 'Nguyen Thi Lan|k', 'Oskar Belka|m', 'Paloma Ruiz|k', 'Rashid Karimi|m', 'Sylwia Kot|k', 'Tomek Drut|m', 'Urszula Cichy|k', 'Viktor Hale|m', 'Wanda Trybik|k', 'Yusuf Demir|m', 'Zofia Imadło|k'].map(s => { const [im, pl] = s.split('|'); return { im, pl }; });
  // cechy pracowników: sz = mnożnik szybkości, op = opis na karcie
  const CECHY = {
    spokojny: { n: 'spokój', op: 'bez niespodzianek' }, sprinter: { n: 'sprint', op: 'praca +20%, maszyna zużywa się szybciej' }, mentor: { n: 'mentor', op: 'reszta stanowiska +10%' }, samotnik: { n: 'solo', op: 'w pojedynkę +25%, w grupie −10%' },
    gadula: { n: 'gaduła', op: 'reszta stanowiska −8%, za to zmęczenie grupy −4' }, twardy: { n: 'żelazne plecy', op: 'męczy się o połowę wolniej' }, zlota: { n: 'złota rączka', op: 'jako mechanik +60%' }, dokladny: { n: 'aptekarska ręka', op: 'na swoim stanowisku: braki −3 punkty' },
    nocny: { n: 'nocny marek', op: 'nadgodziny nie męczą' }, uczen: { n: 'szybka nauka', op: 'wprawa rośnie dwa razy szybciej' }, leniwy: { n: 'rozsądne tempo', op: 'praca −10%, męczy się o połowę wolniej' }, pasjonat: { n: 'pasja', op: 'na najlepszym stanowisku +15%' }
  };
  const SIECI = ['Hurtownia Brzoza|Teresa Brzoza|k', 'Domy Towarowe Alba|Sergio Alba|m', 'Sieć Za Rogiem|Beata Rogala|k', 'Port Kupiecki Lomé|Afi Dossou|k', 'Magazyny Kestrel|Owen Kestrel|m', 'Skład Kolejowy Ankona|Livia Conti|k', 'Handel Dolny|Piotr Dolny|m', 'Targ Wschodni|Aigerim Sapar|k', 'Bazar Trzy Lwy|Rahim Lwowski|m', 'Statki i Sklepy Bergen|Astrid Moe|k'].map(s => { const [n, im, pl] = s.split('|'); return { n, im, pl }; });
  // zleceniodawcy z pierwszego rozdziału: nazwisko | kim jest
  const KLIENCI = ['Pani Krysia z parteru|widzi wszystko i wszystkim opowiada', 'Rusłan, kierowca autobusu|linia 14, pętla za cmentarzem', 'Klub szachowy „Pat”|trzydziestu członków, jeden grzejnik', 'Doktor Amara Sey|przyjmuje do ostatniego pacjenta', 'Kiosk pana Zenka|otwarty, gdy pan Zenek wstanie', 'Szkoła nr 8|dyrektor pyta o fakturę', 'Orkiestra strażacka|grają głośno, płacą powoli', 'Lucía Prado, przewodniczka|cztery wycieczki dziennie', 'Warsztat braci Kos|bracia nie rozmawiają ze sobą', 'Hotel Pod Czaplą|dwie gwiazdki, trzecia odpadła', 'Biblioteka na Wzgórzu|cisza obowiązuje też dostawców', 'Kapitan Jens Holm|prom dwa razy w tygodniu', 'Pralnia Biały Kołnierz|właścicielka zna wszystkie plamy w mieście', 'Spółdzielnia „Jutrzenka”|kupuje po naradzie', 'Babcia wspólnika|kupi, ale musi być tanio', 'Teatr Lalek|dwanaście lalek, dwoje aktorów', 'Drużyna juniorek|trenerka negocjuje jak zawodowiec', 'Pan Teofil, wynalazca|chce zajrzeć do środka', 'Radio Osiedle|nadają z kuchni', 'Piekarnia U Leny|zamówienie składa o czwartej rano', 'Schronisko Sowia Półka|dostawa pieszo', 'Biuro rachunkowe Zero|każdy cent ma nazwisko', 'Stacja meteo Północ|minus trzydzieści i wiatr', 'Joao, artysta uliczny|płaci monetami', 'Dom Seniora Klon|recenzują bez litości', 'Zakład pogrzebowy Zorza|cenią ciszę i punktualność', 'Komitet kolejkowy|już czekają', 'Studentki z drugiego piętra|jedna kupi, sześć pożyczy', 'Ekipa filmowa|potrzebują na wczoraj', 'Ambasador bez ambasady|prosi o rachunek na kraj, którego nie ma'].map(s => { const [n, op] = s.split('|'); return { n, op }; });
  // czego chcą akcjonariusze; przeciw = czego nie da się obiecać równocześnie
  const CHCE = {
    dywidenda: { n: 'Dywidenda', obiet: 'wypłata co roku', przeciw: 'rozwoj', koszt: 9 }, rozwoj: { n: 'Nowe wyroby', obiet: 'pieniądze na nowe wyroby', przeciw: 'dywidenda', koszt: 9 },
    etaty: { n: 'Miejsca pracy', obiet: 'żadnych zwolnień', przeciw: 'ciecia', koszt: 7 }, ciecia: { n: 'Niższe koszty', obiet: 'tańsza fabryka', przeciw: 'etaty', koszt: 5 },
    stolek: { n: 'Miejsce w radzie', obiet: 'krzesło w radzie', przeciw: 'stolek', koszt: 6 }, spokoj: { n: 'Spokój', obiet: 'żadnych kredytów i skandali', przeciw: '', koszt: 5 }
  };
  const AKCJONARIUSZE = [
    ['Hrabina Odile de Brac', 'k', 'stolek', 'Kto właściwie siedzi po prawej stronie prezesa?'], ['Fundusz Wdów i Sierot', 'm', 'dywidenda', 'Nasi podopieczni jedzą co miesiąc. Państwo płacą kiedy?'], ['Roland Pütz', 'm', 'ciecia', 'Widziałem w toalecie dwa rodzaje mydła. Dwa.'],
    ['Siostry Mirabelli', 'k', 'spokoj', 'Kupiłyśmy te akcje, żeby o nich nie myśleć.'], ['Dr Ibrahim Saleh', 'm', 'rozwoj', 'Od roku pokazujecie mi to samo pudełko.'], ['Związek Emerytów Portowych', 'm', 'etaty', 'Mój wnuk pracuje u was na drugiej zmianie.'],
    ['Agata Mrówka', 'k', 'rozwoj', 'W laboratorium pali się światło po szóstej? Jeśli nie, sprzedaję.'], ['Baron Otto Zinn', 'm', 'stolek', 'Na zebraniu nie wyczytano mojego tytułu.'], ['Klub Inwestorek „Skarpeta”', 'k', 'dywidenda', 'Skarpeta ma być pełniejsza niż rok temu. Tyle.'],
    ['Burmistrz Lars Ekdal', 'm', 'etaty', 'Połowa miasteczka je śniadanie w waszej stołówce.'], ['Pani Szu-Fen Lo', 'k', 'ciecia', 'Policzyłam wasze żarówki. Dlaczego palą się w niedzielę?'], ['Notariusz Emil Drab', 'm', 'spokoj', 'Skandal to jedyne, czego nie da się poświadczyć.'],
    ['Fundacja Północny Brzeg', 'k', 'rozwoj', 'Dajemy na wynalazki. Na dywany nie dajemy.'], ['Wujek Remigiusz', 'm', 'dywidenda', 'Ja się nie znam. Kiedy przelew?']].map(([n, pl, chce, cytat]) => ({ n, pl, chce, cytat }));
  const DOSTAWCY = ['Śruby Kowalik', 'Baltic Parts', 'Zakład nr 6', 'Orient Komponent', 'Bracia Falk', 'Sur Materiales', 'Hurt Wołga', 'Cichy i Wspólnicy'];
  const REWIDENCI = ['Prudencja Skrupuł|k|ludzie', 'Ezra Whitlock|m|pieniadze', 'Mei Tanaka|k|technika', 'Anzelm Kwit|m|pieniadze', 'Odra Lindqvist|k|ludzie', 'Baptiste Roux|m|technika'].map(s => { const [im, pl, sp] = s.split('|'); return { im, pl, sp }; });

  // ==== TEKSTY =====================================================================================================================================
  // zdarzenia garażu: od | temat | treść | skutek (id obsługuje r1)
  const ZD1 = [
    ['Sąsiad spod trójki', 'Hałas', 'O dwudziestej drugiej to jest wiertarka czy koncert? Proszę kończyć wcześniej.', 'mniejgodz', 'Godziny −12'], ['Urząd Miasta', 'Kiermasz na rynku', 'Zwolniło się miejsce między miodem a skarpetami. Bezpłatnie.', 'klienci2', 'Dwa nowe zlecenia'],
    ['Hurtownia', 'Wyprzedaż końcówek', 'Schodzimy z magazynu. Do końca miesiąca części tańsze o jedną piątą.', 'taniej', 'Części −20% w tym miesiącu'], ['Właściciel garażu', 'Dach', 'Dach przecieka, ale tylko gdy pada. Proszę dopłacić do papy.', 'dach', 'Kasa −60 $'],
    ['Ciotka z Gdyni', 'Trzymam kciuki', 'Przesyłam sto dolarów i słoik ogórków. Ogórki zwrotne.', 'ciotka', 'Kasa +100 $'], ['Lokalna gazeta', 'Notka na stronie 7', 'Napisaliśmy o was trzy zdania. W jednym jest błąd, ale adres się zgadza.', 'klienci1', 'Jedno nowe zlecenie'],
    ['Kolega z wojska', 'Mam wolny weekend', 'Umiem trzymać i podawać. Za pizzę.', 'wiecejgodz', 'Godziny +16'], ['Bank', 'Opłata za prowadzenie konta', 'Opłata wynika z cennika. Cennik wynika z opłaty.', 'bank', 'Kasa −30 $'],
    ['Pan Teofil, wynalazca', 'Poprawiłem wam instrukcję', 'Była w dwóch miejscach nieprawdziwa. Teraz jest w jednym.', 'wiecejgodz2', 'Godziny +8'], ['Elektrownia', 'Przerwa w dostawie', 'We wtorek prądu nie będzie. W środę też, ale o tym napiszemy w środę.', 'mniejgodz', 'Godziny −12'],
    ['Komitet osiedlowy', 'Polecamy was', 'Na zebraniu mówiono o was dobrze, a u nas to rzadkie.', 'dluzej', 'Wszyscy zleceniodawcy czekają miesiąc dłużej'], ['Hurtownia', 'Podwyżka', 'Ceny części idą w górę. My też jesteśmy zaskoczeni.', 'drozej', 'Części +15% w tym miesiącu']];
  // zdarzenia linii: temat, treść, skutek
  const ZD2 = [
    ['Stołówka', 'Dziś gulasz', 'Załoga wraca z obiadu w dobrym humorze. I ciężka.', 'odpoczynek', 'Zmęczenie wszystkich −10'], ['Hydraulik', 'Kałuża', 'Pod drugim stanowiskiem jest kałuża. Nie moja.', 'zuzycie', 'Zużycie jednej maszyny +25'], ['Dostawca', 'Rabat za wierność', 'Czwarte zamówienie w kwartale. Należy się.', 'rabat', 'Kasa +600 $'],
    ['Inspektor BHP', 'Kask', 'Kask nosi się na głowie. Mandat w załączniku.', 'mandat', 'Kasa −500 $'], ['Załoga', 'Regał', 'Zrobiliśmy regał ze starych palet. Stoi. Proszę nie pytać, dlaczego.', 'regal', 'Jedna półka +8 miejsc'], ['Szkoła zawodowa', 'Praktyki', 'Przyślemy kogoś na praktykę. Umie dużo, tylko jeszcze o tym nie wie.', 'kandydat', 'Nowa osoba do zatrudnienia'],
    ['Portiernia', 'Mecz', 'W środę finał. Jeśli ktoś zapyta, telewizor w portierni nie działa.', 'mecz', 'Zmęczenie wszystkich +6'], ['Księgowa', 'Zwrot podatku', 'Urząd się pomylił na naszą korzyść. Sprawdziłam trzy razy.', 'rabat', 'Kasa +600 $'], ['Mechanik z sąsiedztwa', 'Przechodziłem obok', 'Dokręciłem wam jedną śrubę. Reszta była gorsza.', 'smar', 'Zużycie wszystkich maszyn −10']];
  const PLOTKI3 = ['Prasa pisze, że klienci chcą „więcej wszystkiego”. Badanie kosztowało milion.', 'Prezes giganta zapytany o naszą firmę odpowiedział: „O kogo?”.', 'Sprzedawczyni z Alby mówi, że ludzie macają nasz wyrób dłużej niż inne.', 'Ktoś zamówił jedną sztukę na adres konkurencji. Wysłaliśmy z pozdrowieniami.', 'Reklama w radiu poszła o piątej rano. Zadzwonił piekarz.', 'Na targach nasze stoisko stało obok wyjścia. Zobaczyli nas wszyscy, w pośpiechu.', 'Znajomy z hurtowni słyszał, że giganci też robią ankiety. Pytają siebie nawzajem.', 'Dziecko wspólnika narysowało nowe logo. Jest lepsze.', 'List od klienta: „Działa. Jestem rozczarowany, bo miałem przygotowaną reklamację”.'];
  const PRASA5 = ['Klient z Porto przysłał nagranie. Komentarzy jest więcej niż sekund.', 'Program śniadaniowy pokazał nasz wyrób obok gaśnicy.', 'Konkurencja wykupiła reklamę: „U nas nudno i bezpiecznie”.', 'Sklep w Malmö wystawił nasz karton za drzwi. Z kartką „nie dotykać”.', 'Minister zapytany o sprawę powiedział, że ma inny model.', 'Dziennikarka czeka przed bramą trzeci dzień. Załoga nosi jej herbatę.', 'Infolinia prosi o drugą osobę i melisę.', 'Ktoś sprzedaje w sieci koszulki z naszą wadą. Idą dobrze.'];
  const PIETRA = [
    { id: 'zarzad', n: 'Księgowość', sp: 'pieniadze' }, { id: 'prawny', n: 'Dział prawny', sp: 'ludzie' }, { id: 'sprzedaz', n: 'Sprzedaż', sp: 'pieniadze' }, { id: 'lab', n: 'Laboratorium', sp: 'technika' }, { id: 'kadry', n: 'Kadry', sp: 'ludzie' },
    { id: 'fabryka', n: 'Fabryka', sp: 'technika' }, { id: 'magazyn', n: 'Magazyn', sp: 'technika' }, { id: 'nieruch', n: 'Budynki', sp: 'pieniadze' }, { id: 'stolowka', n: 'Stołówka i ochrona', sp: 'ludzie' }];
  // sześć wielkości, każdą zna trzech świadków: [nazwa, [piętro, jak ją widzi] ×3, przedział]
  const WIELKOSCI = [
    ['Ludzie', [['kadry', 'Etaty na liście płac'], ['stolowka', 'Obiady wydane dziennie'], ['prawny', 'Podpisane umowy o pracę']], [1800, 5200]], ['Towar', [['fabryka', 'Wyprodukowane palety'], ['magazyn', 'Palety przyjęte na stan'], ['sprzedaz', 'Palety na fakturach']], [6000, 19000]],
    ['Patenty', [['lab', 'Patenty w gablocie'], ['prawny', 'Opłacone patenty'], ['zarzad', 'Patenty w majątku']], [40, 190]], ['Maszyny', [['fabryka', 'Maszyny na hali'], ['zarzad', 'Maszyny w ewidencji'], ['nieruch', 'Maszyny w polisie']], [120, 640]],
    ['Powierzchnia', [['nieruch', 'Metry według aktów'], ['stolowka', 'Metry na trasie strażników'], ['magazyn', 'Metry na planie pożarowym']], [21000, 88000]], ['Klienci', [['sprzedaz', 'Stali klienci'], ['lab', 'Klienci w badaniu'], ['kadry', 'Klienci na premiach sprzedawców']], [300, 2400]]];
  const TRUPY = { zarzad: 'dług ukryty pod nazwą „inne”', prawny: 'pozew, o którym nikt nie wspomniał', sprzedaz: 'faktury dla firm, które nie istnieją', lab: 'patenty wygasłe w zeszłym roku', kadry: 'trzystu pracowników, których nie ma', fabryka: 'maszyny z tektury od strony korytarza', magazyn: 'palety puste w środku', nieruch: 'budynek zastawiony dwa razy', stolowka: 'ochrona wystawia rachunki za duchy' };
  const PERLY = { zarzad: 'nadpłacony podatek', prawny: 'wygrany proces, czeka na wypłatę', sprzedaz: 'umowa na dziesięć lat', lab: 'prototyp w szafie, lepszy od naszych', kadry: 'zespół, który chce zostać', fabryka: 'nowa hala, jeszcze w folii', magazyn: 'zapomniany skład drogich części', nieruch: 'działka przy przyszłej stacji', stolowka: 'kucharka, dla której ludzie nie odchodzą' };
  // artykuły statutu: w = co lubią radni (zysk, ludzie, jakość, wzrost, spokój), sk = skutek w grze
  const ARTYKULY = [
    { id: 'udzial', n: 'Załoga dostaje część zysku', w: [-2, 3, 0, 0, 1], sk: 'Moc fabryki +12%, zysk −8%' }, { id: 'gwar', n: 'Pięć lat gwarancji', w: [-1, 0, 3, 0, 0], sk: 'Klienci chętniejsi o 5 punktów, koszt sztuki +4%' },
    { id: 'dywid', n: 'Dywidenda co kwartał', w: [3, -1, -1, -1, 1], sk: 'Wycena ×1,25, zysk −6%' }, { id: 'labor', n: 'Dziesiąta część zysku na laboratorium', w: [-1, 0, 2, 2, 0], sk: 'Badania +2 co kwartał, zysk −10%' },
    { id: 'zwoln', n: 'Zakaz zwolnień', w: [-1, 3, 0, -1, 1], sk: 'Udziały załogi tańsze o 15%, zysk −4%' }, { id: 'placa', n: 'Szef zarabia najwyżej osiem najniższych pensji', w: [0, 2, 0, -1, 0], sk: 'Zaufanie +2 co kwartał, wycena ×0,95' },
    { id: 'otwarte', n: 'Patenty dla wszystkich', w: [-2, 0, 2, 0, -1], sk: 'Badania liczą się o połowę więcej, rywale lepsi o 2 punkty co kwartał' }, { id: 'jawna', n: 'Na pudełku jest koszt wytworzenia', w: [-1, 1, 1, 0, 1], sk: 'Klienci chętniejsi o 4 punkty, cena najwyżej 2,2 × koszt' },
    { id: 'marka', n: 'Jedna marka na wszystkim', w: [1, 0, 0, 2, 0], sk: 'Rozpoznawalność rośnie dwa razy szybciej' }, { id: 'zakupy', n: 'Kupujemy, co się da', w: [1, -1, -1, 3, -2], sk: 'Co kwartał znika najsłabszy wyrób rywali, koszt 4% zysku' },
    { id: 'garaz', n: 'Rada obraduje w garażu', w: [0, 1, 1, -1, 2], sk: 'Każda rozmowa w radzie działa o 6 punktów mocniej' }, { id: 'spadochron', n: 'Złote spadochrony', w: [3, -3, -1, 0, 0], sk: 'Wycena ×1,15, zaufanie −2 co kwartał' }];
  const KIERUNKI = {
    zaloga: { n: 'Firma należy do załogi', art: ['udzial', 'zwoln', 'placa', 'garaz', 'jawna'], cel: 'Udziały załogi', jedn: '%', op: 'Zysk idzie na wykup akcji dla ludzi z hali.' },
    maszyna: { n: 'Maszyna do pieniędzy', art: ['dywid', 'spadochron', 'marka', 'zakupy', 'labor'], cel: 'Wycena firmy', jedn: 'mln $', op: 'Liczy się wycena. Reszta to opis wyceny.' },
    standard: { n: 'Warsztat świata', art: ['otwarte', 'labor', 'gwar', 'jawna', 'udzial'], cel: 'Badania', jedn: '', op: 'Wspólny standard, z którego może korzystać każdy.' },
    imperium: { n: 'Jedna firma na wszystko', art: ['zakupy', 'marka', 'dywid', 'gwar', 'spadochron'], cel: 'Grupy klientów, w których jesteśmy pierwsi', jedn: '', op: 'Nie da się wejść do sklepu i nas ominąć.' }
  };
  const WARTOSCI = ['zysk', 'ludzie', 'jakość', 'wzrost', 'spokój'];

  // ==== WSPÓLNE DROBIAZGI ==========================================================================================================================
  const tak = (tekst, w) => Object.assign({ ok: true, tekst: tekst || '' }, w), nie = blad => ({ ok: false, blad });
  const kop = x => JSON.parse(JSON.stringify(x)), suma = (l, f) => l.reduce((a, x) => a + (f ? f(x) : x), 0), br = k => BR[k.g.br];
  const list = (k, od, t, x) => { const g = k.g; g.poczta.unshift({ od, t, x, nr: k.nr }); if (g.poczta.length > 40) g.poczta.pop(); g.nowe = (g.nowe || 0) + 1; };
  // zdarzenie, którego w tym rozdziale jeszcze nie było w poczcie
  const swieze = (k, L) => { const w = L.filter(z => { const t = Array.isArray(z) ? z[2] : z; return !k.g.poczta.some(p => p.nr === k.nr && p.x.includes(t)); }); return w.length ? w : L; };
  const nastroj = (k, kto, o) => { k.g.wsp[kto] = ogr(k.g.wsp[kto] + o, 0, 100); };
  const zauf = (k, o) => { k.g.zaufanie = ogr(k.g.zaufanie + o, 0, 100); };
  const kasa = (k, x, nr = k.nr) => { const j = JEDN[nr]; return nr === 8 ? `${liczba(x / 1000, 1)} mln $` : `${liczba(x, nr >= 4 ? 1 : 0)} ${j}`; };
  // projekt: suma pięciu części
  function zlicz(B, p) {
    const s = { k: 0, q: 0, c: 0, r: 0, m: 0, t: [0, 0, 0, 0, 0], T: 0 };
    for (let i = 0; i < 5; i++) { const x = B.cz[i][p[i]]; s.k += x.k; s.q += x.q; s.c += x.c; s.r += x.r; s.m += x.m; for (let j = 0; j < 5; j++) s.t[j] += x.t[j]; }
    s.T = suma(s.t); s.ok = s.m <= S.limitMiejsca; return s;
  }
  const odm = (k, n) => { const w = br(k).wyr; return odmiana(n, w[0], w[1], w[2]); };
  // wzorcowa partia: bot gra rozdział po cichu na kopii, bez celu; z jej wyniku liczy się cel, więc cel zawsze jest do osiągnięcia
  function wzorzec(k, nr, ile, miara) { const l = []; for (let i = 0; i < ile; i++) { const x = kop(k); x.los = (x.los + i * 104729 + 13) % 2147483646 + 1; x.g.cisza = 1; BOTY[nr](x); l.push(miara(x)); } return l; }
  const medalZa = (ile, l) => (ile >= l[1] ? 3 : ile >= l[0] ? 2 : 1), BOTY = [], CELE = [], START = [];
  const premia = k => { const m = k.medale[k.nr - 2] || 1; return 1 + (m - 1) * 0.08; };   // lepszy medal = trochę więcej na start

  function dotrzymaj(k, i) {
    const g = k.g, o = g.obietnice[i], r = g.r; if (!o || o.st) return nie('Ta sprawa jest zamknięta.'); const c = kosztObietnicy(k, i);
    if (r.kasa < c) return nie(`Brakuje ${kasa(k, c - r.kasa)}.`); r.kasa = zaokr(r.kasa - c, 1); o.st = 'dotrzymana'; zauf(k, 3); return tak(`${o.kto}: obietnica dotrzymana.`);
  }
  const kosztObietnicy = (k, i) => { const o = k.g.obietnice[i]; return k.nr === 7 ? Math.round(CHCE[o.co].koszt * 0.4) : k.nr === 8 ? CHCE[o.co].koszt * 60 : CHCE[o.co].koszt; };

  // ==== 1. GARAŻ ===================================================================================================================================
  const R1 = S.r1;
  function tanio(B, Q, C) { if (!B.tab) { B.tab = []; for (let i = 0; i < 243; i++) { const p = [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9) % 3, Math.floor(i / 27) % 3, Math.floor(i / 81)], s = zlicz(B, p); if (s.ok) B.tab.push({ p, s }); } } let n = 1e9; for (const x of B.tab) if (x.s.q >= Q && x.s.c >= C && x.s.k < n) n = x.s.k; return n; }
  function nowyKlient(k) {
    const r = k.g.r, B = br(k); if (!r.kolejka.length) return null; const id = r.kolejka.shift(); let Q, C, K = 1e9;
    for (let i = 0; i < 40 && K > 1e8; i++) { Q = rzut(k, 16, 62); C = rzut(k, 16, 50); K = tanio(B, Q, C); }
    if (K > 1e8) { Q = 25; C = 30; K = tanio(B, Q, C); }
    const P = Math.round(K * (1.35 + los(k) * 0.75) + 6), x = { id, szt: szansa(k, 0.2) ? rzut(k, 8, 12) : rzut(k, 2, 7), P, Q, C, zna: 0, sz: { P: P + rzut(k, -7, 7), Q: Q + rzut(k, -8, 8), C: C + rzut(k, -8, 8) }, do: r.m + rzut(k, 2, 4), kup: 0 };
    r.klienci.push(x); return x;
  }
  const widzi = (x, pelna) => (x.zna || pelna ? x : { P: x.sz.P - 3, Q: x.sz.Q + 3, C: x.sz.C + 3 });
  const powod = (o, x) => { const l = []; if (o.cena > x.P) l.push(['cena', o.cena - x.P]); if (o.q < x.Q) l.push(['q', x.Q - o.q]); if (o.c < x.C) l.push(['c', x.C - o.c]); return l; };
  const godzNaSzt = s => zaokr(s.T / 10, 1);
  function zyczenia(k) {
    const r = k.g.r, a = rzut(k, 0, 1), b = rzut(k, 0, 1);
    r.zycz = { j: a ? { co: 'q', x: rzut(k, 34, 50) } : { co: 'r', x: rzut(k, 7, 10) }, w: b ? { co: 'szt', x: rzut(k, 10, 16) } : { co: 'cena', x: rzut(k, 42, 58) } };
  }
  START[1] = k => {
    const g = k.g; g.r = { m: 1, max: poz(k, ...R1.mies), kasa: poz(k, ...R1.kasa), godz: R1.godz, klienci: [], kolejka: tasuj(k, KLIENCI.map((x, i) => i)), zapas: [], stary: null, cena: 45, ile: 12, sprz: 0, czesci: 1, zd: null, raport: null, cel: null };
    for (let i = 0; i < 10; i++) nowyKlient(k); zyczenia(k);
    const w = wzorzec(k, 1, 2, x => [x.g.r.sprz, x.g.r.kasa]), f = poz(k, ...R1.wzor), p = g.r.kasa; g.r.cel = { szt: Math.max(12, Math.round(suma(w, x => x[0]) / 2 * f)), kasa: Math.round((p + Math.max(150, suma(w, x => x[1]) / 2 - p) * f) / 10) * 10 };
  };
  CELE[1] = k => { const r = k.g.r, C = r.cel; return [{ t: 'Sprzedane sztuki', jest: r.sprz, cel: C.szt, ok: r.sprz >= C.szt }, { t: 'Pieniądze w puszce', jest: r.kasa, cel: C.kasa, ok: r.kasa >= C.kasa, tekst: `${liczba(r.kasa)} / ${liczba(C.kasa)} $` }, { t: 'Czas', tekst: `miesiąc ${Math.min(r.m, r.max)} z ${r.max}`, p: Math.min(1, r.m / r.max), zle: r.m >= r.max, ok: false }]; };
  const r1 = {
    czesc(k, s, i) { if (i > 2 || !br(k).cz[s][i]) return nie('Tej części jeszcze nie ma w katalogu.'); k.g.projekt[s] = i; return tak(); },
    cena(k, x) { k.g.r.cena = ogr(Math.round(x), 5, 200); return tak(); },
    ile(k, x) { k.g.r.ile = ogr(Math.round(x), 0, 60); return tak(); },
    cenaZapasu(k, i, x) { const z = k.g.r.zapas[i]; if (!z) return nie('Nie ma tej serii.'); z.cena = ogr(Math.round(x), 1, 200); return tak(); },
    rozmowa(k, i) { const r = k.g.r, x = r.klienci[i]; if (!x || x.kup) return nie('Nie ma z kim rozmawiać.'); if (x.zna) return nie('Już wiadomo, czego chce.'); if (r.godz < R1.rozmowa) return nie('Brakuje godzin w tym miesiącu.'); r.godz -= R1.rozmowa; x.zna = 1; return tak(`${KLIENCI[x.id].n}: do ${x.P} $, ${br(k).J.toLowerCase()} ${x.Q}, ${br(k).C.toLowerCase()} ${x.C}.`); },
    targ(k) { const r = k.g.r; if (r.godz < R1.targ) return nie('Brakuje godzin w tym miesiącu.'); if (!r.kolejka.length) return nie('Wszyscy w okolicy już was znają.'); r.godz -= R1.targ; const a = nowyKlient(k), b = nowyKlient(k); return tak(`Nowe zlecenia: ${[a, b].filter(Boolean).map(x => KLIENCI[x.id].n).join(', ')}.`); },
    // podsumowanie projektu i serii: koszt, godziny, kto by kupił (według tego, co wiadomo)
    plan(k) {
      const g = k.g, r = g.r, s = zlicz(br(k), g.projekt), zm = r.stary ? g.projekt.filter((x, i) => x !== r.stary[i]).length : 5, koszt = Math.round(s.k * r.czesci), naSzt = godzNaSzt(s);
      const maks = Math.max(0, Math.min(Math.floor(r.godz / naSzt), Math.floor((r.kasa - zm * R1.proto) / Math.max(1, koszt))));
      return { s, koszt, zm, proto: zm * R1.proto, naSzt, godz: zaokr(naSzt * r.ile, 1), maks, razem: r.ile ? koszt * r.ile + zm * R1.proto : 0, chetni: r.klienci.map((x, i) => (x.kup ? null : { i, pow: powod({ cena: r.cena, q: s.q, c: s.c }, widzi(x)) })).filter(Boolean) };
    },
    miesiac(k) {
      const g = k.g, r = g.r, B = br(k), P = r1.plan(k); if (!P.s.ok && r.ile) return nie(`${B.M}: ${P.s.m} z ${S.limitMiejsca}. Trzeba coś zmniejszyć.`); if (r.ile > P.maks) return nie(P.godz > r.godz ? 'Za mało godzin na taką serię.' : 'Za mało pieniędzy na taką serię.');
      const rap = { m: r.m, zrob: r.ile, sprz: 0, przych: 0, zwroty: 0, koszt: P.razem, kto: [] };
      if (r.ile) { r.kasa -= P.razem; r.stary = g.projekt.slice(); r.zapas.push({ n: `Seria ${r.m}`, szt: r.ile, cena: r.cena, q: P.s.q, c: P.s.c, r: P.s.r }); }
      const kol = r.klienci.filter(x => !x.kup).sort((a, b) => b.P - a.P || a.id - b.id);
      for (const x of kol) {
        const of = r.zapas.filter(z => z.szt > 0 && !powod(z, x).length).sort((a, b) => a.cena - b.cena); let zost = x.szt, wz = 0, zap = 0;
        for (const z of of) { const n = Math.min(z.szt, zost); z.szt -= n; zost -= n; wz += n; zap += n * z.cena; for (let j = 0; j < n; j++) if (los(k) * 100 < z.r) { rap.zwroty++; zap -= z.cena; } if (!zost) break; }
        if (wz) { rap.sprz += wz; rap.przych += zap; x.szt = zost; if (!g.pierwszy) g.pierwszy = x.id; if (!zost) x.kup = r.m; rap.kto.push({ id: x.id, szt: wz, ok: 1, brak: zost }); }
        else { const naj = r.zapas.filter(z => z.szt > 0).map(z => powod(z, x)).sort((a, b) => a.length - b.length)[0]; rap.kto.push({ id: x.id, ok: 0, pow: naj && naj.length ? naj : null }); }
      }
      r.zapas = r.zapas.filter(z => z.szt > 0); r.sprz += rap.sprz; r.kasa += rap.przych - R1.czynsz; zauf(k, rap.sprz ? ogr(2 - rap.zwroty, -3, 2) : 0);
      const Z = r.zycz, spel = { j: r.ile ? (Z.j.co === 'q' ? P.s.q >= Z.j.x : P.s.r <= Z.j.x) : false, w: Z.w.co === 'szt' ? rap.sprz >= Z.w.x : r.ile > 0 && r.cena <= Z.w.x }; rap.zycz = spel; nastroj(k, 'j', spel.j ? 5 : -3); nastroj(k, 'w', spel.w ? 5 : -3);
      r.raport = rap; r.czesci = 1; const jest = r.cel && r.sprz >= r.cel.szt && r.kasa >= r.cel.kasa;
      if (jest) { KG.wygrana(k, KG.medalZaTempo(r.m, r.max + 0.9), `W ${r.m}. miesiącu bilans się zgadza: ${r.sprz} ${odm(k, r.sprz)} u ludzi i ${liczba(r.kasa)} $ w puszce po farbie. ${g.J.im} liczy jeszcze raz, bo nie wierzy.`); return tak('', { rap }); }
      r.m++; if (r.m > r.max) { if (r.cel) KG.porazka(k, `Właściciel garażu oddał kaucję i dorzucił życzenia. Sprzedane sztuki: ${r.sprz} z ${r.cel.szt}, pieniądze: ${liczba(r.kasa)} z ${liczba(r.cel.kasa)} $.`); else k.wynik = { cisza: 1 }; return tak('', { rap }); }
      const odeszli = r.klienci.filter(x => !x.kup && x.do < r.m); rap.odeszli = odeszli.map(x => x.id); r.klienci = r.klienci.filter(x => !odeszli.includes(x) && !x.kup);
      r.godz = R1.godz; for (let i = rzut(k, 2, 3); i > 0; i--) nowyKlient(k); zyczenia(k); zdarzenie1(k); r.ile = 0; return tak('', { rap });
    }
  };
  function zdarzenie1(k) {
    const r = k.g.r, wolne = ZD1.map((x, i) => i).filter(i => !(r.byly || []).includes(i)), i = wybierz(k, wolne.length ? wolne : [0]), Z = ZD1[i]; (r.byly = r.byly || []).push(i); r.zd = i;
    ({ mniejgodz: () => { r.godz -= 12; }, klienci2: () => { nowyKlient(k); nowyKlient(k); }, klienci1: () => { nowyKlient(k); }, taniej: () => { r.czesci = 0.8; }, drozej: () => { r.czesci = 1.15; }, dach: () => { r.kasa -= Math.min(60, Math.max(0, r.kasa)); }, ciotka: () => { r.kasa += 100; }, wiecejgodz: () => { r.godz += 16; }, wiecejgodz2: () => { r.godz += 8; }, bank: () => { r.kasa -= Math.min(30, Math.max(0, r.kasa)); }, dluzej: () => { r.klienci.forEach(x => { x.do++; }); } })[Z[3]]();
    list(k, Z[0], Z[1], `${Z[2]} (${Z[4]})`);
  }
  BOTY[1] = k => {
    const g = k.g, r = () => k.g.r, B = br(k); tanio(B, 0, 0);
    while (!k.wynik) {
      const R = r(); let roz = Math.min(5, R.max - R.m + 2); for (const x of R.klienci.slice().sort((a, b) => b.szt - a.szt)) if (!x.kup && !x.zna && roz-- > 0) r1.rozmowa(k, R.klienci.indexOf(x));
      if (R.klienci.filter(x => !x.kup).length < 6 && R.m < R.max) r1.targ(k);
      let naj = { w: 0 }; const kl = R.klienci.filter(x => !x.kup).map(x => Object.assign({ szt: x.szt }, (({ P, Q, C }) => ({ P, Q, C }))(widzi(x))));
      for (const { p, s } of B.tab) {
        const pas = kl.filter(x => x.Q <= s.q && x.C <= s.c).sort((a, b) => b.P - a.P); if (!pas.length) continue; const zm = R.stary ? p.filter((x, i) => x !== R.stary[i]).length : 5, kosz = Math.round(s.k * R.czesci), maks = Math.min(Math.floor(R.godz / godzNaSzt(s)), Math.floor((R.kasa - R1.czynsz * 0.5 - zm * R1.proto) / kosz)); let n = 0;
        for (const x of pas) { n += x.szt; const m = Math.min(n, maks); if (m <= 0) continue; const w = m * (x.P * (1 - s.r / 100) - kosz) - zm * R1.proto + m * 4; if (w > naj.w) naj = { w, p, cena: x.P, n: m }; }
      }
      if (naj.w > 0) { g.projekt = naj.p.slice(); r1.cena(k, naj.cena); r1.ile(k, naj.n); } else r1.ile(k, 0);
      R.zapas.forEach((z, i) => { const l = kl.filter(x => x.Q <= z.q && x.C <= z.c).sort((a, b) => a.P - b.P); r1.cenaZapasu(k, i, l.length ? l[0].P : Math.max(5, z.cena - 6)); });
      if (!r1.miesiac(k).ok) { r1.ile(k, 0); if (!r1.miesiac(k).ok) break; }
    }
  };

  // ==== 2. LINIA ===================================================================================================================================
  const R2 = S.r2, KROKI = 20;
  function nowyCzlowiek(k, kolejka) {
    const x = PRACOWNICY[kolejka.shift() % PRACOWNICY.length], c = wybierz(k, Object.keys(CECHY)), moc = rzut(k, 0, 4);
    return { im: x.im, pl: x.pl, cecha: c, um: [0, 1, 2, 3, 4].map(i => zaokr((i === moc ? 1.15 : 0.7) + los(k) * 0.35, 2)), zm: rzut(k, 5, 25), lo: 60, post: -1 };
  }
  const czas = (k, i) => Math.max(2, zlicz(br(k), k.g.projekt).t[i]) * 3;                 // minuty pracy jednej sztuki na stanowisku
  const formaZm = z => (z > 50 ? 1 - (z - 50) / 110 : 1);
  function sila(g, x, grupa) {                                                              // ile pracy daje osoba na stanowisku, z cechami całej grupy
    const c = x.cecha; let s = x.um[x.post] * formaZm(x.zm); if (c === 'sprinter') s *= 1.2; if (c === 'leniwy') s *= 0.9; if (c === 'samotnik') s *= grupa.length === 1 ? 1.25 : 0.9; if (c === 'pasjonat' && x.um[x.post] >= Math.max(...x.um)) s *= 1.15;
    for (const y of grupa) if (y !== x) { if (y.cecha === 'mentor') s *= 1.1; if (y.cecha === 'gadula') s *= 0.92; } return s;
  }
  function moc(k, i, cz) { const g = k.g, r = g.r, gr = g.ludzie.filter(x => x.post === i); if (!gr.length) return 0; return suma(gr, x => sila(g, x, gr)) * R2.mnoz[r.st[i].masz - 1] * (r.nadg ? 1.25 : 1) * 120 / (cz || czas(k, i)); }   // sztuk na krok (2 godziny)
  const wartosc = (k, s) => 18 + 0.62 * s.q + 0.42 * s.c;
  function nowaOferta(k, latwa) {
    const g = k.g, r = g.r, s = zlicz(br(k), g.projekt), a = wybierz(k, SIECI.map((x, i) => i).filter(i => !r.kon.some(z => z.siec === i && z.st !== 'koniec'))), trudna = !latwa && szansa(k, 0.4), t = rzut(k, 2, 5), szt = Math.round((55 + 48 * t * (0.75 + los(k) * 0.5) + r.t * 7) / 10) * 10;
    r.kon.push({ siec: a, szt, dane: 0, do: r.t + t, cena: Math.round(wartosc(k, s) * (0.95 + los(k) * 0.3) * (trudna ? 1.22 : 1)), Q: trudna ? s.q + rzut(k, 3, 11) : Math.max(0, s.q - rzut(k, 4, 15)), C: trudna && szansa(k, 0.5) ? s.c + rzut(k, 2, 7) : 0, st: 'oferta', waz: r.t + 1 });
  }
  START[2] = k => {
    const g = k.g, kol = tasuj(k, PRACOWNICY.map((x, i) => i)); g.ludzie = [];
    g.r = { t: 1, max: poz(k, ...R2.tyg), kasa: Math.round(poz(k, ...R2.kasa) * premia(k)), st: [0, 1, 2, 3, 4].map(() => ({ masz: 1, zuz: rzut(k, 8, 30), polka: 12, kol: 0, aw: 0, prz: 0, fr: 0 })), wpust: 100, wToku: 0, nadg: false, gotowe: 0, oddane: 0, kon: [], kand: [], kolejka: kol, braki: 0, film: null, raport: null, cel: null, terminowo: 0, pozno: 0 };
    for (let i = 0; i < 7; i++) g.ludzie.push(nowyCzlowiek(k, kol)); g.ludzie.slice(0, 5).forEach((x, i) => { x.post = i; }); for (let i = 0; i < 2; i++) g.r.kand.push(nowyCzlowiek(k, kol)); nowaOferta(k, true); nowaOferta(k, true); nowaOferta(k);
    const w = wzorzec(k, 2, 2, x => [x.g.r.oddane, x.g.r.kasa]), f = poz(k, ...R2.wzor), p = g.r.kasa; g.r.cel = { szt: Math.max(150, Math.round(suma(w, x => x[0]) / 2 * Math.min(0.97, f + 0.12) / 10) * 10), kasa: Math.round((p + Math.max(800, suma(w, x => x[1]) / 2 - p) * f) / 100) * 100 };
  };
  CELE[2] = k => { const r = k.g.r, C = r.cel; return [{ t: 'Oddane sztuki', jest: r.oddane, cel: C.szt, ok: r.oddane >= C.szt }, { t: 'Kasa', jest: Math.max(0, r.kasa), cel: C.kasa, ok: r.kasa >= C.kasa, tekst: `${liczba(r.kasa)} / ${liczba(C.kasa)} $`, zle: r.kasa < 1000 }, { t: 'Czas', tekst: `tydzień ${Math.min(r.t, r.max)} z ${r.max}`, p: Math.min(1, r.t / r.max), zle: r.t >= r.max, ok: false }]; };
  const r2 = {
    postaw(k, i, post) { const g = k.g, x = g.ludzie[i]; if (!x) return nie('Nie ma takiej osoby.'); if (post >= 0 && post < 5 && x.post !== post && g.ludzie.filter(y => y.post === post).length >= 3) return nie('Przy stanowisku mieszczą się trzy osoby.'); x.post = ogr(post, -1, 5); return tak(); },
    maszyna(k, i) { const r = k.g.r, s = r.st[i], c = R2.masz[s.masz]; if (!c) return nie('Lepszej maszyny nie ma w katalogu.'); if (r.kasa < c) return nie(`Brakuje ${liczba(c - r.kasa)} $.`); r.kasa -= c; s.masz++; s.zuz = 5; return tak(`${br(k).stan[i]}: maszyna poziomu ${s.masz}.`); },
    polka(k, i) { const r = k.g.r; if (i < 1) return nie('Przed pierwszym stanowiskiem półka jest zbędna.'); if (r.kasa < R2.polka) return nie('Brakuje pieniędzy na półkę.'); r.kasa -= R2.polka; r.st[i].polka += 10; return tak('Półka większa o 10 miejsc.'); },
    przeglad(k, i) { const r = k.g.r, s = r.st[i]; if (s.prz) { s.prz = 0; r.kasa += R2.przeglad; return tak('Przegląd odwołany.'); } if (r.kasa < R2.przeglad) return nie('Brakuje pieniędzy na przegląd.'); r.kasa -= R2.przeglad; s.prz = 1; return tak(`${br(k).stan[i]}: przegląd w poniedziałek rano.`); },
    wpust(k, n) { k.g.r.wpust = ogr(Math.round(n / 10) * 10, 0, 600); return tak(); },
    nadgodziny(k) { k.g.r.nadg = !k.g.r.nadg; return tak(); },
    zatrudnij(k, i) { const g = k.g, x = g.r.kand[i]; if (!x) return nie('Kandydat już znalazł pracę.'); if (g.ludzie.length >= 14) return nie('W szatni nie ma więcej szafek.'); if (g.r.kasa < R2.pensja) return nie('Brakuje na pierwszą pensję.'); g.r.kand.splice(i, 1); x.post = -1; g.ludzie.push(x); return tak(`${x.im} ma szafkę i kubek.`); },
    zwolnij(k, i) { const g = k.g, x = g.ludzie[i]; if (!x) return nie('Nie ma takiej osoby.'); if (g.ludzie.length <= 5) return nie('Z mniejszą załogą linia nie ruszy.'); g.ludzie.splice(i, 1); g.ludzie.forEach(y => { y.lo = ogr(y.lo - 4, 0, 100); }); g.slady.zwolnieni = (g.slady.zwolnieni || 0) + 1; return tak(`${x.im} oddaje szafkę. Reszta to widzi.`); },
    przyjmij(k, i) { const g = k.g, r = g.r, z = r.kon[i], s = zlicz(br(k), g.projekt); if (!z || z.st !== 'oferta') return nie('Oferta nieaktualna.'); if (s.q < z.Q || s.c < z.C) return nie('Wyrób nie spełnia wymagań tego odbiorcy.'); if (r.kon.filter(x => x.st === 'wtoku').length >= 3) return nie('Trzy kontrakty naraz to najwięcej.'); z.st = 'wtoku'; return tak(`${SIECI[z.siec].n}: umowa podpisana.`); },
    wyzej(k, i) { const l = k.g.r.kon, w = l.map((x, j) => j).filter(j => l[j].st === 'wtoku'), a = w.indexOf(i); if (a <= 0) return nie('To zamówienie jest już pierwsze.'); const b = w[a - 1]; [l[i], l[b]] = [l[b], l[i]]; return tak(); },
    czesc(k, s, i) { const g = k.g, r = g.r; if (i > 2) return nie('Tej części jeszcze nie ma w katalogu.'); if (g.projekt[s] === i) return tak(); if (r.kasa < R2.czesc) return nie('Brakuje pieniędzy na nowe formy.'); const p = g.projekt.slice(); p[s] = i; const z = zlicz(br(k), p); if (!z.ok) return nie(`${br(k).M}: ${z.m} z ${S.limitMiejsca}.`); const zle = r.kon.find(x => x.st === 'wtoku' && (z.q < x.Q || z.c < x.C)); if (zle) return nie(`${SIECI[zle.siec].n} nie przyjmie takiej wersji.`); r.kasa -= R2.czesc; g.projekt = p; return tak('Projekt zmieniony. Formy dojechały.'); },
    // moc tygodniowa stanowisk i najsłabsze ogniwo
    moce(k) { const l = [0, 1, 2, 3, 4].map(i => Math.round(moc(k, i) * KROKI)); return { l, min: Math.min(...l), gdzie: l.indexOf(Math.min(...l)) }; },
    tydzien(k) {
      const g = k.g, r = g.r, B = br(k), s = zlicz(B, g.projekt), cz = [0, 1, 2, 3, 4].map(i => czas(k, i)), M = [0, 1, 2, 3, 4].map(i => moc(k, i, cz[i])), mech = g.ludzie.filter(x => x.post === 5), mm = suma(mech, x => (x.cecha === 'zlota' ? 1.6 : 1) * formaZm(x.zm));
      let doW = r.wpust, zrob = 0, brak = 0, mat = 0, stop = [0, 0, 0, 0, 0], glod = [0, 0, 0, 0, 0], zator = [0, 0, 0, 0, 0]; const film = [], start = r.kasa, awarie = [];
      const dokl = suma(g.ludzie.filter(x => x.post === 3 || x.post === 4), x => (x.cecha === 'dokladny' ? 3 : 0)), pBrak = Math.max(0.5, s.r - dokl) / 100;
      for (let q = 0; q < KROKI; q++) {
        for (let i = 4; i >= 0; i--) {
          const x = r.st[i]; if (x.prz && q < 5) { stop[i]++; continue; } if (x.prz && q === 5) x.zuz = 5;
          if (x.aw > 0) { x.aw--; stop[i]++; continue; }
          if (M[i] > 0 && los(k) < Math.pow(x.zuz / 100, 2) * 0.13) { x.aw = Math.max(1, Math.round(rzut(k, 2, 5) / (1 + mm * 0.7))); awarie.push(i); stop[i]++; continue; }
          x.fr = Math.min(x.fr + M[i] * (0.8 + los(k) * 0.4), M[i] * 2 + 1); let n = Math.floor(x.fr); const jest = i ? x.kol : Math.min(doW, Math.floor(Math.max(0, r.kasa + R2.kredyt) / Math.max(1, s.k)));
          if (n > jest) { n = jest; glod[i]++; } if (i < 4) { const w = r.st[i + 1].polka - r.st[i + 1].kol; if (n > w) { n = w; zator[i]++; } } n = Math.max(0, n); x.fr = Math.max(0, x.fr - n);
          if (i) x.kol -= n; else { doW -= n; r.kasa -= n * s.k; mat += n * s.k; }
          if (i < 4) r.st[i + 1].kol += n; else for (let j = 0; j < n; j++) if (los(k) < pBrak) brak++; else { zrob++; r.gotowe++; }
        }
        film.push([r.st[1].kol, r.st[2].kol, r.st[3].kol, r.st[4].kol, zrob, r.st.map(x => (x.aw > 0 || (x.prz && q < 5) ? 1 : 0)).join('')]);
      }
      // ludzie i maszyny po tygodniu
      const place = Math.round(g.ludzie.length * R2.pensja * (r.nadg ? 1.4 : 1)); r.kasa -= place;
      for (const x of g.ludzie) {
        if (x.post < 0) { x.zm = Math.max(0, x.zm - 38); x.lo = ogr(x.lo + 1, 0, 100); continue; } let z = 9 + (r.nadg && x.cecha !== 'nocny' ? 10 : 0); if (x.cecha === 'twardy' || x.cecha === 'leniwy') z /= 2; if (x.post < 5 && g.ludzie.some(y => y !== x && y.post === x.post && y.cecha === 'gadula')) z -= 4; x.zm = ogr(x.zm + z, 0, 100); x.lo = ogr(x.lo + (x.zm > 75 ? -5 : x.zm < 55 ? 1 : 0), 0, 100);
        if (x.post < 5) x.um[x.post] = zaokr(Math.min(1.7, x.um[x.post] + (x.cecha === 'uczen' ? 0.07 : 0.035)), 3);
      }
      r.st.forEach((x, i) => { const spr = g.ludzie.some(y => y.post === i && y.cecha === 'sprinter'); x.zuz = ogr(x.zuz + (M[i] > 0 ? 10 + (spr ? 5 : 0) + (r.nadg ? 4 : 0) : 0) - mm * 7, 3, 100); x.prz = 0; });
      // dostawy
      const dost = []; let przych = 0;
      for (const z of r.kon) if (z.st === 'wtoku') { const n = Math.min(z.szt - z.dane, r.gotowe); z.dane += n; r.gotowe -= n; r.oddane += n; const rata = Math.round(n * z.cena * 0.8); r.kasa += rata; przych += rata; if (z.dane >= z.szt) { const sp = Math.max(0, r.t - z.do), kw = sp ? 0 : Math.round(z.szt * z.cena * 0.2); r.kasa += kw; przych += kw; z.st = 'koniec'; z.ok = 1; dost.push({ siec: z.siec, kw, sp }); if (sp) r.pozno++; else { r.terminowo++; zauf(k, 1); } } else if (r.t - z.do >= 3) { const kara = Math.round(z.szt * z.cena * 0.1); r.kasa -= kara; z.st = 'koniec'; z.ok = 0; r.pozno++; zauf(k, -5); dost.push({ siec: z.siec, kw: -kara, zerwana: 1 }); } }
      r.braki += brak; r.film = film; r.raport = { t: r.t, zrob, brak, place, mat, przych, dost, awarie, stop, glod, zator, bilans: r.kasa - start, kol: r.st.map(x => x.kol) };
      if (r.cel && r.oddane >= r.cel.szt && r.kasa >= r.cel.kasa) { g.slady.terminowo = r.terminowo; KG.wygrana(k, KG.medalZaTempo(r.t, r.max + 0.9), `Tydzień ${r.t}. Z taśmy zeszło ${liczba(r.oddane)} sztuk, w kasie jest ${liczba(r.kasa)} $. ${g.ludzie[0].im} mówi, że linia ma teraz własny rytm i że da się do niego nucić.`); return tak(); }
      r.t++; if (r.t > r.max || r.kasa < -4000) { if (r.cel) KG.porazka(k, r.kasa < -4000 ? 'Bank przysłał pana z teczką i drugiego pana, żeby pomógł nieść maszyny.' : `Sezon się skończył. Oddane sztuki: ${liczba(r.oddane)} z ${liczba(r.cel.szt)}, kasa: ${liczba(r.kasa)} z ${liczba(r.cel.kasa)} $.`); else k.wynik = { cisza: 1 }; return tak(); }
      r.kon = r.kon.filter(z => z.st === 'wtoku' || (z.st === 'oferta' && z.waz >= r.t)); while (r.kon.filter(z => z.st === 'oferta').length < 3) nowaOferta(k); if (r.t % 2 === 0) { r.kand.push(nowyCzlowiek(k, r.kolejka)); if (r.kand.length > 3) r.kand.shift(); }
      if (szansa(k, 0.45)) zdarzenie2(k); return tak();
    }
  };
  function zdarzenie2(k) {
    const g = k.g, r = g.r, Z = wybierz(k, swieze(k, ZD2));
    ({ odpoczynek: () => g.ludzie.forEach(x => { x.zm = Math.max(0, x.zm - 10); }), zuzycie: () => { const s = wybierz(k, r.st); s.zuz = Math.min(100, s.zuz + 25); }, rabat: () => { r.kasa += 600; }, mandat: () => { r.kasa -= 500; }, regal: () => { r.st[rzut(k, 1, 4)].polka += 8; }, kandydat: () => { r.kand.push(nowyCzlowiek(k, r.kolejka)); if (r.kand.length > 3) r.kand.shift(); }, mecz: () => g.ludzie.forEach(x => { x.zm = Math.min(100, x.zm + 6); }), smar: () => r.st.forEach(x => { x.zuz = Math.max(3, x.zuz - 10); }) })[Z[3]]();
    list(k, Z[0], Z[1], `${Z[2]} (${Z[4]})`);
  }
  function rozstaw(k) {                                                                     // bot: kto gdzie, żeby najsłabsze stanowisko było jak najmocniejsze
    const g = k.g, L = g.ludzie, cz = [0, 1, 2, 3, 4].map(i => czas(k, i)); const oc = () => { const m = cz.map((c, i) => moc(k, i, c)); return Math.min(...m) * 10 + suma(m) * 0.12; };
    L.forEach(x => { x.post = -1; }); const zm = L.slice().sort((a, b) => b.zm - a.zm), wolne = Math.max(0, L.length - 6); let odp = zm.filter(x => x.zm > 52).slice(0, wolne); const robi = L.filter(x => !odp.includes(x)); if (robi.length > 7) { const m = robi.slice().sort((a, b) => (b.cecha === 'zlota') - (a.cecha === 'zlota') || Math.max(...a.um) - Math.max(...b.um))[0]; m.post = 5; }
    const lin = robi.filter(x => x.post !== 5); lin.forEach((x, i) => { x.post = i % 5; }); let v = oc();
    for (let it = 0; it < 6; it++) { let zmiana = false; for (let a = 0; a < lin.length; a++) { const s0 = lin[a].post; for (let p = 0; p < 5; p++) { if (p === s0 || lin.filter(y => y.post === p).length >= 3) continue; const st = lin[a].post; lin[a].post = p; const w = oc(); if (w > v + 1e-9) { v = w; zmiana = true; } else lin[a].post = st; } for (let b = a + 1; b < lin.length; b++) { const pa = lin[a].post, pb = lin[b].post; if (pa === pb) continue; lin[a].post = pb; lin[b].post = pa; const w = oc(); if (w > v + 1e-9) { v = w; zmiana = true; } else { lin[a].post = pa; lin[b].post = pb; } } } if (!zmiana) break; }
  }
  BOTY[2] = k => {
    const g = k.g, r = g.r;
    while (!k.wynik) {
      const zost = r.max - r.t + 1; if (r.kand.length && g.ludzie.length < 10 && r.kasa > 7000 && zost > 3) { const i = r.kand.map((x, j) => [Math.max(...x.um) - x.zm / 200, j]).sort((a, b) => b[0] - a[0])[0][1]; r2.zatrudnij(k, i); }
      r.nadg = false; rozstaw(k);
      for (let q = 0; q < 2; q++) { const m = r2.moce(k), i = m.gdzie, c = R2.masz[r.st[i].masz]; if (c && zost > 4 && r.kasa > c + 2600 + zlicz(br(k), g.projekt).k * 130) { r2.maszyna(k, i); rozstaw(k); } }
      const m = r2.moce(k); r.st.forEach((x, i) => { while (i && zost > 2 && x.polka < m.min / KROKI * 1.7 && r.kasa > 4500) r2.polka(k, i); }); r.st.forEach((x, i) => { if (x.zuz > 62 && r.kasa > 1200 && zost > 1) r2.przeglad(k, i); });
      const zam = () => suma(r.kon.filter(z => z.st === 'wtoku'), z => z.szt - z.dane) - r.gotowe - suma(r.st, x => x.kol); const of = r.kon.map((z, i) => [z, i]).filter(([z]) => z.st === 'oferta').sort((a, b) => b[0].cena - a[0].cena);
      for (const [z, i] of of) { const pot = m.min * 0.85 * Math.min(z.do - r.t + 1, zost); if (zam() + z.szt <= pot * 1.12 + 25) r2.przyjmij(k, i); } if (!r.kon.some(z => z.st === 'wtoku') && of.length) { const l = of.slice().sort((a, b) => a[0].szt / (a[0].do - r.t + 1) - b[0].szt / (b[0].do - r.t + 1)); for (const [, i] of l) if (r2.przyjmij(k, i).ok) break; }
      const wt = r.kon.filter(z => z.st === 'wtoku'), pil = Math.min(...wt.map(z => z.do), 99) - r.t; if (wt.length && zam() > m.min * (pil + 1) && r.kasa > 5000 && suma(g.ludzie, x => x.zm) / g.ludzie.length < 45) r.nadg = true;
      const wToku = suma(r.st, x => x.kol); const kosz = zlicz(br(k), g.projekt).k, stac = Math.max(20, (r.kasa - g.ludzie.length * R2.pensja * 0.6) / kosz); r2.wpust(k, Math.max(0, Math.min(stac, r2.moce(k).min * 1.05 + 12 - Math.max(0, wToku - 25), (zam() + (zost > 2 ? 80 : 5)) * 1.1))); r2.tydzien(k);
    }
  };

  // ==== RYNEK (rozdziały 3 i 8) ====================================================================================================================
  // M = { gr: [{ i, b, N, P, Q, C, w, med, sz (szacunek), wie, zn (rozpoznawalność 0–1), my, ob: [sprzedaż rywali] }], ob: [{ f, b, n, q, c, cena, zam }], wy: [{ n, b, p, cena, plan, zapas, czeka, ost }], cap: [5 × minuty], roz: [5] }
  // Klient porównuje wyroby z własnymi potrzebami: brak jakości, brak cechy i cena ponad budżet odejmują punkty; punkty zamieniają się w udział w zakupach grupy.
  const R3 = S.r3, PROG = 38, TEMP = 9;
  const brW = (k, w) => BR[w.b ? k.g.druga : k.g.br];
  function punkty(G, q, c, cena) { const dq = G.Q - q, dc = G.C - c, x = cena / G.P - 1; return 50 - G.w[1] * (dq > 0 ? dq * 1.15 : Math.max(-14, dq) * 0.28) - G.w[2] * (dc > 0 ? dc * 1.15 : Math.max(-14, dc) * 0.28) - G.w[0] * (x > 0 ? x * 95 : x * 40); }
  const cel3 = (G, szac) => (szac && !G.wie ? Object.assign({}, G, G.sz) : G);
  function popyt(k, M, szac, wy = M.wy, dod = 0) {                                          // → [wyrób][grupa] liczba chętnych
    const d = wy.map(() => []), z = (k.g.zaufanie - 60) * 0.12 + dod, st = wy.map(w => zlicz(brW(k, w), w.p));
    M.gr.forEach((G0, gi) => {
      const G = cel3(G0, szac); let m = Math.exp(PROG / TEMP); const e = wy.map((w, j) => (w.czeka > 0 || (w.b || 0) !== (G.b || 0) ? 0 : G0.zn * Math.exp((punkty(G, st[j].q, st[j].c, w.cena) + z + (w.p.includes(4) ? 3 : 0)) / TEMP)));
      for (const o of M.ob) if ((o.b || 0) === (G.b || 0)) m += Math.exp(punkty(G, o.q, o.c, o.cena) / TEMP); m += suma(e); e.forEach((x, j) => { d[j][gi] = G.N * (M.sezon || 1) * x / m; });
    });
    return d;
  }
  const praca = (k, M, ile) => { const n = [0, 0, 0, 0, 0]; M.wy.forEach((w, j) => { const t = zlicz(brW(k, w), w.p).t; for (let i = 0; i < 5; i++) n[i] += t[i] * 3 * ile[j]; }); return n; };
  const pierwsi = M => M.gr.filter(G => G.my >= G.N * 0.18 && G.my > Math.max(0, ...G.ob)).length;
  function kroczek(k, M, { mnozK = 1, dod = 0, mocM = 1, kredyt = 0 } = {}) {               // jeden okres: produkcja, sprzedaż, zwroty; oddaje raport
    const g = k.g, r = g.r, st = M.wy.map(w => zlicz(brW(k, w), w.p)), pr = praca(k, M, M.wy.map(w => w.plan)), wsk = Math.min(1, ...pr.map((x, i) => (x > 0 ? M.cap[i] * mocM / x : 1)));
    const mat0 = suma(M.wy, w => w.plan) ? suma(M.wy.map((w, j) => w.plan * wsk * st[j].k * mnozK)) : 0, brakK = mat0 > r.kasa + kredyt ? Math.max(0, r.kasa + kredyt) / mat0 : 1, rap = { wsk, brakK, wy: [], przych: 0, mat: 0, zwroty: 0 };
    M.wy.forEach((w, j) => { const n = Math.floor(w.plan * wsk * brakK); w.zapas += n; rap.mat += n * st[j].k * mnozK; rap.wy.push({ zrob: n, sprz: 0, popyt: 0, gr: [] }); });
    const d = popyt(k, M, false, M.wy, dod).map(l => l.map(x => x * (0.94 + los(k) * 0.12)));
    M.gr.forEach(G => { G.my = 0; G.ob = [0, 0, 0]; });
    d.forEach((l, j) => { const w = M.wy[j], ch = suma(l), f = ch > 0 ? Math.min(1, w.zapas / ch) : 0, R = rap.wy[j]; R.popyt = Math.round(ch); l.forEach((x, gi) => { const n = Math.floor(x * f); R.gr.push(n); R.sprz += n; M.gr[gi].my += n; }); w.zapas -= R.sprz; const zw = R.sprz * w.cena * st[j].r / 100 * 0.6; R.zysk = Math.round(R.sprz * (w.cena - st[j].k * mnozK) - zw); rap.przych += R.sprz * w.cena; rap.zwroty += zw; if (R.sprz) zauf(k, ogr((5.5 - st[j].r) * 0.12, -1.5, 0.7)); w.ost = { sprz: R.sprz, popyt: R.popyt, zysk: R.zysk, zrob: R.zrob }; if (brW(k, w).id === 'zywnosc') w.zapas = Math.floor(w.zapas * 0.85); if (w.czeka > 0) w.czeka--; if (w.nast) { w.p = w.nast.p; w.cena = w.nast.cena; w.nast = null; } });
    M.gr.forEach(G => { let m = Math.exp(PROG / TEMP); const e = M.ob.map(o => ((o.b || 0) === (G.b || 0) ? Math.exp(punkty(G, o.q, o.c, o.cena) / TEMP) : 0)); m += suma(e) + suma(M.wy.map((w, j) => ((w.b || 0) === (G.b || 0) && !(w.czeka > 0) ? G.zn * Math.exp(punkty(G, st[j].q, st[j].c, w.cena) / TEMP) : 0))); e.forEach((x, i) => { G.ob[M.ob[i].f] += Math.round(G.N * (M.sezon || 1) * x / m); }); G.zn = ogr(G.zn + (G.my / G.N) * 0.12 * (1 - G.zn) - 0.012, 0.05, 1); });
    rap.przych = Math.round(rap.przych); rap.mat = Math.round(rap.mat); rap.zwroty = Math.round(rap.zwroty); return rap;
  }
  function ruchRywali(k, M, prog, opoznienie) {                                             // giganci widzą, gdzie nam idzie, i po zapowiedzi podjeżdżają własnym wyrobem
    const wie = [];
    for (const o of M.ob) if (o.zam) { if (--o.zam.za <= 0) { const G = M.gr[o.zam.gr]; o.q = Math.round(o.q + (G.Q - 3 - o.q) * 0.75); o.c = Math.round(o.c + (G.C - 3 - o.c) * 0.75); o.cena = Math.round(G.P * 0.97); wie.push({ f: o.f, gr: o.zam.gr, co: 'jest' }); o.zam = null; } }
    if (M.ob.some(o => o.zam)) return wie; const l = M.gr.map((G, i) => [i, G.my / G.N]).filter(([i, u]) => u > prog && !M.ob.some(o => o.cel === i)).sort((a, b) => b[1] - a[1]);
    if (l.length && szansa(k, 0.55)) { const gi = l[0][0], G = M.gr[gi], kand = M.ob.filter(o => (o.b || 0) === (G.b || 0)); if (!kand.length) return wie; const o = kand.map(x => [x, Math.abs(x.q - G.Q) + Math.abs(x.c - G.C) + (x.cel !== undefined ? 60 : 0)]).sort((a, b) => a[1] - b[1])[0][0], pat = M.wy.some(w => w.p.includes(4)); o.zam = { gr: gi, za: opoznienie + (pat ? 2 : 0) }; o.cel = gi; wie.push({ f: o.f, gr: gi, co: 'zamiar', za: o.zam.za }); }
    return wie;
  }
  function nowyRynek(k, { skala = 1, blad = 15, zn = 0.16, b = 0, ktore = null, sila = 0, nisz = 3 } = {}) {
    const nisze = tasuj(k, [3, 4, 6, 7, 5]).slice(0, nisz), M = { gr: [], ob: [], wy: [], cap: [0, 0, 0, 0, 0], roz: [0, 0, 0, 0, 0], nisze };
    WZORGR.forEach((W, i) => { if (ktore && !ktore.includes(i)) return; const P = Math.round(W.P * (0.92 + los(k) * 0.16)), Q = W.Q + rzut(k, -6, 6), C = W.C + rzut(k, -6, 6); M.gr.push({ i, b, N: Math.round(W.N * skala * (0.85 + los(k) * 0.3)), P, Q, C, w: W.w, med: W.med, sz: { P: Math.round(P * (1 + (los(k) - 0.5) * blad / 45)), Q: ogr(Q + rzut(k, -blad, blad), 5, 95), C: ogr(C + rzut(k, -blad, blad), 5, 95) }, wie: 0, zn, my: 0, ob: [0, 0, 0] }); });
    const zaj = tasuj(k, M.gr.map((G, i) => i).filter(i => !nisze.includes(M.gr[i].i))); if (!zaj.length) zaj.push(0); const ile = Math.min(6, zaj.length + 1);
    for (let i = 0; i < ile; i++) { const G = M.gr[zaj[i % zaj.length]]; M.ob.push({ f: i % 3, b, q: G.Q + rzut(k, -9, 2) + sila, c: G.C + rzut(k, -10, 3) + Math.round(sila / 2), cena: Math.round(G.P * (0.92 + los(k) * 0.14)) }); }
    return M;
  }
  // szukanie projektu i ceny (bot): poprawki po jednej części i po kilka procent ceny, dopóki rośnie przewidywany zysk
  function ulepsz(k, M, j, { dozw = 3, nagroda = 0, jawna = false, mnozK = 1, dod = 0, mocM = 1, starty = [], ileGr = 3 } = {}) {
    const w = M.wy[j], B = brW(k, w), pat = k.g.patenty || {}, ma = (s, i) => dozw >= 0 && (i <= dozw) || (dozw >= 0 && i === 4 && pat[(w.b ? 'b' : '') + s]);
    // to samo co popyt(), tylko z góry policzone wszystko, co się nie zmienia, gdy zmienia się jeden wyrób
    const z0 = (k.g.zaufanie - 60) * 0.12 + dod, L = M.wy.length, ST = M.wy.map(x => zlicz(brW(k, x), x.p)), ceny = M.wy.map(x => x.cena), pkt = (G, st, x, c) => Math.exp((punkty(G, st.q, st.c, c) + z0 + (x.p.includes(4) ? 3 : 0)) / TEMP);
    const gr = M.gr.map(G0 => { const G = cel3(G0, true), moj = (w.b || 0) === (G.b || 0); let m = Math.exp(PROG / TEMP); for (const o of M.ob) if ((o.b || 0) === (G.b || 0)) m += Math.exp(punkty(G, o.q, o.c, o.cena) / TEMP); const e = M.wy.map((x, i) => (i === j || (x.b || 0) !== (G.b || 0) ? 0 : G0.zn * pkt(G, ST[i], x, ceny[i]))); const N = G.N * (M.sezon || 1), fir = [0, 0, 0]; for (const o of M.ob) if ((o.b || 0) === (G.b || 0)) fir[o.f] += Math.exp(punkty(G, o.q, o.c, o.cena) / TEMP); m += suma(e); return { G, G0, moj, e, m, N, prog: Math.max(G.N * 0.2, N * Math.max(...fir) / m * 0.82) }; });
    const s = Array(L).fill(0), pr = [0, 0, 0, 0, 0], myG = Array(gr.length).fill(0);
    const oc = () => {
      const sj = ST[j] = zlicz(B, w.p); if (!sj.ok) return -1e9; s.fill(0); pr.fill(0);
      for (let g = 0; g < gr.length; g++) { const x = gr[g], ej = x.moj ? x.G0.zn * pkt(x.G, sj, w, w.cena) : 0, d = x.N / (x.m + ej); let my = 0; for (let i = 0; i < L; i++) { const y = (i === j ? ej : x.e[i]) * d; s[i] += y; my += y; } myG[g] = my; }
      for (let i = 0; i < L; i++) for (let q = 0; q < 5; q++) pr[q] += ST[i].t[q] * 3 * s[i]; let f = 1; for (let q = 0; q < 5; q++) if (pr[q] > 0) f = Math.min(f, M.cap[q] * mocM / pr[q]);
      let z = 0; for (let i = 0; i < L; i++) z += s[i] * f * ((i === j ? w.cena : ceny[i]) * (1 - ST[i].r * 0.006) - ST[i].k * mnozK); if (nagroda) { const u = gr.map((x, g) => Math.min(1, myG[g] * f / x.prog)).sort((a, b) => b - a).slice(0, ileGr); for (const x of u) z += nagroda * x * x; } return z;
    };
    const war = [{ p: w.p.slice(), cena: w.cena }].concat(starty.map(p => ({ p: p.slice(), cena: Math.round(zlicz(B, p).k * 1.9 + 6) }))); let naj = null;
    for (const s of war) {
      w.p = s.p.slice(); w.cena = s.cena; let v = oc();
      for (let it = 0; it < 7; it++) {
        let z = false; for (let a = 0; a < 5; a++) for (let i = 0; i < 5; i++) { if (i === w.p[a] || !ma(a, i)) continue; const st = w.p[a]; w.p[a] = i; const n = oc(); if (n > v + 0.5) { v = n; z = true; } else w.p[a] = st; }
        for (const m of [0.88, 0.95, 1.05, 1.13]) { const st = w.cena; w.cena = Math.max(5, Math.round(st * m)); if (jawna) w.cena = Math.min(w.cena, Math.floor(zlicz(B, w.p).k * 2.2)); const n = oc(); if (n > v + 0.5) { v = n; z = true; } else w.cena = st; }
        if (!z) break;
      }
      if (!naj || v > naj.v) naj = { v, p: w.p.slice(), cena: w.cena };
    }
    return naj;
  }
  const PROBY = [[1, 1, 1, 1, 1], [3, 3, 3, 3, 3], [2, 1, 2, 1, 2]];

  // ==== 3. KLIENCI =================================================================================================================================
  START[3] = k => {
    const g = k.g, B = br(k), M = nowyRynek(k, { sila: poz(k, -4, 0, 2, 3) }), t = zlicz(B, g.projekt).t; const rozk = t.map(x => 0.75 + 0.25 * (Math.max(2, x) * 5 / Math.max(10, suma(t))));
    M.cap = rozk.map(x => Math.round(R3.moc * x / 100) * 100); if (!zlicz(B, g.projekt).ok) g.projekt = [1, 1, 1, 1, 1];
    M.wy.push({ n: g.model, b: 0, p: g.projekt.slice(), cena: Math.round(zlicz(B, g.projekt).k * 1.6 + 8), plan: 150, zapas: 0, czeka: 0, ost: null });
    g.patenty = {}; g.r = { m: 1, max: R3.mies, kasa: Math.round(poz(k, ...R3.kasa) * premia(k)), M, rek: [0, 0, 0, 0, 0], badacze: 0, badSlot: 0, bad: 0, zyskKw: 0, kw: [], raport: null, cel: null, hist: [] };
    M.gr[rzut(k, 0, 1)].wie = 1; sezon3(k);
    const w = wzorzec(k, 3, 1, x => Math.max(...x.g.r.kw.map(q => q.z))), f = poz(k, ...R3.wzor); g.r.cel = { gr: poz(k, ...R3.grupy), zysk: Math.max(3000, Math.round(w[0] * f / 500) * 500) };
  };
  const sezon3 = k => { const r = k.g.r; r.M.sezon = k.g.br === 'pojazdy' ? (r.m % 12 >= 3 && r.m % 12 <= 8 ? 1.2 : 0.8) : 1; };
  CELE[3] = k => { const r = k.g.r, C = r.cel, n = pierwsi(r.M), zk = Math.round(r.zyskKw); return [{ t: 'Grupy, w których jesteśmy pierwsi', jest: n, cel: C.gr, ok: n >= C.gr }, { t: 'Zysk w tym kwartale', jest: Math.max(0, zk), cel: C.zysk, ok: zk >= C.zysk, tekst: `${liczba(zk)} / ${liczba(C.zysk)} $`, zle: zk < 0 }, { t: 'Raport', tekst: `miesiąc ${Math.min(r.m, r.max)} z ${r.max}`, p: r.m / r.max, zle: r.m > 9, ok: false }]; };
  const nazwaModelu = k => { const g = k.g, l = br(k).modele.filter(n => n !== g.model && !(g.r.M && g.r.M.wy.some(w => w.n === n))); return wybierz(k, l); };
  const r3 = {
    ankieta(k, i) { const r = k.g.r, G = r.M.gr[i]; if (!G || G.wie) return nie('Tę grupę już znamy.'); const c = k.nr === 8 ? 600 : R3.ankieta; if (r.kasa < c) return nie('Brakuje pieniędzy na ankieterów.'); r.kasa -= c; r.inne = (r.inne || 0) + (k.nr === 8 ? c : 0); G.wie = 1; return tak(`${BR[G.b ? k.g.druga : k.g.br].grupy[G.i].n}: budżet ${G.P} $, ${BR[G.b ? k.g.druga : k.g.br].J.toLowerCase()} ${G.Q}, ${BR[G.b ? k.g.druga : k.g.br].C.toLowerCase()} ${G.C}.`); },
    reklama(k, i) { const r = k.g.r; r.rek[i] = r.rek[i] ? 0 : 1; return tak(); },
    badacze(k, n) { k.g.r.badacze = ogr(n, 0, 3); return tak(); }, patent(k, s) { const g = k.g; if (g.patenty[s]) return nie('Ten patent już wisi w ramce.'); g.r.badSlot = s; return tak(); },
    cena(k, j, x) { const w = k.g.r.M.wy[j]; if (!w) return nie('Nie ma takiego wyrobu.'); w.cena = ogr(Math.round(x), 5, 300); return tak(); }, plan(k, j, n) { const w = k.g.r.M.wy[j]; if (!w) return nie('Nie ma takiego wyrobu.'); w.plan = ogr(Math.round(n), 0, 99999); return tak(); },
    koszt(k, j, p) { const w = k.g.r.M.wy[j]; return (w ? 0 : R3.nowy) + (w ? p.filter((x, i) => x !== w.p[i]).length : 5) * R3.czesc; },
    dostepna(k, b, s, i) { return i <= 3 || !!k.g.patenty[(b ? 'b' : '') + s]; },
    wdroz(k, j, p, cena, b = 0) {
      const g = k.g, r = g.r, M = r.M, c = r3.koszt(k, j, p), B = BR[b ? g.druga : g.br], z = zlicz(B, p); if (p.some((i, s) => !r3.dostepna(k, b, s, i))) return nie('Tej części nikt jeszcze nie wynalazł.'); if (!z.ok) return nie(`${B.M}: ${z.m} z ${S.limitMiejsca}. Trzeba coś zmniejszyć.`); if (r.kasa < c) return nie('Brakuje pieniędzy na formy i próby.'); if (j >= M.wy.length && M.wy.length >= 3) return nie('Trzy wyroby to dużo jak na jedną halę.');
      r.kasa -= c; const cz = B.id === 'leki' && c > 0 ? 1 : 0; if (j < M.wy.length) { const w = M.wy[j]; if (c) { if (cz) { w.nast = { p: p.slice(), cena: ogr(Math.round(cena), 5, 300) }; return tak(`${w.n}: nowa wersja czeka na pozwolenie.`); } w.p = p.slice(); } w.cena = ogr(Math.round(cena), 5, 300); if (!j) g.projekt = p.slice(); return tak(c ? `${w.n}: nowa wersja.` : 'Cena zmieniona.'); }
      M.wy.push({ n: nazwaModelu(k), b, p: p.slice(), cena: Math.round(cena), plan: 60, zapas: 0, czeka: cz, ost: null }); return tak(`Nowy wyrób w katalogu: ${M.wy[M.wy.length - 1].n}.`);
    },
    wycofaj(k, j) { const M = k.g.r.M; if (M.wy.length < 2) return nie('Bez wyrobu nie ma firmy.'); const w = M.wy.splice(j, 1)[0]; k.g.r.kasa += Math.round(w.zapas * zlicz(brW(k, w), w.p).k * 0.5); return tak(`${w.n} schodzi z katalogu. Zapas poszedł za pół ceny.`); },
    rozbuduj(k, i) { const r = k.g.r, c = r3.kosztRoz(k, i); if (r.kasa < c) return nie(`Brakuje ${kasa(k, c - r.kasa)}.`); r.kasa -= c; r.M.roz[i]++; r.M.cap[i] = Math.round(r.M.cap[i] * 1.22 / 10) * 10; return tak('Stanowisko większe.'); },
    kosztRoz: (k, i) => Math.round((k.nr === 8 ? S.r8.stan || 1500 : R3.stan) * Math.pow(1.3, k.g.r.M.roz[i]) / 100) * 100,
    prognoza(k, wy) { const M = k.g.r.M, d = popyt(k, M, true, wy || M.wy, k.nr === 8 ? dod8(k) : 0); return { d, s: d.map(l => Math.round(suma(l))) }; },
    obciazenie(k) { const M = k.g.r.M, p = praca(k, M, M.wy.map(w => w.plan)); return p.map((x, i) => x / (M.cap[i] * (k.nr === 8 ? moc8(k) : 1))); },
    miesiac(k) {
      const g = k.g, r = g.r, M = r.M; const rek = suma(r.rek), wyd = rek * R3.reklama + r.badacze * R3.badacz + R3.stale; if (rek && r.kasa < rek * R3.reklama) return nie('Brakuje pieniędzy na reklamę.');
      r.rek.forEach((x, i) => { if (x) M.gr.forEach(G => { G.zn += G.med[i] * 0.075 * (1 - G.zn); }); }); const przed = pierwsi(M), rap = kroczek(k, M); r.kasa = Math.round(r.kasa + rap.przych - rap.mat - rap.zwroty - wyd); rap.wyd = wyd; rap.zysk = rap.przych - rap.mat - rap.zwroty - wyd; rap.m = r.m; r.zyskKw += rap.zysk; r.hist.push(rap.zysk);
      if (r.badacze && !g.patenty[r.badSlot]) { r.bad += r.badacze; if (r.bad >= R3.patent) { r.bad = 0; g.patenty[r.badSlot] = 1; rap.patent = br(k).cz[r.badSlot][4].n; list(k, 'Urząd Patentowy', 'Decyzja', `Przyznajemy patent: „${rap.patent}”. Prosimy nie wieszać decyzji nad umywalką, wilgotnieje.`); const l = [0, 1, 2, 3, 4].filter(s => !g.patenty[s]); if (l.length) r.badSlot = l[0]; } }
      rap.rywale = ruchRywali(k, M, 0.3, poz(k, 3, 2, 2, 1)); for (const x of rap.rywale) { const f = br(k).giganci[x.f], gr = br(k).grupy[M.gr[x.gr].i].n; list(k, f.n, x.co === 'jest' ? 'Premiera' : 'Podsłuchane na targach', x.co === 'jest' ? `Grupa „${gr}” dostaje nowy wyrób giganta, dziwnie podobny do waszego.` : `${f.szef}: „Robimy coś dla grupy ${gr}. Od zawsze ją lubiliśmy”. Premiera za ${x.za} ${odmiana(x.za, 'miesiąc', 'miesiące', 'miesięcy')}.`); }
      if (!rap.rywale.length && szansa(k, 0.5)) list(k, 'Wycinek z prasy', 'O nas albo prawie o nas', wybierz(k, swieze(k, PLOTKI3))); rap.pierwsi = pierwsi(M); rap.przed = przed; r.raport = rap; r.rek = [0, 0, 0, 0, 0];
      if (r.m % 3 === 0) { r.kw.push({ z: Math.round(r.zyskKw), gr: rap.pierwsi }); rap.kw = { nr: r.m / 3, z: Math.round(r.zyskKw), gr: rap.pierwsi }; if (r.cel && r.zyskKw >= r.cel.zysk && rap.pierwsi >= r.cel.gr) { g.slady.kwartal = r.m / 3; KG.wygrana(k, r.m <= 6 ? 3 : r.m === 9 ? 2 : 1, `Raport za ${r.m / 3}. kwartał ma jedną stronę i jest na niej słowo „zysk”: ${liczba(r.zyskKw)} $. Giganci właśnie nauczyli się wymawiać waszą nazwę.`); return tak(); } if (r.m < r.max) r.zyskKw = 0; if (br(k).id === 'elektronika') M.gr.forEach(G => { G.Q += 2; G.sz.Q += 2; }); }
      r.m++; if (r.m > r.max || r.kasa < -5000) { if (r.cel) KG.porazka(k, r.kasa < -5000 ? 'Kasa jest pusta, a drukarka raportów pracuje dalej. Bank wyłączył ją z gniazdka.' : `Cztery raporty i w żadnym nie zgodziło się wszystko naraz. Trzeba było ${r.cel.gr} ${odmiana(r.cel.gr, 'grupy', 'grup', 'grup')} i ${liczba(r.cel.zysk)} $ zysku w jednym kwartale.`); else k.wynik = { cisza: 1 }; return tak(); }
      sezon3(k); return tak();
    }
  };
  function botRynek(k, { nagroda, co, zapas = 1.04 }) {                                     // wspólne decyzje bota: przeprojektowanie, plan, rozbudowa
    const g = k.g, r = g.r, M = r.M; let zm = false;
    for (let j = 0; j < M.wy.length; j++) { const w = M.wy[j], st = { p: w.p.slice(), cena: w.cena }, n = ulepsz(k, M, j, Object.assign({ nagroda, starty: co ? PROBY : [], dozw: co ? 3 : -1 }, r.opcje || {})); const c = r3.koszt(k, j, n.p); w.p = st.p; w.cena = st.cena; const rezerwa = k.nr === 8 ? 0 : 6000; if (c <= Math.max(0, r.kasa - rezerwa) && (co || !c)) { r3.wdroz(k, j, n.p, n.cena, w.b); zm = true; } else r3.cena(k, j, n.cena); }
    return zm;
  }
  function planuj(k, zapas = 1.03) { const M = k.g.r.M, s = r3.prognoza(k).s; M.wy.forEach((w, j) => { r3.plan(k, j, Math.max(0, s[j] * zapas - w.zapas)); }); const o = Math.max(...r3.obciazenie(k)); if (o > 1) M.wy.forEach((w, j) => r3.plan(k, j, w.plan / o)); return o; }
  BOTY[3] = k => {
    const g = k.g, r = g.r, M = r.M;
    while (!k.wynik) {
      const ost = r.m >= 11, nag = r.kasa < 11000 ? 1500 : r.cel && r.kw.length && r.kw[r.kw.length - 1].z > r.cel.zysk ? 9000 : 4200, ileGr = poz(k, ...R3.grupy); r.opcje = { ileGr }; if (!ost) { const l = M.gr.map((G, i) => [i, G]).filter(([, G]) => !G.wie).sort((a, b) => (b[1].sz.P * b[1].N) - (a[1].sz.P * a[1].N)); for (const [i] of l.slice(0, r.m === 1 ? 4 : 2)) if (r.kasa > 9000) r3.ankieta(k, i); }
      if (r.m === 1 || r.m % 3 === 1 || r.raport && r.raport.rywale.some(x => x.co === 'jest')) {
        botRynek(k, { nagroda: nag, co: true });
        if (M.wy.length < 3 && r.m <= 10 && r.kasa > 9500) { const s0 = M.wy.length, prob = M.wy.map(w => w.cena); M.wy.push({ n: '?', b: 0, p: [1, 1, 1, 1, 1], cena: 60, plan: 0, zapas: 0, czeka: 0, ost: null }); const n = ulepsz(k, M, s0, { nagroda: nag, ileGr, starty: PROBY }); const zNim = n.v, p0 = M.wy[0].p.slice(); M.wy.pop(); const bez = ulepsz(k, M, 0, { nagroda: nag, ileGr }).v; M.wy[0].p = p0; if (zNim > bez + 500) r3.wdroz(k, s0, n.p, n.cena); else M.wy.forEach((w, i) => { w.cena = prob[i]; }); }
      } else botRynek(k, { nagroda: nag, co: false });
      r.badacze = !ost && r.kasa > 13000 && r.m < 9 ? 2 : 0; const o = planuj(k); if (o > 1.08 && r.m < 9) { const l = r3.obciazenie(k), i = l.indexOf(Math.max(...l)); if (r.kasa > r3.kosztRoz(k, i) + 9000) { r3.rozbuduj(k, i); planuj(k); } }
      if (r.kasa > 12000 && r.m < 11) { const cele = [0, 1, 2, 3, 4].map(i => [i, suma(M.gr, G => { const d = suma(M.wy, w => { const s = zlicz(br(k), w.p); return Math.max(0, punkty(cel3(G, true), s.q, s.c, w.cena) - 30); }); return G.med[i] * (1 - G.zn) * G.N * Math.min(d, 25); })]).sort((a, b) => b[1] - a[1]); for (const [i] of cele.slice(0, r.kasa > 20000 ? 2 : 1)) r3.reklama(k, i); }
      if (!r3.miesiac(k).ok) { r.rek = [0, 0, 0, 0, 0]; r3.miesiac(k); }
    }
  };

  // ==== 4. REKINY ==================================================================================================================================
  const R4 = S.r4;
  const ZD4 = [['Głos Giełdy', 'Kto kupuje?', 'Ktoś kupuje akcje przez trzech maklerów naraz. Jeden jest głuchy.', 'szum', 'Nastrój wszystkich −4'], ['Radio Osiedle', 'Rozmowa na żywo', 'Pytali o firmę, a rozmowa zeszła na zupę. Słuchacze zadowoleni.', 'plus', 'Nastrój wszystkich +4'], ['Kancelaria rekina', 'Wezwanie', 'Nasz klient żąda listy żarówek. Prosimy o odpowiedź w siedem dni.', 'pozew', 'Kasa −8 tys. $'],
    ['Główna księgowa', 'Dobry tydzień', 'Zapłacili wszyscy, nawet Orkiestra Strażacka.', 'zysk', 'Kasa +12 tys. $'], ['Anonim', 'Uważajcie', 'Rekin jadł wczoraj kolację z jednym z akcjonariuszy. Płacił za obie strony.', 'jeden', 'Nastrój jednej osoby −10'], ['Załoga', 'Transparent', 'Powiesiliśmy na bramie transparent. Literówkę poprawimy jutro.', 'zaloga', 'Nastrój załogi +10'], ['Bank', 'Linia kredytowa', 'Zauważyliśmy, że Państwo mają kłopoty, i gratulujemy przyznania karty.', 'nic', 'Bez skutku']];
  const glosyRekina = r => r.rekin + suma(r.hol.filter(h => h.typ === 'slup' && !h.zam), h => h.szt), wszystkie = r => r.ty + r.rekin + suma(r.hol, h => h.szt), naszych = r => r.ty + suma(r.hol.filter(h => h.typ !== 'slup' && h.nas >= 50), h => h.szt);
  const oferta = r => r.kurs * (1.08 + 0.04 * r.t), prog4 = r => 45 + (oferta(r) / r.kurs - 1) * 62;
  function zamiary(k) { const r = k.g.r, n = poz(k, ...R4.cele); r.zam = r.hol.map((h, i) => [i, h.typ === 'slup' ? -1 : (110 - h.nas) * (0.5 + h.szt / 12) * (0.75 + los(k) * 0.5)]).filter(([i, w]) => w > 0 && r.hol[i].szt > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]); }
  START[4] = k => {
    const g = k.g, l = tasuj(k, AKCJONARIUSZE.map((x, i) => i)).slice(0, 7), zal = Math.round(suma(g.ludzie, x => x.lo) / Math.max(1, g.ludzie.length)); const h = [{ typ: 'wsp', kto: 'j', n: g.J.n, szt: 10, nas: ogr(Math.round(g.wsp.j * 0.7 + 12), 30, 80), chce: 'rozwoj', zna: 1, cytat: 'Nie sprzedaję. Chyba że przestaniemy robić dobre rzeczy.' }, { typ: 'wsp', kto: 'w', n: g.W.n, szt: 9, nas: ogr(Math.round(g.wsp.w * 0.7 + 12), 30, 80), chce: 'dywidenda', zna: 1, cytat: 'Nie sprzedaję. A ile dają?' }, { typ: 'zaloga', n: 'Załoga', szt: 7, nas: ogr(zal, 30, 80), chce: 'etaty', zna: 1, cytat: 'Akcje trzymamy w szafce z kubkami.' }];
    const cz = [11, 10, 9, 8, 7, 6, 5]; let i = 0; for (const id of l) { const A = AKCJONARIUSZE[id]; h.push({ typ: 'inw', id, n: A.n, szt: cz[i++] - (i > 5 ? 1 : 0), nas: rzut(k, 34, 56) + poz(k, ...R4.nas), chce: A.chce, zna: 0, cytat: A.cytat }); }
    g.r = { t: 1, max: R4.tyg, kasa: Math.round(poz(k, ...R4.kasa) * premia(k)), kurs: 10, ty: 16, rekin: 4, budzet: poz(k, ...R4.budzet), ruchy: R4.ruchy, hol: h, zam: [], sledz: 0, gazeta: 0, pigulka: 0, rycerz: null, kredyt: 0, dywid: 0, slupT: rzut(k, 2, 4), raport: null, zd: null }; const r = g.r; r.ty += 100 - wszystkie(r);
    r.rycerze = [{ typ: 'siec', ...wybierz(k, SIECI), kwota: 88, zada: 'umowa na wyłączność: tańsze dostawy' }, { typ: 'gigant', f: rzut(k, 0, 2), kwota: 118, zada: 'krzesło w radzie i wgląd w plany' }]; const G = br(k).giganci[r.rycerze[1].f]; Object.assign(r.rycerze[1], { n: G.n, im: G.szef, pl: G.pl }); zamiary(k);
  };
  CELE[4] = k => { const r = k.g.r, w = wszystkie(r), my = naszych(r) / w * 100, re = glosyRekina(r) / w * 100; return [{ t: 'Głosy za nami na walnym', jest: my, cel: 50, ok: my > 50, tekst: `${liczba(my, 1)}%, trzeba ponad 50%`, p: Math.min(1, my / 50) }, { t: `Akcje w ręku rekina`, jest: re, cel: 50, ok: false, tekst: `${liczba(re, 1)}% z 50%`, zle: re >= 35, p: Math.min(1, re / 50) }, { t: 'Walne zgromadzenie', tekst: r.t >= r.max ? 'po tym tygodniu' : `za ${r.max - r.t + 1} ${odmiana(r.max - r.t + 1, 'tydzień', 'tygodnie', 'tygodni')}`, p: r.t / r.max, ok: false }]; };
  const ruch4 = (k, f) => { const r = k.g.r; if (r.ruchy < 1) return nie('Ten tydzień jest już zajęty.'); const w = f(r); if (w.ok) r.ruchy--; return w; };
  const cenaOd = (r, h) => zaokr(r.kurs * (h.nas < 50 ? 1.12 : 1.02 + (h.nas - 50) / 160), 1), skutekRozmowy = (h, a) => { const n = (h.arg || {})[a] || 0, z = Math.pow(0.6, n); return Math.round((a === h.chce ? 15 : CHCE[h.chce].przeciw === a && a !== h.chce ? -8 : 1) * (a === h.chce || n === 0 ? z : 0.5)); };
  const r4 = {
    rozmowa(k, i, a) { return ruch4(k, r => { const h = r.hol[i]; if (!h || h.typ === 'slup' || !CHCE[a]) return nie('Nie ma z kim rozmawiać.'); const s = skutekRozmowy(h, a); h.nas = ogr(h.nas + s, 0, 100); (h.arg = h.arg || {})[a] = (h.arg[a] || 0) + 1; h.zna = 1; if (h.kto) nastroj(k, h.kto, Math.round(s / 3)); return tak(`${h.n}: nastrój ${KG.znak(s)}.`, { s }); }); },
    obietnica(k, i) {
      return ruch4(k, r => {
        const g = k.g, h = r.hol[i]; if (!h || h.typ === 'slup') return nie('Nie ma komu obiecywać.'); if (!h.zna) return nie('Najpierw trzeba wiedzieć, na czym tej stronie zależy.'); if (h.obiec) return nie('Ta obietnica już padła.'); const spor = r.hol.filter(x => x !== h && x.obiec && CHCE[h.chce].przeciw === x.chce); h.obiec = 1; h.nas = ogr(h.nas + 22, 0, 100); g.obietnice.push({ kto: h.n, co: h.chce, st: null });
        spor.forEach(x => { x.nas = ogr(x.nas - 24, 0, 100); h.nas = ogr(h.nas - 14, 0, 100); }); return tak(spor.length ? `${h.n} i ${spor[0].n} porównali obietnice. Nie pasują do siebie.` : `${h.n}: ${CHCE[h.chce].obiet}. Padło słowo.`, { spor: spor.length });
      });
    },
    cenaOd: (k, i) => cenaOd(k.g.r, k.g.r.hol[i]), skutek: (k, i, a) => skutekRozmowy(k.g.r.hol[i], a),
    skup(k, i, n) { return ruch4(k, r => { const h = r.hol[i]; if (!h || h.typ === 'slup' && !h.jawny) return nie('Ta strona nie rozmawia o sprzedaży.'); if (h.typ === 'slup') return nie('Słup nie sprzedaje nam.'); const max = h.nas >= 80 ? 0 : Math.ceil(h.szt / 2); if (!max) return nie('Zbyt zadowoleni, żeby sprzedać.'); n = ogr(Math.round(n), 1, max); const c = zaokr(n * cenaOd(r, h), 1); if (r.kasa < c) return nie(`Brakuje ${liczba(c - r.kasa, 1)} tys. $.`); r.kasa = zaokr(r.kasa - c, 1); h.szt -= n; r.ty += n; r.kurs = zaokr(r.kurs * (1 + n * 0.006), 2); return tak(`${n} ${odmiana(n, 'akcja', 'akcje', 'akcji')} za ${liczba(c, 1)} tys. $.`); }); },
    gazeta(k) { return ruch4(k, r => { if (r.gazeta > 0) return nie(`Gazety mają was dość jeszcze przez ${r.gazeta} tyg.`); r.gazeta = 3; r.hol.forEach(h => { if (h.typ !== 'slup') h.nas = ogr(h.nas + 4, 0, 100); }); return tak('Wywiad na drugiej stronie. Nastrój wszystkich +4.'); }); },
    dywidenda(k) { return ruch4(k, r => { const c = 24; if (r.dywid) return nie('Dywidenda w tym roku już była.'); if (r.kasa < c) return nie('Brakuje pieniędzy na dywidendę.'); r.kasa -= c; r.dywid = 1; r.hol.forEach(h => { if (h.typ !== 'slup') h.nas = ogr(h.nas + (h.chce === 'dywidenda' ? 20 : h.chce === 'rozwoj' ? -6 : 6), 0, 100); }); return tak('Przelewy wyszły. Nagle wszyscy pamiętają o imieninach.'); }); },
    pigulka(k) { return ruch4(k, r => { if (r.pigulka) return nie('Pigułka działa tylko raz.'); r.pigulka = 1; k.g.slady.pigulka = 1; r.hol.forEach(h => { if (h.typ !== 'slup') { h.szt += Math.round(h.szt * 0.25); h.nas = ogr(h.nas - (h.chce === 'spokoj' ? 12 : 5), 0, 100); } }); r.ty += Math.round(r.ty * 0.25); r.kurs = zaokr(r.kurs * 0.86, 2); return tak('Wszyscy poza rekinem dostali co czwartą akcję gratis. Rekin dostał pismo.'); }); },
    rycerz(k, j) { return ruch4(k, r => { const R = r.rycerze[j]; if (!R || r.rycerz !== null) return nie('Biały rycerz przyjeżdża raz.'); r.rycerz = j; k.g.slady.rycerz = { typ: R.typ, n: R.n, im: R.im, f: R.f }; r.kasa += R.kwota; r.hol.push({ typ: 'rycerz', n: R.n, szt: 8, nas: 66, chce: 'stolek', zna: 1, cytat: `Pomagamy z serca. W zamian: ${R.zada}.` }); r.hol.forEach(h => { if (h.typ === 'wsp') h.nas = ogr(h.nas - (R.typ === 'gigant' ? 12 : 4), 0, 100); }); if (R.typ === 'gigant') { nastroj(k, 'j', -8); nastroj(k, 'w', -4); } return tak(`${R.n}: 8 nowych akcji i ${R.kwota} tys. $ w kasie.`); }); },
    sledztwo(k) { return ruch4(k, r => { if (r.sledz >= 3) return nie('O rekinie wiadomo już wszystko, łącznie z rozmiarem buta.'); r.sledz++; const s = r.hol.find(h => h.typ === 'slup'); if (r.sledz === 1) { if (s) { s.jawny = 1; s.zam = 1; return tak(`${s.n} to słup rekina. Sąd zamroził ${s.szt} ${odmiana(s.szt, 'akcję', 'akcje', 'akcji')}.`); } r.czujni = 1; return tak('Rejestr przejrzany. Następny słup rekina zostanie wykryty od razu.'); } if (r.sledz === 2) { r.budzet = Math.round(r.budzet * 0.55); return tak('Jeden z banków rekina dowiedział się o drugim. Budżet rekina spada o 45%.'); } r.ciecie = 1; return tak('Bank główny skręca kurek: co tydzień rekin dostaje o jedną trzecią mniej.'); }); },
    kredyt(k) { const r = k.g.r; if (r.kredyt) return nie('Bank daje jeden taki kredyt.'); r.kredyt = 1; r.kasa += 55; r.hol.forEach(h => { if (h.chce === 'spokoj') h.nas = ogr(h.nas - 14, 0, 100); }); return tak('55 tys. $ dziś, 5 tys. $ co tydzień do końca.'); },
    tydzien(k) {
      const g = k.g, r = g.r, rap = { t: r.t, kup: [], of: zaokr(oferta(r), 1), prog: Math.round(prog4(r)) }; r.budzet += poz(k, ...R4.budzet) * (r.ciecie ? 0.67 : 1) * (1 + r.t * 0.03);
      for (const i of r.zam) { const h = r.hol[i]; if (!h) continue; h.nas = Math.max(0, h.nas - poz(k, ...R4.presja)); const p = prog4(r), o = oferta(r), n = h.nas < p ? Math.min(h.szt, Math.max(1, Math.ceil(h.szt * (p - h.nas) / 38)), Math.floor(r.budzet / o)) : 0; if (n > 0) { h.szt -= n; r.rekin += n; r.budzet -= n * o; r.kurs = zaokr(r.kurs * (1 + n * 0.004), 2); if (h.typ === 'wsp') g.slady['sprzedal' + h.kto] = (g.slady['sprzedal' + h.kto] || 0) + n; } rap.kup.push({ i, n, nazwa: h.n }); }
      if (r.t === r.slupT) { const l = r.hol.map((h, i) => [h, i]).filter(([h]) => h.typ === 'inw' && h.szt > 2).sort((a, b) => a[0].nas - b[0].nas); if (l.length) { const h = l[0][0], n = Math.min(5, h.szt); h.szt -= n; r.hol.push({ typ: 'slup', n: wybierz(k, ['Fundacja Muszla', 'Klub Miłośników Pereł', 'Spółka Cicha Rafa', 'Towarzystwo Bryza']), szt: n, nas: 50, chce: 'spokoj', zna: 0, cytat: 'Kupiliśmy z sympatii do branży. Której? Tej.', jawny: r.czujni ? 1 : 0, zam: r.czujni ? 1 : 0 }); rap.nowy = 1; list(k, 'Rejestr akcji', 'Nowy właściciel', `${n} ${odmiana(n, 'akcja zmieniła', 'akcje zmieniły', 'akcji zmieniło')} właściciela: ${r.hol[r.hol.length - 1].n}. Adres: skrytka pocztowa.`); } }
      if (szansa(k, 0.55)) { const Z = wybierz(k, swieze(k, ZD4)); ({ szum: () => r.hol.forEach(h => { if (h.typ !== 'slup') h.nas = ogr(h.nas - 4, 0, 100); }), plus: () => r.hol.forEach(h => { if (h.typ !== 'slup') h.nas = ogr(h.nas + 4, 0, 100); }), pozew: () => { r.kasa -= 8; }, zysk: () => { r.kasa += 12; }, jeden: () => { const h = wybierz(k, r.hol.filter(x => x.typ === 'inw')); if (h) { h.nas = ogr(h.nas - 10, 0, 100); rap.kolacja = h.n; } }, zaloga: () => { const h = r.hol.find(x => x.typ === 'zaloga'); if (h) h.nas = ogr(h.nas + 10, 0, 100); }, nic: () => {} })[Z[3]](); list(k, Z[0], Z[1], `${Z[2]} (${rap.kolacja ? `${rap.kolacja}: nastrój −10` : Z[4]})`); }
      const dryf = poz(k, ...R4.dryf); r.hol.forEach(h => { if (h.typ !== 'slup' && h.nas > 35) h.nas -= dryf; h.nas = Math.round(h.nas); }); r.kasa = zaokr(r.kasa + R4.zysk - (r.kredyt ? 5 : 0), 1); if (r.gazeta > 0) r.gazeta--; r.hol = r.hol.filter(h => h.szt > 0); r.raport = rap; r.t++; r.ruchy = R4.ruchy;
      const w = wszystkie(r), re = glosyRekina(r) / w, my = naszych(r) / w;
      if (re >= 0.5) { KG.porazka(k, `${g.rekin.n} ma ${liczba(re * 100, 1)}% akcji. W poniedziałek w gabinecie stoi już jego fotel, a twój kubek jest w kartonie.`); return tak(); }
      if (r.t > r.max) { if (my > 0.5) { g.slady.walne = Math.round(my * 100); g.akcjonariusze = r.hol.filter(h => h.typ === 'inw').sort((a, b) => b.szt - a.szt).map(h => ({ n: h.n, id: h.id, szt: h.szt, chce: h.chce, nas: h.nas })); KG.wygrana(k, my > 0.68 ? 3 : my > 0.58 ? 2 : 1, `Walne zgromadzenie: ${liczba(my * 100, 1)}% głosów za obecnym zarządem. ${g.rekin.n} wychodzi przed deserem i zostawia wizytówkę. Na odwrocie: „Do zobaczenia”.`); } else KG.porazka(k, `Walne zgromadzenie: za obecnym zarządem ${liczba(my * 100, 1)}% głosów. Zabrakło ludzi, którzy lubili firmę, tylko nikt ich o to nie zapytał.`); return tak(); }
      zamiary(k); return tak();
    }
  };
  BOTY[4] = k => {
    const r = k.g.r;
    while (!k.wynik) {
      let str = 0; const w0 = wszystkie(r); if (r.t === 1) r4.sledztwo(k); const slup = r.hol.find(h => h.typ === 'slup' && !h.zam); if (slup && r.sledz === 0) r4.sledztwo(k); if (!r.pigulka && glosyRekina(r) / w0 > 0.24) r4.pigulka(k); if (r.t >= 3 && r.sledz === 1 && r.ruchy > 2) r4.sledztwo(k);
      while (r.ruchy > 0 && str++ < 12) {
        const p = prog4(r) + 2, war = r.hol.map((h, i) => { if (h.typ === 'slup') return null; const zagr = r.zam.includes(i), granica = r.t >= r.max - 1 ? 53 : 50 + r.t * 0.5, brak = Math.max(zagr ? p - h.nas : 0, granica + 6 - h.nas); return { h, i, zagr, brak, w: brak > 0 ? h.szt * (zagr ? 2 : 1) * Math.min(brak, 24) : 0 }; }).filter(x => x && x.w > 0).sort((a, b) => b.w - a.w); if (!war.length) { if (!r4.gazeta(k).ok && !r4.sledztwo(k).ok) break; continue; }
        const x = war[0], konf = r.hol.some(q => q !== x.h && q.obiec && CHCE[x.h.chce].przeciw === q.chce);
        if (x.brak > 14 && x.h.zna && !x.h.obiec && !konf) r4.obietnica(k, x.i); else if (skutekRozmowy(x.h, x.h.chce) >= 7) r4.rozmowa(k, x.i, x.h.chce); else if (r4.gazeta(k).ok) continue; else if (!r.dywid && r.kasa > 60 && r4.dywidenda(k).ok) continue; else { const n = Math.min(Math.ceil(x.h.szt / 2), Math.floor(r.kasa / cenaOd(r, x.h))); if (n < 1 || !r4.skup(k, x.i, n).ok) { if (!r4.rozmowa(k, x.i, x.h.chce).ok) break; } }
      }
      r4.tydzien(k);
    }
  };

  // ==== 5. WADA ====================================================================================================================================
  const R5 = S.r5, ZMIANY = ['ranna', 'popołudniowa', 'nocna'], SUROWCE = { elektronika: ['Lut', ['srebrny', 'żółty', 'bez nazwy']], zywnosc: ['Sól', ['drobna', 'gruba', 'morska']], leki: ['Skrobia', ['z ryżu', 'z kukurydzy', 'z niczego']], pojazdy: ['Smar', ['biały', 'czarny', 'zielony']] };
  const OBJAWY = { elektronika: ['gra wyłącznie jedną nutę', 'grzeje się jak żelazko', 'mówi „dobranoc” o ósmej rano'], zywnosc: ['zupa syczy przy otwieraniu', 'wieczko odskakuje z hukiem', 'w środku jest za dużo ciszy'], leki: ['pastylki kruszą się na proch', 'kuracja pachnie farbą', 'kaszel mija, ale przychodzi czkawka'], pojazdy: ['składa się podczas jazdy', 'hamuje, kiedy chce', 'kierownica zostaje w ręku'] };
  const CO5 = ['d', 'z', 'm', 's'];
  const nazwa5 = (r, a, v) => (a === 'd' ? r.dost[v] : a === 'z' ? `zmiana ${ZMIANY[v]}` : a === 'm' ? `maszyna ${'ABC'[v]}` : `${r.sur[0].toLowerCase()} ${r.sur[1][v]}`);
  const HIP = (() => { const l = []; for (const a of CO5) for (let v = 0; v < 3; v++) l.push([[a, v]]); for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) for (let v = 0; v < 3; v++) for (let w = 0; w < 3; w++) l.push([[CO5[i], v], [CO5[j], w]]); return l; })(), pasuje = (h, x) => h.every(([a, v]) => x[a] === v);
  const kosztWyc = x => zaokr(x.szt * 0.03, 1), groznych = r => r.skrz.filter(x => x.wad && !x.wyc).length, bity = [1, 2], objete = r => r.skrz.map((x, i) => i).filter(i => !r.skrz[i].wyc && r.prz.some((h, w) => r.znane[w] && pasuje(h, r.skrz[i])));
  // Dwie niezależne wady, każda z własnym objawem i własną przyczyną. skrz[i].wad: 0, 1, 2 albo 3 (suma bitów), zgl: [zgłoszenia pierwszego objawu, drugiego], bad: wynik dla każdego objawu (0 nie badano, 1 zdrowa, 2 wadliwa), lab: 1 albo 2 = dziś bada się ten objaw
  START[5] = k => {
    const g = k.g; let sk, prz, dobra = false; const pary = [szansa(k, poz(k, 0, 0.25, 0.5, 0.7)) ? 2 : 1, poz(k, 0, 1, 1, 1) ? 2 : 1];
    for (let pr = 0; pr < 400 && !dobra; pr++) {
      sk = []; for (let i = 0; i < R5.skrzyn; i++) sk.push({ nr: 101 + i * 3, d: rzut(k, 0, 2), z: rzut(k, 0, 2), m: rzut(k, 0, 2), s: rzut(k, 0, 2), szt: rzut(k, 8, 20) * 10, gl: wybierz(k, [0.5, 0.8, 1, 1, 1.4, 2]), wad: 0, zgl: [0, 0], bad: [0, 0], lab: 0, wyc: 0 });
      prz = pary.map(n => wybierz(k, HIP.filter(h => h.length === n))); sk.forEach(x => { x.wad = suma(prz, (h => (pasuje(h, x) ? bity[prz.indexOf(h)] : 0))); });
      dobra = prz[0] !== prz[1] && prz.every(h => { const kod = sk.map(x => (pasuje(h, x) ? 1 : 0)).join(''), n = sk.filter(x => pasuje(h, x)).length; return n >= 3 && n <= 11 && !HIP.some(q => q !== h && sk.map(x => (pasuje(q, x) ? 1 : 0)).join('') === kod); }) && sk.filter(x => x.wad).length <= 14;
    }
    const kosz = suma(sk.filter(x => x.wad), kosztWyc); if (!g.ludzie.length) g.ludzie.push(nowyCzlowiek(k, [3]));
    const sw = tasuj(k, g.ludzie.map((x, i) => i)).slice(0, 6).map((i, j) => ({ im: g.ludzie[i].im, pl: g.ludzie[i].pl, lo: Math.round(g.ludzie[i].lo), i, a: CO5[(j + (j > 3 ? 1 : 0)) % 4], w: j % 2, pyt: 0, odp: null }));
    g.r = { t: 1, max: poz(k, ...R5.dni), kasa: Math.round((kosz * poz(k, ...R5.zapas) + 26) * premia(k)), ruchy: poz(k, ...R5.ruchy), skrz: sk, prz, dost: tasuj(k, DOSTAWCY).slice(0, 3), sur: SUROWCE[g.br], objaw: tasuj(k, OBJAWY[g.br]).slice(0, 2), swiad: sw, ufn: Math.round(58 + (g.zaufanie - 60) * 0.25), osw: null, zmianaOsw: 0, znane: [0, 0], dec: null, pudla: 0, poz: 0, raport: null, wyciek: 0, ileWad: 0 };
    g.r.start = g.r.kasa; g.r.ileWad = groznych(g.r); g.r.cel = { ufn: Math.min(g.r.ufn - 8, poz(k, ...R5.ufn)) }; zgloszenia(k, 2);
  };
  function zgloszenia(k, mn) { const r = k.g.r, sz = r.osw === 'szczerze' ? 1.6 : r.osw === 'zaprzecz' ? 0.6 : 1; for (const x of r.skrz) if (!x.wyc) for (const w of [0, 1]) { const l = (x.wad & bity[w] ? 0.95 : 0.38) * x.gl * sz * mn / 3; for (let j = 0; j < 3; j++) if (los(k) < l) x.zgl[w]++; } }
  const obie = r => r.znane[0] && r.znane[1];
  CELE[5] = k => { const r = k.g.r, wyc = r.skrz.filter(x => x.wyc).length, n = suma(r.znane); return [{ t: 'Znalezione przyczyny wad', jest: n, cel: 2, ok: n === 2 }, { t: 'Wadliwe partie na rynku', tekst: obie(r) ? `zostało ${groznych(r)}` : `? (wycofane: ${wyc})`, p: obie(r) ? 1 - groznych(r) / r.ileWad : wyc / (r.ileWad * 2), ok: !!obie(r) && !groznych(r) }, { t: 'Zaufanie klientów', jest: r.ufn, cel: r.cel.ufn, ok: r.ufn >= r.cel.ufn, tekst: `${liczba(r.ufn)} (najmniej ${r.cel.ufn})`, zle: r.ufn < r.cel.ufn + 6, p: r.ufn / 100 }, { t: 'Rozprawa w urzędzie', tekst: r.t >= r.max ? 'jutro' : `za ${r.max - r.t + 1} ${odmiana(r.max - r.t + 1, 'dzień', 'dni', 'dni')}`, p: r.t / r.max, ok: false, zle: r.max - r.t < 2 }]; };
  function koniec5(k) {
    const g = k.g, r = g.r; if (k.wynik) return true; if (r.ufn < r.cel.ufn) { KG.porazka(k, `Zaufanie spadło do ${liczba(r.ufn)}. Sklepy odsyłają także te sztuki, które działają, a nawet jedną cudzą lampę.`); return true; }
    if (obie(r) && !groznych(r) && r.dec) { g.zaufanie = ogr(Math.round(r.ufn + 10), 5, 95); Object.assign(g.slady, { wada: r.osw || 'badamy', wadaDec: r.dec, wadaDni: r.t }); const zap = r.ufn - r.cel.ufn; KG.wygrana(k, zap >= 9 && !r.pudla ? 3 : zap >= 5 ? 2 : 1, `Dzień ${r.t}. Winne były: ${r.prz.map(h => h.map(([a, v]) => nazwa5(r, a, v)).join(' i ')).join(' oraz ')}. Ostatnia wadliwa skrzynia wróciła na rampę. Zaufanie klientów: ${liczba(r.ufn)} na sto, urzędowi wystarczało ${r.cel.ufn}.`); return true; } return false;
  }
  const r5 = {
    oswiadczenie(k, co) { const r = k.g.r; if (!['szczerze', 'badamy', 'zaprzecz'].includes(co)) return nie('Nie ma takiego oświadczenia.'); if (r.osw === co) return nie('To już poszło do prasy.'); if (r.osw && r.zmianaOsw) return nie('Trzeciej wersji nikt nie wydrukuje.'); if (r.osw) { r.zmianaOsw = 1; r.ufn -= r.osw === 'zaprzecz' ? 8 : 4; } r.osw = co; r.ufn += co === 'szczerze' ? -4 : co === 'zaprzecz' ? 3 : 0; r.ufn = ogr(r.ufn, 0, 100); koniec5(k); return tak('Oświadczenie poszło do prasy.'); },
    badaj(k, i, w) { const r = k.g.r, x = r.skrz[i]; if (!x || (!x.lab && x.bad[w])) return nie('Pod tym kątem ta skrzynia była już badana.'); if (x.lab) { x.lab = 0; r.ruchy++; return tak(`Partia ${x.nr} wraca na półkę.`); } if (r.ruchy < 1) return nie('Dziś nikt nie ma już wolnych rąk.'); r.ruchy--; x.lab = w + 1; return tak(`Partia ${x.nr} jedzie do laboratorium. Wynik jutro rano.`); },
    pytaj(k, j) {
      const r = k.g.r, s = r.swiad[j]; if (!s || s.pyt) return nie('Ta osoba powiedziała już wszystko.'); if (r.ruchy < 1) return nie('Na rozmowy jest za późno. Jutro.'); r.ruchy--; s.pyt = 1; const war = r.prz[s.w].find(([a]) => a === s.a), nazwy = { d: 'dostawców', z: 'godzinę produkcji', m: 'maszyny', s: r.sur[0].toLowerCase() };
      if (s.lo < 45) { s.odp = { t: 'Nie wiem. Nie pamiętam. Pracuję od wczoraj.', co: 'nic' }; return tak(s.odp.t); }
      if (s.lo >= 62 && !war) s.odp = { t: `W tej sprawie proszę nie winić: ${nazwy[s.a]}. ${s.pl === 'k' ? 'Sprawdziłam' : 'Sprawdziłem'} po godzinach.`, co: 'cecha', a: s.a, w: s.w }; else { const v = wybierz(k, [0, 1, 2].filter(q => !war || war[1] !== q)), n = nazwa5(r, s.a, v); s.odp = { t: `${n[0].toUpperCase()}${n.slice(1)}? Tam wszystko było w porządku, ręczę kubkiem.`, co: 'wart', a: s.a, v, w: s.w }; } return tak(s.odp.t);
    },
    wycofaj(k, l) { const r = k.g.r, w = l.filter(i => r.skrz[i] && !r.skrz[i].wyc), c = zaokr(suma(w, i => kosztWyc(r.skrz[i])), 1); if (!w.length) return nie('Te partie już wróciły.'); if (r.kasa < c) return nie(`Brakuje ${liczba(c - r.kasa, 1)} tys. $.`); r.kasa = zaokr(r.kasa - c, 1); w.forEach(i => { r.skrz[i].wyc = 1; }); koniec5(k); return tak(`Wycofane partie: ${w.length}, koszt ${liczba(c, 1)} tys. $.`); }, kosztWyc, objete: k => objete(k.g.r),
    pozyczka(k) { const r = k.g.r; if (r.poz) return nie('Bank pożycza na takie rzeczy raz.'); r.poz = 1; r.kasa += 25; r.ufn = ogr(r.ufn - 4, 0, 100); koniec5(k); return tak('25 tys. $. Gazety już wiedzą, na co.'); },
    nazwij(k, w, h) { const r = k.g.r; if (r.znane[w]) return nie('Ta przyczyna jest już znana.'); if (!h.length || h.length > 2) return nie('Przyczyna to jedna cecha partii albo dwie naraz.'); if (h.length === 2 && h[0][0] === h[1][0]) return nie('Dwie cechy muszą być z różnych rubryk.'); const n = x => x.map(([a, v]) => a + v).sort().join(); if (n(h) === n(r.prz[w])) { r.znane[w] = 1; koniec5(k); return tak('Zgadza się. W laboratorium ktoś klaszcze i zaraz przestaje.', { traf: 1 }); } r.pudla++; r.ufn = ogr(r.ufn - 8, 0, 100); (r.zle = r.zle || []).push([w, n(h)]); koniec5(k); return tak('Pudło. Zmieniono nie to, co trzeba, a wada wróciła. Zaufanie −8.', { traf: 0 }); },
    decyzje(k) { const r = k.g.r, lud = r.prz.some(h => h.some(([a]) => a === 'z' || a === 'm')); return lud ? [{ id: 'szkolenie', n: 'Szkolenie i nowa instrukcja', op: 'Kasa −6 tys. $, załoga to doceni', kasa: -6 }, { id: 'zwolnienie', n: 'Zwolnić brygadzistę', op: 'Zaufanie +2, załoga zapamięta', kasa: 0 }, { id: 'podpis', n: 'Podpisać się pod błędem osobiście', op: 'Zaufanie +4, kasa −9 tys. $', kasa: -9 }] : [{ id: 'zmiana', n: 'Zmienić dostawcę', op: 'Kasa −5 tys. $', kasa: -5 }, { id: 'pozew', n: 'Pozwać dostawcę', op: 'Kasa +10 tys. $, zaufanie −3', kasa: 10 }, { id: 'pomoc', n: 'Pomóc dostawcy to naprawić', op: 'Zaufanie +4, kasa −9 tys. $', kasa: -9 }]; },
    decyzja(k, id) {
      const g = k.g, r = g.r, D = r5.decyzje(k).find(x => x.id === id); if (!obie(r)) return nie('Najpierw trzeba znać obie przyczyny.'); if (r.dec || !D) return nie('Ta decyzja już zapadła.'); if (r.kasa + D.kasa < 0) return nie('Brakuje pieniędzy.'); r.kasa += D.kasa; r.dec = id;
      if (id === 'szkolenie') g.ludzie.forEach(x => { x.lo = ogr(x.lo + 8, 0, 100); }); if (id === 'zwolnienie') { r.ufn += 2; g.slady.koziol = r.swiad[0].im; g.slady.koziolPl = r.swiad[0].pl; g.ludzie.forEach(x => { x.lo = ogr(x.lo - 12, 0, 100); }); } if (id === 'podpis' || id === 'pomoc') r.ufn += 4; if (id === 'pozew') r.ufn -= 3; r.ufn = ogr(r.ufn, 0, 100); if (['zmiana', 'pozew', 'pomoc'].includes(id)) g.slady.dostawca = r.dost[(r.prz.flat().find(([a]) => a === 'd') || [0, 0])[1]]; koniec5(k); return tak(D.n + '.');
    },
    dzien(k) {
      const r = k.g.r, cz = groznych(r) / r.ileWad, m = r.osw === 'szczerze' ? 0.55 : r.osw === 'zaprzecz' ? 0.7 : 1, rap = { t: r.t, wyp: 0, wyciek: 0, przed: r.ufn, lab: [] }; r.ufn -= R5.strata * cz * m * KG.sila(k); if (los(k) < 0.3 * cz) { rap.wyp = 1; r.ufn -= r.osw === 'szczerze' ? 2 : 4; }
      if (r.osw === 'zaprzecz' && !r.wyciek && los(k) < 0.2 + r.skrz.filter(x => x.bad.includes(2)).length * 0.05) { r.wyciek = rap.wyciek = 1; r.ufn -= 14; list(k, 'Kurier Poranny', 'Mamy wasz wewnętrzny dokument', 'Strona druga, akapit trzeci: „nie mówić klientom”. Prosimy o komentarz do siedemnastej.'); }
      r.kasa = zaokr(Math.max(0, r.kasa - (obie(r) ? 1 : 2)), 1); r.ufn = zaokr(ogr(r.ufn, 0, 100), 1); if (rap.wyp) list(k, 'Infolinia', 'Pilne', `Klient zgłasza: „${wybierz(k, r.objaw)}”. Klientowi nic nie jest. Klient jest prawnikiem.`); else if (!rap.wyciek && szansa(k, 0.6)) list(k, 'Przegląd prasy', `Dzień ${r.t}`, wybierz(k, swieze(k, PRASA5)));
      r.skrz.forEach((x, i) => { if (x.lab) { const w = x.lab - 1; x.lab = 0; x.bad[w] = x.wad & bity[w] ? 2 : 1; rap.lab.push([i, w]); } }); r.t++; r.ruchy = poz(k, ...R5.ruchy); const st = r.skrz.map(x => suma(x.zgl)); zgloszenia(k, 1); rap.nowe = r.skrz.map((x, i) => suma(x.zgl) - st[i]); r.raport = rap; if (koniec5(k)) return tak(); if (r.t > r.max) KG.porazka(k, obie(r) ? 'Rozprawa. Przyczyny były znane, tylko sprawa nie została zamknięta na czas.' : 'Rozprawa. Na pytanie „co się zepsuło?” zapadła cisza, a potem ktoś włączył wasz wyrób.'); return tak();
    }
  };
  function hipotezy(r, w) {                                                                  // bot: które przyczyny zgadzają się z badaniami i rozmowami, i jak bardzo pasują do zgłoszeń
    const mn = 2 + (r.t - 1) * (r.osw === 'szczerze' ? 1.6 : 1), l1 = 1.05 * mn, l0 = 0.42 * mn, zle = (r.zle || []).filter(x => x[0] === w).map(x => x[1]);
    const l = HIP.filter(h => !zle.includes(h.map(([a, v]) => a + v).sort().join()) && !r.swiad.some(s => s.odp && s.odp.w === w && (s.odp.co === 'cecha' ? h.some(([a]) => a === s.odp.a) : h.some(([a, v]) => a === s.odp.a && v === s.odp.v))) && r.skrz.every(x => !x.bad[w] || (x.bad[w] === 2) === pasuje(h, x))).map(h => { let o = h.length === 1 ? 0.6 : 0, n = 0; for (const x of r.skrz) if (pasuje(h, x)) { n++; o += x.zgl[w] * Math.log(l1) - l1; } else o += x.zgl[w] * Math.log(l0) - l0; return { h, o, n }; }).filter(x => x.n >= 3);
    const m = Math.max(...l.map(x => x.o)); let s = 0; l.forEach(x => { x.p = Math.exp((x.o - m) * 0.3); s += x.p; }); l.forEach(x => { x.p /= s; }); return l.sort((a, b) => b.p - a.p);
  }
  BOTY[5] = k => {
    const r = k.g.r; r5.oswiadczenie(k, 'szczerze');
    while (!k.wynik) {
      const H = [0, 1].map(w => (r.znane[w] ? null : hipotezy(r, w)));
      for (const w of [0, 1]) if (H[w] && H[w].length && !k.wynik && (H[w][0].p > 0.85 || (r.t >= r.max - 1 && H[w][0].p > 0.35))) { const x = r5.nazwij(k, w, H[w][0].h); if (x.traf) H[w] = null; }
      if (k.wynik) break; const ob = objete(r); if (ob.length) { const c = suma(ob, i => kosztWyc(r.skrz[i])); if (r.kasa < c && !r.poz) r5.pozyczka(k); if (k.wynik) break; if (!r5.wycofaj(k, ob).ok) for (const i of ob) r5.wycofaj(k, [i]); } if (k.wynik) break; const zn = r.skrz.map((x, i) => i).filter(i => r.skrz[i].bad.includes(2) && !r.skrz[i].wyc); for (const i of zn) r5.wycofaj(k, [i]);
      if (obie(r) && !r.dec) for (const id of ['podpis', 'pomoc', 'szkolenie', 'zmiana', 'zwolnienie', 'pozew']) if (r5.decyzje(k).some(x => x.id === id) && r5.decyzja(k, id).ok) break; if (k.wynik) break;
      const ent = (l, w) => { if (!H[w]) return 0; const m = {}; H[w].forEach(q => { const s = l.map(x => (pasuje(q.h, x) ? 1 : 0)).join(''); m[s] = (m[s] || 0) + q.p; }); return -suma(Object.values(m), p => (p > 0 ? p * Math.log2(p) : 0)); };
      while (r.ruchy > 0 && !obie(r)) { const sw = r.swiad.findIndex(s => !s.pyt && s.lo >= 60 && H[s.w]); if (sw >= 0 && r.t <= 3 && r.ruchy > 1) { r5.pytaj(k, sw); continue; } let naj = -1, wn = 0.02, nw = 0; for (const w of [0, 1]) { if (!H[w]) continue; const l = r.skrz.filter(x => x.lab === w + 1), e0 = ent(l, w); r.skrz.forEach((x, i) => { if (x.bad[w] || x.lab) return; const v = ent(l.concat(x), w) - e0; if (v > wn) { wn = v; naj = i; nw = w; } }); } if (naj < 0) break; r5.badaj(k, naj, nw); }
      r5.dzien(k);
    }
  };

  // ==== 6. DRUGA NOGA ==============================================================================================================================
  // plan[linia][tydzień]: −1 postój, 0–2 wyrób, 3 przegląd. Wyrób 0 to dotychczasowa branża, 1 i 2 nowa.
  const R6 = S.r6;
  START[6] = k => { const g = k.g; g.r = { faza: 'wybor', t: 1, max: R6.tyg, kasa: Math.round(R6.kasa * premia(k)), propoz: tasuj(k, IDB.filter(x => x !== g.br)).map(b => ({ b, tempo: rzut(k, 40, 58), cena: rzut(k, 100, 135) / 100, kto: wybierz(k, SIECI).n, zal: rzut(k, 2, 6) * 5 })), cel: null, raport: null }; g.r.cel = { kasa: 0, nac: poz(k, ...R6.naczas), wst: 1 }; };
  function sezon6(k, b) {                                                                   // losuje linie, zamówienia i cele po wyborze branży
    const g = k.g, r = g.r, O = r.propoz.find(x => x.b === b); g.druga = b; r.faza = 'plan'; r.kasa += O.zal; const A = br(k), D = BR[b], s = zlicz(A, g.projekt);
    r.wyr = [{ n: g.model, b: 0, cena: zaokr(1.02 + s.q * 0.002, 2), koszt: 0.42 }, { n: D.modele[rzut(k, 0, 3)], b: 1, cena: O.cena, koszt: zaokr(O.cena * 0.43, 2) }, { n: D.modele[rzut(k, 4, 7)], b: 1, cena: zaokr(O.cena * 1.42, 2), koszt: zaokr(O.cena * 0.6, 2) }]; const sp = tasuj(k, [0, 1, 2]);
    r.linie = [0, 1, 2].map(i => ({ stan: rzut(k, 78, 100), ost: i ? -1 : 0, tempo: [0, 1, 2].map(p => Math.round((p === 2 ? 0.8 : 1) * (p ? O.tempo : 50) * (sp[i] === p ? 1.3 : 1) * (0.9 + los(k) * 0.2))) })); r.plan = [0, 1, 2].map(() => Array(R6.tyg + 1).fill(-1)); r.wsp = [0, 0, 0, 0, 0]; r.zap = [30, 0, 0]; r.zam = []; r.terminowe = 0; r.minione = 0; r.dziennik = [];
    for (let i = 0; i < 5; i++) noweZam(k, 2 + i * 2 + rzut(k, 0, 1), i % 3, 'umowa'); noweZam(k); noweZam(k); r.cel = null; const w = wzorzec(k, 6, 1, x => [x.g.r.kasa]), f = poz(k, ...R6.wzor); r.cel = { kasa: Math.round(r.kasa + Math.max(30, w[0][0] - r.kasa) * f), nac: poz(k, ...R6.naczas) };
  }
  function noweZam(k, t, pr, st = 'oferta') { const r = k.g.r, term = t || Math.min(r.max, r.t + rzut(k, 2, 5)), p = pr === undefined ? rzut(k, 0, 2) : pr; if (term > r.max || (!t && r.t >= r.max - 1)) return; const sez = [k.g.br, k.g.druga][p ? 1 : 0] === 'pojazdy' && term >= 4 && term <= 9 ? 1.2 : 1; r.zam.push({ id: (r.nrZam = (r.nrZam || 0) + 1), pr: p, szt: rzut(k, 5, 13) * 10, t: term, mn: zaokr((0.94 + los(k) * 0.32) * sez, 2), kto: rzut(k, 0, SIECI.length - 1), st, waz: r.t }); }
  const zmianaDni = (k, r, a, b) => (a === b || a < 0 || b < 0 || b === 3 ? 0 : Math.max(0.3, 2.3 - 0.4 * suma(r.wsp) + ([k.g.br, k.g.druga].includes('leki') && a !== b ? 0.4 : 0) - ((a > 0) === (b > 0) ? 0.8 : 0))), psuje = (k, p) => (p ? k.g.druga : k.g.br) === 'zywnosc', cenaP = (k, r, p, t) => r.wyr[p].cena * (1 - 0.025 * suma(r.wsp)) * ((p ? k.g.druga : k.g.br) === 'elektronika' ? 1 - 0.012 * t : 1), kosztP = (r, p) => r.wyr[p].koszt * (1 - 0.03 * suma(r.wsp)), pAwarii = s => Math.max(0, (80 - s) / 100) * 0.55;
  // jeden tydzień kalendarza; losowo = prawdziwy przebieg, bez tego przewidywanie
  function krok6(k, r, S6, t, losowo) {
    const prod = [0, 0, 0], inf = [];
    r.linie.forEach((l, i) => { const x = S6.lin[i], p = r.plan[i][t]; if (p < 0) { x.stan = Math.min(100, x.stan + 4); inf.push({ p, n: 0 }); return; } if (p === 3) { x.stan = 100; inf.push({ p, n: 0 }); return; } const zd = zmianaDni(k, r, x.ost, p), pa = pAwarii(x.stan), aw = losowo ? (los(k) < pa ? 1 : 0) : pa, n = Math.floor(l.tempo[p] * Math.max(0, 5 - zd - aw * 2.6) / 5); prod[p] += n; S6.kasa -= n * kosztP(r, p); x.stan = Math.max(10, x.stan - 8 - (losowo && aw ? 6 : 0)); x.ost = p; inf.push({ p, n, zd, aw }); });
    for (let p = 0; p < 3; p++) S6.zap[p] += prod[p]; const dost = [];
    for (const z of r.zam) if (z.t === t && (z.st === 'umowa' || z.st === 'tak')) { const n = Math.min(z.szt, S6.zap[z.pr]), c = cenaP(k, r, z.pr, t) * z.mn; S6.zap[z.pr] -= n; S6.kasa += n * c - (z.szt - n) * c * 0.35; if (n >= z.szt) S6.ter++; S6.min++; dost.push({ id: z.id, n, szt: z.szt, kw: n * c - (z.szt - n) * c * 0.35 }); }
    for (let p = 0; p < 3; p++) if (psuje(k, p)) S6.zap[p] = Math.floor(S6.zap[p] * 0.87); let nad = suma(S6.zap) - R6.mag, sprz = 0; for (const p of [0, 1, 2].sort((a, b) => S6.zap[b] - S6.zap[a])) if (nad > 0) { const n = Math.min(nad, S6.zap[p]); S6.zap[p] -= n; nad -= n; sprz += n; S6.kasa += n * cenaP(k, r, p, t) * 0.4; } S6.kasa -= suma(S6.zap) * 0.02 + 2.5; return { inf, dost, sprz };
  }
  const stan6 = r => ({ kasa: r.kasa, zap: r.zap.slice(), lin: r.linie.map(l => ({ stan: l.stan, ost: l.ost })), ter: r.terminowe, min: r.minione });
  function przewidz(k, r = k.g.r) { const s = stan6(r), tyg = {}; for (let t = r.t; t <= r.max; t++) { const w = krok6(k, r, s, t, false); tyg[t] = { zap: s.zap.slice(), kasa: s.kasa, dost: w.dost, inf: w.inf, sprz: w.sprz }; } s.kasa += suma([0, 1, 2], p => s.zap[p] * cenaP(k, r, p, r.max) * 0.4); return { s, tyg }; }
  CELE[6] = k => { const r = k.g.r, C = r.cel; if (r.faza === 'wybor') return [{ t: 'Wybór drugiej branży', tekst: 'trzy propozycje', p: 0, ok: false }, { t: 'Potem: dwanaście tygodni w kalendarzu', tekst: 'trzy linie', p: 0, ok: false }]; const u = r.minione ? r.terminowe / r.minione : 1; return [{ t: 'Kasa na koniec sezonu', jest: Math.max(0, r.kasa), cel: C.kasa, ok: r.kasa >= C.kasa, tekst: `${liczba(r.kasa)} / ${liczba(C.kasa)} tys. $`, zle: r.kasa < 5 }, { t: 'Zamówienia oddane w całości i na czas', tekst: r.minione ? `${r.terminowe} z ${r.minione} (trzeba ${Math.round(C.nac * 100)}%)` : `jeszcze żadne, trzeba ${Math.round(C.nac * 100)}%`, p: r.minione ? u : 0, ok: r.minione > 0 && u >= C.nac, zle: u < C.nac }, { t: 'Sezon', tekst: `tydzień ${Math.min(r.t, r.max)} z ${r.max}`, p: r.t / r.max, ok: false }]; };
  const r6 = {
    branza(k, b) { const r = k.g.r; if (r.faza !== 'wybor' || !r.propoz.some(x => x.b === b)) return nie('Branża jest już wybrana.'); sezon6(k, b); return tak(`Druga noga: ${BR[b].n.toLowerCase()}.`); },
    ustaw(k, l, t, p) { const r = k.g.r; if (r.faza !== 'plan' || t < r.t || t > r.max || !r.plan[l]) return nie('Ten tydzień już minął.'); r.plan[l][t] = ogr(p, -1, 3); return tak(); },
    wspolna(k, s) { const r = k.g.r; if (r.faza !== 'plan' || r.wsp[s]) return nie('Ta część jest już wspólna.'); if (r.kasa < 5) return nie('Brakuje pieniędzy na wspólną część.'); r.kasa -= 5; r.wsp[s] = 1; return tak('Jedna część, dwa wyroby. Magazynier uronił łzę.'); },
    zamowienie(k, id, biore) { const z = k.g.r.zam.find(x => x.id === id); if (!z || z.st !== 'oferta') return nie('Ta oferta przepadła.'); z.st = biore ? 'tak' : 'nie'; return tak(biore ? `${SIECI[z.kto].n}: przyjęte.` : 'Odmowa wysłana.'); },
    przewidz: k => przewidz(k), zmianaDni: (k, a, b) => zmianaDni(k, k.g.r, a, b), pAwarii, cenaP: (k, p, t) => cenaP(k, k.g.r, p, t),
    tydzien(k) {
      const g = k.g, r = g.r; if (r.faza !== 'plan') return nie('Najpierw trzeba wybrać branżę.'); const s = stan6(r), przed = r.kasa, w = krok6(k, r, s, r.t, true); r.kasa = zaokr(s.kasa, 1); r.zap = s.zap; r.linie.forEach((l, i) => { l.stan = s.lin[i].stan; l.ost = s.lin[i].ost; }); const nowT = s.ter - r.terminowe; r.terminowe = s.ter; r.minione = s.min;
      w.dost.forEach(d => { const z = r.zam.find(x => x.id === d.id); z.st = d.n >= d.szt ? 'oddane' : 'niepelne'; z.dano = d.n; zauf(k, d.n >= d.szt ? 0.6 : -2); }); r.raport = { t: r.t, bilans: zaokr(r.kasa - przed, 1), inf: w.inf, dost: w.dost, sprz: w.sprz, ter: nowT }; r.zam.forEach(z => { if (z.st === 'oferta' && z.waz < r.t) z.st = 'nie'; });
      r.t++; if (r.t > r.max) { if (!r.cel) { r.kasa += suma([0, 1, 2], p => r.zap[p] * cenaP(k, r, p, r.max) * 0.4); k.wynik = { cisza: 1 }; return tak(); } const wyp = suma([0, 1, 2], p => r.zap[p] * cenaP(k, r, p, r.max) * 0.4); r.kasa = zaokr(r.kasa + wyp, 1); const u = r.minione ? r.terminowe / r.minione : 1; if (r.kasa >= r.cel.kasa && u >= r.cel.nac) { g.slady.druga = r.wyr[1].n; const nad = r.kasa / r.cel.kasa; KG.wygrana(k, nad >= 1.22 ? 3 : nad >= 1.09 ? 2 : 1, `Sezon zamknięty: ${liczba(r.kasa)} tys. $ w kasie, na czas ${r.terminowe} z ${r.minione} zamówień. ${BR[g.druga].n} i ${br(k).n.toLowerCase()} jedzą obiad przy jednym stole.`); } else KG.porazka(k, r.kasa < r.cel.kasa ? `W kasie jest ${liczba(r.kasa)} tys. $, a miało być ${liczba(r.cel.kasa)}. Druga noga na razie kuleje.` : `Pieniądze się zgadzają, ale na czas poszło tylko ${r.terminowe} z ${r.minione} zamówień. Hurtownicy mają pamięć i telefon.`); return tak(); }
      for (let i = rzut(k, 1, 2); i > 0; i--) noweZam(k); if (szansa(k, 0.25)) { const l = wybierz(k, r.linie); l.stan = Math.max(10, l.stan - 12); list(k, 'Hala', 'Linia chrząka', `Linia ${r.linie.indexOf(l) + 1} wydaje dźwięk, którego nie ma w instrukcji. (Stan linii −12)`); } return tak();
    }
  };
  function planuj6(k, prob = 3) {
    const r = k.g.r, oc = () => { const s = przewidz(k).s; return s.kasa + s.ter * 6 - (s.min - s.ter) * 6; }; let v = oc();
    for (let it = 0; it < prob; it++) { let z = false; for (let l = 0; l < 3; l++) for (let t = r.t; t <= r.max; t++) for (const dl of [1, 2, 3]) for (let p = -1; p < 4; p++) { if (p === 3 && dl > 1 || t + dl - 1 > r.max) continue; const st = r.plan[l].slice(t, t + dl); if (st.every(x => x === p)) continue; for (let q = 0; q < dl; q++) r.plan[l][t + q] = p; const n = oc(); if (n > v + 0.05) { v = n; z = true; } else for (let q = 0; q < dl; q++) r.plan[l][t + q] = st[q]; } if (!z) break; } return v;
  }
  BOTY[6] = k => {
    const r = k.g.r; if (r.faza === 'wybor') r6.branza(k, r.propoz.slice().sort((a, b) => b.tempo * b.cena - a.tempo * a.cena)[0].b);
    while (!k.wynik) {
      let v = planuj6(k); if (r.t === 1) for (const s of [0, 1, 2]) { const st = [r.kasa, r.wsp.slice(), kop(r.plan)]; r6.wspolna(k, s); const n = planuj6(k, 2); if (n > v + 2) v = n; else { [r.kasa, r.wsp, r.plan] = st; break; } }
      for (const z of r.zam.filter(x => x.st === 'oferta')) { const st = kop(r.plan); z.st = 'tak'; const n = planuj6(k, 2), ter = przewidz(k).tyg[z.t].dost.find(d => d.id === z.id); if (n > v + 2 && ter && ter.n >= z.szt) v = n; else { z.st = 'nie'; r.plan = st; } } r6.tydzien(k);
    }
  };

  // ==== 7. PRZEJĘCIE ===============================================================================================================================
  // Wieża: dziewięć pięter z wyceną w dokumentach (dek) i prawdziwą (praw). Piętro, które kłamie, zawyża obie swoje liczby; każdą wielkość zna trzech świadków.
  const R7 = S.r7, WARUNKI = { etaty: { n: 'Gwarancja etatów na 5 lat', ile: 0.05, op: 'Oferta liczy się o 5% wyżej, zysk z przejęcia −9 mln $', koszt: 9 }, nazwa: { n: 'Nazwa zostaje na dachu', ile: 0.03, op: 'Oferta liczy się o 3% wyżej, zysk −4 mln $', koszt: 4 }, krzeslo: { n: 'Krzesło w radzie dla szefa', ile: 0.04, op: 'Oferta liczy się o 4% wyżej, a szef zasiądzie w radzie', koszt: 0 } };
  function nowaWieza(k, f) {
    const G = br(k).giganci[f], kl = tasuj(k, PIETRA.map((x, i) => i)), nTr = rzut(k, 1, 4), nPe = rzut(k, 0, 2), w = { f, n: G.n, szef: G.szef, pl: G.pl, pietra: [], dane: [], syn: rzut(k, 14, 46), koniec: null, zawyz: 1 + rzut(k, 14, 34) / 100 };
    PIETRA.forEach((P, i) => { const dek = rzut(k, 18, 62), stan = kl.indexOf(i) < nTr ? 'trup' : kl.indexOf(i) < nTr + nPe ? 'perla' : 'ok'; w.pietra.push({ dek, stan, praw: Math.round(stan === 'trup' ? dek * (los(k) * 0.55 - 0.45) : stan === 'perla' ? dek * 1.55 : dek * (0.95 + los(k) * 0.1)), dok: 0, aud: 0, los: null }); });
    WIELKOSCI.forEach(([, sw, [a, b]]) => { const x = a + los(k) * (b - a); w.dane.push(sw.map(([id]) => { const p = w.pietra[PIETRA.findIndex(q => q.id === id)]; return Math.round(x * (p.stan === 'trup' ? w.zawyz + los(k) * 0.05 : 0.985 + los(k) * 0.03)); })); });
    const praw = suma(w.pietra, p => p.praw), dek = suma(w.pietra, p => p.dek), baza = 0.58 * praw + 0.36 * dek; w.lim = [Math.round(baza * (0.8 + los(k) * 0.2)), Math.round(baza * (0.72 + los(k) * 0.2))]; w.start = Math.round(dek * 0.42); return w;
  }
  const zyskW = w => suma(w.pietra, p => (p.stan === 'trup' ? Math.max(p.praw, p.dek * 0.12) : p.praw)) + w.syn - Math.max(w.start, ...w.lim) * 1.03;
  START[7] = k => {
    const g = k.g; let w; for (let i = 0; i < 90; i++) { w = tasuj(k, [0, 1, 2]).map(f => nowaWieza(k, f)); const z = Math.max(...w.map(zyskW)); if (z >= 45 && z < 130 && w.filter(x => zyskW(x) < z * 0.45).length === 2) break; } const naj = Math.max(...w.map(zyskW));
    g.r = { d: 1, max: R7.terminy[2], kasa: Math.round(430 * premia(k)), wieze: w.map((x, i) => Object.assign(x, { termin: R7.terminy[i] })), zesp: tasuj(k, REWIDENCI.map((x, i) => i)).slice(0, R7.ludzie).map(i => ({ i, zaj: null })), aukcja: null, kupiona: null, cena: 0, warunki: [], raport: null, cel: { zysk: Math.max(12, Math.round(naj * poz(k, ...R7.wzor))) } };
  };
  const zysk7 = r => { if (r.kupiona === null) return 0; const w = r.wieze[r.kupiona]; return Math.round(suma(w.pietra, p => (p.los === 'sprzedaj' ? Math.round(p.dek * 0.12) : p.praw - (p.los === 'przyznaj' ? Math.round(p.dek * 0.15) : 0))) + w.syn - r.cena - suma(r.warunki, x => WARUNKI[x].koszt)); };
  CELE[7] = k => { const r = k.g.r, w = r.kupiona === null ? null : r.wieze[r.kupiona], nast = r.wieze.find(x => !x.koniec); return [{ t: 'Kup jednego giganta', tekst: w ? w.n : 'jeszcze nie', p: w ? 1 : 0, ok: !!w }, { t: 'Zysk z przejęcia (prawdziwa wartość − cena)', tekst: w ? `${liczba(zysk7(r))} / ${r.cel.zysk} mln $` : `co najmniej ${r.cel.zysk} mln $`, p: w ? ogr(zysk7(r) / r.cel.zysk, 0, 1) : 0, ok: !!w && zysk7(r) >= r.cel.zysk }, { t: 'Najbliższa licytacja', tekst: !nast || w ? 'żadna' : nast.termin <= r.d ? `dziś: ${nast.n}` : `za ${nast.termin - r.d} ${odmiana(nast.termin - r.d, 'dzień', 'dni', 'dni')}: ${nast.n}`, p: r.d / r.max, ok: false, zle: !w && nast && nast === r.wieze[2] }]; };
  const czasPracy = (k, z, p, co) => (co === 'dok' ? 1 : REWIDENCI[z.i].sp === PIETRA[p].sp ? 1 : 2);
  const minMoja = (r, a) => Math.ceil(a.cena * (a.lider === 'start' ? 1 : 1.02)), ocenaOferty = (r, c) => c * (1 + suma(r.warunki, x => WARUNKI[x].ile));
  const mina = (a, i) => { const m = (a.lim[i] - a.cena) / a.cena; return !a.graja[i] ? 'zwija papiery' : m > 0.24 ? 'sączy wodę i patrzy w okno' : m > 0.1 ? 'poprawia krawat' : 'liczy coś na serwetce'; };
  function odpowiedz(k) {                                                                   // rywale przebijają po kolei, dopóki stać ich na więcej
    const r = k.g.r, a = r.aukcja, l = []; for (const i of [0, 1]) if (a.graja[i] && a.lider !== i) { const c = Math.ceil(Math.max(a.lider === 'my' ? ocenaOferty(r, a.cena) : a.cena, a.cena) * (1.02 + los(k) * 0.02)); if (c <= a.lim[i]) { a.cena = c; a.lider = i; l.push(`${a.kto[i]}: ${c} mln`); } else { a.graja[i] = 0; l.push(`${a.kto[i]} składa tabliczkę`); } }
    a.runda++; a.dz = l.concat(a.dz).slice(0, 12); if (a.lider === 'my') wygranaLic(k); return l;
  }
  function wygranaLic(k) { const g = k.g, r = g.r, a = r.aukcja, w = r.wieze[a.w]; r.kupiona = a.w; r.cena = a.cena; r.kasa -= a.cena; w.koniec = 'my'; r.aukcja = null; w.pietra.forEach(p => { p.aud = 1; p.dok = 1; }); r.faza = 'porzadki'; if (r.warunki.includes('krzeslo')) g.slady.szefWRadzie = w.szef; g.slady.gigant = { n: w.n, szef: w.szef, pl: w.pl, f: w.f }; koniec7(k); }
  function koniec7(k) {
    const g = k.g, r = g.r, w = r.wieze[r.kupiona]; if (w.pietra.some(p => p.stan === 'trup' && !p.los)) return; const z = zysk7(r); g.slady.zakopane = w.pietra.map((p, i) => (p.los === 'zakop' ? PIETRA[i].id : null)).filter(Boolean); g.slady.etaty = r.warunki.includes('etaty') ? 1 : 0; g.slady.nazwa = r.warunki.includes('nazwa') ? 1 : 0;
    if (z >= r.cel.zysk) KG.wygrana(k, z >= r.cel.zysk * 1.8 ? 3 : z >= r.cel.zysk * 1.35 ? 2 : 1, `Kupione: ${w.n}. Cena ${r.cena} mln $, prawdziwa wartość o ${z} mln wyższa. ${w.szef} oddaje klucze, kartę do windy i kubek „Szef roku”.`); else KG.porazka(k, `Kupione: ${w.n}, tylko że za drogo. Przejęcie dało ${z} mln $ zysku, a miało dać ${r.cel.zysk}. Na dziewiątym piętrze ktoś gasi światło i chowa segregator.`);
  }
  const r7 = {
    czasPracy: (k, j, p, co) => czasPracy(k, k.g.r.zesp[j], p, co),
    wyslij(k, j, w, p, co) { const r = k.g.r, z = r.zesp[j], W = r.wieze[w], P = W && W.pietra[p]; if (!z || !P || r.kupiona !== null) return nie('Nie ma tam kogo wysłać.'); if (z.zaj) return nie('Ta osoba jest już na piętrze.'); if (W.koniec) return nie('Ten wieżowiec ma już właściciela.'); if (co === 'dok' ? P.dok : P.aud) return nie('To już wiadomo.'); if (r.zesp.some(x => x.zaj && x.zaj.w === w && x.zaj.p === p && x.zaj.co === co)) return nie('Ktoś już to robi.'); z.zaj = { w, p, co, zost: czasPracy(k, z, p, co) }; return tak(); },
    odwolaj(k, j) { const z = k.g.r.zesp[j]; if (!z || !z.zaj) return nie('Ta osoba czeka na windę.'); z.zaj = null; return tak(); },
    dzien(k) {
      const r = k.g.r; if (r.kupiona !== null) return nie('Zostały tylko porządki.'); if (r.aukcja) return nie('Trwa licytacja.'); const dz = r.wieze.findIndex(w => !w.koniec && w.termin <= r.d); if (dz >= 0) { otworz(k, dz); return tak('', { aukcja: 1 }); }
      const rap = { d: r.d, l: [] }; for (const z of r.zesp) if (z.zaj && --z.zaj.zost <= 0) { const P = r.wieze[z.zaj.w].pietra[z.zaj.p]; P.dok = 1; if (z.zaj.co === 'aud') P.aud = 1; rap.l.push({ i: z.i, ...z.zaj }); z.zaj = null; } r.d++; r.raport = rap; return tak('', { rap });
    },
    podbij(k, proc) { const r = k.g.r, a = r.aukcja; if (!a) return nie('Nikt teraz nie licytuje.'); const c = Math.max(minMoja(r, a), Math.ceil(a.cena * (1 + proc / 100))); if (c > r.kasa) return nie(`Bank potwierdza tylko ${r.kasa} mln $.`); const skok = c / a.cena; a.cena = c; a.lider = 'my'; if (skok >= 1.075) for (const i of [0, 1]) if (a.graja[i] && (a.lim[i] - c) / c < 0.07 && los(k) < 0.55) { a.graja[i] = 0; a.dz.unshift(`${a.kto[i]} blednie i składa tabliczkę`); } a.dz.unshift(`My: ${c} mln`); odpowiedz(k); return tak(); },
    warunek(k, id) { const r = k.g.r, a = r.aukcja, W = WARUNKI[id]; if (!a || !W) return nie('Warunki dodaje się w trakcie licytacji.'); if (r.warunki.includes(id)) return nie('Ten warunek już jest w ofercie.'); r.warunki.push(id); a.dz.unshift(`Dopisujemy: ${W.n.toLowerCase()}`); return tak(W.n + '.'); },
    odpusc(k) { const r = k.g.r, a = r.aukcja; if (!a) return nie('Nikt teraz nie licytuje.'); const w = r.wieze[a.w], kto = a.lider === 'start' ? 0 : a.lider, cena = a.cena; w.koniec = a.kto[kto]; w.cenaObca = cena; r.warunki = []; r.aukcja = null; for (const z of r.zesp) if (z.zaj && z.zaj.w === a.w) z.zaj = null; if (kto === 0) k.g.slady.rekinMa = w.n; if (r.wieze.every(x => x.koniec)) KG.porazka(k, 'Trzy wieżowce, trzy przecięte wstęgi i żadna wasza. Rekin pozuje do zdjęć z nożyczkami.'); return tak(`${w.n}: ${cena} mln $, kupuje ${w.koniec}.`); },
    sprzataj(k, p, co) { const r = k.g.r; if (r.kupiona === null) return nie('Najpierw trzeba coś kupić.'); const P = r.wieze[r.kupiona].pietra[p]; if (!P || P.stan !== 'trup' || P.los) return nie('Tu nie ma czego sprzątać.'); if (!['przyznaj', 'zakop', 'sprzedaj'].includes(co)) return nie('Nie ma takiej możliwości.'); P.los = co; if (co === 'przyznaj') zauf(k, 4); if (co === 'sprzedaj') zauf(k, -3); koniec7(k); return tak(); }, mina: (k, i) => mina(k.g.r.aukcja, i), minMoja: k => minMoja(k.g.r, k.g.r.aukcja), WARUNKI, zysk: k => zysk7(k.g.r)
  };
  function otworz(k, i) { const g = k.g, r = g.r, w = r.wieze[i]; r.warunki = []; r.aukcja = { w: i, runda: 1, cena: w.start, lider: 'start', lim: w.lim.slice(), graja: [1, 1], kto: [g.rekin.n, 'Konsorcjum Trzech Kuzynów'], dz: [`Cena wywoławcza: ${w.start} mln`] }; }
  function podejrzane(w) {                                                                  // bot: które piętra zawyżają (porównanie znanych liczb z najniższą)
    const zle = {}, ok = {}; WIELKOSCI.forEach(([, sw], q) => { const l = sw.map(([id], j) => ({ p: PIETRA.findIndex(x => x.id === id), x: w.dane[q][j] })).filter(x => w.pietra[x.p].dok); if (l.length < 2) return; const m = Math.min(...l.map(x => x.x)); l.forEach(x => { if (x.x > m * 1.08) zle[x.p] = 1; else if (l.some(y => y !== x && Math.abs(y.x - x.x) < m * 0.06)) ok[x.p] = 1; }); }); return { zle, ok };
  }
  BOTY[7] = k => {
    const r = k.g.r;
    while (!k.wynik) {
      if (r.kupiona !== null) { r.wieze[r.kupiona].pietra.forEach((P, i) => { if (P.stan === 'trup' && !P.los && !k.wynik) r7.sprzataj(k, i, P.praw < P.dek * 0.12 ? 'sprzedaj' : 'zakop'); }); continue; }
      if (r.aukcja) {
        const w = r.wieze[r.aukcja.w], { zle, ok } = podejrzane(w), est = suma(w.pietra.map((P, i) => (P.aud ? P.praw : zle[i] ? P.dek * 0.05 : ok[i] || P.dok ? P.dek * 1.02 : P.dek * 0.78))) + w.syn, ost = r.wieze.filter(x => !x.koniec).length === 1, granica = est - r.cel.zysk * (ost ? 1 : 1.12);
        const c = r7.minMoja(k); if (c <= granica && r7.podbij(k, 2).ok) continue; if (c <= granica + 6 && !r.warunki.includes('krzeslo') && r7.warunek(k, 'krzeslo').ok && r7.podbij(k, 2).ok) continue; r7.odpusc(k); continue;
      }
      const wi = r.wieze.findIndex(w => !w.koniec), kol = r.wieze.map((w, i) => i).filter(i => !r.wieze[i].koniec);
      r.zesp.forEach((z, j) => { if (z.zaj) return; for (const i of kol) { const w = r.wieze[i], zost = w.termin - r.d, { zle } = podejrzane(w), wolne = (p, co) => !r.zesp.some(x => x.zaj && x.zaj.w === i && x.zaj.p === p && x.zaj.co === co); if (zost < 1) continue; const dok = w.pietra.map((P, p) => p).filter(p => !w.pietra[p].dok && wolne(p, 'dok')); if (dok.length) { r7.wyslij(k, j, i, dok.sort((a, b) => w.pietra[b].dek - w.pietra[a].dek)[0], 'dok'); return; } const au = w.pietra.map((P, p) => p).filter(p => !w.pietra[p].aud && wolne(p, 'aud') && czasPracy(k, z, p, 'aud') <= zost).sort((a, b) => (zle[b] ? 100 : 0) + w.pietra[b].dek - (zle[a] ? 100 : 0) - w.pietra[a].dek); if (au.length) { r7.wyslij(k, j, i, au[0], 'aud'); return; } } });
      r7.dzien(k);
    }
  };

  // ==== 8. NAJWIĘKSZA FIRMA ŚWIATA =================================================================================================================
  const R8 = S.r8, maArt = (k, id) => k.g.r.statut.includes(id);
  const dod8 = k => (maArt(k, 'gwar') ? 5 : 0) + (maArt(k, 'jawna') ? 4 : 0), moc8 = k => (maArt(k, 'udzial') ? 1.12 : 1), zyskM = k => 1 - (maArt(k, 'udzial') ? 0.08 : 0) - (maArt(k, 'dywid') ? 0.06 : 0) - (maArt(k, 'labor') ? 0.1 : 0) - (maArt(k, 'zwoln') ? 0.04 : 0) - (maArt(k, 'zakupy') ? 0.04 : 0), wycM = k => (maArt(k, 'dywid') ? 1.25 : 1) * (maArt(k, 'spadochron') ? 1.15 : 1) * (maArt(k, 'placa') ? 0.95 : 1);
  function rada(k) {
    const g = k.g, l = [], zla = o => (g.obietnice.some(x => x.kto === o && !x.st) ? -18 : g.obietnice.some(x => x.kto === o && x.st) ? 12 : 0), d = (n, rola, w, nas) => l.push({ n, rola, w, nas: Math.round(ogr(nas - poz(k, ...R8.opor), 5, 90)), rozm: 0 });
    d(g.J.n, 'wspólniczka', [0, 1, 3, 0, 1], g.wsp.j * 0.5 + 18 + zla(g.J.n)); d(g.W.n, 'wspólnik', [2, 0, 0, 3, -1], g.wsp.w * 0.5 + 18 + zla(g.W.n)); const z = g.ludzie.slice().sort((a, b) => b.lo - a.lo)[0] || { im: 'Dorota Paczka', lo: 55 }; d(z.im, 'głos hali', [0, 3, 1, 0, 1], z.lo * 0.55 + 12 + zla('Załoga'));
    const W = { dywidenda: [3, 0, 0, -1, 1], rozwoj: [0, 0, 2, 3, 0], etaty: [0, 3, 0, 0, 1], ciecia: [3, -2, 0, 1, 0], stolek: [1, 0, 1, 1, 1], spokoj: [1, 1, 0, -2, 3] }, A = (g.akcjonariusze || []).filter(a => a.szt > 0), ak = i => { const a = A[i] || Object.assign({ nas: 48 }, AKCJONARIUSZE[(i * 5 + g.ziarno) % AKCJONARIUSZE.length]); d(a.n, 'akcje', W[a.chce], (a.nas || 48) * 0.5 + 22 + zla(a.n)); };
    ak(0); if (g.slady.rycerz) d(g.slady.rycerz.im, `biały rycerz, ${g.slady.rycerz.n}`, [2, 0, 0, 1, 1], 48); else ak(1); if (g.slady.szefWRadzie) d(g.slady.szefWRadzie, 'dawny szef giganta', [2, -1, 0, 3, 0], 44); else d('Prudencja Skrupuł', 'rewidentka', [2, 0, 1, -1, 2], 46); d(KLIENCI[g.pierwszy || 0].n, 'pierwszy klient', [-1, 1, 3, -1, 2], g.zaufanie * 0.5 + 20); return l;
  }
  const poparcie = (r, x, A) => Math.round(x.nas + x.rozm + 3.1 * suma(A.w.map((v, i) => v * x.w[i])));
  START[8] = k => {
    const g = k.g, B = br(k); g.druga = g.druga || IDB.find(x => x !== g.br); g.patenty = g.patenty || {}; const M = nowyRynek(k, { skala: 1.25, zn: 0.4, blad: 11, sila: poz(k, -2, 0, 2, 3), nisz: 2 }), D = nowyRynek(k, { skala: 1.25, zn: 0.3, blad: 11, b: 1, ktore: tasuj(k, [0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 4), sila: poz(k, -2, 0, 2, 3), nisz: 5 }), n0 = M.gr.length; M.gr = M.gr.concat(D.gr); M.ob = M.ob.concat(D.ob.slice(0, 3)); M.gr.forEach((G, i) => { if (i % 2 === 0) G.wie = 1; });
    M.cap = zlicz(B, g.projekt).t.map(x => Math.round(R3.moc * 3.3 * (0.8 + 0.2 * (Math.max(2, x) * 5 / 40)) / 100) * 100); const wy = (n, b, p, cz) => M.wy.push({ n, b, p, cena: Math.round(zlicz(BR[b ? g.druga : g.br], p).k * 1.7 + 8), plan: 250, zapas: 0, czeka: 0, ost: null }); wy(g.model, 0, g.projekt.slice()); wy(g.slady.druga || BR[g.druga].modele[0], 1, [1, 1, 1, 1, 1]); wy(`${(g.slady.gigant || B.giganci[0]).n} Classic`, 0, [2, 1, 2, 1, 1]); if (!zlicz(B, M.wy[0].p).ok) M.wy[0].p = [1, 1, 1, 1, 1]; if (!zlicz(B, M.wy[2].p).ok) M.wy[2].p = [2, 1, 1, 1, 1]; const u = (g.slady.gigant || { f: 0 }).f; const i0 = M.ob.findIndex(o => o.f === u && !o.b); if (i0 >= 0) M.ob.splice(i0, 1); void n0;
    const zal = Math.round(7 + suma(g.ludzie, x => x.lo) / Math.max(1, g.ludzie.length) / 12);
    g.r = { t: 1, max: poz(k, ...R8.kw), kasa: Math.round(R8.kasa * premia(k)), M, rek: [0, 0, 0, 0, 0], badSlot: 0, podzial: ['fabryka', 'fabryka', 'zaloga', 'badania'], statut: [], rada: [], rozmowy: 2, wniosek: null, zal, cenaZ: 1, badania: 0, wycena: 0, dywid: 0, zyski: [], kier: null, sprawa: null, byly: [], raport: null, cel: null, inne: 0, badPat: 0, kon: 1 }; g.r.rada = rada(k); M.sezon = 1; M.gr.forEach(G => { G.my = Math.round(G.N * 0.05); });
    const f = poz(k, ...R8.wzor), wz = Object.keys(KIERUNKI).map((id, i) => { const x = kop(k); x.los = (x.los + 7001 * (i + 1)) % 2147483646 + 1; x.g.cisza = 1; BOTY[8](x, id); return x.g.r; }), c = {}; const dz = Math.max(8, wz[0].zalSuma); g.r.cenaZ = zaokr(Math.max(0.15, dz * f / (51 - zal)), 3); c.zaloga = 51; c.maszyna = Math.max(100, Math.round(wz[1].maxWyc / 1000 * f / 10) * 10); c.standard = Math.max(4, Math.round(wz[2].badania * f)); c.imperium = ogr(Math.round(wz[3].maxGr * (0.55 + f * 0.45)), 5, 11); g.r.cel = c;
  };
  const miara8 = (k, id) => { const r = k.g.r; return id === 'zaloga' ? r.zal : id === 'maszyna' ? r.wycena / 1000 : id === 'standard' ? r.badania : pierwsi(r.M); }, artow = (k, id) => k.g.r.statut.filter(a => KIERUNKI[id].art.includes(a)).length;
  CELE[8] = k => { const r = k.g.r, C = r.cel, cz = { t: 'Czas', tekst: `kwartał ${Math.min(r.t, r.max)} z ${r.max}`, p: r.t / r.max, ok: false, zle: r.max - r.t < 2 }; if (!r.kier) return [{ t: 'Zdecyduj, czym ma być firma', tekst: 'cztery kierunki', p: 0, ok: false }, cz]; const K = KIERUNKI[r.kier], m = miara8(k, r.kier), a = artow(k, r.kier); return [{ t: K.cel, jest: m, cel: C[r.kier], ok: m >= C[r.kier], tekst: `${liczba(m, r.kier === 'imperium' ? 0 : 1)} / ${C[r.kier]}${K.jedn ? ' ' + K.jedn : ''}` }, { t: `Artykuły statutu dla kierunku „${K.n}”`, jest: a, cel: 3, ok: a >= 3 }, cz]; };
  // sprawy z przeszłości: wracają ludzie i decyzje z wcześniejszych rozdziałów; { id, od, t, x, l: [[napis, skutek]] }
  function sprawy8(k) {
    const g = k.g, s = g.slady, l = []; l.push({ id: 'rekin', od: g.rekin.n, t: 'Propozycja', x: 'Wciąż mam parę akcji i dużo cierpliwości. Zapłacę dwanaście milionów za drzwi do rady, uchylone.', l: [['Uchylić drzwi', 'Kasa +12 mln $, zaufanie −6'], ['Zamknąć drzwi', 'Zaufanie +2']] });
    if (s.zwolnieni) l.push({ id: 'zwolniony', od: 'Dawny pracownik linii', t: 'Pamiętacie mnie?', x: 'Oddałem wtedy szafkę. Teraz mam patent, którego wam brakuje. Szafka może być ta sama.', l: [['Zatrudnić z powrotem', 'Kasa −3 mln $, badania +2'], ['Odmówić', 'Głos hali: nastrój −8']] });
    if (s.wada === 'zaprzecz') l.push({ id: 'klamstwo', od: 'Kurier Poranny', t: 'Archiwum', x: 'Znaleźliśmy w archiwum wasze dawne oświadczenie, że „wady nie ma i nie było”. Rocznica w piątek.', l: [['Przeprosić na pierwszej stronie', 'Kasa −4 mln $, zaufanie +4'], ['Milczeć', 'Zaufanie −8']] }); else if (s.wada === 'szczerze') l.push({ id: 'prawda', od: 'Stowarzyszenie Klientów', t: 'Nagroda', x: 'Przyznajemy statuetkę za tamto wycofanie. Statuetka jest z gipsu, bo budżet też.', l: [['Przyjąć i postawić w hali', 'Głos hali i pierwszy klient: nastrój +8'], ['Sfinansować następną, z brązu', 'Kasa −2 mln $, zaufanie +6']] });
    if (s.wadaDec === 'pozew' || s.wadaDec === 'pomoc') l.push({ id: 'dostawca', od: s.dostawca || 'Dawny dostawca', t: 'W sprawie tamtej partii', x: s.wadaDec === 'pomoc' ? 'Wtedy nas nie utopiliście. Mamy teraz trzy zakłady i chcemy dać wam ceny jak dla rodziny.' : 'Po waszym pozwie zostały nam dwa krzesła i dobry prawnik. Prawnik proponuje ugodę.', l: s.wadaDec === 'pomoc' ? [['Uścisnąć dłoń', 'Kasa +6 mln $'], ['Poprosić o wspólne laboratorium', 'Badania +2']] : [['Zapłacić', 'Kasa −4 mln $'], ['Iść do sądu', 'Zaufanie −5']] });
    if (s.koziol) l.push({ id: 'koziol', od: s.koziol, t: 'Brygada nocna', x: 'Zwolniono mnie za wadę, którą zgłaszałem na piśmie. Kopię noszę w portfelu.', l: [['Przywrócić i przeprosić', 'Kasa −2 mln $, głos hali: nastrój +12'], ['Zapytać o kopię', 'Zaufanie −4']] });
    l.push({ id: 'pierwszy', od: KLIENCI[g.pierwszy || 0].n, t: 'Ten pierwszy', x: `Mam jeszcze sztukę z garażu. Działa. Kolekcjoner daje za nią więcej, niż kosztował garaż. Oddać do waszego muzeum?`, l: [['Zbudować muzeum', 'Kasa −2 mln $, rozpoznawalność +6 punktów'], ['Niech dalej działa u właściciela', 'Pierwszy klient: nastrój +12']] }); return l;
  }
  const r8 = {
    kierunek(k, id) { const r = k.g.r; if (!KIERUNKI[id]) return nie('Nie ma takiego kierunku.'); r.kier = id; return tak(`Kierunek: ${KIERUNKI[id].n}.`); }, zeton(k, i, co) { const r = k.g.r; if (!['zaloga', 'badania', 'dywidenda', 'fabryka'].includes(co)) return nie('Tam zysku nie wyślemy.'); r.podzial[i] = co; return tak(); },
    wniosek(k, id) { const r = k.g.r; if (id && (r.statut.includes(id) || !ARTYKULY.some(a => a.id === id))) return nie('Ten artykuł już jest w statucie.'); if (r.statut.length >= 5 && id) return nie('Statut ma pięć artykułów. Na szósty zabrakło papieru.'); r.wniosek = id || null; return tak(); },
    rozmowa(k, i) { const r = k.g.r, x = r.rada[i]; if (!x) return nie('To krzesło jest puste.'); if (r.rozmowy < 1) return nie('W tym kwartale nie ma już czasu na rozmowy.'); if (x.rozm) return nie('Ta osoba dała się już zaprosić na kawę.'); r.rozmowy--; x.rozm = 14 + (maArt(k, 'garaz') ? 6 : 0); return tak(`${x.n}: poparcie +${x.rozm}.`); },
    glosy(k, id) { const r = k.g.r, A = ARTYKULY.find(a => a.id === id); return r.rada.map(x => poparcie(r, x, A)); },
    skreslij(k, id) { const r = k.g.r, i = r.statut.indexOf(id); if (i < 0) return nie('Nie ma takiego artykułu.'); if (r.rozmowy < 1) return nie('Skreślenie wymaga czasu rady. W tym kwartale już go nie ma.'); r.rozmowy--; r.statut.splice(i, 1); r.rada.forEach(x => { x.nas = Math.max(5, x.nas - 3); }); return tak('Artykuł skreślony. Protokolantka westchnęła.'); },
    sprawa(k, j) {
      const g = k.g, r = g.r, s = r.sprawa; if (!s) return nie('Nie ma sprawy.'); const R = (o, f) => r.rada.forEach(x => { if (f(x)) x.nas = ogr(x.nas + o, 5, 95); }), hala = x => x.rola === 'głos hali', kl = x => x.rola === 'pierwszy klient';
      const skut = { rekin: [() => { r.kasa += 12000; zauf(k, -6); g.slady.rekinWRadzie = 1; }, () => zauf(k, 2)], zwolniony: [() => { r.kasa -= 3000; r.badania += 2; g.slady.wrocil = 1; }, () => R(-8, hala)], klamstwo: [() => { r.kasa -= 4000; zauf(k, 4); g.slady.przeprosiny = 1; }, () => zauf(k, -8)], prawda: [() => R(8, x => hala(x) || kl(x)), () => { r.kasa -= 2000; zauf(k, 6); }], dostawca: g.slady.wadaDec === 'pomoc' ? [() => { r.kasa += 6000; }, () => { r.badania += 2; }] : [() => { r.kasa -= 4000; }, () => zauf(k, -5)], koziol: [() => { r.kasa -= 2000; R(12, hala); g.slady.koziolWrocil = 1; }, () => zauf(k, -4)], pierwszy: [() => { r.kasa -= 2000; r.M.gr.forEach(G => { G.zn = Math.min(1, G.zn + 0.06); }); g.slady.muzeum = 1; }, () => R(12, kl)] }[s.id][j]; if (!skut) return nie('Nie ma takiej odpowiedzi.'); skut(); r.sprawa = null; return tak(s.l[j][1] + '.');
    },
    rozwin(k) { return { moc: moc8(k), dod: dod8(k), zysk: zyskM(k), wyc: wycM(k) }; }, poparcie: (k, i, id) => poparcie(k.g.r, k.g.r.rada[i], ARTYKULY.find(a => a.id === id)),
    kwartal(k) {
      const g = k.g, r = g.r, M = r.M; if (!r.kier && !g.cisza) return nie('Najpierw trzeba wybrać, czym ma być firma.'); if (r.sprawa) return nie(`Na stole leży list: ${r.sprawa.od}.`); const rek = suma(r.rek) * R8.reklama; if (rek && rek > r.kasa) return nie('Brakuje pieniędzy na reklamę.'); const rap = { t: r.t };
      if (r.wniosek) { const A = ARTYKULY.find(a => a.id === r.wniosek), gl = r.rada.map(x => poparcie(r, x, A) >= 50), za = gl.filter(Boolean).length; rap.glos = { id: A.id, gl, za }; if (za >= 4) { r.statut.push(A.id); r.rada.forEach(x => { x.nas = ogr(x.nas + Math.round(suma(A.w.map((v, i) => v * x.w[i])) * 0.7), 5, 95); }); } else r.rada.forEach((x, i) => { if (!gl[i]) x.nas = ogr(x.nas + 3, 5, 95); }); r.wniosek = null; } r.rada.forEach(x => { x.rozm = 0; }); r.rozmowy = 2;
      if (maArt(k, 'jawna')) M.wy.forEach(w => { w.cena = Math.min(w.cena, Math.floor(zlicz(brW(k, w), w.p).k * 2.2)); });
      r.rek.forEach((x, i) => { if (x) M.gr.forEach(G => { G.zn += G.med[i] * 0.09 * (maArt(k, 'marka') ? 2 : 1) * (1 - G.zn); }); }); if (maArt(k, 'marka')) M.gr.forEach(G => { G.zn = Math.min(1, G.zn + 0.03); });
      Object.assign(rap, kroczek(k, M, { mnozK: maArt(k, 'gwar') ? 1.04 : 1, dod: dod8(k), mocM: moc8(k), kredyt: R8.kredyt })); const brutto = rap.przych - rap.mat - rap.zwroty - R8.stale - rek, z = Math.round(brutto > 0 ? brutto * zyskM(k) : brutto); rap.zysk = z; r.kasa = Math.round(r.kasa + (brutto > 0 ? 0 : brutto)); r.rek = [0, 0, 0, 0, 0];
      const cz = Math.max(0, z) / 4; rap.na = {}; r.podzial.forEach(co => { rap.na[co] = (rap.na[co] || 0) + cz; if (co === 'fabryka') r.kasa += Math.round(cz); }); r.zyski.push(z); const sr = suma(r.zyski.slice(-2)) / Math.min(2, r.zyski.length), dz = (rap.na.dywidenda || 0) / Math.max(1, cz); r.dywid = ogr(r.dywid + 0.05 * dz, 0, 1.2);
      const kZ = Math.max(500, 900 + Math.max(0, sr) * 0.012) * (maArt(k, 'zwoln') ? 0.85 : 1) * r.cenaZ; rap.zalPlus = (rap.na.zaloga || 0) / kZ; r.zalSuma = (r.zalSuma || 0) + rap.zalPlus; r.zal = zaokr(Math.min(100, r.zal + rap.zalPlus), 1); r.badania = zaokr(r.badania + ((rap.na.badania || 0) / 2600 + (maArt(k, 'labor') ? 2 : 0)) * (maArt(k, 'otwarte') ? 1.5 : 1), 1); r.wycena = Math.round(Math.max(20000, sr * 16) * (1 + r.dywid) * wycM(k) * (0.75 + g.zaufanie / 240));
      if (maArt(k, 'placa')) zauf(k, 2); if (maArt(k, 'spadochron')) zauf(k, -2); if (maArt(k, 'otwarte')) M.ob.forEach(o => { o.q += 2; }); if (maArt(k, 'zakupy') && M.ob.length > 3) { const i = M.ob.map((o, j) => [suma(M.gr, G => ((G.b || 0) === (o.b || 0) ? Math.exp(punkty(G, o.q, o.c, o.cena) / TEMP) * G.N : 0)), j]).sort((a, b) => a[0] - b[0])[0][1]; rap.kupiony = brW(k, M.ob[i]).giganci[M.ob[i].f].n; M.ob.splice(i, 1); }
      const slot = [0, 1, 2, 3, 4].filter(s => !g.patenty[s]); if (slot.length && r.badania >= 5 * (r.badPat + 1)) { r.badPat++; g.patenty[slot[0]] = 1; rap.patent = br(k).cz[slot[0]][4].n; list(k, 'Laboratorium', 'Działa', `Nowa część w katalogu: „${rap.patent}”. Zadziałała za pierwszym razem i nikt nie wie, dlaczego.`); }
      rap.rywale = ruchRywali(k, M, 0.3, 2); for (const x of rap.rywale) { const G = M.gr[x.gr], B = BR[G.b ? g.druga : g.br], f = B.giganci[x.f]; list(k, f.n, x.co === 'jest' ? 'Premiera' : 'Zapowiedź', x.co === 'jest' ? `„${B.grupy[G.i].n}” mają nowy wyrób do wyboru. Nie wasz.` : `${f.szef} szykuje wyrób dla grupy „${B.grupy[G.i].n}”. Premiera za ${x.za} ${odmiana(x.za, 'kwartał', 'kwartały', 'kwartałów')}.`); }
      if (g.slady.zakopane && g.slady.zakopane.length && szansa(k, 0.2)) { const id = g.slady.zakopane.shift(); r.kasa -= 5000; zauf(k, -7); g.slady.wykopane = (g.slady.wykopane || 0) + 1; rap.trup = id; list(k, 'Prokuratura', 'Segregator', `Po przejęciu giganta zakopano u was ${TRUPY[id]}. Ktoś odkopał. Kara: 5 mln $, zaufanie −7.`); }
      rap.pierwsi = pierwsi(M); r.maxGr = Math.max(r.maxGr || 0, rap.pierwsi); r.maxWyc = Math.max(r.maxWyc || 0, r.wycena); r.raport = rap; if (br(k).id === 'elektronika') M.gr.forEach(G => { if (!G.b) { G.Q++; G.sz.Q++; } });
      if (r.cel) for (const id of [r.kier]) if (miara8(k, id) >= r.cel[id] && artow(k, id) >= 3) { g.slady.koniec = id; g.slady.koniecKw = r.t; KG.wygrana(k, r.t <= r.max * 0.75 ? 3 : r.t <= r.max * 0.9 ? 2 : 1, `Kwartał ${r.t}. ${KIERUNKI[id].cel}: ${liczba(miara8(k, id), 1)}${KIERUNKI[id].jedn ? ' ' + KIERUNKI[id].jedn : ''}. Statut ma podpisy, pieczęć i plamę po kawie.`); return tak(); }
      r.t++; if (r.t > r.max || r.kasa < -15000) { if (r.cel) KG.porazka(k, r.kasa < -15000 ? 'Największa firma świata ma też największe rachunki. Komornik przyjechał autobusem, bo jest was dużo.' : `Rada rozeszła się bez decyzji. ${KIERUNKI[r.kier].cel}: ${liczba(miara8(k, r.kier), 1)} z ${r.cel[r.kier]}, artykuły: ${artow(k, r.kier)} z 3.`); else k.wynik = { cisza: 1 }; return tak(); }
      r.kon = ogr(zaokr(1 + (r.kon - 1) * 0.6 + (los(k) - 0.5) * 0.3, 2), 0.78, 1.22); M.sezon = r.kon; if (r.t % 2 === 1 || r.t === 2) { const l = sprawy8(k).filter(s => !r.byly.includes(s.id)); if (l.length) { r.sprawa = wybierz(k, l); r.byly.push(r.sprawa.id); } } return tak();
    }
  };
  BOTY[8] = (k, id) => {
    const g = k.g, r = g.r, M = r.M, wyb = id || Object.keys(KIERUNKI)[(g.ziarno + k.powt) % 4], K = KIERUNKI[wyb]; r.kier = wyb;
    while (!k.wynik) {
      if (r.sprawa) { const z = { rekin: wyb === 'maszyna' ? 0 : 1, zwolniony: 0, klamstwo: 0, prawda: 0, dostawca: 0, koziol: 0, pierwszy: 1 }[r.sprawa.id]; r8.sprawa(k, z); }
      M.gr.forEach((G, i) => { if (!G.wie && r.t <= 2 && r.kasa > 3000) r3.ankieta(k, i); }); r.opcje = { jawna: maArt(k, 'jawna'), dod: dod8(k), mocM: moc8(k), mnozK: maArt(k, 'gwar') ? 1.04 : 1 };
      const nag = wyb === 'imperium' ? 9000 : 1500; botRynek(k, { nagroda: nag, co: r.t % 2 === 1 });
      if (M.wy.length < 5 && r.kasa > 6000 && r.t <= 6) { const b = M.wy.filter(w => w.b).length < 2 && r.t > 1 ? 1 : 0, j = M.wy.length, prob = M.wy.map(w => w.cena), bez = ulepsz(k, M, 0, Object.assign({ nagroda: nag }, r.opcje)).v; M.wy.forEach((w, i) => { w.cena = prob[i]; }); const p0 = M.wy[0].p.slice(); M.wy.push({ n: '?', b, p: [1, 1, 1, 1, 1], cena: 60, plan: 0, zapas: 0, czeka: 0, ost: null }); const n = ulepsz(k, M, j, Object.assign({ nagroda: nag, starty: PROBY }, r.opcje)); M.wy.pop(); M.wy[0].p = p0; if (n.v > bez + 1200) r3.wdroz(k, j, n.p, n.cena, b); }
      let o = planuj(k); for (let q = 0; q < 3 && o > 1.05 && r.t < r.max - 1; q++) { const l = r3.obciazenie(k), i = l.indexOf(Math.max(...l)); if (r.kasa > r3.kosztRoz(k, i) + 3000) { r3.rozbuduj(k, i); o = planuj(k); } else break; }
      if (r.kasa > 6000) for (const i of [1, 3, 2].slice(0, wyb === 'imperium' ? 3 : 1)) if (r.kasa > suma(r.rek) * R8.reklama + 4000) r3.reklama(k, i);
      const waz = r.t <= 2; r.podzial = { zaloga: waz ? ['fabryka', 'fabryka', 'zaloga', 'zaloga'] : ['fabryka', 'zaloga', 'zaloga', 'zaloga'], maszyna: waz ? ['fabryka', 'fabryka', 'fabryka', 'dywidenda'] : ['fabryka', 'dywidenda', 'dywidenda', 'dywidenda'], standard: waz ? ['fabryka', 'fabryka', 'badania', 'badania'] : ['fabryka', 'badania', 'badania', 'badania'], imperium: ['fabryka', 'fabryka', 'fabryka', 'badania'] }[wyb].slice();
      if (artow(k, wyb) < 3) { const kand = K.art.filter(a => !r.statut.includes(a)).map(a => { const p = r8.glosy(k, a), za = p.filter(x => x >= 50).length, br_ = p.map((x, i) => [50 - x, i]).filter(([x]) => x > 0 && x <= 14 + (maArt(k, 'garaz') ? 6 : 0)).sort((x, y) => x[0] - y[0]).slice(0, 2); return { a, za, br_, w: za + Math.min(2, br_.length) }; }).sort((x, y) => y.w - x.w || y.za - x.za); if (kand.length) { r8.wniosek(k, kand[0].a); let za = kand[0].za; for (const [, i] of kand[0].br_) if (za < 4 && r8.rozmowa(k, i).ok) za++; if (za < 4) { const l = r8.glosy(k, kand[0].a).map((x, i) => [x, i]).filter(([x]) => x < 50).sort((x, y) => y[0] - x[0]); for (const [, i] of l) r8.rozmowa(k, i); } } }
      r.badSlot = 0; if (!r8.kwartal(k).ok) { r.rek = [0, 0, 0, 0, 0]; r.sprawa = null; if (!r8.kwartal(k).ok) break; }
    }
  };

  // ==== POCZĄTEK I EPILOG ==========================================================================================================================
  function nowa(k) {
    const B = BR[k.wybor] || BR.elektronika, j = wybierz(k, WSP_J), w = wybierz(k, WSP_W), r = wybierz(k, REKINY);
    k.g = { br: B.id, druga: null, nazwa: wybierz(k, B.firmy), model: B.modele[rzut(k, 0, B.modele.length - 1)], ziarno: rzut(k, 0, 9999), J: { im: j[0], n: j[1] }, W: { im: w[0], n: w[1] }, wsp: { j: 55, w: 55 }, rekin: { n: r[0], f: r[1] }, projekt: [1, 1, 1, 0, 0], zaufanie: 55, ludzie: [], obietnice: [], patenty: {}, slady: {}, poczta: [], nowe: 0, pierwszy: 0, r: {} };
  }
  function epilog(k) {
    const g = k.g, s = g.slady, l = [], id = s.koniec || 'zaloga', nd = g.obietnice.filter(o => !o.st).length;
    l.push({ zaloga: `${g.nazwa} należy dziś do ludzi, którzy ją składają. Walne zgromadzenie odbywa się w hali, a najdłuższą dyskusję w historii firmy wywołał nowy ekspres do kawy.`, maszyna: `${g.nazwa} jest warta ${liczba(g.r.wycena / 1000)} mln $. Nikt w zarządzie nie pamięta, co dokładnie produkuje, ale wszyscy wiedzą, ile.`, standard: `Rysunki ${g.nazwa} wiszą w sieci, za darmo. W czterdziestu krajach ktoś składa wasz wyrób po swojemu i czasem robi to lepiej. Przysyłają wtedy poprawkę.`, imperium: `${g.nazwa} jest pierwsza w ${pierwsi(g.r.M)} grupach klientów. Urząd do spraw konkurencji prowadzi postępowanie. Długopisy w urzędzie są wasze.` }[id]);
    l.push(s.wada === 'zaprzecz' ? (s.przeprosiny ? 'O tamtej wadzie firma najpierw skłamała, a po latach przeprosiła. Uczą o tym w szkole handlowej, na dwóch różnych zajęciach.' : 'Oświadczenie, że wady nie było, wisi do dziś w archiwum gazety. Ma najwięcej odsłon w dziale „Humor”.') : s.wada === 'szczerze' ? 'Kiedy produkt miał wadę, firma powiedziała to pierwsza. Klienci pamiętają to dłużej niż samą wadę.' : 'O wadzie firma mówiła ostrożnie i mało. Klienci też są ostrożni.');
    if (s.koziol) l.push(s.koziolWrocil ? `${s.koziol} ma dziś z powrotem brygadę i oprawioną kopię zgłoszenia.` : `${s.koziol} nadal nosi w portfelu kopię zgłoszenia.`);
    if (s.pigulka) l.push(`${g.rekin.n} opowiada o pigułce na każdej kolacji. Płacą za niego inni.`); else if (s.rekinWRadzie) l.push(`${g.rekin.n} ma krzesło przy oknie. Nie odzywa się, tylko liczy obecnych.`); if (s.rycerz) l.push(`${s.rycerz.im} wciąż przypomina, że kiedyś uratował${s.rycerz.im && /a( |$)/.test(s.rycerz.im.split(' ')[0]) ? 'a' : ''} firmę. Fakturę też przypomina.`);
    if (g.obietnice.length) l.push(nd ? `Z obietnic danych akcjonariuszom nie dotrzymano: ${nd}. ${g.obietnice.find(o => !o.st).kto} przychodzi co roku na zebranie z tą samą kartką.` : 'Wszystkich obietnic z czasów rekina dotrzymano. Akcjonariusze są trochę zawiedzeni, bo nie mają o czym mówić.');
    if (s.wykopane) l.push('Z piwnic giganta wyszło na jaw więcej, niż ktokolwiek chciał wiedzieć.'); else if (s.zakopane && s.zakopane.length) l.push(`Na niższych piętrach giganta leży zakopany segregator. Na razie wie o nim ${s.zakopane.length + 1} osób.`.replace('wie o nim 2 osób', 'wiedzą o nim 2 osoby').replace('wie o nim 3 osób', 'wiedzą o nim 3 osoby').replace('wie o nim 4 osób', 'wiedzą o nim 4 osoby'));
    l.push(g.wsp.j >= 62 && g.wsp.w >= 62 ? `${g.J.im} i ${g.W.im} jedzą razem obiad w każdy piątek. W garażu.` : g.wsp.j < 38 ? `${g.J.im} otworzyła własny warsztat po drugiej stronie ulicy. Szyld jest skromny, wyrób znakomity.` : g.wsp.w < 38 ? `${g.W.im} sprzedał udziały i pisze książkę „Mówiłem im”.` : `${g.J.im} i ${g.W.im} nadal kłócą się o cenę. O tę pierwszą, z garażu.`); l.push(`${KLIENCI[g.pierwszy || 0].n}: sztuka z pierwszej serii ${s.muzeum ? 'stoi w muzeum firmy, pod szkłem' : 'ciągle działa'}.`); return l.join(' ');
  }
  function kontrola(k) { const g = k.g, r = g.r; if (g.projekt.length !== 5 || !zlicz(br(k), g.projekt)) return 'zły projekt'; if (g.zaufanie < 0 || g.zaufanie > 100) return 'zaufanie poza zakresem'; if (k.nr === 1 && (r.kasa < -900 || r.zapas.some(z => z.szt < 0))) return `garaż: kasa ${r.kasa}`; if (k.nr === 2 && r.st.some(x => x.kol < 0)) return 'linia: ujemny zapas'; if (k.nr === 4 && (r.ty < 0 || r.hol.some(h => h.szt < 0) || wszystkie(r) < 95)) return `akcje: razem ${wszystkie(r)}`; if (k.nr === 5 && r.kasa < 0) return 'wada: ujemna kasa'; if (k.nr === 6 && r.zap && r.zap.some(x => x < 0)) return 'magazyn poniżej zera'; if (k.nr === 7 && r.kasa < 0) return 'przejęcie bez pokrycia'; if (k.nr === 8 && r.statut.length > 5) return 'statut za długi'; return null; }

  // ==== KAMPANIA ===================================================================================================================================
  KG.gra('firma', {
    nowa, zacznij(k) { START[k.nr](k); }, cele: k => CELE[k.nr](k), epilog, bot(k) { BOTY[k.nr](k); }, kontrola,
    r1, r2, r3, r4, r5, r6, r7, r8, dotrzymaj, kosztObietnicy, zlicz, kasa, br, brW, punkty, pierwsi, wszystkie, glosyRekina, naszych, oferta, prog4, moc, czas, odm,
    BR, S, REWIDENCI, TRUPY, PERLY, KLIENCI, CECHY, SIECI, CHCE, MEDIA, PIETRA, WIELKOSCI, ARTYKULY, KIERUNKI, WARTOSCI, ZD1, PRACOWNICY, WZORGR
  });
})(typeof window !== 'undefined' ? window : globalThis);
