# Informacje o państwach – instrukcja

Kliknięcie państwa na mapie historycznej i historyczno-gospodarczej (bez wybranego narzędzia edytora) otwiera okno z informacjami o nim – to samo okno, które pokazuje opis obszaru, znacznika czy ruchu wojsk. Treść okna pochodzi z pliku `mapa-historyczna/dane/panstwa.json` (mapa historyczna) albo `mapa-historyczna/dane/panstwa-gospodarcza.json` (mapa historyczno-gospodarcza, na razie pusty). Dopóki państwo nie ma wpisu na dany rok, okno pokazuje jego nazwę z mapy i napis „Brak informacji o tym państwie”.

Wpis może mieć **zakładki**: pierwszy widok („Ogólne”) i kolejne karty u góry okna, między którymi się przełącza. Nowo kliknięte państwo zawsze otwiera się na pierwszym widoku; przy zmianie roku wybrana zakładka zostaje.

**Rok 2001 dodany z kart państw (PDF od użytkownika): `panstwa-2001.js`, klucze `karty01-N`, 171 wpisów (karta „Jugosławia” = kod 345; Czarnogóra, Serbia, Kosowo, Sudan Południowy i Timor Wschodni „nie istniało” – pominięte, więc Timor 860 na mapie 2001 nie ma wpisu).**

**Rok 2006 dodany z kart państw (PDF od użytkownika): `panstwa-2006.js`, klucze źródeł `karty06-N`, 173 wpisy (bez karty „Serbia i Czarnogóra”, której nie ma na mapie; strony „Kosowo” i „Sudan Południowy” – „nie istniało” – pominięte).**

**Rok 2005: `panstwa-2005.js`, klucze `karty05-N`, 172 wpisy (Serbia i Czarnogóra = kod 345; Kosowo i Sudan Południowy nie istniały).** **Lata 2026–2009 są wypełnione (rok 2009: `panstwa-2009.js`, klucze `karty09-N`, 174 państwa – bez Sudanu Południowego)**; **Lata 2026–2012 były wypełnione (rok 2012: `panstwa-2012.js`, klucze `karty12-N`; rok 2013: `panstwa-2013.js`, klucze `karty13-N`; rok 2014: `panstwa-2014.js`, klucze `karty14-N`; rok 2015: `panstwa-2015.js`, klucze `karty15-N`)**; **dawniej: 2026–2016 (rok 2016: `panstwa-2016.js`, klucze źródeł `karty16-N`, jak 2017–2018)**; szczegóły dla 2018–2026: (rok 2018: `panstwa-2018.js`, klucze źródeł `karty18-N`, karta „Macedonia” przypisana do Macedonii Północnej) dla 175 państw (zakładki Ogólne, Polityka, Ludność, Gospodarka, Geografia; bez pola „Część świata”). Lata 2025, 2024, 2023, 2022, 2021, 2020 i 2019 pochodzą z kart państw (PDF od użytkownika) i są przepisane dosłownie skryptami `panstwa-2025.js`, `panstwa-2024.js`, `panstwa-2023.js`, `panstwa-2022.js`, `panstwa-2021.js` i `panstwa-2020.js` i `panstwa-2019.js` (źródła 2019 mają klucze `karty19-N`, 2020 –`karty20-N`, 2024 mają klucze `karty24-N`, 2023 – `karty23-N`, 2022 – `karty22-N`, 2021 – `karty21-N`); 22 państw z kart (mikropaństwa, Palestyna) nie ma na mapie, więc nie mają wpisów. Wpisy tworzą skrypty `panstwa-2022.js`, `panstwa-2023.js`, `panstwa-2024.js`, `panstwa-2025.js` i `panstwa-2026.js` w `mapa-historyczna/narzedzia/robocze/panstwa/` – poprawki wprowadza się w skryptach, bo ponowne uruchomienie nadpisuje wpisy danego roku (wpisy innych lat zostają, zapis robi `zapisz-panstwa.js`).

W oknie jest też przycisk „🔍 Przybliż do państwa” (dawniej samo kliknięcie państwa przybliżało mapę). Okno zamyka ✕, klawisz Esc albo kliknięcie poza nim. Po zmianie roku otwarte okno pokazuje wpis dla nowego roku; jeśli państwa w tym roku nie ma na mapie, okno się zamyka.

---

## 1. Szablon do skopiowania

Wpisy wkleja się w pliku `panstwa.json` między klamry pola `"panstwa"`:

```json
{
  "wersja": 2,
  "zrodla": {
    "gospodarka": "Opis źródła wspólny dla wielu państw."
  },
  "panstwa": {
    "290": [
      {
        "od": 1918, "do": 1938,
        "nazwa": "II Rzeczpospolita",
        "dane": [
          ["Stolica", "Warszawa"],
          ["Ustrój", "republika"],
          ["Ludność", 34800000],
          ["Języki", ["polski", "ukraiński", "jidysz"]]
        ],
        "opis": "Pierwszy akapit opisu.\n\nDrugi akapit opisu.",
        "zrodlo": "Skąd pochodzą dane pierwszego widoku.",
        "zakladki": [
          {
            "nazwa": "Gospodarka",
            "dane": [["Waluta", "złoty"], ["Główne gałęzie", ["rolnictwo", "górnictwo"]]],
            "opis": "Tekst pod tabelką tej zakładki.",
            "zrodlo": "@gospodarka"
          }
        ]
      },
      {
        "od": 1945, "do": 1989,
        "nazwa": "Polska Rzeczpospolita Ludowa",
        "opis": "Opis dla lat 1945–1989."
      }
    ],
    "230": [
      { "nazwa": "Hiszpania", "opis": "Wpis bez lat obowiązuje w każdym roku." }
    ]
  }
}
```

---

## 2. Pola

| Pole | Co oznacza |
|---|---|
| klucz (np. `"290"`) | Kod państwa na mapie: pole `id` w plikach `mapa-historyczna/lata/<rok>.geojson` (kod Gleditscha-Warda, np. 290 = Polska, 255 = Niemcy, 365 = Rosja / ZSRR, 2 = USA). |
| `od`, `do` | Lata, w których wpis obowiązuje (włącznie). Bez `od` – od początku, bez `do` – do końca. |
| `nazwa` | Nagłówek okna. Bez tego pola nagłówkiem jest nazwa z mapy (angielska, ta sama co w dymku nad państwem). |
| `dane` | Lista par `["etykieta", wartość]` pokazywana jako tabelka pod nagłówkiem. Wartość to tekst, liczba (zapisywana po polsku: `34 800 000`) albo lista (łączona przecinkami). Para z pustą wartością jest pomijana. |
| `opis` | Tekst pod tabelką. Pusta linia (`\n\n`) rozdziela akapity. |
| `zrodlo` | Drobny wiersz „Źródła: …” na dole widoku. Tekst albo odwołanie `"@klucz"` do pola `zrodla` na początku pliku (jeden opis źródeł dla wielu państw). |
| `zakladki` | Lista dodatkowych kart: `{ "nazwa", "dane", "opis", "zrodlo" }` – pola jak wyżej. Gdy wpis ma zakładki, u góry okna pojawia się pasek kart; pierwsza („Ogólne”) pokazuje pola `dane`, `opis` i `zrodlo` samego wpisu. Zakładka bez nazwy albo bez treści jest pomijana. |
| `nazwaZakladki` | Inna nazwa pierwszej karty niż „Ogólne” (opcjonalnie). |
| `wykres` | W zakładce: wykres kołowy nad tabelką, `{ "tytul": "Udział w PKB (2025)", "jednostka": "%", "czesci": [["Rolnictwo", 2.5], ["Przemysł", 25.8]], "reszta": "podatki netto od produktów" }`. Przy `"%"` brakująca do 100 część jest szarym wycinkiem o nazwie z `reszta`. Legenda obok koła podaje wartości z pliku. Najwyżej 7 kolorowych części. |

### Zakładka typu „handel”

Zakładka `{ "nazwa": "Handel", "typ": "handel", "zrodlo": "@handel" }` nie ma pól `dane` – jej treść rysuje silnik z plików handlu (Atlas of Economic Complexity), o ile mapa ma opcję `handel` (folder z plikami). Pokazuje przełącznik Eksport | Import, sumę („Ogółem”), 10 głównych towarów (kod HS, 4 cyfry), a po kliknięciu towaru – 10 partnerów z paskami, wartością i udziałem oraz wiersz „pozostałe kraje”. Rok bierze z osi czasu; po ostatnim dostępnym roku pokazuje ostatni z dopiskiem „(dane z roku X)”, przed pierwszym – „brak danych”. Bez opcji `handel` (np. na mapie historycznej) taka zakładka jest pomijana.

Treść zakładki to wykres kołowy 7 największych towarów (reszta w szarym wycinku „pozostałe towary”) i lista 10 towarów z kolorowymi znacznikami; kliknięcie towaru albo wycinka rozwija koło i listę partnerów. Gdy rok na osi jest późniejszy niż ostatni plik, nad danymi jest wyraźne ostrzeżenie „Dane z X r., nie z Y r.”.

**Nowe lata z Atlasu:** plik `hs92_country_country_product_year_6_<od>_<do>.csv` z Harvard Dataverse (doi:10.7910/DVN/T4CHWJ) przelicza `node mapa-historyczna/narzedzia/robocze/panstwa/handel-z-atlasu.js <plik.csv>` (lata, które mają już plik, pomija bez `--nadpisz`); potem `handel-indeks.js`.

Mapa historyczno-gospodarcza: `handel: 'dane/handel/'` (folder `mapa-historyczno-gospodarcza/dane/handel/`, ścieżka liczona od tej mapy). Folder zawiera pliki `handel-<rok>.json` (nie edytować) i `indeks.json` z listą lat i przypisaniem kod mapy → ISO3 na każdy rok. **Dodanie roku:** skopiuj `handel-<rok>.json` do folderu i uruchom `node mapa-historyczna/narzedzia/robocze/panstwa/handel-indeks.js` – skrypt przebuduje indeks i wypisze państwa bez danych oraz kraje bez pola na mapie. Kod mapy dostaje ISO3 tylko wtedy, gdy ten kraj jest w pliku danego roku; kody historyczne (np. Jugosławia 345) są w tabeli `HISTORIA` w skrypcie.

Każde pole jest opcjonalne. Państwo może mieć kilka wpisów na różne lata – okno pokazuje **pierwszy** wpis, którego lata obejmują rok ustawiony na osi czasu. W latach bez pasującego wpisu okno pokazuje „Brak informacji o tym państwie”.

Tekst jest pokazywany dosłownie – znaczniki HTML nie działają.

---

## 3. Ustawienia mapy

Okno włącza opcja `panstwa` w pliku `index.html` mapy:

```js
panstwa: 'dane/panstwa.json',
```

Każda mapa ma własny plik: historyczna `dane/panstwa.json`, historyczno-gospodarcza `dane/panstwa-gospodarcza.json` (ten sam format; karty Ogólne/Gospodarka/Struktura/Handel/Zasoby generuje `narzedzia/robocze/panstwa/gospodarcza.js` z panstwa.json, brakujące pola mają „brak danych”). Żeby mapa historyczno-gospodarcza pokazywała te same informacje co historyczna, wystarczy w `mapa-historyczno-gospodarcza/index.html` zmienić ścieżkę na `DANE + 'dane/panstwa.json'`. Usunięcie opcji `panstwa` wyłącza okno – kliknięcie państwa znów tylko przybliża mapę.

---

## 4. Wpisy na rok 2026 – skąd są dane

| Co | Źródło |
|---|---|
| nazwa skrócona i pełna, stolica, języki | Komisja Standaryzacji Nazw Geograficznych, „Urzędowy wykaz nazw państw i terytoriów niesamodzielnych”, wyd. VIII (2025) z aktualizacjami nr 1 i 2 z 2026 r. |
| głowa państwa, szef rządu | lista Służby Protokołu ONZ z 1 grudnia 2026 r.; zmiany, których lista nie zawiera, sprawdzone osobno (stan na 15 grudnia 2026 r.) |
| ustrój, data niepodległości, granice, linia brzegowa, wysokości, strefa czasowa | CIA World Factbook, wydanie archiwalne (publikację zamknięto w lutym 2026 r.; dane ze stycznia 2026 r.) |
| ludność, gospodarka, powierzchnia, użytkowanie ziemi, wojsko | Bank Światowy, World Development Indicators (ostatnia dostępna wartość, rok w nawiasie); Tajwan – Międzynarodowy Fundusz Walutowy |
| waluta | ISO 4217, polskie nazwy według tabel kursów NBP |
| polska pisownia nazwisk, polskie nazwy szczytów, numer kierunkowy | Wikidata |

Wpisy mają `"od": 2026, "do": 2026`, więc w latach bez wpisów okno nadal pokazuje „Brak informacji”. Dziewięć terytoriów zależnych, które na mapie 2026 są osobnymi polami (Portoryko, Gwadelupa, Martynika, Gujana Francuska, Reunion, Nowa Kaledonia, Polinezja Francuska, Grenlandia, Falklandy), nie ma wpisów – opisują je obiekty ze statusem.
