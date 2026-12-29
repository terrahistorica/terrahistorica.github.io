// ============================================================================
//  MOCARSTWA – pozytywne wydarzenia: światowe (dla wszystkich mocarstw) i regionowe (dla mocarstw z jednego regionu)
//  Działają w każdym scenariuszu i trybie. Część daje coś od razu, część działa przez kilka tur (pole „tury”).
//  Wydarzenie: { ikona, t: tytuł, od / do: lata (bez nich – zawsze), tury, mod: skutki na „tury” tur (klucze jak Z.SKUTKI),
//                daj: skutki od razu (jak w decyzjach, js/rywale.js: kasa = część podatków z tury, pop, bad, zol, sur),
//                ceny: { surowiec: zmiana }, rel: relacje między objętymi mocarstwami }
//  Świat: stan.wd = { s: tura następnego światowego, r: tura następnego regionowego, byly: [id], reg: [ostatnie regiony],
//                     t: [trwające: { id, sw, kto: [państwa], gdzie, od, do }], h: [historia: { id, sw, gdzie, r }] }
//  Okno: Dyplomacja → Wydarzenia (js/okno-rywali.js). Objaśnienia: js/opisy.js.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, { wpis } = W, { cena, skutki } = Z.narzedziaEpoki;
  // co ile tur (od–do, losowo), pierwsze wydarzenie najwcześniej w turze „start”
  const F = Z.ZASADY.dobreWydarzenia = { wl: true, swiat: { co: [5, 9], start: [4, 8] }, region: { co: [3, 5], start: [2, 5] }, pamiec: 8, historia: 12 };

  Z.DOBRE_SWIAT = {
    handel:    { ikona: '🚢', t: 'Rozkwit światowego handlu', tury: 4, mod: { podatki: 0.05 } },
    energia:   { ikona: '🛢️', t: 'Tania energia', tury: 5, ceny: { ropa: -0.25, gaz: -0.25, wegiel: -0.2 } },
    metale:    { ikona: '⛓️', t: 'Tanie metale', tury: 5, ceny: { zelazo: -0.2, stal: -0.2, aluminium: -0.2 } },
    plony:     { ikona: '🌾', t: 'Złoty rok rolnictwa', tury: 4, daj: { sur: { zywnosc: 3 } }, ceny: { zywnosc: -0.25 } },
    odwilz:    { ikona: '🕊️', t: 'Odprężenie na świecie', rel: 5 },
    kongres:   { ikona: '🔬', t: 'Wielki kongres naukowy', daj: { bad: 12 } },
    wystawa:   { ikona: '🎡', t: 'Wystawa światowa', daj: { kasa: 0.4, pop: 0.2 } },
    podroze:   { ikona: '🧳', t: 'Moda na podróże', tury: 4, mod: { podatki: 0.03, poparcie: 0.1 } },
    medycyna:  { ikona: '💊', t: 'Postęp w medycynie', tury: 5, mod: { ludnosc: 0.4 } },
    maszyny:   { ikona: '🏗️', t: 'Nowe maszyny budowlane', tury: 5, mod: { budowa: 0.08 } },
    transport: { ikona: '⚓', t: 'Tani transport morski', tury: 5, mod: { kontrakty: 0.1 } },
    przemysl:  { ikona: '🏭', t: 'Boom w przemyśle', tury: 4, mod: { pkb: 0.04 } },
    nadzieja:  { ikona: '🌅', t: 'Fala optymizmu', daj: { pop: 0.4 } },
    radio:     { ikona: '📻', t: 'Radio trafia pod strzechy', od: 1920, do: 1959, tury: 4, mod: { nauka: 0.15, wplywy: 0.08 } },
    kosmos:    { ikona: '🚀', t: 'Entuzjazm po locie w kosmos', od: 1957, tury: 4, mod: { nauka: 0.2 }, daj: { bad: 6 } },
    siec:      { ikona: '💻', t: 'Cyfrowa rewolucja', od: 1995, tury: 4, mod: { pkb: 0.05 } },
    zielona:   { ikona: '🔋', t: 'Przełom w magazynach energii', od: 2000, tury: 5, mod: { zuzycie: -0.2 } }
  };
  Z.DOBRE_REGION = {
    zniwa:     { ikona: '🌽', t: 'Rekordowe żniwa', daj: { sur: { zywnosc: 6 } } },
    turysci:   { ikona: '🏖️', t: 'Najazd turystów', tury: 4, mod: { podatki: 0.06 } },
    inwestorzy: { ikona: '💼', t: 'Napływ inwestorów', daj: { kasa: 0.6 } },
    zloza:     { ikona: '⛏️', t: 'Nowe żyły w kopalniach', tury: 5, mod: { zloza: 0.2 } },
    rynek:     { ikona: '🤝', t: 'Wspólny rynek', tury: 5, mod: { kontrakty: 0.12 }, rel: 5 },
    szczyt:    { ikona: '🕊️', t: 'Regionalny szczyt pokoju', rel: 10, daj: { pop: 0.2 } },
    festiwal:  { ikona: '🎭', t: 'Wielki festiwal kultury', daj: { pop: 0.6 } },
    narodziny: { ikona: '👶', t: 'Dużo narodzin', tury: 5, mod: { ludnosc: 0.6 } },
    drogi:     { ikona: '🛣️', t: 'Wielki program budowy dróg', tury: 4, mod: { budowa: 0.12 } },
    uczelnie:  { ikona: '🎓', t: 'Sieć uczelni', tury: 4, mod: { nauka: 0.25 } },
    badania:   { ikona: '🧪', t: 'Wspólne badania', daj: { bad: 14 } },
    zaciag:    { ikona: '🪖', t: 'Zapał ochotników', daj: { zol: 0.5 } },
    zima:      { ikona: '🌤️', t: 'Łagodna zima', tury: 3, mod: { zuzycie: -0.25 } },
    targi:     { ikona: '🏬', t: 'Targi przemysłowe', tury: 4, mod: { pkb: 0.06 } },
    sport:     { ikona: '🏆', t: 'Sukcesy sportowców', tury: 4, mod: { wplywy: 0.12 }, daj: { pop: 0.3 } },
    dyplomaci: { ikona: '🌐', t: 'Nowe otwarcie w dyplomacji', tury: 5, mod: { dyplo: 0.2 } },
    nadwyzka:  { ikona: '🛢️', t: 'Nadwyżka surowców', daj: { sur: { ropa: 3, gaz: 3 } } },
    cyfrowy:   { ikona: '📶', t: 'Szybki internet w każdym mieście', od: 2005, tury: 4, mod: { pkb: 0.04, nauka: 0.1 } }
  };
  const lista = sw => (sw ? Z.DOBRE_SWIAT : Z.DOBRE_REGION);
  Z.dobreWydarzenie = x => lista(x.sw)[x.id] || null;

  const los = W.ciag('losWd', 0x71C94E35);
  const moc = stan => Object.keys(stan.narody).filter(n => stan.narody[n].zyje && Z.mocarstwo(stan, n)).sort();
  const wez = (stan, l) => l[Math.floor(los(stan) * l.length)], miedzy = (stan, [a, b]) => a + Math.floor(los(stan) * (b - a + 1));
  const tur = x => `${x} ${x === 1 ? 'turę' : x % 10 >= 2 && x % 10 <= 4 && (x % 100 < 12 || x % 100 > 14) ? 'tury' : 'tur'}`;
  const dane = stan => stan.wd || (stan.wd = { s: stan.runda - 1 + miedzy(stan, F.swiat.start), r: stan.runda - 1 + miedzy(stan, F.region.start), byly: [], reg: [], t: [], h: [] });

  // teksty skutków: [{ t, dobry }] – kwoty zależą od państwa n
  Z.opisDobrego = function (stan, n, X) {
    const w = X.daj ? Z.opisDecyzji(stan, n, X.daj) : [];
    if (X.rel) w.push({ t: `relacje między tymi mocarstwami +${X.rel}`, dobry: true });
    for (const [s, v] of Object.entries(X.ceny || {})) w.push({ t: `${Z.SUROWCE[s].nazwa.toLowerCase()} −${Math.round(-v * 100)}% ceny`, dobry: true });
    return w.concat(X.mod ? Z.opisSkutkow(X.mod) : []);
  };
  // to samo bez państwa (dziennik, objaśnienia): pieniądze jako część podatków
  Z.opisDobregoOgolny = function (stan, X) {
    const D = X.daj || {}, w = [], pr = x => `${Math.round(x * 100)}%`;
    if (D.kasa) w.push(`pieniądze: ${pr(D.kasa)} podatków z tury`); if (D.pop) w.push(`poparcie +${Math.round(D.pop * 50) / 10}%`.replace('.', ',')); if (D.bad) w.push(`${D.bad} punktów badań`);
    if (D.zol) w.push(`+${Math.round(D.zol * Z.DZIALY.wojsko.jedn.krok)} tys. żołnierzy`); for (const [s, q] of Object.entries(D.sur || {})) w.push(`${Z.SUROWCE[s].nazwa.toLowerCase()} +${Z.ilosc(s, q)}`);
    if (X.rel) w.push(`relacje +${X.rel}`); for (const [s, v] of Object.entries(X.ceny || {})) w.push(`${Z.SUROWCE[s].nazwa.toLowerCase()} −${pr(-v)} ceny`);
    return w.concat(X.mod ? Z.opisSkutkow(X.mod).map(x => x.t) : []).join(', ') + (X.tury ? ` (${tur(X.tury)})` : '');
  };
  Z.wydarzenieMozliwe = (stan, X) => (!X.od || stan.rok >= X.od) && (!X.do || stan.rok <= X.do);

  // regiony z mocarstwami: { klucz, gdzie, kto }. Gdy jest tylko jeden (tryb kontynentu, małe mapy) – mocarstwo i jego sąsiedzi
  Z.regionyWydarzen = function (stan) {
    const l = moc(stan), w = {};
    for (const n of l) { const r = Z.region(stan, n); (w[r] = w[r] || []).push(n); }
    const reg = Object.entries(w).map(([r, kto]) => ({ klucz: r, gdzie: Z.REGIONY[r], kto }));
    if (reg.length > 1) return reg;
    return l.map(n => ({ klucz: n, gdzie: `${stan.narody[n].nazwa} i sąsiedzi`, kto: [n].concat(Z.sasiedniNarody(stan, n).filter(x => l.includes(x))) }));
  };

  Z.uruchomDobre = function (stan, sw, id, R) {
    const X = lista(sw)[id], E = dane(stan), kto = (R ? R.kto : moc(stan)).slice();
    for (const n of kto) if (X.daj) skutki(stan, n, X.daj);
    if (X.rel) kto.forEach((a, i) => kto.slice(i + 1).forEach(b => { if (!Z.wWojnie(stan, a, b)) Z.zmienRelacje(stan, a, b, X.rel); }));
    for (const [s, v] of Object.entries(X.ceny || {})) cena(stan, s, v, X.tury);
    if (X.tury) E.t.push({ id, sw: sw ? 1 : 0, kto, gdzie: R ? R.gdzie : '', od: stan.runda, do: stan.runda + X.tury - 1 });
    if (X.mod) for (const n of kto) { Z.przeliczKraj(stan, n); W.synchronizuj(stan, n); }
    E.h = [{ id, sw: sw ? 1 : 0, gdzie: R ? R.gdzie : '', r: stan.runda }].concat(E.h).slice(0, F.historia);
    wpis(stan, `${X.ikona} ${R ? R.gdzie : 'Cały świat'}: ${X.t}. ${Z.opisDobregoOgolny(stan, X)}.`, 'info', kto);
    const d = stan.dziennik[stan.dziennik.length - 1]; if (d && d.nr === stan.dziennikNr) d.ep = 1;   // w raporcie tury: część „Wydarzenia”
  };
  const trwa = (stan, n) => ((stan.wd || {}).t || []).filter(x => x.do >= stan.runda && x.od <= stan.runda && (!n || x.kto.includes(n)));
  Z.trwajaceDobre = trwa;

  Z.haki.runda.push(stan => {
    if (!F.wl) return;
    const E = dane(stan), stare = E.t.filter(x => x.do < stan.runda);
    if (stare.length) { E.t = E.t.filter(x => x.do >= stan.runda); for (const x of stare) if (lista(x.sw)[x.id] && lista(x.sw)[x.id].mod) for (const n of x.kto) if (stan.narody[n].zyje) { Z.przeliczKraj(stan, n); W.synchronizuj(stan, n); } }
    const losuj = sw => { const l = Object.keys(lista(sw)).filter(id => Z.wydarzenieMozliwe(stan, lista(sw)[id]) && !E.byly.includes(id) && !E.t.some(x => x.id === id)); const id = l.length ? wez(stan, l) : null; if (id) E.byly = E.byly.concat(id).slice(-F.pamiec * 2); return id; };
    if (stan.runda >= E.s) { const id = losuj(true); if (id) Z.uruchomDobre(stan, true, id); E.s = stan.runda + miedzy(stan, F.swiat.co); }
    if (stan.runda >= E.r) {
      // region, który najdłużej czekał, ma pierwszeństwo: losuje się spośród tych, których nie było ostatnio
      const l = Z.regionyWydarzen(stan), dalej = l.filter(x => !E.reg.includes(x.klucz)), R = l.length ? wez(stan, dalej.length ? dalej : l) : null, id = R && losuj(false);
      if (id) { Z.uruchomDobre(stan, false, id, R); E.reg = E.reg.concat(R.klucz).slice(-Math.max(1, Math.floor(l.length / 2))); }
      E.r = stan.runda + miedzy(stan, F.region.co);
    }
  });
  // skutki, które trwają kilka tur
  Z.haki.kraj.push((stan, n, dodaj) => { for (const x of trwa(stan, n)) { const X = lista(x.sw)[x.id]; if (X && X.mod) dodaj(`${X.t} (do tury ${x.do})`, {}, X.mod); } });
})(typeof window !== 'undefined' ? window : globalThis);
