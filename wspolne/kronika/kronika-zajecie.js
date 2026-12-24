// Zajmowany obszar koloruje się za strzałką (krok obszaru z "zaStrzalka": true w tej samej scenie co strzałka).
//
// Kroniki z linią frontu przesuwają front razem z grotem (kronika-plan-frontu.js). Tam, gdzie frontu nie ma (Sudety, Praga, Zaolzie),
// tak samo zachowuje się cały obszar z mapy: odsłania się kołami rosnącymi wzdłuż trasy – tylko tam, gdzie grot już dotarł.

const NS = 'http://www.w3.org/2000/svg', PROBKI = 28;
let numer = 0;

export function utworzZajecie({ mapa, L }) {
  let strzalki = new Map();                // nr kroku → { pkt, t } w tej scenie
  const punkt = p => L.CRS.EPSG3857.latLngToPoint(L.latLng(p), 0);

  /** Punkty co kawałek trasy: [{ x, y, u }] – u to ułamek trasy (0 – początek, 1 – grot na końcu). */
  function probki(pkt) {
    const xy = pkt.map(punkt), dl = [0];
    for (let i = 1; i < xy.length; i++) dl.push(dl[i - 1] + xy[i].distanceTo(xy[i - 1]));
    const razem = dl.at(-1) || 1e-9;
    return Array.from({ length: PROBKI }, (_, n) => {
      const cel = razem * n / (PROBKI - 1);
      let i = 1;
      while (i < dl.length - 1 && dl[i] < cel) i++;
      const u = (cel - dl[i - 1]) / ((dl[i] - dl[i - 1]) || 1);
      return { x: xy[i - 1].x + (xy[i].x - xy[i - 1].x) * u, y: xy[i - 1].y + (xy[i].y - xy[i - 1].y) * u, u: n / (PROBKI - 1) };
    });
  }

  return {
    scena() { strzalki = new Map(); },
    /** Strzałka nr doszła do ułamka t swojej trasy. */
    strzalka(nr, pkt, t) { strzalki.set(nr, { pkt, t }); },
    /** Czy ruszyły i doszły do końca wszystkie strzałki sceny (ile). */
    doszly: ile => strzalki.size >= ile && [...strzalki.values()].every(s => s.t >= 1),
    ruszyly: () => strzalki.size > 0,

    /** Odsłanianie obszaru: { klatka(reszta) – reszta 0 → 1 po dojściu strzałek, zdejmij() }. */
    odslaniaj(warstwa, wielokaty) {
      const svg = warstwa._path.ownerSVGElement, defs = svg.appendChild(document.createElementNS(NS, 'defs')), clip = defs.appendChild(document.createElementNS(NS, 'clipPath'));
      clip.id = `kronika-zajecie-${++numer}`;
      warstwa._path.setAttribute('clip-path', `url(#${clip.id})`);
      const brzeg = [];
      (function zbierz(w) {
        if (w?.lat != null || typeof w?.[0] === 'number') brzeg.push(punkt(w));
        else if (Array.isArray(w)) w.forEach(zbierz);
      })(wielokaty);
      let kola = null, ileStrzalek = 0;

      /** Koła wokół tras: każde sięga do tej części brzegu obszaru, która leży najbliżej niego. */
      function policz() {
        kola = [...strzalki].flatMap(([nr, s]) => probki(s.pkt).map(p => ({ ...p, nr, r: 0 })));
        ileStrzalek = strzalki.size;
        for (const b of brzeg) {
          let naj = null, d = Infinity;
          for (const k of kola) { const q = Math.hypot(k.x - b.x, k.y - b.y); if (q < d) { d = q; naj = k; } }
          if (naj && d > naj.r) naj.r = d;
        }
        for (const k of kola) k.zasieg = Math.max(...kola.filter(q => q.nr === k.nr).map(q => q.r - Math.hypot(q.x - k.x, q.y - k.y) * 0.8), 0);
        clip.replaceChildren(...kola.map(k => (k.el = document.createElementNS(NS, 'circle'))));
      }
      return {
        klatka(reszta = 0) {
          if (!strzalki.size) return;
          if (!kola || ileStrzalek !== strzalki.size) policz();
          const skala = 2 ** mapa.getZoom(), pocz = mapa.getPixelOrigin();
          for (const k of kola) {
            // za grotem ziemia zajmuje się od drogi na boki; ostatni kawałek dopełnia się zaraz po dojściu strzałki
            const t = strzalki.get(k.nr).t * 0.82 + reszta * 0.18, s = Math.max(0, Math.min(1, (t - k.u * 0.82) / 0.18));
            k.el.setAttribute('cx', k.x * skala - pocz.x);
            k.el.setAttribute('cy', k.y * skala - pocz.y);
            k.el.setAttribute('r', Math.max(0, k.zasieg * skala * 1.06 * (1 - (1 - s) ** 2)));
          }
        },
        zdejmij() { warstwa._path?.removeAttribute('clip-path'); defs.remove(); }
      };
    }
  };
}
