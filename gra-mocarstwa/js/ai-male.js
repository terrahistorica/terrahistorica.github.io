// ============================================================================
//  MOCARSTWA – rozwój mniejszych krajów (31.12): oszczędności idą w firmy, miasta, naukę i wojsko, zamiast leżeć w skarbcu.
//  AI.male – wywoływane w turze każdego kraju, który nie jest mocarstwem (js/ai.js). AI.naWojskoMale – ile odkłada na broń.
// ============================================================================
(function (global) {
  'use strict';
  const M = global.Mocarstwa, AI = global.MocarstwaAI || M.WPLYWY.AI;
  const K = M.ZASADY.maleKraje = {
    zapas: 1.2, zapasMin: 30,        // ile dochodów tury zostaje w skarbcu
    kroki: 5, naBudowy: 4,           // ile inwestycji na turę i ile budów naraz
    hurt: 1.3,                       // brakujące materiały dokupuje z rynku o tyle drożej
    wojsko: 0.22, wojskoWojna: 0.6, sila: 0.55, wojskoPelne: 0.06   // część nadwyżki na broń; po osiągnięciu „sila” średniej siły mocarstw – mała część
  };
  const doch = (stan, n) => Math.max(1, M.podatki(stan, n).netto), zapas = (stan, n) => Math.max(K.zapasMin, doch(stan, n) * K.zapas);
  AI.naWojskoMale = function (stan, n, N) {
    const wolne = N.skarb - zapas(stan, n); if (wolne <= 10) return 0;
    if (M.wrogowie(stan, n).length) return wolne * K.wojskoWojna;
    return wolne * (M.sredniaSilaMocarstw && M.silaWojska(stan, n) >= K.sila * M.sredniaSilaMocarstw(stan) ? K.wojskoPelne : K.wojsko);
  };
  // brakujące materiały z rynku: koszt w pieniądzach
  const braki = (stan, n, N, sur) => { let c = 0; for (const [s, q] of Object.entries(sur || {})) { const b = q - (N.sur[s] || 0); if (b > 0) { if (M.SUROWCE[s].spec) return Infinity; c += b * M.cenaKrajowa(stan, n, s) * K.hurt; } } return c; };
  function dokup(stan, n, N, sur) { const c = braki(stan, n, N, sur); N.skarb = Math.round((N.skarb - c) * 100) / 100; for (const [s, q] of Object.entries(sur || {})) if ((N.sur[s] || 0) < q) N.sur[s] = q; }
  // dokupuje brakujące materiały, jeśli kosztują najwyżej „limit”; zwraca koszt albo −1
  AI.dokupMale = function (stan, n, N, sur, limit) { const c = braki(stan, n, N, sur); if (!(c <= limit) || c > N.skarb) return -1; dokup(stan, n, N, sur); return c; };
  AI.male = function (stan, n, N, wojna) {
    const rez = zapas(stan, n) * (wojna ? 2 : 1), wolne = () => N.skarb - rez; if (wolne() < 12) return;
    const stac = k => !!k && k.pieniadze + braki(stan, n, N, k.sur) <= wolne(), zrob = (k, a) => { if (!stac(k)) return false; const kasa = N.skarb, sur = Object.assign({}, N.sur); dokup(stan, n, N, k.sur); if (M.akcja(stan, n, a).ok) return true; N.skarb = kasa; N.sur = sur; return false; };
    const pracuje = () => M.rynekPracy(stan, n).wolni;
    const nowy = typ => { const B = M.BUDYNKI[typ]; if (!B || (B.max && M.liczbaBudynkow(stan, n, typ, true) >= M.limitBudynku(stan, n, typ)) || N.budowy.length >= K.naBudowy) return false; return zrob(M.kosztBudowy(stan, n, typ, 'budowa'), { typ: 'buduj', budynek: typ, tryb: 'budowa' }); };
    const rozbuduj = typy => { const l = N.obiekty.map((o, i) => ({ o, i })).filter(x => !x.o.wl && !x.o.stop && typy.includes(x.o.typ) && (x.o.poz || 1) < (N.skarb > rez * 3 ? 9 : 4)).sort((a, b) => (a.o.poz || 1) - (b.o.poz || 1)).slice(0, 4);
      for (const x of l) { const k = M.kosztRozbudowy(stan, n, x.i); if (k && zrob(k, { typ: 'rozbuduj', i: x.i })) return true; } return false; };
    const miasto = () => { const l = M.miasta(stan, n).filter(m => !m.wl && !m.okr).map(m => ({ m, z: M.zatrudnienie(stan, m), k: M.kosztMiasta(stan, n, m.id) })).filter(x => x.k && (x.z.zajete >= x.z.miejsca - 1 || x.m.lud >= M.maxLudnosc(x.m) * 0.9)).sort((a, b) => a.k.pieniadze - b.k.pieniadze)[0]; return !!l && zrob(l.k, { typ: 'rozbudujMiasto', m: l.m.id }); };
    const nauka = () => { const ma = t => M.liczbaBudynkow(stan, n, t, true); return (ma('uczelnia') < 1 && nowy('uczelnia')) || (ma('centrum') < 1 && nowy('centrum')) || rozbuduj(['uczelnia', 'centrum', 'liceum']) || (stan.runda > 10 && ma('laboratorium') < 1 && nowy('laboratorium')); };
    const kolej = () => { const k = (N.kolej || 0) < 3 && M.kosztKolei(stan, n); return !!k && zrob(k, { typ: 'kolej' }); };
    const kroki = wojna ? [() => rozbuduj(M.FABRYKI), () => nowy('koszary'), () => rozbuduj(['firma'])]
      : [() => rozbuduj(['firma', 'warsztat']), () => pracuje() > (stan.runda > 3 && !M.FABRYKI.some(f => f !== 'koszary' && N.bud[f]) ? 180 : 25) && nowy('firma'), miasto, nauka, kolej, () => rozbuduj(['kopalnia', 'szyb', 'port', 'elektrownia', 'szpital', 'huta', 'rafineria', 'farma']), () => (N.d.wojsko > 0.5 ? rozbuduj(M.FABRYKI) : nowy('koszary'))];
    // kolejność przesuwa się co turę, żeby żadna gałąź nie została w tyle; im więcej pieniędzy, tym więcej kroków
    const ile = Math.min(K.kroki, 1 + Math.floor(wolne() / 40)); let zrobione = 0;
    for (let i = 0; i < kroki.length * 2 && zrobione < ile && wolne() > 12; i++) if (kroki[(i + stan.runda) % kroki.length]()) zrobione++;
  };
  if (typeof module !== 'undefined') module.exports = AI.male;
})(typeof window !== 'undefined' ? window : globalThis);
