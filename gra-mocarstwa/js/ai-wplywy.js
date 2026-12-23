// ============================================================================
//  MOCARSTWA – komputer walczy o wpływy w mniejszych krajach
//  Tak jak reszta sztucznej inteligencji korzysta tylko z Mocarstwa.akcja(...).
// ============================================================================
(function (global) {
  'use strict';
  const M = global.Mocarstwa, AI = global.MocarstwaAI, WP = M.WPLYWY, R = M.ZASADY.wplywy;
  // stałe upodobania: każde mocarstwo woli inne kraje (ta sama para zawsze ma tę samą liczbę 0–1)
  const gust = (stan, n, k) => { let h = (stan.ziarno || 1) >>> 0; for (const c of n + '|' + k) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
  const trud = stan => M.ZASADY.trudnosc[stan.trudnosc] || M.ZASADY.trudnosc.agresywny;
  const A = AI.wplywyAI = { gust, ocenyKraju: [], ocenyAkcji: [], dodatkowe: [] };   // kolejne etapy dopisują oceny i zachowania

  // główny rywal: mocarstwo o najgorszych relacjach, które też walczy o wpływy (przy równych decyduje stałe upodobanie); liczone raz na turę
  A.rywal = function (stan, n) {
    const N = stan.narody[n];
    if (!N.wpR || N.wpR.r !== stan.runda) {
      let naj = null, min = Infinity;
      for (const x in stan.narody) if (x !== n && stan.narody[x].zyje && M.mocarstwo(stan, x) && !M.wSojuszu(stan, n, x)) { const o = M.relacja(stan, n, x) + 30 * gust(stan, n, x) - (M.region(stan, x) === M.region(stan, n) ? 15 : 0); if (o < min) { min = o; naj = x; } }
      N.wpR = { r: stan.runda, n: naj };
    }
    return N.wpR.n;
  };
  // jak bardzo mocarstwu zależy na kraju
  A.ocenaKraju = function (stan, n, k, sas) {
    if (M.wWojnie(stan, n, k)) return -99;
    const moj = M.wplyw(stan, k, n), inni = M.wplywyKraju(stan, k).filter(x => x.n !== n), r = inni[0];
    let o = 2 * gust(stan, n, k) + (sas.has(k) ? 1 : 0) + (M.region(stan, k) === M.region(stan, n) ? 0.8 : 0) + Math.min(3, moj / 18);
    if (moj >= 60) o -= r && r.ile >= 20 ? 0 : moj >= 75 ? 2.5 : 1.8;   // strefa zdobyta: broni jej tylko, gdy ktoś ją podgryza
    if (r) {
      o -= Math.max(0, r.ile - moj) / 90;
      if (r.n === A.rywal(stan, n)) o += 1.8;                       // głównemu rywalowi wchodzi w drogę
      if (moj >= 8 && r.ile >= 15 && r.ile <= moj + 30) o += 1.2;   // wyrównana walka: nie odpuszcza
      if (M.wSojuszu(stan, n, r.n) && r.ile > moj) o -= 2;
      if (stan.narody[r.n].gracz === 'czlowiek') o += (trud(stan).czlowiek - 0.4) * 1.5 * (r.ile >= 15 ? 1 : 0);   // trudność: spokojny omija kraje gracza, agresywny się na nie rzuca
    }
    for (const f of A.ocenyKraju) o += f(stan, n, k, moj, r);
    return o;
  };
  for (const f of WP.gdyAI || []) f(AI, A);   // oceny i zachowania z kolejnych etapów (js/wplywy-*.js)
  // wydaje najwyżej „budzet” pieniędzy; nadwyzka = dużo wolnych pieniędzy (wtedy większe programy)
  AI.wplywy = function (stan, n, budzet) {
    if (!M.mocarstwo(stan, n)) return;
    const N = stan.narody[n];
    let kasa = Math.min(budzet, N.skarb);
    if (kasa < 3) return;
    const sas = new Set(M.sasiedniNarody(stan, n));
    const cele = M.maleKraje(stan).map(k => ({ k, o: A.ocenaKraju(stan, n, k, sas) })).filter(x => x.o > 0).sort((a, b) => b.o - a.o || (a.k < b.k ? -1 : 1)).slice(0, 5);
    for (const f of A.dodatkowe) kasa -= f(stan, n, N, kasa, cele) || 0;
    let proby = 0;
    while (M.wolneWplywy(stan, n) > 0 && kasa >= 3 && proby++ < 8) {
      let naj = null;
      const naAkcje = kasa / M.wolneWplywy(stan, n);
      cele.forEach(({ k, o }, i) => {
        for (const [co, X] of Object.entries(WP.akcje)) {
          if (X.tylkoCzlowiek || X.osobno || M.bladWplywu(stan, n, k, co, {}, true)) continue;
          for (const skala of X.skala ? [3, 2, 1] : [1]) {
            const c = M.cenaWplywu(stan, n, k, co, { skala });
            if (c > kasa || (skala > 1 && c > naAkcje * 1.2)) continue;
            let w = M.zyskWplywu(stan, n, k, co, { skala }).ile * (1 - i * 0.12) * (co === 'kultura' ? 3 : 1);
            for (const f of A.ocenyAkcji) w = f(stan, n, k, co, w);
            w /= Math.pow(c / kasa + 0.35, 0.6);   // tani zysk lepszy, ale przy pełnym skarbcu liczy się sam zysk
            if (!naj || w > naj.w) naj = { k, co, skala, c, w };
            break;
          }
        }
      });
      if (!naj || !(naj.w > 0) || !M.akcja(stan, n, { typ: 'wplyw', co: naj.co, cel: naj.k, skala: naj.skala }).ok) break;
      kasa -= naj.c;
    }
    // stała obecność w najważniejszym kraju: konsulat, potem ambasada
    const P = M.ZASADY.placowki, c = cele.find(x => M.wplyw(stan, x.k, n) >= 15 && M.relacja(stan, n, x.k) >= P.minRelacje && (M.placowka(stan, n, x.k) || {}).rodzaj !== 'ambasada');
    if (c) { const rodzaj = kasa > 60 ? 'ambasada' : 'konsulat', koszt = M.kosztPlacowki(stan, n, rodzaj, c.k); if (koszt !== null && koszt <= kasa * 0.6) M.akcja(stan, n, { typ: 'placowka', cel: c.k, rodzaj }); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
