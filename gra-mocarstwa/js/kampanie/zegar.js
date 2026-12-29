// ============================================================================
//  MOCARSTWA – kampania „Czerwony zegar” (śledztwo i dedukcja): zasady bez okien, działa też w Node
//  Ekran: zegar-ekran.js, wygląd: zegar.css, szkielet: rdzen.js.
//
//  Zasób: godziny do północy (w ostatnim rozdziale minuty). Każda wskazówka, lot i pomyłka kosztuje czas. Osiem rozdziałów = osiem innych zagadek:
//    1 cechy na zdjęciach · 2 pościg po mapie lotów · 3 oś czasu i sprzeczne zeznania · 4 siatka logiczna i wysyłanie zespołów ·
//    5 szyfr godzin · 6 kret (kto co wiedział) · 7 okrągły stół z dwunastoma krzesłami · 8 rozbrojenie zegara wiadomościami z całej kampanii
//  Plansze losuje dopiero odprawa (pierwszy ruch rozdziału), więc powtórka rozdziału ma inne rozwiązanie. Generator sprawdza, że rozwiązanie jest jedno.
//
//  Stan k.g: { tarcza: [12 osób albo null, miejsce = godzina − 1], h: { nr rozdziału: godzina sprawcy }, los: { godzina: 'areszt'|'uklad'|'obserwacja'|'zbieg' },
//    zespol: { id: { zmecz, nie } }, kret, dziennik: [{ nr, krag, przeciek }], podejrz: [id], naukowcy: [{…, ok}], niewinni: [{ im, na, nr }], znajomi: [osoby z rozdziałów 1–3],
//    kolej: [śruby], fakty: [{ nr, t, … }], zapas, bonus, minuty, final, r: { bieżący rozdział } }
//  Wspólne pola r: nr, faza 'odprawa' | 'gra' | 'stempel' | 'final', h (zostało), h0, zuz, bledy, ekipa [2 id], tal { talent: ile zostało }, log [{ t, typ, z }]
// ============================================================================
(function (global) {
  'use strict';
  const KG = global.Mocarstwa.KG, { rzut, wybierz, tasuj, szansa } = KG, L = KG.liczba;

  // ---- Liczby do strojenia: [łatwy, średni, trudny, legenda] ---------------------------------------------------------------------------------------
  const S = {
    godziny: { 1: [23, 13, 12, 7], 3: [42, 28, 26, 22], 5: [20, 17, 17, 19], 6: [22, 8, 6, 4], 7: [25, 8, 9, 6], 8: [48, 24, 25, 22] },
    osoby1: [12, 14, 16, 20], poscig: [1.4, 1.12, 1.07, 1.02], goscie3: [6, 7, 7, 8], pierwszyAtak: [11, 8, 8, 7], odstep: [6, 4, 4, 4], zespoly: [3, 3, 3, 3], naStart4: [6, 3, 4, 2], ratuj: [4, 4, 5, 5], meldunek: [2, 2, 2, 2],
    kartki5: [2, 3, 3, 3], slowa5: [4, 5, 5, 6], obce5: [3, 4, 4, 5], podobne5: [1, 2, 2, 3], zdania7: [7, 4, 3, 2], biuro: [10, 12, 14, 14], ostrozny: [3, 4, 5, 7], pary6: [3, 4, 5, 5], krag: [3, 5, 7, 10], reszta6: [4, 6, 7, 10], wersje: [3, 3, 2, 2], obcy7: [2, 3, 4, 5], ucieczki: [3, 2, 1, 1], nastawy: [2, 2, 3, 3],
    pomylka: { 1: 4, 2: 4, 3: 4, 5: 2, 6: 6, 7: 3 }, przeciek: 2, doba: 4, przeswietl: 4
  };
  const poz = (k, l) => l[KG.POZIOMY[k.poz].nr];

  // ---- Ludzie ------------------------------------------------------------------------------------------------------------------------------------------------------
  const KRAJE = [
    ['Norwegia', 'norweski', 'Ingrid Solveig Astrid Marit Ragna', 'Leif Sverre Torstein Aksel Eivind', 'Solheim Nygaard Bakken Fossum Lunde Haugland'],
    ['Niemcy', 'niemiecki', 'Greta Ulrike Helga Lotte Annika', 'Karl Dieter Jürgen Anselm Ruprecht', 'Kessler Brandt Vogelsang Reuter Holzapfel Zimmer'],
    ['Włochy', 'włoski', 'Chiara Donatella Ornella Bianca Lucia', 'Ettore Fabrizio Ottavio Renzo Silvio', 'Marchetti Bellucci Fontana Orsini Tedesco Rinaldi'],
    ['Francja', 'francuski', 'Odile Mireille Colette Sylvie Agathe', 'Gaspard Thierry Armand Lucien Bastien', 'Delacourt Marchand Fournier Lemoine Rousselet Vidal'],
    ['Hiszpania', 'hiszpański', 'Pilar Rocío Marisol Inmaculada Carmen', 'Iñigo Rafael Gonzalo Anselmo Ramiro', 'Ibáñez Quintana Salcedo Montero Arrieta Cabrera'],
    ['Japonia', 'japoński', 'Haruka Keiko Michiko Sayuri Akemi', 'Kenji Hiroshi Takumi Noboru Isamu', 'Morishita Kuroda Fujisawa Nishimura Okabe Tachibana'],
    ['Indie', 'hinduski', 'Priya Meenakshi Lalita Sunita Kavita', 'Rohan Vikram Ashok Suresh Devdas', 'Chatterjee Iyer Deshpande Banerjee Kulkarni Nair'],
    ['Egipt', 'arabski', 'Nadia Salma Farida Layla Mona', 'Tarek Karim Yusuf Sherif Hatem', 'Mansour Shafik Zaki Barakat Haddad Farouk'],
    ['Kenia', 'suahili', 'Wanjiru Akinyi Nyambura Zawadi Makena', 'Kamau Otieno Kiprono Mwangi Barasa', 'Odhiambo Wekesa Kariuki Njoroge Mutua Cheruiyot'],
    ['Brazylia', 'portugalski', 'Beatriz Iracema Luana Jussara Tânia', 'Caetano Rogério Anderson Tadeu Murilo', 'Carvalho Pacheco Teixeira Moreira Vasconcelos Siqueira'],
    ['Szkocja', 'szkocki', 'Fiona Morag Isla Catriona Elspeth', 'Callum Hamish Angus Duncan Fergus', 'MacAllister Drummond Buchan Galbraith Kinross Lockhart'],
    ['Turcja', 'turecki', 'Aylin Defne Zeynep Selin Nazan', 'Orhan Cemal Tolga Bülent Kerem', 'Aksoy Demirci Yıldız Karagöz Tekin Ergün'],
    ['Finlandia', 'fiński', 'Aino Kaisa Tuuli Marjatta Venla', 'Eero Jorma Pekka Väinö Ilkka', 'Lehtinen Koskela Rautio Saarinen Hakala Ylönen'],
    ['Kanada', 'angielski', 'Heather Joyce Mabel Audrey Paige', 'Wendell Stuart Curtis Irving Dale', 'Whitmore Penhale Gallagher Thornbury Osgood Fairchild']
  ].map(([n, ak, kob, mez, na]) => ({ n, ak, k: kob.split(' '), m: mez.split(' '), na: na.split(' ') }));
  const ZAWODY = [['żeglarz', 'żeglarka'], ['chirurg', 'chirurżka'], ['alpinista', 'alpinistka'], ['jubiler', 'jubilerka'], ['optyk', 'optyczka'], ['pianista', 'pianistka'], ['księgowy', 'księgowa'], ['tłumacz', 'tłumaczka'], ['fotograf', 'fotografka'], ['botanik', 'botaniczka'], ['krupier', 'krupierka'], ['architekt', 'architektka']];
  const WLOSY = ['jasne', 'ciemne', 'rude', 'siwe'], NAKRYCIA = ['kapelusz', 'beret', 'czapka'], NAWYKI = ['fajka', 'miętówki', 'kawa', 'guma do żucia', 'imbir w cukrze'], PRZYLOTY = ['Lizbona', 'Oslo', 'Kair', 'Montreal', 'Tokio'];
  const pelne = o => `${o.im} ${o.na}`, zawod = o => (o.zw < 0 ? o.rola : ZAWODY[o.zw][o.pl === 'k' ? 1 : 0]), pl = (o, m, k) => (o.pl === 'k' ? k : m);
  function osoba(k, zajete, ust = {}) {
    const g = k.g; let kr, na, im, pc;
    for (let i = 0; i < 200; i++) { kr = rzut(k, 0, KRAJE.length - 1); na = wybierz(k, KRAJE[kr].na); pc = szansa(k, 0.5) ? 'k' : 'm'; im = wybierz(k, KRAJE[kr][pc]); if (!zajete.some(o => o.na === na || o.im === im) && !(g.nazwiska || []).includes(na)) break; }
    const o = Object.assign({ id: 'o' + (g.nrOs = (g.nrOs || 0) + 1), im, na, pl: pc, kr, zw: rzut(k, 0, 11), wz: rzut(k, 156, 194), wiek: rzut(k, 27, 71), wl: wybierz(k, WLOSY), ok: szansa(k, 0.45), nk: szansa(k, 0.4) ? wybierz(k, NAKRYCIA) : '', za: pc === 'm' && szansa(k, 0.55) ? wybierz(k, ['wąsy', 'broda']) : '', reka: szansa(k, 0.4) ? 'lewa' : 'prawa', nawyk: wybierz(k, NAWYKI), skad: wybierz(k, PRZYLOTY), t: rzut(k, 0, 9999) }, ust);
    zajete.push(o); return o;
  }
  const osoby = (k, n, zajete = []) => { const l = []; for (let i = 0; i < n; i++) l.push(osoba(k, zajete)); return l; };

  // ---- Zespół: osiem osób o różnych talentach i ludzie z sąsiednich pokojów; jedna z nich nosi zegarek z numerem ---------------------
  const Z = (id, im, na, plc, rola, tal, wz, wiek, wl, ok, nk, za, t, op) => ({ id, im, na, pl: plc, rola, tal, wz, wiek, wl, ok, nk, za, t, op, zw: -1, kr: -1 });
  const ZESPOL = [
    Z('hal', 'Halina', 'Brzoza', 'k', 'laborantka', 'tanio', 162, 58, 'siwe', true, '', '', 11, 'Mówi do próbek po imieniu.'),
    Z('ott', 'Otto', 'Lindqvist', 'm', 'pilot', 'lot', 188, 47, 'jasne', false, 'czapka', '', 22, 'Ląduje punktualnie. Startuje, kiedy chce.'),
    Z('mir', 'Mirela', 'Conti', 'k', 'kierowca wydziału', 'start', 170, 34, 'ciemne', false, '', '', 33, 'Zna wszystkie skróty i dwa z nich są legalne.'),
    Z('sam', 'Samuel', 'Okoro', 'm', 'negocjator', 'blad', 181, 52, 'ciemne', true, '', 'broda', 44, 'Umie przeprosić tak, że przepraszany dziękuje.'),
    Z('yuk', 'Yuki', 'Hamada', 'k', 'analityczka', 'wskaz', 158, 29, 'ciemne', true, '', '', 55, 'Ma tablicę w domu. I drugą w kuchni.'),
    Z('tad', 'Tadeusz', 'Wrona', 'm', 'archiwista', 'wstep', 174, 66, 'siwe', false, '', 'wąsy', 66, 'Pamięta sprawy, których nikt nie zgłosił.'),
    Z('ine', 'Ines', 'Duarte', 'k', 'prawniczka', 'stempel', 167, 41, 'rude', false, '', '', 77, 'Czyta umowy od końca, bo tam jest najciekawiej.'),
    Z('vik', 'Viktor', 'Sand', 'm', 'zegarmistrz wydziału', 'ostatnia', 169, 61, 'siwe', true, 'beret', '', 88, 'Jedyny człowiek, który lubi ten zegar.')
  ];
  const INNI = [Z('aur', 'Aurelia', 'Stein', 'k', 'dyrektorka', '', 176, 55, 'jasne', true, '', '', 101, 'Podpisuje wszystko. Czyta połowę.'), Z('kos', 'Konstanty', 'Pył', 'm', 'portier', '', 178, 63, 'ciemne', false, 'czapka', 'wąsy', 112, 'Wie, kto o której wyszedł. I z czym.')];
  INNI.push(Z('nor', 'Nora', 'Quist', 'k', 'stażystka', '', 165, 23, 'rude', false, '', '', 123, 'Pyta o wszystko. Zapisuje odpowiedzi.'), Z('ben', 'Benoît', 'Laval', 'm', 'bufetowy', '', 183, 49, 'ciemne', false, 'czapka', 'broda', 134, 'Słyszy więcej niż podsłuch.'),
    Z('ign', 'Ignacy', 'Kulig', 'm', 'informatyk', '', 172, 37, 'jasne', true, '', 'broda', 145, 'Zna wszystkie hasła. Prosi, żeby je zmienić.'), Z('pet', 'Petra', 'Vance', 'k', 'tłumaczka', '', 179, 44, 'siwe', false, 'beret', '', 156, 'Tłumaczy z ośmiu języków. Milczy w każdym.'));
  const WSZYSCY = ZESPOL.concat(INNI), czl = id => WSZYSCY.find(x => x.id === id);
  // co daje talent w kolejnych rozdziałach (to widać na odprawie)
  const TALENTY = {
    tanio: ['', 'Pierwsze trzy badania kosztują o 1 h mniej', 'Pierwsze trzy rozmowy ze świadkami kosztują o 1 h mniej', 'Pierwsze trzy pytania są za darmo', 'Pierwsze trzy meldunki kosztują o 1 h mniej', 'Pierwsze trzy odczyty liter kosztują o 1 h mniej', 'Pierwsze trzy próby trwają o 1 h krócej', 'Pierwsze trzy rozmowy przy kominku kosztują o 1 h mniej', 'Pierwsze trzy głosy z aresztu kosztują o 1 min mniej'],
    lot: ['', '+2 h na start', 'Każdy lot krótszy o 1 h', '+2 h na start', 'Zespoły lecą o 1 h krócej', '+2 h na start', '+2 h na start', '+2 h na start', '+3 min na start'],
    start: ['', '+3 h na start', '+3 h na start', '+3 h na start', 'Wszystkie ataki o 2 h później', '+3 h na start', '+3 h na start', '+3 h na start', '+5 min na start'],
    blad: ['', 'Pierwsza pomyłka nic nie kosztuje', 'Pierwsza pomyłka przy aresztowaniu nic nie kosztuje', 'Pierwsza pomyłka nic nie kosztuje', 'Pierwszy źle przygotowany zespół nie wypada z gry', 'Pierwsza pomyłka nic nie kosztuje', 'Pierwsze złe oskarżenie nic nie kosztuje', 'Pierwsza pomyłka nic nie kosztuje', 'Pierwsza pomyłka nic nie kosztuje'],
    wskaz: ['', 'Raz: odkłada trzy niewinne zdjęcia', 'Raz: wykreśla trzy złe loty', 'Raz: wskazuje dwie osoby, które mówią prawdę', 'Raz: podaje cel najbliższego ataku', 'Raz: odczytuje dwie litery', 'Raz: oczyszcza dwie osoby', 'Raz: podaje godzinę jednej osoby', 'Raz: podaje jedną cyfrę zamka'],
    wstep: ['', 'Dwa ślady zbadane na wejściu', 'Jeden rys zegarmistrza znany od razu', 'Zeznanie stróża od razu na biurku', 'Dwa dodatkowe meldunki na start', 'Trzy litery drugiej kartki na start', 'Jedna osoba oczyszczona na start', 'Trzy podsłuchane zdania na start', 'Dwa głosy z aresztu na start'],
    stempel: ['', ...Array(7).fill('Układ ze sprawcą daje też +3 h w następnym rozdziale'), '+4 min na start'],
    ostatnia: ['', ...Array(3).fill('Gdy zegar dojdzie do zera, cofa go raz o 3 h'), 'Dwa ostatnie ataki o 3 h później', ...Array(3).fill('Gdy zegar dojdzie do zera, cofa go raz o 3 h'), 'Gdy zegar dojdzie do zera, cofa go raz o 4 min']
  };
  // komentarze zespołu: [rozdziały 1–8]
  const KOMENTARZE = {
    hal: ['Karton po butach, rozmiar 41. Butów szkoda.', 'Smar zegarowy pachnie wszędzie tak samo. Drogo.', 'Kto kłamie, ten pije więcej wody. Policzyłam szklanki.', 'Zabrałam sześć szczoteczek do pobrania śladów. I jedną do zębów.', 'Atrament jest jadalny. Nie pytajcie.', 'Możecie mnie sprawdzać. Tylko nie dotykajcie probówek.', 'Na górze woda wrze w 92 stopniach. Herbata będzie słaba.', 'Śruby są czyste. Ktoś wycierał je codziennie.'],
    ott: ['Paczka przyleciała klasą ekonomiczną. To dużo mówi o nadawcy.', 'Zatankowane. Dokąd? Dobrze, zdecydujecie w powietrzu.', 'Hotel ma lądowisko. Na mapie. W rzeczywistości ma kort.', 'Trzy samoloty, sześć miast. Liczyłem dwa razy.', 'Ja czytam tylko przyrządy.', 'Ja byłem w powietrzu. Zapytajcie wieżę.', 'Wiatr boczny, śnieg, brak świateł. Czyli normalnie.', 'Silnik chodzi. Na wszelki wypadek.'],
    mir: ['Listonosz uciekał rowerem. Rozumiem go.', 'Z lotniska do miasta zawsze jest objazd. Zawsze.', 'Goście przyjechali jednym busem. Bus pamięta więcej niż oni.', 'Mogę być wszędzie za kwadrans. Podajcie kwadrans.', 'Szyfr to jak korek: trzeba znaleźć pierwszy samochód.', 'Kto mnie sprawdza, ten jutro idzie pieszo.', 'Serpentyny, lód, letnie opony. Damy radę.', 'Samochód stoi pod drzwiami. Przodem do wyjazdu.'],
    sam: ['Każdy, kto wysyła zegar, chce, żeby ktoś zadzwonił.', 'Zegarmistrz nie ucieka. Zegarmistrz się spieszy.', 'Pytajcie o pogodę. Na pogodzie wszyscy się wykładają.', 'Naukowcy nie chcą ochrony. Chcą dokończyć zdanie.', 'Ktoś, kto pisze godzinami, nie ma z kim pogadać.', 'Rozmawiałem z każdym z nich. Każdy zapytał, czy to o niego chodzi.', 'Dwanaście osób przy stole i nikt nie poda soli.', 'Będę mówił. Wy kręćcie śrubami.'],
    yuk: ['Czternaście zdjęć, dziewięć śladów. To się musi przeciąć w jednym punkcie.', 'Narysowałam trasę. Wygląda jak mój podpis.', 'Kłamstwo ma tę wadę, że musi się gdzieś zmieścić.', 'Sześć na sześć na sześć. Ładna liczba. Zła wiadomość.', 'Najkrótsze słowo jest zawsze najbardziej rozmowne.', 'Sprawdźcie mnie pierwszą. Oszczędzimy czas.', 'Naprzeciw to plus sześć. Reszta to dodawanie.', 'Osiem cyfr, cztery miejsca. Oddychamy.'],
    tad: ['Podobna paczka przyszła w 1987. Też nikt nie potwierdził odbioru.', 'Osiem adresów mam w teczce. Teczka jest w Bernie.', 'W tym hotelu ginęły już łyżeczki. Seriami.', 'Mam akta wszystkich sześciorga. I kota jednego z nich.', 'Taki szyfr widziałem na odwrocie rozkładu jazdy.', 'Zapisuję, kto przegląda akta. Od lat. Nikt nie pytał.', 'Schronisko zamknięto w 2009. Rachunki za prąd płaci do dziś.', 'Wszystko, czego potrzebujecie, już zapisaliście.'],
    ine: ['Nadawca wpisał w deklaracji celnej „prezent”. To się da podważyć.', 'Nakaz obowiązuje w dwunastu krajach. Zegarmistrz o tym wie.', 'Zeznanie bez daty to opowiadanie.', 'Każde z nich podpisało zgodę na ochronę. Małym drukiem.', 'Wiadomość bez podpisu nic nie znaczy. Ta ma podpis.', 'Nie odpowiem na to pytanie i nie uznam, że padło.', 'Mam dwanaście nakazów. Brakuje mi nazwisk.', 'Cokolwiek przetniecie, spiszemy protokół.'],
    vik: ['Chodzi do tyłu, ale równo. Ktoś się postarał.', 'Znam tę rękę. Tak się oliwi tylko w ośmiu miejscach na świecie.', 'O 21 w hotelu biły trzy zegary. Każdy inaczej.', 'Czas atomowy, a ludzie jak z porcelany.', 'Dwadzieścia cztery litery, dwadzieścia cztery godziny. Eleganckie.', 'Noszę zegarek. Wszyscy tu noszą zegarki.', 'Dwunasta zawsze siedzi u góry. To jedyna pewna rzecz.', 'Nie lubię go psuć. Ale zepsujemy.']
  };
  const POCZTOWKI = ['„Widzimy światło w waszym oknie. Zgaście, szkoda prądu”.', '„Połowa czasu minęła. Druga połowa jest krótsza”.', '„Pozdrowienia z góry. Widać stąd wszystkich”.', '„Nie musicie się spieszyć. My się nie spieszymy”.', '„Zegar na waszej ścianie spóźnia się o cztery minuty. Poprawiliśmy”.', '„Dziękujemy za starania. Są częścią planu”.', '„Kawa w waszym automacie jest niedobra. Próbowaliśmy”.', '„Dwanaście minus jeden to nadal wystarczająco dużo”.'];

  // ---- Śruby czerwonego zegara: kolejność poznaje się po jednej karteczce z rozdziałów 1–7 ----------------------------------------------------------
  const SRUBY = [['czerwona', 'czerwoną', 'czerwonej', '#d8433b'], ['niebieska', 'niebieską', 'niebieskiej', '#3f74c9'], ['zielona', 'zieloną', 'zielonej', '#3d9a5b'], ['żółta', 'żółtą', 'żółtej', '#e2b23a'], ['biała', 'białą', 'białej', '#f4efe2'], ['czarna', 'czarną', 'czarnej', '#24221f']].map(([n, b, po, kol]) => ({ n, b, po, kol }));
  const PERM = (n => { const w = [], idz = (l, r) => { if (!r.length) { w.push(l); return; } r.forEach((x, i) => idz(l.concat(x), r.slice(0, i).concat(r.slice(i + 1)))); }; idz([], [...Array(n).keys()]); return w; })(6);
  const MIEJSCA = ['pierwsza', 'druga', 'trzecia', 'czwarta', 'piąta', 'szósta'];
  const faktOk = (f, p) => { const a = p.indexOf(f.a), b = p.indexOf(f.b); return f.typ === 'przed' ? a < b : f.typ === 'zaraz' ? a === b + 1 : f.typ === 'nie' ? a !== f.b : f.typ === 'odstep' ? Math.abs(a - b) === f.d + 1 : a % 2 === f.b; };
  const faktT = f => { const A = SRUBY[f.a], B = SRUBY[f.b]; return f.typ === 'przed' ? `Śruba ${A.n} przed ${B.b}.` : f.typ === 'zaraz' ? `Śruba ${A.n} zaraz po ${B.po}.` : f.typ === 'nie' ? `Śruba ${A.n} nie jest ${MIEJSCA[f.b]}.` : f.typ === 'odstep' ? `Między ${A.b} a ${B.b}: ${f.d} ${KG.odmiana(f.d, 'śruba', 'śruby', 'śrub')}.` : `Śruba ${A.n} wychodzi jako ${f.b ? 'druga, czwarta albo szósta' : 'pierwsza, trzecia albo piąta'}.`; };
  function losujFakty(k) {
    for (;;) {
      const p = wybierz(k, PERM), l = [];
      for (let i = 0; i < 40 && l.length < 7; i++) { const [a, b] = tasuj(k, [0, 1, 2, 3, 4, 5]), pa = p.indexOf(a), pb = p.indexOf(b), typ = wybierz(k, ['przed', 'przed', 'zaraz', 'nie', 'odstep', 'parz']), f = typ === 'przed' ? { typ, a: pa < pb ? a : b, b: pa < pb ? b : a } : typ === 'zaraz' ? (pa === pb + 1 ? { typ, a, b } : null) : typ === 'nie' ? { typ, a, b: (pa + rzut(k, 1, 5)) % 6 } : typ === 'odstep' ? (Math.abs(pa - pb) > 1 ? { typ, a, b, d: Math.abs(pa - pb) - 1 } : null) : { typ, a, b: pa % 2 };
        if (f && !l.some(x => x.typ === f.typ && x.a === f.a && (x.b === f.b || f.typ === 'odstep')) && PERM.filter(q => l.every(x => faktOk(x, q))).some(q => !faktOk(f, q))) l.push(f); }
      if (l.length === 7 && PERM.filter(q => l.every(f => faktOk(f, q))).length === 1) return { p, l: l.map((f, i) => Object.assign(f, { nr: i + 1, t: faktT(f) })) };
    }
  }

  // ---- Wspólne: czas, pomyłki, zapiski ------------------------------------------------------------------------------------------------------------------------------
  const nie = blad => ({ ok: false, blad }), tak = (tekst, x) => Object.assign({ ok: true, tekst }, x);
  const zapisz = (k, t, typ = '', x) => { k.g.r.log.push(Object.assign({ t, typ, z: k.g.r.h }, x)); };
  const wGrze = (k, nr) => !k.wynik && k.g.r.nr === nr && k.g.r.faza === 'gra';
  const jedn = k => (k.nr === 8 ? 'min' : 'h');
  const cena = (k, h) => (k.g.r.tal.tanio > 0 ? Math.max(0, h - 1) : h);
  const plac = (k, h) => { const r = k.g.r, c = cena(k, h); if (r.tal.tanio > 0) r.tal.tanio--; plynie(k, c); return c; };
  function plynie(k, h) {
    const r = k.g.r, przed = r.h; r.h = Math.max(0, r.h - h); r.zuz += przed - r.h;
    if (!r.polowa && r.h <= r.h0 / 2 && r.h > 0) {
      r.polowa = true; const D = k.g.dziennik[k.g.dziennik.length - 1];
      if (D && D.nr === k.nr) { D.jaw = true; if (D.przeciek) { zapisz(k, `Ktoś ich uprzedził. Zegar przeskoczył o ${S.przeciek} h.`, 'przeciek'); r.h = Math.max(0, r.h - S.przeciek); r.zuz += S.przeciek; } else zapisz(k, `Pocztówka bez znaczka: ${wybierz(k, POCZTOWKI)}`, 'poczta'); }
    }
    if (r.nr === 4) ataki(k); if (r.nr === 7) odloty(k); if (r.nr === 8) przeskok(k);
    if (r.h <= 0 && !k.wynik && r.faza === 'gra' && r.nr !== 4) {
      if (r.tal.ostatnia > 0) { r.tal.ostatnia = 0; r.h = r.nr === 8 ? 4 : 3; zapisz(k, `${pelne(czl('vik'))} cofa wskazówkę. Zostało ${r.h} ${jedn(k)}.`, 'dobry'); }
      else KG.porazka(k, PORAZKI[r.nr]);
    }
  }
  const PORAZKI = ['', 'Północ minęła, a nadawca pije kawę piętro niżej. Paczka tyka dalej.', 'Zegarmistrz zdążył zamknąć ósmy warsztat. Zostawił otwarte okno i rachunek za prąd.', 'Goście wymeldowali się o świcie. Każdy z uśmiechem, jeden z cudzym kluczem.', 'Za wiele pustych gabinetów. Dwunasta ma teraz ludzi, którzy znają prawdziwą godzinę.', 'Kartki wróciły do pudełka. Plan wykona się bez czytelników.', 'Północ. Ktoś z wydziału gasi światło, zakłada płaszcz i mówi „do jutra”.', 'Śmigłowce odleciały. Na stole zostało dwanaście filiżanek, jeszcze ciepłych.', 'Dwunaste uderzenie. Na całym świecie jest teraz godzina, którą wybrał ktoś inny.'];
  // pomyłka: kosztuje godziny, chyba że negocjator ją prostuje; osoba = niesłusznie oskarżona
  function pomylka(k, h, kto, tekst) {
    const r = k.g.r; r.bledy++; if (kto) { k.g.niewinni.push({ im: kto.im, na: kto.na, nr: k.nr }); k.g.skargi++; }
    if (r.tal.blad > 0) { r.tal.blad--; zapisz(k, `${tekst} ${pelne(czl('sam'))} wszystko prostuje.`, 'zly'); return { ok: true, traf: false, tekst: tekst + ' Bez straty czasu.' }; }
    zapisz(k, `${tekst} −${h} ${jedn(k)}`, 'zly'); plynie(k, h); return { ok: true, traf: false, tekst: `${tekst} −${h} ${jedn(k)}` };
  }
  function medal(k) { const r = k.g.r, p = r.h / r.h0; return r.bledy === 0 && p >= 0.25 ? 3 : r.bledy === 0 || p >= 0.2 ? 2 : 1; }
  // sprawca znaleziony: zostaje do przybicia stempel
  function mamy(k, tekst, m) { const r = k.g.r; r.medal = m || medal(k); r.faza = 'stempel'; r.fin = tekst; zapisz(k, tekst, 'dobry'); return tak(tekst, { traf: true, koniec: true }); }
  const STEMPLE = {
    areszt: { n: 'Areszt', op: ['numer zegarka znany', '+2 min w finale', 'w finale będzie kłamać'] },
    uklad: { n: 'Układ', op: ['numer zegarka znany', 'zdradzi jedno zdanie o tarczy', 'w finale powie prawdę', 'wyjdzie na wolność'] },
    obserwacja: { n: 'Obserwacja', op: ['+4 h w następnym rozdziale', 'numer zegarka nieznany', 'wróci w rozdziale 7'] }
  };
  function stempluj(k, st) {
    const g = k.g, r = g.r; if (k.wynik || r.faza !== 'stempel' || !STEMPLE[st]) return nie('Nie ma czego stemplować.');
    const h = g.h[k.nr], o = g.tarcza[h - 1]; g.los[h] = st; o.nr = k.nr;
    if (st === 'areszt') g.minuty += 2; if (st === 'uklad' && g.r.ekipa.includes('ine')) g.bonus += 3; if (st === 'obserwacja') g.bonus += 4;
    g.zapas = Math.min(3, Math.floor(r.h / 4)); const D = g.dziennik[g.dziennik.length - 1]; if (D && D.nr === k.nr) D.jaw = true;
    const f = g.fakty[k.nr - 1]; f.jaw = true; if (k.nr === 6 && czl(g.kret) && g.zespol[g.kret]) g.zespol[g.kret].nie = true;
    KG.wygrana(k, r.medal, `${r.fin} ${st === 'areszt' ? `Na kopercie zegarka: numer ${h}.` : st === 'uklad' ? `Podpis pod układem i numer z zegarka: ${h}.` : 'Drzwi zostają uchylone, a za rogiem stoi samochód bez świateł.'}`); return tak('');
  }

  // ---- Początek kampanii i rozdziału ------------------------------------------------------------------------------------------------------------------------------------
  function nowa(k) {
    const F = (k.g = {}, losujFakty(k)), g = k.g, h = tasuj(k, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]).slice(0, 6);
    Object.assign(g, { tarcza: Array(12).fill(null), h: Object.fromEntries(h.map((x, i) => [i + 1, x])), los: {}, zespol: Object.fromEntries(ZESPOL.map(z => [z.id, { zmecz: 0 }])), kret: wybierz(k, WSZYSCY.slice(0, poz(k, S.biuro))).id, dziennik: [], podejrz: WSZYSCY.slice(0, poz(k, S.biuro)).map(z => z.id), naukowcy: [], niewinni: [], skargi: 0, znajomi: [], kolej: F.p, fakty: F.l, zapas: 0, bonus: 0, minuty: 0, final: null, nazwiska: WSZYSCY.map(z => z.na), nrOs: 0, r: null });
  }
  // rozdział pominięty (np. w podglądzie): brakujące osoby i decyzje uzupełnia los, żeby dalsze rozdziały miały z czego korzystać
  function uzupelnij(k) {
    const g = k.g;
    for (let n = 1; n < k.nr; n++) { if (n === 7) { g.tarcza.forEach((o, i) => { if (!o) g.tarcza[i] = i === 11 && g.znajomi[0] ? g.znajomi[0] : osoba(k, g.tarcza.filter(Boolean)); }); for (let i = 1; i < 13; i++) g.los[i] = g.los[i] || 'areszt'; continue; }
      const h = g.h[n]; if (!g.tarcza[h - 1]) g.tarcza[h - 1] = n === 6 ? Object.assign({}, czl(g.kret), { kret: true, nr: 6 }) : Object.assign(osoba(k, g.tarcza.filter(Boolean)), { nr: n }); if (!g.los[h]) g.los[h] = 'areszt';
      if (n === 1 && !g.znajomi.length) for (let i = 0; i < 5; i++) g.znajomi.push(Object.assign(osoba(k, g.tarcza.concat(g.znajomi).filter(Boolean)), { nr: 1 }));
      if (n === 4 && !g.naukowcy.length) for (let i = 0; i < 6; i++) { const o = osoba(k, []); g.naukowcy.push({ im: o.im, na: o.na, pl: o.pl, nauka: i, ok: i < 4 }); }
      g.fakty[n - 1].jaw = true; }
  }
  function zacznij(k) { uzupelnij(k); for (const z of Object.values(k.g.zespol)) z.zmecz = Math.max(0, z.zmecz - 1); k.g.r = { nr: k.nr, faza: 'odprawa', h: 0, h0: 0, zuz: 0, bledy: 0, ekipa: [], tal: {}, log: [], skargi: Math.min(2, k.g.skargi) }; k.g.skargi = 0; }
  const wolni = k => ZESPOL.filter(z => !k.g.zespol[z.id].zmecz && !k.g.zespol[z.id].nie).map(z => z.id);
  function odprawa(k, l) {
    const g = k.g, r = g.r; if (k.wynik || r.faza !== 'odprawa') return nie('Odprawa już była.');
    if (!Array.isArray(l) || l.length !== 2 || l[0] === l[1] || l.some(id => !wolni(k).includes(id))) return nie('Wybierz dwie wypoczęte osoby.');
    r.ekipa = l.slice(); l.forEach(id => { g.zespol[id].zmecz = 2; const t = czl(id).tal; r.tal[t] = { tanio: 3, blad: 1, wskaz: 1, ostatnia: 1 }[t] || 1; });
    const zap = g.zapas + g.bonus; r.dodatki = { zapas: g.zapas, bonus: g.bonus, skargi: r.skargi }; g.zapas = 0; g.bonus = 0;
    r.plus = zap - r.skargi + (r.tal.start ? (k.nr === 8 ? 5 : 3) : 0) + (r.tal.lot && k.nr !== 2 && k.nr !== 4 ? (k.nr === 8 ? 3 : 2) : 0) + (k.nr === 8 && r.tal.stempel ? 4 : 0);
    if (S.godziny[k.nr]) r.h = r.h0 = poz(k, S.godziny[k.nr]) + r.plus;
    r.faza = 'gra'; if (k.nr < 6) krag(k); ROZDZIALY[k.nr].start(k);
    l.forEach(id => zapisz(k, `${czl(id).im}: „${KOMENTARZE[id][k.nr - 1]}”`, 'zespol', { kto: id })); return tak('');
  }
  // kto wiedział o sprawie: wybrana dwójka i kilka osób z biura; przeciek zdarza się tylko wtedy, gdy w kręgu jest kret
  function krag(k) {
    const g = k.g, l = g.r.ekipa.concat(tasuj(k, WSZYSCY.slice(0, poz(k, S.biuro)).map(z => z.id).filter(id => !g.r.ekipa.includes(id))).slice(0, poz(k, S.krag))), cz = g.podejrz.filter(id => l.includes(id)), prz = l.includes(g.kret) && cz.length >= poz(k, S.reszta6) && szansa(k, 0.6);
    if (prz) g.podejrz = cz; g.dziennik.push({ nr: k.nr, krag: l, przeciek: prz, jaw: false });
  }
  function podpowiedz(k) { const r = k.g.r; if (k.wynik || r.faza !== 'gra' || !r.tal.wskaz) return nie('Nikt nie ma teraz podpowiedzi.'); const t = ROZDZIALY[k.nr].wskaz(k); if (!t) return nie('Teraz nic nowego nie da się podpowiedzieć.'); r.tal.wskaz = 0; zapisz(k, `Yuki: „${t}”`, 'zespol', { kto: 'yuk' }); return tak(t); }
  // zapiski ołówkiem (np. przypuszczenie przy krześle albo skreślone miasto): same nic nie znaczą dla zasad
  function notuj(k, co, w) { const r = k.g.r; r.olowek = r.olowek || {}; if (w === null || w === undefined || r.olowek[co] === w) delete r.olowek[co]; else r.olowek[co] = w; return tak(''); }
  // które zbadane ślady nie zgadzają się z osobą (na poziomie łatwym zdjęcia oznaczają się same)
  const nieGra = (k, o) => { const r = k.g.r, l = r.nr === 1 ? (r.et === 1 ? r.slady : r.zezn) : r.rysy, c = r.nr === 1 ? cechy1(k, o) : {}; return l.filter(s => s.jaw && !(s.ukr && !c[s.ukr]) && !s.ok.includes(o.id)).length; };
  // znajomi z rozdziałów 1–3 wrócą na Górze
  const poznaj = (k, l) => { k.g.znajomi.push(...l.map(o => Object.assign({}, o, { nr: k.nr }))); };
  const sprawca = (k, ust) => { const g = k.g, o = osoba(k, g.tarcza.filter(Boolean).concat(g.znajomi), ust); g.tarcza[g.h[k.nr] - 1] = o; return o; };
  const ROZDZIALY = {};

  // ==== 1. PACZKA: ślady na paczce → cechy na zdjęciach. Najpierw kurier, potem nadawca =====================================================================
  const SLADY = [['stempel', 'Stempel pocztowy', 1, 0.45], ['kamera1', 'Kamera na poczcie', 1, 0.5], ['kamera2', 'Kamera na schodach', 1, 0.5], ['polka', 'Wysokość nalepki', 2, 0.5], ['but', 'Odcisk buta', 3, 0.3], ['wlos', 'Włos pod taśmą', 2, 0.35], ['wezel', 'Węzeł na sznurku', 2, 0.35], ['pismo', 'Charakter pisma', 1, 0.6], ['zapach', 'Zapach papieru', 1, 0.6]];
  const ZEZNANIA1 = [['wiek', 'Pytanie o wiek', 1, 0.5], ['wzrost', 'Pytanie o wzrost', 1, 0.5], ['nazwisko', 'Lista gości', 2, 0.5], ['skad', 'Rozkład lotów', 1, 0.6], ['wlosy', 'Pytanie o włosy', 2, 0.5], ['stol', 'Rachunek z kawiarni', 1, 0.6], ['glowa', 'Garderoba', 1, 0.6], ['rozmowa', 'Temat rozmowy', 3, 0.35]];
  const lub = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' albo ' + l[l.length - 1]);
  function progWzrostu(os, c, pole, kroki) { let naj = null; for (const x of kroki) { const w = os.filter(o => (o[pole] > x) === (c[pole] > x)).length / os.length, d = Math.abs(w - 0.5); if (!naj || d < naj.d) naj = { x, d }; } return naj.x; }
  function slad1(k, id, c, os, kur) {
    const okz = f => os.filter(f).map(o => o.id);
    if (id === 'stempel') { const m = tasuj(k, PRZYLOTY.filter(x => x !== c.skad)).slice(0, 1).concat(c.skad).sort(); return { t: `Nadano tuż po dwóch lądowaniach: ${m.join(', ')}.`, ok: okz(o => m.includes(o.skad)) }; }
    if (id === 'kamera1') return { t: c.ok ? 'Osoba w okularach.' : 'Osoba bez okularów.', ok: okz(o => o.ok === c.ok) };
    if (id === 'kamera2') return { t: c.nk ? 'Osoba w nakryciu głowy.' : 'Osoba z gołą głową.', ok: okz(o => !!o.nk === !!c.nk) };
    if (id === 'polka' || id === 'wzrost') { if (id === 'wzrost') return { t: `„${c.wz > kur.wz ? 'Ktoś wyższy ode mnie' : 'Ktoś niższy ode mnie'}. Ja mam ${kur.wz} cm”.`, ok: okz(o => (o.wz > kur.wz) === (c.wz > kur.wz)) }; const x = progWzrostu(os, c, 'wz', [165, 170, 175, 180, 185]); return { t: `Wzrost: ${c.wz > x ? 'ponad' : 'najwyżej'} ${x} cm.`, ok: okz(o => (o.wz > x) === (c.wz > x)) }; }
    if (id === 'but') { const a = c.wz - rzut(k, 1, 8), b = a + 9; return { t: `Wzrost: od ${a} do ${b} cm.`, ok: okz(o => o.wz >= a && o.wz <= b) }; }
    if (id === 'wlos') return { t: `Włosy: ${c.wl}.`, ok: okz(o => o.wl === c.wl) };
    if (id === 'wezel' || id === 'rozmowa') { const z = tasuj(k, ZAWODY.map((x, i) => i).filter(i => i !== c.zw)).slice(0, id === 'wezel' ? 3 : 4).concat(c.zw).sort((a, b) => a - b); return { t: `${id === 'wezel' ? 'Ten węzeł zna' : 'O szczegółach mówił'}: ${lub(z.map(i => ZAWODY[i][0]))}.`, ok: okz(o => z.includes(o.zw)) }; }
    if (id === 'pismo') return { t: c.reka === 'lewa' ? 'Litery rozmazane od lewej: leworęczność.' : 'Czysty brzeg liter: praworęczność.', ok: okz(o => o.reka === c.reka), ukr: 'reka' };
    if (id === 'zapach' || id === 'stol') return { t: `${id === 'zapach' ? 'Papier pachnie. Nawyk' : 'Na rachunku. Nawyk'}: ${c.nawyk}.`, ok: okz(o => o.nawyk === c.nawyk), ukr: 'nawyk' };
    if (id === 'wiek') return { t: `„${c.wiek > kur.wiek ? 'Starsza osoba ode mnie' : c.wiek < kur.wiek ? 'Młodsza osoba ode mnie' : 'Mój rocznik'}. Ja mam ${kur.wiek} ${KG.odmiana(kur.wiek, 'rok', 'lata', 'lat')}”.`, ok: okz(o => Math.sign(o.wiek - kur.wiek) === Math.sign(c.wiek - kur.wiek)) };
    if (id === 'nazwisko') { const f = o => o.na.localeCompare('M', 'pl') < 0; return { t: `Nazwisko zaczyna się na literę ${f(c) ? 'od A do Ł' : 'od M do Ż'}.`, ok: okz(o => f(o) === f(c)) }; }
    if (id === 'skad') { const m = tasuj(k, PRZYLOTY.filter(x => x !== c.skad)).slice(0, 2).sort(); return { t: `Lot na pewno nie z tych miast: ${m.join(', ')}.`, ok: okz(o => !m.includes(o.skad)) }; }
    if (id === 'wlosy') { const m = tasuj(k, WLOSY.filter(x => x !== c.wl)).slice(0, 2).sort(); return { t: `„Włosy? Nie ${m[0]}. I nie ${m[1]}”.`, ok: okz(o => !m.includes(o.wl)) }; }
    return { t: c.nk ? 'W szatni zostawiono nakrycie głowy.' : 'W szatni nie zostawiono nic na głowę.', ok: okz(o => !!o.nk === !!c.nk) };
  }
  const przeciecie = l => l.reduce((a, s) => a.filter(x => s.ok.includes(x)), l[0].ok);
  ROZDZIALY[1] = {
    start(k) {
      const g = k.g, r = g.r, n = poz(k, S.osoby1);
      for (;;) {
        const zaj = [], q = osoba(k, zaj), c = osoba(k, zaj), os = [q, c]; while (os.length < n) os.push(osoba(k, zaj));
        const sl = SLADY.map(([id, nz, h]) => Object.assign({ id, n: nz, h, jaw: false }, slad1(k, id, q, os))), ze = tasuj(k, ZEZNANIA1).slice(0, 6).map(([id, nz, h]) => Object.assign({ id, n: nz, h, jaw: false }, slad1(k, id, c, os, q)));
        const p1 = przeciecie(sl), p2 = przeciecie(ze).filter(x => x !== q.id);
        if (p1.length !== 1 || p2.length !== 1 || sl.concat(ze).some(s => s.ok.length < 2) || przeciecie(sl.slice(0, 3)).length < 2) continue;
        const jeden = (l, bez) => najtansze(l.filter(s => !s.ukr), w => w.length && przeciecie(w).filter(x => x !== bez).length === 1); if (jeden(sl) + jeden(ze, q.id) > r.h - 2) continue;   // zawsze da się dojść do celu samymi śladami, bez zgadywania
        r.os = tasuj(k, os); r.kurier = q.id; r.nadawca = c.id; r.slady = sl; r.zezn = ze; g.tarcza[g.h[1] - 1] = c; break;
      }
      Object.assign(r, { et: 1, obs: [], jad: false, rec: false, skres: [] }); if (r.tal.wstep) r.slady.slice().sort((a, b) => a.h - b.h).slice(0, 2).forEach(s => { s.jaw = true; zapisz(k, `${s.n}: ${s.t}`, 'slad', { s: s.id }); });
    },
    cele: k => { const r = k.g.r; return [{ t: 'Znajdź kuriera, który przyniósł paczkę', jest: r.et > 1 ? 1 : 0, cel: 1, ok: r.et > 1, tekst: r.et > 1 ? 'mamy' : 'nieznany' }, { t: 'Znajdź osobę, która ją nadała', jest: r.faza === 'stempel' ? 1 : 0, cel: 1, ok: r.faza === 'stempel', tekst: r.faza === 'stempel' ? 'mamy' : 'nieznana' }]; },
    wskaz(k) { const r = k.g.r, w = r.et === 1 ? r.kurier : r.nadawca, l = tasuj(k, r.os.filter(o => o.id !== w && !r.skres.includes(o.id) && !(r.et === 2 && o.id === r.kurier))).slice(0, 3); if (!l.length) return ''; r.skres.push(...l.map(o => o.id)); return `Odłóżcie te zdjęcia: ${l.map(pelne).join(', ')}.`; },
    bot(k) {
      const r = k.g.r;
      while (wGrze(k, 1)) {
        const C = kand1(k), l = (r.et === 1 ? r.slady : r.zezn).filter(s => !s.jaw), sila = id => (SLADY.concat(ZEZNANIA1).find(s => s[0] === id) || [])[3], ukr = r.et === 1 ? r.slady.concat() : r.zezn, trzeba = ukr.some(s => s.jaw && s.ukr === 'nawyk') && !r.jad, trzebaR = ukr.some(s => s.jaw && s.ukr === 'reka') && !r.rec;
        if (C.length === 1 || r.h <= 1) { oskarz1(k, wybierz(k, C).id); continue; }
        if (r.tal.wskaz && C.length > 3) { podpowiedz(k); continue; }
        const op = []; if (trzeba || trzebaR) { const nzn = C.filter(o => !r.obs.includes(o.id)); if (nzn.length) op.push([0.5 * nzn.length > 3 ? 0.45 : 0.6, 1, () => obserwuj(k, nzn[0].id)]); if (trzeba && nzn.length > 3) op.push([0.35, 3, () => jadalnia(k, 'nawyk')]); if (trzebaR && nzn.length > 2) op.push([0.5, 2, () => jadalnia(k, 'reka')]); }
        l.forEach(s => op.push([sila(s.id), s.h, () => badaj(k, s.id)])); if (op.length && op[0] && (trzeba || trzebaR) && C.filter(o => !r.obs.includes(o.id)).length) op[0][0] = 1 - 0.7 / C.length;
        if (!op.length || (C.length === 2 && Math.min(...op.map(o => o[1])) >= 3)) { oskarz1(k, wybierz(k, C).id); continue; }
        op.sort((a, b) => Math.log(a[0]) / Math.max(0.5, cena(k, a[1])) - Math.log(b[0]) / Math.max(0.5, cena(k, b[1]))); op[0][2]();
      }
    }
  };
  // co widać na zdjęciu: ręka i nawyk dopiero po obserwacji
  const cechy1 = (k, o) => { const r = k.g.r, z = r.obs.includes(o.id); return { reka: z || r.rec ? o.reka : '', nawyk: z || r.jad ? o.nawyk : '' }; };
  function kand1(k) { const r = k.g.r, l = (r.et === 1 ? r.slady : r.zezn).filter(s => s.jaw); return r.os.filter(o => !r.skres.includes(o.id) && !(r.et === 2 && o.id === r.kurier) && l.every(s => (s.ukr && !cechy1(k, o)[s.ukr]) || s.ok.includes(o.id))); }
  function badaj(k, id) { const r = k.g.r; if (!wGrze(k, 1)) return nie('Teraz nie można.'); const s = (r.et === 1 ? r.slady : r.zezn).find(x => x.id === id); if (!s || s.jaw) return nie('To już zbadane.'); s.jaw = true; zapisz(k, `${s.n}: ${s.t}`, 'slad', { s: id }); plac(k, s.h); return tak(`${s.n}: ${s.t}`); }
  function obserwuj(k, id) { const r = k.g.r, o = wGrze(k, 1) && r.os.find(x => x.id === id); if (!o || r.obs.includes(id) || (r.jad && r.rec)) return nie('Nic nowego tu nie widać.'); r.obs.push(id); zapisz(k, `${pelne(o)}: ręka ${o.reka}, nawyk: ${o.nawyk}.`); plynie(k, 1); return tak(`${pelne(o)}: ręka ${o.reka}, ${o.nawyk}.`); }
  function jadalnia(k, co) { const r = k.g.r, p = co === 'nawyk' ? 'jad' : 'rec'; if (!wGrze(k, 1) || r[p]) return nie('To już wiadomo.'); r[p] = true; const t = co === 'nawyk' ? 'Kelner z jadalni opisał nawyki wszystkich.' : 'Księga meldunkowa: widać, kto pisze lewą ręką.'; zapisz(k, t); plynie(k, co === 'nawyk' ? 3 : 2); return tak(t); }
  function odloz(k, id) { const l = k.g.r.skres; if (!l) return nie(''); const i = l.indexOf(id); if (i < 0) l.push(id); else l.splice(i, 1); return tak(''); }
  function oskarz1(k, id) {
    const r = k.g.r, o = wGrze(k, 1) && r.os.find(x => x.id === id); if (!o) return nie('Teraz nie można.'); if (r.et === 2 && id === r.kurier) return nie('Kurier już siedzi w pokoju obok.');
    if (id !== (r.et === 1 ? r.kurier : r.nadawca)) { if (!r.skres.includes(id)) r.skres.push(id); return pomylka(k, S.pomylka[1], o, `${pelne(o)} ma alibi i dobrą pamięć.`); }
    if (r.et === 1) { r.et = 2; r.skres = [id]; zapisz(k, `Kurier: ${pelne(o)}. Zaczyna mówić, ale tylko o co drugiej rzeczy.`, 'dobry'); return tak('Mamy kuriera. Teraz: kto dał mu paczkę?', { traf: true }); }
    poznaj(k, tasuj(k, r.os.filter(x => x.id !== r.kurier && x.id !== r.nadawca)).slice(0, 4)); return mamy(k, `Paczkę nadał${pl(o, '', 'a')} ${pelne(o)}.`);
  }

  // ==== 2. OSIEM ADRESÓW: pościg po mapie lotów =========================================================================================================
  // [id, nazwa, szer., dł., kontynent, nad morzem, stolica, ruch lewostronny, metro, strefa w grudniu]
  const MIASTA = [['LON', 'Londyn', 51.5, -0.1, 0, 0, 1, 1, 1, 0], ['REY', 'Reykjavik', 64.1, -21.9, 0, 1, 1, 0, 0, 0], ['OSL', 'Oslo', 59.9, 10.7, 0, 1, 1, 0, 1, 1], ['NEA', 'Neapol', 40.8, 14.3, 0, 1, 0, 0, 1, 1], ['WIE', 'Wiedeń', 48.2, 16.4, 0, 0, 1, 0, 1, 1], ['PRA', 'Praga', 50.1, 14.4, 0, 0, 1, 0, 1, 1], ['ZUR', 'Zurych', 47.4, 8.5, 0, 0, 0, 0, 0, 1], ['BAR', 'Barcelona', 41.4, 2.2, 0, 1, 0, 0, 1, 1],
    ['KAI', 'Kair', 30, 31.2, 1, 0, 1, 0, 1, 2], ['NAI', 'Nairobi', -1.3, 36.8, 1, 0, 1, 1, 0, 3], ['DUR', 'Durban', -29.9, 31, 1, 1, 0, 1, 0, 2], ['DAK', 'Dakar', 14.7, -17.5, 1, 1, 1, 0, 0, 0],
    ['NYC', 'Nowy Jork', 40.7, -74, 2, 1, 0, 0, 1, -5], ['MTL', 'Montreal', 45.5, -73.6, 2, 0, 0, 0, 1, -5], ['HAW', 'Hawana', 23.1, -82.4, 2, 1, 1, 0, 0, -5], ['MEX', 'Meksyk', 19.4, -99.1, 2, 0, 1, 0, 1, -6],
    ['LIM', 'Lima', -12, -77, 3, 1, 1, 0, 1, -5], ['SAO', 'São Paulo', -23.5, -46.6, 3, 0, 0, 0, 1, -3], ['RIO', 'Rio de Janeiro', -22.9, -43.2, 3, 1, 0, 0, 1, -3], ['SAN', 'Santiago', -33.4, -70.6, 3, 0, 1, 0, 1, -3],
    ['TOK', 'Tokio', 35.7, 139.7, 4, 1, 1, 1, 1, 9], ['SEU', 'Seul', 37.6, 127, 4, 0, 1, 0, 1, 9], ['DEL', 'Delhi', 28.6, 77.2, 4, 0, 1, 1, 1, 5.5], ['BOM', 'Mumbaj', 19, 72.8, 4, 1, 0, 1, 1, 5.5], ['SIN', 'Singapur', 1.3, 103.8, 4, 1, 1, 1, 1, 8], ['ULA', 'Ułan Bator', 47.9, 106.9, 4, 0, 1, 0, 0, 8], ['DUB', 'Dubaj', 25.2, 55.3, 4, 1, 0, 0, 1, 4],
    ['SYD', 'Sydney', -33.9, 151.2, 5, 1, 0, 1, 1, 11], ['AUC', 'Auckland', -36.8, 174.8, 5, 1, 0, 1, 0, 13]].map(([id, n, la, lo, ko, mo, st, le, me, gmt]) => ({ id, n, la, lo, ko, mo, st, le, me, gmt }));
  const KONT = ['Europa', 'Afryka', 'Ameryka Północna', 'Ameryka Południowa', 'Azja', 'Australia i Oceania'], M = Object.fromEntries(MIASTA.map(m => [m.id, m]));
  const km = (a, b) => { const p = Math.PI / 180, x = Math.sin((b.la - a.la) * p / 2) ** 2 + Math.cos(a.la * p) * Math.cos(b.la * p) * Math.sin((b.lo - a.lo) * p / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  const LOT = Object.fromEntries(MIASTA.map(a => [a.id, Object.fromEntries(MIASTA.map(b => [b.id, a === b ? 0 : Math.min(6, 1 + Math.ceil(km(a, b) / 3500))]))]));
  const lotH = (k, a, b) => Math.max(1, LOT[a][b] - (k.g.r.tal.lot ? 1 : 0));
  const ZWYCZAJE = [['kont', 'Nigdy nie ląduje dwa razy z rzędu na tym samym kontynencie.', (a, b) => a.ko !== b.ko], ['stol', 'Po stolicy zawsze zwykłe miasto, po zwykłym mieście zawsze stolica.', (a, b) => a.st !== b.st], ['morze', 'Po mieście nad morzem zawsze miasto w głębi lądu, i na odwrót.', (a, b) => a.mo !== b.mo]];
  const zwyczaj = (r, a, b) => ZWYCZAJE.find(z => z[0] === r.zwyczaj)[2](M[a], M[b]);
  const SWIADKOWIE = ['Kasjerka lotów', 'Portier nocny', 'Taksówkarz', 'Kwiaciarka', 'Kelner', 'Pucybut', 'Recepcjonistka', 'Sprzedawca map', 'Celniczka', 'Fryzjer', 'Kioskarz', 'Bagażowy'];
  const CZESCI = ['sprężyna napędowa', 'koło wychwytowe', 'balans', 'kotwica', 'wskazówka minutowa', 'bęben', 'tarcza bez cyfr', 'klucz do nakręcania'];
  const TROPY = {
    morze: [1, (c, t) => ({ t: t.mo ? 'Pytał o wiatr od morza.' : 'Cieszył się, że nie będzie słychać mew.', f: x => x.mo === t.mo })],
    stolica: [1, (c, t) => ({ t: t.st ? 'Miał w ręku plan stolicy.' : 'Mówił, że stolice go męczą.', f: x => x.st === t.st })],
    lewo: [1, (c, t) => ({ t: t.le ? 'Ćwiczył jazdę lewą stroną.' : 'Tam jeździ się prawą stroną, to sprawdził.', f: x => x.le === t.le })],
    metro: [1, (c, t) => ({ t: t.me ? 'Kupił z góry bilet na metro.' : 'Narzekał, że tam nie ma metra.', f: x => x.me === t.me })],
    polk: [1, (c, t) => ({ t: t.la > 0 ? 'Zabrał szalik: tam teraz zima.' : 'Zabrał krem do opalania: tam teraz lato.', f: x => (x.la > 0) === (t.la > 0) })],
    znak: [1, (c, t) => ({ t: t.gmt > c.gmt ? 'Przestawił zegarek do przodu.' : t.gmt < c.gmt ? 'Cofnął zegarek.' : 'Nie ruszał zegarka: ta sama godzina.', f: x => Math.sign(x.gmt - c.gmt) === Math.sign(t.gmt - c.gmt) })],
    kont: [2, (c, t) => ({ t: `Zamówił książkę „${KONT[t.ko]} dla niecierpliwych”.`, f: x => x.ko === t.ko })],
    litery: [2, (c, t) => { const d = x => x.n.replace(/ /g, '').length; return { t: `Wpisywał nazwę do formularza: ${d(t)} ${KG.odmiana(d(t), 'litera', 'litery', 'liter')}.`, f: x => d(x) === d(t) }; }],
    czas: [2, (c, t) => { const d = LOT[c.id][t.id]; return { t: `Bilet na lot, który trwa ${d} h.`, f: x => LOT[c.id][x.id] === d }; }],
    strefa: [3, (c, t) => { const d = t.gmt - c.gmt; return { t: d ? `Przestawił zegarek o ${L(Math.abs(d), 1)} h do ${d > 0 ? 'przodu' : 'tyłu'}.` : 'Zegarka nie ruszał: ta sama strefa.', f: x => x.gmt - c.gmt === d }; }]
  };
  const RYSY = [['akcent', 2], ['wiek', 1], ['wzrost', 1], ['okulary', 1], ['wlosy', 2], ['glowa', 1]];
  function rys2(k, id, c, os) {
    const okz = f => os.filter(f).map(o => o.id);
    if (id === 'akcent') { const l = [...new Set(os.map(o => o.kr))].filter(x => x !== c.kr), z = tasuj(k, l).slice(0, 2).concat(c.kr); return { t: `Akcent: ${lub(z.map(i => KRAJE[i].ak).sort())}.`, ok: okz(o => z.includes(o.kr)) }; }
    if (id === 'wiek') { const x = progWzrostu(os, c, 'wiek', [35, 40, 45, 50, 55, 60]); return { t: `Wiek: ${c.wiek > x ? 'ponad' : 'najwyżej'} ${x} lat.`, ok: okz(o => (o.wiek > x) === (c.wiek > x)) }; }
    if (id === 'wzrost') { const x = progWzrostu(os, c, 'wz', [165, 170, 175, 180, 185]); return { t: `Wzrost: ${c.wz > x ? 'ponad' : 'najwyżej'} ${x} cm.`, ok: okz(o => (o.wz > x) === (c.wz > x)) }; }
    if (id === 'okulary') return { t: c.ok ? 'Nosi okulary.' : 'Bez okularów.', ok: okz(o => o.ok === c.ok) };
    if (id === 'wlosy') return { t: `Włosy ${c.wl}.`, ok: okz(o => o.wl === c.wl) };
    return { t: c.nk ? 'Nie zdejmuje nakrycia głowy.' : 'Chodzi z gołą głową.', ok: okz(o => !!o.nk === !!c.nk) };
  }
  const podzbiory = n => [...Array(1 << n).keys()], najtansze = (l, dobry) => Math.min(...podzbiory(l.length).filter(m => dobry(l.filter((x, i) => m >> i & 1))).map(m => l.reduce((a, x, i) => a + (m >> i & 1 ? x.h : 0), 0)));
  // dokąd mógł polecieć z i-tego adresu: loty z tablicy, bez odwiedzonych, zgodnie ze zwyczajem; znane = tylko odkryte wskazówki
  const dokad = (r, i, tropy) => r.loty[r.trasa[i]].filter(x => !r.trasa.slice(0, i + 1).includes(x) && zwyczaj(r, r.trasa[i], x) && tropy.every(s => s.ok.includes(x)));
  ROZDZIALY[2] = {
    start(k) {
      const r = k.g.r;
      dalej: for (;;) {
        r.zwyczaj = wybierz(k, ZWYCZAJE)[0]; const tr = [wybierz(k, MIASTA).id];
        while (tr.length < 8) { const l = MIASTA.filter(m => !tr.includes(m.id) && zwyczaj(r, tr[tr.length - 1], m.id)); if (!l.length) continue dalej; const p = tr[tr.length - 1]; tr.push(KG.zWag(k, l.map(m => [m.id, 1 / LOT[p][m.id] ** 1.5]))); }
        const lo = Object.fromEntries(MIASTA.map(m => [m.id, []])), dod = (a, b) => { if (a !== b && !lo[a].includes(b)) { lo[a].push(b); lo[b].push(a); } };
        for (const m of MIASTA) { const l = MIASTA.filter(x => x !== m).sort((a, b) => km(m, a) - km(m, b)); l.slice(0, 2).forEach(x => dod(m.id, x.id)); tasuj(k, l.slice(2, 14)).slice(0, 2).forEach(x => dod(m.id, x.id)); }
        for (let i = 0; i < 7; i++) { dod(tr[i], tr[i + 1]); if (i < 6 && szansa(k, 0.5)) dod(tr[i], tr[i + 2]); while (lo[tr[i]].filter(x => zwyczaj(r, tr[i], x) && !tr.slice(0, i).includes(x)).length < 5) { const l = MIASTA.filter(x => x.id !== tr[i] && !lo[tr[i]].includes(x.id) && zwyczaj(r, tr[i], x.id)); if (!l.length) break; dod(tr[i], wybierz(k, l).id); } }
        for (const a in lo) lo[a].sort((x, y) => LOT[a][x] - LOT[a][y]);
        r.trasa = tr; r.loty = lo; r.swiad = [];
        for (let i = 0; i < 7; i++) {
          const c = M[tr[i]], t = M[tr[i + 1]]; let ok = false;
          for (let p = 0; p < 60 && !ok; p++) {
            const l = tasuj(k, Object.keys(TROPY)).slice(0, 3).map(id => { const [h, f] = TROPY[id], w = f(c, t); return { id, h, t: w.t, ok: MIASTA.filter(w.f).map(m => m.id), jaw: false }; });
            if (dokad(r, i, l).length !== 1 || l.some(s => dokad(r, i, [s]).length === dokad(r, i, []).length) || (p < 40 && l.some(s => s.h < 3 && dokad(r, i, [s]).length === 1))) continue; ok = true; r.swiad.push(l.sort((a, b) => a.h - b.h));
          }
          if (!ok) continue dalej;
          if (i < 6 && i % 2 === 1) { const id = wybierz(k, ['kont', 'morze', 'polk', 'stolica']), w = TROPY[id][1](c, M[tr[i + 2]]); r.swiad[i].push({ id, h: 1, t: w.t, ok: MIASTA.filter(w.f).map(m => m.id), jaw: false, dal: true }); }
        }
        const zaj = [], c = osoba(k, zaj), os = [c].concat(osoby(k, 7, zaj)), rysy = tasuj(k, RYSY).slice(0, 5).map(([id, h], i) => Object.assign({ id, h, i: [0, 1, 3, 4, 6][i], jaw: false }, rys2(k, id, c, os)));
        if (przeciecie(rysy).length !== 1 || rysy.some(s => s.ok.length < 2)) continue;
        const naz = tasuj(k, SWIADKOWIE); let q = 0; r.swiad.forEach(l => l.forEach(s => { s.n = naz[q++ % naz.length]; })); rysy.forEach(s => { s.n = naz[q++ % naz.length]; });
        r.os = tasuj(k, os); r.cel = c.id; r.rysy = rysy; k.g.tarcza[k.g.h[2] - 1] = c;
        r.par = tr.slice(1).reduce((a, x, i) => a + LOT[tr[i]][x], 0) + r.swiad.reduce((a, l, i) => a + najtansze(l.filter(s => !s.dal), w => dokad(r, i, w).length === 1), 0) + najtansze(rysy, w => w.length && przeciecie(w).length === 1); break;
      }
      r.h = r.h0 = Math.max(r.par + 2, Math.ceil(r.par * poz(k, S.poscig)) + 1 + r.plus); Object.assign(r, { gdzie: r.trasa[0], droga: [r.trasa[0]], trop: 0, skres: [], zle: [], czesci: tasuj(k, CZESCI) });
      zapisz(k, `Zwyczaj zegarmistrza: ${ZWYCZAJE.find(z => z[0] === r.zwyczaj)[1]}`, 'slad'); if (r.tal.wstep) { const s = r.rysy[0]; s.jaw = true; zapisz(k, `Z archiwum. ${s.t}`, 'rys'); }
    },
    cele: k => { const r = k.g.r, n = r.faza === 'odprawa' ? 1 : r.trop + 1; return [{ t: 'Dotrzyj do ósmego adresu', jest: n, cel: 8, ok: n >= 8 }, { t: 'Aresztuj właściwą osobę', jest: r.faza === 'stempel' ? 1 : 0, cel: 1, ok: r.faza === 'stempel', tekst: r.faza === 'stempel' ? 'mamy' : 'nieznana' }]; },
    wskaz(k) { const r = k.g.r, i = r.trasa.indexOf(r.gdzie); if (i < 0 || i > 6) return ''; const l = tasuj(k, dokad(r, i, r.swiad[i].filter(s => s.jaw && !s.dal)).filter(x => x !== r.trasa[i + 1] && !r.zle.includes(r.gdzie + x))).slice(0, 3); if (!l.length) return ''; r.zle.push(...l.map(x => r.gdzie + x)); return `Na pewno nie: ${l.map(x => M[x].n).join(', ')}.`; },
    bot(k) {
      const r = k.g.r;
      while (wGrze(k, 2)) {
        const i = r.trasa.indexOf(r.gdzie);
        if (i < 0) { lec(k, r.droga[r.droga.length - 2]); continue; }
        const nr = r.rysy.find(s => !s.jaw && s.i === i), C = r.os.filter(o => !r.skres.includes(o.id) && r.rysy.every(s => !s.jaw || s.ok.includes(o.id)));
        if (i === 7) { aresztuj(k, wybierz(k, C).id); continue; }
        if (nr && C.length > 1) { rys(k, nr.id); continue; }
        const zn = r.swiad[i].filter(s => s.jaw && !s.dal).concat(i ? r.swiad[i - 1].filter(s => s.jaw && s.dal) : []), O = dokad(r, i, zn).filter(x => !r.droga.includes(x) && !r.zle.includes(r.gdzie + x)), l = r.swiad[i].filter(s => !s.jaw && !s.dal);
        if (O.length === 1 || !l.length) { lec(k, wybierz(k, O)); continue; }
        if (r.tal.wskaz && O.length > 3) { podpowiedz(k); continue; }
        if (O.length === 2 && l[0].h >= 3 && LOT[r.gdzie][O[0]] + LOT[r.gdzie][O[1]] <= 4 && r.h > 12) { lec(k, O[0]); continue; }
        swiadek(k, l[0].id, l[0].dal);
      }
    }
  };
  function swiadek(k, id, dal) { const r = k.g.r, i = wGrze(k, 2) ? r.trasa.indexOf(r.gdzie) : -1, s = i >= 0 && i < 7 && r.swiad[i].find(x => x.id === id && !!x.dal === !!dal); if (!s || s.jaw) return nie('Ten świadek nic więcej nie powie.'); s.jaw = true; zapisz(k, `${M[r.gdzie].n}, ${s.dal ? 'o następnym przystanku' : 'o najbliższym locie'}: ${s.t}`, s.dal ? 'dalej' : 'slad', { i }); plac(k, s.h); return tak(s.t); }
  function rys(k, id) { const r = k.g.r, s = wGrze(k, 2) && r.rysy.find(x => x.id === id && !x.jaw && r.trasa[x.i] === r.gdzie); if (!s) return nie('Tego świadka tu nie ma.'); s.jaw = true; zapisz(k, `Zegarmistrz. ${s.t}`, 'rys'); plac(k, s.h); return tak(s.t); }
  function lec(k, id) {
    const r = k.g.r; if (!wGrze(k, 2) || !r.loty[r.gdzie].includes(id)) return nie('Stąd nie ma takiego lotu.'); const h = lotH(k, r.gdzie, id); r.gdzie = id; r.droga.push(id); const i = r.trasa.indexOf(id);
    if (i > r.trop) { r.trop = i; zapisz(k, `Adres ${i + 1} z 8: ${M[id].n}. Zostawiona część: ${r.czesci[i]}.`, 'dobry'); plynie(k, h); return tak(i === 7 ? 'Ósmy adres. Światło w warsztacie jeszcze się pali.' : `Świeży ślad: adres ${i + 1} z 8.`, { traf: true }); }
    if (i < 0) { r.bledy += r.droga.filter(x => x === id).length === 1 ? 1 : 0; zapisz(k, `${M[id].n}: nikt go tu nie widział.`, 'zly'); } plynie(k, h); return tak(i < 0 ? `${M[id].n}: nikt go tu nie widział.` : `Z powrotem: ${M[id].n}.`);
  }
  function aresztuj(k, id) {
    const r = k.g.r, o = wGrze(k, 2) && r.os.find(x => x.id === id); if (!o) return nie('Teraz nie można.'); if (r.gdzie !== r.trasa[7]) return nie('Najpierw ósmy adres.'); if (r.skres.includes(id) && r.nietr && r.nietr.includes(id)) return nie('To już sprawdzone.');
    if (id !== r.cel) { r.skres.push(id); (r.nietr = r.nietr || []).push(id); return pomylka(k, S.pomylka[2], o, `${pelne(o)} ${pl(o, 'przyszedł', 'przyszła')} tylko po odbiór budzika.`); }
    poznaj(k, tasuj(k, r.os.filter(x => x.id !== r.cel)).slice(0, 3)); return mamy(k, `Zegarmistrz Dwunastej to ${pelne(o)}.`);
  }

  // ==== 3. ZEZNANIA: oś czasu, sale hotelu, sprzeczne zdania. Noc pierwsza: jedno kłamie. Noc druga: kłamie para ==========================================
  const SALE = [['Bar', 'w barze'], ['Biblioteka', 'w bibliotece'], ['Taras', 'na tarasie'], ['Bilard', 'przy bilardzie']], SLOTY = [19, 20, 21, 22, 23];
  const CECHY3 = [['ok', o => o.ok, 'w okularach', 'bez okularów'], ['nk', o => !!o.nk, 'w nakryciu głowy', 'z gołą głową'], ['wz', o => o.wz > 175, 'wyższa niż 175 cm', 'nie wyższa niż 175 cm'], ['pl', o => o.pl === 'k', 'kobieta', 'mężczyzna']];
  function losujNoc(k, os, para) {
    const n = os.length, ids = os.map(o => o.id);
    for (;;) {
      const plan = Object.fromEntries(ids.map(id => [id, SLOTY.map(() => rzut(k, 0, 3))])), T = rzut(k, 0, 4), X = wybierz(k, ids); plan[X][T] = 4; let Y = null, sala;
      if (para) { const l = [0, 1, 2, 3].filter(s => ids.filter(id => plan[id][T] === s).length === 1); if (!l.length) continue; sala = wybierz(k, l); Y = ids.find(id => plan[id][T] === sala); }
      else { const l = [0, 1, 2, 3].filter(s => ids.filter(id => plan[id][T] === s).length !== 1 || szansa(k, 0.5)); if (!l.length) continue; sala = wybierz(k, l); }
      if (SLOTY.some((x, t) => [0, 1, 2, 3].some(s => ids.filter(id => plan[id][t] === s).length > 4))) continue;
      const xo = os.find(o => o.id === X), yo = Y && os.find(o => o.id === Y), C = tasuj(k, CECHY3).find(c => (yo ? c[1](xo) !== c[1](yo) : true) && os.filter(o => c[1](o) === c[1](xo)).length >= 2); if (!C) continue;
      const N = { para: !!para, plan, T, X, Y, sala, pyt: [], logi: [], schody: { jaw: false, c: C[0], t: `Na schodach do pokoju zegarowego: osoba ${C[1](xo) ? C[2] : C[3]}.`.replace('osoba kobieta', 'kobieta').replace('osoba mężczyzna', 'mężczyzna'), ok: os.filter(o => C[1](o) === C[1](xo)).map(o => o.id) }, stroz: { jaw: false, t: T < 2 ? 'Światło w pokoju zegarowym paliło się przed 21:00.' : 'Przed 21:00 w pokoju zegarowym było ciemno.', ok: T < 2 ? [0, 1] : [2, 3, 4] }, zak: [] };
      const pelny = Object.assign({}, N, { pyt: ids.flatMap(o => SLOTY.map((x, t) => ({ o, t }))), logi: [0, 1, 2, 3], schody: Object.assign({}, N.schody, { jaw: true }), stroz: Object.assign({}, N.stroz, { jaw: true }) });
      const H = hip3(pelny, ids); if (H.length !== 1 || H[0].X !== X || H[0].T !== T || H[0].Y !== Y) continue; return N;
    }
  }
  // zeznanie osoby o godzinie: { o, t, sala, kto: [cała sala razem z mówiącym] }
  function zeznanie(N, o, t) { const w = s => Object.keys(N.plan).filter(id => N.plan[id][t] === s); if (t === N.T && o === N.X) return { o, t, sala: N.sala, kto: w(N.sala).concat(N.X) }; const s = N.plan[o][t], l = w(s); return { o, t, sala: s, kto: N.para && t === N.T && o === N.Y ? l.concat(N.X) : l }; }
  const ile3 = (N, s, t) => Object.keys(N.plan).filter(id => N.plan[id][t] === s).length;
  // sprzeczność dwóch zapisów o tej samej godzinie: { o, t } albo { log: sala, t }
  function sprzeczne(N, a, b) {
    if (a.log !== undefined) [a, b] = [b, a]; if (a.log !== undefined || a.t !== b.t) return false; const A = zeznanie(N, a.o, a.t);
    if (b.log !== undefined) return b.log === A.sala && ile3(N, b.log, a.t) !== A.kto.length; const B = zeznanie(N, b.o, b.t), wsp = A.kto.filter(x => B.kto.includes(x)).length;
    return a.o !== b.o && (A.sala === B.sala ? wsp !== A.kto.length || wsp !== B.kto.length : wsp > 0);
  }
  // wszystkie wersje zdarzeń zgodne z zebranym materiałem
  function hip3(N, ids) {
    const n = ids.length, wyn = [], Z3 = N.pyt.map(p => zeznanie(N, p.o, p.t));
    const slot = (t, X, Y) => {                       // X nieobecny w salach (albo null), Y kłamie tylko o obecności X
      const zam = {}; const wpisz = (s, l) => { const q = l.slice().sort().join(); if (zam[s] !== undefined && zam[s] !== q) return false; zam[s] = q; return true; };
      for (const z of Z3) { if (z.t !== t) continue; if (z.o === X) { if (Y && (!z.kto.includes(Y) || !wpisz(z.sala, z.kto.filter(x => x !== X)))) return false; continue; } if (z.o === Y) { if (!z.kto.includes(X) || !wpisz(z.sala, z.kto.filter(x => x !== X))) return false; continue; } if (z.kto.includes(X) || !wpisz(z.sala, z.kto)) return false; }
      const gdzie = {}; let znani = 0; for (const s in zam) for (const x of zam[s] ? zam[s].split(',') : []) { if (gdzie[x] !== undefined) return false; gdzie[x] = s; znani++; }
      let reszta = n - (X ? 1 : 0) - znani, otw = 0; for (let s = 0; s < 4; s++) { const c = N.logi.includes(s) ? ile3(N, s, t) : -1; if (zam[s] !== undefined) { if (c >= 0 && c !== (zam[s] ? zam[s].split(',').length : 0)) return false; } else if (c >= 0) reszta -= c; else otw++; }
      return reszta === 0 || (reszta > 0 && otw > 0);
    };
    const czyste = SLOTY.map((x, t) => slot(t, null, null));
    for (let T = 0; T < 5; T++) { if (czyste.some((c, t) => t !== T && !c) || (N.stroz.jaw && !N.stroz.ok.includes(T))) continue; for (const X of ids) { if ((N.schody.jaw && !N.schody.ok.includes(X)) || (N.prawi || []).includes(X)) continue; if (!N.para) { if (slot(T, X, null)) wyn.push({ X, T, Y: null }); } else for (const Y of ids) if (Y !== X && slot(T, X, Y)) wyn.push({ X, T, Y }); } }
    return wyn;
  }
  ROZDZIALY[3] = {
    start(k) {
      const r = k.g.r, n = poz(k, S.goscie3), zaj = k.g.znajomi.slice(), os = osoby(k, n, zaj); r.os = os; r.noc = 1; r.N = losujNoc(k, os, false); r.notes = {}; if (r.tal.wstep) { r.N.stroz.jaw = true; zapisz(k, `Stróż: ${r.N.stroz.t}`, 'slad'); }
    },
    cele: k => { const r = k.g.r; return [{ t: 'Noc pierwsza: kto ukradł klucz', jest: r.noc > 1 ? 1 : 0, cel: 1, ok: r.noc > 1, tekst: r.noc > 1 ? 'mamy' : 'jedna osoba kłamie' }, { t: 'Noc druga: kto zabrał wzorzec czasu', jest: r.faza === 'stempel' ? 1 : 0, cel: 1, ok: r.faza === 'stempel', tekst: r.faza === 'stempel' ? 'mamy' : 'kłamie para' }]; },
    wskaz(k) { const r = k.g.r, N = r.N, l = tasuj(k, r.os.filter(o => o.id !== N.X && o.id !== N.Y && !(N.prawi || []).includes(o.id))).slice(0, 2); if (!l.length) return ''; N.prawi = (N.prawi || []).concat(l.map(o => o.id)); return `Mówią prawdę: ${l.map(pelne).join(', ')}.`; },
    bot(k) {
      const r = k.g.r;
      while (wGrze(k, 3)) {
        const N = r.N, ids = r.os.map(o => o.id), H = hip3(N, ids), byl = (o, t) => N.pyt.some(p => p.o === o && p.t === t);
        if (r.tal.wskaz && N.para) { podpowiedz(k); continue; }
        if (!N.stroz.jaw) { slad3(k, 'stroz'); continue; } if (!N.schody.jaw) { slad3(k, 'schody'); continue; }
        const XY = new Set(H.map(h => h.X + h.T)), h = H[0];
        if (XY.size === 1 || r.h <= 2) {
          if (!h) { slad3(k, [0, 1, 2, 3].find(s => !N.logi.includes(s))); continue; } if (!byl(h.X, h.T)) { pytaj3(k, h.X, h.T); continue; }
          const a = { o: h.X, t: h.T }, l = N.pyt.filter(p => p.t === h.T && p.o !== h.X && p.o !== h.Y).concat(N.logi.map(s => ({ log: s, t: h.T }))).find(b => sprzeczne(N, a, b)); if (l) { sprzecznosc(k, a, l, h.X); continue; }
          const z = zeznanie(N, h.X, h.T), kt = z.kto.find(x => x !== h.X && x !== h.Y && !byl(x, h.T)); if (kt) pytaj3(k, kt, h.T); else if (!N.logi.includes(z.sala)) slad3(k, z.sala); else { const x = ids.find(i => !byl(i, h.T)); if (x) pytaj3(k, x, h.T); else sprzecznosc(k, a, { log: z.sala, t: h.T }, h.X); } continue;
        }
        // pytanie: godzina, na którą wskazuje najwięcej wersji, i osoba, o której jeszcze nic nie wiadomo
        const wg = SLOTY.map((x, t) => H.filter(q => q.T === t).length), t = wg.indexOf(Math.max(...wg)), znane = new Set(N.pyt.filter(p => p.t === t).flatMap(p => zeznanie(N, p.o, p.t).kto)), wol = tasuj(k, ids.filter(o => !byl(o, t))), kt = wol.find(o => !znane.has(o)) || (wol.length && N.pyt.filter(p => p.t === t).length < 3 ? wol[0] : null);
        if (kt) pytaj3(k, kt, t); else { const uz = N.pyt.filter(p => p.t === t).map(p => zeznanie(N, p.o, t).sala), s = tasuj(k, [0, 1, 2, 3].filter(x => !N.logi.includes(x))).sort((a, b) => uz.includes(b) - uz.includes(a))[0]; if (s !== undefined) slad3(k, s); else if (wol.length) pytaj3(k, wol[0], t); else { const o = ids.flatMap(i => SLOTY.map((x, q) => ({ o: i, t: q }))).find(p => !byl(p.o, p.t)); if (o) pytaj3(k, o.o, o.t); else break; } }
      }
    }
  };
  const zdanie3 = (k, z) => { const r = k.g.r, i = id => r.os.find(o => o.id === id).im, l = z.kto.filter(x => x !== z.o); return `${SLOTY[z.t]}:00, ${SALE[z.sala][1]}. ${l.length ? 'Obok: ' + l.map(i).join(', ') + '.' : 'Nikogo więcej.'}`; };
  function pytaj3(k, o, t) { const r = k.g.r; if (!wGrze(k, 3) || !r.os.some(x => x.id === o) || !(t >= 0 && t < 5)) return nie('Teraz nie można.'); if (r.N.pyt.some(p => p.o === o && p.t === t)) return nie('To pytanie już padło.'); r.N.pyt.push({ o, t }); const z = zeznanie(r.N, o, t), tx = `${r.os.find(x => x.id === o).im}: „${zdanie3(k, z)}”`; zapisz(k, tx, 'zeznanie'); plac(k, 1); return tak(tx); }
  function slad3(k, co) { const r = k.g.r, N = r.N; if (!wGrze(k, 3)) return nie('Teraz nie można.'); let t, h; if (co === 'stroz' || co === 'schody') { if (N[co].jaw) return nie('To już wiadomo.'); N[co].jaw = true; t = (co === 'stroz' ? 'Stróż: ' : '') + N[co].t; h = co === 'stroz' ? 1 : 2; } else { if (!SALE[co] || N.logi.includes(co)) return nie('To już wiadomo.'); N.logi.push(co); t = `Licznik przy drzwiach, ${SALE[co][0]}: ${SLOTY.map((x, i) => `${x}:00 – ${ile3(N, co, i)}`).join(', ')}.`; h = 2; } zapisz(k, t, 'slad'); plynie(k, h); return tak(t); }
  function sprzecznosc(k, a, b, kto) {
    const r = k.g.r, N = r.N; if (!wGrze(k, 3)) return nie('Teraz nie można.'); const jest = x => (x.log !== undefined ? N.logi.includes(x.log) : N.pyt.some(p => p.o === x.o && p.t === x.t)); if (!jest(a) || !jest(b)) return nie('Najpierw trzeba mieć oba zapisy.');
    if (!sprzeczne(N, a, b)) { r.bledy++; zapisz(k, 'Te dwa zapisy się nie wykluczają. −1 h', 'zly'); plynie(k, 1); return { ok: true, traf: false, tekst: 'Te dwa zapisy się nie wykluczają. −1 h' }; }
    if (a.o !== kto && b.o !== kto) return nie('Wskaż jedną z tych osób.'); const o = r.os.find(x => x.id === kto), t = a.t;
    if (kto !== N.X || t !== N.T) return pomylka(k, S.pomylka[3], o, kto === N.Y ? `${o.im} kryje kogoś, ale z sali nie wychodził${pl(o, '', 'a')}.` : `${o.im} mówi prawdę i ma na to paragon.`);
    if (r.noc === 1) { r.zlodziej = kto; r.noc = 2; r.os = r.os.filter(x => x.id !== kto); const nw = osoba(k, r.os.concat(k.g.znajomi, o)); r.os = r.os.concat(nw); r.N = losujNoc(k, r.os, true); if (r.tal.wstep) r.N.stroz.jaw = true; r.log = []; zapisz(k, `Noc pierwsza zamknięta: klucz zabrał${pl(o, '', 'a')} ${pelne(o)}, za pieniądze. Klucz trafił do kogoś z gości.`, 'dobry'); if (r.tal.wstep) zapisz(k, `Stróż: ${r.N.stroz.t}`, 'slad'); return tak('Jest kłamstwo. Ale klucz poszedł dalej: czeka druga noc.', { traf: true }); }
    k.g.tarcza[k.g.h[3] - 1] = Object.assign({}, o); r.wspolnik = N.Y; poznaj(k, r.os.filter(x => x.id !== N.X && x.id !== N.Y).slice(0, 3)); return mamy(k, `Wzorzec czasu zabrał${pl(o, '', 'a')} ${pelne(o)}. Alibi dał${pl(r.os.find(x => x.id === N.Y), '', 'a')} ${pelne(r.os.find(x => x.id === N.Y))}.`);
  }

  // ==== 4. SZEŚCIORO: siatka logiczna (kto – kiedy – jak) i zespoły, które muszą zdążyć ===================================================================
  const SPOSOBY = ['Fałszywy kurier', 'Podrobione zaproszenie', 'Lewa taksówka', 'Przebrany lekarz', 'Zepsuta winda', 'Telefon od ministra'];
  const NAUKI = [['zegary atomowe', 'Mierzy sekundę. Spóźnia się na wszystko.'], ['sygnał radiowy', 'Nadaje czas dla pół kontynentu. Prywatnie milczy.'], ['zegary satelitów', 'Ustawia budzik czterdziestu satelitom.'], ['kable podmorskie', 'Wie, ile trwa przesłanie zera przez ocean.'], ['szyfry czasu', 'Podpisuje każdą sekundę osobno.'], ['obrót Ziemi', 'Decyduje, kiedy dodać sekundę przestępną.']];
  const ILE = ['pierwszy', 'drugi', 'trzeci', 'czwarty', 'piąty', 'szósty'], BAZA = 'WIE';
  // meldunek: { g: 'osoby' | 'sposoby' | 'pary', typ, a, b, p, l }; A = pozycje osób, B = pozycje sposobów
  const mOk = (m, A, B) => { const x = m.g === 'sposoby' ? B : A, y = m.g === 'osoby' ? A : B, a = x[m.a], b = y[m.b]; return m.typ === 'nie' ? a !== m.p : m.typ === 'jeden' ? m.l.includes(a) : m.typ === 'przed' ? a < b : m.typ === 'po' ? a > b : m.typ === 'zaraz' ? a === b + 1 : m.typ === 'razem' ? a === b : m.typ === 'rozne' ? a !== b : m.typ === 'miasto' ? m.l.some(i => A[i] === m.p) : true; };
  function rozklad4(k) {   // możliwe układy zgodne z meldunkami: dla każdego ataku liczniki osób i sposobów
    const r = k.g.r, m = r.meld.filter(x => x.jaw), PA = PERM.filter(A => m.every(x => x.g !== 'osoby' || mOk(x, A, null))), PB = PERM.filter(B => m.every(x => x.g !== 'sposoby' || mOk(x, null, B))), pr = m.filter(x => x.g === 'pary'), os = SPOSOBY.map(() => Array(6).fill(0)), sp = SPOSOBY.map(() => Array(6).fill(0)); let n = 0;
    for (const A of PA) for (const B of PB) { let d = true; for (const x of pr) if (!mOk(x, A, B)) { d = false; break; } if (!d) continue; n++; for (let i = 0; i < 6; i++) { os[A[i]][i]++; sp[B[i]][i]++; } }
    return { n, os, sp };
  }
  // rozumowanie bota: samo wykreślanie w siatce, bez przeglądania wszystkich układów
  function siatka4(k) {
    const r = k.g.r, m = r.meld.filter(x => x.jaw), D = { o: SPOSOBY.map(() => [0, 1, 2, 3, 4, 5]), s: SPOSOBY.map(() => [0, 1, 2, 3, 4, 5]) }; let zm = true;
    const tnij = (d, i, f) => { const n = d[i].filter(f); if (n.length && n.length < d[i].length) { d[i] = n; zm = true; } };
    while (zm) { zm = false;
      for (const x of m) { const X = x.g === 'sposoby' ? D.s : D.o, Y = x.g === 'osoby' ? D.o : D.s; if (x.typ === 'nie') tnij(X, x.a, p => p !== x.p); else if (x.typ === 'jeden') tnij(X, x.a, p => x.l.includes(p)); else if (x.typ === 'miasto') D.o.forEach((q, i) => { if (!x.l.includes(i)) tnij(D.o, i, p => p !== x.p); });
        else { const zg = (p, q) => mOk(x, Object.assign([], { [x.a]: p }, x.g === 'osoby' ? { [x.b]: q } : {}), x.g === 'sposoby' ? Object.assign([], { [x.a]: p, [x.b]: q }) : Object.assign([], { [x.b]: q })); tnij(X, x.a, p => Y[x.b].some(q => zg(p, q))); tnij(Y, x.b, q => X[x.a].some(p => zg(p, q))); } }
      for (const d of [D.o, D.s]) { d.forEach((l, i) => { if (l.length === 1) d.forEach((q, j) => { if (j !== i) tnij(d, j, p => p !== l[0]); }); }); for (let p = 0; p < 6; p++) { const c = d.map((l, i) => i).filter(i => d[i].includes(p)); if (c.length === 1) tnij(d, c[0], q => q === p); } } }
    const w = d => [0, 1, 2, 3, 4, 5].map(p => { const l = d.map(x => (x.includes(p) ? 1 / x.length : 0)), s = l.reduce((a, x) => a + x, 0) || 1; return l.map(x => x / s); });
    return { n: 1, os: w(D.o), sp: w(D.s), pewne: D.o.concat(D.s).every(l => l.length === 1) };
  }
  function losujMeldunki(k, r) {
    const A = r.A, B = r.B, im = i => pelne(r.os[i]), sn = i => SPOSOBY[i].toLowerCase(), l = [], ma = x => l.some(y => y.t === x.t), dod = x => { if (!ma(x)) l.push(Object.assign({ jaw: false }, x)); };
    const jeden = g => { const a = rzut(k, 0, 5), P = g === 'osoby' ? A : B, n = g === 'osoby' ? im : i => SPOSOBY[i], typ = wybierz(k, ['nie', 'nie', 'jeden', 'przed', 'przed', 'zaraz', g === 'osoby' ? 'miasto' : 'przed']); let b = rzut(k, 0, 4); if (b >= a) b++;
      if (typ === 'nie') { const p = (P[a] + rzut(k, 1, 5)) % 6; return { g, typ, a, p, t: `${n(a)}: to nie będzie ${ILE[p]} atak.` }; }
      if (typ === 'jeden') { const p = tasuj(k, [0, 1, 2, 3, 4, 5].filter(x => x !== P[a])).slice(0, 1).concat(P[a]).sort(); return { g, typ, a, l: p, t: `${n(a)}: atak ${ILE[p[0]]} albo ${ILE[p[1]]}.` }; }
      if (typ === 'zaraz') { const c = P.indexOf(P[a] - 1); return c < 0 ? null : { g, typ, a, b: c, t: g === 'osoby' ? `Zaraz po: ${n(c)}. Następny atak: ${n(a)}.` : `Zaraz po „${sn(c)}” przyjdzie „${sn(a)}”.` }; }
      if (typ === 'miasto') { const p = A[a], m = M[r.os[a].miasto], w = wybierz(k, [['nad morzem', 'w głębi lądu', 'mo'], ['w stolicy', 'poza stolicą', 'st']]), q = r.os.map((o, i) => i).filter(i => M[r.os[i].miasto][w[2]] === m[w[2]]); return q.length > 4 || q.length < 1 ? null : { g, typ, p, l: q, t: `Atak ${ILE[p]}: ${m[w[2]] ? w[0] : w[1]}.` }; }
      return P[a] < P[b] ? { g, typ, a, b, t: `Najpierw ${g === 'osoby' ? n(a) : sn(a)}, później ${g === 'osoby' ? n(b) : sn(b)}.` } : { g, typ, a: b, b: a, t: `Najpierw ${g === 'osoby' ? n(b) : sn(b)}, później ${g === 'osoby' ? n(a) : sn(a)}.` }; };
    const para = () => { const a = rzut(k, 0, 5), typ = wybierz(k, ['razem', 'rozne', 'rozne', 'przed', 'po', 'zaraz']), s0 = B.indexOf(A[a]); let b = rzut(k, 0, 5);
      if (typ === 'razem') return { g: 'pary', typ, a, b: s0, t: `${im(a)}: szykują sposób „${sn(s0)}”.` }; if (b === s0) return null;
      if (typ === 'rozne') return { g: 'pary', typ, a, b, t: `${im(a)}: na pewno nie „${sn(b)}”.` };
      if (typ === 'zaraz') { b = B.indexOf(A[a] - 1); return b < 0 ? null : { g: 'pary', typ, a, b, t: `Zaraz po „${sn(b)}” przyjdzie kolej na: ${im(a)}.` }; }
      return { g: 'pary', typ: A[a] < B[b] ? 'przed' : 'po', a, b, t: `Atak „${sn(b)}” ${A[a] < B[b] ? 'później' : 'wcześniej'} niż atak na: ${im(a)}.` }; };
    for (let i = 0; i < 160 && l.length < 30; i++) { const x = [() => jeden('osoby'), () => jeden('sposoby'), para][i % 3](); if (x && l.filter(y => y.g === x.g && y.typ === x.typ).length < (x.typ === 'razem' ? 2 : x.typ === 'zaraz' ? 2 : 4)) dod(x); }
    return l;
  }
  ROZDZIALY[4] = {
    start(k) {
      const g = k.g, r = g.r;
      for (;;) {
        const zaj = g.znajomi.concat(g.tarcza.filter(Boolean)), os = osoby(k, 6, zaj), mi = tasuj(k, MIASTA.filter(m => m.id !== BAZA)).slice(0, 6), nk = tasuj(k, [0, 1, 2, 3, 4, 5]); os.forEach((o, i) => { o.miasto = mi[i].id; o.nauka = nk[i]; o.stan = ''; });
        r.os = os; r.A = wybierz(k, PERM).slice(); r.B = wybierz(k, PERM).slice(); r.meld = losujMeldunki(k, r); r.meld.forEach(m => { m.jaw = true; }); if (rozklad4(k).n !== 1) continue; r.meld.forEach(m => { m.jaw = false; });
        break;
      }
      const pier = poz(k, S.pierwszyAtak) + (r.tal.start ? 2 : 0) + (r.plus - (r.tal.start ? 3 : 0)), od = poz(k, S.odstep); r.czasy = [0, 1, 2, 3, 4, 5].map(i => Math.max(4, pier) + i * od + (r.tal.ostatnia && i > 3 ? 3 : 0)); r.h = r.h0 = r.czasy[5]; r.nast = 0; r.druz = Array.from({ length: poz(k, S.zespoly) }, (x, i) => ({ n: ['Ania i Bruno', 'Cecil i Dorota', 'Emil i Frida', 'Gustaw i Hania'][i], gdzie: BAZA, cel: -1, od: 0, na: 0, spos: -1, wyl: false })); r.siatka = {};
      const st = poz(k, S.naStart4) + (r.tal.wstep ? 2 : 0); for (let i = 0; i < st; i++) { const gr = ['osoby', 'pary', 'sposoby'][i % 3], m = r.meld.find(x => !x.jaw && x.g === gr) || r.meld.find(x => !x.jaw); m.jaw = true; zapisz(k, m.t, m.g); }
      sprawca(k);
    },
    cele: k => { const r = k.g.r, u = r.os ? r.os.filter(o => o.stan === 'ok').length : 0, c = poz(k, S.ratuj), po = r.os ? r.os.filter(o => o.stan === 'zle').length : 0; return [{ t: 'Uratuj naukowców', jest: u, cel: c, ok: u >= c }, { t: 'Porwani', jest: po, cel: 6 - c, ok: false, tekst: `${po}, najwyżej ${6 - c}`, zle: po > 0, p: po / (7 - c) }]; },
    wskaz(k) { const r = k.g.r, i = r.nast; if (i > 5) return ''; const o = r.A.indexOf(i); const m = { g: 'osoby', typ: 'jeden', a: o, l: [i], jaw: true, t: `Atak ${ILE[i]}: ${pelne(r.os[o])}.` }; r.meld.push(m); return m.t; },
    bot(k) {
      const r = k.g.r, kiedy = {}; let Q = null, ile = -1;
      while (wGrze(k, 4)) {
        const jw = r.meld.filter(m => m.jaw).length; if (jw !== ile) { Q = siatka4(k); ile = jw; }
        const zajete = r.druz.map(d => d.cel), max = l => l.indexOf(Math.max(...l)); let ruch = false;
        for (let i = r.nast; i < 6 && !ruch; i++) {
          const o = max(Q.os[i]), s = max(Q.sp[i]), p = Q.os[i][o] / Q.n, zost = r.czasy[i] - r.zuz, dr = r.druz.map((d, j) => j).filter(j => !r.druz[j].wyl), ma = dr.find(j => r.druz[j].cel === o);
          if (ma !== undefined) { if (r.druz[ma].spos !== s && kiedy['s' + ma] !== r.zuz) { odprawaZespolu(k, ma, s); kiedy['s' + ma] = r.zuz; ruch = true; } continue; }
          const wol = dr.filter(j => { if (kiedy[j] === r.zuz) return false; const c = r.druz[j].cel; return c < 0 || r.os[c].stan || ![...Array(6).keys()].some(q => q >= r.nast && q <= i && Q.os[q][c] / Q.n > (q < i ? 0.3 : p - 0.01)); }).sort((a, b) => dolot(k, a, o) - dolot(k, b, o)); if (!wol.length) continue; const d = dolot(k, wol[0], o);
          if (d <= zost && (p > 0.85 || (i === r.nast && zost - d < 2) || (i === r.nast + 1 && p > 0.6 && zost - d < 3))) { wyslij(k, wol[0], o, s); kiedy[wol[0]] = r.zuz; ruch = true; }
        }
        if (ruch) continue; if (r.tal.wskaz && Math.max(...Q.os[r.nast]) / Q.n < 0.9) { podpowiedz(k); continue; }
        const nie0 = g => r.meld.some(m => !m.jaw && m.g === g), wo = 1 - Math.max(...Q.os[r.nast]) / Q.n + 0.7 * (1 - Math.max(...Q.os[Math.min(5, r.nast + 1)]) / Q.n), ws = 0.6 * (1 - Math.max(...Q.sp[r.nast]) / Q.n) + 0.4 * (1 - Math.max(...Q.sp[Math.min(5, r.nast + 1)]) / Q.n), g = wo + ws < 0.05 ? null : [['osoby', wo], ['sposoby', ws], ['pary', (wo + ws) * 0.52]].filter(x => nie0(x[0])).sort((a, b) => b[1] - a[1])[0];
        if (!Q.pewne && g) meldunek(k, g[0]); else if (!Q.pewne && ['osoby', 'sposoby', 'pary'].some(nie0) && r.nast < 4) meldunek(k, ['osoby', 'sposoby', 'pary'].find(nie0)); else czekaj(k);
      }
    }
  };
  const dolot = (k, j, o) => { const d = k.g.r.druz[j]; return d.gdzie === k.g.r.os[o].miasto && d.na <= k.g.r.zuz ? 0 : lotH(k, d.gdzie, k.g.r.os[o].miasto) + Math.max(0, d.na - k.g.r.zuz); };
  function meldunek(k, g) { const r = k.g.r, m = wGrze(k, 4) && r.meld.find(x => !x.jaw && x.g === g); if (!m) return nie('To źródło już wyschło.'); m.jaw = true; zapisz(k, m.t, g); plac(k, poz(k, S.meldunek)); return tak(m.t); }
  function odprawaZespolu(k, j, s) { const r = k.g.r, d = wGrze(k, 4) && r.druz[j]; if (!d || d.wyl || !SPOSOBY[s]) return nie('Ten zespół nie może.'); d.spos = s; return tak(`${d.n}: uwaga na „${SPOSOBY[s].toLowerCase()}”.`); }
  function wyslij(k, j, o, s) {
    const r = k.g.r, d = wGrze(k, 4) && r.druz[j]; if (!d || d.wyl) return nie('Ten zespół nie może.'); if (!r.os[o] || r.os[o].stan) return nie('Tam nie ma już kogo pilnować.'); if (r.druz.some((x, i) => i !== j && x.cel === o && !x.wyl)) return nie('Tam już jest zespół.');
    const h = dolot(k, j, o); d.cel = o; d.od = r.zuz; d.na = r.zuz + h; d.gdzie = r.os[o].miasto; if (SPOSOBY[s]) d.spos = s; const t = `${d.n} → ${M[d.gdzie].n}, na miejscu za ${h} h.`; zapisz(k, t, 'zespol4'); return tak(t);
  }
  function czekaj(k) { const r = k.g.r; if (!wGrze(k, 4)) return nie('Teraz nie można.'); plynie(k, Math.max(1, r.czasy[r.nast] - r.zuz)); return tak(''); }
  function ataki(k) {
    const r = k.g.r;
    while (r.faza === 'gra' && !k.wynik && r.nast < 6 && r.zuz >= r.czasy[r.nast]) {
      const i = r.nast++, a = r.A.indexOf(i), s = r.B.indexOf(i), o = r.os[a], d = r.druz.find(x => x.cel === a && !x.wyl && x.na <= r.czasy[i]); r.wynikAtaku = { i, a, s }; r.meld.push({ g: 'osoby', typ: 'jeden', a, l: [i], jaw: true, po: true, t: '' }, { g: 'sposoby', typ: 'jeden', a: s, l: [i], jaw: true, po: true, t: '' });
      o.kiedy = i; o.jak = s; const t = `Atak ${ILE[i]}, ${M[o.miasto].n}, ${pelne(o)}, „${SPOSOBY[s].toLowerCase()}”`;
      if (!d) { o.stan = 'zle'; r.bledy++; zapisz(k, `${t}: gabinet pusty, herbata ciepła.`, 'zly'); }
      else if (d.spos === s) { o.stan = 'ok'; o.zlapany = true; const m = r.meld.find(x => !x.jaw); if (m) m.jaw = true; zapisz(k, `${t}: porywacz w kajdankach.${m ? ' Mówi: ' + m.t : ''}`, 'dobry'); d.cel = -1; }
      else { o.stan = 'ok'; if (r.tal.blad > 0) r.tal.blad = 0; else d.wyl = true; d.cel = -1; zapisz(k, `${t}: ucieczka przez okno, cało. ${d.n} ${d.wyl ? 'tłumaczą się miejscowej policji' : 'wracają do gry'}.`, 'dobry'); }
    }
    const ok = r.os.filter(o => o.stan === 'ok').length, zle = r.os.filter(o => o.stan === 'zle').length, c = poz(k, S.ratuj); if (k.wynik || r.faza !== 'gra') return;
    if (zle > 6 - c) { KG.porazka(k, PORAZKI[4]); return; }
    if (r.nast > 5) { k.g.naukowcy = r.os.map(o => ({ im: o.im, na: o.na, pl: o.pl, nauka: o.nauka, ok: o.stan === 'ok' })); k.g.minuty += ok; const o = k.g.tarcza[k.g.h[4] - 1]; mamy(k, `Uratowani: ${ok} z 6. Porwaniami kierował${pl(o, '', 'a')} ${pelne(o)}.`, ok >= 6 ? 3 : ok === 5 ? 2 : 1); }
  }

  // notatki gracza w siatce: pusto → ✕ → ● (kółko skreśla resztę wiersza i kolumny); bloki: 'ok' osoba–kiedy, 'oj' osoba–jak, 'jk' jak–kiedy
  function krata(k, b, i, j) { const r = k.g.r, n = r.siatka, q = (x, y) => b + x + y; if (r.nr !== 4 || !n) return nie(''); const s = ((n[q(i, j)] || 0) + 1) % 3; if (s) n[q(i, j)] = s; else delete n[q(i, j)]; if (s === 2) for (let x = 0; x < 6; x++) { if (x !== j && !n[q(i, x)]) n[q(i, x)] = 1; if (x !== i && !n[q(x, j)]) n[q(x, j)] = 1; } return tak(''); }

  // ==== 5. SZYFR GODZIN: 24 litery = 24 godziny. Tarcza z przeskokiem, nazwy miast, plan =====================================================================
  const ALF = 'ABCDEFGHIJKLŁMNOPRSTUWYZ', SAM = 'AEIOUY';
  const NAZWY5 = 'LIMA OSLO KAIR TOKIO PRAGA DELHI DAKAR SEUL HAWANA LONDYN BERLIN MADRYT ATENY RYGA BERNO TUNIS MANILA BAGDAD BEJRUT PEKIN HANOI SOFIA MOSKWA KABUL TALLIN WILNO NAIROBI BOGOTA PANAMA TORONTO SYDNEY DUBAJ OSAKA RABAT DUBLIN SZTOKHOLM PALERMO GENEWA NEAPOL LIZBONA HELSINKI MONTREAL BOSTON DALLAS MARSYLIA MEDIOLAN WENECJA SEWILLA ODESSA BUDAPESZT BUKARESZT ANKARA SINGAPUR TEHERAN HOUSTON HAGA BREMA LUBEKA KOLONIA HAMBURG BELGRAD ZAGRZEB GDYNIA'.split(' ');
  const ZAWODY5 = 'OPTYK CHIRURG PIANISTA BOTANIK KRUPIER NOTARIUSZ STOLARZ KUCHARZ GRABARZ TRENER AKTOR MURARZ RYBAK PILOT FRYZJER KELNER PORTIER GEOLOG LEKARZ MALARZ KRAWIEC TANCERZ ROLNIK HUTNIK STRAZAK PIEKARZ TOKARZ DRUKARZ PISARZ POETA BRAMKARZ KOWAL ORNITOLOG DEKARZ FLISAK GAJOWY BOKSER SENATOR AMBASADOR ASTRONOM'.split(' ');
  const ZWIERZETA5 = 'BORSUK LAMPART PINGWIN WIELORYB KORMORAN TYGRYS PANTERA KROKODYL BOCIAN KOGUT INDYK KANAREK PAPUGA SARNA LEMUR BIZON OCELOT KOALA KANGUR GORYL GEPARD SZAKAL LEMING DELFIN REKIN KARP LAMA TAPIR KOBRA PYTON GEKON MAMUT HIENA JAGUAR KAZUAR FLAMING PELIKAN ALPAKA PAWIAN MAKAK SALAMANDRA TRASZKA ROPUCHA IGUANA MORS NARWAL ANTYLOPA GAZELA'.split(' ');
  const SLOWNIKI5 = [['zawody', ZAWODY5], ['zwierzęta', ZWIERZETA5], ['miasta', NAZWY5]];
  const LISTY5 = ['PACZKA DOTARŁA ZEGAR IDZIE DO TYŁU', 'KUPCIE CHLEB I CZTERY BILETY', 'NIE DZWONIC PO DZIEWIATEJ', 'SEKUNDA KOSZTUJE WIECEJ NIZ ROK', 'KTO MA GODZINE TEN MA GIEŁDE', 'STARY MISTRZ OLIWI KOŁA W NOCY', 'SPOTKANIE TAM GDZIE ZAWSZE', 'ZABIERZCIE CIEPŁE SKARPETY'];
  const OBIEKTY5 = ['LATARNIA', 'MOST', 'OPERA', 'TAMA', 'MŁYN', 'DWORZEC', 'KOPALNIA', 'BROWAR', 'OBSERWATORIUM'], GODZ5 = ['PIERWSZEJ', 'DRUGIEJ', 'TRZECIEJ', 'CZWARTEJ', 'PIATEJ', 'SZOSTEJ', 'SIODMEJ', 'OSMEJ', 'DZIEWIATEJ', 'DZIESIATEJ', 'JEDENASTEJ'], WEJSCIA5 = ['DACH', 'PIWNICE', 'KUCHNIE', 'GARAZ'];
  const plan5 = (o, g, w) => `SYGNAŁ NADA ${OBIEKTY5[o]} O ${GODZ5[g]} WEJDZCIE PRZEZ ${WEJSCIA5[w]} DWUNASTA`;
  const zaszyfruj1 = (t, s, sk) => { let i = 0; return t.split('').map(c => (c === ' ' ? -1 : (ALF.indexOf(c) + s + sk * i++) % 24)); }, koduj = (t, kl) => t.split('').map(c => (c === ' ' ? -1 : kl[ALF.indexOf(c)]));
  const pasuje5 = (sz, w, zn, sam) => { if (sz.length !== w.length) return false; const a = {}, b = {}; for (let i = 0; i < sz.length; i++) { const g = sz[i], c = w[i]; if (g < 0 || c === ' ') { if (g >= 0 || c !== ' ') return false; continue; } if (zn[g] ? zn[g] !== c : Object.values(zn).includes(c)) return false; if ((a[g] && a[g] !== c) || (b[c] !== undefined && b[c] !== g)) return false; if (sam && sam.includes(g) !== SAM.includes(c)) return false; a[g] = c; b[c] = g; } return true; };
  // ile jest pełnych przypisań słów do nazw (do granicy lim)
  function ukladanki5(slowa, lista, zn0, sam, lim) {
    let n = 0; const idz = (reszta, wolne, zn) => { if (n >= lim) return; if (!reszta.length) { n++; return; } let naj = null; for (const s of reszta) { const l = wolne.filter(w => pasuje5(s, w, zn, sam)); if (!naj || l.length < naj.l.length) naj = { s, l }; if (!l.length) return; } for (const w of naj.l) { const z = Object.assign({}, zn); naj.s.forEach((g, i) => { z[g] = w[i]; }); idz(reszta.filter(x => x !== naj.s), wolne.filter(x => x !== w), z); } };
    idz(slowa, lista, zn0); return n;
  }
  // kartki ze słowami: każda ma własny klucz i własną listę słów
  const str5 = r => (r.kartka > 1 && r.kartka < r.str.length + 2 ? r.str[r.kartka - 2] : null);
  function losujKartke(k, i) {
    const [temat, pula] = SLOWNIKI5[i], W = poz(k, S.slowa5), C = W + poz(k, S.obce5);
    for (;;) {
      const D0 = rzut(k, 5, 6), kl = tasuj(k, [...Array(24).keys()]), l = tasuj(k, pula.filter(w => w.length === D0 || w.length === D0 + 1)).slice(0, C), sl = l.slice(0, W), sz = sl.map(w => koduj(w, kl)); if (l.length < C) continue;   // tylko dwie długości: sama długość niczego nie zdradza
      if (Math.min(...sz.map(s => l.filter(w => pasuje5(s, w, {}, null)).length)) < poz(k, S.podobne5) || ukladanki5(sz, l, {}, null, 2) !== 1) continue;
      const slowa = tasuj(k, sl); return { temat, klucz: kl, slowa, sz: slowa.map(w => koduj(w, kl)), lista: l.slice().sort((a, b) => a.localeCompare(b, 'pl')), zn: {}, pary: {}, sam: null, pudla: {} };
    }
  }
  ROZDZIALY[5] = {
    start(k) {
      const r = k.g.r; r.kartka = 1; r.nastawa = { s: 0, j: 0 }; r.l1 = wybierz(k, LISTY5) + ' DWUNASTA'; r.start1 = rzut(k, 1, 23); r.skok = rzut(k, 1, poz(k, [3, 5, 7, 11])); r.sz1 = zaszyfruj1(r.l1, r.start1, r.skok);
      r.str = tasuj(k, [0, 1]).concat(2).slice(3 - poz(k, S.kartki5)).map(i => losujKartke(k, i));
      r.h = r.h0 = Math.max(r.h, poz(k, S.kartki5) * poz(k, S.slowa5) + poz(k, [2, 2, 2, 1]));
      const O = r.str[r.str.length - 1], zn = {}; O.slowa.forEach((w, i) => w.split('').forEach((c, j) => { zn[O.sz[i][j]] = c; }));
      do { r.plan = [rzut(k, 0, 8), rzut(k, 0, 10), rzut(k, 0, 3)]; r.szp = koduj(plan5(...r.plan), O.klucz); } while (plany5(r, zn).length !== 1);
      if (r.tal.wstep) for (let i = 0; i < 3; i++) losowaLitera(k, r.str[0]); sprawca(k);
    },
    cele: k => { const r = k.g.r, n = r.str ? r.str.reduce((a, s) => a + Object.keys(s.pary).length, 0) : 0, il = poz(k, S.kartki5), w = il * poz(k, S.slowa5), ka = r.kartka || 1; return [{ t: 'Kartka 1: nastaw tarczę', jest: ka > 1 ? 1 : 0, cel: 1, ok: ka > 1, tekst: ka > 1 ? 'odczytana' : 'nieczytelna' }, { t: `Kartki 2–${il + 1}: rozpoznaj słowa`, jest: n, cel: w, ok: n >= w }, { t: 'Ostatnia kartka: odczytaj plan', jest: r.faza === 'stempel' ? 1 : 0, cel: 1, ok: r.faza === 'stempel', tekst: r.faza === 'stempel' ? 'odczytany' : 'nieczytelny' }]; },
    wskaz(k) { const s = str5(k.g.r); if (!s) return ''; const l = [losowaLitera(k, s), losowaLitera(k, s)].filter(Boolean); return l.length ? `Dwie litery: ${l.join(', ')}.` : ''; },
    bot(k) {
      const r = k.g.r;
      while (wGrze(k, 5)) {
        if (r.kartka === 1) { const n = r.sz1.filter(x => x >= 0).length, os = r.sz1.filter(x => x >= 0).slice(-8), D = 'DWUNASTA'.split('').map(c => ALF.indexOf(c)); let w = null; for (let j = 0; j < 24 && !w; j++) { const s = ((os[0] - D[0] - j * (n - 8)) % 24 + 240) % 24; if (os.every((x, i) => (D[i] + s + j * (n - 8 + i)) % 24 === x)) w = { s, j }; } nastaw1(k, w.s, w.j); continue; }
        const s = str5(r); if (!s) { odczytaj5(k, ...wybierz(k, plany5(r, r.str[r.str.length - 1].zn))); continue; }
        // dla każdego słowa: nazwy zgodne z układem i znanymi literami; tylko czasem bot zauważa, że wybór psuje inne słowo
        const wol = s.lista.filter(w => !Object.values(s.pary).includes(w)), re = s.sz.map((x, i) => i).filter(i => !s.pary[i]), mozl = {};
        re.forEach(i => { mozl[i] = wol.filter(w => !(s.pudla[i] || []).includes(w) && pasuje5(s.sz[i], w, s.zn, s.sam)); });
        const spr = (i, w) => { const z = Object.assign({}, s.zn); s.sz[i].forEach((g, j) => { z[g] = w[j]; }); return re.every(q => q === i || mozl[q].some(v => v !== w && pasuje5(s.sz[q], v, z, s.sam))); };
        re.sort((a, b) => mozl[a].length - mozl[b].length); const i = re[0]; let m = mozl[i]; if (m.length > 1 && szansa(k, 0.3)) m = m.filter(w => spr(i, w));
        if (m.length === 1) { polacz5(k, i, m[0]); continue; } if (r.tal.wskaz) { podpowiedz(k); continue; }
        if (m.length === 2 && szansa(k, 0.6)) { polacz5(k, i, wybierz(k, m)); continue; } if (!s.sam && r.h > 6 && szansa(k, 0.2)) { samogloski(k); continue; }
        const il = {}; re.forEach(q => new Set(s.sz[q]).forEach(g => { if (!s.zn[g]) il[g] = (il[g] || 0) + 1; })); litera(k, Number(Object.keys(il).sort((a, b) => il[b] - il[a])[0]));
      }
    }
  };
  const plany5 = (r, zn) => { const w = []; for (let o = 0; o < 9; o++) for (let g = 0; g < 11; g++) for (let e = 0; e < 4; e++) if (pasuje5(r.szp, plan5(o, g, e), zn, null)) w.push([o, g, e]); return w; };
  function losowaLitera(k, s) { const l = [...new Set(s.sz.flat())].filter(g => !s.zn[g]); if (!l.length) return ''; const g = wybierz(k, l); s.zn[g] = ALF[s.klucz.indexOf(g)]; return `${g}:00 = ${s.zn[g]}`; }
  function krec1(k, co, d) { const r = k.g.r; if (!wGrze(k, 5) || r.kartka !== 1) return nie(''); r.nastawa[co] = (r.nastawa[co] + d + 24) % 24; return tak(''); }
  function nastaw1(k, s, j) { const r = k.g.r; if (!wGrze(k, 5) || r.kartka !== 1) return nie('Ta kartka jest już odczytana.'); if (s !== r.start1 || j !== r.skok) return pomylka(k, S.pomylka[5], null, 'Zły odczyt: wyszedł bełkot z domieszką włoskiego.'); r.kartka = 2; zapisz(k, `Kartka 1: „${r.l1}”`, 'dobry'); return tak('Kartka 1 odczytana.', { traf: true }); }
  function polacz5(k, i, w) {
    const r = k.g.r, s = wGrze(k, 5) && str5(r); if (!s || !s.sz[i] || s.pary[i] || !s.lista.includes(w) || Object.values(s.pary).includes(w)) return nie('Tego nie da się połączyć.'); if (s.sz[i].length !== w.length) return nie('Nie zgadza się liczba liter.');
    if (s.slowa[i] !== w) { (s.pudla[i] = s.pudla[i] || []).push(w); return pomylka(k, S.pomylka[5], null, `To nie ${w}. Sznurek pękł.`); }
    s.pary[i] = w; s.sz[i].forEach((g, j) => { s.zn[g] = w[j]; }); zapisz(k, `Zegary mówią: ${w}.`, 'slad'); if (Object.keys(s.pary).length === s.sz.length) { r.kartka++; zapisz(k, `Kartka ${r.kartka - 1} odczytana.${str5(r) ? ' Następna ma nowy klucz.' : ' Ten sam klucz otwiera plan.'}`, 'dobry'); } plynie(k, 1); return tak(w, { traf: true });
  }
  function litera(k, g) { const r = k.g.r, s = wGrze(k, 5) && str5(r); if (!s || s.zn[g] || !s.sz.flat().includes(g)) return nie('Ta godzina jest już odczytana.'); s.zn[g] = ALF[s.klucz.indexOf(g)]; const t = `${g}:00 = ${s.zn[g]}`; zapisz(k, `Kryptolog z Berna: ${t}`, 'slad'); plac(k, 2); return tak(t); }
  function samogloski(k) { const r = k.g.r, s = wGrze(k, 5) && str5(r); if (!s || s.sam) return nie('To już wiadomo.'); s.sam = SAM.split('').map(c => s.klucz[ALF.indexOf(c)]); const t = 'Samogłoski zaznaczone na czerwono.'; zapisz(k, t, 'slad'); plac(k, 3); return tak(t); }
  function odczytaj5(k, o, g, w) { const r = k.g.r; if (!wGrze(k, 5) || r.kartka !== r.str.length + 2) return nie('Najpierw wcześniejsze kartki.'); if (![o, g, w].every(x => x >= 0)) return nie('Wybierz miejsce, godzinę i wejście.'); if (r.plan.join() !== [o, g, w].join()) return pomylka(k, S.pomylka[5], null, 'Plan mówi co innego.'); const c = k.g.tarcza[k.g.h[5] - 1]; k.g.plan = r.plan.slice(); return mamy(k, `Plan odczytany. Szyfr układał${pl(c, '', 'a')} ${pelne(c)}.`); }

  // ==== 6. KRET: kto wiedział co. Dwie albo trzy wersje tej samej tajemnicy, pary przyjaciół i ostrożny zdrajca =========================================================
  const MIEJSCA6 = ['Port rzeczny', 'Dworzec', 'Muzeum', 'Ogród botaniczny', 'Lodowisko', 'Targ rybny', 'Kaplica', 'Zajezdnia', 'Biblioteka', 'Wesołe miasteczko', 'Basen miejski', 'Cyrk'], RZECZY6 = ['wzorzec czasu', 'skrzynka z zębatkami', 'taśmy z podsłuchu', 'świadek w peruce', 'zapasowe wskazówki', 'lista gości z Góry', 'dziennik zegarmistrza', 'teczka z nakazami'];
  // co wie osoba: własna wersja i wersje przyjaciół
  const wie6 = (r, pr, id) => [...new Set([id].concat(r.pary.filter(p => p.includes(id)).map(p => (p[0] === id ? p[1] : p[0]))).map(x => pr[x]).filter(x => x === 0 || x === 1 || x === 2))];
  function skutek6(k, pr, kret) { const r = k.g.r, w = wie6(r, pr, kret); if (w.length !== 1) return -1; return r.lista.filter(id => wie6(r, pr, id).includes(w[0])).length >= r.prog ? w[0] : -1; }
  const kand6 = k => { const r = k.g.r; return r.lista.filter(id => !r.czysci.includes(id) && k.g.dziennik.every(d => !d.przeciek || d.krag.includes(id)) && r.proby.every(p => skutek6(k, p.pr, id) === p.gdzie)); };
  function runda6(k) { const r = k.g.r; r.miejsca = tasuj(k, MIEJSCA6).slice(0, poz(k, S.wersje)); r.prawda = rzut(k, 0, r.miejsca.length - 1); r.rzecz = RZECZY6[(r.proby.length + r.przes) % 8]; r.pr = {}; }
  ROZDZIALY[6] = {
    start(k) {
      const g = k.g, r = g.r, l = WSZYSCY.slice(0, poz(k, S.biuro)).map(z => z.id), pod = l.filter(id => g.dziennik.every(d => !d.przeciek || d.krag.includes(id))); g.kret = wybierz(k, pod); r.h = r.h0 = Math.max(r.h, 2 * S.doba + 1); g.dziennik.forEach(d => { d.jaw = true; });
      Object.assign(r, { lista: l, prog: poz(k, S.ostrozny), pary: [], proby: [], czysci: [], wina: [], znak: {}, przes: rzut(k, 0, 7), udane: 0 }); const t = tasuj(k, l); for (let i = 0; i < poz(k, S.pary6); i++) r.pary.push([t[2 * i], t[2 * i + 1]]);
      if (r.tal.wstep) { const c = wybierz(k, l.filter(id => id !== g.kret)); r.czysci.push(c); zapisz(k, `Tadeusz: „${pelne(czl(c))}: dwadzieścia lat w aktach i ani jednej plamy”.`, 'dobry'); } g.tarcza[g.h[6] - 1] = Object.assign({}, czl(g.kret), { kret: true }); runda6(k);
    },
    cele: k => { const r = k.g.r; return [{ t: 'Wskaż kreta', jest: r.faza === 'stempel' ? 1 : 0, cel: 1, ok: r.faza === 'stempel', tekst: r.faza === 'stempel' ? 'mamy' : `${poz(k, S.biuro)} osób` }, { t: 'Dodatkowo: bezpieczne przesyłki', jest: r.udane || 0, cel: 2, ok: (r.udane || 0) >= 2 }]; },
    wskaz(k) { const g = k.g, r = g.r, l = tasuj(k, r.lista.filter(id => id !== g.kret && !r.czysci.includes(id))).slice(0, 2); if (!l.length) return ''; r.czysci.push(...l); return `Czyste są: ${l.map(id => pelne(czl(id))).join(', ')}.`; },
    bot(k) {
      const r = k.g.r;
      while (wGrze(k, 6)) {
        const C = kand6(k); if (r.tal.wskaz && r.proby.length) { podpowiedz(k); continue; }
        if (r.proby.length >= 2 && (C.length === 1 || r.h <= S.doba)) { oskarz6(k, wybierz(k, C)); continue; } if (C.length === 2 && r.h > S.przeswietl && r.h < 2 * S.doba && r.proby.length >= 2) { przeswietl(k, C[0]); continue; }
        let naj = null; for (let i = 0; i < 3; i++) { const pr = {}; const t = tasuj(k, r.lista), w3 = r.miejsca.length, n = rzut(k, 2, w3); t.forEach((id, j) => { if (pr[id] !== undefined) return; pr[id] = szansa(k, 0.08) ? null : (r.prawda + j % n) % w3; if (szansa(k, 0.8)) r.pary.filter(p => p.includes(id)).forEach(p => { pr[p[0]] = pr[p[1]] = pr[id]; }); });
          const w = {}; C.forEach(c => { const s = skutek6(k, pr, c); w[s] = (w[s] || 0) + 1; }); const oc = Object.values(w).reduce((a, x) => a + x * x, 0) / C.length, ud = r.lista.filter(id => pr[id] === r.prawda).length >= 3 ? 1 - (w[r.prawda] || 0) / C.length : 0, v = -oc + ud * 0.35; if (!naj || v > naj.v) naj = { v, pr }; }
        rozdaj6(k, naj.pr);
      }
    }
  };
  const cenaDoby = k => cena(k, S.doba);
  // układanie kopert przed świtem: nic nie kosztuje; bez id zbiera wszystkie
  function daj6(k, id, i) { const r = k.g.r; if (!wGrze(k, 6)) return nie('Teraz nie można.'); if (!id) r.pr = {}; else if (!r.lista.includes(id) || !r.miejsca[i]) return nie('Nie ma takiej koperty.'); else if (r.pr[id] === i) delete r.pr[id]; else r.pr[id] = i; return tak(''); }
  function rozdaj6(k, pr) {
    const g = k.g, r = g.r; if (!wGrze(k, 6)) return nie('Teraz nie można.'); const p = {}; r.lista.forEach(id => { p[id] = r.miejsca[pr[id]] ? pr[id] : null; }); if (!Object.values(p).some(x => x !== null)) return nie('Ktoś musi dostać jakąś wersję.');
    const gdzie = skutek6(k, p, g.kret), przy = r.lista.filter(id => p[id] === r.prawda).length, ud = gdzie !== r.prawda && przy >= 3; if (ud) r.udane++;
    const t = `${gdzie < 0 ? 'Cisza. Nikt się nie pojawił.' : `Ludzie Dwunastej stali o świcie tu: ${r.miejsca[gdzie]}.`} ${ud ? 'Przesyłka dojechała' : przy < 3 ? 'Przesyłka została w sejfie: za mało ludzi znało prawdę' : 'Przesyłka przepadła'} (${r.rzecz}).`;
    r.proby.push({ pr: p, gdzie, prawda: r.prawda, miejsca: r.miejsca, ud, rzecz: r.rzecz }); zapisz(k, `Próba ${r.proby.length}. ${t}`, gdzie < 0 ? '' : 'slad'); runda6(k); plac(k, S.doba); return tak(t, { gdzie });
  }
  function przeswietl(k, id) { const g = k.g, r = g.r; if (!wGrze(k, 6) || !r.lista.includes(id) || r.czysci.includes(id) || r.wina.includes(id)) return nie('To już wiadomo.'); const w = id === g.kret; (w ? r.wina : r.czysci).push(id); const t = `${pelne(czl(id))}: ${w ? 'konto w banku, o którym nikt nie wiedział.' : 'nic poza trzema mandatami i chórem.'}`; zapisz(k, t, w ? 'slad' : 'dobry'); plynie(k, S.przeswietl); return tak(t); }
  function oskarz6(k, id) {
    const g = k.g, r = g.r, o = czl(id); if (!wGrze(k, 6) || !o) return nie('Teraz nie można.'); if (r.proby.length < 2) return nie('Prokurator chce najpierw dwóch prób.'); if (r.czysci.includes(id)) return nie('Ta osoba jest czysta.');
    if (id !== g.kret) { r.czysci.push(id); if (g.zespol[id]) g.zespol[id].nie = true; return pomylka(k, S.pomylka[6], o, `${pelne(o)} oddaje legitymację i wychodzi bez słowa.`); }
    r.udane += Math.floor(r.h / S.doba); g.minuty += Math.min(3, r.udane); return mamy(k, `${pelne(o)}: zegarek pod mankietem, numer starty pilnikiem.`, Math.max(1, medal(k) - (r.udane < 2 ? 1 : 0)));
  }

  // ==== 7. GÓRA: okrągły stół, dwanaście krzeseł, rozmowy przy kominku i śmigłowce ===========================================================================
  const wPrawo = (a, b) => ((b - a) % 12 + 12) % 12;
  // zdanie z: { typ, a, b, d, v }; P(id) → godzina, 0 = bez zegarka, undefined = jeszcze nieustalone
  function zOk(z, P) {
    const a = P(z.a), b = z.b === undefined ? 1 : P(z.b); if (a === undefined) return true; if (z.typ === 'brak') return a === 0; if (a === 0) return false; if (z.typ === 'jest') return true; if (z.typ === 'dok') return a === z.d; if (z.typ === 'pol') return (a <= 6) === z.v; if (z.typ === 'parz') return (a % 2 === 0) === z.v; if (z.typ === 'nr') return ([1, 11].includes(wPrawo(a, z.d))) === z.v;
    if (b === undefined) return true; if (b === 0) return false; if (z.typ === 'naprz') return wPrawo(a, b) === 6; if (z.typ === 'obok') return [1, 11].includes(wPrawo(a, b)); if (z.typ === 'dyst') return wPrawo(a, b) === z.d; return a > b;
  }
  // liczenie ustawień: stol { godzina: id }, wolne godziny, osoby; lim rozwiązań; zad = dodatkowe zdania
  function ustaw7(T, zd, lim, wym) {
    const godz = T.wolne, os = T.osoby, P = {}, wyn = []; let wez = 0; Object.entries(T.stale).forEach(([h, id]) => { P[id] = Number(h); }); const poP = id => P[id], tyczy = {}; zd.forEach(z => { [z.a, z.b].forEach(x => { if (x !== undefined) (tyczy[x] = tyczy[x] || []).push(z); }); });
    const jest = new Set(zd.filter(z => z.typ !== 'brak').flatMap(z => [z.a, z.b]).filter(x => os.includes(x))), dz = {}; os.forEach(o => { dz[o] = godz.filter(h => { P[o] = h; const w = (tyczy[o] || []).every(z => zOk(z, poP)); delete P[o]; return w; }); if (!jest.has(o)) dz[o].push(0); if ((tyczy[o] || []).some(z => z.typ === 'brak')) dz[o] = [0]; }); if (wym) dz[wym[0]] = dz[wym[0]].filter(h => h === wym[1]);
    const zaj = {}; let brak = os.length - godz.length;
    const idz = ile => {
      if (wyn.length >= lim || ++wez > 6000) return; if (!ile) { wyn.push(Object.assign({}, P)); return; } let naj = null, nl;
      for (const o of os) { if (P[o] !== undefined) continue; const l = dz[o].filter(h => (h ? !zaj[h] : brak > 0) && (P[o] = h, (tyczy[o] || []).every(z => zOk(z, poP)))); delete P[o]; if (!l.length) return; if (!naj || l.length < nl.length) { naj = o; nl = l; if (l.length === 1) break; } }
      for (const h of nl) { P[naj] = h; if (h) zaj[h] = 1; else brak--; idz(ile - 1); if (h) delete zaj[h]; else brak++; delete P[naj]; if (wyn.length >= lim) return; }
    };
    idz(os.length); wyn.urwane = wez > 6000; return wyn;
  }
  // rozumowanie bota: wykreślanie krzeseł osobie po osobie, bez przeglądania wszystkich ustawień
  function wykresl7(r, zd) {
    const T = stol7(r), D = {}, st = Object.fromEntries(Object.entries(r.stale).map(([h, id]) => [id, [Number(h)]])), jest = new Set(zd.filter(z => z.typ !== 'brak').flatMap(z => [z.a, z.b])), dom = id => D[id] || st[id] || [0]; let zm = true; T.osoby.forEach(o => { D[o] = T.wolne.concat(jest.has(o) ? [] : 0); });
    const tnij = (o, f) => { if (!D[o]) return; const n = D[o].filter(f); if (n.length && n.length < D[o].length) { D[o] = n; zm = true; } };
    while (zm) { zm = false;
      for (const z of zd) { if (z.b === undefined) { tnij(z.a, h => zOk(z, () => h)); continue; } tnij(z.a, h => dom(z.b).some(q => zOk(z, id => (id === z.a ? h : q)))); tnij(z.b, q => dom(z.a).some(h => zOk(z, id => (id === z.a ? h : q)))); }
      for (const o of T.osoby) if (D[o].length === 1 && D[o][0]) for (const q of T.osoby) if (q !== o) tnij(q, h => h !== D[o][0]);
      for (const h of T.wolne) { const c = T.osoby.filter(o => D[o].includes(h)); if (c.length === 1) tnij(c[0], x => x === h); } }
    return Object.fromEntries(T.osoby.map(o => [o, new Set(D[o])]));
  }
  function losujZdania(k, r, m) {   // m: id → godzina (0 = obcy)
    const im = id => pelne(r.lud[id]), cz = Object.keys(m).filter(id => m[id]), w = [], zn = Object.keys(r.stale).map(Number), nieznani = cz.filter(id => !zn.includes(m[id]));
    const dod = z => { if (!w.some(x => x.t === z.t)) w.push(Object.assign({ jaw: false }, z)); };
    for (const a of nieznani) for (const b of cz) { if (a === b) continue; const d = wPrawo(m[a], m[b]);
      if (d === 6) dod({ typ: 'naprz', a, b, t: `Naprzeciw siebie: ${im(a)} i ${im(b)}.` }); else if (d === 1 || d === 11) dod({ typ: 'obok', a, b, t: `Ramię w ramię: ${im(a)} i ${im(b)}.` }); else if (d < 6) dod({ typ: 'dyst', a, b, d, t: `${im(b)} siedzi ${d} ${KG.odmiana(d, 'krzesło', 'krzesła', 'krzeseł')} w prawo od: ${im(a)}.` });
      if (m[a] > m[b] && !zn.includes(m[b])) dod({ typ: 'wyzej', a, b, t: `Wyższy numer ma ${im(a)}, niższy ${im(b)}.` }); }
    for (const a of nieznani) { dod({ typ: 'pol', a, v: m[a] <= 6, t: `${im(a)}: ${m[a] <= 6 ? 'prawa połowa tarczy, od 1 do 6' : 'lewa połowa tarczy, od 7 do 12'}.` }); dod({ typ: 'parz', a, v: m[a] % 2 === 0, t: `${im(a)}: numer ${m[a] % 2 ? 'nieparzysty' : 'parzysty'}.` }); const h = wybierz(k, zn.length ? zn : [12]); dod({ typ: 'nr', a, d: h, v: [1, 11].includes(wPrawo(m[a], h)), t: `${im(a)}: ${[1, 11].includes(wPrawo(m[a], h)) ? 'obok' : 'nie obok'} numeru ${h}.` }); }
    for (const a in m) if (!m[a]) dod({ typ: 'brak', a, t: `${im(a)}: na nadgarstku nic, nawet śladu po pasku.` });
    return w;
  }
  // mocnych zdań (krzesła, naprzeciw, obok) jest tylko kilka, resztę trzeba składać ze słabszych
  function przesiej7(k, l) { const M7 = poz(k, S.zdania7), il = {}; return l.filter(z => { const g = ['naprz', 'obok', 'dyst'].includes(z.typ) ? 'mocne' : z.typ === 'wyzej' ? 'wyzej' : z.typ === 'brak' ? 'brak' : 'u' + z.a; il[g] = (il[g] || 0) + 1; return il[g] <= (g === 'mocne' ? M7 : g === 'wyzej' ? 7 : g === 'brak' ? 2 : 1); }); }
  const stol7 = r => ({ stale: r.stale, wolne: r.godz.filter(h => !r.stale[h]), osoby: r.goscie.filter(id => !Object.values(r.stale).includes(id) && !r.obcy.includes(id)) });
  function kolka7(k) {   // goście dzielą się na cztery kółka; w każdym pada zdanie o kimś z tego kółka
    const r = k.g.r, wolne = r.goscie.filter(id => !r.poza.includes(id)), t = tasuj(k, wolne), n = Math.min(4, Math.max(1, Math.floor(t.length / 2))), kol = Array.from({ length: n }, () => []); t.forEach((id, i) => kol[i % n].push(id)); const uz = [];
    r.kolka = kol.map(l => { const c = r.zdania.map((z, i) => i).filter(i => !r.zdania[i].jaw && !uz.includes(i) && (l.includes(r.zdania[i].a) || l.includes(r.zdania[i].b))); if (!c.length) return { l, z: -1, o: null }; const i = wybierz(k, c), z = r.zdania[i]; uz.push(i); return { l, z: i, o: l.includes(z.a) ? z.a : z.b }; });
  }
  ROZDZIALY[7] = {
    start(k) {
      const g = k.g, r = g.r, zostaja = [1, 2, 3, 4, 5, 6].filter(n => g.los[g.h[n]] === 'obserwacja'), znane = [1, 2, 3, 4, 5, 6].filter(n => g.los[g.h[n]] && g.los[g.h[n]] !== 'obserwacja');
      for (;;) {
        r.lud = {}; r.stale = {}; const zaj = g.znajomi.concat(g.tarcza.filter(Boolean)), tar = Array(12).fill(null); znane.forEach(n => { const h = g.h[n], o = g.tarcza[h - 1]; tar[h - 1] = o; r.lud[o.id] = o; r.stale[h] = o.id; });
        // dawni sprawcy pod obserwacją siedzą na swoich miejscach; Dwunasty numer ma ktoś znajomy z wcześniejszych rozdziałów
        zostaja.forEach(n => { tar[g.h[n] - 1] = g.tarcza[g.h[n] - 1]; }); const zn = tasuj(k, g.znajomi), obcy = []; tar[11] = zn[0]; const wol = []; for (let i = 0; i < 11; i++) if (!tar[i]) wol.push(i); wol.forEach((i, q) => { tar[i] = q < 2 && zn[q + 1] ? zn[q + 1] : osoba(k, zaj); });
        for (let i = 0; i < poz(k, S.obcy7); i++) obcy.push(i < 2 && zn[3 + i] ? zn[3 + i] : osoba(k, zaj)); const m = {}; tar.forEach((o, i) => { r.lud[o.id] = o; m[o.id] = i + 1; }); obcy.forEach(o => { r.lud[o.id] = o; m[o.id] = 0; });
        r.godz = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; r.m = m; r.obcy = []; r.poza = []; r.goscie = tasuj(k, Object.keys(m).filter(id => !Object.values(r.stale).includes(id))); r.zdania = przesiej7(k, tasuj(k, losujZdania(k, r, m))); const W = ustaw7(stol7(r), r.zdania, 2); if (W.length !== 1 || W.urwane) continue; g.tarcza = tar; break;
      }
      const uk = [1, 2, 3, 4, 5, 6].filter(n => g.los[g.h[n]] === 'uklad'); let dar = uk.length + (r.tal.wstep ? 3 : 0); r.zdania.forEach(z => { if (dar > 0 && z.typ !== 'brak') { dar--; z.jaw = true; zapisz(k, z.t, 'slad'); } });
      r.ile = r.goscie.filter(id => r.m[id]).length; // ile zdań naprawdę potrzeba: zdejmujemy po jednym, dopóki rozwiązanie jest jedno
      let zd = r.zdania.slice(); for (const z of r.zdania) { if (z.jaw) continue; const b = zd.filter(x => x !== z), w = ustaw7(stol7(r), b, 2); if (w.length === 1 && !w.urwane) zd = b; }
      r.h = r.h0 = Math.max(r.h + (r.ile - 6) * 2, zd.filter(z => !z.jaw).length + 2); r.zdem = []; r.zbiegli = []; const kand = tasuj(k, r.goscie.filter(id => r.m[id] !== 12)).slice(0, 6); r.rozklad = kand.map((id, i) => ({ id, h: Math.max(1, Math.round(r.h0 * 0.62 - i * r.h0 * 0.1)), jest: false })); kolka7(k);
    },
    cele: k => { const r = k.g.r, u = poz(k, S.ucieczki); if (r.faza === 'odprawa') return [{ t: 'Zdemaskuj całą tarczę', jest: 0, cel: 6, ok: false }, { t: 'Znajdź osobę z numerem 12', jest: 0, cel: 1, ok: false, tekst: 'nieznana' }]; return [{ t: 'Zdemaskuj gości z zegarkami', jest: r.zdem.length, cel: r.ile - r.zbiegli.length, ok: r.zdem.length >= r.ile - r.zbiegli.length }, { t: 'Znajdź osobę z numerem 12', jest: r.zdem.some(id => r.m[id] === 12) ? 1 : 0, cel: 1, ok: r.zdem.some(id => r.m[id] === 12), tekst: r.zdem.some(id => r.m[id] === 12) ? 'mamy' : 'nieznana' }, { t: 'Uciekli śmigłowcem', jest: r.zbiegli.length, cel: u, ok: false, tekst: `${r.zbiegli.length}, najwyżej ${u}`, zle: r.zbiegli.length > 0, p: r.zbiegli.length / (u + 1) }]; },
    wskaz(k) { const r = k.g.r, c = r.goscie.filter(id => r.m[id] && !r.zdem.includes(id) && !r.poza.includes(id) && r.m[id] !== 12); if (!c.length) return ''; const id = wybierz(k, c), t = `${pelne(r.lud[id])}: zegarek numer ${r.m[id]}.`; r.zdania.push({ typ: 'dok', a: id, d: r.m[id], t, jaw: true }); return t; },
    bot(k) {
      const r = k.g.r;
      while (wGrze(k, 7)) {
        const zd = wiedza7(r), m = wykresl7(r, zd), T = stol7(r); if (r.tal.wskaz) { podpowiedz(k); continue; } const pew = T.osoby.filter(o => !r.poza.includes(o) && m[o].size === 1 && ![...m[o]][0] === false);
        if (pew.length) { zdemaskuj(k, pew[0], [...m[pew[0]]][0]); continue; }
        if (r.h <= 1) { const o = T.osoby.filter(x => !r.poza.includes(x)).sort((a, b) => m[a].size - m[b].size)[0], l = [...m[o]].filter(Boolean); if (!l.length) { sluchaj(k, 0); continue; } zdemaskuj(k, o, wybierz(k, l)); continue; }
        const pil = id => { const o = r.rozklad.find(x => x.id === id && !x.jest); return o ? 1.6 : 1; }, l = r.kolka.map((c, i) => ({ i, v: c.z < 0 || !c.o ? 0 : m[c.o] ? Math.log(1 + m[c.o].size) * pil(c.o) * (m[c.o].size > 1 ? 1 : 0.2) + (Object.values(r.stale).includes(c.o) ? -1 : 0) : 0.1 })).sort((a, b) => b.v - a.v)[0];
        if (l.v > 0) sluchaj(k, l.i); else { const o = T.osoby.filter(x => !r.poza.includes(x) && m[x].has(0) && m[x].size > 1)[0]; if (o) kelner(k, o); else sluchaj(k, 0); }
      }
    }
  };
  const wiedza7 = r => r.zdania.filter(z => z.jaw);
  function sluchaj(k, i) { const r = k.g.r, c = wGrze(k, 7) && r.kolka[i]; if (!c) return nie('Teraz nie można.'); let t; if (c.z < 0) t = 'Rozmawiają o śniegu. Naprawdę o śniegu.'; else { const z = r.zdania[c.z]; z.jaw = true; t = z.t; zapisz(k, t, 'slad'); } plac(k, 1); if (wGrze(k, 7)) kolka7(k); return tak(t); }
  function kelner(k, id) { const r = k.g.r; if (!wGrze(k, 7) || !r.goscie.includes(id) || r.poza.includes(id) || r.obcy.includes(id)) return nie('Teraz nie można.'); const m = !!r.m[id], t = `${pelne(r.lud[id])}: ${m ? 'pod mankietem zegarek z numerem. Numeru nie widać.' : 'pusty nadgarstek i plama po winie.'}`; r.zdania.push(m ? { typ: 'jest', a: id, t, jaw: true } : { typ: 'brak', a: id, t, jaw: true }); if (!m) r.obcy.push(id); zapisz(k, t, 'slad'); plynie(k, 2); if (wGrze(k, 7)) kolka7(k); return tak(t); }
  function zdemaskuj(k, id, h) {
    const g = k.g, r = g.r, o = r.lud && r.lud[id]; if (!wGrze(k, 7) || !o || !r.goscie.includes(id) || r.poza.includes(id)) return nie('Tej osoby nie ma na sali.'); if (r.stale[h]) return nie('To krzesło ma już nazwisko.');
    if (r.m[id] !== h) { const nv = !r.m[id]; if (nv) r.obcy.push(id); return pomylka(k, S.pomylka[7], nv ? o : null, nv ? `${pelne(o)} nie ma zegarka. Ma za to adwokata.` : `${pelne(o)} nie siedzi pod numerem ${h}.`); }
    r.stale[h] = id; r.zdem.push(id); r.poza.push(id); g.los[h] = 'areszt'; zapisz(k, `Numer ${h}: ${pelne(o)}.`, 'dobry'); r.kolka.forEach(c => { c.l = c.l.filter(x => x !== id); }); return koniec7(k) || tak(`Numer ${h}: ${pelne(o)}.`, { traf: true });
  }
  function koniec7(k) { const g = k.g, r = g.r, zost = r.goscie.filter(id => r.m[id] && !r.zdem.includes(id) && !r.zbiegli.includes(id)); if (zost.length || k.wynik) return null; const w = g.tarcza[11]; g.fakty[6].jaw = true; g.minuty += r.zdem.length; g.zapas = Math.min(3, Math.floor(r.h / 4)); const t = `Tarcza pełna. Pod dwunastką siedział${pl(w, '', 'a')} ${pelne(w)}, twarz z rozdziału ${w.nr}.`; r.fin = t; zapisz(k, t, 'dobry'); KG.wygrana(k, r.zbiegli.length === 0 ? medal(k) : Math.min(2, medal(k)), t); return tak(t, { traf: true, koniec: true }); }
  function odloty(k) {
    const g = k.g, r = g.r; for (const x of r.rozklad || []) { if (x.jest || r.h > x.h || k.wynik) continue; x.jest = true; if (r.poza.includes(x.id)) continue; const o = r.lud[x.id]; r.poza.push(x.id); if (!r.m[x.id]) { if (!r.obcy.includes(x.id)) { r.obcy.push(x.id); r.zdania.push({ typ: 'brak', a: x.id, t: '', jaw: true, po: true }); } zapisz(k, `Śmigłowiec zabrał: ${pelne(o)}. Na granicy: zwykły zegarek, bez numeru.`); }
      else { const h = r.m[x.id]; r.stale[h] = x.id; r.zbiegli.push(x.id); g.los[h] = 'zbieg'; r.bledy++; zapisz(k, `Śmigłowiec zabrał: ${pelne(o)}. Za późno: numer ${h}.`, 'zly'); if (r.zbiegli.length > poz(k, S.ucieczki)) { KG.porazka(k, PORAZKI[7]); return; } koniec7(k); } }
  }

  // ==== 8. PÓŁNOC: cztery zamki czerwonego zegara ================================================================================================================
  const KABLE = [['czerwony', '#d8433b'], ['niebieski', '#3f74c9'], ['zielony', '#3d9a5b'], ['żółty', '#e2b23a'], ['biały', '#f4efe2'], ['czarny', '#24221f'], ['fioletowy', '#8a5bb5'], ['pomarańczowy', '#e07b2c']], WZORY = ['gładki', 'w paski', 'w kropki'];
  const GLOSY = {
    pol: c => [c.i < 4 ? 'Jest po lewej stronie.' : 'Jest po prawej stronie.', x => (x.i < 4) === (c.i < 4)], brzeg: c => [[0, 7].includes(c.i) ? 'Jest z brzegu.' : 'Nie jest z brzegu.', x => [0, 7].includes(x.i) === [0, 7].includes(c.i)], wzor: c => [`Jest ${WZORY[c.w]}.`, x => x.w === c.w], parz: c => [c.i % 2 ? 'Miejsce parzyste.' : 'Miejsce nieparzyste.', x => x.i % 2 === c.i % 2],
    gruby: c => [c.g ? 'Jest gruby.' : 'Jest cienki.', x => x.g === c.g], kolory: (c, k) => { const l = tasuj(k, [0, 1, 2, 3, 4, 5, 6, 7].filter(x => x !== c.k)).slice(0, 3).concat(c.k).sort(); return [`Kolor: ${lub(l.map(i => KABLE[i][0]))}.`, x => l.includes(x.k)]; }, plomba: c => [c.p ? 'Ma plombę.' : 'Nie ma plomby.', x => x.p === c.p]
  };
  const bfs8 = (kola, a, b) => { const q = [[a, []]], by = { [a.join()]: 1 }; while (q.length) { const [s, d] = q.shift(); if (s.join() === b.join()) return d; if (d.length > 9) continue; kola.forEach((x, i) => { const n = [(s[0] + x[0] + 24) % 12, (s[1] + x[1] + 24) % 12]; if (!by[n.join()]) { by[n.join()] = 1; q.push([n, d.concat(i)]); } }); } return null; };
  const ocen8 = (kod, p) => { const na = p.filter((x, i) => kod[i] === x).length; return [na, p.filter(x => kod.includes(x)).length - na]; };
  const KODY = (() => { const w = [], idz = l => { if (l.length === 4) { w.push(l); return; } for (let i = 1; i <= 8; i++) if (!l.includes(i)) idz(l.concat(i)); }; idz([]); return w; })();
  const sprawaH = (g, n) => g.h[n] % 12;
  ROZDZIALY[8] = {
    start(k) {
      const g = k.g, r = g.r, n = poz(k, S.nastawy); r.h = r.h0 = r.h0 + Math.round(KG.ogr(g.minuty, -4, 24) * 0.35) - 3; g.fakty.forEach(f => { f.jaw = true; });
      r.a = { wyjete: [], ok: false }; r.b = { cele: [[1, 2], [3, 4], [5, 6]].slice(0, n), et: 0, ok: false, ruchy: 0 };
      for (;;) { const kola = [[1, 0], [0, 1]].map(([a, b]) => [a * rzut(k, 1, 3) + rzut(k, 0, 1) * 2, b * rzut(k, 1, 3) + rzut(k, 0, 1) * 5]).concat([[-1, rzut(k, 1, 4)], [rzut(k, 2, 5), -rzut(k, 1, 3)]]); let s = [rzut(k, 0, 11), rzut(k, 0, 11)]; const s0 = s, d = r.b.cele.map(c => { const e = c.map(x => sprawaH(g, x)), w = bfs8(kola, s, e); s = e; return w ? w.length : 99; }); let zawsze = true; for (let i = 0; i < 12 && zawsze; i++) if (!bfs8(kola, [i, 0], [0, 0]) || !bfs8(kola, [0, i], [0, 0])) zawsze = false; if (!zawsze || d.some(x => x < 3 || x > 6)) continue; r.b.kola = tasuj(k, kola); r.b.stan = s0; r.h = r.h0 = Math.max(r.h, 17 + d.reduce((a, x) => a + x, 0)); break; }
      r.skokH = 10; r.nastSkok = r.h - 10; r.c = { kod: wybierz(k, KODY).slice(), proby: [], rady: [], ok: false, wpis: [] };
      const zyw = g.naukowcy.filter(x => x.ok), rady = [[...Array(8).keys()].map(i => i + 1).filter(x => !r.c.kod.includes(x))].flatMap(l => tasuj(k, l)); zyw.forEach((x, i) => { const t = i < 2 ? { t: `W kodzie nie ma cyfry ${rady[i]}.`, typ: 'nie', v: rady[i] } : i === 2 ? { t: `Pierwsza cyfra jest ${r.c.kod[0] % 2 ? 'nieparzysta' : 'parzysta'}.`, typ: 'parz', v: r.c.kod[0] % 2 } : i === 3 ? { t: `Ostatnia cyfra jest ${r.c.kod[3] > 4 ? 'większa od 4' : 'nie większa od 4'}.`, typ: 'duza', v: r.c.kod[3] > 4 } : i === 4 ? { t: `W kodzie jest cyfra ${r.c.kod[2]}.`, typ: 'jest', v: r.c.kod[2] } : { t: `Druga cyfra jest ${r.c.kod[1] > r.c.kod[2] ? 'większa' : 'mniejsza'} od trzeciej.`, typ: 'por', v: r.c.kod[1] > r.c.kod[2] }; r.c.rady.push(Object.assign(t, { kto: pelne(x), nauka: x.nauka })); });
      for (;;) {
        const kol = tasuj(k, [0, 1, 2, 3, 4, 5, 6, 7]), kb = kol.map((x, i) => ({ i, k: x, w: rzut(k, 0, 2), g: rzut(k, 0, 1), p: rzut(k, 0, 1) })), c = wybierz(k, kb), typy = tasuj(k, Object.keys(GLOSY)).slice(0, 6);
        const l = [1, 2, 3, 4, 5, 6].map((n6, i) => { const h = g.h[n6], o = g.tarcza[h - 1], st = ['uklad', 'zbieg'].includes(g.los[h]) ? g.los[h] : 'areszt', [t, f] = GLOSY[typy[i]](c, k); let zd = t, ok = kb.filter(f).map(x => x.i); if (st !== 'uklad') { zd = null; for (let q = 0; q < 12 && !zd; q++) { const f0 = kb[rzut(k, 0, 7)], [t2, f2] = GLOSY[typy[i]](f0, k); if (!f2(c)) { zd = t2; ok = kb.filter(x => !f2(x)).map(x => x.i); } } } return { im: o.im, na: o.na, o: h, st, t: zd, ok, jaw: false }; });
        if (l.some(x => !x.t || x.ok.length > 7) || kb.filter(x => l.every(q => q.ok.includes(x.i))).length !== 1) continue; r.d = { kable: kb, dobry: c.i, glosy: l, ciete: [], ok: false }; break;
      }
      if (r.tal.wstep) r.d.glosy.slice(0, 2).forEach(x => { x.jaw = true; });
    },
    cele: k => { const r = k.g.r, a = r.a || { wyjete: [] }, b = r.b || { et: 0, cele: { length: poz(k, S.nastawy) } }; return [{ t: 'Śruby w dobrej kolejności', jest: a.wyjete.length, cel: 6, ok: !!a.ok }, { t: 'Wskazówki na godzinach sprawców', jest: b.et, cel: b.cele.length, ok: !!b.ok }, { t: 'Zamek na cztery cyfry', jest: r.c && r.c.ok ? 1 : 0, cel: 1, ok: !!(r.c && r.c.ok), tekst: r.c && r.c.ok ? 'otwarty' : 'zamknięty' }, { t: 'Właściwy kabel', jest: r.d && r.d.ok ? 1 : 0, cel: 1, ok: !!(r.d && r.d.ok), tekst: r.d && r.d.ok ? 'przecięty' : 'jeden z ośmiu' }]; },
    wskaz(k) { const c = k.g.r.c; if (c.ok) return ''; const i = rzut(k, 0, 3); c.rady.push({ typ: 'dok', p: i, v: c.kod[i], t: `${['Pierwsza', 'Druga', 'Trzecia', 'Czwarta'][i]} cyfra to ${c.kod[i]}.`, kto: 'Yuki Hamada' }); return c.rady[c.rady.length - 1].t; },
    bot(k) {
      const g = k.g, r = g.r;
      while (!k.wynik && r.faza === 'gra') {
        if (!r.b.ok) { const d = bfs8(r.b.kola, r.b.stan, r.b.cele[r.b.et].map(x => sprawaH(g, x))); kolo(k, d && d.length ? d[0] : 0); continue; }
        if (!r.a.ok) { const P = PERM.filter(p => g.fakty.every(f => faktOk(f, p))); sruba(k, P[0][r.a.wyjete.length]); continue; }
        if (!r.c.ok) { if (r.tal.wskaz) { podpowiedz(k); continue; } zamek(k, wybierz(k, kody8(r))); continue; }
        const C = r.d.kable.filter(x => !r.d.ciete.includes(x.i) && r.d.glosy.every(q => !q.jaw || q.ok.includes(x.i))), nz = r.d.glosy.filter(q => !q.jaw); if (C.length === 1 || !nz.length || r.h <= 2 || (C.length === 2 && r.h > 6)) kabel(k, wybierz(k, C).i); else glos(k, r.d.glosy.indexOf(nz[0]));
      }
      if (r.faza === 'final') final(k, wybierz(k, ['sad', 'gazety', 'kieszen']));
    }
  };
  const radaOk = (x, p) => x.typ === 'nie' ? !p.includes(x.v) : x.typ === 'jest' ? p.includes(x.v) : x.typ === 'parz' ? p[0] % 2 === x.v : x.typ === 'duza' ? (p[3] > 4) === x.v : x.typ === 'por' ? (p[1] > p[2]) === x.v : p[x.p] === x.v;
  const kody8 = r => KODY.filter(p => r.c.rady.every(x => radaOk(x, p)) && r.c.proby.every(q => ocen8(p, q.p).join() === q.o.join()));
  const w8 = (k, co) => !k.wynik && k.g.r.nr === 8 && k.g.r.faza === 'gra' && !k.g.r[co].ok;
  function zamknij8(k) { const r = k.g.r; if (r.faza === 'gra' && !k.wynik && r.a.ok && r.b.ok && r.c.ok && r.d.ok) { r.faza = 'final'; r.medal = medal(k); r.zost = r.h; zapisz(k, `Zegar stoi. Zostało ${r.h} min.`, 'dobry'); } }
  function sruba(k, i) { const r = k.g.r; if (!w8(k, 'a') || !SRUBY[i] || r.a.wyjete.includes(i)) return nie('Ta śruba już wyszła.'); if (k.g.kolej[r.a.wyjete.length] !== i) return pomylka(k, 4, null, `Śruba ${SRUBY[i].n} ani drgnie, za to coś zabrzęczało.`); r.a.wyjete.push(i); if (r.a.wyjete.length === 6) { r.a.ok = true; zapisz(k, 'Śruby wyjęte.', 'dobry'); } plynie(k, 1); zamknij8(k); return tak(`Śruba ${SRUBY[i].n} wyszła.`, { traf: true }); }
  function kolo(k, i) { const g = k.g, r = g.r, b = r.b; if (!w8(k, 'b') || !b.kola[i]) return nie('Wskazówki już stoją.'); b.stan = [0, 1].map(j => (b.stan[j] + b.kola[i][j] + 24) % 12); b.ruchy++; const e = b.cele[b.et].map(x => sprawaH(g, x)); let t = ''; if (b.stan.join() === e.join()) { b.et++; t = `Nastawa ${b.et} z ${b.cele.length} trzyma.`; if (b.et === b.cele.length) b.ok = true; zapisz(k, t, 'dobry'); } plynie(k, 1); zamknij8(k); return tak(t, { traf: !!t }); }
  function przeskok(k) { const r = k.g.r; if (!r.b) return; while (r.h > 0 && r.h <= r.nastSkok) { r.nastSkok -= r.skokH; if (!r.b.ok) { r.b.stan = [(r.b.stan[0] + 1) % 12, r.b.stan[1]]; zapisz(k, 'Mechanizm przeskoczył: mała wskazówka o godzinę dalej.', 'zly'); } } }
  function zamek(k, p) { const r = k.g.r, c = r.c; if (!w8(k, 'c')) return nie('Zamek jest otwarty.'); if (!Array.isArray(p) || p.length !== 4 || new Set(p).size !== 4 || p.some(x => !(x >= 1 && x <= 8))) return nie('Cztery różne cyfry od 1 do 8.'); const o = ocen8(c.kod, p); c.proby.push({ p: p.slice(), o }); if (o[0] === 4) { c.ok = true; zapisz(k, `Zamek otwarty: ${p.join(' ')}.`, 'dobry'); } plynie(k, 3); zamknij8(k); return tak(o[0] === 4 ? 'Zamek otwarty.' : `Na miejscu: ${o[0]}. W złym miejscu: ${o[1]}.`, { traf: o[0] === 4 }); }
  function glos(k, i) { const r = k.g.r, x = w8(k, 'd') && r.d.glosy[i]; if (!x || x.jaw) return nie('To już padło.'); x.jaw = true; zapisz(k, `${x.im} ${x.na}: „${x.t}”`, x.st); plac(k, 2); return tak(x.t); }
  function kabel(k, i) { const r = k.g.r, d = r.d; if (!w8(k, 'd') || !d.kable[i] || d.ciete.includes(i)) return nie('Ten kabel jest już przecięty.'); d.ciete.push(i); if (i !== d.dobry) return pomylka(k, 5, null, `Kabel ${KABLE[d.kable[i].k][0]} był od dzwonka. Dzwoni.`); d.ok = true; zapisz(k, `Kabel ${KABLE[d.kable[i].k][0]} przecięty.`, 'dobry'); zamknij8(k); return tak('To był ten kabel.', { traf: true }); }
  const FINALY = { sad: ['Oddaj tarczę sądowi', 'Dwanaście zegarków trafia do depozytu, dwanaście nazwisk na wokandę.'], gazety: ['Opublikuj wszystko', 'Całe akta idą do gazet. Razem z twoimi pomyłkami.'], kieszen: ['Schowaj dwunasty zegarek', 'Nikt nie wie, że chodzi. Nikt oprócz ciebie.'] };
  function final(k, co) { const r = k.g.r; if (k.wynik || r.faza !== 'final' || !FINALY[co]) return nie('Jeszcze nie teraz.'); k.g.final = co; KG.wygrana(k, r.medal, `Czerwony zegar stanął ${r.zost} min przed północą. ${FINALY[co][1]}`); return tak(''); }

  // ---- Zakończenie ------------------------------------------------------------------------------------------------------------------------------------------------------
  function bilans(k) { const g = k.g, l = Object.values(g.los), il = x => l.filter(y => y === x).length; return { areszt: il('areszt'), uklad: il('uklad'), wolni: il('obserwacja') + il('zbieg'), uklady: Object.keys(g.los).filter(h => g.los[h] === 'uklad' && g.tarcza[h - 1]).map(h => pelne(g.tarcza[h - 1])), zbiegli: Object.keys(g.los).filter(h => g.los[h] === 'zbieg' && g.tarcza[h - 1]).map(h => pelne(g.tarcza[h - 1])), nauka: g.naukowcy.filter(x => x.ok).length, stracone: g.naukowcy.filter(x => !x.ok).map(pelne), niewinni: g.niewinni, szef: g.tarcza[11], kret: czl(g.kret), kretLos: g.los[g.h[6]] }; }
  function zakonczenie(k) { const b = bilans(k), f = k.g.final; return f === 'kieszen' ? (b.niewinni.length + b.wolni >= 3 ? 'Trzynasta godzina' : 'Zegarek w szufladzie') : f === 'gazety' ? (b.niewinni.length >= 3 ? 'Dwie winne tarcze' : 'Otwarta tarcza') : b.wolni >= 2 ? 'Zegar chodzi dalej' : b.uklad >= 3 ? 'Pożyczony czas' : 'Zegar stoi'; }
  const ZAKONCZENIA = {
    'Zegar stoi': 'Proces trwa siedem tygodni i kończy się punktualnie. Na sali wisi czerwony zegar z wyjętym mechanizmem. Zwiedzający pytają, czy jest zepsuty.',
    'Pożyczony czas': 'Proces jest krótki, bo połowa świadków to dawni oskarżeni. Każdy ma nowe nazwisko, nowy adres i stary zwyczaj spoglądania na nadgarstek.',
    'Zegar chodzi dalej': 'Wyroki zapadają, ale przy stole na Górze ktoś znowu odkurzył krzesła. W lutym przychodzi kartka: „Do jedenastu też umiemy liczyć”.',
    'Otwarta tarcza': 'Gazety drukują akta przez dwanaście dni, po jednej godzinie dziennie. Dziennik czasu atomowego ma pierwszy raz w historii nakład wieczorny.',
    'Dwie winne tarcze': 'Gazety drukują wszystko, także listę osób oskarżonych przez pomyłkę. Dwunasta dostaje wyroki, a wydział komisję śledczą. Obie sprawy budzą podobne zainteresowanie.',
    'Trzynasta godzina': 'Zegarek z numerem dwanaście chodzi w twojej kieszeni. Wiosną przychodzi pierwszy list zaadresowany po prostu: „Do Dwunastej”. Odpowiadasz.',
    'Zegarek w szufladzie': 'Zegarek z numerem dwanaście leży w szufladzie gabinetu 412. Co wieczór sprawdzasz, czy stoi. Na razie stoi.'
  };
  function epilog(k) {
    const g = k.g, b = bilans(k), t = zakonczenie(k), z = [`„${t}”. ${ZAKONCZENIA[t]}`]; const w = b.szef; z.push(`Dwunasty numer nosił${pl(w, '', 'a')} ${pelne(w)}, ${zawod(w)} ze zdjęcia, które wisiało na tablicy od rozdziału ${w.nr}.`);
    z.push(b.nauka >= 6 ? 'Cała szóstka naukowców wróciła do pracy. Pierwszego stycznia dodali jedną sekundę, z okazji.' : `Do pracy wróciło ${b.nauka} z 6 naukowców. ${b.stracone.length ? `Biurka puste do dziś: ${b.stracone.join(', ')}.` : ''}`);
    z.push(`${pelne(b.kret)}, ${b.kret.rola}: ${b.kretLos === 'uklad' ? 'zeznania za wolność. Na korytarzu nikt nie odpowiada na „dzień dobry”.' : b.kretLos === 'obserwacja' ? `${pl(b.kret, 'zdjęty', 'zdjęta')} z Góry razem z resztą.` : 'wyrok i cela z widokiem na wieżę zegarową.'}`);
    if (b.uklady.length) z.push(`Na wolności dzięki układom: ${b.uklady.join(', ')}.`); if (b.zbiegli.length) z.push(`Śmigłowcem uciekli: ${b.zbiegli.join(', ')}.`);
    z.push(b.niewinni.length ? `Niesłusznie oskarżeni: ${b.niewinni.map(x => pelne(x)).join(', ')}. Każde z nich dostało list z przeprosinami i nikt na niego nie odpisał.` : 'Nikt nie został oskarżony przez pomyłkę. W archiwum założono na to nową, pustą teczkę.'); return z.join('\n\n');
  }

  // ---- Interfejs kampanii -------------------------------------------------------------------------------------------------------------------------------------------------
  function bot(k) {
    const g = k.g; if (g.r.faza === 'odprawa') { const w = wolni(k), wag = { tanio: 3, start: 3, lot: k.nr === 2 || k.nr === 4 ? 3 : 2, blad: 2, wskaz: 3, wstep: 2, stempel: 1, ostatnia: 3 }, l = []; while (l.length < 2) { const x = KG.zWag(k, w.filter(i => !l.includes(i)).map(i => [i, wag[czl(i).tal]])); l.push(x); } odprawa(k, l); }
    ROZDZIALY[k.nr].bot(k); if (g.r.faza === 'stempel' && !k.wynik) stempluj(k, wybierz(k, ['areszt', 'areszt', 'uklad', 'obserwacja']));
  }
  function kontrola(k) { const g = k.g, r = g.r; if (r.h < 0) return 'ujemny czas'; if (g.tarcza.length !== 12) return 'zła tarcza'; if (Object.values(g.h).length !== 6) return 'złe godziny'; if (r.faza !== 'odprawa' && r.nr !== k.nr) return 'zły rozdział'; const p = PERM.filter(q => g.fakty.every(f => faktOk(f, q))); return p.length === 1 && p[0].join() === g.kolej.join() ? null : 'śruby bez jednego rozwiązania'; }
  KG.gra('zegar', {
    nowa, zacznij, cele: k => ROZDZIALY[k.nr].cele(k), epilog, bot, kontrola,
    // ruchy
    odprawa, podpowiedz, stempluj, badaj, obserwuj, jadalnia, odloz, oskarz1, swiadek, rys, lec, aresztuj, pytaj3, slad3, sprzecznosc, meldunek, krata, notuj, wyslij, odprawaZespolu, czekaj, krec1, nastaw1, polacz5, litera, samogloski, odczytaj5, daj6, rozdaj6, przeswietl, oskarz6, sluchaj, kelner, zdemaskuj, sruba, kolo, zamek, glos, kabel, final,
    // odczyty dla ekranu i testów
    S, KRAJE, ZESPOL, INNI, TALENTY, STEMPLE, SRUBY, SALE, SLOTY, MIASTA, M, KONT, LOT, SPOSOBY, NAUKI, ILE, ALF, SAM, OBIEKTY5, GODZ5, WEJSCIA5, str5, KABLE, WZORY, FINALY, ZWYCZAJE, czl, wolni, pelne, zawod, pl, cena, cenaDoby, jedn, poz, nieGra, WSZYSCY, ZAWODY, cechy1, zeznanie, zdanie3, ile3, sprzeczne, dolot, lotH, wie6, bilans, zakonczenie,
    test: { kand1, przeciecie, dokad, hip3, rozklad4, ukladanki5, plany5, kand6, ustaw7, stol7, wiedza7, wykresl7, kody8, faktOk, PERM, bfs8 }
  });
})(typeof window !== 'undefined' ? window : globalThis);
