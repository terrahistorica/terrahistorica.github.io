// ============================================================================
//  MOCARSTWA – wyścig zbrojeń: komputer patrzy na armie sąsiadów i zbroi się na ich miarę od pierwszych tur,
//  odkłada materiały na fabryki i sprzęt, korzysta z chwili, gdy przeciwnik walczy gdzie indziej; charakter przywódcy widać w wydatkach
//  Podgląd zbrojeń dla gracza (Z.podgladZbrojen). Zakupy: js/ai.js (zbrojenia), plan wydatków: js/ai-rozwoj.js. Objaśnienia: js/opisy.js.
//  Stan: stan.zbrH = { państwo: [siła w kolejnych turach, najwyżej „pamiec”] }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { ogr } = W;
  const F = Z.ZASADY.wyscig = {
    pamiec: 5, tury: 3,                    // wzrost liczony z tylu tur
    skok: 0.35, skokMin: 1.5,              // taki wzrost siły w „tury” tur budzi sąsiadów
    relacje: 3, pokaz: 8,                  // tyle relacji traci zbrojący się u słabszych sąsiadów (raz na „coIle” tur); ile państw w podglądzie
    coIle: 4,
    grozba: [[40, 0.4], [0, 0.75], [-35, 1.05], [-101, 1.25]]   // relacje od … = jak groźna jest armia sąsiada (1 = cała)
  };
  const naz = (stan, n) => stan.narody[n].nazwa, moce = stan => Object.keys(stan.narody).filter(n => stan.narody[n].zyje && Z.mocarstwo(stan, n));

  // siła wojska „tury” tur temu i zmiana
  Z.trendZbrojen = function (stan, n) { const h = (stan.zbrH || {})[n], teraz = Z.silaWojska(stan, n); if (!h || h.length < 2) return { teraz, bylo: teraz, zmiana: 0 }; const bylo = h[Math.max(0, h.length - 1 - F.tury)]; return { teraz, bylo, zmiana: Math.round((teraz - bylo) * 10) / 10 }; };
  Z.gwaltownieZbroi = (stan, n) => { const t = Z.trendZbrojen(stan, n); return t.zmiana >= F.skokMin && t.zmiana >= t.bylo * F.skok; };
  // państwa, których armie trzeba brać pod uwagę: sąsiedzi (także przez wąskie morze), wrogowie, a dla wyspy – najsilniejsze mocarstwo w zasięgu
  function blisko(stan, n) {
    const s = new Set(Z.sasiedniNarody(stan, n).concat(Z.wrogowie(stan, n)).filter(x => stan.narody[x].zyje && !Z.zalezne(stan, n, x)));
    if (![...s].some(x => Z.mocarstwo(stan, x))) { const x = moce(stan).filter(y => y !== n && Z.zasieg(stan, y, n) !== 'daleko').sort((a, b) => Z.silaWojska(stan, b) - Z.silaWojska(stan, a))[0]; if (x) s.add(x); }
    return [...s];
  }
  // najgroźniejszy sąsiad: { n, sila } – armia razy to, jak bardzo się nie lubią, z doliczonym szybkim wzrostem
  Z.najgrozniejszy = function (stan, n) {
    let naj = null;
    for (const x of blisko(stan, n)) {
      if (Z.wSojuszu(stan, n, x)) continue; const t = Z.trendZbrojen(stan, x), r = Z.relacja(stan, n, x), m = Z.wWojnie(stan, n, x) ? 1.4 : F.grozba.find(q => r >= q[0])[1], sila = (t.teraz + Math.max(0, t.zmiana)) * m;
      if (!naj || sila > naj.sila) naj = { n: x, sila };
    }
    return naj;
  };
  // podgląd dla gracza: sąsiedzi i najsilniejsze mocarstwa – siła, zmiana, stosunek do ciebie
  Z.podgladZbrojen = function (stan, n) {
    const s = new Set(blisko(stan, n)), l = moce(stan).filter(x => x !== n), top = l.slice().sort((a, b) => Z.silaWojska(stan, b) - Z.silaWojska(stan, a)).slice(0, 3), moja = Math.max(0.1, Z.silaWojska(stan, n));
    return l.filter(x => s.has(x) || top.includes(x)).map(x => { const t = Z.trendZbrojen(stan, x); return { n: x, sasiad: s.has(x), sila: t.teraz, zmiana: t.zmiana, bylo: t.bylo, razy: Math.round(t.teraz / moja * 100) / 100, wojna: Z.wrogowie(stan, x).length, szybko: Z.gwaltownieZbroi(stan, x) }; })
      .sort((a, b) => b.sasiad - a.sasiad || b.sila - a.sila).slice(0, F.pokaz);
  };
  Z.haki.runda.push(stan => {
    const h = stan.zbrH = stan.zbrH || {}; for (const n of Object.keys(h)) if (!stan.narody[n].zyje) delete h[n];
    for (const n of moce(stan)) { (h[n] = h[n] || []).push(Math.round(Z.silaWojska(stan, n) * 100) / 100); if (h[n].length > F.pamiec) h[n].shift(); }
    if (stan.misja || stan.runda < 3 || stan.runda % F.coIle) return;
    // kto szybko się zbroi, budzi nieufność słabszych sąsiadów
    for (const n of moce(stan)) if (Z.gwaltownieZbroi(stan, n)) {
      const l = Z.sasiedniNarody(stan, n).filter(x => stan.narody[x].zyje && Z.mocarstwo(stan, x) && !Z.wSojuszu(stan, n, x) && !Z.zalezne(stan, n, x) && Z.silaWojska(stan, x) < Z.silaWojska(stan, n)); if (!l.length) continue;
      for (const x of l) Z.zmienRelacje(stan, x, n, -F.relacje);
      if (stan.narody[n].gracz === 'czlowiek') stan.narody[n].raport.push(`🛡️ Sąsiedzi widzą twoje zbrojenia i też się zbroją: ${l.map(x => naz(stan, x)).join(', ')}.`);
    }
  });
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    if (!Z.mocarstwo(stan, n)) return; const x = Z.podgladZbrojen(stan, n).find(q => q.sasiad && q.szybko && q.razy > 0.8 && !Z.wSojuszu(stan, n, q.n));
    if (x) dodaj({ id: 'zbr' + x.n, w: 71, t: `${naz(stan, x.n)} szybko się zbroi (+${Z.liczba(x.zmiana, 1)} w ${F.tury} tury).`, okno: 'dowodztwo:zbrojenia' });
  });

  // ---- Charakter przywódcy widać w wydatkach: mnożniki części dochodu na wojsko, rozwój, wpływy i ekspansję; atak = chęć do wojen --------------
  Z.STYL_CHARAKTERU = {
    zdobywca:  { wojsko: 1.5, rozwoj: 0.9, wplywy: 0.7, ekspansja: 0.9, atak: 1.8 },
    kupiec:    { wojsko: 0.75, rozwoj: 1.15, wplywy: 1, ekspansja: 1.5, atak: 0.4 },
    dyplomata: { wojsko: 0.8, rozwoj: 1, wplywy: 1.6, ekspansja: 1, atak: 0.4 },
    strateg:   { wojsko: 1.15, rozwoj: 1, wplywy: 1, ekspansja: 1.1, atak: 1.2 },
    msciwy:    { wojsko: 1.25, rozwoj: 0.95, wplywy: 0.9, ekspansja: 0.9, atak: 1.3 },
    samotnik:  { wojsko: 1.2, rozwoj: 1.1, wplywy: 0.5, ekspansja: 0.8, atak: 0.6 },
    honorowy:  { wojsko: 1, rozwoj: 1.05, wplywy: 1.1, ekspansja: 1, atak: 0.7 },
    kaprysny:  { wojsko: 1, rozwoj: 1, wplywy: 1, ekspansja: 1.2, atak: 1 }
  };
  Z.stylCharakteru = (stan, n) => Z.STYL_CHARAKTERU[stan.narody[n].os] || {};

  WP.gdyAI.push(AI => {
    // ile razy mocniej (0,5–3) mocarstwo zbroi się niż w spokojnych czasach: siła najgroźniejszego sąsiada do własnej
    AI.potrzebaZbrojen = function (stan, n) {
      const S = AI.styl(stan), x = Z.najgrozniejszy(stan, n); if (!x) return 0.7;
      return ogr(x.sila * S.miara / Math.max(0.3, Z.silaWojska(stan, n)), 0.5, 3);
    };
    // armia mniejsza, niż każe najgroźniejszy sąsiad: kupuje sprzęt bez oglądania się na zwykły cel
    AI.zaSlaby = (stan, n) => { const x = Z.najgrozniejszy(stan, n); return !!x && Z.silaWojska(stan, n) < x.sila * AI.styl(stan).miara; };
    // materiały odłożone dla wojska: na najbliższą brakującą fabrykę i bieżące zamówienia
    AI.materialyWojska = function (stan, n) {
      const N = stan.narody[n], w = { stal: 2 }, f = Z.FABRYKI.filter(t => !N.bud[t] && !N.budowy.some(b => b.typ === t) && (t !== 'stoczniaWoj' || N.bud.port) && Z.BUDYNKI[t].koszt < 60)[0];
      if (f) for (const [s, q] of Object.entries(Z.kosztBudowy(stan, n, f, 'budowa').sur || {})) w[s] = Math.max(w[s] || 0, q);
      return w;
    };
    // czy przeciwnik ma związane ręce: walczy z kimś innym
    AI.zajety = (stan, n, x) => Z.wrogowie(stan, x).some(y => y !== n && Z.silaWojska(stan, y) > 0.3 * Z.silaWojska(stan, x));
    // wspólny atak na silnego sąsiada, którego nikt nie pokona sam: umawia chętnych na jedną turę (js/sztab.js)
    const stare = AI.dowodzenie;
    AI.dowodzenie = function (stan, n, N) {
      stare(stan, n, N); if (!Z.mocarstwo(stan, n) || stan.misja || stan.runda < 8 || Z.wrogowie(stan, n).length || N.przyg || Z.terminy(stan, n).length) return;
      const at = AI.styl(stan).atak * (Z.stylCharakteru(stan, n).atak || 1); if (W.los(stan) >= 0.07 * at) return;
      const moja = Z.silaWojska(stan, n), x = Z.sasiedniNarody(stan, n).filter(y => Z.mocarstwo(stan, y) && !Z.ochronaStartu(stan, y) && Z.relacja(stan, n, y) < -10 && Z.silaWojska(stan, y) > moja * 0.7 && !Z.bladTerminu(stan, n, y, 2)).sort((a, b) => Z.silaWojska(stan, b) - Z.silaWojska(stan, a))[0]; if (!x) return;
      const z = Z.chetniDoTerminu(stan, n, x).filter(y => Z.mocarstwo(stan, y)).slice(0, 3);
      if (z.length && moja + z.reduce((a, y) => a + Z.silaWojska(stan, y), 0) > 1.5 * Z.silaKoalicji(stan, x, n)) Z.akcja(stan, n, { typ: 'sztab', co: 'termin', cel: x, z, za: 2 });
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
