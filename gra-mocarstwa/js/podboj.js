// ============================================================================
//  MOCARSTWA – trudniejszy podbój: wojna z mocarstwem w trzech etapach, powszechna mobilizacja, zmęczona armia zwycięzcy,
//  koszt wielkiego imperium, gniew za ogromną armię, bunty podbitych mocarstw z pomocą z zagranicy, kontrofensywa komputera,
//  pokój na warunkach przegrywającego, kapitulacja całego kraju
//  Równowaga świata i koalicja: js/rownowaga.js. Sztab: js/sztab.js. Objaśnienia: js/opisy.js.
//  Stan wojny w: tr = { państwo: ile miało terytoriów na początku wojny }, lim = { r, p } – front na początku tury (najdalszy ruch na turę)
//  Stan państwa: N.mobP = tura powszechnej mobilizacji, N.zmP = do tej tury armia odpoczywa po podboju, N.imp = { m, s } podbite mocarstwa i małe kraje,
//    N.kofR = tura kontrofensywy, N.ofR = tura oferty pokoju; stan.podM = { podbite mocarstwo: zwycięzca }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { zaokr, ogr, wpis } = W;
  const F = Z.ZASADY.podboj = {
    // etapy wojny z mocarstwem: premia obrońcy i najdalszy ruch frontu na turę; wielkie kraje (co najmniej „duze” terytoriów) – ruch × duzeMnoz
    etapy: [{ nazwa: 'Granica', obrona: 0, limit: 45 }, { nazwa: 'Głąb kraju', obrona: 0.15, limit: 35 }, { nazwa: 'Stolica', obrona: 0.3, limit: 25 }], duze: 8, duzeMnoz: 2,
    // napadnięte mocarstwo: raz na wojnę nowi żołnierze (część armii, co najmniej „min” tys.) i premia do siły
    mobilizacja: { zolnierze: 0.35, min: 30, sila: 0.15, trwa: 4, prog: 0.6, co: 10 },
    zmeczenie: { tury: 2, sila: 0.1 },                                          // po podbiciu mocarstwa: słabszy atak
    imperium: { moc: 0.02, maly: 0.005, wolne: 3, max: 0.2, poparcie: 0.15 },     // podatki i poparcie za każdy podbity kraj
    armia: { prog: 3, od: 12, gniew: 3, max: 30 },                              // armia ponad „prog” średniej mocarstw budzi gniew świata
    bunty: { opor: 0.7, ilu: 2, relacje: -20, bron: 0.15, trwa: 6, kasa: 0.15 }, // wrogowie zwycięzcy pomagają podbitemu mocarstwu
    kontra: { front: -20, sila: 0.5, premia: 0.3, trwa: 2, co: 6, koszt: 0.1, szansa: 0.4 },
    kapitulacja: { przewaga: 4, tury: 4, szansa: 0.35, zgoda: 3, od: 3, front: 50, wklad: 1.5 },
    oferta: { front: -25, sila: 0.75, co: 4, kasa: 0.3, przyjmie: 1.8 }
  };
  const naz = (stan, n) => stan.narody[n].nazwa, czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); }, los = Z.losSztabu, zle = blad => ({ ok: false, blad });
  const moce = stan => Object.keys(stan.narody).filter(n => stan.narody[n].zyje && Z.mocarstwo(stan, n));
  const dziala = stan => !stan.misja && !stan.org;   // wyzwania i kampanie mają własną równowagę
  const sily = (stan, a, b) => Z.silaNaFroncie(stan, a, b) / Math.max(0.001, Z.silaNaFroncie(stan, b, a));
  const poczatek = (stan, w) => w.tr || (w.tr = { [w.a]: Z.terytoriaNarodu(stan, w.a).length, [w.b]: Z.terytoriaNarodu(stan, w.b).length });

  // ---- Etapy wojny ----------------------------------------------------------------------------------------------------------
  // jaka część kraju prz jest już zdobyta przez zw w tej wojnie (0–1)
  Z.zdobytaCzesc = function (stan, zw, prz) {
    const w = Z.wojna(stan, zw, prz); if (!w) return 0;
    const teraz = Z.terytoriaNarodu(stan, prz).length, ile = Math.max(1, (w.tr || {})[prz] || teraz);
    return ogr((Math.max(0, ile - teraz) + Math.max(0, w.a === zw ? w.postep : -w.postep) / 100) / ile, 0, 1);
  };
  // etap na początku tury: ruch w trakcie tury nie zmienia jej limitu
  const odPoczatku = (stan, w, fn) => { if (!w || !w.lim || w.lim.r !== stan.runda) return fn(); const p = w.postep; w.postep = w.lim.p; try { return fn(); } finally { w.postep = p; } };
  // etap wojny zw z mocarstwem prz: 0 granica, 1 głąb kraju, 2 stolica; null = zwykła wojna
  Z.etapWojny = function (stan, zw, prz) { if (!dziala(stan) || !Z.mocarstwo(stan, prz) || !Z.wWojnie(stan, zw, prz)) return null; const c = Z.zdobytaCzesc(stan, zw, prz); return c < 1 / 3 ? 0 : c < 2 / 3 ? 1 : 2; };
  // najdalszy ruch frontu w tej turze
  Z.limitFrontu = function (stan, zw, prz) { const e = odPoczatku(stan, Z.wojna(stan, zw, prz), () => Z.etapWojny(stan, zw, prz)); return e === null ? null : F.etapy[e].limit * (((Z.wojna(stan, zw, prz).tr || {})[prz] || 1) >= F.duze ? F.duzeMnoz : 1); };
  Z.zostaloFrontu = function (stan, zw, prz) { const l = Z.limitFrontu(stan, zw, prz), w = Z.wojna(stan, zw, prz); if (l === null) return null; const p = w.lim && w.lim.r === stan.runda ? (w.postep - w.lim.p) * (w.a === zw ? 1 : -1) : 0; return Math.max(0, Math.round(l - p)); };
  function przytnij(stan, w, przed) {
    if (!dziala(stan)) return; poczatek(stan, w);
    if (!w.lim || w.lim.r !== stan.runda) w.lim = { r: stan.runda, p: przed };
    const ruch = w.postep - w.lim.p; if (!ruch) return;
    const zw = ruch > 0 ? w.a : w.b, prz = ruch > 0 ? w.b : w.a, l = Z.limitFrontu(stan, zw, prz);
    if (l !== null && Math.abs(ruch) > l) { w.postep = zaokr(w.lim.p + Math.sign(ruch) * l); delete w.o; }
  }
  { const po = Z.poAtaku, przesun = Z.przesunFront, obrona = Z.premiaObroncy, front = Z.mnoznikFrontu;
    Z.poAtaku = function (stan, w, n, ruch, k) { const przed = zaokr(w.postep - (w.a === n ? ruch : -ruch)); po(stan, w, n, ruch, k); przytnij(stan, w, przed); };
    Z.przesunFront = function (stan, w, r) { const przed = w.postep; przesun(stan, w, r); przytnij(stan, w, przed); };
    Z.premiaObroncy = (stan, n, x) => { const e = x ? Z.etapWojny(stan, x, n) : null; return obrona(stan, n, x) + (e ? F.etapy[e].obrona : 0); };
    Z.mnoznikFrontu = (stan, n, x) => { const v = front(stan, n, x), N = stan.narody[n]; return N.zmP >= stan.runda && (Z.wojna(stan, n, x) || {}).a === n ? v * (1 - F.zmeczenie.sila) : v; }; }
  Z.haki.ziemia.push((stan, t, stary, nowy) => { const w = Z.wojna(stan, stary, nowy); if (w) delete w.lim; });

  // ---- Powszechna mobilizacja napadniętego mocarstwa -----------------------------------------------------------------------------
  Z.haki.wojna.push((stan, a, b) => {
    if (!dziala(stan)) return; const B = stan.narody[b], Q = F.mobilizacja;
    if (stan.podM && stan.podM[a] === b) { pomocBuntowi(stan, a, b); return; }
    if (!Z.mocarstwo(stan, a) || !Z.mocarstwo(stan, b) || Z.zalezne(stan, a, b) || Z.agresorSwiata(stan) === b || stan.runda - (B.mobP === undefined ? -99 : B.mobP) < Q.co) return;
    if (Z.silaWojska(stan, a) < Q.prog * Z.silaWojska(stan, b)) return;   // słabego napastnika odpiera zwykłe wojsko
    const ile = Math.round(Math.max(Q.min, Z.zolnierze(B) * Q.zolnierze)); B.mobP = stan.runda;
    W.dodajUlamek(B, 'wojsko', ile / Z.DZIALY.wojsko.jedn.krok); Z.premiaFrontu(stan, b, a, Q.sila, Q.trwa, 'powszechna mobilizacja');
    wpis(stan, `📯 Powszechna mobilizacja: ${B.nazwa} powołuje ${ile} tys. żołnierzy.`, 'wazne', [a, b]);
  });

  // ---- Podbite mocarstwo: zmęczona armia zwycięzcy, bunty, koszt imperium -----------------------------------------------------------
  const podbil = (stan, zw) => { const N = stan.narody[zw]; if (!dziala(stan) || !N) return; N.zmP = stan.runda + F.zmeczenie.tury; raport(N, `😮‍💨 Armia odpoczywa po podboju: atak słabszy o ${Math.round(F.zmeczenie.sila * 100)}% jeszcze ${F.zmeczenie.tury} tury.`); };
  Z.haki.satelita.push((stan, s, pat, dobrowolnie) => { if (dobrowolnie || !dziala(stan) || !Z.mocarstwo(stan, s)) return; podbil(stan, pat); (stan.podM = stan.podM || {})[s] = pat; });
  Z.haki.upadek.push((stan, n, zw) => { if (zw && Z.mocarstwo(stan, n)) podbil(stan, zw); if (stan.podM) for (const s of Object.keys(stan.podM)) if (s === n || stan.podM[s] === n) delete stan.podM[s]; for (const k of ['mobP', 'zmP', 'imp', 'kofR', 'ofR']) delete stan.narody[n][k]; });
  // kto za granicą pomoże podbitemu mocarstwu
  Z.pomocnicyBuntu = (stan, s, pat) => moce(stan).filter(x => x !== s && x !== pat && !Z.patron(stan, x) && !Z.wSojuszu(stan, x, pat) && Z.relacja(stan, x, pat) < F.bunty.relacje).sort((a, b) => Z.relacja(stan, a, pat) - Z.relacja(stan, b, pat)).slice(0, F.bunty.ilu);
  function pomocBuntowi(stan, s, pat) {
    const l = Z.pomocnicyBuntu(stan, s, pat); delete stan.podM[s]; if (!l.length) return;
    for (const x of l) { const N = stan.narody[x]; if (czlowiek(N)) continue; const c = zaokr(Math.max(0, N.skarb) * F.bunty.kasa); N.skarb = zaokr(N.skarb - c); stan.narody[s].skarb = zaokr(stan.narody[s].skarb + c); }
    Z.premiaFrontu(stan, s, pat, F.bunty.bron, F.bunty.trwa, 'broń z zagranicy');
    wpis(stan, `✊ Buntownikom (${naz(stan, s)}) pomagają: ${l.map(x => naz(stan, x)).join(', ')}.`, 'wazne', [s, pat].concat(l));
  }
  Z.haki.mnoznikPodatkow.push((stan, n) => { const I = stan.narody[n].imp, Q = F.imperium; return I ? -Math.min(Q.max, I.m * Q.moc + Math.max(0, I.s - Q.wolne) * Q.maly) : 0; });
  Z.kosztImperium = (stan, n) => { const I = stan.narody[n].imp, Q = F.imperium; return I ? Math.min(Q.max, I.m * Q.moc + Math.max(0, I.s - Q.wolne) * Q.maly) : 0; };
  Z.haki.poparcie.push((stan, n, N, dodaj) => { if (N.imp && N.imp.m) dodaj('wielkie imperium', -F.imperium.poparcie * N.imp.m); });

  // ---- Kapitulacja całego kraju: cała ziemia przechodzi do zwycięzcy i zostaje pod okupacją -----------------------------------------------
  Z.bladKapitulacji = function (stan, zw, prz) {
    if (!Z.wWojnie(stan, zw, prz)) return 'Nie ma wojny.'; if (!dziala(stan)) return 'Nie w tym trybie.'; if (Z.nietykalny(stan, prz)) return 'Chronią go głowice jądrowe.';
    if (!Z.mocarstwo(stan, zw)) return 'Tylko dla mocarstw.'; if (Z.rozejm(stan, zw, prz)) return 'Trwa rozejm.';
    const trwa = stan.runda - Z.wojna(stan, zw, prz).od; if (Z.mocarstwo(stan, prz) && trwa < F.kapitulacja.od) return `Mocarstwo nie podda się przed ${F.kapitulacja.od}. turą wojny (trwa ${trwa}).`;
    const inny = Z.wrogowie(stan, prz).find(x => x !== zw && Z.wkladWojenny(stan, x, prz) > Z.wkladWojenny(stan, zw, prz) * F.kapitulacja.wklad + 20);
    return inny ? `Większy wkład w tę wojnę ma ${naz(stan, inny)}.` : null;
  };
  // czy państwo prz widzi, że nie ma szans: { gotowe, sily, czesc }
  Z.beznadziejna = function (stan, zw, prz, prog) { const s = sily(stan, zw, prz), c = Z.zdobytaCzesc(stan, zw, prz); return { gotowe: s >= prog && c * 100 >= F.kapitulacja.front, sily: s, czesc: c }; };
  Z.kapitulujCaly = function (stan, zw, prz) {
    wpis(stan, `🏳 Bezwarunkowa kapitulacja: ${naz(stan, prz)} oddaje cały kraj. Okupuje go ${naz(stan, zw)}.`, 'wazne', moce(stan).concat(prz));
    const A = stan.narody[zw], ile = (A.licz || {}).satelity || 0; Z.wcielKraj(stan, zw, prz); if (ile) A.licz.satelity = ile;
    if (Z.dodajGniew) Z.dodajGniew(stan, zw, (Z.mocarstwo(stan, prz) ? 10 : 2) * (Z.lagodniejszyGniew ? Z.lagodniejszyGniew(stan, prz) : 1));
  };
  W.NAZWY_PROP.kapit = 'kapitulacji'; W.NAZWY_PROP.pokojW = 'pokoju na warunkach'; Z.PROP_WOJENNE.push('kapit', 'pokojW');
  Z.haki.propozycja.kapit = {
    blad: (stan, n, cel) => Z.bladKapitulacji(stan, n, cel), przyjmij: (stan, p) => Z.kapitulujCaly(stan, p.od, p.do),
    odmowa: (stan, p) => raport(stan.narody[p.od], `🏳 ${naz(stan, p.do)} odrzuca kapitulację.`),
    ocen: (stan, p) => { const b = Z.beznadziejna(stan, p.od, p.do, F.kapitulacja.zgoda); return b.gotowe ? true : { zgoda: false, powod: b.czesc * 100 < F.kapitulacja.front ? `trzyma jeszcze ${Math.round((1 - b.czesc) * 100)}% kraju` : `ma jeszcze dość wojska (potrzeba przewagi ×${F.kapitulacja.zgoda}, masz ×${Z.liczba(b.sily, 1)})` }; },
    opis: () => 'żąda <b>bezwarunkowej kapitulacji</b>: oddajesz cały kraj'
  };

  // ---- Pokój na warunkach: przegrywający oddaje ziemię, pieniądze i placówki ---------------------------------------------------------
  Z.ofertaPokoju = function (stan, n, x) {   // co przegrywający n może oddać zwycięzcy x
    const l = Z.terytoriaNarodu(stan, n).length > 1 ? Z.ziemieZaPokoj(stan, n, x) : [], N = stan.narody[n];
    return { t: l[0] || null, kasa: zaokr(Math.max(0, N.skarb) * F.oferta.kasa), pl: Z.placowkiDoOddania ? Z.placowkiDoOddania(stan, n, x).slice(0, 3) : [] };
  };
  const opisOferty = (stan, p) => [p.t && stan.t[p.t] ? Z.nazwaT(stan, p.t) : null, p.kasa > 0 ? Z.kasa(p.kasa) : null, 'reparacje', (p.pl || []).length ? `placówki: ${p.pl.length}` : null].filter(Boolean).join(', ');
  Z.haki.propozycja.pokojW = {
    blad: (stan, n, cel) => (!Z.wWojnie(stan, n, cel) ? 'Nie ma wojny.' : null),
    przyjmij: (stan, p) => {
      const A = stan.narody[p.od], B = stan.narody[p.do], c = Math.min(Math.max(0, A.skarb), p.kasa || 0), t = opisOferty(stan, p);
      A.skarb = zaokr(A.skarb - c); B.skarb = zaokr(B.skarb + c); if (p.t && stan.t[p.t] && stan.t[p.t].w === p.od && Z.terytoriaNarodu(stan, p.od).length > 1) W.zmienWlasciciela(stan, p.t, p.do);
      if ((p.pl || []).length && Z.oddajPlacowki) Z.oddajPlacowki(stan, p.od, p.do, p.pl);
      stan.przywileje.push({ od: p.od, dla: p.do, do: stan.runda + Z.ZASADY.przywilejTury }); Z.koniecWojny(stan, p.od, p.do); W.przeliczFronty(stan);
      for (const x of [p.od, p.do]) if (stan.narody[x].zyje) W.synchronizuj(stan, x);
      wpis(stan, `🕊 Pokój na warunkach: ${naz(stan, p.od)} oddaje państwu ${naz(stan, p.do)}: ${t}.`, 'wazne', [p.od, p.do]);
    },
    ocen: (stan, p) => (sily(stan, p.do, p.od) < F.oferta.przyjmie || (stan.narody[p.do].zm || 0) >= 40 ? true : { zgoda: false, powod: 'chce zdobyć więcej' }),
    opis: (stan, p) => `prosi o <b>pokój</b> i oddaje: <b>${opisOferty(stan, p)}</b>`
  };

  // ---- Koniec rundy ---------------------------------------------------------------------------------------------------------------
  Z.haki.runda.push(stan => {
    if (!dziala(stan)) return;
    for (const w of stan.wojny) poczatek(stan, w);
    for (const n of moce(stan)) {
      const N = stan.narody[n], sat = (stan.satelity || []).filter(x => x.p === n && x.sila).map(x => x.s), podb = Z.podbite ? Z.podbite(stan, n).filter(x => !(Z.wcielonyKraj && Z.wcielonyKraj(stan, n, x))) : [], l = [...new Set(sat.concat(podb))].filter(x => x !== n), m = l.filter(x => Z.mocarstwo(stan, x)).length;
      if (l.length) N.imp = { m, s: l.length - m }; else delete N.imp;
      if (N.zmP < stan.runda) delete N.zmP;
      // ogromna armia budzi strach
      const Q = F.armia; if (stan.runda >= Q.od && Z.gniewPodboju(stan, n) < Q.max && Z.silaWojska(stan, n) > Q.prog * Z.sredniaSilaMocarstw(stan)) { Z.dodajGniew(stan, n, Q.gniew); raport(N, `🛡️ ⚠ Świat boi się twojej armii: gniew +${Q.gniew}.`); }
    }
    // pomoc dla podbitych mocarstw
    if (stan.podM) { for (const [s, pat] of Object.entries(stan.podM)) { const x = (stan.satelity || []).find(q => q.s === s && q.p === pat); if (!x) { delete stan.podM[s]; continue; } const l = Z.pomocnicyBuntu(stan, s, pat); if (l.length && x.u) { x.u.op = ogr(Math.round((x.u.op + F.bunty.opor * l.length) * 10) / 10, 0, 100); if (stan.runda % 4 === 0) raport(stan.narody[pat], `✊ ${l.map(y => naz(stan, y)).join(', ')} wspiera ruch oporu: ${naz(stan, s)}.`); } } if (!Object.keys(stan.podM).length) delete stan.podM; }
    for (const w of stan.wojny.slice()) for (const [zw, prz] of [[w.a, w.b], [w.b, w.a]]) {
      if (!stan.wojny.includes(w) || czlowiek(stan.narody[prz]) || !stan.narody[prz].zyje || !stan.narody[zw].zyje) continue;
      const P = stan.narody[prz], K = F.kapitulacja, Q = F.kontra;
      // bez szans: komputer sam kapituluje
      if (stan.runda - w.od >= K.tury && (Z.mocarstwo(stan, prz) || czlowiek(stan.narody[zw])) && !Z.bladKapitulacji(stan, zw, prz) && Z.beznadziejna(stan, zw, prz, K.przewaga).gotowe && los(stan) < K.szansa) { Z.kapitulujCaly(stan, zw, prz); continue; }
      // kontrofensywa: przegrywający, ale wciąż silny, zbiera siły i uderza
      if (!Z.mocarstwo(stan, prz) || Z.postep(stan, prz, zw) > Q.front || stan.runda - (P.kofR === undefined ? -99 : P.kofR) < Q.co || P.skarb < 30 || Z.rozejm(stan, prz, zw)) continue;
      const s = sily(stan, prz, zw); if (s < Q.sila || s > 1.6 || los(stan) >= Q.szansa) continue;
      P.kofR = stan.runda; P.skarb = zaokr(P.skarb * (1 - Q.koszt)); w['p' + (w.a === prz ? 'a' : 'b')] = 'natarcie'; Z.premiaFrontu(stan, prz, zw, Q.premia, Q.trwa + 1, 'kontrofensywa');
      wpis(stan, `↩️ ⚔ ${P.nazwa} rusza do kontrofensywy przeciw państwu ${naz(stan, zw)}.`, 'wazne', [prz, zw]);
    }
  });

  // ---- Doradca i komputer -----------------------------------------------------------------------------------------------------------
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    if (!dziala(stan) || !Z.mocarstwo(stan, n)) return;
    for (const x of Z.wrogowie(stan, n)) if (!Z.bladKapitulacji(stan, n, x) && Z.beznadziejna(stan, n, x, F.kapitulacja.zgoda).gotowe) dodaj({ id: 'kapit' + x, w: 90, t: `${naz(stan, x)} nie ma już szans. Możesz zażądać kapitulacji całego kraju.`, okno: 'wojna:' + x, wazne: true });
    if (N.zmP >= stan.runda && !Z.wrogowie(stan, n).length) dodaj({ id: 'zmp', w: 50, t: `Armia odpoczywa po podboju. Nową wojnę zacznij od tury ${N.zmP + 1}.`, okno: 'wojsko' });
  });
  WP.gdyAI.push(AI => {
    const stare = AI.dowodzenie;
    AI.dowodzenie = function (stan, n, N) {
      stare(stan, n, N); if (!dziala(stan) || !Z.mocarstwo(stan, n) || !N.zyje) return;
      const Q = F.oferta;
      for (const x of Z.wrogowie(stan, n)) {
        if (!Z.wWojnie(stan, n, x) || stan.propozycje.some(p => p.od === n && p.do === x)) continue;
        // zwycięzca żąda kapitulacji
        if (!Z.bladKapitulacji(stan, n, x) && !czlowiek(stan.narody[x]) && Z.mocarstwo(stan, x) && Z.beznadziejna(stan, n, x, F.kapitulacja.przewaga).gotowe) { Z.akcja(stan, n, { typ: 'warunki', co: 'kapit', cel: x }); if (!Z.wWojnie(stan, n, x)) continue; }
        // przegrywający prosi o pokój
        if (Z.wojna(stan, n, x).od >= stan.runda - 1 || stan.runda - (N.ofR === undefined ? -99 : N.ofR) < Q.co) continue;
        const wyn = Z.wynikWojny(stan, n, x), zlePo = Z.postep(stan, n, x) <= Q.front || (wyn && wyn.stracone > wyn.zajete);
        if (zlePo && sily(stan, n, x) < Q.sila) { N.ofR = stan.runda; Z.akcja(stan, n, { typ: 'warunki', co: 'pokojW', cel: x }); }
      }
    };
  });
  // akcja gry: { typ: 'warunki', co: 'kapit' | 'pokojW', cel }
  W.AKCJE.warunki = function (stan, n, a) {
    if (a.co === 'kapit') return W.propozycja(stan, n, a.cel, { typ: 'kapit' });
    if (a.co !== 'pokojW') return zle('Nieznane polecenie.'); if (!Z.wWojnie(stan, n, a.cel)) return zle('Nie ma wojny.');
    return W.propozycja(stan, n, a.cel, Object.assign({ typ: 'pokojW' }, Z.ofertaPokoju(stan, n, a.cel)));
  };
})(typeof window !== 'undefined' ? window : globalThis);
