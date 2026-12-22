// Wspólne dla kroniki i studia: groty strzałek, wzory linii rodzajów ruchów i geometria obszarów –
// takie same jak na mapie (wspolne/silnik.js). Katalog rodzajów ruchów: window.MojaMapaRuchy (wspolne/ruchy.js,
// wczytuje go silnik mapy, a w studiu także studio). Potrzebne biblioteki: Leaflet (L) i Turf (turf) – jak na mapie.

const rodzajeRuchow = () => window.MojaMapaRuchy?.rodzaje ?? {};

// Groty strzałek – takie same jak na mapie (wspolne/silnik.js → GROTY_RUCHOW), układ 22 × 22, w prawo
export const GROTY = {
  pelny: k => `<polygon points="1,2 21,11 1,20 6,11" fill="${k}"/>`,
  otwarty: k => `<polyline points="4,3 19,11 4,19" fill="none" stroke="${k}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  podwojny: k => `<polyline points="1.5,3 10.5,11 1.5,19" fill="none" stroke="${k}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<polyline points="10,3 19.5,11 10,19" fill="none" stroke="${k}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  potrojny: k => ['1,4 6,11 1,18', '7,3.5 12.5,11 7,18.5', '13,3 20,11 13,19']
    .map(p => `<polyline points="${p}" fill="none" stroke="${k}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`).join(''),
  pusty: k => `<polygon points="3,3.5 19.5,11 3,18.5 7.5,11" fill="none" stroke="${k}" stroke-width="2.4" stroke-linejoin="round"/>`,
  krzyzyk: k => `<path d="M5 5 L17 17 M17 5 L5 17" fill="none" stroke="${k}" stroke-width="4" stroke-linecap="round"/>`,
  poprzeczka: k => `<line x1="11" y1="1.5" x2="11" y2="20.5" stroke="${k}" stroke-width="4.4" stroke-linecap="round"/>`,
  kolo: k => `<circle cx="11" cy="11" r="6.4" fill="${k}"/>`,
  romb: k => `<polygon points="1.5,11 11,3 20.5,11 11,19" fill="${k}"/>`,
  'pelny-otwarty': k => `<polygon points="9,2 21,11 9,20 12.5,11" fill="${k}"/>` +
    `<polyline points="1.5,3.5 7.5,11 1.5,18.5" fill="none" stroke="${k}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  front: k => `<polygon points="8.5,0.5 21.5,11 8.5,21.5" fill="${k}"/>` +
    `<rect x="1.5" y="1" width="4.4" height="20" rx="1.4" fill="${k}"/>`,
  towar: k => `<rect x="1.5" y="4" width="13" height="14" rx="1.6" fill="${k}"/>` +
    `<path d="M3.5 8.6 H12.5 M3.5 13.4 H12.5" stroke="#0c0f1f" stroke-width="1.4"/>` +
    `<polygon points="15.5,5 21.5,11 15.5,17" fill="${k}"/>`,
  kropla: k => `<path d="M21.5 11 C16.5 6.6 12.6 3.4 8 3.4 A7.6 7.6 0 0 0 8 18.6 C12.6 18.6 16.5 15.4 21.5 11 Z" fill="${k}"/>` +
    `<circle cx="8" cy="11" r="2.6" fill="#0c0f1f"/>`,
  stacja: k => `<circle cx="11" cy="11" r="7" fill="#ffffff" stroke="${k}" stroke-width="3.6"/>`
};
export const grotRuchu = (rodzaj, k) => (GROTY[rodzajeRuchow()[rodzaj]?.grot] ?? GROTY.pelny)(k);
export function kreskaRodzaju(rodzaj, g) {
  const wzor = rodzajeRuchow()[rodzaj]?.kreska;
  if (!Array.isArray(wzor) || wzor.length < 2) return null;
  return wzor.map((v, i) => (i % 2 === 0 ? Math.max(0.1, (v - 1) * g) : (v + 1) * g)).map(v => +v.toFixed(1)).join(' ');
}
export function nakladkaRodzaju(rodzaj, g) {
  const n = rodzajeRuchow()[rodzaj]?.nakladka;
  if (!n) return null;
  return {
    kolor: n.kolor ?? '#0c0f1f', grubosc: +Math.max(1, g * (n.szer ?? 0.5)).toFixed(1),
    kreska: Array.isArray(n.kreska) && n.kreska.length >= 2 ? n.kreska.map(v => +(v * g).toFixed(1)).join(' ') : null
  };
}
export function katStrzalki(a, b) {
  const P = L.Projection.SphericalMercator;
  const p1 = P.project(L.latLng(a)), p2 = P.project(L.latLng(b));
  return Math.atan2(-(p2.y - p1.y), p2.x - p1.x) * 180 / Math.PI;
}

// ---------- geometria obszarów (jak wspolne/silnik.js → geometriaObszaru) ----------
const bboxy = new WeakMap();
const bboxOf = f => { let b = bboxy.get(f); if (!b) bboxy.set(f, b = turf.bbox(f)); return b; };
const nachodza = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
function wielokatTurf(pts) {
  const r = pts.map(([lat, lng]) => [lng, lat]);
  return turf.polygon([[...r, r[0]]]);
}
const mapyKrajow = new WeakMap();
export function mapaKrajow(geojson) {
  let m = mapyKrajow.get(geojson);
  if (!m) {
    m = new Map((geojson?.features ?? []).map(f => [String(f.id), f]));
    mapyKrajow.set(geojson, m);
  }
  return m;
}
/** Ręcznie narysowany obszar: jedno „przytnij” z listą punktów, bez odejmowania i bez granic innego roku. */
export const recznyKsztalt = geo => (geo && !Array.isArray(geo) && Array.isArray(geo.przytnij) && geo.przytnij.length === 1 &&
  Array.isArray(geo.przytnij[0]) && Array.isArray(geo.przytnij[0][0]) && !geo.odejmij?.length && geo.rok == null) ? geo.przytnij[0] : null;
/** Lata granic potrzebne do policzenia obszaru (geo.rok, { gw, rok } w przytnij/odejmij). */
export function lataGeo(g, rokBiezacy, zbior) {
  if (Array.isArray(g)) { g.forEach(x => lataGeo(x, rokBiezacy, zbior)); return; }
  if (!g || typeof g !== 'object') return;
  zbior.add(g.rok ?? rokBiezacy);
  for (const k of [...(g.przytnij ?? []), ...(g.odejmij ?? [])]) if (k && typeof k === 'object' && !Array.isArray(k)) lataGeo(k, rokBiezacy, zbior);
}
/** Kawałki obszaru jako obiekty GeoJSON (kraje: rok → Map gw → obiekt; ksztalty: z obiekty.json). */
export function czesciObszaru(geo, kraje, ksztalty, rokBiezacy) {
  const panstwa = ({ gw = [], rok }) => {
    const m = kraje.get(rok ?? rokBiezacy);
    return m ? gw.map(k => m.get(String(k))).filter(Boolean) : [];
  };
  const obrysy = k => {
    if (typeof k === 'string') return ksztalty?.[k] ? [wielokatTurf(ksztalty[k])] : [];
    if (Array.isArray(k)) return k.length >= 3 ? [wielokatTurf(k)] : [];
    return k && typeof k === 'object' ? panstwa(k) : [];
  };
  const czesc = g => {
    if (!g || typeof g !== 'object') return [];
    const przytnij = (g.przytnij ?? []).flatMap(obrysy);
    const odejmij = (g.odejmij ?? []).flatMap(obrysy);
    const wynik = [];
    for (const f of panstwa(g)) {
      const czesci = przytnij.length
        ? przytnij.filter(p => nachodza(bboxOf(f), bboxOf(p))).map(p => turf.intersect(f, p)).filter(Boolean)
        : [f];
      for (let c of czesci) {
        for (const o of odejmij) if (c && nachodza(bboxOf(c), bboxOf(o))) c = turf.difference(c, o);
        if (c) wynik.push(c);
      }
    }
    return wynik;
  };
  let czesci = (Array.isArray(geo) ? geo : [geo]).flatMap(czesc);
  if (Array.isArray(geo) && czesci.length > 1) czesci = [czesci.reduce((a, b) => turf.union(a, b) ?? a)];
  return czesci;
}
/** GeoJSON → wielokąty Leaflet [[pierścień [szer, dł]…]…] */
export function naWielokaty(czesci) {
  const wynik = [];
  for (const c of czesci) {
    const g = c.geometry;
    const lista = g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : [];
    for (const p of lista) wynik.push(p.map(r => r.slice(0, -1).map(([lng, lat]) => [lat, lng])));
  }
  return wynik;
}
