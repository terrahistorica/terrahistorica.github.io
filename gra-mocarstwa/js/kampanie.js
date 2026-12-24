// ============================================================================
//  MOCARSTWA – tryb kampanii (24.12.2026): wymyślone historie, każda ma 6 rozdziałów z własnym celem i limitem tur.
//  Podstawa: rozdział to misja typu 'rozdzial' (js/misje.js); między rozdziałami zostaje ta sama partia.
//    stan.kamp = { id, nr (rozdział), miejsce (wybór na starcie), d (mierniki i wybory całej kampanii), powt (użyte powtórki), medale: [] }
//  Kampanie państwem: ten plik („Państwo z niczego”) i js/kampanie-swiat.js. Kampanie organizacją: js/organizacja.js i js/org-*.js.
//  Okna: js/okno-kampanii.js. Wszystkie nazwiska i organizacje są wymyślone.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, MI = Z.MISJE, { ogr, zaokr, wpis } = W, { naz, zyje, notuj } = Z.misjaPomoc;
  const P = m => Z.ZASADY.misje.poziomy[m.poz] || Z.ZASADY.misje.poziomy.sredni;
  // powtórki rozdziału: brak = bez limitu
  Object.assign(Z.ZASADY.misje.poziomy.sredni, { powt: 6 }); Object.assign(Z.ZASADY.misje.poziomy.trudny, { powt: 3 }); Object.assign(Z.ZASADY.misje.poziomy.legenda, { powt: 0 });
  Z.KAMPANIE = {};
  Z.powtorkiKampanii = poz => { const x = (Z.ZASADY.misje.poziomy[poz] || {}).powt; return x === undefined ? null : x; };

  // ---- Mierniki kampanii (0–100) i wybory: stan.kamp.d --------------------------------------------------------------------------------------
  const MIER = Z.MIERNIKI_KAMPANII = {};   // skrót → { nazwa, zly (true = im mniej, tym lepiej) }
  const d = s => s.kamp.d, ile = (s, k) => d(s)[k] || 0;
  const zm = (s, k, v) => (d(s)[k] = zaokr(ogr(ile(s, k) + v, 0, 100)));
  const zn = v => (v > 0 ? '+' : '−') + Z.liczba(Math.abs(v));
  const zmiana = (k, v, m) => (m && !!MIER[k].zly === v > 0 ? Math.round(v * P(m).sila) : v);
  const opisM = (mm, m) => Object.entries(mm || {}).filter(([, v]) => v).map(([k, v]) => `${MIER[k].nazwa} ${zn(zmiana(k, v, m))}`).join(', ');
  // opcja sceny: tekst, zmiany mierników, skutki krajowe (e), wynik, dodatkowa funkcja; na trudniejszych poziomach złe zmiany są większe
  const O = (t, mm, e, w, f, o) => ({ t, e: e || undefined, o: (s, n, m) => [opisM(mm, m), o].filter(Boolean).join(', '),
    zrob(s, n, m) { for (const [k, v] of Object.entries(mm || {})) zm(s, k, zmiana(k, v, m)); const x = f ? f(s, n, m) : ''; return [w, x].filter(Boolean).join(' ') || t + '.'; } });
  const S = (ikona, t, tekst, ...o) => ({ ikona, t, tekst, o });
  const rap = (s, t) => { s.narody[s.misja.n].raport.push(t); notuj(s, t); };
  const los = (s, p, tak, nie) => (W.los(s) < p ? tak() : nie());
  const co = (k, tur, inne) => (s, n, m) => (m.d['r_' + k] && s.runda - m.d['r_' + k] < tur ? (tur === 1 ? 'Raz na turę.' : `Raz na ${tur} ${W.tur(tur)}.`) : inne ? inne(s, n, m) : null);
  const byl = (m, s, k) => { m.d['r_' + k] = s.runda; };
  const mocni = (s, n) => Z.scen(s).grywalne.filter(x => x !== n && zyje(s, x));
  const wszyscy = (s, n, v) => { for (const x of mocni(s, n)) Z.zmienRelacje(s, n, x, v); };
  const pkb = (s, n) => Z.podatki(s, n).podstawa, pop = (s, n) => Z.poparcieProc(s.narody[n]);
  const zolnierze = (s, n, q) => { s.narody[n].d.wojsko = zaokr((s.narody[n].d.wojsko || 0) + q / 50, 1000); };
  const pieniadze = (s, n, u) => { const N = s.narody[n], k = Math.max(2, Math.round(Math.max(6, Z.podatki(s, n).netto) * u)); N.skarb = zaokr(N.skarb + k); return k; };
  const wiecej = (opis, jest, cel, t, x) => Object.assign({ opis, jest, cel, ok: jest >= cel, t: t || `${Z.liczba(jest)} / ${Z.liczba(cel)}` }, x);
  const mierZly = (s, k, prog = 100, ok) => ({ opis: MIER[k].duza, jest: 1, cel: 1, ok: ok === undefined ? ile(s, k) < prog : ok, p: 1, pas: ile(s, k) / 100, t: `${Math.round(ile(s, k))} / ${prog}`, zle: ile(s, k) >= prog * 0.75 });
  const mierDobry = (s, k, cel) => ({ opis: MIER[k].duza, jest: ile(s, k), cel, ok: ile(s, k) >= cel, pas: ile(s, k) / 100, t: `${Math.round(ile(s, k))} / ${cel}` });
  // spokój w kampanii: pakt z mocarstwami i sąsiadami, żeby przypadkowa wojna nie przerwała historii
  const spokoj = (s, n) => {
    const T = Z.scen(s).terytoria, sas = Object.keys(s.t).filter(t => s.t[t].w === n).flatMap(t => Object.keys(T[t].sas || {})).map(t => s.t[t] && s.t[t].w).filter(x => x && x !== n && zyje(s, x));
    for (const x of new Set(mocni(s, n).concat(sas))) (s.pakty = s.pakty || []).push({ a: n, b: x, do: s.runda + 120 });
  };
  const plan = l => l.map(([t, id]) => [t, s => Z.pokazScene(s, id)]);
  const kampania = (id, K, R) => {
    Object.assign(MIER, K.mierniki || {});
    Z.KAMPANIE[id] = Object.assign({ id }, K, { rozdzialy: R.map((x, i) => `${id}-${i + 1}`) });
    R.forEach((D, i) => { const x = `${id}-${i + 1}`; MI[x] = Object.assign({ id: x, typ: 'rozdzial', kampania: id, nr: i + 1, ikona: K.ikona, scenariusz: K.scenariusz, kraje: K.kraje, opis: K.opis, medal: D.odRazu ? s => Z.medalZaTempo(s) : undefined }, D); });
  };
  Z.kampaniaPomoc = { P, MIER, d, ile, zm, O, S, rap, los, co, byl, mocni, wszyscy, pkb, pop, zolnierze, pieniadze, wiecej, mierZly, mierDobry, plan, kampania, opisM, spokoj };

  // ---- Początek, następny rozdział, powtórka ---------------------------------------------------------------------------------------------------
  Z.nowaKampania = function ({ kampania: id, n, poz, ziarno }) {
    const K = Z.KAMPANIE[id], miejsce = K.kraje.includes(String(n)) ? String(n) : K.kraje[0];
    return Z.nowaMisja({ misja: K.rozdzialy[0], n: K.panstwo || miejsce, poz, ziarno, scenariusz: K.scen ? K.scen(miejsce) : K.scenariusz, kamp: { id, nr: 1, miejsce, d: {}, powt: 0, medale: [] } });
  };
  Z.jestNastepnyRozdzial = stan => !!(stan.kamp && stan.misja.wynik && stan.misja.wynik.wygrana && Z.KAMPANIE[stan.kamp.id].rozdzialy[stan.kamp.nr]);
  Z.nastepnyRozdzial = function (stan) {
    if (!Z.jestNastepnyRozdzial(stan)) return false;
    const k = stan.kamp, st = stan.misja, D = MI[Z.KAMPANIE[k.id].rozdzialy[k.nr]];
    k.medale[k.nr - 1] = st.wynik.medal; k.nr++; stan.koniec = null;
    stan.misja = { id: D.id, typ: D.typ, n: st.n, poz: st.poz, limit: Z.limitMisji(D, st.poz), od: stan.runda, d: {}, kol: [], byly: [], h: [{ r: stan.runda, t: `Rozdział ${k.nr}: ${D.nazwa}` }], mody: st.mody || [] };
    if (D.start) D.start(stan, st.n, stan.misja);
    Z.zacznijMisje(stan); W.synchronizuj(stan, st.n);
    return true;
  };
  // powtórka: kopia stanu z początku rozdziału, nowe losowania; zwraca nowy stan albo null, gdy nie ma już powtórek
  Z.powtorzRozdzial = function (kopia, powt) {
    const lim = Z.powtorkiKampanii(kopia.misja.poz); if (lim !== null && powt >= lim) return null;
    const s = JSON.parse(JSON.stringify(kopia)); s.kamp.powt = powt + 1; s.los = (s.los * 31 + 7919 * (powt + 1)) % 2147483647 || 1; return s;
  };
  Z.zostaloPowtorek = stan => { const l = Z.powtorkiKampanii(stan.misja.poz); return l === null ? Infinity : Math.max(0, l - (stan.kamp ? stan.kamp.powt : 0)); };

  // =============================================================================================================================
  //  A. Państwo z niczego – jedno miasto ogłasza niepodległość
  //  nacisk = jak bardzo dawne państwo chce wrócić; uz = lista państw, które uznały niepodległość
  // =============================================================================================================================
  const STARE = s => global.WOLNE[s.kamp.miejsce].kraj, stare = s => naz(s, STARE(s)), MIASTO = s => global.WOLNE[s.kamp.miejsce].n;
  const nacisk = (s, m, v) => zm(s, 'nacisk', v > 0 ? v * P(m).sila : v);
  const uzn = s => (d(s).uz = d(s).uz || []);
  const uznaj = (s, x) => { if (!x || uzn(s).includes(x)) return ''; uzn(s).push(x); rap(s, `🤝 ${naz(s, x)} uznaje niepodległość (${uzn(s).length}).`); return naz(s, x); };
  const chetni = (s, n) => Object.keys(s.narody).filter(x => x !== n && x !== STARE(s) && zyje(s, x) && !uzn(s).includes(x) && s.narody[x].kr !== undefined || (Z.scen(s).grywalne.includes(x) && x !== n && x !== STARE(s) && zyje(s, x) && !uzn(s).includes(x))).sort((a, b) => Z.relacja(s, n, b) - Z.relacja(s, n, a) || (Z.scen(s).grywalne.includes(b) ? 1 : 0) - (Z.scen(s).grywalne.includes(a) ? 1 : 0) || (a < b ? -1 : 1));
  // inne państwa nie zaczynają z nami wojny (pakt); groźbą jest nacisk dawnego państwa
  const wejscie = s => (ile(s, 'nacisk') >= 100 ? `${stare(s)} wysyła wojsko i wraca do miasta.` : null);
  const stolica = (s, n) => (Z.patron(s, n) ? 'Państwo straciło niezależność.' : null);
  const NAC = {
    rozmowy: { ikona: '🕯️', nazwa: 'Rozmowy za kulisami', opis: 'nacisk −9', koszt: 5, blad: co('roz', 2), zrob(s, n, m) { byl(m, s, 'roz'); zm(s, 'nacisk', -9); Z.zmienRelacje(s, n, STARE(s), 4); return 'Trzy godziny rozmowy w hotelu przy lotnisku.'; } },
    wiec: { ikona: '📣', nazwa: 'Wiec na rynku', opis: 'poparcie +4%, nacisk +4', koszt: 2, blad: co('wiec', 2), zrob(s, n, m) { byl(m, s, 'wiec'); W.dodajUlamek(s.narody[n], 'stabilnosc', 0.8); nacisk(s, m, 4); return 'Rynek pełen ludzi i jedna orkiestra dęta.'; } }
  };
  const delegacja = { ikona: '✈️', nazwa: 'Delegacja po uznanie', opis: (s, n, m) => { const x = chetni(s, n)[0]; return x ? `${naz(s, x)}: szansa ${Math.round(szansaUz(s, n, x) * 100)}%` : 'wszyscy już odpowiedzieli'; }, koszt: 4, blad: (s, n, m) => ((m.d['r_del'] === s.runda && (m.d.del || 0) >= 2) ? 'Najwyżej 2 delegacje na turę.' : !chetni(s, n).length ? 'Nie ma kogo prosić.' : null),
    zrob(s, n, m) { const x = chetni(s, n)[0], p = szansaUz(s, n, x); m.d.del = m.d['r_del'] === s.runda ? m.d.del + 1 : 1; byl(m, s, 'del'); return los(s, p, () => { nacisk(s, m, 2); return `Uznanie: ${uznaj(s, x)}.`; }, () => { Z.zmienRelacje(s, n, x, 6); return `${naz(s, x)}: jeszcze nie teraz. Relacje +6.`; }); } };
  function szansaUz(s, n, x) { return ogr(0.3 + Z.relacja(s, n, x) / 130 + uzn(s).length * 0.008 - (P(s.misja).sila - 1) * 0.4, 0.08, 0.95); }
  const drugieMiasto = s => { const k = STARE(s), w = global.WOLNE[s.kamp.miejsce].p, od = m => Math.hypot(m.p[0] - w[0], (m.p[1] - w[1]) * Math.cos(w[0] * Math.PI / 180)); return s.miasta.filter(m => m.kto === k && !m.stol).sort((a, b) => od(a) - od(b))[0]; };

  kampania('niczego', {
    nazwa: 'Państwo z niczego', ikona: '🏴', wybor: 'Miasto', kraje: Object.keys(global.WOLNE || {}), panstwo: 'WOL', scen: k => 'wolne-' + k, scenariusz: 'wolne-GDA', nazwaMiejsca: k => global.WOLNE[k].n,
    opis: 'Jedno miasto ogłasza niepodległość. Ma port, siedem firm i sąsiada, który uważa to za żart. Na razie.',
    mierniki: { nacisk: { nazwa: 'nacisk', duza: 'Nacisk dawnego państwa', zly: true }, serca: { nazwa: 'przychylność', duza: 'Przychylność miasta' } },
    epilog: s => `${naz(s, s.misja.n)} ma ${uzn(s).length} ambasad i własne miejsce przy stole. ${d(s).baza ? 'Obce okręty nadal stoją w porcie.' : 'W porcie stoją tylko własne okręty.'}`
  }, [
    { nazwa: 'Pierwsze sto dni', limit: 8, cel: 'Po ostatniej turze: poparcie co najmniej 60%, cztery nowe budynki, nacisk poniżej 100.', trudne: 'Dawne państwo zamyka granicę i liczy, że sam poprosisz o powrót.', medale: ['cel osiągnięty', 'nacisk poniżej 65', 'nacisk poniżej 40'],
      start(s, n, m) { d(s).nacisk = 30; d(s).uz = []; d(s).pkb0 = pkb(s, n); for (const o of s.narody[n].obiekty) o.dawny = 1; spokoj(s, n); },
      wyd: plan([[2, 'granica'], [4, 'pieniadz'], [6, 'policjant'], [8, 'swieto']]),
      runda(s, n, m) { nacisk(s, m, 8); },
      porazka: (s, n) => wejscie(s) || stolica(s, n) || (pop(s, n) < 20 ? 'Mieszkańcy sami wywiesili dawną flagę.' : null),
      czesci: (s, n, m) => [wiecej('Poparcie', pop(s, n), 60, `${Math.round(pop(s, n))}% / 60%`), wiecej('Nowe budynki', s.narody[n].obiekty.filter(o => !o.dawny).length, 4), mierZly(s, 'nacisk')],
      medal: s => (ile(s, 'nacisk') < 40 ? 3 : ile(s, 'nacisk') < 65 ? 2 : 1), final: 'Minęło sto dni, a flaga nadal wisi. Zakłady bukmacherskie zmieniają kursy.', zaPozno: 'Po stu dniach miasto jest zmęczone, a obietnice zostały na papierze.', dzialania: NAC,
      sceny: {
        start: S('🏴', 'Dzień pierwszy', s => `Rada miasta głosowała o trzeciej w nocy. ${MIASTO(s)} jest od dziś państwem, chociaż pieczątki przyjdą dopiero w środę.`, O('Uspokoić sąsiada', { nacisk: -10 }, { pop: -0.4 }, 'List napisano grzecznie i wysłano dwa razy.'), O('Przejąć urząd celny', { nacisk: 8 }, { kasa: 1.2 }, 'Pierwsze cło zapłacił statek z bananami.'), O('Zwołać ochotników', { nacisk: 5 }, { zol: 0.4, pop: 0.4 }, 'Przyszło dwa razy więcej ludzi, niż było mundurów.')),
        granica: S('🚧', 'Zamknięta granica', s => `${stare(s)} zamyka drogi i kolej. Na rogatkach stoją ciężarówki z mlekiem.`, O('Dowozić morzem', {}, { kasa: -0.7 }, 'Port pracuje całą noc.'), O('Racje żywnościowe', {}, { pop: -1 }, 'Kartki drukuje ta sama drukarnia co bilety tramwajowe.'), O('Przemytnicy', { nacisk: 6 }, { kasa: -0.2 }, 'Mleko przyjeżdża w karetkach.')),
        pieniadz: S('💶', 'Własna waluta', 'Bankomaty wydają pieniądze państwa, z którego właśnie wyszliście.', O('Własny pieniądz', { nacisk: 6 }, { kasa: -0.5, pop: 0.8 }, 'Na banknocie jest dźwig portowy.'), O('Zostać przy starym', {}, { pop: -0.3 }, 'Nic się nie zmienia i to też jest decyzja.'), O('Waluta sąsiada zza morza', { nacisk: 3 }, { kasa: 0.6 }, 'Ceny mają teraz dwa miejsca po przecinku więcej.')),
        policjant: S('🚓', 'Komendant ma wątpliwości', 'Komendant policji przysięgał poprzedniemu państwu. Prosi o dzień do namysłu i o swoją dawną pensję.', O('Zapłacić mu', {}, { kasa: -0.4 }, 'Komendant przysięga drugi raz.'), O('Zwolnić', { nacisk: 5 }, { pop: 0.3 }, 'Odszedł z trzydziestoma ludźmi i jednym radiowozem.'), O('Dać mu czas', { nacisk: -4 }, { pop: -0.4 }, 'Namyśla się do dziś.')),
        swieto: S('🎆', 'Pierwsze święto', 'Minęły trzy miesiące. Miasto pyta, czy będzie parada.', O('Skromny koncert', {}, { pop: 0.5 }, 'Padało, ale nikt nie poszedł do domu.'), O('Parada wojskowa', { nacisk: 8 }, { kasa: -0.4, pop: 1 }, 'Parada trwała cztery minuty.'), O('Normalny dzień pracy', { nacisk: -4 }, { kasa: 0.4 }, 'Sklepy były otwarte.'))
      } },
    { nazwa: 'Uznanie', limit: 10, odRazu: true, cel: poz => `Uznanie co najmniej ${UZN[poz] || 12} państw. Nacisk nie może dojść do 100.`, trudne: 'Każde uznanie drażni dawne państwo.', medale: ['cel w terminie', 'do 90% czasu', 'do 80% czasu'],
      start(s) { d(s).nacisk = ogr(ile(s, 'nacisk') - 10, 25, 45); },
      wyd: plan([[2, 'druzyna'], [4, 'baza'], [6, 'znaczek'], [8, 'obserwator']]),
      runda(s, n, m) { nacisk(s, m, 7); const x = chetni(s, n)[0]; if (x && Z.relacja(s, n, x) >= 45) uznaj(s, x); },
      porazka: (s, n) => wejscie(s) || stolica(s, n), czesci: (s, n, m) => [wiecej('Uznania', uzn(s).length, UZN[m.poz] || 12), mierZly(s, 'nacisk')],
      final: 'Przed ratuszem stoi już rząd flag. Dozorca narzeka, że masztów jest za mało.', zaPozno: 'Świat ogląda, współczuje i nie odpisuje na listy.', dzialania: Object.assign({ delegacja, prasa: { ikona: '📰', nazwa: 'Konferencja prasowa', opis: 'relacje ze wszystkimi mocarstwami +5, nacisk +3', koszt: 4, blad: co('pra', 2), zrob(s, n, m) { byl(m, s, 'pra'); wszyscy(s, n, 5); nacisk(s, m, 3); return 'Dziennikarze pytają głównie o banknoty.'; } } }, NAC),
      sceny: {
        start: S('🌐', 'List do świata', s => `Państwo, którego nikt nie uznał, to na razie ${MIASTO(s)} z flagą. Kto dostanie list jako pierwszy?`, O('Mali i dalecy', {}, null, '', (s, n) => { const l = chetni(s, n).filter(x => !Z.scen(s).grywalne.includes(x)).slice(0, 2); return l.map(x => uznaj(s, x)).filter(Boolean).join(' i ') + ': uznanie.'; }, '2 uznania od razu'), O('Mocarstwa', { nacisk: 5 }, null, 'Ambasadorowie czytają list dwa razy.', (s, n) => { wszyscy(s, n, 9); }, 'relacje z mocarstwami +9'), O('Dawne państwo', { nacisk: -15 }, null, 'Odpowiedź ma jedno zdanie i jest niegrzeczna.')),
        druzyna: S('⚽', 'Reprezentacja', 'Kadra piłkarska ma czternastu ludzi, w tym dwóch listonoszy. Zaproszono ją na turniej.', O('Pojechać', {}, { kasa: -0.3, pop: 0.8 }, '', (s, n) => los(s, 0.5, () => { wszyscy(s, n, 7); return 'Remis z faworytem. Świat zna już hymn. Relacje +7.'; }, () => { wszyscy(s, n, 3); return 'Porażka 0:7, ale hymn zagrano poprawnie. Relacje +3.'; })), O('Zostać w domu', {}, { kasa: 0.2 }, 'Listonosze wracają do pracy.')),
        baza: S('⚓', 'Propozycja od mocarstwa', 'Mocarstwo oferuje uznanie i ochronę. W zamian chce nabrzeża numer cztery, na dziewięćdziesiąt lat.', O('Zgoda', { nacisk: -22 }, { kasa: 1, pop: -0.8 }, '', (s, n) => { d(s).baza = 1; const x = chetni(s, n).find(y => Z.scen(s).grywalne.includes(y)); return `${uznaj(s, x)}: uznanie. Na nabrzeżu stoi budka z cudzą flagą.`; }, 'uznanie, obca baza w porcie'), O('Tylko na rok', { nacisk: -8 }, { pop: -0.3 }, '', (s, n) => los(s, 0.5, () => `${uznaj(s, chetni(s, n).find(y => Z.scen(s).grywalne.includes(y)))}: uznanie mimo wszystko.`, () => 'Mocarstwo odpowie po wyborach.'), '50%: uznanie'), O('Odmowa', { nacisk: 4 }, { pop: 1 }, 'Nabrzeże numer cztery nadal należy do rybaków.')),
        znaczek: S('📮', 'Pierwszy znaczek', 'Poczta wydrukowała znaczek z błędem. Kolekcjonerzy z całego świata chcą go kupić.', O('Sprzedać cały nakład', {}, { kasa: 0.9 }, 'Najdroższa literówka w historii poczty.'), O('Wysłać do głów państw', {}, null, 'Listy z błędem dochodzą szybciej niż bez.', (s, n) => { wszyscy(s, n, 6); }, 'relacje z mocarstwami +6')),
        obserwator: S('🪑', 'Krzesło przy ścianie', 'Organizacja światowa proponuje miejsce obserwatora. Bez głosu, ale z mikrofonem.', O('Przyjąć', { nacisk: 5 }, null, '', (s, n) => { const l = chetni(s, n).slice(0, 2).map(x => uznaj(s, x)); return `${l.filter(Boolean).join(' i ')}: uznanie.`; }, '2 uznania'), O('Żądać pełnego miejsca', { nacisk: 9 }, { pop: 1 }, 'Sekretariat odpowie na piśmie.', (s, n) => { wszyscy(s, n, 4); }, 'relacje +4'))
      } },
    { nazwa: 'Ziemia pod nogami', limit: 12, odRazu: true, cel: poz => `PKB ${Z.liczba(WZR[poz] || 2.2, 1)} raza większe niż na początku rozdziału i 5 umów handlowych.`, trudne: 'Jedno miasto, mało surowców i brak własnych pól.', medale: ['cel w terminie', 'do 90% czasu', 'do 80% czasu'],
      start(s, n, m) { d(s).nacisk = ogr(ile(s, 'nacisk') - 15, 20, 45); m.d.p0 = pkb(s, n); },
      wyd: plan([[3, 'kabel'], [5, 'firma'], [8, 'dzwigi'], [10, 'stadion']]),
      runda(s, n, m) { nacisk(s, m, 6); }, porazka: (s, n) => wejscie(s) || stolica(s, n),
      czesci: (s, n, m) => { const c = m.d.p0 * (WZR[m.poz] || 2.2); return [wiecej('PKB', pkb(s, n), c, `${Z.kasa(zaokr(pkb(s, n)))} / ${Z.kasa(zaokr(c))}`), wiecej('Umowy handlowe', Z.umowyNarodu(s, n).length, 5), mierZly(s, 'nacisk')]; },
      final: 'Port nie nadąża z rozładunkiem. To pierwszy kłopot, z którego wszyscy się cieszą.', zaPozno: 'Miasto żyje, ale na kredyt. Młodzi pakują walizki.',
      dzialania: Object.assign({ strefa: { ikona: '🏗️', nazwa: 'Strefa portowa', opis: 'PKB +5% do końca kampanii; najwyżej 4 razy', koszt: 9, blad: co('str', 2, (s, n) => ((d(s).strefy || 0) >= 4 ? 'Całe nabrzeże jest już zajęte.' : null)), zrob(s, n, m) { byl(m, s, 'str'); d(s).strefy = (d(s).strefy || 0) + 1; Z.modMisji(s, 'Strefa portowa', { pkb: 0.05 }); return `Strefy: ${d(s).strefy} z 4.`; } },
        kupcy: { ikona: '🧳', nazwa: 'Misja kupiecka', opis: 'relacje ze wszystkimi mocarstwami +6', koszt: 5, blad: co('kup', 2), zrob(s, n, m) { byl(m, s, 'kup'); wszyscy(s, n, 6); return 'Dwanaście walizek próbek, wróciły puste.'; } } }, NAC),
      sceny: {
        start: S('🏗️', 'Z czego żyć', 'Sto dni i osiem ambasad nie płacą rachunków. Rada pyta, na czym ma stać to państwo.', O('Port', {}, null, 'Kupujemy trzeci dźwig.', s => { Z.modMisji(s, 'Miasto portowe', { pkb: 0.06 }); }, 'PKB +6%'), O('Niskie podatki', {}, { pop: 0.4 }, 'Prawnicy przylatują pierwsi.', s => { Z.modMisji(s, 'Niskie podatki', { pkb: 0.1, podatki: -0.04 }); }, 'PKB +10%, wpływy z podatków −4%'), O('Uczelnia', {}, { nauka: 0.6, bad: 15 }, 'Politechnika zajmuje dawne koszary.')),
        kabel: S('🔌', 'Prąd zza granicy', s => `Prąd płynie z sieci, którą kontroluje ${stare(s)}. Rachunek właśnie wzrósł trzykrotnie.`, O('Płacić', {}, { kasa: -1 }, 'Rachunek opłacony, rozmowa odłożona.'), O('Kabel pod morzem', {}, { kasa: -1.6 }, 'Kabel ma sto kilometrów i jest nasz.', s => { zm(s, 'nacisk', -10); Z.modMisji(s, 'Własny kabel', { pkb: 0.05 }); }, 'nacisk −10, PKB +5%'), O('Wyłączać na zmianę', {}, { pop: -1.2 }, 'Wtorki są ciemne na wschodzie, środy na zachodzie.')),
        firma: S('🏢', 'Firma, która lubi małe państwa', 'Wielka firma chce przenieść tu siedzibę. Prosi o zerowy podatek i własny pas na lotnisku.', O('Zgoda na wszystko', {}, { kasa: 1.6, pop: -0.7 }, 'Wieża stoi po czterech miesiącach.', s => { Z.modMisji(s, 'Wielka firma', { pkb: 0.09 }); d(s).firma = 1; }, 'PKB +9%'), O('Podatek jak dla wszystkich', {}, { kasa: 0.5, pop: 0.4 }, 'Firma otwiera biuro na jednym piętrze.', s => { Z.modMisji(s, 'Biuro wielkiej firmy', { pkb: 0.04 }); }, 'PKB +4%'), O('Odmowa', {}, { pop: 0.8 }, 'Pas na lotnisku zostaje dla szybowców.')),
        dzwigi: S('🪧', 'Strajk dźwigowych', 'Dźwigowi zatrzymali port. Chcą udziału w tym, co przeładowują.', O('Dać im udział', {}, { pop: 1, kasa: -0.5 }, 'Port pracuje szybciej niż przed strajkiem.'), O('Złamać strajk', { nacisk: 5 }, { pop: -1.4, kasa: 0.3 }, 'Dźwigi obsługują kadeci.'), O('Czekać', {}, { kasa: -1 }, 'Po sześciu dniach obie strony mają dość.')),
        stadion: S('🏟️', 'Stadion albo szpital', 'W budżecie są pieniądze na jedną dużą budowę.', O('Szpital', {}, { kasa: -0.8, pop: 1.2 }, 'Otwarcie bez przemówień.'), O('Stadion', {}, { kasa: -0.8, pop: 0.6 }, 'Pierwszy mecz ogląda cały świat.', (s, n) => { wszyscy(s, n, 5); }, 'relacje +5'), O('Nic', {}, { kasa: 0.3 }, 'Dziura w ziemi zostaje dziurą w ziemi.'))
      } },
    { nazwa: 'Pod bronią', limit: 10, cel: poz => `Dotrwaj do końca. Nacisk poniżej 100 i jedno z dwóch: sojusz z mocarstwem albo armia warta ${Math.round((ARM[poz] || 0.6) * 100)}% armii dawnego państwa.`, trudne: 'Wojska ćwiczą przy samej granicy, a nacisk rośnie z każdą turą.', medale: ['cel osiągnięty', 'nacisk poniżej 75', 'nacisk poniżej 50'],
      start(s, n, m) { d(s).nacisk = ogr(ile(s, 'nacisk'), 35, 45); m.d.gw = d(s).baza ? 1 : 0; },
      wyd: plan([[2, 'cwiczenia'], [4, 'drony'], [6, 'mundury'], [8, 'ultimatum']]),
      runda(s, n, m) { nacisk(s, m, 13 - Math.min(4, sila(s, n) * 5) - (sojusz(s, n) ? 3 : 0)); if (ile(s, 'nacisk') >= 75) rap(s, `⚠ ${stare(s)}: kolumny przy granicy (nacisk ${Math.round(ile(s, 'nacisk'))}).`); },
      porazka: (s, n) => wejscie(s) || stolica(s, n),
      czesci: (s, n, m) => { const c = ARM[m.poz] || 0.6, a = sila(s, n), so = sojusz(s, n); return [{ opis: 'Sojusz albo armia', jest: so ? 1 : a / c, cel: 1, ok: so || a >= c, t: so ? 'sojusz' : `armia ${Math.round(a * 100)}% / ${Math.round(c * 100)}%` }, mierZly(s, 'nacisk')]; },
      medal: s => (ile(s, 'nacisk') < 50 ? 3 : ile(s, 'nacisk') < 75 ? 2 : 1), final: 'Kolumny zawracają. Oficjalnie były to ćwiczenia.', zaPozno: 'Miasto nie miało ani armii, ani przyjaciół.',
      dzialania: Object.assign({ obrona: { ikona: '🪖', nazwa: 'Obrona cywilna', opis: '+12 tys. żołnierzy, poparcie −1%', koszt: 6, blad: co('obr', 1), zrob(s, n, m) { byl(m, s, 'obr'); zolnierze(s, n, 12); W.dodajUlamek(s.narody[n], 'stabilnosc', -0.2); return 'Listonosze wracają do wojska.'; } },
        gwarancja: { ikona: '🖋️', nazwa: 'Traktat o gwarancjach', opis: (s, n) => { const x = gwarant(s, n); return x ? `${naz(s, x)}: potrzebne relacje 60, są ${Math.round(Z.relacja(s, n, x))}` : 'brak chętnych'; }, koszt: 12, blad: (s, n, m) => { const x = gwarant(s, n); return m.d.gwar ? 'Traktat już jest.' : !x || Z.relacja(s, n, x) < 60 ? 'Potrzebne relacje 60 z którymś mocarstwem.' : null; }, zrob(s, n, m) { const x = gwarant(s, n); m.d.gwar = x; d(s).gwar = x; zm(s, 'nacisk', -15); return `${naz(s, x)} gwarantuje granice.`; } },
        wizyta: { ikona: '🛳️', nazwa: 'Wizyta u mocarstwa', opis: 'relacje z najbliższym mocarstwem +14', koszt: 5, blad: co('wiz', 1), zrob(s, n, m) { byl(m, s, 'wiz'); const x = gwarant(s, n); Z.zmienRelacje(s, n, x, 14); return `${naz(s, x)}: relacje ${Math.round(Z.relacja(s, n, x))}.`; } } }, NAC),
      sceny: {
        start: S('🪖', 'Światła w lesie', s => `Zwiadowcy widzą w lesie za granicą rzędy świateł. ${stare(s)} mówi, że to grzybiarze.`, O('Mobilizacja', { nacisk: 8 }, { zol: 0.8, pop: -0.3 }, 'Grzybiarze liczą teraz naszych.'), O('Zaprosić obserwatorów', { nacisk: -9 }, { kasa: -0.3 }, 'Obserwatorzy mają lornetki i kanapki.'), O('Umocnić miasto', { nacisk: 3 }, { kasa: -0.8 }, 'Rowy kopią nawet radni.', s => { Z.modMisji(s, 'Umocnienia miasta', { sila: 0.15 }); }, 'siła wojska +15%')),
        cwiczenia: S('🎯', 'Wielkie ćwiczenia', 'Rakiety spadają do morza, dwa kilometry od plaży.', O('Protest', { nacisk: 4 }, { rel: { swiat: 3 } }, 'Nota ma siedem stron.'), O('Własne ćwiczenia', { nacisk: 9 }, { dosw: 10, pop: 0.5 }, 'Nasza jedyna haubica strzelała dwa razy.'), O('Otworzyć plażę', { nacisk: -4 }, { pop: 0.4 }, 'Plażowicze biją brawo przy każdym wybuchu.')),
        drony: S('🛸', 'Drony nad ratuszem', 'Co noc nad ratuszem wisi sześć dronów. Jeden zgubił kartę pamięci.', O('Zestrzelić', { nacisk: 8 }, { pop: 0.8 }, 'Spadły na dach opery.'), O('Pokazać kartę światu', { nacisk: -8 }, null, '', (s, n) => { wszyscy(s, n, 5); return 'Na karcie są plany miasta i zdjęcia czyjegoś kota.'; }, 'relacje +5'), O('Kupić własne', {}, { kasa: -0.7 }, 'Teraz nad ratuszem wisi ich dwanaście.', s => { Z.modMisji(s, 'Drony obrony', { sila: 0.08 }); }, 'siła wojska +8%')),
        mundury: S('🥷', 'Ludzie bez oznaczeń', 'Na dworcu wysiadło czterdziestu mężczyzn w takich samych butach. Mówią, że przyjechali na ryby.', O('Aresztować', { nacisk: 10 }, { pop: 0.8 }, 'W walizkach nie było ani jednej wędki.'), O('Odesłać pociągiem', { nacisk: 2 }, { kasa: -0.2 }, 'Bilety kupiliśmy sami, w jedną stronę.'), O('Zabrać ich na ryby', { nacisk: -6 }, { pop: -0.3 }, 'Złowili tylko katar.')),
        ultimatum: S('📜', 'Ultimatum', s => `${stare(s)} daje dwa dni na zdjęcie flagi.`, O('Odmowa', { nacisk: 12 }, { pop: 1.4 }, 'Flaga jest teraz większa.'), O('Prosić o rozmowy', { nacisk: -7 }, { pop: -0.8 }, 'Rozmowy przedłużono o tydzień, potem o drugi.'), O('Zadzwonić do przyjaciół', {}, { kasa: -0.3 }, '', (s, n) => (uzn(s).length >= 12 || sojusz(s, n) ? (zm(s, 'nacisk', -16), 'Do portu wpływają trzy obce okręty z kurtuazyjną wizytą.') : (nacisk(s, m0(s), 5), 'Przyjaciele wyrażają zaniepokojenie.')), 'działa, gdy masz 12 uznań albo sojusz'))
      } },
    { nazwa: 'Drugi sztandar', limit: 10, odRazu: true, cel: 'Doprowadź przychylność sąsiedniego miasta do 100. Nacisk nie może dojść do 100.', trudne: 'Dawne państwo też walczy o to miasto i ma więcej pieniędzy.', medale: ['cel w terminie', 'do 90% czasu', 'do 80% czasu'],
      start(s, n, m) { d(s).nacisk = ogr(ile(s, 'nacisk') - 25, 25, 40); d(s).serca = 22; const x = drugieMiasto(s); m.d.miasto = x ? x.id : ''; m.d.nm = x ? x.n : 'sąsiednie miasto'; },
      wyd: plan([[3, 'radio'], [5, 'burmistrz'], [7, 'powodz'], [9, 'glosowanie']]),
      runda(s, n, m) { nacisk(s, m, 7.5); zm(s, 'serca', Math.max(0, pop(s, n) - 60) / 12 - 3.5 * P(m).sila); },
      porazka: (s, n) => wejscie(s) || stolica(s, n), czesci: (s, n, m) => [Object.assign(mierDobry(s, 'serca', 100), { opis: `Przychylność: ${m.d.nm}` }), mierZly(s, 'nacisk')], medal: s => Z.medalZaTempo(s),
      poKoncu(s, n, m) { const x = s.miasta.find(y => y.id === m.d.miasto); if (m.wynik.wygrana && x) { x.kto = n; x.r = n; x.t = Z.scen(s).narody[n].stolica; delete x.za; delete x.okr; wpis(s, `🏴 ${x.n}: miasto przyłącza się do ${naz(s, n)}.`, 'wazne', [n]); W.synchronizuj(s, n); W.synchronizuj(s, STARE(s)); } },
      final: (s, n, m) => `${m.d.nm} głosuje za przyłączeniem. Na mapach trzeba dorysować drugą kropkę.`, zaPozno: (s, n, m) => `${m.d.nm} zostaje tam, gdzie było.`,
      dzialania: Object.assign({
        pomoc: { ikona: '🚚', nazwa: 'Konwój z pomocą', opis: 'przychylność +8', koszt: 9, blad: co('kon', 1), zrob(s, n, m) { byl(m, s, 'kon'); zm(s, 'serca', 8); return 'Leki, koce i czterysta podręczników.'; } },
        stypendia: { ikona: '🎓', nazwa: 'Stypendia', opis: 'przychylność +4, potem +1 co turę', koszt: 8, blad: co('sty', 2, (s, n, m) => ((m.d.sty || 0) >= 3 ? 'Wszystkie miejsca są zajęte.' : null)), zrob(s, n, m) { byl(m, s, 'sty'); m.d.sty = (m.d.sty || 0) + 1; zm(s, 'serca', 4); return 'Dwustu studentów dostaje akademik z widokiem na port.'; } },
        agenci: { ikona: '🎭', nazwa: 'Ciche spotkania', opis: '65%: przychylność +12; 35%: nacisk +12', koszt: 5, blad: co('age', 2), zrob(s, n, m) { byl(m, s, 'age'); return los(s, 0.65, () => { zm(s, 'serca', 12); return 'Radni przyszli wszyscy, nawet ci z kaszlem.'; }, () => { nacisk(s, m, 12); return 'Jeden z radnych pisał raporty.'; }); } } }, NAC),
      sceny: {
        start: S('🏙️', 'List z sąsiedztwa', (s, n, m) => `${m.d.nm} pisze: „U was śmieciarki jeżdżą punktualnie. Czy można się przyłączyć?”. Podpisało się dwanaście tysięcy osób.`, O('Odpisać otwarcie', { nacisk: 10, serca: 12 }, { pop: 0.5 }, 'List wisi na drzwiach każdego sklepu.'), O('Odpisać dyskretnie', { nacisk: 2, serca: 5 }, null, 'Odpowiedź idzie w kopercie po rachunku.'), O('Wysłać śmieciarki', { nacisk: 5, serca: 9 }, { kasa: -0.4 }, 'Kierowcy dostali kwiaty.')),
        radio: S('📻', 'Radio na strychu', 'Studenci nadają ze strychu audycję o tym, jak działa wasze miasto. Potrzebują lepszej anteny.', O('Dać antenę', { serca: 10, nacisk: 5 }, { kasa: -0.3 }, 'Słychać ich teraz nawet w stolicy.'), O('Dać własny program', { serca: 5 }, { kasa: -0.2 }, 'Prognoza pogody jest przynajmniej prawdziwa.'), O('Nie mieszać się', { nacisk: -5 }, null, 'Strych milknie w czwartek.')),
        burmistrz: S('🧑‍💼', 'Burmistrz się waha', 'Burmistrz popiera przyłączenie. Pod warunkiem, że zostanie burmistrzem.', O('Obiecać', { serca: 14 }, { pop: -0.5 }, 'Obietnica jest na piśmie, w dwóch egzemplarzach.'), O('Zaproponować wybory', { serca: 6 }, { pop: 0.4 }, 'Burmistrz zaczyna nagle odwiedzać szkoły.'), O('Znaleźć innego', { serca: 2, nacisk: 4 }, null, 'Kandydatka prowadzi piekarnię i nie boi się kamer.')),
        powodz: S('🌊', 'Powódź', (s, n, m) => `Rzeka zalała dzielnicę, w której mieszka połowa mieszkańców (${m.d.nm}). Stolica wysłała śmigłowiec z ministrem.`, O('Wszystkie łodzie', { serca: 20 }, { kasa: -1 }, 'Rybacy wyciągnęli dziewięćset osób.'), O('Worki z piaskiem', { serca: 9 }, { kasa: -0.4 }, 'Czterdzieści tysięcy worków do rana.'), O('Kondolencje', { serca: -6 }, null, 'Ładny papier, puste łodzie.')),
        glosowanie: S('🗳️', 'Liczenie głosów', 'Miasto głosuje. Komisja zamknęła się w sali gimnastycznej i nie odbiera telefonów.', O('Czekać spokojnie', { serca: 8 }, { pop: 0.3 }, 'Wynik ogłoszono o czwartej rano.'), O('Obserwatorzy z zagranicy', { serca: 13, nacisk: -4 }, { kasa: -0.4 }, 'Nikt nie zgłosił zastrzeżeń, nawet przegrani.'), O('Pomóc komisji liczyć', { serca: 24, nacisk: 14 }, { pop: -0.6 }, 'Frekwencja wyniosła sto cztery procent.'))
      } },
    { nazwa: 'Miejsce przy stole', limit: 12, odRazu: true, cel: poz => `Co najmniej ${UZN6[poz] || 32} uznań, poparcie 65% i nacisk poniżej 40.`, trudne: 'Dawne państwo ma w organizacji światowej wielu dłużników.', medale: ['cel w terminie', 'do 90% czasu', 'do 80% czasu'],
      start(s) { d(s).nacisk = ogr(ile(s, 'nacisk'), 50, 60); },
      wyd: plan([[2, 'dlugi'], [5, 'mapa'], [8, 'list'], [10, 'hymn']]),
      runda(s, n, m) { nacisk(s, m, 4); const x = chetni(s, n)[0]; if (x && Z.relacja(s, n, x) >= 40) uznaj(s, x); },
      porazka: (s, n) => wejscie(s) || stolica(s, n), czesci: (s, n, m) => [wiecej('Uznania', uzn(s).length, UZN6[m.poz] || 28), wiecej('Poparcie', pop(s, n), 65, `${Math.round(pop(s, n))}% / 65%`), Object.assign(mierZly(s, 'nacisk', 40), { zle: ile(s, 'nacisk') >= 75 })],
      final: 'Krzesło ma tabliczkę z nazwą państwa. Śrubka jest krzywa i nikt nie pozwala jej poprawić.', zaPozno: 'Głosowanie odłożono na następną sesję. I na następną.',
      dzialania: Object.assign({ delegacja, bankiet: { ikona: '🥂', nazwa: 'Bankiet dla ambasadorów', opis: 'relacje ze wszystkimi mocarstwami +8', koszt: 8, blad: co('ban', 2), zrob(s, n, m) { byl(m, s, 'ban'); wszyscy(s, n, 8); return 'Śledź podano na siedem sposobów.'; } },
        traktat: { ikona: '🕊️', nazwa: 'Traktat z dawnym państwem', opis: 'nacisk −30, relacje z dawnym państwem +20; raz', koszt: 14, blad: (s, n, m) => (m.d.tra ? 'Traktat już podpisany.' : null), zrob(s, n, m) { m.d.tra = 1; zm(s, 'nacisk', -30); Z.zmienRelacje(s, n, STARE(s), 20); return 'Granica ma od dziś przejście dla pieszych.'; } } }, NAC),
      sceny: {
        start: S('🏛️', 'Wniosek o członkostwo', 'Wniosek ma cztery strony. Dołączono mapę, hymn i zdjęcie ratusza. Teraz trzeba zebrać głosy.', O('Kampania grzeczności', {}, { kasa: -0.4 }, '', (s, n) => { wszyscy(s, n, 8); return 'Każdy ambasador dostał bursztyn.'; }, 'relacje +8'), O('Kampania zasad', { nacisk: 6 }, { pop: 0.8 }, 'Przemówienie obejrzało czterysta milionów ludzi.', (s, n) => { uznaj(s, chetni(s, n)[0]); uznaj(s, chetni(s, n)[0]); }, '2 uznania'), O('Kampania interesów', {}, { kasa: 0.6, pop: -0.5 }, 'W porcie robi się ciasno od obcych bander.', (s, n) => { uznaj(s, chetni(s, n)[0]); }, '1 uznanie')),
        dlugi: S('📒', 'Lista dłużników', s => `${stare(s)} przypomina po cichu, kto komu ile jest winien. Kilka państw nagle przestaje odbierać telefon.`, O('Spłacić jednego dłużnika', {}, { kasa: -1.1 }, '', (s, n) => `${uznaj(s, chetni(s, n)[0])}: uznanie.`, '1 uznanie'), O('Ujawnić listę', { nacisk: 9 }, null, '', (s, n) => { wszyscy(s, n, 6); return 'Lista trafia na pierwsze strony gazet.'; }, 'relacje +6'), O('Przemilczeć', { nacisk: -6 }, null, 'Milczenie też zostało zauważone.')),
        mapa: S('🗺️', 'Atlas szkolny', 'Wydawca atlasów pyta, jakim kolorem ma was narysować.', O('Czerwonym', { nacisk: 4 }, { pop: 0.7 }, 'Widać z ostatniej ławki.'), O('Niebieskim', {}, null, '', (s, n) => { wszyscy(s, n, 4); return 'Zlewa się z morzem, ale elegancko.'; }, 'relacje +4'), O('Kolorem dawnego państwa', { nacisk: -14 }, { pop: -1 }, 'Z linią przerywaną.')),
        list: S('✉️', 'List od dawnego prezydenta', s => `Były prezydent (${stare(s)}) pisze prywatnie: „Zróbcie to dobrze. My nie potrafiliśmy”.`, O('Odpisać', { nacisk: -10 }, null, 'Korespondencja trwa do dziś.'), O('Opublikować', { nacisk: 8 }, { pop: 1 }, 'Były prezydent nie pisze już do nikogo.'), O('Schować do szuflady', { nacisk: -3 }, { pop: 0.2 }, 'Szuflada ma klucz.')),
        hymn: S('🎺', 'Próba orkiestry', 'Orkiestra przy sali obrad pyta o nuty hymnu. Trzeba je dostarczyć do piątku.', O('Wysłać nuty', {}, null, '', (s, n) => { const x = uznaj(s, chetni(s, n)[0]); return `${x}: uznanie. Dyrygent prosi o wolniejsze tempo.`; }, '1 uznanie'), O('Zamówić nowy hymn', {}, { kasa: -0.5, pop: 0.8 }, 'Refren zna całe miasto po dwóch dniach.'))
      } }
  ]);
  const UZN = { latwy: 9, sredni: 12, trudny: 14, legenda: 15 }, UZN6 = { latwy: 24, sredni: 32, trudny: 37, legenda: 41 }, WZR = { latwy: 1.8, sredni: 2.2, trudny: 2.6, legenda: 2.8 }, ARM = { latwy: 0.4, sredni: 0.6, trudny: 0.75, legenda: 0.85 };
  const sila = (s, n) => Z.silaWojska(s, n) / Math.max(0.1, Z.silaWojska(s, STARE(s))), m0 = s => s.misja;
  const sojusz = (s, n) => !!(s.misja.d.gwar || d(s).gwar || Z.sojusznicy(s, n).some(x => Z.scen(s).grywalne.includes(x)));
  const gwarant = (s, n) => mocni(s, n).filter(x => x !== STARE(s)).sort((a, b) => Z.relacja(s, n, b) - Z.relacja(s, n, a) || (a < b ? -1 : 1))[0];
  // stypendia: przychylność rośnie dalej co turę
  { const f = MI['niczego-5'].runda; MI['niczego-5'].runda = (s, n, m) => { f(s, n, m); if (m.d.sty) zm(s, 'serca', m.d.sty); }; }
  Z.KOLEJNOSC_KAMPANII = ['niczego', 'ciemnosc', 'zegar', 'korona'];
  // scenariusze kampanii korzystają z danych swojego wzoru (żyzność, ustroje krajów)
  for (const S of Object.values(global.SCENARIUSZE || {})) if (S.wzor && S.dane === S.id) for (const x of ['ZYZNOSC', 'USTROJ_KRAJU']) if (Z[x] && !Z[x][S.id]) Object.defineProperty(Z[x], S.id, { value: Z[x][S.wzor] || {}, enumerable: false });
})(typeof window !== 'undefined' ? window : globalThis);
