// ============================================================================
//  MOCARSTWA – sztuczna inteligencja państw komputerowych (wersja 2)
//  AI korzysta wyłącznie z Mocarstwa.akcja(...), tak jak gracz-człowiek.
// ============================================================================
(function (global) {
  'use strict';
  const M = global.Mocarstwa;
  const AI = {};
  // komputer dotrzymuje paktów o nieagresji – nie wypowiada wojny, dopóki pakt trwa
  const wypowiedz = (stan, n, cel) => (M.pakt(stan, n, cel) || (M.wrogowie(stan, cel).length && !M.moznaDolaczyc(stan, n, cel)) ? { ok: false } : M.akcja(stan, n, { typ: 'wojna', cel }));
  const REZERWA = 12;   // tyle pieniędzy komputer zostawia na zamówienia surowców
  // kontrakty komputera: partie od min do max jednostek na turę (4–5 tys. t), najwyżej tyle kontraktów na jeden surowiec
  const PARTIA = { min: 4, max: 5, kontrakty: 2, pilne: 2 };
  const REZERWA_TUR = 2;   // mocarstwo trzyma zapas na tyle tur kosztów (kontrakty, brakujące surowce); resztę wydaje na gospodarkę
  // zapas pieniędzy na surowce do utrzymania (× zużycie na turę): mocarstwo płaci za kontrakty na początku tury, zanim zacznie wydawać,
  // więc wystarczy mu mniejszy; zwykłe państwo kupuje większe partie na rynku krajowym
  const naSurowce = (stan, n) => (M.mocarstwo(stan, n) ? 4 : 8);
  // poziom trudności z początku gry: agresja komputera, chęć do sojuszy, wrogość wobec ludzi, wymagana przewaga, koalicje
  // zachowanie rywali z początku gry + poprawki poziomu trudności (Łatwy / Trudny, js/start.js)
  const trud = stan => {
    const T = M.ZASADY.trudnosc[stan.trudnosc] || M.ZASADY.trudnosc.agresywny, P = M.poziomGry(stan).rywale;
    return P ? Object.assign({}, T, { agresja: T.agresja * P.agresja, czlowiek: Math.max(0, T.czlowiek + P.czlowiek), przewaga: T.przewaga + P.przewaga, koalicja: Math.max(0, T.koalicja + P.koalicja) }) : T;
  };
  const ludzie = stan => Object.keys(stan.narody).filter(x => stan.narody[x].zyje && stan.narody[x].gracz === 'czlowiek');

  // ---- Odpowiedzi na propozycje ------------------------------------------------
  // Zwraca true/false albo { zgoda, powod }
  AI.ocenPropozycje = function (stan, p) {
    const ja = p.do, on = p.od, sym = M.sympatia ? M.sympatia(stan, ja, on, p.typ) : 0;   // charakter przywódcy i dawne krzywdy (js/rywale.js)
    const rel = M.relacja(stan, ja, on) + sym;
    // kto dąży do apokalipsy, z tym nikt się nie układa (js/apokalipsa.js); koalicja nie zawiera pokoju, dopóki projekt trwa
    if (M.wyrzutek && M.wyrzutek(stan, on) && p.typ !== 'szantaz' && !(p.typ === 'pokoj' && p.satelita === on) && M.mocarstwo(stan, ja)) return { zgoda: false, powod: 'najpierw porzuć projekt zagłady' };
    if (M.haki.propozycja[p.typ]) return M.haki.propozycja[p.typ].ocen(stan, p);
    if (p.typ === 'sojusz') {
      if (M.wWojnie(stan, ja, on)) return false;
      for (const w of M.wrogowie(stan, on)) if (M.wSojuszu(stan, ja, w)) return { zgoda: false, powod: 'walczysz z jego sojusznikiem' };
      const wspolnyWrog = M.wrogowie(stan, on).some(w => M.wWojnie(stan, ja, w));
      if (wspolnyWrog && rel >= 0) return true;
      const prog = 40 - 2 * stan.narody[on].d.dyplomacja;
      return rel >= prog ? true : { zgoda: false, powod: `za słabe relacje (potrzeba ${prog - sym})` };
    }
    if (p.typ === 'pakt') {
      if (M.wWojnie(stan, ja, on)) return false;
      if (rel <= -50) return { zgoda: false, powod: 'zbyt wrogie relacje' };
      // silniejszy, agresywny sąsiad nie chce wiązać sobie rąk
      if (M.styk(stan, ja, on) && stan.narody[ja].agresja >= 0.15 && rel < 10 && M.silaWojska(stan, ja) > M.silaWojska(stan, on) * 1.25) return { zgoda: false, powod: 'nie chce wiązać sobie rąk' };
      return true;
    }
    if (p.typ === 'wspolny') {   // sojusznik prosi o wspólny atak: zgoda, gdy cel jest wrogi, a własna wojna nie pochłania sił
      if (M.wrogowie(stan, ja).filter(x => x !== p.cel).length) return { zgoda: false, powod: 'walczy już na innym froncie' };
      if (M.relacja(stan, ja, p.cel) >= 10) return { zgoda: false, powod: 'nie ma sporu z tym państwem' };
      if (stan.narody[ja].d.stabilnosc <= -2) return { zgoda: false, powod: 'kraj jest zbyt niespokojny' };
      // daleka wojna: tylko mocarstwo i tylko przeciw komuś, z kim jest skłócone
      if (!M.styk(stan, ja, p.cel) && !(M.mocarstwo(stan, ja) && M.relacja(stan, ja, p.cel) < -30)) return { zgoda: false, powod: 'to za daleko' };
      if (M.silaWojska(stan, ja) < M.silaWojska(stan, p.cel) * 0.3) return { zgoda: false, powod: 'za słabe wojsko' };
      return (rel >= 30 && M.relacja(stan, ja, p.cel) < -10) || M.relacja(stan, ja, p.cel) < -40 ? true : { zgoda: false, powod: `za słabe relacje (potrzeba ${30 - sym}) albo brak sporu z celem` };
    }
    if (p.typ === 'sankcjeWsp') {
      if (M.relacja(stan, ja, p.cel) >= 20) return { zgoda: false, powod: 'nie ma sporu z tym państwem' };
      if (stan.kontrakty.some(k => (k.od === ja && k.dla === p.cel) || (k.dla === ja && k.od === p.cel)) && rel < 40) return { zgoda: false, powod: 'ma z nim kontrakty' };
      return rel >= 10 ? true : { zgoda: false, powod: `za słabe relacje (potrzeba ${10 - sym})` };
    }
    if (p.typ === 'ultimatum') return M.los(stan) < M.szansaUltimatum(stan, on, ja);   // ustępuje tym chętniej, im większa przewaga żądającego
    if (p.typ === 'pokoj' && p.satelita === on) return true;                            // przeciwnik sam oddaje się w zależność
    if (p.typ === 'pokoj' && p.satelita === ja) {                                       // żądają, żebym został państwem satelickim
      const wyn = M.wynikWojny(stan, ja, on);
      if (!wyn) return false;
      const sily = M.silaNaFroncie(stan, ja, on) / M.silaNaFroncie(stan, on, ja);
      const kleska = wyn.postep <= -50 || (wyn.stracone > 0 && sily < 0.75) || sily < 0.45 || (stan.narody[ja].d.stabilnosc <= -3 && wyn.postep < 0);
      return kleska ? true : { zgoda: false, powod: 'nie czuje się pokonany – zależność przyjmie dopiero po klęskach na froncie' };
    }
    if (p.typ === 'pokoj') {
      if (!M.styk(stan, ja, on)) return true;
      const W = M.wojna(stan, ja, on);
      const dlugosc = W ? stan.runda - W.od : 0;
      const moj = M.postep(stan, ja, on);
      const sily = M.silaNaFroncie(stan, ja, on) / M.silaNaFroncie(stan, on, ja);
      if (sily < 0.9 || moj < -20) return true;
      if (stan.narody[ja].d.stabilnosc <= -2) return true;
      if (dlugosc >= 10) return true;
      return { zgoda: false, powod: 'uważa, że wygrywa tę wojnę' };
    }
    return AI.ocenOferte(stan, p);
  };

  // prośby do sojusznika (wspólny atak, wspólne sankcje): raz na ZASADY.prosbaSoj.co tur do tego samego państwa
  const mozeProsic = (stan, n, y) => { const ost = (stan.prosby || {})[n + '>' + y]; return ost === undefined || stan.runda - ost >= M.ZASADY.prosbaSoj.co; };
  // Wartość składnika układu w pieniądzach: koszt dla dającego i zysk dla biorącego
  function koszt(stan, x, dawca) {
    const D = stan.narody[dawca];
    if (x.typ === 'pieniadze') return x.ile;
    if (x.typ === 'surowiec') {
      const zuz = M.zuzycie(stan, dawca).razem[x.s] || 0;
      const potrzebne = D.sur[x.s] - x.ile < zuz * 4;
      return x.ile * M.SUROWCE[x.s].cena * (potrzebne ? 1.8 : 0.9);
    }
    if (x.typ === 'przywilej') return M.podatki(stan, dawca).brutto * M.ZASADY.przywilejProcent * M.ZASADY.przywilejTury;
    if (x.typ === 'kontrakt') {
      // zwykłe państwo sprzedaje ze złóż (nic nie traci); mocarstwo – z magazynów, po cenie kontraktu
      if (!M.mocarstwo(stan, dawca) || !x.kupiec) return 3;
      const zuz = M.zuzycie(stan, dawca).razem[x.s] || 0, cena = M.cenaKontraktu(stan, x.kupiec, dawca, x.s, x.tury).cena;
      const potrzebne = D.sur[x.s] - x.ile * x.tury < zuz * 4 + x.ile * 2;
      return 3 + x.ile * x.tury * Math.max(0, M.SUROWCE[x.s].cena * (potrzebne ? 1.6 : 0.85) - cena);
    }
    if (x.typ === 'embargo') {   // przestać handlować z „na”: nie przeciw przyjacielowi; tyle, ile warte są kontrakty z nim
      const rel = M.relacja(stan, dawca, x.na);
      if (rel > 20 || M.wSojuszu(stan, dawca, x.na) || M.maUmowe(stan, dawca, x.na)) return Infinity;
      return 20 + Math.max(0, rel) + stan.kontrakty.filter(k => (k.od === dawca && k.dla === x.na) || (k.od === x.na && k.dla === dawca)).reduce((a, k) => a + k.ile * k.cena * k.zostalo * 0.3, 0);
    }
    if (x.typ === 'blokada') {
      const rel = M.relacja(stan, dawca, x.cel);
      if (rel > 20 || M.wSojuszu(stan, dawca, x.cel) || M.maUmowe(stan, dawca, x.cel)) return Infinity;
      if (M.wWojnie(stan, dawca, x.cel)) return 5;
      return 45 + Math.max(0, rel) * 1.5 + M.silaWojska(stan, x.cel) * 3;
    }
    // udogodnienia: wojska, obietnica inwestycji, technologia, własna firma
    if (x.typ === 'wojska') return M.sasiedniNarody(stan, dawca).some(y => M.relacja(stan, dawca, y) < -40) ? 80 : 40;   // z niespokojną granicą wojska potrzebne są w domu
    if (x.typ === 'obietnica') return M.kosztInwestycji(stan, dawca) * 0.6;
    if (x.typ === 'technologia') return 35;
    if (x.typ === 'firma') return M.cenaWykupu(stan, x.poz);
    return Infinity;
  }
  function zysk(stan, x, odbiorca) {
    const O = stan.narody[odbiorca];
    if (x.typ === 'pieniadze') return x.ile;
    if (x.typ === 'surowiec') {
      const zuz = M.zuzycie(stan, odbiorca).razem[x.s] || 0;
      const brak = O.sur[x.s] + M.wDrodze(stan, odbiorca, x.s) < Math.max(4, zuz * 3);
      const miejsce = M.pojemnosc(stan, odbiorca) - O.sur[x.s];
      return Math.min(x.ile, miejsce) * M.SUROWCE[x.s].cena * (brak ? 1.2 : 0.8);
    }
    if (x.typ === 'przywilej') return M.podatki(stan, x.dawca).brutto * M.ZASADY.przywilejProcent * M.ZASADY.przywilejTury * 0.9;
    if (x.typ === 'blokada') return M.relacja(stan, odbiorca, x.cel) < -30 ? 30 : 0;
    if (x.typ === 'embargo') return M.relacja(stan, odbiorca, x.na) < -30 ? 20 : 0;
    if (x.typ === 'wojska') return M.wrogowie(stan, odbiorca).length ? 45 : M.sasiedniNarody(stan, odbiorca).some(y => M.relacja(stan, odbiorca, y) < -40) ? 25 : 10;
    if (x.typ === 'obietnica') return 18;
    if (x.typ === 'technologia') return 30;
    if (x.typ === 'firma') return M.cenaWykupu(stan, x.poz) * 0.8;
    if (x.typ === 'kontrakt') {
      // pewne dostawy po cenie kontraktu: tyle warte, ile oszczędza wobec rynku (więcej, gdy surowca brakuje)
      const zuz = M.zuzycie(stan, odbiorca).razem[x.s] || 0, cena = M.cenaKontraktu(stan, odbiorca, x.dawca, x.s, x.tury).cena;
      const brak = O.sur[x.s] + M.wDrodze(stan, odbiorca, x.s) < Math.max(4, zuz * 4);
      return x.ile * x.tury * Math.max(0.05 * M.SUROWCE[x.s].cena, M.SUROWCE[x.s].cena * (brak ? 1.4 : 0.95) - cena);
    }
    return 0;
  }
  const wartoscUmowy = (stan, n) => (M.wolneUmowy(stan, n) > 0 ? M.podatki(stan, n).brutto * M.ZASADY.podatkiUmowa * 8 : 0);

  // wycena oferty: true / { zgoda, powod } jak dawniej; AI.wycena zwraca do tego liczby: { dostaje, oczekuje } albo null, gdy nie chodzi o pieniądze
  AI.wycena = function (stan, p) { const l = {}; AI.ocenOferte(stan, p, l); return l.oczekuje === undefined ? null : l; };
  AI.ocenOferte = function (stan, p, liczby) {
    const ja = p.do, on = p.od, rel = M.relacja(stan, ja, on) + (M.sympatia ? M.sympatia(stan, ja, on, p.typ) : 0);
    if (M.wWojnie(stan, ja, on)) return { zgoda: false, powod: 'trwa wojna' };
    if (rel <= -40) return { zgoda: false, powod: 'zbyt wrogie relacje' };
    let dostaje = 0, oddaje = 0;
    for (const x of p.daje) dostaje += zysk(stan, Object.assign({ dawca: on }, x), ja);
    for (const x of p.chce) oddaje += koszt(stan, Object.assign({ kupiec: on }, x), ja);
    if (oddaje === Infinity) return { zgoda: false, powod: 'nie wystąpi przeciw zaprzyjaźnionemu państwu' };
    if (p.sojusz) {
      if (M.wSojuszu(stan, ja, on)) return { zgoda: false, powod: 'już jesteście w sojuszu' };
      for (const w of M.wrogowie(stan, on)) if (M.wSojuszu(stan, ja, w)) return { zgoda: false, powod: 'walczysz z jego sojusznikiem' };
      const prog = 40 - 2 * stan.narody[on].d.dyplomacja, wspolnyWrog = M.wrogowie(stan, on).some(w => M.wWojnie(stan, ja, w));
      if (rel >= prog || (wspolnyWrog && rel >= 0)) dostaje += 15 + (M.wrogowie(stan, ja).length ? 25 : 0);   // sam chce sojuszu – a w czasie wojny bardzo
      else oddaje += (prog - rel) * 2.5 + (M.wrogowie(stan, on).length ? 30 : 0);   // trzeba go przekonać: ok. 25 mln $ za każdy brakujący punkt relacji, drożej, gdy prosisz w czasie wojny
    }
    if (p.umowa) {
      if (rel < -10) return { zgoda: false, powod: 'za słabe relacje na umowę handlową' };
      dostaje += wartoscUmowy(stan, ja);
    }
    if (oddaje <= 0) return dostaje > 0 || !(p.umowa || p.sojusz) ? true : { zgoda: false, powod: 'nic na tym nie zyskuje' };
    // placówka proszącego u gospodarza działa jak lepsze relacje
    const marza = Math.max(0.7, Math.min(1.8, 1.25 - 0.004 * (rel + M.premiaPlacowki(stan, on, ja) + (M.maKoncesje(stan, on, ja, 'polityczna') ? M.ZASADY.koncesje.negocjacje : 0)) - 0.03 * (stan.narody[on].d.dyplomacja - stan.narody[ja].d.dyplomacja)));
    const oczekuje = oddaje * marza * M.mnoznikNego(stan, on, ja);   // targowanie obniża żądania, a czwarta i następne odrzucone oferty je podnoszą
    if (liczby) Object.assign(liczby, { dostaje, oczekuje });
    return dostaje >= oczekuje ? true : { zgoda: false, powod: `chce więcej w zamian (to, co dostaje, wycenia na ${M.kasa(Math.round(dostaje))}, a oczekuje co najmniej ${M.kasa(Math.ceil(oczekuje))})` };
  };

  // ---- Tura komputera -------------------------------------------------------------
  AI.tura = function (stan, n) {
    const N = stan.narody[n];
    if (!N.zyje) return;
    for (const p of stan.propozycje.filter(p => p.do === n)) {
      const odp = AI.ocenPropozycje(stan, p);
      M.akcja(stan, n, { typ: 'odpowiedz', id: p.id, zgoda: odp === true || !!(odp && odp.zgoda) });
    }
    // plan inwestycji idzie pierwszy (js/ai-rozwoj.js); pieniądze odłożone na wojsko i wpływy znikają z oczu innym wydatkom i wracają niżej
    if (AI.plan) AI.plan(stan, n, N);
    const maly = !M.mocarstwo(stan, n), odlW = maly ? (AI.naWojskoMale ? AI.naWojskoMale(stan, n, N) : 0) : AI.odlozone ? AI.odlozone(stan, n, 'wojsko') : 0, odlP = AI.odlozone ? AI.odlozone(stan, n, 'wplywy') : 0;
    N.skarb = Math.max(0, Math.round((N.skarb - odlW - odlP) * 100) / 100);
    if (AI.kraj) AI.kraj(stan, n, N);
    if (AI.wladza) AI.wladza(stan, n, N);   // tajna policja, satelici, placówki podbitych (js/wladza.js)
    if (AI.niezaleznosc) AI.niezaleznosc(stan, n, N);   // kupione rządy, pośrednicy, odwilż, blok (js/niezaleznosc.js)
    if (AI.wiezi) AI.wiezi(stan, n, N);   // sojusznicy (js/wiezi.js)
    if (AI.materialy) AI.materialy(stan, n, N);   // zastosowania surowców, zakłady materiałów (js/materialy.js)
    if (AI.gospodarka) AI.gospodarka(stan, n, N);   // prąd, żywność, stal, inflacja, giełda (js/gospodarka.js)
    if (AI.zloto) AI.zloto(stan, n, N);   // złoto na czas kryzysu, waluta na złocie (js/zloto.js)
    if (AI.nauka) AI.nauka(stan, n, N);   // technologie, licencje, satelity, klimat (js/nauka.js)
    if (AI.rywale) AI.rywale(stan, n, N);   // trudne decyzje, koalicja przeciw liderowi, pojednanie (js/rywale.js)
    if (AI.dowodzenie) AI.dowodzenie(stan, n, N);   // generałowie, ćwiczenia, fronty, okupacja, bazy (js/wojna.js)
    const wojna = M.wrogowie(stan, n).length > 0;
    const potrz = M.potrzebyZadan(stan, n);   // czego wymagają zadania tego państwa (puste, gdy zadań nie ma)
    tajne(stan, n, N, wojna, potrz);
    const odkrywca = AI.ekspansja && M.mocarstwo(stan, n) && M.celKomputera(stan, n) === 'odkrywca';   // kto chce wygrać jako „Odkrywca”, płaci za ekspansję, zanim wyda resztę
    if (odkrywca) AI.ekspansja(stan, n, N, Math.min(Math.max(0, N.skarb) * 0.5, M.podatki(stan, n).netto * (wojna ? 0.25 : 0.5)));
    const chce = rozwoj(stan, n, N, wojna, potrz);
    N.skarb = Math.round((N.skarb + odlW) * 100) / 100;
    { const przed = N.skarb; zbrojenia(stan, n, N, wojna, potrz, chce, odlW); if (N.plan) N.plan.reszta = Math.max(0, odlW - (przed - N.skarb)); }   // czego nie wydał, zbiera na większy zakup
    N.skarb = Math.round((N.skarb + odlP) * 100) / 100;
    // surowce, których w poprzedniej turze zabrakło do wydania nadwyżki (rozbudowa firm i miast, nowe firmy) – zamawia je jak potrzeby zadań
    if (N.brakRozwoju && stan.runda - N.brakRozwoju.r <= 2) for (const [s, q] of Object.entries(N.brakRozwoju.sur)) chce[s] = Math.max(chce[s] || 0, Math.round(N.sur[s] + q));
    if (AI.strategiczne) AI.strategiczne(stan, n, N, chce);   // metale rzadkie i uran na najlepszy sprzęt (js/ekspansja-wielka.js)
    zamowienia(stan, n, N, chce, potrz);
    // walka o wpływy (js/ai-wplywy.js): zwykle stała część dochodu, a gdy pieniądze się odkładają – cała nadwyżka po inwestycjach
    const zWplywami = AI.wplywy && M.mocarstwo(stan, n), rezW = zWplywami ? rezerwaTur(stan, n, N, wojna) : 0, naW = zWplywami ? Math.max(odlP, M.podatki(stan, n).netto * (wojna ? 0.04 : 0.07)) * AI.wagaWplywow(stan, n) : 0;
    const bogate = zWplywami && N.skarb - rezW > naW * 8;
    if (zWplywami && !bogate) AI.wplywy(stan, n, Math.max(Math.min(naW, N.skarb - rezW * 0.5), Math.min(odlP * AI.wagaWplywow(stan, n), N.skarb - 5)));
    AI.zwyciestwo(stan, n, N);   // nagrody, wielki program, wybory światowe (js/zwyciestwo.js)
    if (AI.bronie) AI.bronie(stan, n, N, Math.max(0, N.skarb - rezW * 0.5) * M.ZASADY.bronie.ai.skarb);   // js/bronie.js
    if (AI.ekspansja && !odkrywca) AI.ekspansja(stan, n, N, Math.min(Math.max((N.skarb - AI.skarbiec(stan, n)) * 0.7, wojna ? 0 : N.skarb * 0.3, 0), M.podatki(stan, n).netto * (wojna ? M.ZASADY.komputer.ekspansjaWojna : M.ZASADY.komputer.ekspansja) * ((M.stylCharakteru ? M.stylCharakteru(stan, n).ekspansja : 1) || 1)));   // wyprawy i placówki (js/ekspansja.js)
    miasta(stan, n, N, wojna, potrz);
    budowa(stan, n, N, wojna, potrz);
    if (maly) { if (AI.male) AI.male(stan, n, N, wojna); }   // mniejszy kraj też inwestuje oszczędności (js/ai-male.js)
    else wydajNadwyzke(stan, n, N, wojna);   // mocarstwo nie gromadzi pieniędzy: nadwyżka idzie w gospodarkę
    // gospodarka już nic nie przyjmie (budynki na 4. poziomie albo brak rudy): reszta idzie w ekspansję, a potem w wojsko
    if (M.mocarstwo(stan, n) && AI.skarbiec && stan.runda > 12) {
      const zapas = AI.skarbiec(stan, n), nad = () => N.skarb - zapas;
      if (AI.ekspansja && nad() > zapas * 0.6) AI.ekspansja(stan, n, N, nad() * 0.8);
      if (nad() > zapas * 0.6) zbrojenia(stan, n, N, wojna, potrz, chce, nad() * 0.8);
    }
    if (bogate) AI.wplywy(stan, n, Math.max(naW, (N.skarb - rezW) * 0.35));   // nadwyżka: najwyżej jedna trzecia za granicę
    dyplomacja(stan, n, N, potrz);
    sankcje(stan, n, N, potrz);
    wojenne(stan, n, N);
    if (wojna) for (const p of M.patroni(stan, n)) if (!M.kontyngent(stan, p) && M.los(stan) < 0.25 && Object.keys(M.mozliwyKontyngent(stan, p)).length) M.akcja(stan, n, { typ: 'kontyngent', cel: p });   // satelita prosi patrona
    if (wojna) for (const sat of M.satelityNarodu(stan, n)) if (!M.kontyngent(stan, sat) && Object.keys(M.mozliwyKontyngent(stan, sat)).length) M.akcja(stan, n, { typ: 'kontyngent', cel: sat });   // wojna: wojska od państw satelickich
    szlaki(stan, n, N, potrz);
    specjalne(stan, n, N, potrz);
    inwestycje(stan, n, N, wojna);
    zadania(stan, n, N, potrz);
    M.akcja(stan, n, { typ: 'koniecTury' });
  };

  // Firmy zagraniczne: bogate państwo w czasie pokoju lokuje pieniądze u najlepszego przyjaciela
  function inwestycje(stan, n, N, wojna) {
    const R = M.ZASADY.inwestycje, moje = stan.inwestycje.filter(i => i.od === n);
    // obietnice z układów trzeba dotrzymać
    if (N.zyje) for (const o of M.obietniceNarodu(stan, n)) if (N.skarb >= M.kosztInwestycji(stan, n) + REZERWA) M.akcja(stan, n, { typ: 'inwestuj', cel: o.dla });
    // bogate państwo rozbudowuje firmy, które już ma
    if (N.zyje && !wojna && moje.length && M.mocarstwo(stan, n) && N.skarb > REZERWA + 150) {
      const i = moje.filter(x => !(x.za > 0) && M.relacja(stan, n, x.w) > 0).map(x => [x, M.kosztUlepszeniaInwestycji(stan, x)]).filter(x => x[1] !== null && N.skarb > x[1] * 2 + REZERWA + 45).sort((a, b) => a[1] - b[1])[0];
      if (i) M.akcja(stan, n, { typ: 'ulepszInwestycje', id: M.idInwestycji(i[0]) });
    }
    if (!N.zyje || wojna || moje.length >= R.max || N.skarb < M.kosztInwestycji(stan, n) + REZERWA + 45 || M.los(stan) > 0.35) return;
    const cel = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !M.wWojnie(stan, n, x) && M.relacja(stan, n, x) >= 25
      && !M.wrogowie(stan, x).length && moje.filter(i => i.w === x).length < M.naPanstwo(stan, n, x, R))
      .sort((a, b) => M.relacja(stan, n, b) - M.relacja(stan, n, a))[0];
    if (cel) M.akcja(stan, n, { typ: 'inwestuj', cel });
  }

  // Przemyt: najtańszy dostawca, który ma dość towaru; dwie dostawy na turę przez dwie tury, małe partie docierają od razu
  function przemyt(stan, n, N, s, brak) {
    const C = M.ZASADY.kontrakty.czarny;
    if (!M.mocarstwo(stan, n) || M.przemyt(stan, n).length >= C.max || M.przemyt(stan, n).some(k => k.s === s)) return false;
    const o = M.ofertyKontraktow(stan, n, s, true).filter(x => x.s === s && !x.odmowa && x.wolne >= C.naTure && stan.narody[x.od].gracz !== 'czlowiek').sort((a, b) => a.cena - b.cena)[0];
    if (!o) return false;
    const ile = Math.min(C.odReki, Math.floor(o.wolne / C.naTure), Math.max(1, Math.ceil(brak / 4)), Math.floor(N.skarb / (o.cena * C.naTure)));
    return ile >= 1 && M.akcja(stan, n, { typ: 'kontrakt', od: o.od, s, ile, tury: 4, czarny: true }).ok;
  }

  // Szlaki morskie: przejmowanie statków wrogów i skłóconych państw, blokada szlaku, z którego korzysta wróg
  function szlaki(stan, n, N, potrz) {
    if (!N.zyje || N.spec.includes('flota')) return;
    const zuz = M.zuzycie(stan, n).razem;
    const moge = r => {
      const S = M.SPECJALNE[r], k = M.kosztSpecjalnej(stan, n, r);
      return !M.brakSprzetu(stan, n, S.wym) && N.skarb >= k.pieniadze + REZERWA + 25 && Object.entries(k.sur).every(([s, q]) => N.sur[s] >= q + (zuz[s] || 0) * 2);
    };
    const bliski = x => M.wSojuszu(stan, n, x) || M.maUmowe(stan, n, x) || M.relacja(stan, n, x) >= M.ZASADY.przyjazn.prog;
    const wrog = x => M.wWojnie(stan, n, x) || M.relacja(stan, n, x) <= -30;
    const dlaZadania = potrz.morskie > 0 || potrz.bojowe > 0;
    // przejmowanie statków: łup musi należeć do wroga (albo – gdy wymaga tego zadanie – do kogoś obcego)
    // szlaki w losowej kolejności, ruchliwe częściej (waga = liczba państw na szlaku) – dzięki temu każde państwo
    // jest narażone podobnie, a nie tylko te, które pływają mało uczęszczanym szlakiem
    const kolejnoscSzlakow = Object.keys(M.SZLAKI).map(id => [-Math.log(Math.max(1e-9, M.los(stan))) / Math.max(1, M.celeNaSzlaku(stan, n, id).length), id]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
    if (moge('kaperstwo')) for (const id of kolejnoscSzlakow) {
      const lup = M.lupNaSzlaku(stan, n, id);
      if (!lup || bliski(lup.kto) || !(wrog(lup.kto) || (dlaZadania && M.los(stan) < 0.5))) continue;
      if (M.szansaNaSzlaku(stan, n, id, 'kaperstwo') < 0.5) continue;
      M.akcja(stan, n, { typ: 'specjalna', rodzaj: 'kaperstwo', szlak: id });
      return;
    }
    // blokada szlaku: gdy korzysta z niego wróg na wojnie (czasem: skłócone mocarstwo), a ucierpi najwyżej dwóch przyjaciół
    const mocarstwa = M.scen(stan).grywalne || [];
    const cele = M.wrogowie(stan, n).concat(M.los(stan) < 0.35 ? mocarstwa.filter(x => x !== n && stan.narody[x].zyje && wrog(x) && !M.wSojuszu(stan, n, x)) : []);
    if (moge('blokadaSzlaku')) for (const x of cele) {
      const id = M.szlakNarodu(stan, x);
      if (id === M.szlakNarodu(stan, n) && !M.wWojnie(stan, n, x)) continue;   // własnego szlaku bez wojny nie zamyka
      if (M.blokadaSzlaku(stan, id) || M.zd(stan, x).bezBlokad) continue;
      if (M.celeNaSzlaku(stan, n, id).filter(bliski).length > 2 || M.szansaNaSzlaku(stan, n, id, 'blokadaSzlaku') < 0.5) continue;
      M.akcja(stan, n, { typ: 'specjalna', rodzaj: 'blokadaSzlaku', szlak: id });
      return;
    }
  }

  // Operacje specjalne wojsk: most powietrzny, misje u przyjaciół, a przeciw wrogom, skłóconym sąsiadom
  // i liderowi wyścigu o zadania – rajdy, przechwycenia, blokady i naloty
  function specjalne(stan, n, N, potrz) {
    if (!N.zyje) return;
    const zuz = M.zuzycie(stan, n).razem;
    const moge = r => {
      const S = M.SPECJALNE[r], k = M.kosztSpecjalnej(stan, n, r);
      return !M.brakSprzetu(stan, n, M.wymOperacji(stan, n, S)) && !M.brakSprzetu(stan, n, S.wym2) && !N.spec.includes(S.rodzaj) && N.skarb >= k.pieniadze + REZERWA + 25
        && Object.entries(k.sur).every(([s, q]) => N.sur[s] >= q + (zuz[s] || 0) * 2);
    };
    const zrob = (r, cel) => M.akcja(stan, n, { typ: 'specjalna', rodzaj: r, cel });
    const zywe = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje);
    // most powietrzny: dostawa daleko albo brakuje tego, co płynie
    if (moge('most') && N.dostawy.some(d => d.za >= 2 || (zuz[d.s] && N.sur[d.s] < zuz[d.s] * 2))) zrob('most');
    // misja stabilizacyjna – gdy pomaga w zadaniu (relacje z konkretnym państwem, misje, dowolne operacje specjalne)
    const wZasiegu = x => !M.bladZasiegu(stan, n, x, M.SPECJALNE.misja);
    const doPoprawy = potrz.relacje.filter(x => stan.narody[x].zyje && !M.wWojnie(stan, n, x) && wZasiegu(x));
    if (moge('misja') && (doPoprawy.length || potrz.misje > 0 || potrz.spec > 0)) {
      const cel = doPoprawy[0] || zywe.filter(x => !M.wWojnie(stan, n, x) && wZasiegu(x)).sort((a, b) => M.relacja(stan, n, b) - M.relacja(stan, n, a))[0];
      if (cel) zrob('misja', cel);
    }
    const obcy = x => !M.wSojuszu(stan, n, x) && !M.maUmowe(stan, n, x) && M.relacja(stan, n, x) < M.ZASADY.przyjazn.prog;   // przyjaciół się nie atakuje
    // wersja 18: zrzut do okrążonego miasta (swojego albo sojusznika), eskorta dostaw w wojnie, manewry z sojusznikiem, pokaz siły wobec wroga
    if (moge('zrzut')) {
      const m = (stan.miasta || []).find(x => x.okr && (x.kto === n || M.wSojuszu(stan, n, x.kto)) && Object.values(x.okr.sur || {}).reduce((s, q) => s + q, 0) < x.lud / 1000 * M.ZASADY.miasta.oblezenie.paliwo);
      if (m) M.akcja(stan, n, { typ: 'specjalna', rodzaj: 'zrzut', miasto: m.id });
    }
    if (moge('eskorta') && !M.eskorta(stan, n) && N.dostawy.length >= 2 && (M.wrogowie(stan, n).length || (N.konwoj || 0) >= stan.runda - 3)) zrob('eskorta');
    if (moge('manewry') && M.los(stan) < (M.wrogowie(stan, n).length ? 0.1 : 0.02)) {
      const s = M.sojusznicy(stan, n).filter(x => stan.narody[x].zyje).sort((x, y) => M.relacja(stan, n, x) - M.relacja(stan, n, y))[0];
      if (s) zrob('manewry', s);
    }
    if (moge('pokaz') && !M.wrogowie(stan, n).length && M.los(stan) < 0.05) {
      const w = zywe.filter(x => M.styk(stan, n, x) && M.relacja(stan, n, x) <= -30 && !M.wSojuszu(stan, n, x)).sort((x, y) => M.relacja(stan, n, x) - M.relacja(stan, n, y))[0];
      if (w) zrob('pokaz', w);
    }
    // zwiad lotniczy do zadania: tam, gdzie szansa największa
    if (potrz.zwiady > 0 && moge('zwiad')) {
      const cel = zywe.filter(x => obcy(x) && !M.bladZasiegu(stan, n, x, M.SPECJALNE.zwiad)).sort((a, b) => M.szansaSpecjalnej(stan, n, b, 'zwiad') - M.szansaSpecjalnej(stan, n, a, 'zwiad'))[0];
      if (cel && M.szansaSpecjalnej(stan, n, cel, 'zwiad') >= 0.5) zrob('zwiad', cel);
    }
    // przeciw komu działać zbrojnie: wróg na wojnie, państwo, z którym jest bardzo źle, czasem lider wyścigu
    let cel = M.wrogowie(stan, n)[0] || null;
    if (!cel && M.los(stan) < 0.4) cel = zywe.filter(x => M.relacja(stan, n, x) <= -30 && !M.wSojuszu(stan, n, x)).sort((a, b) => M.relacja(stan, n, a) - M.relacja(stan, n, b))[0] || null;
    if (!cel && N.zad && M.los(stan) < 0.08 * (1 + trud(stan).czlowiek)) {
      // lider wyścigu; przy wyższej trudności człowiek jest celem pierwszym
      const czl = x => (stan.narody[x].gracz === 'czlowiek' ? trud(stan).czlowiek * 15 : 0);
      const bl = x => M.bliskoWygranej(stan, x);
      cel = zywe.filter(x => stan.narody[x].zad && bl(x) >= 45 - czl(x) && bl(x) > bl(n) - czl(x) && obcy(x)).sort((a, b) => bl(b) + czl(b) - bl(a) - czl(a))[0] || null;
    }
    // zadania wymagają operacji bojowych: wybierz to, czego brakuje, i cel, przy którym szansa jest największa
    const kolejka = [];
    if (potrz.rajd > 0) kolejka.push('rajd');
    if (potrz.nalot > 0) kolejka.push('bombowce');
    if (potrz.morskie > 0) kolejka.push('konwoj', 'blokada');
    const dlaZadania = kolejka.length > 0 || potrz.bojowe > 0;
    for (const r of ['desant', 'bombowce', 'rajd', 'konwoj', 'blokada', 'kolej', 'spadochron', 'drony', 'miny']) if (!kolejka.includes(r)) kolejka.push(r);
    const dostepne = kolejka.filter(r => moge(r));
    if (!cel && dlaZadania && dostepne.length) {
      const szansa = x => Math.max(...dostepne.filter(r => !['desant', 'kolej', 'spadochron'].includes(r) && !M.bladZasiegu(stan, n, x, M.SPECJALNE[r])).map(r => M.szansaSpecjalnej(stan, n, x, r)), 0);
      const kand = zywe.filter(obcy).map(x => [x, szansa(x) - M.relacja(stan, n, x) / 400]).sort((a, b) => b[1] - a[1]);
      if (kand.length && kand[0][1] >= 0.5) cel = kand[0][0];
    }
    if (!cel) return;
    for (const r of kolejka) {
      if (!N.zyje || !stan.narody[cel].zyje || !moge(r) || M.bladZasiegu(stan, n, cel, M.SPECJALNE[r])) continue;
      const wojna = M.wWojnie(stan, n, cel);
      if ((r === 'desant' || r === 'kolej' || r === 'spadochron') && !wojna) continue;
      if (r === 'kolej' && !(stan.narody[cel].kolej > 0)) continue;
      if (r === 'miny' && !stan.narody[cel].obiekty.some(o => o.typ === 'port')) continue;
      if (r === 'spadochron') {   // desant tylko na miasto przy granicy i przy wyraźnej przewadze
        const m = M.miasta(stan, cel).find(x => !x.okr && Object.keys(M.sasiedzi(stan, x.t) || {}).some(t => stan.t[t] && stan.t[t].w === n));
        if (m && M.silaWojska(stan, n) > M.silaWojska(stan, cel) * 1.3) M.akcja(stan, n, { typ: 'specjalna', rodzaj: r, cel, miasto: m.id });
        continue;
      }
      if (r === 'konwoj' && !stan.narody[cel].dostawy.length) continue;
      if (r === 'blokada' && (M.blokadaMorska(stan, cel) || M.zd(stan, cel).bezBlokad)) continue;
      if (M.szansaSpecjalnej(stan, n, cel, r) < 0.4) continue;
      zrob(r, cel);
      if (!M.wWojnie(stan, n, cel)) break;   // w czasie pokoju najwyżej jedna wroga operacja na turę
    }
  }

  // Zadania: złoto do banku, pomoc zagraniczna, a zadanie, które długo nie idzie – wymiana na inne
  function zadania(stan, n, N, potrz) {
    if (!N.zyje) return;
    // ochrona prewencyjna: w czasie wojny, po niedawnym ataku albo gdy państwo jest blisko zwycięstwa
    const wojna = M.wrogowie(stan, n).length > 0, pod = N.napad && stan.runda - N.napad <= 2, lider = N.zad && M.bliskoWygranej(stan, n) >= 60;
    if ((wojna || pod || lider) && M.tarcze(stan, n).length < (wojna ? 2 : 1) && N.skarb > REZERWA + 30 + M.kosztOchrony(stan, n) * 2) M.akcja(stan, n, { typ: 'ochrona' });
    // głowica jądrowa (elektrownia atomowa na poziomie 3): gdy grozi wojna albo przy dużej nadwyżce – uran na zadania i elektrownie zostaje
    const kosztG = M.kosztGlowicy(stan, n).pieniadze, potrzUran = (potrz.sur.uran || 0) + 4 + 2 * M.mocBudynkow(stan, n, 'atomowa'), naZadanie = (potrz.glowice || 0) > (N.glowice || 0) + (N.glowiceW || []).length;
    if (!M.bladGlowicy(stan, n) && N.sur.uran >= M.ZASADY.atom.glowica.sur.uran + (naZadanie ? 2 : potrzUran) && N.skarb > REZERWA + 60 + kosztG
        && (naZadanie || ((N.glowice || 0) < 5 && (wojna || pod || (N.skarb > 300 && M.los(stan) < 0.3))))) M.akcja(stan, n, { typ: 'glowica' });
    // elektrownia atomowa do zadania „Atom” (poziom 3 – dopiero wtedy głowice): rozbudowa, gdy stać
    if ((potrz.atom || 0) > M.poziomAtomu(stan, n) && N.bud.atomowa > 0) {
      const i = N.obiekty.findIndex(o => o.typ === 'atomowa' && !o.wl && (o.poz || 1) < potrz.atom), k = i >= 0 ? M.kosztRozbudowy(stan, n, i) : null;
      if (k && N.skarb >= k.pieniadze * 1.2 + REZERWA && Object.entries(k.sur || {}).every(([x, q]) => N.sur[x] >= q)) M.akcja(stan, n, { typ: 'rozbuduj', i });
      else if (k) for (const [x, q] of Object.entries(k.sur || {})) if (N.sur[x] < q) potrz.sur[x] = Math.max(potrz.sur[x] || 0, q + 2);
    }
    if ((potrz.glowice || 0) > 0) potrz.sur.uran = Math.max(potrz.sur.uran || 0, M.ZASADY.atom.glowica.sur.uran + 4);
    // sojusznicy: prośba o pomoc w czasie wojny albo gdy brakuje pieniędzy
    if (wojna || N.skarb < REZERWA) for (const x of M.sojusznicy(stan, n)) if (!N.prosby[x] || stan.runda - N.prosby[x] >= M.ZASADY.prosba.tury) M.akcja(stan, n, { typ: 'prosba', cel: x });
    if (!N.zad) return;
    const zapas = REZERWA + 40;
    // złoto do banku: do zadania, a mocarstwo wpłaca też nadwyżkę (rezerwa złota podnosi podatki)
    const zostaw = potrz.zloto > N.bank.ile ? 0 : potrz.sur.zloto || 0;
    if ((potrz.zloto > N.bank.ile || M.mocarstwo(stan, n)) && N.sur.zloto > zostaw) M.akcja(stan, n, { typ: 'bankWplac', ile: Math.floor(N.sur.zloto - zostaw) });
    const cele = potrz.relacje.filter(x => stan.narody[x].zyje && !M.wWojnie(stan, n, x));
    if (potrz.pomoc > 0 && N.skarb > zapas + potrz.pomoc) {
      const kand = cele.length ? cele : Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !M.wWojnie(stan, n, x)).sort((a, b) => M.relacja(stan, n, b) - M.relacja(stan, n, a)).slice(0, 1);
      if (kand.length) M.akcja(stan, n, { typ: 'dar', cel: kand[0], kwota: Math.ceil(potrz.pomoc) });
    }
    for (const x of cele) {
      const kwota = Math.max(5, Math.round(M.podatki(stan, x).brutto * 0.4));
      if (N.skarb > zapas + kwota * 2) M.akcja(stan, n, { typ: 'dar', cel: x, kwota });
    }
    N.zad.male.forEach((z, i) => {
      if (z && stan.runda - z.od >= 8 && N.skarb > zapas + 3 * M.kosztWymiany(stan, n)) M.akcja(stan, n, { typ: 'wymienZadanie', i });
    });
  }

  // Rozwój działów – bez kupowania poziomów: centra szkoleń, śledztwa w budynkach, placówki dyplomatyczne, naukowcy z zagranicy.
  // Zwraca surowce, których brakuje na potrzebne budynki (dokupią je zamówienia w tej turze).
  function rozwoj(stan, n, N, wojna, potrz) {
    const chce = {}, d = N.d, zuz = M.zuzycie(stan, n).razem;
    const rezerwa = REZERWA + naSurowce(stan, n) * Object.values(zuz).reduce((a, b) => a + b, 0);
    const wolne = () => N.skarb - rezerwa;
    const brak = k => (potrz.d[k] || 0) > d[k];
    // 0. firmy to cała gospodarka: surowce na następną firmę zamawia się zawczasu
    // (mocarstwo z nadwyżką pieniędzy planuje kilka budów naraz – surowców zamawia na tyle firm, ile go stać, najwyżej 4)
    const kf = M.kosztBudowy(stan, n, 'firma', 'budowa');
    const ileFirm = M.mocarstwo(stan, n) ? Math.max(1, Math.min(4, Math.floor((N.skarb - rezerwaTur(stan, n, N, wojna)) / Math.max(1, kf.pieniadze)))) : 1;
    for (const [s, q] of Object.entries(kf.sur)) if (N.sur[s] < q * ileFirm + (zuz[s] || 0) * 3) chce[s] = Math.max(chce[s] || 0, q * ileFirm + (zuz[s] || 0) * 4);
    // 1. śledztwa: państwo zna liczbę afer i siatek (dział), ale nie miejsce – koło wokół losowego własnego budynku
    sledztwa(stan, n, N, potrz);
    // 2. centra szkoleń (jedno na turę): dział potrzebny do zadania, poza tym technologia i kontrwywiad przy wielu aferach
    const cele = [];
    if (brak('technologia')) cele.push('centrum');
    if (brak('wywiadZ')) cele.push('akademia');
    if (brak('wywiadW') || d.korupcja + d.wplywy >= 3) cele.push('szkolaKW');
    if (stan.runda > 3 && wolne() > 150) cele.push('centrum');
    if (N.agresja > 0.1 && wolne() > 220) cele.push('akademia');
    if (wolne() > 300) cele.push('szkolaKW');
    for (const t of [...new Set(cele)]) {
      if (M.liczbaBudynkow(stan, n, t, true) >= M.limitBudynku(stan, n, t) || N.budowy.some(b => b.typ === t)) continue;
      const k = M.kosztBudowy(stan, n, t, 'budowa');
      const braki = Object.entries(k.sur).filter(([s, q]) => N.sur[s] < q + (zuz[s] || 0) * 3);
      if (braki.length) { for (const [s, q] of braki) chce[s] = Math.max(chce[s] || 0, q + (zuz[s] || 0) * 4); continue; }
      if (wolne() >= k.pieniadze * 1.3 && M.akcja(stan, n, { typ: 'buduj', budynek: t, tryb: 'budowa' }).ok) break;
    }
    // 2a. dofinansowanie uczelni i szkół: gdy brakuje działu do zadania albo pieniędzy jest dużo (najmniejszy pakiet, który się opłaca)
    if (M.mocarstwo(stan, n) && !M.pakiet(stan, n) && ['liceum', 'uczelnia', 'centrum', 'akademia', 'szkolaKW'].some(t => N.bud[t] > 0)) {
      const P = M.ZASADY.nauka.pakiety, chce = brak('technologia') || brak('wywiadZ') || brak('wywiadW');
      const r = wolne() > 400 ? 'duzy' : wolne() > 200 || (chce && wolne() > 120) ? 'sredni' : chce && wolne() > 60 ? 'maly' : null;
      if (r && wolne() >= P[r].koszt * 2) M.akcja(stan, n, { typ: 'dofinansowanie', rodzaj: r });
    }
    // 2b. laboratorium: gdy naukowcy doszli do limitu, a zadanie albo pieniądze każą iść dalej (potrzebny kobalt)
    //     albo gdy brakuje technologii wojska – do sprzętu i operacji z zadań (zwiad, blokada 2, desant 3, nalot z zaskoczenia 6)
    //     i do zwykłego rozwoju armii (co ile tur poziom wyżej: ZASADY.komputer, tech)
    const T = AI.styl ? AI.styl(stan).tech : [10, 4], doProgramu = M.mocarstwo(stan, n) && M.celKomputera && M.celKomputera(stan, n) === 'nauka' ? M.ZASADY.zwyciestwo.nauka.tw[Math.min(4, M.program(stan, n).et)] : 0;
    const celTw = !M.mocarstwo(stan, n) ? 0 : Math.max(Math.min(T[1], stan.runda / T[0]), stan.runda >= 8 ? doProgramu : 0, ...Object.keys(potrz.sprz).map(t => M.wymaganaTechnologia(t)),
      potrz.nalot > 0 ? 6 : 0, potrz.zwiady > 0 || potrz.morskie > 0 || potrz.bojowe > 0 ? 2 : 0);
    const brakTw = M.techWojska(N) < celTw - 1e-9;
    if (M.mocarstwo(stan, n) && M.liczbaBudynkow(stan, n, 'laboratorium', true) < M.BUDYNKI.laboratorium.max && !N.budowy.some(b => b.typ === 'laboratorium')
        && (brakTw || M.poziomy(N).technologia >= M.limitNaukowcow(N) - 0.3 || (potrz.bud.laboratorium || 0) > 0 || wolne() > 260)) {
      const k = M.kosztBudowy(stan, n, 'laboratorium', 'budowa');
      const braki = Object.entries(k.sur).filter(([s, q]) => N.sur[s] < q + (zuz[s] || 0) * 3);
      if (braki.length) for (const [s, q] of braki) chce[s] = Math.max(chce[s] || 0, q + (zuz[s] || 0) * 4);
      else if (wolne() >= k.pieniadze * (brakTw ? 1.1 : 1.3)) M.akcja(stan, n, { typ: 'buduj', budynek: 'laboratorium', tryb: 'budowa' });
    }
    if (brakTw && N.bud.laboratorium > 0) {
      // laboratoria potrzebują kobaltu, a przy braku technologii – rozbudowy (najniższy poziom najpierw)
      chce.kobalt = Math.max(chce.kobalt || 0, M.mocBudynkow(stan, n, 'laboratorium') * M.ZASADY.nauka.kobalt * 4);
      const kand = N.obiekty.map((o, i) => ({ o, i, k: o.typ === 'laboratorium' && !o.wl ? M.kosztRozbudowy(stan, n, i) : null }))
        .filter(x => x.k && x.k.pieniadze * 1.1 <= wolne() && Object.entries(x.k.sur || {}).every(([s, q]) => N.sur[s] >= q))
        .sort((a, b) => (a.o.poz || 1) - (b.o.poz || 1));
      if (kand.length) M.akcja(stan, n, { typ: 'rozbuduj', i: kand[0].i });
    }
    // 3. naukowcy z zagranicy (tylko mocarstwa – zwykłe państwa nie podkupują graczom naukowców): do zadania, przy brakach technologii
    //    albo z nadmiaru pieniędzy – stamtąd, gdzie zysk największy
    if (M.mocarstwo(stan, n) && (potrz.naukowcy > 0 || brak('technologia') || (wolne() > 120 && M.los(stan) < 0.3))) {
      const kand = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !M.wSojuszu(stan, n, x)).map(x => [x, M.naukowcy(stan, n, x)])
        .filter(([, w]) => w.ok && wolne() >= w.koszt + 10)
        .sort((a, b) => b[1].zysk - a[1].zysk || M.relacja(stan, n, b[0]) - M.relacja(stan, n, a[0]));
      if (kand.length) M.akcja(stan, n, { typ: 'naukowcy', cel: kand[0][0] });
    }
    // 4. ambasady i konsulaty
    placowki(stan, n, N, potrz, wolne);
    return chce;
  }
  // Śledztwa i ich skutki: wykryte afery – wymiana kadry, wykryte siatki – wydalenie agentów
  function sledztwa(stan, n, N, potrz) {
    const zalatw = () => N.obiekty.forEach((o, i) => {
      if (o.korW && N.skarb >= M.kosztKadry(stan, n, i) + REZERWA + 10) M.akcja(stan, n, { typ: 'kadra', i });
      if (o.siatkaW && !(stan.narody[o.siatka] && M.wSojuszu(stan, n, o.siatka) && M.los(stan) < 0.5)) M.akcja(stan, n, { typ: 'wydal', i });
    });
    zalatw();
    // budynki po sabotażu: komputer odbudowuje od razu, gdy go stać
    N.obiekty.forEach((o, i) => { if (o.sab && !o.naprawa && N.skarb >= M.kosztOdbudowy(stan, n, i) + REZERWA) M.akcja(stan, n, { typ: 'odbuduj', i }); });
    if (!(N.d.korupcja + N.d.wplywy > 0) && !(potrz.czystka > 0)) return;
    // śledztwo obejmuje jedno miasto z okolicą: losowy budynek = miasto wybrane z wagą liczby budynków; nie wydaje rezerwy
    const z = N.obiekty.filter(o => o.p && o.m && (M.miasto(stan, o.m) || {}).kto === n), juz = new Set();
    for (let ile = Math.min(M.limitSledztw(stan, n), 1 + Math.floor((N.d.korupcja + N.d.wplywy) / 3)) - (N.sled || 0); ile > 0 && z.length && N.skarb >= M.kosztSledztwa(stan, n) + REZERWA; ile--) {
      const o = z[Math.floor(M.los(stan) * z.length)];
      if (juz.has(o.m)) continue;
      juz.add(o.m);
      if (!M.akcja(stan, n, { typ: 'sledztwo', miasto: o.m }).ok) break;
    }
    zalatw();
  }
  // Placówki: ambasady tam, gdzie wymaga ich zadanie albo dyplomacja; konsulaty u mocarstw, partnerów handlowych i dostawców
  function placowki(stan, n, N, potrz, wolne) {
    if (M.wrogowie(stan, n).length && wolne() < 150) return;
    const P = M.ZASADY.placowki, amb = M.placowkiNarodu(stan, n).filter(p => p.rodzaj === 'ambasada').length;
    const chceAmb = potrz.placowki > amb || (potrz.d.dyplomacja || 0) > N.d.dyplomacja;
    if (!chceAmb && M.los(stan) > 0.25) return;
    const kand = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !M.wWojnie(stan, n, x) && M.relacja(stan, n, x) >= P.minRelacje)
      .map(x => {
        const jest = M.placowka(stan, n, x), rodzaj = jest ? (jest.rodzaj === 'konsulat' && chceAmb ? 'ambasada' : null) : chceAmb ? 'ambasada' : 'konsulat';
        const waga = (M.mocarstwo(stan, x) ? 3 : 1) + (M.maUmowe(stan, n, x) ? 2 : 0) + (M.kontraktyNarodu(stan, n).some(k => k.od === x) ? 2 : 0) + M.relacja(stan, n, x) / 40 + M.los(stan);
        return { x, rodzaj, waga };
      }).filter(k => k.rodzaj).sort((a, b) => b.waga - a.waga);
    if (!kand.length) return;
    const koszt = M.kosztPlacowki(stan, n, kand[0].rodzaj, kand[0].x);
    if (koszt !== null && wolne() >= koszt * 1.5 + 10) M.akcja(stan, n, { typ: 'placowka', cel: kand[0].x, rodzaj: kand[0].rodzaj });
  }

  // Działania wojenne: ofensywa przy przewadze, czasem nalot albo uderzenie rakietowe
  function wojenne(stan, n, N) {
    // wersja 18: granica z wrogim sąsiadem (relacje < −20, bez wojny): okopy albo pole minowe, najwyżej 2 na granicę i 1 na turę
    if (N.zyje && !M.wrogowie(stan, n).length && N.skarb > REZERWA + 60) {
      const zuz = M.zuzycie(stan, n).razem;
      for (const x of M.sasiedniNarody(stan, n)) {
        if (!stan.narody[x].zyje || M.wSojuszu(stan, n, x) || M.relacja(stan, n, x) >= -20 || M.silaWojska(stan, x) < M.silaWojska(stan, n) * 0.8) continue;
        const m = M.miejsceUmocnienia(stan, n, x);
        if (!m || (stan.umocnienia || []).filter(u => u.kto === n && (u.t === m.t || u.t2 === m.t)).length >= 2) continue;
        const typ = (N.sur.zelazo || 0) >= 1 + (zuz.zelazo || 0) * 2 && M.los(stan) < 0.5 ? 'miny' : 'okopy';
        if (M.akcja(stan, n, { typ: 'umocnij', rodzaj: typ, t: m.t, p: m.p, kier: m.kier }).ok) break;
      }
    }
    for (const x of M.wrogowie(stan, n)) {
      if (!N.zyje || !M.wWojnie(stan, n, x)) continue;
      // postawa na froncie: silniejszy naciera, słabszy (albo wyraźnie przegrywający) okopuje się
      const stosunek = M.silaNatarcia(stan, n, x) / M.silaObrony(stan, x, n), po = M.postep(stan, n, x);
      const chce = stosunek >= 1.1 && po > -40 ? 'natarcie' : stosunek <= 0.8 || po <= -40 ? 'obrona' : 'rownowaga';
      if (chce !== M.postawa(stan, n, x)) M.akcja(stan, n, { typ: 'postawa', cel: x, postawa: chce });
      // działania przesuwające front: tylko gdy prognoza jest dobra i zostaje zapas surowców na utrzymanie wojska
      const zuz = M.zuzycie(stan, n).razem;
      const stac = r => { const k = M.kosztAtaku(stan, n, r, x); return !M.brakSprzetu(stan, n, M.ATAKI[r].wym) && !M.bladZasiegu(stan, n, x, M.ATAKI[r]) && N.skarb >= k.pieniadze + REZERWA + 15 && Object.entries(k.sur).every(([s, q]) => N.sur[s] >= q + (zuz[s] || 0) * 2); };
      const proba = (r, warunek, ile = 1) => { if (M.zostaloFrontu && M.zostaloFrontu(stan, n, x) === 0) return; if (!N.zyje || !M.wWojnie(stan, n, x) || !stac(r)) return; const p = M.prognozaAtaku(stan, n, x, r); if (!p || !warunek(p)) return; const w = M.akcja(stan, n, { typ: 'atak', rodzaj: r, cel: x }); if (w.ok && ile > 1) proba(r, warunek, ile - 1); };
      const razy = N.skarb > 1.2 * M.podatki(stan, n).netto ? 3 : N.skarb > 0.6 * M.podatki(stan, n).netto ? 2 : 1;   // bogaty powtarza udane natarcia
      const lad = M.frontLadowy(stan, n, x);
      // najpierw ostrzał – burzy fortyfikacje wroga przed szturmem
      if (lad) proba('artyleria', p => p.ruch >= 5 || M.bonusUmocnien(stan, x, n) > 0);
      if (chce !== 'obrona') {
        if (lad) proba('ofensywa', p => p.ruch >= 6, razy);
        if (lad) proba('pancerne', p => p.szansa >= 0.55, razy);
      }
      if (lad && po <= -15) proba('kontratak', p => p.ruch >= 8);
      proba('powietrzne', p => p.ruch >= 5);
      proba('morskie', p => p.ruch >= 5);
      if (!N.zyje || !M.wWojnie(stan, n, x)) continue;
      // szturm okrążonych miast wroga: gdy szansa jest dobra albo miasto już głoduje
      for (const m of (stan.miasta || []).filter(m => m.kto === x && m.okr && m.okr.zw === n)) {
        const k = M.kosztSzturmu(stan, n, m), sz = M.szansaSzturmu(stan, n, m);
        if ((sz >= 0.45 || (m.okr.glod && sz >= 0.3)) && N.skarb >= k.pieniadze + REZERWA + 20 && Object.entries(k.sur).every(([s, q]) => N.sur[s] >= q + (zuz[s] || 0) * 2)) M.akcja(stan, n, { typ: 'szturm', m: m.id });
        if (!N.zyje || !M.wWojnie(stan, n, x)) break;
      }
      if (!N.zyje || !M.wWojnie(stan, n, x)) continue;
      const naloty = ['nalot', 'uderzenie'].filter(r => stac(r) && M.szansaAtaku(stan, n, x, r) >= 0.4);
      if (N.skarb > 45 && naloty.length && M.los(stan) < 0.35) M.akcja(stan, n, { typ: 'atak', rodzaj: naloty[Math.floor(M.los(stan) * naloty.length)], cel: x });
      // fortyfikacje: przy przegrywanym froncie albo przewadze wroga – okopy, a bogaty stawia bunkry i umocnione rejony
      // (wygrywający czasem umacnia zajętą ziemię przed kontratakiem)
      if (N.zyje && M.wWojnie(stan, n, x) && (po < 0 || stosunek < 1.2 || (po > 15 && M.los(stan) < 0.3)) && M.umocnieniaNaFroncie(stan, n, x).length < 3) {
        // pierwszy z listy, na który starcza żelaza (z zapasem na bieżące zużycie); bez żelaza zostają okopy
        const ma = t => Object.entries(M.UMOCNIENIA[t].sur).every(([s, q]) => N.sur[s] >= q + (zuz[s] || 0) * 2);
        const lista = N.skarb > REZERWA + 150 ? (M.los(stan) < 0.3 ? ['rejon', 'bunkry', 'miny', 'okopy'] : ['bunkry', 'miny', 'okopy']) : N.skarb > REZERWA + 40 ? (M.los(stan) < 0.5 ? ['miny', 'okopy'] : ['okopy']) : [];
        const typ = lista.find(ma) || null;
        const m = typ ? M.miejsceUmocnienia(stan, n, x) : null;
        if (m) M.akcja(stan, n, { typ: 'umocnij', rodzaj: typ, t: m.t, p: m.p, kier: m.kier });
      }
    }
  }

  // Miasta (wersja 18): rozbudowa pełnego miasta, umocnienia zagrożonych miast w czasie wojny, kolej, czasem nowe miasto
  function miasta(stan, n, N, wojna, potrz = {}) {
    // polityka ludnościowa: dopłaty dla rodzin, gdy brakuje ludzi, a miasta mają miejsce; kontrola urodzeń przy dużym bezrobociu; inaczej neutralna
    if (M.mocarstwo(stan, n) && (N.polOd === undefined || stan.runda - N.polOd >= M.POLITYKA_TURY)) {
      const r = M.rynekPracy(stan, n), bz = r.lud ? r.wolni / r.lud : 0, miejsce = r.max ? r.lud / r.max : 1, teraz = N.pol ? N.pol.typ : '';
      const chce = bz < 0.25 && miejsce < 0.9 && N.skarb > REZERWA + 60 ? 'prorodzinna' : bz > 0.55 && miejsce > 0.85 ? 'kontrola' : teraz === 'prorodzinna' && bz < 0.35 && miejsce < 0.95 ? teraz : '';
      if (chce !== teraz) M.akcja(stan, n, { typ: 'polityka', co: chce });
    }
    // miasta idą przed hutą i fabrykami: ruda na rozbudowę nie czeka na zapas dla huty (bez ludzi i miejsc stoi cały rozwój)
    const stac = (k, zapas) => !!k && N.skarb >= k.pieniadze * zapas + REZERWA + 20 && Object.entries(k.sur || {}).every(([s, q]) => N.sur[s] >= q);
    const moje = M.miasta(stan, n).filter(m => !m.wl && !m.okr);
    // rozbudowa: miasto bez wolnych miejsc albo rąk do pracy, albo z ludnością pod sufitem (najpierw najtańsza)
    const ciasne = moje.filter(m => { const z = M.zatrudnienie(stan, m); return z.zajete >= z.miejsca - 1 || z.wolni < 100 || m.lud >= M.maxLudnosc(m) * 0.95; })
      .map(m => ({ m, k: M.kosztMiasta(stan, n, m.id) })).filter(x => x.k).sort((a, b) => a.k.pieniadze - b.k.pieniadze);
    let dwa = M.mocarstwo(stan, n) ? 2 : 1;
    // port stawia się tylko w dużym mieście nad morzem: mocarstwo bez portu najpierw rozbudowuje swoje największe miasto portowe
    if (!wojna && M.mocarstwo(stan, n) && !N.bud.port && stan.runda > 2 && !N.budowy.some(b => b.typ === 'port')) {
      const m = moje.filter(m => m.morze && !m.za).sort((a, b) => b.poz - a.poz)[0], k = m && m.poz < M.BUDYNKI.port.minMiasto ? M.kosztMiasta(stan, n, m.id) : null;
      if (k) { if (stac(k, 1.2) && M.akcja(stan, n, { typ: 'rozbudujMiasto', m: m.id }).ok) dwa--; else if (N.skarb >= k.pieniadze) ciasne.unshift({ m, k }); }
    }
    for (const x of ciasne) if (dwa > 0 && stac(x.k, wojna ? 2 : 1.3) && M.akcja(stan, n, { typ: 'rozbudujMiasto', m: x.m.id }).ok) dwa--;
    // stać je na rozbudowę, ale brakuje rudy: zamówi ją w kontraktach (N.brakRozwoju)
    if (dwa > 0 && ciasne.length && N.skarb >= ciasne[0].k.pieniadze * 1.3 + REZERWA) {
      const c = ciasne[0], brak = {}; if (c) for (const [s, q] of Object.entries(c.k.sur || {})) if (N.sur[s] < q * 2) brak[s] = q * 2 - N.sur[s];
      N.brakMiast = Object.keys(brak).length ? { r: stan.runda, sur: brak } : undefined; if (!N.brakMiast) delete N.brakMiast;
    } else delete N.brakMiast;
    // zadanie „Metropolia”: największe miasto w górę, aż dojdzie do wymaganego poziomu
    if ((potrz.miasto || 0) > Math.max(0, ...moje.map(m => m.poz))) {
      const m = moje.slice().sort((a, b) => b.poz - a.poz)[0], k = m ? M.kosztMiasta(stan, n, m.id) : null;
      if (k && stac(k, 1.2)) M.akcja(stan, n, { typ: 'rozbudujMiasto', m: m.id });
    }
    // umocnienia miast na terytoriach, o które toczy się walka (najwyżej 3 poziomy)
    if (wojna) for (const x of M.wrogowie(stan, n)) {
      const c = M.celFrontu(stan, x, n);
      for (const m of M.miasta(stan, n).filter(m => c && m.t === c.cel && (m.um || 0) < 3)) { const k = M.kosztUmocnienMiasta(stan, n, m.id); if (stac(k, 1.5)) M.akcja(stan, n, { typ: 'umocnijMiasto', m: m.id }); }
    }
    // kolej: w czasie pokoju, gdy jest zapas
    if (!wojna && N.skarb > REZERWA + 120 && M.los(stan) < 0.2 && stac(M.kosztKolei(stan, n), 2)) M.akcja(stan, n, { typ: 'kolej' });
    else if ((potrz.kolej || 0) > (N.kolej || 0) && stac(M.kosztKolei(stan, n), 1.2)) M.akcja(stan, n, { typ: 'kolej' });   // zadanie „Sieć kolejowa”
    // nowe miasto: bogate mocarstwo, którego wszystkie miasta są pełne
    if (!wojna && M.mocarstwo(stan, n) && moje.length && ciasne.length === moje.length && N.skarb > REZERWA + 200 && M.los(stan) < 0.25 && stac(M.kosztNowegoMiasta(stan, n), 2)) {
      const kand = [];
      for (const t of M.terytoriaNarodu(stan, n).filter(t => stan.t[t].r === n)) for (const p of ((global.KSZTALTY || {})[M.daneScen(stan)] || {})[t] ? global.KSZTALTY[M.daneScen(stan)][t].m : []) if (!M.bladNowegoMiasta(stan, n, t, p)) kand.push({ t, p });
      if (kand.length) { const x = kand[Math.floor(M.los(stan) * kand.length)]; M.akcja(stan, n, { typ: 'miasto', t: x.t, p: x.p }); }
    }
  }

  // Wojsko: fabryki zbrojeniowe, rekrutacja piechoty w koszarach, zamówienia sprzętu (we własnych fabrykach albo za granicą).
  // Komputer kupuje sprzęt potrzebny do zadań, a w czasie wojny i zagrożenia – „pakiety” sprzętu frontowego.
  const PAKIETY = {
    lad: { abrams: 6, bradley: 5, m109: 2, himars: 1, hemtt: 3 },
    lot: { f16: 4, f35: 2, a10: 2, mq9: 1 },
    mor: { constellation: 2, burke: 1, virginia: 1 },
    transport: { america: 1, constellation: 1 },
    opl: { patriot: 1 }
  };
  // ile sztuk danego typu państwo n ma już zamówionych (we wszystkich fabrykach świata)
  const wKolejce = (stan, n, typ) => Object.values(stan.narody).reduce((a, P) => a + (P.produkcja || []).reduce((b, z) => b + (z.dla === n && z.typ === typ ? z.zostalo : 0), 0), 0);
  // wartość sprzętu państwa (×10 mln $, po cenach bazowych)
  const wartoscSprzetu = N => Object.entries(N.sprzet || {}).reduce((a, [t, q]) => a + (M.SPRZET[t] ? q * M.SPRZET[t].cena : 0), 0);
  function zbrojenia(stan, n, N, wojna, potrz, chce, odlozone = 0) {
    if (!N.zyje || (AI.stopZbrojen && AI.stopZbrojen(stan, n, wojna))) return;   // traktaty wojskowe (js/rownowaga.js)
    const a = N.agresja, zagrozenie = wojna || M.sasiedniNarody(stan, n).some(x => M.relacja(stan, n, x) < -40);
    const zuz = M.zuzycie(stan, n).razem;
    const rezerwa = REZERWA + 20 + naSurowce(stan, n) * Object.values(zuz).reduce((x, y) => x + y, 0);
    const wolne = () => Math.max(0, N.skarb - rezerwa);
    // bogate mocarstwo (pieniądze leżą, bo brakuje surowców albo rąk do pracy) przeznacza na armię większą część nadwyżki
    const bogacz = M.mocarstwo(stan, n) && stan.runda > 5 && N.skarb > 1.2 * M.podatki(stan, n).netto;
    let budzet = Math.max(odlozone, wolne() * (wojna ? 0.6 : bogacz ? 0.45 : zagrozenie ? 0.3 : Math.min(0.3, 0.08 + a)));
    const mocarstwo = M.mocarstwo(stan, n);
    // gospodarka wojenna: w czasie wojny, gdy fabryki mają zamówienia i kraj jest spokojny; w pokoju wyłączona
    const praca = N.produkcja.some(z => z.typ !== 'piechota');
    if (!N.gw && wojna && praca && N.d.stabilnosc >= 0) M.akcja(stan, n, { typ: 'gospodarkaWojenna', wl: true });
    else if (N.gw && (!wojna || N.d.stabilnosc <= -2)) M.akcja(stan, n, { typ: 'gospodarkaWojenna', wl: false });
    // 1. fabryki (najwyżej jedna nowa na turę): koszary, a potem to, czego wymagają zadania i wojna
    const chceFabryk = [], po = r => stan.runda > r * (AI.styl ? AI.styl(stan).fabryki : 1);   // od której tury staje kolejna fabryka (zależnie od poziomu trudności)
    if (wojna || zagrozenie || a > 0.04 || (potrz.d.wojsko || 0) > N.d.wojsko || (mocarstwo && po(3))) chceFabryk.push('koszary');
    for (const typ of Object.keys(potrz.sprz)) chceFabryk.push(M.SPRZET[typ].fab);
    if (potrz.fabryki > 0) chceFabryk.push(...M.FABRYKI);
    if (wojna || a > 0.08 || (mocarstwo && po(5))) chceFabryk.push('zaklPancerne', 'zaklArtylerii');
    if (mocarstwo && (wojna || a > 0.05 || po(7))) chceFabryk.push('zaklLotnicze');
    if (mocarstwo && N.bud.port && (a > 0.04 || po(10))) chceFabryk.push('stoczniaWoj');
    if (mocarstwo && (wojna || po(15))) chceFabryk.push('zaklRakietowe', 'zaklPojazdow');
    let postawione = 0;   // przy większych odłożonych pieniądzach mocarstwo stawia dwie fabryki naraz
    for (const f of [...new Set(chceFabryk)]) {
      if (N.bud[f] || N.budowy.some(b => b.typ === f)) continue;
      if (!N.bud[f] && M.BUDYNKI[f].max && M.liczbaBudynkow(stan, n, f, true) >= M.limitBudynku(stan, n, f)) continue;
      const k = M.kosztBudowy(stan, n, f, 'budowa');
      const brak = Object.entries(k.sur).filter(([s, q]) => N.sur[s] < q + (zuz[s] || 0) * (mocarstwo ? 1 : 3));   // mocarstwo ma stałe kontrakty, nie musi trzymać zapasu na trzy tury
      // brakuje surowców na fabrykę – zamówienia surowców w tej turze je dokupią (pierwsza brakująca fabryka)
      if (brak.length && !mocarstwo && AI.dokupMale && AI.dokupMale(stan, n, N, k.sur, Math.min(budzet, wolne()) - k.pieniadze) >= 0) brak.length = 0;
      if (brak.length) { if (chce) for (const [s, q] of brak) chce[s] = Math.max(chce[s] || 0, q + (zuz[s] || 0) * 4); continue; }
      if ((wolne() >= k.pieniadze * 1.2 + 20 || (odlozone >= k.pieniadze && N.skarb >= k.pieniadze)) && M.akcja(stan, n, { typ: 'buduj', budynek: f, tryb: 'budowa' }).ok) { budzet = Math.max(0, budzet - k.pieniadze); if (++postawione >= (mocarstwo && budzet > 25 ? 2 : 1)) break; }
    }
    // bogate mocarstwo z zapchanymi fabrykami stawia drugą tego samego rodzaju
    if (bogacz && !postawione && budzet > 20) {
      const f = M.FABRYKI.filter(x => N.bud[x] >= 1 && !N.budowy.some(b => b.typ === x) && M.liczbaBudynkow(stan, n, x, true) < M.limitBudynku(stan, n, x) && M.czasProdukcji(stan, n, x) > 2).sort((x, y) => M.czasProdukcji(stan, n, y) - M.czasProdukcji(stan, n, x))[0];
      const k = f && M.kosztBudowy(stan, n, f, 'budowa');
      if (k && k.pieniadze <= budzet && Object.entries(k.sur).every(([s, q]) => N.sur[s] >= q + (zuz[s] || 0)) && M.akcja(stan, n, { typ: 'buduj', budynek: f, tryb: 'budowa' }).ok) budzet -= k.pieniadze;
    }
    // zamówienie: we własnej fabryce, a gdy jej nie ma – u najtańszego sprzedawcy; nie więcej niż ~3 tury produkcji naprzód
    const zamow = (typ, ile) => {
      const S = M.SPRZET[typ];
      if (!(ile >= 1) || budzet < 1) return false;
      let od = null;
      // bez własnej fabryki albo bez technologii na ten sprzęt – import od najtańszego sprzedawcy, który go zna
      // (albo gdy własna fabryka jest zapchana zamówieniami – wtedy też kupuje za granicą)
      const zapchana = !!N.bud[S.fab] && !S.piechota && M.czasProdukcji(stan, n, S.fab) > 3 && N.produkcja.some(z => M.SPRZET[z.typ].fab === S.fab);
      if (!N.bud[S.fab] || zapchana || !M.znaTechnologie(stan, n, typ)) {
        if (S.piechota) return false;
        od = M.sprzedawcy(stan, n, typ).sort((x, y) => M.cenaSprzetu(stan, n, typ, x) - M.cenaSprzetu(stan, n, typ, y))[0];
        if (!od) return false;
      }
      const prod = od || n, moc = M.mocProdukcji(stan, prod, S.fab);
      if (M.czasProdukcji(stan, prod, S.fab) > (od ? 4 : 3) + (bogacz ? 2 : 0) && stan.narody[prod].produkcja.some(z => M.SPRZET[z.typ].fab === S.fab)) return false;
      const cena = M.cenaSprzetu(stan, n, typ, od) * M.doplata(N);
      ile = Math.floor(Math.min(ile, budzet / cena, Math.max(1, (moc * (bogacz ? 5 : 3)) / S.cena)));
      if (ile < 1) return false;
      const sur = M.surowceZamowienia(typ, S.cena * ile);
      let brakS = Object.entries(sur).filter(([s, q]) => N.sur[s] < q + (zuz[s] || 0) * (mocarstwo ? 1 : 2));
      if (brakS.length && !mocarstwo && AI.dokupMale) {   // mniejszy kraj dokupuje materiały na broń z rynku, w ramach budżetu na wojsko
        const c = AI.dokupMale(stan, n, N, sur, budzet * 0.5); if (c >= 0) { budzet -= c; ile = Math.floor(Math.min(ile, budzet / cena)); if (ile < 1) return false; brakS = []; }
      }
      if (brakS.length) { if (chce) for (const [s, q] of brakS) if (mocarstwo || M.SUROWCE[s].towar) chce[s] = Math.max(chce[s] || 0, Math.min(q, 8) + (zuz[s] || 0) * 2); return false; }
      const w = M.akcja(stan, n, od ? { typ: 'zamow', sprzet: typ, od, ile } : { typ: 'zamow', sprzet: typ, ile });
      if (w.ok) budzet -= cena * ile;
      return w.ok;
    };
    // 2. piechota: rekrutacja do poziomu zależnego od zagrożenia i zadań
    const celPiechoty = Math.max(potrz.d.wojsko || 0, (wojna ? 3 : zagrozenie ? 2 : a > 0.1 ? 1 : 0) + (bogacz && M.rynekPracy(stan, n).wolni > 100 ? 1 + Math.floor(stan.runda / 12) : 0));
    if (N.d.wojsko < celPiechoty && N.bud.koszary && !wKolejce(stan, n, 'piechota')) zamow('piechota', (celPiechoty - N.d.wojsko) * M.DZIALY.wojsko.jedn.krok);
    // 3. sprzęt do zadań
    for (const [typ, cel] of Object.entries(potrz.sprz)) {
      const brak = cel - M.ileSprzetu(N, typ) - wKolejce(stan, n, typ);
      if (brak > 0) zamow(typ, brak);
    }
    // 4. pakiety sprzętu frontowego, dopóki wartość sprzętu nie dojdzie do celu zależnego od podatków
    //    (w pokoju mało, przy zagrożeniu i u państw agresywnych więcej, na wojnie – dużo)
    const cel = mocarstwo && AI.zaSlaby && AI.zaSlaby(stan, n) ? Infinity : M.podatki(stan, n).brutto * ((mocarstwo ? 1.5 : 0.5) + 8 * a + (zagrozenie ? 2 : 0) + (wojna ? 4 : 0));
    const rozbudujFabryki = () => {   // fabryka z pełną kolejką albo słaba: rozbudowa podnosi produkcję na zawsze
      if (!mocarstwo || budzet < 8) return;
      const kand = N.obiekty.map((o, i) => ({ o, i })).filter(x => M.BUDYNKI[x.o.typ].fabryka && !x.o.wl && !x.o.sab).map(x => Object.assign(x, { k: M.kosztRozbudowy(stan, n, x.i) })).filter(x => x.k && x.k.pieniadze <= budzet && Object.entries(x.k.sur || {}).every(([s, q]) => N.sur[s] >= q + (zuz[s] || 0)))
        .sort((p, q) => N.produkcja.some(z => M.SPRZET[z.typ].fab === q.o.typ) - N.produkcja.some(z => M.SPRZET[z.typ].fab === p.o.typ) || (p.o.poz || 1) - (q.o.poz || 1) || p.k.pieniadze - q.k.pieniadze);
      for (const x of kand.slice(0, bogacz || budzet > 80 ? 3 : 1)) if (x.k.pieniadze <= budzet && M.akcja(stan, n, { typ: 'rozbuduj', i: x.i }).ok) budzet -= x.k.pieniadze;
    };
    if (wartoscSprzetu(N) >= cel || budzet < 5) { rozbudujFabryki(); return; }
    if (budzet > 60) rozbudujFabryki();   // uzbierało się dużo: fabryki nie nadążają, więc najpierw rozbudowa
    const wrogowie = M.wrogowie(stan, n), morze = wrogowie.some(x => M.rodzajFrontu(stan, n, x) === 'morze');
    const pakiety = ['lad'];
    if (N.bud.zaklLotnicze || mocarstwo) pakiety.push('lot');
    if (morze || (mocarstwo && N.bud.stoczniaWoj)) pakiety.push('mor');
    // front za morzem idzie naprzód tylko z okrętami desantowymi; agresywne mocarstwo bez lądowego sąsiada kupuje je zawczasu
    if (wrogowie.some(x => M.przerzut(stan, n, x) < 1) || (mocarstwo && a > 0.06 && N.bud.stoczniaWoj && M.ileSprzetu(N, 'america') < 2)) pakiety.push('transport');
    if (wrogowie.some(x => M.mocRodzaju(stan, x, 'lotnictwo') > 60)) pakiety.push('opl');
    const p = pakiety[Math.floor(M.los(stan) * pakiety.length)], P = PAKIETY[p];
    const wartosc = Object.entries(P).reduce((s, [t, w]) => s + w * M.SPRZET[t].cena, 0), skala = Math.max(1, Math.floor(budzet / wartosc));
    for (const [typ, w] of Object.entries(P)) zamow(typ, w * skala);
    rozbudujFabryki();
    // zostało jeszcze dużo pieniędzy: pakiety pozostałych rodzajów
    if (bogacz) for (let i = 1; i < pakiety.length && budzet > 10; i++) { const P2 = PAKIETY[pakiety[(pakiety.indexOf(p) + i) % pakiety.length]], w2 = Object.entries(P2).reduce((s, [t, w]) => s + w * M.SPRZET[t].cena, 0); for (const [typ, w] of Object.entries(P2)) zamow(typ, w * Math.max(1, Math.floor(budzet / w2))); }
  }

  // Surowce: mocarstwo podpisuje kontrakty (i wystawia nadwyżki na eksport), zwykłe państwo kupuje na rynku krajowym.
  // Najpierw utrzymanie obywateli i wojska, potem surowce pod rozwój.
  function zamowienia(stan, n, N, chce, potrz) {
    // surowce potrzebne do zadań: zapasy, złoto do banku, materiały na wymagane budynki
    for (const [s, ile] of Object.entries(potrz.sur)) chce[s] = Math.max(chce[s] || 0, ile);
    if (potrz.zloto > N.bank.ile) chce.zloto = Math.max(chce.zloto || 0, Math.min(15, potrz.zloto - N.bank.ile));
    // bogate mocarstwo dokupuje złoto, dopóki rezerwa w banku nie da pełnej premii do podatków
    if (M.mocarstwo(stan, n) && N.skarb > REZERWA + 250 && M.pokrycieZlota(stan, n) < 1) chce.zloto = Math.max(chce.zloto || 0, 5);
    for (const [typ, ile] of Object.entries(potrz.bud)) {
      if (M.liczbaBudynkow(stan, n, typ, true) >= ile) continue;
      for (const [s, q] of Object.entries(M.BUDYNKI[typ].sur)) chce[s] = Math.max(chce[s] || 0, q + (M.zuzycie(stan, n).razem[s] || 0) * 4);
    }
    const zuz = M.zuzycie(stan, n).razem, cap = M.pojemnosc(stan, n), wyd = M.wydobycie(stan, n), K = M.ZASADY.kontrakty;
    const netto = s => Math.max(0, (zuz[s] || 0) - (wyd[s] || 0));
    const mam = s => N.sur[s] + M.wDrodze(stan, n, s);
    if (!M.mocarstwo(stan, n)) {
      // zwykłe państwo: najwyżej dwa zakupy na turę, zaczyna od tego, czego zabraknie najszybciej
      const braki = Object.keys(M.SUROWCE).map(s => ({ s, cel: Math.min(cap, Math.max(netto(s) * 10, chce[s] || 0)), zapas: netto(s) > 0 ? mam(s) / netto(s) : 50 }))
        .filter(x => mam(x.s) < x.cel).sort((a, b) => a.zapas - b.zapas);
      for (const x of braki.slice(0, K.krajowy.naTure)) {
        const ile = Math.min(K.krajowy.ile, Math.ceil(x.cel - mam(x.s)));
        if (ile >= 1 && (x.zapas < 6 || N.skarb > ile * M.cenaKrajowa(stan, n, x.s) + REZERWA)) M.akcja(stan, n, { typ: 'zaopatrzenie', s: x.s, ile });
      }
    } else {
      // 1. oferta eksportu: stała nadwyżka wydobycia nad zużyciem (i trochę zapasu, gdy magazyn pełny); wrogom nie sprzedaje
      const zakaz = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && M.mocarstwo(stan, x) && M.relacja(stan, n, x) <= -40);
      for (const s in M.SUROWCE) {
        const sprzedane = M.sprzedane(stan, n, s), teraz = ((N.eksport || {})[s] || {}).ile || 0;
        let nadw = Math.floor((wyd[s] || 0) - (zuz[s] || 0) - ((chce[s] || 0) > N.sur[s] ? 1 : 0));
        // z zapasu dokłada tyle, ile wystarczy na kilka tur – towar w magazynie ma pracować
        if (!((chce[s] || 0) > N.sur[s])) nadw = Math.max(nadw, 0) + (N.sur[s] > cap * 0.7 ? 3 : N.sur[s] > cap * 0.45 ? 1 : 0);
        // bogate państwo, któremu tego surowca brakuje na własne budowy, wystawia tylko część nadwyżki
        if (nadw > 0 && AI.skarbiec && N.brakRozwoju && stan.runda - N.brakRozwoju.r <= 2 && N.brakRozwoju.sur[s] > 0 && N.skarb > 1.5 * AI.skarbiec(stan, n)) nadw = Math.ceil(nadw * 0.4);
        const cel = Math.max(sprzedane, Math.min(K.eksportMax, Math.max(0, nadw)));
        if (cel !== teraz) M.akcja(stan, n, { typ: 'eksport', s, ile: cel, zakaz });
      }
      // 2. zakupy: czego zabraknie w ciągu kilku tur, licząc to, co już przychodzi z kontraktów
      const potrzeby = [];
      for (const s in M.SUROWCE) {
        const cel = Math.min(cap, Math.max(netto(s) * 5, chce[s] || 0)), bilans = M.zKontraktow(stan, n, s) - netto(s);   // kontrakt jest pewny – wystarczy mniejszy zapas niż dawniej
        const rozwojS = N.brakRozwoju && stan.runda - N.brakRozwoju.r <= 1 && N.brakRozwoju.sur[s] > 0;   // rozbudowa stoi przez ten surowiec: liczy się najbliższa tura, nie cztery następne
        const brak = cel - (mam(s) + bilans * (rozwojS ? 1 : 4));
        if (brak <= 0) continue;
        // na turę: to, czego stale brakuje, plus uzupełnienie zapasu rozłożone na trzy tury (bez wykupywania całego rynku na zapas)
        // (w pierwszych turach komputer kupuje ostrożniej – zapasy startowe wystarczają, a rynek nie znika, zanim ruszy się gracz)
        potrzeby.push({ s, brak, naTure: Math.min(rozwojS ? 10 : 6, 1 + stan.runda, Math.max(1, Math.ceil(Math.max(0, -bilans) + Math.max(0, cel - mam(s)) / 3))), zapas: netto(s) > 0 ? mam(s) / netto(s) : 50, stale: (netto(s) > 0 && bilans < 0) || rozwojS, rozw: rozwojS && N.skarb > 60 });
      }
      potrzeby.sort((a, b) => (a.rozw ? Math.min(a.zapas, 4) : a.zapas) - (b.rozw ? Math.min(b.zapas, 4) : b.zapas));
      const oferty = potrzeby.length ? M.ofertyKontraktow(stan, n).filter(o => !o.odmowa && o.wolne > 0) : [];
      const dochod = M.podatki(stan, n).netto;
      let stale = M.kontraktyNarodu(stan, n).reduce((a, k) => a + k.ile * k.cena, 0);
      // z dużą nadwyżką w skarbcu podpisuje w jednej turze więcej kontraktów na surowiec, przez który stoi rozbudowa
      const nadm = AI.skarbiec ? Math.max(0, Math.min(3, Math.floor(N.skarb / Math.max(1, AI.skarbiec(stan, n)) - 1))) : 0;
      for (const p of potrzeby.filter(x => x.rozw)) for (let i = 0; i < nadm; i++) potrzeby.push(Object.assign({}, p, { zapas: Math.max(3, p.zapas), kolejny: true }));
      for (const p of potrzeby) {
        const pilne = p.zapas < 3;
        // hurt zamiast drobnicy: najwyżej PARTIA.kontrakty kontrakty na surowiec, partia PARTIA.min–PARTIA.max (× 1000 t / 10 kg) na turę od jednego dostawcy;
        // dostawca, który ma tyle wolnego, wygrywa z tańszym, który ma mało (wyjątek: pilny brak)
        const maKontr = M.kontraktyNarodu(stan, n).filter(k => k.s === p.s && k.dla === n).length;
        const doRozwoju = N.brakRozwoju && stan.runda - N.brakRozwoju.r <= 1 && N.brakRozwoju.sur[p.s] > 0;   // surowiec, który wstrzymuje rozbudowę: do dwóch kontraktów więcej
        if (maKontr >= Math.min(5, PARTIA.kontrakty + (pilne ? 1 : 0) + (doRozwoju ? 2 + nadm : 0))) continue;   // przy pilnym braku najwyżej jeden kontrakt więcej
        // mniej niż PARTIA.min tylko przy pilnym braku (i nie mniej niż PARTIA.pilne – drobnicę zastępuje przemyt); inaczej komputer czeka, aż stać go na całą partię
        const partia = Math.max(p.naTure, p.rozw && nadm ? 8 + 3 * nadm : 0, p.stale ? PARTIA.max : PARTIA.min), minimum = M.SUROWCE[p.s].spec ? 1 : pilne ? PARTIA.pilne : PARTIA.min;   // surowców specjalnych jest mało: liczy się każda ilość
        // najpierw inne mocarstwo (tyle, ile wystawiło), potem dostawca, który da najwięcej (do wielkości partii), potem najtańszy
        const o = M.wolneKontrakty(stan, n) > 0 ? oferty.filter(x => x.s === p.s && x.wolne >= minimum).sort((a, b) => (M.mocarstwo(stan, b.od) - M.mocarstwo(stan, a.od)) || Math.min(b.wolne, partia) - Math.min(a.wolne, partia) || a.cena - b.cena)[0] : null;
        if (o) {
          let ile = Math.min(partia, p.rozw ? 8 + 3 * nadm : PARTIA.max, o.wolne);
          // stałe wydatki na kontrakty nie mogą zjeść całego dochodu; bogaty może sobie pozwolić na więcej
          const pulap = dochod * (0.8 + Math.min(0.6, N.skarb / 400)) + (N.brakRozwoju && stan.runda - N.brakRozwoju.r <= 2 ? Math.max(0, N.skarb - 4 * dochod) / 10 : 0);   // z dużą nadwyżką stać go na więcej kontraktów
          while (ile > minimum && (N.skarb < ile * o.cena + (pilne ? 0 : REZERWA) || (!pilne && stale + ile * o.cena > pulap))) ile--;
          if (!pilne && (N.skarb < ile * o.cena + REZERWA || stale + ile * o.cena > pulap)) continue;
          const tury = p.stale && N.skarb > 120 ? 8 : 4;
          if (M.akcja(stan, n, { typ: 'kontrakt', od: o.od, s: p.s, ile, tury }).ok) { o.wolne -= ile; stale += ile * o.cena; continue; }
        }
        // nie ma kontraktu, a zapas się kończy: przemyt
        if (p.kolejny) continue;
        if (pilne) przemyt(stan, n, N, p.s, Math.max(4, netto(p.s) * 5));
        else if (N.skarb > 140 && p.brak >= 2) przemyt(stan, n, N, p.s, p.brak);   // bogaty dokupuje to, czego brakuje do rozwoju
      }
    }
    if (M.importKomputera) M.importKomputera(stan, n, N);   // tryb kontynentu: zakupy na rynku światowym (js/kontynent.js)
    // nadwyżki ponad 90% magazynu idą na sprzedaż
    for (const s in M.SUROWCE) if (N.sur[s] > cap * 0.9 && !(chce[s] > 0)) M.akcja(stan, n, { typ: 'sprzedaj', s, ile: Math.floor(cap * 0.3) });
  }

  function budowa(stan, n, N, wojna, potrz) {
    const stac = (typ, zapas) => {
      const k = M.kosztBudowy(stan, n, typ, 'budowa');
      return N.skarb >= k.pieniadze * zapas + REZERWA + 25 && Object.entries(k.sur).every(([s, q]) => N.sur[s] >= q + (M.zuzycie(stan, n).razem[s] || 0) * 3);
    };
    // budynki wymagane przez zadania – przed wszystkim innym; gdy brakuje surowców, a pieniądze są, odkup od inwestorów
    for (const [typ, ile] of Object.entries(potrz.bud)) {
      if (M.liczbaBudynkow(stan, n, typ, true) >= ile || M.blokadaAtomu(stan, n, typ)) continue;
      // kopalnia do zadania: surowiec, który państwo zużywa (na bogatszym złożu chętniej), a jak takiego nie ma – najbogatsze złoże
      // (od wersji 18 kopalnię da się postawić wszędzie: brak złoża liczy się jak ubogie)
      const zz = M.zuzycie(stan, n).razem;
      const s = M.BUDYNKI[typ].wybor ? M.KOPALINY.slice().sort((a, b) => (zz[b] || 0) * M.mnoznikZloza(stan, n, b) - (zz[a] || 0) * M.mnoznikZloza(stan, n, a) || M.zloze(stan, n, b) - M.zloze(stan, n, a))[0] : undefined;
      if (M.BUDYNKI[typ].wybor && !s) continue;
      if (stac(typ, 1.1)) { if (kup(stan, n, typ, s)) return; }
      else if (M.BUDYNKI[typ].kupno && N.skarb >= M.kosztBudowy(stan, n, typ, 'kupno').pieniadze + REZERWA + 40 && M.akcja(stan, n, { typ: 'buduj', budynek: typ, s, tryb: 'kupno' }).ok) return;
    }
    // firmy do zadania (nowe firmy, PKB) – przed kopalniami
    if ((potrz.firmy > 0 || potrz.pkb > M.pkbBudynkow(stan, n)) && stac('firma', 1.2) && kup(stan, n, 'firma')) return;
    if (N.budowy.length >= (N.skarb > 400 ? 4 : 2)) return;
    // kopalnia surowca, którego państwu brakuje najbardziej: zużycie obywateli i wojska, kobalt dla laboratoriów, ruda na budowy
    // (od wersji 18 także bez złoża – liczy się jak ubogie, a kopalnia jest tańsza; rynek bywa pusty, bo wszyscy zużywają więcej)
    const zuz = M.zuzycie(stan, n).razem, wyd = M.wydobycie(stan, n), potrzeba = Object.assign({}, zuz), lab = M.mocBudynkow(stan, n, 'laboratorium');
    if (lab > 0) potrzeba.kobalt = (potrzeba.kobalt || 0) + lab * M.ZASADY.nauka.kobalt;
    if (M.mocarstwo(stan, n) && N.sur.zelazo < 5) potrzeba.zelazo = Math.max(potrzeba.zelazo || 0, (wyd.zelazo || 0) + 1);
    const brakuje = s => (potrzeba[s] - (wyd[s] || 0)) * M.mnoznikZloza(stan, n, s);
    const braki = Object.keys(potrzeba).filter(s => !M.SUROWCE[s].towar && potrzeba[s] > (wyd[s] || 0) && !N.budowy.some(b => b.s === s)).sort((a, b) => brakuje(b) - brakuje(a));
    if (braki.length && stac('kopalnia', 1.3) && M.liczbaBudynkow(stan, n, 'kopalnia', true) < 3) { kup(stan, n, 'kopalnia', braki[0]); return; }
    // na dużą kopalnię nie stać – mała kopalnia brakującego surowca
    if (braki.length && stac('szyb', 1.5) && kup(stan, n, 'szyb', braki[0])) return;
    // mocarstwo z bogatym złożem buduje kopalnię na eksport (kontrakty dają lepszą cenę niż zwykła sprzedaż)
    if (!wojna && M.mocarstwo(stan, n) && stac('kopalnia', 1.8) && M.liczbaBudynkow(stan, n, 'kopalnia', true) < 3 && M.los(stan) < 0.3) {
      const bogate = M.KOPALINY.filter(s => M.zloze(stan, n, s) >= 4 && !N.kopalnie[s] && !N.budowy.some(b => b.s === s))
        .sort((a, b) => M.SUROWCE[b].cena * M.SUROWCE[b].wydobycie * M.mnoznikZloza(stan, n, b) - M.SUROWCE[a].cena * M.SUROWCE[a].wydobycie * M.mnoznikZloza(stan, n, a));
      if (bogate.length && kup(stan, n, 'kopalnia', bogate[0])) return;
    }
    // rozbudowa: najpierw to, co najbardziej pomaga (firmy, kopalnie zużywanych surowców, w czasie wojny – zbrojeniówka)
    if (N.obiekty.length && M.los(stan) < 0.6) {
      const waga = o => (o.typ === 'firma' ? 3 : o.typ === 'kopalnia' || o.typ === 'szyb' ? ((zuz[o.s] || 0) > 0 ? 2.5 : 1.2) : M.BUDYNKI[o.typ].fabryka ? (wojna && N.produkcja.some(z => M.SPRZET[z.typ].fab === o.typ) ? 4 : 0.8) : o.typ === 'warsztat' ? 2 : o.typ === 'port' ? (M.wolneKontrakty(stan, n) <= 0 ? 2.5 : 0.5) : o.typ === 'elektrownia' ? 1.5 : M.BUDYNKI[o.typ].coTure ? 1.2 : 0.6);
      const kand = N.obiekty.map((o, i) => ({ o, i, k: M.kosztRozbudowy(stan, n, i) })).filter(x => x.k
        && N.skarb >= x.k.pieniadze * 1.4 + REZERWA + 25 && Object.entries(x.k.sur).every(([s, q]) => N.sur[s] >= q + (zuz[s] || 0) * 3))
        .sort((a, b) => waga(b.o) / b.k.pieniadze - waga(a.o) / a.k.pieniadze);
      if (kand.length && M.akcja(stan, n, { typ: 'rozbuduj', i: kand[0].i }).ok) return;
    }
    if (!wojna && M.mocarstwo(stan, n) && !N.bud.port && !N.budowy.some(b => b.typ === 'port') && stan.runda > 2 && stac('port', 1.5) && kup(stan, n, 'port')) return;   // pierwszy port: okręty, kontrakty i premia do PKB
    // gospodarka to budynki: nowa firma szybko się zwraca, więc komputer buduje je stale (w czasie wojny – gdy ma zapas)
    if (stac('firma', wojna ? 2 : 1.4) && M.liczbaBudynkow(stan, n, 'firma', true) < 8 + stan.runda && kup(stan, n, 'firma')) return;
    if (stac('elektrownia', 1.5) && kup(stan, n, 'elektrownia')) return;
    if (N.skarb > 250 && stac('port', 2) && kup(stan, n, 'port')) return;
    // małe budynki (jeden na turę): najpierw te, które rozwijają dział potrzebny do zadania, potem warsztaty i reszta
    // osiedle: tylko gdy w którymś mieście brakuje miejsca dla mieszkańców albo rąk do pracy
    const ciasno = M.miasta(stan, n).some(m => !m.wl && !m.okr && m.lud >= M.maxLudnosc(m) * 0.92 && M.zatrudnienie(stan, m).wolni < 200);
    const waga = t => (t === 'osiedle' ? (ciasno ? 2.6 : -1) : Object.keys(M.BUDYNKI[t].coTure || {}).some(k => k in potrz.d) || (t === 'szpital' && (N.d.stabilnosc < 2 || 'stabilnosc' in potrz.d)) ? 3 : t === 'liceum' && M.mocarstwo(stan, n) ? 1.9 : M.BUDYNKI[t].pkb ? 2 : M.BUDYNKI[t].pojemnosc ? 0.5 : 1) + M.los(stan) * 0.5;
    const male = Object.keys(M.BUDYNKI).filter(t => M.BUDYNKI[t].maly && !M.BUDYNKI[t].wybor).map(t => [t, waga(t)]).sort((a, b) => b[1] - a[1]);
    for (const [t, w] of male) if (w > 0 && stac(t, 1.5) && kup(stan, n, t)) return;
  }
  // Rezerwa mocarstwa: tyle, ile kosztują dwie tury (kontrakty i dokupienie brakujących surowców), plus stały zapas;
  // w czasie wojny trochę więcej na sprzęt i operacje
  function rezerwaTur(stan, n, N, wojna) {
    const zuz = M.zuzycie(stan, n).razem, wyd = M.wydobycie(stan, n);
    const kontrakty = M.kontraktyNarodu(stan, n).reduce((a, k) => a + k.ile * k.cena, 0);
    const braki = Object.keys(M.SUROWCE).reduce((a, s) => a + Math.max(0, (zuz[s] || 0) - (wyd[s] || 0) - M.zKontraktow(stan, n, s)) * M.SUROWCE[s].cena, 0);
    // mocarstwo trzyma w skarbcu część podatków tury (ZASADY.komputer: skarbiec) – więcej tylko wtedy, gdy tyle kosztuje najbliższa tura
    if (M.mocarstwo(stan, n) && AI.skarbiec) return Math.max(AI.skarbiec(stan, n), REZERWA + kontrakty + braki) + (wojna ? 20 : 0);
    return REZERWA + REZERWA_TUR * (kontrakty + braki) + (wojna ? 60 : 0);
  }
  // Wydawanie nadwyżki ponad rezerwę dwóch tur: rozbudowa firm i warsztatów, nowe firmy, fabryki zbrojeniowe, warsztaty,
  // elektrownia, port; brak surowców na budowę – odkup od inwestorów (bez surowców). Kilka inwestycji w jednej turze.
  function wydajNadwyzke(stan, n, N, wojna) {
    const rez = rezerwaTur(stan, n, N, wojna), zuz = M.zuzycie(stan, n).razem;
    const maSur = k => Object.entries(k.sur || {}).every(([s, q]) => N.sur[s] >= q + (zuz[s] || 0) * 2);
    const wolne = () => N.skarb - rez;
    const nowy = typ => {
      const B = M.BUDYNKI[typ];
      if (B.max && M.liczbaBudynkow(stan, n, typ, true) >= M.limitBudynku(stan, n, typ)) return false;
      const kb = M.kosztBudowy(stan, n, typ, 'budowa');
      if (kb.pieniadze <= wolne() && maSur(kb) && M.akcja(stan, n, { typ: 'buduj', budynek: typ, tryb: 'budowa' }).ok) return true;
      const kk = M.kosztBudowy(stan, n, typ, 'kupno');
      return !!(kk && kk.pieniadze <= wolne() && M.akcja(stan, n, { typ: 'buduj', budynek: typ, tryb: 'kupno' }).ok);
    };
    const rozbuduj = typy => {
      const kand = N.obiekty.map((o, i) => ({ o, i, k: M.kosztRozbudowy(stan, n, i) }))
        .filter(x => x.k && !x.o.wl && typy.includes(x.o.typ) && x.k.pieniadze <= wolne() && maSur(x.k))
        .sort((a, b) => (a.o.poz || 1) - (b.o.poz || 1) || a.k.pieniadze - b.k.pieniadze);
      return !!(kand.length && M.akcja(stan, n, { typ: 'rozbuduj', i: kand[0].i }).ok);
    };
    // fabryki, których jeszcze brakuje (najpierw tańsze); w czasie wojny – przed firmami
    const fabryka = () => M.FABRYKI.filter(f => (f !== 'stoczniaWoj' || N.bud.port) && (N.bud[f] || 0) + N.budowy.filter(b => b.typ === f).length < 1).sort((a, b) => M.BUDYNKI[a].koszt - M.BUDYNKI[b].koszt).some(nowy);
    const miasto = () => {
      const k = M.miasta(stan, n).filter(m => !m.wl && !m.okr).map(m => ({ m, z: M.zatrudnienie(stan, m), k: M.kosztMiasta(stan, n, m.id) }))
        .filter(x => x.k && (x.z.zajete >= x.z.miejsca - 1 || x.z.wolni < 150) && x.k.pieniadze <= wolne() && Object.entries(x.k.sur || {}).every(([s, q]) => N.sur[s] >= q)).sort((a, b) => a.k.pieniadze - b.k.pieniadze)[0];
      return !!(k && M.akcja(stan, n, { typ: 'rozbudujMiasto', m: k.m.id }).ok);
    };
    // elektrownia atomowa: tylko przy zapasie albo stałym dopływie uranu (bez uranu stoi)
    const uranu = () => N.sur.uran >= 12 || (M.wydobycie(stan, n).uran || 0) + M.zKontraktow(stan, n, 'uran') >= 1 + M.mocBudynkow(stan, n, 'atomowa');
    const atom = () => !M.blokadaAtomu(stan, n, 'atomowa') && uranu() && (nowy('atomowa') || rozbuduj(['atomowa']));
    // kopalnia surowca, bez którego stoi rozwój: żelazo na budowy i to, czego państwo zużywa więcej, niż ma; najwyżej dwie na turę, bez surowców (odkup)
    let kopalnie = 0;
    const kopalnia = () => {
      const bogaty = wolne() > 2 * rez;   // duża nadwyżka: więcej własnych kopalń, bo na rynku brakuje rudy
      if (kopalnie >= (bogaty ? 5 : wolne() > 600 ? 3 : 2) || !M.mocarstwo(stan, n) || M.liczbaBudynkow(stan, n, 'kopalnia', true) >= (bogaty ? 28 : 18)) return false;
      const k = M.kosztBudowy(stan, n, 'kopalnia', 'kupno'), wyd = M.wydobycie(stan, n), br = N.brakRozwoju && stan.runda - N.brakRozwoju.r <= 2 ? N.brakRozwoju.sur : {};
      if (k.pieniadze * 2 > wolne()) return false;
      const w = s => ((zuz[s] || 0) + (br[s] ? Math.min(40, Math.max(br[s], s === 'zelazo' ? 6 : 2)) : 0) - (wyd[s] || 0) - M.zKontraktow(stan, n, s) - 2 * N.budowy.filter(b => b.s === s).length) * M.mnoznikZloza(stan, n, s);
      const s = M.KOPALINY.filter(x => zuz[x] > 0 || br[x]).sort((a, b) => w(b) - w(a))[0];
      if (!s || w(s) <= 0 || !M.akcja(stan, n, { typ: 'buduj', budynek: 'kopalnia', s, tryb: 'kupno' }).ok) return false;
      kopalnie++;
      return true;
    };
    // kopalnia za granicą: surowiec, którego państwo zużywa więcej, niż ma ze swoich kopalń i kontraktów; najwyżej jedna na turę
    let zagr = 0;
    const kopalniaZag = () => {
      // najpierw większa kopalnia tam, gdzie państwo już wydobywa brakujący surowiec
      if (!zagr && M.mocarstwo(stan, n)) { const wyd = M.wydobycie(stan, n); for (const k of M.kopalnieZag(stan, n)) if ((zuz[k.s] || 0) - (wyd[k.s] || 0) - M.zKontraktow(stan, n, k.s) > 0 && !M.bladRozbudowyZag(stan, n, k) && M.kosztRozbudowyZag(stan, k) * 1.3 <= wolne() && M.akcja(stan, n, { typ: 'ulepszKopalnieZag', id: k.id }).ok) { zagr++; return true; } }
      if (zagr || !M.mocarstwo(stan, n) || M.kopalnieZag(stan, n).length >= M.limitKopalniZag(stan, n)) return false;
      const wyd = M.wydobycie(stan, n), brak = s => (zuz[s] || 0) - (wyd[s] || 0) - M.zKontraktow(stan, n, s) - M.kopalnieZag(stan, n).filter(k => k.s === s && k.za > 0).length * M.SUROWCE[s].wydobycie;
      for (const s of M.KOPALINY.filter(x => zuz[x] > 0 && brak(x) > 0).sort((a, b) => brak(b) * M.SUROWCE[b].cena - brak(a) * M.SUROWCE[a].cena)) {
        if (M.kosztKopalniZag(stan, n, s) * 1.3 > wolne()) continue;
        const cel = M.krajeZeZlozem(stan, s).filter(x => !M.bladKopalniZag(stan, n, x, s)).sort((a, b) => M.relacja(stan, n, b) - M.relacja(stan, n, a))[0];
        if (cel && M.akcja(stan, n, { typ: 'kopalniaZag', cel, s }).ok) { zagr++; return true; }
      }
      return false;
    };
    // zakład recyklingu: tylko kraj z ubogimi złożami, najwyżej trzy
    const recykling = () => M.mocarstwo(stan, n) && M.kontraktyZaUbogie(stan, n) > 0 && M.liczbaBudynkow(stan, n, 'recykling', true) < 3 && M.rynekPracy(stan, n).wolni > 60 && nowy('recykling');
    // brak rąk do pracy: przedmieścia w pełnym mieście, robotyzacja, pracownicy z zagranicy; najwyżej trzy kroki na turę
    let ludzie = 0;
    const rece = () => {
      if (ludzie >= 3 || !M.mocarstwo(stan, n) || M.rynekPracy(stan, n).wolni >= 200) return false;
      const moje = M.miasta(stan, n).filter(m => !m.wl && !m.okr && !(m.za > 0));
      const p = moje.filter(m => m.lud >= M.maxLudnosc(m) * 0.92 && m.przedR !== stan.runda).map(m => ({ m, k: M.kosztPrzedmiesc(stan, n, m) })).filter(x => x.k && x.k.pieniadze * 1.5 <= wolne()).sort((a, b) => a.k.pieniadze - b.k.pieniadze)[0];
      const r = M.kosztRobotyzacji(stan, n);
      const s = moje.map(m => ({ m, ile: Math.min(100, M.limitSprowadzenia(stan, n, m)) })).sort((a, b) => b.ile - a.ile)[0];
      const ok = (p && M.akcja(stan, n, { typ: 'przedmiescia', m: p.m.id }).ok)
        || (r && N.robotR !== stan.runda && r.pieniadze * 1.5 <= wolne() && maSur(r) && M.akcja(stan, n, { typ: 'robotyzacja' }).ok)
        || (s && s.ile >= 20 && M.kosztSprowadzenia(stan, n, s.ile) * 2 <= wolne() && M.akcja(stan, n, { typ: 'sprowadz', m: s.m.id, ile: s.ile }).ok);
      if (ok) ludzie++;
      return !!ok;
    };
    // fuzja: najwyżej jedna na turę, dwie najlepsze firmy z jednego miasta, i tylko gdy zostanie zapas na zwykłe inwestycje
    let fuzje = 0;
    const fuzja = () => {
      if (fuzje >= 1 || !M.mocarstwo(stan, n)) return false;
      let naj = null;
      N.obiekty.forEach((o, i) => { if (o.typ !== 'firma' || o.fuz || (o.poz || 1) < 2) return; const j = M.partnerzyFuzji(stan, n, i)[0]; if (j === undefined || (N.obiekty[j].poz || 1) < 2) return; const w = o.poz + N.obiekty[j].poz; if (!naj || w > naj.w) naj = { i, j, w }; });
      if (!naj || M.kosztFuzji(stan, n, naj.i, naj.j) * 1.3 > wolne() || !M.akcja(stan, n, { typ: 'fuzja', i: naj.i, j: naj.j }).ok) return false;
      fuzje++;
      return true;
    };
    // pierwszy port (okręty, kontrakty, premia do PKB) idzie przed firmami, dopóki w mieście jest miejsce; potem stocznia
    if (M.mocarstwo(stan, n) && !wojna && stan.runda > 2 && !N.budowy.some(b => b.typ === 'port' || b.typ === 'stoczniaWoj')) { if (!N.bud.port) { if (M.miasta(stan, n).some(m => m.morze && m.poz >= M.BUDYNKI.port.minMiasto && !m.wl && !m.okr)) nowy('port'); } else if (!N.bud.stoczniaWoj && stan.runda > 7) nowy('stoczniaWoj'); }
    // na końcu wszystko, co stoi poniżej 4. poziomu, po kolei, dopóki są pieniądze i surowce
    const wszystko = () => { if (!M.mocarstwo(stan, n)) return false; const typy = [...new Set(N.obiekty.map(o => o.typ))]; let ile = 0; while (ile < 60 && wolne() > 15 && rozbuduj(typy)) ile++; return ile > 0; };
    const kroki = wojna
      ? [fabryka, kopalniaZag, kopalnia, () => rozbuduj(M.FABRYKI), () => nowy('firma'), () => rozbuduj(['firma', 'warsztat']), () => rozbuduj(['laboratorium']), () => wolne() > rez && wszystko()]
      : [() => rozbuduj(['firma']), () => rozbuduj(['port', 'uczelnia', 'centrum', 'szpital', 'liceum', 'huta', 'rafineria', 'farma', 'elektrownia', 'kopalnia']), () => nowy('firma'), kopalniaZag, kopalnia, () => (M.mocarstwo(stan, n) && stan.runda > 5 ? fabryka() : false), miasto, rece, recykling, fuzja, () => (M.mocarstwo(stan, n) && M.rynekPracy(stan, n).wolni < 150 ? nowy('automat') : false), fabryka, () => nowy('warsztat'), () => rozbuduj(['warsztat', 'kopalnia', 'szyb', 'elektrownia']), () => nowy('elektrownia'), () => (M.wolneKontrakty(stan, n) <= 0 ? nowy('port') : false), () => rozbuduj(M.FABRYKI),
         () => (M.mocarstwo(stan, n) ? nowy('laboratorium') || rozbuduj(['laboratorium']) : false), () => (M.mocarstwo(stan, n) ? atom() : false),
         wszystko];
    for (let i = 0, nic = 0; i < (M.mocarstwo(stan, n) ? 150 : 30) && wolne() > 15 && nic < kroki.length; i++) {
      if (kroki[i % kroki.length]()) nic = 0; else nic++;
    }
    // zostały pieniądze, ale brakuje surowców: zapisuje braki (zamówi je w kontraktach w następnej turze) i od razu dokupuje
    // największy brak przemytem – decyzja z 20.12.2026: komputer z nadwyżką kupuje brakujące surowce
    if (wolne() > 60) {
      const koszty = [M.kosztBudowy(stan, n, 'firma', 'budowa')];
      const rf = N.obiekty.map((o, i) => o.typ === 'firma' && !o.wl ? M.kosztRozbudowy(stan, n, i) : null).filter(Boolean).sort((a, b) => a.pieniadze - b.pieniadze)[0];
      if (rf) koszty.push(rf);
      const km = M.miasta(stan, n).filter(m => !m.wl && !m.okr).map(m => M.kosztMiasta(stan, n, m.id)).filter(Boolean).sort((a, b) => a.pieniadze - b.pieniadze)[0];
      if (km) koszty.push(km);
      // i kilka następnych rozbudów, na które są pieniądze, a brakuje rudy albo metali
      if (M.mocarstwo(stan, n)) { let suma = 0; for (const k of N.obiekty.map((o, i) => (o.wl || (o.poz || 1) >= 4 ? null : M.kosztRozbudowy(stan, n, i))).filter(Boolean).sort((a, b) => a.pieniadze - b.pieniadze)) { if (koszty.length > 9 || (suma += k.pieniadze) > wolne()) break; if (Object.keys(k.sur || {}).length) koszty.push(k); } }
      const brak = {};
      for (const k of koszty) for (const [s, q] of Object.entries(k.sur || {})) { const b = q + (zuz[s] || 0) * 2 - N.sur[s]; if (b > 0) brak[s] = Math.max(brak[s] || 0, Math.ceil(b * 2)); }
      if (Object.keys(brak).length) {
        if (N.brakRozwoju && N.brakRozwoju.r === stan.runda) for (const [s, q] of Object.entries(N.brakRozwoju.sur)) brak[s] = Math.max(brak[s] || 0, q);
        N.brakRozwoju = { r: stan.runda, sur: brak };
        const s = Object.keys(brak).sort((a, b) => brak[b] - brak[a])[0];
        przemyt(stan, n, N, s, brak[s]);
      } else delete N.brakRozwoju;
    } else delete N.brakRozwoju;
    if (N.brakMiast && N.brakMiast.r === stan.runda) { const br = N.brakRozwoju = N.brakRozwoju || { r: stan.runda, sur: {} }; for (const [s, q] of Object.entries(N.brakMiast.sur)) br.sur[s] = Math.max(br.sur[s] || 0, Math.ceil(q)); }
  }

  function kup(stan, n, typ, s) {
    const B = M.BUDYNKI[typ];
    if (B.max && M.liczbaBudynkow(stan, n, typ, true) >= M.limitBudynku(stan, n, typ)) return false;
    return M.akcja(stan, n, { typ: 'buduj', budynek: typ, s, tryb: 'budowa' }).ok;
  }

  // Sankcje (wersja 18): mocarstwo odpowiada na atom, głowice, wojnę bez powodu i przyjęte ultimatum (gdy relacje z winnym są słabe),
  // czasem dołącza do cudzych sankcji wobec skłóconego państwa, a do zadania „Koalicja sankcji” szuka celu, który inni już karzą
  function sankcje(stan, n, N, potrz) {
    // blokada tranzytu koleją: dla mocarstw bardzo skłóconych (relacje < −40), zdjęcie, gdy relacje wrócą powyżej −20
    for (const b of M.blokadyTranzytu(stan, n)) if (M.relacja(stan, n, b.wobec) > -20) M.akcja(stan, n, { typ: 'tranzyt', cel: b.wobec, blokuj: false });
    for (const x of Object.keys(stan.narody)) if (x !== n && stan.narody[x].zyje && M.mocarstwo(stan, x) && !M.wWojnie(stan, n, x) && M.relacja(stan, n, x) < -40 && !M.blokujeTranzyt(stan, n, x) && M.los(stan) < 0.3
      && stan.kontrakty.some(k => (k.od === x || k.dla === x) && (M.trasaLadowa(stan, k.od, k.dla) || []).includes(n))) M.akcja(stan, n, { typ: 'tranzyt', cel: x, blokuj: true });   // tylko gdy jego dostawy naprawdę jadą przez nas
    if (!M.mocarstwo(stan, n)) return;
    const R = M.ZASADY.sankcje.ai, moje = new Set(M.sankcjeOd(stan, n).map(x => x.cel));
    const moze = x => x !== n && stan.narody[x] && stan.narody[x].zyje && !moje.has(x) && !M.wSojuszu(stan, n, x) && M.patron(stan, x) !== n && M.patron(stan, n) !== x;
    // najwyżej jedna nowa sankcja na turę; koalicja większa niż daje kara (5 mocarstw = −15%) nie rośnie
    let juz = false;
    const pelna = x => M.sankcjeNa(stan, x).filter(y => M.mocarstwo(stan, y.od)).length * M.ZASADY.sankcje.podatki >= M.ZASADY.sankcje.max - 1e-9;
    const naloz = x => {
      if (juz || pelna(x) || !M.akcja(stan, n, { typ: 'sankcje', cel: x }).ok) return;
      moje.add(x); juz = true;
      // prośba do jednego sojuszniczego mocarstwa o dołączenie (najwyżej raz na kilka tur do tego samego)
      const kto = M.sojusznicyTraktatowi(stan, n).filter(y => mozeProsic(stan, n, y) && M.mocarstwo(stan, y) && !M.sankcjeOd(stan, y).some(z => z.cel === x) && !M.wSojuszu(stan, y, x));
      if (kto.length) M.akcja(stan, n, { typ: 'wspolneSankcje', sojusznik: kto[Math.floor(M.los(stan) * kto.length)], cel: x });
    };
    // kogo obchodzi zdarzenie: wojna i ultimatum – ofiarę, jej sojuszników i sąsiadów winnego; atom i głowice – rywali winnego (relacje < 0)
    const obchodzi = z => (z.typ === 'wojna' || z.typ === 'ultimatum' ? z.cel === n || (z.cel && M.wSojuszu(stan, n, z.cel)) || M.styk(stan, n, z.kto) : M.relacja(stan, n, z.kto) < 0);
    const nowe = M.zdarzenia(stan).filter(z => z.id > (N.ostZd || 0));
    for (const z of nowe) if (moze(z.kto) && obchodzi(z) && M.relacja(stan, n, z.kto) < R.prog && M.los(stan) < (R[z.typ] || 0)) naloz(z.kto);
    if (nowe.length) N.ostZd = Math.max(...nowe.map(z => z.id));
    // dołączenie do cudzych sankcji: tylko wobec mocarstwa albo państwa walczącego z sojusznikiem, przy relacjach < −20
    const karani = [...new Set((stan.sankcje || []).filter(x => x.do >= stan.runda && x.od !== n && M.mocarstwo(stan, x.od)).map(x => x.cel))].filter(moze);
    for (const x of karani) if ((M.mocarstwo(stan, x) || M.wrogowie(stan, x).some(w => M.wSojuszu(stan, n, w))) && M.relacja(stan, n, x) < -20 && M.los(stan) < R.dolacz) naloz(x);
    if ((potrz.sankcje || 0) > 0) {
      const c = karani.filter(x => moze(x) && M.relacja(stan, n, x) < R.prog).sort((a, b) => M.relacja(stan, n, a) - M.relacja(stan, n, b))[0];
      if (c) naloz(c);
      else if (M.los(stan) < 0.2) {   // nikt jeszcze nie karze: zaczyna sam – od mocarstwa, z którym jest najbardziej skłócony
        const r = Object.keys(stan.narody).filter(x => moze(x) && M.mocarstwo(stan, x) && M.relacja(stan, n, x) < -20).sort((a, b) => M.relacja(stan, n, a) - M.relacja(stan, n, b))[0];
        if (r) naloz(r);
      }
    }
  }

  function dyplomacja(stan, n, N, potrz) {
    const wrogowie = M.wrogowie(stan, n), T = trud(stan), agr = N.agresja * T.agresja;
    const przejmuje = (potrz.przejmij || 0) + (potrz.podboj || 0) > 0;   // zadanie wymaga przejęcia państwa albo zajęcia ziem
    // pokój, gdy wojna idzie źle albo nie ma jak walczyć
    const pat = M.patron(stan, n);
    for (const x of wrogowie) {
      const W = M.wojna(stan, n, x);
      if (!W) continue;
      const dl = stan.runda - W.od, moj = M.postep(stan, n, x), wyn = M.wynikWojny(stan, n, x);
      // wyraźne zwycięstwo: pokój pod warunkiem, że pokonany zostanie państwem satelickim
      if (wyn && moj >= 0 && (moj >= 50 || wyn.zajete > 0) && dl >= 2 && M.los(stan) < (potrz.przejmij > 0 ? 0.6 : 0.3)) { M.akcja(stan, n, { typ: 'pokoj', cel: x, warunek: 'satelita' }); continue; }
      if ((!M.styk(stan, n, x) && dl >= 2) || (moj < -35 && dl >= 3) || N.d.stabilnosc <= -3 || dl >= 12) {
        // klęska przy wspólnej granicy: czasem lepiej oddać się w zależność, niż stracić wszystko
        const poddanie = wyn && M.styk(stan, n, x) && (moj <= -50 || wyn.stracone > 0) && M.los(stan) < 0.5;
        if (M.los(stan) < 0.5) M.akcja(stan, n, poddanie ? { typ: 'pokoj', cel: x, warunek: 'poddanie' } : { typ: 'pokoj', cel: x });
      }
    }
    // wspólny atak: w trwającej wojnie prosi sojusznika, który z wrogiem nie walczy (raz na kilka tur do tego samego)
    for (const x of wrogowie) {
      if (!M.wWojnie(stan, n, x) || M.partnerAtaku(stan, n, x) || M.los(stan) > 0.15) continue;
      const kand = M.sojusznicy(stan, n).filter(y => mozeProsic(stan, n, y) && !M.wWojnie(stan, y, x) && !M.wSojuszu(stan, y, x) && !M.pakt(stan, y, x) && !M.zalezne(stan, y, x)
        && (stan.narody[y].gracz === 'czlowiek' || (!M.wrogowie(stan, y).length && (M.styk(stan, y, x) || M.mocarstwo(stan, y)))));   // komputer pyta tych, którzy mogą się zgodzić
      if (kand.length) M.akcja(stan, n, { typ: 'wspolnyAtak', sojusznik: kand[Math.floor(M.los(stan) * kand.length)], cel: x });
    }
    // państwo satelickie wykupuje niezależność (oddając patronowi 30% firm i fabryk), gdy nie lubi patrona i ma czym zapłacić
    if (pat && !wrogowie.length && M.nakazy(stan, pat, n).op >= 40 && (N.bud.firma || 0) >= 3 && M.los(stan) < 0.05) M.akcja(stan, n, { typ: 'wykup' });
    // państwo satelickie buntuje się, gdy patron słabnie
    if (pat && !wrogowie.length && N.d.stabilnosc > -2) {
      const P = stan.narody[pat];
      const slaby = M.silaWojska(stan, pat) < M.silaWojska(stan, n) * 0.9 || P.d.stabilnosc <= -3 || M.wrogowie(stan, pat).some(x => M.postep(stan, pat, x) <= -40);
      if (slaby && M.los(stan) < 0.2) wypowiedz(stan, n, pat);
    }
    // ultimatum wobec słabszego sąsiada: koncesja gospodarcza, wojskowa albo polityczna; po odmowie czasem wojna
    if (!wrogowie.length && !pat && N.ult !== stan.runda && N.d.wojsko >= 1 && M.los(stan) < 0.01 + agr * 0.12) {
      const R = M.ZASADY.koncesje;
      const kand = M.sasiedniNarody(stan, n).filter(x => stan.narody[x].zyje && !M.wSojuszu(stan, n, x) && !M.maUmowe(stan, n, x) && M.relacja(stan, n, x) < 20
        && !(N.ultimata[x] && stan.runda - N.ultimata[x] < R.przerwa)).map(x => [x, M.szansaUltimatum(stan, n, x)]).filter(x => x[1] >= 0.45).sort((a, b) => b[1] - a[1]);
      if (kand.length) {
        const cel = kand[0][0];
        // embargo: gdy cel handluje z mocarstwem, z którym komputer jest skłócony (relacje < −30)
        const wrog = Object.keys(stan.narody).filter(x => x !== n && x !== cel && stan.narody[x].zyje && M.mocarstwo(stan, x) && M.relacja(stan, n, x) < -30 && stan.kontrakty.some(k => (k.od === cel && k.dla === x) || (k.od === x && k.dla === cel)))[0];
        const rodzaje = ['gospodarcza', 'gospodarcza', 'wojskowa', 'gwarancja'].concat(M.sojusznicy(stan, cel).length ? ['polityczna'] : [], wrog ? ['embargo'] : []).filter(r => !stan.koncesje.some(k => k.od === cel && k.dla === n && k.typ === r && k.do > stan.runda));
        if (rodzaje.length) {
          // koncesja gospodarcza: surowiec, którego komputerowi brakuje najbardziej (zużycie ponad wydobycie)
          const zz = M.zuzycie(stan, n).razem, wd = M.wydobycie(stan, n), brak = Object.keys(M.SUROWCE).sort((a, b) => ((zz[b] || 0) - (wd[b] || 0)) * M.SUROWCE[b].cena - ((zz[a] || 0) - (wd[a] || 0)) * M.SUROWCE[a].cena)[0];
          const rodzaj = rodzaje[Math.floor(M.los(stan) * rodzaje.length)];
          const w = M.akcja(stan, n, Object.assign({ typ: 'ultimatum', cel, rodzaj }, rodzaj === 'embargo' ? { na: wrog } : {}, rodzaj === 'gospodarcza' ? { s: brak } : {}));
          if (w.ok && w.zgoda === false) { if (M.los(stan) < 0.1 + agr * 0.6) wypowiedz(stan, n, cel); delete N.casus[cel]; }
        }
      }
    }
    // człowiek odrzucił ultimatum: jedna decyzja, czy spełnić groźbę
    for (const x of Object.keys(N.casus || {})) {
      if (N.casus[x] < stan.runda || !stan.narody[x].zyje || M.wWojnie(stan, n, x)) { delete N.casus[x]; continue; }
      if (stan.narody[x].gracz !== 'czlowiek') continue;
      if (!pat && M.przewaga(stan, n, x) >= 1.1 && M.los(stan) < 0.15 + agr * 0.6 + 0.2 * T.czlowiek) wypowiedz(stan, n, x);
      delete N.casus[x];
    }
    // nowa wojna – państwa agresywne (albo z zadaniem przejęcia), z wojskiem i przewagą; przy wyższej trudności chętniej na człowieka
    // z planem (ZASADY.komputer, atak): kto ma wyraźnie silniejszą armię niż średnia mocarstw, sam szuka okazji; lidera wyścigu (od 70% drogi) atakuje chętniej
    const planuje = AI.styl && M.mocarstwo(stan, n) ? AI.styl(stan).atak * T.agresja * (M.stylCharakteru ? M.stylCharakteru(stan, n).atak || 1 : 1) : 0, mocny = planuje > 0 && M.silaWojska(stan, n) > 1.25 * AI.sredniaSila(stan);
    // sąsiednie mocarstwo walczy gdzie indziej: okazja dla każdego, kto ma plan i armię
    const zajeci = planuje > 0 && AI.zajety ? M.sasiedniNarody(stan, n).filter(x => M.mocarstwo(stan, x) && AI.zajety(stan, n, x) && M.relacja(stan, n, x) < 20 && M.silaWojska(stan, n) > 0.8 * M.silaWojska(stan, x)) : [];
    if (!pat && (agr > 0.04 || przejmuje || mocny || zajeci.length) && N.d.wojsko >= 2 && !M.wrogowie(stan, n).length && N.d.stabilnosc > -2 && M.los(stan) < Math.max(agr * 1.5, przejmuje ? 0.2 : 0, mocny ? 0.08 * planuje : 0, zajeci.length ? 0.1 * planuje : 0)) {
      const moja = M.silaWojska(stan, n);
      let najl = null, ocena = 0;
      for (const x of M.sasiedniNarody(stan, n)) {
        if (M.wSojuszu(stan, n, x) || M.wplyw(stan, x, n) >= 25 || M.ochronaStartu(stan, x)) continue;   // kraj, w którym ma wpływy, woli zdobyć bez wojny
        if (M.przerzut(stan, n, x) < 1) continue;   // przez morze nie zaczyna wojny bez okrętów desantowych
        const rel = M.relacja(stan, n, x), czl = stan.narody[x].gracz === 'czlowiek', lider = planuje > 0 && M.mocarstwo(stan, x) && M.bliskoWygranej(stan, x) >= 70, okazja = mocny && M.mocarstwo(stan, x) && M.silaWojska(stan, x) < 0.6 * AI.sredniaSila(stan) || zajeci.includes(x);
        if (rel > 20 + (czl ? 25 * T.czlowiek : 0) + (lider ? 20 : 0) || !(lider || okazja) && (rel > -10 && agr < 0.2 && !przejmuje && !(czl && T.czlowiek >= 1))) continue;   // przy neutralnych relacjach atakują tylko państwa agresywne
        let obrona = M.silaKoalicji(stan, x, n) * M.premiaObroncy(stan, x, n);
        if (M.wrogowie(stan, x).length) obrona *= zajeci.includes(x) ? 0.6 : 0.7;
        const stosunek = moja / obrona, o = stosunek * (1 - rel / 200) * (czl ? 1 + 0.5 * T.czlowiek : 1) * (M.krzywda ? 1 + M.krzywda(stan, n, x) / 200 + (stan.koal && stan.koal.l === x && stan.koal.cz.includes(n) ? 0.5 : 0) : 1) * (lider ? 1 + 0.6 * planuje : 1);
        if (stosunek >= T.przewaga && o > ocena) { najl = x; ocena = o; }
      }
      if (najl && !(AI.szykuj && AI.szykuj(stan, n, najl))) wypowiedz(stan, n, najl);   // silnego przeciwnika najpierw szykuje albo umawia wspólny atak (js/sztab.js)
    }
    // koalicja: człowiek prowadzi wojnę – państwa, które go nie lubią, czasem dołączają do jego przeciwników;
    // tylko mocarstwa, sąsiedzi i sojusznicy przeciwnika, i tylko do trzech wrogów naraz (wcześniej dołączały dalekie maleństwa)
    if (!pat && T.koalicja > 0 && !M.wrogowie(stan, n).length && N.d.wojsko >= 2 && N.d.stabilnosc > -2) {
      for (const h of ludzie(stan)) {
        const wr = M.wrogowie(stan, h);
        if (h === n || !wr.length || wr.length >= (T.koalicja >= 0.2 ? 3 : 2) || !M.moznaDolaczyc(stan, n, h) || M.ochronaStartu(stan, h) || M.wSojuszu(stan, n, h) || M.pakt(stan, n, h)) continue;
        const druh = wr.some(x => M.wSojuszu(stan, n, x)), moc = M.mocarstwo(stan, n);
        if (!druh && !moc && !M.styk(stan, n, h) || M.relacja(stan, n, h) >= (druh ? 0 : -15)) continue;
        if (!wr.some(x => M.wSojuszu(stan, n, x) || M.relacja(stan, n, x) >= 0)) continue;
        if (M.silaWojska(stan, n) + wr.reduce((a, x) => a + M.silaWojska(stan, x), 0) < M.silaWojska(stan, h) * 0.9) continue;
        if (M.los(stan) < T.koalicja * (druh ? 1 : moc ? 0.6 : 0.3)) { wypowiedz(stan, n, h); break; }
      }
    }
    // mobilizacja w czasie wojny, gdy są surowce
    if (wrogowie.length && (M.zd(stan, n).darmowaMobilizacja || (N.sur.zelazo >= 8 && N.sur.ropa >= 6))) M.akcja(stan, n, { typ: 'mobilizacja' });
    // umowy handlowe z przyjaznymi państwami
    if (M.wolneUmowy(stan, n) > 0 && M.los(stan) < (potrz.umowy > M.umowyNarodu(stan, n).length ? 0.6 : 0.2)) {   // handel się opłaca: podatki, tańsze kontrakty i miejsce na kolejny
      const kand = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !M.maUmowe(stan, n, x) && !M.wWojnie(stan, n, x)
        && M.relacja(stan, n, x) >= 0 && M.wolneUmowy(stan, x) > 0 && !stan.propozycje.some(p => p.od === n && p.do === x));
      if (kand.length) M.akcja(stan, n, { typ: 'umowa', cel: kand[Math.floor(M.los(stan) * kand.length)] });
    }
    // szukanie sojusznika przeciw wrogowi
    if (wrogowie.length && M.los(stan) < 0.15) {
      const wrog = wrogowie[0];
      const kand = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !M.wSojuszu(stan, n, x)
        && !M.wWojnie(stan, n, x) && M.relacja(stan, n, x) >= 30 && M.relacja(stan, x, wrog) < -20);
      if (kand.length) M.akcja(stan, n, { typ: 'sojusz', cel: kand[Math.floor(M.los(stan) * kand.length)] });
    }
    // pakt o nieagresji: słabsze państwo zabezpiecza się przed silniejszym, nieprzyjaznym sąsiadem
    if (!wrogowie.length && !pat && M.los(stan) < 0.025) {
      const moja = M.silaWojska(stan, n);
      const kand = M.sasiedniNarody(stan, n).filter(x => stan.narody[x].zyje && !M.pakt(stan, n, x) && !M.wSojuszu(stan, n, x) && !M.wWojnie(stan, n, x)
        && M.relacja(stan, n, x) > -50 && M.relacja(stan, n, x) < 20 && M.silaWojska(stan, x) > moja * 1.1 && !stan.propozycje.some(p => p.od === n && p.do === x))
        .sort((a, b) => M.silaWojska(stan, b) - M.silaWojska(stan, a));
      if (kand.length) M.akcja(stan, n, { typ: 'pakt', cel: kand[0] });
    }
    // sojusz w czasie pokoju: z bardzo bliskim partnerem (manewry, wywiad, tańsze kontrakty, technologia) – najwyżej dwóch sojuszników
    // (trudność: więcej sojuszy i niższy próg relacji)
    if (!wrogowie.length && !pat && M.sojusznicyTraktatowi(stan, n).length < 2 && M.los(stan) < 0.04 * T.sojusze) {
      const prog = 60 - 10 * (T.sojusze - 1);
      const kand = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !M.wSojuszu(stan, n, x) && !M.wrogowie(stan, x).length && !M.patron(stan, x)
        && M.relacja(stan, n, x) >= prog && M.sojusznicyTraktatowi(stan, x).length < 2 && !stan.propozycje.some(p => p.od === n && p.do === x));
      if (kand.length) M.akcja(stan, n, { typ: 'sojusz', cel: kand.sort((a, b) => M.relacja(stan, n, b) - M.relacja(stan, n, a))[0] });
    }
    // wspólny front przeciw człowiekowi, z którym stosunki są złe: sojusz z kimś, kto też go nie lubi
    if (T.czlowiek > 0 && !pat && M.sojusznicyTraktatowi(stan, n).length < 2 && M.los(stan) < 0.05 * T.sojusze) {
      const h = ludzie(stan).find(x => x !== n && M.relacja(stan, n, x) <= -20);
      const kand = h ? Object.keys(stan.narody).filter(x => x !== n && x !== h && stan.narody[x].zyje && stan.narody[x].gracz !== 'czlowiek' && !M.wSojuszu(stan, n, x) && !M.wWojnie(stan, n, x) && !M.patron(stan, x)
        && M.relacja(stan, n, x) >= 20 && M.relacja(stan, x, h) <= -10 && M.sojusznicyTraktatowi(stan, x).length < 2 && !stan.propozycje.some(p => p.od === n && p.do === x)) : [];
      if (kand.length) M.akcja(stan, n, { typ: 'sojusz', cel: kand.sort((a, b) => M.relacja(stan, b, h) - M.relacja(stan, a, h))[0] });
    }
    // pomoc dla przyjaciół prowadzących wojnę z naszymi przeciwnikami (raz na rok)
    if (stan.kwartal === 2 && N.skarb > 120) {
      for (const x of Object.keys(stan.narody)) {
        if (x === n || !stan.narody[x].zyje || M.relacja(stan, n, x) < 50) continue;
        if (M.wrogowie(stan, x).some(w => M.relacja(stan, n, w) < -30)) { M.akcja(stan, n, { typ: 'dar', cel: x, kwota: Math.round(N.skarb * 0.08) }); break; }
      }
    }
    // własne cieśniny: blokada dla wrogów, zdjęcie blokady po pokoju
    for (const c of M.ciesninyNarodu(stan, n)) {
      for (const x of M.wrogowie(stan, n)) if (!stan.blokady.some(b => b.c === c && b.cel === x)) M.akcja(stan, n, { typ: 'blokuj', c, cel: x });
      for (const b of stan.blokady.filter(b => b.c === c && b.kto === n && !b.do)) {
        if (!M.wWojnie(stan, n, b.cel) && M.relacja(stan, n, b.cel) > -50) M.akcja(stan, n, { typ: 'odblokuj', c, cel: b.cel });
      }
    }
  }

  // Operacje tajne przeciw wrogom i rywalom
  function tajne(stan, n, N, wojna, potrz) {
    // finansowanie opozycji u wroga albo mocno skłóconego państwa; koniec, gdy brakuje pieniędzy albo stosunki się poprawiły
    const Ro = M.ZASADY.opozycja, finans = M.opozycjaNarodu(stan, n);
    for (const x of finans) if (N.skarb < 40 || (M.relacja(stan, n, x) > 0 && !M.wWojnie(stan, n, x))) M.akcja(stan, n, { typ: 'opozycjaStop', cel: x });
    if (N.d.wywiadZ >= 2 && N.skarb > 90 && M.opozycjaNarodu(stan, n).length < Ro.max && M.los(stan) < 0.12) {
      const cele = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !finans.includes(x) && (M.wWojnie(stan, n, x) || M.relacja(stan, n, x) <= -40)
        && M.skutecznoscOpozycji(stan, n, x) >= 0.5 && M.wykrycieOpozycji(stan, n, x) <= 0.15).sort((a, b) => stan.narody[a].d.stabilnosc - stan.narody[b].d.stabilnosc);
      if (cele.length) M.akcja(stan, n, { typ: 'opozycja', cel: cele[0] });
    }
    // zadanie wymaga udanych operacji: tania operacja przeciw państwu, z którym relacje są najgorsze
    if (potrz.ops > 0 && N.skarb > REZERWA + 60 + M.kosztOperacji(stan, n, 'wplywy') * 2) {
      const cele = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !M.maUmowe(stan, n, x) && !M.wSojuszu(stan, n, x) && M.szansaOperacji(stan, n, x) >= 0.35)
        .sort((a, b) => M.relacja(stan, n, a) - M.relacja(stan, n, b) || M.szansaOperacji(stan, n, b) - M.szansaOperacji(stan, n, a));
      if (cele.length) { M.akcja(stan, n, { typ: 'operacja', rodzaj: M.los(stan) < 0.5 ? 'wplywy' : 'korupcja', cel: cele[0] }); return; }
    }
    if (N.d.wywiadZ < 1 || N.skarb < 65 || M.los(stan) > 0.15 + N.agresja * 0.3) return;
    const cele = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && (M.wWojnie(stan, n, x) || M.relacja(stan, n, x) <= -50)
      && M.szansaOperacji(stan, n, x) >= 0.4);
    if (!cele.length) return;
    const cel = cele[Math.floor(M.los(stan) * cele.length)], C = stan.narody[cel];
    let rodzaje = M.wWojnie(stan, n, cel) ? ['dywersja', 'dywersjaF', 'dywersjaL', 'sabotaz', 'terror'].filter(r => { const O = M.OPERACJE[r], d = O.dzial; return O.kat ? M.mocRodzaju(stan, cel, O.kat) > 0 : !d || M.poziomy(C)[d] > M.minPoziom(d); }) : ['terror', 'korupcja', 'wplywy', 'sabotaz'];
    // wersja 18: nowe operacje – w czasie wojny uderzają w gospodarkę i armię, w pokoju w wywiad i relacje celu
    if (M.wWojnie(stan, n, cel)) rodzaje.push('cyber', 'werbunek', 'strajki', 'magazyn');
    else rodzaje.push('dezinformacja', 'cyber');
    if (C.d.wywiadZ >= 2) rodzaje.push('podwojni');
    if (C.d.technologia >= 2) rodzaje.push('zamach');
    rodzaje = rodzaje.filter(r => !M.celeOperacji(stan, n, cel, { rodzaj: r }).blad);
    if (!rodzaje.length) return;
    if (C.d.technologia > N.d.technologia + 1) rodzaje.push('kradziez');
    M.akcja(stan, n, { typ: 'operacja', rodzaj: rodzaje[Math.floor(M.los(stan) * rodzaje.length)], cel });
  }

  global.MocarstwaAI = AI;
  if (typeof module !== 'undefined') module.exports = AI;
})(typeof window !== 'undefined' ? window : globalThis);
