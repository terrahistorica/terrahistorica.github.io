'use strict';
// Interfejs trzech atlasów. Silnik nadal zarządza danymi i obsługą narzędzi.
window.interfejsAtlasu = function ({ map, cfg, widokDomyslny, odswiezPunkty }) {
  const $ = id => document.getElementById(id);
  const rysunki = {
    'mapa-historyczna': 'M2 8l10-5 10 5H2Zm2 11h16M2 22h20M6 11v5m4-5v5m4-5v5m4-5v5',
    'mapa-historyczno-gospodarcza': 'M3 21V9l7 4V9l6 4V3h4l1 18ZM7 17h1m3 0h1m3 0h1',
    'mapa-geograficzna': 'M12 2a10 10 0 1 0 .01 0ZM2 12h20M12 2q-9 10 0 20 9-10 0-20Z',
    ustawienia: 'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h4m4 0h10M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m-7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    podklad: 'M2 19 10 5l5 8 3-5 5 11ZM7 11l3 2 3-2m4-6a1.8 1.8 0 1 0 .01 0Z',
    warstwy: 'm2 7 10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5',
    obiekty: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    zestawy: 'M3 7V4h7l3 3h7v3M3 7v13h16l3-10H6L3 20',
    potencjal: 'M2 21h20M4 18V9h4v9m2 0V3h4v15m2 0v-6h4v6',
    edytor: 'M3 17 17 3q1-1 2 0l2 2q1 1 0 2L7 21l-5 1ZM15 5l4 4M3 17l4 4m5 0h10',
    legenda: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6-14v17',
    wstecz: 'm15 6-6 6 6 6', dalej: 'm9 6 6 6-6 6',
    zamknij: 'M6 6l12 12M6 18 18 6',
    schowaj: 'M5 12h14',
    cel: 'M12 4a8 8 0 1 0 .01 0ZM12 1v6m0 10v6M1 12h6m10 0h6M12 11a1 1 0 1 0 .01 0Z'
  };
  const znak = k => `<svg class="atlas-ikona" aria-hidden="true" viewBox="0 0 24 24"><path d="${rysunki[k]}"/></svg>`;
  const przycisk = (ikona, opis) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = opis;
    b.setAttribute('aria-label', opis);
    b.innerHTML = znak(ikona);
    return b;
  };
  const kompas = `<svg class="atlas-roza" viewBox="-36 -36 72 72" aria-hidden="true">
    <circle r="26"/><circle r="23" stroke-dasharray="1 3.014"/>
    <path d="M-21-21 0-6 21-21 6 0 21 21 0 6-21 21-6 0Z"/>
    <path d="M0-34 6-6 34 0 6 6 0 34-6 6-34 0-6-6Z"/>
    <path fill="currentColor" d="M0 0V-34L6-6ZM0 0H34L6 6ZM0 0V34L-6 6ZM0 0H-34L-6-6Z"/>
    <circle r="4"/></svg>`;
  const belka = document.createElement('header');
  belka.className = 'atlas-bar';
  const marka = document.createElement('a');
  marka.className = 'atlas-marka';
  marka.href = cfg.menu;
  marka.title = 'Wszystkie mapy';
  marka.setAttribute('aria-label', 'Terra Historica – wszystkie mapy');
  marka.innerHTML = kompas + `<span>Terra Historica<small>Atlas świata · ${cfg.lata.od === cfg.lata.do ? cfg.lata.od : cfg.lata.od + '–' + cfg.lata.do}</small></span>`;
  const wyborMapy = $('zmiana-mapy');
  wyborMapy.querySelectorAll('.zm-mapa').forEach((el, i) => {
    el.querySelector('.zm-ikona').innerHTML = znak(cfg.mapy[i].klucz);
    el.setAttribute('aria-label', cfg.mapy[i].opis);
  });
  const ustawienia = $('ustawienia-przycisk');
  ustawienia.innerHTML = znak('ustawienia') + '<span>Ustawienia</span>';
  ustawienia.setAttribute('aria-label', 'Ustawienia');
  const opcje = document.createElement('div');
  opcje.className = 'atlas-opcje';
  const podklad = document.querySelector('.pk-przycisk');
  const panelPodkladu = document.querySelector('.pk-panel');
  panelPodkladu.id = 'atlas-podklad';
  podklad.id = 'atlas-wybor-podkladu';
  podklad.setAttribute('aria-label', 'Podkład mapy');
  podklad.innerHTML = znak('podklad') + '<span>Podkład</span>';
  opcje.append(podklad, ustawienia);
  belka.append(marka, wyborMapy, opcje);
  document.querySelector('.tytul').replaceWith(belka);

  const os = $('os-czasu');
  const suwak = $('rok-suwak');
  suwak.setAttribute('aria-label', 'Rok mapy');
  $('rok-etykieta').setAttribute('aria-label', 'Wpisz rok');
  for (const k of ['wstecz', 'dalej']) {
    const b = $('rok-' + k);
    b.innerHTML = znak(k);
    b.setAttribute('aria-label', b.title);
  }
  $('rok-wstecz').after($('rok-etykieta'));
  $('rok-etykieta').after($('rok-dalej'));
  os.querySelector('.os-tor').append(Object.assign(document.createElement('div'), {
    className: 'atlas-lata', innerHTML: `<span>${cfg.lata.od}</span><span>${cfg.lata.do}</span>`
  }));

  const dock = document.createElement('nav');
  dock.id = 'narzedzia-mapy';
  dock.setAttribute('aria-label', 'Narzędzia mapy');
  os.after(dock);
  const akcja = (b, k, nazwa) => {
    b.innerHTML = znak(k) + '<span>' + nazwa + '</span>';
    b.setAttribute('aria-label', nazwa);
    dock.append(b);
  };
  const panele = [];
  const mobilny = matchMedia('(max-width: 760px), (max-height: 500px)');
  const edytor = $('edytor-panel');

  // Minimalizacja pozostawia aktywne narzędzie, np. przy rysowaniu na telefonie.
  function zwinEdytor(zwin) {
    edytor.classList.toggle('atlas-zwiniety', zwin);
    $('edytor-przycisk').classList.toggle('w-edycji', zwin);
    $('edytor-przycisk').setAttribute('aria-expanded', !zwin && !edytor.hidden);
  }
  function panel(b, pole, klucz, tytul, strona, metka) {
    const pojemnik = pole.closest('#panel-obiektow, #panel-zestawow') || pole;
    pojemnik.classList.add('atlas-panel', 'atlas-' + strona);
    const naglowek = document.createElement('div');
    naglowek.className = 'atlas-naglowek';
    naglowek.innerHTML = znak(klucz) + '<strong>' + tytul + '</strong>';
    if (metka) naglowek.append(metka);
    if (pole === edytor) {
      const zwin = przycisk('schowaj', 'Zwiń edytor i zachowaj narzędzie');
      zwin.onclick = () => zwinEdytor(true);
      naglowek.append(zwin);
    }
    const zamknij = przycisk('zamknij', 'Zamknij panel');
    zamknij.onclick = () => { b.click(); b.focus(); };
    naglowek.append(zamknij);
    pojemnik.prepend(naglowek);
    b.setAttribute('aria-controls', pole.id);
    b.setAttribute('aria-expanded', !pole.hidden);
    panele.push({ b, pole, strona });
    b.addEventListener('click', e => {
      const wznawiam = pole === edytor && edytor.classList.contains('atlas-zwiniety');
      if (pole.hidden || wznawiam) {
        for (const inny of panele) {
          if (inny.b === b || inny.pole.hidden || (!mobilny.matches && inny.strona !== strona)) continue;
          if (inny.pole === edytor) zwinEdytor(true);
          else inny.b.click();
        }
      }
      if (wznawiam) {
        e.stopImmediatePropagation();
        zwinEdytor(false);
      }
    }, true);
    b.addEventListener('click', () => b.setAttribute('aria-expanded', !pole.hidden));
  }
  if (cfg.grupujGospodarke) {
    const wybor = document.createElement('label');
    wybor.className = 'atlas-grupowanie';
    wybor.innerHTML = '<input type="checkbox" checked> Grupuj pobliskie punkty gospodarcze';
    wybor.title = 'W widoku ogólnym kliknij liczbę, by przybliżyć grupę. Po przybliżeniu zobaczysz osobne symbole.';
    wybor.querySelector('input').onchange = e => {
      cfg.grupujGospodarke = e.target.checked;
      odswiezPunkty();
    };
    $('warstwy-lista').append(wybor);
  }
  const rok = $('po-rok'), ile = $('ze-ile');
  akcja($('warstwy-przycisk'), 'warstwy', 'Warstwy');
  akcja($('po-naglowek'), 'obiekty', 'Obiekty');
  if (cfg.zestawy) akcja($('ze-naglowek'), 'zestawy', 'Zestawy');
  if (cfg.potencjal) akcja($('potencjal-przycisk'), 'potencjal', 'Potencjał');
  akcja($('edytor-przycisk'), 'edytor', 'Edytor');
  const legenda = przycisk('legenda', 'Legenda mapy');
  akcja(legenda, 'legenda', 'Legenda');
  legenda.onclick = () => $('po-legenda-pelna').click();
  panel($('warstwy-przycisk'), $('warstwy-lista'), 'warstwy', 'Warstwy', 'lewy');
  panel($('po-naglowek'), $('po-reszta'), 'obiekty', 'Obiekty na mapie', 'prawy', rok);
  if (cfg.zestawy) panel($('ze-naglowek'), $('ze-reszta'), 'zestawy', 'Zestawy', 'prawy', ile);
  panel($('edytor-przycisk'), edytor, 'edytor', 'Edytor', 'lewy');
  panel(podklad, panelPodkladu, 'podklad', 'Podkład mapy', 'prawy');
  panelPodkladu.querySelector('.pk-pasek').remove();
  mobilny.addEventListener('change', () => {
    if (!mobilny.matches) return;
    if (panele.some(p => p.strona === 'prawy' && !p.pole.hidden)) {
      if (!edytor.hidden) zwinEdytor(true);
      if (!$('warstwy-lista').hidden) $('warstwy-przycisk').click();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('.modal-tlo, #okno-obiektu:not([hidden])')) return;
    if (e.target.closest('input,select,textarea') || !$('pasek-rysowania').hidden) return;
    const otwarty = panele.find(p => !p.pole.hidden && !p.pole.classList.contains('atlas-zwiniety'));
    if (otwarty && otwarty.pole !== edytor) otwarty.b.click();
  }, true);

  const powrot = przycisk('cel', 'Przywróć widok świata');
  powrot.id = 'atlas-swiat';
  powrot.onclick = () => map.setView(widokDomyslny.srodek, widokDomyslny.zoom);
  document.body.append(powrot);
  L.control.scale({ imperial: false, position: 'bottomleft', maxWidth: 105 }).addTo(map);
};

// Grupowane są tylko punkty z warstw gospodarczych. Liczymy raz dla świata,
// a potem rysujemy te same grupy na wszystkich jego widocznych kopiach.
window.interfejsAtlasu.grupuj = function (map, punkty, kopie, warstwa, indeks) {
  const osobne = [];
  const grupy = [];
  for (const p of punkty) {
    if (!p.warstwa) {
      osobne.push(p);
      continue;
    }
    const xy = map.project([p.lat, p.lng]);
    const g = grupy.find(g => g.srodek.distanceTo(xy) < 52);
    if (!g) grupy.push({ srodek: xy, punkty: [p] });
    else {
      g.punkty.push(p);
      g.srodek = g.srodek.add(xy.subtract(g.srodek).divideBy(g.punkty.length));
    }
  }
  // Po przesunięciu środków dwa liczniki mogłyby na siebie nachodzić.
  for (let i = 0; i < grupy.length; i++) {
    const a = grupy[i];
    for (let j = grupy.length - 1; j > i; j--) {
      const b = grupy[j];
      if (a.srodek.distanceTo(b.srodek) >= 44) continue;
      a.punkty.push(...b.punkty);
      const udzial = b.punkty.length / a.punkty.length;
      a.srodek = a.srodek.add(b.srodek.subtract(a.srodek).multiplyBy(udzial));
      grupy.splice(j, 1);
    }
  }
  for (const g of grupy) {
    const ile = g.punkty.length;
    if (ile === 1) {
      osobne.push(g.punkty[0]);
      continue;
    }
    const ll = map.unproject(g.srodek);
    const rozmiar = ile >= 100 ? 40 : ile >= 10 ? 34 : 29;
    const ikona = L.divIcon({
      className: 'obiekt-warstwy atlas-grupa', iconSize: [rozmiar, rozmiar], html: String(ile)
    });
    const opis = 'Obiekty gospodarcze w okolicy (' + ile + '). Kliknij, aby przybliżyć.';
    const znaczniki = kopie.map(dx => {
      const punkt = [ll.lat, ll.lng + dx];
      const m = L.marker(punkt, { zIndexOffset: 1000, icon: ikona, title: opis });
      m.on('click', () => map.setView(punkt, Math.min(5, map.getZoom() + 2)));
      m.addTo(warstwa);
      m.getElement().setAttribute('aria-label', opis);
      return m;
    });
    for (const p of g.punkty) indeks.set(p.id, znaczniki);
  }
  return osobne;
};
