// ============================================================================
//  Grafiki miast: mapy poziomów 1–9 (dzień / noc) i budynki stojące na placach
//
//  Źródło: folder „miasto cale” obok gry (oryginały PNG – zostają bez zmian):
//    miasto cale/mapy/<dzien|noc>/01.png … 09.png   – plan miasta danego poziomu z pustymi placami (żółte narożniki)
//    miasto cale/budynki/<dzien|noc>/<plik>.png      – budynek na przezroczystym tle
//    miasto cale/portowe miasta/mapy/<dzien|noc>/04.png … 09.png – miasta nad morzem (największy plac = plac portu),
//    miasto cale/portowe miasta/budynki/Port_<dzien|noc>.png      – grafika portu
//  Wynik:
//    grafika/miasta/mapy/<pora>/<NN>.webp, grafika/miasta/budynki/<pora>/<plik>.webp (lżejsze kopie),
//    js/grafiki-miast.js – położenie placów (z żółtych narożników) i proporcje budynków.
//
//  Uruchomienie (potrzebny Chrome i pakiet puppeteer-core):  node narzedzia/grafiki-miast.js
//  Nowa grafika (np. mapy miast portowych) – dołóż plik do „miasto cale” i uruchom ponownie.
//  Same nowe budynki, bez przerabiania map i reszty:  node narzedzia/grafiki-miast.js tylko=recykling,szkola
// ============================================================================
const fs = require('fs'), path = require('path');
const puppeteer = require('puppeteer-core');
const GRA = path.join(__dirname, '..'), ZRODLO = path.join(GRA, '..', 'miasto cale');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const JAKOSC = 0.88, BUDYNEK_PX = 520;
// budynek gry → plik grafiki (budynki bez grafiki rysuje symbol)
const BUDYNKI = { firma: 'firma', warsztat: 'warsztat', akademia: 'akademia', centrum: 'centrum-badawcze', elektrownia: 'elektrownia', laboratorium: 'laboratorium',
  magazyn: 'maly-magazyn', osrodek: 'osrodek-wywiadu', port: 'port', szpital: 'szpital', uczelnia: 'uczelnia-techniczna',
  recykling: 'recykling', szkola: 'szkola', liceum: 'liceum', szkolaKW: 'szkola-kontrwywiadu', osiedle: 'osiedle', automat: 'automatyzacja' };

// grafika portu (1254×1254): ląd = wiersze do krawędzi nabrzeża, statek = wielokąt wokół statku (współrzędne zmierzone na siatce, ten sam układ w dzień i w nocy)
const PORT = {
  lad: { x0: 11, y0: 50, x1: 1243, y1: 946, latka: { x0: 838, x1: 1050, y0: 888, wzor: [1052, 1130] } },   // łatka: miejsce masztu i komina nad nabrzeżem zakryte wzorem nabrzeża z prawej
  statek: [[116, 1058], [190, 1062], [195, 1035], [232, 1035], [232, 975], [249, 975], [249, 1035], [292, 1035], [292, 1062], [306, 1062], [306, 998], [839, 998], [839, 1040],
    [844, 1040], [844, 928], [924, 928], [924, 891], [944, 891], [944, 928], [989, 928], [989, 916], [1044, 916], [1044, 1013], [1081, 1013], [1083, 1058], [1113, 1058],
    [1120, 1080], [1117, 1126], [1101, 1147], [160, 1147], [137, 1126], [117, 1076]]
};
// w przeglądarce: podział portu na ląd i statek (statek bez tła: poza wielokątem przezroczysto, w środku tło ściany i wody usuwane wypełnianiem od brzegu wielokąta)
function podzielPort(src, P, jakosc) {
  return new Promise(ok => { const img = new Image(); img.onload = () => {
    const W = img.width, H = img.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, W, H), px = d.data;
    // statek: maska wielokąta
    const mc = document.createElement('canvas'); mc.width = W; mc.height = H; const mx = mc.getContext('2d');
    mx.beginPath(); P.statek.forEach(([a, b], i) => i ? mx.lineTo(a, b) : mx.moveTo(a, b)); mx.closePath(); mx.fillStyle = '#fff'; mx.fill();
    const maska = mx.getImageData(0, 0, W, H).data, wSr = i => maska[i * 4 + 3] > 127;
    const tlo = i => { const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2], mn = Math.min(r, g, b), mxx = Math.max(r, g, b), l = (r + g + b) / 3;
      return (mxx - mn < 45 && l > 45 && l < 215) || (b > r + 30 && l > 60 && b > 120); };
    const usun = new Uint8Array(W * H), kol = [];
    for (let y = 1; y < H - 1; y++) for (let xx = 1; xx < W - 1; xx++) { const i = y * W + xx;
      if (wSr(i) && tlo(i) && (!wSr(i - 1) || !wSr(i + 1) || !wSr(i - W) || !wSr(i + W))) { usun[i] = 1; kol.push(i); } }
    const blisko = (i, j) => Math.abs(px[i * 4] - px[j * 4]) + Math.abs(px[i * 4 + 1] - px[j * 4 + 1]) + Math.abs(px[i * 4 + 2] - px[j * 4 + 2]) < 70;
    while (kol.length) { const i = kol.pop(); for (const j of [i - 1, i + 1, i - W, i + W]) if (!usun[j] && wSr(j) && tlo(j) && blisko(i, j)) { usun[j] = 1; kol.push(j); } }
    let sx0 = W, sy0 = H, sx1 = 0, sy1 = 0; for (const [a, b] of P.statek) { sx0 = Math.min(sx0, a); sx1 = Math.max(sx1, a); sy0 = Math.min(sy0, b); sy1 = Math.max(sy1, b); }
    const sc = document.createElement('canvas'); sc.width = sx1 - sx0 + 1; sc.height = sy1 - sy0 + 1; const sxx = sc.getContext('2d'), sd = sxx.createImageData(sc.width, sc.height);
    for (let y = sy0; y <= sy1; y++) for (let xx = sx0; xx <= sx1; xx++) { const i = y * W + xx, o = ((y - sy0) * sc.width + (xx - sx0)) * 4;
      if (wSr(i) && !usun[i]) { sd.data[o] = px[i * 4]; sd.data[o + 1] = px[i * 4 + 1]; sd.data[o + 2] = px[i * 4 + 2]; sd.data[o + 3] = px[i * 4 + 3]; } }
    sxx.putImageData(sd, 0, 0);
    // ląd: łatka nad nabrzeżem (powtórzony wzór z prawej), potem przycięcie
    const L = P.lad, l = L.latka, sz = l.wzor[1] - l.wzor[0];
    for (let y = l.y0; y < L.y1; y++) for (let xx = l.x0; xx < l.x1; xx++) { const i = (y * W + xx) * 4, j = (y * W + l.wzor[0] + ((xx - l.x0) % sz)) * 4; for (let k = 0; k < 4; k++) px[i + k] = px[j + k]; }
    x.putImageData(d, 0, 0);
    const lc = document.createElement('canvas'); lc.width = L.x1 - L.x0; lc.height = L.y1 - L.y0; lc.getContext('2d').drawImage(c, L.x0, L.y0, lc.width, lc.height, 0, 0, lc.width, lc.height);
    // pomniejszenie (jak inne budynki: dłuższy bok do 520 px; statek w tej samej skali)
    const k = Math.min(1, 520 / Math.max(lc.width, lc.height)), skal = (cv) => { const o = document.createElement('canvas'); o.width = Math.round(cv.width * k); o.height = Math.round(cv.height * k); const ox = o.getContext('2d'); ox.imageSmoothingQuality = 'high'; ox.drawImage(cv, 0, 0, o.width, o.height); return o; };
    const lk = skal(lc), sk = skal(sc);
    ok({ lad: { w: lk.width, h: lk.height, dane: lk.toDataURL('image/webp', jakosc) }, statek: { w: sk.width, h: sk.height, dane: sk.toDataURL('image/webp', jakosc) },
      podglad: sc.toDataURL('image/png') });
  }; img.src = src; });
}

// w przeglądarce (mapa dzienna): pas wody pod placem portu – [pierwszy, ostatni wiersz wody] (mediana z kilku kolumn środka placu)
function wodaPod(src, r) {
  return new Promise(ok => { const img = new Image(); img.onload = () => {
    const W = img.width, H = img.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, W, H).data;
    const woda = (xx, y) => { const i = (y * W + xx) * 4, r = d[i], g = d[i + 1], b = d[i + 2]; return (b > r + 40 && b > 130) || (r > 225 && g > 235 && b > 235); };   // niebieska albo biały odblask fal
    const g = [], dl = [];
    for (let xx = Math.round(r[0] + (r[2] - r[0]) * 0.25); xx <= r[0] + (r[2] - r[0]) * 0.75; xx += 8) {
      const niebieska = (xx, y) => { const i = (y * W + xx) * 4; return d[i + 2] > d[i] + 40 && d[i + 2] > 130; };
      let y = r[3]; while (y < Math.min(H - 6, r[3] + 200) && ![0, 1, 2, 3, 4].every(k => niebieska(xx, y + k))) y++;   // początek: 5 niebieskich wierszy pod rząd
      if (y >= Math.min(H - 1, r[3] + 200)) continue;
      let k = y, przerwa = 0; while (k < H - 1 && k < y + 150 && przerwa < 14) { k++; przerwa = woda(xx, k) ? 0 : przerwa + 1; }
      g.push(y); dl.push(k - przerwa);
    }
    const med = a => a.sort((p, q) => p - q)[a.length >> 1];
    ok(g.length ? [med(g), med(dl)] : null);
  }; img.src = src; });
}

// w przeglądarce: place z żółtych narożników (każdy plac = 4 narożniki w kształcie litery L) + zapis WebP
function wPrzegladarce(src, tryb, jakosc, px) {
  return new Promise(ok => { const img = new Image(); img.onload = () => {
    const W = img.width, H = img.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    if (tryb === 'budynek') {
      const d = x.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0;
      for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) if (d[(y * W + xx) * 4 + 3] > 40) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const sw = x1 - x0 + 1, sh = y1 - y0 + 1, k = Math.min(1, px / Math.max(sw, sh)), c2 = document.createElement('canvas');
      c2.width = Math.round(sw * k); c2.height = Math.round(sh * k);
      const x2 = c2.getContext('2d'); x2.imageSmoothingQuality = 'high'; x2.drawImage(img, x0, y0, sw, sh, 0, 0, c2.width, c2.height);
      ok({ w: c2.width, h: c2.height, dane: c2.toDataURL('image/webp', jakosc) }); return;
    }
    const d = x.getImageData(0, 0, W, H).data, zolty = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; zolty[i] = r > 200 && g > 170 && b < 80 && r - b > 140 ? 1 : 0; }
    const odw = new Uint8Array(W * H), narozniki = [];
    for (let i = 0; i < W * H; i++) {
      if (!zolty[i] || odw[i]) continue;
      const stos = [i], px = []; odw[i] = 1;
      while (stos.length) { const j = stos.pop(); px.push(j); const jx = j % W, jy = (j / W) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = jx + dx, ny = jy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const n = ny * W + nx; if (zolty[n] && !odw[n]) { odw[n] = 1; stos.push(n); } } }
      if (px.length < 40 || px.length > 900) continue;
      let x0 = W, y0 = H, x1 = 0, y1 = 0; for (const j of px) { const jx = j % W, jy = (j / W) | 0; if (jx < x0) x0 = jx; if (jx > x1) x1 = jx; if (jy < y0) y0 = jy; if (jy > y1) y1 = jy; }
      const w = x1 - x0 + 1, h = y1 - y0 + 1;
      if (w < 8 || h < 8 || w > 60 || h > 60) continue;
      // litera L: pełny jeden brzeg poziomy i jeden pionowy, a środek pusty
      let gora = 0, dol = 0, lewo = 0, prawo = 0;
      for (const j of px) { const jx = j % W, jy = (j / W) | 0; if (jy <= y0 + 3) gora++; if (jy >= y1 - 3) dol++; if (jx <= x0 + 3) lewo++; if (jx >= x1 - 3) prawo++; }
      if (px.length > 0.6 * w * h) continue;
      const g = gora > dol, l = lewo > prawo;
      narozniki.push({ typ: (g ? 'G' : 'D') + (l ? 'L' : 'P'), x: l ? x0 : x1, y: g ? y0 : y1 });
    }
    // wnętrze placu: szare (mało nasycone) i równe
    const szare = (a, b2, c2, e) => { let ok2 = 0, n = 0;
      for (let y = Math.round(b2 + (e - b2) * 0.25); y < b2 + (e - b2) * 0.75; y += 3) for (let xx = Math.round(a + (c2 - a) * 0.25); xx < a + (c2 - a) * 0.75; xx += 3) {
        const i = (y * W + xx) * 4, r = d[i], gg = d[i + 1], bb = d[i + 2]; n++;
        if (Math.max(r, gg, bb) - Math.min(r, gg, bb) < 60 && r + gg + bb > 120) ok2++; }
      return n ? ok2 / n : 0; };
    const z = t => narozniki.filter(n => n.typ === t), TOL = 14, kand = [];
    const dodaj = (x0, y0, x1, y1, ile) => { const w = x1 - x0, h = y1 - y0;
      if (w < 70 || h < 50 || w > 500 || h > 320 || w / h > 3.2 || h / w > 1.6) return;
      const s = szare(x0, y0, x1, y1); if (s < 0.6) return;
      kand.push({ r: [x0, y0, x1, y1], ile, s }); };
    // prostokąty z co najmniej 3 narożników
    for (const a of z('GL')) for (const b of z('GP')) { if (Math.abs(b.y - a.y) > TOL || b.x - a.x < 70) continue;
      for (const c of z('DL')) { if (Math.abs(c.x - a.x) > TOL || c.y - a.y < 50) continue;
        const dd = z('DP').find(n => Math.abs(n.x - b.x) <= TOL && Math.abs(n.y - c.y) <= TOL);
        dodaj(Math.min(a.x, c.x), Math.min(a.y, b.y), dd ? Math.max(b.x, dd.x) : b.x, dd ? Math.max(c.y, dd.y) : c.y, dd ? 4 : 3); }
      for (const dd of z('DP')) { if (Math.abs(dd.x - b.x) > TOL || dd.y - b.y < 50) continue; dodaj(a.x, Math.min(a.y, b.y), Math.max(b.x, dd.x), dd.y, 3); } }
    for (const c of z('DL')) for (const dd of z('DP')) { if (Math.abs(dd.y - c.y) > TOL || dd.x - c.x < 70) continue;
      for (const a of z('GL')) if (Math.abs(a.x - c.x) <= TOL && c.y - a.y >= 50) dodaj(Math.min(a.x, c.x), a.y, dd.x, Math.max(c.y, dd.y), 3);
      for (const b of z('GP')) if (Math.abs(b.x - dd.x) <= TOL && dd.y - b.y >= 50) dodaj(c.x, b.y, Math.max(b.x, dd.x), Math.max(c.y, dd.y), 3); }
    // najpierw najmniejsze (sklejone dwa place są większe od prawdziwego); bez nakładania
    kand.sort((p, q) => (p.r[2] - p.r[0]) * (p.r[3] - p.r[1]) - (q.r[2] - q.r[0]) * (q.r[3] - q.r[1]));
    const place = [], nachodzi = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
    for (const k of kand) if (!place.some(p => nachodzi(p, k.r))) place.push(k.r);
    // wybrany plac zastępujemy pełnym (4 narożniki) niewiele większym, jeśli taki jest – mniejszy bywa ucięty o fałszywy narożnik
    const pole = r => (r[2] - r[0]) * (r[3] - r[1]);
    for (let i = 0; i < place.length; i++) {
      const p = place[i], pelny = kand.filter(k => k.ile === 4 && k.r[0] <= p[0] + 3 && k.r[1] <= p[1] + 3 && k.r[2] >= p[2] - 3 && k.r[3] >= p[3] - 3 && pole(k.r) <= 1.35 * pole(p))
        .sort((a, b) => pole(b.r) - pole(a.r))[0];
      if (pelny && !place.some((q, j) => j !== i && nachodzi(q, pelny.r))) place[i] = pelny.r;
    }
    place.sort((p, q) => (Math.abs(p[1] - q[1]) < 40 ? p[0] - q[0] : p[1] - q[1]));
    ok({ w: W, h: H, place, dane: c.toDataURL('image/webp', jakosc) });
  }; img.src = src; });
}

(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
  const s = await b.newPage();
  const zrob = async (plik, tryb) => s.evaluate(wPrzegladarce, 'data:image/png;base64,' + fs.readFileSync(plik).toString('base64'), tryb, JAKOSC, BUDYNEK_PX);
  const zapisz = (plik, dane) => { fs.mkdirSync(path.dirname(plik), { recursive: true }); fs.writeFileSync(plik, Buffer.from(dane.split(',')[1], 'base64')); };
  const wynik = { mapy: {}, portowe: {}, budynki: {} }, ostrzezenia = [];
  const MIEJSCA = [0, 6, 7, 8, 9, 10, 11, 12, 13, 15];   // ZASADY.miasta.miejsca – tyle placów powinna mieć mapa poziomu
  // mapy poziomów z folderu zrodlo (…/mapy/<pora>/NN.png) → grafika/miasta/<cel>/<pora>/NN.webp; portowe = mapy miast nad morzem (plac portu = największy)
  async function mapy(zrodlo, cel, gdzie, portowe) {
    for (let poz = 1; poz <= 9; poz++) {
      const nn = String(poz).padStart(2, '0');
      for (const pora of ['dzien', 'noc']) {
        const src = path.join(zrodlo, 'mapy', pora, nn + '.png');
        if (!fs.existsSync(src)) { if (!portowe) ostrzezenia.push(`brak mapy ${pora}/${nn}.png`); continue; }
        const r = await zrob(src, 'mapa');
        zapisz(path.join(GRA, 'grafika', 'miasta', cel, pora, nn + '.webp'), r.dane);
        const M = gdzie[poz] = gdzie[poz] || { w: r.w, h: r.h };
        M[pora] = `grafika/miasta/${cel}/${pora}/${nn}.webp`;
        M._z = (M._z || []).concat([r.place]);
        console.log(`${cel} ${pora}/${nn}: ${r.w}×${r.h}, placów ${r.place.length}`);
      }
      // mapy dzienna i nocna mają te same place – łączymy wyniki (plac znaleziony na jednej wystarczy), współrzędne uśredniamy
      const M = gdzie[poz]; if (!M) continue;
      const grupy = [], nachodzi = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
      for (const lista of M._z) for (const p of lista) { const g = grupy.find(g => nachodzi(g[0], p)); if (g) g.push(p); else grupy.push([p]); }
      delete M._z;
      M.place = grupy.map(g => [0, 1, 2, 3].map(i => Math.round(g.reduce((s, p) => s + p[i], 0) / g.length)))
        .sort((p, q) => (Math.abs(p[1] - q[1]) < 40 ? p[0] - q[0] : p[1] - q[1]));
      if (M.place.length !== MIEJSCA[poz]) ostrzezenia.push(`${cel} ${nn}: placów ${M.place.length}, a poziom ${poz} ma ${MIEJSCA[poz]} miejsc`);
      if (portowe && M.place.length) { const pole = r => (r[2] - r[0]) * (r[3] - r[1]); M.port = M.place.reduce((k, p, i) => pole(p) > pole(M.place[k]) ? i : k, 0);
        const dz = path.join(zrodlo, 'mapy', 'dzien', nn + '.png');
        if (fs.existsSync(dz)) M.woda = await s.evaluate(wodaPod, 'data:image/png;base64,' + fs.readFileSync(dz).toString('base64'), M.place[M.port]);
        if (!M.woda) ostrzezenia.push(`${cel} ${nn}: nie znalazłem wody pod placem portu`);
        else console.log(`  woda pod portem: wiersze ${M.woda[0]}–${M.woda[1]} (plac portu do ${M.place[M.port][3]})`); }
    }
  }
  // tylko=typ,typ – pozostałe grafiki i place zostają takie, jak zapisano w js/grafiki-miast.js
  const tylko = (process.argv.find(a => a.startsWith('tylko=')) || '').slice(6).split(',').filter(Boolean);
  if (tylko.length) { const w = {}; new Function('window', fs.readFileSync(path.join(GRA, 'js', 'grafiki-miast.js'), 'utf8'))(w); Object.assign(wynik, w.GRAFIKI_MIAST); }
  else {
    await mapy(ZRODLO, 'mapy', wynik.mapy, false);
    await mapy(path.join(ZRODLO, 'portowe miasta'), 'mapy-portowe', wynik.portowe, true);
  }
  for (const [typ, nazwa] of Object.entries(BUDYNKI)) {
    if (tylko.length && !tylko.includes(typ)) continue;
    for (const pora of ['dzien', 'noc']) {
      // port: grafika z „portowe miasta/budynki/Port_<pora>.png”, a jeśli jej nie ma – ze zwykłego folderu budynków
      const portowy = typ === 'port' && path.join(ZRODLO, 'portowe miasta', 'budynki', `Port_${pora}.png`);
      const src = portowy && fs.existsSync(portowy) ? portowy : path.join(ZRODLO, 'budynki', pora, nazwa + '.png');
      if (!fs.existsSync(src)) { ostrzezenia.push(`brak budynku ${pora}/${nazwa}.png`); continue; }
      const B = wynik.budynki[typ] = wynik.budynki[typ] || {};
      if (portowy && fs.existsSync(portowy)) {   // port z „portowe miasta”: ląd na plac, statek osobno (pływa w wodzie pod molem)
        const r = await s.evaluate(podzielPort, 'data:image/png;base64,' + fs.readFileSync(src).toString('base64'), PORT, JAKOSC);
        zapisz(path.join(GRA, 'grafika', 'miasta', 'budynki', pora, 'port.webp'), r.lad.dane);
        zapisz(path.join(GRA, 'grafika', 'miasta', 'budynki', pora, 'statek.webp'), r.statek.dane);
        if (process.env.PODGLAD) zapisz(path.join(process.env.PODGLAD, `statek-${pora}.png`), r.podglad);
        B[pora] = `grafika/miasta/budynki/${pora}/port.webp`; B.prop = +(r.lad.w / r.lad.h).toFixed(3);
        const S = wynik.statek = wynik.statek || {};
        S[pora] = `grafika/miasta/budynki/${pora}/statek.webp`; S.prop = +(r.statek.w / r.statek.h).toFixed(3); S.wzgl = +(r.statek.w / r.lad.w).toFixed(3);
        continue;
      }
      const r = await zrob(src, 'budynek');
      zapisz(path.join(GRA, 'grafika', 'miasta', 'budynki', pora, nazwa + '.webp'), r.dane);
      B[pora] = `grafika/miasta/budynki/${pora}/${nazwa}.webp`; B.prop = +(r.w / r.h).toFixed(3);
    }
    console.log('budynek', typ);
  }
  await b.close();
  fs.writeFileSync(path.join(GRA, 'js', 'grafiki-miast.js'),
    '// Wygenerowane przez narzedzia/grafiki-miast.js – nie edytuj ręcznie (uruchom narzędzie ponownie).\n' +
    '// mapy[poziom] = { w, h, dzien: plik, noc: plik, place: [[x0, y0, x1, y1], …] } – place w pikselach mapy (od lewej górnej), wspólne dla dnia i nocy;\n' +
    '// portowe[poziom] = to samo dla miast nad morzem (poziomy 4–9) + port = numer placu portu (największy plac, nad wodą), woda = [od, do] wiersze wody pod nim;\n' +
    '// statek = { dzien, noc, prop, wzgl } – statek odcięty od grafiki portu (pływa pod molem), wzgl = szerokość statku ÷ szerokość lądowej części portu;\n' +
    '// budynki[typ] = { dzien, noc, prop } – prop = szerokość ÷ wysokość grafiki (po przycięciu pustych brzegów)\n' +
    'window.GRAFIKI_MIAST = ' + JSON.stringify(wynik) + ';\n');
  console.log(ostrzezenia.length ? 'UWAGA:\n' + ostrzezenia.join('\n') : 'wszystko się zgadza');
})().catch(e => { console.error(e); process.exit(1); });
