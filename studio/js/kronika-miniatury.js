// Miniatury scen w edytorze kronik (etap 19): mały obrazek przy kroku i na osi czasu. Mapa w tle to jeden rysunek granic
// (z warstw mapy, które i tak są na ekranie), z którego każda miniatura wycina swój kadr; na nim strzałki i punkty kroniki.

const EKRAN = 1400;                 // szerokość ekranu widza (px), do której przeliczany jest kadr
const MAKS_TLA = 2600;              // najdłuższy bok rysunku tła (px)
export const MINIATURA = { w: 96, h: 54 };

/** wlasne(), kroki(), obiektKroku(k, i) → obiekt | null; obraz(ścieżka) → adres pliku | null (jeszcze się wczytuje) | 'brak' */
export function utworzMiniatury({ mapa, L, kroki, obiektKroku, obraz }) {
  let tlo = null, klucz = null;
  const obrazy = new Map();
  const swiat = (p, z) => L.CRS.EPSG3857.latLngToPoint(L.latLng(+p[0], +p[1]), z);
  function warstwy() {
    const w = [];
    mapa.eachLayer(l => { if (l.feature && l.options?.pane === 'kraje' && l.getLatLngs) w.push(l); });
    return w;
  }
  const punktyObiektu = o => (o?.pkt?.length ? o.pkt : Number.isFinite(+o?.lat) && Number.isFinite(+o?.lng) ? [[+o.lat, +o.lng]] : []);
  /** Kadr kroku: { srodek, zoom } – ostatnia kamera przed nim albo zasięg pokazanego obiektu. */
  function kadr(i) {
    const l = kroki();
    for (let j = i; j >= 0; j--) {
      const k = l[j];
      if (k.typ === 'kamera') { const p = Array.isArray(k.trasa) ? k.trasa.at(-1) : k.srodek; if (p) return { srodek: p, zoom: +k.zoom || 5 }; }
      if (k.typ === 'przedpo' && k.srodek) return { srodek: k.srodek, zoom: +k.zoom || 5 };
      if (k.typ === 'tymczasem' && k.strony?.[0]?.srodek) return { srodek: k.strony[0].srodek, zoom: +k.strony[0].zoom || 5 };
      if (['napis', 'zdjecie', 'film'].includes(k.typ) && k.gdzie && j === i && !l.slice(0, i).some(x => x.typ === 'kamera')) return { srodek: k.gdzie, zoom: 6 };
      if (k.typ === 'obiekt' && k.kamera !== false) {
        const p = punktyObiektu(obiektKroku(k, j));
        if (!p.length) continue;
        if (k.zoom) return { srodek: p.at(-1), zoom: +k.zoom };
        const q = p.map(x => swiat(x, 0)), xs = q.map(x => x.x), ys = q.map(x => x.y);
        const sz = Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * 1.7, 0.5);
        const c = L.CRS.EPSG3857.pointToLatLng(L.point((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2), 0);
        return { srodek: [c.lat, c.lng], zoom: Math.min(6.5, Math.log2(EKRAN * 0.55 / sz)) };
      }
    }
    return { srodek: [50, 20], zoom: 4 };
  }
  /** Rysunek granic obejmujący kronikę (raz na rok mapy). */
  function zbudujTlo() {
    const w = warstwy();
    const k = w.length ? `${L.stamp(w[0])}|${w.length}` : null;
    if (!k || k === klucz) return;
    klucz = k;
    const p = kroki().flatMap((s, i) => (s.typ === 'kamera' ? [s.srodek, ...(s.trasa ?? [])] : s.typ === 'obiekt' ? punktyObiektu(obiektKroku(s, i)) : [s.gdzie])).filter(Boolean).map(x => swiat(x, 0));
    const srodek = swiat([mapa.getCenter().lat, mapa.getCenter().lng], 0);
    p.push(srodek);
    const zap = 18;                 // zapas wokół (świat ma 256)
    const x0 = Math.max(0, Math.min(...p.map(q => q.x)) - zap), x1 = Math.min(256, Math.max(...p.map(q => q.x)) + zap);
    const y0 = Math.max(0, Math.min(...p.map(q => q.y)) - zap), y1 = Math.min(256, Math.max(...p.map(q => q.y)) + zap);
    const skala = MAKS_TLA / Math.max(x1 - x0, y1 - y0);
    const c = document.createElement('canvas');
    c.width = Math.round((x1 - x0) * skala); c.height = Math.round((y1 - y0) * skala);
    const g = c.getContext('2d');
    g.fillStyle = '#0b1a28'; g.fillRect(0, 0, c.width, c.height);
    g.lineWidth = 1; g.strokeStyle = 'rgba(178, 205, 226, .6)';
    for (const l of w) {
      g.beginPath();
      const pierscien = r => {
        if (!r.length) return;
        if (Array.isArray(r[0])) { r.forEach(pierscien); return; }
        let ox = null, oy = null;
        for (const ll of r) {
          const q = L.CRS.EPSG3857.latLngToPoint(ll, 0), x = (q.x - x0) * skala, y = (q.y - y0) * skala;
          if (ox == null) g.moveTo(x, y); else if (Math.abs(x - ox) + Math.abs(y - oy) < 1.2) continue; else g.lineTo(x, y);
          ox = x; oy = y;
        }
        g.closePath();
      };
      pierscien(l.getLatLngs());
      g.fillStyle = l.options.fillColor && /^#|^rgb/.test(l.options.fillColor) ? l.options.fillColor : '#2c4a63';
      g.globalAlpha = 0.75; g.fill('evenodd');
      g.globalAlpha = 1; g.stroke();
    }
    tlo = { c, x0, y0, skala };
  }
  function rysujMape(g, i, W, H) {
    zbudujTlo();
    const { srodek, zoom } = kadr(i), sz = EKRAN / 2 ** zoom, wy = sz * H / W;            // kadr w jednostkach świata 256
    const c = swiat(srodek, 0), x = c.x - sz / 2, y = c.y - wy / 2;
    g.fillStyle = '#0b1a28'; g.fillRect(0, 0, W, H);
    if (tlo) g.drawImage(tlo.c, (x - tlo.x0) * tlo.skala, (y - tlo.y0) * tlo.skala, sz * tlo.skala, wy * tlo.skala, 0, 0, W, H);
    const na = p => { const q = swiat(p, 0); return [(q.x - x) / sz * W, (q.y - y) / wy * H]; };
    const l = kroki();
    let od = 0;
    for (let j = i; j >= 0; j--) if (['wyczysc', 'rok'].includes(l[j].typ)) { od = j; break; }
    for (let j = od; j <= i; j++) {
      const k = l[j], teraz = j === i;
      const o = k.typ === 'obiekt' ? obiektKroku(k, j) : k.typ === 'linia' ? { pkt: k.pkt, kolor: k.kolor } : k.typ === 'napis' && teraz ? { lat: k.gdzie?.[0], lng: k.gdzie?.[1] } : null;
      const p = punktyObiektu(o).map(na);
      if (!p.length) continue;
      g.globalAlpha = teraz ? 1 : 0.5;
      g.strokeStyle = g.fillStyle = teraz ? '#ffd98f' : /^#/.test(o.kolor ?? '') ? o.kolor : '#e0a060';
      if (p.length > 1) { g.lineWidth = teraz ? 2.5 : 1.3; g.lineJoin = 'round'; g.beginPath(); p.forEach((q, n) => (n ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); }
      const [ex, ey] = p.at(-1);
      g.beginPath(); g.arc(ex, ey, teraz ? 3.4 : 1.6, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
  function napis(g, t, W, H, naTle = true) {
    if (naTle) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#16304a'); q.addColorStop(1, '#0c1b2a'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.strokeStyle = '#efc686'; g.lineWidth = 1; g.strokeRect(3.5, 3.5, W - 7, H - 7); }
    g.fillStyle = '#f3dcb0'; g.font = `600 ${Math.round(H / 5.6)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = [''];
    for (const s of String(t).split(/\s+/)) { const x = `${w.at(-1)} ${s}`.trim(); if (g.measureText(x).width > W - 14 && w.at(-1)) w.push(s); else w[w.length - 1] = x; }
    const wiersze = w.slice(0, 3), dy = H / 4.6;
    wiersze.forEach((s, n) => g.fillText(n === 2 && w.length > 3 ? `${s}…` : s, W / 2, H / 2 + (n - (wiersze.length - 1) / 2) * dy, W - 10));
  }
  /** Rysuje miniaturę kroku i na elemencie canvas. */
  function rysuj(canvas, i) {
    const k = kroki()[i];
    if (!k) return;
    const W = MINIATURA.w * 2, H = MINIATURA.h * 2;                      // podwójna ostrość
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d');
    const plik = k.plik && /\.(jpe?g|png|webp|gif|avif|svg)$/i.test(k.plik) ? k.plik : k.typ === 'nagranie' ? k.obraz : null;
    if (plik) {
      const adres = obraz(plik);
      if (adres && adres !== 'brak') {
        let im = obrazy.get(adres);
        if (!im) { im = new Image(); obrazy.set(adres, im); im.src = adres; }
        const maluj = () => { const s = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; g.drawImage(im, (W - w) / 2, (H - h) / 3, w, h); };
        if (im.complete && im.naturalWidth) maluj(); else { napis(g, k.tytul ?? '', W, H); im.addEventListener('load', () => { if (canvas.isConnected) maluj(); }, { once: true }); }
        return;
      }
    }
    if (k.typ === 'plansza' || k.typ === 'porownanie' || k.typ === 'nagranie' || k.typ === 'film' || k.typ === 'pytanie' || k.typ === 'gra' || (k.typ === 'zdjecie' && k.pokaz !== 'mapa')) { napis(g, k.tytul || k.autor || { porownanie: 'Porównanie', film: 'Film', nagranie: 'Nagranie', zdjecie: 'Zdjęcie', pytanie: 'Pytanie' }[k.typ] || 'Plansza', W, H); return; }
    if (k.typ === 'rok') { napis(g, `Rok ${k.rok ?? ''}`, W, H); return; }
    rysujMape(g, i, W, H);
  }
  /** Rysuje wszystkie canvas[data-mini] w elemencie: najpierw widoczne, reszta po przewinięciu. */
  let obserwator = null;
  function wypelnij(rodzic) {
    obserwator?.get(rodzic)?.disconnect();
    (obserwator ??= new WeakMap()).set(rodzic, new IntersectionObserver((w, ob) => { for (const x of w) if (x.isIntersecting) { ob.unobserve(x.target); rysuj(x.target, +x.target.dataset.mini); } }, { rootMargin: '300px' }));
    rodzic.querySelectorAll('canvas[data-mini]').forEach(c => obserwator.get(rodzic).observe(c));
  }
  return { wypelnij, rysuj, wyczysc() { klucz = null; tlo = null; obrazy.clear(); } };
}
