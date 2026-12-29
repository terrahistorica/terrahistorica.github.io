// ============================================================================
//  MOCARSTWA – wojna w sieci (scenariusze z cyberprzestrzenią): rodzaje cyberataków, obrona sieci, kampanie wpływające na opinię
//  Sieci i centra danych: js/ekspansja-dane.js i js/ekspansja-lad.js. Okno: js/okno-ekspansji-swiat.js. Objaśnienia: js/opisy.js.
//  Stan: N.eks.cyb = { ob: poziom obrony 0–5, r: tura ostatniego ataku, kr: tura ostatniej kampanii, sk: { rodzaj: działa do tury } }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, X = Z.EKS, { zaokr, ogr, wpis, los, perk } = W;
  const C = Z.ZASADY.cyber = {
    od: 4, przerwa: 2, relacje: 15, dane: 1,
    szansa: { podstawa: 0.55, siec: 0.04, sieciMax: 5, obrona: 0.08 }, wykrycie: { podstawa: 0.35, obrona: 0.06, siec: 0.02 },
    obrona: { max: 5, koszt: 9, elektronika: 1 },
    kampania: { przerwa: 2, koszt: 10, zysk: 6, strata: 4, poparcie: 0.4, wykrycie: 0.35, relacje: 12 }
  };
  // mod = skutek w kraju celu przez „tury”; bank i badania działają od razu
  Z.CYBERATAKI = {
    prad: { nazwa: 'Elektrownie', ikona: '⚡', koszt: 14, tury: 2, mod: { prad: -0.25 }, op: 'prąd −25%' },
    bank: { nazwa: 'Bank', ikona: '🏦', koszt: 14, czesc: 0.06, podatki: 0.25, op: 'kradzież pieniędzy ze skarbca' },
    wojsko: { nazwa: 'Dowodzenie wojskiem', ikona: '🎖️', koszt: 16, tury: 3, mod: { sila: -0.08, zaop: -0.05 }, op: 'siła wojska −8%' },
    fabryki: { nazwa: 'Fabryki', ikona: '🏭', koszt: 14, tury: 3, mod: { fabryki: -0.3, pkb: -0.03 }, op: 'fabryki −30%, PKB −3%' },
    badania: { nazwa: 'Kradzież badań', ikona: '🔬', koszt: 16, punkty: 25, zysk: 0.7, op: 'zabiera punkty z trwającego badania' }
  };
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, raport = (N, t) => { if (N.gracz === 'czlowiek') N.raport.push(t); };
  const cyb = N => (N.eks && N.eks.cyb) || {}, moj = N => { const e = X.moje(N); return e.cyb || (e.cyb = {}); };
  Z.cyberDziala = stan => !!stan.eks && Z.obszary(stan).includes('cyber');
  Z.obronaSieci = (stan, n) => cyb(stan.narody[n]).ob || 0;
  Z.kosztObronySieci = (stan, n) => { const p = Z.obronaSieci(stan, n) + 1; return { pieniadze: X.cena(stan, n, C.obrona.koszt * p), sur: { elektronika: C.obrona.elektronika * p } }; };
  Z.mojeSieci = (stan, n) => (Z.cyberDziala(stan) ? Z.sektory(stan, 'cyber').filter(id => Z.prowadzi(stan, id) === n && !Z.przeciety(stan, id)).length : 0);
  Z.szansaCyberataku = (stan, n, cel) => Math.round(ogr(C.szansa.podstawa + C.szansa.siec * Math.min(C.szansa.sieciMax, Z.mojeSieci(stan, n)) + perk(stan.narody[n], 'cyber') - C.szansa.obrona * Z.obronaSieci(stan, cel) - perk(stan.narody[cel], 'siecObr'), 0.08, 0.9) * 100) / 100;
  Z.wykrycieCyberataku = (stan, n, cel) => Math.round(ogr(C.wykrycie.podstawa + C.wykrycie.obrona * Z.obronaSieci(stan, cel) - C.wykrycie.siec * Math.min(C.szansa.sieciMax, Z.mojeSieci(stan, n)), 0.1, 0.9) * 100) / 100;
  Z.skutkiCyber = (stan, n) => Object.entries(cyb(stan.narody[n]).sk || {}).filter(([, d]) => d >= stan.runda).map(([r, d]) => ({ r, zostalo: d - stan.runda + 1 }));
  const wstep = (stan, n, cel) => (!Z.cyberDziala(stan) ? 'W tych czasach nie ma jeszcze sieci.' : !Z.mocarstwo(stan, n) ? 'Tylko dla mocarstw.' : stan.runda < C.od ? `Od tury ${C.od}.` : !cel || cel === n || !stan.narody[cel] || !stan.narody[cel].zyje ? 'Wybierz państwo.' : Z.wSojuszu(stan, n, cel) || Z.zalezne(stan, n, cel) ? 'Łączy was sojusz albo zależność.' : null);
  const kasaDane = (stan, n, k) => { const N = stan.narody[n], c = X.cena(stan, n, k); return N.sur.dane < C.dane ? `Brakuje danych (potrzeba ${Z.ilosc('dane', C.dane)}).` : N.skarb < c ? `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` : null; };
  Z.bladAtakuSieci = function (stan, n, cel, r) {
    const A = Object.hasOwn(Z.CYBERATAKI, r || '') ? Z.CYBERATAKI[r] : null, b = wstep(stan, n, cel); if (b) return b; if (!A) return 'Nie ma takiego ataku.'; if (!Z.mocarstwo(stan, cel)) return 'Celem może być tylko mocarstwo.';
    const cz = cyb(stan.narody[n]).r === undefined ? 0 : cyb(stan.narody[n]).r + C.przerwa - stan.runda; if (cz > 0) return `Znów za ${X.tur(cz)}.`; if (Z.skutkiCyber(stan, cel).some(x => x.r === r)) return 'Ten atak jeszcze działa.';
    if (r === 'badania') { const B = stan.narody[cel].bad; if (!B || !B.w.some(x => x.p >= 5)) return 'Nie ma tam czego ukraść.'; } return kasaDane(stan, n, A.koszt);
  };
  X.akcje.atakSieci = function (stan, n, a, N) {
    const b = Z.bladAtakuSieci(stan, n, a.cel, a.r); if (b) return zle(b); const A = Z.CYBERATAKI[a.r], K = stan.narody[a.cel], sz = Z.szansaCyberataku(stan, n, a.cel), wy = Z.wykrycieCyberataku(stan, n, a.cel);
    N.skarb = zaokr(N.skarb - X.cena(stan, n, A.koszt)); N.sur.dane = Math.round((N.sur.dane - C.dane) * 100) / 100; moj(N).r = stan.runda; const udana = los(stan) < sz, wykryta = los(stan) < wy; let zysk = '';
    if (udana) {
      N.licz.cyber = (N.licz.cyber || 0) + 1;
      if (A.mod) { const q = moj(K); (q.sk = q.sk || {})[a.r] = stan.runda + A.tury; X.odswiez(stan, [a.cel]); }
      if (a.r === 'bank') { const ile = zaokr(Math.max(0, Math.min(K.skarb * A.czesc, Z.podatki(stan, a.cel).netto * A.podatki))); K.skarb = zaokr(K.skarb - ile); N.skarb = zaokr(N.skarb + ile); zysk = ` +${Z.kasa(ile)}.`; }
      if (a.r === 'badania') { const w = K.bad.w.slice().sort((x, y) => y.p - x.p)[0], ile = Math.min(w.p, A.punkty); w.p = Math.round((w.p - ile) * 10) / 10; if (N.bad) N.bad.p = Math.round((N.bad.p + ile * A.zysk) * 10) / 10; zysk = ` +${Z.liczba(ile * A.zysk, 0)} punktów badań.`; }
      wpis(stan, `💻 ⚠ Cyberatak na państwo ${K.nazwa}: ${A.nazwa.toLowerCase()} (${A.op}). ${wykryta ? `Sprawca: ${N.nazwa}` : 'Sprawca nieznany'}.`, 'wazne', wykryta ? [n, a.cel] : [a.cel]);
    } else if (wykryta) wpis(stan, `💻 Nieudany cyberatak na państwo ${K.nazwa}. Sprawca: ${N.nazwa}.`, 'wazne', [n, a.cel]); else raport(K, '💻 Obrona sieci zatrzymała cyberatak. Sprawca nieznany.');
    if (wykryta) { Z.zmienRelacje(stan, n, a.cel, -C.relacje); if (WP.napnij) WP.napnij(stan, 1); }
    return { ok: true, udana, wykryta, tekst: `${A.nazwa}: ${udana ? 'atak udany.' + zysk : 'atak odparty.'}${wykryta ? ' Sprawcę wykryto.' : ''}` };
  };
  X.akcje.obronaSieci = function (stan, n, a, N) {
    if (!Z.cyberDziala(stan) || !Z.mocarstwo(stan, n)) return zle('W tych czasach nie ma jeszcze sieci.'); if (Z.obronaSieci(stan, n) >= C.obrona.max) return zle('Najwyższy poziom.'); const k = Z.kosztObronySieci(stan, n);
    if (moj(N).obR === stan.runda) return zle('Jeden poziom na turę.'); if (N.skarb < k.pieniadze) return zle(`Za mało pieniędzy (potrzeba ${Z.kasa(k.pieniadze)}).`); if (N.sur.elektronika < k.sur.elektronika) return zle('Brakuje: elektronika.');
    N.skarb = zaokr(N.skarb - k.pieniadze); N.sur.elektronika = Math.round((N.sur.elektronika - k.sur.elektronika) * 100) / 100; const q = moj(N); q.ob = (q.ob || 0) + 1; q.obR = stan.runda; return { ok: true, tekst: `Obrona sieci: poziom ${q.ob} z ${C.obrona.max}.` };
  };
  Z.bladKampaniiSieci = function (stan, n, cel) { const b = wstep(stan, n, cel); if (b) return b; const q = cyb(stan.narody[n]).kr, cz = q === undefined ? 0 : q + C.kampania.przerwa - stan.runda; return cz > 0 ? `Znów za ${X.tur(cz)}.` : kasaDane(stan, n, C.kampania.koszt); };
  X.akcje.kampaniaSieci = function (stan, n, a, N) {
    const b = Z.bladKampaniiSieci(stan, n, a.cel); if (b) return zle(b); const Q = C.kampania, K = stan.narody[a.cel], maly = !Z.mocarstwo(stan, a.cel);
    N.skarb = zaokr(N.skarb - X.cena(stan, n, Q.koszt)); N.sur.dane = Math.round((N.sur.dane - C.dane) * 100) / 100; moj(N).kr = stan.runda; const wykryta = los(stan) < Q.wykrycie + (maly ? 0 : 0.05 * Z.obronaSieci(stan, a.cel));
    if (wykryta) { Z.zmienRelacje(stan, n, a.cel, -Q.relacje); if (maly) WP.zmien(stan, a.cel, n, -Q.strata); wpis(stan, `💻 ${K.nazwa} wykrywa kampanię w sieci. Prowadzi ją ${N.nazwa}.`, 'wazne', [n, a.cel]); return { ok: true, udana: false, wykryta, tekst: `Kampania wykryta. Relacje −${Q.relacje}${maly ? `, wpływy −${Q.strata}%` : ''}.` }; }
    if (maly) { WP.zmien(stan, a.cel, n, Q.zysk); return { ok: true, udana: true, tekst: `${K.nazwa}: wpływy +${Q.zysk}%.` }; }
    W.dodajUlamek(K, 'stabilnosc', -Q.poparcie); raport(K, `💻 Fałszywe wiadomości w sieci. Poparcie −${Z.liczba(Q.poparcie * 5, 0)}%.`); return { ok: true, udana: true, tekst: `${K.nazwa}: poparcie rządu −${Z.liczba(Q.poparcie * 5, 0)}%.` };
  };
  Z.haki.kraj.push((stan, n, dodaj) => { for (const x of Z.skutkiCyber(stan, n)) dodaj(`cyberatak: ${Z.CYBERATAKI[x.r].nazwa.toLowerCase()}`, {}, Z.CYBERATAKI[x.r].mod); });
  Z.haki.tura.push((stan, n, N) => { const q = cyb(N); if (!q.sk) return; const byly = Object.keys(q.sk).length; for (const [r, d] of Object.entries(q.sk)) if (d < stan.runda) { delete q.sk[r]; raport(N, `💻 Sieć naprawiona: ${Z.CYBERATAKI[r].nazwa.toLowerCase()}.`); } if (Object.keys(q.sk).length !== byly) X.odswiez(stan, [n]); if (!Object.keys(q.sk).length) delete q.sk; });
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => { if (Z.cyberDziala(stan) && Z.skutkiCyber(stan, n).length && Z.obronaSieci(stan, n) < 3) dodaj({ id: 'cyb', w: 58, t: 'Cyberatak osłabia kraj. Wzmocnij obronę sieci.', okno: 'ekspansja:cyber' }); });

  // ---- Komputer ----
  WP.gdyAI.push((AI, A0) => {
    (X.ai = X.ai || []).push((stan, n, N, budzet) => {
      if (!Z.cyberDziala(stan) || stan.runda < C.od) return; const g = k => A0.gust(stan, n, 'cy' + k), ob = Z.obronaSieci(stan, n);
      if (ob < 2 + Math.round(3 * g('o')) && stan.runda > 4 + 4 * ob && los(stan) < 0.35) { const k = Z.kosztObronySieci(stan, n); if (k.pieniadze <= budzet * 0.8 && N.sur.elektronika >= k.sur.elektronika + 1) Z.akcja(stan, n, { typ: 'ekspansja', co: 'obronaSieci' }); }
      if (N.sur.dane < C.dane + 1 || los(stan) > 0.1 + (N.agresja || 0) * 0.3 + (Z.wrogowie(stan, n).length ? 0.25 : 0)) return;
      const cel = X.mocarstwa(stan).filter(x => x !== n && (Z.wWojnie(stan, n, x) || Z.relacja(stan, n, x) < -30) && !wstep(stan, n, x)).sort((a, b) => Z.wWojnie(stan, n, b) - Z.wWojnie(stan, n, a) || Z.relacja(stan, n, a) - Z.relacja(stan, n, b))[0];
      if (cel) { const r = (Z.wWojnie(stan, n, cel) ? ['wojsko', 'prad', 'fabryki'] : ['badania', 'bank', 'fabryki', 'prad']).filter(x => !Z.bladAtakuSieci(stan, n, cel, x)).sort((a, b) => g(b + stan.runda % 5) - g(a + stan.runda % 5))[0]; if (r && X.cena(stan, n, Z.CYBERATAKI[r].koszt) <= Math.max(budzet, N.skarb * 0.15) && Z.szansaCyberataku(stan, n, cel) >= 0.35) Z.akcja(stan, n, { typ: 'ekspansja', co: 'atakSieci', cel, r }); }
      else if (g('k') > 0.5) { const k = Z.krajeZWplywem(stan, n).filter(x => Z.wplyw(stan, x, n) < 70 && !Z.bladKampaniiSieci(stan, n, x)).sort((a, b) => Z.wplyw(stan, b, n) - Z.wplyw(stan, a, n))[0]; if (k && X.cena(stan, n, C.kampania.koszt) <= budzet) Z.akcja(stan, n, { typ: 'ekspansja', co: 'kampaniaSieci', cel: k }); }
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
