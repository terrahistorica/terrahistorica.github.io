// ============================================================================
//  MOCARSTWA – elektrownie atomowe: rodzaje reaktorów, tryby pracy, ciepło, odpady, bezpieczeństwo, elektrownie w innych krajach
//  Budynek „atomowa”: o.rk = rodzaj reaktora, o.tr = tryb pracy, o.trR = tura zmiany trybu, o.cp = 1 (sieć ciepłownicza), o.bz = zabezpieczenia 0–2
//  Państwo: N.at = { rk: reaktor do następnej budowy, odp: odpady, skl: składowiska, mat: materiał na głowice }
//  Świat: stan.atZ = [{ id, od, w, za }] – elektrownie zbudowane mniejszym krajom. Okno: js/okno-atomu.js. Objaśnienia: js/opisy.js.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, wpis, zaplac, niestac, doplata } = W;
  const F = Object.assign(Z.ZASADY.atom, {
    // cena i ryzyko = mnożniki, moc = prąd i skutki, uran = zużycie na jednostkę mocy, sabotaz = szansa awarii po sabotażu, nauka = potrzebna technologia
    reaktory: {
      tani:       { nazwa: 'Tani reaktor', ikona: '🟠', cena: 0.65, moc: 1, uran: 1.1, ryzyko: 4, sabotaz: 1.6 },
      zwykly:     { nazwa: 'Zwykły reaktor', ikona: '⚛️', cena: 1, moc: 1, uran: 1, ryzyko: 1, sabotaz: 1 },
      bezpieczny: { nazwa: 'Bezpieczny reaktor', ikona: '🛡️', cena: 1.45, moc: 1.1, uran: 0.85, ryzyko: 0.15, sabotaz: 0.3 },
      male:       { nazwa: 'Małe reaktory', ikona: '🔹', cena: 0.6, moc: 0.6, uran: 0.7, ryzyko: 0.1, sabotaz: 0.3, tury: 1, nauka: 7 }
    },
    // kraj = jaka część prądu zostaje w kraju; pkb = premia do PKB budynków za pełną moc
    tryby: {
      kraj:    { nazwa: 'Prąd dla kraju', ikona: '🏠', kraj: 1, pkb: 0.05 },
      eksport: { nazwa: 'Eksport prądu', ikona: '💶', kraj: 0, cena: 1 },          // cena = pieniądze (×10 mln $) za 1 GW na turę
      wojsko:  { nazwa: 'Cele wojskowe', ikona: '☢️', kraj: 0.5, material: 1 }      // materiał na turę przy pełnej mocy
    },
    pkbMax: 0.2, zmiana: 3,
    material: { max: 12, glowica: 3, cena: 0.5, uran: 2, tury: 2 },                 // głowica z materiału: tyle materiału, część ceny, uran, tury
    cieplo: { koszt: 28, wegiel: 0.8, gaz: 0.8, zasieg: 5, towar: 0.2 },            // mniej paliw w miastach, zakłady w zasięgu (°) dają więcej towaru
    bezpieczenstwo: { koszt: [0, 14, 24], mnoznik: 0.5 },
    odpady: { naTure: 0.5, miejsce: 6, skladowisko: 10, max: 4, koszt: 18, przerob: { ile: 6, uran: 2, koszt: 8 }, ryzyko: 2, poparcie: -0.4 },
    zagranica: { koszt: 50, uran: 3, tury: 3, wplywy: 25, relacje: 0, dochod: 6, stale: 1.2, max: 5, poziom: 2, koniec: 10 }
  });
  const zle = blad => ({ ok: false, blad }), ok = tekst => ({ ok: true, tekst }), czlowiek = N => N.gracz === 'czlowiek', naz = (stan, n) => stan.narody[n].nazwa;
  const wl = (o, k) => Object.prototype.hasOwnProperty.call(o, k), sin = (T, k, d) => T[wl(T, k) ? k : d];
  // własny ciąg losowań każdej części gry – nie zmienia reszty gry
  W.ciag = (pole, ziarno) => stan => { let t = (stan[pole] = ((stan[pole] === undefined ? (stan.ziarno || 1) ^ ziarno : stan[pole]) + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const los = W.ciag('losAt', 0x5A17C3E1);
  const at = N => N.at || (N.at = { odp: 0, skl: 0, mat: 0 }), moje = N => N.obiekty.filter(o => o.typ === 'atomowa');

  Z.reaktor = o => sin(F.reaktory, o.rk, 'zwykly');
  Z.trybAtomu = o => (wl(F.tryby, o.tr) ? o.tr : 'kraj');
  Z.reaktorBudowy = (stan, n) => { const N = stan.narody[n], k = N.at && N.at.rk; return wl(F.reaktory, k) && !Z.bladReaktoraAtomu(stan, n, k) ? k : 'zwykly'; };
  Z.bladReaktoraAtomu = (stan, n, k) => (!wl(F.reaktory, k) ? 'Nie ma takiego reaktora.' : F.reaktory[k].nauka && stan.narody[n].d.technologia < F.reaktory[k].nauka ? `Potrzeba technologii na poziomie ${F.reaktory[k].nauka}.` : null);
  // moc jednej elektrowni (1 = zwykły reaktor na poziomie 2 z pełnym paliwem) i jej zużycie uranu
  const surowa = (N, o) => (W.nieDziala(N, o) ? 0 : Z.ZASADY.rozbudowa.zyski[o.poz || 1] * (o.op === undefined ? 1 : o.op) * Z.reaktor(o).moc);
  Z.uranAtomu = N => (N.bud.atomowa ? moje(N).reduce((a, o) => a + surowa(N, o) * Z.reaktor(o).uran, 0) * F.uran : 0);
  Z.paliwoAtomu = N => { const p = Z.uranAtomu(N) + ((N.resz || {}).uran || 0); return p > 0 ? Math.min(1, ((N.sur || {}).uran || 0) / p) : 0; };
  Z.mocElektrowni = (N, o) => surowa(N, o) * Z.paliwoAtomu(N);
  // moc wszystkich elektrowni: bez trybu – część pracująca dla kraju; 'eksport' / 'wojsko' – elektrownie w tym trybie; 'razem' – wszystkie
  Z.mocAtomu = function (N, tryb) {
    if (!N.bud.atomowa) return 0;
    let w = 0; for (const o of moje(N)) { const t = Z.trybAtomu(o); w += surowa(N, o) * (tryb === 'razem' || tryb === t ? 1 : tryb ? 0 : F.tryby[t].kraj); }
    return w ? w * Z.paliwoAtomu(N) : 0;
  };
  Z.premiaPkbAtomu = N => (N.bud.atomowa ? Math.min(F.pkbMax, F.tryby.kraj.pkb * Z.mocAtomu(N, 'kraj')) : 0);
  Z.eksportAtomu = N => { const gw = N.bud.atomowa ? Z.mocAtomu(N, 'eksport') * Z.ZASADY.finanse.prad.daje.atomowa * (1 + W.perk(N, 'prad')) : 0; return { gw, ile: Math.round(gw * F.tryby.eksport.cena * 100) / 100 }; };

  // ---- Ciepło: mniej węgla i gazu w miastach, więcej towaru w zakładach w pobliżu ------------------------------------------
  const odl = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos((a[0] + b[0]) * Math.PI / 360));
  Z.cieplownie = N => (N.bud.atomowa ? moje(N).filter(o => o.cp && !W.nieDziala(N, o)) : []);
  Z.mocCiepla = N => { const l = Z.cieplownie(N); return l.length ? l.reduce((a, o) => a + surowa(N, o), 0) * Z.paliwoAtomu(N) : 0; };
  Z.wZasieguCiepla = (N, o) => !!o.p && Z.cieplownie(N).some(c => c.p && ((c.m && c.m === o.m) || odl(c.p, o.p) <= F.cieplo.zasieg));
  // o ile więcej towaru dają zakłady danego rodzaju (średnio): ciepło z elektrowni i stacje towarowe (js/kolej.js)
  Z.premiaTowaru = function (stan, n, typ) {
    const N = stan.narody[n], c = Z.cieplownie(N).length && Z.paliwoAtomu(N) > 0; let moc = 0, w = 0;
    for (const o of N.obiekty) if (o.typ === typ) { const m = Z.mocObiektu(stan, n, o); if (!m) continue; moc += m; w += m * ((c && Z.wZasieguCiepla(N, o) ? F.cieplo.towar * Z.paliwoAtomu(N) : 0) + (Z.premiaTowarowej ? Z.premiaTowarowej(stan, n, o.m) : 0)); }
    return moc ? w / moc + (Z.zd(stan, n).towar || 0) : 0;   // + zdolność państwa
  };

  // ---- Bezpieczeństwo i odpady --------------------------------------------------------------------------------------------
  Z.miejsceNaOdpady = N => F.odpady.miejsce + F.odpady.skladowisko * ((N.at || {}).skl || 0);
  Z.zaDuzoOdpadow = N => !!N.at && N.at.odp > Z.miejsceNaOdpady(N) + 1e-9;
  const szansa = Z.szansaAwarii;
  // bez elektrowni (o) – zwykły reaktor bez zabezpieczeń
  Z.ryzykoReaktora = (stan, n, o) => szansa(stan, n) * Z.reaktor(o).ryzyko * Math.pow(F.bezpieczenstwo.mnoznik, o.bz || 0) * (Z.zaDuzoOdpadow(stan.narody[n]) ? F.odpady.ryzyko : 1);
  Z.awariaPoSabotazu = o => Math.min(0.6, F.awaria.sabotaz * Z.reaktor(o).sabotaz * Math.pow(F.bezpieczenstwo.mnoznik, o.bz || 0));
  Z.haki.poparcie.push((stan, n, N, dodaj) => { if (Z.zaDuzoOdpadow(N)) dodaj('odpady z elektrowni atomowych', F.odpady.poparcie); });

  // ---- Elektrownie dla mniejszych krajów ------------------------------------------------------------------------------------
  Z.atomZagranica = (stan, n) => (stan.atZ || []).filter(x => x.od === n);
  Z.bladAtomuZagranica = function (stan, n, k) {
    const Q = F.zagranica, N = stan.narody[n]; if (!Z.malyKraj(stan, k)) return 'Wybierz mniejszy kraj.';
    if (Z.poziomAtomu(stan, n) < Q.poziom) return `Potrzebujesz własnej elektrowni atomowej na poziomie ${Q.poziom}.`;
    if ((stan.atZ || []).some(x => x.w === k)) return 'Ten kraj ma już elektrownię atomową.';
    if (Z.atomZagranica(stan, n).length >= Q.max) return `Najwyżej ${Q.max} elektrowni za granicą.`;
    if (Z.wWojnie(stan, n, k)) return 'Trwa wojna z tym krajem.';
    if (Z.wplyw(stan, k, n) < Q.wplywy) return `Potrzeba ${Q.wplywy}% wpływów (masz ${Math.round(Z.wplyw(stan, k, n))}%).`;
    return Z.relacja(stan, n, k) < Q.relacje ? 'Ten kraj nie ufa twojemu państwu.' : null;
  };
  Z.kosztAtomuZagranica = (stan, n) => ({ pieniadze: zaokr(F.zagranica.koszt * doplata(stan.narody[n])), sur: { uran: F.zagranica.uran }, tury: F.zagranica.tury });
  Z.haki.dochod.push((stan, n) => (stan.atZ ? F.zagranica.dochod * stan.atZ.filter(x => x.od === n && !x.za).length : 0));
  WP.stale.push((stan, k, n) => (stan.atZ && stan.atZ.some(x => x.od === n && x.w === k && !x.za) ? ['Elektrownia atomowa', F.zagranica.stale] : null));
  Z.haki.runda.push(stan => {
    if (!stan.atZ) return;
    stan.atZ = stan.atZ.filter(x => {
      const zyje = stan.narody[x.od].zyje && Z.malyKraj(stan, x.w), dobrze = zyje && !Z.wWojnie(stan, x.od, x.w) && Z.wplyw(stan, x.w, x.od) >= F.zagranica.koniec;
      if (!dobrze && zyje) wpis(stan, `☢️ ${naz(stan, x.w)} przejmuje elektrownię atomową, którą zbudowało państwo ${naz(stan, x.od)}.`, 'dyplomacja', [x.od, x.w]);
      if (dobrze && x.za) { x.za--; if (!x.za) wpis(stan, `☢️ ${naz(stan, x.w)}: rusza elektrownia atomowa zbudowana przez państwo ${naz(stan, x.od)}.`, 'dyplomacja', [x.od, x.w]); }
      return dobrze;
    });
    if (!stan.atZ.length) delete stan.atZ;
  });

  // ---- Akcje ------------------------------------------------------------------------------------------------------------------
  Z.kosztAtomu = function (stan, n, co, i) {
    const N = stan.narody[n], o = N.obiekty[i], m = doplata(N), P = F.odpady, k = x => ({ pieniadze: zaokr(x * m), sur: {} });
    if (co === 'cieplo') return k(F.cieplo.koszt);
    if (co === 'bezp') return o && F.bezpieczenstwo.koszt[(o.bz || 0) + 1] ? k(F.bezpieczenstwo.koszt[(o.bz || 0) + 1]) : null;
    return co === 'skladowisko' ? k(P.koszt) : co === 'odpady' ? k(P.przerob.koszt) : null;
  };
  Z.bladAtomu = function (stan, n, a) {
    const N = stan.narody[n], o = N.obiekty[a.i], P = F.odpady, brak = () => { const k = Z.kosztAtomu(stan, n, a.co, a.i), b = k && niestac(N, k); return b || null; };
    if (a.co === 'reaktor') return Z.bladReaktoraAtomu(stan, n, a.k) || (Z.reaktorBudowy(stan, n) === a.k ? 'Ten reaktor już jest wybrany.' : null);
    if (['tryb', 'cieplo', 'bezp'].includes(a.co) && (!o || o.typ !== 'atomowa' || o.wl)) return 'To nie jest twoja elektrownia atomowa.';
    if (a.co === 'tryb') {
      if (!wl(F.tryby, a.k)) return 'Nie ma takiego trybu.'; if (Z.trybAtomu(o) === a.k) return 'Ten tryb już działa.';
      if (a.k === 'wojsko' && Z.blokadaAtomu(stan, n, 'glowica')) return Z.blokadaAtomu(stan, n, 'glowica');
      const za = o.trR ? o.trR + F.zmiana - stan.runda : 0; return za > 0 ? `Tryb można zmienić za ${za} ${za === 1 ? 'turę' : 'tury'}.` : null;
    }
    if (a.co === 'cieplo') return o.cp ? 'Sieć ciepłownicza już działa.' : brak();
    if (a.co === 'bezp') return Z.kosztAtomu(stan, n, 'bezp', a.i) ? brak() : 'Zabezpieczenia są już najlepsze.';
    if (a.co === 'skladowisko') return !N.at && !N.bud.atomowa ? 'Nie masz elektrowni atomowej.' : (N.at || {}).skl >= P.max ? `Najwyżej ${P.max} składowiska.` : brak();
    if (a.co === 'odpady') return !N.at || N.at.odp < P.przerob.ile ? `Potrzeba ${P.przerob.ile} porcji odpadów.` : brak();
    if (a.co === 'zagranica') return Z.bladAtomuZagranica(stan, n, a.cel) || niestac(N, Z.kosztAtomuZagranica(stan, n)) || null;
    return 'Nieznane polecenie.';
  };
  AKCJE.atom = function (stan, n, a, N) {
    if (!Z.mocarstwo(stan, n)) return zle('Tylko dla mocarstw.');
    const b = Z.bladAtomu(stan, n, a); if (b) return zle(b);
    const o = N.obiekty[a.i], A = at(N), k = Z.kosztAtomu(stan, n, a.co, a.i); if (k) zaplac(N, k);
    if (a.co === 'reaktor') { A.rk = a.k; return ok(`Następna elektrownia: ${F.reaktory[a.k].nazwa.toLowerCase()}.`); }
    if (a.co === 'tryb') { o.tr = a.k; o.trR = stan.runda; W.synchronizuj(stan, n); return ok(`Elektrownia atomowa: ${F.tryby[a.k].nazwa.toLowerCase()}.`); }
    if (a.co === 'cieplo') { o.cp = 1; W.synchronizuj(stan, n); return ok('Sieć ciepłownicza gotowa.'); }
    if (a.co === 'bezp') { o.bz = (o.bz || 0) + 1; return ok(`Zabezpieczenia: poziom ${o.bz}. Ryzyko awarii ${Z.liczba(Z.ryzykoReaktora(stan, n, o) * 100, 2)}% na turę.`); }
    if (a.co === 'skladowisko') { A.skl++; return ok(`Nowe składowisko: miejsce na ${Z.miejsceNaOdpady(N)} porcji odpadów.`); }
    if (a.co === 'odpady') { A.odp = zaokr(A.odp - F.odpady.przerob.ile, 100); W.dodajSurowiec(stan, n, 'uran', F.odpady.przerob.uran); return ok(`Odpady przerobione: +${Z.ilosc('uran', F.odpady.przerob.uran)} uranu.`); }
    zaplac(N, Z.kosztAtomuZagranica(stan, n)); (stan.atZ = stan.atZ || []).push({ id: stan.nastepneId++, od: n, w: a.cel, za: F.zagranica.tury });
    wpis(stan, `☢️ ${N.nazwa} buduje elektrownię atomową w kraju ${naz(stan, a.cel)}.`, 'dyplomacja', [n, a.cel]);
    return ok(`Budowa w kraju ${naz(stan, a.cel)}: gotowe za ${F.zagranica.tury} tury.`);
  };

  // ---- Tura: odpady, materiał, decyzje komputera ---------------------------------------------------------------------------
  Z.haki.tura.push((stan, n, N) => {
    const dar = Z.zd(stan, n).reaktor;
    if (dar && !N.rkDar && Z.atomOd(stan) !== null && stan.runda >= dar.tura && !Z.blokadaAtomu(stan, n, 'atomowa')) { Z.dajReaktor(stan, n); wpis(stan, `☢️ ${N.nazwa}: epoka atomu. Rusza pierwsza elektrownia atomowa.`, 'wazne', [n]); }
    if (!N.bud.atomowa || !Z.mocarstwo(stan, n)) return;
    const A = at(N), m = Z.mocAtomu(N, 'razem'), byl = Z.zaDuzoOdpadow(N);
    if (m > 0) A.odp = zaokr(A.odp + F.odpady.naTure * m, 100);
    if (!byl && Z.zaDuzoOdpadow(N) && czlowiek(N)) N.raport.push('☢️ Brakuje miejsca na odpady z elektrowni atomowych: ryzyko awarii rośnie, poparcie spada.');
    const w = Z.mocAtomu(N, 'wojsko'); if (w > 0) A.mat = Math.min(F.material.max, zaokr(A.mat + w * F.tryby.wojsko.material, 100));
    if (czlowiek(N)) return;
    const akc = a => Z.akcja(stan, n, Object.assign({ typ: 'atom' }, a)).ok, l = moje(N), prad = Z.pradKraju(stan, n), gw = Z.ZASADY.finanse.prad.daje.atomowa, chceBron = !Z.blokadaAtomu(stan, n, 'glowica') && Z.poziomAtomu(stan, n) >= F.glowica.poziom && (N.glowice || 0) < F.glowica.nietykalny && (Z.wrogowie(stan, n).length > 0 || (N.agresja || 0) > 0.035) && A.mat < 6;
    let nadwyzka = prad.daje - prad.bierze;
    l.forEach((o, nr) => {
      const i = N.obiekty.indexOf(o), t = Z.trybAtomu(o), g = Z.mocElektrowni(N, o) * gw; if (o.wl || W.nieDziala(N, o)) return;
      const k = nr === 0 && chceBron ? 'wojsko' : t === 'eksport' ? (nadwyzka < 0 ? 'kraj' : t) : nadwyzka - g > prad.bierze * 0.1 && l.length > 1 && nr > 0 ? 'eksport' : 'kraj';
      if (k !== t && akc({ co: 'tryb', i, k })) nadwyzka += g * (F.tryby[k].kraj - F.tryby[t].kraj);
      if (N.skarb > 160 && !o.cp && los(stan) < 0.3) akc({ co: 'cieplo', i }); else if (N.skarb > 120 && !(o.bz >= 1) && los(stan) < 0.25) akc({ co: 'bezp', i });
    });
    if (A.odp > Z.miejsceNaOdpady(N) - 1 && N.skarb > 40) akc({ co: N.sur.uran < 20 && A.odp >= F.odpady.przerob.ile ? 'odpady' : 'skladowisko' }) || akc({ co: 'odpady' });
    if (N.skarb > 220 && los(stan) < 0.15) { const c = Z.krajeZWplywem(stan, n, F.zagranica.wplywy).filter(k => !Z.bladAtomuZagranica(stan, n, k)).sort((x, y) => Z.wplyw(stan, y, n) - Z.wplyw(stan, x, n) || (x < y ? -1 : 1))[0]; if (c) akc({ co: 'zagranica', cel: c }); }
    if (N.skarb > 300 && Z.reaktorBudowy(stan, n) === 'zwykly') akc({ co: 'reaktor', k: 'bezpieczny' });
  });
  Z.haki.upadek.push((stan, n) => { if (stan.atZ) { stan.atZ = stan.atZ.filter(x => x.od !== n && x.w !== n); if (!stan.atZ.length) delete stan.atZ; } });
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    if (!N.bud.atomowa) return;
    if (N.sur.uran < Z.uranAtomu(N) * 2) dodaj({ id: 'atU', w: 72, t: 'Kończy się uran dla elektrowni atomowych. Podpisz kontrakt.', okno: 'karty:uran' });
    if (Z.zaDuzoOdpadow(N)) dodaj({ id: 'atO', w: 74, t: 'Brakuje miejsca na odpady atomowe. Zbuduj składowisko.', okno: 'gospodarka:atom' });
  });
})(typeof window !== 'undefined' ? window : globalThis);
