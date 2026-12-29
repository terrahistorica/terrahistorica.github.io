// ============================================================================
//  MOCARSTWA – łatwiejszy start i wygoda: poziom trudności, ochrona na start, samouczek, doradca,
//  automaty (odnawianie kontraktów, zapas surowców), rozbudowa hurtem, prognoza na kilka tur
//  Okna: js/okno-wygody.js. Objaśnienia: js/opisy.js.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, { AKCJE, zaokr } = W;

  Object.assign(Z.ZASADY, {
    // poziom trudności (osobno od zachowania rywali – ZASADY.trudnosc):
    // ceny = mnożnik wszystkich kosztów gracza, skarb = mnożnik pieniędzy na start, poparcie = kroki po 5% na start (na stałe),
    // katastrofy / kryzysy = mnożnik szans, ochrona = tyle pierwszych tur nikt nie wypowie graczowi wojny,
    // rywaleCeny = mnożnik kosztów rywali-mocarstw, rywale = poprawki do zachowania rywali (dodawane; agresja mnożona)
    poziomy: {
      latwy: { nazwa: 'Łatwy', opis: 'wszystko 15% taniej, lepszy start, mniej katastrof, łagodniejsi rywale, 12 tur ochrony', ceny: 0.85, skarb: 1.5, poparcie: 2, katastrofy: 0.5, kryzysy: 0.6, ochrona: 12, rywaleCeny: 1.05,
        rywale: { agresja: 0.85, czlowiek: -0.3, przewaga: 0.1, koalicja: -0.1 } },
      sredni: { nazwa: 'Średni', opis: 'zwykłe ceny i zwykły start, 8 tur ochrony', ceny: 1, skarb: 1, poparcie: 0, katastrofy: 1, kryzysy: 1, ochrona: 8, rywaleCeny: 1, rywale: null },
      trudny: { nazwa: 'Trudny', opis: 'wszystko 15% drożej, gorszy start, więcej katastrof i kryzysów, sprytniejsi rywale z kosztami niższymi o 15%, 4 tury ochrony', ceny: 1.15, skarb: 0.6, poparcie: -2, katastrofy: 1.6, kryzysy: 1.5, ochrona: 4, rywaleCeny: 0.85,
        rywale: { agresja: 1.15, czlowiek: 0.2, przewaga: -0.05, koalicja: 0.1 } },
      bardzoTrudny: { nazwa: 'Bardzo trudny', opis: 'wszystko 20% drożej, najgorszy start, dużo katastrof i kryzysów, rywale z kosztami niższymi o 30% i wielką armią, 2 tury ochrony', ceny: 1.2, skarb: 0.5, poparcie: -2, katastrofy: 1.8, kryzysy: 1.7, ochrona: 2, rywaleCeny: 0.7,
        rywale: { agresja: 1.3, czlowiek: 0.35, przewaga: -0.1, koalicja: 0.2 } }
    },
    // tryb prosty: tura, od której widać przycisk (reszta od początku); samouczek: nagroda za krok (×10 mln $)
    prosty: { kraj: 2, dyplomacja: 3, gospodarka: 4, nauka: 5, wplywy: 6, wojsko: 6, ekspansja: 8, ranking: 10, arsenal: 15 },
    samouczek: { nagroda: 5 },
    // automaty: odnowienie u tego samego dostawcy, gdy cena wzrosła najwyżej tyle razy; zapas – do wyboru tyle tur zużycia
    automaty: { drozej: 1.2, zapasy: [0, 2, 4, 6] },
    prognoza: { tury: 5 }
  });
  const R = Z.ZASADY;
  const czlowiek = N => N.gracz === 'czlowiek';
  Z.poziomGry = stan => R.poziomy[stan.poziom] || R.poziomy.sredni;

  // ---- Nowa gra: poziom trudności i samouczek -------------------------------------------------------------------------
  const nowaGra = Z.nowaGra;
  Z.nowaGra = function (ust) {
    const stan = nowaGra(ust), id = R.poziomy[ust.poziom] ? ust.poziom : 'sredni', P = R.poziomy[id];
    stan.poziom = id;
    for (const [n, N] of Object.entries(stan.narody)) {
      if (!czlowiek(N)) { if (P.rywaleCeny !== 1 && Z.mocarstwo(stan, n)) N.trud = P.rywaleCeny; continue; }
      if (P.ceny !== 1) N.trud = P.ceny;
      if (P.katastrofy !== 1) N.kat = P.katastrofy;
      N.skarb = zaokr(N.skarb * P.skarb);
      N.d.stabilnosc += P.poparcie;   // zostaje jako punkt wyjścia poparcia (N.stabBaza po wyborze karty)
      N.ochr = P.ochrona;
      if (ust.prosty) { N.prosty = true; N.samo = { k: 0, od: 1, a: {} }; }
    }
    return stan;
  };

  // ---- Ochrona na start: ile jeszcze tur nikt nie wypowie temu państwu wojny ----
  Z.ochronaStartu = (stan, n) => { const N = stan.narody[n]; return N && N.ochr && czlowiek(N) ? Math.max(0, N.ochr - stan.runda + 1) : 0; };
  const wojna = AKCJE.wojna;
  AKCJE.wojna = function (stan, n, a, N) {
    const t = Z.ochronaStartu(stan, a.cel);
    if (t) return { ok: false, blad: `${stan.narody[a.cel].nazwa}: ochrona na start – jeszcze ${t} ${t === 1 ? 'tura' : t < 5 ? 'tury' : 'tur'}.` };
    return wojna(stan, n, a, N);
  };
  Z.haki.wojna.push((stan, a) => { const N = stan.narody[a]; if (Z.ochronaStartu(stan, a)) { N.ochr = 0; N.raport.push('🛡️ Wypowiedziano wojnę – ochrona na start się skończyła.'); } });
  Z.haki.tura.push((stan, n, N) => { if (N.ochr && czlowiek(N) && N.ochr === stan.runda) N.raport.push('🛡️ To ostatnia tura ochrony na start. Od następnej można wypowiedzieć ci wojnę.'); });

  // ---- Prognoza: pieniądze i surowce na kolejne tury, gdy nic się nie zmieni ----
  // zwraca [{ tura, skarb, dochod, kontrakty, sur: { … } }]
  Z.prognoza = function (stan, n, ile = R.prognoza.tury) {
    const N = stan.narody[n], p = Z.podatki(stan, n), doch = zaokr(p.netto + p.dostaje + p.inne), zuz = Z.zuzycie(stan, n).razem, wyd = Z.wydobycie(stan, n), cap = Z.pojemnosc(stan, n), zz = Z.zuzycieZastosowan ? Z.zuzycieZastosowan(stan, n) : {};   // zz = zastosowania i amunicja (js/materialy.js)
    const kon = Z.kontraktyNarodu(stan, n).filter(k => !k.wstrzymany), pol = N.pol && Z.POLITYKI[N.pol.typ] ? Z.kosztPolityki(stan, n, N.pol.typ) : 0;
    const sur = Object.assign({}, N.sur), w = [];
    let skarb = N.skarb;
    for (let i = 1; i <= ile; i++) {
      let kosztK = 0;
      for (const d of N.dostawy) if (Math.max(1, d.za) === i) sur[d.s] = Math.min(cap, sur[d.s] + d.ile);
      for (const k of kon) {
        const na = k.czarny ? R.kontrakty.czarny.naTure : 1;
        if (k.zostalo > (i - 1) * na) kosztK += Z.kosztPierwszejDostawy(stan, n, k.od, k.s, k.ile, k.cena);
        if (i > 1 && k.zostalo > (i - 2) * na) sur[k.s] = Math.min(cap, sur[k.s] + k.ile * na);   // zapłacone w poprzedniej turze
      }
      for (const s of Object.keys(sur)) sur[s] = Math.max(-1, Math.min(cap, sur[s] + (wyd[s] || 0)) - (zuz[s] || 0) - (zz[s] || 0));
      const brak = {}; for (const s of Object.keys(sur)) if (sur[s] < 0) { brak[s] = 1; sur[s] = 0; }
      skarb = zaokr(skarb + doch - kosztK - pol);
      w.push({ tura: stan.runda + i, skarb, dochod: doch, kontrakty: zaokr(kosztK), sur: Object.assign({}, sur), brak });
    }
    return w;
  };

  // ---- Automaty -----------------------------------------------------------------------------------------------------------
  AKCJE.automat = function (stan, n, a, N) {
    const A = N.auto = N.auto || { zapas: {} };
    if (a.co === 'kontrakty') { A.kontrakty = !!a.wl; return { ok: true, tekst: A.kontrakty ? 'Kontrakty będą się same odnawiać.' : 'Kontrakty nie będą się odnawiać.' }; }
    if (a.co === 'zapas' && Z.SUROWCE[a.s] && R.automaty.zapasy.includes(+a.tury)) {
      if (+a.tury) A.zapas[a.s] = +a.tury; else delete A.zapas[a.s];
      return { ok: true, tekst: `${Z.SUROWCE[a.s].nazwa}: ${+a.tury ? `zapas na ${a.tury} tury` : 'bez automatu'}.`.replace('6 tury', '6 tur') };
    }
    return { ok: false, blad: 'Nie ma takiego automatu.' };
  };
  // najtańsza oferta zwykłego kontraktu (bez wojen na surowce i odmów)
  const oferta = (stan, n, s) => Z.ofertyKontraktow(stan, n, s).filter(o => !o.odmowa && o.wolne >= 1).sort((a, b) => a.cena - b.cena)[0] || null;
  function podpisz(stan, n, od, s, ile, tury) {
    const w = Math.min(ile, Z.wolnyEksport(stan, od, s));
    return w >= 1 ? Z.akcja(stan, n, { typ: 'kontrakt', od, s, ile: Math.floor(w), tury }) : { ok: false, blad: `${stan.narody[od].nazwa}: brak wolnego eksportu.` };
  }
  Z.haki.wygaslKontrakt.push((stan, n, k) => {
    const N = stan.narody[n];
    if (czlowiek(N) && N.auto && N.auto.kontrakty && !k.czarny) (N.odnow = N.odnow || []).push({ od: k.od, s: k.s, ile: k.ile, tury: k.tury, cena: k.cena, r: stan.runda + 1 });   // ostatnia dostawa jest dziś, nowa umowa od następnej tury
  });
  Z.haki.poczatek.push((stan, n, N) => {
    if (!czlowiek(N) || N.zestawy) return;
    for (const x of (N.odnow || []).filter(x => x.r <= stan.runda)) {
      const S = Z.SUROWCE[x.s], D = stan.narody[x.od], c = D && D.zyje ? Z.cenaKontraktu(stan, n, x.od, x.s, x.tury) : { odmowa: 'nie ma takiego dostawcy' };
      let w = !c.odmowa && c.cena <= x.cena * R.automaty.drozej ? podpisz(stan, n, x.od, x.s, x.ile, x.tury) : { ok: false, blad: c.odmowa || 'za drogo' }, od = x.od;
      if (!w.ok) { const o = oferta(stan, n, x.s); if (o && o.od !== x.od && o.cena <= x.cena * R.automaty.drozej * 1.1) { od = o.od; w = podpisz(stan, n, o.od, x.s, x.ile, x.tury); } }
      N.raport.push(w.ok ? `🔁 Automat: odnowiony kontrakt – ${S.nazwa}, ${stan.narody[od].nazwa}${od !== x.od ? ' (nowy dostawca)' : ''}.` : `⚠ Automat: kontrakt nieodnowiony – ${S.nazwa} (${w.blad.replace(/\.$/, '')}).`);
    }
    if (N.odnow) { N.odnow = N.odnow.filter(x => x.r > stan.runda); if (!N.odnow.length) delete N.odnow; }
    if (!N.auto) return;
    const zuz = Z.zuzycie(stan, n).razem, wyd = Z.wydobycie(stan, n);
    for (const [s, t] of Object.entries(N.auto.zapas || {})) {
      const z = zuz[s] || 0, naTure = (wyd[s] || 0) + Z.zKontraktow(stan, n, s), mam = N.sur[s] + Z.wDrodze(stan, n, s);
      if (z <= 0 || mam >= z * t) continue;
      const ile = Math.ceil(Math.max(0, z - naTure) + (z * t - mam) / 4);   // wyrównuje zużycie i w 4 tury dopełnia zapas
      if (naTure >= z + (z * t - mam) / 4) continue;                        // obecne kontrakty już wystarczą
      const o = oferta(stan, n, s), w = o ? podpisz(stan, n, o.od, s, ile, 4) : { ok: false, blad: 'nikt nie sprzedaje' };
      N.raport.push(w.ok ? `🔁 Automat: ${Z.SUROWCE[s].nazwa} – nowy kontrakt, ${stan.narody[o.od].nazwa}.` : `⚠ Automat: ${Z.SUROWCE[s].nazwa} – ${w.blad.replace(/\.$/, '')}.`);
    }
  });

  // ---- Rozbudowa hurtem: najtańsze budynki danego typu (albo wszystkie), po jednym poziomie na turę ----
  Z.planHurtu = function (stan, n, typ, ile = Infinity) {
    const N = stan.narody[n], mam = { skarb: N.skarb, sur: Object.assign({}, N.sur) }, plan = [], koszt = { pieniadze: 0, sur: {} };
    const kand = N.obiekty.map((o, i) => ({ o, i })).filter(({ o }) => !o.wl && !o.sab && !o.fuz && (typ === 'wszystko' || o.typ === typ)).map(x => Object.assign(x, { k: Z.kosztRozbudowy(stan, n, x.i) })).filter(x => x.k)
      .sort((a, b) => a.k.pieniadze - b.k.pieniadze);
    for (const { i, k } of kand) {
      if (plan.length >= ile || mam.skarb < k.pieniadze) break;
      if (Object.entries(k.sur || {}).some(([s, q]) => mam.sur[s] < q)) continue;
      mam.skarb -= k.pieniadze; koszt.pieniadze = zaokr(koszt.pieniadze + k.pieniadze);
      for (const [s, q] of Object.entries(k.sur || {})) { mam.sur[s] -= q; koszt.sur[s] = zaokr((koszt.sur[s] || 0) + q, 100); }
      plan.push(i);
    }
    return { plan, koszt, wszystkich: kand.length };
  };
  AKCJE.rozbudujHurt = function (stan, n, a, N) {
    if (a.co !== 'wszystko' && !Z.BUDYNKI[a.co]) return { ok: false, blad: 'Wybierz rodzaj budynku.' };
    const { plan } = Z.planHurtu(stan, n, a.co, Math.max(1, W.calk(a.ile) || Infinity));
    if (!plan.length) return { ok: false, blad: 'Nie ma czego rozbudować – brak pieniędzy, surowców albo budynków do rozbudowy.' };
    let ile = 0; const przed = N.skarb;
    for (const i of plan) if (AKCJE.rozbuduj(stan, n, { i }, N).ok) ile++;
    return ile ? { ok: true, tekst: `Rozbudowano budynków: ${ile} (${Z.kasa(zaokr(przed - N.skarb))}).` } : { ok: false, blad: 'Nie udało się nic rozbudować.' };
  };

  // ---- Samouczek: 10 kroków, najwyżej jeden na turę. gotowe = co gracz ma zrobić; okno = co otwiera przycisk „Pokaż” ----
  const zrobil = typ => (stan, N) => !!N.samo.a[typ];
  Z.SAMOUCZEK = [
    { t: 'Wybuduj firmę', o: 'Firmy to twoje PKB, a od PKB masz podatki.', okno: 'sklep:budowa', gotowe: zrobil('buduj') },
    { t: 'Podpisz kontrakt na ropę albo gaz', o: 'Miasta co turę zużywają surowce. Gdy ich zabraknie, spada poparcie.', okno: 'karty', gotowe: zrobil('kontrakt') },
    { t: 'Załóż ambasadę albo konsulat', o: 'Placówki poprawiają relacje i obniżają ceny kontraktów. Wybierz kraj na liście.', okno: 'dyplomacja', gotowe: zrobil('placowka') },
    { t: 'Rozbuduj jeden budynek', o: 'Wyższy poziom daje więcej, a nie zajmuje nowego miejsca.', okno: 'sklep:budynki', gotowe: (stan, N) => !!(N.samo.a.rozbuduj || N.samo.a.rozbudujHurt) },
    { t: 'Zaproponuj umowę handlową', o: 'Umowa zwiększa podatki obu państw i daje miejsce na kolejny kontrakt.', okno: 'dyplomacja', gotowe: zrobil('umowa') },
    { t: 'Zdobądź wpływy w mniejszym kraju', o: 'O mniejsze kraje walczą wszystkie mocarstwa. Od 50% kraj jest w twojej strefie.', okno: 'wplywy', gotowe: zrobil('wplyw') },
    { t: 'Zamów sprzęt albo żołnierzy', o: 'Silna armia odstrasza sąsiadów. Zakładka „Zbrojenia”.', okno: 'sklep:sprzet', gotowe: (stan, N) => !!(N.samo.a.zamow || N.samo.a.mobilizacja || N.samo.a.buduj > 1) },
    { t: 'Zleć zwiad', o: 'Cudze wojsko i pieniądze są ukryte. Kliknij obce państwo na mapie i wybierz zwiad.', okno: 'mapa', gotowe: zrobil('zwiad') },
    { t: 'Zrób śledztwo w swoim mieście', o: 'Śledztwo wykrywa afery i obcych agentów. Zakładka „Państwo”.', okno: 'sklep:rozwoj', gotowe: zrobil('sledztwo') },
    { t: 'Obejrzyj drogi do zwycięstwa', o: 'Wybierz jedną i do niej dąż.', okno: 'zwyciestwo', gotowe: zrobil('zobacz') }
  ];
  // krok, który gracz ma teraz przed sobą (null = nie ma samouczka, skończony albo na dziś koniec)
  Z.krokSamouczka = function (stan, n) {
    const S = stan.narody[n].samo;
    return S && S.k < Z.SAMOUCZEK.length ? Object.assign({ nr: S.k + 1, czeka: stan.runda < S.od }, Z.SAMOUCZEK[S.k]) : null;
  };
  AKCJE.samouczek = function (stan, n, a, N) {
    if (a.co === 'odkryj') { delete N.prosty; return { ok: true, tekst: 'Wszystkie przyciski są już widoczne.' }; }
    if (a.co === 'koniec') { delete N.samo; return { ok: true, tekst: 'Samouczek wyłączony.' }; }
    if (a.co === 'zobacz') return N.samo ? { ok: true } : { ok: false, blad: 'Samouczek jest wyłączony.' };
    return { ok: false, blad: 'Nieznane polecenie samouczka.' };
  };
  Z.haki.akcja.push((stan, n, a, w, N) => {
    if (!N.samo) return;
    const typ = a.typ === 'samouczek' ? a.co : a.typ;
    N.samo.a[typ] = (N.samo.a[typ] || 0) + 1;
    const K = Z.krokSamouczka(stan, n);
    if (!K || K.czeka || !K.gotowe(stan, N)) return;
    N.samo.k++; N.samo.od = stan.runda + 1; N.skarb = zaokr(N.skarb + R.samouczek.nagroda);
    w.samouczek = `${K.t} – zrobione! +${Z.kasa(R.samouczek.nagroda)}`;
    if (N.samo.k >= Z.SAMOUCZEK.length) { delete N.samo; w.samouczek += '. To koniec samouczka.'; }
  });
  // tryb prosty: czy przycisk („dyplomacja”, „wplywy”, „wojsko”, „ranking”, „arsenal”…) już widać
  Z.widacPrzycisk = (stan, n, co) => { const N = stan.narody[n], od = R.prosty[co]; return !N.prosty || !od || stan.runda >= od || (co === 'wojsko' && Z.wrogowie(stan, n).length > 0) || (co === 'dyplomacja' && stan.propozycje.some(p => p.do === n)); };
  Z.odkryciaTury = (stan, n) => (stan.narody[n].prosty ? Object.keys(R.prosty).filter(k => R.prosty[k] === stan.runda) : []);

  // ---- Doradca: podpowiedzi na tę turę ----------------------------------------------------------------------------------
  // Z.PORADY: funkcje (stan, n, N, dodaj) – kolejne części gry dopisują swoje.
  // dodaj({ id, w: waga (im więcej, tym wyżej), t: tekst, okno, wazne: pokazać przed końcem tury })
  Z.PORADY = [];
  Z.porady = function (stan, n) {
    const N = stan.narody[n], w = [];
    if (!N || !N.zyje || N.zestawy) return w;
    for (const f of Z.PORADY) f(stan, n, N, x => w.push(x));
    return w.sort((a, b) => b.w - a.w);
  };
  const tur = t => `${t} ${t === 1 ? 'turę' : t % 10 >= 2 && t % 10 <= 4 && (t < 10 || t > 20) ? 'tury' : 'tur'}`;
  Z.PORADY.push((stan, n, N, dodaj) => {
    const P = Z.prognoza(stan, n), zuz = Z.zuzycie(stan, n).razem;
    // surowce, których zabraknie
    for (const s of Object.keys(Z.SUROWCE)) {
      if (!(zuz[s] > 0)) continue;
      const i = P.findIndex(x => x.brak[s]);
      if (i >= 0) dodaj({ id: 'brak:' + s, w: 100 - i * 8 + zuz[s] * 0.1, t: i === 0 ? `${Z.SUROWCE[s].nazwa}: zabraknie w następnej turze. Podpisz kontrakt.` : `${Z.SUROWCE[s].nazwa}: zapasu starczy na ${tur(i)}. Podpisz kontrakt.`, okno: 'karty:' + s, wazne: i <= 1 });
    }
    // pieniądze
    const minus = P.findIndex(x => x.skarb < 0);
    if (N.skarb < 0) dodaj({ id: 'dlug', w: 98, t: 'Masz dług i spada poparcie. Sprzedaj surowce albo budynek.', okno: 'sklep:surowce', wazne: true });
    else if (minus >= 0) dodaj({ id: 'minus', w: 90 - minus * 5, t: `Za ${tur(minus + 1)} zabraknie ci pieniędzy: kontrakty kosztują więcej, niż zarabiasz.`, okno: 'prognoza', wazne: minus === 0 });
    const firma = Z.kosztBudowy(stan, n, 'firma', 'budowa');
    if (!N.budowy.length && minus < 0 && N.skarb >= firma.pieniadze * 1.5) dodaj({ id: 'buduj', w: 60, t: 'Nic teraz nie budujesz, a pieniądze leżą. Postaw firmę albo uczelnię.', okno: 'sklep:budowa', wazne: true });
    else if (N.skarb >= firma.pieniadze * 6 && minus < 0) dodaj({ id: 'bogaty', w: 40, t: 'Masz dużo wolnych pieniędzy. Rozbuduj budynki.', okno: 'sklep:budynki' });
    // sprawy, które czekają na decyzję
    const prop = stan.propozycje.filter(p => p.do === n).length;
    if (prop) dodaj({ id: 'prop', w: 85, t: prop === 1 ? 'Jedna propozycja czeka na twoją odpowiedź.' : `Propozycje czekające na odpowiedź: ${prop}.`, okno: 'dyplomacja', wazne: true });
    if ((N.nag || []).length) dodaj({ id: 'nagroda', w: 80, t: 'Masz nagrodę do wybrania.', okno: 'zwyciestwo:zadania', wazne: true });
    if (N.czeka.length) dodaj({ id: 'czeka', w: 75, t: 'Gotowy budynek czeka na miejsce. Kliknij na mapie.', okno: 'mapa', wazne: true });
    for (const k of Z.kontraktyNarodu(stan, n)) if (!k.czarny && k.zostalo === 1 && !(N.auto && N.auto.kontrakty)) dodaj({ id: 'kon:' + k.s, w: 45, t: `Kontrakt (${Z.SUROWCE[k.s].nazwa}, ${stan.narody[k.od].nazwa}) kończy się w następnej turze.`, okno: 'karty:' + k.s });
    // kraj
    const pop = N.d.stabilnosc + ((N.ul || {}).stabilnosc || 0);
    if (pop <= -2) { const zle = Z.celStabilnosci(stan, n).skladniki.filter(x => x.v < 0).sort((a, b) => a.v - b.v)[0]; dodaj({ id: 'poparcie', w: 70, t: `Niskie poparcie.${zle ? ` Najbardziej szkodzi: ${zle.opis}.` : ''}`, okno: 'sklep:rozwoj' }); }
    if (N.d.korupcja >= 2 && N.sled === 0) dodaj({ id: 'afery', w: 50, t: `Afery korupcyjne: ${N.d.korupcja}. Zrób śledztwo w mieście.`, okno: 'sklep:rozwoj' });
    // wojna i zagrożenia
    for (const x of Z.wrogowie(stan, n)) {
      const po = Z.postep(stan, n, x), kto = stan.narody[x].nazwa;
      if (po <= -30) dodaj({ id: 'front:' + x, w: 88, t: `Przegrywasz na froncie: ${kto}. Dokup sprzęt albo zaproponuj pokój.`, okno: 'wojna:' + x });
      else if (!N.ataki.length && !N.spec.length) dodaj({ id: 'atak:' + x, w: 48, t: `Wojna z: ${kto}. W tej turze nie było jeszcze żadnych działań.`, okno: 'wojna:' + x, wazne: true });
    }
    if (!Z.wrogowie(stan, n).length && !Z.ochronaStartu(stan, n)) {
      const zly = Z.sasiedniNarody(stan, n).filter(x => stan.narody[x].zyje && Z.mocarstwo(stan, x) && Z.relacja(stan, n, x) < -20 && !Z.pakt(stan, n, x)).map(x => ({ x, p: Z.przewaga(stan, x, n) })).sort((a, b) => b.p - a.p)[0];
      if (zly && zly.p > 1.2) dodaj({ id: 'sasiad', w: 65, t: `${stan.narody[zly.x].nazwa}: zły i silniejszy sąsiad. Umocnij granicę albo zaproponuj pakt.`, okno: 'dyplomacja:' + zly.x });
    }
    // wyścig
    for (const x of Z.scen(stan).grywalne || []) {
      if (x === n || !stan.narody[x] || !stan.narody[x].zyje) continue;
      const d = Z.znanyWyscig ? Z.znanyWyscig(stan, n, x)[0] : null;
      if (d && d.p >= 0.75) dodaj({ id: 'wyscig:' + x, w: 82, t: `${stan.narody[x].nazwa} jest blisko zwycięstwa: ${Z.DROGI[d.id].nazwa} ${Math.round(d.p * 100)}%.`, okno: 'zwyciestwo:wyscig' });
    }
    // rozwój
    if (Z.wolneUmowy(stan, n) > 0 && stan.runda > 3) dodaj({ id: 'umowy', w: 30, t: 'Masz wolne miejsce na umowę handlową.', okno: 'dyplomacja' });
    if (stan.runda > 2) { if (Z.wolneWplywy(stan, n) > 0 && N.skarb > firma.pieniadze) dodaj({ id: 'wplywy', w: 35, t: 'Masz wolne działania we wpływach.', okno: 'wplywy' }); }
    if (!Z.poziomPortu(stan, n) && Z.miasta(stan, n).some(m => m.morze) && stan.runda > 2) dodaj({ id: 'port', w: 25, t: 'Masz miasto nad morzem, ale nie masz portu. Port daje miejsca na kontrakty.', okno: 'sklep:budowa' });
    if (!N.bud.uczelnia && stan.runda > 4) dodaj({ id: 'nauka', w: 22, t: 'Nie masz uczelni. Naukowcy zwiększają PKB i siłę wojska.', okno: 'sklep:budowa' });
    dodaj({ id: 'cel', w: 5, t: 'Sprawdź, która droga do zwycięstwa jest ci najbliższa.', okno: 'zwyciestwo' });
  });
})(typeof window !== 'undefined' ? window : globalThis);
