// ============================================================================
//  MOCARSTWA – wielka ekspansja: wielkie projekty (jeden na obszar), panowanie nad obszarem, osady, zasięg wojsk z baz, surowce strategiczne i hel-3,
//  broń w kosmosie, premia dla pierwszego, protektoraty. Podstawa: js/ekspansja.js. Okno: js/okno-ekspansji-wielka.js. Objaśnienia: js/opisy.js.
//  Stan: stan.eks.wlk = { projekt: właściciel }, stan.eks.pie = { sektor: kto był pierwszy }, stan.eks.s[sektor].os = { p: poziom osady, l: tys. mieszkańców },
//    stan.eks.pros = [{ k, n, do }] (prośby o ochronę), stan.eks.prot = [{ k, n, od }], stan.eks.pom = [{ k, n, a }] (napadnięty protektorat),
//    N.eks.bud = { id, za, wst }, N.eks.reak, N.eks.orb2 = { cel, tarcza }, N.eks.slep = oślepiony do tury, N.eks.oslR
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, X = Z.EKS, E = Z.ZASADY.ekspansja, { zaokr, ogr, wpis } = W;
  const F = E.wielka = {
    projekt: { od: 7, rata: 75, tury: 4, placowki: 2, poziom: 2, zwrot: 0.5 },
    panowanie: { min: 3, czesc: 0.35 }, osada: { koszt: [0, 30, 55, 90], kasa: [0, 4, 9, 16], ludzie: [0, 5, 15, 40], moc: 0.12, wzrost: 0.25 },
    zasieg: { bez: 0.65, z: 0.06 }, pierwszy: 0.15, hel: { reaktor: 10, koszt: 60, max: 3, mod: { podatki: 0.04, prad: 0.2 } },
    orbita: { rok: 2000, koszt: { cel: 35, tarcza: 55 }, max: 2, tarcza: 0.12, oslep: { koszt: 28, trwa: 2, co: 4, sila: 0.1, relacje: 18 } },
    protektorat: { max: 4, szansa: 0.07, czas: 2, surowce: 3, podatki: 0.01, relacje: 20, zdrada: 40, okolica: 8, sily: 0.8 }
  };
  Z.WIELKIE = {
    wyspy: { nazwa: 'Pływający port wojenny', ikona: '⚓', kor: { mod: { sila_flota: 0.2, podatki: 0.03 } }, zasieg: true, opis: 'twoje wojsko dociera wszędzie bez kary za odległość' },
    arktyka: { nazwa: 'Wielki szlak północny', ikona: '🧊', kor: { mod: { podatki: 0.08, kontrakty: 0.1 } } },
    grenlandia: { nazwa: 'Kopalnia pod lądolodem', ikona: '⛏️', kor: { sur: { rzadkie: 5, uran: 3, zelazo: 4 } } },
    oceany: { nazwa: 'Miasto na oceanie', ikona: '🌊', kor: { mod: { podatki: 0.05, ludnosc: 0.1 }, sur: { zywnosc: 5 }, kasa: 10 } },
    kosmos: { nazwa: 'Elektrownia na orbicie', ikona: '🛰️', kor: { mod: { prad: 0.5, podatki: 0.06, sila: 0.04 } } },
    antarktyda: { nazwa: 'Miasto nauki pod lodem', ikona: '🐧', kor: { mod: { nauka: 0.4 }, sur: { uran: 2, rzadkie: 2 } } },
    budowy: { nazwa: 'Zielona pustynia', ikona: '🌴', kor: { mod: { ludnosc: 0.15, podatki: 0.05 }, sur: { zywnosc: 8 } } },
    cyber: { nazwa: 'Superkomputer świata', ikona: '💻', kor: { mod: { nauka: 0.3, zwiad: 0.05, kontrakty: 0.05, sila: 0.05 } } },
    dzungle: { nazwa: 'Wielki bank roślin', ikona: '🌴', kor: { mod: { ludnosc: 0.2, poparcie: 0.8 }, sur: { rosliny: 2, zywnosc: 3 } } },
    gory: { nazwa: 'Twierdza w chmurach', ikona: '⛰️', kor: { mod: { sila_wojsko: 0.12, nauka: 0.15 }, sur: { beryl: 1.5 } } },
    korytarze: { nazwa: 'Kolej przez kontynenty', ikona: '🚄', kor: { mod: { kontrakty: 0.15, podatki: 0.05, zaop: 0.1 } } },
    kanaly: { nazwa: 'Nowy wielki kanał', ikona: '🚢', kor: { mod: { podatki: 0.06, sila_flota: 0.08 }, kasa: 8 } }
  };
  // stała premia dla państwa, które prowadzi w większości zajętych sektorów obszaru
  Z.PANOWANIE = {
    wyspy: { sila_flota: 0.08, podatki: 0.02 }, bieguny: { nauka: 0.08 }, arktyka: { podatki: 0.04, kontrakty: 0.04 }, grenlandia: { zloza: 0.08 }, oceany: { podatki: 0.04, kontrakty: 0.05 },
    kosmos: { zwiad: 0.05, sila: 0.05 }, antarktyda: { nauka: 0.12 }, budowy: { prad: 0.15, podatki: 0.02 }, cyber: { nauka: 0.1, podatki: 0.03 },
    dzungle: { ludnosc: 0.1, wplywy: 0.04 }, gory: { zloza: 0.06, sila_lotnictwo: 0.04 }, korytarze: { kontrakty: 0.06, podatki: 0.02 }, kanaly: { podatki: 0.03, sila_flota: 0.05 }
  };
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); }, tur = X.tur, moje = X.moje, ek = X.ek;
  const NIC = {}, eks = (stan, n) => stan.narody[n].eks || NIC, rok = stan => Z.scen(stan).rok, plac = (stan, n, k) => { const N = stan.narody[n], c = X.cena(stan, n, k); if (N.skarb < c) return `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).`; N.skarb = zaokr(N.skarb - c); return null; };
  const los = stan => { let t = (stan.losEw = ((stan.losEw === undefined ? (stan.ziarno || 1) ^ 0x1F83D9AB : stan.losEw) + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const zmiana = (stan, kto) => { stan.eks.v++; X.odswiez(stan, kto); };

  // ---- Surowce strategiczne: dużo ich w Arktyce, na dnie, na Grenlandii i w kosmosie; najlepszy sprzęt bez nich nie powstanie -------------------------
  { const duzo = new Set(['arktyka', 'grenlandia', 'oceany', 'kosmos', 'antarktyda']), dod = { laptiew: { uran: 1 }, basen: { uran: 1.2 }, grlPd: { uran: 1 }, antEnderby: { uran: 1 } };
    for (const [id, S] of Object.entries(Z.SEKTORY)) { if (!duzo.has(S.o)) continue; for (const l of [(S.kor || {}).sur, S.korSur]) if (l) for (const k of ['rzadkie', 'uran', 'kobalt']) if (l[k]) l[k] = Math.round(l[k] * 1.8 * 100) / 100; if (dod[id]) { const c = S.korSur || (S.kor.sur = S.kor.sur || {}); Object.assign(c, dod[id]); } }
    for (const [id, h] of Object.entries({ ksBiegun: 0.8, ksSpokoj: 1.4, ksBurze: 1.2, ksTyl: 0.8 })) if (Z.SEKTORY[id]) { const S = Z.SEKTORY[id]; S.hel = h; S.kor.sur = Object.assign({}, S.kor.sur, { hel3: h }); } }
  Z.STRATEGICZNE = { f35: { rzadkie: 0.08 }, f22: { rzadkie: 0.3 }, b2: { rzadkie: 1 }, patriot: { rzadkie: 0.5 }, virginia: { uran: 1.5, rzadkie: 1 }, columbia: { uran: 3, rzadkie: 2 }, ford: { uran: 3, rzadkie: 4 } };
  { const koszt = Z.kosztZamowienia; Z.kosztZamowienia = function (stan, n, typ, ile, od) { const k = koszt(stan, n, typ, ile, od), S = Z.STRATEGICZNE[typ]; if (!k || !S || rok(stan) < 2000 || !Z.mocarstwo(stan, n)) return k; const sur = Object.assign({}, k.sur); for (const [s, q] of Object.entries(S)) sur[s] = Math.ceil((sur[s] || 0) + q * ile - 1e-9); return Object.assign({}, k, { sur }); }; }

  // ---- Kto był pierwszy: na stałe lepsze warunki w sektorze --------------------------------------------------------------------------------
  Z.pierwszyWSektorze = (stan, id) => ((stan.eks || {}).pie || {})[id] || null;
  X.nowaPlacowka.push((stan, n, id) => { const p = stan.eks.pie = stan.eks.pie || {}; if (!p[id]) { p[id] = n; zmiana(stan, [n]); } });
  X.moc.push((stan, n, id) => (Z.pierwszyWSektorze(stan, id) === n ? 1 + F.pierwszy : 1));

  // ---- Panowanie nad obszarem ----------------------------------------------------------------------------------------------------------------
  Z.udzialWObszarze = function (stan, o) { const w = {}, l = Z.sektory(stan, o); let zajete = 0; for (const id of l) { const n = Z.prowadzi(stan, id); if (n) { zajete++; w[n] = (w[n] || 0) + 1; } } return { w, zajete, razem: l.length }; };
  Z.potrzebaPanowania = (stan, o) => { const u = Z.udzialWObszarze(stan, o); return Math.max(Math.min(F.panowanie.min, u.razem), Math.ceil(u.razem * F.panowanie.czesc), Math.floor(u.zajete / 2) + 1); };
  Z.panujeNad = function (stan, o) { if (!stan.eks) return null; const u = Z.udzialWObszarze(stan, o), n = Object.keys(u.w).sort((a, b) => u.w[b] - u.w[a] || (a < b ? -1 : 1))[0]; return n && u.w[n] >= Z.potrzebaPanowania(stan, o) ? n : null; };
  X.korzysci.push((stan, n, dodaj) => {
    if (Z.placowkiEkspansji(stan, n).length) for (const o of Z.obszary(stan)) if (Z.PANOWANIE[o] && Z.panujeNad(stan, o) === n) dodaj({ mod: Z.PANOWANIE[o] });
    for (const [id, w] of Object.entries((stan.eks || {}).wlk || {})) if (w === n) dodaj(Z.WIELKIE[id].kor);
    const e = eks(stan, n); if (e.reak) dodaj({ mod: F.hel.mod }, e.reak);
    if (e.orb2 && e.orb2.cel && !(e.slep >= stan.runda)) dodaj({ mod: { sila_lotnictwo: 0.05, sila_wojsko: 0.03 } }, e.orb2.cel);
    for (const id of Object.keys((stan.eks || {}).s || {})) { const os = stan.eks.s[id].os; if (os && Z.prowadzi(stan, id) === n && !Z.impas(stan, id)) dodaj({ kasa: F.osada.kasa[os.p] * Math.min(1, os.l / F.osada.ludzie[os.p]) }); }
    const pr = Z.protektoraty(stan, n).length; if (pr) dodaj({ mod: { podatki: F.protektorat.podatki } }, pr);
  });

  // ---- Wielkie projekty ------------------------------------------------------------------------------------------------------------------------
  Z.wielkieProjekty = stan => Z.obszary(stan).filter(o => Z.WIELKIE[o]);
  Z.wlascicielProjektu = (stan, id) => ((stan.eks || {}).wlk || {})[id] || null;
  Z.budowaProjektu = (stan, n) => eks(stan, n).bud || null;
  Z.rataProjektu = (stan, n, id) => zaokr(X.cena(stan, n, F.projekt.rata) + (Z.materialyRaty ? Z.materialyRaty(stan, n, id || (Z.budowaProjektu(stan, n) || {}).id).doplata : 0));   // rata + dopłata za brakujące materiały (js/ekspansja-swiat.js)
  Z.bladProjektu = function (stan, n, id) {
    const P = F.projekt, W0 = Z.wlascicielProjektu(stan, id); if (!Z.wielkieProjekty(stan).includes(id)) return 'Nie ma takiego projektu.'; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (W0) return W0 === n ? 'Projekt jest już twój.' : `Pierwszy skończył: ${naz(stan, W0)}.`; if (stan.runda < P.od) return `Od tury ${P.od}.`;
    const b = Z.budowaProjektu(stan, n); if (b) return b.id === id ? 'Budowa trwa.' : 'Budujesz już inny wielki projekt.'; const l = Z.sektory(stan, id).filter(x => Z.poziomPlacowki(stan, n, x)); if (l.length < P.placowki || !l.some(x => Z.poziomPlacowki(stan, n, x) >= P.poziom)) return `Potrzebne ${P.placowki} placówki w tym obszarze, w tym jedna na poziomie ${P.poziom}.`;
    const c = Z.rataProjektu(stan, n, id); return stan.narody[n].skarb < c ? `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` : null;
  };
  X.akcje.projekt = function (stan, n, a, N) { const b = Z.bladProjektu(stan, n, a.p); if (b) return zle(b); const c = Z.rataProjektu(stan, n, a.p); N.skarb = zaokr(N.skarb - c); Z.zuzyjRate(stan, n, a.p); ek(stan); moje(N).bud = { id: a.p, za: F.projekt.tury - 1, wst: c }; wpis(stan, `🏗️ ${N.nazwa} zaczyna wielki projekt: ${Z.WIELKIE[a.p].nazwa}.`, 'wazne', X.mocarstwa(stan)); return { ok: true, tekst: `${Z.WIELKIE[a.p].nazwa}: budowa zaczęta. Co turę ${Z.kasa(c)}, jeszcze ${tur(F.projekt.tury - 1)}.` }; };
  X.akcje.porzuc = function (stan, n, a, N) { const b = Z.budowaProjektu(stan, n); if (!b) return zle('Nic nie budujesz.'); delete N.eks.bud; N.skarb = zaokr(N.skarb + b.wst * F.projekt.zwrot); return { ok: true, tekst: `Budowa porzucona. Wraca ${Z.kasa(zaokr(b.wst * F.projekt.zwrot))}.` }; };
  function projektTura(stan, n, N) {
    const b = Z.budowaProjektu(stan, n); if (!b) return; const P = Z.WIELKIE[b.id], w = Z.wlascicielProjektu(stan, b.id);
    if (w) { const z = zaokr(b.wst * F.projekt.zwrot); delete N.eks.bud; N.skarb = zaokr(N.skarb + z); raport(N, `🏗️ ${P.nazwa}: pierwszy skończył ${naz(stan, w)}. Wraca ${Z.kasa(z)}.`); return; }
    if (b.za > 0) { const c = Z.rataProjektu(stan, n); if (N.skarb < c) { raport(N, `🏗️ ${P.nazwa}: brakuje pieniędzy, budowa stoi (potrzeba ${Z.kasa(c)}).`); return; } N.skarb = zaokr(N.skarb - c); Z.zuzyjRate(stan, n, b.id); b.wst = zaokr(b.wst + c); b.za--; if (b.za > 0) { raport(N, `🏗️ ${P.nazwa}: −${Z.kasa(c)}, jeszcze ${tur(b.za)}.`); return; } }
    (stan.eks.wlk = stan.eks.wlk || {})[b.id] = n; delete N.eks.bud; N.licz.wielkie = (N.licz.wielkie || 0) + 1; zmiana(stan, [n]); wpis(stan, `🏆 Wielki projekt gotowy: ${P.nazwa}. Właściciel: ${N.nazwa}.`, 'wazne', X.mocarstwa(stan));
  }

  // ---- Osady ----------------------------------------------------------------------------------------------------------------------------------------
  const bezOsad = S => S.o === 'cyber' || S.o === 'budowy' || S.o === 'bieguny' || S.o === 'korytarze' || S.o === 'kanaly' || S.mars || S.kabel || S.lowisko || S.tylkoWyprawa;
  Z.osada = (stan, id) => (((stan.eks || {}).s || {})[id] || {}).os || null;
  Z.bladOsady = function (stan, n, id) { const S = Z.SEKTORY[id], o = Z.osada(stan, id); if (!S || !Z.jestSektor(stan, id) || bezOsad(S)) return 'Tu nie powstanie osada.'; if (Z.prowadzi(stan, id) !== n) return 'Musisz prowadzić w tym sektorze.'; if (Z.poziomPlacowki(stan, n, id) < 3) return 'Potrzebna placówka poziomu 3.'; if (o && o.p >= 3) return 'Najwyższy poziom.'; if (o && o.r === stan.runda) return 'Raz na turę.'; const c = Z.cenaOsady(stan, n, id); return stan.narody[n].skarb < c ? `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` : null; };
  Z.mozeBycOsada = id => !!Z.SEKTORY[id] && !bezOsad(Z.SEKTORY[id]);
  Z.cenaOsady = (stan, n, id) => X.cena(stan, n, F.osada.koszt[Math.min(3, ((Z.osada(stan, id) || {}).p || 0) + 1)] * (Z.SEKTORY[id].koszt || 1));
  Z.NAZWY_OSAD = ['', 'osada', 'miasteczko', 'miasto'];
  X.akcje.osada = function (stan, n, a, N) { const b = Z.bladOsady(stan, n, a.s); if (b) return zle(b); N.skarb = zaokr(N.skarb - Z.cenaOsady(stan, n, a.s)); const s = stan.eks.s[a.s], o = s.os = s.os || { p: 0, l: 1 }; o.p++; o.r = stan.runda; zmiana(stan, [n]); return { ok: true, tekst: `${Z.SEKTORY[a.s].nazwa}: ${Z.NAZWY_OSAD[o.p]}. Dochód rośnie razem z liczbą mieszkańców.` }; };
  X.moc.push((stan, n, id) => { const o = Z.osada(stan, id); return o && Z.prowadzi(stan, id) === n ? 1 + F.osada.moc * o.p : 1; });

  // ---- Bazy dają zasięg: daleka wojna bez bazy w pobliżu jest bardzo trudna -------------------------------------------------------------------------------
  Z.bazaPrzyWrogu = (stan, n, x) => !!stan.eks && (Object.entries(stan.eks.wlk || {}).some(([id, w]) => w === n && Z.WIELKIE[id].zasieg) || (Z.bazyObok && Z.bazyObok(stan, n, x).length > 0) || Z.akwenyKraju(stan, x).some(a => Z.sektory(stan).some(id => Z.SEKTORY[id].akw === a && Z.poziomPlacowki(stan, n, id) >= 2)));
  Z.karaZasiegu = function (stan, n, x) {
    if (!stan.eks || !Z.mocarstwo(stan, n)) return 1; const w = Z.wojna(stan, n, x), z = Z.zasieg(stan, n, x); if (z === 'lad') return 1; const po = w ? (w.a === n ? w.postep : -w.postep) : 0;
    if (w && !(po > 0 || (po === 0 && w.a === n))) return 1;   // u siebie nikt nie walczy z daleka
    return Z.bazaPrzyWrogu(stan, n, x) ? 1 + F.zasieg.z : z === 'daleko' ? F.zasieg.bez : 1;
  };
  { const front = Z.mnoznikFrontu; Z.mnoznikFrontu = (stan, n, x) => { const v = front(stan, n, x); return !stan.eks || !Z.wWojnie(stan, n, x) ? v : v * Z.karaZasiegu(stan, n, x) * (eks(stan, n).slep >= stan.runda ? 1 - F.orbita.oslep.sila : 1); }; }

  // ---- Hel-3 i reaktory ------------------------------------------------------------------------------------------------------------------------------------
  Z.helNaTure = (stan, n) => (stan.eks && Z.jestKosmos && Z.jestKosmos(stan) ? Math.round(Z.sektory(stan, 'kosmos').reduce((a, id) => a + (Z.SEKTORY[id].hel && Z.prowadzi(stan, id) === n ? Z.SEKTORY[id].hel * Z.mocSektora(stan, n, id) : 0), 0) * 10) / 10 : 0);
  Z.bladReaktora = (stan, n) => { const e = eks(stan, n), H = F.hel; return !Z.mocarstwo(stan, n) ? 'Tylko dla mocarstw.' : (e.reak || 0) >= H.max ? `Najwyżej ${H.max} reaktory.` : stan.narody[n].sur.hel3 < H.reaktor ? `Potrzeba ${Z.ilosc('hel3', H.reaktor)} helu-3 (masz ${Z.ilosc('hel3', stan.narody[n].sur.hel3 || 0)}).` : stan.narody[n].skarb < X.cena(stan, n, H.koszt) ? `Za mało pieniędzy (potrzeba ${Z.kasa(X.cena(stan, n, H.koszt))}).` : null; };
  X.akcje.reaktor = function (stan, n, a, N) { const b = Z.bladReaktora(stan, n); if (b) return zle(b); plac(stan, n, F.hel.koszt); N.sur.hel3 -= F.hel.reaktor; moje(N).reak = (N.eks.reak || 0) + 1; zmiana(stan, [n]); return { ok: true, tekst: `Reaktor na hel-3 działa (${N.eks.reak} z ${F.hel.max}).` }; };

  // ---- Broń w kosmosie ----------------------------------------------------------------------------------------------------------------------------------------
  const Or = F.orbita; Z.BRON_ORBITY = { cel: { nazwa: 'Satelity naprowadzające', ikona: '🎯', mod: { sila_lotnictwo: 0.05, sila_wojsko: 0.03 } }, tarcza: { nazwa: 'Tarcza orbitalna', ikona: '🛡️', mod: null } };
  Z.jestBronOrbity = stan => !!stan.eks && !!Z.jestKosmos && Z.jestKosmos(stan) && rok(stan) >= Or.rok;
  Z.bronOrbity = (stan, n, r) => (eks(stan, n).orb2 || NIC)[r] || 0;
  const wstep = (stan, n) => (!Z.jestBronOrbity(stan) ? 'W tych czasach jeszcze niedostępne.' : !Z.mocarstwo(stan, n) ? 'Tylko dla mocarstw.' : Z.TRAKTATY.kosmos.trwa(stan) ? 'Traktat zabrania broni w kosmosie.' : !Z.ileSatelitow(stan, n) ? 'Najpierw wyślij satelitę na orbitę.' : null);
  Z.bladBroniOrbity = (stan, n, r) => { const b = wstep(stan, n); if (b) return b; if (!Object.hasOwn(Z.BRON_ORBITY, r || '')) return 'Nie ma takiej broni.'; if (Z.bronOrbity(stan, n, r) >= Or.max) return 'Najwyższy poziom.'; const c = X.cena(stan, n, Or.koszt[r] * (1 + Z.bronOrbity(stan, n, r))); return stan.narody[n].skarb < c ? `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` : null; };
  X.akcje.orbita = function (stan, n, a, N) { const b = Z.bladBroniOrbity(stan, n, a.r); if (b) return zle(b); plac(stan, n, Or.koszt[a.r] * (1 + Z.bronOrbity(stan, n, a.r))); const e = moje(N); e.orb2 = e.orb2 || {}; e.orb2[a.r] = (e.orb2[a.r] || 0) + 1; for (const x of X.mocarstwa(stan)) if (x !== n) Z.zmienRelacje(stan, n, x, -2); zmiana(stan, [n]); wpis(stan, `🛰️ ${N.nazwa} umieszcza broń na orbicie: ${Z.BRON_ORBITY[a.r].nazwa.toLowerCase()}.`, 'wazne', X.mocarstwa(stan)); return { ok: true, tekst: `${Z.BRON_ORBITY[a.r].nazwa}: poziom ${e.orb2[a.r]} z ${Or.max}.` }; };
  Z.bladOslepienia = (stan, n, x) => { const b = wstep(stan, n), O = Or.oslep, e = eks(stan, n); if (b) return b; if (!x || !stan.narody[x] || !stan.narody[x].zyje || x === n) return 'Wybierz państwo.'; if (!Z.bronOrbity(stan, n, 'cel')) return 'Potrzebne satelity naprowadzające.'; if (Z.wSojuszu(stan, n, x)) return 'To twój sojusznik.'; if (e.oslR !== undefined && e.oslR + O.co > stan.runda) return `Znów za ${tur(e.oslR + O.co - stan.runda)}.`; return stan.narody[n].skarb < X.cena(stan, n, O.koszt) ? `Za mało pieniędzy (potrzeba ${Z.kasa(X.cena(stan, n, O.koszt))}).` : null; };
  X.akcje.oslep = function (stan, n, a, N) { const b = Z.bladOslepienia(stan, n, a.cel), O = Or.oslep; if (b) return zle(b); plac(stan, n, O.koszt); moje(N).oslR = stan.runda; moje(stan.narody[a.cel]).slep = stan.runda + O.trwa; if (!Z.wWojnie(stan, n, a.cel)) { Z.zmienRelacje(stan, n, a.cel, -O.relacje); if (czlowiek(stan.narody[a.cel])) stan.narody[a.cel].casus[n] = stan.runda + 3; } zmiana(stan, [a.cel]); wpis(stan, `🛰️ ${N.nazwa} oślepia satelity: ${naz(stan, a.cel)}.`, 'wazne', [n, a.cel]); return { ok: true, tekst: `${naz(stan, a.cel)}: satelity oślepione na ${tur(O.trwa)}, siła na froncie −${Math.round(O.sila * 100)}%.` }; };
  // tarcza orbitalna: część uderzeń nie dolatuje
  { const s0 = Z.szansaTarczy; Z.szansaTarczy = (stan, cel) => ogr(s0(stan, cel) + (Z.jestBronOrbity(stan) && !(eks(stan, cel).slep >= stan.runda) ? Or.tarcza * Z.bronOrbity(stan, cel, 'tarcza') : 0), 0, 0.9); }

  // ---- Protektoraty: małe kraje obok baz same proszą o ochronę ----------------------------------------------------------------------------------------------------
  const P0 = F.protektorat;
  Z.protektoraty = (stan, n) => ((stan.eks || {}).prot || []).filter(p => p.n === n && stan.narody[p.k].zyje);
  Z.opiekunKraju = (stan, k) => { const p = ((stan.eks || {}).prot || []).find(q => q.k === k); return p ? p.n : null; };
  Z.prosbyOchrony = (stan, n) => ((stan.eks || {}).pros || []).filter(p => p.n === n && stan.narody[p.k].zyje);
  function nowyProtektorat(stan, k, n) { (stan.eks.prot = stan.eks.prot || []).push({ k, n, od: stan.runda }); Z.zmienRelacje(stan, n, k, P0.relacje); if (!(stan.bazyL || []).some(b => b.n === n && b.k === k)) Z.postawBaze(stan, n, k, 'traktat'); zmiana(stan, [n]); wpis(stan, `🤲 ${naz(stan, k)} oddaje się pod ochronę: ${naz(stan, n)}.`, 'wazne', [n, k]); }
  const koniecOchrony = (stan, k) => { const n = Z.opiekunKraju(stan, k); stan.eks.prot = stan.eks.prot.filter(p => p.k !== k); if (!stan.eks.prot.length) delete stan.eks.prot; if (n) zmiana(stan, [n]); };
  X.akcje.ochrona = function (stan, n, a) { const p = Z.prosbyOchrony(stan, n).find(x => x.k === a.cel); if (!p) return zle('Ten kraj nie prosi o ochronę.'); stan.eks.pros = stan.eks.pros.filter(x => x !== p); if (!stan.eks.pros.length) delete stan.eks.pros; if (!a.zgoda) { Z.zmienRelacje(stan, n, a.cel, -5); return { ok: true, tekst: 'Odmawiasz ochrony.' }; } if (Z.protektoraty(stan, n).length >= P0.max) return zle(`Najwyżej ${P0.max} protektoraty.`); nowyProtektorat(stan, a.cel, n); return { ok: true, tekst: `${naz(stan, a.cel)}: twój protektorat. Daje bazę i surowce, a ty musisz go bronić.` }; };
  X.akcje.porzucOchrone = function (stan, n, a) { if (Z.opiekunKraju(stan, a.cel) !== n) return zle('To nie jest twój protektorat.'); koniecOchrony(stan, a.cel); Z.zmienRelacje(stan, n, a.cel, -15); return { ok: true, tekst: 'Ochrona zakończona.' }; };
  Z.haki.wojna.push((stan, a, b) => { const n = Z.opiekunKraju(stan, b); if (!n) return; if (n === a) { koniecOchrony(stan, b); return; } if (Z.wWojnie(stan, n, a)) return; (stan.eks.pom = stan.eks.pom || []).push({ k: b, n, a }); stan.narody[n].casus[a] = stan.runda + 3; raport(stan.narody[n], `🤲 ⚠ ${naz(stan, a)} napada na twój protektorat: ${naz(stan, b)}. Wypowiedz wojnę napastnikowi w tej albo następnej turze, inaczej stracisz zaufanie małych krajów.`); });
  Z.haki.satelita.push((stan, s) => { if (stan.eks && Z.opiekunKraju(stan, s)) koniecOchrony(stan, s); });
  function protektoratyRunda(stan, moc) {
    for (const p of (stan.eks.pom || []).slice()) {
      const N = stan.narody[p.n], gotowe = !N.zyje || !stan.narody[p.a].zyje || Z.opiekunKraju(stan, p.k) !== p.n || Z.wWojnie(stan, p.n, p.a) || !Z.wWojnie(stan, p.a, p.k);
      if (!gotowe && !czlowiek(N) && !Z.wSojuszu(stan, p.n, p.a) && !Z.patron(stan, p.n) && Z.silaWojska(stan, p.n) >= P0.sily * Z.silaWojska(stan, p.a) && Z.wrogowie(stan, p.n).length < 2) { W.wypowiedzWojne(stan, p.n, p.a); }
      else if (!gotowe && (!czlowiek(N) || p.raz)) { koniecOchrony(stan, p.k); Z.zmienRelacje(stan, p.n, p.k, -P0.zdrada); for (const a of Z.akwenyKraju(stan, p.k)) for (const k of Z.krajeAkwenu(stan, a)) if (k !== p.n && k !== p.k && Z.malyKraj(stan, k)) Z.zmienRelacje(stan, p.n, k, -P0.okolica); wpis(stan, `🤲 ${N.nazwa} nie broni protektoratu: ${naz(stan, p.k)}. Małe kraje tracą zaufanie.`, 'wazne', [p.n, p.k]); }
      else if (!gotowe) { p.raz = 1; continue; }
      stan.eks.pom = stan.eks.pom.filter(x => x !== p);
    }
    if (stan.eks.pom && !stan.eks.pom.length) delete stan.eks.pom;
    if (stan.eks.pros) { stan.eks.pros = stan.eks.pros.filter(p => p.do > stan.runda && stan.narody[p.n].zyje && stan.narody[p.k].zyje && !Z.patron(stan, p.k)); if (!stan.eks.pros.length) delete stan.eks.pros; }
    if (stan.runda < E.od + 2 || stan.misja) return;
    for (const n of moc) {
      if (los(stan) >= P0.szansa || Z.protektoraty(stan, n).length >= P0.max || Z.patron(stan, n)) continue;
      const ak = Object.keys(Z.AKWENY).filter(a => Z.sektory(stan).some(id => Z.SEKTORY[id].akw === a && Z.poziomPlacowki(stan, n, id) >= 2)); if (!ak.length) continue;
      const kr = [...new Set(ak.flatMap(a => Z.krajeAkwenu(stan, a)))].filter(k => stan.narody[k].zyje && Z.malyKraj(stan, k) && !Z.patron(stan, k) && !Z.opiekunKraju(stan, k) && !Z.wrogowie(stan, k).length && Z.relacja(stan, n, k) >= -5 && !(stan.eks.pros || []).some(p => p.k === k)); if (!kr.length) continue;
      const k = kr[Math.floor(los(stan) * kr.length)]; if (czlowiek(stan.narody[n])) { (stan.eks.pros = stan.eks.pros || []).push({ k, n, do: stan.runda + P0.czas + 1 }); raport(stan.narody[n], `🤲 ${naz(stan, k)} prosi o ochronę. Odpowiedz w oknie „Ekspansja”.`); } else nowyProtektorat(stan, k, n);
    }
  }

  // ---- Tury --------------------------------------------------------------------------------------------------------------------------------------------------------
  X.runda.push((stan, moc) => {
    const zm = new Set(); for (const id of Object.keys(stan.eks.s)) { const o = stan.eks.s[id].os; if (!o) continue; const n = Z.prowadzi(stan, id); if (!n) { delete stan.eks.s[id].os; continue; } const max = F.osada.ludzie[o.p]; if (o.l < max) { o.l = Math.min(max, Math.round((o.l + max * F.osada.wzrost) * 10) / 10); zm.add(n); } }
    for (const n of moc) if (eks(stan, n).slep === stan.runda) zm.add(n);
    if (zm.size) zmiana(stan, zm); protektoratyRunda(stan, moc);
  });
  Z.haki.tura.push((stan, n, N) => {
    if (!stan.eks || !Z.mocarstwo(stan, n)) return; projektTura(stan, n, N);
    const t = []; for (const p of Z.protektoraty(stan, n)) { const o = Object.entries(Z.zlozaNarodu(stan, p.k) || {}).filter(([s, q]) => q > 0 && Z.SUROWCE[s]).sort((a, b) => b[1] * Z.SUROWCE[b[0]].cena - a[1] * Z.SUROWCE[a[0]].cena)[0]; if (!o) continue; const ile = Math.max(1, Math.min(P0.surowce, Math.floor(o[1]))); W.dodajSurowiec(stan, n, o[0], ile, 0.1); t.push(`${Z.SUROWCE[o[0]].nazwa.toLowerCase()} ${Z.ilosc(o[0], ile)}`); } if (t.length) raport(N, `🤲 Protektoraty przysyłają: ${t.join(', ')}.`);
  });
  Z.haki.upadek.push((stan, n, zw) => { const E0 = stan.eks; if (!E0) return; for (const [id, w] of Object.entries(E0.wlk || {})) if (w === n) { if (zw && stan.narody[zw] && Z.mocarstwo(stan, zw)) E0.wlk[id] = zw; else delete E0.wlk[id]; } for (const k of ['prot', 'pros', 'pom']) if (E0[k]) { E0[k] = E0[k].filter(p => p.n !== n && p.k !== n && p.a !== n); if (!E0[k].length) delete E0[k]; } E0.v++; });

  // ---- Doradca ----
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    if (!stan.eks || !Z.mocarstwo(stan, n)) return; const p = Z.prosbyOchrony(stan, n)[0]; if (p) dodaj({ id: 'ochr', w: 71, t: `${naz(stan, p.k)} prosi o twoją ochronę.`, okno: 'ekspansja:moje' });
    for (const q of stan.eks.pom || []) if (q.n === n) dodaj({ id: 'pom' + q.k, w: 91, t: `Protektorat napadnięty: ${naz(stan, q.k)}. Wypowiedz wojnę państwu ${naz(stan, q.a)}.`, okno: 'dyplomacja', wazne: true });
    if (!Z.budowaProjektu(stan, n)) { const id = Z.wielkieProjekty(stan).find(x => !Z.bladProjektu(stan, n, x)); if (id) dodaj({ id: 'wlk', w: 46, t: `Możesz zacząć wielki projekt: ${Z.WIELKIE[id].nazwa}.`, okno: 'ekspansja:moje' }); }
  });

  // ---- Komputer ----
  WP.gdyAI.push((AI, A0) => {
    // czego brakuje na najlepszy sprzęt (dopisywane do zamówień surowców)
    AI.strategiczne = function (stan, n, N, chce) { if (rok(stan) < 2000 || !Z.mocarstwo(stan, n) || stan.runda < 6) return; if (Z.znaTechnologie(stan, n, 'patriot')) chce.rzadkie = Math.max(chce.rzadkie || 0, 6); if (N.bud.stoczniaWoj && Z.znaTechnologie(stan, n, 'virginia')) chce.uran = Math.max(chce.uran || 0, 4); };
    X.ocena.push((stan, n, id, S) => { let o = 0; const os = Z.udzialWObszarze(stan, S.o), ja = os.w[n] || 0; if (ja && Z.panujeNad(stan, S.o) !== n) o += Math.min(0.5, 0.15 * ja); if (Z.wielkieProjekty(stan).includes(S.o) && !Z.wlascicielProjektu(stan, S.o) && Z.poziomPlacowki(stan, n, id) === 1) o += 0.45; if (S.hel) o += 0.3; return o; });
    (X.ai = X.ai || []).push((stan, n, N, budzet) => {
      const netto = Z.podatki(stan, n).netto, wojna = Z.wrogowie(stan, n).length > 0, b = Z.budowaProjektu(stan, n);
      if (!b && !wojna && Z.rataProjektu(stan, n) <= Math.max(budzet * 2, netto * 0.9) && los(stan) < 0.6) { const l = Z.wielkieProjekty(stan).filter(id => !Z.bladProjektu(stan, n, id)).sort((a, c) => A0.gust(stan, n, 'wlk' + a) - A0.gust(stan, n, 'wlk' + c)); if (l.length) Z.akcja(stan, n, { typ: 'ekspansja', co: 'projekt', p: l[0] }); }
      if (los(stan) < 0.5) for (const id of Z.placowkiEkspansji(stan, n)) if (Z.poziomPlacowki(stan, n, id) >= 3 && !Z.bladOsady(stan, n, id) && Z.cenaOsady(stan, n, id) <= budzet) { Z.akcja(stan, n, { typ: 'ekspansja', co: 'osada', s: id }); break; }
      if (!Z.bladReaktora(stan, n)) Z.akcja(stan, n, { typ: 'ekspansja', co: 'reaktor' });
      if (Z.jestBronOrbity(stan) && los(stan) < 0.08) { const r = A0.gust(stan, n, 'orb2') < 0.6 ? 'cel' : 'tarcza'; if (!Z.bladBroniOrbity(stan, n, r) && X.cena(stan, n, Or.koszt[r]) <= budzet * 1.5) Z.akcja(stan, n, { typ: 'ekspansja', co: 'orbita', r }); }
      if (wojna && los(stan) < 0.2) { const x = Z.wrogowie(stan, n).find(y => Z.mocarstwo(stan, y) && !Z.bladOslepienia(stan, n, y)); if (x && X.cena(stan, n, Or.oslep.koszt) < N.skarb * 0.15) Z.akcja(stan, n, { typ: 'ekspansja', co: 'oslep', cel: x }); }
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
