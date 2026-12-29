// ============================================================================
//  MOCARSTWA – twój kraj: ustrój, podatki i budżet, ustawy, ministrowie, grupy społeczne, wybory i żądania rządu,
//  bunty i zamachy, szkoły i licea
//  Stan państwa: N.kr (tylko mocarstwa). Suma wszystkich skutków leży w N.mod (klucz → wartość) i jest dodawana do premii
//  „perk” w js/logika.js; poparcie dolicza hak Z.haki.poparcie. Okno: js/okno-kraju.js. Objaśnienia: js/opisy.js.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, doplata, dodajUlamek, wpis, zmienRelacje = Z.zmienRelacje } = W;

  // Skutki (mod): podatki, pkb, nauka, sila, fabryki, zagranica, ludnosc, wplywy, duchy – ułamek więcej; koszty, zuzycie, korupcja – ułamek więcej (źle);
  // budowa, kontrakty, sprzet, rekrut, wywiad – o tyle taniej; poparcie – kroki po 5%; dyplo i straz – kroki działu co turę.
  // Grupy (gr): o ile punktów (0–100) zmienia się zadowolenie, do którego grupa dąży. woj = wojsko, biz = biznes, rob = robotnicy, wie = wieś.
  const K = Z.ZASADY.kraj = {
    grupy: {
      start: 50, krok: 6, wysoko: 70, nisko: 30,
      skutki: { woj: [{ sila: -0.06 }, { sila: 0.05 }], biz: [{ podatki: -0.05 }, { podatki: 0.04 }], rob: [{}, { budowa: 0.05 }], wie: [{ poparcie: -0.6 }, { poparcie: 0.5 }] },   // [niezadowoleni, zadowoleni]
      strajk: 0.12, strajkBudynki: 2,          // robotnicy poniżej „nisko”: szansa na turę i ile budynków staje na turę
      gest: { koszt: 4, ile: 10 },             // spotkanie z grupą: koszt (×10 mln $) i ile od razu przybywa zadowolenia
      poparcie: 2.5, wojna: { rob: -4, wie: -5 }, wygrana: 6, bezrobocie: -10, braki: -10
    },
    // podatki i budżet: 0 = niskie / mało, 1 = zwykłe, 2 = wysokie / dużo; zmiana raz na „co” tur
    co: 3,
    podatki: [{ mod: { podatki: -0.15, poparcie: 1.2 }, gr: { biz: 12, rob: 5, wie: 6 } }, {}, { mod: { podatki: 0.15, poparcie: -1.5 }, gr: { biz: -14, rob: -6, wie: -8 } }],
    budzet: {
      woj: [{ mod: { podatki: 0.06, sila: -0.08 }, gr: { woj: -15 } }, {}, { mod: { podatki: -0.06, sila: 0.08 }, gr: { woj: 15 } }],
      nau: [{ mod: { podatki: 0.05, nauka: -0.5 }, gr: { biz: -4 } }, {}, { mod: { podatki: -0.05, nauka: 0.5 }, gr: { biz: 4, rob: 2 } }],
      lud: [{ mod: { podatki: 0.06, poparcie: -1 }, gr: { rob: -10, wie: -8 } }, {}, { mod: { podatki: -0.06, poparcie: 1 }, gr: { rob: 10, wie: 8 } }]
    },
    ustawy: { max: 8, naTure: 2, koszt: 6, uchylenie: 3, min: 5 },   // naTure = tyle zmian ustaw w jednej turze; koszty ×10 mln $; min = tyle tur ustawa musi działać, zanim ją uchylisz
    ministrowie: { koszt: 6, kandydatow: 5, co: 8 },             // co = co tyle tur zmieniają się kandydaci
    wybory: { co: 10, pierwsze: 10, baza: 35, poparcie: 0.7, grupy: 0.15, opozycja: 4, zmeczenie: 6, zmeczenieMax: 18, blad: 8, min: 12, max: 70, kampania: { koszt: 5, wzrost: 0.5, ile: 3, max: 3, tury: 4 } },
    zadania: { po: 2, co: 3, czas: 4, budynki: 0.3, strajk: 2, poparcie: -1, nagroda: 0.6, max: 3 },   // żądania partii rządzącej
    przewrot: { dyktatura: 0.4, od: 6, poparcie: -2, szansa: 0.04, zaKrok: 0.03, wojsko: 0.05, spokoj: 10, skarb: 0.25, ministrowie: 2, ustroj: 0.5 },
    // szkoły (liczby przy pełnej wartości budynku, poziom 2): poparcie z liceów i doświadczenie, którego co turę nabierają naukowcy (js/nauka.js);
    // kierunki liceów i specjalizacje uczelni: ZASADY.szkoly w js/budynki.js; pkbMax = najwyższe „wykształcenie” ze starych zapisów
    szkoly: { poparcie: { liceum: 0.16 }, poparcieMax: 1, pkbMax: 0.15, badacze: { uczelnia: 0.5, centrum: 0.7, laboratorium: 0.5 } }
  };
  Z.haki.poparcie = Z.haki.poparcie || [];

  // ---- Nazwy skutków do okien: [nazwa, jak pokazać, czy więcej = dobrze] ----
  Z.SKUTKI = {
    podatki: ['podatki', '%', 1], pkb: ['PKB', '%', 1], poparcie: ['poparcie', 'krok', 1], koszty: ['wszystkie koszty', '%', -1], sila: ['siła wojska', '%', 1], nauka: ['przyrost naukowców', '%', 1],
    korupcja: ['szansa na aferę', 'pkt', -1], rekrut: ['cena żołnierzy', '-%', 1], budowa: ['cena budynków', '-%', 1], kontrakty: ['cena kontraktów', '-%', 1], sprzet: ['cena sprzętu', '-%', 1], wywiad: ['cena operacji tajnych', '-%', 1],
    fabryki: ['moc fabryk zbrojeniowych', '%', 1], zagranica: ['PKB firm zagranicznych', '%', 1], ludnosc: ['przyrost ludności', '%', 1], duchy: ['ukrywanie operacji', '%', 1], zuzycie: ['paliwo dla miast', '%', -1], wplywy: ['zdobywanie wpływów', '%', 1],
    dyplo: ['placówki na turę', 'dyplomacja', 1], straz: ['funkcjonariusze na turę', 'wywiadW', 1], doswiadczenie: ['doświadczenie żołnierzy', '%', 1]
  };
  const znak = (x, po) => `${x < 0 ? '−' : '+'}${Z.liczba(Math.abs(x), Math.abs(x) < 10 && Math.abs(x * 10 % 10) > 0.05 ? 1 : 0)}${po}`;
  // [{ t: 'podatki +5%', dobry: true }]
  Z.opisSkutkow = mod => Object.entries(mod || {}).filter(([, v]) => v).map(([k, v]) => {
    const [n, j, d] = Z.SKUTKI[k], D = Z.DZIALY[j];
    return { t: `${n} ${D ? znak(v * D.jedn.krok, '') : j === 'krok' ? znak(v * 5, '%') : j === 'pkt' ? znak(v * 100, ' pkt') : znak((j === '-%' ? -1 : 1) * v * 100, '%')}`, dobry: v * d > 0 };
  });

  // ---- Ustrój ----
  Z.USTROJE = {
    demokracja: { nazwa: 'Demokracja', ikona: '🗳️', mod: { podatki: 0.05, nauka: 0.1 }, gr: {} },
    dyktatura: { nazwa: 'Dyktatura', ikona: '🪖', mod: { sila: 0.08, rekrut: 0.2, korupcja: 0.02, zloza: -0.06, podatki: -0.03, kontrakty: -0.04, wplywy: -0.04 }, gr: { woj: 12, rob: -4 } },   // siłą trudniej ją obalić (przewrot.dyktatura)
    monarchia: { nazwa: 'Monarchia', ikona: '👑', mod: { poparcie: 0.6, wplywy: 0.08 }, gr: { wie: 6 } }
  };
  // prawdziwy ustrój mocarstw (monarchie konstytucyjne z rządem z wyborów = demokracja); kogo tu nie ma, ten jest demokracją
  Z.USTROJ_KRAJU = {
    2026: { CHN: 'dyktatura', RUS: 'dyktatura', IRN: 'dyktatura', EGY: 'dyktatura', VNM: 'dyktatura', SAU: 'monarchia', ARE: 'monarchia' },
    1936: { 710: 'dyktatura', 365: 'dyktatura', 255: 'dyktatura', 290: 'dyktatura', 325: 'dyktatura', 640: 'dyktatura', 140: 'dyktatura', 305: 'dyktatura', 740: 'monarchia', 630: 'monarchia', 670: 'monarchia', 651: 'monarchia' },
    1914: { 255: 'monarchia', 300: 'monarchia', 365: 'monarchia', 640: 'monarchia', 740: 'monarchia', 630: 'monarchia', 355: 'monarchia', 710: 'dyktatura', 70: 'dyktatura' },
    1945: { 365: 'dyktatura', 710: 'dyktatura', 290: 'dyktatura', 345: 'dyktatura', 230: 'dyktatura', 640: 'dyktatura', 160: 'dyktatura', 630: 'monarchia', 651: 'monarchia', 670: 'monarchia' },
    1962: { 365: 'dyktatura', 710: 'dyktatura', 265: 'dyktatura', 290: 'dyktatura', 345: 'dyktatura', 40: 'dyktatura', 651: 'dyktatura', 230: 'dyktatura', 770: 'dyktatura', 850: 'dyktatura', 732: 'dyktatura', 630: 'monarchia', 670: 'monarchia' }
  };

  // mniejsze kraje: tylko dyktatury (kto podbija dyktaturę, ten mniej złości demokracje – Z.urazPodboju)
  const DYKTATURY = {
    2026: 'BLR PRK CUB VEN NIC AFG MMR LAO KHM TKM TJK UZB KAZ AZE DZA LBY SDN SSD ERI ETH DJI UGA RWA BDI COD COG CMR TCD CAF GNQ GAB GIN MLI BFA NER TGO ZWE AGO YEM SYR',
    1936: '350 235 310 345 355 366 367 368 712 42 90 92 91 93 101 135 145 150', 1914: '101 90',
    1945: '235 339 712 42 93 91 150 145 355 360', 1962: '235 310 315 355 360 339 712 731 816 817 800 775 713 41 93 150 652 645 625 452 438 432'
  };
  for (const [r, l] of Object.entries(DYKTATURY)) for (const k of l.split(' ')) Z.USTROJ_KRAJU[r][k] = Z.USTROJ_KRAJU[r][k] || 'dyktatura';

  // ---- Grupy społeczne ----
  Z.GRUPY = { woj: { nazwa: 'Wojsko', ikona: '🎖️' }, biz: { nazwa: 'Biznes', ikona: '💼' }, rob: { nazwa: 'Robotnicy', ikona: '🔧' }, wie: { nazwa: 'Wieś', ikona: '🌾' } };

  // grupy ustaw w oknie: kolejność grup i ustaw w grupie (przeciwne ustawy obok siebie)
  Z.GRUPY_USTAW = [
    ['💰 Gospodarka i podatki', ['rynek', 'nacjonalizacja', 'prywatyzacja', 'ulgi', 'antykor']],
    ['🚢 Handel i granice', ['handel', 'cla', 'inwestorzy', 'imigracja', 'granice']],
    ['🧰 Praca i edukacja', ['placa', 'dzien', 'nadgodziny', 'zawody', 'studia']],
    ['🏥 Pomoc społeczna i media', ['zdrowie', 'emerytury', 'prasa', 'cenzura', 'propaganda']],
    ['🌾 Wieś, energia i surowce', ['wies', 'rolna', 'gornicza', 'oze', 'kartki']],
    ['🪖 Wojsko i służby', ['pobor', 'zawodowa', 'zbrojenia', 'rozbrojenie', 'sluzby']]
  ];

  // ---- Ustawy: 30 do wyboru, naraz 8, dwie zmiany na turę; nie = wykluczają się; ustroj = tylko w tych ustrojach ----
  Z.USTAWY = {
    rynek: { nazwa: 'Wolny rynek', ikona: '📈', mod: { podatki: 0.05 }, gr: { biz: 15, rob: -12 }, nie: ['placa', 'nacjonalizacja'] },
    placa: { nazwa: 'Płaca minimalna', ikona: '🧰', mod: { poparcie: 0.6, podatki: -0.02 }, gr: { rob: 16, biz: -10 }, nie: ['rynek'] },
    pobor: { nazwa: 'Powszechny pobór', ikona: '🪖', mod: { rekrut: 0.25, sila: 0.03 }, gr: { woj: 10, rob: -6, wie: -6 }, nie: ['zawodowa'] },
    zawodowa: { nazwa: 'Armia zawodowa', ikona: '🎖️', mod: { sila: 0.07, rekrut: -0.2 }, gr: { woj: 8 }, nie: ['pobor'] },
    wies: { nazwa: 'Dopłaty dla wsi', ikona: '🌾', mod: { podatki: -0.02, poparcie: 0.4 }, gr: { wie: 18 } },
    oze: { nazwa: 'Energetyka odnawialna', ikona: '🌱', mod: { zuzycie: -0.12, koszty: 0.02 }, gr: { biz: -5, wie: 3 } },
    ulgi: { nazwa: 'Ulgi dla przemysłu', ikona: '🏗️', mod: { budowa: 0.08, podatki: -0.02 }, gr: { biz: 12, rob: -4 } },
    studia: { nazwa: 'Darmowe studia', ikona: '🎓', mod: { nauka: 0.3, podatki: -0.02 }, gr: { rob: 7 } },
    granice: { nazwa: 'Ochrona granic', ikona: '🛂', mod: { straz: 0.06, wplywy: -0.06 }, gr: { wie: 6, woj: 4 }, nie: ['imigracja'] },
    antykor: { nazwa: 'Walka z korupcją', ikona: '⚖️', mod: { korupcja: -0.04, koszty: 0.01 }, gr: { biz: -4, rob: 3 } },
    cenzura: { nazwa: 'Cenzura', ikona: '🔇', mod: { poparcie: 0.8, nauka: -0.15 }, gr: { biz: -4, rob: -4 }, nie: ['prasa'], ustroj: ['dyktatura', 'monarchia'] },
    prasa: { nazwa: 'Wolna prasa', ikona: '📰', mod: { korupcja: -0.03, wplywy: 0.06, poparcie: -0.2 }, gr: { rob: 4 }, nie: ['cenzura', 'propaganda'] },
    cla: { nazwa: 'Cła ochronne', ikona: '🛃', mod: { podatki: 0.04, kontrakty: -0.06 }, gr: { wie: 8, rob: 6, biz: -8 }, nie: ['handel'] },
    handel: { nazwa: 'Wolny handel', ikona: '🚢', mod: { kontrakty: 0.09, zagranica: 0.1 }, gr: { biz: 10, wie: -8 }, nie: ['cla'] },
    zdrowie: { nazwa: 'Publiczna służba zdrowia', ikona: '🏥', mod: { poparcie: 0.8, ludnosc: 0.2, podatki: -0.03 }, gr: { rob: 8, wie: 4 } },
    dzien: { nazwa: '8-godzinny dzień pracy', ikona: '🕗', mod: { poparcie: 0.5, budowa: -0.04 }, gr: { rob: 14, biz: -8 }, nie: ['nadgodziny'] },
    nadgodziny: { nazwa: 'Dłuższy czas pracy', ikona: '⏱️', mod: { pkb: 0.05, budowa: 0.04 }, gr: { biz: 10, rob: -14 }, nie: ['dzien'] },
    rolna: { nazwa: 'Reforma rolna', ikona: '🚜', mod: { farmy: 0.25, ludnosc: 0.08 }, gr: { wie: 14, biz: -6 } },
    zawody: { nazwa: 'Szkoły zawodowe', ikona: '🔩', mod: { fabryki: 0.1, budowa: 0.05, podatki: -0.01 }, gr: { rob: 7 } },
    zbrojenia: { nazwa: 'Program zbrojeń', ikona: '🏭', mod: { sprzet: 0.08, fabryki: 0.15, podatki: -0.03 }, gr: { woj: 12 }, nie: ['rozbrojenie'] },
    rozbrojenie: { nazwa: 'Rozbrojenie', ikona: '🕊️', mod: { podatki: 0.05, wplywy: 0.05, sila: -0.08 }, gr: { woj: -16, wie: 4 }, nie: ['zbrojenia'] },
    nacjonalizacja: { nazwa: 'Nacjonalizacja przemysłu', ikona: '⚙️', mod: { podatki: 0.07, zloza: 0.05, zagranica: -0.2, korupcja: 0.015 }, gr: { rob: 10, biz: -18 }, nie: ['prywatyzacja', 'rynek'] },
    prywatyzacja: { nazwa: 'Prywatyzacja', ikona: '🏢', mod: { pkb: 0.05, korupcja: 0.01 }, gr: { biz: 14, rob: -8 }, nie: ['nacjonalizacja'] },
    inwestorzy: { nazwa: 'Inwestycje za granicą', ikona: '💼', mod: { zagranica: 0.25, wplywy: 0.03 }, gr: { biz: 8, wie: -5 } },
    sluzby: { nazwa: 'Rozbudowa służb', ikona: '🕵️', mod: { wywiad: 0.15, duchy: 0.15, straz: 0.03, poparcie: -0.2 }, gr: { woj: 3, biz: -2 } },
    kartki: { nazwa: 'Kartki na paliwo', ikona: '⛽', mod: { zuzycie: -0.25, emisja: -0.1, poparcie: -0.3 }, gr: { rob: -4, wie: -4, woj: 4 } },
    gornicza: { nazwa: 'Prawo górnicze', ikona: '⛏️', mod: { zloza: 0.1, emisja: 0.05 }, gr: { biz: 6, wie: -6 } },
    emerytury: { nazwa: 'Emerytury państwowe', ikona: '👵', mod: { poparcie: 0.8, podatki: -0.03 }, gr: { rob: 8, wie: 8 } },
    imigracja: { nazwa: 'Otwarte granice', ikona: '🧳', mod: { ludnosc: 0.4, podatki: 0.02 }, gr: { biz: 6, wie: -8 }, nie: ['granice'] },
    propaganda: { nazwa: 'Państwowa propaganda', ikona: '📣', mod: { poparcie: 0.7, wplywy: -0.04 }, gr: { woj: 4, biz: -3 }, nie: ['prasa'], ustroj: ['dyktatura', 'monarchia'] }
  };

  // ---- Ministrowie: zawód (skutek zależny od resortu) i charakter ----
  Z.RESORTY = {
    fin: { nazwa: 'Finanse', ikona: '💰', zawody: {
      bankier: { nazwa: 'Oszczędny bankier', mod: { koszty: -0.04 } }, poborca: { nazwa: 'Ekspert podatkowy', mod: { podatki: 0.05 } },
      fabrykant: { nazwa: 'Dawny fabrykant', mod: { budowa: 0.06 }, gr: { biz: 6 } }, kupiec: { nazwa: 'Dawny kupiec', mod: { kontrakty: 0.08 } },
      makler: { nazwa: 'Makler giełdowy', mod: { pkb: 0.05 }, gr: { biz: 4 } }, kontroler: { nazwa: 'Kontroler wydatków', mod: { koszty: -0.02, korupcja: -0.02 } },
      skarbnik: { nazwa: 'Dawny skarbnik miasta', mod: { podatki: 0.03, koszty: -0.015 } }, reformator: { nazwa: 'Reformator podatków', mod: { podatki: 0.02, poparcie: 0.4 }, gr: { rob: 4 } } } },
    obr: { nazwa: 'Obrona', ikona: '🛡️', zawody: {
      general: { nazwa: 'Doświadczony generał', mod: { sila: 0.05 }, gr: { woj: 6 } }, organizator: { nazwa: 'Organizator poboru', mod: { rekrut: 0.15 } },
      inzynier: { nazwa: 'Inżynier zbrojeniowy', mod: { fabryki: 0.15 } }, kwatermistrz: { nazwa: 'Kwatermistrz', mod: { sprzet: 0.06 }, gr: { woj: 3 } },
      weteran: { nazwa: 'Weteran wielu wojen', mod: { doswiadczenie: 0.4, sila: 0.02 } }, transportowiec: { nazwa: 'Szef transportu', mod: { zaop: 0.1, sprzet: 0.03 } },
      lotnik: { nazwa: 'Dawny pilot myśliwca', mod: { sila_lotnictwo: 0.08, sila: 0.01 } }, marynarz: { nazwa: 'Dawny kapitan okrętu', mod: { sila_flota: 0.1, sila: 0.01 } } } },
    zag: { nazwa: 'Sprawy zagraniczne', ikona: '🤝', zawody: {
      dyplomata: { nazwa: 'Zręczny dyplomata', mod: { wplywy: 0.1 } }, ambasador: { nazwa: 'Były ambasador', mod: { dyplo: 0.06 } },
      inwestor: { nazwa: 'Znawca rynków', mod: { zagranica: 0.2 } }, rozjemca: { nazwa: 'Rozjemca', mod: { wplywy: 0.04, poparcie: 0.3 } },
      negocjator: { nazwa: 'Negocjator handlowy', mod: { kontrakty: 0.05, wplywy: 0.05 } }, attache: { nazwa: 'Dawny attaché', mod: { dyplo: 0.03, zwiad: 0.04 } },
      misjonarz: { nazwa: 'Organizator pomocy', mod: { wplywy: 0.07, poparcie: 0.15 } }, podroznik: { nazwa: 'Znany podróżnik', mod: { zagranica: 0.1, dyplo: 0.03 } } } },
    wew: { nazwa: 'Sprawy wewnętrzne', ikona: '🏛️', zawody: {
      prokurator: { nazwa: 'Dawny prokurator', mod: { korupcja: -0.03 } }, lowca: { nazwa: 'Łowca szpiegów', mod: { straz: 0.06 } },
      spolecznik: { nazwa: 'Społecznik', mod: { poparcie: 0.6 }, gr: { rob: 4, wie: 4 } }, cien: { nazwa: 'Szara eminencja', mod: { duchy: 0.12, wywiad: 0.1 } },
      burmistrz: { nazwa: 'Dawny burmistrz', mod: { ludnosc: 0.2, poparcie: 0.3 } }, komendant: { nazwa: 'Komendant policji', mod: { straz: 0.03, korupcja: -0.015 } },
      ratownik: { nazwa: 'Dawny ratownik', mod: { ludnosc: 0.1, poparcie: 0.4 } }, archiwista: { nazwa: 'Archiwista służb', mod: { wywiad: 0.06, straz: 0.03 } } } },
    gos: { nazwa: 'Gospodarka', ikona: '🏭', zawody: {
      przemyslowiec: { nazwa: 'Przemysłowiec', mod: { fabryki: 0.12, budowa: 0.03 }, gr: { biz: 3 } }, budowniczy: { nazwa: 'Budowniczy', mod: { budowa: 0.08 } },
      energetyk: { nazwa: 'Energetyk', mod: { prad: 0.08, zuzycie: -0.08 } }, rolnik: { nazwa: 'Znawca rolnictwa', mod: { farmy: 0.25 }, gr: { wie: 8 } },
      gornik: { nazwa: 'Inżynier górnictwa', mod: { zloza: 0.08 }, gr: { rob: 3 } }, ekonomista: { nazwa: 'Ekonomista', mod: { pkb: 0.05 } },
      hutnik: { nazwa: 'Dawny hutnik', mod: { zloza: 0.04, fabryki: 0.08 }, gr: { rob: 4 } }, urbanista: { nazwa: 'Urbanista', mod: { budowa: 0.04, ludnosc: 0.15 } } } },
    nau: { nazwa: 'Nauka i oświata', ikona: '🎓', zawody: {
      profesor: { nazwa: 'Profesor', mod: { nauka: 0.3 } }, wynalazca: { nazwa: 'Wynalazca', mod: { nauka: 0.15, fabryki: 0.08 } },
      pedagog: { nazwa: 'Pedagog', mod: { nauka: 0.12, poparcie: 0.35 }, gr: { rob: 3 } }, lekarz: { nazwa: 'Lekarz', mod: { ludnosc: 0.3, poparcie: 0.2 } },
      artysta: { nazwa: 'Człowiek kultury', mod: { wplywy: 0.08 } }, kryptolog: { nazwa: 'Kryptolog', mod: { wywiad: 0.12, zwiad: 0.04 } },
      odkrywca: { nazwa: 'Badacz biegunów', mod: { nauka: 0.1, zloza: 0.04 } }, konstruktor: { nazwa: 'Konstruktor samolotów', mod: { nauka: 0.08, sila_lotnictwo: 0.05 } } } }
  };
  Z.CHARAKTERY_MINISTROW = {
    uczciwy: { nazwa: 'uczciwość', mod: { korupcja: -0.01 }, cena: 1.3 }, popularny: { nazwa: 'popularność', mod: { poparcie: 0.25 }, cena: 1.3 }, zwykly: { nazwa: '', mod: {}, cena: 1 },
    chciwy: { nazwa: 'chciwość', mod: { korupcja: 0.02 }, cena: 0.6 }, klotliwy: { nazwa: 'kłótliwość', mod: { poparcie: -0.25 }, cena: 0.7 }
  };
  Z.nazwaMinistra = (r, m) => { const c = Z.CHARAKTERY_MINISTROW[m.c].nazwa; return Z.RESORTY[r].zawody[m.z].nazwa + (c ? ` (${c})` : ''); };
  const dodajMod = (a, b) => { for (const [k, v] of Object.entries(b || {})) a[k] = zaokr((a[k] || 0) + v, 1000); return a; };
  Z.skutkiMinistra = (r, m) => dodajMod(dodajMod({}, Z.RESORTY[r].zawody[m.z].mod), Z.CHARAKTERY_MINISTROW[m.c].mod);
  Z.cenaMinistra = (stan, n, r, m) => zaokr(K.ministrowie.koszt * Z.CHARAKTERY_MINISTROW[m.c].cena * doplata(stan.narody[n]));

  // Gotowe zestawy ministrów: z obecnych kandydatów (i z tych, którzy już pracują) gra wybiera na każde stanowisko najlepszego według wag zestawu.
  // Waga liczy się od „jednostki” skutku (JEDN), żeby 5% podatków i 0,3 nauki dało się porównać; reszta = waga skutków spoza listy, cena = kara za drogich
  const JEDN = { podatki: 0.05, pkb: 0.05, koszty: 0.04, budowa: 0.07, kontrakty: 0.08, zagranica: 0.2, fabryki: 0.14, prad: 0.08, zuzycie: 0.08, zloza: 0.08, farmy: 0.25, ludnosc: 0.25, korupcja: 0.025, poparcie: 0.5, sila: 0.05, rekrut: 0.15, sprzet: 0.06, doswiadczenie: 0.4,
    zaop: 0.1, sila_wojsko: 0.08, sila_lotnictwo: 0.09, sila_flota: 0.11, nauka: 0.3, wplywy: 0.1, dyplo: 0.06, wywiad: 0.12, straz: 0.06, duchy: 0.12, zwiad: 0.05 };
  Z.PAKIETY_MINISTROW = {
    gospodarka: { nazwa: 'Rząd progospodarczy', ikona: '🏭', wagi: { podatki: 10, pkb: 10, koszty: 9, budowa: 6, kontrakty: 5, zagranica: 5, zloza: 5, prad: 4, zuzycie: 3, farmy: 2, ludnosc: 3, korupcja: 4, fabryki: 1, nauka: 2 }, reszta: 0.3 },
    rownowaga:  { nazwa: 'Rząd zrównoważony', ikona: '⚖️', wagi: { podatki: 5, pkb: 5, koszty: 5, poparcie: 4.5, korupcja: 4.5, sila: 4, nauka: 4, wplywy: 4, dyplo: 4, budowa: 4 }, reszta: 2.5, gr: 0.06 },
    wojsko:     { nazwa: 'Rząd wojskowy', ikona: '⚔️', wagi: { sila: 10, sila_lotnictwo: 6, sila_flota: 6, sila_wojsko: 6, sprzet: 7, fabryki: 8, rekrut: 6, doswiadczenie: 6, zaop: 5, straz: 5, wywiad: 4, duchy: 3, zwiad: 3, koszty: 3, podatki: 3 }, reszta: 0.4 },
    nauka:      { nazwa: 'Rząd naukowy', ikona: '🔬', wagi: { nauka: 12, pkb: 4, koszty: 5, podatki: 4, korupcja: 3, zwiad: 3, wywiad: 2, budowa: 4, prad: 3, ludnosc: 2 }, reszta: 0.6 },
    dyplomacja: { nazwa: 'Rząd dyplomatyczny', ikona: '🤝', wagi: { wplywy: 11, dyplo: 11, zagranica: 5, kontrakty: 6, zwiad: 4, poparcie: 4, podatki: 3, koszty: 3, duchy: 3 }, reszta: 0.5 }
  };
  const ocenaMinistra = (P, r, m) => {
    let w = -(Z.CHARAKTERY_MINISTROW[m.c].cena - 1) * 0.5;
    for (const [k, v] of Object.entries(Z.skutkiMinistra(r, m))) w += (P.wagi[k] || P.reszta) * v / (JEDN[k] || 0.1) * (Z.SKUTKI[k][2]);
    for (const v of Object.values(Z.RESORTY[r].zawody[m.z].gr || {})) w += v * (P.gr || 0.02);
    return w;
  };
  // { sklad: { resort: minister }, nowi: [{ r, m, cena }], mod, gr (łączne skutki całego rządu), cena }
  Z.pakietMinistrow = function (stan, n, id) {
    const P = Object.prototype.hasOwnProperty.call(Z.PAKIETY_MINISTROW, id) ? Z.PAKIETY_MINISTROW[id] : null, kr = Z.kraj(stan, n); if (!P || !kr) return null;
    const w = { sklad: {}, nowi: [], mod: {}, gr: {}, cena: 0 };
    for (const r of Object.keys(Z.RESORTY)) {
      const jest = kr.min[r], l = (kr.kand[r] || []).map(m => [m, ocenaMinistra(P, r, m)]).sort((a, b) => b[1] - a[1])[0];
      const m = jest && (!l || ocenaMinistra(P, r, jest) >= l[1] - 0.5) ? jest : l && l[0]; if (!m) continue;
      w.sklad[r] = m; dodajMod(w.mod, Z.skutkiMinistra(r, m)); dodajMod(w.gr, Z.RESORTY[r].zawody[m.z].gr);
      if (m !== jest) { const c = Z.cenaMinistra(stan, n, r, m); w.nowi.push({ r, m, cena: c }); w.cena = zaokr(w.cena + c); }
    }
    return w;
  };

  // ---- Partie (tylko demokracje). Gracz prowadzi konserwatystów; inna partia u władzy ma skutki i stawia żądania ----
  Z.PARTIE = {
    kons: { nazwa: 'Partia konserwatywna', kolor: '#5b8def', mod: {}, gr: {} },
    cl: { nazwa: 'Centrolewica', kolor: '#e58a8a', mod: { podatki: -0.03, nauka: 0.1, wplywy: 0.05, sila: -0.04 }, gr: { rob: 8, biz: -5 }, relacje: { demokracje: 4 }, zada: { ustawy: ['placa', 'studia', 'zdrowie', 'oze', 'prasa', 'emerytury', 'zawody'], budzet: [['lud', 2], ['nau', 2]], podatki: null, budynki: ['szpital', 'liceum'], pokoj: true } },
    sl: { nazwa: 'Skrajna lewica', kolor: '#d64545', mod: { podatki: -0.07, koszty: 0.03, sila: -0.08, kontrakty: -0.05, wplywy: -0.08 }, gr: { rob: 14, biz: -18, woj: -10 }, relacje: { mocarstwa: -8 }, zada: { ustawy: ['placa', 'zdrowie', 'oze', 'studia', 'dzien', 'nacjonalizacja'], budzet: [['lud', 2], ['woj', 0]], podatki: 2, budynki: ['osiedle', 'szpital', 'liceum'], pokoj: true, dymisja: ['fin', 'obr'] } },
    sp: { nazwa: 'Skrajna prawica', kolor: '#c98a3a', mod: { sila: 0.05, rekrut: 0.1, wplywy: -0.15, kontrakty: -0.06 }, gr: { wie: 8, woj: 8, rob: -5, biz: -6 }, relacje: { sasiedzi: -12 }, zada: { ustawy: ['granice', 'cla', 'pobor', 'zbrojenia'], budzet: [['woj', 2], ['nau', 0]], podatki: 0, budynki: ['koszary'], umowa: true, dymisja: ['zag'] } }
  };

  // ---- Losowania kraju mają własny ciąg liczb, żeby nie przestawiać losowań reszty gry ----
  function los(stan) {
    let t = (stan.losKr = ((stan.losKr === undefined ? (stan.ziarno || 1) ^ 0x51ED270B : stan.losKr) + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const wybierz = (stan, l) => l[Math.floor(los(stan) * l.length)];
  const czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); };
  const tur = t => `${t} ${t === 1 ? 'turę' : t % 10 >= 2 && t % 10 <= 4 && (t < 10 || t > 20) ? 'tury' : 'tur'}`;
  Z.poparcieProc = N => 50 + 5 * ((N.d.stabilnosc || 0) + ((N.ul || {}).stabilnosc || 0));
  const kroki = N => (N.d.stabilnosc || 0) + ((N.ul || {}).stabilnosc || 0);

  // ---- Stan kraju -----------------------------------------------------------------------------------------------------------
  Z.kraj = (stan, n) => { const N = stan.narody[n]; return (N && N.kr) || null; };
  Z.ustroj = (stan, n) => (stan.narody[n] && stan.narody[n].kr && stan.narody[n].kr.u) || Z.ustrojKraju(stan, n);   // ustrój teraz (mocarstwo mogło go zmienić)
  Z.ustrojKraju = (stan, n) => ((Z.USTROJ_KRAJU[Z.daneScen(stan)] || {})[n]) || 'demokracja';
  function kandydaci(stan, kr, r) {
    const z = Object.keys(Z.RESORTY[r].zawody), c = Object.keys(Z.CHARAKTERY_MINISTROW), l = [];
    while (l.length < K.ministrowie.kandydatow) { const m = { z: wybierz(stan, z), c: wybierz(stan, c) }; if (!l.some(x => x.z === m.z)) l.push(m); }
    kr.kand[r] = l;
  }
  // zapis sprzed zmiany: do trzech dawnych kandydatów dochodzą następni (raz, przy wczytaniu)
  function dobierz(stan, kr, r) { if (kr.kand5) return; const l = kr.kand[r], stare = l.slice(); kandydaci(stan, kr, r); kr.kand[r] = stare.concat(kr.kand[r].filter(x => !stare.some(y => y.z === x.z))).slice(0, Math.max(stare.length, K.ministrowie.kandydatow)); }
  function nowyKraj(stan, n) {
    const N = stan.narody[n], g = K.grupy.start;
    const kr = N.kr = { u: Z.ustrojKraju(stan, n), p: 1, pR: 0, b: { woj: 1, nau: 1, lud: 1 }, bR: {}, ust: [], ustR: 0, ustN: 0, kand5: 1, min: {}, kand: {}, gr: { woj: g, biz: g, rob: g, wie: g }, gest: 0, camp: 0, spokoj: 0 };
    for (const r of Object.keys(Z.RESORTY)) kandydaci(stan, kr, r);
    // wybory rozłożone w czasie: gracz w turze 10, 20…, komputery w różnych turach
    if (kr.u === 'demokracja') kr.wyb = stan.runda - 1 + K.wybory.pierwsze + (czlowiek(N) ? 0 : Math.floor(los(stan) * 6) - 2);
    przelicz(stan, n);
    return kr;
  }
  const uzupelnij = stan => { for (const n of Object.keys(stan.narody)) { const N = stan.narody[n]; if (N.zyje && !N.kr && Z.mocarstwo(stan, n)) nowyKraj(stan, n); else if (N.kr) for (const r of Object.keys(Z.RESORTY)) if (!N.kr.kand[r]) kandydaci(stan, N.kr, r); else dobierz(stan, N.kr, r); if (N.kr) N.kr.kand5 = 1; } return stan; };   // starsze zapisy: kandydaci do nowych resortów
  { const nowaGra = Z.nowaGra, dostosuj = Z.dostosujZapis;
    Z.nowaGra = ust => uzupelnij(nowaGra(ust));
    Z.dostosujZapis = stan => { const s = dostosuj(stan); if (s && s.narody) uzupelnij(s); return s; }; }

  // z czego składają się skutki w kraju: [{ co, mod, gr }]
  Z.skladnikiKraju = function (stan, n) {
    const kr = Z.kraj(stan, n), w = [];
    if (!kr) return w;
    const dodaj = (co, x, mod) => { if (x && (mod || x.mod || x.gr)) w.push({ co, mod: mod || x.mod || {}, gr: x.gr || {} }); };
    dodaj(Z.USTROJE[kr.u].nazwa, Z.USTROJE[kr.u]);
    dodaj(kr.p ? 'wysokie podatki' : 'niskie podatki', K.podatki[kr.p]);
    for (const [k, naz] of [['woj', 'wojsko'], ['nau', 'naukę'], ['lud', 'ludzi']]) dodaj(`${kr.b[k] ? 'dużo' : 'mało'} na ${naz}`, K.budzet[k][kr.b[k]]);
    for (const u of kr.ust) dodaj(`ustawa „${Z.USTAWY[u.id].nazwa}”`, Z.USTAWY[u.id]);
    for (const [r, m] of Object.entries(kr.min)) dodaj(`minister: ${Z.nazwaMinistra(r, m)}`, Z.RESORTY[r].zawody[m.z], Z.skutkiMinistra(r, m));
    if (kr.rz) dodaj(`rządzi: ${Z.PARTIE[kr.rz.p].nazwa}`, Z.PARTIE[kr.rz.p]);
    for (const f of Z.haki.kraj) f(stan, n, dodaj);   // technologie, porozumienie klimatyczne (js/nauka.js)
    for (const [g, v] of Object.entries(kr.gr)) { const q = v < K.grupy.nisko ? 0 : v > K.grupy.wysoko ? 1 : -1; if (q >= 0) dodaj(`${Z.GRUPY[g].nazwa}: ${q ? 'zadowolenie' : 'niezadowolenie'}`, { mod: K.grupy.skutki[g][q] }); }
    return w;
  };
  function przelicz(stan, n) {
    const m = {};
    for (const x of Z.skladnikiKraju(stan, n)) dodajMod(m, x.mod);
    if (m.koszty) m.koszty = ogr(m.koszty, -0.3, 0.3);
    stan.narody[n].mod = m;
  }
  Z.przeliczKraj = przelicz;

  // poparcie: skutki kraju i szkoły
  Z.haki.poparcie.push((stan, n, N, dodaj) => {
    if (N.kr) for (const x of Z.skladnikiKraju(stan, n)) if (x.mod.poparcie) dodaj(x.co, x.mod.poparcie);
    const S = K.szkoly, v = Math.min(S.poparcieMax, S.poparcie.liceum * Z.mocBudynkow(stan, n, 'liceum'));
    if (v > 0) dodaj('licea', v);
  });
  WP.mnozniki.push((stan, n) => { const v = (stan.narody[n].mod || {}).wplywy; return v ? ['polityka w twoim kraju', 1 + v] : null; });

  // ---- Szkoły: doświadczenie, którego co turę nabierają naukowcy ----
  const zSzkol = (stan, n, S, max) => Math.min(max, Object.entries(S).reduce((a, [typ, v]) => a + (stan.narody[n].bud[typ] ? v * Z.mocBudynkow(stan, n, typ) : 0), 0));
  Z.naukaBadaczy = (stan, n) => zSzkol(stan, n, K.szkoly.badacze, 100);

  // ---- Grupy: zadowolenie, do którego dążą -------------------------------------------------------------------------------
  // [{ opis, v }] dla jednej grupy; suma + start = cel
  Z.powodyGrupy = function (stan, n, g) {
    const N = stan.narody[n], G = K.grupy, l = [], dodaj = (opis, v) => { if (Math.abs(v) >= 0.5) l.push({ opis, v: Math.round(v) }); };
    for (const x of Z.skladnikiKraju(stan, n)) if (x.gr[g]) dodaj(x.co, x.gr[g]);
    const wr = Z.wrogowie(stan, n);
    if (wr.length) {
      if (g === 'woj') { const p = wr.reduce((a, x) => a + Z.postep(stan, n, x), 0) / wr.length; dodaj(p >= 0 ? 'sukcesy na froncie' : 'porażki na froncie', ogr(p / 100 * G.wygrana * 2, -G.wygrana * 2, G.wygrana * 2)); }
      else if (G.wojna[g]) dodaj('wojna', G.wojna[g] * Math.min(2, wr.length));
    }
    dodaj('ogólne poparcie', ogr(kroki(N) * G.poparcie, -15, 15));
    if (g === 'rob' && Z.bezrobocie(stan, n) > Z.ZASADY.miasta.bezrobocie.prog) dodaj('bezrobocie', G.bezrobocie);
    if (N.braki && N.braki >= stan.runda - 1) dodaj('puste półki', G.braki);
    return l;
  };
  Z.celGrupy = (stan, n, g) => ogr(K.grupy.start + Z.powodyGrupy(stan, n, g).reduce((a, x) => a + x.v, 0), 0, 100);

  // strajk: część firm i fabryk staje na „tury” kolejnych tur
  function strajk(stan, n, ile, tury) {
    const N = stan.narody[n], l = N.obiekty.filter(o => !o.wl && !Z.nieDziala(N, o) && (Z.BUDYNKI[o.typ].pkb || Z.BUDYNKI[o.typ].fabryka)), stoja = [];
    for (let i = Math.min(l.length, Math.max(1, Math.round(ile))); i > 0; i--) { const o = l.splice(Math.floor(los(stan) * l.length), 1)[0]; o.stop = stan.runda + tury; stoja.push(o); }
    return stoja.length;
  }

  // ---- Wybory ---------------------------------------------------------------------------------------------------------------
  // sondaż w %: { kons, cl, sl, sp }
  Z.sondazKraju = function (stan, n) {
    const N = stan.narody[n], kr = N.kr, R = K.wybory, g = kr.gr, sr = (g.woj + g.biz + g.rob + g.wie) / 4;
    const kons = ogr(R.baza + (Z.poparcieProc(N) - 50) * R.poparcie + (sr - 50) * R.grupy + kr.camp * R.kampania.ile + (kr.rz ? R.opozycja : -Math.min(R.zmeczenieMax, R.zmeczenie * (kr.wygr || 0))), R.min, R.max);   // kolejne wygrane z rzędu męczą wyborców
    const w = { cl: 3 + Math.max(0, 50 - g.rob) / 25, sl: 1.2 + Math.max(0, 45 - g.rob) / 12, sp: 1.8 + Math.max(0, 50 - g.wie) / 15 + 0.3 * Math.min(4, N.d.wplywy || 0) };
    const s = w.cl + w.sl + w.sp, o = { kons: Math.round(kons * 10) / 10 };
    for (const p of ['cl', 'sl', 'sp']) o[p] = Math.round((100 - kons) * w[p] / s * 10) / 10;
    return o;
  };
  Z.cenaKampanii = (stan, n) => { const C = K.wybory.kampania; return zaokr(C.koszt * (1 + C.wzrost * stan.narody[n].kr.camp) * doplata(stan.narody[n])); };
  Z.bladKampanii = function (stan, n) {
    const N = stan.narody[n], kr = N.kr, C = K.wybory.kampania;
    if (!kr || !kr.wyb) return 'W tym państwie nie ma wyborów.';
    if (kr.wyb - stan.runda >= C.tury) return `Kampania zaczyna się ${C.tury} tury przed wyborami.`;
    if (kr.camp >= C.max) return 'Kampania jest już pełna.';
    return N.skarb < Z.cenaKampanii(stan, n) ? 'Za mało pieniędzy.' : null;
  };
  function relacjePoWyborach(stan, n, p) {
    const R = Z.PARTIE[p].relacje || {}, moc = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && Z.mocarstwo(stan, x));
    for (const x of moc) {
      const v = (R.mocarstwa || 0) + (R.demokracje && (Z.kraj(stan, x) || {}).u === 'demokracja' ? R.demokracje : 0) + (R.sasiedzi && Z.styk(stan, n, x) ? R.sasiedzi : 0);
      if (v) Z.zmienRelacje(stan, n, x, v);
    }
  }
  function wybory(stan, n) {
    const N = stan.narody[n], kr = N.kr, s = Z.sondazKraju(stan, n), R = K.wybory, wynik = {};
    let suma = 0; for (const p of Object.keys(s)) { wynik[p] = Math.max(1, s[p] + (los(stan) - 0.5) * 2 * R.blad); suma += wynik[p]; }
    for (const p of Object.keys(s)) wynik[p] = Math.round(wynik[p] / suma * 1000) / 10;
    const wyg = Object.keys(wynik).sort((a, b) => wynik[b] - wynik[a])[0], bylo = kr.rz ? kr.rz.p : 'kons', P = Z.PARTIE[wyg];
    kr.wynik = { r: stan.runda, w: wynik, p: wyg }; kr.wyb = stan.runda + R.co; kr.camp = 0; delete kr.zad;
    kr.wygr = wyg === 'kons' ? (kr.wygr || 0) + 1 : 0;
    if (wyg === 'kons') delete kr.rz; else if (wyg !== bylo) { kr.rz = { p: wyg, od: stan.runda }; kr.zadR = stan.runda + K.zadania.po; kr.zadS = 1; }
    if (wyg !== bylo) relacjePoWyborach(stan, n, wyg);
    raport(N, `🗳️ Wybory wygrywa ${P.nazwa}: ${Z.liczba(wynik[wyg], 1)}% głosów.${wyg === 'kons' ? '' : ' Rządzisz dalej, ale ta partia będzie stawiać żądania.'}`);
    if (wyg !== bylo) wpis(stan, `🗳️ ${N.nazwa}: wybory wygrywa ${P.nazwa}.`, 'wazne', [n]);
  }

  // ---- Żądania partii rządzącej -----------------------------------------------------------------------------------------------
  // pozycja: { t: 'ustawa', id } | { t: 'budzet', dz, p } | { t: 'podatki', p } | { t: 'bud', b, cel } | { t: 'pokoj' } | { t: 'umowa', bylo } | { t: 'dymisja', r, od }
  Z.spelnione = function (stan, n, x) {
    const N = stan.narody[n], kr = N.kr;
    switch (x.t) {
      case 'ustawa': return kr.ust.some(u => u.id === x.id);
      case 'budzet': return kr.b[x.dz] === x.p;
      case 'podatki': return kr.p === x.p;
      case 'bud': return Z.liczbaBudynkow(stan, n, x.b, true) >= x.cel;
      case 'pokoj': return !Z.wrogowie(stan, n).length;
      case 'umowa': return Z.umowyNarodu(stan, n).length < x.bylo;
      case 'dymisja': return !kr.min[x.r] || kr.min[x.r].od !== x.od;
    }
    return true;
  };
  const NAZWY_BUDZETU = { woj: 'wojsko', nau: 'naukę', lud: 'ludzi' };
  Z.opisZadaniaRzadu = function (stan, n, x) {
    switch (x.t) {
      case 'ustawa': return `Uchwal ustawę „${Z.USTAWY[x.id].nazwa}”`;
      case 'budzet': return `${x.p ? 'Dużo' : 'Mało'} pieniędzy na ${NAZWY_BUDZETU[x.dz]}`;
      case 'podatki': return x.p ? 'Wysokie podatki' : 'Niskie podatki';
      case 'bud': return `Zbuduj: ${Z.BUDYNKI[x.b].nazwa} (${Math.min(x.cel, Z.liczbaBudynkow(stan, n, x.b, true))} z ${x.cel})`;
      case 'pokoj': return 'Zakończ wojny';
      case 'umowa': return 'Zerwij jedną umowę handlową';
      case 'dymisja': return `Zmień ministra: ${Z.RESORTY[x.r].nazwa.toLowerCase()}`;
    }
    return '';
  };
  // Z.ZADANIA_RZADU: funkcje (stan, n, partia, dodaj) – kolejne części gry dopisują swoje żądania
  Z.ZADANIA_RZADU = [];
  Z.ZADANIA_RZADU.push((stan, n, p, dodaj) => {
    const Q = Z.PARTIE[p].zada, kr = stan.narody[n].kr;
    for (const id of Q.ustawy || []) if (!Z.USTAWY[id].ustroj || Z.USTAWY[id].ustroj.includes(kr.u)) dodaj({ t: 'ustawa', id });
    for (const [dz, q] of Q.budzet || []) dodaj({ t: 'budzet', dz, p: q });
    if (Q.podatki !== null && Q.podatki !== undefined) dodaj({ t: 'podatki', p: Q.podatki });
    for (const b of Q.budynki || []) if (Z.miasta(stan, n).some(m => !Z.bladMiasta(stan, n, b, m.id, Z.gdzie(b) === 'oboz'))) dodaj({ t: 'bud', b, cel: Z.liczbaBudynkow(stan, n, b, true) + (kr.zadS >= 3 ? 2 : 1) });
    if (Q.pokoj && Z.wrogowie(stan, n).length) dodaj({ t: 'pokoj' });
    if (Q.umowa && Z.umowyNarodu(stan, n).length) dodaj({ t: 'umowa', bylo: Z.umowyNarodu(stan, n).length });
    for (const r of Q.dymisja || []) if (kr.min[r]) dodaj({ t: 'dymisja', r, od: kr.min[r].od });
  });
  function noweZadanie(stan, n) {
    const N = stan.narody[n], kr = N.kr, R = K.zadania, l = [];
    for (const f of Z.ZADANIA_RZADU) f(stan, n, kr.rz.p, x => { if (!Z.spelnione(stan, n, x)) l.push(x); });
    if (!l.length) { kr.zadR = stan.runda + R.co; return; }
    const st = ogr(kr.zadS || 1, 1, R.max), w = [];
    while (w.length < Math.min(st, 2) && l.length) { const x = l.splice(Math.floor(los(stan) * l.length), 1)[0]; if (!w.some(y => y.t === x.t && x.t !== 'bud')) w.push(x); }
    kr.zad = { w, do: stan.runda + R.czas - (st >= 3 ? 1 : 0), st };
    raport(N, `📋 ${Z.PARTIE[kr.rz.p].nazwa} żąda: ${w.map(x => Z.opisZadaniaRzadu(stan, n, x).toLowerCase()).join(' oraz ')}. Czas: do końca tury ${kr.zad.do}.`);
  }
  function rozliczZadanie(stan, n, dobrze) {
    const N = stan.narody[n], kr = N.kr, R = K.zadania;
    delete kr.zad; kr.zadR = stan.runda + R.co;
    if (dobrze) {
      kr.zadS = Math.max(1, (kr.zadS || 1) - 1); dodajUlamek(N, 'stabilnosc', R.nagroda);
      return `Żądanie rządu spełnione. Poparcie +${Z.liczba(R.nagroda * 5, 1)}%.`;
    }
    kr.zadS = Math.min(R.max, (kr.zadS || 1) + 1); dodajUlamek(N, 'stabilnosc', R.poparcie);
    const ile = strajk(stan, n, N.obiekty.filter(o => Z.BUDYNKI[o.typ].pkb || Z.BUDYNKI[o.typ].fabryka).length * R.budynki, R.strajk);
    raport(N, `✊ Żądanie rządu niespełnione: strajk. Stoi budynków: ${ile} (${tur(R.strajk)}), poparcie ${Z.liczba(R.poparcie * 5, 0)}%. Następne żądanie będzie trudniejsze.`);
    return '';
  }

  // ---- Bunt i zamach (dyktatury i monarchie) -----------------------------------------------------------------------------------
  Z.ryzykoPrzewrotu = function (stan, n) {
    const N = stan.narody[n], kr = N.kr, R = K.przewrot;
    if (!kr || kr.u === 'demokracja' || stan.runda < R.od || (kr.spokoj || 0) > stan.runda) return 0;
    const p = kroki(N);
    return Math.round(((p <= R.poparcie ? R.szansa + R.zaKrok * (R.poparcie - p) : 0) + (kr.gr.woj < K.grupy.nisko ? R.wojsko : 0)) * (kr.u === 'dyktatura' ? R.dyktatura : 1) * 1000) / 1000;
  };
  function przewrot(stan, n) {
    const N = stan.narody[n], kr = N.kr, R = K.przewrot, zamach = kr.gr.woj < K.grupy.nisko, strata = zaokr(Math.max(0, N.skarb) * R.skarb);
    N.skarb = zaokr(N.skarb - strata);
    const l = Object.keys(kr.min), poszli = [];
    while (poszli.length < R.ministrowie && l.length) { const r = l.splice(Math.floor(los(stan) * l.length), 1)[0]; poszli.push(Z.RESORTY[r].nazwa.toLowerCase()); delete kr.min[r]; kandydaci(stan, kr, r); }
    let nowy = null;
    if (los(stan) < R.ustroj) {
      nowy = zamach ? 'dyktatura' : 'demokracja'; if (nowy === kr.u) nowy = 'demokracja';
      kr.u = nowy; kr.ust = kr.ust.filter(u => !Z.USTAWY[u.id].ustroj || Z.USTAWY[u.id].ustroj.includes(nowy));
      if (nowy === 'demokracja') kr.wyb = stan.runda + K.wybory.co; else delete kr.wyb;
    }
    kr.spokoj = stan.runda + R.spokoj;
    for (const g of Object.keys(kr.gr)) kr.gr[g] = Math.max(kr.gr[g], K.grupy.start - 10);
    const co = zamach ? 'Zamach wojskowy' : 'Bunt';
    raport(N, `💥 ${co}! Strata: ${Z.kasa(strata)}${poszli.length ? `, ministrowie: ${poszli.join(', ')}` : ''}.${nowy ? ` Nowy ustrój: ${Z.USTROJE[nowy].nazwa.toLowerCase()}.` : ''}`);
    wpis(stan, `💥 ${co}: ${N.nazwa}.${nowy ? ` Nowy ustrój: ${Z.USTROJE[nowy].nazwa.toLowerCase()}.` : ''}`, 'wazne', [n]);
  }

  // ---- Tura --------------------------------------------------------------------------------------------------------------------------
  Z.haki.tura.push((stan, n, N) => {
    if (!N.kr) { if (Z.mocarstwo(stan, n)) nowyKraj(stan, n); else return; }
    const kr = N.kr, m = N.mod || {};
    if (m.dyplo) dodajUlamek(N, 'dyplomacja', m.dyplo);
    if (m.straz) dodajUlamek(N, 'wywiadW', m.straz);
    if (stan.runda > 1) {
      for (const g of Object.keys(kr.gr)) { const c = Z.celGrupy(stan, n, g), r = c - kr.gr[g]; kr.gr[g] = Math.round((kr.gr[g] + Math.sign(r) * Math.min(Math.abs(r), K.grupy.krok)) * 10) / 10; }
      if (kr.gr.rob < K.grupy.nisko && los(stan) < K.grupy.strajk) { const ile = strajk(stan, n, K.grupy.strajkBudynki, 1); if (ile) raport(N, `✊ Strajk robotników. Stoi budynków: ${ile} (1 turę).`); }
      if (stan.runda % K.ministrowie.co === 1) for (const r of Object.keys(Z.RESORTY)) kandydaci(stan, kr, r);
    }
    if (kr.wyb && stan.runda >= kr.wyb) wybory(stan, n);
    if (kr.rz) {
      if (kr.zad && kr.zad.w.every(x => Z.spelnione(stan, n, x))) raport(N, `📋 ${rozliczZadanie(stan, n, true)}`);
      else if (kr.zad && stan.runda > kr.zad.do) rozliczZadanie(stan, n, false);
      if (!kr.zad && stan.runda >= (kr.zadR || 0)) noweZadanie(stan, n);
    }
    const ryz = Z.ryzykoPrzewrotu(stan, n);
    if (ryz > 0 && los(stan) < ryz) przewrot(stan, n);
    przelicz(stan, n);
  });
  Z.haki.upadek.push((stan, n) => { const N = stan.narody[n]; delete N.kr; delete N.mod; });

  // ile zmian ustaw zostało w tej turze
  Z.limitZmianUstaw = (stan, n) => K.ustawy.naTure + Z.zRozmiaru(stan, n, 'ustawy');
  Z.limitUstaw = (stan, n) => K.ustawy.max + Z.zRozmiaru(stan, n, 'ustawyMax');
  Z.zostaloUstaw = (stan, n) => { const kr = stan.narody[n].kr; return !kr ? 0 : Math.max(0, Z.limitZmianUstaw(stan, n) - (kr.ustR === stan.runda ? kr.ustN || 1 : 0)); };
  const zmianaUstaw = (stan, kr) => { kr.ustN = kr.ustR === stan.runda ? (kr.ustN || 1) + 1 : 1; kr.ustR = stan.runda; };

  // ---- Akcje -------------------------------------------------------------------------------------------------------------------------
  // powód, dla którego ustawy nie da się teraz uchwalić (null = można)
  Z.bladUstawy = function (stan, n, id) {
    const N = stan.narody[n], kr = N.kr, U = Z.USTAWY[id];
    if (!kr || !U) return 'Nie ma takiej ustawy.';
    if (kr.ust.some(u => u.id === id)) return 'Ta ustawa już działa.';
    if (U.ustroj && !U.ustroj.includes(kr.u)) return `Ustrój: ${Z.USTROJE[kr.u].nazwa.toLowerCase()} – tej ustawy nie ma.`;
    const x = kr.ust.find(u => (U.nie || []).includes(u.id));
    if (x) return `Wyklucza się z ustawą „${Z.USTAWY[x.id].nazwa}”.`;
    if (kr.ust.length >= Z.limitUstaw(stan, n)) return `Działa już ${Z.limitUstaw(stan, n)} ustaw.`;
    if (!Z.zostaloUstaw(stan, n)) return `Najwyżej ${K.ustawy.naTure} zmiany ustaw na turę.`;
    return N.skarb < Z.cenaUstawy(stan, n) ? 'Za mało pieniędzy.' : null;
  };
  Z.cenaUstawy = (stan, n, uchyl) => zaokr((uchyl ? K.ustawy.uchylenie : K.ustawy.koszt) * doplata(stan.narody[n]));
  Z.bladUchylenia = function (stan, n, id) {
    const N = stan.narody[n], u = N.kr && N.kr.ust.find(x => x.id === id);
    if (!u) return 'Ta ustawa nie działa.';
    const t = u.od + K.ustawy.min - stan.runda;
    if (t > 0) return `Uchylić można za ${tur(t)}.`;
    if (!Z.zostaloUstaw(stan, n)) return `Najwyżej ${K.ustawy.naTure} zmiany ustaw na turę.`;
    return N.skarb < Z.cenaUstawy(stan, n, true) ? 'Za mało pieniędzy.' : null;
  };
  // za ile tur można zmienić podatki („p”) albo dział budżetu („woj”, „nau”, „lud”)
  Z.czekaBudzet = function (stan, n, co) { const kr = Z.kraj(stan, n), r = co === 'p' ? kr.pR : kr.bR[co]; return r ? Math.max(0, r + K.co - stan.runda) : 0; };
  Z.cenaGestu = (stan, n) => zaokr(K.grupy.gest.koszt * doplata(stan.narody[n]));
  const plac = (N, k) => { N.skarb = zaokr(N.skarb - k); };
  const POZ = ['niskie', 'zwykłe', 'wysokie'], POB = ['mało', 'zwykle', 'dużo'];
  AKCJE.kraj = function (stan, n, a, N) {
    const kr = N.kr;
    if (!kr) return { ok: false, blad: 'To państwo nie prowadzi własnej polityki.' };
    const zle = blad => ({ ok: false, blad }), ok = tekst => { przelicz(stan, n); return { ok: true, tekst }; };
    if (a.co === 'podatki') {
      const p = +a.p; if (![0, 1, 2].includes(p) || p === kr.p) return zle('Wybierz inną stawkę podatków.');
      const t = Z.czekaBudzet(stan, n, 'p'); if (t) return zle(`Podatki można zmienić za ${tur(t)}.`);
      kr.p = p; kr.pR = stan.runda; return ok(`Podatki: ${POZ[p]}.`);
    }
    if (a.co === 'budzet') {
      const p = +a.p; if (!K.budzet[a.dz] || ![0, 1, 2].includes(p) || p === kr.b[a.dz]) return zle('Wybierz inny poziom wydatków.');
      const t = Z.czekaBudzet(stan, n, a.dz); if (t) return zle(`Ten dział można zmienić za ${tur(t)}.`);
      kr.b[a.dz] = p; kr.bR[a.dz] = stan.runda; return ok(`Pieniądze na ${NAZWY_BUDZETU[a.dz]}: ${POB[p]}.`);
    }
    if (a.co === 'ustawa') {
      const b = Z.bladUstawy(stan, n, a.id); if (b) return zle(b);
      plac(N, Z.cenaUstawy(stan, n)); kr.ust.push({ id: a.id, od: stan.runda }); zmianaUstaw(stan, kr); return ok(`Uchwalono ustawę „${Z.USTAWY[a.id].nazwa}”.`);
    }
    if (a.co === 'uchyl') {
      const b = Z.bladUchylenia(stan, n, a.id); if (b) return zle(b);
      plac(N, Z.cenaUstawy(stan, n, true)); kr.ust = kr.ust.filter(u => u.id !== a.id); zmianaUstaw(stan, kr); return ok(`Uchylono ustawę „${Z.USTAWY[a.id].nazwa}”.`);
    }
    if (a.co === 'minister') {
      const m = Z.RESORTY[a.r] && (kr.kand[a.r] || [])[a.i]; if (!m) return zle('Nie ma takiego kandydata.');
      const c = Z.cenaMinistra(stan, n, a.r, m); if (N.skarb < c) return zle('Za mało pieniędzy.');
      plac(N, c); kr.min[a.r] = { z: m.z, c: m.c, od: stan.runda }; kr.kand[a.r] = kr.kand[a.r].filter(x => x !== m);
      return ok(`Nowy minister – ${Z.RESORTY[a.r].nazwa.toLowerCase()}: ${Z.nazwaMinistra(a.r, m)}.`);
    }
    if (a.co === 'pakietMin') {   // cały zestaw ministrów naraz
      const P = Z.pakietMinistrow(stan, n, a.id); if (!P) return zle('Nie ma takiego zestawu.');
      if (!P.nowi.length) return zle('Ten rząd już pracuje.');
      if (N.skarb < P.cena) return zle(`Za mało pieniędzy (potrzeba ${Z.kasa(P.cena)}).`);
      plac(N, P.cena); for (const x of P.nowi) { kr.min[x.r] = { z: x.m.z, c: x.m.c, od: stan.runda }; kr.kand[x.r] = kr.kand[x.r].filter(q => q !== x.m); }
      return ok(`${Z.PAKIETY_MINISTROW[a.id].nazwa}: ${P.nowi.length} ${P.nowi.length === 1 ? 'nowy minister' : P.nowi.length < 5 ? 'nowi ministrowie' : 'nowych ministrów'}.`);
    }
    if (a.co === 'dymisja') {
      if (!Z.RESORTY[a.r] || !kr.min[a.r]) return zle('To stanowisko jest wolne.');
      delete kr.min[a.r]; return ok(`Minister odwołany: ${Z.RESORTY[a.r].nazwa.toLowerCase()}.`);
    }
    if (a.co === 'kampania') {
      const b = Z.bladKampanii(stan, n); if (b) return zle(b);
      plac(N, Z.cenaKampanii(stan, n)); kr.camp++; return ok(`Kampania wyborcza: +${K.wybory.kampania.ile} pkt w sondażu.`);
    }
    if (a.co === 'gest') {
      if (!Z.GRUPY[a.g]) return zle('Nie ma takiej grupy.');
      if (kr.gest === stan.runda) return zle('Jedno spotkanie na turę.');
      const c = Z.cenaGestu(stan, n); if (N.skarb < c) return zle('Za mało pieniędzy.');
      plac(N, c); kr.gest = stan.runda; kr.gr[a.g] = Math.min(100, zaokr(kr.gr[a.g] + K.grupy.gest.ile)); return ok(`${Z.GRUPY[a.g].nazwa}: zadowolenie +${K.grupy.gest.ile}.`);
    }
    return zle('Nieznane polecenie.');
  };
  // żądanie spełnione w trakcie tury: nagroda od razu
  Z.haki.akcja.push((stan, n, a, w, N) => {
    const kr = N.kr;
    if (kr && kr.rz && kr.zad && kr.zad.w.every(x => Z.spelnione(stan, n, x))) w.tekst = `${w.tekst ? w.tekst + ' ' : ''}${rozliczZadanie(stan, n, true)}`;
  });

  // ---- Doradca ----------------------------------------------------------------------------------------------------------------------
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    const kr = N.kr; if (!kr) return;
    if (kr.zad) { const t = kr.zad.do - stan.runda, x = kr.zad.w.find(x => !Z.spelnione(stan, n, x)); if (x) dodaj({ id: 'zadanie', w: 92 - t * 6, t: `Żądanie rządu: ${Z.opisZadaniaRzadu(stan, n, x).toLowerCase()} (${t > 0 ? `zostało ${tur(t + 1)}` : 'ostatnia tura'}).`, okno: 'kraj', wazne: t <= 0 }); }
    if (kr.wyb && kr.wyb - stan.runda <= 3 && kr.wyb > stan.runda) { const s = Z.sondazKraju(stan, n), naj = Object.keys(s).sort((a, b) => s[b] - s[a]); if (naj[0] !== 'kons' || s.kons - s[naj[1]] < 6) dodaj({ id: 'wybory', w: 66, t: `Wybory za ${tur(kr.wyb - stan.runda)}, a sondaże są słabe. Zrób kampanię.`, okno: 'kraj:wybory' }); }
    const wolne = Object.keys(Z.RESORTY).filter(r => !kr.min[r]).length;
    // ustawy i ministrowie: także na liście przed końcem tury (tylko gdy da się to teraz zrobić)
    const stacM = wolne && Object.keys(Z.RESORTY).some(r => !kr.min[r] && (kr.kand[r] || []).some(m => Z.cenaMinistra(stan, n, r, m) <= N.skarb));
    if (stacM && stan.runda > 1) dodaj({ id: 'min', w: 58, t: `Wolne stanowiska ministrów: ${wolne}. Kandydaci czekają.`, okno: 'kraj:ministrowie', wazne: true });
    const zostalo = Math.min(Z.zostaloUstaw(stan, n), Z.limitUstaw(stan, n) - kr.ust.length);
    if (zostalo > 0 && stan.runda > 1 && Object.keys(Z.USTAWY).some(id => !Z.bladUstawy(stan, n, id))) dodaj({ id: 'ust', w: 57, t: `Ustawy: ${kr.ust.length} z ${Z.limitUstaw(stan, n)}. W tej turze możesz jeszcze uchwalić ${zostalo === 1 ? 'jedną' : 'dwie'}.`, okno: 'kraj:ustawy', wazne: true });
    for (const g of Object.keys(kr.gr)) if (kr.gr[g] < K.grupy.nisko) dodaj({ id: 'gr:' + g, w: 55, t: `${Z.GRUPY[g].nazwa}: niezadowolenie rośnie. Sprawdź powody.`, okno: 'kraj' });
    const r = Z.ryzykoPrzewrotu(stan, n);
    if (r > 0) dodaj({ id: 'przewrot', w: 87, t: `Grozi ci przewrót: ${Math.round(r * 100)}% na turę. Popraw poparcie albo nastroje w wojsku.`, okno: 'kraj' });
  });

  // ---- Komputer -----------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A) => {
    const gust = (stan, n, k) => A.gust(stan, n, 'kr' + k);
    // ile warte są skutki dla tego państwa
    function wartosc(stan, n, N, x) {
      const m = x.mod || {}, g = x.gr || {}, wojna = Z.wrogowie(stan, n).length > 0, p = kroki(N), kr = N.kr;
      const W = { podatki: 12, pkb: 12, poparcie: p < 0 ? 1.1 : p < 3 ? 0.7 : 0.35, koszty: -9, sila: wojna ? 12 : 6, nauka: 1.6, korupcja: -14, rekrut: wojna ? 2 : 1, budowa: 5, kontrakty: 4, sprzet: wojna ? 4 : 2, wywiad: 1, fabryki: wojna ? 3 : 1, zagranica: 1, ludnosc: 1, duchy: 1, zuzycie: -3, wplywy: 4, dyplo: 5, straz: 5, farmy: 2, oze: 1, zloza: 4, prad: 2, emisja: -0.5, zwiad: 1, zaop: wojna ? 3 : 0.3, doswiadczenie: wojna ? 1 : 0.2 };
      let w = 0;
      for (const [k, v] of Object.entries(m)) w += (W[k] || 0) * v;
      for (const [k, v] of Object.entries(g)) w += v * (kr.gr[k] < 40 ? 0.03 : kr.gr[k] > 65 ? 0.004 : 0.012);
      return w;
    }
    const zrob = (stan, n, a) => Z.akcja(stan, n, Object.assign({ typ: 'kraj' }, a)).ok;
    AI.kraj = function (stan, n, N) {
      const kr = N.kr; if (!kr) return;
      const wojna = Z.wrogowie(stan, n).length > 0, p = kroki(N), zapas = 12, stac = c => N.skarb >= c + zapas;
      // żądania partii rządzącej: komputer próbuje je spełnić
      const zad = kr.zad ? kr.zad.w.filter(x => !Z.spelnione(stan, n, x)) : [], chroni = new Set(kr.zad ? kr.zad.w.filter(x => x.t === 'ustawa').map(x => x.id) : []);
      const zwolnij = nowa => {   // miejsce na ustawę: uchyl wykluczającą się albo najmniej wartą
        const l = kr.ust.filter(u => !chroni.has(u.id) && !Z.bladUchylenia(stan, n, u.id)), kol = l.find(u => (Z.USTAWY[nowa].nie || []).includes(u.id));
        const naj = kol || (kr.ust.length >= Z.limitUstaw(stan, n) ? l.sort((a, b) => wartosc(stan, n, N, Z.USTAWY[a.id]) - wartosc(stan, n, N, Z.USTAWY[b.id]))[0] : null);
        return !!naj && zrob(stan, n, { co: 'uchyl', id: naj.id });
      };
      for (const x of zad) {
        if (x.t === 'ustawa') { if (!zrob(stan, n, { co: 'ustawa', id: x.id })) zwolnij(x.id); }
        else if (x.t === 'budzet') zrob(stan, n, { co: 'budzet', dz: x.dz, p: x.p });
        else if (x.t === 'podatki') zrob(stan, n, { co: 'podatki', p: x.p });
        else if (x.t === 'bud') Z.akcja(stan, n, { typ: 'buduj', budynek: x.b, tryb: 'budowa' });
        else if (x.t === 'dymisja') zrob(stan, n, { co: 'dymisja', r: x.r });
        else if (x.t === 'umowa') { const u = Z.umowyNarodu(stan, n).sort((a, b) => Z.relacja(stan, n, a) - Z.relacja(stan, n, b))[0]; if (u) Z.akcja(stan, n, { typ: 'zerwijUmowe', cel: u }); }
        else if (Z.AI_ZADANIA && Z.AI_ZADANIA[x.t]) Z.AI_ZADANIA[x.t](stan, n, x);
      }
      if (!kr.zad) {
        // stawki: przy dobrym poparciu wysokie podatki, przy złym niskie; na wojnie pieniądze dla wojska
        const cp = p >= 4 ? 2 : p <= -3 && N.skarb > 0 ? 0 : 1;
        if (cp !== kr.p && !Z.czekaBudzet(stan, n, 'p') && gust(stan, n, 'p' + stan.runda) < 0.4) zrob(stan, n, { co: 'podatki', p: cp });
        const cel = { woj: wojna || kr.gr.woj < 35 ? 2 : 1, nau: gust(stan, n, 'nauka') < 0.4 && p > -1 && !wojna ? 2 : 1, lud: p <= -1 ? 2 : 1 };
        for (const [dz, q] of Object.entries(cel)) if (kr.b[dz] !== q && !Z.czekaBudzet(stan, n, dz) && gust(stan, n, dz + stan.runda) < 0.5) zrob(stan, n, { co: 'budzet', dz, p: q });
        for (let i = 0; i < Z.limitZmianUstaw(stan, n) && kr.ust.length < Z.limitUstaw(stan, n) && stac(Z.cenaUstawy(stan, n) * (i ? 4 : 1.5)) && gust(stan, n, 'u' + stan.runda) < 0.5; i++) {
          const u = Object.keys(Z.USTAWY).filter(id => !Z.bladUstawy(stan, n, id)).map(id => [id, wartosc(stan, n, N, Z.USTAWY[id]) + gust(stan, n, id) * 1.1]).sort((a, b) => b[1] - a[1])[0];
          if (!u || !(u[1] > 0.5) || !zrob(stan, n, { co: 'ustawa', id: u[0] })) break;
        }
      }
      // ministrowie: jeden na turę, najlepszy z kandydatów
      const wolny = Object.keys(Z.RESORTY).find(r => !kr.min[r]);
      if (wolny && stac(K.ministrowie.koszt * 1.4)) {
        const i = (kr.kand[wolny] || []).map((m, i) => [i, wartosc(stan, n, N, { mod: Z.skutkiMinistra(wolny, m), gr: Z.RESORTY[wolny].zawody[m.z].gr }) - Z.CHARAKTERY_MINISTROW[m.c].cena * 0.1]).sort((a, b) => b[1] - a[1])[0];
        if (i) zrob(stan, n, { co: 'minister', r: wolny, i: i[0] });
      }
      if (kr.wyb && !Z.bladKampanii(stan, n) && stac(Z.cenaKampanii(stan, n))) { const s = Z.sondazKraju(stan, n); if (s.kons - Math.max(s.cl, s.sl, s.sp) < 8) zrob(stan, n, { co: 'kampania' }); }
      const g = Object.keys(kr.gr).sort((a, b) => kr.gr[a] - kr.gr[b])[0];
      if (kr.gr[g] < K.grupy.nisko + 4 && stac(Z.cenaGestu(stan, n) * 2)) zrob(stan, n, { co: 'gest', g });
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
