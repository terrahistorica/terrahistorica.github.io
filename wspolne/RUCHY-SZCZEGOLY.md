# Szczegóły ruchów wojsk – instrukcja

Okno z opisem każdego **gotowego ruchu wojsk** (strzałki z plików `dane/obiekty/<rok>.json`) ma dwie zakładki:

| Zakładka | Co pokazuje |
|---|---|
| **Opis** | Nazwa (nagłówek), Data, Strona konfliktu, Rodzaj działań wojskowych, Trasa przemieszczania wojsk, Cel strategiczny, Rezultat działań, Opis |
| **Szczegóły** | 20 pól: dowodzenie, siły, warunki, przygotowanie, straty (lista niżej) |

Pola, których nie wpiszesz, są pomijane w zakładce „Opis”, a w zakładce „Szczegóły” widać je jako „—”. Można więc uzupełniać ruchy po kolei, po kilka pól. Zakładki są tylko przy gotowych ruchach z plików – ruchy narysowane w edytorze mają zwykłe okno.

---

## 1. Szablon do skopiowania

Wklej w obiekcie ruchu (`"typ": "ruch"`), np. pod linią `"opis": …,`. Pola `nazwa`, `data`, `strona` i `opis` ruch już ma – nie dubluj ich. Linie, których nie znasz, **usuń w całości** (nie zostawiaj pustego `""`).

### Pola zakładki „Opis” (bezpośrednio w obiekcie)

```json
  "rodzajDzialan": "...",
  "trasa": "...",
  "celStrategiczny": "...",
  "rezultat": "...",
```

### Pola zakładki „Szczegóły” (wszystkie w jednym polu `szczegoly`)

```json
  "szczegoly": {
    "dowodztwo": "...",
    "podporzadkowanie": "...",
    "sklad": "...",
    "stanOsobowy": "...",
    "czolgi": "...",
    "modeleCzolgow": "...",
    "artyleria": "...",
    "lotnictwo": "...",
    "pojazdy": "...",
    "wsparcie": "...",
    "dystans": "...",
    "teren": "...",
    "temperatura": "...",
    "warunki": "...",
    "przygotowanie": "...",
    "zaopatrzenie": "...",
    "wyszkolenie": "...",
    "morale": "...",
    "stratyOsobowe": "...",
    "stratySprzetowe": "..."
  },
```

---

## 2. Które pole w pliku odpowiada której etykiecie

### Zakładka „Opis”

| Etykieta | Pole w pliku | Uwagi |
|---|---|---|
| Nazwa | `nazwa` | już jest |
| Data | `data` | już jest |
| Strona konfliktu | `strona` | już jest – **od niej zależy kolor strzałki, nie zmieniaj** |
| Rodzaj działań wojskowych | `rodzajDzialan` | nowe, tekst |
| Trasa przemieszczania wojsk | `trasa` | nowe, tekst |
| Cel strategiczny | `celStrategiczny` | nowe, tekst |
| Rezultat działań | `rezultat` | nowe, tekst |
| Opis | `opis` | już jest |

> `"typ": "ruch"` to rodzaj obiektu na mapie (ruch / znacznik / obszar) – **nie ruszaj go**. To, co wojskowo jest „rodzajem działań”, to osobne pole `rodzajDzialan`.

### Zakładka „Szczegóły”

| Etykieta | Klucz w `szczegoly` | Uwagi |
|---|---|---|
| Dowództwo | `dowodztwo` | |
| Podporządkowanie operacyjne | `podporzadkowanie` | |
| Skład organizacyjny sił | `sklad` | |
| Stan osobowy | `stanOsobowy` | liczba (`120000` → „120 000”) albo tekst |
| Liczebność czołgów | `czolgi` | liczba albo tekst |
| Modele i warianty czołgów | `modeleCzolgow` | |
| Liczebność artylerii | `artyleria` | liczba albo tekst |
| Liczebność lotnictwa | `lotnictwo` | liczba albo tekst |
| Pozostałe pojazdy wojskowe | `pojazdy` | |
| Wsparcie wojskowe | `wsparcie` | |
| Dystans przemieszczania | `dystans` | liczba dostanie „km” (`450` → „450 km”) |
| Ukształtowanie terenu | `teren` | |
| Średnia temperatura powietrza | `temperatura` | liczba dostanie „°C” (`-8` → „-8 °C”) |
| Warunki atmosferyczne | `warunki` | |
| Poziom przygotowania operacyjnego | `przygotowanie` | |
| Poziom zaopatrzenia | `zaopatrzenie` | |
| Poziom wyszkolenia | `wyszkolenie` | |
| Poziom morale | `morale` | |
| Straty osobowe | `stratyOsobowe` | liczba albo tekst |
| Straty sprzętowe | `stratySprzetowe` | |

Wartość może być:
- **tekstem** w cudzysłowie – pokazuje się dokładnie tak, jak wpiszesz,
- **liczbą** bez cudzysłowu – zostanie ładnie sformatowana (tylko pola z jednostką: `dystans`, `temperatura`, dostają „km” / „°C”),
- **listą** `["a", "b"]` – zostanie połączona przecinkami.

Gdy nie masz danej informacji, **w ogóle nie dopisuj tego klucza**.

---

## 3. Jak dopisać dane ręcznie (krok po kroku)

1. Otwórz plik roku w VS Code, np. `mapa-historyczna/dane/obiekty/1944.json`.
2. **Ctrl+F** i wpisz nazwę ruchu albo jego `id`.
3. W znalezionym obiekcie znajdź linię `"opis": "…",`. **Pod nią** wklej szablon z punktu 1 i zamień `...` na treść.
4. Zapisz plik (**Ctrl+S**).
5. Sprawdź plik walidatorem:
   ```
   node mapa-historyczna/narzedzia/sprawdz.js 1944
   ```
   Literówkę w nazwie pola albo zły rodzaj wartości zgłosi jako BŁĄD.
6. Odśwież mapę z pominięciem pamięci podręcznej: **Ctrl+F5**, otwórz ruch i kliknij zakładkę **Szczegóły**.

### Na co uważać

- **Przecinki**: każda linia kończy się przecinkiem, oprócz **ostatniej** w obiekcie (przed `}`). To dotyczy też ostatniego klucza w `"szczegoly"` – po nim przecinka **nie ma**. Brakujący albo nadmiarowy przecinek to najczęstszy błąd – VS Code podkreśli go na czerwono.
- **Cudzysłowy** proste `"…"`, nie typograficzne „…”. Cudzysłów wewnątrz tekstu zapisz jako `\"`.
- **Klucze** dokładnie jak w tabelach: bez polskich znaków i spacji (`modeleCzolgow`, nie `Typ czołgów`).
- **Liczby** bez cudzysłowu, bez spacji i bez przecinka dziesiętnego: `120000`, nie `"120 000"` ani `120,000`. Gdy chcesz napisać „ok. 120 tys.”, wpisz to jako tekst w cudzysłowie.
- **Brak informacji** = nie dopisuj klucza.
- **Ponowny import roku** (`import-ruchow.js`, `import-znacznikow.js`) zastępuje obiekty nowymi wersjami, ale pola `rodzajDzialan`, `trasa`, `celStrategiczny`, `rezultat` i `szczegoly` przechodzą na nową wersję obiektu o tym samym `id`. (Jeśli zmieni się `id` ruchu, dane trzeba przepisać.)
- Pola dopisane do obiektu, który nie jest ruchem, walidator zgłosi jako UWAGA – nie będą pokazane.

---

## 4. Zmiana etykiet lub dodanie nowego pola (w kodzie)

Lista pól zakładki „Szczegóły” to `SZCZEGOLY_RUCHU` w `wspolne/silnik.js`: `['klucz', 'Etykieta', 'jednostka (opcjonalnie)']`.

- Nowe pole: dopisz wiersz tego samego kształtu **oraz** ten sam klucz w `POLA_SZCZEGOLOW` na górze `mapa-historyczna/narzedzia/sprawdz.js` (inaczej walidator zgłosi nieznane pole).
- Pola zakładki „Opis” (`rodzajDzialan`, `trasa`, `celStrategiczny`, `rezultat`) są w funkcji `otworzOkno` w `wspolne/silnik.js` oraz w `POLA_RUCHU_TEKST` w `sprawdz.js` i `POLA_WYGLADU` w `narzedzia/wspolne.js`.
- Wygląd zakładek: `wspolne/styl.css` (`.oo-karty`, `.oo-karta`, `.oo-szczegoly`).

## 5. Gdzie co jest

| Plik | Rola |
|---|---|
| `mapa-historyczna/dane/obiekty/<rok>.json` | tu dopisujesz pola |
| `wspolne/silnik.js` | okno z dwiema zakładkami (`otworzOkno`, `SZCZEGOLY_RUCHU`) |
| `wspolne/styl.css` | wygląd zakładek |
| `mapa-historyczna/narzedzia/sprawdz.js` | walidacja pól |
| `mapa-historyczna/narzedzia/wspolne.js` | przenoszenie pól przy ponownym imporcie roku |
