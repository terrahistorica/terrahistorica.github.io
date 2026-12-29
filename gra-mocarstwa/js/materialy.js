// ============================================================================
//  MOCARSTWA – materiały i surowce specjalne: gdzie co jest, zastosowania (surowiec co turę → stała premia), amunicja na wojnie, handel surowcami
//  specjalnymi między mocarstwami. Dane surowców i zakładów: js/logika.js (SUROWCE, BUDYNKI, ZASADY.finanse.przerob). Objaśnienia: js/opisy.js.
//  Stan: N.zast = { zastosowanie: 1 } (włączone), N.zastD = { zastosowanie: 1 } (dostało surowiec w tej turze, premia działa; brakAm = wojna bez amunicji),
//    N.specSpr = { surowiec: 1 } (gracz sprzedaje nadwyżkę innym), N.specK = { r: tura, l: { surowiec: kupione w tej turze } }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, X = Z.EKS, { AKCJE, zaokr, ogr, doplata } = W;
  const F = Z.ZASADY.materialy = {
    amunicja: { podstawa: 0.6, naZolnierzy: 300, kara: 0.08 },           // chemikalia na turę wojny: podstawa + tys. żołnierzy ÷ naZolnierzy; bez nich siła −kara
    handel: { cena: 1.6, przyjazne: 1.3, relacje: -20, naTure: 6, zapas: 5, umowa: 0.9, korytarz: 3, korytarzCena: 0.92 }   // zapas = tyle sprzedawca zawsze zostawia sobie; kto prowadzi korytarz lądowy, kupuje więcej i taniej
  };
  // zastosowania: co turę „q” jednostek surowca „s” daje premię „mod” (nazwy jak w Z.SKUTKI)
  Z.ZASTOSOWANIA = {
    nawozy:   { s: 'chemikalia', q: 0.6, nazwa: 'Nawozy', ikona: '🌾', mod: { farmy: 0.25, ludnosc: 0.05 } },
    maszyny:  { s: 'aluminium', q: 0.6, nazwa: 'Lekkie maszyny', ikona: '🚜', mod: { fabryki: 0.08, zuzycie: -0.05 } },
    lacznosc: { s: 'elektronika', q: 0.6, nazwa: 'Sieci łączności', ikona: '📡', mod: { podatki: 0.03, zwiad: 0.02 } },
    drogi:    { s: 'cement', q: 1, nazwa: 'Drogi i mosty', ikona: '🛣️', mod: { budowa: 0.05, zaop: 0.05 } },
    opony:    { s: 'kauczuk', q: 0.4, nazwa: 'Opony i uszczelki', ikona: '🛞', mod: { zaop: 0.08, sprzet: 0.05 } },
    pancerz:  { s: 'nikiel', q: 0.4, nazwa: 'Stal pancerna', ikona: '🛡️', mod: { sila_wojsko: 0.06, sila_flota: 0.05 } },
    leki:     { s: 'rosliny', q: 0.4, nazwa: 'Nowe leki', ikona: '💊', mod: { ludnosc: 0.15, poparcie: 0.5 } },
    kadluby:  { s: 'beryl', q: 0.4, nazwa: 'Lekkie kadłuby', ikona: '✈️', mod: { sila_lotnictwo: 0.09, zwiad: 0.02 } },
    twarda:   { s: 'mangan', q: 0.4, nazwa: 'Twarda stal', ikona: '⚙️', mod: { fabryki: 0.12, budowa: 0.04 } },
    magnesy:  { s: 'neodym', q: 0.4, nazwa: 'Silne magnesy', ikona: '🧲', mod: { prad: 0.1, pkb: 0.02 } },
    akum:     { s: 'lit', q: 0.4, nazwa: 'Wielkie akumulatory', ikona: '🔋', mod: { zuzycie: -0.12, podatki: 0.015, emisja: -0.06 } },
    algorytmy: { s: 'dane', q: 0.4, nazwa: 'Uczące się programy', ikona: '🧠', mod: { nauka: 0.1, podatki: 0.02 } },
    aparatura: { s: 'iryd', q: 0.3, nazwa: 'Precyzyjna aparatura', ikona: '🔬', mod: { nauka: 0.15, sila: 0.02 } },
    fuzja:    { s: 'hel3', q: 0.3, nazwa: 'Napęd na hel-3', ikona: '🚀', mod: { prad: 0.12, sila_lotnictwo: 0.05 } }
  };
  const czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); }, zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa;

  // ---- Które surowce są w tym scenariuszu --------------------------------------------------------------------------------------
  Z.SPECJALNE_SUROWCE = Object.keys(Z.SUROWCE).filter(s => Z.SUROWCE[s].spec);
  Z.MATERIALY = Object.keys(Z.SUROWCE).filter(s => Z.SUROWCE[s].towar && !Z.SUROWCE[s].spec);
  const pam = {};   // scenariusz → { surowiec specjalny: [obszary, które go dają] }
  Z.zrodlaSurowca = function (stan, s) {
    const p = pam[stan.scenariusz] || (pam[stan.scenariusz] = {});
    if (!p[s]) p[s] = X ? Z.obszary(stan).filter(o => Z.sektory(stan, o).some(id => { const S = Z.SEKTORY[id]; return ((S.kor || {}).sur || {})[s] || (S.korSur || {})[s]; })) : [];
    return p[s];
  };
  Z.jestSurowiec = (stan, s) => !!Z.SUROWCE[s] && (!Z.SUROWCE[s].spec || Z.zrodlaSurowca(stan, s).length > 0);
  Z.surowceSwiata = stan => Object.keys(Z.SUROWCE).filter(s => Z.jestSurowiec(stan, s));
  Z.surowceSpecjalne = stan => Z.SPECJALNE_SUROWCE.filter(s => Z.jestSurowiec(stan, s));

  // ---- Zastosowania --------------------------------------------------------------------------------------------------------------------
  Z.zastosowania = stan => Object.keys(Z.ZASTOSOWANIA).filter(z => Z.jestSurowiec(stan, Z.ZASTOSOWANIA[z].s));
  Z.zastosowanieWlaczone = (stan, n, z) => !!(stan.narody[n].zast || {})[z];
  Z.zastosowanieDziala = (stan, n, z) => !!(stan.narody[n].zastD || {})[z];
  Z.potrzebaAmunicji = (stan, n) => (Z.mocarstwo(stan, n) && Z.wrogowie(stan, n).length ? Math.round((F.amunicja.podstawa + Z.zolnierze(stan.narody[n]) / F.amunicja.naZolnierzy) * 10) / 10 : 0);
  // ile surowca idzie co turę na zastosowania i amunicję (do bilansu i prognozy)
  Z.zuzycieZastosowan = function (stan, n) { const w = {}, N = stan.narody[n]; for (const z of Object.keys(N.zast || {})) { const T = Z.ZASTOSOWANIA[z]; if (T) w[T.s] = (w[T.s] || 0) + T.q; } const a = Z.potrzebaAmunicji(stan, n); if (a) w.chemikalia = (w.chemikalia || 0) + a; return w; };
  AKCJE.zastosowanie = function (stan, n, a, N) {
    if (!Z.mocarstwo(stan, n)) return zle('To decyzja mocarstw.');
    if (!Object.hasOwn(Z.ZASTOSOWANIA, a.z || '') || !Z.jestSurowiec(stan, Z.ZASTOSOWANIA[a.z].s)) return zle('Nie ma takiego zastosowania.');
    const T = Z.ZASTOSOWANIA[a.z];
    if (a.wl) {
      if ((N.zast || {})[a.z]) return zle('Już włączone.');
      if (N.sur[T.s] < 1) return zle(`Brakuje: ${Z.SUROWCE[T.s].nazwa.toLowerCase()}.`);
      (N.zast = N.zast || {})[a.z] = 1; return { ok: true, tekst: `${T.nazwa}: premia ruszy na początku następnej tury.` };
    }
    if (!(N.zast || {})[a.z]) return zle('Już wyłączone.');
    delete N.zast[a.z]; if (N.zastD) delete N.zastD[a.z]; Z.przeliczKraj(stan, n); W.synchronizuj(stan, n);
    return { ok: true, tekst: `${T.nazwa}: wyłączone.` };
  };
  function zastosowaniaTury(stan, n, N) {
    const byly = JSON.stringify(N.zastD || {}), d = {}, brak = [], am = Z.potrzebaAmunicji(stan, n);
    if (am && Z.pobierz(N, 'chemikalia', am) < 0.5) { d.brakAm = 1; raport(N, `🧪 Brakuje chemikaliów na amunicję. Siła wojska −${Math.round(F.amunicja.kara * 100)}%.`); }
    for (const z of Object.keys(N.zast || {})) { const T = Z.ZASTOSOWANIA[z]; if (!T) { delete N.zast[z]; continue; } if (N.sur[T.s] >= T.q && Z.pobierz(N, T.s, T.q) > 0.99) d[z] = 1; else brak.push(`${T.nazwa.toLowerCase()} (${Z.SUROWCE[T.s].nazwa.toLowerCase()})`); }
    if (brak.length) raport(N, `📦 Bez surowca stoją: ${brak.join(', ')}.`);
    if (Object.keys(d).length) N.zastD = d; else delete N.zastD;
    if (N.zast && !Object.keys(N.zast).length) delete N.zast;
    if (byly !== JSON.stringify(N.zastD || {})) { Z.przeliczKraj(stan, n); W.synchronizuj(stan, n); }
  }
  Z.haki.tura.push((stan, n, N) => { if (Z.mocarstwo(stan, n) && N.kr) zastosowaniaTury(stan, n, N); });
  Z.haki.kraj.push((stan, n, dodaj) => {
    const D = stan.narody[n].zastD; if (!D) return;
    for (const z of Object.keys(D)) if (Z.ZASTOSOWANIA[z]) dodaj(Z.ZASTOSOWANIA[z].nazwa.toLowerCase(), {}, Z.ZASTOSOWANIA[z].mod);
    if (D.brakAm) dodaj('brak amunicji', {}, { sila: -F.amunicja.kara });
  });

  // ---- Handel surowcami specjalnymi: od ręki, od mocarstwa, które ma nadwyżkę --------------------------------------------------------
  Z.sprzedajeSpec = (stan, x, s) => { const N = stan.narody[x]; return czlowiek(N) ? !!(N.specSpr || {})[s] : true; };
  // [{ od, ile, cena (za jednostkę), powod? }] od najtańszej
  Z.ofertySpec = function (stan, n, s) {
    const H = F.handel, l = [];
    for (const x of Object.keys(stan.narody)) {
      const K = stan.narody[x]; if (x === n || !K.zyje || !Z.mocarstwo(stan, x) || !Z.sprzedajeSpec(stan, x, s)) continue;
      const ile = Math.floor(K.sur[s] - H.zapas); if (!(ile > 0)) continue;
      const r = Z.relacja(stan, n, x), powod = Z.wWojnie(stan, n, x) ? 'wojna' : Z.sankcje(stan, n, x) ? 'sankcje' : r < H.relacje ? 'złe relacje' : null;
      l.push({ od: x, ile, cena: zaokr(Z.SUROWCE[s].cena * (r >= Z.ZASADY.kontrakty.przyjazne ? H.przyjazne : H.cena) * (stan.umowy.some(u => (u.a === n && u.b === x) || (u.a === x && u.b === n)) ? H.umowa : 1) * (Z.mojeKorytarze && Z.mojeKorytarze(stan, n) ? H.korytarzCena : 1), 100), powod });
    }
    return l.sort((a, b) => !!a.powod - !!b.powod || a.cena - b.cena || (a.od < b.od ? -1 : 1));
  };
  Z.zostaloSpec = (stan, n, s) => { const K = stan.narody[n].specK; return F.handel.naTure + (Z.mojeKorytarze && Z.mojeKorytarze(stan, n) ? F.handel.korytarz : 0) - (K && K.r === stan.runda ? K.l[s] || 0 : 0); };
  AKCJE.kupSpec = function (stan, n, a, N) {
    if (!Z.mocarstwo(stan, n)) return zle('Tylko dla mocarstw.');
    if (!Z.SPECJALNE_SUROWCE.includes(a.s)) return zle('Nie ma takiego surowca.');
    const o = Z.ofertySpec(stan, n, a.s).find(x => x.od === a.od), ile = Math.floor(+a.ile);
    if (!o) return zle('To państwo nie ma nadwyżki na sprzedaż.'); if (o.powod) return zle(`Odmowa: ${o.powod}.`);
    if (!(ile >= 1) || ile > o.ile) return zle(`Na sprzedaż jest ${Z.ilosc(a.s, o.ile)}.`); if (ile > Z.zostaloSpec(stan, n, a.s)) return zle(`W tej turze możesz kupić jeszcze ${Z.ilosc(a.s, Math.max(0, Z.zostaloSpec(stan, n, a.s)))}.`);
    const c = zaokr(o.cena * ile); if (N.skarb < c) return zle(`Za mało pieniędzy (potrzeba ${Z.kasa(c)}).`);
    const S = stan.narody[o.od]; N.skarb = zaokr(N.skarb - c); S.skarb = zaokr(S.skarb + c); S.sur[a.s] -= ile; W.dodajSurowiec(stan, n, a.s, ile);
    if (!N.specK || N.specK.r !== stan.runda) N.specK = { r: stan.runda, l: {} }; N.specK.l[a.s] = (N.specK.l[a.s] || 0) + ile; Z.zmienRelacje(stan, n, o.od, 1);
    raport(S, `📦 ${N.nazwa} kupuje od ciebie: ${Z.SUROWCE[a.s].nazwa.toLowerCase()} ${Z.ilosc(a.s, ile)} za ${Z.kasa(c)}.`);
    return { ok: true, tekst: `${Z.SUROWCE[a.s].nazwa}: ${Z.ilosc(a.s, ile)} za ${Z.kasa(c)} (${S.nazwa}).` };
  };
  AKCJE.sprzedazSpec = function (stan, n, a, N) { if (!Z.SPECJALNE_SUROWCE.includes(a.s)) return zle('Nie ma takiego surowca.'); if (a.wl) (N.specSpr = N.specSpr || {})[a.s] = 1; else if (N.specSpr) { delete N.specSpr[a.s]; if (!Object.keys(N.specSpr).length) delete N.specSpr; } return { ok: true, tekst: `${Z.SUROWCE[a.s].nazwa}: ${a.wl ? `inne państwa mogą kupować nadwyżkę ponad ${Z.ilosc(a.s, F.handel.zapas)}` : 'nie sprzedajesz'}.` }; };

  // ---- Stare zapisy: hel-3 trzymany był osobno ----
  { const dostosuj = Z.dostosujZapis; Z.dostosujZapis = stan => { const s = dostosuj(stan); if (s && s.narody) for (const N of Object.values(s.narody)) if (N.eks && N.eks.hel !== undefined) { if (N.sur) N.sur.hel3 = (N.sur.hel3 || 0) + Math.floor(N.eks.hel); delete N.eks.hel; } return s; }; }

  // ---- W dawnych epokach nie ma jeszcze elektroniki: ten sam materiał nazywa się elektrotechnika ----
  { const nazwij = stan => { const d = stan && stan.narody && Z.scen(stan).rok < 1950; Z.SUROWCE.elektronika.nazwa = d ? 'Elektrotechnika' : 'Elektronika'; Z.BUDYNKI.fabElek.nazwa = d ? 'Zakłady elektrotechniczne' : 'Fabryka elektroniki'; return stan; }, nowa = Z.nowaGra, dostosuj = Z.dostosujZapis; Z.nowaGra = u => nazwij(nowa(u)); Z.dostosujZapis = s => nazwij(dostosuj(s)); }

  // ---- Doradca ----
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    if (!N.kr) return; const l = Z.zastosowania(stan).filter(z => !(N.zast || {})[z] && N.sur[Z.ZASTOSOWANIA[z].s] >= 10);
    if (l.length) dodaj({ id: 'zast', w: 40, t: `Zapas surowców leży bez użytku. Włącz: ${l.slice(0, 3).map(z => Z.ZASTOSOWANIA[z].nazwa.toLowerCase()).join(', ')}.`, okno: 'gospodarka:materialy' });
    if (Z.potrzebaAmunicji(stan, n) * 2 > N.sur.chemikalia) dodaj({ id: 'amun', w: 63, t: 'Kończą się chemikalia na amunicję. Bez nich wojsko walczy słabiej.', okno: 'karty:chemikalia', wazne: true });
  });

  // ---- Komputer ----
  WP.gdyAI.push((AI, A0) => {
    // dokupuje surowiec specjalny do zapasu „cel”; true = kupił
    AI.kupSpec = function (stan, n, s, cel, zapasKasy = 40) {
      const N = stan.narody[n]; let ile = Math.min(Math.ceil(cel - N.sur[s]), Z.zostaloSpec(stan, n, s)); if (!(ile > 0)) return false;
      const o = Z.ofertySpec(stan, n, s).find(x => !x.powod); if (!o) return false; ile = Math.min(ile, o.ile, Math.floor((N.skarb - zapasKasy) / o.cena));
      return ile >= 1 && Z.akcja(stan, n, { typ: 'kupSpec', s, od: o.od, ile }).ok;
    };
    const strat = AI.strategiczne;
    AI.strategiczne = function (stan, n, N, chce) {
      if (strat) strat(stan, n, N, chce); if (!Z.mocarstwo(stan, n)) return;
      // zapas materiałów na budowy, badania i sprzęt; amunicja na wojnę
      const chc = (s, q) => { chce[s] = Math.max(chce[s] || 0, q); }, zz = Z.zuzycieZastosowan(stan, n);
      const am = Z.potrzebaAmunicji(stan, n); if (am) chc('chemikalia', 3 * am);
      if (stan.runda > 2) chc('cement', 6); if (stan.runda > 7) { chc('elektronika', 2); chc('aluminium', N.bud.zaklLotnicze ? 4 : 2); }
      // surowce specjalne: spokojne i zamożne mocarstwo chce uruchomić jedno, a bogate dwa nowe zastosowania – kupuje je w kontraktach
      if (stan.runda > 5 && N.kr && !Z.wrogowie(stan, n).length && N.skarb > 150) {
        const l = Z.zastosowania(stan).filter(z => Z.SUROWCE[Z.ZASTOSOWANIA[z].s].spec), ma = l.filter(z => (N.zast || {})[z]).length, ile = N.skarb > 350 ? 2 : 1;
        l.sort((a, b) => A0.gust(stan, n, 'zas' + a) - A0.gust(stan, n, 'zas' + b)); for (const z of l.slice(0, Math.max(ile, ma))) chc(Z.ZASTOSOWANIA[z].s, 10);
      }
      for (const [s, q] of Object.entries(zz)) if (!Z.SUROWCE[s].spec && WLASNY[s] && !(N.bud[WLASNY[s]] > 0) && N.skarb > 120) chc(s, q * 3);
    };
    const WLASNY = { cement: 'cementownia', elektronika: 'fabElek', chemikalia: 'chemia', aluminium: 'hutaAl' };   // materiał z własnego zakładu komputer zużywa bez oglądania się na cenę
    AI.materialy = function (stan, n, N) {
      if (!N.kr) return;
      for (const z of Z.zastosowania(stan)) { const T = Z.ZASTOSOWANIA[z], q = N.sur[T.s], wl = !!(N.zast || {})[z]; if (!wl && q >= (Z.SUROWCE[T.s].spec ? 9 : N.bud[WLASNY[T.s]] > 0 ? 5 : 12)) Z.akcja(stan, n, { typ: 'zastosowanie', z, wl: true }); else if (wl && q < 3) Z.akcja(stan, n, { typ: 'zastosowanie', z, wl: false }); }
      // własne zakłady: najpierw te, do których kraj ma surowiec
      if (stan.runda < 3 || Z.wrogowie(stan, n).length || N.budowy.length >= 3) return;
      const l = ['cementownia', 'fabElek', 'chemia', 'hutaAl'].filter(t => !N.bud[t] && !N.budowy.some(b => b.typ === t) && !N.czeka.some(b => b.typ === t));
      if (!l.length || Z.rynekPracy(stan, n).wolni < 80) return;
      const z = s => Z.stopienZloza(stan, n, s), waga = { cementownia: z('wegiel') + (N.brakRozwoju && N.brakRozwoju.sur.cement ? 3 : 0), fabElek: z('rzadkie'), chemia: (z('gaz') + z('ropa')) / 2, hutaAl: z('boksyt') + (N.bud.zaklLotnicze ? 1 : 0) };
      const t = l.sort((a, b) => waga[b] + A0.gust(stan, n, 'mat' + b) - waga[a] - A0.gust(stan, n, 'mat' + a))[0], k = Z.kosztBudowy(stan, n, t, 'budowa');
      if (N.skarb >= k.pieniadze * 2.2 + 15 && Object.entries(k.sur).every(([s, q]) => N.sur[s] >= q + 1)) Z.akcja(stan, n, { typ: 'buduj', budynek: t, tryb: 'budowa' });
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
