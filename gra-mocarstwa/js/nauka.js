// ============================================================================
//  MOCARSTWA – nauka: drzewko technologii (osobne dla 1936 i 2026), licencje, satelity szpiegowskie, klimat
//  Okno: js/okno-nauki.js. Objaśnienia: js/opisy.js.
//  Stan państwa: N.bad = { co: badana technologia | null, p: zebrane punkty, zn: [znane technologie] }, N.oczy = [{ id, cel, do }]
//  stan.kl = { t: ocieplenie w °C, e0: emisja świata na starcie, h: [ostatnie tury], por: [kto jest w porozumieniu], fun: { państwo: tura wpłaty } }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, wpis, doplata, perk } = W;
  const F = Z.ZASADY.badania = {
    // punkty na turę = podstawa + za każde 10 tys. naukowców (× premia do nauki); koszt technologii na kolejnych szczeblach gałęzi
    podstawa: 4, za10: 1, koszt: [40, 56, 76, 100, 130, 165], zapas: 40,
    // technologia, którą zna już kilka mocarstw, jest tańsza: za każde mocarstwo „znana”, najwyżej „znanaMax”
    znana: 0.04, znanaMax: 0.4, kradziez: 12,
    licencja: { cena: 0.45, relacje: 20, zysk: 4 }
  };
  // skutki z drzewka, których nie było w polityce kraju
  Object.assign(Z.SKUTKI, { sila_wojsko: ['siła wojsk lądowych', '%', 1], sila_lotnictwo: ['siła lotnictwa', '%', 1], sila_flota: ['siła floty', '%', 1], prad: ['produkcja prądu', '%', 1], zloza: ['wydobycie kopalń', '%', 1],
    zwiad: ['szansa zwiadów i operacji tajnych', 'pkt', 1], zaop: ['zaopatrzenie frontu', 'pkt', 1], emisja: ['emisja', '%', -1] });
  const G = (nazwa, ikona, l) => ({ nazwa, ikona, l: l.map(([id, n, mod, x]) => Object.assign({ id, nazwa: n, mod }, x)) });
  // drzewko: epoka → gałęzie po 6 technologii (kolejna wymaga poprzedniej)
  Z.DRZEWKO = {
    1936: {
      wojsko: G('Wojsko', '⚔️', [['radio', 'Radio w czołgach', { sila_wojsko: 0.05 }], ['silniki', 'Mocniejsze silniki lotnicze', { sila_lotnictwo: 0.1 }], ['blitz', 'Współpraca czołgów i samolotów', { sila_wojsko: 0.05, sila_lotnictwo: 0.05 }], ['lotniskowce', 'Lotniskowce uderzeniowe', { sila_flota: 0.15 }], ['radar', 'Radar', { sila_lotnictwo: 0.06, zwiad: 0.04 }], ['odrzut', 'Silnik odrzutowy', { sila: 0.05, sila_lotnictwo: 0.08 }]]),
      gospodarka: G('Gospodarka', '🏭', [['tasma', 'Produkcja taśmowa', { budowa: 0.05, pkb: 0.02 }], ['nawozy', 'Nawozy sztuczne', { farmy: 0.2 }], ['syntetyki', 'Paliwa syntetyczne', { zuzycie: -0.12 }], ['siec', 'Krajowa sieć energetyczna', { prad: 0.15 }], ['wiertnie', 'Nowoczesne górnictwo', { zloza: 0.12 }], ['obrabiarki', 'Automatyczne obrabiarki', { fabryki: 0.15, pkb: 0.03 }]]),
      spoleczenstwo: G('Społeczeństwo', '👥', [['odbiorniki', 'Radio w każdym domu', { poparcie: 0.4 }], ['szczepienia', 'Masowe szczepienia', { ludnosc: 0.15 }], ['ubezpieczenia', 'Ubezpieczenia społeczne', { poparcie: 0.5 }], ['uniwersytety', 'Uniwersytety ludowe', { nauka: 0.2 }], ['antybiotyki', 'Antybiotyki', { ludnosc: 0.2, doswiadczenie: 0.15 }], ['telewizja', 'Telewizja', { poparcie: 0.4, wplywy: 0.08 }]]),
      wywiad: G('Wywiad', '🕵️', [['fotografia', 'Fotografia lotnicza', { zwiad: 0.05 }], ['szyfry', 'Maszyny szyfrujące', { duchy: 0.1 }], ['nasluch', 'Stacje nasłuchu', { zwiad: 0.02 }, { oczy: true }], ['kontrwywiad', 'Szkoła kontrwywiadu', { straz: 0.05 }, { zaklocanie: true }], ['propaganda', 'Radio na cały świat', { wplywy: 0.08 }], ['lamanie', 'Łamanie szyfrów', { zwiad: 0.05, zaop: 0.05 }, { oczyMax: 1 }]])
    },
    2026: {
      wojsko: G('Wojsko', '⚔️', [['drony', 'Drony bojowe', { sila_wojsko: 0.05 }], ['bezzalogowce', 'Bezzałogowe myśliwce', { sila_lotnictwo: 0.1 }], ['antydron', 'Obrona przed dronami', { sila_wojsko: 0.06 }], ['okrety', 'Bezzałogowe okręty', { sila_flota: 0.15 }], ['lasery', 'Broń laserowa', { sila: 0.03, sila_lotnictwo: 0.05 }], ['roje', 'Roje autonomiczne', { sila: 0.06 }]]),
      gospodarka: G('Gospodarka', '🏭', [['roboty', 'Roboty w fabrykach', { budowa: 0.05, pkb: 0.02 }], ['rolnictwo', 'Rolnictwo precyzyjne', { farmy: 0.2 }], ['baterie', 'Nowe baterie', { oze: 0.25, zuzycie: -0.05, emisja: -0.05 }], ['reaktory', 'Małe reaktory', { prad: 0.15, emisja: -0.08 }], ['odwierty', 'Głębokie odwierty', { zloza: 0.12 }], ['synteza', 'Synteza jądrowa', { prad: 0.2, pkb: 0.03, emisja: -0.15 }]]),
      spoleczenstwo: G('Społeczeństwo', '👥', [['cyfrowa', 'Cyfrowe urzędy', { korupcja: -0.03, koszty: -0.01 }], ['telemedycyna', 'Leczenie na odległość', { ludnosc: 0.15, poparcie: 0.2 }], ['kursy', 'Nauka przez internet', { nauka: 0.2 }], ['transport', 'Czysty transport', { zuzycie: -0.08, emisja: -0.12 }], ['geny', 'Terapie genowe', { ludnosc: 0.2, poparcie: 0.4 }], ['ai', 'Sztuczna inteligencja', { podatki: 0.04, nauka: 0.1 }]]),
      wywiad: G('Wywiad', '🕵️', [['dane', 'Analiza danych', { zwiad: 0.05 }], ['kwanty', 'Szyfry kwantowe', { duchy: 0.1 }], ['satelity', 'Satelity szpiegowskie', { zwiad: 0.02 }, { oczy: true }], ['cyberobrona', 'Obrona w sieci', { straz: 0.05 }, { zaklocanie: true }], ['media', 'Media na cały świat', { wplywy: 0.08 }], ['lacznosc', 'Satelity łączności', { zwiad: 0.05, zaop: 0.05 }, { oczyMax: 1 }]])
    }
  };
  Z.epoka = stan => (!stan ? '2026' : Z.scen(stan).epoka || (Z.scen(stan).start && Z.scen(stan).start.rok >= 1955 || +stan.scenariusz >= 1955 ? '2026' : '1936'));
  Z.drzewko = stan => Z.DRZEWKO[Z.epoka(stan)];
  const spis = {};   // id → { T, gal, i } dla każdej epoki
  for (const [e, D] of Object.entries(Z.DRZEWKO)) { spis[e] = {}; for (const [gal, X] of Object.entries(D)) X.l.forEach((T, i) => { spis[e][T.id] = { T, gal, i }; }); }
  Z.technologia = (stan, id) => spis[Z.epoka(stan)][id] || null;
  const czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); }, naz = (stan, n) => stan.narody[n].nazwa, zle = blad => ({ ok: false, blad });
  const tur = t => `${t} ${t === 1 ? 'turę' : t % 10 >= 2 && t % 10 <= 4 && (t < 10 || t > 20) ? 'tury' : 'tur'}`;

  // ---- Badania -----------------------------------------------------------------------------------------------------------------
  Z.badania = (stan, n) => stan.narody[n].bad || null;
  Z.znaTech = (stan, n, id) => { const B = stan.narody[n].bad; return !!B && B.zn.includes(id); };
  const cecha = (stan, n, k) => { const B = stan.narody[n].bad; return !!B && B.zn.some(id => { const x = Z.technologia(stan, id); return x && x.T[k]; }); };
  Z.punktyNauki = function (stan, n) {
    const N = stan.narody[n], tys = Z.wartoscDzialu('technologia', N.d.technologia + ((N.ul || {}).technologia || 0));
    return Math.round((F.podstawa + F.za10 * Math.max(0, tys) / 10) * (1 + ogr(perk(N, 'nauka'), -0.3, 0.6)) * 10) / 10;
  };
  Z.ktoZna = (stan, id) => Z.scen(stan).grywalne.filter(n => stan.narody[n].zyje && Z.znaTech(stan, n, id));
  Z.kosztTech = function (stan, n, id) {
    const x = Z.technologia(stan, id), zna = Z.ktoZna(stan, id).filter(k => k !== n).length;
    return Math.round(F.koszt[x.i] * (1 - Math.min(F.znanaMax, F.znana * zna)));
  };
  // null = można badać
  Z.bladTech = function (stan, n, id) {
    const x = Z.technologia(stan, id); if (!x) return 'Nie ma takiej technologii.';
    if (Z.znaTech(stan, n, id)) return 'Już ją znasz.';
    return x.i && !Z.znaTech(stan, n, Z.drzewko(stan)[x.gal].l[x.i - 1].id) ? `Najpierw: ${Z.drzewko(stan)[x.gal].l[x.i - 1].nazwa.toLowerCase()}.` : null;
  };
  Z.turyBadan = (stan, n, id) => { const B = Z.badania(stan, n); return Math.max(1, Math.ceil((Z.kosztTech(stan, n, id) - B.p) / Math.max(0.1, Z.punktyNauki(stan, n)))); };
  function poznaj(stan, n, id, skad) {
    const N = stan.narody[n], B = N.bad, x = Z.technologia(stan, id); if (B.zn.includes(id)) return;
    B.zn.push(id); if (B.co === id) B.co = null; Z.przeliczKraj(stan, n); W.synchronizuj(stan, n);
    raport(N, `🔬 ${skad || 'Nowa technologia'}: ${x.T.nazwa} (${Z.opisTech(x.T)}).`);
    if (x.i === 5) wpis(stan, `🔬 ${N.nazwa}: ${x.T.nazwa}.`, 'wazne', [n]);
  }
  Z.poznajTech = poznaj;
  Z.opisTech = T => Z.opisSkutkow(T.mod).map(x => x.t).concat(T.oczy ? ['nowe zdjęcia z obcych krajów'] : [], T.zaklocanie ? ['zakłócanie obcego zwiadu'] : [], T.oczyMax ? ['jeden zwiad więcej'] : []).join(', ');
  function badaj(stan, n) {
    const N = stan.narody[n], B = N.bad; if (!B) return;
    B.p = Math.round((B.p + Z.punktyNauki(stan, n)) * 10) / 10;
    if (B.co) { const k = Z.kosztTech(stan, n, B.co); if (B.p >= k) { B.p = Math.round((B.p - k) * 10) / 10; poznaj(stan, n, B.co); } }
    if (!B.co) B.p = Math.min(B.p, F.zapas);
  }
  AKCJE.badania = function (stan, n, a) {
    const B = stan.narody[n].bad; if (!B) return zle('Technologie badają tylko mocarstwa.');
    if (a.co === 'licencja') return W.propozycja(stan, n, a.cel, { typ: 'licencja', tech: String(a.id) });
    if (a.co !== 'wybierz') return zle('Nieznane polecenie.');
    const b = Z.bladTech(stan, n, a.id); if (b) return zle(b);
    B.co = a.id; const x = Z.technologia(stan, a.id);
    if (B.p >= Z.kosztTech(stan, n, a.id)) return { ok: true, tekst: `Badania: ${x.T.nazwa}. Gotowe na początku następnej tury.` };
    return { ok: true, tekst: `Badania: ${x.T.nazwa} (około ${tur(Z.turyBadan(stan, n, a.id))}).` };
  };
  // kradzież technologii daje też punkty badań (js/logika.js)
  Z.kradziezBadan = (stan, n, cel) => { const N = stan.narody[n], C = stan.narody[cel]; if (!N.bad || !C.bad || !C.bad.zn.some(id => !N.bad.zn.includes(id))) return ''; N.bad.p += F.kradziez; return `; +${F.kradziez} punktów badań`; };
  // licencja: technologia za pieniądze od państwa, które ją zna
  Z.cenaLicencji = (stan, n, id) => zaokr(F.koszt[Z.technologia(stan, id).i] * F.licencja.cena * doplata(stan.narody[n]));
  W.NAZWY_PROP.licencja = 'licencji na technologię';
  Z.haki.propozycja.licencja = {
    blad: (stan, n, cel, d) => { const N = stan.narody[n], b = !N.bad || !stan.narody[cel].bad ? 'Licencje sprzedają tylko mocarstwa.' : Z.bladTech(stan, n, d.tech); return b || (!Z.znaTech(stan, cel, d.tech) ? 'To państwo jej nie zna.' : N.skarb < Z.cenaLicencji(stan, n, d.tech) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.cenaLicencji(stan, n, d.tech))}).` : null); },
    przyjmij: (stan, p) => { if (Z.bladTech(stan, p.od, p.tech)) return; const c = Z.cenaLicencji(stan, p.od, p.tech), O = stan.narody[p.od], D = stan.narody[p.do]; O.skarb = zaokr(O.skarb - c); D.skarb = zaokr(D.skarb + c); poznaj(stan, p.od, p.tech, `Licencja (${D.nazwa})`); Z.zmienRelacje(stan, p.od, p.do, F.licencja.zysk); },
    ocen: (stan, p) => (Z.jestPatronem(stan, p.od, p.do) || Z.chec(stan, p.do, p.od, 'licencja') >= F.licencja.relacje ? true : { zgoda: false, powod: `za słabe relacje (potrzeba ${F.licencja.relacje - Z.sympatia(stan, p.do, p.od, 'licencja')})` }),
    opis: (stan, p) => `chce kupić <b>licencję: ${Z.technologia(stan, p.tech) ? Z.technologia(stan, p.tech).T.nazwa : '?'}</b> za ${Z.kasa(Z.cenaLicencji(stan, p.od, p.tech))}`
  };
  // skutki technologii i porozumienia w kraju
  Z.haki.kraj.push((stan, n, dodaj) => {
    const B = stan.narody[n].bad; if (B && B.zn.length) { const m = {}; for (const id of B.zn) { const x = Z.technologia(stan, id); if (x) for (const [k, v] of Object.entries(x.T.mod)) m[k] = Math.round(((m[k] || 0) + v) * 1000) / 1000; } dodaj('technologie', {}, m); }
    if (stan.kl && stan.kl.por.includes(n)) dodaj('porozumienie klimatyczne', {}, KL.czlonek);
  });

  // ---- Oczy: satelity szpiegowskie (2026) i stacje nasłuchu (1936) – stały wgląd w jedno państwo ----------------------------------
  Z.OCZY = {
    1936: { nazwa: 'Stacja nasłuchu', nazwyD: 'stacji nasłuchu', ikona: '📡', koszt: 24, sur: { rzadkie: 1 }, tury: 10 },
    2026: { nazwa: 'Satelita szpiegowski', nazwyD: 'satelitów szpiegowskich', ikona: '🛰️', koszt: 45, sur: { rzadkie: 1, paliwo: 2 }, tury: 14 }
  };
  const O = Z.ZASADY.oczy = { max: 2, sila: 0.05, zaklocKoszt: 14, zaklocRelacje: 10 };
  Z.oczyTyp = stan => Z.OCZY[Z.epoka(stan)];
  Z.oczyMax = (stan, n) => (cecha(stan, n, 'oczy') ? O.max + (cecha(stan, n, 'oczyMax') ? 1 : 0) : 0);
  Z.oczy = (stan, n) => (stan.narody[n].oczy || []).filter(x => x.do >= stan.runda && stan.narody[x.cel].zyje);
  Z.kosztOczu = (stan, n) => ({ pieniadze: zaokr(Z.oczyTyp(stan).koszt * doplata(stan.narody[n])), sur: Z.oczyTyp(stan).sur });
  Z.obceOczy = (stan, n) => Z.scen(stan).grywalne.filter(x => x !== n && stan.narody[x].zyje && Z.oczy(stan, x).some(o => o.cel === n));
  Z.mozeZaklocac = (stan, n) => cecha(stan, n, 'zaklocanie');
  const patrz = (stan, n, cel) => { const N = stan.narody[n]; N.wglad = N.wglad || {}; N.wglad[cel] = Math.max(N.wglad[cel] || 0, stan.runda); };
  Z.bladOczu = function (stan, n, cel) {
    const N = stan.narody[n], T = Z.oczyTyp(stan), k = Z.kosztOczu(stan, n);
    if (!cecha(stan, n, 'oczy')) return `Potrzebna technologia: ${Object.values(Z.drzewko(stan)).flatMap(x => x.l).find(x => x.oczy).nazwa.toLowerCase()}.`;
    if (!cel || cel === n || !stan.narody[cel] || !stan.narody[cel].zyje) return 'Wybierz państwo.';
    if (Z.oczy(stan, n).some(x => x.cel === cel)) return 'Już je obserwujesz.';
    if (Z.oczy(stan, n).length >= Z.oczyMax(stan, n)) return `Najwyżej ${Z.oczyMax(stan, n)} naraz.`;
    if (N.skarb < k.pieniadze) return `Za mało pieniędzy (potrzeba ${Z.kasa(k.pieniadze)}).`;
    const b = Object.entries(T.sur).find(([s, q]) => N.sur[s] < q); return b ? `Brakuje: ${Z.SUROWCE[b[0]].nazwa.toLowerCase()}.` : null;
  };
  AKCJE.oczy = function (stan, n, a, N) {
    const T = Z.oczyTyp(stan);
    if (a.co === 'wyslij') {
      const b = Z.bladOczu(stan, n, a.cel); if (b) return zle(b); const k = Z.kosztOczu(stan, n);
      N.skarb = zaokr(N.skarb - k.pieniadze); for (const [s, q] of Object.entries(k.sur)) N.sur[s] -= q;
      N.oczy = Z.oczy(stan, n).concat({ id: stan.nastepneId++, cel: a.cel, do: stan.runda + T.tury - 1 }); patrz(stan, n, a.cel);
      return { ok: true, tekst: `${T.ikona} ${T.nazwa}: pełne dane o państwie ${naz(stan, a.cel)} przez ${tur(T.tury)}.` };
    }
    if (a.co === 'cel') {
      const x = Z.oczy(stan, n).find(o => o.id === +a.id); if (!x) return zle('Nie masz takiego zwiadu.');
      if (x.zm === stan.runda) return zle('Cel zmieniony już w tej turze.'); if (!a.cel || a.cel === n || !stan.narody[a.cel] || !stan.narody[a.cel].zyje || Z.oczy(stan, n).some(o => o.cel === a.cel)) return zle('Wybierz inne państwo.');
      x.cel = a.cel; x.zm = stan.runda; patrz(stan, n, a.cel); return { ok: true, tekst: `${T.ikona} Nowy cel: ${naz(stan, a.cel)}.` };
    }
    if (a.co === 'zakloc') {
      if (!Z.mozeZaklocac(stan, n)) return zle('Nie znasz tej technologii.'); const C = stan.narody[a.cel], c = zaokr(O.zaklocKoszt * doplata(N)), o = C && Z.oczy(stan, a.cel).find(x => x.cel === n);
      if (!o) return zle('To państwo cię nie obserwuje.'); if (N.skarb < c) return zle(`Za mało pieniędzy (potrzeba ${Z.kasa(c)}).`);
      N.skarb = zaokr(N.skarb - c); C.oczy = C.oczy.filter(x => x !== o); if (C.wglad) delete C.wglad[n]; Z.zmienRelacje(stan, n, a.cel, -O.zaklocRelacje); raport(C, `${T.ikona} ${N.nazwa} niszczy twój zwiad.`);
      return { ok: true, tekst: `${naz(stan, a.cel)}: obcy zwiad zniszczony. Relacje −${O.zaklocRelacje}.` };
    }
    return zle('Nieznane polecenie.');
  };
  // na wojnie widać ruchy wroga: premia do siły na tym froncie (js/wojna.js)
  Z.premiaOczu = (stan, n, x) => (stan.narody[n].oczy && Z.oczy(stan, n).some(o => o.cel === x) ? O.sila : 0);

  // ---- Klimat (scenariusze od 1960 roku) -----------------------------------------------------------------------------------------
  const KL = Z.ZASADY.klimat = {
    start: 1.4, prog: 1.5, naTure: 0.012, plony: 0.16, katastrofy: 0.6, plonyMax: 0.35,
    emisja: { elektrownia: 3, huta: 2, rafineria: 2, firma: 0.25, automat: 0.5, zaklPancerne: 0.6, zaklArtylerii: 0.6, zaklRakietowe: 0.6, zaklSmiglowcow: 0.6, zaklPojazdow: 0.6, zaklLotnicze: 0.6, stoczniaWoj: 0.6, kopalnia: 0.3, szyb: 0.3, farma: 0.3, recykling: -1 },
    baza: 6, miasto: 0.04, paliwa: 0.4, male: 0.35,
    // członkostwo w porozumieniu: skutki w kraju, relacje między członkami i niechęć do największych trucicieli spoza niego
    czlonek: { emisja: -0.3, pkb: -0.015, poparcie: 0.2 }, relacje: 3, wyjscie: 8, truciciel: 2, truciciele: 3, coIle: 4,
    fundusz: { koszt: 30, wplywy: 2.5, kraje: 5, przerwa: 6 }
  };
  Z.klimatDziala = stan => !!stan && !!stan.kl;
  Z.emisjaKraju = function (stan, n) {
    const N = stan.narody[n]; let e = KL.baza, lud = 0;
    for (const [typ, q] of Object.entries(KL.emisja)) if (N.bud[typ]) e += q * Z.mocBudynkow(stan, n, typ);
    for (const m of Z.miasta(stan, n)) lud += m.lud || 0;
    const c = Z.zuzycie(stan, n).cyw; e += lud / 1000 * KL.miasto + KL.paliwa * ((c.wegiel || 0) + (c.ropa || 0) + (c.gaz || 0));
    return Math.max(0, Math.round(e * Math.max(0.2, 1 + perk(N, 'emisja')) * 10) / 10);
  };
  Z.emisjaSwiata = stan => Z.scen(stan).grywalne.reduce((a, n) => a + (stan.narody[n].zyje ? Z.emisjaKraju(stan, n) : 0), 0) + KL.male * Z.maleKraje(stan).length;
  Z.wplywKlimatu = stan => { const x = stan.kl ? Math.max(0, stan.kl.t - KL.prog) : 0; return { plony: 1 - Math.min(KL.plonyMax, KL.plony * x), katastrofy: 1 + KL.katastrofy * x }; };
  Z.truciciele = stan => Z.scen(stan).grywalne.filter(n => stan.narody[n].zyje).map(n => ({ n, e: Z.emisjaKraju(stan, n) })).sort((a, b) => b.e - a.e || (a.n < b.n ? -1 : 1));
  function klimatRunda(stan) {
    const K = stan.kl; if (!K) return;
    K.por = K.por.filter(n => stan.narody[n].zyje); const e = Z.emisjaSwiata(stan); if (!K.e0) K.e0 = e;
    const przed = K.t; K.t = Math.round((K.t + KL.naTure * e / K.e0) * 10000) / 10000; K.e = Math.round(e); K.h = (K.h || []).concat(Math.round(K.t * 100) / 100).slice(-16);
    if (Math.floor(K.t * 2) > Math.floor(przed * 2)) wpis(stan, `🌡️ Klimat: świat jest już cieplejszy o ${Z.liczba(Math.floor(K.t * 2) / 2, 1)} °C. Więcej katastrof, słabsze plony.`, 'wazne', Z.scen(stan).grywalne.slice());
    if (K.por.length >= 3 && stan.runda % KL.coIle === 0) for (const { n } of Z.truciciele(stan).slice(0, KL.truciciele)) if (!K.por.includes(n)) for (const x of K.por) Z.zmienRelacje(stan, n, x, -KL.truciciel);
  }
  AKCJE.klimat = function (stan, n, a, N) {
    const K = stan.kl; if (!K) return zle('W tych czasach nikt jeszcze nie mówi o klimacie.');
    if (!Z.mocarstwo(stan, n)) return zle('To decyzja mocarstw.');
    if (a.co === 'wejdz') { if (K.por.includes(n)) return zle('Jesteś już w porozumieniu.'); if ((K.wyj || {})[n] > stan.runda) return zle(`Możesz wrócić za ${tur(K.wyj[n] - stan.runda)}.`); for (const x of K.por) Z.zmienRelacje(stan, n, x, KL.relacje); K.por.push(n); Z.przeliczKraj(stan, n); W.synchronizuj(stan, n); wpis(stan, `🌍 Porozumienie klimatyczne: dołącza ${N.nazwa}.`, 'dyplomacja', [n]); return { ok: true, tekst: 'Jesteś w porozumieniu klimatycznym.' }; }
    if (a.co === 'wyjdz') { if (!K.por.includes(n)) return zle('Nie jesteś w porozumieniu.'); K.por = K.por.filter(x => x !== n); K.wyj = K.wyj || {}; K.wyj[n] = stan.runda + 8; for (const x of K.por) Z.zmienRelacje(stan, n, x, -KL.wyjscie); Z.przeliczKraj(stan, n); W.synchronizuj(stan, n); wpis(stan, `🌍 Porozumienie klimatyczne: wychodzi ${N.nazwa}.`, 'dyplomacja', [n]); return { ok: true, tekst: 'Wychodzisz z porozumienia klimatycznego.' }; }
    if (a.co === 'fundusz') {
      const Q = KL.fundusz, c = Z.kosztFunduszu(stan, n), cz = Z.czekaFundusz(stan, n), l = Z.krajeZWplywem(stan, n).sort((x, y) => Z.wplyw(stan, y, n) - Z.wplyw(stan, x, n)).slice(0, Q.kraje);
      if (cz) return zle(`Następna wpłata za ${tur(cz)}.`); if (!l.length) return zle('Nie masz wpływów w żadnym kraju.'); if (N.skarb < c) return zle(`Za mało pieniędzy (potrzeba ${Z.kasa(c)}).`);
      N.skarb = zaokr(N.skarb - c); K.fun = K.fun || {}; K.fun[n] = stan.runda; for (const k of l) WP.zmien(stan, k, n, Q.wplywy); return { ok: true, tekst: `Fundusz klimatyczny: +${Z.liczba(Q.wplywy, 1)}% wpływów w: ${l.map(k => naz(stan, k)).join(', ')}.` };
    }
    return zle('Nieznane polecenie.');
  };
  Z.kosztFunduszu = (stan, n) => zaokr(KL.fundusz.koszt * doplata(stan.narody[n]));
  Z.czekaFundusz = (stan, n) => { const f = ((stan.kl || {}).fun || {})[n]; return f === undefined ? 0 : Math.max(0, f + KL.fundusz.przerwa - stan.runda); };

  // ---- Start, stare zapisy, tury --------------------------------------------------------------------------------------------------
  function uzupelnij(stan) {
    const S = Z.scen(stan), wiedza = S.technologie || {};
    for (const n of S.grywalne) { const N = stan.narody[n]; if (N && N.zyje && !N.bad) N.bad = { co: null, p: 0, zn: (wiedza[n] || []).slice() }; }
    if (!stan.kl && ((S.start && S.start.rok) || +stan.scenariusz || stan.rok) >= 1960) stan.kl = { t: S.ocieplenie === undefined ? KL.start : S.ocieplenie, por: [] };
    for (const n of S.grywalne) if (stan.narody[n] && stan.narody[n].bad && stan.narody[n].bad.zn.length) Z.przeliczKraj(stan, n);
    return stan;
  }
  { const nowa = Z.nowaGra, dostosuj = Z.dostosujZapis; Z.nowaGra = ust => uzupelnij(nowa(ust)); Z.dostosujZapis = stan => { const s = dostosuj(stan); return s && s.narody ? uzupelnij(s) : s; }; }
  Z.haki.runda.push(klimatRunda);
  Z.haki.tura.push((stan, n, N) => {
    if (!N.bad) return;
    badaj(stan, n);
    if (N.oczy) { const T = Z.oczyTyp(stan); for (const x of N.oczy) if (x.do < stan.runda) raport(N, `${T.ikona} ${T.nazwa} (${naz(stan, x.cel)}) kończy pracę.`); N.oczy = Z.oczy(stan, n); for (const x of N.oczy) patrz(stan, n, x.cel); if (!N.oczy.length) delete N.oczy; }
    if (czlowiek(N) && !N.bad.co && Z.dostepneTech(stan, n).length) N.raport.push('🔬 Naukowcy czekają na nowe zadanie. Wybierz technologię w oknie „Nauka”.');
  });
  Z.dostepneTech = (stan, n) => Object.values(Z.drzewko(stan)).map(X => X.l.find(T => !Z.znaTech(stan, n, T.id))).filter(Boolean).map(T => T.id);
  Z.haki.upadek.push((stan, n) => { delete stan.narody[n].bad; delete stan.narody[n].oczy; if (stan.kl) stan.kl.por = stan.kl.por.filter(x => x !== n); });
  // lewica u władzy: porozumienie klimatyczne; centrolewica też
  if (Z.ZADANIA_RZADU) {
    Z.ZADANIA_RZADU.push((stan, n, p, dodaj) => { if (stan.kl && (p === 'cl' || p === 'sl') && !stan.kl.por.includes(n)) dodaj({ t: 'klimat' }); });
    const sp = Z.spelnione, op = Z.opisZadaniaRzadu; Z.spelnione = (stan, n, x) => (x.t === 'klimat' ? !!stan.kl && stan.kl.por.includes(n) : sp(stan, n, x)); Z.opisZadaniaRzadu = (stan, n, x) => (x.t === 'klimat' ? 'Wejście do porozumienia klimatycznego' : op(stan, n, x));
  }
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    if (!N.bad) return;
    if (!N.bad.co && Z.dostepneTech(stan, n).length) dodaj({ id: 'tech', w: 72, t: 'Naukowcy nie mają zadania. Wybierz technologię do badań.', okno: 'nauka:drzewko', wazne: true });
    if (Z.oczyMax(stan, n) > Z.oczy(stan, n).length && Z.wrogowie(stan, n).some(x => !Z.bladOczu(stan, n, x))) dodaj({ id: 'oczy', w: 46, t: `${Z.oczyTyp(stan).nazwa} pokaże siły wroga i wzmocni twoje wojska.`, okno: 'nauka:zwiad' });
  });

  // ---- Komputer ----------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A0) => {
    const gust = (stan, n, k) => A0.gust(stan, n, 'na' + k);
    AI.nauka = function (stan, n, N) {
      const B = N.bad; if (!B) return;
      const wojna = Z.wrogowie(stan, n).length > 0;
      if (!B.co) {
        const waga = id => { const x = Z.technologia(stan, id); return gust(stan, n, id) + { wojsko: wojna ? 0.6 : 0.1 + (N.agresja || 0), gospodarka: 0.45, spoleczenstwo: 0.25, wywiad: 0.1 }[x.gal] - Z.kosztTech(stan, n, id) / 160; };
        const l = Z.dostepneTech(stan, n).sort((a, b) => waga(b) - waga(a) || (a < b ? -1 : 1)); if (l.length) Z.akcja(stan, n, { typ: 'badania', co: 'wybierz', id: l[0] });
      }
      // licencja od przyjaciela, gdy zostają pieniądze
      if (N.skarb > 90 && (stan.runda + Math.floor(gust(stan, n, 'li') * 20)) % 5 === 0) for (const id of Z.dostepneTech(stan, n)) { if (id === B.co || N.skarb < Z.cenaLicencji(stan, n, id) * 3) continue; const x = Z.ktoZna(stan, id).filter(k => k !== n && Z.relacja(stan, n, k) >= F.licencja.relacje).sort((a, b) => Z.relacja(stan, n, b) - Z.relacja(stan, n, a))[0]; if (x) { Z.akcja(stan, n, { typ: 'badania', co: 'licencja', cel: x, id }); break; } }
      if (Z.oczyMax(stan, n) > Z.oczy(stan, n).length && N.skarb > Z.kosztOczu(stan, n).pieniadze * 2) { const x = Z.wrogowie(stan, n).concat(Z.sasiedniNarody(stan, n)).find(k => Z.mocarstwo(stan, k) && !Z.wSojuszu(stan, n, k) && !Z.bladOczu(stan, n, k)); if (x) Z.akcja(stan, n, { typ: 'oczy', co: 'wyslij', cel: x }); }
      if (N.skarb > 80 && Z.mozeZaklocac(stan, n)) { const x = Z.obceOczy(stan, n).find(k => Z.relacja(stan, n, k) < 10); if (x) Z.akcja(stan, n, { typ: 'oczy', co: 'zakloc', cel: x }); }
      const K = stan.kl; if (K && stan.runda > 3 && (stan.runda + Math.floor(gust(stan, n, 'kr') * 12)) % 6 === 0) {
        const zielony = gust(stan, n, 'kl') + (Z.kraj(stan, n) && Z.kraj(stan, n).u === 'demokracja' ? 0.25 : -0.1) + Math.max(0, K.t - 1.5) * 0.4;
        if (!K.por.includes(n) && zielony > 0.8) Z.akcja(stan, n, { typ: 'klimat', co: 'wejdz' }); else if (K.por.includes(n) && zielony < 0.4) Z.akcja(stan, n, { typ: 'klimat', co: 'wyjdz' });
        else if (K.por.includes(n) && N.skarb > Z.kosztFunduszu(stan, n) * 3) Z.akcja(stan, n, { typ: 'klimat', co: 'fundusz' });
      }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
