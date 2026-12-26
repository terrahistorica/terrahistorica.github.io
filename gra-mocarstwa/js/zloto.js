// ============================================================================
//  MOCARSTWA – złoto na czas kryzysu: ratunek państwa, omijanie sankcji, ostatnia szansa na wojnie, waluta oparta na złocie
//  Bank złota (rezerwa, premia) bez zmian: js/logika.js. Okno: Sklep → Surowce (js/okno-zlota.js). Objaśnienia: js/opisy.js.
//  Stan: N.zl = { l: { działanie: [ile razy, tura ostatniego użycia] }, kr: ochrona przed kryzysem świata do tury, ew: rząd ewakuowany do tury, wal: waluta na złocie od tury, walP: tura ostatniej paniki, pan: panika do tury }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, wpis, los } = W;
  const F = Z.ZASADY.zloto = {
    wzrost: 0.25, przerwa: 3,   // każde następne użycie tego samego działania droższe o 25%; to samo działanie raz na 3 tury
    kurs: 1.5,                  // ile razy więcej warte jest złoto w kryzysie niż na rynku (spłata długu, zakupy mimo sankcji)
    skarb: { prog: 0.15, tury: 1.2 }, inflacja: { prog: 7, zbij: 8 }, surowiec: 8, sprzet: 45, rozejm: 3, rozejmPrzerwa: 6,
    general: 0.7, sojusznik: 0.65, relacje: 10, ewakuacja: { postep: 55, tury: 5, obrona: 0.25, poparcie: 0.8 },
    waluta: { start: 0.35, panika: 0.2, inflacja: -4, mod: { kontrakty: 0.05, podatki: 0.03, wplywy: 0.08, poparcie: 0.2 }, zuzycie: 0.1, strach: { tury: 4, inflacja: 9, mod: { podatki: -0.08, poparcie: -1.2, kontrakty: -0.08 } }, przerwa: 8 }
  };
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); };
  const tur = t => `${t} ${t === 1 ? 'turę' : t % 10 >= 2 && t % 10 <= 4 && (t < 10 || t > 20) ? 'tury' : 'tur'}`, zl = N => N.zl || (N.zl = { l: {} });
  Z.zlotoRazem = N => (N.sur.zloto || 0) + (N.bank ? N.bank.ile : 0);
  // ile jednostek złota pokryje kwotę w kryzysie
  const zaKwote = kwota => Math.max(1, Math.ceil(kwota / (Z.SUROWCE.zloto.cena * F.kurs)));
  const zabierz = (N, ile) => { const m = Math.min(Math.floor(N.sur.zloto || 0), ile); N.sur.zloto = Math.round((N.sur.zloto - m) * 100) / 100; N.bank.ile -= ile - m; if (!(N.bank.ile > 0)) { N.bank.ile = 0; N.bank.premia = 0; } };
  const odciety = (stan, n) => (stan.sankcje || []).some(x => x.do >= stan.runda && x.cel === n) || (Z.embargoNa ? Z.embargoNa(stan, n).length > 0 : false) || (stan.embarga || []).some(e => e.na === n && e.do >= stan.runda) || Z.blokadySurowcow(stan, n).size > 0 || (Z.zamknietePrzed && Z.zamknietePrzed(stan, n).length > 0);
  const zlePolozenie = (stan, n) => Z.wrogowie(stan, n).map(x => ({ x, p: Z.postep(stan, x, n) })).sort((a, b) => b.p - a.p)[0] || null;   // najgroźniejszy front

  // kiedy(stan, n) → powód zamknięcia albo null; ile(stan, n, a) → złoto; cele(stan, n) → lista państw; zrob(stan, n, a, N) → tekst
  Z.ZLOTO_KRYZYS = {
    dlug: { grupa: 'Ratunek państwa', nazwa: 'Spłata długu złotem', ikona: '🏦', kiedy: (s, n) => (Z.dlugi(s, n).length ? null : 'Gdy masz dług'), ile: (s, n) => zaKwote((Z.dlugi(s, n)[0] || { ile: 0 }).ile), op: () => 'cały najstarszy dług znika',
      zrob: (s, n) => { const k = Z.dlugi(s, n)[0]; s.narody[k.od].skarb = zaokr(s.narody[k.od].skarb + k.ile); s.kredyty = s.kredyty.filter(x => x !== k); return `Dług spłacony: ${Z.kasa(k.ile)} (${naz(s, k.od)}).`; } },
    skarb: { grupa: 'Ratunek państwa', nazwa: 'Ratunek dla skarbu', ikona: '🆘', kiedy: (s, n) => (s.runda > 2 && s.narody[n].skarb < Z.podatki(s, n).netto * F.skarb.prog ? null : 'Gdy skarbiec jest prawie pusty'), ile: (s, n) => 6, op: (s, n) => `od razu ${Z.kasa(zaokr(Math.max(20, Z.podatki(s, n).netto * F.skarb.tury)))}`,
      zrob: (s, n, a, N) => { const c = zaokr(Math.max(20, Z.podatki(s, n).netto * F.skarb.tury)); N.skarb = zaokr(N.skarb + c); return `Skarbiec: +${Z.kasa(c)}.`; } },
    inflacja: { grupa: 'Ratunek państwa', nazwa: 'Obrona waluty', ikona: '💱', kiedy: (s, n) => ((s.narody[n].go || {}).inf >= F.inflacja.prog ? null : `Gdy inflacja przekroczy ${F.inflacja.prog}%`), ile: () => 5, op: () => `inflacja od razu −${F.inflacja.zbij} pkt`,
      zrob: (s, n, a, N) => { const g = N.go, p = g.inf; g.inf = Math.max(2, Math.round((g.inf - F.inflacja.zbij) * 10) / 10); g.dr = 0; g.k = Math.round(Math.max(0, g.inf - Z.ZASADY.finanse.inflacja.bez) * 10) / 1000; return `Inflacja: ${Z.liczba(p, 1)}% → ${Z.liczba(g.inf, 1)}%.`; } },
    kryzys: { grupa: 'Ratunek państwa', nazwa: 'Tarcza przed kryzysem świata', ikona: '☂️', kiedy: (s, n) => (!s.kryzys ? 'Gdy na świecie trwa kryzys' : (s.narody[n].zl || {}).kr >= s.runda ? 'Już działa' : null), ile: () => 5, op: s => `kryzys omija cię do końca${s.kryzys ? ` (${tur(Math.max(1, s.kryzys.do - s.runda + 1))})` : ''}`,
      zrob: (s, n, a, N) => { zl(N).kr = s.kryzys.do; return 'Kryzys świata już ci nie szkodzi.'; } },
    surowiec: { grupa: 'Omijanie sankcji', nazwa: 'Tajny transport surowców', ikona: '🚚', wybor: 'surowiec', kiedy: (s, n) => (odciety(s, n) ? null : 'Gdy trwają sankcje, embargo albo blokada'), ile: (s, n, a) => zaKwote((Z.SUROWCE[a.s] || Z.SUROWCE.ropa).cena * F.surowiec * 1.2), op: () => `${F.surowiec} tys. t wybranego surowca od razu`,
      blad: (s, n, a) => (Z.SUROWCE[a.s] && !Z.SUROWCE[a.s].spec && a.s !== 'zloto' && Z.jestSurowiec(s, a.s) ? null : 'Wybierz surowiec.'), zrob: (s, n, a) => { W.dodajSurowiec(s, n, a.s, F.surowiec); return `${Z.SUROWCE[a.s].nazwa}: +${Z.ilosc(a.s, F.surowiec)}.`; } },
    sprzet: { grupa: 'Omijanie sankcji', nazwa: 'Broń bez pytań', ikona: '📦', wybor: 'sprzet', kiedy: (s, n) => (odciety(s, n) || Z.wrogowie(s, n).length ? null : 'Gdy trwają sankcje, blokada albo wojna'), ile: () => zaKwote(F.sprzet), op: () => `sprzęt za ${Z.kasa(F.sprzet)} od razu w armii`,
      blad: (s, n, a) => (Z.sprzetZaZloto(s, n).some(x => x.typ === a.s) ? null : 'Wybierz sprzęt.'), zrob: (s, n, a, N) => { const x = Z.sprzetZaZloto(s, n).find(y => y.typ === a.s); W.dodajSprzet(N, x.typ, x.ile); return `${Z.nazwaSprzetu(s, x.typ)}: +${x.ile}.`; } },
    rozejm: { grupa: 'Ostatnia szansa na wojnie', nazwa: 'Wykup rozejmu', ikona: '🕊️', wybor: 'wrog', kiedy: (s, n) => (Z.wrogowie(s, n).length ? null : 'W czasie wojny'), ile: (s, n, a) => 7 + (a.cel && Z.wWojnie(s, n, a.cel) ? Math.round(Math.max(0, Z.postep(s, a.cel, n)) / 15) : 0), op: () => `front stoi ${tur(F.rozejm)}, wróg nie może odmówić`,
      cele: (s, n) => Z.wrogowie(s, n).filter(x => !Z.rozejm(s, n, x)), blad: (s, n, a) => { const w = Z.wojna(s, n, a.cel); return w.zlR !== undefined && w.zlR + F.rozejmPrzerwa > s.runda ? `Na tej wojnie znów za ${tur(w.zlR + F.rozejmPrzerwa - s.runda)}.` : null; },
      zrob: (s, n, a) => { const w = Z.wojna(s, n, a.cel); w.roz = w.rozR = s.runda + F.rozejm - 1; w.zlR = s.runda; wpis(s, `🕊 Rozejm na ${tur(F.rozejm)}: ${naz(s, n)} i ${naz(s, a.cel)}. Front stoi w miejscu.`, 'wazne', [n, a.cel]); return `Rozejm: ${naz(s, a.cel)}, ${tur(F.rozejm)}.`; } },
    general: { grupa: 'Ostatnia szansa na wojnie', nazwa: 'Przekup generała wroga', ikona: '🎖️', wybor: 'wrog', kiedy: (s, n) => (Z.wrogowie(s, n).some(x => Z.generalowieNaFroncie(s, x, n).length) ? null : 'Gdy walczy z tobą obcy generał'), ile: () => 6, op: () => `szansa ${Math.round(F.general * 100)}%: wróg traci najlepszego generała`,
      cele: (s, n) => Z.wrogowie(s, n).filter(x => Z.generalowieNaFroncie(s, x, n).length), zrob: (s, n, a) => { const K = s.narody[a.cel]; if (los(s) >= F.general) { raport(K, `🎖️ ${naz(s, n)} próbuje przekupić twojego generała. Odmówił.`); return 'Generał wziął złoto, ale został przy swoich.'; } const g = Z.generalowieNaFroncie(s, a.cel, n).sort((x, y) => y.p - x.p)[0]; K.woj.gen = K.woj.gen.filter(x => x !== g); wpis(s, `🎖️ Generał porzuca wojsko: ${K.nazwa}.`, 'wojna', [n, a.cel]); return `${Z.GENERALOWIE[g.s].nazwa} porzuca wojsko państwa ${K.nazwa}.`; } },
    sojusznik: { grupa: 'Ostatnia szansa na wojnie', nazwa: 'Namów sojusznika wroga', ikona: '🤝', wybor: 'wrog', kiedy: (s, n) => (Z.sojusznicyWroga(s, n).length ? null : 'Gdy walczysz z kilkoma sojusznikami'), ile: () => 11, op: () => `szansa ${Math.round(F.sojusznik * 100)}%: to państwo wychodzi z wojny z tobą`,
      cele: (s, n) => Z.sojusznicyWroga(s, n), zrob: (s, n, a) => { const K = s.narody[a.cel]; if (los(s) >= F.sojusznik) { Z.zmienRelacje(s, n, a.cel, -5); return `${K.nazwa} bierze złoto i walczy dalej.`; } s.wojny = s.wojny.filter(w => !((w.a === n && w.b === a.cel) || (w.a === a.cel && w.b === n))); s.relacje[W.klucz(n, a.cel)] = -25; W.przeliczFronty(s); for (const x of Z.wrogowie(s, n)) if (s.narody[x].zyje) Z.zmienRelacje(s, x, a.cel, -F.relacje); wpis(s, `🤝 ${K.nazwa} wychodzi z wojny: ${naz(s, n)}.`, 'wazne', [n, a.cel]); return `${K.nazwa} zawiera z tobą pokój.`; } },
    ewakuacja: { grupa: 'Ostatnia szansa na wojnie', nazwa: 'Ewakuacja rządu', ikona: '🚁', kiedy: (s, n) => { const q = zlePolozenie(s, n); return (s.narody[n].zl || {}).ew >= s.runda ? 'Już działa' : q && (q.p >= F.ewakuacja.postep || (Z.miasta(s, n).some(m => m.t === s.narody[n].stolica && m.okr))) ? null : 'Gdy wróg jest blisko stolicy'; }, ile: () => 10, op: () => `obrona +${Math.round(F.ewakuacja.obrona * 100)}% na ${tur(F.ewakuacja.tury)}, poparcie +${Z.liczba(F.ewakuacja.poparcie * 5, 0)}%`,
      zrob: (s, n, a, N) => { zl(N).ew = s.runda + F.ewakuacja.tury - 1; W.dodajUlamek(N, 'stabilnosc', F.ewakuacja.poparcie); wpis(s, `🚁 ${N.nazwa}: rząd opuszcza stolicę i walczy dalej.`, 'wojna', [n]); return `Rząd jest bezpieczny. Obrona +${Math.round(F.ewakuacja.obrona * 100)}% przez ${tur(F.ewakuacja.tury)}.`; } }
  };
  // z kim walczysz, a jednocześnie jest sojusznikiem innego twojego wroga (nie patron i nie satelita)
  Z.sojusznicyWroga = (stan, n) => { const l = Z.wrogowie(stan, n); return l.filter(x => !Z.patron(stan, x) && l.some(y => y !== x && Z.wSojuszu(stan, x, y))); };
  // najlepszy znany sprzęt każdego rodzaju, ile sztuk przywiozą
  Z.sprzetZaZloto = function (stan, n) {
    const w = []; for (const typ of Object.keys(Z.SPRZET)) { if (!Z.znaTechnologie(stan, n, typ)) continue; const c = Z.SPRZET[typ].cena, ile = Math.floor(F.sprzet / c); if (c > 0 && ile >= 1) w.push({ typ, ile: Math.min(ile, 2000) }); } return w;
  };
  Z.cenaZlota = function (stan, n, co, a = {}) { const T = Z.ZLOTO_KRYZYS[co], b = ((stan.narody[n].zl || {}).l || {})[co]; return Math.ceil(T.ile(stan, n, a) * (1 + F.wzrost * (b ? b[0] : 0))); };
  Z.bladZlota = function (stan, n, co, a = {}) {
    const T = Object.hasOwn(Z.ZLOTO_KRYZYS, co || '') ? Z.ZLOTO_KRYZYS[co] : null, N = stan.narody[n]; if (!T) return 'Nie ma takiego działania.'; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.';
    const k = T.kiedy(stan, n); if (k) return k + '.'; const b = ((N.zl || {}).l || {})[co]; if (b && b[1] + F.przerwa > stan.runda) return `Znów za ${tur(b[1] + F.przerwa - stan.runda)}.`;
    if (T.cele && !T.cele(stan, n).includes(a.cel)) return 'Wybierz państwo.'; const q = T.blad && T.blad(stan, n, a); if (q) return q;
    const c = Z.cenaZlota(stan, n, co, a); return Math.floor(N.sur.zloto || 0) + N.bank.ile < c ? `Za mało złota (potrzeba ${Z.ilosc('zloto', c)}).` : null;
  };
  AKCJE.zloto = function (stan, n, a, N) {
    if (a.co === 'waluta') return walutaNaZlocie(stan, n, !!a.wl, N);
    const b = Z.bladZlota(stan, n, a.co, a); if (b) return zle(b); const c = Z.cenaZlota(stan, n, a.co, a), q = zl(N), T = Z.ZLOTO_KRYZYS[a.co];
    const tekst = T.zrob(stan, n, a, N); zabierz(N, c); q.l[a.co] = [(q.l[a.co] ? q.l[a.co][0] : 0) + 1, stan.runda]; if (N.kr) Z.przeliczKraj(stan, n); W.synchronizuj(stan, n);
    return { ok: true, tekst: `${tekst} Zapłata: ${Z.ilosc('zloto', c)} złota.` };
  };
  Z.kryzysOmija = (stan, n) => (stan.narody[n].zl || {}).kr >= stan.runda;   // js/logika.js: kryzysU
  { const front = Z.mnoznikFrontu; Z.mnoznikFrontu = (stan, n, x) => { const v = front(stan, n, x), e = (stan.narody[n].zl || {}).ew; return e >= stan.runda && Z.wWojnie(stan, n, x) && Z.postep(stan, x, n) > 0 ? v * (1 + F.ewakuacja.obrona) : v; }; }

  // ---- Waluta na złocie ------------------------------------------------------------------------------------------------------------------
  Z.walutaZlota = (stan, n) => !!(stan.narody[n].zl || {}).wal; Z.panikaZlota = (stan, n) => { const p = (stan.narody[n].zl || {}).pan; return p >= stan.runda ? p - stan.runda + 1 : 0; };
  Z.bladWaluty = function (stan, n) { const Q = F.waluta, q = stan.narody[n].zl || {}; if (!Z.mocarstwo(stan, n) || !stan.narody[n].go) return 'Tylko dla mocarstw.'; if (q.walP !== undefined && q.walP + Q.przerwa > stan.runda) return `Znów za ${tur(q.walP + Q.przerwa - stan.runda)}.`; return Z.pokrycieZlota(stan, n) < Q.start ? `Potrzebna rezerwa ${Math.round(Q.start * 100)}% (masz ${Math.round(Z.pokrycieZlota(stan, n) * 100)}%).` : null; };
  function walutaNaZlocie(stan, n, wl, N) {
    if (wl === Z.walutaZlota(stan, n)) return zle(wl ? 'Już obowiązuje.' : 'Nie obowiązuje.'); if (wl) { const b = Z.bladWaluty(stan, n); if (b) return zle(b); zl(N).wal = stan.runda; } else { delete N.zl.wal; N.zl.walP = stan.runda; }
    Z.przeliczKraj(stan, n); W.synchronizuj(stan, n); if (wl) wpis(stan, `🥇 ${N.nazwa} opiera walutę na złocie.`, 'dyplomacja', [n]); return { ok: true, tekst: wl ? 'Waluta oparta na złocie. Pilnuj rezerwy.' : 'Waluta nie jest już oparta na złocie.' };
  }
  { const sk = Z.skladnikiInflacji; Z.skladnikiInflacji = (stan, n) => { const l = sk(stan, n); if (!stan.narody[n].go) return l; if (Z.walutaZlota(stan, n)) l.push({ opis: 'waluta na złocie', v: F.waluta.inflacja }); if (Z.panikaZlota(stan, n)) l.push({ opis: 'panika w bankach', v: F.waluta.strach.inflacja }); return l; }; }
  { const f = AKCJE.finanse; AKCJE.finanse = (stan, n, a, N) => (a.co === 'dodruk' && Z.walutaZlota(stan, n) ? zle('Waluta jest oparta na złocie, nie można dodrukować.') : f(stan, n, a, N)); }
  Z.haki.kraj.push((stan, n, dodaj) => { if (Z.walutaZlota(stan, n)) dodaj('waluta na złocie', {}, F.waluta.mod); if (Z.panikaZlota(stan, n)) dodaj('panika w bankach', {}, F.waluta.strach.mod); });
  Z.haki.tura.push((stan, n, N) => {
    const q = N.zl; if (!q) return;
    if (q.wal) {
      if (Z.pokrycieZlota(stan, n) < F.waluta.panika) { delete q.wal; q.walP = stan.runda; q.pan = stan.runda + F.waluta.strach.tury - 1; Z.przeliczKraj(stan, n); W.synchronizuj(stan, n); wpis(stan, `🥇 ⚠ Panika: ${N.nazwa} ma za mało złota. Ludzie szturmują banki.`, 'wazne', [n]); raport(N, `🥇 Panika w bankach na ${tur(F.waluta.strach.tury)}: rezerwa złota spadła poniżej ${Math.round(F.waluta.panika * 100)}%.`); }
      else if (N.bank.ile > 0) { q.ub = (q.ub || 0) + F.waluta.zuzycie; if (q.ub >= 1) { q.ub -= 1; N.bank.ile = Math.max(0, N.bank.ile - 1); } }   // część ludzi wymienia pieniądze na złoto
    }
    if (q.pan === stan.runda - 1) { delete q.pan; Z.przeliczKraj(stan, n); W.synchronizuj(stan, n); }
  });
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    const co = ['ewakuacja', 'skarb', 'inflacja', 'kryzys', 'dlug'].find(k => !Z.bladZlota(stan, n, k)); if (co) dodaj({ id: 'zlo', w: 66, t: `Złoto może pomóc: ${Z.ZLOTO_KRYZYS[co].nazwa.toLowerCase()}.`, okno: 'sklep:surowce' });
    if (Z.walutaZlota(stan, n) && Z.pokrycieZlota(stan, n) < F.waluta.panika + 0.07) dodaj({ id: 'zlw', w: 79, t: 'Rezerwa złota prawie za mała. Dopłać do banku albo zrezygnuj z waluty na złocie.', okno: 'sklep:surowce', wazne: true });
  });

  // ---- Komputer ----
  WP.gdyAI.push((AI, A0) => {
    AI.zloto = function (stan, n, N) {
      if (!Z.mocarstwo(stan, n) || !N.bank) return; const uz = (co, a) => !Z.bladZlota(stan, n, co, a) && Z.akcja(stan, n, Object.assign({ typ: 'zloto', co }, a)).ok;
      uz('ewakuacja'); uz('skarb'); if ((N.go || {}).inf >= F.inflacja.prog + 2) uz('inflacja'); if (stan.kryzys && stan.kryzys.do - stan.runda >= 2) uz('kryzys');
      const zp = zlePolozenie(stan, n); if (zp && zp.p >= 30) { uz('rozejm', { cel: zp.x }); if (los(stan) < 0.5) uz('general', { cel: zp.x }); const s = Z.sojusznicyWroga(stan, n)[0]; if (s) uz('sojusznik', { cel: s }); }
      if (odciety(stan, n)) { const zz = Z.zuzycie(stan, n).razem, s = Object.keys(zz).filter(x => Z.SUROWCE[x] && !Z.SUROWCE[x].spec && zz[x] > 0 && N.sur[x] < zz[x] * 1.5).sort((a, b) => N.sur[a] / zz[a] - N.sur[b] / zz[b])[0]; if (s) uz('surowiec', { s }); }
      if (N.go && !Z.walutaZlota(stan, n) && !Z.bladWaluty(stan, n) && Z.pokrycieZlota(stan, n) > F.waluta.start + 0.15 && A0.gust(stan, n, 'zlw') > 0.45) Z.akcja(stan, n, { typ: 'zloto', co: 'waluta', wl: true });
      else if (Z.walutaZlota(stan, n) && Z.pokrycieZlota(stan, n) < F.waluta.panika + 0.05) Z.akcja(stan, n, { typ: 'zloto', co: 'waluta', wl: false });
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
