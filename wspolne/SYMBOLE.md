# Symbole znaczników – instrukcja

Znacznik może zamiast kółka wyglądać jak symbol z map historycznych: skrzyżowane miecze, kotwica, czaszka, zwój traktatu itd. To **nadal ten sam znacznik** – ta sama nazwa, opis, okno, dymek, lata, zestawy i rozsuwanie. Zmienia się tylko wygląd.

Wygląd znacznika opisują trzy pola:

| Pole | Co robi | Przykład |
|---|---|---|
| `symbol` | klucz symbolu z [listy niżej](#3-lista-symboli); brak pola = zwykłe kółko | `"symbol": "bitwa"` |
| `kolor` | kolor symbolu (albo kółka), zawsze `#rrggbb` | `"kolor": "#ff5252"` |
| `rozmiar` | mnożnik wielkości od 0.5 do 4; brak pola = 1 (edytor daje 0.75 / 1 / 1.35 / 1.75) | `"rozmiar": 1.35` |

Wygląd zmienisz na dwa sposoby: **w edytorze** (szybko, z podglądem, ale gotowe znaczniki z plików zmieniają się tylko w Twojej przeglądarce) albo **w pliku danych** (na stałe, u wszystkich). Najwygodniej łączyć oba: dobrać wygląd w edytorze, a potem przepisać go do pliku – edytor podaje gotowy tekst do wklejenia.

---

## 1. Zmiana w edytorze (w przeglądarce)

### Istniejący znacznik

1. Otwórz mapę i kliknij **✎ Edytor** → zakładka **📍 Znaczniki** → **Edytuj znacznik**.
2. Kliknij znacznik na mapie. Po prawej otworzy się jego okno z sekcją **„Wygląd znacznika”**:
   - kliknij symbol (pierwszy przycisk, kropka, to zwykłe kółko); po najechaniu myszą widać nazwę symbolu i jego klucz,
   - wybierz **Kolor** i **Wielkość**.
3. Zmiana jest widoczna od razu. **Ctrl+Z** cofa, **Ctrl+Y** ponawia.

Sekcja „Wygląd znacznika” pojawia się w oknie każdego znacznika, gdy edytor jest otwarty (narzędzie „Edytuj znacznik” tylko pilnuje, żeby kliknięcie w mapę nie robiło nic innego).

**Własny znacznik** (dodany przez Ciebie) zapamiętuje wygląd w sobie – tak jak nazwę i opis.

**Gotowy znacznik z pliku** (np. z kalendarium 1944) zmienia wygląd **tylko w tej przeglądarce**. W oknie pojawi się wtedy ramka:

> Na stałe (u wszystkich): w pliku `mapa-historyczna/dane/obiekty/1944.json` znajdź obiekt `"id": "oblezenie-leningradu-1944"` i dopisz w nim (pole, które już jest, popraw):
> ```
> "symbol": "oblezenie",
> ```

- **⧉ Kopiuj tekst do pliku** kopiuje te linie do schowka – wklejasz je w pliku według [punktu 2](#2-zmiana-na-stałe-w-pliku-danych-ręcznie).
- **↺ Wygląd z pliku** usuwa zmianę z przeglądarki (znacznik wraca do wyglądu z pliku).

### Nowy znacznik z symbolem

1. **✎ Edytor** → **📍 Znaczniki**.
2. W polu **„Symbol nowego znacznika”** kliknij symbol – od razu włączy się narzędzie **Dodaj znacznik**.
3. Wybierz **Wielkość nowego znacznika** i kolor (paleta / pole koloru wyżej).
4. Kliknij mapę i podaj nazwę oraz opis.

Wybrany symbol zostaje zapamiętany dla kolejnych znaczników. Aby wrócić do zwykłych kółek, kliknij pierwszy przycisk (kropkę).

### Przeniesienie zmian na inny komputer

- **⬇ Eksportuj dane** → zaznacz **🔣 Wygląd gotowych znaczników** (oraz **📍 Znaczniki**, jeśli chcesz zabrać własne znaczniki). Plik wczytasz gdzie indziej przyciskiem **⬆ Importuj dane**.
- **🗑 Wyczyść dane…** → **🔣 Wygląd gotowych znaczników** usuwa wszystkie zmiany wyglądu gotowych znaczników naraz.

---

## 2. Zmiana na stałe w pliku danych (ręcznie)

Znaczniki mapy historycznej są w plikach `mapa-historyczna/dane/obiekty/<rok>.json` (np. `1944.json`). Każdy znacznik to jeden obiekt z `"typ": "znacznik"`.

### Krok po kroku

1. Otwórz plik roku w VS Code (np. `mapa-historyczna/dane/obiekty/1944.json`).
2. **Ctrl+F** i wpisz nazwę znacznika albo jego `id` (edytor pokazuje `id` w ramce „Na stałe…”).
3. W znalezionym obiekcie zejdź do linii `"kolor": …` i **pod nią** dopisz `"symbol": "…",` (opcjonalnie także `"rozmiar": …,`).
4. Zapisz plik (**Ctrl+S**).
5. Sprawdź plik walidatorem:
   ```
   node mapa-historyczna/narzedzia/sprawdz.js 1944
   ```
   Literówkę w kluczu symbolu albo zły rozmiar zgłosi jako BŁĄD.
6. Odśwież mapę z pominięciem pamięci podręcznej: **Ctrl+F5**.

### Przykład

Przed:

```json
  "lat": 59.94,
  "lng": 30.31,
  "kolor": "#ff5252",
  "opis": "Wydarzenie rozpoczęte w 1941 r. …",
```

Po (symbol oblężenia, trochę większy):

```json
  "lat": 59.94,
  "lng": 30.31,
  "kolor": "#ff5252",
  "symbol": "oblezenie",
  "rozmiar": 1.35,
  "opis": "Wydarzenie rozpoczęte w 1941 r. …",
```

### Na co uważać

- **Przecinki**: każda linia w obiekcie kończy się przecinkiem, oprócz ostatniej przed `}`. Dopisując w środku obiektu (pod `"kolor"`), zawsze kończ linię przecinkiem.
- **Cudzysłowy** proste `"…"`, nie typograficzne „…”.
- **Klucz symbolu** dokładnie jak w liście: małe litery, bez polskich znaków, z myślnikami (`bitwa-morska`, nie `Bitwa morska`).
- **Rozmiar** to liczba bez cudzysłowu i z kropką: `1.35`, nie `"1,35"`.
- **Powrót do kółka**: usuń linię `"symbol": …` (i ewentualnie `"rozmiar": …`).
- **Ponowny import roku** (`import-znacznikow.js`, `import-ruchow.js`) zastępuje obiekty nowymi wersjami, ale `symbol` i `rozmiar` przechodzą na nową wersję obiektu o tym samym `id` (skrypt pisze „Zachowano ręcznie ustawiony wygląd…”). **Kolor** jest przy imporcie liczony od nowa – z kategorii albo z pola koloru w plikach źródłowych (5. pole w `zrodla/<rok>/znaczniki.txt`, pole „strona” linii `zn` w `ruchy.txt`) – więc kolor, który ma przetrwać ponowny import, wpisuj właśnie tam.
- Słowo „symbol” w 5. polu `znaczniki.txt` (patrz `narzedzia/ZASADY.md`) oznacza **nazwę koloru** (`opor`, `zbrodnie`…), nie symbol znacznika.

### Inne mapy

- Własne znaczniki na każdej mapie (główna, szczegółowa, gospodarcza…) zmieniasz w edytorze tak samo jak wyżej.
- Stałe punkty mapy z pliku `dane.json` (opcja `dane` w `index.html` mapy, np. `mapa-glowna/dane.json`) też przyjmują pola `symbol`, `kolor` i `rozmiar`:
  ```json
  [{ "nazwa": "Grunwald", "opis": "Bitwa 1410", "lat": 53.49, "lng": 20.12, "symbol": "bitwa", "kolor": "#ff5252" }]
  ```

---

## 3. Lista symboli

Wartość z kolumny **Klucz** wpisujesz w polu `"symbol"`. W edytorze te same symbole są pogrupowane tak jak tutaj.

### Działania zbrojne

| Klucz | Nazwa | Rysunek |
|---|---|---|
| `bitwa` | Bitwa | skrzyżowane miecze |
| `oblezenie` | Oblężenie | twierdza w przerywanym pierścieniu oblegających |
| `okrazenie` | Okrążenie / kocioł | strzałki zbiegające się do okrążonych wojsk |
| `twierdza` | Twierdza / zamek | umocnienia, twierdza, zamek |
| `bitwa-morska` | Bitwa morska / okręt | okręt wojenny na falach |
| `zatopienie` | Zatopienie okrętu | tonący okręt |
| `lotnictwo` | Lotnictwo / bitwa powietrzna | samolot |
| `nalot` | Nalot / bombardowanie | spadająca bomba lotnicza |
| `wybuch` | Wybuch / eksplozja | gwiazda wybuchu z jasnym środkiem |
| `desant` | Desant spadochronowy | spadochron |
| `kotwica` | Port / desant morski | kotwica: port, baza floty, lądowanie z morza |
| `atom` | Broń jądrowa | znak promieniowania: wybuch atomowy, próba jądrowa |
| `partyzanci` | Partyzantka / ruch oporu | drzewo (las) – działania partyzanckie |
| `kapitulacja` | Kapitulacja | biała flaga (maszt w kolorze znacznika) |
| `czolg` | Czołg / wojska pancerne | czołg z lufą |
| `dzialo` | Artyleria | działo na kole |
| `helm` | Piechota / żołnierz | hełm stalowy |
| `lodz-podwodna` | Okręt podwodny | U-Boot z peryskopem |
| `lotniskowiec` | Lotniskowiec | okręt z płaskim pokładem i samolotem |
| `rakieta` | Rakieta / pocisk | rakieta V-2: broń rakietowa, wyrzutnia |
| `mina` | Mina morska / zapora | mina z rogami |
| `most` | Most / przeprawa | most łukowy: walka o most, forsowanie rzeki |
| `tarcza` | Obrona / umocnienia | tarcza: obrona, linia obronna |
| `ciezarowka` | Konwój / zaopatrzenie | ciężarówka: konwój, logistyka, transport wojsk |
| `szpital` | Szpital / pomoc medyczna | krzyż równoramienny: szpital, lazaret, ewakuacja rannych |
| `radio` | Radio / radar / łączność | maszt z falami: radar, rozgłośnia, łączność, wywiad radiowy |
| `barykada` | Obrona miasta / barykada | worki z piaskiem: obrona miasta (Lwów, Warszawa), barykada, linia obrony |
| `bunkier` | Bunkier / schron | bunkier z otworem strzelniczym: fortyfikacje, schron, linia umocnień |
| `smiglowiec` | Śmigłowiec | śmigłowiec z wirnikiem: desant powietrzny, ewakuacja, zakłady śmigłowców |
| `okop` | Okopy | linia okopów z przedpiersiem: okopy, linia frontu, wojna pozycyjna |
| `karabin` | Broń / walki piechoty | karabin: walki piechoty, uzbrojenie, zbrojenia |
| `granat` | Granat / walka wręcz | granat: walki uliczne, atak z bliska, sabotaż |
| `but` | Marsz / okupacja | but żołnierski: marsz wojsk, wkroczenie, okupacja terenu |
| `namiot` | Obozowisko / sztab polowy | namiot: obóz wojskowy, obozowisko, sztab polowy, obóz uchodźców |
| `choragiew` | Sztandar / jednostka | chorągiew: sztandar, oddział, formowanie jednostek, armia |
| `lornetka` | Rozpoznanie / obserwacja | lornetka: rozpoznanie, obserwacja, zwiad |
| `plan` | Plan operacji / mapa | rozłożona mapa: plan operacji, plan wojny, naczelne dowództwo |
| `medal` | Odznaczenie / order | medal na wstążce: odznaczenie, order, nagroda |
| `ruiny` | Zniszczenie miasta | zburzone budynki: ruiny, zniszczenie miasta, skutki bombardowania |
| `zestrzelenie` | Zestrzelenie samolotu | spadający samolot: zestrzelenie, katastrofa lotnicza |
| `inwazja` | Inwazja / atak na kraj | szeroki front strzałek przekraczających granicę: napaść na państwo, inwazja, agresja zbrojna (np. Niemiec lub ZSRR na Polskę) |
| `agresja` | Agresja / uderzenie w państwo | biała strzała przebijająca tarczę: agresja, napaść, złamanie obrony |
| `ofensywa` | Ofensywa / natarcie | potrójna strzałka: ofensywa, natarcie, przełamanie frontu (np. ofensywa w Saarze) |
| `konspiracja` | Konspiracja / podziemie | postać w kapeluszu i podniesionym kołnierzu: konspiracja, podziemie, tajna organizacja (np. powstanie Służby Zwycięstwu Polski) |
| `pomoc` | Pomoc / dostawy | skrzynia z zaopatrzeniem: pomoc materiałowa, dostawy broni, Lend-Lease |
| `odwrot` | Odwrót / ewakuacja | strzałka zawracająca: odwrót, wycofanie wojsk, ewakuacja (np. Dunkierka) |
| `dynamit` | Sabotaż / dywersja | laski dynamitu z lontem: sabotaż, dywersja, wysadzenie, akcja minerska |
| `wieniec` | Zwycięstwo / triumf | wieniec laurowy z gwiazdą: zwycięstwo, triumf, parada zwycięstwa |
| `blokada` | Blokada morska / gospodarcza | okręt zatrzymany przed zaporą: blokada morska, blokada gospodarcza, odcięcie szlaków dostaw |
| `bohater` | Bohater / czyn bohaterski | postać w pelerynie z gwiazdą: bohaterski czyn, poświęcenie, bohater narodowy |
| `pobor` | Pobór / powołanie do wojska | karta powołania z hełmem: pobór wojskowy, powołanie rezerwistów, rejestracja poborowych |
| `komandos` | Operacja specjalna / komandosi | sztylet ze skrzydłami: operacja specjalna, rajd komandosów, desant dywersyjny, tajna misja |
| `jednostki` | Jednostki w gotowości / garnizon | oddział ze znakiem piechoty i flagą: przygotowane jednostki, garnizon, wojska na pozycjach (np. Brytyjczycy na Krecie) |
| `zdobycie` | Zdobycie celu | strzała w tarczy celu: zdobycie miasta, obiektu lub zasobów, osiągnięcie celu operacji, zdobycz |
| `okupacja` | Okupacja | obszar zakreskowany jak na mapach sztabowych: okupacja terytorium, strefa okupacyjna, administracja wojskowa |
| `trzesienie` | Trzęsienie ziemi | pęknięty grunt i przechylony budynek: trzęsienie ziemi, tektoniczna klęska żywiołowa |

### Polityka i dyplomacja

| Klucz | Nazwa | Rysunek |
|---|---|---|
| `stolica` | Stolica | gwiazda w kole |
| `miasto` | Miasto | pierścień z kropką |
| `miasto-panorama` | Miasto (panorama) | panorama bloków z oknami: miasto, ośrodek miejski, aglomeracja |
| `stolica-panorama` | Stolica (miasto z koroną) | panorama bloków z koroną nad nimi: stolica państwa, miasto stołeczne |
| `korona` | Monarchia / koronacja | korona |
| `rzad` | Rząd / konferencja | gmach z kolumnami: rząd, parlament, konferencja, organizacja |
| `traktat` | Traktat / układ | zwój: traktat pokojowy, układ, deklaracja |
| `flaga` | Flaga / proklamacja | proklamacja, powstanie państwa, zajęcie miasta |
| `zamach` | Zamach / zabójstwo | celownik |
| `powstanie` | Powstanie / rewolucja | płomień: powstanie, rewolucja, zamieszki, pożar |
| `galazka` | Pokój / zawieszenie broni | gałązka oliwna: pokój, rozejm, zawieszenie broni |
| `mikrofon` | Przemówienie / audycja | mikrofon: przemówienie, orędzie, audycja radiowa |
| `pioro` | Podpisanie / deklaracja | stalówka pióra: podpisanie dokumentu, deklaracja, ultimatum |
| `waga` | Sąd / proces | waga: sąd, trybunał, proces, kara |
| `urna` | Wybory / plebiscyt | urna wyborcza: wybory, referendum, plebiscyt |
| `zegar` | Ultimatum / termin | zegar: ultimatum, godzina zero, termin |
| `oko` | Wywiad / szpiegostwo | oko: wywiad, rozpoznanie, obserwacja |
| `telegram` | Nota / depesza | koperta: nota dyplomatyczna, depesza, telegram, list |
| `klodka` | Tajemnica / szyfr | kłódka: tajna operacja, szyfr, zamknięcie granic |
| `rozmowy` | Rozmowy / negocjacje | dwa dymki: rozmowy, spotkanie przywódców, negocjacje (np. Beck – Hitler) |
| `pakt` | Sojusz / pakt | dwa spięte koła: sojusz, pakt, układ o współpracy |
| `zakaz` | Zakaz | przekreślone koło: zakaz, embargo, wykluczenie, delegalizacja |
| `megafon` | Nakaz / obwieszczenie | megafon: nakaz, rozkaz, obwieszczenie, propaganda, wezwanie |
| `odrzucenie` | Odrzucenie żądań | krzyżyk w kole: odrzucenie żądań, odmowa, weto, sprzeciw |
| `wykluczenie` | Wykluczenie / wystąpienie | wyjście przez drzwi: wykluczenie z organizacji (np. ZSRR z Ligi Narodów), wystąpienie, zerwanie stosunków |
| `uchodzstwo` | Uchodźstwo / rząd na uchodźstwie | walizka: uchodźstwo, emigracja, rząd na uchodźstwie, ewakuacja władz |
| `wkroczenie` | Wkroczenie / zajęcie terenu | strzałka przekraczająca granicę: wkroczenie wojsk, zajęcie kraju (np. Czech i Moraw), aneksja |
| `szlaban` | Blokada / zamknięcie granicy | szlaban: blokada, zamknięcie granicy, kontrola przejścia |
| `alarm` | Alarm / mobilizacja | dzwon: alarm, mobilizacja, wypowiedzenie wojny, ogłoszenie stanu wyjątkowego |
| `granica` | Granica / słup graniczny | słup graniczny: granica, spór graniczny, incydent graniczny |
| `podzial` | Podział terytorium | rozłamana tarcza: podział państwa, rozbiór, strefy wpływów, linia demarkacyjna |
| `telefon` | Rozmowa telefoniczna / łączność | słuchawka: rozmowa telefoniczna, gorąca linia, połączenie, wiadomość |
| `gazeta` | Prasa / komunikat | gazeta: prasa, komunikat prasowy, propaganda, ogłoszenie |
| `tlum` | Wiec / manifestacja / strajk | tłum: wiec, manifestacja, strajk, protest, zgromadzenie |
| `moneta` | Finanse / reparacje | moneta: finanse, pożyczka, reparacje, waluta, pomoc finansowa |
| `teczka` | Teczka | teczka z dokumentami: punkty warstwy „Teczki” z Archiwum |
| `glob` | Organizacja międzynarodowa | globus: Liga Narodów, ONZ, polityka światowa, konferencja międzynarodowa |
| `rozkaz` | Dekret / rozkaz / ustawa | dokument z pieczęcią: dekret, rozkaz, ustawa, nakaz, decyzja władz |
| `zerwanie` | Zerwanie umowy / wypowiedzenie | kartka przerwana na pół: zerwanie traktatu, wypowiedzenie paktu lub deklaracji (np. przez Hitlera) |
| `uscisk` | Porozumienie / uścisk dłoni | uścisk dłoni: zawarcie porozumienia, paktu lub sojuszu między stronami (nie dokument, tylko dogadanie się) |
| `sojusz` | Sojusz wojskowy | dwie połączone tarcze: sojusz wojskowy, gwarancje, wzajemna obrona, wspólny front |
| `trojpakt` | Pakt trzech stron | trzy splecione koła: pakt trójstronny, trójprzymierze, koalicja trzech państw |
| `stol` | Konferencja / okrągły stół | okrągły stół z uczestnikami: konferencja wielostronna (Jałta, Poczdam, Teheran), obrady, rokowania |
| `dwie-flagi` | Dwie flagi / stosunki dwustronne | flagi dwóch państw: umowa dwustronna, wizyta państwowa, nawiązanie stosunków, uznanie rządu |
| `klucz` | Przekazanie / klucze do miasta | klucz: przekazanie władzy lub miasta, kluczowy punkt, otwarcie przejścia |
| `wymiana` | Wymiana / umowa handlowa | dwie przeciwne strzałki: wymiana jeńców lub ludności, umowa handlowa, dwustronne dostawy |
| `ucieczka` | Ucieczka | biegnąca postać z liniami ruchu: ucieczka (władcy, rządu, więźniów, ludności), zbiegostwo |
| `zmiana-rzadu` | Zmiana w rządzie | postać w pętli wymiany: zastąpienie ministra lub premiera, dymisja i nowy gabinet, zmiana na stanowisku |
| `zajecie-bez-walk` | Zajęcie bez walki | flaga na terytorium w przerywanym obrysie i gałązka oliwna: zajęcie terytorium przez wojsko bez walk, wkroczenie bez oporu |
| `pomysl` | Pomysł / koncepcja | żarówka: pomysł, koncepcja, inicjatywa, projekt jeszcze niezrealizowany |
| `cios-w-plecy` | Cios w plecy / zdrada | sztylet wbity w plecy: cios w plecy, zdrada sojusznika, nagła napaść na dotychczasowego partnera |
| `abdykacja` | Abdykacja / zmiana władcy | pęknięta korona: abdykacja, śmierć lub obalenie władcy, przejęcie władzy przez nowy rząd |
| `panstwo-satelickie` | Państwo satelickie / zależne | mały krążek na orbicie dużego: państwo satelickie, marionetkowe, protektorat, państwo zależne od mocarstwa |

### Zbrodnie i represje

| Klucz | Nazwa | Rysunek |
|---|---|---|
| `masakra` | Zbrodnia / masakra | czaszka |
| `oboz` | Obóz | wieża strażnicza i drut kolczasty: obóz koncentracyjny, jeniecki, internowania |
| `wiezienie` | Więzienie / getto | kraty |
| `cmentarz` | Miejsce pamięci / grób | krzyż: cmentarz, grób, miejsce pamięci |
| `swieca` | Pamięć / ofiary | świeca: pamięć o ofiarach, żałoba |
| `lancuch` | Niewola / praca przymusowa | łańcuch: niewola, praca przymusowa, zsyłka |
| `szubienica` | Egzekucja | szubienica: egzekucje, wyroki śmierci |
| `trumna` | Śmierć przywódcy / pogrzeb | trumna: śmierć przywódcy, pogrzeb, żałoba narodowa |
| `komora-gazowa` | Komora gazowa / zagłada | budynek z kominem i hermetycznymi drzwiami: komora gazowa, obóz zagłady, masowa zagłada |

### Gospodarka i zasoby

Symbole warstwy **Gospodarka** (menu **Warstwy**): złoża i kopalnie, zakłady zbrojeniowe i przemysłowe, elektrownie, cieśniny i kanały. Można ich używać też w zwykłych znacznikach.

| Klucz | Nazwa | Rysunek |
|---|---|---|
| `szyb-naftowy` | Szyb naftowy / pole naftowe | wieża wiertnicza: złoża i wydobycie ropy naftowej, pole naftowe |
| `gaz` | Gaz ziemny | płomień: złoża i wydobycie gazu ziemnego, gazownia |
| `wegiel` | Węgiel / zagłębie węglowe | wagonik pełen bryłek węgla: kopalnie i złoża węgla, zagłębie węglowe |
| `ruda` | Rudy metali | bryła rudy z ziarnami metalu: złoża rud żelaza, miedzi, boksytu, niklu, cyny i innych metali |
| `diament` | Diamenty / kamienie szlachetne | oszlifowany diament: złoża diamentów i kamieni szlachetnych |
| `uran` | Uran / surowce promieniotwórcze | beczka ze znakiem promieniowania: złoża i kopalnie uranu |
| `fabryka-czolgow` | Fabryka czołgów i pojazdów | hala fabryczna z czołgiem: zakłady produkujące czołgi, działa samobieżne, pojazdy wojskowe |
| `fabryka-samolotow` | Fabryka samolotów | hangar z samolotem: wytwórnie samolotów i silników lotniczych |
| `stocznia` | Stocznia okrętowa | dźwig nad kadłubem statku: stocznie budujące okręty wojenne i statki |
| `amunicja` | Fabryka broni i amunicji | trzy pociski: zakłady zbrojeniowe, arsenały, produkcja broni strzeleckiej, dział i amunicji |
| `elektrownia-cieplna` | Elektrownia cieplna (węgiel, gaz, ropa) | budynek z kominami i błyskawicą: elektrownia węglowa, gazowa lub olejowa, elektrociepłownia |
| `elektrownia-wodna` | Elektrownia wodna / zapora | zapora z wodą i błyskawicą: hydroelektrownia, zapora wodna |
| `elektrownia-jadrowa` | Elektrownia jądrowa | chłodnia kominowa z parą i kopuła reaktora: elektrownia atomowa |
| `ciesnina` | Cieśnina strategiczna | wąskie przejście między lądami ze strzałką żeglugi: cieśnina, wąskie gardło szlaków morskich |
| `kanal` | Kanał żeglugowy | prosty kanał między brzegami ze śluzą: kanał morski lub śródlądowy (Sueski, Panamski, Kiloński…) |
| `huta` | Huta / kombinat metalurgiczny | kadź wylewająca stal do formy z iskrami: huty stali, żelaza i aluminium, kombinaty metalurgiczne |
| `fabryka-samochodow` | Fabryka samochodów i maszyn | hala fabryczna z samochodem: fabryki samochodów, ciągników, maszyn i urządzeń |
| `zaklady-chemiczne` | Zakłady chemiczne / rafineria | dwie kolumny z rurami i kolba: zakłady chemiczne, azotowe, syntezy paliw, rafinerie |
| `elektrownia-wiatrowa` | Elektrownia wiatrowa | turbina wiatrowa z trzema łopatami: farma wiatrowa na lądzie lub na morzu |
| `elektrownia-sloneczna` | Elektrownia słoneczna | słońce nad panelem fotowoltaicznym: elektrownia słoneczna (fotowoltaiczna lub termiczna) |
| `magazyn` | Magazyn / skład surowców | hala magazynowa z bramą i skrzyniami: magazyny, składy surowców i towarów, zapasy strategiczne |
| `warsztat` | Warsztat / mały zakład | koło zębate: warsztat, manufaktura, mały zakład przemysłowy, rzemiosło |
| `kobalt` | Kobalt / metale akumulatorowe | ogniwo z błyskawicą: złoża i kopalnie kobaltu, litu i niklu, czyli metali do stopów i akumulatorów |
| `metale-rzadkie` | Metale ziem rzadkich | trzy kryształy na skale: złoża metali ziem rzadkich i innych rzadkich pierwiastków |
| `firma-zagraniczna` | Firma zagraniczna / kapitał obcy | fabryka pod globusem: inwestycja zagraniczna, filia obcego koncernu, kapitał zagraniczny, koncesja |

### Ludy i kultura

| Klucz | Nazwa | Rysunek |
|---|---|---|
| `dom-dlugi` | Dom długi / lud | długi dom na palach z rzędem drzwi: dom długi, wspólnota, rdzenny lud, osada tradycyjna |
| `maska` | Maska / taniec obrzędowy | maska z rogami i zębami: taniec w maskach, teatr obrzędowy, hudoq |
| `tkanina` | Tkactwo / tkanina | tkanina we wzór rombów z frędzlami: ośrodek tkacki, ikat, pua kumbu |
| `rzezba` | Rzeźba / słup obrzędowy | rzeźbiony słup z twarzą i skrzydłami: rzeźba, totem, słup nagrobny |
| `malowidlo` | Malowidło / sztuka naskalna | odcisk dłoni: malowidła naskalne i ścienne |
| `jaskinia` | Jaskinia / stanowisko archeologiczne | skała z wejściem do jaskini: jaskinia, prehistoria, wykopaliska |
| `lutnia` | Muzyka tradycyjna | lutnia sape: muzyka, instrumenty, pieśni |
| `tatuaz` | Tatuaż / ozdoby ciała | rozeta ze spiralą (bunga terung): tatuaż, ozdoby ciała |
| `obrzed` | Obrzęd / święto | misa ofiarna z ogniem: rytuał, święto, miejsce kultu |
| `lodz` | Łódź tradycyjna | długa łódź z wiosłami: podróże rzeczne i morskie, regaty, kajak, kanu |
| `tipi` | Namiot / obozowisko koczowników | namiot z żerdzi: koczownicy, tipi, jurta, obozowisko |
| `ryz` | Uprawa ryżu / pole | tarasy z kiełkującym ryżem: rolnictwo tradycyjne, pola, żniwa |
| `muzeum` | Muzeum / skansen | waza pod daszkiem: muzeum, zbiory sztuki, skansen |
| `megalit` | Megalit / kamień rzeźbiony | głaz z rytem spirali: megality, kamienne kręgi, ryty naskalne |

### Inne

| Klucz | Nazwa | Rysunek |
|---|---|---|
| `katastrofa` | Katastrofa / klęska | trójkąt ostrzegawczy: katastrofa, klęska żywiołowa, epidemia |
| `nauka` | Nauka / odkrycie | kolba laboratoryjna |
| `kultura` | Kultura / oświata | otwarta książka |
| `przemysl` | Przemysł / gospodarka | fabryka z kominem |
| `gwiazda` | Ważne wydarzenie | gwiazda |
| `pociag` | Kolej / transport | lokomotywa: transporty kolejowe, kolej, transport |
| `ropa` | Ropa / surowce | kropla ropy: ropa naftowa, surowce, paliwo |
| `zboze` | Rolnictwo / głód | kłos zboża: rolnictwo, żniwa, zboże, głód |
| `gory` | Góry / przełęcz | szczyty: walki w górach, przełęcz, Alpy, Kaukaz |
| `platek` | Zima / mróz | płatek śniegu: zima, mróz, kampania zimowa |
| `puchar` | Sport / igrzyska | puchar: igrzyska olimpijskie, zawody, nagroda |
| `statek` | Statek handlowy / konwój morski | frachtowiec z kontenerami: handel morski, konwoje, transport morski |
| `kopalnia` | Kopalnia / węgiel | skrzyżowane kilofy: kopalnia, węgiel, górnictwo, praca w kopalni |
| `energia` | Energia / elektrownia | błyskawica: energia, elektrownia, sieć elektryczna, zapora wodna |
| `burza` | Burza / pogoda | chmura z błyskawicą: burza, załamanie pogody, nawałnica |
| `kamera` | Film / kronika filmowa | kamera filmowa: film, kronika filmowa, propaganda filmowa |
| `zloto` | Złoto / rezerwy | sztaby złota: rezerwy złota, skarb państwa, wywóz złota |
| `kompas` | Wyprawa / kierunek | kompas: wyprawa, wyznaczenie kierunku, nawigacja, rozpoznanie |
| `lotnisko` | Lotnisko / pas startowy | pas startowy: lotnisko, baza lotnicza |
| `wulkan` | Wulkan / erupcja | wybuch wulkanu: erupcja, klęska żywiołowa |
| `kielek` | Utworzenie / początek | kiełek: utworzenie organizacji, urzędu lub władz, początek, zawiązanie |
| `pytajnik` | Pytanie / niewiadoma | pytajnik: niewiadoma, niejasne okoliczności, wydarzenie sporne lub niepotwierdzone, nierozstrzygnięty los |
| `wtopa` | Wpadka / fiasko / pudło | strzała wbita obok tarczy: wpadka, wtopa, fiasko, nieudana operacja, chybiony cel, błąd dowodzenia |

---

## 4. Zmiana wyglądu samego symbolu (w kodzie)

Wszystkie symbole są w jednym pliku: **`wspolne/symbole.js`**. Zmiana w nim działa od razu na wszystkich mapach i we wszystkich znacznikach z tym symbolem (po **Ctrl+F5**).

### Budowa jednego symbolu

```js
'bitwa': {
  nazwa: 'Bitwa', grupa: 'wojsko', opis: 'skrzyżowane miecze',
  rysunek: `
    <path d="M7.5 18.7 L20.06 6.13 L20.8 3.2 L17.87 3.94 L5.3 16.5 Z"/>
    <path class="l" d="M3.3 15.3 L8.7 20.7"/>
    <circle cx="2.7" cy="21.3" r="1.5"/>`
},
```

- `'bitwa'` – **klucz**, czyli to, co wpisujesz w danych (`"symbol": "bitwa"`).
- `nazwa`, `opis` – teksty w edytorze (podpowiedź po najechaniu na przycisk).
- `grupa` – w której grupie edytora jest symbol: `wojsko`, `polityka`, `represje`, `inne` (nowe grupy dopisuje się w liście `grupy` na górze pliku).
- `rysunek` – kod SVG narysowany na **siatce 24 × 24**: `x` rośnie w prawo (0–24), `y` w dół (0–24). Punkt **(12, 12)** to środek symbolu – dokładnie miejsce znacznika na mapie.

### Kolory elementów rysunku (klasy)

| Zapis w elemencie | Wygląd |
|---|---|
| bez `class` | wypełnienie w **kolorze znacznika** |
| `class="l"` | **linia** w kolorze znacznika (grubość 2) |
| `class="l1"` | **cienka linia** w kolorze znacznika (grubość 1,3) |
| `class="c"` | **ciemny** detal (np. oczodoły czaszki, okna, brama) |
| `class="b"` | **zawsze jasny** detal (np. biała flaga kapitulacji, środek wybuchu) |

Ciemny obrys wokół całego symbolu (żeby był czytelny na każdym tle) dorysowuje się sam – nie trzeba go rysować.

### Przykłady drobnych zmian

- **Cieńsza linia**: zamień `class="l"` na `class="l1"` (np. pierścień w `stolica`).
- **Powiększenie rysunku bez przeliczania liczb** – owiń całą zawartość `rysunek` w:
  ```html
  <g transform="translate(12 12) scale(1.15) translate(-12 -12)"> … </g>
  ```
  (1.15 = 15% większy, liczony od środka; 0.9 = mniejszy).
- **Obrót**: `<g transform="rotate(45 12 12)"> … </g>` (45 stopni wokół środka).
- **Przesunięcie**: `<g transform="translate(0 -1.5)"> … </g>` (1,5 jednostki w górę).
- **Linia przerywana**: dopisz w elemencie z `class="l"` atrybut `stroke-dasharray="3 2"` (kreska 3, przerwa 2 – tak jest zrobione `oblezenie`).
- **Stały kolor jednego elementu**: zamiast klasy dodaj `style="fill:#ffffff"` (dla linii: `style="stroke:#ffffff"`).
- **Otwór w kształcie** (np. pierścień): w jednej ścieżce narysuj kształt zewnętrzny i wewnętrzny, a w elemencie dodaj `fill-rule="evenodd"`.

### Nowy symbol

1. W `wspolne/symbole.js` skopiuj cały blok podobnego symbolu (od `'klucz': {` do `},`) i wklej go pod nim.
2. Zmień **klucz** (małe litery, bez polskich znaków, słowa łącz myślnikiem, np. `'lotniskowiec'`), `nazwa`, `opis`, `grupa`.
3. Wstaw własny `rysunek`.
4. Zapisz i odśwież mapę (**Ctrl+F5**). Symbol pojawi się w edytorze sam, a w danych używasz go przez `"symbol": "lotniskowiec"`. Walidator `sprawdz.js` też go od razu zna.

Skąd wziąć rysunek:

- **Narysuj sam** w Inkscape albo Figmie na płótnie 24 × 24 px, zapisz jako SVG i przenieś z pliku elementy `<path d="…"/>`, `<circle …/>`, `<rect …/>`. Usuń z nich atrybuty `fill="…"` i `stroke="…"` – kolor ma pochodzić ze znacznika.
- **Gotowe ikony konturowe** z wolnych zestawów, np. Tabler Icons (licencja MIT) albo Lucide (ISC), też mają siatkę 24 × 24 i linię grubości 2 – ich elementy wklejasz z `class="l"`. Ikony z innych źródeł bierz tylko wtedy, gdy licencja pozwala na takie użycie.

### Zmiana nazwy klucza albo usunięcie symbolu

Znaczniki, które w danych mają stary klucz, wrócą do kółka (przeglądarka napisze ostrzeżenie w konsoli, `sprawdz.js` zgłosi błąd). Najpierw popraw je w plikach danych: w VS Code **Ctrl+Shift+F** i szukaj `"symbol": "stary-klucz"`.

### Ustawienia wspólne dla wszystkich symboli

| Co | Gdzie |
|---|---|
| Wielkość wszystkich symboli (w pikselach przy `rozmiar` 1) | `wspolne/symbole.js` → `rozmiar: 24` na górze pliku |
| Kolor i grubość ciemnego obrysu | `wspolne/styl.css`, sekcja `SYMBOLE ZNACZNIKÓW` → `.sz-obrys` (`fill`, `stroke`, `stroke-width`) |
| Grubość linii `l` / `l1` | `wspolne/styl.css` → `.sz-rys .l`, `.sz-rys .l1` (`stroke-width`) |
| Kolor ciemnych (`c`) i jasnych (`b`) detali | `wspolne/styl.css` → `.sz-rys .c`, `.sz-rys .b` (`fill`) |
| Powiększenie po najechaniu myszą | `wspolne/styl.css` → `.symbol-znacznika.najechany svg` (`scale(1.2)`) |
| Wielkości do wyboru w edytorze | `wspolne/silnik.js` → `ROZMIARY_ZNACZNIKOW` |

---

## 5. Gdzie co jest

| Plik | Rola |
|---|---|
| `wspolne/symbole.js` | katalog symboli (rysunki, nazwy, grupy) – tu zmienia się wygląd symboli |
| `wspolne/styl.css` | obrys, kolory detali, przyciski wyboru symbolu |
| `wspolne/silnik.js` | rysowanie znaczników i edytor wyglądu (`wygladZnacznika`, `dodajZnacznik`, `blokWygladu`) – zwykle nie trzeba go ruszać |
| `mapa-historyczna/dane/obiekty/<rok>.json` | znaczniki z polami `symbol`, `kolor`, `rozmiar` |
| `mapa-historyczna/narzedzia/sprawdz.js` | sprawdza, czy `symbol` istnieje i `rozmiar` jest poprawny |
