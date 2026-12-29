// ============================================================================
//  MOCARSTWA – państwo satelickie w rękach patrona: podatki i surowce w procentach (0–100), izolacja, dyktatura, zniszczenie opozycji,
//  zabranie wojska; w zamian opór (po przekroczeniu progu powstanie), biednienie kraju i gniew świata (relacje, sankcje).
//  Oraz wybór po wygranej wojnie: wcielić pokonany kraj czy zostawić go jako satelitę.
//  Okno: js/okno-satelity.js. Objaśnienia: js/opisy.js.
//  Stan: stan.satelity[i].u = { pod: % podatków, sur: { surowiec: % }, izol, dykt, op: opór 0–100, opo: tura zniszczenia opozycji, woj: tura zabrania wojska }
//        N.wyn = wyniszczenie kraju 0–0,4 (o tyle mniej podatków), stan.poZw = [{ zw, prz, r }] (decyzje po zwycięstwie)
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, wpis, zywy } = W;
  const F = Z.ZASADY.zaleznosc = {
    krok: 5, bezOporu: 0.2,                                    // suwaki co 5%; podatki do 20% nie budzą oporu
    // zmiana oporu na turę: spokój, pełne podatki, wszystkie surowce, izolacja, dyktatura (i jej mnożnik na wzrost)
    opor: { spokoj: -4, podatki: 10, surowce: 10, izolacja: 2, dyktatura: 0, dlawi: 0.4 },
    powstanie: { od: 85, baza: 75, piechota: 2 },              // szansa na turę = (opór − baza)%, od progu „od”; powstańcy dostają kroki piechoty
    opozycja: { koszt: 18, opor: -25, co: 4, relacje: 6 }, wojsko: { sprzet: 0.8, opor: 12, co: 6 },
    // gniew świata w punktach na turę: za wyzysk powyżej „od”, izolację i dyktaturę; przy „sankcje” i więcej skłócone mocarstwa mogą nałożyć sankcje
    gniew: { od: 0.4, wyzysk: 3, izolacja: 1, dyktatura: 2.5, dno: -60, sankcje: 3, szansa: 0.06 },
    bieda: { od: 0.4, tempo: 0.05, powrot: 0.01, max: 0.4 }, dyktaturaWplywy: 0.5,
    // surowce: najwięcej jednostek jednego surowca z jednego kraju na turę (t = masowe, kg = cenne); branie ponad „od” % niszczy złoże, przy łagodniejszym braniu złoże wraca
    limit: { t: 9, kg: 4 }, zloze: { od: 50, tempo: 0.05, powrot: 0.02, min: 0.4 }, nadwyzka: 0.1,   // nadwyzka = za ile (część ceny) sprzedaje się danina, która nie mieści się w magazynie
    // dyktatura w kraju satelickim: mniejsze wydobycie, opór o połowę wolniejszy, bieda na turę, izolacja, brak powstań i zamachów
    dyktatura: { wydobycie: 0.7, bieda: 0.03 },
    wcielenie: { relacje: 3, mocarstwo: 10, tury: 2 },
    // wkroczenie wojsk do satelity (kraj staje się okupowany): protest świata, mniejszy, gdy tłumisz bunt (opór ponad „bunt”); opór na start, straty i potrzebna przewaga siły
    wkroczenie: { relacje: 6, bunt: 50, przyBuncie: 3, opor: 60, dodatek: 10, oporMax: 90, straty: 0.2, stratyMax: 1.5, przewaga: 1.2 }
  };
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, los = W.los;
  const proc = x => ogr(Math.round((+x || 0) / F.krok) * F.krok, 0, 100);
  const wpisSat = (stan, p, s) => (stan.satelity || []).find(x => x.p === p && x.s === s) || null;
  const BRAK = { pod: null, sur: {}, op: 0 };
  // ustawienia patrona wobec satelity (bez zmian: zwykły trybut, żadnych surowców)
  Z.nakazy = function (stan, p, s) { const x = wpisSat(stan, p, s), u = (x && x.u) || BRAK; return { pod: u.pod === null || u.pod === undefined ? Math.round(Z.ZASADY.satelita.trybut * 100) : u.pod, sur: u.sur || {}, izol: !!(u.izol || u.dykt), dykt: !!u.dykt, op: u.op || 0, opo: u.opo, woj: u.woj }; };
  // surowce, które satelita może oddawać: mniejszy kraj – eksport ze złóż, mocarstwo – własne wydobycie
  // (najwyżej F.limit na turę; mniej, gdy złoże jest wyniszczone albo w kraju trwa dyktatura)
  Z.limitDaniny = k => (Z.SUROWCE[k].tony ? F.limit.t : F.limit.kg);
  Z.stanZloza = (stan, s, k) => { const z = (stan.narody[s].zlS || {})[k]; return z === undefined ? 1 : z; };
  Z.podDyktatura = (stan, s) => (stan.satelity || []).some(x => x.s === s && x.u && x.u.dykt);
  Z.surowceSatelity = (stan, s) => { const o = Z.mocarstwo(stan, s) ? Z.wydobycie(stan, s) : Z.zlozaNarodu(stan, s), d = Z.podDyktatura(stan, s) ? F.dyktatura.wydobycie : 1, w = {}; for (const k of Object.keys(Z.SUROWCE)) if (o[k] > 0) { const q = Math.round(Math.min(o[k], Z.limitDaniny(k)) * d * Z.stanZloza(stan, s, k) * 10) / 10; if (q > 0) w[k] = q; } return w; };
  // ile jednostek na turę dostaje patron p (przy dwóch patronach każdy bierze ze swojej połowy)
  Z.daninaSurowcow = function (stan, p, s) {
    const u = Z.nakazy(stan, p, s), w = {}; if (!Object.keys(u.sur).length) return w;
    const o = Z.surowceSatelity(stan, s), ilu = Z.patroni(stan, s).length || 1;
    for (const [k, q] of Object.entries(u.sur)) if (o[k]) { const ile = Math.round(o[k] * q / ilu / 10) / 10; if (ile > 0) w[k] = ile; }   // ułamki odkładają się w u.dl
    return w;
  };
  const wartosc = l => Object.entries(l).reduce((a, [k, q]) => a + q * Z.SUROWCE[k].cena, 0);
  // jaką część tego, co kraj ma, zabiera patron: { pod, sur, razem } (0–1)
  Z.wyzysk = function (stan, p, s) {
    const u = Z.nakazy(stan, p, s), o = Z.surowceSatelity(stan, s), v = wartosc(o), sur = v > 0 ? Object.entries(u.sur).reduce((a, [k, q]) => a + (o[k] || 0) * Z.SUROWCE[k].cena * q / 100, 0) / v : 0;
    return { pod: u.pod / 100, sur, razem: (u.pod / 100 + sur) / 2 };
  };
  Z.zmianaOporuSatelity = function (stan, p, s) {
    const u = Z.nakazy(stan, p, s), w = Z.wyzysk(stan, p, s), O = F.opor;
    let plus = O.podatki * Math.max(0, w.pod - F.bezOporu) / (1 - F.bezOporu) + O.surowce * w.sur + (u.izol ? O.izolacja : 0);
    if (u.dykt) plus = plus * O.dlawi + O.dyktatura;
    return Math.round((plus + O.spokoj) * 10) / 10;
  };
  Z.szansaPowstania = (stan, p, s) => { const u = Z.nakazy(stan, p, s), op = u.op; if (u.dykt) return 0; return op < F.powstanie.od ? 0 : ogr((op - F.powstanie.baza) / 100 + (op >= 100 ? 1 : 0), 0, 1); };
  // gniew świata za jednego satelitę i razem za wszystkich (punkty relacji na turę)
  Z.gniewSatelity = function (stan, p, s) { const u = Z.nakazy(stan, p, s), w = Z.wyzysk(stan, p, s).razem, G = F.gniew; return Math.round((G.wyzysk * Math.max(0, w - G.od) / (1 - G.od) + (u.izol ? G.izolacja : 0) + (u.dykt ? G.dyktatura : 0)) * 10) / 10; };
  Z.gniewSwiata = (stan, p) => Math.round(Z.satelityNarodu(stan, p).reduce((a, s) => a + Z.gniewSatelity(stan, p, s), 0) * 10) / 10;
  Z.zPodatkowSatelity = (stan, p, s) => { const d = Z.daniny(stan, s).find(x => x.dla === p && x.co === 'trybut'); return d ? zaokr(d.ile) : 0; };

  // ---- Rozkazy patrona: { typ: 'nakaz', cel, co: 'ustaw' | 'opozycja' | 'wojsko' | 'wciel' | 'zostaw' | 'wkrocz' } ----
  Z.bladNakazu = function (stan, n, s, co) {
    const x = wpisSat(stan, n, s); if (!x) return 'To nie jest twoje państwo satelickie.';
    const u = x.u || {}, N = stan.narody[n];
    if (co === 'opozycja') { if (u.opo !== undefined && stan.runda - u.opo < F.opozycja.co) return `Znów za ${F.opozycja.co - (stan.runda - u.opo)} ${F.opozycja.co - (stan.runda - u.opo) === 1 ? 'turę' : 'tury'}.`; if (!(u.op > 0)) return 'Nikt się nie buntuje.'; if (N.skarb < Z.kosztOpozycjiSatelity(stan, n)) return 'Za mało pieniędzy.'; }
    if (co === 'wojsko') { if (u.woj !== undefined && stan.runda - u.woj < F.wojsko.co) return `Znów za ${F.wojsko.co - (stan.runda - u.woj)} t.`; const k = Z.mozliwyKontyngent(stan, s, { kroki: 99, sprzet: F.wojsko.sprzet }); if (!k.wojsko && !k.sprzet) return 'Ten kraj nie ma już wojska.'; }
    if (co === 'wciel' && !Z.mozeWcielic(stan, n, s)) return Z.patroni(stan, s).length > 1 ? 'Ten kraj ma też drugiego patrona.' : 'Wcielić można tylko kraj podbity w wojnie.';
    if (co === 'wkrocz') { const S = stan.narody[s]; if (Z.patroni(stan, s).length > 1) return 'Ten kraj ma też drugiego patrona.'; if (S.gracz === 'czlowiek') return 'Tym krajem rządzi gracz.'; if (Z.nietykalny(stan, s)) return 'Chronią go głowice jądrowe.'; if (Z.silaWojska(stan, n) < Z.silaWojska(stan, s) * F.wkroczenie.przewaga) return 'Za słabe wojsko.'; }
    return null;
  };
  // wkroczenie: ile relacji ze światem kosztuje i ilu żołnierzy zginie (w krokach piechoty)
  Z.protestWkroczenia = (stan, n, s) => Math.round((Z.nakazy(stan, n, s).op > F.wkroczenie.bunt ? F.wkroczenie.przyBuncie : F.wkroczenie.relacje) * (Z.mocarstwo(stan, s) ? 1.5 : 1));
  Z.stratyWkroczenia = (stan, s) => Math.round(Math.min(F.wkroczenie.stratyMax, Z.zolnierze(stan.narody[s]) / Z.DZIALY.wojsko.jedn.krok * F.wkroczenie.straty) * 100) / 100;
  Z.kosztOpozycjiSatelity = (stan, n) => zaokr(F.opozycja.koszt * W.doplata(stan.narody[n]));
  AKCJE.nakaz = function (stan, n, a, N) {
    const s = a.cel, x = wpisSat(stan, n, s), bl = Z.bladNakazu(stan, n, s, a.co); if (bl) return zle(bl);
    const S = stan.narody[s], u = x.u = x.u || { sur: {}, op: 0 };
    if (a.co === 'ustaw') {
      if (a.pod !== undefined) u.pod = proc(a.pod);
      if (a.sur && typeof a.sur === 'object') { const moze = Z.surowceSatelity(stan, s); for (const k of Object.keys(a.sur)) if (Object.hasOwn(Z.SUROWCE, k)) { const q = moze[k] ? proc(a.sur[k]) : 0; if (q) u.sur[k] = q; else delete u.sur[k]; } }
      if (a.izol !== undefined && !(a.izol ? 0 : u.dykt)) { if (a.izol) { u.izol = 1; izoluj(stan, n, s); } else delete u.izol; }
      if (a.dykt !== undefined) { if (a.dykt && !u.dykt) { u.dykt = 1; izoluj(stan, n, s); wpis(stan, `⛓ ${N.nazwa} wprowadza dyktaturę w państwie: ${S.nazwa}.`, 'wazne', [n, s]); } else if (!a.dykt) delete u.dykt; }
      const zm = Z.zmianaOporuSatelity(stan, n, s);
      return { ok: true, tekst: `${S.nazwa}: rozkazy zmienione. Opór ${zm > 0 ? '+' : zm < 0 ? '−' : ''}${W.lb(Math.abs(zm))} na turę.` };
    }
    if (a.co === 'opozycja') {
      N.skarb = zaokr(N.skarb - Z.kosztOpozycjiSatelity(stan, n)); u.op = Math.max(0, u.op + F.opozycja.opor); u.opo = stan.runda;
      stan.opozycja = (stan.opozycja || []).filter(o => o.cel !== s);
      swiat(stan, n, s, F.opozycja.relacje);
      wpis(stan, `⛓ ${N.nazwa} niszczy opozycję w państwie: ${S.nazwa}. Świat protestuje.`, 'wazne', [n, s]);
      return { ok: true, tekst: `${S.nazwa}: opozycja zniszczona, opór ${F.opozycja.opor}, relacje ze światem −${F.opozycja.relacje}.`.replace(' -', ' −') };
    }
    if (a.co === 'wojsko') {
      const k = Z.mozliwyKontyngent(stan, s, { kroki: 99, sprzet: F.wojsko.sprzet });
      if (k.wojsko) { W.dodajUlamek(S, 'wojsko', -k.wojsko); W.dodajUlamek(N, 'wojsko', k.wojsko); }
      for (const [typ, q] of Object.entries(k.sprzet || {})) { W.dodajSprzet(S, typ, -q); W.dodajSprzet(N, typ, q); }
      u.woj = stan.runda; u.op = Math.min(100, u.op + F.wojsko.opor); W.synchronizuj(stan, s); W.synchronizuj(stan, n);
      wpis(stan, `⛓ ${S.nazwa} oddaje wojsko patronowi: ${N.nazwa}.`, 'wazne', [n, s]);
      return { ok: true, tekst: `${S.nazwa} oddaje: ${Z.opisKontyngentu(k, stan)}. Opór +${F.wojsko.opor}.` };
    }
    if (a.co === 'zostaw') { stan.poZw = (stan.poZw || []).filter(d => !(d.zw === n && d.prz === s)); return { ok: true, tekst: `${S.nazwa} zostaje twoim państwem satelickim.` }; }
    if (a.co === 'wciel') { wciel(stan, n, s); return { ok: true, tekst: `${S.nazwa} jest teraz częścią twojego państwa.` }; }
    if (a.co === 'wkrocz') {
      const V = F.wkroczenie, opor = u.op, pr = Z.protestWkroczenia(stan, n, s), str = Z.stratyWkroczenia(stan, s), ziemie = Z.terytoriaNarodu(stan, s);
      W.polegli(N, str); wciel(stan, n, s, { protest: pr }); const op = Math.min(V.oporMax, Math.max(V.opor, Math.round(opor + V.dodatek)));
      for (const t of ziemie) if (stan.t[t].ok) stan.t[t].ok.op = op;
      W.synchronizuj(stan, n);
      return { ok: true, tekst: `${S.nazwa} jest pod okupacją: opór ${op}, poległo ${Z.liczba(str * Z.DZIALY.wojsko.jedn.krok, 1)} tys. żołnierzy, relacje ze światem −${pr}.` };
    }
    return zle('Nieznany rozkaz.');
  };
  // izolacja: koniec umów i kontraktów z innymi państwami, obce placówki zamknięte
  function izoluj(stan, p, s) {
    for (const k of (stan.kontrakty || []).filter(k => (k.od === s && k.dla !== p) || (k.dla === s && k.od !== p))) W.zakonczKontrakt(stan, k, 'izolacja');
    for (const y of Z.umowyNarodu(stan, s).slice()) if (y !== p) W.usunUmowe(stan, s, y);
    for (const pl of (stan.placowki || []).slice()) if (pl.w === s && pl.kto !== p) W.zamknijPlacowki(stan, pl.kto, s, 'izolacja');
  }
  const izolowany = (stan, s) => (stan.satelity || []).find(x => x.s === s && x.u && (x.u.izol || x.u.dykt)) || null;
  Z.haki.cenaKontraktu.push((stan, n, od) => { for (const [a, b] of [[od, n], [n, od]]) { const x = izolowany(stan, a); if (x && x.p !== b) return { m: 1, odmowa: 'kraj izolowany przez patrona' }; } return null; });
  WP.blokady.push((stan, n, k) => { const x = izolowany(stan, k); return x && !Z.jestPatronem(stan, n, k) ? `Kraj izolowany – patron: ${naz(stan, x.p)}.` : null; });
  function swiat(stan, n, s, ile) { for (const x of Object.keys(stan.narody)) if (x !== n && x !== s && stan.narody[x].zyje && Z.relacja(stan, n, x) > F.gniew.dno) Z.urazPodboju(stan, n, x, Z.mocarstwo(stan, x) ? ile : ile / 2, s); }

  // ---- Podbite mocarstwo zużywa surowce w swojej turze, zanim przyjdzie kolej patrona. Dlatego danina schodzi z jego wydobycia
  //      od razu, przed hutą i zużyciem (js/logika.js), i czeka na patrona w x.u.mag. towary = drugi krok: stal i paliwo z przerobu
  const PRZEROB = new Set(['stal', 'paliwo']);
  Z.odlozDanine = function (stan, s, towary) {
    if (!Z.mocarstwo(stan, s)) return;
    const S = stan.narody[s];
    for (const x of stan.satelity || []) if (x.s === s && x.u && stan.narody[x.p].zyje) for (const [k, q] of Object.entries(Z.daninaSurowcow(stan, x.p, s))) {
      if (PRZEROB.has(k) !== !!towary) continue;
      const ile = pelne(x.u, k, q, S.sur[k]); if (!ile) continue;
      S.sur[k] = zaokr(S.sur[k] - ile, 1000); (x.u.mag = x.u.mag || {})[k] = (x.u.mag[k] || 0) + ile;
    }
  };
  // ułamki odkładają się w u.dl, aż uzbiera się pełna jednostka; czego satelita nie ma, to przepada
  function pelne(u, k, q, ma) { const d = u.dl = u.dl || {}, r = Math.round(((d[k] || 0) + q) * 1000) / 1000, ile = Math.max(0, Math.min(Math.floor(r + 1e-9), ma === undefined ? Infinity : Math.floor(ma || 0))); d[k] = Math.min(1, Math.round((r - ile) * 1000) / 1000); if (!d[k]) delete d[k]; return ile; }

  // ---- Początek tury patrona: surowce od satelitów; komputer najpierw ustawia rozkazy ----
  Z.haki.tura.push((stan, n, N) => {
    const l = Z.satelityNarodu(stan, n); if (!l.length) return;
    for (const s of l) {
      if (N.gracz !== 'czlowiek') rozkazyKomputera(stan, n, s, N);
      const x = wpisSat(stan, n, s), k = [];
      if (Z.mocarstwo(stan, s)) { for (const [q, ile] of Object.entries((x.u && x.u.mag) || {})) if (ile > 0) k.push([q, ile]); if (x.u) delete x.u.mag; }
      else for (const [q, d] of Object.entries(Z.daninaSurowcow(stan, n, s))) { const ile = pelne(x.u, q, d); if (ile) k.push([q, ile]); }
      if (!k.length) continue;
      for (const [q, ile] of k) W.dodajSurowiec(stan, n, q, ile, F.nadwyzka);
      N.raport.push(`⛓ ${naz(stan, s)} przysyła: ${k.map(([q, ile]) => `${Z.SUROWCE[q].nazwa.toLowerCase()} ${Z.ilosc(q, ile)}`).join(', ')}.`);
    }
  });
  function rozkazyKomputera(stan, n, s, N) {
    const x = wpisSat(stan, n, s), u = x.u = x.u || { sur: {}, op: 0 }, ostry = (N.agresja || 0.03) >= 0.12, czlowiek = stan.narody[s].gracz === 'czlowiek';
    const spokoj = u.op >= 50 || (u.cof && u.op > 15); if (spokoj) u.cof = 1; else delete u.cof;
    u.pod = spokoj ? 20 : czlowiek ? 25 : ostry ? 45 : 30;
    u.sur = {}; if (!spokoj && !czlowiek) for (const k of Object.keys(Z.surowceSatelity(stan, s))) u.sur[k] = ostry ? 40 : 25;
    if (u.op >= 60 && N.skarb > 120 && !Z.bladNakazu(stan, n, s, 'opozycja')) AKCJE.nakaz(stan, n, { cel: s, co: 'opozycja' }, N);
  }

  // ---- Koniec rundy: opór, powstania, biednienie, gniew świata ----
  Z.haki.runda.push(stan => {
    for (const x of (stan.satelity || []).slice()) {
      const S = stan.narody[x.s], P = stan.narody[x.p]; if (!S.zyje || !P.zyje) continue;
      const w = x.u ? Z.wyzysk(stan, x.p, x.s).razem : 0;
      if (x.u) x.u.op = ogr(Math.round((x.u.op + Z.zmianaOporuSatelity(stan, x.p, x.s)) * 10) / 10, 0, 100);
      const bieda = (w > F.bieda.od ? F.bieda.tempo * w : 0) + (x.u && x.u.dykt ? F.dyktatura.bieda : 0);
      if (bieda) S.wyn = Math.min(F.bieda.max, Math.round(((S.wyn || 0) + bieda + F.bieda.powrot) * 1000) / 1000);
      if (!x.u || S.gracz === 'czlowiek') continue;
      const sz = Z.szansaPowstania(stan, x.p, x.s);
      if (sz > 0 && los(stan) < sz && !Z.nietykalny(stan, x.p)) {
        W.dodajUlamek(S, 'wojsko', F.powstanie.piechota); (S.casus = S.casus || {})[x.p] = stan.runda + 1;
        wpis(stan, `✊ Powstanie: ${S.nazwa} ma dość rządów państwa ${P.nazwa}!`, 'wazne', [x.p, x.s]);
        W.wypowiedzWojne(stan, x.s, x.p);
      }
    }
    zlozaSatelitow(stan);
    for (const N of Object.values(stan.narody)) if (N.wyn) { N.wyn = Math.round((N.wyn - F.bieda.powrot) * 1000) / 1000; if (N.wyn <= 0) delete N.wyn; }
    for (const p of new Set((stan.satelity || []).filter(x => x.u).map(x => x.p))) {
      const g = Z.gniewSwiata(stan, p); if (g <= 0) continue;
      swiat(stan, p, null, g + 1);   // +1 wyrównuje zwykły powrót relacji do zera
      if (g >= F.gniew.sankcje) for (const m of Z.scen(stan).grywalne || []) if (m !== p && stan.narody[m].zyje && stan.narody[m].gracz !== 'czlowiek' && Z.relacja(stan, m, p) < -15 && !Z.wSojuszu(stan, m, p) && !Z.zalezne(stan, m, p) && !Z.sankcjeOd(stan, m).some(q => q.cel === p) && los(stan) < F.gniew.szansa) W.nalozSankcje(stan, m, p);
    }
    if (stan.poZw) { stan.poZw = stan.poZw.filter(d => stan.runda - d.r < F.wcielenie.tury && wpisSat(stan, d.zw, d.prz)); if (!stan.poZw.length) delete stan.poZw; }
  });
  Z.haki.mnoznikPodatkow.push((stan, n) => -(stan.narody[n].wyn || 0));
  // złoża satelity: ostre branie (ponad F.zloze.od %, wszyscy patroni razem) je niszczy, łagodne pozwala im wrócić
  function zlozaSatelitow(stan) {
    const X = F.zloze, biora = {};
    for (const x of stan.satelity || []) for (const [k, q] of Object.entries((x.u && x.u.sur) || {})) { const w = biora[x.s] = biora[x.s] || {}; w[k] = (w[k] || 0) + q / (Z.patroni(stan, x.s).length || 1); }
    for (const [s, N] of Object.entries(stan.narody)) {
      const w = biora[s] || {}; if (!N.zlS && !Object.values(w).some(q => q > X.od)) continue;
      const z = N.zlS = N.zlS || {};
      for (const k of new Set([...Object.keys(z), ...Object.keys(w)])) { const q = w[k] || 0, v = ogr(Math.round(((z[k] === undefined ? 1 : z[k]) + (q > X.od ? -X.tempo * (q - X.od) / (100 - X.od) : X.powrot)) * 1000) / 1000, X.min, 1); if (v < 1) z[k] = v; else delete z[k]; }
      if (!Object.keys(z).length) delete N.zlS;
    }
  }

  // ---- Wybór po wygranej wojnie ----
  Z.decyzjePoWojnie = (stan, n) => (stan.poZw || []).filter(d => d.zw === n && stan.narody[d.prz].zyje && wpisSat(stan, n, d.prz));
  Z.swiezoPokonany = (stan, n, s) => Z.decyzjePoWojnie(stan, n).some(d => d.prz === s);
  // wcielić można zaraz po wygranej, a kraj podbity siłą (x.sila, js/rownowaga.js) także później, dopóki jest twoim satelitą i nie ma drugiego patrona
  Z.mozeWcielic = (stan, n, s) => { if (Z.patroni(stan, s).length > 1) return false; const x = wpisSat(stan, n, s); return !!x && (!!x.sila || Z.swiezoPokonany(stan, n, s)); };
  // po kapitulacji: człowiek wybiera w oknie, komputer od razu (mocarstw nie wciela)
  Z.poKapitulacji = function (stan, zw, prz) {
    if (stan.narody[zw].gracz === 'czlowiek') { (stan.poZw = stan.poZw || []).push({ zw, prz, r: stan.runda }); return; }
    if (Z.mocarstwo(stan, zw) && !Z.mocarstwo(stan, prz) && (stan.narody[zw].agresja || 0) >= 0.12 && Z.terytoriaNarodu(stan, prz).length <= 3 && Z.styk(stan, zw, prz)) wciel(stan, zw, prz);
  };
  Z.wcielKraj = (stan, zw, prz) => wciel(stan, zw, prz);
  function wciel(stan, zw, prz, wkr) {   // wkr = { protest }: wkroczenie wojsk do satelity
    const A = stan.narody[zw], P = stan.narody[prz], moc = Z.mocarstwo(stan, prz);
    if (stan.poZw) stan.poZw = stan.poZw.filter(d => !(d.zw === zw && d.prz === prz));
    A.licz.satelity = Math.max(0, (A.licz.satelity || 0) - 1);   // liczy się jako podbój, nie jako satelita
    A.skarb = zaokr(A.skarb + P.skarb); P.skarb = 0;             // skarbiec raz, zamiast kontrybucji za każdą prowincję
    wpis(stan, wkr ? `🏴 Wojska państwa ${A.nazwa} wkraczają do kraju satelickiego: ${P.nazwa}. Zaczyna się okupacja.` : `🏴 ${A.nazwa} wciela pokonany kraj: ${P.nazwa}.`, 'wazne', [zw, prz]);
    const gniew = (stan.agr || {})[zw];
    for (const t of Z.terytoriaNarodu(stan, prz)) W.zmienWlasciciela(stan, t, zw);
    if (wkr && stan.agr) { if (gniew) stan.agr[zw] = gniew; else delete stan.agr[zw]; }   // kraj był już twój: świat protestuje tylko relacjami
    W.przeliczFronty(stan); W.synchronizuj(stan, zw);
    swiat(stan, zw, prz, wkr ? wkr.protest : moc ? F.wcielenie.mocarstwo : F.wcielenie.relacje);
  }
})(typeof window !== 'undefined' ? window : globalThis);
