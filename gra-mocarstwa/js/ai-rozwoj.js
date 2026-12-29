// ============================================================================
//  MOCARSTWA – plan inwestycji komputera (24.12.2026): mocarstwo komputerowe na początku tury liczy, co się najszybciej zwróci
//  (rozbudowa firm i warsztatów, nowe firmy, firmy za granicą, miasta, pracownicy, kopalnie), i kupuje to przed innymi wydatkami.
//  Potem odkłada stałą część dochodu na wojsko i na wpływy, żeby inne wydatki ich nie zjadły.
//  Korzysta tylko z Mocarstwa.akcja(...), tak jak gracz. Liczby: ZASADY.komputer (według poziomu trudności gry).
// ============================================================================
(function (global) {
  'use strict';
  const M = global.Mocarstwa, AI = global.MocarstwaAI, R = M.ZASADY;
  const K = R.komputer = {
    // rozwoj = część wolnych pieniędzy na inwestycje, które zwracają się w mniej niż: [tury, część]…; najdluzej = dłuższych zwrotów nie bierze;
    // krokow = najwyżej tyle inwestycji na turę; wojsko / wplywy = część dochodu odkładana na turę (wojna: wojskoWojna); atak = chęć do wojen z planem i nacisku na lidera;
    // tech = [co tyle tur chce poziom technologii wojska wyżej, najwyżej]; skarbiec = tyle podatków jednej tury zostaje w skarbcu, resztę komputer wydaje;
    // miara = jaka część siły najgroźniejszego sąsiada ma wystarczyć (js/zbrojenia-swiat.js); fabryki = jak późno staje fabryki broni (1 = najpóźniej)
    latwy:  { rozwoj: [[4, 0.55], [8, 0.4], [14, 0.25]], najdluzej: 14, krokow: 5, wojsko: 0.1, wojskoWojna: 0.35, wplywy: 0.08, atak: 0, tech: [10, 4], skarbiec: 0.5, miara: 0.6, fabryki: 1 },
    sredni: { rozwoj: [[4, 0.85], [8, 0.7], [14, 0.5]], najdluzej: 20, krokow: 13, wojsko: 0.2, wojskoWojna: 0.5, wplywy: 0.11, atak: 0.7, tech: [6, 8], skarbiec: 0.35, miara: 0.9, fabryki: 0.5 },
    trudny: { rozwoj: [[4, 0.92], [8, 0.8], [14, 0.6]], najdluzej: 24, krokow: 18, wojsko: 0.24, wojskoWojna: 0.55, wplywy: 0.13, atak: 1, tech: [5, 10], skarbiec: 0.25, miara: 1.05, fabryki: 0.35 },
    bardzoTrudny: { rozwoj: [[4, 0.95], [8, 0.88], [14, 0.7]], najdluzej: 26, krokow: 24, wojsko: 0.26, wojskoWojna: 0.6, wplywy: 0.14, atak: 1.4, tech: [4, 10], skarbiec: 0.2, miara: 1.2, fabryki: 0.25 },
    rezerwa: 8, rezerwaWojna: 30, wojskoOd: 1, wplywyOd: 2,
    poziom: 4, doPoziomu: 0.6,             // ważne budynki idą najpierw do tego poziomu: ich zwrot liczy się jak krótszy
    ekspansja: 0.5, ekspansjaWojna: 0.2    // część podatków tury na ekspansję (dostępna reszta skarbca ją ogranicza)
  };
  AI.skarbiec = (stan, n) => AI.styl(stan).skarbiec * M.podatki(stan, n).netto;
  AI.styl = stan => K[stan.poziom] || K.sredni;
  // średnia siła wojska mocarstw (raz na turę): kto ma wyraźnie więcej, szuka okazji; kto wyraźnie mniej, sam jest okazją
  const sily = new WeakMap();
  AI.sredniaSila = function (stan) {
    let p = sily.get(stan);
    if (!p || p.r !== stan.runda) { const l = Object.keys(stan.narody).filter(n => stan.narody[n].zyje && M.mocarstwo(stan, n)); sily.set(stan, p = { r: stan.runda, v: l.reduce((a, n) => a + M.silaWojska(stan, n), 0) / Math.max(1, l.length) }); }
    return p.v;
  };
  const wartosc = sur => Object.entries(sur || {}).reduce((a, [s, q]) => a + q * M.SUROWCE[s].cena, 0);

  // ile pieniędzy mocarstwo zostawia na kontrakty i brakujące surowce najbliższej tury
  function rezerwa(stan, n, wojna) {
    const zuz = M.zuzycie(stan, n).razem, wyd = M.wydobycie(stan, n);
    let r = K.rezerwa + (wojna ? K.rezerwaWojna : 0) + M.kontraktyNarodu(stan, n).reduce((a, k) => a + k.ile * k.cena, 0);
    for (const s of Object.keys(M.SUROWCE)) if (stan.narody[n].sur[s] < (zuz[s] || 0) * 3) r += Math.max(0, (zuz[s] || 0) - (wyd[s] || 0) - M.zKontraktow(stan, n, s)) * M.SUROWCE[s].cena;
    return r;
  }

  // lista inwestycji: { co, zwrot (tury), pieniadze, sur, zrob() }, od najszybciej zwracającej się
  AI.inwestycjeDoWyboru = function (stan, n) {
    const N = stan.narody[n], p = M.podatki(stan, n), m = Math.max(0.3, p.mnoznik) * Math.max(0.35, M.zostajeZPodatkow(stan, n, p.brutto)), Zy = R.rozbudowa.zyski, l = [], zuz = M.zuzycie(stan, n).razem;
    const dodaj = (co, k, zysk, zrob) => { if (k && zysk > 0.01) l.push({ co, zwrot: (k.pieniadze + wartosc(k.sur)) / zysk, pieniadze: k.pieniadze, sur: k.sur || {}, zrob }); };
    const pkb = {}, pkbT = t => (pkb[t] === undefined ? (pkb[t] = M.BUDYNKI[t].pkb ? M.pkbTypu(stan, n, t) : 0) : pkb[t]);
    // rozbudowa: PKB budynku razy przyrost; farma, kopalnia, huta – wartość towaru
    const przem = 0.7;   // surowiec we własnym magazynie wart jest mniej niż na rynku
    N.obiekty.forEach((o, i) => {
      if (o.wl || o.sab || o.fuz || o.stoi || M.rozbWTurze(stan, o) >= 3) return;
      const poz = o.poz || 1, d = (Zy[poz + 1] || 0) - (Zy[poz] || 0); if (!(d > 0)) return;
      let z = pkbT(o.typ) * d * m;
      if (o.typ === 'kopalnia' || o.typ === 'szyb') z += (o.typ === 'szyb' ? M.wydobycieSzybu(o.s) : M.SUROWCE[o.s].wydobycie) * M.mnoznikZloza(stan, n, o.s) * d * M.SUROWCE[o.s].cena * ((zuz[o.s] || 0) > 0 ? przem : 0.45);
      if (o.typ === 'recykling') z += 6 * d * przem;
      if (o.typ === 'uczelnia' || o.typ === 'centrum') z += p.brutto * 0.004 * d;
      if (z > 0) dodaj('rozbuduj', M.kosztRozbudowy(stan, n, i), z / (poz < K.poziom ? K.doPoziomu : 1), () => M.akcja(stan, n, { typ: 'rozbuduj', i }));
    });
    // nowe firmy i warsztaty: potrzebne wolne ręce i miejsce w mieście; brak rąk – najpierw ludzie (zwrot liczony razem z firmą)
    const rynek = M.rynekPracy(stan, n), miasta = M.miasta(stan, n).filter(x => !x.wl && !x.okr), stany = miasta.map(x => ({ x, z: M.zatrudnienie(stan, x) }));
    const wolneMiejsca = stany.some(q => q.z.zajete < q.z.miejsca), etat = M.pracownicy('firma'), bud = N.budowy.length, kf = M.kosztBudowy(stan, n, 'firma', 'budowa'), zf = pkbT('firma') * Zy[1] * m;
    const zfPozniej = pkbT('firma') * (Zy[2] || 1) * m;   // firmę i tak zaraz rozbuduje
    if (bud < 6) {
      if (stany.some(q => q.z.zajete < q.z.miejsca && q.z.wolni >= etat)) dodaj('firma', kf, (zf + zfPozniej) / 2, () => M.akcja(stan, n, { typ: 'buduj', budynek: 'firma', tryb: 'budowa' }));
      if (M.liczbaBudynkow(stan, n, 'warsztat', true) < M.BUDYNKI.warsztat.max && stany.some(q => q.z.zajete < q.z.miejsca && q.z.wolni >= M.pracownicy('warsztat'))) dodaj('warsztat', M.kosztBudowy(stan, n, 'warsztat', 'budowa'), pkbT('warsztat') * (Zy[1] + Zy[2]) / 2 * m, () => M.akcja(stan, n, { typ: 'buduj', budynek: 'warsztat', tryb: 'budowa' }));
    }
    if (rynek.wolni < 220) {   // brak rąk do pracy: sprowadzenie ludzi, przedmieścia, osiedle
      const s = miasta.map(x => ({ x, ile: Math.min(100, M.limitSprowadzenia(stan, n, x)) })).sort((a, b) => b.ile - a.ile)[0];
      if (s && s.ile >= 40) dodaj('ludzie', { pieniadze: M.kosztSprowadzenia(stan, n, s.ile) }, zf * 0.55 * s.ile / etat, () => M.akcja(stan, n, { typ: 'sprowadz', m: s.x.id, ile: s.ile }));
      const c = miasta.filter(x => x.lud >= M.maxLudnosc(x) * 0.9 && x.przedR !== stan.runda).map(x => ({ x, k: M.kosztPrzedmiesc(stan, n, x) })).filter(q => q.k).sort((a, b) => a.k.pieniadze - b.k.pieniadze)[0];
      if (c) dodaj('przedmiescia', c.k, zf * 0.35, () => M.akcja(stan, n, { typ: 'przedmiescia', m: c.x.id }));
    }
    // miasto: premia do PKB stojących w nim budynków, miejsce na nowe firmy i mieszkańcy
    const LM = R.miasta;
    for (const { x, z } of stany) {
      if (M.rozbWTurze(stan, x) >= 3) continue;
      const k = M.kosztMiasta(stan, n, x.id); if (!k) continue;
      const wMiescie = N.obiekty.reduce((a, o) => a + (o.m === x.id && !o.poza && pkbT(o.typ) ? pkbT(o.typ) * M.mocObiektu(stan, n, o) : 0), 0), pelne = z.zajete >= z.miejsca, ciasno = x.lud >= M.maxLudnosc(x) * 0.93;
      dodaj('miasto', k, ((LM.pkb[x.poz + 1] || 0) - (LM.pkb[x.poz] || 0)) * wMiescie * m + ((LM.miejsca[x.poz + 1] || 0) - (LM.miejsca[x.poz] || 0)) * (pelne ? zfPozniej * (wolneMiejsca ? 0.5 : 1) : 0) + (ciasno ? (LM.lud[x.poz + 1] - LM.lud[x.poz]) / 100 * (LM.pkbLudnosci * m + zf * 0.25) : 0), () => M.akcja(stan, n, { typ: 'rozbudujMiasto', m: x.id }));
    }
    // kopalnia tego, czego brakuje na życie i rozbudowę: własny surowiec nie zależy od cen i cudzych decyzji
    const br = N.brakRozwoju && stan.runda - N.brakRozwoju.r <= 2 ? N.brakRozwoju.sur : {}, wyd = M.wydobycie(stan, n);
    if (bud < 6 && rynek.wolni >= 60) {
      const s = M.KOPALINY.filter(x => ((zuz[x] || 0) + (br[x] ? 3 : 0)) - (wyd[x] || 0) - 2 * N.budowy.filter(b => b.s === x).length > 0.5).map(x => [x, M.SUROWCE[x].wydobycie * Zy[2] * M.mnoznikZloza(stan, n, x) * M.SUROWCE[x].cena * (br[x] ? 1.3 : 0.7)]).sort((a, b) => b[1] - a[1])[0];
      if (s) for (const typ of ['kopalnia', 'szyb']) if (!M.BUDYNKI[typ].max || M.liczbaBudynkow(stan, n, typ, true) < M.BUDYNKI[typ].max) dodaj(typ, M.kosztBudowy(stan, n, typ, 'budowa', s[0]), s[1] * (typ === 'szyb' ? 0.5 : 1), () => M.akcja(stan, n, { typ: 'buduj', budynek: typ, s: s[0], tryb: 'budowa' }));
    }
    // magazyn: gdy rozbudowa zużywa więcej, niż mieści skład (albo towar przepada nad limitem)
    const poj = M.pojemnosc(stan, n), ciasnoM = Object.values(br).some(q => q >= 10) || Object.keys(M.SUROWCE).filter(s => N.sur[s] > poj * 0.92).length >= 2;
    if (ciasnoM && poj < 40 + 2 * stan.runda && bud < 6) for (const typ of ['magazyn']) if (!M.BUDYNKI[typ].max || M.liczbaBudynkow(stan, n, typ, true) < M.BUDYNKI[typ].max) dodaj(typ, M.kosztBudowy(stan, n, typ, 'budowa'), zf * 1.2, () => M.akcja(stan, n, { typ: 'buduj', budynek: typ, tryb: 'budowa' }));
    // elektrownie na sprzedaż: nadwyżka prądu to stały dochód (js/gospodarka.js)
    if (N.go && bud < 6 && M.eksportPradu) {
      const E = R.finanse.prad, pr = M.pradKraju(stan, n), miejsce = pr.bierze * (1 + E.eksport.max) - pr.daje;
      if (miejsce > 0.5) for (const typ of ['panele', 'wiatrak', 'elektrownia']) if (!M.blokadaAtomu(stan, n, typ) && !(M.BUDYNKI[typ].odRoku > stan.rok) && (!M.BUDYNKI[typ].max || M.liczbaBudynkow(stan, n, typ, true) < M.BUDYNKI[typ].max)) dodaj(typ, M.kosztBudowy(stan, n, typ, 'budowa'), Math.min(miejsce, E.daje[typ] * (Zy[1] + Zy[2]) / 2) * E.eksport.cena, () => M.akcja(stan, n, { typ: 'buduj', budynek: typ, tryb: 'budowa' }));
    }
    // firmy za granicą: rozbudowa i nowe (u najlepszych partnerów, najchętniej tam, gdzie walczy o wpływy)
    const I = R.inwestycje, moje = stan.inwestycje.filter(i => i.od === n);
    for (const i of moje) { const k = !(i.za > 0) && M.relacja(stan, n, i.w) > 0 ? M.kosztUlepszeniaInwestycji(stan, i) : null; if (k) dodaj('firma zagr. +', { pieniadze: k }, I.pkb * (I.zyski[(i.poz || 1) + 1] - I.zyski[i.poz || 1]) * m, () => M.akcja(stan, n, { typ: 'ulepszInwestycje', id: M.idInwestycji(i) })); }
    if (moje.length < M.limitFirmZag(stan, n)) {
      const cel = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && M.relacja(stan, n, x) >= 10 && !M.wrogowie(stan, x).length && moje.filter(i => i.w === x).length < M.naPanstwo(stan, n, x, I))
        .map(x => [x, M.relacja(stan, n, x) + 0.8 * M.wplyw(stan, x, n) + (M.malyKraj(stan, x) ? 12 : 0)]).sort((a, b) => b[1] - a[1])[0];
      if (cel) dodaj('firma zagr.', { pieniadze: M.kosztInwestycji(stan, n) }, I.pkb * m, () => M.akcja(stan, n, { typ: 'inwestuj', cel: cel[0] }));
    }
    return l.sort((a, b) => a.zwrot - b.zwrot);
  };

  // plan na początku tury; zapisuje N.plan = { r, wojsko, wplywy } – pieniądze odłożone na później
  AI.plan = function (stan, n, N) {
    if (!M.mocarstwo(stan, n) || !N.zyje) return;
    const S = AI.styl(stan), C = M.stylCharakteru ? M.stylCharakteru(stan, n) : {}, wrogowie = M.wrogowie(stan, n), wojna = wrogowie.length > 0, p = M.podatki(stan, n), doch = p.netto + p.dostaje + p.inne, rez = Math.max(rezerwa(stan, n, wojna), AI.skarbiec(stan, n)), zuz = M.zuzycie(stan, n).razem;
    const grozi = !wojna && M.sasiedniNarody(stan, n).some(x => stan.narody[x].zyje && M.relacja(stan, n, x) < -35 && M.silaWojska(stan, x) > M.silaWojska(stan, n) * 0.9);
    const zbierane = N.plan && N.plan.reszta && stan.runda - N.plan.r <= 2 ? N.plan.reszta : 0, wojsko = stan.runda < K.wojskoOd && !wojna ? 0 : Math.min(zbierane, doch) + doch * Math.min(0.6, (wojna ? S.wojskoWojna : grozi ? (S.wojsko + S.wojskoWojna) / 2 : S.wojsko) * (!wojna && AI.wyscigZbrojen ? AI.wyscigZbrojen(stan, n) : 1) * (!wojna && AI.potrzebaZbrojen ? AI.potrzebaZbrojen(stan, n) : 1) * (C.wojsko || 1)), wplywy = stan.runda < K.wplywyOd ? 0 : doch * S.wplywy * (wojna ? 0.5 : 1) * (C.wplywy || 1);
    const odloz = Math.min(wojsko + wplywy, Math.max(0, N.skarb - rez) * 0.6);
    N.plan = { r: stan.runda, wojsko: wojsko + wplywy > 0 ? odloz * wojsko / (wojsko + wplywy) : 0, wplywy: wojsko + wplywy > 0 ? odloz * wplywy / (wojsko + wplywy) : 0 };
    const wolne = Math.max(0, N.skarb - rez - odloz); let wydane = 0, brak = {};
    // materiały na najbliższą fabrykę broni i na zamówienia zostają nietknięte, dopóki armia jest za słaba na sąsiadów
    const naBron = !wojna && stan.runda > K.wojskoOd && AI.materialyWojska && (AI.zaSlaby(stan, n) || M.FABRYKI.filter(f => N.bud[f]).length < 3) ? AI.materialyWojska(stan, n) : {};
    const czesc = z => { for (const [t, c] of S.rozwoj) if (z < t) return Math.min(1, c * (C.rozwoj || 1)); return z <= S.najdluzej ? 0.2 : 0; };
    for (let i = 0; i < S.krokow; i++) {
      const l = AI.inwestycjeDoWyboru(stan, n); let ok = false;
      for (const x of l) {
        const lim = wolne * czesc(x.zwrot) * (wojna ? 0.6 : 1) - wydane; if (lim <= 0) break;
        if (x.pieniadze > lim) { if (x.zwrot < 5) break; continue; }   // na najlepszą zbiera pieniądze
        const b = Object.entries(x.sur).filter(([s, q]) => N.sur[s] < q + (zuz[s] || 0) + (x.zwrot > 2.5 ? naBron[s] || 0 : 0));
        if (b.length) { for (const [s, q] of b) brak[s] = (brak[s] || 0) + q; continue; }
        if (x.zrob().ok) { wydane += x.pieniadze; ok = true; break; }
      }
      if (!ok) break;
    }
    // surowce na rozbudowę w następnych turach: zamawia je jak inne potrzeby (kontrakty)
    if (wolne > wydane || Object.keys(brak).length) for (const x of AI.inwestycjeDoWyboru(stan, n).filter(x => x.zwrot < 8).slice(0, 5)) for (const [s, q] of Object.entries(x.sur)) if (!(brak[s] > 12)) brak[s] = (brak[s] || 0) + q;
    for (const [s, q] of Object.entries(naBron)) brak[s] = (brak[s] || 0) + q;
    for (const s in brak) { brak[s] = Math.min(N.skarb > 1.5 * AI.skarbiec(stan, n) ? 30 : 14, Math.ceil(brak[s] + (zuz[s] || 0) * 2 - N.sur[s])); if (!(brak[s] > 0)) delete brak[s]; }
    if (Object.keys(brak).length) N.brakRozwoju = { r: stan.runda, sur: brak };
  };
  // ile z odłożonych pieniędzy zostało na dany cel w tej turze
  AI.odlozone = (stan, n, co) => { const P = stan.narody[n].plan; return P && P.r === stan.runda ? P[co] : 0; };
  if (typeof module !== 'undefined') module.exports = AI.plan;
})(typeof window !== 'undefined' ? window : globalThis);
