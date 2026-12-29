// ============================================================================
//  MOCARSTWA – zarządzanie krajem okupowanym (1.01): sposób rządzenia, podatki i surowce, odbudowa, werbunek,
//  przyszłość kraju (wcielenie na stałe, satelita, wolność, sprzedaż). Opór i załogi: js/wojna.js, tajna policja: js/wladza.js
//  Okno: js/okno-okupacji.js. Objaśnienia: js/opisy.js.
//  Stan: N.okK = { kraj: { pod, sur (0–100, zwykle 50), rz, z, odb, wer (tury) } }, stan.t[x].wc = 1 (ziemia wcielona na stałe)
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, wpis } = W, O = Z.ZASADY.dowodzenie.okupacja;
  const F = Z.ZASADY.okupowane = {
    krok: 10, srodek: 50, zyskMin: 0.6, zyskZakres: 0.8,          // suwak 0% = ×0,6, 50% = ×1, 100% = ×1,4 tego, co dają budynki (surowce: kopalnie)
    oporPodatki: 3, oporSurowce: 2,                               // opór na turę przy pełnym suwaku (przy zerowym tyle samo mniej)
    odbudowa: { koszt: 8, zaZiemie: 3, opor: -20, co: 3 },
    werbunek: { koszt: 4, kroki: 0.4, zaZiemie: 0.2, max: 1.4, opor: 8, co: 3 },   // krok = 50 tys. żołnierzy
    wcielenie: { opor: 10, koszt: 15, zaZiemie: 5, relacje: 2 },
    satelita: { opor: 60 }, wolnosc: { relacje: 60, swiat: 5, gniew: -10 },
    sprzedaz: { budynki: 3, ziemia: 25, relacje: -20, czesc: 0.7, min: 0.5, gniew: 3 }
  };
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, raport = (N, t) => { if (N.gracz === 'czlowiek') N.raport.push(t); };
  const tur = t => `${t} ${t === 1 ? 'turę' : t % 10 >= 2 && t % 10 <= 4 && (t < 10 || t > 20) ? 'tury' : 'tur'}`;
  const cena = (stan, n, k) => zaokr(k * Z.mnoznikCenBroni(stan, n) * W.doplata(stan.narody[n]));
  const ustaw = (stan, n, k) => ((stan.narody[n].okK || {})[k]) || {};
  const proc = x => ogr(Math.round((+x || 0) / F.krok) * F.krok, 0, 100), suwak = v => (v === undefined ? F.srodek : v);

  // ---- Zyski i opór ----------------------------------------------------------------------------------------------------------------
  // mnożnik tego, co daje budynek o na zajętej ziemi T
  Z.zyskOkupacji = function (stan, n, T, o) {
    if (T.wc) return 1; const u = ustaw(stan, n, T.r), rz = O.rzady[T.ok ? T.ok.rz : u.rz === undefined ? 1 : u.rz] || O.rzady[1], v = suwak(o && (o.typ === 'kopalnia' || o.typ === 'szyb') ? u.sur : u.pod);
    return Math.round((F.zyskMin + F.zyskZakres * v / 100) * rz.zysk * 100) / 100;
  };
  const zSuwakow = u => Math.round(((suwak(u.pod) - F.srodek) / F.srodek * F.oporPodatki + (suwak(u.sur) - F.srodek) / F.srodek * F.oporSurowce) * 10) / 10;
  Z.oporZPodatkow = function (stan, n, ok) { const T = ok.t !== undefined ? stan.t[ok.t] : Object.values(stan.t).find(x => x.ok === ok); return T ? zSuwakow(ustaw(stan, n, T.r)) : 0; };
  // kraje, których ziemie trzyma n (bez wcielonych na stałe): [{ k, t: [ziemie], op: średni opór, zm: zmiana na turę, rz, z, pod, sur, zyje, cale }]
  Z.zajeteKraje = function (stan, n) {
    const g = {}; for (const t of Z.terytoriaNarodu(stan, n)) { const T = stan.t[t]; if (T.r !== n && !T.wc && stan.narody[T.r]) (g[T.r] = g[T.r] || []).push(t); }
    return Object.entries(g).map(([k, t]) => {
      const u = ustaw(stan, n, k), l = t.filter(x => stan.t[x].ok), op = l.reduce((a, x) => a + stan.t[x].ok.op, 0) / t.length, wz = l.length ? Object.assign({ t: l[0] }, stan.t[l[0]].ok) : null;
      return { k, t, op: Math.round(op), max: Math.max(0, ...l.map(x => stan.t[x].ok.op)), zm: wz ? Math.round(Z.zmianaOporu(stan, n, wz) * 10) / 10 : 0, rz: wz ? wz.rz : u.rz === undefined ? 1 : u.rz, z: wz ? wz.z : u.z === undefined ? 1 : u.z, pod: suwak(u.pod), sur: suwak(u.sur), zyje: stan.narody[k].zyje, cale: t.length >= (stan.t0[k] || 1) };
    }).sort((a, b) => b.op - a.op || b.t.length - a.t.length);
  };
  Z.zajetyKraj = (stan, n, k) => Z.zajeteKraje(stan, n).find(x => x.k === k) || null;
  Z.wcielonyKraj = (stan, n, k) => { const l = Object.values(stan.t).filter(T => T.r === k && T.w === n); return l.length > 0 && l.every(T => T.wc); };
  // co teraz daje kraj na turę: { pkb, sur: { surowiec: ile } }
  Z.zyskZajetego = function (stan, n, k) {
    const N = stan.narody[n], w = { pkb: 0, sur: {} }, B = Z.BUDYNKI;
    for (const o of N.obiekty) { const T = stan.t[o.t]; if (!T || T.r !== k || T.w !== n || Z.nieDziala(N, o)) continue; if (B[o.typ].pkb) w.pkb += Z.pkbObiektu(stan, n, o); if (o.typ === 'kopalnia' || o.typ === 'szyb') w.sur[o.s] = (w.sur[o.s] || 0) + (o.typ === 'szyb' ? Z.wydobycieSzybu(o.s) : Z.SUROWCE[o.s].wydobycie) * Z.mnoznikZloza(stan, n, o.s) * (Z.ZASADY.rozbudowa.zyski[o.poz || 1] || 1) * (o.op === undefined ? 1 : o.op); }
    w.pkb = Math.round(w.pkb * 10) / 10; for (const s of Object.keys(w.sur)) w.sur[s] = Math.round(w.sur[s] * 10) / 10; return w;
  };

  // ---- Rozkazy: { typ: 'zajety', cel, co: 'ustaw' | 'odbuduj' | 'werbuj' | 'wciel' | 'satelita' | 'wolnosc' | 'sprzedaj' } -----------------
  Z.kosztZajetego = function (stan, n, k, co) { const x = Z.zajetyKraj(stan, n, k), ile = x ? x.t.length : 1, Q = { odbuduj: F.odbudowa, werbuj: F.werbunek, wciel: F.wcielenie }[co]; return Q ? cena(stan, n, Q.koszt + (co === 'werbuj' ? 0 : Q.zaZiemie * ile)) : 0; };
  Z.werbunekZajetego = (stan, n, k) => { const x = Z.zajetyKraj(stan, n, k); return x ? Math.min(F.werbunek.max, F.werbunek.kroki + F.werbunek.zaZiemie * x.t.length) : 0; };
  Z.bladZajetego = function (stan, n, k, co, komu) {
    const x = Z.zajetyKraj(stan, n, k), N = stan.narody[n], u = ustaw(stan, n, k); if (!Z.mocarstwo(stan, n)) return 'Tylko dla mocarstw.'; if (!x) return 'Nie okupujesz tego kraju.';
    const czeka = (r, co2) => (r !== undefined && r + co2 > stan.runda ? `Znów za ${tur(r + co2 - stan.runda)}.` : null), zostanie = Z.terytoriaNarodu(stan, n).length > x.t.length;
    if (co === 'odbuduj') { const c = czeka(u.odb, F.odbudowa.co); if (c) return c; if (!x.op) return 'Nikt się nie buntuje.'; }
    if (co === 'werbuj') { const c = czeka(u.wer, F.werbunek.co); if (c) return c; }
    if (co === 'wciel' && x.max > F.wcielenie.opor) return `Opór musi spaść do ${F.wcielenie.opor}.`;
    if (['odbuduj', 'werbuj', 'wciel'].includes(co) && N.skarb < Z.kosztZajetego(stan, n, k, co)) return 'Za mało pieniędzy.';
    if (['satelita', 'wolnosc', 'sprzedaj'].includes(co)) { if (!zostanie) return 'To cała twoja ziemia.'; if (stan.org) return 'Nie w tym trybie.'; if (Z.wWojnie(stan, n, k)) return 'Trwa wojna z tym krajem.'; }
    if (co === 'satelita') { if (x.zyje) return 'Ten kraj ma jeszcze własny rząd.'; if (x.op > F.satelita.opor) return `Opór musi spaść do ${F.satelita.opor}.`; }
    if (co === 'sprzedaj' && komu !== undefined && !Z.kupcyZajetego(stan, n, k).some(q => q.n === komu)) return 'To państwo nie chce kupić tej ziemi.';
    return null;
  };
  Z.wartoscZajetego = function (stan, n, k) { const x = Z.zajetyKraj(stan, n, k); if (!x) return 0; let v = F.sprzedaz.ziemia * x.t.length; for (const o of stan.narody[n].obiekty) if (x.t.includes(o.t)) v += Z.BUDYNKI[o.typ].pkb ? Z.pkbTypu(stan, n, o.typ) * (Z.ZASADY.rozbudowa.zyski[o.poz || 1] || 1) * F.sprzedaz.budynki : (Z.BUDYNKI[o.typ].koszt || 0) * 0.4; return zaokr(v); };
  // kto kupi i za ile (komputer): [{ n, cena }]
  Z.kupcyZajetego = function (stan, n, k) {
    const Q = F.sprzedaz, v = Z.wartoscZajetego(stan, n, k); if (!v) return [];
    return Object.keys(stan.narody).filter(x => x !== n && x !== k && stan.narody[x].zyje && stan.narody[x].gracz !== 'czlowiek' && Z.mocarstwo(stan, x) && !Z.patron(stan, x) && !Z.wWojnie(stan, n, x) && !Z.wWojnie(stan, x, k) && Z.relacja(stan, n, x) >= Q.relacje).map(x => ({ n: x, cena: zaokr(Math.min(v, Math.max(0, stan.narody[x].skarb) * Q.czesc)) })).filter(x => x.cena >= v * Q.min).sort((a, b) => b.cena - a.cena).slice(0, 5);
  };
  // przekazanie ziemi bez wojny: budynki i miasta idą z nią, bez kontrybucji i spadku poparcia
  function przekaz(stan, n, ziemie, komu) {
    const N = stan.narody[n], K = stan.narody[komu], s = N.skarb, sk = K.skarb, st = N.d.stabilnosc, zd = K.licz.zdobyte, nr = stan.dziennikNr || 0;
    for (const t of ziemie) { N.skarb = 0; W.zmienWlasciciela(stan, t, komu); }
    N.skarb = s; K.skarb = sk; N.d.stabilnosc = st; K.licz.zdobyte = zd; if (stan.dziennik) stan.dziennik = stan.dziennik.filter(d => !(d.nr > nr));   // zwykłe wpisy o utracie ziemi tu nie pasują
    if (N.okK) { delete N.okK[komu]; }
  }
  // państwo, które przestało istnieć, wraca na mapę na wskazanych ziemiach
  function odrodz(stan, n, k, ziemie) {
    const R = stan.narody[k]; if (!R.zyje) { R.zyje = true; R.gracz = 'ai'; R.stolica = ziemie[0]; R.d.stabilnosc = 0; R.tura = stan.runda; for (const q of ['lupB', 'lupR', 'okK', 'zwyc']) delete R[q]; stan.kolejnosc.push(k); }
    przekaz(stan, n, ziemie, k); R.skarb = Math.max(R.skarb || 0, 20); delete stan.relacje[W.klucz(n, k)];
    if (stan.okL) Z.odswiezOkupacje(stan); W.przeliczFronty(stan); if (Z.mocarstwo(stan, k)) Z.dostosujZapis(stan);   // mocarstwo wraca z rządem, badaniami i resztą danych
    W.synchronizuj(stan, k); W.synchronizuj(stan, n);
  }
  AKCJE.zajety = function (stan, n, a, N) {
    const k = a.cel, x = Object.hasOwn(stan.narody, k) ? Z.zajetyKraj(stan, n, k) : null, b = x ? Z.bladZajetego(stan, n, k, a.co, a.komu) : 'Nie okupujesz tego kraju.'; if (b) return zle(b);
    const u = (N.okK = N.okK || {})[k] = ustaw(stan, n, k), K = naz(stan, k), plac = co => { const c = Z.kosztZajetego(stan, n, k, co); N.skarb = zaokr(N.skarb - c); }, zmien = ile => { for (const t of x.t) { const T = stan.t[t]; if (T.ok) T.ok.op = ogr(Math.round(T.ok.op + ile), 1, 100); else if (ile > 0) T.ok = { op: ile, rz: x.rz, z: x.z, od: stan.runda }; } odswiez(stan, n); };
    if (a.co === 'ustaw') {
      if (a.rz !== undefined) { if (!O.rzady[+a.rz]) return zle('Wybierz sposób rządzenia.'); u.rz = +a.rz; for (const t of x.t) if (stan.t[t].ok) stan.t[t].ok.rz = u.rz; }
      if (a.z !== undefined) { if (!O.zaloga[+a.z]) return zle('Wybierz załogę.'); u.z = +a.z; for (const t of x.t) if (stan.t[t].ok) stan.t[t].ok.z = u.z; }
      if (a.pod !== undefined) u.pod = proc(a.pod); if (a.sur !== undefined) u.sur = proc(a.sur);
      odswiez(stan, n); const y = Z.zajetyKraj(stan, n, k); return { ok: true, tekst: `${K}: rozkazy zmienione.${y.op ? ` Opór ${y.zm > 0 ? '+' : y.zm < 0 ? '−' : ''}${W.lb(Math.abs(y.zm))} na turę.` : ''}` };
    }
    if (a.co === 'odbuduj') { plac('odbuduj'); u.odb = stan.runda; zmien(F.odbudowa.opor); return { ok: true, tekst: `${K}: odbudowa ruszyła, opór −${-F.odbudowa.opor}.` }; }
    if (a.co === 'werbuj') { const q = Z.werbunekZajetego(stan, n, k); plac('werbuj'); u.wer = stan.runda; W.dodajUlamek(N, 'wojsko', q); zmien(F.werbunek.opor); return { ok: true, tekst: `${K}: +${W.lb(q * Z.DZIALY.wojsko.jedn.krok)} tys. żołnierzy, opór +${F.werbunek.opor}.` }; }
    if (a.co === 'wciel') {
      plac('wciel'); for (const t of x.t) { stan.t[t].wc = 1; delete stan.t[t].ok; } delete N.okK[k]; odswiez(stan, n); if (Z.protestSwiata) Z.protestSwiata(stan, n, k, F.wcielenie.relacje);
      wpis(stan, `🏴 ${K}: ziemie wcielone na stałe do państwa ${N.nazwa}.`, 'wazne', [n]); return { ok: true, tekst: `${K} należy do ciebie na stałe. Koniec oporu, budynki pracują w całości.` };
    }
    if (a.co === 'satelita') {
      const op = x.op; odrodz(stan, n, k, x.t); W.ustanowSatelite(stan, k, n, true); const s = stan.satelity.find(q => q.s === k && q.p === n); if (s) { s.u = s.u || { pod: null, sur: {}, op: 0 }; s.u.op = Math.round(op / 2); }
      wpis(stan, `⛓ ${K} odzyskuje rząd i zostaje państwem satelickim (patron: ${N.nazwa}).`, 'wazne', [n, k]); return { ok: true, tekst: `${K} jest teraz twoim państwem satelickim.` };
    }
    if (a.co === 'wolnosc') {
      const Q = F.wolnosc, cale = !x.zyje; odrodz(stan, n, k, x.t); Z.zmienRelacje(stan, n, k, Q.relacje); if (Z.dodajGniew) Z.dodajGniew(stan, n, Q.gniew);
      for (const m of Object.keys(stan.narody)) if (m !== n && m !== k && stan.narody[m].zyje && Z.mocarstwo(stan, m)) Z.zmienRelacje(stan, n, m, Q.swiat);
      wpis(stan, `🕊️ ${N.nazwa} oddaje ${cale ? 'wolność' : 'zajęte ziemie'}: ${K}.`, 'wazne', [n, k]); return { ok: true, tekst: `${K}: relacje +${Q.relacje}, z mocarstwami +${Q.swiat}.` };
    }
    if (a.co === 'sprzedaj') {
      const q = Z.kupcyZajetego(stan, n, k).find(y => y.n === a.komu); if (!q) return zle('To państwo nie chce kupić tej ziemi.'); const P = stan.narody[q.n];
      przekaz(stan, n, x.t, q.n); delete N.okK[k]; P.skarb = zaokr(P.skarb - q.cena); N.skarb = zaokr(N.skarb + q.cena); if (Z.dodajGniew) Z.dodajGniew(stan, q.n, F.sprzedaz.gniew);
      odswiez(stan, n); W.przeliczFronty(stan); W.synchronizuj(stan, q.n);
      wpis(stan, `💱 ${N.nazwa} sprzedaje zajęte ziemie (${K}) państwu ${P.nazwa} za ${Z.kasa(q.cena)}.`, 'wazne', [n, q.n]); return { ok: true, tekst: `${K} sprzedany: +${Z.kasa(q.cena)}.` };
    }
    return zle('Nieznany rozkaz.');
  };
  const odswiez = (stan, n) => { Z.odswiezOkupacje(stan); Z.pracaOkupacji(stan, n); W.synchronizuj(stan, n); };

  // ---- Początek tury: spokojna ziemia znów się buntuje, gdy wyzysk jest większy niż siła załogi ------------------------------------------------
  Z.haki.tura.push((stan, n, N) => {
    if (!N.okK) return; let zmiana = 0;
    for (const k of Object.keys(N.okK)) {
      const x = Z.zajetyKraj(stan, n, k); if (!x) { delete N.okK[k]; continue; } let ile = 0;
      for (const t of x.t) if (!stan.t[t].ok) { const ok = { op: 1, rz: x.rz, z: x.z, od: stan.runda }; stan.t[t].ok = ok; const v = Math.round(Z.zmianaOporu(stan, n, Object.assign({ t }, ok))); if (v > 0) { ok.op = v; ile++; zmiana = 1; } else delete stan.t[t].ok; }
      if (ile) raport(N, `✊ ${naz(stan, k)}: ludność znów stawia opór.`);
    }
    if (!Object.keys(N.okK).length) delete N.okK; if (zmiana) odswiez(stan, n);
  });
  Z.haki.upadek.push((stan, n) => { delete stan.narody[n].okK; });
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    if (!Z.mocarstwo(stan, n)) return;
    for (const x of Z.zajeteKraje(stan, n)) { if (!Z.bladZajetego(stan, n, x.k, 'wciel')) { dodaj({ id: 'wcielK' + x.k, w: 54, t: `${naz(stan, x.k)}: spokój. Możesz wcielić ten kraj na stałe.`, okno: 'okupacja:' + x.k }); break; } }
  });

  // ---- Komputer ------------------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push(AI => {
    const wladza = AI.wladza;
    AI.wladza = function (stan, n, N) {
      if (wladza) wladza(stan, n, N); if (!Z.mocarstwo(stan, n)) return;
      const l = Z.zajeteKraje(stan, n); if (!l.length) return; const zrob = (co, a) => Z.akcja(stan, n, Object.assign({ typ: 'zajety', co }, a)).ok, stac = co => k => !Z.bladZajetego(stan, n, k, co) && N.skarb > Z.kosztZajetego(stan, n, k, co) * 3, wojna = Z.wrogowie(stan, n).length > 0;
      for (const x of l) {
        const v = x.op > 60 ? 20 : x.op > 35 ? 50 : 70; if (x.pod !== v || x.sur !== v) zrob('ustaw', { cel: x.k, pod: v, sur: v });
        if (x.op >= 50 && stac('odbuduj')(x.k)) zrob('odbuduj', { cel: x.k }); else if (wojna && x.op < 30 && stac('werbuj')(x.k)) zrob('werbuj', { cel: x.k }); else if (stac('wciel')(x.k)) zrob('wciel', { cel: x.k });
      }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
