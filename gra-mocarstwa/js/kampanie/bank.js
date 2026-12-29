// ============================================================================
//  MOCARSTWA – kampania „Prywatny bank”: zasady (bez okien, działa w Node). Ekran: bank-ekran.js, wygląd: bank.css
//  Dwa miejsca: okienko (klient, papiery, pieczątki) i księga (bilans: aktywa po lewej, pasywa po prawej).
//  Rozdziały i ich plansze:
//    1 lombard  – rzeczy pod lupą, kwota i procent, oddają albo nie        5 bańka   – giełda: trzy papiery, wykres, sygnały, kredyty pod akcje
//    2 szyld    – kalendarz terminów: wkłady i pożyczki układane w czasie   6 kolejka – ludzie przed drzwiami, strach przechodzi na sąsiadów
//    3 papiery  – porównywanie pól w dokumentach, trop Kaligrafa            7 olbrzym – cudze księgi: szukanie ukrytych strat i licytacja
//    4 rządy    – budżety państw, obligacje i stół wierzycieli              8 zeszyt  – sieć zależności: komu darować dług
//  Stan k.g = { zauf (zaufanie miasta 0–100), ludzie: { id: { ch, nota, zn, w (stosunek do banku), pam: [{ nr, t }] } }, slady: {…wybory…}, wyn: [wynik rozdziału], R: {…stan rozdziału…} }
//  R.t = rodzaj rozdziału, R.dz = dziennik [{ t, typ }]. Ruchy: KG.GRY.bank.<ruch>(k, …) → { ok, blad?, tekst? }.
//  Bot patrzy tylko na to, co widzi gracz.
// ============================================================================
(function (global) {
  'use strict';
  const KG = global.Mocarstwa.KG, { los, rzut, wybierz, tasuj, zWag, szansa, ogr, liczba, odmiana } = KG;

  // ---- Liczby do strojenia (kolejno: łatwy, średni, trudny, legenda) --------------------------------------------------------------------------
  const L = {
    r1: { tyg: 8, klienci: 4, kasa: 1500, chwile: [13, 11, 10, 9], czynsz: [55, 70, 80, 85], cel: [1650, 1740, 1850, 1940] },
    r2: { tyg: 10, kasa: [4250, 4000, 4000, 4000], chwile: [6, 5, 5, 4], wklady: [6000, 8000, 9500, 10500], kapital: [2000, 2400, 2900, 3200], rezerwa: 0.25, pensje: 40 },
    r3: { dni: 6, klienci: 6, minuty: [105, 90, 84, 78], cel: [5600, 7000, 7800, 8400] },
    r4: { kwart: 6, kasa: 60, solania: 40, cel: [108, 118, 123, 127] },
    r5: { tyg: 16, kasa: 100, cel: [122, 133, 137, 141] },
    r6: { dni: 3, godzin: 8, kasa: [40, 34, 31, 29] },
    r7: { godziny: [19, 15, 14, 13], kapital: 200, cel: [204, 217, 217, 217] },
    r8: { tyg: 6, wieczory: [4, 3, 3, 3], kapital: [318, 370, 373, 378], zaklady: [9, 10, 11, 11] }
  };
  const p4 = (k, l) => (Array.isArray(l) ? KG.poz(k, ...l) : l);
  const kr = x => `${liczba(Math.round(x))} kr`, tys = (x, m = 1) => `${liczba(x, m)} tys. kr`;
  const dobrze = (tekst, x) => Object.assign({ ok: true, tekst }, x), zle = blad => ({ ok: false, blad });
  const okr = (x, p = 10) => Math.round(x / p) * p, suma = (l, f) => l.reduce((a, x) => a + (f ? f(x) : x), 0);

  // ---- Ludzie miasteczka: stali klienci całej kampanii ---------------------------------------------------------------------------------------------
  // [id, imię i nazwisko, płeć, zajęcie, wygląd: skóra 0–5, włosy (kształt 0–8), kolor włosów 0–6, zarost 0–3, okulary 0–2, nakrycie głowy 0–5, ubranie 0–7, dopisek dziadka]
  const OS = {}; [
    ['kepa', 'Rozalia Kępa', 'k', 'piekarka', '1 3 2 0 0 5 1', 'Zawsze pachnie bułkami. Nie negocjować przed śniadaniem.'],
    ['moreau', 'Eliasz Moreau', 'm', 'saksofonista', '4 1 0 1 0 1 5', 'Saksofon zostaje w sklepie, aż po niego przyjdzie. Nie pytać kiedy.'],
    ['benali', 'Fatima Benali', 'k', 'krawcowa', '3 5 0 0 0 0 2', 'Skróciła mi spodnie w 1987. Nadal pasują, tylko ja nie.'],
    ['lind', 'Gustaw Lindqvist', 'm', 'kapitan holownika', '0 1 6 2 0 2 3', 'Mówi mało. Na morzu widocznie wystarcza.'],
    ['wilk', 'Teodora Wilk', 'k', 'nauczycielka', '1 4 1 0 1 0 6', 'Poprawiła mi przecinki w umowie. Miała rację.'],
    ['osei', 'Kwame Osei', 'm', 'stolarz', '5 0 0 0 0 0 4', 'Naprawił ladę za darmo. Powiedział, że nie mógł na nią patrzeć.'],
    ['zajac', 'Irena Zając', 'k', 'kwiaciarka', '0 6 4 0 0 4 2', 'Zostawia kwiatek na parapecie. Podlewać.'],
    ['hryc', 'Dmytro Hrycenko', 'm', 'mechanik', '1 2 1 1 0 1 0', 'Samochód działa od czwartku. Pytał, czy mi przeszkadza stukanie.'],
    ['ferr', 'Lucia Ferrante', 'k', 'właścicielka kawiarni', '2 5 0 0 0 0 1', 'Najlepsza kawa w mieście. Rachunek przynosi z ciastkiem, żeby bolało mniej.'],
    ['pak', 'Pak Joon', 'm', 'fotograf', '2 2 0 0 2 0 7', 'Zrobił mi zdjęcie do dowodu. Wyglądam jak ktoś, komu bym nie pożyczył.'],
    ['sroka', 'Bartłomiej Sroka', 'm', 'listonosz', '0 1 3 1 0 2 3', 'Wie wszystko o wszystkich. Czyta tylko pocztówki, tak mówi.'],
    ['karim', 'Nadia Karimowa', 'k', 'aptekarka', '2 4 0 0 1 0 6', 'Sprzedała mi krople na serce i kazała mniej liczyć.'],
    ['brenn', 'Otto Brenner', 'm', 'drukarz', '0 0 6 3 1 0 4', 'Drukuje afisze na jarmark od 40 lat. Data zawsze zła.'],
    ['rivas', 'Consuelo Rivas', 'k', 'kucharka', '3 3 0 0 0 5 1', 'Gotuje dla stoczni. Stocznia tyje.'],
    ['dudek', 'Stefan Dudek', 'm', 'taksówkarz', '1 1 5 1 0 1 0', 'Zna skróty. Kosztują tyle samo co drogi.'],
    ['diallo', 'Amara Diallo', 'k', 'położna', '5 5 0 0 0 0 6', 'Połowa miasta zna ją od pierwszej minuty.'],
    ['pappas', 'Hektor Pappas', 'm', 'rybak', '3 1 1 2 0 1 3', 'Płaci w koronach albo w makrelach. Makrele nieoprocentowane.'],
    ['mroz', 'Wanda Mróz', 'k', 'emerytka, wdowa po kolejarzu', '0 3 6 0 1 0 5', 'Obrączka w dolnej szufladzie. Nie sprzedawać.'],
    ['raj', 'Radż Malhotra', 'm', 'handlarz herbatą', '4 2 0 2 0 0 7', 'Częstuje herbatą tak długo, aż się zgodzisz.'],
    ['novot', 'Klara Novotna', 'k', 'szewcowa', '0 6 3 0 0 0 4', 'Ma moje zelówki od zimy. Pewnie obie strony o tym pamiętają.'],
    ['gil', 'Tomasz Gil', 'm', 'murarz', '1 2 2 1 0 1 0', 'Mur za lombardem jest jego. Trochę krzywy, ale szczery.'],
    ['solh', 'Ingrid Solheim', 'k', 'weterynarka', '0 6 3 0 0 0 6', 'Wyleczyła kota sąsiadów. Szkoda.'],
    ['hadd', 'Samir Haddad', 'm', 'zegarmistrz', '3 1 1 3 1 0 5', 'Zegar na ratuszu chodzi dobrze, bo Samir go lubi.'],
    ['olsen', 'Greta Olsen', 'k', 'pszczelarka', '0 5 4 0 0 4 2', 'Miód w zastaw przyjąłem raz. Zjadłem zastaw.'],
    ['baca', 'Leon Baca', 'm', 'rzeźnik', '1 0 1 3 0 5 1', 'Ważyć po nim.'],
    ['tanabe', 'Yuki Tanabe', 'k', 'introligatorka', '1 4 0 0 1 0 7', 'Oprawiła ten zeszyt. Powiedziała, że przeżyje nas oboje.'],
    ['odon', 'Patrick O’Donnell', 'm', 'właściciel pubu', '0 2 4 2 0 0 4', 'Po dwudziestej nie podpisywać niczego w jego lokalu.'],
    ['ptak', 'Zofia Ptak', 'k', 'studentka', '1 5 3 0 2 0 2', 'Czytała tu za darmo, bo ciepło. Bystra.'],
    ['sowa', 'Marek Sowa', 'm', 'grabarz', '0 1 1 0 0 2 5', 'Jedyny, który mówi „do zobaczenia” i ma rację.'],
    ['cruz', 'Esperanza Cruz', 'k', 'nauczycielka tańca', '3 5 1 0 0 0 1', 'Uczyła mnie walca. Podłoga ucierpiała.'],
    ['kruk', 'Albin Kruk', 'm', 'kominiarz', '1 2 0 1 0 3 5', 'Przynosi szczęście i sadzę. Sadzę na pewno.'],
    ['adler', 'Miriam Adler', 'k', 'lekarka', '1 4 6 0 1 0 6', 'Kazała mi chodzić na spacery. Chodzę do lombardu.'],
    ['halmos', 'Wiktor Halmos', 'm', 'iluzjonista', '0 1 0 2 0 3 5', 'Zniknął mi z oczu z wpłatą. Wróciła w moim kapeluszu.'],
    ['bak', 'Honorata Bąk', 'k', 'praczka', '1 3 5 0 0 5 3', 'Zna wszystkie plamy w mieście i ich autorów.'],
    ['sand', 'Emil Sand', 'm', 'latarnik', '0 0 6 2 0 1 3', 'Schodzi na ląd dwa razy w roku. Raz do mnie.'],
    ['volk', 'Daria Wołkowa', 'k', 'motornicza tramwaju', '0 6 2 0 0 2 0', 'Punktualna co do minuty, bo tramwaj jej się boi.']
  ].forEach(([id, n, p, z, wyg, d]) => { OS[id] = { id, n, p, z, wyg: wyg.split(' ').map(Number), d }; });
  const LUDZIE = Object.keys(OS), im = id => OS[id].n, pl = (id, m, f) => (OS[id].p === 'k' ? f : m);

  // Charaktery: p = szansa oddania w terminie, tol = najwyższy procent, na jaki przystaje bez targów
  const CH = { solidny: { p: 0.95, tol: 20 }, zapominalski: { p: 0.8, tol: 20 }, marzyciel: { p: 0.6, tol: 30 }, kretacz: { p: 0.25, tol: 30 } };
  const NOTY = {
    solidny: ['Oddaje dzień przed terminem i przeprasza, że tak późno.', 'Wpłaty co do korony. Reszty nie bierze.', 'Pożyczać. Pyta o termin, zanim zapyta o kwotę.', 'Ma własny zeszyt i w nim mnie. Zgadza się.', 'Raz spóźnienie, o godzinę. Był pogrzeb.'],
    zapominalski: ['Płaci zawsze, tylko trzeba przypomnieć. Dwa razy.', 'Termin to dla tej osoby pora roku. Ale oddaje.', 'Odda, jak znajdzie. Znajduje.', 'Przyszła wpłata za marzec. Jest czerwiec.', 'Uczciwość pełna, kalendarz pusty.'],
    marzyciel: ['Dobre serce, złe pomysły. Trzeci interes w tym roku.', 'Wierzy w to, co mówi. To właśnie kłopot.', 'Plan na papierze piękny. Papier też mój.', 'Raz oddane, raz nie. Za każdym razem ze łzami.', 'Brać dobry zastaw, bo zapał stygnie.'],
    kretacz: ['Uśmiech za szeroki. Po uścisku dłoni policzyć palce.', 'Trzy adresy, żaden nie otwiera.', 'Przysięgał na zdrowie matki. Matka zaprzecza, że ma syna albo córkę.', 'Rzeczy przynosi ładne i cudze.', 'Obiecuje najpiękniej ze wszystkich. Nie pożyczać.']
  };
  // na co kto pożycza, gdy jest już bank
  const NACO = { kepa: 'nowy piec', moreau: 'remont sceny', benali: 'materiał na dwanaście płaszczy', lind: 'silnik do holownika', wilk: 'pianino do szkoły', osei: 'suszarnię do desek', zajac: 'szklarnię', hryc: 'podnośnik do aut', ferr: 'ekspres wielkości szafy', pak: 'lampy do zdjęć ślubnych', sroka: 'rower z hamulcami', karim: 'szafki do apteki', brenn: 'prasę do plakatów', rivas: 'kocioł na trzysta porcji', dudek: 'drugą taksówkę', diallo: 'gabinet z ogrzewaniem', pappas: 'nowe sieci', mroz: 'dach nad werandą', raj: 'skrzynię herbaty z Asamu', novot: 'skórę na zimowe buty', gil: 'betoniarkę', solh: 'stół dla dużych pacjentów', hadd: 'tokarkę do zębatek', olsen: 'dwadzieścia uli', baca: 'ladę chłodniczą', tanabe: 'gilotynę do papieru', odon: 'beczki, puste', ptak: 'rok studiów', sowa: 'nową łopatę i dach nad szopą', cruz: 'podłogę, która nie skrzypi', kruk: 'drabinę do wysokich kominów', adler: 'aparat rentgenowski', halmos: 'królika i skrzynię z podwójnym dnem', bak: 'pralnicę parową', sand: 'soczewkę do latarni', volk: 'kawalerkę przy zajezdni' };
  // ---- Wspólne ------------------------------------------------------------------------------------------------------------------------------------------------
  const wpis = (k, t, typ = '') => { const d = k.g.R.dz; d.unshift({ t, typ }); if (d.length > 60) d.pop(); };
  const zauf = (k, d) => { k.g.zauf = ogr(k.g.zauf + d, 0, 100); };
  const pamiec = (k, os, t, d = 0) => { const o = k.g.ludzie[os]; o.pam.push({ nr: k.nr, t }); if (o.pam.length > 6) o.pam.shift(); o.w = ogr(o.w + d, -5, 6); };
  const lubi = (k, os) => k.g.ludzie[os].w;
  const nota = (k, os) => { const o = k.g.ludzie[os]; return { dopisek: OS[os].d, ocena: NOTY[o.nota][o.nr], ch: o.nota }; };
  const losOs = (k, bez = []) => { const l = LUDZIE.filter(x => !bez.includes(x)); return wybierz(k, l); };
  const medalZ = (x, cel, sr, zl) => (x >= cel * zl ? 3 : x >= cel * sr ? 2 : 1);
  const zapiszWynik = (k, x) => { k.g.wyn = k.g.wyn.filter(w => w.nr !== k.nr); k.g.wyn.push(Object.assign({ nr: k.nr }, x)); };

  // =====================================================================================================================================================
  //  1. LOMBARD: rzecz na ladzie ma trzy miejsca do obejrzenia (oryginalność, stan, pochodzenie); chwil w tygodniu jest za mało na wszystko
  // =====================================================================================================================================================
  // [id rysunku, nazwa, rodzaj, wartość od–do bez wad]
  const RZECZY = [['zegarek', 'Zegarek kieszonkowy', 'z', 260, 520], ['pierscionek', 'Pierścionek z kamieniem', 'z', 280, 640], ['lancuszek', 'Łańcuszek', 'z', 180, 380], ['papierosnica', 'Papierośnica', 'z', 160, 340], ['medalion', 'Medalion', 'z', 150, 360],
    ['skrzypce', 'Skrzypce', 'i', 320, 760], ['akordeon', 'Akordeon', 'i', 300, 560], ['trabka', 'Trąbka', 'i', 220, 420], ['gitara', 'Gitara', 'i', 160, 380],
    ['aparat', 'Aparat fotograficzny', 'm', 220, 520], ['maszyna', 'Maszyna do pisania', 'm', 170, 360], ['szycie', 'Maszyna do szycia', 'm', 240, 460], ['radio', 'Radio lampowe', 'm', 150, 330], ['rower', 'Rower', 'm', 140, 320], ['lornetka', 'Lornetka okrętowa', 'm', 160, 340], ['gramofon', 'Gramofon', 'm', 200, 430],
    ['obraz', 'Obraz: statek w burzy', 's', 260, 820], ['szachy', 'Szachy z kości', 's', 180, 400], ['znaczki', 'Album ze znaczkami', 's', 200, 620], ['wazon', 'Wazon z porcelany', 's', 190, 520], ['sztucce', 'Srebrne sztućce', 's', 240, 560], ['globus', 'Globus', 's', 150, 340]];
  const MNO = { o: [1, 0.55, 0.12], s: [1, 0.75, 0.45], p: [1, 0] }, POLKA = 0.85;     // POLKA: tyle wartości przynosi zwykle sprzedaż na półce
  const MIEJSCA = { z: ['Próba', 'Mechanizm i oprawa', 'Grawer'], i: ['Sygnatura', 'Drewno i blacha', 'Futerał'], m: ['Tabliczka producenta', 'Wnętrze', 'Numer fabryczny'], s: ['Znak na spodzie', 'Powierzchnia', 'Nalepki z tyłu'] };
  const WIDAC = {
    z: [['Próba 750, wybita równo', 'Próba 333, wybita niechętnie', 'Złota farba odchodzi pod paznokciem'], ['Bez rysy', 'Porysowane, sprężyna zmęczona', 'W środku brakuje połowy części'], ['Inicjały klienta', 'Dedykacja: „Dla burmistrza od wdzięcznych”. Klient nie jest burmistrzem']],
    i: [['Podpis mistrza wypalony w drewnie', 'Fabryka, seria szkolna', 'Podpis mistrza na naklejce. Mistrz nie używał długopisu'], ['Zadbane, nastrojone', 'Pęknięcie sklejone porządnie', 'Klejone taśmą, w dwóch miejscach inną'], ['Imię klienta wyszyte w środku', 'Pieczątka filharmonii i numer inwentarza']],
    m: [['Tabliczka oryginalna, śruby też', 'Tańszy model w droższej obudowie', 'Na tabliczce literówka w nazwie firmy'], ['Naoliwione, chodzi', 'Chodzi, jeśli je poprosić', 'W środku mieszkała mysz'], ['Numer zgodny z kwitem', 'Numer spiłowany pilnikiem']],
    s: [['Znak wytwórni zgodny z katalogiem', 'Dobra kopia z epoki', 'Znak wytwórni namalowany wczoraj'], ['Stan jak z gabloty', 'Wyszczerbione od strony ściany', 'Sklejone z jedenastu kawałków'], ['Nalepka sklepu, rachunek w środku', 'Nalepka muzeum. Muzeum nie sprzedaje']]
  };
  const POWODY = ['Dach przecieka dokładnie nad łóżkiem.', 'Córka zdaje na akademię, opłata do piątku.', 'Piec zgasł i nie chce rozmawiać.', 'Trzeba wykupić towar, zanim zrobi to szwagier.', 'Weterynarz wystawił rachunek większy niż pies.', 'Wesele brata. Brat mówi, że skromne.', 'Łódź potrzebuje farby. Morze już próbuje jej burt.', 'Zaległy czynsz. Właściciel stoi na schodach.',
    'Nowe narzędzia. Stare pamiętają cesarza.', 'Bilet do matki, w jedną stronę drożej.', 'Szpital chce zaliczki.', 'Otwieram stoisko z rybą. Tym razem z lodem.', 'Zimowe buty dla trójki.', 'Mandat. Znak był za drzewem.', 'Nauczyciel fortepianu nie przyjmuje pierogów.', 'Pożyczka na spłatę pożyczki. Wiem, jak to brzmi.', 'Szyba w sklepie. Piłka była miejska.', 'Pogrzeb ciotki. Ciotka zostawiła rachunki.', 'Okulary. Tę kwotę odczytał mi syn.', 'Sezon zaczyna się za tydzień, a szyld jeszcze mokry.'];
  // Sprawy szczególne: dwie pieczątki, skutek wraca w dalszych rozdziałach
  const SPEC1 = {
    saks: { os: 'moreau', kto: 'Kupiec z miasta', t: 'Kupiec z miasta kładzie na ladzie 450 kr. Za saksofon Eliasza Moreau, który stoi tu od dziewięciu lat.', tak: 'Sprzedaj: +450 kr', nie: 'Saksofon zostaje', dz: ['Saksofon odjechał w bagażniku. W sklepie zrobiło się za cicho.', 'Kupiec zabrał pieniądze. Saksofon wrócił na półkę.'] },
    wanda: { os: 'mroz', t: 'Dziadek pożyczył mi 120 kr pod obrączkę. Oddałam 60. Mam drugie 60 i tyle.', tak: 'Oddaj obrączkę: +60 kr', nie: 'Obrączka na półkę (ok. 150 kr)', dz: ['Wanda Mróz wyszła z obrączką na palcu. Pasowała od razu.', 'Obrączka trafiła na wystawę. Wanda Mróz przechodzi drugą stroną ulicy.'] },
    zofia: { os: 'ptak', t: 'Potrzebuję 120 kr na opłatę za egzamin. W zastaw mam medal za pływanie. Jest z blachy.', tak: 'Daj 120 kr', nie: 'Medal zostaje u Zofii', dz: ['Medal za pływanie wisi teraz nad kasą. Drugie miejsce, żabka.', 'Zofia Ptak podziękowała za ciepły kąt i wyszła na deszcz.'] },
    voss: { os: 'sowa', kto: 'Pełnomocnik pana Vossa', t: 'Pan Voss upuści 150 kr z długu, jeśli dostanie 400 kr dziś. Gotówką. Pan Voss nie lubi niespodzianek.', tak: 'Zapłać 400 kr, cel spada o 550 kr', nie: 'Zapłacę w terminie', dz: ['Pełnomocnik przeliczył banknoty dwa razy i oba razy wyszło mu 400.', 'Pełnomocnik zapisał coś w notesie. Długo zapisywał.'] },
    kolek: { os: 'hadd', t: 'Te trzy zegarki po dziadku. Biorę wszystkie, 330 kr, i nie pytam, czemu jeden chodzi do tyłu.', tak: 'Sprzedaj: +330 kr', nie: 'Zegarki zostają', dz: ['Zegarki poszły do zegarmistrza. Tykanie też.', 'Zegarki tykają dalej, każdy po swojemu.'] },
    pokoj: { os: 'volk', t: 'Wynajmę pokój na zapleczu. 35 kr tygodniowo z góry. Wstaję o czwartej i nie na palcach.', tak: 'Wynajmij: +35 kr co tydzień, −1 chwila', nie: 'Pokój zajęty przez pudła', dz: ['Daria Wołkowa wniosła walizkę i budzik wielkości garnka.', 'Pudła zostały na zapleczu. Nie płacą.'] }
  };
  const OFERTY1 = [10, 20, 30];
  const wart = r => r.w * MNO.o[r.c[0]] * MNO.s[r.c[1]];
  const zakres = s => { const o = s.wid[0] ? [MNO.o[s.rz.c[0]]] : MNO.o, t = s.wid[1] ? [MNO.s[s.rz.c[1]]] : MNO.s; return [okr(s.rz.w * Math.min(...o) * Math.min(...t)), okr(s.rz.w * Math.max(...o) * Math.max(...t))]; };
  function nowaRzecz(k, ch, wMax = 9999) {
    const z = KG.POZIOMY[k.poz].nr * 0.03, l = RZECZY.filter(x => x[3] < wMax), [id, n, r, a, b] = wybierz(k, l);
    const o = zWag(k, ch === 'kretacz' ? [[0, 0.3], [1, 0.25], [2, 0.45]] : [[0, 0.72 - z], [1, 0.18], [2, 0.1 + z]]), s = zWag(k, [[0, 0.45], [1, 0.4], [2, 0.15]]), p = szansa(k, ch === 'kretacz' ? 0.4 : 0.05) ? 1 : 0;
    return { id, n, r, w: okr(rzut(k, a, b)), c: [o, s, p] };
  }
  function klient1(k, zajeci) {
    const os = losOs(k, zajeci), ch = k.g.ludzie[os].ch, rz = nowaRzecz(k, ch), prosi = okr(rz.w * (0.42 + los(k) * 0.48));
    return { typ: 'zastaw', os, rz, wid: [0, 0, 0], prosi, min: okr(prosi * (0.6 + los(k) * 0.25)), minZn: 0, zesz: 0, tol: CH[ch].tol, pow: wybierz(k, POWODY), proba: 0, dec: null };
  }
  const zacznij1 = k => {
    const X = L.r1, spec = tasuj(k, Object.keys(SPEC1)).slice(0, 4), tyg = tasuj(k, [2, 3, 4, 5, 6]).slice(0, 4).sort();
    k.g.R = { t: 'lombard', tydz: 0, ile: X.tyg, kasa: X.kasa, ch: 0, chMax: p4(k, X.chwile), czynsz: p4(k, X.czynsz), cel: p4(k, X.cel), kol: [], i: 0, um: [], pol: [], spec: spec.map((id, i) => [id, tyg[i]]), dz: [], najem: 0, odd: 0, prz: 0 };
    for (let i = 0; i < 3; i++) k.g.R.pol.push({ rz: { id: 'zegarek', n: ['Zegarek, który chodzi do tyłu', 'Zegarek kolejarza', 'Zegarek bez wskazówki'][i], r: 'z', w: [120, 170, 90][i], c: [0, 0, 0], dz: 1 }, os: null, kw: 0 });
    wpis(k, 'Dziadek zostawił lombard, 1500 kr w puszce po herbacie i dług u pana Vossa.'); tydzien1(k);
  };
  function tydzien1(k) {
    const R = k.g.R; R.tydz++; R.ch = R.chMax - (R.najem ? 1 : 0); R.kol = []; R.i = 0;
    // powroty: kto miał termin w tym tygodniu
    for (const u of R.um.filter(x => x.do <= R.tydz)) {
      const o = k.g.ludzie[u.os], p = CH[o.ch].p - (u.st === 20 ? 0.05 : u.st === 30 ? 0.14 : 0) + (u.tyg >= 4 ? 0.04 : 0) - (u.kw > wart(u.rz) ? 0.12 : 0) + (u.odr ? 0.1 : 0) + (k.g.zauf - 50) / 400;
      R.um.splice(R.um.indexOf(u), 1); o.zn = 1;
      if (szansa(k, p)) { const z = Math.round(u.kw * u.st / 100); R.kasa += u.kw + z; R.odd++; o.nota = o.ch; wpis(k, `${im(u.os)} oddaje ${kr(u.kw + z)} i odbiera swoje: ${u.rz.n.toLowerCase()}.`, 'dobry'); pamiec(k, u.os, 'pożyczka z lombardu oddana w terminie', 1); zauf(k, 0.5); }
      else if (!u.odr && o.ch !== 'kretacz' && szansa(k, 0.65)) R.kol.push({ typ: 'odr', os: u.os, u, dec: null, pow: wybierz(k, ['Dwa tygodnie. Nie więcej. Może trochę więcej.', 'Pieniądze są, tylko jeszcze nie u mnie.', 'Szef płaci w piątek. Nie powiedział, w który.', 'Mam połowę i dobre chęci.']) });
      else { R.pol.push({ rz: u.rz, os: u.os, kw: u.kw }); R.prz++; wpis(k, `${im(u.os)} nie przychodzi. Na półkę trafia: ${u.rz.n.toLowerCase()}.`, 'zly'); pamiec(k, u.os, `zastaw przepadł: ${u.rz.n.toLowerCase()}`, -1); }
    }
    // policja po rzeczy kradzione
    for (const zb of [R.um, R.pol]) for (const x of zb.filter(y => y.rz.c[2])) if (szansa(k, 0.5)) { zb.splice(zb.indexOf(x), 1); wpis(k, `Policja zabrała: ${x.rz.n.toLowerCase()}. Rzecz była kradziona. Strata ${kr(x.kw)}.`, 'zly'); zauf(k, -1); if (x.os) { k.g.ludzie[x.os].nota = 'kretacz'; k.g.ludzie[x.os].zn = 1; } }
    // półka
    if (R.tydz > 1) for (const x of R.pol.slice()) if (szansa(k, 0.5)) { const c = okr(wart(x.rz) * (POLKA - 0.1 + los(k) * 0.2), 5); R.pol.splice(R.pol.indexOf(x), 1); R.kasa += c; wpis(k, `Sprzedane z półki: ${x.rz.n.toLowerCase()} za ${kr(c)}.`, 'dobry'); }
    if (R.najem) R.kasa += 35;
    const sp = R.spec.find(x => x[1] === R.tydz); if (sp) R.kol.push({ typ: 'spec', id: sp[0], os: SPEC1[sp[0]].os, dec: null });
    const zaj = R.kol.map(x => x.os).concat(R.um.map(x => x.os)); for (let i = 0; i < L.r1.klienci; i++) { const s = klient1(k, zaj); zaj.push(s.os); R.kol.push(s); }
  }
  const majatek1 = R => R.kasa + suma(R.um, x => x.kw);
  const obecny = R => (R.kol && R.kol[R.i]) || null;
  const nast1 = R => { const l = R.kol.length; for (let j = 1; j <= l; j++) { const n = (R.i + j) % l; if (!R.kol[n].dec) { R.i = n; return; } } };
  const M1 = {
    wezwij1(k, i) { const R = k.g.R; if (!R.kol[i] || R.kol[i].dec) return zle('Ta sprawa jest już załatwiona.'); R.i = i; return dobrze(); },
    lupa(k, i) { const R = k.g.R, s = obecny(R); if (!s || s.typ !== 'zastaw' || s.dec) return zle('Nie ma czego oglądać.'); if (s.wid[i]) return zle('To miejsce już obejrzane.'); if (R.ch < 1) return zle('Nie ma już wolnych chwil w tym tygodniu.'); R.ch--; s.wid[i] = 1; return dobrze(WIDAC[s.rz.r][i][s.rz.c[i]]); },
    zapytaj(k) { const R = k.g.R, s = obecny(R); if (!s || s.typ !== 'zastaw' || s.minZn) return zle('Już wiadomo, ile potrzebuje.'); if (R.ch < 1) return zle('Nie ma już wolnych chwil w tym tygodniu.'); R.ch--; s.minZn = 1; return dobrze(`Wystarczy ${kr(s.min)}.`); },
    zeszyt1(k) { const R = k.g.R, s = obecny(R); if (!s || s.dec || s.zesz) return zle('Zeszyt jest już otwarty na tej stronie.'); if (R.ch < 1) return zle('Nie ma już wolnych chwil w tym tygodniu.'); R.ch--; s.zesz = 1; return dobrze(nota(k, s.os).ocena); },
    oferta(k, kw, st, tyg) {
      const R = k.g.R, s = obecny(R); kw = Math.round(kw); if (!s || s.typ !== 'zastaw' || s.dec) return zle('Przy okienku nikogo nie ma.'); if (!OFERTY1.includes(st) || ![2, 3, 4].includes(tyg) || !(kw >= 10)) return zle('Wypełnij kwit do końca.'); if (kw > R.kasa) return zle('W puszce nie ma tyle pieniędzy.');
      if (kw < s.min || st > s.tol) { s.proba++; if (s.proba >= 2) { s.dec = 'wyszedl'; wpis(k, `${im(s.os)} zabiera rzecz i wychodzi.`, ''); nast1(R); return dobrze('Klient wychodzi.', { odmowa: 1, koniec: 1 }); } return dobrze(kw < s.min ? 'Za mało. Z tym nie mam po co wracać do domu.' : 'Za taki procent to ja wolę pożyczyć od rodziny. A nie lubię rodziny.', { odmowa: 1 }); }
      R.kasa -= kw; s.dec = 'pozyczka'; s.kw = kw; R.um.push({ os: s.os, rz: s.rz, wid: s.wid, kw, st, tyg, do: R.tydz + tyg, odr: 0 }); wpis(k, `${im(s.os)}: ${kr(kw)} na ${st}%, termin: tydzień ${R.tydz + tyg}. Zastaw: ${s.rz.n.toLowerCase()}.`); nast1(R); return dobrze('Zgoda.', { zgoda: 1 });
    },
    odmow1(k) {
      const R = k.g.R, s = obecny(R); if (!s || s.dec) return zle('Przy okienku nikogo nie ma.');
      if (s.typ === 'spec') return szczegolna(k, false);
      if (s.typ === 'odr') { s.dec = 'nie'; R.pol.push({ rz: s.u.rz, os: s.os, kw: s.u.kw }); R.prz++; zauf(k, -1.5); pamiec(k, s.os, `odmowa odroczenia, przepadł zastaw: ${s.u.rz.n.toLowerCase()}`, -2); wpis(k, `${im(s.os)} wychodzi bez słowa. Zastaw idzie na półkę.`); }
      else { s.dec = 'odmowa'; if (!s.rz.c[2] && s.rz.c[0] < 2) zauf(k, -0.7); wpis(k, `${im(s.os)}: odmowa.`); }
      nast1(R); return dobrze('Odmowa.');
    },
    zgoda1(k) {
      const R = k.g.R, s = obecny(R); if (!s || s.dec) return zle('Przy okienku nikogo nie ma.'); if (s.typ === 'spec') return szczegolna(k, true); if (s.typ !== 'odr') return zle('Tu trzeba wypełnić kwit.');
      const o = Math.round(s.u.kw * s.u.st / 100); s.dec = 'tak'; R.kasa += o; R.um.push(Object.assign({}, s.u, { do: R.tydz + 2, odr: 1 })); zauf(k, 1); pamiec(k, s.os, pl(s.os, 'dostał', 'dostała') + ' dwa dodatkowe tygodnie', 1); wpis(k, `${im(s.os)} płaci odsetki ${kr(o)} i dostaje dwa tygodnie.`); nast1(R); return dobrze('Odroczone.');
    },
    policja1(k) { const R = k.g.R, s = obecny(R); if (!s || s.typ !== 'zastaw' || s.dec) return zle('Nie ma sprawy dla policji.'); if (!(s.wid[2] && s.rz.c[2])) return zle('Najpierw znajdź ślad, że rzecz jest kradziona.'); s.dec = 'policja'; R.kasa += 60; zauf(k, 1); const o = k.g.ludzie[s.os]; o.nota = 'kretacz'; o.zn = 1; pamiec(k, s.os, `policja zabrała kradziony zastaw: ${s.rz.n.toLowerCase()}`, -2); wpis(k, 'Policja odbiera rzecz i zostawia 60 kr nagrody. Kwit w trzech kopiach.', 'dobry'); nast1(R); return dobrze('Policja już idzie.'); },
    wyprzedaj(k, i) { const R = k.g.R, x = R.pol[i]; if (!x) return zle('Nie ma tego na półce.'); const c = okr(wart(x.rz) * 0.6, 5); R.pol.splice(i, 1); R.kasa += c; wpis(k, `Wyprzedaż: ${x.rz.n.toLowerCase()} za ${kr(c)}.`); return dobrze(`Sprzedane za ${kr(c)}.`); },
    koniec1(k) {
      const R = k.g.R; for (const s of R.kol) if (!s.dec) { if (s.typ === 'odr') { R.i = R.kol.indexOf(s); M1.odmow1(k); } else if (s.typ === 'spec') { R.i = R.kol.indexOf(s); szczegolna(k, false); } else { s.dec = 'brak'; zauf(k, -0.7); } }
      R.kasa -= R.czynsz; while (R.kasa < 0 && R.pol.length) M1.wyprzedaj(k, 0);
      if (R.kasa < 0 && !R.zal) { R.zal = 1; R.cel += Math.round(-R.kasa) + 100; wpis(k, `Zabrakło na czynsz. Pan Voss dopisał ${kr(-R.kasa + 100)} do długu. Drugi raz nie dopisze.`, 'zly'); R.kasa = 0; }
      if (R.kasa < 0) return KG.porazka(k, 'Zabrakło na czynsz. Pan Voss wymienił zamek, zanim skończyło się zdanie.'), dobrze();
      if (R.tydz < R.ile) { tydzien1(k); return dobrze(`Tydzień ${R.tydz}.`); }
      const m = majatek1(R); zapiszWynik(k, { m, odd: R.odd, prz: R.prz }); if (m >= R.cel) KG.wygrana(k, medalZ(m, R.cel, 1.12, 1.25), `Pan Voss dostaje swoje, lombard zostaje. W puszce i na kwitach jest ${kr(m)}, a dziadek na zdjęciu wygląda na mniej zmartwionego.`); else KG.porazka(k, `Kasa i pożyczki to ${kr(m)}, a pan Voss czeka na ${kr(R.cel)}. Kamienica zmienia właściciela, a lombard adres.`); return dobrze();
    }
  };
  function szczegolna(k, tak) {
    const R = k.g.R, s = obecny(R), S = SPEC1[s.id], g = k.g; if (s.id === 'zofia' && tak && R.kasa < 120) return zle('W puszce nie ma tyle pieniędzy.'); if (s.id === 'voss' && tak && R.kasa < 400) return zle('W puszce nie ma 400 kr.');
    s.dec = tak ? 'tak' : 'nie'; g.slady[s.id] = tak ? 1 : 0; wpis(k, S.dz[tak ? 0 : 1]);
    if (s.id === 'saks') { if (tak) { R.kasa += 450; pamiec(k, 'moreau', 'jego saksofon sprzedano obcemu', -4); zauf(k, -3); } else { pamiec(k, 'moreau', 'saksofon czekał na niego w lombardzie', 3); zauf(k, 2); } }
    if (s.id === 'wanda') { if (tak) { R.kasa += 60; pamiec(k, 'mroz', 'odzyskała obrączkę po mężu', 4); zauf(k, 3); } else { R.pol.push({ rz: { id: 'pierscionek', n: 'Obrączka', r: 'z', w: 175, c: [0, 0, 0] }, os: null, kw: 0 }); pamiec(k, 'mroz', 'jej obrączka trafiła na wystawę', -4); zauf(k, -3); } }
    if (s.id === 'zofia') { if (tak) { R.kasa -= 120; pamiec(k, 'ptak', 'dostała 120 kr na egzamin pod blaszany medal', 5); zauf(k, 1); } else pamiec(k, 'ptak', 'nie dostała pieniędzy na egzamin', -2); }
    if (s.id === 'voss' && tak) { R.kasa -= 400; R.cel -= 550; }
    if (s.id === 'kolek' && tak) { R.pol = R.pol.filter(x => !x.rz.dz); R.kasa += 330; pamiec(k, 'hadd', 'kupił trzy zegarki po dziadku', 1); }
    if (s.id === 'pokoj' && tak) { R.najem = 1; R.kasa += 35; pamiec(k, 'volk', 'mieszka na zapleczu banku', 2); }
    nast1(R); return dobrze(S.dz[tak ? 0 : 1]);
  }
  const cele1 = k => { const R = k.g.R, m = majatek1(R); return [{ t: 'Kasa i pożyczki dla pana Vossa', jest: Math.round(m), cel: R.cel, ok: m >= R.cel }, { t: 'Tydzień', jest: R.tydz, cel: R.ile, tekst: `${R.tydz} z ${R.ile}`, p: R.tydz / R.ile }]; };
  function bot1(k) {
    const R = k.g.R;
    while (!k.wynik) {
      for (let n = 0; n < 30 && R.kol.some(s => !s.dec); n++) {
        if (obecny(R).dec) nast1(R); const s = obecny(R), zost = R.kol.filter(x => !x.dec && x.typ === 'zastaw').length;
        if (s.typ === 'odr') { const c = nota(k, s.os).ch; (c === 'kretacz' || c === 'marzyciel' && wart(s.u.rz) * POLKA > s.u.kw * 1.15 ? M1.odmow1 : M1.zgoda1)(k); continue; }
        if (s.typ === 'spec') { const t = { saks: 0, wanda: 1, zofia: R.kasa > 600, voss: R.kasa > 750, kolek: 1, pokoj: 1 }[s.id]; if (!(t ? M1.zgoda1(k) : M1.odmow1(k)).ok) M1.odmow1(k); continue; }
        const mozna = () => R.ch > 0 && R.ch / Math.max(1, zost) >= 1; if (mozna()) M1.lupa(k, 0);
        if (s.wid[0] && s.rz.c[0] === 2 || s.prosi > R.kasa && s.prosi * 0.6 > R.kasa) { M1.odmow1(k); continue; }
        if (R.ch > 0 && !s.wid[1] && R.ch / Math.max(1, zost) >= 0.8) M1.lupa(k, 1); if (R.ch / Math.max(1, zost) > 1.4 && !k.g.ludzie[s.os].zn) M1.zeszyt1(k); const c = s.zesz || k.g.ludzie[s.os].zn ? nota(k, s.os).ch : null;
        if (c === 'kretacz' && !s.wid[2]) { if (R.ch > 0) M1.lupa(k, 2); if (!s.wid[2]) { M1.odmow1(k); continue; } }
        if (s.wid[2] && s.rz.c[2]) { M1.policja1(k); continue; }
        if (R.ch / Math.max(1, zost) > 1.2 && !s.wid[1]) M1.lupa(k, 1);
        const [a, b] = zakres(s), sr = (a + b * 2) / 3, w = (s.wid[0] && s.wid[1] ? a : sr) * POLKA, p = c ? CH[c].p : 0.78;
        // tyle, żeby mimo ryzyka zostało na plus; gdy za mało dla klienta, trzeba się rozstać
        let kw = Math.min(s.prosi, Math.max(0, R.kasa - R.czynsz)); const st = c === 'marzyciel' || c === 'kretacz' ? 30 : 20, ev = x => p * x * st / 100 + (1 - p) * (w - x); while (kw > s.prosi * 0.55 && ev(kw) < 6) kw -= 10;
        if (ev(kw) < 4 || kw < 10) { M1.odmow1(k); continue; } const tyg = R.ile - R.tydz <= 2 ? 2 : 2; let o = M1.oferta(k, kw, st, tyg); if (!o.ok) { M1.odmow1(k); continue; }
        if (o.odmowa && !o.koniec) { kw = Math.min(R.kasa, s.prosi); if (ev(kw) < 0) M1.odmow1(k); else { o = M1.oferta(k, kw, 20, tyg); if (!s.dec) M1.odmow1(k); } }
      }
      M1.koniec1(k);
    }
  }

  // =====================================================================================================================================================
  //  2. SZYLD: kalendarz terminów. Każda karta interesu to kwota wchodząca lub wychodząca w konkretnym tygodniu; kasa nie może zejść poniżej zera
  // =====================================================================================================================================================
  const STOPY_P = [3, 5, 7], STOPY_W = [0.3, 0.6, 1];      // procent za tydzień: pożyczki i wkłady terminowe (wkłady na żądanie dostają połowę)
  const ZAKUPY2 = {
    szyld: { n: 'Szyld', c: 500, op: 'jedna karta więcej co tydzień' }, sejf: { n: 'Sejf pancerny', c: 700, op: 'wypłaty na żądanie o jedną trzecią mniejsze' },
    kasjerka: { n: 'Kasjerka Halina Wąs', c: 0, op: '2 chwile więcej, pensja 60 kr co tydzień' }, kawa: { n: 'Poczekalnia z kawą', c: 250, op: 'wkłady częściej zostają na kolejny termin' }
  };
  const KALENDARZ = {
    jarmark: { n: 'Jarmark', op: 'ludzie wypłacą ok. 35% wkładów na żądanie', av: 0.35 }, plotka: { n: 'Plotka o rozwodzie w ratuszu', op: 'nikt nie wie, co to ma do banku, ale wypłacą ok. 25%', av: 0.25 },
    wyplaty: { n: 'Wypłaty w stoczni', op: 'dwie dodatkowe karty wkładów', av: 0.02, wk: 2 }, strajk: { n: 'Strajk w porcie', op: 'pożyczki z tego tygodnia wrócą tydzień później', av: 0.12, st: 1 },
    kontrola: { n: 'Kontrola nadzoru', op: 'kasa co najmniej 20% wkładów albo 350 kr kary', av: 0.08, ko: 1 }, zniwa: { n: 'Koniec żniw', op: 'dwie dodatkowe karty pożyczek', av: 0.05, po: 2 }
  };
  const CELE2 = ['remont kuchni', 'stado kaczek', 'wóz z dachem', 'maszynę do lodów', 'nowe okna', 'dwa krzesła dentystyczne', 'dach nad stodołą', 'wesele na sto osób', 'studnię, tym razem z wodą', 'używany motocykl', 'spłatę szwagra', 'piec kaflowy', 'budkę z zapiekankami', 'kurs żeglarski', 'meble po ciotce', 'fortepian na trzecie piętro', 'płot od strony sąsiada', 'warsztat rowerowy', 'leczenie zębów, wszystkich', 'garaż na coś, co dopiero kupię', 'sad wiśniowy', 'dwie krowy i radio', 'obiektyw do nieba', 'strych do zamieszkania'];
  const SKAD2 = ['pieniądze spod materaca', 'spadek po stryju', 'zwrot podatku, nikt nie wie za co', 'oszczędności z puszki', 'wygrana na loterii parafialnej', 'odprawa ze stoczni', 'pieniądze na czarną godzinę', 'posag, jeszcze bez narzeczonego', 'sprzedany motocykl', 'utarg z sezonu'];
  const avist = R => suma(R.av, x => x.kw), termin = R => suma(R.wk, x => x.kw), pozyczek = R => suma(R.po, x => x.kw);
  const wklady2 = R => avist(R) + termin(R), kapital2 = R => R.kasa + pozyczek(R) - wklady2(R) - suma(R.rat, x => x.zw);
  const szansa2 = (dl, r, tyg, doch) => { const b = dl * (1 + r * tyg / 100) / (doch * tyg); return { b, p: b <= 0.4 ? 0.985 : b <= 0.6 ? 0.965 : b <= 0.8 ? 0.88 : b <= 1 ? 0.62 : 0.35 }; };
  function karta2(k, typ, zaj) {
    const R = k.g.R, os = losOs(k, zaj), g = k.g; zaj.push(os);
    if (typ === 'po') { const kw = okr(rzut(k, 45, 150 + R.tydz * 12) * 10, 50), tyg = rzut(k, 2, 5), r = STOPY_P[R.sp], b = zWag(k, [[[0.35, 4], [0.55, 4], [0.75, 2], [1, 2]], [[0.35, 3], [0.55, 3.5], [0.75, 3], [1, 3.5]], [[0.35, 1.5], [0.55, 2.5], [0.75, 3.5], [1, 5]]][R.sp]) * (0.92 + los(k) * 0.16); return { typ, os, kw, tyg, r, doch: okr(kw * (1 + r * tyg / 100) / (b * tyg)), cel: NACO[os], dec: null, zesz: g.ludzie[os].zn ? 1 : 0 }; }
    const na = szansa(k, 0.42), tyg = na ? 0 : wybierz(k, [2, 3, 3, 4, 5, 6]); return { typ, os, kw: okr(rzut(k, 30, 115 + R.tydz * 11) * 10 * (0.85 + R.sw * 0.15), 50), tyg, r: na ? STOPY_W[R.sw] / 2 : STOPY_W[R.sw], cel: wybierz(k, SKAD2), dec: null };
  }
  const zacznij2 = k => {
    const X = L.r2, w = k.g.wyn.find(x => x.nr === 1), ile = X.tyg, zd = tasuj(k, Object.keys(KALENDARZ)).slice(0, 4), kal = {}, tyg = tasuj(k, [3, 4, 5, 6, 7, 8, 9]).slice(0, 4); zd.forEach((z, i) => { kal[tyg[i]] = z; }); if (!zd.includes('jarmark')) kal[tyg[0]] = 'jarmark';
    k.g.R = { t: 'szyld', tydz: 0, ile, kasa: p4(k, X.kasa) + (w && w.m > 2600 ? 200 : 0), chMax: p4(k, X.chwile), ch: 0, sp: 1, sw: 1, po: [], wk: [], av: [], rat: [], ratIle: 0, kal, kup: {}, karty: [], dz: [], celW: p4(k, X.wklady), celK: p4(k, X.kapital), rez: X.rezerwa, proc: 0 };
    wpis(k, 'Lombard spłacony. Nadzór przysyła warunki licencji: sejf, szyld, wkłady i kapitał.'); tydzien2(k);
  };
  function tydzien2(k) {
    const R = k.g.R, g = k.g; R.tydz++; const z = KALENDARZ[R.kal[R.tydz]];
    // pożyczki wracają (przy strajku tydzień później), potem wkłady z terminem, potem wypłaty na żądanie
    if (z && z.st) R.po.forEach(x => { if (x.do === R.tydz) x.do++; });
    for (const x of R.po.filter(y => y.do <= R.tydz)) {
      const o = g.ludzie[x.os], p = szansa2(x.kw, x.r, x.tyg, x.doch).p * ({ solidny: 1.03, zapominalski: 1, marzyciel: 0.88, kretacz: 0.5 })[o.ch]; o.zn = 1;
      if (!x.poz && o.ch === 'zapominalski' && szansa(k, 0.35)) { x.do++; x.poz = 1; o.nota = o.ch; wpis(k, `${im(x.os)} przyjdzie za tydzień. Kalendarz się skończył.`); continue; }
      R.po.splice(R.po.indexOf(x), 1); if (szansa(k, p)) { const c = Math.round(x.kw * (1 + x.r * x.tyg / 100)); R.kasa += c; o.nota = o.ch; wpis(k, `${im(x.os)} spłaca ${kr(c)}.`, 'dobry'); pamiec(k, x.os, `kredyt na ${x.cel} spłacony`, 1); }
      else { const c = okr(x.kw * 0.35); R.kasa += c; wpis(k, `${im(x.os)} nie spłaca. Z ${kr(x.kw)} udało się odzyskać ${kr(c)}.`, 'zly'); pamiec(k, x.os, `kredyt na ${x.cel} niespłacony`, -1); }
    }
    for (const x of R.wk.filter(y => y.do <= R.tydz)) {
      const od = Math.round(x.kw * x.r * x.tyg / 100), p = 0.3 + (R.kup.kawa ? 0.2 : 0) + R.sw * 0.1 + (g.zauf - 50) / 250; R.proc += od;
      if (szansa(k, p)) { R.kasa -= od; x.do = R.tydz + x.tyg; x.r = STOPY_W[R.sw]; wpis(k, `${im(x.os)} bierze odsetki ${kr(od)} i zostawia ${kr(x.kw)} na kolejne ${odmiana(x.tyg, 'tydzień', x.tyg + ' tygodnie', x.tyg + ' tygodni')}.`, 'dobry'); }
      else { R.wk.splice(R.wk.indexOf(x), 1); R.kasa -= x.kw + od; wpis(k, `${im(x.os)} odbiera wkład: ${kr(x.kw + od)}.`); }
    }
    const f = (z ? z.av : 0.05 + los(k) * 0.08) * (z ? 0.85 + los(k) * 0.3 : 1) * (R.kup.sejf ? 0.67 : 1), wyp = okr(avist(R) * f);
    if (avist(R)) { const s = avist(R), od = Math.round(s * STOPY_W[R.sw] / 200); R.av.forEach(x => { x.kw = Math.round(x.kw * (1 - wyp / s)); }); R.av = R.av.filter(x => x.kw > 9); R.kasa -= wyp + od; R.proc += od; wpis(k, `${z ? z.n + '. ' : ''}Wypłaty na żądanie: ${kr(wyp)}.`, wyp > s * 0.2 ? 'zly' : ''); }
    for (const x of R.rat.filter(y => y.do <= R.tydz)) { R.rat.splice(R.rat.indexOf(x), 1); R.kasa -= x.zw; wpis(k, `Meridian odbiera pożyczkę ratunkową: ${kr(x.zw)}.`, 'zly'); }
    if (z && z.ko) { if (R.kasa < wklady2(R) * 0.2) { R.kasa -= 350; zauf(k, -3); wpis(k, 'Kontrola: za mało gotówki. Kara 350 kr i spojrzenie znad okularów.', 'zly'); } else { zauf(k, 3); wpis(k, 'Kontrola przeliczyła kasę. Zgadza się. Inspektorka Brandt wypiła herbatę.', 'dobry'); } }
    ratuj2(k); if (k.wynik) return; if (R.tydz > R.ile) { oblicz2(k); return; }
    R.ch = R.chMax + (R.kup.kasjerka ? 2 : 0); const zaj = R.po.map(x => x.os).concat(R.wk.map(x => x.os)).slice(-22), n = 6 + (R.kup.szyld ? 1 : 0); R.karty = [];
    const wag = [['po', 5 - R.sp], ['wk', 2.4 + R.sw * 0.8 + (g.zauf - 50) / 40]], typy = ['po', 'wk']; for (let i = 2; i < n; i++) typy.push(zWag(k, wag)); for (let i = 0; i < ((z && z.wk) || 0); i++) typy.push('wk'); for (let i = 0; i < ((z && z.po) || 0); i++) typy.push('po');
    for (const t of tasuj(k, typy)) R.karty.push(karta2(k, t, zaj));
  }
  function ratuj2(k) {
    const R = k.g.R; if (R.kasa >= 0) return; const brak = Math.ceil(-R.kasa / 100) * 100 + 100; R.ratIle++;
    if (R.ratIle >= 3) { KG.porazka(k, `W kasie brakuje ${kr(-R.kasa)}, a Meridian trzeci raz nie pożyczy. Na papierze bank jest bogaty. Ludzie przy okienku nie przyszli po papier.`); return; }
    R.kasa += brak; R.rat.push({ zw: Math.round(brak * 1.25), do: R.tydz + 2 }); zauf(k, -6); wpis(k, `Kasa pusta. Meridian pożycza ${kr(brak)}, za dwa tygodnie chce ${kr(Math.round(brak * 1.25))}. Zostaje ${2 - R.ratIle ? 'jeszcze jeden taki telefon' : 'zero takich telefonów'}.`, 'zly');
  }
  // prognoza na kolejne tygodnie: znane terminy oraz spodziewane wypłaty na żądanie; dod = rozpatrywana karta
  function prognoza(k, dod) {
    const R = k.g.R, w = []; let kasa = R.kasa, av = avist(R); const po = R.po.slice(), wk = R.wk.slice();
    if (dod) { if (dod.typ === 'po') { kasa -= dod.kw; po.push(Object.assign({ do: R.tydz + dod.tyg }, dod)); } else { kasa += dod.kw; if (dod.tyg) wk.push(Object.assign({ do: R.tydz + dod.tyg }, dod)); else av += dod.kw; } }
    for (let t = R.tydz + 1; t <= R.tydz + 6; t++) {
      const zn = t <= R.tydz + (k.poz === 'latwy' ? 9 : 2) ? KALENDARZ[R.kal[t]] : null, st = zn && zn.st, pop = KALENDARZ[R.kal[t - 1]], wp = [], wy = [];
      for (const x of po) if (x.do === t && !st || x.do === t - 1 && pop && pop.st && t - 1 > R.tydz && t - 1 <= R.tydz + 2) wp.push({ os: x.os, kw: Math.round(x.kw * (1 + x.r * x.tyg / 100)), n: dod && x.kw === dod.kw && x.os === dod.os });
      for (const x of wk) if (x.do === t) wy.push({ os: x.os, kw: Math.round(x.kw * (1 + x.r * x.tyg / 100)), n: dod && x.kw === dod.kw && x.os === dod.os });
      const na = Math.round(av * (zn ? zn.av : 0.09) * (R.kup.sejf ? 0.67 : 1)); av -= na; for (const x of R.rat) if (x.do === t) wy.push({ os: null, kw: x.zw }); const pen = L.r2.pensje + (R.kup.kasjerka ? 60 : 0);
      kasa += suma(wp, x => x.kw) - suma(wy, x => x.kw) - na - pen; w.push({ t, wp, wy, na, pen, kasa: Math.round(kasa), zd: zn ? zn.n : null, op: zn ? zn.op : null });
    }
    return w;
  }
  const M2 = {
    karta(k, i) {
      const R = k.g.R, s = R.karty[i]; if (!s || s.dec) return zle('Ta karta jest już rozpatrzona.'); if (R.ch < 1) return zle('Nie ma już wolnych chwil w tym tygodniu.');
      if (s.typ === 'po' && s.kw > R.kasa) return zle('W kasie nie ma tyle pieniędzy.'); R.ch--; s.dec = 'tak'; const od = { os: s.os, kw: s.kw, tyg: s.tyg, r: s.r, do: R.tydz + s.tyg, cel: s.cel, doch: s.doch };
      if (s.typ === 'po') { R.kasa -= s.kw; R.po.push(od); wpis(k, `Pożyczka: ${im(s.os)}, ${kr(s.kw)} na ${s.cel}.`); } else { R.kasa += s.kw; (s.tyg ? R.wk : R.av).push(od); pamiec(k, s.os, 'trzyma u nas oszczędności', 1); wpis(k, `Wkład: ${im(s.os)}, ${kr(s.kw)} ${s.tyg ? `na ${s.tyg} tyg.` : 'na żądanie.'}`); }
      return dobrze(s.typ === 'po' ? 'Umowa podpisana.' : 'Wkład przyjęty.');
    },
    zeszyt2(k, i) { const R = k.g.R, s = R.karty[i]; if (!s || s.zesz) return zle('To już sprawdzone.'); if (R.ch < 1) return zle('Nie ma już wolnych chwil w tym tygodniu.'); R.ch--; s.zesz = 1; return dobrze(nota(k, s.os).ocena); },
    stopa(k, co, i) { const R = k.g.R; if (i < 0 || i > 2) return zle('Nie ma takiej stopy.'); R[co === 'po' ? 'sp' : 'sw'] = i; return dobrze('Nowa kartka na drzwiach. Zadziała od następnego tygodnia.'); },
    kup2(k, co) { const R = k.g.R, X = ZAKUPY2[co]; if (R.kup[co]) return zle('To już jest.'); if (R.kasa < X.c) return zle('W kasie nie ma tyle pieniędzy.'); R.kasa -= X.c; R.kup[co] = 1; if (co === 'kasjerka') R.ch += 2; wpis(k, { szyld: 'Szyld wisi. Trochę krzywo, ale widać z rynku.', sejf: 'Sejf wniosło sześć osób. Siódma mówiła, jak.', kasjerka: 'Halina Wąs zaczyna w poniedziałek. Już ustawiła krzesła.', kawa: 'Poczekalnia pachnie kawą. Dwie osoby przyszły tylko po to.' }[co], 'dobry'); return dobrze(X.n); },
    cesja(k, i) { const R = k.g.R, x = R.po[i]; if (!x) return zle('Nie ma takiej pożyczki.'); const c = Math.round(x.kw * 0.88); R.po.splice(i, 1); R.kasa += c; pamiec(k, x.os, 'jego dług sprzedano Meridianowi'.replace('jego', pl(x.os, 'jego', 'jej')), -1); wpis(k, `Meridian odkupił pożyczkę: ${im(x.os)}, ${kr(c)} zamiast ${kr(x.kw)}.`); return dobrze('Pożyczka sprzedana.'); },
    koniec2(k) { const R = k.g.R; R.kasa -= L.r2.pensje + (R.kup.kasjerka ? 60 : 0); tydzien2(k); return dobrze(`Tydzień ${R.tydz}.`); }
  };
  const cele2 = k => { const R = k.g.R, w = wklady2(R), c = kapital2(R), r = w ? R.kasa / w : 1, s = (R.kup.szyld ? 1 : 0) + (R.kup.sejf ? 1 : 0); return [{ t: 'Wkłady', jest: w, cel: R.celW, ok: w >= R.celW }, { t: 'Kapitał własny', jest: Math.round(c), cel: R.celK, ok: c >= R.celK }, { t: 'Gotówka wobec wkładów', jest: Math.round(r * 100), cel: 25, tekst: `${Math.round(r * 100)}% / 25%`, ok: r >= R.rez, p: r / R.rez > 1 ? 1 : r / R.rez, zle: r < 0.1 }, { t: 'Szyld i sejf', jest: s, cel: 2, ok: s === 2 }]; };
  function oblicz2(k) {
    const R = k.g.R; R.tydz = R.ile; const c = cele2(k), brak = c.filter(x => !x.ok); zapiszWynik(k, { m: Math.round(kapital2(R)), w: wklady2(R) }); if (brak.length) { KG.porazka(k, `Nadzór odsyła wniosek. Brakuje: ${brak.map(x => x.t.toLowerCase()).join(', ')}.`); return; }
    KG.wygrana(k, medalZ(kapital2(R), R.celK, 1.06, 1.15), `Licencja numer 114. Lombard jest bankiem: wkłady ${kr(wklady2(R))}, kapitał ${kr(kapital2(R))}. Sejf nadal pachnie nowością, a saksofon ${k.g.slady.saks ? 'zostawił pusty gwóźdź' : 'wisi obok licencji'}.`);
  }
  function bot2(k) {
    const R = k.g.R;
    while (!k.wynik) {
      const zost = R.ile - R.tydz; if (!R.kup.kasjerka && R.tydz <= 2) M2.kup2(k, 'kasjerka'); if (!R.kup.szyld && R.kasa > 1500) M2.kup2(k, 'szyld'); if (!R.kup.sejf && (R.kasa > 2600 || zost < 3)) M2.kup2(k, 'sejf'); if (!R.kup.kawa && R.tydz < 6 && R.kasa > 2400) M2.kup2(k, 'kawa');
      M2.stopa(k, 'wk', wklady2(R) < R.celW * 0.85 ? 2 : 1); M2.stopa(k, 'po', 1);
      R.karty.map((s, i) => [s, i]).filter(([s]) => s.typ === 'po' && !s.zesz && s.kw >= 1000 && szansa2(s.kw, s.r, s.tyg, s.doch).b < 0.8).sort((a, b) => b[0].kw - a[0].kw).slice(0, Math.floor(R.ch / 3)).forEach(([, i]) => M2.zeszyt2(k, i));
      for (let n = 0; n < 12 && R.ch > 0; n++) {
        let naj = null, ile = 0.4; const zapas = wklady2(R) * (zost < 2 ? 0.27 : 0.16);
        R.karty.forEach((s, i) => {
          if (s.dec) return; let o = 0;
          if (s.typ === 'wk') o = wklady2(R) < R.celW * 1.15 ? s.kw / 450 * (s.tyg ? 1 : 0.8) * (zost < 4 && wklady2(R) < R.celW ? 3 : 1) : 0;
          else { const q = szansa2(s.kw, s.r, s.tyg, s.doch), c = s.zesz ? nota(k, s.os).ch : null, p = q.p * (c ? { solidny: 1.03, zapominalski: 1, marzyciel: 0.88, kretacz: 0.5 }[c] : 0.94), z = p * s.r * s.tyg / 100 - (1 - p) * 0.65; if (s.kw > R.kasa || Math.min(...prognoza(k, s).slice(0, Math.max(1, Math.min(6, zost + 1))).map(x => x.kasa), R.kasa - s.kw) < zapas) return; o = z * (s.kw > 1500 ? 0.8 : 1) * s.kw / 25; }
          if (o > ile) { ile = o; naj = i; }
        });
        if (naj === null || !M2.karta(k, naj).ok) break;
      }
      const p = prognoza(k)[0]; if (p.kasa < 0 && R.po.length) { const j = R.po.reduce((a, x, i) => (x.do > R.po[a].do ? i : a), 0); M2.cesja(k, j); }
      M2.koniec2(k);
    }
  }

  // =====================================================================================================================================================
  //  3. FAŁSZYWE PAPIERY: dwa pola obok siebie i pytanie, czy się zgadzają. Pole = { g (co to jest), n (podpis), w (co widać), v (wartość), x (rysunek) }
  // =====================================================================================================================================================
  const IMIONA = { k: ['Agata', 'Birgit', 'Celina', 'Dolores', 'Elżbieta', 'Gudrun', 'Hanna', 'Ilona', 'Jolanta', 'Katarzyna', 'Leokadia', 'Mirela', 'Noemi', 'Olimpia', 'Petra', 'Renata', 'Soledad', 'Urszula', 'Wiera', 'Zenobia'], m: ['Adam', 'Bruno', 'Czesław', 'Diego', 'Edwin', 'Filip', 'Gerard', 'Henryk', 'Igor', 'Jerzy', 'Konrad', 'Lars', 'Mateusz', 'Norbert', 'Olaf', 'Paweł', 'Rafał', 'Sergio', 'Tadeusz', 'Witold'] };
  const NAZWISKA = [['Barczyk', 'Barczak'], ['Lorenz', 'Lorentz'], ['Kowalik', 'Kowalnik'], ['Meller', 'Miller'], ['Sadko', 'Sadło'], ['Drzewiec', 'Drzewicz'], ['Hansen', 'Hanssen'], ['Rudnik', 'Rudnicz'], ['Marín', 'Marino'], ['Pietrzyk', 'Pietrzak'], ['Weber', 'Wieber'], ['Górka', 'Górko'], ['Santos', 'Santoz'], ['Walczuk', 'Walczak'], ['Berger', 'Bergen'], ['Kania', 'Kanja'], ['Nowicz', 'Nowisz'], ['Fischer', 'Fiszer'], ['Olbrych', 'Olbryk'], ['Tomicz', 'Tomisz'], ['Vidal', 'Vidali'], ['Janosz', 'Janusz'], ['Krämer', 'Kremer'], ['Zielonka', 'Zielonko']];
  const ULICE = ['Rybna', 'Portowa', 'Młyńska', 'Zegarowa', 'Kapitańska', 'Lipowa', 'Solna', 'Garbarska', 'Latarniana', 'Kolejowa', 'Mostowa', 'Szewska', 'Ogrodowa', 'Wietrzna'];
  const FIRMY = [['Stocznia Rejowa', 900, 1800], ['Zakłady Mydlarskie', 600, 1100], ['Kolej Nadmorska', 800, 1500], ['Browar Podzamcze', 700, 1300], ['Fabryka Guzików', 500, 900], ['Szpital Miejski', 700, 1700], ['Tramwaje Miejskie', 700, 1200], ['Hotel Bristolia', 500, 1100]];
  const DUCHY = ['Zakłady Ogólne', 'Biuro Biur', 'Hurt i Spółka', 'Firma Handlowa Firma', 'Export Północ-Południe', 'Przedsiębiorstwo Robót Różnych'];
  const ZNAKI = ['okrąg', 'kwadrat', 'trójkąt', 'romb', 'gwiazda', 'tarcza', 'owal', 'sześciokąt'], TUSZE = ['granatowy', 'czerwony', 'zielony', 'fioletowy'];
  const NOTAR = ['Not. Adela Rosik', 'Not. Bernard Cole', 'Not. Cecylia Wron', 'Not. Dawid Lund'];
  const CECHY3 = { papier: ['żeberkowy', 'kredowy', 'z odzysku'], atrament: ['granat z zielenią', 'brąz jak herbata', 'czerń, która się błyszczy'], litera: ['„r” złamane w połowie', '„t” wyższe od innych', '„a” pochylone w lewo'], lokal: ['kawiarnia przy porcie', 'łaźnia miejska', 'poczekalnia dworca'] };
  const KALIGRAFI = [['Feliks Oberon', 'm', 'dyplomy i laurki'], ['Berta Kunz', 'k', 'zaproszenia ślubne'], ['Ludwik Rand', 'm', 'naprawa wiecznych piór'], ['Cyryl Lemon', 'm', 'dawniej mapy, dziś nic'], ['Ada Winter', 'k', 'rekwizyty teatralne'], ['Hugo Palm', 'm', 'szyldy sklepowe'], ['Mina Sorel', 'k', 'przepisywanie nut'], ['Anzelm Tusz', 'm', 'nazwisko zobowiązuje']];
  const NAZWY3 = { nazw: 'nazwisko', adres: 'adres', zarob: 'zarobki', prac: 'pracodawca', twarz: 'twarz i zdjęcie', podpis: 'podpis', nrdow: 'numer dowodu', rok: 'rok urodzenia i numer dowodu', waznosc: 'ważność dowodu', wyst: 'data wystawienia', piecz: 'pieczęć', firma: 'firmy nie ma w spisie', zgon: 'poręczyciel nie żyje', ksiega: 'zastaw już zajęty', limit: 'kwota ponad 10 pensji' };
  const WYKRETY = ['To chyba oczywiste.', 'Urzędniczka się spieszyła. Jak wszyscy.', 'Kwit został w drugim płaszczu.', 'Tak się teraz pisze.', 'Mój prawnik wyjechał na ryby.', 'A pani urzędniczka ma to swoje zdjęcie ładne?', 'W innym banku nikt nie pytał.', 'Proszę o szklankę wody. I drzwi.', 'To długa historia. Bardzo długa. Nie dziś.', 'Papier się skurczył, od wilgoci.'];
  const data3 = n => { const M = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; let r = 1998 + Math.floor(n / 365), d = ((n % 365) + 365) % 365, m = 0; while (d >= M[m]) d -= M[m++]; return `${String(d + 1).padStart(2, '0')}.${String(m + 1).padStart(2, '0')}.${r}`; };
  const DZIEN0 = 68;
  // porównanie dwóch pól: null = nie ma czego porównywać, 'ok' = zgadza się, inaczej rodzaj niezgodności
  function por3(a, b) {
    const ROWNE = ['nazw', 'adres', 'zarob', 'prac', 'twarz', 'podpis', 'nrdow', 'rok']; if (a.g === b.g) return ROWNE.includes(a.g) ? (a.v === b.v ? 'ok' : a.g) : null;
    const p = (x, y) => (a.g === x && b.g === y ? [a, b] : b.g === x && a.g === y ? [b, a] : null); let q;
    if ((q = p('rok', 'nrdow'))) return q[0].v === +q[1].w.slice(3, 5) ? 'ok' : 'rok';
    if ((q = p('waznosc', 'dzis'))) return q[0].v < q[1].v ? 'waznosc' : 'ok';
    if ((q = p('wyst', 'dzis'))) return q[0].v > q[1].v || q[0].v < q[1].v - 30 ? 'wyst' : 'ok';
    if ((q = p('piecz', 'tpiecz'))) return q[0].kto !== q[1].kto ? null : q[0].v === q[1].v ? 'ok' : 'piecz';
    if ((q = p('prac', 'tpiecz'))) return q[1].fi ? (q[1].fi.includes(q[0].v) ? 'ok' : 'firma') : null;
    if ((q = p('piecz', 'tlista'))) return null; if ((q = p('prac', 'tlista'))) return q[1].v.includes(q[0].v) ? 'ok' : 'firma';
    if ((q = p('porecz', 'zgon'))) return q[1].v.includes(q[0].v) ? 'zgon' : 'ok'; if ((q = p('ksiega', 'tksiega'))) return q[1].v.includes(q[0].v) ? 'ksiega' : 'ok';
    if ((q = p('kwota', 'zarob')) || (q = p('kwota', 'tlimit'))) return q[1].g === 'tlimit' ? null : q[0].v > q[1].v * 10 ? 'limit' : 'ok';
    return null;
  }
  // tablica nad ladą: wzory do porównań (pola jak w dokumentach)
  function tablica3(k) {
    const R = k.g.R, T = R.tab, l = [{ g: 'dzis', n: 'Dziś jest', w: data3(R.dzis), v: R.dzis }];
    l.push({ g: 'tlista', n: 'Spis firm w mieście', w: T.prac.map(x => x.n).join(', '), v: T.prac.map(x => x.n) }); if (R.dzien >= 3) for (const x of T.prac) l.push({ g: 'tpiecz', n: x.n, w: '', v: x.p, kto: x.n, x: 'pieczec' });
    if (R.dzien >= 4) for (const x of T.not) l.push({ g: 'tpiecz', n: x.n, w: '', v: x.p, kto: x.n, x: 'pieczec' });
    if (R.dzien >= 5) { l.push({ g: 'zgon', n: 'Klepsydry na murze', w: T.zgon.join(', '), v: T.zgon }); l.push({ g: 'tksiega', n: 'Księgi już zastawione', w: T.ksiegi.join(', '), v: T.ksiegi }); }
    return l;
  }
  const pole3 = (k, s, id) => { const [a, b] = id.split('.'); return a === 'T' ? tablica3(k)[+b] : a === 'K' ? { g: 'twarz', n: 'Osoba przy okienku', v: s.twarz, x: 'foto' } : s.docs[+a] && s.docs[+a].pola[+b]; };
  const wyglad3 = (k, p) => [rzut(k, 0, 5), p === 'k' ? rzut(k, 3, 6) : rzut(k, 0, 2), rzut(k, 0, 6), p === 'm' ? rzut(k, 0, 3) : 0, szansa(k, 0.3) ? 1 : 0, 0, rzut(k, 0, 7)];
  function klient3(k, zaj, maFal, pomylka) {
    const R = k.g.R, T = R.tab, d = R.dzien, st = !maFal && szansa(k, 0.3) ? losOs(k, zaj) : null; let p, imie, naz, naz2, wyg;
    if (st) { zaj.push(st); p = OS[st].p; wyg = OS[st].wyg.slice(); const c = im(st).split(' '); imie = c[0]; naz = c.slice(1).join(' '); naz2 = naz.slice(0, -1) + (naz.slice(-1) === 'a' ? 'o' : naz.slice(-1) === 'k' ? 'g' : naz.slice(-1) + naz.slice(-1)); }
    else { p = szansa(k, 0.5) ? 'k' : 'm'; imie = wybierz(k, IMIONA[p]); [naz, naz2] = wybierz(k, NAZWISKA); wyg = wyglad3(k, p); }
    const ur = rzut(k, 30, 74), F = wybierz(k, T.prac), zar = okr(rzut(k, F.a, F.b), 20), nr = `${wybierz(k, ['KB', 'RW', 'ZL', 'MP', 'AT'])} ${ur}-${rzut(k, 100, 999)}`, adres = `ul. ${wybierz(k, ULICE)} ${rzut(k, 1, 48)}`, mies = wybierz(k, [6, 9, 12, 18]), kw = okr(zar * (3 + los(k) * 5.5), 100), pod = rzut(k, 1, 99999), n = `${imie} ${naz}`, tw = wyg.join(' ');
    const f = (g, nn, w, v, x) => Object.assign({ g, n: nn, w: String(w), v: v === undefined ? w : v }, x), wystawione = R.dzis - rzut(k, 1, 24);
    const D = { dowod: { typ: 'dowod', tyt: 'Dowód osobisty', pola: [f('twarz', 'Zdjęcie', '', tw, { x: 'foto', p }), f('nazw', 'Imię i nazwisko', n), f('rok', 'Urodzenie', `${data3(rzut(k, 0, 364)).slice(0, 6)}19${ur}`, ur), f('nrdow', 'Numer', nr), f('waznosc', 'Ważny do', data3(R.dzis + 300), R.dzis + 300), f('podpis', 'Podpis', n, pod, { x: 'podpis' })] },
      wniosek: { typ: 'wniosek', tyt: 'Wniosek o kredyt', pola: [f('nazw', 'Imię i nazwisko', n), f('adres', 'Adres', adres), f('nrdow', 'Dowód nr', nr), f('prac', 'Pracuje w', F.n), f('zarob', 'Zarobki', `${liczba(zar)} kr`, zar), f('kwota', 'Prosi o', `${liczba(kw)} kr`, kw), f('podpis', 'Podpis', n, pod, { x: 'podpis' })] },
      zasw: { typ: 'zasw', tyt: 'Zaświadczenie z pracy', pola: [f('nazw', 'Zatrudnia się', n), f('prac', 'Zakład', F.n), f('zarob', 'Pensja', `${liczba(zar)} kr`, zar), f('wyst', 'Wystawiono', data3(wystawione), wystawione), f('piecz', 'Pieczęć', '', F.p, { x: 'pieczec', kto: F.n })] } };
    if (d >= 2) D.rachunek = { typ: 'rachunek', tyt: 'Rachunek za gaz', pola: [f('nazw', 'Odbiorca', n), f('adres', 'Adres', adres), f('x', 'Do zapłaty', `${rzut(k, 14, 96)} kr`)] };
    if (d >= 4 && (szansa(k, 0.6) || maFal && (maFal.includes('pnot') || maFal.includes('ksiega')))) { const N = wybierz(k, T.not); D.akt = { typ: 'akt', tyt: 'Akt zastawu', pola: [f('nazw', 'Właściciel', n), f('ksiega', 'Księga nr', `${rzut(k, 100, 899)}/${rzut(k, 10, 99)}`), f('x', 'Przedmiot', wybierz(k, ['pół kamienicy', 'łódź z silnikiem', 'sad z pszczołami', 'garaż murowany', 'warsztat z piecem', 'działka nad rowem'])), f('piecz', N.n, '', N.p, { x: 'pieczec', kto: N.n })] }; }
    if (d >= 5 && (szansa(k, 0.6) || maFal && maFal.includes('zgon'))) { let q; do q = `${wybierz(k, IMIONA[szansa(k, 0.5) ? 'k' : 'm'])} ${wybierz(k, NAZWISKA)[0]}`; while (T.zgon.includes(q) || q === n); D.porecz = { typ: 'porecz', tyt: 'Poręczenie', pola: [f('nazw', 'Za kogo', n), f('porecz', 'Poręcza', q), f('x', 'Kim jest', wybierz(k, ['sąsiad z parteru', 'kuzynka', 'dawny szef', 'chrzestna', 'kolega z wojska']))] }; }
    const q = (dd, g) => D[dd].pola.find(x => x.g === g), inne = (l, x) => { let y; do y = wybierz(k, l); while (y === x); return y; }, zm = (o, w, v) => { o.w = String(w); o.v = v === undefined ? w : v; };
    const psuj = {
      nazw: () => { const c = wybierz(k, ['wniosek', 'zasw'].concat(D.rachunek ? ['rachunek'] : [])); zm(q(c, 'nazw'), `${imie} ${naz2}`); }, zarob: () => { const z = okr(zar * (1.25 + los(k) * 0.4), 20); zm(q('wniosek', 'zarob'), `${liczba(z)} kr`, z); }, rok: () => { const u = ur + inne([-3, -2, 2, 3, 7], 0); const nn = nr.replace(` ${ur}-`, ` ${u}-`); zm(q('dowod', 'nrdow'), nn); zm(q('wniosek', 'nrdow'), nn); },
      waznosc: () => { const w = R.dzis - rzut(k, 4, 200); zm(q('dowod', 'waznosc'), data3(w), w); }, nrdow: () => { const c = nr.slice(0, -2) + nr.slice(-1) + nr.slice(-2, -1), c2 = c === nr ? nr.slice(0, -1) + ((+nr.slice(-1) + 4) % 10) : c; zm(q('wniosek', 'nrdow'), c2); }, adres: () => { const [, u, x] = adres.split(' '); zm(q('rachunek', 'adres'), szansa(k, 0.5) ? `ul. ${inne(ULICE, u)} ${x}` : `ul. ${u} ${+x + rzut(k, 1, 9)}`); },
      twarz: () => { const w = wyg.slice(); w[1] = p === 'k' ? inne([3, 4, 5, 6], w[1]) : inne([0, 1, 2], w[1]); w[2] = (w[2] + rzut(k, 2, 4)) % 7; if (p === 'm') w[3] = (w[3] + 2) % 4; q('dowod', 'twarz').v = w.join(' '); }, wyst: () => { const w = szansa(k, 0.5) ? R.dzis + rzut(k, 2, 9) : R.dzis - rzut(k, 45, 160); zm(q('zasw', 'wyst'), data3(w), w); },
      piecz: () => { q('zasw', 'piecz').v = `${inne(ZNAKI, F.p.split('|')[0])}|${F.p.split('|')[1]}`; }, firma: () => { const x = wybierz(k, DUCHY); zm(q('wniosek', 'prac'), x); zm(q('zasw', 'prac'), x); Object.assign(q('zasw', 'piecz'), { v: `${wybierz(k, ZNAKI)}|${wybierz(k, TUSZE)}`, kto: x }); },
      podpis: () => { q('wniosek', 'podpis').v = pod + 7777; }, pnot: () => { const o = q('akt', 'piecz'); o.v = szansa(k, 0.5) ? `${inne(ZNAKI, o.v.split('|')[0])}|${o.v.split('|')[1]}` : `${o.v.split('|')[0]}|${inne(TUSZE, o.v.split('|')[1])}`; }, zgon: () => zm(q('porecz', 'porecz'), wybierz(k, T.zgon)), ksiega: () => { if (D.akt) zm(q('akt', 'ksiega'), wybierz(k, T.ksiegi)); else psuj.waznosc(); }
    };
    const s = { n, p, wyg, twarz: tw, os: st, kw, zar, mies, fal: maFal ? 1 : 0, ucz: pomylka || null, docs: null, zn: [], por: [], dec: null, dziw: maFal && szansa(k, 0.8) ? 1 : 0, cel: st ? NACO[st] : wybierz(k, CELE2) };
    if (maFal) maFal.forEach(t => psuj[t]()); if (pomylka) psuj[pomylka](); if (szansa(k, 0.16) && d >= 2) { const kk = okr(zar * (10.6 + los(k) * 4), 100); s.kw = kk; zm(q('wniosek', 'kwota'), `${liczba(kk)} kr`, kk); }
    s.docs = Object.values(D); return s;
  }
  const RODZAJE3 = d => ['nazw', 'zarob', 'rok', 'waznosc', 'nrdow'].concat(d >= 2 ? ['adres', 'twarz', 'wyst'] : [], d >= 3 ? ['piecz', 'firma'] : [], d >= 4 ? ['podpis', 'pnot'] : [], d >= 5 ? ['zgon', 'ksiega'] : []);
  const zacznij3 = k => {
    const X = L.r3, prac = tasuj(k, FIRMY).slice(0, 6), wz = tasuj(k, ZNAKI), wn = tasuj(k, ZNAKI);
    const tab = { prac: prac.map(([n, a, b], i) => ({ n, a, b, p: `${wz[i]}|${wybierz(k, TUSZE)}` })), not: NOTAR.map((n, i) => ({ n, p: `${wn[i]}|${wybierz(k, TUSZE)}` })), zgon: [0, 1, 2, 3].map(i => `${IMIONA[i % 2 ? 'k' : 'm'][rzut(k, 0, 19)]} ${NAZWISKA[(rzut(k, 0, 5) + i * 6) % 24][0]}`), ksiegi: [0, 1, 2, 3].map(() => `${rzut(k, 100, 899)}/${rzut(k, 10, 99)}`) };
    // podejrzani: komplet czterech cech wskazuje jedną osobę, żadne dwie cechy jeszcze nie
    const cz = Object.keys(CECHY3); let pod, win; for (let p = 0; p < 300; p++) { pod = tasuj(k, KALIGRAFI).slice(0, 6).map(([n, pp, z]) => ({ n, p: pp, z, c: cz.map(() => rzut(k, 0, 2)) })); win = rzut(k, 0, 5); const w = pod[win].c, zg = l => pod.filter(x => l.every(i => x.c[i] === w[i])).length; if (zg([0, 1, 2, 3]) === 1 && [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].every(l => zg(l) >= 2)) break; }
    k.g.R = { t: 'papiery', dzien: 0, ile: X.dni, dzis: DZIEN0, minut: 0, minMax: p4(k, X.minuty), kol: [], i: 0, zysk: 0, cel: p4(k, X.cel), tab, pod, win, slady: [], kolej: tasuj(k, [0, 1, 2, 3]), faza: 'okienko', zlap: 0, wpad: 0, hal: 0, dz: [], traf: null };
    wpis(k, 'Nadzór uprzedza: po mieście krążą papiery lepsze od prawdziwych. Ktoś ma dobrą rękę.'); dzien3(k);
  };
  function dzien3(k) {
    const R = k.g.R, n = L.r3.klienci, zaj = []; R.dzien++; R.dzis = DZIEN0 + R.dzien - 1; R.minut = R.minMax; R.kol = []; R.i = 0; R.hal = k.poz === 'latwy' ? 3 : 0;
    const ileF = R.dzien === 1 ? 2 : szansa(k, 0.5) ? 3 : 2, typy = tasuj(k, ['f', 'f', 'f'].slice(0, ileF).concat(['p', szansa(k, 0.4) ? 'p' : 'c', 'c', 'c', 'c']).slice(0, n)); const l = RODZAJE3(R.dzien);
    for (const t of typy) { const ile = R.dzien <= 2 || k.poz === 'latwy' || szansa(k, 0.35) ? 2 : 1, now = tasuj(k, l.slice(-5)).slice(0, 1), inn = tasuj(k, l.filter(x => !now.includes(x))); let f = now.concat(inn).slice(0, ile); if (f.includes('firma')) f = f.filter(x => x !== 'piecz'); R.kol.push(klient3(k, zaj, t === 'f' ? f : null, t === 'p' ? wybierz(k, ['nazw', 'zarob', 'waznosc'].concat(R.dzien >= 2 ? ['adres'] : [])) : null)); }
    R.minut -= 4;
  }
  const niezg3 = (k, s) => { const T = tablica3(k), l = []; s.docs.forEach((d, i) => d.pola.forEach((p, j) => l.push([`${i}.${j}`, p]))); T.forEach((p, j) => l.push([`T.${j}`, p])); l.push(['K.0', pole3(k, s, 'K.0')]); const w = []; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const t = por3(l[i][1], l[j][1]); if (t && t !== 'ok') w.push([l[i][0], l[j][0], t]); } return w; };
  const zn3 = s => s.zn.filter(z => z.typ !== 'limit');
  const M3 = {
    porownaj(k, a, b) {
      const R = k.g.R, s = R.kol[R.i]; if (R.faza !== 'okienko' || !s || s.dec) return zle('Przy okienku nikogo nie ma.'); const A = pole3(k, s, a), B = pole3(k, s, b); if (!A || !B || a === b) return zle('Wybierz dwa różne pola.');
      const t = por3(A, B); if (t === null) return zle('Tych dwóch rzeczy nie da się porównać.'); if (t === 'ok') { R.minut -= 2; return dobrze('Zgadza się. 2 minuty.', { zgodne: 1 }); }
      if (s.zn.some(z => z.typ === t)) return zle('To już zaznaczone.'); s.zn.push({ a, b, typ: t, wyj: null }); return dobrze(`Niezgodność: ${NAZWY3[t]}.`, { typ: t });
    },
    wyjasnij(k, i) {
      const R = k.g.R, s = R.kol[R.i], z = s && s.zn[i]; if (!z || s.dec) return zle('Nie ma o co pytać.'); if (z.wyj) return zle('To pytanie już padło.'); R.minut -= 4;
      if (z.typ === 'limit') { z.wyj = 'To proszę dać tyle, ile wolno.'; return dobrze(z.wyj); } const ucz = !s.fal, dow = s.docs[0], nr = dow.pola[3];
      const kwit = (tyt, w, falsz) => { const v = falsz ? nr.w.slice(0, -1) + ((+nr.w.slice(-1) + 3) % 10) : nr.w, d = R.dzis - rzut(k, 1, 12); s.docs.push({ typ: 'kwit', tyt, pola: [{ g: 'x', n: 'Treść', w, v: w }, { g: 'nrdow', n: 'Dowód nr', w: v, v }, { g: 'wyst', n: 'Wystawiono', w: data3(d), v: d }] }); };
      const T = { nazw: ['Kwit z urzędu stanu cywilnego', s.p === 'k' ? 'Zmiana nazwiska po ślubie' : 'Sprostowanie literówki w nazwisku', s.p === 'k' ? 'Wyszłam za mąż w lutym. Papiery wychodzą za mną powoli.' : 'Urzędnik miał katar i pisał jedną ręką.'], adres: ['Potwierdzenie meldunku', 'Zmiana adresu', 'Przeprowadzka. Gaz jeszcze o tym nie wie.'], zarob: ['Pismo z kadr', 'Podwyżka od pierwszego', 'Podwyżka. Też mnie zdziwiła.'], waznosc: ['Kwit na nowy dowód', 'Dowód w druku', 'Nowy się drukuje. Podobno powoli, bo ładnie.'] }[z.typ];
      if (ucz && T) { kwit(T[0], T[1], false); z.wyj = T[2]; z.kwit = 1; } else if (s.fal && T && R.dzien >= 3 && szansa(k, 0.45)) { kwit(T[0], T[1], true); z.wyj = T[2]; z.kwit = 1; } else z.wyj = wybierz(k, WYKRETY);
      return dobrze(z.wyj, { kwit: z.kwit });
    },
    halina(k) { const R = k.g.R, s = R.kol[R.i]; if (!s || s.dec) return zle('Przy okienku nikogo nie ma.'); if (R.hal > 0) R.hal--; else R.minut -= 8; const jest = niezg3(k, s).filter(x => !s.zn.some(z => z.typ === x[2])); if (!jest.length) return dobrze('Halina: „Dla mnie reszta się zgadza”.'); const id = wybierz(k, jest).slice(0, 2).find(x => /^\d/.test(x)), d = s.docs[+id.split('.')[0]]; return dobrze(`Halina: „Proszę jeszcze raz spojrzeć: ${d.tyt.toLowerCase()}”.`, { dok: +id.split('.')[0] }); },
    decyzja3(k, co) {
      const R = k.g.R, s = R.kol[R.i]; if (R.faza !== 'okienko' || !s || s.dec) return zle('Przy okienku nikogo nie ma.'); if (co === 'straz' && !zn3(s).length) return zle('Straż przyjdzie dopiero do zaznaczonej niezgodności.');
      const lim = s.zn.some(z => z.typ === 'limit'), kw = lim ? Math.min(s.kw, s.zar * 10) : s.kw, pw = (t, d) => { if (s.os) pamiec(k, s.os, t, d); }; let t = ''; R.minut -= co === 'straz' ? 8 : co === 'tak' ? 5 : 3; s.dec = co;
      if (co === 'tak') {
        if (s.fal) { const st = okr(kw * 0.35); R.zysk -= st; R.wpad++; zauf(k, -1); t = `${s.n}: papiery były fałszywe. Pieniądze znikły, po odzyskaniu części strata ${kr(st)}.`; wpis(k, t, 'zly'); }
        else { let z = okr(kw * 0.06 + 40); R.zysk += z; t = `${s.n}: kredyt ${kr(kw)}, zarobek ${kr(z)}.`; pw(`kredyt na ${s.cel} z czystych papierów`, 1); if (!lim && s.kw > s.zar * 10) { R.zysk -= 250; t += ' Nadzór: kwota ponad 10 pensji, kara 250 kr.'; } wpis(k, t, 'dobry'); }
      } else if (co === 'nie') { if (s.fal) t = `${s.n}: odmowa. Klient zebrał papiery szybciej, niż je wyłożył.`; else { zauf(k, -1.5); R.zysk -= 30; t = `${s.n}: odmowa, a papiery były uczciwe.`; pw('odmowa kredytu mimo uczciwych papierów', -2); } wpis(k, t, s.fal ? 'dobry' : 'zly'); }
      else if (s.fal) { R.zysk += 120; R.zlap++; zauf(k, 1); t = `${s.n}: straż zabiera fałszywe papiery. Nagroda 120 kr.`; if (s.dziw && R.slady.length < 4) { const c = R.kolej[R.slady.length], naz = Object.keys(CECHY3)[c]; R.slady.push([c, R.pod[R.win].c[c]]); t += ` Trop Kaligrafa, ${naz}: ${CECHY3[naz][R.pod[R.win].c[c]]}.`; } wpis(k, t, 'dobry'); }
      else { R.zysk -= 300; zauf(k, -5); t = `${s.n}: straż przeprasza, bank przeprasza, 300 kr na kwiaty.`; pw('straż bankowa wyprowadziła za uczciwe papiery', -4); wpis(k, t, 'zly'); }
      if (R.i + 1 < R.kol.length && R.minut > 0) { R.i++; R.minut -= 4; } else koniecDnia3(k); return dobrze(t);
    },
    wskaz(k, i) {
      const R = k.g.R, p = R.pod[i]; if (R.faza !== 'kaligraf' || !p) return zle('Jeszcze nie teraz.'); if (i === R.win) { R.traf = 1; R.faza = 'wybor'; wpis(k, `${p.n} ma to samo pióro, ten sam papier i ani jednego pytania. To Kaligraf.`, 'dobry'); return dobrze('To Kaligraf.', { traf: 1 }); }
      R.traf = 0; k.g.slady.kaligraf = 'uciekl'; wpis(k, `${p.n} ma alibi: od marca w szpitalu z ręką w gipsie. Kaligraf wyjechał nocnym pociągiem.`, 'zly'); zauf(k, -3); oblicz3(k); return dobrze('Pudło.');
    },
    kaligraf(k, co) { const R = k.g.R; if (R.faza !== 'wybor') return zle('Jeszcze nie teraz.'); k.g.slady.kaligraf = co === 'zatrudnij' ? 'nasz' : 'straz'; k.g.slady.kalN = R.pod[R.win].n; k.g.slady.kalP = R.pod[R.win].p; if (co === 'zatrudnij') zauf(k, -2); else zauf(k, 3); oblicz3(k); return dobrze(); }
  };
  function koniecDnia3(k) { const R = k.g.R, nie = R.kol.filter(x => !x.dec).length; if (nie) { zauf(k, -0.7 * nie); R.zysk -= 40 * nie; wpis(k, `Zamykamy. ${nie} ${odmiana(nie, 'osoba wyszła', 'osoby wyszły', 'osób wyszło')} bez rozmowy, ${kr(40 * nie)} mniej w kasie.`, 'zly'); } if (R.dzien < R.ile) dzien3(k); else R.faza = 'kaligraf'; }
  function oblicz3(k) {
    const R = k.g.R, m = R.zysk; R.faza = 'koniec'; zapiszWynik(k, { m, zlap: R.zlap, wpad: R.wpad }); const o = { nasz: 'Kaligraf siedzi teraz w drugim pokoju i sprawdza cudze podpisy. Swoje też.', straz: 'Kaligraf podpisał protokół tak ładnie, że straż go oprawiła.', uciekl: 'Kaligraf jest gdzie indziej i nadal ma pióro.' }[k.g.slady.kaligraf];
    if (m < R.cel) KG.porazka(k, `Okienko zarobiło ${kr(m)}, a miało ${kr(R.cel)}. Fałszywe papiery były ładniejsze od prawdziwych i chyba o to chodziło.`); else { let md = medalZ(m, R.cel, 1.12, 1.3); if (R.traf === 0) md = Math.min(md, 1); KG.wygrana(k, md, `Okienko zarobiło ${kr(m)}. Zatrzymane fałszerstwa: ${R.zlap}, przepuszczone: ${R.wpad}. ${o}`); }
  }
  const cele3 = k => { const R = k.g.R; return [{ t: 'Zarobek okienka', jest: Math.round(R.zysk), cel: R.cel, ok: R.zysk >= R.cel, p: ogr(R.zysk / R.cel, 0, 1), zle: R.zysk < 0 }, { t: 'Dzień', jest: R.dzien, cel: R.ile, tekst: `${R.dzien} z ${R.ile}`, p: R.dzien / R.ile }, { t: 'Tropy Kaligrafa', jest: R.slady.length, cel: 4, ok: R.traf === 1 || R.slady.length === 4 }]; };
  const pasuje3 = R => R.pod.map((p, i) => (R.slady.every(([c, v]) => p.c[c] === v) ? i : -1)).filter(i => i >= 0);
  function bot3(k) {
    const R = k.g.R, oko = { twarz: 0.8, podpis: 0.75, piecz: 0.8, nazw: 0.85, nrdow: 0.8 }; let br = 0;
    while (R.faza === 'okienko' && br++ < 200) {
      const s = R.kol[R.i], typy = {}; for (const [a, b, t] of niezg3(k, s)) if (!typy[t]) typy[t] = [a, b]; let widz = Object.keys(typy).filter(t => szansa(k, oko[t] || 0.88)); for (const t of widz) M3.porownaj(k, ...typy[t]);
      if (!widz.length && R.minut > 20 * (R.kol.length - R.i)) { const h = M3.halina(k); if (h.dok !== undefined) for (const [a, b, t] of niezg3(k, s)) if (szansa(k, 0.9)) M3.porownaj(k, a, b); }
      const zn = zn3(s); if (!zn.length) { M3.decyzja3(k, 'tak'); continue; } if (zn.length >= 2) { M3.decyzja3(k, 'straz'); continue; }
      if (['nazw', 'adres', 'zarob', 'waznosc'].includes(zn[0].typ)) { const o = M3.wyjasnij(k, s.zn.indexOf(zn[0])); if (o.kwit) { const nz = niezg3(k, s).filter(x => x[2] === 'nrdow'); if (nz.length && szansa(k, 0.85)) M3.decyzja3(k, 'straz'); else M3.decyzja3(k, 'tak'); continue; } }
      M3.decyzja3(k, 'straz');
    }
    if (R.faza === 'kaligraf') M3.wskaz(k, wybierz(k, pasuje3(R))); if (R.faza === 'wybor') M3.kaligraf(k, szansa(k, 0.5) ? 'zatrudnij' : 'straz');
  }

  // =====================================================================================================================================================
  //  4. DŁUGI RZĄDÓW: budżety państw czytane z wyprzedzeniem oraz stół wierzycieli Solanii (umorzenie, wydłużenie, kupon, zastaw)
  // =====================================================================================================================================================
  const KRAJE = [['kord', 'Republika Kordylii', 'miedź i pretensje'], ['orl', 'Księstwo Orlandu', 'koronki, kasyno, książę'], ['sab', 'Wolne Wyspy Sabrynu', 'latarnie i pocztówki'], ['tara', 'Cesarstwo Dolnej Tary', 'cesarz jest, Górnej Tary nie ma'], ['mor', 'Federacja Morgeny', 'siedem stanów, osiem rządów'], ['petr', 'Królestwo Petronii', 'nafta i marmury'], ['bark', 'Republika Barkany', 'kawa i zamachy stanu, przeważnie po kawie']];
  const SZOKI = [['Strajk górników. Dochody spadną o jedną czwartą.', 'd', 0.75], ['Dobre zbiory. Dochody wzrosną o jedną piątą.', 'd', 1.2], ['Nowy pałac letni. Zimowy podobno był za zimny. Wydatki wzrosną o jedną czwartą.', 'w', 1.25], ['Oszczędności: ministrowie jeżdżą tramwajem. Wydatki spadną o jedną piątą.', 'w', 0.8], ['Cło na zagraniczny ser. Dochody wzrosną o jedną dziesiątą, humor spadnie.', 'd', 1.1], ['Manewry wojskowe na cześć manewrów. Wydatki wzrosną o jedną piątą.', 'w', 1.2], ['Turystów mniej, bo hymn grają od szóstej rano. Dochody spadną o jedną piątą.', 'd', 0.8]];
  const SLAWA = [{ n: 'zła sława', cena: 80, kup: 5 }, { n: 'zwykła opinia', cena: 90, kup: 3.5 }, { n: 'świetna opinia', cena: 97, kup: 2.5 }];
  const ZASTAWY = [['bez zastawu', 0], ['cło portowe', 6], ['kolej górska', 9], ['kopalnia soli', 7]], ULGA = { u: 8, l: 6, k: 5 };
  const WIERZ = {
    spieszny: { n: 'Dom Handlowy Achterberg', os: 'Pan Achterberg', op: 'Patrzy na zegarek. Potem na drugi zegarek.', a: 0.7, b: 1.6, c: 0.8, d: 0.5 }, rentier: { n: 'Kasa Wdów i Kapitanów', os: 'Pani Ulstrup', op: 'Wypłaca renty co miesiąc. Lubi, kiedy coś wpływa.', a: 1.1, b: 0.5, c: 1.7, d: 0.6 },
    ostrozny: { n: 'Bank Krajowy Orlandu', os: 'Dyrektor Fenn', op: 'Nie wierzy słowom. Wierzy budynkom i torom.', a: 0.9, b: 0.7, c: 0.7, d: 2 }, skapy: { n: 'Hrabina de Witt', os: 'Hrabina de Witt', op: 'Pamięta każdą koronę, którą komuś darowała. Są dwie.', a: 1.6, b: 0.5, c: 0.7, d: 0.6 }, rowny: { n: 'Bank Meridian', os: 'Prezes van Aarden', op: 'Uśmiecha się do wszystkich po równo i po równo liczy.', a: 1, b: 1, c: 1, d: 1 }
  };
  const MINISTER = { dumny: { n: 'Minister Belisario Quint', op: 'Nosi order, który przyznał sobie w poniedziałek. O zastawach mówi szeptem.', u: 1, l: 1, k: 1, z: 2.2 }, wyborczy: { n: 'Minister Octavia Lund', op: 'Wybory za rok. Każda rata co kwartał to plakat przeciwnika.', u: 1, l: 1.1, k: 1.7, z: 0.8 }, zdyszany: { n: 'Minister Ramon Ferro', op: 'Prosi o czas. Zawsze prosi o czas.', u: 0.9, l: 1.6, k: 1, z: 1 }, ksiegowy: { n: 'Minister Hilda Grom', op: 'Zna wysokość długu na pamięć i chciałaby ją zapomnieć.', u: 1.5, l: 0.8, k: 1, z: 1 } };
  const wartW = (w, o) => 100 - w.a * ULGA.u * o.u - w.b * ULGA.l * o.l + w.c * ULGA.k * o.k + w.d * ZASTAWY[o.z][1];
  const wartM = (m, o) => m.u * ULGA.u * o.u + m.l * ULGA.l * o.l - m.k * ULGA.k * o.k - m.z * ZASTAWY[o.z][1];
  const dlaNas = o => ogr((100 - 10 * o.u) * (1 - 0.05 * o.l + 0.04 * o.k) + ZASTAWY[o.z][1] * 0.7, 0, 100);
  const OFERTY4 = []; for (let u = 0; u <= 5; u++) for (let l = 0; l <= 5; l++) for (let kk = 0; kk <= 6; kk++) for (let z = 0; z <= 3; z++) OFERTY4.push({ u, l, k: kk, z });
  const przejdzie = (S, o) => wartM(S.min, o) >= S.min.t && 20 + suma(S.wie, w => (wartW(w, o) >= w.t ? w.ud : 0)) >= 67;
  const zacznij4 = k => {
    const X = L.r4, sz = x => x * (0.92 + los(k) * 0.16); let S;
    for (let p = 0; p < 60; p++) {
      const mt = wybierz(k, Object.keys(MINISTER)), M = MINISTER[mt], ud = tasuj(k, [15, 18, 22, 25]); S = { min: { typ: mt, u: sz(M.u), l: sz(M.l), k: sz(M.k), z: sz(M.z), t: 0 }, wie: tasuj(k, Object.keys(WIERZ)).slice(0, 4).map((t, i) => { const w = WIERZ[t]; return { typ: t, ud: ud[i], a: sz(w.a), b: sz(w.b), c: sz(w.c), d: sz(w.d), t: rzut(k, 64, 76), oczy: 0 }; }) };
      let jest = false; for (let t = 60; t >= 20 && !jest; t -= 2) { S.min.t = t; const l = OFERTY4.filter(o => przejdzie(S, o)), m = Math.max(0, ...l.map(dlaNas)); if (l.length >= 14 && m >= 70) jest = true; } if (jest) break;
    }
    const kr4 = tasuj(k, KRAJE).slice(0, 4), los4 = tasuj(k, ['zdrowy', 'zdrowy', 'pada', 'pada']), sl = tasuj(k, [0, 1, 2, wybierz(k, [0, 1, 2])]); const pj = los4.findIndex((x, i) => x === 'zdrowy' && sl[i] === 0); if (pj < 0) { const a = los4.indexOf('zdrowy'), b = sl.indexOf(0); [los4[a], los4[b]] = [los4[b], los4[a]]; }
    const kraje = kr4.map(([id, n, op], i) => { let c; for (let p = 0; p < 200; p++) { const doch = rzut(k, 22, 60), wyd = doch - rzut(k, -4, 7), sp = []; for (let q = 0; q < 9; q++) sp.push(szansa(k, 0.55) ? rzut(k, 3, 16) : 0); c = { id, n, op, sl: sl[i], doch, wyd, zl: rzut(k, 10, 34), sp, upadl: 0, szok: null }; const kiedy = upadek(c); if (los4[i] === 'zdrowy' ? !kiedy && prog4(c, 6)[5].zl > 6 : kiedy >= 2 && kiedy <= 4) break; } return c; });
    k.g.R = { t: 'rzady', kw: 0, ile: X.kwart, kasa: X.kasa, kraje, ob: [], sol: X.solania, stol: S, spot: 0, spotMax: KG.poz(k, 9, 8, 7, 7), wKw: 0, hist: [], umowa: null, gotowa: null, statek: 0, cel: p4(k, X.cel), dz: [], prosba: 0, wiesci: [] };
    wpis(k, 'Dziadek pożyczył kiedyś Solanii 40 tys. kr. Kwit ma pieczęć, wstążkę i dopisek: „Państwo zawsze odda”.'); kwartal4(k);
  };
  const prog4 = (c, n) => { let zl = c.zl; const w = []; for (let q = 0; q < n; q++) { const s = q ? c.szok : null; zl += Math.round(c.doch * (s && s.co === 'd' ? s.x : 1)) - Math.round(c.wyd * (s && s.co === 'w' ? s.x : 1)) - (c.sp[q] || 0); w.push({ zl: Math.round(zl), sp: c.sp[q] || 0 }); } return w; };
  const upadek = c => { const i = prog4(c, 6).findIndex(x => x.zl < 0); return i < 0 ? 0 : i + 1; };
  const cena4 = c => Math.round(c.upadl ? 20 : SLAWA[c.sl].cena);
  function kwartal4(k) {
    const R = k.g.R; R.kw++; R.wKw = 0; R.gotowa = null; R.wiesci = [];
    if (R.kw > 1) {
      for (const c of R.kraje) if (!c.upadl) {
        c.zl += c.doch - c.wyd - c.sp.shift(); if (c.szok) { const q = c.szok.co === 'd' ? 'doch' : 'wyd'; c[q] = Math.round(c[q] * c.szok.x); c.szok = null; }
        if (c.zl < 0) { c.upadl = 1; c.zl = 0; const m = suma(R.ob.filter(o => o.kraj === c.id), o => o.nom); if (m) { const od = m * 0.2; R.kasa += od; R.ob = R.ob.filter(o => o.kraj !== c.id); wpis(k, `${c.n} zawiesza spłaty. Z ${tys(m)} obligacji wraca ${tys(od)}.`, 'zly'); } else wpis(k, `${c.n} zawiesza spłaty. Nie nasze pieniądze, ale nadal nieprzyjemnie.`); }
      }
      let kup = 0; for (const o of R.ob) kup += o.nom * o.kup / 100; for (const o of R.ob.filter(x => x.do <= R.kw)) { R.kasa += o.nom; R.ob.splice(R.ob.indexOf(o), 1); wpis(k, `${R.kraje.find(c => c.id === o.kraj).n} wykupuje obligacje: ${tys(o.nom)}.`, 'dobry'); } if (kup) { R.kasa += kup; wpis(k, `Kupony: ${tys(kup)}.`, 'dobry'); }
      if (R.umowa) { const z = R.sol * (1 - 0.1 * R.umowa.u) * R.umowa.k / 100; if (z) { R.kasa += z; wpis(k, `Solania płaci ratę: ${tys(z, 2)}.`, 'dobry'); } }
    } else { R.kasa += 1; }
    if (R.kw === 2) wpis(k, 'Telegram z Solanii: „Spłaty wstrzymane. Dług uznajemy moralnie”. Wierzyciele zbierają się przy jednym stole.', 'zly');
    if (R.kw === 3) R.prosba = 1;
    R.kasa = KG.zaokr(R.kasa, 2); if (R.kw > R.ile) { oblicz4(k); return; }
    const zywe = R.kraje.filter(c => !c.upadl); if (zywe.length) { const c = wybierz(k, zywe), [t, co, x] = wybierz(k, SZOKI); c.szok = { co, x, t }; R.wiesci.push(`${c.n}. ${t} Od następnego kwartału.`); }
    R.oferty = zywe.map(c => ({ kraj: c.id, cena: SLAWA[c.sl].cena + rzut(k, -2, 2), kup: SLAWA[c.sl].kup, do: R.kw + rzut(k, 2, 3), zost: 3 }));
  }
  const wartosc4 = R => R.kasa + suma(R.ob, o => { const c = R.kraje.find(x => x.id === o.kraj); return o.nom * cena4(c) / 100; }) + (R.umowa ? R.sol * dlaNas(R.umowa) / 100 : R.sol * 0.2);
  const M4 = {
    kup4(k, i) { const R = k.g.R, o = R.oferty[i]; if (!o || !o.zost) return zle('Tych obligacji już nie ma.'); const c = o.cena / 10; if (R.kasa < c) return zle('W kasie nie ma tyle pieniędzy.'); R.kasa = KG.zaokr(R.kasa - c, 2); o.zost--; const j = R.ob.find(x => x.kraj === o.kraj && x.do === o.do); if (j) j.nom += 10; else R.ob.push({ kraj: o.kraj, nom: 10, kup: o.kup, do: o.do }); return dobrze(`Kupione za ${tys(c)}.`); },
    sprzedaj4(k, i) { const R = k.g.R, o = R.ob[i]; if (!o) return zle('Nie ma takich obligacji.'); const c = R.kraje.find(x => x.id === o.kraj), z = KG.zaokr((cena4(c) - 6) / 10, 2); R.kasa = KG.zaokr(R.kasa + z, 2); o.nom -= 10; if (o.nom <= 0) R.ob.splice(i, 1); wpis(k, `Sprzedane przed terminem: ${c.n}, ${tys(z)}.`); return dobrze('Sprzedane.'); },
    propozycja(k, o) {
      const R = k.g.R, S = R.stol; if (R.kw < 2) return zle('Stół zbierze się w drugim kwartale.'); if (R.umowa) return zle('Umowa jest już podpisana.'); if (R.wKw >= 2) return zle('W tym kwartale nie ma już spotkań.'); if (R.spot >= R.spotMax) return zle('Nikt nie przyjdzie na kolejne spotkanie.');
      R.spot++; R.wKw++; const odp = []; const stop = r => (r >= 0 ? 0 : r > -5 ? 1 : r > -12 ? 2 : 3);
      for (const w of S.wie) { const r = wartW(w, o) - w.t, z = { u: w.a * ULGA.u * o.u, l: w.b * ULGA.l * o.l, k: w.c * ULGA.k * (6 - o.k) * 0.8, z: w.d * (9 - ZASTAWY[o.z][1]) }; odp.push({ typ: w.typ, st: stop(r), co: Object.keys(z).reduce((a, b) => (z[b] > z[a] ? b : a)) }); }
      const rm = wartM(S.min, o) - S.min.t, zm = { u: S.min.u * ULGA.u * (5 - o.u), l: S.min.l * ULGA.l * (5 - o.l), k: S.min.k * ULGA.k * o.k * 1.6, z: S.min.z * ZASTAWY[o.z][1] * 1.6 }, gl = 20 + suma(S.wie, w => (wartW(w, o) >= w.t ? w.ud : 0));
      const h = { o: Object.assign({}, o), odp, min: { st: stop(rm), co: Object.keys(zm).reduce((a, b) => (zm[b] > zm[a] ? b : a)) }, gl, my: Math.round(dlaNas(o)) }; R.hist.unshift(h); h.ok = h.min.st === 0 && gl >= 67; if (h.ok) { R.gotowa = Object.assign({}, o); wpis(k, `Solania i ${gl}% wierzycieli są za. Dla banku to ${h.my}% długu. Można podpisać.`, 'dobry'); } else wpis(k, `Spotkanie ${R.spot}: ${gl}% głosów, minister ${h.min.st ? 'przeciw' : 'za'}.`);
      return dobrze(h.ok ? 'Jest zgoda.' : 'Nie tym razem.', { h });
    },
    oczy(k, i) { const R = k.g.R; if (R.kw < 2 || R.umowa) return zle('Nie ma o czym rozmawiać.'); if (R.wKw >= 2 || R.spot >= R.spotMax) return zle('W tym kwartale nie ma już spotkań.'); const w = i < 0 ? R.stol.min : R.stol.wie[i]; if (w.oczy) return zle('Ta rozmowa już była.'); R.spot++; R.wKw++; w.oczy = 1; return dobrze('Przy kawie mówi się więcej.'); },
    podpisz(k) { const R = k.g.R; if (!R.gotowa) return zle('Nie ma czego podpisać.'); R.umowa = R.gotowa; R.gotowa = null; wpis(k, `Umowa z Solanią podpisana. Bank odzyska ${Math.round(dlaNas(R.umowa))}% długu.`, 'dobry'); return dobrze('Podpisane. Minister zabrał pióro.'); },
    statek(k) { const R = k.g.R; if (R.kw < 2 || R.umowa || R.statek) return zle('Nie ma statku do zajęcia.'); R.statek = 1; R.stol.min.t -= 7; k.g.slady.statek = 1; zauf(k, -3); pamiec(k, 'lind', 'holował zajęty statek Solanii i nie pytał, po co', -1); wpis(k, 'Komornik zajął w porcie statek „Duma Solanii”. Załoga gra w karty, minister zmiękł, listonosz przestał się uśmiechać.'); return dobrze('Statek stoi. Minister usiadł.'); },
    prosba4(k, tak) { const R = k.g.R; if (R.prosba !== 1) return zle('Nikt nie czeka na odpowiedź.'); if (tak && R.kasa < 6) return zle('W kasie nie ma 6 tys. kr.'); R.prosba = 2; k.g.slady.szkola = tak ? 1 : 0; if (tak) { R.kasa = KG.zaokr(R.kasa - 6, 2); zauf(k, 6); pamiec(k, 'wilk', 'szkoła ma nowy dach z pieniędzy banku', 4); wpis(k, 'Dach nad szkołą opłacony. Teodora Wilk przysłała podziękowanie bez jednego błędu.', 'dobry'); } else { zauf(k, -3); pamiec(k, 'wilk', 'bank nie dołożył się do dachu szkoły', -2); wpis(k, 'Szkoła rozstawia wiadra. Dzieci liczą krople na matematyce.'); } return dobrze(); },
    koniec4(k) { const R = k.g.R; if (R.prosba === 1) M4.prosba4(k, false); kwartal4(k); return dobrze(R.kw <= R.ile ? `Kwartał ${R.kw}.` : ''); }
  };
  function oblicz4(k) { const R = k.g.R; R.kw = R.ile; const m = KG.zaokr(wartosc4(R), 1); zapiszWynik(k, { m, um: R.umowa ? Math.round(dlaNas(R.umowa)) : 0 }); const u = R.umowa ? `Solania odda ${Math.round(dlaNas(R.umowa))}% długu${R.umowa.z ? `, a bank dostał w zastaw: ${ZASTAWY[R.umowa.z][0]}` : ''}.` : 'Solania uznaje dług moralnie. Moralność ma kurs 20 za 100.'; k.g.slady.solania = R.umowa ? 1 : 0; if (m >= R.cel) KG.wygrana(k, medalZ(m, R.cel, 1.05, 1.11), `Majątek z obligacjami: ${tys(m)}. ${u}`); else KG.porazka(k, `Majątek z obligacjami to ${tys(m)}, a miało być ${tys(R.cel)}. ${u}`); }
  const cele4 = k => { const R = k.g.R, m = wartosc4(R); return [{ t: 'Majątek z obligacjami', jest: KG.zaokr(m, 1), cel: R.cel, tekst: `${liczba(m, 1)} / ${R.cel} tys. kr`, ok: m >= R.cel, p: ogr(m / R.cel, 0, 1) }, { t: 'Umowa z Solanią', jest: R.umowa ? 1 : 0, cel: 1, tekst: R.umowa ? `odzyskane ${Math.round(dlaNas(R.umowa))}%` : R.kw < 2 ? 'jeszcze płaci' : `spotkania: ${R.spot} z ${R.spotMax}`, ok: !!R.umowa }, { t: 'Kwartał', jest: R.kw, cel: R.ile, tekst: `${R.kw} z ${R.ile}`, p: R.kw / R.ile }]; };
  function bot4(k) {
    const R = k.g.R, mt = MINISTER[R.stol.min.typ], T = R.stol.wie.map(() => [55, 82]), Tm = [15, 62];
    const zaw = (I, v, st) => { if (st === 0) I[1] = Math.min(I[1], v + 2); else { const [a, b] = [[0, 0], [0, 5], [5, 12], [12, 40]][st]; I[0] = Math.max(I[0], v + a - 2); I[1] = Math.min(I[1], v + b + 2); if (I[0] > I[1]) I[1] = I[0] + 3; } }, sr = I => I[0] * 0.4 + I[1] * 0.6;
    while (!k.wynik) {
      for (let n = 0; n < 2 && R.kw >= 2 && !R.umowa && R.spot < R.spotMax && R.wKw < 2; n++) {
        const byl = JSON.stringify(R.hist.map(h => h.o)), l = OFERTY4.filter(o => !byl.includes(JSON.stringify(o)) && wartM(mt, o) >= sr(Tm) && 20 + suma(R.stol.wie, (w) => (wartW(WIERZ[w.typ], o) >= sr(T[R.stol.wie.indexOf(w)]) ? w.ud : 0)) >= 67);
        const o = (l.length ? l : OFERTY4.filter(x => wartM(mt, x) >= sr(Tm))).reduce((a, b) => (dlaNas(b) > dlaNas(a) ? b : a)); if (R.gotowa && dlaNas(o) <= dlaNas(R.gotowa) + 3) break;
        const { h } = M4.propozycja(k, o); h.odp.forEach((x, i) => zaw(T[i], wartW(WIERZ[x.typ], o), x.st)); zaw(Tm, wartM(mt, o), h.min.st);
        if (h.min.st) { Tm[0] = Math.min(Tm[0], Tm[1]); }
      }
      if (R.gotowa && (dlaNas(R.gotowa) >= 52 || R.kw >= 5)) M4.podpisz(k); if (!R.umowa && R.kw === 5 && !R.statek) { M4.statek(k); Tm[0] -= 7; Tm[1] -= 7; }
      if (R.prosba === 1) M4.prosba4(k, R.kasa > 25);
      // obligacje: tylko państwa, którym według budżetu starczy złota do wykupu
      const l = R.oferty.map((o, i) => { const c = R.kraje.find(x => x.id === o.kraj), p = prog4(c, o.do - R.kw), bez = Math.min(...p.map(x => x.zl)); return { i, o, bez, z: bez < 1 ? -1 : ((100 - o.cena) + o.kup * (o.do - R.kw)) / o.cena / (o.do - R.kw) * (bez < 6 ? 0.6 : 1) * (o.do > R.ile + 1 ? 0.3 : 1) }; }).filter(x => x.z > 0).sort((a, b) => b.z - a.z);
      for (const x of l) while (R.oferty[x.i].zost && R.kasa > 10) if (!M4.kup4(k, x.i).ok) break;
      M4.koniec4(k);
    }
  }

  // =====================================================================================================================================================
  //  5. BAŃKA: trzy papiery, dwa z nich to bańki. Fazy (ukryte): 0 spokój, 1 wzrost, 2 gorączka, 3 szczyt, 4 krach, 5 dno. Widać kurs, obrót, dywidendę i sprzedaże zarządu
  // =====================================================================================================================================================
  const PAPIERY5 = [['kanal', 'Towarzystwo Kanału Południowego', 'kanał, którego połowa jest już wykopana'], ['guma', 'Plantacje Gumy Lumbanga', 'gumowce mają trzy lata, akcje rosną szybciej'], ['srebro', 'Kopalnie Monte Plata', 'srebro znaleziono na folderze'], ['sterow', 'Linie Sterowcowe', 'jeden sterowiec, sześć biur'], ['cebule', 'Cebule Ozdobne S.A.', 'cebula „Admirał” kosztuje już tyle co dom'], ['lod', 'Lód z Północy', 'dostawa latem, jeśli dopłynie'], ['eter', 'Radiofonia Uniwersalna', 'na razie jedna stacja i dużo ciszy']];
  const ZDROWE5 = [['wodoc', 'Wodociągi Miejskie', 'rury, liczniki, woda'], ['piwo', 'Browar Podzamcze', 'piwo, od 1712 roku bez zmian'], ['cegla', 'Cegielnia Północna', 'cegły, wszystkie podobne'], ['prom', 'Promy Zatokowe', 'pływają tam i z powrotem']];
  const GLOSY5 = [
    ['{n}: dywidenda wypłacona, zebranie trwało kwadrans.', '{n}: bez zmian. Dziennikarz wyszedł przed końcem.', '{n}: prezes mówił o rurach. Nikt nie bił braw.', '{n}: kilku nowych akcjonariuszy, głównie emerytów.'],
    ['{n}: nowe biuro przy rynku, z palmą.', '{n} kupują już nie tylko znawcy.', '{n}: analityk radzi trzymać. Sam trzyma.', '{n}: kurs rośnie, bo są powody. Podano dwa.'],
    ['Fryzjer z Rybnej radzi kupować {n}.', '{n}: kto nie ma, ten udaje, że ma.', 'Kelner w Bristolii odmówił napiwku. Woli {n}.', '{n}: „tym razem jest inaczej”, mówi książka za 3 kr.', 'Dorożkarz sprzedał konia i kupił {n}.', '{n}: powstał wiersz na cześć kursu.'],
    ['{n}: zarząd sprzedaje „na remont dachu”. Dach jest w Monako.', '{n}: wszyscy chcą kupić, a kurs stoi.', '{n}: nowa emisja, trzecia w tym miesiącu.', '{n}: księgowy przeszedł na emeryturę, ma 34 lata.', '{n}: ostatni sceptyk w mieście właśnie kupił.', '{n}: prezes odwołał konferencję, potem numer telefonu.'],
    ['{n}: przed giełdą tłum, w środku cisza.', '{n}: kupujących brak, sprzedających nie widać końca.', '{n}: prezes „na leczeniu”.', '{n}: papierem akcji ktoś wykleił witrynę.'],
    ['{n}: syndyk szuka kluczy.', '{n}: ramka z akcją kosztuje więcej niż akcja.', '{n}: cisza.']
  ];
  const POKRYCIE = [30, 50, 70];
  const zacznij5 = k => {
    const X = L.r5, b = tasuj(k, PAPIERY5).slice(0, 2), z = wybierz(k, ZDROWE5), mk = ([id, n, op], typ, plan) => { const w = KG.zaokr(1.2 + los(k) * 0.8, 2); return { id, n, op, typ, wart: w, cena: KG.zaokr(w * (typ ? 1.02 + los(k) * 0.12 : 0.78 + los(k) * 0.08), 2), plan, f: 0, hist: [], obrot: 100, zarz: 0, mam: 0, srednia: 0, pol: [], szczyt: 0 }; };
    // plan baniek: tygodnie początku kolejnych faz; druga zaczyna później
    const plan = od => { const p = [od + rzut(k, 1, 2)]; p.push(p[0] + rzut(k, 2, 4)); p.push(p[1] + rzut(k, 2, 4)); p.push(p[2] + 2); p.push(p[3] + rzut(k, 2, 3)); return p; };
    k.g.R = { t: 'banka', tydz: 0, ile: X.tyg, kasa: 60, stale: 90, wkl: 50, wkl0: 50, cel: p4(k, X.cel), pap: tasuj(k, [mk(b[0], 1, plan(1)), mk(b[1], 1, plan(rzut(k, 3, 4))), mk(z, 0, [])]), kr: [], kol: [], pokr: 1, glosy: [], ostrz: 0, krach: 0, dz: [], zal: [] };
    wpis(k, 'Miasto odkryło giełdę. Kolejka po akcje jest dłuższa niż po chleb.'); tydzien5(k);
  };
  function tydzien5(k) {
    const R = k.g.R; R.tydz++; const krachTeraz = R.pap.some(p => p.typ && p.f === 4);
    for (const p of R.pap) {
      const f0 = p.f; if (p.typ) { p.f = 0; p.plan.forEach((t, i) => { if (R.tydz >= t) p.f = i + 1; }); }
      if (R.tydz > 1) {
        const u = los(k); let g; if (p.typ) g = p.f === 0 ? 0.005 + u * 0.03 : p.f === 1 ? 0.06 + u * 0.05 : p.f === 2 ? 0.09 + u * 0.08 : p.f === 3 ? -0.03 + u * 0.06 : p.f === 4 ? -0.4 + u * 0.12 : -0.04 + u * 0.07; else g = (p.wart * 1.05 - p.cena) / p.cena * 0.12 - 0.01 + u * 0.03 - (krachTeraz ? 0.06 : 0); p.cena = Math.max(0.1, KG.zaokr(p.cena * (1 + g), 3)); if (!p.typ) p.wart = KG.zaokr(p.wart * 1.008, 3);
        p.zm = g; p.obrot = Math.round([100, 150, 240, 390, 520, 80][p.f] * (0.8 + los(k) * 0.4)); p.zarz = [0, 1, 2, 7, 3, 0][p.f] ? Math.max(0, [0, 1, 2, 7, 3, 0][p.f] + rzut(k, -1, 2)) : szansa(k, 0.15) ? 1 : 0;
      }
      p.szczyt = Math.max(p.szczyt, p.cena); p.hist.push(p.cena); if (f0 !== 4 && p.f === 4) { R.krach++; wpis(k, `${p.n}: krach. Kurs spadł o ${liczba(-p.zm * 100)}% w tydzień.`, 'zly'); if (R.krach === 1) R.krachT = R.tydz; if (R.ostrz && R.ostrz !== 2) { R.ostrz = 2; zauf(k, 12); wpis(k, 'W gazecie przedrukowali nasze ostrzeżenie. Tym razem na pierwszej stronie.', 'dobry'); } }
      if (R.tydz % 4 === 0 && p.mam) { const d = KG.zaokr(p.mam * p.wart * 0.03, 2); R.kasa += d; wpis(k, `Dywidenda, ${p.n}: ${tys(d, 2)}.`, 'dobry'); }
      // zakłady na spadek
      for (const z of p.pol.slice()) { if (p.cena <= z.c * 0.65) { R.kasa += 5 * z.n; p.pol.splice(p.pol.indexOf(z), 1); wpis(k, `Polisa od krachu wypłaca ${tys(5 * z.n)}: ${p.n}.`, 'dobry'); } else if (z.do <= R.tydz) { p.pol.splice(p.pol.indexOf(z), 1); wpis(k, `Polisa od krachu wygasła: ${p.n}.`); } }
    }
    for (const x of R.kr.slice()) { const p = R.pap.find(q => q.id === x.pap); R.kasa += x.kw * 0.025; const zas = x.szt * p.cena; if (zas < x.kw * 0.97) { R.kr.splice(R.kr.indexOf(x), 1); R.kasa += zas; pamiec(k, x.os, `${pl(x.os, 'stracił', 'straciła')} oszczędności na akcjach kupionych za nasz kredyt`, -3); wpis(k, `${im(x.os)} nie odda. Akcje w zastawie są warte ${tys(zas)}, kredyt był na ${tys(x.kw)}.`, 'zly'); } else if (x.do <= R.tydz) { R.kr.splice(R.kr.indexOf(x), 1); R.kasa += x.kw; wpis(k, `${im(x.os)} spłaca kredyt ${tys(x.kw)}.`, 'dobry'); } }
    R.kasa += R.stale * 0.004; const gor = R.pap.filter(p => p.f === 2 || p.f === 3).length, ru = gor ? -1.2 * gor : R.krach && !krachTeraz ? (R.wkl < R.wkl0 ? 1.5 + k.g.zauf / 40 : 0) : 0; if (ru) { R.wkl = KG.zaokr(R.wkl + ru, 2); R.kasa += ru; }
    if (R.krach && !R.zal.length) { R.zal.push(1); for (const os of Object.keys(k.g.ludzie)) { const o = k.g.ludzie[os]; if (o.ostrz) { delete o.ostrz; pamiec(k, os, 'bank odradził akcje przed krachem', 3); zauf(k, 1.5); } } }
    while (R.kasa < 0) { const p = R.pap.filter(q => q.mam).sort((a, b) => b.mam * b.cena - a.mam * a.cena)[0]; if (p) M5.sprzedaj5(k, R.pap.indexOf(p), Math.min(p.mam, 3)); else if (R.kr.length) M5.wezwij5(k, 0); else { KG.porazka(k, 'W kasie nie ma pieniędzy na wypłaty. Akcje dobrze wyglądają na ścianie.'); return; } }
    R.kasa = KG.zaokr(R.kasa, 3); if (R.tydz > R.ile) { oblicz5(k); return; }
    const bylo = []; R.glosy = tasuj(k, R.pap).slice(0, 3).map(p => { const f = p.typ ? (szansa(k, 0.8) ? p.f : ogr(p.f + (szansa(k, 0.5) ? 1 : -1), 0, 3)) : szansa(k, 0.85) ? 0 : 1; const x = wybierz(k, GLOSY5[f].filter(q => !bylo.includes(q))); bylo.push(x); return x.replace('{n}', p.n); });
    R.kol = []; const g = R.pap.filter(p => p.typ && p.f >= 1 && p.f <= 3); if (g.length && szansa(k, 0.75)) { const zaj = R.kr.map(x => x.os), os = losOs(k, zaj); R.kol.push({ os, kw: rzut(k, 3, 7), pap: wybierz(k, g).id, dec: null }); }
  }
  const akcje5 = R => suma(R.pap, p => p.mam * p.cena), kredyty5 = R => suma(R.kr, x => x.kw), kapital5 = R => R.kasa + R.stale + akcje5(R) + kredyty5(R) - R.wkl;
  const cenaPol = p => (p.obrot < 130 ? 0.8 : p.obrot < 220 ? 1.2 : p.obrot < 320 ? 1.7 : 2.4);
  const M5 = {
    kup5(k, i, n = 1) { const R = k.g.R, p = R.pap[i]; if (!p || n < 1) return zle('Nie ma takiego papieru.'); p.kt = p.kt === undefined || p.kw !== R.tydz ? 0 : p.kt; p.kw = R.tydz; if (p.kt + n > 6) return zle('W tygodniu można kupić najwyżej 6 pakietów jednej spółki.'); if (R.kasa < p.cena * n) return zle('W kasie nie ma tyle pieniędzy.'); R.kasa = KG.zaokr(R.kasa - p.cena * n, 3); p.srednia = KG.zaokr((p.srednia * p.mam + p.cena * n) / (p.mam + n), 3); p.mam += n; p.kt += n; return dobrze(`Kupione: ${n} × ${liczba(p.cena, 2)}.`); },
    sprzedaj5(k, i, n = 1) { const R = k.g.R, p = R.pap[i]; if (!p || p.mam < n || n < 1) return zle('Nie ma tylu pakietów.'); if (p.sw !== R.tydz) { p.sw = R.tydz; p.st = 0; } let z = 0; for (let j = 0; j < n; j++) { p.st++; if (p.st > 5) p.cena = KG.zaokr(p.cena * 0.95, 3); z += p.cena; } p.mam -= n; if (!p.mam) p.srednia = 0; p.hist[p.hist.length - 1] = p.cena; R.kasa = KG.zaokr(R.kasa + z, 3); return dobrze(`Sprzedane: ${n} ${odmiana(n, 'pakiet', 'pakiety', 'pakietów')} za ${tys(z, 2)}.`); },
    polisa(k, i) { const R = k.g.R, p = R.pap[i], c = cenaPol(p); if (suma(p.pol, z => z.n) >= 3) return zle('Najwyżej trzy polisy na jedną spółkę.'); if (R.kasa < c) return zle('W kasie nie ma tyle pieniędzy.'); R.kasa = KG.zaokr(R.kasa - c, 3); p.pol.push({ c: p.cena, do: R.tydz + 5, n: 1 }); wpis(k, `Polisa od krachu, ${p.n}: ${tys(c)}. Wypłaci 5 tys. kr, gdy kurs spadnie do ${liczba(p.cena * 0.65, 2)} przed tygodniem ${R.tydz + 5}.`); return dobrze('Polisa kupiona.'); },
    pokrycie(k, i) { const R = k.g.R; if (!POKRYCIE[i]) return zle('Nie ma takiego pokrycia.'); R.pokr = i; return dobrze(); },
    klient5(k, co) { const R = k.g.R, s = R.kol[0]; if (!s || s.dec) return zle('Przy okienku nikogo nie ma.'); const p = R.pap.find(x => x.id === s.pap); if (co === 'tak') { if (R.kasa < s.kw) return zle('W kasie nie ma tyle pieniędzy.'); R.kasa -= s.kw; R.kr.push({ os: s.os, kw: s.kw, pap: s.pap, szt: s.kw / (POKRYCIE[2 - R.pokr] / 100) / p.cena, do: R.tydz + 5 }); wpis(k, `Kredyt pod akcje: ${im(s.os)}, ${tys(s.kw)}.`); } else if (co === 'ostrzez') { zauf(k, -1); if (R.krach) pamiec(k, s.os, 'bank odradził akcje przed krachem', 2); else k.g.ludzie[s.os].ostrz = 1; wpis(k, `${im(s.os)} wysłuchał${pl(s.os, '', 'a')} rady i ${pl(s.os, 'wyszedł', 'wyszła')} z miną osoby, której ktoś zabrał loterię.`); } else { wpis(k, `${im(s.os)}: odmowa. Idzie do Meridianu, tam nie pytają.`); pamiec(k, s.os, 'pożyczył'.concat(pl(s.os, '', 'a'), ' na akcje w Meridianie, bo u nas była odmowa'), -1); } s.dec = co; return dobrze(); },
    wezwij5(k, i) { const R = k.g.R, x = R.kr[i]; if (!x) return zle('Nie ma takiego kredytu.'); const p = R.pap.find(q => q.id === x.pap), z = Math.min(x.kw, x.szt * p.cena * 0.95); R.kr.splice(i, 1); R.kasa = KG.zaokr(R.kasa + z, 3); pamiec(k, x.os, 'bank wezwał do wcześniejszej spłaty', -1); wpis(k, `${im(x.os)} oddaje przed terminem ${tys(z)}.`); return dobrze('Kredyt ściągnięty.'); },
    ostrzezenie(k) { const R = k.g.R; if (R.ostrz || R.krach) return zle(R.krach ? 'Już wszyscy wiedzą.' : 'Ostrzeżenie już wydrukowane.'); R.ostrz = 1; k.g.slady.ostrzezenie = 1; zauf(k, -4); for (const p of R.pap) if (p.typ) { p.cena = KG.zaokr(p.cena * 0.94, 3); p.hist[p.hist.length - 1] = p.cena; } wpis(k, 'Ogłoszenie na trzeciej stronie: „Cena to nie wartość. Prywatny bank”. Wyśmiano je na pierwszej.'); return dobrze('Wydrukowane.'); },
    koniec5(k) { tydzien5(k); return dobrze(); }
  };
  function oblicz5(k) { const R = k.g.R; R.tydz = R.ile; const m = KG.zaokr(kapital5(R), 1); zapiszWynik(k, { m }); if (m >= R.cel) KG.wygrana(k, medalZ(m, R.cel, 1.035, 1.08), `Kapitał: ${tys(m)}. Na rynku zostały puste gabloty i kilka osób, które mówią, że od początku wiedziały.`); else KG.porazka(k, `Kapitał: ${tys(m)}, a właściciele wkładów oczekiwali ${tys(R.cel)}. ${akcje5(R) > 15 ? 'Akcje zostały. Ich kurs też gdzieś jest.' : 'Ostrożność też kosztuje, zwłaszcza gdy inni liczą cudze zyski.'}`); }
  const cele5 = k => { const R = k.g.R, m = kapital5(R); return [{ t: 'Kapitał własny', jest: KG.zaokr(m, 1), cel: R.cel, tekst: `${liczba(m, 1)} / ${R.cel} tys. kr`, ok: m >= R.cel, p: ogr(m / R.cel, 0, 1) }, { t: 'Tydzień', jest: R.tydz, cel: R.ile, tekst: `${R.tydz} z ${R.ile}`, p: R.tydz / R.ile }]; };
  function bot5(k) {
    const R = k.g.R, wys = {};
    while (!k.wynik) {
      R.pap.forEach((p, i) => {
        const pe = p.cena / p.wart, gor = (p.obrot > 310 ? 2 : p.obrot > 260 ? 1 : 0) + (p.zarz >= 5 ? 2 : p.zarz >= 4 ? 1 : 0) + (p.zm < 0.05 && pe > 1.8 ? 2 : 0) + (pe > 2.6 ? 1 : 0); if (p.zm < -0.15 || gor >= 2) wys[i] = 1;
        if (wys[i] && p.mam && pe > 1.05) { const n = p.zm < -0.15 || gor >= 4 ? Math.min(p.mam, 9) : Math.min(p.mam, 5); M5.sprzedaj5(k, i, n); if (gor >= 2 && p.zm > -0.1 && !p.pol.length) M5.polisa(k, i); }
      });
      const kup = R.pap.map((p, i) => ({ i, p, pe: p.cena / p.wart })).filter(x => !wys[x.i]).map(x => Object.assign(x, { o: x.pe < 0.95 ? 0.5 : x.p.zm > 0.045 && x.pe < 1.7 ? 2 : 0 })).filter(x => x.o).sort((a, b) => b.o - a.o); const zap = 8;
      for (const x of kup) for (let n = 0; n < 6; n++) if (R.kasa - x.p.cena > zap + (x.o < 1 ? 12 : 0)) M5.kup5(k, x.i, 1);
      const s = R.kol[0]; if (s && !s.dec) { const i = R.pap.findIndex(p => p.id === s.pap), p = R.pap[i]; M5.klient5(k, !wys[i] && p.cena / p.wart < 1.4 && R.kasa > 14 ? 'tak' : 'ostrzez'); }
      for (let i = R.kr.length - 1; i >= 0; i--) if (wys[R.pap.findIndex(p => p.id === R.kr[i].pap)]) M5.wezwij5(k, i);
      M5.koniec5(k);
    }
  }

  // =====================================================================================================================================================
  //  6. KOLEJKA PRZED DRZWIAMI: każdy ma swój strach i zaraża nim sąsiadów; dwa okienka i jeden gest na godzinę, gotówki jest mniej niż wkładów
  // =====================================================================================================================================================
  const PLOTKI6 = ['Ktoś widział prezesa z walizką. Prezes niósł buty do szewca.', 'Podobno pieniądze w środku są z czekolady.', 'Podobno po południu zabraknie banknotów.', 'Ktoś słyszał, że Meridian już zamknął drzwi. Boczne.', 'Podobno płacą tylko do litery K.', 'Listonosz przyniósł grubą kopertę. Wystarczyło.', 'Pies sąsiada omija bank łukiem.', 'Ktoś powiedział „spokojnie” i zrobiło się gorzej.'];
  const TLUM6 = ['Mam tu na pogrzeb. Swój.', 'Wszyscy stoją, to stoję.', 'Nie boję się. Szwagier się boi, a on czyta gazety.', 'Ja tylko na chwilę, od szóstej rano.', 'Mam trzydzieści lat oszczędności i dziesięć minut przerwy.', 'Pan przede mną ma kapelusz. Nic nie widzę.', 'W 1974 też mówili, że spokojnie.', 'Wezmę wszystko i jutro przyniosę z powrotem. Chyba.', 'Dzieci w szkole, obiad na gazie.', 'Czy tu się płaci za parasol?', 'Mnie wystarczy zobaczyć.', 'Sąsiadka wypłaciła. Ja nie jestem gorszy.', 'Mam kwit z 1982. Czy jeszcze ważny?', 'Kto ostatni?'];
  const GESTY = { kawa: { n: 'Kawa i bułki', op: 'pięć osób od wybranego miejsca: strach −11', c: 0.3, przerwa: 1 }, skrzynie: { n: 'Skrzynia z banknotami', op: 'przenieś ją wzdłuż kolejki: wszyscy −8, przy kasie poniżej 12 tys. tylko −2', przerwa: 4 }, przemowa: { n: 'Kilka słów ze schodów', op: 'pierwsze osiem osób, tym mocniej, im większe zaufanie miasta', przerwa: 6 }, muzyka: { n: 'Saksofon Eliasza', op: 'wszyscy −10', przerwa: 8 }, przestaw: { n: 'Przestaw osobę', op: 'wskaż kogo, potem miejsce', przerwa: 0 } };
  const ZRODLA6 = { meridian: { n: 'Meridian', kw: 14, za: 2, op: '14 tys. kr za 2 godziny. Van Aarden zapamięta przysługę.' }, wdowy: { n: 'Kasa Wdów i Kapitanów', kw: 7, za: 3, op: '7 tys. kr za 3 godziny, bez haczyków.' }, kredyty: { n: 'Sprzedaż kredytów', kw: 8, za: 1, op: '8 tys. kr za godzinę, stracimy 4 tys. kapitału.' }, nadzor: { n: 'Nadzór bankowy', kw: 11, za: 7, op: '11 tys. kr za 7 godzin. Tyle trwa ich obieg dokumentów.' } };
  const NOC6 = { gazeta: { n: 'Bilans w gazecie', op: 'jutro nowi przychodzą spokojniejsi (−12)' }, wizyty: { n: 'Trzy wizyty domowe', op: 'troje najbardziej przestraszonych nie wróci' }, transport: { n: 'Nocny transport gotówki', op: '+7 tys. kr, koszt 1 tys.' }, plotka: { n: 'Rozmowa z plotkarzami', op: 'jutro przyjdzie najwyżej jeden' }, sen: { n: 'Przespać się', op: 'jutro dodatkowy gest o ósmej' } };
  const NAPLYW = [3.7, 3.4, 2.4];
  function osoba6(k, od, st) {
    const R = k.g.R, zna = szansa(k, 0.5) ? losOs(k, R.kol.map(x => x.os).filter(Boolean).concat(R.byli)) : null, w = zna ? lubi(k, zna) : 0, pli = R.maxPl > 0 && szansa(k, 0.14); let s = (st === undefined ? rzut(k, 42, 78) : st) + od - w * 5 - (R.gaz ? 12 : 0); if (k.g.slady.ostrzezenie) s -= 6;
    const p = zna ? OS[zna].p : szansa(k, 0.5) ? 'k' : 'm', typ = zna && w >= 3 ? 'spokojny' : pli && !zna ? 'plotkarz' : 'zwykly'; if (typ === 'plotkarz') R.maxPl--; if (zna) R.byli.push(zna);
    return { nr: ++R.nr, os: zna, n: zna ? im(zna) : `${wybierz(k, IMIONA[p])} ${wybierz(k, NAZWISKA)[0]}`, p, wyg: zna ? OS[zna].wyg.slice() : wyglad3(k, p), kw: KG.zaokr(0.8 + los(k) * los(k) * 4.4 + (zna ? 0.4 : 0), 1), st: typ === 'spokojny' ? 12 : typ === 'plotkarz' ? 92 : ogr(Math.round(s), 20, 95), typ, t: typ === 'spokojny' && k.g.ludzie[zna].pam.length ? 'Stoję, żeby inni widzieli, że się nie boję.' : wybierz(k, TLUM6), g: 0 };
  }
  const zacznij6 = k => {
    const X = L.r6, g = k.g; g.R = { t: 'kolejka', dzien: 1, ile: X.dni, godz: 0, kasa: p4(k, X.kasa), wkl: 180, kred: 165, obl: 0, kol: [], nr: 0, byli: [], maxPl: 2 + (KG.POZIOMY[k.poz].nr > 1 ? 1 : 0), dec: [null, null], gest: 0, uzyte: {}, zr: {}, dost: [], gaz: 0, noc: 0, wybN: [], wyszlo: 0, wypl: 0, uspok: 0, plotka: null, dz: [], poswiata: 0, max: 7 };
    g.R.kasa0 = g.R.kasa; g.R.obl = KG.zaokr(180 + 40 - g.R.kasa - 165, 1); if (g.R.obl < 0) { g.R.kred += g.R.obl; g.R.obl = 0; }
    wpis(k, 'Po krachu ktoś zapytał głośno, czy bank ma jeszcze pieniądze. Przed otwarciem stoi już kilkanaście osób.', 'zly'); for (let i = 0; i < 13; i++) g.R.kol.push(osoba6(k, i < 4 ? 8 : 0));
  };
  const sredni6 = R => (R.kol.length ? suma(R.kol, x => x.st) / R.kol.length : 0);
  const moc6 = (k, o) => Math.round(14 + k.g.zauf / 10 + (o.os ? lubi(k, o.os) * 4 : 0));
  const M6 = {
    okienko(k, i, co) { const R = k.g.R, o = R.kol[i]; if (R.noc || i > 1 || !o) return zle('Przy tym okienku nikogo nie ma.'); if (co && co !== 'rozmowa' && R.kasa - (R.dec[1 - i] && R.dec[1 - i] !== 'rozmowa' && R.kol[1 - i] ? R.kol[1 - i].kw * (R.dec[1 - i] === 'polowa' ? 0.5 : 1) : 0) < o.kw * (co === 'polowa' ? 0.5 : 1)) return zle('W kasie nie ma tyle pieniędzy.'); R.dec[i] = R.dec[i] === co ? null : co; return dobrze(); },
    gest(k, co, a, b) {
      const R = k.g.R, G = GESTY[co]; if (R.noc || !G) return zle('Drzwi są zamknięte.'); if (R.gest >= 1 + (R.dodG || 0)) return zle('Na tę godzinę wystarczy gestów.'); if (co === 'muzyka' && k.g.slady.saks) return zle('Saksofon sprzedano kupcowi z miasta.'); if (R.uzyte[co] > (R.dzien - 1) * 8 + R.godz) return zle('To jeszcze za wcześnie, ludzie pamiętają poprzedni raz.');
      if (co === 'kawa') { if (!(a >= 0) || !R.kol[a]) return zle('Wskaż miejsce w kolejce.'); if (R.kasa < 0.3) return zle('Nie ma nawet na bułki.'); R.kasa = KG.zaokr(R.kasa - 0.3, 2); R.kol.slice(a, a + 5).forEach(o => { if (o.typ !== 'plotkarz') o.st = ogr(o.st - 11, 5, 100); }); }
      if (co === 'skrzynie') { const m = R.kasa >= 12 ? 8 : 2; R.kol.forEach(o => { if (o.typ !== 'plotkarz') o.st = ogr(o.st - m, 5, 100); }); }
      if (co === 'przemowa') { const m = Math.round(3 + k.g.zauf / 9); R.kol.slice(0, 8).forEach(o => { if (o.typ !== 'plotkarz') o.st = ogr(o.st - m, 5, 100); }); }
      if (co === 'muzyka') R.kol.forEach(o => { if (o.typ !== 'plotkarz') o.st = ogr(o.st - 10, 5, 100); });
      if (co === 'przestaw') { if (!R.kol[a] || !R.kol[b] || a === b) return zle('Wskaż osobę i nowe miejsce.'); const [o] = R.kol.splice(a, 1); R.kol.splice(b, 0, o); R.dec = [null, null]; }
      R.uzyte[co] = (R.dzien - 1) * 8 + R.godz + G.przerwa; R.gest++; wpis(k, { kawa: 'Lucia Ferrante roznosi kawę. Rachunek z ciastkiem.', skrzynie: R.kasa >= 12 ? 'Skrzynia z banknotami wędruje wzdłuż kolejki. Ludzie liczą wzrokiem.' : 'Skrzynia jest lekka i to widać.', przemowa: 'Kilka zdań ze schodów. Bez słowa „spokojnie”.', muzyka: 'Eliasz Moreau gra pod oknem. Druga połowa kolejki zapomniała, po co stoi.', przestaw: 'Ktoś zmienił miejsce w kolejce. Uprzejmie.' }[co], 'dobry'); return dobrze();
    },
    telefon(k, co) { const R = k.g.R, Z = ZRODLA6[co]; if (R.noc) return zle('O tej porze nikt nie odbiera.'); if (R.zr[co]) return zle('Tam już dzwoniono.'); R.zr[co] = 1; R.dost.push({ co, kw: Z.kw, kiedy: (R.dzien - 1) * 8 + R.godz + Z.za }); if (co === 'meridian') k.g.slady.meridian = 1; if (co === 'kredyty') { R.kred = KG.zaokr(R.kred - 12, 1); } wpis(k, `Telefon: ${Z.n}. ${tys(Z.kw)} w drodze.`); return dobrze('Pieniądze są w drodze.'); },
    godzina(k) {
      const R = k.g.R; if (R.noc) return zle('Jest noc.'); const wych = [], d = R.dec; R.pokaz = [];
      for (const i of [0, 1]) { const o = R.kol[i], co = d[i]; if (!o || !co) continue; const sas = m => R.kol.slice(i + 1, i + 4).forEach(x => { if (x.typ !== 'plotkarz' && x.typ !== 'spokojny') x.st = ogr(x.st + m, 5, 100); });
        if (co === 'calosc' && R.kasa >= o.kw) { R.kasa -= o.kw; R.wkl -= o.kw; R.wypl += o.kw; wych.push(o); sas(-7); R.pokaz.push({ n: o.n, t: `wypłata ${tys(o.kw)}` }); }
        else if (co === 'polowa' && R.kasa >= o.kw / 2) { if (o.st < 60) { R.kasa -= o.kw / 2; R.wkl -= o.kw / 2; R.wypl += o.kw / 2; wych.push(o); R.pokaz.push({ n: o.n, t: `bierze połowę: ${tys(o.kw / 2)}` }); } else { o.st = ogr(o.st + 6, 5, 100); sas(6); R.pokaz.push({ n: o.n, t: 'nie chce połowy, chce całość' }); } }
        else if (co === 'rozmowa') { if (o.typ === 'plotkarz') { R.pokaz.push({ n: o.n, t: 'mówi więcej, niż słucha' }); } else { o.st = ogr(o.st - moc6(k, o), 5, 100); if (o.st <= 30) { wych.push(o); R.uspok++; sas(-4); if (o.os) pamiec(k, o.os, 'w czasie paniki wrócił'.concat(pl(o.os, '', 'a'), ' z kolejki do domu, bez wypłaty'), 1); R.pokaz.push({ n: o.n, t: 'zostawia wkład i wraca do domu' }); } else R.pokaz.push({ n: o.n, t: 'słucha, ale jeszcze stoi' }); } } }
      R.kol = R.kol.filter(o => !wych.includes(o)); R.wyszlo += wych.length; R.dec = [null, null]; R.gest = 0; R.dodG = 0; R.godz++;
      const t = (R.dzien - 1) * 8 + R.godz; for (const x of R.dost.filter(y => y.kiedy <= t)) { R.dost.splice(R.dost.indexOf(x), 1); R.kasa += x.kw; R.kol.forEach(o => { if (o.typ !== 'plotkarz') o.st = ogr(o.st - 5, 5, 100); }); wpis(k, `Furgonetka pod drzwiami: ${tys(x.kw)}. ${ZRODLA6[x.co].n}. Kolejka widziała skrzynie.`, 'dobry'); }
      // strach przechodzi na sąsiadów
      const st = R.kol.map(o => o.st); R.kol.forEach((o, i) => { if (o.typ === 'plotkarz' || o.typ === 'spokojny') return; const s = [st[i - 1], st[i + 1]].filter(x => x !== undefined); let z = s.length ? (suma(s) / s.length - o.st) * 0.22 : 0; for (const j of [i - 2, i - 1, i + 1, i + 2]) if (R.kol[j]) z += R.kol[j].typ === 'plotkarz' ? 6 : R.kol[j].typ === 'spokojny' ? -6 : 0; if (R.kasa < 10) z += 4; o.st = ogr(Math.round(o.st + z + 3.5), 5, 100); o.g++; });
      R.plotka = null; if (szansa(k, 0.45) && R.kol.length > 5) { const od = rzut(k, 0, R.kol.length - 4); R.kol.slice(od, od + 5).forEach(o => { if (o.typ !== 'spokojny') o.st = ogr(o.st + 9, 5, 100); }); R.plotka = { od, t: wybierz(k, PLOTKI6) }; wpis(k, R.plotka.t, 'zly'); }
      const idzie = R.kol.filter((o, i) => i > 1 && o.typ !== 'spokojny' && o.st <= 20); if (idzie.length) { R.kol = R.kol.filter(o => !idzie.includes(o)); R.uspok += idzie.length; wpis(k, `${idzie.length} ${odmiana(idzie.length, 'osoba przypomniała', 'osoby przypomniały', 'osób przypomniało')} sobie o obiedzie i ${odmiana(idzie.length, 'poszła', 'poszły', 'poszło')} do domu.`, 'dobry'); }
      const sr = sredni6(R); if (sr >= 88 && R.kol.length >= 8) { KG.porazka(k, 'Strach dotarł na początek kolejki szybciej niż pieniądze. Drzwi nie wytrzymały, a szyba miała 80 lat.'); return dobrze(); }
      if (R.kasa < 0.3 && !R.dost.length && Object.keys(R.zr).length === 4) { KG.porazka(k, 'Kasa jest pusta. Majątek banku stoi po całym mieście w postaci cudzych dachów i łodzi, ale nikt nie przyszedł po dach.'); return dobrze(); }
      if (R.godz < L.r6.godzin) { const n = Math.floor(NAPLYW[R.dzien - 1] * (0.35 + sr / 70) * KG.poz(k, 0.9, 1.12, 1.18, 1.28) + los(k)); for (let i = 0; i < n && R.kol.length < 24; i++) R.kol.push(osoba6(k, Math.round((sr - 55) / 4))); return dobrze(); }
      if (R.dzien === R.ile) { oblicz6(k); return dobrze(); } R.noc = 1; R.wybN = []; R.kasa = KG.zaokr(R.kasa, 2); wpis(k, 'Siedemnasta. Drzwi zamknięte normalnie, na klucz, bez biegania.'); return dobrze();
    },
    noc6(k, l) {
      const R = k.g.R; if (!R.noc) return zle('Jest dzień.'); if (!Array.isArray(l) || l.length !== 2 || l[0] === l[1] || l.some(x => !NOC6[x])) return zle('Wybierz dwie rzeczy na tę noc.'); if (l.includes('transport') && R.kasa < 1) return zle('Nie ma czym zapłacić za transport.');
      R.noc = 0; R.dzien++; R.godz = 0; R.uzyte = {}; let zost = R.kol.filter(o => o.st >= 50 && o.typ !== 'spokojny'); zost.sort((a, b) => b.st - a.st); if (l.includes('wizyty')) { zost.filter(o => o.typ !== 'plotkarz').slice(0, 3).forEach(o => { zost = zost.filter(x => x !== o); if (o.os) pamiec(k, o.os, 'dostał'.concat(pl(o.os, '', 'a'), ' wizytę z banku o ósmej wieczorem i spokojną noc'), 1); }); }
      R.gaz = l.includes('gazeta') ? 1 : 0; R.maxPl = l.includes('plotka') ? 1 : 2 + (KG.POZIOMY[k.poz].nr > 1 ? 1 : 0); if (l.includes('plotka')) zost = zost.filter(o => o.typ !== 'plotkarz'); if (l.includes('transport')) R.kasa += 6; R.dodG = l.includes('sen') ? 1 : 0; zost.forEach(o => { o.st = ogr(o.st - 8, 30, 90); o.g = 0; });
      R.kol = zost.slice(0, 14); const n = Math.max(0, [0, 9, 6][R.dzien - 1] - Math.floor(zost.length / 3)); for (let i = 0; i < n; i++) R.kol.push(osoba6(k, 0)); wpis(k, `Dzień ${R.dzien}. Przed drzwiami: ${R.kol.length}.`); return dobrze();
    }
  };
  function oblicz6(k) {
    const R = k.g.R, n = R.kol.filter(o => o.typ !== 'spokojny').length; R.kasa = KG.zaokr(R.kasa, 1); zapiszWynik(k, { m: R.kasa, uspok: R.uspok, wypl: KG.zaokr(R.wypl, 1) }); if (n > R.max) { KG.porazka(k, `Trzeci dzień się skończył, a na ulicy nadal stoi ${n} ${odmiana(n, 'osoba', 'osoby', 'osób')}. Jutro przyjdą z krewnymi. Nadzór zamyka drzwi od zewnątrz.`); return; }
    KG.wygrana(k, R.kasa >= R.kasa0 * 1.12 && n <= 3 ? 3 : R.kasa >= R.kasa0 * 0.85 ? 2 : 1, `Siedemnasta, trzeci dzień. Na ulicy ${n ? `${n} ${odmiana(n, 'osoba', 'osoby', 'osób')}` : 'nikogo'}, w kasie ${tys(R.kasa)}. ${R.uspok} ${odmiana(R.uspok, 'osoba poszła', 'osoby poszły', 'osób poszło')} do domu bez wypłaty. Kawa kosztowała mniej niż strach.`);
  }
  const cele6 = k => { const R = k.g.R, n = R.kol.filter(o => o.typ !== 'spokojny').length; return [{ t: 'Trzeci dzień, 17:00', jest: (R.dzien - 1) * 8 + R.godz, cel: 24, tekst: `dzień ${R.dzien}, ${R.noc ? 'noc' : `${9 + R.godz}:00`}`, p: ((R.dzien - 1) * 8 + R.godz) / 24 }, { t: `Na koniec w kolejce najwyżej ${R.max}`, jest: n, cel: R.max, tekst: `${n} ${odmiana(n, 'osoba', 'osoby', 'osób')}`, ok: n <= R.max, p: n <= R.max ? 1 : R.max / n }, { t: 'Kasa nie jest pusta', jest: KG.zaokr(R.kasa, 1), cel: 0, tekst: tys(R.kasa), ok: R.kasa >= 1, zle: R.kasa < 8, p: ogr(R.kasa / 50, 0, 1) }]; };
  function bot6(k) {
    const R = k.g.R, wolno = co => !(R.uzyte[co] > (R.dzien - 1) * 8 + R.godz);
    for (let kr6 = 0; kr6 < 60 && !k.wynik; kr6++) {
      if (R.noc) { const w = []; if (R.kasa < 24) w.push('transport'); if (R.kol.some(o => o.typ === 'plotkarz')) w.push('plotka'); for (const x of ['wizyty', 'gazeta', 'plotka']) if (w.length < 2 && !w.includes(x)) w.push(x); M6.noc6(k, w.slice(0, 2)); continue; }
      if (R.kasa < 30) for (const z of ['nadzor', 'wdowy']) if (!R.zr[z]) M6.telefon(k, z); if (R.kasa < 18 && !R.zr.kredyty) M6.telefon(k, 'kredyty'); if (R.kasa < 12 && !R.zr.meridian) M6.telefon(k, 'meridian');
      for (let g = 0; g < 1 + (R.dodG || 0); g++) {
        const pi = R.kol.findIndex(o => o.typ === 'plotkarz'); let naj = null, naw = 0; const doda = (co, w, a) => { if (wolno(co) && w > naw) { naw = w; naj = [co, a]; } }, czyn = l => suma(l, o => (o.typ === 'zwykly' ? Math.min(11, o.st) : 0) * (o.st > 40 ? 1 : 0.6));
        for (let a = 0; a < R.kol.length; a++) doda('kawa', czyn(R.kol.slice(a, a + 5)), a); if (R.kasa >= 12) doda('skrzynie', czyn(R.kol) * 0.72); doda('przemowa', czyn(R.kol.slice(0, 8)) * (3 + k.g.zauf / 9) / 11); if (!k.g.slady.saks) doda('muzyka', czyn(R.kol) * 0.93); if (pi > 1) doda('przestaw', 62, pi);
        if (naj) naj[0] === 'przestaw' ? M6.gest(k, 'przestaw', naj[1], 0) : M6.gest(k, ...naj);
      }
      for (const i of [0, 1]) { const o = R.kol[i]; if (!o) continue; const m = moc6(k, o); if (o.typ === 'plotkarz') { M6.okienko(k, i, 'calosc'); continue; } if (o.typ === 'spokojny') { M6.okienko(k, i, 'rozmowa'); continue; } if (o.st - m <= 30) M6.okienko(k, i, 'rozmowa'); else if (o.st < 60 && o.kw > 1.6) M6.okienko(k, i, 'polowa'); else if (o.kw <= 2.4 && R.kasa > 6) M6.okienko(k, i, 'calosc'); else M6.okienko(k, i, 'rozmowa'); }
      M6.godzina(k);
    }
  }

  // =====================================================================================================================================================
  //  7. UPADEK OLBRZYMA: osiem teczek po pięć kredytów i trzy materiały do porównań. Zaznaczenie wpisu kosztuje godzinę. Potem licytacja par oddziałów
  // =====================================================================================================================================================
  const ODDZ = ['Port', 'Rynek', 'Górne Miasto', 'Dworzec', 'Stare Doki', 'Uzdrowisko', 'Garncarnia', 'Przedmieście'], CENTRALA = 'ul. Pałacowa 1';
  const TRIKI = {
    zastaw2: { n: 'Zastaw użyty dwa razy', x: 0.3 }, martwy: { n: 'Dłużnik nie istnieje', x: 0 }, kurs: { n: 'Kurs sprzed krachu', x: null }, nowy: { n: 'Dług spłacony nowym długiem', x: 0.4 }, swoj: { n: 'Pożyczka dla samych siebie', x: 0 }, suma: { n: 'Suma się nie zgadza', x: null }
  };
  const ZAST7 = ['kamienica', 'tartak', 'młyn', 'statek rzeczny', 'winnica', 'hotel', 'cegielnia', 'sad', 'magazyn', 'kino', 'warsztat', 'browar'], SPOLKI7 = ['Hurtownia', 'Garbarnia', 'Fabryka Kapeluszy', 'Skład Węgla', 'Przędzalnia', 'Wytwórnia Lin', 'Zakład Kamieniarski', 'Dom Mody', 'Młyn Parowy', 'Winiarnia', 'Drukarnia', 'Tartak'], PO7 = ['Bracia Holt', 'Morski', 'Perła', 'i Synowie', 'Zachód', 'Merkury', 'Trzy Dęby', 'Północ', 'Aurora', 'Delfin', 'Pod Lipą', 'Wisłok'];
  // plansza musi dać się wygrać: przy pełnej wiedzy i znanych granicach rywali zysk z zapasem przekracza cel
  const zacznij7 = k => { for (let p = 0; p < 40; p++) { plansza7(k); const R = k.g.R, l = R.pak.map((q, i) => prawda7(R, i) - Math.max(...q.ryw.map(r => r.max), 0) - 8).filter(x => x > 0); if (suma(l) >= R.cel - R.kap + 4) break; } };
  const plansza7 = k => {
    const X = L.r7, g = k.g, uz = new Set(), nazwa = () => { let x; do x = szansa(k, 0.55) ? `${wybierz(k, SPOLKI7)} „${wybierz(k, PO7)}”` : `${wybierz(k, IMIONA[szansa(k, 0.5) ? 'k' : 'm'])} ${wybierz(k, NAZWISKA)[0]}`; while (uz.has(x)); uz.add(x); return x; }, nry = new Set(), nr = () => { let x; do x = `${wybierz(k, ['H', 'K', 'T', 'M'])}-${rzut(k, 1001, 9899)}`; while (nry.has(x)); nry.add(x); return x; };
    const kursy = tasuj(k, PAPIERY5).slice(0, 4).map(([id, n], i) => ({ id, n, kurs: i < 2 ? KG.zaokr(0.3 + los(k) * 0.4, 1) : KG.zaokr(1.8 + los(k) * 1.4, 1), krach: i < 2 ? 1 : 0, byl: 0 })); kursy.forEach(x => { x.byl = x.krach ? KG.zaokr(2.6 + los(k) * 1.6, 1) : x.kurs; });
    const dz = () => rzut(k, 260, 310), tec = tasuj(k, ODDZ).map(n => ({ n, wkl: 0, poz: [], suma: 0, dom: rzut(k, 4, 10) }));
    for (const t of tec) for (let i = 0; i < 5; i++) { const ak = szansa(k, 0.24), kw = rzut(k, 8, 26), p = wybierz(k, kursy.filter(x => !x.krach)); t.poz.push({ n: nazwa(), adr: `ul. ${wybierz(k, ULICE)} ${rzut(k, 2, 60)}`, kw, z: ak ? { t: 'akcje', pap: p.id, szt: Math.ceil(kw * 1.25 / p.byl), po: p.byl } : { t: wybierz(k, ZAST7), nr: nr() }, wd: dz(), wk: KG.zaokr(kw * (0.04 + los(k) * 0.05), 1), trik: null, st: 0 }); }
    // rozmieszczenie sztuczek: dwa oddziały czyste, reszta 1–3 sztuczki
    const bru = tasuj(k, [0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 6), l = ['martwy', 'martwy', 'kurs', 'kurs', 'nowy', 'nowy', 'swoj', 'swoj', 'suma', 'suma', 'zastaw2', 'zastaw2'], zgon = [nazwa(), nazwa(), nazwa()], prz = []; let j = 0;
    for (const ty of tasuj(k, l)) {
      const t = tec[bru[j++ % (j <= 6 ? 6 : 4)]], w = tasuj(k, t.poz.filter(x => !x.trik))[0]; if (!w && ty !== 'suma') continue;
      if (ty === 'suma') { if (t.brak) continue; t.brak = rzut(k, 9, 18); continue; } w.trik = ty; w.str = KG.zaokr(w.kw * (1 - (TRIKI[ty].x || 0)), 1);
      if (ty === 'martwy') zgon.push(w.n); if (ty === 'swoj') w.adr = CENTRALA; if (ty === 'nowy') { w.z = { t: wybierz(k, ZAST7), nr: nr() }; prz.push({ d: w.wd - rzut(k, 0, 1), z: wybierz(k, tec.filter(x => x !== t)).n, n: w.n, kw: w.wk, p: 1 }); }
      if (ty === 'kurs') { const p = wybierz(k, kursy.filter(x => x.krach)); w.z = { t: 'akcje', pap: p.id, szt: Math.ceil(w.kw * 1.25 / p.byl), po: p.byl }; w.str = KG.zaokr(Math.max(1, w.kw - w.z.szt * p.kurs), 1); }
      if (ty === 'zastaw2') { const in2 = tasuj(k, tec.filter(x => x !== t).flatMap(x => x.poz).filter(x => !x.trik && x.z.nr))[0]; if (w.z.t === 'akcje') w.z = { t: 'kamienica', nr: '' }; w.z = Object.assign({}, in2.z); in2.para = 1; w.para = 1; }
    }
    // zmyłki: przelewy dla innych dłużników i w innym dniu
    for (const w of tasuj(k, tec.flatMap(t => t.poz.map(p => [t, p]))).filter(([, p]) => !p.trik).slice(0, 6)) { const [t, p] = w, inn = szansa(k, 0.5); prz.push({ d: inn ? p.wd - rzut(k, 9, 30) : p.wd, z: wybierz(k, tec.filter(x => x !== t)).n, n: p.n, kw: inn ? p.wk : KG.zaokr(p.wk + 0.7 + los(k) * 2, 1) }); }
    for (const t of tec) { const s = suma(t.poz, x => x.kw); t.suma = s + (t.brak || 0); t.wkl = Math.round(t.suma * (0.75 + los(k) * 0.08)); t.sumSt = 0; }
    const kol = tasuj(k, [0, 1, 2, 3, 4, 5, 6, 7]), pak = [0, 1, 2, 3].map(i => ({ o: [kol[i * 2], kol[i * 2 + 1]], stan: null, cena: 0 }));
    g.R = { t: 'olbrzym', faza: 'ksiegi', godz: p4(k, X.godziny) - (g.slady.meridian ? 1 : 0), kap: X.kapital, got: 95, cel: p4(k, X.cel), tec, kursy, zgon: tasuj(k, zgon), prz: prz.sort((a, b) => a.d - b.d), pak, li: null, i: 0, znal: 0, pud: 0, kali: g.slady.kaligraf === 'nasz' ? 2 : 0, dz: [], ciul: 0 };
    g.R.pak.forEach((p, i) => { const pr = prawda7(g.R, i), dek = suma(p.o, j => nettoP(tec[j], false)), nr3 = KG.POZIOMY[k.poz].nr; p.ryw = [{ id: 'ach', max: Math.round(pr * (0.42 + los(k) * 0.3) + rzut(k, -4, 4) + nr3 * 3 - 4), pas: 0 }, { id: 'nor', max: Math.round(dek * (0.2 + los(k) * 0.32) - (nr3 ? 0 : 5)), pas: 0 }]; });
    wpis(k, 'Bank Meridian zamknął drzwi o 11:40. O 11:41 prezes van Aarden wyjechał. Syndyk daje nam klucz do archiwum i krótki termin.');
    if (g.slady.meridian) wpis(k, 'Van Aarden zostawił liścik: „Pamiętam o pożyczce z czasu paniki”. Szukanie klucza zajęło godzinę.', 'zly');
  };
  const nettoP = (t, wszystko) => t.suma + t.dom - t.wkl - suma(t.poz, x => (x.trik && (wszystko || x.st === 2) ? x.str : 0)) - (t.brak && (wszystko || t.sumSt === 2) ? t.brak : 0);
  const wycena = (k, i) => { const R = k.g.R; return KG.zaokr(suma(R.pak[i].o, j => nettoP(R.tec[j], false)), 1); }, prawda7 = (R, i) => suma(R.pak[i].o, j => nettoP(R.tec[j], true));
  const pasujeTrik = (R, t, w, typ) => { if (typ === 'suma') return !!t.brak; if (typ === 'zastaw2') return w.trik === 'zastaw2' || !!w.para; return w.trik === typ; };
  const kap7 = (R, wsz) => KG.zaokr(R.kap + suma(R.pak, (p) => (p.stan === 'my' ? (wsz ? prawda7(R, R.pak.indexOf(p)) : suma(p.o, j => nettoP(R.tec[j], false))) - p.cena : 0)) - (R.ciul ? 10 : 0), 1);
  const M7 = {
    zaznacz(k, a, b, typ) {
      const R = k.g.R, t = R.tec[a], w = b === 's' ? null : t && t.poz[b]; if (R.faza !== 'ksiegi') return zle('Archiwum jest już zamknięte.'); if (!t || !TRIKI[typ] || !w && b !== 's') return zle('Wskaż wpis i powód.'); if ((typ === 'suma') !== (b === 's')) return zle(typ === 'suma' ? 'Ten powód dotyczy sumy na dole teczki.' : 'Suma na dole może się tylko zgadzać albo nie.'); if (R.godz < 1) return zle('Nie ma już godzin.'); if ((w ? w.st : t.sumSt) === 2) return zle('To już znalezione.');
      R.godz--; if (!pasujeTrik(R, t, w || {}, typ)) { R.pud++; if (w) w.st = w.trik ? 3 : 1; else t.sumSt = 1; return dobrze(w && w.trik ? 'Coś tu jest nie tak, ale z innego powodu.' : 'Tu wszystko się zgadza. Godzina minęła.', { pudlo: 1 }); }
      return odkryj7(k, t, w);
    },
    kaligraf7(k) { const R = k.g.R; if (R.faza !== 'ksiegi' || !R.kali) return zle('Nie ma kto rzucić okiem.'); const l = R.tec.flatMap(t => t.poz.map(w => [t, w])).filter(([, w]) => w.trik && w.st !== 2); if (!l.length) return zle('Więcej podrobionych wpisów nie widzi.'); R.kali--; const [t, w] = wybierz(k, l); const o = odkryj7(k, t, w); o.tekst = `${k.g.slady.kalN}: „Tak się nie pisze prawdy”. Palec wskazuje: ${w.n}, oddział ${t.n}. ${o.tekst}`; return o; },
    licytuj(k) { const R = k.g.R; if (R.faza !== 'ksiegi') return zle('Licytacja już trwa.'); R.faza = 'licytacja'; R.i = 0; pakiet7(k); return dobrze(); },
    przebij(k, o) {
      const R = k.g.R, Q = R.li; if (R.faza !== 'licytacja' || !Q || Q.kon) return zle('Nie ma czego licytować.'); if (![5, 15].includes(o)) return zle('Syndyk przyjmuje przebicia o 5 albo o 15.'); if (Q.cena + o > R.got) return zle('Tyle gotówki nie ma.'); Q.cena += o; Q.kto = 'my'; Q.log.push({ k: 'my', c: Q.cena });
      if (o === 15) for (const r of Q.ryw) if (!r.pas && r.max - Q.cena < 14 && szansa(k, 0.65)) { r.pas = 1; Q.log.push({ k: r.id, pas: 1 }); } ruchRywali(k); return dobrze('Przebite.');
    },
    pas7(k) { const R = k.g.R, Q = R.li; if (R.faza !== 'licytacja' || !Q || Q.kon) return zle('Nie ma czego licytować.'); Q.kon = 1; const z = Q.kto === 'my' ? null : Q.kto; R.pak[R.i].stan = z || 'nikt'; R.pak[R.i].cena = Q.cena; wpis(k, `Pakiet ${R.i + 1}: ${z ? RYW7[z].n : 'bez kupca'}, ${tys(Q.cena)}.`); return dobrze('Pas.'); },
    dalej7(k) { const R = k.g.R; if (R.faza !== 'licytacja' || !R.li || !R.li.kon) return zle('Licytacja jeszcze trwa.'); if (R.i < 3) { R.i++; pakiet7(k); } else R.faza = 'ciulacze'; return dobrze(); },
    ciulacze(k, tak) { const R = k.g.R; if (R.faza !== 'ciulacze') return zle('Jeszcze nie teraz.'); R.ciul = tak ? 1 : 0; k.g.slady.ciulacze = R.ciul; zauf(k, tak ? 12 : -5); R.faza = 'koniec'; oblicz7(k); return dobrze(); }
  };
  const RYW7 = { ach: { n: 'Fundusz Achterberg', nerw: 'Pan Achterberg patrzy na drugi zegarek.' }, nor: { n: 'Kasa Nordika', nerw: 'Dyrektorka Nordiki składa katalog na pół.' } };
  function odkryj7(k, t, w) { const R = k.g.R; R.znal++; let s; if (w) { if (!w.trik) { const p = R.tec.flatMap(x => x.poz).find(x => x.trik === 'zastaw2' && x.z.nr === w.z.nr); w.st = 1; p.st = 2; s = p.str; } else { w.st = 2; s = w.str; } } else { t.sumSt = 2; s = t.brak; } wpis(k, `Oddział ${t.n}${w ? `, ${w.n}` : ', suma'}: ukryta strata ${tys(s)}.`, 'dobry'); return dobrze(`Ukryta strata: ${tys(s)}.`, { strata: s }); }
  function pakiet7(k) { const R = k.g.R; R.li = { cena: 5, kto: null, kon: 0, log: [], ryw: R.pak[R.i].ryw.map(r => Object.assign({}, r)) }; ruchRywali(k); }
  function ruchRywali(k) { const R = k.g.R, Q = R.li, l = Q.ryw.filter(r => !r.pas && r.id !== Q.kto); for (const r of l) if (r.max < Q.cena + 5) { r.pas = 1; Q.log.push({ k: r.id, pas: 1 }); } const c = Q.ryw.filter(r => !r.pas && r.id !== Q.kto); if (c.length) { const r = c.length > 1 ? wybierz(k, c) : c[0]; Q.cena += 5; Q.kto = r.id; Q.log.push({ k: r.id, c: Q.cena, nerw: r.max - Q.cena < 9 ? 1 : 0 }); } else if (Q.kto === 'my') { Q.kon = 1; const p = R.pak[R.i]; p.stan = 'my'; p.cena = Q.cena; R.got -= Q.cena; wpis(k, `Pakiet ${R.i + 1} jest nasz za ${tys(Q.cena)}.`, 'dobry'); } }
  function oblicz7(k) { const R = k.g.R, m = kap7(R, true), n = R.pak.filter(p => p.stan === 'my').length, uk = R.pak.reduce((a, p, i) => a + (p.stan === 'my' ? wycena(k, i) - prawda7(R, i) : 0), 0); R.prawda = R.pak.map((p, i) => KG.zaokr(prawda7(R, i), 1)); zapiszWynik(k, { m, n }); const t = uk > 0.5 ? `W kupionych teczkach siedziały jeszcze straty na ${tys(uk)}.` : 'Kupione teczki nie miały już tajemnic.'; if (n < 1) { KG.porazka(k, 'Olbrzyma rozebrali inni. Syndyk podziękował za zainteresowanie i oddał nam ołówek.'); return; } if (m < R.cel) { KG.porazka(k, `Kapitał po zakupie: ${tys(m)}, potrzeba ${tys(R.cel)}. ${t}`); return; } KG.wygrana(k, medalZ(m, R.cel, 1.025, 1.055), `Kapitał po zakupie: ${tys(m)}, przejęte pakiety: ${n}. ${t} ${R.ciul ? 'Drobni ciułacze odzyskali wkłady i przynieśli ciasto. Trzydzieści ciast.' : 'Drobni ciułacze stoją przed drzwiami syndyka z numerkami.'}`); }
  const cele7 = k => { const R = k.g.R, n = R.pak.filter(p => p.stan === 'my').length, m = kap7(R, false); return [{ t: 'Kapitał po zakupie', jest: m, cel: R.cel, tekst: `${liczba(m, 1)} / ${R.cel} tys. kr`, ok: m >= R.cel, p: ogr(m / R.cel, 0, 1) }, { t: 'Przejęte pakiety oddziałów', jest: n, cel: 1, ok: n >= 1 }, { t: 'Znalezione ukryte straty', jest: R.znal, cel: 12, tekst: `${R.znal}, godziny: ${R.godz}`, p: R.znal / 12 }]; };
  // co widać z papierów: lista trafnych podejrzeń (bot przeocza część)
  function tropy7(R) {
    const w = []; R.tec.forEach((t, a) => { if (suma(t.poz, x => x.kw) !== t.suma) w.push([a, 's', 'suma']); t.poz.forEach((p, b) => { if (R.zgon.includes(p.n)) w.push([a, b, 'martwy']); if (p.adr === CENTRALA) w.push([a, b, 'swoj']); if (p.z.t === 'akcje') { const c = R.kursy.find(x => x.id === p.z.pap); if (c.kurs < p.z.po * 0.8) w.push([a, b, 'kurs']); } if (R.prz.some(q => q.n === p.n && q.kw === p.wk && p.wd - q.d <= 1 && p.wd >= q.d)) w.push([a, b, 'nowy']); if (p.z.nr) { const i = R.tec.findIndex((x, y) => y > a && x.poz.some(q => q.z.nr === p.z.nr)); if (i >= 0) w.push([a, b, 'zastaw2']); } }); }); return w;
  }
  function bot7(k) {
    const R = k.g.R, l = tasuj(k, tropy7(R)).filter(x => szansa(k, { zastaw2: 0.72, nowy: 0.75, suma: 0.85 }[x[2]] || 0.92)); while (R.kali) if (!M7.kaligraf7(k).ok) break; for (const x of l) { if (R.godz < 1) break; M7.zaznacz(k, ...x); }
    // za niesprawdzone teczki zostawia zapas
    const zapas = 2 + Math.max(0, 11 - R.znal) * 1.2, wart7 = [0, 1, 2, 3].map(i => wycena(k, i) - zapas); M7.licytuj(k);
    while (R.faza === 'licytacja') { if (R.li.kon) { M7.dalej7(k); continue; } const pozniej = Math.max(0, ...wart7.slice(R.i + 1)) * 0.5, lim = wart7[R.i] * 0.9; const c = R.li.cena + 5; if (c <= lim && c <= R.got - (pozniej > wart7[R.i] ? 20 : 0)) { const o = M7.przebij(k, R.li.cena + 15 <= lim * 0.6 ? 5 : 5); if (!o.ok) M7.pas7(k); } else M7.pas7(k); }
    M7.ciulacze(k, kap7(R, false) - 10 >= R.cel + 8);
  }

  // =====================================================================================================================================================
  //  8. ZESZYT Z NAZWISKAMI: piętnaście osób połączonych zależnościami. Kto padnie, ciągnie następnych. Trzy wieczory w tygodniu na decyzje
  // =====================================================================================================================================================
  const ZWIAZKI = ['bierze towar od:', 'wynajmuje lokal od:', 'dostaje zlecenia od:', 'żyje z klientów, których przyprowadza:', 'pożycza narzędzia od:'];
  const CZYNY = { sciagnij: { n: 'Ściągnij', op: 'pieniądze od razu, siła −3' }, raty: { n: 'Rozłóż na raty', op: 'co tydzień jedna piąta długu, siła przestaje spadać' }, daruj: { n: 'Daruj', op: 'dług znika, siła +3' }, udzial: { n: 'Zamień na udział', op: 'dług staje się udziałem, siła +2' }, pomoz: { n: 'Dołóż 8 tys.', op: 'siła +3, dług zostaje' } };
  const FINALY = { spoldzielnia: { n: 'Spółdzielnia miasta', op: 'bank należy do wszystkich, którzy mają udział', war: 'co najmniej 4 udziały' }, dom: { n: 'Dom bankowy dziadka', op: 'szyld zostaje, nazwisko też', war: '' }, sprzedaz: { n: 'Sprzedaż Achterbergowi', op: 'dużo pieniędzy i nowy szyld w tydzień', war: '' }, lombard: { n: 'Z powrotem lombard', op: 'każdy dostaje swoje, zostaje lada, lupa i półka', war: 'zaufanie miasta co najmniej 45' } };
  const ZD8 = [['Pożar w komórce', -2], ['Zamówienie ze stoczni', 2], ['Kradzież roweru z towarem', -1], ['Artykuł w gazecie, pochlebny', 1], ['Pęknięta rura', -2], ['Klient zapłacił za trzy lata wstecz', 2], ['Złamana ręka', -1], ['Turyści wzięli wszystko', 1]];
  // plansza musi dać się wygrać: rozsądna partia próbna na kopii ma dojść do celu
  const zacznij8 = k => { for (let p = 0; p < 5; p++) { plansza8(k); const kk = JSON.parse(JSON.stringify(k)); kk.wynik = null; bot8(kk); if (kk.wynik && kk.wynik.wygrana) break; } };
  const plansza8 = k => {
    const X = L.r8, g = k.g, wag = LUDZIE.map(os => [os, g.ludzie[os].pam.length + Math.abs(g.ludzie[os].w) * 0.6 + los(k) * 1.5]).sort((a, b) => b[1] - a[1]), os15 = tasuj(k, wag.slice(0, 15).map(x => x[0])); let W;
    for (let p = 0; p < 40; p++) {
      W = os15.map((os, i) => ({ os, dlug: rzut(k, 6, 24), sila: ogr(rzut(k, 2, 5) + (lubi(k, os) >= 3 ? 1 : 0), 1, 6), od: [], jak: 0, tryb: 'czeka', udz: 0, zamk: 0, wsp: 0 }));
      // krawędzie: każdy poza czterema filarami zależy od jednej lub dwóch osób o niższym numerze
      W.forEach((x, i) => { if (i < 4) { x.dlug = rzut(k, 16, 28); x.sila = rzut(k, 2, 4); return; } x.od.push(i < 9 ? rzut(k, 0, 3) : rzut(k, 0, i - 1)); if (szansa(k, 0.3)) { const j = rzut(k, 0, Math.min(8, i - 1)); if (!x.od.includes(j)) x.od.push(j); } x.jak = rzut(k, 0, ZWIAZKI.length - 1); }); const s = suma(W, x => x.dlug); if (s >= 205 && s <= 245) break;
    }
    const wsp = tasuj(k, W.map((x, i) => i).filter(i => i > 3)).slice(0, 5); wsp.forEach(i => { W[i].wsp = 1; });
    g.R = { t: 'zeszyt', tydz: 1, ile: X.tyg, wie: p4(k, X.wieczory), wMax: p4(k, X.wieczory), kasa: 40, baza: 120, celK: p4(k, X.kapital), celZ: p4(k, X.zaklady), os: W, zd: null, zwrot: 0, wspKw: 30, faza: 'zeszyt', dz: [], fin: null }; g.R.zd = zdarz8(k);
    wpis(k, 'Zeszyt dziadka leży na ladzie. Nadzór pyta, ile z tych długów jest prawdziwych. Miasto pyta o to samo, tylko ciszej.');
  };
  const zdarz8 = k => { const l = k.g.R.os.map((x, i) => i).filter(i => !k.g.R.os[i].zamk), [t, d] = wybierz(k, ZD8); return l.length ? { i: wybierz(k, l), t, d } : null; };
  const kap8 = R => KG.zaokr(R.baza + R.kasa + suma(R.os, x => (x.zamk ? 0 : x.dlug * (x.tryb === 'raty' ? 0.95 : 0.6) + x.udz * 0.8)), 1), otw8 = R => R.os.filter(x => !x.zamk).length, udz8 = R => R.os.filter(x => x.udz && !x.zamk).length + (R.zwrot === 3 ? R.os.filter(x => x.wsp && !x.zamk && !x.udz).length : 0);
  function padnij8(k, i, cicho) { const R = k.g.R, x = R.os[i]; if (x.zamk || x.sila > 0) return; x.zamk = R.tydz; x.sila = 0; if (!cicho) wpis(k, `${im(x.os)} zamyka. ${x.dlug ? `Z ${tys(x.dlug)} długu zostaje kartka na drzwiach.` : 'Klucze wiszą na gwoździu.'}`, 'zly'); if (!cicho) pamiec(k, x.os, `${pl(x.os, 'musiał', 'musiała')} zamknąć interes`, -1); x.dlug = 0; x.udz = 0; R.os.forEach((y, j) => { if (!y.zamk && y.od.includes(i)) { y.sila -= 2; padnij8(k, j, cicho); } }); }
  const ile8 = x => Math.min(x.dlug, 6 + x.sila * 4);
  const M8 = {
    czyn(k, i, co, cicho) {
      const R = k.g.R, x = R.os[i]; if (R.faza !== 'zeszyt') return zle('Zeszyt jest już zamknięty.'); if (!x || !CZYNY[co]) return zle('Wskaż osobę i decyzję.'); if (x.zamk) return zle('Tam już nikogo nie ma.'); if (R.wie < 1) return zle('W tym tygodniu nie ma już wolnych wieczorów.'); if (co !== 'pomoz' && !x.dlug) return zle('Tu nie ma już długu.'); if (co === 'raty' && x.tryb === 'raty') return zle('Raty już są.'); if (co === 'pomoz' && R.kasa < 8) return zle('W kasie nie ma 8 tys. kr.'); if (co === 'udzial' && lubi(k, x.os) <= -3) return zle(`${im(x.os)} nie chce mieć z bankiem niczego wspólnego.`);
      R.wie--; const g = k.g, N = im(x.os);
      if (co === 'sciagnij') { const c = ile8(x); R.kasa = KG.zaokr(R.kasa + c, 1); x.dlug = 0; x.tryb = 'czeka'; x.sila -= 3; if (!cicho) { g.slady.sciag = (g.slady.sciag || 0) + 1; zauf(k, -2); pamiec(k, x.os, 'bank ściągnął dług co do korony', -2); wpis(k, `${N}: ściągnięte ${tys(c)}.`); } padnij8(k, i, cicho); }
      if (co === 'raty') { x.tryb = 'raty'; if (!cicho) { pamiec(k, x.os, 'spłaca dług w ratach', 1); wpis(k, `${N}: raty, ${tys(x.dlug / 5)} tygodniowo.`); } }
      if (co === 'daruj') { if (!cicho) { g.slady.darow = (g.slady.darow || 0) + 1; zauf(k, 3); pamiec(k, x.os, `bank darował ${tys(x.dlug)} długu`, 4); wpis(k, `${N}: ${tys(x.dlug)} skreślone zielonym atramentem.`, 'dobry'); } x.dlug = 0; x.tryb = 'czeka'; x.sila = Math.min(8, x.sila + 3); }
      if (co === 'udzial') { x.udz = x.dlug; x.dlug = 0; x.tryb = 'czeka'; x.sila = Math.min(8, x.sila + 2); if (!cicho) { zauf(k, 1); pamiec(k, x.os, 'ma udział w banku zamiast długu', 2); wpis(k, `${N}: dług zamieniony na udział ${tys(x.udz)}.`, 'dobry'); } }
      if (co === 'pomoz') { R.kasa = KG.zaokr(R.kasa - 8, 1); x.sila = Math.min(8, x.sila + 3); if (!cicho) { zauf(k, 1); pamiec(k, x.os, 'bank dołożył 8 tys. kr na przetrwanie', 3); wpis(k, `${N}: 8 tys. kr na nowy towar.`, 'dobry'); } }
      return dobrze();
    },
    zwrot8(k, co) {
      const R = k.g.R; if (R.zwrot !== 1) return zle('Tej strony jeszcze nikt nie przeczytał.'); if (co === 'oddaj' && R.kasa < R.wspKw) return zle(`W kasie nie ma ${R.wspKw} tys. kr.`); if (!['oddaj', 'udzialy', 'milcz'].includes(co)) return zle('Wybierz pieczątkę.');
      R.zwrot = { oddaj: 2, udzialy: 3, milcz: 4 }[co]; k.g.slady.zeszyt = co; if (co === 'oddaj') { R.kasa = KG.zaokr(R.kasa - R.wspKw, 1); zauf(k, 15); } if (co === 'udzialy') zauf(k, 8); if (co === 'milcz') zauf(k, -4);
      R.os.forEach(x => { if (x.wsp && !x.zamk && co !== 'milcz') { x.sila = Math.min(8, x.sila + (co === 'oddaj' ? 3 : 1)); pamiec(k, x.os, co === 'oddaj' ? 'odzyskał'.concat(pl(x.os, '', 'a'), ' pieniądze, którymi rodzina ratowała dziadka w 1974') : 'dostał'.concat(pl(x.os, '', 'a'), ' udział za ratunek z 1974'), 3); } }); wpis(k, { oddaj: 'Pięć kopert, pięć nazwisk. Yuki Tanabe zaniosła je osobiście.', udzialy: 'Pięć nazwisk przepisano na pierwszą stronę nowej księgi: udziałowcy.', milcz: 'Strona wróciła na miejsce. Yuki Tanabe zakleiła grzbiet i nic nie powiedziała.' }[co], co === 'milcz' ? 'zly' : 'dobry'); return dobrze();
    },
    koniec8(k, cicho) {
      const R = k.g.R; if (R.faza !== 'zeszyt') return zle('Zeszyt jest już zamknięty.'); if (!cicho && R.zwrot === 1) return zle('Najpierw zdecyduj, co z odkrytą stroną.');
      if (R.zd && !R.os[R.zd.i].zamk) { const x = R.os[R.zd.i]; x.sila = Math.min(8, x.sila + R.zd.d); if (!cicho) wpis(k, `${im(x.os)}: ${R.zd.t.toLowerCase()}, siła ${KG.znak(R.zd.d)}.`, R.zd.d > 0 ? 'dobry' : 'zly'); padnij8(k, R.zd.i, cicho); }
      for (const x of R.os) if (!x.zamk) { if (x.tryb === 'raty') { if (x.sila >= 2) { const c = Math.min(x.dlug, x.rata || (x.rata = KG.zaokr(x.dlug / 5, 1))); R.kasa = KG.zaokr(R.kasa + c, 1); x.dlug = KG.zaokr(x.dlug - c, 1); if (x.dlug < 0.15) { x.dlug = 0; x.tryb = 'czeka'; if (!cicho) wpis(k, `${im(x.os)}: ostatnia rata.`, 'dobry'); } } } else if (x.dlug) x.sila -= x.dlug >= 15 ? 1 : R.tydz % 2; }
      const kw = R.os.map(x => !x.zamk && x.sila >= 6); R.os.forEach(x => { if (!x.zamk && x.od.some(j => kw[j])) x.sila = Math.min(8, x.sila + 1); }); R.os.forEach((x, i) => padnij8(k, i, cicho));
      R.tydz++; R.wie = R.wMax; if (R.tydz > R.ile) { R.tydz = R.ile; R.faza = 'final'; return dobrze(); } if (cicho) { R.zd = null; return dobrze(); }
      R.zd = zdarz8(k); if (R.tydz === 4) { R.zwrot = 1; wpis(k, 'Yuki Tanabe rozprostowała sklejoną stronę zeszytu. Nagłówek kolumny brzmi: „Winien ja”.'); } return dobrze();
    },
    final8(k, co) {
      const R = k.g.R; if (R.faza !== 'final') return zle('Jeszcze nie teraz.'); if (!FINALY[co]) return zle('Wybierz pieczątkę.'); if (co === 'spoldzielnia' && udz8(R) < 4) return zle('Za mało udziałów na spółdzielnię.'); if (co === 'lombard' && k.g.zauf < 45) return zle('Miasto za mało ufa, żeby czekać na swoje pieniądze.');
      R.fin = co; k.g.slady.final = co; const m = kap8(R), n = otw8(R); zapiszWynik(k, { m, n }); const t = `Kapitał: ${tys(m)}. Otwarte zakłady: ${n} z 15.`; if (m >= R.celK && n >= R.celZ) KG.wygrana(k, m >= R.celK * 1.08 && n >= R.celZ + 2 ? 3 : m >= R.celK * 1.03 || n > R.celZ ? 2 : 1, t); else KG.porazka(k, `${t} ${m < R.celK ? 'Nadzór uznaje, że samym dobrym sercem nie da się przeliczyć kasy.' : 'Pieniądze się zgadzają, tylko ulica jest pusta i nie ma komu ich pożyczyć.'}`); return dobrze();
    }
  };
  const cele8 = k => { const R = k.g.R, m = kap8(R), n = otw8(R); return [{ t: 'Kapitał banku', jest: m, cel: R.celK, tekst: `${liczba(m, 1)} / ${R.celK} tys. kr`, ok: m >= R.celK, p: ogr(m / R.celK, 0, 1) }, { t: 'Otwarte zakłady', jest: n, cel: R.celZ, tekst: `${n}, potrzeba ${R.celZ}`, ok: n >= R.celZ, zle: n < R.celZ, p: ogr(n / R.celZ, 0, 1) }, { t: 'Tydzień', jest: R.tydz, cel: R.ile, tekst: `${R.tydz} z ${R.ile}`, p: R.tydz / R.ile }]; };
  // co będzie, jeśli nic więcej nie zrobimy (bez nieznanych zdarzeń)
  function naprzod8(k, i, co) { const kk = { nr: k.nr, poz: k.poz, los: k.los, g: { zauf: k.g.zauf, slady: {}, ludzie: k.g.ludzie, R: JSON.parse(JSON.stringify(Object.assign({}, k.g.R, { dz: [] }))) } }, R = kk.g.R; if (co) M8.czyn(kk, i, co, true); while (R.faza === 'zeszyt') M8.koniec8(kk, true); return { m: kap8(R), n: otw8(R), s: suma(R.os, x => (x.zamk ? 0 : x.sila)) }; }
  function bot8(k) {
    const R = k.g.R, oc = x => Math.min(x.m / R.celK, 1.12) * 60 + Math.min(x.n / R.celZ, 1.12) * 45 + x.s * 0.06 + x.m * 0.02;
    while (R.faza === 'zeszyt') {
      if (R.zwrot === 1) M8.zwrot8(k, R.kasa >= R.wspKw && naprzod8(k).m - R.wspKw >= R.celK ? 'oddaj' : 'udzialy');
      while (R.wie > 0) { const b = oc(naprzod8(k)); let naj = null, w = b + 0.15; R.os.forEach((x, i) => { if (x.zamk) return; for (const co of Object.keys(CZYNY)) { if (co !== 'pomoz' && !x.dlug || co === 'raty' && x.tryb === 'raty' || co === 'pomoz' && R.kasa < 8 || co === 'udzial' && lubi(k, x.os) <= -3) continue; const o = oc(naprzod8(k, i, co)) + los(k) * 1.6; if (o > w) { w = o; naj = [i, co]; } } }); if (!naj) break; M8.czyn(k, ...naj); }
      M8.koniec8(k);
    }
    const f = tasuj(k, ['spoldzielnia', 'dom', 'lombard', 'sprzedaz']); for (const x of f) if (M8.final8(k, x).ok) break;
  }

  // ---- Zakończenia ------------------------------------------------------------------------------------------------------------------------------------------------
  function epilog(k) {
    const g = k.g, s = g.slady, l = [], w = g.wyn.find(x => x.nr === 8) || { n: 0 };
    l.push({
      spoldzielnia: 'Bank należy teraz do miasta. Na zebraniach udziałowców jest głośno, Rozalia Kępa przynosi bułki, a każda uchwała zaczyna się od pytania, kto zostawił otwarte drzwi.',
      dom: 'Szyld został, nazwisko też. Dom bankowy dziadka stoi między piekarnią a zakładem zegarmistrza i nadal otwiera się kwadrans przed czasem.',
      sprzedaz: 'Achterberg zmienił szyld w tydzień, a ladę w miesiąc. Pieniędzy z tej sprzedaży wystarczy do końca życia. Do banku trzeba teraz brać numerek.',
      lombard: 'Wkłady wypłacone co do korony, licencja odesłana pocztą. Został lombard, lampka i dzwonek przy drzwiach. Dzwoni częściej niż kiedyś.'
    }[s.final] || 'Bank stoi, gdzie stał.');
    l.push({ oddaj: 'Pięć rodzin dostało z powrotem pieniądze, którymi w 1974 roku ratowano dziadka. Zeszyt nie był listą dłużników. Był listą podziękowań.', udzialy: 'Pięć rodzin, które w 1974 roku uratowały dziadka, ma dziś udziały. Zeszyt leży w gablocie, otwarty na stronie „Winien ja”.', milcz: 'O stronie „Winien ja” wiedzą dwie osoby. Yuki Tanabe mówi „dzień dobry” i nic więcej.' }[s.zeszyt] || '');
    l.push(w.n >= 13 ? 'Na ulicy nie zgasła prawie żadna witryna.' : w.n >= 10 ? `Otwartych zakładów zostało ${w.n}. Resztę kluczy trzyma ratusz.` : `Na ulicy świeci się ${w.n} ${odmiana(w.n, 'witryna', 'witryny', 'witryn')}. Wieczorem to widać.`);
    if (s.saks !== undefined) l.push(s.saks ? 'Eliasz Moreau zagląda czasem przez szybę na pusty gwóźdź po saksofonie. Nie wchodzi.' : 'W pierwszą niedzielę miesiąca Eliasz Moreau gra pod bankiem. Nadzór uznał to za usługę niefinansową.');
    if (s.zofia) l.push('Zofia Ptak zdała egzamin. Medal za pływanie wciąż wisi nad kasą, pod nim karteczka „do odbioru”.'); if (s.wanda !== undefined) l.push(s.wanda ? 'Wanda Mróz nosi obrączkę codziennie.' : 'Obrączka Wandy Mróz pojechała do obcego miasta na obcym palcu.');
    l.push({ nasz: `${s.kalN || 'Kaligraf'} uczy stażystów rozpoznawać podpisy. ${s.kalP === 'k' ? 'Swojego nie pokazała' : 'Swojego nie pokazał'}.`, straz: `${s.kalN || 'Kaligraf'} pisze z więzienia piękne listy z prośbą o lepszy papier.`, uciekl: 'Kaligrafa nie znaleziono. Co roku przychodzi od niego kartka na święta, za każdym razem innym pismem.' }[s.kaligraf] || '');
    if (s.ostrzezenie) l.push('Ostrzeżenie sprzed krachu wisi w redakcji oprawione, obok przeprosin.'); if (s.meridian) l.push('Van Aarden przysłał rachunek za przysługę z czasu paniki. Bez znaczka.'); if (s.statek) l.push('„Duma Solanii” stoi w porcie do dziś. Załoga założyła drużynę szachową.'); if (s.szkola) l.push('Dach szkoły nie przecieka.');
    const naj = LUDZIE.map(os => [os, g.ludzie[os]]).filter(([, o]) => o.pam.length > 1), lub = naj.slice().sort((a, b) => b[1].w - a[1].w)[0], nie = naj.slice().sort((a, b) => a[1].w - b[1].w)[0]; if (lub && lub[1].w >= 3) l.push(`Najgłośniej kłania się ${im(lub[0])}: ${lub[1].pam[lub[1].pam.length - 1].t}.`); if (nie && nie[1].w <= -2) l.push(`Na drugą stronę ulicy przechodzi ${im(nie[0])}: ${nie[1].pam[nie[1].pam.length - 1].t}.`);
    return l.filter(Boolean).join(' ');
  }
  // ---- Księga: bilans w kształcie litery T dla bieżącego rozdziału: [nazwa, kwota, rodzaj] ------------------------------------------------------------------------
  function ksiega(k) {
    const R = k.g.R, t = { a: [], p: [], j: 'kr' }, a = (n, x, r) => { if (Math.abs(x) > 0.04) t.a.push([n, x, r]); }, p = (n, x, r) => { if (Math.abs(x) > 0.04) t.p.push([n, x, r]); }, T = r => { t.j = 'tys. kr'; return r; };
    if (R.t === 'lombard') { a('Gotówka w puszce', R.kasa, 'got'); a('Pożyczki pod zastaw', suma(R.um, x => x.kw), 'poz'); a('Rzeczy na półce', suma(R.pol, x => x.kw || okr(wart(x.rz) * 0.6)), 'rze'); }
    if (R.t === 'szyld') { a('Gotówka', R.kasa, 'got'); a('Pożyczki', pozyczek(R), 'poz'); p('Wkłady na żądanie', avist(R), 'wkl'); p('Wkłady z terminem', termin(R), 'wkt'); p('Meridian, na ratunek', suma(R.rat, x => x.zw), 'dlg'); }
    if (R.t === 'papiery') { const b = 9000; a('Gotówka', b + Math.min(0, R.zysk) + 4000, 'got'); a('Pożyczki', 21000 + Math.max(0, R.zysk), 'poz'); p('Wkłady', 27000, 'wkl'); }
    if (R.t === 'rzady') { T(); a('Gotówka', R.kasa, 'got'); a('Obligacje', suma(R.ob, o => o.nom * cena4(R.kraje.find(c => c.id === o.kraj)) / 100), 'obl'); a(R.umowa ? 'Solania, nowa umowa' : 'Solania, kurs 20 za 100', R.sol * (R.umowa ? dlaNas(R.umowa) / 100 : 0.2), 'str'); }
    if (R.t === 'banka') { T(); a('Gotówka', R.kasa, 'got'); a('Kredyty w mieście', R.stale, 'poz'); a('Kredyty pod akcje', kredyty5(R), 'str'); a('Akcje po kursie', akcje5(R), 'obl'); p('Wkłady', R.wkl, 'wkl'); }
    if (R.t === 'kolejka') { T(); a('Gotówka', R.kasa, 'got'); a('Kredyty, wrócą za lata', R.kred, 'poz'); a('Obligacje', R.obl, 'obl'); a('Gotówka w drodze', suma(R.dost, x => x.kw), 'rze'); p('Wkłady, na każde żądanie', R.wkl, 'wkl'); p('Pożyczki z zewnątrz', suma(Object.keys(R.zr).filter(x => x !== 'kredyty'), x => ZRODLA6[x].kw), 'dlg'); }
    if (R.t === 'olbrzym') { T(); a('Gotówka na licytację', R.got, 'got'); a('Kredyty i obligacje', 305, 'poz'); a('Kupione oddziały', suma(R.pak, (x, i) => (x.stan === 'my' ? wycena(k, R.pak.indexOf(x)) : 0)), 'obl'); p('Wkłady', 200, 'wkl'); }
    if (R.t === 'zeszyt') { T(); a('Gotówka', R.kasa, 'got'); a('Zwykłe kredyty', R.baza + 180, 'poz'); a('Długi z zeszytu', kap8(R) - R.kasa - R.baza - suma(R.os, x => x.udz * 0.8), 'str'); a('Udziały', suma(R.os, x => x.udz * 0.8), 'obl'); p('Wkłady', 180, 'wkl'); }
    const A = suma(t.a, x => x[1]), P = suma(t.p, x => x[1]); t.kap = A - P; t.suma = A; return t;
  }
  const DOPISKI = ['Lombard to bank, w którym widać, co kto kocha.', 'Bogaty bez gotówki jest jak ryba bez wody, tylko mniej spokojny.', 'Papier wszystko przyjmie. Dlatego patrzę na ręce.', 'Państwo zawsze odda. Pytanie, czyje i komu.', 'Kiedy fryzjer radzi, zmień fryzjera.', 'Rok 1974, listopad. Stali do rynku. Uratowali mnie ci, których się nie spodziewałem. Zapisałem wszystkich.', 'Suma na dole kłamie pierwsza. Zacząć od niej.', 'Kolumna „Winien”. Nie pomylić stron, kiedy mnie zabraknie.'];
  const START = { lombard: zacznij1, szyld: zacznij2, papiery: zacznij3, rzady: zacznij4, banka: zacznij5, kolejka: zacznij6, olbrzym: zacznij7, zeszyt: zacznij8 }, NRT = Object.keys(START), CELE = [cele1, cele2, cele3, cele4, cele5, cele6, cele7, cele8], BOTY = [bot1, bot2, bot3, bot4, bot5, bot6, bot7, bot8];
  KG.gra('bank', Object.assign({
    nowa(k) { const g = k.g = { zauf: 50, ludzie: {}, slady: {}, wyn: [], R: null }; LUDZIE.forEach(os => { const ch = zWag(k, [['solidny', 42], ['zapominalski', 25], ['marzyciel', 21], ['kretacz', 12]]), nt = szansa(k, 0.86) ? ch : wybierz(k, Object.keys(CH)); g.ludzie[os] = { ch, nota: nt, nr: rzut(k, 0, 4), zn: 0, w: 0, pam: [] }; }); for (const os of ['moreau', 'mroz', 'ptak', 'wilk', 'hadd', 'volk']) Object.assign(g.ludzie[os], { ch: 'solidny', nota: 'solidny' }); },
    zacznij(k) { START[NRT[k.nr - 1]](k); }, cele: k => CELE[k.nr - 1](k), bot: k => BOTY[k.nr - 1](k), epilog,
    kontrola(k) { const R = k.g.R; if (R.kasa !== undefined && R.kasa < -0.01 && !(k.wynik && !k.wynik.wygrana)) return `rozdział ${k.nr}: ujemna kasa ${R.kasa}`; if (k.g.zauf < 0 || k.g.zauf > 100) return 'zaufanie poza zakresem'; return null; }
  }, M1, M2, M3, M4, M5, M6, M7, M8, {
    // odczyty dla ekranu
    OS, L, kr, tys, nota, ksiega, DOPISKI, RZECZY, MIEJSCA, WIDAC, SPEC1, OFERTY1, zakres, wart, obecny, majatek1, STOPY_P, STOPY_W, ZAKUPY2, KALENDARZ, prognoza, wklady2, kapital2, avist, szansa2,
    tablica3, pole3, por3, NAZWY3, CECHY3, pasuje3, data3, WIERZ, MINISTER, ZASTAWY, SLAWA, dlaNas, prog4, cena4, wartosc4, POKRYCIE, cenaPol, akcje5, kredyty5, kapital5, GESTY, ZRODLA6, NOC6, moc6, sredni6,
    TRIKI, RYW7, CENTRALA, wycena, nettoP, CZYNY, FINALY, ZWIAZKI, ile8, kap8, otw8, udz8, naprzod8
  }));
})(typeof window !== 'undefined' ? window : globalThis);
