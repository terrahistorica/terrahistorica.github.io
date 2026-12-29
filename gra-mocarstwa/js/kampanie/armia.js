// ============================================================================
//  MOCARSTWA – kampania „Prywatna armia”: turowe bitwy na heksach z imiennymi żołnierzami. Zasady gry, bez okien (działa w Node).
//  Ekran: armia-ekran.js, wygląd: armia.css. Szkielet i losowanie: rdzen.js.
//
//  Stan kampanii k.g:
//    kasa, etap: 'biuro' (dokumenty, najem, sprzęt) | 'bitwa' | 'final' (co dalej z firmą), czesc (1 albo 2 – drugie starcie rozdziału)
//    ludzie   { idOsoby: { id, poz (stopień 1–5), pd, awanse: [], rzeczy: [], urazy: [], przerwa, bitwy, zdj (unieszkodliwieni), stan: 'sluzy' | 'oferta' | 'odszedl' | 'zginal' | 'legion' | 'niewola' } }
//    sklad    [idOsoby] – kto jedzie; oferty [idOsoby] – kto odpowiedział na ogłoszenie; polka [idRzeczy] – sprzęt bez właściciela
//    umowa    { idKlauzuli: idOpcji }, ref [{ od, ok, t }] – listy od klientów, tablica [{ n, ks, nr, jak }] – polegli, f – pamięć wyborów, faktura [[tekst, kwota]]
//    b        bieżąca bitwa: sc (scenariusz), W, H, t (teren, jeden znak na pole), o { pole: przedmiot }, dym { pole: rundy }, ver (zmiana terenu), runda, max,
//             faza: 'ustaw' | 'gra', j [jednostki], znaki (zapowiedziane pociski moździerza), pam (gdzie ostatnio widziano wroga), f (liczniki scenariusza), stat, radio
//  Jednostka: s – strona: 0 nasi, 1 przeciwnik, 2 cywile, 3 trzecia strona, 4 sojusznicy (gra komputer); i – pole, kier – zwrot 0–5 (0 wschód, dalej zgodnie z zegarem);
//             stan: 'ok' | 'ranny' (krwawi, licznik krew) | 'stab' (opatrzony) | 'woz' (na ciężarówce) | 'poza' (wyszedł z planszy) | 'martwy' | 'wylaczony' | 'jeniec' | 'uciekl'
//  Każdy ruch gracza zwraca { ok, blad?, zd } – zd to lista zdarzeń do pokazania na ekranie (nie jest częścią stanu).
//  Spis części: 1 liczby i dane, 2 ludzie, 3 geometria i widzenie, 4 strzał i rany, 5 ruchy, 6 komputer, 7 scenariusze, 8 biuro, 9 bot.
// ============================================================================
(function (global) {
  'use strict';
  const KG = global.Mocarstwa.KG, { los, rzut, wybierz, tasuj, ogr } = KG;

  // ==== 1. Liczby do strojenia =============================================================================================================================
  const M = {
    pa: 10, dusi: 50, kladzie: 85, ogienZostaje: 0.4,                     // punkty akcji; ogień: od 50 „pod ogniem”, od 85 „przygwożdżenie”; ile ognia zostaje na następną turę
    duchLamie: 25, duchWraca: 8,                                         // poniżej 25 przeciwnik ucieka albo się poddaje, nasz traci 4 PA
    krew: [5, 4, 3, 3],                                                  // tury od zranienia do śmierci, wg poziomu
    celWroga: [-9, -2, 3, 6], zdrowieWroga: [-1, 0, 0, 1], kasa: [4500, 3600, 3000, 2600],
    pd: [0, 9, 22, 40, 62], jeniec: 150, zoldRannego: 250, przegladSamochodu: 180
  };
  // Liczba przeciwników w scenariuszach: [Łatwy, Średni, Trudny, Legenda]
  const ILE = {
    konwoj: [4, 5, 6, 6], studnia: [15, 20, 21, 21], lotnisko: [7, 10, 11, 12], wies: [12, 18, 18, 17], kopalnia: [9, 13, 13, 11], srodek: [8, 9, 9, 9],
    wawoz: [4, 6, 5, 4], most: [4, 5, 5, 5], noc: [5, 6, 6, 6], ulica: [12, 18, 18, 18], magazyn: [9, 12, 13, 14]
  };
  const lv = (k, t) => t[KG.POZIOMY[k.poz].nr];

  // Teren: k – koszt wejścia pieszo, p – pojazdem (0 = nie wjedzie), o – osłona, z – jak zasłania widok (2 = całkiem), h – wysokość, kryj – z ilu pól najdalej widać kogoś, kto tu siedzi cicho
  const T = {
    '.': { n: 'łąka', k: 2, p: 3, o: 0, z: 0, h: 0 }, '=': { n: 'droga', k: 1, p: 1, o: 0, z: 0, h: 0 }, c: { n: 'bruk', k: 2, p: 1, o: 0, z: 0, h: 0 }, p: { n: 'pas startowy', k: 1, p: 1, o: 0, z: 0, h: 0 },
    l: { n: 'las', k: 3, p: 0, o: 30, z: 1, h: 0, kryj: 4 }, k: { n: 'zarośla', k: 3, p: 4, o: 15, z: 0.5, h: 0, kryj: 5 }, w: { n: 'wzgórze', k: 3, p: 5, o: 15, z: 0, h: 1 }, h: { n: 'zalesione wzgórze', k: 4, p: 0, o: 35, z: 1, h: 1, kryj: 4 },
    s: { n: 'skały', k: 4, p: 0, o: 35, z: 1, h: 0 }, b: { n: 'budynek', k: 3, p: 0, o: 45, z: 3, h: 0, kryj: 5 }, m: { n: 'mur', k: 3, p: 0, o: 30, z: 0.5, h: 0 }, '~': { n: 'rzeka', k: 0, p: 0, o: 0, z: 0, h: 0 },
    f: { n: 'bród', k: 5, p: 0, o: -10, z: 0, h: 0 }, '#': { n: 'most', k: 1, p: 1, o: 0, z: 0, h: 0 }, n: { n: 'ponton', k: 2, p: 2, o: 0, z: 0, h: 0 }, x: { n: 'urwisko', k: 0, p: 0, o: 0, z: 9, h: 2 }
  };
  // Broń: pa – koszt strzału, obr – obrażenia, opt – najlepsza odległość, max – zasięg, spad – utrata celności za każde pole dalej, mag – strzałów w magazynku, zap – magazynków, ogien – ile ognia zbiera cel, hal – z ilu pól słychać
  const BRON = {
    karabin: { n: 'karabin', pa: 4, obr: [3, 5], opt: [2, 6], max: 9, spad: 8, mag: 5, zap: 3, ogien: 24, hal: 7 },
    pm: { n: 'pistolet maszynowy', pa: 3, obr: [2, 4], opt: [1, 3], max: 6, spad: 13, mag: 6, zap: 3, ogien: 18, hal: 6 },
    kaem: { n: 'karabin maszynowy', pa: 5, obr: [2, 5], opt: [2, 6], max: 9, spad: 8, mag: 4, zap: 3, ogien: 46, hal: 9, ciezka: true, seria: true },
    snajper: { n: 'karabin wyborowy', pa: 5, obr: [5, 8], opt: [4, 9], max: 12, spad: 6, mag: 4, zap: 2, ogien: 26, hal: 8, ciezka: true },
    pistolet: { n: 'pistolet', pa: 3, obr: [2, 3], opt: [1, 3], max: 5, spad: 15, mag: 6, zap: 2, ogien: 12, hal: 5 },
    mozdzierz: { n: 'moździerz', pa: 6, obr: [3, 5], opt: [3, 10], max: 10, min: 3, spad: 0, mag: 5, zap: 0, ogien: 45, hal: 10, luk: true },
    mysliwska: { n: 'strzelba', pa: 5, obr: [2, 5], opt: [1, 4], max: 7, spad: 11, mag: 2, zap: 4, ogien: 20, hal: 7 },
    dzialko: { n: 'karabin na pojeździe', pa: 5, obr: [3, 5], opt: [2, 7], max: 10, spad: 7, mag: 6, zap: 9, ogien: 44, hal: 10, seria: true }
  };
  // Jednostki bez teczki osobowej. waga – jak bardzo kusi komputer jako cel
  const TYPY = {
    zlomiarz: { n: 'Złomiarz', hp: 7, cel: 50, duch: 55, bron: 'karabin' }, drab: { n: 'Drab', hp: 8, cel: 50, duch: 60, bron: 'pm', rola: 'szturm', gr: 1 }, herszt: { n: 'Herszt', hp: 10, cel: 58, duch: 80, bron: 'pm', oficer: 1, gr: 1 },
    kaemista: { n: 'Kaemista', hp: 8, cel: 48, duch: 60, bron: 'kaem', rola: 'wsparcie' }, moz: { n: 'Obsługa moździerza', hp: 6, cel: 50, duch: 50, bron: 'mozdzierz', rola: 'moz' },
    pikap: { n: 'Pikap', hp: 16, cel: 46, duch: 90, bron: 'dzialko', panc: 1, pojazd: 1, rola: 'wsparcie', pa: 12 },
    milicjant: { n: 'Milicjant', hp: 8, cel: 52, duch: 60, bron: 'karabin' }, ochroniarz: { n: 'Ochrona kopalni', hp: 9, cel: 52, duch: 60, bron: 'karabin' }, palkarz: { n: 'Brygadzista', hp: 9, cel: 50, duch: 65, bron: 'pm', rola: 'szturm' },
    spychacz: { n: 'Spychacz', hp: 22, cel: 0, duch: 200, bron: null, panc: 3, pojazd: 1, rola: 'taran', pa: 8, bezbronny: 1, waga: 1.6 }, wiesniak: { n: 'Strażnik sadu', hp: 7, cel: 46, duch: 48, bron: 'mysliwska' },
    legionista: { n: 'Legionista', hp: 9, cel: 58, duch: 72, bron: 'karabin', leg: 1 }, szturmowiec: { n: 'Szturmowiec Legionu', hp: 10, cel: 56, duch: 78, bron: 'pm', gr: 1, rola: 'szturm', leg: 1 }, legkaem: { n: 'Kaemista Legionu', hp: 10, cel: 52, duch: 72, bron: 'kaem', rola: 'wsparcie', leg: 1 },
    legsnajper: { n: 'Strzelec wyborowy Legionu', hp: 7, cel: 62, duch: 66, bron: 'snajper', rola: 'wsparcie', leg: 1 }, legmoz: { n: 'Moździerz Legionu', hp: 7, cel: 54, duch: 60, bron: 'mozdzierz', rola: 'moz', leg: 1 },
    oficer: { n: 'Oficer Legionu', hp: 11, cel: 62, duch: 95, bron: 'pm', oficer: 1, gr: 1, leg: 1 }, pancerka: { n: 'Pancerka „Baron”', hp: 20, cel: 54, duch: 200, bron: 'dzialko', panc: 4, pojazd: 1, rola: 'wsparcie', pa: 12, leg: 1 },
    krall: { n: 'Pułkownik Krall', hp: 13, cel: 64, duch: 140, bron: 'pistolet', oficer: 1, leg: 1 }, sztabowka: { n: 'Wóz sztabowy', hp: 15, cel: 0, duch: 200, bron: null, panc: 1, pojazd: 1, pa: 7, leg: 1, bezbronny: 1, waga: 2 },
    straznik: { n: 'Strażnik', hp: 8, cel: 50, duch: 58, bron: 'karabin' },
    ciezarowka: { n: 'Ciężarówka', hp: 20, cel: 0, duch: 200, bron: null, panc: 1, pojazd: 1, pa: 6, paka: 1, bezbronny: 1, waga: 1 }, samolot: { n: 'Samolot', hp: 26, cel: 0, duch: 200, bron: null, panc: 1, pojazd: 1, pa: 0, stoi: 1, bezbronny: 1, waga: 0.7 },
    grupa: { n: 'Pasażerowie', hp: 8, cel: 0, duch: 70, bron: null, pa: 7, bezbronny: 1, waga: 0.35 }, zakladnik: { n: 'Zakładnik', hp: 9, cel: 0, duch: 70, bron: null, pa: 9, bezbronny: 1, waga: 0.3 }, ranny: { n: 'Ranny', hp: 5, cel: 0, duch: 70, bron: null, pa: 0, bezbronny: 1 },
    ochotnik: { n: 'Ochotnik', hp: 8, cel: 52, duch: 60, bron: 'mysliwska' }
  };
  // Zawody naszych ludzi
  const KLASY = {
    dowodca: { n: 'dowodzenie', bron: 'karabin', cel: 62, hp: 11, zd: { dow: 1 }, op: 'Rozkaz: +3 PA i −40 ognia dla kogoś w promieniu 5 pól' },
    strzelec: { n: 'strzelec', bron: 'karabin', cel: 67, hp: 10, zd: { gr: 1 }, op: 'Celne oko i jeden granat' },
    zwiad: { n: 'zwiad', bron: 'pm', cel: 60, hp: 9, zd: { wzrok: 2, zw: 1, dymy: 1, cichy: 1 }, op: 'Widzi dalej, wskazuje cele, w lesie idzie taniej' },
    szturm: { n: 'szturm', bron: 'pm', cel: 62, hp: 12, zd: { gr: 2, uskok: 20 }, op: 'Dwa granaty, trudny cel w biegu' },
    kaem: { n: 'karabin maszynowy', bron: 'kaem', cel: 56, hp: 11, zd: {}, op: 'Przygważdża cel i jego sąsiadów' },
    snajper: { n: 'strzelec wyborowy', bron: 'snajper', cel: 68, hp: 9, zd: { wzrok: 1 }, op: 'Zasięg 12 pól, źle strzela po marszu' },
    medyk: { n: 'medyk', bron: 'pistolet', cel: 55, hp: 10, zd: { lecz: 1, dymy: 1 }, op: 'Opatruje na pewno i przywraca 4 zdrowia' },
    saper: { n: 'saper', bron: 'pm', cel: 57, hp: 10, zd: { sap: 1, lad: 2, wor: 3 }, op: 'Miny, ładunki, worki z piaskiem, przęsła' },
    mozdzierz: { n: 'moździerz', bron: 'mozdzierz', cel: 60, hp: 9, zd: {}, op: 'Strzela górą w pole, które widzi ktokolwiek z naszych' },
    kierowca: { n: 'kierowca', bron: 'pm', cel: 57, hp: 11, zd: { kiero: 1, dymy: 1 }, op: 'Naprawia pojazdy, w pobliżu jadą o 2 PA dalej' }
  };
  // Cechy: dop – co dodają żołnierzowi
  const CECHY = {
    spokojny: { n: 'spokojna głowa', op: 'zbiera o 35% mniej ognia', dop: { odp: 0.65 } }, nocny: { n: 'nocny marek', op: 'nocą i we mgle widzi 2 pola dalej', dop: { nocny: 2 } }, twardy: { n: 'twardziel', op: '+2 zdrowia', dop: { hp: 2 } },
    pechowiec: { n: 'pechowiec', op: '−4 celności, ale trzyma się o 2 tury dłużej', dop: { cel: -4, krew: 2 } }, gadula: { n: 'gaduła', op: 'sąsiedzi szybciej odzyskują ducha, nocą słychać z daleka', dop: { gad: 1 } },
    chciwy: { n: 'liczy każdą godzinę', op: 'żołd wyższy, +4 celności', dop: { cel: 4 } }, zasady: { n: 'ma zasady', op: 'odejdzie po brudnym kontrakcie', dop: { duch: 10 } }, porywczy: { n: 'gorąca krew', op: '+1 PA, zbiera o 20% więcej ognia', dop: { pa: 1, odp: 1.2 } },
    legion: { n: 'służba w Legionie', op: '+10 celności przeciw Legionowi', dop: { nalegion: 10 } }, weteran: { n: 'stary wyga', op: 'zaczyna z trzecim stopniem, −1 PA', dop: { pa: -1 } }, stazysta: { n: 'na stażu', op: '−6 celności, uczy się dwa razy szybciej', dop: { cel: -6 } }
  };
  // Awanse: przy każdym stopniu do wyboru dwa
  const AWANSE = {
    oko: { n: 'Pewna ręka', op: '+7 celności', dop: { cel: 7 } }, nogi: { n: 'Dobre buty', op: '+1 PA', dop: { pa: 1 } }, pancerz: { n: 'Gruba skóra', op: '+2 zdrowia', dop: { hp: 2 } }, glowa: { n: 'Zimna krew', op: 'o 30% mniej ognia', dop: { odp: 0.7 } },
    czujka: { n: 'Dobry słuch', op: 'dwa strzały na czuwaniu zamiast jednego', dop: { czuj: 1 } }, flanka: { n: 'Znajomość zaułków', op: '+12 celności od boku i od tyłu', dop: { fl: 12 } }, granaty: { n: 'Pełne kieszenie', op: '+1 granat, rzut o pole dalej', dop: { gr: 1, grz: 1 } },
    magazyn: { n: 'Zapas w plecaku', op: '+1 magazynek', dop: { zap: 1 } }, uskok: { n: 'Zygzak', op: 'w biegu −15 do trafienia', dop: { uskok: 15 } }, wzrok: { n: 'Sokole oko', op: 'widzi 1 pole dalej, +3 celności', dop: { wzrok: 1, cel: 3 } },
    pomoc: { n: 'Kurs pierwszej pomocy', op: 'opatruje na pewno', dop: { pierwsza: 1 } }, tragarz: { n: 'Mocne plecy', op: 'niesie rannych bez zwolnienia', dop: { tragarz: 1 } }, cisza: { n: 'Miękki krok', op: 'pewniejsze obezwładnianie, +10 od tyłu', dop: { cichy: 1, fl: 5 } }, duch: { n: 'Dobre słowo', op: 'sąsiedzi szybciej odzyskują ducha', dop: { gad: 1, duch: 8 } }
  };
  // Sprzęt: dwie rzeczy na osobę
  const SPRZET = {
    kamizelka: { n: 'Kamizelka', ik: '🦺', c: 700, op: '−1 do każdego trafienia', dop: { panc: 1 } }, luneta: { n: 'Luneta', ik: '🔭', c: 550, op: '+8 celności', dop: { cel: 8 } }, buty: { n: 'Buty marszowe', ik: '🥾', c: 500, op: '+1 PA', dop: { pa: 1 } },
    granaty: { n: 'Torba granatów', ik: '🧨', c: 350, op: '+2 granaty', dop: { gr: 2 } }, dymne: { n: 'Granaty dymne', ik: '🌫️', c: 250, op: '+2 dymne', dop: { dymy: 2 } }, magazynki: { n: 'Ładownica', ik: '🎒', c: 250, op: '+2 magazynki (moździerz: +3 pociski)', dop: { zap: 2 } },
    apteczka: { n: 'Apteczka', ik: '🩹', c: 400, op: 'opatruje na pewno', dop: { pierwsza: 1 } }, noktowizor: { n: 'Noktowizor', ik: '🥽', c: 600, op: 'nocą i we mgle widzi 3 pola dalej', dop: { nocny: 3 } }, tlumik: { n: 'Tłumik', ik: '🤫', c: 400, op: 'strzał słychać z 2 pól', dop: { tlumik: 1 } },
    helm: { n: 'Hełm', ik: '🪖', c: 350, op: '+1 zdrowia, o 15% mniej ognia', dop: { hp: 1, odp: 0.85 } }, saperka: { n: 'Worki i saperka', ik: '⛏️', c: 300, op: 'stawia 2 osłony z worków', dop: { wor: 2 } }, ladunek: { n: 'Ładunek kruszący', ik: '💥', c: 450, op: '1 ładunek na pojazdy i zapory', dop: { lad: 1 } }
  };
  const URAZY = {
    noga: { n: 'kuleje', op: '−1 PA', dop: { pa: -1 } }, reka: { n: 'sztywny bark', op: '−5 celności', dop: { cel: -5 } }, ucho: { n: 'gorzej słyszy', op: 'widzi 1 pole bliżej', dop: { wzrok: -1 } }, blizna: { n: 'blizna z historią', op: '+10 ducha', dop: { duch: 10 } }, zahart: { n: 'nic go już nie dziwi', nf: 'nic jej już nie dziwi', op: 'o 15% mniej ognia', dop: { odp: 0.85 } }
  };

  // ==== 2. Ludzie =======================================================================================================================================
  // [id, imię, ksywka, kraj, k/m, zawód, cecha, koszt najmu, żołd, opis, zdanie po zranieniu, wygląd: skóra 0–4, włosy 0–5, fryzura 0–5, dodatek 0–6 (0 nic, 1 broda, 2 okulary, 3 opaska, 4 czapka, 5 wąsy, 6 chusta)]
  const L = [
    ['halina', 'Halina Brok', 'Kwit', 'Polska', 'k', 'dowodca', 'spokojny', 0, 260, 'Dwadzieścia lat w wojsku, z tego dwa na wypełnianiu druków. Rozkazy wydaje szeptem i wszyscy je słyszą.', 'Dostałam. Proszę to wpisać do raportu.', 1, 4, 2, 0],
    ['ruben', 'Ruben Okoro', 'Fotel', 'Nigeria', 'm', 'kaem', 'spokojny', 0, 240, 'Nosi karabin maszynowy i składane krzesełko. Karabinu czasem pożyczy.', 'Trafili mnie. Krzesełko całe.', 4, 0, 0, 1],
    ['ingrid', 'Ingrid Vaara', 'Plaster', 'Finlandia', 'k', 'medyk', 'twardy', 0, 240, 'Weterynarz wojskowy. Twierdzi, że konie mniej marudziły.', 'Szew zrobię sobie sama. Tylko mi nie pomagajcie.', 0, 2, 3, 2],
    ['tome', 'Tomé Farias', 'Ręczny', 'Portugalia', 'm', 'kierowca', 'gadula', 0, 220, 'Ma prawo jazdy na wszystko oprócz motoroweru. O motorowerze nie rozmawia.', 'Kto teraz poprowadzi? Pytam poważnie.', 2, 0, 1, 5],
    ['sada', 'Sada Benali', 'Cisza', 'Algieria', 'k', 'zwiad', 'nocny', 1100, 230, 'W rubryce „języki obce” wpisała: słucham.', 'Jestem ranna. Mówię to raz.', 2, 0, 4, 6],
    ['milos', 'Miloš Petrak', 'Zapałka', 'Słowacja', 'm', 'saper', 'pechowiec', 900, 200, 'Ma dziewięć palców. Dziesiąty zostawił sobie jako przestrogę.', 'Palce policzone, wszystkie dziewięć.', 0, 1, 1, 0],
    ['yuki', 'Yuki Arakawa', 'Metronom', 'Japonia', 'k', 'snajper', 'spokojny', 1600, 290, 'Strzela rzadko. Resztę czasu spędza na liczeniu do czterech.', 'Raz, dwa… chwila. Raz, dwa…', 1, 0, 2, 0],
    ['benedikt', 'Benedikt Hauser', 'Nadgodzina', 'Niemcy', 'm', 'strzelec', 'chciwy', 900, 320, 'Przed walką pyta, od której liczy się zmiana nocna.', 'Proszę zanotować godzinę wypadku.', 0, 2, 1, 2],
    ['lupe', 'Guadalupe Ríos', 'Lupe', 'Meksyk', 'k', 'szturm', 'porywczy', 1200, 240, 'Wchodzi pierwsza. Do pomieszczeń, w rozmowę i pod prysznic.', 'Teraz to się zdenerwowałam.', 2, 0, 3, 3],
    ['anders', 'Anders Holm', 'Fiord', 'Norwegia', 'm', 'mozdzierz', 'spokojny', 1400, 260, 'Moździerz nazywa „rurą”, a pociski „korespondencją”.', 'Korespondencja zwrotna. Rozumiem.', 0, 2, 0, 1],
    ['nadia', 'Nadia Petrova', 'Sonata', 'Bułgaria', 'k', 'snajper', 'nocny', 1500, 280, 'Uczyła gry na fortepianie. Nie znosi fałszu ani przeciągu.', 'To było pół tonu za nisko.', 1, 4, 4, 0],
    ['kwame', 'Kwame Adjei', 'Drzwi', 'Ghana', 'm', 'szturm', 'twardy', 1200, 240, 'Ksywka wzięła się od tego, co po nim zostaje w budynkach.', 'Framuga oddała.', 4, 0, 0, 0],
    ['pilar', 'Pilar Soto', 'Igła', 'Hiszpania', 'k', 'medyk', 'zasady', 1000, 220, 'Opatruje każdego, także przeciwnika. Potem wystawia mu opinię.', 'Najpierw tamten. Ja poczekam.', 2, 1, 2, 0],
    ['ihor', 'Ihor Danyluk', 'Traktor', 'Ukraina', 'm', 'kierowca', 'twardy', 900, 210, 'Każdy pojazd ocenia pod kątem orki.', 'Chłodnica cieknie. Moja.', 1, 2, 1, 1],
    ['linh', 'Linh Tran', 'Mapa', 'Wietnam', 'k', 'zwiad', 'zasady', 1000, 220, 'Nie gubi się nigdy. Gubi za to parasole.', 'Zaznaczcie to miejsce na mapie.', 1, 0, 2, 4],
    ['oskar', 'Oskar Lind', 'Epolet', 'Szwecja', 'm', 'strzelec', 'legion', 1300, 260, 'Pięć lat w Legionie. Odszedł z własnym kocem i cudzą teczką.', 'Celowali. Znam ten styl.', 0, 2, 1, 4],
    ['farid', 'Farid Nazari', 'Śrubka', 'Iran', 'm', 'saper', 'gadula', 1000, 210, 'O każdym mechanizmie ma do opowiedzenia coś, o co nikt nie pytał.', 'To mi przypomina pewną historię.', 2, 0, 1, 5],
    ['moira', 'Moira Keane', 'Ulewa', 'Irlandia', 'k', 'kaem', 'gadula', 1200, 240, 'Śpiewa przy strzelaniu. Taśma kończy się zwykle przed refrenem.', 'Zwrotkę dokończę później.', 0, 3, 3, 0],
    ['dragan', 'Dragan Ilić', 'Dziadek', 'Serbia', 'm', 'strzelec', 'weteran', 1500, 280, 'Najstarszy na liście. Do okopu schodzi po drabince i nikt tego nie komentuje.', 'Bywało gorzej. We wtorek.', 1, 5, 0, 1],
    ['ama', 'Ama Lawson', 'Cyrkiel', 'Togo', 'k', 'mozdzierz', 'zasady', 1300, 250, 'Dawna nauczycielka geometrii. Za błąd w obliczeniach stawia uwagę.', 'Uwaga do dziennika.', 4, 0, 4, 2],
    ['stefano', 'Stefano Bruni', 'Tenor', 'Włochy', 'm', 'szturm', 'gadula', 1000, 220, 'Umie krzyknąć „ręce do góry” w dziewięciu językach, w każdym z wibrato.', 'Mamma nie może się dowiedzieć.', 1, 0, 1, 0],
    ['rania', 'Rania Khalil', 'Recepta', 'Jordania', 'k', 'medyk', 'chciwy', 1100, 300, 'Rachunek wystawia w trakcie zabiegu, żeby pacjent był przytomny.', 'Koszty opatrunku pokrywa firma.', 2, 0, 2, 6],
    ['caio', 'Caio Duarte', 'Bramka', 'Brazylia', 'm', 'szturm', 'porywczy', 1100, 230, 'Były bramkarz trzeciej ligi. Rzuca daleko, łapie różnie.', 'Sędzio!', 3, 0, 3, 3],
    ['greta', 'Greta Olsen', 'Fajka', 'Dania', 'k', 'strzelec', 'nocny', 950, 220, 'Fajki nie zapala, bo widać. Żuje ją od czterech lat.', 'Fajka pękła. Reszta do zszycia.', 0, 2, 5, 4],
    ['bolek', 'Bolesław Wnuk', 'Rezerwa', 'Polska', 'm', 'strzelec', 'pechowiec', 500, 150, 'W wojsku był dwa tygodnie, ale za to dwa razy.', 'Wiedziałem. No wiedziałem.', 0, 1, 0, 5],
    ['zoja', 'Zoja Karimi', 'Termos', 'Kazachstan', 'k', 'zwiad', 'twardy', 1200, 230, 'Herbatę ma zawsze, gorącą, i nikt nie wie skąd.', 'Termos cały. Reszta później.', 2, 0, 3, 4]
  ];
  const OSOBY = {}; L.forEach(([id, n, ks, kraj, pl, kl, cecha, c, zold, op, rad, sk, wl, fr, dod]) => { OSOBY[id] = { id, n, ks, kraj, pl, kl, cecha, c: Math.round(c * 0.8 / 50) * 50, zold: Math.round(zold * 0.7 / 10) * 10, op, rad, w: [sk, wl, fr, dod] }; });
  const PRZYJAZNIE = [['halina', 'dragan'], ['ruben', 'moira'], ['ingrid', 'pilar'], ['tome', 'ihor'], ['milos', 'farid'], ['yuki', 'nadia'], ['lupe', 'caio'], ['sada', 'zoja'], ['anders', 'ama'], ['kwame', 'ruben'], ['greta', 'bolek'], ['oskar', 'ingrid']];
  const WASNIE = [['benedikt', 'pilar'], ['oskar', 'linh'], ['stefano', 'nadia'], ['rania', 'ingrid'], ['tome', 'benedikt'], ['halina', 'bolek']];
  const para = (P, id) => P.filter(x => x.includes(id)).map(x => (x[0] === id ? x[1] : x[0]));
  // Stażyści, gdy brakuje rąk: [imię, ksywka, k/m, opis]
  const STAZ = [['Tadek Bibi', 'Krochmal', 'm', 'Siostrzeniec pani Bibi. Kazała go zabrać, bo jadł zapasy.'], ['Wera Bibi', 'Klamerka', 'k', 'Druga strona rodziny. Zna wszystkie sznury w mieście.'], ['Hugo Prill', 'Listonosz', 'm', 'Przyniósł list i został.'], ['Lena Orsić', 'Suszarka', 'k', 'Prowadziła w pralni maszynę numer trzy.'],
    ['Emil Stark', 'Praktyka', 'm', 'Potrzebuje podpisu na dzienniczku.'], ['Noor Haddad', 'Zmiana', 'k', 'Myślała, że to praca w pralni.'], ['Jonas Krebs', 'Kurier', 'm', 'Ma własny rower.'], ['Iza Malik', 'Paragon', 'k', 'Liczy szybciej niż Benedikt.'], ['Pablo Rey', 'Guma', 'm', 'Żuje.'], ['Mei Santos', 'Winda', 'k', 'Naprawiała windę i winda dalej nie działa.']];
  const osoba = (g, id) => OSOBY[id] || g.staz[id];

  // Wszystkie dodatki żołnierza w jednym worku liczb
  function zolnierz(g, id) {
    const o = osoba(g, id), p = g.ludzie[id], K = KLASY[o.kl], w = BRON[K.bron];
    const z = { id, n: o.n, ks: o.ks, pl: o.pl, kl: o.kl, bron: K.bron, cel: K.cel + (p.poz - 1) * 2, hp: K.hp, pa: M.pa, panc: 0, duch: 70, odp: 1, wzrok: 0, nocny: 0, gr: 0, grz: 0, dymy: 0, lad: 0, wor: 0, fl: 0, czuj: 0, uskok: 0, krew: 0, zap: 0, cichy: 0 };
    const dodaj = D => { for (const q in D) if (q === 'odp') z.odp *= D.odp; else z[q] = (z[q] || 0) + D[q]; };
    dodaj(K.zd); if (o.cecha) dodaj(CECHY[o.cecha].dop); p.awanse.forEach(a => dodaj(AWANSE[a].dop)); p.rzeczy.forEach(r => dodaj(SPRZET[r].dop)); p.urazy.forEach(u => dodaj(URAZY[u].dop));
    z.mag = w.mag + (w.luk && z.zap ? Math.ceil(z.zap * 1.5) : 0); z.zap = w.luk ? 0 : w.zap + z.zap; z.odp = KG.zaokr(z.odp, 2); return z;
  }

  // ==== 3. Geometria i widzenie =========================================================================================================================
  // Pola: rząd po rzędzie, rzędy nieparzyste przesunięte o pół pola w prawo. Kierunki: 0 wschód, 1 pd.-wsch., 2 pd.-zach., 3 zachód, 4 pn.-zach., 5 pn.-wsch.
  const GEO = {};
  function geo(b) {
    const W = b.W, H = b.H, kl = W + 'x' + H; if (GEO[kl]) return GEO[kl];
    const N = W * H, x = [], z = [], sas = [], X = [], Y = [];
    for (let i = 0; i < N; i++) {
      const c = i % W, r = (i / W) | 0, n = r & 1, p = (a, q) => (a < 0 || a >= W || q < 0 || q >= H ? -1 : q * W + a);
      x.push(c - ((r - n) >> 1)); z.push(r); X.push(c + n / 2); Y.push(r * 0.866); sas.push([p(c + 1, r), p(c + n, r + 1), p(c - 1 + n, r + 1), p(c - 1, r), p(c - 1 + n, r - 1), p(c + n, r - 1)]);
    }
    return (GEO[kl] = { W, H, N, x, z, X, Y, sas });
  }
  const odlG = (G, a, c) => { const dx = G.x[a] - G.x[c], dz = G.z[a] - G.z[c]; return Math.max(Math.abs(dx), Math.abs(dz), Math.abs(dx + dz)); };
  const odl = (b, a, c) => odlG(geo(b), a, c);
  const kierunek = (b, a, c) => { const G = geo(b); return ((Math.round(Math.atan2(G.Y[c] - G.Y[a], G.X[c] - G.X[a]) * 3 / Math.PI) % 6) + 6) % 6; };
  const rozn = (a, c) => { const d = (a - c + 6) % 6; return Math.min(d, 6 - d); };
  const wokol = (b, i, r) => { const G = geo(b), w = []; for (let q = 0; q < G.N; q++) if (odlG(G, i, q) <= r) w.push(q); return w; };
  const sasiedzi = (b, i) => geo(b).sas[i].filter(q => q >= 0);
  const pole = (b, c, r) => (b.lustro ? b.H - 1 - r : r) * b.W + c;
  function linia(G, a, c, e) {
    const d = odlG(G, a, c), w = [], ax = G.x[a], az = G.z[a], dx = G.x[c] - ax, dz = G.z[c] - az;
    for (let s = 1; s < d; s++) {
      const t = s / d, x = ax + dx * t + e, z = az + dz * t + e * 0.7, y = -x - z; let rx = Math.round(x), rz = Math.round(z); const ry = Math.round(y), ex = Math.abs(rx - x), ey = Math.abs(ry - y), ez = Math.abs(rz - z);
      if (ex > ey && ex > ez) rx = -ry - rz; else if (ez >= ey) rz = -rx - ry; const cc = rx + ((rz - (rz & 1)) >> 1); if (rz >= 0 && rz < G.H && cc >= 0 && cc < G.W) w.push(rz * G.W + cc);
    }
    return w;
  }
  // Zasłona między dwoma polami: 2 i więcej = nie widać. Wynik zapamiętany do zmiany terenu (b.ver).
  const PAM = new WeakMap();
  function zaslona(b, a, c) {
    let P = PAM.get(b); const G = geo(b); if (!P || P.ver !== b.ver) { P = { ver: b.ver, V: new Float32Array(G.N * G.N).fill(-1) }; PAM.set(b, P); }
    if (a > c) { const q = a; a = c; c = q; } const nr = a * G.N + c; if (P.V[nr] >= 0) return P.V[nr];
    const h = Math.max(T[b.t[a]].h, T[b.t[c]].h), licz = l => { let s = 0; for (const i of l) { const D = T[b.t[i]]; if (D.h > h) return 9; s += h > D.h && D.z < 9 ? D.z / 2 : D.z; if (b.dym[i]) s += 2; const o = b.o[i]; if (o && o.t === 'wrak') s += 1; if (s >= 9) return 9; } return s; };
    let w = Math.min(licz(linia(G, a, c, 0.001)), licz(linia(G, a, c, -0.001))); if (b.dym[a] && a !== c) w += 1; if (b.dym[c] && a !== c) w += 1; return (P.V[nr] = w);
  }
  const akt = j => j.stan === 'ok';
  const WR = ['01', '12', '14'];
  const wrog = (b, x, y) => x !== y && (b.wr || WR).includes(x < y ? '' + x + y : '' + y + x);
  const swoi = (x, y) => x === y || (x === 0 && y === 4) || (x === 4 && y === 0);
  const kto = (b, i) => { for (const j of b.j) if (j.i === i && j.stan === 'ok') return j; return null; };
  const jed = (b, id) => b.j.find(j => j.id === id);
  const jasno = (b, i) => !!b.sw && b.sw.some(s => odl(b, s, i) <= 2);
  const wzrok = (b, j) => (b.noc ? 4 : b.pog === 'mgla' ? 6 : 10) + (j.wzrok || 0) + (b.noc || b.pog === 'mgla' ? j.nocny || 0 : 0) - (j.bezbronny ? 3 : 0);
  function widzi(b, j, i, c) {
    const d = odl(b, j.i, i); let l = wzrok(b, j); if (b.noc && jasno(b, i)) l = Math.max(l, 8);
    if (c && c.znak >= b.runda && d <= 12) return zaslona(b, j.i, i) < 2; const D = T[b.t[i]]; if (c && D.kryj && !c.pojazd && !(c.glosny >= b.runda - 1)) l = Math.min(l, D.kryj + (j.zw ? 2 : 0)); return d <= l && zaslona(b, j.i, i) < 2;
  }
  const widoczny = (b, s, c) => b.j.some(j => akt(j) && swoi(s, j.s) && widzi(b, j, c.i, c));
  const znani = (b, s) => b.j.filter(c => akt(c) && wrog(b, s, c.s) && widoczny(b, s, c));
  // Pola, które widzą nasi (do przyciemnienia reszty planszy)
  function widziane(b) { const G = geo(b), w = new Array(G.N).fill(false), N = b.j.filter(j => akt(j) && swoi(0, j.s)); for (let i = 0; i < G.N; i++) for (const j of N) if (widzi(b, j, i)) { w[i] = true; break; } return w; }

  function kosztPola(b, j, i) {
    const D = T[b.t[i]], o = b.o[i]; let c = j.pojazd ? D.p : D.k; if (!c) return 0;
    if (o) { if (o.t === 'wrak') return 0; if (o.t === 'zapora' || o.t === 'barykada') { if (j.pojazd && j.rola !== 'taran') return 0; c += j.pojazd ? 3 : o.t === 'zapora' ? 2 : 4; } if (o.t === 'drut' && !j.pojazd) c += j.sap ? 1 : 4; if (o.t === 'mina' && o.znana && !o.nasza && (j.s === 0 || j.s === 2)) return 0; }
    if (j.zw && c > 2 && (b.t[i] === 'l' || b.t[i] === 'k')) c--; if (j.niesie && !j.tragarz) c = Math.ceil(c * 1.5); return c;
  }
  // Zasięg ruchu: { k: koszt dojścia (Infinity – nie dojdzie), od: poprzednie pole, l: pola, na których można stanąć }
  function zasieg(b, j, pa = j.pa) {
    const G = geo(b), k = new Array(G.N).fill(Infinity), od = new Array(G.N).fill(-1), zaj = {}, l = []; for (const q of b.j) if (akt(q) && q !== j) zaj[q.i] = swoi(q.s, j.s) || (q.s === 2 && j.s === 0) || (j.s === 2 && q.s === 0) ? 1 : 2;
    const W = [[j.i]]; k[j.i] = 0;
    for (let d = 0; d <= pa; d++) { const w = W[d]; if (!w) continue; for (const i of w) { if (k[i] !== d) continue; if (i !== j.i && !zaj[i]) l.push(i); for (const n of G.sas[i]) { if (n < 0 || zaj[n] === 2) continue; const c = kosztPola(b, j, n); if (!c) continue; const q = d + c; if (q <= pa && q < k[n]) { k[n] = q; od[n] = i; (W[q] = W[q] || []).push(n); } } } }
    return { k, od, l };
  }
  const sciezka = (R, i, st) => { const w = []; while (i !== st && i >= 0) { w.unshift(i); i = R.od[i]; } return w; };
  // Odległość (w PA) od każdego pola do najbliższego z celów, bez patrzenia na jednostki; kara(i) – dodatkowy koszt pola
  function dojazd(b, cele, j, kara) {
    const G = geo(b), k = new Array(G.N).fill(Infinity), W = [[]], J = j ? { pojazd: j.pojazd, zw: j.zw, sap: j.sap, tragarz: j.tragarz, niesie: j.niesie, rola: j.rola, s: j.s } : {}; for (const i of cele) if (i >= 0) { k[i] = 0; W[0].push(i); }
    for (let d = 0; d < W.length; d++) { const w = W[d]; if (!w) continue; for (const i of w) { if (k[i] !== d) continue; let c = kosztPola(b, J, i); if (!c) { if (d) continue; c = 1; } if (kara) c += kara(i); for (const n of G.sas[i]) { if (n < 0) continue; const q = d + c; if (q < k[n] && (T[b.t[n]][J.pojazd ? 'p' : 'k'] || q === 0)) { k[n] = q; (W[q] = W[q] || []).push(n); } } } }
    return k;
  }

  // ==== 4. Strzał i rany ================================================================================================================================
  let ZD = [];                                                              // zdarzenia bieżącego ruchu (dla ekranu), nie należą do stanu
  let BIT = null;                                                           // bitwa, której dotyczy ruch; ekran może się podpiąć (podglad), żeby zapisać, co było widać
  const zd = x => { const P = KG.GRY.armia.podglad; if (P && BIT) P(x, BIT); ZD.push(x); };
  const radio = (b, kt, t) => { b.radio.push({ kt, t, r: b.runda }); if (b.radio.length > 14) b.radio.shift(); zd({ t: 'radio', kt, tx: t }); };
  const imie = j => j.ks || j.n;
  const GLOSY = { Halina: 'halina', Ingrid: 'ingrid', Tomé: 'tome', Miloš: 'milos', Pilar: 'pilar' };
  const oslona = (b, i) => { const o = b.o[i]; return T[b.t[i]].o + (o && o.t === 'worki' ? 25 : o && o.t === 'barykada' ? 20 : 0); };
  const zasBroni = w => w.max;
  // Szansa trafienia z pola ai w cel stojący na ci (−1 = nie da się). L – lista składników do pokazania
  function szansa(b, a, ai, c, ci, o = {}, Q) {
    const w = BRON[a.bron]; if (!w || w.luk) return -1; const d = odl(b, ai, ci); if (!d || d > zasBroni(w)) return -1; const z = zaslona(b, ai, ci); if (z >= 2) return -1;
    let p = a.cel, x; const tyl = !o.przod && rozn(c.kier, kierunek(b, ci, ai)) >= 2, dod = (t, v) => { if (v) { p += v; if (Q) Q.push([t, Math.round(v)]); } }; if (Q) Q.push(['Celność', a.cel]);
    dod('Odległość ' + d, d > w.opt[1] ? -(d - w.opt[1]) * w.spad : d < w.opt[0] ? -(w.opt[0] - d) * 10 : 0);
    x = c.pojazd ? 0 : oslona(b, ci); if (x > 0 && tyl) { if (Q) Q.push(['Osłona (z boku nie działa)', 0]); } else dod('Osłona', -x); if (tyl) dod('Z boku lub od tyłu', 10 + (a.fl || 0));
    if (c.pojazd) dod('Duży cel', 15); dod('Zasłona po drodze', -Math.round(z * 12)); if (T[b.t[ai]].h > T[b.t[ci]].h) dod('Strzał z góry', 10); if (a.ogien >= M.dusi) dod('Strzelec pod ogniem', -15);
    if (w.ciezka && (a.ruszyl || ai !== a.i)) dod('Po marszu', -20); if (o.mierz) dod('Mierzony strzał', 20); if (o.czuw) dod('Strzał na czuwaniu', -8); if (o.bieg && c.uskok) dod('Zygzak', -c.uskok);
    if (c.znak >= b.runda) dod('Wskazany cel', 12); if (b.pog === 'deszcz') dod('Deszcz', -5); if (a.nalegion && c.leg) dod('Zna Legion', a.nalegion); if (c.spok) dod('Nie spodziewa się', 15);
    if (a.lubi || a.nielubi) for (const q of b.j) if (q.os && akt(q) && q !== a && odl(b, q.i, ai) <= 2) { if (a.lubi && a.lubi.includes(q.os)) { dod('Przyjaźń: ' + q.ks, 6); break; } if (a.nielubi && a.nielubi.includes(q.os)) { dod('Kłótnia: ' + q.ks, -4); break; } }
    return ogr(Math.round(p), 5, 95);
  }
  const pancerz = (b, c, tyl) => (c.panc >= 3 && tyl ? 0 : c.panc || 0);
  const obr = (b, a, c, tyl) => { const w = BRON[a.bron], g = b.guma && a.s === 0 ? 0.5 : 1, q = tyl ? 1 : 0, p = pancerz(b, c, tyl); return [Math.max(0, Math.ceil(w.obr[0] * g) + q - p), Math.max(0, Math.ceil(w.obr[1] * g) + q - p)]; };
  const odTylu = (b, ai, c, ci = c.i) => rozn(c.kier, kierunek(b, ci, ai)) >= 2;
  // Podgląd strzału dla ekranu
  function prognoza(k, id, cid, o = {}) { const b = k.g.b, a = jed(b, id), c = jed(b, cid), Q = [], p = szansa(b, a, o.z === undefined ? a.i : o.z, c, c.i, o, Q); if (p < 0) return null; const t = odTylu(b, o.z === undefined ? a.i : o.z, c); return { p, skl: Q, obr: obr(b, a, c, t), tyl: t, ogien: Math.round(BRON[a.bron].ogien * (c.odp || 1)), pa: BRON[a.bron].pa + (o.mierz ? 3 : 0) }; }

  const dodajOgien = (c, x) => { if (!c.bezbronny || c.typ === 'grupa') c.ogien = Math.min(130, Math.round(c.ogien + x * (c.odp || 1) * (c.pojazd ? 0.4 : 1))); };
  function rana(k, b, c, d, a) {
    if (!akt(c)) return; c.hp -= d; const guma = b.guma && a && a.s === 0; c.duch -= d * (guma ? 9 : 5); if (a) a.zadane = (a.zadane || 0) + d; if (c.hp <= 0) upada(k, b, c, a);
  }
  function upada(k, b, c, a) {
    if (b.guma && a && a.s === 0 && !c.pojazd && c.s === 1) { c.hp = 1; wJeniec(k, b, c, a); return; }
    c.hp = 0; c.czuwa = 0; if (c.niesie) { c.niesie = 0; }
    if (c.os && c.s === 0) { c.stan = 'ranny'; c.krew = lv(k, M.krew) + (c.krewd || 0); c.upadl = 1; b.stat.nasi++; zd({ t: 'pada', id: c.id }); radio(b, c.ks, osoba(k.g, c.os).rad || 'Dostałem. Pierwszy dzień i już.'); }
    else if (c.pojazd) { c.stan = 'martwy'; if (!b.o[c.i] && !c.stoi) { b.o[c.i] = { t: 'wrak' }; b.ver++; } zd({ t: 'wybuch', i: c.i, r: 0 }); zd({ t: 'pada', id: c.id }); for (const q of b.j) if (q.woz === c.id && q.stan === 'woz') { q.stan = 'ranny'; q.krew = 3; q.i = c.i; q.woz = 0; } }
    else { c.stan = 'wylaczony'; zd({ t: 'pada', id: c.id }); }
    if (c.s === 1 || c.s === 3) b.stat.wrogowie++; if (c.s === 3 || (c.s === 1 && (b.sc === 'srodek' || b.sc === 'kopalnia'))) b.stat.poszkodowani++; if (c.s === 4) b.stat.sojusznicy++; if (c.s === 2) b.stat.cywile += c.osob || 1;
    if (a) { a.zdj = (a.zdj || 0) + 1; if (a.os) a.duch = Math.min(100, a.duch + 8); }
    for (const q of b.j) if (akt(q) && swoi(q.s, c.s) && !q.pojazd && q !== c) { const d = odl(b, q.i, c.i); if (c.oficer && (d <= 8 || q.odd === c.odd)) q.duch -= 28; else if (d <= 5) q.duch -= q.lubi && q.lubi.includes(c.os) ? 22 : 11; }
    if (S(b).upadl) S(b).upadl(k, b, c, a);
  }
  const halas = (k, b, i, r) => { if (!b.f.cicho) return; if (b.f.dzwony === b.runda) return; for (const q of b.j) if (akt(q) && q.spok && odl(b, q.i, i) <= r) { zauwaz(k, b, q, i); } };
  function zauwaz(k, b, q, i) { if (!q.czujny) { q.czujny = 1; zd({ t: 'zauwaz', id: q.id }); } if (i !== undefined && i !== q.i) q.kier = kierunek(b, q.i, i); }

  function strzalW(k, b, a, c, o = {}) {
    const w = BRON[a.bron], p = szansa(b, a, a.i, c, c.i, o), tyl = odTylu(b, a.i, c); if (p < 0) return false; a.mag--; a.glosny = b.runda; a.kier = kierunek(b, a.i, c.i); const rz = rzut(k, 1, 100), traf = rz <= p, O = obr(b, a, c, tyl), d = traf ? rzut(k, O[0], O[1]) : 0;
    zd({ t: 'strzal', id: a.id, c: c.id, p, rz, traf, d, tyl, czuw: !!o.czuw, seria: !!w.seria }); b.stat.strzaly[a.s === 0 ? 0 : 1]++; if (traf) b.stat.trafienia[a.s === 0 ? 0 : 1]++;
    const og = w.ogien * (b.guma && a.s === 0 ? 1.4 : 1); dodajOgien(c, og * (traf ? 1.2 : 1)); if (w.seria) for (const n of sasiedzi(b, c.i)) { const q = kto(b, n); if (q && q.s === c.s) dodajOgien(q, og * 0.5); }
    c.spi = 0; if (!c.pojazd && c.ogien < M.kladzie && akt(c) && !c.spok) c.kier = kierunek(b, c.i, a.i);
    if (traf) { if (c.czujny === undefined && c.spok) c.czujny = 1; rana(k, b, c, d, a); } halas(k, b, a.i, a.tlumik ? 2 : w.hal);
    if (!traf && b.sc === 'srodek') for (const i of linia(geo(b), a.i, c.i, 0.001)) { const q = kto(b, i); if (q && q.os && KG.szansa(k, 0.3)) { zd({ t: 'zblakana', id: q.id }); rana(k, b, q, 2, a); break; } }
    return true;
  }
  function wybuch(k, b, i, o) {                                               // o: { a, d0, d1, ogien }
    zd({ t: 'wybuch', i, r: 1 }); for (const q of wokol(b, i, 1)) { const c = b.j.find(x => x.i === q && (akt(x))); if (!c) continue; const D = q === i ? o.d0 : o.d1; let d = rzut(k, D[0], D[1]); if (T[b.t[q]].o >= 45) d--; d -= pancerz(b, c, false) >= 3 ? 2 : c.panc || 0; if (b.guma && o.a && o.a.s === 0) d = Math.ceil(d / 2); d = Math.max(0, d); c.spi = 0; dodajOgien(c, o.ogien); c.duch -= 8; if (d) { zd({ t: 'odlamek', id: c.id, d }); rana(k, b, c, d, o.a); } }
    if (b.f.cicho && !b.f.alarm && b.f.dzwony !== b.runda) alarm(k, b);
  }
  function alarm(k, b) { if (b.f.alarm) return; b.f.alarm = b.runda; b.j.forEach(q => { if (q.s === 1) { q.spok = 0; q.czujny = 0; q.spi = 0; } }); zd({ t: 'alarm' }); if (S(b).alarm) S(b).alarm(k, b); }

  // Wejście kogoś w pole ostrzału tych, którzy czuwają
  function reakcje(k, b, j) {
    for (const q of b.j) { if (!akt(j)) return; if (!(q.czuwa > 0) || !akt(q) || q.mag < 1 || q.spok || !wrog(b, q.s, j.s) || rozn(q.kier, kierunek(b, q.i, j.i)) > 1 || !widzi(b, q, j.i, j)) continue; const p = szansa(b, q, q.i, j, j.i, { czuw: 1, bieg: 1 }); if (p < 12) continue; q.czuwa--; strzalW(k, b, q, j, { czuw: 1, bieg: 1 }); }
  }
  function idz(k, b, j, sc) {
    const znane = j.s === 0 ? new Set(znani(b, 0).map(x => x.id)) : null; let stop = null;
    for (const i of sc) {
      const c = kosztPola(b, j, i); if (!c || j.pa < c || kto(b, i) && i === sc[sc.length - 1]) break; j.pa -= c; j.kier = kierunek(b, j.i, i); j.i = i; j.ruszyl = 1; j.czuwa = 0; const n = j.niesie && jed(b, j.niesie); if (n) n.i = i; zd({ t: 'krok', id: j.id, i, kier: j.kier });
      const o = b.o[i]; if (o && o.t === 'mina' && !(j.s === 1 && !o.nasza) && !(j.s !== 1 && o.nasza)) { delete b.o[i]; wybuch(k, b, i, { d0: [4, 7], d1: [0, 2], ogien: 60 }); if (!akt(j)) return 'mina'; stop = 'mina'; }
      if (o && j.rola === 'taran' && (o.t === 'barykada' || o.t === 'zapora' || o.t === 'drut' || o.t === 'worki')) { delete b.o[i]; zd({ t: 'taran', i }); }
      if (j.sap && j.s === 0) odkryjMiny(b, j); reakcje(k, b, j); if (!akt(j)) return 'ranny';
      if (b.f.cicho && !b.f.alarm && (swoi(j.s, 0) || j.s === 2)) for (const q of b.j) if (akt(q) && q.spok && widziStraznik(b, q, j)) { zauwaz(k, b, q, j.i); stop = 'zauwazony'; }
      if (S(b).krok) S(b).krok(k, b, j); if (!akt(j)) return 'poza'; if (znane && znani(b, 0).some(x => !znane.has(x.id))) stop = 'odkryto'; if (stop && !b.j.some(q => q !== j && akt(q) && q.i === i)) return stop;
    }
    return stop;
  }
  // Strażnik (noc): widzi przed sobą, w ciemności na 3 pola, w świetle na 6; w budynku i zaroślach tylko z bliska
  function widziStraznik(b, q, j, i = j.i) { const d = odl(b, q.i, i); if (d > 1 && rozn(q.kier, kierunek(b, q.i, i)) > 1) return false; let l = jasno(b, i) ? 6 : 3; if (T[b.t[i]].kryj) l = Math.min(l, 2); return d <= l && d > 0 && (d > 1 || rozn(q.kier, kierunek(b, q.i, i)) <= 1) && zaslona(b, q.i, i) < 2; }
  const odkryjMiny = (b, j) => { for (const i of wokol(b, j.i, 2)) { const o = b.o[i]; if (o && o.t === 'mina' && !o.znana) { o.znana = 1; zd({ t: 'mina', i }); } } };

  // ==== 5. Ruchy gracza =================================================================================================================================
  const blisko = (b, j, r, war) => b.j.filter(q => q !== j && war(q) && odl(b, q.i, j.i) <= r);
  const obokPola = (b, j, war, r = 1) => wokol(b, j.i, r).filter(i => b.o[i] && war(b.o[i], i));
  const kosztMierz = 3;
  const lezy = q => q.stan === 'ranny' || q.stan === 'stab';
  // Każdy czyn: n – nazwa, ik – znak, pa(b, j), cele(b, j) → pola (null = bez wskazywania celu), czy(b, j) – czy w ogóle pokazywać, zrob(k, b, j, i)
  const CZYNY = {
    strzal: { n: 'Strzał', ik: '🎯', pa: (b, j) => BRON[j.bron].pa, czy: (b, j) => j.bron && !BRON[j.bron].luk, cele: (b, j) => (j.mag < 1 || j.niesie ? [] : b.j.filter(c => akt(c) && wrog(b, j.s, c.s) && widoczny(b, j.s, c) && szansa(b, j, j.i, c, c.i) >= 0).map(c => c.i)), zrob: (k, b, j, i) => strzalW(k, b, j, kto(b, i)) },
    mierz: { n: 'Mierzony', ik: '🔭', pa: (b, j) => BRON[j.bron].pa + kosztMierz, czy: (b, j) => j.bron === 'karabin' || j.bron === 'snajper', cele: (b, j) => CZYNY.strzal.cele(b, j), zrob: (k, b, j, i) => strzalW(k, b, j, kto(b, i), { mierz: 1 }) },
    ognia: { n: 'Pocisk', ik: '🎆', pa: () => BRON.mozdzierz.pa, czy: (b, j) => j.bron === 'mozdzierz', cele: (b, j) => { if (j.mag < 1 || j.niesie) return []; const w = widziane(b); return wokol(b, j.i, 10).filter(i => odl(b, i, j.i) >= 3 && w[i] && T[b.t[i]].z < 9); },
      zrob: (k, b, j, i) => { j.mag--; j.glosny = b.runda; const cel = KG.szansa(k, 0.45 + j.cel / 400 + (j.ruszyl ? -0.2 : 0)) ? i : wybierz(k, sasiedzi(b, i)); zd({ t: 'rzut', id: j.id, i: cel, luk: 1 }); wybuch(k, b, cel, { a: j, d0: [4, 6], d1: [2, 3], ogien: 45 }); halas(k, b, j.i, 10); return true; } },
    granat: { n: 'Granat', ik: '🧨', ile: j => j.gr, pa: () => 4, czy: (b, j) => j.gr > 0, cele: (b, j) => wokol(b, j.i, 3 + (j.grz || 0)).filter(i => i !== j.i && T[b.t[i]].z < 9 && zaslona(b, j.i, i) < 2.6),
      zrob: (k, b, j, i) => { j.gr--; j.glosny = b.runda; const cel = KG.szansa(k, odl(b, j.i, i) <= 2 ? 0.88 : 0.72) ? i : wybierz(k, sasiedzi(b, i)); zd({ t: 'rzut', id: j.id, i: cel }); wybuch(k, b, cel, { a: j, d0: [4, 6], d1: [2, 3], ogien: 50 }); return true; } },
    dym: { n: 'Dym', ik: '🌫️', ile: j => j.dymy, pa: () => 3, czy: (b, j) => j.dymy > 0, cele: (b, j) => wokol(b, j.i, 4), zrob: (k, b, j, i) => { j.dymy--; for (const q of wokol(b, i, 1)) b.dym[q] = b.runda + 2; b.ver++; zd({ t: 'dym', i }); return true; } },
    czuwaj: { n: 'Czuwaj', ik: '👁', pa: () => 4, czy: (b, j) => j.bron && !BRON[j.bron].luk, cele: (b, j) => (j.mag < 1 || j.ogien >= M.kladzie || j.niesie ? [] : sasiedzi(b, j.i)), zrob: (k, b, j, i) => { j.kier = kierunek(b, j.i, i); j.czuwa = 1 + (j.czuj || 0); j.pa = Math.min(j.pa, CZYNY.czuwaj.pa()); zd({ t: 'czuwa', id: j.id }); return true; } },
    laduj: { n: 'Przeładuj', ik: '🔄', ile: j => j.zap, pa: () => 3, czy: (b, j) => j.bron && !BRON[j.bron].luk && j.mag < j.magmax, cele: null, mozna: (b, j) => (j.zap > 0 ? '' : 'Brak magazynków'), zrob: (k, b, j) => { j.zap--; j.mag = j.magmax; zd({ t: 'napis', id: j.id, tx: 'przeładowane' }); return true; } },
    rozkaz: { n: 'Rozkaz', ik: '📣', pa: () => 3, czy: (b, j) => j.dow, cele: (b, j) => (j.rozk === b.runda ? [] : blisko(b, j, 5, q => akt(q) && q.s === 0 && !q.pojazd).map(q => q.i)), zrob: (k, b, j, i) => { const q = kto(b, i); j.rozk = b.runda; q.pa += 3; q.ogien = Math.max(0, q.ogien - 40); q.duch = Math.min(100, q.duch + 15); zd({ t: 'napis', id: q.id, tx: '+3 PA' }); return true; } },
    wskaz: { n: 'Wskaż cel', ik: '📍', pa: () => 3, czy: (b, j) => j.zw, cele: (b, j) => znani(b, 0).filter(c => !(c.znak >= b.runda) && widzi(b, j, c.i, c)).map(c => c.i), zrob: (k, b, j, i) => { const c = kto(b, i); c.znak = b.runda + 1; j.wsk = (j.wsk || 0) + 1; zd({ t: 'napis', id: c.id, tx: 'wskazany' }); return true; } },
    opatrz: { n: 'Opatrz', ik: '🩹', pa: (b, j) => (j.lecz || j.pierwsza ? 4 : 6), czy: (b, j) => !j.pojazd && blisko(b, j, 1, q => q.stan === 'ranny' && q.s === 0 && (j.lecz || j.pierwsza || !q.opat)).length > 0, cele: (b, j) => blisko(b, j, 1, q => q.stan === 'ranny' && q.s === 0 && (j.lecz || j.pierwsza || !q.opat)).map(q => q.i),
      zrob: (k, b, j, i) => { const q = b.j.find(x => x.i === i && x.stan === 'ranny' && x.s === 0); if (j.lecz || j.pierwsza) q.stan = 'stab'; else { q.krew += 2; q.opat = 1; } j.pomogl = (j.pomogl || 0) + 1; zd({ t: 'napis', id: q.id, tx: q.stan === 'stab' ? 'opatrzony' : '+2 tury' }); return true; } },
    lecz: { n: 'Zastrzyk', ik: '💉', pa: () => 4, czy: (b, j) => j.lecz, cele: (b, j) => blisko(b, j, 1, q => akt(q) && q.s === 0 && !q.pojazd && !q.leczony && q.hp <= q.maxhp - 3).map(q => q.i).concat(j.hp <= j.maxhp - 3 && !j.leczony ? [j.i] : []), zrob: (k, b, j, i) => { const q = kto(b, i); q.leczony = 1; q.hp = Math.min(q.maxhp, q.hp + 4); j.pomogl = (j.pomogl || 0) + 1; zd({ t: 'napis', id: q.id, tx: '+4 zdrowia' }); return true; } },
    podnies: { n: 'Podnieś', ik: '🫴', pa: () => 3, czy: (b, j) => !j.pojazd && !j.niesie && j.bron && blisko(b, j, 1, q => lezy(q) && q.s !== 1 && !b.j.some(x => x.niesie === q.id)).length > 0, cele: (b, j) => blisko(b, j, 1, q => lezy(q) && q.s !== 1 && !b.j.some(x => x.niesie === q.id)).map(q => q.i), zrob: (k, b, j, i) => { const q = b.j.find(x => x.i === i && lezy(x) && x.s !== 1); j.niesie = q.id; q.i = j.i; zd({ t: 'krok', id: q.id, i: j.i, kier: q.kier }); return true; } },
    poloz: { n: 'Połóż', ik: '🫳', pa: () => 1, czy: (b, j) => j.niesie, cele: null, zrob: (k, b, j) => { j.niesie = 0; return true; } },
    wsadz: { n: 'Na pakę', ik: '🚚', pa: () => 2, czy: (b, j) => j.niesie && blisko(b, j, 1, q => akt(q) && q.paka).length > 0, cele: null, zrob: (k, b, j) => { const v = blisko(b, j, 1, q => akt(q) && q.paka)[0], q = jed(b, j.niesie); j.niesie = 0; q.stan = 'woz'; q.woz = v.id; j.pomogl = (j.pomogl || 0) + 1; zd({ t: 'napis', id: v.id, tx: imie(q) + ' na pace' }); return true; } },
    obezwl: { n: 'Obezwładnij', ik: '🤼', pa: () => 4, czy: (b, j) => !j.pojazd && !j.niesie && j.bron && blisko(b, j, 1, q => akt(q) && (wrog(b, j.s, q.s) || (b.sc === 'srodek' && (q.s === 1 || q.s === 3))) && (!q.pojazd || q.bezbronny) && !q.stoi).length > 0, cele: (b, j) => blisko(b, j, 1, q => akt(q) && wrog(b, j.s, q.s) && (!q.pojazd || q.bezbronny) && !q.stoi).map(q => q.i),
      zrob: (k, b, j, i) => { const c = kto(b, i), p = szansaObezw(b, j, c), rz = rzut(k, 1, 100), ok = rz <= p; zd({ t: 'chwyt', id: j.id, c: c.id, p, rz, ok }); j.kier = kierunek(b, j.i, i); if (ok) { wJeniec(k, b, c, j); } else { c.spi = 0; c.duch -= 10; if (c.spok) zauwaz(k, b, c, j.i); else c.kier = kierunek(b, c.i, j.i); } return true; } },
    worki: { n: 'Worki', ik: '🧱', ile: j => j.wor, pa: () => 4, czy: (b, j) => j.wor > 0, cele: (b, j) => [j.i].concat(sasiedzi(b, j.i)).filter(i => !b.o[i] && T[b.t[i]].k && T[b.t[i]].o < 45 && !'f#n'.includes(b.t[i])), zrob: (k, b, j, i) => { j.wor--; b.o[i] = { t: 'worki' }; zd({ t: 'budowa', i }); return true; } },
    rozbroj: { n: 'Rozbrój', ik: '✂️', pa: (b, j) => (j.sap ? 3 : 6), czy: (b, j) => !j.pojazd && j.bron && obokPola(b, j, o => (o.t === 'mina' && o.znana && !o.nasza) || o.t === 'ladunek').length > 0, cele: (b, j) => obokPola(b, j, o => (o.t === 'mina' && o.znana && !o.nasza) || o.t === 'ladunek'),
      zrob: (k, b, j, i) => { const o = b.o[i]; if (j.sap || KG.szansa(k, 0.7)) { if (o.t === 'ladunek') { b.f.rozbrojone = (b.f.rozbrojone || 0) + 1; } delete b.o[i]; j.pomogl = (j.pomogl || 0) + 1; zd({ t: 'budowa', i, tx: 'rozbrojone' }); } else if (o.t === 'mina') { delete b.o[i]; wybuch(k, b, i, { d0: [3, 6], d1: [2, 4], ogien: 60 }); } else zd({ t: 'budowa', i, tx: 'nie puściło' }); return true; } },
    ladunek: { n: 'Ładunek', ik: '💥', ile: j => j.lad, pa: () => 5, czy: (b, j) => j.lad > 0, cele: (b, j) => blisko(b, j, 1, q => akt(q) && q.pojazd && wrog(b, j.s, q.s)).map(q => q.i).concat(obokPola(b, j, o => o.t === 'zapora' || o.t === 'barykada')), zrob: (k, b, j, i) => { j.lad--; const c = kto(b, i), o = b.o[i]; if (o && (o.t === 'zapora' || o.t === 'barykada')) { delete b.o[i]; j.pomogl = (j.pomogl || 0) + 1; if (S(b).usunieto) S(b).usunieto(k, b, i); } zd({ t: 'wybuch', i, r: 0 }); if (c) rana(k, b, c, rzut(k, 11, 16), j); halas(k, b, i, 12); if (b.f.cicho) alarm(k, b); return true; } },
    usun: { n: 'Usuń zaporę', ik: '🪓', pa: (b, j) => (j.sap || j.kiero ? 3 : 5), czy: (b, j) => !j.pojazd && j.bron && obokPola(b, j, o => o.t === 'zapora' || (o.t === 'barykada' && b.sc === 'kopalnia')).length > 0, cele: (b, j) => obokPola(b, j, (o, i) => (o.t === 'zapora' || (o.t === 'barykada' && b.sc === 'kopalnia')) && !(kto(b, i) && wrog(b, 0, kto(b, i).s))), zrob: (k, b, j, i) => { const o = b.o[i]; o.ile = (o.ile || 1) - 1; j.pomogl = (j.pomogl || 0) + 1; if (o.ile <= 0) { delete b.o[i]; if (S(b).usunieto) S(b).usunieto(k, b, i); } zd({ t: 'budowa', i, tx: o.ile > 0 ? 'jeszcze raz' : 'droga wolna' }); return true; } },
    zabierz: { n: 'Zabierz', ik: '📦', pa: () => 3, czy: (b, j) => !j.pojazd && j.bron && obokPola(b, j, o => o.t === 'rzecz').length > 0, cele: (b, j) => obokPola(b, j, o => o.t === 'rzecz'), zrob: (k, b, j, i) => { const o = b.o[i]; delete b.o[i]; j.pomogl = (j.pomogl || 0) + 1; zd({ t: 'budowa', i, tx: 'zabrane' }); if (o.dod && b.dod) b.dod.ok = 1; if (S(b).zabrano) S(b).zabrano(k, b, j, o); return true; } },
    zasil: { n: 'Amunicja', ik: '🧰', pa: () => 3, czy: (b, j) => !j.pojazd && j.bron && obokPola(b, j, o => o.t === 'skrzynia').length > 0, cele: null, mozna: (b, j) => (j.zasil === b.runda ? 'Już w tej turze' : ''), zrob: (k, b, j) => { const i = obokPola(b, j, o => o.t === 'skrzynia')[0], o = b.o[i]; if (BRON[j.bron].luk) j.mag += 2; else { j.zap += 1; j.mag = j.magmax; } j.zasil = b.runda; o.ile--; if (o.ile <= 0) delete b.o[i]; zd({ t: 'napis', id: j.id, tx: 'amunicja' }); return true; } },
    uwolnij: { n: 'Uwolnij', ik: '🔓', pa: () => 2, czy: (b, j) => !j.pojazd && j.bron && blisko(b, j, 1, q => q.stan === 'czeka').length > 0, cele: (b, j) => blisko(b, j, 1, q => q.stan === 'czeka').map(q => q.i), zrob: (k, b, j, i) => { const q = b.j.find(x => x.i === i && x.stan === 'czeka'); q.stan = 'ok'; q.znany = 1; q.pa = q.maxpa; j.pomogl = (j.pomogl || 0) + 1; if (kto(b, i) !== q || b.j.some(x => x !== q && akt(x) && x.i === i)) { const w = wolneObok(b, i, q); if (w >= 0) q.i = w; } zd({ t: 'napis', id: q.id, tx: 'z nami' }); radio(b, imie(q), q.kw || 'Już idziemy.'); if (S(b).uwolniono) S(b).uwolniono(k, b, q); return true; } },
    przeslo: { n: 'Przęsło', ik: '🌉', pa: (b, j) => (j.sap ? 5 : 8), czy: (b, j) => b.f.przesla > 0 && !j.pojazd && j.bron && sasiedzi(b, j.i).some(i => b.t[i] === '~'), cele: (b, j) => (b.j.some(q => akt(q) && q.paka && odl(b, q.i, j.i) <= 3) || wokol(b, j.i, 3).some(i => b.t[i] === 'n') ? sasiedzi(b, j.i).filter(i => b.t[i] === '~') : []), zrob: (k, b, j, i) => { b.f.przesla--; teren(b, i, 'n'); j.pomogl = (j.pomogl || 0) + 1; zd({ t: 'budowa', i, tx: 'przęsło' }); return true; } },
    napraw: { n: 'Napraw', ik: '🔧', pa: () => 5, czy: (b, j) => j.kiero && blisko(b, j, 1, q => akt(q) && q.s === 0 && q.pojazd && q.hp < q.maxhp).length > 0, cele: (b, j) => blisko(b, j, 1, q => akt(q) && q.s === 0 && q.pojazd && q.hp < q.maxhp).map(q => q.i), zrob: (k, b, j, i) => { const q = kto(b, i); q.hp = Math.min(q.maxhp, q.hp + 4); j.pomogl = (j.pomogl || 0) + 1; zd({ t: 'napis', id: q.id, tx: '+4' }); return true; } },
    zgas: { n: 'Zgaś lampę', ik: '💡', pa: () => 3, czy: (b, j) => b.sw && !j.pojazd && j.bron && b.sw.some(s => odl(b, s, j.i) <= 1), cele: null, zrob: (k, b, j) => { const s = b.sw.find(q => odl(b, q, j.i) <= 1); b.sw = b.sw.filter(q => q !== s); if (b.o[s] && b.o[s].t === 'lampa') delete b.o[s]; zd({ t: 'budowa', i: s, tx: 'ciemno' }); return true; } },
    przekonaj: { n: 'Przekonaj', ik: '🗣', pa: () => 5, czy: b => b.sc === 'srodek', cele: (b, j) => (j.mowil === b.runda ? [] : b.j).filter(q => akt(q) && (q.s === 1 || q.s === 3) && odl(b, q.i, j.i) <= 2 && zaslona(b, q.i, j.i) < 2).map(q => q.i), zrob: (k, b, j, i) => { j.mowil = b.runda; const c = kto(b, i), p = szansaRozmowy(b, j, c), rz = rzut(k, 1, 100), ok = rz <= p; zd({ t: 'chwyt', id: j.id, c: c.id, p, rz, ok, slowa: 1 }); if (ok) { c.stan = 'uciekl'; b.stat.przekonani++; j.pomogl = (j.pomogl || 0) + 1; for (const q of b.j) if (akt(q) && q.s === c.s && odl(b, q.i, c.i) <= 4) q.duch -= 4; } else c.duch -= 9; return true; } },
    powietrze: { n: 'W powietrze', ik: '☝️', pa: () => 3, czy: (b, j) => ['srodek', 'kopalnia'].includes(b.sc) && j.bron && !BRON[j.bron].luk, cele: null, mozna: (b, j) => (j.mag > 0 ? '' : 'Pusty magazynek'), zrob: (k, b, j) => { j.mag--; j.glosny = b.runda; zd({ t: 'huk', id: j.id }); for (const q of b.j) if (akt(q) && !swoi(0, q.s) && q.s !== 2 && !q.pojazd && odl(b, q.i, j.i) <= 4) { dodajOgien(q, 26); q.duch -= 8; } return true; } }
  };
  function szansaObezw(b, j, c) { const tyl = odTylu(b, j.i, c); if (c.spok && (tyl || rozn(c.kier, kierunek(b, c.i, j.i)) >= 2)) return 100; return ogr(40 + (tyl ? 35 : 0) + (c.ogien >= M.kladzie ? 35 : c.ogien >= M.dusi ? 18 : 0) + (c.duch < 40 ? 20 : 0) + (j.cichy ? 10 : 0) - (c.oficer ? 15 : 0) - (c.pojazd && !tyl ? 15 : 0), 5, 95); }
  const szansaRozmowy = (b, j, c) => ogr(Math.round(56 - c.duch * 0.6 + (c.ogien >= M.dusi ? 15 : 0) + (j.gad ? 12 : 0) + (j.lecz ? 8 : 0) + (j.dow ? 8 : 0) + (b.f.zaufanie || 0)), 10, 95);
  function wJeniec(k, b, c, j) { if (c.pojazd) { c.stan = 'martwy'; b.o[c.i] = { t: 'wrak' }; b.ver++; } else { c.stan = 'jeniec'; b.stat.jency++; } b.stat.wrogowie++; zd({ t: 'jeniec', id: c.id }); if (j) { j.pojmal = (j.pojmal || 0) + 1; } for (const q of b.j) if (akt(q) && q.s === c.s && !q.pojazd && !q.spok && (odl(b, q.i, c.i) <= 5 || (c.oficer && q.odd === c.odd))) q.duch -= c.oficer ? 28 : 9; if (S(b).upadl) S(b).upadl(k, b, c, j); }
  const wolneObok = (b, i, j) => { const w = wokol(b, i, 2).filter(q => q !== i && T[b.t[q]][j && j.pojazd ? 'p' : 'k'] && !kto(b, q) && !(b.o[q] && b.o[q].t === 'wrak')).sort((x, y) => odl(b, x, i) - odl(b, y, i) || x - y); return w.length ? w[0] : -1; };
  function teren(b, i, z) { b.t = b.t.slice(0, i) + z + b.t.slice(i + 1); b.ver++; }

  const dostep = (b, j) => (!j || !akt(j) ? 'Nie teraz' : j.s !== 0 && !(j.s === 2 && j.znany) ? 'To nie nasz człowiek' : b.faza !== 'gra' ? 'Bitwa się jeszcze nie zaczęła' : '');
  // Ruchy możliwe dla jednostki: [{ id, n, ik, pa, ile, cele: pola | null, blad }]
  function mozliwe(k, id) {
    const b = k.g.b; if (!b || k.g.etap !== 'bitwa') return []; const j = jed(b, id); if (dostep(b, j)) return []; const w = [];
    for (const c in CZYNY) { const C = CZYNY[c]; if (j.s === 2 || (j.pojazd && !j.bron) || !C.czy(b, j)) continue; const pa = C.pa(b, j), cele = C.cele ? C.cele(b, j) : null; let blad = C.mozna ? C.mozna(b, j) : ''; if (!blad && j.pa < pa) blad = 'Za mało PA'; if (!blad && cele && !cele.length) blad = c === 'strzal' || c === 'mierz' ? (j.mag < 1 ? 'Pusty magazynek' : 'Brak celu w zasięgu') : (c === 'rozkaz' && j.rozk === b.runda) || (c === 'przekonaj' && j.mowil === b.runda) ? 'Raz na turę' : 'Brak celu'; w.push({ id: c, n: C.n, ik: C.ik, pa, ile: C.ile ? C.ile(j) : undefined, cele, blad }); }
    return w;
  }
  const ruchOk = k => { ZD = []; BIT = k.g.b; if (k.wynik) return 'Bitwa skończona'; return k.g.etap !== 'bitwa' ? 'Nie teraz' : ''; };
  const wynikRuchu = (k, x) => { if (!k.wynik && k.g.b && k.g.etap === 'bitwa') sprawdzKoniec(k); return Object.assign({ ok: true, zd: ZD }, x); };
  const nie = blad => ({ ok: false, blad, zd: [] });
  function ruch(k, id, i) {
    const b = k.g.b, z = ruchOk(k); if (z) return nie(z); const j = jed(b, id), d = dostep(b, j); if (d) return nie(d); const R = zasieg(b, j); if (!(R.k[i] <= j.pa) || !R.l.includes(i)) return nie('Za daleko');
    const los0 = k.los, kop = { id, i: j.i, pa: j.pa, kier: j.kier, ruszyl: j.ruszyl || 0, czuwa: j.czuwa || 0, niesie: j.niesie || 0 }, stop = idz(k, b, j, sciezka(R, i, j.i)); if (akt(j)) skieruj(b, j);
    b.cof = !stop && akt(j) && k.los === los0 && ZD.every(x => x.t === 'krok') ? kop : null; return wynikRuchu(k, { stop });
  }
  const skieruj = (b, j) => { if (j.pojazd || !j.bron) return; const Z = znani(b, j.s); if (Z.length) { Z.sort((x, y) => odl(b, x.i, j.i) - odl(b, y.i, j.i) || x.id - y.id); j.kier = kierunek(b, j.i, Z[0].i); } };
  // Co czeka na polu h, gdyby tam pójść: { koszt, reszta, oslona, widza: [id przeciwników, którzy mają tam strzał] }
  function poleInfo(k, id, h) { const b = k.g.b, j = jed(b, id), R = zasieg(b, j), D = T[b.t[h]]; return { koszt: h === j.i ? 0 : R.k[h], reszta: j.pa - (h === j.i ? 0 : R.k[h]), dojdzie: h === j.i || R.l.includes(h), oslona: oslona(b, h), teren: D.n, wys: D.h, droga: h === j.i ? [] : sciezka(R, h, j.i), widza: znani(b, 0).filter(c => c.bron && !c.spok && szansa(b, c, c.i, j, h, { przod: 1 }) > 0).map(c => c.id) }; }
  function cofnij(k) { const b = k.g.b, z = ruchOk(k); if (z) return nie(z); const c = b.cof, j = c && jed(b, c.id); if (!j) return nie('Tego ruchu nie da się cofnąć'); j.i = c.i; j.pa = c.pa; j.kier = c.kier; j.ruszyl = c.ruszyl; j.czuwa = c.czuwa; if (j.niesie) jed(b, j.niesie).i = j.i; b.cof = null; return { ok: true, zd: [] }; }
  function czyn(k, id, co, i) {
    const b = k.g.b, z = ruchOk(k); if (z) return nie(z); const j = jed(b, id), d = dostep(b, j); if (d) return nie(d); const m = mozliwe(k, id).find(x => x.id === co); if (!m) return nie('Tego tu nie da się zrobić'); if (m.blad) return nie(m.blad); if (m.cele && !m.cele.includes(i)) return nie('Zły cel');
    const pa = m.pa; j.pa -= pa; if (co === 'czuwaj') j.pa += pa; b.cof = null; if (!CZYNY[co].zrob(k, b, j, i)) { j.pa += pa; return nie('Nie da się'); } if (co === 'czuwaj') j.pa = 0; if (akt(j) && !['strzal', 'mierz', 'czuwaj', 'obezwl'].includes(co)) skieruj(b, j); return wynikRuchu(k);
  }
  // Zamiana miejsc przed bitwą i umocnienia z puli robocizny
  const UMOC = { worki: { n: 'Worki', ik: '🧱', c: 1, op: 'osłona +25' }, drut: { n: 'Drut', ik: '➰', c: 1, op: 'wejście +4 PA' }, mina: { n: 'Mina', ik: '💣', c: 2, op: 'wybuch 4–7' } };
  function ustaw(k, id, i) { const b = k.g.b; if (ruchOk(k) || b.faza !== 'ustaw') return nie('Nie teraz'); const j = jed(b, id); if (!j || !(b.start || []).includes(i)) return nie('Poza strefą startu'); if (j.pojazd || j.stan !== 'ok') return nie('Ten stoi, gdzie stoi'); const q = kto(b, i); if (q && (q.pojazd || q.s !== 0)) return nie('Zajęte'); if (q) q.i = j.i; j.i = i; return { ok: true, zd: [] }; }
  function umocnij(k, co, i) {
    const b = k.g.b; if (ruchOk(k) || b.faza !== 'ustaw') return nie('Nie teraz'); if (!(b.umoc || []).includes(i)) return nie('Poza terenem budowy'); const o = b.o[i];
    if (co === 'usun' || (o && o.wlasne && o.t === co)) { if (!o || !o.wlasne) return nie('Nic tu nie ma'); b.robota += UMOC[o.t].c; delete b.o[i]; return { ok: true, zd: [] }; }
    const U = UMOC[co]; if (!U) return nie('Nie ma takiej budowli'); if (o) return nie('Zajęte'); if (b.robota < U.c) return nie('Brak robocizny'); if (!T[b.t[i]].k || 'f#b'.includes(b.t[i])) return nie('Tu się nie da'); if (co === 'mina' && kto(b, i)) return nie('Ktoś tu stoi'); b.robota -= U.c; b.o[i] = { t: co, wlasne: 1 }; if (co === 'mina') { b.o[i].znana = 1; b.o[i].nasza = 1; } return { ok: true, zd: [] };
  }
  function doBoju(k) { const b = k.g.b; if (ruchOk(k) || b.faza !== 'ustaw') return nie('Nie teraz'); b.faza = 'gra'; for (const j of b.j) { nowaTura(k, b, j); if (j.s === 0) skieruj(b, j); } if (S(b).poczatek) S(b).poczatek(k, b); return { ok: true, zd: ZD }; }

  function nowaTura(k, b, j) {
    if (!akt(j)) return; j.czuwa = 0; j.ruszyl = 0; const og = j.ogien; j.pa = j.maxpa; if (j.pojazd && j.s === 0 && j.maxpa && b.j.some(q => akt(q) && q.kiero && odl(b, q.i, j.i) <= 2)) j.pa += 2;
    if (og >= M.kladzie) j.pa -= 5; else if (og >= M.dusi) j.pa -= 3; if (j.duch < M.duchLamie && j.os) { j.pa -= 4; j.panika = 1; zd({ t: 'napis', id: j.id, tx: 'panika' }); } else j.panika = 0; j.pa = Math.max(j.maxpa ? 2 : 0, j.pa);
    j.ogien = Math.round(og * M.ogienZostaje); if (j.ogien < 8) j.ogien = 0; const g = b.j.some(q => q !== j && akt(q) && swoi(q.s, j.s) && ((q.gad && odl(b, q.i, j.i) <= 2) || ((q.dow || q.oficer) && odl(b, q.i, j.i) <= 4))); j.duch = Math.min(j.duch0, j.duch + (j.s === 0 ? M.duchWraca : 5) + (g ? 8 : 0));
  }
  // Koniec tury gracza: sojusznicy, trzecia strona, przeciwnik, potem koniec rundy
  function koniec(k) {
    const z = ruchOk(k), b = k.g.b; if (z) return nie(z); if (b.faza !== 'gra') return nie('Najpierw ustaw ludzi'); b.cof = null;
    for (const s of [4, 3, 1]) { if (k.wynik || k.g.etap !== 'bitwa') break; if (!b.j.some(j => j.s === s && akt(j)) && s !== 1) continue; zd({ t: 'strona', s }); if (s === 1) spadaja(k, b); turaStrony(k, b, s); }
    if (sprawdzKoniec(k)) return { ok: true, zd: ZD };
    for (const j of b.j) if (j.stan === 'ranny') { j.krew--; if (j.krew <= 0) { j.stan = 'martwy'; for (const q of b.j) { if (q.niesie === j.id) q.niesie = 0; if (akt(q) && q.s === 0 && q.lubi && q.lubi.includes(j.os)) q.duch -= 15; } zd({ t: 'smierc', id: j.id }); if (j.os) radio(b, 'Radio', `${j.n} już nie odpowiada.`); } else zd({ t: 'krew', id: j.id, ile: j.krew }); }
    for (const i in b.dym) if (b.dym[i] <= b.runda) { delete b.dym[i]; b.ver++; }
    if (S(b).runda) S(b).runda(k, b); if (sprawdzKoniec(k)) return { ok: true, zd: ZD }; b.runda++; for (const j of b.j) if (j.s === 0 || j.s === 2) nowaTura(k, b, j); if (S(b).swit) S(b).swit(k, b); zd({ t: 'runda', r: b.runda }); sprawdzKoniec(k); return { ok: true, zd: ZD };
  }
  function spadaja(k, b) { const L2 = b.znaki; b.znaki = []; for (const z of L2) { const i = KG.szansa(k, 0.7) ? z.i : wybierz(k, sasiedzi(b, z.i)); zd({ t: 'rzut', i, luk: 1, id: z.id }); wybuch(k, b, i, { d0: [3, 6], d1: [1, 3], ogien: 45 }); } }
  function sprawdzKoniec(k) {
    if (k.wynik || k.g.etap !== 'bitwa') return true; const b = k.g.b, w = S(b).koniec(k, b); if (!w && !b.j.some(j => akt(j) && j.s === 0 && j.os)) { if (!(S(b).pusto && S(b).pusto(k, b))) { przegrana(k, 'Nikt z ekipy nie jest w stanie dalej walczyć.'); return true; } } if (!w) return false;
    if (w.ok) poBitwie(k, w.t); else przegrana(k, w.t); return true;
  }

  // ==== 6. Komputer: wspólny rozum dla przeciwnika, sojuszników i bota ====================================================================================
  // Pamięć strony: gdzie ostatnio widziano kogo
  function pamietaj(b, s) { const P = b.pam[s] = b.pam[s] || {}; for (const c of znani(b, s)) P[c.id] = c.i; for (const id in P) { const c = jed(b, +id); if (!c || !akt(c) || (P[id] !== c.i && b.j.some(j => akt(j) && swoi(j.s, s) && widzi(b, j, P[id])))) delete P[id]; } return P; }
  const sr = O => (O[0] + O[1]) / 2;
  const wagaCelu = (b, j, c) => (c.waga || TYPY[c.typ] && TYPY[c.typ].waga || 1) * (c.niesie ? 1.15 : 1) * (c.oficer ? 1.25 : 1);
  // Wartość strzelania z pola h przy r punktach akcji: { v, c }
  function wartoscOgnia(b, j, h, r, Z) {
    const w = BRON[j.bron]; let naj = { v: 0, c: null }; if (!w || w.luk || j.niesie) return naj; let mag = j.mag, rr = r; if (!mag) { if (!j.zap || r < 3) return naj; mag = j.magmax; rr -= 3; } const n = Math.min(Math.floor(rr / w.pa), mag); if (n < 1) return naj;
    for (const c of Z) { const p = szansa(b, j, h, c, c.i); if (p < 14) continue; const e = n * p / 100 * sr(obr(b, j, c, odTylu(b, h, c))), v = Math.min(1.15, e / Math.max(1, c.hp)) * wagaCelu(b, j, c) + (c.bezbronny ? 0 : Math.min(0.45, n * w.ogien / 260) * (c.ogien < M.kladzie ? 1 : 0.3)); if (v > naj.v) naj = { v, c }; }
    return naj;
  }
  function zagrozenie(b, j, h, Z) { let s = 0; for (const c of Z) { if (!c.bron || c.spok || c.spi) continue; const w = BRON[c.bron]; if (w.luk) continue; const p = szansa(b, c, c.i, j, h, { przod: 1 }); if (p > 0) s += p / 100 * sr(w.obr) * (c.ogien >= M.kladzie ? 0.7 : 1.7) / Math.max(2, j.hp); } return s; }
  // Najlepsze pole. P: { cele: [pola], wC, wA, wS, kara(i), min } – wC: jak bardzo ciągnie do celu, wS: strach, wA: chęć strzelania
  function plan(b, j, P, Z) {
    const R = zasieg(b, j), D = P.cele && P.cele.length ? dojazd(b, P.cele, j, P.karaDrogi) : null; let naj = null;
    for (const h of [j.i].concat(R.l)) {
      const c = R.k[h], a = wartoscOgnia(b, j, h, j.pa - c, Z), g = zagrozenie(b, j, h, Z), o = b.t[h], q = D ? Math.min(D[h], 60) : 0;
      let v = (P.wA || 1) * a.v - (P.wS === undefined ? 0.6 : P.wS) * Math.min(g, 2.2) - (P.wC || 0) * q / 10 + oslona(b, h) * 0.0022 + T[o].h * 0.05 - c * 0.004; if (b.t[h] === 'f') v -= 0.1; if (P.kara) v -= P.kara(h);
      for (const z of b.znaki) if (j.s === 0 && odl(b, z.i, h) <= 1) v -= 0.7; if (!naj || v > naj.v + 1e-9) naj = { v, h, c, cel: a.c, g };
    }
    naj.R = R; return naj;
  }
  // Ruch i czyn: gracz (bot) używa tych samych funkcji co ekran
  function jedz(k, b, j, i, R) { if (j.s === 0 || j.s === 2) { const w = ruch(k, j.id, i); return w.ok ? w.stop || '' : 'nie'; } const st = idz(k, b, j, sciezka(R || zasieg(b, j), i, j.i)); if (akt(j)) skieruj(b, j); return st || ''; }
  function zrob(k, b, j, co, i) { if (j.s === 0) return czyn(k, j.id, co, i).ok; const C = CZYNY[co], pa = C.pa(b, j); if (j.pa < pa || !C.czy(b, j) || (C.cele && !C.cele(b, j).includes(i)) || (C.mozna && C.mozna(b, j))) return false; j.pa = co === 'czuwaj' ? 0 : j.pa - pa; return !!C.zrob(k, b, j, i); }
  const trwa = k => !k.wynik && k.g.etap === 'bitwa';
  function rzucGranat(k, b, j, Z, prog = 0.75) {
    if (!(j.gr > 0) || j.pa < 4) return false; let naj = null; for (const i of CZYNY.granat.cele(b, j)) { let v = 0; for (const q of wokol(b, i, 1)) { const c = b.j.find(x => x.i === q && akt(x)); if (!c) continue; const e = (q === i ? 5 : 2.5) - (pancerz(b, c, false) >= 3 ? 2 : c.panc || 0); if (Z.includes(c)) v += Math.min(1, e / c.hp) * wagaCelu(b, j, c) + 0.15 + oslona(b, c.i) * 0.004; else if (swoi(c.s, j.s) || (c.s === 2 && j.s === 0) || b.sc === 'srodek') v -= 1.4; } if (v > prog && (!naj || v > naj.v)) naj = { v, i }; }
    return naj ? zrob(k, b, j, 'granat', naj.i) : false;
  }
  function dzialaj(k, b, j, P) {
    for (let n = 0; n < 9 && trwa(k) && akt(j); n++) {
      if (j.bron && !BRON[j.bron].luk && j.mag < 1 && j.zap > 0 && j.pa >= 3) { zrob(k, b, j, 'laduj'); continue; }
      const Z = znani(b, j.s).filter(c => !P.oszczedz || !P.oszczedz(c)); if (rzucGranat(k, b, j, Z)) continue; if ((j.s === 0 || j.s === 4) && j.bron && !BRON[j.bron].luk && Z.some(c => odl(b, c.i, j.i) === 1 && CZYNY.obezwl.czy(b, j) && CZYNY.obezwl.cele(b, j).includes(c.i) && szansaObezw(b, j, c) >= (P.chwyt || 78))) { const c = Z.find(q => odl(b, q.i, j.i) === 1 && CZYNY.obezwl.cele(b, j).includes(q.i) && szansaObezw(b, j, q) >= (P.chwyt || 78)); if (zrob(k, b, j, 'obezwl', c.i)) continue; }
      const N = plan(b, j, P, Z); if (N.h !== j.i) { const st = jedz(k, b, j, N.h, N.R); if (st === 'nie') break; if (st) continue; if (!akt(j) || !trwa(k)) return; }
      const a = wartoscOgnia(b, j, j.i, j.pa, Z.filter(akt)); if (a.c) { const w = BRON[j.bron], p = szansa(b, j, j.i, a.c, a.c.i); if (j.s === 0 && p < 60 && j.pa >= w.pa + kosztMierz && j.pa < 2 * w.pa && CZYNY.mierz.czy(b, j)) { if (zrob(k, b, j, 'mierz', a.c.i)) continue; } if (zrob(k, b, j, 'strzal', a.c.i)) continue; }
      break;
    }
    if (!trwa(k) || !akt(j) || !j.bron || BRON[j.bron].luk || j.niesie) return; if (j.mag <= j.magmax / 2 && j.zap > 0 && j.pa >= 3) zrob(k, b, j, 'laduj'); if (j.pa >= 4 && j.mag > 0 && j.ogien < M.kladzie) { const x = P.patrz !== undefined && P.patrz !== j.i ? P.patrz : najblizszyZnany(b, j); const kier = x === null || x === undefined || x === j.i ? j.kier : kierunek(b, j.i, x), i = geo(b).sas[j.i][kier]; if (i >= 0) zrob(k, b, j, 'czuwaj', i); }
  }
  function najblizszyZnany(b, j) { const P = b.pam[j.s === 4 ? 0 : j.s] || {}; let n = null, d = 99; for (const id in P) { const q = odl(b, P[id], j.i); if (q < d) { d = q; n = P[id]; } } return n; }

  const KOLEJ = { moz: 0, wsparcie: 1, taran: 2, atak: 3, szturm: 4 };
  function turaStrony(k, b, s) {
    pamietaj(b, s === 4 ? 0 : s); if (s === 4) pamietaj(b, 4); const J = b.j.filter(j => j.s === s && akt(j)); for (const j of J) nowaTura(k, b, j);
    if (s === 1 && b.f.cicho && !b.f.alarm) { straz(k, b); if (!b.f.alarm) return; }
    J.sort((x, y) => (KOLEJ[x.rola] === undefined ? 3 : KOLEJ[x.rola]) - (KOLEJ[y.rola] === undefined ? 3 : KOLEJ[y.rola]) || x.id - y.id);
    for (const j of J) { if (!trwa(k)) return; if (akt(j)) mysl(k, b, j); }
  }
  function mysl(k, b, j) {
    const Z = znani(b, j.s); if (j.stoi) return;
    if (j.spi) { const bl = Z.some(c => odl(b, c.i, j.i) <= (j.prog || 5) && widzi(b, j, c.i, c)) || b.j.some(q => q !== j && q.s === j.s && q.odd === j.odd && akt(q) && !q.spi) || j.hp < j.maxhp; if (!bl) return; j.spi = 0; zd({ t: 'zauwaz', id: j.id }); }
    if (!j.pojazd && (j.duch < M.duchLamie || j.ucieka)) { if (j.duch >= 42) j.ucieka = 0; else { const wr = b.j.filter(c => akt(c) && wrog(b, j.s, c.s) && !c.bezbronny && odl(b, c.i, j.i) <= 3); if (wr.length && (wr.length > 1 || odl(b, wr[0].i, j.i) <= 2 || j.ogien >= M.dusi)) { wJeniec(k, b, j, null); return; } j.ucieka = 1; uciekaj(k, b, j, Z); return; } }
    if (j.rola === 'taran' || j.bezbronny) { const P = S(b).plan(k, b, j); if (P && P.cele) { const R = zasieg(b, j), D = dojazd(b, P.cele, j); let n = j.i; for (const h of R.l) if (D[h] < D[n] - 1e-9) n = h; if (n !== j.i) jedz(k, b, j, n, R); } return; }
    if (j.bron === 'mozdzierz') { const w = Object.entries(b.pam[j.s] || {}).filter(([id, i]) => jed(b, +id) && odl(b, i, j.i) >= 3 && odl(b, i, j.i) <= 10 && !jed(b, +id).pojazd).map(([id, i]) => [i, 1 + (oslona(b, i) > 20 ? 1.5 : 0) + b.j.filter(q => akt(q) && q.s === 0 && odl(b, q.i, i) === 1).length]); if (j.mag > 0 && w.length) { j.mag--; b.znaki.push({ i: KG.zWag(k, w), id: j.id }); zd({ t: 'znak', i: b.znaki[b.znaki.length - 1].i, id: j.id }); return; } }
    const P = Object.assign({ wA: 1, wS: 0.5, wC: 0.3 }, S(b).plan ? S(b).plan(k, b, j) : null); if (j.rola === 'szturm') { P.wS *= 0.7; P.wC *= 1.3; } if (j.rola === 'wsparcie') P.wS *= 1.2; if (j.flanka && !P.sztywno && Z.length) { const c = Z.filter(q => !q.pojazd).sort((x, y) => odl(b, x.i, j.i) - odl(b, y.i, j.i) || x.id - y.id)[0]; if (c) { const w = wokol(b, c.i, 3).filter(i => odl(b, i, c.i) >= 2 && T[b.t[i]].k && rozn(c.kier, kierunek(b, c.i, i)) >= 2); if (w.length) { P.cele = w; P.wC = 0.3; } } }
    if (!P.cele) { const n = najblizszyZnany(b, j); if (n !== null) P.cele = [n]; } dzialaj(k, b, j, P);
  }
  function uciekaj(k, b, j) { const G = geo(b), br = []; for (let i = 0; i < G.N; i++) if (G.sas[i].includes(-1) && (S(b).ucieczka ? S(b).ucieczka(b, i) : i % b.W >= b.W - 1 || i % b.W === 0 || i < b.W || i >= G.N - b.W)) br.push(i); if (br.includes(j.i)) { j.stan = 'uciekl'; b.stat.wrogowie++; zd({ t: 'ucieka', id: j.id }); return; } const R = zasieg(b, j), D = dojazd(b, br, j); let n = j.i; for (const h of R.l) if (D[h] < D[n]) n = h; if (n !== j.i) idz(k, b, j, sciezka(R, n, j.i)); if (akt(j) && br.includes(j.i)) { j.stan = 'uciekl'; b.stat.wrogowie++; zd({ t: 'ucieka', id: j.id }); } }
  // Nocni strażnicy, dopóki nie ma alarmu: chodzą swoją trasą; kto coś zauważył w poprzedniej turze, podnosi alarm
  function straz(k, b) {
    for (const j of b.j) if (akt(j) && j.s === 1 && j.czujny) { radio(b, 'Strażnik', wybierz(k, ['Hej! Kto tam?', 'Stój! Alarm!', 'Mamy gości!'])); alarm(k, b); return; }
    for (const j of b.j) {
      if (!akt(j) || j.s !== 1) continue; const patrz = () => { for (const c of b.j) if (akt(c) && (swoi(0, c.s) || c.s === 2) && widziStraznik(b, j, c)) { zauwaz(k, b, j, c.i); return true; } return false; }; if (patrz()) continue;
      if (j.trasa && j.trasa.length > 1) { let pa = 5; while (pa > 0) { const cel = j.trasa[j.nt % j.trasa.length]; if (j.i === cel) { j.nt = (j.nt + 1) % j.trasa.length; continue; } const D = dojazd(b, [cel], j), n = sasiedzi(b, j.i).filter(i => !kto(b, i) && D[i] < D[j.i]).sort((x, y) => D[x] - D[y] || x - y)[0]; if (n === undefined) break; j.kier = kierunek(b, j.i, n); j.i = n; pa -= T[b.t[n]].k; zd({ t: 'krok', id: j.id, i: n, kier: j.kier }); if (patrz()) break; } } else if (j.obraca) { j.kier = (j.kier + (j.obraca > 0 ? 1 : 5)) % 6; zd({ t: 'obrot', id: j.id, kier: j.kier }); patrz(); }
    }
  }
  function stozki(b) { const w = {}; if (!b.f.cicho || b.f.alarm) return w; for (const j of b.j) if (akt(j) && j.s === 1 && (widoczny(b, 0, j) || b.f.plan)) for (const i of wokol(b, j.i, 6)) if (T[b.t[i]].k && widziStraznik(b, j, { i, s: 0 }, i)) w[i] = 1; return w; }

  // ==== 7. Scenariusze ==================================================================================================================================
  const MAPY = {
    konwoj: ['.ll..www..ll..hw', '..l.wwh.....l.ww', '....k.....k...k.', '..bb..=====....l', '..b...=.k..==..l', '=====.=.....====', '..k.===..ww.....', 'l......kwhw.k...', 'll..s....ww...bb', '.l.ss.k.....k..b', '....s....ll.....'],
    studnia: ['..l.....k...ll.', '.ll..k........l', '.k....sw.k.....', '.....wwww...k..', '==..wwhww....k.', '.===wwwwww=====', '....wwwsw.=....', '.k.b.www..=..l.', 'll....k...=.ll.', '.l..k....=...l.', '....k....=k....'],
    lotnisko: ['..k....l...k..ll', '.....k.......k..', 'pppppppppppppppp', '..k...m.....k...', '...bb...bb...=bb', '================', '..bb....bb...bb.', '.k...m......k...', 'pppppppppppppppp', '....k....m....k.', 'll....k.....l...'],
    dolina: ['ss.k...~..ll.k..', 's......~...l....', '..k..l.f..k..bb.', 'bb.....~....k.b.', 'b====..~....===.', '...====#======.b', 'bb......~...===b', '.s...k..~..l..=.', 's...ll..f.....bb', 's..l...~..k..lb.', 'ss...k.~.....ll.'],
    wawoz: ['xxxxxxx..kxxxxxx', 'xxxsl.....lhxxxx', 'xxh..k..s..hhxxx', 'xhw.....l...wwxx', 'xw...l....k...wx', '.....k..ss....k.', '=====.====..====', '....===..====...', 'x..k....k....wxx', 'xh...s.....l.whx', 'xxw..ff~..k..hxx', 'xxxl.f~ff..sxxxx', 'xxxxx.ff..xxxxxx'],
    most: ['..l..k.~~..ll...', '.....l.~~...l.k.', '.k.....~~.......', '..ll..k~~.k..ss.', '....w..~~...ww..', 'bb..w..~~...hw..', '=======##=======', '.b...k.~~..m..bb', '...k...~~..m...b', '.ll....~~.....k.', '..l..k.~~..k....', 'k......ff.....ll', '..k..l.ff..k.ll.'],
    noc: ['cccccccccccccccc', 'cbbc.bbbc.bbcbbc', 'cbbc.b.bc.bbcbbc', 'c..cccccccccccc.', 'cccccccccccccccc', 'cbbbc.mm.cbb.cbc', 'cb.bc.ll.cbb.cbc', 'c.bbc.lm.c...cbc', 'cccccccccccccccc', 'cbbcbb.cbbbc.bbc', 'cbbcb..cb.bc.bbc', 'c..cbb.cb.bc...c', 'cccccccccccccccc'],
    ulica: ['.bb.cc.bb.cc.bb', '.bb.cc.bb.cc.bb', '....cc....cc...', 'ccccccccccccccc', '.bb..c.bb.c.bb.', '.bbm.cbbbc.mbb.', '.....c...c.....', 'ccccccccccccccc', '.bb.cc.bb.cc.b.', '.bb.cc.bb.cc.bb', '....cc....cc...'],
    magazyn: ['..k....l....k...', '.mmmm.mmmmmm.mm.', '.m............m.', '.m.bb..s..bbb.m.', '...bb.....bbb.m.', '.m....ss......m.', '================', '.m..s....ss...m.', '.m.bbb......bb..', '.m.bbb..s...bb..', '.m............m.', '.mmm.mmmm.mmmmm.', '....k.....l..k..']
  };
  const POGODA = { slonce: { n: 'Słońce', ik: '☀️' }, mgla: { n: 'Mgła', ik: '🌫️', op: 'widać na 6 pól' }, deszcz: { n: 'Deszcz', ik: '🌧️', op: '−5 celności' }, noc: { n: 'Noc', ik: '🌙', op: 'widać na 4 pola' } };

  const wejscia = (b, l) => l.map(([c, r]) => pole(b, c, r));
  // Nowa jednostka
  function nowaJ(k, b, s, typ, i, o = {}) {
    const D = TYPY[typ], n = KG.POZIOMY[k.poz].nr, w = D.bron && BRON[D.bron], zly = s === 1 || s === 3, hp = D.hp + (zly && !D.pojazd ? M.zdrowieWroga[n] : 0);
    const j = { id: b.nast++, s, typ, n: D.n, i, kier: s === 0 || s === 2 ? 0 : 3, stan: 'ok', hp, maxhp: hp, pa: 0, maxpa: D.pa === undefined ? M.pa : D.pa, cel: D.cel + (zly ? M.celWroga[n] : 0), bron: D.bron, mag: w ? w.mag : 0, magmax: w ? w.mag : 0, zap: w ? w.zap : 0, panc: D.panc || 0, ogien: 0, duch: D.duch, duch0: D.duch, rola: D.rola || 'atak', odp: 1, kier0: 0 };
    for (const q of ['pojazd', 'paka', 'gr', 'oficer', 'bezbronny', 'stoi', 'leg']) if (D[q]) j[q] = D[q]; if (o.i !== undefined) delete o.i; Object.assign(j, o); b.j.push(j); return j;
  }
  function jOsoba(k, b, id, i) {
    const z = zolnierz(k.g, id), w = BRON[z.bron], j = nowaJ(k, b, 0, 'ochotnik', i);
    Object.assign(j, { typ: 'nasz', os: id, n: z.n, ks: z.ks, hp: z.hp, maxhp: z.hp, maxpa: z.pa, cel: z.cel, bron: z.bron, mag: z.mag, magmax: z.mag, zap: z.zap, panc: z.panc, odp: z.odp, duch: Math.min(100, z.duch + (b.duch || 0)), duch0: Math.min(100, z.duch + (b.duch || 0)), wzrok: z.wzrok, krewd: z.krew, rola: w.ciezka || w.luk ? 'wsparcie' : 'atak', lubi: para(PRZYJAZNIE, id), nielubi: para(WASNIE, id) });
    for (const q of ['nocny', 'gr', 'grz', 'dymy', 'lad', 'wor', 'fl', 'czuj', 'uskok', 'cichy', 'dow', 'zw', 'lecz', 'pierwsza', 'sap', 'kiero', 'tragarz', 'gad', 'tlumik', 'nalegion']) if (z[q]) j[q] = z[q]; return j;
  }
  const wolne = (b, i, poj) => i >= 0 && T[b.t[i]][poj ? 'p' : 'k'] > 0 && !b.j.some(j => (akt(j) || j.stan === 'czeka') && j.i === i) && !(b.o[i] && ['wrak', 'zapora', 'mina'].includes(b.o[i].t));
  // Grupa jednostek wokół pola: najpierw miejsca z osłoną
  function grupa(k, b, s, typy, i, o = {}) { const odd = o.odd === undefined ? b.nast : o.odd; return typy.map(t => { const poj = TYPY[t].pojazd, w = wokol(b, i, 3).filter(q => wolne(b, q, poj)).sort((x, y) => (odl(b, x, i) - oslona(b, x) / 25) - (odl(b, y, i) - oslona(b, y) / 25) || x - y); return w.length ? nowaJ(k, b, s, t, w[0], Object.assign({ odd }, o)) : null; }).filter(Boolean); }
  // Losowy skład: n sztuk z wag, najwyżej tyle wyjątkowych, ile podano w max
  function losujSklad(k, n, wagi, max = {}) { const w = [], ile = {}; let str = 0; while (w.length < n && str++ < 200) { const t = KG.zWag(k, wagi); if (max[t] !== undefined && (ile[t] || 0) >= max[t]) continue; ile[t] = (ile[t] || 0) + 1; w.push(t); } return w; }
  const podziel = (l, n) => { const w = Array.from({ length: n }, () => []); l.forEach((x, i) => w[i % n].push(x)); return w; };
  const postawEkipe = (k, b, sklad, pola) => { const w = pola.filter(i => wolne(b, i)); return sklad.map((id, n) => jOsoba(k, b, id, w[n])); };
  const nasi = b => b.j.filter(j => j.os && j.s === 0), akNasi = b => nasi(b).filter(akt), wrogowie = (b, s = 1) => b.j.filter(j => j.s === s && akt(j));
  const straty = b => nasi(b).filter(j => j.stan === 'martwy').length;
  // Dodatkowe zlecenia (jedno na bitwę): { t, zl, war(b) → 1 tak, 0 jeszcze nie, −1 przepadło }
  const DOD = {
    rzecz: { war: b => (b.dod.ok ? 1 : 0) }, jency: { war: b => (b.stat.jency >= b.dod.ile ? 1 : 0) }, czas: { war: b => (b.runda <= b.dod.r ? 1 : -1), kon: 1 }, bezran: { war: b => (nasi(b).some(j => j.upadl) ? -1 : 1), kon: 1 }, oszczedny: { war: b => (b.stat.strzaly[0] > b.dod.ile ? -1 : 1), kon: 1 }, oficer: { war: b => (b.dod.ok ? 1 : b.j.some(j => j.odd === b.dod.kogo && j.oficer && !akt(j)) ? -1 : 0) }
  };
  const celDod = b => { if (!b.dod) return []; const D = DOD[b.dod.typ], s = D.war(b), kon = D.kon && !b.koniec; return [{ t: b.dod.t, ok: s > 0 && !kon, dod: 1, zle: s < 0, tekst: s < 0 ? 'przepadło' : s > 0 && !kon ? '+' + KG.liczba(b.dod.zl) + ' $' : KG.liczba(b.dod.zl) + ' $', p: s > 0 ? 1 : 0 }]; };
  const celStrat = b => ({ t: 'Nikt z naszych nie ginie', ok: !!b && b.koniec > 0 && !straty(b), zle: !!b && straty(b) > 0, tekst: !b ? 'na złoto' : straty(b) ? 'poległych: ' + straty(b) : 'na złoto', p: b && !straty(b) ? 0.99 : 0, dod: 1 });

  function nowaBitwa(k, sc, sklad) {
    const g = k.g, D = SC[sc];
    for (let pr = 0; pr < 40; pr++) {
      const H = MAPY[D.mapa].length, W = MAPY[D.mapa][0].length, b = g.b = { sc, W, H, t: '', lustro: D.bezLustra ? 0 : KG.szansa(k, 0.5) ? 1 : 0, o: {}, dym: {}, ver: 1, runda: 1, max: lv(k, D.max), faza: 'ustaw', nast: 1, j: [], znaki: [], pam: {}, f: {}, stat: { nasi: 0, wrogowie: 0, jency: 0, cywile: 0, sojusznicy: 0, poszkodowani: 0, przekonani: 0, strzaly: [0, 0], trafienia: [0, 0] }, radio: [], cof: null, koniec: 0, start: [], umoc: [], robota: 0, pog: D.pogoda ? KG.zWag(k, D.pogoda) : 'slonce', noc: !!D.noc };
      if (b.noc) b.pog = 'noc'; const m = b.lustro ? MAPY[D.mapa].slice().reverse() : MAPY[D.mapa]; b.t = m.join('');
      const sz = D.szum === undefined ? 0.1 : D.szum; b.t = b.t.split('').map(z => { const r = los(k); return z === '.' && r < sz ? (r < sz * 0.45 ? 'k' : r < sz * 0.8 ? 'l' : 's') : z === 'l' && r < sz ? 'k' : z === 'k' && r < sz * 1.5 ? '.' : z; }).join('');
      if (g.f.duch) b.duch = g.f.duch; D.uloz(k, b, sklad); zwroc(b, b.j.filter(j => j.s !== 0)); if (!D.dobra || D.dobra(k, b)) break;
    }
    const b = g.b; b.ver++; g.etap = 'bitwa'; const Q = nasi(b); b.gl = (Q.find(j => j.dow) || Q[0]).ks; for (const [kt, t] of D.wstep(k, b)) { const id = GLOSY[kt], q = id && (Q.find(j => j.os === id) || Q[Q.length - 1]); b.radio.push({ kt: q ? q.ks : kt, t, r: 0 }); } ZD = []; return b;
  }
  const wezDod = (k, b, l) => { const d = wybierz(k, l.filter(Boolean)); if (d.typ === 'rzecz') { const i = d.i.find(q => T[b.t[q]].k && !b.o[q]) ; if (i === undefined) { return wezDod(k, b, l.filter(x => x !== d)); } b.o[i] = { t: 'rzecz', dod: 1, n: d.rz, ik: d.ik }; } const q = Object.assign({}, d); delete q.i; q.zl = KG.zaokr(q.zl / 50) * 50; b.dod = q; };
  // Fale: b.f.fale = [{ r, i, typy, opis }] – wejście o rundzie r z pola i
  // Ustawieni i nadchodzący patrzą na najbliższego przeciwnika (strażnicy nocni mają własne trasy)
  function zwroc(b, l) { if (b.f.cicho) return; for (const j of l) { if (!akt(j) || j.s === 2 || j.stoi) continue; const q = b.j.filter(x => akt(x) && wrog(b, j.s, x.s)).sort((x, y) => odl(b, x.i, j.i) - odl(b, y.i, j.i) || x.id - y.id)[0]; if (q) j.kier = kierunek(b, j.i, q.i); } }
  function wejdzFala(k, b, s = 1) { for (const f of b.f.fale || []) if (f.r === b.runda + 1 && !f.jest) { f.jest = 1; const G2 = grupa(k, b, f.s || s, f.typy, f.i, { odd: 100 + f.r * 10 + f.i % 10, rola0: 1 }); zwroc(b, G2); G2.forEach(j => { if (f.dom !== undefined) j.dom = f.dom; if (KG.szansa(k, 0.35) && !j.pojazd) j.flanka = 1; }); zd({ t: 'fala', i: f.i, ile: G2.length }); if (f.radio) radio(b, 'Zwiad', f.radio); } }

  // --- Pomoc dla bota: podejście do miejsca i wykonanie czynu ---
  function podejdz(k, b, j, cel, co, o = {}) {                                // cel – pole, przy którym (r=1) trzeba stanąć
    const probuj = () => { const m = mozliwe(k, j.id).find(x => x.id === co); return m && !m.blad && (!m.cele || m.cele.includes(cel)) ? czyn(k, j.id, co, m.cele ? cel : undefined).ok : false; };
    if (odl(b, j.i, cel) <= 1) return probuj(); const R = zasieg(b, j), D = dojazd(b, [cel], j, o.kara), Z = znani(b, 0); let n = null; const pa = CZYNY[co].pa(b, j);
    for (const h of [j.i].concat(R.l)) { const d = odl(b, h, cel), v = (d <= 1 ? (j.pa - R.k[h] >= pa ? 3 : 1.5) : 0) - Math.min(D[h], 60) / 10 - (o.wS === undefined ? 0.35 : o.wS) * Math.min(2, zagrozenie(b, j, h, Z)) + oslona(b, h) * 0.002 - (o.karaPola ? o.karaPola(h) : 0); if (!n || v > n.v + 1e-9) n = { v, h }; }
    if (n.h === j.i) return false; const st = jedz(k, b, j, n.h); if (st === 'nie' || !trwa(k) || !akt(j)) return true; if (odl(b, j.i, cel) <= 1) probuj(); return true;
  }
  function idzKu(k, b, j, cele, o = {}) { const N = plan(b, j, Object.assign({ cele, wC: 0.6, wA: 0, wS: 0.45 }, o), znani(b, 0)); if (N.h === j.i) return false; return jedz(k, b, j, N.h, N.R) !== 'nie'; }
  const najblizszy = (b, l, i, j) => { const D = dojazd(b, [i], j); return l.slice().sort((x, y) => D[x.i] - D[y.i] || x.id - y.id)[0]; };

  const SC = {};
  const S = b => SC[b.sc];
  const kwota = x => KG.liczba(x) + ' $';

  // --- 1. Konwój -----------------------------------------------------------------------------------------------------------------------------------------
  SC.konwoj = {
    n: 'Droga do kliniki', mapa: 'konwoj', max: [15, 14, 13, 12], pogoda: [['slonce', 5], ['deszcz', 2], ['mgla', 1]], ile: 5,
    uloz(k, b, sk) {
      const u = k.g.umowa.pora; b.pog = u === 'swit' ? 'mgla' : b.pog === 'mgla' ? 'slonce' : b.pog; b.f.dojazd = 0; b.f.wyjscie = wejscia(b, [[15, 4], [15, 5], [15, 6]]); b.f.trasa = [];
      const Cz = { pojazd: 1 }, D = dojazd(b, b.f.wyjscie, Cz); let i = pole(b, 0, 5); while (D[i] > 0 && b.f.trasa.length < 60) { b.f.trasa.push(i); i = sasiedzi(b, i).filter(q => T[b.t[q]].p).sort((x, y) => D[x] - D[y] || x - y)[0]; } b.f.trasa.push(i);
      [2, 1, 0].forEach((n, x) => nowaJ(k, b, 0, 'ciezarowka', b.f.trasa[n], { ks: ['Bielizna', 'Pościel', 'Ręczniki'][x], znany: 1 }));
      for (const n of tasuj(k, [6, 9, 12, 15]).slice(0, 2)) b.o[b.f.trasa[Math.min(n, b.f.trasa.length - 3)]] = { t: 'zapora' };
      b.start = wokol(b, pole(b, 2, 5), 3).filter(q => wolne(b, q) && q % b.W <= 4); postawEkipe(k, b, sk, b.start.slice().sort((x, y) => odl(b, x, pole(b, 4, 5)) - odl(b, y, pole(b, 4, 5)) || x - y));
      const m = tasuj(k, [[8, 1], [10, 7], [13, 2], [8, 8], [14, 8], [12, 6]]).slice(0, 3), n = lv(k, ILE.konwoj) + (u === 'swit' ? 0 : 1), l = losujSklad(k, n - 1, [['zlomiarz', 6], ['drab', 3], ['kaemista', 1]], { kaemista: k.nr > 1 ? 2 : 1 });
      podziel(l, 3).forEach((t, x) => grupa(k, b, 1, t.concat(x === 2 ? ['herszt'] : []), pole(b, m[x][0], m[x][1]), { odd: x + 1, spi: 1, prog: 5 }));
      wezDod(k, b, [{ typ: 'rzecz', rz: 'Worek listów', ik: '✉️', i: wejscia(b, [[9, 5], [8, 4]]), t: 'Zabierz worek listów z rozbitego furgonu poczty', zl: 500 }, { typ: 'jency', ile: 2, t: 'Weź 2 jeńców – gmina płaci za ręce do kopania studni', zl: 600 }, { typ: 'oszczedny', ile: 26, t: 'Najwyżej 26 strzałów (droga amunicja)', zl: 400 }]);
    },
    dobra: (k, b) => b.f.trasa.length > 14 && b.f.trasa.length < 30,
    wstep: (k, b) => [['Tomé', 'Trzy ciężarówki. Pani Bibi pożyczyła plandeki, dlatego na bokach jest napisane „Bielizna”, „Pościel” i „Ręczniki”.'], ['Halina', 'Na drodze leżą kłody. Ktoś je tam położył, więc ktoś przy nich siedzi.']],
    krok(k, b, j) { if (j.typ === 'ciezarowka' && b.f.wyjscie.includes(j.i)) { j.stan = 'poza'; b.f.dojazd++; for (const q of b.j) if (q.woz === j.id && q.stan === 'woz') { q.stan = 'stab'; q.i = -1; q.wywieziony = 1; } zd({ t: 'wyjscie', id: j.id }); radio(b, j.ks, wybierz(k, ['Dojechane. Klinika macha.', 'Jestem po drugiej stronie. Kto podpisze odbiór?', 'Przejechane. Lusterko do wymiany.'])); } },
    upadl(k, b, c) { if (c.typ === 'ciezarowka') radio(b, c.ks, 'Stoję. Dalej nie pojadę, nie ma czym.'); },
    plan: () => ({ wC: 0.25, wS: 0.55 }),
    koniec(k, b) { const st = b.j.filter(j => j.typ === 'ciezarowka' && j.stan === 'martwy').length, d = b.f.dojazd; if (st >= 2) return { ok: false, t: 'Dwie ciężarówki zostały na drodze. Klinika nie ma czym leczyć.' }; if (d + st === 3 || b.runda > b.max) return d >= 2 ? { ok: true, t: d === 3 ? 'Wszystkie trzy ciężarówki stoją pod kliniką.' : 'Dwie ciężarówki dojechały. Trzecią przyholują jutro, bez kół.' } : { ok: false, t: 'Konwój nie zdążył przed zmrokiem.' }; return null; },
    cele: (k, b) => [{ t: 'Ciężarówki u celu', jest: b ? b.f.dojazd : 0, cel: 2, ok: !!b && b.f.dojazd >= 2, zle: !!b && b.j.some(j => j.typ === 'ciezarowka' && j.stan === 'martwy') }, { t: 'Wszystkie trzy ciężarówki', jest: b ? b.f.dojazd : 0, cel: 3, ok: !!b && b.f.dojazd >= 3, tekst: b && b.f.dojazd >= 3 ? 'tak' : 'na złoto', dod: 1 }],
    zloto: (k, b) => b.f.dojazd >= 3,
    bot(k, b, j) {
      const Tr = b.f.trasa, wozy = b.j.filter(q => q.typ === 'ciezarowka' && akt(q)), nr = q => { let n = 0, d = 99; Tr.forEach((i, x) => { const e = odl(b, i, q.i); if (e < d) { d = e; n = x; } }); return n; };
      if (j.typ === 'ciezarowka') { const zost = Tr.length - 1 - nr(j), malo = (b.max - b.runda) * 6 < zost + 5, czolo = Math.max(0, ...akNasi(b).map(nr)), P = znani(b, 0).filter(c => c.bron); let n = null; const R = zasieg(b, j); for (const h of R.l) { if (!Tr.includes(h)) continue; const x = Tr.indexOf(h); if (!malo && x > czolo) continue; const v = x * 0.12 - (malo ? 0.25 : 1) * Math.min(1.5, zagrozenie(b, j, h, P)); if (!n || v > n.v) n = { v, h }; } if (n && n.v > nr(j) * 0.12 - (malo ? 0.25 : 1) * Math.min(1.5, zagrozenie(b, j, j.i, P)) + 0.01) jedz(k, b, j, n.h, R); return true; }
      const przod = Math.max(0, ...wozy.map(nr)), zap = Tr.filter(i => b.o[i] && b.o[i].t === 'zapora'); if (zap.length) { const z = zap[0], kto2 = najblizszy(b, akNasi(b).filter(q => q.bron !== 'kaem'), z, {}), P2 = znani(b, 0).filter(c => c.bron && !c.pojazd && odl(b, c.i, z) <= 5); if (kto2 === j && !P2.length && podejdz(k, b, j, z, 'usun')) return true; }
      return { cele: [Tr[Math.min(Tr.length - 3, przod + 5)]], wC: znani(b, 0).length ? 0.12 : 0.4, wS: 0.75, kara: h => (Tr.includes(h) || b.f.wyjscie.includes(h) ? 0.35 : 0) };
    },
    zaplata: (k, b) => { const d = b.f.dojazd; return k.g.umowa.zaplata === 'sztuka' ? [[`Dowóz: ${d} × 1500 $`, d * 1500]] : [['Ryczałt za konwój (druga połowa)', d >= 3 ? 2100 : 1700]]; },
    po(k, b) { const g = k.g; g.f.ciezarowki = b.f.dojazd; g.ref.push({ od: 'Dr Amina Sefu, klinika', kto: 'sefu', ok: b.f.dojazd >= 3 || straty(b) === 0, t: b.f.dojazd >= 3 ? 'Trzy z trzech. Proszę nie zdejmować napisu „Bielizna”.' : 'Dojechały dwie. Dla tych dwóch otworzyliśmy drugą salę.' }); }
  };

  // --- 2. Studnia ----------------------------------------------------------------------------------------------------------------------------------------
  const KIER4 = { W: ['zachodu, drogą', [0, 4]], E: ['wschodu, drogą', [14, 5]], S: ['południa', [7, 10]], N: ['północy, przez zarośla', [8, 0]] };
  SC.studnia = {
    n: 'Wzgórze Omra', mapa: 'studnia', max: [10, 11, 12, 12], pogoda: [['slonce', 6], ['mgla', 1], ['deszcz', 1]], ile: 6,
    uloz(k, b, sk) {
      const st = pole(b, 7, 5), u = k.g.umowa; b.f.studnia = st; b.f.zajeta = 0; b.t = b.t.slice(0, st) + 'w' + b.t.slice(st + 1); b.o[st] = { t: 'studnia' }; b.umoc = wokol(b, st, 4).filter(i => i !== st); b.robota = lv(k, [14, 11, 10, 9]) + (u.pomoc === 'worki' ? 5 : 0) - (u.zaplata === 'udzial' ? 3 : 0); b.start = wokol(b, st, 3).filter(i => i !== st && wolne(b, i));
      const sk1 = wokol(b, st, 1).filter(i => i !== st)[2]; b.o[sk1] = { t: 'skrzynia', ile: 5 }; postawEkipe(k, b, sk, b.start.slice().sort((x, y) => odl(b, x, st) - odl(b, y, st) || x - y).slice(3)); if (u.pomoc === 'strzelaja') grupa(k, b, 4, ['ochotnik', 'ochotnik'], st, { trzymaj: st });
      const n = lv(k, ILE.studnia), kier = tasuj(k, ['W', 'E', 'S', 'N']), kiedy = [2, 4, 6, 8], cz = [0.2, 0.25, 0.25, 0.3]; b.f.fale = [];
      kiedy.forEach((r, x) => { const typy = losujSklad(k, Math.max(2, Math.round(n * cz[x])), x === 0 ? [['zlomiarz', 5], ['drab', 2]] : [['milicjant', 5], ['drab', 4], ['kaemista', 2], ['moz', x === 1 ? 6 : 0.01]], { moz: x === 1 ? 1 : 0, kaemista: 1 }), q = kier[x % 4]; if (x === 3) typy.push('herszt'); if (x === 2 && KG.POZIOMY[k.poz].nr) typy[0] = 'pikap'; const d2 = x === 3 ? kier[(x + 1) % 4] : null; if (d2) { const pol = Math.floor(typy.length / 2); b.f.fale.push({ r, i: pole(b, ...KIER4[d2][1]), typy: typy.splice(0, pol), z: KIER4[d2][0] }); } b.f.fale.push({ r, i: pole(b, ...KIER4[q][1]), typy, z: KIER4[q][0], herszt: x === 3 }); });
      if (b.lustro) b.f.fale.forEach(f => { f.z = f.z.replace(/południa|północy/, m => (m === 'północy' ? 'południa' : 'północy')); });
      wezDod(k, b, [{ typ: 'rzecz', rz: 'Koza sołtyski', ik: '🐐', i: wejscia(b, [[11, 2], [3, 9], [12, 3]]), t: 'Sprowadź kozę sołtyski, zanim zrobi to ktoś inny', zl: 500 }, { typ: 'oficer', kogo: 100 + 8 * 10 + pole(b, ...KIER4[kier[3]][1]) % 10, t: 'Majora Zygzaka wziąć żywcem', zl: 900 }, { typ: 'jency', ile: 3, t: 'Weź 3 jeńców na wymianę', zl: 700 }]);
    },
    wstep: (k, b) => [['Sołtyska Nana Omry', 'Studnia ma czterdzieści metrów i jest starsza niż mapa. Major Zygzak chce postawić przy niej szlaban.'], ['Halina', `Pierwsi przyjdą od ${b.f.fale[0].z}. Mamy ${b.robota} ${KG.odmiana(b.robota, 'porcję', 'porcje', 'porcji')} robocizny na worki, drut i miny.`]],
    nastepna: b => (b.f.fale || []).filter(f => !f.jest).sort((x, y) => x.r - y.r)[0],
    plan: (k, b, j) => ({ cele: [b.f.studnia], wC: 0.55, wS: 0.4, sztywno: 0 }),
    runda(k, b) {
      wejdzFala(k, b); const n = SC.studnia.nastepna(b); if (n && n.r === b.runda + 3) radio(b, 'Dzieci na dachu', `Kurz od ${n.z}!`);
      const st = b.f.studnia, wr = wrogowie(b).filter(j => odl(b, j.i, st) <= 1).length, my = b.j.filter(j => akt(j) && swoi(0, j.s) && odl(b, j.i, st) <= 1).length; if (wr && !my) { b.f.zajeta++; b.f.bylaZajeta = 1; zd({ t: 'uwaga', i: st, tx: 'Studnia zajęta!' }); radio(b, b.gl, b.f.zajeta === 1 ? 'Są przy studni i nikogo tam nie mamy. Druga taka tura i po umowie.' : 'Stracona.'); } else b.f.zajeta = 0;
    },
    upadl(k, b, c, a) { if (c.oficer && c.stan === 'jeniec' && b.dod && b.dod.typ === 'oficer') b.dod.ok = 1; if (c.oficer && c.stan === 'jeniec') k.g.f.zygzak = 1; },
    koniec(k, b) { if (b.f.zajeta >= 2) return { ok: false, t: 'Szlaban stoi. Od jutra woda jest na bilety.' }; if (b.runda > b.max) return { ok: true, t: 'Świt. Studnia stoi, kolejka do niej też.' }; if (!wrogowie(b).length && b.f.fale.every(f => f.jest)) return { ok: true, t: 'Major Zygzak odwołał kampanię z powodu braku ludzi.' }; return null; },
    cele: (k, b) => [{ t: 'Utrzymaj studnię', jest: b ? Math.min(b.max, b.runda - (b.koniec ? 0 : 1)) : 0, cel: b ? b.max : lv(k, SC.studnia.max), ok: !!b && b.koniec > 0, tekst: b ? (b.koniec > 0 ? 'utrzymana' : `runda ${Math.min(b.runda, b.max)} z ${b.max}`) : `${lv(k, SC.studnia.max)} rund`, zle: !!b && b.f.zajeta > 0 }, { t: 'Studnia ani razu zajęta, najwyżej jedna osoba ranna', ok: !!b && b.koniec > 0 && SC.studnia.zloto(k, b), tekst: b && !SC.studnia.zloto(k, b) ? 'przepadło' : 'na złoto', zle: !!b && !SC.studnia.zloto(k, b), p: 0, dod: 1 }, celStrat(b)],
    zloto: (k, b) => !b.f.bylaZajeta && nasi(b).filter(j => j.upadl).length <= 1,
    bot(k, b, j) { const st = b.f.studnia, z = wrogowie(b).filter(q => widoczny(b, 0, q)), n = SC.studnia.nastepna(b), my = akNasi(b).filter(q => odl(b, q.i, st) <= 1); if (b.o && b.dod && b.dod.typ === 'rzecz' && !b.dod.ok && j.zw && b.runda <= 2) { const r = +Object.keys(b.o).find(i => b.o[i].t === 'rzecz'); if (podejdz(k, b, j, r, 'zabierz')) return true; } if (j.zap < 1 && j.mag < 3 && !z.some(q => odl(b, q.i, j.i) < 4)) { const s = +Object.keys(b.o).find(i => b.o[i].t === 'skrzynia'); if (s && podejdz(k, b, j, s, 'zasil')) return true; }
      const pil = !my.length || (my.length === 1 && my[0] === j); return { cele: [st], wC: pil ? 0.8 : odl(b, j.i, st) > 3 ? 0.5 : 0.08, wS: 0.8, patrz: n && !z.length ? n.i : undefined }; },
    botUstaw(k, b, S0) { const st = b.f.studnia, n = SC.studnia.nastepna(b), wr = b.f.fale.map(f => f.i), cel = b.umoc.filter(i => odl(b, i, st) <= 2 && T[b.t[i]].o < 30 && !kto(b, i)).sort((x, y) => Math.min(...wr.slice(0, 2).map(w => odl(b, x, w))) - Math.min(...wr.slice(0, 2).map(w => odl(b, y, w))) || x - y); for (const j of akNasi(b)) umocnij(k, 'worki', j.i); for (const i of cel) if (b.robota > 2) umocnij(k, 'worki', i); for (const i of wokol(b, n.i, 4).filter(q => b.umoc.includes(q))) if (b.robota >= 2) umocnij(k, 'mina', i); for (const i of b.umoc) if (b.robota > 0 && odl(b, i, st) === 4) umocnij(k, 'drut', i); },
    zaplata: k => (k.g.umowa.zaplata === 'udzial' ? [['Udział w opłatach za wodę', 4900]] : [['Składka wioski Omra', 3300], ['Worek daktyli (wycena księgowa)', 40]]),
    po(k, b) { const g = k.g; g.f.udzial = g.umowa.zaplata === 'udzial' ? 1 : 0; const zg = b.j.filter(j => j.typ === 'ochotnik' && j.stan !== 'ok').length; g.f.ochotnicy = zg; g.ref.push({ od: 'Sołtyska Nana Omry', kto: 'omra', ok: !g.f.udzial && zg < 2, t: g.f.udzial ? 'Studnia ocalała. Teraz płacimy wam zamiast majorowi.' : zg ? `Wzięliście naszych chłopaków do strzelania. ${zg === 1 ? 'Jeden leży' : 'Obaj leżą'} w izbie.` : 'Woda jest. Szlabanu nie ma. Daktyle doślemy.' }); }
  };

  // --- 3. Lotnisko ---------------------------------------------------------------------------------------------------------------------------------------
  const GRUPY = [['Orkiestra dęta', 'Bez puzonu nie lecimy. Dobrze, lecimy.'], ['Rodzina Oduya', 'Dzieci policzone. Dwa razy, bo się ruszają.'], ['Nauczyciele z misji', 'Dziennik zabieramy. Oceny muszą się zgadzać.'], ['Pielęgniarki', 'Mamy własne nosze. Mamy własne zdanie.'], ['Ekipa filmowa', 'Proszę jeszcze raz wbiec, nie było światła.'], ['Geolodzy', 'Skały zostają. Powiedzieliśmy im.'], ['Drużyna szachowa', 'Mieliśmy to rozegrać inaczej.'], ['Małżeństwo z kotem', 'Kot nie jest na liście. Kot leci.'], ['Celnicy', 'Sprawdzimy samolot później. Chyba.']];
  SC.lotnisko = {
    n: 'Lotnisko Bele', mapa: 'lotnisko', max: [11, 10, 10, 9], pogoda: [['slonce', 5], ['deszcz', 2]], ile: 6, szum: 0.07,
    uloz(k, b, sk) {
      const u = k.g.umowa, pn = u.pas === 'krotki', r = pn ? 2 : 8; b.f.trudno = 0; b.f.miejsca = pn ? 14 : 18; b.f.ladowanie = pn ? 3 : 5; b.max = lv(k, SC.lotnisko.max) + (pn ? -1 : 1); b.f.samolot = pole(b, pn ? 6 : 9, r); b.f.wsiedli = 0; b.f.skrzynie = 0; b.f.cel = lv(k, SC.lotnisko.ludzie); const dom = tasuj(k, [[3, 4], [8, 4], [14, 4], [2, 6], [8, 6], [13, 6]]), nz = tasuj(k, GRUPY); let suma = 0;
      b.f.autobus = { r: 4, l: nz.slice(6, 8).map(x => [x[0], x[1], KG.rzut(k, 2, 4)]) }; suma = b.f.autobus.l.reduce((a, x) => a + x[2], 0);
      dom.slice(0, 5).forEach(([c, r2], x) => { const osob = x < 1 ? 4 : KG.rzut(k, 2, 3); suma += osob; nowaJ(k, b, 2, 'grupa', pole(b, c, r2), { n: nz[x][0], kw: nz[x][1], osob, stan: 'czeka', widac: x < 3 ? 1 : 0 }); }); b.f.razem = suma;
      if (u.skrzynie === 'tak') tasuj(k, [[9, 5], [4, 5], [12, 5], [6, 5], [10, 7]]).slice(0, 3).forEach(([c, r2]) => { b.o[pole(b, c, r2)] = { t: 'rzecz', n: 'Skrzynia barona Utza', ik: '🖼️', skrz: 1 }; });
      b.start = wokol(b, pole(b, 1, 5), 2).filter(i => wolne(b, i)); postawEkipe(k, b, sk, b.start.slice().sort((x, y) => y % b.W - x % b.W || x - y));
      const n = lv(k, ILE.lotnisko), l = losujSklad(k, n, [['milicjant', 6], ['drab', 3], ['kaemista', 1]], { kaemista: 1 }), kr = tasuj(k, [[15, 0], [15, 10], [15, 5], [9, 0], [8, 10]]); if (KG.POZIOMY[k.poz].nr) l.push('pikap'); const cz = podziel(l, 4);
      grupa(k, b, 1, cz[0], pole(b, 13, pn ? 8 : 2), { odd: 1 }); b.f.fale = [2, 4, 6].map((q, x) => ({ r: q, i: pole(b, kr[x][0], kr[x][1]), typy: cz[x + 1], radio: ['Ciężarówka milicji przy płocie.', 'Następni. Ci mają mapę, trzymają ją do góry nogami.', 'Jeszcze jedna grupa. Chyba już wszyscy.'][x] }));
      wezDod(k, b, [{ typ: 'rzecz', rz: 'Kaseta z wieży', ik: '📼', i: wejscia(b, [[14, 6], [15, 4], [12, 7]]), t: 'Zabierz kasetę z nagraniem rozmów z wieży', zl: 700 }, { typ: 'bezran', t: 'Nikt z ekipy nie pada', zl: 800 }, { typ: 'jency', ile: 2, t: 'Weź 2 jeńców – konsulat chce ich wypytać', zl: 600 }]);
    },
    wstep: (k, b) => [['Feliks Grum, wieża', `Lądowanie w rundzie ${b.f.ladowanie}. To znaczy samolot ląduje. Ja siedzę. W rundzie ${b.f.autobus.r} od wschodu przyjedzie jeszcze autobus z miasta.`], ['Ingrid', `Miejsc jest ${b.f.miejsca}. Ludzi jest więcej. Nikt im tego jeszcze nie powiedział.`]],
    plan: (k, b, j) => { const G2 = b.j.filter(q => akt(q) && ((q.os && widoczny(b, 1, q)) || q.typ === 'samolot')); return { cele: G2.length ? G2.map(q => q.i) : [b.f.samolot], wC: 0.4, wS: 0.45 }; },
    krok(k, b, j) {
      if (j.s === 0 && j.os) for (const q of b.j) if (q.stan === 'czeka' && !q.widac && odl(b, q.i, j.i) <= 3) { q.widac = 1; radio(b, imie(j), `W budynku ktoś jest. ${q.n}, osób: ${q.osob}.`); }
      SC.lotnisko.wsiadaj(k, b, j);
    },
    wsiadaj(k, b, j) {
      const p = b.j.find(q => q.typ === 'samolot' && akt(q)); if (!p || odl(b, p.i, j.i) > 1) return; if (j.typ === 'grupa') { if (b.f.miejsca >= j.osob) { b.f.miejsca -= j.osob; b.f.wsiedli += j.osob; j.stan = 'poza'; zd({ t: 'wyjscie', id: j.id }); } else zd({ t: 'napis', id: j.id, tx: 'brak miejsc' }); }
      if (j.skrz && b.f.miejsca >= 2) { b.f.miejsca -= 2; b.f.skrzynie++; j.skrz = 0; zd({ t: 'napis', id: j.id, tx: 'skrzynia na pokładzie' }); }
    },
    zabrano(k, b, j, o) { if (o.skrz) { j.skrz = 1; SC.lotnisko.wsiadaj(k, b, j); } },
    uwolniono(k, b, q) { SC.lotnisko.wsiadaj(k, b, q); },
    ludzie: [10, 11, 12, 12],
    runda(k, b) { wejdzFala(k, b); if (b.f.autobus.r === b.runda + 1) { b.f.autobus.l.forEach(([n, kw, osob]) => { const i = wolneObok(b, pole(b, 15, 5)); if (i >= 0) nowaJ(k, b, 2, 'grupa', i, { n, kw, osob, znany: 1, widac: 1, kier: 3 }); }); zd({ t: 'fala', i: pole(b, 15, 5), ile: 0 }); radio(b, 'Kierowca autobusu', 'Dalej nie jadę, dalej strzelają. Wysiadają: ' + b.f.autobus.l.map(x => x[0].toLowerCase()).join(', ') + '.'); } if (b.f.ladowanie === b.runda + 1 && b.f.ladowanie > 1) { const zaj = kto(b, b.f.samolot); if (zaj) { const w = wolneObok(b, b.f.samolot, zaj); if (w >= 0) zaj.i = w; } const o = b.o[b.f.samolot]; if (o) delete b.o[b.f.samolot]; nowaJ(k, b, 0, 'samolot', b.f.samolot, { znany: 1 }); zd({ t: 'fala', i: b.f.samolot, ile: 0 }); radio(b, 'Feliks Grum, wieża', 'Usiadł. Trochę obok osi, ale nikt nie patrzył.'); for (const j of b.j) if (akt(j) && (j.s === 2 || j.skrz)) SC.lotnisko.wsiadaj(k, b, j); } if (b.runda + 1 === b.max) radio(b, 'Feliks Grum, wieża', 'Ostatnia runda i zamykamy drzwi.'); },
    ogolne: (k, b) => (b.f.wsiedli >= b.f.cel ? [{ id: 'odlot', n: '🛫 Startuj' }] : []),
    odlot(k, b) { b.f.odlot = 1; },
    koniec(k, b) { const p = b.j.find(q => q.typ === 'samolot'); if (p && !akt(p)) return { ok: false, t: 'Samolot już nie poleci. Nikt już nie poleci.' }; const zost = b.j.filter(q => q.typ === 'grupa' && (akt(q) || q.stan === 'czeka')).reduce((a, q) => a + q.osob, 0) + (b.runda < b.f.autobus.r ? b.f.autobus.l.reduce((a, x) => a + x[2], 0) : 0); if (b.f.odlot || b.runda > b.max || !b.f.miejsca) return b.f.wsiedli >= b.f.cel ? { ok: true, t: `Samolot odleciał. Na pokładzie: ${b.f.wsiedli} ${KG.odmiana(b.f.wsiedli, 'osoba', 'osoby', 'osób')}${b.f.skrzynie ? ` i ${b.f.skrzynie} ${KG.odmiana(b.f.skrzynie, 'skrzynia', 'skrzynie', 'skrzyń')}` : ''}.` } : { ok: false, t: `Samolot odleciał z ${b.f.wsiedli} osobami. Miało być co najmniej ${b.f.cel}.` }; if (b.f.wsiedli + zost < b.f.cel) return { ok: false, t: 'Nie ma już kogo ewakuować.' }; if (!zost) return b.f.wsiedli >= b.f.cel ? { ok: true, t: 'Wszyscy, którzy mogli lecieć, lecą.' } : null; return null; },
    cele: (k, b) => { const c = b ? b.f.cel : lv(k, SC.lotnisko.ludzie), z = b ? b.f.wsiedli : 0; return [{ t: 'Ludzie na pokładzie', jest: z, cel: c, ok: z >= c }, { t: 'Pełny samolot ludzi', ok: !!b && z >= b.f.cel + 3, tekst: b ? `${z} z ${b.f.cel + 3}` : 'na złoto', p: b ? z / (b.f.cel + 3) : 0, dod: 1 }]; },
    zloto: (k, b) => b.f.wsiedli >= b.f.cel + 3,
    bot(k, b, j) {
      const p = b.j.find(q => q.typ === 'samolot' && akt(q)), sam = b.f.samolot, zost = b.max - b.runda;
      if (j.typ === 'samolot') return true; if (j.typ === 'grupa') { const br = p ? sasiedzi(b, sam).filter(i => T[b.t[i]].k) : wokol(b, sam, 2).concat(wokol(b, sam, 3)).filter(i => T[b.t[i]].o >= 30); if (b.f.miejsca >= j.osob) idzKu(k, b, j, br.length ? br : [sam], { wS: zost < 3 ? 0.2 : 0.5, wC: 0.7 }); return true; }
      const cz = b.j.filter(q => q.stan === 'czeka' && q.widac), wol = akNasi(b).filter(q => q.bron !== 'kaem' && q.bron !== 'mozdzierz' && !q.niesie); if (cz.length && b.f.miejsca > 1) { const para2 = []; const L3 = wol.slice(); for (const c of cz.slice().sort((x, y) => odl(b, x.i, sam) - odl(b, y.i, sam) || x.id - y.id)) { if (!L3.length) break; const n = najblizszy(b, L3, c.i, {}); L3.splice(L3.indexOf(n), 1); para2.push([n, c]); } const m = para2.find(x => x[0] === j); if (m && podejdz(k, b, j, m[1].i, 'uwolnij', { wS: 0.4 })) return true; }
      if (cz.length < 2 && b.runda > 3 && b.j.some(q => q.stan === 'czeka' && !q.widac) && wol[0] === j) return { cele: b.j.filter(q => q.stan === 'czeka').map(q => q.i), wC: 0.4, wS: 0.7 };
      const gr = b.j.filter(q => q.typ === 'grupa' && akt(q)); return { cele: gr.length ? gr.map(q => q.i).concat([sam]) : [sam], wC: 0.16, wS: 0.75 };
    },
    botOgolne(k, b) { if (b.f.wsiedli >= b.f.cel && (!b.j.some(q => q.typ === 'grupa' && (akt(q) || (q.stan === 'czeka' && q.widac)) && q.osob <= b.f.miejsca) || akNasi(b).length < 3 || b.f.wsiedli >= b.f.cel + 3)) ogolny(k, 'odlot'); },
    zaplata: (k, b) => [[`Konsulat: ${b.f.wsiedli} × 320 $`, b.f.wsiedli * 320]].concat(b.f.skrzynie ? [[`Baron Utz: ${b.f.skrzynie} × 1500 $`, b.f.skrzynie * 1500]] : []),
    po(k, b) { const g = k.g, zost = Math.max(0, b.f.razem - b.f.wsiedli); g.f.skrzynie = b.f.skrzynie; g.f.ewakuowani = b.f.wsiedli; g.f.zostawieni = zost; g.ref.push({ od: 'Feliks Grum, kontroler lotów', kto: 'grum', ok: b.f.wsiedli >= b.f.cel + 3 || (b.f.skrzynie === 0 && b.f.wsiedli > b.f.cel), t: b.f.skrzynie ? `Na pokład weszły ${b.f.skrzynie * 2} miejsca obrazów. Na pasie zostali ludzie. Zapisałem jedno i drugie.` : `Odleciało ${b.f.wsiedli} osób. Wieżę zamknąłem na klucz, klucz mam.` }); }
  };

  // --- 4a. Po stronie sadów ------------------------------------------------------------------------------------------------------------------------------
  const DOMY4 = [[13, 2], [15, 5], [14, 8]];
  SC.wies = {
    n: 'Dolne Sady', mapa: 'dolina', max: [10, 11, 11, 12], pogoda: [['slonce', 5], ['deszcz', 2]], ile: 6, szum: 0.08,
    uloz(k, b, sk) {
      b.f.domy = wejscia(b, DOMY4); b.f.zburzone = 0; b.f.domy.forEach(i => { b.o[i] = { t: 'dom' }; if (b.t[i] !== 'b') b.t = b.t.slice(0, i) + 'b' + b.t.slice(i + 1); }); b.robota = lv(k, [9, 7, 6, 5]); b.umoc = []; for (let i = 0; i < b.W * b.H; i++) if (i % b.W >= 8 && i % b.W <= 12) b.umoc.push(i);
      b.start = b.umoc.filter(i => wolne(b, i) && i % b.W >= 9); postawEkipe(k, b, sk, b.start.slice().sort((x, y) => odl(b, x, pole(b, 10, 5)) - odl(b, y, pole(b, 10, 5)) || x - y)); grupa(k, b, 4, ['ochotnik', 'ochotnik'], pole(b, 12, 3), { n: 'Sadownik' }); grupa(k, b, 4, ['ochotnik'], pole(b, 12, 8), { n: 'Sadowniczka' });
      const n = lv(k, ILE.wies), ns = 3, l = losujSklad(k, n, [['ochroniarz', 6], ['palkarz', 3], ['kaemista', 1]], { kaemista: 1 }), cz = podziel(l, 3), dr = tasuj(k, [[1, 4], [1, 7], [2, 2]]);
      grupa(k, b, 1, ['spychacz'], pole(b, ...dr[0]), { odd: 50, dom: 0 }); grupa(k, b, 1, cz[0].concat(['herszt']), pole(b, 3, 5), { odd: 1, n: undefined }).forEach(j => { if (!j.n) j.n = TYPY[j.typ].n; if (j.oficer) j.n = 'Kierownik zmiany'; }); b.f.fale = [{ r: 3, i: pole(b, 0, 4), typy: cz[1] }, { r: 5, i: pole(b, 0, 6), typy: cz[2], radio: 'Kopalnia przysłała drugą zmianę.' }]; for (let x = 1; x < ns; x++) b.f.fale.push({ r: 2 + x * 2, i: pole(b, ...dr[x]), typy: ['spychacz'], dom: x % 3, radio: 'Następny spychacz wyjechał z bramy.' });
      wezDod(k, b, [{ typ: 'oficer', kogo: 1, t: 'Kierownika zmiany wziąć żywcem', zl: 600 }, { typ: 'bezran', t: 'Nikt z ekipy nie pada', zl: 500 }, { typ: 'rzecz', rz: 'Mapa odwiertów', ik: '🗺️', i: wejscia(b, [[6, 3], [5, 6], [6, 8]]), t: 'Zabierz mapę odwiertów z posterunku za rzeką', zl: 700 }]);
    },
    wstep: () => [['Wójt Miriam Kosta', 'Trzy domy, jeden sad i dwieście słoików. Spychacz już widział nasz płot.'], ['Miloš', 'Spychacz ma pancerz tylko z przodu. Z tyłu ma kierowcę.']],
    plan(k, b, j) { if (j.rola === 'taran') { const st = b.f.domy.filter(i => b.o[i] && b.o[i].t === 'dom'); if (!st.length) return null; const D = dojazd(b, [j.i], j), c = b.f.domy[j.dom] !== undefined && st.includes(b.f.domy[j.dom]) ? b.f.domy[j.dom] : st.sort((x, y) => odl(b, x, j.i) - odl(b, y, j.i) || x - y)[0]; return { cele: sasiedzi(b, c).filter(i => D[i] < 200 && (!kto(b, i) || kto(b, i) === j)) }; } const sp = b.j.filter(q => q.rola === 'taran' && akt(q)); return { cele: sp.length ? sp.map(q => q.i) : b.f.domy, wC: 0.25, wS: 0.5 }; },
    runda(k, b) { for (const j of b.j) if (akt(j) && j.rola === 'taran') { const d = sasiedzi(b, j.i).find(i => b.o[i] && b.o[i].t === 'dom'); if (d !== undefined) { if (j.rozp) { delete b.o[d]; teren(b, d, 'm'); b.f.zburzone++; j.rozp = 0; zd({ t: 'taran', i: d }); radio(b, 'Wójt Miriam Kosta', b.f.zburzone === 1 ? 'To był dom Wasylów. Wasylowie są u nas, dom już nie.' : 'Drugi dom. Proszę coś zrobić.'); } else { j.rozp = 1; zd({ t: 'uwaga', i: d, tx: 'Zaraz runie!' }); } } else j.rozp = 0; } wejdzFala(k, b); },
    upadl(k, b, c, a) { if (c.oficer && c.stan === 'jeniec' && b.dod && b.dod.typ === 'oficer') b.dod.ok = 1; if (c.rola === 'taran' && c.hp > 0) b.f.przejete = (b.f.przejete || 0) + 1; },
    koniec(k, b) { if (b.f.zburzone >= 2) return { ok: false, t: 'Dwa domy leżą. Reszta wsi pakuje słoiki.' }; const sp = b.j.some(j => j.rola === 'taran' && akt(j)); if (!sp && b.f.fale.every(f => f.jest || f.typy[0] !== 'spychacz')) return { ok: true, t: `Spychacze stoją. Jeden z nich sadownicy przerobią na traktor${b.f.zburzone ? '. Dom Wasylów postawią od nowa' : ''}.` }; if (b.runda > b.max) return b.j.filter(j => j.rola === 'taran' && !akt(j)).length >= 2 ? { ok: true, t: 'Kopalnia odwołała zmianę. Nadgodzin nikt nie zatwierdził.' } : { ok: false, t: 'Spychacze jeżdżą po sadzie jak po swoim. Od rana to ich sad.' }; return null; },
    cele: (k, b) => [{ t: 'Zatrzymaj spychacze', jest: b ? b.j.filter(j => j.rola === 'taran' && !akt(j)).length : 0, cel: 3, ok: !!b && b.koniec > 0 }, { t: 'Domy stoją (co najmniej 2 z 3)', jest: 3 - (b ? b.f.zburzone : 0), cel: 3, ok: !!b && b.koniec > 0, zle: !!b && b.f.zburzone > 0, p: 1 - (b ? b.f.zburzone : 0) / 3, tekst: `${3 - (b ? b.f.zburzone : 0)} z 3` }, { t: 'Żaden dom nie runie, jeden spychacz przejęty w całości', ok: !!b && b.koniec > 0 && SC.wies.zloto(k, b), tekst: b && b.f.zburzone ? 'przepadło' : b && b.f.przejete ? 'spychacz jest' : 'na złoto', zle: !!b && b.f.zburzone > 0, p: 0, dod: 1 }],
    zloto: (k, b) => b.f.przejete > 0 && b.f.zburzone === 0,
    bot(k, b, j) {
      const sp = b.j.filter(q => q.rola === 'taran' && akt(q) && widoczny(b, 0, q)); if (sp.length) { const bl = sp.slice().sort((x, y) => odl(b, x.i, j.i) - odl(b, y.i, j.i) || x.id - y.id); for (const c of bl) { const d = odl(b, c.i, j.i); if (d > 4 || j.bron === 'kaem' || j.bron === 'snajper') continue; if (j.lad > 0) { if (podejdz(k, b, j, c.i, 'ladunek', { wS: 0.25 })) return true; } if (d === 1 && szansaObezw(b, j, c) >= 40) { if (czyn(k, j.id, 'obezwl', c.i).ok) return true; } const R = zasieg(b, j), t = sasiedzi(b, c.i).filter(i => (R.l.includes(i) || i === j.i) && j.pa - R.k[i] >= 4 && rozn(c.kier, kierunek(b, c.i, i)) >= 2); if (t.length && zagrozenie(b, j, t[0], znani(b, 0)) < 1.3) { t.sort((x, y) => R.k[x] - R.k[y] || x - y); if (t[0] !== j.i) jedz(k, b, j, t[0], R); if (akt(j) && trwa(k) && odl(b, j.i, c.i) === 1 && mozliwe(k, j.id).some(x => x.id === 'obezwl' && !x.blad)) czyn(k, j.id, 'obezwl', c.i); return true; } } }
      const wsz = b.j.filter(q => q.rola === 'taran' && akt(q)); return { cele: wsz.length ? wsz.map(q => { const st = b.f.domy[q.dom]; return b.t[q.i] && q.i % b.W < 8 ? pole(b, 10, 5) : q.i; }) : [pole(b, 10, 5)], wC: 0.16, wS: 0.7 };
    },
    botUstaw(k, b) { for (const j of akNasi(b)) umocnij(k, 'worki', j.i); const D = [pole(b, 8, 5), pole(b, 9, 5), pole(b, 8, 4), pole(b, 8, 6)]; for (const i of D) if (b.robota >= 2) umocnij(k, 'mina', i); },
    zaplata: () => [['Zrzutka sadowników', 2400], ['Miód, 40 słoików', 260]],
    po(k, b) { const g = k.g; g.f.strona = 'wies'; g.ref.push({ od: 'Wójt Miriam Kosta, Dolne Sady', kto: 'sady', ok: b.f.zburzone === 0 || straty(b) === 0, t: b.f.zburzone ? 'Jeden dom do odbudowy. Drabinę mamy, brakuje reszty.' : 'Wszystkie domy stoją. Miód w załączniku.' }); g.ref.push({ od: 'Dyrektor Viktor Salamon, kopalnia', kto: 'kopalnia', ok: false, t: 'Państwa firma stanęła na drodze postępu, dokładnie na zakręcie.' }); }
  };

  // --- 4b. Po stronie kopalni ----------------------------------------------------------------------------------------------------------------------------
  SC.kopalnia = {
    n: 'Droga do odwiertu', mapa: 'dolina', max: [13, 12, 12, 13], pogoda: [['slonce', 5], ['deszcz', 2]], ile: 6, szum: 0.08,
    uloz(k, b, sk) {
      b.guma = k.g.umowa.amunicja === 'gumowa' ? 1 : 0; b.f.lim = lv(k, [5, 4, 3, 3]); b.f.bar = [[9, 5], [12, 2], [11, 8]].map(([c, r]) => { const i = pole(b, c, r); b.t = b.t.slice(0, i) + '=' + b.t.slice(i + 1); b.o[i] = { t: 'barykada', ile: 3 }; return i; }); b.f.usuniete = 0;
      b.start = []; for (let i = 0; i < b.W * b.H; i++) if (i % b.W >= 2 && i % b.W <= 5 && wolne(b, i)) b.start.push(i); postawEkipe(k, b, sk, b.start.slice().sort((x, y) => odl(b, x, pole(b, 5, 5)) - odl(b, y, pole(b, 5, 5)) || x - y));
      const n = lv(k, ILE.kopalnia); podziel(Array(n).fill('wiesniak'), 3).forEach((t, x) => grupa(k, b, 1, t, b.f.bar[x], { odd: x + 1, post: b.f.bar[x] })); const w = wrogowie(b); w[0].n = 'Wójt Miriam Kosta'; w[0].oficer = 1; w[0].duch = w[0].duch0 = 80; for (const j of w.slice(1)) j.duch = j.duch0 = 62; for (const j of w) j.cel += 6; b.f.fale = [{ r: 4, i: pole(b, 15, 9), typy: Array(lv(k, [2, 3, 4, 4])).fill('wiesniak'), radio: 'Ze wsi idą następni. Niosą widły i termosy.' }];
      wezDod(k, b, [{ typ: 'bezran', t: 'Nikt z ekipy nie pada', zl: 900 }, { typ: 'czas', r: b.max - 3, t: `Skończ do końca rundy ${b.max - 3} – o tej porze przyjeżdża zarząd`, zl: 1200 }]);
    },
    wstep: (k, b) => [['Dyrektor Salamon', `Trzy barykady i droga ma być przejezdna. Dopuszczam ${b.f.lim} ${KG.odmiana(b.f.lim, 'zdarzenie', 'zdarzenia', 'zdarzeń')} z udziałem ludności. Tak to nazwał prawnik.`], ['Pilar', 'To są ludzie ze strzelbami na dziki. Złamcie im ducha, nie żebra. Strzał w powietrze też coś mówi.']],
    plan: (k, b, j) => ({ cele: j.post && b.o[j.post] ? [j.post] : b.f.bar.filter(i => b.o[i]), wC: 0.45, wS: 0.6, sztywno: 1 }),
    usunieto(k, b, i) { if (b.f.bar.includes(i)) { b.f.usuniete++; radio(b, b.gl, `Barykada z drogi. Zostało: ${3 - b.f.usuniete}.`); } },
    runda(k, b) { wejdzFala(k, b); },
    koniec(k, b) { if (b.stat.poszkodowani > b.f.lim) return { ok: false, t: 'Za dużo rannych sadowników. Zdjęcia są w porannych gazetach, umowy już nie ma.' }; if (b.f.usuniete >= 3) return { ok: true, t: `Droga wolna. Poszkodowanych sadowników: ${b.stat.poszkodowani}.` }; if (b.runda > b.max) return { ok: false, t: 'Zarząd kopalni przyjechał i utknął przed barykadą.' }; return null; },
    cele: (k, b) => [{ t: 'Usunięte barykady', jest: b ? b.f.usuniete : 0, cel: 3, ok: !!b && b.f.usuniete >= 3 }, { t: 'Poszkodowani sadownicy', ok: !!b && b.koniec > 0, zle: !!b && b.stat.poszkodowani >= b.f.lim, tekst: `${b ? b.stat.poszkodowani : 0}, limit ${b ? b.f.lim : lv(k, [5, 4, 3, 3])}`, p: b ? 1 - b.stat.poszkodowani / (b.f.lim + 1) : 1 }, { t: `Najwyżej jedna osoba ranna, koniec do rundy ${(b ? b.max : lv(k, SC.kopalnia.max)) - 4}`, ok: !!b && b.koniec > 0 && SC.kopalnia.zloto(k, b), zle: !!b && !SC.kopalnia.zloto(k, b), tekst: b && !SC.kopalnia.zloto(k, b) ? 'przepadło' : 'na złoto', p: 0, dod: 1 }],
    zloto: (k, b) => b.stat.poszkodowani <= 1 && b.runda <= b.max - 4,
    bot(k, b, j) {
      const Z = znani(b, 0), malo = b.f.lim - b.stat.poszkodowani <= 1, bar = b.f.bar.filter(i => b.o[i]); if (!b.guma && Z.filter(c => odl(b, c.i, j.i) <= 4 && c.duch < 50).length >= 1 && malo && j.mag > 0 && j.pa >= 6 && mozliwe(k, j.id).some(x => x.id === 'powietrze' && !x.blad)) czyn(k, j.id, 'powietrze');
      const wol = akNasi(b).filter(q => q.bron !== 'kaem' && q.bron !== 'snajper' && q.bron !== 'mozdzierz'), cel = bar.slice().sort((x, y) => Z.filter(c => odl(b, c.i, x) <= 3).length - Z.filter(c => odl(b, c.i, y) <= 3).length || odl(b, x, j.i) - odl(b, y, j.i) || x - y)[0];
      const blok = kto(b, cel) && kto(b, cel).s !== 0; if (cel !== undefined && !blok && (Z.filter(c => odl(b, c.i, cel) <= 3).length <= 1 || b.max - b.runda < 4) && wol.sort((x, y) => odl(b, x.i, cel) - odl(b, y.i, cel) || x.id - y.id).slice(0, 2).includes(j)) { if (podejdz(k, b, j, cel, 'usun', { wS: b.max - b.runda < 4 ? 0.2 : 0.5 }) && (!akt(j) || !trwa(k) || j.pa < 3)) return true; while (trwa(k) && akt(j) && b.o[cel] && podejdz(k, b, j, cel, 'usun')) { /* do skutku */ } }
      if (!trwa(k) || !akt(j)) return true; return { cele: cel === undefined ? [] : [cel], wC: 0.3, wS: 0.65, chwyt: 50, oszczedz: c => malo && !b.guma && c.hp <= 5 };
    },
    zaplata: k => [['Kopalnia Salamon: udrożnienie drogi', 7500]].concat(k.g.umowa.amunicja === 'gumowa' ? [['Gumowe pociski (przedpłacone)', -500]] : []),
    po(k, b) { const g = k.g; g.f.strona = 'kopalnia'; g.f.sadownicy = b.stat.poszkodowani; g.ref.push({ od: 'Dyrektor Viktor Salamon, kopalnia', kto: 'kopalnia', ok: true, t: 'Droga przejezdna. Zarząd zadowolony. Proszę nie oddzwaniać na ten numer.' }); g.ref.push({ od: 'Wójt Miriam Kosta, Dolne Sady', kto: 'sady', ok: false, t: b.stat.poszkodowani ? `W izbie leży ${b.stat.poszkodowani} ${KG.odmiana(b.stat.poszkodowani, 'osoba', 'osoby', 'osób')}. Miodu nie będzie.` : 'Nikogo nie zabiliście. Zabraliście tylko drogę, sad i spokój.' }); }
  };

  // --- 4c. Pośrodku --------------------------------------------------------------------------------------------------------------------------------------
  SC.srodek = {
    n: 'Rzeka pośrodku', mapa: 'dolina', max: [8, 8, 9, 9], pogoda: [['slonce', 5], ['deszcz', 2]], ile: 6, szum: 0.1,
    uloz(k, b, sk) {
      b.wr = ['13']; b.f.lim = lv(k, SC.srodek.lim); b.f.fale = [2, 4].flatMap((r, x) => [{ r, i: pole(b, 0, 4), typy: Array(2).fill('ochroniarz'), s: 1, radio: x ? '' : 'Kopalnia dowozi ludzi. Sadownicy też, ale traktorem.' }, { r, i: pole(b, 15, 6), typy: Array(2).fill('wiesniak'), s: 3 }]); b.f.zaufanie = k.g.ref.filter(r => r.ok).length * 4 + (KG.POZIOMY[k.poz].nr === 0 ? 8 : 0);
      b.start = []; for (let i = 0; i < b.W * b.H; i++) if (i % b.W >= 4 && i % b.W <= 11 && wolne(b, i)) b.start.push(i); const n = lv(k, ILE.srodek);
      grupa(k, b, 1, losujSklad(k, n - 1, [['ochroniarz', 5], ['palkarz', 2]]).concat(['ochroniarz']), pole(b, 2, 5), { odd: 1 }).forEach((j, x) => { if (!x) { j.n = 'Kierownik zmiany'; j.oficer = 1; } j.kier = 0; }); grupa(k, b, 3, Array(n).fill('wiesniak'), pole(b, 13, 5), { odd: 2 }).forEach((j, x) => { if (!x) { j.n = 'Wójt Miriam Kosta'; j.oficer = 1; } });
      const po = b.start.filter(i => wolne(b, i)), a = pole(b, 5, 5), c = pole(b, 10, 5), P = []; const L1 = po.slice().sort((x, y) => odl(b, x, a) - odl(b, y, a) || x - y), L2 = po.slice().sort((x, y) => odl(b, x, c) - odl(b, y, c) || x - y); sk.forEach((_, x) => P.push((x % 2 ? L2 : L1)[x])); postawEkipe(k, b, sk, P);
      nasi(b).forEach(j => { j.dymy = (j.dymy || 0) + (k.g.umowa.sprzet === 'dymy' ? 2 : 1); if (k.g.umowa.sprzet === 'megafony') b.f.zaufanie += 2; });
      wezDod(k, b, [{ typ: 'bezran', t: 'Nikt z ekipy nie pada', zl: 700 }, { typ: 'rzecz', rz: 'Skrzynka bezpieczników', ik: '🧷', i: wejscia(b, [[9, 1], [6, 9], [9, 9]]), t: 'Zabierz detonator, który ktoś zostawił przy rzece', zl: 700 }]);
    },
    wstep: (k, b) => [['Gubernator', 'Proszę stanąć między nimi i sprawić, żeby poszli do domu. Budżet obejmuje stanie.'], ['Ingrid', `Za ${b.f.lim + 1}. rannym będzie to już bitwa. Dym zasłania, rozmowa zabiera im ochotę.`]],
    plan(k, b, j) { const dr = b.j.filter(q => akt(q) && q.s === (j.s === 1 ? 3 : 1)); return { cele: dr.length ? dr.map(q => q.i) : null, wC: 0.42, wS: 0.55, oszczedz: c => odl(b, c.i, j.i) > 5 + Math.floor(b.runda / 2) }; },
    ucieczka: (b, i) => i % b.W === 0 || i % b.W === b.W - 1, lim: [3, 3, 3, 2],
    runda(k, b) { wejdzFala(k, b); },
    koniec(k, b) { if (b.stat.poszkodowani > b.f.lim) return { ok: false, t: 'Rannych jest za wielu. Teraz każda strona ma kogoś do pomszczenia.' }; const a = wrogowie(b, 1).length, c = wrogowie(b, 3).length; if ((!a || !c) && b.stat.przekonani >= 3 && b.f.fale.every(f => f.jest)) return { ok: true, t: 'Jedna strona poszła do domu, druga nie ma się z kim bić.' }; if (b.runda > b.max) return b.stat.przekonani >= 3 ? { ok: true, t: 'Zmierzch. Obie strony spojrzały na zegarki i poszły na kolację.' } : { ok: false, t: 'Zmierzch. Nikt nie poszedł do domu, obie strony rozbiły namioty.' }; return null; },
    cele: (k, b) => [{ t: 'Doprowadź do zmierzchu albo rozejścia', tekst: b ? `runda ${Math.min(b.runda, b.max)} z ${b.max}` : `${lv(k, SC.srodek.max)} rund`, ok: !!b && b.koniec > 0, p: b ? (b.runda - 1) / b.max : 0 }, { t: 'Ranni po obu stronach', tekst: `${b ? b.stat.poszkodowani : 0}, limit ${b ? b.f.lim : lv(k, SC.srodek.lim)}`, ok: !!b && b.koniec > 0, zle: !!b && b.stat.poszkodowani >= b.f.lim, p: b ? 1 - b.stat.poszkodowani / (b.f.lim + 1) : 1 }, { t: 'Odesłani do domu', jest: b ? b.stat.przekonani : 0, cel: 3, ok: !!b && b.stat.przekonani >= 3 }, { t: 'Najwyżej jedna osoba ranna po obu stronach', ok: !!b && b.koniec > 0 && b.stat.poszkodowani < 2, zle: !!b && b.stat.poszkodowani > 1, tekst: b && b.stat.poszkodowani > 1 ? 'przepadło' : 'na złoto', p: 0, dod: 1 }],
    zloto: (k, b) => b.stat.poszkodowani < 2,
    bot(k, b, j) {
      for (let n = 0; n < 6 && trwa(k) && akt(j); n++) {
        const W = b.j.filter(q => akt(q) && (q.s === 1 || q.s === 3)); if (!W.length) return true; const pr = CZYNY.przekonaj.cele(b, j).map(i => kto(b, i)).sort((x, y) => szansaRozmowy(b, j, y) - szansaRozmowy(b, j, x) || x.id - y.id); if (pr.length && j.pa >= 5) { if (czyn(k, j.id, 'przekonaj', pr[0].i).ok) continue; }
        if (j.dymy > 0 && j.pa >= 3 && (j.pa < 9 || j.mowil === b.runda)) { let naj = null; for (const i of CZYNY.dym.cele(b, j)) { if (b.dym[i]) continue; let v = 0; const kola = new Set(wokol(b, i, 1)); for (const a of W) for (const c of W) if (a.s === 1 && c.s === 3 && odl(b, a.i, c.i) <= 9 && zaslona(b, a.i, c.i) < 2 && linia(geo(b), a.i, c.i, 0.001).some(q => kola.has(q))) v++; if (v > (naj ? naj.v : 1)) naj = { v, i }; } if (naj && czyn(k, j.id, 'dym', naj.i).ok) continue; }
        const mine = akNasi(b).indexOf(j) % 2 ? 3 : 1, cel = W.filter(q => q.s === mine).length ? W.filter(q => q.s === mine) : W, R = zasieg(b, j), D = dojazd(b, cel.map(q => q.i), j); let nn = null; for (const h of [j.i].concat(R.l)) { const bl = j.mowil !== b.runda && cel.some(q => odl(b, q.i, h) <= 2 && zaslona(b, q.i, h) < 2), v = (bl && j.pa - R.k[h] >= 5 ? 5 : bl ? 2 : 0) - D[h] / 10 - R.k[h] * 0.05 + oslona(b, h) * 0.003; if (!nn || v > nn.v + 1e-9) nn = { v, h }; } if (nn.h === j.i) break; if (jedz(k, b, j, nn.h, R) === 'nie') break;
      } return true;
    },
    zaplata: () => [['Urząd gubernatora: stanie pośrodku', 4000]],
    po(k, b) { const g = k.g; g.f.strona = 'srodek'; const ok = b.stat.poszkodowani <= 1; g.ref.push({ od: 'Wójt Miriam Kosta, Dolne Sady', kto: 'sady', ok, t: ok ? 'Poszliśmy do domu. Jabłka same się nie zbiorą.' : 'Rozdzieliliście nas trochę za późno.' }); g.ref.push({ od: 'Dyrektor Viktor Salamon, kopalnia', kto: 'kopalnia', ok, t: ok ? 'Straty: jeden dzień roboczy. Do przyjęcia.' : 'Moi ludzie leżą w szpitalu i czytają o tym w gazecie.' }); }
  };

  // --- 5. Zasadzka ---------------------------------------------------------------------------------------------------------------------------------------
  SC.wawoz = {
    n: 'Wąwóz Trzech Studni', mapa: 'wawoz', max: [13, 12, 11, 11], pogoda: [['slonce', 4], ['mgla', 1], ['deszcz', 1]], ile: 7, szum: 0.12,
    uloz(k, b, sk) {
      const br = f => { const w = []; for (let i = 0; i < b.W * b.H; i++) { const c = i % b.W, r = b.lustro ? b.H - 1 - ((i / b.W) | 0) : (i / b.W) | 0; if (T[b.t[i]].k && f(c, r)) w.push(i); } return w; };
      b.f.wyj = [{ n: 'Przełęcz', op: 'krótko, ktoś tam zakopywał miny', l: br((c, r) => r === 0) }, { n: 'Droga', op: 'szybko, stoi karabin maszynowy', l: br((c, r) => c === 15 && r >= 5 && r <= 7) }, { n: 'Potok', op: 'po pas w wodzie, prawie bez wartowników', l: br((c, r) => r === 12) }]; b.f.wyszli = 0; b.f.ludzie = [];
      const s1 = pole(b, 3, 6), s2 = pole(b, 6, 7); b.o[pole(b, 4, 6)] = { t: 'wrak' }; b.o[pole(b, 6, 6)] = { t: 'wrak' }; for (const i of wokol(b, pole(b, 6, 6), 1)) b.dym[i] = 2; const P1 = wokol(b, s1, 2).filter(i => wolne(b, i)).sort((x, y) => odl(b, x, s1) - odl(b, y, s1) || x - y), P2 = wokol(b, s2, 2).filter(i => wolne(b, i) && !P1.slice(0, 5).includes(i)).sort((x, y) => odl(b, x, s2) - odl(b, y, s2) || x - y);
      const p2 = tasuj(k, sk), J = p2.map((id, x) => jOsoba(k, b, id, x % 2 ? P2[(x - 1) / 2] : P1[x / 2])); b.start = J.map(j => j.i); nowaJ(k, b, 2, 'ranny', P2[Math.floor(p2.length / 2)], { stan: 'stab', n: 'Inż. Lucjan Wei', ks: 'Inż. Wei', klucz: 'wei' }); nowaJ(k, b, 2, 'ranny', P1[Math.ceil(p2.length / 2)], { stan: 'stab', n: 'Kacper Bibi', ks: 'Kacper Bibi', klucz: 'kacper' });
      const z = k.g.umowa.zabrac || []; if (z.includes('amunicja')) J.forEach(j => { if (BRON[j.bron].luk) j.mag += 3; else j.zap += 1; }); else J.forEach(j => { if (j.zap > 1) j.zap--; }); if (z.includes('apteka')) J.forEach(j => { j.pierwsza = 1; }); if (z.includes('dymy')) J.forEach(j => { j.dymy = (j.dymy || 0) + 1; });
      for (const i of tasuj(k, br((c, r) => r <= 2 && r >= 0 && c >= 6 && c <= 10)).slice(0, 5)) if (!b.o[i]) b.o[i] = { t: 'mina', znana: k.g.f.strona === 'wies' || k.g.ref.some(q => q.kto === 'sady' && q.ok) ? 1 : 0 };
      const n = lv(k, ILE.wawoz), W = [['legionista', 6], ['szturmowiec', 3], ['legsnajper', 1]], l = losujSklad(k, n - 2, W, { legsnajper: 1 }), cz = podziel(l, 3); grupa(k, b, 1, ['legkaem'].concat(cz[0]), pole(b, 13, 5), { odd: 1, post: 1 }); grupa(k, b, 1, cz[1], pole(b, 9, 3), { odd: 2 }); grupa(k, b, 1, cz[2].concat(['oficer']), pole(b, 10, 9), { odd: 3 }); const of = b.j.find(j => j.typ === 'oficer'); if (of) of.n = 'Kapitan Odile Marsh';
      b.f.fale = [3, 5, 7, 9].map((r, x) => ({ r, i: pole(b, 0, 6), typy: losujSklad(k, lv(k, [1, 2, 2, 3]), [['legionista', 3], ['szturmowiec', 2]]), radio: x ? '' : 'Za nami też są. Zamykają worek.' }));
      wezDod(k, b, [{ typ: 'oficer', kogo: 3, t: 'Kapitan Marsh wziąć żywcem', zl: 1500 }, { typ: 'rzecz', rz: 'Rozkaz z podpisem Kralla', ik: '📜', i: wejscia(b, [[9, 7], [10, 6], [8, 4]]), t: 'Zabierz teczkę łącznika Legionu – jest w niej rozkaz', zl: 1000 }]);
      b.f.razem = J.length + 2; b.f.cel = Math.ceil(b.f.razem * lv(k, [0.6, 0.65, 0.66, 0.7]));
    },
    dobra: (k, b) => [0, 1, 2].every(x => { const D = dojazd(b, b.f.wyj[x].l, {}); return D[pole(b, 5, 6)] < 60; }),
    wstep: (k, b) => [['Pułkownik Krall', 'Dzień dobry. Legion nie lubi, gdy ktoś w branży pracuje taniej i uprzejmiej. Proszę zostać na miejscu.'], ['Halina', 'Trzy wyjścia: przełęcz, droga, potok. Inżynier Wei i Kacper nie chodzą, trzeba ich nieść. Ruszamy.']],
    krok(k, b, j) { if (j.s !== 0) return; if (!b.f.wyj.some(w => w.l.includes(j.i))) return; j.stan = 'poza'; b.f.wyszli++; b.f.ludzie.push(j.os); zd({ t: 'wyjscie', id: j.id }); if (j.niesie) { const q = jed(b, j.niesie); q.stan = 'poza'; q.wywieziony = 1; b.f.wyszli++; b.f.ludzie.push(q.os || q.klucz); j.niesie = 0; } },
    plan: (k, b, j) => ({ wC: j.post && b.runda < 5 ? 0.06 : 0.35, wS: 0.55 }),
    runda(k, b) { wejdzFala(k, b); },
    upadl(k, b, c) { if (c.oficer && c.stan === 'jeniec' && b.dod && b.dod.typ === 'oficer') b.dod.ok = 1; if (c.oficer && c.stan === 'jeniec') k.g.f.marsh = 1; },
    pusto: () => true,
    koniec(k, b) { const zyw = nasi(b).filter(akt).length; if (b.f.wyszli >= b.f.razem || !zyw || b.runda > b.max) return b.f.wyszli >= b.f.cel ? { ok: true, t: `Z wąwozu wyszło ${b.f.wyszli} z ${b.f.razem}. Samochody zostały.` } : { ok: false, t: `Z wąwozu wyszło ${b.f.wyszli} z ${b.f.razem}. To za mało, żeby dalej być firmą.` }; const st = b.j.filter(j => (j.os && j.s === 0 || j.klucz) && !['martwy', 'poza'].includes(j.stan)).length; if (b.f.wyszli + st < b.f.cel) return { ok: false, t: 'Za wiele osób już nie wyjdzie z wąwozu.' }; return null; },
    cele: (k, b) => [{ t: 'Ludzie poza wąwozem', jest: b ? b.f.wyszli : 0, cel: b ? b.f.cel : 6, ok: !!b && b.f.wyszli >= b.f.cel }, { t: 'Zostaje najwyżej jedna osoba', ok: !!b && b.f.wyszli >= b.f.razem - 1, tekst: b ? `${b.f.wyszli} z ${b.f.razem}` : 'na złoto', p: b ? b.f.wyszli / b.f.razem : 0, dod: 1 }],
    zloto: (k, b) => b.f.wyszli >= b.f.razem - 1,
    ogolne: (k, b) => (b.f.wyszli >= b.f.cel ? [{ id: 'odwrot', n: '🚐 Odjeżdżamy' }] : []),
    odwrot(k, b) { b.runda = b.max + 1; },
    bot(k, b, j) {
      if (b.f.kier === undefined) { const w = [0, 1, 2].map(x => { const D = dojazd(b, b.f.wyj[x].l, {}), kosz = nasi(b).reduce((a, q) => a + (D[q.i] || 60), 0) / nasi(b).length; return kosz + (x === 1 ? 14 : x === 0 ? (Object.values(b.o).some(o => o.t === 'mina' && o.znana) ? 1 : 7) : 2); }); b.f.kier = w.indexOf(Math.min(...w)); }
      const cel = b.f.wyj[b.f.kier].l, lez = b.j.filter(q => lezy(q) && q.s !== 1 && !b.j.some(x => x.niesie === q.id)); if (!j.niesie && lez.length) { const Z = znani(b, 0), nos = akNasi(b).filter(q => !q.niesie && q.bron !== 'kaem').sort((x, y) => Math.min(...lez.map(l => odl(b, l.i, x.i))) - Math.min(...lez.map(l => odl(b, l.i, y.i))) || x.id - y.id).slice(0, lez.length); if (nos.includes(j)) { const c = lez.slice().sort((x, y) => odl(b, x.i, j.i) - odl(b, y.i, j.i) || x.id - y.id)[0]; if (podejdz(k, b, j, c.i, 'podnies', { wS: 0.25 }) && !(akt(j) && j.niesie && j.pa > 1)) return true; } }
      if (j.niesie) { const n = plan(b, j, { cele: cel, wC: 0.9, wA: 0, wS: 0.4 }, znani(b, 0)); if (n.h !== j.i) jedz(k, b, j, n.h, n.R); return true; }
      const nios = akNasi(b).some(q => q.niesie), D = dojazd(b, cel, j), zost = b.max - b.runda; if (!nios && !lez.length || D[j.i] / 8 > zost - 1) { const n = plan(b, j, { cele: cel, wC: 0.75, wA: 0.5, wS: 0.5 }, znani(b, 0)); if (n.h !== j.i) { jedz(k, b, j, n.h, n.R); if (!akt(j) || !trwa(k)) return true; } return { cele: cel, wC: 0.6, wS: 0.55 }; }
      return { cele: cel, wC: 0.38, wS: 0.65 };
    },
    zaplata: k => ((k.g.umowa.zabrac || []).includes('kaseta') ? [['Kaseta wyniesiona z samochodu', 3000]] : []).concat([['Ubezpieczenie dwóch samochodów (po odwołaniu)', 2500]]),
    po(k, b) { const g = k.g; g.f.wei = b.f.ludzie.includes('wei') ? 1 : 0; g.f.kacper = b.f.ludzie.includes('kacper') ? 1 : 0; g.f.rozkaz = b.dod && b.dod.typ === 'rzecz' && b.dod.ok ? 1 : 0; for (const j of nasi(b)) if (j.stan !== 'poza' && j.stan !== 'martwy') { j.niewola = 1; } g.ref.push({ od: 'Teodora Bibi, pralnia na parterze', kto: 'bibi', ok: !!g.f.kacper, t: g.f.kacper ? 'Kacper wrócił. Brudny, ale to umiem naprawić.' : 'Mój bratanek nie wrócił na kolację. Talerz stoi.' }); }
  };

  // --- 6. Most -------------------------------------------------------------------------------------------------------------------------------------------
  SC.most = {
    n: 'Przeprawa pod Harran', mapa: 'most', max: [15, 14, 13, 13], pogoda: [['slonce', 4], ['deszcz', 2], ['mgla', 1]], ile: 7, szum: 0.1,
    uloz(k, b, sk) {
      const g = k.g, u = g.umowa; if (u.czas === 'premia') b.max -= 2; b.f.most = [pole(b, 7, 6), pole(b, 8, 6)]; b.f.przesla = u.ponton === 'tak' ? 4 : 2; b.f.licznik = 0; b.f.rozbrojone = 0; b.f.flaga = pole(b, 11, 6); b.o[b.f.flaga] = { t: 'flaga' }; b.f.trzyma = 0;
      for (const [c, r] of [[6, 6], [9, 6], [8, 5]]) { const i = pole(b, c, r); if (b.t[i] === '~') { continue; } b.o[i] = { t: 'ladunek' }; } b.o[b.f.most[0]] = { t: 'ladunek' };
      b.start = []; for (let i = 0; i < b.W * b.H; i++) if (i % b.W <= 2 && wolne(b, i)) b.start.push(i); nowaJ(k, b, 0, 'ciezarowka', pole(b, 0, 6), { ks: 'Agregat', znany: 1, hp: 28, maxhp: 28, waga: 0.6 }); postawEkipe(k, b, sk, b.start.slice().sort((x, y) => odl(b, x, pole(b, 2, 6)) - odl(b, y, pole(b, 2, 6)) || x - y));
      const n = lv(k, ILE.most), l = losujSklad(k, n - 2, [['legionista', 6], ['szturmowiec', 3], ['legsnajper', 1], ['legmoz', KG.POZIOMY[k.poz].nr ? 2 : 0.01]], { legsnajper: 1, legmoz: 1 }), cz = podziel(l, 2); grupa(k, b, 1, ['legkaem'].concat(cz[0]), pole(b, 10, 5), { odd: 1, post: 1 }); grupa(k, b, 1, cz[1].concat(['oficer']), pole(b, 11, 8), { odd: 2, post: 1 }); const of = b.j.find(j => j.typ === 'oficer'); of.n = 'Porucznik Bram Toth';
      const poj = grupa(k, b, 1, ['pancerka'], pole(b, 14, 6), { odd: 3 })[0]; if (poj) poj.czeka = 4; if (u.rozpoznanie === 'tak') { b.f.zwiad = 1; wrogowie(b).forEach(j => { j.znak = 2; }); }
      b.f.fale = [{ r: 7, i: pole(b, 15, 6), typy: losujSklad(k, lv(k, [1, 2, 3, 3]), [['legionista', 1]]), radio: 'Na drodze za rzeką nowy oddział.' }];
      wezDod(k, b, [{ typ: 'rzecz', rz: 'Skrzynka z lekami', ik: '💊', i: wejscia(b, [[1, 8], [13, 7], [14, 8]]).slice(1), t: 'Zabierz leki z posterunku za rzeką', zl: 800 }, { typ: 'oficer', kogo: 2, t: 'Porucznika Totha wziąć żywcem', zl: 1200 }, { typ: 'bezran', t: 'Nikt z ekipy nie pada', zl: 1000 }]);
    },
    dobra: (k, b) => dojazd(b, [pole(b, 6, 2)], { pojazd: 1 })[pole(b, 0, 6)] < 60,
    wstep: (k, b) => [[k.g.f.wei ? 'Inż. Lucjan Wei' : 'Gubernator', k.g.f.wei ? `Most znam, sam liczyłem przęsła. Ktoś dołożył cztery ładunki. Przęseł pontonu macie: ${b.f.przesla}. Rzeka ma dwa pola szerokości.` : `Na moście są cztery ładunki. Kto wejdzie na most, uruchomi zegar. Przęseł pontonu: ${b.f.przesla}, rzeka ma dwa pola.`], ['Halina', 'Agregat dla szpitala musi stanąć po drugiej stronie, przy fladze. Pancerkę bierzemy z boku albo ładunkiem.']],
    daleko: (b, i) => i % b.W >= 9,
    krok(k, b, j) { if (j.s === 0 && !b.f.licznik && !b.f.wysadzony && (b.f.most.includes(j.i) || b.f.most.some(i => odl(b, i, j.i) <= 1))) { b.f.licznik = b.runda + 3; radio(b, 'Porucznik Toth', 'Są przy moście. Uzbroić. Trzy rundy.'); zd({ t: 'uwaga', i: b.f.most[0], tx: 'Zegar ruszył: 3 rundy' }); } },
    plan(k, b, j) { if (j.czeka && b.runda < j.czeka && !znani(b, 1).length) return { cele: [j.i], wC: 1 }; return { cele: b.f.licznik || b.runda > 5 ? [b.f.flaga].concat(znani(b, 1).map(q => q.i)) : [b.f.flaga], wC: j.post ? (odl(b, j.i, b.f.flaga) > 3 ? 0.4 : 0.08) : 0.25, wS: 0.6, sztywno: !!j.post, kara: i => (i % b.W < 9 && !b.f.wysadzony ? 0.6 : 0) }; },
    runda(k, b) {
      wejdzFala(k, b); const lad = Object.keys(b.o).filter(i => b.o[i].t === 'ladunek').map(Number);
      if (b.f.licznik && b.runda >= b.f.licznik && !b.f.wysadzony) { b.f.wysadzony = 1; if (lad.length >= 2) { for (const i of b.f.most) { zd({ t: 'wybuch', i, r: 1 }); const q = kto(b, i); if (q) rana(k, b, q, 99, null); delete b.o[i]; teren(b, i, '~'); } for (const i of lad) delete b.o[i]; b.f.zerwany = 1; radio(b, 'Porucznik Toth', 'Mostu nie ma. Dobranoc.'); if (!b.f.przesla) b.f.przesla = 2; } else { for (const i of lad) delete b.o[i]; radio(b, 'Porucznik Toth', 'Naciskam. Naciskam jeszcze raz. Kto liczył te ładunki?'); } }
      const f = b.f.flaga, my = akNasi(b).filter(j => odl(b, j.i, f) <= 2).length, on = wrogowie(b).filter(j => odl(b, j.i, f) <= 1).length; if (my >= 2 && !on) { b.f.trzyma++; zd({ t: 'uwaga', i: f, tx: `Przyczółek: ${Math.min(2, b.f.trzyma)} z 2` }); } else if (b.f.trzyma < 2) b.f.trzyma = 0;
    },
    upadl(k, b, c) { if (c.oficer && c.stan === 'jeniec') { k.g.f.toth = 1; if (b.dod && b.dod.typ === 'oficer') b.dod.ok = 1; } },
    koniec(k, b) { const c = b.j.find(j => j.typ === 'ciezarowka'); if (!akt(c)) return { ok: false, t: 'Agregat leży na drodze w trzech kawałkach. Szpital zostaje przy świecach.' }; const za = c.i % b.W >= 9; if (za && b.f.trzyma >= 2) return { ok: true, t: `Agregat stoi za rzeką i mruczy. ${b.f.zerwany ? 'Most dopiszą do kosztorysu.' : 'Most też stoi.'}` }; if (b.runda > b.max) return { ok: false, t: 'Kończy się noc, a agregat dalej jest po złej stronie rzeki.' }; return null; },
    cele(k, b) { const c = b && b.j.find(j => j.typ === 'ciezarowka'), za = c && akt(c) && c.i % b.W >= 9; return [{ t: 'Agregat za rzeką', ok: !!za, tekst: za ? 'tak' : 'jeszcze nie', p: c ? Math.min(1, (c.i % b.W) / 9) : 0, zle: !!c && c.hp < 8 }, { t: 'Przyczółek przy fladze (2 osoby, 2 rundy)', jest: b ? Math.min(2, b.f.trzyma) : 0, cel: 2, ok: !!b && b.f.trzyma >= 2 }, { t: 'Most ocalał', ok: !!b && !b.f.zerwany && (b.koniec > 0 || (b.f.licznik > 0 && !!b.f.wysadzony)), zle: !!b && !!b.f.zerwany, tekst: b && b.f.zerwany ? 'zerwany' : 'na złoto', dod: 1, p: 0 }]; },
    zloto: (k, b) => !b.f.zerwany,
    bot(k, b, j) {
      const lad = Object.keys(b.o).filter(i => b.o[i].t === 'ladunek').map(Number), Z = znani(b, 0), za = [pole(b, 9, 5), pole(b, 9, 6), pole(b, 9, 7)], zer = b.f.zerwany;
      if (j.typ === 'ciezarowka') { const ost = b.max - b.runda, R = zasieg(b, j), cel = zer ? (b.f.bp ? [b.f.bp[1]] : []) : [b.f.flaga]; const wolna = zer ? b.f.bp && b.t[b.f.bp[1]] === 'n' && b.t[b.f.bp[0]] === 'n' : lad.length < 2 && (akNasi(b).some(q => q.i % b.W >= 9) || ost < 4); const D = dojazd(b, wolna ? [b.f.flaga] : zer && b.f.bp ? [b.f.bp[2]] : [pole(b, 4, 6)], j); let n = null; for (const h of [j.i].concat(R.l)) { const v = -D[h] / 10 - (ost < 3 ? 0.15 : 0.8) * Math.min(1.5, zagrozenie(b, j, h, Z)); if (!n || v > n.v + 1e-9) n = { v, h }; } if (n.h !== j.i && cel) jedz(k, b, j, n.h, R); return true; }
      if (zer && !b.f.bp) { let nj = null; for (let i = 0; i < b.W * b.H; i++) if (b.t[i] === '~' && i % b.W === 7) for (const n2 of sasiedzi(b, i)) if (b.t[n2] === '~' && n2 % b.W === 8) for (const n3 of sasiedzi(b, n2)) if (n3 % b.W === 9 && T[b.t[n3]].p) for (const n0 of sasiedzi(b, i)) if (n0 % b.W === 6 && T[b.t[n0]].p) { const v = odl(b, n0, pole(b, 5, 6)) + T[b.t[n0]].p; if (!nj || v < nj.v) nj = { v, p: [i, n2, n0] }; } b.f.bp = nj ? nj.p : null; }
      const blisko2 = Z.filter(c => c.bron && odl(b, c.i, j.i) <= 5).length; if (!zer && lad.length > 1) { const wol = akNasi(b).filter(q => q.bron !== 'kaem' && q.bron !== 'snajper' && q.bron !== 'mozdzierz').sort((x, y) => (y.sap ? 1 : 0) - (x.sap ? 1 : 0) || odl(b, x.i, b.f.most[0]) - odl(b, y.i, b.f.most[0]) || x.id - y.id).slice(0, 2), x = wol.indexOf(j), gotowi = akNasi(b).filter(q => odl(b, q.i, b.f.most[0]) <= 4).length >= 4 || b.runda >= 5; if (x >= 0 && gotowi) { const cel = lad.slice().sort((p, q) => odl(b, p, j.i) - odl(b, q, j.i) || p - q)[Math.min(x, lad.length - 1)]; for (let q = 0; q < 3 && trwa(k) && akt(j) && b.o[cel]; q++) if (!podejdz(k, b, j, cel, 'rozbroj', { wS: 0.3 })) break; if (!trwa(k) || !akt(j) || j.pa < 3) return true; } if (!gotowi) return { cele: [pole(b, 5, 6), pole(b, 5, 7), pole(b, 5, 5)], wC: 0.4, wS: 0.7 }; }
      if (zer && b.f.bp && b.f.przesla > 0) { const cel = b.t[b.f.bp[0]] === '~' ? b.f.bp[0] : b.t[b.f.bp[1]] === '~' ? b.f.bp[1] : null, bud = akNasi(b).filter(q => q.bron !== 'kaem').sort((x, y) => (y.sap ? 6 : 0) - (x.sap ? 6 : 0) + odl(b, x.i, b.f.bp[2]) - odl(b, y.i, b.f.bp[2]) || x.id - y.id).slice(0, 2); if (cel !== null && bud.includes(j)) { podejdz(k, b, j, cel, 'przeslo', { wS: 0.3 }); return true; } }
      if (Z.some(c => c.typ === 'pancerka') && j.lad > 0) { const c = Z.find(q => q.typ === 'pancerka'); if (odl(b, c.i, j.i) <= 4 && podejdz(k, b, j, c.i, 'ladunek', { wS: 0.2 })) return true; }
      const mozna = lad.length < 2 || zer, wC = mozna ? (b.max - b.runda < 6 ? 0.45 : 0.32) : 0.12; return { cele: mozna ? [b.f.flaga] : za, wC: blisko2 > 2 ? wC * 0.5 : wC, wS: 0.7 };
    },
    zaplata: (k, b) => [['Gubernator: dostawa agregatu', 6000]].concat(k.g.umowa.czas === 'premia' ? [['Premia za termin', 2500]] : [], b.f.zerwany ? [['Potrącenie za most', -900]] : []),
    po(k, b) { k.g.f.most = b.f.zerwany ? 0 : 1; k.g.ref.push({ od: 'Szpital w Harran', kto: 'harran', ok: !b.f.zerwany || straty(b) === 0, t: b.f.zerwany ? 'Prąd jest. Mostu nie ma. Pacjenci pływają łodzią.' : 'Prąd jest, most jest. Zoperowaliśmy trzy osoby pod lampą zamiast pod oknem.' }); }
  };

  // --- 7. Miasto nocą --------------------------------------------------------------------------------------------------------------------------------------
  SC.noc = {
    n: 'Stare Miasto', mapa: 'noc', max: [18, 17, 16, 16], noc: true, ile: 5, szum: 0.04,
    uloz(k, b, sk) {
      const g = k.g, u = g.umowa, inf = u.informator || []; b.f.cicho = 1; b.f.alarm = 0; b.f.uratowani = 0; b.f.van = pole(b, 0, 12); b.o[b.f.van] = { t: 'van' }; b.f.dzwony = 5; b.f.dzwonyL = [5, 10, 14]; if (inf.includes('dozorca')) b.f.plan = 1;
      const domy = [[6, 1], [11, 6], [13, 9], [8, 9], [2, 5]], w = tasuj(k, domy).slice(0, 2); b.f.domy = domy.map(([c, r]) => pole(b, c, r)); b.f.prawdziwe = w.map(([c, r]) => pole(b, c, r)); b.f.wiemy = inf.includes('kelner') ? 1 : 0;
      let L4 = [['Feliks Grum', 'Wieża zamknięta. Kontrolera wyprowadzono.'], [g.f.strona === 'kopalnia' ? 'Viktor Salamon' : 'Miriam Kosta', g.f.strona === 'kopalnia' ? 'Czy to się da wrzucić w koszty?' : 'Miodu już nie mam. Zabrali do przesłuchania.'], [g.f.wei ? 'Lucjan Wei' : 'Siostra Jolanda', g.f.wei ? 'Znowu wy. Dobrze.' : 'Mogę iść sama. Za panami.'], [g.f.kacper ? 'Notariusz Fenn' : 'Kacper Bibi', g.f.kacper ? 'Proszę uważać na pieczęć.' : 'Ciocia bardzo zła?']];
      L4 = tasuj(k, L4); L4.forEach(([n, kw], x) => { const i = b.f.prawdziwe[x >> 1], q = [i].concat(sasiedzi(b, i).filter(z => b.t[z] === 'b')); const m = q.find(z => !b.j.some(j => j.i === z)); nowaJ(k, b, 2, 'zakladnik', m === undefined ? wolneObok(b, i) : m, { n, ks: n, kw, stan: 'czeka', widac: b.f.wiemy, klucz: n }); });
      b.start = wokol(b, pole(b, 1, 12), 3).filter(i => wolne(b, i) && i !== b.f.van && i % b.W <= 3); postawEkipe(k, b, sk, b.start.slice().sort((x, y) => odl(b, x, b.f.van) - odl(b, y, b.f.van) || x - y));
      const n = lv(k, ILE.noc); b.f.prawdziwe.forEach((i, x) => { const m = sasiedzi(b, i).filter(z => T[b.t[z]].k && wolne(b, z))[0]; if (m !== undefined) nowaJ(k, b, 1, 'straznik', m, { odd: 1, spok: 1, obraca: x % 2 ? 1 : -1, kier: rzut(k, 0, 5) }); });
      const TR = [[[3, 3], [13, 3]], [[4, 4], [4, 9], [8, 8]], [[8, 4], [8, 12]], [[14, 4], [12, 8], [9, 4]], [[15, 8], [6, 8]], [[12, 11], [12, 4]], [[6, 12], [14, 12]], [[9, 3], [4, 3], [4, 8]]]; tasuj(k, TR).slice(0, Math.max(1, n - 2)).forEach((t, x) => { const tr = wejscia(b, t).map(i => (T[b.t[i]].k ? i : wolneObok(b, i))), i = wolne(b, tr[0]) ? tr[0] : wolneObok(b, tr[0]); if (odl(b, i, b.f.van) < 5) return; nowaJ(k, b, 1, 'straznik', i, { odd: 2 + x, spok: 1, trasa: tr, nt: 1, kier: kierunek(b, i, tr[1]) }); });
      const of = b.j.find(j => j.typ === 'straznik' && j.trasa); if (of) { of.oficer = 1; of.n = 'Sierżant Reyes'; of.bron = 'pm'; of.mag = of.magmax = 6; }
      b.sw = tasuj(k, [[4, 4], [8, 8], [12, 4], [12, 8], [4, 8], [9, 3], [8, 12]]).slice(0, inf.includes('elektryk') ? 2 : 5).map(([c, r]) => pole(b, c, r)); b.sw.forEach(i => { if (!b.o[i]) b.o[i] = { t: 'lampa' }; });
      wezDod(k, b, [{ typ: 'rzecz', rz: 'Rejestr zakładników', ik: '📒', i: wejscia(b, [[14, 5], [6, 5], [11, 2]]), t: 'Zabierz rejestr – są w nim inne nazwiska', zl: 1000 }, { typ: 'cisza', t: 'Bez alarmu', zl: 1500 }, { typ: 'jency', ile: 3, t: 'Obezwładnij i zabierz 3 strażników', zl: 900 }]);
    },
    dobra: (k, b) => b.f.prawdziwe.every(i => dojazd(b, [b.f.van], {})[i] < 60) && b.j.filter(j => j.typ === 'zakladnik').every(j => b.t[j.i] === 'b'),
    wstep: (k, b) => [['Pani Bibi', `Pożyczyłam wam furgonetkę „Pralnia Bibi, odbiór nocny”. ${b.f.wiemy ? 'Kelner narysował na serwetce, w których domach siedzą.' : 'Domów pod kluczem jest pięć. Ludzie siedzą w dwóch.'}`], ['Halina', `Dzwony biją w rundach ${b.f.dzwonyL.join(', ')}. Wtedy nikt nic nie słyszy. Kto zauważy nas i przeżyje turę, podniesie alarm.`]],
    plan: () => ({ wC: 0.45, wS: 0.45 }),
    alarm(k, b) { radio(b, b.gl, 'Alarm. Koniec chodzenia na palcach.'); b.f.koniecCzasu = b.runda + lv(k, [7, 6, 6, 5]); b.f.fale = [2, 4, 6].map(r => ({ r: b.runda + r, i: tasuj(k, [pole(b, 15, 0), pole(b, 15, 12), pole(b, 8, 0)])[0], typy: losujSklad(k, lv(k, [1, 1, 2, 2]), [['legionista', 2], ['straznik', 3]]) })); },
    krok(k, b, j) { if (j.s === 0) for (const q of b.j) if (q.stan === 'czeka' && !q.widac && odl(b, q.i, j.i) <= 2) { q.widac = 1; radio(b, imie(j), 'Są tutaj. Drzwi od podwórza.'); } if (j.typ === 'zakladnik' && odl(b, j.i, b.f.van) <= 1) { j.stan = 'poza'; b.f.uratowani++; zd({ t: 'wyjscie', id: j.id }); (b.f.kto = b.f.kto || []).push(j.klucz); } },
    runda(k, b) { wejdzFala(k, b); const n = b.f.dzwonyL.find(r => r >= b.runda + 1); b.f.dzwony = n || 0; if (n === b.runda + 1) radio(b, 'Kościół', 'Bim. Bam. Bim. Bam.'); if (b.f.alarm && b.runda >= b.f.koniecCzasu) for (const q of b.j) if (q.stan === 'czeka') { q.stan = 'wylaczony'; q.wywiezli = 1; b.stat.cywile++; radio(b, 'Radio', `${q.n}: wywieziono z miasta.`); } },
    koniec(k, b) { const zost = b.j.filter(j => j.typ === 'zakladnik' && (akt(j) || j.stan === 'czeka')).length; if (b.f.uratowani + zost < 3) return { ok: false, t: 'Zbyt mało zakładników może jeszcze wrócić.' }; if (!zost) return { ok: true, t: `Furgonetka pralni odjechała. W koszach na bieliznę: ${b.f.uratowani} ${KG.odmiana(b.f.uratowani, 'osoba', 'osoby', 'osób')}.` }; if (b.runda > b.max) return b.f.uratowani >= 3 ? { ok: true, t: 'Trzy osoby wróciły. Czwarta została w mieście.' } : { ok: false, t: 'Świt. W świetle dnia kosze na bieliznę nikogo nie oszukają.' }; return null; },
    cele: (k, b) => [{ t: 'Zakładnicy w furgonetce', jest: b ? b.f.uratowani : 0, cel: 3, ok: !!b && b.f.uratowani >= 3 }, { t: 'Wszyscy czworo', ok: !!b && b.f.uratowani >= 4, tekst: b ? `${b.f.uratowani} z 4` : 'na złoto', p: b ? b.f.uratowani / 4 : 0, dod: 1 }],
    zloto: (k, b) => b.f.uratowani >= 4,
    ogolne: (k, b) => (b.f.uratowani >= 3 ? [{ id: 'odwrot', n: '🚐 Odjeżdżamy' }] : []),
    odwrot(k, b) { b.runda = b.max + 1; },
    bot(k, b, j) {
      const cicho = !b.f.alarm, St = cicho ? stozki(b) : {}, straz2 = cicho ? b.j.filter(q => akt(q) && q.spok && widoczny(b, 0, q)) : [], kd = i => (St[i] ? 9 : 0) + (cicho && jasno(b, i) ? 3 : 0) + (straz2.some(q => odl(b, q.i, i) <= 2) ? 2 : 0), kp = i => (St[i] ? 4 : 0) + (cicho && jasno(b, i) ? 0.6 : 0) + (cicho && straz2.some(q => odl(b, q.i, i) <= 2 && rozn(q.kier, kierunek(b, q.i, i)) <= 1) ? 0.8 : 0) - (cicho && T[b.t[i]].kryj ? 0.25 : 0);
      if (j.typ === 'zakladnik') { const n = plan(b, j, { cele: sasiedzi(b, b.f.van), wC: 0.75, wA: 0, wS: 0.4, kara: kp, karaDrogi: kd }, znani(b, 0)); if (n.h !== j.i) jedz(k, b, j, n.h, n.R); return true; }
      if (cicho) { const c = b.j.filter(q => akt(q) && q.s === 1 && widoczny(b, 0, q)); for (const q of c.sort((x, y) => (y.czujny || 0) - (x.czujny || 0) || odl(b, x.i, j.i) - odl(b, y.i, j.i) || x.id - y.id)) { const R = zasieg(b, j), m = sasiedzi(b, q.i).filter(i => (i === j.i || R.l.includes(i)) && j.pa - R.k[i] >= 4 && (rozn(q.kier, kierunek(b, q.i, i)) >= 2 || q.czujny)).sort((x, y) => (rozn(q.kier, kierunek(b, q.i, y)) >= 2) - (rozn(q.kier, kierunek(b, q.i, x)) >= 2) || kp(x) - kp(y) || R.k[x] - R.k[y])[0]; if (m === undefined) continue; if (m !== j.i) jedz(k, b, j, m, R); if (trwa(k) && akt(j) && akt(q) && odl(b, j.i, q.i) === 1 && mozliwe(k, j.id).some(x => x.id === 'obezwl' && !x.blad && x.cele.includes(q.i))) czyn(k, j.id, 'obezwl', q.i); if (akt(q) && q.czujny && j.pa >= 3 && mozliwe(k, j.id).some(x => x.id === 'strzal' && !x.blad && x.cele.includes(q.i))) czyn(k, j.id, 'strzal', q.i); return true; }
        const gr = c.find(q => q.czujny); if (gr && j.pa >= 3 && mozliwe(k, j.id).some(x => x.id === 'strzal' && !x.blad && x.cele.includes(gr.i))) { czyn(k, j.id, 'strzal', gr.i); if (j.pa >= 3 && akt(gr) && trwa(k) && mozliwe(k, j.id).some(x => x.id === 'strzal' && !x.blad && x.cele.includes(gr.i))) czyn(k, j.id, 'strzal', gr.i); return true; } }
      const cz = b.j.filter(q => q.stan === 'czeka'), wid = cz.filter(q => q.widac), my = akNasi(b), nr = my.indexOf(j); let cele; if (wid.length) { const m = wid.slice().sort((x, y) => odl(b, x.i, j.i) - odl(b, y.i, j.i) || x.id - y.id); const c = b.f.wiemy && cz.length > 2 ? (m.find(q => odl(b, q.i, b.f.prawdziwe[nr % 2]) <= 1) || m[0]) : m[0]; if (podejdz(k, b, j, c.i, 'uwolnij', { wS: 0.4, kara: kd, karaPola: kp })) { return true; } cele = [c.i]; } else if (cz.length) { b.f.byl = b.f.byl || []; for (const i of b.f.domy) if (!b.f.byl.includes(i) && my.some(q => odl(b, q.i, i) <= 2)) b.f.byl.push(i); const d = b.f.domy.filter(i => !b.f.byl.includes(i)).sort((x, y) => odl(b, x, b.f.van) - odl(b, y, b.f.van) || x - y); cele = d.length ? [d[Math.min(nr % 2, d.length - 1)]] : b.f.domy; } else { const z = b.j.filter(q => q.typ === 'zakladnik' && akt(q)); cele = z.length ? z.map(q => q.i) : [b.f.van]; }
      if (cicho) { const n = plan(b, j, { cele, wC: 0.7, wA: 0, wS: 0.1, kara: kp, karaDrogi: kd }, []); if (n.h !== j.i) jedz(k, b, j, n.h, n.R); return true; } return { cele, wC: 0.3, wS: 0.6 };
    },
    zaplata: (k, b) => [['Rodziny i gmina: składka', 4200], [`Premia: ${b.f.uratowani} × 500 $`, b.f.uratowani * 500]],
    po(k, b) { const g = k.g; g.f.uratowani = b.f.uratowani; g.f.cicho = b.f.alarm ? 0 : 1; if ((b.f.kto || []).includes('Kacper Bibi')) g.f.kacper = 1; g.f.notariusz = (b.f.kto || []).includes('Notariusz Fenn') ? 1 : 0; g.ref.push({ od: 'Rodziny ze Starego Miasta', kto: 'miasto', ok: b.f.uratowani >= 4 || !b.f.alarm, t: b.f.uratowani >= 4 ? 'Czworo wróciło na śniadanie. Kosze na bieliznę oddamy wyprane.' : 'Troje wróciło. Przy stole jest puste krzesło.' }); }
  };
  DOD.cisza = { war: b => (b.f.alarm ? -1 : 1), kon: 1 };

  // --- 8a. Ulica Praczek ---------------------------------------------------------------------------------------------------------------------------------
  const ODDZIALY = [['Kapitan Odile Marsh', 'Kompania A'], ['Porucznik Bram Toth', 'Kompania B'], ['Sierżant Kosma Reyes', 'Kompania C'], ['Major Ulrich Stenz', 'Intendentura']];
  SC.ulica = {
    n: 'Ulica Praczek 9', mapa: 'ulica', max: [9, 10, 10, 11], pogoda: [['slonce', 3], ['deszcz', 2]], ile: 8, szum: 0.08,
    uloz(k, b, sk) {
      const g = k.g, pom = g.umowa.pomoc || [], biuro = [[6, 5], [7, 5], [8, 5], [7, 4]].map(([c, r]) => pole(b, c, r)); b.f.biuro = biuro; b.f.zajete = 0; b.o[biuro[1]] = { t: 'drzwi' }; const st = biuro[1]; b.umoc = wokol(b, st, 4).filter(i => T[b.t[i]].k && b.t[i] !== 'b'); b.robota = lv(k, [12, 9, 8, 7]) + (pom.includes('sady') ? 5 : 0); b.start = wokol(b, st, 3).filter(i => wolne(b, i) || b.t[i] === 'b'); b.start = b.start.filter(i => wolne(b, i)); postawEkipe(k, b, sk, b.start.slice().sort((x, y) => odl(b, x, st) - odl(b, y, st) || x - y)); const sr = wokol(b, st, 2).find(i => b.t[i] === 'c' && !b.o[i] && !kto(b, i)); b.o[sr === undefined ? biuro[3] : sr] = { t: 'skrzynia', ile: pom.includes('harran') ? 9 : 5 };
      if (pom.includes('omra')) grupa(k, b, 4, ['ochotnik', 'ochotnik', 'ochotnik'], st, { n: 'Ochotnik z Omry' }); if (pom.includes('miasto')) grupa(k, b, 4, ['ochotnik', 'ochotnik'], pole(b, 2, 5), { n: 'Sąsiad' }); if (pom.includes('kopalnia')) grupa(k, b, 4, ['ochroniarz', 'ochroniarz', 'palkarz'], pole(b, 12, 5), { n: 'Ochrona kopalni' }); if (pom.includes('sefu')) nasi(b).forEach(j => { j.pierwsza = 1; j.maxhp += 1; j.hp += 1; }); if (pom.includes('grum')) b.f.wieza = 1;
      const n = lv(k, ILE.ulica), wej = tasuj(k, [[4, 0], [11, 0], [0, 3], [14, 3], [0, 7], [14, 7], [5, 10], [10, 10]]).slice(0, 4), typy = losujSklad(k, n - 4, [['legionista', 6], ['szturmowiec', 4], ['legkaem', 1], ['legsnajper', 1]], { legkaem: 2, legsnajper: 1 }), cz = podziel(typy, 4), kto2 = ODDZIALY.filter((_, x) => !(x === 0 && g.f.marsh) && !(x === 1 && g.f.toth) && !(x === 2 && g.f.reyes)); b.f.oddzialy = [];
      cz.forEach((t, x) => { const o = kto2[x % kto2.length], brak = x >= kto2.length; b.f.oddzialy.push({ odd: x + 1, n: o[1], of: brak ? 'bez dowódcy' : o[0], ok: 1 }); const f = { r: [0, 2, 4, 6][x], i: pole(b, wej[x][0], wej[x][1]), typy: brak ? t : t.concat(['oficer']), odd2: x + 1, of: brak ? '' : o[0] }; if (!x) { SC.ulica.wejdz(k, b, f); f.jest = 1; } (b.f.fale = b.f.fale || []).push(f); }); for (const id of g.zdrajcy || []) if (b.f.fale[1]) b.f.zdrajca = id;
      wezDod(k, b, [{ typ: 'jency', ile: 4, t: 'Weź 4 jeńców – Legion płaci za każdego z powrotem', zl: 1200 }, { typ: 'bezran', t: 'Nikt z ekipy nie pada', zl: 1500 }, { typ: 'rzecz', rz: 'Szyld pralni', ik: '🧺', i: wejscia(b, [[5, 7], [9, 7], [4, 3]]), t: 'Zabierz z ulicy szyld pralni, pani Bibi prosi', zl: 900 }]);
    },
    wejdz(k, b, f) { const J = grupa(k, b, 1, f.typy, f.i, { odd: f.odd2 }); J.forEach(j => { if (j.oficer) j.n = f.of || j.n; if (KG.szansa(k, 0.3)) j.flanka = 1; }); if (b.f.zdrajca && f.odd2 === 2) { const o = osoba(k.g, b.f.zdrajca), z = zolnierz(k.g, b.f.zdrajca), q = grupa(k, b, 1, ['legionista'], f.i, { odd: 2, n: o.n, ks: o.ks })[0]; if (q) { q.cel = z.cel; q.hp = q.maxhp = z.hp; q.bron = z.bron === 'mozdzierz' ? 'karabin' : z.bron; q.mag = q.magmax = BRON[q.bron].mag; q.bylnasz = b.f.zdrajca; } } zd({ t: 'fala', i: f.i, ile: J.length }); },
    wstep: (k, b) => [['Pani Bibi', 'Na dole jest dwadzieścia osiem kilo cudzej pościeli. Proszę o tym pamiętać przy strzelaniu.'], ['Halina', 'Legion jest na umowach. Umowę każdego oddziału podpisuje dowódca. Nie ma dowódcy, nie ma komu podpisać.']],
    nastepna: b => (b.f.fale || []).filter(f => !f.jest).sort((x, y) => x.r - y.r)[0],
    plan: (k, b) => ({ cele: b.f.biuro, wC: 0.45, wS: 0.4 }),
    runda(k, b) {
      for (const f of b.f.fale) if (!f.jest && f.r <= b.runda + 1) { f.jest = 1; SC.ulica.wejdz(k, b, f); radio(b, 'Zwiad', `${b.f.oddzialy[f.odd2 - 1].n}, ${b.f.oddzialy[f.odd2 - 1].of === 'bez dowódcy' ? 'bez dowódcy' : 'dowodzi: ' + b.f.oddzialy[f.odd2 - 1].of}.`); } const n = SC.ulica.nastepna(b); if (n && b.f.wieza && n.r === b.runda + 2) { zd({ t: 'uwaga', i: n.i, tx: 'Stąd nadejdą' }); radio(b, 'Feliks Grum', 'Widzę ich z dachu. Wejdą tu za rundę.'); }
      const wr = wrogowie(b).filter(j => b.f.biuro.includes(j.i)).length, my = b.j.filter(j => akt(j) && swoi(0, j.s) && b.f.biuro.includes(j.i)).length; if (wr && !my) { b.f.zajete++; zd({ t: 'uwaga', i: b.f.biuro[1], tx: 'Są w biurze!' }); radio(b, 'Pani Bibi', 'W pralni są obcy mężczyźni i żaden nie ma kwitka!'); } else b.f.zajete = 0;
    },
    upadl(k, b, c) { if (!c.oficer || c.s !== 1) return; const o = b.f.oddzialy.find(x => x.odd === c.odd); if (o && o.ok) { o.ok = 0; radio(b, o.n, 'Kto teraz podpisze nam delegacje? Wracamy.'); for (const q of b.j) if (akt(q) && q.odd === c.odd) q.duch -= 22; } if (c.stan === 'jeniec') { if (c.n === ODDZIALY[0][0]) k.g.f.marsh = 1; if (c.n === ODDZIALY[1][0]) k.g.f.toth = 1; if (c.n === ODDZIALY[2][0]) k.g.f.reyes = 1; } },
    koniec(k, b) { if (b.f.zajete >= 2) return { ok: false, t: 'Legion siedzi w biurze i czyta nasze faktury na głos.' }; if (!wrogowie(b).length && b.f.fale.every(f => f.jest)) return { ok: true, t: 'Ulica pusta. Pani Bibi zamiata łuski.' }; if (b.runda > b.max) return { ok: true, t: 'Krall odwołał szturm. Umowy oddziałów wygasły o północy.' }; return null; },
    cele: (k, b) => [{ t: 'Utrzymaj biuro', tekst: b ? (b.koniec > 0 ? 'utrzymane' : `runda ${Math.min(b.runda, b.max)} z ${b.max}`) : `${lv(k, SC.ulica.max)} rund`, ok: !!b && b.koniec > 0, zle: !!b && b.f.zajete > 0, p: b ? (b.runda - 1) / b.max : 0 }, { t: 'Oddziały bez dowódcy', jest: b ? b.f.oddzialy.filter(o => !o.ok).length : 0, cel: 4, ok: !!b && b.f.oddzialy.every(o => !o.ok), dod: 1 }],
    zloto: (k, b) => b.f.oddzialy.every(o => !o.ok),
    bot(k, b, j) { const st = b.f.biuro[1], my = akNasi(b).filter(q => b.f.biuro.includes(q.i)); if (j.zap < 1 && j.mag < 3) { const s = Object.keys(b.o).find(i => b.o[i].t === 'skrzynia'); if (s && podejdz(k, b, j, +s, 'zasil')) return true; } const pil = !my.length || (my.length === 1 && my[0] === j), z = znani(b, 0), n = SC.ulica.nastepna(b); return { cele: b.f.biuro, wC: pil ? 0.7 : odl(b, j.i, st) > 3 ? 0.45 : 0.06, wS: 0.8, patrz: !z.length && n ? n.i : undefined }; },
    botUstaw(k, b) { for (const j of akNasi(b)) umocnij(k, 'worki', j.i); const st = b.f.biuro[1]; for (const i of b.umoc.slice().sort((x, y) => odl(b, x, st) - odl(b, y, st) || x - y)) if (b.robota > 0 && !kto(b, i) && T[b.t[i]].o < 30) umocnij(k, 'worki', i); },
    zaplata: k => [['Okup za jeńców Legionu', k.g.b.stat.jency * 100], ['Pani Bibi: zwrot za szybę', -120]], po() { /* ciąg dalszy w drugiej części */ }
  };

  // --- 8b. Magazyn numer 9 ---------------------------------------------------------------------------------------------------------------------------------
  SC.magazyn = {
    n: 'Magazyn numer 9', mapa: 'magazyn', max: [13, 12, 12, 11], pogoda: [['slonce', 3], ['deszcz', 2], ['mgla', 1]], ile: 7, szum: 0.12, bezLustra: 1,
    uloz(k, b, sk) {
      const g = k.g, pl = g.umowa.plan; b.f.odjazd = lv(k, [7, 6, 5, 5]) + (pl === 'dach' ? -1 : 0); b.f.wyjazd = [pole(b, 15, 6)]; const st = pl === 'dach' ? pole(b, 14, 1) : pole(b, 0, 6);
      b.start = wokol(b, st, 3).filter(i => wolne(b, i) && (pl === 'dach' ? (i / b.W | 0) <= 1 || i % b.W >= 15 : i % b.W <= 1)); postawEkipe(k, b, sk, b.start.slice().sort((x, y) => odl(b, x, st) - odl(b, y, st) || x - y)); if (g.f.f8 && g.f.f8.includes('kopalnia')) grupa(k, b, 4, ['ochroniarz', 'ochroniarz'], st, { n: 'Ochrona kopalni' });
      const auto = nowaJ(k, b, 1, 'sztabowka', pole(b, 9, 6), { odd: 9, spi: 0 }); auto.czeka = 1; nowaJ(k, b, 1, 'krall', pole(b, 10, 4), { odd: 9, spi: 1, prog: 6 }); let n = lv(k, ILE.magazyn); if (pl === 'papiery') n = Math.max(4, Math.round(n * 0.62)); if (g.f.zatarg) n++;
      const typy = losujSklad(k, n, [['legionista', 6], ['szturmowiec', 3], ['legkaem', 1], ['legsnajper', 1]], { legkaem: 1, legsnajper: 1 }), cz = podziel(typy, 4), w = [[10, 3], [5, 4], [5, 8], [12, 8]]; cz.forEach((t, x) => grupa(k, b, 1, t, pole(b, ...w[x]), { odd: x === 0 ? 9 : x + 1, spi: 1, prog: 6 })); if (KG.POZIOMY[k.poz].nr && pl !== 'dach') grupa(k, b, 1, ['pancerka'], pole(b, 13, 6), { odd: 5, spi: 1, prog: 8 });
      b.o[pole(b, 4, 8)] = { t: 'rzecz', n: 'Teczka z długami firm', ik: '🗂️', teczka: 1 }; wezDod(k, b, [{ typ: 'bezran', t: 'Nikt z ekipy nie pada', zl: 1500 }, { typ: 'jency', ile: 2, t: 'Weź 2 jeńców, którzy będą zeznawać', zl: 1000 }]);
    },
    wstep: (k, b) => [['Pułkownik Krall', 'Rozumiem, że pralnia nie jest na sprzedaż. Wyjeżdżam na spotkanie, proszę zostawić wizytówkę.'], ['Halina', `Jego wóz rusza w rundzie ${b.f.odjazd}. Zatrzymać wóz, wyjąć pułkownika. Teczka z długami leży w budynku na dole.`]],
    zabrano(k, b, j, o) { if (o.teczka) { b.f.teczka = 1; radio(b, imie(j), 'Mam teczkę. W środku połowa miasta, alfabetycznie.'); } },
    plan(k, b, j) { if (j.typ === 'sztabowka') return b.f.wsiadl ? { cele: b.f.wyjazd } : null; if (j.typ === 'krall') { const a = b.j.find(q => q.typ === 'sztabowka' && akt(q)); return { cele: a && b.runda >= b.f.odjazd - 1 ? [a.i] : [pole(b, 11, 4)], wC: a && b.runda >= b.f.odjazd - 1 ? 1.2 : 0.3, wS: 0.7, sztywno: 1 }; } const kr = b.j.find(q => q.typ === 'krall'); return { cele: j.odd === 9 && kr && akt(kr) ? [kr.i] : null, wC: j.odd === 9 ? 0.2 : 0.3, wS: 0.5 }; },
    runda(k, b) {
      const a = b.j.find(q => q.typ === 'sztabowka'), kr = b.j.find(q => q.typ === 'krall'); if (akt(a) && akt(kr) && !b.f.wsiadl && b.runda + 1 >= b.f.odjazd && odl(b, a.i, kr.i) <= 2) { b.f.wsiadl = 1; kr.stan = 'wauce'; radio(b, 'Pułkownik Krall', 'Jedziemy.'); zd({ t: 'uwaga', i: a.i, tx: 'Krall w wozie' }); } if (b.runda === b.f.odjazd - 2) radio(b, b.gl, 'Zapalili silnik.');
      if (akt(a) && b.f.wsiadl && b.f.wyjazd.includes(a.i)) { b.f.uciekl = 1; }
    },
    upadl(k, b, c) { if (c.typ === 'sztabowka') { const kr = b.j.find(q => q.typ === 'krall'); if (kr.stan === 'wauce') { kr.stan = 'ok'; const w = wolneObok(b, c.i, kr); kr.i = w >= 0 ? w : c.i; kr.hp = Math.max(4, kr.hp - 3); kr.ogien = 60; zd({ t: 'fala', i: kr.i, ile: 1 }); radio(b, 'Pułkownik Krall', 'To był wóz służbowy.'); } } if (c.typ === 'krall') { k.g.f.krall = c.stan === 'jeniec' ? 'jeniec' : 'ranny'; } },
    ucieczka: (b, i) => i % b.W === b.W - 1 || i < b.W || i >= b.W * (b.H - 1),
    koniec(k, b) { const kr = b.j.find(q => q.typ === 'krall'); if (b.f.uciekl || kr.stan === 'uciekl') return { ok: false, t: 'Krall pojechał na spotkanie. Jutro będzie miał nowy Legion i ten sam plan.' }; if (kr.stan === 'jeniec') return { ok: true, t: 'Pułkownik Krall oddał pistolet i poprosił o pokwitowanie.' }; if (kr.stan === 'wylaczony') return { ok: true, t: 'Pułkownik Krall jedzie do szpitala pod eskortą. Płaci sam.' }; if (b.runda > b.max) return { ok: false, t: 'Do magazynu jadą posiłki Legionu. Trzeba się wycofać.' }; return null; },
    cele: (k, b) => { const kr = b && b.j.find(q => q.typ === 'krall'), a = b && b.j.find(q => q.typ === 'sztabowka'); return [{ t: 'Zatrzymaj pułkownika Kralla', ok: !!kr && ['jeniec', 'wylaczony'].includes(kr.stan), tekst: !b ? '' : a && !akt(a) ? 'wóz stoi na dobre' : b.f.wsiadl ? 'jedzie do bramy!' : `wóz rusza w rundzie ${b.f.odjazd}`, p: a && !akt(a) ? 0.5 : 0, zle: !!b && !!b.f.wsiadl && !!a && akt(a) }, { t: 'Teczka z długami i Krall wzięty żywcem', ok: !!b && !!b.f.teczka && kr.stan === 'jeniec', zle: !!kr && kr.stan === 'wylaczony', tekst: b && b.f.teczka ? 'teczka jest' : 'na złoto', p: 0, dod: 1 }]; },
    zloto: (k, b) => !!b.f.teczka && k.g.f.krall === 'jeniec',
    bot(k, b, j) {
      const a = b.j.find(q => q.typ === 'sztabowka'), kr = b.j.find(q => q.typ === 'krall'), t = Object.keys(b.o).find(i => b.o[i].teczka); if (t !== undefined && akNasi(b).length > 4) { const n = najblizszy(b, akNasi(b).filter(q => q.bron !== 'kaem' && q.bron !== 'snajper'), +t, {}); if (n === j && !znani(b, 0).some(c => odl(b, c.i, +t) <= 2) && podejdz(k, b, j, +t, 'zabierz', { wS: 0.7 })) return true; }
      const cel = akt(kr) ? [kr.i] : [a.i], wid = akt(kr) && widoczny(b, 0, kr); if (akt(a) && j.lad > 0 && odl(b, a.i, j.i) <= 5 && podejdz(k, b, j, a.i, 'ladunek', { wS: 0.3 })) return true; return { cele: wid || !akt(kr) ? cel : [akt(a) ? a.i : pole(b, 11, 4)], wC: b.runda >= b.f.odjazd - 2 ? 0.5 : 0.3, wS: 0.62, chwyt: 60 };
    },
    zaplata: (k, b) => [['Nagroda gubernatora za pułkownika', 5000]].concat(b.f.teczka ? [['Długi z teczki, część odzyskana', 3000]] : []), po(k, b) { k.g.f.teczka = b.f.teczka ? 1 : 0; }
  };
  // Rozkazy ogólne scenariusza (start samolotu, odjazd)
  function ogolny(k, id) { const b = k.g.b, z = ruchOk(k); if (z) return nie(z); const D = S(b); if (b.faza !== 'gra' || !D.ogolne || !D.ogolne(k, b).some(x => x.id === id)) return nie('Jeszcze nie teraz'); D[id](k, b); return wynikRuchu(k); }

  // ==== 8. Biuro nad pralnią ==============================================================================================================================
  // Dokumenty rozdziałów: ogłoszenie z gazety, list klienta i klauzule umowy. typ: 'jedna' | 'kilka' (najwyżej max); czy(k) – kiedy klauzula w ogóle jest; blad(k) – dlaczego opcji nie da się wybrać
  const DOK = [null,
    { od: 'Dr Amina Sefu, klinika w Tel Mirah', ogl: '„Ochronimy wszystko. Dzwonić po 9.00. Pralnia na parterze, ochrona na piętrze, proszę nie mylić pięter.”', t: 'Trzy ciężarówki leków stoją w mieście od tygodnia. Droga ma dwadzieścia kilometrów i bandę, która nazywa się Złomiarze, bo bierze wszystko. Płacę po dostawie.',
      kl: [{ id: 'zaplata', t: 'Zapłata', o: [{ id: 'sztuka', n: 'Od ciężarówki', op: '1500 $ za każdą, która dojedzie' }, { id: 'ryczalt', n: 'Ryczałt', op: '1500 $ teraz, reszta (1700–2100 $) po robocie' }] }, { id: 'pora', t: 'Wyjazd', o: [{ id: 'poludnie', n: 'W południe', op: 'dobra widoczność, o jednego bandytę więcej' }, { id: 'swit', n: 'O świcie, we mgle', op: 'widać na 6 pól, bandyci też widzą na 6' }] }] },
    { od: 'Sołtyska Nana Omry, wieś Omra', ogl: '„Zamienię kozę na karabin maszynowy. Koza zdrowa. Omra, przy studni.”', t: 'Major Zygzak zapowiedział, że w piątek przejmie studnię i będzie sprzedawał bilety. Studnię kopał mój pradziadek. Biletów nie przewidział.',
      kl: [{ id: 'zaplata', t: 'Zapłata', o: [{ id: 'skladka', n: 'Składka wioski', op: '3300 $ i daktyle' }, { id: 'udzial', n: 'Udział w opłatach za wodę', op: '4900 $, robocizna −3, wieś to zapamięta' }] }, { id: 'pomoc', t: 'Ludzie z wioski', o: [{ id: 'worki', n: 'Noszą worki', op: 'robocizna +5' }, { id: 'strzelaja', n: 'Strzelają z wami', op: 'dwoje ochotników na wzgórzu' }] }] },
    { od: 'Konsulat, w imieniu osób oczekujących', ogl: '„Lotnisko Bele informuje, że wszystkie loty są opóźnione. Zwłaszcza ten ostatni.”', t: 'Milicja weszła do miasta. W budynkach lotniska siedzi kilkanaście osób, autobus wiezie następne, a samolot jest jeden. Baron Utz prosi, żeby zabrać też jego obrazy.',
      kl: [{ id: 'pas', t: 'Pas startowy', o: [{ id: 'krotki', n: 'Krótki', op: '14 miejsc, ląduje w 3. rundzie, odlatuje o 2 rundy wcześniej' }, { id: 'dlugi', n: 'Długi', op: '18 miejsc, ląduje w 5. rundzie' }] }, { id: 'skrzynie', t: 'Obrazy barona Utza', o: [{ id: 'nie', n: 'Skreślone', op: 'na pokład wchodzą tylko ludzie' }, { id: 'tak', n: 'Przyjęte', op: '1500 $ za skrzynię, każda zajmuje 2 miejsca' }] }] },
    { od: 'Troje klientów, ta sama dolina', ogl: '„Dolne Sady: miód, jabłka, protest. Kopalnia Salamon: praca od zaraz, własny kask.”', t: 'Kopalnia chce wiercić w sadzie. Sad nie chce. Obie strony zadzwoniły w odstępie godziny, a potem gubernator, który chciałby, żeby nic się nie stało.',
      kl: [{ id: 'strona', t: 'Dla kogo pracujemy', o: [{ id: 'wies', n: 'Dolne Sady', op: '2400 $ i miód. Zatrzymać spychacze.' }, { id: 'kopalnia', n: 'Kopalnia Salamon', op: '7500 $. Rozebrać barykady. Ludzie z zasadami odejdą.' }, { id: 'srodek', n: 'Gubernator', op: '4000 $. Stanąć między stronami, nie strzelać do nikogo.' }] },
        { id: 'amunicja', t: 'Amunicja', czy: k => k.g.umowa.strona === 'kopalnia', o: [{ id: 'ostra', n: 'Ostra', op: 'zwykłe rany, liczy się limit rannych' }, { id: 'gumowa', n: 'Gumowa', op: 'koszt 500 $: połowa obrażeń, więcej strachu, nikt nie trafia do szpitala' }] }, { id: 'sprzet', t: 'Sprzęt', czy: k => k.g.umowa.strona === 'srodek', o: [{ id: 'dymy', n: 'Granaty dymne', op: 'po 2 na osobę zamiast 1' }, { id: 'megafony', n: 'Megafony', op: 'rozmowa pewniejsza o 2 punkty od osoby' }] }] },
    { od: 'Brak zleceniodawcy', ogl: '„Legion, spółka z tradycjami, z ubolewaniem zawiadamia o zakończeniu działalności konkurencji. Data do uzupełnienia.”', t: 'To miał być zwykły powrót z przeglądu mostu, z inżynierem Weiem i Kacprem od pani Bibi. W wąwozie stało już dwadzieścia osób w jednakowych beretach. Samochody palą się od przodu. Z bagażnika zdążycie wyjąć dwie rzeczy.',
      kl: [{ id: 'zabrac', t: 'Co wyjmujecie z bagażnika', typ: 'kilka', max: 2, o: [{ id: 'amunicja', n: 'Skrzynię amunicji', op: '+1 magazynek dla każdego (bez niej: −1)' }, { id: 'apteka', n: 'Torby z opatrunkami', op: 'każdy opatruje na pewno' }, { id: 'dymy', n: 'Granaty dymne', op: '+1 dymny dla każdego' }, { id: 'kaseta', n: 'Kasetkę', op: '3000 $, jeśli wyjdziecie' }] }] },
    { od: 'Gubernator prowincji Harran', ogl: '„Szpital w Harran przyjmuje do zmierzchu. Po zmierzchu przyjmuje po omacku.”', t: 'Agregat dla szpitala stoi po złej stronie rzeki. Mostu pilnuje Legion i podłączył do niego przewody. Obiecałem prąd do rana, a rano obiecałem kawę.',
      kl: [{ id: 'ponton', t: 'Części pontonu', o: [{ id: 'nie', n: 'Dwa przęsła', op: 'starczy na jedną przeprawę' }, { id: 'tak', n: 'Cztery przęsła', op: 'koszt 900 $ (400 $, gdy liczy inżynier Wei)' }] }, { id: 'rozpoznanie', t: 'Rozpoznanie', o: [{ id: 'nie', n: 'Bez', op: 'zobaczycie na miejscu' }, { id: 'tak', n: 'Rybak z lornetką', op: 'koszt 500 $: przez dwie rundy widać wszystkich' }] }, { id: 'czas', t: 'Termin', o: [{ id: 'spokojnie', n: 'Do rana', op: 'bez premii' }, { id: 'premia', n: 'Przed wizytą prasy', op: '+2500 $, 2 rundy mniej' }] }] },
    { od: 'Rodziny ze Starego Miasta', ogl: '„Zaginęli: kontroler lotów, dwie osoby prywatne i jedna, która tylko stała obok. Legion prosi o cierpliwość.”', t: 'Legion trzyma czworo ludzi w Starym Mieście i chce za nich waszej koncesji. Znacie ich, każdy kiedyś podpisał wam rachunek. Miasto w nocy jest ciemne i echo ma dobre.',
      kl: [{ id: 'informator', t: 'Informatorzy, po 800 $', typ: 'kilka', max: 3, o: [{ id: 'kelner', n: 'Kelner', op: 'wie, w których domach siedzą', c: 800 }, { id: 'elektryk', n: 'Elektryk', op: 'gasi 3 z 5 lamp', c: 800 }, { id: 'dozorca', n: 'Dozorca', op: 'pokazuje, gdzie patrzą wszyscy strażnicy', c: 800 }] }] },
    { od: 'Pułkownik Ignatius Krall, Legion', ogl: '„Kupię pralnię z piętrem. Piętro może być zajęte.”', t: 'Proponuję przejęcie firmy z końcem tygodnia. W razie odmowy przyjdę po nią osobiście, z czterema oddziałami. Proszę zdjąć z balkonu pranie.',
      kl: [{ id: 'pomoc', t: 'Do kogo dzwonimy (najwyżej 3)', typ: 'kilka', max: 3, o: [{ id: 'omra', n: 'Omra', op: 'troje ochotników w obronie biura', kto: 'omra' }, { id: 'sady', n: 'Dolne Sady', op: 'robocizna +5', kto: 'sady' }, { id: 'kopalnia', n: 'Kopalnia Salamon', op: 'troje ochroniarzy, dwoje także w magazynie', kto: 'kopalnia' }, { id: 'sefu', n: 'Dr Sefu', op: '+1 zdrowia, każdy opatruje na pewno', kto: 'sefu' }, { id: 'grum', n: 'Feliks Grum', op: 'z dachu mówi, skąd nadejdą następni', kto: 'grum' }, { id: 'harran', n: 'Szpital w Harran', op: 'pełna skrzynia amunicji od gubernatora i darmowe leczenie', kto: 'harran' }, { id: 'miasto', n: 'Sąsiedzi ze Starego Miasta', op: 'dwoje strzelców w oknach', kto: 'miasto' }] }] }
  ];
  const DOK2 = { od: 'Dokumenty znalezione na ulicy Praczek', ogl: '„Magazyn numer 9. Towar, dyskrecja, własna brama.”', t: 'Krall stracił ulicę, ale nie Legion. Siedzi w magazynie numer 9 i pakuje kasę do wozu sztabowego. Jutro będzie w innym mieście z tym samym biletem wizytowym.',
    kl: [{ id: 'plan', t: 'Jak wchodzimy', o: [{ id: 'brama', n: 'Główną bramą', op: 'od zachodu, drogą, pełna załoga Legionu' }, { id: 'dach', n: 'Od tyłu', op: 'bliżej wozu, ale Krall wyjeżdża rundę wcześniej' }, { id: 'papiery', n: 'Najpierw poczta', op: 'żołnierze Legionu dostają kopie waszych listów polecających; co trzeci nie przychodzi do pracy', ref: 5 }] }] };
  const dokument = k => (k.nr === 8 && k.g.czesc === 2 ? DOK2 : DOK[k.nr]);
  const scenariusz = k => ['', 'konwoj', 'studnia', 'lotnisko', k.g.umowa.strona || 'wies', 'wawoz', 'most', 'noc', k.g.czesc === 2 ? 'magazyn' : 'ulica'][k.nr];
  const okRef = g => g.ref.filter(r => r.ok).length;
  const bladOpcji = (k, o) => (o.kto && !k.g.ref.some(r => r.kto === o.kto && r.ok) ? 'nie odbierają telefonu' : o.ref && okRef(k.g) < o.ref ? `potrzeba ${o.ref} dobrych listów, jest ${okRef(k.g)}` : '');
  const klauzule = k => dokument(k).kl.filter(q => !q.czy || q.czy(k));
  const kosztUmowy = k => { const u = k.g.umowa; let c = 0; if (k.nr === 6) c = (u.ponton === 'tak' ? (k.g.f.wei ? 400 : 900) : 0) + (u.rozpoznanie === 'tak' ? 500 : 0); if (k.nr === 7) c = (u.informator || []).length * 800; return c; };
  function klauzula(k, kid, oid) { const g = k.g, q = klauzule(k).find(x => x.id === kid), o = q && q.o.find(x => x.id === oid); if (g.etap !== 'biuro' || !o) return nie('Nie teraz'); const bl = bladOpcji(k, o); if (bl) return nie(bl); if (q.typ === 'kilka') { const l = g.umowa[kid] = g.umowa[kid] || []; if (l.includes(oid)) l.splice(l.indexOf(oid), 1); else { if (l.length >= q.max) return nie(`Najwyżej ${q.max}`); l.push(oid); } } else g.umowa[kid] = oid; if (kosztUmowy(k) > g.kasa) { if (q.typ === 'kilka') g.umowa[kid].pop(); else g.umowa[kid] = q.o[0].id; return nie('Za mało w kasie'); } return { ok: true, zd: [] }; }

  const sluzy = g => Object.values(g.ludzie).filter(p => p.stan === 'sluzy'), zdolni = g => sluzy(g).filter(p => !p.przerwa);
  const limit = k => SC[scenariusz(k)].ile;
  function nowyCzlowiek(k, id) { const o = osoba(k.g, id), p = k.g.ludzie[id] = { id, poz: 1, pd: 0, awanse: [], rzeczy: [], urazy: [], przerwa: 0, bitwy: 0, zdj: 0, stan: 'sluzy', zold: o.zold }; if (o.cecha === 'weteran') { p.poz = 3; p.pd = M.pd[2]; p.awanse = ['oko', 'glowa']; } return p; }
  const pasuje = (kl, a) => !(kl === 'mozdzierz' && ['czujka', 'flanka', 'granaty'].includes(a)) && !(kl === 'medyk' && a === 'pomoc') && !(kl === 'zwiad' && a === 'cisza');
  function wylosujAwans(k, p) { const o = osoba(k.g, p.id); p.wyb = tasuj(k, Object.keys(AWANSE).filter(a => !p.awanse.includes(a) && pasuje(o.kl, a))).slice(0, 2); }
  const naAwans = p => p.stan === 'sluzy' && p.awanse.length < p.poz - 1;
  function awans(k, id, a) { const p = k.g.ludzie[id]; if (!p || !naAwans(p) || !(p.wyb || []).includes(a)) return nie('Nie ma czego wybierać'); p.awanse.push(a); p.wyb = null; if (naAwans(p)) wylosujAwans(k, p); return { ok: true, zd: [] }; }
  function najmij(k, id) { const g = k.g, o = osoba(g, id); if (g.etap !== 'biuro' || !g.oferty.includes(id)) return nie('Już nieaktualne'); if (g.kasa < o.c) return nie('Za mało w kasie'); g.kasa -= o.c; g.oferty = g.oferty.filter(x => x !== id); nowyCzlowiek(k, id); if (g.sklad.length < limit(k)) g.sklad.push(id); return { ok: true, zd: [] }; }
  function zwolnij(k, id) { const g = k.g, p = g.ludzie[id]; if (g.etap !== 'biuro' || !p || p.stan !== 'sluzy') return nie('Nie teraz'); if (zdolni(g).length <= 4) return nie('Zostałoby za mało ludzi'); p.stan = 'odszedl'; g.polka.push(...p.rzeczy); p.rzeczy = []; g.sklad = g.sklad.filter(x => x !== id); return { ok: true, zd: [] }; }
  function kup(k, id, r) { const g = k.g, p = g.ludzie[id], R = SPRZET[r]; if (g.etap !== 'biuro' || !p || p.stan !== 'sluzy' || !R) return nie('Nie teraz'); if (p.rzeczy.length >= 2) return nie('Obie ręce zajęte'); if (p.rzeczy.includes(r)) return nie('Już to ma'); const n = g.polka.indexOf(r); if (n >= 0) g.polka.splice(n, 1); else { if (g.kasa < R.c) return nie('Za mało w kasie'); g.kasa -= R.c; } p.rzeczy.push(r); return { ok: true, zd: [] }; }
  function zdejmij(k, id, r) { const g = k.g, p = g.ludzie[id]; if (g.etap !== 'biuro' || !p || !p.rzeczy.includes(r)) return nie('Nie teraz'); p.rzeczy.splice(p.rzeczy.indexOf(r), 1); g.polka.push(r); return { ok: true, zd: [] }; }
  function wsklad(k, id) { const g = k.g, p = g.ludzie[id]; if (g.etap !== 'biuro' || !p || p.stan !== 'sluzy') return nie('Nie teraz'); if (g.sklad.includes(id)) { g.sklad = g.sklad.filter(x => x !== id); return { ok: true, zd: [] }; } if (p.przerwa) return nie('Jest w szpitalu'); if (g.sklad.length >= limit(k)) return nie(`Jedzie najwyżej ${limit(k)}`); g.sklad.push(id); return { ok: true, zd: [] }; }
  const cenaKliniki = g => (g.ref.some(r => r.kto === 'sefu' && r.ok) ? 450 : 900);
  function wylecz(k, id) { const g = k.g, p = g.ludzie[id], c = cenaKliniki(g); if (g.etap !== 'biuro' || !p || !p.przerwa) return nie('Nie trzeba'); if (g.kasa < c) return nie('Za mało w kasie'); g.kasa -= c; p.przerwa = 0; return { ok: true, zd: [] }; }
  const cenaOkupu = 1100;
  function wykup(k, id, jeniec) { const g = k.g, p = g.ludzie[id]; if (g.etap !== 'biuro' || !p || p.stan !== 'niewola') return nie('Nie teraz'); if (jeniec) { if (!g.f.marsh || g.f.wymiana) return nie('Nie ma kogo wymienić'); g.f.wymiana = 1; } else { if (g.kasa < cenaOkupu) return nie('Za mało w kasie'); g.kasa -= cenaOkupu; } p.stan = 'sluzy'; p.przerwa = 0; return { ok: true, zd: [] }; }
  function podkup(k, zostaje) { const g = k.g, q = g.podkup; if (!q) return nie('Nie teraz'); const p = g.ludzie[q.id]; if (zostaje) { if (g.kasa < q.kwota) return nie('Za mało w kasie'); g.kasa -= q.kwota; p.zold += 60; } else { p.stan = 'legion'; g.sklad = g.sklad.filter(x => x !== q.id); g.zdrajcy.push(q.id); } g.podkup = null; return { ok: true, zd: [] }; }
  const odejda = k => (k.nr === 4 && k.g.umowa.strona === 'kopalnia' ? sluzy(k.g).filter(p => osoba(k.g, p.id).cecha === 'zasady').map(p => p.id) : []);
  function wyjazd(k) {
    const g = k.g; if (g.etap !== 'biuro' || k.wynik) return nie('Nie teraz'); if (g.podkup) return nie('Najpierw odpowiedz na ofertę Legionu'); const od = odejda(k), sk = g.sklad.filter(id => !od.includes(id)); if (!sk.length) return nie('Nikt nie jedzie'); if (sk.length < Math.min(4, zdolni(g).length - od.length)) return nie('Potrzeba co najmniej czworga ludzi'); const c = kosztUmowy(k); if (g.kasa < c) return nie('Za mało w kasie');
    g.kasa -= c; if (k.nr === 1 && g.umowa.zaplata === 'ryczalt') g.kasa += 1500; for (const id of od) { const p = g.ludzie[id]; p.stan = 'odszedl'; g.polka.push(...p.rzeczy); p.rzeczy = []; g.f.odeszli = (g.f.odeszli || []).concat(osoba(g, id).n); } g.sklad = sk; if (k.nr === 8 && g.czesc === 1) g.f.f8 = (g.umowa.pomoc || []).slice(); nowaBitwa(k, scenariusz(k), sk); return { ok: true, zd: [] };
  }

  // Początek biura: powroty ze szpitala, nowe oferty, stażyści
  function biuro(k) {
    const g = k.g; g.etap = 'biuro'; g.b = null; g.umowa = {}; for (const q of dokument(k).kl) g.umowa[q.id] = q.typ === 'kilka' ? [] : q.o[0].id; const L5 = tasuj(k, Object.keys(OSOBY).filter(id => !g.ludzie[id] && OSOBY[id].c)); const ile = g.czesc === 2 ? 2 : 4; g.oferty = L5.slice(0, ile); if (k.nr <= 6 && !sluzy(g).some(p => osoba(g, p.id).kl === 'saper') && !g.oferty.some(id => OSOBY[id].kl === 'saper')) { const s = L5.find(id => OSOBY[id].kl === 'saper'); if (s) g.oferty[g.oferty.length - 1] = s; }
    let brak = 4 - zdolni(g).length; while (brak-- > 0) { const wolni = STAZ.map((_, i) => i).filter(i => !g.staz['staz' + i]); if (!wolni.length) break; const i = wybierz(k, wolni), [n, ks, pl, op] = STAZ[i], id = 'staz' + i; g.staz[id] = { id, n, ks, kraj: 'z ulicy Praczek', pl, kl: KG.szansa(k, 0.25) ? 'medyk' : 'strzelec', cecha: 'stazysta', c: 0, zold: 90, op, rad: 'Mama mówiła, że to biuro.', w: [rzut(k, 0, 4), rzut(k, 0, 4), rzut(k, 0, 4), rzut(k, 0, 6)] }; nowyCzlowiek(k, id); }
    g.sklad = g.sklad.filter(id => g.ludzie[id].stan === 'sluzy' && !g.ludzie[id].przerwa); for (const p of zdolni(g)) if (g.sklad.length < limit(k) && !g.sklad.includes(p.id)) g.sklad.push(p.id); g.sklad = g.sklad.slice(0, limit(k));
  }
  function nowa(k) { k.g = { kasa: lv(k, M.kasa), etap: 'biuro', czesc: 1, ludzie: {}, staz: {}, sklad: [], oferty: [], polka: [], umowa: {}, ref: [], tablica: [], zdrajcy: [], f: {}, faktura: null, podkup: null, b: null, stat: { bitwy: 0, jency: 0, zdj: 0 } }; for (const id of ['halina', 'ruben', 'ingrid', 'tome']) nowyCzlowiek(k, id); k.g.sklad = ['halina', 'ruben', 'ingrid', 'tome']; }
  function zacznij(k) {
    const g = k.g; g.czesc = 1; g.poprz = g.faktura; g.faktura = null; g.wiesci = []; if (k.nr > 1) for (const p of sluzy(g)) if (p.przerwa) { p.przerwa--; }
    if (g.kasa < 600 && k.nr > 1) { g.kasa += 1200; g.f.pozyczki = (g.f.pozyczki || 0) + 1; g.wiesci.push('Pani Bibi pożycza 1200 $. Pisze to kredą na pralce.'); }
    if (k.nr === 6) { const p = sluzy(g).filter(x => OSOBY[x.id] && !['halina', 'ruben', 'ingrid', 'tome'].includes(x.id)).sort((x, y) => y.poz - x.poz || y.zdj - x.zdj || (x.id < y.id ? -1 : 1))[0]; if (p && sluzy(g).length > 5) g.podkup = { id: p.id, kwota: 800 + 200 * p.poz }; }
    biuro(k); if (k.nr === 5) { g.oferty = []; }
  }

  // Po zwycięstwie: faktura, rany, doświadczenie, listy
  function poBitwie(k, tekst) {
    const g = k.g, b = g.b, D = S(b); b.koniec = 1; g.stat.bitwy++; g.stat.jency += b.stat.jency; D.po(k, b); const F = D.zaplata(k, b).slice(), dod = b.dod && DOD[b.dod.typ].war(b) > 0; b.dodOk = dod ? 1 : 0; if (dod) F.push([b.dod.t, b.dod.zl]); if (b.sc !== 'ulica' && b.stat.jency) F.push([`Jeńcy przekazani władzom: ${b.stat.jency}`, b.stat.jency * M.jeniec]);
    const J = nasi(b), Po = { awanse: [], urazy: [], polegli: [], niewola: [] }; let leczenie = 0;
    for (const j of J) {
      const p = g.ludzie[j.os], o = osoba(g, j.os); p.bitwy++; const zdj = (j.zdj || 0) + (j.pojmal || 0); p.zdj += zdj; g.stat.zdj += zdj;
      if (j.stan === 'martwy') { p.stan = 'zginal'; g.polka.push(...p.rzeczy); p.rzeczy = []; g.tablica.push({ n: o.n, ks: o.ks, nr: k.nr, id: o.id, miejsce: D.n }); Po.polegli.push(o.n); continue; } if (j.niewola) { p.stan = 'niewola'; Po.niewola.push(o.n); continue; }
      p.pd += Math.round((5 + 2 * zdj + 2 * Math.min(3, j.pomogl || 0) + (j.wsk || 0) + Math.floor((j.zadane || 0) / 6)) * (o.cecha === 'stazysta' ? 2 : 1)); while (p.poz < 5 && p.pd >= M.pd[p.poz]) { p.poz++; Po.awanse.push(o.ks); } if (naAwans(p) && !p.wyb) wylosujAwans(k, p);
      if (j.upadl) { p.przerwa = 1; leczenie++; const u = tasuj(k, Object.keys(URAZY).filter(x => !p.urazy.includes(x)))[0]; if (u) { p.urazy.push(u); Po.urazy.push([o.ks, u]); } }
    }
    g.sklad = g.sklad.filter(id => g.ludzie[id].stan === 'sluzy' && !g.ludzie[id].przerwa); const zold = sluzy(g).reduce((a, p) => a + p.zold, 0); if (!(b.sc === 'ulica')) F.push([`Żołd, ${sluzy(g).length} ${KG.odmiana(sluzy(g).length, 'osoba', 'osoby', 'osób')}`, -zold]); if (leczenie) F.push([`Szpital: ${leczenie} ${KG.odmiana(leczenie, 'osoba', 'osoby', 'osób')}`, (g.umowa.pomoc || []).includes('harran') ? 0 : -M.zoldRannego * leczenie]); if (k.nr > 1 && g.f.udzial && b.sc !== 'studnia') F.push(['Opłaty za wodę z Omry', 400]);
    const suma = F.reduce((a, x) => a + x[1], 0); g.kasa = Math.max(0, g.kasa + suma); g.faktura = F; g.po = Po; const m = 1 + (straty(b) === 0 && !Po.niewola.length ? 1 : 0) + (D.zloto(k, b) ? 1 : 0);
    if (b.sc === 'ulica') { g.czesc = 2; g.medal1 = m; g.po1 = Po; g.wiesci = [tekst]; g.fakt1 = F; biuro(k); return; } if (b.sc === 'magazyn') { g.medal2 = m; g.etap = 'final'; g.wiesci = [tekst]; return; }
    g.etap = 'po'; KG.wygrana(k, m, tekst);
  }
  function przegrana(k, t) { k.g.b.koniec = -1; KG.porazka(k, t); }

  // --- Zakończenia ---
  const FINALY = {
    spoldzielnia: { n: 'Spółdzielnia', op: 'Udziały dostają wszyscy, którzy jeszcze żyją. Zlecenia wybiera głosowanie.', warunek: k => (okRef(k.g) >= 5 ? '' : `potrzeba 5 dobrych listów, jest ${okRef(k.g)}`) },
    legion: { n: 'Przejęcie Legionu', op: 'Cztery oddziały zmieniają berety. Jesteście jedyną firmą w branży.', warunek: k => (k.g.f.krall === 'jeniec' || k.g.f.teczka ? '' : 'potrzebny Krall wzięty żywcem albo teczka z długami') },
    straz: { n: 'Straż studni', op: 'Umowa na czas nieokreślony: Omra i Dolne Sady. Płacą mało i regularnie.', warunek: k => (k.g.ref.some(r => r.kto === 'omra' && r.ok) && k.g.ref.some(r => r.kto === 'sady' && r.ok) ? '' : 'potrzebne dobre listy z Omry i Dolnych Sadów') },
    sprzedaz: { n: 'Sprzedaż', op: 'Kupiec czeka z walizką. Każdy dostaje odprawę i zakaz konkurencji.', warunek: () => '' },
    pralnia: { n: 'Pralnia', op: 'Zamykacie piętro i schodzicie na parter. Pani Bibi szuka wspólników.', warunek: () => '' }
  };
  function wybierzFinal(k, id) { const F = FINALY[id]; if (k.g.etap !== 'final' || !F) return nie('Nie teraz'); const w = F.warunek(k); if (w) return nie(w); k.g.f.final = id; k.g.etap = 'po'; KG.wygrana(k, Math.round(((k.g.medal1 || 1) + (k.g.medal2 || 1)) / 2 + 0.01), 'Ostatnia umowa podpisana: ' + F.n + '.'); return { ok: true, zd: [] }; }
  function epilog(k) {
    const g = k.g, f = g.f, w = [], zyja = sluzy(g).map(p => osoba(g, p.id)), im = o => o.n, lista = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' i ' + l[l.length - 1]);
    w.push({ spoldzielnia: `Spółdzielnia „Piętro” ma ${zyja.length} ${KG.odmiana(zyja.length, 'udziałowca', 'udziałowców', 'udziałowców')} i zebrania w czwartki. Zlecenia przechodzą większością głosów, najdłużej dyskutowano o ekspresie do kawy.`, legion: 'Legion ma nowy szyld i stare długi. Po miesiącu na biurku leży ogłoszenie: ktoś w branży pracuje taniej i uprzejmiej. Trzeba będzie coś z tym zrobić.', straz: 'Przy studni w Omrze stoi budka. W budce czajnik, lista dyżurów i koza, której nikt nie zatrudniał. Od roku nie padł strzał i nikomu to nie przeszkadza.', sprzedaz: `Walizka była pełna. ${f.strona === 'kopalnia' ? 'Kupcem okazał się dyrektor Salamon.' : 'Kupiec nie podał nazwiska, za to poprosił o fakturę.'} Szyld zdjęto w poniedziałek, we wtorek ktoś zadzwonił z prośbą o ochronę.`, pralnia: 'Pralnia Bibi ma teraz nocną zmianę, która potrafi wszystko wynieść z każdego budynku i oddać wyprasowane. Telefon dzwoni rzadziej. Częściej chodzi o plamy.' }[f.final] || 'Firma działa dalej.');
    w.push(g.tablica.length ? `Na tablicy przy drzwiach ${g.tablica.length === 1 ? 'jest jedno nazwisko' : 'są nazwiska'}: ${lista(g.tablica.map(x => x.n))}.` : 'Tablica przy drzwiach jest pusta. Pani Bibi wiesza na niej kwitki.'); const nw = Object.values(g.ludzie).filter(p => p.stan === 'niewola').map(p => osoba(g, p.id).n); if (nw.length) w.push(`Z niewoli Legionu nie wykupiono: ${lista(nw)}. Po miesiącu Legion przestał ich karmić i otworzył bramę. Po zaległy żołd nikt się nie zgłosił.`);
    if (g.zdrajcy.length) w.push(`${osoba(g, g.zdrajcy[0]).n}: podwójny żołd w Legionie wypłacono tylko raz.`); w.push(f.strona === 'kopalnia' ? 'W Dolnych Sadach stoi wiertnica. Jabłka kupuje się w puszkach.' : f.strona === 'wies' ? 'Dolne Sady przysyłają co roku miód. Kopalnia przysyła co roku pozew.' : 'W dolinie dalej się kłócą, ale na piśmie.'); w.push(f.zostawieni > 6 ? `Z lotniska Bele nie odleciało ${f.zostawieni} ${KG.odmiana(f.zostawieni, 'osoba', 'osoby', 'osób')}. Trzy napisały później kartkę.` : 'Orkiestra z lotniska Bele gra teraz w parku zdrojowym. Puzonu nadal szukają.');
    if (f.udzial) w.push('Za wodę w Omrze nadal się płaci. Kolejka jest cicha.'); if (f.wei && f.most) w.push('Inżynier Wei odsłonił na moście tabliczkę z datą i czterema dziurami po ładunkach.'); if (!f.kacper) w.push('Kacper Bibi się nie odnalazł. Na parterze stoi talerz.'); if (f.pozyczki) w.push(`Dług u pani Bibi, zapisany na pralce kredą, spłacono w ${f.pozyczki === 1 ? 'jednej racie' : 'ratach'}.`); if (zyja.length) w.push(`Rano pierwszy telefon odbiera ${im(zyja[0])}: „Nie, to nie pralnia. Tak, mogę przyjąć płaszcz”.`); return w.join(' ');
  }

  const cele = k => { const g = k.g; if (g.etap === 'final' || (g.etap === 'po' && k.nr === 8)) return [{ t: 'Obroń biuro', ok: true, tekst: 'zrobione' }, { t: 'Zatrzymaj pułkownika Kralla', ok: true, tekst: 'zrobione' }, { t: 'Zdecyduj, co dalej z firmą', ok: g.etap === 'po', tekst: g.etap === 'po' ? FINALY[g.f.final].n : 'ostatni podpis', p: 0 }]; const b = g.b, l = SC[scenariusz(k)].cele(k, b).slice(); if (!l.some(c => c.t.startsWith('Nikt z naszych'))) l.push(celStrat(b)); return l.concat(b ? celDod(b) : []); };

  // ==== 9. Bot (testy trudności): widzi tylko to, co gracz ================================================================================================
  const LUBI_AWANS = ['pancerz', 'oko', 'glowa', 'nogi', 'granaty', 'flanka', 'pomoc', 'czujka', 'cisza', 'magazyn', 'wzrok', 'uskok', 'duch', 'tragarz'];
  const LUBI_RZECZ = { strzelec: ['luneta', 'kamizelka'], snajper: ['luneta', 'kamizelka'], kaem: ['kamizelka', 'magazynki'], szturm: ['kamizelka', 'granaty'], saper: ['kamizelka', 'ladunek'], medyk: ['kamizelka', 'dymne'], zwiad: ['kamizelka', 'buty'], dowodca: ['kamizelka', 'luneta'], mozdzierz: ['magazynki', 'helm'], kierowca: ['kamizelka', 'granaty'] };
  function botBiuro(k) {
    const g = k.g, r = rzut(k, 0, 2), kl = (a, b) => klauzula(k, a, b); if (g.podkup) podkup(k, g.kasa > g.podkup.kwota + 1200);
    if (k.nr === 1) kl('zaplata', 'sztuka'); if (k.nr === 2) { kl('zaplata', 'skladka'); kl('pomoc', r ? 'worki' : 'strzelaja'); } if (k.nr === 3) { kl('pas', r ? 'dlugi' : 'krotki'); kl('skrzynie', r === 2 ? 'tak' : 'nie'); } if (k.nr === 4) { kl('strona', ['wies', 'kopalnia', 'srodek'][r]); if (r === 1 && g.kasa > 1500) kl('amunicja', 'gumowa'); } if (k.nr === 5) { kl('zabrac', 'amunicja'); kl('zabrac', 'apteka'); }
    if (k.nr === 6 && g.kasa > 1800) kl('ponton', 'tak'); if (k.nr === 7) { kl('informator', 'kelner'); if (g.kasa > 2600) kl('informator', 'elektryk'); if (g.kasa > 3400) kl('informator', 'dozorca'); } if (k.nr === 8 && g.czesc === 1) for (const o of ['omra', 'miasto', 'kopalnia', 'sady', 'harran', 'sefu', 'grum']) kl('pomoc', o); if (k.nr === 8 && g.czesc === 2) { if (!kl('plan', 'papiery').ok) kl('plan', 'brama'); }
    for (const p of sluzy(g)) while (naAwans(p)) { const a = (p.wyb || []).slice().sort((x, y) => LUBI_AWANS.indexOf(x) - LUBI_AWANS.indexOf(y))[0]; if (!a || !awans(k, p.id, a).ok) break; }
    const rez = kosztUmowy(k) + (k.nr === 1 ? 100 : 500), chce = limit(k) + (k.nr > 2 ? 2 : 0); for (const p of Object.values(g.ludzie)) if (p.stan === 'niewola') { if (wykup(k, p.id, true).ok) continue; if (g.kasa > cenaOkupu + rez + 800) wykup(k, p.id); }
    const WG = { strzelec: 5, szturm: 5, kaem: 4, snajper: 4, saper: 4, medyk: 3, zwiad: 4, mozdzierz: 2, kierowca: 1 }; for (let n = 0; n < 4 && zdolni(g).length < chce; n++) { const ma = {}; sluzy(g).forEach(p => { const q = osoba(g, p.id).kl; ma[q] = (ma[q] || 0) + 1; }); const o = g.oferty.filter(id => g.kasa - OSOBY[id].c >= rez).sort((x, y) => (WG[OSOBY[y].kl] - (ma[OSOBY[y].kl] || 0) * 2) - (WG[OSOBY[x].kl] - (ma[OSOBY[x].kl] || 0) * 2) || OSOBY[x].c - OSOBY[y].c)[0]; if (!o || !najmij(k, o).ok) break; }
    for (const p of sluzy(g)) if (p.przerwa && zdolni(g).length < limit(k) && g.kasa > cenaKliniki(g) + rez) wylecz(k, p.id);
    const war = p => { const q = osoba(g, p.id).kl; return p.poz * 2 + (WG[q] || 4) + (q === 'dowodca' ? 6 : 0) + (q === 'medyk' && !zdolni(g).some(x => x !== p && osoba(g, x.id).kl === 'medyk' && g.sklad.includes(x.id)) ? 5 : 0) + (q === 'kierowca' && k.nr === 1 ? 5 : 0) - (osoba(g, p.id).cecha === 'stazysta' ? 6 : 0) - (q === 'mozdzierz' && k.nr === 7 ? 9 : 0); };
    for (const id of g.sklad.slice()) wsklad(k, id); for (const p of zdolni(g).sort((x, y) => war(y) - war(x) || (x.id < y.id ? -1 : 1))) if (g.sklad.length < limit(k) && !odejda(k).includes(p.id)) wsklad(k, p.id);
    for (const nr of [0, 1]) for (const id of g.sklad) { const q = LUBI_RZECZ[osoba(g, id).kl][nr]; if (g.polka.includes(q) || g.kasa - SPRZET[q].c >= rez + 300) kup(k, id, q); } const w = wyjazd(k); if (!w.ok) throw new Error('Bot nie wyjechał: ' + w.blad);
  }
  function botZolnierz(k, b, j) {
    const mam = (co, i) => mozliwe(k, j.id).some(x => x.id === co && !x.blad && (i === undefined || !x.cele || x.cele.includes(i))), Z = () => znani(b, 0); if (j.stoi) return;
    if (j.os) {
      if (j.dow && j.rozk !== b.runda) { const q = akNasi(b).filter(x => x !== j && odl(b, x.i, j.i) <= 5).sort((x, y) => (y.ogien >= M.dusi ? 100 : 0) + wartoscOgnia(b, y, y.i, y.pa + 3, Z()).v * 20 - (x.ogien >= M.dusi ? 100 : 0) - wartoscOgnia(b, x, x.i, x.pa + 3, Z()).v * 20 || x.id - y.id)[0]; if (q && Z().length && mam('rozkaz', q.i)) czyn(k, j.id, 'rozkaz', q.i); }
      const med = j.lecz || j.pierwsza, lez = b.j.filter(q => q.stan === 'ranny' && q.s === 0 && !b.j.some(x => x.niesie === q.id)); if (lez.length && !j.niesie) { const c = lez.slice().sort((x, y) => odl(b, x.i, j.i) - odl(b, y.i, j.i) || x.id - y.id)[0], moj = najblizszy(b, akNasi(b).filter(q => (q.lecz || q.pierwsza) && !q.niesie), c.i, {}) === j; if ((moj || (!med && !c.opat && c.krew <= 2 && najblizszy(b, akNasi(b), c.i, {}) === j)) && podejdz(k, b, j, c.i, 'opatrz', { wS: 0.25 })) { if (!trwa(k) || !akt(j) || j.pa < 3) return; } }
      if (j.lecz) { const c = akNasi(b).filter(q => !q.leczony && q.hp <= q.maxhp - 4 && odl(b, q.i, j.i) <= 4).sort((x, y) => x.hp - y.hp || x.id - y.id)[0]; if (c) { if (c === j) { if (mam('lecz', j.i)) czyn(k, j.id, 'lecz', j.i); } else podejdz(k, b, j, c.i, 'lecz', { wS: 0.5 }); if (!trwa(k) || !akt(j)) return; } }
      if (j.zw && mam('wskaz')) { const c = Z().filter(q => q.bron && !(q.znak >= b.runda) && oslona(b, q.i) >= 25 && akNasi(b).filter(x => x !== j && x.bron && szansa(b, x, x.i, q, q.i) > 10).length >= 2)[0]; if (c && mam('wskaz', c.i)) czyn(k, j.id, 'wskaz', c.i); }
      if (j.bron === 'mozdzierz' && !j.niesie) { for (let n = 0; n < 2 && trwa(k) && mam('ognia'); n++) { let naj = null; for (const i of CZYNY.ognia.cele(b, j)) { let v = 0; for (const q of wokol(b, i, 1)) { const c = b.j.find(x => x.i === q && akt(x)); if (!c) continue; if (wrog(b, 0, c.s)) v += q === i ? 1 : 0.55; else v -= 1.6; } if (v > 0.8 && (!naj || v > naj.v)) naj = { v, i }; } if (!naj || !czyn(k, j.id, 'ognia', naj.i).ok) break; } }
    }
    if (!trwa(k) || !akt(j)) return; const P = S(b).bot(k, b, j); if (P === true || !trwa(k) || !akt(j)) return; if (j.bron === 'mozdzierz') { const n = plan(b, j, { cele: P.cele, wC: Math.min(0.2, P.wC), wA: 0, wS: 1 }, Z()); if (!Z().length && n.h !== j.i) jedz(k, b, j, n.h, n.R); return; } dzialaj(k, b, j, Object.assign({ wA: 1.15 }, P));
  }
  function botTura(k) {
    const b = k.g.b; pamietaj(b, 0); const rz = j => (j.typ === 'samolot' ? 9 : j.pojazd ? 8 : j.s === 2 ? 7 : j.zw ? 0 : j.dow ? 1 : j.bron === 'mozdzierz' ? 2 : j.rola === 'wsparcie' ? 3 : j.lecz ? 6 : 4);
    const J = b.j.filter(j => akt(j) && (j.s === 0 || (j.s === 2 && j.znany))).sort((x, y) => rz(x) - rz(y) || x.id - y.id); for (const j of J) { if (!trwa(k)) return; if (akt(j)) botZolnierz(k, b, j); } for (const j of b.j) if (trwa(k) && akt(j) && j.s === 2 && j.znany && j.pa >= 4) S(b).bot(k, b, j); if (trwa(k) && S(b).botOgolne) S(b).botOgolne(k, b); else if (trwa(k) && b.runda >= b.max && S(b).odwrot && S(b).ogolne(k, b).length) ogolny(k, 'odwrot'); if (trwa(k)) koniec(k);
  }
  function bot(k) {
    for (let n = 0; n < 400 && !k.wynik; n++) {
      const g = k.g; if (g.etap === 'biuro') { botBiuro(k); if (S(g.b).botUstaw) S(g.b).botUstaw(k, g.b); doBoju(k); } else if (g.etap === 'bitwa') { if (g.b.faza === 'ustaw') doBoju(k); botTura(k); } else if (g.etap === 'final') { const l = tasuj(k, Object.keys(FINALY)).filter(x => !FINALY[x].warunek(k)); wybierzFinal(k, l[0]); } else throw new Error('Nieznany etap ' + g.etap);
    }
  }
  // Kontrola stanu dla testów
  function kontrola(k) {
    const g = k.g, b = g.b; if (g.kasa < 0) return 'ujemna kasa'; if (new Set(g.sklad).size !== g.sklad.length) return 'powtórzony skład'; if (!b) return null; const zaj = {}; for (const j of b.j) { if (!akt(j)) continue; if (j.i < 0 || j.i >= b.W * b.H) return 'poza planszą: ' + j.n; if (zaj[j.i] && !b.j.some(q => q.niesie === j.id)) return `dwie jednostki na polu ${j.i}: ${j.n}, ${zaj[j.i]}`; zaj[j.i] = j.n; if (j.hp <= 0 || j.hp > j.maxhp) return `zdrowie ${j.hp}/${j.maxhp}: ${j.n}`; if (!T[b.t[j.i]][j.pojazd ? 'p' : 'k'] && !j.stoi) return `zły teren pod ${j.n}: ${b.t[j.i]}`; if (j.pa < 0) return 'ujemne PA: ' + j.n; } return null;
  }

  KG.gra('armia', { nowa, zacznij, cele, epilog, bot, kontrola,
    M, T, BRON, TYPY, KLASY, CECHY, AWANSE, SPRZET, URAZY, OSOBY, UMOC, POGODA, FINALY, SC, CZYNY, MAPY,
    osoba, zolnierz, geo, odl, wokol, sasiedzi, kierunek, rozn, zaslona, akt, jed, kto, wrog, swoi, znani, widoczny, widziane, jasno, stozki, zasieg, sciezka, oslona, prognoza, mozliwe, szansaObezw, szansaRozmowy, para, PRZYJAZNIE, WASNIE,
    ruch, czyn, cofnij, poleInfo, nasi, celDod, imie, ustaw, umocnij, doBoju, koniec, ogolny, ogolne: k => (S(k.g.b).ogolne ? S(k.g.b).ogolne(k, k.g.b) : []),
    dokument, klauzule, klauzula, bladOpcji, kosztUmowy, okRef, sluzy, zdolni, limit, naAwans, awans, najmij, zwolnij, kup, zdejmij, wsklad, wylecz, cenaKliniki, cenaOkupu, wykup, podkup, odejda, wyjazd, scenariusz, wybierzFinal, botBiuro, botTura, zagrozenie });
  if (typeof module !== 'undefined' && module.exports) module.exports = KG;
})(typeof window !== 'undefined' ? window : globalThis);
