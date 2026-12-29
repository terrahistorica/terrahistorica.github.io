// ============================================================================
//  MOCARSTWA – ekspansja: władza nad obszarem i koalicje o obszar
//  Kto prowadzi w co najmniej połowie zajętych miejsc obszaru i w większej liczbie niż ktokolwiek inny (sam albo razem z koalicją), ten rządzi: dostaje premię, zbiera opłaty od obcych i może zamknąć im dostęp.
//  Podstawa: js/ekspansja.js. Okno: js/okno-ekspansji-koalicje.js. Objaśnienia: js/opisy.js.
//  Stan: stan.eks.kol = [{ id, o: obszar, c: [członkowie], od: tura }], stan.eks.wl = { obszar: { n: przywódca rządzących, od: tura, p: 'oplaty' | 'wolny' | 'zamk', r: tura zmiany, do: do kiedy zamknięte } }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, X = Z.EKS, E = Z.ZASADY.ekspansja, { wpis } = W;
  const F = E.koalicje = {
    od: 5, max: 4, relacje: 10, zerwanie: -30, odejscie: 6,
    wladza: { min: 2, czesc: 0.35 }, podzial: [0, 1, 0.65, 0.5, 0.42],   // jaką część premii dostaje każdy z rządzących, gdy jest ich 1, 2, 3 albo 4
    premia: 0.2,        // stały dochód rządzących: część zysku wszystkich miejsc obszaru
    oplata: 0.15, oplataZamk: 0.25, zamkniecie: { tury: 4, przerwa: 6, relacje: 8 }, wolny: { relacje: 3, przerwa: 6 }
  };
  // stała premia dla rządzących obszarem
  Z.PANOWANIE = {
    wyspy: { sila_flota: 0.1, podatki: 0.03 }, dzungle: { ludnosc: 0.12, wplywy: 0.06 }, oceany: { kontrakty: 0.06, podatki: 0.04 }, kanaly: { podatki: 0.05, sila_flota: 0.05, kontrakty: 0.04 },
    arktyka: { zloza: 0.12, podatki: 0.04 }, cyber: { nauka: 0.1, podatki: 0.04, siecObr: 0.08 }, antarktyda: { nauka: 0.18 }, kosmos: { sila: 0.06, zwiad: 0.05, podatki: 0.06 }
  };
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, czlowiek = N => N.gracz === 'czlowiek', NIC = [], obsz = o => Z.OBSZARY[o].nazwa;
  const zyje = (stan, n) => !!stan.narody[n] && stan.narody[n].zyje, obecny = (stan, n, o) => Z.sektory(stan, o).some(id => Z.poziomPlacowki(stan, n, id) > 0);
  Z.obszarySporne = stan => Z.obszary(stan).filter(o => Z.PANOWANIE[o]);

  // ---- Koalicje i układ sił ---------------------------------------------------------------------------------------------------
  Z.koalicjeObszaru = (stan, o) => ((stan.eks || {}).kol || NIC).filter(k => k.o === o);
  Z.koalicjaObszaru = (stan, n, o) => Z.koalicjeObszaru(stan, o).find(k => k.c.includes(n)) || null;
  Z.potrzebaPanowania = (stan, o) => { const u = Z.udzialWObszarze(stan, o); return Math.max(Math.min(F.wladza.min, u.razem), Math.ceil(u.razem * F.wladza.czesc), Math.ceil(u.zajete / 2)); };
  // [{ c: [państwa, najsilniejsze pierwsze], ile: miejsca, w których prowadzą, kol }] od najsilniejszych
  const pam = new WeakMap();
  Z.blokiObszaru = function (stan, o) {
    if (!stan.eks) return NIC; let p = pam.get(stan); if (!p || p.v !== stan.eks.v || p.r !== stan.runda) pam.set(stan, p = { v: stan.eks.v, r: stan.runda, o: {} }); if (p.o[o]) return p.o[o];
    const w = Z.udzialWObszarze(stan, o).w, kol = Z.koalicjeObszaru(stan, o), l = kol.map(k => ({ c: k.c.slice().sort((a, b) => (w[b] || 0) - (w[a] || 0) || (a < b ? -1 : 1)), ile: k.c.reduce((a, n) => a + (w[n] || 0), 0), kol: k }));
    for (const n of Object.keys(w)) if (!kol.some(k => k.c.includes(n))) l.push({ c: [n], ile: w[n], kol: null });
    return (p.o[o] = l.sort((a, b) => b.ile - a.ile || (a.c[0] < b.c[0] ? -1 : 1)));
  };
  Z.wladcyObszaru = (stan, o) => { if (!stan.eks || !Z.PANOWANIE[o]) return NIC; const [b, d] = Z.blokiObszaru(stan, o); return b && b.ile >= Z.potrzebaPanowania(stan, o) && !(d && d.ile >= b.ile) ? b.c : NIC; };
  Z.panujeNad = (stan, o) => Z.wladcyObszaru(stan, o)[0] || null;   // przywódca rządzących: ustala zasady obszaru
  const wladza = (stan, o) => ((stan.eks || {}).wl || {})[o] || null;
  Z.zasadyObszaru = function (stan, o) { const n = Z.panujeNad(stan, o), x = wladza(stan, o); if (!n) return null; const p = x && x.n === n ? x.p : 'oplaty'; return p === 'zamk' && !(x.do >= stan.runda) ? 'oplaty' : p; };
  // obcy = nie rządzi i nie ma sojuszu ani zależności z przywódcą
  Z.obcyWObszarze = (stan, n, o) => { const w = Z.wladcyObszaru(stan, o); return w.length > 0 && !w.includes(n) && !Z.wSojuszu(stan, n, w[0]) && !Z.zalezne(stan, n, w[0]); };
  Z.wladzaZamyka = (stan, n, id) => { const o = Z.SEKTORY[id].o; return Z.zasadyObszaru(stan, o) === 'zamk' && Z.obcyWObszarze(stan, n, o) ? `Obszar zamyka przed tobą: ${naz(stan, Z.panujeNad(stan, o))}.` : null; };
  X.dostep.push((stan, n, id) => (stan.eks ? Z.wladzaZamyka(stan, n, id) : null));

  // ---- Zyski: premia i opłaty ----------------------------------------------------------------------------------------------------
  const zysk = (stan, n, id) => { const p = Z.poziomPlacowki(stan, n, id); return p && !Z.impas(stan, id) ? Z.SEKTORY[id].cel * E.moc[p] * (Z.prowadzi(stan, id) === n ? 1 : Z.czescInnych(Z.SEKTORY[id])) : 0; };
  Z.oplataObszaru = function (stan, n, o) { const z = Z.zasadyObszaru(stan, o); if (!z || z === 'wolny' || !Z.obcyWObszarze(stan, n, o)) return 0; return Math.round(Z.sektory(stan, o).reduce((a, id) => a + zysk(stan, n, id), 0) * (z === 'zamk' ? F.oplataZamk : F.oplata) * 100) / 100; };
  // co ma każdy z rządzących: { mod, kasa } (kasa ×10 mln $ przed zmianą cen świata)
  Z.premiaWladzy = function (stan, o, ilu) {
    const w = Z.wladcyObszaru(stan, o), n = ilu || w.length || 1, m = F.podzial[Math.min(4, n)]; let kasa = F.premia * Z.sektory(stan, o).reduce((a, id) => a + (Z.SEKTORY[id].tylkoWyprawa ? 0 : Z.SEKTORY[id].cel), 0) * m;
    if (w.length) for (const x of X.mocarstwa(stan)) kasa += Z.oplataObszaru(stan, x, o) / w.length; return { mod: Object.fromEntries(Object.entries(Z.PANOWANIE[o]).map(([k, v]) => [k, Math.round(v * m * 1000) / 1000])), kasa: Math.round(kasa * 100) / 100 };
  };
  X.korzysci.push((stan, n, dodaj) => { if (!Z.placowkiEkspansji(stan, n).length) return; for (const o of Z.obszarySporne(stan)) { const w = Z.wladcyObszaru(stan, o); if (w.includes(n)) dodaj(Z.premiaWladzy(stan, o)); else if (w.length) { const c = Z.oplataObszaru(stan, n, o); if (c) dodaj({ kasa: -c }); } } });

  // ---- Zawieranie i zrywanie ---------------------------------------------------------------------------------------------------------
  Z.bladKoalicji = function (stan, n, cel, o) {
    if (!stan.eks || !Z.obszarySporne(stan).includes(o)) return 'Nie ma takiego obszaru.'; if (!cel || cel === n || !zyje(stan, cel) || !Z.mocarstwo(stan, cel) || !Z.mocarstwo(stan, n)) return 'Wybierz mocarstwo.'; if (stan.runda < F.od) return `Od tury ${F.od}.`;
    if (!obecny(stan, n, o)) return 'Najpierw własna placówka w tym obszarze.'; if (!obecny(stan, cel, o)) return `${naz(stan, cel)} nie ma tu placówki.`; if (Z.wWojnie(stan, n, cel)) return 'Trwa wojna.';
    const a = Z.koalicjaObszaru(stan, n, o), b = Z.koalicjaObszaru(stan, cel, o); if (a && b) return a === b ? 'Jesteście już w jednej koalicji.' : `${naz(stan, cel)} jest w innej koalicji.`;
    const k = a || b; if (!k) return null; if (k.c.length >= F.max) return `Najwyżej ${F.max} państwa w koalicji.`;   // kto nie ma koalicji, może dołączyć do cudzej
    const nowy = a ? cel : n, zlo = k.c.find(x => x !== nowy && (Z.wWojnie(stan, nowy, x) || Z.relacja(stan, nowy, x) < F.zerwanie)); return zlo ? `Nie zgadza się ${naz(stan, zlo)}.` : null;
  };
  const inni = (stan, k, n) => k.c.filter(x => x !== n);
  function zmiana(stan, kto) { if (stan.eks.kol && !stan.eks.kol.length) delete stan.eks.kol; stan.eks.v++; X.odswiez(stan, kto); }
  function wypisz(stan, k, n) { const kto = k.c.slice(); k.c = inni(stan, k, n); if (k.c.length < 2) stan.eks.kol = stan.eks.kol.filter(x => x !== k); zmiana(stan, kto); }
  W.NAZWY_PROP.obszar = 'wspólnej walki o obszar';
  Z.haki.propozycja.obszar = {
    blad: (stan, n, cel, d) => Z.bladKoalicji(stan, n, cel, d.o),
    przyjmij: (stan, p) => {
      if (Z.bladKoalicji(stan, p.od, p.do, p.o)) return; let k = Z.koalicjaObszaru(stan, p.od, p.o) || Z.koalicjaObszaru(stan, p.do, p.o); if (k) k.c.push(k.c.includes(p.od) ? p.do : p.od); else { k = { id: stan.nastepneId++, o: p.o, c: [p.od, p.do], od: stan.runda }; (stan.eks.kol = stan.eks.kol || []).push(k); }
      Z.zmienRelacje(stan, p.od, p.do, 5); for (const n of [p.od, p.do]) stan.narody[n].licz.koalicjeE = (stan.narody[n].licz.koalicjeE || 0) + 1; zmiana(stan, k.c); wpis(stan, `🤝 Koalicja o obszar: ${obsz(p.o)} (${k.c.map(n => naz(stan, n)).join(', ')}).`, 'dyplomacja', X.mocarstwa(stan));
    },
    ocen: (stan, p) => {
      if (Z.jestPatronem(stan, p.od, p.do)) return true; const w = Z.wladcyObszaru(stan, p.o), przeciw = w.length && !w.includes(p.do) && !w.includes(p.od), u = Z.udzialWObszarze(stan, p.o).w, prog = F.relacje - (przeciw ? 25 : 0) - ((u[p.od] || 0) >= 2 ? 8 : 0);
      if (w.includes(p.do) && w.length === 1) return { zgoda: false, powod: 'rządzi tym obszarem i nie chce się dzielić' }; const ch = Z.chec(stan, p.do, p.od, 'obszar'); return ch >= prog ? true : { zgoda: false, powod: `za słabe relacje (potrzeba ${Math.round(prog)})` };
    },
    opis: (stan, p) => `proponuje <b>koalicję o obszar: ${obsz(p.o)}</b>`
  };
  X.akcje.koalicja = (stan, n, a) => (a.cel && stan.narody[a.cel] ? W.propozycja(stan, n, a.cel, { typ: 'obszar', o: String(a.o) }) : zle('Wybierz mocarstwo.'));
  X.akcje.odejdz = function (stan, n, a) {
    const k = Z.koalicjaObszaru(stan, n, a.o); if (!k) return zle('Nie jesteś w takiej koalicji.'); const l = inni(stan, k, n); wypisz(stan, k, n); for (const x of l) Z.zmienRelacje(stan, n, x, -F.odejscie);
    wpis(stan, `🤝 ${naz(stan, n)} opuszcza koalicję: ${obsz(a.o)}.`, 'dyplomacja', [n].concat(l)); return { ok: true, tekst: 'Koalicja opuszczona.' };
  };

  // ---- Zasady obszaru: otwarty, opłaty, zamknięty ----------------------------------------------------------------------------------------
  Z.ZASADY_OBSZARU = { oplaty: { nazwa: 'Opłaty od obcych', ikona: '💰' }, wolny: { nazwa: 'Wolny dostęp', ikona: '🕊️' }, zamk: { nazwa: 'Zamknięty dla obcych', ikona: '⛔' } };
  Z.obcyObszaru = (stan, o) => X.mocarstwa(stan).filter(x => Z.obcyWObszarze(stan, x, o) && obecny(stan, x, o));
  Z.bladZasad = function (stan, n, o, p) {
    if (!Object.hasOwn(Z.ZASADY_OBSZARU, p || '')) return 'Nieznane polecenie.'; if (!stan.eks || Z.panujeNad(stan, o) !== n) return 'O zasadach decyduje przywódca rządzących.'; if (Z.zasadyObszaru(stan, o) === p) return 'Tak już jest.';
    const x = wladza(stan, o), Q = F.zamkniecie, cz = p === 'zamk' && x && x.zr !== undefined ? x.zr + Q.tury + Q.przerwa - stan.runda : 0; return cz > 0 ? `Znów za ${X.tur(cz)}.` : null;
  };
  X.akcje.zasady = function (stan, n, a) {
    const b = Z.bladZasad(stan, n, a.o, a.p); if (b) return zle(b); const wl = stan.eks.wl = stan.eks.wl || {}, x = wl[a.o] = Object.assign({ od: stan.runda }, wl[a.o], { n, p: a.p, r: stan.runda }), obcy = Z.obcyObszaru(stan, a.o);
    if (a.p === 'zamk') { x.do = stan.runda + F.zamkniecie.tury - 1; x.zr = stan.runda; for (const o of obcy) { Z.zmienRelacje(stan, n, o, -F.zamkniecie.relacje); if (czlowiek(stan.narody[o])) stan.narody[o].raport.push(`⛔ ${naz(stan, n)} zamyka przed tobą obszar: ${obsz(a.o)}.`); } if (WP.napnij) WP.napnij(stan, 2); }
    else if (a.p === 'wolny' && !(x.wr + F.wolny.przerwa > stan.runda)) { x.wr = stan.runda; for (const o of obcy) Z.zmienRelacje(stan, n, o, F.wolny.relacje); }
    zmiana(stan, obcy.concat(Z.wladcyObszaru(stan, a.o))); wpis(stan, `${Z.ZASADY_OBSZARU[a.p].ikona} ${obsz(a.o)}: ${Z.ZASADY_OBSZARU[a.p].nazwa.toLowerCase()}. Decyzja: ${naz(stan, n)}.`, 'wazne', [n].concat(obcy)); return { ok: true, tekst: `${obsz(a.o)}: ${Z.ZASADY_OBSZARU[a.p].nazwa.toLowerCase()}.` };
  };

  X.runda.push(stan => {
    for (const k of (stan.eks.kol || NIC).slice()) for (const n of k.c.slice()) {   // rozpad: wojna, zerwane relacje, brak placówki
      if (!k.c.includes(n) || !stan.eks.kol || !stan.eks.kol.includes(k)) continue; const zlo = inni(stan, k, n).find(x => Z.wWojnie(stan, n, x) || Z.relacja(stan, n, x) < F.zerwanie);
      if (zyje(stan, n) && Z.mocarstwo(stan, n) && obecny(stan, n, k.o) && !zlo) continue; const l = k.c.slice(); wypisz(stan, k, n); wpis(stan, `🤝 Koalicja o obszar ${obsz(k.o)} traci członka: ${naz(stan, n)}.`, 'dyplomacja', l.filter(x => zyje(stan, x)));
    }
    const wl = stan.eks.wl = stan.eks.wl || {};
    for (const o of Z.obszarySporne(stan)) {
      const n = Z.panujeNad(stan, o), x = wl[o]; if ((x ? x.n : null) !== n) {
        const l = Z.wladcyObszaru(stan, o); if (n) { wl[o] = { n, od: stan.runda, p: 'oplaty', r: stan.runda }; wpis(stan, `👑 ${obsz(o)}: władzę ${l.length > 1 ? 'przejmuje koalicja' : 'przejmuje'} ${l.map(y => naz(stan, y)).join(', ')}.`, 'wazne', X.mocarstwa(stan)); for (const y of l) stan.narody[y].licz.wladza = (stan.narody[y].licz.wladza || 0) + 1; } else delete wl[o]; stan.eks.v++;
      } else if (x && x.p === 'zamk' && x.do <= stan.runda) { x.p = 'oplaty'; delete x.do; stan.eks.v++; wpis(stan, `${obsz(o)}: obszar znów otwarty.`, 'wazne', Z.obcyObszaru(stan, o).concat(n)); X.odswiez(stan, Z.obcyObszaru(stan, o).concat(n)); }
    }
  });
  Z.haki.upadek.push((stan, n) => { const e = stan.eks; if (!e || !e.kol) return; for (const k of e.kol) k.c = k.c.filter(x => x !== n); e.kol = e.kol.filter(k => k.c.length > 1); if (!e.kol.length) delete e.kol; e.v++; });

  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    if (!stan.eks || !Z.mocarstwo(stan, n) || stan.runda < F.od) return;
    const z = Z.obszarySporne(stan).find(o => Z.zasadyObszaru(stan, o) === 'zamk' && obecny(stan, n, o) && Z.obcyWObszarze(stan, n, o) && !Z.koalicjaObszaru(stan, n, o)); if (z) dodaj({ id: 'zamk', w: 63, t: `${obsz(z)}: obszar zamknięty przed tobą. Zbierz koalicję.`, okno: `ekspansja:${z}` });
    const b = Z.obszarySporne(stan).find(o => { const u = Z.udzialWObszarze(stan, o).w, br = Z.potrzebaPanowania(stan, o) - (u[n] || 0); return !Z.wladcyObszaru(stan, o).length && u[n] && br > 0 && !Z.koalicjaObszaru(stan, n, o) && Object.keys(u).some(x => x !== n && u[x] >= br && Z.relacja(stan, n, x) >= F.relacje && !Z.bladKoalicji(stan, n, x, o)); }); if (b) dodaj({ id: 'kol', w: 44, t: `${obsz(b)}: z jednym sojusznikiem zdobędziesz tu władzę.`, okno: `ekspansja:${b}` });
  });

  // ---- Komputer ---------------------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A0) => {
    X.ocena.push((stan, n, id, S) => {   // blisko większości: dołożyć placówkę; obcy blok rządzi: odebrać mu ją
      if (!Z.PANOWANIE[S.o]) return 0; const b = Z.blokiObszaru(stan, S.o).find(x => x.c.includes(n)), w = Z.wladcyObszaru(stan, S.o), p = Z.prowadzi(stan, id), moj = b && b.c.includes(p); let o = Z.ulubionyObszar(stan, n, S.o) ? 0.4 : 0;
      if (b && !w.includes(n) && !moj) { const br = Z.potrzebaPanowania(stan, S.o) - b.ile; o += br <= 1 ? 0.6 : br === 2 ? 0.35 : 0; } if (w.length && !w.includes(n) && p && w.includes(p) && Z.poziomPlacowki(stan, p, id) <= Z.poziomPlacowki(stan, n, id) + 1) o += 0.25; if (Z.obcyWObszarze(stan, n, S.o)) o -= 0.15; return o;
    });
    // każde państwo stawia na dwa obszary, żeby o każdy walczyło kilku mocnych, a nie wszyscy po trochu
    Z.ulubionyObszar = (stan, n, o) => Z.obszarySporne(stan).map(x => [A0.gust(stan, n, 'obszar' + x), x]).sort((a, b) => b[0] - a[0]).slice(0, 2).some(x => x[1] === o);
    const mysli = (stan, n) => {
      if (stan.runda < F.od) return; const ag = stan.narody[n].agresja || 0;
      for (const o of Z.obszarySporne(stan)) {
        if (!obecny(stan, n, o)) continue; const w = Z.wladcyObszaru(stan, o), k = Z.koalicjaObszaru(stan, n, o);
        if (w[0] === n) {   // rządzi: czasem zamyka obszar rywalom, spokojny otwiera go sąsiadom
          const zas = Z.zasadyObszaru(stan, o), obcy = Z.obcyObszaru(stan, o), zly = obcy.some(x => Z.relacja(stan, n, x) < -20); if (zas === 'oplaty' && zly && W.los(stan) < 0.03 + ag * 0.15 && !Z.bladZasad(stan, n, o, 'zamk')) { Z.akcja(stan, n, { typ: 'ekspansja', co: 'zasady', o, p: 'zamk' }); return; }
          if (zas === 'oplaty' && ag < 0.25 && A0.gust(stan, n, 'wolny' + o) < 0.15 && W.los(stan) < 0.05) { Z.akcja(stan, n, { typ: 'ekspansja', co: 'zasady', o, p: 'wolny' }); return; } continue;
        }
        if (k && k.c.length >= F.max) continue; const obcy = w.length && !w.includes(n) && Z.obcyWObszarze(stan, n, o), sz = obcy ? (Z.zasadyObszaru(stan, o) === 'zamk' ? 0.45 : 0.25) : w.length ? 0 : 0.18; if (W.los(stan) >= sz) continue;
        const blok = Z.blokiObszaru(stan, o), sil = x => { const b = blok.find(q => q.c.includes(x)); return b ? b.ile : 0; };   // najchętniej z tym, kto daje większość
        const l = X.mocarstwa(stan).filter(x => !w.includes(x) && !Z.bladKoalicji(stan, n, x, o) && Z.relacja(stan, n, x) >= (obcy ? -10 : 5)).map(x => [x, sil(x) * 15 + Z.relacja(stan, n, x) + (sil(x) + sil(n) >= Z.potrzebaPanowania(stan, o) ? 40 : 0)]).sort((a, b) => b[1] - a[1]).map(x => x[0]); if (l.length && (sil(n) || sil(l[0]))) { Z.akcja(stan, n, { typ: 'ekspansja', co: 'koalicja', cel: l[0], o }); return; }
      }
    };
    (X.ai = X.ai || []).push((stan, n) => mysli(stan, n));
  });
})(typeof window !== 'undefined' ? window : globalThis);
