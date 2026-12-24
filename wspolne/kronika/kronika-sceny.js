// Sceny z dwoma obrazami naraz (etap 17):
//
//   { "typ": "przedpo", "tytul": "…", "srodek": [52.3, 21.5], "zoom": 5.6,
//     "strony": [ { "podpis": "Granice z 1938 r.", "obiekty": [] },
//                 { "podpis": "Koniec 1939 r.", "obiekty": ["obszar-gg", { "id": "obszar-zajete-zsrr", "kolor": "#ff1744", "nazwa": "zajęte przez ZSRR" }] } ] }
//       – suwak „przed i po”: linia sama przejeżdża przez mapę, a widz może ją złapać i przesuwać (kronika wtedy czeka);
//         strona może mieć własny "rok" obiektów, a wpis "obiekty" – własny kolor, nazwę ("" = bez nazwy), miejsce nazwy "gdzie" i "geo"
//
//   { "typ": "tymczasem", "tytul": "Tymczasem…", "data": "17 września 1939", "strony": [
//       { "tytul": "…", "tekst": "…", "srodek": [50.5, 25.5], "zoom": 6, "obiekty": ["agresja-zsrr"] }, { … } ] }
//       – ekran podzielony na dwie mapy; "obiekty" to id obiektów mapy albo własnych obiektów kroniki (znaczniki, strzałki)

import { GROTY, grotRuchu, kreskaRodzaju, katStrzalki } from './kronika-rysunki.js';
import { svgSymbolu } from './kronika-symbole.js';
import { utworzFront } from './kronika-front.js';
import { czytajDate } from './kronika-czas.js';

const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const punkt = p => Array.isArray(p) && p.length === 2 && p.every(v => Number.isFinite(+v));
/** Wpis listy "obiekty": id albo { id, kolor, nazwa }. */
const wpis = w => (typeof w === 'string' ? { id: w } : w ?? {});

/** Błędy kroków „przedpo”, „tymczasem” i „linia” (komunikaty dla edytora). */
export function bledyScen(k) {
  const b = [];
  const lista = l => l == null || (Array.isArray(l) && l.every(w => wpis(w).id));
  if (k.typ === 'przedpo') {
    if (!punkt(k.srodek) || !Number.isFinite(+k.zoom)) b.push('suwak „przed i po” potrzebuje "srodek": [szer, dł] i "zoom"');
    if (!Array.isArray(k.strony) || k.strony.length !== 2 || !k.strony.every(s => s?.podpis && lista(s.obiekty))) b.push('suwak „przed i po” potrzebuje dwóch stron, każda z "podpis" i listą "obiekty" (id obszarów)');
    else if (!k.strony.some(s => s.obiekty?.length)) b.push('suwak „przed i po” potrzebuje choć jednego obszaru');
  }
  if (k.typ === 'tymczasem' && !(Array.isArray(k.strony) && k.strony.length === 2 && k.strony.every(s => s && s.tytul && punkt(s.srodek) && Number.isFinite(+s.zoom) && lista(s.obiekty)))) {
    b.push('„Tymczasem…” potrzebuje dwóch stron, każda z "tytul", "srodek": [szer, dł] i "zoom"');
  }
  if (k.typ === 'linia' && !(Array.isArray(k.pkt) && k.pkt.length >= 2 && k.pkt.every(punkt))) b.push('linia potrzebuje "pkt": [[szer, dł], …] (co najmniej dwa punkty)');
  if (k.front != null && typeof k.front !== 'boolean' && !czytajDate(k.front)) b.push(`"front" to data (np. 16 września 1939) albo true / false, a nie „${k.front}”`);
  return b;
}
/** Teksty do przeczytania (czas sceny, lektor). */
export function tekstySceny(k) {
  if (k.typ === 'przedpo') return [k.tytul, ...(k.strony ?? []).map(s => s?.podpis), k.tekst];
  if (k.typ === 'tymczasem') return [k.tytul, ...(k.strony ?? []).flatMap(s => [s?.tytul, s?.tekst])];
  return null;
}

/**
 * mapa, L; plansze() – element na plansze; obiekt(id, rok), wielokaty(o, rok) – jak w odtwarzaczu; animuj, poczekaj, czas – zegar;
 * symbole(); front() – nazwa danych frontu kroniki albo null; klatki – funkcje wywoływane w każdej klatce
 */
export function utworzSceny({ mapa, L, plansze, obiekt, wielokaty, animuj, poczekaj, czas, symbole, front, frontDnia }) {
  const kontener = mapa.getContainer();
  let sprzataj = new Set();                 // co usunąć po przerwaniu sceny
  const koniec = f => { let raz = false; const g = () => { if (raz) return; raz = true; sprzataj.delete(g); f(); }; sprzataj.add(g); return g; };

  // ---------- suwak „przed i po” ----------
  for (const n of ['kronikaPrzed', 'kronikaPo']) if (!mapa.getPane(n)) { mapa.createPane(n).style.zIndex = 436; mapa.getPane(n).style.pointerEvents = 'none'; }
  async function przedpo(k, { rok, ms, wejscie }) {
    const warstwy = [];
    const zrob = async (s, pane) => {
      const rend = L.svg({ pane, padding: 0.8 });
      for (const w of (s.obiekty ?? []).map(wpis)) {
        const o = w.geo ? w : await obiekt(w.id, s.rok ?? rok);      // „geo” – własny obrys, np. cały kraj w granicach z 1938 r.
        const ksz = o && await wielokaty(o, s.rok ?? rok);
        if (!ksz) { console.warn(`Kronika: suwak – brak obszaru „${w.id}”`); continue; }
        const kolor = w.kolor || o.kolor || '#ffd740';
        warstwy.push(L.polygon(ksz, { pane, renderer: rend, interactive: false, color: kolor, weight: 2.5, opacity: 0.95, fillColor: kolor, fillOpacity: w.krycie ?? 0.38, smoothFactor: 0.8 }).addTo(mapa));
        const nazwa = w.nazwa ?? o.nazwa;
        if (nazwa === '') continue;
        const gdzie = punkt(w.gdzie) ? w.gdzie : srodekNajwiekszego(ksz);
        warstwy.push(L.marker(gdzie, { pane, interactive: false, keyboard: false, icon: L.divIcon({ className: 'kronika-kotwica', iconSize: [0, 0], html: `<span class="kronika-obszar-nazwa">${esc(nazwa)}</span>` }) }).addTo(mapa));
      }
    };
    await Promise.all([zrob(k.strony[0], 'kronikaPrzed'), zrob(k.strony[1], 'kronikaPo')]);
    const el = document.createElement('div');
    el.className = 'kronika-przedpo';
    el.innerHTML = `${k.tytul ? `<h2>${esc(k.tytul)}</h2>` : ''}<p class="kpp-podpis lewy">${esc(k.strony[0].podpis)}</p><p class="kpp-podpis prawy">${esc(k.strony[1].podpis)}</p>
      <div class="kpp-linia" role="slider" aria-label="Przed i po" aria-valuemin="0" aria-valuemax="100"><b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg></b></div>
      <p class="kpp-podpowiedz">Złap linię i przesuń ją</p>`;
    plansze().append(el);
    kontener.classList.add('kronika-z-suwakiem');
    const linia = el.querySelector('.kpp-linia');
    let u = 0.06, trzyma = false, zlapana = false;
    const ustaw = () => {
      const r = mapa.getSize(), a = mapa.containerPointToLayerPoint([0, 0]), x = r.x * u;
      const pole = (od, do_) => `polygon(${od}px ${a.y}px, ${do_}px ${a.y}px, ${do_}px ${a.y + r.y}px, ${od}px ${a.y + r.y}px)`;
      mapa.getPane('kronikaPrzed').style.clipPath = pole(a.x, a.x + x);
      mapa.getPane('kronikaPo').style.clipPath = pole(a.x + x, a.x + r.x);
      linia.style.left = `${(u * 100).toFixed(2)}%`;
      linia.setAttribute('aria-valuenow', Math.round(u * 100));
      el.querySelector('.lewy').classList.toggle('schowany', u < 0.14);
      el.querySelector('.prawy').classList.toggle('schowany', u > 0.86);
    };
    const wez = e => { trzyma = zlapana = true; el.classList.add('zlapana'); linia.setPointerCapture?.(e.pointerId); przesun(e); };
    const przesun = e => { if (!trzyma) return; const r = kontener.getBoundingClientRect(); u = Math.max(0.01, Math.min(0.99, (e.clientX - r.left) / r.width)); ustaw(); };
    const pusc = () => { trzyma = false; };
    linia.addEventListener('pointerdown', wez);
    linia.addEventListener('pointermove', przesun);
    linia.addEventListener('pointerup', pusc);
    linia.addEventListener('pointercancel', pusc);
    mapa.on('move zoom resize', ustaw);
    ustaw();
    requestAnimationFrame(() => el.classList.add('widoczna'));
    const sprzatnij = koniec(() => {
      mapa.off('move zoom resize', ustaw);
      kontener.classList.remove('kronika-z-suwakiem');
      for (const w of warstwy) w.remove();
      for (const n of ['kronikaPrzed', 'kronikaPo']) mapa.getPane(n).style.clipPath = '';
      el.classList.remove('widoczna');
      setTimeout(() => el.remove(), 500);
    });
    try {
      wejscie();
      // przejazd: od lewej do prawej, z powrotem i na środek; złapana linia słucha już tylko widza
      const tor = [[0, 0.06], [0.12, 0.06], [0.5, 0.94], [0.62, 0.94], [0.92, 0.5], [1, 0.5]];
      await animuj(ms, t => {
        if (zlapana) return;
        const i = Math.max(1, tor.findIndex(p => p[0] >= t)), [a, x] = tor[i - 1], [b, y] = tor[i], s = (t - a) / (b - a || 1);
        u = x + (y - x) * (s < 0.5 ? 2 * s * s : 1 - (-2 * s + 2) ** 2 / 2);
        ustaw();
      }, false);
      if (zlapana) await poczekaj(2500);
    } finally { sprzatnij(); }
  }
  /** Środek największego kawałka obszaru – tam stoi jego nazwa. */
  function srodekNajwiekszego(ksz) {
    const pole = r => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[1] * q[0] - q[1] * p[0]; }, 0));
    const r = ksz.map(w => w[0]).reduce((a, b) => (pole(b) > pole(a) ? b : a));
    // środek najszerszego miejsca w połowie wysokości – zwykle w środku kształtu, a nie poza nim
    const lat = r.map(p => p[0]), a = Math.min(...lat), b = Math.max(...lat);
    let naj = { d: -1, p: r[0] };
    for (const f of [0.5, 0.42, 0.58, 0.35, 0.65]) {
      const y = a + (b - a) * f, x = [];
      for (let i = 0, k = r.length - 1; i < r.length; k = i++) if ((r[i][0] > y) !== (r[k][0] > y)) x.push(r[i][1] + (y - r[i][0]) / (r[k][0] - r[i][0]) * (r[k][1] - r[i][1]));
      x.sort((p, q) => p - q);
      for (let i = 0; i + 1 < x.length; i += 2) if (x[i + 1] - x[i] > naj.d) naj = { d: x[i + 1] - x[i], p: [y, (x[i] + x[i + 1]) / 2] };
    }
    return naj.p;
  }

  // ---------- „Tymczasem…” ----------
  /** Mała mapa z tym samym podkładem i państwami co duża (bez przesuwania i przybliżania). */
  function malaMapa(el, srodek, zoom) {
    const m = L.map(el, { zoomControl: false, attributionControl: false, dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, zoomSnap: 0, fadeAnimation: false, zoomAnimation: false });
    m.setView(srodek, zoom, { animate: false });
    const pole = m.getBounds().pad(0.1), rend = L.svg({ padding: 0.1 }).addTo(m), wzory = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    rend._container.prepend(wzory);
    mapa.eachLayer(l => {
      if (l instanceof L.TileLayer) { const { pane, bounds, ...o } = l.options; L.tileLayer(l._url, o).addTo(m); }
    });
    mapa.eachLayer(l => {
      if (!l.feature || l.options?.pane !== 'kraje' || !l.getBounds?.().isValid() || !pole.intersects(l.getBounds())) return;
      const o = l.options;
      L.polygon(l.getLatLngs(), { renderer: rend, interactive: false, color: o.color, weight: o.weight, opacity: o.opacity, dashArray: o.dashArray, fillColor: wypelnienie(o.fillColor, m, wzory), fillOpacity: o.fillOpacity, fill: o.fill, stroke: o.stroke, smoothFactor: 1 }).addTo(m);
    });
    return m;
  }
  /** Flaga państwa jest wzorem SVG przyklejonym do współrzędnych dużej mapy – na małej potrzebuje własnej kopii we właściwym miejscu. */
  function wypelnienie(kolor, m, wzory) {
    const id = /^url\(#(.+)\)$/.exec(String(kolor ?? ''))?.[1], w = id && document.getElementById(id), obraz = w?.querySelector('image');
    if (!obraz) return kolor;
    const l = n => parseFloat(w.getAttribute(n)) || 0, rog = p => m.latLngToLayerPoint(mapa.layerPointToLatLng(p));
    const a = rog([l('x'), l('y')]), b = rog([l('x') + l('width'), l('y') + l('height')]), k = w.cloneNode(true), o = k.querySelector('image');
    k.id = `km-${m._leaflet_id ?? L.stamp(m)}-${id}`;
    for (const [n, v] of Object.entries({ x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y })) k.setAttribute(n, v);
    o.setAttribute('width', b.x - a.x);
    o.setAttribute('height', b.y - a.y);
    wzory.append(k);
    return `url(#${k.id})`;
  }
  function strzalka(m, o, rend) {
    const pts = (o.pkt ?? []).map(p => L.latLng(p[0], p[1])), g = Number(o.grubosc) || 4, kolor = o.kolor || '#ffd740', r = Math.round(12 + g * 3);
    if (pts.length < 2) return null;
    const l = L.polyline([], { renderer: rend, interactive: false, color: kolor, weight: g, opacity: 0.97, lineCap: 'round', lineJoin: 'round', dashArray: (o.rodzajRuchu && kreskaRodzaju(o.rodzajRuchu, g)) || null }).addTo(m);
    const glowa = L.marker(pts[0], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'kronika-grot', iconSize: [r, r], iconAnchor: [r / 2, r / 2], html: `<svg width="${r}" height="${r}" viewBox="0 0 22 22">${o.typ === 'deportacja' ? GROTY.otwarty(esc(kolor)) : grotRuchu(o.rodzajRuchu || null, esc(kolor))}</svg>` }) }).addTo(m);
    const xy = pts.map(p => m.project(p, 6)), dl = [0];
    for (let i = 1; i < xy.length; i++) dl.push(dl[i - 1] + xy[i].distanceTo(xy[i - 1]));
    return t => {
      const cel = dl.at(-1) * Math.max(0.001, t);
      let i = 1;
      while (i < dl.length - 1 && dl[i] < cel) i++;
      const u = Math.min(1, (cel - dl[i - 1]) / ((dl[i] - dl[i - 1]) || 1)), czubek = m.unproject(xy[i - 1].add(xy[i].subtract(xy[i - 1]).multiplyBy(u)), 6);
      l.setLatLngs([...pts.slice(0, i), czubek]);
      glowa.setLatLng(czubek);
      const svg = glowa.getElement()?.querySelector('svg');
      if (svg) svg.style.transform = `rotate(${katStrzalki(pts[i - 1], u >= 1 && i === pts.length - 1 ? pts[i] : czubek)}deg)`;
    };
  }
  function znacznik(m, o) {
    const def = symbole()?.symbole?.[o.symbol], kolor = o.kolor || '#ffd740', px = 56;
    L.marker([o.lat, o.lng], { interactive: false, keyboard: false, zIndexOffset: 1000, icon: L.divIcon({ className: 'kronika-znak', iconSize: [0, 0],
      html: `<div class="kz gra" style="--k:${esc(kolor)};--px:${px}px"><i class="kz-puls"></i><i class="kz-puls"></i><span class="kz-tlo"></span>${def ? svgSymbolu(o.symbol, def.rysunek, kolor, px) : '<b class="kz-kolko"></b>'}</div>` }) }).addTo(m);
  }
  async function tymczasem(k, { rok, ms, wejscie }) {
    const el = document.createElement('div');
    el.className = 'kronika-tymczasem';
    el.innerHTML = `${k.strony.map((s, i) => `<section class="kt-strona s${i}"><div class="kt-mapa"></div><div class="kt-opis">${s.data ? `<small>${esc(s.data)}</small>` : ''}<h3>${esc(s.tytul)}</h3>${s.tekst ? `<p>${esc(s.tekst)}</p>` : ''}</div></section>`).join('')}
      <div class="kt-tytul"><b>${esc(k.tytul || 'Tymczasem…')}</b>${k.data ? `<span>${esc(k.data)}</span>` : ''}</div>`;
    plansze().append(el);
    const mapy = [], fronty = [];
    const sprzatnij = koniec(() => {
      el.classList.remove('widoczna');
      setTimeout(() => { for (const f of fronty) f.koniec(); for (const m of mapy) m.remove(); el.remove(); }, 600);
    });
    try {
      const rysuj = [];
      for (const [i, s] of k.strony.entries()) {
        const div = el.querySelectorAll('.kt-mapa')[i];
        const maly = div.clientWidth < 420 ? 0.7 : 0;             // na telefonie połówki są mniejsze, więc widok jest szerszy
        const m = malaMapa(div, s.srodek, +s.zoom - maly), rend = L.svg({ padding: 0.3 });
        mapy.push(m);
        for (const w of (s.obiekty ?? []).map(wpis)) {
          const o = await obiekt(w.id, rok);
          if (!o) { console.warn(`Kronika: „Tymczasem…” – brak obiektu „${w.id}”`); continue; }
          const x = { ...o, ...(w.kolor ? { kolor: w.kolor } : {}), ...(w.odcinek ? { pkt: o.pkt?.slice(w.odcinek[0], w.odcinek[1] + 1) } : {}) };
          if (x.pkt) { const f = strzalka(m, x, rend); if (f) rysuj.push(f); } else if (Number.isFinite(x.lat)) znacznik(m, x);
          else { const ksz = await wielokaty(x, rok); if (!ksz) continue;
            const w = L.polygon(ksz, { renderer: rend, interactive: false, className: 'kt-obszar', color: x.kolor, weight: 2, fillColor: x.kolor, fillOpacity: 0.3 }).addTo(m);
            [...w._path.parentNode.children].find(e => !e.classList.contains('kt-obszar'))?.before(w._path);      // obszary pod strzałkami
          }
        }
        const dzien = s.front === false ? null : czytajDate([s.front, k.front].find(x => typeof x === 'string'), rok)?.do ?? frontDnia();
        if (front() && dzien != null) {
          const f = utworzFront({ mapa: m, L, czas, ksztaltObszaru: wielokaty, podpis: false });
          fronty.push(f);
          await f.wczytaj(front()).then(() => f.ustaw(dzien)).catch(e => console.warn('Kronika: front w „Tymczasem…”:', e.message));
        }
      }
      if (!el.isConnected) return;
      for (const f of rysuj) f(0);
      await poczekaj(30);
      el.classList.add('widoczna');
      wejscie();
      await poczekaj(700);
      const rys = Math.min(3200, ms * 0.45);
      if (rysuj.length) await animuj(rys, t => { for (const f of rysuj) f(t); });
      await poczekaj(Math.max(600, ms - 700 - (rysuj.length ? rys : 0)));
    } finally { sprzatnij(); }
  }

  return { przedpo, tymczasem, przerwij() { for (const f of [...sprzataj]) f(); } };
}
