# Archiwum – plan

Nowa część Terra Historica: strona `archiwum/index.html` z dwiema zakładkami – „Teczki” (opowiedziane historie wybranych wydarzeń i organizacji) i „Wydarzenia” (posortowana lista znaczników ze wszystkich lat).

Ostatnia aktualizacja: 26.12.2026

| Etap | Co | Stan |
|---|---|---|
| 0 | Ten plan | zrobione |
| 1 | Spis wydarzeń (skrypt i pliki danych) | zrobione |
| 2 | Zakładka „Wszystkie wydarzenia” | zrobione 25.12.2026, czeka na ocenę użytkownika |
| 3 | Przejście z listy do konkretnego znacznika na mapie: nowy parametr adresu w `wspolne/silnik.js`, oparty na istniejącej funkcji `przejdzDoObiektu` | zrobione 25.12.2026, czeka na ocenę użytkownika |
| 4 | Wzór teczki: Nazino 1933 | zrobione 25.12.2026, użytkownik przyjął wzór |
| 5 | Druga teczka: Smiersz, wzór dla organizacji | zrobione 25.12.2026, użytkownik przyjął |
| 6 | Mapa → teczka: warstwa „Teczki”, wyróżniony znacznik i przycisk „Otwórz teczkę” | zrobione 25.12.2026, użytkownik przyjął |
| 7 | Strona główna: szósta karta, „Tego dnia w historii”, losowa teczka | odłożone na później (decyzja użytkownika) |
| 8 | Mini-kronika o Nazino w studiu, podpięta do teczki | do zrobienia |
| 9 | 18 kolejnych teczek (razem 20) i zasada „każdy fakt w co najmniej 3 źródłach” | zrobione 25.12.2026, czeka na ocenę |
| 10 | Teczka 21: Cuszima 1905 | zrobione 26.12.2026, czeka na ocenę |
| 11 | Rozbudowa 18 krótkich teczek do 8–10 minut | zrobione 28.12.2026 (dokończone w etapie 13) |
| 15 | Karty postaci: wzór „Józef Piłsudski” | zrobione 28.12.2026, bez commita, użytkownik przyjął układ i poprosił o rozwinięcie |

## Zasady

- Wszystko nowe w `archiwum/`; istniejące pliki tylko czytać (wyjątek: silnik mapy w etapie 3). Commity i push robi użytkownik.
- Teksty z plików lat 1:1, bez poprawek i uzupełnień. Zauważone błędy wypisać użytkownikowi.
- Czysty HTML/CSS/JS, bez frameworków i nowych paczek, ścieżki względne (Live Server i GitHub Pages).
- Każda teczka ma mniej niż 10 minut czytania, najlepiej około 9 (decyzja użytkownika z 27.12.2026). Minuty to liczba słów podzielona przez 165, czyli od około 1250 do 1650 słów.

## Etap 1: spis wydarzeń

Po każdej zmianie w plikach lat: `node archiwum/narzedzia/spis-wydarzen.js` (`--sucho` – bez zapisu, `--polaczone` – lista połączonych wydarzeń).

- `dane/wydarzenia.json` – spis bez opisów; układ pól jest zapisany w pliku (`pola`, `polaMiejsca`), a tematy, symbole i państwa to numery ze słowników na początku pliku.
- `dane/opisy/<dekada>.json` (np. `1940.json`) – opisy według `id` znacznika, podzielone na dekady i wczytywane osobno; 18 znaczników z września 1939 ma tam `[opis, uwagi, źródła]`.
- Łączenie: ten sam rok, ten sam tekst `data` i ta sama nazwa bez końcówki po ostatnim „ – ”. Wygląd (symbol, główny temat, rozmiar) z największego znacznika. Gdy znaczniki nie mają końcówek z miejscem (8 wydarzeń z 1945 r.), nazwę miejsca daje `mapa-historyczna/zrodla/miejsca.json`.
- Kolejność w roku: „trwa od wcześniej” (początek przed rokiem pliku) → miesiące po dniach, na końcu miesiąca „bez dokładnego dnia” → „w ciągu roku”. Liczy się pierwsza data z tekstu; dopiski w nawiasach są pomijane.

Stan 25.12.2026, wieczór (po dołączeniu punktów ze wszystkich trzech serii kronik): 11238 znaczników → 10443 wydarzenia.

Stan 25.12.2026, przy tworzeniu spisu: 8710 znaczników → 7834 wydarzenia. Zapowiadane 8414 znaczników nie obejmowało lat 2001–2005 (297 znaczników dodanych 24.12.2026), a jeden znacznik z 1976 r. (`deklaracja-niepodleglosci-bantustanu-transkei-1976`) został wtedy usunięty – niepodległość Transkei ma nadal znacznik `transkei-1976`.

## Etap 2: strona

- `index.html`, `archiwum.css`, `js/dane.js` (wczytanie, wyszukiwanie), `js/lista.js` (lista i pasek lat), `js/karta.js` (karta wydarzenia), `js/strona.js` (filtry, zakładki, adres).
- Adres: `?q=`, `?temat=represje,polityka`, `?panstwo=Polska`, `?rok=1953`, `?w=<id znacznika>` (otwarta karta), `?zakladka=teczki`. Etapy 4 i 6 mogą używać `?w=` do linkowania do wydarzenia.
- Wyszukiwanie: wszystkie słowa muszą wystąpić; liczy się początek słowa („lodz” → „Łódź”, nie „młodzież”), a skróty do 3 liter tylko jako całe słowo („CIA”); w nazwie, miejscu i państwie wystarcza początek, gdy takiego całego słowa nigdzie nie ma.
- Na ekranie istnieją tylko lata w pobliżu widoku (wiersze powstają i znikają przy przewijaniu).

## Etap 3: z listy do znacznika

- Adres mapy: `mapa-historyczna/index.html?rok=<rok>&widok=<lat>,<lng>,6&obiekt=<id znacznika>` (rok jest konieczny). Funkcja `pokazObiektZAdresu` w `wspolne/silnik.js`, wygląd pierścienia w `wspolne/styl.css` (`.obiekt-z-adresu`).
- Komputer: otwiera się opis, znacznik ma złoty pierścień i leży nad innymi. Telefon: sam znacznik z pierścieniem, bo okno opisu zasłania tam całą mapę.
- Znacznik widać też przy wyłączonej kategorii, włączonym zestawie i filtrze państwa; ustawienia użytkownika się nie zmieniają. Pierścień znika po otwarciu innego znacznika.
- Kopie sprzed zmiany: `wspolne/_kopie/2026-12-25-przed-linkiem-do-znacznika/`.

## Etap 4: teczka

Decyzje użytkownika: ok. 8 minut czytania z krokami do przewijania; ton rzeczowy; drastyczne szczegóły wprost za źródłami, z krótkim ostrzeżeniem na początku; wolne zdjęcia, a te, które nie pokazują samego wydarzenia, wyraźnie podpisane. Minimum 3 niezależne źródła, bez Wikipedii.

- Adres: `?teczka=<id>`. Wyświetla ją `js/teczka.js`, wygląd w `teczka.css`.
- Nowa teczka to:
  1. `dane/teczki/<id>.json` – treść (wzór: `nazino-1933.json`). Przypis w tekście to `{2}`, czyli numer źródła z listy `zrodla`. Plansze map opisuje `przebieg.plansze`, a każdy krok wskazuje swoją planszę i trasę.
  2. Wpis w `dane/teczki/spis.json`.
  3. Zdjęcia w `teczki/<id>/`.
  4. Punkt w `dane/teczki/mapa.json` (id `teczka-<id>`), żeby teczka była na mapie historycznej.
  5. `node archiwum/narzedzia/mapki-teczek.js <id>` – rysuje mapki. Uruchomić też po każdej zmianie punktów, tras lub obszaru.
- Spis wydarzeń wczytuje się dopiero po wejściu w „Wszystkie wydarzenia”, więc teczki otwierają się szybko.
- Strona pamięta miejsce czytania do zamknięcia karty przeglądarki.

Do pamiętania przy Nazino:
- Książki N. Wertha nie czytano – teczka korzysta z dwóch recenzji i tak jest podpisana.
- Cytaty z rosyjskiego są tłumaczone na potrzeby teczki.
- Częste „4–5 tysięcy zmarłych na wyspie” nie wynika z dokumentów; teczka wyjaśnia to w części „Co wiemy na pewno, a co jest sporne”.

## Etap 5: teczka organizacji

Wzór: `dane/teczki/smiersz.json`. Decyzje użytkownika: cała historia z polskim rozdziałem; na mapie tylko Moskwa (1943–1946); obława augustowska krótko, bo dostanie własną teczkę.

- Plansza z polem `schemat` pokazuje, kto komu podlegał (lista od góry do dołu: `nazwa`, `opis`, `cel`).
- Krok może mieć `punkty` – nazwy miejsc, które mają się podświetlić na mapce.
- Na telefonie przed liczbą w tabeli stoi nagłówek ostatniej kolumny.

Do pamiętania przy Smierszu:
- Liczby aresztowanych (627 636 i 699 741) obejmują cały kontrwywiad wojskowy od 1941 r., nie sam Smiersz.
- Z książki V. Birsteina przeczytano tylko rozdział 16; źródła 5 i 6 to wersja FSB. Tak są podpisane.
- Na Wikimedia Commons dwa zdjęcia z Gib nie pokazują pomnika ofiar obławy (sprawdzone). Nie używać ich w teczce o obławie.

## Etap 6: teczki na mapie

- `dane/teczki/mapa.json` – warstwa „Teczki” (menu Warstwy, grupa „Archiwum”) i jej punkty. Punkt widać od roku `rok` do `rokDo`. Warstwa jest włączona od początku, ale kto ją wyłączy, ten ma ją wyłączoną.
- `mapa-historyczna/index.html`: `warstwyObiektow` przyjmuje teraz listę plików, a `teczki` to adres Archiwum. Symbol `teczka` jest w `wspolne/symbole.js`.
- Przybliżenie, od którego widać wszystkie punkty: 4 zamiast 5 na trzech mapach (`obiektyOdZoomu`, na dwóch także `punktyWarstwOdZoomu`). Użytkownik zostawia gęste punkty, ale ich wielkość ma być taka jak wcześniej: nie zmniejszać przy oddaleniu (zmierzone: bez zmian).
- Kopie sprzed zmian: `wspolne/_kopie/2026-12-25-przed-warstwa-teczek/`.

## Etap 9: 20 teczek i dowody

- Nowe teczki: operacja polska NKWD, Jednostka 731, „Struma”, Mincemeat, Akcja „Góral”, nalot na Bari, Most III, Cap Arcona, zamek Itter, obława augustowska, Stasi, Castle Bravo, Majak, Nowoczerkask, Vajont, My Lai, operacja Kondor, Able Archer. Mają ok. 3–4 min czytania.
- Zasada użytkownika: zwykły fakt ma co najmniej 3 niezależne źródła, bez Wikipedii. Zdanie z mniejszą liczbą źródeł musi mówić, kto tak twierdzi albo z jakiego dokumentu to pochodzi.
- Dowody: `weryfikacja/<id>.json` (fakt, numer źródła, krótki cytat). Numery są takie same jak w liście źródeł teczki. Dla Nazina i Smiersza plik obejmuje zdania zmienione przy uzupełnianiu źródeł.
- Uzupełnianie źródeł (25.12.2026, na prośbę użytkownika): zdań z mniej niż 3 niezależnymi źródłami było 181, zostało 115 z 752. Reszta to wiersze tabel „kto ile podaje”, podpisy cytatów, opinie i wspomnienia konkretnych osób oraz szczegóły znane z jednego dokumentu. Nazino ma teraz 18 źródeł, Smiersz 48.
- Poprawione przy okazji: chemioterapia (pierwszego chorego leczono w Yale w sierpniu 1942, ponad rok przed Bari), różne daty rozbicia oddziału „Groma” (12 albo 15 lipca), dwie liczby aresztowanych przez kontrwywiad wojskowy (627 636 i 594 tys.).
- Nazino: nowsze opracowania często korzystają z tych samych dokumentów z 1933 r., więc nie są w pełni niezależne. Teczka mówi o tym w części „Źródła”.
- `narzedzia/mapki-teczek.js` sam powiększa obszar mapki, gdy podpis miasta nie mieści się w ramce (`dopasujObszar`).

## Etap 10: Cuszima 1905

- Punktem wyjścia był film z YouTube wskazany przez użytkownika. Filmu nie liczono jako źródła; jego nieścisłości (Port Artur, Władywostok, ucieczka Enkwista, kolej, węgiel) opisuje część „Sporne albo niepewne”.
- Główne źródła to brytyjska historia oficjalna z 1920 r. (ta sama, z której korzysta kronika I wojny), listy inżyniera Politowskiego i relacja Siemionowa.
- Teczkę porównano z książką J. W. Dyskanta „Cuszima 1905”. Po drodze miała 7, potem 17 minut; na prośbę użytkownika skrócono ją do 10 (14 kroków, 53 źródła).
- Dyskant (źródła 35 i 36) liczy się jako jedno źródło. Zdania oparte tylko na nim mówią o tym wprost. Numery stron są w `weryfikacja/cuszima-1905.json`.
- Różnice między Dyskantem a brytyjską historią oficjalną: ocaleni z „Aleksandra III” (0 albo 4), wpływ przeładowania węglem, liczba zabitych i jeńców. Teczka podaje obie wersje albo zapisuje różnicę w dowodach.
- `teczki/cuszima-1905/mapa-sachalin.svg` nie jest używana w teczce, ale korzysta z niej pełne opracowanie. Nie usuwać.
- `js/teczka.js`: źródło z pustym polem `link` (książka drukowana) nie pokazuje już odnośnika „Otwórz źródło”.
- Rysunek `kreska-nad-t.svg` to własny schemat, użyty jako plansza z polem `obraz`.
- Pisownia nazwisk (Rożestwienski, Niebogatow) jest taka jak w kronice I wojny.

## Etap 11: rozbudowa krótkich teczek

- Zrobione 26.12.2026: operacja polska NKWD (12 kroków, 21 źródeł), obława augustowska (12 kroków, 19 źródeł), Most III (13 kroków, 20 źródeł), „Struma” (13 kroków, 21 źródeł), Mincemeat (12 kroków, 18 źródeł), Akcja „Góral” (12 kroków, 16 źródeł). Każda ma około 8 minut.
- Pozostałe 12 dokończono w etapie 13.
- Stare zdania i ich dowody zostały. Dopisek „(streszczenie)” w pliku `weryfikacja` oznacza, że to nie jest dosłowny cytat, tylko krótko oddana treść źródła.
- Nowe plansze: `mapa-syberia.svg` (operacja polska), `mapa-europa.svg` (Most III) oraz listy „Droga do wyroku”, „Rachunek z meldunku” i „Pięć planowanych mostów”.
- Most III: usunięto zdanie, że na Londyn spadło prawie 3 tysiące V-2. Podawało je jedno źródło, a „Encyklopedia broni” liczy ponad 4 tysiące odpalonych rakiet na wszystkie cele.
- Położenie syberyjskiego Białegostoku na mapce jest przybliżone.
- „Struma”, Mincemeat i zamek Itter: wstęp do źródeł podawał złe numery, bo po dodaniu nowych źródeł lista się przesunęła. Poprawione.
- Mincemeat korzysta teraz z książki J. Naziębły „Sycylia 1943”. Numery stron są w pliku `weryfikacja`.
- Akcja „Góral” ma nową listę „Trzy trasy konwoju”, a mapka Mincemeat dodatkowy punkt: Kadyks.

## Etap 12: nowe funkcje i pełne opracowania (27.12.2026)

Zrobione, bez commita, czeka na ocenę użytkownika:

- Lista wydarzeń: „Tego dnia w historii”, losowe wydarzenie, zakres lat, sortowanie, wyniki na mapce. Karta: powiązane wydarzenia, link do teczki, gwiazdka.
- Zakładki: Teczki, Wydarzenia, Oś czasu, Osoby, Moja półka (gwiazdki i notatki, zapis tylko w przeglądarce).
- Teczki: dwa rzędy zakładek (Wszystkie / Teczki / Pełne opracowania; czas: <10, 10–25, 25–40, 40–60, >60 min), filtry, postęp czytania, „Czytaj dalej”, quiz z 5 pytań (`dane/quizy.json`), druk, przypis do skopiowania.
- `dane/osoby.json` tworzy `node archiwum/narzedzia/spis-osob.js`. Uruchamiać po każdej zmianie w teczkach i opracowaniach.
- Tło mapek w wynikach tworzy `narzedzia/tlo-mapy.js`.

Pełne opracowania:

- Mają je dostać wszystkie 21 tematów. Długość zależy od tematu (od około 25 do ponad 60 minut), bez sztucznego wydłużania.
- Źródła: ważne fakty (daty, liczby, sprawy sporne) mają trzy, szczegóły tła jedno dobre. Bez Wikipedii.
- Tekst leży w `dane/opracowania/<id>.json`, a `id` jest takie jak w teczce. Budowę opisuje początek pliku `js/opracowanie.js`. Obrazy i mapki bierze z folderu teczki.
- Opracowanie pojawia się na stronie po dopisaniu go do listy `opracowania` w `dane/teczki/spis.json`. Wtedy na końcu teczki pokazuje się też przycisk.
- Dowody: `weryfikacja/opracowanie-<id>.json`. Cytaty sprawdzać automatycznie z pobranym tekstem źródła, nie z notatek.
- Wzór: Cuszima 1905 (21 rozdziałów, 53 minuty). Wzór przyjęty 27.12.2026, pozostałe 20 powstaną po rozbudowie teczek (etap 13).

## Etap 13: nowy układ i teczki na około 9 minut (27.12.2026)

Decyzje użytkownika z 27.12.2026: teczki po cztery w rzędzie jak filmy na YouTube (obraz na górze, tekst pod nim), ludzie w tym samym układzie, wydarzenia pokazywane tylko z wybranej dekady, spis treści i tekst opracowania przy lewej krawędzi i szerzej. Najpierw wszystkie teczki na około 9 minut, potem pozostałe 20 opracowań.

- Wydarzenia: zakładka zaczyna się od kafelków dekad. Po kliknięciu widać tylko jedną dekadę albo jeden rok (`?dekada=1940`, `?rok=1943`), na dole jest przejście do sąsiednich. Wyniki filtrów do 150 wydarzeń pokazują się od razu wszystkie (`MALO` w `js/lista.js`).
- Ludzie: siatka po cztery osoby, zdjęcie, imię i nazwisko, krótki opis. Pełny opis otwiera się w oknie na środku ekranu. W druku pełny opis jest od razu.
- Zdjęcia osób: pliki w `osoby/`, spis w `dane/zdjecia-osob.json`. Klucz to imię i nazwisko dokładnie jak w teczce. Tylko wolne licencje i pewna tożsamość, inaczej zostaje szara sylwetka.
- Długość: teczka ma mniej niż 10 minut, najlepiej około 9 (słowa podzielone przez 165). Liczy to `node archiwum/narzedzia/sprawdz-teczke.js`. Z `--minuty` zapisuje minuty w teczkach i w `spis.json`, z `--zrodla=<folder>` porównuje cytaty z zapisanymi tekstami źródeł.

Stan 28.12.2026, bez commita, czeka na ocenę użytkownika:

- Wszystkie 21 teczek ma od 8,5 do 9,5 minuty i mieści się w zakładce „<10 min”. Dwanaście krótkich napisano od nowa (11–13 kroków, 14–46 źródeł), Cuszimę, Smiersz, Nazino i Cap Arconę skrócono.
- Dowody dwunastu nowych tekstów są w `weryfikacja/<id>.json`, a cytaty porównano skryptem z zapisanymi tekstami źródeł. Nie dało się pobrać: Fanpage (19) w Vajont i NPR (3) w Mỹ Lai; zdania z nimi mają też inne źródła.
- Portrety ma około 45 osób. Reszta to sylwetki, bo nie znaleziono wolnego i pewnego zdjęcia.
- Układ i teksty przyjęte 28.12.2026 („dalej”).

## Etap 14: pozostałe pełne opracowania (od 28.12.2026)

- 20 opracowań według wzoru „Cuszima 1905”, w kolejności ze strony, po pięć naraz. Bez commita.
- Kontrola: `node archiwum/narzedzia/sprawdz-opracowanie.js [id] [--minuty] [--zrodla=<folder>]` (długość, przypisy, powtórzenia, obrazy, dowody w każdym rozdziale, cytaty).
- Lista źródeł zaczyna się od listy z teczki (te same numery), nowe są na końcu.
- Opracowanie może mieć własne mapki w polu `mapki`; rysuje je `mapki-teczek.js <id>`.
- Po każdym opracowaniu: wpis w `spis.json` („opracowania”), portrety do `dane/zdjecia-osob.json`, `spis-osob.js`, sprawdzenie na stronie.

Stan:

- Na stronie: operacja polska NKWD (56 min), „Struma” (47 min), Smiersz (51 min), Jednostka 731 (52 min), Nazino (43 min), Mincemeat (47 min), Akcja „Góral” (41 min), nalot na Bari (47 min), Most III (47 min), zamek Itter (45 min), „Cap Arcona” (48 min), obława augustowska (51 min), Stasi (58 min), Castle Bravo (58 min), Majak (49 min), Nowoczerkask (51 min), My Lai (49 min), Vajont (46 min), operacja „Kondor” (53 min), Able Archer (52 min).
- Gotowe 28.12.2026: wszystkie 21 opracowań (razem z „Cuszimą”, około 17 godzin czytania). Czeka na ocenę użytkownika.
- Do decyzji: zdjęcie KGB `demonstranci.jpg` w opracowaniu o Nowoczerkasku ma słabo uzasadnioną wolną licencję.
- `sprawdz-opracowanie.js` zgłasza błędy tylko przy „Cuszimie”: jej dowody zapisano przed powstaniem skryptu, bez podziału na rozdziały.

## Etap 15: karty postaci (od 28.12.2026)

Decyzje użytkownika: archiwum ma mieć 200 postaci z lat 1900–2026. Pierwsza to Piłsudski. Układ przyjęty 28.12.2026, zdania mają być rozwinięte, a nie skrótowe.

- Adres: `?postac=<id>`. Treść: `dane/postacie/<id>.json` (wzór: `pilsudski.json`), wyświetla ją `js/postac.js` przez czytnik z `js/teczka.js`, wygląd w `postac.css`.
- Budowa: metryczka, życie w okresach, „Dlaczego?” (decyzje: powód, cel, skutek, mniej znany szczegół), daty, zasługi i zarzuty, sprawy sporne, ludzie, wydarzenia z mapy, źródła. Długość jak teczka: mniej niż 10 minut, najlepiej około 9.
- Źródła jak w teczkach: 3 niezależne, bez Wikipedii, a przy mniejszej liczbie tekst mówi, kto to podaje. Oceny i tezy zapisywać jako czyjeś zdanie, razem z argumentem drugiej strony.
- Dowody: `weryfikacja/postac-<id>.json`. Przy każdym źródle jest `stan`: otwarte, tylko fragment albo z opisu na mapie.
- Nowa karta to jeden plik: szkic `narzedzia/szkice-postaci/<id>.json` (wzór: `pilsudski.json`), w którym przypis jest kluczem źródła, np. `{gal}`. Potem `node archiwum/narzedzia/zloz-postac.js <id>`: numeruje przypisy, tworzy `dane/postacie/<id>.json` i `weryfikacja/postac-<id>.json`, uruchamia `sprawdz-postac.js` i `spis-osob.js`. Gotowej karty nie poprawiać ręcznie, tylko w szkicu.
- `zloz-postac.js --stan` pokazuje, kto ma już kartę, `--mapa <id>` wydarzenia z nazwiskiem, `--opis <id wydarzenia>` opis i źródła z mapy.
- Lista 200 osób: `narzedzia/szkice-postaci/_lista.json` (id, wątek, wyrażenie do szukania na mapie, tomy książek, pomysły na tematy). Karty robi projekt „Karty postaci” w Claude: 67 wątków po 3 osoby, najpierw wątki 1–7, potem ocena użytkownika.
- Pole `szukaj` to wyrażenie regularne; liczą się tylko wydarzenia z życia tej osoby (od 14. roku życia do roku po śmierci), a przy dużej liczbie karta pokazuje 120 najważniejszych. Pole `bilans` ma własne nagłówki, bo u zbrodniarzy nie pasuje „Zasługi i zarzuty”.
- Pod portretem na karcie jest link do zdjęcia i licencja.
- Zdjęcie: plik w `osoby/` i wpis w `dane/zdjecia-osob.json` z kluczem „Józef Piłsudski”. Na razie jest sylwetka.
- Na mapie brakuje: napadu w Bezdanach (1908), wyjazdu do Tokio (1904), Berezy Kartuskiej (1934) i konstytucji kwietniowej (1935). Mapa podaje 18 aresztowanych posłów w 1930 roku, PAP 19 osób.
