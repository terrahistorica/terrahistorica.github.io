// ============================================================================
//  MOCARSTWA – ekspansja na oceanach: łowiska, platformy, wiatraki, kable, kopalnie dna, patrole floty, piraci, incydenty, traktaty
//  Sektory: js/ekspansja-dane.js, wspólne zasady: js/ekspansja.js, okno: js/okno-ekspansji-obszary.js. Objaśnienia: js/opisy.js.
//  Stan: stan.eks.low = { łowisko: zasób 0–100 }, stan.eks.pir = { akwen: tura pojawienia się piratów }, stan.eks.s[sektor].prz = do której tury kabel jest przecięty,
//        N.eks.pat = akwen patrolowany przez flotę, N.eks.osz = [łowiska z oszczędnymi połowami], N.eks.cicho = [traktaty łamane po cichu], N.eks.sabK = tura przecięcia kabla
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, X = Z.EKS, E = Z.ZASADY.ekspansja, { zaokr, ogr, wpis, los } = W;
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, raport = (N, t) => { if (N.gracz === 'czlowiek') N.raport.push(t); };
  const O = E.oceany = {
    lowisko: { odnowa: 7, presja: 2.4, inni: 0.5, oszMoc: 0.65, oszPresja: 0.4, min: 15 },
    kabel: { koszt: 9, szansa: 0.65, wykrycie: 0.45, tury: 4, relacje: 15, przerwa: 3 },
    sztuczna: { relacje: 10, zasieg: 16 },
    patrol: { koszt: 3, paliwo: 1, progi: [1, 12, 40], sila: [0, 0.5, 1, 1.5] },   // progi = liczba okrętów
    piraci: { szansa: 0.05, gosp: 0.2, drozej: 0.04, czas: 10, koszt: 7, paliwo: 1, nagroda: 14, relacje: 4 },
    incydent: { szansa: 0.05, od: 6, relacje: 25 },
    traktat: { wykrycie: 0.07, relacje: 6, kara: 14, lowisko: 0.5 }
  };
  const rok = stan => Z.scen(stan).rok;

  // ---- Traktaty: zakaz działania w sektorach; kto łamie po cichu, ryzykuje wykrycie ----------------------------------------
  // Z.TRAKTATY[id] = { nazwa, obejmuje: S => czy sektor, trwa: stan => czy obowiązuje, lagodny: true = placówki wolno stawiać (zakaz tylko części korzyści), wykryto(stan, n) }
  Z.TRAKTATY = { dno: { nazwa: 'Zakaz kopania na dnie oceanów', obejmuje: S => !!S.dno, trwa: stan => !!Z.uchwala(stan, 'dno') } };
  Z.zakazTraktatu = (stan, id) => { const S = Z.SEKTORY[id]; return Object.keys(Z.TRAKTATY).find(t => !Z.TRAKTATY[t].lagodny && Z.TRAKTATY[t].obejmuje(S, id) && Z.TRAKTATY[t].trwa(stan)) || null; };
  Z.lamieCicho = (stan, n, t) => (((stan.narody[n] || {}).eks || {}).cicho || []).includes(t);
  X.dostep.push((stan, n, id, S, co) => { const t = co === 'placowka' && Z.zakazTraktatu(stan, id); return t && !Z.lamieCicho(stan, n, t) ? `${Z.TRAKTATY[t].nazwa}.` : null; });
  X.moc.push((stan, n, id) => { const t = Z.zakazTraktatu(stan, id); return t && !Z.lamieCicho(stan, n, t) ? 0 : 1; });
  X.akcje.cicho = function (stan, n, a, N) {   // przełącznik: łamię po cichu / przestrzegam
    const T = Object.hasOwn(Z.TRAKTATY, a.t || '') && Z.TRAKTATY[a.t]; if (!T) return zle('Nieznany traktat.'); if (!Z.mocarstwo(stan, n)) return zle('Tylko dla mocarstw.');
    const M0 = X.moje(N), l = M0.cicho || [], lamal = l.includes(a.t); if (!lamal && !T.trwa(stan)) return zle('Ten traktat teraz nie obowiązuje.');
    M0.cicho = lamal ? l.filter(x => x !== a.t) : l.concat(a.t); stan.eks.v++; X.odswiez(stan, [n]); return { ok: true, tekst: lamal ? `Przestrzegasz: ${T.nazwa.toLowerCase()}.` : `Łamiesz po cichu: ${T.nazwa.toLowerCase()}.` };
  };
  X.runda.push((stan, moc) => {
    for (const n of moc) for (const t of ((stan.narody[n].eks || {}).cicho || []).slice()) {
      const T = Z.TRAKTATY[t], N = stan.narody[n]; if (!T || !T.trwa(stan)) { N.eks.cicho = N.eks.cicho.filter(x => x !== t); stan.eks.v++; X.odswiez(stan, [n]); continue; }
      const l = Z.placowkiEkspansji(stan, n).filter(id => T.obejmuje(Z.SEKTORY[id], id) && (T.lagodny || !Z.SEKTORY[id].badania)); if (!l.length || los(stan) >= O.traktat.wykrycie * l.length) continue;
      const id = l[Math.floor(los(stan) * l.length)], c = Math.min(Math.max(0, N.skarb), X.cena(stan, n, O.traktat.kara)); N.skarb = zaokr(N.skarb - c); N.eks.cicho = N.eks.cicho.filter(x => x !== t); if (T.wykryto) T.wykryto(stan, n);
      for (const x of moc) if (x !== n) Z.zmienRelacje(stan, n, x, -O.traktat.relacje);
      X.zmien(stan, id, s => { if (s.p[n] && --s.p[n][0] <= 0) delete s.p[n]; });
      wpis(stan, `📜 ⚠ ${N.nazwa} łamie traktat: ${T.nazwa.toLowerCase()} (${Z.SEKTORY[id].nazwa}).`, 'wazne', moc.slice()); raport(N, `📜 ⚠ Wykryto łamanie traktatu: kara ${Z.kasa(c)}, ${Z.SEKTORY[id].nazwa} poziom niżej.`);
    }
  });
  WP.TEMATY.dno = { nazwa: 'Zakaz kopania na dnie oceanów', opis: 'kopalnie na dnie stoją; kto kopie po cichu, ryzykuje karę', gdy: stan => rok(stan) >= 1960 && !!stan.eks };
  WP.TEMATY.lowiska = { nazwa: 'Ochrona łowisk', opis: 'ryby odnawiają się szybciej, połowy mniejsze o jedną trzecią', gdy: stan => !!stan.eks };
  WP.zdania = Object.assign(WP.zdania || {}, {
    dno: (stan, n) => (Z.placowkiEkspansji(stan, n).some(id => Z.SEKTORY[id].dno) ? 'przeciw' : WP.skrot(stan, n, 'dno') / 4294967296 < 0.7 ? 'za' : 'przeciw'),
    lowiska: (stan, n) => (Z.placowkiEkspansji(stan, n).some(id => Z.SEKTORY[id].lowisko && Z.zasobLowiska(stan, id) > 55) ? 'przeciw' : 'za')
  });

  // ---- Łowiska: łowią wszyscy, którzy tam są; za dużo statków = ryb coraz mniej -------------------------------------------------
  Z.zasobLowiska = (stan, id) => { const z = ((stan.eks || {}).low || {})[id]; return z === undefined ? 100 : z; };
  Z.oszczednePolowy = (stan, n, id) => (((stan.narody[n] || {}).eks || {}).osz || []).includes(id);
  const polow = (stan, n, id) => (Z.zasobLowiska(stan, id) / 100) * (Z.oszczednePolowy(stan, n, id) ? O.lowisko.oszMoc : 1) * (Z.uchwala(stan, 'lowiska') ? 2 / 3 : 1);
  X.moc.push((stan, n, id, S) => (S.lowisko ? polow(stan, n, id) : 1));
  X.korzysci.push((stan, n, dodaj) => { for (const id of Z.sektory(stan, 'oceany')) { const S = Z.SEKTORY[id]; if (S.lowisko && Z.poziomPlacowki(stan, n, id) && Z.prowadzi(stan, id) !== n) { const m = Z.mocSektora(stan, n, id); if (m) dodaj(S.kor, m * O.lowisko.inni); } } });
  Z.presjaLowiska = (stan, id) => Z.placowkiSektora(stan, id).reduce((a, x) => a + x.poz * (Z.oszczednePolowy(stan, x.n, id) ? O.lowisko.oszPresja : 1), 0) * O.lowisko.presja * (Z.uchwala(stan, 'lowiska') ? O.traktat.lowisko : 1);
  X.akcje.polow = function (stan, n, a, N) {
    const S = Z.SEKTORY[a.s]; if (!S || !S.lowisko || !Z.poziomPlacowki(stan, n, a.s)) return zle('Nie masz tu floty rybackiej.');
    const M0 = X.moje(N), l = M0.osz || [], jest = l.includes(a.s); M0.osz = jest ? l.filter(x => x !== a.s) : l.concat(a.s); stan.eks.v++; X.odswiez(stan, [n]); return { ok: true, tekst: `${S.nazwa}: ${jest ? 'zwykłe' : 'oszczędne'} połowy.` };
  };
  X.runda.push(stan => {
    const low = stan.eks.low = stan.eks.low || {}; let zm = false; const kto = new Set();
    for (const id of Z.sektory(stan, 'oceany')) {
      if (!Z.SEKTORY[id].lowisko) continue; const l = Z.placowkiSektora(stan, id), z = Z.zasobLowiska(stan, id); if (!l.length && z >= 100) continue;
      const nowy = Math.round(ogr(z + O.lowisko.odnowa - Z.presjaLowiska(stan, id), O.lowisko.min, 100) * 10) / 10; if (nowy === z) continue;
      if (nowy >= 100) delete low[id]; else low[id] = nowy; zm = true; l.forEach(x => kto.add(x.n)); if (z >= 40 && nowy < 40) wpis(stan, `🐟 ⚠ Przełowienie: ${Z.SEKTORY[id].nazwa}. Ryb jest coraz mniej.`, 'wazne', l.map(x => x.n));
    }
    if (zm) { stan.eks.v++; X.odswiez(stan, kto); }
  });

  // ---- Kable podmorskie: przecięcie odbiera korzyści na kilka tur ----------------------------------------------------------------
  Z.przeciety = (stan, id) => { const s = ((stan.eks || {}).s || {})[id]; return s && s.prz > stan.runda ? s.prz - stan.runda : 0; };
  X.moc.push((stan, n, id) => (Z.przeciety(stan, id) ? 0 : 1));
  Z.bladPrzeciecia = function (stan, n, id) {
    const S = Z.SEKTORY[id], N = stan.narody[n], g = S && Z.jestSektor(stan, id) && Z.prowadzi(stan, id); if (!S || !S.kabel || !g) return 'Nie ma tu czynnego kabla.'; if (g === n) return 'To twój kabel.';
    if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (stan.runda < E.zadanie.od) return `Od tury ${E.zadanie.od}.`; if (Z.przeciety(stan, id)) return 'Kabel jest już przecięty.'; if (Z.wSojuszu(stan, n, g) || Z.zalezne(stan, n, g)) return 'Łączy was sojusz albo zależność.';
    const cz = (N.eks || {}).sabK === undefined ? 0 : N.eks.sabK + O.kabel.przerwa - stan.runda; if (cz > 0) return `Znów za ${X.tur(cz)}.`; return N.skarb < X.cena(stan, n, O.kabel.koszt) ? `Za mało pieniędzy (potrzeba ${Z.kasa(X.cena(stan, n, O.kabel.koszt))}).` : null;
  };
  X.akcje.przetnij = function (stan, n, a, N) {
    const b = Z.bladPrzeciecia(stan, n, a.s); if (b) return zle(b); const S = Z.SEKTORY[a.s], g = Z.prowadzi(stan, a.s); N.skarb = zaokr(N.skarb - X.cena(stan, n, O.kabel.koszt)); X.moje(N).sabK = stan.runda;
    const udana = los(stan) < O.kabel.szansa, wykryta = los(stan) < O.kabel.wykrycie; if (udana) { stan.eks.s[a.s].prz = stan.runda + O.kabel.tury; stan.eks.v++; X.odswiez(stan, [g]); }
    if (wykryta) Z.zmienRelacje(stan, n, g, -O.kabel.relacje);
    if (udana) wpis(stan, `🔌 ⚠ Przecięty kabel: ${S.nazwa}. ${wykryta ? `Sprawca: ${N.nazwa}` : 'Sprawca nieznany'}.`, 'wazne', wykryta ? [n, g] : [g]); else if (wykryta) wpis(stan, `🔌 Nieudana próba przecięcia kabla: ${S.nazwa}. Sprawca: ${N.nazwa}.`, 'wazne', [n, g]);
    return { ok: true, udana, wykryta, tekst: `${udana ? 'Kabel przecięty' : 'Nie udało się'}${wykryta ? ', ale sprawcę wykryto' : ''}.` };
  };
  X.runda.push(stan => { for (const [id, s] of Object.entries(stan.eks.s)) if (s.prz && s.prz <= stan.runda + 1) { delete s.prz; stan.eks.v++; X.odswiez(stan, Object.keys(s.p)); } });

  // ---- Sztuczne wyspy: sąsiedzi protestują przy każdej rozbudowie ----------------------------------------------------------------------
  Z.sasiedziWyspy = (stan, id) => { const S = Z.SEKTORY[id], sc = Z.scen(stan); return S.akw ? Z.krajeAkwenu(stan, S.akw).filter(k => stan.narody[k].zyje && Z.odlegloscSt(sc.terytoria[sc.narody[k].stolica].s, S.p) <= O.sztuczna.zasieg) : []; };
  X.nowaPlacowka.push((stan, n, id, S) => { if (!S.sztuczna) return; const l = Z.sasiedziWyspy(stan, id).filter(k => k !== n); for (const k of l) Z.zmienRelacje(stan, n, k, -O.sztuczna.relacje); if (l.length) wpis(stan, `🏗️ ⚠ Protest sąsiadów: ${S.nazwa}. Buduje ${naz(stan, n)}.`, 'wazne', [n].concat(l)); });

  // ---- Patrole floty: okręty dodają siły w wybranym akwenie ----------------------------------------------------------------------------------
  Z.okrety = (stan, n) => Object.keys(Z.SPRZET).reduce((a, t) => a + (Z.SPRZET[t].kat === 'flota' ? Z.ileSprzetu(stan.narody[n], t) : 0), 0);
  Z.silaPatrolu = (stan, n) => O.patrol.sila[O.patrol.progi.filter(p => Z.okrety(stan, n) >= p).length];
  Z.patrol = (stan, n) => ((stan.narody[n] || {}).eks || {}).pat || null;
  Z.kosztPatrolu = (stan, n) => ({ pieniadze: X.cena(stan, n, O.patrol.koszt), paliwo: O.patrol.paliwo });
  X.silaAkwenu.push((stan, akw, dodaj) => { for (const n of Z.scen(stan).grywalne) if (stan.narody[n].zyje && Z.patrol(stan, n) === akw) { const s = Z.silaPatrolu(stan, n); if (s) dodaj(n, s); } });
  Z.bladPatrolu = function (stan, n, akw) {
    const N = stan.narody[n], k = Z.kosztPatrolu(stan, n); if (!Object.hasOwn(Z.AKWENY, akw || '')) return 'Nieznany akwen.'; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (stan.runda < E.od) return `Od tury ${E.od}.`;
    if (Z.patrol(stan, n) === akw) return 'Flota już tam pływa.'; if (!Z.silaPatrolu(stan, n)) return 'Nie masz okrętów.'; if (N.skarb < k.pieniadze) return `Za mało pieniędzy (potrzeba ${Z.kasa(k.pieniadze)}).`; return (N.sur.paliwo || 0) < k.paliwo ? 'Brakuje paliwa.' : null;
  };
  // wpis o zmianie rządzącego w akwenach po ruchu floty
  function poPatrolu(stan, n, fn) { const przed = {}; for (const a of Object.keys(Z.AKWENY)) przed[a] = Z.kontrolaAkwenu(stan, a); fn(); stan.eks.v++; const kto = [n]; for (const a of Object.keys(Z.AKWENY)) { const k = Z.kontrolaAkwenu(stan, a); if (k !== przed[a]) { kto.push(k, przed[a]); if (k) wpis(stan, `⚓ ${naz(stan, k)} przejmuje kontrolę: ${Z.AKWENY[a].nazwa}.`, 'wazne', [k, przed[a]].filter(Boolean)); } } X.odswiez(stan, kto); }
  X.akcje.patrol = function (stan, n, a, N) {
    if (a.akw === null || a.akw === '') { if (!Z.patrol(stan, n)) return zle('Flota nigdzie nie patroluje.'); poPatrolu(stan, n, () => { delete N.eks.pat; }); return { ok: true, tekst: 'Flota wraca do portów.' }; }
    const b = Z.bladPatrolu(stan, n, a.akw); if (b) return zle(b); poPatrolu(stan, n, () => { X.moje(N).pat = a.akw; }); return { ok: true, tekst: `Flota patroluje: ${Z.AKWENY[a.akw].nazwa}.` };
  };
  Z.haki.tura.push((stan, n, N) => {
    if (!stan.eks || !Z.patrol(stan, n)) return; const k = Z.kosztPatrolu(stan, n);
    if (Z.silaPatrolu(stan, n) && N.skarb >= k.pieniadze && (N.sur.paliwo || 0) >= k.paliwo) { N.skarb = zaokr(N.skarb - k.pieniadze); N.sur.paliwo -= k.paliwo; return; }
    poPatrolu(stan, n, () => { delete N.eks.pat; }); raport(N, '⚓ ⚠ Patrol wraca do portu: brakuje okrętów, paliwa albo pieniędzy.');
  });

  // ---- Piraci ------------------------------------------------------------------------------------------------------------------------------------
  Z.piraci = (stan, akw) => (((stan.eks || {}).pir || {})[akw] || 0) > stan.runda;
  Z.haki.cenaKontraktu.push((stan, n, od, s, czarny) => { if (!stan.eks || czarny || !Z.mocarstwo(stan, n)) return null; const a = Z.akwenSzlaku(Z.szlakNarodu(stan, n)); return a && Z.piraci(stan, a) && !Z.sasiedniNarody(stan, n).includes(od) ? { m: 1 + O.piraci.drozej, opis: `piraci +${Math.round(O.piraci.drozej * 100)}%` } : null; });
  Z.kosztPiratow = (stan, n) => ({ pieniadze: X.cena(stan, n, O.piraci.koszt), paliwo: O.piraci.paliwo });
  Z.bladPiratow = function (stan, n, akw) {
    const N = stan.narody[n], k = Z.kosztPiratow(stan, n); if (!Object.hasOwn(Z.AKWENY, akw || '') || !Z.piraci(stan, akw)) return 'Nie ma tu piratów.'; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (!Z.silaPatrolu(stan, n)) return 'Nie masz okrętów.';
    if (N.skarb < k.pieniadze) return `Za mało pieniędzy (potrzeba ${Z.kasa(k.pieniadze)}).`; return (N.sur.paliwo || 0) < k.paliwo ? 'Brakuje paliwa.' : null;
  };
  X.akcje.piraci = function (stan, n, a, N) {
    const b = Z.bladPiratow(stan, n, a.akw); if (b) return zle(b); const k = Z.kosztPiratow(stan, n), z = X.cena(stan, n, O.piraci.nagroda); N.skarb = zaokr(N.skarb - k.pieniadze + z); N.sur.paliwo -= k.paliwo; delete stan.eks.pir[a.akw]; N.licz.piraci = (N.licz.piraci || 0) + 1;
    for (const x of X.mocarstwa(stan)) if (x !== n && Z.akwenSzlaku(Z.szlakNarodu(stan, x)) === a.akw) Z.zmienRelacje(stan, n, x, O.piraci.relacje);
    wpis(stan, `🏴‍☠️ Piraci rozbici: ${Z.AKWENY[a.akw].nazwa}. Zwycięzca: ${N.nazwa}.`, 'wazne', X.mocarstwa(stan)); return { ok: true, tekst: `Piraci rozbici, łup ${Z.kasa(z)}.` };
  };
  X.runda.push((stan, moc) => {
    const p = stan.eks.pir = stan.eks.pir || {}; for (const a of Object.keys(p)) if (p[a] <= stan.runda + 1) delete p[a];
    if (stan.runda >= 5 && los(stan) < O.piraci.szansa) { const l = Object.keys(Z.AKWENY).filter(a => !p[a]), a = l[Math.floor(los(stan) * l.length)]; if (a && (!Z.kontrolaAkwenu(stan, a) || los(stan) < O.piraci.gosp)) { p[a] = stan.runda + O.piraci.czas; wpis(stan, `🏴‍☠️ ⚠ Piraci na szlaku: ${Z.AKWENY[a].nazwa}. Dostawy drożeją.`, 'wazne', moc.slice()); } }
    // incydent w sektorze, w którym stoją dwa mocarstwa o słabych relacjach
    if (stan.runda >= O.incydent.od && los(stan) < O.incydent.szansa) {
      const l = []; for (const id of Object.keys(stan.eks.s)) { const w = Z.placowkiSektora(stan, id); if (w.length > 1 && !Z.spokojnySektor(stan, id) && !Z.incydenty(stan).some(x => x.s === id) && !Z.impas(stan, id)) for (let i = 1; i < w.length; i++) if (Z.relacja(stan, w[0].n, w[i].n) < O.incydent.relacje && X.wolneRece(stan, w[0].n, w[i].n) && !Z.incydenty(stan).some(x => [x.a, x.b].includes(w[0].n) && [x.a, x.b].includes(w[i].n))) l.push([id, w[i].n, w[0].n]); }
      if (l.length) { const [id, a, b] = l[Math.floor(los(stan) * l.length)], S = Z.SEKTORY[id], P = S.powody || Z.OBSZARY[S.o].powody || ['Spór o granicę sektora', 'Zatrzymana załoga']; X.nowySpor(stan, a, b, id, P[Math.floor(los(stan) * P.length)]); }
    }
  });

  // ---- Komputer ------------------------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A0) => {
    const g = (stan, n, k) => A0.gust(stan, n, 'ek' + k), ma = (N, k) => N.skarb > k.pieniadze * 6 && (N.sur.paliwo || 0) > k.paliwo + 3;
    X.ocena.push((stan, n, id, S) => (S.lowisko ? (Z.zasobLowiska(stan, id) - 80) / 100 + (Z.placowkiSektora(stan, id).length > 2 ? -0.4 : 0) : S.sztuczna ? -0.3 : 0) + (Z.zakazTraktatu(stan, id) ? -1.5 : 0));
    (X.ai = X.ai || []).push((stan, n, N) => {
      const moj = Z.akwenSzlaku(Z.szlakNarodu(stan, n)), pat = Z.patrol(stan, n);
      if (pat ? N.skarb < 0 || (Z.wrogowie(stan, n).length && (N.sur.paliwo || 0) < 4) : false) Z.akcja(stan, n, { typ: 'ekspansja', co: 'patrol', akw: null });
      else if (!pat && moj && g(stan, n, 'pat') < 0.5 && los(stan) < 0.15 && ma(N, Z.kosztPatrolu(stan, n)) && !Z.bladPatrolu(stan, n, moj)) { const k = Z.kontrolaAkwenu(stan, moj); if (k !== n) Z.akcja(stan, n, { typ: 'ekspansja', co: 'patrol', akw: moj }); }
      if (moj && Z.piraci(stan, moj) && los(stan) < 0.3 && ma(N, Z.kosztPiratow(stan, n)) && !Z.bladPiratow(stan, n, moj)) Z.akcja(stan, n, { typ: 'ekspansja', co: 'piraci', akw: moj });
      for (const id of Z.placowkiEkspansji(stan, n)) if (Z.SEKTORY[id].lowisko) { const z = Z.zasobLowiska(stan, id), o = Z.oszczednePolowy(stan, n, id); if ((!o && z < 45 && g(stan, n, 'osz') < 0.7) || (o && z > 85)) Z.akcja(stan, n, { typ: 'ekspansja', co: 'polow', s: id }); }
      if (los(stan) < 0.02 + (N.agresja || 0) * 0.08) { const id = Z.sektory(stan, 'oceany').find(x => Z.SEKTORY[x].kabel && Z.prowadzi(stan, x) && Z.prowadzi(stan, x) !== n && Z.relacja(stan, n, Z.prowadzi(stan, x)) < -20 && !Z.bladPrzeciecia(stan, n, x)); if (id && N.skarb > X.cena(stan, n, O.kabel.koszt) * 5) Z.akcja(stan, n, { typ: 'ekspansja', co: 'przetnij', s: id }); }
      for (const t of Object.keys(Z.TRAKTATY)) if (Z.TRAKTATY[t].trwa(stan) && !Z.lamieCicho(stan, n, t) && g(stan, n, 'lam' + t) < 0.12 + (N.agresja || 0) * 0.4 && los(stan) < 0.1 && Z.placowkiEkspansji(stan, n).some(id => Z.TRAKTATY[t].obejmuje(Z.SEKTORY[id], id) && (Z.TRAKTATY[t].lagodny || !Z.SEKTORY[id].badania))) Z.akcja(stan, n, { typ: 'ekspansja', co: 'cicho', t });
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
