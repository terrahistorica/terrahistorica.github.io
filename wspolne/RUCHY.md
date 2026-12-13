# Rodzaje ruchów wojsk – instrukcja

Rodzaj ruchu zmienia wygląd strzałki: **wzór linii** (ciągła, kreskowana, kropkowana…) i **kształt grotu**. Kolor (strona konfliktu) i grubość ustawiasz osobno. Działa to tak jak symbole znaczników: wybierasz rodzaj z siatki miniatur i od razu widzisz, jak strzałka będzie wyglądać.

## Rodzaje

| Klucz | Nazwa | Wygląd |
|---|---|---|
| `natarcie` | Natarcie / ofensywa | linia ciągła, pełny grot |
| `kontratak` | Kontratak | linia ciągła, podwójny grot |
| `okrazenie` | Manewr okrążający | kreska i kropka, podwójny grot |
| `poscig` | Pościg / rajd | długie kreski, pełny grot |
| `odwrot` | Odwrót / wycofanie | kreskowana, otwarty grot |
| `ewakuacja` | Ewakuacja | kreska i kropka, otwarty grot |
| `obrona` | Obrona / utrzymanie linii | linia ciągła zakończona poprzeczką |
| `przegrupowanie` | Przegrupowanie / marsz | kropkowana, pełny grot |
| `desant-morski` | Desant morski | kreska i kropka, koło na końcu |
| `desant-powietrzny` | Desant powietrzny | kropkowana, koło na końcu |
| `flota` | Ruch floty / konwój morski | długie kreski, romb na końcu |
| `lotniczy` | Operacja lotnicza | rzadkie kropki, otwarty grot |
| `zaopatrzenie` | Zaopatrzenie / konwój | kreski, romb na końcu |
| `przelamanie` | Przełamanie frontu | linia ciągła, potrójny grot |
| `natarcie-pomocnicze` | Natarcie pomocnicze | linia ciągła, pusty grot |
| `demonstracja` | Demonstracja / natarcie pozorowane | kreskowana, pusty grot |
| `oskrzydlenie` | Oskrzydlenie / obejście | długie kreski i kropki, pełny grot |
| `odwrot-walczacy` | Odwrót z walkami | kreskowana, poprzeczka na końcu |
| `zniszczenie` | Rozbicie / zniszczenie | linia ciągła, krzyżyk na końcu |
| `jency` | Marsz jeńców / internowanie | kropkowana, poprzeczka na końcu |
| `rajd-bombowy` | Rajd bombowy | rzadkie kropki, krzyżyk na końcu |
| `ostrzal` | Ostrzał / bombardowanie | gęste kropki, krzyżyk na końcu |
| `rozpoznanie` | Rozpoznanie / zwiad | bardzo rzadkie kropki, pusty grot |
| `blokada` | Blokada | długie kreski, poprzeczka na końcu |
| `partyzanci` | Rajd partyzancki | kreska i dwie kropki, otwarty grot |
| `transport-kolejowy` | Transport kolejowy | krótkie kreski, koło na końcu |
| `przerzut` | Przerzut strategiczny | bardzo długie kreski, pełny grot |
| `ewakuacja-morska` | Ewakuacja morska | kreska i kropka, romb na końcu |
| `operacja-specjalna` | Operacja specjalna / komandosi | kropki i kreski, pusty grot |
| `inwazja-pelnoskalowa` | Inwazja pełnoskalowa | linia ciągła, masywny grot z poprzeczką frontu |
| `wkroczenie` | Wkroczenie bez walki | linia ciągła, otwarty grot |
| `wielkie-natarcie` | Wielkie natarcie | linia ciągła, pełny grot z otwartą strzałką za nim (większe niż zwykłe `natarcie`) |
| `szlak-morski` | Szlak handlowy morski | długie kreski, skrzynka towaru na końcu |
| `szlak-ladowy` | Szlak handlowy lądowy | kreska i kropka, skrzynka towaru na końcu |
| `kolej` | Kolej / magistrala | linia ciągła z ciemnymi „podkładami” (nakładka), stacja na końcu |
| `rurociag` | Rurociąg / gazociąg | linia ciągła z ciemnym rdzeniem (nakładka), kropla na końcu |

Ostatnie cztery rodzaje służą warstwie **Gospodarka** (menu **Warstwy**), ale można ich używać też w zwykłych ruchach.

Ruch bez rodzaju to zwykła strzałka (jak dotychczas). Dokładny opis każdego rodzaju pokazuje się po najechaniu na miniaturę i pod siatką.

## 1. Zmiana w edytorze

### Nowy ruch
**✎ Edytor** → **⚔ Operacje wojskowe**. Pod kolorem jest siatka **Rodzaj nowego ruchu wojsk** z miniaturami strzałek w bieżącym kolorze. Kliknięcie rodzaju od razu włącza narzędzie **Dodaj ruch wojsk** (tak jak wybór symbolu włącza dodawanie znacznika), a wybór jest zapamiętany dla kolejnych ruchów. Potem rysujesz trasę.

### Istniejący ruch – okno po prawej (jak przy znaczniku)
Przy otwartym edytorze, **bez wybranego narzędzia**, kliknij ruch wojsk. W oknie po prawej, nad opisem, jest sekcja **Wygląd ruchu wojsk**:
- siatka rodzajów (kliknięcie od razu zmienia strzałkę na mapie),
- **Kolor** i **Grubość linii**.

Zmiana jest widoczna od razu, **Ctrl+Z** ją cofa.

- **Własny ruch** (narysowany przez Ciebie) zapisuje wygląd w sobie.
- **Gotowy ruch z pliku** (np. z kalendarium) zmienia wygląd **tylko w Twojej przeglądarce**. W oknie pojawia się wtedy ramka z tekstem do wklejenia w pliku danych, a przycisk **⧉ Kopiuj tekst do pliku** go kopiuje. Przycisk **↺ Wygląd z pliku** wraca do wyglądu z pliku.

### Zmiana trasy albo opisu gotowego ruchu
**Edytuj obiekt** → kliknij ruch. Program pyta o własną kopię do edycji (przesuwanie punktów trasy, nazwa, opis). Kopia zastępuje oryginał na mapie, a jej usunięcie przywraca oryginał. Przy zaznaczonej kopii siatka rodzajów w panelu zmienia jej rodzaj.

### Przeniesienie na inny komputer
**⬇ Eksportuj dane** → **🔣 Wygląd gotowych znaczników i ruchów** (oraz **Obiekty własne**, jeśli chcesz zabrać własne ruchy i kopie).

## 2. Zmiana na stałe w pliku danych

W pliku roku (`mapa-historyczna/dane/obiekty/<rok>.json`) w obiekcie `"typ": "ruch"` dopisz pole (ramka w oknie ruchu podaje gotowy tekst):

```json
"rodzajRuchu": "odwrot",
```

Sprawdź plik: `node mapa-historyczna/narzedzia/sprawdz.js 1944` (zgłasza nieznany klucz). Odśwież mapę przez **Ctrl+F5**. Przy ponownym imporcie roku skrypty zachowują to pole.

## 3. Własny rodzaj albo zmiana wyglądu istniejącego

Wszystko jest w `wspolne/ruchy.js`. Każdy rodzaj to wpis:

```js
'odwrot': {
  nazwa: 'Odwrót / wycofanie',
  opis: 'kreskowana z otwartym grotem: odwrót, wycofanie wojsk',
  kreska: [2.2, 1.6],   // [kreska, przerwa, kreska, przerwa…] w wielokrotnościach grubości linii; null = ciągła
  grot: 'otwarty'       // pelny | otwarty | podwojny | potrojny | pusty | poprzeczka | kolo | romb | krzyzyk | pelny-otwarty | front | towar | kropla | stacja
}
```

Opcjonalne pole `nakladka` rysuje na linii drugą, węższą linię (tak powstają „podkłady” kolei i rdzeń rurociągu):

```js
nakladka: { kolor: '#0c0f1f', szer: 0.5, kreska: [1.2, 1.2] }   // szer – ułamek grubości linii; kreska jak wyżej, null = ciągła
```

- Nowy rodzaj: skopiuj wpis, nadaj mu nowy klucz (małe litery, cyfry, myślniki), zmień pola. Pojawi się w siatce po odświeżeniu (**Ctrl+F5**).
- Kropki: `kreska: [1, 1.8]` (kreska o długości 1 to kropka). Gęściej: mniejsza druga liczba.
- Nowy kształt grotu dodaje się w `wspolne/silnik.js` → `GROTY_RUCHOW` (rysunek na siatce 22 × 22, skierowany w prawo, środek w punkcie 11, 11) i w liście `groty` w `ruchy.js`.
- Po zmianie **klucza** ruchy ze starym kluczem wrócą do zwykłej strzałki.
