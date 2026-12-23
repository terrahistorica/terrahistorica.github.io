// ============================================================================
//  MOCARSTWA – mapy i scenariusze 1914, 1945, 1962
//  Uruchomienie (w folderze gra-mocarstwa):   node narzedzia/scenariusze-dawne.js [rok …]
//  Czyta narzedzia/dane-dawne.js, narzedzia/dane1936.txt (nazwy, właściciele) i ../mapa-historyczna/lata/<rok>.geojson,
//  a zapisuje mapy/<rok>.geojson i scenariusze/<rok>.js. Potem uruchom:  node narzedzia/ksztalty.js  i  node narzedzia/miasta.js
//  Biblioteki bierze z ../mapa-historyczna/narzedzia/node_modules (polygon-clipping, topojson).
//  Sprawdzian:  node narzedzia/scenariusze-dawne.js proba   – liczy sąsiedztwa z mapy 1936 i porównuje z gotowym scenariuszem.
// ============================================================================
'use strict';
const fs = require('fs'), path = require('path'), G = (...p) => path.join(__dirname, '..', ...p), MOD = p => require(G('..', 'mapa-historyczna', 'narzedzia', 'node_modules', p));
const pc0 = MOD('polygon-clipping'), pc = pc0.default || pc0, { topology } = MOD('topojson-server'), { feature } = MOD('topojson-client'), DANE = require('./dane-dawne.js');
const TOL = 0.05, MORZE = 360, LAD = 12;

// ---- geometria ----
const poly = g => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
const poleP = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return Math.abs(a / 2); };
const ramkaR = r => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of r) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a, b, c, d]; };
const wPier = (x, y, r) => { let w = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) w = !w; } return w; };
const RAD = Math.PI / 180, xyz = ([lng, lat]) => { const c = Math.cos(lat * RAD) * 6371; return [c * Math.cos(lng * RAD), c * Math.sin(lng * RAD), 6371 * Math.sin(lat * RAD)]; }, odl = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// punkt najdalej od brzegu (największy kawałek): siatka, potem dokładniej wokół najlepszego
function srodek(wiel) {
  const P = wiel.slice().sort((a, b) => poleP(b[0]) - poleP(a[0]))[0], [x0, y0, x1, y1] = ramkaR(P[0]), odc = []; for (const r of P) for (let i = 1; i < r.length; i++) odc.push([r[i - 1], r[i]]);
  const krok0 = Math.max(1, Math.floor(odc.length / 1500)), l = odc.filter((_, i) => i % krok0 === 0 || odc.length < 1500), d = (x, y) => { let m = Infinity; for (const [a, b] of l) { const dx = b[0] - a[0], dy = b[1] - a[1], u = dx || dy ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))) : 0, q = Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy); if (q < m) m = q; } return m; };
  const w = (x, y) => wPier(x, y, P[0]) && !P.slice(1).some(r => wPier(x, y, r)); let best = null, bd = -1, hx = (x1 - x0) / 24, hy = (y1 - y0) / 24, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, n = 12;
  for (let runda = 0; runda < 5; runda++) { for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = cx + i * hx, y = cy + j * hy; if (!w(x, y)) continue; const q = d(x, y); if (q > bd) { bd = q; best = [x, y]; } } if (best) { [cx, cy] = best; n = 6; hx /= 5; hy /= 5; } else { hx /= 2; hy /= 2; n *= 2; } }
  best = best || P[0][0]; return [Math.round(best[1] * 1000) / 1000, Math.round(best[0] * 1000) / 1000];
}
// podział państwa na regiony (prostokąty po kolei, reszta do ostatniego albo najbliższego)
function podziel(f, plan) {
  let reszta = f.wiel; const cz = [];
  plan.forEach(([nazwa, boxy], k) => {
    const tid = k ? `${f.tid}-${k + 1}` : f.tid; if (!reszta.length) { cz.push({ tid, nazwa, wiel: [] }); return; }
    if (!boxy) { cz.push({ tid, nazwa, wiel: reszta }); reszta = []; return; }
    const B = boxy.map(([a, b, c, d]) => [[[a, b], [c, b], [c, d], [a, d], [a, b]]]), w = pc.intersection(reszta, B.length > 1 ? pc.union(...B.map(x => [x])) : [B[0]]); cz.push({ tid, nazwa, wiel: w }); reszta = pc.difference(reszta, ...B.map(x => [x]));
  });
  for (const p of reszta) { const r = ramkaR(p[0]), m = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; let c = null, d = Infinity; for (const x of cz) for (const q of x.wiel) for (let i = 0; i < q[0].length; i += 5) { const o = Math.hypot(q[0][i][0] - m[0], q[0][i][1] - m[1]); if (o < d) { d = o; c = x; } } if (c) c.wiel = c.wiel.concat([p]); }
  // okruchy z cięcia prostokątem (oderwane kawałki lądu stykające się z innym regionem) – do regionu, z którym mają najdłuższą granicę
  for (const x of cz) { if (!x.wiel.length) { console.log('  PUSTY REGION', x.tid, x.nazwa); continue; } x.wiel = x.wiel.filter(p => poleP(p[0]) > 1e-4); }
  return cz.filter(x => x.wiel.length);
}
function dp(p, tol) {   // uproszczenie linii (Douglas–Peucker)
  if (p.length < 3) return p; const zost = new Uint8Array(p.length), stos = [[0, p.length - 1]]; zost[0] = zost[p.length - 1] = 1; const zamk = p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1];
  if (zamk) { let m = 0, k = 0; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]); if (d > m) { m = d; k = i; } } if (k) { zost[k] = 1; stos.length = 0; stos.push([0, k], [k, p.length - 1]); } }
  while (stos.length) { const [a, b] = stos.pop(), [x1, y1] = p[a], [x2, y2] = p[b], dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy; let m = 0, k = 0; for (let i = a + 1; i < b; i++) { const u = L ? Math.max(0, Math.min(1, ((p[i][0] - x1) * dx + (p[i][1] - y1) * dy) / L)) : 0, d = Math.hypot(p[i][0] - x1 - u * dx, p[i][1] - y1 - u * dy); if (d > m) { m = d; k = i; } } if (m > tol) { zost[k] = 1; stos.push([a, k], [k, b]); } }
  return p.filter((_, i) => zost[i]);
}
// uproszczona mapa ze wspólnymi granicami (bez szpar między sąsiadami)
function uprosc(teryt) {
  const T = topology({ m: { type: 'GeometryCollection', geometries: teryt.map(t => ({ type: 'MultiPolygon', id: t.tid, properties: { n: t.nazwa }, coordinates: t.wiel })) } });
  T.arcs = T.arcs.map(a => dp(a, TOL)); const F = feature(T, T.objects.m).features, r2 = x => Math.round(x * 100) / 100;
  return F.map((f, i) => {
    const orig = teryt[i].wiel; let w = poly(f.geometry).map(P => P.map(r => r.map(q => [r2(q[0]), r2(q[1])]).filter((q, k, l) => !k || q[0] !== l[k - 1][0] || q[1] !== l[k - 1][1])).filter((r, k) => r.length >= 4 && (k === 0 || poleP(r) > 0.002))).filter(P => P.length && P[0].length >= 4 && poleP(P[0]) > 0.0008);
    if (!w.length) { const P = orig.slice().sort((a, b) => poleP(b[0]) - poleP(a[0]))[0]; w = [[P[0].map(q => [Math.round(q[0] * 1000) / 1000, Math.round(q[1] * 1000) / 1000])]]; }
    return { type: 'Feature', id: teryt[i].tid, properties: { n: teryt[i].nazwa }, geometry: w.length === 1 ? { type: 'Polygon', coordinates: w[0] } : { type: 'MultiPolygon', coordinates: w } };
  });
}
// sąsiedztwa: l = ląd (do 12 km), m = morze (do 360 km i bez innego kraju po drodze), o = ocean (odcięte wyspy i lista „linki”)
function sasiedztwa(teryt, linki) {
  const sas = {}, siatka = new Map(), rz = {}; for (const t of teryt) sas[t.tid] = {};
  teryt.forEach((t, nr) => { const mam = new Set(); rz[t.tid] = []; for (const P of t.wiel) for (const r of P) r.forEach((q, i) => {
    const a = r[i ? i - 1 : 0], n = Math.min(400, Math.ceil(odl(xyz(a), xyz(q)) / 10)) || 1;   // długie proste odcinki (cięcia prostokątem) – punkty co 10 km
    for (let k = 1; k <= n; k++) { const p = [a[0] + (q[0] - a[0]) * k / n, a[1] + (q[1] - a[1]) * k / n], X = xyz(p), kl = X.map(v => Math.floor(v / LAD)).join(), s = siatka.get(kl); if (!s) siatka.set(kl, [[X, nr]]); else if (!s.some(y => y[1] === nr && odl(y[0], X) < 2)) s.push([X, nr]); const g = X.map(v => Math.floor(v / 14)).join(); if (!mam.has(g)) { mam.add(g); rz[t.tid].push([X, p]); } }
  }); });
  for (const [kl, l] of siatka) { const [a, b, c] = kl.split(',').map(Number); for (let i = 0; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const m = siatka.get([a + i, b + j, c + k].join()); if (m) for (const x of l) for (const y of m) if (x[1] !== y[1] && !sas[teryt[x[1]].tid][teryt[y[1]].tid] && odl(x[0], y[0]) < LAD) { sas[teryt[x[1]].tid][teryt[y[1]].tid] = 'l'; sas[teryt[y[1]].tid][teryt[x[1]].tid] = 'l'; } } }
  const kula = {}, ramki = {}; for (const t of teryt) { const l = rz[t.tid], s = [0, 1, 2].map(i => l.reduce((a, x) => a + x[0][i], 0) / l.length); kula[t.tid] = { s, r: Math.max(...l.map(x => odl(x[0], s))) }; ramki[t.tid] = t.wiel.map(P => ramkaR(P[0])); }
  const blisko = (a, b, prog) => { if (odl(kula[a].s, kula[b].s) - kula[a].r - kula[b].r > prog) return null; let d = Infinity, w = null; for (const x of rz[a]) { if (odl(x[0], kula[b].s) - kula[b].r > Math.min(prog, d)) continue; for (const y of rz[b]) { const o = odl(x[0], y[0]); if (o < d) { d = o; w = [x[1], y[1]]; } } } return w && d <= prog ? { d, w } : null; };
  const zaslania = (a, b, [p, q]) => { let q2 = q; if (Math.abs(p[0] - q[0]) > 180) q2 = [q[0] + (p[0] > 0 ? 360 : -360), q[1]]; const L = Math.hypot(q2[0] - p[0], q2[1] - p[1]), N = 60; for (const t of teryt) { if (t.tid === a || t.tid === b) continue; let ile = 0; for (let i = 1; i < N; i++) { let x = p[0] + (q2[0] - p[0]) * i / N; const y = p[1] + (q2[1] - p[1]) * i / N; if (x > 180) x -= 360; if (x < -180) x += 360; if (t.wiel.some((P, k) => { const R = ramki[t.tid][k]; return x >= R[0] && x <= R[2] && y >= R[1] && y <= R[3] && wPier(x, y, P[0]); })) ile++; } if (ile / N * L > 0.15) return true; } return false; };
  const ids = teryt.map(t => t.tid); for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const a = ids[i], b = ids[j]; if (sas[a][b]) continue; const x = blisko(a, b, MORZE); if (x && !zaslania(a, b, x.w)) { sas[a][b] = 'm'; sas[b][a] = 'm'; } }
  for (const a of ids) if (!Object.keys(sas[a]).length) ids.filter(b => b !== a).map(b => [(blisko(a, b, 6000) || { d: 1e9 }).d, b]).sort((x, y) => x[0] - y[0]).slice(0, 2).forEach(([, b]) => { sas[a][b] = 'o'; sas[b][a] = 'o'; });
  for (const [a, b] of linki || []) if (sas[a] && sas[b]) { if (!sas[a][b]) { sas[a][b] = 'o'; sas[b][a] = 'o'; } } else console.log('  brak końca połączenia', a, b);
  return sas;
}
// kolory państw bez zadanego koloru: z palety, inne niż u sąsiadów
const PALETA = ['#8e6c8a', '#5f8f7a', '#b08d57', '#6a7fb5', '#a8695a', '#7c9a4e', '#c27c9a', '#4f8fa3', '#9a7b4f', '#7468a8', '#5c9c6a', '#b7745a', '#8a9a5b', '#6d8fb3', '#a3667d', '#5a8c8c'];
function koloruj(narody, sasN, stale) {
  const kol = Object.assign({}, stale); for (const n of narody.slice().sort((a, b) => (sasN[b] || new Set()).size - (sasN[a] || new Set()).size || (a < b ? -1 : 1))) { if (kol[n]) continue; const zaj = new Set([...(sasN[n] || [])].map(s => kol[s])), h = [...n].reduce((a, c, i) => a + c.charCodeAt(0) * (i + 3), 0); let c; for (let k = 0; k < PALETA.length; k++) { c = PALETA[(h + k) % PALETA.length]; if (!zaj.has(c)) break; } kol[n] = c; } return kol;
}
const wiersze = Object.fromEntries(fs.readFileSync(path.join(__dirname, 'dane1936.txt'), 'utf8').split(/\r?\n/).filter(l => l && !l.startsWith('#')).map(l => l.split('|')).map(w => [w[0], w]));
const wczytaj = rok => JSON.parse(fs.readFileSync(G('..', 'mapa-historyczna', 'lata', rok + '.geojson'), 'utf8')).features.map(f => ({ tid: String(f.properties.gwcode), nazwa: f.properties.name, wiel: poly(f.geometry) }));

function zbuduj(rok) {
  const D = DANE[rok], t0 = Date.now(); let teryt = [];
  for (const f of wczytaj(rok)) { f.nazwa = (D.nazwy || {})[f.tid] || (D.panstwa[f.tid] && !(wiersze[f.tid] && wiersze[f.tid][2] === f.tid) ? D.panstwa[f.tid] : (wiersze[f.tid] || [])[1]); if (!f.nazwa) console.log('  BRAK NAZWY', f.tid); teryt = teryt.concat(D.podzial[f.tid] ? podziel(f, D.podzial[f.tid]) : [f]); }
  // terytorium państwa, które istniało, nosi jego nazwę (np. Persja); kolonie z dane1936 zachowują swoje
  for (const t of teryt) if (!D.podzial[t.tid] && D.panstwa[t.tid] && !(D.nazwy || {})[t.tid]) t.nazwa = t.tid === '200' ? 'Wielka Brytania' : D.panstwa[t.tid].replace(/ \((RFN|NRD)\)$/, '');
  const wl = t => { const b = t.split('-')[0]; return (D.wlasciciele || {})[t] || (D.wlasciciele || {})[b] || (D.panstwa[b] ? b : (wiersze[b] || [])[2]); };
  const T = {}, sas = sasiedztwa(teryt, D.linki); for (const [k, v] of Object.entries(D.poprawki || {})) { const [a, b] = k.split('|'); sas[a][b] = sas[b][a] = v; } for (const t of teryt) { const w = wl(t.tid); if (!w || !D.panstwa[w]) console.log('  ZŁY WŁAŚCICIEL', t.tid, t.nazwa, w); T[t.tid] = { n: t.nazwa, w, s: srodek(t.wiel), sas: Object.fromEntries(Object.entries(sas[t.tid]).sort((a, b) => (a[0] < b[0] ? -1 : 1))) }; }
  const sn = {}; for (const [a, X] of Object.entries(T)) for (const b of Object.keys(X.sas)) if (T[b].w !== X.w) (sn[X.w] = sn[X.w] || new Set()).add(T[b].w);
  const panstwa = Object.keys(D.panstwa); for (const n of panstwa) if (!T[n]) console.log('  PAŃSTWO BEZ ZIEMI', n, D.panstwa[n]); for (const c of Object.values(D.ciesniny)) if (!T[c]) console.log('  CIEŚNINA', c); for (const n of D.grywalne) if (!D.panstwa[n]) console.log('  GRYWALNE', n);
  const kol = koloruj(panstwa, sn, D.kolory), N = Object.fromEntries(panstwa.map(n => [n, { nazwa: D.panstwa[n], kolor: kol[n], stolica: n, agresja: 0.1 }]));
  const scen = { id: String(rok), mapa: `mapy/${rok}.geojson`, ciesniny: D.ciesniny, narody: N, terytoria: T, sojusze: [], wojny: [], relacje: [], grywalne: D.grywalne.map(String), nazwa: D.nazwa, rok: D.rok, kwartal: D.kwartal, opis: D.opis, epoka: D.epoka };
  for (const k of ['drzewko', 'atom', 'sprzet', 'ocieplenie', 'progi']) if (D[k] !== undefined) scen[k] = D[k];
  const mapa = JSON.stringify({ type: 'FeatureCollection', features: uprosc(teryt) }), txt = JSON.stringify(scen); fs.writeFileSync(G('mapy', rok + '.geojson'), mapa);
  fs.writeFileSync(G('scenariusze', rok + '.js'), `// Scenariusz ${rok} – plik wygenerowany przez narzedzia/scenariusze-dawne.js z narzedzia/dane-dawne.js. Nie poprawiaj ręcznie.\n// Każde terytorium: n = nazwa, w = właściciel, s = środek [szer, dł], sas = sąsiedzi (l = ląd, m = morze, o = ocean). ciesniny = terytorium, którego właściciel kontroluje cieśninę.\nwindow.SCENARIUSZE = window.SCENARIUSZE || {};\nwindow.SCENARIUSZE['${rok}'] = ${txt};\n`);
  console.log(`${rok}: państw ${panstwa.length} (mocarstw ${D.grywalne.length}), terytoriów ${teryt.length}, mapa ${Math.round(mapa.length / 1024)} KB, scenariusz ${Math.round(txt.length / 1024)} KB, ${Math.round((Date.now() - t0) / 1000)} s`);
}
if (process.argv[2] === 'proba') {
  global.window = global; require(G('scenariusze', '1936.js')); const S = global.SCENARIUSZE['1936'].terytoria, teryt = wczytaj(1936).filter(f => !Object.keys(S).some(t => t.startsWith(f.tid + '-'))), sas = sasiedztwa(teryt, []); let zg = 0; const r = [];
  for (const a of teryt) for (const b of teryt) if (a.tid < b.tid) { const x = S[a.tid].sas[b.tid], y = sas[a.tid][b.tid]; if (x === 'o') continue; if (x === y) { if (x) zg++; } else r.push(`${a.nazwa}–${b.nazwa}: jest ${x || '-'}, wyszło ${y || '-'}`); }
  console.log(`zgodne ${zg}, różne ${r.length}`); console.log(r.slice(0, 40).join('\n'));
} else for (const r of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(DANE)) zbuduj(+r);
