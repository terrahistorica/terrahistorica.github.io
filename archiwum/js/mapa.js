// Mapka wyników w zakładce „Wszystkie wydarzenia”. Leaflet (ten sam co na mapach) wczytuje się dopiero po wybraniu widoku „Mapa”.
import { liczba, odmiana } from './dane.js';
import { wiersz } from './lista.js';

const LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet';
const LATA_TLA = [1900, 1910, 1920, 1930, 1938, 1946, 1955, 1965, 1975, 1985, 1995, 2005, 2026];      // pliki z narzedzia/tlo-mapy.js
let gotowyLeaflet = null;
const wczytajLeaflet = () => (gotowyLeaflet ??= new Promise((ok, blad) => {
  const styl = document.createElement('link'); styl.rel = 'stylesheet'; styl.href = LEAFLET + '.css';
  const s = document.createElement('script'); s.src = LEAFLET + '.js'; s.onload = () => ok(window.L); s.onerror = () => { gotowyLeaflet = null; s.remove(); blad(Error('nie wczytano mapy')); };
  document.head.append(styl, s);
}));

export function utworzMape(pole, { otworz }) {
  let L, mapa, tlo, warstwa, punkty = [], pokazane = null, rokTla = null, budowa = null, slowaMapy = [];
  pole.innerHTML = '<div class="mw-mapa" role="application" aria-label="Mapa wydarzeń"></div><div class="mw-bok"><p class="mw-granice"></p><div class="mw-lista"></div></div>';
  const [ramka, bok] = pole.children, listaMiejsca = bok.querySelector('.mw-lista'), podpisGranic = bok.querySelector('.mw-granice');

  async function zbuduj() {
    L = await wczytajLeaflet();
    mapa = L.map(ramka, { preferCanvas: true, minZoom: 1, maxZoom: 10, worldCopyJump: true, maxBounds: [[-75, -220], [85, 220]], zoomSnap: 0.5, attributionControl: false }).setView([30, 15], 2);
    mapa.zoomControl.setPosition('topright');
    mapa.createPane('tlo').style.zIndex = 250;
    tlo = L.geoJSON(null, { pane: 'tlo', renderer: L.svg({ pane: 'tlo', padding: 0.5 }), interactive: false, style: { color: '#3a4a64', weight: 0.8, fillColor: '#16233a', fillOpacity: 1 } }).addTo(mapa);
    warstwa = L.layerGroup().addTo(mapa);
    mapa.on('click', e => pokazMiejsce(podKursorem(e.containerPoint, 14)));
    mapa.on('mousemove', e => { const l = podKursorem(e.containerPoint, 9); ramka.classList.toggle('mw-trafiony', !!l.length); ramka.title = l.length ? l[0].w.nazwa + (l.length > 1 ? ` i ${l.length - 1} ${odmiana(l.length - 1, 'inne', 'inne', 'innych')}` : '') : ''; });
  }
  /** Punkty najwyżej r pikseli od miejsca na mapie, najważniejsze najpierw. */
  function podKursorem(p, r) {
    const trafione = new Map();
    for (const x of punkty) {
      const q = mapa.latLngToContainerPoint(x.ll), d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d <= r + x.promien && !(trafione.get(x.w) < d)) trafione.set(x.w, d);
    }
    return [...trafione].map(([w, d]) => ({ w, d })).sort((a, b) => b.w.rozmiar - a.w.rozmiar || a.d - b.d);
  }
  function pokazMiejsce(l) {
    if (l.length === 1) otworz(l[0].w);
    const w = l.map(x => x.w).sort((a, b) => a.nr - b.nr);
    listaMiejsca.innerHTML = !w.length ? '<p class="cichy">Kliknij punkt na mapie, a tu pojawią się wydarzenia z tego miejsca.</p>'
      : `<p>${liczba(w.length)} ${odmiana(w.length, 'wydarzenie', 'wydarzenia', 'wydarzeń')} w tym miejscu</p><ol>${w.slice(0, 200).map(x => wiersz(x, slowaMapy)).join('')}</ol>${w.length > 200 ? '<p class="cichy">Widać pierwsze 200. Przybliż mapę, żeby rozdzielić punkty.</p>' : ''}`;
    listaMiejsca.scrollTop = 0;
  }
  async function ustawTlo(wyniki) {
    const srodek = wyniki.length ? (Math.min(...skrajne(wyniki)) + Math.max(...skrajne(wyniki))) / 2 : 2026;
    const zakres = wyniki.length ? skrajne(wyniki)[1] - skrajne(wyniki)[0] : 200;
    const rok = zakres > 45 ? 2026 : LATA_TLA.reduce((a, b) => (Math.abs(b - srodek) < Math.abs(a - srodek) ? b : a));       // długi zakres lat: dzisiejsze granice
    if (rok === rokTla) return;
    rokTla = rok;
    const g = await fetch(`dane/tlo/${rok}.json`).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
    if (rok !== rokTla) return;
    tlo.clearLayers(); tlo.addData(g);
    podpisGranic.textContent = `Granice państw z ${rok} r.`;
  }
  const skrajne = w => { let a = Infinity, b = -Infinity; for (const x of w) { a = Math.min(a, x.rok); b = Math.max(b, x.rok); } return [a, b]; };

  return {
    async pokaz(wyniki, slowa) {
      slowaMapy = slowa;
      try { await (budowa ??= zbuduj()); } catch (e) { budowa = null; ramka.innerHTML = '<p class="mw-blad">Nie udało się wczytać mapy. Sprawdź połączenie z internetem i odśwież stronę.</p>'; return; }
      if (pole.hidden) return;
      mapa.invalidateSize();
      if (pokazane === wyniki) return;
      pokazane = wyniki;
      warstwa.clearLayers();
      const przezroczystosc = wyniki.length > 2000 ? 0.6 : 0.85;
      punkty = [...wyniki].sort((a, b) => a.rozmiar - b.rozmiar).flatMap(w => w.miejsca.map(m => ({ w, ll: L.latLng(m.lat, m.lng), promien: 2.5 + w.rozmiar * 2 })));
      for (const p of punkty) L.circleMarker(p.ll, { radius: p.promien, color: '#0a1422', weight: 1, fillColor: p.w.temat.kolor, fillOpacity: przezroczystosc, interactive: false }).addTo(warstwa);
      if (punkty.length && wyniki.length < 4000) mapa.fitBounds(L.latLngBounds(punkty.map(p => p.ll)), { padding: [30, 30], maxZoom: 6, animate: false });
      else mapa.setView([30, 15], 2, { animate: false });
      pokazMiejsce([]);
      ustawTlo(wyniki).catch(e => console.warn('Tło mapy:', e.message));
    }
  };
}
