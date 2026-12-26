# Kronika – odtwarzacz wspólny dla studia i mapy

Kronika to animowana opowieść na mapie (kamera w ruchu, strzałki, symbole, dymki, plansze, muzyka).
Kroniki układa się w studiu (`studio/` → przycisk „Kronika” → edytor kroniki, instrukcja w `studio/CZYTAJ-MNIE.md`).
Ten folder zawiera **odtwarzacz**, z którego korzystają i studio, i prawdziwa mapa historyczna.

## Jak kronika trafia na mapę
1. W studiu: edytor kroniki → **➡ Opublikuj na mapie** (podgląd zmian, potem zapis z kopią zapasową).
2. Studio zapisuje do `mapa-historyczna/kroniki/`:
   - `<nazwa>.json` – kronika (bez pola „opis”, które jest tylko dla autora),
   - `spis.json` – lista kronik mapy,
   - `muzyka/<plik>` – własna muzyka kroniki (jeśli jest),
   - `media/<plik>` – zdjęcia i filmy kroniki (jeśli są),
   - nagrania archiwalne i nagrania lektora użyte w krokach (jeśli są).
3. Na mapie historycznej pojawia się przycisk **Kronika** na dolnym pasku, a w rozwiniętym zestawie z pola `zestaw` –
   **▶ Kronika**. Link do kroniki: `mapa-historyczna/index.html?kronika=<nazwa>`,
   od wybranej sceny: `?kronika=<nazwa>&scena=<numer>`.
4. **Usuń z mapy** (w edytorze kroniki w studiu) zdejmuje ją z mapy. Pliku `spis.json` nie trzeba zmieniać ręcznie.

Mapa bez pliku `kroniki/spis.json` (albo z pustą listą) wygląda jak dawniej – bez przycisku „Kronika”.

## Pasek kroniki
- lista **rozdziałów** (kroki z polem `rozdzial`), **prędkość** (lista od 0,5× do 3×, co 0,25), na mapie też **link do bieżącej sceny**,
- wiersz postępu: jedna kreska = jedna scena, większa przerwa = nowy rozdział,
- **dzwonek** – efekty dźwiękowe i odgłosy włącz / wyłącz; **mikrofon** – lektor (lista polskich głosów przeglądarki, na początku wyłączony),
- **oś** – chowa i pokazuje oś wydarzeń u góry ekranu (kropka = wydarzenia, klik = skok do sceny); kalendarz w rogu zostaje,
- **⚙ ustawienia** (też w oknie „Ustawienia” mapy): „Kronika gra mimo ruchu myszki” i „Efekty na mapie”,
- **⚙** ma też: „Liczby i zakłady na mapie”, „Pytania i gry”, „Tryb lekcji” i **kartę pracy** do druku,
- **EN / PL** – język kroniki (gdy ma tłumaczenie, pole `en`), **wersja skrócona** – tylko ważne sceny (`"wazna": true`),
- **telefon** (ekran węższy niż 760 px): mniej przycisków na pasku, reszta w ⚙, dymki na dole, machnięcie palcem zmienia scenę,
- **wznowienie:** kronika zamknięta po 3. scenie pyta następnym razem „Oglądaj dalej / Od początku” (link ze `scena=` nie pyta).
Prędkość i miejsce pamięta przeglądarka widza (`localStorage`: `studio:kronika-predkosc`, `studio:kronika-postep`, `studio:kronika-efekty`, `studio:kronika-lektor`, `studio:kronika-os`, `studio:kronika-mysz`, `studio:kronika-efekty-mapy`).

## Format `mapa-historyczna/kroniki/spis.json`
```json
{
 "opis": "…",
 "kroniki": [
  { "nazwa": "kampania-wrzesniowa-1939", "plik": "kampania-wrzesniowa-1939.json", "tytul": "Kampania wrześniowa 1939",
    "rok": 1939, "zestaw": "kampania-wrzesniowa", "sceny": 92, "czas": 510, "czasSkrotu": 230, "tytulEn": "The September Campaign", "opublikowano": "2026-12-21" }
 ]
}
```
`nazwa` – nazwa w linku `?kronika=`; `zestaw` – `id` gotowego zestawu z `mapa-historyczna/dane/obiekty.json` (lista
„zestawy”); `czasSkrotu` i `tytulEn` – gdy kronika ma wersję skróconą i angielską; `czas` – przybliżony czas w sekundach. Lista jest posortowana według roku. Format samej kroniki (kroki) –
`studio/CZYTAJ-MNIE.md`, rozdział „Format pliku”.

## Serie kronik: `mapa-historyczna/kroniki/serie.json`
Seria to jedna pozycja na liście „Kronika” (np. **II Wojna Światowa**). Po kliknięciu widać jej rozdziały, a każdy rozdział
to osobna, zwykła kronika.
```json
{ "serie": [ { "id": "ii-wojna-swiatowa", "tytul": "II Wojna Światowa", "lata": "1919–1946", "rok": 1939,
  "rozdzialy": [ { "nr": 4, "tytul": "Benelux i Francja", "lata": "10 maja – 10 lipca 1940", "nazwa": "ii-wojna-04-benelux-i-francja-1940" } ] } ] }
```
- `nazwa` – nazwa pliku kroniki bez `.json`. Rozdział bez opublikowanej kroniki jest na liście jako „w przygotowaniu”.
- `czesc` – nagłówek nad rozdziałem (np. „Azja i Pacyfik”).
- `samodzielna: true` – kronika jest też osobno na głównej liście. Od 25.12.2026 nie ma go żaden rozdział: Kampania wrześniowa i Barbarossa są tylko w serii.
- Rozdział uruchomiony z serii proponuje na końcu następny gotowy rozdział. Pole `nastepna` w pliku kroniki zostaje bez zmian.
- Link do listy rozdziałów: `mapa-historyczna/index.html?kronika=ii-wojna-swiatowa`.
Kronika rozdziału ma pola `seria` i `rozdzialSerii` (numer). Studio przepisuje je do `spis.json` przy publikacji.

## Pliki
| plik | co robi |
|---|---|
| `kronika.js` | odtwarzacz scenariusza: kamera, strzałki i ich podział, symbole, obszary, dymki, plansze i porównania, pauza na żywo, karta opisu (pola `opisZrodla` i `opisUwagi` pod napisem „Źródła i rozbieżności”), pasek sterowania, klawisze (← / → sceny, spacja, Esc; inne skróty mapy w czasie kroniki nie działają) |
| `kronika-rysunki.js` | groty i wygląd strzałek według rodzaju ruchu, kształty obszarów liczone z granic państw (jak w silniku mapy) |
| `kronika-symbole.js` | animowane symbole znaczników (`RUCHY` – rodzaj ruchu każdego symbolu) |
| `kronika-muzyka.js` | muzyka: 21 rodzajów wbudowanych (Web Audio) albo plik MP3, płynna zmiana w trakcie kroniki, rytm, pauza, przyciszanie, głośność |
| `kronika-muzyka-style.js` | 16 dodatkowych rodzajów muzyki (`STYLE_DODATKOWE`) i ich instrumenty |
| `kronika-dzwieki.js` | efekty (wybuch, syrena, telegraf…) i odgłosy tła (morze, wiatr…) tworzone przez przeglądarkę, bez plików |
| `kronika-lektor.js` | lektor: wybór polskiego głosu przeglądarki, czytanie zdaniami, pauza |
| `kronika-plansze.js` | wygląd plansz (czołówka, cytat, gazeta, siły, biogram, bilans, epilog, napisy końcowe) i zbieranie źródeł |
| `kronika-zdjecia.js` | zdjęcia: galeria, zbliżenie, skan z podświetlonym zdaniem, portret w dymku |
| `kronika-efekty.js` | efekty na mapie: żetony, okrążenia, reflektor, ostrzał, naloty, rzeki, wzory, śnieg (opis pól na początku pliku) |
| `kronika-liczby.js`, `liczby-1939.json`, `liczby-1941.json` | licznik ludności zajętych ziem i znaki zakładów; źródła w polu `zrodla` każdego pliku |
| `kronika-wykres.js` | wykresy na planszach (linia, słupki, pasy) |
| `kronika-nauka.js` | pytania, quiz, gra na mapie, układanie kolejności, komentarz historyka, słowniczek, wyniki w przeglądarce |
| `kronika-karty.js` | karta pracy do druku |
| `kronika-jezyk.js` | wersja angielska: słownik interfejsu, daty, scalanie tłumaczeń z pola `en`, podmiana napisów na ekranie |
| `rzeki.json` | 61 rzek do podświetlania (Natural Earth, domena publiczna; Marna, Isonzo i Imjin w uproszczeniu) |
| `kronika-klik.js` | co jest pod kursorem: znacznik przed strzałką, strzałka przed obszarem; kolejne kliknięcia w to samo miejsce (edytor) |
| `kronika-kamera.js` | linie kroniki w czasie ruchu kamery: front i strzałki trzymają się swoich miejsc w locie i po pauzie w połowie lotu |
| `kronika-front.js` | przesuwający się front: położenie linii z siatki dni zajęcia, legenda „linia przybliżona”, lista gotowych danych (`FRONTY`). Pola nowszych plików: `miara` i `przed` (wartość kratki = (dzień + przed) × miara), `strony[].dalsze` (kolejne zajęcia i utraty tego samego miejsca), `strony[].siatka` (własna siatka strony), pusty `teren` = front bez obcinania do granic krajów (zasięg na morzu) |
| `kronika-plan-frontu.js` | plan frontu: w której scenie i w której chwili strzałki każde miejsce zmienia właściciela (zasady na początku pliku) |
| `kronika-porzadki-frontu.js` | ostatni krok planu frontu: usuwa fałszywe dziury za frontem i oderwane wyspy, zostawia prawdziwe kotły i oblężone miasta (zasady na początku pliku) |
| `kronika-zajecie.js` | obszar, który koloruje się za grotem strzałki (`zaStrzalka`) |
| `front-1939.json`, `front-1941.json` | dane frontu odrysowane z map; autorzy, licencje i adresy w polu `zrodla` każdego pliku. Pliki są na licencji CC BY-SA 4.0, jak mapy, z których powstały |
| `front-<id>.json` (16 plików) | fronty rozdziałów „II Wojny Światowej” (1935–1945, Europa, Azja, Pacyfik, Afryka, Bliski Wschód). Część odrysowana z map, część policzona z dat zajęcia miejscowości. `front-1943.json` jest na licencji CC BY-SA 3.0. Lista: `studio/kroniki/FRONT-I-PLANY.md` |
| `front-i-wojna-….json`, `front-korea.json` i inne (18 plików) | fronty serii „I Wojna Światowa” i „Zimna wojna”, policzone z dat zajęcia miast („linia przybliżona”). Pełna lista: `studio/kroniki/FRONT-I-PLANY.md` |
| `kronika-sceny.js` | suwak „przed i po” i podzielony ekran „Tymczasem…” (opis pól na początku pliku) |
| `kronika-ustawienia.js` | przełączniki widza: ruch myszki i efekty na mapie |
| `kronika-czas.js` | kalendarz, oś wydarzeń, czytanie polskich dat, rosnące liczniki |
| `kronika.css` | wygląd kroniki, tryb kinowy (chowanie interfejsu mapy), lista kronik i przycisk „▶ Kronika” w zestawie |
| `start.js` | zwykły skrypt w `mapa-historyczna/index.html` (po `atlas.js`): gdy ustawienia mapy mają pole `kroniki`, wczytuje `kronika-mapa.js` i dodaje „▶ Kronika” do zestawów |
| `kronika-serie.js` | serie kronik: czytanie `serie.json`, lista rozdziałów, następny rozdział (wspólne dla mapy i studia) |
| `kronika-mapa.js` | kronika na mapie: przycisk „Kronika”, lista, link `?kronika=`, wczytywanie obiektów i granic z plików mapy |

## Podłączenie do mapy (już zrobione w `mapa-historyczna/index.html`)
```html
<link rel="stylesheet" href="../wspolne/kronika/kronika.css">
…
<script src="../wspolne/atlas.js"></script>
<script src="../wspolne/kronika/start.js"></script>
<script>
  MojaMapa.start({ …, kroniki: 'kroniki/spis.json', … });
</script>
```
Silnik mapy (`wspolne/silnik.js`) ma do tego jedno ustawienie: `akcjeZestawu` – przyciski dopisywane do rozwiniętego
zestawu (ustawia je `start.js`). Studio pomija `start.js` i `kronika.css` z mapy – ma własną listę kronik i edytor.

Po zmianie plików w tym folderze odśwież mapę i studio **Ctrl+Shift+R**.
