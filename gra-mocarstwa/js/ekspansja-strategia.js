// ============================================================================
//  MOCARSTWA – ekspansja jako pozycja strategiczna: obszary otwierane po kolei, przyczółki do wojny za morzem, łańcuch placówek,
//  pierwszeństwo w nowym obszarze, broń z surowców specjalnych, komputer broni i odbija placówki
//  Placówki i spory: js/ekspansja.js. Spis obszarów: js/ekspansja-dane.js. Objaśnienia: js/opisy.js.
//  Stan: stan.eks.pw = { obszar: { n, do } } – kto był pierwszy w obszarze i do której tury ma większe zyski
//    stan.eks.str = [{ s: sektor, od: kto stracił, do: kto ma teraz, r: tura }] – utracone placówki (komputer chce je odzyskać)
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { zaokr, ogr, wpis } = W, X = Z.EKS, E = Z.ZASADY.ekspansja;
  const F = E.strategia = {
    // od której tury można działać w obszarze
    otwarcie: { wyspy: 5, dzungle: 5, oceany: 7, kanaly: 8, arktyka: 10, bieguny: 10, cyber: 10, antarktyda: 12, kosmos: 15 },
    zysk: 1.5,                                                   // wszystkie zyski z placówek
    lancuch: [[3, 0.1], [5, 0.25]],                              // tyle miejsc w jednym obszarze, w których prowadzisz = premia do zysków tego obszaru
    pierwszy: { premia: 0.5, tury: 8 },                          // pierwsza placówka na świecie w obszarze
    // przyczółek: placówka najdalej „zasieg” stopni od wroga za morzem; za każdy poziom (najwyżej „max”) większa część wojsk na froncie i lepsze zaopatrzenie
    przyczolek: { zasieg: 28, max: 4, przerzut: 0.15, zaopatrzenie: 5, sila: 0.02 },
    bron: { od: 3, naWartosc: 0.03, zamiennik: 0.35 },           // broń od tego poziomu technologii: jednostki surowca specjalnego na 10 mln $ zamówienia; bez surowca zamiennik drożej
    odbicie: { pamiec: 12 }
  };
  const naz = (stan, n) => stan.narody[n].nazwa, los = Z.losSztabu, raport = (N, t) => { if (N.gracz === 'czlowiek') N.raport.push(t); };

  // ---- Obszary otwierają się po kolei -------------------------------------------------------------------------------------------
  Z.otwarcieObszaru = o => F.otwarcie[o] || E.od;
  Z.obszarOtwarty = (stan, o) => stan.runda >= Z.otwarcieObszaru(o);
  X.dostep.unshift((stan, n, id, S) => (Z.obszarOtwarty(stan, S.o) || stan.misja ? null : `${Z.OBSZARY[S.o].nazwa}: od tury ${Z.otwarcieObszaru(S.o)}.`));
  // najbliższe otwarcie: { o: [obszary], r }
  Z.nastepneOtwarcie = stan => { const l = Z.obszary(stan).filter(o => !Z.obszarOtwarty(stan, o)); if (!l.length) return null; const r = Math.min(...l.map(Z.otwarcieObszaru)); return { r, o: l.filter(o => Z.otwarcieObszaru(o) === r) }; };

  // ---- Zyski: podstawa, łańcuch placówek, pierwszeństwo -----------------------------------------------------------------------------
  Z.lancuch = (stan, n, o) => Z.sektory(stan, o).filter(id => Z.prowadzi(stan, id) === n).length;
  Z.premiaLancucha = (stan, n, o) => { const ile = Z.lancuch(stan, n, o); return F.lancuch.reduce((a, [p, v]) => (ile >= p ? v : a), 0); };
  Z.pionierObszaru = (stan, o) => { const p = ((stan.eks || {}).pw || {})[o]; return p && p.do >= stan.runda ? p : null; };
  X.moc.push((stan, n, id, S) => { const p = Z.pionierObszaru(stan, S.o); return F.zysk * (1 + Z.premiaLancucha(stan, n, S.o)) * (p && p.n === n ? 1 + F.pierwszy.premia : 1); });
  X.nowaPlacowka.push((stan, n, id, S) => {
    const e = stan.eks; e.pw = e.pw || {}; if (e.pw[S.o]) return;
    e.pw[S.o] = { n, do: stan.runda + F.pierwszy.tury - 1 }; e.v++; X.odswiez(stan, [n]);
    wpis(stan, `🥇 ${naz(stan, n)} pierwsze w obszarze: ${Z.OBSZARY[S.o].nazwa}. Zyski +${Math.round(F.pierwszy.premia * 100)}% przez ${F.pierwszy.tury} tur.`, 'wazne', [n]);
  });

  // ---- Przyczółek: placówka blisko wroga ułatwia wojnę za morzem ------------------------------------------------------------------------
  // razem poziomów placówek państwa n blisko państwa x
  Z.przyczolek = function (stan, n, x) {
    if (!stan.eks || !Z.mocarstwo(stan, n)) return 0; const T = Z.scen(stan).terytoria[stan.narody[x].stolica]; if (!T) return 0;
    let ile = 0; for (const id of Z.placowkiEkspansji(stan, n)) { const S = Z.SEKTORY[id]; if (S.p && !['kosmos', 'cyber', 'antarktyda'].includes(S.o) && Z.odlegloscSt(T.s, S.p) <= F.przyczolek.zasieg) ile += Z.poziomPlacowki(stan, n, id); }
    return Math.min(F.przyczolek.max, ile);
  };
  { const zasieg = Z.zasieg, przerzut = Z.przerzut, zaop = Z.zaopatrzenieFrontu, front = Z.mnoznikFrontu, Q = F.przyczolek;
    Z.zasieg = (stan, a, b) => { const z = zasieg(stan, a, b); return z === 'daleko' && Z.przyczolek(stan, a, b) ? 'morze' : z; };
    Z.przerzut = (stan, n, x) => { const v = przerzut(stan, n, x); return v > 0 && v < 1 ? Math.min(1, v + Q.przerzut * Z.przyczolek(stan, n, x)) : v; };
    Z.zaopatrzenieFrontu = (stan, n, x) => { const z = zaop(stan, n, x), p = z.v < 100 ? Z.przyczolek(stan, n, x) : 0; return p ? { v: ogr(z.v + Q.zaopatrzenie * p, 0, 100), sk: z.sk.concat({ opis: 'przyczółek', v: Q.zaopatrzenie * p }) } : z; };
    Z.mnoznikFrontu = (stan, n, x) => { const v = front(stan, n, x); if (!stan.eks || !Z.wWojnie(stan, n, x) || Z.styk(stan, n, x)) return v; return v * (1 + Q.sila * Z.przyczolek(stan, n, x)); }; }

  // ---- Najlepsza broń potrzebuje surowców specjalnych ---------------------------------------------------------------------------------------
  const DO = { lotnictwo: ['beryl', 'neodym'], flota: ['nikiel', 'mangan'], wojsko: ['kauczuk', 'nikiel'], opl: ['neodym', 'beryl'] };
  Z.surowiecBroni = typ => { const S = Z.SPRZET[typ]; if (!S || S.piechota || S.tech < F.bron.od) return null; const l = DO[S.grupa === 'opl' ? 'opl' : S.kat]; return l[S.tech >= 5 ? 1 : 0]; };
  // ile surowca i ile kosztuje zamiennik za brakującą część
  Z.bronSpecjalna = function (stan, n, typ, wartosc) {
    const s = Z.surowiecBroni(typ); if (!s || !Z.mocarstwo(stan, n) || stan.misja) return null;
    const ile = Math.max(1, Math.round(wartosc * F.bron.naWartosc)), ma = Math.min(ile, Math.floor(stan.narody[n].sur[s] || 0));
    return { s, ile, ma, doplata: Math.round(F.bron.zamiennik * (1 - ma / ile) * 1000) / 1000 };
  };
  // (broń kupiona za granicą nie potrzebuje twoich surowców: ma je sprzedawca)
  { const koszt = Z.kosztZamowienia; Z.kosztZamowienia = function (stan, n, typ, ile, od) {
      const k = koszt(stan, n, typ, ile, od), b = k && (!od || od === n) ? Z.bronSpecjalna(stan, n, typ, Z.SPRZET[typ].cena * ile) : null; if (!b) return k;
      return Object.assign({}, k, { pieniadze: zaokr(k.pieniadze * (1 + b.doplata)), sur: b.ma > 0 ? Object.assign({}, k.sur, { [b.s]: b.ma }) : k.sur, zamiennik: b.doplata, spec: b });
    }; }

  // ---- Placówki w rozmowach pokojowych ----------------------------------------------------------------------------------------------------------
  Z.placowkiDoOddania = (stan, n, x) => (stan.eks ? Z.placowkiEkspansji(stan, n).filter(id => !Z.spokojnySektor(stan, id) && (Z.SEKTORY[id].jeden || Z.poziomPlacowki(stan, x, id) || Z.placowkiSektora(stan, id).length < (Z.SEKTORY[id].miejsc || E.miejsc))).sort((a, b) => Z.poziomPlacowki(stan, n, b) - Z.poziomPlacowki(stan, n, a)) : []);
  Z.oddajPlacowki = function (stan, od, dla, l) { for (const id of l) if (Z.poziomPlacowki(stan, od, id)) X.zmien(stan, id, s => { const p = s.p[od][0]; delete s.p[od]; s.p[dla] = [Math.max(p, s.p[dla] ? s.p[dla][0] : 0), stan.runda]; }); };

  // ---- Utracone placówki: pamięta je każdy, a komputer próbuje je odzyskać ---------------------------------------------------------------------------
  { const akcja = W.AKCJE.ekspansja;
    const pamietaj = (stan, id, od, dla) => { const e = stan.eks; e.str = (e.str || []).filter(x => !(x.s === id && x.od === od)).concat({ s: id, od, do: dla, r: stan.runda }).slice(-40); };
    W.AKCJE.ekspansja = function (stan, n, a, N) {
      const byl = a.co === 'desant' && a.cel ? Z.poziomPlacowki(stan, a.cel, a.s) : 0, sp = a.co === 'ruch' ? Z.incydenty(stan).find(y => String(y.id) === String(a.id)) : null, w = akcja(stan, n, a, N);
      if (w.ok && byl && !Z.poziomPlacowki(stan, a.cel, a.s)) pamietaj(stan, a.s, a.cel, n);
      if (w.ok && sp && a.r === 'ustap' && n === sp.b && !Z.poziomPlacowki(stan, n, sp.s)) pamietaj(stan, sp.s, n, sp.a);
      return w;
    }; }
  X.runda.push(stan => {
    const e = stan.eks; if (e.str) { e.str = e.str.filter(x => stan.runda - x.r < F.odbicie.pamiec && stan.narody[x.od] && stan.narody[x.od].zyje && !Z.poziomPlacowki(stan, x.od, x.s)); if (!e.str.length) delete e.str; }
    // nowe obszary: wiadomość w turze otwarcia (hak działa pod koniec poprzedniej)
    if (stan.misja) return; const l = Z.obszary(stan).filter(o => Z.otwarcieObszaru(o) === stan.runda + 1);
    if (l.length) wpis(stan, `🧭 Otwarta droga: ${l.map(o => Z.OBSZARY[o].nazwa).join(', ')}.`, 'wazne', X.mocarstwa(stan));
  });
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    if (!stan.eks || !Z.mocarstwo(stan, n) || stan.misja) return; const wolne = Z.obszary(stan).filter(o => Z.otwarcieObszaru(o) >= stan.runda - 2 && Z.obszarOtwarty(stan, o) && !((stan.eks.pw || {})[o]));
    if (wolne.length && Z.trwaEkspansja(stan, n).length < Z.limitEkspansji(stan, n)) dodaj({ id: 'pierwszy', w: 57, t: `${Z.OBSZARY[wolne[0]].nazwa}: nikogo tam jeszcze nie ma. Pierwszy ma większe zyski.`, okno: 'ekspansja:' + wolne[0] });
  });

  // ---- Komputer --------------------------------------------------------------------------------------------------------------------------------------
  X.ocena.push((stan, n, id, S) => {
    let o = 0; if (!((stan.eks.pw || {})[S.o])) o += 0.5; const ile = Z.lancuch(stan, n, S.o); if (ile === 2 || ile === 4) o += 0.35;
    if ((stan.eks.str || []).some(x => x.s === id && x.od === n)) o += 0.6; if (S.p && !Z.poziomPlacowki(stan, n, id)) { const w = Z.wrogowie(stan, n)[0]; if (w && Z.scen(stan).terytoria[stan.narody[w].stolica] && Z.odlegloscSt(Z.scen(stan).terytoria[stan.narody[w].stolica].s, S.p) <= F.przyczolek.zasieg) o += 0.4; }
    return o;
  });
  WP.gdyAI.push(AI => {
    const stara = AI.ekspansja;
    AI.ekspansja = function (stan, n, N, budzet) {
      let kasa = N.skarb; stara(stan, n, N, budzet);
      // bogaty zaczyna w tej samej turze kolejne prace (limit działań: ZASADY.ekspansja.naraz)
      for (let i = 0; i < 2 && N.zyje && kasa - N.skarb > 0; i++) { budzet -= kasa - N.skarb; kasa = N.skarb; if (budzet < 12) break; stara(stan, n, N, budzet); }
      if (!stan.eks || !stan.eks.str || !Z.mocarstwo(stan, n)) return;
      // odbija to, co mu zabrano: desantem w czasie wojny, żądaniem w czasie pokoju
      for (const x of stan.eks.str.filter(q => q.od === n)) {
        const ma = Z.placowkiSektora(stan, x.s)[0]; if (!ma || ma.n === n) continue;
        if (Z.wWojnie(stan, n, ma.n)) { if (!Z.bladDesantu(stan, n, x.s, ma.n) && Z.szansaDesantu(stan, n, x.s, ma.n) >= 0.35 && N.skarb > Z.kosztDesantu(stan, n).pieniadze * 2) { Z.akcja(stan, n, { typ: 'ekspansja', co: 'desant', s: x.s, cel: ma.n }); break; } } else if (los(stan) < 0.25 && !Z.ochronaStartu(stan, ma.n) && !Z.traktat(stan, n, ma.n) && !Z.bladZadania(stan, n, x.s, ma.n) && Z.cenaZadania(stan, n) < N.skarb * 0.3) { Z.akcja(stan, n, { typ: 'ekspansja', co: 'zadaj', s: x.s, cel: ma.n }); break; }
      }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
