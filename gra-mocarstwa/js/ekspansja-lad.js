// ============================================================================
//  MOCARSTWA – ekspansja bliżej domu: tamy na wielkich rzekach (od 1945), elektrownie słoneczne na pustyniach i cyberprzestrzeń (2026),
//  oraz droga do zwycięstwa „Odkrywca” (wszystkie epoki)
//  Sektory: js/ekspansja-dane.js (kraj = gospodarz, dol = kraje w dole rzeki, siec = region świata), wspólne zasady: js/ekspansja.js,
//  okno: js/okno-ekspansji-obszary.js. Objaśnienia: js/opisy.js.
//  Stan: stan.eks.s[tama].woda = kto podpisał umowę o wodzie, stan.eks.s[sieć].prz = do której tury sieć nie działa, N.eks.atS = tura ostatniego cyberataku
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, X = Z.EKS, E = Z.ZASADY.ekspansja, { zaokr, wpis, los } = W;
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa;
  const B = E.budowy = { wplywy: [0, 8, 16, 24], tama: { gospodarz: 0.3, dol: 0.4, relacje: 8, umowa: 12, relacjeU: 8, czesc: 0.85 } };
  const C = E.cyber = { siec: 0.1, atak: { koszt: 9, szansa: 0.6, wykrycie: 0.5, tury: 3, relacje: 15, przerwa: 3 } };
  const O = E.odkrywca = { tury: 5, obecny: 0.75, polowa: 0.4, satelita: 0.3, od: 30, min: { 2026: 3, 1936: 5 }, czesc: 0.5 };   // min = najmniejsza siła na pierwsze miejsce, ale nie więcej niż część liczby sektorów obszaru

  // ---- Budowy w mniejszych krajach: potrzebne wpływy u gospodarza ----------------------------------------------------------
  const kod = (stan, l) => (l || []).find(k => Z.scen(stan).narody[k]) || null;
  Z.gospodarzSektora = (stan, id) => kod(stan, (Z.SEKTORY[id] || {}).kraj);
  Z.krajeWDole = (stan, id) => ((Z.SEKTORY[id] || {}).dol || []).map(l => kod(stan, l)).filter(k => k && stan.narody[k].zyje);
  X.dostep.push((stan, n, id, S) => {
    if (!S.kraj) return null; const g = Z.gospodarzSektora(stan, id), G = stan.narody[g];
    if (!G || !G.zyje) { const T = stan.t[Z.scen(stan).narody[g] ? Z.scen(stan).narody[g].stolica : g], w = T && T.w; return w === n || (w && stan.narody[w] && Z.wSojuszu(stan, w, n)) ? null : 'Ziemię zajmuje inne państwo.'; }
    if (g === n) return null; if (Z.wWojnie(stan, n, g)) return `Trwa wojna: ${G.nazwa}.`;
    const p = B.wplywy[Math.min(3, Z.poziomPlacowki(stan, n, id) + 1)]; return Z.wplyw(stan, g, n) < p ? `Potrzebne wpływy: ${G.nazwa} ${p}%.` : null;
  });

  // ---- Tamy: wpływy u gospodarza, spór z krajami w dole rzeki, umowa o wodzie ------------------------------------------------
  Z.umowaOWodzie = (stan, id) => { const s = ((stan.eks || {}).s || {})[id], w = Z.prowadzi(stan, id); return !!s && !!w && s.woda === w; };
  X.moc.push((stan, n, id, S) => (S.tama && Z.umowaOWodzie(stan, id) ? B.tama.czesc : 1));
  const TAMY = Object.keys(Z.SEKTORY).filter(id => Z.SEKTORY[id].tama), mojeTamy = (stan, n) => (stan.eks ? TAMY.filter(id => stan.eks.s[id] && Z.prowadzi(stan, id) === n) : []);
  WP.stale.push((stan, k, n) => { const t = mojeTamy(stan, n).find(id => Z.gospodarzSektora(stan, id) === k); return t ? ['Tama', B.tama.gospodarz] : null; });
  WP.stale.push((stan, k, n) => { const t = mojeTamy(stan, n).filter(id => !Z.umowaOWodzie(stan, id) && Z.krajeWDole(stan, id).includes(k)); return t.length ? ['Spór o wodę', -B.tama.dol * t.length] : null; });
  X.nowaPlacowka.push((stan, n, id, S) => {
    if (!S.tama || Z.umowaOWodzie(stan, id)) return; const l = Z.krajeWDole(stan, id).filter(k => k !== n); for (const k of l) Z.zmienRelacje(stan, n, k, -B.tama.relacje);
    if (l.length) wpis(stan, `💧 ⚠ Spór o wodę: ${S.nazwa}. Tamę buduje ${naz(stan, n)}, protestują: ${l.map(k => naz(stan, k)).join(', ')}.`, 'wazne', [n].concat(l));
  });
  X.obok.push((stan, n, id) => Z.krajeWDole(stan, id).includes(n));   // mocarstwo w dole rzeki może żądać wycofania nawet bez własnej tamy
  Z.bladUmowyWody = function (stan, n, id) {
    const S = Z.SEKTORY[id]; if (!S || !S.tama || !Z.jestSektor(stan, id) || Z.prowadzi(stan, id) !== n) return 'To nie jest twoja tama.'; if (!Z.krajeWDole(stan, id).filter(k => k !== n).length) return 'Nikt nie zgłasza pretensji.';
    if (Z.umowaOWodzie(stan, id)) return 'Umowa już obowiązuje.'; const c = X.cena(stan, n, B.tama.umowa); return stan.narody[n].skarb < c ? `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` : null;
  };
  X.akcje.woda = function (stan, n, a, N) {
    const b = Z.bladUmowyWody(stan, n, a.s); if (b) return zle(b); N.skarb = zaokr(N.skarb - X.cena(stan, n, B.tama.umowa)); stan.eks.s[a.s].woda = n; stan.eks.v++; X.odswiez(stan, [n]);
    const l = Z.krajeWDole(stan, a.s).filter(k => k !== n); for (const k of l) Z.zmienRelacje(stan, n, k, B.tama.relacjeU);
    wpis(stan, `💧 Umowa o wodzie: ${Z.SEKTORY[a.s].nazwa} (${N.nazwa}, ${l.map(k => naz(stan, k)).join(', ')}).`, 'dyplomacja', [n].concat(l)); return { ok: true, tekst: 'Umowa o wodzie podpisana.' };
  };

  // ---- Cyberprzestrzeń: sieć w regionie świata daje wpływy; cyberatak wyłącza cudzy sektor na kilka tur --------------------------
  const SIECI = {}; for (const [id, S] of Object.entries(Z.SEKTORY)) if (S.siec) SIECI[S.siec] = id;
  WP.stale.push((stan, k, n) => {
    const id = SIECI[Z.region(stan, k)]; if (!id || !stan.eks || !stan.eks.s[id] || Z.prowadzi(stan, id) !== n) return null; const m = Z.mocSektora(stan, n, id); return m ? ['Sieć w regionie', Math.round(C.siec * m * 100) / 100] : null;
  });
  Z.bladCyberataku = function (stan, n, id) {
    const S = Z.SEKTORY[id], N = stan.narody[n], g = S && Z.jestSektor(stan, id) && Z.prowadzi(stan, id); if (!S || S.o !== 'cyber' || !g) return 'Nie ma tu czynnej sieci.'; if (g === n) return 'To twoja sieć.';
    if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (stan.runda < E.zadanie.od) return `Od tury ${E.zadanie.od}.`; if (Z.przeciety(stan, id)) return 'Sieć już nie działa.'; if (Z.wSojuszu(stan, n, g) || Z.zalezne(stan, n, g)) return 'Łączy was sojusz albo zależność.';
    const cz = (N.eks || {}).atS === undefined ? 0 : N.eks.atS + C.atak.przerwa - stan.runda; if (cz > 0) return `Znów za ${X.tur(cz)}.`; const c = X.cena(stan, n, C.atak.koszt); return N.skarb < c ? `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` : null;
  };
  X.akcje.cyberatak = function (stan, n, a, N) {
    const b = Z.bladCyberataku(stan, n, a.s); if (b) return zle(b); const S = Z.SEKTORY[a.s], g = Z.prowadzi(stan, a.s); N.skarb = zaokr(N.skarb - X.cena(stan, n, C.atak.koszt)); X.moje(N).atS = stan.runda;
    const udana = los(stan) < C.atak.szansa, wykryta = los(stan) < C.atak.wykrycie; if (udana) { stan.eks.s[a.s].prz = stan.runda + C.atak.tury; stan.eks.v++; X.odswiez(stan, [g]); } if (wykryta) Z.zmienRelacje(stan, n, g, -C.atak.relacje);
    if (udana) wpis(stan, `💻 ⚠ Cyberatak: ${S.nazwa}. ${wykryta ? `Sprawca: ${N.nazwa}` : 'Sprawca nieznany'}.`, 'wazne', wykryta ? [n, g] : [g]); else if (wykryta) wpis(stan, `💻 Nieudany cyberatak: ${S.nazwa}. Sprawca: ${N.nazwa}.`, 'wazne', [n, g]);
    return { ok: true, udana, wykryta, tekst: `${udana ? 'Sieć wyłączona' : 'Atak się nie udał'}${wykryta ? ', ale sprawcę wykryto' : ''}.` };
  };

  // ---- Droga „Odkrywca”: placówka w każdym obszarze i pierwsze miejsce w co najmniej połowie ---------------------------------------
  // siła w obszarze = suma mocy prowadzonych sektorów (wyprawy polarne: bycie pierwszym, kosmos: także satelity)
  const pamiec = new WeakMap();
  Z.silyObszaru = function (stan, o) {
    if (!stan.eks) return []; let p = pamiec.get(stan); if (!p || p.v !== stan.eks.v || p.r !== stan.runda) pamiec.set(stan, p = { v: stan.eks.v, r: stan.runda, o: {} });
    if (!p.o[o]) {
      const w = {}, dod = (n, x) => { w[n] = (w[n] || 0) + x; };
      for (const id of Z.sektory(stan, o)) { if (Z.SEKTORY[id].tylkoWyprawa) { const k = stan.eks.odkr[id]; if (k) dod(k, 1); continue; } const n = Z.prowadzi(stan, id); if (n) dod(n, E.moc[Z.poziomPlacowki(stan, n, id)]); }
      if (o === 'kosmos') for (const n of Object.keys(stan.eks.orb || {})) dod(n, O.satelita * Z.ileSatelitow(stan, n));
      p.o[o] = Object.entries(w).filter(([n]) => stan.narody[n] && stan.narody[n].zyje).map(([n, ile]) => ({ n, ile: Math.round(ile * 100) / 100 })).sort((a, b) => b.ile - a.ile || (a.n < b.n ? -1 : 1));
    }
    return p.o[o];
  };
  Z.minObszaru = (stan, o) => Math.round(Math.min(O.min[Z.epoka(stan)], Z.sektory(stan, o).length * O.czesc) * 10) / 10;
  Z.pierwszyWObszarze = (stan, o) => { const l = Z.silyObszaru(stan, o); return l.length && l[0].ile >= Z.minObszaru(stan, o) && (l.length < 2 || l[0].ile > l[1].ile) ? l[0].n : null; };   // remis = nikt
  Z.obecnyWObszarze = (stan, n, o) => Z.sektory(stan, o).some(id => Z.poziomPlacowki(stan, n, id) > 0 || (Z.SEKTORY[id].tylkoWyprawa && ((stan.narody[n].eks || {}).odk || {})[id])) || (o === 'kosmos' && Z.ileSatelitow(stan, n) > 0);
  Z.DROGI.odkrywca = { nazwa: 'Odkrywca', ikona: '🧭', tury: O.tury, wagaAI: 0.9, wplywyAI: 0.8, opis: 'placówki w większości obszarów ekspansji i pierwsze miejsce w wielu z nich', final: 'Na mapie nie ma już białych plam. Są tylko twoje flagi.',
    stan: (stan, n) => { const l = stan.eks ? Z.obszary(stan) : [], cel = Math.max(1, Math.ceil(l.length * O.obecny)), p = Math.max(1, Math.ceil(l.length * O.polowa)), jest = l.filter(o => Z.obecnyWObszarze(stan, n, o)).length, pr = l.filter(o => Z.pierwszyWObszarze(stan, o) === n).length;
      return { ok: stan.runda >= O.od && jest >= cel && pr >= p, czesci: [{ opis: 'Obszary z placówką', jest: Math.min(jest, cel), cel }, { opis: 'Pierwsze miejsce', jest: pr, cel: p }] }; } };

  // ---- Komputer ----------------------------------------------------------------------------------------------------------------------
  { const zapal = Z.zapalKosmosu; Z.zapalKosmosu = (stan, n) => (Z.jestKosmos(stan) && Z.celKomputera(stan, n) === 'odkrywca' ? Math.max(3, zapal(stan, n)) : zapal(stan, n)); }
  // kto jest blisko wygranej jako „Odkrywca”: komputery chętniej wchodzą mu w drogę
  const lider = new WeakMap();
  X.lider = function (stan) {
    let p = lider.get(stan); if (p && p.r === stan.runda) return p.n; lider.set(stan, p = { r: stan.runda, n: null }); if (stan.runda < 15 || !Z.drogaWlaczona(stan, 'odkrywca')) return null;
    let max = 0.6; for (const n of X.mocarstwa(stan)) { const x = Z.postepDrogi(stan, n, 'odkrywca').p; if (x >= max) { max = x; p.n = n; } } return p.n;
  };
  // ile siły brakuje mocarstwu do pierwszego miejsca w obszarze; o które obszary najłatwiej walczyć
  const brakuje = (stan, n, o) => { const l = Z.silyObszaru(stan, o), ja = (l.find(x => x.n === n) || { ile: 0 }).ile, in1 = (l.find(x => x.n !== n) || { ile: 0 }).ile; return Math.max(Z.minObszaru(stan, o), in1 + 0.1) - ja; };
  const latwe = (stan, n) => { const l = Z.obszary(stan); return l.map(o => [o, brakuje(stan, n, o)]).sort((a, b) => a[1] - b[1]).slice(0, Math.ceil(l.length * O.polowa)); };
  WP.gdyAI.push((AI, A0) => {
    X.ocena.push((stan, n, id, S) => {
      const L = X.lider(stan); let o = S.o === 'cyber' ? 0.15 : S.kraj ? 0.25 : 0; if (L && L !== n && !Z.wSojuszu(stan, n, L) && (Z.silyObszaru(stan, S.o)[0] || {}).n === L) o += 0.6; if (S.siec && Z.przewagaRegionu(stan, S.siec).n === n) o += 0.3;
      if (Z.celKomputera(stan, n) === 'odkrywca') {   // cel: być wszędzie, a potem prowadzić tam, gdzie najłatwiej
        const x = latwe(stan, n).find(y => y[0] === S.o), P = Z.placowkiSektora(stan, id).find(y => y.n !== n), wolny = !P || P.poz <= Z.poziomPlacowki(stan, n, id);
        o += (Z.obecnyWObszarze(stan, n, S.o) ? 0 : 1.3) + (x && wolny ? (x[1] > 0 ? 1 : x[1] > -1 ? 0.4 : 0) : 0);
      }
      return o;
    });
    // cel „Odkrywca”: wpływy u gospodarza, gdy w obszarze nie ma jeszcze placówki (Grenlandia i jeden kraj z tamą albo pustynią)
    const gospodarze = new WeakMap();
    const potrzebne = (stan, n) => {
      let p = gospodarze.get(stan); if (!p || p.r !== stan.runda) gospodarze.set(stan, p = { r: stan.runda, m: {} }); if (p.m[n]) return p.m[n];
      const w = p.m[n] = new Map(), ob = Z.obszary(stan), dodaj = (k, prog) => { if (k && stan.narody[k] && stan.narody[k].zyje && Z.wplyw(stan, k, n) < prog + 4) w.set(k, 3); };
      if (ob.includes('grenlandia') && Z.grenlandia(stan)) dodaj(Z.grenlandia(stan), E.grenlandia.wplywy[Z.obecnyWObszarze(stan, n, 'grenlandia') ? 2 : 1]);
      for (const q of ['budowy', 'dzungle', 'gory']) if (ob.includes(q) && !Z.obecnyWObszarze(stan, n, q)) { const l = Z.sektory(stan, q).filter(id => Z.placowkiSektora(stan, id).length < 2).map(id => Z.gospodarzSektora(stan, id)).filter(k => stan.narody[k] && stan.narody[k].zyje).sort((a, b) => Z.wplyw(stan, b, n) + 10 * A0.gust(stan, n, b) - Z.wplyw(stan, a, n) - 10 * A0.gust(stan, n, a)); dodaj(l[0], B.wplywy[1]); }
      return w;
    };
    A0.ocenyKraju.push((stan, n, k) => (stan.eks && Z.celKomputera(stan, n) === 'odkrywca' ? potrzebne(stan, n).get(k) || 0 : 0));
    (X.ai = X.ai || []).push((stan, n, N, budzet) => {
      for (const id of mojeTamy(stan, n)) if (A0.gust(stan, n, 'ekwoda' + id) < 0.6 && los(stan) < 0.2 && !Z.bladUmowyWody(stan, n, id) && X.cena(stan, n, B.tama.umowa) <= budzet) Z.akcja(stan, n, { typ: 'ekspansja', co: 'woda', s: id });
      if (Z.obszary(stan).includes('cyber') && los(stan) < 0.02 + (N.agresja || 0) * 0.08) { const id = Z.sektory(stan, 'cyber').find(x => { const g = Z.prowadzi(stan, x); return g && g !== n && Z.relacja(stan, n, g) < -20 && !Z.bladCyberataku(stan, n, x); }); if (id && N.skarb > X.cena(stan, n, C.atak.koszt) * 5) Z.akcja(stan, n, { typ: 'ekspansja', co: 'cyberatak', s: id }); }
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
