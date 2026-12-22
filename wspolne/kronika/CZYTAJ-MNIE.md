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
   - `media/<plik>` – zdjęcia i filmy kroniki (jeśli są).
3. Na mapie historycznej pojawia się przycisk **Kronika** na dolnym pasku, a w rozwiniętym zestawie z pola `zestaw` –
   **▶ Kronika**. Link do kroniki: `mapa-historyczna/index.html?kronika=<nazwa>`.
4. **Usuń z mapy** (w edytorze kroniki w studiu) zdejmuje ją z mapy. Pliku `spis.json` nie trzeba zmieniać ręcznie.

Mapa bez pliku `kroniki/spis.json` (albo z pustą listą) wygląda jak dawniej – bez przycisku „Kronika”.

## Format `mapa-historyczna/kroniki/spis.json`
```json
{
 "opis": "…",
 "kroniki": [
  { "nazwa": "kampania-wrzesniowa-1939", "plik": "kampania-wrzesniowa-1939.json", "tytul": "Kampania wrześniowa 1939",
    "rok": 1939, "zestaw": "kampania-wrzesniowa", "sceny": 92, "czas": 510, "opublikowano": "2026-12-21" }
 ]
}
```
`nazwa` – nazwa w linku `?kronika=`; `zestaw` – `id` gotowego zestawu z `mapa-historyczna/dane/obiekty.json` (lista
„zestawy”); `czas` – przybliżony czas w sekundach. Lista jest posortowana według roku. Format samej kroniki (kroki) –
`studio/CZYTAJ-MNIE.md`, rozdział „Format pliku”.

## Pliki
| plik | co robi |
|---|---|
| `kronika.js` | odtwarzacz scenariusza: kamera, strzałki i ich podział, symbole, obszary, dymki, plansze i porównania, pauza na żywo, karta opisu, pasek sterowania, klawisze (← / → sceny, spacja, Esc; inne skróty mapy w czasie kroniki nie działają) |
| `kronika-rysunki.js` | groty i wygląd strzałek według rodzaju ruchu, kształty obszarów liczone z granic państw (jak w silniku mapy) |
| `kronika-symbole.js` | animowane symbole znaczników (`RUCHY` – rodzaj ruchu każdego symbolu) |
| `kronika-muzyka.js` | muzyka: 5 rodzajów wbudowanych (Web Audio) albo plik MP3, pauza, przyciszanie, głośność |
| `kronika.css` | wygląd kroniki, tryb kinowy (chowanie interfejsu mapy), lista kronik i przycisk „▶ Kronika” w zestawie |
| `start.js` | zwykły skrypt w `mapa-historyczna/index.html` (po `atlas.js`): gdy ustawienia mapy mają pole `kroniki`, wczytuje `kronika-mapa.js` i dodaje „▶ Kronika” do zestawów |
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
