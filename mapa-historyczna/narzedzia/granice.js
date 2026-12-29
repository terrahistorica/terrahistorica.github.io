// =====================================================================
//  Granice państw w latach – odczyt i zapis (mapa-historyczna/granice/)
//
//  Ten sam kształt państwa powtarza się w wielu latach, więc jest zapisany tylko raz:
//    granice/<rok>.json           – lista państw roku; w polu geometry zamiast współrzędnych jest klucz kształtu,
//                                   a pole „paczki” mówi, w których plikach są te kształty
//    granice/ksztalty/<nazwa>.json – paczka kształtów: { klucz: geometria }
//  Klucz kształtu = kod państwa i pierwszy rok, w którym kształt występuje (np. "290-1945").
//
//  W skryptach:
//    const { graniceRoku } = require('.../narzedzia/granice.js');
//    graniceRoku(1939).features      // zwykły GeoJSON z pełną geometrią, za każdym razem nowy obiekt
//  Zmiana granic:
//    const z = otworzZapis(); z.ustaw(1939, geojson); z.zapisz();
//  Plików w granice/ nie poprawiaj ręcznie. Mapa w przeglądarce składa je w wspolne/silnik.js (pobierzGranice).
//
//  Kontrola:  node mapa-historyczna/narzedzia/granice.js      (czy każdy rok da się złożyć, rozmiary)
// =====================================================================
'use strict';
const fs = require('fs'), path = require('path');

const FOLDER = path.join(__dirname, '..', 'granice');
const PACZKI = path.join(FOLDER, 'ksztalty');
// Jedno dodatkowe pobranie „kosztuje” w przeglądarce mniej więcej tyle co tyle znaków danych (dobór paczek niżej)
const KOSZT_POBRANIA = 15000;

const plikRoku = rok => path.join(FOLDER, `${rok}.json`);
const plikPaczki = nazwa => path.join(PACZKI, `${nazwa}.json`);
const czytaj = p => JSON.parse(fs.readFileSync(p, 'utf8'));

/** Czy są granice tego roku. */
const jestRok = rok => fs.existsSync(plikRoku(rok));
/** Wszystkie lata z granicami, rosnąco. */
const lataGranic = () => fs.readdirSync(FOLDER).map(n => /^(\d{4})\.json$/.exec(n)).filter(Boolean).map(m => +m[1]).sort((a, b) => a - b);

/** Granice roku jako zwykły GeoJSON (FeatureCollection). */
function graniceRoku(rok) {
  if (!jestRok(rok)) throw new Error(`brak granic roku ${rok} (mapa-historyczna/granice/${rok}.json)`);
  const { paczki, features } = czytaj(plikRoku(rok));
  const ksztalty = Object.assign({}, ...paczki.map(n => czytaj(plikPaczki(n))));
  for (const f of features) {
    if (f.geometry == null) continue;
    if (!Object.hasOwn(ksztalty, f.geometry)) throw new Error(`granice ${rok}: brak kształtu ${f.geometry}`);
    f.geometry = ksztalty[f.geometry];
  }
  return { type: 'FeatureCollection', features };
}

/** Zapis: wczytuje obecny stan, ustaw(rok, geojson) podmienia rok, zapisz() układa wszystkie pliki od nowa. */
function otworzZapis() {
  const teksty = new Map();        // tekst geometrii -> numer
  const lata = new Map();          // rok -> cechy z numerem zamiast geometrii
  const ustaw = (rok, geojson) => lata.set(+rok, geojson.features.map(f => {
    if (f.geometry == null) return { ...f };
    const t = JSON.stringify(f.geometry);
    if (!teksty.has(t)) teksty.set(t, teksty.size);
    return { ...f, geometry: teksty.get(t) };
  }));
  if (fs.existsSync(FOLDER)) for (const r of lataGranic()) ustaw(r, graniceRoku(r));

  function zapisz() {
    const poRoku = [...lata.keys()].sort((a, b) => a - b), wszystkie = [...teksty.keys()];
    // klucze i lata użycia
    const ksztalty = new Map(), zajete = new Set();
    for (const r of poRoku) for (const f of lata.get(r)) {
      if (f.geometry == null) continue;
      let k = ksztalty.get(f.geometry);
      if (!k) {
        let klucz = `${f.id}-${r}`;
        for (let i = 2; zajete.has(klucz); i++) klucz = `${f.id}-${r}-${i}`;
        zajete.add(klucz);
        ksztalty.set(f.geometry, k = { klucz, tekst: wszystkie[f.geometry], lata: new Set() });
      }
      k.lata.add(r);
    }
    // paczki: najpierw kształty używane w dokładnie tych samych latach, potem łączone, dopóki to przyspiesza wczytywanie
    let grupy = new Map();
    for (const k of ksztalty.values()) {
      const p = [...k.lata].join();
      if (!grupy.has(p)) grupy.set(p, { lata: k.lata, rozmiar: 0, ksztalty: [] });
      const g = grupy.get(p); g.rozmiar += k.tekst.length; g.ksztalty.push(k);
    }
    grupy = [...grupy.values()];
    const zysk = (a, b) => {
      let wspolne = 0; for (const r of a.lata) if (b.lata.has(r)) wspolne++;
      return wspolne * KOSZT_POBRANIA - (b.lata.size - wspolne) * a.rozmiar - (a.lata.size - wspolne) * b.rozmiar;
    };
    for (;;) {
      let naj = 0, para = null;
      for (let i = 0; i < grupy.length; i++) for (let j = i + 1; j < grupy.length; j++) {
        const z = zysk(grupy[i], grupy[j]);
        if (z > naj) { naj = z; para = [i, j]; }
      }
      if (!para) break;
      const [a, b] = para.map(i => grupy[i]);
      grupy = grupy.filter(g => g !== a && g !== b);
      grupy.push({ lata: new Set([...a.lata, ...b.lata]), rozmiar: a.rozmiar + b.rozmiar, ksztalty: [...a.ksztalty, ...b.ksztalty] });
    }
    // nazwa paczki = klucz jej pierwszego kształtu (niepowtarzalny, stały przy ponownym zapisie)
    const gdzie = new Map(), pliki = new Map();
    for (const g of grupy) {
      g.ksztalty.sort((a, b) => (a.klucz < b.klucz ? -1 : 1));
      const nazwa = g.ksztalty[0].klucz;
      for (const k of g.ksztalty) gdzie.set(k.klucz, nazwa);
      pliki.set(plikPaczki(nazwa), `{${g.ksztalty.map(k => `${JSON.stringify(k.klucz)}:${k.tekst}`).join(',')}}`);
    }
    for (const r of poRoku) {
      const features = lata.get(r).map(f => (f.geometry == null ? f : { ...f, geometry: ksztalty.get(f.geometry).klucz }));
      const paczki = [...new Set(features.filter(f => f.geometry != null).map(f => gdzie.get(f.geometry)))].sort();
      pliki.set(plikRoku(r), JSON.stringify({ paczki, features }));
    }
    fs.mkdirSync(PACZKI, { recursive: true });
    let zapisane = 0;
    for (const [p, t] of pliki) if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== t) { fs.writeFileSync(p, t); zapisane++; }
    // paczki, których już żaden rok nie używa
    for (const n of fs.readdirSync(PACZKI)) if (n.endsWith('.json') && !pliki.has(path.join(PACZKI, n))) fs.unlinkSync(path.join(PACZKI, n));
    return { lat: poRoku.length, ksztaltow: ksztalty.size, paczek: grupy.length, zapisane };
  }
  return { ustaw, zapisz };
}

module.exports = { FOLDER, graniceRoku, jestRok, lataGranic, otworzZapis };

if (require.main === module) {
  const MB = x => (x / 1048576).toFixed(1) + ' MB', roz = p => fs.statSync(p).size;
  let bledy = 0, suma = 0, najwiecej = [0, 0], najwiekszy = [0, 0];
  for (const n of fs.readdirSync(PACZKI)) suma += roz(path.join(PACZKI, n));
  for (const r of lataGranic()) {
    suma += roz(plikRoku(r));
    try {
      graniceRoku(r);
      const p = czytaj(plikRoku(r)).paczki, b = p.reduce((s, n) => s + roz(plikPaczki(n)), roz(plikRoku(r)));
      if (p.length > najwiecej[0]) najwiecej = [p.length, r];
      if (b > najwiekszy[0]) najwiekszy = [b, r];
    } catch (e) { bledy++; console.error(e.message); }
  }
  console.log(`Lat: ${lataGranic().length}, paczek: ${fs.readdirSync(PACZKI).length}, razem ${MB(suma)}. ` +
    `Najwięcej pobrań: ${najwiecej[0] + 1} (${najwiecej[1]}), najwięcej danych: ${MB(najwiekszy[0])} (${najwiekszy[1]}). Błędy: ${bledy}`);
  process.exit(bledy ? 1 : 0);
}
