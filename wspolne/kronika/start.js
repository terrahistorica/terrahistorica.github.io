// Kronika na mapie – start. Zwykły skrypt, wczytywany PO wspolne/silnik.js i wspolne/atlas.js, a PRZED wywołaniem
// MojaMapa.start({...}) w index.html mapy. Działa tylko na mapie, której ustawienia mają pole „kroniki” (adres spisu
// opublikowanych kronik, np. 'kroniki/spis.json' – mapa-historyczna/index.html). Wtedy:
//   • po zbudowaniu interfejsu mapy wczytuje kronika-mapa.js (przycisk „Kronika”, lista, odtwarzacz),
//   • w rozwiniętym gotowym zestawie (panel „Zestawy”) dodaje „▶ Kronika”, gdy jest opublikowana kronika tego zestawu.
// W studiu (studio/mapa.html) ten plik jest pomijany – studio ma własną listę kronik i edytor.
(() => {
  const M = window.MojaMapa;
  if (!M?.start) return;
  const TUTAJ = document.currentScript?.src ?? location.href;
  const start = M.start;
  M.start = ustawienia => {
    if (!ustawienia?.kroniki) return start(ustawienia);
    const c = { ...ustawienia };
    const spis = fetch(new URL(c.kroniki, location.href), { cache: 'no-cache' })
      .then(o => (o.ok ? o.json() : null))
      .then(d => (Array.isArray(d?.kroniki) ? d.kroniki : []))
      .catch(() => []);
    const modul = import(new URL('kronika-mapa.js', TUTAJ).href).then(m => { m.przygotuj(spis); return m; });
    modul.catch(e => console.error('Kronika: nie wczytano wspolne/kronika/kronika-mapa.js', e));
    const akcje = c.akcjeZestawu;
    c.akcjeZestawu = z => {
      const miejsce = document.createElement('span');
      miejsce.className = 'ze-kronika';
      modul.then(m => m.przyciskZestawu(z, miejsce)).catch(() => {});
      return [...(akcje?.(z) ?? []), miejsce];
    };
    const interfejs = c.interfejsAtlasu;
    c.interfejsAtlasu = arg => {
      interfejs?.(arg);
      modul.then(m => m.podlacz(arg)).catch(e => console.error('Kronika:', e));
    };
    return start(c);
  };
})();
