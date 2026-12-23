// ============================================================================
//  MOCARSTWA – walka o wpływy, etap 5: wojsko bez otwartej wojny
//  wojna zastępcza i podział kraju, kryzys między mocarstwami (ustąp / podbij), misje pokojowe, jedyna baza, najemnicy, pokaz siły, strefa zakazu lotów
//  Stan kraju: woj { a, b, post −100…100 (dodatni = wygrywa a), od }, pod { a, b, do }, zak { n, do }, mis { mocarstwo: tura końca }, baza { n };
//  stan.wp.kryzysy = [{ id, k, a, b, st (ile razy podbito), ruch (kto odpowiada), do }]
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, R = Z.ZASADY.wplywy, D = WP.dane, { zaokr, ogr, wpis, los } = W;
  const S = R.wojsko = {
    zastepcza: { min: 20, wsparcie: 20, najemnicy: 12, losowo: 5, czas: 8, wygrana: 20, przegrana: 0.6 },
    podzial: { czas: 12, udzial: 45, razy: 0.5 },
    kryzys: { od: 4, min: 25, podbicia: 3, koszt: 14, czas: 2, strata: 30, zysk: 15, relacje: 10 },
    misja: { czas: 4, stale: 1.5, ryzyko: 0.25, straty: 0.3 }, najemnicy: { strata: 9, wykrycie: 0.3, relacje: 12 },
    pokaz: { nacisk: 10, relacje: 3 }, zakaz: { czas: 4, zastepcza: 6 }, baza: { strata: 6 }
  };
  const naz = (stan, n) => stan.narody[n].nazwa;
  const lotnictwo = N => Object.entries(N.sprzet || {}).some(([t, q]) => q > 0 && Z.SPRZET[t] && Z.SPRZET[t].kat === 'lotnictwo');
  Z.wojnaZastepcza = (stan, k) => D(stan, k).woj || null;
  const strona = (stan, n, k) => { const w = D(stan, k).woj; return !w ? 0 : w.a === n ? 1 : w.b === n ? -1 : 0; };
  const pchnij = (stan, k, n, ile) => { const w = WP.kraj(stan, k).woj; w.post = ogr(zaokr(w.post + ile * strona(stan, n, k)), -100, 100); };
  // mocarstwa, między którymi może wybuchnąć wojna (żadnych sojuszy, paktów ani zależności)
  const wolneRece = (stan, a, b) => !Z.wSojuszu(stan, a, b) && !Z.zalezne(stan, a, b) && !Z.pakt(stan, a, b) && !Z.wWojnie(stan, a, b);

  Object.assign(WP.akcje, {
    pokaz: { nazwa: 'Pokaz siły', ikona: '🚢', grupa: 'wojsko', prog: 0, koszt: 6, zysk: 3, przerwa: 3, bezNacisku: true, opis: `flota u wybrzeży albo manewry przy granicy; nacisk +${S.pokaz.nacisk}`,
      blad: (stan, n, k) => (Z.sasiedniNarody(stan, n).includes(k) || (Z.maMorze(stan, k) && Z.maMorze(stan, n)) ? stan.narody[n].d.wojsko >= 2 ? null : 'Za mało wojska.' : 'Kraj jest za daleko: potrzeba wspólnej granicy albo morza.'),
      zrob: (stan, n, k) => { WP.naciskaj(stan, k, S.pokaz.nacisk); for (const r of WP.rywale(stan, n, k)) WP.urazRywala(stan, n, r, S.pokaz.relacje); } },
    misja: { nazwa: 'Misja pokojowa', ikona: '🪖', grupa: 'wojsko', prog: 0, koszt: 12, zysk: 3, przerwa: S.misja.czas, bezNacisku: true, opis: `tylko w kraju w kryzysie albo z wojną zastępczą: +${W.lb(S.misja.stale)}% co turę przez ${S.misja.czas} tury, ${Math.round(S.misja.ryzyko * 100)}% szans na straty co turę`,
      ukryta: (stan, n, k) => !wKryzysie(stan, k), blad: (stan, n, k) => (!wKryzysie(stan, k) ? 'W kraju jest spokojnie.' : strona(stan, n, k) ? 'Bierzesz udział w tej wojnie.' : null),
      zrob: (stan, n, k) => { const K = WP.kraj(stan, k); K.mis = K.mis || {}; K.mis[n] = stan.runda + S.misja.czas; WP.zapamietaj(stan, k, n, 1); } },
    baza: { nazwa: 'Baza wojskowa', ikona: '🏕️', grupa: 'wojsko', prog: 25, koszt: 32, zysk: 4, przerwa: 6, opis: `jest tylko jedno miejsce: +${W.lb(R.stale.baza)}% co turę i przewaga w wojnie z sąsiadami tego kraju; cudzą bazę wyprzesz, gdy masz 50% i więcej wpływów niż jej właściciel`,
      blad: (stan, n, k) => { const b = D(stan, k).baza; return !b ? null : b.n === n ? 'Masz już tu bazę.' : Z.wplyw(stan, k, n) >= 50 && Z.wplyw(stan, k, n) > Z.wplyw(stan, k, b.n) ? null : `Jedyne miejsce zajmuje: ${naz(stan, b.n)}.`; },
      zrob: (stan, n, k) => { const K = WP.kraj(stan, k), byl = K.baza && K.baza.n; K.baza = { n, od: stan.runda }; if (byl) { WP.zmien(stan, k, byl, -S.baza.strata); WP.urazRywala(stan, n, byl, 8); } WP.oglos(stan, `🌐 Baza wojskowa (${naz(stan, k)}): ${naz(stan, n)}${byl ? `. Wycofuje się ${naz(stan, byl)}` : ''}.`, k, n); } },
    zakazLotow: { nazwa: 'Strefa zakazu lotów', ikona: '✈️', grupa: 'wojsko', prog: 25, koszt: 18, zysk: 2, przerwa: S.zakaz.czas + 2, opis: `przez ${S.zakaz.czas} tury rywale nie prowadzą tu działań wojskowych ani nie wysyłają najemników`,
      blad: (stan, n, k) => { const z = D(stan, k).zak; return z && z.do > stan.runda ? `Strefę pilnuje już: ${naz(stan, z.n)}.` : lotnictwo(stan.narody[n]) ? null : 'Potrzeba samolotów.'; }, zrob: (stan, n, k) => { WP.kraj(stan, k).zak = { n, do: stan.runda + S.zakaz.czas }; } },
    zastepcza: { nazwa: 'Wojna zastępcza', ikona: '⚔️', grupa: 'wojsko', prog: S.zastepcza.min, koszt: 20, zysk: 0, przerwa: 8, rywal: true, wrogie: true, opis: `obie strony wspierają swoich; zwycięzca +${S.zastepcza.wygrana}%, przegrany traci ${Math.round(S.zastepcza.przegrana * 100)}% swoich wpływów; po ${S.zastepcza.czas} turach bez zwycięzcy kraj się dzieli`,
      blad: (stan, n, k, a) => { const r = WP.rywal(stan, n, k, a), K = D(stan, k); return K.woj ? 'Wojna zastępcza już trwa.' : K.pod ? 'Kraj jest podzielony.' : !r || Z.wplyw(stan, k, r) < S.zastepcza.min ? `Rywal musi mieć co najmniej ${S.zastepcza.min}% wpływów.` : Z.patroni(stan, k).length ? 'Kraj jest państwem satelickim.' : null; },
      zrob: (stan, n, k, a) => { const r = WP.rywal(stan, n, k, a); WP.kraj(stan, k).woj = { a: n, b: r, post: S.zastepcza.wsparcie, od: stan.runda }; WP.urazRywala(stan, n, r, 10); napnij(stan, 5); WP.oglos(stan, `🌐 ⚠ Wojna zastępcza: ${naz(stan, k)}. ${naz(stan, n)} przeciw: ${naz(stan, r)}.`, k, n, r); } },
    wesprzyj: { nazwa: 'Wesprzyj swoją stronę', ikona: '🎖️', grupa: 'wojsko', prog: 0, koszt: 13, zysk: 0, przerwa: 1, skala: true, osobno: true, bezNacisku: true, opis: `przesuwa front wojny zastępczej o ${S.zastepcza.wsparcie}`, info: () => `front +${S.zastepcza.wsparcie}`,
      blad: (stan, n, k) => (strona(stan, n, k) ? null : 'Nie bierzesz udziału w tej wojnie.'), zrob: (stan, n, k, a) => { pchnij(stan, k, n, S.zastepcza.wsparcie * R.skala.zysk[[1, 2, 3].includes(+a.skala) ? +a.skala : 1]); W.dodajUlamek(stan.narody[n], 'wojsko', -0.1); return `Front: ${Math.round((100 + WP.kraj(stan, k).woj.post * strona(stan, n, k)) / 2)}% po twojej stronie.`; } },
    najemnicy: { nazwa: 'Najemnicy', ikona: '🥷', grupa: 'tajne', prog: 10, koszt: 15, zysk: 1, przerwa: 3, rywal: true, wrogie: true, opis: `rywal −${S.najemnicy.strata}%, w wojnie zastępczej front +${S.zastepcza.najemnicy}; ${Math.round(S.najemnicy.wykrycie * 100)}% szans na wykrycie`,
      blad: (stan, n, k, a) => (WP.rywal(stan, n, k, a) ? null : 'Nie ma tu rywala.'),
      zrob: (stan, n, k, a) => { const r = WP.rywal(stan, n, k, a), z = -WP.zmien(stan, k, r, -S.najemnicy.strata), w = los(stan) < S.najemnicy.wykrycie; if (strona(stan, n, k)) pchnij(stan, k, n, S.zastepcza.najemnicy); if (w) WP.wpadka(stan, n, r, k, S.najemnicy.relacje, `Wykryto najemników (${naz(stan, k)}). Wysłało ich państwo: ${naz(stan, n)}.`); return `${naz(stan, r)} −${W.lb(z)}%${w ? ', sprawa wyszła na jaw' : ''}.`; } },
    kryzys: { nazwa: 'Kryzys: żądaj wyjścia rywala', ikona: '🚨', grupa: 'wojsko', prog: S.kryzys.min, koszt: 8, zysk: 0, przerwa: 6, rywal: true, wrogie: true, tylkoCzlowiek: true, opis: `rywal ustępuje (−${S.kryzys.strata}%, ty +${S.kryzys.zysk}%) albo podbija stawkę; po ${S.kryzys.podbicia} podbiciach wybucha wojna`,
      blad: (stan, n, k, a) => { const r = WP.rywal(stan, n, k, a); return stan.runda < S.kryzys.od ? `Kryzysy możliwe są od tury ${S.kryzys.od}.` : !r || Z.wplyw(stan, k, r) < S.kryzys.min ? `Rywal musi mieć co najmniej ${S.kryzys.min}% wpływów.` : !wolneRece(stan, n, r) ? 'Łączy was sojusz, pakt albo trwa wojna.' : Z.kryzysy(stan).some(x => x.k === k || (x.a === n && x.b === r) || (x.a === r && x.b === n)) ? 'Trwa już kryzys w tym kraju albo z tym mocarstwem.' : null; },
      zrob: (stan, n, k, a) => { const r = WP.rywal(stan, n, k, a); stan.wp.kryzysy = stan.wp.kryzysy || []; stan.wp.kryzysy.push({ id: stan.nastepneId++, k, a: n, b: r, st: 0, ruch: r, do: stan.runda + S.kryzys.czas }); WP.urazRywala(stan, n, r, S.kryzys.relacje); napnij(stan, 5); wpis(stan, `🌐 ⚠ Kryzys: ${naz(stan, n)} żąda, żeby ${naz(stan, r)} wyszło z kraju: ${naz(stan, k)}.`, 'wazne', [n, r, k]); } }
  });
  function wKryzysie(stan, k) { const z = Z.zdarzenieKraju(stan, k); return !!D(stan, k).woj || !!(z && z.typ === 'kryzys'); }
  function napnij(stan, ile) { if (WP.napnij) WP.napnij(stan, ile); }   // napięcie na świecie – etap 6

  // ---- Kryzys: ustąp albo podbij --------------------------------------------------------------------
  Z.kryzysy = stan => (stan.wp || {}).kryzysy || [];
  Z.cenaPodbicia = (stan, n, x) => zaokr(S.kryzys.koszt * (x.st + 1) * Z.mnoznikCenWplywow(stan, n) * (stan.narody[n].trud || 1));
  function ustap(stan, x) {
    const n = x.ruch, z = n === x.a ? x.b : x.a;
    stan.wp.kryzysy = stan.wp.kryzysy.filter(y => y !== x);
    WP.zmien(stan, x.k, n, -S.kryzys.strata); WP.zmien(stan, x.k, z, S.kryzys.zysk); stan.narody[z].licz.kryzysy = (stan.narody[z].licz.kryzysy || 0) + 1;
    wpis(stan, `🌐 Koniec kryzysu (${naz(stan, x.k)}): ${naz(stan, n)} ustępuje (−${S.kryzys.strata}%), ${naz(stan, z)} +${S.kryzys.zysk}%.`, 'wazne', [n, z, x.k]);
  }
  W.AKCJE.kryzysRuch = function (stan, n, a, N) {
    const x = Z.kryzysy(stan).find(y => String(y.id) === String(a.id));
    if (!x || x.ruch !== n) return { ok: false, blad: 'Nie czeka na ciebie taki kryzys.' };
    const r = n === x.a ? x.b : x.a;
    if (a.co === 'ustap') { ustap(stan, x); return { ok: true, tekst: `Ustępujesz (${naz(stan, x.k)}): −${S.kryzys.strata}% wpływów.` }; }
    if (a.co !== 'podbij') return { ok: false, blad: 'Ustąp albo podbij stawkę.' };
    const c = Z.cenaPodbicia(stan, n, x);
    if (N.skarb < c) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` };
    N.skarb = zaokr(N.skarb - c); x.st++; x.ruch = r; x.do = stan.runda + S.kryzys.czas; Z.zmienRelacje(stan, n, r, -S.kryzys.relacje); napnij(stan, 6);
    if (x.st >= S.kryzys.podbicia) {
      stan.wp.kryzysy = stan.wp.kryzysy.filter(y => y !== x);
      N.casus[r] = Math.max(N.casus[r] || 0, stan.runda + 1);
      wpis(stan, `🌐 ⚠ Nikt nie ustąpił (${naz(stan, x.k)}). Kryzys kończy się wojną: ${naz(stan, n)} – ${naz(stan, r)}.`, 'wazne', [n, r, x.k]);
      if (wolneRece(stan, n, r)) W.wypowiedzWojne(stan, n, r);
      return { ok: true, tekst: `Trzecie podbicie: wojna z państwem ${naz(stan, r)}.` };
    }
    wpis(stan, `🌐 ⚠ Kryzys (${naz(stan, x.k)}): ${naz(stan, n)} podbija stawkę (${x.st} z ${S.kryzys.podbicia}). Odpowiada ${naz(stan, r)}.`, 'wazne', [n, r, x.k]);
    return { ok: true, tekst: `Podbijasz stawkę (${x.st} z ${S.kryzys.podbicia}). Teraz odpowiada ${naz(stan, r)}.` };
  };

  // ---- Stałe wpływy, blokady, punkty za podzielony kraj --------------------------------------------------
  WP.stale.push((stan, k, n) => ((D(stan, k).mis || {})[n] > stan.runda ? ['Misja pokojowa', S.misja.stale] : null));
  WP.blokady.push((stan, n, k, A, co) => { const z = D(stan, k).zak; return z && z.n !== n && z.do > stan.runda && (A.grupa === 'wojsko' || co === 'najemnicy') ? `Strefa zakazu lotów: ${naz(stan, z.n)}.` : null; });
  WP.mnozniki.push((stan, n, k) => (D(stan, k).pod ? ['kraj podzielony', S.podzial.razy] : null));
  const punkty = Z.punktyZaStrefy;   // połowa podzielonego kraju = pół kraju w strefie
  Z.punktyZaStrefy = (stan, n) => zaokr(punkty(stan, n) + (stan.wp ? Object.values(stan.wp.k).filter(K => K.pod && (K.pod.a === n || K.pod.b === n) && (K.u[n] || 0) < R.progi.strefa).length * R.punkty / 2 : 0), 1000);

  // ---- Koniec rundy ------------------------------------------------------------------------------------------
  WP.runda.push((stan, male, moc) => {
    for (const k of male) {
      const K = WP.kraj(stan, k), zly = n => !moc.includes(n) || Z.wWojnie(stan, n, k);
      if (K.zak && (zly(K.zak.n) || K.zak.do <= stan.runda)) delete K.zak;
      if (K.mis) {
        for (const n of Object.keys(K.mis)) {
          if (zly(n) || K.mis[n] <= stan.runda) delete K.mis[n];
          else if (los(stan) < S.misja.ryzyko) { W.dodajUlamek(stan.narody[n], 'wojsko', -S.misja.straty); WP.oglos(stan, `🌐 ⚠ Straty misji pokojowej: ${naz(stan, k)}, wojska: ${naz(stan, n)}.`, k, n); }
        }
        if (!Object.keys(K.mis).length) delete K.mis;
      }
      if (K.woj) {
        const w = K.woj;
        if (zly(w.a) || zly(w.b) || Z.patroni(stan, k).length) delete K.woj;
        else {
          if (Math.abs(w.post) < 100) w.post = ogr(zaokr(w.post + (Z.wplyw(stan, k, w.a) - Z.wplyw(stan, k, w.b)) / 10 + (los(stan) * 2 - 1) * S.zastepcza.losowo + (K.zak ? strona(stan, K.zak.n, k) * S.zakaz.zastepcza : 0)), -100, 100);
          if (Math.abs(w.post) >= 100) {
            const z = w.post > 0 ? w.a : w.b, p = z === w.a ? w.b : w.a; delete K.woj;
            WP.zmien(stan, k, p, -Z.wplyw(stan, k, p) * S.zastepcza.przegrana); WP.zmien(stan, k, z, S.zastepcza.wygrana); WP.nowyPrzywodca(stan, k, z); stan.narody[z].licz.zastepcze = (stan.narody[z].licz.zastepcze || 0) + 1;
            WP.oglos(stan, `🌐 Koniec wojny zastępczej: ${naz(stan, k)}. Wygrywa strona, którą wspiera ${naz(stan, z)}, przegrywa ${naz(stan, p)}.`, k, z, p);
          } else if (stan.runda - w.od >= S.zastepcza.czas) {
            delete K.woj; K.pod = { a: w.a, b: w.b, do: stan.runda + S.podzial.czas }; K.u = { [w.a]: S.podzial.udzial, [w.b]: S.podzial.udzial };
            WP.oglos(stan, `🌐 Podział kraju: ${naz(stan, k)}. Jedna część trzyma z: ${naz(stan, w.a)}, druga z: ${naz(stan, w.b)}.`, k, w.a, w.b);
          }
        }
      }
      if (K.pod && (zly(K.pod.a) || zly(K.pod.b) || K.pod.do <= stan.runda || Z.strefaKraju(stan, k))) { delete K.pod; WP.oglos(stan, `🌐 ${naz(stan, k)} znów jest jednym krajem.`, k); }
    }
    // kryzysy: brak odpowiedzi = ustąpienie; nieaktualne znikają
    for (const x of Z.kryzysy(stan).slice()) {
      if (!moc.includes(x.a) || !moc.includes(x.b) || !male.includes(x.k) || !wolneRece(stan, x.a, x.b)) stan.wp.kryzysy = stan.wp.kryzysy.filter(y => y !== x);
      else if (x.do <= stan.runda) ustap(stan, x);
    }
    if (stan.wp.kryzysy && !stan.wp.kryzysy.length) delete stan.wp.kryzysy;
  });

  // ---- Komputer --------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A) => {
    A.ocenyKraju.push((stan, n, k) => (strona(stan, n, k) ? 1.5 : 0) - (D(stan, k).pod ? 0.5 : 0));
    A.ocenyAkcji.push((stan, n, k, co, w) => {
      if (co === 'najemnicy' || co === 'zastepcza') { const r = WP.rywal(stan, n, k); return !r || Z.wSojuszu(stan, n, r) || Z.wplyw(stan, k, r) < 15 ? 0 : co === 'najemnicy' ? 5.5 * (r === A.rywal(stan, n) ? 1.4 : 1) : Z.wplyw(stan, k, n) >= Z.wplyw(stan, k, r) * 0.8 ? 16 * A.gust(stan, n, k + 'z' + stan.runda) : 0; }
      return co === 'baza' ? w * 1.7 : co === 'misja' ? w * 2 : co === 'zakazLotow' ? (D(stan, k).woj ? w * 4 : w * 0.6) : w;
    });
    A.dodatkowe.push((stan, n, N, kasa, cele) => {
      let wydane = 0; const trud = (Z.ZASADY.trudnosc[stan.trudnosc] || Z.ZASADY.trudnosc.agresywny).czlowiek, sila = r => Z.silaWojska(stan, n) / Math.max(1, Z.silaWojska(stan, r));
      for (const x of Z.kryzysy(stan).filter(x => x.ruch === n)) {
        const r = x.a === n ? x.b : x.a, s = sila(r), ostatnie = x.st + 1 >= S.kryzys.podbicia;
        const szansa = ogr(0.35 + 0.35 * (s - 1) + (Z.wplyw(stan, x.k, n) - 40) / 100, 0.05, 0.85) * (ostatnie ? (s > 1.15 && !Z.wrogowie(stan, n).length ? 0.6 : 0) : 1), c = Z.cenaPodbicia(stan, n, x);
        if (los(stan) < szansa && c <= N.skarb * 0.7) { if (Z.akcja(stan, n, { typ: 'kryzysRuch', id: x.id, co: 'podbij' }).ok) wydane += c; } else Z.akcja(stan, n, { typ: 'kryzysRuch', id: x.id, co: 'ustap' });
      }
      for (const [k, K] of Object.entries((stan.wp || { k: {} }).k)) if (K.woj && strona(stan, n, k)) {
        const zle = K.woj.post * strona(stan, n, k), c = Z.cenaWplywu(stan, n, k, 'wesprzyj', { skala: 1 });
        if (A.gust(stan, n, k + 'w' + stan.runda) < (zle < 0 ? 0.75 : 0.55) && wydane + c <= kasa * 0.5 && Z.akcja(stan, n, { typ: 'wplyw', co: 'wesprzyj', cel: k, skala: 1 }).ok) wydane += c;
      }
      // nowy kryzys: rzadko, tylko z przewagą sił i w kraju, na którym mu zależy
      if (!Z.wrogowie(stan, n).length && los(stan) < 0.06) for (const { k } of cele) {
        const r = WP.rywal(stan, n, k);
        if (!r || sila(r) < 1.1 || Z.relacja(stan, n, r) > 20 || (stan.narody[r].gracz === 'czlowiek' && los(stan) > 0.3 + trud)) continue;
        const c = Z.cenaWplywu(stan, n, k, 'kryzys', {});
        if (Z.akcja(stan, n, { typ: 'wplyw', co: 'kryzys', cel: k, rywal: r }).ok) { wydane += c; break; }
      }
      return wydane;
    });
  });

  // ---- Okna ---------------------------------------------------------------------------------------------------------
  (global.OknoWplywowDodatki = global.OknoWplywowDodatki || []).push(WO => {
    const { UI, esc, narod, kasa } = WO.P, kto = n => `<b class="${n === UI.ja ? 'zloty' : ''}">${esc(narod(n).nazwa)}</b>`, t = d => { const x = Math.max(0, d - UI.stan.runda); return `${x} ${W.tur(x)}`; };
    const kryzys = x => { const s = UI.stan, moj = x.ruch === UI.ja; return `<div class="wp-zdarzenie wp-grozne"><span class="wp-ikona">🚨</span><span><b>Kryzys: ${esc(narod(x.k).nazwa)}</b><small>${kto(x.a)} – ${kto(x.b)} · podbicia ${x.st} / ${S.kryzys.podbicia} · odpowiada ${kto(x.ruch)}, ${t(x.do)}</small></span>${moj ? `<button class="maly" data-wp='${WO.pom.json({ typ: 'kryzysRuch', id: x.id, co: 'ustap' })}'>Ustąp <small>−${S.kryzys.strata}%</small></button><button class="maly grozny" ${x.st + 1 >= S.kryzys.podbicia ? `data-pytaj="To trzecie podbicie. Wybuchnie wojna z państwem ${esc(narod(x.a === UI.ja ? x.b : x.a).nazwa)}." data-tak="Podbij, będzie wojna"` : ''} data-wp='${WO.pom.json({ typ: 'kryzysRuch', id: x.id, co: 'podbij' })}'>Podbij <small>${kasa(Z.cenaPodbicia(s, UI.ja, x))}${x.st + 1 >= S.kryzys.podbicia ? ' · wojna' : ''}</small></button>` : ''}<button class="maly" data-kraj="${x.k}">${esc(narod(x.k).nazwa)}</button></div>`; };
    const wojna = k => { const w = D(UI.stan, k).woj, p = (w.post + 100) / 2; return `<div class="wp-zdarzenie wp-grozne"><span class="wp-ikona">⚔️</span><span><b>Wojna zastępcza: ${esc(narod(k).nazwa)}</b><span class="wp-front"><span style="width:${p}%;background:${WO.P.GM.kolor(narod(w.a).kolor)}"></span><span style="width:${100 - p}%;background:${WO.P.GM.kolor(narod(w.b).kolor)}"></span></span><small>${kto(w.a)} ${Math.round(p)}% – ${Math.round(100 - p)}% ${kto(w.b)} · podział za ${t(w.od + S.zastepcza.czas)}</small></span>${w.a === UI.ja || w.b === UI.ja ? WO.karta(k, 'wesprzyj') : ''}<button class="maly" data-kraj="${k}">${esc(narod(k).nazwa)}</button></div>`; };
    WO.sekcje.push({ przed: true, html: k => {
      const s = UI.stan, K = D(s, k), l = [K.pod && `🧱 kraj podzielony: ${kto(K.pod.a)} – ${kto(K.pod.b)}, ${t(K.pod.do)}`, K.zak && `✈️ zakaz lotów: ${kto(K.zak.n)}, ${t(K.zak.do)}`, K.mis && `🪖 misja pokojowa: ${Object.keys(K.mis).map(kto).join(', ')}`].filter(Boolean);
      return (l.length ? `<div class="wp-cechy">${l.map(x => `<span>${x}</span>`).join('')}</div>` : '') + Z.kryzysy(s).filter(x => x.k === k).map(kryzys).join('') + (K.woj ? wojna(k) : ''); } });
    const wojny = () => Z.maleKraje(UI.stan).filter(k => D(UI.stan, k).woj);
    WO.zakladki.push({ id: 'konflikty', nazwa: 'Konflikty', licznik: () => Z.kryzysy(UI.stan).filter(x => x.ruch === UI.ja).length, html: () => (Z.kryzysy(UI.stan).map(kryzys).join('') + wojny().map(wojna).join('')) || '<div class="wyciszony">Brak kryzysów i wojen zastępczych.</div>' });
    WO.znaczkiKraju.push(k => { const K = D(UI.stan, k); return (K.woj ? '⚔️' : '') + (Z.kryzysy(UI.stan).some(x => x.k === k) ? '🚨' : '') + (K.pod ? '🧱' : ''); });
  });
})(typeof window !== 'undefined' ? window : globalThis);
