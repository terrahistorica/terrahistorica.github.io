// ============================================================================
//  MOCARSTWA – władza nad krajem i podbitymi ziemiami (31.12): tajna policja (budżet i rozkazy), kierunek rozwoju satelity,
//  wywłaszczanie placówek w ekspansjach. Wkroczenie wojsk do satelity: js/satelity.js (nakaz „wkrocz”).
//  Okna: js/okno-policji.js (Kraj → Tajna policja) i js/okno-satelity.js. Objaśnienia: js/opisy.js.
//  Stan: N.tp = { b: budżet 0–4, r: { 'rozkaz|kraj': tura }, inw: { kraj: do tury }, god: { kraj: do tury }, wl: { kraj: 1 (lokalne władze) }, ile: { r, n } }
//        stan.satelity[i].u.kier = { co, od } – kierunek rozwoju; poziom rośnie z czasem
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, X = Z.EKS, { AKCJE, zaokr, ogr, wpis, zywy, los, doplata, dodajUlamek } = W;
  const F = Z.ZASADY.wladza = {
    policja: {
      koszt: [0, 3, 6, 10, 15],              // co turę (×10 mln $, rośnie z dochodem państwa)
      opor: 1, wplywy: 0.2, wplywyMod: 0.03, wplywyOd: 10,   // za poziom: opór satelitów i okupowanych ziem na turę, wpływy na turę w krajach od „wplywyOd” %, siła działań za granicą
      poparcie: 0.12, oslona: 0.15, wykrycie: 0.04           // za poziom: mniejsze poparcie, słabsza obca opozycja i ryzyko przewrotu, łatwiejsze wykrycie obcych pieniędzy
    },
    // rozkazy: poziom = od jakiego budżetu, gdzie: kraj (własny), sat (satelita), okup (ziemie okupowane), obcy (inne państwo)
    rozkazy: {
      propaganda: { nazwa: 'Propaganda', ikona: '📢', poziom: 1, koszt: 4, przerwa: 2, gdzie: ['kraj', 'sat', 'okup'], opor: -6, poparcie: 0.3 },
      aresztowania: { nazwa: 'Aresztowania', ikona: '🚔', poziom: 1, koszt: 6, przerwa: 3, gdzie: ['kraj', 'sat', 'okup'], opor: -12, poparcie: 0.2, swiat: 1 },
      inwigilacja: { nazwa: 'Inwigilacja', ikona: '👁️', poziom: 1, koszt: 7, przerwa: 5, gdzie: ['kraj', 'sat', 'okup'], tury: 5, coTure: -2 },
      wladze: { nazwa: 'Lokalne władze', ikona: '🏛️', poziom: 1, koszt: 12, przerwa: 999, gdzie: ['okup'], opor: -15, coTure: -1 },
      godzina: { nazwa: 'Godzina policyjna', ikona: '🌙', poziom: 2, koszt: 5, przerwa: 4, gdzie: ['okup'], tury: 3, coTure: -5, swiat: 1 },
      czystka: { nazwa: 'Czystka', ikona: '🧹', poziom: 2, koszt: 12, przerwa: 5, gdzie: ['kraj', 'sat', 'okup'], opor: -25, poparcie: -0.6, swiat: 3 },
      zamach: { nazwa: 'Zamach', ikona: '🗡️', poziom: 3, koszt: 22, przerwa: 6, gdzie: ['obcy'], szansa: 0.35, max: 0.7, wykrycie: 0.5, cel: 1.5, wplywy: 20, relacje: 40, swiat: 8, casus: 5 }
    },
    naTure: [0, 1, 2, 2, 3],                  // ile rozkazów na turę przy danym budżecie
    kierunki: { max: 5, co: 2, koszt: 8, przerwa: 4 },
    wywlaszczenie: { opor: 8, czesc: 0.5 }
  };
  // za każdy poziom (1–5): co z tego ma patron, a co kraj
  Z.KIERUNKI_SAT = {
    przemysl: { nazwa: 'Surowce i przemysł', ikona: '⛏️', surowce: 0.08, opis: p => `wydobycie dla ciebie +${Math.round(8 * p)}%` },
    pieniadze: { nazwa: 'Pieniądze i handel', ikona: '💰', podatki: 0.06, opis: p => `jego podatki +${Math.round(6 * p)}%` },
    wojsko: { nazwa: 'Wojsko i broń', ikona: '🪖', armia: 0.05, sila: 0.01, opis: p => `twoja siła wojska +${Math.round(p)}%, jego armia +${Z.liczba(0.05 * p * Z.DZIALY.wojsko.jedn.krok, 1)} tys. na turę` },
    nauka: { nazwa: 'Nauka', ikona: '🔬', nauka: 0.03, opis: p => `twoi naukowcy +${Z.liczba(0.03 * p * Z.DZIALY.technologia.jedn.krok, 1)} tys. na turę` },
    dobrobyt: { nazwa: 'Dobrobyt', ikona: '🏡', opor: -0.8, wplywy: 0.02, opis: p => `opór −${Z.liczba(0.8 * p, 1)} na turę, twoje działania o wpływy +${Math.round(2 * p)}%` }
  };
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, raport = (N, t) => { if (N.gracz === 'czlowiek') N.raport.push(t); };
  const tur = t => `${t} ${t === 1 ? 'turę' : t % 10 >= 2 && t % 10 <= 4 && (t < 10 || t > 20) ? 'tury' : 'tur'}`;
  const cena = (stan, n, k) => zaokr(k * Z.mnoznikCenBroni(stan, n) * doplata(stan.narody[n]));
  const wpisSat = (stan, p, s) => (stan.satelity || []).find(x => x.p === p && x.s === s) || null;
  const protest = Z.protestSwiata = (stan, n, s, ile) => { for (const x of Object.keys(stan.narody)) if (x !== n && x !== s && stan.narody[x].zyje && Z.relacja(stan, n, x) > Z.ZASADY.zaleznosc.gniew.dno) Z.urazPodboju(stan, n, x, Z.mocarstwo(stan, x) ? ile : ile / 2, s); };

  // ---- Tajna policja: budżet --------------------------------------------------------------------------------------------------------------
  Z.tajnaPolicja = (stan, n) => { const x = (stan.narody[n] || {}).tp; return (x && x.b) || 0; };
  Z.kosztPolicji = (stan, n, b) => cena(stan, n, F.policja.koszt[b === undefined ? Z.tajnaPolicja(stan, n) : b]);
  Z.rozkazowPolicji = (stan, n) => { const x = stan.narody[n].tp, lim = F.naTure[Z.tajnaPolicja(stan, n)]; return Math.max(0, lim - (x && x.ile && x.ile.r === stan.runda ? x.ile.n : 0)); };
  const aktywny = (stan, n, co, k) => { const x = (stan.narody[n] || {}).tp; return !!(x && x[co] && x[co][k] >= stan.runda); };
  Z.podInwigilacja = (stan, n, k) => aktywny(stan, n, 'inw', k);
  Z.godzinaPolicyjna = (stan, n, k) => aktywny(stan, n, 'god', k);
  // gdzie policja może działać: własny kraj, satelici, kraje pod okupacją: [{ k, r: 'kraj' | 'sat' | 'okup', op, ziem }]
  Z.terenyPolicji = function (stan, n) {
    const w = [{ k: n, r: 'kraj', op: null }].concat(Z.satelityNarodu(stan, n).map(k => ({ k, r: 'sat', op: Z.nakazy(stan, n, k).op }))), g = {};
    for (const x of Z.okupacje(stan, n)) { const r = stan.t[x.t].r; (g[r] = g[r] || []).push(x.op); }
    for (const [k, l] of Object.entries(g)) w.push({ k, r: 'okup', op: Math.round(l.reduce((a, x) => a + x, 0) / l.length), ziem: l.length });
    return w;
  };
  const zmienOpor = (stan, n, k, r, ile) => {
    if (r === 'sat') { const x = wpisSat(stan, n, k); if (x) { x.u = x.u || { sur: {}, op: 0 }; x.u.op = ogr(Math.round((x.u.op + ile) * 10) / 10, 0, 100); } }
    else if (r === 'okup') { for (const x of Z.okupacje(stan, n)) if (stan.t[x.t].r === k) stan.t[x.t].ok.op = ogr(Math.round(x.op + ile), 1, 100); W.synchronizuj(stan, n); }
  };
  Z.szansaZamachuPolicji = (stan, n, cel) => { const R = F.rozkazy.zamach; return Math.round(ogr(R.szansa + 0.08 * (Z.tajnaPolicja(stan, n) - R.poziom) + 0.03 * (stan.narody[n].d.wywiadZ - stan.narody[cel].d.wywiadW) - 0.07 * Z.tajnaPolicja(stan, cel), 0.08, R.max) * 100) / 100; };
  Z.wykrycieZamachu = (stan, n, cel) => Math.round(ogr(F.rozkazy.zamach.wykrycie - 0.05 * Z.tajnaPolicja(stan, n) + 0.04 * stan.narody[cel].d.wywiadW, 0.1, 0.9) * 100) / 100;
  Z.cenaRozkazu = (stan, n, co) => cena(stan, n, (F.rozkazy[co] || { koszt: 0 }).koszt);
  Z.bladRozkazu = function (stan, n, co, k) {
    const R = Object.hasOwn(F.rozkazy, co || '') ? F.rozkazy[co] : null, N = stan.narody[n]; if (!R) return 'Nieznany rozkaz.';
    if (!Z.mocarstwo(stan, n)) return 'Tajną policję mają tylko mocarstwa.';
    if (co === 'zamach') { if (!zywy(stan, n, k)) return 'Wybierz państwo.'; if (Z.zalezne(stan, n, k)) return 'To państwo od ciebie zależy.'; }
    else { const T = Z.terenyPolicji(stan, n).find(x => x.k === k); if (!T || !R.gdzie.includes(T.r)) return 'Tu nie da się wydać tego rozkazu.'; if (co === 'wladze' && ((N.tp || {}).wl || {})[k]) return 'Lokalne władze już działają.'; if (T.r !== 'kraj' && !(T.op > 0) && co !== 'inwigilacja') return 'Nikt się nie buntuje.'; }
    if (Z.tajnaPolicja(stan, n) < R.poziom) return `Potrzebny budżet policji: poziom ${R.poziom}.`;
    const o = ((N.tp || {}).r || {})[co + '|' + k], cz = o === undefined ? 0 : o + R.przerwa - stan.runda; if (cz > 0) return `Znów za ${tur(cz)}.`;
    if (Z.rozkazowPolicji(stan, n) <= 0) return 'W tej turze to już wszystkie rozkazy.';
    return N.skarb < Z.cenaRozkazu(stan, n, co) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.cenaRozkazu(stan, n, co))}).` : null;
  };
  // { typ: 'policja', co: 'budzet', b } albo { typ: 'policja', co: rozkaz, cel }
  AKCJE.policja = function (stan, n, a, N) {
    if (a.co === 'budzet') {
      if (!Z.mocarstwo(stan, n)) return zle('Tajną policję mają tylko mocarstwa.'); const b = +a.b; if (![0, 1, 2, 3, 4].includes(b)) return zle('Wybierz budżet od 0 do 4.'); if (b === Z.tajnaPolicja(stan, n)) return zle('Ten budżet już obowiązuje.');
      N.tp = N.tp || { b: 0, r: {} }; N.tp.b = b; if (N.kr) Z.przeliczKraj(stan, n); W.synchronizuj(stan, n);
      return { ok: true, tekst: b ? `Tajna policja: poziom ${b}, ${Z.kasa(Z.kosztPolicji(stan, n))} na turę.` : 'Tajna policja rozwiązana.' };
    }
    const co = a.co, k = co === 'zamach' ? a.cel : a.cel || n, bl = Z.bladRozkazu(stan, n, co, k); if (bl) return zle(bl);
    const R = F.rozkazy[co], T = Z.terenyPolicji(stan, n).find(x => x.k === k), tp = N.tp, C = stan.narody[k];
    N.skarb = zaokr(N.skarb - Z.cenaRozkazu(stan, n, co)); (tp.r = tp.r || {})[co + '|' + k] = stan.runda; tp.ile = { r: stan.runda, n: (tp.ile && tp.ile.r === stan.runda ? tp.ile.n : 0) + 1 };
    if (co === 'zamach') return zamach(stan, n, N, k, C);
    const kraj = T.r === 'kraj', dop = [];
    if (R.tury) { const p = co === 'godzina' ? 'god' : 'inw'; (tp[p] = tp[p] || {})[k] = stan.runda + R.tury; }
    if (co === 'wladze') (tp.wl = tp.wl || {})[k] = 1;
    if (!kraj && R.opor) { zmienOpor(stan, n, k, T.r, R.opor); dop.push(`opór −${Math.abs(R.opor)}`); }
    if (!kraj && R.coTure) dop.push(`opór −${Math.abs(R.coTure)} na turę${R.tury ? ` przez ${tur(R.tury)}` : ''}`);
    if (kraj && R.poparcie) { dodajUlamek(N, 'stabilnosc', R.poparcie); dop.push(`poparcie ${R.poparcie > 0 ? '+' : '−'}${Z.liczba(Math.abs(R.poparcie) * 5, 1)}%`); }
    if (co === 'czystka' || co === 'aresztowania') {   // koniec pieniędzy z zagranicy dla opozycji; czystka usuwa też obcych agentów
      const obce = (stan.opozycja || []).filter(o => o.cel === k && o.od !== n).slice(0, co === 'czystka' ? 99 : 1); if (obce.length) { stan.opozycja = stan.opozycja.filter(o => !obce.includes(o)); dop.push('obca opozycja rozbita'); }
      if (co === 'czystka' && T.r !== 'okup') { let ile = 0; for (const o of C.obiekty) if (o.siatka && o.siatka !== n) { delete o.siatka; ile++; } if (ile) { dop.push(`obcych siatek mniej: ${ile}`); W.synchronizuj(stan, k); } }
    }
    if (kraj && co === 'inwigilacja') dop.push(`śledztw na turę +1 przez ${tur(R.tury)}`);
    if (R.swiat && !kraj) { protest(stan, n, k, R.swiat); dop.push(`relacje ze światem −${R.swiat}`); }
    if (co === 'czystka') wpis(stan, `🧹 ${N.nazwa}: czystka${kraj ? ' w kraju' : ` (${C.nazwa})`}.`, 'wazne', kraj ? [n] : [n, k]);
    W.synchronizuj(stan, n);
    return { ok: true, tekst: `${R.nazwa}${kraj ? '' : ` (${C.nazwa})`}: ${dop.join(', ') || 'rozkaz wykonany'}.` };
  };
  function zamach(stan, n, N, k, C) {
    const R = F.rozkazy.zamach, sz = Z.szansaZamachuPolicji(stan, n, k), wy = Z.wykrycieZamachu(stan, n, k), udana = los(stan) < sz, wykryty = los(stan) < wy * (udana ? 0.7 : 1);
    if (udana) {
      dodajUlamek(C, 'stabilnosc', -R.cel);
      if (Z.malyKraj(stan, k)) for (const x of Z.wplywyKraju(stan, k)) if (x.n !== n) WP.zmien(stan, k, x.n, -Math.min(x.ile, R.wplywy));
      if (stan.koal && stan.koal.l === n && stan.koal.cz.includes(k)) { stan.koal.cz = stan.koal.cz.filter(x => x !== k); (stan.koal.nie = stan.koal.nie || {})[k] = stan.runda + 6; }
    }
    wpis(stan, `🗡️ ${udana ? 'Zamach' : 'Nieudany zamach'} na przywódcę: ${C.nazwa}. Sprawca: ${wykryty ? N.nazwa : 'nieznany'}.`, 'wazne', wykryty ? [n, k] : [k]);
    if (wykryty) { Z.zmienRelacje(stan, n, k, -R.relacje); protest(stan, n, k, R.swiat); (C.casus = C.casus || {})[n] = Math.max(C.casus[n] || 0, stan.runda + R.casus); if (WP.napnij) WP.napnij(stan, 2); }
    return { ok: true, udana, wykryty, tekst: `Zamach (${C.nazwa}): ${udana ? 'udany' : 'nieudany'}. ${wykryty ? `Sprawcę wykryto, relacje −${R.relacje}.` : 'Sprawca nieznany.'}` };
  }

  // ---- Co daje budżet ---------------------------------------------------------------------------------------------------------------------
  Z.haki.kraj.push((stan, n, dodaj) => {
    const b = Z.tajnaPolicja(stan, n); if (b) dodaj('tajna policja', {}, { wplywy: Math.round(F.policja.wplywyMod * b * 1000) / 1000, duchy: Math.round(0.03 * b * 1000) / 1000 });
    const m = {}; for (const x of stan.satelity || []) if (x.p === n && stan.narody[x.s].zyje) { const p = Z.poziomKierunku(stan, x), K = p && Z.KIERUNKI_SAT[x.u.kier.co]; if (!K) continue; if (K.sila) m.sila = (m.sila || 0) + K.sila * p; if (K.wplywy) m.wplywy = (m.wplywy || 0) + K.wplywy * p; }
    for (const k of Object.keys(m)) m[k] = Math.round(Math.min(0.25, m[k]) * 1000) / 1000; if (Object.keys(m).length) dodaj('rozwój satelitów', {}, m);
  });
  Z.haki.poparcie.push((stan, n, N, dodaj) => { const b = Z.tajnaPolicja(stan, n); if (b) dodaj('tajna policja', -F.policja.poparcie * b); });
  WP.stale.push((stan, k, n) => { const b = Z.tajnaPolicja(stan, n); return b && Z.wplyw(stan, k, n) >= F.policja.wplywyOd ? ['Tajna policja', Math.round(F.policja.wplywy * b * 100) / 100] : null; });
  { // opór, opozycja i przewroty: dawna zasada × działanie policji
    const sat = Z.zmianaOporuSatelity, okup = Z.zmianaOporu, sku = Z.skutecznoscOpozycji, wyk = Z.wykrycieOpozycji, ryz = Z.ryzykoPrzewrotu, pow = Z.szansaPowstania, sled = Z.limitSledztw;
    Z.zmianaOporuSatelity = (stan, p, s) => { const x = wpisSat(stan, p, s), k = Z.poziomKierunku(stan, x); return Math.round((sat(stan, p, s) - F.policja.opor * Z.tajnaPolicja(stan, p) + (Z.podInwigilacja(stan, p, s) ? F.rozkazy.inwigilacja.coTure : 0) + (k ? (Z.KIERUNKI_SAT[x.u.kier.co].opor || 0) * k : 0)) * 10) / 10; };
    Z.zmianaOporu = (stan, n, ok) => { const r = ok.t !== undefined ? stan.t[ok.t].r : (Object.values(stan.t).find(T => T.ok === ok) || {}).r, tp = stan.narody[n].tp; return okup(stan, n, ok) - F.policja.opor * Z.tajnaPolicja(stan, n) + (!tp || !r ? 0 : (Z.podInwigilacja(stan, n, r) ? F.rozkazy.inwigilacja.coTure : 0) + (Z.godzinaPolicyjna(stan, n, r) ? F.rozkazy.godzina.coTure : 0) + ((tp.wl || {})[r] ? F.rozkazy.wladze.coTure : 0)); };
    Z.szansaPowstania = (stan, p, s) => pow(stan, p, s) * (Z.podInwigilacja(stan, p, s) ? 0.5 : 1);
    Z.skutecznoscOpozycji = (stan, n, cel) => sku(stan, n, cel) * (1 - F.policja.oslona * Z.tajnaPolicja(stan, cel));
    Z.wykrycieOpozycji = (stan, n, cel) => Math.min(0.7, wyk(stan, n, cel) + F.policja.wykrycie * Z.tajnaPolicja(stan, cel));
    Z.ryzykoPrzewrotu = (stan, n) => ryz(stan, n) * (1 - F.policja.oslona * Z.tajnaPolicja(stan, n));
    Z.limitSledztw = (stan, n) => sled(stan, n) + (Z.podInwigilacja(stan, n, n) ? 1 : 0);
  }
  Z.haki.tura.push((stan, n, N) => {
    const tp = N.tp; if (!tp) return;
    if (tp.b) { const k = Z.kosztPolicji(stan, n); if (N.skarb >= k) N.skarb = zaokr(N.skarb - k); else { tp.b = 0; raport(N, '🕶️ ⚠ Zabrakło pieniędzy na tajną policję. Budżet spada do zera.'); if (N.kr) Z.przeliczKraj(stan, n); } }
    for (const p of ['inw', 'god']) if (tp[p]) { for (const k of Object.keys(tp[p])) if (tp[p][k] < stan.runda) delete tp[p][k]; if (!Object.keys(tp[p]).length) delete tp[p]; }
    if (tp.wl) for (const k of Object.keys(tp.wl)) if (!Z.okupacje(stan, n).some(x => stan.t[x.t].r === k)) delete tp.wl[k];
  });

  // ---- Kierunek rozwoju satelity: { typ: 'kierunekSat', cel, k } --------------------------------------------------------------------------------
  Z.poziomKierunku = (stan, x) => { const k = x && x.u && x.u.kier; return k && Z.KIERUNKI_SAT[k.co] ? ogr(Math.ceil((stan.runda - k.od) / F.kierunki.co), 0, F.kierunki.max) : 0; };
  Z.kierunekSatelity = (stan, p, s) => { const x = wpisSat(stan, p, s), k = x && x.u && x.u.kier; return k ? { co: k.co, od: k.od, poziom: Z.poziomKierunku(stan, x) } : null; };
  Z.cenaKierunkuSat = (stan, n) => cena(stan, n, F.kierunki.koszt);
  Z.bladKierunkuSat = function (stan, n, s, co) {
    const x = wpisSat(stan, n, s); if (!x) return 'To nie jest twoje państwo satelickie.'; if (!Object.hasOwn(Z.KIERUNKI_SAT, co || '')) return 'Wybierz kierunek rozwoju.';
    const k = x.u && x.u.kier; if (k && k.co === co) return 'Ten kierunek już trwa.'; if (k && k.od + F.kierunki.przerwa > stan.runda) return `Zmiana za ${tur(k.od + F.kierunki.przerwa - stan.runda)}.`;
    return stan.narody[n].skarb < Z.cenaKierunkuSat(stan, n) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.cenaKierunkuSat(stan, n))}).` : null;
  };
  AKCJE.kierunekSat = function (stan, n, a, N) {
    const b = Z.bladKierunkuSat(stan, n, a.cel, a.k); if (b) return zle(b); const x = wpisSat(stan, n, a.cel);
    N.skarb = zaokr(N.skarb - Z.cenaKierunkuSat(stan, n)); x.u = x.u || { sur: {}, op: 0 }; x.u.kier = { co: a.k, od: stan.runda }; if (N.kr) Z.przeliczKraj(stan, n);
    return { ok: true, tekst: `${naz(stan, a.cel)}: ${Z.KIERUNKI_SAT[a.k].nazwa.toLowerCase()}. Pierwszy poziom w następnej turze.` };
  };
  { const sur = Z.surowceSatelity; Z.surowceSatelity = (stan, s) => { const w = sur(stan, s); let m = 1; for (const x of stan.satelity || []) if (x.s === s && x.u && x.u.kier && Z.KIERUNKI_SAT[x.u.kier.co] && Z.KIERUNKI_SAT[x.u.kier.co].surowce) m = Math.max(m, 1 + Z.KIERUNKI_SAT[x.u.kier.co].surowce * Z.poziomKierunku(stan, x)); if (m > 1) for (const k of Object.keys(w)) w[k] = Math.round(w[k] * m * 10) / 10; return w; }; }
  Z.haki.mnoznikPodatkow.push((stan, n) => { let m = 0; for (const x of stan.satelity || []) if (x.s === n && x.u && x.u.kier && x.u.kier.co === 'pieniadze') m = Math.max(m, Z.KIERUNKI_SAT.pieniadze.podatki * Z.poziomKierunku(stan, x)); return m; });
  Z.haki.runda.push(stan => {
    for (const x of stan.satelity || []) {
      const p = Z.poziomKierunku(stan, x); if (!p) continue; const K = Z.KIERUNKI_SAT[x.u.kier.co], S = stan.narody[x.s], P = stan.narody[x.p]; if (!S.zyje || !P.zyje) continue;
      if (K.armia) dodajUlamek(S, 'wojsko', K.armia * p);
      if (K.nauka) { dodajUlamek(P, 'technologia', K.nauka * p); dodajUlamek(S, 'technologia', K.nauka * p); }
      if (K === Z.KIERUNKI_SAT.dobrobyt) { dodajUlamek(S, 'stabilnosc', 0.05 * p); if (S.wyn) S.wyn = Math.max(0, Math.round((S.wyn - 0.005 * p) * 1000) / 1000); }
      if ((K.sila || K.wplywy) && P.kr) Z.przeliczKraj(stan, x.p);
    }
  });

  // ---- Wywłaszczenie placówek w ekspansjach: { typ: 'ekspansja', co: 'wywlaszcz', s, cel } ------------------------------------------------------
  // u satelity albo w kraju, którego co najmniej połowę ziem zajmujesz
  Z.czescPodbita = (stan, n, cel) => { let ma = 0, moje = 0; for (const T of Object.values(stan.t)) if (T.r === cel) { ma++; if (T.w === n) moje++; } return ma ? moje / ma : 0; };
  Z.bladWywlaszczenia = function (stan, n, cel, id) {
    const S = Z.SEKTORY[id]; if (!S || !stan.eks || !cel || cel === n || !Z.poziomPlacowki(stan, cel, id)) return 'Nie ma tu takiej placówki.'; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.';
    if (!Z.jestPatronem(stan, n, cel) && Z.czescPodbita(stan, n, cel) < F.wywlaszczenie.czesc) return 'Najpierw podbij ten kraj.';
    return Z.poziomPlacowki(stan, n, id) >= 3 ? 'Masz tu już najwyższy poziom.' : null;
  };
  Z.doWywlaszczenia = (stan, n, cel) => (stan.eks ? Z.placowkiEkspansji(stan, cel).filter(id => !Z.bladWywlaszczenia(stan, n, cel, id)) : []);
  Z.przejmijPlacowke = (stan, id, stary, nowy) => X.zmien(stan, id, s => { if (!s.p[stary]) return; const poz = s.p[stary][0]; delete s.p[stary]; s.p[nowy] = s.p[nowy] ? [Math.min(3, Math.max(s.p[nowy][0] + 1, poz)), s.p[nowy][1]] : [poz, stan.runda]; });
  X.akcje.wywlaszcz = function (stan, n, a, N) {
    const b = Z.bladWywlaszczenia(stan, n, a.cel, a.s); if (b) return zle(b); const x = wpisSat(stan, n, a.cel);
    Z.przejmijPlacowke(stan, a.s, a.cel, n); if (x) { x.u = x.u || { sur: {}, op: 0 }; x.u.op = Math.min(100, x.u.op + F.wywlaszczenie.opor); }
    wpis(stan, `🚩 ${N.nazwa} przejmuje placówkę: ${Z.SEKTORY[a.s].nazwa} (dawniej ${naz(stan, a.cel)}).`, 'wazne', [n, a.cel]);
    return { ok: true, tekst: `${Z.SEKTORY[a.s].nazwa}: placówka jest twoja.${x ? ` Opór +${F.wywlaszczenie.opor}.` : ''}` };
  };

  // ---- Komputer ------------------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push(AI => {
    AI.wladza = function (stan, n, N) {
      if (!Z.mocarstwo(stan, n)) return;
      const doch = Z.podatki(stan, n).netto, sat = Z.satelityNarodu(stan, n), ok = Z.okupacje(stan, n), ostry = (N.agresja || 0) >= 0.12, zrob = a => Z.akcja(stan, n, a).ok;
      const trzeba = sat.length + ok.length / 2, chce = N.skarb < doch * 0.4 ? 0 : Math.min(4, trzeba ? Math.ceil(trzeba / 2) + (ostry ? 1 : 0) : ostry && stan.runda > 12 ? 1 : 0);
      let b = chce; while (b > 0 && Z.kosztPolicji(stan, n, b) > doch * 0.05) b--;
      if (b !== Z.tajnaPolicja(stan, n) && (b < Z.tajnaPolicja(stan, n) ? N.skarb < doch * 0.4 || !trzeba : true)) zrob({ typ: 'policja', co: 'budzet', b });
      const stac = co => !Z.bladRozkazu(stan, n, co, n) || N.skarb > Z.cenaRozkazu(stan, n, co) * 5;
      if (Z.tajnaPolicja(stan, n)) for (const T of Z.terenyPolicji(stan, n).filter(x => x.r !== 'kraj' && x.op >= 35).sort((x, y) => y.op - x.op).slice(0, 3)) {
        for (const co of T.op >= 60 ? ['czystka', 'aresztowania', 'godzina', 'wladze', 'propaganda'] : ['propaganda', 'wladze', 'inwigilacja']) if (stac(co) && !Z.bladRozkazu(stan, n, co, T.k) && zrob({ typ: 'policja', co, cel: T.k })) break;
      }
      if (N.d.stabilnosc < -1 && Z.tajnaPolicja(stan, n) && !Z.bladRozkazu(stan, n, 'propaganda', n)) zrob({ typ: 'policja', co: 'propaganda', cel: n });
      if (ostry && Z.tajnaPolicja(stan, n) >= 3 && los(stan) < 0.08) {   // zamach na przywódcę najgorszego rywala – także gracza
        const c = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && Z.mocarstwo(stan, x) && Z.relacja(stan, n, x) < -50 && !Z.bladRozkazu(stan, n, 'zamach', x)).sort((x, y) => Z.relacja(stan, n, x) - Z.relacja(stan, n, y))[0];
        if (c && N.skarb > Z.cenaRozkazu(stan, n, 'zamach') * 3) zrob({ typ: 'policja', co: 'zamach', cel: c });
      }
      for (const s of sat) {
        const x = wpisSat(stan, n, s), op = Z.nakazy(stan, n, s).op, k = x.u && x.u.kier;
        if (!k || (op >= 60 && k.co !== 'dobrobyt')) { const q = op >= 45 ? 'dobrobyt' : ostry ? 'wojsko' : Object.keys(Z.surowceSatelity(stan, s)).length ? 'przemysl' : WP.skrot(stan, s, 'kier') % 2 ? 'nauka' : 'pieniadze'; if (N.skarb > Z.cenaKierunkuSat(stan, n) * 4 && !Z.bladKierunkuSat(stan, n, s, q)) zrob({ typ: 'kierunekSat', cel: s, k: q }); }
        if (stan.narody[s].gracz !== 'czlowiek' || ostry) for (const id of Z.doWywlaszczenia(stan, n, s).slice(0, 1)) if (op < 50 && los(stan) < 0.4) zrob({ typ: 'ekspansja', co: 'wywlaszcz', s: id, cel: s });
        if (ostry && op >= 65 && !Z.mocarstwo(stan, s) && los(stan) < 0.25 && !Z.bladNakazu(stan, n, s, 'wkrocz')) zrob({ typ: 'nakaz', co: 'wkrocz', cel: s });
      }
    };
  });
  if (typeof module !== 'undefined') module.exports = Z.tajnaPolicja;
})(typeof window !== 'undefined' ? window : globalThis);
