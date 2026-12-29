// ============================================================================
//  MOCARSTWA – ekspansja: budynki na wolnych polach (plantacja kauczuku, port, baza wojskowa, radar, kurort…)
//  Ile pól ma miejsce: S.pola w js/ekspansja-dane.js. Podstawa: js/ekspansja.js. Okno: js/okno-ekspansji-pola.js. Objaśnienia: js/opisy.js.
//  Stan: stan.eks.s[sektor].bud = [{ t: rodzaj, n: właściciel, p: poziom, za: tury do końca prac (0 = gotowe) }]; w czasie rozbudowy działa poprzedni poziom
//  Baza wojskowa wzmacnia wojsko w walkach do kilku tysięcy km od niej, radar pomaga tarczy antyrakietowej, port liczy się w akwenie.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, X = Z.EKS, E = Z.ZASADY.ekspansja, { zaokr, los } = W;
  const F = E.pola = {
    moc: [0, 1, 1.8, 2.8], koszt: [0, 8, 11, 16], tury: [0, 1, 2, 2], zwrot: 7,   // zwrot: po tylu turach zwraca się budynek zarobkowy
    baza: { km: [0, 1000, 1500, 2500], sila: [0, 0.08, 0.14, 0.2], obrona: 0.12 },   // obrona = o ile trudniejszy desant za poziom
    radar: { tarcza: [0, 0.05, 0.08, 0.12], max: 0.2 }, port: 0.5,   // port: ile daje siły w akwenie za poziom
    zaklad: [0, 0.3, 0.5, 0.8]   // zakład wydobywczy: o ile więcej surowców daje miejsce
  };
  const zdatne = S => !S.tylkoWyprawa, rok = stan => Z.scen(stan).rok;
  // gdzie = na jakich miejscach; kor = korzyści poziomu 1; zysk: true = resztę ceny zwraca w pieniądzach; sur = materiały na poziom
  Z.POLA_EKS = {
    plantacja:   { nazwa: 'Plantacja kauczuku', ikona: '🌴', koszt: 1, zysk: true, gdzie: S => S.o === 'wyspy' || !!S.las, kor: { sur: { kauczuk: 0.35 } } },
    przetwornia: { nazwa: 'Przetwórnia ryb', ikona: '🐟', koszt: 0.9, zysk: true, gdzie: S => S.o === 'wyspy' || !!S.lowisko, kor: { sur: { zywnosc: 0.4 } } },
    kurort:      { nazwa: 'Kurort', ikona: '🏖️', koszt: 1.3, zysk: true, gdzie: S => S.o === 'wyspy' || !!S.gora, kor: { mod: { poparcie: 0.12 } } },
    port:        { nazwa: 'Port', ikona: '⚓', koszt: 1.2, gdzie: S => S.o === 'wyspy' || !!S.przejscie || !!S.szlakN || !!S.lowisko || S.znak === 'dno' && !S.dno, kor: { mod: { kontrakty: 0.02, podatki: 0.01, sila_flota: 0.015 } } },
    baza:        { nazwa: 'Baza wojskowa', ikona: '🪖', koszt: 1.6, gdzie: S => S.o === 'wyspy' || !!S.przejscie || !!S.gora || !!S.pustynia || !!S.trasa || !!S.tama || (S.o === 'arktyka' && !S.badania), kor: {} },
    radar:       { nazwa: 'Stacja radarowa', ikona: '📡', koszt: 1.3, od: 1936, gdzie: S => S.o === 'wyspy' || !!S.radar || !!S.gora || !!S.stacja || !!S.wyciek && S.o === 'oceany', kor: { mod: { zwiad: 0.012 } } },
    zaklad:      { nazwa: 'Zakład wydobywczy', ikona: '⛏️', koszt: 1.4, dopasuj: true, gdzie: S => S.o === 'arktyka' || S.o === 'antarktyda' || !!S.wyciek || !!S.dno || !!S.znak && S.znak === 'dno' || !!S.pustynia && S.znak === 'rzadkie' || !!S.gora || !!S.las || !!S.ksiezyc, kor: {} },
    laboratorium: { nazwa: 'Laboratorium terenowe', ikona: '🔬', koszt: 1.3, gdzie: S => S.o === 'antarktyda' || S.o === 'kosmos' || !!S.badania || !!S.las || !!S.dno, kor: { mod: { nauka: 0.05 } } },
    celny:       { nazwa: 'Skład celny', ikona: '🏦', koszt: 1.5, zysk: true, zwrot: 5.5, gdzie: S => S.o === 'kanaly', kor: { mod: { podatki: 0.005 } } },
    prad:        { nazwa: 'Blok energetyczny', ikona: '⚡', koszt: 1.2, gdzie: S => !!S.tama || S.znak === 'slonce' || S.znak === 'platforma', kor: { mod: { prad: 0.06, podatki: 0.008 } } },
    telegraf:    { nazwa: 'Centrala telegraficzna', ikona: '📠', koszt: 1.1, zysk: true, dopoki: 1999, gdzie: S => !!S.kabel, kor: { mod: { zwiad: 0.01 } } },
    serwery:     { nazwa: 'Hala serwerów', ikona: '💾', koszt: 1.3, zysk: true, od: 2000, gdzie: S => S.o === 'cyber' || !!S.kabel, kor: { sur: { dane: 0.35 } }, elektronika: true },
    obrona:      { nazwa: 'Centrum obrony sieci', ikona: '🛡️', koszt: 1.2, od: 2000, gdzie: S => S.o === 'cyber' || !!S.kabel, kor: { mod: { siecObr: 0.05, cyber: 0.04 } }, elektronika: true }
  };
  // stały dochód budynków zarobkowych: tyle, żeby się zwróciły (surowce specjalne są ponad to)
  for (const B of Object.values(Z.POLA_EKS)) if (B.zysk) {
    const wart = Object.entries(B.kor.sur || {}).reduce((a, [s, q]) => a + (Z.SUROWCE[s].spec ? 0 : q * Z.SUROWCE[s].cena), 0) + 60 * ((B.kor.mod || {}).podatki || 0);
    B.kor.kasa = Math.max(0.1, Math.round((F.koszt[1] * B.koszt / (B.zwrot || F.zwrot) - wart) * 10) / 10);
  }
  const zle = blad => ({ ok: false, blad }), wl = (o, k) => Object.hasOwn(o, k || ''), raport = (N, t) => { if (N.gracz === 'czlowiek') N.raport.push(t); };
  const sek = (stan, id) => ((stan.eks || {}).s || {})[id] || null, NIC = [];

  // ---- Odczyt ------------------------------------------------------------------------------------------------------------------
  Z.budynkiPola = (stan, id) => (sek(stan, id) || {}).bud || NIC;
  Z.budynekPola = (stan, n, id, t) => Z.budynkiPola(stan, id).find(b => b.n === n && b.t === t) || null;
  const czynny = b => (b ? b.p - (b.za ? 1 : 0) : 0);
  Z.poziomPola = (stan, n, id, t) => czynny(Z.budynekPola(stan, n, id, t));
  Z.wolnePola = (stan, id) => Math.max(0, (Z.SEKTORY[id].pola || 0) - Z.budynkiPola(stan, id).length);
  // ile pól może zająć jedno mocarstwo: tyle, ile ma poziom placówki, prowadzący o jedno więcej
  Z.limitPol = (stan, n, id) => { const p = Z.poziomPlacowki(stan, n, id); return p ? Math.min(Z.SEKTORY[id].pola || 0, p + (Z.prowadzi(stan, id) === n ? 1 : 0)) : 0; };
  Z.rodzajePola = (stan, id) => { const S = Z.SEKTORY[id]; return zdatne(S) && S.pola ? Object.keys(Z.POLA_EKS).filter(t => Z.POLA_EKS[t].gdzie(S) && rok(stan) >= (Z.POLA_EKS[t].od || 0) && rok(stan) <= (Z.POLA_EKS[t].dopoki || 9999)) : []; };
  // mnożnik zdolności państwa (Indonezja: plantacje i bazy na wyspach)
  Z.premiaPola = (stan, n, id, t) => (t === 'plantacja' || t === 'baza' ? X.zdolnosc(stan, n, Z.SEKTORY[id]).bud || 1 : 1);
  // korzyści budynku na podanym poziomie, razem ze zdolnością państwa
  Z.korzyscPola = function (stan, n, id, t, p) {
    const B = Z.POLA_EKS[t], S = Z.SEKTORY[id], m = F.moc[p] * Z.premiaPola(stan, n, id, t), razy = (o, x) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, Math.round(v * x * 10000) / 10000]));
    if (B.dopasuj) {   // zakład wydobywczy: część surowców tego miejsca (na Antarktydzie także spod lodu, jeśli wolno)
      const pod = S.korSur ? razy(S.korSur, Z.wydobycieAntarktydy(stan, n)) : {}, sur = {}; for (const o of [S.kor.sur || {}, pod]) for (const [s, q] of Object.entries(o)) if (q) sur[s] = Math.round(((sur[s] || 0) + q * F.zaklad[p]) * 100) / 100;
      return { sur: razy(sur, X.zdolnosc(stan, n, S).sur || 1) };
    }
    return { mod: razy(B.kor.mod, m), sur: razy(B.kor.sur, m), kasa: (B.kor.kasa || 0) * m };
  };
  // zasięg i siła bazy wojskowej na danym poziomie
  Z.danePola = (stan, n, id, t, p) => (t === 'baza' && p ? { km: F.baza.km[p], sila: Math.round(F.baza.sila[p] * Z.premiaPola(stan, n, id, t) * 1000) / 1000 } : null);

  X.korzysci.push((stan, n, dodaj) => {
    for (const id of Object.keys((stan.eks || {}).s || {})) for (const b of Z.budynkiPola(stan, id)) {
      if (b.n !== n) continue; const p = czynny(b); if (!p || Z.impas(stan, id) || (Z.wyciek && Z.wyciek(stan, id) && b.t === 'zaklad') || (Z.przeciety && Z.przeciety(stan, id) && (b.t === 'serwery' || b.t === 'obrona'))) continue;
      if (b.t === 'zaklad' && !X.moc.reduce((a, f) => a * f(stan, n, id, Z.SEKTORY[id]), 1)) continue;   // traktat albo inna blokada wydobycia
      dodaj(Z.korzyscPola(stan, n, id, b.t, p));
    }
  });
  X.silaAkwenu.push((stan, akw, dodaj) => { for (const id of Object.keys((stan.eks || {}).s || {})) if ((Z.SEKTORY[id] || {}).akw === akw) for (const b of Z.budynkiPola(stan, id)) if (b.t === 'port' && czynny(b)) dodaj(b.n, F.port * czynny(b)); });

  // ---- Budowa i rozbiórka ---------------------------------------------------------------------------------------------------------
  Z.surowcePola = (t, p) => (Z.POLA_EKS[t].elektronika ? { elektronika: 0.5 * p } : { cement: 0.5 * p, stal: 0.5 * p });
  Z.cenaPola = function (stan, n, id, t) {
    const p = ((Z.budynekPola(stan, n, id, t) || {}).p || 0) + 1, S = Z.SEKTORY[id]; if (p > 3) return null; const mat = X.licz(stan.narody[n], Z.surowcePola(t, p));
    const m = X.zdolnosc(stan, n, S).cena || 1, wielkosc = Z.POLA_EKS[t].dopasuj ? Math.max(0.6, S.koszt) : 1;   // zakład rośnie razem z bogactwem miejsca
    return { pieniadze: zaokr(X.cena(stan, n, F.koszt[p] * Z.POLA_EKS[t].koszt * wielkosc * m) + mat.doplata), sur: mat.sur, brak: mat.brak, doplata: mat.doplata, tury: F.tury[p], p };
  };
  Z.bladPola = function (stan, n, id, t, bezPieniedzy) {
    const S = Z.SEKTORY[id], N = stan.narody[n]; if (!S || !Z.jestSektor(stan, id)) return 'Nie ma takiego miejsca.'; if (!wl(Z.POLA_EKS, t) || !Z.rodzajePola(stan, id).includes(t)) return 'Tu nie można tego zbudować.'; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.';
    const poz = Z.poziomPlacowki(stan, n, id), b = Z.budynekPola(stan, n, id, t); if (!poz) return 'Najpierw placówka.'; if (Z.impas(stan, id)) return 'Trwa impas.';
    if (b && b.za) return 'Prace już trwają.'; if (b && b.p >= 3) return 'Najwyższy poziom.'; if (b && b.p >= poz) return `Najpierw rozbuduj placówkę (poziom ${b.p + 1}).`;
    if (!b && Z.budynkiPola(stan, id).filter(x => x.n === n).length >= Z.limitPol(stan, n, id)) return Z.limitPol(stan, n, id) >= S.pola ? 'Wszystkie pola są zajęte.' : 'Więcej pól po rozbudowie placówki.'; if (!b && !Z.wolnePola(stan, id)) return 'Nie ma wolnego pola.';
    if (Z.wladzaZamyka) { const z = Z.wladzaZamyka(stan, n, id); if (z) return z; }
    if (Z.budynkiPola(stan, id).some(x => x.n === n && x.za)) return 'W tym miejscu już coś budujesz.'; if (bezPieniedzy) return null; const c = Z.cenaPola(stan, n, id, t).pieniadze; return N.skarb < c ? `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` : null;
  };
  X.akcje.pole = function (stan, n, a, N) {
    const b = Z.bladPola(stan, n, a.s, a.b); if (b) return zle(b); const c = Z.cenaPola(stan, n, a.s, a.b), s = sek(stan, a.s); N.skarb = zaokr(N.skarb - c.pieniadze); X.zabierz(N, c.sur);
    const x = Z.budynekPola(stan, n, a.s, a.b); if (x) { x.p++; x.za = c.tury; } else (s.bud = s.bud || []).push({ t: a.b, n, p: 1, za: c.tury }); stan.eks.v++; X.odswiez(stan, [n]);
    return { ok: true, tekst: `${Z.SEKTORY[a.s].nazwa}: ${Z.POLA_EKS[a.b].nazwa.toLowerCase()}, poziom ${c.p}, gotowe za ${X.tur(c.tury)}.` };
  };
  X.akcje.zburz = function (stan, n, a) {
    const s = sek(stan, a.s), b = s && Z.budynekPola(stan, n, a.s, a.b); if (!b) return zle('Nie masz tu takiego budynku.'); usun(stan, a.s, b); stan.eks.v++; X.odswiez(stan, [n]); return { ok: true, tekst: `${Z.SEKTORY[a.s].nazwa}: pole znów wolne.` };
  };
  function usun(stan, id, b) { const s = sek(stan, id); s.bud = s.bud.filter(x => x !== b); if (!s.bud.length) delete s.bud; }
  // kto stracił placówkę, traci budynki: na wyspie przejmuje je nowy gospodarz, gdzie indziej przepadają
  X.poZmianie.push((stan, id, S) => {
    const s = sek(stan, id); if (!s || !s.bud) return; const nowy = S.jeden && Object.keys(s.p)[0];
    for (const b of s.bud.slice()) if (!s.p[b.n]) { if (nowy && !s.bud.some(x => x.n === nowy && x.t === b.t)) b.n = nowy; else usun(stan, id, b); if (!s.bud) break; }
  });
  Z.haki.tura.push((stan, n, N) => {
    if (!stan.eks) return; let zm = false;
    for (const id of Object.keys(stan.eks.s)) for (const b of Z.budynkiPola(stan, id)) if (b.n === n && b.za && --b.za <= 0) { delete b.za; zm = true; N.licz.polaE = (N.licz.polaE || 0) + 1; raport(N, `🏗️ Gotowe: ${Z.POLA_EKS[b.t].nazwa.toLowerCase()} (${Z.SEKTORY[id].nazwa}), poziom ${b.p}.`); }
    if (zm) { stan.eks.v++; X.odswiez(stan, [n]); }
  });

  // ---- Baza wojskowa: większa siła w walkach do kilku tysięcy km od niej ------------------------------------------------------------
  const pamOdl = {};   // scenariusz → { sektor: { terytorium: km } }
  Z.kmOdMiejsca = function (stan, id, t) {
    const S = Z.SEKTORY[id], T = Z.scen(stan).terytoria[t]; if (!S.p || !T || !T.s) return Infinity; const p = pamOdl[stan.scenariusz] || (pamOdl[stan.scenariusz] = {}), q = p[id] || (p[id] = {});
    return q[t] === undefined ? (q[t] = Math.round(Z.odlegloscSt(S.p, T.s) * 111.2)) : q[t];
  };
  Z.bazyEkspansji = (stan, n) => { const w = []; if (stan.eks) for (const id of Object.keys(stan.eks.s)) { const p = Z.poziomPola(stan, n, id, 'baza'); if (p && Z.SEKTORY[id].p && !Z.impas(stan, id)) w.push(Object.assign({ id, p }, Z.danePola(stan, n, id, 'baza', p))); } return w; };
  // najsilniejsza baza, w której zasięgu leży choć jedna ziemia państwa x
  Z.bazaPrzyKraju = function (stan, n, x) { let naj = null; const l = Z.bazyEkspansji(stan, n); if (!l.length) return null; const ziemie = Z.terytoriaNarodu(stan, x); for (const b of l) if ((!naj || b.sila > naj.sila) && ziemie.some(t => Z.kmOdMiejsca(stan, b.id, t) <= b.km)) naj = b; return naj; };
  // walka toczy się u tego, kto jest w odwrocie: liczy się baza blisko tej ziemi
  Z.premiaBazy = function (stan, n, x) { if (!stan.eks) return 0; const w = Z.wojna(stan, n, x), po = w ? (w.a === n ? w.postep : -w.postep) : 0, u = !w || po > 0 || (po === 0 && w.a === n) ? x : n, b = Z.bazaPrzyKraju(stan, n, u); return b ? b.sila : 0; };
  { const front = Z.mnoznikFrontu, przy = Z.bazaPrzyWrogu, desant = Z.szansaDesantu;
    Z.mnoznikFrontu = (stan, n, x) => { const v = front(stan, n, x); return stan.eks && Z.wWojnie(stan, n, x) ? v * (1 + Z.premiaBazy(stan, n, x)) : v; };
    Z.bazaPrzyWrogu = (stan, n, x) => przy(stan, n, x) || (!!stan.eks && !!Z.bazaPrzyKraju(stan, n, x));
    Z.szansaDesantu = (stan, n, id, cel) => { const p = Z.poziomPola(stan, cel, id, 'baza'), z = desant(stan, n, id, cel); return p ? Math.max(0.05, Math.round((z - F.baza.obrona * p * 0.5) * 100) / 100) : z; }; }

  // ---- Radary: tarcza antyrakietowa -----------------------------------------------------------------------------------------------------
  Z.stacjeOstrzegania = (stan, n) => (stan.eks ? Object.keys(stan.eks.s).filter(id => Z.poziomPola(stan, n, id, 'radar') > 0) : []);
  Z.premiaRadarow = (stan, n) => Math.min(F.radar.max, Z.stacjeOstrzegania(stan, n).reduce((a, id) => a + F.radar.tarcza[Z.poziomPola(stan, n, id, 'radar')], 0));
  { const tarcza = Z.szansaTarczy; Z.szansaTarczy = (stan, cel) => { const t = tarcza(stan, cel); return t > 0 && stan.eks ? Math.min(0.95, t + Z.premiaRadarow(stan, cel)) : t; }; }

  // ---- Stare zapisy: dawna „stacja ostrzegania” to teraz radar poziomu 1 ------------------------------------------------------------------
  { const dostosuj = Z.dostosujZapis; Z.dostosujZapis = stan => { const s = dostosuj(stan); if (s && s.eks && s.narody) for (const [n, N] of Object.entries(s.narody)) if (N.eks && N.eks.rad) { for (const id of N.eks.rad) if (Z.poziomPlacowki(s, n, id) && !Z.budynekPola(s, n, id, 'radar')) (s.eks.s[id].bud = s.eks.s[id].bud || []).push({ t: 'radar', n, p: 1 }); delete N.eks.rad; s.eks.v++; } return s; }; }

  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    if (!stan.eks || !Z.mocarstwo(stan, n) || stan.runda < E.od + 2) return;
    const id = Z.placowkiEkspansji(stan, n).find(x => Z.rodzajePola(stan, x).some(t => !Z.bladPola(stan, n, x, t))); if (id) dodaj({ id: 'pola', w: 40, t: `${Z.SEKTORY[id].nazwa}: wolne pole pod budynek.`, okno: `ekspansja:${Z.SEKTORY[id].o}` });
  });

  // ---- Komputer --------------------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A0) => {
    const waga = (stan, n, N, id, t) => {   // co komu potrzebne: pieniądze i surowce zawsze, bazy i radary dla wojowniczych i zagrożonych
      const wojna = Z.wrogowie(stan, n).length > 0, g = A0.gust(stan, n, 'pole' + t), p = Z.poziomPola(stan, n, id, t);
      const b = { plantacja: N.sur.kauczuk < 4 ? 1.3 : 0.9, przetwornia: 0.7, kurort: 0.9, port: 0.75, baza: 0.35 + (N.agresja || 0) + (wojna ? 0.7 : 0) - 0.25 * Z.bazyEkspansji(stan, n).length, radar: Z.obrona(stan, n, 'tarcza') > 0 ? 0.9 : 0.25, zaklad: 1.2, laboratorium: 0.85, celny: 1.25, prad: 0.8, serwery: 1.05, telegraf: 1.05, obrona: 0.5 }[t] || 0.5;
      return b + 0.5 * g - 0.1 * p;
    };
    (X.ai = X.ai || []).push((stan, n, N, budzet) => {
      if (los(stan) >= 0.55) return; let naj = null, max = 0.55;
      for (const id of Z.placowkiEkspansji(stan, n)) for (const t of Z.rodzajePola(stan, id)) { if (Z.bladPola(stan, n, id, t, true)) continue; const c = Z.cenaPola(stan, n, id, t).pieniadze; if (c > budzet) continue; const w = waga(stan, n, N, id, t) - 0.35 * c / Math.max(1, budzet); if (w > max) { max = w; naj = { id, t }; } }
      if (naj) Z.akcja(stan, n, { typ: 'ekspansja', co: 'pole', s: naj.id, b: naj.t });
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
