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

### Edytor kroniki
Kronikę układa się na mapie, bez pisania JSON: **Kronika** na dolnym pasku → **+ Nowa kronika** albo ołówek przy kronice
na liście. Edytor ma dwa okna, a mapa jest między nimi:

- **Lewe okno – kronika.** U góry: tytuł, liczba scen, czas i przyciski **Zapisz** (Ctrl+S; poprzednia wersja trafia do kopii
  zapasowych), **Odtwórz** (✕ na pasku kroniki wraca do edytora), **Cofnij** (albo Ctrl+Z poza polem tekstowym). Niżej zakładki:
  - **Sceny** – dodawanie, szukanie i lista scen. Klik w scenę otwiera ją po prawej, gwiazdka = wersja skrócona, trójkąt =
    odtwórz od tej sceny. Scena „Razem z poprzednią” jest wcięta i dzieje się równocześnie z poprzednią.
  - **Ustawienia** – tytuł, rok, autor, muzyka, czas scen, kalendarz, front, następna kronika, słowniczek, źródła, tłumaczenie.
  - **Narzędzia** – szablony, szkice, oś czasu, miniatury, kontrola, statystyki, wersje, film, karta pracy.
  - **Publikacja** – publikacja na mapie historycznej, zestaw, plik kroniki, usuwanie kroniki.
- **Prawe okno – wybrana scena** (klik na liście albo w punkt lub strzałkę na mapie). **‹ ›** przechodzi do sąsiedniej sceny
  i zostaje w tej samej zakładce. Pod tytułem: odtwórz, pokaż na mapie, wersja skrócona, wcześniej / później, powiel, usuń. Zakładki:
  - **Treść** – nazwa, data, opis, źródła i tekst dymku (puste pole = tekst z opisu obiektu),
  - **Wygląd** – kolor, wielkość, symbol (z wyszukiwarką) albo rodzaj strzałki, odcinek, podział, portret, efekty na mapie,
  - **Kamera i czas** – czas sceny, ruch kamery, przybliżenie, data w kalendarzu, daty na strzałce, licznik,
  - **Dźwięk** – efekty, lektor, muzyka od tej sceny,
  - **Więcej** – razem z poprzednią, opóźnienie, rozdział, notatka, tekst po angielsku.
- **Rozmiar okien:** przycisk ze strzałkami obok ✕ przełącza zwykłe i duże okno, a złoty uchwyt na krawędzi można przeciągnąć.
  Studio pamięta oba rozmiary.
- **Dodawanie scen** (nowa scena wchodzi po wybranej, a gdy żadna nie jest wybrana – na koniec):
  - **Nowy punkt** – kliknij miejsce na mapie i wpisz nazwę oraz opis. Punkt jest na razie tylko w tej kronice.
  - **Nowa strzałka** – klikaj kolejne punkty trasy, **Enter** = gotowe, **Backspace** = cofnij punkt, **Esc** = anuluj.
  - **Z mapy** – wyszukiwarka punktów, strzałek i obszarów z mapy. Można też włączyć „Zwykła mapa”, kliknąć obiekt i użyć
    **+ Dodaj do kroniki** w jego oknie. Gdy obiekt jest z innego roku, edytor sam dodaje przed nim scenę „Rok”.
  - **Inna scena** – napis, linia, zmiana roku, kamera, przelot, pauza, plansza, zdjęcie, film, nagranie, porównanie, pytanie, quiz, gra…
- **Dodaj do mapy historycznej** – złoty przycisk w zakładce „Treść” własnego punktu albo strzałki. Studio pyta o rok,
  kategorię i państwa, pokazuje podobne obiekty, które już są na mapie, robi kopię zapasową i wpisuje obiekt do
  `mapa-historyczna/dane/obiekty/<rok>.json`. Po zamknięciu edytora mapa wczytuje się od nowa i punkt już na niej jest.
  Późniejsze zmiany w kronice nie zmieniają punktu na mapie. Sam zapis kroniki nigdy nie zmienia mapy.
- Punkty, trasy, miejsca napisów i środek kamery można przeciągać myszką na mapie.
- **Podział strzałki** (formularz ruchu wojsk z co najmniej 3 punktami trasy): zaznacz punkt, w którym kończy się jedna
  strzałka i zaczyna następna (numery punktów widać na mapie, punkt podziału jest złoty). Każda część dostaje własny
  tytuł, datę, tekst i czas dymka – np. „Natarcie na Kalinin”, potem „Natarcie na Klin”. Mapa się nie zmienia: podział
  jest tylko w kronice, a klik w dowolną część pokazuje opis całego obiektu.
- Gdy krok dzieje się w innym roku niż ten na mapie, formularz to mówi i ma link „Pokaż rok …”.
- **Na mapie** (zakładka „Sceny”): **Cała kronika** – zamiast zwykłej mapy widać wszystkie obiekty kroniki; **Do tej sceny** – tylko to,
  co widz zobaczyłby do tej chwili; **Zwykła mapa** – jak dawniej; **⤢** – pokaż całość. Klik w obiekt na mapie otwiera jego scenę,
  a obiekt wybranej sceny jest wyróżniony. Podgląd odświeża się po każdej zmianie, wybór jest zapamiętany.
  **Pierwszeństwo klikania:** znacznik, potem strzałka, deportacja albo linia, na końcu obszar (np. ziemie wcielone do Rzeszy).
  Wystarczy kliknąć tuż obok. Gdy w jednym miejscu leży kilka obiektów, kolejne kliknięcia wybierają je po kolei.
  Obszary kroniki rysują się zawsze pod strzałkami, także przy odtwarzaniu.
  Nowa kronika zaczyna od zwykłej mapy, bo nie ma jeszcze obiektów. Zmiana roku na osi pokazuje zwykłą mapę tego roku.
- Zamknięcie edytora albo przejście do innej kroniki z niezapisanymi zmianami – pytanie: Zapisz / Nie zapisuj / Anuluj.
- Plików mapy edytor sam nie zmienia (tylko przez „Dodaj do mapy historycznej” i publikację – niżej) – kronika odwołuje się do obiektów mapy przez ich `id`.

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
  - **wpisane ręcznie** – własne nazwy stron i kolory, wiersze: nazwa, wartość A, wartość B, uwaga.
    Pasek rośnie do większej z dwóch liczb; wartość, która nie jest liczbą (np. „—”), nie ma paska.

### Spójna opowieść, tło, muzyka (poprawki 10c)
- **Odcinki strzałek.** Długą strzałkę z mapy można opowiedzieć w kilku scenach: każda scena rysuje tylko część trasy
  (`"odcinek": [od, do]` – numery punktów od 0), a między odcinkami stoją znaczniki – np. „Natarcie na Kalinin” →
  znacznik walk o Kalinin → „Natarcie na Klin”. W edytorze: pola „Od punktu / Do punktu” i przycisk
  **Dalszy odcinek w nowej scenie** (nowa scena z resztą trasy). Punkty poza odcinkiem są na mapie przygaszone.
- **Wygląd odcinka** (`"rodzajRuchu"`) – każdy odcinek (i każda część podziału) może mieć własny rodzaj ruchu z katalogu
  mapy (36 rodzajów: natarcie, przełamanie, okrążenie, oskrzydlenie, pościg, blokada…). Tylko w kronice – mapa się nie zmienia.
- **Napis z symbolem** (`"symbol"`, np. `"korona"` przy Moskwie) – symbol z katalogu mapy, animowany w swojej scenie,
  potem zostaje na mapie; klik pokazuje kartę „Miejsce”.
- **Tło mapy z innego roku** (`"tlo": 1940`) – granice państw pod kroniką z wybranego roku, a obiekty (strzałki, znaczniki,
  obszary) z roku kroniki. Dzięki temu zajęcia z 1941 r. pojawiają się po kolei (obszary kroniki), a nie od razu.
  Po ✕ mapa wraca do roku kroniki. W edytorze: „Granice w tle z roku” w Ustawieniach i przy kroku „Rok”.
- **„Wyczyść” z zostawionymi obszarami** (`"zostawObszary": true`) – znikają strzałki, znaczniki i dymki, zajęte ziemie zostają.
- **Płynna kamera.** W przelocie i w jeździe za strzałką mapa przesuwa się i skaluje jak przy zwykłym przybliżaniu, a granice
  państw przelicza dopiero co jakiś czas (wcześniej w każdej klatce – stąd szarpanie i przygasający ekran).
- **Muzyka** (`"muzyka"`): `"wbudowana"` (domyślnie) – spokojna, filmowa muzyka tworzona na bieżąco przez przeglądarkę
  (akordy d-moll, bas, pogłos, od drugiego obiegu motyw „fortepianu”; bez plików i licencji); ścieżka pliku, np.
  `"studio/kroniki/muzyka/moja.mp3"` – własny plik w pętli (wrzuć go do folderu `studio/kroniki/muzyka`, pojawi się na
  liście „Muzyka” w edytorze); `false` – bez muzyki. Na pasku kroniki: 🔊 (wycisz / włącz) i suwak głośności – oba
  zapamiętane w przeglądarce. ⏸ zatrzymuje muzykę, pauza od ruchu myszy tylko ją przycisza, koniec kroniki ją wycisza.
- **Rodzaje muzyki wbudowanej** – 21, w pięciu grupach, wszystkie tworzone przez przeglądarkę (bez plików i licencji):
  - *Spokojne tło:* `wbudowana` (spokojna, filmowa), `czytanie`,
  - *Smutek i żałoba:* `zalobna`, `okupacja`, `fortepian`,
  - *Walka i ruch:* `marsz`, `bitwa`, `natarcie`, `powietrze`, `morze`, `oblezenie`,
  - *Zwycięstwo i nadzieja:* `epicka`, `triumf`, `wyzwolenie`, `hymn`, `nadzieja`,
  - *Polityka i tajemnica:* `napiecie`, `dyplomacja`, `wywiad`, `zimna-wojna`, `zima`.
  W edytorze: Ustawienia → Muzyka i dźwięk (cała kronika) albo Dźwięk → Muzyka od tej sceny. Trójkąt przy nazwie
  odtwarza próbkę, klik w nazwę wybiera muzykę. Zapisuje się razem z kroniką.

- **Czas wszystkich scen** – w edytorze kroniki (Ustawienia → Czas scen) przyciski **− 1 s / + 1 s** skracają albo wydłużają
  każdą scenę naraz (od −5 do +10 s; scena nie jest krótsza niż 1 s), **Domyślne** wraca do czasów wpisanych
  w krokach. Czasy kroków się nie zmieniają – w pliku zapisuje się tylko `"zmianaCzasu": 2` (sekundy na scenę).
  Łączny czas kroniki u góry panelu liczy się od razu. Zmiana działa po zapisaniu (Ctrl+S) albo w podglądzie ▶.
- **Pasek sterowania** chowa się po starcie i nie wyskakuje przy kolejnych scenach – pojawia się dopiero po ruchu
  myszy, kliknięciu, pauzie albo na końcu kroniki.

### Wygodne oglądanie (etap 11)
- **Rozdziały.** W każdym kroku jest pole „Tu zaczyna się rozdział” (nazwa pusta = tytuł kroku). Na pasku kroniki przycisk listy
  otwiera spis rozdziałów; klik = skok na początek rozdziału. Pasek pokazuje nazwę bieżącego rozdziału, a postęp ma przerwy
  między rozdziałami. Gdy lista jest otwarta, kronika czeka.
- **Prędkość.** Przycisk **1×** na pasku otwiera listę: 0,5× / 0,75× / 1× / 1,5× / 1,75× / 2×. Zmienia tempo scen, kamery i filmów,
  muzyka gra normalnie. Przeglądarka pamięta wybór.
- **Ustawienia ⚙** (na pasku kroniki i w oknie „Ustawienia” mapy, sekcja „▶ Kronika”):
  - **Kronika gra mimo ruchu myszki** – po włączeniu ruch myszki tylko pokazuje pasek; kronikę zatrzymuje klik, kółko myszy albo spacja.
    Na początku wyłączone, czyli ruch myszki wstrzymuje kronikę jak dotąd.
  - **Efekty na mapie** – wyłącza ostrzał, naloty, śnieg i przyciemnienie mapy. Żetony, rzeki, drogi, wzory i pierścienie zostają.
- **Link do sceny** (tylko na mapie, dla opublikowanych kronik): przycisk z ogniwem na pasku kopiuje adres
  `…?kronika=<nazwa>&scena=<numer>`; kronika rusza od tej sceny.
- **Wznowienie oglądania.** Gdy widz zamknie kronikę po 3. scenie, następnym razem zobaczy pytanie „Oglądaj dalej / Od początku”.
  Miejsce jest zapamiętane w przeglądarce; znika po obejrzeniu do końca albo gdy zmieni się liczba scen. Podgląd ▶ z edytora nie pyta.
- **Automatyczny czas scen** (Ustawienia → Czas scen): scena trwa tyle, ile potrzeba na przeczytanie tytułu i tekstu – 17 znaków na
  sekundę, najmniej 4 s (zdjęcie 7 s). Wpisany w kroku czas ma pierwszeństwo; „Usuń wpisane czasy” usuwa je wszystkie naraz.
  Nowe kroniki mają to włączone.
- **Licznik długości tekstu.** Pod tekstem: liczba znaków, czas czytania i czas sceny, a gdy scena jest za krótka – ⚠.
  Nad listą scen jest liczba za krótkich scen i „Pokaż następną”.

### Muzyka, efekty, lektor i nagrania (etap 12)
Wszystko ustawisz w edytorze kroniki: otwórz scenę i zakładkę **Dźwięk**. Przy listach jest trójkąt – posłuchaj przed zapisem.
- **Muzyka od tej sceny** – kronika przechodzi płynnie na inny rodzaj muzyki i gra go aż do następnej zmiany. „cisza” wycisza
  muzykę, „muzyka główna” wraca do tej z Ustawień.
- **Efekt na wejściu sceny** – wybuch, ostrzał, karabin maszynowy, czołgi, samoloty, syrena, telegraf, pociąg, dzwon.
- **Odgłosy tła** – morze, deszcz, wiatr, tłum, silniki, odległa kanonada; grają w tej scenie albo – z zaznaczonym „graj także
  w następnych scenach” – aż do „koniec odgłosów”.
- **W Ustawieniach:** „Przejścia między scenami w rytmie muzyki” (koniec sceny wypada na uderzeniu; tylko muzyka wbudowana)
  i „Cichy dźwięk przy pojawieniu się symbolu” (scena z własnym efektem gra tylko efekt).
- **Lektor** czyta tekst z dymka. „Tekst dla lektora” zmienia to, co czyta (dymek zostaje bez zmian). „Nagranie lektora” –
  Twój plik z folderu `studio/kroniki/lektor` zamiast głosu przeglądarki. Scena czeka, aż lektor skończy zdanie.
- **Krok 🎙 Nagranie** – archiwalny głos z polskimi napisami. Plik wrzuć do `studio/kroniki/nagrania`; napisy wpisuje się po
  jednym w wierszu: sekunda i zdanie. Zawsze podaj źródło i licencję.
- **Na pasku kroniki:** dzwonek włącza i wyłącza efekty oraz odgłosy, mikrofon otwiera listę głosów lektora. Lektor jest na
  początku wyłączony; domyślny głos jest męski (Marek albo Adam), a gdy go nie ma – inny polski. Wybór pamięta przeglądarka.
  Lista głosów zależy od przeglądarki i Windowsa.
- Lista dźwięków w obu kronikach: `studio/kroniki/DZWIEKI.md`.

### Czas i daty (etap 13)
- **Kalendarz** w lewym górnym rogu: data, dzień tygodnia i numer dnia wojny. Bierze datę z obiektu na mapie. W scenie ze strzałką
  dni przewijają się razem z grotem, a gdy opowieść się cofa, data szybko przewija się wstecz. Data niepełna („lipiec 1941”)
  jest pokazana słowami.
- **Oś wydarzeń** – cienka linia u góry. Kropka = wydarzenia z jednego dnia albo kilku bliskich dni; najechanie pokazuje ich listę,
  klik przenosi do sceny. Widz chowa oś przyciskiem na pasku (przeglądarka to pamięta).
- **Daty na strzałkach** („1 IX Krojanty”) pojawiają się, gdy grot mija miejsce. Na końcu dymek odsuwa się, żeby ich nie zasłaniać.
- **Licznik** w dymku albo na planszy – liczba rośnie do podanej wartości; może być przedział.
- **W Ustawieniach → Co widać na ekranie:** „Kalendarz w rogu ekranu”, „Pierwszy dzień wojny”, „Podpis pod datą” (np. „dzień wojny z ZSRR”) i „Oś wydarzeń u góry”.
- **W scenie**, zakładka **Kamera i czas** (albo „Data i efekty”): własna data albo ukrycie kalendarza, licznik (liczba, słowo przed, podpis pod nią),
  daty na strzałce („Data na strzałce”; znak daty można przeciągnąć na mapie).
- Lista dat i liczb ze źródłami: `studio/kroniki/DATY-I-LICZBY.md`.
- **Rozdziały:** „Wstęp” (także „Prolog”, „Epilog”, „Zakończenie”) na liście rozdziałów nie dostaje numeru.

### Plansze (etap 14)
- Krok ▭ **Plansza** ma pole **„Wygląd planszy”**. Formularz pokazuje tylko pola potrzebne dla wybranego wyglądu:
  zwykła, czołówka (cały ekran, rozmyta mapa), cytat (stary dokument), wycinek gazety, siły stron (armie i dowódcy w dwóch kolumnach),
  biogram (ze zdjęciem), bilans części, epilog i napisy końcowe.
- **Bilans i epilog:** jeden wiersz = `data | wydarzenie`. **Siły stron:** jeden wiersz = `armia | dowódca`; flaga to nazwa pliku
  z `mapa-historyczna/flagi` bez `.png` (np. `pl`, `de_nazi`, `su`).
- **Napisy końcowe** same zbierają autora, źródła zdjęć, filmów, nagrań, cytatów i liczb oraz muzykę. Coś ponadto dopiszesz
  w Ustawieniach → „Dodatkowe źródła”.
- **U góry edytora:** „Autor” i „Następna kronika”. Po zakończeniu kroniki pojawia się okienko „Następna kronika”, a na planszy
  „epilog” przycisk do niej. Na mapie działa to, gdy obie kroniki są opublikowane.
- **Znaczniki po swojej scenie** maleją do 75% i nie nakładają się: najnowszy stoi w swoim miejscu i na wierzchu, starsze odsuwają się na bok
  (tylko w kronice, nie na mapie).
- Lista wstawionych treści ze źródłami: `studio/kroniki/TRESCI-DO-ZATWIERDZENIA.md`.

### Punkty tylko w kronice
Kampania wrześniowa ma 20 wydarzeń, których nie ma na mapie (21 obiektów, na liście „(tylko w kronice)”).
Kliknij krok → **„Punkt tylko w kronice”**: nazwa, data, pełny opis, źródła, rozbieżności, symbol albo wygląd strzałki, kolor. Miejsce i trasę przeciągasz na mapie.

### Pełne opisy, źródła i rozbieżności
- Klik w punkt otwiera kartę z pełnym opisem. Na dole karty jest rozwijane **„Źródła i rozbieżności”** (tylko gdy coś tam wpisano).
- W kroku z obiektem z mapy rozwiń **„Pełny opis tylko dla tej sceny”**, żeby ta scena miała inny opis niż obiekt na mapie
  (np. ta sama armia w dwóch różnych dniach). Puste pole = opis z mapy.
- Link w źródłach zapisuje się tak: `[tytuł strony](https://adres)`.
- W pliku: `opis`, `opisZrodla`, `opisUwagi` – w kroku `obiekt`, w punktach `wlasne` i w obiektach roku na mapie.
- Skąd są opisy września i które teksty zmieniono: `studio/kroniki/OPISY-WRZESIEN.md`.

### Zdjęcia i dokumenty (etap 15)
Pola portretu w pliku (kroki `obiekt` i `napis`): `portret`, `portretPodpis`, `portretZrodlo`, `portretLink`.

W kroku 🖼 **Zdjęcie**:
- **＋ zdjęcie** dodaje kolejne zdjęcie do tej samej sceny (galeria). Przyciski 1, 2, 3 wybierają zdjęcie do edycji, ← → zmieniają kolejność.
- **Ruch zdjęcia → „zbliżenie na wybrane miejsce”** – kliknij na podglądzie miejsce, na które ma najechać kamera (np. twarz).
- **Ruch zdjęcia → „dokument z podświetlonym zdaniem”** – przeciągnij myszką po skanie, żeby zaznaczyć zdanie. Pod skanem wpisz
  jego treść albo tłumaczenie.
- **🔎 Szukaj w Wikimedia Commons** – wpisz słowa (najlepiej po angielsku), Enter, kliknij zdjęcie. Studio zapisze je
  w `studio/kroniki/media` i samo wpisze autora, licencję i stronę pliku. Pokazuje tylko zdjęcia z wolną licencją. Wymaga internetu.

W kroku **obiekt** i **napis** rozwiń **Portret w dymku**: zdjęcie osoby obok tekstu, z nazwiskiem.

Na pasku kroniki przycisk z obrazkiem włącza **sepię** (brązowy odcień zdjęć); wybór widza jest zapamiętany.
Lista wstawionych zdjęć ze źródłami: `studio/kroniki/ZDJECIA.md`.

### Efekty na mapie (etap 16)
W scenie otwórz zakładkę **Wygląd** (albo „Data i efekty”). Widać tylko to, co pasuje do kroku:

| Efekt | Gdzie | Co robi |
|---|---|---|
| Żeton na czubku strzałki | strzałka | krążek w kolorze strony z ikoną (czołg, hełm, koń, ciężarówka, okręt, samolot, walizka, złoto) jedzie za grotem; na jasnym krążku ikona jest granatowa |
| Droga ewakuacji | strzałka | kropkowana linia; „Daty na strzałce” zostają jako przystanki (data może być pusta) |
| Okrążenie | punkt, napis | zaciskający się pierścień o podanym promieniu |
| Ostrzał | punkt, napis | artyleria albo bomby: kilka spokojnych rozbłysków i dym |
| Nalot | punkt, napis | samoloty lecą z miejsca wskazanego na mapie (✈ można przeciągać) |
| Reflektor | każdy obiekt, napis | reszta mapy ciemnieje |
| Wzór na obszarze | obszar | paski, kropki albo kratka; tylko w kronice |
| Podświetlone rzeki | każdy obiekt, napis, pauza | rzeka z podpisem; 61 rzek do wyboru |
| Śnieg | każdy krok | pada od tej sceny aż do sceny z „przestaje padać” |

Lista efektów w obu kronikach: `studio/kroniki/EFEKTY.md`.

### Front i granice (etap 17)
- **Front na mapie** (ustawienia kroniki, pod kalendarzem): zajęte ziemie rosną z każdą sceną. Do wyboru jest 18 gotowych frontów: wrzesień 1939, ZSRR 1941 i 16 dla rozdziałów „II Wojny Światowej” (Europa, Chiny, Pacyfik, Afryka, Bliski Wschód).
  Front idzie **razem z grotem strzałki**: natarcie zajmuje teren w chwili, gdy je widać, a odwrót go oddaje. Reszta frontu idzie za datami scen.
  Gdy opowieść wraca do wcześniejszej daty, zajęta ziemia zostaje, a inne rejony czekają na swoje sceny.
  W scenie, przy „Data w kalendarzu”, w polu **Front** możesz podać inną datę, ukryć front albo pokazać go znowu.
  Pole **Strzałka** obok decyduje, czy ta strzałka przesuwa front. Zwykle nie trzeba nic zmieniać.
- **Obszar za strzałką** (okno obszaru, „Wygląd” → haczyk „koloruj razem ze strzałką tej sceny”): zajmowany kraj koloruje się tam, gdzie doszła strzałka. Obszar i strzałka muszą być w jednej scenie.
  Położenie między datami z map jest wyliczone, dlatego w rogu jest dopisek „linia przybliżona”.
- **〰 Linia** – granica rysowana na oczach widza: klikaj punkty na mapie, Enter kończy. Zostaje na mapie do kroku „Wyczyść”.
  Haczyk **„to plan”** zmienia ją w fioletową, przerywaną linię z tabliczką „Co by było, gdyby…” (napis na tabliczce możesz zmienić); znika po swojej scenie.
- **◫ Przed i po** – dwa stany mapy z linią, która sama jedzie, a widz może ją przesuwać. Dla każdej strony wybierz obszary z listy
  (puste pole nazwy = obszar bez podpisu). Gdy widz trzyma linię, kronika czeka.
- **⇄ Tymczasem…** – ekran podzielony na dwa miejsca (na telefonie jedno nad drugim). Dla każdej połowy ustaw widok mapy przyciskiem z aparatem i dodaj znaczniki albo strzałki.

Front widać też w podglądzie „Do tej sceny”. Lista użytych scen, map i źródeł: `studio/kroniki/FRONT-I-PLANY.md`.

### Liczby i wykresy (etap 18)
- **Licznik ludności** (ustawienia kroniki → „Ludność zajętych ziem”): w rogu, pod legendą frontu, liczba osób na zajętych ziemiach. Liczona ze spisów i linii frontu, dlatego jest „ok.”.
- **Kopalnie i fabryki** („Zakłady na mapie”): małe znaki, które gasną, gdy dojdzie do nich front.
- **Wykres** – plansza w stylu „wykres”: linia, słupki albo pasy. W polu punktów każda linia to `data | liczba` albo `nazwa | liczba | liczba`. Przedział zapisujesz tak: `200–300`.
  Linia może też sama policzyć zajęty obszar albo ludność z frontu.
- **Porównanie wielu państw:** w planszy porównania kliknij „＋ Państwo” (do 6).
Widz wyłącza licznik i znaki w ⚙ kroniki. Lista liczb i źródeł: `studio/kroniki/LICZBY-I-WYKRESY.md`.

### Praca w studiu (etap 19)
Zakładka **Narzędzia** w lewym oknie edytora:
- **Szablon** – gotowy układ scen (kampania, bitwa, traktat) z miejscami do wypełnienia.
- **Z zestawu mapy** i **Z tekstu** – studio układa szkic ze wszystkich obiektów zestawu albo z wklejonego kalendarium.
- **Z innej kroniki** – kopiuje wybrane sceny.
- **Oś czasu** – sceny jako bloki na dole ekranu: przeciąganie zmienia kolejność, ciągnięcie za brzeg zmienia czas.
- **Miniatury** – obrazek przy każdej scenie.
- **Sprawdź kronikę** – brakujące źródła i pliki, za długie dymki, za krótkie sceny. Klik w uwagę otwiera krok.
- **Statystyki** i **Wersje** – czas i liczba scen oraz porównanie z wersją zapisaną, opublikowaną i kopiami.
- **Gwiazdka przy scenie** – ważna scena. Gdy jest ich kilka, widz może wybrać **wersję skróconą**.

### Lekcja i nauka (etap 20)
- **❓ Pytanie, 🎓 Quiz, 🧩 Gra na mapie, 🔢 Kolejność** – kronika czeka na odpowiedź widza. Quiz bierze pytania z folderu `quizy/`; możesz podać numery pytań.
  Numery gry przesuwasz myszką na mapie. Najlepszy wynik zapamiętuje przeglądarka i pokazuje go lista kronik.
- **🗨 Komentarz** – karta z cytatem historyka. Bez źródła „Sprawdź kronikę” zgłosi błąd.
- **Słowniczek** (ustawienia kroniki): w każdej linii `hasło, odmiana | objaśnienie`. Słowa są podkreślone w dymkach, klik pokazuje objaśnienie.
- **Tryb lekcji** (⚙ na pasku kroniki): następna scena dopiero po kliknięciu, spacji albo →. Widać Twoje notatki do scen; ⧉ otwiera je w osobnym oknie, na drugim ekranie.
- **🖨 Karta pracy** (⚙ albo narzędzie w edytorze): zadania A4 do druku, klucz odpowiedzi jest na osobnej stronie.

### Telefon, angielski i film (etap 21)
- **Telefon:** dymki są na dole ekranu, przyciski większe, a rzadsze są w ⚙. Szybkie machnięcie palcem w bok zmienia scenę, powolne przeciąganie przesuwa mapę.
- **Wersja angielska:** przycisk **EN / PL** na pasku, gdy kronika ma tłumaczenie. Teksty są w pliku kroniki; w scenie otwórz zakładkę „Więcej” → „Po angielsku” i popraw pole.
  Pole puste = na ekranie zostaje tekst polski. Pełne opisy obiektów są tylko po polsku. Lektor używa wtedy głosów angielskich.
- **Nagraj film** (narzędzie w edytorze): wybierasz wersję, język, jakość i plik, potem w oknie przeglądarki klikasz „Udostępnij”. Kronika odtwarza się sama i zapisuje jako film.
  Nagranie trwa tyle, ile kronika; karta musi być cały czas widoczna. Zmiana rozmiaru okna przerywa film. Działa w Chrome i Edge na komputerze.
  Głos lektora z przeglądarki zwykle się nie nagrywa. Nie zapisuj filmów w folderze projektu – duże pliki nie wejdą na GitHuba.

### Seria „II Wojna Światowa” (etap 22)
- Lista „Kronika” ma pozycję **II Wojna Światowa**. Klik pokazuje 34 rozdziały (numery 0–33) w kolejności, a „Wszystkie kroniki” wraca do głównej listy.
  Rozdział to zwykła kronika: klik odtwarza, ołówek otwiera edytor. Rozdziały bez pliku są szare („w przygotowaniu”).
- Kolejność, tytuły i nazwy plików rozdziałów są w `mapa-historyczna/kroniki/serie.json` (opis pól: `wspolne/kronika/CZYTAJ-MNIE.md`).
- **Ołówek przy „II Wojna Światowa”** (albo „Edytuj całość na jednej mapie”) pokazuje mapę z samymi punktami i strzałkami ze wszystkich
  gotowych rozdziałów. Panel po lewej ma filtr rozdziału i roku, szukanie (też po numerze wpisu, np. `4.2.9`) i opis klikniętego obiektu.
- **Dodaj do głównej mapy** wpisuje obiekt do pliku `mapa-historyczna/dane/obiekty/<rok>.json`. Najpierw pyta o rok, kategorię i państwa
  i pokazuje podobne obiekty, które już są na mapie. Poprzednia wersja pliku trafia do `studio/_kopie/`. Kronika się nie zmienia.
- Punkty rozdziałów są zapisane w kronikach (pole `wlasne`), więc zwykła mapa roku wygląda jak dotąd. Pole `nr` to numer wpisu z projektu.
- **Zakładka „Materiały”** (w tym samym panelu) to lista portretów, zdjęć i nagrań, które trzeba jeszcze wybrać (pole `materialy` w pliku rozdziału).
  Studio szuka ich w Wikimedia Commons. Wybrany portret trafia do wszystkich strzałek i punktów tej osoby, także w innych rozdziałach.
- **Portrety i 52 zdjęcia** dodane 25.12.2026 są zapisane w `studio/kroniki/media/` (pliki `portret-….jpg` i zdjęcia wydarzeń). Pełna lista ze źródłami i poprawkami tekstów: `studio/kroniki/ULEPSZENIA-II-WOJNA.md`.
- Pozostałe zdjęcia, plakaty, filmy i nagrania w rozdziałach są wczytywane prosto z Wikimedia Commons (adres `https://…` w polu `plik`), więc do oglądania
  potrzebny jest internet. Autor i licencja są pod każdym zdjęciem. Plakaty i ulotki mają dopisek „Materiał propagandowy”.

### Serie „I Wojna Światowa” i „Zimna wojna” (25 grudnia 2026)
- **I Wojna Światowa**: 36 rozdziałów (`studio/kroniki/i-wojna-01-….json` do `36`), numery wpisów 121–156 z projektu „Kronika I Wojny Światowej”.
- **Zimna wojna**: 56 rozdziałów (`studio/kroniki/zimna-wojna-01-….json` do `56`), numery wpisów 41–119 z projektu „Kronika Wojen”.
  Nazwa jest umowna: seria obejmuje wojny od 1905 do 2026 r. (Polska, Rosja, Chiny, Korea, Wietnam, Izrael, Zatoka Perska, wojny po 11 września).
- Od 26 grudnia 2026 r. wszystkie 92 rozdziały są też na mapie historycznej (przycisk „Kronika”). Po poprawkach w rozdziale trzeba go opublikować jeszcze raz.
- Obsługa jest taka sama jak w serii „II Wojna Światowa”. Każdy rozdział ma wstęp, części, epilog i quiz.
- Obie serie mają te same dodatki co „II Wojna Światowa”: tablice dowódców, biogramy, cytaty, komentarze historyków, filmy, liczniki, linie, „przed i po”, „tymczasem”, pytania w trakcie, układanie kolejności, grę na mapie i wersję angielską. Listy: `studio/kroniki/ULEPSZENIA-I-WOJNA.md` i `studio/kroniki/ULEPSZENIA-ZIMNA-WOJNA.md`.
- Obiekty są zapisane w kronikach (pole `wlasne`), więc zwykła mapa roku się nie zmienia. Pole `nr` to numer wpisu z projektu, np. `126.1.7`.
- Portrety są w `studio/kroniki/media/portret-os-….jpg`. Zdjęcia wydarzeń wczytują się z Wikimedia Commons, więc do oglądania potrzebny jest internet.
- Front w tych seriach jest policzony z dat zajęcia miast i ma dopisek „linia przybliżona”. Lista: `studio/kroniki/FRONT-I-PLANY.md`.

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
| `plansza` | plansza na środku ekranu (tytuł, podsumowanie) | `tytul`, `podtytul`, `tekst` (`\n` = nowa linia), `czas` (5), `styl`: `czolowka`, `cytat`, `gazeta`, `sily`, `biogram`, `bilans`, `epilog`, `napisy` (pola stylów: początek `wspolne/kronika/kronika-plansze.js`) |
| `porownanie` | plansza porównania dwóch państw z animowanymi paskami | `tytul`, `podtytul`, `czas` (12); automatycznie: `zrodlo: "dane"`, `rok` (1939–1943), `panstwa: ["Niemcy", "ZSRR"]`, `wskazniki: ["silyCow", "samoloty", "czolgi", "artyleria", "pkb"]` (identyfikatory z `potencjal.json`); ręcznie: `zrodlo: "reczne"`, `strony: [{ "nazwa", "kolor" }, …]`, `wiersze: [{ "nazwa", "a", "b", "jednostka" }]`, `zrodloOpis` |
| `zdjecie` | zdjęcie na dużej planszy albo w ramce przy miejscu na mapie | `plik` (np. `studio/kroniki/media/x.jpg`), `tytul`, `podpis`, `zrodlo`, `czas` (7), `pokaz: "mapa"` + `gdzie: [szer, dł]`, `ruch: false` (bez powolnego przybliżania), `link` (strona pliku), `galeria: [{ plik, tytul, podpis, zrodlo, link }]` (kolejne zdjęcia; `czas` liczy się dla każdego), `zblizenie: { x, y, skala }` (miejsce w % zdjęcia), `zaznacz: { x, y, w, h }` (zdanie na skanie, w %) + `cytat` (treść lub tłumaczenie) |
| `film` | krótki film, tak samo jak zdjęcie | jak wyżej oraz `od`, `do` (fragment w sekundach), `dzwiek: false`; bez `czas` = cały film |
| `nagranie` | nagranie dźwiękowe z napisami na planszy (muzyka na ten czas cichnie) | `plik` (np. `studio/kroniki/nagrania/x.wav`), `tytul`, `podpis`, `zrodlo`, `od`, `do` (sekundy), `napisy: [{ "od": 0, "tekst": "…" }]`, `obraz` (zdjęcie zamiast fali dźwięku) |
| `linia` | granica albo linia planu rysowana od początku do końca | `pkt: [[szer, dł], …]`, `tytul`, `data`, `tekst`, `gdzie` (miejsce dymka), `grot: true`, `plan: true` („Co by było, gdyby…”; `planTytul` i `planPodpis` zmieniają napisy na tabliczce), `zrodlo`, `kolor`, `grubosc` (5), `rysowanie` (3,4), `czas` (6), `dymek: false`, `daty`; `umocnienia: 5` = trójkąty wzdłuż linii (linia bunkrów), `strona: 1` albo `-1` = po której stronie |
| `przedpo` | suwak „przed i po” | `srodek`, `zoom`, `czas` (14), `tytul`, `strony: [{ "podpis", "rok", "obiekty": ["id" albo { "id", "kolor", "nazwa", "gdzie", "krycie" }] }, { … }]` |
| `tymczasem` | dwa miejsca naraz | `tytul`, `data`, `czas` (9), `strony: [{ "tytul", "tekst", "data", "srodek", "zoom", "obiekty": ["id"], "front" }, { … }]` |
| `czekaj` | pauza w opowieści | `czas` (2) |
| `wyczysc` | usuwa z mapy wszystko, co narysowała kronika | `zostawObszary: true` – bez obszarów |
| `rok` | zmienia rok mapy (i czyści rysunki kroniki) | `rok`, `tlo` (rok mapy w tle) |

Pola całej kroniki: `tytul`, `opis`, `mapa`, `zestaw` (id gotowego zestawu mapy), `rok`, `tlo` (rok mapy w tle), `muzyka`, `zmianaCzasu` (sekundy dodane do każdej sceny, np. `1` albo `-1`), `czasAuto` (`true` = czas scen z długości tekstu), `rytm` (`true` = przejścia w rytmie muzyki), `dzwiekSymboli` (`true` = cichy dźwięk symboli), `kalendarz` (`true`), `os` (`true` = oś wydarzeń), `dzienWojny` (np. `"1 września 1939"`), `dzienWojnyOpis` (domyślnie „dzień wojny”), `autor`, `nastepna` (nazwa pliku następnej kroniki bez `.json`), `front` (`"1939"` albo `"1941"` – dane z `wspolne/kronika/front-<nazwa>.json`), `zrodla` (`["co | źródło"]`), `muzykaZrodlo` (źródło własnego pliku muzyki), `wlasne` (punkty tylko w kronice: `[{ "id", "typ": "znacznik" | "ruch", "nazwa", "data", "lat", "lng" albo "pkt", "symbol" albo "rodzajRuchu", "kolor", "opis" }]`), `kroki`.
Przy dowolnym kroku: `"rozdzial": true` (nazwa = tytuł kroku) albo `"rozdzial": "nazwa"` – tu zaczyna się rozdział.
Dźwięk przy dowolnym kroku: `muzyka` (rodzaj, plik, `"glowna"` albo `false` = cisza), `efekt`, `odglosy` (`false` = koniec) i `odglosyDalej: true`,
`lektor` (plik nagrania), `lektorTekst` (`""` = lektor milczy).
Czas przy dowolnym kroku: `kalendarz` (data słowami, np. `"4 września 1939"` albo `"6–30 grudnia 1941"`; `false` = ukryty),
`licznik: { "do": 17000, "przed": "ok.", "opis": "żołnierzy" }` (`do` = liczba albo przedział `"100000–170000"`; obiekt, napis i plansza);
przy strzałce `daty: [{ "data": "1 września 1939", "miejsce": "Krojanty", "gdzie": [szer, dł] }]`.
Efekty na mapie: `zeton: "czolg"`, `droga: true`, `okrazenie: { "promien": 45, "gdzie": [szer, dł] }` (km; bez `gdzie` = wokół punktu),
`ostrzal: "artyleria"` albo `"bomby"`, `nalot: { "z": [szer, dł], "ile": 3 }`, `reflektor: true` albo promień w km, `wzor: "paski"`, `"kropki"`, `"kratka"`,
`rzeki: ["Wisła", "San"]`, `snieg: true` / `false`.
Front przy dowolnym kroku: `front: "16 września 1939"` (dochodzi do tej daty), `false` (ukryty od tej sceny), `true` (znowu widoczny).
Strzałka a front: `przesuwaFront`: brak pola = decyduje rodzaj strzałki, `true` / `false` = zawsze / nigdy, `"niemcy"` = zajmuje teren tej stronie
(id z pliku frontu), `"-niemcy"` = odbiera go tej stronie, `"-zsrr,niemcy"` = teren przechodzi od jednej strony do drugiej.
`przesuwaOd`, `przesuwaDo` (0–1) = część trasy, od której i do której strzałka przesuwa front; `szerokoscFrontu` (km) = szerokość zajmowanego pasa.
Znacznik z `przesuwaFront: "strona"` i `szerokoscFrontu` = miasto zajęte w tej scenie bez strzałki. Obszar: `zaStrzalka: true` = koloruje się za strzałką sceny.

- `"kamera"` przy obiekcie: `true` – zawsze przelot do obiektu; `false` – kamera stoi; `"sledz"` – kamera **jedzie za
  rysującą się strzałką** (najpierw przelot do jej początku; `zoom` = przybliżenie w czasie jazdy); brak pola –
  przelot tylko wtedy, gdy obiektu nie widać w całości.
- `"po": sekundy` przy dowolnym kroku – opóźnienie startu w scenie (np. napis pojawia się w połowie przelotu kamery).
- `"zoom"` może być ułamkiem (np. 5,5) – w czasie kroniki mapa przybliża płynnie; po ✕ wraca do pełnych poziomów.
- `"podziel": [1]` przy strzałce – numery punktów trasy (licząc od 0), w których strzałka dzieli się na części;
  `"czesci": [{ "tytul", "data", "tekst", "czas", "rodzajRuchu" }, …]` – dymek i wygląd każdej części (bez pól: tytuł
  „nazwa (1/2)”, data i tekst tylko przy pierwszej części). Podział dzieje się w jednej scenie; żeby między częściami
  pokazać znacznik, użyj odcinków (`odcinek`) w osobnych scenach.
- Przykład: `studio/kroniki/kampania-wrzesniowa-1939.json` – ok. 22 min, 145 scen (w tym zdjęcia, skany dokumentów, portrety dowódców, fragment filmu i nagranie Chamberlaina), tło: granice z 1938 r. (jeszcze z Wolnym
  Miastem Gdańskiem), muzyka „epicka”. Wstęp (Słowacja, Protektorat, Kłajpeda, gwarancje) i 4 rozdziały z notatnika:
  1. Uderzenie i bitwa graniczna, 2. Odwrót i przełamanie, 3. Atak ZSRR, 4. Koniec kampanii. Wszystkie 39 obiektów kategorii „wrzesień” z 1939 i 21 wydarzeń tylko w kronice; 6 strzałek w odcinkach.
- Przykład: `studio/kroniki/barbarossa-1941.json` – ok. 18,5 min, 143 sceny (w tym zdjęcia, portrety dowódców, nagranie Stalina), tło: granice z końca 1940 r., muzyka „marsz wojenny”.
  Plansza tytułowa, porównanie sił Niemiec i ZSRR, potem części: Grupa Armii „Północ” (najpierw Litwa i Łotwa, potem
  ofensywa ku Leningradowi), „Środek” (kleszcze pod Mińskiem i Smoleńskiem), „Południe” (Wołyń, Besarabia, Humań), front
  fiński, Kijów i Odessa, Leningrad, Krym i Donbas, Karelia Wschodnia, operacja „Tajfun” (korona w Moskwie), kontrofensywa,
  na koniec obszar okupacji i porównanie strat. Wszystkie 59 obiektów wojny niemiecko-radzieckiej 1941 i 9 obiektów frontu fińskiego;
  14 długich strzałek opowiedzianych odcinkami (każdy z własnym wyglądem), między nimi znaczniki bitew; w każdej części
  kolejność chronologiczna. Teksty dymków to krótkie streszczenia opisów obiektów (przy części – pierwsze zdania opisu).

### Zdjęcia i filmy w kronice (etap 10e)
- **Pliki:** wrzuć je do folderu `studio/kroniki/media/` – zdjęcia JPG, PNG, WebP; filmy MP4 albo WebM (najlepiej krótkie, do 1 min).
- W edytorze kroniki: **Inna scena** → **Zdjęcie** albo **Film** → wybierz plik z listy (pod nią miniatura), wpisz tytuł, podpis i źródło
  (autor, archiwum, licencja).
- **Pokaż:** „dużo – plansza na środku” albo „przy miejscu na mapie” (ramka przy punkcie; miejsce wskazujesz przyciskiem albo
  przeciągasz znak na mapie).
- Zdjęcie na planszy i na mapie powoli się przybliża (można wyłączyć). Klik w zdjęcie otwiera kartę z podpisem i źródłem.
- Film trwa tyle, ile ma plik; pola „Od sekundy” / „Do sekundy” wybierają fragment. Pauza kroniki zatrzymuje też film.
  Gdy film ma dźwięk, muzyka kroniki na ten czas cichnie; dźwięk filmu można wyłączyć w kroku.
- Publikacja kopiuje zdjęcia i filmy do `mapa-historyczna/kroniki/media/`, „Usuń z mapy” je usuwa (gdy nie używa ich inna kronika).
- Używaj tylko plików, które wolno publikować (domena publiczna, Creative Commons), i zawsze wpisuj źródło.

### Kronika na mapie (etap 10d)
Kronika ze studia może pojawić się na prawdziwej **mapie historycznej** – tylko ta, którą świadomie opublikujesz.
- **Zestaw na mapie** (zakładka „Publikacja”) – gotowy zestaw mapy (panel „Zestawy”), do którego kronika
  należy, np. „Kampania Wrześniowa”. Po publikacji w rozwiniętym zestawie na mapie jest przycisk **▶ Kronika**.
- **Opublikuj na mapie** (zakładka „Publikacja”) – najpierw zapisuje kronikę, potem pokazuje podgląd zmian
  i listę plików mapy, które się zmienią. Po „Opublikuj” studio zapisuje:
  - `mapa-historyczna/kroniki/<nazwa>.json` – kopia kroniki **bez pola „Opis”** (to notatka tylko dla Ciebie),
  - `mapa-historyczna/kroniki/spis.json` – lista kronik mapy (tytuł, rok, zestaw, liczba scen, czas, data publikacji),
  - `mapa-historyczna/kroniki/muzyka/<plik>` – kopia Twojej muzyki (gdy kronika gra własny plik MP3),
  - kopie nagrań archiwalnych i nagrań lektora użytych w kronice.
  Poprzednie wersje trafiają do kopii zapasowych (`studio/_kopie`).
- **Stan** w ramce: „nieopublikowana”, „opublikowana (data) – na mapie jest ta sama wersja” albo „na mapie jest starsza
  wersja” – wtedy **Opublikuj nową wersję** podmienia ją. Zmiany w studiu nie trafiają na mapę same.
- **Usuń z mapy** – kronika znika z mapy (plik, wpis w spisie i nieużywana muzyka – z kopią zapasową); kronika w studiu zostaje.
  Usunięcie kroniki w studiu (🗑) nie zdejmuje jej z mapy – najpierw „Usuń z mapy”.
- Lista kronik w studiu pokazuje **✓ na mapie** przy opublikowanych.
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
| `js/kronika-edytor.js` | edytor kroniki: lista scen po lewej i duże okno sceny po prawej, własne punkty i strzałki, podział strzałki, zapis, cofanie, publikacja na mapie |
| `js/kronika-seria.js` | cała seria kronik na jednej mapie i „Dodaj do głównej mapy” |
| `js/na-mape.js` | wpisanie punktu albo strzałki kroniki do pliku mapy historycznej (pytanie, podobne obiekty, kopia zapasowa) |
| `js/kronika-ikony.js`, `js/panel-rozmiar.js`, `js/kronika-os.js` | złote ikony edytora, zmiana szerokości okien, oś czasu |
| `js/kronika-pola.js`, `js/kronika-okna.js`, `js/kronika-narzedzia.js` | formularze wykresów i nauki, okna narzędzi, szablony, szkice, kontrola, statystyki i wersje |
| `js/kronika-os.js`, `js/kronika-miniatury.js` | oś czasu scen i miniatury kroków |
| `js/kronika-film.js` | nagranie kroniki do pliku wideo |
| `js/commons.js` | szukanie i pobieranie zdjęć z Wikimedia Commons (tylko wolne licencje) |
| `../wspolne/kronika/` | odtwarzacz kroniki wspólny dla studia i mapy: `kronika.js`, `kronika-muzyka.js`, `kronika-dzwieki.js`, `kronika-lektor.js`, `kronika-czas.js`, `kronika-plansze.js`, `kronika-zdjecia.js`, `kronika-front.js`, `kronika-plan-frontu.js`, `kronika-zajecie.js`, `kronika-sceny.js`, `kronika-symbole.js`, `kronika-rysunki.js`, `kronika.css` (opis plików: `wspolne/kronika/CZYTAJ-MNIE.md`) |
| `kroniki/` | Twoje kroniki (`*.json`) – przykłady: `barbarossa-1941.json`, `kampania-wrzesniowa-1939.json`; `kroniki/muzyka/` – Twoje pliki muzyki (MP3), `kroniki/media/` – zdjęcia i filmy, `kroniki/nagrania/` – nagrania archiwalne, `kroniki/lektor/` – nagrania lektora |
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
- [x] 11 Wygodne oglądanie: rozdziały, prędkość, link do sceny, wznowienie, automatyczny czas scen, licznik tekstu; krótsze dymki w obu kronikach
- [x] 12 Muzyka zmieniana w trakcie, efekty i odgłosy, przejścia w rytmie, lektor, nagrania archiwalne z napisami
- [x] 13 Kalendarz, oś wydarzeń, daty na strzałkach, rosnące liczniki; kampania wrześniowa: wstęp i 4 rozdziały
- [x] 13b 19 wydarzeń z notatnika tylko w kronice (czekają na opisy z PDF)
- [x] 14 Plansze: czołówka, cytat, gazeta, siły stron, biogram, bilans, epilog, napisy końcowe, „Następna kronika”
- [x] 15 Zdjęcia i dokumenty: galeria, zbliżenie, skan z podświetlonym zdaniem, portret w dymku, sepia, szukanie w Wikimedia Commons
- [x] 16 Animacje na mapie: okrążenia, reflektor, żetony, droga ewakuacji, rzeki, ostrzał i naloty, zima, wzory; prędkości 0,5–2×, ustawienia kroniki, podgląd całej kroniki w edytorze
- [x] 17 Front i granice: przesuwający się front, linia z 28 września, suwak „przed i po”, „Tymczasem…”, „Co by było, gdyby…”
- [x] 18 Liczby i wykresy: licznik ludności, znaki kopalń i fabryk, wykresy na planszach, porównanie wielu państw
- [x] 19 Praca w studiu: szablony, szkice z zestawu i z tekstu, sceny z innej kroniki, oś czasu, miniatury, kontrola, statystyki, wersje, wersja skrócona
- [x] 20 Lekcja i nauka: pytania, quiz, gra na mapie, układanie kolejności, słowniczek, komentarze historyków, tryb lekcji, karta pracy
- [x] 21 Telefon, wersja angielska, nagranie filmu
- [ ] 22 Seria „II Wojna Światowa”: zakładka z rozdziałami, mapa wszystkich punktów z kronik, „Dodaj do głównej mapy”; rozdziały powstają po kolei (gotowy: 4)
