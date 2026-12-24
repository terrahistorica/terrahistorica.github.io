// ============================================================================
//  MOCARSTWA – misje: wspólna podstawa trybu wyzwań (js/wyzwania.js) i trybu kampanii (js/kampanie.js):
//  cel, limit tur, poziom trudności, sceny z wyborem, działania specjalne, wydarzenia w wybranych turach, medale
//  Okna: js/okno-misji.js. Objaśnienia: js/opisy.js.
//  Definicja misji (Z.MISJE[id]) – pola:
//    typ 'wyzwanie' | 'rozdzial', nazwa, ikona, scenariusz, kraje [kody do wyboru], limit (tury na poziomie średnim), opis, cel, trudne (co przeszkadza)
//    start(s, n, m)            ustawienia na początku; m = stan.misja, m.d = dane własne misji
//    wyd: [[tura, f(s, n, m)]] wydarzenia o stałej porze (tura liczona od początku misji)
//    runda(s, n, m)            po każdej turze świata
//    czesci(s, n, m)           [{ opis, jest, cel, ok, t (tekst zamiast liczb) }] – postęp celu
//    ok(s, n, m)               czy cel jest teraz spełniony (bez tego pola: wszystkie części ok)
//    odRazu                    true = wygrana od razu po spełnieniu celu; inaczej wynik liczy się na końcu limitu
//    porazka(s, n, m)          tekst przegranej albo null
//    medal(s, n, m)            3 złoty, 2 srebrny, 1 brązowy; medale: ['co na brąz', 'co na srebro', 'co na złoto']
//    sceny: { id: { ikona, t, tekst, o: [{ t, e (skutki jak w Z.DYLEMATY), kto (państwo dla e.rel.kto), o (dopisek), gdy, zrob(s, n, m) → tekst }] } }
//    dzialania: { id: { ikona, nazwa, opis, koszt(s, n, m), blad(s, n, m), zrob(s, n, m) → tekst } }
//  Stan: stan.misja = { id, typ, n, poz, limit, od, d, kol: [sceny do pokazania], byly: [wydarzenia], h: [{ r, t }] }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, { AKCJE, zaokr, ogr, wpis } = W, zle = blad => ({ ok: false, blad });
  const R = Z.ZASADY.misje = {
    // limit = mnożnik limitu tur, poziom i rywale = ustawienia zwykłej gry, skarb = mnożnik pieniędzy, relacje = ze wszystkimi mocarstwami na start, zmowa = pogorszenie co turę
    poziomy: {
      latwy:   { nazwa: 'Łatwy', opis: 'więcej czasu i pieniędzy, ostrożni rywale', obrona: 'ostrożni rywale, stolica broni się najdłużej', limit: 1.25, poziom: 'latwy', rywale: 'spokojny', skarb: 1, sila: 0.8 },
      sredni:  { nazwa: 'Średni', opis: 'zwykły limit i zwykłe pieniądze', obrona: 'zwykłe siły wroga', limit: 1, poziom: 'sredni', rywale: 'normalny', skarb: 1, sila: 1 },
      trudny:  { nazwa: 'Trudny', opis: 'mniej czasu i pieniędzy, sprytniejsi rywale', obrona: 'dużo silniejszy wróg, mniej pieniędzy', limit: 0.9, poziom: 'trudny', rywale: 'agresywny', skarb: 1, sila: 1.15 },
      legenda: { nazwa: 'Legenda', opis: 'najmniej czasu i pieniędzy, świat jest przeciw tobie', obrona: 'najsilniejszy wróg, najmniej pieniędzy, świat jest przeciw tobie', limit: 0.8, poziom: 'trudny', rywale: 'agresywny', skarb: 0.6, sila: 1.3, relacje: -15, zmowa: 1 }
    },
    medale: ['', 'Brąz', 'Srebro', 'Złoto'], historia: 40, kosztRozdzialu: 0.03
  };
  Z.MISJE = {};
  const naz = (s, n) => s.narody[n].nazwa, zyje = (s, n) => !!(s.narody[n] && s.narody[n].zyje);
  const def = Z.misjaDef = stan => (stan && stan.misja ? Z.MISJE[stan.misja.id] : null) || null;
  Z.jestMisja = stan => !!def(stan);
  Z.celMisji = (D, poz) => (typeof D.cel === 'function' ? D.cel(poz) : D.cel);
  Z.limitMisji = (D, poz) => (D.stalyLimit ? D.limit : Math.max(3, Math.round(D.limit * (R.poziomy[poz] || R.poziomy.sredni).limit)));
  Z.turaMisji = stan => stan.runda - stan.misja.od + 1;
  Z.zostaloTur = stan => Math.max(0, stan.misja.limit - Z.turaMisji(stan) + 1);
  const notuj = Z.notujMisje = (stan, t) => { const h = stan.misja.h; h.push({ r: stan.runda, t }); if (h.length > R.historia) h.shift(); };
  Z.scenaMisji = stan => { const D = def(stan), id = D && stan.misja.kol[0]; return id && D.sceny && D.sceny[id] ? Object.assign({ id }, D.sceny[id]) : null; };
  Z.pokazScene = (stan, id) => { const m = stan.misja; if (!m.kol.includes(id)) m.kol.push(id); };
  const txt = (x, ...a) => (typeof x === 'function' ? x(...a) : x);
  Z.tekstMisji = (stan, x) => txt(x, stan, stan.misja.n, stan.misja);
  // opcje sceny: skutki [{ t, dobry }] z pola e i własny dopisek o
  Z.opcjeSceny = stan => { const S = Z.scenaMisji(stan), m = stan.misja; return S ? S.o.filter(o => !o.ukryta || !o.ukryta(stan, m.n, m)).map(o => ({ i: S.o.indexOf(o), t: txt(o.t, stan, m.n, m), o: txt(o.o, stan, m.n, m) || '', sk: o.e ? Z.opisDecyzji(stan, m.n, o.e, txt(o.kto, stan, m.n, m)) : [], blad: bladOpcji(stan, o) })) : []; };
  const bladOpcji = (stan, o) => { const m = stan.misja; if (o.gdy) { const b = o.gdy(stan, m.n, m); if (b) return b; } return o.e && o.e.kasa < 0 && stan.narody[m.n].skarb + Z.kwotaDecyzji(stan, m.n, o.e.kasa) < 0 ? 'Za mało pieniędzy.' : null; };

  // ---- Postęp ---------------------------------------------------------------------------------------------------------------------------
  Z.czesciMisji = stan => { const D = def(stan), m = stan.misja; return D ? D.czesci(stan, m.n, m) : []; };
  Z.celSpelniony = stan => { const D = def(stan), m = stan.misja; return !!D && (D.ok ? !!D.ok(stan, m.n, m) : D.czesci(stan, m.n, m).every(c => c.ok)); };
  Z.postepMisji = stan => { const l = Z.czesciMisji(stan); return l.length ? l.reduce((a, c) => a + (c.ok ? 1 : c.p !== undefined ? ogr(c.p, 0, 1) : c.cel ? ogr(c.jest / c.cel, 0, 1) * 0.99 : 0), 0) / l.length : 0; };
  Z.medalMisji = stan => { const D = def(stan), m = stan.misja; return Z.celSpelniony(stan) ? ogr(D.medal ? D.medal(stan, m.n, m) : 1, 1, 3) : 0; };
  // medal za tempo: złoty do 80% limitu, srebrny do 90%
  Z.medalZaTempo = stan => { const u = Z.turaMisji(stan) / stan.misja.limit; return u <= 0.8 ? 3 : u <= 0.9 ? 2 : 1; };

  function koniec(stan, wygrana, tekst, medal) {
    if (stan.koniec) return;
    const m = stan.misja, D = def(stan);
    m.wynik = { wygrana: !!wygrana, medal: wygrana ? medal || 1 : 0, tekst, r: stan.runda };
    stan.koniec = { zwyciezca: wygrana ? m.n : null, powod: 'misja', zamknieta: true, medal: m.wynik.medal, tekst };
    wpis(stan, `${wygrana ? '🏅' : '🏳️'} ${D.nazwa}: ${wygrana ? 'cel osiągnięty' : 'cel nieosiągnięty'}.`, 'wazne', [m.n]); if (Z.notuj) Z.notuj(stan, `${wygrana ? '🏅' : '🏳️'} ${D.nazwa}`);
    if (D.poKoncu) D.poKoncu(stan, m.n, m);
  }
  Z.koniecMisji = koniec;
  function sprawdz(stan, limit) {
    const D = def(stan), m = stan.misja; if (stan.koniec) return;
    const p = !zyje(stan, m.n) ? 'Twoje państwo upadło.' : D.porazka ? D.porazka(stan, m.n, m) : null;
    if (p) { koniec(stan, false, p); return; }
    const ok = Z.celSpelniony(stan);
    if (ok && (D.odRazu || limit)) koniec(stan, true, txt(D.final, stan, m.n, m) || 'Cel osiągnięty.', Z.medalMisji(stan));
    else if (limit) koniec(stan, false, txt(D.zaPozno, stan, m.n, m) || 'Skończył się czas.');
  }

  // ---- Początek ---------------------------------------------------------------------------------------------------------------------------
  // ust: { misja, n, poz, ziarno } + w kampanii { scenariusz, kamp }; reszta ustawień wynika z misji
  Z.nowaMisja = function (ust) {
    const D = Z.MISJE[ust.misja], poz = R.poziomy[ust.poz] ? ust.poz : 'sredni', P = R.poziomy[poz], n = String(ust.n || D.kraje[0]);
    const stan = Z.nowaGra({ scenariusz: ust.scenariusz || D.scenariusz, gracze: [n], ziarno: ust.ziarno, poziom: P.poziom, trudnosc: D.rywale || P.rywale });
    const N = stan.narody[n];
    N.zestawy = [{ b: {}, typ: 'mieszana' }]; AKCJE.wybierzZestaw(stan, n, { i: 0 }, N); delete N.odkryte;   // w misjach nie losuje się kart
    stan.zw = stan.zw || Z.zw(stan); stan.zw.wyl.apokalipsa = 1;
    if (ust.kamp) stan.kamp = ust.kamp;
    stan.misja = { id: D.id, typ: D.typ, n, poz, limit: Z.limitMisji(D, poz), od: stan.runda, d: {}, kol: [], byly: [], h: [] };
    if (P.skarb !== 1) N.skarb = zaokr(N.skarb * P.skarb);
    if (P.relacje) for (const x of Z.scen(stan).grywalne) if (x !== n && zyje(stan, x) && !Z.wSojuszu(stan, n, x)) Z.zmienRelacje(stan, n, x, P.relacje);
    if (D.start) D.start(stan, n, stan.misja);
    Z.zacznijMisje(stan);
    for (const x of Object.keys(stan.narody)) if (stan.narody[x].zyje) W.synchronizuj(stan, x);
    if (Z.swiatOdNowa) Z.swiatOdNowa(stan);
    return stan;
  };
  // wydarzenia pierwszej tury (także pierwszej tury następnego rozdziału kampanii)
  Z.zacznijMisje = stan => { const D = def(stan); if (D.sceny && D.sceny.start) Z.pokazScene(stan, 'start'); wydarzenia(stan, 1); };
  function wydarzenia(stan, t) {
    const D = def(stan), m = stan.misja;
    (D.wyd || []).forEach(([r, f], i) => { if (r > t || m.byly.includes(i)) return; m.byly.push(i); f(stan, m.n, m); });
  }

  // ---- Koniec rundy: wydarzenia, porażka, limit -------------------------------------------------------------------------------------------------
  Z.haki.runda.push(stan => {
    const D = def(stan), m = stan.misja; if (!D || stan.koniec) return;
    const P = R.poziomy[m.poz] || R.poziomy.sredni, t = Z.turaMisji(stan);
    if (P.zmowa && zyje(stan, m.n)) for (const x of Z.scen(stan).grywalne) if (x !== m.n && zyje(stan, x) && !Z.wSojuszu(stan, m.n, x) && !Z.wWojnie(stan, m.n, x) && Z.relacja(stan, m.n, x) > -60) Z.zmienRelacje(stan, m.n, x, -P.zmowa);
    if (D.runda && zyje(stan, m.n)) D.runda(stan, m.n, m);
    if (m.mody && stan.narody[m.n].kr) { m.mody = m.mody.filter(x => !x.do || x.do > stan.runda); Z.przeliczKraj(stan, m.n); }
    sprawdz(stan, t >= m.limit);
    if (!stan.koniec) wydarzenia(stan, t + 1);
  });

  // upadek w środku rundy: wynik od razu, żeby okno końca miało co pokazać (tura gracza już nie nadejdzie)
  Z.opisPoziomuMisji = (D, poz) => { const P = R.poziomy[poz] || R.poziomy.sredni; return !D || !D.stalyLimit ? P.opis : D.obrona ? P.obrona : P.opis.replace('czasu i pieniędzy', 'pieniędzy').replace('zwykły limit i ', ''); };   // obrona do daty: limit ten sam na każdym poziomie
  Z.haki.upadek.push((stan, n) => { const m = stan.misja; if (m && m.n === n && !stan.koniec && def(stan)) koniec(stan, false, 'Twoje państwo upadło.'); });

  // ---- Ruchy gracza: wybór w scenie, działanie misji, wcześniejsze zakończenie --------------------------------------------------------------------------
  Z.bladDzialania = function (stan, id) {
    const D = def(stan), m = stan.misja, X = D && D.dzialania && D.dzialania[id]; if (!X) return 'Nie ma takiego działania.';
    const k = Z.kosztDzialania(stan, id); return (X.blad && X.blad(stan, m.n, m)) || (k > stan.narody[m.n].skarb ? `Za mało pieniędzy (potrzeba ${Z.kasa(k)}).` : null);
  };
  // koszt działania: liczba w ×10 mln $, rośnie razem z dochodem tak jak ceny broni; w kampanii 1 = 3% dochodu na turę
  Z.kosztDzialania = (stan, id) => { const m = stan.misja, X = def(stan).dzialania[id], k = txt(X.koszt, stan, m.n, m) || 0; return !k ? 0 : m.typ === 'rozdzial' ? zaokr(k * R.kosztRozdzialu * Math.max(40, Z.podatki(stan, m.n).netto)) : zaokr(k * Z.mnoznikCenBroni(stan, m.n) * (stan.narody[m.n].trud || 1)); };
  AKCJE.misja = function (stan, n, a, N) {
    const D = def(stan), m = stan.misja; if (!D || m.n !== n) return zle('To nie jest misja.');
    if (a.co === 'scena') {
      const S = Z.scenaMisji(stan), o = S && S.o[a.i]; if (!o) return zle('Nie ma takiego wyboru.');
      const b = bladOpcji(stan, o); if (b) return zle(b);
      m.kol.shift(); if (o.e) Z.narzedziaEpoki.skutki(stan, n, o.e, txt(o.kto, stan, n, m)); const w = (o.zrob && o.zrob(stan, n, m)) || ''; notuj(stan, `${S.t}: ${txt(o.t, stan, n, m)}`); sprawdz(stan);
      return { ok: true, tekst: w || txt(o.t, stan, n, m) + '.' };
    }
    if (a.co === 'dzialanie') {
      const bl = Z.bladDzialania(stan, a.id); if (bl) return zle(bl); const X = D.dzialania[a.id];
      N.skarb = zaokr(N.skarb - Z.kosztDzialania(stan, a.id)); const w = X.zrob(stan, n, m) || X.nazwa; notuj(stan, `${X.nazwa}: ${w}`); sprawdz(stan);
      return { ok: true, tekst: w };
    }
    if (a.co === 'zakoncz') { if (!Z.celSpelniony(stan) || D.typ !== 'wyzwanie') return zle('Cel nie jest jeszcze spełniony.'); sprawdz(stan, true); return { ok: true, tekst: 'Wyzwanie zakończone.' }; }
    return zle('Nieznany ruch.');
  };

  // zwykłe drogi do zwycięstwa nie kończą misji; komputery nadal mają swoje cele
  // (warunek jest w js/zwyciestwo.js – funkcja wygrana)
  // program kosmiczny: misja może zmienić turę startu i wymagania (D.program)
  Z.programMisji = (stan, zwykly) => { const D = def(stan); return D && D.program ? Object.assign({}, zwykly, D.program) : zwykly; };
  // stałe efekty z misji (m.mody): { t: nazwa, mod: jak w Z.SKUTKI, do: ostatnia tura albo brak }
  Z.haki.kraj.push((stan, n, dodaj) => { const m = stan.misja; if (m && m.n === n && m.mody) for (const x of m.mody) if (!x.do || x.do >= stan.runda) dodaj(x.t, {}, x.mod); });
  Z.modMisji = (stan, t, mod, tury) => { const m = stan.misja; (m.mody = m.mody || []).push(Object.assign({ t, mod }, tury ? { do: stan.runda + tury - 1 } : {})); if (stan.narody[m.n].kr) Z.przeliczKraj(stan, m.n); W.synchronizuj(stan, m.n); };
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => { if (Z.jestMisja(stan) && stan.misja.kol.length) dodaj({ id: 'scena', w: 99, t: 'Czeka na ciebie decyzja.', okno: 'misja', wazne: true }); });
  Z.misjaPomoc = { naz, zyje, notuj };
})(typeof window !== 'undefined' ? window : globalThis);
