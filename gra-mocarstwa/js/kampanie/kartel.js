// ============================================================================
//  MOCARSTWA – kampania „Kartel”: planowanie tras przemytu po mapie drogowej Costa Verana (zasady, bez okien)
//  Ekran: kartel-ekran.js, wygląd: kartel.css, szkielet: rdzen.js.
//
//  Rozdziały mają pięć różnych plansz (g.tryb):
//    'noce'      1 Jedna furgonetka, 2 Kryjówki, 3 Koperty, 4 (po kolacji), 5 Kret – wieczorem plan tras, potem noc odgrywana co pół godziny
//    'kolacja'   4 – podział dróg między trzy kartele przy stole, sześć dań = sześć propozycji
//    'pralnia'   6 – ulica z firmami i księga: wpłaty dzień po dniu przez trzy tygodnie
//    'wojna'     7 – ekipy na mapie, rozkazy wszystkich stron wykonują się naraz
//    'final'     8 – jedna noc godzina po godzinie: pościg, pasażerowie, towar i zeszyt
//
//  Stan k.g (zwykły JSON):
//    dr: { idDrogi: { a, b, r (a asfalt, s szuter, t ścieżka, m morze, r rzeka), d (długość), w (wygięcie) } }, xy: { miejsce: [x, y] }, akt: [miejsca w grze]
//    noc, limit, faza 'plan' | 'noc', kasa (tys.), cieplo: { droga: 0–6 }, pog: [pogoda nocy], dz (dzień tygodnia pierwszej nocy)
//    ludzie: [{ id, spokoj, noga, lojal, stan, do (noc powrotu), spalony }], auta: [{ id, typ, gdzie, zep (noc naprawy) }]
//    zlec: [zlecenia], sklad: { miejsce: { zlecenie: sztuki } }, kryj: { miejsce: { poj, tol, ciek, zamk } }, pat: [patrole], notatki: [co widziano]
//    plany: { auto: { kier, trasa, start, limit } }, zwiad: [miejsca], noc_: { t, kursy, tel, zd } (trwająca noc), raport (ostatni ranek)
//    kartki: [prośby na lodówce], sms: [wiadomości], sym: { miejsce: −3..3 }, hist: { … decyzje całej kampanii do zakończenia … }
//    post / gliny / grafik (r. 3), kol (r. 4), kret (r. 5), pr (r. 6), wo (r. 7), fi (r. 8)
// ============================================================================
(function (global) {
  'use strict';
  const KG = global.Mocarstwa.KG, { los, rzut, wybierz, tasuj, szansa, ogr, poz, odmiana } = KG, GID = 'kartel';

  // ---- Liczby do strojenia (kolejność: łatwy, średni, trudny, legenda) ---------------------------------------------------------------------------------
  const L = {
    TMAX: 16,                                            // noc: 21:00–5:00, co pół godziny
    r1: { noce: [7, 6, 6, 6], cel: [14, 21, 22, 23], pat: [2, 3, 4, 4], zwiad: [2, 2, 2, 1], kasa: 6 },
    r2: { noce: [12, 11, 10, 10], cel: [18, 27, 28, 28], pat: [3, 4, 5, 5], zwiad: [3, 2, 2, 2], kasa: [46, 38, 34, 32] },
    r3: { noce: [12, 12, 11, 10], cel: [2, 3, 3, 3], pat: [2, 2, 3, 4], zwiad: [2, 2, 2, 2], kasa: [62, 52, 48, 44] },
    r4: { dan: [7, 6, 5, 5], prog: [0.84, 0.92, 0.96, 0.98], noce: [6, 5, 5, 5], cel: [14, 20, 24, 25], pat: [2, 3, 4, 4], zwiad: [3, 2, 2, 2], kasa: [30, 24, 20, 18] },
    r5: { noce: [9, 8, 8, 7], cel: [16, 26, 28, 29], rutyna: [1, 2, 2, 2], pat: [2, 3, 3, 3], zwiad: [3, 2, 2, 2], proby: [3, 2, 1, 1], podejrz: [5, 6, 7, 7], kasa: [30, 24, 22, 20] },
    r6: { dni: 21, cel: [154, 166, 174, 180], zarzuty: [6, 6, 5, 5], start: [70, 60, 55, 55], doplyw: [9, 9, 9, 9] },
    r7: { noce: [13, 12, 11, 11], ekipy: [4, 4, 3, 3], wrog: [2, 3, 3, 3], trzymaj: [2, 3, 3, 3], kasa: [34, 28, 24, 20] },
    r8: { tury: [13, 12, 12, 12], lowcy: [3, 4, 4, 5], posilki: [[6], [4, 8], [3, 6, 9], [3, 5, 7, 9]], skrz: [12, 15, 17, 18], ludzi: [5, 6, 6, 6] }
  };
  const lv = (k, t) => (Array.isArray(t) ? t[KG.POZIOMY[k.poz].nr] : t);

  // ---- Mapa: miejsca [nazwa, rodzaj, x, y, opis] ---------------------------------------------------------------------------------------------------------
  const M = {
    sal: ['Puerto Sal', 'port', 110, 560, 'Port solny. Sól widać wszędzie, celników rzadziej.'], bar: ['La Barca', 'wies', 245, 640, 'Czterdzieści łodzi, jedna działająca lampa na molo.'],
    ver: ['Puerto Verano', 'port', 430, 610, 'Duży port. Dźwigi pracują całą noc, strażnicy na zmianę.'], far: ['Punta Faro', 'latarnia', 585, 655, 'Latarnia, latarnik i jego gołębie.'],
    chi: ['Puerto Chico', 'port', 770, 600, 'Mały port, w którym wszyscy znają numery rejestracyjne.'], man: ['Manglar', 'wies', 905, 560, 'Domy na palach. Komary mają pierwszeństwo.'],
    pal: ['Palma Sola', 'wies', 45, 440, 'Była jedna palma. Uschła, nazwa została.'], tel: ['San Telmo', 'miasto', 200, 480, 'Winiarnie i komisariat naprzeciw siebie.'],
    cru: ['Cruce Viejo', 'skrzyz', 325, 535, 'Cztery drogi, stacja paliw i bar „Pod Kogutem”.'], rit: ['Santa Rita', 'dom', 350, 420, 'Dom. Garaż, lodówka i ciotka na piętrze.'],
    mol: ['El Molino', 'wies', 510, 510, 'Młyn stoi od wojny. Nikt nie pamięta której.'], hor: ['Los Hornos', 'wies', 650, 530, 'Cegielnia. Dym zasłania drogę we wtorki.'],
    sol: ['La Soledad', 'wies', 95, 330, 'Osiemdziesięcioro mieszkańców i kino bez dachu.'], bur: ['Dos Burros', 'wies', 235, 350, 'Osłów jest siedem. Nazwy nie zmieniono, bo tablica drogo kosztuje.'],
    sto: ['Veranópolis', 'stolica', 490, 380, 'Stolica. Sąd, ministerstwa i korki także o drugiej w nocy.'], cam: ['Campo Nuevo', 'wies', 625, 410, 'Osiedle robotnicze przy polach trzciny.'],
    rio: ['Río Quieto', 'miasto', 765, 455, 'Przeprawa promowa. Prom nazywa się „Zaraz”.'], adu: ['La Aduana', 'miasto', 900, 420, 'Urząd celny z widokiem na przemytników.'],
    tre: ['Tres Cruces', 'miasto', 130, 210, 'Trzy kościoły, trzy wesela w każdą sobotę.'], poz: ['El Pozo', 'wies', 290, 235, 'Jedyna studnia w okolicy i kolejka do niej.'],
    kla: ['Klasztor', 'klasztor', 405, 275, 'Siostry robią ser i nie zadają pytań.'], min: ['Las Minas', 'miasto', 560, 255, 'Kopalnia zamknięta, górnicy zostali.'],
    val: ['Valle Hondo', 'wies', 690, 290, 'Dolina, w której telefon łapie zasięg na dachu szkoły.'], pue: ['Puente Roto', 'wies', 815, 310, 'Most naprawiono w zeszłym roku. Prawie.'],
    nid: ['Nido del Cóndor', 'wies', 205, 95, 'Kondorów brak. Są kozy.'], olv: ['San Olvido', 'miasto', 345, 120, 'Miasteczko, o którym zapomniał nawet urząd skarbowy.'],
    pie: ['Piedra Alta', 'wies', 500, 140, 'Skała, pod nią karczma, pod karczmą piwnica.'], nie: ['La Niebla', 'wies', 645, 150, 'Mgła od września do sierpnia.'],
    cua: ['Cuatro Vientos', 'wies', 790, 180, 'Wiatraki i psy pasterskie.'], paso: ['Paso del Viento', 'granica', 420, 35, 'Północne przejście. Szlaban podnosi się ręcznie.'],
    est: ['Puesto Este', 'granica', 945, 250, 'Wschodnie przejście. Kolejka stoi od rana, w nocy śpi.']
  };
  const nazwa = m => M[m][0];
  // z nazw odmienia się tylko Klasztor: wM – „w …”, doM – „do …”, „z …”, „koło …”
  const wM = m => (m === 'kla' ? 'Klasztorze' : nazwa(m)), doM = m => (m === 'kla' ? 'Klasztoru' : nazwa(m));
  // Drogi nazwane (podział przy kolacji): cechy i odcinki [a, b, rodzaj, szansa że jest]
  const CECHY = { morze: ['🌊', 'wybrzeże'], gory: ['⛰️', 'góry'], granica: ['🛂', 'granica'], miasto: ['🏙️', 'miasta'], cien: ['🌙', 'odludzie'] };
  const SZLAKI = {
    solna: ['Droga Solna', { morze: 2 }, [['pal', 'sal', 's'], ['sal', 'bar', 'a'], ['bar', 'ver', 'a'], ['bar', 'cru', 's']]],
    zach: ['Trakt Zachodni', { cien: 2, morze: 1 }, [['pal', 'sol', 'a'], ['pal', 'tel', 's', 0.6], ['tel', 'sol', 's', 0.6], ['sol', 'tre', 'a']]],
    winna: ['Szosa Winna', { miasto: 1, morze: 1 }, [['sal', 'tel', 'a'], ['tel', 'cru', 'a'], ['tel', 'rit', 's', 0.7]]],
    osla: ['Ośla Droga', { cien: 2, gory: 1 }, [['tel', 'bur', 's'], ['sol', 'bur', 's'], ['bur', 'tre', 's']]],
    siod: ['Siódemka', { miasto: 2 }, [['ver', 'cru', 'a'], ['cru', 'rit', 'a'], ['rit', 'sto', 'a'], ['cru', 'mol', 's', 0.6]]],
    aleja: ['Aleja Republiki', { miasto: 2, morze: 1 }, [['ver', 'mol', 'a'], ['mol', 'sto', 'a'], ['mol', 'hor', 'a']]],
    mnich: ['Droga Mnichów', { miasto: 1, gory: 1 }, [['bur', 'rit', 'a'], ['bur', 'poz', 'a'], ['poz', 'rit', 's', 0.5], ['rit', 'kla', 's'], ['kla', 'poz', 's'], ['kla', 'sto', 'a']]],
    serp: ['Serpentyna', { gory: 2, granica: 2 }, [['tre', 'nid', 'a'], ['nid', 'olv', 's'], ['poz', 'nid', 's', 0.5], ['poz', 'olv', 'a'], ['kla', 'olv', 't', 0.7], ['nid', 'paso', 't'], ['olv', 'paso', 'a']]],
    gorn: ['Droga Górnicza', { gory: 1, granica: 1, miasto: 1 }, [['sto', 'min', 'a'], ['kla', 'min', 's', 0.6], ['min', 'pie', 'a'], ['pie', 'paso', 'a'], ['olv', 'pie', 's']]],
    mgla: ['Droga Mglista', { gory: 2, cien: 2 }, [['pie', 'nie', 'a'], ['min', 'nie', 's', 0.6], ['nie', 'val', 's'], ['nie', 'cua', 's']]],
    latar: ['Droga Latarników', { morze: 2, cien: 1 }, [['ver', 'far', 's'], ['far', 'hor', 's', 0.8], ['hor', 'chi', 'a'], ['hor', 'cam', 'a']]],
    rzecz: ['Droga Rzeczna', { morze: 1, cien: 1 }, [['chi', 'rio', 'a'], ['man', 'rio', 't', 0.6], ['cam', 'rio', 'a'], ['val', 'rio', 't', 0.6]]],
    celna: ['Droga Celna', { granica: 2, morze: 1 }, [['chi', 'man', 'a'], ['man', 'adu', 'a'], ['rio', 'adu', 'a'], ['adu', 'est', 'a']]],
    most: ['Droga Mostowa', { granica: 2, gory: 1 }, [['val', 'pue', 'a'], ['rio', 'pue', 's'], ['pue', 'est', 'a'], ['adu', 'pue', 's', 0.5], ['cua', 'pue', 's'], ['cua', 'est', 'a'], ['val', 'cua', 't', 0.6]]],
    polna: ['Droga Polna', { cien: 1, miasto: 1 }, [['sto', 'cam', 'a'], ['cam', 'val', 's'], ['min', 'cam', 's', 0.6], ['min', 'val', 'a']]]
  };
  const WODA = [['pal', 'sal', 'm'], ['sal', 'bar', 'm'], ['bar', 'ver', 'm'], ['ver', 'far', 'm'], ['far', 'chi', 'm'], ['chi', 'man', 'm'], ['man', 'rio', 'r'], ['rio', 'pue', 'r']];
  const RODZAJ = { a: 'asfalt', s: 'szuter', t: 'ścieżka', m: 'morze', r: 'rzeka' };
  const PORTY = ['sal', 'ver', 'chi'], GRANICE = ['paso', 'est'];
  const OBSZAR = {
    1: ['sal', 'bar', 'ver', 'pal', 'tel', 'cru', 'rit', 'mol', 'sto', 'bur', 'sol', 'far'],
    2: ['sal', 'bar', 'ver', 'pal', 'tel', 'cru', 'rit', 'mol', 'sto', 'bur', 'sol', 'tre', 'poz', 'kla', 'nid', 'olv', 'pie', 'min', 'paso']
  };

  // ---- Pojazdy: pojemność, jak bardzo rzuca się w oczy, szybkość po rodzajach dróg, ucieczka ------------------------------------------------------------
  const AUTA = {
    furgon: { n: 'Furgonetka', i: '🚐', poj: 6, wid: 3, v: { a: 48, s: 36 }, uc: 0, cena: 14, op: 'Bierze sześć skrzynek i przeciętną ilość podejrzeń.', msc: 5 },
    moto: { n: 'Motocykl', i: '🏍️', poj: 2, wid: 1, v: { a: 66, s: 54, t: 40 }, uc: 25, cena: 8, op: 'Jeździ ścieżkami. Dwie skrzynki i ani jednej więcej.', msc: 1 },
    ciez: { n: 'Ciężarówka', i: '🚚', poj: 12, wid: 5, v: { a: 47 }, uc: -25, cena: 22, op: 'Tylko asfalt. Słychać ją dwie wsie dalej.', msc: 8 },
    taxi: { n: 'Taksówka', i: '🚕', poj: 3, wid: 1, v: { a: 60, s: 34 }, uc: 10, cena: 12, op: 'Nikt nie patrzy na taksówki, póki żadnej nie potrzebuje.', msc: 3 },
    kara: { n: 'Karawan', i: '⚰️', poj: 5, wid: 0, v: { a: 46, s: 34 }, uc: -10, cena: 17, op: 'Do północy nikt go nie zatrzyma. Po północy każdy zapyta, dokąd.', msc: 4 },
    lody: { n: 'Lodziarka', i: '🍦', poj: 4, wid: 1, v: { a: 46, s: 34 }, uc: 0, cena: 11, op: 'Gra melodyjkę. W deszczu wygląda podejrzanie.', msc: 3 },
    lodz: { n: 'Łódź', i: '🚤', poj: 7, wid: 2, v: { m: 54, r: 42 }, uc: 10, cena: 15, op: 'Morze i rzeka. Do portu, latarni, Manglar, Río Quieto i Puente Roto.', msc: 6 },
    mul: { n: 'Muł Kandydat', i: '🫏', poj: 2, wid: -1, v: { a: 28, s: 28, t: 28 }, uc: -30, cena: 4, op: 'Powolny, wszędzie wejdzie. Policja nie ma na niego formularza.', msc: 1 }
  };
  // ---- Towary (umowne) -------------------------------------------------------------------------------------------------------------------------------------------
  const TOWAR = {
    skrz: { n: 'skrzynki', o: ['skrzynka', 'skrzynki', 'skrzynek'], i: '📦', op: '' },
    papi: { n: 'papierosy', o: ['karton', 'kartony', 'kartonów'], i: '🚬', op: '' },
    szma: { n: 'szmaragdy', o: ['kasetka', 'kasetki', 'kasetek'], i: '💚', op: 'drogie' },
    anty: { n: 'antyki', o: ['paka', 'paki', 'pak'], i: '🏺', op: 'na szutrze pęka' },
    sery: { n: 'ser bez akcyzy', o: ['krąg', 'kręgi', 'kręgów'], i: '🧀', op: 'krótki termin' },
    list: { n: 'przesyłki', o: ['przesyłka', 'przesyłki', 'przesyłek'], i: '✉️', op: 'na godzinę' },
    fort: { n: 'fortepian', o: ['skrzynia', 'skrzynie', 'skrzyń'], i: '🎹', op: 'nie da się podzielić' }
  };
  const sztuk = (t, n) => `${n} ${odmiana(n, ...TOWAR[t].o)}`, skrzynek = n => `${n} ${odmiana(n, 'skrzynka', 'skrzynki', 'skrzynek')}`, noce = n => `${n} ${odmiana(n, 'noc', 'noce', 'nocy')}`;
  const KLIENCI = ['Hurtownik Benito', 'Wdowa Cardenas', 'Doktor Pim', 'Właściciel kina', 'Fryzjer Amadeo', 'Kapitan bez statku', 'Pani od zegarów', 'Bracia Kowal', 'Aptekarka Zoe', 'Sędzia na emeryturze', 'Trener kogutów', 'Kucharz z ambasady', 'Proboszcz Celestyn', 'Kolekcjoner Vidal', 'Dyrektorka szkoły tańca', 'Zegarmistrz Luca'];

  // ---- Ludzie: cechy i rodziny --------------------------------------------------------------------------------------------------------------------------------------
  const CECHA = {
    skroty: 'szuter jak asfalt', przyst: 'patrole znają jego twarz: podejrzenia −1', pirat: 'ucieczka +20%, droga grzeje się mocniej', gory: 'góry: szuter i ścieżki o jedną trzecią szybciej', aktor: 'rozmowa z patrolem +15%',
    mech: 'zepsute auta wracają po jednej nocy', babcia: 'podejrzenia −2, w domu do 3:00', maryn: 'łódź o jedną czwartą szybciej, podejrzenia na wodzie −1', cicha: 'nie grzeje dróg', mundur: 'wie, kto bierze koperty; koperta o 2 tys. tańsza',
    fart: 'raz na rozdział nieudana rozmowa mimo wszystko się udaje', siostra: 'ranni wracają szybciej', mlody: 'nie bierze zaliczki', papier: 'rozmowa +20% przy najwyżej 4 sztukach'
  };
  const OSOBY = {
    mari: ['Marisol Vega', 'k', 29, 2, 2, 'skroty', 'Kuzynka. Jeździ bez świateł i bez pytań.', 'córka Lula, lat siedem', { s: 2, w: 1, k: '#2a1a14', d: 'kolczyki' }],
    nando: ['Nando Ruiz', 'm', 56, 2, 0, 'przyst', 'Trzydzieści lat w autobusie. Nadal zwalnia przy przystankach.', 'żona Carmen, serce', { s: 2, w: 4, k: '#8a8580', d: 'wasy' }],
    iga: ['Iga Wrona', 'k', 33, 1, 3, 'pirat', 'Przyjechała na tydzień, jedenaście lat temu.', 'brat w Gdyni, dzwoni w niedziele', { s: 0, w: 2, k: '#c69a4f', d: 'okulary' }],
    otto: ['Otto Brandl', 'm', 61, 1, 1, 'gory', 'Przewodnik górski. Nie uznaje dolin.', 'pies Bruno', { s: 0, w: 5, k: '#d8d4cc', d: 'kapelusz' }],
    bea: ['Beatriz Soler', 'k', 37, 2, 0, 'aktor', 'Grała w telenoweli matkę samej siebie.', 'syn Leo na studiach', { s: 1, w: 3, k: '#6a1f1a', d: 'szminka' }],
    yusuf: ['Yusuf Demir', 'm', 45, 1, 1, 'mech', 'Mechanik. Silnik poznaje po kaszlu.', 'trzy siostry na utrzymaniu', { s: 2, w: 0, k: '#1d1714', d: 'broda' }],
    dolo: ['Dolores Quispe', 'k', 67, 3, 0, 'babcia', 'Babcia trojga wnuków. Częstuje patrole ciastem.', 'wnuki: Ana, Rafa i Mateo', { s: 3, w: 6, k: '#b9b4ae', d: 'chusta' }],
    kofi: ['Kofi Mensah', 'm', 35, 1, 2, 'maryn', 'Rybak. Na lądzie choruje.', 'żona Ama w ósmym miesiącu', { s: 4, w: 0, k: '#120d0b', d: 'czapka' }],
    lien: ['Lien Tran', 'k', 26, 1, 2, 'cicha', 'Kurierka. Przez trzy lata nikt nie zauważył, że wchodzi.', 'rodzice prowadzą bar z zupą', { s: 1, w: 7, k: '#15121a', d: '' }],
    ramon: ['Ramón Paz', 'm', 52, 2, 1, 'mundur', 'Były policjant. Mówi, że odszedł sam.', 'córka Eva, też policjantka', { s: 2, w: 4, k: '#3a332e', d: 'blizna' }],
    silvio: ['Silvio Neri', 'm', 39, 1, 2, 'fart', 'Hazardzista. Dom przegrał, garaż wygrał.', 'była żona Franca i alimenty', { s: 1, w: 5, k: '#241a16', d: 'okulary' }],
    agne: ['Agneta Lund', 'k', 48, 2, 0, 'siostra', 'Pielęgniarka. Szyje równo, prowadzi wolno.', 'mąż na wózku, Henrik', { s: 0, w: 2, k: '#e3cf9d', d: '' }],
    pabl: ['Pablito Ortega', 'm', 19, 0, 2, 'mlody', 'Prawo jazdy od marca. Od którego marca, nie mówi.', 'mama Consuelo, dzwoni co godzinę', { s: 2, w: 1, k: '#1d1310', d: 'czapka' }],
    hass: ['Hassan Idrissi', 'm', 58, 2, 0, 'papier', 'Handlarz dywanów. Ma papier na wszystko, także na papier.', 'syn Karim, księgowy', { s: 3, w: 0, k: '#4a4440', d: 'wasy' }],
    greta: ['Greta Olsen', 'k', 44, 2, 1, 'aktor', 'Sprzedawała ubezpieczenia. Przekona każdego do wszystkiego.', 'siostra Maja na odwyku', { s: 0, w: 3, k: '#a7642d', d: 'kolczyki' }],
    tomas: ['Tomás Heredia', 'm', 31, 1, 2, 'gory', 'Pasterz. Zna każdą ścieżkę i każdą kozę z imienia.', 'ojciec Eliseo i trzydzieści kóz', { s: 3, w: 1, k: '#1a120e', d: 'kapelusz' }]
  };
  const ZWIAD = ['Ofelia z okna', 'Tito na rowerze', 'Listonosz Eusebio', 'Siostra Perpetua'];
  const imie = id => OSOBY[id][0].split(' ')[0], kobieta = id => OSOBY[id][1] === 'k';

  // ---- Patrole: nazwiska i zwyczaje ------------------------------------------------------------------------------------------------------------------------------------
  const PATROLE = ['Sierżant Baltazar', 'Kapral Nieves', 'Kapitan Salgado', 'Porucznik Prado', 'Sierżant Pico', 'Kapral Mendoza', 'Starsza sierżant Luz', 'Duży Memo', 'Porucznik Ferrer', 'Sierżant Onofre', 'Kapral Teodora', 'Kapitan Zamora'];
  const ZWYCZAJ = {   // typ: [ile nocy obserwacji wystarczy, opis]
    staly: [2, 'co noc to samo'], para: [3, 'na zmianę: noc parzysta i nieparzysta'], kolo: [3, 'co noc przesuwa się o jedno miejsce'], targ: [3, 'inaczej w piątki i soboty'],
    pogoda: [2, 'w deszczu siedzi na komendzie'], wech: [2, 'do pierwszej stoi na najcieplejszej drodze w okolicy'], spioch: [2, 'po pierwszej śpi w radiowozie'], msciwy: [2, 'wraca tam, gdzie ostatnio kogoś widział']
  };
  const DNI = ['pn', 'wt', 'śr', 'czw', 'pt', 'sob', 'nd'], DNIP = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'];

  // ---- Mapa: losowanie, sąsiedztwo, czasy przejazdu ------------------------------------------------------------------------------------------------------------------
  function nowaMapa(k) {
    const g = k.g; g.xy = {}; g.dr = {};
    for (const m in M) g.xy[m] = [M[m][2] + rzut(k, -13, 13), M[m][3] + rzut(k, -11, 11)];
    const dodaj = (a, b, r, sz) => { const [x1, y1] = g.xy[a], [x2, y2] = g.xy[b], d = Math.hypot(x1 - x2, y1 - y2); g.dr[a + (r === 'm' || r === 'r' ? '~' : '-') + b] = { a, b, r, d: Math.round(d * (r === 'a' ? 1.04 : 1.1)), w: rzut(k, -14, 14), sz: sz || null }; };
    for (const s in SZLAKI) for (const [a, b, r, p] of SZLAKI[s][2]) if (p === undefined || szansa(k, p)) dodaj(a, b, r, s);
    for (const [a, b, r] of WODA) dodaj(a, b, r);
    // do każdego miejsca prowadzi droga lądowa; w obszarach pierwszych rozdziałów co najmniej dwie, żeby było co wybierać
    for (const o of [OBSZAR[1], OBSZAR[2], Object.keys(M)]) for (const m of o) { if (m === 'far' || m === 'pal') continue; const ile = () => Object.values(g.dr).filter(e => e.r !== 'm' && e.r !== 'r' && (e.a === m || e.b === m) && o.includes(e.a) && o.includes(e.b)).length;
      if (ile() < 2) for (const s in SZLAKI) for (const [a, b, r] of SZLAKI[s][2]) if (ile() < 2 && (a === m || b === m) && o.includes(a) && o.includes(b) && !g.dr[a + '-' + b]) dodaj(a, b, r, s); }
  }
  const PAM = new WeakMap();   // sąsiedztwo liczone raz na mapę (poza stanem gry)
  function sasiedzi(k, m) {
    const g = k.g; let p = PAM.get(g.dr); if (!p || p.n !== g.akt.length) { p = { n: g.akt.length, s: {} }; const A = new Set(g.akt); g.akt.forEach(x => { p.s[x] = []; }); for (const e in g.dr) { const { a, b, r } = g.dr[e]; if (A.has(a) && A.has(b)) { p.s[a].push({ e, do: b, r }); p.s[b].push({ e, do: a, r }); } } PAM.set(g.dr, p); }
    return p.s[m] || [];
  }
  const drogi = k => { const A = new Set(k.g.akt); return Object.keys(k.g.dr).filter(e => A.has(k.g.dr[e].a) && A.has(k.g.dr[e].b)); };
  const drugi = (k, e, m) => (k.g.dr[e].a === m ? k.g.dr[e].b : k.g.dr[e].a);
  const opisDrogi = (k, e) => { const x = k.g.dr[e]; return `${nazwa(x.a)}–${nazwa(x.b)}`; };
  const pogoda = (k, n) => k.g.pog[(n === undefined ? k.g.noc : n) - 1] || 'sucho', dzien = (k, n) => (k.g.dz + (n === undefined ? k.g.noc : n) - 1) % 7;
  const cechaOs = (k, os) => (os && OSOBY[os] ? OSOBY[os][5] : '');
  // ile półgodzin jedzie dany pojazd daną drogą; null = nie przejedzie
  function czas(k, e, typ, os) {
    const { r, d } = k.g.dr[e], v0 = AUTA[typ].v, c = cechaOs(k, os); let v = v0[r]; if (!v) return null;
    if (r === 's' && c === 'skroty' && v0.a) v = Math.max(v, v0.a); if ((r === 's' || r === 't') && c === 'gory') v *= 1.33; if ((r === 'm' || r === 'r') && c === 'maryn') v *= 1.25;
    if (r === 's' && k.g.pog && pogoda(k) === 'deszcz') v *= 0.8;
    return Math.max(1, Math.round(d / v));
  }
  // najszybsza trasa między dwoma miejscami; omin = lista dróg, których nie wolno użyć
  function najkr(k, od, cel, typ, os, omin) {
    if (od === cel) return { t: 0, trasa: [od] }; const T = { [od]: 0 }, z = {}, zam = new Set();
    for (;;) { let u = null; for (const x in T) if (!zam.has(x) && (u === null || T[x] < T[u])) u = x; if (u === null) return null; if (u === cel) break; zam.add(u);
      for (const s of sasiedzi(k, u)) { if (omin && omin.includes(s.e)) continue; const c = czas(k, s.e, typ, os); if (c === null) continue; if (T[s.do] === undefined || T[u] + c < T[s.do]) { T[s.do] = T[u] + c; z[s.do] = u; } } }
    const trasa = [cel]; while (trasa[0] !== od) trasa.unshift(z[trasa[0]]); return { t: T[cel], trasa };
  }
  const droga = (k, a, b, typ) => { const l = sasiedzi(k, a).filter(s => s.do === b && AUTA[typ].v[s.r]); return l.length ? l[0].e : null; };
  // odległość „po drogach” bez względu na pojazd (do oceny, czy towar jedzie w dobrą stronę)
  const daleko = (k, a, b) => { sasiedzi(k, a); const P = PAM.get(k.g.dr), q = a + b + (k.g.pog && pogoda(k) === 'deszcz' ? 1 : 0); P.d = P.d || {}; if (P.d[q] === undefined) { const p = najkr(k, a, b, 'furgon'); P.d[q] = p ? p.t : 99; } return P.d[q]; };

  // ---- Patrole i ich zwyczaje ------------------------------------------------------------------------------------------------------------------------------------------------
  function noweKontrole(k, ile, uklad) {
    const g = k.g, E = drogi(k).filter(e => 'as'.includes(g.dr[e].r) && !['pal', 'far'].includes(g.dr[e].a) && !['pal', 'far'].includes(g.dr[e].b)), naz = tasuj(k, PATROLE), typy = tasuj(k, uklad || (k.nr === 1 ? ['staly', 'para', 'spioch', 'pogoda'] : Object.keys(ZWYCZAJ))), uzyte = {};
    g.pat = []; const baza = tasuj(k, g.akt.filter(m => sasiedzi(k, m).filter(s => s.r === 'a').length >= 2)), wz = [];
    for (let i = 0; i < ile; i++) {
      const b = baza.find(m => wz.every(w => daleko(k, m, w) >= 6)) || baza.find(m => !wz.includes(m)) || baza[0]; wz.push(b);
      const blisko = E.map(e => [e, Math.min(daleko(k, b, g.dr[e].a), daleko(k, b, g.dr[e].b)) + (uzyte[e] || 0) * 6 + (g.dr[e].r === 's' ? 2 : 0) + los(k) * 3]).sort((x, y) => x[1] - y[1]).slice(0, 4).map(x => x[0]); blisko.slice(0, 3).forEach(e => { uzyte[e] = (uzyte[e] || 0) + 1; });
      const a = rzut(k, 4, 6), c = rzut(k, 10, 12);
      g.pat.push({ id: 'p' + i, kto: naz[i], typ: typy[i % typy.length], m: tasuj(k, blisko), zm: [[0, a], [a, c], [c, L.TMAX]], uczc: szansa(k, 0.3) ? 1 : 0, wiemUczc: 0, cena: rzut(k, 3, 6), znany: 0, noce: [], gdzie: null, okol: E.filter(e => Math.min(daleko(k, b, g.dr[e].a), daleko(k, b, g.dr[e].b)) <= 7), baza: b });
    }
  }
  // gdzie stoi patrol p nocy n: [{ p, e, od, do }]
  function postoje(k, p, n) {
    const g = k.g, m = p.m, l = m.length, w = []; const daj = (e, z) => { if (e && z[1] > z[0]) w.push({ p: p.id, e, od: z[0], do: z[1] }); };
    p.zm.forEach((z, i) => {
      if (p.typ === 'staly') daj(m[i % l], z); else if (p.typ === 'para') daj(m[(n % 2) * 2 + (i % 2)] || m[i % l], z); else if (p.typ === 'kolo') daj(m[(n + i) % l], z);
      else if (p.typ === 'targ') daj(m[([4, 5].includes(dzien(k, n)) ? 2 : 0) + (i % 2)] || m[i % l], z); else if (p.typ === 'pogoda') { if (pogoda(k, n) !== 'deszcz') daj(m[i % l], z); }
      else if (p.typ === 'spioch') daj(m[i % l], [z[0], Math.min(z[1], 8)]); else if (p.typ === 'msciwy') daj(i === 0 || i === 1 ? p.gdzie || m[0] : m[1], z);
      else if (p.typ === 'wech') { const c = g.cieplo, h = p.okol.filter(e => (c[e] || 0) >= 1).sort((a, b) => c[b] - c[a] || (a < b ? -1 : 1))[0]; daj(i < 2 ? h || m[0] : m[1], i === 1 ? [z[0], Math.min(z[1], 8)] : z); if (i === 1) daj(m[1], [8, z[1]]); }
    }); return w;
  }
  // lotna kontrola staje na najcieplejszych drogach (ciepło 4 i więcej) na całą noc; widać to z góry
  const lotne = k => drogi(k).filter(e => (k.g.cieplo[e] || 0) >= 4).sort((a, b) => k.g.cieplo[b] - k.g.cieplo[a]).slice(0, 2).map(e => ({ p: 'lotna', e, od: 0, do: L.TMAX }));
  const LOTNA = { id: 'lotna', kto: 'Lotna kontrola', uczc: 1, wiemUczc: 1, cena: 0, znany: 1 };
  const patrol = (k, id) => (id === 'lotna' ? LOTNA : k.g.pat.find(p => p.id === id));
  // pewne przewidywania na daną noc: poznane patrole i lotne kontrole
  const prognoza = (k, n) => k.g.pat.filter(p => p.znany).flatMap(p => postoje(k, p, n || k.g.noc)).concat(n && n !== k.g.noc ? [] : lotne(k));
  function zanotuj(k, pid, e, od, doo) {
    const g = k.g, p = patrol(k, pid); if (pid === 'lotna') return; const j = g.notatki.find(x => x.n === g.noc && x.p === pid && x.e === e && x.od <= doo && x.do >= od); if (j) { j.od = Math.min(j.od, od); j.do = Math.max(j.do, doo); } else g.notatki.push({ n: g.noc, p: pid, e, od, do: doo });
    if (!p.noce.includes(g.noc)) p.noce.push(g.noc);
    if (!p.znany && p.noce.length >= ZWYCZAJ[p.typ][0] + (k.poz === 'legenda' ? 1 : 0)) { p.znany = 1; g.swieze.push(`${p.kto}: ${ZWYCZAJ[p.typ][1]}. Od teraz jest na mapie.`); }
  }

  // ---- Zlecenia, składy, kryjówki ----------------------------------------------------------------------------------------------------------------------------------------------
  const zlecenie = (k, id) => k.g.zlec.find(z => z.id === id);
  function noweZlec(k, z) { const g = k.g, id = 'z' + (++g.licz); g.zlec.push(Object.assign({ id, t: 'skrz', dow: 0, placa: 2, termin: 99, godz: null, klient: wybierz(k, KLIENCI) }, z)); doSkladu(k, z.od, id, z.ile); return g.zlec[g.zlec.length - 1]; }
  function doSkladu(k, m, z, n) { const s = k.g.sklad[m] = k.g.sklad[m] || {}; s[z] = (s[z] || 0) + n; if (s[z] <= 0) delete s[z]; if (!Object.keys(s).length) delete k.g.sklad[m]; }
  const wSkladzie = (k, m) => Object.values(k.g.sklad[m] || {}).reduce((a, b) => a + b, 0);
  const kryjowka = (k, m) => { const h = k.g.kryj[m]; return h && !(h.zamk >= k.g.noc) ? h : null; };
  const osoba = (k, id) => k.g.ludzie.find(o => o.id === id), auto = (k, id) => k.g.auta.find(a => a.id === id);
  const wolna = (k, o) => o.stan === 'ok', sprawne = (k, a) => !(a.zep >= k.g.noc);

  // ---- Plan jednego pojazdu ---------------------------------------------------------------------------------------------------------------------------------------------------------
  const plan = (k, v) => k.g.plany[v] || (k.g.plany[v] = { kier: null, trasa: [auto(k, v).gdzie], start: 0, limit: {} });
  const zle = blad => ({ ok: false, blad });
  const RUCH = f => (k, ...a) => { if (k.wynik) return zle('Rozdział już się skończył.'); return f(k, ...a) || { ok: true }; };
  const wPlanie = f => RUCH((k, v, ...a) => (k.g.faza !== 'plan' ? zle('Noc już trwa.') : !auto(k, v) ? zle('Nie ma takiego pojazdu.') : f(k, v, ...a)));
  const ustawKier = wPlanie((k, v, os) => { const o = osoba(k, os); if (!o || !wolna(k, o)) return zle('Ta osoba dziś nie pojedzie.'); if (!sprawne(k, auto(k, v))) return zle('Pojazd stoi w warsztacie.'); for (const x in k.g.plany) if (x !== v && k.g.plany[x].kier === os) k.g.plany[x].kier = null; plan(k, v).kier = os; if (k.g.kret) ustalWersje(k); });
  const zdejmij = wPlanie((k, v) => { k.g.plany[v] = null; delete k.g.plany[v]; if (k.g.kret) ustalWersje(k); });
  const jedzDo = wPlanie((k, v, m) => { const p = plan(k, v), a = auto(k, v), n = p.trasa[p.trasa.length - 1]; if (!k.g.akt.includes(m)) return zle('Tam jeszcze nie jeździmy.'); if (m === n) return zle('Pojazd już tu jest.'); const t = najkr(k, n, m, a.typ, p.kier); if (!t) return zle(`${AUTA[a.typ].n} tam nie dojedzie.`);
    const byl = p.trasa.length; p.trasa = p.trasa.concat(t.trasa.slice(1)); if (ocen(k, v).koniec - p.start > L.TMAX) { p.trasa.length = byl; return zle('Nocy na to nie starczy.'); } const o = ocen(k, v); if (o.koniec > L.TMAX) p.start = Math.max(0, p.start - (o.koniec - L.TMAX)); if (k.g.kret) ustalWersje(k); return { ok: true, dodano: t.trasa.length - 1 }; });
  const cofnij = wPlanie((k, v) => { const p = plan(k, v); if (p.trasa.length < 2) return zle('Trasa jest pusta.'); p.trasa.pop(); if (k.g.kret) ustalWersje(k); });
  const czysc = wPlanie((k, v) => { const p = plan(k, v); p.trasa = [auto(k, v).gdzie]; p.start = 0; p.limit = {}; if (k.g.kret) ustalWersje(k); });
  const ustawStart = wPlanie((k, v, t) => { const p = plan(k, v), o = ocen(k, v), max = L.TMAX - (o.koniec - p.start); p.start = ogr(Math.round(t), 0, Math.max(0, max)); });
  const ustawLadunek = wPlanie((k, v, klucz, ile) => { const p = plan(k, v); p.limit[klucz] = Math.max(0, Math.round(ile)); const o = ocen(k, v), l = o.lad.find(x => x.klucz === klucz); if (l) p.limit[klucz] = l.ile; });

  function podejrzenia(k, typ, os, lad, e, t) {
    const o = osoba(k, os), c = cechaOs(k, os), r = e ? k.g.dr[e].r : 'a'; let w = AUTA[typ].wid;
    if (typ === 'kara' && t >= 6) w = 4; if (typ === 'lody' && pogoda(k) === 'deszcz') w = 4;
    w += Math.ceil(lad / 3) + Math.floor((e ? k.g.cieplo[e] || 0 : 0) / 2) + (o ? o.spalony || 0 : 0) - (o ? o.spokoj : 0) - (c === 'przyst' ? 1 : 0) - (c === 'babcia' ? 2 : 0) - (c === 'maryn' && 'mr'.includes(r) ? 1 : 0) - (pogoda(k) === 'mgla' ? 1 : 0);
    if (e && ((k.g.sym[k.g.dr[e].a] || 0) <= -2 || (k.g.sym[k.g.dr[e].b] || 0) <= -2)) w++; return Math.max(0, w);
  }
  const szRozmowy = (k, S, os, lad) => { const c = cechaOs(k, os); return ogr(0.92 - 0.11 * S + (c === 'aktor' ? 0.15 : 0) + (c === 'papier' && lad <= 4 ? 0.2 : 0) + poz(k, 0.07, 0, -0.04, -0.07), 0.05, 0.95); };
  const szUcieczki = (k, typ, os) => { const o = osoba(k, os), a = auto(k, typ); return ogr(0.35 + 0.1 * (o ? o.noga : 0) + AUTA[a ? a.typ : typ].uc / 100 + (cechaOs(k, os) === 'pirat' ? 0.2 : 0), 0.05, 0.9); };

  // co i gdzie zostanie załadowane na tej trasie: [{ z, i, j, ile, max, klucz }] (i, j = numery przystanków)
  function ladunek(k, v, zajete) {
    const g = k.g, p = plan(k, v), a = auto(k, v), T = p.trasa, ost = T.length - 1, wyn = [], akt = [], poj = AUTA[a.typ].poj, S = {}; let stos;
    const ileW = (m, z) => { const q = m + '|' + z; if (S[q] === undefined) S[q] = ((g.sklad[m] || {})[z] || 0) - ((zajete || {})[q] || 0); return S[q]; };
    for (let i = 0; i < ost; i++) {
      for (let q = akt.length - 1; q >= 0; q--) if (akt[q].j === i) akt.splice(q, 1);
      const m = T[i]; if (!g.sklad[m]) continue; stos = Object.keys(g.sklad[m]).map(id => zlecenie(k, id)).filter(z => z && z.do !== m);
      const poz_ = stos.map(z => { let j = -1; for (let q = i + 1; q <= ost; q++) if (T[q] === z.do) { j = q; break; } const klucz = z.id + '@' + m, chce = p.limit[klucz]; if (j < 0 && T[ost] !== m && kryjowka(k, T[ost]) && (chce > 0 || daleko(k, T[ost], z.do) < daleko(k, m, z.do))) j = ost; return { z, j, klucz, chce, cel: j >= 0 && T[j] === z.do }; }).filter(x => x.j > 0).sort((x, y) => y.cel - x.cel || y.z.placa - x.z.placa || (x.z.id < y.z.id ? -1 : 1));
      for (const x of poz_) { const jest = ileW(m, x.z.id), wol = poj - akt.reduce((s, y) => s + y.ile, 0), max = Math.min(jest, wol); let ile = x.chce === undefined ? max : Math.min(max, x.chce); if (x.z.t === 'fort' && ile < jest) ile = 0; if (jest <= 0) continue; const w = { z: x.z.id, i, j: x.j, ile, max: x.z.t === 'fort' && max < jest ? 0 : max, klucz: x.klucz, cel: x.cel }; if (!wyn.some(y => y.klucz === w.klucz)) wyn.push(w); if (ile > 0) { akt.push(w); S[m + '|' + x.z.id] -= ile; } }
    }
    return wyn;
  }
  // pełna ocena planu: czasy, ładunek, błędy, spodziewane spotkania
  function ocen(k, v) {
    const g = k.g, p = plan(k, v), a = auto(k, v), zajete = {};
    for (const b of g.auta) { if (b.id === v) break; const q = g.plany[b.id]; if (q && q.trasa.length > 1) for (const l of ladunek(k, b.id, zajete)) if (l.ile) { const kl = q.trasa[l.i] + '|' + l.z; zajete[kl] = (zajete[kl] || 0) + l.ile; } }
    const lad = ladunek(k, v, zajete), odc = [], T = p.trasa; let t = p.start; const P = prognoza(k);
    for (let i = 0; i < T.length - 1; i++) { const e = droga(k, T[i], T[i + 1], a.typ), c = czas(k, e, a.typ, p.kier), wiezie = lad.reduce((s, l) => s + (l.i <= i && l.j > i ? l.ile : 0), 0), S = wiezie ? podejrzenia(k, a.typ, p.kier, wiezie, e, t) : 0;
      odc.push({ e, z: T[i], do: T[i + 1], od: t, dod: t + c, wiezie, S, rozm: wiezie ? szRozmowy(k, S, p.kier, wiezie) : 1, spot: P.filter(s => s.e === e && s.od < t + c && s.do > t).map(s => s.p) }); t += c; }
    const bl = []; if (T.length > 1) { if (!p.kier) bl.push('Brak kierowcy'); else if (!osoba(k, p.kier) || !wolna(k, osoba(k, p.kier))) bl.push('Kierowca niedostępny'); if (!sprawne(k, a)) bl.push('Pojazd w warsztacie'); if (t > L.TMAX) bl.push('Trasa kończy się po świcie'); if (cechaOs(k, p.kier) === 'babcia' && t > 12) bl.push('Dolores chce być w domu do 3:00'); }
    const kon = T[T.length - 1], doKryj = lad.filter(l => l.ile && !l.cel).reduce((s, l) => s + l.ile, 0); if (doKryj && kryjowka(k, kon) && wSkladzie(k, kon) + doKryj > kryjowka(k, kon).poj) bl.push(`W kryjówce ${nazwa(kon)} jest za mało miejsca`);
    return { lad, odc, koniec: t, bledy: bl, wezmie: Math.max(0, ...odc.map(o => o.wiezie)), koszt: k.nr === 4 && g.kol ? odc.reduce((s, o) => s + (o.wiezie && myto(k, o.e) === 'myto' ? 1 : 0), 0) : 0 };
  }
  const gotowe = k => k.g.auta.filter(a => k.g.plany[a.id] && k.g.plany[a.id].trasa.length > 1 && k.g.plany[a.id].kier);
  const zwiad = RUCH((k, m) => { const g = k.g; if (g.faza !== 'plan') return zle('Noc już trwa.'); const i = g.zwiad.indexOf(m); if (i >= 0) { g.zwiad.splice(i, 1); return { ok: true, zdjety: true }; } if (!g.akt.includes(m)) return zle('Tam nikogo nie wyślemy.'); if (g.zwiad.length >= g.zwiadMax) return zle(`${g.zwiadMax === 1 ? 'Jest tylko jedna osoba' : `Są tylko ${g.zwiadMax} osoby`} do obserwacji.`); g.zwiad.push(m); });

  // ---- Noc: krok = pół godziny ---------------------------------------------------------------------------------------------------------------------------------------------------------
  const zd = (k, typ, r, x) => { const z = Object.assign({ t: k.g.noc_.t, typ, v: r ? r.v : null }, x); k.g.noc_.zd.push(z); return z; };
  const naPokladzie = r => r.lad.filter(l => l.jest).reduce((s, l) => s + l.ile, 0);
  function startNocy(k) {
    const g = k.g; if (k.wynik) return zle('Rozdział już się skończył.'); if (g.faza !== 'plan') return zle('Noc już trwa.');
    const G = gotowe(k); for (const a of G) { const o = ocen(k, a.id); if (o.bledy.length) return zle(`${AUTA[a.typ].n}: ${o.bledy[0].charAt(0).toLowerCase() + o.bledy[0].slice(1)}.`); }
    const ob = g.kret ? oblawy(k) : [];
    g.noc_ = { t: 0, tel: null, zd: [], ob, post: g.pat.flatMap(p => postoje(k, p, g.noc)).concat(lotne(k)), kursy: G.map(a => { const p = plan(k, a.id), o = ocen(k, a.id); return { v: a.id, typ: a.typ, kier: p.kier, trasa: p.trasa.slice(), i: 0, start: p.start, stan: 'stoi', e: null, od: 0, dod: 0, tk: -1, minal: [], zgoda: null, lad: o.lad.filter(l => l.ile > 0).map(l => ({ z: l.z, i: l.i, j: l.j, ile: l.ile, jest: 0 })) }; }) };
    g.faza = 'noc'; g.swieze = [];
    // zwiad widzi wszystko, co staje przy jego miejscu; przychylne miasteczko dzwoni do północy
    const oczy = g.zwiad.map(m => [m, L.TMAX]).concat(g.akt.filter(m => (g.sym[m] || 0) >= 2 && !g.zwiad.includes(m)).map(m => [m, 6])); g.noc_.oczy = oczy;
    for (const [m, dok] of oczy) for (const s of g.noc_.post) if ((g.dr[s.e].a === m || g.dr[s.e].b === m) && s.od < dok) { zanotuj(k, s.p, s.e, s.od, Math.min(s.do, dok)); }
    return { ok: true };
  }
  const spotkania = (k, e, od, doo) => k.g.noc_.post.filter(s => s.e === e && s.od < doo && s.do > od);
  const posterunek = (k, m) => { const g = k.g; if (!g.grafik || !g.grafik[m]) return null; return g.gliny.find(x => x.id === g.grafik[m][g.noc - 1]) || null; };
  function koniecKursu(k, r, m) {
    const g = k.g; if (r.stan === 'koniec') return; r.stan = 'koniec'; r.e = null; r.m = m; auto(k, r.v).gdzie = m;
    for (const l of r.lad) if (l.jest) { l.jest = 0; const Z = zlecenie(k, l.z); if (Z.do === m) dostawa(k, r, l); else { const h = kryjowka(k, m), miejsce = h && Z.t !== 'fort' ? Math.max(0, h.poj - wSkladzie(k, m)) : 99, wch = Math.min(l.ile, miejsce); if (wch) doSkladu(k, m, l.z, wch); if (wch < l.ile) { strac(k, l.ile - wch); zd(k, 'strata', r, { m, t2: `W kryjówce nie było miejsca na ${skrzynek(l.ile - wch)}.` }); } zd(k, h ? 'sklad' : 'krzaki', r, { m, ile: wch }); } }
    if (kryjowka(k, m) && r.zLad) ruchW(k, m, r.typ);
  }
  const strac = (k, n) => { k.g.hist.strac += n; k.g.strac += n; };
  const ruchW = (k, m, typ) => { const h = k.g.kryj[m]; if (h) h.ruch = (h.ruch || 0) + (typ === 'ciez' ? 2 : 1); };
  function dostawa(k, r, l) {
    const g = k.g, Z = zlecenie(k, l.z), t = g.noc_ ? g.noc_.t : 0; let pl = Z.placa * l.ile; const spoz = Z.godz !== null && t > Z.godz; if (spoz) pl = Math.round(pl * 0.4);
    Z.dow += l.ile; g.dow += l.ile; g.hist.dow += l.ile; g.kasa = KG.zaokr(g.kasa + pl, 1); g.dowNoc = (g.dowNoc || 0) + l.ile; if (GRANICE.includes(Z.do)) g.granica = (g.granica || 0) + l.ile; if (Z.t === 'fort') g.fort = (g.fort || 0) + 1; zd(k, 'dostawa', r, { m: Z.do, ile: l.ile, tow: Z.t, pl, spoz });
  }
  function przyjazd(k, r) {
    const g = k.g, e = r.e; r.i++; r.e = null; r.zgoda = null; const m = r.trasa[r.i]; r.m = m;
    if (g.dr[e].r === 's' && szansa(k, 0.18)) { const l = r.lad.find(x => x.jest && zlecenie(k, x.z).t === 'anty'); if (l) { l.ile--; strac(k, 1); zd(k, 'pekla', r, { m }); if (!l.ile) l.jest = 0; } }
    // obława albo posterunek w miejscu, do którego właśnie wjeżdża ładunek
    const ob = g.noc_.ob.includes(m), pt = posterunek(k, m);
    if (naPokladzie(r) && (ob || pt) && !r.minal.includes('m' + m)) { r.minal.push('m' + m);
      if (ob) { telefon(k, r, 'oblawa', { m, S: 4 }); return; }
      if (g.otwarte[m] === g.noc || (pt.char === 'leniwy' && g.noc_.t >= 8) || pt.staly) { zd(k, 'przymknal', r, { m, kto: pt.kto }); }
      else { telefon(k, r, 'posterunek', { m, of: pt.id, S: 2 + (g.alarm[m] === g.noc ? 3 : 0) }); return; } }
    rozladuj(k, r);
  }
  function rozladuj(k, r) { const m = r.trasa[r.i]; r.czekaRozl = 0; for (const l of r.lad) if (l.jest && l.j === r.i && zlecenie(k, l.z).do === m) { l.jest = 0; dostawa(k, r, l); } if (r.i >= r.trasa.length - 1) koniecKursu(k, r, m); }
  function odjazd(k, r) {
    const g = k.g, N = g.noc_, t = N.t, m = r.trasa[r.i];
    for (const l of r.lad) if (!l.jest && l.i === r.i && l.ile > 0 && !l.byl) { const jest = (g.sklad[m] || {})[l.z] || 0, wol = AUTA[r.typ].poj - naPokladzie(r); l.ile = Math.min(l.ile, jest, wol); l.byl = 1; if (l.ile > 0) { l.jest = 1; r.zLad = 1; doSkladu(k, m, l.z, -l.ile); zd(k, 'zaladunek', r, { m, ile: l.ile, tow: zlecenie(k, l.z).t }); } }
    if (r.i >= r.trasa.length - 1) { koniecKursu(k, r, m); return; }
    const e = droga(k, m, r.trasa[r.i + 1], r.typ), c = czas(k, e, r.typ, r.kier), ile = naPokladzie(r);
    if (t + c > L.TMAX) { zd(k, 'swit', r, { m }); koniecKursu(k, r, m); return; }
    if (ile && r.zgoda !== e) {
      const w = N.oczy.some(([x, dok]) => (x === m || x === r.trasa[r.i + 1]) && t < dok), s = w ? spotkania(k, e, t, t + c)[0] : null;
      if (s) { telefon(k, r, 'ostrzezenie', { e, p: s.p, doKiedy: s.do }); return; }
      if (g.kol && myto(k, e) === 'blokada' && !(r.glejt || []).includes(wlasciciel(k, e))) { telefon(k, r, 'blokada', { e, wl: wlasciciel(k, e) }); return; }
    }
    if (g.kol && ile && myto(k, e) === 'myto') { g.kasa--; g.hist.myto = (g.hist.myto || 0) + 1; }
    r.e = e; r.od = t; r.dod = t + c; r.minal = r.minal.filter(x => x[0] === 'm'); r.stan = 'jedzie';
    const cicho = cechaOs(k, r.kier) === 'cicha'; if (!cicho) g.grzeje[e] = (g.grzeje[e] || 0) + (ile ? 2 : 1) + (ile && cechaOs(k, r.kier) === 'pirat' ? 1 : 0); zd(k, 'wyjazd', r, { m, e, ile });
  }
  function telefon(k, r, typ, x) { k.g.noc_.tel = Object.assign({ v: r.v, typ }, x); k.g.noc_.tel.opcje = opcje(k); }
  // możliwe odpowiedzi na telefon: [{ id, t, p (szansa), koszt, op }]
  function opcje(k) {
    const g = k.g, N = g.noc_, T = N.tel, r = N.kursy.find(x => x.v === T.v), ile = naPokladzie(r), O = [], os = r.kier, c = cechaOs(k, os), t = N.t, m = r.trasa[r.i];
    if (T.typ === 'ostrzezenie' || T.typ === 'zawrocil') {
      const ob = objazd(k, r, (r.omin || []).concat(T.e)); if (T.doKiedy < L.TMAX && t < T.doKiedy) { const da = zostaje(k, r) + T.doKiedy <= L.TMAX; O.push({ id: 'czekaj', t: `Czekaj do ${godz(T.doKiedy)}`, op: da ? 'zdąży' : 'nie zdąży przed świtem', zle: !da }); }
      if (ob) O.push({ id: 'objazd', t: 'Jedź naokoło', op: `koniec o ${godz(ob.koniec)}`, zle: ob.koniec > L.TMAX, wyl: ob.koniec > L.TMAX });
      if (T.typ === 'ostrzezenie') { const S = podejrzenia(k, r.typ, os, ile, T.e, t); O.push({ id: 'jedz', t: 'Jedź mimo to', p: szRozmowy(k, S, os, ile), op: 'potem rozmowa z patrolem' }); }
      O.push({ id: 'nocleg', t: `Zostań w ${wM(m)}`, op: kryjowka(k, m) ? 'towar do kryjówki' : 'towar w krzaki, rano zginie około 40%' }); return O.filter(o => !o.wyl);
    }
    if (T.typ === 'blokada') { const ob = objazd(k, r, drogi(k).filter(e => myto(k, e) === 'blokada')); O.push({ id: 'zaplac', t: 'Zapłać za przejazd', koszt: 5, op: 'przepuszczą', wyl: g.kasa < 5 }); if (ob && ob.koniec <= L.TMAX) O.push({ id: 'objazd', t: 'Jedź naokoło', op: `koniec o ${godz(ob.koniec)}` }); O.push({ id: 'gaz', t: 'Przejedź na pełnym gazie', p: szUcieczki(k, r.v, os), op: 'inaczej zabiorą towar' }); O.push({ id: 'nocleg', t: `Zostań w ${wM(m)}`, op: kryjowka(k, m) ? 'towar do kryjówki' : 'towar w krzaki, rano zginie około 40%' }); return O.filter(o => !o.wyl); }
    const S = podejrzenia(k, r.typ, os, ile, T.e || null, t) + (T.S || 0), p = szRozmowy(k, S, os, ile); T.pod = S; O.push({ id: 'rozmowa', t: 'Papiery i uśmiech', p, op: 'inaczej towar przepada' });
    if (T.typ === 'kontrola' || T.typ === 'posterunek') { const P = T.of ? g.gliny.find(x => x.id === T.of) : patrol(k, T.p), kosz = Math.max(1, P.cena + (T.of ? 2 : 0) - (c === 'mundur' ? 2 : 0)), wie = c === 'mundur' || P.wiemUczc || P.wiem, bierze = T.of ? !['uczciwy', 'zasadniczy'].includes(P.char) : !P.uczc; if (T.p !== 'lotna') O.push({ id: 'koperta', t: 'Koperta', koszt: kosz, p: wie ? (bierze ? 1 : 0) : 0.65, op: wie ? (bierze ? 'bierze' : 'nie bierze') : 'jeszcze niesprawdzone', wyl: g.kasa < kosz }); }
    O.push({ id: 'gaz', t: 'Gaz do dechy', p: szUcieczki(k, r.v, os), op: 'inaczej wypadek i strata towaru' });
    if (T.typ !== 'oblawa' && T.e) O.push({ id: 'zawroc', t: 'Zawróć przed światłami', p: ogr(0.8 - 0.06 * AUTA[r.typ].wid, 0.3, 0.85), op: 'inaczej rozmowa z gorszą kartą' });
    if (!r.lad.some(l => l.jest && zlecenie(k, l.z).t === 'fort')) O.push({ id: 'rzuc', t: 'Towar do rowu', p: 1, op: `strata: ${ile} szt.` }); return O.filter(o => !o.wyl);
  }
  const zostaje = (k, r) => { let t = 0; for (let i = r.i; i < r.trasa.length - 1; i++) t += czas(k, droga(k, r.trasa[i], r.trasa[i + 1], r.typ), r.typ, r.kier); return t; };
  function objazd(k, r, omin) {   // ta sama robota inną drogą: przez wszystkie miejsca, w których jest coś do zrobienia
    const wazne = [...new Set(r.lad.flatMap(l => (l.jest ? [l.j] : l.byl ? [] : [l.i, l.j])).concat(r.trasa.length - 1))].filter(i => i > r.i).sort((a, b) => a - b); let m = r.trasa[r.i], t = k.g.noc_.t; const tr = r.trasa.slice(0, r.i + 1), mapa = {};
    for (const i of wazne) { const p = najkr(k, m, r.trasa[i], r.typ, r.kier, omin); if (!p) return null; tr.push(...p.trasa.slice(1)); t += p.t; m = r.trasa[i]; mapa[i] = tr.length - 1; } return { trasa: tr, mapa, koniec: t };
  }
  const zast = (r, O) => { r.trasa = O.trasa; for (const l of r.lad) { if (O.mapa[l.i] !== undefined) l.i = O.mapa[l.i]; if (O.mapa[l.j] !== undefined) l.j = O.mapa[l.j]; } };
  const zabierz = (k, r) => { let n = 0; for (const l of r.lad) if (l.jest) { n += l.ile; l.jest = 0; l.ile = 0; } strac(k, n); return n; };
  function areszt(k, r) { const o = osoba(k, r.kier), g = k.g; g.hist.areszt++; o.spalony = (o.spalony || 0) + 1; o.lojal = Math.max(0, o.lojal - 1); if (k.nr > 1 && g.ludzie.filter(x => x.stan === 'ok').length > 1) { o.stan = 'areszt'; o.do = g.noc + 2; } }
  function wypadek(k, r) { const o = osoba(k, r.kier), g = k.g, a = auto(k, r.v), mech = g.ludzie.some(x => x.stan === 'ok' && cechaOs(k, x.id) === 'mech'); a.zep = g.noc + (mech ? 1 : 2); g.hist.ranni++; if (k.nr > 1 && g.ludzie.filter(x => x.stan === 'ok').length > 1) { o.stan = 'ranny'; o.do = g.noc + (g.ludzie.some(x => x.stan === 'ok' && cechaOs(k, x.id) === 'siostra') ? 2 : 4); } o.lojal = Math.max(0, o.lojal - 1);
    if (k.nr > 1 && r.kier !== 'mari' && o.stan === 'ranny' && !g.ludzie.some(x => x.stan === 'ok' && cechaOs(k, x.id) === 'siostra') && szansa(k, 0.12)) smierc(k, r.kier, r); }
  function smierc(k, id, r) { const g = k.g, o = osoba(k, id); o.stan = 'zginal'; if (r) r.zginal = 1; g.hist.zgineli.push(id); g.ludzie.forEach(x => { x.lojal = Math.max(0, x.lojal - 1); }); g.kartki.push({ id: 'n' + (++g.licz), typ: 'klep', ok: 0, os: id, doNoc: g.noc + 3, kto: OSOBY[id][0], t: `Pogrzeb w czwartek o dziesiątej. Rodzina: ${OSOBY[id][7]}. Prosimy bez kwiatów od nieznajomych.` }); }
  function odbierz(k, id) {
    const g = k.g, N = g.noc_; if (k.wynik || !N || !N.tel) return zle('Telefon milczy.'); const T = N.tel, o = T.opcje.find(x => x.id === id); if (!o) return zle('Tego nie da się zrobić.'); if (o.koszt && g.kasa < o.koszt) return zle('Brakuje pieniędzy.');
    const r = N.kursy.find(x => x.v === T.v), P = T.of ? g.gliny.find(x => x.id === T.of) : T.p ? patrol(k, T.p) : null, traf = o.p === undefined || szansa(k, o.p), m = r.trasa[r.i]; let tekst = '', dobrze = true; const po = () => { if (T.m) rozladuj(k, r); }, imk = imie(r.kier), kob = kobieta(r.kier); N.tel = null;
    if (id === 'czekaj') { r.start = T.doKiedy; tekst = `${imk} czeka w ${wM(m)} do ${godz(T.doKiedy)}.`; }
    else if (id === 'objazd') { if (T.e) r.omin = (r.omin || []).concat(T.e); const O = objazd(k, r, T.typ === 'blokada' ? drogi(k).filter(e => myto(k, e) === 'blokada') : r.omin); if (O) zast(r, O); tekst = `${imk} jedzie naokoło.`; }
    else if (id === 'jedz') { r.zgoda = T.e; tekst = `${imk} jedzie prosto na światła.`; }
    else if (id === 'nocleg') { tekst = `${imk} zostaje w ${wM(m)}.`; koniecKursu(k, r, m); }
    else if (id === 'zaplac') { g.kasa -= o.koszt; r.zgoda = T.e; r.glejt = (r.glejt || []).concat(T.wl); tekst = 'Zapłacone. Machają latarką, że można.'; }
    else if (id === 'rozmowa') {
      let u = traf; if (!u && cechaOs(k, r.kier) === 'fart' && !g.fart) { g.fart = 1; u = true; tekst = 'Silvio wygrywa z patrolem w orła i reszkę. '; }
      if (u) { tekst += wybierz(k, ['Patrol ogląda papiery do góry nogami. Można jechać.', `${imk} mówi o chorej ciotce. Ciotka działa.`, 'Sierżant pyta o wynik meczu. Wynik się zgadza, droga wolna.', 'Latarka świeci w plandekę. Plandeka milczy.']); po(); }
      else { const n = zabierz(k, r); areszt(k, r); dobrze = false; tekst = `Kazali otworzyć tył. Przepada ${n} szt., ${imk} jedzie na komisariat.`; zd(k, 'wpadka', r, { m, e: T.e, ile: n }); koniecKursu(k, r, m); }
    } else if (id === 'koperta') {
      if (P && P.id) P.wiemUczc = 1; if (P && P.char) P.wiem = 1; const bierze = T.of ? !['uczciwy', 'zasadniczy'].includes(P.char) : !P.uczc;
      if (bierze) { g.kasa -= o.koszt; g.hist.koperty++; if (g.akta !== undefined) g.akta++; if (T.of) P.brane++; tekst = `${P.kto} wkłada kopertę do czapki, a czapkę na głowę.`; po(); }
      else { const n = zabierz(k, r); areszt(k, r); dobrze = false; tekst = `${P.kto} nie bierze. Przepada ${n} szt., ${imk} nocuje w areszcie.`; zd(k, 'wpadka', r, { m, e: T.e, ile: n }); koniecKursu(k, r, m); }
    } else if (id === 'gaz') {
      if (T.e) g.grzeje[T.e] = (g.grzeje[T.e] || 0) + 2;
      if (traf) { r.zgoda = T.e || null; const os = osoba(k, r.kier); os.spalony = (os.spalony || 0) + 1; tekst = `${imk} gasi światła i skręca, gdzie nikt nie skręca. Udało się.`; zd(k, 'ucieczka', r, { m, e: T.e }); po(); }
      else { const n = zabierz(k, r); wypadek(k, r); dobrze = false; tekst = `Zakręt przyszedł za wcześnie. Auto w rowie, ${imk} ${kob ? 'cała' : 'cały'} w szwach, przepada ${n} szt.`; zd(k, 'wypadek', r, { m, e: T.e, ile: n }); koniecKursu(k, r, m); }
    } else if (id === 'zawroc') {
      if (traf) { const e = r.e; if (e) { r.e = null; r.stan = 'stoi'; r.start = N.t + Math.max(1, N.t - r.od); } tekst = `${imk} zawraca na ręcznym i bez świateł.`; const st = N.post.find(s => s.p === T.p && s.e === T.e && s.do > N.t); r.zawrot = { e: T.e, p: T.p, doKiedy: st ? st.do : N.t }; }
      else { tekst = 'Za późno, latarka już machnęła. '; N.tel = null; telefon(k, r, T.typ, { m: T.m, e: T.e, p: T.p, of: T.of, S: (T.S || 0) + 1 }); N.tel.opcje = N.tel.opcje.filter(x => x.id !== 'zawroc'); return { ok: true, dobrze: false, tekst }; }
    } else if (id === 'rzuc') { const n = zabierz(k, r); tekst = `${n} szt. ląduje w rowie. ${imk} pozdrawia patrol z pustym autem.`; dobrze = false; po(); }
    if (T.p && P && id !== 'czekaj' && id !== 'objazd') P.gdzie = T.e || P.gdzie;
    if (dobrze && T.typ === 'kontrola' && id !== 'zawroc') r.minal.push(T.p + T.e);
    return { ok: true, dobrze, tekst };
  }
  function obsluz(k, r) {   // jeden pojazd w bieżącej półgodzinie; false = dzwoni telefon
    const g = k.g, N = g.noc_, t = N.t;
    for (let q = 0; q < 6; q++) {
      if (r.stan === 'koniec') return true; if (N.tel) return false;
      if (r.e) {
        if (t < r.dod) { const s = N.post.find(x => x.e === r.e && x.od <= t && t < x.do && !r.minal.includes(x.p + x.e)); if (!s) return true; zanotuj(k, s.p, s.e, t, Math.min(s.do, t + 1)); r.minal.push(s.p + s.e); const pz = patrol(k, s.p); zd(k, 'patrol', r, { e: s.e, p: s.p, ile: naPokladzie(r) }); if (naPokladzie(r)) { r.minal.pop(); telefon(k, r, 'kontrola', { e: s.e, p: s.p }); return false; } if (pz.typ === 'msciwy') pz.gdzie = s.e; continue; }
        przyjazd(k, r); continue;
      }
      if (t < r.start) return true;
      if (r.zawrot) { const z = r.zawrot; r.zawrot = null; if (z.doKiedy > t && naPokladzie(r)) { telefon(k, r, 'zawrocil', z); return false; } }
      odjazd(k, r); if (N.tel) return false; if (r.e) return true;
    } return true;
  }
  // jeden krok nocy; { tel } gdy trzeba odebrać telefon, { rano: true } gdy noc się skończyła
  function krok(k) {
    const g = k.g, N = g.noc_; if (k.wynik || g.faza !== 'noc') return zle('Nic się teraz nie dzieje.'); if (N.tel) return { ok: true, tel: N.tel };
    for (const r of N.kursy) if (r.tk !== N.t) { if (!obsluz(k, r)) return { ok: true, tel: N.tel }; r.tk = N.t; }
    if (N.t >= L.TMAX || N.kursy.every(r => r.stan === 'koniec')) { for (const r of N.kursy) if (r.stan !== 'koniec') koniecKursu(k, r, r.trasa[r.i]); ranek(k); return { ok: true, rano: true }; }
    N.t++; return { ok: true, t: N.t };
  }
  const godz = t => { const m = 21 * 60 + t * 30; return `${Math.floor(m / 60) % 24}:${m % 60 ? '30' : '00'}`; };

  // ---- Kartki na lodówce: prośby ludzi i miasteczek ---------------------------------------------------------------------------------------------------------------------
  const WOLNE = {
    mari: ['Lula ma dziś występ. Jest drzewem. Wieczorem jestem w pierwszym rzędzie.', 'Lula ma gorączkę. Dziś nie jadę, choćby się paliło.', 'Wywiadówka. Mam udawać, że pracuję w biurze.'], nando: ['Carmen ma jutro badania o szóstej. Dziś śpię w domu.', 'Trzydzieści lat po ślubie. Obiecałem kolację bez telefonu.'],
    iga: ['Niedziela czy nie, brat dzwoni dziś z Gdyni. Bez kółka.', 'Pęknięty ząb. Dentysta przyjmuje tylko wieczorem.'], otto: ['Bruno zjadł skarpetę. Noc u weterynarza.', 'Kolano prosi o jeden wolny wieczór. Ja też.'],
    bea: ['Dziś powtórka mojego odcinka. Cała ulica przychodzi.', 'Leo zdaje jutro egzamin. Odpytuję go przez telefon.'], yusuf: ['Najmłodsza siostra przyprowadza narzeczonego. Muszę groźnie wyglądać.', 'Mam tylko dwie ręce i obie w cudzym silniku.'],
    dolo: ['Urodziny Rafy. Piekę od rana. Dziś beze mnie.', 'Trójka wnuków, jedna noc, zero opiekunek.'], kofi: ['Ama mówi, że dziś. Lekarz mówi, że za tydzień. Wierzę Amie.', 'Sztorm zerwał sieci. Muszę je szyć.'],
    lien: ['Rodzice mają kontrolę sanepidu. Stoję przy garach.', 'Rower ukradli, humor też. Jutro.'], ramon: ['Eva ma dziś służbę. Wolę nie spotkać jej na drodze.', 'Rocznica odejścia ze służby. Piję sam.'],
    silvio: ['Sprawa o alimenty jutro rano. Muszę wyglądać na trzeźwego.', 'Obiecałem Franciszce jeden wieczór bez długów.'], agne: ['Henrik ma zabieg. Siedzę przy nim.', 'Dyżur w przychodni. Ktoś musi mieć prawdziwą pracę.'],
    pabl: ['Mama wie. Dziś lepiej, żebym był w domu.', 'Chrzciny bratanka. Trzymam świecę.'], hass: ['Karim rozlicza podatki. Muszę mu nie przeszkadzać osobiście.', 'Święto. Kolacja na dwadzieścia osób.'],
    greta: ['Maja wychodzi dziś z ośrodka. Muszę po nią pójść.', 'Migrena. Światła aut to ostatnie, co chcę widzieć.'], tomas: ['Koza rodzi. Bliźnięta.', 'Ojciec sam na hali, idzie burza.']
  };
  const CISZA = ['W {m} pogrzeb starego młynarza. Prosimy dziś bez silników.', 'W {m} wesele do rana, dzieci na drodze. Jedźcie inaczej.', 'W {m} procesja ze świecami. Cała wieś idzie środkiem.', 'W {m} jutro matury. Młodzi śpią przy otwartych oknach.', 'W {m} umiera donna Inés. Rodzina prosi o jedną cichą noc.'];
  const DATKI = [['Dach szkoły w {m} przecieka nad trzecią ławką.', 4], ['Ambulans w {m} nie ma opon.', 5], ['Wdowa po rybaku z {m} nie ma na czynsz.', 3], ['Studnia w {m} wyschła, pompa kosztuje.', 5], ['Autobus szkolny w {m} jeździ na jednym biegu.', 4], ['Kaplica w {m} zbiera na dzwon. Stary pękł na pogrzebie.', 3], ['Boisko w {m} zabrali na parking. Dzieci zbierają na nowe.', 4]];
  const PODWOZ = ['Położna z {a} musi dziś do {b}. Taksówka odmówiła.', 'Chłopak z {a} ma jutro egzamin w {b}. Autobus nie przyjechał.', 'Dziadek z {a} chce wrócić do {b}. Mówi, że to pilne.', 'Leki z {a} czekają na kogoś, kto jedzie do {b}.', 'Orkiestra z {a} gra w {b}. Zmieszczą się między skrzynkami.'];
  const wst = (t, x) => t.replace(/(^|\s)(w|z|do) \{(\w)\}/gi, (q, a, p, i) => `${a}${p} ${x[i].replace('Klasztor', /^w$/i.test(p) ? 'Klasztorze' : 'Klasztoru')}`).replace(/\{(\w)\}/g, (q, i) => x[i]);
  function noweKartki(k) {
    const g = k.g, jezdni = g.ludzie.filter(o => o.stan === 'ok'), miasta = g.akt.filter(m => !GRANICE.includes(m) && m !== 'rit'); g.kartki = g.kartki.filter(x => x.typ === 'kasa' && !x.ok && x.doNoc >= g.noc || x.typ === 'styp' && !x.ok || x.typ === 'klep' && x.doNoc >= g.noc);
    const dodaj = x => g.kartki.push(Object.assign({ id: 'n' + (++g.licz), ok: 0 }, x)); const ile = g.noc === 1 ? 1 : rzut(k, 1, 2);
    for (let i = 0; i < ile; i++) {
      const typ = KG.zWag(k, [['wolne', jezdni.length > 1 && g.kartki.every(x => x.typ !== 'wolne') ? 3 : 0], ['cisza', g.kartki.every(x => x.typ !== 'cisza') ? 3 : 0], ['kasa', g.kartki.filter(x => x.typ === 'kasa').length < 2 ? 2.4 : 0], ['podwoz', g.kartki.every(x => x.typ !== 'podwoz') ? 2.6 : 0], ['', 0.01]]);
      if (typ === 'wolne') { const o = wybierz(k, jezdni); dodaj({ typ, os: o.id, noc: g.noc, kto: imie(o.id), t: wybierz(k, WOLNE[o.id]) }); }
      if (typ === 'cisza') { const m = wybierz(k, miasta.filter(x => !PORTY.includes(x))); dodaj({ typ, m, noc: g.noc, kto: nazwa(m), t: wst(wybierz(k, CISZA), { m: nazwa(m) }) }); }
      if (typ === 'kasa') { const m = wybierz(k, miasta), d = wybierz(k, DATKI); dodaj({ typ, m, ile: d[1], doNoc: g.noc + 2, kto: nazwa(m), t: wst(d[0], { m: nazwa(m) }) }); }
      if (typ === 'podwoz') { const a = wybierz(k, miasta), b = wybierz(k, miasta.filter(x => x !== a && daleko(k, a, x) >= 3 && daleko(k, a, x) <= 8)); if (b) dodaj({ typ, a, b, noc: g.noc, kto: nazwa(a), t: wst(wybierz(k, PODWOZ), { a: nazwa(a), b: nazwa(b) }) }); }
    }
  }
  const symp = (k, m, n) => { k.g.sym[m] = ogr((k.g.sym[m] || 0) + n, -3, 3); };
  const zaplacKartke = RUCH((k, id) => { const g = k.g, x = g.kartki.find(y => y.id === id); if (!x || x.ok || !x.ile) return zle('Tego nie trzeba płacić.'); if (g.kasa < x.ile) return zle('Brakuje pieniędzy.'); g.kasa -= x.ile; x.ok = 1; g.hist.prosby++; g.hist.datki += x.ile; if (x.m) { symp(k, x.m, 2); return { ok: true, tekst: `${nazwa(x.m)} zapamięta.` }; } if (x.of) { const o = g.gliny.find(q => q.id === x.of); o.staly = 1; o.wiem = 1; return { ok: true, tekst: `${o.kto} nie widzi już twoich aut.` }; } if (x.os) { osoba(k, x.os).lojal = Math.min(10, osoba(k, x.os).lojal + 2); } });
  // kartki na dziś: czy zostały dotrzymane (po nocy)
  function rozliczKartki(k, kursy) {
    const g = k.g, W = [];
    for (const x of g.kartki) if (!x.ok && x.noc === g.noc) {
      if (x.typ === 'wolne') { const o = osoba(k, x.os); if (!o) continue; if (kursy.some(r => r.kier === x.os)) { o.lojal = Math.max(0, o.lojal - 2); g.hist.zlamane++; W.push({ i: '💔', t: `${x.kto} jedzie mimo prośby. Kartka zniknęła z lodówki.`, zle: 1 }); } else { x.ok = 1; o.lojal = Math.min(10, o.lojal + 2); g.hist.prosby++; W.push({ i: '🏠', t: `${x.kto} spędza wieczór w domu.` }); } }
      if (x.typ === 'cisza') { if (kursy.some(r => r.byl.includes(x.m))) { symp(k, x.m, -2); g.hist.zlamane++; W.push({ i: '💔', t: `Silnik w środku nocy w ${wM(x.m)}. Okna się zapaliły, potem zamknęły.`, zle: 1 }); } else { x.ok = 1; symp(k, x.m, 1); g.hist.prosby++; W.push({ i: '🕯️', t: `W ${wM(x.m)} cicha noc. Ktoś zostawił na progu chleb.` }); } }
      if (x.typ === 'podwoz' && kursy.some(r => { const i = r.byl.indexOf(x.a); return i >= 0 && r.byl.indexOf(x.b, i) > i; })) { x.ok = 1; symp(k, x.a, 2); symp(k, x.b, 1); g.hist.prosby++; W.push({ i: '🤝', t: `Podwiezione z ${doM(x.a)} do ${doM(x.b)}. Nie chcieli słyszeć o zapłacie, więc dali kurę.` }); }
    }
    return W;
  }

  // ---- Wiadomości na telefonie na kartę: [rozdział, noc, od kogo, treść] ------------------------------------------------------------------------------------------------------
  const SMS = [
    [1, 1, 'Marisol', 'Skrzynki czekają w porcie. Pytałam, co w środku. Powiedzieli: skrzynki.'], [1, 2, 'Ciotka', 'Zostawiłam wam gulasz. Nie pytam, czemu auto jest ciepłe.'], [1, 3, 'Marisol', 'Drugi raz tą samą drogą i kundel z zakrętu już mnie zna. Patrol pewnie też.'], [1, 4, 'Nieznany', 'Ładna furgonetka. Szkoda by było.'], [1, 5, 'Marisol', 'Lula pyta, kim jestem z zawodu. Powiedziałam: logistyka.'], [1, 6, 'Ciotka', 'W kościele mówią o was dobrze. To niedobrze.'],
    [2, 1, 'Marisol', 'Do przełęczy jest dalej niż noc długa. Trzeba gdzieś spać. My i skrzynki.'], [2, 2, 'Pani Olga', 'Stodołę wynajmę. Mąż myśli, że na instrumenty.'], [2, 4, 'Marisol', 'Sąsiad z naprzeciwka liczy nasze kursy. Ma już zeszyt.'], [2, 6, 'Klasztor', 'Siostra furtianka prosi, żeby po trzeciej nie trąbić.'], [2, 8, 'Nieznany', 'Droga na północ ma właściciela. Trzech właścicieli.'], [2, 9, 'Marisol', 'Lula narysowała nasz dom. Na rysunku są cztery auta i żadnego łóżka.'],
    [3, 1, 'Rosalba z baru', 'Policjanci piją u mnie. Za drobne powiem, który co lubi.'], [3, 2, 'Marisol', 'Fortepian. Po co komu trzy fortepiany na granicy? Nie odpowiadaj.'], [3, 3, 'W. Kessler', 'Inspektorat przypomina funkcjonariuszom o zakazie przyjmowania prezentów. Do wiadomości zainteresowanych.'], [3, 5, 'Rosalba z baru', 'Pani Kessler pije wodę. Bez lodu. Uważajcie.'], [3, 7, 'Marisol', 'Jeden z tych z posterunku ma syna w klasie Luli. Pozdrowił mnie przy szatni.'],
    [4, 1, 'Marisol', 'Trzy podpisy na serwetce. Serwetkę trzymam w zamrażarce.'], [4, 2, 'Kelner Fabio', 'Państwo zostawili przy stole parasol i pistolet. Parasol odeślę.'], [4, 4, 'Ciotka', 'W radiu mówią: spokojny tydzień na drogach. Kto im płaci?'],
    [5, 1, 'Marisol', 'Trzeci raz czekali dokładnie tam, gdzie mieliśmy być. Ktoś od nas dzwoni.'], [5, 3, 'Ciotka', 'Podałam wszystkim kawę i patrzyłam na ręce. Wszystkim się trzęsą.'], [5, 5, 'Marisol', 'Jeśli to ktoś, kto był na urodzinach Luli, nie mów mi od razu.'], [5, 7, 'Nieznany', 'Pozdrowienia od przyjaciela przyjaciela.']
  ];
  const sms = (k, od, t) => { k.g.sms.push({ od, t, noc: k.g.noc, nr: k.nr, now: 1 }); if (k.g.sms.length > 40) k.g.sms.shift(); };

  // ---- Początek rozdziału i nocy ------------------------------------------------------------------------------------------------------------------------------------------------------
  const nowaOsoba = id => { const [, , , sp, no] = OSOBY[id]; return { id, spokoj: sp, noga: no, lojal: 6, stan: 'ok', do: 0, spalony: 0 }; };
  const wZespole = k => k.g.ludzie.filter(o => !['odszedl', 'zginal'].includes(o.stan));
  const chetni = (k, ile) => tasuj(k, Object.keys(OSOBY).filter(id => !k.g.ludzie.some(o => o.id === id))).slice(0, ile);
  const nowyPojazd = (k, typ, m) => { const g = k.g, id = 'a' + (++g.licz); g.auta.push({ id, typ, gdzie: m || (typ === 'lodz' ? 'ver' : 'rit'), zep: 0 }); return id; };
  function poczatekNocy(k, R, akt) {
    const g = k.g; g.tryb = 'noce'; g.akt = akt || Object.keys(M); g.noc = 1; g.limit = lv(k, R.noce); g.cel = lv(k, R.cel); g.faza = 'plan'; g.cieplo = {}; g.grzeje = {}; g.notatki = []; g.swieze = []; g.plany = {}; g.zwiad = []; g.zwiadMax = lv(k, R.zwiad); g.kartki = []; g.raport = null; g.noc_ = null; g.dow = 0; g.granica = 0; g.fort = 0; g.strac = 0; g.dowNoc = 0; g.zlec = []; g.sklad = {}; g.otwarte = {}; g.alarm = {}; g.oferty = {}; g.fart = 0; g.grafik = null; g.gliny = null; g.akta = undefined; delete g.akta; g.kret = null; g.dz = rzut(k, 0, 6);
    g.pog = Array.from({ length: g.limit + 2 }, () => KG.zWag(k, [['sucho', 5], ['deszcz', 2], ['mgla', 1]])); g.kasa = lv(k, R.kasa) + Math.round(ogr(g.kasa || 0, 0, 60) * 0.15);
    for (const o of g.ludzie) { if (o.stan === 'areszt' || o.stan === 'ranny') o.stan = 'ok'; o.do = 0; o.spalony = 0; } for (const a of g.auta) { a.zep = 0; if (a.typ === 'lodz') a.gdzie = 'ver'; else a.gdzie = 'rit'; }
    for (const m in g.kryj) { const h = g.kryj[m]; h.ciek = 0; h.zamk = 0; h.ruch = 0; if (!g.akt.includes(m)) delete g.kryj[m]; } if (!g.kryj.rit) g.kryj.rit = { poj: 10, tol: 5, ciek: 0, zamk: 0, op: 'Własny garaż' };
    noweKontrole(k, lv(k, R.pat));
  }
  const OFERTY = [['Stodoła pani Olgi', 0, 0], ['Piwnica pod karczmą', -1, 1], ['Garaż głuchego organisty', -3, 2], ['Szklarnia z orchideami', 2, 0], ['Kino bez dachu', 4, -1], ['Magazyn mebli po komorniku', 5, -1], ['Kurnik za remizą', -2, 0], ['Zakrystia', -3, 2], ['Suszarnia tytoniu', 3, 0], ['Szopa sołtysa', 0, 1], ['Dawna szkoła', 4, -1], ['Domek nad studnią', -3, 1]];
  function noweOferty(k, ile) { const g = k.g, l = tasuj(k, OFERTY), W = tasuj(k, g.akt.filter(m => !g.kryj[m] && !PORTY.includes(m) && !GRANICE.includes(m) && !(g.grafik && g.grafik[m]) && m !== 'far' && m !== 'pal')); g.oferty = {}; W.slice(0, ile).forEach((m, i) => { const [op, dp, dt] = l[i % l.length]; g.oferty[m] = { op, poj: 9 + dp, tol: 3 + dt, cena: Math.max(4, 7 + Math.round(dp * 0.7) + dt + rzut(k, -1, 2)) }; }); }
  function zlecPoboczne(k, ile, od, dokad) {
    const g = k.g; for (let pr = 0; pr < 40 && g.zlec.filter(z => z.pob && z.dow < z.ile && z.termin >= g.noc && !z.stracone).length < ile; pr++) {
      const a = wybierz(k, od), b = wybierz(k, dokad.filter(x => x !== a)); if (!b || !g.akt.includes(a) || !g.akt.includes(b)) continue; const d = daleko(k, a, b); if (d < 5 || d > 11 || g.zlec.some(z => z.pob && z.dow < z.ile && z.termin >= g.noc && z.do === b && z.od === a)) continue;
      const t = KG.zWag(k, [['skrz', 3], ['papi', 3], ['szma', 1.4], ['anty', 1.6], ['sery', 1.6], ['list', 1.4]]), n = { skrz: [3, 6], papi: [3, 6], szma: [1, 2], anty: [2, 4], sery: [3, 5], list: [1, 2] }[t], pl = { skrz: 1, papi: 1.2, szma: 3.5, anty: 2, sery: 1.6, list: 3 }[t];
      noweZlec(k, { t, od: a, do: b, ile: rzut(k, ...n), placa: KG.zaokr(pl * (0.8 + d / 18), 1), termin: g.noc + (t === 'sery' ? 1 : rzut(k, 2, 3)), godz: t === 'list' ? rzut(k, 10, 14) : null, pob: 1 });
    }
  }
  const WPORTACH = ['sal', 'ver', 'bar', 'chi', 'man'];
  // wieczór: nowe zlecenia, kartki, wiadomości; wywoływane na początku każdej nocy
  function wieczor(k) {
    const g = k.g; g.faza = 'plan'; g.noc_ = null; g.plany = {}; g.zwiad = []; g.dowNoc = 0;
    if (k.nr === 1) zlecPoboczne(k, 4, ['sal', 'ver', 'bar'], ['rit', 'sto', 'bur', 'sol', 'mol', 'tel', 'pal', 'cru', 'far']);
    if (k.nr === 2) { const n = Math.ceil(g.cel * 1.4 / 3); if ([1, 3, 5].includes(g.noc)) { if (g.noc === 1) g.glowne = noweZlec(k, { t: 'skrz', od: 'sal', do: 'paso', ile: n, placa: 2, klient: 'Hurtownik zza przełęczy', gl: 1 }).id; else { const Z = zlecenie(k, g.glowne); Z.ile += n; doSkladu(k, 'sal', Z.id, n); sms(k, 'Port', `Druga strona dosłała ${skrzynek(n)}. Stoją w Puerto Sal.`); } } if (g.noc % 2 === 0) zlecPoboczne(k, 1, ['ver', 'bar'], ['rit', 'sto', 'bur', 'mol', 'min']); }
    if (k.nr === 3) { const zywe = g.zlec.filter(z => z.t === 'fort' && !z.stracone).length, ile = g.cel - zywe; for (let i = 0; i < ile && (i < 2 || g.noc > 1); i++) { const a = g.fortOd.shift() || wybierz(k, ['ver', 'chi']), b = a === 'chi' ? 'paso' : wybierz(k, GRANICE); noweZlec(k, { t: 'fort', od: a, do: b, ile: 9, placa: 2, klient: wybierz(k, ['Konserwatorium', 'Pianista z kontraktem', 'Hotel bez pianisty', 'Wdowa po kompozytorze']), gl: 1 }); } zlecPoboczne(k, 2, WPORTACH, ['rit', 'sto', 'bur', 'mol', 'min', 'cam', 'val', 'rio', 'hor', 'kla']); }
    if (k.nr === 4) zlecGraniczne(k, 3); if (k.nr === 5) { zlecPoboczne(k, 4, WPORTACH, ['rit', 'sto', 'bur', 'mol', 'min', 'cam', 'val', 'rio', 'hor', 'kla', 'poz', 'tre']); }
    noweKartki(k); for (const [r, n, od, t] of SMS) if (r === k.nr && n === g.noc) sms(k, od, t); if (g.kret) wieczorKret(k);
  }
  function zlecGraniczne(k, ile) { const g = k.g; for (let pr = 0; pr < 30 && g.zlec.filter(z => !z.stracone && z.dow < z.ile && z.termin >= g.noc).length < ile; pr++) { const a = wybierz(k, PORTY), b = wybierz(k, GRANICE); if (g.zlec.some(z => z.od === a && z.do === b && z.dow < z.ile && z.termin >= g.noc && !z.stracone)) continue; noweZlec(k, { t: wybierz(k, ['skrz', 'papi', 'anty', 'skrz']), od: a, do: b, ile: rzut(k, 6, 8), placa: 2.2, termin: g.noc + 4 }); } }

  // ranek: rozliczenie nocy
  function ranek(k) {
    const g = k.g, N = g.noc_, W = []; N.kursy.forEach(r => { r.byl = r.trasa.slice(0, r.i + 1); });
    for (const z of N.zd) { if (z.typ === 'dostawa') W.push({ i: '✅', t: `${sztuk(z.tow, z.ile)}: ${nazwa(z.m)}. ${KG.znak(z.pl, 1)} tys.${z.spoz ? ' Po czasie, więc mniej.' : ''}` }); if (z.typ === 'wpadka' || z.typ === 'wypadek') W.push({ i: z.typ === 'wypadek' ? '🚑' : '🚓', t: `${AUTA[auto(k, z.v).typ].n}: ${z.typ === 'wypadek' ? 'wypadek' : 'wpadka'} koło ${doM(z.m)}, strata ${z.ile} szt.`, zle: 1 }); if (z.typ === 'strata') W.push({ i: '📦', t: z.t2, zle: 1 }); if (z.typ === 'pekla') W.push({ i: '🏺', t: 'Szuter dał się we znaki: jedna paka antyków to teraz mozaika.', zle: 1 }); }
    W.push(...rozliczKartki(k, N.kursy));
    for (const id of N.kursy.filter(r => r.zginal).map(r => r.kier)) W.push({ i: '✝', t: `${OSOBY[id][0]} nie wraca. Rodzina: ${OSOBY[id][7]}.`, zle: 1 });
    // towar w krzakach
    for (const m of Object.keys(g.sklad)) for (const z of Object.keys(g.sklad[m])) { const Z = zlecenie(k, z); if (kryjowka(k, m) || Z.od === m || !g.sklad[m]) continue; const n = Z.t === 'fort' ? (szansa(k, 0.4) ? g.sklad[m][z] : 0) : Math.ceil(g.sklad[m][z] * 0.4); if (n) { doSkladu(k, m, z, -n); strac(k, n); if (Z.t === 'fort') Z.stracone = 1; W.push({ i: '🌿', t: `Z krzaków w ${wM(m)} zniknęło ${n} szt.`, zle: 1 }); } }
    // sąsiedzi kryjówek
    for (const m in g.kryj) { const h = g.kryj[m]; if (h.zamk >= g.noc) { h.ruch = 0; continue; } if (h.ruch) h.ciek += h.ruch; else h.ciek = Math.max(0, h.ciek - 1); h.ruch = 0; const pr = h.tol + ((g.sym[m] || 0) >= 1 ? 1 : 0); if (h.ciek > pr) { const n = wSkladzie(k, m); for (const z of Object.keys(g.sklad[m] || {})) { const Z = zlecenie(k, z); if (Z.od === m) continue; strac(k, g.sklad[m][z]); if (Z.t === 'fort') Z.stracone = 1; doSkladu(k, m, z, -g.sklad[m][z]); } h.ciek = 0; h.zamk = g.noc + 2; W.push({ i: '👀', t: `${h.op} (${nazwa(m)}): sąsiedzi zadzwonili. ${n ? `Przepadło ${n} szt., ` : ''}dwie noce zamknięte.`, zle: 1 }); } }
    for (const z of g.zlec) { if (z.t === 'fort' && !z.stracone && z.dow < z.ile && !Object.values(g.sklad).some(s => s[z.id])) z.stracone = 1; if (z.dow < z.ile && z.termin <= g.noc && !z.stracone) { let n = 0; for (const m of Object.keys(g.sklad)) if (g.sklad[m][z.id]) { n += g.sklad[m][z.id]; doSkladu(k, m, z.id, -g.sklad[m][z.id]); } z.stracone = 1; if (n && z.dow) W.push({ i: '⌛', t: `${z.klient} nie czeka dłużej na resztę.` }); } }
    for (const o of g.ludzie) if ((o.stan === 'areszt' || o.stan === 'ranny') && o.do <= g.noc) { const s = o.stan; o.stan = 'ok'; W.push({ i: '🚪', t: `${imie(o.id)} ${s === 'areszt' ? 'wychodzi z aresztu' : 'wraca do pracy'}.` }); }
    if (k.nr === 5) W.push(...rankiemKret(k)); if (g.akta !== undefined) W.push(...rankiemAkta(k));
    for (const e in g.grzeje) g.cieplo[e] = Math.min(6, (g.cieplo[e] || 0) + g.grzeje[e]); g.grzeje = {}; for (const e in g.cieplo) if (--g.cieplo[e] <= 0) delete g.cieplo[e];
    for (const t of g.swieze) W.push({ i: '✏️', t }); g.swieze = [];
    const nowe = g.notatki.filter(x => x.n === g.noc).length; if (nowe) W.push({ i: '🔦', t: `Zapisane na mapie: ${nowe} ${odmiana(nowe, 'miejsce', 'miejsca', 'miejsc')}, gdzie stał patrol.` });
    g.raport = { noc: g.noc, dow: g.dowNoc, w: W, trasy: N.kursy.map(r => ({ v: r.v, trasa: r.byl })) }; g.ostatnie = N.zd;
    if (sprawdzKoniec(k)) { g.faza = 'plan'; g.noc_ = null; return; } g.noc++; wieczor(k);
  }
  function sprawdzKoniec(k) {
    const g = k.g, ile = noce(g.noc), tempo = KG.medalZaTempo(g.noc, g.limit), strata = g.strac > g.cel * 0.4 ? 1 : 0, med = Math.max(1, tempo - strata);
    if (k.nr === 1 && g.dow >= g.cel) KG.wygrana(k, med, `${skrzynek(g.dow)} na miejscu po ${g.noc} ${g.noc === 1 ? 'nocy' : 'nocach'}. Marisol myje furgonetkę, choć nikt nie prosił.`);
    if (k.nr === 2 && g.granica >= g.cel) KG.wygrana(k, med, `${skrzynek(g.granica)} za przełęczą. Łańcuch kryjówek działa, sąsiedzi już mniej ciekawi.`);
    if (k.nr === 3 && g.fort >= g.cel) KG.wygrana(k, med, `${g.fort} fortepiany za granicą. Na żadnym nikt nie umiał zagrać, więc nikt nie zajrzał do środka.`);
    if (k.nr === 4 && g.granica >= g.cel) KG.wygrana(k, Math.max(1, med - (g.kol.podpis.length < 3 ? 1 : 0)), `${skrzynek(g.granica)} przejechało przez cudze drogi. Serwetka z podziałem mapy nadal obowiązuje.`);
    if (k.nr === 5 && g.dow >= g.cel && g.kret.los) KG.wygrana(k, Math.max(1, med - g.kret.pomylki), `Telefon milczy, towar dojechał. Przy stole zostało jedno wolne krzesło i nikt go nie odstawił.`);
    if (!k.wynik && g.noc >= g.limit) KG.porazka(k, k.nr === 5 && !g.kret.los ? `Minęło ${ile}. Kret nadal pije z wami kawę.` : k.nr === 3 ? `Minęło ${ile}. Za granicą ${g.fort} z ${g.cel} fortepianów.` : `Minęło ${ile}. Dojechało ${k.nr === 1 || k.nr === 5 ? g.dow : g.granica} z ${g.cel} skrzynek.`); return !!k.wynik;
  }

  // ---- Zakupy: kryjówki, pojazdy, ludzie ----------------------------------------------------------------------------------------------------------------------------------------------------
  const dzien_ = f => RUCH((k, ...a) => (k.g.tryb === 'noce' && k.g.faza !== 'plan' ? zle('Noc już trwa.') : f(k, ...a)));
  const wynajmij = dzien_((k, m) => { const g = k.g, o = g.oferty[m]; if (!o) return zle('Tu nikt nic nie wynajmuje.'); if (g.kasa < o.cena) return zle('Brakuje pieniędzy.'); g.kasa -= o.cena; g.kryj[m] = { poj: o.poj, tol: o.tol, op: o.op, ciek: 0, zamk: 0 }; delete g.oferty[m]; return { ok: true, tekst: `${o.op}: klucz jest pod doniczką.` }; });
  const kupAuto = dzien_((k, typ) => { const g = k.g; if (!(g.sklep || []).includes(typ)) return zle('Tego nikt nie sprzedaje.'); if (g.auta.length >= 5) return zle('Nie ma gdzie postawić szóstego pojazdu.'); if (g.kasa < AUTA[typ].cena) return zle('Brakuje pieniędzy.'); g.kasa -= AUTA[typ].cena; g.sklep.splice(g.sklep.indexOf(typ), 1); return { ok: true, id: nowyPojazd(k, typ), tekst: `${AUTA[typ].n} stoi ${typ === 'lodz' ? 'w Puerto Verano' : 'w Santa Rita'}.` }; });
  const cenaOsoby = id => (OSOBY[id][5] === 'mlody' ? 0 : 3 + OSOBY[id][3] + OSOBY[id][4]);
  const najmij = dzien_((k, id) => { const g = k.g, i = (g.chetni || []).indexOf(id), c = cenaOsoby(id); if (i < 0) return zle('Ta osoba nie szuka pracy.'); if (g.kasa < c) return zle('Brakuje pieniędzy.'); g.kasa -= c; g.chetni.splice(i, 1); g.ludzie.push(nowaOsoba(id)); if (g.kret) g.kret.podejrz.push(id); return { ok: true, tekst: `${OSOBY[id][0]} ${kobieta(id) ? 'dołączyła' : 'dołączył'} do ekipy.` }; });
  const kaucja = dzien_((k, id) => { const o = osoba(k, id), g = k.g; if (!o || o.stan !== 'areszt') return zle('Ta osoba nie siedzi.'); if (g.kasa < 5) return zle('Brakuje pieniędzy.'); g.kasa -= 5; o.stan = 'ok'; o.lojal = Math.min(10, o.lojal + 2); return { ok: true, tekst: `${imie(id)} wychodzi za kaucją.` }; });

  // ---- Rozdział 3: posterunki, grafik służb, koperty -------------------------------------------------------------------------------------------------------------------------------------------
  const GLINY = ['Aspirant Quiroga', 'Sierżant Malva', 'Dyżurny Tobías', 'Kapral Reina', 'Aspirant Funes', 'Sierżant Abril', 'Dyżurny Cosme', 'Kapral Ximena', 'Aspirant Lobato', 'Sierżant Vera'];
  const CHAR = { chciwy: ['chciwy', 'bierze, za każdym razem o 3 tys. więcej'], rodzinny: ['rodzinny', 'koperty nie, ale jest prośba'], uczciwy: ['uczciwy', 'oddaje i sprawdza dokładniej'], gadatliwy: ['gadatliwy', 'bierze, akta Kessler rosną o 2'], leniwy: ['leniwy', 'bierze, po 1:00 i tak śpi'], zasadniczy: ['zasadniczy', 'nie bierze, nie donosi'], sentym: ['sentymentalny', 'bierze, po drugiej kopercie przepuszcza zawsze'] };
  function poczatekKopert(k) {
    const g = k.g, posty = [['cru', 'tel'], ['sto'], ['min', 'pie'], ['bur', 'poz', 'olv'], ['rio', 'cam'], ['adu', 'chi']].map(l => wybierz(k, l)).slice(0, 6), ch = tasuj(k, ['chciwy', 'chciwy', 'rodzinny', 'uczciwy', 'gadatliwy', 'leniwy', 'zasadniczy', 'sentym', 'sentym', 'leniwy']);
    if (k.poz === 'latwy') posty.pop(); g.gliny = tasuj(k, GLINY).slice(0, 8).map((kto, i) => ({ id: 'g' + i, kto, char: ch[i], wiem: 0, brane: 0, cena: rzut(k, 3, 6), staly: 0 })); g.akta = 0; g.aktaMax = poz(k, 8, 6, 6, 5); g.grafik = {}; for (const m of posty) g.grafik[m] = []; losujGrafik(k, 1);
    for (const m of posty) if (g.kryj[m]) delete g.kryj[m];
  }
  function losujGrafik(k, od) { const g = k.g, P = Object.keys(g.grafik); for (let n = od; n <= g.limit + 3; n++) { const w = P.map(m => (n > 1 && n > od && szansa(k, 0.45) ? g.grafik[m][n - 2] : null)); let r = tasuj(k, g.gliny.map(x => x.id).filter(x => !w.includes(x))); P.forEach((m, i) => { g.grafik[m][n - 1] = w[i] || r.shift(); }); } }
  const naPosterunku = (k, m, n) => { const g = k.g; if (!g.grafik || !g.grafik[m] || n > g.noc + 2) return null; return g.gliny.find(x => x.id === g.grafik[m][n - 1]); };
  const koperta = dzien_((k, m) => {
    const g = k.g, o = g.grafik && naPosterunku(k, m, g.noc); if (!o) return zle('Tu nie ma posterunku.'); if (g.otwarte[m] === g.noc || o.staly) return zle('Tu już dziś nikt nie patrzy.'); if (g.alarm[m] === g.noc) return zle('Po takiej odmowie lepiej dziś nie wracać.'); if (g.kasa < o.cena) return zle('Brakuje pieniędzy.'); o.wiem = 1;
    if (o.char === 'uczciwy') { g.alarm[m] = g.noc; return { ok: true, dobrze: false, tekst: `${o.kto} odsyła kopertę listem poleconym. Dziś w ${wM(m)} sprawdzają dokładniej.` }; }
    if (o.char === 'zasadniczy') return { ok: true, dobrze: false, tekst: `${o.kto} mówi, że nie zauważa kopert. Fortepiany zauważa.` };
    if (o.char === 'rodzinny') { if (!g.kartki.some(x => x.of === o.id)) g.kartki.push({ id: 'n' + (++g.licz), ok: 0, typ: 'styp', of: o.id, ile: 7, kto: o.kto, t: wybierz(k, ['Pieniędzy nie wezmę. Ale syn dostał się na prawo, a czesne nie chce czekać.', 'Koperty nie. Żona potrzebuje okularów, a okulary potrzebują oprawek.', 'Nie biorę. Za to dach nad pokojem dzieci bierze wodę.']) }); return { ok: true, dobrze: false, tekst: `${o.kto} nie bierze, ale zostawia kartkę na lodówce.` }; }
    g.kasa -= o.cena; o.brane++; g.hist.koperty++; g.otwarte[m] = g.noc; g.akta += o.char === 'gadatliwy' ? 2 : 1; if (o.char === 'chciwy') o.cena += 3; if (o.char === 'sentym' && o.brane >= 2) o.staly = 1;
    return { ok: true, dobrze: true, tekst: o.staly ? `${o.kto} wzdycha, że wy przynajmniej pamiętacie. Od dziś przepuszcza zawsze.` : `${o.kto} bierze. Dziś w ${wM(m)} szlaban stoi otworem.` };
  });
  const zapytaj = dzien_((k, id) => { const g = k.g, o = (g.gliny || []).find(x => x.id === id); if (!o || o.wiem) return zle('To już wiadomo.'); if (g.kasa < 2) return zle('Brakuje pieniędzy.'); g.kasa -= 2; o.wiem = 1; return { ok: true, tekst: `Rosalba: „${o.kto}? ${CHAR[o.char][0].charAt(0).toUpperCase() + CHAR[o.char][0].slice(1)}. ${CHAR[o.char][1].charAt(0).toUpperCase() + CHAR[o.char][1].slice(1)}”.` }; });
  function rankiemAkta(k) { const g = k.g; if (g.akta < g.aktaMax) return []; g.akta = 0; g.hist.kessler = (g.hist.kessler || 0) + 1; losujGrafik(k, g.noc + 1); for (const o of g.gliny) { if (o.staly && szansa(k, 0.5)) { o.staly = 0; o.brane = 0; } o.cena += 1; } return [{ i: '🗂️', t: 'Inspektor Kessler przetasowała grafik służb. Koperty podrożały.', zle: 1 }]; }

  // ---- Rozdział 4: kolacja u wrogów ---------------------------------------------------------------------------------------------------------------------------------------------------------
  const SZEF = {
    luna: { n: 'Don Evaristo Luna', kr: 'Luna', kartel: 'Kartel Luna', kolor: '#3f78a8', op: 'Siedemdziesiąt jeden lat, z tego sześćdziesiąt na łodzi. Rybę kroi jak chirurg.', war: 'spojne', warT: 'jego drogi muszą się ze sobą łączyć', lubi: ['morze', 'cien'] },
    cobre: { n: 'Pilar Cobre', kr: 'Cobre', kartel: 'Kartel Miedziany', kolor: '#b4552d', op: 'Księgowa. Przed zupą policzyła łyżki, po zupie jeszcze raz.', war: 'najwiecej', warT: 'żaden inny szef nie może dostać więcej dróg niż ona', lubi: ['miasto', 'granica'] },
    ocho: { n: 'Bracia Ocho', kr: 'Ocho', kartel: 'Kartel Ocho', kolor: '#6d5a9c', op: 'Rubén i Raúl. Siedzą na jednym krześle, bo żaden nie ustąpi.', war: 'granica', warT: 'muszą dostać co najmniej jedną drogę z granicą 🛂', lubi: ['gory', 'cien'] }
  };
  const SZEFOWIE = Object.keys(SZEF), DROGI = Object.keys(SZLAKI), TAGI = Object.keys(CECHY);
  const DANIA = ['Przystawka: oliwki', 'Zupa z krewetek', 'Ryba w soli', 'Pieczeń z koźlęcia', 'Sery klasztorne', 'Flan', 'Kawa i cygara'];
  const wartosc = (W, d, obs) => TAGI.reduce((s, c) => s + (SZLAKI[d][1][c] || 0) * W[c], 0) + (d === obs ? 5 : 0);
  function warunek(k, sz, P) {
    const moje = DROGI.filter(d => P[d] === sz), w = SZEF[sz].war; if (!moje.length) return w !== 'najwiecej' && w !== 'granica';
    if (w === 'granica') return moje.some(d => SZLAKI[d][1].granica); if (w === 'najwiecej') return SZEFOWIE.every(s => s === sz || DROGI.filter(d => P[d] === s).length <= moje.length);
    const W = d => new Set(SZLAKI[d][2].flatMap(x => [x[0], x[1]])), zb = new Set([moje[0]]); let ruch = true; while (ruch) { ruch = false; for (const d of moje) if (!zb.has(d) && [...zb].some(x => { const A = W(x); return [...W(d)].some(m => A.has(m)); })) { zb.add(d); ruch = true; } } return zb.size === moje.length;
  }
  const zadowolenie = (k, sz, P) => { const K = k.g.kol; return DROGI.reduce((s, d) => s + (P[d] === sz ? wartosc(K.wagi[sz], d, K.obs[sz]) : 0), 0); };
  // ile odcinków cudzych dróg trzeba przejechać z portu do granicy (najlepsza para)
  function korytarz(k, P, z, doo) { const g = k.g, T = {}, zam = new Set(); (z || PORTY).forEach(m => { T[m] = 0; }); for (;;) { let u = null; for (const x in T) if (!zam.has(x) && (u === null || T[x] < T[u])) u = x; if (u === null) return 99; if ((doo || GRANICE).includes(u)) return Math.floor(T[u]); zam.add(u); for (const e in g.dr) { const D = g.dr[e]; if (!'as'.includes(D.r) || (D.a !== u && D.b !== u)) continue; const v = D.a === u ? D.b : D.a, c = T[u] + (P[D.sz] === 'ja' ? 0.01 : 1.01); if (T[v] === undefined || c < T[v]) T[v] = c; } } }
  function poczatekKolacji(k) {
    const g = k.g; g.tryb = 'kolacja'; g.akt = Object.keys(M); g.noc = 1; g.raport = null; g.kret = null; g.grafik = null; const K = g.kol = { dania: lv(k, L.r4.dan), nr: 0, wagi: {}, obs: {}, prog: {}, podzial: {}, znane: {}, hist: [], pytano: 0, podpis: [], koniec: 0 };
    const ulub = tasuj(k, DROGI); SZEFOWIE.forEach((s, i) => { const l = SZEF[s].lubi, gl = szansa(k, 0.7) ? l[0] : l[1], r = tasuj(k, TAGI.filter(t => t !== gl)), W = szansa(k, 0.5) ? [2, 1, 1, 0] : [2, 2, 1, 0];  K.wagi[s] = { [gl]: 3 }; r.forEach((t, j) => { K.wagi[s][t] = W[j]; }); K.obs[s] = ulub[i]; K.znane[s] = { [gl]: 3 }; });
    // ukryte rozwiązanie: podział, przy którym wszyscy są zadowoleni, a graczowi zostaje przejazd; z niego biorą się wymagania
    let naj = null, najO = -1e9; const ocena = P => { const kor = korytarz(k, P), moje = DROGI.filter(d => P[d] === 'ja').length; return Math.min(...SZEFOWIE.map(s => zadowolenie(k, s, P) + (warunek(k, s, P) ? 0 : -8))) + SZEFOWIE.reduce((x, s) => x + zadowolenie(k, s, P), 0) * 0.3 - Math.max(0, kor - (k.poz === 'legenda' ? 1 : 0)) * 4 - Math.max(0, 6 - moje) * 6; };
    for (let pr = 0; pr < 6; pr++) { let P = {}; DROGI.forEach(d => { P[d] = wybierz(k, ['ja', ...SZEFOWIE]); }); let o = ocena(P); for (let i = 0; i < 420; i++) { const Q = Object.assign({}, P); Q[wybierz(k, DROGI)] = wybierz(k, ['ja', ...SZEFOWIE]); if (i % 3 === 0) { const a = wybierz(k, DROGI), b = wybierz(k, DROGI); [Q[a], Q[b]] = [Q[b], Q[a]]; } const q = ocena(Q); if (q >= o) { P = Q; o = q; } } if (o > najO && SZEFOWIE.every(s => warunek(k, s, P))) { najO = o; naj = P; } }
    if (!naj) { naj = {}; DROGI.forEach(d => { naj[d] = 'ja'; }); naj.solna = naj.latar = 'luna'; naj.siod = naj.aleja = 'cobre'; naj.serp = naj.mgla = 'ocho'; }
    SZEFOWIE.forEach(s => { K.prog[s] = Math.max(6, Math.floor(zadowolenie(k, s, naj) * lv(k, L.r4.prog))); }); DROGI.forEach(d => { K.podzial[d] = 'ja'; });
  }
  const PYT = { morze: 'wybrzeże', gory: 'góry', granica: 'granicę', miasto: 'miasta', cien: 'odludzie' };
  const wKolacji = f => RUCH((k, ...a) => (k.g.tryb !== 'kolacja' ? zle('Kolacja już się skończyła.') : f(k, k.g.kol, ...a)));
  const oddaj = wKolacji((k, K, d, kto) => { if (!SZLAKI[d] || !(kto === 'ja' || SZEF[kto])) return zle('Takiej drogi nie ma.'); K.podzial[d] = kto; });
  // jedno pytanie na danie: o cechę albo o ulubioną drogę
  const pytajSzefa = wKolacji((k, K, sz, co) => {
    if (K.koniec || K.nr >= K.dania) return zle('Stół już sprzątają.'); if (K.pytano) return zle('Przy jednym daniu wypada zadać jedno pytanie.'); if (co !== 'ulub' && !CECHY[co]) return zle('O to nie wypada pytać.'); if (K.znane[sz][co] !== undefined) return zle('To już wiadomo.'); K.pytano = 1;
    if (co === 'ulub') { K.znane[sz].ulub = K.obs[sz]; return { ok: true, tekst: `${SZEF[sz].n}: „${wybierz(k, ['Na tej drodze uczyłem się jeździć. {d}.', 'Mój ojciec leży przy tej drodze. {d}.', 'Tam był pierwszy pocałunek i pierwszy przemyt. {d}.']).replace('{d}', SZLAKI[K.obs[sz]][0]).replace('uczyłem', sz === 'cobre' ? 'uczyłam' : sz === 'ocho' ? 'uczyliśmy' : 'uczyłem').replace('Mój', sz === 'ocho' ? 'Nasz' : 'Mój')}”` }; }
    const w = K.znane[sz][co] = K.wagi[sz][co]; return { ok: true, tekst: `${SZEF[sz].n} o tym, ile warte są ${co === 'morze' ? 'drogi przy wybrzeżu' : co === 'gory' ? 'drogi w górach' : co === 'granica' ? 'drogi przy granicy' : co === 'miasto' ? 'drogi przez miasta' : 'drogi na odludziu'}: „${['Nic. Oddam za deser.', 'Mało, ale nie wyrzucę.', 'Sporo. Będę pamiętać.', 'Więcej niż ten dom.'][w]}”` };
  });
  const zaproponuj = wKolacji((k, K) => {
    if (K.koniec || K.nr >= K.dania) return zle('Stół już sprzątają. Wybierz serwetkę.'); const P = Object.assign({}, K.podzial), z = {}, w = {}, mow = {}; if (K.hist.some(h => DROGI.every(d => h.podzial[d] === P[d]))) return zle('Tę serwetkę już widzieli.');
    for (const s of SZEFOWIE) { z[s] = zadowolenie(k, s, P); w[s] = warunek(k, s, P); mow[s] = !w[s] ? { spojne: 'Moje drogi mają się łączyć. Nie będę latać.', najwiecej: 'Ktoś przy tym stole dostał więcej niż ja. Umiem liczyć.', granica: 'A granica? Bez granicy to jest szlak turystyczny.' }[SZEF[s].war] : z[s] >= K.prog[s] ? wybierz(k, ['Podaj sól. I pióro.', 'Da się z tym żyć. Nawet długo.', 'Zgoda. Kto kroi flan?']) : K.prog[s] - z[s] <= 3 ? wybierz(k, ['Brakuje drobiazgu. Na przykład drogi.', 'Prawie. Prawie to też nie.', 'Dołóż coś, zanim wystygnie.']) : wybierz(k, ['Za taki podział mój ojciec wstałby od stołu.', 'To jest żart na przystawkę?', 'Zjem do końca, ale nie podpiszę.']); }
    K.hist.push({ podzial: P, zad: z, war: w, mow }); K.nr++; K.pytano = 0; if (SZEFOWIE.every(s => w[s] && z[s] >= K.prog[s])) K.zgoda = 1; return { ok: true, tekst: '', wszyscy: !!K.zgoda };
  });
  const podpisalby = (K, h) => SZEFOWIE.filter(s => h.war[s] && h.zad[s] >= K.prog[s]);
  // wybór serwetki, która zostaje: kto był przy niej zadowolony, podpisuje; reszta zostaje wrogiem
  const podpisz = wKolacji((k, K, i) => { const h = K.hist[i]; if (!h) return zle('Najpierw trzeba coś zaproponować.'); K.podzial = Object.assign({}, h.podzial); K.podpis = podpisalby(K, h); K.koniec = 1; k.g.hist.uklad = K.podpis.slice(); nocePoKolacji(k); return { ok: true, tekst: K.podpis.length === 3 ? 'Trzy podpisy. Flan smakował wszystkim.' : K.podpis.length ? `Podpisy: ${K.podpis.map(s => SZEF[s].kr).join(', ')}. ${SZEFOWIE.filter(s => !K.podpis.includes(s)).map(s => SZEF[s].n).join(' i ')} wychodzi bez pożegnania.` : 'Nikt nie podpisał. Kelner przynosi trzy rachunki.' }; });
  const wlasciciel = (k, e) => { const s = k.g.dr[e].sz; return s && k.g.kol ? k.g.kol.podzial[s] : null; };
  const myto = (k, e) => { if (k.nr !== 4 || !k.g.kol || k.g.tryb !== 'noce') return ''; const w = wlasciciel(k, e); return !w || w === 'ja' ? '' : k.g.kol.podpis.includes(w) ? 'myto' : 'blokada'; };
  function nocePoKolacji(k) { const g = k.g; poczatekNocy(k, L.r4); g.tryb = 'noce'; g.sklep = tasuj(k, ['moto', 'taxi', 'kara', 'lody', 'ciez', 'lodz']).filter(t => !g.auta.some(a => a.typ === t)).slice(0, 3); g.chetni = chetni(k, 2); noweOferty(k, 9); for (const m of Object.keys(g.oferty)) g.oferty[m].cena = Math.max(3, g.oferty[m].cena - 2); wieczor(k); }

  // ---- Rozdział 5: kret -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function poczatekKret(k) {
    const g = k.g, ile = lv(k, L.r5.podejrz); while (g.ludzie.filter(o => o.stan === 'ok' && o.id !== 'mari').length < ile) { const id = chetni(k, 1)[0]; if (!id) break; g.ludzie.push(nowaOsoba(id)); }
    const p = g.ludzie.filter(o => o.stan === 'ok' && o.id !== 'mari').map(o => o.id), id = KG.zWag(k, p.map(x => [x, 12 - osoba(k, x).lojal]));
    g.kret = { id, podejrz: p, wersje: {}, hist: [], proby: lv(k, L.r5.proby), rutyna: lv(k, L.r5.rutyna), pomylki: 0, los: null, sledz: null, typy: {}, slady: [], falsz: null };
  }
  function wieczorKret(k) { const g = k.g, K = g.kret; K.wersje = {}; K.sledz = null; K.falsz = null; if (K.los) return; const o = OSOBY[K.id];
    if (g.noc === (k.poz === 'legenda' ? 5 : 3)) K.slady.push(`Barman z Cruce Viejo: z budki na stacji dzwoni${o[1] === 'k' ? 'ła kobieta' : 'ł mężczyzna'}.`); if (g.noc === 5) K.slady.push(o[2] >= 45 ? 'Stacja paliw: osoba przy telefonie miała na oko ponad czterdzieści pięć lat.' : 'Stacja paliw: osoba przy telefonie nie miała czterdziestu pięciu lat.'); }
  // kierowca zna prawdę o swojej trasie; reszcie można powiedzieć cokolwiek
  function ustalWersje(k) { const g = k.g, K = g.kret; if (!K || K.los) return; for (const os of K.podejrz) if (K.prawda && K.prawda[os]) { delete K.wersje[os]; } K.prawda = {}; for (const v in g.plany) { const p = g.plany[v]; if (p && p.kier && p.trasa.length > 1 && K.podejrz.includes(p.kier)) { K.prawda[p.kier] = 1; K.wersje[p.kier] = p.trasa[p.trasa.length - 1]; } } }
  const powiedz = dzien_((k, os, m) => { const K = k.g.kret; if (!K || K.los) return zle('Nie ma już komu opowiadać bajek.'); if (!K.podejrz.includes(os)) return zle('Ta osoba niczego się nie dowie.'); if (K.prawda && K.prawda[os]) return zle(`${imie(os)} prowadzi i zna prawdziwą trasę.`); if (!m) { delete K.wersje[os]; return; } if (!M[m]) return zle('Nie ma takiego miejsca.'); K.wersje[os] = m; });
  const sledz = dzien_((k, os) => { const g = k.g, K = g.kret; if (!K || K.los || !K.podejrz.includes(os)) return zle('Nie ma kogo śledzić.'); if (K.sledz === os) { K.sledz = null; g.kasa += 6; return; } if (K.sledz) return zle('Jedna osoba na noc, więcej zauważą.'); if (g.kasa < 6) return zle('Brakuje pieniędzy.'); g.kasa -= 6; K.sledz = os; });
  const falszywka = dzien_((k, m) => { const K = k.g.kret; if (!K || K.los !== 'dzwoni') return zle('Nikt już nie dzwoni.'); K.falsz = M[m] ? m : null; });
  function oblawy(k) {
    const g = k.g, K = g.kret, ob = [], mow = K.wersje[K.id], zna = os => Object.keys(K.wersje).filter(x => K.wersje[x] === K.wersje[os]).length; let dzw = false;
    if (K.los) { if (K.los === 'dzwoni' && K.falsz) ob.push(K.falsz); else ob.push(wybierz(k, g.akt.filter(m => m !== 'rit' && !GRANICE.includes(m)))); return ob; }
    if (mow && (zna(K.id) >= 2 || k.poz === 'latwy')) { ob.push(mow); dzw = true; }
    for (let i = 0; i < K.rutyna; i++) { const inne = [...new Set(Object.values(K.wersje))].filter(m => !ob.includes(m)), r = szansa(k, 0.55) && inne.length ? wybierz(k, inne) : wybierz(k, g.akt.filter(m => m !== 'rit' && !GRANICE.includes(m) && !ob.includes(m))); ob.push(r); }
    K.hist.push({ noc: g.noc, wersje: Object.assign({}, K.wersje), ob: tasuj(k, ob), sledz: K.sledz ? { os: K.sledz, dzwonil: K.sledz === K.id && dzw } : null }); return ob;
  }
  function rankiemKret(k) { const K = k.g.kret, N = k.g.noc_, W = []; if (N.ob.length) W.push({ i: '📻', t: `Radio Verana: nocne obławy w ${N.ob.slice().sort().map(nazwa).join(' i ')}.` }); const h = K.hist[K.hist.length - 1]; if (h && h.noc === k.g.noc && h.sledz && !K.los) W.push({ i: '👣', t: h.sledz.dzwonil ? `${imie(h.sledz.os)}: o 20:40 wejście do budki telefonicznej. Rozmowa dwie minuty.` : `${imie(h.sledz.os)}: kolacja, telewizor, światło zgasło o 23:00. Żadnego telefonu.` }); return W; }
  const oskarz = dzien_((k, os) => {
    const g = k.g, K = g.kret; if (!K || K.los) return zle('Ta sprawa jest już zamknięta.'); if (!K.podejrz.includes(os)) return zle('Tej osoby nie ma przy stole.');
    if (os === K.id) { K.znaleziony = 1; return { ok: true, dobrze: true, tekst: `${OSOBY[os][0]} długo patrzy w kawę. „Mieli zdjęcie. Na zdjęciu: ${OSOBY[os][7]}. Nie pytali, czy chcę”.` }; }
    K.proby--; K.pomylki++; const o = osoba(k, os); o.stan = 'odszedl'; K.podejrz = K.podejrz.filter(x => x !== os); g.hist.odeszli.push(os); g.ludzie.forEach(x => { x.lojal = Math.max(0, x.lojal - 1); }); for (const v in g.plany) if (g.plany[v].kier === os) g.plany[v].kier = null; ustalWersje(k); delete K.wersje[os];
    if (K.proby <= 0) KG.porazka(k, `${OSOBY[os][0]} odkłada klucze na stół i wychodzi. To nie była ta osoba. Kret został, zaufanie nie.`); return { ok: true, dobrze: false, tekst: `${OSOBY[os][0]} odkłada klucze na stół i wychodzi. To nie była ta osoba.` };
  });
  const LOSY = { prom: ['Bilet na prom', 'Jedna walizka, dwa bilety, żadnych pytań. Reszta ekipy: lojalność +2.'], dzwoni: ['Niech dalej dzwoni', 'Zostaje i przekazuje policji, co każesz. Przyda się w wojnie i w ostatnią noc.'], areszt: ['Zostaw na przystanku przed komisariatem', 'Nagroda 12 tys. Reszta ekipy: lojalność −2.'] };
  const losKreta = dzien_((k, los) => { const g = k.g, K = g.kret; if (!K || !K.znaleziony || K.los) return zle('Najpierw trzeba wiedzieć, kto to.'); if (!LOSY[los]) return zle('Tak się nie da.'); K.los = los; const o = osoba(k, K.id); g.hist.kret = { id: K.id, los }; g.ludzie.forEach(x => { if (x.id !== K.id) x.lojal = ogr(x.lojal + { prom: 2, dzwoni: 0, areszt: -2 }[los], 0, 10); });
    if (los === 'prom') o.stan = 'odszedl'; if (los === 'areszt') { o.stan = 'odszedl'; g.kasa += 12; } if (los === 'dzwoni') o.lojal = 5; for (const v in g.plany) if (o.stan !== 'ok' && g.plany[v].kier === K.id) g.plany[v].kier = null; if (g.dow >= g.cel) sprawdzKoniec(k);
    return { ok: true, tekst: { prom: `Prom odpływa o 6:10. ${imie(K.id)} macha tylko raz.`, dzwoni: `${imie(K.id)} wraca do budki. Tym razem z twoją karteczką w kieszeni.`, areszt: `${imie(K.id)} czeka na przystanku. Autobus nie przyjeżdża, radiowóz tak.` }[los] }; });

  // ---- Rozdział 6: pralnia – ulica z firmami i księga ------------------------------------------------------------------------------------------------------------------------------------------------
  // dni: mnożnik pułapu pn–nd (0 = zamknięte), pog: mnożnik [sucho, deszcz, upał], mat: na co są faktury, prad: przy awarii stoi
  const FIRMY = {
    pralnia: { n: 'Pralnia „Pod Bąblem”', i: '🧺', cena: 12, baza: 8, dni: [1, 1, 1, 1, 1, 1.2, 0.8], pog: [1, 1.25, 1], mat: 'proszek', prad: 1, op: 'Osiem bębnów i jedna skarpetka, po którą nikt nie wraca.' },
    kino: { n: 'Kino „Meteor”', i: '🎞️', cena: 16, baza: 10, dni: [0, 0.8, 0.8, 1, 1.4, 1.6, 1.4], pog: [1, 1.3, 0.8], mat: 'popcorn', prad: 1, op: 'Od maja ten sam film. Publiczność zna go na pamięć i podpowiada.' },
    myjnia: { n: 'Myjnia „Delfin”', i: '🚿', cena: 9, baza: 9, dni: [1, 1, 1, 1, 1.2, 1.4, 1.2], pog: [1.1, 0, 1.2], mat: 'szampon', prad: 1, op: 'W deszczu nikt nie myje auta. Urząd skarbowy też o tym wie.' },
    resta: { n: 'Restauracja „U Wdowy”', i: '🍲', cena: 18, baza: 12, dni: [0, 0.9, 0.9, 1, 1.3, 1.5, 1.2], pog: [1, 0.9, 1], mat: 'dostawy', prad: 0, op: 'Wdowa gotuje, mąż myje naczynia. Tak, ten mąż.' },
    kwiaty: { n: 'Kwiaciarnia „Mimoza”', i: '💐', cena: 9, baza: 7, dni: [0.8, 0.8, 1, 1, 1.4, 1.6, 1], pog: [1, 1, 0.8], mat: 'kwiaty', prad: 0, op: 'Śluby, pogrzeby i przeprosiny. Najwięcej z przeprosin.' },
    lodzia: { n: 'Lodziarnia „Biegun”', i: '🍨', cena: 11, baza: 9, dni: [0.9, 0.9, 1, 1, 1.2, 1.4, 1.5], pog: [1, 0.4, 1.7], mat: 'mleko', prad: 1, op: 'Smak miesiąca: sardynka. Drugi miesiąc z rzędu.' },
    karaok: { n: 'Karaoke „Fałsz”', i: '🎤', cena: 14, baza: 10, dni: [0.5, 0.5, 0.8, 1.3, 1.6, 1.7, 0.6], pog: [1, 1.2, 1], mat: 'napoje', prad: 1, op: 'Nazwa szczera, klienci też.' },
    suknie: { n: 'Salon sukien „Prawie”', i: '👗', cena: 20, baza: 14, dni: [0.8, 0.8, 0.9, 1, 1.2, 1.6, 0], pog: [1, 0.9, 1], mat: 'tkaniny', prad: 0, op: 'Suknie ślubne z drugiej ręki. Niektóre z drugiego ślubu.' },
    pogrze: { n: 'Zakład „Spokój”', i: '🕯️', cena: 17, baza: 10, dni: [1, 1, 1, 1, 1, 1, 1], pog: [1, 1, 1], mat: 'trumny', prad: 0, op: 'Jedyna branża, której nie szkodzi pogoda.' },
    rowery: { n: 'Rowery wodne „Łabędź”', i: '🦢', cena: 11, baza: 10, dni: [0.7, 0.7, 0.8, 0.9, 1.2, 1.7, 1.7], pog: [1, 0, 1.4], mat: 'farba', prad: 0, op: 'Dwanaście łabędzi, z czego jeden tonie.' },
    taniec: { n: 'Szkoła tańca „Dwie Lewe”', i: '💃', cena: 10, baza: 8, dni: [1, 1.5, 0.9, 1.5, 1, 1, 0], pog: [1, 1.1, 0.8], mat: 'parkiet', prad: 0, op: 'Kurs tanga dla opornych. Komplet.' },
    muzeum: { n: 'Muzeum Sardynki', i: '🐟', cena: 6, baza: 6, dni: [0, 0.8, 0.8, 0.8, 1, 1.7, 1.8], pog: [0.9, 1.6, 0.9], mat: 'puszki', prad: 0, op: 'Dwie sale. W drugiej jest wyjście.' }
  };
  const POG6 = ['sucho', 'deszcz', 'upał'];
  const WYDARZ = {   // [opis, mnożniki dla firm, awaria prądu]
    fiesta: ['Fiesta na ulicy', { resta: 1.5, lodzia: 1.4, karaok: 1.4, kwiaty: 1.2 }], mecz: ['Finał meczu, ulice puste', { kino: 0.4, karaok: 0.5, taniec: 0.3, resta: 1.3, myjnia: 0.6 }], prad: ['Wyłączenie prądu', {}, 1], cyrk: ['Cyrk w mieście', { kino: 0.6, lodzia: 1.5, muzeum: 0.6, rowery: 1.3 }],
    komunie: ['Sezon komunii', { kwiaty: 1.8, suknie: 1.4, resta: 1.4 }], woda: ['Awaria wodociągu', { pralnia: 0, myjnia: 0, resta: 0.6 }], pielg: ['Pielgrzymka', { muzeum: 1.5, resta: 1.3, kwiaty: 1.4, karaok: 0.4 }], strajk: ['Strajk autobusów', { muzeum: 0.5, kino: 0.7, taniec: 0.6, suknie: 0.7 }]
  };
  const OKAZJE = [   // [opis, koszt, skutek]
    { id: 'sponsor', t: 'Zespół ludowy szuka sponsora występu. Trzy dni tłumów w lokalach rozrywkowych.', koszt: 5, sk: 'kino, karaoke, taniec: pułap +50% na 3 dni', typy: ['kino', 'karaok', 'taniec'], m: 1.5 }, { id: 'wesele', t: 'Wesele na trzysta osób nie ma sali. Panna młoda nie ma cierpliwości.', koszt: 4, sk: 'restauracja, kwiaty, suknie: pułap +60% na 2 dni', typy: ['resta', 'kwiaty', 'suknie'], m: 1.6, dni: 2 },
    { id: 'reklama', t: 'Kuzyn drukarza zrobi ulotki. Z błędem, ale dużo.', koszt: 6, sk: 'wszystkie firmy: pułap +20% na 3 dni', typy: null, m: 1.2 }, { id: 'brak', t: 'Stary znajomy wujka sprzedaje faktury „z drugiego obiegu”.', koszt: 3, sk: '+2 faktury do każdej firmy', fakt: 2 },
    { id: 'kawa', t: 'Inspektorka Bulla ma dziś imieniny. Sekretarka zbiera na tort.', koszt: 7, sk: 'jeden zarzut mniej', zarz: 1 }, { id: 'turysci', t: 'Autokar turystów zepsuł się przed muzeum. Mechanik może być jutro albo pojutrze.', koszt: 3, sk: 'muzeum, lody, rowery: pułap +70% na 2 dni', typy: ['muzeum', 'lodzia', 'rowery'], m: 1.7, dni: 2 },
    { id: 'pranie', t: 'Hotel ma pięćset ręczników i zepsutą pralkę.', koszt: 3, sk: 'pralnia, myjnia: pułap +60% na 3 dni', typy: ['pralnia', 'myjnia'], m: 1.6 }
  ];
  const FUNDACJE = { klinika: ['Przychodnia w Santa Rita', 18, '🏥'], szkola: ['Dach i autobus dla szkoły w Dos Burros', 12, '🏫'], rodziny: ['Fundusz dla rodzin kierowców', 14, '🕊️'] };
  const firma = (k, id) => k.g.pr.firmy.find(f => f.id === id);
  // pułap dnia d: ile firma mogłaby zarobić uczciwie przy pełnej sali
  function pulap(k, f, d) {
    const P = k.g.pr, F = FIRMY[f.typ], w = WYDARZ[P.wyd[d - 1]]; if (f.zamk >= d || (w && w[2] && F.prad)) return 0; let m = F.dni[(d - 1) % 7] * F.pog[P.pog[d - 1]] * (w ? (w[1][f.typ] === undefined ? 1 : w[1][f.typ]) : 1); for (const b of P.bon) if (d <= b.doD && (!b.typy || b.typy.includes(f.typ))) m *= b.m; return Math.round(F.baza * (1 + 0.35 * f.ulep) * m);
  }
  function losUtargu(k) { const P = k.g.pr; for (const f of P.firmy) { const p = pulap(k, f, P.dzien); f.utarg = Math.round(p * (0.2 + los(k) * 0.25)); f.wpl = 0; } }
  function poczatekPralni(k) {
    const g = k.g; g.tryb = 'pralnia'; const dni = L.r6.dni, P = g.pr = { dzien: 1, dni, gotowka: lv(k, L.r6.start) + Math.round(ogr(g.kasa, 0, 60) * 0.15), czyste: 0, suma: 0, cel: lv(k, L.r6.cel), firmy: [], oferty: [], zarzuty: 0, max: lv(k, L.r6.zarzuty), lista: [], pog: [], wyd: [], bon: [], okazja: null, bulla: null, wizyta: rzut(k, 2, 3), nr: 0, ksiega: [], wiesci: [] };
    for (let i = 0; i < dni + 2; i++) { P.pog.push(KG.zWag(k, [[0, 5], [1, 2.6], [2, 2]])); P.wyd.push(null); } const wy = tasuj(k, Object.keys(WYDARZ)); for (let i = 0, d = rzut(k, 3, 4); i < wy.length && d <= dni; i++, d += rzut(k, 2, 4)) P.wyd[d - 1] = wy[i];
    dodajFirme(k, 'pralnia'); const pula = tasuj(k, Object.keys(FIRMY).filter(t => t !== 'pralnia')); dodajFirme(k, pula.find(t => FIRMY[t].cena <= 12)); P.oferty = pula.filter(t => !P.firmy.some(f => f.typ === t)).slice(0, 5); P.firmy.forEach(f => { f.fakt = 3; }); losUtargu(k);
    sms(k, 'Marisol', 'W piwnicy jest więcej gotówki niż wina. Wino przynajmniej można postawić na stole.');
  }
  const slupy = k => ['ciotka'].concat(wZespole(k).filter(o => o.stan === 'ok' && !(k.g.kret && k.g.kret.los === 'dzwoni' && o.id === k.g.kret.id)).map(o => o.id)), nazwaSlupa = s => (s === 'ciotka' ? 'Ciotka Remedios' : OSOBY[s][0]);
  function dodajFirme(k, typ) { const P = k.g.pr, wl = slupy(k).filter(s => P.firmy.filter(f => f.slup === s).length < 2).sort((a, b) => (b === 'ciotka' ? 9 : osoba(k, b).lojal) - (a === 'ciotka' ? 9 : osoba(k, a).lojal)); P.firmy.push({ id: 'f' + (++P.nr), typ, slup: wl[0] || 'ciotka', ulep: 0, fakt: 2, zam: 0, zamk: 0, utarg: 0, wpl: 0, hist: [] }); }
  const wPralni = f => RUCH((k, ...a) => (k.g.tryb !== 'pralnia' ? zle('Księga jest zamknięta.') : f(k, k.g.pr, ...a)));
  const wplata = wPralni((k, P, id, n) => { const f = firma(k, id); if (!f) return zle('Nie ma takiej firmy.'); n = Math.round(n); const inne = P.firmy.reduce((s, x) => s + (x === f ? 0 : x.wpl), 0); if (n < 0) return zle('Mniej się nie da.'); if (n > 40) return zle('Tyle się nie zmieści w kasie fiskalnej.'); if (inne + n > P.gotowka) return zle('Tyle gotówki nie ma w piwnicy.'); f.wpl = n; });
  const kupFirme = wPralni((k, P, typ) => { if (!P.oferty.includes(typ)) return zle('Tego lokalu nikt nie sprzedaje.'); if (P.firmy.length >= 6) return zle('Ulica ma sześć witryn.'); if (P.gotowka - P.firmy.reduce((s, x) => s + x.wpl, 0) < FIRMY[typ].cena) return zle('Brakuje gotówki.'); if (!slupy(k).some(s => P.firmy.filter(f => f.slup === s).length < 2)) return zle('Nie ma na kogo zapisać lokalu.'); P.gotowka -= FIRMY[typ].cena; P.oferty.splice(P.oferty.indexOf(typ), 1); dodajFirme(k, typ); const f = P.firmy[P.firmy.length - 1]; f.utarg = Math.round(pulap(k, f, P.dzien) * (0.2 + los(k) * 0.25)); return { ok: true, tekst: `${FIRMY[typ].n}. Na papierze: ${nazwaSlupa(f.slup)}.` }; });
  const ulepsz = wPralni((k, P, id) => { const f = firma(k, id), c = 8 + f.ulep * 5; if (f.ulep >= 2) return zle('Większy lokal wzbudziłby pytania.'); if (P.gotowka - P.firmy.reduce((s, x) => s + x.wpl, 0) < c) return zle('Brakuje gotówki.'); P.gotowka -= c; f.ulep++; return { ok: true, tekst: 'Dostawiono krzesła. Pułap wyższy o jedną trzecią.' }; });
  const faktury = wPralni((k, P, id, n) => { const f = firma(k, id); n = Math.round(n); if (n < 0) { const z = Math.min(-n, f.zam); f.zam -= z; P.gotowka += z; return; } if (f.fakt + f.zam + n > 8) return zle('W segregatorze mieści się osiem faktur.'); if (P.gotowka - P.firmy.reduce((s, x) => s + x.wpl, 0) < n) return zle('Brakuje gotówki.'); P.gotowka -= n; f.zam += n; });
  const okazja = wPralni((k, P, tak) => { const o = P.okazja && OKAZJE.find(x => x.id === P.okazja); if (!o) return zle('Nikt nie czeka na odpowiedź.'); if (tak && P.gotowka - P.firmy.reduce((s, x) => s + x.wpl, 0) < o.koszt) return zle('Brakuje gotówki.'); P.okazja = null; if (!tak) return; P.gotowka -= o.koszt; if (o.m) P.bon.push({ typy: o.typy, m: o.m, doD: P.dzien + (o.dni || 3) - 1 }); if (o.fakt) P.firmy.forEach(f => { f.fakt = Math.min(8, f.fakt + o.fakt); }); if (o.zarz) P.zarzuty = Math.max(0, P.zarzuty - 1); });
  const fundacja = wPralni((k, P, id) => { const F = FUNDACJE[id]; if (!F || k.g.hist.fundacje.includes(id)) return zle('To już stoi.'); if (P.czyste < F[1]) return zle('Brakuje czystych pieniędzy.'); P.czyste -= F[1]; k.g.hist.fundacje.push(id); if (id === 'klinika') symp(k, 'rit', 3); if (id === 'szkola') { symp(k, 'bur', 3); symp(k, 'poz', 1); } if (id === 'rodziny') k.g.ludzie.forEach(o => { o.lojal = Math.min(10, o.lojal + 2); }); return { ok: true, tekst: `${F[0]}. Na tablicy wpisano: „anonimowy ofiarodawca”. Wszyscy wiedzą.` }; });
  const fakturDoWplaty = n => Math.ceil(n / 5);
  // co by znalazła kontrola w ostatnich trzech dniach (z dzisiejszym wpisem): [{ d, co, waga }]
  function uchybienia(k, f, zDzis) {
    const P = k.g.pr, H = f.hist.slice(-3).concat(zDzis ? [{ d: P.dzien, s: f.utarg + f.wpl, w: f.wpl, p: pulap(k, f, P.dzien), bez: fakturDoWplaty(f.wpl) > f.fakt ? 1 : 0 }] : []).slice(-3), U = []; let pelno = 0;
    H.forEach((h, i) => { if (h.ok) { return; } if (h.s > h.p) U.push({ d: h.d, co: 'ponad pułap', waga: 2 }); if (h.bez) U.push({ d: h.d, co: 'brak faktur', waga: 1 }); if (h.s > 0 && H.some((x, j) => j < i && x.s === h.s)) U.push({ d: h.d, co: 'dwa razy ta sama kwota', waga: 1 }); if (h.p > 0 && h.s > h.p * 0.85) pelno++; });
    if (pelno >= 2) U.push({ d: H[H.length - 1].d, co: 'komplet dzień po dniu', waga: 1 }); return U;
  }
  function zamknijDzien_(k) {
    const g = k.g, P = g.pr, W = []; for (const f of P.firmy) { const p = pulap(k, f, P.dzien), potrz = fakturDoWplaty(f.wpl), bez = potrz > f.fakt ? 1 : 0; f.fakt = Math.max(0, f.fakt - potrz); P.gotowka -= f.wpl; P.suma += f.wpl; P.czyste = KG.zaokr(P.czyste + f.wpl * 0.8 + f.utarg * 0.3, 1); f.hist.push({ d: P.dzien, s: f.utarg + f.wpl, w: f.wpl, r: f.utarg, p, bez }); if (f.hist.length > 9) f.hist.shift(); }
    if (P.wizyta === P.dzien && P.bulla) { const f = firma(k, P.bulla); if (f) { const U = uchybienia(k, f, false), s = U.reduce((a, x) => a + x.waga, 0), slaby = f.slup !== 'ciotka' && osoba(k, f.slup) && osoba(k, f.slup).lojal <= 3 && s > 0 ? 1 : 0; f.hist.forEach(h => { h.ok = 1; }); P.zarzuty += s + slaby; P.lista.push({ d: P.dzien, f: f.typ, U: U.map(x => x.co), ile: s + slaby });
      if (s) { f.zamk = P.dzien + 2; W.push({ i: '🟡', t: `Kontrola: ${FIRMY[f.typ].n}. ${[...new Set(U.map(x => x.co))].join(', ')}. Zarzuty: +${s + slaby}, dwa dni plomby na drzwiach.${slaby ? ` ${nazwaSlupa(f.slup)} mówi za dużo.` : ''}`, zle: 1 }); } else W.push({ i: '🟢', t: `Kontrola: ${FIRMY[f.typ].n}. Pani Bulla kupiła coś na wynos i wyszła bez słowa.` }); } P.bulla = null; }
    if (P.gotowka > 90) { const n = Math.round((P.gotowka - 90) * 0.12) + 1; P.gotowka -= n; W.push({ i: '🐀', t: `Piwnica jest przepełniona. Szczury i wilgoć: −${n} tys.`, zle: 1 }); }
    P.gotowka += lv(k, L.r6.doplyw); P.wiesci = W; if (P.suma >= P.cel) { g.hist.czyste = P.suma; g.kasa = Math.round(P.czyste); const u = P.dzien / P.dni; KG.wygrana(k, Math.max(1, (u <= 0.78 ? 3 : u <= 0.9 ? 2 : 1) - (P.zarzuty >= P.max * 0.7 ? 1 : 0)), `${P.suma} tys. przeszło przez ulicę Rybną i wyszło czyste. Księgi się zgadzają, ${P.zarzuty ? 'z grubsza' : 'co do grosza'}.`); return; }
    if (P.zarzuty >= P.max) { KG.porazka(k, `Inspektorka Hortensja Bulla zamyka teczkę, bo już się nie dopina. Zarzutów: ${P.zarzuty}.`); return; } if (P.dzien >= P.dni) { KG.porazka(k, `Trzy tygodnie minęły. Czyste jest ${P.suma} z ${P.cel} tys., reszta leży w piwnicy.`); return; }
    P.dzien++; for (const f of P.firmy) { f.fakt = Math.min(8, f.fakt + f.zam); f.zam = 0; } P.bon = P.bon.filter(b => b.doD >= P.dzien); losUtargu(k);
    if (P.wizyta < P.dzien) P.wizyta = P.dzien + rzut(k, 1, 2) + (k.poz === 'latwy' ? 1 : 0); if (P.wizyta === P.dzien + 1 || (P.wizyta === P.dzien && !P.bulla)) { const l = P.firmy.filter(f => !(f.zamk >= P.wizyta)).map(f => { const h = f.hist.filter(x => !x.ok).slice(-3); return [f.id, 0.3 + h.reduce((s, x) => s + (x.p ? Math.pow(x.s / x.p, 3) : x.s ? 4 : 0), 0)]; }); if (l.length) P.bulla = KG.zWag(k, l); }
    if (!P.okazja && P.dzien % 3 === 0) P.okazja = wybierz(k, OKAZJE.filter(o => !o.typy || o.typy.some(t => P.firmy.some(f => f.typ === t)))).id; else if (P.dzien % 3 === 2) P.okazja = null;
    const S = { 5: ['Ciotka Remedios', 'Podpisałam coś w urzędzie. Podobno jestem właścicielką kina. Lubię kino.'], 9: ['Marisol', 'Lula pyta, czemu pralnia zarabia więcej niż jej szkoła wydaje.'], 13: ['H. Bulla', 'Proszę o udostępnienie ksiąg. Kawa niekonieczna, ale mile widziana.'], 17: ['Marisol', 'Gdyby to wszystko było prawdziwe, mielibyśmy całkiem miłą ulicę.'] }[P.dzien]; if (S) sms(k, S[0], S[1]);
  }
  const zamknijDzien = wPralni((k) => { zamknijDzien_(k); });
  const celePralni = k => { const P = k.g.pr; return [{ t: 'Wyprane pieniądze (tys.)', jest: P.suma, cel: P.cel, ok: P.suma >= P.cel }, { t: 'Zarzuty inspektorki', jest: P.zarzuty, cel: P.max, tekst: `${P.zarzuty} z ${P.max}`, ok: false, p: Math.min(1, P.zarzuty / P.max), zle: P.zarzuty >= P.max - 2 }, { t: 'Dzień', jest: P.dzien, cel: P.dni, tekst: `${P.dzien} z ${P.dni}`, ok: false, p: P.dzien / P.dni, zle: P.dni - P.dzien < 3 }]; };
  function botPralnia(k) {
    const P = k.g.pr, wol = () => P.gotowka - P.firmy.reduce((s, x) => s + x.wpl, 0); if (P.okazja) { const o = OKAZJE.find(x => x.id === P.okazja); okazja(k, (!o.typy || P.firmy.filter(f => o.typy.includes(f.typ)).length >= 1) && (o.id !== 'kawa' || P.zarzuty > 1) && wol() > 25); }
    if (P.dzien < P.dni * 0.6) { const l = P.oferty.slice().sort((a, b) => FIRMY[b].baza / FIRMY[b].cena - FIRMY[a].baza / FIRMY[a].cena); if (l.length && P.firmy.length < 6 && wol() > FIRMY[l[0]].cena + 22) kupFirme(k, l[0]); else { const f = P.firmy.slice().sort((a, b) => a.ulep - b.ulep || FIRMY[b.typ].baza - FIRMY[a.typ].baza)[0]; if (P.firmy.length >= 4 && f.ulep < 2 && wol() > 34) ulepsz(k, f.id); } }
    for (const f of P.firmy.slice().sort((a, b) => pulap(k, b, P.dzien) - pulap(k, a, P.dzien))) { const p = pulap(k, f, P.dzien), h = f.hist.filter(x => !x.ok).slice(-2), pelne = h.filter(x => x.p && x.s > x.p * 0.85).length; let s = pelne || P.bulla === f.id ? Math.floor(p * 0.85) : p; while (s > f.utarg && h.some(x => x.s === s)) s--; let w = Math.max(0, Math.min(s - f.utarg, wol(), f.fakt * 5)); while (w > 0 && h.some(x => x.s === f.utarg + w)) w--; wplata(k, f.id, w); if (P.dzien < P.dni) { const jut = fakturDoWplaty(pulap(k, f, P.dzien + 1) * 0.7), brak = jut + 1 - (f.fakt - fakturDoWplaty(w)) - f.zam; if (brak > 0) faktury(k, f.id, Math.min(brak, 8 - f.fakt - f.zam, Math.max(0, wol()))); } }
    zamknijDzien(k);
  }

  // ---- Rozdział 7: wojna o drogi – ekipy na mapie, rozkazy wszystkich naraz -----------------------------------------------------------------------------------------------------------------------------------
  const POLA = ['sal', 'tel', 'ver', 'cru', 'rit', 'mol', 'hor', 'chi', 'man', 'sol', 'bur', 'sto', 'cam', 'rio', 'adu', 'tre', 'poz', 'min', 'val', 'pue', 'nid', 'olv', 'pie', 'nie', 'cua', 'paso', 'est'];
  const HURT = ['sal', 'ver', 'chi', 'rit', 'sto', 'tre', 'min', 'adu', 'val', 'olv'];
  const STRONY = ['ja', ...SZEFOWIE], WSTART = { ja: ['rit', 'cru', 'ver', 'mol'], luna: ['adu', 'chi', 'est', 'rio', 'man', 'hor'], cobre: ['min', 'paso', 'pie', 'val', 'nie'], ocho: ['tre', 'olv', 'sal', 'nid', 'sol', 'poz'] };
  const IMIONA_W = { luna: ['Tadeo Luna, 24 lata', 'Mirta Salas, 31 lat', 'Gonzalo Luna, 45 lat', 'Paco Ríos, 19 lat', 'Vera Luna, 28 lat', 'Simón Costa, 37 lat'], cobre: ['Damián Cobre, 22 lata', 'Irena Pozo, 40 lat', 'Lucho Cobre, 33 lata', 'Nadia Rey, 26 lat', 'Oscar Mina, 51 lat', 'Tina Cobre, 20 lat'], ocho: ['Félix Ocho, 18 lat', 'Berta Ocho, 29 lat', 'Chema Ocho, 35 lat', 'Julián Paz, 44 lata', 'Rosa Ocho, 23 lata', 'Beto Ocho, 30 lat'] };
  const SASW = new WeakMap(); function obok(k, m) { let s = SASW.get(k.g.dr); if (!s) { s = {}; POLA.forEach(x => { s[x] = []; }); for (const e in k.g.dr) { const { a, b, r } = k.g.dr[e]; if ('ast'.includes(r) && s[a] && s[b]) { s[a].push(b); s[b].push(a); } } SASW.set(k.g.dr, s); } return s[m] || []; }
  const ekipaNa = (E, m) => E.find(x => x.m === m);
  function poczatekWojny(k) {
    const g = k.g, W = g.wo = { noc: 1, ile3: lv(k, L.r7.trzymaj), limit: lv(k, L.r7.noce), wl: {}, ek: [], rozk: {}, wrog: {}, nast: {}, trzyma: 0, kasa: lv(k, L.r7.kasa) + Math.round(ogr(g.kasa, 0, 60) * 0.25), licz: 0, kleps: [], pogrzeb: null, rozejm: {}, obl: null, wies: null, podsl: [], log: [], ruchy: [], cynk: g.hist.kret && g.hist.kret.los === 'dzwoni' ? 2 : 0, straty: 0 };
    g.tryb = 'wojna'; g.akt = Object.keys(M); g.noc = 1; const ile = { ja: lv(k, L.r7.ekipy) }; SZEFOWIE.forEach(s => { ile[s] = lv(k, L.r7.wrog); W.nast[s] = g.hist.uklad.includes(s) ? 'uklad' : 'wrog'; });
    while (wZespole(k).filter(o => o.stan !== 'zginal').length < 5) g.ludzie.push(nowaOsoba(chetni(k, 1)[0])); g.ludzie.forEach(o => { if (['ranny', 'areszt'].includes(o.stan)) o.stan = 'ok'; });
    for (const s of STRONY) WSTART[s].forEach((m, i) => { W.wl[m] = s; if (i < ile[s]) nowaEkipa(k, s, m); }); planyWroga(k);
    sms(k, 'Marisol', 'Trzy kartele i my. Ciotka mówi, że w cztery osoby gra się w brydża, nie w to.');
  }
  function nowaEkipa(k, s, m) { const W = k.g.wo, zaj = W.ek.filter(x => x.kto === 'ja').map(x => x.szef), l = wZespole(k).filter(o => o.stan === 'ok' && !zaj.includes(o.id)).sort((a, b) => b.lojal - a.lojal); W.ek.push({ id: 'e' + (++W.licz), kto: s, m, szef: s === 'ja' ? (l[0] ? l[0].id : null) : null }); }
  // rozstrzygnięcie jednej nocy: siła = 1 + wsparcia; równe siły odbijają się; wsparcie przerywa atak z boku
  function rozstrzygnij(k, E0, R, W) {
    const E = E0.map(e => Object.assign({}, e)), idz = {}, r = e => (W.obl === e.m ? { t: 'stoj' } : R[e.id] || { t: 'stoj' }), zap = {};
    for (const e of E) { const q = r(e); if (q.t === 'idz' && obok(k, e.m).includes(q.d)) (idz[q.d] = idz[q.d] || []).push(e); }
    const przerw = e => Object.keys(idz).includes(e.m) && idz[e.m].some(a => a.kto !== e.kto && r(e).d !== a.m);
    for (const e of E) { const q = r(e); if (q.t === 'wsp' && W.obl !== e.m && obok(k, e.m).concat(e.m).includes(q.d) && !przerw(e)) { const kl = q.d + '|' + e.kto; zap[kl] = (zap[kl] || 0) + 1; } }
    const silaA = e => 1 + (zap[r(e).d + '|' + e.kto] || 0), obrona = e => (W.obl === e.m ? 0 : 1) + (zap[e.m + '|' + e.kto] || 0) + (e.kto === 'ja' && (k.g.sym[e.m] || 0) >= 2 ? 1 : 0);
    const ok = {}; for (const m in idz) { const l = {}; idz[m].forEach(e => { if (!l[e.kto]) l[e.kto] = e; }); const s = Object.values(l).sort((a, b) => silaA(b) - silaA(a)); if (s.length === 1 || silaA(s[0]) > silaA(s[1])) ok[s[0].id] = 1; }
    for (let zm = true; zm;) { zm = false; for (const e of E) { if (!ok[e.id]) continue; const m = r(e).d, o = ekipaNa(E, m); if (!o) continue; let wejdzie; if (ok[o.id] && r(o).d !== e.m) wejdzie = true; else if (o.kto === e.kto) wejdzie = false; else { const ob = r(o).t === 'idz' ? (r(o).d === e.m ? silaA(o) : 1) : obrona(o); wejdzie = silaA(e) > ob; } if (!wejdzie) { delete ok[e.id]; zm = true; } } }
    const ruch = [], wypch = [], skad = {}; for (const e of E) if (ok[e.id]) skad[e.id] = e.m; for (const e of E) if (!ok[e.id]) { const a = E.find(x => ok[x.id] && r(x).d === e.m); if (a) wypch.push([e, a]); }
    for (const e of E) { if (ok[e.id]) { ruch.push({ id: e.id, kto: e.kto, z: e.m, do: r(e).d, ok: 1 }); e.nm = r(e).d; } else { if (r(e).t === 'idz') ruch.push({ id: e.id, kto: e.kto, z: e.m, do: r(e).d, ok: 0 }); e.nm = e.m; } }
    const zajete = new Set(E.filter(e => !wypch.some(w => w[0] === e)).map(e => e.nm)), padly = []; for (const [e, a] of wypch) { const uc = obok(k, e.m).filter(m => m !== skad[a.id] && !zajete.has(m) && !idz[m]).sort((x, y) => (W.wl[y] === e.kto) - (W.wl[x] === e.kto))[0]; if (uc) { e.nm = uc; zajete.add(uc); ruch.push({ id: e.id, kto: e.kto, z: e.m, do: uc, ok: 1, uc: 1 }); } else padly.push(e.id); }
    const wl = Object.assign({}, W.wl), X = E.filter(e => !padly.includes(e.id)); X.forEach(e => { e.m = e.nm; delete e.nm; wl[e.m] = e.kto; }); return { ek: X, wl, ruch, padly, wypch: wypch.map(w => w[0].id), odbite: Object.keys(idz).filter(m => !idz[m].some(e => ok[e.id])) };
  }
  // ile pól brakuje do własnego korytarza z portu do granicy
  function brakKorytarza(k, wl) { const T = {}, zam = new Set(), z = {}; PORTY.forEach(m => { T[m] = wl[m] === 'ja' ? 0 : 1; }); for (;;) { let u = null; for (const x in T) if (!zam.has(x) && (u === null || T[x] < T[u])) u = x; if (u === null) return { n: 99, tr: [] }; if (GRANICE.includes(u)) { const tr = [u]; while (z[tr[0]]) tr.unshift(z[tr[0]]); return { n: Math.floor(T[u] + 0.5), tr }; } zam.add(u); for (const v of obok(k, u)) { const c = T[u] + (wl[v] === 'ja' ? 0.001 : 1); if (T[v] === undefined || c < T[v]) { T[v] = c; z[v] = u; } } } }
  function planStrony(k, s, W, rnd) {
    const R = {}, E = W.ek, moje = E.filter(e => e.kto === s), wrogi = e => e && e.kto !== s && !(s !== 'ja' && e.kto === 'ja' && W.nast[s] === 'uklad'), kor = brakKorytarza(k, W.wl), grozi = kor.n <= 1 && W.nast[s] !== 'uklad', zaj = new Set(), wart = m => { const w = W.wl[m]; if (w === s) return HURT.includes(m) ? 1 : 0; if (w === 'ja' && W.nast[s] === 'uklad') return -20; let v = HURT.includes(m) ? 6 : 2; if (w === 'ja') v += (grozi && kor.tr.includes(m) ? 5 : 0) + 1; return v; };
    const wolne = new Set(moje.map(e => e.id)), daj = (e, q) => { R[e.id] = q; wolne.delete(e.id); };
    for (let n = 0; n < moje.length && wolne.size; n++) { let naj = null; for (const e of moje) if (wolne.has(e.id)) for (const m of obok(k, e.m)) { if (zaj.has(m)) continue; const o = ekipaNa(E, m); if (o && o.kto === s) continue; const wsp = moje.filter(x => x !== e && wolne.has(x.id) && obok(k, x.m).includes(m)), ob = o ? 1 : 0, kont = E.filter(x => x.kto !== s && x !== o && obok(k, x.m).includes(m)).length, trzeba = o ? 1 + (kont ? 1 : 0) : kont ? 1 : 0, sila = Math.min(wsp.length, trzeba); let w = wart(m) - (o && sila < 1 ? 5 : 0) - (trzeba - sila) * 1.2 + rnd() * 2.5; if (HURT.includes(e.m) && W.wl[e.m] === s && E.some(x => wrogi(x) && obok(k, x.m).includes(e.m))) w -= 3; if (!naj || w > naj.w) naj = { w, e, m, wsp: wsp.slice(0, sila), ob }; }
      if (!naj || naj.w < 1) break; daj(naj.e, { t: 'idz', d: naj.m }); zaj.add(naj.m); naj.wsp.forEach(x => daj(x, { t: 'wsp', d: naj.m })); }
    for (const e of moje) if (wolne.has(e.id)) { const z = moje.find(x => x !== e && !R[x.id] && obok(k, e.m).includes(x.m) && E.some(y => wrogi(y) && obok(k, y.m).includes(x.m))); if (z && !E.some(y => wrogi(y) && obok(k, y.m).includes(e.m))) R[e.id] = { t: 'wsp', d: z.m }; else { const cel = obok(k, e.m).filter(m => !ekipaNa(E, m) && !zaj.has(m) && wart(m) > -5).sort((a, b) => Math.max(...obok(k, b).map(wart)) - Math.max(...obok(k, a).map(wart)))[0]; if (cel && !HURT.includes(e.m) && rnd() < 0.6) { R[e.id] = { t: 'idz', d: cel }; zaj.add(cel); } else R[e.id] = { t: 'stoj' }; } }
    return R;
  }
  function planyWroga(k) { const W = k.g.wo; W.wrog = {}; SZEFOWIE.forEach(s => { Object.assign(W.wrog, planStrony(k, s, W, () => los(k))); }); W.rozk = {}; W.podsl = []; W.obl = null; W.wies = null; }
  const wWojnie = f => RUCH((k, ...a) => (k.g.tryb !== 'wojna' ? zle('To już się skończyło.') : f(k, k.g.wo, ...a)));
  const rozkaz = wWojnie((k, W, id, t, d) => { const e = W.ek.find(x => x.id === id && x.kto === 'ja'); if (!e) return zle('To nie twoja ekipa.'); if (t === 'stoj') { delete W.rozk[id]; return; } if (!['idz', 'wsp'].includes(t) || !obok(k, e.m).includes(d)) return zle('Tam nie prowadzi żadna droga.'); if (t === 'idz' && W.ek.some(x => x.kto === 'ja' && x.id !== id && W.rozk[x.id] && W.rozk[x.id].t === 'idz' && W.rozk[x.id].d === d)) return zle('Druga ekipa już tam jedzie. Może ją wesprzeć.'); W.rozk[id] = { t, d }; });
  const podsluch = wWojnie((k, W, s) => { if (!SZEF[s]) return zle('Kogo?'); if (W.podsl.includes(s)) return zle('Już słychać.'); const c = 2; if (W.kasa < c) return zle('Brakuje pieniędzy.'); W.kasa -= c; W.podsl.push(s); return { ok: true, tekst: `${SZEF[s].kartel}: plany na dziś są na mapie.` }; });
  const naslij = wWojnie((k, W, m) => { const e = ekipaNa(W.ek, m); if (!e || e.kto === 'ja') return zle('Tam nie ma kogo zatrzymać.'); if (W.obl) return zle('Policja ma dziś jeden radiowóz.'); if (W.cynk > 0) W.cynk--; else { if (W.kasa < 9) return zle('Brakuje pieniędzy.'); W.kasa -= 9; } W.obl = m; return { ok: true, tekst: `Policja zajmie się dziś ekipą w ${wM(m)}.` }; });
  const przekonaj = wWojnie((k, W, m) => { if (W.wies) return zle('Jedna miejscowość na noc.'); if (W.wl[m] === 'ja') return zle('Tu już są po naszej stronie.'); if (ekipaNa(W.ek, m)) return zle('Stoi tam ekipa.'); const wl = W.wl[m], soj = wl && W.nast[wl] === 'uklad' && !(wl in W.rozejm); if (wl && !soj) return zle('Tu rządzi wrogi kartel. Nikt nie otworzy drzwi.'); if (!wl && (HURT.includes(m) || GRANICE.includes(m))) return zle('Tego nie załatwi się boiskiem i pompą.'); if (!obok(k, m).some(x => W.wl[x] === 'ja')) return zle('To za daleko od naszych.'); const c = kosztPrzek(k, m); if (W.kasa < c) return zle('Brakuje pieniędzy.'); W.kasa -= c; W.wies = m; W.wl[m] = 'ja'; if (soj) W.kupione = (W.kupione || 0) + 1; if (!soj) symp(k, m, 1); return { ok: true, tekst: soj ? `${SZEF[wl].n} oddaje ${nazwa(m)} za gotówkę i jedno wspomnienie o kolacji.` : `${nazwa(m)} przechodzi na naszą stronę. Nikt nie strzelał.` }; });
  function kosztPrzek(k, m) { return k.g.wo.wl[m] ? (HURT.includes(m) || GRANICE.includes(m) ? 14 : 7) + (k.g.wo.kupione || 0) * 3 : (k.g.sym[m] || 0) >= 1 ? 3 : 7; }
  const moznaPrzek = (k, m) => { const W = k.g.wo, w = W.wl[m]; return !W.wies && w !== 'ja' && !ekipaNa(W.ek, m) && (w ? W.nast[w] === 'uklad' && !(w in W.rozejm) : !HURT.includes(m) && !GRANICE.includes(m)) && obok(k, m).some(x => W.wl[x] === 'ja'); };
  const rozejm = wWojnie((k, W, s) => { if (W.nast[s] === 'uklad') return zle('Z nimi jest spokój.'); if (W.hanba) return zle('Po ataku w dniu pogrzebu nikt nie odbiera.'); if (W.kasa < 12) return zle('Brakuje pieniędzy.'); W.kasa -= 12; W.nast[s] = 'uklad'; W.rozejm[s] = W.noc + 3; planyWrogaJednego(k, s); return { ok: true, tekst: `${SZEF[s].n}: trzy noce spokoju. Bez uścisku dłoni.` }; });
  function planyWrogaJednego(k, s) { const W = k.g.wo; Object.assign(W.wrog, planStrony(k, s, W, () => los(k))); }
  const werbuj = wWojnie((k, W, m) => { if (!HURT.includes(m) || W.wl[m] !== 'ja' || ekipaNa(W.ek, m)) return zle('Nowa ekipa zbiera się w wolnej, własnej hurtowni.'); if (W.ek.filter(e => e.kto === 'ja').length >= HURT.filter(h => W.wl[h] === 'ja').length + 1) return zle('Na więcej ekip trzeba więcej hurtowni.'); if (W.kasa < 8) return zle('Brakuje pieniędzy.'); if (W.nowaN === W.noc) return zle('Jedna nowa ekipa na noc.'); W.kasa -= 8; W.nowaN = W.noc; nowaEkipa(k, 'ja', m); return { ok: true, tekst: `Nowa ekipa w ${wM(m)}.` }; });
  function graj7(k) {
    const g = k.g, W = g.wo, R = Object.assign({}, W.wrog, W.rozk), byl = W.ek, X = rozstrzygnij(k, W.ek, R, W), log = []; const wPogrzeb = W.pogrzeb && W.pogrzeb.noc === W.noc ? W.pogrzeb.s : null;
    // atak na układ albo na pogrzeb
    for (const e of byl.filter(x => x.kto === 'ja')) { const q = W.rozk[e.id]; if (!q || q.t !== 'idz') continue; const o = ekipaNa(byl, q.d), w = o && o.kto !== 'ja' ? o.kto : W.wl[q.d] && W.wl[q.d] !== 'ja' ? W.wl[q.d] : null; if (!w) continue; if (w === wPogrzeb && !W.hanba) { W.hanba = 1; g.hist.hanba = 1; SZEFOWIE.forEach(s => { W.nast[s] = 'wrog'; }); log.push({ i: '⚫', t: `Atak w dniu pogrzebu. ${SZEF[w].n} nie zapomni, pozostali też. Wszystkie układy zerwane.`, zle: 1 }); } else if (W.nast[w] === 'uklad') { W.nast[w] = 'wrog'; delete W.rozejm[w]; g.hist.zdrady = (g.hist.zdrady || 0) + 1; log.push({ i: '✂️', t: `${SZEF[w].n} drze swoją serwetkę. Układ zerwany.`, zle: 1 }); } }
    for (const id of X.padly) { const e = byl.find(x => x.id === id); if (e.kto === 'ja') { W.straty++; const o = e.szef && osoba(k, e.szef); if (o) { if (e.szef !== 'mari' && szansa(k, 0.28)) { o.stan = 'zginal'; g.hist.zgineli.push(e.szef); W.kleps.push({ t: OSOBY[e.szef][0], r: OSOBY[e.szef][7], ja: 1, noc: W.noc }); g.ludzie.forEach(x => { x.lojal = Math.max(0, x.lojal - 1); }); log.push({ i: '✝', t: `${OSOBY[e.szef][0]} nie wraca z ${doM(e.m)}. Rodzina: ${OSOBY[e.szef][7]}.`, zle: 1 }); } else { o.stan = 'ranny'; o.do = W.noc + 3; g.hist.ranni++; log.push({ i: '🚑', t: `Ekipa z ${doM(e.m)} rozbita. ${imie(e.szef)} w szpitalu.`, zle: 1 }); } } else log.push({ i: '🚑', t: `Ekipa z ${doM(e.m)} rozbita.`, zle: 1 }); }
      else { const n = IMIONA_W[e.kto][(W.licz + W.noc + e.id.length + W.kleps.length) % 6]; g.hist.wojna++; W.kleps.push({ t: n, s: e.kto, noc: W.noc }); W.pogrzeb = { s: e.kto, noc: W.noc + 1 }; log.push({ i: '✝', t: `${SZEF[e.kto].kartel} traci ekipę w ${wM(e.m)}. Klepsydra: ${n}. Pogrzeb jutro.` }); } }
    for (const r of X.ruch) if (r.kto === 'ja' && !r.uc) log.push(r.ok ? { i: '➤', t: `${nazwa(r.z)} → ${nazwa(r.do)}` } : { i: '✕', t: `${nazwa(r.do)}: odbici, wracają do ${doM(r.z)}`, zle: 1 }); for (const id of X.wypch) { const e = byl.find(x => x.id === id); if (e.kto === 'ja' && !X.padly.includes(id)) log.push({ i: '↩', t: `${nazwa(e.m)} stracone, ekipa się wycofała.`, zle: 1 }); }
    W.ek = X.ek; W.wl = X.wl; W.ruchy = X.ruch; W.log = log; if (W.obl) W.log.push({ i: '🚓', t: `Radiowóz stał całą noc w ${wM(W.obl)}.` });
    for (const o of g.ludzie) if (o.stan === 'ranny' && o.do <= W.noc) o.stan = 'ok'; for (const e of W.ek) if (e.kto === 'ja' && (!e.szef || osoba(k, e.szef).stan !== 'ok')) { const zaj = W.ek.map(x => x.szef), n = wZespole(k).find(o => o.stan === 'ok' && !zaj.includes(o.id)); e.szef = n ? n.id : null; }
    for (const s in W.rozejm) if (W.rozejm[s] <= W.noc) { delete W.rozejm[s]; W.nast[s] = 'wrog'; W.log.push({ i: '⌛', t: `Rozejm z ${SZEF[s].kr} minął.` }); }
    const br = brakKorytarza(k, W.wl), pop = W.trzyma; if (br.n <= 1 && W.noc >= 3 && szansa(k, poz(k, 0.1, 0.4, 0.5, 0.6))) { const s = SZEFOWIE.find(x => W.nast[x] === 'uklad' && !(x in W.rozejm)); if (s) { W.nast[s] = 'wrog'; W.log.push({ i: '✂️', t: `${SZEF[s].n} liczy twoje miejsca na mapie i odsyła serwetkę z kolacji. Układ się skończył.`, zle: 1 }); } } W.trzyma = br.n === 0 ? W.trzyma + 1 : 0; if (br.n === 0) W.log.push({ i: '🛣️', t: `Droga z ${doM(br.tr[0])} do ${doM(br.tr[br.tr.length - 1])} jest nasza${W.trzyma >= W.ile3 ? '.' : `. Jeszcze ${noce(W.ile3 - W.trzyma)}.`}` }); else if (pop) W.log.push({ i: '🛣️', t: 'Droga znowu przecięta.', zle: 1 });
    if (W.trzyma >= W.ile3) { g.kasa = W.kasa; KG.wygrana(k, Math.max(1, KG.medalZaTempo(W.noc, W.limit) - (W.straty >= 3 ? 1 : 0)), `Jedna droga od ${nazwa(br.tr[0])} do ${doM(br.tr[br.tr.length - 1])}, ${noce(W.ile3)} bez cudzych świateł. Klepsydr na słupie: ${W.kleps.length}.`); return; }
    if (!W.ek.some(e => e.kto === 'ja')) { KG.porazka(k, 'Nie została żadna ekipa. Mapa wisi dalej, tylko nie ma kto po niej jeździć.'); return; } if (W.noc >= W.limit) { KG.porazka(k, `Minęło ${noce(W.noc)}. Droga na granicę nadal należy do kogoś innego.`); return; }
    // rano: pieniądze, nowe ekipy karteli
    W.kasa += 2 + HURT.filter(h => W.wl[h] === 'ja').length; for (const s of SZEFOWIE) { const c = HURT.filter(h => W.wl[h] === s), n = W.ek.filter(e => e.kto === s).length; if (W.noc % 2 === 0 && n < Math.min(c.length + (k.nr && poz(k, 0, 1, 1, 1)), 5)) { const m = c.find(h => !ekipaNa(W.ek, h)); if (m) nowaEkipa(k, s, m); } }
    W.noc++; g.noc = W.noc; const S = { 3: ['Ciotka Remedios', 'Kwiaciarka mówi, że nigdy nie miała tylu zamówień. Płakała przy tym.'], 5: ['Marisol', 'Lula śpi u sąsiadki. Mówi, że u nas za dużo butów w przedpokoju.'], 7: ['Nieznany', 'Mój brat też miał furgonetkę.'], 9: ['Marisol', 'Zatrzymajmy się przy jakiejś liczbie. Obojętne jakiej.'] }[W.noc]; if (S) sms(k, S[0], S[1]); planyWroga(k);
  }
  const wykonaj = wWojnie(k => { graj7(k); });
  const celeWojny = k => { const W = k.g.wo, b = brakKorytarza(k, W.wl); return [{ t: 'Własna droga: port – granica', jest: 0, cel: 1, tekst: b.n ? `brakuje ${b.n} ${odmiana(b.n, 'miejsca', 'miejsc', 'miejsc')}` : 'cała nasza', ok: b.n === 0, p: Math.max(0, 1 - b.n / 6) }, { t: 'Utrzymana przez noce', jest: W.trzyma, cel: W.ile3, ok: W.trzyma >= W.ile3 }, { t: 'Noc', jest: W.noc, cel: W.limit, tekst: `${W.noc} z ${W.limit}`, ok: false, p: W.noc / W.limit, zle: W.limit - W.noc < 2 }]; };
  function botWojna(k) {
    const g = k.g, W = g.wo; let x = 777 + W.noc * 31; const rnd = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
    const wrogow = SZEFOWIE.filter(s => W.nast[s] === 'wrog'); if (W.kasa > 24 && wrogow.length === 3 && !W.hanba) rozejm(k, 'ocho'); const h = HURT.find(m => W.wl[m] === 'ja' && !ekipaNa(W.ek, m)); if (h && W.kasa >= 8) werbuj(k, h);
    const kor = () => brakKorytarza(k, W.wl); let tr = kor().tr; const w = tr.find(m => moznaPrzek(k, m)); if (w && W.kasa >= kosztPrzek(k, w) + 2) przekonaj(k, w); tr = kor().tr;
    const prz = tr.map(m => ekipaNa(W.ek, m)).find(e => e && e.kto !== 'ja' && obok(k, e.m).some(m => { const q = ekipaNa(W.ek, m); return q && q.kto === 'ja'; })); if (prz && (W.cynk || W.kasa >= 11)) naslij(k, prz.m); if (W.kasa >= 6) { const s = SZEFOWIE.slice().sort((a, b) => W.ek.filter(e => e.kto === b && obok(k, e.m).some(m => W.wl[m] === 'ja')).length - W.ek.filter(e => e.kto === a && obok(k, e.m).some(m => W.wl[m] === 'ja')).length)[0]; podsluch(k, s); }
    const pr = []; for (let i = 0; i < 3; i++) { const R = {}; for (const s of SZEFOWIE) Object.assign(R, W.podsl.includes(s) ? Object.fromEntries(W.ek.filter(e => e.kto === s).map(e => [e.id, W.wrog[e.id]])) : planStrony(k, s, W, rnd)); pr.push(R); } const moje = W.ek.filter(e => e.kto === 'ja');
    const oc = R => { let s = 0; for (const p of pr) { const X = rozstrzygnij(k, W.ek, Object.assign({}, p, R), W), b = brakKorytarza(k, X.wl), n = X.ek.filter(e => e.kto === 'ja'); s += -b.n * 6 + (b.n === 0 ? 12 + W.trzyma * 8 : 0) + n.length * 5 + HURT.filter(q => X.wl[q] === 'ja').length * 2.2; for (const e of n) if (b.tr.includes(e.m)) s += 1; else s -= 0.12 * Math.min(...b.tr.map(m => (obok(k, e.m).includes(m) ? 1 : 3))); if (W.pogrzeb && W.pogrzeb.noc === W.noc) for (const e of moje) { const q = R[e.id]; if (q && q.t === 'idz') { const o = ekipaNa(W.ek, q.d); if ((o && o.kto === W.pogrzeb.s) || W.wl[q.d] === W.pogrzeb.s) s -= 12; } } for (const e of moje) { const q = R[e.id]; if (q && q.t === 'idz') { const o = ekipaNa(W.ek, q.d), t = o ? o.kto : W.wl[q.d]; if (t && t !== 'ja' && W.nast[t] === 'uklad') s -= Math.max(0, 7 - 9 * W.noc / W.limit); } } } return s; };
    const op = {}; moje.forEach(e => { op[e.id] = [null, ...obok(k, e.m).flatMap(m => [{ t: 'idz', d: m }, { t: 'wsp', d: m }])]; }); let naj = {}, nO = oc(naj); for (let q = 0; q < 3; q++) { let R = q ? Object.assign({}, planStrony(k, 'ja', W, rnd)) : {}, o = oc(R); for (let i = 0; i < 100; i++) { const N = Object.assign({}, R), ile = rnd() < 0.45 ? 2 : 1; for (let j = 0; j < ile; j++) { const e = moje[Math.floor(rnd() * moje.length)], z = op[e.id][Math.floor(rnd() * op[e.id].length)]; if (z) N[e.id] = z; else delete N[e.id]; } const v = oc(N); if (v >= o) { R = N; o = v; } } if (o > nO) { nO = o; naj = R; } }
    for (const id in naj) if (naj[id].t !== 'stoj') rozkaz(k, id, naj[id].t, naj[id].d); wykonaj(k);
  }

  // ---- Rozdział 8: ostatni transport – jedna noc godzina po godzinie -----------------------------------------------------------------------------------------------------------------------------------------------
  // trzy drogi do końca: towar za granicę (król), ludzie na statek przy latarni (znik), zeszyt i świadkowie do sądu (zeszyt)
  const DROGA_K = { krol: ['Ostatni ładunek', 'towar za granicę', '📦'], znik: ['Statek przed świtem', 'ludzie do Punta Faro', '⛴️'], zeszyt: ['Zeszyt z kopertami', 'zeszyt i świadkowie do sądu w Veranópolis', '📒'] };
  const RUCH8 = { furgon: 2, moto: 3, ciez: 1, taxi: 3, kara: 2, lody: 2, mul: 1, lodz: 2 };
  const LOWCA = { pies: ['Radiowóz', '🚓', 'jedzie do najbliższego widocznego pojazdu'], smig: ['Śmigłowiec', '🚁', 'co ruch oświetla kolejne miejsce'], straz: ['Straż miejska', '👮', 'chodzi między sądem a przedmieściem'], ludzie: ['Ludzie kartelu', '🕶️', 'szukają tylko towaru i zeszytu'] };
  const LAD = new WeakMap(); function drogi8(k, m) { let s = LAD.get(k.g.dr); if (!s) { s = {}; for (const e in k.g.dr) { const { a, b, r } = k.g.dr[e]; (s[a] = s[a] || []).push({ e, do: b, r }); (s[b] = s[b] || []).push({ e, do: a, r }); } LAD.set(k.g.dr, s); } return s[m] || []; }
  const OK8 = { a: 'asf', s: 'szu', t: 'sci' };
  const przejedzie = (typ, r) => !!AUTA[typ].v[r];
  // odległość w liczbie dróg lądowych (tak widzą i jeżdżą łapacze); zamknięte drogi obowiązują tylko graczy
  const D8 = new WeakMap(); function odl(k, a, b) { let P = D8.get(k.g.dr); if (!P) { P = {}; D8.set(k.g.dr, P); } if (!P[a]) { const T = { [a]: 0 }, q = [a]; while (q.length) { const u = q.shift(); for (const s of drogi8(k, u)) if (OK8[s.r] && s.r !== 't' && T[s.do] === undefined) { T[s.do] = T[u] + 1; q.push(s.do); } } P[a] = T; } return P[a][b] === undefined ? 99 : P[a][b]; }
  function poczatekFinalu(k) {
    const g = k.g; g.tryb = 'final'; g.akt = Object.keys(M); g.noc = 1; const miejsca = tasuj(k, ['tel', 'cru', 'bur', 'mol', 'cam', 'poz', 'sol', 'hor', 'kla', 'min', 'tre', 'rio', 'val']), ok = wZespole(k).filter(o => o.stan !== 'zginal'); ok.forEach(o => { o.stan = 'ok'; });
    const F = g.fi = { tura: 1, max: lv(k, L.r8.tury), auta: [], lowcy: [], osoby: [], skrz: {}, celSkrz: lv(k, L.r8.skrz), celLudzi: lv(k, L.r8.ludzi), zeszyt: 'rit', zeszytSad: 0, skrzGr: 0, statek: [], sad: [], zamk: [], zamkNast: [], glosno: null, swiatlo: null, przepustki: 0, cynk: g.hist.kret && g.hist.kret.los === 'dzwoni' ? 2 : 0, falsz: null, log: [], ruchy: [], licz: 0, zrobione: [], posilki: lv(k, L.r8.posilki).slice() };
    F.przepustki = Math.min(3, (g.hist.koperty >= 4 ? 1 : 0) + (g.hist.koperty >= 9 ? 1 : 0) + (k.poz === 'latwy' ? 1 : 0)); const typy = g.auta.map(a => a.typ).filter(t => t !== 'mul' && t !== 'lodz'), wyb = []; if (typy.includes('ciez')) wyb.push('ciez'); else wyb.push('ciez'); wyb.push('furgon'); const szyb = ['taxi', 'moto', 'kara', 'lody'].filter(t => typy.includes(t)); wyb.push(szyb[0] || 'taxi'); if (szyb[1]) wyb.push(szyb[1]); else wyb.push('moto');
    const kier = ['mari'].concat(ok.filter(o => o.id !== 'mari' && o.lojal > 3).sort((a, b) => b.noga + b.spokoj - a.noga - a.spokoj || (a.id < b.id ? -1 : 1)).map(o => o.id)); const st = ['rit', 'rit', miejsca[11], miejsca[12]]; wyb.forEach((t, i) => { const os = kier[i] || null; F.auta.push({ id: 'v' + i, typ: t, kier: os, kto: os ? imie(os) : ['', 'Sąsiad Pepe', 'Kelner Fabio', 'Listonosz'][i], m: st[i], ludzie: [], skrz: 0, zeszyt: 0, stan: 'jest', ruch: 0 }); });
    const dod = (n, m, x) => F.osoby.push(Object.assign({ id: 'o' + F.osoby.length, n, m, stan: 'czeka' }, x)); let i = 0; dod('Lula', 'rit', { d: 1 }); dod('Ciotka Remedios', miejsca[i++], {}); kier.slice(wyb.length).slice(0, 3).forEach(id => dod(OSOBY[id][0], miejsca[i++], { os: id })); while (F.osoby.length < 5) dod(['Ofelia z okna', 'Listonosz Eusebio', 'Tito'][F.osoby.length - 2] || 'Sąsiadka Pilar', miejsca[i++], {});
    const sw = g.gliny ? g.gliny.filter(o => o.brane || o.staly).map(o => o.kto) : []; dod(sw[0] || 'Dyżurny Tobías', wybierz(k, ['tel', 'cru', 'mol']), { sw: 1 }); dod('Rosalba z baru', wybierz(k, ['cam', 'min', 'hor']), { sw: 1 });
    const poza = wZespole(k).filter(o => o.id !== 'mari' && o.lojal <= 3).map(o => o.id); F.nieodebrali = poza; F.skrz = { [wybierz(k, ['cru', 'tel', 'rit'])]: Math.ceil(F.celSkrz * 0.45), [wybierz(k, ['cam', 'hor', 'mol'])]: Math.ceil(F.celSkrz * 0.45), [wybierz(k, ['ver', 'chi', 'sal'])]: Math.ceil(F.celSkrz * 0.3) };
    const ile = lv(k, L.r8.lowcy), baza = tasuj(k, ['sto', 'chi', 'adu', 'pie', 'tre', 'sal', 'olv', 'val']); for (let q = 0; q < ile; q++) nowyLowca(k, 'pies', baza[q]); nowyLowca(k, 'straz', 'sto'); F.lowcy[F.lowcy.length - 1].trasa = ['sto', 'sto', drogi8(k, 'sto').filter(s => s.r === 'a' && s.do !== 'rit')[0].do]; nowyLowca(k, 'smig', 'est'); F.lowcy[F.lowcy.length - 1].trasa = tasuj(k, ['cru', 'min', 'tel', 'cam', 'poz', 'rio', 'mol', 'pie', 'bur', 'val']); F.lowcy[F.lowcy.length - 1].m = F.lowcy[F.lowcy.length - 1].trasa[0];
    const wrog = SZEFOWIE.filter(s => !(g.wo ? g.wo.nast[s] === 'uklad' : g.hist.uklad.includes(s))); F.wrogowie = wrog; if (wrog.length >= 2) { nowyLowca(k, 'ludzie', baza[ile]); F.lowcy[F.lowcy.length - 1].kr = wrog[0]; } F.zamk = losZamkniete(k); F.zamkNast = losZamkniete(k); F.auta.forEach(a => { a.ruch = RUCH8[a.typ]; });
    sms(k, 'Dyspozytornia', 'Dziś pracują wszyscy. Kto chce odpocząć, niech odpoczywa od jutra.'); sms(k, 'Marisol', 'Jedna noc. Potem albo śniadanie, albo widzenie. Lula wybrała plecak z rekinem.');
  }
  const nowyLowca = (k, typ, m) => { const F = k.g.fi; F.lowcy.push({ id: 'l' + (++F.licz), typ, m, dom: m, i: 0, stoi: 0 }); };
  function losZamkniete(k) { const w = [], E = tasuj(k, Object.keys(k.g.dr).filter(e => 'as'.includes(k.g.dr[e].r) && !['far', 'pal'].includes(k.g.dr[e].a) && !['far', 'pal'].includes(k.g.dr[e].b))); for (const e of E) { if (w.length >= poz(k, 2, 3, 4, 4)) break; const { a, b } = k.g.dr[e]; if (['paso', 'est', 'rit'].some(m => m === a || m === b)) continue; if (w.some(x => [k.g.dr[x].a, k.g.dr[x].b].some(m => m === a || m === b))) continue; w.push(e); } return w; }
  const auto8 = (k, id) => k.g.fi.auta.find(a => a.id === id), zajete8 = a => a.ludzie.length + a.skrz, poj8 = a => AUTA[a.typ].poj, puste8 = a => !a.ludzie.length && !a.skrz && !a.zeszyt;
  // dokąd pojazd może dojechać w tej godzinie: { miejsce: { koszt, z } }; asfalt i ścieżka 1 punkt, szuter 2 (kończy ruch, gdy brakuje)
  function zasieg(k, a) {
    const F = k.g.fi, T = { [a.m]: { c: 0, z: null } }, q = [a.m], lap = m => F.lowcy.some(l => l.m === m && l.typ !== 'smig' && !(l.stoi > 0)); while (q.length) { q.sort((x, y) => T[x].c - T[y].c); const u = q.shift(); if (u !== a.m && lap(u)) continue; for (const s of drogi8(k, u)) { if (!przejedzie(a.typ, s.r) || F.zamk.includes(s.e)) continue; const zost = a.ruch - T[u].c; if (zost <= 0) continue; const c = T[u].c + (s.r === 's' ? Math.min(zost, 2) : 1); if (T[s.do] === undefined || c < T[s.do].c) { T[s.do] = { c, z: u }; q.push(s.do); } } } delete T[a.m]; return T;
  }
  const wFinale = f => RUCH((k, ...a) => (k.g.tryb !== 'final' ? zle('Ta noc już minęła.') : f(k, k.g.fi, ...a)));
  const wezApp = wFinale((k, F, v, co, ile) => {   // załadunek i wyładunek w miejscu postoju: co = id osoby, 'skrz' albo 'zeszyt'
    const a = auto8(k, v); if (!a || a.stan !== 'jest') return zle('Ten pojazd dziś już nie jedzie.'); if (co === 'zeszyt') { if (a.zeszyt) { a.zeszyt = 0; F.zeszyt = a.m; return; } if (F.zeszyt !== a.m) return zle('Zeszytu tu nie ma.'); a.zeszyt = 1; a.spr = 0; F.zeszyt = null; return; }
    if (co === 'skrz') { const jest = F.skrz[a.m] || 0, n = ogr(Math.round(ile), -a.skrz, Math.min(jest, poj8(a) - zajete8(a))); if (!n) return zle(ile > 0 ? (jest ? 'Brak miejsca.' : 'Nie ma tu skrzynek.') : 'Nie ma czego wyładować.'); a.skrz += n; if (n > 0) a.spr = 0; F.skrz[a.m] = jest - n; if (!F.skrz[a.m]) delete F.skrz[a.m]; return; }
    const o = F.osoby.find(x => x.id === co); if (!o) return zle('Kto to?'); if (o.stan === 'jedzie' && a.ludzie.includes(o.id)) { a.ludzie = a.ludzie.filter(x => x !== o.id); o.stan = 'czeka'; o.m = a.m; return; } if (o.stan !== 'czeka' || o.m !== a.m) return zle('Tej osoby tu nie ma.'); if (zajete8(a) >= poj8(a)) return zle('Brak miejsca.'); a.ludzie.push(o.id); a.spr = 0; o.stan = 'jedzie';
  });
  const statekCzeka = F => F.tura >= 5 && F.tura <= F.max - 1, sadOtwarty = F => F.tura >= 5;
  function cel8(k, a) {   // co się dzieje po dojechaniu na miejsce
    const F = k.g.fi, W = []; if (GRANICE.includes(a.m) && a.skrz) { F.skrzGr += a.skrz; W.push({ i: '📦', t: `${skrzynek(a.skrz)} za granicą.` }); a.skrz = 0; }
    if (a.m === 'far' && a.ludzie.length && statekCzeka(F)) { a.ludzie.forEach(id => { const o = F.osoby.find(x => x.id === id); o.stan = 'statek'; F.statek.push(id); }); W.push({ i: '⛴️', t: `Na statku: ${a.ludzie.map(id => F.osoby.find(x => x.id === id).n).join(', ')}.` }); a.ludzie = []; }
    if (a.m === 'sto' && sadOtwarty(F)) { const sw = a.ludzie.filter(id => F.osoby.find(x => x.id === id).sw); if (sw.length) { sw.forEach(id => { F.osoby.find(x => x.id === id).stan = 'sad'; F.sad.push(id); }); a.ludzie = a.ludzie.filter(id => !sw.includes(id)); W.push({ i: '⚖️', t: `W sądzie: ${sw.map(id => F.osoby.find(x => x.id === id).n).join(', ')}.` }); } if (a.zeszyt) { a.zeszyt = 0; F.zeszytSad = 1; W.push({ i: '📒', t: 'Zeszyt leży na biurku inspektor Kessler.' }); } }
    F.zrobione = Object.keys(DROGA_K).filter(d => zrobiona(k, d)); return W;
  }
  const zrobiona = (k, d) => { const F = k.g.fi; return d === 'krol' ? F.skrzGr >= F.celSkrz : d === 'znik' ? F.statek.length >= F.celLudzi : !!F.zeszytSad && F.sad.length >= 2; };
  const jedz8 = wFinale((k, F, v, m) => { const a = auto8(k, v); if (!a || a.stan !== 'jest') return zle('Ten pojazd dziś już nie jedzie.'); const Z = zasieg(k, a), x = Z[m]; if (!x) return zle('Tam w tym ruchu nie dojedzie.'); if (F.lowcy.some(l => l.m === m && l.typ !== 'smig' && !(l.stoi > 0))) return zle('Tam stoją światła.'); const tr = [m]; while (Z[tr[0]] && Z[tr[0]].z) tr.unshift(Z[tr[0]].z); a.ruch -= x.c; F.ruchy.push({ v, tr, t: F.tura }); a.m = m; const W = cel8(k, a); F.log.push(...W); return { ok: true, trasa: tr, wiesci: W }; });
  const zatrab = wFinale((k, F, v) => { const a = auto8(k, v); if (!a || a.stan !== 'jest') return zle('Ten pojazd dziś już nie jedzie.'); F.glosno = F.glosno === v ? null : v; return { ok: true, wl: F.glosno === v }; });
  const cynk8 = wFinale((k, F, m) => { if (!F.cynk) return zle('Nikt już nie dzwoni na komendę.'); if (F.falsz) return zle('Jedna bajka na raz.'); F.cynk--; F.falsz = { m, doT: F.tura + 1 }; return { ok: true, tekst: `Radiowozy bez celu jadą do ${doM(m)}.` }; });
  const ukryty = (k, a) => !!(k.g.kryj[a.m]) && a.ruch === RUCH8[a.typ];   // stoi całą godzinę w kryjówce
  // dokąd pojedzie łapacz przy obecnym ustawieniu (jawna zasada, pokazywana strzałką)
  function zamiar(k, l) {
    const F = k.g.fi; if (l.stoi > 0) return l.m; if (l.typ === 'smig') return l.trasa[(l.i + 1) % l.trasa.length]; if (l.typ === 'straz') return l.trasa[(l.i + 1) % l.trasa.length];
    const smig = F.lowcy.find(x => x.typ === 'smig'), sw = m => smig && (smig.m === m || odl(k, smig.m, m) <= 1); let cel = null, naj = 99; for (const a of F.auta) { if (a.stan !== 'jest' || ukryty(k, a) || a.m === 'far' || (a.spr && puste8(a) && F.glosno !== a.id)) continue; if (l.typ === 'ludzie' && !a.skrz && !a.zeszyt) continue; const d = odl(k, l.m, a.m), gl = F.glosno === a.id; if (!(d <= 2 || (gl && d <= 4) || sw(a.m))) continue; const w = d - (gl ? 3 : 0) - (puste8(a) ? 0 : 0.5); if (w < naj) { naj = w; cel = a.m; } }
    if (!cel) cel = F.falsz && F.falsz.doT >= F.tura && l.typ === 'pies' ? F.falsz.m : l.dom; if (cel === l.m) return l.m; const n = drogi8(k, l.m).filter(s => s.r === 'a' || s.r === 's').map(s => [s.do, odl(k, s.do, cel)]).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1))[0]; return n && n[1] < odl(k, l.m, cel) ? n[0] : l.m;
  }
  function zlap(k, a, l) {
    const F = k.g.fi, L_ = LOWCA[l.typ][0]; if (puste8(a)) { l.stoi = 1; if (a.spr) { a.stan = 'odholowany'; F.log.push({ i: '🪝', t: `${nazwa(a.m)}: trąbienie po raz drugi. ${AUTA[a.typ].n} jedzie na lawecie, ${a.kto} idzie pieszo.`, zle: 1 }); } else { a.kara = 1; a.spr = 1; F.log.push({ i: '🔦', t: `${L_} sprawdza puste auto w ${wM(a.m)}. ${a.kto} pokazuje zapas i gaśnicę. Wszyscy tracą ruch.` }); } return; }
    if (l.typ === 'ludzie') { const n = a.skrz; a.skrz = 0; if (a.zeszyt) { a.zeszyt = 0; F.zeszyt = 'spalony'; } l.stoi = 2; a.kara = 1; k.g.hist.strac += n; F.log.push({ i: '🕶️', t: `Ludzie kartelu w ${wM(a.m)}: ${n ? `zabierają ${skrzynek(n)}` : 'palą zeszyt na masce'}. Auto oddają.`, zle: 1 }); return; }
    if (F.przepustki > 0) { F.przepustki--; l.stoi = 1; F.log.push({ i: '✉️', t: `${nazwa(a.m)}: znajoma twarz z posterunku. Dawna koperta wystarczyła.` }); return; }
    a.stan = 'wpadl'; a.ludzie.forEach(id => { F.osoby.find(x => x.id === id).stan = 'areszt'; }); if (a.zeszyt) { a.zeszyt = 0; F.zeszyt = 'spalony'; } k.g.hist.areszt++; k.g.hist.strac += a.skrz; F.log.push({ i: '🚓', t: `${AUTA[a.typ].n} zatrzymana w ${wM(a.m)}. ${[a.kto].concat(a.ludzie.map(id => F.osoby.find(x => x.id === id).n)).join(', ')}: kajdanki.`.replace('Karawan zatrzymana', 'Karawan zatrzymany').replace('Motocykl zatrzymana', 'Motocykl zatrzymany'), zle: 1 }); a.wiozl = { l: a.ludzie.slice(), s: a.skrz }; a.ludzie = []; a.skrz = 0; l.stoi = 1; F.wpadki = (F.wpadki || 0) + 1;
  }
  function turaLowcow(k) {
    const F = k.g.fi, zam = F.lowcy.map(l => [l, zamiar(k, l)]); F.ruchyL = []; for (const [l, m] of zam) { if (l.stoi > 0) { l.stoi--; continue; } if (l.trasa) l.i = (l.i + 1) % l.trasa.length; if (m !== l.m) F.ruchyL.push({ id: l.id, z: l.m, do: m }); l.m = m; if (l.typ === 'smig') continue; for (const a of F.auta) if (a.stan === 'jest' && a.m === m && !ukryty(k, a) && !(a.spr && puste8(a) && F.glosno !== a.id) && !(l.typ === 'ludzie' && !a.skrz && !a.zeszyt) && !(l.stoi > 0)) zlap(k, a, l); }
  }
  const godzina = wFinale((k, F) => {
    F.log = []; F.log.length = 0; turaLowcow(k); F.zrobione = Object.keys(DROGA_K).filter(d => zrobiona(k, d)); F.tura++; F.glosno = null; if (F.falsz && F.falsz.doT < F.tura) F.falsz = null; if ((F.tura - 1) % 3 === 0) { F.zamk = F.zamkNast; F.zamkNast = losZamkniete(k); F.log.push({ i: '🚧', t: 'Policja przestawia blokady dróg.' }); }
    if (F.posilki[0] === F.tura) { F.posilki.shift(); const m = wybierz(k, ['sto', 'chi', 'adu', 'tre', 'pie']); nowyLowca(k, 'pies', m); F.log.push({ i: '📻', t: `Dodatkowy radiowóz wyjeżdża z ${doM(m)}.`, zle: 1 }); }
    for (const a of F.auta) { a.ruch = a.kara ? 0 : RUCH8[a.typ]; a.kara = 0; } F.ruchy = []; if (F.tura === 5) { F.log.push({ i: '⛴️', t: 'Statek stoi przy latarni. W sądzie pali się jedno okno.' }); for (const a of F.auta) if (a.stan === 'jest') F.log.push(...cel8(k, a)); } if (F.tura > F.max) { F.tura = F.max; koniecFinalu(k); } else if (!F.auta.some(a => a.stan === 'jest')) koniecFinalu(k);
  });
  const zakoncz = wFinale((k, F, d) => { if (!zrobiona(k, d)) return zle('Do tego jeszcze czegoś brakuje.'); F.wybor = d; koniecFinalu(k); });
  function koniecFinalu(k) {
    const g = k.g, F = g.fi, z = Object.keys(DROGA_K).filter(d => zrobiona(k, d)), d = F.wybor || z[0]; F.koniec = d || null; const bezp = F.osoby.filter(o => o.stan !== 'areszt').length, wsz = F.osoby.length; g.hist.final = { d: d || null, z, statek: F.statek.map(id => F.osoby.find(o => o.id === id).n), sad: F.sad.length, areszt: F.osoby.filter(o => o.stan === 'areszt').map(o => o.n), wpadki: F.wpadki || 0, skrz: F.skrzGr };
    if (!d) { KG.porazka(k, `Świt. Za granicą ${skrzynek(F.skrzGr)}, na statku ${F.statek.length} ${odmiana(F.statek.length, 'osoba', 'osoby', 'osób')}, w sądzie ${F.zeszytSad ? 'zeszyt bez świadków' : 'cisza'}. Żadna z dróg nie była dokończona.`); return; }
    KG.wygrana(k, 1 + (bezp === wsz && !F.wpadki ? 1 : 0) + (z.length > 1 || (F.max - F.tura >= 4 && !F.wpadki) || F.statek.length + F.sad.length >= wsz - 1 ? 1 : 0), { krol: `${skrzynek(F.skrzGr)} za granicą przed świtem. Na mapie nie ma już cudzych dróg.`, znik: `Statek odpływa bez świateł. Na pokładzie ${F.statek.length} ${odmiana(F.statek.length, 'osoba', 'osoby', 'osób')}, na brzegu kluczyki.`, zeszyt: 'Inspektor Kessler czyta zeszyt do rana. O siódmej prosi o drugi długopis.' }[d]);
  }
  const celeFinalu = k => { const F = k.g.fi, w = F.zeszytSad ? 1 : 0; return [{ t: '📦 Skrzynki za granicą', jest: F.skrzGr, cel: F.celSkrz, ok: zrobiona(k, 'krol') }, { t: '⛴️ Ludzie na statku', jest: F.statek.length, cel: F.celLudzi, ok: zrobiona(k, 'znik') }, { t: '📒 Zeszyt i dwoje świadków w sądzie', jest: w + Math.min(2, F.sad.length), cel: 3, ok: zrobiona(k, 'zeszyt') }, { t: 'Ruch', jest: F.tura, cel: F.max, tekst: `${F.tura} z ${F.max}`, ok: false, p: F.tura / F.max, zle: F.max - F.tura < 2 }]; };
  // ---- Bot: finał – wybiera drogę i przesuwa pojazdy, sprawdzając, dokąd ruszą łapacze ------------------------------------------------------------------------------------------------
  function trasa8(k, a, m) { const T = { [a.m]: 0 }, zam = new Set(); for (;;) { let u = null; for (const x in T) if (!zam.has(x) && (u === null || T[x] < T[u])) u = x; if (u === null) return 99; if (u === m) return T[u] / RUCH8[a.typ]; zam.add(u); for (const s of drogi8(k, u)) { if (!przejedzie(a.typ, s.r)) continue; const c = T[u] + (s.r === 's' ? 1.7 : 1) + (k.g.fi.zamk.includes(s.e) ? 1.5 : 0); if (T[s.do] === undefined || c < T[s.do]) T[s.do] = c; } } }
  // próbuje kilku sposobów (ostrożnie–odważnie), każdy rozgrywa w pamięci na trzy ruchy naprzód i wybiera najlepszy; losowe zdarzenia zgaduje, nie podgląda
  function botFinal(k) {
    const F = k.g.fi; if (!F.plan) F.plan = KG.zWag(k, [['krol', 3], ['znik', 3], ['zeszyt', 3]]); let naj = null;
    for (let i = 0; i < 12; i++) { const par = { g: [1, 0.55, 0.25, 0.1][i % 4], sz: Math.floor(i / 4) * 1.1, z: 91 + i * 17 }, k2 = Object.assign({}, k, { los: 4242 + i % 2 * 77 + F.tura * 1000, wynik: null, g: Object.assign({}, k.g, { fi: JSON.parse(JSON.stringify(F)), hist: JSON.parse(JSON.stringify(k.g.hist)), kasa: k.g.kasa }) }); turaBot(k2, par); for (let j = 0; j < 2 && !k2.wynik; j++) turaBot(k2, { g: 0.55, sz: 0, z: 5 }); const w = ocenaBot(k2); if (!naj || w > naj.w + 1e-9) naj = { w, par }; } turaBot(k, naj.par);
  }
  function ocenaBot(k) { const F = k.g.fi, pl = F.plan; if (k.wynik) return k.wynik.wygrana ? 500 - F.tura * 5 + k.wynik.medal * 12 : -300; let s = 0; const jest = F.auta.filter(a => a.stan === 'jest'), dok = (a, l) => Math.min(...l.map(m => trasa8(k, a, m))); s -= (F.auta.length - jest.length) * 9; if (pl === 'krol') { s += F.skrzGr * 6; for (const a of jest) s += a.skrz * (3.6 - Math.min(3, dok(a, GRANICE) * 0.7)); for (const m in F.skrz) { const b = jest.filter(a => poj8(a) > 2 && zajete8(a) < poj8(a)).map(a => trasa8(k, a, m)); s += F.skrz[m] * (b.length ? 1 - Math.min(1, Math.min(...b) * 0.25) : 0); } }
    else { for (const o of F.osoby) { if (pl === 'zeszyt' && !o.sw) { if (o.stan === 'areszt') s -= 6; continue; } if (o.stan === 'areszt') s -= pl === 'zeszyt' ? 70 : 16; else if (o.stan === 'statek' || o.stan === 'sad') s += 24; else if (o.stan === 'jedzie') { const a = F.auta.find(x => x.ludzie.includes(o.id)); s += 17 - Math.min(9, trasa8(k, a, pl === 'znik' ? 'far' : 'sto') * 1.8); } else { const b = jest.filter(a => zajete8(a) < poj8(a)).map(a => trasa8(k, a, o.m)); s += b.length ? 6 - Math.min(6, Math.min(...b) * 1.4) : -5; } } if (pl === 'zeszyt') { if (F.zeszytSad) s += 40; else if (F.zeszyt === 'spalony') s -= 90; else { const a = jest.find(x => x.zeszyt); s += a ? 14 - Math.min(9, trasa8(k, a, 'sto') * 2) : 0; } } } return s; }
  function turaBot(k, par) {
    const g = k.g, F = g.fi; let x_ = par.z; const rnd = () => { x_ = (x_ * 16807) % 2147483647; return x_ / 2147483647; }; let pl = F.plan; if (zrobiona(k, pl)) { zakoncz(k, pl); return; }
    const stracone = d => (d === 'zeszyt' ? F.zeszyt === 'spalony' || F.osoby.filter(o => o.sw && o.stan !== 'areszt').length < 2 : d === 'krol' ? F.skrzGr + F.auta.reduce((s, a) => s + a.skrz, 0) + Object.values(F.skrz).reduce((x, y) => x + y, 0) < F.celSkrz : F.osoby.filter(o => o.stan !== 'areszt' && o.stan !== 'sad').length < F.celLudzi); if (stracone(pl)) { const n = ['krol', 'zeszyt', 'znik'].find(d => !stracone(d)); if (n) pl = F.plan = n; }
    const chce = o => o.stan === 'czeka' && (pl === 'znik' || (pl === 'zeszyt' && o.sw)), jest = F.auta.filter(a => a.stan === 'jest'); const PR = {}, ob = {}; jest.forEach(a => { ob[a.id] = zajete8(a); PR[a.id] = []; });
    // kto po kogo jedzie: najbliższy pojazd z miejscem
    if (pl !== 'krol') { const L_ = F.osoby.filter(chce).map(o => [o.m, o.id]); if (pl === 'zeszyt' && F.zeszyt && F.zeszyt !== 'spalony' && !F.zeszytSad) L_.push([F.zeszyt, 'zeszyt']); while (L_.length) { let n = null; for (const x of L_) for (const a of jest) { if (ob[a.id] >= poj8(a)) continue; const w = trasa8(k, a, x[0]) + PR[a.id].length * 0.9 + (PR[a.id].includes(x[0]) ? -1 : 0) + (a.typ === 'ciez' ? 0.8 : 0); if (!n || w < n.w) n = { w, a, x }; } if (!n) break; PR[n.a.id].push(n.x[0]); ob[n.a.id]++; L_.splice(L_.indexOf(n.x), 1); } }
    else { const st = Object.assign({}, F.skrz); let brak = F.celSkrz - F.skrzGr - jest.reduce((s, a) => s + a.skrz, 0); while (brak > 0 && Object.keys(st).length) { let n = null; for (const m in st) for (const a of jest) { const wol = poj8(a) - ob[a.id]; if (wol < 1) continue; const w = trasa8(k, a, m) + PR[a.id].length - Math.min(wol, st[m], brak) * 0.35; if (!n || w < n.w) n = { w, a, m, il: Math.min(wol, st[m]) }; } if (!n) break; PR[n.a.id].push(n.m); ob[n.a.id] += n.il; brak -= n.il; st[n.m] -= n.il; if (!st[n.m]) delete st[n.m]; } }
    const kon = a => (pl === 'krol' ? (a.skrz ? GRANICE : []) : pl === 'znik' ? (a.ludzie.length ? ['far'] : []) : a.zeszyt || a.ludzie.length ? ['sto'] : []), cele = a => { const p = PR[a.id], z = kon(a), pilne = z.length && F.max - F.tura <= Math.min(...z.map(m => trasa8(k, a, m))) + 2; return p.length && !pilne ? p.map(m => [m, 0]) : z.map(m => [m, 0]); };
    const laduj = a => { if (a.stan !== 'jest') return; if (pl === 'krol' && F.skrz[a.m] && PR[a.id].includes(a.m)) wezApp(k, a.id, 'skrz', 99); if (pl === 'zeszyt' && F.zeszyt === a.m && PR[a.id].includes(a.m)) wezApp(k, a.id, 'zeszyt'); if (pl !== 'krol') F.osoby.filter(o => chce(o) && o.m === a.m && a.m !== 'far' && zajete8(a) < poj8(a)).forEach(o => wezApp(k, a.id, o.id)); PR[a.id] = PR[a.id].filter(m => m !== a.m); };
    F.auta.forEach(laduj); const stop = (m, l) => l.m === m && l.typ !== 'smig' && !(l.stoi > 0);
    const groza = () => { let s = 0; for (const l of F.lowcy) { if (l.typ === 'smig') continue; const z = zamiar(k, l); for (const a of F.auta) { if (a.stan !== 'jest' || ukryty(k, a) || (a.spr && puste8(a) && F.glosno !== a.id)) continue; const pel = a.ludzie.length + a.skrz * 0.5 + (a.zeszyt ? 3 : 0); if (l.typ === 'ludzie' && !a.skrz && !a.zeszyt) continue; if (z === a.m) s += pel ? 5 + pel * (F.przepustki ? 0.8 : 1.8) : a.spr ? 2 : 0.3; else if (odl(k, z, a.m) <= 1 && pel) s += 1; } } return s; };
    for (const a of jest.slice().sort((x, y) => zajete8(y) - zajete8(x) || PR[y.id].length - PR[x.id].length)) { if (!a.ruch) continue;
      for (let etap = 0; etap < 2 && a.ruch; etap++) { const Z = zasieg(k, a), C = cele(a), odC = () => (C.length ? Math.min(...C.map(c => trasa8(k, a, c[0]) + c[1])) : 0), byl = a.m, r = a.ruch, pel = !puste8(a); let naj = null;
        for (const m of [byl, ...Object.keys(Z)]) { if (m !== byl && F.lowcy.some(l => stop(m, l))) continue; a.m = m; a.ruch = m === byl ? r : r - Z[m].c; const doj = m !== byl && pel && kon(a).includes(m) && (m !== 'far' || statekCzeka(F)) && (m !== 'sto' || sadOtwarty(F)) ? -5 : 0; let w = odC() * 2.4 + groza() * par.g + doj + rnd() * par.sz; if (!C.length && !pel && !a.spr) { const wio = jest.filter(x => x !== a && !puste8(x)); if (wio.length) w += Math.min(...F.lowcy.filter(l => l.typ === 'pies').map(l => odl(k, l.m, m))) * 0.35; } if (!naj || w < naj.w - 1e-9) naj = { w, m }; }
        a.m = byl; a.ruch = r; if (naj.m === byl) break; jedz8(k, a.id, naj.m); const lad = zajete8(a) + a.zeszyt; laduj(a); if (zrobiona(k, pl)) { zakoncz(k, pl); return; } if (zajete8(a) + a.zeszyt === lad) break; } }
    // puste auto trąbi, gdy odciąga pościg od pełnego
    let naj = groza(), kto = null; for (const a of F.auta.filter(x => x.stan === 'jest' && puste8(x))) { F.glosno = a.id; const w = groza() + 0.3; if (w < naj - 0.5) { naj = w; kto = a.id; } } F.glosno = kto; if (F.cynk && !F.falsz && naj > 5) cynk8(k, wybierz(k, ['est', 'sal', 'nid']));
    godzina(k); if (!k.wynik && F.zrobione.length) zakoncz(k, F.zrobione[0]);
  }

  // ---- Zakończenie: droga ostatniej nocy i to, co zostało z całej kampanii --------------------------------------------------------------------------------------------------------------------------------------------
  function epilog(k) {
    const g = k.g, H = g.hist, F = H.final || { d: null, statek: [], areszt: [], z: [] }, Z = [], d = F.d, plur = (n, a, b, c) => `${n} ${odmiana(n, a, b, c)}`;
    if (d === 'krol') Z.push(H.uklad.length === 3 && !H.zdrady && !H.hanba ? 'Trzy serwetki nadal leżą w zamrażarce, a przy nich czwarta, z twoim nazwiskiem na środku. Drogi Costa Verana mają jednego właściciela i trzech cierpliwych wspólników.' : 'Drogi Costa Verana są teraz twoje, wszystkie, z dziurami. W nocy sprawdzasz zamki dwa razy, potem trzeci.', 'Marisol prosi o jeden wolny piątek w miesiącu. Lula pisze w szkole wypracowanie „Moja mama jest w logistyce”. Dostaje czwórkę, bo za mało szczegółów.');
    else if (d === 'znik') Z.push(`W porcie po drugiej stronie morza ${plur(F.statek.length, 'osoba wysiada', 'osoby wysiadają', 'osób wysiada')} z jedną walizką na głowę. Nikt nie zna adresu, więc nikt nie może go wydać.`, F.statek.includes('Lula') ? 'Lula chodzi do szkoły pod innym nazwiskiem i raz w tygodniu się myli. Marisol prowadzi autobus. Zatrzymuje się na wszystkich przystankach.' : 'Lula nie dotarła na statek. Marisol zostaje na brzegu i macha tak długo, aż robi się widno.');
    else if (d === 'zeszyt') Z.push(`Proces trwa osiem miesięcy. Zeszyt ma dziewięćdziesiąt stron, a na każdej ktoś, kto jeszcze wczoraj miał gabinet.${H.koperty > 8 ? ' Kopert było tyle, że sędzia prosi o mocniejsze światło.' : ''}`, 'Trzy kartele kończą się jeden po drugim, bez strzału, w sali z zepsutym wentylatorem. Twoja kara jest krótsza niż ich. Marisol przyjeżdża w niedziele, autobusem.');
    else Z.push('Świt zastał auta na drodze. Reszta jest w aktach.');
    if (H.zgineli.length) Z.push(`Na cmentarzu w Santa Rita: ${H.zgineli.map(id => OSOBY[id][0]).join(', ')}. ${H.fundacje.includes('rodziny') ? 'Rodziny dostają co miesiąc przelew od nikogo.' : 'Rodziny nie dostały nawet telefonu.'}`); else Z.push('Z ekipy nie zginął nikt. W tym zawodzie to brzmi jak przechwałka, więc nikt tego nie mówi.');
    if (H.wojna) Z.push(`Po wojnie o drogi na słupach zostało ${plur(H.wojna, 'klepsydra', 'klepsydry', 'klepsydr')} z cudzymi nazwiskami.${H.hanba ? ' Jedną wieszano w dniu, w którym ktoś od was jechał przez pogrzeb.' : ''}`);
    if (H.kret) { const n = OSOBY[H.kret.id][0], kb = kobieta(H.kret.id); Z.push({ prom: `${n} przysyła raz w roku kartkę bez adresu. Na znaczku zawsze prom.`, dzwoni: `${n} jeszcze długo ${kb ? 'dzwoniła' : 'dzwonił'} na komendę z pogodą na jutro. Zgadzała się częściej niż w radiu.`, areszt: `${n} ${kb ? 'wyszła' : 'wyszedł'} po dwóch latach. Rodzina czekała przy bramie. Nikt od was nie przyszedł.` }[H.kret.los]); }
    if (H.odeszli.length) Z.push(`${H.odeszli.map(id => OSOBY[id][0]).join(', ')}: ${H.odeszli.length === 1 ? 'krzesło po niesłusznym oskarżeniu nadal stoi puste.' : 'krzesła po niesłusznych oskarżeniach nadal stoją puste.'}`);
    if (H.fundacje.length) Z.push(`Stoi: ${H.fundacje.map(f => FUNDACJE[f][0].charAt(0).toLowerCase() + FUNDACJE[f][0].slice(1)).join(', ')}. To jedyna część tej historii, którą można pokazać w dzień.`);
    Z.push(H.prosby >= H.zlamane * 3 && H.prosby > 5 ? `Dotrzymanych próśb z lodówki: ${H.prosby}. Miasteczka pamiętają i kłaniają się pierwsze.` : H.zlamane > 4 ? `Złamanych próśb z lodówki: ${H.zlamane}. W kilku miejscowościach zamykają okna, gdy słyszą silnik.` : 'Lodówka jest pusta. Magnesy zostały.');
    if (F.areszt.length) Z.push(`Tamtej nocy zatrzymano: ${F.areszt.join(', ')}.`); return Z.join('\n\n').replace(/\n\n/g, ' ');
  }
  const EKSTRA = { FIRMY, POG6, WYDARZ, OKAZJE, FUNDACJE, firma, pulap, uchybienia, fakturDoWplaty, nazwaSlupa, wplata, kupFirme, ulepsz, faktury, okazja, fundacja, zamknijDzien, POLA, HURT, STRONY, obok, ekipaNa, brakKorytarza, kosztPrzek, moznaPrzek, rozkaz, podsluch, naslij, przekonaj, rozejm, werbuj, wykonaj, DROGA_K, RUCH8, LOWCA, zasieg, zamiar, ukryty, sadOtwarty, puste8, zajete8, poj8, odl, zrobiona, statekCzeka, wezApp, jedz8, zatrab, cynk8, godzina, zakoncz };

  // ---- Bot: noce (gra tylko tym, co widzi gracz: poznane zwyczaje, własne notatki, grafik na trzy noce) ---------------------------------------------------------------
  function ryzykoBot(k, a, os, lad, e, t, d, B) {
    const g = k.g; if (!lad) return 0; let p = 0; const S = podejrzenia(k, a.typ, os, lad, e, t), zla = 1 - szRozmowy(k, S, os, lad);
    for (const s of B.pewne) if (s.e === e && s.od < t + d && s.do > t) p = Math.max(p, 0.1 + zla * 0.75);
    for (const n of B.not) if (n.e === e && n.od < t + d && n.do > t) p = Math.max(p, zla * 0.42);
    if (B.niezn && 'as'.includes(g.dr[e].r)) p = 1 - (1 - p) * (1 - zla * Math.min(0.5, B.niezn * 0.5 * (1 + d / 4) / B.drog)); if (k.nr === 4) { const m = myto(k, e); if (m === 'blokada') p += 0.35; if (m === 'myto') p += 0.03; } return p + 0.004;
  }
  function kosztPost(k, m, t) { const g = k.g, o = posterunek(k, m); if (!o) return 0; if (o.staly || g.otwarte[m] === g.noc || (o.wiem && o.char === 'leniwy' && t >= 8)) return 0; if (g.alarm[m] === g.noc) return 0.95; if (!o.wiem) return 0.22 + o.cena * 0.01; if (['uczciwy', 'zasadniczy'].includes(o.char)) return 0.9; if (o.char === 'rodzinny') return g.kasa >= 7 ? 0.15 : 0.9; return g.kasa < o.cena ? 0.9 : 0.04 + o.cena * 0.012; }
  // najlepsza trasa przez kolejne etapy z wyborem godziny wyjazdu: programowanie po czasie
  function trasaBot(k, a, os, etapy, ladE, B) {
    const T = L.TMAX, n = etapy.length, N = Array.from({ length: T + 1 }, () => ({})), klucz = (f, m) => f + '|' + m; const wst_ = (t, f, m, c, z) => { while (f < n && etapy[f] === m) f++; const q = klucz(f, m), x = N[t][q]; if (!x || c < x.c) N[t][q] = { c, z, f, m }; }; let naj = null;
    for (let t = 0; t <= T; t++) { if (t < T - 2) wst_(t, 0, a.gdzie, 0.001 * t, null); for (const q in N[t]) { const x = N[t][q]; if (x.f >= n) { const w = x.c + t * 0.004; if (!naj || w < naj.w) naj = { w, t, q }; continue; }
      for (const s of sasiedzi(k, x.m)) { const c = czas(k, s.e, a.typ, os); if (c === null || t + c > T) continue; const l = ladE[x.f]; let r = ryzykoBot(k, a, os, l, s.e, t, c, B); if (l) { r += kosztPost(k, s.do, t + c); if (B.bajki[s.do]) r += B.bajki[s.do]; } if (B.cisza[s.do]) r += 0.25; wst_(t + c, x.f, s.do, x.c + r + 0.002 * c, { t, q }); } } }
    if (!naj) return null; const tr = []; let p = { t: naj.t, q: naj.q }, pocz = 0; while (p) { const x = N[p.t][p.q]; tr.unshift(x.m); pocz = p.t; p = x.z; } return { trasa: tr, start: pocz, ryz: naj.w };
  }
  function wartoscPlanu(k, v, ryz, B) { const o = ocen(k, v); if (o.bledy.length) return { w: -9, o }; let w = 0; const T = k.g.plany[v].trasa; for (const l of o.lad) if (l.ile) { const Z = zlecenie(k, l.z), D = Math.max(1, daleko(k, Z.od, Z.do)), z = T[l.i], do_ = T[l.j], cz = (daleko(k, z, Z.do) - daleko(k, do_, Z.do)) / D, wg = k.nr === 1 || k.nr === 5 ? 1 : Z.t === 'fort' ? 1.5 : Z.gl || k.nr === 4 ? 1 : 0.22 + (k.g.kasa < 12 ? 0.15 : 0); if (Z.godz !== null && o.koniec > Z.godz && l.cel) { const kiedy = o.odc[l.j - 1].dod; if (kiedy > Z.godz) w -= l.ile * 0.3; } w += l.ile * wg * (l.cel ? cz + 0.25 : cz) * (1 - Math.min(0.95, ryz)); if (!l.cel && k.g.kryj[do_] && k.g.kryj[do_].ciek + (auto(k, v).typ === 'ciez' ? 2 : 1) > k.g.kryj[do_].tol + (ruszaZa(k, do_) ? 1 : 0)) w -= l.ile * 0.9; } void B; return { w, o }; }
  const ruszaZa = (k, m) => (k.g.sym[m] || 0) >= 1;
  function zaplanujAuto(k, a, B) {
    const g = k.g, lu = g.ludzie.filter(o => o.stan === 'ok' && !B.zajeci.includes(o.id) && !B.wolne.includes(o.id)); if (!lu.length || !sprawne(k, a)) return 0; const woda = a.typ === 'lodz', sc = o => o.spokoj * 2 + o.noga * 0.6 - (o.spalony || 0) * 2 + (woda && cechaOs(k, o.id) === 'maryn' ? 4 : 0) + (['babcia', 'przyst', 'aktor', 'skroty'].includes(cechaOs(k, o.id)) ? 1 : 0); lu.sort((x, y) => sc(y) - sc(x) || (x.id < y.id ? -1 : 1)); const os = lu[0].id, poj = AUTA[a.typ].poj, st = [];
    for (const m in g.sklad) for (const z in g.sklad[m]) { const Z = zlecenie(k, z), ile = g.sklad[m][z] - (B.wz[m + z] || 0); if (k.nr === 3 && a.typ === 'ciez' && Z.t !== 'fort') continue; if (ile <= 0 || Z.do === m || (Z.t === 'fort' && poj < 9) || !g.akt.includes(m)) continue; const D = daleko(k, m, Z.do); const cele = [Z.do].concat(Object.keys(g.kryj).filter(h => h !== m && kryjowka(k, h) && kryjowka(k, h).poj - wSkladzie(k, h) - (B.wk[h] || 0) >= Math.min(ile, poj, Z.t === 'fort' ? 9 : 2) && daleko(k, h, Z.do) < D - 1)); if (Z.pob && Z.termin < g.noc) continue; for (const c of cele) st.push({ m, c, ile: Math.min(ile, poj), Z }); }
    if (st.length > 12) { st.sort((x, y) => (y.Z.gl || 0) - (x.Z.gl || 0) || y.ile - x.ile); st.length = 12; }
    let naj = { w: 0.15 }; const prob = (et, ld) => { const t = trasaBot(k, a, os, et, ld, B); if (!t || t.trasa.length < 2) return; g.plany[a.id] = { kier: os, trasa: t.trasa, start: t.start, limit: {} }; const x = wartoscPlanu(k, a.id, t.ryz, B); if (x.w > naj.w) naj = { w: x.w, p: g.plany[a.id], o: x.o }; };
    for (const s of st) prob([s.m, s.c], [0, s.ile]); if (poj > 2 && naj.p) { const gora = st.slice().sort((x, y) => y.ile - x.ile).slice(0, k.nr === 1 ? 7 : k.nr === 5 ? 5 : k.nr === 3 ? 3 : 4); for (const s of gora) for (const u of gora) if (s !== u && s.Z !== u.Z) { prob([s.m, s.c, u.m, u.c], [0, s.ile, 0, u.ile]); if (s.ile + u.ile <= poj + 2) prob([s.m, u.m, s.c, u.c], [0, s.ile, s.ile + u.ile, u.ile]); } }
    delete g.plany[a.id]; const dalej = []; for (const m in g.sklad) for (const z in g.sklad[m]) if (zlecenie(k, z).do !== m && (k.nr !== 3 || a.typ !== 'ciez' || zlecenie(k, z).t === 'fort') && (zlecenie(k, z).t !== 'fort' || poj >= 9) && g.sklad[m][z] > (B.wz[m + z] || 0)) dalej.push([m, g.sklad[m][z] * (zlecenie(k, z).gl ? 2 : 1)]); dalej.sort((x, y) => y[1] - x[1]);
    if (!naj.p) { if (!dalej.length) return 0; const c = dalej.map(x => [x[0], najkr(k, a.gdzie, x[0], a.typ, os)]).filter(x => x[1] && x[1].t > 0).sort((x, y) => x[1].t - y[1].t)[0]; if (!c || dalej.some(x => x[0] === a.gdzie)) return 0; g.plany[a.id] = { kier: os, trasa: c[1].trasa, start: 0, limit: Object.fromEntries(Object.keys(g.sklad).flatMap(m => Object.keys(g.sklad[m]).map(z => [z + '@' + m, 0]))) }; while (ocen(k, a.id).koniec > (cechaOs(k, os) === 'babcia' ? 12 : L.TMAX)) c[1].trasa.pop(); if (c[1].trasa.length < 2) { delete g.plany[a.id]; return 0; } B.zajeci.push(os); return 0.01; }
    // po dostawie z powrotem po następny ładunek, póki starcza nocy
    const kon = naj.p.trasa[naj.p.trasa.length - 1]; for (const l of naj.o.lad) if (l.ile) { const m = naj.p.trasa[l.i]; B.wz[m + l.z] = (B.wz[m + l.z] || 0) + l.ile; if (!l.cel) B.wk[naj.p.trasa[l.j]] = (B.wk[naj.p.trasa[l.j]] || 0) + l.ile; }
    if (naj.o.lad.every(l => !l.ile || l.cel)) { const po = dalej.map(x => [x[0], najkr(k, kon, x[0], a.typ, os)]).filter(x => x[1] && x[1].t > 0 && naj.o.koniec + x[1].t <= L.TMAX).sort((x, y) => x[1].t - y[1].t)[0]; if (po) { const p2 = Object.assign({}, naj.p, { trasa: naj.p.trasa.concat(po[1].trasa.slice(1)) }); g.plany[a.id] = p2; const x = ocen(k, a.id); if (x.bledy.length || x.wezmie > naj.o.wezmie) g.plany[a.id] = naj.p; } }
    if (!g.plany[a.id]) g.plany[a.id] = naj.p; B.zajeci.push(os); return naj.w;
  }
  function kupujBot(k) {
    const g = k.g, zost = g.limit - g.noc; for (const x of g.kartki) if (x.typ === 'kasa' && !x.ok && g.kasa > 22 + x.ile) zaplacKartke(k, x.id); for (const o of g.ludzie) if (o.stan === 'areszt' && g.kasa > 14) kaucja(k, o.id);
    if (k.nr === 1 || zost < 2) return; const gl = g.zlec.filter(z => (z.gl || k.nr === 4) && z.dow < z.ile && !z.stracone), pary = gl.map(z => [z.od, z.do]);
    if (pary.length) { const oc = m => Math.max(...pary.map(([a, b]) => { const D = daleko(k, a, b), x = daleko(k, a, m), y = daleko(k, m, b), dob = D - Math.abs(x - y) * 0.9 - Math.max(0, x + y - D) * 1.3; const zdub = Object.keys(g.kryj).some(h => h !== m && Math.abs(daleko(k, h, b) - y) < 3 && kryjowka(k, h)) ? 5 : 0; return dob - zdub; }));
      const ile = Object.keys(g.kryj).length; const kand = Object.keys(g.oferty).filter(m => g.oferty[m].poj >= (k.nr === 3 ? 9 : 5) && (k.nr !== 3 || sasiedzi(k, m).some(s => s.r === 'a'))).map(m => [m, oc(m) + g.oferty[m].poj * 0.3 + g.oferty[m].tol * 0.8 - g.oferty[m].cena * 0.3]).sort((x, y) => y[1] - x[1]); for (const [m, w] of kand) if (Object.keys(g.kryj).length < (k.nr === 2 ? 4 : 5) && w > 5 && g.kasa >= g.oferty[m].cena + (k.nr === 3 ? 12 : ile < 3 ? 2 : 14)) { wynajmij(k, m); break; } }
    const jezd = g.ludzie.filter(o => o.stan === 'ok').length, sprz = (g.sklep || []).filter(t => t !== 'mul' && !(t === 'lodz' && k.nr === 2)).sort((x, y) => AUTA[y].poj / AUTA[y].cena - AUTA[x].poj / AUTA[x].cena); if (g.auta.length < (k.nr === 2 ? 3 : 4)) for (const t of sprz) if (g.kasa >= AUTA[t].cena + (k.nr === 3 ? 34 : 5)) { kupAuto(k, t); break; }
    if (jezd < g.auta.length && (g.chetni || []).length) for (const c of g.chetni.slice()) if (g.kasa >= cenaOsoby(c) + 2) { najmij(k, c); break; }
  }
  const odpowiedzBot = (k, T) => { const r = k.g.noc_.kursy.find(x => x.v === T.v); const c = o => { const s = o.p === undefined ? 0 : 1 - o.p; return { czekaj: o.zle ? 0.6 : 0.04, objazd: 0.07, jedz: s * 0.9 + 0.05, nocleg: kryjowka(k, r.trasa[r.i]) ? 0.12 : 0.45, rozmowa: s + 0.05, koperta: s + (o.koszt || 0) / 45, gaz: s + 0.14 + s * 0.3, zawroc: s * 0.7 + 0.14, rzuc: 0.97, zaplac: 0.08 + (k.g.kasa < 12 ? 0.2 : 0) }[o.id]; }; return T.opcje.filter(o => !o.koszt || o.koszt <= k.g.kasa).sort((a, b) => c(a) - c(b))[0].id; };
  function botNoc(k) {
    const g = k.g; kupujBot(k); if (g.kret && !g.kret.los) botKret(k);
    for (let pr = 0; pr < 4; pr++) {
      g.plany = {}; const E = drogi(k).filter(e => 'as'.includes(g.dr[e].r)).length, niezn = g.pat.filter(p => !p.znany), B = { pewne: prognoza(k), not: g.notatki.filter(x => niezn.some(p => p.id === x.p) && x.n < g.noc), niezn: niezn.length, drog: E, wz: {}, wk: {}, zajeci: [], wolne: g.kartki.filter(x => x.typ === 'wolne' && !x.ok).map(x => x.os), cisza: {}, bajki: {} };
      g.kartki.forEach(x => { if (x.typ === 'cisza' && !x.ok) B.cisza[x.m] = 1; }); if (g.kret && !g.kret.los) Object.values(g.kret.wersje).forEach(m => { B.bajki[m] = 0.25; });
      if (g.ludzie.filter(o => o.stan === 'ok' && !B.wolne.includes(o.id)).length === 0) B.wolne = [];
      const auta = g.auta.slice().sort((x, y) => AUTA[y.typ].poj - AUTA[x.typ].poj); for (const a of auta) zaplanujAuto(k, a, B);
      if (!g.grafik) break; let jeszcze = false; // koperty na trasie; po odmowie planuje od nowa
      for (const a of gotowe(k)) { const o = ocen(k, a.id); for (const x of o.odc) if (x.wiezie && posterunek(k, x.do)) { const c = posterunek(k, x.do); if (c.staly || g.otwarte[x.do] === g.noc || (c.wiem && c.char === 'leniwy' && x.dod >= 8)) continue; if (!c.wiem && g.kasa > 24 && k.poz !== 'latwy') { zapytaj(k, c.id); jeszcze = true; continue; } const w = koperta(k, x.do); if (c.char === 'rodzinny') { const q = g.kartki.find(y => y.of === c.id && !y.ok); if (q) zaplacKartke(k, q.id); } if (!w.ok || !w.dobrze) jeszcze = true; } }
      if (!jeszcze || pr === 3) break;
    }
    if (g.kret) { ustalWersje(k); if (!g.kret.los) bajkiBot(k); }
    const pkt = {}; for (const a of gotowe(k)) for (const x of ocen(k, a.id).odc) if (x.wiezie) for (const m of [x.z, x.do]) pkt[m] = (pkt[m] || 0) + x.wiezie * (x.spot.length ? 0.3 : 1); for (const m in pkt) pkt[m] += sasiedzi(k, m).filter(s => s.r === 'a').length * 0.6;
    for (let i = 0; i < g.zwiadMax; i++) { const m = Object.keys(pkt).filter(x => !g.zwiad.includes(x)).sort((a, b) => pkt[b] - pkt[a] || (a < b ? -1 : 1))[0]; if (!m) break; zwiad(k, m); sasiedzi(k, m).forEach(s => { if (pkt[s.do]) pkt[s.do] *= 0.5; }); }
    let s = startNocy(k); if (!s.ok) { for (const a of gotowe(k)) if (ocen(k, a.id).bledy.length) delete g.plany[a.id]; s = startNocy(k); if (!s.ok) { g.plany = {}; startNocy(k); } }
    for (let i = 0; i < 400; i++) { const w = krok(k); if (!w.ok || w.rano || k.wynik) break; if (w.tel) odbierz(k, odpowiedzBot(k, w.tel)); }
  }
  // kret: prawdopodobieństwo każdej osoby na podstawie historii bajek i obław
  function podejrzeniaKreta(k) {
    const g = k.g, K = g.kret, P = {}; for (const os of K.podejrz) { let p = 1; const o = OSOBY[os]; for (const s of K.slady) { if (/kobieta/.test(s) && o[1] !== 'k') p = 0; if (/mężczyzna/.test(s) && o[1] !== 'm') p = 0; if (/ponad czterdzieści/.test(s) && o[2] < 45) p = 0; if (/nie miała/.test(s) && o[2] >= 45) p = 0; }
      for (const h of K.hist) { const v = h.wersje[os], ile = Object.keys(h.wersje).filter(x => h.wersje[x] === v).length, mowi = v && (ile >= 2 || k.poz === 'latwy'); if (h.sledz && h.sledz.os === os) { if (h.sledz.dzwonil) p *= 1000; else if (mowi) p = 0; } if (h.sledz && h.sledz.os !== os && h.sledz.dzwonil) p = 0; if (mowi) p *= h.ob.includes(v) ? 1 : 0; else p *= h.ob.length <= K.rutyna ? 1 : 0; } P[os] = p; }
    const s = Object.values(P).reduce((a, b) => a + b, 0); for (const os in P) P[os] = s ? P[os] / s : 1 / K.podejrz.length; return P;
  }
  function botKret(k) { const g = k.g, K = g.kret, P = podejrzeniaKreta(k), l = Object.keys(P).sort((a, b) => P[b] - P[a] || (a < b ? -1 : 1)); if (P[l[0]] > 0.93 || (P[l[0]] > 0.55 && g.noc >= g.limit - 1)) { oskarz(k, l[0]); if (K.znaleziony) losKreta(k, wybierz(k, Object.keys(LOSY))); } }
  function bajkiBot(k) {   // osoby, które nie prowadzą, dostają w parach różne fałszywe miejsca
    const g = k.g, K = g.kret, P = podejrzeniaKreta(k), wol = K.podejrz.filter(x => !(K.prawda && K.prawda[x]) && P[x] > 0).sort((a, b) => P[b] - P[a] || (a < b ? -1 : 1)), zaj = new Set(); for (const a of gotowe(k)) g.plany[a.id].trasa.forEach(m => zaj.add(m)); const miej = tasuj(k, g.akt.filter(m => !zaj.has(m) && m !== 'rit' && !GRANICE.includes(m))), czyste = K.podejrz.filter(x => !(K.prawda && K.prawda[x]) && P[x] === 0);
    const gr = []; if (wol.length + czyste.length >= 2) { const kol = wol.slice(); while (kol.length) { const p = [kol.shift()]; if (wol.length > 3 && kol.length) p.push(kol.shift()); else if (czyste.length) p.push(czyste.shift()); else if (kol.length) p.push(kol.shift()); else break; if (p.length > 1) gr.push(p); } } gr.forEach((p, i) => p.forEach(os => powiedz(k, os, miej[i]))); if (g.kasa > 16 && wol.length) { const w = wol.find(x => K.wersje[x]); if (w) sledz(k, w); }
  }

  // ---- Bot: kolacja – trzyma wszystkie układy wag zgodne z odpowiedziami i szuka podziału, który zadowoli najwięcej z nich ------------------------------------------------
  function botKolacja(k) {
    const g = k.g, K = g.kol, hip = {}; const los_ = (() => { let x = 12345; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; })(); let P = {}; DROGI.forEach(d => { P[d] = 'ja'; });
    for (const s of SZEFOWIE) { hip[s] = []; for (const gl of TAGI) for (const u of [[2, 1, 1, 0], [2, 2, 1, 0]]) { const r = TAGI.filter(t => t !== gl); for (let a = 0; a < 24; a++) { const il = r.slice(), W = { [gl]: 3 }; let q = a; for (let i = 0; i < 4; i++) { const m = 4 - i, x = il.splice(q % m, 1)[0]; q = Math.floor(q / m); W[x] = u[i]; } if (Object.keys(K.znane[s]).every(t => t === 'ulub' || W[t] === K.znane[s][t])) for (const d of DROGI) hip[s].push({ W, obs: d }); } } const wid = new Set(); hip[s] = hip[s].filter(h => { const q = TAGI.map(t => h.W[t]).join('') + h.obs; if (wid.has(q)) return false; wid.add(q); return true; }); }
    const suma = (h, s, X) => DROGI.reduce((q, d) => q + (X[d] === s ? wartosc(h.W, d, h.obs) : 0), 0); let najl = 0;
    while (!K.koniec) {
      for (const s of SZEFOWIE) hip[s] = hip[s].filter(h => (K.znane[s].ulub === undefined || h.obs === K.znane[s].ulub) && TAGI.every(t => K.znane[s][t] === undefined || h.W[t] === K.znane[s][t]) && K.hist.every(x => suma(h, s, x.podzial) === x.zad[s]));
      if (K.zgoda || K.nr >= K.dania) { let i = 0, n = -9; K.hist.forEach((h, j) => { const w = podpisalby(K, h).length * 3 - korytarz(k, h.podzial) * 0.4; if (w > n) { n = w; i = j; } }); podpisz(k, i); break; }
      if (!K.pytano) { const s = SZEFOWIE.slice().sort((a, b) => hip[b].length - hip[a].length)[0], n = TAGI.find(t => K.znane[s][t] === undefined); if (hip[s].length > 1) pytajSzefa(k, s, K.znane[s].ulub === undefined ? 'ulub' : n); }
      for (const s of SZEFOWIE) hip[s] = hip[s].filter(h => (K.znane[s].ulub === undefined || h.obs === K.znane[s].ulub) && TAGI.every(t => K.znane[s][t] === undefined || h.W[t] === K.znane[s][t]));
      const pr = {}; SZEFOWIE.forEach(s => { const l = hip[s], kr = Math.max(1, Math.floor(l.length / 24)); pr[s] = l.filter((x, i) => i % kr === 0).slice(0, 16); });
      const oc = X => { let w = 0; for (const s of SZEFOWIE) { let u = 0; for (const h of pr[s]) u += Math.min(1, Math.max(0, 1 - (K.prog[s] - suma(h, s, X)) * 0.2)) + (suma(h, s, X) >= K.prog[s] ? 1 : 0); w += (u / Math.max(1, pr[s].length)) * 4 + (warunek(k, s, X) ? 0 : -4); } const moje = DROGI.filter(d => X[d] === 'ja').length; return w + moje * 0.12; }; const ocK = X => oc(X) - Math.max(0, korytarz(k, X) - 1) * 0.35;
      let naj = P, nO = -99; for (let q = 0; q < 3; q++) { let X = q ? Object.fromEntries(DROGI.map(d => [d, ['ja', ...SZEFOWIE][Math.floor(los_() * 4)]])) : Object.assign({}, P), o = ocK(X); for (let i = 0; i < 420; i++) { const Y = Object.assign({}, X), a = DROGI[Math.floor(los_() * 15)], b = DROGI[Math.floor(los_() * 15)]; if (i % 2) Y[a] = ['ja', ...SZEFOWIE][Math.floor(los_() * 4)]; else [Y[a], Y[b]] = [Y[b], Y[a]]; const w = ocK(Y); if (w >= o) { X = Y; o = w; } } if (o > nO && !K.hist.some(h => DROGI.every(d => h.podzial[d] === X[d]))) { naj = X; nO = o; } }
      P = naj; DROGI.forEach(d => oddaj(k, d, P[d])); if (!zaproponuj(k).ok) { oddaj(k, DROGI[najl++ % 15], SZEFOWIE[najl % 3]); if (!zaproponuj(k).ok) { podpisz(k, 0); break; } }
    }
  }

  // ---- Kampania ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function nowa(k) {
    const g = k.g = { licz: 0, tryb: 'noce', kasa: 0, sym: {}, ludzie: [nowaOsoba('mari')], auta: [], kryj: {}, sms: [], kartki: [], akt: OBSZAR[1], plany: {}, kol: null, kret: null, hist: { dow: 0, strac: 0, areszt: 0, ranni: 0, zgineli: [], odeszli: [], prosby: 0, zlamane: 0, datki: 0, koperty: 0, uklad: [], kret: null, czyste: 0, fundacje: [], wojna: 0, final: null } };
    nowaMapa(k); nowyPojazd(k, 'furgon', 'rit'); void g;
  }
  function zacznij(k) {
    const g = k.g; if (k.nr === 1) { poczatekNocy(k, L.r1, OBSZAR[1].slice()); wieczor(k); }
    if (k.nr === 2) { poczatekNocy(k, L.r2, OBSZAR[2].slice()); g.ludzie.push(nowaOsoba(chetni(k, 1)[0])); g.chetni = chetni(k, 3); g.sklep = tasuj(k, ['moto', 'taxi', 'kara', 'lody', 'furgon', 'mul']).slice(0, 4); noweOferty(k, 9); g.auta[0].gdzie = 'sal'; wieczor(k); }
    if (k.nr === 3) { poczatekNocy(k, L.r3); poczatekKopert(k); g.fortOd = tasuj(k, ['ver', 'ver', 'chi', 'ver', 'chi']); if (!g.auta.some(a => a.typ === 'ciez')) nowyPojazd(k, 'ciez', 'rit'); if (wZespole(k).length < 3) g.ludzie.push(nowaOsoba(chetni(k, 1)[0])); g.chetni = chetni(k, 3); g.sklep = tasuj(k, ['moto', 'taxi', 'kara', 'lody', 'lodz', 'mul'].filter(t => !g.auta.some(a => a.typ === t))).slice(0, 3); noweOferty(k, 9); wieczor(k); }
    if (k.nr === 4) poczatekKolacji(k);
    if (k.nr === 5) { poczatekNocy(k, L.r5); poczatekKret(k); g.chetni = []; g.sklep = tasuj(k, ['moto', 'taxi', 'kara', 'lody', 'lodz', 'mul'].filter(t => !g.auta.some(a => a.typ === t))).slice(0, 2); noweOferty(k, 6); wieczor(k); }
    if (k.nr === 6) poczatekPralni(k); if (k.nr === 7) poczatekWojny(k); if (k.nr === 8) poczatekFinalu(k);
  }
  function cele(k) {
    const g = k.g, C = []; const noc = (n, l) => ({ t: 'Noc', jest: Math.min(n, l), cel: l, tekst: `${Math.min(n, l)} z ${l}`, ok: false, p: Math.min(n, l) / l, zle: l - n < 1 });
    if (g.tryb === 'noce') { if (k.nr === 1 || k.nr === 5) C.push({ t: 'Dostarczone skrzynki', jest: g.dow, cel: g.cel, ok: g.dow >= g.cel }); if (k.nr === 2 || k.nr === 4) C.push({ t: k.nr === 2 ? 'Skrzynki za przełęczą' : 'Skrzynki za granicą', jest: g.granica, cel: g.cel, ok: g.granica >= g.cel }); if (k.nr === 3) C.push({ t: 'Fortepiany za granicą', jest: g.fort, cel: g.cel, ok: g.fort >= g.cel }); if (k.nr === 5) C.push({ t: 'Kret', jest: g.kret.los ? 1 : 0, cel: 1, ok: !!g.kret.los, tekst: g.kret.los ? 'znaleziony' : g.kret.znaleziony ? 'co z nim zrobić?' : `${g.kret.podejrz.length} ${odmiana(g.kret.podejrz.length, 'osoba', 'osoby', 'osób')} przy stole` }); C.push(noc(g.noc, g.limit)); }
    if (g.tryb === 'kolacja') { const K = g.kol, h = K.hist[K.hist.length - 1]; C.push({ t: 'Podpisy pod mapą', jest: h ? podpisalby(K, h).length : 0, cel: 3, ok: !!K.zgoda }); C.push({ t: 'Danie', jest: Math.min(K.nr + 1, K.dania), cel: K.dania, tekst: `${Math.min(K.nr + 1, K.dania)} z ${K.dania}`, ok: false, p: K.nr / K.dania, zle: K.dania - K.nr <= 1 }); C.push({ t: `Potem: skrzynki za granicą w ${noce(lv(k, L.r4.noce))}`, jest: 0, cel: lv(k, L.r4.cel), ok: false }); }
    if (g.tryb === 'pralnia') C.push(...celePralni(k)); if (g.tryb === 'wojna') C.push(...celeWojny(k)); if (g.tryb === 'final') C.push(...celeFinalu(k)); return C;
  }
  function bot(k) { for (let i = 0; i < 200 && !k.wynik; i++) { const t = k.g.tryb; if (t === 'noce') botNoc(k); else if (t === 'kolacja') botKolacja(k); else if (t === 'pralnia') botPralnia(k); else if (t === 'wojna') botWojna(k); else botFinal(k); } }
  function kontrola(k) { const g = k.g; if (g.tryb === 'noce') { for (const m in g.sklad) for (const z in g.sklad[m]) if (!(g.sklad[m][z] > 0)) return `ujemny skład ${m} ${z}`; if (g.kasa < -5) return 'kasa ' + g.kasa; for (const a of g.auta) if (!M[a.gdzie]) return 'auto w nicości'; } if (new Set(g.ludzie.map(o => o.id)).size !== g.ludzie.length) return 'podwójna osoba'; return null; }

  KG.gra(GID, { nowa, zacznij, cele, epilog, bot, kontrola,
    // dane i podgląd dla ekranu
    M, SZLAKI, CECHY, RODZAJ, AUTA, TOWAR, OSOBY, CECHA, ZWYCZAJ, SZEF, SZEFOWIE, DROGI, TAGI, DANIA, PYT, CHAR, LOSY, DNI, DNIP, ZWIAD, GRANICE, PORTY, L,
    nazwa, wM, doM, imie, godz, sztuk, skrzynek, noce, dzien, pogoda, drogi, drugi, opisDrogi, sasiedzi, czas, droga, najkr, ocen, prognoza, patrol, zlecenie, osoba, auto, wolna, sprawne, kryjowka, wSkladzie, posterunek, naPosterunku, naPokladzie, szUcieczki, cenaOsoby, myto, wlasciciel, wZespole, warunek, zadowolenie, podpisalby, korytarz, podejrzeniaKreta,
    // ruchy
    ustawKier, zdejmij, jedzDo, cofnij, czysc, ustawStart, ustawLadunek, zwiad, startNocy, krok, odbierz, zaplacKartke, wynajmij, kupAuto, najmij, kaucja, koperta, zapytaj, oddaj, pytajSzefa, zaproponuj, podpisz, powiedz, sledz, falszywka, oskarz, losKreta,
    ...EKSTRA });
})(typeof window !== 'undefined' ? window : globalThis);
