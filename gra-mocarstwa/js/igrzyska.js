// ============================================================================
//  MOCARSTWA – igrzyska: zgłoszenia miast, 3 tury przygotowań, bojkoty, medale i nagrody
//  stan.igr = { nr, faza: 'zgloszenia' | 'przygotowania', do: tura końca fazy, of: { państwo: { m, ile } }, g: gospodarz, m: miasto,
//    pr: { stadiony, wioska, ochrona, promocja } (0–3), tr: { państwo: 0–3 }, bo: [państwa z bojkotem], h: [ostatnie igrzyska] }
//  Gospodarz: N.tur = { ile, do } (turyści), miasto: m.igr = poziom pamiątki po igrzyskach (na stałe). Okno: js/okno-igrzysk.js.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, wpis, doplata, dodajUlamek } = W;
  const F = Z.ZASADY.igrzyska = {
    od: 4, co: 12, zgloszenia: 2, przygotowania: 3, min: 2,        // pierwsze zgłoszenia od tury „od”, następne co „co” tur; najmniej tyle mocarstw
    oferty: [20, 40, 60, 90], zwrot: 0.5, miasto: 4,               // stawki, zwrot dla przegranych, najmniejszy poziom miasta
    przygotowanie: { max: 3, koszt: [0, 10, 14, 20] },
    trening: { max: 3, koszt: [0, 6, 9, 13], sila: 0.25 },
    gospodarz: { poparcie: 0.6, poparcieZa: 0.12, relacje: 5, promocja: 2, wplywy: 2, wplywyZa: 1, kraje: 6, krajeZa: 2, turysci: 3, turysciZa: 2, tury: 6, pkb: 0.05, pkbZa: 0.04, medale: 0.25, wstyd: 4 },
    zamach: { szansa: 0.24, ochrona: 0.08, strata: 0.5 },
    podium: [{ poparcie: 0.5, relacje: 4, wplywy: 1.5 }, { poparcie: 0.35, relacje: 3, wplywy: 1 }, { poparcie: 0.2, relacje: 2, wplywy: 0.5 }],
    bojkot: { relacje: 15, przyjaciele: 3, nagroda: 0.08, prog: -40 }, medali: 100
  };
  Z.PRZYGOTOWANIA = {
    stadiony: { nazwa: 'Stadiony', ikona: '🏟️', opis: `turyści +${F.gospodarz.turysciZa * 10} mln $ na turę, więcej medali` },
    wioska: { nazwa: 'Wioska i metro', ikona: '🏘️', opis: `miasto na stałe +${Math.round(F.gospodarz.pkbZa * 100)}% PKB` },
    ochrona: { nazwa: 'Ochrona', ikona: '👮', opis: `ryzyko zamachu −${Math.round(F.zamach.ochrona * 100)} pkt` },
    promocja: { nazwa: 'Promocja', ikona: '📺', opis: `wpływy +${F.gospodarz.wplywyZa}%, relacje +${F.gospodarz.promocja}` }
  };
  const zle = blad => ({ ok: false, blad }), ok = tekst => ({ ok: true, tekst }), czlowiek = N => N.gracz === 'czlowiek', naz = (stan, n) => stan.narody[n].nazwa, wl = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const los = W.ciag('losIg', 0x3D11E7B9), moc = stan => Object.keys(stan.narody).filter(n => stan.narody[n].zyje && Z.mocarstwo(stan, n)).sort();
  const suma = I => Object.values(I.pr).reduce((a, b) => a + b, 0), udzial = (stan, I) => moc(stan).filter(n => !I.bo.includes(n) && (n === I.g || !Z.wWojnie(stan, n, I.g)));
  Z.igrzyska = stan => (stan.igr && stan.igr.faza ? stan.igr : null);
  Z.igrzyskaZa = stan => { const od = Math.max(F.od, (stan.igr || {}).nast || F.od); return Math.max(0, od - stan.runda); };
  // ile tur jeszcze, licząc obecną: zmiany igrzysk zachodzą na koniec tury
  Z.igrzyskaTury = stan => { const I = Z.igrzyska(stan); return Math.max(1, (I ? I.do - stan.runda : Z.igrzyskaZa(stan)) + 1); };
  // zwykle miasto poziomu „miasto”; gdy nikt takiego nie ma, wystarcza poziom największego miasta mocarstw
  Z.progIgrzysk = stan => { let naj = 1; for (const n of moc(stan)) for (const m of Z.miasta(stan, n)) if (m.poz >= F.miasto) return F.miasto; else if (m.poz > naj) naj = m.poz; return naj; };
  Z.miastaIgrzysk = (stan, n) => Z.miasta(stan, n).filter(m => m.poz >= Z.progIgrzysk(stan) && !m.wl && !m.okr && !(m.za > 0)).sort((a, b) => b.poz - a.poz || (a.id < b.id ? -1 : 1));
  Z.cenaIgrzysk = (stan, n, x) => zaokr(x * doplata(stan.narody[n]));
  // siła zgłoszenia: stawka, miasto, poparcie i relacje z innymi mocarstwami; niedawny gospodarz ma mniej
  Z.ocenaZgloszenia = function (stan, n, id, ile) {
    const m = Z.miasto(stan, id), l = moc(stan).filter(x => x !== n), rel = l.length ? l.reduce((a, x) => a + Z.relacja(stan, n, x), 0) / l.length : 0;
    return Math.round(ile + (m ? m.poz * 5 : 0) + rel * 0.5 + stan.narody[n].d.stabilnosc * 3 - (((stan.igr || {}).h || []).some(x => x.g === n) ? 35 : 0) - (Z.wrogowie(stan, n).length ? 25 : 0));
  };
  Z.bladIgrzysk = function (stan, n, a) {
    const I = Z.igrzyska(stan), N = stan.narody[n]; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (!I) return 'Teraz nie ma igrzysk.';
    const kasa = x => (N.skarb < x ? `Za mało pieniędzy (potrzeba ${Z.kasa(x)}).` : null);
    if (a.co === 'zglos') {
      if (I.faza !== 'zgloszenia') return 'Zgłoszenia już się skończyły.'; if (I.of[n]) return 'Miasto jest już zgłoszone.';
      if (!Z.miastaIgrzysk(stan, n).some(m => m.id === a.m)) return `Potrzeba miasta na poziomie co najmniej ${Z.progIgrzysk(stan)}.`;
      return F.oferty.includes(a.ile) ? kasa(Z.cenaIgrzysk(stan, n, a.ile)) : 'Wybierz jedną ze stawek.';
    }
    if (I.faza !== 'przygotowania') return 'Najpierw trzeba wybrać gospodarza.';
    if (a.co === 'przygotuj') { if (I.g !== n) return 'To zadanie gospodarza.'; if (!wl(Z.PRZYGOTOWANIA, a.k)) return 'Nie ma takiej budowy.'; if (I.pr[a.k] >= F.przygotowanie.max) return 'Gotowe.'; return I.prR && I.prR[a.k] === stan.runda ? 'Już w tej turze.' : kasa(Z.cenaIgrzysk(stan, n, F.przygotowanie.koszt[I.pr[a.k] + 1])); }
    if (a.co === 'trening') { const p = I.tr[n] || 0; if (I.bo.includes(n)) return 'Bojkotujesz te igrzyska.'; return p >= F.trening.max ? 'Reprezentacja jest gotowa.' : kasa(Z.cenaIgrzysk(stan, n, F.trening.koszt[p + 1])); }
    if (a.co === 'bojkot') return I.g === n ? 'Jesteś gospodarzem.' : I.bo.includes(n) ? 'Już bojkotujesz.' : null;
    return 'Nieznane polecenie.';
  };
  AKCJE.igrzyska = function (stan, n, a, N) {
    const b = Z.bladIgrzysk(stan, n, a); if (b) return zle(b); const I = stan.igr, plac = x => { N.skarb = zaokr(N.skarb - Z.cenaIgrzysk(stan, n, x)); };
    if (a.co === 'zglos') { plac(a.ile); I.of[n] = { m: a.m, ile: a.ile, zap: Z.cenaIgrzysk(stan, n, a.ile) }; wpis(stan, `🏅 ${N.nazwa} zgłasza miasto ${Z.miasto(stan, a.m).n} do organizacji igrzysk.`, 'dyplomacja', moc(stan)); return ok(`Zgłoszono: ${Z.miasto(stan, a.m).n}.`); }
    if (a.co === 'przygotuj') { plac(F.przygotowanie.koszt[I.pr[a.k] + 1]); I.pr[a.k]++; (I.prR = I.prR || {})[a.k] = stan.runda; return ok(`${Z.PRZYGOTOWANIA[a.k].nazwa}: poziom ${I.pr[a.k]}.`); }
    if (a.co === 'trening') { plac(F.trening.koszt[(I.tr[n] || 0) + 1]); I.tr[n] = (I.tr[n] || 0) + 1; return ok(`Trening reprezentacji: poziom ${I.tr[n]}.`); }
    I.bo.push(n); delete I.tr[n]; Z.zmienRelacje(stan, n, I.g, -F.bojkot.relacje); for (const x of moc(stan)) if (x !== n && x !== I.g && Z.relacja(stan, x, I.g) < F.bojkot.prog) Z.zmienRelacje(stan, n, x, F.bojkot.przyjaciele);
    wpis(stan, `🏅 ${N.nazwa} bojkotuje igrzyska w państwie ${naz(stan, I.g)}.`, 'dyplomacja', moc(stan)); return ok(`Bojkot ogłoszony. Relacje z państwem ${naz(stan, I.g)} −${F.bojkot.relacje}.`);
  };
  // siła reprezentacji: wielkość gospodarki, nauka, trening, własne stadiony
  Z.silaReprezentacji = (stan, n) => { const I = stan.igr, N = stan.narody[n]; return (1 + Math.sqrt(Math.max(0, Z.pkbBudynkow(stan, n))) / 4 + Math.max(0, N.d.technologia) * 0.12) * (1 + F.trening.sila * (I.tr[n] || 0)) * (n === I.g ? 1 + F.gospodarz.medale + 0.05 * I.pr.stadiony : 1); };
  function koniec(stan) {
    const I = stan.igr, G = F.gospodarz, g = I.g, N = stan.narody[g], m = Z.miasto(stan, I.m), l = udzial(stan, I), s = suma(I), h = { r: stan.runda, rok: stan.rok, g, m: m ? m.n : '', med: [], bo: I.bo.slice() };
    const sily = l.map(n => [n, Math.pow(Z.silaReprezentacji(stan, n) * (0.7 + 0.6 * los(stan)), 2.5)]), raz = sily.reduce((a, x) => a + x[1], 0);
    h.med = sily.map(([n, x]) => [n, Math.round(F.medali * x / raz)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    h.med.slice(0, 3).forEach(([n], i) => { const P = F.podium[i]; dodajUlamek(stan.narody[n], 'stabilnosc', P.poparcie); for (const x of l) if (x !== n) Z.zmienRelacje(stan, n, x, P.relacje); for (const k of Z.krajeZWplywem(stan, n, 5).sort((a, b) => Z.wplyw(stan, b, n) - Z.wplyw(stan, a, n) || (a < b ? -1 : 1)).slice(0, 5)) WP.zmien(stan, k, n, P.wplywy); stan.narody[n].licz.medale = (stan.narody[n].licz.medale || 0) + 1; });
    for (const [n, ile] of h.med) if (czlowiek(stan.narody[n])) stan.narody[n].raport.push(`🏅 Igrzyska: ${ile} medali, miejsce ${h.med.findIndex(x => x[0] === n) + 1}.`);
    const zamach = los(stan) < Math.max(0, F.zamach.szansa - F.zamach.ochrona * I.pr.ochrona), mn = (zamach ? F.zamach.strata : 1) * Math.max(0.3, 1 - F.bojkot.nagroda * I.bo.length); h.zamach = zamach ? 1 : 0;
    if (s < G.wstyd) { dodajUlamek(N, 'stabilnosc', -0.3); h.wstyd = 1; }
    else dodajUlamek(N, 'stabilnosc', zaokr((G.poparcie + G.poparcieZa * s) * mn, 100));
    for (const x of l) if (x !== g) Z.zmienRelacje(stan, g, x, Math.round((G.relacje + G.promocja * I.pr.promocja) * mn));
    const kr = Z.maleKraje(stan).filter(k => !Z.wWojnie(stan, g, k)).sort((x, y) => Z.wplyw(stan, y, g) - Z.wplyw(stan, x, g) || Z.relacja(stan, g, y) - Z.relacja(stan, g, x) || (x < y ? -1 : 1)).slice(0, G.kraje + G.krajeZa * I.pr.promocja);
    for (const k of kr) WP.zmien(stan, k, g, (G.wplywy + G.wplywyZa * I.pr.promocja) * mn);
    N.tur = { ile: zaokr((G.turysci + G.turysciZa * I.pr.stadiony) * mn), do: stan.runda + G.tury };
    if (m && m.kto === g) m.igr = Math.min(6, (m.igr || 0) + 1 + I.pr.wioska);
    N.licz.igrzyska = (N.licz.igrzyska || 0) + 1; W.synchronizuj(stan, g);
    wpis(stan, `🏅 Igrzyska w mieście ${h.m}: najwięcej medali ma ${h.med.slice(0, 3).map(([n, x]) => `${naz(stan, n)} (${x})`).join(', ')}.${zamach ? ' ⚠ Zamach podczas igrzysk zepsuł święto.' : ''}${h.wstyd ? ` Gospodarz (${N.nazwa}) nie zdążył z przygotowaniami.` : ''}`, 'wazne', moc(stan));
    stan.igr = { h: (I.h || []).concat(h).slice(-3), nr: I.nr, nast: stan.runda + F.co - F.zgloszenia - F.przygotowania };
  }
  Z.premiaMiastaPoIgrzyskach = m => (m.igr ? F.gospodarz.pkb + F.gospodarz.pkbZa * (m.igr - 1) : 0);
  Z.haki.dochod.push((stan, n) => { const t = stan.narody[n].tur; return t && t.do >= stan.runda ? t.ile : 0; });
  Z.haki.runda.push(stan => {
    const l = moc(stan), I = Z.igrzyska(stan);
    if (!I) {
      if (Z.igrzyskaZa(stan) || l.length < F.min || !l.some(n => Z.miastaIgrzysk(stan, n).length)) return;
      stan.igr = { h: (stan.igr || {}).h || [], nr: ((stan.igr || {}).nr || 0) + 1, faza: 'zgloszenia', do: stan.runda + F.zgloszenia, of: {}, pr: { stadiony: 0, wioska: 0, ochrona: 0, promocja: 0 }, tr: {}, bo: [] };
      wpis(stan, `🏅 Ruszają zgłoszenia do organizacji igrzysk. Czas: ${F.zgloszenia} tury.`, 'wazne', l); return;
    }
    if (I.faza === 'zgloszenia') {
      if (stan.runda < I.do) return;
      const of = Object.entries(I.of).filter(([n, x]) => l.includes(n) && Z.miastaIgrzysk(stan, n).some(m => m.id === x.m)).map(([n, x]) => [n, Z.ocenaZgloszenia(stan, n, x.m, x.ile) + los(stan) * 15]).sort((a, b) => b[1] - a[1]);
      if (!of.length) { for (const [n, x] of Object.entries(I.of)) if (stan.narody[n].zyje) stan.narody[n].skarb = zaokr(stan.narody[n].skarb + x.zap); wpis(stan, '🏅 Nikt nie chce organizować igrzysk. Zostają odwołane.', 'wazne', l); stan.igr = { h: I.h, nr: I.nr, nast: stan.runda + F.co - F.zgloszenia }; return; }
      I.g = of[0][0]; I.m = I.of[I.g].m; I.faza = 'przygotowania'; I.do = stan.runda + F.przygotowania;
      for (const [n, x] of Object.entries(I.of)) if (n !== I.g && stan.narody[n].zyje) { stan.narody[n].skarb = zaokr(stan.narody[n].skarb + x.zap * F.zwrot); if (czlowiek(stan.narody[n])) stan.narody[n].raport.push(`🏅 Igrzyska przypadły innemu miastu. Zwrot: ${Z.kasa(zaokr(x.zap * F.zwrot))}.`); }
      I.of = {}; wpis(stan, `🏅 Igrzyska zorganizuje ${naz(stan, I.g)} (${Z.miasto(stan, I.m).n}). Start za ${F.przygotowania} tury.`, 'wazne', l); return;
    }
    const m = Z.miasto(stan, I.m);
    if (!stan.narody[I.g].zyje || !m || m.kto !== I.g || m.okr) { wpis(stan, '🏅 Igrzyska odwołane: gospodarz stracił miasto.', 'wazne', l); stan.igr = { h: I.h, nr: I.nr, nast: stan.runda + F.co }; return; }
    if (stan.runda >= I.do) koniec(stan);
  });
  // ---- Komputer --------------------------------------------------------------------------------------------------------------
  Z.haki.tura.push((stan, n, N) => {
    if (N.tur && N.tur.do < stan.runda) delete N.tur;
    const I = Z.igrzyska(stan); if (!I || czlowiek(N) || !Z.mocarstwo(stan, n)) return; const akc = a => Z.akcja(stan, n, Object.assign({ typ: 'igrzyska' }, a)).ok, stac = (x, ile) => N.skarb > Z.cenaIgrzysk(stan, n, x) * ile;
    if (I.faza === 'zgloszenia') { const m = Z.miastaIgrzysk(stan, n)[0]; if (m && !I.of[n] && !Z.wrogowie(stan, n).length && Object.keys(I.of).length < 6 && los(stan) < 0.25) { const x = F.oferty.filter(q => stac(q, 3.5)).pop(); if (x) akc({ co: 'zglos', m: m.id, ile: x }); } return; }
    if (I.g === n) { for (const k of ['stadiony', 'promocja', 'wioska', 'ochrona']) if (I.pr[k] < F.przygotowanie.max && stac(F.przygotowanie.koszt[I.pr[k] + 1], suma(I) < F.gospodarz.wstyd ? 1.2 : 4)) akc({ co: 'przygotuj', k }); }
    else if (!I.bo.includes(n) && (Z.wWojnie(stan, n, I.g) || Z.relacja(stan, n, I.g) < F.bojkot.prog) && los(stan) < 0.35) { akc({ co: 'bojkot' }); return; }
    if ((I.tr[n] || 0) < F.trening.max && stac(F.trening.koszt[(I.tr[n] || 0) + 1], 6) && los(stan) < 0.4) akc({ co: 'trening' });
  });
  Z.haki.upadek.push((stan, n) => { const I = Z.igrzyska(stan); if (!I) return; delete I.of[n]; delete I.tr[n]; I.bo = I.bo.filter(x => x !== n); });
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    const I = Z.igrzyska(stan); if (!I) return;
    if (I.faza === 'zgloszenia' && !I.of[n] && Z.miastaIgrzysk(stan, n).length && N.skarb > Z.cenaIgrzysk(stan, n, F.oferty[0])) dodaj({ id: 'igrZ', w: 50, t: 'Możesz zgłosić miasto do organizacji igrzysk.', okno: 'wplywy:igrzyska' });
    if (I.faza === 'przygotowania' && I.g === n && suma(I) < F.gospodarz.wstyd) dodaj({ id: 'igrP', w: 82, t: `Organizujesz igrzyska: przygotowania ${suma(I)} z ${F.gospodarz.wstyd} potrzebnych.`, okno: 'wplywy:igrzyska', wazne: I.do - stan.runda <= 1 });
  });
})(typeof window !== 'undefined' ? window : globalThis);
