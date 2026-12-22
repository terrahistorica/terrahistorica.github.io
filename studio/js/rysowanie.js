// Rysowanie na mapie punkt po punkcie (etap 7).
//
//   const pkt = await rysowanie.start('linia' | 'wielokat' | 'punkt', { kolor, opis })
//
// Kliknięcia trafiają tu przez mapa.js (klik(latlng)) – także kliknięcia w państwa i obiekty.
// Enter albo dwuklik – koniec, Backspace – cofnij ostatni punkt, Esc – anuluj (wynik null).
// Wynik: lista punktów [[szer, dł], …] (dla 'punkt' – jeden punkt).

const NAZWY = { linia: 'linię', wielokat: 'obszar', punkt: 'miejsce' };
const MIN = { linia: 2, wielokat: 3, punkt: 1 };
const zaokr = v => Math.round(v * 10000) / 10000;

export function utworzRysowanie({ ustawStan }) {
  let mapa = null, pane = null;
  let stan = null;          // { typ, pkt, kolor, gotowe, warstwa, guma, podpowiedz }

  function ustawMape(m, nazwaPane) { mapa = m; pane = nazwaPane; }

  function odswiez() {
    if (!stan) return;
    const latlngs = stan.pkt.map(p => L.latLng(p));
    stan.linia.setLatLngs(stan.typ === 'wielokat' && latlngs.length > 2 ? [...latlngs, latlngs[0]] : latlngs);
    stan.wierzcholki.clearLayers();
    for (const p of stan.pkt) {
      L.circleMarker(p, { pane, radius: 4, color: '#0c0f1f', weight: 1.5, fillColor: '#ffffff', fillOpacity: 1, interactive: false })
        .addTo(stan.wierzcholki);
    }
    const ile = stan.pkt.length, min = MIN[stan.typ];
    stan.podpowiedz.querySelector('.rw-licznik').textContent = `punkty: ${ile}${ile < min ? ` (potrzeba co najmniej ${min})` : ''}`;
    stan.podpowiedz.querySelector('[data-rw="koniec"]').disabled = ile < min;
  }

  function klik(latlng) {
    if (!stan) return false;
    const p = [zaokr(latlng.lat), zaokr(latlng.lng)];   // bez zawijania: trasa przez 180° (Pacyfik) zostaje ciągła
    // dwuklik daje dwa kliknięcia w tym samym miejscu – drugi punkt pomijamy
    const ost = stan.pkt.at(-1);
    if (ost && mapa.latLngToContainerPoint(ost).distanceTo(mapa.latLngToContainerPoint(p)) < 4) return true;
    stan.pkt.push(p);
    if (stan.typ === 'punkt') { zakoncz(); return true; }
    odswiez();
    return true;
  }

  function ruch(e) {
    if (!stan || !stan.pkt.length || stan.typ === 'punkt') return;
    stan.guma.setLatLngs([stan.pkt.at(-1), e.latlng]);
  }

  function zakoncz(anuluj = false) {
    if (!stan) return;
    const s = stan;
    stan = null;
    s.warstwa.remove();
    s.podpowiedz.remove();
    mapa.off('mousemove', ruch);
    mapa.off('dblclick', dwuklik);
    mapa.doubleClickZoom.enable();
    mapa.getContainer().classList.remove('tryb-rysowania');
    document.removeEventListener('keydown', klawisz, true);
    s.gotowe(anuluj || s.pkt.length < MIN[s.typ] ? null : s.pkt);
  }

  function dwuklik(e) {
    if (!stan) return;
    L.DomEvent.stop(e);
    if (stan.pkt.length >= MIN[stan.typ]) zakoncz();
  }

  function klawisz(e) {
    if (!stan || document.querySelector('dialog[open]')) return;
    if (e.target.closest?.('input, textarea, select')) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); zakoncz(true); ustawStan('Anulowano rysowanie.'); }
    if (e.key === 'Enter' && stan.pkt.length >= MIN[stan.typ]) { e.preventDefault(); zakoncz(); }
    if (e.key === 'Backspace') { e.preventDefault(); stan.pkt.pop(); stan.guma.setLatLngs([]); odswiez(); }
  }

  /** Rozpoczyna rysowanie; zwraca Promise z punktami albo null (anulowano). */
  function start(typ, { kolor = '#ffd740', opis = '' } = {}) {
    if (stan) zakoncz(true);
    return new Promise(gotowe => {
      const warstwa = L.layerGroup().addTo(mapa);
      const linia = (typ === 'wielokat' ? L.polygon([], { pane, color: kolor, weight: 2.5, dashArray: '6 5', fillColor: kolor, fillOpacity: 0.15, interactive: false })
        : L.polyline([], { pane, color: kolor, weight: 3, dashArray: '6 5', interactive: false })).addTo(warstwa);
      const guma = L.polyline([], { pane, color: kolor, weight: 1.5, dashArray: '3 5', opacity: 0.8, interactive: false }).addTo(warstwa);
      const wierzcholki = L.layerGroup().addTo(warstwa);
      const podpowiedz = document.createElement('div');
      podpowiedz.className = 'rysowanie-podpowiedz';
      podpowiedz.innerHTML = `<b>Rysujesz ${NAZWY[typ]}${opis ? `: ${opis}` : ''}</b>
        <span>${typ === 'punkt' ? 'Kliknij miejsce na mapie.' : 'Klikaj kolejne punkty. <kbd>Enter</kbd> albo dwuklik – koniec, <kbd>Backspace</kbd> – cofnij punkt.'} <kbd>Esc</kbd> – anuluj.</span>
        <span class="rw-licznik wyciszony"></span>
        ${typ === 'punkt' ? '' : '<button type="button" class="przycisk maly glowny" data-rw="koniec">✓ Zakończ</button>'}
        <button type="button" class="przycisk maly" data-rw="anuluj">✕ Anuluj</button>`;
      L.DomEvent.disableClickPropagation(podpowiedz);
      podpowiedz.addEventListener('click', e => {
        const a = e.target.closest('[data-rw]')?.dataset.rw;
        if (a === 'koniec') zakoncz();
        if (a === 'anuluj') { zakoncz(true); ustawStan('Anulowano rysowanie.'); }
      });
      mapa.getContainer().append(podpowiedz);
      stan = { typ, pkt: [], kolor, gotowe, warstwa, linia, guma, wierzcholki, podpowiedz };
      if (typ === 'punkt') podpowiedz.querySelector('.rw-licznik').remove();
      mapa.on('mousemove', ruch);
      mapa.on('dblclick', dwuklik);
      mapa.doubleClickZoom.disable();
      mapa.getContainer().classList.add('tryb-rysowania');
      document.addEventListener('keydown', klawisz, true);
      if (typ !== 'punkt') odswiez();
    });
  }

  return {
    ustawMape,
    start,
    klik,
    aktywne: () => !!stan,
    anuluj: () => zakoncz(true)
  };
}
