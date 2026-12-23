// ============================================================================
//  MOCARSTWA – ekspansja w kosmosie (od 1962): satelity, śmieci na orbicie, zestrzeliwanie, stacje orbitalne, Księżyc, Mars, nagrody dla pierwszych
//  Sektory: js/ekspansja-dane.js, wspólne zasady: js/ekspansja.js, traktaty: js/ekspansja-oceany.js, okno: js/okno-ekspansji-obszary.js. Objaśnienia: js/opisy.js.
//  Kluczem są etapy „Wielkiego programu” (js/zwyciestwo.js): 1 = satelity, 3 = stacje, 4 = Księżyc i Mars. Sama droga do zwycięstwa się nie zmienia.
//  Stan: stan.eks.orb = { mocarstwo: { lacz, naw, pog } }, stan.eks.smi = śmieci 0–100, stan.eks.pier = { orbita, stacja, ksiezyc, mars: kto pierwszy },
//        stan.eks.s[stacja].wsp = [mocarstwa, które dołączyły], N.eks.start = tura ostatniego startu rakiety, N.eks.strz = tura zestrzelenia
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, X = Z.EKS, E = Z.ZASADY.ekspansja, { zaokr, ogr, wpis, los } = W;
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, raport = (N, t) => { if (N.gracz === 'czlowiek') N.raport.push(t); };
  Z.SKUTKI.szczescie = Z.SKUTKI.szczescie || ['mniej katastrof', '%', 1];
  const K = E.kosmos = {
    etap: { satelity: 1, stacja: 3, ksiezyc: 4 }, miejsca: { 1962: 12, 2026: 26 },
    sat: { koszt: 18, wzrost: 0.12, max: 3, awaria: 0.05 }, smieci: { strzal: 14, spadek: 1.5, start: 0.004, trafienie: 0.0008 },
    strzal: { koszt: 16, szansa: 0.75, relacje: 25, przerwa: 2 },
    stacja: { koszt: 24, relacje: 40, partner: 0.7, premia: 0.1, max: 3 },
    pierwszy: { pieniadze: 30, poparcie: 1, nauka: 0.5 }
  };
  Z.SATELITY = {
    lacz: { nazwa: 'Łączność', ikona: '📶', mod: { podatki: 0.008 } },
    naw: { nazwa: 'Nawigacja', ikona: '🧭', mod: { sila: 0.015 } },
    pog: { nazwa: 'Pogoda', ikona: '⛅', mod: { szczescie: 0.1 } }
  };
  Z.jestKosmos = stan => !!stan.eks && Z.obszary(stan).includes('kosmos');
  const etap = (stan, n) => Z.program(stan, n).et;
  const prog = (stan, n, co) => (etap(stan, n) < K.etap[co] ? `Potrzebny etap ${K.etap[co]} wielkiego programu: ${Z.etapyProgramu(stan)[K.etap[co] - 1].toLowerCase()}.` : null);
  Z.progKosmosu = prog;

  // ---- Wyścig: nagroda dla pierwszego -------------------------------------------------------------------------------------
  const CO = { orbita: 'pierwszy satelita na orbicie', stacja: 'pierwsza stacja orbitalna', ksiezyc: 'pierwsza baza na Księżycu', mars: 'pierwsza wyprawa na Marsa' };
  function pierwszy(stan, n, co) {
    const p = stan.eks.pier = stan.eks.pier || {}; if (p[co]) return; p[co] = n; const N = stan.narody[n], c = X.cena(stan, n, K.pierwszy.pieniadze);
    N.skarb = zaokr(N.skarb + c); W.dodajUlamek(N, 'stabilnosc', K.pierwszy.poparcie); W.dodajUlamek(N, 'technologia', K.pierwszy.nauka); N.licz.pierwszy = (N.licz.pierwszy || 0) + 1;
    wpis(stan, `🚀 ⚠ Wyścig kosmiczny: ${CO[co]}. Zwycięzca: ${N.nazwa}.`, 'wazne', Z.scen(stan).grywalne.slice()); raport(N, `🚀 Wyścig kosmiczny, ${CO[co]}: +${Z.kasa(c)}, poparcie i nauka w górę.`);
  }
  Z.WYSCIG = CO;

  // ---- Satelity -------------------------------------------------------------------------------------------------------------
  Z.satelityNa = (stan, n) => ((stan.eks || {}).orb || {})[n] || {};
  Z.ileSatelitow = (stan, n) => Object.values(Z.satelityNa(stan, n)).reduce((a, x) => a + x, 0);
  Z.miejscaNaOrbicie = stan => K.miejsca[Z.scen(stan).rok >= 2000 ? 2026 : 1962];
  Z.zajeteNaOrbicie = stan => Object.keys((stan.eks || {}).orb || {}).reduce((a, n) => a + Z.ileSatelitow(stan, n), 0);
  Z.smieci = stan => (stan.eks || {}).smi || 0;
  Z.cenaSatelity = (stan, n) => X.cena(stan, n, K.sat.koszt * (1 + K.sat.wzrost * Z.ileSatelitow(stan, n)));
  Z.ryzykoStartu = stan => Math.round((K.sat.awaria + K.smieci.start * Z.smieci(stan)) * 100) / 100;
  Z.bladSatelity = function (stan, n, r) {
    if (!Z.jestKosmos(stan)) return 'W tych czasach jeszcze niedostępne.'; if (!Object.hasOwn(Z.SATELITY, r || '')) return 'Nieznany satelita.'; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.';
    const b = prog(stan, n, 'satelity'), N = stan.narody[n]; if (b) return b; if ((N.eks || {}).start === stan.runda) return 'Jeden start na turę.'; if ((Z.satelityNa(stan, n)[r] || 0) >= K.sat.max) return `Najwyżej ${K.sat.max} takie satelity.`;
    if (Z.zajeteNaOrbicie(stan) >= Z.miejscaNaOrbicie(stan)) return 'Orbita jest pełna.'; return N.skarb < Z.cenaSatelity(stan, n) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.cenaSatelity(stan, n))}).` : null;
  };
  const zmienSat = (stan, n, r, ile) => { const o = stan.eks.orb = stan.eks.orb || {}, x = o[n] = o[n] || {}; x[r] = (x[r] || 0) + ile; if (x[r] <= 0) delete x[r]; if (!Object.keys(x).length) delete o[n]; stan.eks.v++; X.odswiez(stan, [n]); };
  X.akcje.satelita = function (stan, n, a, N) {
    const b = Z.bladSatelity(stan, n, a.r); if (b) return zle(b); N.skarb = zaokr(N.skarb - Z.cenaSatelity(stan, n)); X.moje(N).start = stan.runda;
    if (los(stan) < Z.ryzykoStartu(stan)) return { ok: true, udana: false, tekst: 'Rakieta eksplodowała przy starcie.' };
    zmienSat(stan, n, a.r, 1); pierwszy(stan, n, 'orbita'); return { ok: true, udana: true, tekst: `Satelita na orbicie: ${Z.SATELITY[a.r].nazwa.toLowerCase()}.` };
  };
  X.korzysci.push((stan, n, dodaj) => { for (const [r, ile] of Object.entries(Z.satelityNa(stan, n))) dodaj({ mod: Z.SATELITY[r].mod }, ile); });

  // ---- Zestrzeliwanie i śmieci ------------------------------------------------------------------------------------------------
  Z.TRAKTATY.kosmos = { nazwa: 'Zakaz broni w kosmosie', obejmuje: S => S.o === 'kosmos' && !!S.bron, trwa: stan => !!Z.uchwala(stan, 'kosmos') };
  WP.TEMATY.kosmos = { nazwa: 'Zakaz broni w kosmosie', opis: 'nikt nie może zestrzeliwać satelitów', gdy: stan => Z.jestKosmos(stan) };
  WP.zdania = Object.assign(WP.zdania || {}, { kosmos: (stan, n) => (Z.ileSatelitow(stan, n) || stan.narody[n].agresja < 0.3 ? 'za' : 'przeciw') });
  Z.bladZestrzelenia = function (stan, n, cel, r) {
    if (!Z.jestKosmos(stan)) return 'W tych czasach jeszcze niedostępne.'; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; const b = prog(stan, n, 'satelity'), N = stan.narody[n]; if (b) return b;
    if (!cel || cel === n || !Object.hasOwn(Z.SATELITY, r || '') || !Z.satelityNa(stan, cel)[r]) return 'Nie ma takiego satelity.'; if (stan.runda < E.zadanie.od) return `Od tury ${E.zadanie.od}.`; if (Z.wSojuszu(stan, n, cel) || Z.zalezne(stan, n, cel)) return 'Łączy was sojusz albo zależność.';
    if (Z.TRAKTATY.kosmos.trwa(stan)) return `${Z.TRAKTATY.kosmos.nazwa}.`; const cz = (N.eks || {}).strz === undefined ? 0 : N.eks.strz + K.strzal.przerwa - stan.runda; if (cz > 0) return `Znów za ${X.tur(cz)}.`;
    return N.skarb < X.cena(stan, n, K.strzal.koszt) ? `Za mało pieniędzy (potrzeba ${Z.kasa(X.cena(stan, n, K.strzal.koszt))}).` : null;
  };
  X.akcje.zestrzel = function (stan, n, a, N) {
    const b = Z.bladZestrzelenia(stan, n, a.cel, a.r); if (b) return zle(b); N.skarb = zaokr(N.skarb - X.cena(stan, n, K.strzal.koszt)); X.moje(N).strz = stan.runda; const udana = los(stan) < K.strzal.szansa, wojna = Z.wWojnie(stan, n, a.cel);
    stan.eks.smi = Math.min(100, Z.smieci(stan) + (udana ? K.smieci.strzal : K.smieci.strzal / 2)); if (udana) zmienSat(stan, a.cel, a.r, -1);
    if (!wojna) { Z.zmienRelacje(stan, n, a.cel, -K.strzal.relacje); if (stan.narody[a.cel].gracz === 'czlowiek') stan.narody[a.cel].casus[n] = Math.max(stan.narody[a.cel].casus[n] || 0, stan.runda + E.zadanie.casus); }
    wpis(stan, `🛰️ ⚠ ${N.nazwa} strzela do satelity: ${Z.SATELITY[a.r].nazwa.toLowerCase()} (${naz(stan, a.cel)}). ${udana ? 'Trafiony, na orbicie przybyło śmieci' : 'Chybiony'}.`, 'wazne', Z.scen(stan).grywalne.slice()); return { ok: true, udana, tekst: udana ? 'Satelita zestrzelony.' : 'Pocisk chybił.' };
  };
  X.runda.push(stan => {
    const s = Z.smieci(stan); if (!s) return; stan.eks.smi = Math.max(0, Math.round((s - K.smieci.spadek) * 10) / 10);
    for (const n of Object.keys(stan.eks.orb || {})) for (const r of Object.keys(stan.eks.orb[n] || {})) if (los(stan) < K.smieci.trafienie * s * stan.eks.orb[n][r]) { zmienSat(stan, n, r, -1); wpis(stan, `🛰️ Śmieci na orbicie niszczą satelitę: ${Z.SATELITY[r].nazwa.toLowerCase()} (${naz(stan, n)}).`, 'wazne', [n]); if (!stan.eks.orb[n]) break; }
  });
  Z.haki.upadek.push((stan, n) => { if (stan.eks && stan.eks.orb) delete stan.eks.orb[n]; for (const s of Object.values((stan.eks || {}).s || {})) if (s.wsp) s.wsp = s.wsp.filter(x => x !== n); });

  // ---- Stacje orbitalne, Księżyc, Mars -------------------------------------------------------------------------------------------
  X.dostep.push((stan, n, id, S) => { if (S.o !== 'kosmos') return null; const b = prog(stan, n, S.stacja ? 'stacja' : 'ksiezyc'); if (b) return b; return S.mars && !Z.sektory(stan, 'kosmos').some(x => Z.SEKTORY[x].ksiezyc && Z.poziomPlacowki(stan, n, x) >= 2) ? 'Potrzebna baza na Księżycu poziomu 2.' : null; });
  X.nowaPlacowka.push((stan, n, id, S) => { if (S.stacja) pierwszy(stan, n, 'stacja'); if (S.ksiezyc) pierwszy(stan, n, 'ksiezyc'); });
  X.koniecWyprawy.push((stan, n, id, S) => { if (S.mars) pierwszy(stan, n, 'mars'); });
  Z.partnerzyStacji = (stan, id) => ((((stan.eks || {}).s || {})[id] || {}).wsp || []).filter(n => stan.narody[n].zyje);
  X.moc.push((stan, n, id, S) => (S.stacja && Z.prowadzi(stan, id) === n ? 1 + K.stacja.premia * Z.partnerzyStacji(stan, id).length : 1));
  X.korzysci.push((stan, n, dodaj) => { if (!Z.jestKosmos(stan)) return; for (const id of Z.sektory(stan, 'kosmos')) { const S = Z.SEKTORY[id], w = S.stacja && Z.prowadzi(stan, id); if (w && w !== n && Z.partnerzyStacji(stan, id).includes(n)) dodaj(S.kor, E.moc[Z.poziomPlacowki(stan, w, id)] * K.stacja.partner); } });
  Z.cenaStacji = (stan, n, id) => X.cena(stan, n, K.stacja.koszt * Math.max(1, Z.poziomPlacowki(stan, Z.prowadzi(stan, id), id)));
  Z.bladStacji = function (stan, n, id) {
    const S = Z.SEKTORY[id], w = S && Z.jestSektor(stan, id) && S.stacja && Z.prowadzi(stan, id); if (!w) return 'Nie ma tu stacji.'; if (w === n) return 'To twoja stacja.'; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; const l = Z.partnerzyStacji(stan, id); if (l.includes(n)) return 'Już korzystasz z tej stacji.'; if (l.length >= K.stacja.max) return 'Stacja ma komplet załóg.';
    if (!Z.wSojuszu(stan, n, w) && Z.relacja(stan, n, w) < K.stacja.relacje) return `Potrzebny sojusz albo relacje od +${K.stacja.relacje}.`; return stan.narody[n].skarb < Z.cenaStacji(stan, n, id) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.cenaStacji(stan, n, id))}).` : null;
  };
  X.akcje.stacja = function (stan, n, a, N) {
    const b = Z.bladStacji(stan, n, a.s); if (b) return zle(b); const c = Z.cenaStacji(stan, n, a.s), w = Z.prowadzi(stan, a.s), O = stan.narody[w]; N.skarb = zaokr(N.skarb - c); O.skarb = zaokr(O.skarb + c); const s = stan.eks.s[a.s]; s.wsp = Z.partnerzyStacji(stan, a.s).concat(n); stan.eks.v++; X.odswiez(stan, [n, w]);
    Z.zmienRelacje(stan, n, w, 5); wpis(stan, `🛰️ Wspólna stacja: ${Z.SEKTORY[a.s].nazwa} (${O.nazwa}, ${N.nazwa}).`, 'dyplomacja', [n, w]); return { ok: true, tekst: `${Z.SEKTORY[a.s].nazwa}: twoja załoga już pracuje.` };
  };
  // kto pokłócił się z właścicielem, traci miejsce na stacji
  X.runda.push(stan => { for (const [id, s] of Object.entries(stan.eks.s)) if (s.wsp) { const w = Z.prowadzi(stan, id), l = s.wsp.filter(n => w && n !== w && stan.narody[n].zyje && !Z.wWojnie(stan, n, w) && Z.relacja(stan, n, w) > -10); if (l.length !== s.wsp.length) { const byli = s.wsp; if (l.length) s.wsp = l; else delete s.wsp; stan.eks.v++; X.odswiez(stan, byli.concat(w || [])); } } });

  // ---- Komputer --------------------------------------------------------------------------------------------------------------------
  // jak daleko mocarstwo chce zajść w programie tylko dla kosmosu (nie dla zwycięstwa): 0, 1, 3 albo 4 etapy
  Z.zapalKosmosu = (stan, n) => { if (!Z.jestKosmos(stan)) return 5; const h = WP.skrot(stan, n, 'kosmos') / 4294967296; return h < 0.16 ? 4 : h < 0.3 ? 3 : h < 0.65 ? 1 : 0; };
  WP.gdyAI.push((AI, A0) => {
    X.ocena.push((stan, n, id, S) => (S.o === 'kosmos' ? 0.7 : 0));
    (X.ai = X.ai || []).push((stan, n, N, budzet) => {
      if (!Z.jestKosmos(stan)) return; const p = Z.program(stan, n), rata = Z.rataProgramu(stan, n);
      if (!p.za && p.et < Math.min(4, Z.zapalKosmosu(stan, n)) && !Z.bladProgramu(stan, n) && rata < N.skarb * 0.4 && los(stan) < 0.35) Z.akcja(stan, n, { typ: 'program' });
      if (p.et >= 1 && los(stan) < 0.22 && Z.cenaSatelity(stan, n) <= budzet && Z.smieci(stan) < 60) { const m = Z.satelityNa(stan, n), r = Object.keys(Z.SATELITY).sort((a, b) => (m[a] || 0) - (m[b] || 0) || A0.gust(stan, n, a) - A0.gust(stan, n, b))[0]; Z.akcja(stan, n, { typ: 'ekspansja', co: 'satelita', r }); }
      if (p.et >= 1 && los(stan) < 0.12) for (const w of Z.wrogowie(stan, n)) if (Z.satelityNa(stan, w).naw && N.skarb > X.cena(stan, n, K.strzal.koszt) * 5 && !Z.bladZestrzelenia(stan, n, w, 'naw')) { Z.akcja(stan, n, { typ: 'ekspansja', co: 'zestrzel', cel: w, r: 'naw' }); break; }
      if (los(stan) < 0.12) for (const id of Z.sektory(stan, 'kosmos')) if (Z.SEKTORY[id].stacja && !Z.bladStacji(stan, n, id) && Z.cenaStacji(stan, n, id) <= budzet) { Z.akcja(stan, n, { typ: 'ekspansja', co: 'stacja', s: id }); break; }
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
