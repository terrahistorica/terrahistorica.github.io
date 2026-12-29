// ============================================================================
//  MOCARSTWA – kampania „Wielka ciemność”: dyspozytor sieci energetycznej (zasady; ekran: ciemnosc-ekran.js, wygląd: ciemnosc.css)
//  Szkielet: rdzen.js. Ten plik nie zna ekranu: ruchy to funkcje (k, …) → { ok, blad?, tekst? }, udostępnione przez KG.GRY.ciemnosc.
//
//  k.g = { kl (klucz sieci), w: [węzły], l: [linie], ekipy: [...], fakty: {…to, co wraca w kolejnych rozdziałach i w epilogu…}, s: {…stan rozdziału…} }
//    węzeł { n nazwa, t typ (klucz TYPY), szp: 1 = szpital, x, y (0–1000), m moc elektrowni albo zapotrzebowanie w MW }
//    linia { a, b końce, max przepustowość w MW, ms długość (czas biegu zakłócenia i droga dla ekip) }
//  Rozdziały 1, 2, 3, 5, 6, 7, 8 (s.tryb 'siec' | 'ciecie') mają wspólną fizykę:
//    s.e[i] elektrownia { p moc w ostatniej godzinie, cel, st: 0 stoi, 1 rozruch, 2 praca, 3 awaria, r godziny do końca rozruchu/awarii, pal paliwo w MWh albo null, palMax, blok }
//    s.o[i] odbiorca { d dzielnice włączone na najbliższą godzinę, on świeciły w ostatniej, mx najwięcej, mn mnożnik poboru, zim ile godzin bez prądu }
//    s.li[l] linia { z: 1 zamknięta, st: 0 sprawna, 1 zerwana, 2 zerwana, ale nikt o tym nie wie, spr: 1 sprawdzona, u godziny naprawy, cie przegrzanie, f przepływ }
//    przelicz(k) liczy najbliższą godzinę: wyspy sieci, bilans, regulację, częstotliwość i przepływy (metoda stałoprądowa); godzina(k) ją rozgrywa.
//  Rozdział 4 (s.tryb 'dziennik'): namierzanie źródła zakłócenia z czasów w dziennikach stacji.
//  Bot planuje tylko na podstawie tego, co widać (nie czyta li.st === 2, s.kry ani s.src).
// ============================================================================
(function (global) {
  'use strict';
  const KG = global.Mocarstwa.KG, ID = 'ciemnosc', { los, rzut, szansa, wybierz, tasuj, ogr } = KG, kop = x => JSON.parse(JSON.stringify(x));

  // ---- Liczby do strojenia ------------------------------------------------------------------------------------------------------------------------------------------
  const TYPY = {
    // ramp: o jaką część mocy zmienia się na godzinę, min: najniższa moc pracy, start: godziny rozruchu, reg: ile mocy sama dokłada lub ujmuje, kol: kolejność w „Wyrównaj”
    woda:   { n: 'Elektrownia wodna', ramp: 1, min: 0, start: 0, reg: 0.25, kol: 5 },
    szczyt: { n: 'Elektrownia szczytowo-pompowa', ramp: 1, min: 0, start: 0, reg: 0.3, kol: 6 },
    gaz:    { n: 'Elektrownia gazowa', ramp: 0.5, min: 0.2, start: 1, reg: 0.12, kol: 4 },
    wegiel: { n: 'Elektrownia węglowa', ramp: 0.25, min: 0.35, start: 3, reg: 0.06, kol: 3 },
    atom:   { n: 'Elektrownia jądrowa', ramp: 0.12, min: 0.5, start: 6, reg: 0, kol: 2 },
    wiatr:  { n: 'Farma wiatrowa', ramp: 1, min: 0, start: 0, reg: 0, kol: 0 },
    slonce: { n: 'Farma słoneczna', ramp: 1, min: 0, start: 0, reg: 0, kol: 1 },
    miasto: { n: 'Miasto' }, stacja: { n: 'Stacja rozdzielcza' }, huta: { n: 'Huta' }
  };
  const L = {
    zapotrz: 1500, moc: 1.3,            // MW całego kraju i zapas mocy elektrowni
    poWylaczeniu: 1.5,                  // pierwsza godzina po włączeniu: pobór ×1,5
    norma: 0.2, zrzut: 49, padnij: 47.5, za_duzo: 51,   // progi częstotliwości
    przeciaz: 1.4,                     // powyżej tylu przepustowości linia wypada od razu; między 1 a tym progiem – po dwóch godzinach
    osobNaMW: 4,                        // tysiące ludzi na 1 MW
    probek: [7, 7, 7, 7], kwantyl: [0.0, 0.3, 0.62, 0.94], luz: [0.94, 1, 1, 1]
  };
  const PROFIL = [.75, .7, .68, .68, .7, .76, .9, 1, .97, .95, .95, .95, .97, .95, .94, .96, 1, 1.07, 1.12, 1.15, 1.1, 1, .92, .83];
  const SLONCE = [0, 0, 0, 0, 0, 0, .05, .2, .4, .6, .75, .8, .8, .7, .55, .35, .15, .03, 0, 0, 0, 0, 0, 0];

  // ---- Kraje: bb = [zachód, południe, wschód, północ]; węzły „typ|nazwa|długość|szerokość|wielkość” (H = miasto ze szpitalem); pierwsza jest elektrownia, która przetrwała --------
  const LITERY = { W: 'woda', P: 'szczyt', C: 'wegiel', G: 'gaz', A: 'atom', V: 'wiatr', S: 'slonce', M: 'miasto', H: 'miasto', R: 'stacja', F: 'huta' };
  const KRAJE = {
    POL: { bb: [14.12, 48.99, 24.14, 54.84], sas: [['Litwa', 'Suwałki'], ['Czechy', 'Opole'], ['Niemcy', 'Szczecin'], ['Słowacja', 'Nowy Sącz']], w: 'W|Solina|22.4|49.4|110;W|Włocławek|19.1|52.7|60;P|Żarnowiec|18.1|54.7|130;C|Bełchatów|19.2|51.3|330;C|Kozienice|21.5|51.6|240;C|Opole|17.9|50.7|220;C|Połaniec|21.3|50.4|180;G|Gorzów|15.2|52.7|140;G|Stalowa Wola|22.1|50.6|130;A|Pątnów|18.2|52.3|190;V|Darłowo|16.4|54.4|120;V|Suwałki|22.9|54.1|90;S|Zamość|23.3|50.7|70;H|Warszawa|21|52.2|240;H|Łódź|19.5|51.8|130;H|Kraków|19.9|50.1|150;H|Wrocław|17|51.1|140;H|Poznań|16.9|52.4|130;H|Gdańsk|18.6|54.3|130;M|Szczecin|14.6|53.4|90;M|Bydgoszcz|18|53.1|90;H|Lublin|22.6|51.2|90;M|Białystok|23.1|53.1|80;M|Katowice|19|50.3|160;M|Rzeszów|22|50|60;M|Olsztyn|20.5|53.8|60;M|Zielona Góra|15.5|51.9|50;F|Częstochowa|19.1|50.8|70;F|Głogów|16.1|51.6|60;R|Piła|16.7|53.2|0;R|Siedlce|22.3|52.2|0;R|Grudziądz|18.8|53.5|0;R|Ostrołęka|21.6|53.1|0;R|Nowy Sącz|20.7|49.6|0' },
    DEU: { bb: [5.85, 47.27, 15.02, 54.91], sas: [['Dania', 'Brunsbüttel'], ['Francja', 'Saarbrücken'], ['Austria', 'Pasawa'], ['Polska', 'Jänschwalde']], w: 'W|Walchensee|11.3|47.6|110;W|Rheinfelden|7.8|47.6|60;P|Goldisthal|11|50.5|140;C|Lippendorf|12.4|51.2|200;C|Jänschwalde|14.5|51.8|190;C|Niederaußem|6.7|51|240;G|Irsching|11.6|48.8|170;G|Hamm|7.9|51.7|150;G|Karlsruhe|8.4|49|140;V|Borkum|7|53.6|170;V|Rugia|13.4|54.4|130;V|Brunsbüttel|9.1|53.9|120;S|Bayreuth|11.6|49.9|110;H|Berlin|13.4|52.5|220;H|Hamburg|10|53.5|160;H|Monachium|11.6|48.1|160;H|Düsseldorf|6.8|51.3|150;H|Frankfurt|8.7|50.1|150;H|Stuttgart|9.2|48.8|130;H|Drezno|13.7|51|90;M|Hanower|9.7|52.4|90;M|Brema|8.8|53.1|70;M|Norymberga|11.1|49.4|80;M|Rostock|12.1|54.1|50;M|Magdeburg|11.6|52.1|50;M|Kassel|9.5|51.3|50;M|Saarbrücken|7|49.2|50;F|Duisburg|6.5|51.9|80;F|Salzgitter|10.4|52|70;R|Ulm|10|48.4|0;R|Erfurt|11|51|0;R|Schwerin|11.4|53.6|0;R|Trewir|6.6|49.8|0;R|Pasawa|13.4|48.6|0' },
    JPN: { bb: [129.55, 31, 145.82, 45.52], sas: [['Korea Płd. (kabel)', 'Fukuoka'], ['Okinawa (kabel)', 'Kagoshima'], ['statek „Umibōzu”', 'Shizuoka'], ['statek „Tsuru”', 'Aomori']], w: 'W|Kurobe|137.6|36.6|110;W|Okutadami|139.2|37.2|80;P|Okutataragi|134.9|35.3|140;G|Futtsu|139.9|35.2|250;G|Himeji|134.6|34.8|170;C|Hekinan|136.9|34.8|190;C|Matsuura|129.8|33.3|170;C|Tomatō|141.8|42.6|130;C|Haramachi|141|37.7|170;A|Kashiwazaki|138.6|37.4|180;A|Ōi|135.7|35.6|140;V|Sōya|142|45.3|90;V|Oga|139.9|39.9|90;S|Miyazaki|131.4|31.9|90;H|Tokio|139.7|35.7|260;H|Osaka|135.5|34.6|200;H|Nagoja|136.9|35.2|150;H|Sapporo|141.3|43.1|110;H|Fukuoka|130.4|33.6|110;H|Hiroszima|132.5|34.4|90;H|Sendai|140.9|38.3|90;M|Niigata|139|37.9|60;M|Kagoshima|130.6|31.6|50;M|Kōchi|133.5|33.6|40;M|Kanazawa|136.6|36.6|50;M|Aomori|140.7|40.8|40;M|Shizuoka|138.4|35|60;F|Kitakiusiu|131|33.9|70;F|Muroran|141|42.3|60;R|Asahikawa|142.4|43.8|0;R|Morioka|141.1|39.7|0;R|Nagano|138.2|36.6|0;R|Tottori|134.2|35.5|0;R|Kumamoto|130.7|32.8|0;R|Obihiro|143.2|42.9|0' },
    BRA: { bb: [-74.02, -33.74, -34.8, 5.27], sas: [['Argentyna', 'Itaipu'], ['Urugwaj', 'Porto Alegre'], ['Boliwia', 'Campo Grande'], ['Wenezuela', 'Manaus']], w: 'W|Itaipu|-54.6|-25.4|110;W|Tucuruí|-49.7|-3.8|190;W|Belo Monte|-51.8|-3.4|200;W|Paulo Afonso|-38.2|-9.4|150;W|Furnas|-46.3|-20.7|140;W|Jirau|-64.7|-9.3|130;P|Cubatão|-46.4|-23.9|110;G|Macaé|-41.8|-22.4|160;G|Camaçari|-38.3|-12.7|120;G|Araucária|-49.4|-25.6|130;C|Candiota|-53.7|-31.6|150;C|Pecém|-38.8|-3.5|120;A|Angra|-44.5|-23|170;V|Caetité|-42.5|-14.1|120;S|Pirapora|-44.9|-17.3|90;H|São Paulo|-46.6|-23.5|260;H|Rio de Janeiro|-43.2|-22.9|190;H|Brasília|-47.9|-15.8|110;H|Salvador|-38.5|-12.9|100;H|Fortaleza|-38.5|-3.8|90;H|Manaus|-60|-3.1|80;H|Porto Alegre|-51.2|-30|100;M|Recife|-34.9|-8|90;M|Belém|-48.5|-1.4|70;M|Kurytyba|-49.3|-25.4|90;M|Goiânia|-49.3|-16.7|70;M|Belo Horizonte|-43.9|-19.9|120;M|Cuiabá|-56.1|-15.6|50;M|Campo Grande|-54.6|-20.5|50;F|Volta Redonda|-44.1|-21.8|80;F|São Luís|-44.3|-2.5|70;R|Palmas|-48.3|-10.2|0;R|Rio Branco|-67.8|-9.9|0;R|Teresina|-42.8|-5.1|0;R|Santarém|-54.7|-2.4|0' },
    USA: { bb: [-124.73, 25.12, -66.98, 49.37], sas: [['Kanada (zachód)', 'Seattle'], ['Kanada (wschód)', 'Boston'], ['Meksyk', 'Phoenix'], ['Bahamy (kabel)', 'Miami']], w: 'W|Hoover|-114.7|36|110;W|Grand Coulee|-119|47.9|160;P|Ludington|-86.4|43.9|140;C|Colstrip|-106.6|45.9|130;C|Gibson|-87.8|38.4|190;C|Scherer|-83.8|33.1|180;G|Baytown|-94.9|29.8|160;G|Moss Landing|-121.8|36.8|160;G|Martin|-80.6|27.1|130;G|Comanche|-98.6|31.9|170;A|Palo Verde|-112.9|33.4|170;A|Limerick|-75.6|40.2|170;V|Amarillo|-101.8|35.2|130;V|Storm Lake|-95.2|42.6|110;S|Roswell|-104.5|33.4|100;H|Nowy Jork|-74|40.7|220;H|Chicago|-87.6|41.9|170;H|Los Angeles|-118.2|34.1|200;H|Houston|-95.4|29.8|150;H|Miami|-80.2|25.8|100;H|Atlanta|-84.4|33.7|110;H|Denver|-105|39.7|90;M|Seattle|-122.3|47.6|90;M|Dallas|-96.8|32.8|120;M|Minneapolis|-93.3|45|80;M|Boston|-71.1|42.4|90;M|Phoenix|-112.1|33.4|90;M|Salt Lake City|-111.9|40.8|50;M|Nowy Orlean|-90.1|30|60;M|Kansas City|-94.6|39.1|60;F|Pittsburgh|-80|40.4|90;F|Birmingham|-86.8|33.5|70;R|Boise|-116.2|43.6|0;R|Bismarck|-100.8|46.8|0;R|Nashville|-86.8|36.2|0;R|Charlotte|-80.8|35.2|0' },
    IND: { bb: [68.15, 8.08, 97.36, 35.49], sas: [['Nepal', 'Patna'], ['Bhutan', 'Siliguri'], ['Bangladesz', 'Silchar'], ['Sri Lanka (kabel)', 'Kudankulam']], w: 'W|Bhakra|76.4|31.4|110;W|Koyna|73.7|17.4|120;P|Purulia|86.1|23.2|130;C|Vindhyachal|82.6|24.1|270;C|Mundra|69.5|22.8|210;C|Talcher|85.2|21|190;C|Ramagundam|79.5|18.8|190;C|Dadri|77.6|28.6|170;G|Auraiya|79.3|26.6|120;A|Kudankulam|77.7|8.2|160;A|Rawatbhata|75.6|24.9|130;V|Jaisalmer|70.9|26.9|120;S|Pavagada|77.3|14.1|130;H|Delhi|77.2|28.6|230;H|Mumbaj|72.9|19.1|220;H|Kolkata|88.4|22.6|170;H|Ćennaj|80.3|13.1|140;H|Bengaluru|77.6|13|140;H|Hajdarabad|78.5|17.4|130;H|Ahmadabad|72.6|23|120;H|Lakhnau|80.9|26.8|100;M|Dżajpur|75.8|26.9|70;M|Patna|85.1|25.6|70;M|Nagpur|79.1|21.1|60;M|Amritsar|74.9|31.6|50;M|Guwahati|91.7|26.1|50;M|Koczin|76.3|10|60;M|Bhopal|77.4|23.3|60;F|Bhilai|81.4|21.2|80;F|Visakhapatnam|83.3|17.7|70;R|Srinagar|74.8|34.1|0;R|Goa|74|15.5|0;R|Siliguri|88.4|26.7|0;R|Silchar|92.8|24.8|0;R|Surat|72.8|21.2|0' }
  };

  // ---- Osoby -----------------------------------------------------------------------------------------------------------------------------------------------------------
  const OSOBY = {
    ottilie: { n: 'Ottilie Brandt', r: 'kierowniczka zmiany' }, nuno: { n: 'Nuno Teixeira', r: 'ekipa „Marta”' }, ingrid: { n: 'Ingrid Solheim', r: 'ekipa „Lis”' }, bao: { n: 'Bao Tran', r: 'ekipa „Kajak”' },
    amara: { n: 'dr Amara Diallo', r: 'szpitale' }, kenji: { n: 'Kenji Morita', r: 'kolej towarowa' }, iskra: { n: 'Iskra Petrova', r: 'radioamatorka, lat 16' }, varga: { n: 'minister Leopold Varga', r: 'schron rządowy' }, nul: { n: 'Edvard Nul', r: 'głos bez adresu' }, siec: { n: 'Nastawnia', r: '' }
  };
  const EKIPY = [{ n: 'Marta', kto: 'nuno', v: 26, pr: 1, bmax: 3, op: 'stara ciężarówka, dużo miejsca na beczki' }, { n: 'Lis', kto: 'ingrid', v: 22, pr: 2, bmax: 2, op: 'naprawia dwa razy szybciej' }, { n: 'Kajak', kto: 'bao', v: 40, pr: 1, bmax: 1, op: 'najszybsza, mały bagażnik' }];
  const WYSPIARZE = [
    { n: 'Rosalind Achterberg', w: 'Młyn', op: 'młyn wodny i dwie sąsiadki przy zaworach', g: 'Od środy nie zgasła mi ani jedna żarówka. Proszę tego nie popsuć.' },
    { n: 'Tomasz Oyelaran', w: 'Remiza', op: 'straż pożarna pilnuje rozdzielni na zmiany', g: 'Mamy drabinę, trzy agregaty i regulamin. Regulamin mówi: najpierw próba.' },
    { n: 'siostra Benigna', w: 'Klasztor', op: 'turbina klasztorna i dzwon zamiast miernika', g: 'Dzwonimy na częstotliwość co kwadrans. Kto słyszy fałsz, dostaje herbatę.' },
    { n: 'Haruki i Jun Sato', w: 'Piekarnia', op: 'dwaj bracia, jeden piec, jedna sieć', g: 'Brat mówi, że się zgadza. Ja mówię, że brat się nie zna.' },
    { n: 'prof. Ulla Kask', w: 'Politechnika', op: 'katedra maszyn elektrycznych razem ze studentami', g: 'Studenci dostaną zaliczenie, jeśli niczego nie spalimy. Na razie zalicza jedna osoba.' },
    { n: 'Rada osiedla', w: 'Osiedle', op: 'siedem osób mówi naraz do jednego mikrofonu', g: 'Głosowaliśmy. Cztery za, trzy przeciw, jedna osoba zjadła protokół.' },
    { n: 'kapitan Dragan Ilić', w: 'Barka', op: 'barka z turbiną, zacumowana przy moście', g: 'Na wodzie nie ma granic sieci. Jest za to cuma i ja ją trzymam.' },
    { n: 'Esteban Quiroga', w: 'Browar', op: 'browar z własnym blokiem i dużą lodówką', g: 'Oddam nadwyżkę. Lodówki nie oddam.' }
  ];
  const GRUPY = [{ n: 'Zieloni', znak: 'zielony lakier na kłódce' }, { n: 'Rękawiczka', znak: 'jedna rękawiczka na słupie' }, { n: 'Kredziarze', znak: 'kreda: „jeszcze minuta”' }, { n: 'Rowerzyści', znak: 'ślady wąskich opon' }];
  const NAWYKI = { moc: 'najmocniej obciążone linie', szpital: 'linie przy szpitalach', elektr: 'linie przy elektrowniach', dlugie: 'najdłuższe linie', pusto: 'linie przy stacjach rozdzielczych', stare: 'miejsca, gdzie już kiedyś cięli' };

  // ---- Teksty ----------------------------------------------------------------------------------------------------------------------------------------------------------
  // rozmowy radiowe: [rozdział, godzina rozdziału, kto, tekst]
  const RADIO = [
    [1, 0, 'ottilie', 'Zgasło o 21:14. Wszędzie. Mamy jedną turbinę, kawę w termosie i ciebie. Zaczynaj od linii przy turbinie.'],
    [1, 1, 'nuno', 'Stoję przy ciężarówce. Powiedz tylko, który słup, a znajdę go po ciemku. Zwykle znajduję czołem.'],
    [1, 2, 'iskra', 'Halo, tu ktoś ze strychu. Mam radio dziadka i widzę całe miasto. To znaczy: nie widzę. Dlatego dzwonię.'],
    [1, 4, 'ottilie', 'Blok węglowy to jak wujek na weselu: długo się zbiera, potem nie chce usiąść. Miej dla niego odbiorców.'],
    [1, 5, 'varga', 'Tu schron rządowy. Kiedy wróci prąd do schronu? Pytam dla siebie.'],
    [1, 7, 'iskra', 'Ze strychu widać pierwsze światła. Sąsiadka wyszła na balkon i bije brawo latarni.'],
    [1, 8, 'nul', '…słyszy mnie ktoś?… To miała być jedna minuta…'],
    [1, 9, 'ottilie', 'Kto to był na tej częstotliwości? Nieważne. Do rana godzina. Nie ruszaj niczego gwałtownie.'],
    [2, 0, 'amara', 'Tu Amara Diallo, szpitale. Agregaty mają paliwo na kilka godzin, a każdy szpital podał mi inną, zawyżoną liczbę. Poprawiłam je w dół.'],
    [2, 1, 'bao', 'Kajak gotowy. Jeździ szybko, mieści jedną beczkę i mnie, jeśli się złożę.'],
    [2, 3, 'amara', 'Na oddziale noworodków śpiewają, żeby zagłuszyć agregat. Agregat fałszuje.'],
    [2, 5, 'ingrid', 'Na słupie wisiał latawiec z drutu. Ktoś go tam powiesił, sam nie przyleciał.'],
    [2, 7, 'varga', 'Media pytają o liczbę szpitali. Proszę podać taką, którą da się powtórzyć.'],
    [2, 9, 'amara', 'Chirurg skończył operację przy latarkach. Trzymało je sześć osób, w tym pacjent z sąsiedniej sali.'],
    [2, 11, 'nul', 'Szpitali nie było na liście. Obiecali mi, że szpitali nie będzie na liście.'],
    [2, 12, 'iskra', 'Nagrałam ten głos. Mówi jak dziadek, kiedy coś zepsuł i jeszcze nikomu nie powiedział.'],
    [3, 0, 'kenji', 'Tu Kenji Morita, kolej. Mam lokomotywy, węgiel i zamarznięte zwrotnice. Dwa składy na dobę to dużo, uwierz mi.'],
    [3, 2, 'ottilie', 'Dom stygnie wolniej, niż myślisz, i grzeje się wolniej, niż byś chciał. Nagrzej je przed trzecią nocą.'],
    [3, 5, 'iskra', 'Na strychu jest minus cztery. Radio działa lepiej, ja gorzej.'],
    [3, 8, 'kenji', 'Maszynista grzeje jajka na kotle. Mówi, że to jedyny sprawny piec w okręgu.'],
    [3, 11, 'amara', 'Ludzie śpią w szkołach, po czterdzieści osób w sali. Nikt nie narzeka na matematykę.'],
    [3, 13, 'ottilie', 'Teraz najgorsza noc. Jeśli masz coś odłożone, to właśnie na dzisiaj.'],
    [3, 16, 'varga', 'W schronie dwadzieścia jeden stopni. Mogę podzielić się informacją.'],
    [3, 20, 'kenji', 'Odwilż idzie od zachodu. Pierwszy raz w życiu cieszę się z błota.'],
    [5, 0, 'iskra', 'Znalazłam ich na krótkich falach! Są cztery sieci, które świecą same. I wszystkie myślą, że są ostatnie.'],
    [5, 2, 'ottilie', 'Dwie sieci to dwie orkiestry. Zanim zagrają razem, muszą mieć to samo tempo i zacząć w tym samym takcie.'],
    [5, 4, 'nul', 'Dawniej robiło się to na słuch. Żarówka między fazami: gdy gaśnie, zamykasz. Przepraszam, że się wtrącam.'],
    [5, 5, 'ottilie', 'Edvard? Edvard Nul? Siedzieliśmy przy tym samym pulpicie jedenaście lat. Myślałam, że hodujesz pszczoły.'],
    [5, 8, 'iskra', 'Na mapie w szkole mam już tylko dwa kolory. Nauczyciel pyta, kto wygrywa.'],
    [6, 0, 'ottilie', 'Druga fala. Tym razem ludzie z nożycami, a nie sygnał. Jadą od słupa do słupa.'],
    [6, 1, 'ingrid', 'Każda grupa ma swój zwyczaj. Złodziej jabłek też zawsze wraca do tej samej jabłoni.'],
    [6, 3, 'nul', 'To już nie moi ludzie. Moi mieli wyłączyć świat na minutę ciszy. Ci chcą, żeby cisza została.'],
    [6, 5, 'bao', 'Widziałem ich światła. Zgasili, kiedy ja zgasiłem. Bardzo uprzejmie.'],
    [6, 8, 'varga', 'Podpisałem rozporządzenie zakazujące przecinania linii. Proszę je pokazać sabotażystom.'],
    [6, 10, 'iskra', 'Dzieci z naszej ulicy pilnują transformatora. Mają gwizdek i psa. Pies jest mój.'],
    [7, 0, 'ottilie', 'Trzy serwerownie pobierają prąd z naszej sieci. Złodziej zawsze zostawia ślad w liczniku.'],
    [7, 2, 'iskra', 'Nadajnik „Ciszy” nadaje co kwadrans to samo: „jeszcze minuta”. Trzeci tydzień tej minuty.'],
    [7, 4, 'nul', 'Dobrze to rozcinacie. Ja zrobiłbym to samo, tylko wolniej i z większą liczbą formularzy.'],
    [7, 6, 'ottilie', 'Edvard, gdzie masz klucz? Ten, którym się to włącza z powrotem.'],
    [8, 0, 'ottilie', 'Ostatnia zmiana. Cały kraj, cała noc. Zrób plan, a potem patrz, jak się psuje, i poprawiaj.'],
    [8, 2, 'iskra', 'Cała ulica odlicza do ósmej wieczorem. Ktoś kupił korki do bezpieczników i rozdaje jak cukierki.'],
    [8, 5, 'amara', 'We wszystkich szpitalach agregaty wyłączone. Pielęgniarki mówią, że jest za cicho.'],
    [8, 8, 'kenji', 'Pociąg pasażerski, pierwszy od trzech tygodni. Spóźniony cztery minuty. Płakałem.'],
    [8, 11, 'varga', 'Wyszedłem ze schronu. Bardzo tu u was jasno.'],
    [8, 14, 'ottilie', 'Widzisz? Zaraz wstanie słońce i nikt nie zauważy, że cokolwiek robiliśmy. O to chodziło.']
  ];
  // nocne strzępy z pasma obywatelskiego – pojawiają się losowo
  const STRZEPY = ['…kto zostawił otwartą zamrażarkę, niech przyjdzie z łyżką…', '…sprzedam agregat, prawie nie krzyczy…', '…u nas gwiazdy jak nigdy. Wolałbym lodówkę…', '…oddam świece zapachowe. Wszystkie pachną tak samo: świecą…', '…winda stoi między czwartym a piątym. Gramy w karty, brakuje jednej osoby…', '…poszukiwany właściciel psa, który świeci. Ma lampkę na obroży…', '…telefon działa, jeśli się wejdzie na dach i przeprosi…', '…babcia mówi, że w sześćdziesiątym drugim było ciemniej…', '…rozdajemy lody, stan skupienia płynny…', '…szkoła numer sześć pyta, czy jutro też nie ma szkoły…', '…na rondzie ruchem kieruje kominiarz. Wszyscy się słuchają…', '…teatr gra dalej, przy świecach, sztukę o elektryku…', '…czy ktoś wie, jak ręcznie otworzyć bramę garażową? Pytam od środka…', '…dzwon kościelny wybił trzynastą. Nikt nie protestował…', '…kot siedzi na ciepłym transformatorze. Proszę nie włączać zbyt gwałtownie…', '…zegar na ratuszu stoi i dwa razy na dobę ma rację…', '…mamy zupę na trzysta osób i dwanaście misek…', '…narodziła się dziewczynka, trzy czterysta. Imię będzie Lampka, jeśli ojciec się nie obudzi…', '…na stacji benzynowej kolejka i jeden akordeon…', '…pan z trzeciego piętra pierwszy raz poznał pana z drugiego…', '…latarnia morska działa. Mamy morze czterdzieści kilometrów stąd, ale działa…', '…biblioteka otwarta do zmroku, czyli była…', '…kto gwiżdże na częstotliwości 27, niech gwiżdże ciszej albo lepiej…', '…u fryzjera przy latarce. Nie polecam…'];
  // prośby: n – najmniej dzielnic, dl – ile kroków, na – podziękowanie: oszcz (miasto bierze mniej), naprawa (miejscowi naprawiają linię), beczki, woda (dolewka paliwa lub wody), rece (ekipa kończy szybciej)
  const PROSBY = [
    ['piekarnia przy rynku', 'Ciasto już wyrosło. Trzy godziny prądu i jutro chleb dostanie całe miasto.', 2, 3, 'oszcz'], ['dyspozytornia pogotowia', 'Karetki ładujemy z gniazdka. Potrzebujemy ciągłości, nie mocy.', 1, 4, 'beczki'], ['stacja pomp', 'Wieża ciśnień jest pusta. Napełnimy ją i damy wam spokój.', 2, 3, 'oszcz'], ['klub krótkofalowców', 'Podłączcie nam maszt, a będziemy waszymi uszami.', 1, 3, 'naprawa'], ['warsztaty tramwajowe', 'Mamy spawaczy i drut. Brakuje tylko prądu do spawania.', 2, 2, 'naprawa'], ['chłodnia miejska', 'Osiem ton szczepionek i jedna ton lodów. Uratujcie chociaż szczepionki.', 2, 4, 'rece'], ['dom dziecka', 'Dzieci boją się ciemności. Opiekunowie też, ale im nie wypada.', 1, 4, 'oszcz'], ['zajezdnia autobusowa', 'Czternaście autobusów elektrycznych. Naładowane mogą wozić wasze ekipy.', 2, 3, 'rece'], ['kino „Pionier”', 'Pokazujemy dzieciom film, żeby rodzice mogli nosić wodę.', 1, 2, 'oszcz'], ['oczyszczalnia', 'Bez prądu wszystko, co spuszcza miasto, popłynie do rzeki. Wszystko.', 2, 3, 'woda'],
    ['młyn zbożowy', 'Mielimy na trzy powiaty. Dajcie noc, oddamy mąką.', 2, 3, 'beczki'], ['straż pożarna', 'Syreny zasila sieć. Bez nich biegamy z trąbką.', 1, 3, 'naprawa'], ['ogród zoologiczny', 'Pingwinom jest za ciepło, a żyrafie za zimno. Wystarczy jedno gniazdko i zgoda.', 1, 3, 'oszcz'], ['drukarnia', 'Wydrukujemy ulotkę, kiedy kto ma prąd. Ludzie przestaną włączać wszystko naraz.', 1, 2, 'oszcz'], ['tartak', 'Możemy ciąć słupy. Mamy drewno i ochotę.', 2, 2, 'naprawa'], ['bank krwi', 'Lodówka musi mieć cztery stopnie. Nie pięć. Cztery.', 1, 5, 'rece'], ['śluza na kanale', 'Barka z ropą stoi po złej stronie wrót.', 1, 2, 'beczki'], ['mleczarnia', 'Czterysta krów nie rozumie sytuacji.', 2, 2, 'oszcz'], ['serwis dźwigów', 'W windach siedzi jedenaście osób i fortepian.', 2, 2, 'rece'], ['liceum techniczne', 'Klasa trzecia buduje rozdzielnię na zaliczenie. Pani od fizyki pilnuje.', 1, 3, 'naprawa'],
    ['zapora na dopływie', 'Podniesiemy zasuwy, jeśli zasilicie nam silnik.', 1, 2, 'woda'], ['spółdzielnia rolna', 'Suszarnia albo zboże zgnije. Nie wybieram ja, wybiera zboże.', 2, 3, 'beczki'], ['port rzeczny', 'Dwa dźwigi, jeden operator, trzy barki węgla.', 2, 3, 'woda'], ['gazownia', 'Pompy stoją, ciśnienie spada, dyrektor chodzi w kółko.', 2, 3, 'woda'], ['domy studenckie', 'Obiecujemy wyłączyć wszystko poza jednym czajnikiem. Jest nas dwa tysiące.', 1, 3, 'oszcz'], ['wieża kontroli lotów', 'Samolot krąży od wieczora. Pilot opowiada pasażerom dowcipy, kończą mu się.', 1, 2, 'rece'], ['pralnia szpitalna', 'Pościel dla trzech oddziałów i koc doktora.', 2, 2, 'beczki'], ['kopalnia soli', 'Pompy albo jezioro. Wolelibyśmy pompy.', 2, 4, 'naprawa'], ['więzienie okręgowe', 'Drzwi są elektryczne. Na razie wszyscy udają, że o tym nie wiedzą.', 1, 5, 'oszcz'], ['filharmonia', 'W piwnicy śpi czterysta osób. Próba orkiestry pomaga im zasnąć.', 1, 3, 'oszcz'],
    ['radio lokalne', 'Czytamy na antenie, gdzie jest woda. Generator właśnie zdechł w połowie zdania i', 1, 4, 'naprawa'], ['ciepłownia', 'Pompa obiegowa bierze niewiele, a grzeje całe osiedle.', 2, 3, 'oszcz'], ['hurtownia leków', 'Robot magazynowy zna miejsce każdej tabletki. My nie.', 1, 3, 'beczki'], ['kolejka na wzgórze', 'W wagoniku siedzi wesele. Toasty się skończyły.', 1, 2, 'rece'], ['centrum ratownictwa', 'Mamy mapę, telefony i trzydziestu ochotników. Światło pomogłoby czytać mapę.', 2, 3, 'rece'], ['remiza ochotnicza', 'Pożyczymy cysternę. Tylko naładujcie nam akumulator.', 1, 2, 'beczki']
  ];
  const DZIEKI = { oszcz: 'miasto pobiera o 15% mniej', naprawa: 'miejscowi naprawili jedną linię', beczki: 'każda ekipa dostaje beczkę ropy', woda: 'dodatkowe paliwo dla elektrowni', rece: 'ekipy kończą o godzinę wcześniej' };

  // ---- Budowa sieci kraju ---------------------------------------------------------------------------------------------------------------------------------------------
  const odl = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), elektrownia = w => TYPY[w.t].kol !== undefined, odbiorca = w => w.t === 'miasto' || w.t === 'huta';
  function budujSiec(k) {
    const K = KRAJE[k.wybor], bb = K.bb, w = K.w.split(';').map(t => { const [ty, n, lon, lat, m] = t.split('|'); return { n, t: LITERY[ty], szp: ty === 'H' ? 1 : 0, x: (lon - bb[0]) / (bb[2] - bb[0]) * 1000, y: (bb[3] - lat) / (bb[3] - bb[1]) * 1000, m: +m }; });
    for (let r = 0; r < 260; r++) for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) { const dx = w[j].x - w[i].x, dy = w[j].y - w[i].y, d = Math.hypot(dx, dy) || 1; if (d < 128) { const o = (128 - d) / d / 3; w[i].x -= dx * o; w[i].y -= dy * o; w[j].x += dx * o; w[j].y += dy * o; for (const q of [i, j]) { w[q].x = ogr(w[q].x, 35, 965); w[q].y = ogr(w[q].y, 45, 955); } } }
    w.forEach(v => { v.x = Math.round(v.x); v.y = Math.round(v.y); });
    const sumO = w.filter(odbiorca).reduce((a, v) => a + v.m, 0), D = v => elektrownia(v) && v.t !== 'wiatr' && v.t !== 'slonce', sumE = w.slice(1).filter(D).reduce((a, v) => a + v.m, 0);
    w.forEach((v, i) => { if (odbiorca(v)) v.m = Math.max(30, Math.round(v.m * L.zapotrz / sumO * (0.92 + 0.16 * los(k)) / 15) * 15); else if (i && D(v)) v.m = Math.round(v.m * L.zapotrz * L.moc / sumE / 10) * 10; });
    // linie: sąsiedztwo Gabriela (nic nie przechodzi przez cudzy węzeł), potem przerzedzenie
    let l = []; for (let a = 0; a < w.length; a++) for (let b = a + 1; b < w.length; b++) { const sx = (w[a].x + w[b].x) / 2, sy = (w[a].y + w[b].y) / 2, r = odl(w[a], w[b]) / 2; if (w.every((v, i) => i === a || i === b || Math.hypot(v.x - sx, v.y - sy) >= r)) l.push({ a, b, d: r * 2, waga: r * (0.8 + 0.4 * los(k)) }); }
    const st = l1 => { const s = w.map(() => 0); l1.forEach(x => { s[x.a]++; s[x.b]++; }); return s; }, spojna = (l1, bez) => { const s = [0], byl = new Set([0]); while (s.length) { const v = s.pop(); for (const x of l1) if (x !== bez) { const u = x.a === v ? x.b : x.b === v ? x.a : -1; if (u >= 0 && !byl.has(u)) { byl.add(u); s.push(u); } } } return byl.size === w.length; };
    for (const x of l.slice().sort((p, q) => q.waga - p.waga)) { if (l.length <= Math.round(w.length * 1.42)) break; const s = st(l); if (s[x.a] > 2 && s[x.b] > 2) { const r = l.filter(y => y !== x); if (spojna(r)) l = r; } }
    k.g.w = w; k.g.l = l.map(x => ({ a: x.a, b: x.b, ms: Math.max(3, Math.round(x.d / 22)), max: 0 })); k.g.kl = k.wybor + k.los;
    // przepustowość: z dwóch typowych rozpływów pełnej sieci, z niewielkim zapasem
    const N = w.length, T = topologia(k.g, l.map(() => 1)), mx = l.map(() => 0);
    for (const wiatr of [0.1, 0.9]) { const inj = w.map(v => (odbiorca(v) ? -v.m : 0)), ma = v => !elektrownia(v) ? 0 : v.t === 'wiatr' ? v.m * wiatr : v.t === 'slonce' ? 0 : v.m, s = w.reduce((a, v) => a + ma(v), 0), f = L.zapotrz / s; w.forEach((v, i) => { inj[i] += ma(v) * f; }); k.g.l.forEach((x, i) => { let y = 0; for (let j = 0; j < N; j++) y += T.PT[i * N + j] * inj[j]; mx[i] = Math.max(mx[i], Math.abs(y)); }); }
    k.g.l.forEach((x, i) => { x.max = Math.max(60, Math.ceil(mx[i] * (1.2 + 0.45 * los(k)) / 10) * 10); });
  }

  // ---- Topologia: wyspy i współczynniki rozpływu (odwrócona macierz sieci); pamięć podręczna nie wpływa na wyniki ---------------------------------------------------------------------
  const PAM = new Map(), PAMD = new Map();
  function topologia(g, ok) {
    const key = g.kl + '|' + ok.join(''), m = PAM.get(key); if (m) return m; if (PAM.size > 500) PAM.clear();
    const N = g.w.length, M = ok.length, sas = Array.from({ length: N }, () => []); for (let i = 0; i < M; i++) if (ok[i]) { sas[g.l[i].a].push([g.l[i].b, i]); sas[g.l[i].b].push([g.l[i].a, i]); }
    const c = new Array(N).fill(-1), wys = [], PT = new Float64Array(M * N);
    for (let s = 0; s < N; s++) if (c[s] < 0) {
      const q = [s]; c[s] = wys.length; for (let z = 0; z < q.length; z++) for (const [u] of sas[q[z]]) if (c[u] < 0) { c[u] = c[s]; q.push(u); } wys.push(q); const n = q.length - 1; if (!n) continue;
      const poz = {}; q.forEach((v, i) => { poz[v] = i - 1; }); const W = 2 * n, A = Array.from({ length: n }, (_, i) => { const r = new Float64Array(W); r[n + i] = 1; return r; });
      for (const v of q) for (const [u, li] of sas[v]) { const i = poz[v], j = poz[u], b = 100 / g.l[li].ms; if (i >= 0) { A[i][i] += b; if (j >= 0) A[i][j] -= b; } }
      for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; if (p !== i) [A[i], A[p]] = [A[p], A[i]]; const R = A[i], d = 1 / R[i]; for (let x = i; x < W; x++) R[x] *= d; for (let r = 0; r < n; r++) if (r !== i) { const f = A[r][i]; if (f) { const Q = A[r]; for (let x = i; x < W; x++) Q[x] -= f * R[x]; } } }
      for (const v of q) for (const [u, li] of sas[v]) if (g.l[li].a === v) { const b = 100 / g.l[li].ms, i = poz[v], j = poz[u]; for (const t of q) { const x = poz[t]; if (x >= 0) PT[li * N + t] = b * ((i >= 0 ? A[i][n + x] : 0) - (j >= 0 ? A[j][n + x] : 0)); } }
    }
    const T = { c, wys, PT }; PAM.set(key, T); return T;
  }
  // odległości po liniach (drogi ekip i bieg zakłócenia)
  function drogi(g) { const m = PAMD.get(g.kl); if (m) return m; if (PAMD.size > 40) PAMD.clear(); const N = g.w.length, D = g.w.map((_, i) => g.w.map((__, j) => (i === j ? 0 : 1e6))), H = g.w.map((_, i) => g.w.map((__, j) => (i === j ? 0 : 99))); g.l.forEach(x => { if (x.zw) return; D[x.a][x.b] = D[x.b][x.a] = Math.min(D[x.a][x.b], x.ms); H[x.a][x.b] = H[x.b][x.a] = 1; }); for (let m1 = 0; m1 < N; m1++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { if (D[i][m1] + D[m1][j] < D[i][j]) D[i][j] = D[i][m1] + D[m1][j]; if (H[i][m1] + H[m1][j] < H[i][j]) H[i][j] = H[i][m1] + H[m1][j]; } const r = { D, H }; PAMD.set(g.kl, r); return r; }

  // ---- Fizyka jednej godziny ---------------------------------------------------------------------------------------------------------------------------------------------
  const zegarowa = (s, h = s.h) => (s.h0 + h * s.krok) % 24, godz = (s, h = s.h) => String(zegarowa(s, h)).padStart(2, '0') + ':00';
  const moje = (s, i) => !!s.akt[i] && (!s.wl || !!s.wysp[s.wl[i]].pol);
  // najwyższa moc, na jaką pozwalają pogoda i stan elektrowni
  function mozna(k, i, h) { const s = k.g.s, w = k.g.w[i], e = s.e[i], t = h === undefined ? s.h : h; return w.t === 'wiatr' ? w.m * (h === undefined ? s.wiatr : s.wiatrP[Math.min(t, s.wiatrP.length - 1)]) : w.t === 'slonce' ? w.m * SLONCE[zegarowa(s, t)] : w.m * e.sp; }
  // zakres mocy na najbliższą godzinę [najmniej, najwięcej]
  function zakres(k, i) {
    const s = k.g.s, w = k.g.w[i], e = s.e[i], X = TYPY[w.t]; if (e.st !== 2) return [0, 0]; const mx = mozna(k, i), kr = s.krok * (s.start ? 99 : 1), mi = Math.min(X.min * w.m, mx);
    let hi = Math.min(mx, Math.max(mi, e.p) + X.ramp * w.m * kr), lo = e.luz ? 0 : Math.max(mi, Math.min(e.p, mx) - X.ramp * w.m * kr);
    if (w.t === 'szczyt' && s.mag) { const m = s.mag[s.h]; if (m <= 0) hi = 0; if (m < 0) { lo = hi = -Math.min(w.m, Math.max(0, e.palMax - e.pal) / 0.8); return [Math.round(lo), Math.round(hi)]; } }
    if (e.pal !== null) hi = Math.min(hi, e.pal / s.krok); hi = Math.floor(hi + 1e-6); lo = Math.ceil(Math.min(lo, hi) - 1e-6); return [lo, hi];
  }
  // pobór jednej dzielnicy (MW) i całego odbiorcy
  const dzielnica = (k, i, h) => { const s = k.g.s, w = k.g.w[i], o = s.o[i]; return w.m / 3 * (w.t === 'huta' ? 1 : PROFIL[zegarowa(s, h)] * mroz(s, h)) * o.mn; };
  const mroz = (s, h = s.h) => (s.tpp ? 1 + Math.max(0, 5 - (h === s.h && s.tp ? s.tTeraz : s.tpp[Math.min(h, s.tpp.length - 1)])) * 0.011 : 1);
  function pobor(k, i, d) { const s = k.g.s, o = s.o[i], n = d === undefined ? o.d : d; if (!n) return 0; const st = Math.min(n, o.on), no = n - st; return dzielnica(k, i) * (st + no * (o.zim >= 2 && !s.start ? 1 + (L.poWylaczeniu - 1) / s.krok : 1)); }
  const WLASNE = 0.08;   // rozruch elektrowni cieplnej bierze z sieci 8% jej mocy
  function przelicz(k, { prawda = false } = {}) {
    const g = k.g, s = g.s, N = g.w.length, ok = s.li.map((x, i) => (x.z && x.st !== 1 && s.akt[g.l[i].a] && s.akt[g.l[i].b] ? 1 : 0)), T = topologia(g, ok), p = new Array(N).fill(0), d = new Array(N).fill(0), zk = new Array(N).fill(null);
    const wys = T.wys.map(w => ({ w, P: 0, D: 0, lo: 0, hi: 0, gora: 0, dol: 0, zyje: false, f: 0, reszta: 0 }));
    for (let i = 0; i < N; i++) { const e = s.e[i]; if (!e || !s.akt[i]) continue; const W = wys[T.c[i]]; if (e.st === 2) { const z = zk[i] = zakres(k, i), x = p[i] = ogr(e.cel, z[0], z[1]), rg = TYPY[g.w[i].t].reg * g.w[i].m * (s.nulReg || 1); W.P += x; W.lo += z[0]; W.hi += z[1]; W.gora += Math.min(rg, z[1] - x); W.dol += Math.min(rg, x - z[0]); if (z[1] > 0 || (e.pal === null && i === 0)) W.zyje = true; } }
    for (let i = 0; i < N; i++) { if (!s.akt[i]) continue; const W = wys[T.c[i]]; if (!W.zyje) continue; let x = 0; if (s.o[i]) x = pobor(k, i); else if (s.e[i] && s.e[i].st === 1) x = WLASNE * g.w[i].m; x += s.dod[i] || 0; if (prawda && s.kry) for (const q of s.kry) if (q.w === i && !q.znane && !q.zgasla) x += q.mw; if (s.kry) for (const q of s.kry) if (q.w === i && q.znane && !q.zgasla) x += q.mw; d[i] = x; if (x >= 0) W.D += x; else { W.P -= x; } }
    const inj = new Float64Array(N);
    for (const W of wys) {
      if (!W.zyje) { W.w.forEach(i => { p[i] = 0; }); continue; } const br = W.D - W.P; let r = 0;
      if (br >= 0) { const u = Math.min(br, W.gora); W.f = 50 - (W.gora > 0 ? L.norma * u / W.gora : 0); W.reszta = r = br - u; if (r > 0.5) W.f = 50 - L.norma - r / Math.max(W.D, 1) * 6; if (u > 0) W.w.forEach(i => { if (zk[i]) p[i] += u * Math.min(TYPY[g.w[i].t].reg * g.w[i].m * (s.nulReg || 1), zk[i][1] - p[i]) / W.gora; }); }
      else { const u = Math.min(-br, W.dol); W.f = 50 + (W.dol > 0 ? L.norma * u / W.dol : 0); W.reszta = r = br + u; if (r < -0.5) W.f = 50 + L.norma - r / Math.max(W.D, 25) * 6; if (u > 0) W.w.forEach(i => { if (zk[i]) p[i] -= u * Math.min(TYPY[g.w[i].t].reg * g.w[i].m * (s.nulReg || 1), p[i] - zk[i][0]) / W.dol; }); }
      if (W.f > 53) W.f = 53; if (W.f < 45) W.f = 45; const sd = r > 0 ? 1 - r / Math.max(W.D, 1) : 1, sp = r < 0 ? 1 + r / Math.max(W.P, 1) : 1; W.zapas = W.hi - W.P; W.w.forEach(i => { inj[i] = p[i] * sp - (d[i] >= 0 ? d[i] * sd : d[i] * sp); });
    }
    const M = s.li.length, fl = new Array(M).fill(0), ob = new Array(M).fill(0), PT = T.PT; for (let l = 0; l < M; l++) if (ok[l] && wys[T.c[g.l[l].a]].zyje) { let y = 0; for (let i = 0, b = l * N; i < N; i++) if (inj[i]) y += PT[b + i] * inj[i]; fl[l] = y; ob[l] = Math.abs(y) / g.l[l].max; }
    return { T, wys, p, d, zk, fl, ob, ok, c: T.c, nap: T.c.map((c, i) => (s.akt[i] && wys[c].zyje ? c : -1)) };
  }

  // „Wyrównaj moc”: dopasowuje cele elektrowni do poboru, potem odciąża przeciążone linie, przesuwając moc między elektrowniami
  function wyrownaj(k, wez, limit) {
    const g = k.g, s = g.s, N = g.w.length; let R = przelicz(k); const H = {};
    const lim = (i, z) => { let hi = z[1]; if (limit) { const x = limit(i, z); if (x < hi) hi = Math.max(z[0], x); } return hi; };
    for (const W of R.wys) {
      if (!W.zyje || (wez && !wez(W.w[0]))) continue; const E = W.w.filter(i => s.e[i] && s.e[i].st === 2); let br = W.D; const wolne = []; W.w.forEach(i => { if (R.d[i] < 0) br += R.d[i]; });
      for (const i of E) { const z = R.zk[i]; if (s.e[i].blok) { br -= ogr(s.e[i].cel, z[0], z[1]); continue; } s.e[i].cel = z[0]; br -= z[0]; H[i] = lim(i, z); wolne.push(i); }
      const kol = i => TYPY[g.w[i].t].kol + (s.e[i].pr || 0) * 10; wolne.sort((a, b) => kol(a) - kol(b) || a - b);
      for (let q = 0; q < wolne.length && br > 0;) { const gr = wolne.filter(i => kol(i) === kol(wolne[q])), sw = gr.reduce((a, i) => a + H[i] - s.e[i].cel, 0), u = Math.min(br, sw); if (sw > 0) gr.forEach(i => { s.e[i].cel += u * (H[i] - s.e[i].cel) / sw; }); br -= u; q += gr.length; }
    }
    for (let r = 0; r < 26; r++) {
      R = przelicz(k); let l = -1, m = (s.limL || 1) - 0.015; R.ob.forEach((x, i) => { if (x > m && (!wez || wez(g.l[i].a))) { m = x; l = i; } }); if (l < 0) break;
      const zn = Math.sign(R.fl[l]), nad = Math.abs(R.fl[l]) - g.l[l].max * ((s.limL || 1) - 0.03), c = R.c[g.l[l].a], E = R.wys[c].w.filter(i => H[i] !== undefined); let gora = -1, dol = -1, sg = 9, sd = -9;
      for (const i of E) { const x = R.T.PT[l * N + i] * zn; if (s.e[i].cel < H[i] - 0.5 && x < sg) { sg = x; gora = i; } if (s.e[i].cel > R.zk[i][0] + 0.5 && x > sd) { sd = x; dol = i; } }
      if (gora < 0 || dol < 0 || sd - sg < 0.06) break; const u = Math.min(nad / (sd - sg), H[gora] - s.e[gora].cel, s.e[dol].cel - R.zk[dol][0]); s.e[gora].cel += u; s.e[dol].cel -= u;
    }
    for (const i in H) s.e[i].cel = Math.round(s.e[i].cel); return R;
  }

  // ---- Dziennik i zdarzenia -----------------------------------------------------------------------------------------------------------------------------------------------
  const linia = (g, l) => `${g.w[g.l[l].a].n} – ${g.w[g.l[l].b].n}`, pisz = (k, t, typ = 'siec', kto) => { const s = k.g.s; if (s.proba) return; s.log.push({ h: s.h, g: s.tryb === 'dziennik' ? '' : godz(s), t, typ, kto }); if (s.log.length > 90) s.log.shift(); };
  const ludzie = w => w.m * L.osobNaMW, wMiastach = (k, f) => k.g.w.reduce((a, w, i) => a + (w.t === 'miasto' && k.g.s.akt[i] ? f(w, i) : 0), 0);
  const swieci = k => Math.round(wMiastach(k, (w, i) => (moje(k.g.s, i) ? ludzie(w) * k.g.s.o[i].on / 3 : 0))), wszyscy = k => Math.round(wMiastach(k, w => ludzie(w)));
  const lacza = (g, i) => g.l.map((x, l) => (x.a === i || x.b === i ? l : -1)).filter(l => l >= 0);
  function zgasMiasto(k, i, n = 1) { const o = k.g.s.o[i]; o.d = Math.max(0, o.d - n); }
  // zdarzenia losowe: [waga, rozdziały, warunek/skutek (k) → tekst albo null]
  const jakies = (k, f) => { const l = k.g.w.map((w, i) => i).filter(i => k.g.s.akt[i] && moje(k.g.s, i) && f(k.g.w[i], i)); return l.length ? wybierz(k, l) : -1; };
  const LOSOWE = [
    [3, '123568', k => { const i = jakies(k, (w, j) => w.t === 'miasto' && k.g.s.o[j].d > 1); if (i < 0) return null; zgasMiasto(k, i); return `${k.g.w[i].n}: transformator osiedlowy strzelił i zamilkł. Jedna dzielnica gaśnie.`; }],
    [2, '123568', k => { const i = jakies(k, (w, j) => w.t === 'miasto' && k.g.s.o[j].on > 0); if (i < 0) return null; k.g.s.o[i].mn *= 0.88; return `${k.g.w[i].n}: burmistrz osobiście zgasił neony. Pobór spada o 12%.`; }],
    [2, '123568', k => { const i = jakies(k, (w, j) => w.t === 'miasto' && k.g.s.o[j].on > 0); if (i < 0) return null; k.g.s.o[i].mn *= 1.15; return `${k.g.w[i].n}: ludzie ładują wszystko, co ma wtyczkę. Pobór rośnie o 15%.`; }],
    [2, '12', k => { const i = jakies(k, (w, j) => k.g.s.e[j] && k.g.s.e[j].st === 1); if (i < 0) return null; k.g.s.e[i].r++; return `${k.g.w[i].n}: zawór się zaciął, rozruch potrwa godzinę dłużej. Palacz mówi, że zawór ma charakter.`; }],
    [2, '12', k => { const i = jakies(k, (w, j) => k.g.s.e[j] && k.g.s.e[j].st === 1 && k.g.s.e[j].r > 1); if (i < 0) return null; k.g.s.e[i].r--; return `${k.g.w[i].n}: emerytowana załoga przyszła sama. Rozruch skraca się o godzinę.`; }],
    [2, '2356', k => { const l = k.g.s.li.map((x, j) => j).filter(j => { const x = k.g.s.li[j]; return x.z && !x.st && k.g.s.akt[k.g.l[j].a] && k.g.s.akt[k.g.l[j].b] && moje(k.g.s, k.g.l[j].a); }); if (!l.length) return null; const j = wybierz(k, l); Object.assign(k.g.s.li[j], { z: 0, st: 1, spr: 1, u: 1 }); return `Drzewo na linii ${linia(k.g, j)}. Drzewo wygrało.`; }],
    [2, '356', k => { const l = k.g.s.li.map((x, j) => j).filter(j => k.g.s.li[j].st === 1 && k.g.s.li[j].spr); if (!l.length) return null; const j = wybierz(k, l); Object.assign(k.g.s.li[j], { st: 0, u: 0 }); return `Linia ${linia(k.g, j)} naprawiona przez kogoś, kto nie zostawił nazwiska. Zostawił za to kanapkę.`; }],
    [1, '1238', k => { const e = k.g.s.e[0]; if (e.pal === null) return null; e.pal = Math.min(e.palMax, e.pal + 90); return `${k.g.w[0].n}: w górach padało. Zbiornik zyskał 90 MWh.`; }]
  ];
  function losowe(k, szans) { const s = k.g.s; if (!szansa(k, szans)) return; const l = LOSOWE.filter(x => x[1].includes(String(k.nr))).map(x => [x, x[0]]); for (let q = 0; q < 3; q++) { const t = KG.zWag(k, l)[2](k); if (t) { pisz(k, t, 'los'); s.zd.push({ typ: 'los', t }); return; } } }

  // ---- Prośby z radia ------------------------------------------------------------------------------------------------------------------------------------------------------------
  function nowaProsba(k) {
    const s = k.g.s, zaj = new Set(s.pros.filter(p => p.st < 2).map(p => p.w)), i = jakies(k, (w, j) => w.t === 'miasto' && !zaj.has(j) && s.o[j].mx > 1), wolne = PROSBY.map((_, j) => j).filter(j => !k.g.fakty.byly.includes(j) && (PROSBY[j][4] !== 'beczki' || s.ekipy)); if (i < 0 || !wolne.length) return;
    const j = wybierz(k, wolne), P = PROSBY[j], dl = s.krok > 1 ? Math.max(1, Math.round(P[3] / 2)) : P[3], od = s.h + rzut(k, 1, s.krok > 1 ? 2 : 3); if (od + dl > s.H) return; k.g.fakty.byly.push(j); s.pros.push({ id: j, w: i, n: P[2], od, do: od + dl, st: 0, kto: P[0], t: P[1], na: P[4] }); pisz(k, `${k.g.w[i].n}, ${P[0]}: ${P[1]}`, 'prosba');
  }
  function podziekuj(k, p) {
    const g = k.g, s = g.s; if (p.na === 'oszcz') s.o[p.w].mn *= 0.85; else if (p.na === 'naprawa') { const l = s.li.map((x, i) => i).filter(i => s.li[i].st === 1 && s.li[i].spr && s.akt[g.l[i].a] && s.akt[g.l[i].b]).sort((a, b) => drogi(g).D[p.w][g.l[a].a] - drogi(g).D[p.w][g.l[b].a]); if (l.length) Object.assign(s.li[l[0]], { st: 0, u: 0 }); else s.o[p.w].mn *= 0.9; }
    else if (p.na === 'beczki') (s.ekipy || []).forEach(e => { e.bak++; }); else if (p.na === 'rece') (s.ekipy || []).forEach(e => { if (e.t > 0) e.t--; else if (e.r > 1) e.r--; }); else s.e.forEach((e, i) => { if (e && e.pal !== null && s.akt[i] && moje(s, i)) e.pal = Math.min(e.palMax, e.pal + g.w[i].m * 0.6 * s.krok); });
  }
  function rozliczProsby(k) {
    const s = k.g.s; for (const p of s.pros) { if (p.st > 1) continue; if (p.st === 0 && s.h >= p.od) { p.st = 4; continue; } if (p.st !== 1) continue; if (s.h >= p.od && s.o[p.w].on < p.n) { p.st = 3; k.g.fakty.zlamane.push([p.w, p.kto, k.nr]); s.o[p.w].mn *= 1.12; pisz(k, `${k.g.w[p.w].n}, ${p.kto}: miało świecić, a jest ciemno. Zapamiętamy.`, 'zle'); s.zd.push({ typ: 'zle', w: p.w }); } else if (s.h + 1 >= p.do) { p.st = 2; k.g.fakty.dotrzymane.push([p.w, p.kto, k.nr]); podziekuj(k, p); pisz(k, `${k.g.w[p.w].n}, ${p.kto}: dziękujemy. ${DZIEKI[p.na][0].toUpperCase() + DZIEKI[p.na].slice(1)}.`, 'dobre'); s.zd.push({ typ: 'dobre', w: p.w }); } }
  }

  // ---- Ekipy: { n, kto, poz, bak, zad: null | { typ: 'linia' | 'szpital' | 'ewak' | 'baza' | 'jedz', cel }, t godziny drogi, r godziny pracy } -----------------------------------------------------
  const cEkipy = (k, e, typ, cel) => { const g = k.g, D = drogi(g).D, x = typ === 'linia' ? Math.min(D[e.poz][g.l[cel].a], D[e.poz][g.l[cel].b]) : D[e.poz][cel]; return x ? Math.ceil(x / e.v / (g.s.krok || 1)) : 0; };
  const cPracy = (k, e, typ, cel) => (typ === 'linia' ? Math.max(1, Math.ceil((k.g.s.li[cel].u || 1) / e.pr / k.g.s.krok)) : typ === 'ewak' ? 2 : 0);
  function zlec(k, ei, typ, cel) {
    const g = k.g, s = g.s, e = s.ekipy && s.ekipy[ei]; if (!e) return { ok: false, blad: 'Nie ma takiej ekipy.' }; if (e.ranna) return { ok: false, blad: `Ekipa ${e.n} nie wyjedzie w tym rozdziale.` };
    if (typ === null) { e.zad = null; e.t = e.r = 0; return { ok: true }; } if (typ === 'baza') cel = s.baza; const w = typ === 'linia' ? null : g.w[cel];
    if (typ === 'linia' && s.li[cel].spr && s.li[cel].st !== 1) return { ok: false, blad: 'Ta linia jest sprawna.' }; if ((typ === 'szpital' || typ === 'ewak') && (!s.szp || !s.szp[cel] || s.szp[cel].st !== 0)) return { ok: false, blad: 'Tu nie ma działającego szpitala.' };
    if (typ === 'szpital' && !e.bak) return { ok: false, blad: `Ekipa ${e.n} nie ma ropy. Po beczki trzeba wrócić do bazy.` }; if (s.ekipy.some((x, i) => i !== ei && x.zad && x.zad.typ === typ && x.zad.cel === cel && typ !== 'szpital' && typ !== 'baza')) return { ok: false, blad: 'Jedzie tam już inna ekipa.' };
    e.zad = { typ, cel }; e.t = cEkipy(k, e, typ, cel); e.r = typ === 'linia' && !s.li[cel].spr ? 1 : cPracy(k, e, typ, cel); return { ok: true, tekst: `Ekipa ${e.n}: ${typ === 'linia' ? 'linia ' + linia(g, cel) : w.n}, ${e.t + Math.max(typ === 'linia' ? 1 : 0, e.r)} h` };
  }
  function ruchEkip(k) {
    const g = k.g, s = g.s; if (!s.ekipy) return; for (const e of s.ekipy) {
      if (!e.zad) continue; if (e.t > 0) { e.t--; if (e.t > 0) continue; e.poz = e.zad.typ === 'linia' ? (drogi(g).D[e.poz][g.l[e.zad.cel].a] <= drogi(g).D[e.poz][g.l[e.zad.cel].b] ? g.l[e.zad.cel].a : g.l[e.zad.cel].b) : e.zad.cel; if (e.zad.typ === 'linia' || e.zad.typ === 'ewak') continue; }
      const z = e.zad; if (z.typ === 'linia') { const x = s.li[z.cel]; if (!x.spr) { x.spr = 1; if (x.st === 0) { pisz(k, `Ekipa ${e.n}: linia ${linia(g, z.cel)} jest cała.`, 'ekipa'); e.zad = null; continue; } x.st = 1; x.z = 0; e.r = cPracy(k, e, 'linia', z.cel); } else if (x.st === 0) { e.zad = null; continue; } e.r--; if (e.r <= 0) { Object.assign(x, { st: 0, u: 0, spr: 1 }); if (s.auto && k.nr !== 5 && k.nr !== 7) x.z = 1; pisz(k, `Ekipa ${e.n}: linia ${linia(g, z.cel)} naprawiona${x.z ? ' i włączona' : ''}.`, 'ekipa'); s.zd.push({ typ: 'naprawa', l: z.cel }); e.zad = null; } }
      else if (z.typ === 'szpital') { const q = s.szp[z.cel]; if (q.st === 0 && e.bak > 0) { q.z += s.beczka; e.bak--; pisz(k, `${g.w[z.cel].n}, szpital: beczka ropy, +${s.beczka} h.`, 'ekipa'); s.zd.push({ typ: 'dobre', w: z.cel }); } e.zad = null; }
      else if (z.typ === 'ewak') { const q = s.szp[z.cel]; e.r--; if (q.st !== 0) { e.zad = null; continue; } if (e.r <= 0) { q.st = 2; pisz(k, `${g.w[z.cel].n}: szpital przewieziony. Pod opieką zostaje siedem osób na dziesięć, resztę zabrały rodziny.`, 'ekipa'); e.zad = null; } }
      else { if (z.typ === 'baza') { e.bak = Math.max(e.bak, e.bmax); pisz(k, `Ekipa ${e.n} w bazie, bagażnik pełen ropy.`, 'ekipa'); } e.zad = null; }
    }
  }

  // ---- Rozegranie godziny -----------------------------------------------------------------------------------------------------------------------------------------------------------
  function padaWyspa(k, W, t) { const s = k.g.s; W.w.forEach(i => { if (s.e[i] && s.e[i].st) { s.e[i].st = i === 0 ? 2 : 0; s.e[i].p = s.e[i].cel = 0; s.e[i].r = 0; } if (s.o[i]) s.o[i].d = 0; }); W.w.forEach(i => { s.padl[i] = 1; }); s.stat.padla++; pisz(k, t, 'zle'); s.zd.push({ typ: 'padla', w: W.w.slice() }); }
  function godzina(k) {
    const g = k.g, s = g.s, R0 = RZ[k.nr]; if (k.wynik || s.tryb === 'dziennik' || s.etap === 'klucz') return { ok: false, blad: 'Teraz zegar stoi.' }; s.zd = []; s.padl = {}; if (R0.przed) R0.przed(k); let R;
    for (let r = 0; r < 70; r++) {
      R = przelicz(k, { prawda: true }); let zm = false;
      for (let l = 0; l < s.li.length; l++) { const x = s.li[l]; if (x.z && x.st === 2 && (R.nap[g.l[l].a] >= 0 || R.nap[g.l[l].b] >= 0)) { Object.assign(x, { z: 0, st: 1, spr: 1 }); pisz(k, `Zwarcie! Linia ${linia(g, l)} jest zerwana.`, 'zle'); s.zd.push({ typ: 'zwarcie', l }); const D = drogi(g).D, m = g.w.map((_, i) => i).filter(i => s.o[i] && s.o[i].d > 0 && R.nap[i] >= 0 && moje(s, i)).sort((a, b) => D[a][g.l[l].a] - D[b][g.l[l].a])[0]; if (m !== undefined) { zgasMiasto(k, m); pisz(k, `${g.w[m].n}: szarpnięcie wyłączyło jedną dzielnicę.`, 'zle'); } zm = true; } }
      if (zm) continue;
      for (const W of R.wys) {
        if (!W.zyje || !s.akt[W.w[0]] || s.padl[W.w[0]]) continue;
        if (W.f < L.padnij) { padaWyspa(k, W, `Częstotliwość ${KG.liczba(W.f, 1)} Hz. Zabrakło ${KG.liczba(W.reszta)} MW i sieć zgasła w całości.`); zm = true; break; }
        if (W.f < L.zrzut) { const m = W.w.filter(i => s.o[i] && s.o[i].d > 0).sort((a, b) => (g.w[a].t === 'huta' ? -1 : 0) - (g.w[b].t === 'huta' ? -1 : 0) || g.w[a].szp - g.w[b].szp || s.o[b].d - s.o[a].d || a - b)[0]; if (m === undefined) { padaWyspa(k, W, 'Za mało mocy nawet na rozruch. Sieć zgasła.'); zm = true; break; } zgasMiasto(k, m); s.stat.zrzuty++; s.zd.push({ typ: 'zrzut', w: m, f: W.f }); pisz(k, `${KG.liczba(W.f, 1)} Hz: automat wyłączył dzielnicę. ${g.w[m].n}.`, 'zle'); zm = true; break; }
        if (W.f > L.za_duzo) { const bl = W.w.filter(i => s.e[i] && s.e[i].st === 2 && R.zk[i][0] > 0).sort((a, b) => R.zk[a][0] - R.zk[b][0]), m = bl.find(i => R.zk[i][0] >= -W.reszta) ?? bl[bl.length - 1]; if (m !== undefined) { Object.assign(s.e[m], { st: 0, p: 0, cel: 0 }); s.stat.zrzuty++; pisz(k, `${KG.liczba(W.f, 1)} Hz: za dużo mocy, ${g.w[m].n} wyłącza się sama.`, 'zle'); s.zd.push({ typ: 'zrzut', w: m, f: W.f }); zm = true; break; } }
      }
      if (zm) continue; let w = -1; for (let l = 0; l < s.li.length; l++) if (R.ob[l] > L.przeciaz || (R.ob[l] > 1.005 && s.li[l].cie >= 1)) if (w < 0 || R.ob[l] > R.ob[w]) w = l;
      if (w >= 0) { Object.assign(s.li[w], { z: 0, cie: 0 }); s.stat.zrzuty++; pisz(k, `Linia ${linia(g, w)}: ${Math.round(R.ob[w] * 100)}% obciążenia. Wypadła.`, 'zle'); s.zd.push({ typ: 'wypadla', l: w }); continue; } break;
    }
    const wNormie = { f: 50 };
    R.wys.forEach(W => { if (!W.zyje) return; const m = moje(s, W.w[0]); if (m && W.D > wNormie.D || wNormie.D === undefined) { wNormie.D = W.D; wNormie.f = W.f; } });
    s.f = wNormie.f; s.li.forEach((x, l) => { x.f = R.fl[l]; x.cie = R.ob[l] > 1.005 ? x.cie + 1 : 0; if (x.z && R.nap[g.l[l].a] >= 0) x.spr = 1; });
    g.w.forEach((w, i) => {
      if (!s.akt[i]) return; const e = s.e[i], o = s.o[i];
      if (e) { if (e.st === 2) { e.p = Math.round(R.p[i]); e.luz = 0; if (e.pal !== null) { e.pal = ogr(e.pal - (e.p > 0 ? e.p : e.p * 0.8) * s.krok + (e.dop || 0) * s.krok, 0, e.palMax); if (e.pal < 1 && i && w.t !== 'szczyt' && w.t !== 'woda') { e.st = 0; e.p = e.cel = 0; pisz(k, `${w.n}: koniec paliwa. Kotły stygną.`, 'zle'); } } } else { e.p = 0; if (e.pal !== null) e.pal = ogr(e.pal + (e.dop || 0) * s.krok, 0, e.palMax); if (e.st === 1) { if (R.nap[i] < 0) { e.st = 0; pisz(k, `${w.n}: rozruch przerwany, zabrakło prądu z sieci.`, 'zle'); } else if (--e.r <= 0) { e.st = 2; e.luz = 1; e.p = e.cel = 0; pisz(k, `${w.n}: blok gotowy. Godzinę może kręcić się na pusto, potem daje co najmniej ${KG.liczba(TYPY[w.t].min * w.m)} MW.`, 'dobre'); s.zd.push({ typ: 'dobre', w: i }); } } else if (e.st === 3 && --e.r <= 0) { e.st = 0; pisz(k, `${w.n}: awaria usunięta, można uruchamiać.`, 'ekipa'); } } }
      if (o) { const by = o.on; o.on = R.nap[i] >= 0 ? o.d : 0; if (o.on > 0) { if (!by && w.t === 'miasto') { s.zd.push({ typ: 'swiatlo', w: i }); if (moje(s, i) && !g.fakty.pierwsze) { g.fakty.pierwsze = [i, godz(s)]; pisz(k, `${w.n}: pierwsze światło od 21:14.`, 'dobre'); } } o.zim = 0; } else { if (by && w.t === 'miasto' && moje(s, i)) s.zd.push({ typ: 'ciemno', w: i }); o.zim += s.krok; } }
    });
    if (s.pros) rozliczProsby(k); ruchEkip(k); obietnice(k); s.stat.swiatlo += swieci(k) / Math.max(1, wszyscy(k)); s.stat.god++;
    if (R0.po) R0.po(k, R); s.h++;
    if (!k.wynik && s.etap !== 'klucz') { if (s.wiatrP) s.wiatr = ogr(s.wiatrP[Math.min(s.h, s.wiatrP.length - 1)] + (los(k) - 0.5) * (s.wiatrBlad || 0.2), 0.02, 1); if (s.tp) s.tTeraz = s.tp[Math.min(s.h, s.tp.length - 1)]; if (s.h < s.H) { losowe(k, s.szLos || 0); if (s.pros && s.szPros && s.h < s.H - 2 && szansa(k, s.szPros)) nowaProsba(k); if (!s.proba) { RADIO.forEach(r => { if (r[0] === k.nr && r[1] === s.h) pisz(k, r[3], 'radio', r[2]); }); if (s.h % 3 === 2) pisz(k, STRZEPY[(k.los + s.h) % STRZEPY.length], 'strzep'); } } if (R0.nowa) R0.nowa(k); if (s.auto && !s.proba) wyrownaj(k, i => moje(s, i)); }
    if (!k.wynik) R0.koniec(k); return { ok: true, zd: s.zd };
  }
  // obietnice ważne do końca kampanii: { w miasto, n dzielnice, zl: 1 złamana, r rozdział, kto }
  function obietnice(k) { const s = k.g.s; if (k.nr < 5) return; for (const o of k.g.fakty.gwarancje) if (!o.zl && s.o[o.w] && moje(s, o.w) && s.h >= (o.od || 0) && s.o[o.w].on < Math.min(o.n, s.o[o.w].mx)) { o.zl = k.nr; pisz(k, `${k.g.w[o.w].n}: gwarancja złamana. ${o.kto} wyłącza radio.`, 'zle'); s.zd.push({ typ: 'zle', w: o.w }); } }

  // ---- Ruchy gracza ---------------------------------------------------------------------------------------------------------------------------------------------------------------
  const nie = blad => ({ ok: false, blad }), poRuchu = k => { const s = k.g.s; if (s.auto) wyrownaj(k, i => moje(s, i)); return { ok: true }; };
  function przelaczLinie(k, l) {
    const g = k.g, s = g.s, x = s.li[l], q = g.l[l]; if (!s.akt[q.a] || !s.akt[q.b]) return nie('Ta linia jest poza zasięgiem nastawni.'); if (x.z) { x.z = 0; return poRuchu(k); } if (x.st === 1) return nie('Linia jest zerwana. Najpierw ekipa.'); if (!moje(s, q.a) && !moje(s, q.b)) return nie('To cudza sieć.');
    if (moje(s, q.a) !== moje(s, q.b)) return nie('Po drugiej stronie jest inna sieć. Najpierw synchroskop.'); x.z = 1; return poRuchu(k);
  }
  function ustawDzielnice(k, i, n) { const s = k.g.s, o = s.o[i]; if (!o || !s.akt[i]) return nie('Tu nie ma odbiorców.'); if (!moje(s, i)) return nie('Tym miastem zarządza kto inny.'); if (n > o.mx) return nie(o.mx ? 'Tyle dzielnic już nie da się włączyć.' : 'Ten piec zastygł na dobre.'); o.d = ogr(n, 0, o.mx); return poRuchu(k); }
  function ustawMoc(k, i, x) { const s = k.g.s, e = s.e[i]; if (!e || !moje(s, i)) return nie('Tu nie ma twojej elektrowni.'); if (e.st !== 2) return nie('Ta elektrownia teraz nie pracuje.'); if (k.g.w[i].t === 'szczyt' && s.mag) return nie('Tę elektrownię ustawia grafik doby.'); const z = zakres(k, i); e.cel = Math.round(ogr(x, z[0], z[1])); if (s.auto) e.blok = 1; return s.auto ? poRuchu(k) : { ok: true }; }
  function uruchom(k, i) {
    const s = k.g.s, w = k.g.w[i], e = s.e[i], X = TYPY[w.t]; if (!e || !moje(s, i)) return nie('Tu nie ma twojej elektrowni.'); if (e.st === 1) return nie('Rozruch już trwa.'); if (e.st === 2) return nie('Ta elektrownia już pracuje.'); if (e.st === 3) return nie(`Awaria, jeszcze ${e.r} h.`);
    if (e.pal !== null && e.pal < w.m * 0.3) return nie('Za mało paliwa na rozruch.'); if (i && przelicz(k).nap[i] < 0) return nie('Rozruch wymaga prądu z sieci. Doprowadź tu linię pod napięciem.'); if (!X.start) { e.st = 2; e.p = 0; e.cel = 0; } else { e.st = 1; e.r = Math.max(1, Math.ceil(X.start / s.krok)); } return poRuchu(k);
  }
  function zatrzymaj(k, i) { const s = k.g.s, e = s.e[i]; if (!e || !moje(s, i) || !e.st || e.st === 3) return nie('Ta elektrownia nie pracuje.'); e.st = 0; e.p = e.cel = 0; e.r = 0; return poRuchu(k); }
  function blokuj(k, i) { const e = k.g.s.e[i]; if (!e) return nie('Tu nie ma elektrowni.'); e.blok = e.blok ? 0 : 1; return poRuchu(k); }
  // „Rozdziel światło”: dzielnice dobrane do mocy i linii; pierwsze są gwarancje, prośby, miasta z gwiazdką, szpitale i to, co już świeci (w mrozie także najzimniejsze domy)
  function rozdziel(k) { const g = k.g, s = g.s; dobierz(k, { wez: i => moje(s, i), margines: 0.04, prio: (i, j) => { const o = s.o[i], w = g.w[i]; return (w.t === 'huta' ? (j === 1 && s.tpp ? 5 : -7) : 0) + (wGwar(k, i, j) ? 40 : 0) + (o.wazne ? 12 : 0) + (wProsbie(s, i, j) ? 15 : 0) + (w.szp && j === 1 ? 9 : 0) + (o.T !== undefined ? (17 - o.T) * 1.6 * o.iz : 0) + (j <= o.on ? 3 : 0) - j * (s.tpp ? 3.2 : 1); } }); return { ok: true }; }
  function wazne(k, i) { const o = k.g.s.o[i]; if (!o || !moje(k.g.s, i)) return nie('Tu nie ma twoich odbiorców.'); o.wazne = o.wazne ? 0 : 1; return { ok: true }; }
  function kolejnosc(k, i, x) { const e = k.g.s.e[i]; if (!e || !moje(k.g.s, i)) return nie('Tu nie ma twojej elektrowni.'); e.pr = ogr(x, -1, 1); return poRuchu(k); }
  // zapas na liniach: do jakiej części przepustowości „Wyrównaj” wypełnia linie
  function zapasLinii(k, x) { k.g.s.limL = x; return poRuchu(k); }
  function automat(k) { const s = k.g.s; s.auto = s.auto ? 0 : 1; return poRuchu(k); }
  function prosba(k, i, tak) { const p = k.g.s.pros[i]; if (!p || p.st !== 0) return nie('Ta prośba już nieaktualna.'); p.st = tak ? 1 : 4; return { ok: true }; }
  // skutek utraty jednej linii: ilu ludzi zgaśnie i które linie się przeciążą
  function skutek(k, l) { const g = k.g, s = g.s, x = s.li[l]; if (!x.z) return { ludzie: 0, linie: [] }; const A = przelicz(k); x.z = 0; const R = przelicz(k); x.z = 1; let n = 0; g.w.forEach((w, i) => { if (w.t === 'miasto' && s.o[i] && s.o[i].d && A.nap[i] >= 0) { if (R.nap[i] < 0) n += ludzie(w) * s.o[i].d / 3; } }); R.wys.forEach(W => { if (W.zyje && W.f < L.zrzut) n += W.reszta * L.osobNaMW; }); return { ludzie: Math.round(n), linie: R.ob.map((o, i) => i).filter(i => R.ob[i] > 1.005 && A.ob[i] <= 1.005) }; }

  // Najbliższy sensowny ruch: { t tekst, w węzeł | l linia | co: nazwa narzędzia } – jedna linijka na pulpicie
  function podpowiedz(k) {
    const g = k.g, s = g.s, n = i => g.w[i].n; if (k.wynik) return { t: '' };
    if (s.tryb === 'dziennik') { const ile = Object.keys(s.odcz).length, X = SPRAWY[s.spr]; return !ile ? { t: 'Zaznacz na mapie trzy lub cztery stacje daleko od siebie i zadzwoń.' } : ile < 3 ? { t: 'Trzy zapisy to minimum. Zadzwoń jeszcze gdzieś.' } : { t: X.ile === 2 ? 'Przyłóż linijkę w dwóch miejscach. Każda stacja ma pasować do jednego z nich.' : 'Przyłóż linijkę tam, gdzie zapis był najwcześniejszy. Gdy wszystkie starty są równe, to tutaj.' }; }
    if (s.etap === 'klucz') return { t: 'Zdecyduj, co dalej z kluczem.', co: 'klucz' }; const R = przelicz(k), W = naszaWyspa(k, R), pr = s.pros.findIndex(p => p.st === 0);
    const zla = R.wys.find(x => x.zyje && moje(s, x.w[0]) && s.akt[x.w[0]] && (x.f < 50 - L.norma - 0.01 || x.f > 50 + L.norma + 0.01)); if (zla) return zla.f < 50 ? { t: `Brakuje ${KG.liczba(zla.reszta)} MW. Podnieś moc albo wyłącz dzielnicę.`, w: zla.w.filter(i => s.o[i] && s.o[i].d > 0)[0] } : { t: `Za dużo mocy o ${KG.liczba(-zla.reszta)} MW. Włącz dzielnicę albo zatrzymaj blok.`, w: zla.w.filter(i => s.o[i] && s.o[i].d < s.o[i].mx)[0] };
    const prz = R.ob.reduce((b, x, l) => (x > 1.005 && (b < 0 || x > R.ob[b]) ? l : b), -1); if (prz >= 0) return { t: `Linia ${linia(g, prz)}: ${Math.round(R.ob[prz] * 100)}%. ${R.ob[prz] > L.przeciaz ? 'Wypadnie w tej godzinie.' : 'Dwie takie godziny i wypadnie.'}`, l: prz };
    const luz = W && W.w.filter(i => s.e[i] && s.e[i].luz), dol = luz && luz.length ? W.w.reduce((a, i) => a + (s.e[i] && s.e[i].st === 2 ? (s.e[i].luz ? TYPY[g.w[i].t].min * g.w[i].m : zakres(k, i)[0]) : 0), 0) : 0; if (dol > W?.D * 1.02) { const c = W.w.find(i => s.o[i] && s.o[i].d < s.o[i].mx); return { t: `${n(luz[0])} za godzinę potrzebuje odbiorców na ${KG.liczba(dol)} MW, świeci ${KG.liczba(W.D)} MW.`, w: c === undefined ? luz[0] : c }; }
    if (s.szp) { const h = Object.keys(s.szp).map(Number).filter(i => s.szp[i].st === 0 && !(R.nap[i] >= 0 && s.o[i].d) && s.szp[i].z <= 3 && !(s.ekipy || []).some(e => e.zad && e.zad.cel === i && e.zad.typ !== 'linia')).sort((a, b) => s.szp[a].z - s.szp[b].z)[0]; if (h !== undefined) return { t: `${n(h)}: szpital ma ropę na ${s.szp[h].z} h.`, w: h }; }
    if (pr >= 0) return { t: `${n(s.pros[pr].w)} prosi o prąd. Obiecujesz?`, w: s.pros[pr].w };
    if (s.pociagi > 0) { const c = g.w.map((_, i) => i).filter(i => g.w[i].t === 'wegiel').sort((a, b) => s.e[a].pal / g.w[a].m - s.e[b].pal / g.w[b].m)[0]; return { t: `Skład węgla czeka na adres. Najmniej zostało: ${n(c)}.`, w: c }; }
    if (s.um) { const u = s.um.find(x => x.st === 0); if (u) return { t: `${u.n} czeka na odpowiedź w sprawie prądu.`, co: 'grafik' }; }
    const roz = g.w.findIndex((w, i) => s.e[i] && s.e[i].st === 0 && R.nap[i] >= 0 && moje(s, i) && (s.e[i].pal === null || s.e[i].pal > w.m * 0.5) && !(s.graf && s.graf[i] !== undefined) && (s.H - s.h) * s.krok > TYPY[w.t].start && s.wyl !== i); if (roz >= 0) return { t: `${n(roz)} ma napięcie z sieci. Można uruchomić.`, w: roz };
    if (s.wl) { for (let l = 0; l < g.l.length; l++) { const S = synchro(k, l); if (S && !S.blad && !s.wysp[S.j].pol && warunek(k, S.j).ok) return { t: `${WYSPIARZE[s.wysp[S.j].op].w} zgadza się na połączenie. Otwórz synchroskop.`, l }; } }
    if (s.gr) { const G = s.gr.find(x => x.ak && x.hist.length && x.hist[x.hist.length - 1].h === s.h - 1); if (G) return { t: `${GRUPY[G.n].n} są gdzieś przy linii ${linia(g, G.hist[G.hist.length - 1].l)}. Ustaw patrol tam, dokąd pójdą.`, l: G.hist[G.hist.length - 1].l }; }
    if (s.tryb === 'ciecie') { if (s.kry.some(q => !q.znane) && !s.mier.length) return { t: 'Załóż mierniki na linie, a potem przesuń zegar. Nadwyżka płynie do kryjówki.' }; const q = s.kry.find(x => x.znane && !x.zgasla); if (q && R.nap[q.w] >= 0) return { t: `${n(q.w)} ma jeszcze prąd. Przetnij wszystkie drogi, którymi dochodzi.`, w: q.w }; }
    const zam = g.l.findIndex((q, l) => !s.li[l].z && s.li[l].st !== 1 && s.li[l].wyp !== s.h && s.akt[q.a] && s.akt[q.b] && moje(s, q.a) && moje(s, q.b) && (R.nap[q.a] >= 0) !== (R.nap[q.b] >= 0) && s.tryb !== 'ciecie'); if (zam >= 0) return { t: `Zamknij linię ${linia(g, zam)}, a prąd pójdzie dalej.`, l: zam };
    const zer = s.ekipy ? s.li.findIndex((x, l) => x.st === 1 && x.spr && s.akt[g.l[l].a] && s.akt[g.l[l].b] && !s.ekipy.some(e => e.zad && e.zad.typ === 'linia' && e.zad.cel === l)) : -1; if (zer >= 0 && s.ekipy.some(e => !e.zad && !e.ranna)) return { t: `Ekipa czeka. Zerwana linia: ${linia(g, zer)}.`, l: zer };
    const c = g.w.findIndex((w, i) => w.t === 'miasto' && s.o[i] && s.o[i].d < s.o[i].mx && R.nap[i] >= 0 && moje(s, i) && W && W.zapas > dzielnica(k, i) * 1.6 + 5); if (c >= 0) return { t: `Zapas ${KG.liczba(W.zapas)} MW. Można włączyć dzielnicę: ${n(c)}.`, w: c };
    return { t: 'Pulpit w porządku. Przesuń zegar.', co: 'godzina' };
  }

  // ---- Początek rozdziału sieciowego ---------------------------------------------------------------------------------------------------------------------------------------------------
  function siec(k, X) {
    const g = k.g, N = g.w.length; g.s = Object.assign({ nr: k.nr, tryb: 'siec', h: 0, H: 10, h0: 21, krok: 1, akt: new Array(N).fill(1), dod: new Array(N).fill(0), log: [], zd: [], pros: [], stat: { swiatlo: 0, god: 0, padla: 0, zrzuty: 0 }, auto: k.nr > 1 ? 1 : 0, f: 50, wiatr: 0.4, beczka: 4, baza: 0, szLos: 0.3, szPros: 0.35 }, X); const s = g.s;
    s.e = g.w.map(w => (elektrownia(w) ? { p: 0, cel: 0, st: 0, r: 0, pal: null, palMax: 0, blok: 0, sp: 1 } : null)); s.o = g.w.map((w, i) => (odbiorca(w) ? { d: 0, on: 0, mx: g.fakty.zastygle.includes(i) ? 0 : 3, mn: 1, zim: 6 } : null)); s.li = g.l.map(() => ({ z: 0, st: 0, spr: 1, u: 0, cie: 0, f: 0 }));
    Object.assign(s.e[0], { st: 2 }); return s;
  }
  const wezEkipy = (k, n, bak) => { k.g.s.ekipy = k.g.ekipy.slice(0, n).map(e => Object.assign({}, e, { poz: k.g.s.baza, zad: null, t: 0, r: 0, bak, ranna: 0 })); };
  // sieć, która już świeci: wszystkie elektrownie pracują, odbiorcy dobrani do mocy
  function rozswietl(k, { ile = 1, wez = () => true, moc = () => 1 } = {}) {
    const g = k.g, s = g.s; g.w.forEach((w, i) => { if (s.akt[i] && s.e[i] && wez(i) && moc(i)) { s.e[i].st = 2; s.e[i].p = w.m * 0.6; } }); s.li.forEach((x, l) => { const q = g.l[l]; if (s.akt[q.a] && s.akt[q.b] && wez(q.a) && wez(q.b) && !x.st) x.z = 1; }); s.start = 1;
    dobierz(k, { margines: 0.06, wez, ile }); s.start = 0; const R = przelicz(k); g.w.forEach((w, i) => { if (wez(i)) { if (s.e[i] && s.e[i].st === 2) s.e[i].p = s.e[i].cel = Math.round(R.p[i]); if (s.o[i]) { s.o[i].on = R.nap[i] >= 0 ? s.o[i].d : 0; s.o[i].zim = s.o[i].on ? 0 : 6; if (!s.o[i].on) s.o[i].d = 0; } } }); s.li.forEach((x, l) => { x.f = R.fl[l]; });
  }
  const start = k => { const s = k.g.s; if (s.proba) return; RADIO.forEach(r => { if (r[0] === k.nr && r[1] === 0) pisz(k, r[3], 'radio', r[2]); }); };
  // cele liczone z wylosowanej planszy: kilka przebiegów bota pokazuje, co jest do osiągnięcia; poziom trudności wybiera, które z nich trzeba dogonić
  function probki(k, f, n) { const b = JSON.stringify(k), wy = []; n = n || L.probek[KG.POZIOMY[k.poz].nr]; for (let j = 0; j < n; j++) { const x = JSON.parse(b); x.los = (k.los * 48271 + (j + 1) * 733103) % 2147483646 + 1; x.g.s.proba = 1; bot(x); wy.push(f(x)); } return wy.sort((a, c) => a - c); }
  const kw = (l, q) => { const x = ogr(q, 0, 1) * (l.length - 1), i = Math.floor(x); return l[i] + ((l[i + 1] === undefined ? l[i] : l[i + 1]) - l[i]) * (x - i); };
  // cel do przekroczenia (im więcej, tym lepiej): { cel, srebro, zloto }
  function progi(k, l, { q = L.kwantyl, krok = 1, skok = 0.05, max = Infinity, sufit = Infinity } = {}) { const nr = KG.POZIOMY[k.poz].nr, c = Math.min(Math.max(kw(l, q[nr]) * L.luz[nr], l[l.length - 1] * 0.6), l[l.length - 1], sufit), z = Math.min(max, Math.max(l[l.length - 1], c * (1 + skok))), o = x => Math.floor(x / krok + 1e-9) * krok; return { cel: o(c), srebro: o(c + (z - c) * 0.5), zloto: o(z) }; }
  const medal = (x, P) => (x >= P.zloto ? 3 : x >= P.srebro ? 2 : 1);

  // ---- Dobór odbiorców (bot i cudze wyspy) ---------------------------------------------------------------------------------------------------------------------------------------------
  function dobierz(k, { prio, margines = 0.04, wez = () => true, ile = 1, limit, chron = () => 0 } = {}) {
    const g = k.g, s = g.s, N = g.w.length, pr = prio || ((i, j) => (g.w[i].t === 'huta' ? -5 : 0) + (g.w[i].szp && j === 1 ? 9 : 0) + (j <= s.o[i].on ? 3 : 0) - j); let R = przelicz(k);
    for (const W of R.wys) {
      const O = W.w.filter(i => s.o[i] && s.akt[i] && wez(i)); if (!W.zyje) { continue; } if (!O.length) continue;
      let cap = 0, lo = 0, wl = 0; W.w.forEach(i => { if (R.zk[i]) { cap += limit ? Math.max(R.zk[i][0], Math.min(R.zk[i][1], limit(i, R.zk[i]))) : R.zk[i][1]; lo += R.zk[i][0]; } if (!s.o[i]) wl += R.d[i]; }); const l = [];
      O.forEach(i => { for (let j = 1; j <= s.o[i].mx; j++) l.push([pr(i, j), i, j]); s.o[i].d = 0; }); l.sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2]); let D = wl; const gr = Math.min(cap * (1 - margines), ile < 1 ? cap * ile : 1e9);
      for (const [v, i, j] of l) { if (s.o[i].d !== j - 1) continue; if (v < -50 && D >= lo) continue; const x = pobor(k, i, j) - pobor(k, i, j - 1); if (D + x <= gr || (D < lo && D + x <= cap)) { s.o[i].d = j; D += x; } }
    }
    for (let r = 0; r < 70; r++) {
      wyrownaj(k, wez, limit); R = przelicz(k); let w = -1; R.ob.forEach((x, l) => { if (x > (s.limL || 1) && wez(g.l[l].a) && (w < 0 || x > R.ob[w])) w = l; }); if (w < 0) break; const zn = Math.sign(R.fl[w]); let b = -1, bv = 0.04;
      for (const i of R.wys[R.c[g.l[w].a]].w) if (s.o[i] && s.o[i].d > 0 && wez(i) && s.o[i].d > chron(i)) { const v = -R.T.PT[w * N + i] * zn * (g.w[i].szp && s.o[i].d === 1 ? 0.3 : 1); if (v > bv) { bv = v; b = i; } }
      let e = -1, ev = Math.max(bv + 0.05, 0.2); const We = R.wys[R.c[g.l[w].a]]; for (const i of We.w) if (i && R.zk[i] && R.zk[i][0] > 0 && R.p[i] <= R.zk[i][0] + 1 && wez(i) && We.hi - R.zk[i][1] > We.D * 1.05) { const v = R.T.PT[w * N + i] * zn; if (v > ev) { ev = v; e = i; } } if (e >= 0) { s.e[e].st = 0; s.e[e].p = s.e[e].cel = 0; continue; }
      if (b < 0) { const o = R.ob[w]; s.li[w].z = 0; const Q = przelicz(k); if (Math.max(...Q.ob) < o && Q.wys.length === R.wys.length) { s.li[w].wyp = s.h; continue; } s.li[w].z = 1; const m = R.wys[R.c[g.l[w].a]].w.filter(i => s.o[i] && s.o[i].d > chron(i) && wez(i)).sort((x, y) => s.o[y].d - s.o[x].d)[0]; if (m === undefined) break; s.o[m].d--; continue; } s.o[b].d--;
    }
    // zostało za dużo albo za mało odbiorców na którejś wyspie: dołóż dzielnice, zdejmij je albo zatrzymaj blok
    for (let r = 0; r < 12; r++) {
      const W = R.wys.find(x => x.zyje && wez(x.w[0]) && s.akt[x.w[0]] && (x.f < L.zrzut + 0.4 || x.f > L.za_duzo - 0.3)); if (!W) break; const O = W.w.filter(i => s.o[i] && wez(i));
      if (W.f < 50) { const m = O.filter(i => s.o[i].d > 0).sort((a, b) => pr(a, s.o[a].d) - pr(b, s.o[b].d))[0]; if (m === undefined) break; s.o[m].d--; }
      else { const m = O.filter(i => s.o[i].d < s.o[i].mx).sort((a, b) => dzielnica(k, a) - dzielnica(k, b))[0], e = W.w.filter(i => s.e[i] && s.e[i].st === 2 && R.zk[i][0] > 0).sort((a, b) => R.zk[a][0] - R.zk[b][0])[0]; let ok = false; if (m !== undefined) { s.o[m].d++; const Q = przelicz(k); ok = Math.max(...Q.ob) <= 1.05; if (!ok) s.o[m].d--; } if (!ok) { if (e === undefined) break; s.e[e].st = 0; s.e[e].p = s.e[e].cel = 0; } }
      wyrownaj(k, wez, limit); R = przelicz(k);
    }
    return R;
  }
  // bot: rozruch elektrowni, na które sieć ma prąd i odbiorców
  function rozruchy(k, { wez = () => true, chce = () => true } = {}) {
    const g = k.g, s = g.s, R = przelicz(k); for (const W of R.wys) { if (!W.zyje || !wez(W.w[0])) continue; let lo = 0, zuz = 0, pot = 0; W.w.forEach(i => { if (s.o[i]) pot += dzielnica(k, i) * s.o[i].mx; if (s.e[i]) { if (s.e[i].st === 2 && i) lo += TYPY[g.w[i].t].min * g.w[i].m; if (s.e[i].st === 1) { lo += TYPY[g.w[i].t].min * g.w[i].m; zuz += WLASNE * g.w[i].m; } } });
      for (const i of W.w.filter(j => s.e[j] && s.e[j].st === 0 && chce(j)).sort((a, b) => TYPY[g.w[a].t].start - TYPY[g.w[b].t].start || g.w[b].m - g.w[a].m)) { const X = TYPY[g.w[i].t], mi = X.min * g.w[i].m, wl = X.start ? WLASNE * g.w[i].m : 0; if (lo + mi > pot * (k.nr === 1 ? 0.6 : 0.9) || zuz + wl > W.hi * 0.7) continue; if (uruchom(k, i).ok) { lo += mi; zuz += wl; } } }
  }
  const potkniecie = (k, p = 0.1) => szansa(k, p);
  // bot: zamyka linie prowadzące dalej; nie zna ukrytych uszkodzeń
  function rozszerz(k, { max = 9, unikaj = 0 } = {}) { const g = k.g, s = g.s; let n = 0; for (let r = 0; r < 4; r++) { const R = przelicz(k); let zm = 0; s.li.forEach((x, l) => { const q = g.l[l]; if (x.z || x.st === 1 || n >= max || !s.akt[q.a] || !s.akt[q.b] || !moje(s, q.a) || !moje(s, q.b)) return; const a = R.nap[q.a] >= 0, b = R.nap[q.b] >= 0; if (!a && !b) return; if (a && b && !x.spr) return; if (!x.spr && potkniecie(k, unikaj)) return; if (x.wyp === s.h) return; x.z = 1; n++; zm = 1; }); if (!zm) break; } }
  function botProsby(k, p = 0.6) { const s = k.g.s; s.pros.forEach((x, i) => { if (x.st === 0) prosba(k, i, s.o[x.w].on >= x.n && szansa(k, p)); }); }
  const wProsbie = (s, i, j) => s.pros.some(p => p.st === 1 && p.w === i && s.h >= p.od && s.h < p.do && j <= p.n), wGwar = (k, i, j) => k.nr >= 5 && k.g.fakty.gwarancje.some(o => o.w === i && !o.zl && j <= o.n);

  // ==== ROZDZIAŁY ===========================================================================================================================================================================
  const RZ = {};
  const wejdzWNowy = (k, X) => { const s = k.g.s; start(k); if (X) X(s); };

  // ---- 1. Pierwsza noc: rozruch sieci od jednej elektrowni wodnej ------------------------------------------------------------------------------------------------------------------------
  function zasieg(k, warunek, od = [0]) { const g = k.g, D = drogi(g).D, l = g.w.map((_, i) => i).sort((a, b) => Math.min(...od.map(o => D[o][a])) - Math.min(...od.map(o => D[o][b])) || a - b), a = g.w.map(() => 0); let n = 0; for (const i of l) { a[i] = 1; n++; if (warunek(a, n)) break; } return a; }
  RZ[1] = {
    start(k) {
      const g = k.g, cie = a => g.w.reduce((s, w, i) => s + (a[i] && (w.t === 'wegiel' || w.t === 'gaz') ? 1 : 0), 0), mia = a => g.w.reduce((s, w, i) => s + (a[i] && w.t === 'miasto' ? 1 : 0), 0);
      const s = siec(k, { h0: 21, H: 10, akt: zasieg(k, (a, n) => n >= 15 && cie(a) >= 2 && mia(a) >= 6) }); g.fakty.rdzen = s.akt.slice(); const e = s.e[0]; e.palMax = 900; e.pal = KG.poz(k, 760, 680, 640, 600); e.dop = 14; s.wiatrP = Array.from({ length: 12 }, () => 0.25 + 0.4 * los(k)); s.wiatr = s.wiatrP[0];
      const bl = tasuj(k, g.l.map((_, i) => i).filter(i => s.akt[g.l[i].a] && s.akt[g.l[i].b])); bl.forEach(i => { s.li[i].spr = 0; }); lacza(g, 0).forEach(i => { s.li[i].spr = 1; }); let n = Math.round(bl.length * KG.poz(k, 0.14, 0.2, 0.24, 0.27));
      for (const l of bl) { if (!n) break; if (s.li[l].spr) continue; s.li[l].st = 2; s.li[l].u = rzut(k, 1, 2); if (dostepne(k).every((x, i) => x || !s.akt[i])) n--; else { s.li[l].st = 0; s.li[l].u = 0; } }
      wezEkipy(k, 1, 0); wejdzWNowy(k); const P = progi(k, probki(k, x => swieci(x)).map(x => x * KG.poz(k, 0.85, 0.88, 0.95, 1)), { q: [0, 0.06, 0.52, 1], krok: 5, skok: 0.06, max: wszyscy(k) }); Object.assign(s, { P, celE: 2 });
    },
    koniec(k) { const s = k.g.s; if (s.h < s.H) return; const x = swieci(k), el = ileCieplnych(k); if (s.proba) { KG.wygrana(k, 1, 'próba'); return; } if (x >= s.P.cel && el >= s.celE) KG.wygrana(k, medal(x, s.P), `Siódma rano. Ze światłem budzi się ${KG.liczba(x)} tys. ludzi. Reszta budzi się i patrzy w waszą stronę.`); else KG.porazka(k, x < s.P.cel ? `Do rana światło dostało ${KG.liczba(x)} tys. ludzi. Trzeba było ${KG.liczba(s.P.cel)} tys.` : 'Do rana nie ruszyły dwie elektrownie cieplne. Sama woda nie wystarczy na dzień.'); },
    cele(k) { const s = k.g.s; return [{ t: 'Ludzie ze światłem o 07:00 (tys.)', jest: swieci(k), cel: s.P ? s.P.cel : 1, ok: s.P && swieci(k) >= s.P.cel }, { t: 'Pracujące elektrownie cieplne', jest: ileCieplnych(k), cel: s.celE || 2, ok: ileCieplnych(k) >= 2 }]; },
    bot(k) {
      const g = k.g, s = g.s; while (!k.wynik) {
        if (!potkniecie(k, 0.06)) rozszerz(k, { unikaj: 0.18 }); rozruchy(k); botProsby(k); const cie = ileCieplnych(k) > 0, pozost = s.H - s.h, lim = i => (i ? 1e9 : s.e[0].pal / Math.max(1, pozost) * (cie ? 1.3 : 1.1) + (pozost < 3 ? 999 : 0)), szum = {};
        dobierz(k, { margines: 0.03 + 0.05 * los(k), limit: lim, prio: (i, j) => { const w = g.w[i]; szum[i] = szum[i] || los(k); return (w.t === 'huta' ? -6 : 0) + (j <= s.o[i].on ? 6 : 0) + (wProsbie(s, i, j) ? 9 : 0) + szum[i] * 3 - j; } }); wyrownaj(k);
        botEkipy(k); godzina(k);
      }
    }
  };
  const ileCieplnych = k => k.g.w.reduce((a, w, i) => a + (k.g.s.akt[i] && ['wegiel', 'gaz', 'atom'].includes(w.t) && k.g.s.e[i].st === 2 && moje(k.g.s, i) ? 1 : 0), 0);
  // dokąd da się dojść sprawnymi liniami (przy losowaniu planszy)
  const dostepne = k => { const g = k.g, s = g.s, b = g.w.map(() => 0), q = [0]; b[0] = 1; while (q.length) { const v = q.pop(); g.l.forEach((x, l) => { if (s.li[l].st) return; const u = x.a === v ? x.b : x.b === v ? x.a : -1; if (u >= 0 && !b[u] && s.akt[u] && s.akt[v]) { b[u] = 1; q.push(u); } }); } return b; };
  // bot: ekipa jedzie do zerwanej linii, która najwięcej da
  function botEkipy(k, wartosc) {
    const g = k.g, s = g.s; if (!s.ekipy) return; const R = przelicz(k); s.ekipy.forEach((e, ei) => {
      if (e.zad || e.ranna) return; let naj = null, nv = 0; s.li.forEach((x, l) => { const q = g.l[l]; if (x.st !== 1 || !x.spr || !s.akt[q.a] || !s.akt[q.b] || (s.wl && !moje(s, q.a) && !moje(s, q.b))) return; if (s.ekipy.some(o => o.zad && o.zad.typ === 'linia' && o.zad.cel === l)) return; const a = R.nap[q.a] >= 0, b = R.nap[q.b] >= 0, cz = cEkipy(k, e, 'linia', l) + cPracy(k, e, 'linia', l); const v = (wartosc ? wartosc(l, a, b) : (a !== b ? 6 : a && b ? 2 : 1) + q.max / 100) * (0.8 + 0.4 * los(k)) / (cz + 1); if (v > nv) { nv = v; naj = l; } }); if (naj !== null) zlec(k, ei, 'linia', naj);
    });
  }

  // ---- 2. Szpitale: ropa w agregatach, trzy ekipy, dwa zajęcia do wyboru ---------------------------------------------------------------------------------------------------------------------
  RZ[2] = {
    start(k) {
      const g = k.g, ile = a => g.w.reduce((s, w, i) => s + (a[i] && w.szp ? 1 : 0), 0), od = g.fakty.rdzen.map((x, i) => (x ? i : -1)).filter(i => i >= 0), s = siec(k, { h0: 18, H: 13, akt: zasieg(k, (a, n) => n >= 26 && ile(a) >= 6, od) }), rdz = zasieg(k, (a, n) => n >= 9);
      s.e[0].palMax = 1200; s.e[0].pal = 800; s.e[0].dop = 25; s.wiatrP = Array.from({ length: 15 }, () => 0.2 + 0.5 * los(k)); s.wiatr = s.wiatrP[0];
      g.l.forEach((q, l) => { const x = s.li[l]; if (!s.akt[q.a] || !s.akt[q.b] || (rdz[q.a] && rdz[q.b])) return; x.spr = 0; if (szansa(k, KG.poz(k, 0.42, 0.5, 0.54, 0.57))) { x.st = 2; x.u = rzut(k, 1, 3); if (szansa(k, 0.55)) { x.st = 1; x.spr = 1; } } });
      rozswietl(k, { wez: i => rdz[i], ile: 0.8 }); s.szp = {}; const H = tasuj(k, g.w.map((_, i) => i).filter(i => s.akt[i] && g.w[i].szp)), cz = [2, 3, 4, 6, 7, 8, 10, 11]; H.forEach((i, j) => { s.szp[i] = { z: s.o[i].on ? 6 : cz[Math.min(j, cz.length - 1)] + rzut(k, 0, 1), st: 0, pac: Math.round((60 + g.w[i].m * 1.1) * (0.8 + 0.4 * los(k)) / 5) * 5, pod: s.o[i].on ? 1 : 0 }; });
      wezEkipy(k, 3, 1); s.szPros = 0.25; wejdzWNowy(k); const pac = Object.values(s.szp).reduce((a, x) => a + x.pac, 0), pr = probki(k, x => pacjenci(x) * 1000 + podlaczone(x)); s.P = progi(k, pr.map(x => Math.floor(x / 1000)), { krok: 5, skok: 0.08, max: pac }); s.celP = Math.max(2, Math.floor(kw(pr.map(x => x % 1000).sort((a, b) => a - b), KG.poz(k, 0, 0.15, 0.32, 0.75)))); s.wszP = pac;
    },
    po(k) {
      const g = k.g, s = g.s; for (const i in s.szp) { const q = s.szp[i]; if (q.st) continue; if (s.o[i].on > 0) { if (!q.pod) { q.pod = 1; pisz(k, `${g.w[i].n}: szpital na prądzie z sieci.`, 'dobre'); s.zd.push({ typ: 'dobre', w: +i }); } q.z = Math.min(8, q.z + 1); } else { q.pod = 0; q.z--; if (q.z <= 0) { q.st = 1; g.fakty.szpitale.push(+i); pisz(k, `${g.w[i].n}: agregat stanął. ${q.pac} ${KG.odmiana(q.pac, 'pacjent', 'pacjentów', 'pacjentów')} bez opieki. Szpital zamknięty.`, 'zle'); s.zd.push({ typ: 'ciemno', w: +i }); } else if (q.z === 2) pisz(k, `${g.w[i].n}, szpital: ropy na dwie godziny.`, 'zle'); } }
    },
    koniec(k) { const s = k.g.s, x = pacjenci(k); if (s.h < s.H && !(s.P && Object.values(s.szp).every(q => q.st))) return; if (s.proba) { KG.wygrana(k, 1, 'próba'); return; } const p = podlaczone(k); if (x >= s.P.cel && p >= s.celP) KG.wygrana(k, medal(x, s.P), `Pod opieką zostało ${KG.liczba(x)} osób z ${KG.liczba(s.wszP)}. Doktor Diallo zasnęła na liście, z długopisem przy ostatnim nazwisku.`); else KG.porazka(k, x < s.P.cel ? `Pod opieką zostało ${KG.liczba(x)} osób. Miało być co najmniej ${KG.liczba(s.P.cel)}.` : `Do sieci podłączono za mało szpitali: ${p} z ${s.celP}.`); },
    cele(k) { const s = k.g.s; return [{ t: 'Pacjenci pod opieką o 07:00', jest: pacjenci(k), cel: s.P ? s.P.cel : 1, ok: s.P && s.h >= s.H && pacjenci(k) >= s.P.cel, zle: s.P && pacjenci(k) < s.P.cel, tekst: `${KG.liczba(pacjenci(k))}, trzeba ${KG.liczba(s.P ? s.P.cel : 0)}` }, { t: 'Szpitale zasilane z sieci', jest: podlaczone(k), cel: s.celP || 1, ok: podlaczone(k) >= (s.celP || 1) }]; },
    bot(k) {
      const g = k.g, s = g.s; while (!k.wynik) {
        rozszerz(k, { unikaj: 0.12 }); rozruchy(k); botProsby(k, 0.4); dobierz(k, { margines: 0.04, prio: (i, j) => (g.w[i].t === 'huta' ? -6 : 0) + (g.w[i].szp && j === 1 && s.szp[i].st === 0 ? 40 : 0) + (wProsbie(s, i, j) ? 9 : 0) + (j <= s.o[i].on ? 4 : 0) - j });
        const R = przelicz(k), D = drogi(g).D, N = g.w.length;   // droga od sieci pod napięciem do szpitala: ile naprawiania
        const koszt = l => { const x = s.li[l], q = g.l[l]; return !s.akt[q.a] || !s.akt[q.b] ? 99 : x.st === 1 ? x.u + 0.8 : x.spr ? 0.05 : 0.9; }, od = new Array(N).fill(99), z = new Array(N).fill(-1); R.nap.forEach((c, i) => { if (c >= 0) od[i] = 0; }); for (let r = 0; r < N; r++) { let zm = 0; g.l.forEach((q, l) => { const c = koszt(l); if (od[q.a] + c < od[q.b] - 1e-9) { od[q.b] = od[q.a] + c; z[q.b] = l; zm = 1; } if (od[q.b] + c < od[q.a] - 1e-9) { od[q.a] = od[q.b] + c; z[q.a] = l; zm = 1; } }); if (!zm) break; }
        const wl = {}; const H = Object.keys(s.szp).map(Number).filter(i => s.szp[i].st === 0 && R.nap[i] < 0); H.forEach(i => { let v = i, b = 0; while (z[v] >= 0 && b++ < 40) { const l = z[v]; if (s.li[l].st === 1) wl[l] = (wl[l] || 0) + s.szp[i].pac / (1 + od[i]) * (s.szp[i].z < 6 ? 1.5 : 1); v = g.l[l].a === v ? g.l[l].b : g.l[l].a; } });
        s.ekipy.forEach((e, ei) => { if (e.zad) return; let n = null, nv = 0; const daj = (v, typ, cel) => { v *= 0.75 + 0.5 * los(k); if (v > nv) { nv = v; n = [typ, cel]; } }; for (const l in wl) if (!s.ekipy.some(o => o.zad && o.zad.typ === 'linia' && o.zad.cel === +l)) daj(wl[l] / (cEkipy(k, e, 'linia', +l) + cPracy(k, e, 'linia', +l)), 'linia', +l);
          H.forEach(i => { const q = s.szp[i], t = cEkipy(k, e, 'szpital', i), wdr = s.ekipy.some(o => o.zad && o.zad.typ === 'szpital' && o.zad.cel === i), zost = s.H - s.h; if (wdr || q.z > zost) return; const pil = q.z < od[i] * 1.6 + 2; if (e.bak && t < q.z && pil && q.z < t + 5) daj(q.pac * 1.1 / (t + 1), 'szpital', i); else if (!e.bak && t < q.z - 1 && q.z < t + 4 && od[i] > 5) daj(q.pac * 0.45 / (t + 2), 'ewak', i); });
          if (!e.bak) daj(H.length * 9 / (cEkipy(k, e, 'baza', 0) + 1), 'baza', 0); if (n) zlec(k, ei, n[0], n[1]); });
        void D; godzina(k);
      }
    }
  };
  const pacjenci = k => Math.round(Object.values(k.g.s.szp).reduce((a, q) => a + (q.st === 0 ? q.pac : q.st === 2 ? q.pac * 0.7 : 0), 0)), podlaczone = k => Object.keys(k.g.s.szp).filter(i => k.g.s.szp[i].st === 0 && k.g.s.o[i].on > 0).length;

  // ---- 3. Zimno: cztery doby co cztery godziny, ciepło w domach, węgiel z pociągów ----------------------------------------------------------------------------------------------------------------
  const CIEPLO = 14, PEKA = 4;
  RZ[3] = {
    start(k) {
      const g = k.g, s = siec(k, { h0: 8, H: 24, krok: 4, szLos: 0.3, szPros: 0.22 }), b = [-5, -12, -20, -11].map(x => x + rzut(k, -2, 2)); s.tpp = []; s.tp = []; for (let i = 0; i < 26; i++) { const d = Math.min(3, Math.floor(i / 6)), n = [2, 3, 0, -4, -5, -3][i % 6], t = b[d] + n; s.tpp.push(t); s.tp.push(t + rzut(k, -2, 2)); } s.tTeraz = s.tp[0];
      s.wiatrP = Array.from({ length: 26 }, () => 0.12 + 0.6 * los(k)); s.wiatr = s.wiatrP[0]; s.wiatrBlad = 0.24; s.doby = 0; s.pociagi = 0; s.sklad = 1300; s.jada = []; s.zamarzle = []; s.cieplo = 0;
      g.w.forEach((w, i) => { const e = s.e[i], o = s.o[i]; if (e) { if (w.t === 'wegiel') { e.palMax = w.m * 48; e.pal = Math.round(w.m * (12 + 12 * los(k)) * KG.poz(k, 1.15, 1, 0.92, 0.88)); } else if (w.t === 'gaz') { e.palMax = w.m * 11; e.pal = e.palMax; } else if (w.t === 'woda') { e.sp = 0.7; } else if (w.t === 'szczyt') { e.palMax = w.m * 8; e.pal = e.palMax; e.dop = w.m * 0.08; } } if (o && w.t === 'miasto') { o.T = 17 + rzut(k, 0, 2); o.iz = 0.8 + 0.45 * los(k); } });
      g.l.forEach((q, l) => { if (szansa(k, 0.1)) Object.assign(s.li[l], { st: 1, u: 4, z: 0 }); }); rozswietl(k, { ile: 0.75, moc: i => g.w[i].t !== 'atom' && g.w[i].t !== 'slonce' }); wezEkipy(k, 2, 0); s.pociagi = KG.poz(k, 3, 2, 2, 2);
      wejdzWNowy(k); for (let r = 0; r < 5; r++) { const m = probki(k, x => cieplych(x), 3)[1]; if (m > 93) { s.tpp = s.tpp.map(x => x - 2); s.tp = s.tp.map(x => x - 2); s.tTeraz -= 2; g.w.forEach((w, i) => { if (s.e[i] && s.e[i].pal !== null) s.e[i].pal = Math.round(s.e[i].pal * 0.88); if (w.t === 'woda') s.e[i].sp *= 0.88; }); } else if (m < 72) { s.tpp = s.tpp.map(x => x + 2); s.tp = s.tp.map(x => x + 2); s.tTeraz += 2; } else break; }
      const pr = probki(k, x => Math.round(x.g.s.cieplo / x.g.s.stat.god * 1000) * 100 + x.g.s.zamarzle.length); s.P = progi(k, pr.map(x => Math.floor(x / 100) / 10), { krok: 0.5, skok: 0.03, max: 99.5 }); const z = pr.map(x => x % 100).sort((a, c) => a - c); s.celZ = Math.max(1, Math.ceil(kw(z, KG.poz(k, 1, 0.85, 0.8, 0.7))));
    },
    przed(k) { const s = k.g.s; s.zimno = s.tTeraz; },
    po(k) {
      const g = k.g, s = g.s; g.w.forEach((w, i) => { const o = s.o[i]; if (!o) return; if (w.t === 'miasto') { const c = o.mx ? o.on / 3 : 0; o.T = Math.round((o.T + (21 - o.T) * 0.36 * c - (o.T - s.tTeraz) * 0.115 * o.iz * (1 - c * 0.85)) * 10) / 10; if (o.T < PEKA && !o.pekl) { o.pekl = 1; o.mx = 2; o.d = Math.min(o.d, 2); s.zamarzle.push(i); g.fakty.zamarzle.push(i); pisz(k, `${w.n}: w domach ${KG.liczba(o.T)}°C, pękają rury. Jedna dzielnica wyłączona na dobre.`, 'zle'); s.zd.push({ typ: 'zle', w: i }); } } else if (o.mx) { o.piec = o.on ? 0 : (o.piec || 0) + 1; if (o.piec >= 4) { o.mx = 0; o.d = 0; g.fakty.zastygle.push(i); pisz(k, `${w.n}: piec hutniczy zastygł. Będzie z niego pomnik.`, 'zle'); s.zd.push({ typ: 'zle', w: i }); } } });
      s.cieplo += wMiastach(k, (w, i) => (s.o[i].T >= CIEPLO ? ludzie(w) : 0)) / wszyscy(k); s.jada.forEach(p => { p.t--; }); s.jada.filter(p => p.t <= 0).forEach(p => { const e = s.e[p.w]; e.pal = Math.min(e.palMax, e.pal + s.sklad); pisz(k, `${g.w[p.w].n}: skład z węglem na bocznicy, +${KG.liczba(s.sklad)} MWh.`, 'dobre'); s.zd.push({ typ: 'dobre', w: p.w }); }); s.jada = s.jada.filter(p => p.t > 0); if (szansa(k, 0.16)) { const z = s.li.map((x, l) => l).filter(l => s.li[l].z && !s.li[l].st); if (z.length) { const l = wybierz(k, z); Object.assign(s.li[l], { z: 0, st: 1, u: 4 }); pisz(k, `Lód zerwał linię ${linia(g, l)}.`, 'zle'); s.zd.push({ typ: 'zwarcie', l }); } }
    },
    nowa(k) { const g = k.g, s = g.s; s.sklad = 1300; if (zegarowa(s) === 8 && s.h) { s.doby++; const hut = g.w.filter((w, i) => w.t === 'huta' && s.o[i].mx && s.o[i].on > 0).length, n = KG.poz(k, 3, 2, 2, 2) + (hut === g.w.filter(w => w.t === 'huta').length ? 1 : 0); s.pociagi += n; pisz(k, `Kenji Morita: nowa doba, ${n} ${KG.odmiana(n, 'skład', 'składy', 'składów')} węgla do rozdysponowania${n > KG.poz(k, 3, 2, 2, 2) ? ', w tym jeden z lokomotywą naprawioną przez hutę' : ''}.`, 'radio', 'kenji'); g.w.forEach((w, i) => { if (w.t === 'gaz') s.e[i].pal = s.e[i].palMax; }); } },
    koniec(k) { const s = k.g.s; if (s.h < s.H) return; if (s.proba) { KG.wygrana(k, 1, 'próba'); return; } const x = cieplych(k); if (x >= s.P.cel && s.zamarzle.length <= s.celZ) KG.wygrana(k, medal(x, s.P), `Cztery doby. Ciepło miało średnio ${KG.liczba(x, 1)}% ludzi. Rano kapie z dachów i nikt nie narzeka na kapanie.`); else KG.porazka(k, x < s.P.cel ? `Ciepło miało średnio ${KG.liczba(x, 1)}% ludzi, trzeba było ${KG.liczba(s.P.cel, 1)}%.` : `Rury pękły w ${s.zamarzle.length} miastach. To o wiele za dużo hydraulików naraz.`); },
    cele(k) { const s = k.g.s, x = s.stat.god ? cieplych(k) : 100, z = s.zamarzle.length, c = s.P ? s.P.cel : 1; return [{ t: `Ludzie w domach powyżej ${CIEPLO}°C, średnio`, jest: x, cel: c, ok: s.h >= s.H && x >= c, zle: s.h > 2 && x < c - 3, p: x / 100, tekst: `${KG.liczba(x, 1)}%, trzeba ${KG.liczba(c, 1)}%` }, { t: 'Miasta z pękniętymi rurami', jest: z, cel: s.celZ || 1, ok: s.h >= s.H && z <= (s.celZ || 1), zle: z > (s.celZ || 1), p: Math.min(1, z / ((s.celZ || 1) + 1)), tekst: `${z}, najwyżej ${s.celZ || 1}` }]; },
    bot(k) {
      const g = k.g, s = g.s; s.sklad = 1300; while (!k.wynik) {
        while (s.pociagi > 0) { const c = g.w.map((_, i) => i).filter(i => g.w[i].t === 'wegiel').map(i => [i, (s.e[i].pal + s.jada.filter(p => p.w === i).length * s.sklad) / g.w[i].m + 6 * los(k)]).sort((a, b) => a[1] - b[1]); if (!pociag(k, c[0][0]).ok) break; }
        rozszerz(k); rozruchy(k); botProsby(k, 0.5); botEkipy(k); const zost = s.H - s.h, wg = h => Math.max(4, 10 - s.tpp[h]); let sr = 0; for (let h = s.h; h < s.H; h++) sr += wg(h) / zost; const dob = 3 - Math.floor(s.h / 6);
        const lim = (i, z) => { const w = g.w[i], e = s.e[i]; if (e.pal === null) return z[1]; if (w.t === 'gaz') return e.pal / 4 / Math.max(1, 6 - s.h % 6) * 1.15; const doch = w.t === 'wegiel' ? s.jada.filter(p => p.w === i).length * s.sklad + dob * 2 * s.sklad * w.m / 800 : (e.dop || 0) * 4 * zost; return (e.pal + doch) / 4 / zost * ogr(wg(s.h) / sr, 0.8, 1.35) * 1.08; };
        dobierz(k, { margines: 0.03, limit: lim, prio: (i, j) => { const o = s.o[i], w = g.w[i]; if (w.t === 'huta') return j === 1 ? 7 : -60; return (17 - o.T) * 1.7 * o.iz + (3 - j) * 3.4 + (wProsbie(s, i, j) ? 6 : 0) + 2 * los(k) - (o.T > 18.5 && j === 3 ? 60 : 0); } }); godzina(k);
      }
    }
  };
  const cieplych = k => KG.zaokr(k.g.s.cieplo / Math.max(1, k.g.s.stat.god) * 100, 1);
  function pociag(k, i) { const s = k.g.s, w = k.g.w[i]; if (!s.pociagi) return nie('Wszystkie składy już w drodze. Następne o 08:00.'); if (w.t !== 'wegiel') return nie('Węgiel wozi się do elektrowni węglowych.'); s.pociagi--; s.jada.push({ w: i, t: 1 }); return { ok: true, tekst: `${w.n}: skład będzie za 4 h` }; }

  // ---- 4. Dziennik awarii: czasy dotarcia zakłócenia ----------------------------------------------------------------------------------------------------------------------------------------------------
  // s: { tryb: 'dziennik', spr: 0–3, min: minuty do świtu, src: [[…]] (ukryte), t0, off (ukryte przesunięcia zegarów), tel (1 = stacja odbiera), ant (1 = ma antenę), odcz: {węzeł: 1}, zeg: {węzeł: przesunięcie}, zle: […błędne wskazania], znal: [[…]] }
  const KOSZT = { tel: 4, stacja: 3, zegar: 8 };
  const SPRAWY = [{ n: 'Pierwszy impuls', op: 'Jeden impuls, zegary dobre. Biegnie po liniach.', ile: 1 }, { n: 'Drugi impuls', op: 'Jeden impuls. Od tej minuty część stacji ma zegary, które kłamią.', ile: 1 }, { n: 'Dwa naraz', op: 'Dwa urządzenia zadziałały w tej samej chwili. Stacja notuje ten impuls, który dobiegł pierwszy.', ile: 2 }, { n: 'Rozkaz z powietrza', op: 'Rozkaz nadano przez radio: biegnie prosto, nie po liniach. Słyszały go tylko stacje z anteną.', ile: 1 }];
  const bieg = (g, c, a, b) => (c === 3 ? Math.round(odl(g.w[a], g.w[b]) / 22) : drogi(g).D[a][b]);
  const slyszy = (s, i) => s.tel[i] && (s.spr < 3 || s.ant[i]);
  const czasPrawdziwy = (g, s, c, v) => Math.min(...s.src[c].map(q => bieg(g, c, q, v))) + s.t0[c];
  const zapisStacji = (k, v, c = k.g.s.spr) => czasPrawdziwy(k.g, k.g.s, c, v) + (c ? k.g.s.off[v] : 0);
  RZ[4] = {
    start(k) {
      const g = k.g, N = g.w.length, s = g.s = { nr: 4, tryb: 'dziennik', spr: 0, min: 999, uz: 0, log: [], zd: [], odcz: {}, zeg: {}, zle: [], znal: [], src: [], akt: g.w.map(() => 1), h: 0, H: 1, h0: 21, krok: 1 };
      const kand = g.w.map((_, i) => i).filter(i => i), ozn = c => s.tel.map((x, i) => (x && (c < 3 || s.ant[i]) ? i : -1)).filter(i => i >= 0), podpis = (c, z) => { const o = ozn(c), t = o.map(v => Math.min(...z.map(q => bieg(g, c, q, v)))), m = Math.min(...t); return t.map(x => x - m).join(); };
      for (let pr = 0; pr < 60; pr++) {
        s.tel = g.w.map((_, i) => (szansa(k, 0.86) ? 1 : 0)); s.ant = g.w.map(() => (szansa(k, 0.55) ? 1 : 0)); s.off = g.w.map(() => (szansa(k, KG.poz(k, 0.2, 0.27, 0.32, 0.37)) ? rzut(k, 2, 9) * (szansa(k, 0.5) ? 1 : -1) : 0)); const st = tasuj(k, kand.filter(i => g.w[i].t !== 'woda')), H = drogi(g).H; s.src = [[st[0]], [st[1]], [st[2], st.slice(4).find(i => H[i][st[2]] >= 4) || st[3]], [st.find((i, j) => j > 4 && !elektrownia(g.w[i]) && i !== st[2]) || st[5]]];
        s.t0 = [118, 402, 951, 260].map(x => x + rzut(k, 0, 40)); if (ozn(3).length < 9) continue; let dob = true; for (const c of [0, 1, 3]) { const p = podpis(c, s.src[c]); if (kand.some(i => i !== s.src[c][0] && podpis(c, [i]) === p)) dob = false; } if (dob) { const p = podpis(2, s.src[2]); for (let a = 1; a < N && dob; a++) for (let b = a; b < N; b++) if (!(s.src[2].includes(a) && s.src[2].includes(b) && a !== b) && podpis(2, [a, b]) === p) { dob = false; break; } } if (dob) break;
      }
      pisz(k, 'Nastawnia w piwnicy, godzina 01:00. Na stole: dziennik zdarzeń, telefon na korbkę i linijka.', 'siec'); pisz(k, 'Impuls biegnie po liniach zawsze tak samo szybko. Kto zanotował go wcześniej, był bliżej. Reszta to odejmowanie.', 'radio', 'ottilie'); const pr = probki(k, x => x.g.s.uz, 11), nr = KG.POZIOMY[k.poz].nr; s.min = Math.ceil((kw(pr, [0.95, 0.72, 0.52, 0.3][nr]) * [1.25, 1.02, 1, 1][nr] + 1) / 5) * 5; s.lim = s.min;
    },
    koniec() { /* rozdział kończy wskaz() */ },
    cele(k) { const s = k.g.s; return [{ t: 'Namierzone źródła', jest: s.znal.length, cel: 4, ok: s.znal.length >= 4 }, { t: 'Minuty do świtu', jest: s.min, cel: s.lim || 1, ok: false, zle: s.min < 25, p: s.min / (s.lim || 1), tekst: `${s.min} min` }]; },
    bot(k) {
      const g = k.g, s = g.s, N = g.w.length; while (!k.wynik) {
        const c = s.spr, wolne = () => tasuj(k, g.w.map((_, i) => i).filter(i => slyszy(s, i) && !s.odcz[i])), rozn = (l, n) => { const w = []; const od = () => Object.keys(s.odcz).map(Number).concat(w); while (w.length < n && l.length) { let b = 0, bv = -1; l.slice(0, 7).forEach((i, j) => { const o = od(), v = o.length ? Math.min(...o.map(q => bieg(g, c, q, i))) : 0; if (v > bv) { bv = v; b = j; } }); w.push(l.splice(b, 1)[0]); } return w; };
        const ile = Object.keys(s.odcz).length; if (!ile) { odczytaj(k, rozn(wolne(), c === 2 ? 5 : 4)); continue; }
        const st = Object.keys(s.odcz).map(Number), czas = v => zapisStacji(k, v) - (s.zeg[v] || 0), pewny = v => !c || s.zeg[v] !== undefined; const kand = []; const oc = z => { const li = {}; st.forEach(v => { const t = czas(v) - Math.min(...z.map(q => bieg(g, c, q, v))); (li[t] = li[t] || []).push(v); }); let b = null; for (const t in li) if (!b || li[t].length > b.length) b = li[t]; const inne = st.filter(v => !b.includes(v)); if (inne.some(pewny) && b.some(v => pewny(v))) return -1; return b.length - inne.length * 0.8 - inne.filter(pewny).length * 5; };
        if (c === 2) { for (let a = 1; a < N; a++) for (let b = a + 1; b < N; b++) { const v = oc([a, b]); if (v > 0) kand.push([v, [a, b]]); } } else for (let a = 1; a < N; a++) { const v = oc([a]); if (v > 0) kand.push([v, [a]]); }
        const zl = s.zle.map(z => z.slice().sort((a, b) => a - b).join()); const kl = kand.filter(x => !zl.includes(x[1].join())).sort((a, b) => b[0] - a[0]); const naj = kl.filter(x => x[0] >= kl[0][0] - 0.01), dost = wolne(), potrzeba = c === 0 ? 2.5 : c === 2 ? 3.5 : 2.2;
        if (kl.length && ((naj.length === 1 && kl[0][0] >= potrzeba) || (naj.length <= 2 && szansa(k, 0.2)) || !dost.length)) { const w = kl.length > 1 && szansa(k, 0.06) ? kl[1] : naj[Math.floor(los(k) * naj.length)]; wskaz(k, w[1]); continue; }
        const niep = c && kl.length ? st.filter(v => !pewny(v) && czas(v) - Math.min(...kl[0][1].map(q => bieg(g, c, q, v))) !== czas(st.find(u => u !== v)) - Math.min(...kl[0][1].map(q => bieg(g, c, q, st.find(u => u !== v))))) : []; if (niep.length && szansa(k, 0.3) || !dost.length) { const v = niep[0] === undefined ? st.find(q => !pewny(q)) : niep[0]; if (v !== undefined) { sprawdzZegar(k, v); continue; } wskaz(k, [kand.length ? kand[0][1] : [1]][0]); continue; } odczytaj(k, rozn(dost, c === 2 && ile < 8 ? 2 : 1));
      }
    }
  };
  function minuty(k, n) { const s = k.g.s; s.min -= n; s.uz += n; if (s.min <= 0 && !k.wynik) { s.min = 0; KG.porazka(k, 'Świta. Ślady w pamięci przekaźników skasowały się o wschodzie słońca, jak co dzień.'); } }
  function odczytaj(k, l) { const g = k.g, s = g.s; l = [...new Set(l)].filter(i => !s.odcz[i]); if (s.tryb !== 'dziennik' || !l.length) return nie('Zaznacz stacje, których dziennik chcesz usłyszeć.'); const zla = l.find(i => !slyszy(s, i)); if (zla !== undefined) return nie(`${g.w[zla].n}: ${s.tel[zla] ? 'bez anteny, rozkazu nie słyszeli' : 'telefon milczy'}.`); l.forEach(i => { s.odcz[i] = 1; pisz(k, `${g.w[i].n}: ${stempel(zapisStacji(k, i))} – ${KG.wybierz({ los: i * 7919 + s.spr * 31 + 5 }, ['przekaźnik otwarty', 'lampki zgasły', 'zabezpieczenie zadziałało', 'dyżurny upuścił herbatę', 'brzęczyk, potem cisza', 'szpilka rejestratora skoczyła'])}`, 'zapis'); }); minuty(k, KOSZT.tel + KOSZT.stacja * l.length); return { ok: true }; }
  const stempel = ms => `21:14:0${Math.floor(ms / 1000)},${String(ms % 1000).padStart(3, '0')}`;
  function sprawdzZegar(k, i) { const s = k.g.s; if (!s.tel[i]) return nie('Telefon milczy.'); if (s.zeg[i] !== undefined) return nie('Ten zegar jest już sprawdzony.'); s.zeg[i] = s.off[i]; pisz(k, `${k.g.w[i].n}: zegar ${s.off[i] ? `${s.off[i] > 0 ? 'śpieszy się' : 'spóźnia się'} o ${Math.abs(s.off[i])} ms` : 'chodzi dobrze'}.`, 'siec'); minuty(k, KOSZT.zegar); return { ok: true }; }
  // przymiarka: gdyby źródło było tutaj, kiedy musiałby wyjść impuls według każdej odczytanej stacji
  const przymiarka = (k, z) => { const g = k.g, s = g.s; return Object.keys(s.odcz).map(Number).map(v => { const czas = zapisStacji(k, v), zeg = s.spr ? s.zeg[v] : 0, dr = z.length ? Math.min(...z.map(q => bieg(g, s.spr, q, v))) : null; return { v, czas, zeg, droga: dr, start: dr === null ? null : czas - (zeg || 0) - dr }; }).sort((a, b) => a.czas - b.czas); };
  function wskaz(k, z) {
    const g = k.g, s = g.s, c = s.spr, X = SPRAWY[c]; if (z.length !== X.ile) return nie(X.ile === 2 ? 'Tu trzeba wskazać dwa miejsca.' : 'Wskaż jedno miejsce.'); if (z.every(i => s.src[c].includes(i)) && new Set(z).size === X.ile) {
      s.znal.push(s.src[c].slice()); pisz(k, c === 3 ? `${g.w[z[0]].n}. Stąd nadano rozkaz. Pod stacją jest piwnica, a w piwnicy ktoś płaci rachunek za prąd.` : `${z.map(i => g.w[i].n).join(' i ')}: urządzenie wielkości pudełka po butach. Na wieczku ołówkiem: „jedna minuta, E. N.”`, 'dobre'); if (c === 3) { g.fakty.nadajnik = z[0]; g.fakty.urzadzenia = s.znal.slice(0, 3).flat(); g.fakty.minuty = s.min; const zost = s.min / s.lim; KG.wygrana(k, zost >= 0.3 ? 3 : zost >= 0.13 ? 2 : 1, `Nadajnik: ${g.w[z[0]].n}. Do świtu zostało ${s.min} ${KG.odmiana(s.min, 'minuta', 'minuty', 'minut')}. Inicjały E. N. znają w nastawni wszyscy powyżej pięćdziesiątki i nikt nie chce ich powiedzieć pierwszy.`); return { ok: true, traf: true }; }
      s.spr++; s.odcz = {}; s.zle = []; minuty(k, 0); pisz(k, SPRAWY[s.spr].n + '. ' + SPRAWY[s.spr].op, 'siec'); const r = [null, ['ottilie', 'Nie ufaj zegarom. Połowę nastawiano według radia, a radio nastawiano według nich.'], ['iskra', 'Dwa impulsy naraz! To jak dwoje ludzi klaszczących w ciemnym kinie. Ktoś z lewej, ktoś z prawej.'], ['nul', '…przykro mi z powodu tych pudełek. Miały się rozpaść.']][s.spr]; pisz(k, r[1], 'radio', r[0]); return { ok: true, traf: true };
    }
    s.zle.push(z.slice()); const kara = KG.poz(k, 10, 15, 20, 20); pisz(k, `${z.map(i => g.w[i].n).join(' i ')}: ekipa zjechała na miejsce. Pusto. Minus ${kara} minut.`, 'zle'); minuty(k, kara); return { ok: true, traf: false, tekst: `Pusto. Minus ${kara} minut.` };
  }

  // ---- 5. Wyspy światła: cudze sieci, warunki operatorów, synchroskop --------------------------------------------------------------------------------------------------------------------------------------
  // s.wl[i] = numer wyspy węzła (0 = nasza), s.wysp[j] = { pol: 1 połączona, op (WYSPIARZE), odch odchyłka częstotliwości, jit drżenie wskazówki, fi0 faza początkowa, war: { typ, … }, gw: { w, n } gwarancja zamiast warunku, gwDana, prob godzina ostatniej próby }
  const LUDZI5 = 0.7, OPOZNIENIE = 0.3;   // część ludzi, którzy mają świecić; opóźnienie wyłącznika w sekundach
  RZ[5] = {
    start(k) {
      const g = k.g, N = g.w.length, s = siec(k, { h0: 20, H: 16, szLos: 0.22, szPros: 0 }), { D } = drogi(g), kand = g.w.map((_, i) => i).filter(i => i && ['wegiel', 'gaz', 'atom', 'woda'].includes(g.w[i].t)); let naj = null, nv = -1;
      for (let r = 0; r < 40; r++) { const z = [0].concat(tasuj(k, kand).slice(0, 4)), wl = g.w.map((_, i) => z.reduce((b, q, j) => (D[q][i] < D[z[b]][i] ? j : b), 0)), lp = z.map((_, j) => wl.filter(x => x === j).length), mi = z.map((_, j) => g.w.filter((w, i) => wl[i] === j && w.t === 'miasto').length), mc = z.map((q, j) => g.w.reduce((a, w, i) => a + (wl[i] === j && elektrownia(w) && !['wiatr', 'slonce', 'atom'].includes(w.t) ? w.m : 0), 0)); const v = Math.min(...lp) + 2 * Math.min(3, ...mi) + Math.min(...mc) / 60 - (Math.max(...lp) > N * 0.42 ? 6 : 0); if (v > nv) { nv = v; naj = wl; } }
      s.wl = naj; s.wiatrP = Array.from({ length: 18 }, () => 0.2 + 0.5 * los(k)); s.wiatr = s.wiatrP[0]; const kto = tasuj(k, WYSPIARZE.map((_, i) => i)).slice(0, 4), typy = tasuj(k, ['gwar', 'zapas', 'ekipa', 'norma', 'swiatlo', 'klotnia']); s.wysp = [{ pol: 1 }];
      g.l.forEach((q, l) => { if (s.wl[q.a] !== s.wl[q.b] && szansa(k, 0.3)) Object.assign(s.li[l], { st: 1, u: rzut(k, 1, 3) }); });
      for (let j = 1; j <= 4; j++) {
        const m = g.w.map((_, i) => i).filter(i => s.wl[i] === j && g.w[i].t === 'miasto').sort((a, b) => g.w[b].m - g.w[a].m), W = { pol: 0, op: kto[j - 1], odch: 0, jit: rzut(k, 4, KG.poz(k, 10, 14, 18, 22)), fi0: rzut(k, 0, 359), prob: -1, gw: m.length ? { w: m[Math.min(1, m.length - 1)], n: KG.poz(k, 1, 2, 2, 2) } : null }; let typ = typy.pop(); const inne = [1, 2, 3, 4].filter(x => x !== j);
        if (typ === 'gwar' && !W.gw) typ = 'zapas'; const wew = g.l.map((_, l) => l).filter(l => s.wl[g.l[l].a] === j && s.wl[g.l[l].b] === j); if (typ === 'ekipa' && !wew.length) typ = 'norma'; W.war = typ === 'zapas' ? { typ, mw: rzut(k, 4, 8) * 10 } : typ === 'ekipa' ? { typ, l: wybierz(k, wew) } : typ === 'norma' ? { typ, n: 3 } : typ === 'swiatlo' ? { typ, proc: rzut(k, 14, 17) * 5 } : typ === 'klotnia' ? { typ, z: wybierz(k, inne) } : { typ: 'gwar' };
        if (typ === 'ekipa') Object.assign(s.li[W.war.l], { st: 1, u: 2 }); s.wysp.push(W);
      }
      // do każdej wyspy musi prowadzić co najmniej jedna sprawna albo naprawialna linia; zerwane da się naprawić, więc wystarczy, że w ogóle jest
      for (let j = 0; j <= 4; j++) rozswietl(k, { wez: i => s.wl[i] === j, ile: j ? 1 : 0.9, moc: i => g.w[i].t !== 'atom' || g.w.every((w, q) => s.wl[q] !== j || !elektrownia(w) || w.t === 'atom') }); g.l.forEach((q, l) => { if (s.wl[q.a] !== s.wl[q.b]) s.li[l].z = 0; });
      s.norma = 1; s.fz = 0; s.zrz0 = 0; ruchWysp(k, true); wezEkipy(k, 2, 0); wejdzWNowy(k); const pr = probki(k, x => (x.wynik.wygrana ? x.g.s.h : 17)); s.naj = pr[0]; s.H = Math.min(16, Math.max(pr[0], Math.round(kw(pr, KG.poz(k, 1, 0.8, 0.5, 0.08)) + KG.poz(k, 2, 1, 0, 0))));
    },
    po(k) { const s = k.g.s; s.norma = s.stat.zrzuty + s.stat.padla > s.zrz0 ? 0 : s.norma + 1; s.zrz0 = s.stat.zrzuty + s.stat.padla; const g = k.g; s.wysp.forEach((W, j) => { if (j && W.pol && W.gwDana) { const o = g.fakty.gwarancje.find(x => x.w === W.gw.w && x.r === 5); if (o && o.zl) { W.pol = 0; W.gwDana = 0; W.gw = null; W.war = { typ: 'norma', n: 3 }; W.odeszla = 1; s.norma = 0; g.l.forEach((q, l) => { if ((s.wl[q.a] === j) !== (s.wl[q.b] === j)) s.li[l].z = 0; }); pisz(k, `${WYSPIARZE[W.op].w} odłącza się od sieci. Słychać trzask, potem kłódkę.`, 'zle'); } } }); },
    nowa(k) { ruchWysp(k); },
    koniec(k) { const s = k.g.s, n = polaczone(k), x = swieci(k), c = Math.floor(wszyscy(k) * LUDZI5 / 5) * 5; if (n >= 4 && x >= c) KG.wygrana(k, s.h <= s.naj ? 3 : s.h < s.H ? 2 : 1, `Godzina ${godz(s)}. Jedna sieć, jedna częstotliwość, ${KG.liczba(x)} tys. ludzi ze światłem. Wskazówka synchroskopu stoi i nie ma nic do roboty.`); else if (s.h >= s.H) KG.porazka(k, n < 4 ? `Do ${godz(s)} udało się przyłączyć ${n} z 4 sieci. Reszta świeci osobno, dopóki ma czym.` : `Sieć jest jedna, ale świeci w niej tylko ${KG.liczba(x)} tys. ludzi z ${KG.liczba(c)}.`); },
    cele(k) { const s = k.g.s, c = Math.floor(wszyscy(k) * LUDZI5 / 5) * 5, z = s.H - s.h; return [{ t: 'Przyłączone sieci', jest: polaczone(k), cel: 4, ok: polaczone(k) >= 4 }, { t: 'Światło u nas (tys. ludzi)', jest: swieci(k), cel: c, ok: swieci(k) >= c }, { t: `Czas do ${godz(s, s.H)}`, jest: z, cel: s.H, ok: false, zle: z <= 2, p: z / s.H, tekst: `${z} h` }]; },
    bot(k) {
      const g = k.g, s = g.s; while (!k.wynik) {
        rozszerz(k); rozruchy(k, { wez: i => moje(s, i) }); botEkipy(k, (l, a, b) => { const q = g.l[l], obca = moje(s, q.a) !== moje(s, q.b); if (obca) { const j = moje(s, q.a) ? s.wl[q.b] : s.wl[q.a]; return g.l.some((x, i) => !s.li[i].st && ((moje(s, x.a) && s.wl[x.b] === j) || (moje(s, x.b) && s.wl[x.a] === j))) ? 2 : 14; } return a !== b ? 5 : 2; });
        s.wysp.forEach((W, j) => { if (!j || W.pol || W.war.typ !== 'ekipa' || !s.li[W.war.l].st) return; const e = s.ekipy.findIndex(x => !x.zad || (x.zad.typ === 'linia' && x.t + x.r > 3)); if (e >= 0 && !s.ekipy.some(x => x.zad && x.zad.cel === W.war.l)) zlec(k, e, 'linia', W.war.l); });
        dobierz(k, { wez: i => moje(s, i), margines: 0.07, prio: (i, j) => (g.w[i].t === 'huta' ? -7 : 0) + (wGwar(k, i, j) ? 40 : 0) + (j <= s.o[i].on ? 4 : 0) - j + los(k) });
        for (let r = 0; r < 3; r++) s.li.forEach((x, l) => { const S = synchro(k, l); if (!S || S.blad || x.st) return; const W = s.wysp[S.j]; if (W.prob === s.h || W.pol) return; if (!warunek(k, S.j).ok) { if (W.gw && !W.gwDana && W.war.typ !== 'ekipa' && szansa(k, 0.25 + 0.04 * s.h)) gwarantuj(k, S.j); if (!warunek(k, S.j).ok) return; } if (szansa(k, 0.12)) return;
          ustawF(k, (s.wysp[S.j].odch || 0) - 0.05); const T = synchro(k, l); if (Math.abs(T.df) > 0.16) { if (Math.abs(T.df) > 0.3 || szansa(k, 0.7)) return; } let b = 3, bv = 999; for (let t = 1.5; t < 60; t += 0.1) { const v = Math.abs(kat(faza(T, t + OPOZNIENIE))); if (v < bv - 0.5) { bv = v; b = t; } if (bv < 3) break; } synchronizuj(k, l, Math.max(0, b + (los(k) + los(k) + los(k) - 1.5) * 0.9)); });
        ustawF(k, 0); if (!k.wynik) godzina(k);
      }
    }
  };
  const polaczone = k => k.g.s.wysp.filter((W, j) => j && W.pol).length, kat = x => ((x % 360) + 540) % 360 - 180;
  function ruchWysp(k, pierwszy) { const s = k.g.s; s.wysp.forEach((W, j) => { if (!j || W.pol) return; W.odch = KG.zaokr(pierwszy ? (los(k) - 0.5) * 0.6 : ogr(W.odch + (los(k) - 0.5) * 0.26, -0.34, 0.34), 2); W.fi0 = rzut(k, 0, 359); }); if (!pierwszy) dobierz(k, { wez: i => !moje(s, i), margines: 0.12 }); s.fz = 0; }
  // o ile wolno podnieść lub obniżyć własną częstotliwość: zależy od zapasu mocy
  function zakresF(k) { const s = k.g.s, W = naszaWyspa(k); if (!W) return [0, 0]; return [-KG.zaokr(ogr((W.P - W.lo) / Math.max(1, W.D) * 1.6, 0, 0.4), 2), KG.zaokr(ogr((W.hi - W.P) / Math.max(1, W.D) * 1.6, 0, 0.4), 2)]; }
  const naszaWyspa = (k, R = przelicz(k)) => { let b = null; for (const W of R.wys) if (W.zyje && moje(k.g.s, W.w[0]) && (!b || W.D > b.D)) b = W; return b; };
  function ustawF(k, x) { const s = k.g.s, z = zakresF(k); s.fz = KG.zaokr(ogr(x, z[0], z[1]), 2); return { ok: true }; }
  function synchro(k, l) { const g = k.g, s = g.s; if (!s.wl) return null; const q = g.l[l], a = moje(s, q.a), b = moje(s, q.b); if (a === b) return null; const j = a ? s.wl[q.b] : s.wl[q.a], W = s.wysp[j], R = przelicz(k), T = { l, j, fm: 50 + s.fz, fi: 50 + W.odch, df: KG.zaokr(W.odch - s.fz, 2), fi0: (W.fi0 + l * 47) % 360, jit: W.jit }; if (s.li[l].st) T.blad = 'Linia jest zerwana.'; else if (R.nap[a ? q.a : q.b] < 0) T.blad = 'Po naszej stronie nie ma napięcia.'; else if (R.nap[a ? q.b : q.a] < 0) T.blad = 'Po ich stronie nie ma napięcia.'; else if (W.prob === s.h) T.blad = 'Operator prosi o godzinę przerwy.'; return T; }
  const faza = (T, sek) => T.fi0 + 360 * T.df * sek + T.jit * Math.sin(sek * 1.3 + T.fi0);
  function warunek(k, j) {
    const g = k.g, s = g.s, W = s.wysp[j], w = W.war, gw = W.gw ? `${g.w[W.gw.w].n}: ${KG.odmiana(W.gw.n, 'co najmniej 1 dzielnica', `co najmniej ${W.gw.n} dzielnice`, '')}, do końca kampanii` : ''; if (W.gwDana) return { ok: true, t: `Gwarancja: ${gw}`, gw };
    if (w.typ === 'zapas') { const Q = naszaWyspa(k), z = Q ? Math.round(Q.hi - Q.P) : 0; return { ok: z >= w.mw, t: `Zapas mocy u nas: ${z} z ${w.mw} MW`, gw }; } if (w.typ === 'ekipa') return { ok: !s.li[w.l].st, t: `Naprawcie nam linię ${linia(g, w.l)}`, gw }; if (w.typ === 'norma') return { ok: s.norma >= w.n, t: `Spokojna praca przez ${w.n} h (jest ${Math.min(w.n, s.norma)})`, gw };
    if (w.typ === 'swiatlo') { let a = 0, b = 0; g.w.forEach((v, i) => { if (v.t === 'miasto' && moje(s, i)) { b += v.m; a += v.m * s.o[i].on / 3; } }); const p = Math.round(a / Math.max(1, b) * 100); return { ok: p >= w.proc, t: `U was ma świecić ${w.proc}% domów (jest ${p}%)`, gw }; } if (w.typ === 'klotnia') return { ok: !s.wysp[w.z].pol, t: `Nie w jednej sieci z: ${WYSPIARZE[s.wysp[w.z].op].w}. Albo my pierwsi, albo gwarancja`, gw }; return { ok: false, t: 'Tylko z gwarancją', gw };
  }
  function gwarantuj(k, j) { const s = k.g.s, W = s.wysp[j]; if (!W || W.pol) return nie('Ta sieć jest już przyłączona.'); if (!W.gw) return nie('Tu gwarancji już nikt nie przyjmie.'); if (W.gwDana) return nie('Gwarancja już dana.'); W.gwDana = 1; return { ok: true, tekst: `Gwarancja dana: ${k.g.w[W.gw.w].n}.` }; }
  function synchronizuj(k, l, sek) {
    const g = k.g, s = g.s, T = synchro(k, l); if (!T) return nie('Ta linia nie prowadzi do innej sieci.'); if (T.blad) return nie(T.blad); const w = warunek(k, T.j), W = s.wysp[T.j]; if (!w.ok) return nie('Operator się nie zgadza. ' + w.t + '.'); W.prob = s.h; const e = Math.abs(kat(faza(T, sek + OPOZNIENIE))), z = e + Math.max(0, Math.abs(T.df) - 0.12) * 150, op = WYSPIARZE[W.op], stopni = `${Math.round(e)}°`;
    if (z > 38) { Object.assign(s.li[l], { st: 1, z: 0, u: 2 }); s.stat.zrzuty++; const m = g.w.map((_, i) => i).filter(i => s.o[i] && moje(s, i) && s.o[i].d > 0).sort((a, b) => s.o[b].d - s.o[a].d).slice(0, z > 90 ? 2 : 1); m.forEach(i => zgasMiasto(k, i)); if (z > 90) { g.w.forEach((_, i) => { if (s.wl[i] === T.j && s.o[i]) s.o[i].d = s.o[i].on = Math.max(0, s.o[i].d - 1); }); } pisz(k, `${op.w}: zamknięcie przy ${stopni}. Huk słychać było w obu sieciach, linia ${linia(g, l)} zerwana.`, 'zle'); return { ok: true, traf: 0, kat: e, tekst: `${stopni}. Huk i zerwana linia.` }; }
    W.pol = 1; s.li[l].z = 1; const miekko = z <= 15; if (!miekko) { [0, T.j].forEach(j => { const i = g.w.map((_, q) => q).filter(q => s.wl[q] === j && s.o[q] && s.o[q].d > 0)[0]; if (i !== undefined) zgasMiasto(k, i); }); }
    if (W.gwDana) g.fakty.gwarancje.push({ w: W.gw.w, n: W.gw.n, r: 5, kto: op.n, zl: 0, od: s.h + 1 }); if (!g.fakty.wyspy.includes(W.op)) g.fakty.wyspy.push(W.op); poRuchu(k); pisz(k, `${op.w} w sieci. Kąt ${stopni}${miekko ? ', nikt nawet nie mrugnął' : ', dwie dzielnice mrugnęły i zgasły'}.`, 'dobre'); pisz(k, op.g, 'radio', 'w' + W.op); return { ok: true, traf: miekko ? 2 : 1, kat: e, tekst: `${stopni}. ${miekko ? 'Czyste zamknięcie.' : 'Szarpnęło, ale trzyma.'}` };
  }
  // automat synchronizujący: godzina czekania, za to zawsze czysto
  function automatSync(k, l) { const s = k.g.s, T = synchro(k, l); if (!T) return nie('Ta linia nie prowadzi do innej sieci.'); if (T.blad) return nie(T.blad); if (!warunek(k, T.j).ok) return nie('Operator się nie zgadza. ' + warunek(k, T.j).t + '.'); if (Math.abs(T.df) > 0.06) return nie('Automat wymaga różnicy najwyżej 0,06 Hz.'); let b = 0, bv = 999; for (let t = 0; t < 200; t += 0.05) { const v = Math.abs(kat(faza(T, t + OPOZNIENIE))); if (v < bv) { bv = v; b = t; } if (v < 4) break; } if (T.df === 0) { T.fi0 = 0; s.wysp[T.j].fi0 = (360 - l * 47 % 360) % 360; b = 0; } const r = synchronizuj(k, l, b); if (r.ok) godzina(k); return r; }

  // ---- 6. Druga fala: grupy sabotażystów, patrole, zapas sieci ----------------------------------------------------------------------------------------------------------------------------------------------------
  RZ[6] = {
    start(k) {
      const g = k.g, N = g.w.length, s = siec(k, { h0: 18, H: 12, szLos: 0.16, szPros: 0.28 }); s.wiatrP = Array.from({ length: 14 }, () => 0.25 + 0.5 * los(k)); s.wiatr = s.wiatrP[0]; g.l.forEach((q, l) => { if (szansa(k, 0.05)) Object.assign(s.li[l], { st: 1, u: 2 }); }); rozswietl(k, {}); wezEkipy(k, 3, 0); if (g.fakty.huty === undefined) g.fakty.huty = g.w.filter((w, i) => w.t === 'huta' && !g.fakty.zastygle.includes(i)).length;
      const naw = tasuj(k, Object.keys(NAWYKI)), H = drogi(g).H, zn = tasuj(k, GRUPY.map((_, i) => i)); s.gr = []; let ost = []; for (let j = 0; j < KG.poz(k, 2, 3, 3, 4); j++) { const m = tasuj(k, g.w.map((_, i) => i)).find(i => ost.every(o => H[o][i] >= 4)) || rzut(k, 1, N - 1); ost.push(m); s.gr.push({ n: zn[j], poz: m, naw: naw[j], ak: 1, hist: [], jawny: j === 0 && (k.medale[3] || 0) >= 2 ? 1 : 0 }); }
      s.pat = [0, 1, 2, 3].slice(0, KG.poz(k, 4, 3, 3, 3)).map(j => ({ n: ['Sowa', 'Borsuk', 'Kuna', 'Żbik'][j], poz: s.baza, t: 0 })); wejdzWNowy(k);
      const pr = probki(k, x => Math.round(srSwiatlo(x) * 10) * 10 + x.g.s.gr.filter(q => !q.ak).length); s.P = progi(k, pr.map(x => Math.floor(x / 10) / 10), { krok: 0.5, skok: 0.03, max: 99.5 }); s.celG = Math.max(1, Math.min(KG.poz(k, 2, 2, 2, 3), Math.floor(kw(pr.map(x => x % 10).sort((a, b) => a - b), KG.poz(k, 0.2, 0.3, 0.4, 0.5)))));
    },
    przed(k) {
      const g = k.g, s = g.s, H = drogi(g).H; s.pat.forEach(p => { if (p.t > 0) p.t--; });
      s.gr.forEach((G, gi) => {
        if (!G.ak || (s.h > 0 && szansa(k, 0.16))) return; const l = cele6(k, G); if (!l.length) { G.poz = wybierz(k, g.l.filter(q => q.a === G.poz || q.b === G.poz).map(q => (q.a === G.poz ? q.b : q.a))); return; } const c = l.map(x => [x, ocenaCelu(k, G.naw, x) + 1.1 * los(k)]).sort((a, b) => b[1] - a[1])[0][0], q = g.l[c], x = s.li[c], N1 = GRUPY[G.n], P = s.pat.find(p => p.t === 0 && (p.poz === q.a || p.poz === q.b)); G.hist.push({ h: s.h, l: c, f: Math.round(Math.abs(x.f)), ud: P ? 1 : 0 });
        if (P && szansa(k, 0.88)) { if (szansa(k, 0.62)) { G.ak = 0; g.fakty.zlapane.push(G.n); pisz(k, `Patrol ${P.n} zatrzymał grupę przy linii ${linia(g, c)}. Przy sobie mieli nożyce i ${wybierz(k, ['kanapki', 'śpiewnik', 'mapę do góry nogami', 'bilet na autobus powrotny', 'termos z bulionem'])}. ${N1.n}.`, 'dobre'); s.zd.push({ typ: 'zlapani', l: c }); return; } const d = g.w.map((_, i) => i).filter(i => H[q.a][i] >= 2 && H[q.a][i] <= 3); G.poz = wybierz(k, d.length ? d : [q.a]); pisz(k, `Patrol ${P.n} spłoszył kogoś przy linii ${linia(g, c)}. Został ${N1.znak}.`, 'ekipa'); s.zd.push({ typ: 'dobre', w: P.poz }); return; }
        Object.assign(x, { z: 0, st: 1, spr: 1, u: rzut(k, 1, 3) }); if (g.fakty.huty && x.u > 1 && szansa(k, 0.5)) x.u--; x.ciete = 1; G.poz = szansa(k, 0.5) ? q.a : q.b; void gi; pisz(k, `Linia ${linia(g, c)} przecięta. Na miejscu ${N1.znak}.`, 'zle'); s.zd.push({ typ: 'zwarcie', l: c, sab: 1 }); if (s.auto || s.proba) wyrownaj(k);
        if (s.ekipy.some(e => !e.ranna && e.zad && e.t === 0 && (e.poz === q.a || e.poz === q.b)) && szansa(k, 0.12)) { const e = s.ekipy.find(o => !o.ranna && o.zad && o.t === 0 && (o.poz === q.a || o.poz === q.b)); e.ranna = 1; e.zad = null; g.fakty.ranni.push(e.kto); pisz(k, `Ekipa ${e.n} wpadła na nich w ciemności. ${OSOBY[e.kto].n} ma złamaną rękę i zły humor. Do rana nie wyjedzie.`, 'zle'); }
      });
    },
    koniec(k) { const s = k.g.s; if (s.h < s.H) return; if (s.proba) { KG.wygrana(k, 1, 'próba'); return; } const x = srSwiatlo(k), z = s.gr.filter(q => !q.ak).length; if (x >= s.P.cel && z >= s.celG) KG.wygrana(k, medal(x, s.P), `Szósta rano. Światło miało średnio ${KG.liczba(x, 1)}% ludzi, a w dyżurce ${z === 1 ? 'siedzi jedna grupa' : `siedzą ${z} grupy`} z nożycami w depozycie.`); else KG.porazka(k, x < s.P.cel ? `Średnio światło miało ${KG.liczba(x, 1)}% ludzi, trzeba było ${KG.liczba(s.P.cel, 1)}%.` : `Schwytane grupy: ${z}. Trzeba było ${s.celG}. Jutro wrócą z większymi nożycami.`); },
    cele(k) { const s = k.g.s, x = s.stat.god ? srSwiatlo(k) : 100, c = s.P ? s.P.cel : 1, z = s.gr.filter(q => !q.ak).length; return [{ t: 'Ludzie ze światłem, średnio przez noc', jest: x, cel: c, ok: s.h >= s.H && x >= c, zle: s.h > 2 && x < c - 3, p: x / 100, tekst: `${KG.liczba(x, 1)}%, trzeba ${KG.liczba(c, 1)}%` }, { t: 'Schwytane grupy sabotażystów', jest: z, cel: s.celG || 1, ok: z >= (s.celG || 1) }]; },
    bot(k) {
      const g = k.g, s = g.s; s.limL = 0.8; while (!k.wynik) {
        const wg = g.w.map(() => 0); s.gr.forEach(G => { if (!G.ak || !G.hist.length) return; const l = cele6(k, G), pn = Object.keys(NAWYKI).map(n => { if (G.jawny) return n === G.naw ? 1 : 0; let p = 1; G.hist.forEach(h => { p *= 0.25 + Math.min(1.2, ocenaCelu(k, n, h.l, h.f) / 3); }); return p; }), su = pn.reduce((a, b) => a + b, 0); const c = l.map(() => 0); Object.keys(NAWYKI).forEach((n, ni) => { const o = l.map(x => ocenaCelu(k, n, x)), m = Math.max(...o); const e = o.map(x => Math.exp((x - m) * 2.2)), t = e.reduce((a, b) => a + b, 0); e.forEach((x, i) => { c[i] += pn[ni] / su * x / t; }); }); l.forEach((x, i) => { wg[g.l[x].a] += c[i]; wg[g.l[x].b] += c[i]; }); });
        const wolne = s.pat.map((_, i) => i), zaj = new Set(); g.w.map((_, i) => i).sort((a, b) => wg[b] - wg[a]).slice(0, 6).forEach(i => { if (!wolne.length || wg[i] < 0.12 || [...zaj].some(z => drogi(g).H[z][i] < 2)) return; const p = wolne.sort((a, b) => drogi(g).H[s.pat[a].poz][i] - drogi(g).H[s.pat[b].poz][i])[0]; if (patrol(k, p, i).ok) { wolne.shift(); zaj.add(i); } });
        rozszerz(k); rozruchy(k); botProsby(k); botEkipy(k); if (!potkniecie(k)) dobierz(k, { margines: 0.04, prio: (i, j) => (g.w[i].t === 'huta' ? -7 : 0) + (wGwar(k, i, j) ? 40 : 0) + (wProsbie(s, i, j) ? 10 : 0) + (j <= s.o[i].on ? 4 : 0) - j }); else wyrownaj(k); godzina(k);
      }
    }
  };
  const srSwiatlo = k => KG.zaokr(k.g.s.stat.swiatlo / Math.max(1, k.g.s.stat.god) * 100, 1);
  const cele6 = (k, G) => { const g = k.g, H = drogi(g).H; return g.l.map((_, l) => l).filter(l => !g.s.li[l].st && g.s.li[l].z && Math.min(H[G.poz][g.l[l].a], H[G.poz][g.l[l].b]) <= 1); };
  function ocenaCelu(k, naw, l, f) { const g = k.g, q = g.l[l], a = g.w[q.a], b = g.w[q.b], x = g.s.li[l]; if (naw === 'moc') return Math.min(4, (f === undefined ? Math.abs(x.f) : f) / 32); if (naw === 'szpital') return (a.szp ? 1.8 : 0) + (b.szp ? 1.8 : 0); if (naw === 'elektr') return (elektrownia(a) ? 1.8 : 0) + (elektrownia(b) ? 1.8 : 0); if (naw === 'dlugie') return Math.min(4, q.ms / 3.4); if (naw === 'pusto') return (a.t === 'stacja' ? 2.4 : 0) + (b.t === 'stacja' ? 2.4 : 0); return x.ciete ? 3.6 : lacza(g, q.a).concat(lacza(g, q.b)).some(i => g.s.li[i].ciete) ? 2.2 : 0.4; }
  function patrol(k, p, i) { const s = k.g.s, P = s.pat && s.pat[p]; if (!P) return nie('Nie ma takiego patrolu.'); const h = drogi(k.g).H[P.poz][i]; if (P.skad !== undefined && P.godz === s.h) { P.poz = P.skad; P.t = P.tz; } const h2 = drogi(k.g).H[P.poz][i]; void h; P.skad = P.poz; P.tz = P.t; P.godz = s.h; P.t = h2 <= 2 ? P.t && h2 === 0 ? P.t : 0 : Math.ceil((h2 - 2) / 2) + 1; P.poz = i; return { ok: true, tekst: `Patrol ${P.n}: ${k.g.w[i].n}${P.t ? `, na miejscu za ${P.t} h` : ', na miejscu od razu'}` }; }

  // ---- 7. Dyspozytornia: pomiary, trzy kryjówki, najmniejsze cięcie ---------------------------------------------------------------------------------------------------------------------------------------------------
  const AKU = 3;   // na tyle godzin starcza kryjówce akumulatorów
  // zasięg cięcia: które węzły tracą połączenie z każdą pracującą elektrownią
  function odciete(k, ciecia) { const g = k.g, s = g.s, C = new Set(ciecia), b = g.w.map((w, i) => (s.e[i] && s.e[i].st === 2 ? 1 : 0)), q = b.map((x, i) => (x ? i : -1)).filter(i => i >= 0), sas = s.sas = s.sas && s.sasN === g.l.length ? s.sas : (s.sasN = g.l.length, g.w.map((_, i) => lacza(g, i))); while (q.length) { const v = q.pop(); for (const l of sas[v]) { if (C.has(l) || s.li[l].st === 1) continue; const u = g.l[l].a === v ? g.l[l].b : g.l[l].a; if (!b[u]) { b[u] = 1; q.push(u); } } } return b.map(x => 1 - x); }
  function obszary(k, h) { const g = k.g, s = g.s, wyn = new Map(), dodaj = z => { const key = z.slice().sort((a, b) => a - b).join(); if (wyn.has(key)) return; const S = new Set(z), l = g.l.map((_, i) => i).filter(i => s.li[i].st !== 1 && S.has(g.l[i].a) !== S.has(g.l[i].b)), lu = z.reduce((a, i) => a + (g.w[i].t === 'miasto' ? ludzie(g.w[i]) : 0), 0); wyn.set(key, { z, l, lu }); if (z.length < 4) z.forEach(v => lacza(g, v).forEach(i => { const u = g.l[i].a === v ? g.l[i].b : g.l[i].a; if (!S.has(u) && !s.e[u] && s.li[i].st !== 1) dodaj(z.concat(u)); })); }; dodaj([h]); return [...wyn.values()].sort((a, b) => a.l.length + a.lu / 260 - b.l.length - b.lu / 260).slice(0, 10); }
  // najlepsze cięcie dla podanych kryjówek przy danej liczbie zespołów (używa go bot i losowanie planszy)
  function najlepszeCiecie(k, cele, zesp) { const g = k.g, O = cele.map(h => obszary(k, h)); let b = null; const idz = (i, z) => { if (i === O.length) { const S = new Set(z), l = g.l.map((_, j) => j).filter(j => k.g.s.li[j].st !== 1 && S.has(g.l[j].a) !== S.has(g.l[j].b)); if (l.length > zesp) return; const lu = [...S].reduce((a, v) => a + (g.w[v].t === 'miasto' ? ludzie(g.w[v]) : 0), 0) + l.length * 3; if (!b || lu < b.lu) b = { l, lu, z: [...S] }; return; } O[i].forEach(o => idz(i + 1, z.concat(o.z))); }; idz(0, []); return b; }
  const minZespolow = (k, cele) => { for (let z = 2; z < 20; z++) if (najlepszeCiecie(k, cele, z)) return z; return 20; };
  RZ[7] = {
    start(k) {
      const g = k.g, s = siec(k, { h0: 20, H: 10, tryb: 'ciecie', szLos: 0, szPros: 0 }), H = drogi(g).H; s.wiatrP = Array.from({ length: 12 }, () => 0.35 + 0.3 * los(k)); s.wiatr = s.wiatrP[0]; s.wiatrBlad = 0.05; s.kry = []; s.plan = []; s.mier = []; s.nadm = {}; s.czyste = []; s.insp = -1; s.zwory = 0; rozswietl(k, {}); const n0 = g.fakty.nadajnik === undefined ? g.w.findIndex(w => w.t === 'stacja') : g.fakty.nadajnik, wolne = () => tasuj(k, g.w.map((_, i) => i).filter(i => !elektrownia(g.w[i]) && i !== n0 && s.o[i] !== undefined));
      let naj = null; for (let r = 0; r < 14; r++) { const w = wolne(), a = w.find(i => H[i][n0] >= 3) || w[0], b = w.find(i => i !== a && H[i][n0] >= 2 && H[i][a] >= 3) || w.find(i => i !== a); const c = [n0, a, b], z = minZespolow(k, c), cz = Math.max(minZespolow(k, [n0, a]), minZespolow(k, [a, b]), minZespolow(k, [n0, b])); if (!naj || Math.abs(z - 9) < Math.abs(naj.z - 9)) naj = { c, z, cz }; }
      naj.c.forEach((w, i) => s.kry.push({ w, mw: rzut(k, 30, 48), znane: i ? 0 : 1, bat: AKU, zgasla: 0, n: ['Nadajnik', 'Serwerownia „Alt”', 'Serwerownia „Bas”'][i] })); s.zesp = Math.max(naj.cz, Math.min(naj.z, naj.cz + 1)) + KG.poz(k, 3, 2, 1, 1); s.mierN = KG.poz(k, 5, 4, 4, 3); s.maxZw = KG.poz(k, 1, 2, 3, 3); s.pZw = KG.poz(k, 0.25, 0.35, 0.45, 0.5); s.trop = s.kry.slice(1).slice(0, Math.min(2, g.fakty.zlapane.length)).map(q => g.w.map((_, i) => i).filter(i => H[q.w][i] <= 2 && !elektrownia(g.w[i])));
      wejdzWNowy(k); s.trop.forEach((t, i) => pisz(k, `Zeznanie z dyżurki: jedna z serwerowni jest w okolicy: ${t.slice().sort((a, b) => a - b).map(j => g.w[j].n).join(', ')}.`, 'dobre', i)); const pr = probki(k, x => (x.wynik.wygrana ? wynik7(x) : 0)); s.pr = pr; const c = pr.filter(x => x > 0); s.P = progi(k, c.length ? c : [80], { q: [0, 0.12, 0.6, 1], krok: 0.5, skok: 0.03, max: 99.5, sufit: KG.poz(k, 85, 92, 97, 99.5) });
    },
    przed(k) { const s = k.g.s; if (s.mier.length) s.spodz = przelicz(k).fl; },
    po(k, R) {
      const g = k.g, s = g.s; s.mier.forEach(l => { s.nadm[l] = { v: Math.round(R.fl[l] - s.spodz[l] + (los(k) - 0.5) * 1.6), h: s.h }; }); if (s.mier.length) pisz(k, `Odczyty: ${s.mier.map(l => `${linia(g, l)} ${KG.znak(Math.abs(R.fl[l]) - Math.abs(s.spodz[l]))} MW`).join('; ')}.`, 'siec'); s.mier = [];
      if (s.insp >= 0) { const q = s.kry.find(x => x.w === s.insp && !x.znane); if (q) { q.znane = 1; pisz(k, `${g.w[q.w].n}: w piwnicy buczą wentylatory, a rachunek płaci spółka bez adresu. ${q.n}, ${q.mw} MW.`, 'dobre'); s.zd.push({ typ: 'dobre', w: q.w }); } else { s.czyste.push(s.insp); pisz(k, `${g.w[s.insp].n}: piwnica jak piwnica. Rower, słoiki, żadnych serwerów.`, 'siec'); } s.insp = -1; }
      s.kry.forEach(q => { if (q.zgasla) return; if (R.nap[q.w] < 0) { if (!q.znane) { q.znane = 1; pisz(k, `Nasłuch: ktoś przeszedł na akumulatory. ${g.w[q.w].n} – ${q.n}!`, 'dobre'); } q.bat--; if (q.bat <= 0) { q.zgasla = 1; pisz(k, `${g.w[q.w].n}: ${q.n} milczy. Akumulatory puste.`, 'dobre'); s.zd.push({ typ: 'zlapani', w: q.w }); } else pisz(k, `${q.n}: akumulator na ${q.bat} h.`, 'siec'); } else if (q.bat < AKU) { q.bat = AKU; pisz(k, `${q.n} znów ma prąd i ładuje akumulatory.`, 'zle'); } });
      if (s.kry.every(q => q.zgasla)) { s.kon = s.h + 1; if (s.proba) KG.wygrana(k, 1, 'próba'); else { s.etap = 'klucz'; pisz(k, 'Edvard Nul siedzi na krześle w piwnicy i trzyma pendrive jak bilet. „Trzydzieści jeden lat pilnowałem, żeby nie zgasło. Chciałem, żeby ktoś zauważył. Jedna minuta. Potem okazało się, że nikt nie napisał, jak to włączyć”.', 'radio', 'nul'); } }
    },
    nowa(k) {
      const g = k.g, s = g.s; s.li.forEach((x, l) => { if (!x.st) x.z = s.plan.includes(l) ? 0 : 1; });
      if (s.zwory < s.maxZw && szansa(k, s.pZw)) { const q = s.kry.find(x => !x.zgasla && x.bat < AKU); if (q) { const R = przelicz(k), wn = R.T.wys[R.c[q.w]], D = []; if (R.nap[q.w] < 0) wn.forEach(a => g.w.forEach((_, b) => { if (R.nap[b] >= 0 && !elektrownia(g.w[b]) && !g.l.some(x => (x.a === a && x.b === b) || (x.a === b && x.b === a))) D.push([a, b, odl(g.w[a], g.w[b])]); })); D.sort((a, b) => a[2] - b[2]); if (D.length) { const [a, b] = D[0]; g.l.push({ a, b, ms: 8, max: 90, zw: 1 }); s.li.push({ z: 1, st: 0, spr: 1, u: 0, cie: 0, f: 0 }); s.zwory++; pisz(k, `Zwora! Ktoś rozwinął kabel ${g.w[a].n} – ${g.w[b].n}. Kryjówka zaraz będzie miała prąd.`, 'zle'); s.zd.push({ typ: 'zle', w: a }); } } }
    },
    koniec(k) { const s = k.g.s; if (s.h >= s.H && s.etap !== 'klucz') KG.porazka(k, `Szósta rano, a ${KG.odmiana(s.kry.filter(q => !q.zgasla).length, 'jedna kryjówka nadal nadaje', `${s.kry.filter(q => !q.zgasla).length} kryjówki nadal nadają`, '')}. O świcie wynieśli sprzęt tylnymi drzwiami.`); else if (s.P && s.etap !== 'klucz' && wynik7(k, true) < s.P.cel) KG.porazka(k, 'Zgasło za dużo miast. Tłum pod nastawnią prosi grzecznie, ale z pochodniami.'); },
    cele(k) { const s = k.g.s, z = s.kry.filter(q => q.zgasla).length, x = wynik7(k, true), c = s.P ? s.P.cel : 1; return [{ t: 'Uciszone kryjówki', jest: z, cel: 3, ok: z >= 3 }, { t: 'Światło w miastach (średnio)', jest: x, cel: c, ok: z >= 3 && x >= c, zle: x < c, p: x / 100, tekst: `najwyżej ${KG.liczba(x, 1)}%, trzeba ${KG.liczba(c, 1)}%` }, { t: 'Do świtu', jest: s.H - s.h, cel: s.H, ok: false, zle: s.H - s.h < 4 && z < 3, p: (s.H - s.h) / s.H, tekst: `${s.H - s.h} h` }]; },
    bot(k) {
      const g = k.g, s = g.s; const pr = {}; while (!k.wynik && s.etap !== 'klucz') {
        const nzn = s.kry.filter(q => !q.znane).length, kand = g.w.map((_, i) => i).filter(i => !elektrownia(g.w[i]) && !s.czyste.includes(i) && !s.kry.some(q => q.znane && q.w === i) && (s.trop.length < nzn || s.trop.some(t => t.includes(i))));
        if (nzn && kand.length) {
          const R = przelicz(k), N = g.w.length, E = g.w.map((w, i) => (s.e[i] && s.e[i].st === 2 && R.zk[i] ? Math.max(0, Math.min(TYPY[w.t].reg * w.m, R.zk[i][1] - R.p[i])) : 0)), se = E.reduce((a, b) => a + b, 0) || 1, wz = (l, i) => { let x = -R.T.PT[l * N + i]; for (let j = 0; j < N; j++) if (E[j]) x += R.T.PT[l * N + j] * E[j] / se; return x; }; const M = Object.keys(s.nadm).map(Number).filter(l => s.nadm[l].h === pr.h || pr.ta === s.plan.join());
          let ranking = kand.map(i => [i, 1]); if (M.length > 2) { const y = M.map(l => s.nadm[l].v), oc = z => { const A = z.map(i => M.map(l => wz(l, i))); let x; if (z.length === 1) { const a = A[0], p = a.reduce((q, v, j) => q + v * y[j], 0) / (a.reduce((q, v) => q + v * v, 0) + 1e-6); x = [ogr(p, 28, 50)]; } else { const d = (u, v) => u.reduce((q, w, j) => q + w * v[j], 0), a = d(A[0], A[0]) + 1e-3, b = d(A[0], A[1]), c = d(A[1], A[1]) + 1e-3, e = d(A[0], y), f = d(A[1], y), D = a * c - b * b || 1e-6; x = [ogr((e * c - b * f) / D, 28, 50), ogr((a * f - b * e) / D, 28, 50)]; } let r = 0; M.forEach((_, j) => { const v = z.reduce((q, _2, i) => q + A[i][j] * x[i], 0) - y[j]; r += v * v; }); return r; }; const w = {}; if (nzn === 1) kand.forEach(i => { w[i] = oc([i]); }); else for (let a = 0; a < kand.length; a++) for (let b = a + 1; b < kand.length; b++) { const r = oc([kand[a], kand[b]]); for (const i of [kand[a], kand[b]]) if (w[i] === undefined || r < w[i]) w[i] = r; } ranking = kand.map(i => [i, -(w[i] || 0)]).sort((a, b) => b[1] - a[1]); }
          if (M.length > 2 || s.trop.length) podejrzyj(k, szansa(k, 0.85) || ranking.length < 2 ? ranking[0][0] : ranking[1][0]); const top = ranking.slice(0, 8).map(x => x[0]), roz = g.l.map((_, l) => { if (!s.li[l].z || s.nadm[l]) return [l, -1]; const v = top.map(i => wz(l, i)), m = v.reduce((a, b) => a + b, 0) / v.length; return [l, v.reduce((a, b) => a + (b - m) * (b - m), 0) * (0.7 + 0.6 * los(k))]; }).sort((a, b) => b[1] - a[1]); roz.slice(0, s.mierN).forEach(x => { if (x[1] > 0) miernik(k, x[0]); }); pr.h = s.h; pr.ta = s.plan.join();
        }
        const zn = s.kry.filter(q => q.znane && !q.zgasla).sort((a, b) => a.bat - b.bat); let P = null; const zap = szansa(k, 0.5) ? 1 : 0; for (let n = zn.length; n > 0 && !P; n--) { P = najlepszeCiecie(k, zn.slice(0, n).map(q => q.w), Math.max(2, s.zesp - (n > 1 ? zap : 0))) || najlepszeCiecie(k, zn.slice(0, n).map(q => q.w), s.zesp); }
        if (nzn && s.h < 2 && P && P.lu > 700 && zn.every(q => q.bat === AKU)) P = null; ustawPlan(k, P ? P.l : []); s.start = 0; g.w.forEach((w, i) => { if (s.o[i] && przelicz(k).nap[i] >= 0) return; }); dobierz(k, { margines: 0.03, prio: (i, j) => (g.w[i].t === 'huta' ? -7 : 0) + (wGwar(k, i, j) ? 20 : 0) - j }); godzina(k);
      }
      if (s.etap === 'klucz' && !k.wynik) klucz(k, wybierz(k, Object.keys(KLUCZ)));
    }
  };
  // średnia za całą noc, licząc godziny, które jeszcze nie minęły, jako jasne (optymista = true) – najlepsze, co jeszcze jest możliwe
  const wynik7 = k => { const s = k.g.s; return KG.zaokr((s.stat.swiatlo + (s.H - s.stat.god)) / s.H * 100, 1); };
  const KLUCZ = {
    minister: { n: 'Oddać ministrowi', op: 'Rząd daje paliwo i wojsko do ochrony. Stolica ma świecić całą noc, bez wyjątków.' },
    swiat: { n: 'Ogłosić na wszystkich pasmach', op: 'Każdy kraj może się włączyć i handlować prądem. Klucz poznają też ci z nożycami.' },
    ogien: { n: 'Spalić', op: 'Nikt już tego nie użyje: ani do gaszenia, ani do zapalania.' },
    nul: { n: 'Oddać Nulowi i posadzić go obok', op: 'Trzydzieści jeden lat praktyki przy drugim pulpicie. I człowiek, który to wszystko zgasił.' }
  };
  function klucz(k, x) { const g = k.g, s = g.s; if (s.etap !== 'klucz' || !KLUCZ[x]) return nie('Klucza jeszcze nie ma.'); g.fakty.kod = x; const w = wynik7(k); KG.wygrana(k, medal(w, s.P), { minister: 'Minister wziął pendrive w dwa palce i schował do sejfu, do którego nie pamięta kodu.', swiat: 'Iskra przeczytała klucz na głos, cyfra po cyfrze, na siedmiu pasmach. Trwało to czterdzieści minut. Słuchał cały świat.', ogien: 'Pendrive palił się długo i śmierdział. Ottilie otworzyła okno i nikt nic nie mówił.', nul: 'Edvard Nul usiadł przy drugim pulpicie, poprawił krzesło i powiedział, że ktoś przestawił mu kubek.' }[x]); return { ok: true }; }
  function ustawPlan(k, l) { const s = k.g.s; s.plan.forEach(i => { if (!s.li[i].st) s.li[i].z = 1; }); s.plan = l.slice(0, s.zesp); s.plan.forEach(i => { s.li[i].z = 0; }); return poRuchu(k); }
  function tnij(k, l) { const s = k.g.s; if (s.tryb !== 'ciecie') return nie('Tu się nie tnie.'); if (s.li[l].st === 1) return nie('Ta linia i tak jest zerwana.'); if (s.plan.includes(l)) return ustawPlan(k, s.plan.filter(x => x !== l)); if (s.plan.length >= s.zesp) return nie(`Wszystkie zespoły zajęte (${s.zesp}).`); return ustawPlan(k, s.plan.concat(l)); }
  function miernik(k, l) { const s = k.g.s; if (s.tryb !== 'ciecie') return nie('Tu nie ma mierników.'); if (s.mier.includes(l)) { s.mier = s.mier.filter(x => x !== l); return { ok: true }; } if (s.mier.length >= s.mierN) return nie(`Wszystkie mierniki założone (${s.mierN}).`); if (!s.li[l].z) return nie('Na otwartej linii nie ma czego mierzyć.'); s.mier.push(l); return { ok: true }; }
  function podejrzyj(k, i) { const s = k.g.s; if (s.tryb !== 'ciecie' || elektrownia(k.g.w[i])) return nie('Tu nie ma piwnicy na serwery.'); if (s.czyste.includes(i)) return nie('Tu już sprawdzono. Pusto.'); if (s.kry.some(q => q.znane && q.w === i)) return nie('Tę kryjówkę już znamy.'); s.insp = s.insp === i ? -1 : i; return { ok: true }; }

  // ---- 8. Świt: cały kraj, grafik doby, magazyn wody, umowy z sąsiadami ----------------------------------------------------------------------------------------------------------------------------------------------------
  // s.mag[h]: elektrownie szczytowo-pompowe w godzinie h: −1 pompują, 0 stoją, 1 oddają; s.graf[i] = godzina planowanego rozruchu; s.um = [{ n kraj, w węzeł, st: 0 oferta, 1 przyjęta, 2 odrzucona, seg: [[od, do, MW (ujemne = bierzemy)]], typ }]
  RZ[8] = {
    start(k) {
      const g = k.g, kod = g.fakty.kod, s = siec(k, { h0: 16, H: 16, szLos: kod === 'ogien' ? 0.12 : 0.22, szPros: 0.2 }), K = KRAJE[k.wybor]; s.mag = new Array(18).fill(0); s.graf = {}; s.um = []; let w0 = 0.5; s.wiatrP = Array.from({ length: 18 }, () => (w0 = ogr(w0 + (los(k) - 0.52) * 0.34, 0.08, 0.95))); s.wiatr = s.wiatrP[0]; s.wiatrBlad = kod === 'nul' ? 0 : 0.26; if (kod === 'nul') s.nulReg = 1.6;
      g.w.forEach((w, i) => { const e = s.e[i], o = s.o[i]; if (o) o.mn = KG.poz(k, 1.02, 1.05, 1.07, 1.08); if (!e) return; if (w.t === 'gaz') { e.palMax = w.m * 16; e.pal = Math.round(w.m * (kod === 'minister' ? 12 : 9)); } else if (w.t === 'woda') { e.palMax = w.m * 16; e.pal = Math.round(w.m * 9); e.dop = Math.round(w.m * 0.1); } else if (w.t === 'szczyt') { e.palMax = w.m * 6; e.pal = Math.round(w.m * 2.2); } });
      const zimne = tasuj(k, g.w.map((_, i) => i).filter(i => g.w[i].t === 'wegiel' || (g.w[i].t === 'gaz' && k.wybor !== 'IND'))).slice(0, 2); g.l.forEach((q, l) => { if (szansa(k, 0.05)) Object.assign(s.li[l], { st: 1, u: rzut(k, 1, 3) }); });
      if (kod === 'minister') { const m = g.w.map((_, i) => i).filter(i => s.o[i]).sort((a, b) => g.w[b].m - g.w[a].m)[0]; if (!g.fakty.gwarancje.some(o => o.r === 7)) g.fakty.gwarancje.push({ w: m, n: 3, r: 7, kto: 'Minister Varga', zl: 0, od: 1 }); }
      rozswietl(k, { moc: i => !zimne.includes(i) }); g.w.forEach((w, i) => { if (s.o[i]) s.o[i].mx = g.fakty.zastygle.includes(i) ? 0 : 3; });
      const wez = n => { const i = g.w.findIndex(w => w.n === n); return i < 0 ? 1 : i; }, sas = tasuj(k, K.sas), dodaj = (S, typ, seg) => s.um.push({ n: S[0], w: wez(S[1]), typ, seg, st: 0 }); dodaj(sas[0], 'pozyczka', [[2, 6, -rzut(k, 5, 8) * 10], [9, 13, rzut(k, 5, 8) * 10]]); dodaj(sas[1], 'pomoc', [[rzut(k, 3, 6), rzut(k, 8, 9), rzut(k, 3, 6) * 10]]); dodaj(sas[2], 'zamiana', [[7, 11, rzut(k, 5, 9) * 10], [13, 16, -rzut(k, 6, 9) * 10]]); if (kod === 'swiat') { dodaj(sas[3], 'pozyczka', [[3, 6, -rzut(k, 6, 9) * 10], [10, 12, rzut(k, 5, 7) * 10]]); dodaj(sas[1], 'dar', [[4, 7, -rzut(k, 4, 6) * 10]]); s.wlam = rzut(k, 5, 9); }
      wezEkipy(k, 3, 0); s.ekipy.forEach(e => { if (g.fakty.ranni.includes(e.kto)) e.ranna = 1; }); ustawDod(k); s.gwPocz = g.fakty.gwarancje.filter(o => o.zl).length; wejdzWNowy(k); s.P = progi(k, probki(k, x => srSwiatlo(x)), { krok: 0.5, skok: 0.03, max: 99.5 });
    },
    przed(k) { const s = k.g.s; if (s.wlam === s.h) { const g = k.g, i = g.w.map((_, j) => j).filter(j => j && s.e[j] && s.e[j].st === 2 && ['wegiel', 'gaz', 'atom'].includes(g.w[j].t)).sort((a, b) => s.e[b].p - s.e[a].p)[0]; if (i !== undefined) { Object.assign(s.e[i], { st: 3, r: 3, p: 0, cel: 0 }); pisz(k, `${g.w[i].n}: ktoś użył ogłoszonego klucza i wyłączył blok. Trzy godziny postoju.`, 'zle'); s.zd.push({ typ: 'ciemno', w: i }); if (s.auto || s.proba) wyrownaj(k); } } },
    po(k) { const g = k.g, s = g.s; s.um.forEach(u => { if (u.st === 1 && !u.kon && u.seg[u.seg.length - 1][1] <= s.h + 1) { u.kon = 1; if (u.seg.some(x => x[2] > 0)) { g.fakty.sasiedzi.push(u.n); pisz(k, `${u.n}: prąd dotarł, umowa zamknięta. Dziękują w trzech językach, w dwóch z błędami.`, 'dobre'); } } }); },
    nowa(k) { const s = k.g.s; ustawDod(k); s.um.forEach(u => { if (u.st === 0 && u.seg[0][0] <= s.h) u.st = 2; }); for (const i in s.graf) if (s.graf[i] <= s.h) { if (s.e[i].st === 0) uruchom(k, +i); delete s.graf[i]; } },
    koniec(k) { const s = k.g.s; if (s.h < s.H) return; if (s.proba) { KG.wygrana(k, 1, 'próba'); return; } const x = srSwiatlo(k), zl = k.g.fakty.gwarancje.filter(o => o.zl === 8).length; if (x >= s.P.cel) KG.wygrana(k, Math.min(zl ? 2 : 3, medal(x, s.P)), `Ósma rano. Przez całą noc światło miało ${KG.liczba(x, 1)}% kraju. Dzienna zmiana wchodzi, wiesza płaszcze i pyta, czy było spokojnie.`); else KG.porazka(k, `Średnio świeciło ${KG.liczba(x, 1)}% kraju, trzeba było ${KG.liczba(s.P.cel, 1)}%. Do świtu zabrakło kilku megawatów i jednej dobrej decyzji.`); },
    cele(k) { const s = k.g.s, x = s.stat.god ? srSwiatlo(k) : 100, c = s.P ? s.P.cel : 1, gw = k.g.fakty.gwarancje.filter(o => !o.zl || o.zl === 8), zl = gw.filter(o => o.zl).length, l = [{ t: 'Światło w całym kraju, średnio przez noc', jest: x, cel: c, ok: s.h >= s.H && x >= c, zle: s.h > 2 && x < c - 3, p: x / 100, tekst: `${KG.liczba(x, 1)}%, trzeba ${KG.liczba(c, 1)}%` }]; if (gw.length) l.push({ t: 'Dotrzymane gwarancje (potrzebne do złota)', jest: gw.length - zl, cel: gw.length, ok: s.h >= s.H && !zl, zle: zl > 0 }); return l; },
    bot(k) {
      const g = k.g, s = g.s; let plan = false; while (!k.wynik) {
        if (!plan) { plan = true; g.w.forEach((w, i) => { if (s.e[i] && s.e[i].st === 0) uruchom(k, i); }); for (let r = 0; r < 2; r++) s.um.forEach((u, i) => { if (u.st) return; const P = prognozaDoby(k), br = (od, d) => { let m = 9999; for (let h = od; h < Math.min(d, s.H); h++) m = Math.min(m, P[h].moc - P[h].popyt); return m; }; const bierz = u.seg.filter(x => x[2] < 0), daj = u.seg.filter(x => x[2] > 0), stac = daj.every(x => br(x[0], x[1]) > x[2] * (0.7 + 0.5 * los(k))); if (stac && (!bierz.length || bierz.some(x => br(x[0], x[1]) < 60) || szansa(k, 0.5))) umowa(k, i, true); }); }
        const P = prognozaDoby(k), hs = P.filter(x => x.h >= s.h).map(x => [x.h, x.moc - x.magMoc - x.popyt]); const szt = g.w.map((_, i) => i).filter(i => g.w[i].t === 'szczyt'); if (szt.length) { const i = szt[0], m = g.w[i].m; let en = s.e[i].pal; for (let h = s.h; h < s.H; h++) s.mag[h] = 0; hs.slice().sort((a, b) => a[1] - b[1]).forEach(([h, b]) => { if (b < 0 && en > m * 0.4) { s.mag[h] = 1; en -= Math.min(m, -b + 20); } }); hs.forEach(([h, b]) => { if (!s.mag[h] && b > m * 1.15 && s.mag.slice(h, s.H).includes(1)) s.mag[h] = -1; }); if (s.H - s.h <= 3) for (let h = s.h; h < s.H; h++) if (!s.mag[h]) s.mag[h] = hs.find(x => x[0] === h)[1] < 40 ? 1 : 0; }
        rozszerz(k); rozruchy(k); botProsby(k); botEkipy(k); const zost = s.H - s.h, lim = (i, z) => (s.e[i].pal === null || g.w[i].t === 'szczyt' ? z[1] : hs[0][1] < 40 ? z[1] : (s.e[i].pal + (s.e[i].dop || 0) * zost) / zost * 1.15);
        dobierz(k, { margines: 0.015 + 0.03 * los(k), limit: lim, prio: (i, j) => (g.w[i].t === 'huta' ? -9 : 0) + (wGwar(k, i, j) ? 40 : 0) + (wProsbie(s, i, j) ? 10 : 0) + (j <= s.o[i].on ? 4 : 0) - j }); godzina(k);
      }
    }
  };
  function ustawDod(k) { const s = k.g.s; s.dod.fill(0); s.um.forEach(u => { if (u.st === 1) u.seg.forEach(([a, b, mw]) => { if (s.h >= a && s.h < b) s.dod[u.w] += mw; }); }); }
  function umowa(k, i, tak) { const s = k.g.s, u = s.um && s.um[i]; if (!u || u.st !== 0) return nie('Ta oferta już nieaktualna.'); u.st = tak ? 1 : 2; ustawDod(k); return poRuchu(k); }
  function magazyn(k, h, v) { const s = k.g.s; if (!s.mag || h < s.h || h >= s.H) return nie('Tej godziny już się nie zmieni.'); s.mag[h] = v === undefined ? (s.mag[h] === 0 ? 1 : s.mag[h] === 1 ? -1 : 0) : v; return poRuchu(k); }
  function zaplanujRozruch(k, i, h) { const s = k.g.s; if (!s.graf || !s.e[i] || s.e[i].st !== 0) return nie('Ta elektrownia nie czeka na rozruch.'); if (h < s.h) return nie('Tej godziny już nie ma.'); if (h === s.h) { delete s.graf[i]; return uruchom(k, i); } if (s.graf[i] === h) delete s.graf[i]; else s.graf[i] = h; return { ok: true }; }
  // przewidywany popyt i dostępna moc na każdą godzinę do rana (z grafikiem, umowami i pogodą)
  function prognozaDoby(k) {
    const g = k.g, s = g.s, wy = [], en = {}; g.w.forEach((w, i) => { if (w.t === 'szczyt') en[i] = s.e[i].pal; });
    for (let h = 0; h < s.H; h++) { let po = 0, mo = 0, mg = 0; g.w.forEach((w, i) => { const e = s.e[i], o = s.o[i]; if (o && w.t === 'miasto') po += dzielnica(k, i, h) * o.mx; if (!e) return; if (w.t === 'szczyt') { const m = s.mag[h]; if (h < s.h) return; if (m > 0) { const x = Math.min(w.m, en[i]); en[i] -= x; mg += x; } else if (m < 0) { const x = Math.min(w.m, (e.palMax - en[i]) / 0.8); en[i] += x * 0.8; mg -= x; } return; } const st = e.st === 2 ? 0 : e.st === 1 ? s.h + e.r : e.st === 3 ? s.h + e.r + TYPY[w.t].start : s.graf[i] !== undefined ? s.graf[i] + TYPY[w.t].start : 99; if (h >= st) mo += mozna(k, i, h); }); let um = 0; s.um.forEach(u => { if (u.st === 1) u.seg.forEach(([a, b, mw]) => { if (h >= a && h < b) um -= mw; }); }); wy.push({ h, popyt: Math.round(po), moc: Math.round(mo + mg + um), magMoc: Math.round(mg), um, en: Object.values(en).reduce((a, x) => a + x, 0), wiatr: s.wiatrP[h] }); }
    return wy;
  }

  // ==== Rdzeń kampanii ===========================================================================================================================================================================
  const bot = k => RZ[k.nr].bot(k);
  function nowa(k) { k.g = { w: [], l: [], kl: '', ekipy: EKIPY.map(e => ({ n: e.n, kto: e.kto, v: e.v, pr: e.pr, bmax: e.bmax })), fakty: { rdzen: [], pierwsze: null, szpitale: [], zamarzle: [], zastygle: [], zlapane: [], ranni: [], sasiedzi: [], gwarancje: [], dotrzymane: [], zlamane: [], wyspy: [], byly: [], kod: null, urzadzenia: [], nadajnik: undefined }, s: null }; delete k.g.fakty.nadajnik; budujSiec(k); }
  function zacznij(k) { const g = k.g; if (g.l.some(x => x.zw)) g.l = g.l.filter(x => !x.zw); if (!g.fakty.rdzen.length && k.nr > 1) g.fakty.rdzen = zasieg(k, (a, n) => n >= 15); RZ[k.nr].start(k); if (g.s.auto) wyrownaj(k, i => moje(g.s, i)); }
  function epilog(k) {
    const g = k.g, f = g.fakty, n = i => g.w[i].n, zd = [], zl = f.gwarancje.filter(o => o.zl), dob = f.gwarancje.filter(o => !o.zl), le = l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' i ' + l[l.length - 1] : l[0]);
    zd.push({ minister: 'Klucz leży w sejfie ministra Vargi. Od tamtej nocy każdy rząd wie, że da się zgasić cały kraj jednym plikiem, i każdy obiecuje, że nie sprawdzi.', swiat: 'Klucz znają wszyscy, więc nikt nie może nim grozić. W ciągu tygodnia zapaliło się dziewięćdziesiąt krajów, a trzy zgasły jeszcze raz, przez ciekawość.', ogien: 'Klucza już nie ma. Reszta świata zapalała się sama, linia po linii, i trwało to do wiosny. Za to nikt nigdy nie powtórzy tej minuty.', nul: 'Edvard Nul pracuje na nocnej zmianie, zawsze z kimś obok. Proces ma w czwartki. Częstotliwość od tamtej pory nie drgnęła o włos.' }[f.kod] || 'Klucza nikt więcej nie widział.');
    if (f.pierwsze) zd.push(`Pierwsze światło: ${n(f.pierwsze[0])}, godzina ${f.pierwsze[1]}. Jest tam teraz tabliczka, podświetlana.`);
    zd.push(f.szpitale.length ? `Zamknięte tamtej jesieni szpitale: ${le(f.szpitale.map(n))}. Doktor Diallo zna nazwiska na pamięć i nie pozwala ich czytać na uroczystościach.` : 'Żaden szpital nie stracił prądu na dobre. Doktor Diallo oddała pożyczone latarki, wszystkie sześć.');
    if (f.zamarzle.length) zd.push(`Pęknięte rury: ${le(f.zamarzle.map(n))}. Hydraulicy mają tam pomnik albo zadłużenie, zależy kogo spytać.`); if (f.zastygle.length) zd.push(`Zastygły piec: ${le(f.zastygle.map(n))}. Dzieci zjeżdżają po nim na sankach.`);
    if (f.gwarancje.length) zd.push(zl.length ? `Złamane gwarancje: ${le(zl.map(o => `${n(o.w)} (${o.kto})`))}. ${dob.length ? `Dotrzymane: ${le(dob.map(o => n(o.w)))}. ` : ''}Następnym razem tamte sieci zostaną osobno.` : `Wszystkie gwarancje dotrzymane: ${le(dob.map(o => `${n(o.w)} (${o.kto})`))}. Synchroskop zdjęto ze ściany, wisi tam kalendarz.`);
    const pd = f.dotrzymane.length, pz = f.zlamane.length; if (pd || pz) zd.push(`Prośby z radia: ${pd} ${KG.odmiana(pd, 'spełniona', 'spełnione', 'spełnionych')}, ${pz} ${KG.odmiana(pz, 'zawiedziona', 'zawiedzione', 'zawiedzionych')}.${pd ? ` ${f.dotrzymane[0][1][0].toUpperCase() + f.dotrzymane[0][1].slice(1)} co rok przysyła paczkę.` : ''}`);
    if (f.sasiedzi.length) zd.push(`Po drugiej stronie granicy pamiętają: ${le([...new Set(f.sasiedzi)])}.`); if (f.ranni.length) zd.push(`${OSOBY[f.ranni[0]].n} nosi gips z podpisami całej zmiany.`);
    zd.push(f.kod === 'nul' ? 'O 21:14 Nul zawsze robi herbatę i przez minutę nic nie mówi.' : zl.length || f.szpitale.length > 1 ? 'Światło świeci. O reszcie rozmawia się przy nim ciszej.' : 'O 21:14 nikt już nie patrzy na zegar. Tylko w nastawni ktoś zawsze trzyma rękę blisko pulpitu.'); return zd.join('\n');
  }
  function kontrola(k) {
    const g = k.g, s = g.s; if (s.tryb === 'dziennik') return s.min < 0 ? 'ujemne minuty' : null; if (s.o.some(o => o && (o.d < 0 || o.d > 3 || o.on > 3))) return 'zła liczba dzielnic'; if (s.e.some((e, i) => e && (e.p > g.w[i].m + 1 || (e.pal !== null && e.pal < 0)))) return 'zła moc albo paliwo'; if (s.li.some(x => x.z && x.st === 1)) return 'zamknięta zerwana linia'; if (s.li.length !== g.l.length) return 'liczba linii';
    const R = przelicz(k); for (const W of R.wys) if (W.zyje) { let x = 0; W.w.forEach(i => { x += R.p[i] - R.d[i]; }); if (Math.abs(x + W.reszta) > 2) return `bilans się nie zgadza: ${x} ${W.reszta}`; } return null;
  }
  KG.gra(ID, {
    nowa, zacznij, cele: k => RZ[k.nr].cele(k), epilog, bot, kontrola,
    // dane i podgląd dla ekranu
    TYPY, L, KOSZT, SPRAWY, OSOBY, EKIPY, WYSPIARZE, GRUPY, NAWYKI, KLUCZ, DZIEKI, PROFIL, CIEPLO, PEKA, AKU, OPOZNIENIE,
    przelicz, zakres, mozna, dzielnica, pobor, godz, zegarowa, moje, linia, ludzie, swieci, wszyscy, drogi, lacza, elektrownia, odbiorca, skutek, cEkipy, cPracy, pacjenci, stempel, przymiarka, slyszy, bieg, zapisStacji, synchro, faza, kat, warunek, zakresF, naszaWyspa, odciete, prognozaDoby, srSwiatlo, cieplych, podpowiedz, mroz, cele6, polaczone, naszaLinia: (k, l) => moje(k.g.s, k.g.l[l].a) && moje(k.g.s, k.g.l[l].b),
    // ruchy
    godzina, przelaczLinie, ustawDzielnice, ustawMoc, uruchom, zatrzymaj, blokuj, kolejnosc, zapasLinii, rozdziel, wazne, wyrownaj: k => { wyrownaj(k, i => moje(k.g.s, i)); return { ok: true }; }, automat, prosba, zlec, pociag, odczytaj, sprawdzZegar, wskaz, ustawF, gwarantuj, synchronizuj, automatSync, patrol, tnij, miernik, podejrzyj, klucz, umowa, magazyn, zaplanujRozruch
  });
})(typeof window !== 'undefined' ? window : globalThis);
