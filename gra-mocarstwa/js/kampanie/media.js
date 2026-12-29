// ============================================================================
//  MOCARSTWA – kampania „Koncern medialny” (id: media): składanie pierwszej strony gazety. Zasady, bez okien.
//  Ekran: js/kampanie/media-ekran.js, wygląd: js/kampanie/media.css, szkielet: js/kampanie/rdzen.js, zlecenie: js/kampanie/OPIS.md.
//
//  Plansza: makieta 6 kolumn × 8 rzędów, zgięcie po 4. rzędzie. Dzień = kilka zmian redakcji (g.zm), potem 23:00 i druk.
//  Stan k.g: { dz, dni (numer i liczba numerów w rozdziale), zm, zmian, faza: 'dzien' | 'rano' | 'sad' | 'tv' | 'noc' | 'akcje' | 'kadry' | 'wybor',
//    kasa, lud: [dziennikarze], tem: [tematy], rek: [reklamy], zap: [zapchajdziury], spr: [sprostowania], obo: [stałe elementy z obietnic],
//    str: [{ id, s, x, y, w, h, ton }] (to, co leży na makiecie; s = 'a' własna gazeta, 'b' Kurier w rozdziale 7),
//    cz: { a: { grupa: { n, naw, zau, kup } } } (czytelnicy: liczba, nawyk 0–1, zaufanie 0–100, ostatnio kupili),
//    zr: { źródło: { r (ukryta rzetelność), tr, fa } }, wpl: { firma: { zly } }, not: [karteczki z prośbami], rano: raport poranny,
//    ukr: [fałszywe teksty czekające na ujawnienie], suma: {…liczniki rozdziału…}, pam: {…pamięć całej kampanii…}, r: {…stan szczególny rozdziału…} }
//  Ukryte przed graczem (ekran ich nie pokazuje): temat.praw, temat.rd bez temat.rwid, zr.r, prawdziwość zdań śledztwa, wynik wyborów, błędy nagrań.
// ============================================================================
(function (global) {
  'use strict';
  const KG = global.Mocarstwa.KG, KOL = 6, RZ = 8;

  // ---- Liczby do strojenia ---------------------------------------------------------------------------------------------------------------------------------
  const L = {
    dni: [0, 5, 6, 6, 6, 6, 5, 5, 6], zmian: [0, 4, 4, 4, 0, 3, 3, 3, 3], skala: [0, 1, 1.6, 2.6, 0, 9, 11, 14, 20],
    kasa: [0, 900, 1300, 4900, 31000, 9000, 11000, 38000, 26000], tematy: [0, [3, 1, 1, 1], [3, 2, 1, 1], [3, 1, 1, 1], [], [3, 2, 1], [3, 1, 1], [6, 2, 2], [5, 2, 1]],
    rzad: [1.5, 1.4, 1.25, 1.1, 0.8, 0.74, 0.68, 0.62], czolowka: 1.25, bezCzolowki: 0.85, dziura: 0.014, zderzenie: 0.05, zgrzyt: 0.07, kolumna: 1.08, zdjecie: 1.15,
    polZdjecia: 4, maxTekst: 18, krzywa: 44, wspolny: 0.8, spozniony: 0.5, swiez: [1, 0.8, 0.55, 0.35], cena: 0.32, druk: 0.12, pensja: 120, stale: 190, zaPole: 9, depesza: 70,
    // cel sprzedaży rozdziału na jeden numer (przed skalą) i zaufanie na poziomach: łatwy, średni, trudny, legenda
    cel: { 1: [1950, 2720, 2920, 2970], 2: [2250, 2930, 3030, 3080], 3: [1650, 2090, 2150, 2220], 5: [2400, 3120, 3180, 3230], 6: [2250, 2800, 2900, 2970], 7: [3300, 4070, 4130, 4170], 8: [2600, 3170, 3240, 3320] },
    zau: { 2: [52, 56, 58, 61], 8: [52, 59, 60, 60] },
    kara: 0.62, zysk: 0.05, los: [0.9, 1.12]
  };
  const DZIALY = { miasto: 'Miasto', polityka: 'Polityka', pieniadze: 'Pieniądze', wypadki: 'Wypadki', sport: 'Sport', kultura: 'Kultura', zdrowie: 'Zdrowie i szkoła' };
  const TONY = { r: 'Rzeczowy', m: 'Mocny', k: 'Krzykliwy', p: 'Pytający' };
  const GRUPY = {
    sen: { n: 'Seniorzy', ile: 2600, z: { miasto: 1.5, polityka: 0.9, pieniadze: 0.6, wypadki: 1.1, sport: 0.5, kultura: 1.1, zdrowie: 1.2 }, t: { r: 1.1, m: 1, k: 0.8, p: 0.95 } },
    rod: { n: 'Rodzice', ile: 2400, z: { miasto: 1.2, polityka: 0.5, pieniadze: 0.8, wypadki: 1.1, sport: 0.6, kultura: 0.8, zdrowie: 1.7 }, t: { r: 1, m: 1.1, k: 0.95, p: 1 } },
    kup: { n: 'Kupcy', ile: 1200, z: { miasto: 1, polityka: 1.2, pieniadze: 1.8, wypadki: 0.6, sport: 0.5, kultura: 0.6, zdrowie: 0.5 }, t: { r: 1.15, m: 1, k: 0.75, p: 0.8 } },
    fab: { n: 'Zmianowi z fabryk', ile: 2200, z: { miasto: 0.7, polityka: 0.6, pieniadze: 1.2, wypadki: 1.2, sport: 1.8, kultura: 0.5, zdrowie: 0.8 }, t: { r: 0.85, m: 1.05, k: 1.4, p: 0.9 } },
    mlo: { n: 'Młodzi', ile: 1800, z: { miasto: 0.6, polityka: 0.8, pieniadze: 0.6, wypadki: 0.9, sport: 1, kultura: 1.8, zdrowie: 0.6 }, t: { r: 0.8, m: 1.05, k: 1.3, p: 1.15 } },
    urz: { n: 'Urzędnicy', ile: 900, z: { miasto: 1, polityka: 1.8, pieniadze: 1.2, wypadki: 0.5, sport: 0.4, kultura: 0.9, zdrowie: 0.8 }, t: { r: 1.2, m: 0.95, k: 0.6, p: 0.8 } }
  };
  const GID = Object.keys(GRUPY);
  const WINIETY = { glos: 'Głos Jarzębina', goniec: 'Goniec Wieczorny', zwierciadlo: 'Zwierciadło' };

  // ---- Wpływowi: tematy im szkodzą, oni dają reklamy i pamiętają --------------------------------------------------------------------------------------------
  const WPLYW = {
    ratusz: { n: 'Ratusz', kto: 'Otto Pallas, burmistrz' }, hollmann: { n: 'Zakłady Hollmann', kto: 'Greta Hollmann, prezeska' }, brix: { n: 'Deweloper Brix', kto: 'Milan Brix, deweloper' },
    browar: { n: 'Browar Trzy Kotwice', kto: 'Joost Maartens, piwowar' }, klub: { n: 'KS Grom', kto: 'Ryszard Kania, prezes klubu' }, kolej: { n: 'Koleje Powiatowe', kto: 'Ilse Brandt, dyrektorka' },
    bank: { n: 'Bank Rolny', kto: 'Teodor Sikora, dyrektor' }, kosz: { n: 'Sklepy Tani Kosz', kto: 'Amira Haddad, właścicielka' }, szpital: { n: 'Szpital Powiatowy', kto: 'dr Pavel Horák, ordynator' },
    rzad: { n: 'Ministerstwo', kto: 'Leon Ferreira, rzecznik' }, vandrey: { n: 'Grupa Vandrey', kto: 'Cornelius Vandrey, magnat' }, telefon: { n: 'Sieć Halo', kto: 'Noor Karimi, dyrektorka' }
  };

  // ---- Tematy: id | zasięg (L powiat, K kraj, C tylko ciąg dalszy) | dział | waga | znaki | komu szkodzi | tytuł rzeczowy | mocny | krzykliwy | pytający | zajawka | jak było naprawdę | ciąg dalszy -----
  //  {ul} ulica w miejscowniku, {ws} wieś w miejscowniku, {n:5-21} liczba (5–21: „krów”, „osób”), {o} osoba. Limity znaków: 54, 36, 18, 36.
  const TEMATY = `
most1|L|miasto|3|auto,woda|ratusz|Most na Warze zamknięty do odwołania|Most zamknięty bez ostrzeżenia|MOST PADŁ!|Czy most wytrzyma do zimy?|Inżynier wszedł pod przęsło z latarką i wyszedł bez słowa.|Zamknięto kładkę dla pieszych, i to na jeden dzień.|most2
most2|C|miasto|4|auto,pieniadze|ratusz|Remont mostu opłacono dwa razy, wykonano zero|Zapłacili dwa razy za jeden most|DWA RAZY ZA NIC!|Kto dostał pieniądze za most?|W kasie są dwie faktury z tą samą datą i różnym charakterem pisma.|Druga faktura dotyczyła wiaduktu.|most3
most3|C|polityka|5|sad,pieniadze|ratusz|Szwagier burmistrza miał umowę na remont mostu|Most budował szwagier burmistrza|SZWAGIER!|Czy burmistrz wiedział o szwagrze?|Firma szwagra miała jeden rower i jedną wizytówkę. Rower był pożyczony.|Szwagier miał umowę na sprzątanie po remoncie.
|L|miasto|2|woda|ratusz|Na {ul} nie będzie wody przez {n:5-9} dni|Tydzień bez wody na {ul}|SUCHE KRANY!|Kiedy wróci woda na {ul}?|Wodociągi wymieniają rurę, której nie ma na żadnym planie.|Wodę zakręcono na dwie godziny.
|L|miasto|1|zwierze,smiech||Koza weszła do urzędu i zjadła {n:5-12} wniosków|Koza zjadła wnioski w urzędzie|KOZA W URZĘDZIE!|Kto wpuścił kozę do urzędu?|Urząd prosi o ponowne złożenie dokumentów. Koza prosi o więcej.|Koza stała przed urzędem i jadła trawę.
|L|miasto|2|dom|brix|Na {ul} wytną {n:11-21} lip pod parking|Lipy pójdą pod piłę|PIŁY JUŻ CZEKAJĄ!|Komu przeszkadzają lipy?|Lipy mają po sto lat, parking będzie miał miejsca dla ośmiu aut.|Wytną jedną lipę, suchą od trzech lat.|lipy2
lipy2|C|miasto|3|dom|brix|Mieszkańcy przywiązali się do lip na {ul}|Przywiązali się do drzew|NIE ODDADZĄ LIP!|Jak długo wytrzymają przy lipach?|Pani z drugiego piętra przyniosła zupę. Potem przyniosła krzesło i została.|Do lipy przywiązano rower.
|L|miasto|1|smiech||Zegar na wieży spóźnia się o {n:11-19} minut|Zegar na wieży kłamie|CZAS STANĄŁ!|Która jest naprawdę godzina?|Zegarmistrz przyszedł go nastawić i też się spóźnił.|Zegar chodzi dobrze, spóźnia się autobus.
|L|miasto|2|smiech|ratusz|Ratusz kupił ławkę za cenę małego samochodu|Najdroższa ławka w powiecie|ZŁOTA ŁAWKA!|Co ma w sobie ta ławka?|Ławka ma oparcie, dwie nogi i certyfikat.|Kupiono dwadzieścia ławek, cena była za wszystkie.
|L|miasto|3|dom,ogien||W {ws} od rana nie ma prądu, przyczyna nieznana|Cała wieś bez prądu|CIEMNO W {WS}!|Kto zgasił światło w {ws}?|Elektryk szuka usterki przy świeczce. Świeczki skończyły się o dziesiątej.|Prąd wyłączono planowo, kartka wisiała na sklepie.
|L|miasto|2|auto||Światła na {ul} staną po {n:6-15} latach|Światła wreszcie będą|ZIELONE!|Kiedy zapali się zielone?|Pierwszy wniosek złożył człowiek, który zdążył od tego czasu przejść na emeryturę.|Dostanie nowy znak „stop”.
|L|miasto|3|dom,pieniadze|brix|Czynsze na {ul} wzrosną o {n:25-39} procent|Czynsze w górę o jedną trzecią|CZYNSZ ZABIJA!|Kogo stać tu na mieszkanie?|List przyszedł w piątek po południu, kiedy biuro było już zamknięte.|Wzrosną o tyle, ale opłaty za garaż.
|L|miasto|1|smierc||Na cmentarzu zabraknie miejsc za {n:5-9} lat|Cmentarz jest prawie pełny|BRAK MIEJSC!|Gdzie będziemy leżeć?|Grabarz radzi się nie spieszyć.|Dokupiono pole za murem, miejsca starczy na pół wieku.
|L|miasto|2|smieci|ratusz|Śmieciarka nie była na {ul} od {n:11-19} dni|Miasto tonie w śmieciach|SMRÓD!|Gdzie się podziała śmieciarka?|Śmieciarka istnieje. Widziano ją w sobotę nad jeziorem.|Śmieciarka była we wtorek, ale o piątej rano.
|L|miasto|2|zwierze||Dziki wyszły z lasu i chodzą po {ul}|Dziki na {ul}|DZIKI ATAK!|Kto przegoni dziki?|Dzików jest siedem. Chodzą chodnikiem i zatrzymują się przed przejściem.|To były dwie świnie sąsiada.
|L|polityka|3|sad|ratusz|Radny głosował w sprawie własnej działki|Radny przegłosował sobie działkę|GŁOS NA SIEBIE!|Czy radny może głosować za sobą?|Zapytany o konflikt interesów, odpowiedział, że konfliktu nie było, bo się ze sobą zgadza.|Radny wyszedł z sali przed głosowaniem.|radny2
radny2|C|polityka|4|sad|ratusz|Radny ma pięć działek, wszystkie przy nowej drodze|Radny wiedział, gdzie będzie droga|DROGA DO DZIAŁKI!|Skąd radny znał plan drogi?|Mapę nowej drogi rysował jego syn. Kredkami, ale bardzo dokładnie.|Działki odziedziczył dwadzieścia lat temu.
|L|polityka|2|smiech|ratusz|Rada obradowała {n:6-11} godzin i zmieniła przecinek|Sześć godzin o przecinku|PRZECINEK!|Co robiła rada przez całą noc?|Przecinek przegłosowano większością jednego głosu. Będzie odwołanie.|Zmieniono cały regulamin, przecinek przy okazji.
|L|polityka|3|pieniadze|ratusz|Burmistrz podwoił budżet na własną promocję|Burmistrz promuje burmistrza|PAN PLAKAT!|Ile kosztuje twarz burmistrza?|Plakatów jest więcej niż przystanków, więc wiszą także na drzewach.|Podwojono budżet na promocję szczepień.
|L|polityka|2||ratusz|Urząd zamknie {n:3-4} okienka i otworzy infolinię|Okienka znikają, zostaje telefon|HALO, URZĄD?|Czy ktoś odbierze telefon?|Numer infolinii można dostać w okienku.|Okienka przeniesiono na parter.
|L|polityka|4|sad|ratusz|Skarbnik powiatu złożył rezygnację o szóstej rano|Skarbnik uciekł przed świtem|SKARBNIK ZNIKNĄŁ|Dlaczego skarbnik odszedł?|Zostawił klucze, kaktus i kartkę „nie pytajcie o piątek”.|Skarbnik przeszedł na emeryturę, zapowiadaną od roku.|skarb2
skarb2|C|pieniadze|5|sad,pieniadze|ratusz|W kasie powiatu brakuje pieniędzy na wypłaty|Powiat nie ma na pensje|KASA PUSTA!|Kto opróżnił kasę powiatu?|Kontroler liczył trzy razy. Za trzecim razem wyszło jeszcze mniej.|Przelew przyszedł z jednodniowym opóźnieniem.
|L|polityka|2|zwierze,smiech||Sołtys {ws_d} przegrał wybory z własnym psem|Pies pokonał sołtysa|PIES SOŁTYSEM!|Kto głosował na psa?|Pies dostał o dwa głosy więcej, ale nie złożył oświadczenia majątkowego.|Dopisano psa na jednej karcie, dla żartu.
|L|pieniadze|3|praca|hollmann|Zakłady Hollmann zwolnią {n:40-90} osób przed świętami|Zwolnienia przed świętami|WON PRZED WIGILIĄ!|Kto straci pracę u Hollmanna?|Listę wydrukowano na drukarce w kadrach. Drukarka zacięła się na literze K.|Nie przedłużą umów kilku osobom z sezonu.|zwol2
zwol2|C|pieniadze|4|praca|hollmann|Zwolnieni od Hollmanna szkolili swoich następców|Szkolili tych, którzy ich zastąpią|WYSZKOLENI NA BRUK|Na kim jeszcze oszczędzi Hollmann?|Następcy dostali połowę pensji i całe biurko.|Szkolili stażystów, jak co roku.
|L|pieniadze|2|jedzenie|kosz|Chleb zdrożał drugi raz w tym miesiącu|Chleb znowu droższy|CHLEB JAK ZŁOTO!|Ile będzie kosztował chleb?|Piekarz mówi, że to przez mąkę. Młynarz mówi, że to przez piekarza.|Zdrożały drożdżówki, chleb kosztuje tyle samo.
|L|pieniadze|2|dom|bank|Bank Rolny zamyka oddział na {ul}|Bank zwija oddział|BANK UCIEKA!|Gdzie teraz wypłacić pieniądze?|Zostanie bankomat. Bankomat też ma wątpliwości.|Oddział przenosi się dwa domy dalej.
|L|pieniadze|3|sad|bank|Bank Rolny pobierał opłatę za nieistniejące konto|Opłata za konto, którego nie ma|OKRADLI NAS!|Komu bank policzył za nic?|Klient zapytał, jak zamknąć konto. Należało je najpierw założyć.|Opłatę pobrano dwa razy i zwrócono.
|L|pieniadze|1|smiech||{o_k} sprzedaje konfitury na trzy kontynenty|Konfitury z powiatu podbijają świat|SŁODKI MILION!|Co jest w tych konfiturach?|Zaczęło się od jednego słoika i pomyłki w adresie.|Na razie wysłała dwa słoiki do kuzynki.
|L|pieniadze|3|praca,kolej|kolej|Koleje Powiatowe nie wypłaciły premii od wiosny|Kolej winna pieniądze kolejarzom|KOLEJ NIE PŁACI!|Czy kolejarze zatrzymają pociągi?|Maszyniści zapowiadają, że zaczną jeździć punktualnie, czyli zgodnie z przepisami.|Premie wypłacono, ale na stare konta.|kolej2
kolej2|C|miasto|4|kolej,praca|kolej|Pociągi staną w poniedziałek o piątej rano|W poniedziałek nie pojedzie nic|STOP POCIĄGOM!|Jak dojechać w poniedziałek?|Komitet strajkowy obraduje w poczekalni, bo tylko tam działa grzejnik.|Strajk potrwa kwadrans i obejmie jedną linię.
|L|pieniadze|2|dom|brix|Ceny działek w {ws} podwoiły się w rok|Złote pola w {ws}|MILION ZA POLE!|Kto kupuje pola w {ws}?|Kupuje ktoś, kto zna mapę obwodnicy, i nie jest to rolnik.|Sprzedano jedną działkę, bratu.
|L|wypadki|3|ogien|browar|Pożar w magazynie browaru gasiło {n:5-9} zastępów|Płonął magazyn browaru|OGIEŃ I PIWO!|Co się paliło w browarze?|Strażacy uratowali słód. Etykiet nie dało się uratować.|Paliła się sterta palet za płotem.|brow2
brow2|C|wypadki|4|ogien,sad|browar|Ogień w browarze podłożono w dwóch miejscach|To było podpalenie|PODPALILI BROWAR!|Komu zależało na pożarze?|Polisę podwyższono we wtorek, paliło się w czwartek.|Drugie źródło ognia to grill ochroniarza.
|L|wypadki|2|auto,smiech||Ciężarówka z kapustą przewróciła się w {ws}|Kapusta zablokowała drogę|KAPUSTA ATAKUJE!|Kto posprząta kapustę?|Kierowcy nic nie jest. Wieś ma obiad do piątku.|Kapusta spadła z przyczepy, dwie główki.
|L|wypadki|3|auto,dziecko|kolej|Autobus szkolny jeździł bez hamulców od tygodnia|Szkolny autobus bez hamulców|BEZ HAMULCÓW!|Kto dopuścił ten autobus do jazdy?|Kierowca zgłaszał to pisemnie. Pisma leżą w schowku tego autobusu.|Zapaliła się kontrolka, hamulce działały.
|L|wypadki|2|woda||Wędkarz spędził noc na dachu przyczepy w {ws}|Noc na dachu przyczepy|WODA PO DACH!|Dlaczego nikt nie ostrzegł {ws_d}?|Rzeka podniosła się o metr. Wędkarz złapał w tym czasie dwa szczupaki.|Spał na dachu, bo było gorąco.
|L|wypadki|4|smierc,praca|hollmann|Wypadek na nocnej zmianie u Hollmanna, nie żyje monter|Śmierć na nocnej zmianie|ZGINĄŁ W FABRYCE|Czy tej śmierci można było uniknąć?|Barierkę zamontowano rano, dzień po wypadku.|Monter jest w szpitalu i czuje się dobrze.
|L|wypadki|3|sad||Ktoś włamał się do {n:6-14} piwnic na {ul}|Seria włamań na {ul}|ZŁODZIEJ W PIWNICY|Kto opróżnia piwnice na {ul}?|Zginęły rowery, wino i jeden akordeon. Akordeon odniesiono.|Dozorca pomylił klucze i narobił hałasu.
|L|wypadki|2|sad,smiech||Złodziej zasnął w okradanym sklepie|Zasnął na miejscu zbrodni|SPAŁ NA ŁUPIE!|Dlaczego złodziej się nie obudził?|Znaleziono go w dziale z pościelą. Prosił o jeszcze pięć minut.|Zasnął dostawca, sklep był otwarty.
|L|wypadki|3|dom,ogien|brix|W nowym bloku na {ul} pękła ściana nośna|Nowy blok już pęka|BLOK SIĘ SYPIE!|Czy w tym bloku można spać?|Ściana ma rok, a szczelina mieści już dłoń.|Pękł tynk w garażu.
|L|wypadki|1|zwierze,smiech||Strażacy zdejmowali z drzewa kota i właściciela|Kot zszedł sam, pan nie|DRAMAT NA DRZEWIE|Kto wszedł za kotem?|Kot obserwował akcję z ławki.|Strażacy ćwiczyli z manekinem kota.
|L|sport|3||klub|KS Grom przegrał z ostatnią drużyną w tabeli|Grom pokonany przez outsidera|KOMPROMITACJA!|Czy trener Gromu straci posadę?|Bramkę zdobył rezerwowy, który przyszedł oddać koszulkę.|Przegrały rezerwy, w meczu towarzyskim.|grom2
grom2|C|sport|4|sad|klub|Mecz Gromu sprzedano, zeznaje bramkarz|Bramkarz mówi o sprzedanym meczu|SPRZEDALI MECZ!|Ile kosztował mecz Gromu?|Bramkarz dostał kopertę. Otworzył ją dopiero w domu, z żoną.|W kopercie były życzenia urodzinowe.
|L|sport|2|dziecko||{o_k} wygrała bieg w za dużych butach|Złoto w cudzych butach|ZŁOTA DZIEWCZYNA!|Kto pożyczył mistrzyni buty?|Buty należały do brata. Brat przybiegł czwarty, boso.|Dobiegła trzecia, ale w tych butach.
|L|sport|2|pieniadze|klub|Stadion Gromu dostanie dach za {n:5-9} milionów|Dach zamiast napastnika|DACH ZA MILIONY!|Po co dach nad pustą trybuną?|Średnio na mecz przychodzi 212 osób. Parasole mają prawie wszyscy.|Dach dostanie budka z kiełbasą.
|L|sport|1|smiech||Szachista z {ul} grał {n:25-29} partii naraz i zasnął|Mistrz zasnął przy szachownicy|MAT PRZEZ SEN!|Kto wygrał, kiedy mistrz spał?|Dziewięć partii wygrał przed zaśnięciem, dwie po.|Zasnął sędzia.
|L|sport|3||klub|Napastnik Gromu odchodzi do stolicy|Grom traci najlepszego strzelca|ZDRAJCA!|Kto zastąpi najlepszego strzelca?|Kibice spalili jego koszulkę. Potem zapytali, czy ma drugą.|Napastnik jedzie do stolicy na wesele.
|L|sport|2|woda||Pływaczka {o_k} przepłynęła jezioro w obie strony|Dwa razy przez jezioro|KOBIETA RYBA!|Po co wracała wpław?|Wróciła wpław, bo na drugim brzegu został jej rower.|Przepłynęła basen, za to sto razy.
|L|kultura|2|smiech||Teatr zagrał premierę przy {n:5-9} widzach|Premiera dla garstki|PUSTA SALA!|Kto był na premierze?|Aktorów było dwunastu. Po spektaklu zamienili się miejscami.|Pusta była próba generalna.
|L|kultura|3|kultura|ratusz|Obraz z muzeum wisiał do góry nogami od {n:11-19} lat|Muzeum powiesiło obraz odwrotnie|ODWRÓCILI OBRAZ!|Czy ktoś patrzył na ten obraz?|Zauważyło to dziecko, które akurat stało na rękach.|Obraz wisiał dobrze, odwrócono podpis.|obraz2
obraz2|C|kultura|4|sad,pieniadze|ratusz|Obraz z muzeum jest kopią, oryginał sprzedano|W muzeum wisi kopia|PODMIENILI OBRAZ!|Gdzie jest prawdziwy obraz?|Kopię poznano po tym, że była lepiej namalowana.|Kopia wisi legalnie, oryginał jest w konserwacji.
|L|kultura|1|||Biblioteka wprowadza noc czytania bez telefonów|Noc bez telefonów|ODDAJ TELEFON!|Kto wytrzyma noc bez telefonu?|Telefony trafią do sejfu. Szyfr zna bibliotekarka i nie powie.|Noc potrwa dwie godziny.
|L|kultura|2|||Zespół z garażu na {ul} zagra w stolicy|Z garażu na wielką scenę|GWIAZDY Z GARAŻU!|Jak daleko zajdzie zespół z garażu?|Sąsiedzi złożyli się na bilety. W jedną stronę.|Zagrają w stolicy, na dworcu.
|L|kultura|3|||Kino Orzeł zamyka się po {n:55-79} latach|Ostatni seans w Orle|KONIEC KINA!|Kto uratuje kino Orzeł?|Kinooperator puści ostatni film od końca, żeby skończyło się dobrze.|Kino zamyka się na remont foteli.
|L|kultura|2|jedzenie,smiech||Festyn w {ws}: pierogów zabrakło po godzinie|Pierogi zniknęły w godzinę|PIEROGI PRZEPADŁY!|Kto zjadł 900 pierogów?|Komisja konkursowa jadła od rana i nie wydała werdyktu.|Pierogi doniesiono po kwadransie.
|L|zdrowie|4|dziecko,jedzenie|kosz|W szkole na {ul} zatruło się {n:25-29} dzieci|Dzieci zatrute szkolnym obiadem|ZATRUTY OBIAD!|Co podano w szkolnej stołówce?|Zupa była z czwartku. Pytanie, z którego czwartku.|Dzieci miały zwykłą grypę.|zupa2
zupa2|C|zdrowie|5|dziecko,jedzenie,sad|kosz|Stołówka kupowała mięso wycofane ze sklepów|Do szkoły trafiało wycofane mięso|MIĘSO Z KOSZA!|Kto sprzedał szkole stare mięso?|Na skrzynkach przeklejano daty. Klej zostawiał ślad.|Mięso wycofano z powodu literówki na etykiecie.
|L|zdrowie|3|zdrowie|szpital|Szpital przyjmuje pacjentów na korytarzu|Łóżka stoją na korytarzu|SZPITAL PĘKA!|Czy w szpitalu są wolne łóżka?|Pacjent spod okna zna już rozkład dyżurów lepiej od dyrekcji.|Korytarz malowano, przeniesiono krzesła.
|L|zdrowie|3|zdrowie|szpital|Na wizytę u okulisty czeka się {n:11-19} miesięcy|Rok kolejki do okulisty|ŚLEPA KOLEJKA!|Ile można czekać na okulistę?|Zapisy są w pokoju 6. Numer pokoju napisano małym drukiem.|Tyle czeka się na odnowienie karty stałego pacjenta.
|L|zdrowie|2|dziecko||Szkoła w {ws} do zamknięcia, ma {n:11-19} uczniów|Mała szkoła do zamknięcia|ZABIERAJĄ SZKOŁĘ!|Kto obroni szkołę w {ws}?|Nauczycielka uczy trzech przedmiotów, gra na dzwonku i odśnieża.|Zamykają stary budynek, bo otwarto nowy.
|L|zdrowie|2|dziecko,smiech||Uczniowie obliczyli, że dyrektor przepracował 400 lat|Dyrektor starszy niż szkoła|DYREKTOR MATUZALEM|Kto liczył staż dyrektora?|Błąd był w druku z kuratorium. Dyrektor dostał już gratulacje.|Błąd zrobili uczniowie i dostali po jedynce.
|L|zdrowie|3|woda|hollmann|Woda w studniach w {ws} ma kolor herbaty|Brązowa woda w studniach|NIE PIJ TEJ WODY!|Co płynie w studniach {ws_d}?|Sanepid zalecił gotować. Po gotowaniu ma kolor mocnej herbaty.|To rdza z jednej starej pompy.
|L|zdrowie|1|zdrowie||Lekarka przyjmuje pacjentów w dawnej budce z lodami|Doktor z budki z lodami|LEKARKA Z BUDKI!|Dlaczego przychodnia jest w budce?|Okienko jest na idealnej wysokości do badania gardła.|Budkę kupił jej mąż, na lody.
|K|polityka|4||rzad|Minister odwołał podwyżki dla {n:40-90} tysięcy nauczycieli|Nauczyciele bez podwyżek|OSZUKALI SZKOŁY!|Gdzie są podwyżki dla nauczycieli?|Podwyżki zapowiedziano w poniedziałek, odwołano w środę. We wtorek był ładny dzień.|Podwyżki przesunięto o miesiąc.
|K|polityka|3|smiech|rzad|Rząd powołał komisję do spraw liczby komisji|Komisja policzy komisje|KOMISJA KOMISJI!|Ile komisji ma rząd?|Pierwsze posiedzenie nie odbyło się z braku sali. Wszystkie zajęły komisje.|Komisja miała policzyć mosty.
|K|polityka|5|sad|rzad|Minister transportu mieszkał za darmo u wykonawcy dróg|Minister na garnuszku firmy|DARMOWA WILLA!|Kto płacił za dom ministra?|Minister twierdzi, że pilnował domu. Dom ma ośmiu ochroniarzy.|Minister wynajmował garaż, ma rachunki.|min2
min2|C|polityka|5|sad|rzad|Minister transportu podał się do dymisji|Minister odchodzi po naszym tekście|WYLECIAŁ!|Kto zastąpi ministra transportu?|Złożył rezygnację na papierze firmowym wykonawcy.|Minister wziął urlop.
|K|polityka|3||rzad|Parlament przegłosował budżet o {n:3-4} nad ranem|Budżet uchwalony nocą|NOCNY SKOK NA KASĘ|Czego nie zauważyli posłowie?|Dwóch posłów głosowało przez sen, po obu stronach sali.|Budżet odrzucono, uchwalono przerwę.
|K|polityka|2|smiech|rzad|Ministerstwo zapomniało hasła do własnego archiwum|Rząd nie zna swojego hasła|HASŁO: DUPLIKAT|Kto pamięta hasło?|Podpowiedź do hasła brzmi „to co zawsze”.|Awaria trwała dwadzieścia minut.
|K|polityka|4||rzad|Granica na północy zamknięta dla ciężarówek|Ciężarówki utknęły na granicy|GRANICA STOI!|Jak długo potrwa blokada granicy?|Kolejka ma czternaście kilometrów i własną drużynę piłkarską.|Zamknięto jeden pas, na malowanie.|gran2
gran2|C|pieniadze|4|jedzenie|rzad|Blokada granicy: w sklepach brakuje owoców|Puste skrzynki po owocach|OWOCE NA ZDJĘCIU|Kiedy wrócą cytryny?|Hurtownik sprzedaje cytryny na sztuki, z numerem seryjnym.|Brakuje tylko mandarynek, bo nie sezon.
|K|pieniadze|4|pieniadze|bank|Bank centralny podniósł stopy {n:5-7}. raz z rzędu|Raty kredytów znów w górę|RATA CIĘ ZJE!|Ile wzrośnie rata?|Prezes banku centralnego ma kredyt o stałym oprocentowaniu.|Stopy zostały bez zmian.
|K|pieniadze|3|praca|vandrey|Grupa Vandrey zamyka {n:6-14} drukarni w kraju|Vandrey gasi maszyny|DRUKARNIE NA BRUK!|Kto teraz wydrukuje gazety?|Ostatnia drukarnia wydrukowała zawiadomienie o swoim zamknięciu. Z błędem.|Vandrey zamyka jedną, resztę odnawia.|vand2
vand2|C|pieniadze|5|sad|vandrey|Vandrey kupował gazety przez podstawione spółki|Tajne zakupy Vandreya|KUPUJE WSZYSTKO!|Ile gazet ma naprawdę Vandrey?|Spółki mają wspólny adres: skrytka 14 na dworcu.|Spółki są jawne, wpisane w rejestrze.
|K|pieniadze|3||telefon|Sieć Halo policzyła klientom {n:5-9} razy za to samo|Halo liczy po kilka razy|HALO, ZŁODZIEJ!|Komu Halo odda pieniądze?|Infolinia przeprasza i nalicza opłatę za przeprosiny.|Błąd dotyczył dwunastu klientów.
|K|pieniadze|2|jedzenie||Ceny masła wzrosły o {n:25-39} procent w kwartał|Masło jak biżuteria|MASŁO W SEJFIE!|Kto zarabia na maśle?|W dwóch sklepach masło leży w gablocie obok zegarków.|Wzrosły w jednej sieci, na tydzień.
|K|pieniadze|3|praca||Górnicy z kopalni Barbara zjechali i nie wyjadą|Protest 600 metrów pod ziemią|NIE WYJDĄ!|Jak długo wytrzymają górnicy?|Na dole mają kanapki, radio i jednego pana z zarządu.|Zjechała zwykła zmiana, zepsuła się winda.|gorn2
gorn2|C|polityka|4|praca|rzad|Górnicy podpisali porozumienie 600 metrów pod ziemią|Górnicy wygrali|WYSZLI Z WYGRANĄ!|Co obiecano górnikom?|Minister zjechał na dół. Wyjechał dopiero po podpisaniu.|Podpisano listę obecności.
|K|pieniadze|2|smiech||Emeryt kupił na aukcji wagon i nie ma torów|Kupił wagon bez torów|WAGON W OGRODZIE!|Co zrobić z wagonem?|Żona pyta, czy wagon ma też maszynistę.|Kupił model wagonu.
|K|wypadki|5|smierc,kolej|kolej|Zderzenie pociągów pod Lipinami, są ofiary|Tragedia na torach|KATASTROFA!|Kto przestawił zwrotnicę?|Dróżnik miał za sobą szesnaście godzin pracy. W grafiku wpisano osiem.|Pociągi zatrzymały się metr od siebie.|zder2
zder2|C|wypadki|5|sad,kolej,smierc|kolej|Kolej wiedziała o wadliwej zwrotnicy od roku|Wiedzieli i nic nie zrobili|WIEDZIELI!|Kto schował raport o zwrotnicy?|Raport leżał w teczce „sprawy załatwione”.|Raport dotyczył innej zwrotnicy.
|K|wypadki|3|ogien||Płonie las na wybrzeżu, ewakuowano {n:300-900} osób|Las w ogniu|PIEKŁO W LESIE!|Kiedy strażacy opanują ogień?|Harcerze ewakuowali się sami, w szyku i ze śpiewem.|Spłonął kosz na śmieci przy parkingu.
|K|wypadki|3|woda||Prom z {n:300-900} pasażerami dryfował przez noc|Noc na dryfującym promie|NOC BEZ STERU!|Dlaczego nikt nie pomógł promowi?|Orkiestra grała do rana, bo miała zapłacone od godziny.|Prom stał przy nabrzeżu, zepsuł się trap.
|K|wypadki|2|sad,smiech||Skradziono pomnik poety razem z cokołem|Ukradli poetę|POETA PORWANY!|Kto wywiózł pomnik?|Pomnik waży trzy tony. Nikt nic nie słyszał, ale wszyscy znają wiersz.|Pomnik pojechał do czyszczenia.
|K|wypadki|4|dom,ogien|brix|Zawalił się dach galerii handlowej w stolicy|Dach runął na sklepy|DACH RUNĄŁ!|Kto odebrał ten budynek?|Galerię otwarto dwa tygodnie temu. Wstęgę przeciął ten, kto podpisał odbiór.|Spadła reklama z dachu.
|K|wypadki|3|sad||Gang podrabiał bilety na {n:25-29} koncertów|Fałszywe bilety w całym kraju|LEWE BILETY!|Czy twój bilet jest prawdziwy?|Poznano ich po tym, że bilety były ładniejsze od oryginału.|Podrobiono jeden bilet, flamastrem.
|K|sport|4|||Reprezentacja awansowała po {n:21-29} latach czekania|Jest awans po latach!|JEDZIEMY!|Kto strzelił decydującą bramkę?|Komentator stracił głos w 91. minucie. Resztę meczu pokazał rękami.|Awansowała młodzieżówka.
|K|sport|3|sad||Mistrz w kolarstwie ukrył silnik w ramie roweru|Silnik w rowerze mistrza|OSZUST NA ROWERZE!|Jak mistrz ukrył silnik?|Wątpliwości wzbudził tankowany bidon.|W ramie znaleziono kanapkę.
|K|sport|2|||Bokserka {o_k} obroniła tytuł ze złamaną ręką|Wygrała ze złamaną ręką|ŻELAZNA PIĘŚĆ!|Czy sędzia widział złamanie?|Po walce poprosiła o otwarcie słoika.|Rękę złamała tydzień później, na schodach.
|K|sport|3|sad,pieniadze||Prezes związku piłki poleciał na mundial z {n:11-19} kuzynami|Kuzyni na koszt kibiców|KUZYNI GÓRĄ!|Kto zapłacił za kuzynów?|W delegacji wpisano ich jako „sztab taktyczny”.|Kuzyni kupili własne bilety.
|K|kultura|3|||{o_k} z małej wsi dostała nagrodę za książkę roku|Najlepsza książka roku ze wsi|GENIUSZ ZE WSI!|O czym jest książka roku?|Napisała ją na kasie w sklepie, między klientami.|Dostała nominację, nagroda jest za miesiąc.
|K|kultura|3|sad||Znany aktor nie nauczył się roli od {n:6-14} lat|Gwiazdor gra ze słuchawką w uchu|NIC NIE UMIE!|Kto podpowiada gwieździe?|W zeszłym tygodniu słuchawka złapała radio taxi.|Aktor zapomniał jednego zdania.
|K|kultura|2|smiech||Najdłuższy film świata trwa {n:25-31} godzin i nie ma końca|Film bez końca|KINO CIĘ UWIĘZI!|Czy ktoś obejrzał ten film do końca?|Reżyser mówi, że puenta jest w dwudziestej godzinie. Mówi to szeptem.|Trwa trzy godziny, ale się dłuży.
|K|kultura|2|||Stolica zamyka {n:5-9} bibliotek i otwiera czytelnię online|Biblioteki do likwidacji|ZABRALI KSIĄŻKI!|Kto obroni biblioteki?|Zapisy do czytelni online przyjmuje biblioteka.|Biblioteki będą krócej otwarte w sierpniu.
|K|kultura|4|sad||Kompozytor hymnu olimpijskiego przepisał kołysankę|Hymn to stara kołysanka|UKRADŁ KOŁYSANKĘ!|Czyja jest melodia hymnu?|Babcia z {ws_d} zaśpiewała hymn przed premierą. O czterdzieści lat przed.|Podobne są tylko dwa takty.
|K|zdrowie|4|zdrowie|rzad|W aptekach zabrakło leków na serce|Brakuje leków na serce|APTEKI PUSTE!|Kiedy wrócą leki na serce?|Hurtownie mają leki. Eksporter też, i lepiej płaci.|Brakuje jednej dawki, są zamienniki.|lek2
lek2|C|zdrowie|5|zdrowie,sad|rzad|Leki na serce sprzedawano za granicę mimo zakazu|Wywieźli leki chorych|WYWIEŹLI LEKI!|Kto podpisał zgodę na wywóz leków?|Na zgodzie jest podpis osoby, która od marca jest na urlopie.|Wywieziono próbki do badań.
|K|zdrowie|3|dziecko|rzad|Od września lekcje zaczną się o {n:9-10} rano|Dzieci pośpią dłużej|KONIEC WSTAWANIA!|O której zacznie się szkoła?|Dzieci są za. Rodzice pytają, kto zaprowadzi je na dziewiątą.|To pomysł jednego posła i jednego ucznia.
|K|zdrowie|3|zdrowie||Lekarze pracują po {n:25-31} godzin bez przerwy|Lekarze śpią na stojąco|ZOMBIE NA DYŻURZE!|Czy twój lekarz dziś spał?|Pacjent przykrył chirurga kocem i wrócił do kolejki.|Tyle pracują w tydzień.
|K|zdrowie|2|jedzenie,smiech||Naukowcy: zupa jest zdrowsza, gdy ktoś ją poda|Zupa lepsza z cudzych rąk|ZUPA LECZY!|Czy zupa naprawdę leczy?|Badano dwieście osób i czterdzieści babć. Babcie wiedziały wcześniej.|Badanie sponsorował producent talerzy.
|K|zdrowie|4|woda,zdrowie|hollmann|W rzekach na południu wykryto odpady z zakładów|Trucizna w trzech rzekach|ZATRULI RZEKI!|Kto wylewa odpady do rzek?|Ryby odpłynęły pierwsze. Kontrolerzy dotarli tydzień po rybach.|Wykryto glony, brzydkie i nieszkodliwe.
|K|miasto|3|dom|brix|W stolicy powstanie wieżowiec w miejscu parku|Park pójdzie pod wieżowiec|BETON W PARKU!|Kto sprzedał park?|Na wizualizacji park jest nadal, na czterdziestym piętrze.|Wieżowiec stanie na starym parkingu.
|K|miasto|2|smiech|ratusz|Miasteczko przemianowało ulicę {n:6-14} razy w rok|Listonosz się poddał|JAKA TO ULICA?|Jak się dziś nazywa ta ulica?|Listonosz doręcza według koloru drzwi.|Zmieniono nazwę raz, tablicę trzy razy.
|K|miasto|3|auto|telefon|Awaria systemu: światła w {n:5-9} miastach zgasły naraz|Miasta bez świateł|WSZYSTKO STOI!|Kto wyłączył światła?|Ruchem kierował emerytowany dyrygent. Korków nie było.|Zgasły w jednym mieście, na kwadrans.
|K|miasto|4|dom,pieniadze|bank|Co {n:5-7}. rodzina zalega z czynszem|Miasta toną w długach za czynsz|EKSMISJA TUŻ TUŻ!|Kto pomoże zadłużonym lokatorom?|Najemca wisi pieniądze właścicielowi, właściciel bankowi, a bank mówi o wartościach.|Zalegają, ale po dwa grosze.
`.trim().split('\n').map((w, i) => { const p = w.split('|'); return { id: p[0] || 't' + i, zas: p[1], dz: p[2], waga: +p[3], zn: p[4] ? p[4].split(',') : [], szk: p[5] || null, r: p[6], m: p[7], k: p[8], p: p[9], lead: p[10], nap: p[11], nast: p[12] || null }; });
  const TEM = Object.fromEntries(TEMATY.map(t => [t.id, t]));
  const ULICE = ['Garbarskiej', 'Portowej', 'Młyńskiej', 'Kolejowej', 'Wierzbowej', 'Rybnej', 'Ceglanej', 'Długiej', 'Szewskiej', 'Zielonej'];
  const WSIE = [['Olszynie', 'Olszyny'], ['Dąbrówce', 'Dąbrówki'], ['Kępie', 'Kępy'], ['Zalesiu', 'Zalesia'], ['Brzeźnie', 'Brzeźna'], ['Górkach', 'Górek'], ['Rudzie', 'Rudy'], ['Lipinach', 'Lipin']];
  const OSM = ['Emil Szulc', 'Karim Nasser', 'Zenon Kruk', 'Luca Bertin', 'Igor Wolny', 'Hugo Petersen', 'Józef Malina', 'Dawid Sowa'], OSK = ['Ewa Kos', 'Lena Fuchs', 'Maria Gil', 'Aida Nour', 'Nela Sroka', 'Irina Volk', 'Olga Bąk', 'Zoe Clark'];
  const ZAP = [['Pogoda na jutro', [[2, 1], [3, 1]], 'miasto', 'Zachmurzenie umiarkowane, miejscami przesadne.'], ['Krzyżówka', [[2, 2], [3, 2]], 'kultura', 'Poziomo 1: człowiek, który znowu nie odebrał telefonu.'], ['Przepis: placek babci', [[2, 2]], 'zdrowie', 'Mąki tyle, ile weźmie. Babcia nie podała, kto bierze.'], ['Rysunek dnia', [[2, 2], [3, 2]], 'polityka', 'Dwóch panów przenosi próg. Trzeci się potyka.'], ['Horoskop', [[2, 1]], 'kultura', 'Ryby: unikaj wędkarzy.'], ['Wyniki ligi okręgowej', [[2, 1], [2, 2]], 'sport', 'Grom – Iskra 1:1. Bramki dla obu drużyn: Kowal.'], ['Dyżury aptek', [[2, 1]], 'zdrowie', 'Nocny dyżur: ta apteka, do której najdalej.'], ['Kursy walut', [[2, 1]], 'pieniadze', 'Korona mocna, portfel słaby.']];

  // ---- Reklamy: firma, wpływowy albo null, wymiary, dopłata, czego nie znosi obok, treść ----------------------------------------------------------------------
  const REKLAMY = [
    ['Browar Trzy Kotwice', 'browar', 3, 2, 1.2, ['auto', 'dziecko'], 'Piwo, które zna twojego dziadka.'], ['Tani Kosz', 'kosz', 4, 1, 1, ['jedzenie', 'zwierze'], 'Schab w cenie rozmowy.'], ['Bank Rolny', 'bank', 2, 3, 1.3, ['pieniadze', 'sad'], 'Pieniądze lubią spokój.'],
    ['Autobusy Mewa', null, 3, 1, 1, ['auto'], 'Dojeżdżamy prawie wszędzie.'], ['Zakład pogrzebowy Cisza', null, 2, 2, 1.1, ['zdrowie', 'smiech'], 'Nie poganiamy.'], ['Osiedle Pod Lipami', 'brix', 4, 2, 1.25, ['dom'], 'Lip już nie ma, ale nazwa ładna.'],
    ['KS Grom, karnety', 'klub', 2, 2, 0.9, ['sport'], 'W tym sezonie na pewno.'], ['Meble Dąb i Syn', null, 3, 2, 1, ['ogien'], 'Syn robi krzesła, Dąb patrzy.'], ['Piece Żar', null, 2, 2, 1.1, ['ogien'], 'Ciepło, które zostaje w domu.'], ['Szkoła pływania Karp', null, 2, 1, 1, ['woda'], 'Nikt u nas nie utonął.'],
    ['Optyk Sokół', null, 2, 1, 1, [], 'Jeśli to czytasz, przyjdź mimo wszystko.'], ['Hollmann, farby', 'hollmann', 4, 1, 1.4, ['woda', 'zdrowie'], 'Kolor na lata.'], ['Koleje Powiatowe', 'kolej', 3, 1, 1.1, ['kolej', 'smierc'], 'Podróż to też czekanie.'], ['Kwiaty u Zosi', null, 2, 1, 0.9, [], 'Przeprosiny od 12 koron.'],
    ['Wędzarnia Dymek', null, 2, 2, 1, ['ogien', 'zwierze'], 'Szynka z charakterem.'], ['Ubezpieczenia Parasol', null, 3, 2, 1.2, ['smierc', 'woda'], 'Pada tylko na innych.'], ['Sieć Halo', 'telefon', 4, 2, 1.3, [], 'Rozmawiaj, my liczymy.'], ['Warsztat Tłok', null, 2, 1, 1, ['auto'], 'Klekocze? U nas przestanie.'],
    ['Biuro matrymonialne Dwoje', null, 2, 2, 1, ['smierc', 'sad'], 'Pierwsza kawa na nasz koszt.'], ['Kancelaria Paragraf', null, 2, 2, 1.15, [], 'Drobny druk czytamy za ciebie.'], ['Cyrk Arena', null, 3, 2, 1, ['zwierze', 'smierc'], 'Słoń ma na imię Bogdan.'], ['Żłobek Kluska', null, 2, 1, 0.9, ['dziecko'], 'Odbiór do 17:00, prosimy.']
  ].map((r, i) => ({ i, n: r[0], wpl: r[1], w: r[2], h: r[3], x: r[4], zle: r[5], t: r[6] }));

  // ---- Źródła: kto przynosi tematy -------------------------------------------------------------------------------------------------------------------------------
  const ZRODLA = { fryzjer: 'Fryzjer z rynku', portier: 'Portier ratusza', ciotka: 'Ciotka Helga', kierowca: 'Taksówkarz 114', policjant: 'Sierżant na emeryturze', anonim: 'Anonim z maszyny do pisania', sekretarka: 'Sekretarka prezesa', barman: 'Barman z Kotwicy', listonosz: 'Listonosz', pielegniarka: 'Pielęgniarka z nocnej zmiany', student: 'Student z radia', ksiegowy: 'Rozżalony księgowy', redakcja: 'Własny reporter', agencja: 'Agencja prasowa' };
  // ---- Rywale ------------------------------------------------------------------------------------------------------------------------------------------------------
  const RYWALE = { kurier: { n: 'Kurier Jarzębiński', haslo: 'Zawsze pierwszy', ton: 'k', szyb: 0.8, sito: 0 }, zakladowy: { n: 'Głos Zakładowy', haslo: 'Organ załogi i zarządu', ton: 'r', szyb: 0.3, sito: 0.7 }, stoleczny: { n: 'Dziennik Stołeczny', haslo: 'Od 1871 roku', ton: 'r', szyb: 0.4, sito: 0.85 }, ekspres: { n: 'Ekspres 24', haslo: 'Czytasz i nie wierzysz', ton: 'k', szyb: 0.9, sito: 0.1 } };

  // ---- Dziennikarze: id, imię, płeć, tempo (pola na zmianę), nos (trafność sprawdzania), działy, cecha, opis, wygląd (włosy, okulary, broda, odcień) -------------------
  const CECHY = {
    rzetelna: ['Podpis', 'Krzykliwy tytuł nad jej tekstem: morale −1'], aparat: ['Aparat w torbie', 'Pierwsza zmiana pisania daje też zdjęcie'], szybki: ['Szybkie pióro', 'Temat z tej samej zmiany: +2 pola'],
    arkusz: ['Czyta bilanse', 'Sprawdza dział Pieniądze z trafnością 97%'], bar: ['Zna wszystkich', 'Codziennie rano dodatkowy temat'], dociekliwa: ['Trzeci telefon', 'Sprawdzając, pisze też 2 pola'], nocny: ['Nocny marek', 'Pierwsza zmiana −2 pola, ostatnia +3'],
    ratusz: ['Kontakty w urzędach', 'Tematy z Polityki sprawdza z trafnością 95%'], mentor: ['Uczy innych', 'Kto pisze z nią ten sam temat, daje +1 pole'], ambitny: ['Ambicja', 'Czołówka: morale +1. Tekst w koszu: morale −2'], gwiazda: ['Znane nazwisko', 'Jej teksty przyciągają o 15% mocniej'], samotnik: ['Samotnik', 'Sam na temacie: +1 pole, w parze: −1'] };
  const LUDZIE = [
    ['halina', 'Halina Mróz', 'k', 3, 0.92, 'miasto,polityka', 'rzetelna', '58 lat, trzy redakcje w życiorysie. Wszystkie zamknięto bez niej.', [3, 1, 0, 0]], ['dalia', 'Dalia Osei', 'k', 4, 0.72, 'kultura,zdrowie', 'aparat', '24 lata i aparat, którego nie odkłada nawet do obiadu.', [1, 0, 0, 3]],
    ['bruno', 'Bruno Lindqvist', 'm', 4, 0.62, 'sport,wypadki', 'szybki', 'Pisze szybciej, niż myśli, i sam to przyznaje.', [2, 0, 1, 0]], ['ines', 'Inês Barreto', 'k', 4, 0.84, 'pieniadze,polityka', 'arkusz', 'Czyta bilanse dla przyjemności. Cudze.', [1, 2, 0, 1]],
    ['tomasz', 'Tomasz Wrona', 'm', 4, 0.68, 'miasto,wypadki', 'bar', 'Siedzi w barze Pod Kotwicą. Połowa miasta też.', [0, 0, 2, 0]], ['yuki', 'Yuki Tanabe', 'k', 3, 0.95, 'zdrowie,pieniadze', 'dociekliwa', 'Dzwoni trzeci raz, kiedy inni odkładają słuchawkę.', [1, 1, 0, 1]],
    ['olek', 'Aleksander Rzepa', 'm', 4, 0.7, 'polityka,kultura', 'nocny', 'Przed południem nie istnieje.', [2, 2, 1, 0]], ['wanda', 'Wanda Zielińska-Roy', 'k', 4, 0.85, 'polityka,miasto', 'ratusz', 'Zna imiona wszystkich sekretarek i ich kotów.', [4, 1, 0, 0]],
    ['samir', 'Samir Haddou', 'm', 5, 0.66, 'wypadki,sport', 'ambitny', 'Ma już gotową przemowę na odbiór nagrody.', [1, 0, 1, 2]], ['greta', 'Marta Okonkwo', 'k', 4, 0.8, 'zdrowie,kultura', 'mentor', 'Poprawia przecinki także w restauracji.', [5, 1, 0, 3]],
    ['roza', 'Róża Kellerman', 'k', 3, 0.78, 'kultura,polityka', 'gwiazda', 'Ma nazwisko, które ludzie wycinają nożyczkami.', [4, 0, 0, 0]], ['anton', 'Anton Vesely', 'm', 4, 0.88, 'pieniadze,wypadki', 'samotnik', 'Biurko przodem do ściany. Ściana nie narzeka.', [0, 2, 2, 0]]
  ].map(p => ({ id: p[0], im: p[1], pl: p[2], tempo: p[3], nos: p[4], dz: p[5].split(','), cecha: p[6], op: p[7], wyg: p[8] }));
  const KURIER = [
    ['zofia', 'Zofia Brandl', 'k', 5, 0.6, 'wypadki,sport', 'szybki', 'Kurier. Zna sygnały wszystkich karetek.', [2, 0, 0, 0]], ['milo', 'Milo Fontaine', 'm', 4, 0.65, 'kultura,sport', 'ambitny', 'Kurier. Pisze o gwiazdach, jakby pożyczał im pieniądze.', [1, 0, 0, 2]],
    ['edyta', 'Edyta Kłos', 'k', 4, 0.8, 'zdrowie,miasto', 'aparat', 'Kurier. Dwa razy odmówiła dopisania ofiar.', [5, 1, 0, 0]], ['jan', 'Jan van Houten', 'm', 4, 0.86, 'pieniadze,polityka', 'samotnik', 'Kurier. Jedyny, który czytał tam umowy.', [3, 2, 2, 0]], ['basia', 'Barbara Lis', 'k', 4, 0.75, 'miasto,wypadki', 'bar', 'Kurier. Zna plotki, zanim ktoś je wymyśli.', [2, 0, 0, 1]]
  ].map(p => ({ id: p[0], im: p[1], pl: p[2], tempo: p[3], nos: p[4], dz: p[5].split(','), cecha: p[6], op: p[7], wyg: p[8], kur: 1 }));
  const OSOBA = Object.fromEntries(LUDZIE.concat(KURIER).map(p => [p.id, p]));

  // ---- Rozdział 3: trzy sprawy do wyboru losu. Zdanie: [twardo, ostrożnie, waga, czy może być nieprawdą]. Trop: [typ, tytuł, treść, zmiany pracy, { zdanie: moc }, co odkrywa, od razu znany] ---
  const TYPY = { dok: ['Dokument', 0], swi: ['Świadek', 1], zdj: ['Zdjęcie', 0], lab: ['Badanie', 0], nag: ['Nagranie', 0] };   // [nazwa, czy trzeba podpisu, żeby liczył się w sądzie]
  const SPRAWY = {
    rzeka: { n: 'Rzeka koloru herbaty', kto: 'hollmann', tyt: ['Kto zatruł Warę: sześć zdań o Zakładach Hollmann', 'Fabryka truła rzekę', 'TRUJĄ NAS!', 'Kto zatruł Warę?'], lead: 'Rura wychodzi z zakładu, przechodzi pod łąką i nie ma jej na żadnym planie.',
      zd: [['Zakłady Hollmann wylewały odpady do Wary.', 'Do Wary trafiały odpady nieznanego pochodzenia.', 3, 0], ['Robiono to nocą, zawsze między drugą a czwartą.', 'Sąsiedzi słyszeli nocą pracę pomp.', 2, 0], ['Prezeska wiedziała o wszystkim od trzech lat.', 'Do zarządu wpływały pisma w tej sprawie.', 4, 1], ['Inspektor brał pieniądze za dobre wyniki.', 'Kontrole zapowiadano z tygodniowym wyprzedzeniem.', 4, 1], ['W Kępie ludzie chorują od tej wody.', 'W Kępie przybyło chorych, przyczyny nie ustalono.', 3, 1], ['Prawdziwe wyniki badań trafiły do niszczarki.', 'Wyniki badań różnią się od tych w raporcie.', 3, 0]],
      tr: { a: ['lab', 'Próbka z zakola', 'Woda w słoiku po ogórkach. Laborant prosił, żeby słoika nie oddawać.', 2, { 0: 3 }, '', 1], b: ['swi', 'Stróż nocnej zmiany', 'Słyszał pompy i zapisywał godziny na paczce papierosów.', 1, { 1: 2, 0: 1 }, 'd', 1], c: ['dok', 'Rejestr pacjentów z Kępy', 'Trzy zeszyty. W ostatnim zabrakło linijek.', 2, { 4: 3 }, '', 0], d: ['dok', 'Dziennik pomp', 'Pompa numer 4 pracuje tylko nocą. Oficjalnie nie ma pompy numer 4.', 2, { 1: 3, 0: 2 }, 'f', 0], e: ['swi', 'Dawna asystentka prezeski', 'Segregowała pocztę. Pamięta teczkę „nie pokazywać”.', 1, { 2: 2 }, 'gj', 1], f: ['zdj', 'Zdjęcia rury o trzeciej w nocy', 'Na zdjęciu jest rura, księżyc i but fotografa.', 2, { 0: 2, 1: 2 }, '', 0], g: ['dok', 'Pismo z pieczątką „wpłynęło”', 'Pieczątka, data i ślad po filiżance.', 2, { 2: 3 }, '', 0], h: ['dok', 'Rachunki inspektora', 'Pensja urzędnika, łódź motorowa i nowy dach.', 2, { 3: 3 }, '', 0], i: ['swi', 'Kolega inspektora z kursu tańca', 'Mówi, że inspektor stawiał wszystkim. Tańczył słabo.', 1, { 3: 2 }, 'h', 1], j: ['dok', 'Worek z niszczarki', 'Paski papieru ułożono na stole do bilarda. Zajęło to noc.', 2, { 5: 3 }, '', 0], k: ['swi', 'Laborantka zakładowa', 'Zrobiła dwa raporty. Podpisała jeden.', 1, { 5: 2, 0: 1 }, '', 1], l: ['swi', 'Lekarz z Kępy', 'Pyta, dlaczego nikt go o to wcześniej nie zapytał.', 1, { 4: 2 }, 'c', 1] } },
    blok: { n: 'Osiedle na piasku', kto: 'brix', tyt: ['Osiedle Brixa stoi na piasku: sześć zdań dowodów', 'Beton, w którym nie ma cementu', 'BLOKI Z PIASKU!', 'Czy osiedle Brixa się zawali?'], lead: 'Ołówek wchodzi w ścianę na trzy centymetry. Sprawdzono na dwunastu ścianach.',
      zd: [['W betonie na osiedlu Brixa brakuje cementu.', 'Beton na osiedlu odbiega od projektu.', 3, 0], ['Odbiór budynków podpisano, zanim powstały.', 'Data odbioru jest wcześniejsza niż data dachu.', 3, 0], ['Brix wiedział o pękaniu ścian i sprzedawał dalej.', 'Zgłoszenia o pęknięciach trafiały do biura sprzedaży.', 4, 1], ['Burmistrz dostał mieszkanie za pozwolenie.', 'Burmistrz ma na osiedlu mieszkanie kupione ze zniżką.', 4, 1], ['Ekipie zabroniono rozmawiać z kontrolerem.', 'Podczas kontroli na budowie nie było robotników.', 2, 0], ['Zaoszczędzone pieniądze poszły na jacht.', 'W tym samym miesiącu firma zapłaciła za jacht.', 3, 1]],
      tr: { a: ['lab', 'Rdzeń ze ściany', 'Laboratorium odesłało wynik z dopiskiem „czy to żart?”.', 2, { 0: 3 }, '', 1], b: ['swi', 'Betoniarz Mirko', 'Wsypywał, co kazali. Cementu kazali niewiele.', 1, { 0: 2, 4: 1 }, 'd', 1], c: ['dok', 'Protokół odbioru', 'Dach odebrano w marcu. Dach położono w maju.', 2, { 1: 3 }, '', 0], d: ['dok', 'Kwity z betoniarni', 'Dwa zestawy kwitów, jeden dla kontroli.', 2, { 0: 2, 4: 2 }, '', 0], e: ['swi', 'Sprzedawczyni mieszkań', 'Miała w szufladzie 41 zgłoszeń i jedną ulotkę z uśmiechniętą rodziną.', 1, { 2: 2 }, 'g', 1], f: ['zdj', 'Zdjęcia lotnicze z marca', 'Na zdjęciu jest dziura w ziemi z numerem budynku.', 2, { 1: 2 }, '', 0], g: ['dok', 'Teczka „pęknięcia”', 'Na okładce odręcznie: „nie teraz”.', 2, { 2: 3 }, '', 0], h: ['dok', 'Akt notarialny', 'Cena mieszkania zgadza się z ceną roweru.', 2, { 3: 3 }, '', 0], i: ['swi', 'Sąsiadka z trzeciego', 'Widuje burmistrza na klatce. W kapciach.', 1, { 3: 2 }, 'h', 1], j: ['dok', 'Faktura za jacht', 'Jacht nazywa się „Cement”.', 2, { 5: 3 }, '', 0], k: ['swi', 'Kierownik budowy', 'Pamięta dzień kontroli. Wszyscy dostali wtedy wolne i kiełbasę.', 1, { 4: 2, 1: 1 }, 'cf', 1], l: ['swi', 'Bosman z przystani', 'Rozpoznaje właściciela po butach.', 1, { 5: 2 }, 'j', 1] } },
    obiad: { n: 'Obiady szkolne', kto: 'kosz', tyt: ['Co jadły dzieci: sześć zdań o sieci Tani Kosz', 'Stare mięso na szkolnym talerzu', 'KARMILI ICH TYM!', 'Co jadły dzieci w stołówkach?'], lead: 'Skrzynki przyjeżdżały o piątej rano. Daty na nich były młodsze niż skrzynki.',
      zd: [['Tani Kosz sprzedawał szkołom przeterminowane mięso.', 'Do szkół trafiało mięso z krótkim terminem.', 3, 0], ['Daty na skrzynkach przeklejano nocą.', 'Na skrzynkach znaleziono ślady podwójnych naklejek.', 3, 0], ['Właścicielka sieci sama wydała to polecenie.', 'Polecenie przyszło z centrali sieci.', 4, 1], ['Kuratorium znało skargi i schowało je do szafy.', 'Do kuratorium wpłynęło siedem skarg.', 3, 0], ['Dyrektor szkoły dostawał za to prezenty.', 'Dyrektor szkoły nie rozpisał przetargu.', 3, 1], ['Od tych obiadów zachorowało sto dzieci.', 'W tych tygodniach w szkołach brakowało wielu dzieci.', 4, 1]],
      tr: { a: ['lab', 'Kotlet w słoiku', 'Laboratorium wyznaczyło wiek kotleta. Kotlet pamięta zimę.', 2, { 0: 3 }, '', 1], b: ['swi', 'Magazynier z nocnej zmiany', 'Miał do tego specjalny nożyk i specjalną lampę.', 1, { 1: 2, 0: 1 }, 'd', 1], c: ['dok', 'Dzienniki obecności', 'W środy brakuje pół klasy. W środy był gulasz.', 2, { 5: 3 }, '', 0], d: ['zdj', 'Zdjęcia naklejek pod światło', 'Pod nową datą widać starą. Pod starą jeszcze starszą.', 2, { 1: 2, 0: 2 }, '', 0], e: ['swi', 'Dawna kierowniczka centrali', 'Odeszła w dniu, w którym zobaczyła gulasz.', 1, { 2: 2 }, 'g', 1], f: ['dok', 'Rolka pustych naklejek', 'Trzy tysiące naklejek bez daty i faktura za nie.', 2, { 1: 3 }, '', 0], g: ['nag', 'Taśma z odprawy', 'Słychać wentylator, łyżeczkę i jedno zdanie.', 2, { 2: 3 }, '', 0], h: ['dok', 'Lista prezentów', 'Szynka, zegarek, szynka, rower, szynka.', 2, { 4: 3 }, '', 0], i: ['swi', 'Woźny', 'Nosił paczki do gabinetu. Pachniały szynką.', 1, { 4: 2 }, 'h', 1], j: ['dok', 'Szafa w kuratorium', 'Siedem skarg, wszystkie z adnotacją „do rozpatrzenia po feriach”. Nie napisano, których.', 2, { 3: 3 }, '', 0], k: ['swi', 'Referentka z kuratorium', 'Ma klucz do szafy i dosyć szafy.', 1, { 3: 2 }, 'jf', 1], l: ['swi', 'Szkolna higienistka', 'Prowadziła własny zeszyt, bo szkolny ktoś poplamił zupą.', 1, { 5: 2 }, 'c', 1] } }
  };

  // ---- Rozdział 4: programy telewizyjne: id | nazwa | gatunek | połówki godziny | koszt tygodnia | siła 1–5 | studio (A, B albo puste) | opis --------------------------
  const GATUNKI = {
    wie: ['Wiadomości', { sen: 1.4, rod: 1, kup: 1.3, fab: 0.8, mlo: 0.4, urz: 1.5 }], baj: ['Bajki', { sen: 0.4, rod: 2.1, kup: 0.2, fab: 0.5, mlo: 0.5, urz: 0.2 }], tel: ['Teleturniej', { sen: 1.4, rod: 1.1, kup: 0.8, fab: 1.1, mlo: 0.6, urz: 0.7 }], ser: ['Serial', { sen: 1.3, rod: 1.3, kup: 0.6, fab: 0.9, mlo: 0.8, urz: 0.7 }],
    fil: ['Film', { sen: 0.8, rod: 0.9, kup: 0.9, fab: 1.3, mlo: 1.5, urz: 1 }], spo: ['Sport', { sen: 0.4, rod: 0.5, kup: 0.7, fab: 2, mlo: 1.1, urz: 0.4 }], pub: ['Rozmowa', { sen: 0.8, rod: 0.4, kup: 1.2, fab: 0.4, mlo: 0.6, urz: 1.6 }], muz: ['Muzyka', { sen: 0.7, rod: 0.6, kup: 0.4, fab: 0.7, mlo: 1.9, urz: 0.6 }], por: ['Poradnik', { sen: 1.2, rod: 1.1, kup: 0.7, fab: 0.6, mlo: 0.4, urz: 0.8 }]
  };
  const PROGRAMY = `
wiad|Wiadomości o siódmej|wie|1|700|3|A|Własna redakcja, własny zegar, cudzy dywan.
kret|Kret i spółka|baj|1|250|3||Kret buduje metro. Metro się nie skarży.
kura|Przygody kury Balbiny|baj|1|180|2||Kura, płot i odwieczne pytanie.
kolo|Koło bez Fortuny|tel|1|500|3|B|Główna nagroda: toster. Finały są zacięte.
zgad|Zgadnij, kto dzwoni|tel|2|800|4|B|Uczestnicy rozpoznają teściową po dzwonku.
szpi|Szpital przy torach|ser|2|900|4||Odcinek 212. Doktor znowu stracił pamięć.
sasi|Sąsiedzi z klatki B|ser|1|520|3||Wszyscy się kłócą, nikt się nie wyprowadza.
kome|Komenda w Olszynie|ser|2|760|3||Jedna sprawa, dwóch policjantów, trzy pączki.
west|Ostatni pociąg do Santa Fe|fil|4|1100|4||Western. Pociąg spóźnia się półtorej godziny.
melo|Listy z Lizbony|fil|3|900|3||Ona pisze, on nie czyta. Listonosz cierpi.
horr|Piwnica 2|fil|3|650|3||Ciąg dalszy filmu, w którym wszyscy zginęli.
wide|Kaskader na emeryturze|fil|4|1500|5||Nowość z dużego ekranu. Kaskader jest prawdziwy.
mecz|Mecz tygodnia|spo|3|1300|5||Transmisja z komentatorem, który już odzyskał głos.
szac|Skróty ligi|spo|1|350|3||Same bramki, bez deszczu.
boks|Gala boksu|spo|2|900|4||Dwanaście rund, jedna przerwa na zupę.
rozm|Rozmowa bez krawata|pub|1|280|2|A|Goście przychodzą w krawatach i wychodzą obrażeni.
okrg|Okrągły stół|pub|2|480|3|A|Stół jest kwadratowy. Kłócą się od tego momentu.
list|Lista dwudziestu|muz|1|300|3|B|Na pierwszym miejscu od lat ta sama piosenka.
konc|Koncert na dachu|muz|2|750|4||Zespół gra, dozorca szuka klucza.
kuch|Kuchnia ciotki Helgi|por|1|260|3|B|Ciotka nie podaje proporcji. To jest ten program.
ogro|Ogród na balkonie|por|1|180|2||Dziewięć doniczek i ambicje.
maj|Majster Franek naprawia|por|1|240|3|B|Franek naprawia. Czasem naprawia dwa razy.
arch|Zagadki archiwum|por|2|420|3||Historyk otwiera pudła. Połowa pudeł jest pusta.
noc|Nocne pasmo jazzowe|muz|2|320|2||Czterech panów i kontrabas po przejściach.
sled|Śledztwo na wizji|pub|2|950|5|A|Własne śledztwa gazety, tym razem z ruszającymi się dowodami.
cyrk|Cyrk Arena na żywo|baj|2|600|4||Słoń Bogdan rozpoznaje kamerę.`.trim().split('\n').map(w => { const p = w.split('|'); return { id: p[0], n: p[1], g: p[2], dl: +p[3], koszt: +p[4], sila: +p[5], st: p[6] || null, op: p[7] }; });
  const PROG = Object.fromEntries(PROGRAMY.map(p => [p.id, p]));
  // kto siedzi przed telewizorem w kolejnych połówkach godziny (17:00–23:00), dzień powszedni i weekend
  const WIDZ = { po: { sen: [5, 5, 6, 7, 8, 9, 9, 8, 6, 4, 2, 1], rod: [3, 4, 5, 6, 7, 6, 7, 8, 8, 7, 4, 2], kup: [0, 1, 2, 3, 5, 6, 6, 6, 5, 4, 3, 1], fab: [2, 3, 5, 6, 6, 7, 8, 8, 7, 5, 3, 1], mlo: [4, 4, 3, 3, 3, 4, 5, 6, 7, 8, 8, 6], urz: [1, 2, 3, 4, 5, 5, 5, 5, 4, 3, 2, 1] }, so: { sen: [6, 6, 7, 7, 8, 9, 9, 8, 7, 5, 3, 1], rod: [7, 7, 7, 7, 7, 8, 9, 9, 8, 6, 4, 2], kup: [2, 3, 3, 4, 5, 6, 7, 7, 6, 5, 4, 2], fab: [8, 9, 9, 8, 7, 8, 9, 9, 8, 7, 5, 3], mlo: [3, 3, 3, 3, 2, 2, 3, 4, 5, 6, 7, 7], urz: [2, 2, 3, 3, 4, 5, 5, 5, 5, 4, 3, 1] } };

  // ---- Rozdział 5: kandydaci, ich tematy i wypowiedzi do sprawdzenia z archiwum ---------------------------------------------------------------------------------------
  const KAND = [['pallas', 'Otto Pallas', 'm', 'Porządek i ławki', 'burmistrz Jarzębina', [4, 0, 2, 0]], ['stromberg', 'Kinga Stromberg', 'k', 'Wyrok w sprawie jutra', 'sędzia w stanie spoczynku', [3, 1, 0, 0]], ['tarnas', 'Ludwik Tarnas', 'm', 'Prosto z tartaku', 'właściciel tartaku', [2, 0, 1, 0]], ['bello', 'Aisha Bello', 'k', 'Najpierw zdrowie', 'chirurżka', [1, 0, 0, 3]], ['halmos', 'Viktor Halmos', 'm', 'Będzie słonecznie', 'prezenter pogody', [1, 2, 0, 0]], ['kwiat', 'Regina Kwiat', 'k', 'Fajrant o czasie', 'związkowczyni', [2, 1, 0, 0]], ['moss', 'Edgar Moss', 'm', 'Szkoda czasu na dyskusje', 'dziedzic trzech cukrowni', [3, 2, 1, 0]]
  ].map(p => ({ id: p[0], im: p[1], naz: p[1].split(' ')[1], pl: p[2], haslo: p[3], kto: p[4], wyg: p[5] }));
  const KTEM = `
3|1|85|{k} mówi dwie godziny bez kartki, sala siedzi|{k} porywa salę|PORWANA SALA!|O czym mówi {k} tak długo?|Po godzinie wyłączono ogrzewanie. Nikt nie zauważył.|Mówi kwadrans, resztę zajmują oklaski z taśmy.
3|-1|60|{k} ma niezapłacone mandaty z siedmiu miast|{k} nie płaci mandatów|PIRAT DROGOWY!|Ile mandatów ma {k}?|Rekord to trzy mandaty na jednym parkingu, w jeden dzień.|Mandaty zapłacono, ale po terminie.
3|1|90|{k} obiecuje pociąg do każdej wsi|{k}: pociąg w każdej wsi|POCIĄG DLA WSI!|Skąd {k} weźmie pociągi?|Program ma mapę. Na mapie jest też wieś, której nie ma.|Obietnica dotyczy autobusu, raz w tygodniu.
4|-1|65|{k} nie umie wymienić trzech miast w okręgu|{k} nie zna okręgu|GDZIE TO JEST?!|Czy {k} zna swój okręg?|Pada nazwa jednego miasta i jednej rzeki. Rzeka jest w innym kraju.|Wymienia pięć, nagranie ucięto.
2|1|85|{k} oddaje pół pensji schronisku dla psów|{k} pomaga psom|PSI ANIOŁ!|Komu pomaga {k}?|Schronisko potwierdza wpłaty. Psy też wyglądają na dobrze poinformowane.|Oddano worek karmy, jeden.
4|-1|45|{k} nie ma dyplomu, którym się chwali|{k} bez dyplomu|DYPLOM WIDMO!|Kto widział ten dyplom?|Uczelnia szuka w archiwum. W archiwum szukają uczelni.|Dyplom jest, wydano go pod nazwiskiem rodowym.
5|-1|40|{k} bierze pieniądze od Grupy Vandrey|{k} na liście płac Vandreya|LEWE PLAKATY!|Kto zapłacił za te plakaty?|Przelew ma tytuł „za plakaty”. Plakatów jest mało, przelew duży.|Vandrey wynajął sztabowi salę, według cennika.
3|1|80|{k} wygrywa debatę w radiu|{k} górą w debacie|NOKAUT W RADIU!|Kto przegrał radiową debatę?|Słuchacze dzwonili do północy. Dwoje z nich spoza sztabu.|Słuchacze ocenili debatę na remis.
3|-1|75|{k} gubi się w liczbach w trzeciej minucie|{k} nie umie liczyć|SIEDEM CZY 700?|Ile to jest siedem procent?|Siedem procent zmieniło się w siedemdziesiąt, potem w siedemset.|Pomylił się prowadzący.
2|1|90|{k} sadzi drzewa i zostaje do końca|{k} z łopatą|ŁOPATA W RUCH!|Co robi {k} po wyjściu kamer?|Kamery odjechały o jedenastej. Drzewa sadzono do trzeciej.|Posadzono jedno drzewo, do zdjęcia.
5|-1|40|{k} spotyka się nocą z deweloperem Brixem|{k} i nocne spotkania z Brixem|NOCNE SPOTKANIE!|O czym {k} rozmawia z Brixem?|Spotkanie trwa dwie godziny i nie ma go w żadnym kalendarzu.|To było wesele wspólnych znajomych.
3|-1|70|{k} jeździ na wiece trzema samochodami|{k}: jeden pasażer, trzy auta|TRZY AUTA NARAZ!|Kto jedzie w trzecim samochodzie?|W trzecim samochodzie jadą plakaty. W drugim nikt.|Dwa auta należą do dziennikarzy.
3|1|80|{k} podaje swój majątek co do guzika|{k} pokazuje majątek|MAJĄTEK NA STOLE!|Co ma {k} w szafie?|Na liście jest nawet wiertarka, z dopiskiem „pożyczona”.|W oświadczeniu pominięto dom letni.`.trim().split('\n').map(w => { const p = w.split('|'); return { waga: +p[0], wal: +p[1], pr: +p[2] / 100, r: p[3], m: p[4], k: p[5], p: p[6], lead: p[7], nap: p[8] }; });
  // [dział, o czym (miejscownik), cytat, wycinek wspólny, wycinki gdy prawda, gdy naciąga, gdy kłamie]
  const CYTATY = [
    ['miasto', 'o mostach', 'W ciągu czterech lat oddano u nas 14 mostów.', 'Przecięto 14 wstęg. Nożyczki są nadal te same.', 'Spis dróg: 14 nowych mostów, wszystkie czynne.', 'Spis dróg: 5 mostów i 9 kładek dla pieszych, razem 14.', 'Spis dróg: 3 mosty. Pozostałych 11 jest w planie na następną kadencję.'],
    ['pieniadze', 'o podatkach', 'Ani razu nie głosowano u nas za podwyżką podatków.', 'Protokoły rady z czterech lat, sześć głosowań o podatkach.', 'Sześć głosowań, sześć razy „przeciw”.', 'Pięć razy „przeciw”, raz nieobecność: podwyżka przeszła jednym głosem.', 'Cztery razy „przeciw”, dwa razy „za”, w tym za podatkiem od psów.'],
    ['zdrowie', 'o szpitalach', 'Kolejki do lekarza skróciły się o połowę.', 'W zeszłym roku na wizytę czekało się 80 dni.', 'W tym roku: 39 dni, we wszystkich przychodniach.', 'W tym roku: 40 dni w jednej przychodni, w pozostałych sześciu 78.', 'W tym roku: 96 dni. Skrócono za to formularz.'],
    ['polityka', 'o majątku', 'Mam jedno mieszkanie i jeden samochód.', 'Wpis w rejestrze z maja, sprawdzony dwa razy.', 'Rejestr: mieszkanie 54 metry, samochód z 2009 roku.', 'Rejestr: mieszkanie i samochód. Dom letni i żaglówka zapisane na małżonka.', 'Rejestr: cztery mieszkania, trzy na tej samej klatce.'],
    ['zdrowie', 'o szkołach', 'Nie zamknięto u nas żadnej szkoły.', 'W powiecie było 21 szkół.', 'Teraz jest 21 szkół i jedna sala więcej.', 'Teraz jest 21 szyldów. Cztery szkoły połączono i uczą się w jednym budynku.', 'Teraz jest 18 szkół. W jednej z zamkniętych otwarto muzeum szkolnictwa.'],
    ['pieniadze', 'o pracy', 'Bezrobocie spadło u nas do sześciu procent.', 'Cztery lata temu wynosiło 11 procent.', 'Urząd pracy: 6 procent, dane z zeszłego miesiąca.', 'Urząd pracy: 6 procent w lipcu, w sezonie. Średnia roczna: 10.', 'Urząd pracy: 12 procent. Sześć było na plakacie.'],
    ['wypadki', 'o bezpieczeństwie', 'Liczba włamań spadła o jedną trzecią.', 'Dwa lata temu policja zapisała 300 włamań.', 'W zeszłym roku policja zapisała 199 włamań.', 'Zapisano 200 włamań i 98 „zaginięć mienia z zamkniętych lokali”.', 'W zeszłym roku policja zapisała 340 włamań, w tym jedno na komisariat.'],
    ['kultura', 'o wykształceniu', 'Mam dyplom prawa z wyróżnieniem.', 'Uczelnia potwierdza przyjęcie na studia w 1994 roku.', 'Dyplom nr 4418, prawo, ocena celująca z wyróżnieniem.', 'Dyplom nr 4418, prawo, ocena dostateczna. Wyróżnienie było za śpiew w chórze.', 'Skreślenie z listy studentów po drugim semestrze.'],
    ['sport', 'o stadionie', 'Stadion powstał bez jednej korony z budżetu.', 'Stadion kosztował 8 milionów.', 'Faktury: 8 milionów od sponsorów i kibiców.', 'Faktury: 8 milionów od sponsorów. Drogę i parking za 5 milionów opłacił budżet.', 'Faktury: 6 milionów z budżetu, 2 od sponsorów.'],
    ['miasto', 'o mieszkaniach', 'Oddano u nas tysiąc nowych mieszkań.', 'Rejestr budowlany z czterech lat.', 'Rejestr: 1012 kluczy przekazanych lokatorom.', 'Rejestr: 1000 pozwoleń na budowę, 410 gotowych mieszkań.', 'Rejestr: 87 mieszkań i 900 miejsc garażowych.'],
    ['pieniadze', 'o długach', 'Zostawiam kasę bez długów.', 'Na początku kadencji dług wynosił 4 miliony.', 'Bilans na koniec czerwca: dług 0, w kasie 300 tysięcy.', 'Bilans: dług 0. Spółka miejska założona w maju ma dług 4 miliony.', 'Bilans: dług 7 milionów, termin spłaty dzień po wyborach.'],
    ['polityka', 'o wojsku', 'Służba w marynarce trwała u mnie pięć lat.', 'Archiwum wojskowe potwierdza nazwisko i rocznik.', 'Karta służby: pięć lat, okręt patrolowy, dwa odznaczenia.', 'Karta służby: pięć lat w kantynie portowej. Okręt widać z okna.', 'Karta służby: zwolnienie po trzech tygodniach, choroba morska.'],
    ['wypadki', 'o powodzi', 'Podczas powodzi to były cztery noce na wale, z ludźmi.', 'Powódź trwała cztery doby, zdjęć jest dużo.', 'Dziennik straży: obecność na wale przez cztery noce, wpisana godzina po godzinie.', 'Dziennik straży: jedna noc na wale, trzy w hotelu przy wale.', 'Paragon z tych dni: hotel nad morzem, pokój z widokiem na wodę.'],
    ['kultura', 'o bibliotekach', 'Biblioteki kupują u nas dwa razy więcej książek.', 'Cztery lata temu kupowano 2000 książek rocznie.', 'Zakupy w tym roku: 4100 książek.', 'Zakupy: 4000 sztuk, z czego 2100 to egzemplarze tej samej biografii.', 'Zakupy: 700 książek i ekspres do kawy.'],
    ['zdrowie', 'o karetkach', 'Karetka dojeżdża u nas w osiem minut.', 'Norma to 15 minut.', 'Pogotowie: średnio 8 minut, pomiar z całego roku.', 'Pogotowie: 8 minut w centrum, 31 na wsiach.', 'Pogotowie: średnio 22 minuty. Osiem minut trwa rozmowa z dyspozytorem.'],
    ['miasto', 'o drzewach', 'Posadzono u nas dziesięć tysięcy drzew.', 'Zieleń miejska prowadzi spis każdej sadzonki.', 'Spis: 10 040 drzew, przyjęło się 9100.', 'Spis: 10 000 sadzonek, z czego 9500 to żywopłot.', 'Spis: 640 drzew posadzono, 2100 wycięto.']
  ];
  const OKREGI = [['Stolica Śródmieście', 90], ['Stolica Przedmieścia', 110], ['Jarzębin i powiat', 60], ['Wybrzeże', 80], ['Zagłębie', 95], ['Pogórze', 45], ['Równina', 70], ['Pogranicze', 40]];

  // ---- Rozdział 6: nagrania. Cechy obrazu: klucz: [nazwa, wartości, skąd wiadomo, jak powinno być] ---------------------------------------------------------------------
  const CECHOBR = {
    zegar: ['Zegar na wieży', 0, 'czas'], cien: ['Kierunek cienia', ['lewo', 'prawo'], 'czas'], drzewo: ['Drzewo', ['zielone', 'żółte', 'bez liści'], 'czas'], pogoda: ['Pogoda', ['słońce', 'deszcz', 'śnieg'], 'czas'],
    flaga: ['Flaga', [[0, 1, 2], [2, 1, 0], [1, 0, 2]], 'miejsce'], tram: ['Numer tramwaju', [3, 6, 8, 9], 'miejsce'], szyld: ['Szyld', 0, 'miejsce'], okna: ['Okna wieży', [2, 3, 4], 'miejsce'],
    pieprz: ['Pieprzyk', ['lewy', 'prawy'], 'osoba'], okul: ['Okulary', [0, 1, 2], 'osoba'], krawat: ['Krawat', ['paski', 'kropki', 'gładki'], 'osoba'], wpinka: ['Wpinka', ['lewa', 'prawa'], 'osoba'], obr: ['Obrączka', ['tak', 'nie'], 'osoba'], palce: ['Palce', [5, 6], 'natura']
  };
  const SZYLDY = [['PIEKARNIA', 'PIEKARNA'], ['APTEKA', 'APTEKKA'], ['KWIATY', 'KWAITY'], ['OPTYK', 'OPTIK'], ['BUFET', 'BUFFET']];
  const PRACOWNIE = [['fata', 'Atelier Fata Morgana', ['pieprz', 'wpinka'], 'Twarze kopiują z lustra. Nikt tam nie odróżnia lewej strony od prawej.'], ['zenit', 'Studio Zenit', ['zegar', 'cien'], 'Pracują w piwnicy bez okien. Godzinę podają na wyczucie.'], ['klon', 'Zakład Klon i Wspólnicy', ['palce', 'okna'], 'Rysownik nigdy nie nauczył się liczyć. Dostaje premię od sztuki.'], ['orbis', 'Biuro Graficzne Kontur', ['flaga', 'szyld'], 'Sprowadzają grafików z daleka. Napisy i barwy znają ze słyszenia.'], ['jesien', 'Pracownia Cztery Pory', ['drzewo', 'pogoda'], 'Mają jedno tło na cały rok i bardzo je lubią.']
  ].map(p => ({ id: p[0], n: p[1], znaki: p[2], op: p[3] }));
  const NAGR = [   // [dział, waga, komu szkodzi, tytuły r/m/k/p, zajawka]; {k} osoba
    ['polityka', 4, 'rzad', '{k} bierze kopertę na oczach przechodniów', '{k} i gruba koperta', 'KOPERTA!', 'Co jest w kopercie?', 'Koperta jest gruba. Uśmiech też.'], ['wypadki', 4, null, '{k} ucieka z miejsca wypadku', '{k} odjeżdża z miejsca wypadku', 'UCIECZKA!', 'Kto prowadził ten samochód?', 'Na nagraniu widać zderzak, buty i pośpiech.'],
    ['pieniadze', 4, 'bank', '{k} zapowiada zamknięcie banków na tydzień', 'Banki staną na tydzień?', 'BIEGNIJ DO BANKU!', 'Czy banki się zamkną?', 'Pod bankomatami są już kolejki. Bankomaty są już puste.'], ['zdrowie', 4, 'szpital', '{k} mówi, że szczepionki to woda z cukrem', '{k} o szczepionkach', 'CUKIER W IGLE!', 'Co jest w szczepionkach?', 'Przychodnie odbierają telefony od rana.'],
    ['sport', 3, 'klub', '{k} zakłada się o wynik własnego meczu', '{k} obstawia mecze', 'OBSTAWIONE!', 'Kto obstawia mecze?', 'Kwota zakładu pada dwa razy, za każdym razem inna.'], ['kultura', 3, null, '{k} niszczy obraz w galerii', '{k} niszczy obraz', 'NOŻEM W SZTUKĘ!', 'Kto pociął obraz?', 'Galeria nie wie jeszcze, czy to zniszczenie, czy wystawa.'],
    ['polityka', 5, 'rzad', '{k} mówi: „wyników nie musicie liczyć”', '{k} o liczeniu głosów', 'NIE LICZCIE!', 'Czy ktoś liczył głosy?', 'Zdanie trwa cztery sekundy. Kraj słucha go od rana.'], ['pieniadze', 3, 'vandrey', '{k} sprzedaje udziały przy fontannie', 'Transakcja przy fontannie', 'WYPRZEDAŻ!', 'Kto kupuje przy fontannie?', 'Teczka zmienia właściciela, fontanna szumi.'],
    ['miasto', 3, 'ratusz', '{k} każe wyburzyć targ przed świtem', 'Targ do wyburzenia', 'BURZĄ TARG!', 'Czy targ przetrwa noc?', 'Kupcy nocują na straganach. Na wszelki wypadek z towarem.'], ['zdrowie', 3, 'kosz', '{k} przyznaje: w kiełbasie nie ma mięsa', 'Kiełbasa bez mięsa', 'CO JEMY?!', 'Co jest w kiełbasie?', 'Nagranie obejrzało więcej osób, niż jada kiełbasę.'],
    ['wypadki', 4, 'kolej', '{k} przestawia zwrotnicę i odchodzi', 'Zwrotnica i {k}', 'ZWROTNICA!', 'Kto ruszał zwrotnicę?', 'Pociąg stanął dwa metry od peronu, na trawniku.'], ['kultura', 3, null, '{k} śpiewa cudzą piosenkę jako własną', '{k} i cudza piosenka', 'UKRADZIONA NUTA', 'Czyja to piosenka?', 'Autor rozpoznał melodię, słowa i swój kaszel.']
  ].map(p => ({ dz: p[0], waga: p[1], szk: p[2], r: p[3], m: p[4], k: p[5], p: p[6], lead: p[7] }));

  // ---- Rozdział 7: akcjonariusze Kuriera: id | kto | procent | obietnica | opis obietnicy | opis osoby -----------------------------------------------------------------
  const AKCJ = [['wdowa', 'Eugenia Brandl', 21, 'portret', 'Portret założyciela (2 × 2) w każdym Kurierze', 'Wdowa po założycielu. Trzyma akcje w puszce po herbatnikach.', [3, 1, 0, 0]], ['fundusz', 'Fundusz Meridian', 17, null, '', 'Dwóch panów w tym samym garniturze. Rozmawiają tylko o cenie.', [1, 2, 0, 0]], ['felieton', 'Ksawery Pióro', 8, 'felieton', 'Jego felieton (3 × 2) nad zgięciem w każdym Kurierze', 'Felietonista. Od 1988 roku pisze ten sam felieton.', [4, 2, 1, 0]], ['browar', 'Joost Maartens', 14, 'piwo', 'Darmowa reklama browaru (4 × 1) w każdym Kurierze', 'Piwowar. Płaci gotówką i pachnie słodem.', [2, 0, 2, 0]], ['klub', 'Ryszard Kania', 11, 'sport', 'Co najmniej 6 pól sportu w każdym Kurierze', 'Prezes KS Grom. Wynik zawsze tłumaczy pogodą.', [0, 0, 1, 0]], ['bank', 'Teodor Sikora', 16, 'cisza', 'Nic, co szkodzi Bankowi Rolnemu, w żadnej z gazet', 'Dyrektor banku. Lubi, kiedy jest cicho.', [3, 2, 0, 0]], ['drukarz', 'Amadou Ba', 13, 'druk', 'Nikt z drukarni nie traci pracy: 25% wyższe koszty stałe', 'Szef drukarni. Trzydzieści lat, dziewięć palców.', [1, 0, 1, 3]]
  ].map(p => ({ id: p[0], im: p[1], proc: p[2], ob: p[3], obt: p[4], op: p[5], wyg: p[6] }));

  // ============================================================================ ZASADY: temat, makieta, druk ==============================================
  const los = KG.los, rzut = KG.rzut, wybierz = KG.wybierz, tasuj = KG.tasuj, ogr = KG.ogr, zaokr = KG.zaokr, sr = l => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
  const ok = (x = {}) => Object.assign({ ok: true }, x), zle = blad => ({ ok: false, blad }), sk = k => L.skala[k.nr] || 1, idn = (g, p) => p + (++g.nid);
  const egz = n => `${KG.liczba(n)} ${KG.odmiana(n, 'egzemplarz', 'egzemplarze', 'egzemplarzy')}`, pol = n => `${n} ${KG.odmiana(n, 'pole', 'pola', 'pól')}`;
  const plec = (p, m, z) => (p.pl === 'k' ? z : m);
  function wypelnij(k, T, st = {}) {                                                  // podstawia ulice, wsie, liczby i osoby; w jednym temacie zawsze te same
    const w = wybierz(k, WSIE), S = Object.assign({ ul: wybierz(k, ULICE), ws: w[0], ws_d: w[1], o: wybierz(k, OSM), o_k: wybierz(k, OSK) }, st); let n = null;
    return t => t.replace(/\{n:(\d+)-(\d+)\}/g, (_, a, b) => { if (n === null) n = +b - +a >= 40 ? Math.round(rzut(k, +a, +b) / 10) * 10 : rzut(k, +a, +b); return n; }).replace(/\{UL\}/g, S.ul.toUpperCase()).replace(/\{WS\}/g, S.ws.toUpperCase()).replace(/\{(\w+)\}/g, (_, q) => (S[q] === undefined ? '' : S[q]));
  }
  // ---- Nowy temat ---------------------------------------------------------------------------------------------------------------------------------------------------
  function nowyTemat(k, T, o = {}) {
    const g = k.g, f = wypelnij(k, T, o.st), zr = o.zr || wybierzZr(k), Z = g.zr[zr], r = o.praw !== undefined ? o.praw : k.nr === 1 ? 1 : Z ? Z.r : 0.9;
    const t = { id: idn(g, 't'), wz: T.id || null, dz: T.dz, waga: ogr(T.waga + (o.plus || 0), 1, 5), zn: T.zn || [], szk: T.szk || null, tyt: { r: f(T.r), m: f(T.m), k: f(T.k), p: f(T.p) }, lead: f(T.lead), nap: f(T.nap || ''), nast: T.nast || null,
      od: g.dz, zmp: g.zm, sw: o.sw || 3, tekst: o.tekst || 0, foto: 0, zr, zrn: o.zrn || null, spr: 0, rv: null, rd: 0, rwid: 0, wyszlo: 0, aut: {} };
    t.praw = los(k) < r ? 1 : 0; t.pew = o.pew !== undefined ? o.pew : k.nr === 1 ? 1 : Z && Z.r !== undefined ? zaokr((Z.tr + 1) / (Z.tr + Z.fa + 2), 2) : 0.9; if (o.pch) t.pch = o.pch; if (o.kan) { t.kan = o.kan; t.wal = o.wal || 0; }
    if (!o.nasz && g.ryw.length) for (const q of g.ryw) if (!t.rv && los(k) < RYWALE[q].szyb * 0.55 && (t.praw || los(k) >= RYWALE[q].sito)) { t.rv = q; t.rd = g.dz + (los(k) < RYWALE[q].szyb ? 0 : 1); t.rwid = los(k) < 0.65 ? 1 : 0; }
    g.tem.push(t); return t;
  }
  function wybierzZr(k) { const g = k.g; if (k.nr === 1) return wybierz(k, ['fryzjer', 'listonosz', 'portier', 'ciotka', 'barman']); return los(k) < 0.12 ? 'agencja' : wybierz(k, Object.keys(g.zr).filter(z => g.zr[z].r !== undefined && z !== 'agencja' && z !== 'redakcja')); }
  function wzor(k, zas, dz) {                                                       // najrzadziej używany pasujący temat
    const g = k.g, l = TEMATY.filter(t => zas.includes(t.zas) && (!dz || dz.includes(t.dz))), m = Math.min(...l.map(t => g.uz[t.id] || 0)), w = l.filter(t => (g.uz[t.id] || 0) === m), t = wybierz(k, w); g.uz[t.id] = m + 1; return t;
  }
  const zasieg = k => (k.nr <= 3 ? ['L'] : k.nr === 7 ? ['K', 'K', 'L'] : ['K']);
  const losZas = k => { const z = wybierz(k, zasieg(k)); return k.nr > 4 && los(k) < 0.3 ? ['L'] : [z]; };
  function doplyw(k) {                                                                // tematy, które przychodzą na początku zmiany g.zm
    const g = k.g, n = (L.tematy[k.nr][g.zm] || 0) + (g.zm === 0 && g.dz === 1 ? 1 : 0), H = HAK[k.nr];
    for (let i = 0; i < n; i++) nowyTemat(k, wzor(k, losZas(k)), H.temat ? H.temat(k) : { plus: g.zm >= g.zmian - 1 ? 1 : 0 });
    if (g.zm === 0) { for (const d of g.ciag.filter(d => d.dz <= g.dz)) { const t = nowyTemat(k, TEM[d.id], Object.assign({ zr: 'redakcja', praw: 0.95, pew: k.nr === 1 ? 1 : 0.88, nasz: 1 }, H.temat ? H.temat(k) : {})); t.ciag = 1; } g.ciag = g.ciag.filter(d => d.dz > g.dz); if (g.lud.some(p => p.cecha === 'bar')) nowyTemat(k, wzor(k, losZas(k), ['miasto', 'wypadki']), Object.assign({ zr: 'barman' }, H.temat ? H.temat(k) : {})); }
    if (H.doplyw) H.doplyw(k);
    if (k.nr > 1 && k.nr !== 5) for (const t of g.tem) if (!t.prosb && t.szk && t.waga >= 2 && t.od === g.dz && t.zmp === g.zm && g.not.length < 2 && los(k) < 0.3) { t.prosb = 1; g.not.push({ id: idn(g, 'n'), kto: t.szk, tem: t.id, kw: Math.round((60 + 45 * t.waga) * sk(k) / 5) * 5, tyt: t.tyt.m, st: 0 }); }
  }
  function reklamy(k) {
    const g = k.g, l = tasuj(k, REKLAMY.filter(r => !r.wpl || g.wpl[r.wpl].zly < 3)), n = k.nr === 1 ? 2 : k.nr === 7 ? 5 : 3; g.rek = [];
    for (const r of l.slice(0, n)) g.rek.push({ id: idn(g, 'r'), i: r.i, w: r.w, h: r.h, kw: Math.round(r.w * r.h * L.zaPole * r.x * (0.85 + los(k) * 0.35) * sk(k) / 5) * 5 });
    g.zap = tasuj(k, ZAP.map((_, i) => i)).slice(0, k.nr === 7 ? 4 : 3).map(i => ({ id: idn(g, 'z'), i }));
  }

  // ---- Makieta ------------------------------------------------------------------------------------------------------------------------------------------------------------
  const rzecz = (g, id) => (id[0] === 't' ? g.tem : id[0] === 'r' ? g.rek : id[0] === 'z' ? g.zap : id[0] === 's' ? g.spr : g.obo).find(x => x.id === id);
  const idealne = t => 2 + 2 * t.waga + (t.spec === 'sledztwo' ? 4 : 0);
  const maxPol = t => (t.tekst ? t.tekst + (t.foto ? L.polZdjecia : 0) : 0);
  const pojemnosc = (w, h) => w * 9 * Math.min(h, 3), miesci = (tyt, w, h) => tyt.length <= pojemnosc(w, h);
  function formaty(g, id) {                                                           // dozwolone wymiary [szer, wys]
    const x = rzecz(g, id); if (!x) return []; if (id[0] === 'r') return [[x.w, x.h]]; if (id[0] === 'z') return ZAP[x.i][1]; if (id[0] === 's') return [[2, 1], [3, 2], [2, 3]]; if (id[0] === 'o') return [[x.w, x.h]];
    const m = maxPol(x), l = []; for (let w = 2; w <= KOL; w++) for (let h = 1; h <= 6; h++) if (w * h <= m && w * h >= (x.min || 2) && h <= w * 3) l.push([w, h]); return l;
  }
  const nachodzi = (a, b) => a.s === b.s && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const styka = (a, b) => ((a.x + a.w === b.x || b.x + b.w === a.x) && a.y < b.y + b.h && b.y < a.y + a.h) || ((a.y + a.h === b.y || b.y + b.h === a.y) && a.x < b.x + b.w && b.x < a.x + a.w);
  const naStronie = (g, id, s) => g.str.find(p => p.id === id && (!s || p.s === s));
  const wolne = (g, p) => p.x >= 0 && p.y >= 0 && p.x + p.w <= KOL && p.y + p.h <= RZ && !g.str.some(q => !(q.id === p.id && q.s === p.s) && nachodzi(p, q));
  function miejsce(g, id, s, w, h) { for (let y = 0; y <= RZ - h; y++) for (let x = 0; x <= KOL - w; x++) if (wolne(g, { id, s, x, y, w, h })) return { x, y }; return null; }
  function poloz(k, id, { s = 'a', x, y, w, h, ton }) {
    const g = k.g, it = rzecz(g, id), stary = naStronie(g, id, s); if (g.faza !== 'dzien') return zle('Numer jest już w druku.'); if (!it) return zle('Tego tematu już nie ma.'); if (!g.strony.includes(s)) return zle('Nie ma takiej strony.');
    if (!formaty(g, id).some(f => f[0] === w && f[1] === h)) return zle(id[0] === 't' && !it.tekst ? 'Tekst nie jest jeszcze napisany.' : 'Za mało tekstu na taki format.');
    if (x === undefined) { const m = miejsce(g, id, s, w, h); if (!m) return zle('Nie ma wolnego miejsca na taki format.'); x = m.x; y = m.y; }
    const p = { id, s, x, y, w, h, ton: null }; if (!wolne(g, p)) return zle('To pole jest zajęte.');
    if (id[0] === 't') { p.ton = ton || (stary && stary.ton) || 'r'; if (!miesci(it.tyt[p.ton], w, h)) { const inny = ['m', 'p', 'k', 'r'].find(q => miesci(it.tyt[q], w, h)); if (ton || !inny) return zle('Tytuł nie mieści się w tym formacie.'); p.ton = inny; } }
    if (id[0] === 'o' && it.s !== s) return zle('To należy do drugiej gazety.');
    if (stary) Object.assign(stary, p); else g.str.push(p); return ok({ p });
  }
  function ton(k, id, s, t) { const g = k.g, p = naStronie(g, id, s), it = rzecz(g, id); if (!p || !it || !it.tyt || !TONY[t]) return zle('Nie ma takiego tekstu na stronie.'); if (!miesci(it.tyt[t], p.w, p.h)) return zle('Tytuł nie mieści się w tym formacie.'); p.ton = t; return ok(); }
  function zdejmij(k, id, s = 'a') { const g = k.g, n = g.str.length; g.str = g.str.filter(p => !(p.id === id && p.s === s)); return g.str.length < n ? ok() : zle('Tego nie ma na stronie.'); }
  const swieze = (g, t) => (t.spec ? 1 : L.swiez[ogr(g.dz - t.od, 0, 3)]);

  // Ocena strony z tego, co wie redakcja. druk = true dolicza to, co wydrukowali rywale.
  function ocena(k, s = 'a', druk = false) {
    const g = k.g, P = g.str.filter(p => p.s === s), T = [], uw = [], A = {}; let zaj = 0, mn = 1, kasaR = 0; const C = g.cz[s], gr = Object.keys(C); for (const q of gr) A[q] = 0;
    let czol = null; for (const p of P) { zaj += p.w * p.h; if (p.id[0] === 't') { const t = rzecz(g, p.id); T.push([p, t]); if (p.y === 0 && p.w * p.h >= 8 && (!czol || p.w * p.h > czol.w * czol.h)) czol = p; } }
    const zn = {}, tresc = p => zn[p.id] || (zn[p.id] = p.id[0] === 't' ? (rzecz(g, p.id).zn.concat([rzecz(g, p.id).dz])) : []);
    for (const [p, t] of T) {
      const pw = p.w * p.h; let poz = 0; for (let y = p.y; y < p.y + p.h; y++) poz += L.rzad[y]; poz /= p.h;
      let v = t.waga * swieze(g, t) * Math.pow(Math.min(1, pw / idealne(t)), 0.75) * poz * (t.foto ? L.zdjecie : 1) * (t.wyszlo ? L.spozniony : 1) * (t.wzm || 1);
      if (p === czol && g.czolDz[s] !== t.dz) v *= L.czolowka; if (druk && t.rv && t.rd === g.dz) v *= L.wspolny; if (T.some(([q, u]) => q !== p && u.dz === t.dz && styka(p, q))) v *= L.kolumna;
      if (g.strony.length > 1 && g.str.some(q => q.id === p.id && q.s !== s)) v *= 0.6; if (Object.keys(t.aut).some(a => OSOBA[a].cecha === 'gwiazda')) v *= 1.15;
      for (const q of gr) { const X = GRUPY[q]; A[q] += v * X.z[t.dz] * (X.t[p.ton] + (s === 'b' ? { r: -0.12, m: 0.03, k: 0.15, p: 0 }[p.ton] : 0)); }
    }
    for (const p of P) if (p.id[0] === 'z') { const z = ZAP[rzecz(g, p.id).i]; for (const q of gr) A[q] += 0.55 * GRUPY[q].z[z[2]]; } else if (p.id[0] === 'o' && rzecz(g, p.id).typ === 'felieton') for (const q of gr) A[q] += 0.8;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; let gryz = 0;
      if (p.id[0] === 'r') { const r = rzecz(g, p.id), R = REKLAMY[r.i]; for (const q of P) if (q.id[0] === 't' && styka(p, q)) { const w = tresc(q).find(x => R.zle.includes(x)); if (w) { gryz = 1; uw.push({ typ: 'zgrzyt', t: `Reklama „${R.n}” stoi obok złego tematu: nie zapłacą`, ids: [p.id, q.id] }); break; } } if (!gryz) kasaR += r.kw; }
      if (p.id[0] === 't') for (let j = i + 1; j < P.length; j++) { const q = P[j]; if (q.id[0] !== 't') continue; if (p.y === q.y && p.h === q.h && styka(p, q)) { mn -= L.zderzenie; uw.push({ typ: 'zderzenie', t: 'Dwa równe tytuły obok siebie zlewają się w jeden', ids: [p.id, q.id] }); }
        if (styka(p, q)) { const a = tresc(p), b = tresc(q); if ((a.includes('smierc') && b.includes('smiech')) || (a.includes('smiech') && b.includes('smierc'))) { mn -= L.zgrzyt; uw.push({ typ: 'zgrzyt', t: 'Żart obok tragedii', ids: [p.id, q.id] }); } } }
    }
    const dziury = KOL * RZ - zaj; mn -= dziury * L.dziura; if (!czol) { mn *= L.bezCzolowki; uw.push({ typ: 'czol', t: 'Brak czołówki: tekst od 8 pól w pierwszym rzędzie', ids: [] }); } else if (g.czolDz[s] === rzecz(g, czol.id).dz) uw.push({ typ: 'czol', t: `Czołówka znowu z działu ${DZIALY[g.czolDz[s]]}: bez premii`, ids: [czol.id] });
    if (dziury) uw.push({ typ: 'dziura', t: `Puste miejsce: ${pol(dziury)}`, ids: [] }); const H = HAK[k.nr]; if (H.uwagi) H.uwagi(k, s, P, uw);
    const pr = {}, ud = {}; let popyt = 0; for (const q of gr) { const c = C[q]; ud[q] = (1 - Math.exp(-A[q] * Math.max(0.3, mn) / L.krzywa)) * (0.35 + 0.65 * Math.min(1.25, c.zau / 65)); pr[q] = c.n * (0.45 * c.naw + 0.55 * ud[q]); popyt += pr[q]; }
    return { A, ud, pr, popyt, uw, dziury, czol: czol && czol.id, rekl: kasaR, mn };
  }
  const koszty = k => Math.round((L.pensja * k.g.lud.length + L.stale * (k.g.obDruk ? 1.25 : 1)) * Math.pow(sk(k), 0.9));
  const nakladZ = (k, s = 'a') => Math.round(ocena(k, s).popyt * (1 + 0.1 * k.g.nakl) / 10) * 10;
  function naklad(k, o) { const g = k.g; if (g.faza !== 'dzien') return zle('Numer jest już w druku.'); g.nakl = ogr(g.nakl + o, -3, 3); return ok(); }

  // ---- Praca redakcji -----------------------------------------------------------------------------------------------------------------------------------------------------
  const trafnosc = (k, p, t) => ogr((p.cecha === 'arkusz' && t.dz === 'pieniadze' ? 0.97 : p.cecha === 'ratusz' && t.dz === 'polityka' ? 0.95 : p.nos) + (k.wybor === 'zwierciadlo' ? 0.05 : 0), 0.5, 0.97);
  const zPara = (g, p, t) => g.lud.some(q => q !== p && q.zad && q.zad.typ === 'pisz' && q.zad.t === t.id);
  function polaZa(k, p, t) { const g = k.g, para = zPara(g, p, t); return Math.max(1, p.tempo + (p.dz.includes(t.dz) ? 1 : 0) + (p.cecha === 'szybki' && t.od === g.dz && t.zmp === g.zm ? 2 : 0) + (p.cecha === 'nocny' ? (g.zm === 0 ? -2 : g.zm === g.zmian - 1 ? 3 : 0) : 0) + (p.cecha === 'samotnik' ? (para ? -1 : 1) : 0) + (g.lud.some(q => q !== p && q.cecha === 'mentor' && q.zad && q.zad.typ === 'pisz' && q.zad.t === t.id) ? 1 : 0) + (k.wybor === 'goniec' && g.zm === g.zmian - 1 ? 1 : 0)); }
  function mozeZlec(k, pid, typ, tid) {
    const g = k.g, p = g.lud.find(q => q.id === pid), t = tid && g.tem.find(x => x.id === tid); if (g.faza !== 'dzien') return 'Numer jest już w druku.'; if (g.zm >= g.zmian) return 'Jest 23:00. Redakcja już nie pisze.'; if (!p) return 'Tej osoby nie ma w redakcji.';
    if (typ === 'teren') return ''; if (typ === 'trop' || typ === 'podpis') return HAK[k.nr].mozeTrop ? HAK[k.nr].mozeTrop(k, typ, tid) : 'Nie ma śledztwa.'; if (!t) return 'Tego tematu już nie ma.';
    if (typ === 'pisz') return t.wyp && !t.wyp.werd && t.tekst >= 4 ? 'Bez werdyktu to tylko cytat: 4 pola.' : t.tekst >= L.maxTekst ? 'Ten tekst jest już najdłuższy, jaki się da.' : t.spec ? 'Tekst śledczy jest gotowy.' : ''; if (typ === 'foto') return t.foto ? 'Zdjęcie już jest.' : t.wyp ? 'Do cytatu nie ma zdjęcia.' : '';
    if (typ === 'sprawdz') return k.nr === 1 ? 'W tym rozdziale wszystkie tematy są pewne.' : t.wyp || t.nag ? 'Tego nie da się sprawdzić telefonem.' : t.pew >= 0.97 || t.pew <= 0.03 ? 'Nie ma już czego sprawdzać.' : ''; if (typ === 'arch') return !t.wyp ? 'To nie jest wypowiedź.' : t.wyp.arch ? 'Wycinki już są na biurku.' : ''; return 'Nie ma takiego zadania.';
  }
  function zlec(k, pid, typ, tid) { const p = k.g.lud.find(q => q.id === pid); if (typ === null) { if (p) p.zad = null; return ok(); } const b = mozeZlec(k, pid, typ, tid); if (b) return zle(b); p.zad = { typ, t: tid || null }; return ok(); }
  const zrodlo = (g, t, traf) => { const Z = g.zr[t.zr]; if (Z && !t.licz) { t.licz = 1; if (traf) Z.tr++; else Z.fa++; } };
  function obal(k, t) {                                                               // plotka obalona: temat zamienia się w „sprawdziliśmy”
    const g = k.g, R = t.wyszlo ? RYWALE[t.wyszlo] : null; t.obal = 1; t.praw = 1; t.pew = 0.97; t.waga = ogr(R ? t.waga + 1 : t.waga - 1, 1, 5); t.zn = t.zn.filter(z => z !== 'smierc'); t.nast = null; t.szk = null; if (R) { t.wyszlo = 0; t.od = g.dz; }
    t.stary = t.tyt.m; t.tyt = R ? { r: `${R.n} się myli. Sprawdziliśmy u źródła`, m: `${R.n.split(' ')[0]} wydrukował bzdurę`, k: 'BZDURA!', p: 'Skąd rywal wziął tę historię?' } : t.nag ? { r: 'To nagranie jest fałszywe. Pokazujemy błędy', m: 'Fałszywe nagranie krąży po kraju', k: 'PODRÓBKA!', p: 'Kto zrobił to nagranie?' } : { r: 'Całe miasto o tym mówi, a to się nie wydarzyło', m: 'Plotka tygodnia obalona', k: 'TO NIEPRAWDA!', p: 'Kto wymyślił tę plotkę?' };
    t.lead = (t.nag ? '' : 'Jak było naprawdę: ') + (t.nap || t.lead); t.rv = null;
  }
  function dalej(k) {                                                                  // jedna zmiana: wszyscy robią, co zlecono, potem przychodzą nowe tematy
    const g = k.g; if (g.faza !== 'dzien') return zle('Numer jest już w druku.'); if (g.zm >= g.zmian) return zle('Jest 23:00.'); const w = [];
    const prac = g.lud.filter(p => p.zad).sort((a, b) => (a.zad.typ === 'sprawdz' ? 0 : 1) - (b.zad.typ === 'sprawdz' ? 0 : 1));
    for (const p of prac) {
      const z = p.zad, t = z.t && g.tem.find(x => x.id === z.t), im = p.im.split(' ')[0]; let zost = false;
      if (z.typ === 'teren') { const n = nowyTemat(k, wzor(k, losZas(k), p.dz), Object.assign({ zr: 'redakcja', praw: k.nr === 1 ? 1 : 0.88, pew: k.nr === 1 ? 1 : 0.85, nasz: 1 }, HAK[k.nr].temat ? HAK[k.nr].temat(k, 1) : {})); w.push({ kto: p.id, t: `${im}: nowy temat „${n.tyt.m}”`, tem: n.id, d: 1 }); }
      else if (z.typ === 'trop' || z.typ === 'podpis') { w.push(HAK[k.nr].trop(k, p, z)); zost = z.typ === 'trop' && g.r.tr[z.t].st !== 2; }
      else if (!t) { /* temat zniknął */ }
      else if (z.typ === 'pisz') { const n = Math.min(polaZa(k, p, t), (t.wyp && !t.wyp.werd ? 4 : L.maxTekst) - t.tekst); if (n > 0) { t.tekst += n; t.aut[p.id] = (t.aut[p.id] || 0) + n; } if (p.cecha === 'aparat' && !t.foto && !t.wyp) t.foto = 1; zost = t.tekst < idealne(t) && !(t.wyp && !t.wyp.werd); w.push({ kto: p.id, t: `${im}: +${pol(n)} tekstu, „${t.tyt.m}”`, tem: t.id, n }); }
      else if (z.typ === 'foto') { t.foto = 1; w.push({ kto: p.id, t: `${im}: zdjęcie do „${t.tyt.m}”`, tem: t.id }); }
      else if (z.typ === 'arch') { t.wyp.arch = 1; w.push({ kto: p.id, t: `${im}: wycinki z archiwum ${t.kanN ? '– ' + t.kanN : ''}`, tem: t.id, d: 1 }); }
      else if (z.typ === 'sprawdz' && !t.obal) {
        const a = trafnosc(k, p, t), tak = los(k) < a ? !!t.praw : !t.praw, stare = t.pew; t.pew = zaokr(ogr(tak ? t.pew * a / (t.pew * a + (1 - t.pew) * (1 - a)) : t.pew * (1 - a) / (t.pew * (1 - a) + (1 - t.pew) * a), 0.02, 0.98), 2); t.spr++; if (p.cecha === 'dociekliwa' && t.tekst < L.maxTekst) { t.tekst += 2; t.aut[p.id] = (t.aut[p.id] || 0) + 2; } t.rwid = 1;
        w.push({ kto: p.id, t: `${im}: ${tak ? 'potwierdza' : 'podważa'} „${t.tyt.m}”, ${Math.round(stare * 100)}% → ${Math.round(t.pew * 100)}%`, tem: t.id, d: tak ? 1 : -1 });
        if (t.pew <= 0.12) { if (!t.praw) { zrodlo(g, t, 0); obal(k, t); w.push({ kto: p.id, t: 'Plotka obalona. Można to wydrukować', tem: t.id, d: 1 }); for (const q of g.str.filter(q => q.id === t.id)) if (!miesci(t.tyt[q.ton], q.w, q.h)) q.ton = 'k'; } else t.pew = 0.08; } else if (t.pew >= 0.95) zrodlo(g, t, t.praw);
        zost = !t.obal && t.pew > 0.15 && t.pew < 0.88;
      }
      if (!zost) p.zad = null;
    }
    g.zm++; g.dzien = w; if (g.zm < g.zmian) doplyw(k); else if (k.nr >= 2 && los(k) < 0.4) { const t = nowyTemat(k, wzor(k, losZas(k)), Object.assign({ zr: 'agencja', nasz: 1, plus: 1, tekst: 8 }, HAK[k.nr].temat ? HAK[k.nr].temat(k, 1) : {})); t.noc = 1; g.dzien.push({ t: `23:00, dalekopis: „${t.tyt.m}”, tekst gotowy`, tem: t.id, d: 1 }); }
    if (HAK[k.nr].poZmianie) HAK[k.nr].poZmianie(k); return ok({ wiesci: g.dzien });
  }
  function depesza(k) { const g = k.g, c = Math.round(L.depesza * sk(k) / 5) * 5; if (g.faza !== 'dzien') return zle('Numer jest już w druku.'); if (g.depDz === g.dz) return zle('Agencja sprzedaje jedną depeszę dziennie.'); if (g.kasa < c) return zle('Za mało pieniędzy.'); g.kasa -= c; g.depDz = g.dz; const t = nowyTemat(k, wzor(k, k.nr === 1 ? ['L'] : ['K']), { zr: 'agencja', praw: k.nr === 1 ? 1 : 0.96, pew: k.nr === 1 ? 1 : 0.95, nasz: 1, tekst: 6 }); t.waga = Math.min(t.waga, 3); return ok({ t }); }
  function zatrudnij(k, id) { const g = k.g, i = g.kand.indexOf(id); if (i < 0 || !g.miejsc) return zle('Nie ma wolnego biurka.'); g.miejsc--; g.lud.push(nowaOsoba(id)); g.odrz = g.kand.filter(x => x !== id); g.kand = g.miejsc ? g.odrz : []; g.pam.zatr.push(id); return ok(); }
  const nowaOsoba = id => { const p = OSOBA[id]; return { id, im: p.im, pl: p.pl, tempo: p.tempo, nos: p.nos, dz: p.dz.slice(), cecha: p.cecha, mor: 3, zad: null, kur: p.kur || 0 }; };
  function prosba(k, id, tak) { const g = k.g, n = g.not.find(x => x.id === id); if (!n || n.st) return zle('Ta kartka jest już nieważna.'); n.st = tak ? 1 : -1; if (tak) { if (n.kan !== undefined) HAK[k.nr].prosba(k, n); else g.kasa += n.kw; } return ok(); }

  // ---- Druk i poranek ---------------------------------------------------------------------------------------------------------------------------------------------------
  const GLOSY = { dobrze: ['Wreszcie coś, co da się przeczytać do końca.', 'Mąż czytał na głos. Zwykle czyta tylko cenę.', 'Kupione, przeczytane, pożyczone sąsiadowi.', 'Zawinęłam w to śledzie dopiero po południu.'], zle: ['Nic dla mnie. Krzyżówka też nie.', 'Dziś tylko rozpaliliśmy w piecu.', 'Zaczynam od pogody i na pogodzie kończę.', 'Kioskarz sam odradzał.'], klam: ['Pisaliście co innego. Mam wycinek.', 'Szwagier mówił, że to bzdura. Teraz muszę go przeprosić.', 'Kto to u was sprawdza, kot?', 'Pieniądze oddajcie. Osiemdziesiąt groszy.'] };
  const zaufanie = (g, s = 'a') => { let a = 0, b = 0; for (const q in g.cz[s]) { a += g.cz[s][q].zau * g.cz[s][q].n; b += g.cz[s][q].n; } return a / b; };
  const zmienZau = (g, s, ile, dz) => { for (const q in g.cz[s]) { const c = g.cz[s][q], w = dz ? 0.6 + 0.4 * Math.min(1.5, GRUPY[q].z[dz]) : 1; c.zau = zaokr(ogr(c.zau + ile * w, 3, 98), 2); } };
  function druk(k) {
    const g = k.g; if (g.faza !== 'dzien') return zle('Numer jest już w druku.'); const H = HAK[k.nr], R = { dz: g.dz, strony: {}, ryw: [], wies: [], kasa: [], str: [], sprz: 0 }, K0 = g.kasa;
    // rywale
    for (const q of g.ryw) { const l = g.tem.filter(t => t.rv === q && t.rd === g.dz).slice(0, 3).map(t => ({ t: t.wyp ? t.tyt.m : t.tyt[RYWALE[q].ton], w: t.waga, tem: t.id, dz: t.dz })); for (let i = 0; l.length < 3 && i < 3; i++) { const T = wybierz(k, TEMATY.filter(t => t.zas === (k.nr <= 3 ? 'L' : 'K') && !l.some(x => x.wz === t.id))), f = wypelnij(k, T); l.push({ t: f(T[RYWALE[q].ton]), w: T.waga, dz: T.dz, wz: T.id }); } l.sort((a, b) => b.w - a.w); R.ryw.push({ id: q, l }); }
    let rek = 0, spr = 0, zdr = 0;
    for (const s of g.strony) {
      const o = ocena(k, s, true), pl = nakladZ(k, s), P = g.str.filter(p => p.s === s), nasze = new Set(P.map(p => p.id)); let min = 0; for (const x of R.ryw) for (const y of x.l) if (y.w >= 4 && !(y.tem && nasze.has(y.tem))) min += 0.03;
      const m = (1 - Math.min(0.12, min)) * (L.los[0] + los(k) * (L.los[1] - L.los[0])), chce = o.popyt * m, sp = Math.round(Math.min(chce, pl)), Q = {}; for (const q in g.cz[s]) { const c = g.cz[s][q]; Q[q] = { ile: Math.round(o.pr[q] * m * Math.min(1, pl / Math.max(1, chce))), bylo: c.kup }; c.kup = Q[q].ile; c.naw = zaokr(ogr(c.naw + (o.ud[q] - c.naw) * 0.3, 0.03, 0.95), 4); }
      R.strony[s] = { sprz: sp, nakl: pl, zabr: chce > pl * 1.02 ? 1 : 0, gr: Q, uw: o.uw.filter(u => u.typ !== 'dziura').length, czol: o.czol }; spr += sp; zdr += pl; rek += o.rekl;
      g.czolDz[s] = o.czol ? rzecz(g, o.czol).dz : null;
      for (const p of P) { const x = { s, x: p.x, y: p.y, w: p.w, h: p.h, id: p.id }, it = rzecz(g, p.id); if (p.id[0] === 't') Object.assign(x, { co: 't', t: it.tyt[p.ton], lead: it.lead, foto: it.foto, dz: it.dz, zn: it.zn, ton: p.ton, kan: it.kan || null }); else if (p.id[0] === 'r') Object.assign(x, { co: 'r', i: it.i }); else if (p.id[0] === 'z') Object.assign(x, { co: 'z', i: it.i }); else if (p.id[0] === 's') Object.assign(x, { co: 's', t: it.t, nap: it.nap }); else Object.assign(x, { co: 'o', typ: it.typ }); R.str.push(x); }
      for (const p of P) if (p.id[0] === 'r') { const r = rzecz(g, p.id), Rk = REKLAMY[r.i]; if (Rk.wpl && o.uw.some(u => u.typ === 'zgrzyt' && u.ids[0] === p.id)) g.wpl[Rk.wpl].zly += 1; }
    }
    R.sprz = spr; g.kasa += Math.round(spr * L.cena + rek - zdr * L.druk - koszty(k)); R.kasa.push(['Sprzedaż', Math.round(spr * L.cena)], ['Reklamy', rek], ['Papier i druk', -Math.round(zdr * L.druk)], ['Pensje i koszty stałe', -koszty(k)]);
    if (g.tvDoch) { g.kasa += g.tvDoch; R.kasa.push(['Telewizja', g.tvDoch]); }
    // prawda, zaufanie, wpływowi, ciągi dalsze, autorzy
    for (const p of g.str.filter(p => p.id[0] === 't')) {
      const t = rzecz(g, p.id), pw = p.w * p.h, tf = { r: 1, m: 1.15, k: 1.5, p: 0.35 }[p.ton];
      if (t.praw) { zmienZau(g, p.s, L.zysk * pw * (t.pew >= 0.85 || t.wyp ? 1 : 0.5) * (p.ton === 'p' ? 0.3 : p.ton === 'k' ? 0.6 : 1) * (t.obal ? 1.5 : 1), t.dz); if (t.pew < 0.97) zrodlo(g, t, 1); g.suma.prawd += 1; } else g.ukr.push({ s: p.s, t: t.tyt[p.ton], nap: t.nap, pw, tf, dz: t.dz, kiedy: g.dz + (los(k) < 0.7 ? 0 : 1), zr: t.zr, tem: { zr: t.zr, licz: t.licz } });
      if (t.szk && !t.obal && g.wpl[t.szk]) { g.wpl[t.szk].zly += pw >= 8 ? 2 : 1; g.pam.szk[t.szk] = (g.pam.szk[t.szk] || 0) + pw; }
      if (t.nast && t.praw && pw >= 4 && !g.ciag.some(d => d.id === t.nast)) g.ciag.push({ id: t.nast, dz: g.dz + 1 });
      if (p.id === R.strony[p.s].czol) { for (const a of Object.keys(t.aut)) { const q = g.lud.find(x => x.id === a); if (q && (q.cecha === 'ambitny' || los(k) < 0.5)) q.mor = Math.min(5, q.mor + 1); } g.pam.czol.push([k.nr, t.tyt[p.ton], t.praw]); }
      if (p.ton === 'k') for (const a of Object.keys(t.aut)) { const q = g.lud.find(x => x.id === a); if (q && q.cecha === 'rzetelna') { q.mor--; R.wies.push([`${q.im}: „Pod takim tytułem proszę mnie nie podpisywać”.`, -1]); } }
      t.druk = 1;
    }
    for (const n of g.not) { const t = g.tem.find(x => x.id === n.tem), W = n.kan === undefined && WPLYW[n.kto]; if (!t || !W) continue; if (n.st === 1 && t.druk) { g.wpl[n.kto].zly += 3; g.kasa -= n.kw * 2; R.kasa.push([`${W.n}: zwrot z karą`, -n.kw * 2]); R.wies.push([`${W.kto}: „Umowa była inna”.`, -1]); } else if (n.st === 1) { g.pam.przem.push([k.nr, t.stary || t.tyt.m, n.kto]); g.tem = g.tem.filter(x => x !== t); } }
    if (H.druk) H.druk(k, R);
    // sprostowania z poprzedniego dnia
    for (const s of g.spr) { const p = naStronie(g, s.id); if (!p) { zmienZau(g, s.s, -s.dl * 0.35, s.dz); g.suma.brakSpr++; R.wies.push([`Bez sprostowania: „${s.t}”. Rywale przypomnieli o nim za nas`, -1]); } else { const pw = p.w * p.h; zmienZau(g, s.s, s.dl * ((pw >= 6 ? 0.42 : 0.2) + (p.y < 4 ? 0.12 : 0)), s.dz); } } g.spr = [];
    for (const u of g.ukr.filter(u => u.kiedy <= g.dz)) { const dl = L.kara * Math.min(14, 3 + u.pw * 0.8) * u.tf * KG.sila(k); zmienZau(g, u.s, -dl, u.dz); zrodlo(g, u.tem, 0); g.suma.falsz++; g.pam.falsz.push([k.nr, u.t]); g.spr.push({ id: idn(g, 's'), s: u.s, t: u.t, nap: u.nap, dl, dz: u.dz }); R.wies.push([`Nieprawda na naszej stronie: „${u.t}”. ${u.nap}`, -1]); R.klam = 1; } g.ukr = g.ukr.filter(u => u.kiedy > g.dz);
    // co zostaje na jutro
    for (const t of g.tem) { if (t.rv && t.rd === g.dz && !t.druk) { t.wyszlo = t.rv; } if (!t.druk && t.tekst >= 6 && g.dz + 1 - t.od >= t.sw && !t.spec) for (const a of Object.keys(t.aut)) { const q = g.lud.find(x => x.id === a); if (q) { q.mor -= q.cecha === 'ambitny' ? 2 : 1; R.wies.push([`${q.im}: tekst „${t.tyt.m}” trafił do kosza`, -1]); break; } } }
    g.tem = g.tem.filter(t => !t.druk && (t.spec || g.dz + 1 - t.od < t.sw)); for (const q in g.wpl) g.wpl[q].zly = Math.max(0, zaokr(g.wpl[q].zly - 0.5, 1));
    for (const q of g.lud.filter(q => q.mor <= 0)) if (g.lud.length > 2) { g.lud = g.lud.filter(x => x !== q); g.pam.odesz.push(q.id); R.wies.push([`${q.im} ${plec(q, 'odszedł', 'odeszła')} z redakcji. Na biurku ${plec(q, 'zostawił', 'zostawiła')} identyfikator`, -1]); }
    const A = R.strony.a, nl = Object.entries(A.gr).map(([q, x]) => [q, x.bylo ? x.ile / x.bylo : 1]).sort((a, b) => b[1] - a[1]); R.glosy = [[GRUPY[nl[0][0]].n, wybierz(k, GLOSY.dobrze)], [GRUPY[nl[nl.length - 1][0]].n, wybierz(k, R.klam ? GLOSY.klam : GLOSY.zle)]];
    R.wynik = g.kasa - K0; R.zau = zaufanie(g); g.suma.sprz += spr; if (g.strony.length > 1) g.suma.sprzB += R.strony.b.sprz; g.suma.naj = Math.max(g.suma.naj, spr); g.suma.num++; g.pam.numery++; g.pam.egz += spr; if (spr > g.pam.rek[1]) g.pam.rek = [A.czol ? (R.str.find(x => x.id === A.czol && x.s === 'a') || {}).t || '' : '', spr, k.nr];
    g.str = []; g.not = []; g.nakl = 0; for (const p of g.lud) p.zad = null; g.rano = R; g.faza = 'rano'; if (g.kasa < -400 * sk(k) && k.nr !== 7) KG.porazka(k, 'Drukarnia nie wydała numeru. Za papier trzeba zapłacić, a w kasie jest tylko spinacz.'); return ok({ R });
  }
  function nowyDzien(k) {
    const g = k.g; if (g.faza !== 'rano') return zle('Numer jeszcze się składa.'); if (g.dz >= g.dni) { HAK[k.nr].koniec(k); return ok({ koniec: 1 }); }
    g.dz++; g.zm = 0; g.faza = 'dzien'; g.dzien = []; reklamy(k); doplyw(k); return ok();
  }

  // ============================================================================ ROZDZIAŁY ===================================================================
  // HAK[nr]: start, temat (dopiski do nowego tematu), doplyw, uwagi (do makiety), druk (skutki numeru), koniec, cele, bot (dodatkowe decyzje bota) i ruchy szczególne
  const HAK = [];
  const celSp = k => Math.round(L.cel[k.nr][KG.POZIOMY[k.poz].nr] * L.dni[k.nr] * L.skala[k.nr] / 100) * 100;
  const cSprz = k => { const c = celSp(k), j = k.g.suma.sprz; return { t: 'Sprzedane egzemplarze', jest: j, cel: c, ok: j >= c }; };
  const cKasa = k => ({ t: 'Kasa nie na minusie', jest: k.g.kasa, cel: 0, ok: k.g.kasa >= 0, zle: k.g.kasa < 0, tekst: `${KG.liczba(k.g.kasa)} kr`, p: k.g.kasa >= 0 ? 1 : 0 });
  const cZau = (k, c) => { const j = zaokr(zaufanie(k.g), 1); return { t: 'Zaufanie czytelników', jest: j, cel: c, ok: j >= c, zle: j < c - 6 }; };
  const medalZ = x => (x >= 1.16 ? 3 : x >= 1.07 ? 2 : 1);
  // koniec zwykłego rozdziału: wszystkie cele spełnione = wygrana, medal za sprzedaż ponad cel
  function rozlicz(k, wygr, przegr, medal) { const C = HAK[k.nr].cele(k), brak = C.filter(c => !c.ok), g = k.g; if (brak.length) KG.porazka(k, `${przegr} Cel niespełniony: ${brak.map(c => c.t.toLowerCase()).join(', ')}.`); else { const m = medal === undefined ? medalZ(g.suma.sprz / celSp(k)) : medal; g.pam.premia = m; KG.wygrana(k, m, wygr); } }

  HAK[1] = { cele: k => [cSprz(k), cKasa(k)], koniec: k => rozlicz(k, 'Kioskarz zamówił dodatkową paczkę. Zapłacił z góry i poprosił o krzyżówkę z większymi kratkami.', 'Paczki wróciły z kiosków nierozwiązane.') };
  HAK[2] = { cele: k => [cSprz(k), cZau(k, L.zau[2][KG.POZIOMY[k.poz].nr])], koniec: k => rozlicz(k, 'W barze Pod Kotwicą zakładają się o różne rzeczy. Od dziś rozstrzyga nasza gazeta.', 'Powiat czyta, ale nie wierzy.') };

  // ---- 3: Pozew ------------------------------------------------------------------------------------------------------------------------------------------------------------
  const SILA3 = [12, 14, 15, 16], ATAKI = [3, 4, 4, 4];
  const H3 = HAK[3] = {
    start(k) { const g = k.g, sp = wybierz(k, Object.keys(SPRAWY)), S = SPRAWY[sp], f = tasuj(k, S.zd.map((z, i) => i).filter(i => S.zd[i][3])).slice(0, KG.poz(k, 1, 1, 2, 2)); g.r = { sp, pr: S.zd.map((_, i) => (f.includes(i) ? 0 : 1)), tr: {}, zd: S.zd.map(() => 0), wyd: 0, wydZd: null, nadal: 0, ugoda: 0, sad: null, rywal: 0 }; for (const q in S.tr) g.r.tr[q] = { st: S.tr[q][6] ? 1 : 0, zos: S.tr[q][3] * 2, pod: 0 }; g.pam.sprawa = sp; },
    moc(k, q, i, sad) {                                                              // ile trop q daje zdaniu i; sad = tylko to, co liczy się na sali
      const S = SPRAWY[k.g.r.sp], T = S.tr[q], m = T[4][i] || 0, R = k.g.r.tr[q]; if (R.st !== 2 || !m) return 0; if (sad && TYPY[T[0]][1] && !R.pod) return 0; return k.g.r.pr[i] || T[0] === 'swi' ? m : -m; },
    razem: (k, i, sad) => Object.keys(k.g.r.tr).reduce((a, q) => a + H3.moc(k, q, i, sad), 0),
    mozeTrop(k, typ, q) { const R = k.g.r, T = R.tr[q]; if (!T || !T.st) return 'Tego tropu jeszcze nie znacie.'; if (typ === 'trop') return T.st === 2 ? 'Ten trop jest już sprawdzony.' : ''; const s = SPRAWY[R.sp].tr[q]; return s[0] !== 'swi' ? 'Tylko świadek podpisuje zeznanie.' : T.st !== 2 ? 'Najpierw trzeba porozmawiać.' : T.pod ? 'Zeznanie jest już podpisane.' : ''; },
    trop(k, p, z) {
      const g = k.g, R = g.r, S = SPRAWY[R.sp], T = S.tr[z.t], X = R.tr[z.t], im = p.im.split(' ')[0]; if (z.typ === 'podpis') { if (los(k) < 0.6 + 0.35 * p.nos) { X.pod = 1; return { kto: p.id, t: `${im}: „${T[1]}” podpisuje zeznanie`, d: 1, trop: z.t }; } return { kto: p.id, t: `${im}: „${T[1]}” prosi o dzień do namysłu`, d: -1, trop: z.t }; }
      if (X.st === 2) return { kto: p.id, t: `${im}: trop „${T[1]}” był już gotowy`, trop: z.t }; X.zos--; if (X.zos > 0) return { kto: p.id, t: `${im}: trop „${T[1]}”, jeszcze ${KG.odmiana(X.zos, 'jedna zmiana', X.zos + ' zmiany', X.zos + ' zmian')}`, trop: z.t };
      X.st = 2; const od = T[5].split('').filter(q => q && !R.tr[q].st); od.forEach(q => { R.tr[q].st = 1; }); const ef = Object.keys(T[4]).map(i => { const m = H3.moc(k, z.t, +i); return `zdanie ${+i + 1}: ${m > 0 ? 'popiera' : 'przeczy'} (${KG.znak(m)})`; }); return { kto: p.id, t: `${im}: ${T[1]} – ${ef.join(', ')}${od.length ? '. Nowy trop: ' + od.map(q => S.tr[q][1]).join(', ') : ''}`, d: 1, trop: z.t };
    },
    sila: (k, zd) => (zd || k.g.r.zd).reduce((a, v, i) => a + v * SPRAWY[k.g.r.sp].zd[i][2], 0),
    zdanie(k, i, v) { const R = k.g.r; if (R.wyd || k.g.faza !== 'dzien') return zle('Tekst poszedł już do druku.'); if (![0, 1, 2].includes(v)) return zle('Nie ma takiej wersji.'); R.zd[i] = v; H3.uaktualnij(k); return ok(); },
    uaktualnij(k) { const g = k.g, t = g.tem.find(x => x.spec === 'sledztwo'); if (!t) return; const n = g.r.zd.filter(Boolean).length, s = H3.sila(k); t.tekst = n * 3; t.min = n * 2; t.waga = zaokr(3.5 + s / 7, 1) * (t.wyszlo ? 0.7 : 1); for (const p of g.str.filter(p => p.id === t.id)) if (p.w * p.h > t.tekst || p.w * p.h < t.min) zdejmij(k, t.id, p.s); if (n < 3) { g.tem = g.tem.filter(x => x !== t); zdejmij(k, t.id); g.r.nadal = 0; } },
    doSkladu(k) {
      const g = k.g, R = g.r, S = SPRAWY[R.sp]; if (g.faza !== 'dzien' || R.wyd) return zle('Tekst poszedł już do druku.'); if (R.nadal) return zle('Tekst już leży na biurku.'); if (R.zd.filter(Boolean).length < 3) return zle('Potrzeba co najmniej trzech zdań.');
      const t = { id: idn(g, 't'), wz: null, dz: R.sp === 'blok' ? 'miasto' : 'zdrowie', waga: 4, zn: ['sad'], szk: S.kto, tyt: { r: S.tyt[0], m: S.tyt[1], k: S.tyt[2], p: S.tyt[3] }, lead: S.lead, nap: '', nast: null, od: g.dz, zmp: g.zm, sw: 99, tekst: 9, foto: 1, zr: 'redakcja', zrn: 'Własne śledztwo', spr: 0, rv: null, rd: 0, rwid: 0, wyszlo: R.rywal ? 'kurier' : 0, aut: {}, praw: 1, pew: 0.98, spec: 'sledztwo', prosb: 1 }; R.nadal = 1; g.tem.unshift(t); H3.uaktualnij(k); return ok({ t });
    },
    uwagi(k, s, P, uw) { if (k.g.r.nadal && !k.g.r.wyd && !P.some(p => { const t = rzecz(k.g, p.id); return t && t.spec; })) uw.push({ typ: 'info', t: 'Śledztwo czeka na biurku', ids: [] }); },
    druk(k, W) {
      const g = k.g, R = g.r, p = g.str.find(p => { const t = rzecz(g, p.id); return t && t.spec === 'sledztwo'; }); if (p) { R.wyd = g.dz; R.wydZd = R.zd.slice(); const f = SPRAWY[R.sp].kto; g.wpl[f].zly = 9; g.pam.sledz = 1; W.wies.push([`${WPLYW[f].n} składa pozew. Kurier sądowy przyniósł go z kwiatami`, -1]); R.ugoda = -1; }
      else if (!R.wyd && !R.rywal && g.dz >= 4 && los(k) < KG.poz(k, 0.1, 0.25, 0.35, 0.4)) { R.rywal = g.dz; const t = g.tem.find(x => x.spec); if (t) { t.wyszlo = 'kurier'; H3.uaktualnij(k); } W.wies.push(['Kurier wydrukował połowę naszego śledztwa. Tę bez dowodów', -1]); }
    },
    ugodaTak(k) { const g = k.g, R = g.r; if (R.ugoda !== -1 || !R.wyd || g.faza === 'sad') return zle('Nie ma propozycji ugody.'); R.ugoda = 1; zmienZau(g, 'a', -5); g.pam.ugoda = 1; return ok(); },
    ugodaNie(k) { const R = k.g.r; if (R.ugoda !== -1) return zle('Nie ma propozycji ugody.'); R.ugoda = 2; return ok(); },
    koniec(k) {
      const g = k.g, R = g.r; if (!R.wyd) { KG.porazka(k, 'Śledztwo zostało w szufladzie. Szuflada jest pełna i dobrze udokumentowana.'); return; }
      if (R.ugoda === 1) { R.obr = Math.round(H3.sila(k, R.wydZd) / 2); H3.rozlicz(k, 'Przeprosiny zajęły cztery linijki. Prawda została w pozostałych stu dwudziestu.'); return; }
      const S = SPRAWY[R.sp], l = R.wydZd.map((v, i) => i).filter(i => R.wydZd[i]).map(i => { const prog = (R.wydZd[i] === 2 ? 5 : 2) + (los(k) < KG.poz(k, 0, 0.3, 0.4, 0.5) ? 1 : 0) + (R.pr[i] ? 0 : 2); return { i, prog, zap: H3.razem(k, i, true) - prog }; }).sort((a, b) => a.zap - b.zap).slice(0, KG.poz(k, ...ATAKI));
      R.sad = { at: l.map(x => ({ i: x.i, prog: x.prog, kw: Math.round(S.zd[x.i][2] * (R.wydZd[x.i] === 2 ? 420 : 210) * KG.sila(k) / 10) * 10, dow: [], wyn: null })), wyrok: 0 }; g.faza = 'sad';
    },
    dowody: k => Object.keys(k.g.r.tr).filter(q => k.g.r.tr[q].st === 2 && (!TYPY[SPRAWY[k.g.r.sp].tr[q][0]][1] || k.g.r.tr[q].pod)),
    przydziel(k, q, a) { const Q = k.g.r.sad; if (!Q || Q.wyrok) return zle('Rozprawa się skończyła.'); if (!H3.dowody(k).includes(q)) return zle('Tego nie wolno pokazać sądowi.'); if (a >= 0 && !(SPRAWY[k.g.r.sp].tr[q][4][Q.at[a].i])) return zle('Ten dowód nie dotyczy tego zdania.'); Q.at.forEach(x => { x.dow = x.dow.filter(y => y !== q); }); if (a >= 0) Q.at[a].dow.push(q); return ok(); },
    suma: (k, a) => k.g.r.sad.at[a].dow.reduce((s, q) => s + Math.abs(SPRAWY[k.g.r.sp].tr[q][4][k.g.r.sad.at[a].i] || 0), 0),
    wyrok(k) { const g = k.g, R = g.r, Q = R.sad; if (!Q || Q.wyrok) return zle('Rozprawa się skończyła.'); Q.wyrok = 1; let s = H3.sila(k, R.wydZd); for (const a of Q.at) { const m = a.dow.reduce((x, q) => x + (R.pr[a.i] ? H3.moc(k, q, a.i, true) : Math.min(0, H3.moc(k, q, a.i, true))), 0); a.wyn = m >= a.prog ? 1 : 0; if (!a.wyn) { g.kasa -= a.kw; s -= R.wydZd[a.i] * SPRAWY[R.sp].zd[a.i][2]; zmienZau(g, 'a', -2.5); } } R.obr = s; g.pam.sad = Q.at.filter(a => !a.wyn).length ? 1 : 2; return ok(); },
    poWyroku(k) { if (!k.g.r.sad || !k.g.r.sad.wyrok) return zle('Sąd jeszcze słucha.'); H3.rozlicz(k, 'Sędzia czytał uzasadnienie czterdzieści minut. Najdłużej cytował nas.'); return ok(); },
    rozlicz(k, t) { const c = KG.poz(k, ...SILA3); rozlicz(k, t, 'Nie każda prawda daje się obronić.', k.g.r.obr >= c * 1.35 ? 3 : k.g.r.obr >= c * 1.15 ? 2 : 1); },
    cele(k) { const R = k.g.r, c = KG.poz(k, ...SILA3), j = R.obr !== undefined ? R.obr : R.wyd ? H3.sila(k, R.wydZd) : H3.sila(k); return [{ t: R.obr !== undefined ? 'Siła obronionych zdań' : R.wyd ? 'Siła wydrukowanych zdań (przed sądem)' : 'Siła śledztwa (jeszcze w szufladzie)', jest: j, cel: c, ok: R.obr !== undefined && j >= c, p: Math.min(0.95, j / c) }, cSprz(k), cKasa(k)]; }
  };

  // ---- 4: Ramówka ---------------------------------------------------------------------------------------------------------------------------------------------------------
  const TV = { sl: 12, od: 17, skala: 9, off: 5, ret: 0.35, rekl: 8.5, cel: [46, 48, 49, 50], wie: [72, 76, 78, 79], rywSila: [0.9, 1, 1.05, 1.1], tyg: 6 };
  const godz = s => `${17 + Math.floor(s / 2)}:${s % 2 ? '30' : '00'}`;
  const H4 = HAK[4] = {
    start(k) {
      const g = k.g; g.faza = 'tv'; g.r = { tyg: 1, lic: ['wiad', 'kret', 'kura', 'kolo', 'sasi', 'rozm', 'kuch', 'szac', 'arch', 'horr'], of: [], plan: { po: [], so: [] }, sw: {}, naw: { po: {}, so: {} }, prez: g.lud[0].id, ryw: {}, hist: [], suma: 0, ost: null };
      for (const q of ['plus', 'dom']) g.r.ryw[q] = { po: H4.planRywala(k), so: H4.planRywala(k) }; H4.niespodzianka(k); H4.oferta(k);
    },
    glos: (k, id) => ({ gwiazda: 1.5, mentor: 1, ratusz: 0.9, aparat: 0.8 }[OSOBA[id].cecha] || 0.3 + (id.charCodeAt(0) + id.length * 3) % 5 * 0.15),
    planRywala(k) { const l = []; let s = 0; while (s < TV.sl) { const p = wybierz(k, PROGRAMY.filter(p => p.id !== 'sled' && s + p.dl <= TV.sl && !l.some(x => x.p === p.id) && (p.g !== 'baj' || s < 5))); l.push({ p: p.id, s }); s += p.dl; } return l; },
    niespodzianka(k) { const g = k.g, q = wybierz(k, ['plus', 'dom']), d = wybierz(k, ['po', 'so']), l = g.r.ryw[q][d]; g.r.nies = { q, d, s: l[Math.floor(l.length / 2)].s }; },
    oferta(k) { const g = k.g; g.r.of = tasuj(k, PROGRAMY.filter(p => !g.r.lic.includes(p.id) && (p.id !== 'sled' || g.pam.sad === 2))).slice(0, 4).map(p => ({ id: p.id, cena: Math.round(p.koszt * (1.7 + los(k)) / 50) * 50 })); },
    sila(k, d, w) { const g = k.g, P = PROG[w.p], n = g.r.naw[d][w.p], b = P.id === 'wiad' ? 1.8 + zaufanie(g) / 45 + H4.glos(k, g.r.prez) : P.sila; return b * (g.r.sw[P.id] === undefined ? 1 : g.r.sw[P.id]) * (1 + 0.1 * (n && n.s === w.s ? Math.min(3, n.ile) : 0)); },
    // widownia planu d: liczy oglądających w każdej połówce i grupie; pelna = z niespodzianką rywala
    widownia(k, d, pelna) {
      const g = k.g, W = WIDZ[d], naSl = l => { const a = new Array(TV.sl).fill(null); for (const x of l) for (let i = 0; i < PROG[x.p].dl; i++) a[x.s + i] = x; return a; }, my = naSl(g.r.plan[d]), R = ['plus', 'dom'].map(q => [q, naSl(g.r.ryw[q][d])]), rs = TV.rywSila[KG.POZIOMY[k.poz].nr] * (1 + 0.03 * (g.r.tyg - 1)), sl = [], prev = {}, pr = {}; let suma = 0, wie = 0;
      for (let s = 0; s < TV.sl; s++) { const w = my[s], P = w && PROG[w.p], x = {}; let r = 0; for (const q of GID) { const n = W[q][s] * TV.skala * GRUPY[q].ile / 2000; let u = 0; if (P) { const U = H4.sila(k, d, w) * (1 - 0.09 * (w.r || 0)) * GATUNKI[P.g][1][q]; let O = TV.off; for (const [rq, a] of R) { const y = a[s]; if (y) O += (!pelna && g.r.nies.q === rq && g.r.nies.d === d && g.r.nies.s === y.s ? 3 : PROG[y.p].sila) * rs * GATUNKI[PROG[y.p].g][1][q]; } const ret = s && my[s - 1] ? Math.max(0, TV.ret + (my[s - 1] === w ? 0.15 : 0) - (w.s === s ? 0.13 * (w.r || 0) : 0)) : 0; u = (1 - ret) * U / (U + O) + ret * (prev[q] || 0); } prev[q] = u; x[q] = n * u; r += x[q]; } sl.push({ r, x }); suma += r; if (w) pr[w.p] = (pr[w.p] || 0) + r / P.dl; if (P && P.g === 'wie') wie += r; }
      return { sl, pr, sr: suma / TV.sl, wie };
    },
    bilans(k, pelna) { const g = k.g, a = H4.widownia(k, 'po', pelna), b = H4.widownia(k, 'so', pelna); let rek = 0, ko = 0; for (const [d, W, m] of [['po', a, 5], ['so', b, 2]]) for (const w of g.r.plan[d]) { rek += (w.r || 0) * W.sl[w.s].r * TV.rekl * m / 7; ko += PROG[w.p].koszt * (d === 'po' ? 1 : 0.45); } const st = Math.round(1500 + 40 * g.lud.length); return { po: a, so: b, wid: (a.sr * 5 + b.sr * 2) / 7, wie: (a.wie * 5 + b.wie * 2) / 7, rek: Math.round(rek), ko: Math.round(ko), st, kary: H4.kary(k) }; },
    kary(k) { const g = k.g, l = []; for (const [d, n] of [['po', 'w dni powszednie'], ['so', 'w weekend']]) if (!g.r.plan[d].some(w => w.p === 'wiad')) l.push([`Brak wiadomości ${n}`, 900]); if (!g.r.plan.po.some(w => PROG[w.p].g === 'baj' && w.s < 4)) l.push(['Brak bajki przed 19:00', 700]); return l; },
    moze(k, d, p, s) { const g = k.g, P = PROG[p]; if (!P || !g.r.lic.includes(p)) return 'Nie masz licencji na ten program.'; if (s < 0 || s + P.dl > TV.sl) return 'Program nie zmieści się przed 23:00.'; const l = g.r.plan[d].filter(w => w.p !== p); if (l.some(w => w.s < s + P.dl && s < w.s + PROG[w.p].dl)) return 'O tej porze jest już inny program.'; if (P.st && l.some(w => PROG[w.p].st === P.st && (w.s + PROG[w.p].dl === s || s + P.dl === w.s))) return `Studio ${P.st} nie zdąży zmienić dekoracji. Potrzebna przerwa albo program z taśmy.`; return ''; },
    wstaw(k, d, p, s) { const g = k.g; if (g.faza !== 'tv') return zle('Ramówka jest zamknięta.'); const b = H4.moze(k, d, p, s); if (b) return zle(b); const st = g.r.plan[d].find(w => w.p === p); g.r.plan[d] = g.r.plan[d].filter(w => w.p !== p).concat({ p, s, r: st ? st.r : 1 }).sort((a, b) => a.s - b.s); return ok(); },
    usun(k, d, p) { const g = k.g; g.r.plan[d] = g.r.plan[d].filter(w => w.p !== p); return ok(); },
    reklama(k, d, p, n) { const w = k.g.r.plan[d].find(w => w.p === p); if (!w) return zle('Tego programu nie ma w planie.'); w.r = ogr(n, 0, 2); return ok(); },
    kup(k, id) { const g = k.g, o = g.r.of.find(x => x.id === id); if (!o) return zle('Oferta wygasła.'); if (g.kasa < o.cena) return zle('Za mało pieniędzy.'); g.kasa -= o.cena; g.r.lic.push(id); g.r.of = g.r.of.filter(x => x !== o); return ok(); },
    prezenter(k, id) { if (!k.g.lud.some(p => p.id === id)) return zle('Tej osoby nie ma w redakcji.'); k.g.r.prez = id; return ok(); },
    tydzien(k) {
      const g = k.g, r = g.r; if (g.faza !== 'tv') return zle('Ramówka jest zamknięta.'); const B = H4.bilans(k, true), ry = {}; for (const q of ['plus', 'dom']) { ry[q] = zaokr(sr(r.ryw[q].po.map(w => PROG[w.p].sila)) * 21 + rzut(k, -6, 6)) }
      const los1 = 0.94 + los(k) * 0.12, wid = zaokr(B.wid * los1, 1), wie = zaokr(B.wie * los1, 1), kary = B.kary.reduce((a, x) => a + x[1], 0), w = Math.round(B.rek * los1) - B.ko - B.st - kary; g.kasa += w; r.suma += wid;
      r.ost = { tyg: r.tyg, wid, wie, rek: Math.round(B.rek * los1), ko: B.ko, st: B.st, kary: B.kary, wynik: w, ry, sl: { po: B.po.sl.map(x => zaokr(x.r * los1, 1)), so: B.so.sl.map(x => zaokr(x.r * los1, 1)) }, pr: { po: Object.fromEntries(Object.entries(B.po.pr).map(([a, b]) => [a, zaokr(b, 1)])), so: Object.fromEntries(Object.entries(B.so.pr).map(([a, b]) => [a, zaokr(b, 1)])) }, nies: r.nies }; r.hist.push({ wid, wie, w });
      const gra = new Set(r.plan.po.concat(r.plan.so).map(x => x.p)); for (const p of r.lic) { const P = PROG[p], s = r.sw[p] === undefined ? 1 : r.sw[p]; r.sw[p] = zaokr(P.id === 'wiad' ? 1 : gra.has(p) ? Math.max(0.35, s * ({ fil: 0.62, ser: 1, spo: 0.97, tel: 0.95 }[P.g] || 0.94)) : Math.min(1, s + 0.2), 3); }
      for (const d of ['po', 'so']) { const n = {}; for (const x of r.plan[d]) { const st = r.naw[d][x.p]; n[x.p] = { s: x.s, ile: st && st.s === x.s ? st.ile + 1 : 1 }; } r.naw[d] = n; }
      if (r.tyg >= TV.tyg) { g.tvDoch = 0; g.pam.tv = wid; rozlicz(k, 'Anteny na dachach obrócono w naszą stronę. Dozorcy obracali je sami, bez polecenia.', 'O 20:00 powiat wyłącza telewizor i rozmawia. To nowość.', medalZ(Math.min(...H4.cele(k).slice(0, 2).map(c => c.jest / c.cel)))); return ok({ ost: r.ost }); }
      r.tyg++; for (const q of ['plus', 'dom']) for (const d of ['po', 'so']) if (los(k) < 0.5) r.ryw[q][d] = H4.planRywala(k); H4.niespodzianka(k); H4.oferta(k); return ok({ ost: r.ost });
    },
    cele(k) { const r = k.g.r, n = KG.POZIOMY[k.poz].nr, o = r.ost, a = TV.cel[n], b = TV.wie[n], ost = o && o.tyg === TV.tyg; return [{ t: `Średnia widownia w ${TV.tyg}. tygodniu (tys.)`, jest: o ? o.wid : 0, cel: a, ok: !!ost && o.wid >= a, p: o ? Math.min(0.95, o.wid / a) : 0 }, { t: 'Widzowie wiadomości (tys.)', jest: o ? o.wie : 0, cel: b, ok: !!ost && o.wie >= b, p: o ? Math.min(0.95, o.wie / b) : 0 }, cKasa(k)]; }
  };

  // ---- 5: Wybory ----------------------------------------------------------------------------------------------------------------------------------------------------------
  const ROWN = [18, 14, 13, 11];
  const kand = id => KAND.find(x => x.id === id);
  const H5 = HAK[5] = {
    start(k) { const g = k.g, l = ['pallas'].concat(tasuj(k, KAND.slice(1).map(x => x.id)).slice(0, 3)), p = l.map(() => 18 + rzut(k, 0, 14)), s = p.reduce((a, b) => a + b, 0); g.r = { kan: l, pop: {}, pola: {}, uzC: [], uzK: [], bl: 0, tr: 0, noc: null, sond: [] }; l.forEach((id, i) => { g.r.pop[id] = zaokr(p[i] / s * 100, 1); g.r.pola[id] = 0; }); g.pam.kand = l; },
    doplyw(k) {
      const g = k.g, r = g.r; const najm = r.kan.slice().sort((a, b) => r.pola[a] - r.pola[b]);
      const kt = id => { const K = kand(id), w = KTEM.map((_, i) => i).filter(i => !r.uzK.includes(i + id)), T = KTEM[wybierz(k, w)]; r.uzK.push(KTEM.indexOf(T) + id); const t = nowyTemat(k, Object.assign({ dz: 'polityka' }, T, { zn: [], szk: null }), { st: { k: K.naz }, kan: id, wal: T.wal, praw: T.pr, pew: ogr(zaokr(T.pr + (los(k) - 0.5) * 0.2, 2), 0.2, 0.92), zr: 'sztab', zrn: T.wal < 0 ? `Sztab: ${kand(wybierz(k, r.kan.filter(x => x !== id))).naz}` : `Sztab: ${K.naz}` }); t.kanN = K.im;
        if (T.wal < 0 && los(k) < 0.35 && g.not.length < 2) { t.prosb = 1; g.not.push({ id: idn(g, 'n'), kto: id, kan: id, tem: t.id, kw: 0, tyt: t.tyt.m, st: 0 }); } return t; };
      if (g.zm < 2) { const id = g.zm === 0 ? najm[rzut(k, 0, 1)] : wybierz(k, r.kan); kt(id); }
      if (g.zm === 0) { kt(wybierz(k, r.kan)); H5.wypowiedz(k, najm[rzut(k, 0, 2)]); }
    },
    wypowiedz(k, id) { const g = k.g, r = g.r, K = kand(id), i = wybierz(k, CYTATY.map((_, i) => i).filter(i => !r.uzC.includes(i))), C = CYTATY[i]; r.uzC.push(i); const odp = wybierz(k, ['P', 'N', 'N', 'K', 'K']), t = nowyTemat(k, { dz: C[0], waga: 1, r: `${K.naz} mówi ${C[1]}`, m: `${K.naz} mówi ${C[1]}`, k: 'NOWE SŁOWA!', p: `Czy ${K.naz} mówi prawdę?`, lead: `„${C[2]}”`, nap: 'Wycinki z naszego archiwum mówiły co innego.' }, { kan: id, wal: 0, praw: 1, pew: 1, zr: 'redakcja', nasz: 1, sw: 3 }); t.kanN = K.im; t.wyp = { q: C[2], o: C[1], wsp: C[3], wyc: C[odp === 'P' ? 4 : odp === 'N' ? 5 : 6], odp, arch: 0, werd: null }; return t; },
    werdykt(k, tid, v) {
      const g = k.g, t = g.tem.find(x => x.id === tid); if (!t || !t.wyp) return zle('To nie jest wypowiedź.'); if (!t.wyp.arch) return zle('Najpierw trzeba wyjąć wycinki z archiwum.'); if (t.wyp.werd) return zle('Werdykt już zapadł.'); if (!['P', 'N', 'K'].includes(v)) return zle('Nie ma takiego werdyktu.');
      const W = t.wyp, n = kand(t.kan).naz; W.werd = v; t.praw = v === W.odp ? 1 : 0; t.waga = v === 'K' ? 5 : 4; t.wal = v === 'P' ? 1 : v === 'N' ? -0.6 : -1.5; if (t.praw) g.r.tr++; else g.r.bl++; const c = { P: ['mówi prawdę', 'ma rację', 'TO PRAWDA!'], N: ['naciąga fakty', 'naciąga fakty', 'NACIĄGANE!'], K: ['mówi nieprawdę', 'mówi nieprawdę', 'KŁAMSTWO!'] }[v]; t.tyt = { r: `Sprawdzone: ${n} ${c[0]} ${W.o}`, m: `${n} ${c[1]}`, k: c[2], p: `Czy ${n} mówi prawdę?` }; for (const p of g.str.filter(p => p.id === tid)) if (!miesci(t.tyt[p.ton], p.w, p.h)) zdejmij(k, tid, p.s); return ok();
    },
    prosba(k, n) { const K = kand(n.kan), t = nowyTemat(k, { dz: 'polityka', waga: 3, r: `${K.im}: wywiad o wszystkim, także o obiedzie`.slice(0, 54), m: `${K.naz}: wywiad`, k: 'MÓWI WSZYSTKO!', p: `Kim jest ${K.naz}?`, lead: `Hasło „${K.haslo}” pada w wywiadzie dziewięć razy.`, nap: '' }, { kan: n.kan, wal: 1, praw: 1, pew: 1, zr: 'redakcja', nasz: 1, tekst: 6 }); t.kanN = K.im; t.foto = 1; },
    uwagi(k, s, P, uw) { const g = k.g, l = P.filter(p => p.id[0] === 't' && rzecz(g, p.id).kan); if (g.dz === g.dni && l.length) uw.push({ typ: 'cisza', t: 'Cisza wyborcza: temat o kandydacie na stronie', ids: l.map(p => p.id) }); },
    druk(k, W) {
      const g = k.g, r = g.r; let ci = 0; for (const p of g.str.filter(p => p.id[0] === 't')) { const t = rzecz(g, p.id); if (!t.kan) continue; if (g.dz === g.dni) { ci = 1; continue; } const pw = p.w * p.h; r.pola[t.kan] += pw; r.pop[t.kan] = Math.max(6, r.pop[t.kan] + t.wal * pw * 0.13 * { r: 1, m: 1.1, k: 1.2, p: 0.6 }[p.ton]); }
      for (const n of g.not) if (n.st === 1) { const t = g.tem.find(x => x.id === n.tem); if (t && t.druk) { zmienZau(g, 'a', -3); W.wies.push([`Sztab: ${kand(n.kan).naz} pokazuje w telewizji naszą obietnicę milczenia`, -1]); } else if (t) { g.pam.przem.push([k.nr, t.tyt.m, n.kan]); g.tem = g.tem.filter(x => x !== t); } }
      if (ci) { g.pam.cisza = 1; const K = Math.round(1500 * KG.sila(k)); g.kasa -= K; zmienZau(g, 'a', -7); W.kasa.push(['Grzywna za ciszę wyborczą', -K]); W.wies.push(['Komisja wyborcza przysłała grzywnę i egzemplarz z czerwoną obwódką', -1]); }
      for (const id of r.kan) r.pop[id] = Math.max(6, r.pop[id] + (los(k) - 0.5) * 1.6); const s = r.kan.reduce((a, id) => a + r.pop[id], 0); r.kan.forEach(id => { r.pop[id] = zaokr(r.pop[id] / s * 100, 1); }); r.sond.push(Object.assign({}, r.pop)); r.popyt = W.sprz;
    },
    koniec(k) {
      const g = k.g, r = g.r, O = OKREGI.map(([n, w]) => { const x = r.kan.map(id => r.pop[id] * Math.exp((los(k) - 0.5) * 0.7)), s = x.reduce((a, b) => a + b, 0), fr = 0.62 + los(k) * 0.16; return { n, w: Math.round(w * fr), fin: x.map(v => v / s), pr: zaokr(ogr(0.05 + (75 - w) / 130 + los(k) * 0.12, 0.03, 0.6), 2), blad: r.kan.map(() => (los(k) - 0.5) * 0.09) }; }); r.noc = { g: 0, okr: O, tyt: null }; g.faza = 'noc';
    },
    licz(k) {                                                                         // stan liczenia o tej godzinie
      const r = k.g.r, h = r.noc.g; const okr = r.noc.okr.map(o => { const f = ogr(o.pr + h * 0.18, 0, 1), x = o.fin.map((v, i) => Math.max(0.01, v + o.blad[i] * (1 - f))), s = x.reduce((a, b) => a + b, 0); return { n: o.n, w: o.w, f, gl: x.map(v => Math.round(v / s * o.w * f * 10) / 10) }; }), raz = r.kan.map((_, i) => okr.reduce((a, o) => a + o.gl[i], 0)), pol = okr.reduce((a, o) => a + o.w * o.f, 0), cal = okr.reduce((a, o) => a + o.w, 0); return { okr, raz, pol, cal };
    },
    czekaj(k) { const N = k.g.r.noc; if (!N || N.tyt) return zle('Numer jest już w druku.'); if (N.g >= 4) return zle('O drugiej w nocy maszyny muszą ruszyć.'); N.g++; return ok(); },
    zwyc(k) { const r = k.g.r, s = r.kan.map((_, i) => r.noc.okr.reduce((a, o) => a + o.w * o.fin[i], 0)); return r.kan[s.indexOf(Math.max(...s))]; },
    naglowek(k, v) {
      const g = k.g, r = g.r, N = r.noc; if (!N || N.tyt) return zle('Numer jest już w druku.'); if (v !== 'czekamy' && !r.kan.includes(v)) return zle('Nie ma takiego nagłówka.'); const z = H5.zwyc(k); N.tyt = v; N.dobry = v === z || v === 'czekamy' ? 1 : 0; N.zw = z; g.pam.gub = z; const sp = Math.round(r.popyt * 1.5 * (1 - 0.1 * N.g) * (v === 'czekamy' ? 0.7 : N.dobry ? 1.25 : 1)); N.sprz = sp; g.suma.sprz += sp; g.pam.egz += sp; g.kasa += Math.round(sp * 0.35); g.pam.noc = v === 'czekamy' ? 'czekamy' : N.dobry ? 'dobry' : 'zly'; zmienZau(g, 'a', v === 'czekamy' ? 1 : N.dobry ? 5 : -14); if (!N.dobry) g.pam.falsz.push([5, `${kand(v).im} wygrywa wybory`]); return ok();
    },
    poNocy(k) { if (!k.g.r.noc || !k.g.r.noc.tyt) return zle('Nagłówek jeszcze nie wybrany.'); rozlicz(k, `Wybory wygrywa ${kand(k.g.pam.gub).im}. Pierwszy telefon po zwycięstwie zadzwonił do nas, z pytaniem o wycinki.`, 'Kraj ma nową głowę, a my mamy kłopot.'); return ok(); },
    roznica: r => { const v = r.kan.map(id => r.pola[id]); return Math.max(...v) - Math.min(...v); },
    cele(k) { const r = k.g.r, c = KG.poz(k, ...ROWN), d = H5.roznica(r), N = r.noc; return [cSprz(k), { t: 'Różnica pól kandydatów', jest: d, cel: c, ok: d <= c && k.g.suma.num > 0, zle: d > c, tekst: `${d}, najwyżej ${c}`, p: d <= c ? 1 : c / d }, { t: 'Nagłówek nocy wyborczej', ok: !!(N && N.tyt && N.dobry), jest: 0, cel: 1, tekst: !N ? 'po kampanii' : !N.tyt ? 'liczą głosy' : N.dobry ? 'tak' : 'nie', zle: !!(N && N.tyt && !N.dobry) }]; }
  };

  // ---- 6: Podróbka ---------------------------------------------------------------------------------------------------------------------------------------------------------
  const GODZ6 = [8, 6, 5, 5], TRAF6 = [6, 8, 8, 8], CZASY = [['14 stycznia', 'bez liści', ['śnieg', 'słońce']], ['3 marca', 'bez liści', ['deszcz', 'słońce']], ['21 maja', 'zielone', ['słońce', 'deszcz']], ['9 lipca', 'zielone', ['słońce']], ['17 października', 'żółte', ['deszcz', 'słońce']], ['30 września', 'żółte', ['słońce']]];
  const MIEJSCA = ['Rynek w stolicy', 'Plac przy porcie', 'Dworzec Zachodni', 'Skwer Ministerstw', 'Targ w Jarzębinie'];
  const H6 = HAK[6] = {
    start(k) { const g = k.g, m = tasuj(k, SZYLDY.map((_, i) => i)); g.r = { nag: [], h: KG.poz(k, ...GODZ6), win: wybierz(k, PRACOWNIE).id, wsk: null, wskZle: [], os: {}, mj: MIEJSCA.map((n, i) => ({ n, flaga: rzut(k, 0, 2), szyld: [m[i], 0], okna: rzut(k, 2, 4), tram: wybierz(k, [3, 6, 8, 9]) })), uz: [], traf: 0, sad: 0, falsz: H6.ile(k) }; for (const p of KAND) g.r.os[p.id] = { pieprz: wybierz(k, ['lewy', 'prawy']), okul: rzut(k, 0, 2), krawat: wybierz(k, CECHOBR.krawat[1]), wpinka: wybierz(k, ['lewa', 'prawa']), obr: wybierz(k, ['tak', 'nie']) }; },
    ile: k => tasuj(k, [1, 1, 1, 1, 1, 1, 0, 0, 0, 0]),
    doplyw(k) { const g = k.g; if (g.zm === 0) g.r.h = KG.poz(k, ...GODZ6); if (g.zm < 2) H6.nagranie(k); },
    nagranie(k) {
      const g = k.g, r = g.r, i = r.nag.length; if (i >= 10) return; const f = r.falsz[i], ni = wybierz(k, NAGR.map((_, j) => j).filter(j => !r.uz.includes(j))), N = NAGR[ni], os = wybierz(k, KAND.map(x => x.id).filter(x => !r.nag.slice(-2).some(y => y.os === x))), mi = rzut(k, 0, 4), C = wybierz(k, CZASY), h = wybierz(k, [8, 9, 10, 14, 15, 16]), M = r.mj[mi]; r.uz.push(ni);
      const ka = Object.assign({ zegar: [h, wybierz(k, [0, 10, 20, 30, 40, 50])], cien: h < 12 ? 'lewo' : 'prawo', drzewo: C[1], pogoda: wybierz(k, C[2]), palce: 5, flaga: M.flaga, szyld: M.szyld.slice(), okna: M.okna, tram: M.tram }, r.os[os]); if (ka.pogoda !== 'słońce') ka.cien = null;
      const ob = JSON.parse(JSON.stringify(ka)), wsz = Object.keys(CECHOBR).filter(q => q !== 'cien' || ka.cien), W = PRACOWNIE.find(p => p.id === r.win), bl = [];
      if (f) { const z = tasuj(k, W.znaki.filter(q => wsz.includes(q))); bl.push(z[0]); if (z[1] && los(k) < 0.55) bl.push(z[1]); const in_ = tasuj(k, wsz.filter(q => !W.znaki.includes(q))); const n = los(k) < KG.poz(k, 0.8, 0.5, 0.35, 0.3) ? 2 : 1; for (const q of in_.slice(0, Math.max(n, 3 - bl.length - (los(k) < 0.5 ? 1 : 0)))) bl.push(q); } else if (los(k) < 0.45) bl.push(wybierz(k, ['krawat', 'okul', 'obr', 'tram']));
      for (const q of bl) ob[q] = H6.inny(k, q, ka[q]);
      const t = nowyTemat(k, Object.assign({}, N, { zn: [], nap: 'Nagranie zrobiono w pracowni, nie na ulicy.' }), { st: { k: kand(os).naz }, praw: f ? 0 : 1, pew: 0.5, zr: 'nagranie', zrn: 'Nagranie bez podpisu' }); t.praw = f ? 0 : 1; t.pew = 0.5; t.nag = i + 1; t.tekst = 0; t.prosb = 1;
      r.nag.push({ tem: t.id, os, mi, data: C[0], ka, ob, bl, zb: {}, werd: null, dow: 0, dz: g.dz, tyt: t.tyt.m });
    },
    inny(k, q, v) { if (q === 'zegar') return [(v[0] + rzut(k, 2, 5)) % 12 || 12, (v[1] + 30) % 60]; if (q === 'szyld') return [v[0], 1]; const w = q === 'flaga' ? [0, 1, 2] : CECHOBR[q][1]; return wybierz(k, w.filter(x => x !== v)); },
    zbadaj(k, i, q) { const g = k.g, r = g.r, N = r.nag[i]; if (g.faza !== 'dzien') return zle('Stół montażowy jest zamknięty.'); if (!N || N.zamk) return zle('Ta sprawa jest zamknięta.'); if (!CECHOBR[q] || N.ob[q] === null) return zle('Tego nie widać na nagraniu.'); if (N.zb[q] !== undefined) return zle('To już zbadane.'); if (r.h <= 0) return zle('Technik poszedł do domu. Wróci jutro.'); r.h--; N.zb[q] = N.bl.includes(q) ? 1 : 0; const n = Object.values(N.zb).filter(Boolean).length, t = g.tem.find(x => x.id === N.tem); if (n >= 2 && !N.dow) { N.dow = 1; N.werd = 'F'; if (t) { obal(k, t); for (const p of g.str.filter(p => p.id === t.id)) if (!miesci(t.tyt[p.ton], p.w, p.h)) p.ton = 'k'; } } return ok({ niezg: N.zb[q], dowod: N.dow && n === 2 }); },
    orzecz(k, i, v) { const g = k.g, N = g.r.nag[i]; if (g.faza !== 'dzien' || !N || N.zamk) return zle('Ta sprawa jest zamknięta.'); if (N.dow) return zle('Dowód już jest: nagranie jest fałszywe.'); if (!['P', 'F'].includes(v)) return zle('Nie ma takiego orzeczenia.'); N.werd = v; const t = g.tem.find(x => x.id === N.tem); if (t) t.pew = v === 'P' ? 0.8 : 0.2; return ok(); },
    wskaz(k, id) { const g = k.g, r = g.r; if (r.wsk) return zle('Pracownia jest już wskazana.'); if (!PRACOWNIE.some(p => p.id === id) || r.wskZle.includes(id)) return zle('Tej pracowni nie da się wskazać.'); if (r.wskZle.length >= 2) return zle('Dwie pomyłki wystarczą. Adwokaci już piszą.'); if (id === r.win) { r.wsk = id; g.pam.prac = id; zmienZau(g, 'a', 3); return ok({ traf: 1 }); } r.wskZle.push(id); zmienZau(g, 'a', -6); g.kasa -= Math.round(2500 * KG.sila(k)); return ok({ traf: 0 }); },
    druk(k, W) { const g = k.g; for (const N of g.r.nag) { if (N.zamk) continue; const t = g.tem.find(x => x.id === N.tem); if (!t || t.druk || g.dz + 1 - t.od >= 2 || N.dz < g.dz || g.dz === g.dni) { N.zamk = 1; g.r.sad++; N.traf = N.werd && (N.werd === 'F') === !!g.r.falsz[g.r.nag.indexOf(N)] ? 1 : 0; g.r.traf += N.traf; W.wies.push([`Nagranie „${N.tyt}” było ${g.r.falsz[g.r.nag.indexOf(N)] ? 'fałszywe' : 'prawdziwe'}. ${N.werd ? N.traf ? 'Nasze orzeczenie się potwierdziło' : 'Orzekliśmy odwrotnie' : 'Nie orzekliśmy nic'}`, N.traf ? 1 : -1]); if (t && !t.druk) g.tem = g.tem.filter(x => x !== t); } } },
    koniec: k => rozlicz(k, 'Pracownia zmieniła szyld i branżę. Teraz robi pocztówki, też z sześcioma palcami.', 'Kraj nie wie, co widział.'),
    cele(k) { const r = k.g.r, c = KG.poz(k, ...TRAF6); return [{ t: 'Trafne orzeczenia o nagraniach', jest: r.traf, cel: c, ok: r.traf >= c, zle: r.sad - r.traf > 10 - c }, { t: 'Fałszująca pracownia wskazana', jest: r.wsk ? 1 : 0, cel: 1, ok: !!r.wsk, zle: r.wskZle.length > 0, tekst: r.wsk ? 'tak' : `pomyłki: ${r.wskZle.length} z 2` }, cSprz(k)]; }
  };

  // ---- 7: Fuzja --------------------------------------------------------------------------------------------------------------------------------------------------------------
  const BIUREK = [10, 9, 9, 8], CELB = [0.38, 0.4, 0.41, 0.41], BUDZET = [1.2, 1, 0.92, 0.85];
  const H7 = HAK[7] = {
    start(k) { const g = k.g; g.faza = 'akcje'; g.kasa = Math.round(g.kasa * BUDZET[KG.POZIOMY[k.poz].nr] / 100) * 100; g.r = { dzien: 1, rozm: 2, ak: {}, cel: null, kup: 0, ob: [], zlam: 0 }; for (const a of AKCJ) g.r.ak[a.id] = { st: null, cena: Math.round(a.proc * rzut(k, 900, 1300) / 100) * 100, kol: 0 }; H7.cel(k); },
    cel(k) { const r = k.g.r, ich = AKCJ.filter(a => r.ak[a.id].st === 'ich').reduce((s, a) => s + a.proc, 0), l = AKCJ.filter(a => !r.ak[a.id].st && ich + a.proc <= 40); r.cel = l.length ? wybierz(k, l).id : null; },
    moje: k => AKCJ.filter(a => k.g.r.ak[a.id].st === 'nasz').reduce((s, a) => s + a.proc, 0),
    rozmowa(k, id, typ) {
      const g = k.g, r = g.r, A = AKCJ.find(a => a.id === id), X = r.ak[id]; if (g.faza !== 'akcje') return zle('Zebranie już się odbyło.'); if (!A || X.st) return zle('Te akcje są już sprzedane.'); if (typ === 'kolacja') { if (X.kol) return zle('Druga kolacja byłaby podejrzana.'); X.kol = 1; X.cena = Math.round(X.cena * 0.78 / 100) * 100; }
      else { if (typ === 'obietnica' && !A.ob) return zle('Tu liczą się tylko pieniądze.'); const c = typ === 'obietnica' ? Math.round(X.cena * 0.5 / 100) * 100 : X.cena; if (g.kasa < c) return zle('Za mało pieniędzy.'); g.kasa -= c; X.st = 'nasz'; X.za = c; if (typ === 'obietnica') { r.ob.push(A.ob); X.ob = 1; if (A.ob === 'druk') g.obDruk = 1; } if (r.cel === id) H7.cel(k); }
      r.rozm--; let zab = null; if (!r.rozm) { if (r.cel && r.kup < 3) { r.ak[r.cel].st = 'ich'; zab = r.cel; r.kup++; } r.dzien++; r.rozm = 2; H7.cel(k); if (r.kup >= 3) r.cel = null; if (r.dzien > 4 && H7.moje(k) < 51) KG.porazka(k, 'Kurier ma nowego właściciela. Przysłał kosz owoców i kartkę „następnym razem”.'); } return ok({ zab });
    },
    zebranie(k) { const g = k.g; if (g.faza !== 'akcje') return zle('Zebranie już się odbyło.'); if (H7.moje(k) < 51) return zle('Potrzeba 51% akcji.'); g.faza = 'kadry'; g.r.kad = g.lud.map(p => p.id).concat(KURIER.map(p => p.id)); return ok(); },
    biurek: k => BIUREK[KG.POZIOMY[k.poz].nr],
    kadry(k, zost) {
      const g = k.g; if (g.faza !== 'kadry') return zle('Listy płac są zamknięte.'); zost = zost.filter(id => g.r.kad.includes(id)); if (zost.length < 4) return zle('Czworo to minimum na dwie gazety.'); if (zost.length > H7.biurek(k)) return zle(`Biurek jest ${H7.biurek(k)}.`); const zw = g.r.kad.filter(id => !zost.includes(id)), nasi = zw.filter(id => !OSOBA[id].kur).length, ich = zw.length - nasi;
      g.lud = zost.map(id => g.lud.find(p => p.id === id) || nowaOsoba(id)); for (const p of g.lud) p.mor = ogr(p.mor - (p.kur ? Math.floor(ich / 3) : nasi ? 1 : 0), 1, 5); g.pam.zwol = zw; g.kasa -= zw.length * 500; g.faza = 'dzien'; g.dz = 1; g.zm = 0; H7.stale(k); reklamy(k); doplyw(k); return ok();
    },
    stale(k) { const g = k.g; g.obo = []; for (const o of g.r.ob) if (['portret', 'felieton', 'piwo'].includes(o)) { const w = { portret: [2, 2], felieton: [3, 2], piwo: [4, 1] }[o]; g.obo.push({ id: idn(g, 'o'), typ: o, s: 'b', w: w[0], h: w[1] }); } },
    zlamane(k, P) { const g = k.g, l = []; for (const o of g.r.ob) { const x = g.obo.find(y => y.typ === o), p = x && P.find(q => q.id === x.id); if (['portret', 'piwo'].includes(o) && !p) l.push(o); if (o === 'felieton' && (!p || p.y + p.h > 4)) l.push(o); if (o === 'sport' && P.filter(q => q.s === 'b' && q.id[0] === 't' && rzecz(g, q.id).dz === 'sport').reduce((a, q) => a + q.w * q.h, 0) < 6) l.push(o); if (o === 'cisza' && P.some(q => { const t = q.id[0] === 't' && rzecz(g, q.id); return t && t.szk === 'bank' && !t.obal; })) l.push(o); } return l; },
    uwagi(k, s, P, uw) { const g = k.g; for (const o of H7.zlamane(k, g.str)) if (s === 'b' || o === 'cisza') { const A = AKCJ.find(a => a.ob === o); uw.push({ typ: 'obietnica', t: `Obietnica (${A.im}): ${A.obt}`, ids: [] }); } if (s === 'b') { const d = g.str.filter(p => p.s === 'a' && p.id[0] === 't' && P.some(q => q.id === p.id)); if (d.length) uw.push({ typ: 'dubel', t: 'Ten sam temat w obu gazetach', ids: d.map(p => p.id) }); } },
    druk(k, W) { const g = k.g; for (const o of H7.zlamane(k, g.str)) { const A = AKCJ.find(a => a.ob === o), c = A.proc * 60; g.r.zlam++; g.kasa -= c; zmienZau(g, 'b', -1.5); W.kasa.push([`Złamane słowo: ${A.im}`, -c]); W.wies.push([`${A.im}: „Inaczej się umawialiśmy”.`, -1]); } g.pam.zlam = g.r.zlam; },
    koniec: k => rozlicz(k, 'Dwie redakcje mają teraz jeden czajnik. Kolejka do niego jest wspólna i zgodna.', 'Dwie gazety w jednym budynku i w obu za cicho.'),
    cele(k) { const g = k.g, m = H7.moje(k), c = celSp(k), b = Math.round(c * CELB[KG.POZIOMY[k.poz].nr] / 100) * 100; return g.faza === 'akcje' ? [{ t: 'Akcje Kuriera (%)', jest: m, cel: 51, ok: m >= 51 }, cKasa(k)] : [Object.assign(cSprz(k), { t: 'Sprzedaż obu gazet' }), { t: 'W tym Kurier', jest: g.suma.sprzB, cel: b, ok: g.suma.sprzB >= b }, cKasa(k)]; }
  };

  // ---- 8: Kto wybiera wiadomości ----------------------------------------------------------------------------------------------------------------------------------------
  const PCHA = { mag: 'Vandrey', czy: 'Czytelnicy', red: 'Redakcja', rek: 'Reklamodawcy' }, DROGI = { mag: 'Sprzedaż Vandreyowi', czy: 'Spółdzielnia czytelników', red: 'Fundacja redakcji', rek: 'Zostaje przy tobie' };
  const PROGI = { mag: [75, 95, 100, 105], czy: [58, 74, 78, 82], red: [100, 130, 137, 143], rek: [0.85, 1, 1.05, 1.1] };
  const H8 = HAK[8] = {
    start(k) { const g = k.g, P = g.pam; g.r = { sz: { mag: 0, czy: 0, red: 0, rek: 0 }, dlug: Math.round(22000 * PROGI.rek[KG.POZIOMY[k.poz].nr] / 500) * 500, onas: 0, wyb: null, grz: H8.grzechy(P) }; },
    grzechy(P) { const l = []; if (P.falsz.length) l.push(`${P.falsz.length} ${KG.odmiana(P.falsz.length, 'nieprawdziwy tekst', 'nieprawdziwe teksty', 'nieprawdziwych tekstów')}, na przykład „${P.falsz[P.falsz.length - 1][1]}”`); if (P.przem.length) l.push(`przemilczane za pieniądze albo wywiad: „${P.przem[P.przem.length - 1][1]}”`); if (P.ugoda) l.push('przeprosiny za śledztwo, które było prawdziwe'); if (P.cisza) l.push('złamana cisza wyborcza'); if (P.noc === 'zly') l.push('ogłoszony zły zwycięzca wyborów'); if (P.zlam) l.push(`złamane obietnice wobec akcjonariuszy: ${P.zlam}`); if (P.zwol && P.zwol.length > 3) l.push(`${P.zwol.length} ${KG.odmiana(P.zwol.length, 'osoba zwolniona', 'osoby zwolnione', 'osób zwolnionych')} po fuzji`); return l; },
    temat(k, wl) { const p = wl ? 'red' : KG.zWag(k, [['mag', 0.3], ['czy', 0.32], ['rek', 0.18], ['red', 0.2]]); return { pch: p, tekst: p === 'mag' ? 6 : 0, plus: p === 'red' ? 1 : 0 }; },
    doplyw(k) {
      const g = k.g, r = g.r; for (const t of g.tem) if (t.pch && !t.pokazany) { t.pokazany = 1; if (t.pch === 'mag') { t.zrn = 'Biuro prasowe Vandreya'; if (t.szk === 'vandrey') t.szk = null; } if (t.pch === 'czy') t.zrn = 'List od czytelnika'; if (t.pch === 'rek') t.kwp = Math.round(13 * sk(k)); }
      if (g.dz === 4 && g.zm === 0 && r.grz.length) { const t = nowyTemat(k, { dz: 'miasto', waga: 5, r: 'Nasze błędy: lista, którą robimy sami', m: 'Tu się myliliśmy', k: 'NASZE GRZECHY!', p: 'Czy wolno nam wierzyć?', lead: `Na liście: ${r.grz.slice(0, 2).join('; ')}.`, nap: '' }, { praw: 1, pew: 1, zr: 'redakcja', nasz: 1, tekst: 4, sw: 2, pch: 'red' }); t.onas = 1; t.pokazany = 1; t.zrn = 'Reporterka Nina Abara, pytania na piśmie'; }
    },
    druk(k, W) {
      const g = k.g, r = g.r, zf = zaufanie(g) / 58, mo = sr(g.lud.map(p => p.mor)) / 3; let o = 0; for (const p of g.str.filter(p => p.id[0] === 't')) { const t = rzecz(g, p.id), pw = p.w * p.h; if (!t.pch) continue; if (t.onas) o = pw; r.sz[t.pch] = zaokr(r.sz[t.pch] + pw * (t.pch === 'czy' ? ogr(zf, 0.5, 1.3) : t.pch === 'red' ? ogr(mo, 0.6, 1.4) : 1), 1); if (t.pch === 'rek') { g.kasa += t.kwp * pw; W.kasa.push(['Tekst sponsorowany', t.kwp * pw]); zmienZau(g, 'a', -0.05 * pw); } if (t.pch === 'mag') zmienZau(g, 'a', -0.06 * pw); }
      if (o) { r.onas = o >= 8 ? 1 : 2; if (o >= 8) { zmienZau(g, 'a', 6); W.wies.push(['Nina Abara cytuje naszą listę i dopisuje jedno zdanie: „Przyznali się sami”', 1]); } } if (g.dz === 5 && r.grz.length && r.onas !== 1) { const d = 2 + r.grz.length * 1.5; zmienZau(g, 'a', -d); r.onas = r.onas || 3; W.wies.push([`Nina Abara publikuje listę za nas: ${r.grz[0]}`, -1]); }
    },
    gotowe(k) { const g = k.g, r = g.r, n = KG.POZIOMY[k.poz].nr, l = []; for (const q of ['mag', 'czy', 'red']) if (r.sz[q] >= PROGI[q][n]) l.push(q); if (g.dz >= g.dni && g.kasa >= r.dlug) l.push('rek'); return l; },
    koniec(k) { const C = H8.cele(k); if (C.some(c => !c.ok)) rozlicz(k, '', 'Dług przyszedł w poniedziałek, z kwiatami dla sekretariatu.'); else k.g.faza = 'wybor'; },
    wybierz(k, d) { const g = k.g; if (g.faza !== 'wybor') return zle('Jeszcze nie czas.'); if (!H8.gotowe(k).includes(d)) return zle('Ta droga jest zamknięta.'); g.r.wyb = d; g.pam.droga = d; const m = medalZ(g.suma.sprz / celSp(k)); g.pam.onas = g.r.onas; KG.wygrana(k, Math.min(3, m + (H8.gotowe(k).length >= 3 ? 1 : 0)), { mag: 'Umowę podpisano piórem, które kosztowało więcej niż pierwsza drukarnia.', czy: 'Głosowanie trwało cztery godziny. Trzy z nich zajęła krzyżówka.', red: 'Statut ma jedną stronę. Halina wykreśliła z niego dwa przymiotniki.', rek: 'Dług spłacono w drobnych. Kasjer liczył do wieczora.' }[d]); return ok(); },
    cele(k) { const g = k.g, r = g.r, n = KG.POZIOMY[k.poz].nr, go = H8.gotowe(k), p = Math.max(...['mag', 'czy', 'red'].map(q => r.sz[q] / PROGI[q][n]), g.kasa / r.dlug); return [{ t: 'Gotowe drogi dla gazety', jest: go.length, cel: 1, tekst: `${go.length}, wystarczy 1`, ok: go.length > 0, p: Math.min(1, Math.max(0, p)) }, cSprz(k), cZau(k, L.zau[8][n])]; }
  };

  // ============================================================================ KAMPANIA ====================================================================
  function nowa(k) {
    const g = k.g = { nid: 0, dz: 1, dni: 5, zm: 0, zmian: 4, faza: 'dzien', kasa: 0, lud: [], tem: [], rek: [], zap: [], spr: [], obo: [], str: [], strony: ['a'], cz: { a: {} }, zr: {}, wpl: {}, not: [], rano: null, ukr: [], ciag: [], uz: {}, dzien: [], kand: [], miejsc: 0, ryw: [], czolDz: { a: null, b: null }, nakl: 0, suma: {}, r: {}, tvDoch: 0,
      pam: { falsz: [], przem: [], zatr: [], odesz: [], zwol: [], czol: [], szk: {}, rek: ['', 0, 1], numery: 0, egz: 0, premia: 0, zlam: 0 } };
    g.lud = [nowaOsoba('halina'), nowaOsoba('dalia')];
    for (const q of GID) g.cz.a[q] = { n: GRUPY[q].ile, naw: 0.16, zau: 50, kup: 0 };
    if (k.wybor === 'glos') { g.cz.a.sen.zau += 9; g.cz.a.rod.zau += 9; } if (k.wybor === 'goniec') { g.cz.a.fab.zau += 6; g.cz.a.mlo.zau += 6; } if (k.wybor === 'zwierciadlo') { g.cz.a.urz.zau += 8; g.cz.a.kup.zau += 8; }
    const w = tasuj(k, [0.95, 0.92, 0.88, 0.8, 0.72, 0.62, 0.5, 0.42, 0.34, 0.28, 0.24, 0.78]); Object.keys(ZRODLA).forEach((z, i) => { if (z === 'agencja' || z === 'redakcja') { g.zr[z] = { r: z === 'agencja' ? 0.95 : 0.88, tr: z === 'agencja' ? 18 : 7, fa: z === 'agencja' ? 1 : 1 }; return; } const r = w[i], Z = g.zr[z] = { r, tr: 0, fa: 0 }; for (let j = 0; j < 3; j++) if (los(k) < r) Z.tr++; else Z.fa++; });
    for (const q in WPLYW) g.wpl[q] = { zly: 0 };
  }
  function zacznij(k) {
    const g = k.g, nr = k.nr, S = L.skala[nr] || L.skala[3], P = g.pam, H = HAK[nr];
    if (nr > 1) { const mn = 1 + 0.04 * P.premia; g.kasa = Math.round(L.kasa[nr] * [1.25, 1, 0.9, 0.85][KG.POZIOMY[k.poz].nr] * mn / 10) * 10; } else g.kasa = L.kasa[1];
    g.dz = 1; g.zm = 0; g.dni = L.dni[nr]; g.zmian = L.zmian[nr] || 4; g.faza = 'dzien'; Object.assign(g, { tem: [], rek: [], zap: [], spr: [], obo: [], str: [], not: [], ukr: [], ciag: [], rano: null, dzien: [], nakl: 0, strony: ['a'], obDruk: 0, r: {}, depDz: 0, koszt: 0 }); g.suma = { sprz: 0, sprzB: 0, falsz: 0, prawd: 0, naj: 0, num: 0, brakSpr: 0 }; g.czolDz = { a: null, b: null };
    for (const q of GID) { const c = g.cz.a[q]; c.n = Math.round(GRUPY[q].ile * S); c.zau = zaokr(50 + (c.zau - 50) * 0.6, 1); c.naw = zaokr(ogr(c.naw, 0.12, 0.45), 3); c.kup = Math.round(c.kup * (L.skala[nr] || 1) / (L.skala[nr - 1] || L.skala[nr] || 1)); } delete g.cz.b;
    if (nr === 5) g.tvDoch = Math.round((P.tv || 60) * 6); if (nr === 7) { g.strony = ['a', 'b']; g.cz.b = {}; const w = { sen: 0.6, rod: 0.7, kup: 0.4, fab: 1.3, mlo: 1.2, urz: 0.3 }; for (const q of GID) { g.cz.b[q] = { n: Math.round(GRUPY[q].ile * S * w[q]), naw: 0.25, zau: 42, kup: 0 }; g.cz.a[q].n = Math.round(g.cz.a[q].n * 0.72); } }
    g.ryw = { 1: ['kurier'], 2: ['kurier', 'zakladowy'], 3: ['kurier', 'zakladowy'], 4: [], 5: ['kurier', 'stoleczny', 'ekspres'], 6: ['kurier', 'stoleczny', 'ekspres'], 7: ['stoleczny', 'ekspres'], 8: ['stoleczny', 'ekspres'] }[nr];
    for (const p of g.lud) { p.zad = null; p.mor = Math.max(p.mor, 2); }
    while (g.lud.length < Math.min(nr + 1, 4)) g.lud.push(nowaOsoba(tasuj(k, LUDZIE.filter(p => !g.lud.some(x => x.id === p.id))).map(p => p.id)[0]));
    g.miejsc = [1, 2, 3, 5].includes(nr) ? 1 : 0; const zajeci = new Set(g.lud.map(p => p.id).concat(P.odesz, P.zwol)); g.kand = g.miejsc ? tasuj(k, LUDZIE.filter(p => !zajeci.has(p.id))).slice(0, 3).map(p => p.id) : [];
    if (H.start) H.start(k); if (g.faza === 'dzien') { reklamy(k); doplyw(k); }
  }
  function epilog(k) {
    const g = k.g, P = g.pam, im = id => OSOBA[id].im, W = WINIETY[k.wybor] || WINIETY.glos, l = [];
    l.push({ mag: `Pierwszą stronę „${W}” wybiera od dziś Cornelius Vandrey, z leżaka. Dzwoni o dziesiątej i mówi, co się wydarzyło.`, czy: `„${W}” należy do czytelników. Na walnym zebraniu było ich czterystu i każdy miał własną czołówkę.`, red: `„${W}” należy do ludzi, którzy ją piszą. Kłócą się o każdy tytuł i nikt nie może ich zwolnić.`, rek: `„${W}” zostaje przy tobie. Dług jest spłacony, a o 23:00 nadal trzeba zdecydować samodzielnie.` }[P.droga] || `„${W}” wychodzi dalej.`);
    l.push(P.sad === 2 ? 'Wyrok w sprawie śledztwa wisi w toalecie redakcji, w ramce.' : P.ugoda ? 'Przeprosiny za śledztwo wycięto z archiwum. Został prostokąt po nożyczkach.' : 'Sprawę z procesu studenci czytają na trzecim roku, razem z listą naszych błędów.');
    if (P.gub) l.push(`${kand(P.gub).im} rządzi krajem i czyta nas do kawy.${P.noc === 'zly' ? ' Numer z innym zwycięzcą kosztuje na aukcji trzy pensje.' : P.noc === 'dobry' ? ' Nagłówek z tamtej nocy był prawdziwy, zanim policzono głosy.' : ''}`);
    l.push(P.falsz.length ? `Nieprawdziwych tekstów było ${P.falsz.length}. Najczęściej wspominany: „${P.falsz[0][1]}”.` : 'Przez całą kampanię nie poszedł do druku ani jeden nieprawdziwy tekst. Nikt w to nie wierzy.');
    if (P.przem.length) l.push(`O temacie „${P.przem[0][1]}” ktoś jednak napisał. Nie my.`); if (P.zlam > 2) l.push('Akcjonariusze Kuriera nie odpowiadają na ukłony.');
    const zost = g.lud.filter(p => P.zatr.includes(p.id) || p.id === 'halina' || p.id === 'dalia').slice(0, 2).map(p => p.im); if (zost.length) l.push(`${zost.join(' i ')} ${zost.length > 1 ? 'siedzą' : 'siedzi'} przy tych samych biurkach.`); if (P.zwol.length) l.push(`${im(P.zwol[0])} ${plec(OSOBA[P.zwol[0]], 'otworzył', 'otworzyła')} własną gazetę. Ma osiem stron.`);
    if (P.rek[1]) l.push(`Najlepiej sprzedany numer: ${egz(P.rek[1])}${P.rek[0] ? `, z czołówką „${P.rek[0]}”` : ''}.`); return l.join(' ');
  }
  const cele = k => HAK[k.nr].cele(k);
  function kontrola(k) {
    const g = k.g; for (const p of g.str) { if (p.x < 0 || p.y < 0 || p.x + p.w > KOL || p.y + p.h > RZ) return 'Tekst poza stroną'; if (g.str.some(q => q !== p && nachodzi(p, q))) return 'Teksty nachodzą na siebie'; if (!rzecz(g, p.id)) return 'Na stronie jest nieistniejący tekst ' + p.id; }
    for (const s in g.cz) for (const q in g.cz[s]) { const c = g.cz[s][q]; if (c.zau < 0 || c.zau > 100 || c.naw < 0 || c.naw > 1) return `Zła grupa ${q}`; } if (g.lud.length < 2) return 'Za mało ludzi'; if (k.nr === 4) for (const d of ['po', 'so']) for (const w of g.r.plan[d]) { const b = H4.moze(k, d, w.p, w.s); if (b) return 'Ramówka: ' + b; } return null;
  }

  // ============================================================================ BOT =============================================================================
  // Gra jak uważny człowiek: widzi to samo co gracz (pewność, prognozę sprzedaży, wycinki), nie zagląda do prawdy.
  const ryz = t => (t.pew >= 0.97 ? 0 : 1 - t.pew);
  function wart(k, t) { const g = k.g, st = k.nr === 5 && t.kan ? (g.dz === g.dni ? 0 : 1 + ogr((sr(g.r.kan.map(id => g.r.pola[id])) - g.r.pola[t.kan]) / 12, -0.9, 1)) : 1; let v = t.waga * swieze(g, t) * (t.wyszlo ? 0.5 : 1) * st * (g.czolDz.a === t.dz ? 0.95 : 1); if (k.nr === 8 && t.pch) v *= t.pch === g.r.cel8 ? 1.45 : t.pch === 'mag' ? 0.8 : 1; if (t.wyp && !t.wyp.werd) v *= t.wyp.arch ? 1 : 2.2; if (t.spec) v = 99; if (t.szk && k.nr === 7 && t.szk === 'bank' && g.r.ob.includes('cisza') && !t.obal) v = 0; return v * (1 - Math.min(1, ryz(t) * 2.1)); }
  function zlozStrone(k, s, proby) {
    const g = k.g, dost = [], cz = g.r.cel8 === 'rek' ? 3 : g.kasa < koszty(k) * 2 ? 1.6 : 0.5; for (const id of g.str.filter(p => p.s === s).map(p => p.id)) zdejmij(k, id, s);
    const stale = g.obo.filter(o => o.s === s); for (const t of g.tem) { if (maxPol(t) < 2) continue; const v = wart(k, t); if (v <= 0.4 || (t.nag && t.pew < 0.7) || (s === 'b' && g.str.some(p => p.id === t.id))) continue; dost.push([t.id, v]); } dost.sort((a, b) => b[1] - a[1]);
    let naj = null, najW = -1e9; const minP = {};
    for (let n = 0; n < proby; n++) {
      g.str = g.str.filter(p => p.s !== s); for (const o of stale) { const y = o.typ === 'felieton' ? 2 : RZ - o.h; for (let x = 0; x <= KOL - o.w; x++) if (poloz(k, o.id, { s, x, y: ogr(y, 0, RZ - o.h), w: o.w, h: o.h }).ok) break; }
      const kol = dost.slice(0, 9).map(([id, v]) => [id, v * (0.7 + los(k) * 0.6)]).sort((a, b) => b[1] - a[1]); for (const x of g.spr.filter(x => x.s === s)) kol.splice(2, 0, [x.id, 1]); const rk = g.rek.filter(r => !g.str.some(p => p.id === r.id)).map(r => [r.id, r.kw * (0.7 + los(k) * 0.6)]).sort((a, b) => b[1] - a[1]).slice(0, cz > 1 ? 3 : 2); rk.forEach(r => kol.splice(ogr(2 + Math.floor(los(k) * 4), 0, kol.length), 0, r)); for (const z of g.zap) if (!g.str.some(p => p.id === z.id)) kol.push([z.id, 0]);
      for (const [id] of kol) {
        const t = id[0] === 't' ? rzecz(g, id) : null; let F = formaty(g, id); if (!F.length) continue; if (t) { const m = maxPol(t), c = Math.min(m, idealne(t) + 1); F = F.filter(f => f[0] * f[1] <= c && f[0] * f[1] >= Math.min(c, m) * 0.6); if (!F.length) F = formaty(g, id); } F = tasuj(k, F).slice(0, 4).sort((a, b) => b[0] * b[1] - a[0] * a[1]);
        for (const [w, h] of F) { const m = miejsce(g, id, s, w, h); if (!m) continue; let to; if (t) { to = null; let bv = -1; for (const q of ['r', 'm', 'k', 'p']) { if (!miesci(t.tyt[q], w, h)) continue; let v = 0; for (const x in g.cz[s]) v += g.cz[s][x].n * GRUPY[x].z[t.dz] * GRUPY[x].t[q]; v *= { r: 1.03, m: 1, k: 0.93 - ryz(t) * 0.6, p: 0.92 + ryz(t) * 0.5 }[q]; if (v > bv) { bv = v; to = q; } } if (!to) continue; } if (poloz(k, id, { s, x: m.x, y: m.y, w, h, ton: to }).ok) break; }
      }
      const o = ocena(k, s); let w = o.popyt + o.rekl * cz; for (const p of g.str) if (p.s === s && p.id[0] === 't') { const t = rzecz(g, p.id); w -= ryz(t) * p.w * p.h * o.popyt * 0.012; if (t.spec) w += 1e6; if (t.wyp) w += o.popyt * 0.03; if (k.nr === 5 && t.kan) { g.r.pola[t.kan] += p.w * p.h; } if (k.nr === 8 && t.pch === g.r.cel8) w += p.w * p.h * o.popyt * 0.012; if (t.onas && p.w * p.h >= 8) w += o.popyt * 0.2; }
      if (k.nr === 5) { const d = H5.roznica(g.r); w -= Math.max(0, d - KG.poz(k, ...ROWN) * 0.7) * o.popyt * 0.03; for (const p of g.str) { const t = p.id[0] === 't' && rzecz(g, p.id); if (t && t.kan) g.r.pola[t.kan] -= p.w * p.h; } } for (const u of o.uw) if (u.typ === 'obietnica') w -= o.popyt * 0.04;
      if (g.spr.some(x => x.s === s && !naStronie(g, x.id))) w -= o.popyt * 0.08; if (w > najW) { najW = w; naj = g.str.filter(p => p.s === s).map(p => Object.assign({}, p)); }
    } g.str = g.str.filter(p => p.s !== s).concat(naj || []);
  }
  function botPrzydzial(k) {
    const g = k.g, ost = g.zm === g.zmian - 1, wolni = () => g.lud.filter(p => !p.zad), daj = (f, typ, t) => { const l = wolni().filter(p => !mozeZlec(k, p.id, typ, t)).sort((a, b) => f(b) - f(a)); if (!l.length) return false; zlec(k, l[0].id, typ, t); return true; }; for (const p of g.lud) if (p.zad && p.zad.typ !== 'trop') p.zad = null;
    if (k.nr === 3) H3.bot(k, daj); if (k.nr === 5 && g.dz < g.dni) for (const t of g.tem.filter(t => t.wyp && !t.wyp.arch && g.dz - t.od < 2).slice(0, 2)) if (!ost) daj(p => -p.tempo, 'arch', t.id);
    if (k.nr > 1) { const l = g.tem.filter(t => !t.wyp && !t.nag && !t.obal && t.pew > 0.13 && t.pew < 0.88 && !(k.nr === 5 && t.kan && g.dz === g.dni)).sort((a, b) => b.waga * swieze(g, b) * (b.wyszlo ? 0.7 : 1) - a.waga * swieze(g, a) * (a.wyszlo ? 0.7 : 1)), n = Math.ceil(g.lud.length * (ost ? 0.25 : g.zm === 0 ? 0.6 : 0.45)); for (const t of l.slice(0, n)) if (t.waga >= 2) daj(p => trafnosc(k, p, t) * 10 - p.tempo, 'sprawdz', t.id); }
    const cel = 46 * (k.nr === 7 ? 2 : 1); let zapas = g.tem.reduce((a, t) => a + (wart(k, t) > 0.4 ? Math.min(maxPol(t), idealne(t)) : 0), 0); const l = g.tem.filter(t => !t.spec && wart(k, t) > 0.4 && !(t.nag && t.pew < 0.7)).sort((a, b) => wart(k, b) - wart(k, a));
    for (const t of l) { const id = Math.min(12, idealne(t)); let br = id - maxPol(t); if (br > 1 && !t.foto && t.waga >= 3 && t.tekst >= 6 && br <= 4 && daj(p => -p.tempo, 'foto', t.id)) { zapas += 4; continue; } let n = 0; while (br > 1 && n < 2 && zapas < cel + 8) { const p = wolni().sort((a, b) => polaZa(k, b, t) - polaZa(k, a, t))[0]; if (!p || !zlec(k, p.id, 'pisz', t.id).ok) break; const q = polaZa(k, p, t); br -= q; zapas += q; n++; } }
    for (const t of l) if (!t.foto && t.waga >= 3 && t.tekst >= 4) daj(p => -p.tempo, 'foto', t.id); if (!ost) while (wolni().length) if (!daj(() => 1, 'teren')) break;
  }
  const PROBY = 14;                                                                  // tyle układów strony przymierza bot, mniej więcej jak cierpliwy człowiek
  function botDzien(k) {
    const g = k.g; if (g.miejsc && g.kand.length) zatrudnij(k, g.kand.slice().sort((a, b) => OSOBA[b].tempo + OSOBA[b].nos * 4 - OSOBA[a].tempo - OSOBA[a].nos * 4)[0]); if (k.nr === 8) { const n = KG.POZIOMY[k.poz].nr, zost = g.dni - g.dz + 1; g.r.cel8 = g.r.cel8 || 'czy'; const q = ['czy', 'red'].sort((a, b) => g.r.sz[b] / PROGI[b][n] - g.r.sz[a] / PROGI[a][n]); if (g.dz > 2) g.r.cel8 = q[0]; }
    let str = 0; while (g.zm < g.zmian && str++ < 9) { botDecyzje(k); botPrzydzial(k); dalej(k); } botDecyzje(k); if (g.kasa > koszty(k) * 3 && g.tem.reduce((a, t) => a + maxPol(t), 0) < 38) depesza(k);
    for (const n of g.not) if (!n.st) { const t = g.tem.find(x => x.id === n.tem); prosba(k, n.id, !!(t && n.kan === undefined && wart(k, t) < 1.2)); if (n.st === 1 && t) t.pew = Math.min(t.pew, 0.3); }
    for (const s of g.strony) zlozStrone(k, s, PROBY); g.nakl = 1; druk(k);
  }
  function botDecyzje(k) {
    const g = k.g; if (k.nr === 3) H3.botZdania(k); if (k.nr === 5) for (const t of g.tem.filter(t => t.wyp && t.wyp.arch && !t.wyp.werd)) { const traf = los(k) < 0.9; H5.werdykt(k, t.id, traf ? t.wyp.odp : wybierz(k, ['P', 'N', 'K'].filter(x => x !== t.wyp.odp))); }
    if (k.nr === 6) { const r = g.r; for (let i = 0; i < r.nag.length; i++) { const N = r.nag[i]; if (N.zamk || N.dow || N.oglad) continue; N.oglad = 1; const l = Object.keys(CECHOBR).filter(q => N.ob[q] !== null), pod = l.filter(q => los(k) < (N.bl.includes(q) ? 0.72 : 0.09)); for (const q of pod) if (!N.dow && r.h > 0) H6.zbadaj(k, i, q); if (!N.dow) { const n = Object.values(N.zb).filter(Boolean).length; H6.orzecz(k, i, n >= 1 && pod.length > Object.keys(N.zb).length ? 'F' : 'P'); } }
      if (g.dz >= g.dni - 1 && !r.wsk && r.wskZle.length < 2 && g.zm >= 2) { const licz = {}; for (const N of r.nag.filter(N => N.werd === 'F')) for (const q in N.zb) if (N.zb[q]) licz[q] = (licz[q] || 0) + 1; const l = PRACOWNIE.filter(p => !r.wskZle.includes(p.id)).map(p => [p.id, p.znaki.reduce((a, q) => a + (licz[q] || 0), 0)]).sort((a, b) => b[1] - a[1]); if (g.dz === g.dni || l[0][1] >= l[1][1] + 2) H6.wskaz(k, l[0][0]); if (g.dz === g.dni && !r.wsk && l[1] && r.wskZle.length < 2) H6.wskaz(k, l[1][0]); } }
  }
  H3.bot = (k, daj) => { const g = k.g, R = g.r, S = SPRAWY[R.sp]; const l = Object.keys(R.tr).filter(q => R.tr[q].st === 1 && !g.lud.some(p => p.zad && p.zad.t === q)).sort((a, b) => R.tr[a].zos - R.tr[b].zos), zn = g.lud.filter(p => p.zad && p.zad.typ === 'trop').length, n = g.dz <= 3 ? 3 : 2; for (const q of l.slice(0, Math.max(0, n - zn))) daj(p => -p.tempo, 'trop', q); if (g.dz >= 2) for (const q of Object.keys(R.tr).filter(q => S.tr[q][0] === 'swi' && R.tr[q].st === 2 && !R.tr[q].pod).slice(0, 2)) daj(p => p.nos, 'podpis', q); };
  H3.botZdania = k => { const g = k.g, R = g.r; if (R.wyd) { if (R.ugoda === -1) H3.ugodaNie(k); return; } SPRAWY[R.sp].zd.forEach((z, i) => { const m = H3.razem(k, i), zlych = Object.keys(R.tr).some(q => H3.moc(k, q, i) < 0); H3.zdanie(k, i, zlych ? 0 : m >= 5 ? 2 : m >= 2 ? 1 : 0); }); if (!R.nadal && (H3.sila(k) >= KG.poz(k, ...SILA3) * 1.3 && g.dz >= 3 || g.dz >= 5)) H3.doSkladu(k); };
  H3.botSad = k => { const Q = k.g.r.sad; let naj = null, nw = -1; const D = H3.dowody(k), S = SPRAWY[k.g.r.sp]; for (let n = 0; n < 120; n++) { Q.at.forEach(a => { a.dow = []; }); for (const q of tasuj(k, D)) { const l = Q.at.map((a, i) => i).filter(i => S.tr[q][4][Q.at[i].i] && H3.suma(k, i) < Q.at[i].prog); if (l.length) H3.przydziel(k, q, wybierz(k, l)); } const w = Q.at.reduce((s, a, i) => s + (H3.suma(k, i) >= a.prog ? a.kw : 0), 0); if (w > nw) { nw = w; naj = Q.at.map(a => a.dow.slice()); } } Q.at.forEach((a, i) => { a.dow = naj[i]; }); H3.wyrok(k); H3.poWyroku(k); };
  function botTv(k) {
    const g = k.g, r = g.r, ws = () => { const B = H4.bilans(k), net = B.rek - B.ko - B.st - B.kary.reduce((a, x) => a + x[1], 0); return B.wid * 100 + Math.min(B.wie, TV.wie[KG.POZIOMY[k.poz].nr] * 1.15) * 60 + net * (r.tyg === TV.tyg ? 0.04 : g.kasa < 6000 ? 0.8 : 0.3) - 5 * Math.max(0, 400 - g.kasa - net); }; r.prez = g.lud.slice().sort((a, b) => H4.glos(k, b.id) - H4.glos(k, a.id))[0].id;
    if (r.tyg < TV.tyg) for (const o of r.of.slice().sort((a, b) => PROG[b.id].sila - PROG[a.id].sila)) if (PROG[o.id].sila >= 4 && g.kasa - o.cena > 7000 && r.lic.length < 17) H4.kup(k, o.id);
    let w = ws(); for (let n = 0; n < 260; n++) { const st = JSON.stringify(r.plan), d = los(k) < 0.65 ? 'po' : 'so', p = wybierz(k, r.lic), P = PROG[p], s = rzut(k, 0, TV.sl - P.dl), x = los(k); if (x < 0.15 && r.plan[d].length) { const y = wybierz(k, r.plan[d]); H4.reklama(k, d, y.p, rzut(k, 0, 2)); } else { r.plan[d] = r.plan[d].filter(y => y.p !== p && (y.s + PROG[y.p].dl <= s || s + P.dl <= y.s)); if (!H4.wstaw(k, d, p, s).ok) { r.plan = JSON.parse(st); continue; } } const v = ws(); if (v >= w) w = v; else r.plan = JSON.parse(st); }
    H4.tydzien(k);
  }
  function botAkcje(k) {
    const g = k.g, r = g.r, m = H7.moje(k); if (m >= 51) { H7.zebranie(k); return; } const l = AKCJ.filter(a => !r.ak[a.id].st), koszt = { portret: 3000, felieton: 4500, piwo: 3000, sport: 1500, cisza: 1200, druk: 2500 }; let naj = null; const n = l.length;
    for (let b = 1; b < 1 << n; b++) { let p = m, c = 0, t = 0; const op = []; for (let i = 0; i < n; i++) if (b >> i & 1) { const a = l[i], X = r.ak[a.id], ob = a.ob && X.cena * 0.5 > koszt[a.ob]; p += a.proc; t++; c += ob ? X.cena * 0.5 + koszt[a.ob] * 0.6 : X.cena; op.push([a.id, ob ? 'obietnica' : 'gotowka', a.id === r.cel ? 9 : a.proc / 10]); } if (p >= 51 && t <= (4 - r.dzien) * 2 + r.rozm) { const w = c + t * 800; if (!naj || w < naj.w) naj = { w, op }; } }
    if (!naj) { const a = l.sort((a, b) => b.proc - a.proc)[0]; if (!a || !(H7.rozmowa(k, a.id, a.ob ? 'obietnica' : 'gotowka').ok || H7.rozmowa(k, a.id, 'kolacja').ok || l.some(x => H7.rozmowa(k, x.id, 'kolacja').ok || H7.rozmowa(k, x.id, x.ob ? 'obietnica' : 'gotowka').ok))) KG.porazka(k, 'Pieniądze skończyły się przed akcjami.'); return; }
    naj.op.sort((a, b) => b[2] - a[2]); const [id, typ] = naj.op[0], zapas = (4 - r.dzien) * 2 + r.rozm - naj.op.length; if (zapas > 0 && id !== r.cel && !r.ak[id].kol && r.ak[id].cena > 9000 && H7.rozmowa(k, id, 'kolacja').ok) return; if (!H7.rozmowa(k, id, typ).ok && !H7.rozmowa(k, id, 'obietnica').ok) H7.rozmowa(k, id, 'kolacja').ok || l.some(x => H7.rozmowa(k, x.id, 'kolacja').ok) || KG.porazka(k, 'Pieniądze skończyły się przed akcjami.');
  }
  function bot(k) {
    const g = k.g; let n = 0; while (!k.wynik && n++ < 400) {
      if (g.faza === 'dzien') botDzien(k); else if (g.faza === 'rano') nowyDzien(k); else if (g.faza === 'sad') H3.botSad(k); else if (g.faza === 'tv') botTv(k); else if (g.faza === 'akcje') botAkcje(k); else if (g.faza === 'kadry') H7.kadry(k, g.r.kad.slice().sort((a, b) => OSOBA[b].tempo + OSOBA[b].nos * 4 - OSOBA[a].tempo - OSOBA[a].nos * 4).slice(0, H7.biurek(k)));
      else if (g.faza === 'noc') { const S = H5.licz(k), l = g.r.kan.map((id, i) => [id, S.okr.reduce((a, o) => a + (o.f > 0.05 ? o.gl[i] / o.f : o.w * g.r.pop[id] / 100), 0)]).sort((a, b) => b[1] - a[1]), prz = (l[0][1] - l[1][1]) / S.cal, zost = 1 - S.pol / S.cal; if (g.r.noc.g >= 4 || prz > 0.02 + zost * 0.1) H5.naglowek(k, l[0][0]); else H5.czekaj(k); if (g.r.noc.tyt) H5.poNocy(k); }
      else if (g.faza === 'wybor') H8.wybierz(k, H8.gotowe(k).sort((a, b) => 'czy,red,rek,mag'.indexOf(a) - 'czy,red,rek,mag'.indexOf(b))[0]); else break;
    }
  }

  KG.gra('media', { nowa, zacznij, cele, epilog, bot, kontrola,
    // ruchy gracza
    zlec, mozeZlec, dalej, poloz, ton, zdejmij, naklad, druk, nowyDzien, prosba, zatrudnij, depesza, zdanie: H3.zdanie, doSkladu: H3.doSkladu, ugodaTak: H3.ugodaTak, ugodaNie: H3.ugodaNie, przydziel: H3.przydziel, wyrok: H3.wyrok, poWyroku: H3.poWyroku,
    wstaw: H4.wstaw, usun: H4.usun, reklama: H4.reklama, kup: H4.kup, prezenter: H4.prezenter, tydzien: H4.tydzien, werdykt: H5.werdykt, czekaj: H5.czekaj, naglowek: H5.naglowek, poNocy: H5.poNocy, zbadaj: H6.zbadaj, orzecz: H6.orzecz, wskaz: H6.wskaz, rozmowa: H7.rozmowa, zebranie: H7.zebranie, kadry: H7.kadry, wybierz: H8.wybierz,
    // podgląd dla ekranu
    ocena, formaty, maxPol, idealne, miesci, pojemnosc, rzecz, naStronie, wolne, miejsce, polaZa, trafnosc, koszty, nakladZ, zaufanie, swieze, celSp, HAK, godz, kand, L, TV, KOL, RZ, DZIALY, TONY, GRUPY, GID, WINIETY, WPLYW, ZRODLA, RYWALE, CECHY, OSOBA, REKLAMY, ZAP, TYPY, SPRAWY, GATUNKI, PROGRAMY, PROG, WIDZ, KAND, CECHOBR, SZYLDY, MIEJSCA, PRACOWNIE, AKCJ, PCHA, DROGI, PROGI, ROWN, odmPol: pol, egz, dlaTestow: { botPrzydzial, zlozStrone, botDecyzje, botTv } });
})(typeof window !== 'undefined' ? window : globalThis);
