// Doprecyzowanie granic i wybrzeży mapy bazowej (CShapes – ok. 1–2 km dokładności, wyspy często jako ogólne plamy)
// na podstawie podziału administracyjnego Natural Earth 1:10 mln („jednostki” = województwa / prowincje / stany).
// Używa go popraw-mapy-bazowe.js jako ostatniego kroku; na mapie szczegółowej fizycznej granice idą wtedy
// rzekami i liniami jak na podkładzie, a wybrzeża pokrywają się z lądem.
//
// Zasada:
//  - jednostka leżąca w jednym państwie mapy bazowej trafia do niego w całości (dokładne wybrzeże i granice),
//  - jednostkę przeciętą granicą historyczną (np. Polska 1939, Niemcy 1945) dzieli granica z mapy bazowej,
//  - wąskie paski obcego państwa (różnice dokładności obu źródeł) i luki przy brzegu dostaje państwo
//    przeważające w jednostce; szeroki akwen (jezioro NE, np. IJsselmeer) zostaje bez państwa,
//  - ląd mapy bazowej poza jednostkami NE zostaje tylko jako osobne wyspy (których NE nie ma),
//  - na koniec upraszczanie (Douglas-Peucker, wspólne odcinki granic zostają wspólne).
//
// Dane: dane-ne/jednostki.topojson – NE 10m admin_1_states_provinces (natural-earth-vector, gałąź master,
//   pobrane 2026-12-13), pole u = numer jednostki, uproszczone DP 50 m;
//   dane-ne/jeziora.json – NE 10m lakes o powierzchni ponad 25 km², uproszczone DP 200 m.
'use strict';
const fs = require('fs');
const path = require('path');
const mapshaper = require('mapshaper');
const turf = require('@turf/turf');

const SZER_MIN = 2.5;        // km – węższy kawałek obcego państwa w jednostce to różnica dokładności, nie granica
const POLE_MIN = 5e6;        // m² – mniejszy kawałek jw.
const SZER_LUKI = 4;         // km – luka (ląd NE bez państwa na mapie bazowej) szersza i większa niż POLE_LUKI,
const POLE_LUKI = 3e7;       // m²   leżąca w ponad połowie na jeziorze NE, zostaje bez państwa
const UPROSZCZENIE = 400;    // m – tolerancja upraszczania (na mapie szczegółowej ok. 1–3 px przy zbliżeniu 9–10)
const DOKLADNOSC = 0.0001;   // stopnie – zaokrąglenie współrzędnych w wyniku

let dane = null;
function wczytajDane() {
  if (dane) return dane;
  const katalog = path.join(__dirname, 'dane-ne');
  const jeziora = JSON.parse(fs.readFileSync(path.join(katalog, 'jeziora.json'), 'utf8')).features
    .map(f => ({ f, bbox: turf.bbox(f) }));
  dane = { jednostki: fs.readFileSync(path.join(katalog, 'jednostki.topojson'), 'utf8'), jeziora };
  return dane;
}

// udział powierzchni kawałka leżący na jeziorach NE (0–1)
function naJeziorze(k, jeziora) {
  const bb = turf.bbox(k); let wspolne = 0;
  for (const j of jeziora) {
    if (j.bbox[0] > bb[2] || j.bbox[2] < bb[0] || j.bbox[1] > bb[3] || j.bbox[3] < bb[1]) continue;
    try { const x = turf.intersect(k, j.f); if (x) wspolne += turf.area(x); } catch { /* geometria nie do przecięcia */ }
  }
  return wspolne / Math.max(turf.area(k), 1);
}

const pierscienie = g => (g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : []);
const klucz = p => `${p[0].toFixed(5)},${p[1].toFixed(5)}`;

// mapa: FeatureCollection z id = kod gw. Zwraca nową kolekcję (te same id, właściwości i kolejność) i statystyki.
async function doprecyzujGranice(mapa) {
  const { jednostki, jeziora } = wczytajDane();
  const zgrubne = {
    type: 'FeatureCollection',
    features: mapa.features.filter(f => f.geometry).map(f => ({ type: 'Feature', properties: { gw: String(f.id) }, geometry: f.geometry }))
  };
  // 1. mozaika: każdy kawałek ma jednostkę (u) i państwo mapy bazowej (gw) albo puste pole
  const m = await mapshaper.applyCommands(
    '-i jednostki.topojson rok.json combine-files snap -union target=jednostki,rok name=mozaika ' +
    '-each "pole=this.area, obw=this.perimeter" -o mozaika.json format=geojson precision=0.000001',
    { 'jednostki.topojson': jednostki, 'rok.json': JSON.stringify(zgrubne) });
  const kawalki = JSON.parse(m['mozaika.json']).features;

  // 2. pola państw w każdej jednostce i państwo przeważające
  const wJedn = new Map();
  for (const k of kawalki) {
    const { u, gw, pole } = k.properties;
    if (u == null || gw == null) continue;
    if (!wJedn.has(u)) wJedn.set(u, new Map());
    wJedn.get(u).set(gw, (wJedn.get(u).get(gw) ?? 0) + pole);
  }
  const przewaga = new Map([...wJedn].map(([u, pola]) => [u, [...pola].sort((a, b) => b[1] - a[1])[0][0]]));
  // wierzchołki kawałków w jednostkach – kawałek spoza jednostek, który ich dotyka, to nadmiar wybrzeża (odpada)
  const wJednostkach = new Set();
  for (const k of kawalki) if (k.properties.u != null && k.geometry) for (const r of pierscienie(k.geometry)) for (const p of r) wJednostkach.add(klucz(p));

  // 3. przydział kawałków
  const staty = { calych: 0, dzielonych: 0, paskow: 0, luk: 0, wysp: 0, nadmiaru: 0, wodyBezPanstwa: 0 };
  const wynik = [];
  for (const k of kawalki) {
    if (!k.geometry) continue;
    const { u, gw, pole, obw } = k.properties;
    const szer = 2 * pole / Math.max(obw, 1) / 1000;    // średnia szerokość kawałka w km
    let cel;
    if (u == null) {                                  // ląd mapy bazowej poza jednostkami NE
      const dotyka = pierscienie(k.geometry).some(r => r.some(p => wJednostkach.has(klucz(p))));
      if (dotyka) { staty.nadmiaru++; continue; }
      cel = gw; staty.wysp++;
    } else if (!przewaga.has(u)) {
      continue;                                       // jednostka w ogóle poza państwami mapy bazowej (np. Antarktyda)
    } else if (gw == null) {
      if (szer >= SZER_LUKI && pole >= POLE_LUKI && naJeziorze(k, jeziora) > 0.5) { staty.wodyBezPanstwa++; continue; }
      cel = przewaga.get(u); staty.luk++;
    } else if (gw === przewaga.get(u)) {
      cel = gw;
    } else if (szer < SZER_MIN || pole < POLE_MIN) {
      cel = przewaga.get(u); staty.paskow++;
    } else {
      cel = gw; staty.dzielonych++;
    }
    wynik.push({ type: 'Feature', properties: { gw: cel }, geometry: k.geometry });
  }
  staty.calych = [...wJedn.values()].filter(p => p.size === 1).length;

  // 4. scalenie kawałków w państwa i uproszczenie
  const w = await mapshaper.applyCommands(
    `-i kawalki.json snap -dissolve gw -simplify dp interval=${UPROSZCZENIE} keep-shapes ` +
    `-o wynik.json format=geojson precision=${DOKLADNOSC}`,
    { 'kawalki.json': JSON.stringify({ type: 'FeatureCollection', features: wynik }) });
  const nowe = new Map(JSON.parse(w['wynik.json']).features.map(f => [f.properties.gw, f.geometry]));
  const bezZmian = [];
  const features = mapa.features.map(f => {
    const g = f.geometry && nowe.get(String(f.id));
    if (f.geometry && !g) bezZmian.push(`${f.id} ${f.properties?.name}`);
    return { ...f, geometry: g ?? f.geometry };
  });
  return { mapa: { ...mapa, features }, staty, bezZmian };
}

module.exports = { doprecyzujGranice };
