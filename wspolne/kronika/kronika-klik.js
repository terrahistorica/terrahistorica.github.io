// Co jest pod kursorem: znaczniki, strzałki i deportacje mają pierwszeństwo przed obszarami (np. ziemiami wcielonymi do Rzeszy),
// a kolejne kliknięcia w to samo miejsce wybierają po kolei wszystko, co tam leży.

const LUZ = 9;                            // px – o tyle można nie trafić w znacznik albo strzałkę
const BOKI = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * LUZ, Math.sin(i * Math.PI / 4) * LUZ]);
const TO_SAMO_MIEJSCE = 6;                // px
const DWUKLIK = 220;                      // ms – szybki dwuklik liczy się jako jeden

/**
 * Elementy pod punktem (x, y) od najważniejszego: [{ el, waga }]. waga(el) → { klucz, ile } albo null (to nie obiekt);
 * ile: 0 – znacznik, 1 – strzałka, deportacja albo linia, 3 – obszar (musi być trafiony dokładnie).
 */
export function podKursorem(x, y, waga) {
  const wynik = new Map();
  const zbierz = (px, py, blisko) => {
    for (const el of document.elementsFromPoint(px, py)) {
      const w = waga(el);
      if (!w || (blisko && w.ile >= 3)) continue;
      const ile = w.ile + (blisko ? 1.2 : 0), byl = wynik.get(w.klucz);       // dokładnie trafiona strzałka wygrywa ze znacznikiem obok
      if (!byl || ile < byl.waga) wynik.set(w.klucz, { el, klucz: w.klucz, waga: ile });
    }
  };
  zbierz(x, y, false);
  for (const [dx, dy] of BOKI) zbierz(x + dx, y + dy, true);
  return [...wynik.values()].sort((a, b) => a.waga - b.waga);               // przy równej wadze: ten na wierzchu
}

/** Wybiera z listy po kolei przy kolejnych kliknięciach w to samo miejsce. widok() – opis położenia mapy (po jej ruchu od nowa). */
export function utworzKolejke(widok) {
  let ost = null;                          // { x, y, widok, czas, byly: Set kluczy, wybor }
  return (x, y, lista) => {
    if (!lista.length) { ost = null; return null; }
    const w = widok(), teraz = performance.now();
    const toSamo = ost && ost.widok === w && Math.hypot(x - ost.x, y - ost.y) <= TO_SAMO_MIEJSCE;
    if (toSamo && teraz - ost.czas < DWUKLIK) { ost.czas = teraz; return ost.wybor; }
    if (!toSamo) ost = { x, y, widok: w, byly: new Set() };
    let i = lista.findIndex(e => !ost.byly.has(e.klucz));
    if (i < 0) { ost.byly.clear(); i = 0; }
    ost.byly.add(lista[i].klucz);
    ost.czas = teraz;
    ost.wybor = { ...lista[i], ile: lista.length };
    return ost.wybor;
  };
}
