// Mapy do zagadek „Z którego roku ta mapa?” i mapa świata do „Gdzie to jest?” → kto-gdzie-kiedy/typy/mapy/*.js (gra wczytuje tylko potrzebną)
//   node minigry/narzedzia/mapy-lat.js        granice z mapa-historyczna/granice (stan na 31 grudnia danego roku)
'use strict';
const fs = require('fs'), path = require('path'), { graniceRoku } = require('../../mapa-historyczna/narzedzia/granice.js');
const MAPY = { mapa1992: [1992, [-11, 34, 42, 66]], mapa1961: [1961, [-19, -36, 53, 38]], mapa1964: [1964, [27, -20, 127, 40]], mapa1925: [1925, [9, -5, 62, 38]] };
const NAZWY = { 2: 'Stany Zjednoczone', 200: 'Wielka Brytania', 205: 'Irlandia', 210: 'Holandia', 211: 'Belgia', 212: 'Luksemburg', 220: 'Francja', 225: 'Szwajcaria', 230: 'Hiszpania', 235: 'Portugalia', 260: 'Niemcy', 290: 'Polska', 305: 'Austria', 310: 'Węgry', 315: 'Czechosłowacja', 325: 'Włochy', 338: 'Malta', 339: 'Albania', 343: 'Macedonia', 344: 'Chorwacja', 345: 'Jugosławia', 346: 'Bośnia i Hercegowina', 349: 'Słowenia', 350: 'Grecja', 352: 'Cypr', 355: 'Bułgaria', 359: 'Mołdawia', 360: 'Rumunia', 365: 'Rosja', 366: 'Estonia', 367: 'Łotwa', 368: 'Litwa', 369: 'Ukraina', 370: 'Białoruś', 372: 'Gruzja', 375: 'Finlandia', 380: 'Szwecja', 385: 'Norwegia', 390: 'Dania', 600: 'Maroko', 615: 'Algieria', 616: 'Tunezja', 640: 'Turcja', 645: 'Irak', 652: 'Syria', 660: 'Liban',
  404: 'Gwinea Portugalska', 411: 'Gwinea Hiszpańska', 420: 'Gambia', 432: 'Mali', 433: 'Senegal', 434: 'Dahomej', 435: 'Mauretania', 436: 'Niger', 437: 'Wybrzeże Kości Słoniowej', 438: 'Gwinea', 439: 'Górna Wolta', 450: 'Liberia', 451: 'Sierra Leone', 452: 'Ghana', 461: 'Togo', 471: 'Kamerun', 475: 'Nigeria', 481: 'Gabon', 482: 'Republika Środkowoafrykańska', 483: 'Czad', 484: 'Kongo (Brazzaville)', 490: 'Kongo (Leopoldville)', 500: 'Uganda', 501: 'Kenia', 510: 'Tanganika', 511: 'Zanzibar', 515: 'Ruanda-Urundi', 520: 'Somalia', 522: 'Somali Francuskie', 530: 'Etiopia', 540: 'Angola', 541: 'Mozambik', 550: 'Federacja Rodezji i Niasy', 560: 'Republika Południowej Afryki', 565: 'Afryka Południowo-Zachodnia', 570: 'Basuto', 571: 'Beczuana', 572: 'Suazi', 580: 'Madagaskar', 581: 'Komory', 609: 'Sahara Hiszpańska', 620: 'Libia', 625: 'Sudan', 630: 'Iran', 651: 'Egipt', 663: 'Jordania', 666: 'Izrael', 670: 'Arabia Saudyjska', 678: 'Jemen', 681: 'Aden', 690: 'Kuwejt', 692: 'Bahrajn', 694: 'Katar', 696: 'Oman Traktatowy', 698: 'Maskat i Oman', 6511: 'Strefa Gazy', 6631: 'Zachodni Brzeg', 6812: 'Protektorat Adenu' };
const RAD = Math.PI / 180, W = 1000, merc = f => Math.log(Math.tan(Math.PI / 4 + f * RAD / 2)) / RAD;
const tnij = (p, wew, prz) => { const w = []; for (let i = 0; i < p.length; i++) { const a = p[(i + p.length - 1) % p.length], b = p[i]; if (wew(b)) { if (!wew(a)) w.push(prz(a, b)); w.push(b); } else if (wew(a)) w.push(prz(a, b)); } return w; };
const os = (k, v) => (a, b) => { const t = (v - a[k]) / (b[k] - a[k]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
const upr = (p, e) => { const d = (q, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return l ? Math.abs(x * (a[1] - q[1]) - (a[0] - q[0]) * y) / l : Math.hypot(q[0] - a[0], q[1] - a[1]); }, u = new Set([0, p.length - 1]), st = [[0, p.length - 1]]; while (st.length) { const [i, j] = st.pop(); let m = 0, n = -1; for (let k = i + 1; k < j; k++) { const x = d(p[k], p[i], p[j]); if (x > m) { m = x; n = k; } } if (m > e) { u.add(n); st.push([i, n], [n, j]); } } return p.filter((_, i) => u.has(i)); };
const pole = p => { let s = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; s += p[i][0] * q[1] - q[0] * p[i][1]; } return Math.abs(s / 2); };
const srodek = p => { let s = 0, x = 0, y = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; s += c; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; } return [x / (3 * s), y / (3 * s)]; };
const wielok = f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates, wynik = {};
for (const [id, [rok, b]] of Object.entries(MAPY)) {
  const sk = W / (b[2] - b[0]), X = l => (l - b[0]) * sk, Y = f => (merc(b[3]) - merc(f)) * sk, H = Y(b[1]), F = graniceRoku(rok).features.filter(f => f.geometry), kraje = [], wier = [];
  for (const f of F) {
    let d = '', naj = null; const kl = new Set();
    for (const w of wielok(f)) for (const [nr, r] of w.entries()) {
      let p = r.map(([x, y]) => [X(x), Y(Math.max(-80, Math.min(84, y)))]);
      if (!nr) for (const q of r) if (q[0] > b[0] - 1 && q[0] < b[2] + 1 && q[1] > b[1] - 1 && q[1] < b[3] + 1) kl.add(q.map(v => v.toFixed(1)).join());
      p = tnij(p, q => q[0] >= -5, os(0, -5)); p = tnij(p, q => q[0] <= W + 5, os(0, W + 5)); p = tnij(p, q => q[1] >= -5, os(1, -5)); p = tnij(p, q => q[1] <= H + 5, os(1, H + 5));
      if (p.length < 3 || pole(p) < .8) continue; const a = pole(p), dz = a < 60 ? 100 : 10; p = upr([...p, p[0]], a < 60 ? .08 : .6); if (p.length < 4) continue;
      if (!nr && (!naj || a > naj.a)) naj = { a, s: srodek(p) };
      d += 'M' + p.slice(0, -1).map(q => q.map(v => Math.round(v * dz) / dz).join(' ')).join('L') + 'Z';
    }
    if (d) { kraje.push({ id: f.properties.gwcode ?? f.id, d, a: naj ? naj.a : 0, s: naj ? naj.s : [0, 0] }); wier.push(kl); }
  }
  // kolory: sąsiedzi (wspólne punkty granicy) nie mogą mieć tego samego
  const kol = []; [...kraje.keys()].sort((x, y) => kraje[y].a - kraje[x].a).forEach(i => { const zaj = new Set(); kraje.forEach((_, j) => { if (kol[j] !== undefined && j !== i) { for (const q of wier[i]) if (wier[j].has(q)) { zaj.add(kol[j]); break; } } }); const ile = [0, 1, 2, 3, 4, 5].map(k => kol.filter(x => x === k).length); kol[i] = [0, 1, 2, 3, 4, 5].filter(k => !zaj.has(k)).sort((x, y) => ile[x] - ile[y])[0] ?? 0; });
  wynik[id] = { w: W, h: Math.round(H), k: kraje.map((x, i) => [NAZWY[x.id] || '', kol[i], Math.round(x.a), Math.round(x.s[0]), Math.round(x.s[1]), x.d]) };
  console.log(id, Math.round(H), kraje.length, 'bez nazwy:', kraje.filter(x => !NAZWY[x.id]).map(x => x.id).join(',') || '–', JSON.stringify(wynik[id]).length);
}
let d = ''; for (const f of graniceRoku(2019).features) for (const w of wielok(f)) { let p = w[0].map(([x, y]) => [(x + 180) / 360 * W, (90 - y) / 360 * W]); if (pole(p) < 1) continue; p = upr([...p, p[0]], .6); if (p.length > 3) d += 'M' + p.map(q => q.map(v => Math.round(v * 10) / 10).join(' ')).join('L') + 'Z'; }
wynik.swiat = d; console.log('świat', d.length);
const KAT = path.join(__dirname, '../kto-gdzie-kiedy/typy/mapy'); fs.mkdirSync(KAT, { recursive: true });
for (const [id, x] of Object.entries(wynik)) fs.writeFileSync(path.join(KAT, id + '.js'), `// Plik tworzy minigry/narzedzia/mapy-lat.js. Kraj: [nazwa, kolor, pole, x, y, ścieżka]\n(window.MAPY_LAT = window.MAPY_LAT || {}).${id} = ${JSON.stringify(x)};\n`);
