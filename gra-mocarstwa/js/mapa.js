// ============================================================================
//  MOCARSTWA – rysowanie mapy (Leaflet)
//  Kolory państw, zaznaczenia, fronty, szlaki morskie i znaczniki.
//  Znaczniki wyglądają jak na mapie historycznej: symbol z katalogu wspolne/symbole.js
//  w kolorze znacznika, dymek z nazwą po najechaniu i opis po kliknięciu.
//  Który obiekt ma jaki symbol i kolor: js/logika.js → Z.ZNAKI.
// ============================================================================
(function (global) {
  'use strict';
  const M = global.Mocarstwa;
  const GM = {};
  const { ikona } = global.IkonyGry;
  const GRANICA = '#0b1830';   // kolor granic państw
  let mapa, warstwa, znaczniki, warstwyT = {}, scenId = null;
  GM.naKlik = () => {};
  GM.naPrzycisk = () => {};   // przyciski w opisach znaczników (np. „Operacje floty”) – obsługuje interfejs
  const esc = t => String(t).replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));

  // ---- Symbole znaczników (ten sam katalog i ten sam sposób rysowania co na mapie historycznej) ----
  const katalog = () => (global.MojaMapaSymbole || { symbole: {} }).symbole;
  function svgSymbolu(klucz, kolor, px) {
    const rysunek = (katalog()[klucz] || {}).rysunek || '<circle cx="12" cy="12" r="7"/>';   // nieznany klucz = kółko
    return `<svg class="sz" viewBox="0 0 24 24" width="${px}" height="${px}"${kolor ? ` style="color:${esc(kolor)}"` : ''} aria-hidden="true">` +
      `<g class="sz-obrys">${rysunek}</g><g class="sz-rys">${rysunek}</g></svg>`;
  }
  GM.symbol = svgSymbolu;
  function marginesyOpisu() {
    const panel = document.getElementById('panel-teren');
    const lewy = mapa.getSize().x > 900 && !panel.hidden ? panel.offsetWidth + 26 : 12;
    return {
      autoPanPaddingTopLeft: [lewy, document.getElementById('pasek').offsetHeight + 10],
      autoPanPaddingBottomRight: [12, 88],
      maxWidth: Math.min(300, mapa.getSize().x - 60),
      maxHeight: Math.max(100, mapa.getSize().y - 310)
    };
  }
  // Znacznik: symbol + kolor, dymek z nazwą, po kliknięciu okienko z opisem
  function znacznik(p, [symbol, kolor], px, tytul, opis, opcje = {}) {
    const [dx, dy] = opcje.przesun || [0, 0];
    const m = L.marker(p, {
      icon: L.divIcon({ className: 'symbol-znacznika ' + (opcje.klasa || ''), iconSize: [px, px], html: svgSymbolu(symbol, kolor, px),
        iconAnchor: [px / 2 - dx, px / 2 - dy], popupAnchor: [dx, dy - px / 2] }),
      keyboard: false, bubblingMouseEvents: false, zIndexOffset: opcje.z || 0
    }).addTo(znaczniki);
    m.bindTooltip(`<b>${tytul}</b>${opcje.podtytul ? '<br>' + opcje.podtytul : ''}`, { className: 'podpowiedz', direction: 'top', offset: [dx, dy - px / 2 - 2] });
    m.bindPopup(oknoOpisu(symbol, kolor, tytul, opis), { className: 'opis-znacznika', maxWidth: 300, minWidth: 190 });
    return m;
  }
  const oknoOpisu = (symbol, kolor, tytul, opis) => `<div class="oz-naglowek">${svgSymbolu(symbol, kolor, 30)}<b>${tytul}</b></div><div class="oz-tresc">${opis}</div>`;

  // ---- Kolory: żywsze i jaśniejsze niż w danych scenariusza (same dane zostają bez zmian) ----
  const JASNOSC = { nasycenie: 0.88, jasnosc: 1.15 };   // 1 = kolor jak w scenariuszu
  const pamiecKolorow = {};
  function zywy(hex) {
    if (pamiecKolorow[hex]) return pamiecKolorow[hex];
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return hex;
    const r = parseInt(m[1].slice(0, 2), 16) / 255, g = parseInt(m[1].slice(2, 4), 16) / 255, b = parseInt(m[1].slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0, l = (max + min) / 2, sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (d) h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    sat = Math.min(0.64, sat * JASNOSC.nasycenie + 0.09); l = Math.min(0.72, l * JASNOSC.jasnosc);
    return (pamiecKolorow[hex] = `hsl(${Math.round(h * 60)},${Math.round(sat * 100)}%,${Math.round(l * 100)}%)`);
  }
  GM.kolor = zywy;

  // ---- Podkłady mapy (te same kafelki co „🗺 Podkład” w pozostałych mapach, wspolne/silnik.js) ----
  // krycie = jak mocno kolory państw zakrywają podkład (1 = całkiem), filtr = jasność/nasycenie kafelków.
  // Domyślny jest pierwszy; wybór gracza zapamiętuje przeglądarka.
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
  const PODKLADY = {
    atlas: { nazwa: 'Atlas polityczny', opis: 'siatka geograficzna i nazwy państw', krycie: 0.92, filtr: '', zrodlo: '', kafelki: [] },
    szczegolowa: { nazwa: 'Fizyczna szczegółowa', opis: 'teren, rzeki, miasta i drogi (nazwy i granice na samym podkładzie są współczesne)', krycie: 0.5, filtr: 'brightness(0.95)',
      zrodlo: 'Podkład: © Esri — Esri, HERE, Garmin, USGS, FAO, NPS, NRCAN i społeczność GIS',
      kafelki: [{ adres: `${ESRI}/World_Topo_Map/MapServer/tile/{z}/{y}/{x}`, maxNativeZoom: 18, maxZoom: 19 }] },
    fizyczna: { nazwa: 'Fizyczna', opis: 'ukształtowanie terenu i dna mórz, bez nazw i bez współczesnych granic', krycie: 0.55, filtr: 'brightness(0.9) saturate(0.95)',
      zrodlo: 'Podkład: © Esri — źródło: US National Park Service',
      kafelki: [{ adres: `${ESRI}/World_Physical_Map/MapServer/tile/{z}/{y}/{x}`, maxNativeZoom: 8, maxZoom: 19 }] },
    brak: { nazwa: 'Bez podkładu', opis: 'same kolory państw na granatowym morzu', krycie: 0.95, filtr: '', zrodlo: '', kafelki: [] }
  };
  // Przycisk „Obiekty”: chowa albo pokazuje wszystkie znaczniki (stolice, budynki, firmy, cieśniny, znaczniki wojen
  // i satelitów) oraz szlaki morskie. Granice, okupacja i strzałki frontów zostają. Wybór zapamiętuje przeglądarka.
  const KLUCZ_OBIEKTOW = 'gra-mocarstwa-obiekty';
  let obiektyWidoczne = true;
  try { obiektyWidoczne = localStorage.getItem(KLUCZ_OBIEKTOW) !== 'nie'; } catch (e) { /* zostają widoczne */ }
  function ustawObiekty(widoczne, zapamietaj) {
    obiektyWidoczne = widoczne;
    if (zapamietaj) try { localStorage.setItem(KLUCZ_OBIEKTOW, widoczne ? 'tak' : 'nie'); } catch (e) { /* nic */ }
    mapa.closePopup();
    mapa.getContainer().classList.toggle('bez-obiektow', !widoczne);
  }
  GM.obiekty = () => obiektyWidoczne;
  const KLUCZ_PODKLADU = 'gra-mocarstwa-podklad';
  let podklad = 'atlas', warstwyPodkladu = [], poZmianiePodkladu = () => {};
  try { const z = localStorage.getItem(KLUCZ_PODKLADU); if (z && PODKLADY[z]) podklad = z; } catch (e) { /* przeglądarka bez pamięci – zostaje domyślny */ }
  const krycie = () => PODKLADY[podklad].krycie;
  function ustawPodklad(p, zapamietaj) {
    if (!PODKLADY[p]) return;
    podklad = p;
    mapa.getContainer().classList.toggle('atlas', p === 'atlas');
    if (p === 'atlas') siatka.addTo(mapa);
    else siatka.remove();
    if (zapamietaj) try { localStorage.setItem(KLUCZ_PODKLADU, p); } catch (e) { /* nic */ }
    warstwyPodkladu.forEach(l => mapa.removeLayer(l));
    warstwyPodkladu = PODKLADY[p].kafelki.map(({ adres, ...opcje }) => L.tileLayer(adres, opcje).addTo(mapa));
    mapa.getPane('tilePane').style.filter = PODKLADY[p].filtr;
    const z = document.getElementById('zrodlo-mapy');
    if (z) { z.textContent = PODKLADY[p].zrodlo; z.hidden = !PODKLADY[p].zrodlo; }
    poZmianiePodkladu();
  }
  GM.podklad = () => podklad;

  let siatka, podpisy, widok;
  function siatkaAtlasu() {
    // Oddzielny renderer pozwala zmieniać podkład bez zasłaniania terytoriów.
    const renderer = L.svg({ pane: 'tilePane', padding: 0.25 });
    const linie = [];
    for (let x = -180; x <= 180; x += 10) linie.push([[85, x], [-80, x]]);
    for (let y = -80; y <= 80; y += 10) linie.push([[y, -180], [y, 180]]);
    return L.polyline(linie, { renderer, color: '#b5e3ef', weight: 1, opacity: .13, interactive: false });
  }

  // Jeden podpis na państwo. Najpierw rozmieszczamy znaczniki, następnie nazwy
  // największych terytoriów. Przy zmianie skali wolne miejsca liczymy od nowa.
  function podpiszPanstwa() {
    podpisy.clearLayers();
    if (!widok || podklad !== 'atlas') return;
    const { stan, sc, ja } = widok;
    const zajete = [], kandydaci = [], pokazane = new Set();
    const punkt = p => mapa.latLngToContainerPoint(p);
    const ekran = mapa.getSize();
    znaczniki.eachLayer(m => {
      if (!(m instanceof L.Marker)) return;
      const p = punkt(m.getLatLng()), [w, h] = m.options.icon.options.iconSize;
      const [x, y] = m.options.icon.options.iconAnchor || [w / 2, h / 2];
      zajete.push({ x: p.x - x + w / 2, y: p.y - y + h / 2, w, h });
    });
    for (const [id, l] of Object.entries(warstwyT)) {
      if (!stan.t[id]) continue;
      const n = stan.t[id].w, N = stan.narody[n], s = sc.terytoria[id].s;
      const p = punkt(s), granice = l.getBounds();
      if (p.x < -80 || p.y < -40 || p.x > ekran.x + 80 || p.y > ekran.y + 40) continue;
      const rozmiar = punkt(granice.getSouthEast()).subtract(punkt(granice.getNorthWest()));
      const szer = Math.min(rozmiar.x, rozmiar.y * 3);
      if (szer < 40 && n !== ja) continue;
      const px = Math.min(17, Math.max(10, Math.round(9 + szer / 40)));
      const w = N.nazwa.length * px * .83;
      if (w > szer * 1.12 && n !== ja) continue;
      // Pomijamy nazwy wychodzące poza ekran.
      if ((p.x < w / 2 || p.x > ekran.x - w / 2 || p.y < 0 || p.y > ekran.y) && n !== ja) continue;
      kandydaci.push({ n, s, p, px, w, szer, nazwa: N.nazwa, granice, stolica: N.stolica === id });
    }
    kandydaci.sort((a, b) => (b.n === ja) - (a.n === ja) || b.stolica - a.stolica || b.szer - a.szer);
    for (const { n, s, p, px, w, nazwa, granice } of kandydaci) {
      if (pokazane.has(n)) continue;
      const h = px + 4;
      // Małe przesunięcie wystarcza do rozdzielenia napisów. Większe
      // zostawiamy dla państw z ikoną stolicy.
      const ikonaPodNazwa = zajete.find(r => r.x === p.x && r.y === p.y);
      const odstep = ikonaPodNazwa ? Math.ceil((ikonaPodNazwa.h + h) / 2) + 4 : 0;
      for (const dy of odstep ? [odstep, -odstep] : [0, 5, -5]) {
        const y = p.y + dy;
        // Nie przesuwaj nazw małych państw na sąsiednie terytoria.
        if (dy && n !== ja && !granice.contains(mapa.containerPointToLatLng([p.x, y]))) continue;
        if (zajete.some(r => Math.abs(r.x - p.x) < (r.w + w) / 2 + 5 && Math.abs(r.y - y) < (r.h + h) / 2 + 2)) continue;
        zajete.push({ x: p.x, y, w, h });
        pokazane.add(n);
        const icon = L.divIcon({ className: 'podpis-mapy', iconSize: [0, 0], iconAnchor: [0, -dy],
          html: `<span style="font-size:${px}px">${esc(nazwa)}</span>` });
        L.marker(s, { icon, interactive: false, keyboard: false, zIndexOffset: -2000 }).addTo(podpisy);
        break;
      }
    }
  }

  GM.start = function () {
    mapa = L.map('map', {
      zoomControl: true, minZoom: 2, maxZoom: 7, worldCopyJump: false, zoomSnap: 0.25,
      renderer: L.svg({ padding: 1 }),   // rysuje też to, co tuż poza ekranem – przy przesuwaniu mapy nie widać pustych miejsc
      maxBounds: [[-70, -220], [85, 220]], maxBoundsViscosity: 0.8
    }).setView([30, 15], 2.5);
    mapa.zoomControl.setPosition('bottomleft');
    siatka = siatkaAtlasu();
    podpisy = L.layerGroup().addTo(mapa);
    mapa.on('moveend', podpiszPanstwa);
    znaczniki = L.layerGroup().addTo(mapa);
    mapa.on('click', e => GM.naKlik(null, e.latlng));
    // przyciski w opisie znacznika: <button data-mapa="co:argument">
    mapa.on('popupopen', e => {
      Object.assign(e.popup.options, marginesyOpisu());
      e.popup.update();
      e.popup.getElement().querySelectorAll('[data-mapa]').forEach(b => b.onclick = () => {
        const [co, arg] = b.dataset.mapa.split(':'); mapa.closePopup(); GM.naPrzycisk(co, arg);
      });
    });
    legenda();
    ustawPodklad(podklad);
    ustawObiekty(obiektyWidoczne);
    // przy oddalonej mapie budynki są mniejsze, żeby nie zasłaniały państwa
    const skala = () => mapa.getContainer().classList.toggle('oddalona', mapa.getZoom() < 3.75);
    mapa.on('zoomend', skala); skala();
  };

  // Wczytuje granice scenariusza (raz na scenariusz)
  GM.wczytaj = async function (scen) {
    if (scenId === scen.id) return;
    const odp = await fetch(scen.mapa);
    if (!odp.ok) throw new Error('Nie udało się wczytać mapy: ' + scen.mapa);
    const geo = await odp.json();
    if (warstwa) mapa.removeLayer(warstwa);
    widok = null; podpisy.clearLayers();
    warstwyT = {};
    warstwa = L.geoJSON(geo, {
      style: { weight: 0.8, color: GRANICA, fillOpacity: krycie(), fillColor: '#333' },
      onEachFeature: (f, lyr) => {
        warstwyT[f.id] = lyr;
        lyr.on('click', e => { L.DomEvent.stopPropagation(e); GM.naKlik(f.id, e.latlng); });
        lyr.bindTooltip(() => (GM.opisTooltip ? GM.opisTooltip(f.id) : f.id), { sticky: true, className: 'podpowiedz', direction: 'top', offset: [0, -8] });
      }
    }).addTo(mapa);
    scenId = scen.id;
  };

  // Legenda: jakie symbole są na mapie (zwijana, lewy dolny róg)
  function legenda() {
    const L0 = L.control({ position: 'bottomleft' });
    L0.onAdd = () => {
      const d = L.DomUtil.create('div', 'legenda');
      const Zn = M.ZNAKI, w = ([s, k], opis) => `<div>${svgSymbolu(s, k, 24)}<span>${opis}</span></div>`;
      d.innerHTML = `<button class="maly" type="button" data-co="legenda" aria-expanded="false">${ikona("mapa")} Legenda</button><button class="maly" type="button" data-co="podklad" title="Zmień podkład mapy: fizyczna szczegółowa → fizyczna → bez podkładu"></button><button class="maly" type="button" data-co="obiekty"></button><div class="legenda-lista" hidden>
        ${w(Zn.stolica, 'twoja stolica')}${w(Zn.stolicaSojusznika, 'stolica sojusznika')}${w(Zn.stolicaWroga, 'stolica wroga')}${w(Zn.stolicaInna, 'stolica mocarstwa')}
        ${Object.entries(Zn.budynki).map(([b, z]) => w(z, M.BUDYNKI[b].nazwa)).join('')}
        ${Object.entries(Zn.surowce).map(([x, z]) => w(z, 'kopalnia: ' + M.SUROWCE[x].nazwa.toLowerCase())).join('')}
        ${w(Zn.inwestycja, 'firma zagraniczna')}${w(Zn.ciesnina, 'cieśnina')}${w(Zn.kanal, 'kanał')}
        ${w(Zn.szlak, 'szlak morski')}${w(Zn.szlakMoj, 'twój szlak handlowy')}${w(Zn.blokada, 'blokada morska')}
        ${w(Zn.wojnaWygrana, 'wojna: państwo wygrywa')}${w(Zn.wojnaRemis, 'wojna: wyrównana')}${w(Zn.wojnaPrzegrana, 'wojna: państwo przegrywa')}
        ${w(Zn.satelita, 'państwo satelickie (kolor patrona)')}
        <div><span class="probka-okupacji"></span><span>okupacja: zajęte terytorium albo jego część za linią frontu</span></div>
        <div class="wyciszony">Mniejszy symbol = mały budynek. Przerywana granica w kolorze patrona = państwo satelickie. Kliknij znacznik, aby zobaczyć opis.</div></div>`;
      d.querySelector('[data-co="legenda"]').onclick = () => { const l = d.querySelector('.legenda-lista'); l.hidden = !l.hidden; d.querySelector('[data-co=legenda]').setAttribute('aria-expanded', !l.hidden); };
      const bp = d.querySelector('[data-co="podklad"]'), napis = () => {
        bp.title = 'Zmień podkład · ' + PODKLADY[podklad].opis;
        bp.innerHTML = ikona('warstwy') + '<span>' + PODKLADY[podklad].nazwa + '</span>';
        bp.setAttribute('aria-label', 'Zmień podkład. Teraz ' + PODKLADY[podklad].nazwa);
      };
      bp.onclick = () => { const lista = Object.keys(PODKLADY); ustawPodklad(lista[(lista.indexOf(podklad) + 1) % lista.length], true); napis(); };
      napis();
      const bo = d.querySelector('[data-co="obiekty"]'), napisObiektow = () => {
        bo.innerHTML = ikona('tajne') + '<span>Obiekty</span>';   // stan widać po wyglądzie: wyłączony przycisk jest przygaszony i przekreślony
        bo.title = obiektyWidoczne ? 'Ukryj obiekty na mapie: stolice, budynki, cieśniny, szlaki i znaczniki wojen' : 'Pokaż obiekty na mapie';
        bo.setAttribute('aria-pressed', String(!obiektyWidoczne));
        bo.setAttribute('aria-label', obiektyWidoczne ? 'Ukryj obiekty na mapie' : 'Pokaż obiekty na mapie');
        bo.classList.toggle('wylaczone', !obiektyWidoczne);
      };
      bo.onclick = () => { ustawObiekty(!obiektyWidoczne, true); napisObiektow(); };
      napisObiektow();
      L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation(d);
      return d;
    };
    L0.addTo(mapa);
  }

  GM.swiat = () => mapa.setView([30, 15], 2.5, { animate: false });
  GM.pokaz = (srodek, zoom) => mapa.flyTo(srodek, zoom || Math.max(mapa.getZoom(), 4), {
    duration: 0.6, animate: !matchMedia('(prefers-reduced-motion: reduce)').matches
  });

  // Strzałka od punktu a do b (współrzędne mapy) – kształt liczony w rzucie mapy, żeby nie był krzywy
  function strzalka(a, b, styl, opis) {
    const crs = mapa.options.crs, A = crs.project(L.latLng(a)), B = crs.project(L.latLng(b));
    const dx = B.x - A.x, dy = B.y - A.y, dl = Math.hypot(dx, dy);
    if (!(dl > 0)) return;
    const ux = dx / dl, uy = dy / dl, px = -uy, py = ux;
    const trzon = dl * 0.1, grot = dl * 0.25, dlGrotu = dl * 0.38;
    const p = (wzdluz, wbok) => crs.unproject(L.point(A.x + ux * wzdluz + px * wbok, A.y + uy * wzdluz + py * wbok));
    const ksztalt = [p(0, -trzon), p(dl - dlGrotu, -trzon), p(dl - dlGrotu, -grot), p(dl, 0), p(dl - dlGrotu, grot), p(dl - dlGrotu, trzon), p(0, trzon)];
    L.polygon(ksztalt, Object.assign({ weight: 1.5, color: '#0b0d1c', fillOpacity: 0.88, className: 'front-strzalka', bubblingMouseEvents: true }, styl)).addTo(znaczniki)
      .bindTooltip(opis, { className: 'podpowiedz', sticky: true, direction: 'top', offset: [0, -8] });
    // „przemieszczenie wojsk”: przerywana linia płynąca wzdłuż strzałki
    L.polyline([p(dl * 0.05, 0), p(dl - dlGrotu * 0.9, 0)], { color: '#ffffff', weight: 2, opacity: 0.9, dashArray: '5 7', className: 'front-ruch', interactive: false }).addTo(znaczniki);
  }
  // ---- Okupacja ----
  // Wzór kresek (jak obszary okupowane na mapach sztabowych) – jeden dla całej mapy, wstawiany do rysunku SVG
  function wzorKresek() {
    const svg = mapa.getPanes().overlayPane.querySelector('svg');
    if (!svg || svg.querySelector('#kreski-okupacji')) return;
    svg.insertAdjacentHTML('afterbegin', '<defs><pattern id="kreski-okupacji" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.2" height="9" fill="rgba(6,9,26,0.6)"/></pattern></defs>');
  }
  // część pierścienia po „naszej” stronie linii frontu (przycinanie półpłaszczyzną; punkty w rzucie mapy)
  function przytnij(pierscien, nx, ny, prog) {
    const wynik = [];
    for (let i = 0; i < pierscien.length; i++) {
      const a = pierscien[i], b = pierscien[(i + 1) % pierscien.length];
      const da = a.x * nx + a.y * ny - prog, db = b.x * nx + b.y * ny - prog;
      if (da <= 0) wynik.push(a);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const u = da / (da - db); wynik.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }); }
    }
    return wynik;
  }
  // Strefa okupacji frontowej: ta część spornego terytorium, którą nacierający już zajął (ulamek = postęp frontu / 100).
  // Linia frontu jest prostopadła do kierunku natarcia i przesuwa się przez terytorium od strony napastnika.
  function strefaOkupacji(sc, o) {
    const lyr = warstwyT[o.t];
    if (!lyr || !lyr.feature || !sc.terytoria[o.z]) return null;
    const crs = mapa.options.crs, g = lyr.feature.geometry, wielokaty = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    const A = crs.project(L.latLng(sc.terytoria[o.z].s)), B = crs.project(L.latLng(sc.terytoria[o.t].s));
    let nx = B.x - A.x, ny = B.y - A.y;
    const dl = Math.hypot(nx, ny);
    if (!(dl > 0)) return null;
    nx /= dl; ny /= dl;
    const rzut = wielokaty.map(w => w.map(r => r.map(q => crs.project(L.latLng(q[1], q[0])))));
    let min = Infinity, max = -Infinity;
    for (const w of rzut) for (const q of w[0]) { const v = q.x * nx + q.y * ny; if (v < min) min = v; if (v > max) max = v; }
    const prog = min + (max - min) * o.ulamek, czesci = [];
    for (const w of rzut) {
      const zewn = przytnij(w[0], nx, ny, prog);
      if (zewn.length < 3) continue;
      czesci.push([zewn].concat(w.slice(1).map(r => przytnij(r, nx, ny, prog)).filter(r => r.length >= 3)).map(r => r.map(q => crs.unproject(L.point(q.x, q.y)))));
    }
    return czesci.length ? czesci : null;
  }
  function rysujOkupacje(stan, sc) {
    wzorKresek();
    const kreski = { className: 'kreski-okupacji', stroke: false, fillOpacity: 1, interactive: false };
    // całe zajęte terytoria (właściciel inny niż prawowity)
    for (const [id, T] of Object.entries(stan.t)) if (T.r !== T.w && warstwyT[id]) L.geoJSON(warstwyT[id].feature, { style: kreski, interactive: false }).addTo(znaczniki);
    // okupacja frontowa: część spornego terytorium rośnie razem z „wynikiem” wojny
    for (const o of M.okupacjeFrontowe(stan)) {
      const ksztalt = o.ulamek >= 0.02 ? strefaOkupacji(sc, o) : null;
      if (!ksztalt) continue;
      const K = stan.narody[o.kto], P = stan.narody[o.komu], proc = Math.round(o.ulamek * 100);
      L.polygon(ksztalt, { color: '#0b1020', weight: 1.4, fillColor: zywy(K.kolor), fillOpacity: Math.min(1, krycie() + 0.3), className: 'strefa-okupacji', bubblingMouseEvents: true }).addTo(znaczniki)
        .bindTooltip(`<b>Okupacja: ${esc(M.nazwaT(stan, o.t))}</b><br>${esc(K.nazwa)} zajmuje około ${proc}% (front ${proc}/100)<br><span class="wyciszony">prawowity właściciel: ${esc(P.nazwa)}</span>`, { className: 'podpowiedz', sticky: true, direction: 'top', offset: [0, -8] });
      L.polygon(ksztalt, kreski).addTo(znaczniki);
    }
  }

  function rysujFront(stan, sc, w, ja) {
    const A = stan.narody[w.a], B = stan.narody[w.b];
    if (!A.zyje || !B.zyje) return;
    // miejsca styku: pary sąsiadujących terytoriów (najpierw lądowe), a gdy ich nie ma – stolica na stolicę (front morski)
    const pary = [];
    for (const t of M.terytoriaNarodu(stan, w.a)) for (const [x, typ] of Object.entries(M.sasiedzi(stan, t))) if (stan.t[x].w === w.b) pary.push([t, x, typ]);
    pary.sort((p, q) => (q[2] === 'l') - (p[2] === 'l'));
    const morski = !pary.some(p => p[2] === 'l');
    const styki = pary.length ? pary.slice(0, 2).map(p => [sc.terytoria[p[0]].s, sc.terytoria[p[1]].s]) : [[sc.terytoria[A.stolica].s, sc.terytoria[B.stolica].s]];
    const miedzy = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const sila = Math.min(1, Math.abs(w.postep) / 100);
    const kolor = n => (ja && n === ja ? '#f5c542' : ja && M.wWojnie(stan, ja, n) ? '#f87171' : stan.narody[n].kolor);
    const opis = `<b>Front ${morski ? 'morski' : 'lądowy'}: ${A.nazwa} – ${B.nazwa}</b><br>${w.postep > 0 ? A.nazwa + ' naciera' : w.postep < 0 ? B.nazwa + ' naciera' : 'walki bez rozstrzygnięcia'} (${Math.round(Math.abs(w.postep))}/100)`;
    for (const [a, b] of styki) {
      if (w.postep > 0) strzalka(miedzy(a, b, 0.28), miedzy(a, b, 0.56 + 0.3 * sila), { fillColor: kolor(w.a), dashArray: morski ? '6 4' : null }, opis);
      else if (w.postep < 0) strzalka(miedzy(b, a, 0.28), miedzy(b, a, 0.56 + 0.3 * sila), { fillColor: kolor(w.b), dashArray: morski ? '6 4' : null }, opis);
      else {   // równowaga: dwie krótkie strzałki naprzeciw siebie
        strzalka(miedzy(a, b, 0.2), miedzy(a, b, 0.47), { fillColor: kolor(w.a), dashArray: morski ? '6 4' : null }, opis);
        strzalka(miedzy(b, a, 0.2), miedzy(b, a, 0.47), { fillColor: kolor(w.b), dashArray: morski ? '6 4' : null }, opis);
      }
    }
  }

  // opcje: { ja, wybrane (terytorium), podglad: Set(państw do podświetlenia), grywalne: Set(państw do wyboru przez gracza) }
  GM.odswiez = function (stan, opcje = {}) {
    if (!warstwa) return;
    poZmianiePodkladu = () => GM.odswiez(stan, opcje);   // po zmianie podkładu kolory państw dostają inne krycie
    const sc = M.scen(stan), ja = opcje.ja;
    const wybrany = opcje.wybrane ? stan.t[opcje.wybrane].w : null;
    const naWierzch = [];
    for (const [id, lyr] of Object.entries(warstwyT)) {
      const T = stan.t[id];
      if (!T) continue;
      const N = stan.narody[T.w];
      const K = krycie(), mocniej = Math.min(1, K + 0.22);
      const styl = { fillColor: zywy(N.kolor), fillOpacity: K, weight: 0.8, color: GRANICA, dashArray: null };
      const pat = M.patron(stan, T.w);
      if (pat) { styl.weight = 2; styl.color = zywy(stan.narody[pat].kolor); styl.dashArray = '7 5'; naWierzch.push(lyr); }   // państwo satelickie: przerywana granica w kolorze patrona
      if (ja && T.w !== ja && M.wWojnie(stan, ja, T.w)) { styl.weight = 1.8; styl.color = '#f87171'; styl.dashArray = null; naWierzch.push(lyr); }
      else if (ja && T.w !== ja && M.wSojuszu(stan, ja, T.w) && !pat) { styl.weight = 1.2; styl.color = '#4ade80'; }
      if (ja && T.w === ja) { styl.weight = 2.6; styl.color = '#ffdb83'; styl.dashArray = pat ? '7 5' : null; naWierzch.push(lyr); }
      if (opcje.grywalne && !opcje.grywalne.has(T.w)) styl.fillOpacity = K * 0.35;   // wybór państwa: komputerowe państwa przygaszone
      if (opcje.podglad && opcje.podglad.has(T.w)) { styl.fillOpacity = mocniej; styl.weight = 2; styl.color = '#f5c542'; naWierzch.push(lyr); }
      if (wybrany === T.w) { styl.fillOpacity = mocniej; if (T.w !== ja) { styl.weight = 2; styl.color = '#ffffff'; naWierzch.push(lyr); } }
      if (opcje.wybrane === id) { styl.weight = 3; styl.color = '#ffffff'; }
      lyr.setStyle(styl);
      lyr.getElement()?.classList.toggle('moj-kraj', T.w === ja);
    }
    naWierzch.forEach(l => l.bringToFront());
    if (opcje.wybrane && warstwyT[opcje.wybrane]) warstwyT[opcje.wybrane].bringToFront();

    znaczniki.clearLayers();
    mapa.closePopup();
    // okupacja: zajęte terytoria i część spornego terytorium za linią frontu
    rysujOkupacje(stan, sc);
    // fronty wojen: strzałki w miejscu, gdzie stykają się walczące państwa – pokazują, kto naciera
    for (const w of stan.wojny || []) rysujFront(stan, sc, w, ja);
    widok = { stan, sc, ja };
    if (!ja) { podpiszPanstwa(); return; }
    const Zn = M.ZNAKI, nazwa = n => esc(stan.narody[n].nazwa);

    // ---- znacznik wojny: na terytorium każdego walczącego państwa – z kim walczy i jaki jest wynik ----
    const zeZnakiem = (x, klasy) => `<b class="${klasy}">${x > 0 ? '+' : ''}${Math.round(x)}</b>`;
    for (const n of new Set((stan.wojny || []).flatMap(w => [w.a, w.b]))) {
      const N = stan.narody[n];
      if (!N.zyje || !stan.t[N.stolica]) continue;
      let bilans = 0;
      const wiersze = M.wrogowie(stan, n).map(x => {
        const W = M.wynikWojny(stan, n, x);
        bilans += W.postep + 100 * (W.zajete - W.stracone);
        const kto = W.postep > 0 ? `naciera ${nazwa(n)}` : W.postep < 0 ? `naciera ${nazwa(x)}` : 'bez rozstrzygnięcia';
        return `<div class="oz-wojna"><b>⚔ z: ${nazwa(x)}</b> <span class="wyciszony">· ${W.tury}. tura wojny · front ${W.front === 'lad' ? 'lądowy' : 'morski'}</span>
          <div>Wynik: front ${zeZnakiem(W.postep, W.postep > 0 ? 'zielony' : W.postep < 0 ? 'czerwony' : '')}/100 <span class="wyciszony">(${kto})</span></div>
          <div>Zajęte terytoria: <b class="zielony">${W.zajete}</b> · stracone: <b class="czerwony">${W.stracone}</b></div>
          <div class="wyciszony">Postawa: ${esc(M.POSTAWY[W.postawa].nazwa.toLowerCase())}${W.okopy ? ` (okopy ${W.okopy})` : ''} · wróg: ${esc(M.POSTAWY[W.postawaWroga].nazwa.toLowerCase())}${W.okopyWroga ? ` (okopy ${W.okopyWroga})` : ''}</div>
          ${W.sporne ? `<div class="wyciszony">Walki o: ${esc(M.nazwaT(stan, W.sporne))} – okupowane w ${Math.round(Math.abs(W.postep))}%</div>` : ''}
          ${n === ja || x === ja ? `<div class="oz-przyciski"><button class="maly" data-mapa="wojna:${n === ja ? x : n}">⚔ Działania wojenne</button></div>` : ''}</div>`;
      });
      const znak = bilans > 10 ? Zn.wojnaWygrana : bilans < -10 ? Zn.wojnaPrzegrana : Zn.wojnaRemis;
      const skrot = M.wrogowie(stan, n).map(x => `${nazwa(x)} ${M.postep(stan, n, x) > 0 ? '+' : ''}${Math.round(M.postep(stan, n, x))}`).join(', ');
      znacznik(sc.terytoria[N.stolica].s, znak, 32, 'Wojna: ' + esc(N.nazwa), wiersze.join('') + `<div class="wyciszony">Przy +100 pada sporne terytorium (bez wspólnej granicy: pokonany kapituluje i zostaje państwem satelickim); okupacja rośnie razem z frontem i od razu zabiera część dochodów.</div>`,
        { podtytul: 'z: ' + skrot, przesun: [25, -24], z: 400 });
    }

    // ---- państwa satelickie: znacznik w kolorze patrona ----
    for (const z of stan.satelity || []) {
      const S = stan.narody[z.s], P = stan.narody[z.p];
      if (!S.zyje || !P.zyje || !stan.t[S.stolica]) continue;
      const RS = M.ZASADY.satelita;
      znacznik(sc.terytoria[S.stolica].s, [Zn.satelita[0], zywy(P.kolor)], 30, 'Państwo satelickie: ' + esc(S.nazwa), `<div>Patron: <b>${nazwa(z.p)}</b>${z.p === ja ? ' (ty)' : ''} · od ${stan.runda - z.od + 1} tur</div>
        <div>Oddaje patronowi ${Math.round(RS.trybut * 100)}% podatków, nie zawiera sojuszy i nie wypowiada wojen. Patron i satelita bronią się nawzajem.</div>
        <div class="wyciszony">Zależność kończy bunt (wojna z patronem), uwolnienie przez patrona albo jego upadek.</div>
        ${M.kontyngent(stan, z.s) ? `<div>🪖 Kontyngent w armii patrona: ${esc(M.opisKontyngentu(M.kontyngent(stan, z.s).dal))} – jeszcze ${Math.max(1, M.kontyngent(stan, z.s).do - stan.runda)} tur.</div>` : ''}
        ${z.p === ja ? `<div class="oz-przyciski">${M.kontyngent(stan, z.s) || !M.opisKontyngentu(M.mozliwyKontyngent(stan, z.s)) ? '' : `<button class="maly" data-mapa="kontyngent:${z.s}">🪖 Kontyngent</button>`}<button class="maly" data-mapa="uwolnij:${z.s}">🕊 Uwolnij</button><button class="maly" data-mapa="panstwo:${S.stolica}">Pokaż państwo</button></div>` : ''}`,
        { podtytul: 'patron: ' + nazwa(z.p), przesun: [-25, -24], z: 350 });
    }
    const mocarstwa = new Set((sc.grywalne || []).concat(Object.keys(stan.narody).filter(n => stan.narody[n].gracz === 'czlowiek')));

    // ---- szlaki morskie: linia + znacznik statku (albo blokady) ----
    const mojSzlak = M.szlakNarodu(stan, ja);
    for (const [id, S] of Object.entries(M.SZLAKI)) {
      const blok = M.blokadaSzlaku(stan, id), moj = id === mojSzlak;
      const uzyt = M.uzytkownicySzlaku(stan, id), wazni = uzyt.filter(n => mocarstwa.has(n));
      const transporty = uzyt.filter(n => n !== ja).reduce((a, n) => a + stan.narody[n].dostawy.length, 0);
      const znak = blok ? Zn.blokada : moj ? Zn.szlakMoj : Zn.szlak;
      const opis = `<div>Korzysta z niego <b>${uzyt.length}</b> ${uzyt.length === 1 ? 'państwo' : 'państw'}${wazni.length ? ', w tym: ' + wazni.map(n => (n === ja ? '<b>' + nazwa(n) + '</b>' : nazwa(n))).join(', ') : ''}.</div>
        ${moj ? '<div class="zloty">To twój szlak handlowy: tędy płyną twoje dostawy i handel z partnerami.</div>' : ''}
        ${blok ? `<div class="czerwony">🚫 Zablokowany przez: ${nazwa(blok.kto)} (jeszcze ${blok.do - stan.runda} tur). Surowce masowe +${Math.round((M.ZASADY.blokadaCena - 1) * 100)}%, dostawy o turę dłużej, dochód z umów handlowych o połowę mniejszy.</div>` : '<div>Stan: otwarty.</div>'}
        <div>Obce transporty w drodze: <b>${transporty}</b></div>
        <div class="oz-przyciski"><button class="maly" data-mapa="flota:${id}">🎖️ Operacje floty na szlaku</button></div>`;
      const tytul = esc(S.nazwa);
      for (const czesc of S.punkty) {
        // ciemna podkładka pod linią – żeby szlak był widoczny także na jasnym podkładzie fizycznym
        L.polyline(czesc, { color: '#0b1830', weight: (blok ? 2.6 : moj ? 2.2 : 1.6) + 2.4, opacity: krycie() < 0.9 ? 0.55 : 0.25, lineCap: 'round', interactive: false, className: 'szlak-tlo' }).addTo(znaczniki);
        L.polyline(czesc, { className: 'szlak-morski' + (blok ? ' zablokowany' : moj ? ' moj' : ''), color: znak[1], weight: blok ? 2.6 : moj ? 2.2 : 1.6, opacity: blok || moj ? 1 : 0.85, dashArray: blok ? '9 7' : '2 7', lineCap: 'round', bubblingMouseEvents: false })
          .addTo(znaczniki).bindTooltip(`<b>${tytul}</b>${blok ? '<br><span class="czerwony">zablokowany</span>' : moj ? '<br>twój szlak handlowy' : ''}`, { className: 'podpowiedz', sticky: true, direction: 'top', offset: [0, -8] })
          .bindPopup(oknoOpisu(znak[0], znak[1], tytul, opis), { className: 'opis-znacznika', maxWidth: 300, minWidth: 190 });
      }
      // znacznik w połowie najdłuższej części szlaku
      const czesc = S.punkty.slice().sort((a, b) => b.length - a.length)[0];
      const dl = czesc.slice(1).map((q, i) => Math.hypot(q[0] - czesc[i][0], q[1] - czesc[i][1]));
      let polowa = dl.reduce((a, b) => a + b, 0) / 2, i = 0;
      while (i < dl.length - 1 && polowa > dl[i]) polowa -= dl[i++];
      const u = dl[i] ? polowa / dl[i] : 0, srodek = [czesc[i][0] + (czesc[i + 1][0] - czesc[i][0]) * u, czesc[i][1] + (czesc[i + 1][1] - czesc[i][1]) * u];
      znacznik(srodek, znak, blok ? 36 : moj ? 34 : 30, tytul, opis, { klasa: 'statek-szlaku', podtytul: blok ? '<span class="czerwony">zablokowany – ' + nazwa(blok.kto) + '</span>' : moj ? 'twój szlak handlowy' : 'szlak morski', z: blok ? 300 : 0 });
    }

    // ---- cieśniny i kanały ----
    for (const c of Object.keys(sc.ciesniny || {})) {
      const C = M.CIESNINY[c], kto = M.kontroler(stan, c);
      if (!C || !kto) continue;
      const blokady = stan.blokady.filter(b => b.c === c);
      const znak = [(C.kanal ? Zn.kanal : Zn.ciesnina)[0], blokady.length ? Zn.blokada[1] : Zn.ciesnina[1]];
      znacznik(C.s, znak, 28, esc(C.nazwa), `<div>Kontroluje: <b>${nazwa(kto)}</b>${kto === ja ? ' (ty)' : ''}</div>
        <div>Surowce płynące tędy: ${C.sur.map(x => esc(M.SUROWCE[x].nazwa.toLowerCase())).join(', ')}</div>
        ${blokady.length ? `<div class="czerwony">⛔ Zamknięta dla: ${blokady.map(b => nazwa(b.cel)).join(', ')}</div>` : '<div>Stan: otwarta dla wszystkich.</div>'}
        <div class="oz-przyciski"><button class="maly" data-mapa="ciesniny:${c}">⚓ Cieśniny i blokady</button></div>`,
        { podtytul: blokady.length ? '<span class="czerwony">zamknięta dla ' + blokady.length + '</span>' : C.kanal ? 'kanał' : 'cieśnina', z: 100 });
    }

    // ---- stolice: własna, wrogów, sojuszników i pozostałych mocarstw ----
    const stolica = (n, znak, px, dopisek) => {
      const N = stan.narody[n];
      if (!N.zyje || !stan.t[N.stolica]) return;
      const rel = n === ja ? null : M.relacja(stan, ja, n);
      znacznik(sc.terytoria[N.stolica].s, znak, px, 'Stolica: ' + esc(N.nazwa), `<div>${dopisek}</div>
        <div>Potęga: ⭐ <b>${M.potega(stan, n)}</b> · PKB ${M.liczba(M.podatki(stan, n).podstawa, 1)} mld $</div>
        ${rel === null ? '' : `<div>Relacje z tobą: <b class="${rel > 20 ? 'zielony' : rel < -20 ? 'czerwony' : ''}">${rel > 0 ? '+' : ''}${rel}</b></div>`}
        <div>Szlak handlowy: ${esc(M.SZLAKI[M.szlakNarodu(stan, n)].nazwa)}</div>
        ${n === ja ? '' : `<div class="oz-przyciski"><button class="maly" data-mapa="panstwo:${N.stolica}">Pokaż państwo</button></div>`}`,
        { podtytul: dopisek, z: n === ja ? 500 : 200 });
    };
    const pokazane = new Set([ja]);
    stolica(ja, Zn.stolica, 36, 'twoje państwo');
    for (const w of M.wrogowie(stan, ja)) { pokazane.add(w); stolica(w, Zn.stolicaWroga, 30, '<span class="czerwony">⚔ wróg – trwa wojna</span>'); }
    for (const n of Object.keys(stan.narody)) {
      if (pokazane.has(n)) continue;
      if (M.wSojuszu(stan, ja, n)) stolica(n, Zn.stolicaSojusznika, 26, '<span class="zielony">sojusznik</span>');
      else if (mocarstwa.has(n) || n === wybrany) stolica(n, Zn.stolicaInna, 22, mocarstwa.has(n) ? 'mocarstwo' : 'państwo');
    }
    // blokada portów (operacja floty przeciw jednemu państwu): znak blokady przy stolicy celu
    for (const b of stan.blokadyMorskie || []) {
      const C = stan.narody[b.cel];
      if (!C.zyje || !stan.narody[b.kto].zyje) continue;
      const s0 = sc.terytoria[C.stolica].s;
      znacznik([s0[0] - 1.6, s0[1] + 2.2], Zn.blokada, 30, 'Blokada portów: ' + esc(C.nazwa), `<div>Blokuje: <b>${nazwa(b.kto)}</b> (jeszcze ${b.do - stan.runda} tur).</div>
        <div>Surowce masowe droższe o ${Math.round((M.ZASADY.blokadaCena - 1) * 100)}% – dopłaty trafiają do blokującego.</div>`, { podtytul: 'blokuje: ' + nazwa(b.kto), z: 300 });
    }

    // ---- budynki postawione na mapie: własne i klikniętego państwa ----
    const budynki = n => {
      const N = stan.narody[n];
      (N.obiekty || []).forEach((o, i) => {
        const B = M.BUDYNKI[o.typ], poz = o.poz || 1, maks = M.maxPoziomBudynku(), efekt = M.efektBudynku(o.typ, poz);
        const wyd = o.s ? Math.round((o.typ === 'szyb' ? M.wydobycieSzybu(o.s) : M.SUROWCE[o.s].wydobycie) * M.poziomyBudynku()[poz] * M.mnoznikZloza(stan, n, o.s) * 100) / 100 : 0;
        const k = n === ja ? M.kosztRozbudowy(stan, n, i) : null;
        const cena = k ? M.kasa(k.pieniadze) + Object.entries(k.sur).map(([x, q]) => ', ' + esc(M.SUROWCE[x].nazwa.toLowerCase()) + ' ' + M.ilosc(x, q)).join('') : '';
        // rozbudowany budynek ma trochę większy znacznik
        znacznik(o.p, M.znakBudynku(o), (B.maly ? 24 : 32) + 3 * (poz - 1), esc(B.nazwa) + (o.s ? ' – ' + esc(M.SUROWCE[o.s].nazwa.toLowerCase()) : ''),
          `<div>Właściciel: <b>${esc(N.nazwa)}</b>${n === ja ? ' (ty)' : ''} · poziom <b>${poz}</b> z ${maks}</div>
           <div>${o.s ? 'Wydobycie: <b>' + M.ilosc(o.s, wyd) + '</b> na turę.' : esc(efekt.charAt(0).toUpperCase() + efekt.slice(1)) + '.'}</div>
           <div class="wyciszony">${esc(M.nazwaT(stan, o.t))}</div>
           ${k ? `<div class="oz-przyciski"><button class="maly" data-mapa="rozbuduj:${i}" ${o.rozb === stan.runda ? 'disabled' : ''}>⬆ Rozbuduj do poziomu ${k.poziom}</button></div><div class="wyciszony">Koszt: ${cena}. Da: ${esc(M.efektBudynku(o.typ, k.poziom))}.</div>` : n === ja ? '<div class="wyciszony">Najwyższy poziom.</div>' : ''}`,
          { podtytul: esc(N.nazwa) + ' · poz. ' + poz, z: 50, klasa: 'budynek' });
      });
    };
    budynki(ja);
    if (wybrany && wybrany !== ja && stan.narody[wybrany].zyje) budynki(wybrany);
    // ---- firmy zagraniczne: twoje za granicą, cudze u ciebie i wszystkie w klikniętym państwie ----
    const RI = M.ZASADY.inwestycje;
    for (const f of stan.inwestycje || []) {
      if (![f.od, f.w].includes(ja) && ![f.od, f.w].includes(wybrany)) continue;
      if (!stan.narody[f.od].zyje || !stan.narody[f.w].zyje) continue;
      znacznik(f.p, Zn.inwestycja, 32, 'Firma zagraniczna' + (f.za > 0 ? ' (w budowie)' : ''),
        `<div>Inwestor: <b>${nazwa(f.od)}</b>${f.od === ja ? ' (ty)' : ''}</div><div>Gospodarz: <b>${nazwa(f.w)}</b>${f.w === ja ? ' (ty)' : ''}</div>
         <div>${f.za > 0 ? `Ruszy za ${f.za} tur.` : 'Działa.'} Inwestor: +${RI.pkb} mld $ PKB, gospodarz: +${RI.pkbGospodarza} mld $ PKB.</div>
         <div class="wyciszony">Gospodarz przejmie firmę, gdy wybuchnie między nimi wojna albo relacje spadną do ${RI.nacjonalizacja}.</div>`,
        { podtytul: nazwa(f.od) + ' → ' + nazwa(f.w), klasa: 'budynek' + (f.za > 0 ? ' w-budowie' : ''), z: 60 });
    }
    podpiszPanstwa();
  };

  global.GraMapa = GM;
})(window);
