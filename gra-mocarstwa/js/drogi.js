// ============================================================================
//  MOCARSTWA – kolejne drogi do zwycięstwa (etap 4): imperium, monopol, bankier świata, rząd cieni, wspólna wygrana bloku
//  Wspólna mechanika (postęp, alarm, wygrana): js/zwyciestwo.js. Liczby: ZASADY.drogi.
//  Stan: stan.kredyty = [{ id, od, dla, ile (zostało do spłaty), rata }] – kredyty między mocarstwami
//    N.krT = tura ostatniego udzielonego kredytu
//    N.cien = { l: { mocarstwo: poziom 1–3 }, sl (ślady), wyk (tura wykrycia), pr: { r, ile } (próby w turze), cz (tura ostatniej czystki) }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { zaokr, ogr, wpis, los } = W;
  const R = Z.ZASADY.drogi = {
    imperium: { 2026: 20, 1936: 20, mocarstwo: 3, minMoc: 4, ziemia: 0.5, tury: 6 },
    monopol: { prog: 0.5, surowce: { 2026: 3, 1936: 4 }, tury: 6 },
    bankier: { prog: 0.5, tury: 6, od: 6, co: 2, kwota: 0.8, odsetki: 0.25, czas: 30, max: 2, relacje: 5, minRel: -15 },
    cien: { od: 12, ile: 6, tury: 5, koszt: 14, szansa: 0.6, wpadka: 0.35, slady: 3, proby: 1, relacje: 20, rozpad: 0.03, czystka: { koszt: 18, przerwa: 4 } },
    blok: { min: 3, dodatek: 0.35, tury: 6 }
  };
  const naz = (stan, n) => stan.narody[n].nazwa, prog = Z.progDrogi;
  const mocarstwa = stan => Object.keys(stan.narody).filter(n => stan.narody[n].zyje && Z.mocarstwo(stan, n));
  const cena = (stan, n, k) => zaokr(k * Z.mnoznikCenBroni(stan, n) * (stan.narody[n].trud || 1)), poz = (N, k) => N.d[k] + ((N.ul || {})[k] || 0);
  const wylaczona = (stan, id) => (Z.drogaWlaczona(stan, id) ? null : 'Ta droga jest wyłączona w tej partii.');

  // ---- Imperium: państwa podbite (co najmniej połowa ich ziem) i satelity -------------------------------------------
  Z.podbite = function (stan, n) {
    const s = Z.swiat(stan);
    if (!s.podb) {
      const razem = {}, u = {}; s.podb = {};
      for (const t of Object.values(stan.t)) { razem[t.r] = (razem[t.r] || 0) + 1; if (t.w !== t.r) { const k = t.w + '|' + t.r; u[k] = (u[k] || 0) + 1; } }
      for (const [k, q] of Object.entries(u)) { const [w, r] = k.split('|'); if (q / razem[r] >= R.imperium.ziemia) (s.podb[w] = s.podb[w] || []).push(r); }
    }
    return s.podb[n] || [];
  };
  Z.imperium = function (stan, n) {
    const l = [...new Set(Z.podbite(stan, n).concat(Z.satelityNarodu(stan, n)))].filter(x => x !== n), gr = Z.scen(stan).grywalne || [], moc = l.filter(x => gr.includes(x) || stan.narody[x].gracz === 'czlowiek');
    return { moc, male: l.filter(x => !moc.includes(x)), pkt: moc.length * R.imperium.mocarstwo + l.length - moc.length };
  };
  Z.DROGI.imperium = { nazwa: 'Imperium', ikona: '🏛️', tury: R.imperium.tury, wplywyAI: 1.6, opis: 'podbite państwa i satelity', final: 'Od morza do morza powiewa jedna flaga.',
    stan: (stan, n) => { const I = Z.imperium(stan, n), jest = I.pkt, cel = prog(stan, R.imperium, 'imperium'), celM = Math.min(R.imperium.minMoc, Math.max(1, Math.floor(cel / R.imperium.mocarstwo / 1.5))); return { ok: jest >= cel && I.moc.length >= celM, czesci: [{ opis: 'Punkty imperium', jest, cel }, { opis: 'Podbite mocarstwa', jest: I.moc.length, cel: celM }] }; } };

  // ---- Monopol: wydobycie własne, satelitów i krajów ze strefy ---------------------------------------------------------
  Z.udzialyWydobycia = function (stan, n) {
    const s = Z.swiat(stan), moje = {};
    for (const x of new Set([n, ...Z.satelityNarodu(stan, n), ...Z.strefa(stan, n)])) for (const [k, q] of Object.entries(s.wyd[x] || {})) moje[k] = (moje[k] || 0) + q;
    return Z.KOPALINY.map(k => ({ s: k, u: s.sumaWyd[k] > 0 ? Math.min(1, (moje[k] || 0) / s.sumaWyd[k]) : 0 })).sort((a, b) => b.u - a.u || (a.s < b.s ? -1 : 1));
  };
  Z.DROGI.monopol = { nazwa: 'Monopol', ikona: '⛏️', tury: R.monopol.tury, wplywyAI: 1.4, opis: 'większość światowego wydobycia kilku surowców', final: 'Bez twojej zgody nie ruszy żadna fabryka na świecie.',
    stan: (stan, n) => { const cel = R.monopol.prog * 100, l = Z.udzialyWydobycia(stan, n).slice(0, prog(stan, R.monopol.surowce, 'monopol')); return { ok: l.every(x => x.u * 100 >= cel), czesci: l.map(x => ({ opis: Z.SUROWCE[x.s].nazwa, jest: x.u * 100, cel, jedn: '%' })) }; } };

  // ---- Bankier świata: kredyty dla mocarstw ---------------------------------------------------------------------------------
  Z.kredyty = (stan, n) => (stan.kredyty || []).filter(k => k.od === n && stan.narody[k.dla].zyje);
  Z.dlugi = (stan, n) => (stan.kredyty || []).filter(k => k.dla === n && stan.narody[k.od].zyje);
  Z.dluznicy = (stan, n) => [...new Set(Z.kredyty(stan, n).map(k => k.dla).filter(x => Z.mocarstwo(stan, x)))];
  Z.celBankiera = stan => Math.max(2, Math.ceil((mocarstwa(stan).length - 1) * ((Z.scen(stan).progi || {}).bankier || R.bankier.prog)));
  Z.kwotaKredytu = (stan, cel) => zaokr(Math.max(15, Z.podatki(stan, cel).netto * R.bankier.kwota));
  Z.DROGI.bankier = { nazwa: 'Bankier świata', ikona: '🏦', tury: R.bankier.tury, wplywyAI: 0.6, opis: 'mocarstwa, które są ci winne pieniądze', final: 'Rządy się zmieniają, a rachunki zostają.',
    stan: (stan, n) => { const jest = Z.dluznicy(stan, n).length, cel = Z.celBankiera(stan); return { ok: jest >= cel, czesci: [{ opis: 'Dłużnicy', jest, cel }] }; } };
  // jeden nowy kredyt co kilka tur
  Z.przerwaKredytu = (stan, n) => { const r = Math.max(R.bankier.od, (stan.narody[n].krT || -99) + R.bankier.co); return stan.runda < r ? `Następny kredyt od tury ${r}.` : null; };
  W.NAZWY_PROP.kredyt = 'kredytu';
  Z.haki.propozycja.kredyt = {
    blad: (stan, n, cel) => wylaczona(stan, 'bankier') || (!Z.mocarstwo(stan, n) || !Z.mocarstwo(stan, cel) ? 'Kredyty są tylko między mocarstwami.' : Z.wWojnie(stan, n, cel) ? 'Jesteście w stanie wojny.' : Z.wyrzutek(stan, n) ? 'Świat zerwał z tobą handel.' : Z.przerwaKredytu(stan, n) ? Z.przerwaKredytu(stan, n)
      : Z.kredyty(stan, n).some(k => k.dla === cel) ? `${naz(stan, cel)} spłaca już twój kredyt.` : Z.dlugi(stan, cel).length >= R.bankier.max ? `${naz(stan, cel)} ma już ${R.bankier.max} kredyty.`
        : stan.narody[n].skarb < Z.kwotaKredytu(stan, cel) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.kwotaKredytu(stan, cel))}).` : null),
    przyjmij: (stan, p) => {
      const c = Z.kwotaKredytu(stan, p.do), A = stan.narody[p.od], B = stan.narody[p.do], ile = zaokr(c * (1 + R.bankier.odsetki));
      A.krT = stan.runda; A.skarb = zaokr(A.skarb - c); B.skarb = zaokr(B.skarb + c); (stan.kredyty = stan.kredyty || []).push({ id: stan.nastepneId++, od: p.od, dla: p.do, ile, rata: zaokr(ile / R.bankier.czas) });
      Z.zmienRelacje(stan, p.od, p.do, R.bankier.relacje); wpis(stan, `🏦 Bankier: ${B.nazwa} bierze kredyt ${Z.kasa(c)} (${A.nazwa}).`, 'dyplomacja', [p.od, p.do]);
    },
    ocen: (stan, p) => { const r = Z.relacja(stan, p.od, p.do); return r < R.bankier.minRel ? { zgoda: false, powod: `za słabe relacje (potrzeba ${R.bankier.minRel})` } : r < 10 && Z.postepDrogi(stan, p.od, 'bankier').p >= Z.ZASADY.zwyciestwo.alarm ? { zgoda: false, powod: 'nie chce ci pomóc w wygranej (potrzeba relacji 10)' } : true; },
    opis: (stan, p) => `proponuje ci <b>kredyt ${Z.kasa(Z.kwotaKredytu(stan, p.do))}</b> <span class="wyciszony">(${R.bankier.czas} rat, razem ${Z.kasa(Z.kwotaKredytu(stan, p.do) * (1 + R.bankier.odsetki))})</span>`
  };
  W.AKCJE.kredyt = function (stan, n, a, N) {
    if (a.co !== 'splac') return W.propozycja(stan, n, a.cel, { typ: 'kredyt' });
    const k = Z.dlugi(stan, n).find(x => x.id === Number(a.id));
    if (!k) return { ok: false, blad: 'Nie ma takiego kredytu.' };
    if (N.skarb < k.ile) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(k.ile)}).` };
    N.skarb = zaokr(N.skarb - k.ile); stan.narody[k.od].skarb = zaokr(stan.narody[k.od].skarb + k.ile); stan.kredyty = stan.kredyty.filter(x => x !== k);
    wpis(stan, `🏦 Bankier: ${N.nazwa} spłaca kredyt przed czasem (${naz(stan, k.od)}).`, 'dyplomacja', [n, k.od]);
    return { ok: true, tekst: `Kredyt spłacony: ${Z.kasa(k.ile)}.` };
  };
  Z.haki.tura.push((stan, n, N) => {
    for (const k of Z.dlugi(stan, n)) {
      const q = Math.min(k.rata, k.ile);
      if (N.skarb < q) { Z.zmienRelacje(stan, n, k.od, -3); N.raport.push(`🏦 ⚠ Brak pieniędzy na ratę kredytu (${naz(stan, k.od)}, ${Z.kasa(q)}).`); continue; }
      N.skarb = zaokr(N.skarb - q); k.ile = zaokr(k.ile - q); stan.narody[k.od].skarb = zaokr(stan.narody[k.od].skarb + q);
      if (k.ile < 0.05) { stan.kredyty = stan.kredyty.filter(x => x !== k); wpis(stan, `🏦 Bankier: ${N.nazwa} kończy spłacać kredyt (${naz(stan, k.od)}).`, 'dyplomacja', [n, k.od]); }
    }
    const dl = Z.dlugi(stan, n), kr = Z.kredyty(stan, n), suma = l => l.reduce((a, k) => a + Math.min(k.rata, k.ile), 0);
    if (dl.length) N.raport.push(`🏦 Raty twoich kredytów: ${Z.kasa(suma(dl))} na turę.`);
    if (kr.length) N.raport.push(`🏦 Raty od dłużników: ${Z.kasa(suma(kr))} na turę (${kr.length}).`);
  });
  Z.haki.wojna.push((stan, a, b) => { if (stan.kredyty) stan.kredyty = stan.kredyty.filter(k => !((k.od === a && k.dla === b) || (k.od === b && k.dla === a))); });

  // ---- Rząd cieni: tajni ludzie w rządach mocarstw (poziomy 1–3) -------------------------------------------------------------------
  Z.cien = (stan, n) => stan.narody[n].cien || { l: {}, sl: 0, wyk: 0, pr: { r: 0, ile: 0 }, cz: 0 };
  const wez = (stan, n) => { const N = stan.narody[n]; return N.cien || (N.cien = { l: {}, sl: 0, wyk: 0, pr: { r: 0, ile: 0 }, cz: 0 }); };
  Z.poziomCienia = (stan, n, cel) => Z.cien(stan, n).l[cel] || 0;
  Z.probyCienia = (stan, n) => { const p = Z.cien(stan, n).pr; return p.r === stan.runda ? p.ile : 0; };
  Z.szansaCienia = (stan, n, cel) => ogr(R.cien.szansa + 0.05 * (poz(stan.narody[n], 'wywiadZ') - poz(stan.narody[cel], 'wywiadW')) - 0.1 * Z.poziomCienia(stan, n, cel), 0.1, 0.9);
  Z.cenaCienia = (stan, n, cel) => cena(stan, n, R.cien.koszt * (1 + (cel ? Z.poziomCienia(stan, n, cel) : 0)));
  Z.cenaCzystki = (stan, n) => cena(stan, n, R.cien.czystka.koszt);
  Z.bladCienia = function (stan, n, cel) {
    const N = stan.narody[n], C = stan.narody[cel];
    if (wylaczona(stan, 'cien')) return wylaczona(stan, 'cien');
    if (!C || !C.zyje || cel === n || !Z.mocarstwo(stan, n) || !Z.mocarstwo(stan, cel)) return 'Tylko między mocarstwami.';
    if (stan.runda < R.cien.od) return `Od tury ${R.cien.od}.`;
    if (Z.poziomCienia(stan, n, cel) >= 3) return 'Ten rząd słucha już ciebie.';
    if (Z.probyCienia(stan, n) >= R.cien.proby) return R.cien.proby === 1 ? 'Jedna próba na turę.' : `Najwyżej ${R.cien.proby} próby na turę.`;
    return N.skarb < Z.cenaCienia(stan, n, cel) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.cenaCienia(stan, n, cel))}).` : null;
  };
  Z.bladCzystki = (stan, n) => (wylaczona(stan, 'cien') || (!Z.mocarstwo(stan, n) ? 'Tylko dla mocarstw.' : Z.cien(stan, n).cz && stan.runda - Z.cien(stan, n).cz < R.cien.czystka.przerwa ? `Następna czystka w turze ${Z.cien(stan, n).cz + R.cien.czystka.przerwa}.`
    : stan.narody[n].skarb < Z.cenaCzystki(stan, n) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.cenaCzystki(stan, n))}).` : null));
  Z.rzadyCienia = (stan, n) => Object.entries(Z.cien(stan, n).l).filter(([k, p]) => p >= 3 && stan.narody[k].zyje).map(x => x[0]);
  // komu służą ludzie w rządzie państwa k (wie o tym tylko logika i czystka)
  const obcy = (stan, k) => mocarstwa(stan).filter(n => n !== k && Z.poziomCienia(stan, n, k) > 0);
  const obniz = (C, cel) => { if (--C.l[cel] <= 0) delete C.l[cel]; };
  W.AKCJE.cien = function (stan, n, a, N) {
    if (a.co === 'czystka') {
      const bl = Z.bladCzystki(stan, n); if (bl) return { ok: false, blad: bl };
      N.skarb = zaokr(N.skarb - Z.cenaCzystki(stan, n)); wez(stan, n).cz = stan.runda; const l = obcy(stan, n);
      for (const x of l) { const C = wez(stan, x); obniz(C, n); C.sl++; Z.zmienRelacje(stan, n, x, -10); slady(stan, x); wpis(stan, `👥 ${N.nazwa} usuwa z rządu ludzi obcego wywiadu (${naz(stan, x)}).`, 'tajne', [n, x]); }
      return { ok: true, tekst: l.length ? `Czystka: usunięto ludzi, których przysłały: ${l.map(x => naz(stan, x)).join(', ')}.` : 'Czystka: w rządzie nie ma obcych ludzi.' };
    }
    const bl = Z.bladCienia(stan, n, a.cel); if (bl) return { ok: false, blad: bl };
    const C = wez(stan, n), sz = Z.szansaCienia(stan, n, a.cel), co = naz(stan, a.cel);
    N.skarb = zaokr(N.skarb - Z.cenaCienia(stan, n, a.cel)); C.pr = { r: stan.runda, ile: Z.probyCienia(stan, n) + 1 };
    if (los(stan) < sz) { C.l[a.cel] = (C.l[a.cel] || 0) + 1; return { ok: true, udana: true, tekst: `${co}: twoi ludzie w rządzie, poziom ${C.l[a.cel]} z 3.` }; }
    if (los(stan) >= R.cien.wpadka) return { ok: true, udana: false, tekst: `${co}: nie udało się, nikt nic nie zauważył.` };
    if (C.l[a.cel]) obniz(C, a.cel);
    C.sl++; Z.zmienRelacje(stan, n, a.cel, -R.cien.relacje); wpis(stan, `👥 ${co} łapie w swoim rządzie człowieka obcego wywiadu (${N.nazwa}).`, 'tajne', [n, a.cel]); slady(stan, n);
    return { ok: true, udana: false, tekst: `${co}: wpadka. Relacje −${R.cien.relacje}, ślady ${Math.min(C.sl, R.cien.slady)} z ${R.cien.slady}.` };
  };
  function slady(stan, n) {
    const C = wez(stan, n);
    if (C.wyk || C.sl < R.cien.slady) return;
    C.wyk = stan.runda; wpis(stan, `👥 ⚠ ${naz(stan, n)} buduje rząd cieni! Jego ludzie są w rządach: ${Object.keys(C.l).length}.`, 'wazne', mocarstwa(stan)); Z.notuj(stan, `👥 Wykryty rząd cieni: ${naz(stan, n)}`);
  }
  Z.haki.tura.push((stan, n, N) => {
    const C = N.cien; if (!C) return;
    for (const k of Object.keys(C.l)) {
      if (!stan.narody[k].zyje) { delete C.l[k]; continue; }
      if (los(stan) < R.cien.rozpad) { obniz(C, k); N.raport.push(`👥 ⚠ ${naz(stan, k)}: twój człowiek stracił stanowisko.`); }
      else if (C.l[k] >= 3) N.wglad[k] = Math.max(N.wglad[k] || 0, stan.runda);   // pełen wgląd w państwo
    }
  });
  Z.celCienia = stan => { const p = (Z.scen(stan).progi || {}).cien; return p === undefined ? R.cien.ile : p; };
  Z.DROGI.cien = { nazwa: 'Rząd cieni', ikona: '👥', tury: R.cien.tury, tajna: true, wplywyAI: 0.7, opis: 'twoi ludzie w rządach innych mocarstw', final: 'Na zdjęciach widać prezydentów. Rządzi ktoś, kogo na nich nie ma.',
    wykryta: (stan, n) => !!Z.cien(stan, n).wyk,
    stan: (stan, n) => { const l = Object.values(Z.cien(stan, n).l).sort((a, b) => b - a).slice(0, Z.celCienia(stan)), jest = Z.rzadyCienia(stan, n).length, cel = Z.celCienia(stan); return { ok: jest >= cel, p: l.reduce((a, x) => a + x, 0) / (3 * cel), czesci: [{ opis: 'Rządy', jest, cel }] }; } };

  // ---- Wspólna wygrana bloku ------------------------------------------------------------------------------------------------------------
  Z.stanBloku = function (stan, n) {
    const b = Z.blokMocarstwa(stan, n), moc = b ? b.moc.filter(x => stan.narody[x].zyje) : [];
    const kraje = new Set(); for (const x of moc) { for (const k of Z.strefa(stan, x)) kraje.add(k); for (const k of Z.satelityNarodu(stan, x)) if (Z.malyKraj(stan, k)) kraje.add(k); }
    const pokoj = !stan.wojny.some(w => [w.a, w.b].some(x => moc.includes(x)) && Z.mocarstwo(stan, w.a) && Z.mocarstwo(stan, w.b));
    return { moc, kraje: kraje.size, cel: Math.ceil(Z.celHegemona(stan) * (1 + R.blok.dodatek * (Math.max(moc.length, R.blok.min) - 1))), pokoj };
  };
  Z.DROGI.blok = { nazwa: 'Wspólna wygrana bloku', ikona: '🧩', tury: R.blok.tury, bezCelu: true, opis: 'blok mocarstw wygrywa razem', final: 'Nie jeden zwycięzca, a cały stół podpisów.',
    stan: (stan, n) => { const b = Z.stanBloku(stan, n), m = b.moc.length; return { ok: m >= R.blok.min && b.kraje >= b.cel && b.pokoj, p: Math.min(1, m / R.blok.min) * Math.min(1, b.kraje / b.cel) * (b.pokoj ? 1 : 0.8),
      czesci: [{ opis: 'Mocarstwa', jest: m, cel: R.blok.min }, { opis: 'Kraje razem', jest: b.kraje, cel: b.cel }, { opis: 'Pokój z mocarstwami', jest: b.pokoj ? 1 : 0, cel: 1 }] }; },
    wygrana: (stan, n, id) => Z.wygrana(stan, n, id, Z.stanBloku(stan, n).moc) };

  Z.haki.upadek.push((stan, n) => { if (stan.kredyty) stan.kredyty = stan.kredyty.filter(k => k.od !== n && k.dla !== n); delete stan.narody[n].cien; });

  // ---- Komputer --------------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A) => {
    A.ocenyKraju.push((stan, n, k, moj) => {
      const c = Z.celKomputera(stan, n);
      if (c === 'imperium') return moj >= 45 ? 1.8 : 0;   // dopycha wpływy do 100% – satelita bez wojny
      if (c === 'monopol') { const s = Z.swiat(stan), w = s.wyd[k] || {}; return Math.min(1.6, Object.entries(w).reduce((a, [x, q]) => a + (s.sumaWyd[x] ? q / s.sumaWyd[x] : 0), 0) * 25); }
      return 0;
    });
    const poprzednie = AI.zwyciestwo;
    AI.zwyciestwo = function (stan, n, N) {
      poprzednie(stan, n, N);
      if (!Z.mocarstwo(stan, n)) return;
      const cel = Z.celKomputera(stan, n), g = x => A.gust(stan, n, x + stan.runda), moc = mocarstwa(stan).filter(x => x !== n);
      if (cel === 'bankier' && !Z.przerwaKredytu(stan, n)) {
        let b = Math.min(N.skarb * 0.7, Math.max(0, Z.podatki(stan, n).netto) * 1.2);
        for (const x of moc.filter(x => !Z.haki.propozycja.kredyt.blad(stan, n, x)).map(x => ({ x, c: Z.kwotaKredytu(stan, x) })).sort((p, q) => p.c - q.c || (p.x < q.x ? -1 : 1))) {
          if (x.c > b) break;
          if (stan.narody[x.x].gracz === 'czlowiek' && (N.kredP || 0) > stan.runda) continue;
          if (stan.narody[x.x].gracz === 'czlowiek') N.kredP = stan.runda + 6;
          const w = Z.akcja(stan, n, { typ: 'kredyt', cel: x.x }); if (w.ok && w.zgoda !== false) b -= x.c;
        }
      }
      // dłużnik spłaca wcześniej, gdy bankier jest blisko wygranej
      for (const k of Z.dlugi(stan, n)) if (Z.bliskoWygranej(stan, k.od) >= 70 && Z.relacja(stan, n, k.od) < 10 && N.skarb > k.ile * 1.5 && g('spl' + k.id) < 0.3) Z.akcja(stan, n, { typ: 'kredyt', co: 'splac', id: k.id });
      if (cel === 'cien') for (let i = 0; i < R.cien.proby; i++) {
        const x = moc.filter(x => !Z.wSojuszu(stan, n, x) && !Z.bladCienia(stan, n, x)).map(x => ({ x, o: Z.szansaCienia(stan, n, x) + 0.35 * Z.poziomCienia(stan, n, x) })).sort((p, q) => q.o - p.o || (p.x < q.x ? -1 : 1))[0];
        if (!x || Z.cenaCienia(stan, n, x.x) > N.skarb * 0.35 || !Z.akcja(stan, n, { typ: 'cien', cel: x.x }).ok) break;
      }
      const jawni = moc.some(x => Z.cien(stan, x).wyk && Z.postepDrogi(stan, x, 'cien').p >= 0.4);
      if (g('czy') < (jawni ? 0.2 : 0.02) && Z.cenaCzystki(stan, n) < N.skarb * 0.3 && !Z.bladCzystki(stan, n)) Z.akcja(stan, n, { typ: 'cien', co: 'czystka' });
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
