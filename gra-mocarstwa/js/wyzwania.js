// ============================================================================
//  MOCARSTWA – tryb wyzwań: osiem zadań opartych na historii (24.12.2026). Zasady i pola opisuje js/misje.js.
//  Start jest nierówny, jak w historii (scenariusze/wyzwania.js, scenariusze/1936h.js). Jedna tura = kwartał.
//  Liczby rywali: m.d – dane misji; P(m).sila = siła rywala na poziomie trudności (0,8–1,3).
//  Nazwisk prawdziwych polityków nie używamy.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, MI = Z.MISJE, { ogr, zaokr, wpis } = W, { naz, zyje, notuj } = Z.misjaPomoc;
  const P = m => Z.ZASADY.misje.poziomy[m.poz] || Z.ZASADY.misje.poziomy.sredni;
  const dodaj = (id, D) => { MI[id] = Object.assign({ id, typ: 'wyzwanie' }, D); };
  const drugi = (n, a, b) => (n === a ? b : a), zm = (m, k, v) => { m.d[k] = zaokr(ogr((m.d[k] || 0) + v, 0, 100)); return m.d[k]; };
  const kraje = x => (x === 1 ? 'kraj' : x % 10 >= 2 && x % 10 <= 4 && !(x % 100 >= 12 && x % 100 <= 14) ? 'kraje' : 'krajów');
  const rap = (s, t) => { s.narody[s.misja.n].raport.push(t); notuj(s, t); };
  const wartosc = (N, f) => Object.entries(N.sprzet || {}).reduce((a, [t, q]) => a + (Z.SPRZET[t] && f(Z.SPRZET[t], t) ? q * Z.SPRZET[t].cena : 0), 0);
  // zostaje przy tym samym wyniku, gdy państwo jest już w wojnie albo nie istnieje
  const wojna = (s, a, b) => { if (zyje(s, a) && zyje(s, b) && !Z.wWojnie(s, a, b) && !Z.patron(s, a)) W.wypowiedzWojne(s, a, b); };
  const pokoj = (s, a, b) => { s.wojny = s.wojny.filter(w => !((w.a === a && w.b === b) || (w.a === b && w.b === a))); s.relacje[W.klucz(a, b)] = -20; };
  // zimna wojna: komputery nie zaczynają między sobą prawdziwej wojny (pakt do końca wyzwania); gracz może go złamać, ale to koniec wyzwania
  const bezWojny = (s, a, b, m) => { for (const x of b ? [b] : mocni(s, a)) (s.pakty = s.pakty || []).push({ a, b: x, do: s.runda + m.limit + 1 }); };
  // wyposażenie na start: największe miasto nad morzem i stolica od razu większe, budynki [typ, ile] na poziomie 2
  const wyposaz = (s, n, lista) => {
    const l = s.miasta.filter(x => x.kto === n), mo = l.filter(x => x.morze).sort((a, b) => b.lud - a.lud || (a.id < b.id ? -1 : 1))[0];
    for (const x of l) if (x.stol || x === mo) { x.poz = Math.max(x.poz, 5); x.lud = Math.max(x.lud, 900); }
    for (const [typ, ile] of lista) for (let i = 0; i < ile; i++) if (typ !== 'port' && typ !== 'stoczniaWoj' || mo) W.dodajObiekt(s, n, typ, 2, s.narody[n].stolica);
  };
  const mocni = (s, n) => Z.scen(s).grywalne.filter(x => x !== n && zyje(s, x));
  for (const b of ['1914', '1945', '1962']) Z.WYDARZENIA_EPOKI[b + 'h'] = Z.WYDARZENIA_EPOKI[b];

  // =============================================================================================================================
  //  1. Wyścig zbrojeń
  // =============================================================================================================================
  const rakW = s => N => (N.ars ? N.ars.rak : 0) * 25 + wartosc(N, (S, t) => t === 'himars' || t === 'patriot');
  const KAT = {
    glo: { nazwa: 'Głowice', ile: N => N.glowice || 0, cel: 9 },
    rak: { nazwa: 'Rakiety', ile: rakW(), cel: 95 },
    lot: { nazwa: 'Lotnictwo', ile: N => wartosc(N, S => S.kat === 'lotnictwo'), cel: 130 },
    flo: { nazwa: 'Flota', ile: N => wartosc(N, S => S.kat === 'flota'), cel: 95 }
  };
  Z.WYSCIG_ZBROJEN = KAT;
  const prowadzi = (s, n, m, o = 1) => Object.keys(KAT).filter(k => KAT[k].ile(s.narody[n]) > KAT[k].ile(s.narody[m.d.r]) * o + (o > 1 ? 1e-9 : 0));
  // rywal zbroi się według planu (rośnie coraz szybciej), a jeśli sam kupił więcej, liczy się jego sprzęt
  const zbrojRywala = (s, m) => {
    const N = s.narody[m.d.r], u = ogr(Z.turaMisji(s) / m.limit, 0, 1), sila = P(m).sila, mn = m.d.mn, plan = k => KAT[k].cel * sila * mn[k] * Math.pow(u, 1.6);
    if (!N.zyje) return; N.ars = N.ars || { chem: 0, bio: 0, rak: 0, prod: [], ob: {} };
    if (!(m.d.traktat >= s.runda)) { N.glowice = Math.max(N.glowice || 0, Math.min(11, Math.floor(plan('glo')))); N.ars.rak = Math.max(N.ars.rak, u > 0.75 ? 3 : u > 0.45 ? 2 : u > 0.2 ? 1 : 0); }
    for (const [k, typ] of [['rak', 'himars'], ['lot', 'f16'], ['flo', 'burke']]) { const brak = plan(k) - KAT[k].ile(N); if (brak > 0) W.dodajSprzet(N, typ, Math.ceil(brak / Z.SPRZET[typ].cena)); }
  };
  dodaj('wyscig', {
    nazwa: 'Wyścig zbrojeń', ikona: '🚀', scenariusz: '1962h', kraje: ['2', '365'], limit: 30,
    opis: 'Rok 1962. Dwa mocarstwa mierzą się arsenałami, ale żadne nie może pozwolić na wojnę.',
    cel: 'Po ostatniej turze prowadź w co najmniej 3 z 4: głowice, rakiety, lotnictwo, flota. Napięcie nie może dojść do 100.',
    trudne: 'Rywal zbroi się coraz szybciej, a każda twoja głowica podnosi napięcie.',
    medale: ['prowadzisz w 3 dziedzinach', 'prowadzisz w 4 dziedzinach', 'w 4 dziedzinach o co najmniej 25%'],
    start(s, n, m) { m.d = { r: drugi(n, '2', '365'), nap: 25, mn: { glo: 1, rak: 1, lot: 1, flo: 1 }, gl: 0 }; bezWojny(s, n, null, m);
      for (const x of [n, m.d.r]) { const N = s.narody[x]; N.glowice = 5; N.tw = Math.max(N.tw, 4); wyposaz(s, x, [['port', 1], ['stoczniaWoj', 1], ['zaklLotnicze', 1], ['zaklRakietowe', 1], ['atomowa', 1]]); for (const [q, i] of [['zelazo', 15], ['rzadkie', 4], ['uran', 6], ['kobalt', 2]]) W.dodajSurowiec(s, x, q, i); } m.d.gl = 5; },
    wyd: [[4, s => Z.pokazScene(s, 'kuba')], [8, s => Z.pokazScene(s, 'proby')], [13, s => Z.pokazScene(s, 'generalowie')], [17, s => Z.pokazScene(s, 'zguba')], [22, s => Z.pokazScene(s, 'wielo')], [26, s => Z.pokazScene(s, 'rozmowy')]],
    runda(s, n, m) {
      zbrojRywala(s, m); const nowe = Math.max(0, (s.narody[n].glowice || 0) - m.d.gl); m.d.gl = s.narody[n].glowice || 0;
      zm(m, 'nap', 1.6 * P(m).sila + 3 * nowe - (m.d.traktat >= s.runda ? 2 : 0)); if (m.d.nap >= 75) rap(s, `☢️ ⚠ Napięcie ${Math.round(m.d.nap)} ze 100.`);
    },
    porazka: (s, n, m) => (m.d.nap >= 100 ? 'Napięcie doszło do 100. Wybucha wojna, której nikt nie wygra.' : Z.wWojnie(s, n, m.d.r) ? 'Zimna wojna zmieniła się w prawdziwą.' : null),
    czesci: (s, n, m) => Object.values(KAT).map(K => { const a = K.ile(s.narody[n]), b = K.ile(s.narody[m.d.r]); return { opis: K.nazwa, jest: a, cel: b, ok: a > b, t: `${Z.liczba(a)} : ${Z.liczba(b)}` }; }).concat({ opis: 'Napięcie', jest: m.d.nap, cel: 100, ok: m.d.nap < 100, p: 1, pas: m.d.nap / 100, t: `${Math.round(m.d.nap)} / 100`, zle: m.d.nap >= 60 }),
    ok: (s, n, m) => prowadzi(s, n, m).length >= 3 && m.d.nap < 100,
    medal: (s, n, m) => (prowadzi(s, n, m, 1.25).length === 4 ? 3 : prowadzi(s, n, m).length === 4 ? 2 : 1),
    final: 'Twój arsenał jest większy, a żadna rakieta nie wystartowała.', zaPozno: 'Rywal prowadzi w wyścigu zbrojeń.',
    dzialania: {
      linia: { ikona: '☎️', nazwa: 'Gorąca linia', opis: 'napięcie −9, relacje z rywalem +8', koszt: 10, blad: (s, n, m) => (m.d.lin && s.runda - m.d.lin < 3 ? 'Raz na 3 tury.' : m.d.nap < 5 ? 'Napięcie jest już niskie.' : null), zrob(s, n, m) { m.d.lin = s.runda; zm(m, 'nap', -9); Z.zmienRelacje(s, n, m.d.r, 8); return `Napięcie spadło do ${Math.round(m.d.nap)}.`; } },
      plany: { ikona: '📁', nazwa: 'Wykradnij plany', opis: '+20 punktów badań i +0,15 technologii wojska; napięcie +4', koszt: 14, blad: (s, n, m) => (m.d.pla && s.runda - m.d.pla < 3 ? 'Raz na 3 tury.' : null), zrob(s, n, m) { const N = s.narody[n]; m.d.pla = s.runda; zm(m, 'nap', 4); if (N.bad) N.bad.p += 20; N.tw = Math.min(10, zaokr(N.tw + 0.15, 100)); return 'Plany rywala są u twoich inżynierów.'; } },
      sabotaz: { ikona: '🧨', nazwa: 'Sabotaż w fabrykach rywala', opis: 'najszybszy program rywala zwalnia o 12%; napięcie +9', koszt: 26, blad: (s, n, m) => (m.d.sab && s.runda - m.d.sab < 4 ? 'Raz na 4 tury.' : null), zrob(s, n, m) {
        const N = s.narody[m.d.r], k = Object.keys(KAT).filter(x => x !== 'glo').sort((a, b) => KAT[b].ile(N) / KAT[b].cel - KAT[a].ile(N) / KAT[a].cel)[0], kat = { rak: 'wojsko', lot: 'lotnictwo', flo: 'flota' }[k];
        m.d.sab = s.runda; m.d.mn[k] *= 0.88; for (const [t, q] of Object.entries(N.sprzet || {})) if (Z.SPRZET[t] && Z.SPRZET[t].kat === kat) W.dodajSprzet(N, t, -Math.ceil(q * 0.12)); zm(m, 'nap', 9); return `${KAT[k].nazwa} rywala: −12%.`; } },
      traktat: { ikona: '🖋️', nazwa: 'Traktat o zamrożeniu', opis: 'przez 6 tur nikt nie buduje głowic, napięcie −15 i spada co turę; raz w wyzwaniu', koszt: 20, blad: (s, n, m) => (m.d.traktat ? 'Traktat już był.' : Z.turaMisji(s) < 10 ? 'Od 10. tury.' : m.d.nap > 60 ? 'Napięcie jest za wysokie (najwyżej 60).' : null), zrob(s, n, m) { m.d.traktat = s.runda + 6; zm(m, 'nap', -15); Z.zmienRelacje(s, n, m.d.r, 15); return 'Podpisany. Głowice stoją w miejscu przez 6 tur.'; } }
    },
    sceny: {
      start: { ikona: '🚀', t: 'Styczeń 1962', tekst: 'Oba mocarstwa mają po pięć głowic i dość pieniędzy na następne. Sztab chce planu na siedem lat.', o: [
        { t: 'Najpierw badania', e: { nauka: 0.5, bad: 15 } }, { t: 'Najpierw fabryki', e: { kasa: 1.2 } }, { t: 'Najpierw wojsko', e: { zol: 0.6, dosw: 8 } }] },
      kuba: { ikona: '☢️', t: 'Rakiety na wyspie', tekst: 'Zdjęcia z samolotu zwiadowczego pokazują wyrzutnie na Kubie. Doradcy kłócą się od rana.', o: [
        { t: 'Blokada morska', o: 'napięcie +14', e: { pop: 0.6 }, zrob: (s, n, m) => { zm(m, 'nap', 14); return 'Okręty stoją na linii. Świat wstrzymał oddech.'; } },
        { t: 'Cicha umowa', o: 'napięcie −8', e: { pop: -0.4, kasa: -0.3 }, zrob: (s, n, m) => { zm(m, 'nap', -8); return 'Obie strony wycofują rakiety i udają, że nic się nie stało.'; } },
        { t: 'Ultimatum', o: 'napięcie +22, flota rywala −15%', e: { pop: 1 }, zrob: (s, n, m) => { zm(m, 'nap', 22); m.d.mn.flo *= 0.85; return 'Rywal zawraca okręty. Tym razem.'; } }] },
      proby: { ikona: '🌫️', t: 'Zakaz prób w powietrzu', tekst: 'Naukowcy znajdują w mleku ślady po próbach jądrowych. Rodzice piszą listy.', o: [
        { t: 'Podpisać zakaz', o: 'napięcie −12', e: { pop: 0.6, bad: -10 }, zrob: (s, n, m) => { zm(m, 'nap', -12); } },
        { t: 'Ostatnia seria prób', o: 'napięcie +10', e: { bad: 30, pop: -0.5 }, zrob: (s, n, m) => { zm(m, 'nap', 10); } },
        { t: 'Próby pod ziemią', o: 'napięcie +2', e: { bad: 12, kasa: -0.4 }, zrob: (s, n, m) => { zm(m, 'nap', 2); } }] },
      generalowie: { ikona: '🎖️', t: 'Generałowie chcą więcej', tekst: 'Sztab pokazuje wykres. Według niego rywal ma dwa razy więcej bombowców. Wywiad mówi, że to nieprawda.', o: [
        { t: 'Dać pieniądze', e: { kasa: -0.9 }, o: '+12 bombowców', zrob: (s, n) => { W.dodajSprzet(s.narody[n], 'b52', 12); } },
        { t: 'Zaufać wywiadowi', e: { gr: { woj: -10 }, bad: 10 } }, { t: 'Ujawnić raport prasie', o: 'napięcie −6', e: { gr: { woj: -16 }, pop: 0.7 }, zrob: (s, n, m) => { zm(m, 'nap', -6); } }] },
      zguba: { ikona: '🛩️', t: 'Zaginiona głowica', tekst: 'Bombowiec rozbił się nad cudzym wybrzeżem. Jednej głowicy brakuje.', o: [
        { t: 'Szukać otwarcie', e: { kasa: -0.5, pop: -0.3, rel: { swiat: 2 } } }, { t: 'Szukać po cichu', o: '50%: sprawa wychodzi na jaw (napięcie +12)', e: { kasa: -0.5 }, zrob: (s, n, m) => { if (W.los(s) < 0.5) { zm(m, 'nap', 12); return 'Gazety mają zdjęcia. Napięcie +12.'; } return 'Znaleziona po 80 dniach. Nikt nie wie.'; } },
        { t: 'Zaprzeczyć', o: 'napięcie +6, głowice −1', zrob: (s, n, m) => { zm(m, 'nap', 6); s.narody[n].glowice = Math.max(0, s.narody[n].glowice - 1); m.d.gl = s.narody[n].glowice; } }] },
      wielo: { ikona: '🎯', t: 'Kilka głowic w jednej rakiecie', tekst: 'Inżynierowie potrafią zmieścić trzy głowice w jednej rakiecie. Rywal dowie się o tym najpóźniej za rok.', o: [
        { t: 'Budować', o: 'głowice +2, napięcie +12', e: { kasa: -1 }, zrob: (s, n, m) => { s.narody[n].glowice += 2; m.d.gl = s.narody[n].glowice; zm(m, 'nap', 12); } },
        { t: 'Zostawić jako argument w rozmowach', o: 'napięcie −6', e: { bad: 15 }, zrob: (s, n, m) => { zm(m, 'nap', -6); } }] },
      rozmowy: { ikona: '🕊️', t: 'Rozmowy o ograniczeniu broni', tekst: 'Delegacje siedzą przy jednym stole. Każda ma teczkę z liczbami i żadna nie chce jej otworzyć pierwsza.', o: [
        { t: 'Uczciwe liczby', o: 'napięcie −20', e: { rel: { swiat: 4 } }, zrob: (s, n, m) => { zm(m, 'nap', -20); } },
        { t: 'Ukryć część lotnictwa', o: 'plan lotnictwa rywala −15%, 40%: wykrycie (napięcie +15)', zrob: (s, n, m) => { m.d.mn.lot *= 0.85; if (W.los(s) < 0.4) { zm(m, 'nap', 15); return 'Zdjęcia satelitarne nie kłamią. Napięcie +15.'; } return 'Rywal uwierzył.'; } },
        { t: 'Zerwać rozmowy', o: 'napięcie +15', e: { pop: 0.5, gr: { woj: 8 } }, zrob: (s, n, m) => { zm(m, 'nap', 15); } }] }
    }
  });
  { const gl = W.AKCJE.glowica; W.AKCJE.glowica = (stan, n, a, N) => (stan.misja && stan.misja.d && stan.misja.d.traktat >= stan.runda && stan.misja.n === n ? { ok: false, blad: `Traktat o zamrożeniu: jeszcze ${stan.misja.d.traktat - stan.runda + 1} tur.` } : gl(stan, n, a, N)); }

  // =============================================================================================================================
  //  2. Kto pierwszy na Księżycu
  // =============================================================================================================================
  const ksRywal = m => Math.min(4, Math.floor(m.d.rp / 25));
  const RYWAL_ETAPY = ['Rakieta nośna', 'Lot załogowy', 'Stacja orbitalna', 'Lądowanie na Księżycu'];
  dodaj('ksiezyc', {
    nazwa: 'Kto pierwszy na Księżycu', ikona: '🌕', scenariusz: '1962h', kraje: ['2', '365'], limit: 31,
    opis: 'Rok 1962. Kto pierwszy postawi człowieka na Księżycu, ten zapisze się w każdym podręczniku.',
    cel: 'Ukończ czwarty etap wielkiego programu („Lądowanie na Księżycu”), zanim zrobi to rywal.',
    trudne: 'Każdy etap to raty co turę, laboratoria i technologia wojska. Rywal ma przewagę na starcie.',
    medale: ['lądujesz przed rywalem', 'do 90% limitu tur', 'do 80% limitu tur'], odRazu: true, program: { od: 1, tw: [6, 7, 7.8, 8.5, 9], tury: [4, 5, 6, 8, 8], koszt: [90, 150, 230, 340, 400], lab: [1, 1, 1, 2, 2] },
    start(s, n, m) { m.d = { r: drugi(n, '2', '365'), rp: 8, sab: 0 }; bezWojny(s, n, null, m); const N = s.narody[n]; if (N.bad) N.bad.p += 10; N.tw = 5.5; wyposaz(s, n, [['laboratorium', 1]]); W.dodajSurowiec(s, n, 'kobalt', 6); W.dodajSurowiec(s, n, 'rzadkie', 6); },
    wyd: [[3, s => Z.pokazScene(s, 'orbita')], [8, s => Z.pokazScene(s, 'spacer')], [13, s => Z.pokazScene(s, 'pozar')], [18, s => Z.pokazScene(s, 'konstruktor')], [24, s => Z.pokazScene(s, 'wokol')]],
    runda(s, n, m) {
      const przed = ksRywal(m), krok = 100 / (m.limit + 1.5) * (0.85 + 0.3 * W.los(s)) * (m.poz === 'latwy' ? 0.92 : m.poz === 'legenda' ? 1.05 : 1);
      m.d.rp = zaokr(Math.min(100, m.d.rp + krok * 0.94)); if (ksRywal(m) > przed) { wpis(s, `🔭 ${naz(s, m.d.r)}: ${RYWAL_ETAPY[przed]} (etap ${ksRywal(m)} z 4).`, 'wazne', [n]); rap(s, `🔭 ${naz(s, m.d.r)} kończy etap: ${RYWAL_ETAPY[przed]}.`); }
    },
    porazka: (s, n, m) => (m.d.rp >= 100 && Z.program(s, n).et < 4 ? `${naz(s, m.d.r)} ląduje na Księżycu jako pierwsze państwo.` : null),
    czesci: (s, n, m) => { const p = Z.program(s, n), t = Z.daneProgramu(s).tury[p.et] || 1, u = p.za ? (t - Math.min(t, p.za)) / t : 0; return [{ opis: 'Twój program', jest: p.et + u, cel: 4, ok: p.et >= 4, t: `etap ${Math.min(4, p.et)} z 4${p.za ? `, następny za ${p.za} ${W.tur(p.za)}` : ''}` }, { opis: `Program rywala (${naz(s, m.d.r)})`, jest: m.d.rp, cel: 100, ok: m.d.rp < 100, p: 1, pas: m.d.rp / 100, t: `${Math.round(m.d.rp)}%`, zle: m.d.rp >= 75 }]; },
    ok: (s, n) => Z.program(s, n).et >= 4, medal: s => Z.medalZaTempo(s),
    final: 'Flaga stoi w pyle. Pół miliarda ludzi patrzy na niewyraźny obraz w telewizorze.', zaPozno: 'Minął termin, który sam ogłosiłeś całemu światu.',
    dzialania: {
      sabotaz: { ikona: '🔧', nazwa: 'Sabotaż u rywala', opis: '55%: program rywala cofa się o 5%; wpadka: relacje −12 ze wszystkimi mocarstwami', koszt: 24, blad: (s, n, m) => (m.d.sab && s.runda - m.d.sab < 5 ? 'Raz na 5 tur.' : null), zrob(s, n, m) { m.d.sab = s.runda; if (W.los(s) < 0.55) { m.d.rp = Math.max(0, zaokr(m.d.rp - 5)); return `Program rywala: ${Math.round(m.d.rp)}%.`; } for (const x of mocni(s, n)) Z.zmienRelacje(s, n, x, -12); return 'Wpadka. Agent stoi przed kamerami.'; } },
      naukowcy: { ikona: '🧑‍🔬', nazwa: 'Ściągnij konstruktorów', opis: '+10 tys. naukowców, +0,2 technologii wojska', koszt: 18, blad: (s, n, m) => (m.d.nau && s.runda - m.d.nau < 4 ? 'Raz na 4 tury.' : null), zrob(s, n, m) { const N = s.narody[n]; m.d.nau = s.runda; W.dodajUlamek(N, 'technologia', 1); N.tw = Math.min(10, zaokr(N.tw + 0.2, 100)); return 'Nowy zespół zaczyna od poniedziałku.'; } },
      zmiany: { ikona: '⏱️', nazwa: 'Praca na trzy zmiany', opis: 'trwający etap szybciej o turę, poparcie −3%', koszt: 30, blad: (s, n, m) => (Z.program(s, n).za < 2 ? 'Żaden etap nie trwa dłużej niż turę.' : m.d.zmi && s.runda - m.d.zmi < 4 ? 'Raz na 4 tury.' : null), zrob(s, n, m) { m.d.zmi = s.runda; s.narody[n].prg.za--; W.dodajUlamek(s.narody[n], 'stabilnosc', -0.6); return `Etap gotowy za ${s.narody[n].prg.za} ${W.tur(s.narody[n].prg.za)}.`; } }
    },
    sceny: {
      start: { ikona: '🌕', t: 'Obietnica', tekst: 'Obiecujesz narodowi Księżyc przed końcem dekady. Rakieta, która tam doleci, istnieje na razie tylko na papierze.', o: [
        { t: 'Zbudować laboratoria', e: { kasa: 1.5 } }, { t: 'Ściągnąć najlepszych', e: { nauka: 1 } }, { t: 'Skrócić badania', o: 'technologia wojska +0,4', e: { bad: 10 }, zrob: (s, n) => { s.narody[n].tw = zaokr(s.narody[n].tw + 0.4, 100); } }] },
      orbita: { ikona: '🛰️', t: 'Rywal okrąża Ziemię', tekst: 'Człowiek rywala okrążył Ziemię trzy razy i macha z wieży paradnej. Gazety pytają, gdzie jest twój.', o: [
        { t: 'Przyspieszyć pracę', e: { kasa: -0.6 }, o: 'technologia wojska +0,2', zrob: (s, n) => { s.narody[n].tw = zaokr(s.narody[n].tw + 0.2, 100); } }, { t: 'Pogratulować', e: { rel: { swiat: 3 }, pop: -0.3 } }, { t: 'Milczeć', e: { pop: -0.6 } }] },
      spacer: { ikona: '👨‍🚀', t: 'Spacer w próżni', tekst: 'Kosmonauta może wyjść na zewnątrz statku. Lekarze są przeciw, wojsko za, a kosmonauta już się ubiera.', o: [
        { t: 'Niech wychodzi', o: '70%: +25 punktów badań; 30%: wypadek (poparcie −6%)', zrob: (s, n) => { const N = s.narody[n]; if (W.los(s) < 0.7) { if (N.bad) N.bad.p += 25; return 'Wrócił i prosi o obiad.'; } W.dodajUlamek(N, 'stabilnosc', -1.2); return 'Linka pękła. Flagi opuszczone.'; } }, { t: 'Poczekać', e: { bad: 6 } }] },
      pozar: { ikona: '🔥', t: 'Pożar podczas próby', tekst: 'Kabina spłonęła na ziemi, w czasie zwykłej próby. Trzech ludzi nie żyje.', o: [
        { t: 'Zatrzymać i poprawić', o: 'trwający etap +1 tura', e: { pop: 0.4, bad: 15 }, zrob: (s, n) => { if (Z.program(s, n).za) s.narody[n].prg.za++; } }, { t: 'Pracować dalej', e: { pop: -1.2 } }, { t: 'Zapłacić rodzinom i przyspieszyć', e: { kasa: -1.1, pop: -0.3 } }] },
      konstruktor: { ikona: '📐', t: 'List od konstruktora', tekst: 'Główny konstruktor rywala ma dość. Chce wyjechać z rodziną i trzema skrzyniami notatek.', o: [
        { t: 'Wywieźć go', o: '60%: program rywala −10%; 40%: relacje z rywalem −30', e: { kasa: -0.5 }, zrob: (s, n, m) => { if (W.los(s) < 0.6) { m.d.rp = Math.max(0, zaokr(m.d.rp - 10)); return 'Jest na miejscu. Pyta o tablicę i kredę.'; } Z.zmienRelacje(s, n, m.d.r, -30); return 'Złapali go na lotnisku.'; } }, { t: 'Tylko notatki', e: { kasa: -0.3, bad: 25 } }, { t: 'Odmówić', e: { rel: { swiat: 1 } } }] },
      wokol: { ikona: '🌑', t: 'Lot dookoła Księżyca', tekst: 'Załoga może oblecieć Księżyc bez lądowania. To ryzyko, ale świat zobaczy Ziemię z daleka.', o: [
        { t: 'Lecieć', o: '65%: trwający etap −1 tura, poparcie +6%; 35%: opóźnienie o turę', zrob: (s, n) => { const N = s.narody[n], p = Z.program(s, n); if (W.los(s) < 0.65) { if (p.za > 1) N.prg.za--; W.dodajUlamek(N, 'stabilnosc', 1.2); return 'Zdjęcie Ziemi wisi w każdej szkole.'; } if (p.za) N.prg.za++; return 'Awaria zbiornika. Wrócili cudem.'; } }, { t: 'Nie ryzykować', e: { bad: 10 } }] }
    }
  });

  // =============================================================================================================================
  //  3. Trzynaście dni – cała gra to decyzje: napięcie, przewaga w rozmowach i opinia świata
  // =============================================================================================================================
  const dni = (nap, prz, op, tekst, extra) => ({ o: [nap && `napięcie ${nap > 0 ? '+' : '−'}${Math.abs(nap)}`, prz && `przewaga ${prz > 0 ? '+' : '−'}${Math.abs(prz)}`, op && `świat ${op > 0 ? '+' : '−'}${Math.abs(op)}`].filter(Boolean).join(', ') || 'bez zmian',
    zrob: (s, n, m) => { const L = P(m).sila; zm(m, 'nap', nap > 0 ? nap * L : nap); zm(m, 'prz', prz > 0 ? prz / Math.sqrt(L) : prz); zm(m, 'op', op); const x = extra ? extra(s, n, m) : ''; return `${tekst}${x ? ' ' + x : ''}`; } });
  const D3 = (t, x) => Object.assign({ t }, x);
  const TRZYNASCIE = {
    d1: { ikona: '📷', t: 'Zdjęcia z samolotu', tekst: 'Na stole leżą zdjęcia wyrzutni na Kubie. Do gotowości zostały dwa tygodnie.', o: [
      D3('Zwołać tajny sztab', dni(2, 6, 0, 'Trzynastu ludzi, jeden stół i dużo kawy.')), D3('Ogłosić od razu w telewizji', dni(12, 4, 8, 'Świat wie. Sklepy pustoszeją.')), D3('Wysłać cichy list', dni(-4, 2, 0, 'List dotarł w nocy.'))] },
    d2: { ikona: '🗺️', t: 'Trzy plany', tekst: 'Wojsko chce nalotu. Dyplomaci chcą rozmów. Marynarka proponuje trzecią drogę.', o: [
      D3('Przygotować naloty', dni(14, 10, -6, 'Bombowce stoją z włączonymi silnikami.')), D3('Kwarantanna na morzu', dni(7, 8, 4, 'Słowo „blokada” znika ze wszystkich dokumentów.')), D3('Zwołać Radę Bezpieczeństwa', dni(-3, 1, 10, 'Sala jest pełna.'))] },
    d3: { ikona: '🚢', t: 'Okręty na linii', tekst: 'Statki handlowe płyną prosto na okręty. Kapitanowie nie mają rozkazów na taki przypadek.', o: [
      D3('Zatrzymać i przeszukać', dni(13, 11, -3, 'Pierwszy statek staje.')), D3('Przepuścić tankowiec', dni(-5, -4, 5, 'Tankowiec wiózł naprawdę tylko ropę.')), D3('Strzał przed dziób', dni(20, 15, -8, 'Statek zawraca.'))] },
    d4: { ikona: '🌊', t: 'Okręt podwodny bez łączności', tekst: 'Okręt podwodny nie ma kontaktu z domem od trzech dni. Ma na pokładzie torpedę jądrową.', o: [
      D3('Zmusić do wynurzenia', dni(18, 10, -4, 'Wynurza się. Jeden oficer nie zgodził się na strzał.')), D3('Zostawić w spokoju', dni(-2, -3, 1, 'Odpływa.')), D3('Nadać sygnał ćwiczebny', dni(4, 5, 2, 'Zrozumieli.'))] },
    d5: { ikona: '✉️', t: 'Dwa listy', tekst: 'Przychodzą dwa listy. Pierwszy jest prawie ludzki. Drugi napisał ktoś inny.', o: [
      D3('Odpowiedzieć na pierwszy', dni(-10, 6, 3, 'Drugi list „zaginął”.')), D3('Odpowiedzieć na drugi', dni(-4, -8, 2, 'Cena wzrosła.')), D3('Nie odpowiadać', dni(9, 3, -4, 'Cisza bywa głośna.'))] },
    d6: { ikona: '🛩️', t: 'Zestrzelony samolot', tekst: 'Samolot zwiadowczy nie wrócił. Pilot nie żyje. Plan mówi: odpowiedź w ciągu godziny.', o: [
      D3('Odpowiedzieć zgodnie z planem', dni(26, 12, -8, 'Wyrzutnia płonie.')), D3('Poczekać jeden dzień', dni(3, 4, 5, 'Generałowie wychodzą, trzaskając drzwiami.')), D3('Zawiesić loty', dni(-7, -9, 2, 'Kamery milczą.'))] },
    d7: { ikona: '🤝', t: 'Rozmowa w chińskiej restauracji', tekst: 'Dziennikarz i człowiek z ambasady jedzą obiad. Żaden nie jest tym, za kogo się podaje.', o: [
      D3('Wycofanie za obietnicę pokoju', dni(-12, 6, 3, 'Obaj zostawiają napiwek.')), D3('Wycofanie za wycofanie', dni(-16, -3, 2, 'Rakiety za rakiety. Umowa zostaje tajna.')), D3('Postawić warunki', dni(8, 9, -2, 'Człowiek z ambasady nie kończy zupy.'))] },
    d8: { ikona: '📻', t: 'Panika w miastach', tekst: 'Ludzie kopią schrony w ogrodach. Szkoły ćwiczą chowanie się pod ławkami.', o: [
      D3('Uspokoić w radiu', dni(-3, -1, 7, 'Głos z radia był spokojny. Ręce mniej.')), D3('Ogłosić pogotowie', dni(10, 7, -4, 'Autostrady stoją.')), D3('Nic nie mówić', dni(4, 0, -6, 'Plotki robią swoje.'))] },
    d9: { ikona: '🏝️', t: 'Wyspa ma własne zdanie', tekst: 'Rząd Kuby żąda, żeby ktoś zapytał także Kubę.', o: [
      D3('Zapytać', dni(-6, 3, 8, 'Rozmowa trwa cztery godziny.')), D3('Zignorować', dni(6, 2, -7, 'Wyspa stawia warunki sama sobie.')), D3('Zagrozić', dni(12, 8, -9, 'Milicja kopie okopy na plaży.'))] },
    d10: { ikona: '🎖️', t: 'Wojsko chce uprzedzić cios', tekst: 'Szef sztabu mówi: za dwa dni będzie za późno. Mówił to też dwa dni temu.', o: [
      D3('Odmówić', dni(-6, 1, 3, 'Notatka trafia do sejfu.')), D3('Zgodzić się na ćwiczenia', dni(11, 9, -3, 'Ćwiczenia wyglądają jak prawdziwe.')), D3('Zmienić szefa sztabu', dni(-9, -4, 2, 'Nowy ma spokojniejszy głos.'))] },
    d11: { ikona: '🕯️', t: 'Czarna sobota', tekst: 'Wszystko dzieje się naraz: samolot zgubił drogę nad biegunem, radar pokazuje błąd, telefon milczy.', o: [
      D3('Zawrócić wszystkie samoloty', dni(-14, -5, 4, 'Zawróciły.')), D3('Czekać przy telefonie', dni(5, 5, 0, 'Dzwoni o świcie.')), D3('Najwyższa gotowość', dni(22, 14, -6, 'Klucze są w zamkach.'))] },
    d12: { ikona: '📜', t: 'Ostatnie warunki', tekst: 'Obie strony mają tekst umowy. Zostało jedno zdanie, na które nikt nie chce się zgodzić.', o: [
      D3('Ustąpić w tym zdaniu', dni(-20, -8, 5, 'Podpis.')), D3('Zostawić je w tajnym załączniku', dni(-12, 6, 0, 'Załącznik poczeka w archiwum trzydzieści lat.')), D3('Postawić na swoim', dni(16, 14, -5, 'Druga strona patrzy na zegarek.'))] }
  };
  dodaj('trzynascie', {
    nazwa: 'Trzynaście dni', ikona: '☢️', scenariusz: '1962h', kraje: ['2', '365', '40'], limit: 12, stalyLimit: true,
    opis: 'Październik 1962. Rakiety na Kubie i dwanaście decyzji, z których każda może być ostatnią.',
    cel: 'Dojdź do końca kryzysu bez wojny i z przewagą w rozmowach co najmniej 50.',
    trudne: 'Twarde decyzje dają przewagę i podnoszą napięcie. Napięcie 100 oznacza wojnę.',
    medale: ['przewaga od 50', 'przewaga od 60 i opinia świata od 40', 'przewaga od 70, opinia od 50, napięcie do 40'], rywale: 'spokojny',
    start(s, n, m) { m.d = { nap: n === '40' ? 55 : 45, prz: n === '40' ? 15 : 22, op: 40, akc: 0 }; for (const a of ['2', '365', '40']) for (const b of ['2', '365', '40']) if (a < b) s.relacje[W.klucz(a, b)] = a === '365' || b === '365' ? (a === '40' || b === '40' ? 60 : -60) : -80; for (const x of ['2', '365']) s.narody[x].glowice = 6; bezWojny(s, '2', '365', m); bezWojny(s, '2', '40', m); },
    wyd: Object.keys(TRZYNASCIE).map((id, i) => [i + 1, s => Z.pokazScene(s, id)]),
    runda(s, n, m) { m.d.akc = 0; zm(m, 'nap', 5 * P(m).sila); for (const id of m.kol) if (TRZYNASCIE[id]) { zm(m, 'nap', 8); zm(m, 'prz', -5); } m.kol = m.kol.filter(id => !TRZYNASCIE[id]); },   // pominięta decyzja szkodzi
    porazka: (s, n, m) => (m.d.nap >= 100 ? 'Napięcie doszło do 100. Rakiety opuszczają silosy.' : null),
    czesci: (s, n, m) => [{ opis: 'Przewaga w rozmowach', jest: m.d.prz, cel: 50, ok: m.d.prz >= 50, t: `${Math.round(m.d.prz)} / 50` }, { opis: 'Napięcie', jest: m.d.nap, cel: 100, ok: m.d.nap < 100, p: 1, pas: m.d.nap / 100, t: `${Math.round(m.d.nap)} / 100`, zle: m.d.nap >= 70 }, { opis: 'Opinia świata', jest: m.d.op, cel: 100, ok: true, pas: m.d.op / 100, t: `${Math.round(m.d.op)} / 100` }],
    ok: (s, n, m) => m.d.prz >= 50 && m.d.nap < 100, medal: (s, n, m) => (m.d.prz >= 70 && m.d.op >= 50 && m.d.nap <= 40 ? 3 : m.d.prz >= 60 && m.d.op >= 40 ? 2 : 1),
    final: 'Statki zawracają. Ktoś w sztabie otwiera okno, pierwszy raz od dwóch tygodni.', zaPozno: 'Kryzys się skończył, ale to druga strona dyktowała warunki.',
    dzialania: {
      kanal: { ikona: '📞', nazwa: 'Tajny kanał', opis: 'napięcie −8, przewaga −3; jedno działanie na turę', koszt: 6, blad: (s, n, m) => (m.d.akc ? 'Jedno działanie na turę.' : null), zrob(s, n, m) { m.d.akc = 1; zm(m, 'nap', -8); zm(m, 'prz', -3); return 'Ktoś przekazał, komu trzeba.'; } },
      zwiad: { ikona: '📷', nazwa: 'Loty zwiadowcze', opis: 'przewaga +7, napięcie +6; jedno działanie na turę', koszt: 8, blad: (s, n, m) => (m.d.akc ? 'Jedno działanie na turę.' : null), zrob(s, n, m) { m.d.akc = 1; zm(m, 'prz', 7); zm(m, 'nap', 6); return 'Nowe zdjęcia leżą na stole.'; } },
      onz: { ikona: '🌐', nazwa: 'Mowa w ONZ', opis: 'świat +10, przewaga +2; jedno działanie na turę', koszt: 5, blad: (s, n, m) => (m.d.akc ? 'Jedno działanie na turę.' : null), zrob(s, n, m) { m.d.akc = 1; zm(m, 'op', 10); zm(m, 'prz', 2); return 'Oklaski trwają dłużej niż zwykle.'; } }
    },
    sceny: TRZYNASCIE
  });

  // =============================================================================================================================
  //  4. Wrzesień
  // =============================================================================================================================
  const okup = (s, n) => Math.min(1, Z.okupacjeFrontowe(s).filter(o => o.komu === n).reduce((a, o) => a + o.ulamek, 0));
  const NIEM = '255', ZSRR = '365', POL = '290';
  const oslab = (s, x, m, ile) => { const N = s.narody[x]; if (!N || !N.zyje) return; W.dodajUlamek(N, 'wojsko', ile * P(m).sila); W.dodajSprzet(N, 'abrams', Math.round(4 * ile * P(m).sila)); W.dodajSprzet(N, 'f16', Math.round(6 * ile * P(m).sila)); W.synchronizuj(s, x); };
  // oblężenie: gdy wróg trzyma prawie cały kraj przez kilka tur z rzędu, stolica pada (24.12.2026 – wcześniej broniła się w nieskończoność)
  const NAPOR = { latwy: 1, sredni: 1, trudny: 1.4, legenda: 1.7 }, NAWALA = { latwy: 1, sredni: 1.1, trudny: 2.2, legenda: 2.6 };   // o ile mocniejszy jest napastnik ponad zwykłą siłę rywali
  const OBL = { latwy: 5, sredni: 4, trudny: 3, legenda: 2 }, PROG_OBL = 0.9;
  const oblezenie = (s, n, m) => { m.d.obl = okup(s, n) >= PROG_OBL ? (m.d.obl || 0) + 1 : 0; if (m.d.obl && m.d.obl < OBL[m.poz]) rap(s, `🏰 Wróg zajmuje prawie cały kraj. Stolica wytrzyma jeszcze ${OBL[m.poz] - m.d.obl} ${OBL[m.poz] - m.d.obl === 1 ? 'turę' : 'tury'}.`); };
  const padla = m => (m.d.obl || 0) >= OBL[m.poz], stanObl = m => (m.d.obl ? `oblężona, tur do upadku: ${Math.max(0, OBL[m.poz] - m.d.obl)}` : null);
  // warunki zwycięzców podpisane na konferencji: na Łatwym i Średnim najwyżej brązowy medal, wyżej – porażka
  const podpis = m => m.konf && ['trudny', 'legenda'].includes(m.poz), brazowy = m => !!m.konf;
  const opisObl = poz => (['trudny', 'legenda'].includes(poz) ? ' Podpis pod warunkami zwycięzców oznacza porażkę.' : ' Podpis pod warunkami zwycięzców to najwyżej brązowy medal.') + ` Gdy wróg zajmuje ponad 90% kraju przez ${OBL[poz] || OBL.sredni} ${(OBL[poz] || OBL.sredni) === 5 ? 'tur' : 'tury'} z rzędu, stolica pada.`;
  dodaj('wrzesien', {
    nazwa: 'Wrzesień', ikona: '🛡️', scenariusz: '1936h', kraje: [POL], limit: 20, stalyLimit: true, obrona: true, rywale: 'normalny',   // obrona do ustalonej daty – krótszy limit byłby ułatwieniem
    opis: 'Rok 1936. Masz trzy i pół roku, żeby przygotować Polskę na to, co przyjdzie we wrześniu 1939.',
    cel: poz => 'Obroń stolicę do końca 1940 roku.' + opisObl(poz), trudne: 'W III kwartale 1939 uderzają Niemcy, a w następnej turze ZSRR.',
    medale: ['stolica obroniona', 'w dniu końca wróg zajmuje najwyżej 40% kraju', 'najwyżej 15% kraju'],
    start(s, n, m) { m.d = { max: 0 }; s.narody[n].ochr = 14; m.stala = 1; },
    wyd: [[4, s => Z.pokazScene(s, 'cop')], [8, s => Z.pokazScene(s, 'szyfr')], [11, s => Z.pokazScene(s, 'zadania')], [13, s => Z.pokazScene(s, 'gwarancje')],
      [15, (s, n, m) => { s.narody[n].ochr = 0; oslab(s, NIEM, m, 3.6 * NAWALA[m.poz]); if (!Z.wSojuszu(s, n, NIEM)) wojna(s, NIEM, n); Z.pokazScene(s, 'swit'); }],
      [16, (s, n, m) => { if (m.d.wschod) return; oslab(s, ZSRR, m, 2.6 * NAWALA[m.poz]); wojna(s, ZSRR, n); rap(s, '⚔ Wojska radzieckie przekraczają wschodnią granicę.'); }], [18, s => Z.pokazScene(s, 'zima')]],
    runda(s, n, m) {
      m.d.max = Math.max(m.d.max, okup(s, n)); const t = Z.turaMisji(s);
      if (t < 14) for (const x of [NIEM, ZSRR]) if (Z.wWojnie(s, x, n)) pokoj(s, x, n);   // wojna przychodzi w swoim czasie
      if (t >= 15 && t < (NAWALA[m.poz] > 2 ? 20 : 19)) oslab(s, NIEM, m, 0.5 * NAWALA[m.poz]);
      oblezenie(s, n, m);
    },
    porazka: (s, n) => (Z.patron(s, n) || podpis(s.misja) ? 'Rząd podpisuje kapitulację.' : padla(s.misja) ? 'Kończy się woda, potem amunicja. Stolica pada.' : null),
    czesci: (s, n) => [{ opis: 'Stolica', jest: 1, cel: 1, ok: !Z.patron(s, n) && zyje(s, n), t: stanObl(s.misja) || 'broni się', zle: !!s.misja.d.obl }, { opis: 'Zajęta część kraju', jest: 1 - okup(s, n), cel: 1, ok: true, pas: okup(s, n), t: `${Math.round(okup(s, n) * 100)}%`, zle: okup(s, n) > 0.4 }],
    ok: (s, n) => zyje(s, n) && !Z.patron(s, n), medal: (s, n, m) => { const o = okup(s, n); return brazowy(m) ? 1 : o <= 0.15 ? 3 : o <= 0.4 ? 2 : 1; },
    final: 'Nad stolicą dalej wisi ta sama flaga.',
    dzialania: {
      fortyfikacje: { ikona: '🧱', nazwa: 'Umocnienia na granicy', opis: 'siła wojska +6% do końca wyzwania; najwyżej 4 razy', koszt: 24, blad: (s, n, m) => ((m.d.fort || 0) >= 4 ? 'Wszystkie odcinki umocnione.' : m.d.fortR === s.runda ? 'Raz na turę.' : null), zrob(s, n, m) { m.d.fort = (m.d.fort || 0) + 1; m.d.fortR = s.runda; Z.modMisji(s, 'Umocnienia', { sila: 0.06 }); return `Odcinki: ${m.d.fort} z 4.`; } },
      mobilizacja: { ikona: '📯', nazwa: 'Wcześniejsza mobilizacja', opis: '+150 tys. żołnierzy, poparcie −3%', koszt: 20, blad: (s, n, m) => (m.d.mob ? 'Mobilizacja już ogłoszona.' : Z.turaMisji(s) < 12 ? 'Od 12. tury.' : null), zrob(s, n, m) { m.d.mob = 1; W.dodajUlamek(s.narody[n], 'wojsko', 3); W.dodajUlamek(s.narody[n], 'stabilnosc', -0.6); return 'Plakaty wiszą na każdym rogu.'; } },
      misja: { ikona: '🤝', nazwa: 'Misja do Paryża i Londynu', opis: 'relacje z Francją i Wielką Brytanią +12, dostawa sprzętu', koszt: 14, blad: (s, n, m) => (m.d.mis && s.runda - m.d.mis < 4 ? 'Raz na 4 tury.' : null), zrob(s, n, m) { m.d.mis = s.runda; for (const x of ['220', '200']) if (zyje(s, x)) Z.zmienRelacje(s, n, x, 12); W.dodajSprzet(s.narody[n], 'f16', 5); W.dodajSprzet(s.narody[n], 'patriot', 1); return 'Statek z myśliwcami płynie do Gdyni.'; } }
    },
    sceny: {
      start: { ikona: '🛡️', t: 'Zima 1936', tekst: 'Mapa na ścianie ma dwie długie granice i ani jednej góry pośrodku. Budżet wystarczy na jeden duży plan.', o: [
        { t: 'Fabryki w środku kraju', e: { kasa: 1.4, gr: { rob: 6 } } }, { t: 'Nowoczesne wojsko', o: '+8 myśliwców, +4 czołgi', e: { dosw: 6 }, zrob: (s, n) => { W.dodajSprzet(s.narody[n], 'f16', 8); W.dodajSprzet(s.narody[n], 'abrams', 4); } }, { t: 'Sojusze', e: { rel: { swiat: 6 } } }] },
      cop: { ikona: '🏗️', t: 'Wielka budowa', tekst: 'W widłach dwóch rzek ma stanąć huta, elektrownia i fabryka samolotów. Inżynierowie proszą o decyzję przed żniwami.', o: [
        { t: 'Budować', o: 'fabryki zbrojeniowe +20% mocy', e: { kasa: -1.2, gr: { rob: 8 } }, zrob: s => { Z.modMisji(s, 'Okręg przemysłowy', { fabryki: 0.2 }); } }, { t: 'Najpierw drogi i kolej', o: 'PKB +4%', e: { kasa: -0.8 }, zrob: s => { Z.modMisji(s, 'Drogi i kolej', { pkb: 0.04 }); } }, { t: 'Za drogo', e: { kasa: 0.3, gr: { rob: -8 } } }] },
      szyfr: { ikona: '🔐', t: 'Trzej matematycy', tekst: 'Trzech młodych matematyków czyta szyfr, którego nikt nie umie czytać. Potrzebują maszyn i ciszy.', o: [
        { t: 'Dać wszystko', o: 'siła wojska +5%', e: { kasa: -0.5, bad: 10 }, zrob: s => { Z.modMisji(s, 'Złamany szyfr', { sila: 0.05 }); } }, { t: 'Podzielić się z sojusznikami', e: { kasa: -0.3, rel: { swiat: 5 } }, o: 'relacje z Francją i Wielką Brytanią +10', zrob: (s, n) => { for (const x of ['220', '200']) if (zyje(s, x)) Z.zmienRelacje(s, n, x, 10); } }] },
      zadania: { ikona: '📜', t: 'Żądania', tekst: 'Ambasador przynosi listę: miasto, droga i uśmiech. Uśmiech jest wliczony.', o: [
        { t: 'Honor nie ma ceny', e: { pop: 1.2, rel: { kto: -20 } }, kto: () => NIEM }, { t: 'Grać na czas', o: 'Niemcy uderzą z mniejszą siłą', e: { pop: -0.6 }, zrob: (s, n, m) => { W.dodajUlamek(s.narody[NIEM], 'wojsko', -1.2); } }, { t: 'Tajne rozmowy na wschodzie', o: '35%: ZSRR nie uderzy', e: { pop: -0.4, rel: { kto: 15 } }, kto: () => ZSRR, zrob: (s, n, m) => { if (W.los(s) < 0.35 / P(m).sila) { m.d.wschod = 1; return 'Druga strona kiwa głową. Na papierze.'; } return 'Uprzejme milczenie.'; } }] },
      gwarancje: { ikona: '🖋️', t: 'Gwarancje', tekst: 'Zachód obiecuje pomoc. Prawnicy pytają, co dokładnie znaczy słowo „niezwłocznie”.', o: [
        { t: 'Podpisać', e: { rel: { swiat: 3 }, pop: 0.6 }, o: 'relacje z Francją i Wielką Brytanią +15', zrob: (s, n) => { for (const x of ['220', '200']) if (zyje(s, x)) Z.zmienRelacje(s, n, x, 15); } }, { t: 'Podpisać i poprosić o broń', o: '+10 myśliwców, +3 baterie przeciwlotnicze', e: { kasa: -0.8 }, zrob: (s, n) => { W.dodajSprzet(s.narody[n], 'f16', 10); W.dodajSprzet(s.narody[n], 'patriot', 3); } }] },
      swit: { ikona: '⚔️', t: 'Świt', tekst: 'Pierwsze bomby spadły przed piątą rano. Radio powtarza jedno słowo: uwaga.', o: [
        { t: 'Bronić granic', o: 'siła wojska +8% przez 2 tury', zrob: s => { Z.modMisji(s, 'Obrona granic', { sila: 0.08 }, 2); } }, { t: 'Cofnąć się za rzeki', o: 'siła wojska +4% do końca', e: { pop: -0.8 }, zrob: s => { Z.modMisji(s, 'Obrona na rzekach', { sila: 0.04 }); } }, { t: 'Pospolite ruszenie', e: { zol: 2, pop: 0.4, kasa: -0.6 } }] },
      zima: { ikona: '❄️', t: 'Zima w okopach', tekst: 'Front stoi w śniegu. Brakuje butów, chleba i listów.', o: [
        { t: 'Zrzuty dla frontu', e: { kasa: -0.8, dosw: 6, pop: 0.4 } }, { t: 'Racje o połowę', e: { pop: -1, gr: { woj: -6 } } }, { t: 'Koncert w radiu', e: { pop: 0.5 } }] }
    }
  });

  // =============================================================================================================================
  //  5. Mały wśród wielkich
  // =============================================================================================================================
  const WROG = { 340: ['300', '355', '255'], 211: ['255', '300', null] };   // [pierwszy (tura 3), drugi (tura 8), trzeci (tura 11)]
  dodaj('maly', {
    nazwa: 'Mały wśród wielkich', ikona: '🏔️', scenariusz: '1914h', kraje: ['340', '211'], limit: 20, stalyLimit: true, obrona: true,
    opis: 'Rok 1914. Małe państwo leży tam, gdzie wielkie wytyczyły sobie drogę.', cel: poz => 'Przetrwaj jako wolne państwo do końca 1918 roku.' + opisObl(poz),
    trudne: 'W III kwartale 1914 uderza silniejszy sąsiad. Sam nie wygrasz.', medale: ['państwo istnieje', 'nie straciłeś żadnego terytorium', 'żadna wojna już nie trwa albo front jest po twojej stronie'],
    start(s, n, m) { m.d = { t0: Z.terytoriaNarodu(s, n).length, pom: 0 }; s.narody[n].ochr = 2; },
    wyd: [[2, s => Z.pokazScene(s, 'ultimatum')], [3, (s, n, m) => { s.narody[n].ochr = 0; const [a] = WROG[n]; oslab(s, a, m, m.poz === 'latwy' ? 1.7 : 2.4 * NAPOR[m.poz]); wojna(s, a, n); rap(s, `⚔ ${naz(s, a)} uderza.`); }],
      [6, s => Z.pokazScene(s, 'tyfus')], [8, (s, n, m) => { const b = WROG[n][1]; if (m.poz !== 'latwy' && b && !m.d.neut) { oslab(s, b, m, 1.6 * NAPOR[m.poz]); wojna(s, b, n); } }], [11, (s, n, m) => { const c = WROG[n][2]; if (m.poz !== 'latwy' && c) { oslab(s, c, m, 1.2 * NAPOR[m.poz]); wojna(s, c, n); rap(s, `⚔ ${naz(s, c)} wysyła swoją armię na pomoc.`); } }], [9, s => Z.pokazScene(s, 'odwrot')], [13, s => Z.pokazScene(s, 'front')], [17, s => Z.pokazScene(s, 'pokoj')]],
    runda(s, n, m) { const t = Z.turaMisji(s), a = WROG[n][0]; if (m.poz !== 'latwy' && t > 3 && t < 15 && Z.wWojnie(s, a, n)) oslab(s, a, m, 0.25 * NAPOR[m.poz]); oblezenie(s, n, m); },
    porazka: (s, n) => (Z.patron(s, n) || podpis(s.misja) ? 'Kraj istnieje już tylko na papierze cudzego urzędu.' : padla(s.misja) ? 'Ostatni pociąg z rządem odjeżdża bez biletów powrotnych. Stolica pada.' : null),
    czesci: (s, n, m) => { const t = Z.terytoriaNarodu(s, n).length, w = Z.wrogowie(s, n); return [{ opis: 'Wolność', jest: 1, cel: 1, ok: zyje(s, n) && !Z.patron(s, n), t: stanObl(m) || 'utrzymana', zle: !!m.d.obl }, { opis: 'Terytoria', jest: t, cel: m.d.t0, ok: true, t: `${t} / ${m.d.t0}`, zle: t < m.d.t0 }, { opis: 'Zajęta część kraju', jest: 1, cel: 1, ok: true, pas: okup(s, n), t: `${Math.round(okup(s, n) * 100)}%`, zle: okup(s, n) > 0.5 }, { opis: 'Wojny', jest: 1, cel: 1, ok: true, t: String(w.length) }]; },
    ok: (s, n) => zyje(s, n) && !Z.patron(s, n),
    medal: (s, n, m) => { const cale = Z.terytoriaNarodu(s, n).length >= m.d.t0, w = Z.wrogowie(s, n); return brazowy(m) ? 1 : cale && w.every(x => Z.postep(s, n, x) >= 0) ? 3 : cale ? 2 : 1; },
    final: 'Na konferencji pokojowej twój delegat siedzi przy tym samym stole co wielcy.',
    dzialania: {
      pomoc: { ikona: '📦', nazwa: 'Poproś wielkich o pomoc', opis: 'dostawa armat i samolotów, tym większa, im lepsze relacje z Francją, Wielką Brytanią i Rosją', koszt: 4, blad: (s, n, m) => (m.d.pom && s.runda - m.d.pom < 2 ? 'Raz na 2 tury.' : null), zrob(s, n, m) { m.d.pom = s.runda; const r = ['220', '200', '365'].filter(x => zyje(s, x)).reduce((a, x) => a + Math.max(0, Z.relacja(s, n, x)), 0) / 60, ile = Math.max(1, Math.round(3 * r / P(m).sila)); W.dodajSprzet(s.narody[n], 'm109', ile); W.dodajSprzet(s.narody[n], 'f16', ile); return `Dostawa: ${ile} dział i ${ile} samolotów.`; } },
      posel: { ikona: '🎩', nazwa: 'Poseł w stolicach', opis: 'relacje z Francją, Wielką Brytanią i Rosją +8', koszt: 8, blad: (s, n, m) => (m.d.pos === s.runda ? 'Raz na turę.' : null), zrob(s, n, m) { m.d.pos = s.runda; for (const x of ['220', '200', '365']) if (zyje(s, x)) Z.zmienRelacje(s, n, x, 8); return 'Trzy audiencje, trzy filiżanki herbaty.'; } },
      partyzanci: { ikona: '🌲', nazwa: 'Oddziały na tyłach wroga', opis: 'siła wojska +5% przez 4 tury', koszt: 10, blad: (s, n, m) => (!Z.wrogowie(s, n).length ? 'Nie ma wojny.' : m.d.par && s.runda - m.d.par < 4 ? 'Oddziały już działają.' : null), zrob(s, n, m) { m.d.par = s.runda; Z.modMisji(s, 'Partyzanci', { sila: 0.05 }, 4); return 'Mosty mają teraz zły rok.'; } }
    },
    sceny: {
      start: { ikona: '🏔️', t: 'Mapa bez miejsca', tekst: 'Twoje państwo przykrywa na mapie jeden palec. Generałowie sąsiadów mają większe palce.', o: [
        { t: 'Zbroić się', e: { zol: 0.8, dosw: 8, kasa: -0.4 } }, { t: 'Szukać przyjaciół', o: 'relacje z Francją, Wielką Brytanią i Rosją +12', zrob: (s, n) => { for (const x of ['220', '200', '365']) if (zyje(s, x)) Z.zmienRelacje(s, n, x, 12); } }, { t: 'Oszczędzać', e: { kasa: 1 } }] },
      ultimatum: { ikona: '✉️', t: 'Czterdzieści osiem godzin', tekst: 'Koperta ma dziesięć punktów i termin. Dziewięć da się przyjąć. O dziesiąty chodziło od początku.', o: [
        { t: 'Przyjąć dziewięć', e: { rel: { swiat: 6 } }, o: 'świat widzi, kto chce wojny' }, { t: 'Odrzucić wszystko', e: { pop: 1.4, dosw: 4 } }, { t: 'Prosić o tydzień', o: 'wróg uderzy z mniejszą siłą', zrob: (s, n) => { W.dodajUlamek(s.narody[WROG[n][0]], 'wojsko', -0.8); } }] },
      tyfus: { ikona: '🏥', t: 'Choroba w obozach', tekst: 'Tyfus zabija szybciej niż karabiny. Lekarzy jest mniej niż miast.', o: [
        { t: 'Wezwać zagraniczne szpitale', e: { kasa: -0.6, pop: 0.6, rel: { swiat: 2 } } }, { t: 'Zamknąć miasta', e: { pop: -0.8, kasa: -0.3 } }, { t: 'Leczyć tylko wojsko', e: { pop: -1.4, dosw: 4 } }] },
      odwrot: { ikona: '🥾', t: 'Droga przez góry', tekst: 'Sztab proponuje odwrót przez góry nad morze, gdzie czekają statki sojuszników.', o: [
        { t: 'Zostać i bronić', o: 'siła wojska +10% przez 3 tury', e: { pop: 0.6 }, zrob: s => { Z.modMisji(s, 'Obrona do końca', { sila: 0.1 }, 3); } }, { t: 'Odwrót', o: 'statki przywożą sprzęt: +8 dział, +6 samolotów', e: { zol: -1, pop: -0.6 }, zrob: (s, n) => { W.dodajSprzet(s.narody[n], 'm109', 8); W.dodajSprzet(s.narody[n], 'f16', 6); } }, { t: 'Tajne rozmowy z drugim sąsiadem', o: 'drugi sąsiad, jeśli walczy, kończy wojnę', e: { kasa: -1 }, zrob: (s, n, m) => { m.d.neut = 1; const b = WROG[n][1]; if (Z.wWojnie(s, n, b)) { pokoj(s, n, b); return 'Druga armia wraca do domu.'; } return 'Obietnica na piśmie.'; } }] },
      front: { ikona: '🎖️', t: 'Nowy front sojuszników', tekst: 'Sojusznicy lądują w sąsiednim porcie i pytają, czy pójdziecie razem.', o: [
        { t: 'Natarcie', o: 'siła wojska +14% przez 3 tury', e: { zol: -0.6 }, zrob: s => { Z.modMisji(s, 'Wspólne natarcie', { sila: 0.14 }, 3); } }, { t: 'Oddać im odcinek', e: { zol: 0.6, pop: 0.4 } }] },
      pokoj: { ikona: '🕊️', t: 'Rok ostatni', tekst: 'Wielcy są zmęczeni. Ktoś pyta, jak ma wyglądać mapa po wojnie.', o: [
        { t: 'Zażądać miejsca przy stole', e: { rel: { swiat: 4 }, pop: 0.8 } }, { t: 'Pożyczka na odbudowę', e: { kasa: 1.8, pop: -0.3 } }] }
    }
  });

  // =============================================================================================================================
  //  6. Imperium na krawędzi
  // =============================================================================================================================
  const NAR = { weg: { nazwa: 'Węgrzy', t: '300-3' }, cze: { nazwa: 'Czesi i Słowacy', t: '300' }, slo: { nazwa: 'Słowianie południowi', t: '300-4' }, gal: { nazwa: 'Polacy i Ukraińcy', t: '300-2' } };
  const NAR_KOD = { weg: '310', cze: '315', slo: '345', gal: '290' };
  const nst = (m, v) => { for (const k in NAR) if (!m.d.odp.includes(k)) m.d.z[k] = ogr(zaokr(m.d.z[k] + (typeof v === 'number' ? v : v[k] || 0)), 0, 100); };
  const autonomia = k => ({ ikona: '📜', nazwa: `Autonomia: ${NAR[k].nazwa}`, opis: `zadowolenie +22, u pozostałych −4${k === 'weg' ? '' : ' (Węgrzy −9)'}; raz dla narodu`, koszt: 14, blad: (s, n, m) => (m.d.odp.includes(k) ? 'Ten naród już odszedł.' : m.d.aut[k] ? 'Autonomia już nadana.' : m.d.autR === s.runda ? 'Jedna autonomia na turę.' : null), zrob(s, n, m) { m.d.aut[k] = 1; m.d.autR = s.runda; nst(m, k === 'weg' ? { weg: 22, cze: -4, slo: -4, gal: -4 } : Object.assign({ weg: -9, cze: -4, slo: -4, gal: -4 }, { [k]: 22 })); return `${NAR[k].nazwa}: własny sejm i własne szkoły.`; } });
  dodaj('imperium', {
    nazwa: 'Imperium na krawędzi', ikona: '🦅', scenariusz: '1914h', kraje: ['300'], limit: 28,
    opis: 'Rok 1914. Cztery wielkie ziemie, jedenaście języków i jeden cesarz, który pamięta wszystkich.',
    cel: 'Utrzymaj w całości wszystkie cztery ziemie do końca 1920 roku. Możesz stracić najwyżej jedną.', trudne: 'Zadowolenie narodów spada co turę, a wojna przyspiesza spadek. Naród poniżej 15 odchodzi.',
    medale: ['tracisz najwyżej jedną ziemię', 'wszystkie ziemie', 'wszystkie ziemie i zadowolenie każdego narodu od 45'],
    start(s, n, m) { m.d = { z: { weg: 62, cze: 48, slo: 40, gal: 46 }, aut: {}, odp: [], nis: {} }; const N = s.narody[n]; W.dodajUlamek(N, 'wojsko', 0.8); W.dodajSprzet(N, 'm109', 14); W.dodajSprzet(N, 'himars', 3); },
    wyd: [[2, s => Z.pokazScene(s, 'sarajewo')], [5, s => Z.pokazScene(s, 'rozkazy')], [9, s => Z.pokazScene(s, 'chleb')], [12, s => Z.pokazScene(s, 'cesarz')], [16, s => Z.pokazScene(s, 'manifest')], [20, s => Z.pokazScene(s, 'granice')], [24, s => Z.pokazScene(s, 'federacja')]],
    runda(s, n, m) {
      const L = P(m).sila, w = Z.wrogowie(s, n).length, pop = s.narody[n].d.stabilnosc, d = -1.5 * L - (w ? 0.9 * L + 0.4 * (w - 1) : 0) + (pop >= 4 ? 0.8 : pop < 0 ? -1 : 0) + (m.d.fed ? 1.2 : 0); nst(m, d);
      for (const k in NAR) {
        if (m.d.odp.includes(k)) continue; const t = NAR[k].t;
        if (m.d.z[k] < 15) { m.d.nis[k] = (m.d.nis[k] || 0) + 1; rap(s, `✊ ⚠ ${NAR[k].nazwa}: ulice są pełne (${Math.round(m.d.z[k])} ze 100).`); if (m.d.nis[k] >= 2) odejscie(s, n, m, k, t); } else m.d.nis[k] = 0;
      }
    },
    porazka: (s, n, m) => (Z.patron(s, n) ? 'Cesarz podpisuje cudze warunki.' : ziemie(s, n) < 3 ? 'Imperium rozpadło się na części.' : null),
    czesci: (s, n, m) => Object.entries(NAR).map(([k, X]) => ({ opis: X.nazwa, jest: m.d.z[k], cel: 45, pas: m.d.odp.includes(k) ? 0 : m.d.z[k] / 100, ok: !m.d.odp.includes(k), t: m.d.odp.includes(k) ? 'odeszli' : `${Math.round(m.d.z[k])} / 100`, zle: m.d.z[k] < 25 })).concat({ opis: 'Ziemie', jest: ziemie(s, n), cel: 4, ok: ziemie(s, n) >= 3, t: `${ziemie(s, n)} / 4` }),
    ok: (s, n) => ziemie(s, n) >= 3 && !Z.patron(s, n), medal: (s, n, m) => (ziemie(s, n) < 4 ? 1 : Object.values(m.d.z).every(x => x >= 45) ? 3 : 2),
    final: 'Orkiestra gra hymn w jedenastu językach. Prawie równo.',
    dzialania: Object.assign(Object.fromEntries(Object.keys(NAR).map(k => ['aut_' + k, autonomia(k)])), {
      dary: { ikona: '🚂', nazwa: 'Kolej, szkoły i szpitale', opis: 'zadowolenie wszystkich narodów +5', koszt: 16, blad: (s, n, m) => (m.d.dar && s.runda - m.d.dar < 2 ? 'Raz na 2 tury.' : null), zrob(s, n, m) { m.d.dar = s.runda; nst(m, 5); return 'Przecinanie wstęg w czterech stolicach.'; } },
      garnizon: { ikona: '🪖', nazwa: 'Garnizony w miastach', opis: 'naród najbliżej wyjścia nie odejdzie przez 3 tury, zadowolenie wszystkich −3', koszt: 9, blad: (s, n, m) => (m.d.gar && s.runda - m.d.gar < 3 ? 'Garnizony już stoją.' : null), zrob(s, n, m) { m.d.gar = s.runda; nst(m, -3); const k = Object.keys(NAR).filter(x => !m.d.odp.includes(x)).sort((a, b) => m.d.z[a] - m.d.z[b])[0]; m.d.nis[k] = -3; return `${NAR[k].nazwa}: patrole na rogach.`; } }
    }),
    sceny: {
      start: { ikona: '🦅', t: 'Poranna audiencja', tekst: 'Cesarz wstaje o czwartej i przyjmuje czterech delegatów. Każdy zaczyna od słowa „nareszcie”.', o: [
        { t: 'Obiecać reformy wszystkim', o: 'narody +6', e: { kasa: -0.5 }, zrob: (s, n, m) => { nst(m, 6); } }, { t: 'Postawić na Węgrów', o: 'Węgrzy +16, pozostali −3', zrob: (s, n, m) => { nst(m, { weg: 16, cze: -3, slo: -3, gal: -3 }); } }, { t: 'Postawić na armię', o: 'narody −3', e: { zol: 1, dosw: 8 }, zrob: (s, n, m) => { nst(m, -3); } }] },
      sarajewo: { ikona: '💥', t: 'Strzały w Sarajewie', tekst: 'Następca tronu nie żyje. Sztab ma gotowy plan wojny, a poczta czeka na ultimatum.', o: [
        { t: 'Wojna z Serbią', o: 'zaczyna się wojna, Słowianie południowi −10, Węgrzy +4', e: { pop: 0.8 }, zrob: (s, n, m) => { nst(m, { slo: -10, weg: 4 }); wojna(s, n, '340'); return 'Pociągi z wojskiem jadą na południe.'; } }, { t: 'Śledztwo i pogrzeb', o: 'Słowianie południowi +8', e: { pop: -1, gr: { woj: -10 } }, zrob: (s, n, m) => { nst(m, { slo: 8, gal: 2, cze: 2 }); return 'Świat oddycha. Sztab nie.'; } }, { t: 'Odszkodowanie zamiast wojny', o: 'Węgrzy −4', e: { kasa: 0.8, gr: { woj: -5 } }, zrob: (s, n, m) => { nst(m, { weg: -4 }); } }] },
      rozkazy: { ikona: '🗣️', t: 'Rozkaz w jednym języku', tekst: 'Pułk nie wykonał rozkazu, bo go nie zrozumiał. Oficer mówił tylko po niemiecku.', o: [
        { t: 'Rozkazy w języku pułku', o: 'narody +5', e: { gr: { woj: -6 } }, zrob: (s, n, m) => { nst(m, 5); } }, { t: 'Kursy niemieckiego', o: 'narody −4', e: { dosw: 5 }, zrob: (s, n, m) => { nst(m, -4); } }] },
      chleb: { ikona: '🍞', t: 'Kolejki po chleb', tekst: 'W stolicy brakuje mąki, a w Budapeszcie jest jej dość. Pociąg z mąką stoi na granicy obu części kraju.', o: [
        { t: 'Zarekwirować', o: 'Węgrzy −12, pozostali +3', zrob: (s, n, m) => { nst(m, { weg: -12, cze: 3, slo: 3, gal: 3 }); } }, { t: 'Zapłacić', e: { kasa: -0.8 }, o: 'Węgrzy +4', zrob: (s, n, m) => { nst(m, { weg: 4 }); } }, { t: 'Kartki na chleb', e: { pop: -0.8 }, o: 'narody −3', zrob: (s, n, m) => { nst(m, -3); } }] },
      cesarz: { ikona: '🕯️', t: 'Umiera stary cesarz', tekst: 'Rządził dłużej, niż większość poddanych żyje. Następca ma dwadzieścia dziewięć lat i chce pokoju.', o: [
        { t: 'Koronacja w czterech miastach', o: 'narody +7', e: { kasa: -1 }, zrob: (s, n, m) => { nst(m, 7); } }, { t: 'Tajne rozmowy o pokoju', o: 'kończy jedną wojnę, relacje z Niemcami −20', zrob: (s, n) => { const w = Z.wrogowie(s, n)[0]; Z.zmienRelacje(s, n, '255', -20); if (w) { pokoj(s, n, w); return `Koniec wojny: ${naz(s, w)}.`; } return 'Nie ma z kim, bo nie ma wojny.'; } }, { t: 'Skromna uroczystość', e: { kasa: 0.3 }, o: 'narody −2', zrob: (s, n, m) => { nst(m, -2); } }] },
      manifest: { ikona: '📰', t: 'Komitety za granicą', tekst: 'W Paryżu i Londynie działają komitety, które mają już gotowe flagi, hymny i ministrów.', o: [
        { t: 'Zaprosić ich do domu', o: 'Czesi i Słowacy +10, Polacy i Ukraińcy +8', e: { kasa: -0.4, gr: { woj: -6 } }, zrob: (s, n, m) => { nst(m, { cze: 10, gal: 8 }); } }, { t: 'Aresztować rodziny', o: 'narody −8', e: { rel: { swiat: -6 } }, zrob: (s, n, m) => { nst(m, -8); } }, { t: 'Własna gazeta w ich językach', o: 'narody +3', e: { kasa: -0.3 }, zrob: (s, n, m) => { nst(m, 3); } }] },
      granice: { ikona: '🗺️', t: 'Sąsiedzi mają apetyt', tekst: 'Trzech sąsiadów pyta, czy nie zostało czegoś do wzięcia.', o: [
        { t: 'Manewry na granicy', e: { kasa: -0.6, dosw: 8 } }, { t: 'Umowy handlowe', e: { rel: { sasiedzi: 10 }, kasa: 0.3 } }] },
      federacja: { ikona: '🏛️', t: 'Plan federacji', tekst: 'Na biurku leży plan: jedno państwo, cztery sejmy, wspólna armia i wspólna waluta.', o: [
        { t: 'Podpisać', o: 'narody +8, a zadowolenie spada wolniej', e: { kasa: -1.2, gr: { woj: -8 } }, zrob: (s, n, m) => { m.d.fed = 1; nst(m, 8); return 'Nowa flaga ma cztery pola i jest trochę za długa.'; } }, { t: 'Odłożyć', o: 'narody −6', zrob: (s, n, m) => { nst(m, -6); } }] }
    }
  });
  const ziemie = (s, n) => Object.values(NAR).filter(X => s.t[X.t] && s.t[X.t].w === n).length;
  // naród odchodzi: ziemia przechodzi do nowego państwa; stolica (Austria i Czechy) zostaje, ale z mniejszym poparciem i dochodem
  function odejscie(s, n, m, k, t) {
    m.d.odp.push(k); const N = s.narody[n];
    if (t === N.stolica) { m.d.odp.pop(); m.d.z[k] = 30; W.dodajUlamek(N, 'stabilnosc', -2); W.dodajUlamek(N, 'wojsko', -1); Z.modMisji(s, 'Strajki w Czechach', { pkb: -0.08 }, 6); rap(s, '✊ Czechy stają: strajk generalny, PKB −8% przez 6 tur.'); return; }
    const kto = [NAR_KOD[k]].concat(Z.sasiedniNarody(s, n)).find(x => zyje(s, x) && x !== n && Object.keys(M_sas(s, t)).some(y => s.t[y] && s.t[y].w === x)) || Z.sasiedniNarody(s, n)[0];
    if (kto && s.t[t].w === n) { W.zmienWlasciciela(s, t, kto); rap(s, `✊ ${NAR[k].nazwa} odchodzą. ${Z.nazwaT(s, t)}: teraz ${naz(s, kto)}.`); wpis(s, `✊ ${NAR[k].nazwa} zrywają z cesarzem.`, 'wazne', [n]); }
  }
  const M_sas = (s, t) => (Z.scen(s).terytoria[t] || {}).sas || {};

  // =============================================================================================================================
  //  7. Cud gospodarczy
  // =============================================================================================================================
  const CEL_PKB = { latwy: 5, sredni: 3, trudny: 3, legenda: 2 }, KTORE = { 2: 'dwójce', 3: 'trójce', 5: 'piątce' };
  const miejsce = (s, n) => { const p = Z.swiat(s).pkb, ja = Z.podatki(s, n).podstawa; return 1 + Object.keys(p).filter(x => x !== n && zyje(s, x) && p[x] > ja).length; };
  const armia = (s, n) => Z.zolnierze(s.narody[n]), LIM = m => ({ zol: 200, spr: 60 / P(m).sila });
  dodaj('cud', {
    nazwa: 'Cud gospodarczy', ikona: '🏭', scenariusz: '1945h', kraje: ['740'], limit: 35,
    opis: 'Rok 1945. Miasta w gruzach, konstytucja bez armii i naród, który umie pracować.', cel: poz => `Zakończ wyzwanie w pierwszej ${KTORE[CEL_PKB[poz] || 3]} państw świata pod względem PKB.`,
    trudne: 'Armia najwyżej 200 tys. żołnierzy i mało sprzętu. Świat pilnuje, czy dotrzymujesz słowa.', medale: ['cel osiągnięty', 'drugie miejsce PKB', 'pierwsze miejsce PKB'],
    start(s, n, m) { m.d = { zl: 0 }; bezWojny(s, n, null, m); for (const x of ['2']) Z.zmienRelacje(s, n, x, 25); },
    wyd: [[3, s => Z.pokazScene(s, 'ryz')], [8, s => Z.pokazScene(s, 'jakosc')], [13, (s, n) => { Z.pokazScene(s, 'zamowienia'); }], [19, s => Z.pokazScene(s, 'waluta')], [25, s => Z.pokazScene(s, 'pociag')], [30, s => Z.pokazScene(s, 'cla')]],
    runda(s, n, m) {
      const L = LIM(m), za = armia(s, n) > L.zol + 1 || wartosc(s.narody[n], () => true) > L.spr; m.d.zl = za ? m.d.zl + 1 : 0; if (za) { rap(s, `⚠ Armia ponad limit: ${m.d.zl} z 3 tur.`); for (const x of mocni(s, n)) Z.zmienRelacje(s, n, x, -4); }
      // rywale na szczycie też rosną: najbogatsi dostają premię zależną od poziomu
      const top = mocni(s, n).sort((a, b) => Z.swiat(s).pkb[b] - Z.swiat(s).pkb[a]).slice(0, 3); for (const x of top) s.narody[x].skarb = zaokr(s.narody[x].skarb + Math.max(0, Z.podatki(s, x).netto) * 0.12 * P(m).sila);
    },
    porazka: (s, n, m) => (m.d.zl >= 3 ? 'Świat uznał, że znowu się zbroisz. Zamówienia i pożyczki znikają.' : Z.patron(s, n) ? 'Kraj stracił niezależność.' : null),
    czesci: (s, n, m) => { const p = miejsce(s, n), L = LIM(m), c = CEL_PKB[m.poz] || 3; return [{ opis: 'Miejsce w PKB świata', jest: Math.min(1, c / p), cel: 1, ok: p <= c, t: `${p}. (potrzebne ${c}.)` }, { opis: 'Żołnierze', jest: 1, cel: 1, ok: true, t: `${Math.round(armia(s, n))} / ${L.zol} tys.`, zle: armia(s, n) > L.zol }, { opis: 'Sprzęt', jest: 1, cel: 1, ok: true, t: `${Math.round(wartosc(s.narody[n], () => true))} / ${Math.round(L.spr)}`, zle: wartosc(s.narody[n], () => true) > L.spr }]; },
    ok: (s, n, m) => miejsce(s, n) <= (CEL_PKB[m.poz] || 3), medal: (s, n) => Math.max(1, 4 - miejsce(s, n)),
    final: 'Na każdym biurku świata stoi coś, co powstało w twojej fabryce.', zaPozno: 'Gospodarka rośnie, ale inne państwa urosły bardziej.',
    dzialania: {
      ministerstwo: { ikona: '📋', nazwa: 'Plan ministerstwa przemysłu', opis: 'PKB +4% do końca wyzwania; najwyżej 6 razy', koszt: 22, blad: (s, n, m) => ((m.d.pla || 0) >= 6 ? 'Wszystkie branże mają plan.' : m.d.plaR && s.runda - m.d.plaR < 2 ? 'Raz na 2 tury.' : null), zrob(s, n, m) { m.d.pla = (m.d.pla || 0) + 1; m.d.plaR = s.runda; Z.modMisji(s, 'Plan przemysłu', { pkb: 0.04 }); return `Branże z planem: ${m.d.pla} z 6.`; } },
      misja: { ikona: '✈️', nazwa: 'Misja handlowa', opis: 'relacje ze wszystkimi mocarstwami +5', koszt: 8, blad: (s, n, m) => (m.d.mis === s.runda ? 'Raz na turę.' : null), zrob(s, n, m) { m.d.mis = s.runda; for (const x of mocni(s, n)) Z.zmienRelacje(s, n, x, 5); return 'Walizka próbek i słownik.'; } }
    },
    sceny: {
      start: { ikona: '🏭', t: 'Zero', tekst: 'W stolicy stoi co trzeci dom. Fabryka rowerów pyta, czy może robić motory.', o: [
        { t: 'Najpierw fabryki', o: 'PKB +8%', e: { pop: -0.6 }, zrob: s => { Z.modMisji(s, 'Fabryki przed domami', { pkb: 0.08 }); } }, { t: 'Najpierw domy', e: { pop: 1.6 }, o: 'przyrost ludności +15%', zrob: s => { Z.modMisji(s, 'Domy przed fabrykami', { ludnosc: 0.15 }); } }, { t: 'Najpierw szkoły', e: { nauka: 1.2 } }] },
      ryz: { ikona: '🌾', t: 'Reforma rolna', tekst: 'Rolnicy uprawiają cudzą ziemię od pokoleń. Można ją wykupić i podzielić.', o: [
        { t: 'Podzielić ziemię', e: { kasa: -0.6, gr: { wie: 18, biz: -8 }, pop: 0.6 } }, { t: 'Zostawić', e: { gr: { wie: -10, biz: 6 } } }] },
      jakosc: { ikona: '🔍', t: 'Wykład o jakości', tekst: 'Zagraniczny statystyk mówi, że jakość jest tańsza niż poprawki. W domu nikt go nie słuchał.', o: [
        { t: 'Wprowadzić w każdej fabryce', o: 'PKB +7%', e: { kasa: -0.7 }, zrob: s => { Z.modMisji(s, 'Jakość', { pkb: 0.07 }); } }, { t: 'Tylko w kilku', o: 'PKB +3%', zrob: s => { Z.modMisji(s, 'Jakość w kilku fabrykach', { pkb: 0.03 }); } }] },
      zamowienia: { ikona: '🚚', t: 'Zamówienia z frontu', tekst: 'Za morzem trwa wojna. Obca armia płaci gotówką za ciężarówki i mundury.', o: [
        { t: 'Przyjąć', e: { kasa: 2.4, rel: { swiat: -2 } } }, { t: 'Tylko lekarstwa i żywność', e: { kasa: 1.2, pop: 0.4, rel: { swiat: 2 } } }, { t: 'Odmówić', e: { pop: 1, rel: { swiat: 3 } } }] },
      waluta: { ikona: '💴', t: 'Tania waluta', tekst: 'Tani pieniądz pomaga eksportowi. Sąsiedzi mówią, że trochę za bardzo.', o: [
        { t: 'Trzymać tanią', o: 'PKB +7%', e: { rel: { swiat: -5 } }, zrob: s => { Z.modMisji(s, 'Tania waluta', { pkb: 0.07 }); } }, { t: 'Wzmocnić', e: { rel: { swiat: 5 }, pop: 0.8 } }] },
      pociag: { ikona: '🚄', t: 'Najszybszy pociąg świata', tekst: 'Inżynierowie obiecują pięćset kilometrów w trzy godziny. Bank mówi, że to szaleństwo.', o: [
        { t: 'Budować', o: 'PKB +9%', e: { kasa: -2, pop: 0.8 }, zrob: s => { Z.modMisji(s, 'Szybka kolej', { pkb: 0.09 }); } }, { t: 'Zostać przy zwykłym', e: { kasa: 0.4 } }] },
      cla: { ikona: '📦', t: 'Świat stawia cła', tekst: 'Twoje towary są tańsze i lepsze. Politycy za morzem nazywają to nieuczciwością.', o: [
        { t: 'Fabryki za granicą', o: 'PKB firm zagranicznych +25%', e: { kasa: -0.8, rel: { swiat: 4 } }, zrob: s => { Z.modMisji(s, 'Fabryki za granicą', { zagranica: 0.25 }); } }, { t: 'Własne cła', e: { rel: { swiat: -6 }, kasa: 0.8 } }, { t: 'Dobrowolny limit', e: { rel: { swiat: 8 }, kasa: -0.4 } }] }
    }
  });

  // =============================================================================================================================
  //  8. Żelazna kurtyna
  // =============================================================================================================================
  const STREFY = { 365: ['265', '310', '315', '355', '360', '730', '339', '375'], 2: ['260', '211', '210', '385', '390', '212', '350', '395'] };
  dodaj('kurtyna', {
    nazwa: 'Żelazna kurtyna', ikona: '🧱', scenariusz: '1945h', kraje: ['2', '365'], limit: 30,
    opis: 'Rok 1945. Wojna się skończyła, a świat dzieli się na dwie części.', cel: 'Po ostatniej turze miej w swojej strefie więcej krajów niż rywal, bez wojny między wami.',
    trudne: 'Rywal co kilka tur zdobywa kolejny kraj. Kraj wypada z twojej strefy, gdy rywal ma w nim 35% wpływów. Atak na kraj z jego strefy oznacza wojnę i koniec.', medale: ['więcej krajów niż rywal', '1,5 raza więcej', '2 razy więcej'],
    start(s, n, m) { m.d = { r: drugi(n, '2', '365'), kr: {} }; bezWojny(s, n, null, m); for (const x of ['2', '365']) { m.d.kr[x] = STREFY[x].filter(k => Z.malyKraj(s, k)); for (const k of m.d.kr[x]) WP.zmien(s, k, x, 56); } },
    wyd: [[4, s => Z.pokazScene(s, 'mowa')], [7, s => Z.pokazScene(s, 'odbudowa')], [11, s => Z.pokazScene(s, 'miasto')], [16, s => Z.pokazScene(s, 'azja')], [21, s => Z.pokazScene(s, 'uchodzcy')], [26, s => Z.pokazScene(s, 'wybory')]],
    runda(s, n, m) {
      const r = m.d.r, L = P(m).sila; if (!zyje(s, r)) return; if (Z.wWojnie(s, n, r) && Z.turaMisji(s) < 3) pokoj(s, n, r);
      // kraj, który trafił do strefy, zostaje w niej, dopóki druga strona nie zdobędzie tam 35% wpływów (strefy trzymają się same)
      for (const x of [n, r]) for (const k of m.d.kr[x]) for (const [o, w] of Object.entries((s.wp.k[k] || { u: {} }).u)) if (o !== n && o !== r && w > 15) WP.zmien(s, k, o, 15 - w);   // reszta świata stoi z boku
      for (const x of [n, r]) { const y = x === n ? r : n; m.d.kr[x] = [...new Set(m.d.kr[x].concat(Z.strefa(s, x)))].filter(k => Z.malyKraj(s, k) && !(Z.wplyw(s, k, y) >= 35 && Z.wplyw(s, k, x) < 50) && !(Z.wplyw(s, k, y) >= 50)); for (const k of m.d.kr[x]) { const w = Z.wplyw(s, k, x); if (w < 54) WP.zmien(s, k, x, 54 - w); } }
      // rywal pracuje nad jednym krajem naraz: tam, gdzie ma już najwięcej; na „Trudnym” i „Legendzie” wybiera też twoje najsłabsze kraje
      const twoje = new Set(m.d.kr[n]), l = Object.keys(s.narody).filter(k => Z.malyKraj(s, k) && !m.d.kr[r].includes(k) && (L > 1 || !twoje.has(k))).sort((a, b) => (Z.wplyw(s, b, r) - Z.wplyw(s, a, r)) || (WP.skrot(s, a, 'kur') - WP.skrot(s, b, 'kur')) || (a < b ? -1 : 1));
      if (l[0]) WP.zmien(s, l[0], r, 13 * L);
    },
    porazka: (s, n, m) => (Z.wWojnie(s, n, m.d.r) ? 'Zimna wojna zmieniła się w prawdziwą.' : Z.patron(s, n) ? 'Twoje państwo samo trafiło do cudzej strefy.' : null),
    czesci: (s, n, m) => { const a = sfera(s, n), b = sfera(s, m.d.r); return [{ opis: 'Twoja strefa', jest: a, cel: b + 1, ok: a > b, t: `${a} ${kraje(a)}` }, { opis: `Strefa rywala (${naz(s, m.d.r)})`, jest: b, cel: b, ok: true, t: `${b} ${kraje(b)}`, zle: b >= a }]; },
    ok: (s, n, m) => sfera(s, n) > sfera(s, m.d.r), medal: (s, n, m) => { const a = sfera(s, n), b = Math.max(1, sfera(s, m.d.r)); return a >= 2 * b ? 3 : a >= 1.5 * b ? 2 : 1; },
    final: 'Kurtyna stoi. Po twojej stronie jest głośniej i jaśniej.', zaPozno: 'Rywal ma po swojej stronie więcej krajów.',
    dzialania: {
      plan: { ikona: '💵', nazwa: 'Plan odbudowy', opis: 'wpływy +9% w pięciu krajach, w których masz najwięcej poniżej progu strefy', koszt: 22, blad: (s, n, m) => (m.d.pla && s.runda - m.d.pla < 3 ? 'Raz na 3 tury.' : null), zrob(s, n, m) { m.d.pla = s.runda; const p = Z.ZASADY.wplywy.progi.strefa, l = Object.keys(s.narody).filter(k => Z.malyKraj(s, k) && Z.wplyw(s, k, n) < p).sort((a, b) => Z.wplyw(s, b, n) - Z.wplyw(s, a, n) || (a < b ? -1 : 1)).slice(0, 5); for (const k of l) WP.zmien(s, k, n, 9); return `Pomoc dostają: ${l.map(k => naz(s, k)).join(', ')}.`; } },
      radio: { ikona: '📻', nazwa: 'Radio za kurtynę', opis: 'wpływy rywala −8% w trzech krajach jego strefy', koszt: 16, blad: (s, n, m) => (m.d.rad && s.runda - m.d.rad < 3 ? 'Raz na 3 tury.' : null), zrob(s, n, m) { m.d.rad = s.runda; const l = Z.strefa(s, m.d.r).sort((a, b) => Z.wplyw(s, a, m.d.r) - Z.wplyw(s, b, m.d.r) || (a < b ? -1 : 1)).slice(0, 3); for (const k of l) WP.zmien(s, k, m.d.r, -8); return l.length ? `Słuchają: ${l.map(k => naz(s, k)).join(', ')}.` : 'Rywal nie ma jeszcze strefy.'; } },
      mur: { ikona: '🧱', nazwa: 'Zamknij granicę', opis: 'twoje wpływy w strefie nie spadną poniżej progu przez 3 tury, poparcie −2%', koszt: 12, blad: (s, n, m) => (m.d.mur >= s.runda ? 'Granica jest już zamknięta.' : null), zrob(s, n, m) { m.d.mur = s.runda + 3; W.dodajUlamek(s.narody[n], 'stabilnosc', -0.4); m.d.murL = Z.strefa(s, n).slice(); return `Pilnowane kraje: ${m.d.murL.length}.`; } }
    },
    sceny: {
      start: { ikona: '🧱', t: 'Dwie mapy', tekst: 'Na konferencji ktoś rysuje na serwetce procenty: tu ty, tam oni. Serwetka trafia do sejfu.', o: [
        { t: 'Pieniądze dla sojuszników', e: { kasa: -0.8, wpl: 6 } }, { t: 'Ludzie w ministerstwach', e: { wpl: 3 }, o: 'wpływy rywala −4% w trzech jego krajach', zrob: (s, n, m) => { for (const k of Z.strefa(s, m.d.r).slice(0, 3)) WP.zmien(s, k, m.d.r, -4); } }, { t: 'Zatrzymać pieniądze w domu', e: { kasa: 1.2, pop: 0.6 } }] },
      mowa: { ikona: '🎙️', t: 'Słowa o kurtynie', tekst: 'Ktoś mówi publicznie to, co wszyscy myślą. Gazety mają nowe słowo.', o: [
        { t: 'Poprzeć', e: { wpl: 2, rel: { swiat: -2 } } }, { t: 'Zaprzeczyć', e: { rel: { swiat: 4 }, wpl: -1 } }] },
      odbudowa: { ikona: '🏗️', t: 'Rachunek za odbudowę', tekst: 'Szesnaście krajów przysyła listę potrzeb. Lista ma czterysta stron.', o: [
        { t: 'Zapłacić', e: { kasa: -2, wpl: 9 } }, { t: 'Pożyczyć', e: { kasa: -0.8, wpl: 4 } }, { t: 'Odesłać', e: { wpl: -3, kasa: 0.4 } }] },
      miasto: { ikona: '✈️', t: 'Zablokowane miasto', tekst: 'Drogi do podzielonego miasta są zamknięte. Zostało niebo.', o: [
        { t: 'Most powietrzny', o: 'wpływy rywala −6% w trzech krajach', e: { kasa: -1, pop: 1 }, zrob: (s, n, m) => { for (const k of Z.strefa(s, m.d.r).slice(0, 3)) WP.zmien(s, k, m.d.r, -6); } }, { t: 'Rozmowy', e: { rel: { swiat: 2 }, wpl: -1 } }, { t: 'Odpuścić', e: { wpl: -4, kasa: 0.4 } }] },
      azja: { ikona: '🌏', t: 'Półwysep w ogniu', tekst: 'Na dalekim półwyspie zaczyna się wojna. Obie strony mówią, że bronią pokoju.', o: [
        { t: 'Wysłać wojsko', e: { zol: -1.5, wpl: 4, dosw: 12 } }, { t: 'Wysłać broń', e: { kasa: -0.9, wpl: 2 } }, { t: 'Nie wtrącać się', e: { pop: 0.8, wpl: -3 } }] },
      uchodzcy: { ikona: '🧳', t: 'Ludzie przechodzą na drugą stronę', tekst: 'Co noc ktoś przepływa rzekę. Najczęściej lekarze i inżynierowie.', o: [
        { t: 'Przyjmować', e: { nauka: 0.8, kasa: -0.4 } }, { t: 'Otworzyć szkoły i kliniki na miejscu', e: { kasa: -0.9, wpl: 4 } }, { t: 'Zawracać', e: { pop: -0.6, wpl: -2 } }] },
      wybory: { ikona: '🗳️', t: 'Wybory po obu stronach', tekst: 'W sześciu krajach zbliżają się wybory. W trzech wynik jest już wydrukowany.', o: [
        { t: 'Wesprzeć swoich', e: { kasa: -1.2, wpl: 6 } }, { t: 'Podważyć cudze', o: 'wpływy rywala −7% w czterech krajach, relacje ze wszystkimi −3', e: { rel: { swiat: -3 } }, zrob: (s, n, m) => { for (const k of Z.strefa(s, m.d.r).slice(0, 4)) WP.zmien(s, k, m.d.r, -7); } }] }
    }
  });
  const sfera = (s, n) => Z.strefa(s, n).length + Z.satelityNarodu(s, n).filter(k => Z.malyKraj(s, k) && !Z.strefa(s, n).includes(k)).length;
  // zamknięta granica: pilnowane kraje nie wypadają ze strefy
  Z.haki.runda.push(s => { const m = s.misja; if (!m || m.id !== 'kurtyna' || !(m.d.mur >= s.runda)) return; const p = Z.ZASADY.wplywy.progi.strefa; for (const k of m.d.murL || []) { const w = Z.wplyw(s, k, m.n); if (Z.malyKraj(s, k) && w < p) WP.zmien(s, k, m.n, p - w + 0.5); } });

  Z.WYZWANIA = ['wyscig', 'ksiezyc', 'trzynascie', 'wrzesien', 'maly', 'imperium', 'cud', 'kurtyna'];
})(typeof window !== 'undefined' ? window : globalThis);
