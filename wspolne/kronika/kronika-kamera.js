// Linie kroniki (front, strzałki, obszary, rzeki) w czasie ruchu kamery.
//
// Leaflet w czasie lotu kamery nie rysuje linii od nowa: przesuwa i skaluje gotowy obrazek, a pełne przerysowanie jest dopiero
// na końcu lotu. Front i strzałki kroniki rosną jednak także w trakcie lotu, a wtedy zwykły L.svg liczy nowe punkty już w układzie
// lecącej mapy i dokłada je do obrazka w starym układzie – linie odjeżdżają od swoich miejsc. Ten renderer:
//   • w czasie ruchu liczy wszystkie punkty w układzie, w którym powstał obrazek,
//   • przesuwa i skaluje wnętrze obrazka, a nie cały obrazek, więc grubość linii się nie zmienia (kronika.css → .kronika-linie),
//   • rysuje swoje linie od nowa, gdy kamera dolatuje do brzegu obrazka albo mocno zmienia przybliżenie (granice państw,
//     które rysują się dużo dłużej, nadal czekają na koniec lotu).

const NAJWIEKSZA_SKALA = 1.5;             // przy większej (albo odwrotnie mniejszej) zmianie skali linie rysują się od nowa
const BRZEG = 12;                         // px – zapas na grubość linii przy brzegu obrazka

/** Renderer SVG do linii kroniki; opcje jak w L.svg (pane, padding). */
export function utworzRenderer({ mapa, L, ...opcje }) {
  const r = L.svg(opcje), wzor = L.SVG.prototype;
  let uklad = null;                        // { zoom, origin } – układ, w którym policzone są punkty linii
  r._linieKroniki = true;
  let przesuniety = false;                 // czy wnętrze obrazka jest teraz przesunięte za kamerą
  const teraz = () => ({ zoom: mapa._zoom, origin: mapa._pixelOrigin.clone() });
  const aktualny = () => uklad && uklad.zoom === mapa._zoom && uklad.origin.equals(mapa._pixelOrigin);

  /** Wykonuje f tak, jakby mapa stała w układzie obrazka. */
  function wUkladzie(f) {
    if (!uklad || aktualny()) { f(); return; }
    const { _zoom, _pixelOrigin } = mapa;
    mapa._zoom = uklad.zoom;
    mapa._pixelOrigin = uklad.origin;
    try { f(); } finally { mapa._zoom = _zoom; mapa._pixelOrigin = _pixelOrigin; }
  }
  /** Nowy układ = bieżące położenie mapy; punkty wszystkich linii liczone od nowa. */
  function nowyUklad() {
    uklad = teraz();
    for (const w of Object.values(r._layers)) w._project();
  }

  r._initContainer = function () {
    wzor._initContainer.call(this);
    this._container.classList.add('kronika-linie');
  };
  r._initPath = function (w) {
    wzor._initPath.call(this, w);
    if (w._wUkladzieKroniki) return;
    w._wUkladzieKroniki = true;
    const rzutuj = w._project;
    w._project = function () { wUkladzie(() => rzutuj.call(this)); };
  };
  r._update = function () {
    if (mapa._animatingZoom && this._bounds) return;               // przybliżanie kółkiem myszy – animacja CSS Leafleta
    if (!aktualny()) nowyUklad();
    if (przesuniety) { this._rootGroup.removeAttribute('transform'); przesuniety = false; }
    wzor._update.call(this);
  };
  r._onZoomEnd = nowyUklad;                // zaraz potem „moveend” → _update
  r._onZoom = function () {
    if (!uklad || !this._bounds || mapa._animatingZoom) return;
    const skala = mapa.getZoomScale(mapa._zoom, uklad.zoom), o = mapa._pixelOrigin, u = uklad.origin, rozmiar = mapa.getSize();
    const naObrazek = p => mapa.containerPointToLayerPoint(p).add(o).divideBy(skala).subtract(u);
    const widok = L.bounds(naObrazek([-BRZEG, -BRZEG]), naObrazek([rozmiar.x + BRZEG, rozmiar.y + BRZEG]));
    if (skala > NAJWIEKSZA_SKALA || skala < 1 / NAJWIEKSZA_SKALA || !this._bounds.contains(widok)) { this._update(); return; }
    const rog = mapa.containerPointToLayerPoint(rozmiar.multiplyBy(-this.options.padding)).round();
    L.DomUtil.setPosition(this._container, rog);
    this._container.setAttribute('viewBox', [rog.x, rog.y, this._svgSize.x, this._svgSize.y].join(' '));
    this._rootGroup.setAttribute('transform', `matrix(${skala} 0 0 ${skala} ${skala * u.x - o.x} ${skala * u.y - o.y})`);
    przesuniety = true;
  };
  r._onAnimZoom = function (e) {           // przybliżenie kółkiem zaczęte w środku lotu: najpierw obrazek w bieżącym położeniu
    if (przesuniety) { mapa._animatingZoom = false; try { this._update(); } finally { mapa._animatingZoom = true; } }
    wzor._onAnimZoom.call(this, e);
  };
  return r;
}

/** Ile zapasu wokół widoku (ułamek ekranu) odsłoni lot kamery – ten sam tor, którym leci flyTo w Leaflet. */
function zapasLotu(mapa, L, srodek, zoom) {
  const r = mapa.getSize(), zOd = mapa.getZoom(), od = mapa.project(mapa.getCenter(), zOd), droga = mapa.project(L.latLng(srodek), zOd).subtract(od);
  const w0 = Math.max(r.x, r.y), w1 = w0 * mapa.getZoomScale(zOd, zoom), u1 = Math.hypot(droga.x, droga.y) || 1, rho = 1.42, rho2 = rho * rho;
  const nachylenie = i => {
    const b = (w1 * w1 - w0 * w0 + (i ? -1 : 1) * rho2 * rho2 * u1 * u1) / (2 * (i ? w1 : w0) * rho2 * u1), sq = Math.sqrt(b * b + 1) - b;
    return sq < 1e-9 ? -18 : Math.log(sq);
  };
  const r0 = nachylenie(0), S = (nachylenie(1) - r0) / rho;
  let zapas = 0;
  for (let n = 0; n <= 24; n++) {
    const s = S * n / 24, skala = Math.cosh(r0) / Math.cosh(r0 + rho * s);                       // ile razy szerszy jest widok niż na starcie
    const u = w0 * (Math.cosh(r0) * Math.tanh(r0 + rho * s) - Math.sinh(r0)) / rho2 / u1;        // jaka część drogi za kamerą
    zapas = Math.max(zapas, Math.abs(droga.x * u) / r.x + skala / 2 - 0.5, Math.abs(droga.y * u) / r.y + skala / 2 - 0.5);
  }
  return zapas;
}
const NAJWIEKSZY_ZAPAS = 4.5;             // wystarcza na oddalenie o 3 stopnie; przy większym brzeg mapy może na chwilę mignąć

/**
 * Loty i zatrzymywanie kamery; renderery() – renderery mapy, które w locie nie rysują się od nowa (granice państw).
 *   lec(srodek, zoom, s) – przed lotem dorysowuje granice, które kamera po drodze odsłoni (bez tego mapa urywała się przy oddalaniu),
 *   zahamuj() – zatrzymuje kamerę w dowolnej chwili. Zwykłe setView w to samo miejsce kończy lot bez przeliczenia punktów, więc
 *   po pauzie w połowie lotu granice i strzałki zostawały w położeniu sprzed lotu.
 */
export function utworzLoty({ mapa, L, renderery }) {
  let wRuchu = false;
  const zwykly = new Map();                // renderer → zapas sprzed lotu
  mapa.on('zoomstart', () => { wRuchu = true; });
  mapa.on('zoomend', () => {               // zaraz potem „moveend” przerysowuje granice już ze zwykłym zapasem
    wRuchu = false;
    for (const [r, p] of zwykly) r.options.padding = p;
    zwykly.clear();
  });
  return {
    zahamuj() {
      if (mapa._animatingZoom) mapa._onZoomTransitionEnd();       // przybliżanie kółkiem: od razu do końca
      mapa._stop();
      if (wRuchu) mapa._moveEnd(true);
    },
    lec(srodek, zoom, s) {
      if (!wRuchu) {
        const zapas = Math.min(NAJWIEKSZY_ZAPAS, zapasLotu(mapa, L, srodek, zoom) + 0.05);
        for (const r of renderery()) {
          if (r._linieKroniki || !(zapas > r.options.padding)) continue;
          zwykly.set(r, r.options.padding);
          r.options.padding = zapas;
          r._update();
        }
      }
      mapa.flyTo(srodek, zoom, { duration: s });
    }
  };
}
