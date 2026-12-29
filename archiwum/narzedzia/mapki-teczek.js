// Mapki tras do teczek: czyta plansze z dane/teczki/<id>.json i zapisuje gotowe rysunki teczki/<id>/mapa-<plansza>.svg
//   node archiwum/narzedzia/mapki-teczek.js [id teczki]      (bez id – wszystkie ze spisu)
// Pełne opracowanie może mieć własne mapki w polu „mapki” (dane/opracowania/<id>.json), w tym samym zapisie co plansze.
// Granice: mapa-historyczna/granice/<rok>.json; jeziora: mapa-historyczna/narzedzia/dane-ne; rzeki: dane-ne/rzeki.json (Natural Earth, domena publiczna).
// Plansza z polem "obraz" (gotowe zdjęcie mapy) albo "schemat" (kto komu podlega) nie potrzebuje rysunku i jest pomijana.
// Trasa ma "punkty" [[lat, lng], …] albo "rzeki" ["Tom’", "Ob"] z "od" i "do" – wtedy idzie biegiem rzek, a skrypt podaje jej długość.
const fs = require('fs'), path = require('path');
const A = path.join(__dirname, '..'), M = path.join(A, '..', 'mapa-historyczna');
const json = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const esc = t => String(t).replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[z]);
const RAD = Math.PI / 180, SZER = 900, z1 = x => Math.round(x * 10) / 10;

/** Odwzorowanie stożkowe Lamberta dla obszaru [zachód, południe, wschód, północ]; rysunek ma 900 jednostek szerokości. */
function odwzorowanie([z, s, w, n]) {
  const f1 = (s + (n - s) / 6) * RAD, f2 = (n - (n - s) / 6) * RAD, l0 = (z + w) / 2, t = f => Math.tan(Math.PI / 4 + f / 2);
  const k = Math.log(Math.cos(f1) / Math.cos(f2)) / Math.log(t(f2) / t(f1)), F = Math.cos(f1) * t(f1) ** k / k;
  const p = (lng, lat) => { const r = F / t(Math.max(-60, Math.min(89, lat)) * RAD) ** k, a = k * (lng - l0) * RAD; return [r * Math.sin(a), r * Math.cos(a)]; };
  const polX = p(w, n)[0], gora = p(w, n)[1], dol = p(l0, s)[1], sk = SZER / (2 * polX);      // rysunek mieści się w całości w obszarze (bez pustych rogów)
  return { rzut: (lng, lat) => { const [x, y] = p(lng, lat); return [(x + polX) * sk, (y - gora) * sk]; }, wys: Math.round((dol - gora) * sk) };
}
const odleglosc = (a, b) => { const x = Math.sin((b[1] - a[1]) * RAD / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin((b[0] - a[0]) * RAD / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const najblizszy = (linia, p) => linia.reduce((n, q, i) => { const d = odleglosc(q, p); return d < n.d ? { i, d } : n; }, { i: 0, d: Infinity });
const odcinek = (l, a, b) => a <= b ? l.slice(a, b + 1) : l.slice(b, a + 1).reverse();

function trasaRzekami(rzeki, t) {
  const cel = [t.do[1], t.do[0]], wynik = [];
  let tu = [t.od[1], t.od[0]];
  t.rzeki.forEach((nazwa, nr) => {
    const linie = rzeki.filter(r => r.n === nazwa).flatMap(r => r.l);
    if (!linie.length) throw Error('Nie ma rzeki: ' + nazwa);
    const nast = t.rzeki[nr + 1];                                               // koniec odcinka: ujście do następnej rzeki albo cel
    const konce = nast ? rzeki.filter(r => r.n === nast).flatMap(r => r.l).flat() : [cel];
    let naj = null;
    for (const l of linie) {
      const a = najblizszy(l, tu);
      const b = konce.reduce((n, k) => { const q = najblizszy(l, k); return q.d < n.d ? q : n; }, { d: Infinity });
      if (!naj || a.d + b.d < naj.a.d + naj.b.d) naj = { l, a, b };
    }
    const cz = odcinek(naj.l, naj.a.i, naj.b.i);
    wynik.push(...cz); tu = cz.at(-1);
  });
  return wynik;
}

/** Ramka na stronie ma proporcje 4:3 i przycina rysunek. Gdy któryś podpis by się nie zmieścił, obszar rośnie, aż wszystko widać. */
function dopasujObszar(pl) {
  let o = [...pl.obszar];
  const brak = o => {
    const { rzut, wys } = odwzorowanie(o), W = Math.min(SZER, wys / .75), H = Math.min(wys, SZER * .75), l = (SZER - W) / 2, g = (wys - H) / 2, b = [0, 0, 0, 0];
    for (const p of pl.punkty ?? []) {
      const [x, y] = rzut(p.lng, p.lat), t = p.nazwa.length * (p.cel ? 15.5 : 14), k = p.podpis ?? 'prawo', m = 14;
      const [x1, x2, y1, y2] = k === 'prawo' ? [x - 9, x + 16 + t, y - 16, y + 16] : k === 'lewo' ? [x - 16 - t, x + 9, y - 16, y + 16] : k === 'gora' ? [x - t / 2, x + t / 2, y - 44, y + 9] : [x - t / 2, x + t / 2, y - 9, y + 46];
      b[0] = Math.max(b[0], l + m - x1); b[2] = Math.max(b[2], x2 - (l + W - m)); b[3] = Math.max(b[3], g + m - y1); b[1] = Math.max(b[1], y2 - (g + H - m));
    }
    return { b, wys };
  };
  for (let i = 0; i < 60; i++) {
    const { b, wys } = brak(o);
    if (b.every(x => x <= 0)) return o;
    const sx = (o[2] - o[0]) / SZER, sy = (o[3] - o[1]) / wys;
    if (wys / SZER > .77 && (b[1] > 0 || b[3] > 0)) { const d = (wys / .75 - SZER) / 2 * sx; o = [o[0] - d, o[1], o[2] + d, o[3]]; continue; }      // za wysoki: dodaje boki
    if (wys / SZER < .73 && (b[0] > 0 || b[2] > 0)) { const d = (SZER * .75 - wys) / 2 * sy; o = [o[0], o[1] - d, o[2], o[3] + d]; continue; }      // za szeroki: dodaje górę i dół
    o = [o[0] - Math.max(0, b[0]) * sx, o[1] - Math.max(0, b[1]) * sy, o[2] + Math.max(0, b[2]) * sx, o[3] + Math.max(0, b[3]) * sy];
  }
  console.log('  UWAGA: podpisy nie mieszczą się w planszy', pl.id);
  return o;
}

function rysuj(pl, rzeki) {
  const obszar = dopasujObszar(pl), { rzut, wys } = odwzorowanie(obszar), [z, s, w, n] = obszar, zapas = (w - z) * .25;
  // Pomija punkty bliższe niż 1,5 jednostki rysunku, a poza kadrem – bliższe niż 40
  const poza = q => q[0] < -60 || q[0] > SZER + 60 || q[1] < -60 || q[1] > wys + 60;
  const linia = (l, zamknij) => {
    let d = '', p = null;
    for (const [lng, lat] of l) {
      const q = rzut(lng, lat).map(z1);
      if (p && Math.hypot(q[0] - p[0], q[1] - p[1]) < (poza(q) && poza(p) ? 40 : 1.5)) continue;
      d += (p ? 'L' : 'M') + q.join(' '); p = q;
    }
    return d + (zamknij ? 'Z' : '');
  };
  const wKadrze = l => { let a = 999, b = -999, c = 999, e = -999; for (const [x, y] of l) { if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > e) e = y; } return b > z - zapas && a < w + zapas && e > s - zapas / 2 && c < n + zapas / 2; };
  const wielokaty = g => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  const kraje = require('../../mapa-historyczna/narzedzia/granice').graniceRoku(pl.rok).features.map(f => {
    const d = wielokaty(f.geometry).filter(p => wKadrze(p[0])).map(p => p.map(r => linia(r, true)).filter(d => d.length > 24).join('')).join('');
    return d ? `<path class="m-kraj${f.properties.gwcode === pl.kraj ? ' m-glowny' : ''}" d="${d}"/>` : '';
  }).join('');
  const jeziora = json(path.join(M, 'narzedzia/dane-ne/jeziora.json')).features.flatMap(f => wielokaty(f.geometry)).filter(p => wKadrze(p[0])).map(p => linia(p[0], true)).filter(d => d.length > 60).join('');
  const nurty = rzeki.filter(r => r.r <= pl.rzekiDo).flatMap(r => r.l.filter(wKadrze).map(l => `<path class="m-rzeka${(pl.rzekiGlowne ?? []).includes(r.n) ? ' m-rzeka-glowna' : ''}" d="${linia(l)}"/>`)).join('');
  const trasy = (pl.trasy ?? []).map(t => {
    const l = t.rzeki ? trasaRzekami(rzeki, t) : t.punkty.map(([lat, lng]) => [lng, lat]);
    if (t.rzeki) console.log(`  trasa „${t.id}”: ${Math.round(l.reduce((sum, p, i) => i ? sum + odleglosc(l[i - 1], p) : 0, 0))} km rzeką (według uproszczonego przebiegu)`);
    return `<path class="m-trasa${t.pogladowa ? ' m-pogladowa' : ''}" data-trasa="${t.id}" pathLength="100" d="${linia(l)}"/>`;
  }).join('');
  const punkty = (pl.punkty ?? []).map(p => {
    const [x, y] = rzut(p.lng, p.lat).map(z1), [dx, dy, kotwica] = { prawo: [16, 9, 'start'], lewo: [-16, 9, 'end'], gora: [0, -18, 'middle'], dol: [0, 38, 'middle'] }[p.podpis ?? 'prawo'];
    return `<g class="m-punkt${p.cel ? ' m-cel' : ''}" data-punkt="${esc(p.nazwa)}" transform="translate(${x} ${y})"><circle r="${p.cel ? 9 : 6}"/><text x="${dx}" y="${dy}" text-anchor="${kotwica}">${esc(p.nazwa)}</text></g>`;
  }).join('');
  const napisy = (pl.napisy ?? []).map(t => { const [x, y] = rzut(t.lng, t.lat).map(z1); return `<text class="m-napis${t.rzeka ? ' m-napis-rzeka' : ''}" x="${x}" y="${y}" text-anchor="middle"${t.obrot ? ` transform="rotate(${t.obrot} ${x} ${y})"` : ''}>${esc(t.tekst)}</text>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SZER} ${wys}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(pl.opis)}"><g>${kraje}</g><path class="m-jezioro" d="${jeziora}"/><g>${nurty}</g>${napisy}<g>${trasy}</g><g>${punkty}</g></svg>\n`;
}

const wybrane = process.argv[2] ? [process.argv[2]] : json(path.join(A, 'dane/teczki/spis.json')).teczki.map(t => t.id);
const rzeki = json(path.join(__dirname, 'dane-ne/rzeki.json'));
for (const id of wybrane) {
  console.log(id);
  const opr = path.join(A, 'dane/opracowania', id + '.json');
  for (const pl of [...json(path.join(A, 'dane/teczki', id + '.json')).przebieg.plansze, ...(fs.existsSync(opr) ? json(opr).mapki ?? [] : [])].filter(p => !p.obraz && !p.schemat)) {
    const svg = rysuj(pl, rzeki), plik = path.join(A, 'teczki', id, `mapa-${pl.id}.svg`);
    fs.mkdirSync(path.dirname(plik), { recursive: true });
    fs.writeFileSync(plik, svg);
    console.log(`  mapa-${pl.id}.svg  ${Math.round(svg.length / 1024)} KB`);
  }
}
