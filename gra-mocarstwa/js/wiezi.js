// ============================================================================
//  MOCARSTWA – więzi z sojusznikami i satelitami (31.12): co łamie sojusz, co go osłabia i czym poprawić relacje
//  Okno: js/okno-wiezi.js (Dyplomacja → Sojusznicy). Objaśnienia: js/opisy.js.
//  Stan: stan.wiezi = { 'n>k': { inw: wspólne inwestycje, ost: { działanie: tura }, gw: { od, do } } }, w.prz = [kto już został ukarany za przyjaźń z wrogiem]
//        stan.podeb = { 'n>k': tura } – ostatnie podbieranie wpływów sojusznikowi
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, wpis, zywy, los, doplata, dodajUlamek } = W;
  const F = Z.ZASADY.wiezi = {
    zlamanie: { relacje: 30, inni: 8, poparcie: 0.5, casus: 4, wykryte: 15 },   // wykryte = o tyle muszą spaść relacje, żeby uznać tajną operację za wykrytą
    oslabia: { wplyw: 0.3, przyjazn: 8, podbieranie: 5, wrogie: 10, umowa: 5, strefa: 25, przerwa: 3 },   // wplyw = za każdy % wpływów sojusznika w zaatakowanym kraju
    odejscie: -20,
    dzialania: {
      wizyta: { nazwa: 'Wizyta państwowa', ikona: '🤝', koszt: 3, relacje: 5, opor: -4, przerwa: 3 },
      szczyt: { nazwa: 'Szczyt', ikona: '🏛️', koszt: 9, relacje: 12, opor: -8, przerwa: 6 },
      wymiana: { nazwa: 'Wymiana studentów', ikona: '🎓', koszt: 5, relacje: 5, opor: -4, przerwa: 4, nauka: 0.1 },
      cwiczenia: { nazwa: 'Wspólne ćwiczenia', ikona: '🎖️', koszt: 5, relacje: 6, opor: -2, przerwa: 4, wojsko: 0.1 },
      bron: { nazwa: 'Dostawa broni', ikona: '📦', koszt: 2, relacje: 9, opor: -3, przerwa: 4, oddaje: 0.5, sprzet: 0.05 },
      technologia: { nazwa: 'Przekazanie technologii', ikona: '🔬', koszt: 10, relacje: 9, opor: -6, przerwa: 5, daje: 0.5 },
      fabryka: { nazwa: 'Wspólna fabryka', ikona: '🏭', koszt: 16, relacje: 8, opor: -6, przerwa: 3, inw: 'warsztat' },
      kolej: { nazwa: 'Wspólna kolej', ikona: '🚆', koszt: 14, relacje: 8, opor: -6, przerwa: 3, inw: 'kolej' },
      szpital: { nazwa: 'Wspólny szpital', ikona: '🏥', koszt: 12, relacje: 8, opor: -10, przerwa: 3, inw: 'szpital' },
      gwarancja: { nazwa: 'Gwarancja obrony', ikona: '🛡️', koszt: 1, relacje: 10, opor: -6, przerwa: 10, tury: 10 },
      ziemia: { nazwa: 'Oddaj ziemię', ikona: '🗺️', koszt: 0, relacje: 20, wlasna: 35, opor: -20, przerwa: 1 }
    },
    naTure: 2, inwestycje: { max: 3, relacje: 1, opor: -1 },   // każda inwestycja na stałe: relacje +1 na turę (do 80), opór −1 na turę
    gwarancja: { czas: 2, zlamana: 40, swiat: 6 }
  };
  const D = F.dzialania, zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); };
  const tur = t => `${t} ${t === 1 ? 'turę' : t % 10 >= 2 && t % 10 <= 4 && (t < 10 || t > 20) ? 'tury' : 'tur'}`, cena = (stan, n, k) => zaokr(k * Z.mnoznikCenBroni(stan, n) * doplata(stan.narody[n]));
  const obchodzi = (stan, ...l) => l.some(x => czlowiek(stan.narody[x]));

  // ---- Złamanie sojuszu ---------------------------------------------------------------------------------------------------------------------
  Z.zlamSojusz = function (stan, kto, z, powod) {
    if (!Z.traktat(stan, kto, z)) return false; const Q = F.zlamanie, N = stan.narody[kto], grupa = Z.sojusznicyTraktatowi(stan, kto).filter(x => Z.traktat(stan, x, z));
    W.opuscSojusze(stan, kto, z); Z.zmienRelacje(stan, kto, z, -Q.relacje); for (const x of grupa) if (x !== z) Z.zmienRelacje(stan, kto, x, -Q.inni);
    dodajUlamek(N, 'stabilnosc', -Q.poparcie); const C = stan.narody[z]; (C.casus = C.casus || {})[kto] = Math.max(C.casus[kto] || 0, stan.runda + Q.casus);
    wpis(stan, `💔 Koniec sojuszu: ${N.nazwa} – ${C.nazwa}. Powód: ${powod}.`, 'wazne', [kto, z]); return true;
  };
  Z.poWykryciu = (stan, n, cel) => Z.zlamSojusz(stan, n, cel, 'wykryta tajna operacja');
  const oslab = Z.oslabSojusz = (stan, kto, z, ile, powod) => { Z.zmienRelacje(stan, kto, z, -ile); for (const [a, b] of [[kto, z], [z, kto]]) raport(stan.narody[a], `💔 ${naz(stan, b)}: relacje −${ile} (${powod}).`); };
  // atak na satelitę sojusznika łamie sojusz, atak na kraj pod jego wpływem go osłabia
  Z.haki.wojna.push((stan, a, b) => {
    if (Z.zalezne(stan, a, b)) return;
    for (const p of Z.patroni(stan, b)) if (p !== a && Z.traktat(stan, a, p)) Z.zlamSojusz(stan, a, p, `atak na państwo satelickie (${naz(stan, b)})`);
    if (Z.malyKraj(stan, b)) for (const x of Z.wplywyKraju(stan, b)) { const ile = Math.round(x.ile * F.oslabia.wplyw); if (ile > 0 && x.n !== a && stan.narody[x.n] && stan.narody[x.n].zyje && Z.traktat(stan, a, x.n)) oslab(stan, a, x.n, ile, `atak na kraj pod wpływem: ${naz(stan, b)}`); }
  });
  { // tajne operacje, pomoc wrogowi, zrywanie umów i podbieranie wpływów
    const tajne = new Set(['operacja', 'opozycja', 'policja', 'ekspansja']), opakuj = (co, po) => { const stara = AKCJE[co]; if (stara) AKCJE[co] = (stan, n, a, N) => po(stan, n, a || {}, () => stara(stan, n, a, N)); };
    for (const co of tajne) opakuj(co, (stan, n, a, wykonaj) => {
      if (co === 'ekspansja' && !/^(atakSieci|kampania|cyberatak)/.test(a.co || '')) return wykonaj();
      const cel = a.cel && stan.narody[a.cel] ? a.cel : a.co === 'cyberatak' ? Z.prowadzi(stan, a.s) : null, soj = cel && Z.traktat(stan, n, cel), r = soj ? Z.relacja(stan, n, cel) : 0, w = wykonaj();
      if (soj && w && w.ok && (w.wykryty === true || w.wykryta === true || Z.relacja(stan, n, cel) <= Math.max(-100, r - F.zlamanie.wykryte)) && Z.relacja(stan, n, cel) < r) Z.poWykryciu(stan, n, cel); return w;
    });
    const pomogl = (stan, n, komu, wrog) => { for (const y of wrog ? [wrog] : Z.wrogowie(stan, komu)) if (Z.traktat(stan, n, y) && !Z.wSojuszu(stan, n, komu)) Z.zlamSojusz(stan, n, y, `pomoc dla jego wroga (${naz(stan, komu)})`); };
    opakuj('dar', (stan, n, a, wykonaj) => { const w = wykonaj(); if (w && w.ok) pomogl(stan, n, a.cel); return w; });
    opakuj('sztab', (stan, n, a, wykonaj) => { const w = wykonaj(); if (a.co === 'pomoc' && w && w.ok) pomogl(stan, n, a.cel, a.wrog); return w; });
    opakuj('zerwijUmowe', (stan, n, a, wykonaj) => { const w = wykonaj(); if (w && w.ok && a.cel && Z.traktat(stan, n, a.cel)) oslab(stan, n, a.cel, F.oslabia.umowa, 'zerwana umowa'); return w; });
    opakuj('zerwijKontrakt', (stan, n, a, wykonaj) => { const k = (stan.kontrakty || []).find(x => String(x.id) === String(a.id)), w = wykonaj(); if (k && w && w.ok) { const y = k.od === n ? k.dla : k.od; if (Z.traktat(stan, n, y)) oslab(stan, n, y, F.oslabia.umowa, 'zerwany kontrakt'); } return w; });
    WP.poDzialaniu.push((stan, n, k, A, co, zmiana) => {   // tylko między graczem a komputerem: komputery w jednym bloku stale się mijają
      const l = Z.wplywyKraju(stan, k).filter(x => x.n !== n && x.ile >= F.oslabia.strefa && stan.narody[x.n] && Z.traktat(stan, n, x.n) && obchodzi(stan, n, x.n)); if (!l.length || (!(zmiana > 0) && !A.wrogie)) return;
      for (const x of l) { const id = n + '>' + x.n; if ((stan.podeb || {})[id] + F.oslabia.przerwa > stan.runda) continue; (stan.podeb = stan.podeb || {})[id] = stan.runda; oslab(stan, n, x.n, A.wrogie ? F.oslabia.wrogie : F.oslabia.podbieranie, `podbieranie wpływów: ${naz(stan, k)}`); }
    });
  }

  // ---- Działania poprawiające relacje: { typ: 'wiez', co, cel, t } ----------------------------------------------------------------------------
  const wiez = (stan, n, k) => (stan.wiezi || {})[n + '>' + k] || null, zaloz = (stan, n, k) => { stan.wiezi = stan.wiezi || {}; return stan.wiezi[n + '>' + k] || (stan.wiezi[n + '>' + k] = { inw: 0, ost: {} }); };
  Z.wiez = wiez;
  Z.bliscy = (stan, n) => Z.sojusznicyTraktatowi(stan, n).concat(Z.satelityNarodu(stan, n)).filter((x, i, l) => l.indexOf(x) === i);
  Z.cenaWiezi = (stan, n, co) => cena(stan, n, D[co].koszt);
  Z.ziemieDoOddania = (stan, n, k) => Z.terytoriaNarodu(stan, n).filter(t => stan.t[t].r !== n && t !== stan.narody[n].stolica && (stan.t[t].r === k || Object.keys(Z.sasiedzi(stan, t)).some(y => stan.t[y] && stan.t[y].w === k)));
  Z.bladWiezi = function (stan, n, k, co, t) {
    const X = Object.hasOwn(D, co || '') ? D[co] : null, N = stan.narody[n]; if (!X) return 'Nie ma takiego działania.'; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (!Z.bliscy(stan, n).includes(k)) return 'To nie jest twój sojusznik ani satelita.';
    const w = wiez(stan, n, k), o = w && w.ost[co], cz = o === undefined || o === null ? 0 : o + X.przerwa - stan.runda; if (cz > 0) return `Znów za ${tur(cz)}.`;
    if (w && w.dz && w.dz.r === stan.runda && w.dz.n >= F.naTure) return `Najwyżej ${F.naTure} działania na turę wobec jednego państwa.`;
    if (X.inw) { if (w && w.inw >= F.inwestycje.max) return `Najwyżej ${F.inwestycje.max} wspólne inwestycje.`; if (co === 'kolej' && (stan.narody[k].kolej || 0) >= 3) return 'Ma już dobrą kolej.'; }
    if (co === 'bron' && N.d.wojsko < 1.5) return 'Za mało wojska.'; if (co === 'technologia' && N.d.technologia <= stan.narody[k].d.technologia) return 'Ma tyle samo naukowców co ty.';
    if (co === 'ziemia') { const l = Z.ziemieDoOddania(stan, n, k); if (!l.length) return 'Nie masz zdobytej ziemi obok tego kraju.'; if (t !== undefined && !l.includes(t)) return 'Tej ziemi nie możesz oddać.'; }
    const c = Z.cenaWiezi(stan, n, co); return N.skarb < c ? `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` : null;
  };
  AKCJE.wiez = function (stan, n, a, N) {
    const k = a.cel, co = a.co, b = Z.bladWiezi(stan, n, k, co, a.t); if (b) return zle(b); if (co === 'ziemia' && a.t === undefined) return zle('Wybierz ziemię.');
    const X = D[co], C = stan.narody[k], w = zaloz(stan, n, k), dop = [], sat = (stan.satelity || []).find(x => x.p === n && x.s === k); let rel = X.relacje, opor = X.opor;
    N.skarb = zaokr(N.skarb - Z.cenaWiezi(stan, n, co)); w.ost[co] = stan.runda; w.dz = { r: stan.runda, n: (w.dz && w.dz.r === stan.runda ? w.dz.n : 0) + 1 };
    if (X.nauka) { dodajUlamek(N, 'technologia', X.nauka); dodajUlamek(C, 'technologia', X.nauka); dop.push(`obie strony +${Z.liczba(X.nauka * Z.DZIALY.technologia.jedn.krok, 1)} tys. naukowców`); }
    if (X.wojsko) { dodajUlamek(N, 'wojsko', X.wojsko); dodajUlamek(C, 'wojsko', X.wojsko); dop.push(`obie strony +${Z.liczba(X.wojsko * Z.DZIALY.wojsko.jedn.krok, 1)} tys. żołnierzy`); }
    if (X.daje) { dodajUlamek(C, 'technologia', X.daje); dop.push('kraj dostaje naukowców'); }
    if (X.oddaje) { dodajUlamek(N, 'wojsko', -X.oddaje); dodajUlamek(C, 'wojsko', X.oddaje); let ile = 0; for (const [typ, q] of Object.entries(N.sprzet || {})) { const S = Z.SPRZET[typ], x = Math.floor(q * X.sprzet); if (S && S.kat === 'wojsko' && !S.piechota && x > 0) { W.dodajSprzet(N, typ, -x); W.dodajSprzet(C, typ, x); ile += x; } } dop.push(`oddajesz ${Z.liczba(X.oddaje * Z.DZIALY.wojsko.jedn.krok, 1)} tys. żołnierzy${ile ? ` i ${ile} szt. sprzętu` : ''}`); }
    if (X.inw) { w.inw++; if (X.inw === 'kolej') C.kolej = (C.kolej || 0) + 1; else W.dodajObiekt(stan, k, X.inw, 1, C.stolica); W.synchronizuj(stan, k); dop.push(`na stałe ${sat ? `opór −${Math.abs(F.inwestycje.opor)}` : `relacje +${F.inwestycje.relacje}`} na turę`); }
    if (co === 'gwarancja') { w.gw = { od: stan.runda, do: stan.runda + X.tury }; dop.push(`obowiązuje ${tur(X.tury)}`); }
    if (co === 'ziemia') { const T = stan.t[a.t], swoja = T.r === k; if (swoja) { rel = X.wlasna; opor = -X.wlasna; }
      const kasa = N.skarb, stab = N.d.stabilnosc, zd = C.licz.zdobyte, ck = C.skarb; W.zmienWlasciciela(stan, a.t, k); N.skarb = kasa; C.skarb = ck; N.d.stabilnosc = stab; C.licz.zdobyte = zd;   // to dar, nie podbój: bez kontrybucji
      W.przeliczFronty(stan); W.synchronizuj(stan, n); W.synchronizuj(stan, k); wpis(stan, `🗺️ ${N.nazwa} oddaje ziemię (${Z.nazwaT(stan, a.t)}) państwu ${C.nazwa}.`, 'wazne', [n, k]); }
    Z.zmienRelacje(stan, n, k, rel); if (sat) { sat.u = sat.u || { sur: {}, op: 0 }; sat.u.op = ogr(Math.round(((sat.u.op || 0) + opor) * 10) / 10, 0, 100); }
    if (co !== 'ziemia' && obchodzi(stan, n, k)) wpis(stan, `${X.ikona} ${X.nazwa}: ${N.nazwa} i ${C.nazwa}.`, 'dyplomacja', [n, k]);
    return { ok: true, tekst: `${X.nazwa} (${C.nazwa}): relacje +${rel}${sat ? `, opór −${Math.abs(opor)}` : ''}${dop.length ? ', ' + dop.join(', ') : ''}.` };
  };
  { const zm = Z.zmianaOporuSatelity; Z.zmianaOporuSatelity = (stan, p, s) => { const w = wiez(stan, p, s); return Math.round((zm(stan, p, s) + (w && w.inw ? w.inw * F.inwestycje.opor : 0)) * 10) / 10; }; }

  // ---- Koniec rundy: przyjaźń z wrogiem sojusznika, gwarancje, odchodzenie sojuszników -----------------------------------------------------------
  Z.haki.runda.push(stan => {
    if (stan.wiezi) for (const [id, w] of Object.entries(stan.wiezi)) {
      const [n, k] = id.split('>'); if (!stan.narody[n] || !stan.narody[k] || !stan.narody[n].zyje || !stan.narody[k].zyje) { delete stan.wiezi[id]; continue; }
      if (w.inw && Z.traktat(stan, n, k) && Z.relacja(stan, n, k) < 80) Z.zmienRelacje(stan, n, k, w.inw * F.inwestycje.relacje);
      if (w.gw) { const Q = F.gwarancja, atak = stan.wojny.find(x => x.b === k && x.od >= w.gw.od && x.a !== n && !Z.wWojnie(stan, n, x.a) && stan.runda - x.od >= Q.czas);
        if (atak && Z.bliscy(stan, n).includes(k)) { delete w.gw; Z.zmienRelacje(stan, n, k, -Q.zlamana); Z.protestSwiata(stan, n, k, Q.swiat); wpis(stan, `🛡️ ⚠ ${naz(stan, n)} nie broni państwa ${naz(stan, k)} mimo gwarancji. Relacje −${Q.zlamana}.`, 'wazne', [n, k]); const s = (stan.satelity || []).find(x => x.p === n && x.s === k); if (s) { s.u = s.u || { sur: {}, op: 0 }; s.u.op = Math.min(100, (s.u.op || 0) + 25); } }
        else if (w.gw.do <= stan.runda) delete w.gw; }
    }
    if (!stan.sojusze.length) return;
    for (const w of stan.wojny) for (const [x, y] of [[w.a, w.b], [w.b, w.a]]) for (const p of Z.sojusznicyTraktatowi(stan, x)) {
      if (p === y || Z.zalezne(stan, p, y) || (w.prz || []).includes(p + '>' + x) || !(Z.maUmowe(stan, p, y) || Z.pakt(stan, p, y) || Z.traktat(stan, p, y))) continue;
      (w.prz = w.prz || []).push(p + '>' + x); oslab(stan, p, x, F.oslabia.przyjazn, `przyjaźń z wrogiem: ${naz(stan, y)}`);
    }
    for (const g of stan.sojusze.slice()) for (const n of g.czlonkowie.slice()) {   // komputer odchodzi od sojusznika, którego ma dość
      if (czlowiek(stan.narody[n]) || !stan.narody[n].zyje) continue; const zly = g.czlonkowie.find(x => x !== n && stan.narody[x].zyje && Z.traktat(stan, n, x) && Z.relacja(stan, n, x) < F.odejscie); if (!zly) continue;
      W.opuscSojusze(stan, n, zly); wpis(stan, `💔 ${naz(stan, n)} odchodzi z sojuszu. Ma dość państwa ${naz(stan, zly)}.`, 'wazne', [n, zly]);
    }
  });

  // ---- Doradca ----
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    if (!Z.mocarstwo(stan, n)) return; const sat = Z.satelityNarodu(stan, n), bez = sat.find(k => !Z.kierunekSatelity(stan, n, k)), zly = sat.find(k => Z.nakazy(stan, n, k).op >= 45);
    if (zly) dodaj({ id: 'satop', w: 66, t: `${naz(stan, zly)}: opór satelity rośnie. Użyj tajnej policji albo rozwijaj dobrobyt.`, okno: 'satelita:' + zly });
    if (bez && N.skarb > Z.cenaKierunkuSat(stan, n) * 3) dodaj({ id: 'satkier', w: 46, t: `Wyznacz kierunek rozwoju: ${naz(stan, bez)}.`, okno: 'satelita:' + bez });
    const slaby = Z.sojusznicyTraktatowi(stan, n).find(k => Z.relacja(stan, n, k) < 10); if (slaby) dodaj({ id: 'sojsl', w: 58, t: `Sojusz słabnie: ${naz(stan, slaby)}. Popraw relacje.`, okno: 'sojusznicy' });
    for (const [id, w] of Object.entries(stan.wiezi || {})) if (w.gw && id.startsWith(n + '>')) { const k = id.slice(n.length + 1), x = Z.wrogowie(stan, k).find(y => !Z.wWojnie(stan, n, y)); if (x) dodaj({ id: 'gwar', w: 97, t: `Obiecana obrona: ${naz(stan, k)} walczy z państwem ${naz(stan, x)}. Bez pomocy sojusz bardzo ucierpi.`, okno: 'dyplomacja:' + x, wazne: true }); }
    if (stan.runda > 5 && !N.zsyn && N.skarb > 4 * Math.max(20, Z.podatki(stan, n).netto) && Object.values(N.sur).filter(q => q < 1).length >= 4) dodaj({ id: 'niezal', w: 50, t: 'Masz pieniądze, a brakuje surowców. Kup je u pośredników albo zbuduj fabryki zastępcze.', okno: 'gospodarka:niezaleznosc' });
  });

  // ---- Komputer: dba o sojuszników i satelity -----------------------------------------------------------------------------------------------------
  WP.gdyAI.push(AI => {
    AI.wiezi = function (stan, n, N) {
      if (!Z.mocarstwo(stan, n) || los(stan) > 0.35) return; const zapas = AI.skarbiec ? AI.skarbiec(stan, n) : 60; if (N.skarb < zapas) return;
      const l = Z.bliscy(stan, n).map(k => { const s = Z.jestPatronem(stan, n, k); return { k, s, w: s ? Z.nakazy(stan, n, k).op : 40 - Z.relacja(stan, n, k) + (czlowiek(stan.narody[k]) ? 10 : 0) }; }).filter(x => x.w > 10).sort((a, b) => b.w - a.w)[0]; if (!l) return;
      const nad = N.skarb - zapas, kol = nad > zapas ? ['szpital', 'fabryka', 'technologia', 'szczyt', 'wymiana', 'cwiczenia', 'wizyta'] : ['wizyta', 'wymiana', 'cwiczenia', 'szczyt'];
      for (const co of kol) if (!Z.bladWiezi(stan, n, l.k, co) && Z.cenaWiezi(stan, n, co) < Math.max(nad * 0.3, zapas * 0.1)) { Z.akcja(stan, n, { typ: 'wiez', co, cel: l.k }); break; }
    };
  });
  if (typeof module !== 'undefined') module.exports = Z.zlamSojusz;
})(typeof window !== 'undefined' ? window : globalThis);
