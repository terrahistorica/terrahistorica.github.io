// Etap 2, część 2: współrzędne a kraj i miejscowość. Użycie: node etap2-miejsca.js <część> <ile części> <cities5000.txt>
const { fs, path, GLOWNY, WYNIKI, DANE, json, wczytaj } = require('./wspolne.js');
const [i0, n0, MIASTA] = [+process.argv[2], +process.argv[3], process.argv[4]];
const w = wczytaj().filter(z => z._plikRok <= 2019);
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const R = Math.PI / 180;
const km = (a, b, c, d) => { const x = Math.sin((c - a) * R / 2) ** 2 + Math.cos(a * R) * Math.cos(c * R) * Math.sin((d - b) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
function mapa(rok) {
  return json(path.join(GLOWNY, 'mapa-historyczna', 'lata', rok + '.geojson')).features.filter(f => f.geometry).map(f => {
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    return { gw: f.properties.gwcode, name: f.properties.name, polys: polys.map(p => { let b = [181, 91, -181, -91]; for (const [x, y] of p[0]) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } return { p, b }; }) };
  });
}
const wPierscieniu = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const zawiera = (f, x, y) => f.polys.some(({ p, b }) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && wPierscieniu(x, y, p[0]) && !p.slice(1).some(h => wPierscieniu(x, y, h)));
function odleglosc(f, x, y) { // km do najbliższego odcinka granicy (przybliżenie lokalne, z przejściem przez 180°)
  let best = 1e9; const c = Math.cos(y * R);
  for (const { p } of f.polys) { const r = p[0]; for (let i = 1; i < r.length; i++) {
    let ax = r[i - 1][0] - x, bx = r[i][0] - x; if (ax > 180) ax -= 360; if (ax < -180) ax += 360; if (bx > 180) bx -= 360; if (bx < -180) bx += 360;
    if (Math.abs(ax - bx) > 180) continue; // odcinek po przeciwnej stronie globu
    ax *= c * 111.2; bx *= c * 111.2; const ay = (r[i - 1][1] - y) * 111.2, by = (r[i][1] - y) * 111.2, dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0, d = Math.hypot(ax + t * dx, ay + t * dy); if (d < best) best = d; } }
  return best;
}
const slownik = json(path.join(DANE, 'obiekty.json')).panstwa, gwP = {}, plG = {};
slownik.forEach(p => { gwP[p.nazwa] = p.gw; p.gw.forEach(g => (plG[g] ??= []).push(p.nazwa)); });
gwP['Rosja'] = [365]; gwP['ZSRR'] = [365];
// --- miasta GeoNames
const potrzebne = new Map; // nazwa -> null
const krajeN = new Set([...slownik.map(p => norm(p.nazwa)), 'usa', 'afryka', 'europa', 'azja', 'antarktyda', 'ksiezyc', 'meksyk', 'panama', 'kuwejt', 'gwatemala', 'luksemburg', 'dzibuti', 'singapur', 'salwador', 'gibraltar', 'hongkong']);
const czlony = z => { const s = z.nazwa.split(' – ').pop(), mr = z.miejsceRegion || '';
  const czesci = t => t.split(/[;,()\/]| i | oraz | – | koło | pod | w /).map(norm).filter(x => x.length > 2 && !krajeN.has(x));
  if (z.nazwa.includes(' – ') && s.length < 45) return { zrodlo: 'nazwa', t: czesci(s), alt: czesci(mr) };
  return { zrodlo: 'miejsceRegion', t: czesci(mr), alt: [] }; };
const moje = w.filter(z => z._plikRok % n0 === i0);
moje.forEach(z => { z._c = czlony(z); [...z._c.t, ...z._c.alt].forEach(t => potrzebne.set(t, [])); });
for (const l of fs.readFileSync(MIASTA, 'utf8').split('\n')) { const k = l.split('\t'); if (k.length < 15) continue; const seen = new Set; for (const a of [k[1], k[2], ...k[3].split(',')]) { const n = norm(a); if (!seen.has(n) && potrzebne.has(n)) { seen.add(n); potrzebne.get(n).push([+k[4], +k[5], k[8], +k[14], k[1]]); } } }
const dzis = mapa(2019), wyn = [];
if (i0 === 0) for (const [n, x, y, min, max] of [['Titanic', -49.9483, 41.7269, 450, 750], ['Bermudy', -64.69, 32.33, 900, 1150], ['Kursk', 37.57, 69.665, 20, 200], ['Warszawa–granica Polski', 21.01, 52.23, 100, 200], ['Fidżi–Vanuatu przez 180°', -179.5, -17.7, 0, 200]]) {
  const d = n.startsWith('Warszawa') ? odleglosc(dzis.find(f => f.gw === 290), x, y) : Math.min(...dzis.map(f => odleglosc(f, x, y))); console.log('TEST', n, Math.round(d), 'km', d >= min && d <= max ? 'OK' : 'ŹLE'); }
for (let rok = 1900; rok <= 2019; rok++) {
  if (rok % n0 !== i0) continue; const ww = moje.filter(z => z._plikRok === rok); if (!ww.length) continue;
  const daw = mapa(rok);
  for (const z of ww) {
    const x = z.lng, y = z.lat, tu = daw.filter(f => zawiera(f, x, y)), tuD = dzis.filter(f => zawiera(f, x, y)), codes = new Set((z.panstwa || []).flatMap(p => gwP[p] || []));
    const o = { id: z.id, rok, kat: z._kategoria, nazwa: z.nazwa, miejsce: z.miejsceRegion || '', lat: y, lng: x, panstwa: z.panstwa, tuKraj: [...new Set([...tu, ...tuD].map(f => (plG[f.gw] || [f.name])[0]))] };
    // 1) kraj
    if ([...tu, ...tuD].some(f => codes.has(f.gw))) o.kraj = 'OK';
    else {
      const kand = [...daw, ...dzis].filter(f => codes.has(f.gw)); let best = 1e9, kto = ''; for (const f of kand) { const d = odleglosc(f, x, y); if (d < best) { best = d; kto = (plG[f.gw] || [f.name])[0]; } }
      o.kmDoKraju = kand.length ? Math.round(best) : null; o.najblizszy = kto;
      const tekst = norm(`${z.nazwa} ${z.miejsceRegion || ''} ${z.opis}`), nazwyTu = [...tu, ...tuD].flatMap(f => plG[f.gw] || []);
      const wsp = nazwyTu.some(nm => { const q = norm(nm).split(' ')[0]; return tekst.includes(q.slice(0, Math.max(4, q.length - 2))); });
      o.kraj = best <= 30 ? 'przy granicy lub brzegu' : wsp ? 'kraj tylko w tekście' : !kand.length ? 'brak obrysu kraju' : 'NIEZGODNY';
      if (o.kraj === 'NIEZGODNY') for (const [n, a, b] of [['odwrócony znak szerokości', x, -y], ['odwrócony znak długości', -x, y], ['zamienione szerokość i długość', y, x]]) if (kand.some(f => zawiera(f, a, b))) o.podpowiedz = n;
    }
    // 2) morze
    if (!tu.length && !tuD.length) { let d = 1e9; for (const f of dzis) if (d > 15) d = Math.min(d, odleglosc(f, x, y)); o.kmDoLadu = Math.round(d); }
    // 3) miejscowość z nazwy
    const spr = t => { let r = null; for (const n of t) for (const c of potrzebne.get(n) || []) { const d = km(y, x, c[0], c[1]); if (!r || d < r.km) r = { km: Math.round(d), miasto: c[4], kraj: c[2], szukane: n, ref: [c[0], c[1]] }; } return r; };
    const g = spr(z._c.t); if (g) { o.miasto = g; o.miastoZrodlo = z._c.zrodlo; if (g.km > 25) { const a = spr(z._c.alt); if (a) o.miastoAlt = a; } }
    wyn.push(o);
  }
}
fs.mkdirSync(path.join(WYNIKI, 'robocze'), { recursive: true });
fs.writeFileSync(path.join(WYNIKI, 'robocze', `miejsca-${i0}.json`), JSON.stringify(wyn));
console.log('część', i0, wyn.length);
