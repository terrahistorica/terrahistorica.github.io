// ============================================================================
//  MOCARSTWA – niezależność od wrogiego świata (31.12): przekupione rządy, pośrednicy, fabryki zastępcze, odwilż za pieniądze, własny blok
//  Okna: js/okno-niezaleznosci.js (Gospodarka → Niezależność, Wpływy → Kupione rządy). Objaśnienia: js/opisy.js.
//  Stan: stan.kup = [{ n: kto płaci, k: czyj rząd, od }], N.pos = { r, s: { surowiec: ile kupiono w tej turze } }, N.posS = { surowiec: stałe zamówienie na turę },
//        N.zsyn = { fabryka: poziom 1–5 }, N.zsynStop = 1 (brak pieniędzy), N.odw = budżet odwilży 0–3, stan.bloki = [założyciele bloków]
//  Z.kupiony i Z.wBloku: js/logika.js (używają ich kontrakty, inwestycje i kopalnie).
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, wpis, zywy, los, doplata, dodajUlamek } = W;
  const F = Z.ZASADY.samodzielnosc = {
    // przekupiony rząd: cena małego kraju (× jego zamożność) i mocarstwa, rata co turę (część ceny), szansa, ujawnienie na turę (mniej o „policja” za poziom)
    kupno: { maly: 16, moc: 70, rata: 0.1, max: 4, szansa: 0.6, relacje: 0.004, wplywy: 0.004, porazka: 10,
      ujawnienie: 0.06, moc_ujawnienie: 0.03, policja: 0.011, min: 0.01, skandal: { relacje: 35, swiat: 5, wplywy: 15, poparcie: 0.5, przerwa: 8 } },
    // pośrednicy: mnożnik ceny świata rośnie co „partia” sztuk; limit jednego surowca na turę (spec = surowce specjalne)
    posrednik: { cena: [2, 2.5, 3], partia: 10, limit: 30, spec: 3, cenaSpec: 3 },
    zast: { max: 5, koszt: 30, tury: 0, utrzymanie: 1.6 },
    odwilz: { koszt: [0, 6, 12, 20], prog: 30 },
    blok: { koszt: 20, taniej: 0.1, sankcje: 0.08, sankcjeMax: 0.4, podatki: 0.01, podatkiMax: 0.08 }
  };
  // fabryki zastępcze: co dają na turę za każdy poziom (jednostki surowca)
  Z.FABRYKI_ZASTEPCZE = {
    paliwo: { nazwa: 'Paliwo syntetyczne', ikona: '⛽', sur: { paliwo: 4 } },
    kauczuk: { nazwa: 'Sztuczny kauczuk', ikona: '🛞', sur: { kauczuk: 1 } },
    metale: { nazwa: 'Odzysk metali', ikona: '♻️', sur: { zelazo: 3, boksyt: 2, rzadkie: 0.5, kobalt: 0.5 } }
  };
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); };
  const cena = (stan, n, k) => zaokr(k * Z.mnoznikCenBroni(stan, n) * doplata(stan.narody[n])), wl = (o, k) => Object.hasOwn(o, k || ''), brakKasy = c => `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).`;

  // ---- Przekupione rządy: { typ: 'rzad', co: 'kup' | 'zerwij' | 'baza', cel } ---------------------------------------------------------------
  const K = F.kupno;
  Z.kupioneRzady = (stan, n) => (stan.kup || []).filter(x => x.n === n && stan.narody[x.k].zyje).map(x => x.k);
  Z.cenaRzadu = (stan, n, k) => cena(stan, n, Z.malyKraj(stan, k) ? K.maly * (WP.dane(stan, k).sk || 1) : K.moc);
  Z.rataRzadu = (stan, n, k) => zaokr(Z.cenaRzadu(stan, n, k) * K.rata);
  Z.szansaKupnaRzadu = (stan, n, k) => Math.round(ogr(K.szansa + K.relacje * Z.relacja(stan, n, k) + (Z.malyKraj(stan, k) ? K.wplywy * Z.wplyw(stan, k, n) : -0.15) + 0.02 * stan.narody[k].d.korupcja - 0.02 * stan.narody[k].d.wywiadW, 0.1, 0.95) * 100) / 100;
  Z.ryzykoUjawnienia = (stan, n, k) => Math.round(Math.max(K.min, K.ujawnienie + (Z.malyKraj(stan, k) ? 0 : K.moc_ujawnienie) - K.policja * Z.tajnaPolicja(stan, n) + 0.01 * Math.max(0, stan.narody[k].d.wywiadW)) * 1000) / 1000;
  Z.bladKupnaRzadu = function (stan, n, k) {
    const N = stan.narody[n]; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (!zywy(stan, n, k)) return 'Wybierz państwo.'; const C = stan.narody[k];
    if (Z.kupiony(stan, n, k)) return 'Ten rząd już jest opłacany.'; if (czlowiek(C)) return 'Tym krajem rządzi gracz.'; if (Z.wWojnie(stan, n, k)) return 'Trwa wojna z tym krajem.'; if (Z.jestPatronem(stan, n, k)) return 'To twoje państwo satelickie.';
    if (Z.kupioneRzady(stan, n).length >= K.max) return `Najwyżej ${K.max} rządy naraz.`; const p = ((N.kupR || {})[k] || 0) - stan.runda; if (p > 0) return `Po skandalu: znów za ${p} t.`;
    return N.skarb < Z.cenaRzadu(stan, n, k) ? brakKasy(Z.cenaRzadu(stan, n, k)) : null;
  };
  Z.bladBazyRzadu = (stan, n, k) => (!Z.kupiony(stan, n, k) ? 'Najpierw kup ten rząd.' : (stan.bazyL || []).some(b => b.n === n && b.k === k) ? 'Masz już tam bazę.' : stan.narody[n].skarb < Z.kosztBazy(stan, n) ? brakKasy(Z.kosztBazy(stan, n)) : null);
  const zdejmij = (stan, x) => {   // koniec wypłat: znika też baza postawiona dzięki nim
    stan.kup = stan.kup.filter(y => y !== x); if (!stan.kup.length) delete stan.kup;
    const b = (stan.bazyL || []).find(q => q.n === x.n && q.k === x.k && q.z === 'kupiony'); if (b) { const K1 = stan.wp && stan.wp.k[x.k]; if (K1 && K1.baza && K1.baza.n === x.n) delete K1.baza; stan.bazyL = stan.bazyL.filter(q => q !== b); Z.odswiezBazy(stan); }
  };
  AKCJE.rzad = function (stan, n, a, N) {
    const k = a.cel;
    if (a.co === 'kup') {
      const b = Z.bladKupnaRzadu(stan, n, k); if (b) return zle(b); const c = Z.cenaRzadu(stan, n, k);
      if (los(stan) >= Z.szansaKupnaRzadu(stan, n, k)) { N.skarb = zaokr(N.skarb - c / 2); Z.zmienRelacje(stan, n, k, -K.porazka); (N.kupR = N.kupR || {})[k] = stan.runda + 3; return { ok: true, udana: false, tekst: `${naz(stan, k)}: rząd odmawia. Przepada ${Z.kasa(zaokr(c / 2))}, relacje −${K.porazka}.` }; }
      N.skarb = zaokr(N.skarb - c); const C = stan.narody[k]; C.skarb = zaokr(C.skarb + c * 0.3); (stan.kup = stan.kup || []).push({ n, k, od: stan.runda });
      stan.sankcje = (stan.sankcje || []).filter(x => !(x.od === k && x.cel === n)); if (stan.embarga) stan.embarga = stan.embarga.filter(e => !(e.kto === k && e.na === n));
      for (const q of ['koal', 'obr']) if (stan[q] && stan[q].l === n) stan[q].cz = stan[q].cz.filter(x => x !== k);
      return { ok: true, udana: true, tekst: `${C.nazwa}: rząd jest po twojej stronie. Co turę ${Z.kasa(Z.rataRzadu(stan, n, k))}.` };
    }
    const x = (stan.kup || []).find(y => y.n === n && y.k === k); if (!x) return zle('Nie opłacasz tego rządu.');
    if (a.co === 'zerwij') { zdejmij(stan, x); return { ok: true, tekst: `${naz(stan, k)}: koniec wypłat.` }; }
    if (a.co === 'baza') { const b = Z.bladBazyRzadu(stan, n, k); if (b) return zle(b); N.skarb = zaokr(N.skarb - Z.kosztBazy(stan, n)); Z.postawBaze(stan, n, k, 'kupiony'); W.synchronizuj(stan, n); return { ok: true, tekst: `${naz(stan, k)}: twoja baza stoi.` }; }
    return zle('Nieznane polecenie.');
  };
  function skandal(stan, x) {
    const S = K.skandal, N = stan.narody[x.n], C = stan.narody[x.k]; zdejmij(stan, x); (N.kupR = N.kupR || {})[x.k] = stan.runda + S.przerwa;
    Z.zmienRelacje(stan, x.n, x.k, -S.relacje); if (Z.malyKraj(stan, x.k)) WP.zmien(stan, x.k, x.n, -Math.min(S.wplywy, Z.wplyw(stan, x.k, x.n))); dodajUlamek(C, 'stabilnosc', -S.poparcie); dodajUlamek(N, 'stabilnosc', -S.poparcie / 2);
    Z.protestSwiata(stan, x.n, x.k, S.swiat); wpis(stan, `💼 ⚠ Skandal: rząd państwa ${C.nazwa} brał pieniądze od: ${N.nazwa}. Relacje −${S.relacje}.`, 'wazne', [x.n, x.k]);
    raport(N, `💼 ⚠ ${C.nazwa}: wyszło na jaw, że opłacasz ten rząd.`);
  }
  Z.haki.wojna.push((stan, a, b) => { for (const x of (stan.kup || []).slice()) if ((x.n === a && x.k === b) || (x.n === b && x.k === a)) zdejmij(stan, x); });
  Z.haki.upadek.push((stan, n) => { for (const x of (stan.kup || []).slice()) if (x.n === n || x.k === n) zdejmij(stan, x); if (stan.bloki) { stan.bloki = stan.bloki.filter(x => x !== n); if (!stan.bloki.length) delete stan.bloki; } });
  Z.haki.przewrot.push((stan, k) => { for (const x of (stan.kup || []).slice()) if (x.k === k) { zdejmij(stan, x); raport(stan.narody[x.n], `💼 ⚠ ${naz(stan, k)}: przewrót. Opłacany rząd stracił władzę.`); } });
  { // przemarsz: przez kraj z kupionym rządem dojdziesz do jego sąsiadów
    const zasieg = Z.zasieg; Z.zasieg = (stan, a, b) => { const z = zasieg(stan, a, b); return z === 'daleko' && stan.kup && stan.kup.some(x => (x.n === a && x.k !== b && Z.styk(stan, x.k, b)) || (x.n === b && x.k !== a && Z.styk(stan, x.k, a))) ? 'morze' : z; };
    // opłacany rząd nie wypowiada wojny ani nie nakłada sankcji na tego, kto płaci
    for (const co of ['wojna', 'sankcje', 'ultimatum']) { const stara = AKCJE[co]; if (stara) AKCJE[co] = (stan, n, a, N) => (stan.kup && a && stan.narody[a.cel] && Z.kupiony(stan, a.cel, n) && !czlowiek(stan.narody[n]) ? zle('Rząd jest opłacany przez to państwo.') : stara(stan, n, a, N)); }
  }

  // ---- Pośrednicy: { typ: 'posrednik', s, ile } albo { typ: 'posrednik', s, stale: ile na turę (0 = koniec) } -------------------------------------
  const P = F.posrednik, kupione = (stan, n, s) => { const x = stan.narody[n].pos; return x && x.r === stan.runda ? x.s[s] || 0 : 0; };
  Z.limitPosrednika = s => (Z.SUROWCE[s].spec ? P.spec : P.limit);
  Z.zostaloUPosrednika = (stan, n, s) => Math.max(0, Z.limitPosrednika(s) - kupione(stan, n, s));
  Z.kosztPosrednika = function (stan, n, s, ile) {
    const S = Z.SUROWCE[s]; let ma = kupione(stan, n, s), suma = 0, q = ile;
    while (q > 0) { const i = Math.floor(ma / P.partia), w = S.spec ? q : Math.min(q, (i + 1) * P.partia - ma); suma += w * (S.spec ? P.cenaSpec : P.cena[Math.min(P.cena.length - 1, i)]); q -= w; ma += w; }
    return zaokr(suma * S.cena * Z.cenaSwiata(stan, s) * (stan.narody[n].trud || 1));
  };
  Z.bladPosrednika = function (stan, n, s, ile) {
    if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (!wl(Z.SUROWCE, s) || !Z.jestSurowiec(stan, s)) return 'Nie ma takiego surowca.'; if (!(ile >= 1) || ile % 1) return 'Podaj ilość.';
    const z = Z.zostaloUPosrednika(stan, n, s); if (ile > z) return z ? `W tej turze najwyżej ${Z.ilosc(s, z)}.` : 'Limit w tej turze wyczerpany.'; if (stan.narody[n].sur[s] + ile > Z.pojemnosc(stan, n)) return 'Brak miejsca w magazynie.';
    const c = Z.kosztPosrednika(stan, n, s, ile); return stan.narody[n].skarb < c ? brakKasy(c) : null;
  };
  AKCJE.posrednik = function (stan, n, a, N) {
    if (a.stale !== undefined) {
      if (!Z.mocarstwo(stan, n) || !wl(Z.SUROWCE, a.s) || !Z.jestSurowiec(stan, a.s)) return zle('Nie ma takiego surowca.'); const q = Math.floor(+a.stale || 0); if (q < 0 || q > Z.limitPosrednika(a.s)) return zle('Zła ilość.');
      N.posS = N.posS || {}; if (q) N.posS[a.s] = q; else delete N.posS[a.s]; if (!Object.keys(N.posS).length) delete N.posS; return { ok: true, tekst: q ? `Pośrednicy: ${Z.SUROWCE[a.s].nazwa.toLowerCase()} ${Z.ilosc(a.s, q)} co turę.` : 'Stałe zamówienie odwołane.' };
    }
    const ile = +a.ile, b = Z.bladPosrednika(stan, n, a.s, ile); if (b) return zle(b); const c = Z.kosztPosrednika(stan, n, a.s, ile);
    N.skarb = zaokr(N.skarb - c); N.sur[a.s] = zaokr(N.sur[a.s] + ile, 1000); if (!N.pos || N.pos.r !== stan.runda) N.pos = { r: stan.runda, s: {} }; N.pos.s[a.s] = (N.pos.s[a.s] || 0) + ile;
    return { ok: true, tekst: `Pośrednicy: ${Z.SUROWCE[a.s].nazwa} ${Z.ilosc(a.s, ile)} za ${Z.kasa(c)}.` };
  };

  // ---- Fabryki zastępcze: { typ: 'zastepcza', f, co: 'buduj' | 'zamknij' } ----------------------------------------------------------------------
  const poz = (N, f) => (N.zsyn || {})[f] || 0;
  Z.poziomZastepczej = (stan, n, f) => poz(stan.narody[n], f);
  Z.kosztZastepczej = (stan, n, f) => cena(stan, n, F.zast.koszt * (poz(stan.narody[n], f) + 1));
  Z.dajeZastepcza = (stan, f, p = 1) => Object.fromEntries(Object.entries(Z.FABRYKI_ZASTEPCZE[f].sur).filter(([s]) => Z.jestSurowiec(stan, s)).map(([s, q]) => [s, Math.round(q * p * 10) / 10]));
  Z.utrzymanieZastepczej = (stan, n, f, p) => zaokr(Object.entries(Z.dajeZastepcza(stan, f, p === undefined ? poz(stan.narody[n], f) : p)).reduce((a, [s, q]) => a + q * Z.SUROWCE[s].cena * Z.cenaSwiata(stan, s), 0) * F.zast.utrzymanie);
  Z.utrzymanieZastepczych = (stan, n) => zaokr(Object.keys(stan.narody[n].zsyn || {}).reduce((a, f) => a + Z.utrzymanieZastepczej(stan, n, f), 0));
  Z.bladZastepczej = function (stan, n, f) {
    if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (!wl(Z.FABRYKI_ZASTEPCZE, f) || !Object.keys(Z.dajeZastepcza(stan, f)).length) return 'Nie ma takiej fabryki.'; const N = stan.narody[n];
    if (poz(N, f) >= F.zast.max) return 'Najwyższy poziom.'; if ((N.zsynR || {})[f] === stan.runda) return 'Jeden poziom na turę.'; const c = Z.kosztZastepczej(stan, n, f); return N.skarb < c ? brakKasy(c) : null;
  };
  AKCJE.zastepcza = function (stan, n, a, N) {
    if (a.co === 'zamknij') { if (!wl(Z.FABRYKI_ZASTEPCZE, a.f) || !poz(N, a.f)) return zle('Nie masz takiej fabryki.'); if (--N.zsyn[a.f] <= 0) delete N.zsyn[a.f]; if (!Object.keys(N.zsyn).length) delete N.zsyn; return { ok: true, tekst: `${Z.FABRYKI_ZASTEPCZE[a.f].nazwa}: poziom ${poz(N, a.f)}.` }; }
    const b = Z.bladZastepczej(stan, n, a.f); if (b) return zle(b); N.skarb = zaokr(N.skarb - Z.kosztZastepczej(stan, n, a.f)); (N.zsyn = N.zsyn || {})[a.f] = poz(N, a.f) + 1; (N.zsynR = N.zsynR || {})[a.f] = stan.runda;
    return { ok: true, tekst: `${Z.FABRYKI_ZASTEPCZE[a.f].nazwa}: poziom ${poz(N, a.f)}, utrzymanie ${Z.kasa(Z.utrzymanieZastepczej(stan, n, a.f))} na turę.` };
  };
  Z.haki.wydobycie.push((stan, n, w) => { const N = stan.narody[n]; if (N.zsyn && !N.zsynStop) for (const [f, p] of Object.entries(N.zsyn)) if (Z.FABRYKI_ZASTEPCZE[f]) for (const [s, q] of Object.entries(Z.dajeZastepcza(stan, f, p))) w[s] = zaokr((w[s] || 0) + q, 100); });

  // ---- Odwilż: { typ: 'odwilz', b: 0–3 } i blok: { typ: 'blokHandlowy', co: 'zaloz' | 'rozwiaz' } --------------------------------------------------------
  Z.odwilz = (stan, n) => stan.narody[n].odw || 0;
  Z.kosztOdwilzy = (stan, n, b) => cena(stan, n, F.odwilz.koszt[b === undefined ? Z.odwilz(stan, n) : b]);
  AKCJE.odwilz = function (stan, n, a, N) {
    const b = +a.b; if (!Z.mocarstwo(stan, n)) return zle('Tylko dla mocarstw.'); if (![0, 1, 2, 3].includes(b)) return zle('Wybierz budżet od 0 do 3.'); if (b === Z.odwilz(stan, n)) return zle('Ten budżet już obowiązuje.');
    if (b) N.odw = b; else delete N.odw; return { ok: true, tekst: b ? `Odwilż: ${Z.kasa(Z.kosztOdwilzy(stan, n))} na turę, relacje ze skłóconymi państwami +${b} na turę.` : 'Koniec wydatków na odwilż.' };
  };
  Z.maBlok = (stan, n) => (stan.bloki || []).includes(n);
  Z.premiaBloku = (stan, n) => { const ile = Z.maBlok(stan, n) ? Z.czlonkowieBloku(stan, n).length : 0; return { ile, sankcje: Math.min(F.blok.sankcjeMax, F.blok.sankcje * ile), podatki: Math.min(F.blok.podatkiMax, F.blok.podatki * ile) }; };
  Z.kosztBloku = (stan, n) => cena(stan, n, F.blok.koszt);
  Z.bladBloku = (stan, n) => (!Z.mocarstwo(stan, n) ? 'Tylko dla mocarstw.' : Z.maBlok(stan, n) ? 'Masz już swój blok.' : Z.patron(stan, n) ? 'Jesteś państwem zależnym.' : !Z.czlonkowieBloku(stan, n).length ? 'Potrzebny satelita, sojusznik albo kupiony rząd.' : stan.narody[n].skarb < Z.kosztBloku(stan, n) ? brakKasy(Z.kosztBloku(stan, n)) : null);
  AKCJE.blokHandlowy = function (stan, n, a, N) {
    if (a.co === 'rozwiaz') { if (!Z.maBlok(stan, n)) return zle('Nie masz bloku.'); stan.bloki = stan.bloki.filter(x => x !== n); if (!stan.bloki.length) delete stan.bloki; return { ok: true, tekst: 'Blok rozwiązany.' }; }
    if (a.co !== 'zaloz') return zle('Nieznane polecenie.'); const b = Z.bladBloku(stan, n); if (b) return zle(b); N.skarb = zaokr(N.skarb - Z.kosztBloku(stan, n)); (stan.bloki = stan.bloki || []).push(n);
    wpis(stan, `🧱 ${N.nazwa} tworzy własny blok gospodarczy (${Z.czlonkowieBloku(stan, n).map(x => naz(stan, x)).slice(0, 6).join(', ')}).`, 'wazne', [n].concat(Z.czlonkowieBloku(stan, n))); return { ok: true, tekst: 'Blok działa. Jego państwa handlują ze sobą mimo sankcji.' };
  };
  Z.haki.cenaKontraktu.push((stan, n, od, s, czarny) => (!czarny && stan.bloki && Z.wBloku(stan, n, od) ? { m: 1 - F.blok.taniej, opis: `wspólny blok −${Math.round(F.blok.taniej * 100)}%` } : null));
  Z.haki.mnoznikPodatkow.push((stan, n) => (stan.bloki && Z.maBlok(stan, n) ? Z.premiaBloku(stan, n).podatki : 0));
  { const kara = Z.karaSankcji; Z.karaSankcji = (stan, n) => { const k = kara(stan, n); return stan.bloki && k ? k * (1 - Z.premiaBloku(stan, n).sankcje) : k; }; }

  // ---- Tury ----------------------------------------------------------------------------------------------------------------------------------
  Z.haki.tura.push((stan, n, N) => {
    for (const x of (stan.kup || []).filter(q => q.n === n)) {
      const r = Z.rataRzadu(stan, n, x.k); if (N.skarb < r) { zdejmij(stan, x); raport(N, `💼 ⚠ ${naz(stan, x.k)}: zabrakło pieniędzy na wypłatę dla rządu.`); continue; }
      N.skarb = zaokr(N.skarb - r); if (x.od < stan.runda && los(stan) < Z.ryzykoUjawnienia(stan, n, x.k)) skandal(stan, x);
    }
    if (N.zsyn) { const c = Z.utrzymanieZastepczych(stan, n); if (N.skarb >= c) { N.skarb = zaokr(N.skarb - c); delete N.zsynStop; } else { if (!N.zsynStop) raport(N, '🏭 ⚠ Fabryki zastępcze stoją: brakuje pieniędzy na utrzymanie.'); N.zsynStop = 1; } } else delete N.zsynStop;
    if (N.odw) { const c = Z.kosztOdwilzy(stan, n); if (N.skarb >= c) { N.skarb = zaokr(N.skarb - c); for (const x of Object.keys(stan.narody)) if (x !== n && stan.narody[x].zyje && !Z.wWojnie(stan, n, x) && !Z.wSojuszu(stan, n, x) && Z.relacja(stan, n, x) < F.odwilz.prog) Z.zmienRelacje(stan, n, x, N.odw); if (Z.dodajGniew && Z.gniewPodboju(stan, n)) Z.dodajGniew(stan, n, -N.odw); } else { delete N.odw; raport(N, '🕊️ ⚠ Zabrakło pieniędzy na odwilż.'); } }
    if (N.posS) for (const [s, q] of Object.entries(N.posS)) { let ile = Math.min(q, Math.floor(Z.pojemnosc(stan, n) - N.sur[s])); while (ile > 0 && Z.bladPosrednika(stan, n, s, ile)) ile--; if (ile > 0) raport(N, AKCJE.posrednik(stan, n, { s, ile }, N).tekst); else if (N.skarb < Z.kosztPosrednika(stan, n, s, 1)) raport(N, `📦 ⚠ Pośrednicy: brak pieniędzy na: ${Z.SUROWCE[s].nazwa.toLowerCase()}.`); }
  });
  Z.haki.runda.push(stan => { for (const x of (stan.kup || []).slice()) if (!stan.narody[x.k].zyje || !stan.narody[x.n].zyje || Z.wWojnie(stan, x.n, x.k) || Z.jestPatronem(stan, x.n, x.k)) zdejmij(stan, x); });

  // ---- Komputer --------------------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push(AI => {
    AI.niezaleznosc = function (stan, n, N) {
      if (!Z.mocarstwo(stan, n) || stan.runda < 6) return;
      const p = Z.podatki(stan, n), doch = p.netto, zapas = AI.skarbiec ? AI.skarbiec(stan, n) : 60, nad = () => N.skarb - zapas, zrob = a => Z.akcja(stan, n, a).ok, br = N.brakRozwoju && stan.runda - N.brakRozwoju.r <= 2 ? N.brakRozwoju.sur : {};
      const wrogowie = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && Z.mocarstwo(stan, x) && Z.relacja(stan, n, x) < -20).length, kara = Z.sankcjeNa(stan, n).length;
      // surowce, bez których stoi rozwój, a kontraktów nie ma: pośrednicy, tylko z dużej nadwyżki
      if (nad() > zapas * 1.5) for (const [s, q] of Object.entries(br).sort((a, b) => b[1] - a[1]).slice(0, 2)) { let ile = Math.min(10, Math.ceil(q), Z.zostaloUPosrednika(stan, n, s)); while (ile > 0 && Z.kosztPosrednika(stan, n, s, ile) > nad() * 0.15) ile--; if (ile > 0 && !Z.bladPosrednika(stan, n, s, ile)) zrob({ typ: 'posrednik', s, ile }); }
      if (nad() > zapas * 2 && (br.zelazo || br.boksyt || kara) && !Z.bladZastepczej(stan, n, 'metale') && Z.poziomZastepczej(stan, n, 'metale') < 3 && Z.utrzymanieZastepczej(stan, n, 'metale', 1) < doch * 0.05 && los(stan) < 0.3) zrob({ typ: 'zastepcza', f: 'metale' });
      if (N.zsyn && N.skarb < zapas * 0.3) for (const f of Object.keys(N.zsyn)) zrob({ typ: 'zastepcza', f, co: 'zamknij' });
      // odwilż: skłócony z wieloma mocarstwami, a nie prowadzi podboju
      const b = nad() > zapas && wrogowie >= 4 && !Z.wrogowie(stan, n).length ? (wrogowie >= 7 ? 2 : 1) : 0; if (b !== Z.odwilz(stan, n) && (b || nad() < 0 || wrogowie < 2)) { if (!b || Z.kosztOdwilzy(stan, n, b) < doch * 0.06) zrob({ typ: 'odwilz', b }); }
      if (!Z.maBlok(stan, n) && (kara >= 1 || wrogowie >= 5) && Z.czlonkowieBloku(stan, n).length >= 2 && !Z.bladBloku(stan, n) && nad() > Z.kosztBloku(stan, n) * 2) zrob({ typ: 'blokHandlowy', co: 'zaloz' });
      // kupiony rząd: kraj ze złożem, którego surowca brakuje, albo sojusznik najgorszego rywala
      if (nad() > zapas && Z.kupioneRzady(stan, n).length < 2 && los(stan) < 0.05 + (kara ? 0.05 : 0)) {
        const zuz = Z.zuzycie(stan, n).razem, kand = Object.keys(stan.narody).filter(k => Z.malyKraj(stan, k) && stan.narody[k].zyje && Z.relacja(stan, n, k) < 20 && !Z.patron(stan, k) && !Z.bladKupnaRzadu(stan, n, k) && Z.cenaRzadu(stan, n, k) < nad() * 0.3);
        const w = k => Object.entries(Z.zlozaNarodu(stan, k)).reduce((a, [s, q]) => a + (br[s] ? 3 : zuz[s] ? 1 : 0.2) * q * Z.SUROWCE[s].cena, 0), c = kand.map(k => [k, w(k)]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1])[0];
        if (c) zrob({ typ: 'rzad', co: 'kup', cel: c[0] });
      }
      for (const k of Z.kupioneRzady(stan, n)) if (N.skarb < zapas * 0.2) zrob({ typ: 'rzad', co: 'zerwij', cel: k });
    };
  });
  if (typeof module !== 'undefined') module.exports = Z.kupiony;
})(typeof window !== 'undefined' ? window : globalThis);
