// ============================================================================
//  MOCARSTWA – ekspansja: dżungle i lasy, wysokie góry, korytarze lądowe, kanały i cieśniny, materiały potrzebne do placówek i wielkich projektów
//  Sektory: js/ekspansja-dane.js (las, gora, trasa, przejscie), wspólne zasady: js/ekspansja.js, okno: js/okno-ekspansji-swiat.js. Objaśnienia: js/opisy.js.
//  Stan: stan.eks.s[las].och = 1 (ochrona), .ochR = tura zmiany; stan.eks.s[przejście].zam = { n, cel, do }, .zamR = tura ostatniego zamknięcia
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, X = Z.EKS, E = Z.ZASADY.ekspansja, { zaokr, wpis, los, doplata } = W;
  const F = E.swiat = {
    las: { surowce: 0.4, przerwa: 5, wplywy: 0.16, mod: { nauka: 0.02, poparcie: 0.1, emisja: -0.03 } },
    gory: { wplywy: 0.14 },
    korytarz: { wplywy: 0.12, promien: 9 },
    kanal: { poziom: 2, tury: 4, przerwa: 6, relacje: 15, mod: { kontrakty: -0.08, podatki: -0.02, zaop: -0.05 } },
    // czego nie ma w magazynie, to budowniczy dokupuje drożej (razy cena z listy surowców)
    brak: 2.2,
    raty: { cement: 3, stal: 3, spec: 1 }
  };
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa;
  const sek = (stan, id) => ((stan.eks || {}).s || {})[id] || null;

  // ---- Materiały: ile czego na wyprawę i kolejny poziom placówki -----------------------------------------------------------------------
  const NA_POZIOM = { wyspy: { cement: 1.5 }, arktyka: { stal: 1.5, paliwo: 0.5 }, grenlandia: { stal: 1.5, paliwo: 0.5 }, oceany: { stal: 1.5 }, kosmos: { aluminium: 2, elektronika: 1.5 }, antarktyda: { aluminium: 1, paliwo: 1 }, budowy: { cement: 1.5 }, cyber: { elektronika: 1.5 },
    dzungle: { stal: 0.5, paliwo: 0.5 }, gory: { cement: 1, stal: 0.5 }, korytarze: { stal: 2.5 }, kanaly: { cement: 2, stal: 0.5 } };
  Z.surowcePlacowki = function (stan, n, id, co) {
    const S = Z.SEKTORY[id], poz = Z.poziomPlacowki(stan, n, id) + 1;
    if (co === 'wyprawa') return S.o === 'kosmos' ? { aluminium: 1, paliwo: 1 } : { paliwo: 1 };
    const b = S.bezludna || S.lowisko ? { stal: 0.5 } : S.tama ? { cement: 3, stal: 0.5 } : S.znak === 'slonce' ? { aluminium: 1.5, elektronika: 0.5 } : S.kabel ? { elektronika: 1, stal: 0.5 } : NA_POZIOM[S.o] || {};
    return Object.fromEntries(Object.entries(b).map(([s, q]) => [s, Math.round(q * poz * 2) / 2]));
  };
  const licz = (N, sur) => { const brak = {}; let c = 0; for (const [s, q] of Object.entries(sur)) if ((N.sur[s] || 0) < q) { brak[s] = Math.round((q - (N.sur[s] || 0)) * 100) / 100; c += brak[s] * Z.SUROWCE[s].cena * F.brak; } return { sur, brak, doplata: zaokr(c * doplata(N)) }; };
  const zabierz = (N, sur) => { for (const [s, q] of Object.entries(sur)) N.sur[s] = Math.max(0, Math.round(((N.sur[s] || 0) - q) * 100) / 100); };
  // { sur, brak, doplata: pieniądze za brakujące materiały (wliczone w cenę) }
  Z.materialyPlacowki = (stan, n, id, co) => licz(stan.narody[n], Z.surowcePlacowki(stan, n, id, co));
  Z.zuzyjMaterialy = (stan, n, id, co) => zabierz(stan.narody[n], Z.surowcePlacowki(stan, n, id, co));
  const SPEC = { wyspy: 'kauczuk', arktyka: 'nikiel', grenlandia: 'neodym', oceany: 'mangan', kosmos: 'hel3', antarktyda: 'iryd', budowy: 'lit', cyber: 'dane', dzungle: 'rosliny', gory: 'beryl', korytarze: 'nikiel', kanaly: 'mangan' };
  Z.surowceRaty = (stan, id) => { if (!Z.WIELKIE[id]) return {}; const w = { cement: F.raty.cement, stal: F.raty.stal }, s = SPEC[id]; if (s && (!Z.jestSurowiec || Z.jestSurowiec(stan, s))) w[s] = F.raty.spec; return w; };
  Z.materialyRaty = (stan, n, id) => licz(stan.narody[n], Z.surowceRaty(stan, id));
  Z.zuzyjRate = (stan, n, id) => zabierz(stan.narody[n], Z.surowceRaty(stan, id));

  // ---- Dżungle i lasy: eksploatacja albo ochrona -------------------------------------------------------------------------------------------
  Z.lasChroniony = (stan, id) => { const s = sek(stan, id), w = s && Z.prowadzi(stan, id); return !!w && s.och === w; };
  X.moc.push((stan, n, id, S) => (S.las && Z.lasChroniony(stan, id) ? F.las.surowce : 1));
  X.korzysci.push((stan, n, dodaj) => { for (const id of Z.sektory(stan, 'dzungle')) if (Z.prowadzi(stan, id) === n && Z.lasChroniony(stan, id) && !Z.impas(stan, id)) dodaj({ mod: F.las.mod }, E.moc[Z.poziomPlacowki(stan, n, id)]); });
  Z.bladLasu = function (stan, n, id) { const S = Z.SEKTORY[id], s = sek(stan, id); if (!S || !S.las || !Z.jestSektor(stan, id) || Z.prowadzi(stan, id) !== n) return 'Musisz prowadzić w tym lesie.'; const cz = s.ochR === undefined ? 0 : s.ochR + F.las.przerwa - stan.runda; return cz > 0 ? `Zmiana znów za ${X.tur(cz)}.` : null; };
  X.akcje.las = function (stan, n, a) {
    const b = Z.bladLasu(stan, n, a.s); if (b) return zle(b); const s = sek(stan, a.s), och = !Z.lasChroniony(stan, a.s); if (och) s.och = n; else delete s.och; s.ochR = stan.runda; stan.eks.v++; X.odswiez(stan, [n]);
    if (och) wpis(stan, `🌴 ${naz(stan, n)} bierze pod ochronę: ${Z.SEKTORY[a.s].nazwa}.`, 'dyplomacja', [n]); return { ok: true, tekst: `${Z.SEKTORY[a.s].nazwa}: ${och ? 'las pod ochroną, wpływy w regionie rosną' : 'pełna eksploatacja'}.` };
  };

  // ---- Góry, lasy pod ochroną i korytarze dają wpływy w okolicy ----------------------------------------------------------------------------
  const pam = {};   // scenariusz → { okolica: { kraj: [sektory] } }
  function okolica(stan) {
    if (pam[stan.scenariusz]) return pam[stan.scenariusz]; const sc = Z.scen(stan), w = {}, dod = (k, id) => { (w[k] = w[k] || []).push(id); }, st = k => (sc.terytoria[sc.narody[k].stolica] || {}).s;
    for (const id of Z.sektory(stan)) { const S = Z.SEKTORY[id];
      if (S.trasa) { for (const k of Object.keys(sc.narody)) if (st(k) && S.trasa.some(p => Z.odlegloscSt(st(k), p) <= F.korytarz.promien)) dod(k, id); }
      else if (S.las || S.gora) { const g = Z.gospodarzSektora(stan, id), r = g && Z.region(stan, g); for (const k of Object.keys(sc.narody)) if (st(k) && (k === g || (S.gora ? Z.odlegloscSt(st(k), S.p) <= 14 : Z.region(stan, k) === r))) dod(k, id); } }
    return (pam[stan.scenariusz] = w);
  }
  Z.krajeKorytarza = (stan, id) => Object.keys(okolica(stan)).filter(k => okolica(stan)[k].includes(id));
  const wplywSwiata = (stan, k, n, co) => {
    if (!stan.eks) return 0; let v = 0; const l = okolica(stan)[k]; if (!l) return 0;
    for (const id of l) { if (!stan.eks.s[id]) continue; const S = Z.SEKTORY[id]; if (S[co] === undefined || Z.prowadzi(stan, id) !== n || Z.impas(stan, id)) continue; const m = E.moc[Z.poziomPlacowki(stan, n, id)]; v += co === 'trasa' ? F.korytarz.wplywy * m : co === 'gora' ? F.gory.wplywy * m : Z.lasChroniony(stan, id) ? F.las.wplywy * m : 0; }
    return Math.round(v * 100) / 100;
  };
  WP.stale.push((stan, k, n) => { const v = wplywSwiata(stan, k, n, 'trasa'); return v ? ['Korytarz lądowy', v] : null; });
  WP.stale.push((stan, k, n) => { const v = wplywSwiata(stan, k, n, 'gora'); return v ? ['Źródła rzek w górach', v] : null; });
  WP.stale.push((stan, k, n) => { const v = wplywSwiata(stan, k, n, 'las'); return v ? ['Chroniony las', v] : null; });
  Z.mojeKorytarze = (stan, n) => (stan.eks ? Z.sektory(stan, 'korytarze').filter(id => Z.prowadzi(stan, id) === n && !Z.impas(stan, id)).length : 0);

  // ---- Kanały i cieśniny: zamknięcie przejścia -----------------------------------------------------------------------------------------------
  Z.zamknietePrzejscie = (stan, id) => { const s = sek(stan, id), z = s && s.zam; return z && z.do >= stan.runda && Z.prowadzi(stan, id) === z.n && stan.narody[z.cel].zyje ? z : null; };
  Z.zamknietePrzed = (stan, n) => (stan.eks ? Z.sektory(stan, 'kanaly').map(id => [id, Z.zamknietePrzejscie(stan, id)]).filter(x => x[1] && x[1].cel === n).map(x => x[0]) : []);
  Z.bladZamkniecia = function (stan, n, id, cel) {
    const S = Z.SEKTORY[id], Q = F.kanal, s = sek(stan, id); if (!S || !S.przejscie || !Z.jestSektor(stan, id) || Z.prowadzi(stan, id) !== n) return 'Musisz prowadzić w tym przejściu.'; if (Z.poziomPlacowki(stan, n, id) < Q.poziom) return `Potrzebna placówka poziomu ${Q.poziom}.`; if (Z.impas(stan, id)) return 'Trwa impas.';
    if (Z.zamknietePrzejscie(stan, id)) return 'Przejście jest już zamknięte.'; const cz = s.zamR === undefined ? 0 : s.zamR + Q.przerwa - stan.runda; if (cz > 0) return `Znów za ${X.tur(cz)}.`;
    if (!cel || cel === n || !stan.narody[cel] || !stan.narody[cel].zyje || !Z.mocarstwo(stan, cel)) return 'Wybierz mocarstwo.'; if (Z.wSojuszu(stan, n, cel) || Z.zalezne(stan, n, cel)) return 'Łączy was sojusz albo zależność.'; return Z.pakt(stan, n, cel) ? 'Łączy was pakt.' : null;
  };
  X.akcje.zamknij = function (stan, n, a) {
    const b = Z.bladZamkniecia(stan, n, a.s, a.cel); if (b) return zle(b); const Q = F.kanal, s = sek(stan, a.s); s.zam = { n, cel: a.cel, do: stan.runda + Q.tury - 1 }; s.zamR = stan.runda; stan.eks.v++; Z.zmienRelacje(stan, n, a.cel, -Q.relacje); if (WP.napnij) WP.napnij(stan, 2); X.odswiez(stan, [a.cel]);
    if (stan.narody[a.cel].gracz === 'czlowiek') stan.narody[a.cel].casus[n] = Math.max(stan.narody[a.cel].casus[n] || 0, stan.runda + 4);
    wpis(stan, `⚓ ⚠ ${naz(stan, n)} zamyka przejście przed statkami państwa ${naz(stan, a.cel)}: ${Z.SEKTORY[a.s].nazwa}.`, 'wazne', [n, a.cel]); return { ok: true, tekst: `${Z.SEKTORY[a.s].nazwa}: zamknięte dla państwa ${naz(stan, a.cel)} na ${X.tur(Q.tury)}.` };
  };
  Z.haki.kraj.push((stan, n, dodaj) => { for (const id of Z.zamknietePrzed(stan, n)) dodaj(`zamknięte przejście (${Z.SEKTORY[id].nazwa})`, {}, F.kanal.mod); });
  X.runda.push(stan => { for (const id of Z.sektory(stan, 'kanaly')) { const s = sek(stan, id); if (s && s.zam && !Z.zamknietePrzejscie(stan, id)) { const c = s.zam.cel; delete s.zam; stan.eks.v++; if (stan.narody[c].zyje) X.odswiez(stan, [c]); } } });

  // ---- Komputer ----
  WP.gdyAI.push((AI, A0) => {
    X.ocena.push((stan, n, id, S) => {
      if (!S.las && !S.gora && !S.trasa && !S.przejscie) return 0; const p = Z.prowadzi(stan, id); let o = p && p !== n ? -0.1 : 0.15;
      if (S.trasa) o += 0.12 * Math.min(3, okolica(stan) && Z.krajeKorytarza(stan, id).filter(k => Z.malyKraj(stan, k) && Z.wplyw(stan, k, n) > 5).length);
      for (const s of Object.keys((S.kor || {}).sur || {})) if (Z.SUROWCE[s].spec && stan.narody[n].sur[s] < 3) o += 0.15; return o;
    });
    // czego brakuje w magazynie, tam komputer chętniej stawia placówkę (wszystkie obszary)
    X.ocena.push((stan, n, id, S) => { const B = stan.narody[n].bad, r = B && B.chce && Z.technologia(stan, B.chce) ? Z.receptaTech(stan, B.chce) : null; return r && Object.keys((S.kor || {}).sur || {}).some(s => Z.SUROWCE[s].spec && r[s] && stan.narody[n].sur[s] < r[s]) ? 0.5 : 0; });
    (X.ai = X.ai || []).push((stan, n) => {
      for (const id of Z.sektory(stan, 'dzungle')) if (Z.prowadzi(stan, id) === n && !Z.bladLasu(stan, n, id) && !Z.lasChroniony(stan, id) && A0.gust(stan, n, 'las' + id) > 0.55 && stan.narody[n].sur.rosliny >= 4) Z.akcja(stan, n, { typ: 'ekspansja', co: 'las', s: id });
      if (los(stan) < 0.25) for (const id of Z.sektory(stan, 'kanaly')) { if (Z.prowadzi(stan, id) !== n) continue; const c = X.mocarstwa(stan).filter(x => x !== n && (Z.wWojnie(stan, n, x) || Z.relacja(stan, n, x) < -55) && !Z.bladZamkniecia(stan, n, id, x)).sort((a, b) => Z.wWojnie(stan, n, b) - Z.wWojnie(stan, n, a) || Z.relacja(stan, n, a) - Z.relacja(stan, n, b))[0]; if (c) { Z.akcja(stan, n, { typ: 'ekspansja', co: 'zamknij', s: id, cel: c }); break; } }
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
