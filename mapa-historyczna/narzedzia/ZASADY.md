# Zasady budowy roku na mapie historycznej

Plik dla człowieka i dla Claude'a. Zasady stałe – nie trzeba ich powtarzać w prompcie. Stan bieżącej pracy: [STAN.md](STAN.md).

## Układ plików

| Co | Gdzie |
|---|---|
| Indeks (kategorie, państwa, kształty, spis plików lat) | `dane/obiekty.json` |
| Obiekty roku | `dane/obiekty/<rok>.json` |
| Źródła do importu (tekstowe, zwarte) | `zrodla/<rok>/` |
| PDF kalendarium | `zrodla/Kalendarium_<rok>.pdf` (poza gitem) |
| Słownik miejsc (nazwa → współrzędne), rośnie z roku na rok | `zrodla/miejsca.json` |
| Wpisy wyciągnięte z PDF (robocze) | `narzedzia/robocze/wpisy-<rok>.json` |
| Kopie zapasowe przed każdą zmianą | `dane/_kopie/RRRR-MM-DD-przed-<nazwa>/` |

## Przebieg roku (etapy; po każdym `sprawdz.js`)

1. **PDF → wpisy**: `node mapa-historyczna/narzedzia/pdf-wpisy.js "<plik.pdf>" <rok>`; PDF z kilkoma latami: zakres `2001-2005` (osobny plik wpisów na rok, wspólna numeracja), `--akapity` zachowuje podział opisu na akapity
2. **Indeks**: `zrodla/<rok>/kategorie.txt` (`id | nazwa | opis | nadrzedna`) i ewentualnie `panstwa.txt` (`Nazwa | kod;kod`) → `node …/indeks-roku.js <rok>`
3. **Wpisy z dokumentu** (znaczniki oraz ruchy i deportacje z PDF): `zrodla/<rok>/znaczniki.txt` → `node …/import-znacznikow.js <rok>` (najpierw `--sucho`)
4. **Własne obiekty** (ruchy, deportacje, własne znaczniki): `zrodla/<rok>/ruchy.txt` → `node …/import-ruchow.js <rok>`; typ linii `ruch` / `dep` / `zn` (dla `zn` w polu „strona” symbol koloru albo puste)
5. **Warstwa terytorialna (obszary)**: `node …/kopiuj-obszary.js <rok-1> <rok>`, potem poprawki z `zrodla/<rok>/obszary.txt` (`usun <id>` / `edytuj <id> {json}` / `dodaj {json}`) i nowe kształty w `zrodla/<rok>/ksztalty.json`
6. **Kontrola**: `node …/sprawdz.js <rok> --geometria` – musi dać „Bez błędów”; ostrzeżenia (UWAGA) przejrzeć. `--geometria` liczy obrysy obszarów jak silnik mapy (pusty obrys = błąd).

Kategorie w plikach źródłowych podaje się bez roku (`front-wschodni` → `front-wschodni-<rok>`); jeśli wersji rocznej nie ma, używana jest kategoria wspólna (np. `psz`, `imp-gb`, `wolna-francja`).
7. Obejrzeć rok w przeglądarce (`mapa-historyczna/index.html`).

Wszystkie skrypty są powtarzalne (idempotentne) – ponowne uruchomienie zastępuje obiekty, nie dubluje.

## Ruchy wojsk i deportacje w PDF

Wpis w kalendarium może być ruchem albo deportacją: wystarczą trzy dodatkowe pola (każde od nowej linii, jak `Nazwa:`):

```
Nazwa: Operacja wiślańsko-odrzańska
Data: 12 stycznia – 3 lutego 1945
Typ: Ruch wojsk
Strona: ZSRR
Trasa: Warszawa > Poznań > Kostrzyn nad Odrą
Opis: (dowolnie długi, trafia na mapę 1:1)
```

- `Typ:` – `Ruch wojsk` (też: Ofensywa, Operacja, Natarcie, Desant, Odwrót) albo `Deportacja` (też: Wysiedlenie, Wypędzenie, Przesiedlenie, Marsz śmierci, Ewakuacja, Wywózka). Bez pola `Typ` wpis jest zwykłym znacznikiem, a `Miasto/region` nie jest potrzebne przy ruchu.
- `Strona:` – kto wykonuje ruch/deportację; musi być kluczem z `zasady.json` → `koloryStron` (np. ZSRR, Niemcy, USA, Wielka Brytania, Polska, Japonia). Kolor strzałki wynika ze strony.
- `Trasa:` – miejsca po kolei, rozdzielone `>` albo `→`. Nazwy ze słownika `zrodla/miejsca.json` wystarczą; nowe miejsca Claude uzupełnia współrzędnymi w `znaczniki.txt` (3. pole, np. `Seelow@52.53,14.38`).
- W `znaczniki.txt` taki wpis ma zwykłą linię `nr | kategoria | | państwa`; 3. pole puste = trasa z PDF, z `>` = własna trasa, 5. pole = inna strona albo `#kolor`. Kilka strzałek z jednego wpisu: `nr.dopisek`.
- Ruch/deportacja z PDF dostaje `zrodloInformacji: "dokument-<rok>"` – opis bez limitu zdań, `import-ruchow.js --czysc` go nie usuwa.

## Opisy

- **Wpisy z dokumentu** (`zrodloInformacji: "dokument-<rok>"`, znaczniki, ruchy i deportacje): nazwa, data i opis **1:1 z PDF**. Nie przepisywać z własnej wiedzy. Wpis z kilkoma miejscami → kilka znaczników: `nr.Miejsce` w `znaczniki.txt` (nazwa „<Nazwa> – <Miejsce>”).
- **Własne ruchy, deportacje i znaczniki** (bez `zrodloInformacji`): opis maks. **3 zdania** (limit w `zasady.json`; sprawdza `sprawdz.js`).
- **Obszary**: każdy ma opis maks. 3 zdania. Po `kopiuj-obszary.js` przejrzeć opisy, które nadal wspominają stary rok (skrypt pokazuje ich liczbę; `--pokaz-przestarzale` wypisuje je).
- Nie zostawiać pustych kategorii (`sprawdz.js` ostrzega).
- **Terytoria zdobyte i utracone w ciągu roku**: obiekt `typ: obszar` z `"utracone": true`, `"wzor": "pasy"`, kolor fioletowy `#8e24aa`, bez pola `rodzaj` (nie zmienia granic z końca roku), kategoria `zdobyte-utracone-<rok>`. Legenda ma dla nich osobną sekcję. Zasięgi rysować schematycznie (`geo` z `przytnij`/`odejmij`) i tak to opisać. Przykłady: `utracone-*-1939` w `1939.json`.
- **Państwa nieuznane i obszary de facto** (od 2026-12-17, na prośbę użytkownika – wyjątek od zasady „bez nieuznanych separatyzmów”): obiekt `typ: obszar` z `"nieuznane": true`, `"wzor": "pasy"`, `"kolor": "#e53935"` (czerwony), `"kolor2": "#fdd835"` (żółty), bez pola `rodzaj` (obszar zostaje częścią państwa z mapy bazowej), kategoria `nieuznane`. Legenda ma dla nich osobną sekcję. Lista terytoriów i lat jest w `robocze/nieuznane/nieuznane.js` (CZYTAJ.md obok) – nowe terytorium dopisywać tam i uruchomić skrypt.
- **Rok podzielony na kwartały** (obecnie żaden – podział 1939 usunięto 2026-12-06): wzorcem jest plik całego roku (w indeksie `"kwartal": 0`); po edycji obiektów uruchom `node mapa-historyczna/narzedzia/synchronizuj-kwartaly.js 1939` (najpierw z `--sucho`), który przepisze zmiany do plików `1939-I … IV.json`. Nowe obiekty: `--nowe`, usunięte: `--usun`.

## Kolory

- **Ruchy**: stały kolor strony we wszystkich latach – `zasady.json` → `koloryStron` (np. Niemcy #ffd600, ZSRR #ff1744, Wielka Brytania/Francja/Kanada… #00e5ff, USA #e040fb, Polska #ffffff, Japonia #ff6d00). Nowa strona = dopisać do `zasady.json`. Grubość: ruch 5, deportacja 4.
- **Znaczniki** mają kolor głównego tematu wydarzenia. Represje, prowokacje i zbrodnie mają kolor `#367ef2`, dyplomacja i porozumienia `#ffd740`, opór i Polska Walcząca `#69f0ae`, działania zbrojne `#ff5252`, wydarzenia na morzu `#40c4ff`, katastrofy i klęski `#ffab40`, nauka i technika `#ea80fc`, kultura i sport `#80cbc4`, a gospodarka i surowce `#d4e157`. W 5. polu `znaczniki.txt` można podać nazwę koloru z `zasady.json` lub kod `#rrggbb` z legendy. Puste pole wybiera kolor domyślny kategorii.
- **Legenda** (⚙ Ustawienia → Legenda) liczy się sama z danych: kolory ruchów i deportacji opisuje polem `strona`, kolonii i marionetek – `zaleznyOd`. Tylko opisy kolorów znaczników są w indeksie: `dane/obiekty.json` → `legenda.znaczniki` (`"#rrggbb": "opis"`); nowy kolor znacznika dopisz tam i w `zasady.json` (`sprawdz.js` ostrzega o kolorze bez opisu). Ta sama strona = ta sama nazwa w polu `strona` (inaczej legenda pokaże dwie pozycje).
- **Wygląd znacznika** (symbol zamiast kółka, np. `"symbol": "bitwa"`, opcjonalnie `"rozmiar": 1.35`): dopisuje go ręcznie użytkownik – instrukcja i lista kluczy w `wspolne/SYMBOLE.md`. Skrypty go nie nadają, ale przy ponownym imporcie przenoszą `symbol` i `rozmiar` na nową wersję obiektu o tym samym id; `sprawdz.js` sprawdza klucz i rozmiar. Nie nadawać symboli istniejącym znacznikom z własnej inicjatywy – wyjątek: gdy użytkownik sam o to poprosi (jak 2026-12-13, patrz „Wielkość znaczników i grubość ruchów” niżej).
- **Symbol i rozmiar przy imporcie** (od 2026-12-24): `znaczniki.txt` może mieć 6. pole (symbol) i 7. pole (rozmiar) – wypełniać tylko, gdy użytkownik o to poprosił; wygląd zmieniony później ręcznie ma pierwszeństwo przy ponownym imporcie.
- **Rodzaj ruchu wojsk** (wzór linii i grot strzałki, np. `"rodzajRuchu": "odwrot"`): pole opcjonalne w obiektach `"typ": "ruch"`, ustawiane ręcznie przez użytkownika – klucze i instrukcja w `wspolne/ruchy.js` i `wspolne/RUCHY.md`. Skrypty go nie nadają, ale przy ponownym imporcie przenoszą go na nową wersję obiektu o tym samym id; `sprawdz.js` sprawdza klucz.
- **Wielkość znaczników i grubość ruchów** (2026-12-13, na prośbę użytkownika: „dopasuj do wydarzeń typ symboli oraz wielkość”): narzędzie `robocze/dopasuj-wyglad.js [rok|od-do] [--sucho]` czyta decyzje z `robocze/wyglad/<rok>.json` (format w nagłówku skryptu) i zapisuje je w `dane/obiekty/<rok>.json`; jest idempotentne i niczego nie zmienia poza `symbol`, `rozmiar`, `rodzajRuchu`, `grubosc`. Skala znaczników (`rozmiar`): **1.75** – wydarzenia przełomowe (ok. 2–5 w roku), **1.35** – strategiczne / państwowe (ok. 10–15 %), **1** – zwykłe (pole usunięte), **0.75** – lokalne, poboczne, administracyjne, kulturalne (ok. 20–35 %). Przy wydarzeniu z kilkoma znacznikami główny (kotwica) jest większy, reszta o stopień mniejsza. Skala ruchów (`grubosc`): 8 – front / grupa armii / wielka inwazja (kilka w roku), 6 – armia, duży desant, 5 – domyślna, 4 – mniejsze, 3 – rajd, operacja specjalna, mały odwrót; deportacje: 10 ≥ 2 mln osób, 8 ≥ 300 tys., 6 – 100–300 tys., 5 – 30–100 tys., 4 domyślnie, 3 – poniżej 5–10 tys. Wojskowy odwrót = `odwrot` / `odwrot-walczacy`, pokojowe wycofanie = `ewakuacja`. Po tej zmianie nowe obiekty nadal dostają wygląd tylko na prośbę użytkownika; `zachowajWyglad` przenosi teraz także `grubosc` ruchów i deportacji przy ponownym imporcie.

## Obszary i granice (warstwa terytorialna)

- **Specjalny status (obiekt `obszar`) tylko dla: okupacji i aneksji, państw satelickich i marionetkowych, kolonii, protektoratów, mandatów, terytoriów zamorskich i zarządów ONZ.** Nie dodawać stref wpływów, NATO/UE/sojuszy, terytoriów spornych, autonomii, separatystów bez obcej okupacji, stref wojny domowej ani nakładek na państwa niepodległe (decyzja użytkownika z 2026-12-10). Połączenia i rozpady państw poprawia się w mapach bazowych przez [popraw-mapy-bazowe.js](popraw-mapy-bazowe.js), nie nakładką.
- Mapy bazowe `granice/<rok>.json` (kody Gleditsch-Warda; kształty wspólne dla wielu lat są w `granice/ksztalty/`, odczyt i zapis w skryptach tylko przez `narzedzia/granice.js`) **ignorują okupacje** – okupacje, aneksje i marionetki trzeba wycinać obiektami `obszar` (`geo: {gw, przytnij, odejmij}`), liczonymi w przeglądarce Turfem.
- Stan obszarów = **31 grudnia danego roku**; id i kategoria z końcówką `-<rok>`.
- `rodzaj`: `aneksja` (całe państwo, fiolet), `okupacja` (niebieski #1e88e5), `czesc` (aneksja terytorialna, szary); `wladcaGw` = okupant/aneksjonista (silnik scala obszar z jego terytorium), `panstwoGw` = państwo, którego dotyczy. Marionetki (kropki) i kolonie (pasy) nie są scalane. Okupowane Chiny (Mandżukuo, Mengjiang, reżim Wanga) = `okupacja` (wladcaGw 740, panstwoGw 710).
- **Pułapka 1945**: mapa bazowa dzieli Niemcy (255) na 260/265 – obiekty z `gw: 255` muszą wskazywać nowe kody (sprawdz.js zgłosi to jako błąd).
- Kształty pomocnicze (np. linie frontu) trzymane są w `dane/obiekty.json` → `ksztalty`; nowe przez `zrodla/<rok>/ksztalty.json` (nazwa → punkty [szer, dł]) i `indeks-roku.js`.

## Tryb z ChatGPT (oszczędność limitu Claude'a)

Pliki źródłowe roku (`obszary.txt`, `ruchy.txt`, `ksztalty.json`, dodatki do kategorii/państw/stron) może przygotować ChatGPT. Instrukcja dla użytkownika: [INSTRUKCJA-CHATGPT.md](INSTRUKCJA-CHATGPT.md); prompt formatu: [chatgpt-prompt.txt](chatgpt-prompt.txt); skrypty: `eksport-dla-chatgpt.js <rok>` (dane dla ChatGPT) i `wczytaj-odpowiedz.js <rok> <plik> [--dopisz] [--ponownie]` (rozdziela odpowiedź na pliki i uruchamia potok). Gdy użytkownik napisze „sprawdź i dopracuj <rok>”: uruchom `sprawdz.js <rok> --geometria`, przejrzyj fakty i kształty, popraw błędy i dopisz „Decyzje terytorialne 31.12.<rok>” do STAN.md (zasila sekcję 4 danych na następny rok). Zmiana formatu plików źródłowych wymaga aktualizacji `chatgpt-prompt.txt`.

## Zasady pracy (oszczędność)

- Skrypty robią wszystko, co powtarzalne. Claude'owi zostaje tylko to, czego skrypt nie zna: współrzędne nowych miejsc, decyzje o zmianach terytorialnych, własne opisy.
- Tekst z PDF nie przechodzi przez rozmowę – czyta go `pdf-wpisy.js`.
- Nie rozszerzać istniejących obiektów na kolejne lata z własnej inicjatywy – tylko na polecenie.
