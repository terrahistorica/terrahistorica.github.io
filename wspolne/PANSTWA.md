# Informacje o państwach – instrukcja

Kliknięcie państwa na mapie historycznej i historyczno-gospodarczej (bez wybranego narzędzia edytora) otwiera okno z informacjami o nim – to samo okno, które pokazuje opis obszaru, znacznika czy ruchu wojsk. Treść okna pochodzi z pliku `mapa-historyczna/dane/panstwa.json` (mapa historyczna) albo `mapa-historyczna/dane/panstwa-gospodarcza.json` (mapa historyczno-gospodarcza, na razie pusty). Dopóki państwo nie ma wpisu na dany rok, okno pokazuje jego nazwę z mapy i napis „Brak informacji o tym państwie”.

Wpis może mieć **zakładki**: pierwszy widok („Ogólne”) i kolejne karty u góry okna, między którymi się przełącza. Nowo kliknięte państwo zawsze otwiera się na pierwszym widoku; przy zmianie roku wybrana zakładka zostaje.

**Rok 2026 jest wypełniony** dla 175 państw (zakładki Ogólne, Polityka, Ludność, Gospodarka, Geografia). Te wpisy tworzy skrypt `mapa-historyczna/narzedzia/robocze/panstwa/panstwa-2026.js` z pobranych źródeł – poprawki wprowadza się w skrypcie, bo ponowne uruchomienie nadpisuje cały plik (wpisy dopisane ręcznie trzeba wtedy przenieść do skryptu albo do osobnego pliku).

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

Każde pole jest opcjonalne. Państwo może mieć kilka wpisów na różne lata – okno pokazuje **pierwszy** wpis, którego lata obejmują rok ustawiony na osi czasu. W latach bez pasującego wpisu okno pokazuje „Brak informacji o tym państwie”.

Tekst jest pokazywany dosłownie – znaczniki HTML nie działają.

---

## 3. Ustawienia mapy

Okno włącza opcja `panstwa` w pliku `index.html` mapy:

```js
panstwa: 'dane/panstwa.json',
```

Każda mapa ma własny plik: historyczna `dane/panstwa.json`, historyczno-gospodarcza `dane/panstwa-gospodarcza.json` (ten sam format, na razie bez wpisów). Żeby mapa historyczno-gospodarcza pokazywała te same informacje co historyczna, wystarczy w `mapa-historyczno-gospodarcza/index.html` zmienić ścieżkę na `DANE + 'dane/panstwa.json'`. Usunięcie opcji `panstwa` wyłącza okno – kliknięcie państwa znów tylko przybliża mapę.

---

## 4. Wpisy na rok 2026 – skąd są dane

| Co | Źródło |
|---|---|
| nazwa skrócona i pełna, część świata, stolica, języki | Komisja Standaryzacji Nazw Geograficznych, „Urzędowy wykaz nazw państw i terytoriów niesamodzielnych”, wyd. VIII (2025) z aktualizacjami nr 1 i 2 z 2026 r. |
| głowa państwa, szef rządu | lista Służby Protokołu ONZ z 1 grudnia 2026 r.; zmiany, których lista nie zawiera, sprawdzone osobno (stan na 15 grudnia 2026 r.) |
| ustrój, data niepodległości, granice, linia brzegowa, wysokości, strefa czasowa | CIA World Factbook, wydanie archiwalne (publikację zamknięto w lutym 2026 r.; dane ze stycznia 2026 r.) |
| ludność, gospodarka, powierzchnia, użytkowanie ziemi, wojsko | Bank Światowy, World Development Indicators (ostatnia dostępna wartość, rok w nawiasie); Tajwan – Międzynarodowy Fundusz Walutowy |
| waluta | ISO 4217, polskie nazwy według tabel kursów NBP |
| polska pisownia nazwisk, polskie nazwy szczytów, numer kierunkowy | Wikidata |

Wpisy mają `"od": 2026, "do": 2026`, więc w innych latach okno nadal pokazuje „Brak informacji”. Dziewięć terytoriów zależnych, które na mapie 2026 są osobnymi polami (Portoryko, Gwadelupa, Martynika, Gujana Francuska, Reunion, Nowa Kaledonia, Polinezja Francuska, Grenlandia, Falklandy), nie ma wpisów – opisują je obiekty ze statusem.
