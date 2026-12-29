// ============================================================================
//  MOCARSTWA – spis kampanii: nazwy, gatunki, wybór na starcie i rozdziały (to widać na liście, zanim wczytają się pliki kampanii)
//  Pola: js/kampanie/rdzen.js (KG.spis). Wszystkie osoby, firmy i organizacje są wymyślone.
// ============================================================================
(function (global) {
  'use strict';
  const S = global.Mocarstwa.KG.spis, R = (...l) => l.map(([nazwa, cel]) => ({ nazwa, cel }));

  S('niczego', { nazwa: 'Państwo z niczego', ikona: '🏴', gatunek: 'budowa miasta', kolor: '#3aa39b', opis: 'Jedno miasto ogłasza niepodległość. Ma port, ratusz i sąsiada, który uważa to za żart. Na razie.',
    wybor: { t: 'Miasto', l: [{ id: 'GDA', n: 'Gdańsk' }, { id: 'HAM', n: 'Hamburg' }, { id: 'NEA', n: 'Neapol' }, { id: 'MAR', n: 'Marsylia' }, { id: 'OSA', n: 'Osaka' }, { id: 'RIO', n: 'Rio de Janeiro' }, { id: 'PER', n: 'Perth' }, { id: 'KAP', n: 'Kapsztad' }] },
    rozdzialy: R(['Pierwsze sto dni', 'Nakarm miasto, które nie ma pól'], ['Zamknięta granica', 'Przetrwaj blokadę dróg, wody i prądu'], ['Ambasady', 'Zbuduj miasto, jakie chcą widzieć inni'], ['Własny pieniądz', 'Port i zakłady mają utrzymać państwo'], ['Ludzie bez oznaczeń', 'Odzyskaj zajęte dzielnice'], ['Drugi brzeg', 'Przyłącz miasteczko po drugiej stronie zatoki'], ['Oblężenie', 'Obroń miasto'], ['Miejsce przy stole', 'Zostań państwem, którego nikt już nie podważa']) });

  S('ciemnosc', { nazwa: 'Wielka ciemność', ikona: '🌑', gatunek: 'dyspozytor sieci energetycznej', kolor: '#f2b632', opis: 'Jesień 2041. O 21:14 na całym świecie gaśnie światło. Siedzisz przy pulpicie i masz jedną działającą elektrownię.',
    wybor: { t: 'Kraj', l: [{ id: 'POL', n: 'Polska' }, { id: 'DEU', n: 'Niemcy' }, { id: 'JPN', n: 'Japonia' }, { id: 'BRA', n: 'Brazylia' }, { id: 'USA', n: 'Stany Zjednoczone' }, { id: 'IND', n: 'Indie' }] },
    rozdzialy: R(['Pierwsza noc', 'Uruchom sieć od jednej elektrowni'], ['Szpitale', 'Dowieź prąd tam, gdzie czekają ludzie'], ['Zimno', 'Przetrwaj mróz na kurczących się zapasach'], ['Dziennik awarii', 'Ustal, skąd przyszedł sygnał'], ['Wyspy światła', 'Połącz osobne sieci w jedną'], ['Druga fala', 'Obroń sieć przed sabotażem'], ['Dyspozytornia', 'Odetnij kryjówkę winnych'], ['Świt', 'Oddaj krajowi całą noc']) });

  S('zegar', { nazwa: 'Czerwony zegar', ikona: '⏰', gatunek: 'śledztwo i dedukcja', kolor: '#d8433b', opis: 'Rok 2031. Do gabinetu przychodzi paczka z zegarem, który chodzi do tyłu. Dołączono liścik: „Zostało niewiele. Dwunasta”.',
    rozdzialy: R(['Paczka', 'Znajdź nadawcę'], ['Osiem adresów', 'Wytrop zegarmistrza'], ['Zeznania', 'Znajdź kłamstwo'], ['Sześcioro', 'Ochroń naukowców przed Dwunastą'], ['Szyfr godzin', 'Odczytaj plan'], ['Kret w wydziale', 'Ktoś z twoich nosi zegarek'], ['Góra', 'Zdemaskuj całą tarczę'], ['Północ', 'Zatrzymaj zegar']) });

  S('korona', { nazwa: 'Korona i popiół', ikona: '👑', gatunek: 'intrygi dworskie', kolor: '#b3475a', opis: 'Królestwo Valdorii po siedmiu latach wojny domowej. Dostajesz koronę, pusty skarbiec i dwór, w którym wszyscy się nienawidzą.',
    rozdzialy: R(['Uczta koronacyjna', 'Posadź wrogów przy jednym stole'], ['Rada', 'Obsadź urzędy'], ['Chleb', 'Przeżyj zimę z dworem i ludem'], ['Spisek', 'Znajdź zdrajcę wśród dworzan'], ['Pretendent', 'Człowiek z twoją twarzą chce korony'], ['Małżeństwo', 'Wybierz sojusz na całe życie'], ['Granica', 'Przyjmij trzech posłów naraz'], ['Sąd historii', 'Zostaw komuś koronę']) });

  S('firma', { nazwa: 'Międzynarodowa firma', ikona: '🏢', gatunek: 'projektowanie produktu i fabryka', kolor: '#3f8efc', opis: 'Masz garaż, dwoje wspólników i pomysł. Rynek ma trzech gigantów i żaden nie wie, że istniejesz.',
    wybor: { t: 'Branża', l: [{ id: 'elektronika', n: '💻 Elektronika' }, { id: 'zywnosc', n: '🥫 Żywność' }, { id: 'leki', n: '💊 Leki' }, { id: 'pojazdy', n: '🚲 Pojazdy' }] },
    rozdzialy: R(['Garaż', 'Sprzedaj pierwszą serię'], ['Linia', 'Zbuduj fabrykę, która nie stoi'], ['Klienci', 'Znajdź miejsce, którego giganci nie widzą'], ['Rekiny', 'Obroń własne akcje'], ['Wada', 'Wycofaj produkt i nie utoń'], ['Druga noga', 'Wejdź w nową branżę'], ['Przejęcie', 'Kup giganta'], ['Największa firma świata', 'Zdecyduj, czym ma być']) });

  S('kartel', { nazwa: 'Kartel', ikona: '🦂', gatunek: 'planowanie tras przemytu', kolor: '#d97b29', opis: 'Costa Verana ma trzy porty, dwie granice i trzy kartele. Ty masz furgonetkę, kuzynkę za kierownicą i mapę drogową.',
    rozdzialy: R(['Jedna furgonetka', 'Dowieź pierwsze skrzynki'], ['Kryjówki', 'Zbuduj łańcuch magazynów'], ['Koperty', 'Kup sobie spokojne drogi'], ['Kolacja u wrogów', 'Podziel się mapą z kartelami'], ['Kret', 'Ktoś zdradza trasy'], ['Pralnia', 'Zamień gotówkę w uczciwe pieniądze'], ['Wojna o drogi', 'Odbierz trasy rywalom'], ['Ostatni transport', 'Wygraj albo zniknij']) });

  S('media', { nazwa: 'Koncern medialny', ikona: '📰', gatunek: 'składanie gazety', kolor: '#c9c2b0', opis: 'Masz drukarnię, dwie redaktorki i gazetę, którą czyta jeden powiat. Co wieczór trzeba zdecydować, co będzie na pierwszej stronie.',
    wybor: { t: 'Winieta', l: [{ id: 'glos', n: 'Głos Jarzębina', op: 'Dziadkowa. Seniorzy i Rodzice ufają jej bardziej: zaufanie +9.' }, { id: 'goniec', n: 'Goniec Wieczorny', op: 'Szybka. W ostatniej zmianie każdy pisze o 1 pole więcej, Zmianowi i Młodzi: zaufanie +6.' }, { id: 'zwierciadlo', n: 'Zwierciadło', op: 'Dokładna. Sprawdzanie trafniejsze o 5 punktów, Urzędnicy i Kupcy: zaufanie +8.' }] },
    rozdzialy: R(['Osiem stron', 'Zdobądź pierwszych czytelników'], ['Sprawdzone', 'Nie drukuj bzdur szybciej niż inni'], ['Pozew', 'Wydrukuj prawdę i nie zbankrutuj'], ['Ramówka', 'Uruchom telewizję'], ['Wybory', 'Przeżyj kampanię wyborczą'], ['Podróbka', 'Oddziel prawdziwe nagrania od fałszywych'], ['Fuzja', 'Kup rywala i jego redakcję'], ['Kto wybiera wiadomości', 'Zdecyduj, do kogo należy pierwsza strona']) });

  S('bank', { nazwa: 'Prywatny bank', ikona: '🏦', gatunek: 'wnioski kredytowe i bilans', kolor: '#4d9a6a', opis: 'Lombard po dziadku: trzy zegarki, jeden saksofon i zeszyt z nazwiskami. Dziadek mawiał, że pieniądze lubią ciszę, a dłużnicy pamięć.',
    rozdzialy: R(['Lombard', 'Oceń, komu pożyczyć'], ['Szyld', 'Zamień lombard w bank'], ['Fałszywe papiery', 'Wyłap oszustów przy okienku'], ['Długi rządów', 'Pożycz państwu i odzyskaj pieniądze'], ['Bańka', 'Wysiądź, zanim pęknie'], ['Kolejka przed drzwiami', 'Przetrwaj panikę'], ['Upadek olbrzyma', 'Przejrzyj cudze księgi i kup bank'], ['Zeszyt z nazwiskami', 'Zdecyduj, komu darować dług']) });

  S('sluzba', { nazwa: 'Tajna służba', ikona: '🕵️', gatunek: 'infiltracja i szyfry', kolor: '#39b7d6', opis: 'Kiosk z gazetami na rogu. Za kioskiem drzwi, za drzwiami schody, a na dole służba, która oficjalnie nie istnieje. Budżet też nie.',
    rozdzialy: R(['Kiosk z gazetami', 'Pierwsza akcja: jedna koperta'], ['Skrzynka kontaktowa', 'Złam szyfr i odbierz przesyłkę'], ['Ambasada', 'Wejdź i wyjdź bez śladu'], ['Kret', 'Znajdź zdrajcę po jego depeszach'], ['Nocny pociąg', 'Akcja w ruchu'], ['Podwójna gra', 'Nakarm wroga fałszywką'], ['Dom Wachlarza', 'Rozbij obcy wywiad'], ['Cień', 'Wyprowadź wszystkich do domu']) });

  S('armia', { nazwa: 'Prywatna armia', ikona: '🪖', gatunek: 'bitwy na heksach', kolor: '#8a9a5b', opis: 'Czworo weteranów, dwa samochody i ogłoszenie w gazecie: „Ochronimy wszystko”. Pierwszy telefon zadzwonił po godzinie.',
    rozdzialy: R(['Nad pralnią', 'Eskorta konwoju'], ['Studnia', 'Utrzymaj wzgórze'], ['Dwa pasy startowe', 'Ewakuuj ludzi z lotniska'], ['Dobre imię', 'Wybierz, dla kogo walczysz'], ['Zemsta Legionu', 'Przetrwaj zasadzkę'], ['Most', 'Zdobądź przeprawę'], ['Miasto nocą', 'Uwolnij zakładników'], ['Ostatnia umowa', 'Walka o firmę']) });

  S('rewolucja', { nazwa: 'Rewolucja', ikona: '✊', gatunek: 'konspiracja, ulica i parlament', kolor: '#e03c31', opis: 'Dravonią rządzi Regent, który od trzydziestu lat czeka, aż dorośnie król. Króla nie ma. Ty masz powielacz, dwie ryzy papieru i piwnicę.',
    rozdzialy: R(['Powielacz', 'Zbuduj pierwszą siatkę'], ['Siatka', 'Rośnij szybciej, niż was łapią'], ['Syrena', 'Zatrzymaj hutę'], ['Noc pałek', 'Ocal siatkę przed obławą'], ['Marsz na Karnow', 'Doprowadź tłum pod pałac'], ['Plac', 'Utrzymaj plac do rana'], ['Pierwsza zima', 'Rządź krajem, w którym brakuje chleba'], ['Zdanie pierwsze', 'Uchwal konstytucję']) });

  S('bron', { nazwa: 'Handlarz bronią', ikona: '💼', gatunek: 'targowanie się i ładownia', kolor: '#b08d57', opis: 'Wujek zostawił ci stary statek, garnitur i zasadę: nigdy nie pytaj, po co. Drugą zasadę: odejdź, zanim zaczniesz pytać.',
    rozdzialy: R(['Statek wujka', 'Spłać pierwszy rejs'], ['Wizytówki', 'Naucz się targować'], ['Podwójne dno', 'Przejdź kontrolę celną'], ['Dwie strony', 'Obie armie chcą kupić to samo'], ['Embargo', 'Dopłyń tam, gdzie nie wolno'], ['Czwarta część artykułu', 'Reporterka zna nazwę statku'], ['Król targów', 'Pokonaj barona'], ['Druga zasada', 'Odejdź']) });

  S('pogromca', { nazwa: 'Pogromca karteli', ikona: '🛡️', gatunek: 'obserwacja i proces', kolor: '#5b7fd1', opis: 'Costa Verana, druga strona ulicy. Dostajesz biurko bez nogi, sześć osób na liście i trzy kartele w aktach. Akta są puste.',
    rozdzialy: R(['Biurko bez nogi', 'Rozpisz pierwszą dobę obserwacji'], ['Krawiec', 'Ustal, kto komu melduje'], ['Pierwszy proces', 'Przekonaj ławę przysięgłych'], ['Świadek', 'Dowieź świadka żywego'], ['Czyste ręce', 'Ktoś w wydziale bierze'], ['Wyrok trzech rodzin', 'Pracuj, gdy polują na ciebie'], ['Sala numer trzy', 'Osądź szefa'], ['Ostatni na liście', 'Zamknij sprawę']) });
})(typeof window !== 'undefined' ? window : globalThis);
