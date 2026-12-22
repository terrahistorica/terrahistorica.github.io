# Studio Terra Historica

Lokalne studio w przeglądarce do pracy nad mapą historyczną. Łączy się z folderem `moja-mapa`
przez File System Access API (Chrome / Edge) i pracuje na prawdziwych plikach na dysku.

## Uruchomienie
1. VS Code → prawy przycisk na `studio/index.html` → **Open with Live Server**
   (adres `http://127.0.0.1:5500/studio/index.html`; zawsze ten sam – `localhost` to dla przeglądarki inna strona
   i nie pamięta folderu).
2. Pierwszy raz: **📁 Połącz z folderem projektu** → wybierz `moja-mapa` → zgódź się na dostęp.
3. Kolejne razy: **🔓 Wznów dostęp** (jedno kliknięcie) albo studio otworzy się od razu.

## Live Server
Live Server przeładowuje wszystkie otwarte strony po zmianie dowolnego pliku. W studiu jest to wyłączone
(`js/blokada-odswiezania.js`, musi być pierwszym skryptem w `index.html`), żeby zapis ze studia nie kasował
pracy. Mapy w innych kartach dalej odświeżają się same. Po zmianie kodu samego studia: **F5**.

## Wygląd i lewy panel (etap 9a)
- Kolory i czcionki jak na stronie głównej projektu: granat + złoto, tytuły Cormorant Garamond, tekst DM Sans
  (pliki czcionek z `strona-glowna/czcionki/`). Logo: `grafika/logo.png` (pełne) i `grafika/logo-znak.png` (sam znak TH,
  też ikona karty przeglądarki).
- **Lewy panel**: logo, nazwa połączonego folderu, zakładki „Praca”: **Pliki**, **Mapa lat**, **Notatki** (Alt+1…3)
  i „Narzędzia”: **Dane**, **Źródła**, **Quizy**, **Import i eksport**, **Zadania** (Alt+4…8, etap 9c).
  Liczniki: przy „Pliki” – ile kart ma niezapisane zmiany, przy „Notatki” – ile notatek „do zrobienia”,
  przy „Zadania” – ile zadań otwartych (czerwony, gdy któreś jest po terminie).
- „Mapy projektu”: otwierają w nowej karcie prawdziwe mapy (historyczna i gospodarcza – ten sam rok i widok co mapa w studiu)
  oraz stronę główną.
- Na dole: ⟳ odśwież pliki, 📁 zmień folder, « zwiń panel (same ikony; studio pamięta wybór).

## Zakładki Dane, Źródła, Quizy, Import i eksport, Zadania (etap 9c)
- **📊 Dane** (Alt+4) – tylko czyta. Wybierz rok: kafle z liczbami (obiekty, typy, opisy z dokumentu / własne),
  **kontrola danych** – te same reguły co `mapa-historyczna/narzedzia/sprawdz.js` (przepisane w `js/kontrola-danych.js`):
  **błędy** i **uwagi**, kliknięcie → plik roku otwiera się w „Pliki” dokładnie przy obiekcie. „licz obrysy obszarów”
  = jak `sprawdz.js --geometria` (wolniej). Tabela obiektów z filtrami (typ, kategoria, źródło, szukaj) i tabela kategorii.
  „📊 Przegląd wszystkich lat” – liczby, błędy i uwagi dla każdego roku (szybko: bez kodów państw i obrysów).
  Po zmianie reguł w `sprawdz.js` trzeba je przepisać też w `js/kontrola-danych.js`.
- **📚 Źródła** (Alt+5) – tylko czyta. „Pochodzenie obiektów”: obiekty roku pogrupowane wg pola `zrodloInformacji`
  (`dokument-<rok>` = opis 1:1 z kalendarium PDF, `dokument-ruchy-<rok>` = ruch z kalendarium, brak = własny opis)
  i obszary z `opisZDokumentu`. „Pliki źródłowe roku”: `mapa-historyczna/zrodla/<rok>/` z podglądem tekstu.
  „Dokumenty PDF”: wszystkie PDF-y w folderze projektu (te z rokiem albo zakresem lat w nazwie – na górze), podgląd w studiu.
  Własny PDF wystarczy wrzucić do dowolnego folderu projektu i kliknąć „🔄 Odśwież listę”.
- **❓ Quizy** (Alt+6) – pliki `studio/quizy/<nazwa>.json`. Pytanie = treść, 2–6 odpowiedzi (kółko = poprawna),
  wyjaśnienie. „🎲 Pytania z danych” tworzy pytania z wydarzeń roku („W którym roku…?”, „Którego państwa dotyczyło…?”,
  „Gdzie miało miejsce…?”) – warto je przejrzeć przed zapisem. „▶ Zagraj” – sprawdzenie quizu (losowa kolejność odpowiedzi).
  Zapis Ctrl+S, kopia poprzedniej wersji w `_kopie`.
- **⇅ Import i eksport** (Alt+7). Eksport (do folderu „Pobrane”, projekt się nie zmienia): **JSON** (obiekty jak w pliku),
  **CSV** (dla Excela), **GeoJSON** (punkty, trasy, obrysy obszarów – np. do QGIS), **PNG** (obraz mapy roku z flagami,
  obszarami, ruchami i wydarzeniami: cały świat, Europa, Azja, Bliski Wschód albo widok z Mapy w studiu), wszystkie notatki
  w jednym pliku Markdown. **Źródło**: „Obiekty mapy” (pliki mapy, wybrany rok) albo **„Tylko robocze ze studia”** –
  tylko obiekty z plików roboczych `studio/punkty/` i `studio/rysunki/`, których jeszcze nie przeniesiono na mapę:
  rok albo „Wszystkie lata”, typy obiektów i rodzaj zmian (✚ nowe – domyślnie, ✎ poprawki, 🗑 do usunięcia);
  w CSV dochodzi kolumna `studio`, obraz PNG – dla jednego roku.
  Import: tabela z Excela (.xlsx/.xls, biblioteka SheetJS z internetu), CSV albo GeoJSON →
  **robocze punkty** `studio/punkty/<rok>.json` (`"studio": "nowy"`) – jak punkt dodany na mapie: potem poprawiasz go na
  Mapie lat i „➡ Przenosisz na mapę”. Kolumny rozpoznaje sam (nazwa/name, lat/szerokość, lng/lon/długość, rok, data, opis,
  miejsce, kategoria, państwa, kolor) – można je zmienić. Liczby z przecinkiem („52,23”) są w porządku.
  Kategoria „automatycznie” = najczęstsza kategoria wydarzeń w roku punktu.
- **☑ Zadania** (Alt+8) – plik `studio/zadania.json`. Zadanie: tytuł, opis, termin, priorytet (🔴 🟡 🟢), status
  (do zrobienia / w toku / zrobione), rok i państwo (wtedy „🗺” pokazuje je na mapie). Grupy: po terminie, dziś,
  najbliższe 7 dni, później, bez terminu. Odhaczenie od razu zapisuje plik. Pod listą – notatki ze statusem „do zrobienia”.

## Edytor (etap 2)
- Kliknięcie pliku w drzewie otwiera go w karcie. Kropka ● na karcie = niezapisane zmiany.
- **Ctrl+S** zapisuje. Plik `.json` / `.geojson` z błędem nie zostanie zapisany – studio pokaże wiersz z błędem.
- Jeśli plik zmienił się na dysku od otwarcia (VS Code, skrypt), studio zapyta przed nadpisaniem.
  Karta bez zmian wczytuje nowszą wersję sama.
- Zachowywane są końce linii (LF/CRLF) i znak BOM pliku.
- Pliki z bardzo długą linią (np. `lata/*.geojson` – 6 MB w jednej linii) otwierają się domyślnie tylko do odczytu.
- Skróty: Ctrl+F szukaj, Ctrl+H zamień, Ctrl+G przejdź do wiersza, Ctrl+/ komentarz, środkowy przycisk myszy zamyka kartę.
- Biblioteka: CodeMirror 5.65.21 z jsDelivr (bez internetu studio tylko pokazuje pliki).

## Bezpieczny zapis (etap 4)
- **Podgląd zmian** przed każdym zapisem: czerwone „−” = jest teraz na dysku, zielone „+” = będzie po zapisie,
  zmieniony fragment podświetlony; długie linie (pliki lat) przycięte do okolicy zmiany.
  Wyłączenie: pole „Pokazuj ten podgląd przed każdym zapisem” (włączenie z powrotem w oknie „± Zmiany”).
- **Kopia zapasowa** obecnej wersji z dysku tuż przed nadpisaniem: `studio/_kopie/<ścieżka pliku>/<data_godzina>.<rozszerzenie>`,
  najwyżej 10 na plik (najstarsze są usuwane). Bez udanej kopii studio nie zapisuje.
  Identyczna treść = bez nowej kopii; zapis bez zmian względem dysku = nic się nie dzieje.
- `studio/_kopie/.gitignore` sprawia, że kopie nie trafiają do Gita (główny `.gitignore` bez zmian).
  Uwaga: folder leży w OneDrive, więc kopie też się synchronizują.
- **± Zmiany** – różnice edytor ↔ dysk w dowolnej chwili. **🕘 Kopie** – lista kopii, porównanie z edytorem,
  „Wczytaj tę kopię do edytora” (na dysku nic się nie zmienia, dopóki nie zapiszesz; Ctrl+Z cofa).
- Biblioteka: jsdiff 5.2.2 z unpkg.

## Mapa lat – prawdziwa mapa w studiu (etap 9d)
- Widok **🗺 Mapa lat** to **ta sama mapa co w przeglądarce, 1:1** – w ramce (`studio/mapa.html`) uruchamia się
  prawdziwy `index.html` wybranej mapy z jej silnikiem (`wspolne/silnik.js`, `atlas.js`, style). Wszystkie przyciski,
  oś lat, okno państwa, Warstwy, Obiekty, Zestawy, Potencjał, Legenda, przełącznik Historyczna | Gospodarcza |
  Geograficzna działają dokładnie jak na mapie. Mapa zajmuje całą szerokość (bez prawego panelu studia).
  Pliki mapy **nie są zmieniane** – studio tylko dokleja swoje rzeczy w ramce.
- Studio pamięta mapę, rok i widok (powrót do widoku albo odświeżenie strony = to samo miejsce).
- Mapa czyta pliki z Live Servera: po zmianie pliku mapy (w studiu albo w VS Code) studio przeładowuje ramkę
  przy zamknięciu Edytora (albo wystarczy przejść do innego roku / mapy).
- Różnice względem mapy w przeglądarce (tylko dodatki):
  - **✏️ Edytor** na dolnym pasku otwiera **edytor studia** (lewy panel, jak Warstwy) z zakładkami **📍 Punkty**
    i **✏️ Rysunki** – zamiast edytora z mapy. Gdy edytor jest otwarty, obiekty mapy danego rodzaju są
    zastąpione obiektami studia (z roboczymi zmianami); po zamknięciu mapa wraca do wyglądu 1:1.
    Na mapie gospodarczej i geograficznej jest tylko zakładka Rysunki (obszary).
  - **📒 Notatki** na dolnym pasku (licznik = notatki roku) rozwija nad przyciskiem półprzezroczyste okienko z
    notatkami bieżącego roku (o roku i o państwach), **+ Nowa notatka** i **Wszystkie notatki roku**.
    Kliknięcie notatki otwiera ją w zakładce Notatki.
  - Linki z mapy prowadzące poza studio (np. strona główna, „Menu”) otwierają się w nowej karcie.
- Skróty działają też, gdy kliknięta jest mapa: **Ctrl+S** zapisuje roboczo otwarty punkt / rysunek,
  **Alt+1…8** przełącza zakładki studia.

## Notatki (etap 5)
- Trzeci widok **📒 Notatki**. Lista po lewej, wybrana notatka po prawej.
- Notatka może być **ogólna**, o **roku**, o **państwie** albo o **państwie w danym roku** (pola „Rok” i „Państwo”
  w formularzu; puste = bez). Państwo: wpisz nazwę (podpowiedzi z mapy tego roku) albo kod gw.
- **Status**: brak / ☐ do zrobienia / ☑ zrobione. Pole wyboru na liście zmienia status i od razu zapisuje.
- **Etykiety**: po przecinku (np. `granice, źródła`); kliknięcie etykiety nad listą filtruje.
- **Szukanie**: w tytule, treści, etykietach, nazwie państwa i roku; polskie litery można pomijać („molotow”).
- Treść w **Markdown** (`**pogrubienie**`, `# nagłówek`, `- lista`, `- [ ] zadanie`, `[link](adres)`),
  zakładka **👁 Podgląd** pokazuje efekt. HTML w notatce jest czyszczony (DOMPurify) – skrypty się nie uruchomią.
- **Na mapie lat**: przycisk **📒 Notatki** na dolnym pasku – okienko z notatkami roku (patrz „Mapa lat”).
  W notatce przycisk **🗺 Pokaż na mapie** przechodzi do jej roku i państwa (otwiera okno państwa z mapy).
  Gdy mapa w tym roku nie rysuje państwa osobno (całe terytorium zajęte, np. Polska 1939–1945), studio tylko przybliża
  do jego granic i wyjaśnia to na pasku stanu – okna takiego państwa nie ma też na zwykłej mapie.
- **Pliki**: każda notatka to osobny plik `studio/notatki/<rok>-<tytuł>.md`. Na górze blok z danymi:
  ```
  ---
  tytul: Granica Polski we wrześniu
  rok: 1939
  panstwo: 290 (Poland)
  status: do zrobienia
  tagi: granice, źródła
  utworzono: 2026-12-21 14:03
  zmieniono: 2026-12-21 14:05
  ---
  Treść…
  ```
  Można je edytować też w VS Code (studio wczyta zmiany po powrocie do okna). Nazwa pliku nie zmienia się
  po zmianie tytułu. Zapis: **Ctrl+S** albo **💾 Zapisz**; przed nadpisaniem i przed usunięciem – kopia
  w `studio/_kopie/studio/notatki/…`. Notatki **trafiają do Gita** (w odróżnieniu od kopii).
- Biblioteki: marked 12.0.2 i DOMPurify 3.2.4 z unpkg.

## Punkty (etap 6)
- W widoku **🗺 Mapa lat**: **✏️ Edytor** na dolnym pasku → zakładka **📍 Punkty**: znaczniki roku z
  `mapa-historyczna/dane/obiekty/<rok>.json`, tymi samymi symbolami co na mapie (`wspolne/symbole.js`).
  Włącz/wyłącz, **szukaj** (nazwa, opis, data, miejsce, państwa), **kategorie** roku do odhaczania.
- Kliknięcie punktu: opis w panelu edytora (← wraca do listy). Kliknięcie w morze odznacza.
- **Zmiany są najpierw robocze** – w pliku `studio/punkty/<rok>.json`, plik mapy się nie zmienia:
  - **➕ Dodaj punkt** → kliknij miejsce na mapie (Esc anuluje) → formularz: nazwa, data, miejsce, kategoria
    (z listy w `obiekty.json`), państwa, opis, źródło, symbol, kolor, wielkość, położenie;
  - **✎ Popraw** (punkt z mapy) → kopia robocza z tym samym id;
  - **🗑 Usuń z mapy…** → oznaczenie do usunięcia;
  - punkt roboczy da się **przeciągać** myszą; zapis: **💾 Zapisz roboczo** albo **Ctrl+S**;
  - **↩** cofa zmianę roboczą (nowy punkt znika, poprawka/usunięcie wraca do wersji z mapy).
- Na mapie: punkt roboczy ma przerywaną obwódkę, punkt do usunięcia jest półprzezroczysty.
  Okienko pokazuje „Robocze w <rok>: N zmian” i lata z innymi roboczymi zmianami.
- **➡ Przenieś na mapę** (jeden punkt albo „wszystkie” z roku) – dopiero to zmienia plik mapy:
  podgląd zmian → kopia zapasowa w `studio/_kopie/mapa-historyczna/dane/obiekty/<rok>.json/` → zapis w tym samym
  formacie co plik (wcięcie 1 spacja), więc zmieniają się tylko wiersze przeniesionych punktów.
  Nowy punkt trafia za ostatni punkt tej samej kategorii; poprawka zachowuje kolejność pól i pola, których
  formularz nie pokazuje. Przeniesione wpisy znikają z pliku roboczego (pusty plik roboczy jest usuwany).
- Ograniczenia: rok punktu = rok na osi (punkt obowiązuje jeden rok, jak wszystkie znaczniki w plikach);
  nowych kategorii studio nie tworzy (trzeba je dopisać w `obiekty.json`). Ruchy, deportacje i obszary – etap 7.

## Rysunki (etap 7)
- W widoku **🗺 Mapa lat**: **✏️ Edytor** → zakładka **✏️ Rysunki**: ruchy wojsk, deportacje
  i obszary roku z `mapa-historyczna/dane/obiekty/<rok>.json` – wyglądają jak na mapie (wzór linii i grot z
  `wspolne/ruchy.js`, obszary liczone z granic państw jak w silniku mapy, wzory pasy/kropki). Warstwy do odhaczania
  i szukajka. Kliknięcie rysunku: opis „Ruch wojsk” / „Deportacja” / „Obszar” w panelu edytora; w obszarze nazwy
  państw pod spodem są klikalne (przejście do państwa).
- **Rysowanie**: **➕ Ruch wojsk**, **➕ Deportacja**, **➕ Obszar** → klikaj kolejne punkty na mapie (także na państwach),
  **Enter** albo **dwuklik** kończy, **Backspace** cofa ostatni punkt, **Esc** anuluje. Potem formularz.
- **Jak punkty – najpierw robocze** (`studio/rysunki/<rok>.json`), plik mapy bez zmian: **✎ Popraw**, **🗑 Usuń z mapy…**,
  **💾 Zapisz roboczo** / **Ctrl+S**, **↩** cofa, **➡ Przenieś na mapę** (podgląd zmian + kopia zapasowa, nowy rysunek
  trafia za ostatni rysunek tego samego typu i kategorii).
- **Punkty trasy** rysunku roboczego: białe kółka przeciąga się myszą, małe kółko w połowie odcinka dodaje punkt,
  **prawy klik** na kółku usuwa punkt. **⇄ Odwróć kierunek** przenosi grot na drugi koniec, **✏ Narysuj od nowa** zastępuje kształt.
- Formularz ruchu: nazwa, data, miejsce, strona, kategoria, państwa, opis, trasa (opis słowny), źródło, kolor,
  grubość, **rodzaj ruchu** (siatka z `wspolne/ruchy.js`). Deportacja: zamiast rodzaju – liczba osób.
  Obszar: nazwa, data, zależny od, status, kategoria, państwa, opis, źródło, kolor, wzór, drugi kolor, kontur, krycie.
  Pola z pliku, których formularz nie pokazuje (np. `opisZDokumentu`, `rodzajDzialan`), zostają bez zmian.
- **Obszar narysowany ręcznie** zapisuje się jako
  `"geo": { "gw": [kody państw pod kształtem], "przytnij": [[[szer, dł], …]] }` – mapa wycina z tych państw część
  leżącą w kształcie (tylko ląd, morze odpada). Dlatego **nie trzeba dopisywać kształtu do `obiekty.json`**.
  Państwa liczą się same po każdej zmianie kształtu; inne obszary (z kształtów pomocniczych, z granic innego roku)
  można zmienić w polu „Zaawansowane: pole geo (JSON)”.
- **Szkice robocze** (Szkic: linia · strzałka · obszar · napis) – przerywane, tylko w studiu: `studio/szkice/<rok>.json`,
  nigdy nie trafiają na mapę. Szkic linii/strzałki albo obszaru można **↪ zamienić** w nowy ruch wojsk / obszar
  (pierwsza linia notatki = nazwa, reszta = opis; szkic zostaje).
- Ograniczenia: rysunek obowiązuje w roku z osi (`rok` = `rokDo`); nowych kategorii studio nie tworzy;
  nowy obszar nie dostaje pól `rodzaj`/`wladcaGw`/`panstwoGw` (aneksja/okupacja z flagą) – można je dopisać w pliku.

## Kronika (etap 10a)
Animowana opowieść o wydarzeniach na prawdziwej mapie – jak w filmach dokumentalnych: kamera przelatuje do miejsc
(albo płynie w trakcie sceny), strzałki ruchów wojsk rysują się na oczach widza, znaczniki pojawiają się jako duże
animowane symbole, obszary pojawiają się płynnie, nad nimi wyskakują dymki z tekstem, plansze pokazują tytuły,
podsumowania i porównania sił dwóch państw.

- **Uruchomienie:** przycisk **Kronika** na dolnym pasku mapy (przed „Notatki”) → lista kronik z folderu
  `studio/kroniki/` → klik w kronikę. Plik z błędem jest na liście z opisem błędu (najedź na niego, żeby zobaczyć wszystkie).
- **Tryb kinowy:** w czasie kroniki znika cały interfejs mapy (nagłówek, oś lat, dolny pasek, panele, okna, przyciski
  przybliżania) i wszystkie obiekty spoza kroniki – zostają tylko państwa i to, co pokazuje kronika.
  Przycisk **⛶ Pełny ekran** na pasku kroniki chowa też lewy panel studia i pasek przeglądarki.
- **Pasek sterowania** (na dole): ⏮ poprzednia scena · ▶/⏸ · ⏭ następna · odcinki postępu (klik = skok do sceny) ·
  ⛶ pełny ekran · ✕ zakończ. W trakcie odtwarzania pasek chowa się sam po 2 s; wraca przy ruchu myszy, w pauzie i na końcu.
- **Pauza na żywo:** ruch myszką, klik, kółko myszy albo dotyk wstrzymują kronikę; po **5 s bez ruchu**
  kronika wraca sama (kamera wraca na swoje miejsce, gdy widz przesunął mapę). ⏸ zatrzymuje na stałe – do ▶.
- **Klawiatura w czasie kroniki** (także na ekranie końcowym): **←** poprzednia scena, **→** następna scena (kronika gra
  dalej, bez pauzy; na ekranie końcowym ← wraca do ostatniej sceny), **Spacja** = ▶/⏸, **Esc** zamyka kartę opisu.
  Wszystkie inne skróty – mapy (np. ←/→ zmiana roku, M przełącznik map, przesuwanie mapy strzałkami) i studia
  (Ctrl+S, Alt+1…8) – nie działają, dopóki kronika nie zostanie zamknięta ✕. Działa tak samo, gdy kursor jest w panelu
  studia. Klawisze przeglądarki (F5, Ctrl+Shift+R, F11, F12, Ctrl +/−) działają normalnie.
- **Klik w obiekt kroniki** (strzałkę, grot, punkt, obszar albo dymek) otwiera kartę z pełnym opisem z pliku mapy
  (nazwa, data, strona, państwa, opis, źródło). Kronika czeka, a wraca 5 s po zamknięciu karty.
  Klik w państwo w czasie kroniki nic nie otwiera (państwa są tylko tłem).
- Kronika z innej mapy (pole `"mapa"`) – ramka przełącza się na tę mapę i kronika startuje sama.
- Edytor studia zamyka się przed startem (kronika pokazuje mapę 1:1, bez roboczych zmian). ✕ przywraca wszystko.

### Edytor kroniki (etap 10b)
Kronikę układa się na mapie, bez pisania JSON: **Kronika** na dolnym pasku → **+ Nowa kronika** albo **✎** przy kronice
na liście. Panel edytora otwiera się po lewej stronie mapy (w miejscu Edytora studia – naraz jest otwarty jeden z nich).

- **Na górze:** tytuł, rok startowy, opis (tylko dla Ciebie); pod nimi liczba scen i przybliżony czas kroniki,
  „niezapisana” / „zapisana” i ewentualne błędy scenariusza.
- **💾 Zapisz** (albo **Ctrl+S**) – plik `studio/kroniki/<nazwa-z-tytułu>.json` (poprzednia wersja trafia do kopii
  zapasowych). **▶ Odtwórz** – cała kronika; ✕ na pasku kroniki wraca do edytora. **↶ Cofnij** (albo Ctrl+Z poza polem
  tekstowym) – cofa ostatnie zmiany. **{ } JSON** – plik w edytorze kodu studia. **🗑** – usuwa plik (z kopią zapasową).
- **Lista kroków:** numer sceny, ikona i krótki opis; klik w opis rozwija formularz kroku. Przy każdym kroku:
  **▶** odtwórz od tej sceny, **↑ ↓** kolejność, **⧉** powiel, **✕** usuń. Krok z zaznaczonym „Razem z poprzednią sceną”
  jest wcięty (↳) i dzieje się równocześnie z poprzednim.
- **Dodawanie** (po rozwiniętym kroku albo na końcu):
  - **Obiekt** – wyszukiwarka obiektów roku, który jest na mapie (nazwa, data; filtr rodzaju). Albo prościej:
    kliknij obiekt na mapie – w jego oknie jest przycisk **＋ Dodaj do kroniki**. Gdy obiekt jest z innego roku niż
    kronika w tym miejscu, edytor sam dodaje przed nim krok „Rok”.
  - **Kamera** – kamera w miejscu i przybliżeniu, które teraz widać (◎ na mapie można przeciągać;
    w formularzu „📷 Ustaw z obecnego widoku” i „🔍 Pokaż ten widok”).
  - **Przelot** – klikaj na mapie kolejne punkty trasy, **Enter** = gotowe, **Backspace** = cofnij punkt, **Esc** = anuluj.
    Punkty trasy (1, 2, 3…) można potem przeciągać.
  - **Napis** – kliknij miejsce na mapie, potem wpisz tytuł i tekst (💬 na mapie można przeciągać).
  - **Plansza**, **⚖ Porównanie** (patrz niżej), **Pauza**, **Wyczyść**, **Rok** (rok, który jest teraz na mapie).
- Formularz obiektu: tytuł, data („bez daty”), tekst dymku – puste pole = wartość z obiektu (szary podpowiedziany tekst
  to pierwsze zdania jego opisu), czas sceny, dymek tak/nie, ruch kamery (automatycznie / zawsze przelot / kamera stoi /
  jedzie za strzałką), przybliżenie („📷 z obecnego widoku”), czas przelotu, czas rysowania strzałki, krycie obszaru.
  Dla każdego kroku: „Razem z poprzednią sceną” i „Opóźnienie startu”.
- **Podział strzałki** (formularz ruchu wojsk z co najmniej 3 punktami trasy): zaznacz punkt, w którym kończy się jedna
  strzałka i zaczyna następna (numery punktów widać na mapie, punkt podziału jest złoty). Każda część dostaje własny
  tytuł, datę, tekst i czas dymka – np. „Natarcie na Kalinin”, potem „Natarcie na Klin”. Mapa się nie zmienia: podział
  jest tylko w kronice, a klik w dowolną część pokazuje opis całego obiektu.
- Gdy krok dzieje się w innym roku niż ten na mapie, formularz to mówi i ma link „Pokaż rok …”.
- Zamknięcie edytora albo przejście do innej kroniki z niezapisanymi zmianami – pytanie: Zapisz / Nie zapisuj / Anuluj.
- Plików mapy edytor nie zmienia (poza publikacją – niżej) – kronika odwołuje się do obiektów mapy przez ich `id`.

### Symbole i porównania (etap 10c)
- **Znaczniki = symbole.** Każdy znacznik kroniki rysuje się swoim symbolem z mapy (`wspolne/symbole.js`), większym
  (ok. 64 px) i nad strzałkami, więc strzałki go nie zasłaniają. Dymek wyskakuje nad symbolem.
- **Animacje symboli** (wszystkie 166): w swojej scenie symbol się porusza, potem stoi spokojnie z lekką poświatą.
  Przykłady: skrzyżowane miecze („bitwa”) odchylają się i uderzają o siebie z iskrą, kilofy („kopalnia”) tak samo;
  bomba („nalot”) spada, okręt kołysze się na fali, zatopiony okręt idzie pod wodę, czołg i działo mają odrzut, flaga
  powiewa, płomień migocze, okrążenie się zaciska, strzałka ofensywy idzie naprzód, dzwon alarmu się kołysze, zegar tyka.
  Przypisanie symbol → ruch jest w `wspolne/kronika/kronika-symbole.js` (lista `RUCHY`), animacje w `kronika.css`.
- **Większe dymki:** tytuł 20 px, tekst 15 px, szerokość do 390 px.
- **⚖ Plansza porównania** – dwa państwa obok siebie, paski rosną od środka po kolei, liczby rosną razem z nimi:
  - **automatycznie** – dane z okna „📊 Potencjał” mapy (`mapa-historyczna/dane/potencjal.json`): rok 1939–1943,
    państwo A i B, wskaźniki do zaznaczenia (siły zbrojne, samoloty, czołgi, artyleria, PKB, produkcja, straty…).
    Flagi i kolory stron (oś – czerwony, alianci – niebieski) biorą się z danych. Przedział „od–do” (np. czołgi ZSRR
    6480–23 000) to pasek pełny (dolna wartość) + kreskowany (do górnej). Wskaźnik bez danych dla wybranego państwa
    jest w formularzu oznaczony.
  - **wpisane ręcznie** – własne nazwy stron i kolory, wiersze: nazwa, wartość A, wartość B, uwaga (＋ Wiersz, ✕).
    Pasek rośnie do większej z dwóch liczb; wartość, która nie jest liczbą (np. „—”), nie ma paska.

### Spójna opowieść, tło, muzyka (poprawki 10c)
- **Odcinki strzałek.** Długą strzałkę z mapy można opowiedzieć w kilku scenach: każda scena rysuje tylko część trasy
  (`"odcinek": [od, do]` – numery punktów od 0), a między odcinkami stoją znaczniki – np. „Natarcie na Kalinin” →
  znacznik walk o Kalinin → „Natarcie na Klin”. W edytorze: pola „Od punktu / Do punktu” i przycisk
  **➕ Dalszy odcinek tej strzałki** (nowa scena z resztą trasy). Punkty poza odcinkiem są na mapie przygaszone.
- **Wygląd odcinka** (`"rodzajRuchu"`) – każdy odcinek (i każda część podziału) może mieć własny rodzaj ruchu z katalogu
  mapy (36 rodzajów: natarcie, przełamanie, okrążenie, oskrzydlenie, pościg, blokada…). Tylko w kronice – mapa się nie zmienia.
- **Napis z symbolem** (`"symbol"`, np. `"korona"` przy Moskwie) – symbol z katalogu mapy, animowany w swojej scenie,
  potem zostaje na mapie; klik pokazuje kartę „Miejsce”.
- **Tło mapy z innego roku** (`"tlo": 1940`) – granice państw pod kroniką z wybranego roku, a obiekty (strzałki, znaczniki,
  obszary) z roku kroniki. Dzięki temu zajęcia z 1941 r. pojawiają się po kolei (obszary kroniki), a nie od razu.
  Po ✕ mapa wraca do roku kroniki. W edytorze: „Tło mapy (rok)” u góry i przy kroku „Rok”.
- **„Wyczyść” z zostawionymi obszarami** (`"zostawObszary": true`) – znikają strzałki, znaczniki i dymki, zajęte ziemie zostają.
- **Płynna kamera.** W przelocie i w jeździe za strzałką mapa przesuwa się i skaluje jak przy zwykłym przybliżaniu, a granice
  państw przelicza dopiero co jakiś czas (wcześniej w każdej klatce – stąd szarpanie i przygasający ekran).
- **Muzyka** (`"muzyka"`): `"wbudowana"` (domyślnie) – spokojna, filmowa muzyka tworzona na bieżąco przez przeglądarkę
  (akordy d-moll, bas, pogłos, od drugiego obiegu motyw „fortepianu”; bez plików i licencji); ścieżka pliku, np.
  `"studio/kroniki/muzyka/moja.mp3"` – własny plik w pętli (wrzuć go do folderu `studio/kroniki/muzyka`, pojawi się na
  liście „Muzyka” w edytorze); `false` – bez muzyki. Na pasku kroniki: 🔊 (wycisz / włącz) i suwak głośności – oba
  zapamiętane w przeglądarce. ⏸ zatrzymuje muzykę, pauza od ruchu myszy tylko ją przycisza, koniec kroniki ją wycisza.
- **Rodzaje muzyki wbudowanej** (też bez plików): `"wbudowana"` – spokojna, filmowa; `"marsz"` – marsz wojenny (werbel,
  bęben, trąbka, blacha, 100 uderzeń na minutę); `"bitwa"` – szybka i agresywna (bębny taiko, smyczki szesnastkami,
  uderzenia blachy, 144 na minutę); `"napiecie"` – napięcie przed bitwą (pulsujący bas, który się „otwiera”, tykanie,
  dysonanse, narastający werbel); `"epicka"` – mroczna i podniosła (chór, kotły, waltornia, 76 na minutę). W edytorze kroniki
  wybierz rodzaj z listy „Muzyka” i kliknij **▶ Posłuchaj** – muzyka gra bez odtwarzania kroniki, zmiana na liście
  od razu zmienia słuchany utwór, **■ Zatrzymaj** wyłącza. Muzykę zapisujesz razem z kroniką (Ctrl+S).

- **Czas wszystkich scen** – w edytorze kroniki (u góry panelu) przyciski **− 1 s / + 1 s** skracają albo wydłużają
  każdą scenę naraz (od −5 do +10 s; scena nie jest krótsza niż 1 s), **↺ Domyślne** wraca do czasów wpisanych
  w krokach. Czasy kroków się nie zmieniają – w pliku zapisuje się tylko `"zmianaCzasu": 2` (sekundy na scenę).
  Łączny czas kroniki u góry panelu liczy się od razu. Zmiana działa po zapisaniu (Ctrl+S) albo w podglądzie ▶.
- **Pasek sterowania** chowa się po starcie i nie wyskakuje przy kolejnych scenach – pojawia się dopiero po ruchu
  myszy, kliknięciu, pauzie albo na końcu kroniki.

### Format pliku `studio/kroniki/<nazwa>.json`
```json
{
 "tytul": "Operacja „Barbarossa” 1941",
 "opis": "krótki opis (tylko dla Ciebie)",
 "mapa": "mapa-historyczna",
 "rok": 1941,
 "tlo": 1940,
 "muzyka": "wbudowana",
 "kroki": [
  { "typ": "kamera", "srodek": [52.5, 29], "zoom": 5, "lot": 0 },
  { "typ": "plansza", "tytul": "Operacja „Barbarossa”", "podtytul": "22 czerwca 1941 r.", "tekst": "…", "czas": 6 },
  { "typ": "obiekt", "id": "tajfun-klin-1941", "odcinek": [0, 1], "rodzajRuchu": "natarcie", "tytul": "Natarcie na Kalinin", "data": "październik 1941 r.", "tekst": "…" },
  { "typ": "obiekt", "id": "kalinin-1941", "kamera": false },
  { "typ": "obiekt", "id": "tajfun-klin-1941", "odcinek": [1, 3], "rodzajRuchu": "oskrzydlenie", "tytul": "Natarcie na Klin", "data": "listopad 1941 r.", "tekst": "…" },
  { "typ": "napis", "gdzie": [55.75, 37.62], "symbol": "korona", "tytul": "Moskwa", "tekst": "Stolica ZSRR." }
 ]
}
```
Każdy krok (bez `"razem": true`) to osobna **scena**; krok z `"razem": true` dzieje się w tej samej scenie co poprzedni
(równocześnie). Czasy w sekundach. Typy kroków:

| typ | co robi | pola |
|---|---|---|
| `obiekt` | pokazuje obiekt mapy o danym `id` (z pliku roku): ruch / deportacja – strzałka rysuje się od początku do grotu, dymek jedzie przy grocie; znacznik – animowany symbol; obszar – kształt pojawia się płynnie | `id`, `tytul` (domyślnie nazwa), `data` (domyślnie z obiektu; `false` = bez daty), `tekst` (domyślnie pierwsze zdania opisu), `dymek: false` (bez dymka), `czas` (6), `rysowanie` (czas rysowania strzałki, 2,6), `krycie` (obszaru, 0,32), `kamera`, `zoom`, `lot`; strzałka: `odcinek`, `rodzajRuchu`, `podziel` i `czesci` (niżej) |
| `kamera` | przelot kamery do miejsca | `srodek: [szer, dł]`, `zoom`, `lot` (czas przelotu, 2,5; `0` = od razu) |
| `kamera` z trasą | kamera **płynie w trakcie sceny** wzdłuż trasy (panorama), przybliżenie zmienia się płynnie | `trasa: [[szer, dł], …]` (min. 2 punkty), `lot` (czas przelotu, 6), `zoomOd` (domyślnie obecne), `zoom` (na końcu), `dolot` (dojazd do początku trasy, 1,2) |
| `napis` | dymek w dowolnym miejscu (z `symbol` – także symbol, który zostaje na mapie) | `gdzie: [szer, dł]`, `tytul`, `tekst`, `kolor`, `czas` (5), `symbol`, `rozmiar` (1) |
| `plansza` | plansza na środku ekranu (tytuł, podsumowanie) | `tytul`, `podtytul`, `tekst` (`\n` = nowa linia), `czas` (5) |
| `porownanie` | plansza porównania dwóch państw z animowanymi paskami | `tytul`, `podtytul`, `czas` (12); automatycznie: `zrodlo: "dane"`, `rok` (1939–1943), `panstwa: ["Niemcy", "ZSRR"]`, `wskazniki: ["silyCow", "samoloty", "czolgi", "artyleria", "pkb"]` (identyfikatory z `potencjal.json`); ręcznie: `zrodlo: "reczne"`, `strony: [{ "nazwa", "kolor" }, …]`, `wiersze: [{ "nazwa", "a", "b", "jednostka" }]`, `zrodloOpis` |
| `zdjecie` | zdjęcie na dużej planszy albo w ramce przy miejscu na mapie | `plik` (np. `studio/kroniki/media/x.jpg`), `tytul`, `podpis`, `zrodlo`, `czas` (7), `pokaz: "mapa"` + `gdzie: [szer, dł]`, `ruch: false` (bez powolnego przybliżania) |
| `film` | krótki film, tak samo jak zdjęcie | jak wyżej oraz `od`, `do` (fragment w sekundach), `dzwiek: false`; bez `czas` = cały film |
| `czekaj` | pauza w opowieści | `czas` (2) |
| `wyczysc` | usuwa z mapy wszystko, co narysowała kronika | `zostawObszary: true` – bez obszarów |
| `rok` | zmienia rok mapy (i czyści rysunki kroniki) | `rok`, `tlo` (rok mapy w tle) |

Pola całej kroniki: `tytul`, `opis`, `mapa`, `zestaw` (id gotowego zestawu mapy), `rok`, `tlo` (rok mapy w tle), `muzyka`, `zmianaCzasu` (sekundy dodane do każdej sceny, np. `1` albo `-1`), `kroki`.

- `"kamera"` przy obiekcie: `true` – zawsze przelot do obiektu; `false` – kamera stoi; `"sledz"` – kamera **jedzie za
  rysującą się strzałką** (najpierw przelot do jej początku; `zoom` = przybliżenie w czasie jazdy); brak pola –
  przelot tylko wtedy, gdy obiektu nie widać w całości.
- `"po": sekundy` przy dowolnym kroku – opóźnienie startu w scenie (np. napis pojawia się w połowie przelotu kamery).
- `"zoom"` może być ułamkiem (np. 5,5) – w czasie kroniki mapa przybliża płynnie; po ✕ wraca do pełnych poziomów.
- `"podziel": [1]` przy strzałce – numery punktów trasy (licząc od 0), w których strzałka dzieli się na części;
  `"czesci": [{ "tytul", "data", "tekst", "czas", "rodzajRuchu" }, …]` – dymek i wygląd każdej części (bez pól: tytuł
  „nazwa (1/2)”, data i tekst tylko przy pierwszej części). Podział dzieje się w jednej scenie; żeby między częściami
  pokazać znacznik, użyj odcinków (`odcinek`) w osobnych scenach.
- Przykład: `studio/kroniki/kampania-wrzesniowa-1939.json` – ok. 9 min, 100 scen (w tym 7 archiwalnych zdjęć i fragment filmu), tło: granice z 1938 r. (jeszcze z Wolnym
  Miastem Gdańskiem), muzyka „epicka”. Droga do wojny (Słowacja, Protektorat, Kłajpeda, gwarancje, pakt Ribbentrop–Mołotow,
  Gliwice), porównanie sił Niemiec i Polski, 1 września, Pomorze i Mazowsze, Śląsk i Małopolska, sojusznicy na zachodzie,
  Na Warszawę, natarcie Guderiana (Wizna, Brześć), ku Lwowowi, Bzura, agresja ZSRR, koniec walk (kapitulacja Warszawy,
  Kock), podział ziem polskich i porównanie strat. Wszystkie 39 obiektów kategorii „wrzesień” z 1939; 6 strzałek w odcinkach.
- Przykład: `studio/kroniki/barbarossa-1941.json` – ok. 11 min, 109 scen, tło: granice z końca 1940 r., muzyka wbudowana.
  Plansza tytułowa, porównanie sił Niemiec i ZSRR, potem części: Grupa Armii „Północ” (najpierw Litwa i Łotwa, potem
  ofensywa ku Leningradowi), „Środek” (kleszcze pod Mińskiem i Smoleńskiem), „Południe” (Wołyń, Besarabia, Humań), front
  fiński, Kijów i Odessa, Leningrad, Krym i Donbas, Karelia Wschodnia, operacja „Tajfun” (korona w Moskwie), kontrofensywa,
  na koniec obszar okupacji. Wszystkie 59 obiektów wojny niemiecko-radzieckiej 1941 i 9 obiektów frontu fińskiego;
  14 długich strzałek opowiedzianych odcinkami (każdy z własnym wyglądem), między nimi znaczniki bitew; w każdej części
  kolejność chronologiczna. Teksty dymków to krótkie streszczenia opisów obiektów (przy części – pierwsze zdania opisu).

### Zdjęcia i filmy w kronice (etap 10e)
- **Pliki:** wrzuć je do folderu `studio/kroniki/media/` – zdjęcia JPG, PNG, WebP; filmy MP4 albo WebM (najlepiej krótkie, do 1 min).
- W edytorze kroniki: **🖼 Zdjęcie** albo **🎬 Film** → wybierz plik z listy (pod nią miniatura), wpisz tytuł, podpis i źródło
  (autor, archiwum, licencja).
- **Pokaż:** „dużo – plansza na środku” albo „przy miejscu na mapie” (ramka przy punkcie; miejsce wskazujesz przyciskiem 📍 albo
  przeciągasz 📷 na mapie).
- Zdjęcie na planszy i na mapie powoli się przybliża (można wyłączyć). Klik w zdjęcie otwiera kartę z podpisem i źródłem.
- Film trwa tyle, ile ma plik; pola „Od sekundy” / „Do sekundy” wybierają fragment. Pauza kroniki zatrzymuje też film.
  Gdy film ma dźwięk, muzyka kroniki na ten czas cichnie; dźwięk filmu można wyłączyć w kroku.
- Publikacja kopiuje zdjęcia i filmy do `mapa-historyczna/kroniki/media/`, „Usuń z mapy” je usuwa (gdy nie używa ich inna kronika).
- Używaj tylko plików, które wolno publikować (domena publiczna, Creative Commons), i zawsze wpisuj źródło.

### Kronika na mapie (etap 10d)
Kronika ze studia może pojawić się na prawdziwej **mapie historycznej** – tylko ta, którą świadomie opublikujesz.
- **Zestaw na mapie** (pole w edytorze kroniki, pod muzyką) – gotowy zestaw mapy (panel „Zestawy”), do którego kronika
  należy, np. „Kampania Wrześniowa”. Po publikacji w rozwiniętym zestawie na mapie jest przycisk **▶ Kronika**.
- **➡ Opublikuj na mapie** (w ramce pod przyciskami 💾 ▶ ↶) – najpierw zapisuje kronikę, potem pokazuje podgląd zmian
  i listę plików mapy, które się zmienią. Po „Opublikuj” studio zapisuje:
  - `mapa-historyczna/kroniki/<nazwa>.json` – kopia kroniki **bez pola „Opis”** (to notatka tylko dla Ciebie),
  - `mapa-historyczna/kroniki/spis.json` – lista kronik mapy (tytuł, rok, zestaw, liczba scen, czas, data publikacji),
  - `mapa-historyczna/kroniki/muzyka/<plik>` – kopia Twojej muzyki (gdy kronika gra własny plik MP3).
  Poprzednie wersje trafiają do kopii zapasowych (`studio/_kopie`).
- **Stan** w ramce: „nieopublikowana”, „opublikowana (data) – na mapie jest ta sama wersja” albo „na mapie jest starsza
  wersja” – wtedy **➡ Opublikuj nową wersję** podmienia ją. Zmiany w studiu nie trafiają na mapę same.
- **Usuń z mapy** – kronika znika z mapy (plik, wpis w spisie i nieużywana muzyka – z kopią zapasową); kronika w studiu zostaje.
  Usunięcie kroniki w studiu (🗑) nie zdejmuje jej z mapy – najpierw „Usuń z mapy”.
- Lista kronik w studiu pokazuje **🗺 na mapie** przy opublikowanych.
- **Na mapie:** przycisk **Kronika** na dolnym pasku (tylko gdy jest choć jedna opublikowana kronika) → lista wszystkich kronik
  z rokiem, czasem i zestawem; ⧉ przy kronice kopiuje link `…/mapa-historyczna/index.html?kronika=<nazwa>` – kronika rusza sama
  po otwarciu linku. Odtwarzacz jest ten sam co w studiu (tryb kinowy, pauza od myszy, ← / →, karta opisu, muzyka).
- Odtwarzacz i jego wygląd są teraz w `wspolne/kronika/` (wspólne dla studia i mapy) – szczegóły: `wspolne/kronika/CZYTAJ-MNIE.md`.

## Pliki
| plik | co robi |
|---|---|
| `index.html` | układ strony |
| `studio.css` | wygląd (granat + złoto jak strona główna, czcionki projektu, motyw edytora „terra”) |
| `grafika/` | logo studia (`logo.png`, `logo-znak.png`) |
| `js/blokada-odswiezania.js` | wyłącza auto-odświeżanie Live Servera na tej stronie |
| `js/glowny.js` | start, ekrany łączenia z folderem, lewy panel (zakładki, liczniki, zwijanie, Alt+1…8), Ctrl+S, ostrzeżenie przy zamykaniu |
| `js/folder.js` | wybór folderu, zapamiętanie w IndexedDB, uprawnienia |
| `js/drzewo.js` | drzewo plików (foldery wczytywane po rozwinięciu) |
| `js/karty.js` | karty, zapis, sprawdzanie zmian na dysku |
| `js/edytor.js` | ustawienia edytora CodeMirror, polskie teksty okienek |
| `js/pliki.js` | odczyt/zapis tekstu (LF/CRLF, BOM), sprawdzanie JSON z polskimi komunikatami |
| `js/okno.js` | okienka z pytaniem (też szerokie, z treścią-elementem) |
| `js/kopie.js` | kopie zapasowe w `studio/_kopie` (limit 10 na plik) |
| `js/roznice.js` | liczenie i rysowanie różnic (jsdiff), okno podglądu zmian |
| `mapa.html` | ramka z prawdziwą mapą (wczytuje `index.html` wybranej mapy i jej silnik) |
| `js/mapa-ramka.js` | działa w ramce: uruchamia mapę, edytor studia (Punkty / Rysunki), okienka Notatki i Kronika, rok i widok, skróty |
| `js/mapa-studia.js` | po stronie studia: tworzy ramkę, łączy ją ze studiem (notatki, zapis, „Pokaż na mapie”) |
| `studio-mapa.css` | wygląd dodatków studia w ramce w stylu mapy (panel edytora, okienko Notatki, edytor kroniki) |
| `js/kronika-edytor.js` | edytor kroniki: panel z krokami, formularze, dodawanie obiektów / kamery / przelotu / napisu / porównania, podział strzałki, zapis, cofanie, publikacja na mapie |
| `../wspolne/kronika/` | odtwarzacz kroniki wspólny dla studia i mapy: `kronika.js`, `kronika-muzyka.js`, `kronika-symbole.js`, `kronika-rysunki.js`, `kronika.css` (opis plików: `wspolne/kronika/CZYTAJ-MNIE.md`) |
| `kroniki/` | Twoje kroniki (`*.json`) – przykłady: `barbarossa-1941.json`, `kampania-wrzesniowa-1939.json`; `kroniki/muzyka/` – Twoje pliki muzyki (MP3), `kroniki/media/` – zdjęcia i filmy |
| `js/notatki.js` | widok notatek: lista, filtry, formularz, edytor Markdown z podglądem |
| `js/notatki-pliki.js` | pliki notatek: blok danych `---`, nazwy plików, zapis z kopią, usuwanie |
| `notatki/` | Twoje notatki (`*.md`) – tworzone przez studio |
| `js/punkty.js` | punkty na mapie: okienko „📍 Punkty”, panel, formularz, przeciąganie, przenoszenie na mapę |
| `js/punkty-dane.js` | pliki robocze (punkty i rysunki), scalanie z obiektami mapy, zapis pliku mapy |
| `punkty/` | robocze punkty (`<rok>.json`) – tworzone przez studio, znikają po przeniesieniu na mapę |
| `js/rysunki.js` | rysunki na mapie: okienko „✏️ Rysunki”, wygląd jak na mapie, panel, formularze, punkty trasy, szkice |
| `js/rysowanie.js` | rysowanie punkt po punkcie (Enter / dwuklik – koniec, Backspace, Esc) |
| `js/katalogi.js` | wczytanie `wspolne/symbole.js` i `wspolne/ruchy.js` z połączonego folderu |
| `rysunki/` | robocze ruchy, deportacje i obszary (`<rok>.json`) – znikają po przeniesieniu na mapę |
| `szkice/` | szkice robocze (`<rok>.json`) – tylko dla studia |
| `js/dane-mapy.js` | czytanie plików lat, `panstwa.json`, `flagi.json` z pamięcią podręczną (wg daty zmiany) |
| `js/zakladka-dane.js` | zakładka „Dane”: przegląd roku, błędy i uwagi, przegląd wszystkich lat |
| `js/kontrola-danych.js` | reguły kontroli z `narzedzia/sprawdz.js` przepisane do przeglądarki |
| `js/zakladka-zrodla.js` | zakładka „Źródła”: pochodzenie obiektów, pliki `zrodla/<rok>/`, PDF-y z podglądem |
| `js/zakladka-quizy.js` | zakładka „Quizy”: edytor, pytania z danych, gra |
| `quizy/` | Twoje quizy (`*.json`) – tworzone przez studio |
| `js/zakladka-wymiana.js` | zakładka „Import i eksport”: JSON/CSV/GeoJSON/PNG (obiekty mapy albo tylko robocze ze studia), import punktów z Excela/CSV/GeoJSON |
| `js/zakladka-zadania.js` | zakładka „Zadania” |
| `zadania.json` | Twoje zadania – tworzony przez studio |
| `js/pliki-studia.js` | wspólne drobiazgi zakładek 9c: odczyt/zapis z kopią, lista lat, pobieranie pliku |
| `js/podglad.js` | podgląd obrazów i plików nieedytowalnych, ekran powitalny |
| `js/pomocnicze.js` | typy plików, rozmiary, daty |

## Etapy
- [x] 0 Rozpoznanie projektu
- [x] 1 Szkielet, połączenie z folderem, drzewo plików
- [x] 2 Edytor kodu w kartach, Ctrl+S, walidacja JSON
- [x] 3 Podgląd mapy z osią lat
- [x] 4 Kopia zapasowa przed zapisem + podgląd zmian
- [x] 5 Notatki
- [x] 6 Punkty z opisami
- [x] 7 Rysunki dla lat
- [–] 8 (opcjonalnie) GitHub – pominięty (2026-12-21, decyzja użytkownika)
- [x] 9a Wygląd granat + złoto, logo, lewy panel z zakładkami
- [x] 9b Flagi państw na mapie, przełącznik Historyczna | Gospodarcza | Geograficzna, warstwy (Gospodarka, Organizacje, Ludy, podkład fizyczny)
- [x] 9c Nowe zakładki: Dane, Źródła, Quizy, Import i eksport, Zadania
- [x] 9d Prawdziwa mapa w studiu 1:1 (bez prawego panelu), Edytor studia na dolnym pasku, okienko Notatki, eksport tylko roboczych obiektów
- [x] 10a Kronika: odtwarzacz w trybie kinowym (kamera w ruchu, strzałki, dymki, plansze, pauza na żywo, karta opisu)
- [x] 10b Edytor kronik na mapie (panel z krokami, „＋ Dodaj do kroniki” w oknie obiektu, kamera, przelot, napis, podgląd od sceny, zapis)
- [x] 10c Plansze porównań (ręcznie albo automatycznie), animowane symbole znaczników, większe dymki, podział strzałek, pełna kronika Barbarossy;
  poprawki: odcinki strzałek z własnym wyglądem, napis z symbolem, tło mapy z innego roku, płynna kamera, muzyka, spójna kolejność Barbarossy
- [x] 10e Zdjęcia i krótkie filmy w kronice (plansza albo ramka na mapie, podpis ze źródłem), 7 zdjęć i film w kronice wrześniowej
- [x] 10d Kronika na mapie: „➡ Opublikuj na mapie” / „Usuń z mapy” w edytorze kroniki, przycisk „Kronika” na mapie historycznej,
  „▶ Kronika” w zestawie, link `?kronika=`; odtwarzacz przeniesiony do `wspolne/kronika/`
