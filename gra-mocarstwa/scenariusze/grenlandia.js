// Grenlandia jako osobny mały kraj w scenariuszach 1945, 1962 i 2026 (w 1914 i 1936 zostaje przy Danii).
// Zmienia dane scenariuszy po ich wczytaniu, więc plików tworzonych przez narzedzia/ nie trzeba poprawiać. Zasady: js/ekspansja-polnoc.js.
(function (global) {
  'use strict';
  for (const [sc, id, opiekun, kolor] of [['2026', 'GRL', 'DNK', '#8fb9c9'], ['1945', '3901', '390', '#8fb9c9'], ['1962', '3901', '390', '#8fb9c9']]) {
    const S = (global.SCENARIUSZE || {})[sc], M = global.MIASTA;
    if (!S || !S.terytoria[id]) continue;
    S.terytoria[id].w = id;
    S.narody[id] = { nazwa: 'Grenlandia', kolor, stolica: id, agresja: 0.03, dodany: true };   // dodany: nie zużywa losowań startu
    S.grenlandia = { kraj: id, opiekun };
    if (M && M[sc]) M[sc][id] = [{ n: sc === '2026' ? 'Nuuk' : 'Godthåb', p: [64.18, -51.72], t: id, morze: 1 }, { n: sc === '2026' ? 'Ilulissat' : 'Jakobshavn', p: [69.22, -51.1], t: id, morze: 1 }];
  }
})(typeof window !== 'undefined' ? window : globalThis);
