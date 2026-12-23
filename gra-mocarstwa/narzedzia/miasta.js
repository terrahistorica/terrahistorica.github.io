// ============================================================================
//  MOCARSTWA – miasta na start gry
//  Uruchomienie (w folderze gra-mocarstwa):   node narzedzia/miasta.js
//  Czyta narzedzia/miasta-dane.js (nazwy i położenia – ten plik poprawiasz ręcznie)
//  oraz mapy/<scenariusz>.geojson i scenariusze/<scenariusz>.js, a zapisuje scenariusze/miasta.js:
//    każde miasto dostaje terytorium (t), w którym leży na mapie gry. Miasto, które przez
//    uproszczone granice wypadło poza swoje państwo (np. w morze), jest przesuwane do
//    najbliższego miejsca w granicach – skrypt wypisuje takie przesunięcia.
//  Zapisuje też dla każdego terytorium:
//    w – punkty wybrzeża (nowe miasto blisko nich może mieć port),
//    k – prawdziwe miejscowości z mapa-historyczna/zrodla/miejsca.json (nazwy dla nowych miast).
//  Plik wynikowy powstaje od nowa przy każdym uruchomieniu (nie poprawiaj go ręcznie).
// ============================================================================
'use strict';
const fs = require('fs'), path = require('path');
const G = (...p) => path.join(__dirname, '..', ...p);
const r2 = x => Math.round(x * 100) / 100;
const DANE = require('./miasta-dane.js');

global.window = global;
require(G('scenariusze', '2026.js'));
for (const r of ['1936', '1914', '1945', '1962']) require(G('scenariusze', r + '.js'));

function wPierscieniu(x, y, r) {
  let w = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) w = !w;
  }
  return w;
}
const wWielokacie = (x, y, wiel) => wiel.some(w => wPierscieniu(x, y, w[0]) && !w.slice(1).some(r => wPierscieniu(x, y, r)));

// nazwy miejscowości dla nowych miast: bez liczb, nawiasów i opisów (każde słowo wielką literą albo krótki łącznik)
const MIEJSCA = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'mapa-historyczna', 'zrodla', 'miejsca.json'), 'utf8'));
const LACZNIKI = new Set(['de', 'del', 'da', 'do', 'dos', 'das', 'al', 'el', 'la', 'le', 'les', 'nad', 'i', 'am', 'an', 'der', 'en', 'sur', 'y']);
const OPISY = /(Building|Field|Yard|Island|Coliseum|Meadows|Studios|Success|Springs|Kreml|Sąd|Strefa|Rejon|Wielk|Wewnętrzn|Zamek|Camp|Tama|Jezior|Zatok|Przełęcz|Góra|Góry|Wysp|Półwysep|Cieśnin|Kanał|Most|Pałac|Plac|Obóz|Lotnisk|Baza|Cape|Lake|Pole|Dolin|Rzek|Morze|Ocean|Front|Linia|Twierdz|Granic|Szczyt|Przylądek|Pustyni|Oaza|Delta|Ujście|Wzgórz|Kopalni|Elektrowni|Huta|Stocznia|Fabryk|Uniwersytet|Ambasad|Katedr|Bazylik|Klasztor|Brama|Straße|Wschodni|Zachodni|Północn|Południow|Auschwitz|Oświęcim|Brzezinka|Buchenwald|Belsen|Dachau|Rosen|Mauthausen|Treblinka|Sobibór|Sobibor|Majdanek|Bełżec|Stutthof|Sachsenhausen|Ravensbrück|Theresienstadt|Terezín|Chełmno|Flossenbürg|Neuengamme|Dora|Jasenovac|Babi Jar|Katyń|Kreml|Karlshorst|Wendenschloss)/;
const dobraNazwa = x => !OPISY.test(x) && !/[0-9(),:;“”"„]/.test(x) && x.length <= 24 && x.split(/[\s]+/).length <= 3 && x.split(/[\s]+/).every(w => /^[A-ZĄĆĘŁŃÓŚŹŻÀ-ÝĀ-ſ']/.test(w) || LACZNIKI.has(w));
// prostokąt otaczający wielokąta (szybkie odrzucanie przy sprawdzaniu, czy punkt leży na lądzie)
const ramka = wiel => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const w of wiel) for (const [x, y] of w[0]) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return [a, b, c, d]; };

let bledy = 0, przesuniete = 0;
const wynik = {}, dodatki = {};
for (const sc of ['2026', '1936', '1914', '1945', '1962']) {
  const S = global.SCENARIUSZE[sc], grywalne = new Set(S.grywalne || []);
  const geo = JSON.parse(fs.readFileSync(G('mapy', sc + '.geojson'), 'utf8'));
  const wiel = {};
  for (const f of geo.features) wiel[f.id] = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const ramki = Object.fromEntries(Object.entries(wiel).map(([t, w]) => [t, ramka(w)]));
  const terytoriumPunktu = (lat, lng) => Object.keys(wiel).find(t => { const r = ramki[t]; return lng >= r[0] && lng <= r[1] && lat >= r[2] && lat <= r[3] && wWielokacie(lng, lat, wiel[t]); });
  // wybrzeże: środek krawędzi granicy, za którym (0,12° na zewnątrz) nie ma żadnego terytorium = morze; punkty co najmniej 0,4° od siebie, najwyżej 80
  dodatki[sc] = {};
  for (const [t, W] of Object.entries(wiel)) {
    const pkt = [];
    for (const w of W) { const r = w[0]; for (let i = 0; i < r.length - 1; i++) {
      const [x1, y1] = r[i], [x2, y2] = r[i + 1], mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dl = Math.hypot(x2 - x1, y2 - y1);
      if (!(dl > 0)) continue;
      const nx = -(y2 - y1) / dl * 0.12, ny = (x2 - x1) / dl * 0.12;
      for (const z of [1, -1]) {
        const px = mx + nx * z, py = my + ny * z;
        if (wWielokacie(px, py, W)) continue;   // ta strona to wnętrze terytorium
        if (!terytoriumPunktu(py, px)) pkt.push([r2(my), r2(mx)]);
        break;
      }
    } }
    const wybrane = [];
    for (const q of pkt) if (!wybrane.some(u => Math.hypot(u[0] - q[0], u[1] - q[1]) < 0.4)) wybrane.push(q);
    const k = wybrane.length > 80 ? 80 / wybrane.length : 1;
    const w2 = k < 1 ? wybrane.filter((_, i) => Math.floor(i * k) !== Math.floor((i - 1) * k)) : wybrane;
    dodatki[sc][t] = { w: w2.map(q => [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]), k: [] };
  }
  const zajete = new Set(Object.values(DANE[sc] || {}).flat().map(m => m[0]));
  for (const [nazwa, [lat, lng]] of Object.entries(MIEJSCA)) {
    if (!dobraNazwa(nazwa) || zajete.has(nazwa)) continue;
    const t = terytoriumPunktu(lat, lng);
    if (t && dodatki[sc][t].k.length < 20) dodatki[sc][t].k.push([nazwa, r2(lat), r2(lng)]);
  }
  const wybrzeze = (t, p, r) => dodatki[sc][t].w.some(q => Math.hypot(q[0] - p[0], (q[1] - p[1]) * Math.cos(p[0] * Math.PI / 180)) <= r);
  wynik[sc] = {};
  for (const n of Object.keys(S.narody)) {
    const lista = (DANE[sc] || {})[n];
    if (!lista) { console.log(`BŁĄD ${sc} ${n} (${S.narody[n].nazwa}): brak miast w miasta-dane.js`); bledy++; continue; }
    const ile = grywalne.has(n) ? 3 : 2;
    if (lista.length !== ile) { console.log(`BŁĄD ${sc} ${n}: ${lista.length} miast, powinno być ${ile}`); bledy++; }
    const swoje = Object.keys(S.terytoria).filter(t => S.terytoria[t].w === n);
    wynik[sc][n] = lista.map(([nazwa, lat, lng, morze], i) => {
      let t = terytoriumPunktu(lat, lng), p = [lat, lng];
      if (!t || !swoje.includes(t)) {
        // szukanie najbliższego miejsca w granicach państwa: pierścienie co 0,05° w 32 kierunkach
        let znalezione = null;
        for (let r = 0.05; r <= 3 && !znalezione; r += 0.05) {
          for (let k = 0; k < 32 && !znalezione; k++) {
            const a = k * Math.PI / 16, la = lat + r * Math.sin(a), ln = lng + r * Math.cos(a), tt = terytoriumPunktu(la, ln);
            if (tt && swoje.includes(tt)) znalezione = [tt, [r2(la), r2(ln)], r];
          }
        }
        if (!znalezione) { console.log(`BŁĄD ${sc} ${n}: ${nazwa} leży poza państwem (${t || 'morze'}) i nie ma blisko jego ziemi`); bledy++; t = swoje[0]; }
        else { console.log(`  przesunięte: ${sc} ${n} ${nazwa} o ${znalezione[2].toFixed(2)}° (było ${t || 'morze'}, jest ${znalezione[0]})`); t = znalezione[0]; p = znalezione[1]; przesuniete++; }
      }
      const T = S.terytoria[t];
      if (morze && !wybrzeze(t, p, 0.8)) console.log(`  uwaga: ${sc} ${nazwa} ma port, a wybrzeże terytorium ${t} jest dalej niż 0,8°`);
      if (i === 0 && t !== S.narody[n].stolica) console.log(`  uwaga: ${sc} ${nazwa} (stolica) leży w ${t}, a stolica państwa to terytorium ${S.narody[n].stolica}`);
      return { n: nazwa, p, t, morze: morze ? 1 : 0 };
    });
  }
  for (const n of Object.keys(DANE[sc] || {})) if (!S.narody[n]) { console.log(`BŁĄD ${sc}: w miasta-dane.js jest nieznane państwo ${n}`); bledy++; }
  const ile = Object.values(wynik[sc]).reduce((a, l) => a + l.length, 0);
  console.log(`${sc}: ${Object.keys(wynik[sc]).length} państw, ${ile} miast`);
}
const tekst = `// Miasta na start gry – plik generuje narzedzia/miasta.js z narzedzia/miasta-dane.js. Nie poprawiaj ręcznie.
// scenariusz → państwo → [{ n = nazwa, p = [szer., dł.], t = terytorium, morze = 1 (można zbudować port) }], pierwsze = stolica
window.MIASTA = ${JSON.stringify(wynik)};
// scenariusz → terytorium → { w = punkty wybrzeża [szer., dł.], k = miejscowości dla nowych miast [nazwa, szer., dł.] }
window.MIASTA_TERYTORIA = ${JSON.stringify(dodatki)};
`;
fs.writeFileSync(G('scenariusze', 'miasta.js'), tekst);
console.log(`Zapisano scenariusze/miasta.js (${Math.round(tekst.length / 1024)} KB). Błędy: ${bledy}, przesunięte: ${przesuniete}.`);
if (bledy) process.exitCode = 1;
