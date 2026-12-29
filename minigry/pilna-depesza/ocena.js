// ============================================================================
//  Pilna depesza – zasady: czas depeszy, dostępne źródła i ocena rozumowania (bez wyglądu, używa ich też sprawdz-depesze.js)
//  Punkty: 40 za ważne poszlaki, 30 za trafną ocenę poszlak, 30 za uzasadnienie decyzji. Złoto od 80 (i tylko gdy obie poszlaki wspierają decyzję), srebro od 60, brąz od 40.
// ============================================================================
(function (g) {
  'use strict';
  const D = { ZMIANY: [], LISTA: [] }, PROGI = [40, 60, 80];
  /** poszlaki dopisane w plikach depesze-1.js … depesze-3.js */
  D.dodaj = (zmiana, lista) => { D.ZMIANY.push(zmiana); for (const d of lista) D.LISTA.push(Object.assign(d, { zmiana: D.ZMIANY.length - 1 })); };
  D.nowy = () => ({ kolej: [], oceny: {}, rady: 0 });
  const zr = (d, id) => d.poszlaki.find(p => p.id === id);
  D.zuzyto = (d, st) => st.kolej.reduce((s, id) => s + zr(d, id).koszt, 0) + st.rady * d.radaKoszt;
  D.zostalo = (d, st) => d.czas - D.zuzyto(d, st);
  D.widac = (d, st, p) => !p.po || st.kolej.includes(p.po);
  D.moze = (d, st, p) => !st.kolej.includes(p.id) && D.widac(d, st, p) && p.koszt <= D.zostalo(d, st);
  D.trafna = (p, o) => p.ocena.includes(o);
  /** Które ważne poszlaki da się poznać w czasie depeszy: największy zestaw mieszczący się w limicie (razem z tymi, od których zależą). */
  D.cel = d => {
    const w = d.poszlaki.filter(p => p.wazna), kosztZ = l => { const s = new Set(); for (const p of l) for (let q = p; q; q = q.po && zr(d, q.po)) s.add(q); return [...s].reduce((n, q) => n + q.koszt, 0); };
    let naj = 0; for (let m = 1; m < 1 << w.length; m++) { const l = w.filter((_, i) => m >> i & 1); if (l.length > naj && kosztZ(l) <= d.czas) naj = l.length; } return naj;
  };
  /** st.podpis = { decyzja, opar: [id, id] } */
  D.ocen = (d, st) => {
    const z = st.kolej.map(id => zr(d, id)), wazne = z.filter(p => p.wazna).length, cel = D.cel(d), trafne = z.filter(p => D.trafna(p, st.oceny[p.id])).length;
    const dec = d.decyzje.find(x => x.id === st.podpis.decyzja), dobre = st.podpis.opar.filter(id => dec.opar.includes(id)).length;
    // osobno poszlaki, które coś wskazują, i te, które nie rozstrzygają: zaznaczanie wszystkiego tak samo się nie opłaca; pełne punkty są od czterech poszlak
    const cz = [z.filter(p => p.ocena[0] >= 0), z.filter(p => p.ocena[0] < 0)].filter(l => l.length).map(l => l.filter(p => D.trafna(p, st.oceny[p.id])).length / l.length), srednia = cz.length ? cz.reduce((s, x) => s + x, 0) / cz.length : 0;
    const a = Math.round(40 * Math.min(1, wazne / cel)), b = Math.round(30 * srednia * Math.min(1, z.length / 4)), c = 15 * Math.min(2, dobre), pkt = a + b + c;
    return { a, b, c, pkt, wazne, cel, trafne, sprawdzone: z.length, dobre, medal: Math.min(PROGI.filter(x => pkt >= x).length, dobre > 1 ? 3 : 2), zle: z.length - trafne, dec };
  };
  D.PROGI = PROGI; g.DEPESZA = D; if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
