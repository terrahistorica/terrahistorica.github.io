// ============================================================================
//  MOCARSTWA – ekspansja na Antarktydzie (1962 i 2026): stacje badawcze, traktat antarktyczny, a po jego upadku wyścig o surowce
//  Sektory: js/ekspansja-dane.js (kor = badania, korSur = surowce spod lodu), wspólne zasady: js/ekspansja.js, łamanie traktatów po cichu: js/ekspansja-oceany.js.
//  Kształt lądu: scenariusze/antarktyda.js. Okno: js/okno-ekspansji-obszary.js. Objaśnienia: js/opisy.js.
//  Bazy: najwyżej E.miejsc w jednym miejscu i A.bazy na państwo; każda daje pełne, ustalone korzyści co turę (nie ma prowadzącego).
//  Wyprawa: { typ: 'ekspansja', co: 'wyprawaAnt', s } – zawsze można ją wysłać (nie zajmuje bazy ani działania, nie ginie); przez A.wyprawa.tury daje tyle, co baza poziomu 1 bez budynków.
//        N.eks.antW = { miejsce: ostatnia tura wyprawy }
//  Stan: stan.eks.ant = { sila: siła traktatu 0–100, upadl: tura upadku }, N.eks.antR = tura ostatniego działania w sprawie traktatu
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, X = Z.EKS, E = Z.ZASADY.ekspansja, { zaokr, ogr, wpis, los } = W;
  const zle = blad => ({ ok: false, blad }), raport = (N, t) => { if (N.gracz === 'czlowiek') N.raport.push(t); };
  const A = E.antarktyda = {
    start: 70, przerwa: 3, wzmocnij: { koszt: 8, ile: 5, relacje: 1 }, podwaz: { koszt: 10, ile: 6, relacje: 2 },
    topnienie: 0.3, zlamanie: 10, nauka: { od: 4, ile: 0.3 }, cicho: 0.5, napiecie: 6,
    bazy: 2, wyprawa: { koszt: 5, tury: 2 }
  };
  const jest = Z.jestAntarktyda = stan => !!stan.eks && Z.obszary(stan).includes('antarktyda');
  const ant = stan => stan.eks.ant || (stan.eks.ant = { sila: A.start });
  Z.silaTraktatu = stan => (jest(stan) ? (stan.eks.ant ? stan.eks.ant.sila : A.start) : 0);
  Z.trwaTraktat = stan => Z.silaTraktatu(stan) > 0;
  const lad = S => S.o === 'antarktyda';
  // kto ma tu stacje (najsilniejsi pierwsi)
  Z.stacjeAntarktydy = stan => { const w = {}; for (const id of Z.sektory(stan, 'antarktyda')) for (const x of Z.placowkiSektora(stan, id)) w[x.n] = (w[x.n] || 0) + 1; return Object.entries(w).map(([n, ile]) => ({ n, ile })).sort((a, b) => b.ile - a.ile || (a.n < b.n ? -1 : 1)); };

  // traktat jest łagodny: badać wolno, zakaz dotyczy tylko surowców
  Z.TRAKTATY.antarktyda = { nazwa: 'Traktat antarktyczny', lagodny: true, obejmuje: lad, trwa: Z.trwaTraktat, wykryto: stan => zmienSile(stan, -A.zlamanie) };
  X.spokoj.push((stan, id, S) => lad(S) && Z.trwaTraktat(stan));   // dopóki trwa, nie ma tu sporów ani desantów
  // surowce spod lodu: po upadku traktatu całość, po cichu połowa
  Z.wydobycieAntarktydy = (stan, n) => (!jest(stan) ? 0 : !Z.trwaTraktat(stan) ? 1 : Z.lamieCicho(stan, n, 'antarktyda') ? A.cicho : 0);
  X.korzysci.push((stan, n, dodaj) => {
    const m = Z.wydobycieAntarktydy(stan, n); if (!m) return;
    for (const id of Z.sektory(stan, 'antarktyda')) if (Z.poziomPlacowki(stan, n, id)) { const k = Z.mocSektora(stan, n, id) * m; if (k) dodaj({ sur: Z.SEKTORY[id].korSur }, k); }
  });

  // ---- Limit baz i wyprawy ----
  Z.bazyAntarktydy = (stan, n) => (jest(stan) ? Z.sektory(stan, 'antarktyda').filter(id => Z.poziomPlacowki(stan, n, id)) : []);
  X.dostep.push((stan, n, id, S, co) => (lad(S) && co === 'placowka' && !Z.poziomPlacowki(stan, n, id) && Z.bazyAntarktydy(stan, n).length + Z.trwaEkspansja(stan, n).filter(w => lad(Z.SEKTORY[w.s])).length >= A.bazy ? `Najwyżej ${A.bazy} bazy na Antarktydzie.` : null));
  // do której tury trwa wyprawa (0 = nie ma jej)
  Z.wyprawaAnt = (stan, n, id) => { const t = (((stan.narody[n] || {}).eks || {}).antW || {})[id] || 0; return t >= stan.runda ? t : 0; };
  Z.cenaWyprawyAnt = (stan, n, id) => X.cena(stan, n, A.wyprawa.koszt * (Z.SEKTORY[id].koszt || 1));
  Z.bladWyprawyAnt = function (stan, n, id) {
    const N = stan.narody[n]; if (!jest(stan) || !Z.jestSektor(stan, id) || !lad(Z.SEKTORY[id])) return 'Nie ma takiego miejsca.'; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.';
    const t = Z.wyprawaAnt(stan, n, id); if (t > stan.runda) return `Wyprawa trwa jeszcze ${X.tur(t - stan.runda)}.`;
    return N.skarb < Z.cenaWyprawyAnt(stan, n, id) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.cenaWyprawyAnt(stan, n, id))}).` : null;
  };
  function wyrusza(stan, n, id) {
    const N = stan.narody[n], M0 = X.moje(N); (M0.antW = M0.antW || {})[id] = stan.runda + A.wyprawa.tury; stan.eks.v++;
    if (!stan.eks.odkr[id]) { stan.eks.odkr[id] = n; N.licz.odkrycia = (N.licz.odkrycia || 0) + 1; wpis(stan, `🧭 Pierwsza wyprawa u celu: ${Z.SEKTORY[id].nazwa} (${N.nazwa}).`, 'wazne', [n]); }
    X.odswiez(stan, [n]);
  }
  X.akcje.wyprawaAnt = function (stan, n, a, N) {
    const b = Z.bladWyprawyAnt(stan, n, a.s); if (b) return zle(b);
    N.skarb = zaokr(N.skarb - Z.cenaWyprawyAnt(stan, n, a.s)); wyrusza(stan, n, a.s);
    return { ok: true, tekst: `${Z.SEKTORY[a.s].nazwa}: wyprawa pracuje przez ${X.tur(A.wyprawa.tury)}.` };
  };
  X.korzysci.push((stan, n, dodaj) => { const w = ((stan.narody[n] || {}).eks || {}).antW; if (w && jest(stan)) for (const id of Object.keys(w)) if (Z.jestSektor(stan, id) && Z.wyprawaAnt(stan, n, id)) { dodaj(Z.SEKTORY[id].kor, E.moc[1]); const m = Z.wydobycieAntarktydy(stan, n); if (m) dodaj({ sur: Z.SEKTORY[id].korSur }, E.moc[1] * m); } });
  Z.haki.tura.push((stan, n, N) => {   // koniec wypraw
    const w = N.eks && N.eks.antW; if (!w) return; let zm = 0;
    for (const id of Object.keys(w)) if (w[id] < stan.runda) { delete w[id]; zm = 1; if (Z.SEKTORY[id]) raport(N, `🧭 ${Z.SEKTORY[id].nazwa}: wyprawa wróciła.`); }
    if (zm) { if (!Object.keys(w).length) delete N.eks.antW; stan.eks.v++; X.odswiez(stan, [n]); }
  });
  // stare zapisy: dawna wyprawa w drodze zamienia się w nową
  { const dostosuj = Z.dostosujZapis; Z.dostosujZapis = stan => { const s = dostosuj(stan); if (s && s.eks && s.narody && jest(s)) for (const w of s.eks.wyp.slice()) if (w.co === 'wyprawa' && Z.SEKTORY[w.s] && lad(Z.SEKTORY[w.s])) { s.eks.wyp = s.eks.wyp.filter(x => x !== w); if (s.narody[w.n] && s.narody[w.n].zyje) wyrusza(s, w.n, w.s); } return s; }; }

  function zmienSile(stan, ile) {
    const a = ant(stan); if (a.sila <= 0) return; a.sila = Math.round(ogr(a.sila + ile, 0, 100) * 10) / 10; if (a.sila > 0) return;
    a.upadl = stan.runda; stan.eks.v++; X.odswiez(stan, Z.stacjeAntarktydy(stan).map(x => x.n)); if (WP.napnij) WP.napnij(stan, A.napiecie);
    for (const n of X.mocarstwa(stan)) { const e = stan.narody[n].eks; if (e && e.cicho) e.cicho = e.cicho.filter(x => x !== 'antarktyda'); }
    wpis(stan, '🐧 ⚠ Upada traktat antarktyczny. Zaczyna się wyścig o surowce spod lodu.', 'wazne', Z.scen(stan).grywalne.slice());
  }
  Z.cenaTraktatu = (stan, n, r) => X.cena(stan, n, (A[r] || { koszt: 0 }).koszt);
  Z.bladTraktatu = function (stan, n, r) {
    const N = stan.narody[n]; if (!jest(stan)) return 'W tych czasach jeszcze niedostępne.'; if (r !== 'wzmocnij' && r !== 'podwaz') return 'Nieznane polecenie.'; if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.';
    if (stan.runda < E.od) return `Od tury ${E.od}.`; if (!Z.trwaTraktat(stan)) return 'Traktat już nie obowiązuje.'; if (r === 'wzmocnij' && Z.silaTraktatu(stan) >= 100) return 'Traktat ma pełną siłę.';
    const cz = (N.eks || {}).antR === undefined ? 0 : N.eks.antR + A.przerwa - stan.runda; if (cz > 0) return `Znów za ${X.tur(cz)}.`;
    return N.skarb < Z.cenaTraktatu(stan, n, r) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.cenaTraktatu(stan, n, r))}).` : null;
  };
  X.akcje.traktat = function (stan, n, a, N) {
    const b = Z.bladTraktatu(stan, n, a.r); if (b) return zle(b); const Q = A[a.r], plus = a.r === 'wzmocnij';
    N.skarb = zaokr(N.skarb - Z.cenaTraktatu(stan, n, a.r)); X.moje(N).antR = stan.runda;
    for (const x of Z.stacjeAntarktydy(stan)) if (x.n !== n) Z.zmienRelacje(stan, n, x.n, plus ? Q.relacje : -Q.relacje);   // państwa ze stacjami patrzą, kto broni traktatu
    zmienSile(stan, plus ? Q.ile : -Q.ile); return { ok: true, tekst: Z.trwaTraktat(stan) ? `Siła traktatu: ${Z.liczba(Z.silaTraktatu(stan), 0)}%.` : 'Traktat antarktyczny upadł.' };
  };
  WP.TEMATY.antarktyda = { nazwa: 'Zniesienie traktatu antarktycznego', opis: 'traktat upada, można wydobywać surowce spod lodu', gdy: stan => jest(stan) && Z.trwaTraktat(stan) };
  // zdanie komputera o traktacie: 0 = twardo broni, 1 = chce surowców; stałe w całej grze
  const zdanie = (stan, n) => WP.skrot(stan, n, 'antarktyda') / 4294967296 + (stan.narody[n].agresja || 0) * 0.4;
  WP.zdania = Object.assign(WP.zdania || {}, { antarktyda: (stan, n) => (zdanie(stan, n) > 0.75 ? 'za' : 'przeciw') });
  X.runda.push(stan => {
    if (!jest(stan) || !Z.trwaTraktat(stan)) return;
    if (Z.uchwala(stan, 'antarktyda')) { zmienSile(stan, -100); return; }
    const z = (Z.stacjeAntarktydy(stan).length >= A.nauka.od ? A.nauka.ile : 0) - A.topnienie * (Z.topnienie(stan) || 0); if (z) zmienSile(stan, z);
  });

  WP.gdyAI.push(() => {
    X.ocena.push((stan, n, id, S) => (lad(S) ? (Z.trwaTraktat(stan) ? 0 : 0.35) : 0));
    (X.ai = X.ai || []).push((stan, n, N, budzet) => {
      // wyprawa badawcza: gdy zostają pieniądze na ekspansję, tam, gdzie państwo nie ma bazy
      if (jest(stan) && stan.runda >= E.od && los(stan) < 0.3) { const id = Z.sektory(stan, 'antarktyda').filter(x => !Z.bladWyprawyAnt(stan, n, x) && Z.cenaWyprawyAnt(stan, n, x) <= budzet * 0.4).sort((a, b) => Z.poziomPlacowki(stan, n, a) - Z.poziomPlacowki(stan, n, b))[0]; if (id) Z.akcja(stan, n, { typ: 'ekspansja', co: 'wyprawaAnt', s: id }); }
      if (!jest(stan) || !Z.trwaTraktat(stan) || los(stan) >= 0.05) return; const z = zdanie(stan, n), r = z > 0.75 ? 'podwaz' : z < 0.35 ? 'wzmocnij' : null;
      if (r && !Z.bladTraktatu(stan, n, r) && Z.cenaTraktatu(stan, n, r) <= budzet) Z.akcja(stan, n, { typ: 'ekspansja', co: 'traktat', r });
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
