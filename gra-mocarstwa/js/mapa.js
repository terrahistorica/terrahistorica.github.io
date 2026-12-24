// ============================================================================
//  MOCARSTWA – rysowanie mapy (Leaflet)
//  Kolory państw, zaznaczenia, okupacja frontowa, fortyfikacje, miasta i koleje, szlaki morskie i znaczniki.
//  (Strzałek frontów już nie ma – wojny pokazuje panel po prawej stronie, rysuje go interfejs.)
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
  let mapa, warstwa, znaczniki, warstwyT = {}, scenId = null, plikMapy = null;
  GM.naKlik = () => {};
  GM.naPrzycisk = () => {};   // przyciski w opisach znaczników (np. „Operacje floty”) – obsługuje interfejs
  const esc = t => String(t).replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));

  const ludn = tys => (tys < 1000 ? `${M.liczba(tys, 0)} tys.` : `${M.liczba(tys / 1000, 2)} mln`);
  // ---- Symbole znaczników (ten sam katalog i ten sam sposób rysowania co na mapie historycznej) ----
  const katalog = () => (global.MojaMapaSymbole || { symbole: {} }).symbole;
  function svgSymbolu(klucz, kolor, px) {
    const rysunek = (katalog()[klucz] || {}).rysunek || '<circle cx="12" cy="12" r="7"/>';   // nieznany klucz = kółko
    return `<svg class="sz" viewBox="0 0 24 24" width="${px}" height="${px}"${kolor ? ` style="color:${esc(kolor)}"` : ''} aria-hidden="true">` +
      `<g class="sz-obrys">${rysunek}</g><g class="sz-rys">${rysunek}</g></svg>`;
  }
  GM.symbol = svgSymbolu;
  // symbol z Z.ZNAKI wstawiony w tekst okna: GM.znak('sprzet', 'f22'), GM.znak('baza')
  GM.symbol = (s, k, px = 18) => svgSymbolu(s, k, px).replace('class="sz"', 'class="sz w-tekscie"');
  GM.znak = (grupa, id, px = 18) => { const z = id === undefined ? M.ZNAKI[grupa] : M.ZNAKI[grupa][id]; return svgSymbolu(z[0], z[1], px).replace('class="sz"', 'class="sz w-tekscie"'); };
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
  // miejsca obok punktu (stolicy), które na pewno leżą w granicach terytorium t i nie zasłaniają miast; malutkie państwo = pusta lista
  const zapasMiejsc = {};
  function miejscaObok(t, [sz, dl], miasta) {
    const klucz = scenId + '|' + t + '|' + sz + '|' + dl; if (zapasMiejsc[klucz]) return zapasMiejsc[klucz];
    const g = warstwyT[t] && warstwyT[t].feature.geometry; if (!g) return [];
    const wiel = g.type === 'Polygon' ? [g.coordinates] : g.coordinates, c = Math.cos(sz * Math.PI / 180) || 1;
    const wPier = (pier, x, y) => { let w = false; for (let i = 0, j = pier.length - 1; i < pier.length; j = i++) { const [xi, yi] = pier[i], [xj, yj] = pier[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) w = !w; } return w; };
    const wT = (y, x) => wiel.some(w => wPier(w[0], x, y) && !w.slice(1).some(d => wPier(d, x, y)));
    const l = [];
    for (const r of [1.7, 1.1]) for (const k of [30, 0, -35, -90, -145, 180, 90]) {   // kierunki od wschodu; północny zachód zostaje dla ambasad
      const a = k * Math.PI / 180, y = sz + r * Math.sin(a), x = dl + r * Math.cos(a) / c;
      if (wT(y, x) && wT(y + 0.3 * Math.sin(a), x + 0.3 * Math.cos(a) / c) && !miasta.some(m => Math.hypot(m[0] - y, (m[1] - x) * c) < 0.7) && !l.some(m => Math.hypot(m[0] - y, (m[1] - x) * c) < 0.9)) l.push([y, x]);
    }
    return (zapasMiejsc[klucz] = l);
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
  // i satelitów, fortyfikacje) oraz szlaki morskie. Granice i okupacja zostają. Wybór zapamiętuje przeglądarka.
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
  GM.mapaL = () => mapa;   // dla js/mapa-ruch.js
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

  // podgląd koła śledztwa: idzie za kursorem, dopóki gracz wybiera miejsce (r = promień w stopniach; bez r = koniec)
  let koloPodgladu = null, ruchKola = null;
  GM.podgladKola = function (r) {
    if (koloPodgladu) { koloPodgladu.remove(); koloPodgladu = null; }
    if (ruchKola) { mapa.off('mousemove', ruchKola); ruchKola = null; }
    if (!r || !mapa) return;
    koloPodgladu = L.circle(mapa.getCenter(), { radius: r * 111195, color: '#5eead4', weight: 2, dashArray: '6 5', fillColor: '#5eead4', fillOpacity: 0.1, interactive: false, className: 'kolo-sledztwa' }).addTo(mapa);
    ruchKola = e => koloPodgladu.setLatLng(e.latlng);
    mapa.on('mousemove', ruchKola);
  };

  GM.start = function () {
    mapa = L.map('map', {
      zoomControl: true, minZoom: 2, maxZoom: 7, worldCopyJump: false, zoomSnap: 0.25,
      renderer: L.svg({ padding: 1 }),   // rysuje też to, co tuż poza ekranem – przy przesuwaniu mapy nie widać pustych miejsc
      maxBounds: [[-84, -220], [85, 220]], maxBoundsViscosity: 0.8
    }).setView([30, 15], 2.5);
    if (window.ANTARKTYDA) L.polygon(window.ANTARKTYDA.map(w => [w]), { className: 'antarktyda', color: '#8fb3cc', weight: 0.8, fillColor: '#dce8f2', fillOpacity: 0.5, interactive: false }).addTo(mapa);   // ląd bez państw, tylko do ekspansji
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
    const skala = () => { const k = mapa.getContainer().classList; k.toggle('oddalona', mapa.getZoom() < 3.75); k.toggle('blisko', mapa.getZoom() >= 5); };
    mapa.on('zoomend', skala); skala();
  };

  // Wczytuje granice scenariusza (raz na scenariusz)
  const STYL_KRAJU = () => ({ weight: 0.8, color: GRANICA, fillOpacity: krycie(), fillColor: '#333' });
  GM.wczytaj = async function (scen) {
    if (scenId === scen.id) return;
    if (plikMapy === scen.mapa) { scenId = scen.id; widok = null; podpisy.clearLayers(); dodatki(scen); return; }   // te same granice (np. kontynent z tego samego roku)
    const odp = await fetch(scen.mapa);
    if (!odp.ok) throw new Error('Nie udało się wczytać mapy: ' + scen.mapa);
    const geo = await odp.json();
    if (warstwa) mapa.removeLayer(warstwa);
    widok = null; podpisy.clearLayers();
    warstwyT = {};
    warstwa = L.geoJSON(geo, {
      style: STYL_KRAJU(),
      onEachFeature: (f, lyr) => {
        warstwyT[f.id] = lyr;
        lyr.on('click', e => { L.DomEvent.stopPropagation(e); GM.naKlik(pozaGra(f.id) ? null : f.id, e.latlng); });
        lyr.bindTooltip(() => (pozaGra(f.id) ? '<span class="wyciszony">Poza grą: rynek światowy</span>' : GM.opisTooltip ? GM.opisTooltip(f.id) : f.id), { sticky: true, className: 'podpowiedz', direction: 'top', offset: [0, -8] });
      }
    }).addTo(mapa);
    scenId = scen.id; plikMapy = scen.mapa; dodatki(scen);
  };
  // nowe państwa kampanii rysowane na granicach zwykłej mapy (scenariusze/kampanie.js: dodatki)
  let nowe = [];
  function dodatki(scen) {
    for (const [id, l] of nowe) { warstwa.removeLayer(l); delete warstwyT[id]; } nowe = [];
    for (const x of scen.dodatki || []) { warstwa.addData({ type: 'Feature', id: x.id, properties: {}, geometry: { type: 'MultiPolygon', coordinates: x.g } }); nowe.push([x.id, warstwyT[x.id]]); if (warstwyT[x.id]) warstwyT[x.id].bringToFront(); }
  }
  // terytorium poza grą: w trybie kontynentu reszta świata jest szara
  const pozaGra = id => !!widok && !widok.stan.t[id];

  // Legenda: jakie symbole są na mapie (zwijana, lewy dolny róg)
  function legenda() {
    const L0 = L.control({ position: 'bottomleft' });
    L0.onAdd = () => {
      const d = L.DomUtil.create('div', 'legenda');
      const Zn = M.ZNAKI, w = ([s, k], opis) => `<div>${svgSymbolu(s, k, 24)}<span>${opis}</span></div>`;
      d.innerHTML = `<button class="maly" type="button" data-co="legenda" title="Legenda" aria-label="Legenda" aria-expanded="false">${ikona("mapa")} Legenda</button><button class="maly" type="button" data-co="podklad" title="Zmień podkład mapy: fizyczna szczegółowa → fizyczna → bez podkładu"></button><button class="maly" type="button" data-co="obiekty"></button><button class="maly" type="button" data-co="wplywy" aria-pressed="false" title="Mapa wpływów: mniejsze kraje w barwach mocarstwa, które prowadzi; sporne w paski">${ikona('wplywy')}<span>Wpływy</span></button><button class="maly" type="button" data-co="ekspansja" aria-pressed="false" title="Wyspy, akweny i sektory ekspansji">${ikona('ekspansja')}<span>Ekspansja</span></button><div class="legenda-lista" hidden>
        ${w(Zn.stolica, 'twoja stolica')}${w(Zn.stolicaSojusznika, 'stolica sojusznika')}${w(Zn.stolicaWroga, 'stolica wroga')}${w(Zn.stolicaInna, 'stolica mocarstwa')}
        ${Object.entries(Zn.budynki).map(([b, z]) => w(z, M.BUDYNKI[b].nazwa)).join('')}
        ${Object.entries(Zn.surowce).map(([x, z]) => w(z, 'kopalnia: ' + M.SUROWCE[x].nazwa.toLowerCase())).join('')}
        ${w(Zn.inwestycja, 'firma zagraniczna')}${w(Zn.baza, 'baza wojskowa za granicą (złota – twoja, czerwona – wroga, szara – innego państwa)')}${w(Zn.ciesnina, 'cieśnina')}${w(Zn.kanal, 'kanał')}
        ${w(Zn.szlak, 'szlak morski')}${w(Zn.szlakMoj, 'twój szlak handlowy')}${w(Zn.blokada, 'blokada morska')}
        ${w(Zn.wojnaWygrana, 'wojna: państwo wygrywa')}${w(Zn.wojnaRemis, 'wojna: wyrównana')}${w(Zn.wojnaPrzegrana, 'wojna: państwo przegrywa')}
        ${w(Zn.satelita, 'państwo satelickie (kolor patrona)')}
        ${w([Zn.miasto, '#f3cc87'], 'miasto (większy symbol = wyższy poziom; złote – twoje, czerwone – wroga, zielone – sojusznika)')}${w([Zn.miastoStolica, '#e8ecff'], 'stolica (miasto z koroną)')}${w(Zn.ambasada, 'twoja ambasada za granicą')}${w([Zn.ambasada[0], KOLOR_CUDZEJ_PLACOWKI], 'cudza ambasada u ciebie')}
        <div><span class="probka-kolei"></span><span>linia kolejowa</span></div>
        ${Object.entries(Zn.umocnienia).map(([r, s]) => w([s, '#f5c542'], 'fortyfikacja: ' + M.UMOCNIENIA[r].nazwa.toLowerCase())).join('')}
        <div><span class="probka-okupacji"></span><span>okupacja: zajęte terytorium albo jego część za linią frontu</span></div>
        <div class="wyciszony">Mniejszy symbol = mały budynek. Fortyfikacje: złote – twoje, czerwone – wroga. Budynek z czerwoną obwódką = zajęty na okupowanej ziemi. Przerywana granica w kolorze patrona = państwo satelickie. Kliknij znacznik, aby zobaczyć opis.</div></div>`;
      d.querySelector('[data-co="legenda"]').onclick = () => { const l = d.querySelector('.legenda-lista'); l.hidden = !l.hidden; d.querySelector('[data-co=legenda]').setAttribute('aria-expanded', !l.hidden); };
      const bp = d.querySelector('[data-co="podklad"]'), napis = () => {
        bp.title = 'Zmień podkład · ' + PODKLADY[podklad].opis;
        bp.innerHTML = ikona('warstwy') + '<span>' + PODKLADY[podklad].nazwa + '</span>';
        bp.setAttribute('aria-label', 'Zmień podkład. Teraz ' + PODKLADY[podklad].nazwa);
      };
      bp.onclick = () => { const lista = Object.keys(PODKLADY); ustawPodklad(lista[(lista.indexOf(podklad) + 1) % lista.length], true); napis(); };
      napis();
      const bw = d.querySelector('[data-co="wplywy"]');
      bw.onclick = () => { trybWplywow = !trybWplywow; if (trybWplywow && trybEkspansji) GM.trybEkspansji(false); bw.setAttribute('aria-pressed', String(trybWplywow)); bw.classList.toggle('glowny', trybWplywow); mapa.getContainer().classList.toggle('tryb-wplywow', trybWplywow); poZmianiePodkladu(); };
      const be = d.querySelector('[data-co="ekspansja"]');
      GM.trybEkspansji = wl => { if (wl === undefined) return trybEkspansji; if (wl === trybEkspansji) return wl; trybEkspansji = wl; if (wl && trybWplywow) bw.click(); be.setAttribute('aria-pressed', String(wl)); be.classList.toggle('glowny', wl); mapa.getContainer().classList.toggle('tryb-ekspansji', wl); poZmianiePodkladu(); return wl; };
      be.onclick = () => GM.trybEkspansji(!trybEkspansji);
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

  GM.swiat = sc => { const K = M.KONTYNENTY && M.KONTYNENTY[(sc || (widok && widok.sc) || {}).kontynent]; if (K) mapa.fitBounds(K.widok, { animate: false }); else mapa.setView([30, 15], 2.5, { animate: false }); };
  GM.pokaz = (srodek, zoom) => mapa.flyTo(srodek, zoom || Math.max(mapa.getZoom(), 4), {
    duration: 0.6, animate: !matchMedia('(prefers-reduced-motion: reduce)').matches
  });

  // ---- Okupacja ----
  // Wzór kresek (jak obszary okupowane na mapach sztabowych) – jeden dla całej mapy, wstawiany do rysunku SVG
  // Mapa wpływów: mniejsze kraje w barwach mocarstwa, które prowadzi (im więcej wpływów, tym mocniejszy kolor), sporne w paski dwóch barw
  let trybWplywow = false, trybEkspansji = false;
  function wzorPaskow(a, b) {
    const svg = mapa.getPanes().overlayPane.querySelector('svg'), id = 'wp-' + (a + b).replace(/[^0-9a-z]/gi, '');
    if (!svg) return a;
    if (!svg.querySelector('#' + id)) svg.insertAdjacentHTML('afterbegin', `<defs><pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="12" fill="${a}"/><rect x="6" width="6" height="12" fill="${b}"/></pattern></defs>`);
    return `url(#${id})`;
  }
  function stylWplywow(stan, n, styl) {
    if (!M.malyKraj(stan, n)) { styl.fillOpacity = 0.95; return; }
    const [a, b] = M.wplywyKraju(stan, n);
    if (!a) { styl.fillColor = '#8fa3b3'; styl.fillOpacity = 0.35; return; }
    const kol = x => zywy(stan.narody[x.n].kolor);
    if (M.sporny(stan, n)) { styl.fillColor = wzorPaskow(kol(a), kol(b)); styl.fillOpacity = 0.85; } else { styl.fillColor = kol(a); styl.fillOpacity = 0.25 + 0.6 * Math.min(1, a.ile / 75); }
  }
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

  // ---- Fortyfikacje: własne (złote), wrogów (czerwone), pozostałe (jasne); mniejsze i przygaszone w budowie ----
  function rysujUmocnienia(stan, ja) {
    for (const o of stan.umocnienia || []) {
      const U = M.UMOCNIENIA[o.typ], K = stan.narody[o.kto];
      if (!U || !K || !K.zyje) continue;
      const kolor = o.kto === ja ? '#f5c542' : ja && M.wWojnie(stan, ja, o.kto) ? '#f87171' : '#e8ecff';
      // na którym froncie fortyfikacja teraz działa (linia frontu w jej zasięgu)
      const fronty = M.wrogowie(stan, o.kto).filter(x => M.umocnieniaNaFroncie(stan, o.kto, x).some(u => u.id === o.id));
      const wBud = o.za > 0;
      // kształt (wersja 18): linia od p do p2 albo koło o promieniu r; znak stoi w środku kształtu
      const styl = { color: kolor, weight: o.p2 ? 4 : 2, opacity: wBud ? 0.45 : 0.9, dashArray: wBud ? '6 6' : o.typ === 'miny' ? '2 6' : o.typ === 'zapory' ? '10 4' : null, interactive: false, className: 'umocnienie-ksztalt' };
      if (o.p2) { L.polyline([o.p, o.p2], Object.assign({}, styl, { color: '#0b1020', weight: 7, opacity: wBud ? 0.25 : 0.6, dashArray: null })).addTo(znaczniki); L.polyline([o.p, o.p2], styl).addTo(znaczniki); }
      else if (o.r) L.circle(o.p, Object.assign({}, styl, { radius: o.r * 111195, fillColor: kolor, fillOpacity: wBud ? 0.05 : 0.12 })).addTo(znaczniki);
      const srodek = o.p2 ? [(o.p[0] + o.p2[0]) / 2, (o.p[1] + o.p2[1]) / 2] : o.p;
      znacznik(srodek, [M.ZNAKI.umocnienia[o.typ] || 'bunkier', kolor], wBud ? 18 : 22, esc(U.nazwa) + (wBud ? ' (w budowie)' : ''),
        `<div>Właściciel: <b>${esc(K.nazwa)}</b>${o.kto === ja ? ' (ty)' : ''}</div>
         <div>${esc(U.opis.charAt(0).toUpperCase() + U.opis.slice(1))}.</div>
         <div>${wBud ? `Gotowe za ${o.za} ${o.za === 1 ? 'turę' : 'tury'}.` : fronty.length ? `<span class="zielony">Działa na froncie: ${fronty.map(x => esc(stan.narody[x].nazwa)).join(', ')}</span>` : '<span class="wyciszony">Czeka – zadziała, gdy linia frontu podejdzie blisko.</span>'}</div>
         <div class="wyciszony">${esc(M.nazwaT(stan, o.t))} · ${o.p2 ? `linia ok. ${M.liczba(Math.hypot(o.p2[0] - o.p[0], o.p2[1] - o.p[1]), 1)}° · ` : o.r ? `koło o promieniu ${M.liczba(o.r, 1)}° · ` : ''}działa, gdy front dojdzie do któregokolwiek punktu; przepada, gdy front przejdzie przez cały kształt; ostrzał artyleryjski może je zburzyć</div>`,
        { podtytul: esc(K.nazwa) + (wBud ? ' · w budowie' : ''), klasa: 'umocnienie' + (wBud ? ' w-budowie' : ''), z: 40 });
    }
  }

  // ---- Ukryte dane (wersja 18): potęga i PKB cudzego państwa tylko z raportów zwiadu ----
  function potegaIPkb(stan, ja, n) {
    if (!ja || M.widziWszystko(stan, ja, n)) return `Potęga: ⭐ <b>${M.potega(stan, n)}</b> · PKB ${M.liczba(M.podatki(stan, n).podstawa, 1)} mld $`;
    const Rp = M.raportPotegi(stan, ja, n), Rg = M.raport(stan, ja, n, 'gospodarka');
    return `Potęga: ⭐ ${Rp ? `<b>≈${Math.round(Rp.d.potega)}</b>` : '<span class="wyciszony">?</span>'} · PKB ${Rg ? `≈${M.liczba(Rg.d.pkb, 1)} mld $` : '<span class="wyciszony">?</span>'}${Rp || Rg ? ` <span class="wyciszony">(zwiad z tury ${Math.max(Rp ? Rp.r : 0, Rg ? Rg.r : 0)})</span>` : ' <span class="wyciszony">(bez zwiadu)</span>'}`;
  }

  // ---- Miasta (wersja 18): kropka według poziomu (1–7), nazwa przy miastach ważnych dla gracza, obszar miasta, linie kolejowe ----
  // kolory: twoje – złote, wroga – czerwone, sojusznika – zielone, pozostałe – jasne; okrążone pulsują, zdobyte mają czerwoną obwódkę
  const KOLOR_CUDZEJ_PLACOWKI = '#ff9f43';   // cudze ambasady i konsulaty u ciebie (twoje są turkusowe)
  const KOLOR_MIASTA = { moje: '#f3cc87', wrog: '#ff958c', sojusz: '#77deb1', inne: '#e8ecff' };
  function opisMiasta(stan, m, ja) {
    const nazwa = n => esc(stan.narody[n].nazwa), R = M.ZASADY.miasta, z = M.zatrudnienie(stan, m);
    const szturm = ja && m.okr && m.okr.zw === ja && M.wWojnie(stan, ja, m.kto);
    const jawne = !ja || M.widziWszystko(stan, ja, m.kto), lud = ja ? M.ludnoscDla(stan, ja, m) : m.lud;
    return `<div>${m.wl ? 'Trzyma' : 'Właściciel'}: <b>${nazwa(m.kto)}</b>${m.kto === ja ? ' (ty)' : ''}${m.stol && !m.wl ? ' · stolica' : ''}</div>
      ${m.wl ? `<div class="czerwony">Zdobyte – prawowity właściciel: ${nazwa(m.wl)}. Wróci do niego, gdy front się cofnie albo nastanie pokój bez zdobycia terytorium.</div>` : ''}
      <div>Poziom <b>${m.poz}</b> z ${R.lud.length - 1} · ludność <b>${jawne ? '' : '≈'}${ludn(lud)}</b> <span class="wyciszony">(najwyżej ${ludn(M.maxLudnosc(m))})</span></div>
      ${m.za > 0 ? `<div class="zloty">W budowie – gotowe za ${m.za} ${m.za === 1 ? 'turę' : 'tury'}.</div>`
        : !jawne ? `<div class="wyciszony">Budynki i zatrudnienie – tylko ze zwiadu budynków.</div>`
        : `<div>Budynki w mieście: <b>${z.zajete}</b>/${z.miejsca} · pracuje ${M.liczba(z.pracuje, 0)} tys., wolnych rąk ${M.liczba(z.wolni, 0)} tys.${z.stoi ? ` · <span class="czerwony">${z.stoi} stoi bez ludzi</span>` : ''}</div>`}
      ${m.um ? `<div>Umocnienia: poziom ${m.um} (obrona przy szturmie +${Math.round(m.um * R.umocnienia.obrona * 100)}%)</div>` : ''}
      ${m.morze && m.kto === ja ? `<div class="wyciszony">Nad morzem – port od poziomu miasta ${M.BUDYNKI.port.minMiasto}.</div>` : ''}
      ${m.okr ? `<div class="czerwony">🔥 W okrążeniu – wojska: ${nazwa(m.okr.zw)} (od tury ${m.okr.od}).${m.okr.glod ? ` Głód: ${m.okr.glod} ${m.okr.glod === 1 ? 'tura' : 'tury'}, obrona −${Math.round((1 - Math.pow(1 - R.oblezenie.oslabienie, m.okr.glod)) * 100)}%.` : ' Broni się z własnych zapasów.'}</div>` : ''}
      <div class="wyciszony">${esc(M.nazwaT(stan, m.t))}</div>
      ${m.za > 0 ? '' : `<div class="oz-przyciski"><button class="maly" data-mapa="miasto:${m.id}">🏙️ Widok miasta</button>${m.kto === ja && !m.wl ? `<button class="maly" data-mapa="sledztwoM:${m.id}" ${(stan.narody[ja].sled || 0) >= M.limitSledztw(stan, ja) || stan.narody[ja].skarb < M.kosztSledztwa(stan, ja) ? 'disabled' : ''}>🔍 Sprawdź korupcję · ${M.kasa(M.kosztSledztwa(stan, ja))}</button>` : ''}${szturm ? `<button class="maly wojna" data-mapa="szturm:${m.id}">🏰 Szturm · szansa ${Math.round(M.szansaSzturmu(stan, ja, m) * 100)}%</button>` : ''}</div>`}`;
  }
  function rysujMiasta(stan, ja, wybrany) {
    // stolice z własnym znacznikiem (twoja, wrogów, sojuszników, mocarstw, wybranego państwa) – tu tylko podpis, symbol rysuje znacznik stolicy
    const sc = M.scen(stan), mocarstwa = new Set((sc.grywalne || []).concat(Object.keys(stan.narody).filter(n => stan.narody[n].gracz === 'czlowiek')));
    const maZnakStolicy = m => !!ja && m.stol && !m.wl && m.r === m.kto && (m.kto === ja || M.wWojnie(stan, ja, m.kto) || M.wSojuszu(stan, ja, m.kto) || mocarstwa.has(m.kto) || m.kto === wybrany);
    // linie kolejowe: twoje i klikniętego państwa (ciemna podkładka + przerywana linia jak tory na mapie)
    for (const n of new Set([ja, wybrany].filter(Boolean))) {
      const N = stan.narody[n];
      if (!N || !N.zyje || !(N.kolej > 0)) continue;
      const gr = 2.2 + 0.8 * Math.min(5, N.kolej);   // im lepsza kolej, tym grubsza linia
      for (const [a, b] of M.linieKolei(stan, n)) {
        L.polyline([a, b], { color: '#0b1020', weight: gr + 3.4, opacity: 0.75, interactive: false, className: 'kolej-tlo' }).addTo(znaczniki);
        L.polyline([a, b], { color: n === ja ? KOLOR_MIASTA.moje : KOLOR_MIASTA.inne, weight: gr, dashArray: '8 5', lineCap: 'butt', opacity: 0.95, interactive: false, className: 'kolej' }).addTo(znaczniki);
      }
    }
    for (const m of stan.miasta || []) {
      const K = stan.narody[m.kto];
      if (!K || !K.zyje) continue;
      const rel = m.kto === ja ? 'moje' : ja && M.wWojnie(stan, ja, m.kto) ? 'wrog' : ja && M.wSojuszu(stan, ja, m.kto) ? 'sojusz' : 'inne';
      const wazne = rel !== 'inne' || m.kto === wybrany || m.wl === ja, kolor = KOLOR_MIASTA[rel], stol = m.stol && !m.wl, podZnakiem = maZnakStolicy(m);
      const d = Math.round((wazne ? 20 + 2.6 * m.poz : 13 + 1.4 * m.poz) + (stol ? 5 : 0));   // symbol miasta: większy przy wyższym poziomie
      if (wazne && !(m.za > 0)) L.circle(m.p, { radius: M.promienMiasta(m) * 111195, color: kolor, weight: 1, opacity: 0.7, fillColor: kolor, fillOpacity: 0.1, interactive: false, className: 'obszar-miasta' }).addTo(znaczniki);
      const klasy = ['miasto', rel, wazne ? 'wazne' : '', podZnakiem ? 'stolica' : '', m.okr ? 'okrazone' : '', m.wl ? 'zdobyte' : '', m.za > 0 ? 'w-budowie' : ''].filter(Boolean).join(' ');
      L.marker(m.p, {
        icon: L.divIcon({ className: klasy, iconSize: [d, d], html: `${podZnakiem ? '' : `<span class="sz-miasta">${svgSymbolu(stol ? M.ZNAKI.miastoStolica : M.ZNAKI.miasto, kolor, d)}</span>`}${m.skaz > stan.runda ? '<span class="skazone">☢️</span>' : ''}${wazne ? `<span class="nazwa">${esc(m.n)}</span>` : ''}` }),
        keyboard: false, bubblingMouseEvents: false, zIndexOffset: m.stol ? 30 : 20
      }).addTo(znaczniki)
        .bindTooltip(() => `<b>${esc(m.n)}</b> · ${esc(K.nazwa)}<br>poziom ${m.poz} · ${ja && !M.widziWszystko(stan, ja, m.kto) ? '≈' : ''}${ludn(ja ? M.ludnoscDla(stan, ja, m) : m.lud)} mieszkańców${m.okr ? '<br><span class="czerwony">w okrążeniu</span>' : ''}${m.skaz > stan.runda ? '<br><span class="czerwony">☢️ skażone</span>' : ''}${m.za > 0 ? '<br><span class="zloty">w budowie</span>' : ''}`, { className: 'podpowiedz', direction: 'top', offset: [0, -d / 2 - 2] })
        .bindPopup(() => `<div class="oz-naglowek">${svgSymbolu(stol ? M.ZNAKI.miastoStolica : M.ZNAKI.miasto, kolor, 22)}<b>${esc(m.n)}</b></div><div class="oz-tresc">${opisMiasta(stan, m, ja)}</div>`, { className: 'opis-znacznika', maxWidth: 300, minWidth: 200 });
    }
  }

  // opcje: { ja, wybrane (terytorium), podglad: Set(państw do podświetlenia), grywalne: Set(państw do wyboru przez gracza),
  //          kolo: { s: [lat, lng], r: zasięg dojazdu w stopniach, rm: promień miasta } – przy stawianiu budynku poza miastem }
  GM.odswiez = function (stan, opcje = {}) {
    if (!warstwa) return;
    poZmianiePodkladu = () => GM.odswiez(stan, opcje);   // po zmianie podkładu kolory państw dostają inne krycie
    const sc = M.scen(stan), ja = opcje.ja;
    const wybrany = opcje.wybrane ? stan.t[opcje.wybrane].w : null;
    const naWierzch = [];
    for (const [id, lyr] of Object.entries(warstwyT)) {
      const T = stan.t[id];
      if (!T) { lyr.setStyle({ fillColor: '#4b5262', fillOpacity: podklad === 'atlas' ? 0.85 : 0.6, weight: 0.4, color: GRANICA, dashArray: null }); lyr.getElement()?.classList.remove('moj-kraj'); continue; }
      const N = stan.narody[T.w];
      const K = krycie(), mocniej = Math.min(1, K + 0.22);
      const styl = { fillColor: zywy(N.kolor), fillOpacity: K, weight: 0.8, color: GRANICA, dashArray: null };
      if ((trybWplywow && ja) || opcje.film) stylWplywow(stan, T.w, styl);   // film z partii: zawsze barwy wpływów
      const pat = M.patron(stan, T.w);
      if (pat) { styl.weight = 2; styl.color = zywy(stan.narody[pat].kolor); styl.dashArray = '7 5'; naWierzch.push(lyr); }   // państwo satelickie: przerywana granica w kolorze patrona
      if (ja && T.w !== ja && M.wWojnie(stan, ja, T.w)) { styl.weight = 1.8; styl.color = '#f87171'; styl.dashArray = null; naWierzch.push(lyr); }
      else if (ja && T.w !== ja && M.wSojuszu(stan, ja, T.w) && !pat) { styl.weight = 1.2; styl.color = '#4ade80'; }
      if (ja && T.w === ja) { styl.weight = 2.6; styl.color = '#ffdb83'; styl.dashArray = pat ? '7 5' : null; naWierzch.push(lyr); }
      if (opcje.grywalne && !opcje.grywalne.has(T.w)) styl.fillOpacity = K * 0.35;   // wybór państwa: komputerowe państwa przygaszone
      if (opcje.podglad && opcje.podglad.has(T.w)) { styl.fillOpacity = mocniej; styl.weight = 2; styl.color = '#f5c542'; naWierzch.push(lyr); }
      if (wybrany === T.w) { if (!trybWplywow) styl.fillOpacity = mocniej; if (T.w !== ja) { styl.weight = 2; styl.color = '#ffffff'; naWierzch.push(lyr); } }
      if (opcje.wybrane === id) { styl.weight = 3; styl.color = '#ffffff'; }
      lyr.setStyle(styl);
      lyr.getElement()?.classList.toggle('moj-kraj', T.w === ja);
    }
    naWierzch.concat(nowe.map(x => x[1])).forEach(l => l.bringToFront());
    if (opcje.wybrane && warstwyT[opcje.wybrane]) warstwyT[opcje.wybrane].bringToFront();

    znaczniki.clearLayers();
    mapa.closePopup();
    // okupacja: zajęte terytoria i część spornego terytorium za linią frontu
    rysujOkupacje(stan, sc);
    widok = { stan, sc, ja };
    if (GM.scenaRuchu) GM.scenaRuchu(ja || opcje.film ? stan : null, ja, opcje.film);   // statki, pociągi, fronty (js/mapa-ruch.js)
    if (!ja) { podpiszPanstwa(); return; }
    const Zn = M.ZNAKI, nazwa = n => esc(stan.narody[n].nazwa);
    // budynek poza miastem: koło dojazdu (tu wolno postawić) i koło miasta (tu nie – miejsca w mieście są dla budynków miejskich)
    if (opcje.kolo) {
      L.circle(opcje.kolo.s, { radius: opcje.kolo.r * 111195, color: '#5eead4', weight: 2, dashArray: '6 5', fillColor: '#5eead4', fillOpacity: 0.07, interactive: false, className: 'kolo-stolicy' }).addTo(znaczniki);
      if (opcje.kolo.rm) L.circle(opcje.kolo.s, { radius: opcje.kolo.rm * 111195, color: '#f87171', weight: 1.5, fillColor: '#f87171', fillOpacity: 0.2, interactive: false, className: 'kolo-stolicy' }).addTo(znaczniki);
    }
    for (const p of opcje.brzeg || []) L.circleMarker(p, { radius: 7, color: '#ffffff', weight: 2, fillColor: '#38bdf8', fillOpacity: 0.95, interactive: false }).addTo(znaczniki);   // stocznia: miejsca nad morzem
    rysujUmocnienia(stan, ja);
    rysujMiasta(stan, ja, wybrany);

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
          <div class="wyciszony">Postawa: ${esc(M.POSTAWY[W.postawa].nazwa.toLowerCase())}${W.umocnienia ? ` (fortyfikacje +${Math.round(W.umocnienia * 100)}%)` : ''} · wróg: ${esc(M.POSTAWY[W.postawaWroga].nazwa.toLowerCase())}${W.umocnieniaWroga ? ` (fortyfikacje +${Math.round(W.umocnieniaWroga * 100)}%)` : ''}</div>
          <div class="wyciszony">Na koniec tury front ruszy ${!ja || [n, x].every(k => M.znaSileWojska(stan, ja, k)) ? `o około ${zeZnakiem(W.prognoza, W.prognoza > 0 ? 'zielony' : W.prognoza < 0 ? 'czerwony' : '')}` : W.prognoza > 0 ? `raczej na korzyść: ${nazwa(n)}` : W.prognoza < 0 ? `raczej na korzyść: ${nazwa(x)}` : 'raczej w miejscu'}</div>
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
        <div>Oddaje patronowi ${M.nakazy ? M.nakazy(stan, z.p, z.s).pod : Math.round(RS.trybut * 100)}% podatków, nie zawiera sojuszy i nie wypowiada wojen. Patron i satelita bronią się nawzajem.</div>
        <div class="wyciszony">Zależność kończy bunt (wojna z patronem), uwolnienie przez patrona albo jego upadek.</div>
        ${M.kontyngent(stan, z.s) ? `<div>🪖 Kontyngent w armii patrona: ${esc(M.opisKontyngentu(M.kontyngent(stan, z.s).dal, stan))} – jeszcze ${Math.max(1, M.kontyngent(stan, z.s).do - stan.runda)} tur.</div>` : ''}
        ${z.p === ja ? `<div class="oz-przyciski">${M.kontyngent(stan, z.s) || !M.opisKontyngentu(M.mozliwyKontyngent(stan, z.s), stan) ? '' : `<button class="maly" data-mapa="kontyngent:${z.s}">🪖 Kontyngent</button>`}<button class="maly glowny" data-mapa="satelita:${z.s}">⛓ Rozkazy</button><button class="maly" data-mapa="uwolnij:${z.s}">🕊 Uwolnij</button><button class="maly" data-mapa="panstwo:${S.stolica}">Pokaż państwo</button></div>` : ''}`,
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
      const mS = (stan.miasta || []).find(m => m.stol && m.kto === n && m.r === n);   // stolica stoi w mieście stołecznym (gdy wróg go nie zajął)
      znacznik(mS ? mS.p : sc.terytoria[N.stolica].s, znak, px, 'Stolica: ' + esc(N.nazwa), `<div>${dopisek}</div>
        <div>${potegaIPkb(stan, ja, n)}</div>
        ${rel === null ? '' : `<div>Relacje z tobą: <b class="${rel > 20 ? 'zielony' : rel < -20 ? 'czerwony' : ''}">${rel > 0 ? '+' : ''}${rel}</b></div>`}
        <div>Szlak handlowy: ${esc(M.SZLAKI[M.szlakNarodu(stan, n)].nazwa)}</div>
        ${mS ? `<div>Miasto stołeczne: <b>${esc(mS.n)}</b> · ${ludn(mS.lud)} mieszkańców</div>` : ''}
        <div class="oz-przyciski">${mS ? `<button class="maly" data-mapa="miasto:${mS.id}">🏙️ Widok miasta</button>` : ''}${n === ja ? '' : `<button class="maly" data-mapa="panstwo:${N.stolica}">Pokaż państwo</button>`}</div>`,
        { podtytul: dopisek, z: n === ja ? 500 : 200 });
    };
    const pokazane = new Set([ja]);
    stolica(ja, Zn.stolica, 46, 'twoje państwo');
    for (const w of M.wrogowie(stan, ja)) { pokazane.add(w); stolica(w, Zn.stolicaWroga, 40, '<span class="czerwony">⚔ wróg – trwa wojna</span>'); }
    for (const n of Object.keys(stan.narody)) {
      if (pokazane.has(n)) continue;
      if (M.wSojuszu(stan, ja, n)) stolica(n, Zn.stolicaSojusznika, 35, '<span class="zielony">sojusznik</span>');
      else if (mocarstwa.has(n) || n === wybrany) stolica(n, Zn.stolicaInna, 30, mocarstwa.has(n) ? 'mocarstwo' : 'państwo');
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
    const miastaId = new Set((stan.miasta || []).map(m => m.id));
    const budynki = (n, filtr) => {
      const N = stan.narody[n];
      const widac = !ja || n === ja ? null : new Set(M.widoczneBudynki(stan, ja, n).map(x => x.i));
      (N.obiekty || []).forEach((o, i) => {
        if (filtr && !filtr(o)) return;
        if (widac && !widac.has(i) && o.wl !== ja) return;
        // budynek w mieście nie ma własnego znacznika – pokazuje go kropka miasta i widok miasta (zostaje tylko znak wykrytej sprawy)
        if (o.m && !o.poza && miastaId.has(o.m)) {
          if (n === ja && (o.korW || o.siatkaW)) znacznik(o.p, o.korW ? Zn.korupcja : Zn.siatka, 16, o.korW ? 'Afera korupcyjna' : 'Obca siatka agentów', `<div>${esc(M.BUDYNKI[o.typ].nazwa)} w mieście ${esc((M.miasto(stan, o.m) || {}).n || '')}</div><div class="oz-przyciski"><button class="maly" data-mapa="miasto:${o.m}">🏙️ Widok miasta</button></div>`, { przesun: [10, -10], z: 60, podtytul: 'wykryte w śledztwie' });
          return;
        }
        const B = M.BUDYNKI[o.typ], poz = o.poz || 1, maks = M.maxPoziomBudynku(), efekt = M.efektBudynku(o.typ, poz);
        const wyd = o.s ? Math.round((o.typ === 'szyb' ? M.wydobycieSzybu(o.s) : M.SUROWCE[o.s].wydobycie) * M.poziomyBudynku()[poz] * M.mnoznikZloza(stan, n, o.s) * 100) / 100 : 0;
        // o.wl = budynek zajęty na okupowanej części terytorium: pracuje dla okupanta, wróci do o.wl, gdy front się cofnie
        const k = n === ja && !o.wl ? M.kosztRozbudowy(stan, n, i) : null;
        // wykryte w śledztwie: afera korupcyjna i obca siatka (tylko we własnych budynkach)
        const sprawy = n === ja ? [o.korW ? `<div class="czerwony">${svgSymbolu(Zn.korupcja[0], Zn.korupcja[1], 15)} Afera korupcyjna – budynek pracuje, ale zabiera podatki.</div><div class="oz-przyciski"><button class="maly" data-mapa="kadra:${i}">Wymień kadrę · ${M.kasa(M.kosztKadry(stan, n, i))}</button></div>` : '',
          o.siatkaW ? `<div class="czerwony">${svgSymbolu(Zn.siatka[0], Zn.siatka[1], 15)} Obca siatka agentów${stan.narody[o.siatka] ? ': ' + nazwa(o.siatka) : ''}.</div><div class="oz-przyciski"><button class="maly" data-mapa="wydal:${i}">Wydal agentów${stan.narody[o.siatka] ? ` · relacje −${M.ZASADY.sledztwo.wydalenie}` : ''}</button></div>` : ''].join('') : '';
        const sab = o.sab ? (o.naprawa ? '<div class="zloty">🔧 Odbudowa – ruszy w następnej turze.</div>' : `<div class="czerwony">💥 Stoi po sabotażu – nie pracuje.</div>${n === ja && !o.wl ? `<div class="oz-przyciski"><button class="maly" data-mapa="odbuduj:${i}">🔧 Odbuduj · ${M.kasa(M.kosztOdbudowy(stan, n, i))}</button></div>` : ''}`) : M.nieDziala(N, o) && !o.stoi ? `<div class="czerwony">⚡ Nie działa (cyberatak, strajk albo miny) – ruszy sam po turze ${o.stop}.</div>` : '';
        const sprzedaj = n === ja && !o.wl ? `<div class="oz-przyciski"><button class="maly" data-mapa="sprzedaj:${i}">Sprzedaj · ${M.kasa(M.cenaSprzedazyBudynku(stan, n, i))}</button></div>` : '';
        const sledz = n === ja && !o.wl && (stan.narody[ja].sled || 0) < M.limitSledztw(stan, ja) ? `<div class="oz-przyciski"><button class="maly" data-mapa="sledztwo:${i}">🔍 Śledztwo wokół tego budynku</button></div>` : '';
        const cena = k ? M.kasa(k.pieniadze) + Object.entries(k.sur).map(([x, q]) => ', ' + esc(M.SUROWCE[x].nazwa.toLowerCase()) + ' ' + M.ilosc(x, q)).join('') : '';
        // rozbudowany budynek ma trochę większy znacznik
        znacznik(o.p, M.znakBudynku(o), (B.maly ? 24 : 32) + 3 * (poz - 1), esc(B.nazwa) + (o.s ? ' – ' + esc(M.SUROWCE[o.s].nazwa.toLowerCase()) : ''),
          `<div>${o.wl ? 'Pracuje dla' : 'Właściciel'}: <b>${esc(N.nazwa)}</b>${n === ja ? ' (ty)' : ''} · poziom <b>${poz}</b> z ${maks}</div>
           ${o.wl ? `<div class="czerwony">Zajęty na okupowanej ziemi – prawowity właściciel: ${nazwa(o.wl)}. Wróci do niego, gdy front się cofnie albo nastanie pokój bez zdobycia terytorium.</div>` : ''}
           <div>${o.s ? 'Wydobycie: <b>' + M.ilosc(o.s, wyd) + '</b> na turę.' : esc(efekt.charAt(0).toUpperCase() + efekt.slice(1)) + '.'}</div>
           <div class="wyciszony">${esc(M.nazwaT(stan, o.t))}</div>
           ${k ? `<div class="oz-przyciski"><button class="maly" data-mapa="rozbuduj:${i}" ${o.rozb === stan.runda ? 'disabled' : ''}>⬆ Rozbuduj do poziomu ${k.poziom}</button></div><div class="wyciszony">Koszt: ${cena}. Da: ${esc(M.efektBudynku(o.typ, k.poziom))}.</div>` : n === ja && !o.wl ? '<div class="wyciszony">Najwyższy poziom.</div>' : ''}${sab}${sprawy}${sledz}${sprzedaj}`,
          { podtytul: esc(N.nazwa) + (o.wl ? ' · zajęty' : '') + ' · poz. ' + poz + (sprawy ? ' · <span class="czerwony">sprawa w śledztwie</span>' : ''), z: 50, klasa: 'budynek' + (o.wl ? ' zajety' : '') });
        // mały znak sprawy obok budynku
        if (n === ja && (o.korW || o.siatkaW)) znacznik(o.p, o.korW ? Zn.korupcja : Zn.siatka, 16, o.korW ? 'Afera korupcyjna' : 'Obca siatka agentów', `<div>${esc(B.nazwa)} · ${esc(M.nazwaT(stan, o.t))}</div>${sprawy}`, { przesun: [14, -14], z: 60, podtytul: 'wykryte w śledztwie' });
      });
    };
    budynki(ja);
    if (wybrany && wybrany !== ja && stan.narody[wybrany].zyje) budynki(wybrany);
    // twoje budynki zajęte przez wroga (stoją na okupowanej części twojej ziemi)
    for (const x of M.wrogowie(stan, ja)) if (x !== wybrany) budynki(x, o => o.wl === ja);
    // ---- bazy wojskowe za granicą: znak obok stolicy państwa, w którym stoją (kilka baz – jedna nad drugą) ----
    const nrBazy = {}, Bz = M.ZASADY.dowodzenie.bazy;   // miejsce: w granicach państwa, w bok od stolicy (miejscaObok)
    for (const b of stan.bazyL || []) {
      const A = stan.narody[b.n], C = stan.narody[b.k];
      if (!A || !C || !A.zyje || !C.zyje || !sc.terytoria[C.stolica]) continue;
      const i = nrBazy[b.k] = (nrBazy[b.k] || 0) + 1, st = (stan.miasta || []).find(m => m.stol && m.kto === b.k && m.r === b.k), wrog = b.n !== ja && M.wWojnie(stan, ja, b.n), moja = b.n === ja, stol = st ? st.p : sc.terytoria[C.stolica].s, obok = miejscaObok(C.stolica, stol, (stan.miasta || []).map(m => m.p))[i - 1];
      znacznik(obok || stol, moja ? Zn.baza : wrog ? Zn.bazaWroga : Zn.bazaInna, 26, `Baza wojskowa: ${esc(C.nazwa)}`,
        `<div>Właściciel: <b>${nazwa(b.n)}</b>${moja ? ' (ty)' : wrog ? ' <span class="czerwony">(wróg)</span>' : ''}</div><div>Stoi w: <b>${nazwa(b.k)}</b>${b.k === ja ? ' (u ciebie)' : ''} · od tury ${b.od}</div>
         <div>Wojna z sąsiadem tego kraju: siła właściciela <b>+${Math.round(Bz.sila * 100)}%</b>.</div>${moja || b.k === ja ? '<div class="oz-przyciski"><button class="maly" data-mapa="bazy:">Bazy wojskowe</button></div>' : ''}`,
        { przesun: obok ? [0, 0] : [26, 6 - i * 24], podtytul: nazwa(b.n), z: 145, klasa: 'budynek baza-wojskowa' });
    }
    // ---- placówki dyplomatyczne: twoje ambasady i konsulaty (przy obcej stolicy) ----
    for (const p of M.placowkiNarodu(stan, ja)) {
      const C = stan.narody[p.w], P = M.ZASADY.placowki[p.rodzaj];
      if (!C.zyje || !stan.t[C.stolica]) continue;
      const s0 = sc.terytoria[C.stolica].s;
      znacznik([s0[0] + 1.2, s0[1] - 1.6], Zn[p.rodzaj], 24, `${P.nazwa}: ${esc(C.nazwa)}`, `<div>Twoja placówka od tury ${p.od}.</div>
        <div>Dyplomacja +${M.liczba(P.dyplomacja * M.DZIALY.dyplomacja.jedn.krok, 1)} placówek, relacje +${P.relacje} co turę (do +${M.ZASADY.placowki.relacjeMax}), kontrakty z tym państwem −${Math.round(P.rabat * 100)}%, łatwiejsze negocjacje.</div>
        <div class="oz-przyciski"><button class="maly" data-mapa="placowka:${p.w}">Zarządzaj</button></div>`, { podtytul: esc(P.nazwa.toLowerCase()), z: 150 });
    }
    // ---- cudze placówki u ciebie: pomarańczowe, w rzędach pod twoją stolicą ----
    const mojaSt = (stan.miasta || []).find(m => m.stol && m.kto === ja && m.r === ja), pktSt = mojaSt ? mojaSt.p : (sc.terytoria[stan.narody[ja].stolica] || {}).s;
    // przy oddalonej mapie więcej niż trzy placówki zwijają się w jeden znak z liczbą (lista w dymku), po przybliżeniu widać każdą osobno
    const obceP = pktSt ? M.placowkiW(stan, ja) : [], zwijaj = obceP.length > 3;
    if (zwijaj) {
      const z = znacznik(pktSt, [Zn.ambasada[0], KOLOR_CUDZEJ_PLACOWKI], 26, `Obce placówki u ciebie: ${obceP.length}`, `<div class="zielony">Twoje podatki +${M.liczba(M.premiaGospodarza(stan, ja) * 100, 1)}%.</div>
        <div class="lista-placowek">${obceP.map(p => `<div>${svgSymbolu(Zn[p.rodzaj][0], KOLOR_CUDZEJ_PLACOWKI, 16)} ${nazwa(p.kto)} <button class="maly" data-mapa="zamknijPl:${p.kto}" title="Zamknij: ${esc(M.ZASADY.placowki[p.rodzaj].nazwa.toLowerCase())}, relacje −${M.ZASADY.placowki.wyrzucenie[p.rodzaj]}">✕</button></div>`).join('')}</div>`,
        { przesun: [-34, 14], podtytul: 'kliknij, aby zobaczyć listę', z: 140, klasa: 'grupa-placowek' });
      z.getElement().insertAdjacentHTML('beforeend', `<b class="licznik">${obceP.length}</b>`);
    }
    obceP.forEach((p, i, lista) => {
      const C = stan.narody[p.kto], P = M.ZASADY.placowki[p.rodzaj], G = M.ZASADY.placowki.gospodarz[p.rodzaj], wRzedzie = 6, rzad = Math.floor(i / wRzedzie);
      const ile = Math.min(wRzedzie, lista.length - rzad * wRzedzie);
      znacznik(pktSt, [Zn[p.rodzaj][0], KOLOR_CUDZEJ_PLACOWKI], 24, `${P.nazwa}: ${esc(C.nazwa)}`, `<div>Placówka tego państwa u ciebie (od tury ${p.od}).</div>
        <div class="zielony">Twoje podatki +${M.liczba(G.podatki * 100, 1)}%, siła dyplomacji +${M.liczba(G.dyplomacja * M.DZIALY.dyplomacja.jedn.krok, 1)}, kontrakty między wami −${Math.round(P.rabat * 100)}%.</div>
        <div class="czerwony">Temu państwu łatwiej cię szpiegować.</div>
        <div class="oz-przyciski"><button class="maly wojna" data-mapa="zamknijPl:${p.kto}">Zamknij · relacje −${M.ZASADY.placowki.wyrzucenie[p.rodzaj]}</button></div>`,
        { przesun: [(i % wRzedzie - (ile - 1) / 2) * 26, 40 + rzad * 26], podtytul: 'u ciebie', z: 140, klasa: zwijaj ? 'cudza-placowka' : '' });
    });
    // ---- firmy zagraniczne: twoje za granicą, cudze u ciebie i wszystkie w klikniętym państwie ----
    const RI = M.ZASADY.inwestycje;
    for (const f of stan.inwestycje || []) {
      if (![f.od, f.w].includes(ja) && ![f.od, f.w].includes(wybrany)) continue;
      if (!stan.narody[f.od].zyje || !stan.narody[f.w].zyje) continue;
      const zf = M.zyskInwestycji(stan, f);
      znacznik(f.p, Zn.inwestycja, 32, 'Firma zagraniczna' + (f.za > 0 ? ' (w budowie)' : ''),
        `<div>Inwestor: <b>${nazwa(f.od)}</b>${f.od === ja ? ' (ty)' : ''}</div><div>Gospodarz: <b>${nazwa(f.w)}</b>${f.w === ja ? ' (ty)' : ''}</div>
         <div>${f.za > 0 ? `Ruszy za ${f.za} tur.` : 'Działa.'} Poziom <b>${f.poz || 1}</b>. Inwestor: +${M.liczba(zf.od, 1)} mld $ PKB, gospodarz: +${M.liczba(zf.w, 1)} mld $ PKB.</div>
         <div class="wyciszony">Gospodarz przejmie firmę, gdy wybuchnie między nimi wojna albo relacje spadną do ${RI.nacjonalizacja}.</div>${[f.od, f.w].includes(ja) ? '<div class="oz-przyciski"><button class="maly" data-mapa="firmy:">Zarządzaj firmami</button></div>' : ''}`,
        { podtytul: nazwa(f.od) + ' → ' + nazwa(f.w), klasa: 'budynek' + (f.za > 0 ? ' w-budowie' : ''), z: 60 });
    }
    if (GM.rysujEkspansje) GM.rysujEkspansje(stan, ja, { mapa, grupa: znaczniki, esc, kolor: zywy, znacznik, tryb: trybEkspansji });   // js/mapa-ekspansja.js
    podpiszPanstwa();
  };

  global.GraMapa = GM;
})(window);
