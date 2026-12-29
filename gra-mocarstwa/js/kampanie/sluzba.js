// ============================================================================
//  MOCARSTWA – kampania „Tajna służba” (id sluzba): turowe skradanie na planach budynków i łamanie szyfrów. Zasady, bez DOM (działa w Node).
//  Szkielet: js/kampanie/rdzen.js. Ekran: sluzba-ekran.js, wygląd: sluzba.css.
//
//  Rozdziały: 1 kancelaria (skradanie), 2 dworzec albo poczta (szyfry, ciemność, pies), 3 ambasada (strefa gości, mundury, kamery, klisza na dwa zdjęcia),
//  4 kret (oznaczone wersje notatek, bez planu budynku), 5 nocny pociąg (dach, tunele, odczepiane wagony), 6 łaźnia i instytut (para, fałszywka, która zmienia
//  straż), 7 Dom Wachlarza (dwa piętra, zmiana warty, cele do wyboru), 8 miasto (ogonek ludzi, Cień, trzy wyjścia o różnych godzinach).
//
//  Stan k.g = { faza: 'biuro' | 'akcja' | 'kret' | 'decyzja', etap (1–2, tylko rozdział 6),
//    ekipa: { id: { stan: 'ok' | 'ujety' | 'odszedl' | 'kret', zm: ile akcji z rzędu } }, slad (suma alarmów), premia (godziny na następną naradę),
//    wyb: { …decyzje z całej kampanii… }, dom: [], b: narada, a: akcja, m: sprawa kreta }
//  Narada b = { godz, dep: [depesze], kup: { rzecz: ile }, skl: [agenci], ile, wej: { agent: 0 | 1 }, kand, fal, kart }
//  Depesza = { typ, tyt, wstep, jawny, szyfr, klucz, pr (ustawienia gracza), rozw, podp, daje }
//  Akcja a = { plan, t (wiersze planu), lacza, tura, limit, alarm, maxAl, ag: [agenci], straz: [], kam: [], psy w straz (typ pies), rz: [rzeczy], cyw: [ludzie do
//    wyprowadzenia], tasma: [meldunki], … }. Miejsca na planie to jedna liczba i = y * szerokość + x.
//  Pola planu: # ściana, R regał (zasłania), m niski mebel, . podłoga, : cień, , strefa gości, D drzwi, % zamek zwykły, & stalowy, $ na kod, S szafa, E wyjście,
//    s i t schody, w woda, ^ dach wagonu, H drabinka, spacja pustka. Małe litery i cyfry to punkty tras i miejsca na rzeczy.
// ============================================================================
(function (global) {
  'use strict';
  const KG = global.Mocarstwa.KG, { los, szansa, rzut, wybierz, tasuj, ogr, odmiana } = KG;

  // ---- Liczby do strojenia: [łatwy, średni, trudny, legenda] ------------------------------------------------------------------------------------------
  const L = {
    trasy: [3, 2, 1, 1], zasieg: [4, 5, 5, 6], blisko: 3.2, ciemno: 2, kamera: 6, sluch: 4, bieg: 3, halasBiegu: 4, halasMonety: 6, sen: 7, obserwacja: 3,
    alarmy: [6, 4, 3, 3], godziny: [12, 8, 7, 5],
    //            1   2   3   –   5   6a  6b  7   8
    limit: { 1: [30, 26, 20, 16], 2: [32, 28, 20, 18], 3: [36, 26, 12, 8], 5: [34, 34, 34, 34], 61: [28, 22, 18, 17], 62: [44, 32, 28, 26], 7: [50, 38, 35, 32], 8: [42, 41, 37, 32] },
    straz: { 1: [2, 2, 2, 3], 2: [2, 3, 4, 5], 3: [2, 4, 6, 6], 5: [2, 4, 5, 6], 61: [2, 2, 3, 3], 62: [2, 3, 4, 4], 7: [3, 4, 5, 5], 8: [2, 3, 3, 4] },
    kretDni: [6, 4, 3, 3], kretBledy: [1, 0, 0, 0], falszProg: [3, 4, 4, 5], domPotrzeba: [5, 5, 6, 7]
  };
  const PP = (k, l) => l[KG.POZIOMY[k.poz].nr];

  // ---- Ludzie --------------------------------------------------------------------------------------------------------------------------------------------------
  const AGENCI = {
    wtorek:    { n: 'Pan Wtorek', um: 'Włamywacz', kr: 4, op: 'Zwykły zamek otwiera za 1 krok, stalowy za 3. Kartotekę i celę otwiera dwa razy szybciej.', bio: 'Pracuje tylko we wtorki. Kalendarz prowadzi sam.' },
    oui:       { n: 'Madame Oui', um: 'Rozmowa', kr: 4, op: 'Dwa razy w akcji zagaduje strażnika z 3 pól: stoi 2 tury i patrzy tylko na nią.', bio: 'Zna siedem języków. W każdym mówi „tak” i nic z tego nie wynika.' },
    szwaczka:  { n: 'Szwaczka', um: 'Przebrania', kr: 4, op: 'Zaczyna w mundurze. W szafie przebiera się od nowa za 1 krok.', bio: 'Uszyła mundury trzech armii. Dwie z nich nadal nie zapłaciły.' },
    listonosz: { n: 'Listonosz', um: 'Nogi', kr: 5, op: 'Ma 5 kroków. Bieg słychać tylko z 2 pól.', bio: 'Trzydzieści lat ucieczki przed psami. Psy wspominają go dobrze.' },
    zero:      { n: 'Kuzyn Zero', um: 'Technik', kr: 4, op: 'Wyłącza kamerę z 5 pól. Zamek na kod otwiera za 2 kroki bez kodu.', bio: 'Niczyj kuzyn. Podał to w formularzu i tak zostało.' },
    golab:     { n: 'Gołąb', um: 'Wentylacja', kr: 5, op: 'Ma 5 kroków i przechodzi przez niskie meble, pod nimi go nie widać.', bio: 'Waży tyle co mokry płaszcz. Najlepiej czuje się pod stołem.' },
    cisza:     { n: 'Doktor Cisza', um: 'Usypianie', kr: 4, op: 'Ma 2 własne dawki. Uśpieni przez niego śpią do końca akcji.', bio: 'Anestezjolog. Pacjenci chwalą go rzadko, bo spali.' },
    echo:      { n: 'Echo', um: 'Brzuchomówczyni', kr: 4, op: 'Co 3 tury odzywa się z dowolnego miejsca do 7 pól: idzie tam najbliższy strażnik.', bio: 'Występowała z lalką. Lalka odeszła do konkurencji.' },
    luneta:    { n: 'Babcia Luneta', um: 'Obserwacja', kr: 3, op: 'Słyszy kroki z 9 pól i poznaje trasę strażnika po jednej turze.', bio: 'Z okna na trzecim piętrze widziała już wszystko. Prosi, żeby się odsunąć.' },
    hrabia:    { n: 'Hrabia Burek', um: 'Psy i ogony', kr: 4, op: 'Psy go lubią i nie szczekają. Ludzie, których prowadzi, nie spowalniają go.', bio: 'Tytuł kupił razem z budą. Buda była ładniejsza.' },
    prakt:     { n: 'Praktykant', um: 'Zastępstwo', kr: 4, op: 'Nic nie umie, ale zawsze jest.', bio: 'Przyszedł w sprawie ogłoszenia o sprzedaży roweru.' },
    prakt2:    { n: 'Drugi praktykant', um: 'Zastępstwo', kr: 4, op: 'Nic nie umie, ale zawsze jest.', bio: 'Kolega pierwszego. Rower był jego.' },
    prakt3:    { n: 'Trzecia praktykantka', um: 'Zastępstwo', kr: 4, op: 'Nic nie umie, ale zawsze jest.', bio: 'Przyszła odebrać rower. Została do końca kwartału.' }
  };
  const PRAKT = ['prakt', 'prakt2', 'prakt3'];
  const BIURO = {
    przecinek: { n: 'Pan Przecinek', um: 'Archiwista', bio: 'Poprawia szyfrogramy ołówkiem.' },
    halo:      { n: 'Telefonistka Halo', um: 'Centrala', bio: 'Łączy rozmowy i czasem ludzi.' },
    minus:     { n: 'Księgowy Minus', um: 'Kasa', bio: 'Rozlicza agentów z guzików.' },
    gazeta:    { n: 'Pani Gazeta', um: 'Kiosk', bio: 'Jedyna osoba w służbie, która coś sprzedaje.' }
  };
  const OSOBA = id => AGENCI[id] || BIURO[id];
  const SEKRETY = { przecinek: 'pisze anonimowe recenzje kawiarni', halo: 'dzwoni do matki i słucha, jak matka milczy', minus: 'gra na loterii i odlicza ją sobie od pensji', gazeta: 'czyta horoskopy i ręcznie poprawia swój', wtorek: 'w czwartki uczy się tanga', oui: 'mówi „nie” do lustra, dla wprawy', szwaczka: 'odwiedza dawnego męża i zszywa mu firanki', listonosz: 'dokarmia psa, który go kiedyś ugryzł', zero: 'zamawia budzenie w hotelu, w którym nie mieszka', golab: 'zjeżdża windą towarową dla przyjemności', cisza: 'śpiewa w chórze, bardzo głośno', echo: 'kłóci się z automatem biletowym na dwa głosy' };
  const MOWA = {
    wtorek:    { start: ['Dziś nie jest wtorek. Liczę nadgodziny.', 'Drzwi stąd wyglądają na uprzejme.'], zamek: ['Zamek z promocji.', 'Otwarte. Szkoda takiego klucza.'], szafa: ['W szafie jest futro. Futro mnie nie lubi.'], zabral: ['Mam. Lekkie jak na tyle zachodu.'], alarm: ['To nie ja. Ja jestem we wtorki.'], ujety: ['Proszę zapisać: zatrzymany w środę.'], wyszedl: ['Wyszedłem drzwiami. Czuję się dziwnie.'], uspil: ['Śpi. Buty mu poluzowałem.'], podejrz: ['Ktoś spojrzał. Udaję wieszak.'] },
    oui:       { start: ['Oui.', 'Mam trzy historie i jedną broszkę.'], zamek: ['Drzwi też lubią, gdy się je poprosi.'], szafa: ['Szafa. Trzecia w tym miesiącu.'], zabral: ['Wzięłam. Proszę mi nie dziękować na piśmie.'], alarm: ['On krzyczy. To niegrzeczne.'], ujety: ['Panowie, najpierw kawa, potem kajdanki.'], wyszedl: ['Jestem na ulicy. Pada elegancko.'], uspil: ['Słuchał mnie i zasnął. Bywało gorzej.'], podejrz: ['Spojrzał. Odwzajemniłam.'], zagad: ['Opowiadam mu o Lizbonie. Nigdy tam nie byłam.'] },
    szwaczka:  { start: ['Mundur leży dobrze. Guzik na zapas mam w ustach.'], zamek: ['Agrafka. Zawsze agrafka.'], szafa: ['W szafie są mole. Zapisuję to jako straty.'], zabral: ['Schowałam pod podszewkę.'], alarm: ['Poznał szew. Fachowiec.'], ujety: ['Uwaga na rękaw, jest tylko sfastrygowany.'], wyszedl: ['Wyszłam. Mundur do prania.'], uspil: ['Śpi. Przyszyłam mu guzik.'], podejrz: ['Patrzy na mankiet. Wiedziałam, że mankiet.'] },
    listonosz: { start: ['Dwa piętra, trzy skrzynki, zero psów. Oby.'], zamek: ['Zostawiłbym awizo, ale trudno.'], szafa: ['Kładę się na płasko, jak druk.'], zabral: ['Przesyłka przyjęta.'], alarm: ['Adresat nie życzy sobie przesyłki!'], ujety: ['Zwrot do nadawcy.'], wyszedl: ['Doręczone.'], uspil: ['Śpi jak urząd w piątek.'], podejrz: ['Udaję, że szukam numeru domu.'] },
    zero:      { start: ['Prąd w ścianach jest trzyfazowy. Ściany w porządku.'], zamek: ['Ten zamek ma mniej pamięci niż mój zegarek.'], szafa: ['Szafa bez gniazdka. Barbarzyństwo.'], zabral: ['Mam. Analogowe. Uroczo.'], alarm: ['Włączyli coś. Ja tego nie dotykałem.'], ujety: ['Kuzynowi proszę nie mówić. Nie mam kuzyna.'], wyszedl: ['Na zewnątrz. Zasięg wrócił.'], uspil: ['Wyłączyłem go. Zrestartuje się sam.'], podejrz: ['Wykrył mnie. Z marginesem błędu.'], kamera: ['Kamera ogląda teraz wczorajszy dzień.'] },
    golab:     { start: ['Jest kurz. Dobry kurz, stary.'], zamek: ['Zmieściłbym się pod spodem, ale niech będzie.'], szafa: ['Szafa? Za przestronnie.'], zabral: ['Mam. Niosę w zębach.'], alarm: ['Zobaczyli mnie! Zwykle biorą mnie za torbę.'], ujety: ['Trzymają mnie jedną ręką. Upokarzające.'], wyszedl: ['Wyszedłem przez okienko na mleko.'], uspil: ['Skoczyłem mu na plecy. Usiadł i zasnął.'], podejrz: ['Szuka mnie za wysoko.'] },
    cisza:     { start: ['Proszę liczyć od dziesięciu w dół.'], zamek: ['Operacja się udała, drzwi żyją.'], szafa: ['Czekam. Jestem w tym po specjalizacji.'], zabral: ['Usunięte. Bez powikłań.'], alarm: ['Pacjent pobudzony.'], ujety: ['Zapiszcie w karcie: zatrzymanie krążenia agenta.'], wyszedl: ['Wypis ze szpitala o czasie.'], uspil: ['Obudzi się wypoczęty. Rachunek wyślę.'], podejrz: ['Zauważył objawy.'] },
    echo:      { start: ['Wchodzimy. (Wchodzimy.)'], zamek: ['Skrzypnęło. To nie ja, ja robię lepsze skrzypnięcia.'], szafa: ['Proszę pukać. (Zajęte.)'], zabral: ['Mam to. (Ma to.)'], alarm: ['Krzyczą. Fałszują.'], ujety: ['Puśćcie ją! Puśćcie mnie! Puśćcie nas!'], wyszedl: ['Jestem na zewnątrz. (Na zewnątrz.)'], uspil: ['Zaśpiewałam mu pod ucho.'], podejrz: ['Usłyszał za dużo głosów.'], glos: ['Szafa mówi mu, że jest głodna.', 'Z korytarza woła go matka.'] },
    luneta:    { start: ['Widzę ich. Ten z lewej nie dosypia.'], zamek: ['Tym samym drutem robię na drutach.'], szafa: ['Posiedzę. Kolana też wolą siedzieć.'], zabral: ['Mam w torebce, obok landrynek.'], alarm: ['Krzyczy na starszą osobę. Zapamiętam.'], ujety: ['Najpierw usiądę, potem mnie zatrzymacie.'], wyszedl: ['Wyszłam. Autobus za cztery minuty.'], uspil: ['Dałam mu landrynkę. Tę drugą.'], podejrz: ['Patrzy w moje okno.'] },
    hrabia:    { start: ['Hrabia wchodzi pierwszy. Potem pies, gdyby był.'], zamek: ['Drzwi otwarto przede mną. Tak powinno być zawsze.'], szafa: ['Szafa bez herbu. Zniosę to.'], zabral: ['Aport.'], alarm: ['Szczekają. Tym razem ludzie.'], ujety: ['Proszę o celę z widokiem na park.'], wyszedl: ['Hrabia wyszedł na spacer.'], uspil: ['Leży. Dobry strażnik.'], podejrz: ['Węszy. Nieudolnie.'] },
    prakt:     { start: ['Czy to się liczy do praktyk?'], zamek: ['Otworzyłem! Czy tak miało być?'], szafa: ['Ciemno tu. Czy mogę zapalić światło?'], zabral: ['Mam to, o czym nie wolno mówić przez radio.'], alarm: ['Ktoś krzyczy. Czy odkrzyknąć?'], ujety: ['Powiedziałem im, że przyszedłem po rower.'], wyszedl: ['Wyszedłem. Zapomniałem czapki.'], uspil: ['Zasnął! Przeprosiłem go.'], podejrz: ['Pomachałem mu. Niedobrze?'] }
  };
  MOWA.prakt2 = MOWA.prakt3 = MOWA.prakt;

  const STRAZNICY = ['Bruno', 'Otto', 'Kasper', 'Gerda', 'Leon', 'Ignacy', 'Matylda', 'Walter', 'Hugo', 'Ludwika', 'Teofil', 'Rocco', 'Irma', 'Boris', 'Gaspar', 'Helmut', 'Zenobia', 'Pavel', 'Nestor', 'Dagny', 'Fabrizio', 'Olaf', 'Rufin', 'Selma', 'Ambroży', 'Klemens', 'Viggo', 'Tekla', 'Emil', 'Rozalia'];
  // Cechy strażników: zmieniają zasięg, tempo albo cierpliwość; widać je po rozpoznaniu trasy
  const CECHY = {
    zwykly: { n: 'bez uwag', w: 5 }, krotki: { n: 'krótkowidz: zasięg −1', w: 2 }, bystry: { n: 'bystre oko: zasięg +1', w: 1 }, len: { n: 'leniwy: idzie 1 pole na turę', w: 2 },
    ciekawski: { n: 'ciekawski: sprawdza o 2 tury dłużej', w: 1.5 }, gadula: { n: 'gaduła: zagadany stoi dwa razy dłużej', w: 1.5 }
  };

  // ---- Sprzęt na naradzie: koszt w godzinach ----------------------------------------------------------------------------------------------------------------
  const SPRZET = {
    rekonesans: { n: 'Rekonesans', ik: 'oko', g: 2, max: 4, op: 'Jedna trasa strażnika od początku na planie.' },
    krople:     { n: 'Krople nasenne', ik: 'krople', g: 2, max: 3, op: 'Jedna dawka: strażnik od tyłu lub z boku zasypia na 7 tur.' },
    monety:     { n: 'Monety', ik: 'moneta', g: 1, max: 2, op: 'Dwie sztuki do rzucania. Dwie masz zawsze.' },
    wytrych:    { n: 'Zestaw wytrychów', ik: 'wytrych', g: 2, max: 1, op: 'Każdy otwiera zwykły zamek za 3 kroki.' },
    mundur:     { n: 'Mundur', ik: 'mundur', g: 3, max: 2, op: 'Do założenia w akcji za 1 krok.' },
    bateria:    { n: 'Magnes', ik: 'magnes', g: 2, max: 2, op: 'Raz wyłącza kamerę z 4 pól. Każdy umie.' },
    kielbasa:   { n: 'Kiełbasa', ik: 'kielbasa', g: 1, max: 2, op: 'Jeden pies zajęty do końca akcji.' },
    kawa:       { n: 'Termos kawy', ik: 'kawa', g: 3, max: 1, op: 'Każdy ma o 1 krok więcej przez 10 tur.' },
    zegarek:    { n: 'Wcześniejszy wyjazd', ik: 'zegar', g: 2, max: 2, op: 'O 3 tury więcej do końca akcji.' }
  };

  // ---- Plany -----------------------------------------------------------------------------------------------------------------------------------------------------
  // s: trasy strażników (punkty; cyfra po punkcie = ile tur stoi; a>ES = posterunek patrzący na przemian), o: trasa oficera, p: psy, k: kamery punkt>kierunki
  const PLANY = {
    kancelaria: { n: 'Kancelaria „Pióro i Syn”', t: ['################', '#E..#a....b#..1#', '#...D..mm..D...#', '#S..#..mm..#.mS#', '#...#4....5#..c#', '##D###D######%##', '#d......e......#', '#..R..mm..R...f#', '#S.R..mm..R6.S.#', '#E...........g.#', '################'],
      s: ['a b1 5 4', 'd e f g', 'c b', 'g e'], p: ['d g'], k: ['c>NW'] },
    redakcja: { n: 'Redakcja „Echa Poranka”', t: ['################', '#1..D....a#S...#', '#.m.#.mm..D..b.#', '#S..#.mm..#.m..#', '##%##....5#.m.4#', '#c..D....d###D##', '#...#.mm.......#', '#.R.#.mm..e...S#', '#.R.##D####..mm#', '#6..f...E#g....E', '################'],
      s: ['a d1 5', 'c1 f', 'b e g', 'e d'], p: ['c f'], k: ['a>WS'] },
    dworzec: { n: 'Dworzec Zachodni', t: ['################', '#E..a.....D..7S#', '#..mm.mm..#.mm.#', '#.b......c##D###', '#R.RRR.RRR.....#', '#:1::2::3:.#S.8#', '#::h::::::d%...#', '#:4::5::6:.#.mm#', '#R.RRR.RRR.##D##', '#E....e.....f.S#', '################'],
      s: ['a c1 b', 'd e f1', 'h d', 'f c', 'b e', 'c d1'], p: ['c e', 'b e'], k: ['c>WS'] },
    poczta: { n: 'Poczta Główna', t: ['################', '#E.a..#S.7#..8S#', '#.mmm.D...%.mm.#', '#.....#####....#', '#b.mm....c.##D##', '#..mm.:::......#', '#R.RR.:1:.RR.2:#', '#:3:d.:::.:4:::#', '#:::R.RR.eR:::5#', '#E..f....6:::gS#', '################'],
      s: ['a b1 c', 'e f1', 'g c1', 'd e', 'c a', 'd b'], p: ['f c', 'e g'], k: ['c>WS'] },
    ambasada: { n: 'Ambasada, dom główny', t: ['################', '#1..#a...#S..2.#', '#.m.$....&...m.#', '#S..#.mm.#b....#', '##%##.mm.####D##', '#c..D...d..e..S#', '#.3.#....R.....#', '######D####D####', '#E,,,,,,mm#4..f#', '#,mm,g,,,,D.mmE#', '################'],
      s: ['a d1', 'e d c', 'b e1', 'f e', 'c a', 'd b1'], o: 'g d', p: [], k: ['e>WN', 'a>SW', 'b>EN'] },
    skrzydlo: { n: 'Ambasada, skrzydło letnie', t: ['################', '#E,,,g,,#a..D.1#', '#,mm,,,,D.m.#.S#', '#,,,,,,,#.m.%..#', '##D####D##.b####', '#f....c....d..h#', '#.mm#%######&#$#', '#4..#..3#S....e#', '#.m.D..S#..mm2.#', '#E.5#...#......#', '################'],
      s: ['a b1', 'f c d', 'e1 h', 'b d', 'c a', 'd h1'], o: 'g c', p: [], k: ['h>WS', 'a>SE', 'e>WS'] },
    laznia: { n: 'Łaźnia Miejska', t: ['################', '#E..#..ww..#..S#', '#...D..ww..D...#', '#S..#......#.m.#', '#.m.#..ww..#a..#', '##D##..ww..##D##', '#...b......c...#', '#.1.#..ww..#..2#', '#...D..ww..D...#', '#S.3#..d...#e.E#', '################'],
      s: ['b c d', 'a c1 e', 'd b1'], p: [], k: [], para: ['5,1 5,8', '9,8 9,2', '3,6 12,6'] },
    instytut: { n: 'Instytut Ciszy', t: ['################', '#E..a..#1..#.2S#', '#.RR...$...&...#', '#.RR.R.#.m.#.m.#', '#......#..b###D#', '##D######%##...#', '#c......d..D.e.#', '#.mm#%####.#.mm#', '#.mm#..S3#.#.mm#', '#E.4#...f%.#5.E#', '################'],
      s: ['a c', 'c d1', 'e1 d', 'b>NW', 'f>NW'], p: ['d e', 'a c'], k: ['d>EW', 'e>NW'] },
    laboratorium: { n: 'Instytut, dział parasolek', t: ['################', '#E.a.#S.1.#2..S#', '#.mm.%....&..m.#', '#.mm.#.mm.#....#', '#....D..b.##$###', '##D####D##c....#', '#..d........R..#', '#.R.R##%###.R.e#', '#.R.R#3..S#....#', '#E..f....4#.5.E#', '################'],
      s: ['a d f', 'd c1', 'c e', 'b a1', 'f d'], p: ['d e', 'f d'], k: ['c>WS', 'b>NW'] },
    parter: { n: 'Dom Wachlarza', t: ['################', '#E..#a...b#S..4#', '#...D.mm..D..m.#', '#S..#.mm..#....#', '##D##....##%####', '#c....d.......s#', '#.RR.####&###..#', '#.RR.#1..D..#.e#', '#t...#.mS#5.#..#', '#E.f.$...#..#.E#', '################'],
      pietro: ['################', '#2..#S....#..3.#', '#.m.%..g..$....#', '#...#.mm..#.mm.#', '##D##.mm..##D###', '#h......i.....s#', '#..R####D##....#', '#S.R#.....#.m.k#', '#t..D.mm.6#.m..#', '#..l#S....D...S#', '################'],
      s: ['c d1 e', 'g i', 'a b d', 'h l i', 'k i1', 'f c', 'i h'], s2: ['e f', 'i h1', 'd c', 'k i', 'h g', 'a d', 'l i'], p: [], k: ['d>EW', 'i>WE'] },
    starowka: { n: 'Stare Miasto', t: ['################', '#E..a....S#..1.#', '#.##.###..D.##.#', '#.##2###.b..##.#', '#..........c...#', '#.###S##.###.#.#', '#d###.3#.###.#4#', '#......#.:::..e#', '#.##.#..f:w:.#.#', '#5##.S.#.:::.#E#', '#E.......g..S..#', '################'],
      s: ['a c1 d', 'e c', 'g f b', 'd g', 'c e g'], p: [], k: [], lampy: 'a b c d e g 1 4' },
    nadrzecze: { n: 'Nadrzecze', t: ['################', '#E.a.#..1.S.#..#', '#.##.#.###..#.2#', '#.##...###.b...#', '#3##.#.....##.##', '#....D.:::.##..#', '#.##.#.:w:..c..#', '#.##S#.:::.##.4#', '#d......e..##..#', '#.#.###.##....##', '#5..S##..E.f..E#', '################'],
      s: ['a d1 e', 'b c', 'f e', 'c f1', 'd a'], p: [], k: [], lampy: 'a b c d e f 1 4' }
  };
  // Wagony (10 pól); między nimi pomost z drabinką. Wiersz 0 to dach.
  const WAGONY = {
    bagaz:  { n: 'Bagażowy', t: ['##########', '#R:R:RR:7#', '#::::::::#', '#R:RR:R::#', 'Da::::::bD', '#:S:R:R:R#', '##########'] },
    sypial: { n: 'Sypialny', t: ['##########', '#m.#m1#.m#', '#..#..#..#', '##D##D#D##', 'Da......bD', '#...S....#', '##########'] },
    zwykly: { n: 'Druga klasa', t: ['##########', '#mm.mm.mm#', '#........#', '#mm.mm.mm#', 'Da......bD', '#..S..R7.#', '##########'] },
    pocz:   { n: 'Pocztowy', t: ['##########', '#R.7#..R.#', '#...D....#', '#R.R#.R..#', 'Da......bD', '#.R...S..#', '##########'] },
    resta:  { n: 'Restauracyjny', t: ['##########', '#.mm..mm.#', '#.8......#', '#.mm..mm.#', 'Da......bD', '#.S....R.#', '##########'] },
    salon:  { n: 'Salonka', t: ['##########', '#.m#1..m.#', '#..%.....#', '#D###%####', 'Da......bD', '#S.......#', '##########'] },
    kusz:   { n: 'Kuszetki', t: ['##########', '#m.#.m#m.#', '#..#..#1.#', '#D##D###D#', 'Da......bD', '#....S...#', '##########'] }
  };

  // ---- Drobiazgi na planach (zadania dodatkowe) i treść depesz ----------------------------------------------------------------------------------------------
  const GRATKI = ['skrzynka cygar z podwójnym dnem', 'srebrna papierośnica z cudzymi inicjałami', 'album ze zdjęciami strażników na urlopie', 'pieczątka „TAJNE”', 'pieczątka „JUŻ NIE TAJNE”', 'butelka wina z numerem konta na etykiecie', 'pudełko spinek podsłuchowych', 'notes z długami karcianymi', 'mapa toalet w budynkach rządowych', 'lista gości, których nie było', 'rachunek za trzysta kapeluszy', 'klucz do nieistniejącego pokoju', 'maszynka do ostrzenia ołówków z nadajnikiem', 'wieczne pióro, które nie jest wieczne', 'teczka „Różne”', 'puszka herbatników pełna pieczęci', 'metronom z ukrytą kliszą', 'spis psów służbowych', 'para rękawiczek na lewą rękę', 'legitymacja wydana na nazwisko „Jakieś”', 'kaseta z nagraniem ciszy', 'podręcznik do rozmów o pogodzie'];
  const LICZBY = ['ZERO', 'JEDEN', 'DWA', 'TRZY', 'CZTERY', 'PIEC', 'SZESC', 'SIEDEM', 'OSIEM', 'DZIEWIEC'];
  const T_SKRYTKA = ['PACZKA LEZY W SKRYTCE NUMER {N} NIE POTRZASAC', 'SKRYTKA {N} PROSZE NIE PYTAC CO W NIEJ TYKA', 'ODBIOR SKRYTKA {N} PAN W KAPELUSZU WYJECHAL', 'KLUCZ PASUJE DO KAZDEJ ALE BIERZ TYLKO {N}', 'NUMER {N} RESZTA SKRYTEK HALASUJE'];
  const T_TRASA = ['STROZ CHODZI TA SAMA DROGA BO INNEJ NIE ZNA', 'WARTA MA OBCHOD CO KWADRANS I NOWE BUTY', 'DOZORCA ZAWSZE SKRECA PRZY PIECU BO ZIMNO', 'NOCNA ZMIANA CHODZI W KOLKO I NARZEKA', 'STRAZNIK LICZY KROKI NA GLOS I GUBI SIE PO STU'];
  const T_KOD = ['ZAMEK W GABINECIE KOD {A} {B} {C} NIE ZAPISYWAC', 'NOWY KOD TO {A} {B} {C} STARY ZNALA SPRZATACZKA', 'AMBASADOR ZAPOMNIAL WIEC PRZYPOMINAM {A} {B} {C}', 'KOD {A} {B} {C} KAMERY PATRZA W DWIE STRONY'];
  const T_POCIAG = ['RAPORT TECZKA JEST W WAGONIE {W} KURIER JE KOLACJE OD OSMEJ DO DWUDZIESTEJ CZWARTEJ', 'RAPORT KURIER SPI W WAGONIE {W} NA KOLACJE IDZIE O OSMEJ I SIEDZI TRZY DESERY', 'RAPORT WAGON {W} TECZKA POD SIEDZENIEM KURIER OD OSMEJ W RESTAURACYJNYM'];
  const T_DOM = ['KARTOTEKA W PIWNICY ZA SZAFA KOD {A} {B}', 'KOD {A} {B} KARTOTEKA PACHNIE LAWENDA', 'SPIS LUDZI ZA DRZWIAMI KOD {A} {B}'];
  const T_ZMIANA = ['RAPORT WARTA ZMIENIA SIE CO DZIEWIEC KWADRANSOW NOWI IDA INNA DROGA', 'RAPORT PO ZMIANIE WARTY NIKT NIE WIE KTO PILNUJE SCHODOW', 'RAPORT ZMIANA CO DZIEWIEC KWADRANSOW PROSZE NIE SPAC'];
  const T_CIEN = ['CZLOWIEK W {S} SZALIKU PRACUJE DLA CIENIA NIE PROWADZIC', 'NIE UFAC OSOBIE KTORA MA {S} SZALIK', 'WSROD WASZYCH JEST NASZ POZNACIE GO PO {S} SZALIKU'];
  const SZALIKI = [['zielony', 'ZIELONYM', 'ZIELONY'], ['czerwony', 'CZERWONYM', 'CZERWONY'], ['żółty', 'ZOLTYM', 'ZOLTY'], ['biały', 'BIALYM', 'BIALY'], ['fioletowy', 'FIOLETOWYM', 'FIOLETOWY'], ['szary', 'SZARYM', 'SZARY'], ['błękitny', 'BLEKITNYM', 'BLEKITNY']];
  const HASLA_SZACH = ['KAWIOR', 'GWIZDEK', 'TULIPAN', 'SZPIEG', 'POCIAG', 'LISTEK', 'SZNUREK', 'CUKIER', 'KRAWIEC', 'STOLARZ', 'KOMPAS', 'MLYNEK'], HASLA = ['PIES', 'KAWA', 'MLEKO', 'WALEC', 'SOWA', 'FOTEL', 'RYBA', 'LUSTRO', 'MOST', 'WAZON', 'GUZIK', 'LAMPA'];

  // ---- Plan jako graf: liczony raz dla danego układu pól (a.t zmienia się tylko przez podmianę całej tablicy) ----------------------------------------------
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];   // kierunki: 0 góra, 1 prawo, 2 dół, 3 lewo
  const CHOD_A = new Set('.:,DSEstH^'.split('')), CHOD_S = new Set('.:,D%&$Est'.split('')), ZAMKI = '%&$', pamiec = new WeakMap();
  function mapa(a) {
    let m = pamiec.get(a.t); if (m) return m;
    const H = a.t.length, W = a.t[0].length, N = W * H, z = a.t.join('').split(''); m = { W, H, N, z, chA: new Uint8Array(N), chG: new Uint8Array(N), chS: new Uint8Array(N), nie: new Uint8Array(N), drzwi: new Uint8Array(N), zam: new Uint8Array(N), ciem: new Uint8Array(N), sas: [], linie: new Map(), stozki: new Map(), pola: {} };
    for (let i = 0; i < N; i++) { const c = z[i]; if (CHOD_A.has(c)) m.chA[i] = m.chG[i] = 1; if (c === 'm') m.chG[i] = 1; if (CHOD_S.has(c)) m.chS[i] = 1; if (ZAMKI.includes(c)) m.zam[i] = 1; if ('# R%&$'.includes(c)) m.nie[i] = 1; if (c === 'D') m.drzwi[i] = 1; if (c === ':' || c === '^' || c === 'H') m.ciem[i] = 1; }
    for (let i = 0; i < N; i++) { const x = i % W, y = (i - x) / W, l = []; for (let d = 0; d < 4; d++) { const u = x + DX[d], v = y + DY[d]; if (u >= 0 && v >= 0 && u < W && v < H) l.push(v * W + u); } m.sas.push(l); }
    (a.lacza || []).forEach(([i, j]) => { m.sas[i].push(j); m.sas[j].push(i); });
    pamiec.set(a.t, m); return m;
  }
  const x_ = (m, i) => i % m.W, y_ = (m, i) => Math.floor(i / m.W);
  const kier = (m, i, j) => { const dx = x_(m, j) - x_(m, i), dy = y_(m, j) - y_(m, i); return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0); };
  const sasiad = (m, i, j) => i === j || (Math.abs(x_(m, i) - x_(m, j)) + Math.abs(y_(m, i) - y_(m, j)) === 1);
  const odl = (m, i, j) => Math.hypot(x_(m, i) - x_(m, j), y_(m, i) - y_(m, j));
  // odległość w krokach strażnika od pola „cel” (999 = nie dojdzie)
  function pole(m, cel) {
    let d = m.pola[cel]; if (d) return d; d = m.pola[cel] = new Int16Array(m.N).fill(999); d[cel] = 0; const q = [cel];
    for (let h = 0; h < q.length; h++) for (const j of m.sas[q[h]]) if (d[j] === 999 && m.chS[j]) { d[j] = d[q[h]] + 1; q.push(j); } return d;
  }
  // linia wzroku: null = zasłonięta na stałe, inaczej lista pól po drodze (drzwi i para mogą ją zamknąć)
  function linia(m, i, j) {
    if (i > j) { const t = i; i = j; j = t; } const kl = i * m.N + j; let w = m.linie.get(kl); if (w !== undefined) return w; w = [];
    let x = x_(m, i), y = y_(m, i); const X = x_(m, j), Y = y_(m, j), dx = Math.abs(X - x), dy = Math.abs(Y - y), sx = x < X ? 1 : -1, sy = y < Y ? 1 : -1; let e = dx - dy;
    while (x !== X || y !== Y) { const e2 = 2 * e, px = x, py = y; let r = 0; if (e2 > -dy) { e -= dy; x += sx; r++; } if (e2 < dx) { e += dx; y += sy; r++; } if (r === 2 && m.nie[py * m.W + x] && m.nie[y * m.W + px]) { w = null; break; } if (x === X && y === Y) break; const c = y * m.W + x; if (m.nie[c]) { w = null; break; } w.push(c); }
    m.linie.set(kl, w); return w;
  }
  const wolna = (m, l, otw, para) => { if (!l) return false; for (const c of l) if ((m.drzwi[c] && !otw.includes(c)) || (para && para.includes(c))) return false; return true; };
  // stożek: [pole, odległość, linia] – 90 stopni przed strażnikiem
  function stozek(m, i, k, zas) {
    const kl = (i * 4 + k) * 10 + zas; let l = m.stozki.get(kl); if (l) return l; l = []; const x = x_(m, i), y = y_(m, i);
    for (let v = Math.max(0, y - zas); v <= Math.min(m.H - 1, y + zas); v++) for (let u = Math.max(0, x - zas); u <= Math.min(m.W - 1, x + zas); u++) { const dx = u - x, dy = v - y, f = dx * DX[k] + dy * DY[k], b = Math.abs(dx * DY[k]) + Math.abs(dy * DX[k]); if (f < 1 || b > f) continue; const d = Math.hypot(dx, dy); if (d > zas + 0.4) continue; const j = v * m.W + u; if (m.nie[j] && !m.zam[j]) continue; const w = linia(m, i, j); if (w) l.push([j, d, w]); }
    m.stozki.set(kl, l); return l;
  }

  // ---- Strażnicy --------------------------------------------------------------------------------------------------------------------------------------------------
  // s = { id, n, cecha, typ: 'straz' | 'oficer' | 'pies' | 'cien', i, k (kierunek), stan: 'patrol' | 'sprawdza' | 'goni' | 'wraca' | 'spi' | 'zagad' | 'brak' | 'zajety',
  //   tr: [pola trasy], ti, kr: [kierunki posterunku], cel, cz (cierpliwość), obs, znana, wid, sl, zas }
  const tempo = s => (s.stan === 'goni' ? 3 : s.cecha === 'len' ? 1 : 2), czujny = s => s.stan !== 'spi' && s.stan !== 'brak' && s.typ !== 'pies' && s.typ !== 'cien';
  function doCelu(m, s, cel) { const p = pole(m, cel); let b = s.i, w = p[s.i]; for (const j of m.sas[s.i]) if (m.chS[j] && p[j] < w) { w = p[j]; b = j; } if (b !== s.i) { s.k = kier(m, s.i, b); s.i = b; return true; } return false; }
  // jeden krok w turze wrogów (sub = 1..3); ta sama funkcja służy przewidywaniu, więc zapowiedź nie kłamie
  function krokStraz(a, m, s, sub) {
    if (s.stop || s.stan === 'spi' || s.stan === 'brak' || s.stan === 'zajety' || s.stan === 'zagad' || s.typ === 'cien' || sub > tempo(s)) return;
    if (s.stan === 'patrol') {
      if (s.tr.length < 2) { if (sub === 1 && s.kr) { s.ti = (s.ti + 1) % s.kr.length; s.k = s.kr[s.ti]; } return; }
      s.ti = (s.ti + 1) % s.tr.length; const n = s.tr[s.ti]; if (n !== s.i) { s.k = kier(m, s.i, n); s.i = n; } else if (sub === 1) s.k = (s.k + 1) % 4; return;
    }
    if (s.stan === 'wraca') { const c = s.tr[s.ti % s.tr.length]; if (s.i === c || !doCelu(m, s, c)) { s.stan = 'patrol'; if (s.kr) s.k = s.kr[s.ti % s.kr.length]; } return; }
    const p = pole(m, s.cel)[s.i];
    if (p <= (m.chS[s.cel] ? 0 : 1) || !doCelu(m, s, s.cel)) { if (s.stan === 'goni') { s.stan = 'sprawdza'; s.cz = 2; } if (sub === 1) { s.k = (s.k + 1) % 4; if (--s.cz <= 0) s.stan = 'wraca'; } }
  }
  const paraPola = a => { if (!a.para) return null; const m = mapa(a), l = []; a.para.forEach(q => { const c = q.tr[q.ti], x = x_(m, c), y = y_(m, c); for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (x + u >= 0 && x + u < m.W && y + v >= 0 && y + v < m.H) l.push(c + v * m.W + u); }); return l; };
  const wPolu = a => a.ag.filter(o => o.stan === 'gra'), idacy = a => a.cyw.filter(c => c.stan === 'idzie');
  const otwarte = (a, straz, bezNas) => { const l = straz.filter(s => s.stan !== 'brak').map(s => s.i); if (!bezNas) { wPolu(a).forEach(o => l.push(o.i)); idacy(a).forEach(o => l.push(o.i)); } return l; };
  const ciemnosc = a => a.ciemnoDo > a.tura || tunelTeraz(a, a.tura);
  const tunelTeraz = (a, t) => !!a.rozklad && a.rozklad.some(r => r.typ === 'tunel' && t >= r.t && t < r.t + r.dl);
  const zasieg = (a, s) => ogr(a.zas + (s.typ === 'oficer' ? 1 : 0) + (s.cecha === 'krotki' ? -1 : s.cecha === 'bystry' ? 1 : 0), 2, 7);
  // jak strażnik odbiera osobę na polu j z odległości d: 0 nic, 1 podejrzenie, 2 alarm
  function poziom(a, m, s, j, d, prz, ciemnoGl) {
    if ((ciemnoGl || m.ciem[j]) && d > L.ciemno) return 0; const pilny = s.stan === 'sprawdza' || s.stan === 'goni';
    if (m.z[j] === ',' && !pilny && a.goscie) return 0;
    if (prz && s.typ !== 'oficer' && s.stan !== 'goni') return d < 1.5 ? 1 : 0;
    return pilny || d <= L.blisko ? 2 : 1;
  }
  // mapa wzroku całej straży: Uint8Array 0–2 dla osoby w mundurze (prz) lub bez
  function wzrok(a, m, straz, kam, prz, ciemnoGl, otw, para, wyn) {
    const w = wyn || new Uint8Array(m.N);
    for (const s of straz) { if (s.typ === 'pies') { if (s.stan !== 'zajety' && s.stan !== 'spi' && s.stan !== 'brak' && prz !== 'psy') { const p = pole(m, s.i); for (let i = 0; i < m.N; i++) if (p[i] <= 2 && !w[i]) w[i] = 1; } continue; }
      if (s.typ === 'cien') { w[s.i] = 2; for (const j of m.sas[s.i]) w[j] = 2; continue; } if (!czujny(s)) continue;
      for (const [j, d, l] of stozek(m, s.i, s.k, zasieg(a, s))) if (w[j] < 2 && wolna(m, l, otw, para)) { const p = poziom(a, m, s, j, d, prz === true, ciemnoGl); if (p > w[j]) w[j] = p; } }
    if (prz !== true && !ciemnoGl) for (const c of kam) if (!c.wyl) for (const [j, d, l] of stozek(m, c.i, c.kr[c.f % c.kr.length], L.kamera)) if (!(m.ciem[j] && d > L.ciemno) && !(m.z[j] === ',' && a.goscie) && wolna(m, l, otw, para)) w[j] = 2;
    return w;
  }
  const kopiaS = s => Object.assign({}, s);
  // Zapowiedź na n tur: teraz[t] = co widzą w naszej turze t, potem[t] = co zobaczą w turze wrogów t. Tylko to, co gracz wie: strażnik nierozpoznany stoi w miejscu.
  function zapowiedz(k, n, o, wszystko) {
    const a = k.g.a, m = mapa(a), prz = !!(o && o.przebr) && true, pp = o && o.id === 'hrabia' && !prz ? 'psy' : prz; const S = a.straz.filter(s => wszystko || s.znana || s.wid || s.typ === 'cien').map(kopiaS), K = a.kam.map(c => ({ i: c.i, kr: c.kr, f: c.f, wyl: c.wyl })), P = a.para ? { t: a.t, para: a.para.map(q => ({ tr: q.tr, ti: q.ti })) } : null;
    const W = { teraz: [], potem: [], poz: [], sylw: [] }, nas = wPolu(a).map(q => q.i);
    for (let t = 0; t < n; t++) {
      let pr = P ? paraPola(P) : null; W.teraz.push(wzrok(a, m, S, K, pp, ciemnosc(Object.assign({}, a, { tura: a.tura + t })), t ? otwarte(a, S, true) : otwarte(a, S).concat(nas), pr)); W.poz.push(new Set(S.filter(s => s.stan !== 'brak').map(s => s.i)));
      K.forEach(c => c.f++); if (P) { P.para.forEach(q => { q.ti = (q.ti + 1) % q.tr.length; }); pr = paraPola(P); } const w = new Uint8Array(m.N), T = a.tura + t, cg = ciemnosc(Object.assign({}, a, { tura: T }));
      if (a.zmiana && a.zmiana.includes(T)) S.forEach(zmianaWarty);
      for (const s of S) { s.stop = 0; if (s.typ === 'cien') { const c = celCienia(a, m, s, t); if (c !== null) for (let q = 0; q < s.krokow; q++) doCelu(m, s, c); } }
      for (let sub = 1; sub <= 3; sub++) { for (const s of S) if (wszystko || s.znana || s.stan === 'goni' || s.stan === 'sprawdza') krokStraz(a, m, s, sub); wzrok(a, m, S, sub === 1 ? K : [], pp, cg, otwarte(a, S, true), pr, w); }
      for (const s of S) if ((s.stan === 'spi' || s.stan === 'zagad') && --s.cz <= 0) { s.stan = 'sprawdza'; s.cel = s.i; s.cz = 2; }
      if (a.rozklad) zagrozeniaToru(a, m, T, w); W.potem.push(w); if (!t) W.sylw = S.filter(s => s.stan !== 'brak' && (s.znana || s.typ === 'cien')).map(s => ({ id: s.id, i: s.i, k: s.k }));
    }
    return W;
  }
  // pociąg: dach przed tunelem i wagon przed odczepieniem (3 = kto tu zostanie na koniec tury, wypada z akcji)
  function zagrozeniaToru(a, m, T, w) {
    if (tunelTeraz(a, T + 1)) for (let i = 0; i < m.N; i++) if (m.z[i] === '^' && !a.pomosty.includes(x_(m, i))) w[i] = 3;
    for (const r of a.rozklad) if (r.typ === 'stacja' && r.t === T && r.odcz !== undefined) { const x = a.wag[r.odcz].x; for (let i = 0; i < m.N; i++) if (x_(m, i) >= x && x_(m, i) <= x + a.dl) w[i] = 3; }
  }
  function zmianaWarty(s) { if (!s.tr2 || !s.tr2.length) return; const t = s.tr; s.tr = s.tr2; s.tr2 = t; s.ti = 0; s.znana = 0; s.obs = 0; if (s.stan === 'patrol') s.stan = 'wraca'; }

  // ---- Meldunki, hałas, alarm ---------------------------------------------------------------------------------------------------------------------------------
  const imie = id => (OSOBA(id) || { n: id }).n;
  const pisz = (k, kto, t) => { const a = k.g.a; a.tasma.unshift({ kto, t, tu: a.tura }); if (a.tasma.length > 40) a.tasma.pop(); };
  const mow = (k, id, co) => { const l = MOWA[id] && MOWA[id][co]; if (l) pisz(k, imie(id), wybierz(k, l)); };
  function halas(k, i, r, ev, ile = 1, kto) {
    const a = k.g.a, m = mapa(a), p = pole(m, i), l = a.straz.filter(s => s.typ !== 'cien' && s.typ !== 'pies' && (s.stan === 'patrol' || s.stan === 'wraca') && p[s.i] <= r).sort((x, y) => p[x.i] - p[y.i] || x.id - y.id).slice(0, ile);
    ev.push({ t: 'halas', i, r }); l.forEach(s => { s.stan = 'sprawdza'; s.cel = i; s.cz = 2 + (s.cecha === 'ciekawski' ? 2 : 0); ev.push({ t: 'podejrzenie', s: s.id, i }); }); if (l.length) pisz(k, l[0].n, kto || 'Kto tam?'); return l.length;
  }
  function alarm(k, i, ev, powod) {
    const a = k.g.a; if (a.alTura && a.tura - a.alTura < 3) return; a.alTura = a.tura; /* jedno zamieszanie to jeden alarm */ a.alarm++; ev.push({ t: 'alarm', i }); if (powod) pisz(k, 'Straż', powod);
    if (a.alarm >= a.maxAl) { koniecAkcji(k, 'Za dużo alarmów. Budynek zamknięto, a na schodach stoi policja z latarkami.'); return; }
    if (a.alarm === 2 && KG.POZIOMY[k.poz].nr >= 2 && a.bram && a.bram.length) { const s = nowyStraz(k, { typ: 'straz', tr: a.straz.length ? (a.straz.find(q => q.tr.length > 1) || a.straz[0]).tr.slice() : [a.bram[0]] }); s.i = wybierz(k, a.bram); s.stan = 'wraca'; a.straz.push(s); pisz(k, 'Straż', 'Przyjechał ktoś do pomocy.'); }
  }
  const ukryty = (m, o) => m.z[o.i] === 'S' || (o.id === 'golab' && m.z[o.i] === 'm');
  function zauwaz(k, s, o, p, ev) {
    const a = k.g.a; if (p === 1) { if (s.stan === 'sprawdza' && s.cel === o.i) return; s.stan = 'sprawdza'; s.cel = o.i; s.cz = 2 + (s.cecha === 'ciekawski' ? 2 : 0); s.stop = 1; ev.push({ t: 'podejrzenie', s: s.id, i: o.i }); a.podejrz++; if (o.kr !== undefined) mow(k, o.id, 'podejrz'); return; }
    const juz = s.stan === 'goni'; s.stan = 'goni'; s.cel = o.i; if (!juz) { s.stop = 1; ev.push({ t: 'wykryty', s: s.id, i: o.i }); if (o.przebr) o.przebr = 0; if (o.kr !== undefined) mow(k, o.id, 'alarm'); alarm(k, o.i, ev, `${s.n}: „Stać!”`); }
  }
  // sprawdzenie wzroku wszystkich strażników (lub kamer) wobec wszystkich ludzi; zwraca true, gdy ktoś zareagował
  function spojrz(k, ev, zKam) {
    const a = k.g.a, m = mapa(a), otw = otwarte(a, a.straz), para = paraPola(a), cg = ciemnosc(a); let bylo = false;
    for (const o of wPolu(a).concat(idacy(a))) { if (ukryty(m, o)) continue;
      for (const s of a.straz) { if (!czujny(s) || k.wynik) continue; if (s.stan === 'zagad' && s.kogo === o.id) continue; const w = stozek(m, s.i, s.k, zasieg(a, s)).find(q => q[0] === o.i); if (!w || !wolna(m, w[2], otw, para)) continue; const p = poziom(a, m, s, o.i, w[1], !!o.przebr, cg); if (p) { const st = s.stan; zauwaz(k, s, o, p, ev); if (st !== s.stan || s.stop) bylo = true; } }
      if (zKam && !cg && !o.przebr) for (const c of a.kam) { if (c.wyl || k.wynik) continue; const w = stozek(m, c.i, c.kr[c.f % c.kr.length], L.kamera).find(q => q[0] === o.i); if (!w || (m.ciem[o.i] && w[1] > L.ciemno) || (m.z[o.i] === ',' && a.goscie) || !wolna(m, w[2], otw, para)) continue; if (a.kamTura === a.tura) continue; a.kamTura = a.tura; bylo = true; ev.push({ t: 'kamera', i: o.i }); alarm(k, o.i, ev, 'Kamera! Ktoś sprawdza obraz.'); if (!k.wynik) halas(k, o.i, 30, ev, 1, 'Coś było na kamerze.'); } }
    return bylo;
  }
  function widoki(k) {   // kogo widzą i słyszą nasi
    const a = k.g.a, m = mapa(a), otw = otwarte(a, a.straz), para = paraPola(a), nasi = wPolu(a);
    for (const s of a.straz) { s.wid = 0; s.sl = 0; if (s.stan === 'brak') continue; for (const o of nasi) { if (odl(m, s.i, o.i) <= 9 && wolna(m, linia(m, s.i, o.i), otw, para)) { s.wid = 1; break; } if (pole(m, o.i)[s.i] <= (o.id === 'luneta' ? 9 : L.sluch) || (o.id === 'luneta' && odl(m, s.i, o.i) <= 9)) s.sl = 1; } }
  }
  function poznaj(k, ev) { const a = k.g.a, prog = wPolu(a).some(o => o.id === 'luneta') ? 1 : L.obserwacja; for (const s of a.straz) if (s.wid && !s.znana && s.stan !== 'brak') { s.obs++; if (s.obs >= prog) { s.znana = 1; ev.push({ t: 'poznany', s: s.id, i: s.i }); } } }

  // ---- Ruch agenta ------------------------------------------------------------------------------------------------------------------------------------------------
  const agent = (a, id) => a.ag.find(o => o.id === id), stoi = (a, i) => a.straz.some(s => s.i === i && s.stan !== 'spi' && s.stan !== 'brak');
  const zajete = (a, m, i, o) => m.z[i] !== 'E' && a.ag.some(q => q !== o && q.stan === 'gra' && q.i === i);
  const moze = (m, o) => (o.id === 'golab' ? m.chG : m.chA);
  function sciezki(a, m, o, unikaj) {   // koszt dojścia i poprzednik w granicach kroków; unikaj = mapa wzroku, której nie wolno przekroczyć
    const ch = moze(m, o), d = new Int16Array(m.N).fill(99), p = new Int16Array(m.N).fill(-1), q = [o.i]; d[o.i] = 0;
    for (let h = 0; h < q.length; h++) { const i = q[h]; if (d[i] >= o.kr) continue; for (const j of m.sas[i]) if (d[j] === 99 && ch[j] && !stoi(a, j) && !(unikaj && unikaj[j])) { d[j] = d[i] + 1; p[j] = i; q.push(j); } } return { d, p };
  }
  // pola, na których stanie ogonek, gdy prowadzący zatrzyma się na polu i (par: poprzednicy na drodze, -1 lub -2 = początek)
  function lancuch(par, i, og) { const l = []; let p = par[i], q = 0; while (l.length < og.length) { if (p !== undefined && p >= 0) { l.push(p); p = par[p]; } else if (q < og.length) l.push(og[q++]); else break; } return l; }
  const ogon = (a, id) => idacy(a).filter(q => q.lead === id).sort((x, y) => x.nr - y.nr).map(c => c.i);
  // pola w zasięgu: [{ i, koszt, teraz (0–2: czy ktoś tam teraz patrzy), potem (0–2: czy spojrzy w turze wrogów) }]
  function zasiegRuchu(k, id) {
    const a = k.g.a, m = mapa(a), o = agent(a, id); if (!o || o.stan !== 'gra') return []; const Z = zapowiedz(k, 1, o), b = sciezki(a, m, o, Z.teraz[0]), w = sciezki(a, m, o), l = [], og = ogon(a, id);
    for (let i = 0; i < m.N; i++) { if (w.d[i] > o.kr || i === o.i || zajete(a, m, i, o)) continue; const s = b.d[i] <= o.kr, kr = ukryty(m, { id, i }); l.push({ i, koszt: s ? b.d[i] : w.d[i], teraz: s ? 0 : Math.max(1, Z.teraz[0][i]), potem: Math.max(kr && Z.potem[0][i] < 3 ? 0 : Z.potem[0][i], ...(og.length ? lancuch((s ? b : w).p, i, og).map(j => (m.z[j] === 'S' ? 0 : Z.potem[0][j])) : [])) }); } return l;
  }
  function droga(k, id, cel) { const a = k.g.a, m = mapa(a), o = agent(a, id), Z = zapowiedz(k, 1, o); let S = sciezki(a, m, o, Z.teraz[0]); if (S.d[cel] > o.kr) S = sciezki(a, m, o); if (S.d[cel] > o.kr || cel === o.i) return null; const l = [cel]; let i = cel; while (S.p[i] !== o.i) { i = S.p[i]; l.unshift(i); } return l; }
  const TYLKO = t => ({ ok: false, blad: t });
  function ogonek(a, o, stare) { let p = stare; for (const c of idacy(a).filter(q => q.lead === o.id).sort((x, y) => x.nr - y.nr)) { const s = c.i; c.i = p; p = s; } }
  function krok1(k, o, j, ev) { const a = k.g.a, s = o.i; o.i = j; o.kr--; ogonek(a, o, s); const r = spojrz(k, ev, true); widoki(k); if (mapa(a).z[j] === 'S' && !r) mow(k, o.id, 'szafa'); return r; }
  function ruch(k, id, cel) {
    const a = k.g.a; if (!a || k.wynik) return TYLKO('Akcja się skończyła.'); const o = agent(a, id); if (!o || o.stan !== 'gra') return TYLKO('Tej osoby nie ma na planie.'); const m = mapa(a); if (zajete(a, m, cel, o)) return TYLKO('Tam już ktoś stoi.'); const l = droga(k, id, cel); if (!l) return TYLKO('Za daleko na tę turę.');
    const ev = [], prze = []; for (const j of l) { const r = krok1(k, o, j, ev); prze.push(j); if (k.wynik || a.koniec || (r && j !== cel)) break; }
    if (zajete(a, mapa(a), o.i, o)) { const w = mapa(a).sas[o.i].find(j => moze(m, o)[j] && !zajete(a, m, j, o) && !stoi(a, j)); if (w !== undefined) { o.i = w; prze.push(w); } }
    dalej(k); return { ok: true, droga: prze, ev, przerwano: o.i !== cel };
  }

  // ---- Czynności: lista zależy od miejsca, osoby i sprzętu -------------------------------------------------------------------------------------------------
  const RZ = {
    koperta: { cz: 'Zabierz kopertę', k: 1 }, skrytka: { cz: 'Otwórz skrytkę', k: 2, stoi: 1 }, dok: { cz: 'Sfotografuj', k: 2, stoi: 1 }, klucz: { cz: 'Weź klucz', k: 1 }, mundur: { cz: 'Weź mundur', k: 1 }, panel: { cz: 'Wyłącz kamery', k: 2, stoi: 1 },
    bezp: { cz: 'Wykręć bezpiecznik', k: 2, stoi: 1 }, gratka: { cz: 'Zabierz', k: 2 }, teczka: { cz: 'Zabierz teczkę', k: 2 }, walizka: { cz: 'Otwórz walizkę', k: 2 }, podmiana: { cz: 'Podłóż fałszywkę', k: 3, stoi: 1 }, akta: { cz: 'Zabierz akta', k: 3 },
    kartoteka: { cz: 'Zabierz kartotekę', k: 4 }, radio: { cz: 'Zepsuj radiostację', k: 3, stoi: 1 }, ksiega: { cz: 'Zabierz księgę szyfrów', k: 2 }, cela: { cz: 'Otwórz celę', k: 3, stoi: 1 }, uklad: { cz: 'Porozmawiaj z Wachlarz', k: 2, stoi: 1 }, wachlarz: { cz: 'Zabierz wachlarz z kości', k: 2 }
  };
  const ZAMEK = { '%': 'zamek zwykły', '&': 'zamek stalowy', '$': 'zamek na kod' };
  function kosztZamka(a, o, c) {   // 0 = nie umie
    if (c === '%') return a.klucze.includes('%') || o.id === 'wtorek' ? 1 : a.wytrych ? 3 : 0;
    if (c === '&') return a.klucze.includes('&') ? 1 : o.id === 'wtorek' ? 3 : 0;
    return a.kod ? 1 : o.id === 'zero' ? 2 : 0;
  }
  const kosztRzeczy = (o, r) => ((r.typ === 'kartoteka' || r.typ === 'cela') && o.id === 'wtorek' ? 2 : 1);   // ile pracy daje jeden krok
  const dawki = (a, o) => a.krople + (o.doz || 0);
  const zBoku = (a, m, s, o) => czujny(s) && s.stan !== 'goni' && sasiad(m, s.i, o.i) && !stozek(m, s.i, s.k, 2).some(q => q[0] === o.i);
  const mozeBrac = (a, r) => !(r.typ === 'dok' && a.klisza <= 0) && !(r.kur && kurierSiedzi(a));
  const kurierSiedzi = a => { const c = a.cyw.find(q => q.id === 'kurier'); return !!(c && c.stan === 'czeka' && !(a.tura >= a.kolacja[0] && a.tura < a.kolacja[1])); };
  function akcje(k, id) {
    const a = k.g.a, l = []; if (!a || k.wynik) return l; const o = agent(a, id); if (!o || o.stan !== 'gra') return l; const m = mapa(a), d = (x) => { x.ok = x.ok !== false && o.kr >= x.koszt; l.push(x); };
    for (const r of a.rz) if (!r.got && sasiad(m, o.i, r.i) && !(m.nie[r.i])) { const X = RZ[r.typ], pr = Math.ceil(r.zost / kosztRzeczy(o, r)); d({ id: 'rzecz:' + r.id, n: X.cz + (r.typ === 'gratka' ? ': ' + r.n : r.nr && r.typ === 'skrytka' ? ' nr ' + r.nr : r.typ === 'dok' ? ': ' + r.n : ''), koszt: Math.min(pr, Math.max(1, o.kr)), cala: pr, ik: r.typ, ok: mozeBrac(a, r), i: r.i, op: !mozeBrac(a, r) ? (r.typ === 'dok' ? 'klisza pełna' : 'kurier siedzi obok') : '' }); }
    for (const j of m.sas[o.i]) if (m.zam[j]) { const q = kosztZamka(a, o, m.z[j]); d({ id: 'zamek:' + j, n: 'Otwórz: ' + ZAMEK[m.z[j]], koszt: q || 1, ok: q > 0, ik: 'zamek', i: j, op: q ? '' : m.z[j] === '$' ? 'nie znasz kodu' : 'brak klucza' }); }
    for (const c of a.cyw) if (c.stan === 'czeka' && c.i !== null && sasiad(m, o.i, c.i) && !(c.id === 'kurier' && !kurierDaSie(a, m, c))) d({ id: 'osoba:' + c.id, n: c.id === 'kurier' ? 'Przekonaj kuriera' : 'Weź ze sobą: ' + c.n, koszt: c.id === 'kurier' ? (o.id === 'oui' ? 1 : 3) : 1, ik: 'osoba', i: c.i });
    for (const c of idacy(a)) if (c.lead === o.id && a.cyw.filter(q => q.stan === 'idzie' && q.lead === o.id).every(q => q.nr <= c.nr) && !a.rozklad) d({ id: 'zostaw:' + c.id, n: 'Zostaw tu: ' + c.n, koszt: 0, ik: 'osoba', i: c.i });
    for (const s of a.straz) {
      if (s.stan === 'brak') continue; if (zBoku(a, m, s, o) && dawki(a, o) > 0) d({ id: 'uspij:' + s.id, n: 'Uśpij: ' + s.n, koszt: 2, ik: 'krople', i: s.i });
      if (s.stan === 'spi' && !s.schow && sasiad(m, s.i, o.i)) { const sz = szafaObok(a, m, s.i); if (sz >= 0) d({ id: 'schowaj:' + s.id, n: 'Schowaj do szafy: ' + s.n, koszt: 2, ik: 'szafa', i: s.i }); if (!o.przebr && s.typ !== 'oficer' && !s.goly) d({ id: 'zdejmij:' + s.id, n: 'Włóż jego mundur', koszt: 2, ik: 'mundur', i: s.i }); }
      if (o.id === 'oui' && o.uz > 0 && s.typ !== 'pies' && s.typ !== 'cien' && (s.stan === 'patrol' || s.stan === 'sprawdza' || s.stan === 'wraca') && s.wid && odl(m, s.i, o.i) <= 3.2 && wolna(m, linia(m, s.i, o.i), otwarte(a, a.straz), paraPola(a))) d({ id: 'zagadaj:' + s.id, n: 'Zagadaj: ' + s.n, koszt: 2, ik: 'rozmowa', i: s.i });
      if (s.typ === 'pies' && s.stan !== 'zajety' && a.kielbasa > 0 && s.wid && odl(m, s.i, o.i) <= 4.2) d({ id: 'kielbasa:' + s.id, n: 'Rzuć kiełbasę', koszt: 1, ik: 'kielbasa', i: s.i });
    }
    a.kam.forEach((c, n) => { if (c.wyl) return; const w = odl(m, c.i, o.i); if (o.id === 'zero' && w <= 5.2) d({ id: 'kamera:' + n, n: 'Wyłącz kamerę', koszt: 1, ik: 'kamera', i: c.i }); else if (a.magnes > 0 && w <= 4.2) d({ id: 'magnes:' + n, n: 'Magnes na kamerę', koszt: 1, ik: 'magnes', i: c.i }); });
    if (!o.przebr && (a.mundury > 0 || (o.id === 'szwaczka' && m.z[o.i] === 'S'))) d({ id: 'przebierz', n: 'Włóż mundur', koszt: 1, ik: 'mundur' });
    if (o.id === 'echo') d({ id: 'glos', n: 'Głos z daleka', koszt: 1, ik: 'glos', cel: 7, ok: a.tura >= (o.uz || 0), op: a.tura < (o.uz || 0) ? `za ${KG.tur(o.uz - a.tura)}` : '' });
    if (a.monety > 0) d({ id: 'moneta', n: 'Rzuć monetę', koszt: 1, ik: 'moneta', cel: 5, op: `masz ${a.monety}` });
    if (!o.bieg && m.z[o.i] !== '^') d({ id: 'bieg', n: 'Bieg: +3 kroki, hałas', koszt: 0, ik: 'bieg' });
    if (wyjscieTu(a, m, o)) d({ id: 'wyjdz', n: a.rozklad ? 'Wysiądź' : wyjscieN(a, o.i), koszt: 0, ik: 'wyjscie', op: a.ujsc ? wolneMiejsca(a, o.i) : '' });
    return l;
  }
  const kurierDaSie = (a, m, c) => !a.straz.some(s => czujny(s) && odl(m, s.i, c.i) <= 3);
  const szafaObok = (a, m, i) => { for (let j = 0; j < m.N; j++) if (m.z[j] === 'S' && pole(m, j)[i] <= 2 && !a.szafy.includes(j) && !a.ag.some(o => o.stan === 'gra' && o.i === j)) return j; return -1; };
  const stacjaTeraz = a => !!a.rozklad && a.rozklad.some(r => r.typ === 'stacja' && r.t === a.tura);
  const ujscie = (a, i) => a.ujsc && a.ujsc.find(u => u.i === i);
  const wyjscieN = (a, i) => { const u = ujscie(a, i); return u ? 'Do środka: ' + u.n : 'Wyjdź z budynku'; }, wolneMiejsca = (a, i) => { const u = ujscie(a, i); return u ? (u.miejsc > 90 ? 'bez limitu' : `miejsca: ${u.miejsc}`) : ''; };
  function wyjscieTu(a, m, o) {
    if (a.rozklad) return stacjaTeraz(a) && a.pomosty.includes(x_(m, o.i)) && y_(m, o.i) > 1; if (m.z[o.i] !== 'E') return false; if (a.ujsc && a.straz.some(s => s.stan === 'goni' && s.wid)) return false;
    const u = ujscie(a, o.i); return !u || (u.do >= a.tura && u.miejsc > 0);
  }
  function niesie(a, id) { return a.rz.filter(r => r.kto === id && !r.wyn); }
  function wykonaj(k, id, co, cel) {
    const a = k.g.a; if (!a || k.wynik) return TYLKO('Akcja się skończyła.'); const X = akcje(k, id).find(x => x.id === co); if (!X) return TYLKO('Tego nie da się tu zrobić.'); if (!X.ok) return TYLKO(X.op || 'Za mało kroków.');
    const o = agent(a, id), m = mapa(a), [typ, arg] = co.split(':'), ev = [], s = a.straz.find(q => q.id === Number(arg));
    if (X.cel) { if (cel === undefined || cel === null || !Number.isInteger(cel) || cel < 0 || cel >= m.N || !m.chS[cel]) return TYLKO('Wskaż podłogę.'); if (odl(m, o.i, cel) > X.cel + 0.4) return TYLKO('Za daleko.'); }
    if (typ !== 'rzecz') o.kr -= X.koszt;
    if (typ === 'rzecz') { const r = a.rz.find(q => q.id === arg), w = kosztRzeczy(o, r), pr = Math.min(o.kr, Math.ceil(r.zost / w)); o.kr -= pr; r.zost = Math.max(0, r.zost - pr * w); if (r.zost <= 0) zdobyta(k, o, r, ev); }
    else if (typ === 'zamek') { const j = Number(arg); a.t = a.t.map((w, y) => (y === y_(m, j) ? w.slice(0, x_(m, j)) + 'D' + w.slice(x_(m, j) + 1) : w)); ev.push({ t: 'zamek', i: j }); mow(k, id, 'zamek'); }
    else if (typ === 'osoba') { const c = a.cyw.find(q => q.id === arg); c.stan = 'idzie'; c.lead = id; c.nr = Math.max(0, ...a.cyw.map(q => q.nr || 0)) + 1; ev.push({ t: 'osoba', i: c.i }); pisz(k, c.n, c.mowa || 'Idę. Tylko buty zawiążę.'); if (c.falsz && !a.wieFalsz) c.odkryj = a.tura + 2; if (c.id === 'kurier') k.g.wyb.kurierT = 1; }
    else if (typ === 'zostaw') { const c = a.cyw.find(q => q.id === arg); c.stan = 'czeka'; c.lead = null; }
    else if (typ === 'uspij') { if (o.doz > 0) o.doz--; else a.krople--; s.stan = 'spi'; s.cz = id === 'cisza' ? 99 : L.sen; s.znana = 1; a.uspieni++; ev.push({ t: 'uspil', i: s.i, s: s.id }); mow(k, id, 'uspil'); }
    else if (typ === 'schowaj') { const z = szafaObok(a, m, s.i); s.schow = 1; s.cz = 999; s.i = z; a.szafy.push(z); ev.push({ t: 'szafa', i: z }); }
    else if (typ === 'zdejmij') { s.goly = 1; o.przebr = 1; ev.push({ t: 'mundur', i: o.i }); }
    else if (typ === 'zagadaj') { o.uz--; s.stan = 'zagad'; s.kogo = id; s.cz = s.cecha === 'gadula' ? 4 : 2; s.k = s.i === o.i ? s.k : kier(m, s.i, o.i); ev.push({ t: 'rozmowa', i: s.i }); mow(k, id, 'zagad'); }
    else if (typ === 'kielbasa') { a.kielbasa--; s.stan = 'zajety'; ev.push({ t: 'pies', i: s.i }); pisz(k, s.n, 'Mlask.'); }
    else if (typ === 'kamera') { a.kam[Number(arg)].wyl = 1; ev.push({ t: 'kameraWyl', i: X.i }); mow(k, id, 'kamera'); }
    else if (typ === 'magnes') { a.magnes--; a.kam[Number(arg)].wyl = 1; ev.push({ t: 'kameraWyl', i: X.i }); }
    else if (typ === 'przebierz') { if (id !== 'szwaczka' || m.z[o.i] !== 'S') a.mundury--; o.przebr = 1; ev.push({ t: 'mundur', i: o.i }); }
    else if (typ === 'moneta') { a.monety--; halas(k, cel, L.halasMonety, ev, 1, 'Coś brzęknęło.'); }
    else if (typ === 'glos') { o.uz = a.tura + 3; halas(k, cel, 8, ev, 1, 'Mamo?'); mow(k, id, 'glos'); }
    else if (typ === 'bieg') { o.bieg = 1; o.kr += L.bieg; if (o.przebr) o.przebr = o.id === 'szwaczka' ? 1 : 0; }
    else if (typ === 'wyjdz') wychodzi(k, o, ev);
    widoki(k); if (!k.wynik) { if (o.stan === 'gra') spojrz(k, ev, true); if (!k.wynik) czyKoniec(k); } dalej(k); return { ok: true, ev };
  }
  function zdobyta(k, o, r, ev) {
    const a = k.g.a; r.got = 1; ev.push({ t: 'zdobyte', i: r.i, typ: r.typ });
    if (r.typ === 'klucz') { a.klucze.push(r.co); pisz(k, imie(o.id), r.co === '%' ? 'Klucz mosiężny. Pasuje do zwykłych zamków.' : 'Klucz stalowy. Ciężki i zadowolony z siebie.'); }
    else if (r.typ === 'mundur') { a.mundury++; pisz(k, imie(o.id), 'Mundur. Rozmiar: prawie.'); } else if (r.typ === 'panel') { a.kam.forEach(c => { c.wyl = 1; }); pisz(k, imie(o.id), 'Kamery śpią.'); } else if (r.typ === 'bezp') { a.ciemnoDo = a.tura + 9; pisz(k, imie(o.id), 'Ciemno. Ktoś w środku zaklął.'); }
    else if (r.typ === 'skrytka' && !r.wlasciwa) { pisz(k, imie(o.id), wybierz(k, ['Pusta. I piszczy.', 'W środku parasol. Nie nasz.', 'Kanapka z marca.', 'List miłosny do kasjera.'])); halas(k, r.i, 9, ev, 1, 'Ktoś rusza skrytki!'); }
    else if (r.typ === 'walizka') { if (r.wlasciwa) { r.kto = o.id; pisz(k, imie(o.id), 'To ta teczka!'); } else pisz(k, imie(o.id), wybierz(k, ['Same skarpety. Porządnie zwinięte.', 'Trąbka i nuty na trąbkę.', 'Próbki linoleum.'])); }
    else if (r.typ === 'cela') { a.cyw.filter(c => c.stan === 'cela').forEach((c, n) => { c.stan = 'idzie'; c.i = r.i; c.lead = o.id; c.nr = 50 + n; pisz(k, c.n, c.mowa || 'Długo to trwało. Kto pilnował kiosku?'); }); }
    else if (r.typ === 'uklad') { k.g.wyb.ukladT = 1; a.straz.forEach(s => { if (czujny(s)) { s.stan = 'spi'; s.cz = 5; } }); pisz(k, 'Pani Wachlarz', 'Pięć tur. Kopię kartoteki zostawiam sobie. Tak robią dorośli.'); }
    else if (r.typ === 'radio') { a.kam.forEach(c => { c.wyl = 1; }); a.bezZmiany = 1; pisz(k, imie(o.id), 'Radiostacja nadaje już tylko szum. Szum ma dobry głos.'); }
    else if (r.typ === 'dok') { a.klisza--; r.wyn = 1; pisz(k, imie(o.id), `Zdjęcie zrobione: ${r.n}. Zostało klatek: ${a.klisza}.`); } else if (r.typ === 'podmiana') { r.wyn = 1; pisz(k, imie(o.id), 'Podłożone. Ich kurier zawsze czyta w wannie.'); }
    else { r.kto = o.id; mow(k, o.id, 'zabral'); }
  }
  function wychodzi(k, o, ev) {
    const a = k.g.a, u = ujscie(a, o.i); o.stan = 'wyszedl'; a.rz.forEach(r => { if (r.kto === o.id) r.wyn = 1; }); if (u) u.miejsc--; mow(k, o.id, 'wyszedl'); ev.push({ t: 'wyszedl', i: o.i });
    for (const c of idacy(a).filter(q => q.lead === o.id).sort((x, y) => x.nr - y.nr)) { if (u && u.miejsc <= 0) { c.stan = 'czeka'; c.lead = null; continue; } if (u) u.miejsc--; c.stan = 'dom'; c.gdzie = u ? u.n : ''; }
  }
  // agent bez ludzi: odsyła samych prowadzonych do wyjścia i zostaje w grze (rozdział 8)
  function odeslij(k, id) {
    const a = k.g.a; if (!a || k.wynik) return TYLKO('Akcja się skończyła.'); const o = agent(a, id), m = mapa(a), u = o && o.stan === 'gra' && ujscie(a, o.i), l = idacy(a).filter(q => q.lead === id).sort((x, y) => x.nr - y.nr); if (!u || !wyjscieTu(a, m, o) || !l.length) return TYLKO('Nie ma kogo odprawić.');
    const ev = []; for (const c of l) { if (u.miejsc <= 0) break; u.miejsc--; if (c.falsz) { c.stan = 'zdrada'; alarm(k, o.i, ev, `${c.n} zdejmuje szalik i gwiżdże na patrol.`); } else { c.stan = 'dom'; c.gdzie = u.n; ev.push({ t: 'wyszedl', i: o.i }); } } pisz(k, imie(id), 'Odprawieni. Wracam po następnych.'); czyKoniec(k); dalej(k); return { ok: true, ev };
  }
  function lapie(k, o, s, ev) {
    const a = k.g.a; o.stan = 'ujety'; ev.push({ t: 'ujety', i: o.i }); a.rz.forEach(r => { if (r.kto === o.id && !r.wyn) { r.kto = null; r.got = 0; r.i = o.i; r.zost = 1; } }); if (o.kr !== undefined) { mow(k, o.id, 'ujety'); idacy(a).filter(c => c.lead === o.id).forEach(c => { c.stan = 'czeka'; c.lead = null; }); } else { idacy(a).filter(c => c.lead === o.lead && c.nr > o.nr).forEach(c => { c.stan = 'czeka'; c.lead = null; }); pisz(k, o.n, 'Zostawcie mnie, idźcie!'); }
    s.stan = 'sprawdza'; s.cel = s.i; s.cz = 1; s.stop = 1; czyKoniec(k);
  }
  function czyKoniec(k) { const a = k.g.a; if (k.wynik || !a || k.g.faza !== 'akcja') return; if (!wPolu(a).length) koniecAkcji(k); }

  // ---- Tura wrogów --------------------------------------------------------------------------------------------------------------------------------------------------
  // Cień idzie tam, gdzie najbliższy z naszych stał dwie tury temu
  function celCienia(a, m, s, t) { let b = null, w = 999; const p = pole(m, s.i); for (const o of a.ag) if (o.stan === 'gra' && o.hist.length) { const h = t === 0 ? o.hist[Math.min(1, o.hist.length - 1)] : t === 1 ? o.hist[0] : o.i, d = p[h]; if (d < w) { w = d; b = h; } } return b; }
  const klatka = (a, ev) => ({ s: a.straz.filter(s => s.stan !== 'brak').map(s => ({ id: s.id, i: s.i, k: s.k, stan: s.stan, wid: s.znana || s.wid || s.typ === 'cien' ? 1 : 0, sl: s.sl })), ev });
  function koniecTury(k) {
    const a = k.g.a; if (!a || k.wynik || k.g.faza !== 'akcja') return TYLKO('Nie teraz.'); const kl = []; let ev = [];
    for (const o of wPolu(a)) { if (o.bieg) halas(k, o.i, o.id === 'listonosz' ? 2 : L.halasBiegu, ev, 1, 'Ktoś biega!'); }
    a.straz.forEach(s => { s.stop = 0; if (s.stan === 'brak' && a.tura >= s.od) { s.stan = 'wraca'; s.i = a.bram.slice().sort((x, y) => pole(mapa(a), s.tr[0])[x] - pole(mapa(a), s.tr[0])[y])[0]; pisz(k, s.n, 'Wróciłem.'); } }); a.kam.forEach(c => c.f++); if (a.para) a.para.forEach(q => { q.ti = (q.ti + 1) % q.tr.length; });
    if (a.zmiana && a.zmiana.includes(a.tura) && !a.bezZmiany) { a.straz.forEach(zmianaWarty); pisz(k, 'Straż', 'Zmiana warty! Nowe trasy, te same kapcie.'); ev.push({ t: 'zmiana' }); }
    for (const s of a.straz) if (s.typ === 'cien') { const m = mapa(a), c = celCienia(a, m, s, 0); if (c !== null) for (let q = 0; q < s.krokow; q++) { doCelu(m, s, c); const o = wPolu(a).concat(idacy(a)).find(x => sasiad(m, s.i, x.i)); if (o) { lapie(k, o, s, ev); s.stan = 'patrol'; break; } } }
    kl.push(klatka(a, ev));
    for (let sub = 1; sub <= 3 && !k.wynik && !a.koniec; sub++) {
      ev = []; const m = mapa(a), rusza = a.straz.filter(s => !s.stop && tempo(s) >= sub && s.typ !== 'cien'); if (!rusza.length && sub > 1) break;
      for (const s of a.straz) krokStraz(a, m, s, sub);
      for (const s of a.straz) if (s.stan === 'goni' && !s.stop && !k.wynik) { const o = wPolu(a).concat(idacy(a)).find(x => sasiad(m, s.i, x.i) && (!ukryty(m, x) || s.cel === x.i)); if (o) lapie(k, o, s, ev); }
      if (!k.wynik) for (const s of a.straz) if (czujny(s) && s.stan !== 'zagad') { const sp = a.straz.find(q => q.stan === 'spi' && !q.schow && q.cz < 90 && q !== s && q.i !== s.i && stozek(m, s.i, s.k, 3).some(w => w[0] === q.i && wolna(m, w[2], otwarte(a, a.straz), null))); if (sp && !a.ukladSpi) { sp.stan = 'sprawdza'; sp.cel = sp.i; sp.cz = 2; alarm(k, sp.i, ev, `${s.n} budzi: ${sp.n}.`); if (k.wynik) break; } }
      if (!k.wynik) spojrz(k, ev, sub === 1); widoki(k); kl.push(klatka(a, ev));
    }
    if (k.wynik || a.koniec) { dalej(k); return { ok: true, klatki: kl }; } ev = [];
    const m = mapa(a);
    for (const s of a.straz) { if (s.typ === 'pies' && s.stan !== 'zajety' && s.stan !== 'spi' && a.tura >= (s.szcz || 0)) { const o = wPolu(a).concat(idacy(a)).find(x => x.id !== 'hrabia' && x.lead !== 'hrabia' && m.z[x.i] !== '^' && pole(m, s.i)[x.i] <= 2); if (o) { s.szcz = a.tura + 3; ev.push({ t: 'szczek', i: s.i }); halas(k, o.i, 9, ev, 2, 'Co on tam znowu znalazł?'); pisz(k, s.n, 'Hau! Hau!'); } }
      if ((s.stan === 'spi' || s.stan === 'zagad') && --s.cz <= 0) { const sp = s.stan === 'spi'; s.stan = 'sprawdza'; s.cel = s.i; s.cz = 2; if (sp && !k.g.wyb.ukladT) alarm(k, s.i, ev, `${s.n} budzi się i liczy guziki.`); if (k.wynik) break; } }
    if (!k.wynik) for (const c of idacy(a)) if (c.odkryj && a.tura >= c.odkryj) { c.stan = 'zdrada'; alarm(k, c.i, ev, `${c.n} zdejmuje szalik i gwiżdże na patrol.`); break; }
    if (!k.wynik) { zdarzenia(k, ev); a.tura++; for (const o of wPolu(a)) { o.hist.unshift(o.i); o.hist.length = Math.min(o.hist.length, 3); o.bieg = 0; o.kr = krokow(k, o); } widoki(k); poznaj(k, ev); if (a.kolacja) kurierIdzie(k); }
    if (!k.wynik && a.tura > a.limit) { wPolu(a).forEach(o => { o.stan = 'ujety'; }); koniecAkcji(k, a.koniecT); }
    if (a.straz.every(s => s.stan !== 'spi')) a.ukladSpi = 0;
    kl.push(klatka(a, ev)); dalej(k); return { ok: true, klatki: kl };
  }
  const krokow = (k, o) => { const a = k.g.a, og = o.id === 'hrabia' ? 0 : Math.floor(a.cyw.filter(c => c.stan === 'idzie' && c.lead === o.id).length / 2); return Math.max(2, AGENCI[o.id].kr + (a.kawaDo >= a.tura ? 1 : 0) - (o.zmecz ? 1 : 0) - og); };
  function zdarzenia(k, ev) {   // pociąg: tunele, stacje, odczepianie wagonów
    const a = k.g.a; if (!a.rozklad) { if (a.ujsc) a.ujsc.forEach(u => { if (u.do === a.tura) { ev.push({ t: 'odjazd', i: u.i }); pisz(k, u.n, u.odj); } }); return; } const T = a.tura, m = mapa(a);
    if (tunelTeraz(a, T + 1)) for (const o of wPolu(a)) if (m.z[o.i] === '^') { if (a.pomosty.includes(x_(m, o.i))) { o.i += 2 * m.W; pisz(k, imie(o.id), 'Tunel! Spadam na pomost.'); continue; } o.stan = 'odpadl'; ev.push({ t: 'odpadl', i: o.i }); a.rz.forEach(r => { if (r.kto === o.id && !r.wyn) { r.kto = null; r.stracona = 1; } }); pisz(k, imie(o.id), 'Tunel niższy niż w rozkładzie. Siedzę w krzakach, wrócę pieszo.'); }
    for (const r of a.rozklad) if (r.typ === 'stacja' && r.t === T) { if (r.odcz !== undefined) odczep(k, r.odcz, ev); if (r.wsiada) { const w = a.wag[r.wsiada.w]; if (!w.odcz) { const tr = trasaWag(a, [r.wsiada.w]); const s = nowyStraz(k, { typ: r.wsiada.typ, tr }); s.i = w.x + a.dl + (4 + 1) * mapa(a).W; s.stan = 'wraca'; a.straz.push(s); pisz(k, s.n, 'Bilety do kontroli.'); } } }
    czyKoniec(k);
  }
  const trasaWag = (a, l) => { const m = mapa(a), p = l.map(w => [a.wag[w].x + 1 + 5 * m.W, a.wag[w].x + a.dl - 2 + 5 * m.W]); return trasaZ(m, p.flat()); };
  function odczep(k, w, ev) {
    const a = k.g.a, W = a.wag[w], m = mapa(a), x0 = W.x, x1 = W.x + a.dl; W.odcz = 1; const tu = i => x_(m, i) >= x0 && x_(m, i) <= x1; ev.push({ t: 'odczepiono', w }); pisz(k, 'Kolej', `Odczepiono wagon: ${WAGONY[W.typ].n.toLowerCase()}.`);
    a.ag.forEach(o => { if (o.stan === 'gra' && tu(o.i)) { o.stan = 'odpadl'; a.rz.forEach(r => { if (r.kto === o.id) r.stracona = 1; }); pisz(k, imie(o.id), 'Mój wagon został na bocznicy. Ja w nim.'); } }); a.cyw.forEach(c => { if (c.stan === 'idzie' && tu(c.i)) c.stan = 'zostal'; });
    a.t = a.t.map((r, y) => r.slice(0, x0) + ' '.repeat(x1 - x0 + 1) + r.slice(x1 + 1)); a.rz.forEach(r => { if (!r.got && tu(r.i)) { r.got = 1; r.stracona = 1; } }); a.kam.forEach(c => { if (tu(c.i)) c.wyl = 1; });
    a.straz = a.straz.filter(s => !tu(s.i)); a.straz.forEach(s => { if (s.tr.some(tu) || ((s.stan === 'sprawdza' || s.stan === 'goni') && tu(s.cel))) { s.tr = s.tr.filter(i => !tu(i)); s.ti = 0; s.stan = 'wraca'; if (!s.tr.length) s.tr = [s.i]; } }); a.pomosty = a.pomosty.filter(x => x < x0 || x > x1);
  }
  function kurierIdzie(k) { const a = k.g.a, c = a.cyw.find(q => q.id === 'kurier'); if (!c || c.stan !== 'czeka') return; const je = a.tura >= a.kolacja[0] && a.tura < a.kolacja[1], n = je ? c.jada : c.siedzi; if (c.i !== n) { c.i = n; pisz(k, 'Kurier', je ? 'Kolacja. Teczki nie zabieram, brudzi się sosem.' : 'Deser był suchy. Wracam do teczki.'); } }

  // ---- Budowa akcji ---------------------------------------------------------------------------------------------------------------------------------------------------
  const odbij = (t, h, v) => { let r = t.slice(); if (v) r.reverse(); if (h) r = r.map(w => w.split('').reverse().join('')); return r; };
  function czytajPlan(t) {   // znaki pomocnicze → pola i spis miejsc
    const kot = {}, W = t[0].length, wyn = t.map((w, y) => w.split('').map((c, x) => { if (!/[a-ln-rx-z0-9]/.test(c)) return c; kot[c] = y * W + x; const o = [t[y][x - 1], t[y][x + 1], (t[y - 1] || '')[x], (t[y + 1] || '')[x]]; return o.includes(':') ? ':' : o.includes(',') ? ',' : '.'; }).join('')); return { t: wyn, kot };
  }
  function trasaZ(m, p) { const l = []; if (p.length < 2) return p.slice(); for (let n = 0; n < p.length; n++) { const cel = p[(n + 1) % p.length], d = pole(m, cel); let i = p[n]; for (let q = 0; q < 200 && i !== cel; q++) { l.push(i); let b = i; for (const j of m.sas[i]) if (m.chS[j] && d[j] < d[b]) b = j; if (b === i) break; i = b; } } return l; }
  function trasa(m, kot, op, fh, fv) {
    const kd = c => { let d = 'NESW'.indexOf(c); if (fh && d % 2) d = (d + 2) % 4; if (fv && !(d % 2)) d = (d + 2) % 4; return d; };
    if (op.includes('>')) { const [p, d] = op.split('>'); return { tr: [kot[p]], kr: d.split('').map(kd) }; }
    const T = op.split(' '), l = []; for (let n = 0; n < T.length; n++) { const i = kot[T[n][0]], j = kot[T[(n + 1) % T.length][0]], w = Number(T[n].slice(1) || 0); for (let q = 0; q < 2 * w; q++) l.push(i); const s = trasaZ(m, [i, j]); const ile = pole(m, j)[i]; l.push(...s.slice(0, ile)); } return { tr: l };
  }
  function nowyStraz(k, o) {
    const a = k.g.a, uz = a ? a.straz.map(s => s.n) : [], n = o.typ === 'pies' ? wybierz(k, ['Azor', 'Baron', 'Pchła', 'Kapsel', 'Reks', 'Klucha']) : wybierz(k, STRAZNICY.filter(x => !uz.includes(x)));
    const s = Object.assign({ id: a ? a.idS++ : 0, n: o.typ === 'oficer' ? 'Inspektor ' + n : o.typ === 'cien' ? 'Cień' : n, cecha: o.typ === 'straz' ? KG.zWag(k, Object.entries(CECHY).map(([c, C]) => [c, C.w])) : 'zwykly', i: o.tr[0], k: 0, stan: 'patrol', ti: 0, cel: 0, cz: 0, obs: 0, znana: 0, wid: 0, sl: 0 }, o); return s;
  }
  // rzut budynku po odbiciu: pola, miejsca, schody, wejścia w stałej kolejności (A, B, C niezależnie od odbicia)
  function rzut_(plan, fh, fv) {
    const P = PLANY[plan], g = { lacza: [] }; if (P.pietro) fv = false; let r = czytajPlan(odbij(P.t, fh, fv));
    if (P.pietro) { const q = czytajPlan(odbij(P.pietro, fh, fv)), W0 = r.t[0].length, W = W0 * 2 + 1, pr = (i, x) => { const u = i % W0, y = (i - u) / W0; return y * W + u + x; }, kk = {}; for (const c in r.kot) kk[c] = pr(r.kot[c], 0); for (const c in q.kot) kk[c] = pr(q.kot[c], W0 + 1); const t = r.t.map((w, y) => w + ' ' + q.t[y]), s = t.join(''); for (const z of 'st') { const p1 = s.indexOf(z), p2 = s.indexOf(z, p1 + 1); if (p1 >= 0 && p2 >= 0) g.lacza.push([p1, p2]); } r = { t, kot: kk }; g.pietra = [0, W0 + 1]; g.pietroW = W0; }
    g.t = r.t; g.kot = r.kot; const W = g.t[0].length, H = g.t.length, s = g.t.join(''), nrW = i => (fv ? H - 1 - Math.floor(i / W) : Math.floor(i / W)) * 100 + (fh ? W - 1 - i % W : i % W); g.bram = []; for (let i = 0; i < s.length; i++) if (s[i] === 'E') g.bram.push(i); g.bram.sort((x, y) => nrW(x) - nrW(y)); return g;
  }
  // def: { nr, plan, wej, limit, ile (straż), rz(k, a, kot) … }
  function nowaAkcja(k, def) {
    for (let proba = 0; ; proba++) {
      const P = PLANY[def.plan], fh = !def.wagony && !!k.g.b.odb[0], fv = !def.wagony && !P.pietro && !!k.g.b.odb[1], a = k.g.a = { nr: k.nr, plan: def.plan, n: def.n || (P && P.n), t: null, lacza: [], tura: 1, limit: def.limit, alarm: 0, maxAl: PP(k, L.alarmy) - (def.cicho || 0), zas: PP(k, L.zasieg) + (def.bystro || 0), ag: [], straz: [], kam: [], rz: [], cyw: [], klucze: [], kod: 0, krople: 0, monety: 2, magnes: 0, kielbasa: 0, mundury: 0, wytrych: 0, kawaDo: 0, uspieni: 0, podejrz: 0, ciemnoDo: 0, idS: 1, szafy: [], tasma: [], bram: [], koniecT: 'Skończył się czas. Kto został w środku, ten został.' };
      let kot, m;
      if (def.wagony) { zlozPociag(k, a, def); m = mapa(a); kot = a.kot; delete a.kot; }
      else {
        const g = rzut_(def.plan, fh, fv); kot = g.kot; delete g.kot; Object.assign(a, g); m = mapa(a);
      }
      def.rz(k, a, kot, m); a.rz.forEach(r => { r.zost = r.zost || RZ[r.typ].k; r.got = r.got || 0; r.kto = null; r.wyn = 0; if (RZ[r.typ].stoi && r.i >= 0) a.t = a.t.map((w, y) => (y === y_(m, r.i) ? w.slice(0, x_(m, r.i)) + 'm' + w.slice(x_(m, r.i) + 1) : w)); }); m = mapa(a);
      if (!def.wagony) {
        const s = def.trasy || tasuj(k, P.s).slice(0, def.ile); s.forEach((op, n) => { const T = trasa(m, kot, op, fh, fv), x = nowyStraz(k, Object.assign({ typ: 'straz' }, T)); if (P.s2 && def.zmiana) x.tr2 = trasa(m, kot, P.s2[n % P.s2.length], fh, fv).tr; a.straz.push(x); });
        if (P.o && def.oficer) a.straz.push(nowyStraz(k, Object.assign({ typ: 'oficer' }, trasa(m, kot, P.o, fh, fv)))); tasuj(k, P.p).slice(0, def.psy || 0).forEach(op => a.straz.push(nowyStraz(k, Object.assign({ typ: 'pies' }, trasa(m, kot, op, fh, fv)))));
        tasuj(k, P.k).slice(0, def.kam || 0).forEach(op => { const T = trasa(m, kot, op, fh, fv); a.kam.push({ i: T.tr[0], kr: T.kr, f: rzut(k, 0, 1), wyl: 0 }); });
        if (P.para) a.para = P.para.map(q => { const [[x1, y1], [x2, y2]] = q.split(' ').map(z => z.split(',').map(Number)), l = [], n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)); for (let i = 0; i <= n; i++) { let x = Math.round(x1 + (x2 - x1) * i / n), y = Math.round(y1 + (y2 - y1) * i / n); if (fh) x = m.W - 1 - x; if (fv) y = m.H - 1 - y; l.push(y * m.W + x); } return { tr: l.concat(l.slice(1, -1).reverse()), ti: rzut(k, 0, n) }; });
      }
      if (P && P.lampy) { a.lampy = tasuj(k, P.lampy.split(' ')).slice(0, def.lamp || 5).map(z => kot[z]); a.t = a.t.map((w, y) => w.split('').map((c, x) => (c !== '.' && c !== ':' ? c : a.lampy.some(l => odl(m, l, y * m.W + x) <= 2.3 && wolna(m, linia(m, l, y * m.W + x), [], null)) ? '.' : ':')).join('')); m = mapa(a); }
      if (def.potem) def.potem(k, a, kot, m); a.straz.forEach(s => { s.zas = 0; if (s.tr.length > 1) s.ti = rzut(k, 0, s.tr.length - 1); s.i = s.tr[s.ti] ?? s.tr[0]; if (s.kr) s.k = s.kr[0]; else if (s.tr.length > 1) { const n = s.tr.find((x, q) => q > s.ti && x !== s.i); s.k = kier(m, s.i, n === undefined ? s.tr[0] : n); } });
      // start: nikt nie stoi przy wejściu; plansza musi się dać przejść w pojedynkę przy pełnej wiedzy
      const wej = def.wagony ? a.wejscia : a.bram; let dobrze = true; for (const s of a.straz) for (let q = 0; q < 24; q++) { if (s.stan === 'brak' || s.typ === 'cien' || wej.every(w => pole(m, w)[s.i] > 5)) break; s.ti = rzut(k, 0, s.tr.length - 1); s.i = s.tr[s.ti]; const n = s.tr[(s.ti + 1) % s.tr.length]; if (n !== s.i) s.k = kier(m, s.i, n); if (q === 23 && proba < 25) dobrze = false; }
      if (dobrze && def.sprawdz !== false) dobrze = daSie(k, a, wej, def); if (dobrze) break; if (proba > 40) { a.straz.pop(); a.limit += 4; if (proba > 60) break; if (daSie(k, a, wej, def)) break; }
    }
    const a = k.g.a, m = mapa(a), E = k.g.ekipa, wej = def.wagony ? a.wejscia : a.bram;
    def.skl.forEach((id, n) => { const o = { id, i: wej[(def.wej && def.wej[id]) || 0] ?? wej[0], kr: 0, stan: 'gra', przebr: id === 'szwaczka' ? 1 : 0, bieg: 0, uz: id === 'oui' ? 2 : 0, doz: id === 'cisza' ? 2 : 0, hist: [], zmecz: E[id] && E[id].zm >= 2 ? 1 : 0 }; if (def.wagony) o.i = wej[n % wej.length]; o.hist.push(o.i, o.i); a.ag.push(o); });
    const q = def.kup || {}; a.krople += q.krople || 0; a.monety += 2 * (q.monety || 0); a.wytrych = q.wytrych ? 1 : 0; a.mundury += q.mundur || 0; a.magnes = q.bateria || 0; a.kielbasa = q.kielbasa || 0; a.kawaDo = q.kawa ? 10 : 0; a.limit += 3 * (q.zegarek || 0); let r = q.rekonesans || 0; const mroczne = a.straz.filter(s => !s.znana && s.typ !== 'cien'); for (const s of mroczne) if (r-- > 0) s.znana = 1;
    a.limit0 = a.limit; a.ag.forEach(o => { o.kr = krokow(k, o); }); widoki(k); pisz(k, 'Kiosk', def.haslo || 'Łączność działa. Proszę nie szeptać za głośno.'); mow(k, a.ag[0].id, 'start'); k.g.faza = 'akcja'; return a;
  }
  // Czy jeden sprawny człowiek ze znajomością wszystkich tras zdąży: kolejne cele, potem wyjście. Zamki tylko z kluczy leżących na planie.
  function daSie(k, a, wej, def) {
    const m = mapa(a), o = { id: 'prakt', i: wej[0], kr: 4, przebr: 0, stan: 'gra', hist: [] }; const cele = def.proba ? def.proba(a) : a.rz.filter(r => r.typ === 'klucz' && r.co === '%').concat(a.rz.filter(r => r.wym)).map(r => r.i); if (!osiagalne(a, m, wej, cele)) return false; if (def.sprawdz === 'pola') return true;
    a.ag = [o]; const kl = a.klucze; a.klucze = ['%', '&']; a.kod = 1; const Z = zapowiedz(k, a.limit, o, true); let t0 = 0, ok = true; for (const c of cele.concat([null])) { const znak = new Uint8Array(m.N); if (c === null) (a.rozklad ? wej : a.bram).forEach(i => { znak[i] = 1; }); else for (let i = 0; i < m.N; i++) if (sasiad(m, i, c) && m.chA[i]) znak[i] = 1; if (c === null && a.rozklad) break; const w = szukaj(k, o, Z, znak, a.limit, t0); if (!w) { ok = false; break; } o.i = w.cel; t0 = w.t + 1; o.kr = 4; } a.ag = []; a.klucze = kl; a.kod = 0; return ok && t0 <= a.limit * 0.9;
  }
  function osiagalne(a, m, wej, cele) {   // zalewanie z kluczami: zamek na kod uznajemy za ścianę
    const kl = new Set(); for (;;) { const b = new Uint8Array(m.N), q = wej.slice(); q.forEach(i => { b[i] = 1; }); for (let h = 0; h < q.length; h++) for (const j of m.sas[q[h]]) if (!b[j] && (m.chA[j] || (m.zam[j] && kl.has(m.z[j])))) { b[j] = 1; q.push(j); } const dost = i => b[i] || m.sas[i].some(j => b[j]); let n = 0; a.rz.forEach(r => { if (r.typ === 'klucz' && !kl.has(r.co) && dost(r.i)) { kl.add(r.co); n++; } }); if (!n) return cele.every(dost); }
  }

  // ---- Szukanie drogi w czasie: gdzie stanąć pod koniec każdej tury, żeby nikt nie patrzył. Używa go bot i sprawdzanie planszy --------------------------------
  // cel = znaczniki pól; zwraca { t (za ile tur), cel, droga (pola na tę turę), zamek? } albo null
  let smialosc = 0;   // 1 = godzimy się na samo podejrzenie (gdy inaczej nie da się przejść)
  function szukaj(k, o, Z, cel, H, t0 = 0, kiedy) {
    const a = k.g.a, m = mapa(a), ch = moze(m, o), max = AGENCI[o.id].kr, zam = new Int8Array(m.N), warstwy = [], og = a.cyw.length ? ogon(a, o.id) : [], ogZle = (t, par, i) => { if (!og.length) return false; const po = Z.potem[t]; for (const j of (t === t0 ? lancuch(par, i, og) : lancuch(par, i, og.map(() => i)))) if (po[j] > smialosc && m.z[j] !== 'S') return true; return false; }; for (let i = 0; i < m.N; i++) if (m.zam[i]) zam[i] = kosztZamka(a, o, m.z[i]); let zb = [o.i];
    for (let t = t0; t < H && t < Z.teraz.length; t++) {
      const kr = t === t0 ? o.kr : max, te = Z.teraz[t], po = Z.potem[t], bl = Z.poz[t], d = new Int16Array(m.N).fill(99), par = new Int16Array(m.N).fill(-1), kub = []; for (let c = 0; c <= kr; c++) kub.push([]); zb.forEach(i => { d[i] = 0; par[i] = -2; kub[0].push(i); });
      let najl = -1, nk = 99;
      for (let c = 0; c <= kr; c++) for (const i of kub[c]) { if (d[i] !== c) continue; if (cel[i] && c < nk && (kiedy ? kiedy(t) : !ogZle(t, par, i) && !(po[i] === 3 || (po[i] > smialosc && !ukryty(m, { id: o.id, i }))))) { nk = c; najl = i; } for (const j of m.sas[i]) { const s = ch[j] ? 1 : zam[j] ? 1 + zam[j] : 0; if (!s) continue; const n = c + s; if (n <= kr && n < d[j] && te[j] <= smialosc && !bl.has(j)) { d[j] = n; par[j] = i; kub[n].push(j); } } }
      warstwy.push(par); if (najl >= 0) { let i = najl, dr = []; for (let w = warstwy.length - 1; w >= 0; w--) { dr = []; while (warstwy[w][i] !== -2) { dr.unshift(i); i = warstwy[w][i]; } } return { t, cel: najl, droga: dr }; }
      zb = []; for (let i = 0; i < m.N; i++) if (d[i] <= kr && (po[i] <= smialosc || (po[i] < 3 && ukryty(m, { id: o.id, i }))) && !m.zam[i] && !ogZle(t, par, i)) zb.push(i); if (!zb.length) return null;
    }
    return null;
  }

  // ---- Szyfry ------------------------------------------------------------------------------------------------------------------------------------------------------------
  const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', AZ25 = AZ.replace('J', ''), nr = c => AZ.indexOf(c), przes = (t, n) => t.replace(/[A-Z]/g, c => AZ[(nr(c) + n + 52) % 26]);
  const wiz = (t, kl, z) => { let i = 0; return t.replace(/[A-Z]/g, c => AZ[(nr(c) + z * kl[i++ % kl.length] + 52) % 26]); };
  const obrot = (i, r) => { let x = i % 3, y = Math.floor(i / 3); for (let q = 0; q < r; q++) { const t = x; x = 5 - y; y = t; } return y * 6 + x; };   // otwór i (0–8 w ćwiartce) po r ćwierćobrotach siatki 6×6
  function depesza(k, typ, tekst, daje, o = {}) {
    const d = Object.assign({ typ, daje, jawny: tekst, rozw: 0, podp: 0 }, o), P = KG.POZIOMY[k.poz].nr;
    if (typ === 'przes') { d.klucz = rzut(k, 3, 23); d.szyfr = przes(tekst, d.klucz); d.pr = 0; }
    if (typ === 'szach') { d.jawny = tekst = tekst.replace(/J/g, 'I'); d.klucz = wybierz(k, HASLA_SZACH); const r = AZ25.split('').filter(c => !d.klucz.includes(c)); d.reszta = r.join(''); const kw = d.klucz + d.reszta; d.szyfr = tekst.split('').map(c => (c === ' ' ? '/' : `${Math.floor(kw.indexOf(c) / 5) + 1}${kw.indexOf(c) % 5 + 1}`)).join(' '); d.pr = d.klucz.split('').map(() => ''); }
    if (typ === 'kol') { const n = [5, 6, 6, 7][P], cz = tekst.replace(/ /g, ''), w = Math.ceil(cz.length / n), pelny = cz.padEnd(n * w, 'X'); d.jawny = pelny; d.slowa = tekst; d.n = n; let pr; do { pr = tasuj(k, [...Array(n).keys()]); } while (pr.every((x, i) => x === i) || kolumny(pelny, n, pr) === pelny); d.klucz = pr; d.szyfr = kolumny(pelny, n, pr); d.pr = [...Array(n).keys()]; }
    if (typ === 'haslo') { d.klucz = o.klucz || wybierz(k, HASLA); d.szyfr = wiz(tekst, d.klucz.split('').map(nr), 1); d.pr = d.klucz.split('').map(() => 0); }
    if (typ === 'siatka') { const cz = tekst.replace(/ /g, '').slice(0, 36).padEnd(36, 'X'); d.jawny = cz; d.slowa = tekst; d.klucz = [...Array(9)].map(() => rzut(k, 0, 3)); const s = Array(36).fill(''); let p = 0; for (let r = 0; r < 4; r++) otwory(d.klucz, r).forEach(i => { s[i] = cz[p++]; }); d.szyfr = s.join(''); d.znane = tasuj(k, [...Array(9).keys()]).slice(0, [6, 5, 4, 4][P]).sort((x, y) => x - y); d.pr = d.klucz.map((x, i) => (d.znane.includes(i) ? x : -1)); }
    if (typ === 'podw') { const n = [4, 5, 5, 6][P], cz = tekst.replace(/ /g, ''), pelny = cz.padEnd(n * Math.ceil(cz.length / n), 'X'); let pr; do { pr = tasuj(k, [...Array(n).keys()]); } while (pr.every((x, i) => x === i) || kolumny(pelny, n, pr) === pelny); d.jawny = pelny; d.slowa = tekst; d.n = n; d.klucz = { n: rzut(k, 3, 23), kol: pr }; d.szyfr = przes(kolumny(pelny, n, pr), d.klucz.n); d.pr = { n: 0, kol: [...Array(n).keys()] }; }
    if (typ === 'nadaj') { d.klucz = o.klucz; d.szyfr = wiz(tekst, d.klucz.split('').map(nr), 1); d.pr = tekst.split('').map(() => ''); }
    return d;
  }
  const otwory = (kl, r) => kl.map((x, i) => (x < 0 ? -1 : obrot(i, x + r))).filter(i => i >= 0).sort((x, y) => x - y);
  // kolumny: tekst wierszami w n kolumnach; na miejscu i leży kolumna kol[i]
  const kolumny = (t, n, kol) => { let w = ''; for (let r = 0; r < t.length / n; r++) for (let c = 0; c < n; c++) w += t[r * n + kol[c]]; return w; };
  function odczyt(d) {   // co wychodzi przy bieżącym ustawieniu
    if (d.typ === 'przes') return przes(d.szyfr, -d.pr); if (d.typ === 'haslo') return wiz(d.szyfr, d.pr, -1); if (d.typ === 'kol') return kolumny(d.szyfr, d.n, d.pr); if (d.typ === 'podw') return kolumny(przes(d.szyfr, -d.pr.n), d.n, d.pr.kol);
    if (d.typ === 'szach') { const kw = d.pr.map(c => c || '·').join('') + d.reszta; return d.szyfr.split(' ').map(p => (p === '/' ? ' ' : kw[(p[0] - 1) * 5 + (p[1] - 1)])).join(''); }
    if (d.typ === 'siatka') return [0, 1, 2, 3].map(r => otwory(d.pr, r).map(i => d.szyfr[i]).join('')).join(' ').replace(/ /g, d.pr.includes(-1) ? ' ' : ''); return d.pr.map(c => c || '·').join('');
  }
  const zgadza = d => (d.typ === 'nadaj' ? d.pr.join('') === d.szyfr : odczyt(d) === d.jawny);
  const dep = (k, n) => { const x = k.g.faza === 'kret' ? k.g.m : k.g.b; return x && x.dep && x.dep[n]; };
  function szyfr(k, n, co, x, y) {   // ruch gracza przy depeszy
    const d = dep(k, n); if (!d || d.rozw) return TYLKO('Ta depesza jest już odczytana.');
    if (co === 'n') { if (d.typ === 'przes') d.pr = (d.pr + x + 26) % 26; else if (d.typ === 'podw') d.pr.n = (d.pr.n + x + 26) % 26; }
    else if (co === 'kolo' && d.typ === 'haslo') d.pr[x] = (d.pr[x] + y + 26) % 26; else if (co === 'zamien') { const l = d.typ === 'podw' ? d.pr.kol : d.pr; if (l[x] === undefined || l[y] === undefined) return TYLKO('Nie ma takiej kolumny.'); [l[x], l[y]] = [l[y], l[x]]; }
    else if (co === 'litera') { if (d.typ === 'szach') { const u = y ? d.pr.indexOf(y) : -1; if (u >= 0 && u !== x) d.pr[u] = d.pr[x]; d.pr[x] = y; } else if (d.typ === 'nadaj') d.pr[x] = y; } else if (co === 'otwor' && d.typ === 'siatka') { if (d.znane.includes(x)) return TYLKO('Ten otwór jest pewny.'); d.pr[x] = d.pr[x] === y ? -1 : y; } else return TYLKO('Nic z tego.');
    if (zgadza(d)) { d.rozw = 1; return { ok: true, rozw: true }; } return { ok: true };
  }
  function podpowiedz(k, n) {   // jedna godzina za jeden pewny element klucza
    const d = dep(k, n), B = k.g.faza === 'kret' ? k.g.m : k.g.b; if (!d || d.rozw) return TYLKO('Tu nie trzeba podpowiedzi.'); if (B.godz < 1) return TYLKO('Nie ma już godzin.'); B.godz--; d.podp++;
    if (d.typ === 'przes') { if (d.podp >= 2) d.pr = d.klucz; else { d.wskaz = `Przesunięcie jest między ${Math.max(1, d.klucz - 2)} a ${Math.min(25, d.klucz + 2)}.`; } }
    if (d.typ === 'szach') { const i = d.pr.findIndex((c, q) => c !== d.klucz[q]); const u = d.pr.indexOf(d.klucz[i]); if (u >= 0) d.pr[u] = ''; d.pr[i] = d.klucz[i]; } if (d.typ === 'haslo') { const i = d.pr.findIndex((c, q) => c !== nr(d.klucz[q])); d.pr[i] = nr(d.klucz[i]); }
    const uloz = l => { const c = [...Array(d.n).keys()].find(q => { const spr = l.map((x, i) => [x, i]); return spr[q][0] !== cel(q); }); const j = l.indexOf(cel(c)); [l[c], l[j]] = [l[j], l[c]]; }, cel = q => (d.typ === 'podw' ? d.klucz.kol : d.klucz).indexOf(q);
    if (d.typ === 'kol') uloz(d.pr); if (d.typ === 'podw') { if (d.pr.n !== d.klucz.n) d.pr.n = d.klucz.n; else uloz(d.pr.kol); } if (d.typ === 'siatka') { const i = d.pr.findIndex((x, q) => x !== d.klucz[q]); d.pr[i] = d.klucz[i]; d.znane.push(i); } if (d.typ === 'nadaj') { const i = d.pr.findIndex((c, q) => c !== d.szyfr[q]); d.pr[i] = d.szyfr[i]; }
    if (zgadza(d)) d.rozw = 1; return { ok: true, rozw: !!d.rozw };
  }
  const wie = (k, co) => !!(k.g.b && k.g.b.dep.some(d => d.rozw && d.daje === co));

  // ---- Narada -------------------------------------------------------------------------------------------------------------------------------------------------------------
  function dostepni(k) { const E = k.g.ekipa; return Object.keys(E).filter(id => E[id].stan === 'ok').concat(PRAKT); }
  function narada(k, o) {
    const b = k.g.b = Object.assign({ godz: 0, dep: [], kup: {}, skl: [], ile: 2, wej: {}, kand: null, bezPsow: 1 }, o); b.godz = Math.max(2, b.godz === undefined ? 0 : b.godz) + (k.g.premia || 0); k.g.premia = 0; b.godz0 = b.godz; b.odb = [szansa(k, 0.5) ? 1 : 0, szansa(k, 0.5) ? 1 : 0]; k.g.faza = 'biuro'; k.g.a = null;
    b.skl = dostepni(k).filter(id => !PRAKT.includes(id)).sort((x, y) => (k.g.ekipa[x].zm >= 2) - (k.g.ekipa[y].zm >= 2)).concat(PRAKT).slice(0, b.ile);
  }
  function kup(k, co, ile = 1) {
    const b = k.g.b, S = SPRZET[co]; if (!b || !S || k.g.faza !== 'biuro') return TYLKO('Nie teraz.'); const ma = b.kup[co] || 0, g = cenaSprzetu(k, co); if (ile > 0) { if (ma >= S.max) return TYLKO('Więcej nie uniesiemy.'); if (b.godz < g) return TYLKO('Nie ma tylu godzin.'); b.godz -= g; b.kup[co] = ma + 1; } else { if (!ma) return TYLKO('Tego nie ma w torbie.'); b.godz += g; b.kup[co] = ma - 1; } return { ok: true };
  }
  const cenaSprzetu = (k, co) => (co === 'mundur' && k.g.ekipa.szwaczka && k.g.ekipa.szwaczka.stan === 'ok' ? 2 : SPRZET[co].g);
  const naPolce = k => Object.keys(SPRZET).filter(c => (c !== 'kielbasa' || k.g.b.psy) && (c !== 'bateria' || k.g.b.kamery));
  function wybierzAgenta(k, id) { const b = k.g.b; if (!b || k.g.faza !== 'biuro' || b.sztywny) return TYLKO('Skład jest już ustalony.'); if (!dostepni(k).includes(id)) return TYLKO('Tej osoby dziś nie ma.'); const i = b.skl.indexOf(id); if (i >= 0) b.skl.splice(i, 1); else { if (b.skl.length >= b.ile) return TYLKO(`W samochodzie ${b.ile === 2 ? 'są dwa miejsca' : 'są trzy miejsca'}.`); b.skl.push(id); } return { ok: true }; }
  function wejscie(k, id, n) { const b = k.g.b; if (!b || !b.skl.includes(id)) return TYLKO('Ta osoba nie jedzie.'); b.wej[id] = n; return { ok: true }; }
  function zatrudnij(k, id) { const b = k.g.b; if (!b || !b.kand || !b.kand.includes(id)) return TYLKO('Nikt taki nie czeka.'); k.g.ekipa[id] = { stan: 'ok', zm: 0 }; k.g.wyb.odeslani = (k.g.wyb.odeslani || []).concat(b.kand.filter(x => x !== id)); b.kand = null; return { ok: true }; }
  function ruszaj(k) {
    const g = k.g, b = g.b; if (g.faza !== 'biuro') return TYLKO('Nie teraz.'); if (!b.skl.length) return TYLKO('Ktoś musi pojechać.'); if (b.fal && (!b.fal.co || !b.fal.zrodlo || !b.fal.podpis || !b.fal.pora)) return TYLKO('Fałszywka nie jest gotowa.'); if (b.kartW && !b.kart) return TYLKO('Najpierw kartoteka.');
    if (b.fal) { const n = b.dep.find(d => d.typ === 'nadaj'); g.wyb.fal = b.fal.co; b.fal.bledy = n.rozw ? 0 : n.pr.filter((c, i) => c !== n.szyfr[i]).length; }
    R[k.nr].akcja(k); return { ok: true };
  }
  const trasySzyfr = (k, a, ile) => { let n = ile; for (const s of a.straz) if (n > 0 && !s.znana && s.typ !== 'cien') { s.znana = 1; n--; } };
  const rekaRzeczy = (k, a, kot, znaki, extra) => {   // klucze i gratki na wolnych miejscach
    const w = tasuj(k, znaki.filter(z => kot[z] !== undefined)); let q = 0; const kl = extra.klucze || ''; for (const c of kl) a.rz.push({ id: 'k' + q, typ: 'klucz', co: c, i: kot[w[q++]], n: c === '%' ? 'klucz mosiężny' : 'klucz stalowy' }); for (let n = 0; n < (extra.gratki || 0) && q < w.length; n++) a.rz.push({ id: 'g' + n, typ: 'gratka', i: kot[w[q++]], n: wybierz(k, GRATKI) }); if (extra.mundur && q < w.length) a.rz.push({ id: 'mu', typ: 'mundur', i: kot[w[q++]], n: 'mundur' }); return w.slice(q);
  };

  // ---- Rozdziały ----------------------------------------------------------------------------------------------------------------------------------------------------------
  const cel = (t, jest, c, o) => Object.assign({ t, jest, cel: c, ok: jest >= c }, o), celAlarm = a => ({ t: 'Alarmy', jest: a.alarm, cel: a.maxAl, tekst: `${a.alarm} / ${a.maxAl}`, ok: false, zle: a.alarm >= a.maxAl - 1, p: a.alarm / a.maxAl });
  const ma = (a, id) => { const r = a && a.rz.find(q => q.id === id); return r && r.got && !r.stracona ? 1 : 0; }, wyniesione = (a, id) => { const r = a && a.rz.find(q => q.id === id); return r && r.wyn ? 1 : 0; };
  const wyszli = a => (a ? a.ag.filter(o => o.stan === 'wyszedl').length : 0), gratki = a => (a ? a.rz.filter(r => r.typ === 'gratka' && r.wyn).length : 0);
  const celeAkcji = (k, l) => { const a = k.g.a, r = l.map(([t, id]) => cel(t, a ? Math.max(ma(a, id), wyniesione(a, id)) : 0, 1)); r.push(cel('Wyjdź z budynku', wyszli(a), a ? Math.max(1, a.ag.filter(o => o.stan === 'gra' || o.stan === 'wyszedl').length) : k.g.b ? k.g.b.ile : 2)); if (a) r.push(celAlarm(a)); return r; };
  const zwyklyLimit = k => PP(k, L.limit[k.nr]);
  const R = {
    1: { ile: 2,
      zacznij(k) { narada(k, { godz: 3, ile: 2, sztywny: 1, plan: wybierz(k, ['kancelaria', 'redakcja']) }); k.g.b.skl = ['wtorek', 'oui']; },
      akcja(k) { const b = k.g.b; nowaAkcja(k, { plan: b.plan, limit: zwyklyLimit(k), ile: PP(k, L.straz[1]), skl: b.skl, wej: b.wej, kup: b.kup, haslo: 'Tu kiosk. Koperta jest z czerwoną pieczęcią. Reszta papierów to papiery.', rz: (k, a, kot) => { a.rz.push({ id: 'cel', typ: 'koperta', i: kot[1], n: 'koperta z czerwoną pieczęcią', wym: 1 }); rekaRzeczy(k, a, kot, ['4', '5', '6'], { klucze: '%', gratki: 1 }); } }); },
      cele: k => celeAkcji(k, [['Zabierz kopertę', 'cel']]), wygrana: a => wyniesione(a, 'cel'), tekst: 'Koperta leży na ladzie, między krzyżówkami a prognozą pogody. W środku są nazwiska i jedno słowo: Wachlarz.' },
    2: { ile: 2,
      zacznij(k) { const n = rzut(k, 1, 6), t = wybierz(k, ['dworzec', 'poczta']), nn = t === 'poczta' ? rzut(k, 1, 5) : n; narada(k, { godz: PP(k, L.godziny), ile: 2, psy: 1, kand: ['zero', 'golab'], plan: t, dep: [depesza(k, 'przes', wybierz(k, T_SKRYTKA).replace('{N}', LICZBY[nn]), 'skrytka', { tyt: 'Bilet z szatni', wstep: 'Kurier zapisał numer skrytki i przesunął cały alfabet o kilka liter. Zawsze o tyle samo.' }), depesza(k, 'szach', wybierz(k, T_TRASA), 'trasy', { tyt: 'Kartka stróża', wstep: 'Każda para cyfr to wiersz i kolumna na szachownicy. Pierwsze pola ktoś oderwał: brakujące litery układają się w słowo.' })] }); k.g.b.nr = nn; },
      akcja(k) { const b = k.g.b, zn = wie(k, 'skrytka'); nowaAkcja(k, { plan: b.plan, limit: zwyklyLimit(k), ile: PP(k, L.straz[2]), psy: PP(k, [0, 1, 1, 1]), skl: b.skl, wej: b.wej, kup: b.kup, haslo: zn ? `Tu kiosk. Skrytka numer ${b.nr}.` : 'Tu kiosk. Numeru skrytki nie znamy. Zła skrytka piszczy.', rz: (k, a, kot) => { const il = b.plan === 'poczta' ? 5 : 6; for (let q = 1; q <= il; q++) a.rz.push({ id: q === b.nr ? 'cel' : 'sk' + q, typ: 'skrytka', nr: q, i: kot[q], n: 'skrytka ' + q, wlasciwa: q === b.nr ? 1 : 0, wym: q === b.nr ? 1 : 0 }); a.numer = zn ? b.nr : 0; const re = rekaRzeczy(k, a, kot, b.plan === 'poczta' ? ['6', '7', '8'] : ['7', '8', 'f'], { klucze: '%', gratki: 1 }); if (re.length) a.rz.push({ id: 'be', typ: 'bezp', i: kot[re[0]], n: 'bezpieczniki' }); }, potem: (k, a) => { if (wie(k, 'trasy')) trasySzyfr(k, a, PP(k, L.trasy)); } }); },
      cele: k => celeAkcji(k, [['Odbierz przesyłkę ze skrytki', 'cel']]), wygrana: a => wyniesione(a, 'cel'), tekst: 'W paczce jest budzik, szalik i zaproszenie na przyjęcie w ambasadzie. Budzik nie tyka. Szalik jest ładny.' },
    3: { ile: 2,
      zacznij(k) { const c = [rzut(k, 1, 9), rzut(k, 1, 9), rzut(k, 1, 9)]; narada(k, { godz: PP(k, L.godziny), ile: 2, kamery: 1, kand: ['cisza', 'echo'], plan: wybierz(k, ['ambasada', 'skrzydlo']), dep: [depesza(k, 'kol', wybierz(k, T_KOD).replace('{A}', LICZBY[c[0]]).replace('{B}', LICZBY[c[1]]).replace('{C}', LICZBY[c[2]]), 'kod', { tyt: 'Bilecik z marynarki ambasadora', wstep: 'Tekst wpisano wierszami do tabelki, a potem pomieszano kolumny. Ustaw je z powrotem.' }), depesza(k, 'szach', wybierz(k, T_TRASA), 'trasy', { tyt: 'Grafik z kuchni', wstep: 'Kucharka notuje parami cyfr: wiersz, kolumna. Początek szachownicy zalał sos.' })] }); },
      akcja(k) { const b = k.g.b; nowaAkcja(k, { plan: b.plan, cicho: 1, bystro: PP(k, [0, 0, 0, 1]), limit: zwyklyLimit(k), ile: PP(k, L.straz[3]), oficer: KG.POZIOMY[k.poz].nr >= 1, kam: PP(k, [1, 2, 2, 3]), skl: b.skl, wej: b.wej, kup: b.kup, haslo: 'Tu kiosk. Na przyjęciu wolno stać. Na zapleczu nie wolno nawet oddychać.', rz: (k, a, kot) => { a.goscie = 1; a.klisza = 2; const D = tasuj(k, [['placa', 'lista płac agentury'], ['listy', 'listy miłosne ambasadora'], ['kolej', 'tajny rozkład kolei']]); D.forEach(([id, n], q) => a.rz.push({ id, typ: 'dok', i: kot[q + 1], n, wym: 0 })); a.kod = wie(k, 'kod') ? 1 : 0; const re = rekaRzeczy(k, a, kot, ['4', '5', 'f'], { klucze: '%&', gratki: 0, mundur: 1 }); if (re.length) a.rz.push({ id: 'pa', typ: 'panel', i: kot[re[0]], n: 'pulpit kamer' }); }, proba: a => { const d = a.rz.filter(r => r.typ === 'dok').map(r => r.i); return [d[0], d[1]]; }, potem: (k, a) => { if (wie(k, 'trasy')) trasySzyfr(k, a, PP(k, L.trasy)); } }); if (wie(k, 'kod')) k.g.a.kod = 1; },
      cele(k) { const a = k.g.a, l = [cel('Sfotografuj dwa z trzech dokumentów', a ? 2 - a.klisza : 0, 2), cel('Wyjdź z budynku', wyszli(a), a ? Math.max(1, a.ag.filter(o => o.stan === 'gra' || o.stan === 'wyszedl').length) : 2)]; if (a) l.push(celAlarm(a)); return l; }, wygrana: a => a.klisza <= 0 && wyszli(a) > 0,
      koniec(k) { k.g.wyb.dok = k.g.a.rz.filter(r => r.typ === 'dok' && r.wyn).map(r => r.id); }, tekst: 'Zdjęcia schną nad zlewem w piwnicy. Na jednym widać fragment naszej własnej ściany. Ktoś od nas pisze do nich listy.' },
    4: { zacznij: sprawaKreta, cele(k) { const m = k.g.m; return [cel('Wskaż zdrajcę', m.znaleziony ? 1 : 0, 1), { t: 'Dni do wyjazdu kuriera', jest: m.dzien, cel: m.dni, tekst: `${Math.max(0, m.dni - m.dzien + 1)} z ${m.dni}`, ok: false, zle: m.dzien >= m.dni, p: (m.dzien - 1) / m.dni }, { t: 'Fałszywe oskarżenia', jest: m.bledy, cel: m.maxBl + 1, tekst: `${m.bledy} / ${m.maxBl + 1}`, ok: false, zle: m.bledy >= m.maxBl, p: m.bledy / (m.maxBl + 1) }]; } },
    5: { ile: 3,
      zacznij(k) { const w = tasuj(k, ['sypial', 'kusz']), dl = tasuj(k, ['zwykly', 'pocz']), wag = ['bagaz', dl[0], w[0], 'resta', w[1], 'salon'], num = wybierz(k, [2, 4, 5]); narada(k, { godz: PP(k, L.godziny), ile: 3, psy: 0, kand: ['luneta', 'hrabia'], wag, num, dep: [depesza(k, 'haslo', wybierz(k, T_POCIAG).replace(/\{W\}/g, LICZBY[num + 1]), 'teczka', { klucz: k.g.wyb.kluczW, tyt: 'Depesza Wachlarza', wstep: 'Szyfr z hasłem: każda litera przesunięta o inną liczbę, w kółko według tajnego słowa. Wachlarz zawsze zaczyna od słowa RAPORT.' }), depesza(k, 'kol', wybierz(k, ['KONDUKTOR CHODZI TYLKO MIEDZY SWOIMI WAGONAMI', 'OCHRONA LICZY WAGONY I CO STACJA MA MNIEJ', 'STRAZ W POCIAGU BOI SIE TUNELI']), 'trasy', { tyt: 'Liścik konduktora', wstep: 'Tabelka z pomieszanymi kolumnami. Konduktor pisał w zakręcie.' })] }); },
      akcja(k) { const b = k.g.b; nowaAkcja(k, { plan: 'pociag', n: 'Ekspres nocny 1204', wagony: b.wag, limit: zwyklyLimit(k), skl: b.skl, kup: b.kup, sprawdz: 'pola', haslo: 'Tu kiosk. Wsiedliście do bagażowego. Bagażowy odczepią pierwszy.', rz: (k, a, kot) => { [2, 4, 5].forEach(w => a.rz.push({ id: w === b.num ? 'cel' : 'wa' + w, typ: 'walizka', i: kot[w + '1'], n: w === b.num ? 'teczka kuriera' : 'walizka', wlasciwa: w === b.num ? 1 : 0, wym: w === b.num ? 1 : 0 })); [0, 1].forEach(w => { if (kot[w + '7'] !== undefined) a.rz.push({ id: 'g' + w, typ: 'gratka', i: kot[w + '7'], n: wybierz(k, GRATKI) }); }); a.rz.push({ id: 'k0', typ: 'klucz', co: '%', i: kot['38'], n: 'klucz mosiężny' }); a.numer = wie(k, 'teczka') ? b.num + 1 : 0; const m = mapa(a); a.kolacja = [8, 24]; a.cyw.push({ id: 'kurier', n: 'Kurier', stan: 'czeka', i: kot['3a'], jada: kot['3a'] - m.W * 3 + 3, siedzi: sasWolny(m, kot[b.num + '1']), mowa: 'Proszę pani, ja i tak miałem rzucić tę robotę. Teczka gryzie w kolano.', znak: 'kapelusz' }); },
        potem: (k, a) => { const N = PP(k, L.straz[5]), uk = [[1], [2, 3], [4, 5], [3, 4], [5]]; uk.slice(0, N).forEach((l, n) => { const s = nowyStraz(k, { typ: n === 2 && KG.POZIOMY[k.poz].nr > 0 ? 'oficer' : 'straz', tr: trasaWag(a, l) }); a.straz.push(s); }); if (wie(k, 'trasy')) trasySzyfr(k, a, PP(k, [3, 3, 2, 1])); if ((k.g.wyb.dok || []).includes('kolej')) trasySzyfr(k, a, 2); kurierIdzie(k); a.rz.find(r => r.id === 'cel').kur = 1; } }); },
      cele: k => { const a = k.g.a, r = a && a.rz.find(q => q.id === 'cel'); const l = [cel('Zdobądź teczkę kuriera', ma(a, 'cel'), 1), cel('Wysiądź na stacji', wyszli(a), a ? Math.max(1, a.ag.filter(o => o.stan === 'gra' || o.stan === 'wyszedl').length) : 3)]; if (a) l.push(celAlarm(a)); if (r && r.stracona) { l[0].ok = false; l[0].zle = true; } return l; }, wygrana: a => wyniesione(a, 'cel'),
      koniec(k) { const c = k.g.a.cyw[0]; if (c && c.stan === 'dom') k.g.wyb.kurier = 'nasz'; }, tekst: 'Teczka jest pełna map i jednego sandwicza. Mapy prowadzą do Instytutu, o którym nikt nie słyszał. Sandwicz był dobry.' },
    6: { ile: 3, zacznij: zacznijFalszywke,
      akcja(k) { const g = k.g, b = g.b; if (g.etap === 1) { nowaAkcja(k, { plan: 'laznia', limit: PP(k, L.limit[61]), ile: PP(k, L.straz[61]), skl: b.skl, wej: b.wej, kup: b.kup, haslo: 'Tu kiosk. Ich kurier moczy się do północy. Podłóżcie kopertę do jego szafki i proszę nie pływać.', rz: (k, a, kot) => { const w = tasuj(k, ['1', '2', '3']); a.rz.push({ id: 'cel', typ: 'podmiana', i: kot[w[0]], n: 'szafka kuriera', wym: 1 }); a.rz.push({ id: 'g0', typ: 'gratka', i: kot[w[1]], n: wybierz(k, GRATKI) }); a.rz.push({ id: 'mu', typ: 'mundur', i: kot[w[2]], n: 'strój łaziebnego' }); }, potem: (k, a) => { if (wie(k, 'trasy')) trasySzyfr(k, a, PP(k, L.trasy)); } }); return; } akcjaInstytut(k); },
      cele(k) { const g = k.g, l1 = cel('Podłóż fałszywkę w łaźni', g.etap === 2 ? 1 : g.a ? wyniesione(g.a, 'cel') : 0, 1); if (g.etap === 1) return [l1].concat(g.a ? [cel('Wyjdź z łaźni', wyszli(g.a), Math.max(1, g.a.ag.filter(o => o.stan === 'gra' || o.stan === 'wyszedl').length)), celAlarm(g.a)] : [cel('Zabierz akta Wachlarza', 0, 2)]); return [cel('Zabierz akta Wachlarza', g.a ? ma(g.a, 'cel') + ma(g.a, 'cel2') : 0, 2), cel('Wyjdź z budynku', wyszli(g.a), g.a ? Math.max(1, g.a.ag.filter(o => o.stan === 'gra' || o.stan === 'wyszedl').length) : 3)].concat(g.a ? [celAlarm(g.a)] : []); },
      wygrana: (a, k) => (k.g.etap === 1 ? wyniesione(a, 'cel') && wyszli(a) > 0 : wyniesione(a, 'cel') && wyniesione(a, 'cel2')), tekst: 'W aktach Instytutu są adresy, plan domu i zdjęcie Pani Wachlarz jako dziecka. Już wtedy patrzyła, jakby coś wiedziała.' },
    7: { ile: 3,
      zacznij(k) { const c = [rzut(k, 1, 9), rzut(k, 1, 9)], uj = Object.keys(k.g.ekipa).filter(id => k.g.ekipa[id].stan === 'ujety'); narada(k, { godz: PP(k, L.godziny) + 1, ile: 3, kamery: 1, plan: 'parter', uj, dep: [depesza(k, 'siatka', wybierz(k, T_DOM).replace('{A}', LICZBY[c[0]]).replace('{B}', LICZBY[c[1]]), 'kod', { tyt: 'Kartka z ramki', wstep: 'Kartonik z otworami kładzie się na literach, czyta, obraca o ćwierć i czyta dalej. Część otworów znamy.' }), depesza(k, 'haslo', wybierz(k, T_ZMIANA), 'trasy', { klucz: wybierz(k, HASLA.filter(h => h !== k.g.wyb.kluczW)), tyt: 'Rozkaz dzienny', wstep: 'Szyfr z hasłem, ale hasło jest nowe. RAPORT na początku został. Przyzwyczajenie.' })] }); },
      akcja(k) { const b = k.g.b, P = KG.POZIOMY[k.poz].nr, sl = k.g.slad >= 5 ? 1 : 0; nowaAkcja(k, { plan: 'parter', n: 'Dom Wachlarza', limit: zwyklyLimit(k), ile: PP(k, L.straz[7]), oficer: 0, kam: PP(k, [1, 1, 2, 2]), zmiana: 1, skl: b.skl, wej: b.wej, kup: b.kup, haslo: 'Tu kiosk. Kartoteka i jeszcze dwie rzeczy. Które, to już wasza sprawa.', rz: (k, a, kot) => { a.kod = wie(k, 'kod') ? 1 : 0; a.zmiana = [9, 18, 27, 36]; a.rz.push({ id: 'cel', typ: 'kartoteka', i: kot[3], n: 'kartoteka', wym: 1 }, { id: 'cela', typ: 'cela', i: kot[5], n: 'cela', wym: 0 }, { id: 'ksiega', typ: 'ksiega', i: kot[2], n: 'księga szyfrów', wym: 0 }, { id: 'radio', typ: 'radio', i: kot[4], n: 'radiostacja', wym: 0 }, { id: 'wachlarz', typ: 'wachlarz', i: kot[1], n: 'wachlarz z kości', wym: 0 }, { id: 'uklad', typ: 'uklad', i: kot.g, n: 'Pani Wachlarz', wym: 0 }, { id: 'k0', typ: 'klucz', co: '&', i: kot[6], n: 'klucz stalowy' }); const wo = ['c', 'f', 'k', 'l'].filter(z => kot[z] !== undefined); a.rz.push({ id: 'k1', typ: 'klucz', co: '%', i: kot[wybierz(k, wo)], n: 'klucz mosiężny' }); (b.uj.length ? b.uj.slice(0, 2) : ['profesor']).forEach(id => a.cyw.push({ id, n: id === 'profesor' ? 'Profesor Abecadło' : imie(id), stan: 'cela', i: null, znak: id === 'profesor' ? 'okulary' : 'nasz', mowa: id === 'profesor' ? 'Zdążyłem ułożyć krzyżówkę ze szczebli.' : MOWA[id].start[0] })); }, proba: a => [a.rz.find(r => r.id === 'cel').i], potem: (k, a) => { if (wie(k, 'trasy')) trasySzyfr(k, a, 3); if (k.g.wyb.kret === 'puszczony') trasySzyfr(k, a, 2); if (sl && P) a.straz.push(nowyStraz(k, { typ: 'oficer', tr: a.straz[0].tr.slice() })); } }); if (wie(k, 'kod')) k.g.a.kod = 1; },
      cele(k) { const a = k.g.a, l = [cel('Zabierz kartotekę', ma(a, 'cel'), 1), cel('Zrób dwie z czterech rzeczy: cela, księga, radiostacja, wachlarz', zrobioneDom(a), 2), cel('Wyjdź z budynku', wyszli(a), a ? Math.max(1, a.ag.filter(o => o.stan === 'gra' || o.stan === 'wyszedl').length) : 3)]; if (a) l.push(celAlarm(a)); return l; }, wygrana: a => wyniesione(a, 'cel') && zrobioneDom(a, true) >= 2,
      koniec(k) { const a = k.g.a, w = k.g.wyb; w.dom = ['ksiega', 'wachlarz'].filter(id => wyniesione(a, id)).concat(['radio'].filter(id => ma(a, id)), a.cyw.some(c => c.stan === 'dom') ? ['cela'] : []); if (w.ukladT) w.uklad = 1; a.cyw.forEach(c => { if (c.stan === 'dom') { if (k.g.ekipa[c.id]) k.g.ekipa[c.id].stan = 'ok'; else w.profesor = 1; } }); }, tekst: 'Dom Wachlarza ma wybite okno, puste półki i jednego kota, który przyszedł z wami.' },
    8: { ile: 3, zacznij: zacznijCien, akcja: akcjaCien,
      cele(k) { const a = k.g.a, p = PP(k, L.domPotrzeba), l = [cel('Wyprowadź ludzi, nasi też się liczą', a ? wDomu(a) : 0, p)]; if (a) l.push({ t: 'Na ulicach', jest: 0, cel: 1, tekst: String(naUlicy(a)), ok: false, p: 0, zle: wDomu(a) + naUlicy(a) < p }, celAlarm(a)); return l; }, wygrana: (a, k) => wDomu(a) >= PP(k, L.domPotrzeba), koniec(k) { const a = k.g.a; k.g.dom = a.ag.filter(o => o.stan === 'wyszedl').map(o => o.id).concat(a.cyw.filter(c => c.stan === 'dom').map(c => c.id)); k.g.nieMa = a.ag.filter(o => o.stan !== 'wyszedl').map(o => imie(o.id)).concat(a.cyw.filter(c => c.stan !== 'dom' && !c.falsz).map(c => c.n)); }, tekst: 'O szóstej rano kiosk otwiera się jak zwykle. Ktoś kupuje gazetę i pyta, czy noc była spokojna.' }
  };
  // znaczniki na osi czasu akcji: [{ t, typ, n }]
  function os(k) { const a = k.g.a, l = []; if (!a) return l; (a.rozklad || []).forEach(r => l.push({ t: r.t, typ: r.typ, dl: r.dl || 1, n: r.typ === 'tunel' ? 'Tunel' : `${r.n}${r.odcz !== undefined ? ': odczepiają ' + ['pierwszy', 'drugi', 'trzeci'][r.odcz] + ' wagon od końca' : ': koniec trasy'}` })); if (a.kolacja) l.push({ t: a.kolacja[0], typ: 'kolacja', dl: a.kolacja[1] - a.kolacja[0], n: 'Kolacja kuriera' }); if (a.zmiana && !a.bezZmiany) a.zmiana.filter(t => t < a.limit).forEach(t => l.push({ t, typ: 'zmiana', dl: 1, n: 'Zmiana warty' })); if (a.ujsc) a.ujsc.forEach(u => l.push({ t: u.do, typ: 'odjazd', dl: 1, n: u.n + (u.id === 'kiosk' ? ' zamyka drzwi' : ' odjeżdża') })); const w = Math.min(...a.straz.filter(s => s.stan === 'brak').map(s => s.od)); if (w < 99) l.push({ t: w + 1, typ: 'powrot', dl: 1, n: 'Straż wraca' }); return l; }
  const podgladPlanu = k => { const b = k.g.b; return b && b.plan ? rzut_(b.plan, b.odb[0], b.odb[1]) : null; };
  const sasWolny = (m, i) => m.sas[i].find(j => m.chS[j] && m.z[j] !== 'D') ?? i;
  const zrobioneDom = (a, wyn) => (a ? ['ksiega', 'wachlarz'].filter(id => (wyn ? wyniesione(a, id) : ma(a, id))).length + ma(a, 'radio') + (wyn ? (a.cyw.some(c => c.stan === 'dom') ? 1 : 0) : ma(a, 'cela')) : 0);
  const wDomu = a => wyszli(a) + a.cyw.filter(c => c.stan === 'dom').length, naUlicy = a => wPolu(a).length + a.cyw.filter(c => !c.falsz && (c.stan === 'czeka' || c.stan === 'idzie')).length;

  function zlozPociag(k, a, def) {
    const w = def.wagony, DL = 10, t = Array(8).fill(''), kot = {}; a.wag = []; a.pomosty = []; a.dl = DL; const ww = ['^', '#', ':', ':', ':', '.', ':', '#'];
    w.forEach((typ, n) => { const x = n * (DL + 1), P = WAGONY[typ].t; a.wag.push({ typ, x, odcz: 0 }); for (let y = 0; y < 8; y++) { const s = y ? P[y - 1] : '^'.repeat(DL); for (let u = 0; u < DL; u++) { let c = s[u]; if (/[ab0-9]/.test(c)) { kot[n + c] = [x + u, y]; c = typ === 'bagaz' ? ':' : '.'; } if ((n === 0 && u === 0 || n === w.length - 1 && u === DL - 1) && c === 'D') c = '#'; t[y] += c; } if (n < w.length - 1) t[y] += y === 1 ? 'H' : ww[y]; } if (n < w.length - 1) a.pomosty.push(x + DL); });
    a.t = t; const W = t[0].length; for (const c in kot) kot[c] = kot[c][1] * W + kot[c][0]; a.kot = kot; a.wejscia = [2, 3, 1].map(y => (y + 1) * W + 1 + y).map((i, n) => 3 * W + 1 + n);
    const L5 = PP(k, [0, 0, 1, 1]); a.rozklad = [{ t: 5, typ: 'tunel', dl: 2 }, { t: 9, typ: 'stacja', odcz: 0, n: 'Mokra Dolna' }, { t: 13, typ: 'tunel', dl: 2 }, { t: 17, typ: 'stacja', odcz: 1, n: 'Zakręt Mały', wsiada: { w: 3, typ: 'straz' } }, { t: 21, typ: 'tunel', dl: 3 }, { t: 25, typ: 'stacja', odcz: 2, n: 'Granicznik', wsiada: L5 ? { w: 4, typ: 'oficer' } : undefined }, { t: 29, typ: 'tunel', dl: 1 }, { t: 33, typ: 'stacja', n: 'Port Końcowy' }]; a.koniecT = 'Pociąg dojechał do końca. Na peronie czekali panowie z kwiatami i kajdankami.';
  }

  // ---- Rozdział 4: kret ------------------------------------------------------------------------------------------------------------------------------------------------
  // m = { osoby: [8], kret, dzien, dni, godz, wersje: { id: 0–2 }, obiady: [[pary] na każdy dzień], chory: [id na każdy dzień], hist: [{ dzien, wersje, pary, chory, wynik: 0–2 | -1 }],
  //   akta: [{ kto: [ids], falsz, tekst, szyfr }], dep: [depesza], obs: [{ dzien, id, budka, t }], skresl: [ids], bledy, znaleziony }
  const TEMATY = [['Gdzie jest nowa kryjówka?', ['w pralni', 'w piekarni', 'w bibliotece']], ['Kto jedzie do Triestu?', ['kucharz', 'fryzjer', 'nikt']], ['Jakie jest hasło tygodnia?', ['parasol', 'sardynka', 'metronom']], ['Kiedy przyjdzie paczka?', ['w środę', 'w piątek', 'nigdy']], ['Co jest w sejfie?', ['mikrofilm', 'herbata', 'drugi sejf']], ['Czym jedzie kurier?', ['promem', 'tramwajem', 'windą']]];
  const AKTA_P = ['RAPORT ONI WIEDZA O DWORCU', 'RAPORT KLISZA SCHNIE W PIWNICY NAD ZLEWEM', 'RAPORT KUPILI TRZECIE KRZESLO', 'RAPORT KSIEGOWY LICZY GUZIKI', 'RAPORT W KIOSKU PIJE SIE KAWE BEZ CUKRU', 'RAPORT ZA GAZETAMI SA DRZWI ZA DRZWIAMI SCHODY'], AKTA_F = ['UWAGA ZDRAJCA MA ZIELONY KAPELUSZ', 'UWAGA PISZE SZCZERZE BO LUBIE', 'DRODZY PRZYJACIELE TO NAPRAWDE JA'];
  function sprawaKreta(k) {
    const g = k.g, nasi = Object.keys(g.ekipa).filter(id => g.ekipa[id].stan === 'ok'), os = tasuj(k, Object.keys(BIURO).concat(tasuj(k, nasi).slice(0, 4))), dop = ['cisza', 'echo', 'zero', 'golab'].filter(x => !os.includes(x)); while (os.length < 8) os.push(dop.shift()); const kret = wybierz(k, os), dni = PP(k, L.kretDni), P = KG.POZIOMY[k.poz].nr;
    const pary = () => { const t = tasuj(k, os); return [0, 2, 4, 6].map(i => [t[i], t[i + 1]]); }, inni = os.filter(x => x !== kret), kl = wybierz(k, HASLA); g.wyb.kluczW = kl; const pr = tasuj(k, AKTA_P).slice(0, [2, 2, 1, 1][P]);
    const akta = tasuj(k, pr.map((t, n) => ({ falsz: 0, tekst: t, kto: [kret].concat(tasuj(k, inni).slice(0, 4 + (P > 1 ? P - 1 : n % 2))) })).concat([{ falsz: 1, tekst: wybierz(k, AKTA_F), kto: tasuj(k, inni).slice(0, 3) }])); akta.forEach(x => { x.szyfr = wiz(x.tekst, kl.split('').map(nr), 1); x.kto = tasuj(k, x.kto); });
    const wzor = akta.find(x => !x.falsz); g.faza = 'kret'; g.a = null; g.b = null;
    const ob = [...Array(dni + 1)].map(pary), budkarze = tasuj(k, inni).slice(0, 2 + (P > 0 ? 1 : 0)); g.m = { osoby: os, kret, dzien: 1, dni, godz: [6, 5, 4, 2][P] + (g.premia || 0), wersje: {}, obiady: ob, chory: [...Array(dni + 1)].map(() => wybierz(k, os)), hist: [], akta, dep: [depesza(k, 'haslo', wzor.tekst, 'akta', { klucz: kl, tyt: 'Depesze z szuflady Wachlarza', wstep: 'Wszystkie kartki zapisano tym samym hasłem. Prawdziwy donos zaczyna się od słowa RAPORT.' })], obs: [], skresl: [], bledy: 0, maxBl: PP(k, L.kretBledy), znaleziony: 0, budkarze, tematy: tasuj(k, TEMATY.map((_, i) => i)).slice(0, 6), poczta: [], wiesci: [] };
    g.premia = 0; if ((g.wyb.dok || []).includes('placa')) { g.m.skresl = tasuj(k, inni).slice(0, 2); g.m.wiesci.push(`Lista płac z ambasady: ${g.m.skresl.map(imie).join(' i ')} nie biorą od nich ani grosza.`); }
    os.forEach(id => { g.m.wersje[id] = 0; });
  }
  function wersja(k, id, w) { const m = k.g.m; if (k.g.faza !== 'kret' || !m.osoby.includes(id)) return TYLKO('Nie ma takiej osoby.'); m.wersje[id] = w === undefined ? (m.wersje[id] + 1) % 3 : w; return { ok: true }; }
  function notuj(k, id) { const m = k.g.m; if (!m || !m.osoby.includes(id)) return TYLKO('Nie ma takiej osoby.'); m.not = m.not || {}; m.not[id] = ((m.not[id] || 0) + 1) % 3; return { ok: true }; }   // własne zapiski gracza: 0 nic, 1 podejrzany, 2 czysty
  // wynik dnia wynika z zasad, które gracz zna: chory milczy, a para obiadowa z różnymi wersjami wietrzy podstęp
  const wynikDnia = (m, h, id) => { if (h.chory === id) return -1; const p = h.pary.find(q => q.includes(id)), dr = p[0] === id ? p[1] : p[0]; return h.chory !== dr && h.wersje[dr] !== h.wersje[id] ? -1 : h.wersje[id]; };
  function koniecDnia(k, sledz) {
    const g = k.g, m = g.m; if (g.faza !== 'kret' || k.wynik) return TYLKO('Nie teraz.'); if (sledz) { if (!m.osoby.includes(sledz)) return TYLKO('Nie ma takiej osoby.'); if (m.godz < 2) return TYLKO('Na śledzenie potrzeba 2 godzin.'); m.godz -= 2; }
    const d = m.dzien, h = { dzien: d, wersje: Object.assign({}, m.wersje), pary: m.obiady[d], chory: m.chory[d], temat: m.tematy[(d - 1) % 6] }; h.wynik = wynikDnia(m, h, m.kret); m.hist.push(h); const zwloka = KG.POZIOMY[k.poz].nr >= 2 ? 1 : 0; h.od = d + 1 + zwloka;
    if (sledz) { const kr = sledz === m.kret && h.wynik >= 0, bu = kr || m.budkarze.includes(sledz); m.obs.push({ dzien: d, id: sledz, budka: bu ? 1 : 0, t: bu ? 'Wieczorem stoi 20 minut w budce telefonicznej.' : `Wieczorem ${SEKRETY[sledz] || 'nie robi nic, bardzo dokładnie'}. Budki nie było.` }); }
    m.dzien++; if (m.dzien > m.dni) { KG.porazka(k, `Kurier wyjechał z kompletem naszych adresów. Zdrajcą był ktoś, kto co rano mówił ci dzień dobry: ${imie(m.kret)}.`); } return { ok: true, h };
  }
  function oskarz(k, id) {
    const g = k.g, m = g.m; if (g.faza !== 'kret' || k.wynik || !m.osoby.includes(id)) return TYLKO('Nie teraz.');
    if (id === m.kret) { m.znaleziony = 1; g.faza = 'decyzja'; return { ok: true, trafione: true }; }
    m.bledy++; m.skresl.push(id); g.wyb.obrazeni = (g.wyb.obrazeni || []).concat(id); if (g.ekipa[id]) g.ekipa[id].stan = 'odszedl'; m.wiesci.push(`${imie(id)} oddaje klucze i kubek. Kubek był prywatny.`); if (m.bledy > m.maxBl) KG.porazka(k, `Po ${['', 'drugim ', 'trzecim '][m.maxBl]}fałszywym oskarżeniu nikt już nie przyszedł na zebranie. Zdrajca też nie, bo pakował walizkę: ${imie(m.kret)}.`);
    return { ok: true, trafione: false };
  }
  const DECYZJE = { areszt: { n: 'Zamknij w archiwum', op: '+3 godziny na następną naradę.' }, odwrocony: { n: 'Niech pisze dalej, ale pod dyktando', op: 'Fałszywka w rozdziale 6 wiarygodniejsza o 1. W ostatnim rozdziale trzeba wyprowadzić o jedną osobę więcej.' }, puszczony: { n: 'Wypuść i idź śladem', op: 'W Domu Wachlarza znasz od razu dwie trasy straży. Wachlarz wie o was więcej: +2 do śladu.' } };
  function decyzja(k, co) {
    const g = k.g, m = g.m; if (g.faza !== 'decyzja' || !DECYZJE[co] || k.wynik) return TYLKO('Nie teraz.'); g.wyb.kret = co; g.wyb.kretId = m.kret; if (g.ekipa[m.kret]) g.ekipa[m.kret].stan = 'kret'; if (co === 'areszt') g.premia = (g.premia || 0) + 3; if (co === 'puszczony') g.slad += 2; const uz = m.dzien;
    KG.wygrana(k, m.bledy ? 1 : uz <= Math.ceil(m.dni / 2) ? 3 : 2, `${imie(m.kret)}. ${co === 'areszt' ? 'W archiwum jest zimno, ale są tam wszystkie kryminały.' : co === 'odwrocony' ? 'Od dziś pisze to, co dyktujesz. Interpunkcję ma lepszą.' : 'Ostatni tramwaj, walizka, bilet w jedną stronę. Za tramwajem jechał ktoś od nas, na rowerze.'}`); return { ok: true };
  }
  // kto jeszcze może być zdrajcą według tego, co widać (dla bota i do kontroli)
  function podejrzani(k) { const m = k.g.m, od = m.dep[0].rozw; return m.osoby.filter(id => !m.skresl.includes(id) && (!od || m.akta.every(x => x.falsz || x.kto.includes(id))) && m.hist.every(h => h.od > m.dzien || wynikDnia(m, h, id) === h.wynik) && m.obs.every(o => o.id !== id || o.budka || m.hist.find(h => h.dzien === o.dzien).od > m.dzien || m.hist.find(h => h.dzien === o.dzien).wynik < 0)); }

  // ---- Rozdział 6: fałszywka ----------------------------------------------------------------------------------------------------------------------------------------------
  const FALSZ = {
    port: { n: 'Rozładunek w porcie', slowo: 'STATEK', op: 'Połowa straży jedzie do portu i wraca w 13. turze. Zostaje jej pies.' }, kontrola: { n: 'Kontrola z centrali', slowo: 'MUNDUR', op: 'Straż stoi na baczność do 12. tury, a wasi zaczynają w mundurach. W 12. turze przychodzi prawdziwy inspektor.' },
    gaz: { n: 'Ulatnia się gaz', slowo: 'ZAPACH', op: 'Do 8. tury w budynku nie ma nikogo. Potem wracają wszyscy naraz, a czasu jest o 6 tur mniej.' }, zdrajca: { n: 'Ich kapitan to zdrajca', slowo: 'KAPITAN', op: 'Dwaj strażnicy znikają na dobre i znasz kod. Za to dochodzi kamera.' }
  };
  const SZCZEGOLY = {
    zrodlo: { t: 'Skąd przyszła', l: [['prom', 'kapitan promu', 'Kapitan promu wozi im pocztę od roku i nigdy się nie pomylił.', 'Kapitan promu od maja siedzi u nich w piwnicy.'], ['stroiciel', 'stroiciel fortepianów', 'Stroiciel fortepianów bywa u nich co tydzień i wszyscy go lubią.', 'Stroiciel fortepianów okazał się głuchy. Śmiali się z tego miesiąc.'], ['konsul', 'konsul w Trieście', 'Konsul w Trieście dostaje od nich wino na święta.', 'Konsul w Trieście nie żyje od wtorku. Pili za to.'], ['telegraf', 'telegraf na wyspie', 'Telegraf na wyspie to ich ulubione źródło: drogie, więc dobre.', 'Telegraf na wyspie spłonął w marcu i oni sami to zrobili.'], ['szatniarz', 'szatniarz w operze', 'Szatniarz w operze sprzedał im już trzy prawdziwe płaszcze.', 'Szatniarza w operze przesłuchiwali. Nic nie wie, nawet o płaszczach.']] },
    podpis: { t: 'Kto podpisuje', l: [['pelikan', 'Pelikan', 'Pelikan to ich najstarszy człowiek. Wierzą mu z grzeczności.', 'Pelikan odszedł na emeryturę i hoduje króliki. Byli na pożegnaniu.'], ['trzeci', 'Trzeci Kuzyn', 'Trzeci Kuzyn przysłał im w tym roku same trafne rzeczy.', 'Trzeci Kuzyn pokłócił się z nimi o rachunek za taksówkę.'], ['sowa', 'Sowa z Południa', 'Sowa z Południa pisze rzadko, więc czytają ją na głos.', 'Sowa z Południa pracuje dla nas i oni o tym wiedzą.'], ['doktor', 'Doktor bez Numeru', 'Doktor bez Numeru leczy ich szefową na kaszel.', 'Doktor bez Numeru stracił dyplom. Dyplom był ich.'], ['ciotka', 'Ciotka', 'Ciotka dostaje od nich kwiaty w każdy poniedziałek.', 'Ciotka przestała istnieć po ostatniej reorganizacji.']] },
    pora: { t: 'Kiedy to będzie', l: [['swit', 'o świcie', 'Ich analityk twierdzi, że wszystko dzieje się o świcie. Dostał za to medal.', 'O świcie nic się nie dzieje. Sprawdzali cały październik.'], ['niedziela', 'w niedzielę', 'Na niedzielę mają już przygotowany alarm i kanapki.', 'W niedzielę port, centrala i gazownia są zamknięte. Sami to sobie zapisali.'], ['deszcz', 'przy pierwszym deszczu', 'Czekają na deszcz. Kupili sto parasoli.', 'Meteorolog obiecał im suszę do wiosny.'], ['pelnia', 'w pełnię', 'Pełnię zaznaczyli w kalendarzu na czerwono.', 'Pełnia była wczoraj. Nic się nie stało, byli rozczarowani.'], ['fajrant', 'po fajrancie', 'Po fajrancie wzmacniają czujność. Tak im się zdaje.', 'Po fajrancie nikt u nich nie czyta depesz.']] }
  };
  function zacznijFalszywke(k) {
    const g = k.g; g.etap = 1; const F = {}; for (const c in SZCZEGOLY) { const w = tasuj(k, SZCZEGOLY[c].l).slice(0, 3); F[c] = { opcje: tasuj(k, w.map(x => x[0])), dobra: w[0][0], zla: w[1][0] }; } const kl = g.wyb.kluczW || wybierz(k, HASLA);
    const f = []; for (const c in F) { const x = SZCZEGOLY[c].l; f.push({ c, t: x.find(q => q[0] === F[c].dobra)[2], sz: 1 }, { c, t: x.find(q => q[0] === F[c].zla)[3], sz: 0 }); }
    narada(k, { godz: PP(k, L.godziny), ile: 2, plan: 'laznia', fal: { co: null, zrodlo: null, podpis: null, pora: null, F, fakty: tasuj(k, f) }, dep: [depesza(k, 'nadaj', 'PARASOL', 'nadanie', { klucz: kl, tyt: 'Nasza fałszywka', wstep: 'Tym razem szyfrujesz ty. Hasło wroga już znasz: pod każdą literą tekstu stoi litera hasła.' }), depesza(k, 'szach', wybierz(k, ['UFAJA TYLKO TYM KTORZY PISZA O POGODZIE', 'NIE WIERZA NIKOMU KTO BYL NA EMERYTURZE', 'CZYTAJA KAZDE SLOWO DWA RAZY I RAZ WSPAK']), 'trasy', { tyt: 'Notatka łaziebnego', wstep: 'Para cyfr to wiersz i kolumna. Brakuje początku szachownicy. Notatka zdradza też, komu wierzą.' })] });
  }
  function ustawFalsz(k, co, x) { const b = k.g.b; if (!b || !b.fal || k.g.faza !== 'biuro') return TYLKO('Nie teraz.'); if (co === 'co') { if (!FALSZ[x]) return TYLKO('Nie ma takiej wersji.'); b.fal.co = x; const n = b.dep.findIndex(d => d.typ === 'nadaj'), s = b.dep[n]; if (s.jawny !== FALSZ[x].slowo) b.dep[n] = depesza(k, 'nadaj', FALSZ[x].slowo, 'nadanie', { klucz: s.klucz, tyt: s.tyt, wstep: s.wstep }); } else { if (!b.fal.F[co] || !b.fal.F[co].opcje.includes(x)) return TYLKO('Nie ma takiego szczegółu.'); b.fal[co] = x; } return { ok: true }; }
  const wiarygodnosc = (k, f, alarmy) => { let w = 0; for (const c in f.F) w += f[c] === f.F[c].dobra ? 1 : f[c] === f.F[c].zla ? -1 : 0; return w - (f.bledy || 0) - alarmy + (k.g.wyb.kret === 'odwrocony' ? 1 : 0); };
  function drugiEtap(k) {
    const g = k.g, f = g.b.fal, a = g.a, w = wiarygodnosc(k, f, a.alarm); g.wyb.uwierzyli = w >= [1, 2, 3, 3][KG.POZIOMY[k.poz].nr] ? 1 : 0; g.wyb.wiara = w; const kup0 = {}; g.slad += a.alarm; g.wyb.alarmyA = a.alarm; g.wyb.gratA = gratki(a); a.ag.forEach(o => { if (g.ekipa[o.id]) { if (o.stan === 'ujety') g.ekipa[o.id].stan = 'ujety'; } }); g.etap = 2; const godz = Math.max(3, Math.round(PP(k, L.godziny) * 0.6));
    narada(k, { godz, ile: 3, psy: 1, kamery: 1, kup: kup0, plan: wybierz(k, ['instytut', 'laboratorium']), meldunek: g.wyb.uwierzyli ? `Uwierzyli. ${FALSZ[g.wyb.fal].op}` : 'Nie uwierzyli. Wysłali nam z powrotem kopertę z poprawionymi przecinkami i podwoili czujność.', dep: [] });
  }
  function akcjaInstytut(k) {
    const g = k.g, b = g.b, co = g.wyb.uwierzyli ? g.wyb.fal : null, ile = PP(k, L.straz[62]) + (co ? 0 : 1);
    nowaAkcja(k, { plan: b.plan, limit: PP(k, L.limit[62]) - (co === 'gaz' ? 6 : 0), ile, psy: co === 'port' ? 1 : KG.POZIOMY[k.poz].nr >= 2 ? 1 : 0, kam: 1 + (co === 'zdrajca' ? 1 : 0), skl: b.skl, wej: b.wej, kup: b.kup, haslo: co ? 'Tu kiosk. Wzięli to na poważnie. Macie trochę spokoju, nie zmarnujcie go na herbatę.' : 'Tu kiosk. Czekają na nas. Proszę wejść mimo to.',
      rz: (k, a, kot) => { a.rz.push({ id: 'cel', typ: 'akta', i: kot[1], n: 'akta Instytutu, tom I', wym: 1 }, { id: 'cel2', typ: 'akta', i: kot[b.plan === 'instytut' && szansa(k, 0.5) ? 3 : 2], n: 'akta Instytutu, tom II', wym: 1 }); rekaRzeczy(k, a, kot, ['4', '5', 'f', 'e'], { klucze: '%&', gratki: 1 }); if (co === 'zdrajca') a.kod = 1; },
      potem: (k, a, kot, m) => {
        if (co === 'port') a.straz.filter(s => s.typ !== 'pies').slice(0, Math.floor(ile / 2)).forEach(s => { s.stan = 'brak'; s.od = 12; }); if (co === 'gaz') a.straz.forEach(s => { s.stan = 'brak'; s.od = 7; }); if (co === 'zdrajca') a.straz.splice(0, 2);
        if (co === 'kontrola') { a.straz.forEach(s => { if (s.typ === 'straz') { s.tr2 = s.tr; s.tr = [s.tr[0]]; const d = [0, 1, 2, 3].sort((x, y) => stozek(m, s.tr[0], y, 5).length - stozek(m, s.tr[0], x, 5).length); s.kr = [d[0], d[1]]; } }); a.zmiana = [11]; const of = nowyStraz(k, { typ: 'oficer', tr: a.straz[0].tr2.slice() }); of.stan = 'brak'; of.od = 11; a.straz.push(of); } if (!co) { const s = a.straz.find(q => q.typ === 'straz'); if (s) { s.typ = 'oficer'; s.cecha = 'zwykly'; s.n = 'Inspektor ' + s.n; } }
      } });
    if (co === 'kontrola') g.a.ag.forEach(o => { o.przebr = 1; }); if (co === 'zdrajca') g.a.kod = 1;
  }

  // ---- Rozdział 8: Cień -----------------------------------------------------------------------------------------------------------------------------------------------------
  const KONTAKTY = { kucharka: ['Kucharka ambasadora', 'Zabrałam chochlę. Bez niej nie jestem sobą.', 'otworzyła jadłodajnię, w której nikt nie pyta o przepis'], zegarmistrz: ['Zegarmistrz Tik', 'Spóźniacie się cztery minuty. Notuję.', 'naprawia zegar na ratuszu i pilnuje, żeby się spóźniał'], spiewaczka: ['Śpiewaczka Dolores', 'Mogę iść cicho. Śpiewać cicho nie umiem.', 'śpiewa w operze i czasem mruga do trzeciego rzędu'], bileter: ['Bileter Mruk', 'Mhm.', 'kasuje bilety i nadal mówi „mhm”'], student: ['Student od rozkładu', 'Tramwaj był o czwartej. Mówiłem.', 'zdał kolejnictwo, za trzecim razem'], fryzjer: ['Fryzjer Lorenzo', 'Przepraszam za włosy. Uciekałem w wałkach.', 'strzyże pół miasta i wie więcej niż my'], tlumacz: ['Tłumacz Bez Słów', 'Nie mam komentarza w żadnym języku.', 'tłumaczy napisy do filmów niemych'], nurek: ['Nurek Anatol', 'Na lądzie czuję się ciężki.', 'szuka w porcie naszego radia, już trzeciego'], bibliotekarka: ['Bibliotekarka Szept', 'Proszę ciszej. Mówię poważnie.', 'przyjmuje zwroty książek po terminie i nie pyta, skąd ta dziura po kuli'], kominiarz: ['Kominiarz Dach', 'Dachy tu śliskie, ale widok uczciwy.', 'przynosi szczęście za drobną opłatą'] };
  const KARTOTEKA = { spal: { n: 'Spal w piecu', op: 'Dym ściąga jednego strażnika pod kiosk na początku akcji. Nazwisk nie zobaczy już nikt.' }, zabierz: { n: 'Zabierz ze sobą', op: 'Osoba, która ją niesie, ma o 1 krok mniej. Cztery tysiące nazwisk zostaje u was.' }, oglos: { n: 'Wyślij do gazet', op: 'Gazety wychodzą wcześniej: 3 tury więcej, ale o jeden patrol więcej. Rano wszyscy wiedzą wszystko.' } };
  function zacznijCien(k) {
    const w = k.g.wyb, cyw = []; if (w.kurier) cyw.push({ id: 'kurier', n: 'Kurier', mowa: 'Obiecaliście mi nudne życie. Czekam.' }); if (w.kret === 'odwrocony') cyw.push({ id: 'kret', n: imie(w.kretId), mowa: 'Wiem, co o mnie myślicie. Słusznie. Którędy?' }); if ((w.dok || []).includes('listy')) cyw.push({ id: 'ambasador', n: 'Ambasador', mowa: 'Listy zwrócone? Wszystkie? To idę z wami na koniec świata.' }); if (w.profesor) cyw.push({ id: 'profesor', n: 'Profesor Abecadło', mowa: 'Znam na to dobry szyfr: nogi.' });
    const p = tasuj(k, Object.keys(KONTAKTY)), sz = tasuj(k, SZALIKI), ile = 5 + (w.kret === 'odwrocony' ? 1 : 0); while (cyw.length < ile) { const id = p.pop(); cyw.push({ id, n: KONTAKTY[id][0], mowa: KONTAKTY[id][1] }); } cyw.length = Math.min(cyw.length, 6); { const id = p.pop(); cyw.push({ id, n: KONTAKTY[id][0], mowa: 'Już idę. Mam nadzieję, że znacie drogę. Dokładnie tę.', falsz: 1 }); } const C = tasuj(k, cyw).slice(0, 6); if (!C.some(c => c.falsz)) C[5] = cyw[cyw.length - 1]; C.forEach((c, n) => { c.szalik = sz[n][0]; }); const f = C.find(c => c.falsz), S = SZALIKI.find(s => s[0] === f.szalik), t = wybierz(k, [0, 1, 2]);
    narada(k, { godz: PP(k, L.godziny) + 1, ile: 3, kartW: 1, kart: null, cyw: C, plan: wybierz(k, ['starowka', 'nadrzecze']), ujscia: tasuj(k, ['barka', 'karetka', 'kiosk']), dep: [depesza(k, 'podw', T_CIEN[t].replace('{S}', t === 1 ? S[2] : S[1]), 'falsz', { tyt: 'Ostatnia depesza Wachlarza', wstep: 'Zaszyfrowana dwa razy: najpierw pomieszano kolumny, potem przesunięto alfabet. Zacznij od alfabetu, a słowa złożą się z kolumn.' }), depesza(k, 'haslo', wybierz(k, ['RAPORT CIEN CHODZI TAM GDZIE BYLISCIE DWA KWADRANSE TEMU', 'RAPORT PATROLE CHODZA PO STAREMU BO NOWYCH BUTOW NIE BEDZIE']), 'trasy', { klucz: w.kluczW, tyt: 'Rozkaz dla patroli', wstep: 'Hasło jest stare, z czasów kreta. Ktoś u nich oszczędza na hasłach. RAPORT na początku.' })] });
  }
  const UJSCIA = { barka: { n: 'Barka', miejsc: 3, cz: 0.45, odj: 'Barka odpływa. Szyper nie lubi czekać, a jeszcze bardziej machać.' }, karetka: { n: 'Karetka', miejsc: 3, cz: 0.75, odj: 'Karetka odjeżdża na sygnale. Pacjent był udawany, sygnał prawdziwy.' }, kiosk: { n: 'Kiosk', miejsc: 99, cz: 1, odj: 'Kiosk otwarty.' } };
  function akcjaCien(k) {
    const g = k.g, b = g.b, P = KG.POZIOMY[k.poz].nr, lim = zwyklyLimit(k) + (b.kart === 'oglos' ? 3 : 0); g.wyb.kart = b.kart; const zapas = b.skl.slice();
    nowaAkcja(k, { plan: b.plan, limit: lim, ile: PP(k, L.straz[8]) + (b.kart === 'oglos' ? 1 : 0) + (g.slad >= 6 ? 1 : 0), lamp: [4, 5, 6, 6][P], skl: zapas, wej: b.wej, kup: b.kup, haslo: 'Tu kiosk. Wszyscy do domu. Cień już wyszedł z bramy.', proba: a => a.cyw.slice(0, 2).map(c => c.i),
      rz: (k, a, kot, m) => { const w = tasuj(k, ['1', '2', '3', '4', '5'].concat('g' in kot ? ['g'] : ['f'])); b.cyw.forEach((c, n) => a.cyw.push(Object.assign({}, c, { stan: 'czeka', i: kot[w[n]], znak: c.szalik }))); a.wieFalsz = wie(k, 'falsz') ? 1 : 0; a.ujsc = a.bram.map((i, n) => { const U = UJSCIA[b.ujscia[n]]; return { i, id: b.ujscia[n], n: U.n, miejsc: U.miejsc, do: Math.round(lim * U.cz), odj: U.odj }; }); a.koniecT = 'Zaświtało. Na ulicy widać każdego, kto powinien spać.'; },
      potem: (k, a, kot, m) => { if (wie(k, 'trasy')) trasySzyfr(k, a, 3); const dal = i => Math.min(...a.bram.map(w => pole(m, w)[i])), st = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].filter(z => kot[z] !== undefined && pole(m, a.bram[0])[kot[z]] < 900).sort((x, y) => dal(kot[y]) - dal(kot[x]))[0], c = nowyStraz(k, { typ: 'cien', tr: [kot[st]], krokow: 2, znana: 1 }); a.straz.push(c); if (b.kart === 'spal') { const u = a.ujsc.find(q => q.id === 'kiosk'), s = a.straz[0]; s.stan = 'sprawdza'; s.cel = u.i; s.cz = 3; } } });
    if (b.kart === 'zabierz') { const o = g.a.ag[0]; o.zmecz = 1; o.kartoteka = 1; o.kr = krokow(k, o); }
  }

  // ---- Koniec akcji, medale, przejście dalej ----------------------------------------------------------------------------------------------------------------------------------
  function koniecAkcji(k, powod) {
    const g = k.g, a = g.a, X = R[k.nr]; if (k.wynik || a.koniec) return; a.ag.forEach(o => { if (o.stan === 'gra') { o.stan = 'ujety'; } }); a.cyw.forEach(c => { if (c.stan === 'idzie') { c.stan = 'zostal'; } }); a.koniec = 1;
    if (!X.wygrana(a, k)) { KG.porazka(k, powod || (a.ag.every(o => o.stan !== 'wyszedl') ? 'Nikt nie wrócił. W kiosku pali się jedna żarówka i nikt nie ma odwagi jej zgasić.' : 'Wróciliście bez tego, po co poszliście.')); return; }
    if (k.nr === 6 && g.etap === 1) { g.przejscie = 1; return; }   // przejście dopiero po rozegraniu ruchu do końca (dalej)
    g.slad += a.alarm; const uj = a.ag.filter(o => o.stan === 'ujety' && AGENCI[o.id]); uj.forEach(o => { if (g.ekipa[o.id]) g.ekipa[o.id].stan = 'ujety'; }); g.wyb.ujeci = (g.wyb.ujeci || 0) + uj.length; const gr = gratki(a); g.premia = (g.premia || 0) + 2 * gr; Object.keys(g.ekipa).forEach(id => { g.ekipa[id].zm = a.ag.some(o => o.id === id) ? g.ekipa[id].zm + 1 : 0; }); if (X.koniec) X.koniec(k);
    KG.wygrana(k, medal(k), X.tekst + (uj.length ? ` Zostali tam: ${uj.map(o => imie(o.id)).join(', ')}.` : '') + (gr ? ` Przy okazji: ${a.rz.filter(r => r.typ === 'gratka' && r.wyn).map(r => r.n).join(', ')} (+${2 * gr} ${odmiana(2 * gr, 'godzina', 'godziny', 'godzin')} na następną naradę).` : ''));
  }
  const dalej = k => { if (k.g.przejscie) { delete k.g.przejscie; drugiEtap(k); } };
  function medal(k) { const a = k.g.a, al = a.alarm + (k.nr === 6 ? k.g.wyb.alarmyA || 0 : 0), uj = a.ag.filter(o => o.stan === 'ujety').length; if (k.nr === 8) { const w = wDomu(a), p = PP(k, L.domPotrzeba); return w >= 8 && al <= 1 ? 3 : w > p || al === 0 ? 2 : 1; } const dod = gratki(a) + (k.nr === 5 && a.cyw.some(c => c.stan === 'dom') ? 1 : 0) + (k.nr === 7 && zrobioneDom(a, true) >= 3 ? 1 : 0) + (a.tura <= a.limit0 * 0.55 ? 1 : 0); return !uj && al === 0 && dod ? 3 : !uj && al <= 1 ? 2 : 1; }

  // ---- Epilog: pięć zakończeń i los konkretnych osób -----------------------------------------------------------------------------------------------------------------------------
  function zakonczenie(k) { const g = k.g, w = g.wyb, strat = (g.nieMa || []).length + Object.values(g.ekipa).filter(e => e.stan === 'ujety').length; if (strat >= 5) return 'krzesla'; if (w.kart === 'oglos') return 'strona'; if (w.uklad) return 'kioski'; if (w.kart === 'zabierz') return 'wachlarz'; return 'nikogo'; }
  const KONCE = {
    nikogo: ['Nikogo tu nie było', 'Kartoteka spłonęła w piecu na koks i przez godzinę było w piwnicy naprawdę ciepło. Służba nadal nie istnieje i robi to coraz lepiej. Budżet także.'],
    wachlarz: ['Nowy Wachlarz', 'Kartoteka stoi w piwnicy, między skrzynką z węglem a wieszakiem. Cztery tysiące nazwisk. Obiecaliście tam nie zaglądać. Po miesiącu ktoś dorobił drugi klucz, a na drzwiach pojawiła się mosiężna tabliczka w kształcie wachlarza.'],
    strona: ['Pierwsza strona', 'Kartotekę wydrukowały wszystkie gazety. Kiosk sprzedał ich najwięcej w mieście. Siatka Wachlarz przestała istnieć, wasza służba też, bo była na stronie czwartej. Za kioskiem nie ma już drzwi, jest regał z pocztówkami.'],
    kioski: ['Dwa kioski', 'Pani Wachlarz dotrzymała słowa i swojej kopii kartoteki. Wiosną po drugiej stronie ulicy stanął drugi kiosk. Ma te same gazety i lepsze landrynki. Co wieczór kłaniacie się sobie przez szybę.'],
    krzesla: ['Puste krzesła', 'Akcja się udała, tak jest w raporcie. W piwnicy stoi za dużo krzeseł i nikt nie chce ich wynieść. Raport ma cztery strony, lista nieobecnych piątą.']
  };
  function epilog(k) {
    const g = k.g, w = g.wyb, z = KONCE[zakonczenie(k)], l = [`${z[0]}. ${z[1]}`], E = g.ekipa; if ((g.nieMa || []).length) l.push(`Nie ma z nami: ${g.nieMa.join(', ')}.`); else l.push('Z ostatniej nocy wrócili wszyscy.');
    const uj = Object.keys(E).filter(id => E[id].stan === 'ujety' && !(g.nieMa || []).includes(imie(id))); if (uj.length) l.push(`W obcych aresztach nadal: ${uj.map(imie).join(', ')}. Co miesiąc wysyłacie paczkę bez nadawcy.`);
    if (w.kretId) l.push({ areszt: `${imie(w.kretId)}: kara w archiwum minęła, a potem zaczął się etat w archiwum. Kryminały stoją według zabójcy.`, odwrocony: (g.dom || []).includes('kret') ? `${imie(w.kretId)} pisze do dziś, tylko już powieści. Zdrajcy wychodzą tam sympatycznie.` : `${imie(w.kretId)}: podwójna gra, pojedyncze miejsce w barce, i to zajęte.`, puszczony: `${imie(w.kretId)} przysyła pocztówki z ciepłych krajów. Znaczki są dobre, więc zbieracie.` }[w.kret]);
    if (w.kurier) l.push((g.dom || []).includes('kurier') ? 'Kurier dostał nudne życie: sprzedaje parasole i skarży się na pogodę, że dobra.' : 'Kurier był o krok od nudnego życia.'); else if (k.nr >= 5) l.push('Kurier z ekspresu wozi teraz cudze teczki i sypia gorzej niż dawniej.');
    const D = { listy: 'Ambasador odzyskał listy i po raz pierwszy w karierze powiedział prawdę: dziękuję.', placa: 'Lista płac pokazała, kto brał pieniądze. Najwięcej brał kot księgowego.', kolej: 'Tajny rozkład kolei okazał się dokładniejszy od jawnego i używa go całe miasto.' }; const brak = Object.keys(D).find(x => !(w.dok || []).includes(x)); (w.dok || []).forEach(x => l.push(D[x])); if (brak === 'listy') l.push('Listy ambasadora zostały w szufladzie. Czyta je dziś jego następca, z ołówkiem.');
    if ((w.dom || []).includes('radio')) l.push('Radiostacja Wachlarz nadaje szum, który ma stałych słuchaczy.'); if ((w.dom || []).includes('ksiega')) l.push('Księga szyfrów podpiera stół. Stół się nie chwieje.'); if ((w.dom || []).includes('wachlarz')) l.push('Wachlarz z kości wisi nad piecem. Latem się przydaje.');
    if (w.fal) l.push(w.uwierzyli ? `Fałszywka „${FALSZ[w.fal].n.toLowerCase()}” trafiła u nich do podręcznika, w rozdziale o źródłach pewnych.` : 'Waszą fałszywkę używają u nich na szkoleniach. Jako przykład.'); (w.obrazeni || []).filter(id => id !== w.kretId).slice(0, 1).forEach(id => l.push(`${imie(id)} po fałszywym oskarżeniu nie kupuje u was nawet zapałek.`));
    const KT = (g.dom || []).filter(id => KONTAKTY[id]).slice(0, 2); KT.forEach(id => l.push(`${KONTAKTY[id][0]} ${KONTAKTY[id][2]}.`)); if (w.odeslani && w.odeslani.length) l.push(`${imie(w.odeslani[0])}, bez etatu od początku, czasem przychodzi do kiosku po gazetę i patrzy na drzwi.`); l.push(g.slad <= 3 ? 'O tym, że w ogóle istnieliście, wie tylko ten kot.' : g.slad >= 9 ? 'W mieście krąży o was piosenka. Refren jest dokładny.' : 'Czasem ktoś w tramwaju przygląda się wam za długo.'); return l.join('\n');
  }

  // ---- Bot: gra jak uważny człowiek. Zna plan, rozpoznane trasy i tych, których widać; nierozpoznani potrafią go zaskoczyć ---------------------------------------------------------
  let postoj = {};   // ile tur agent bota nie ma drogi; tylko na czas jednej rozgrywki bota
  function bot(k) { let n = 0; postoj = {}; while (!k.wynik && n++ < 400) { const f = k.g.faza; if (f === 'biuro') botNarada(k); else if (f === 'kret') botKret(k); else if (f === 'decyzja') decyzja(k, wybierz(k, Object.keys(DECYZJE))); else { if (k.nr === 8) botMiasto(k); else botTura(k); if (!k.wynik && k.g.faza === 'akcja') koniecTury(k); } } if (!k.wynik) KG.porazka(k, 'Bot się zgubił.'); }
  // człowiek czasem łamie szyfr sam, czasem bierze podpowiedź
  function botSzyfr(k, n, B) { const d = dep(k, n); let q = 0; while (!d.rozw && B.godz > 0 && q < 2 && szansa(k, 0.45)) { podpowiedz(k, n); q++; } if (!d.rozw && szansa(k, 0.9)) { d.pr = d.typ === 'przes' ? d.klucz : d.typ === 'haslo' ? d.klucz.split('').map(nr) : d.typ === 'szach' ? d.klucz.split('') : d.typ === 'kol' ? d.klucz.map((_, i) => d.klucz.indexOf(i)) : d.typ === 'siatka' ? d.klucz.slice() : d.typ === 'nadaj' ? d.szyfr.split('') : { n: d.klucz.n, kol: d.klucz.kol.map((_, i) => d.klucz.kol.indexOf(i)) }; if (zgadza(d)) d.rozw = 1; } }
  function botNarada(k) {
    const b = k.g.b; if (b.kand) zatrudnij(k, wybierz(k, b.kand)); if (b.fal) { const f = b.fal; ustawFalsz(k, 'co', wybierz(k, Object.keys(FALSZ))); for (const c in f.F) ustawFalsz(k, c, f.F[c].dobra); } if (b.kartW) b.kart = wybierz(k, Object.keys(KARTOTEKA)); b.dep.forEach((d, i) => botSzyfr(k, i, b));
    if (!b.sztywny) { const w = { listonosz: 6, wtorek: 5, szwaczka: k.nr === 3 ? 7 : 4, golab: 5, zero: k.nr === 3 || k.nr === 7 ? 5 : 2, luneta: 3, hrabia: k.nr === 8 ? 7 : 2, cisza: 3, echo: 2, oui: k.nr === 5 ? 4 : 2 }; b.skl = dostepni(k).filter(id => !PRAKT.includes(id)).sort((x, y) => (w[y] - (k.g.ekipa[y].zm >= 2 ? 2 : 0)) - (w[x] - (k.g.ekipa[x].zm >= 2 ? 2 : 0))).concat(PRAKT).slice(0, b.ile); } b.skl.forEach((id, i) => { b.wej[id] = i % 2; });
    const chce = ['rekonesans', b.psy ? 'kielbasa' : 'rekonesans', 'rekonesans', 'wytrych', 'rekonesans', 'krople', 'zegarek', 'monety']; if (b.skl.includes('wtorek')) chce.splice(2, 1); for (const c of chce) kup(k, c); ruszaj(k);
  }
  function botKret(k) {
    const m = k.g.m; if (!m.dep[0].rozw) botSzyfr(k, 0, m); const p = podejrzani(k); if (p.length === 1) { oskarz(k, p[0]); return; } if (m.dzien >= m.dni && p.length) { oskarz(k, wybierz(k, p)); return; }
    // wersje: pary obiadowe trzymamy razem, podejrzanych dzielimy na trzy możliwie równe grupy
    const G = m.obiady[m.dzien].map(q => q.filter(id => id !== m.chory[m.dzien] && p.includes(id)).length), kol = [0, 1, 2, 3].sort((x, y) => G[y] - G[x]), s = [0, 0, 0]; kol.forEach(i => { const w = s.indexOf(Math.min(...s)); s[w] += G[i]; m.obiady[m.dzien][i].forEach(id => wersja(k, id, w)); }); koniecDnia(k, m.godz >= 2 && p.length > 1 && szansa(k, 0.5) ? wybierz(k, p) : undefined);
  }
  const obok = (m, i, z) => { const c = z || new Uint8Array(m.N); c[i] = m.z[i] === 'S' ? 0 : 1; for (const j of m.sas[i]) c[j] = 1; return c; };
  function botZadania(k) {   // co jeszcze trzeba zrobić: [{ i, id (rzecz), wym }]
    const a = k.g.a, l = [], wolne = a.rz.filter(r => !r.got && r.i >= 0 && !r.stracona), dodaj = (r, wym) => l.push({ i: r.i, id: r.id, wym, r });
    if (k.nr === 3) { const d = wolne.filter(r => r.typ === 'dok'); if (a.klisza > 0) d.forEach(r => dodaj(r, 1)); } else if (k.nr === 7) { if (!ma(a, 'cel')) wolne.filter(r => r.id === 'cel').forEach(r => dodaj(r, 1)); if (zrobioneDom(a) < 2) wolne.filter(r => ['ksiega', 'radio', 'wachlarz', 'cela'].includes(r.id)).forEach(r => dodaj(r, 1)); }
    else if (k.nr === 2 && !a.numer) wolne.filter(r => r.typ === 'skrytka').forEach(r => { if (!ma(a, 'cel')) dodaj(r, 1); }); else if (k.nr === 5) { if (!ma(a, 'cel')) wolne.filter(r => r.typ === 'walizka' && (!a.numer || r.id === 'cel')).forEach(r => { if (r.kur && kurierSiedzi(a)) l.push({ i: a.cyw[0].i, id: r.id, wym: 1, r, co: 'osoba:kurier' }); else dodaj(r, 1); }); } else wolne.filter(r => r.wym).forEach(r => dodaj(r, 1));
    if (l.length) wolne.filter(r => r.typ === 'klucz').forEach(r => dodaj(r, 0)); if (a.tura < (a.rozklad ? 6 : a.limit * 0.5)) wolne.filter(r => r.typ === 'gratka').forEach(r => dodaj(r, 0)); return l;
  }
  function botIdz(k, o, dr) { for (const j of dr) { const a = k.g.a; if (k.wynik || o.stan !== 'gra' || k.g.a !== a) return false; if (mapa(a).zam[j]) { const r = wykonaj(k, o.id, 'zamek:' + j); if (!r.ok) return false; } if (o.kr < 1) return false; if (zajete(a, mapa(a), j, o) && j !== dr[dr.length - 1]) { const ev = []; krok1(k, o, j, ev); continue; } const ev = [], r = zajete(a, mapa(a), j, o) ? true : krok1(k, o, j, ev); if (r) return false; } return true; }
  function schron(k, o, Z) { const a = k.g.a, m = mapa(a); if (!ogon(a, o.id).some(j => Z.potem[0][j] && m.z[j] !== 'S') && (!Z.potem[0][o.i] || (ukryty(m, o) && Z.potem[0][o.i] < 3))) return; const l = zasiegRuchu(k, o.id).sort((x, y) => (x.teraz * 3 + x.potem * 4 + x.koszt / 10) - (y.teraz * 3 + y.potem * 4 + y.koszt / 10)); if (l.length && l[0].teraz * 3 + l[0].potem * 4 < Math.max(Z.potem[0][o.i], ...ogon(a, o.id).map(j => Z.potem[0][j])) * 4) ruch(k, o.id, l[0].i); }
  function botUspij(k, o) {
    const a = k.g.a, m = mapa(a); if (!dawki(a, o) || o.kr < 2) return false; const pola = [{ i: o.i, koszt: 0, teraz: 0 }].concat(zasiegRuchu(k, o.id)).filter(p => !p.teraz && p.koszt <= o.kr - 2);
    for (const s of a.straz) if (s.wid && czujny(s) && s.stan === 'patrol' && (o.id === 'cisza' || szafaObok(a, m, s.i) >= 0 || a.limit - a.tura < 9)) { const p = pola.filter(q => sasiad(m, q.i, s.i) && q.i !== s.i && !stozek(m, s.i, s.k, 2).some(w => w[0] === q.i)).sort((x, y) => x.koszt - y.koszt)[0]; if (!p) continue; if (p.i !== o.i && !ruch(k, o.id, p.i).ok) continue; if (k.wynik || o.stan !== 'gra') return true; if (!wykonaj(k, o.id, 'uspij:' + s.id).ok) continue; const h = akcje(k, o.id).find(x => x.id === 'schowaj:' + s.id && x.ok); if (h) wykonaj(k, o.id, h.id); return true; } return false;
  }
  function botWyjscie(a, m, koniec) { const z = new Uint8Array(m.N); if (a.rozklad) { const pp = koniec ? a.pomosty : a.pomosty.slice(-2); for (let y = 2; y < 7; y++) pp.forEach(x => { z[y * m.W + x] = 1; }); } else a.bram.forEach(i => { z[i] = 1; }); return z; }
  function botTura(k) {
    const a = k.g.a; let zad = botZadania(k); const wziete = new Set(), kol = wPolu(a).slice(), H = Math.min(22, a.limit - a.tura + 1), gotowe = () => R[k.nr].wygrana(Object.assign({}, a, { ag: a.ag.map(o => Object.assign({}, o, { stan: 'wyszedl' })), rz: a.rz.map(r => Object.assign({}, r, { wyn: r.wyn || (r.kto ? 1 : 0) })), cyw: a.cyw.map(c => Object.assign({}, c, { stan: c.stan === 'idzie' ? 'dom' : c.stan })) }), k);
    for (const o of kol) {
      for (let krok = 0; krok < 5 && o.stan === 'gra' && !k.wynik && k.g.a === a; krok++) {
        const m = mapa(a), Z = zapowiedz(k, H, o), koniec = gotowe(); zad = botZadania(k);
        if (akcje(k, o.id).some(x => x.id === 'wyjdz') && (koniec || (a.rozklad ? a.tura >= 33 : a.tura >= a.limit - 1))) { wykonaj(k, o.id, 'wyjdz'); break; }
        const po = akcje(k, o.id).find(x => x.ok && (x.id.startsWith('kielbasa') || x.id.startsWith('kamera') || x.id.startsWith('magnes'))); if (po) { wykonaj(k, o.id, po.id); continue; }
        const zost = a.limit - a.tura; let najl = null; for (smialosc = 0; smialosc < 2 && !najl; smialosc++) { if (smialosc && (postoj[o.id] || 0) < 3) continue; if (!koniec) for (const z of zad) { if (wziete.has(z.id) || (!z.wym && zost < 8)) continue; const w = szukaj(k, o, Z, obok(m, z.i), H); if (w && (!najl || w.t + (z.wym ? 0 : z.r.typ === 'klucz' ? 1 : 3) < najl.w.t + najl.kara)) najl = { w, z, kara: z.wym ? 0 : z.r.typ === 'klucz' ? 1 : 3 }; } }
        smialosc = 0; if (najl) postoj[o.id] = 0; else if (!krok && !koniec && zad.some(z => z.wym)) postoj[o.id] = (postoj[o.id] || 0) + 1;
        if (!najl && !koniec && zad.some(z => z.wym) && botUspij(k, o)) { if (k.wynik || o.stan !== 'gra') break; continue; }
        if (!najl) { let w = szukaj(k, o, Z, botWyjscie(a, m, koniec), H, 0, a.rozklad && koniec ? t => a.rozklad.some(r => r.typ === 'stacja' && r.t === a.tura + t) : undefined); if (!w && a.rozklad && koniec) w = szukaj(k, o, Z, botWyjscie(a, m, koniec), H); if (!w && a.rozklad && !koniec) { const z = new Uint8Array(m.N); for (let i = 0; i < m.N; i++) if (x_(m, i) >= x_(m, o.i) + 7) z[i] = 1; w = szukaj(k, o, Z, z, H); } if ((koniec || !zad.some(z => z.wym) || zost < 10 || a.rozklad || (niesie(a, o.id).some(r => r.wym) )) && w) { const ok = botIdz(k, o, w.droga); const d = akcje(k, o.id).find(x => x.id === 'wyjdz'); if (ok && d && (koniec || zost < 3 || niesie(a, o.id).length || !zad.some(z => z.wym))) { wykonaj(k, o.id, 'wyjdz'); break; } } if (o.stan === 'gra' && !k.wynik) schron(k, o, zapowiedz(k, 1, o)); break; }
        const ok = najl.w.droga.length ? botIdz(k, o, najl.w.droga) : true; if (k.wynik || o.stan !== 'gra' || !ok) { if (!k.wynik && o.stan === 'gra') schron(k, o, zapowiedz(k, 1, o)); break; }
        if (sasiad(mapa(a), o.i, najl.z.i) && o.kr > 0) { const r = wykonaj(k, o.id, najl.z.co || 'rzecz:' + najl.z.id); if (r.ok && (najl.z.co || a.rz.find(q => q.id === najl.z.id).got) && o.kr > 0) continue; wziete.add(najl.z.id); if (o.stan === 'gra' && !k.wynik && zapowiedz(k, 1, o).potem[0][o.i]) schron(k, o, zapowiedz(k, 1, o)); break; } wziete.add(najl.z.id); break;
      }
    }
  }
  function botMiasto(k) {
    const a = k.g.a, H = Math.min(18, a.limit - a.tura + 1), wziete = new Set(); for (const o of wPolu(a).slice()) for (let kr = 0; kr < 5 && o.stan === 'gra' && !k.wynik; kr++) {
      const m = mapa(a), Z = zapowiedz(k, H, o), og = idacy(a).filter(c => c.lead === o.id), czeka = a.cyw.filter(c => c.stan === 'czeka' && !(c.falsz && a.wieFalsz) && !wziete.has(c.id)), zost = a.limit - a.tura; const u = ujscie(a, o.i); if (u && og.length && u.do >= a.tura && u.miejsc > 0) { odeslij(k, o.id); if (k.wynik) return; continue; } if (u && (zost < 7 || !czeka.length) && wyjscieTu(a, m, o)) { wykonaj(k, o.id, 'wyjdz'); break; }
      const cele = new Uint8Array(m.N); let doW = og.length >= 2 || !czeka.length || zost < 9; if (!doW) { czeka.forEach(c => obok(m, c.i, cele)); } let w = doW ? null : szukaj(k, o, Z, cele, H); if (!w) { const c = new Uint8Array(m.N); a.ujsc.forEach(q => { if (q.do > a.tura + 1 && q.miejsc > 0) c[q.i] = 1; }); doW = true; w = szukaj(k, o, Z, c, H); if (!w && zost >= 9) w = null; }
      if (!w) { schron(k, o, Z); break; } const ok = botIdz(k, o, w.droga); if (!ok || k.wynik || o.stan !== 'gra') { if (!k.wynik && o.stan === 'gra') schron(k, o, zapowiedz(k, 1, o)); break; } const x = akcje(k, o.id).find(q => q.id.startsWith('osoba:') && q.ok && !(a.wieFalsz && a.cyw.find(c => c.id === q.id.slice(6)).falsz)); if (!doW && x) { wykonaj(k, o.id, x.id); continue; } if (!w.droga.length || o.kr < 1) { if (!doW) { const c = czeka.find(q => sasiad(m, o.i, q.i)); if (c) wziete.add(c.id); } if (!ujscie(a, o.i)) break; }
    }
  }
  function kontrola(k) {
    const g = k.g, a = g.a; if (!['biuro', 'akcja', 'kret', 'decyzja'].includes(g.faza)) return 'zła faza ' + g.faza; if (g.b && g.b.godz < 0) return 'ujemne godziny'; if (!a) return null; const m = mapa(a);
    for (const o of a.ag) if (o.stan === 'gra' && !moze(m, o)[o.i]) return `${o.id} stoi w ścianie (${o.i}, „${m.z[o.i]}”)`; for (const s of a.straz) if (s.stan !== 'brak' && !s.schow && !m.chS[s.i] && a.t[y_(m, s.i)][x_(m, s.i)] !== 'm') return `strażnik ${s.n} w ścianie (${m.z[s.i]})`; if (a.alarm < 0 || a.tura > a.limit + 1) return 'zły licznik'; return null;
  }

  KG.gra('sluzba', {
    nowa(k) { k.g = { faza: 'biuro', etap: 0, ekipa: { wtorek: { stan: 'ok', zm: 0 }, oui: { stan: 'ok', zm: 0 }, szwaczka: { stan: 'ok', zm: 0 }, listonosz: { stan: 'ok', zm: 0 } }, slad: 0, premia: 0, wyb: {}, dom: [], nieMa: [], a: null, b: null, m: null }; },
    zacznij(k) { k.g.a = null; R[k.nr].zacznij(k); }, cele: k => R[k.nr].cele(k), epilog, bot, turaBota(k) { postoj = {}; if (k.g.faza !== 'akcja' || k.wynik) return; if (k.nr === 8) botMiasto(k); else botTura(k); if (!k.wynik && k.g.faza === 'akcja') koniecTury(k); }, kontrola,
    // dane i obliczenia dla ekranu
    AGENCI, BIURO, SPRZET, CECHY, PLANY, WAGONY, FALSZ, SZCZEGOLY, DECYZJE, KARTOTEKA, KONCE, RZ, TEMATY, UJSCIA, L, PP, imie, mapa, stozek, zapowiedz, wzrok, zasiegRuchu, droga, akcje, sciezki, ukryty, paraPola, ciemnosc, tunelTeraz, stacjaTeraz, zasieg, dawki, wie, naPolce, cenaSprzetu, dostepni, odczyt, obrot, otwory, przes, podejrzani, zakonczenie, medal, wDomu, naUlicy, os, podgladPlanu, otwarte, wolna,
    // ruchy gracza
    ruch, wykonaj, odeslij, koniecTury, szyfr, podpowiedz, kup, wybierzAgenta, wejscie, zatrudnij, ruszaj, ustawFalsz, kartoteka(k, co) { const b = k.g.b; if (!b || !b.kartW || !KARTOTEKA[co]) return TYLKO('Nie teraz.'); b.kart = co; return { ok: true }; }, wersja, notuj, koniecDnia, oskarz, decyzja,
    test: { nowaAkcja, czytajPlan, daSie, szukaj, R }
  });
})(typeof window !== 'undefined' ? window : globalThis);
