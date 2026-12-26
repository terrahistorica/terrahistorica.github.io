// ============================================================================
//  MOCARSTWA – kontrola gospodarki w mniejszych krajach
//  Od 25% wpływów mocarstwo ma udziały w gospodarce kraju, od 50% kontroluje handel, od 75% całą gospodarkę: bierze część podatków,
//  wywozi surowce i może wyprowadzić pieniądze ze skarbca. Do pewnego poziomu nic to nie kosztuje, powyżej kraj się burzy (wpływy spadają).
//  Stan: K.kg = { mocarstwo: { pod: % podatków (brak = tyle, ile nie budzi sprzeciwu), sur: { surowiec: % } } }; K.wyp = { mocarstwo: runda };
//        N.wyw = ułamki wywożonych surowców czekające na pełną jednostkę { 'kraj|surowiec': ile }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, R = Z.ZASADY.wplywy, D = WP.dane, { zaokr, ogr, los } = W;
  const F = R.kontrola = {
    krok: 5,
    // od = wpływy; pod / sur = najwięcej, ile % podatków i surowców można brać; wolno = tyle % podatków bez sprzeciwu kraju
    poziomy: [{ od: 25, nazwa: 'Udziały', pod: 10, sur: 0, wolno: 5 }, { od: 50, nazwa: 'Kontrola handlu', pod: 20, sur: 50, wolno: 8 }, { od: 75, nazwa: 'Kontrola gospodarki', pod: 35, sur: 100, wolno: 12 }],
    wolnoSur: 25,                                  // tyle % surowców bez sprzeciwu
    strata: { podatki: 0.12, surowce: 0.02 },      // wpływy na turę mniej za każdy % ponad to, co wolno
    przewoz: 0.12,                                 // przewóz: część ceny rynkowej (sąsiad 0)
    wyprowadz: { od: 40, czesc: 0.12, max: 0.8, co: 4, wykrycie: 0.4, zaWywiad: 0.05, min: 0.08, strata: 9, relacje: 15 }
  };
  const naz = (stan, n) => stan.narody[n].nazwa, proc = (x, max) => ogr(Math.round((+x || 0) / F.krok) * F.krok, 0, max);
  // poziom kontroli mocarstwa w kraju (null = za mało wpływów); satelitą rządzą rozkazy patrona (js/satelity.js)
  Z.poziomKontroli = function (stan, k, n) {
    if (!Z.malyKraj(stan, k) || Z.patroni(stan, k).length || (stan.wojny.length && Z.wWojnie(stan, n, k))) return null;
    const w = Z.wplyw(stan, k, n); let p = null;
    for (const x of F.poziomy) if (w >= x.od) p = x;
    return p;
  };
  // ustawienia: { P: poziom, pod: % podatków, sur: { surowiec: % } } – obcięte do dzisiejszego poziomu
  Z.kontrola = function (stan, k, n) {
    const P = Z.poziomKontroli(stan, k, n); if (!P) return null;
    const u = (D(stan, k).kg || {})[n] || {}, sur = {};
    if (P.sur) for (const [s, q] of Object.entries(u.sur || {})) if (q > 0) sur[s] = Math.min(q, P.sur);
    return { P, pod: Math.min(u.pod === undefined ? P.wolno : u.pod, P.pod), sur };
  };
  Z.krajeKontrolowane = (stan, n) => (stan.wp && Z.mocarstwo(stan, n) ? Object.keys(stan.wp.k).filter(k => stan.wp.k[k].u[n] >= F.poziomy[0].od && Z.poziomKontroli(stan, k, n)) : []);
  // jaka część podatków kraju idzie za granicę (0–0,6)
  Z.wyplywPodatkow = (stan, k) => { const K = stan.wp && stan.wp.k[k]; if (!K) return 0; let s = 0; for (const n in K.u) if (K.u[n] >= F.poziomy[0].od) { const c = Z.kontrola(stan, k, n); if (c) s += c.pod; } return Math.min(0.6, s / 100); };
  Z.zPodatkowKraju = function (stan, k, n) {
    const c = Z.kontrola(stan, k, n), w = c && c.pod ? Z.wyplywPodatkow(stan, k) : 0; if (!w) return 0;
    return zaokr((D(stan, k).nt || 0) / (1 - w) * c.pod / 100);
  };
  Z.daninyWplywow = (stan, n) => Z.krajeKontrolowane(stan, n).map(k => ({ k, ile: Z.zPodatkowKraju(stan, k, n) })).filter(x => x.ile > 0);
  Z.haki.dochod.push((stan, n) => (stan.wp && Z.mocarstwo(stan, n) ? Z.daninyWplywow(stan, n).reduce((a, x) => a + x.ile, 0) : 0));
  Z.haki.mnoznikPodatkow.push((stan, k) => (stan.wp && stan.wp.k[k] ? -Z.wyplywPodatkow(stan, k) : 0));
  // surowce: ile jednostek na turę wywozi mocarstwo (ułamki się odkładają); razem wszyscy najwyżej tyle, ile kraj wydobywa
  Z.wywozSurowcow = function (stan, k, n) {
    const c = Z.kontrola(stan, k, n), w = {}; if (!c || !Object.keys(c.sur).length) return w;
    const o = Z.zlozaNarodu(stan, k), inni = Object.keys(D(stan, k).u).filter(x => x !== n).map(x => Z.kontrola(stan, k, x)).filter(Boolean);
    for (const [s, q] of Object.entries(c.sur)) if (o[s]) { const razem = q + inni.reduce((a, x) => a + (x.sur[s] || 0), 0); w[s] = zaokr(Math.min(o[s], Z.limitDaniny ? Z.limitDaniny(s) : Infinity) * q / Math.max(100, razem), 100); }   // ten sam limit na kraj co u satelity (js/satelity.js)
    return w;
  };
  Z.wywozKraju = (stan, k, s) => { const K = stan.wp && stan.wp.k[k]; if (!K || !K.kg) return 0; return Object.keys(K.kg).reduce((a, n) => a + (Z.wywozSurowcow(stan, k, n)[s] || 0), 0); };
  Z.wywozMozliwy = (stan, k, n) => Z.styk(stan, n, k) || !Z.szlakZablokowany(stan, n);
  Z.kosztWywozu = (stan, k, n, w) => (Z.styk(stan, n, k) ? 0 : zaokr(Object.entries(w).reduce((a, [s, q]) => a + q * Z.SUROWCE[s].cena, 0) * F.przewoz));
  // sprzeciw kraju: o ile % na turę spadają wpływy za branie ponad miarę
  Z.sprzeciwKraju = function (stan, k, n) {
    const c = Z.kontrola(stan, k, n); if (!c) return 0;
    const o = Z.zlozaNarodu(stan, k), l = Object.keys(o), sr = l.length ? l.reduce((a, s) => a + (c.sur[s] || 0), 0) / l.length : 0;
    return Math.round((Math.max(0, c.pod - c.P.wolno) * F.strata.podatki + Math.max(0, sr - F.wolnoSur) * F.strata.surowce) * 10) / 10;
  };
  WP.stale.push((stan, k, n) => { const x = Z.sprzeciwKraju(stan, k, n); return x ? ['Sprzeciw wobec kontroli', -x] : null; });

  // ---- Wyprowadzenie pieniędzy ----
  Z.kwotaWyprowadzenia = (stan, k) => zaokr(Math.min(stan.narody[k].skarb * F.wyprowadz.czesc, (D(stan, k).nt || 0) * F.wyprowadz.max));
  Z.wykrycieWyprowadzenia = (stan, n, k) => ogr(F.wyprowadz.wykrycie - F.wyprowadz.zaWywiad * Math.max(0, stan.narody[n].d.wywiadZ) - (Z.wplyw(stan, k, n) >= 75 ? 0.1 : 0), F.wyprowadz.min, 0.6);
  const zle = blad => ({ ok: false, blad });
  Z.bladKontroli = function (stan, n, k, co) {
    if (!stan.narody[k] || !Z.malyKraj(stan, k)) return 'Wybierz kraj.';
    if (Z.patroni(stan, k).length) return 'To państwo satelickie – rządzą nim rozkazy patrona.';
    if (Z.wWojnie(stan, n, k)) return 'Trwa wojna z tym krajem.';
    const W0 = F.wyprowadz, w = Z.wplyw(stan, k, n);
    if (co === 'wyprowadz') {
      if (w < W0.od) return `Potrzeba ${W0.od}% wpływów.`;
      const x = (D(stan, k).wyp || {})[n], p = x === undefined ? 0 : x + W0.co - stan.runda;
      if (p > 0) return `Znów za ${p} ${p === 1 ? 'turę' : 'tury'}.`;
      return Z.kwotaWyprowadzenia(stan, k) < 1 ? 'Skarbiec tego kraju jest pusty.' : null;
    }
    return w < F.poziomy[0].od ? `Potrzeba ${F.poziomy[0].od}% wpływów.` : null;
  };
  // { typ: 'kontrola', cel, co: 'ustaw', pod, sur: { … } } albo { co: 'wyprowadz' }
  W.AKCJE.kontrola = function (stan, n, a, N) {
    const k = a.cel, bl = Z.mocarstwo(stan, n) ? Z.bladKontroli(stan, n, k, a.co) : 'O wpływy walczą tylko mocarstwa.'; if (bl) return zle(bl);
    const K = WP.kraj(stan, k), C = stan.narody[k];
    if (a.co === 'ustaw') {
      const P = Z.poziomKontroli(stan, k, n), u = (K.kg = K.kg || {})[n] = K.kg[n] || {};
      if (a.pod !== undefined) u.pod = proc(a.pod, P.pod);
      if (a.sur && typeof a.sur === 'object') { if (!P.sur) return zle(`Wywóz surowców od ${F.poziomy[1].od}% wpływów.`); const o = Z.zlozaNarodu(stan, k); u.sur = u.sur || {}; for (const s of Object.keys(a.sur)) if (Object.hasOwn(Z.SUROWCE, s)) { const q = o[s] ? proc(a.sur[s], P.sur) : 0; if (q) u.sur[s] = q; else delete u.sur[s]; } }
      const x = Z.sprzeciwKraju(stan, k, n);
      return { ok: true, tekst: `${C.nazwa}: ustawienia zmienione.${x ? ` Sprzeciw kraju: −${W.lb(x)}% wpływów na turę.` : ''}` };
    }
    if (a.co === 'wyprowadz') {
      const ile = Z.kwotaWyprowadzenia(stan, k), wpadka = los(stan) < Z.wykrycieWyprowadzenia(stan, n, k), X = F.wyprowadz;
      C.skarb = zaokr(C.skarb - ile); N.skarb = zaokr(N.skarb + ile); (K.wyp = K.wyp || {})[n] = stan.runda; N.licz.wyprowadzone = zaokr((N.licz.wyprowadzone || 0) + ile);
      if (wpadka) { WP.zmien(stan, k, n, -X.strata); Z.zmienRelacje(stan, n, k, -X.relacje); WP.oglos(stan, `🌐 ⚠ Skandal (${C.nazwa}): ${N.nazwa} wyprowadza pieniądze ze skarbca kraju.`, k, n); }
      return { ok: true, udana: !wpadka, tekst: `${C.nazwa}: wyprowadzono ${Z.kasa(ile)}.${wpadka ? ` Kraj to wykrył: wpływy −${X.strata}%.` : ' Nikt nie zauważył.'}` };
    }
    return zle('Nieznany rozkaz.');
  };

  // ---- Początek tury mocarstwa: surowce z kontrolowanych krajów ----
  Z.haki.tura.push((stan, n, N) => {
    if (!stan.wp || !Z.mocarstwo(stan, n)) return;
    for (const k of Object.keys(stan.wp.k)) {
      const u = (stan.wp.k[k].kg || {})[n]; if (!u || !u.sur || !Object.keys(u.sur).length) continue;
      const w = Z.wywozSurowcow(stan, k, n); if (!Object.keys(w).length) continue;
      if (!Z.wywozMozliwy(stan, k, n)) { N.raport.push(`🌐 ${naz(stan, k)}: wywóz surowców wstrzymany – szlak morski jest zablokowany.`); continue; }
      const koszt = Z.kosztWywozu(stan, k, n, w); if (N.skarb < koszt) { N.raport.push(`🌐 ${naz(stan, k)}: brak ${Z.kasa(koszt)} na przewóz, surowce zostają w kraju.`); continue; }
      N.skarb = zaokr(N.skarb - koszt); N.wyw = N.wyw || {}; const jest = [];
      for (const [s, q] of Object.entries(w)) { const x = zaokr((N.wyw[k + '|' + s] || 0) + q, 100), c = Math.floor(x + 1e-9); N.wyw[k + '|' + s] = zaokr(x - c, 100); if (c) { W.dodajSurowiec(stan, n, s, c, Z.ZASADY.zaleznosc.nadwyzka); jest.push(`${Z.SUROWCE[s].nazwa.toLowerCase()} ${Z.ilosc(s, c)}`); } }
      if (jest.length) N.raport.push(`🌐 ${naz(stan, k)}, wywóz: ${jest.join(', ')}${koszt ? ` (przewóz ${Z.kasa(koszt)})` : ''}.`);
    }
  });
  WP.runda.push((stan, male, moc) => {   // porządki: kto stracił udziały, traci ustawienia
    for (const k of male) { const K = stan.wp.k[k]; if (K && K.kg) { for (const n of Object.keys(K.kg)) if (!moc.includes(n) || (K.u[n] || 0) < F.poziomy[0].od - 10) delete K.kg[n]; if (!Object.keys(K.kg).length) delete K.kg; } }
  });

  // ---- Komputer: bierze tyle, ile opłaca się przy jego wpływach; surowce te, których sam zużywa więcej, niż ma ----
  WP.gdyAI.push((AI, A) => {
    A.dodatkowe.push((stan, n, N) => {
      const zuz = Z.zuzycie(stan, n).razem, wyd = Z.wydobycie(stan, n), brak = s => (zuz[s] || 0) + (s === 'wegiel' || s === 'gaz' || s === 'zelazo' ? 2 : 0) - (wyd[s] || 0) > 0;
      for (const k of Z.krajeKontrolowane(stan, n)) {
        const P = Z.poziomKontroli(stan, k, n), w = Z.wplyw(stan, k, n), r = Z.wplywyKraju(stan, k).find(x => x.n !== n), zapas = Z.staleWplywy(stan, k, n).ile + Z.sprzeciwKraju(stan, k, n);
        // zapas wpływów ponad próg poziomu i stałe źródła pozwalają brać więcej; gdy rywal jest blisko – tylko tyle, ile wolno
        const pewnie = w >= P.od + 8 && !(r && r.ile > w - 20), pod = pewnie && zapas > 0.4 ? Math.min(P.pod, P.wolno + Math.floor(zapas * 0.8 / F.strata.podatki / F.krok) * F.krok) : P.wolno;
        const sur = {}; if (P.sur) for (const s of Object.keys(Z.zlozaNarodu(stan, k))) sur[s] = pewnie && brak(s) ? Math.min(P.sur, 50) : F.wolnoSur;
        const u = (D(stan, k).kg || {})[n] || {};
        if ((u.pod === undefined ? P.wolno : u.pod) !== pod || JSON.stringify(u.sur || {}) !== JSON.stringify(sur)) Z.akcja(stan, n, Object.assign({ typ: 'kontrola', co: 'ustaw', cel: k, pod }, P.sur ? { sur } : {}));
        if (!Z.bladKontroli(stan, n, k, 'wyprowadz') && Z.kwotaWyprowadzenia(stan, k) >= 8 && Z.wykrycieWyprowadzenia(stan, n, k) <= 0.35 && (w >= 59 || (r && r.ile > w)) && A.gust(stan, n, k + 'wyp' + stan.runda) < 0.5) Z.akcja(stan, n, { typ: 'kontrola', co: 'wyprowadz', cel: k });
      }
      return 0;
    });
  });

  // ---- Okna: suwaki w oknie kraju i zakładka „Dochody” ----
  (global.OknoWplywowDodatki = global.OknoWplywowDodatki || []).push(WO => {
    const { UI, esc, narod, kasa, ikona, surowiec, ilosc, wykonaj, temat } = WO.P, znak = WO.pom.znak;
    const wyprowadz = k => { const s = UI.stan, b = Z.bladKontroli(s, UI.ja, k, 'wyprowadz'), sz = Math.round(100 * Z.wykrycieWyprowadzenia(s, UI.ja, k)); return `<button class="maly wojna" data-wp='${WO.pom.json({ typ: 'kontrola', co: 'wyprowadz', cel: k })}' ${b ? 'disabled' : ''} title="${esc(b || '')}">💼 Wyprowadź pieniądze <small>${b && /Potrzeba/.test(b) ? `🔒 od ${F.wyprowadz.od}%` : `+${kasa(Z.kwotaWyprowadzenia(s, k))} · wykrycie ${sz}%`}</small></button>${b && !/Potrzeba/.test(b) ? `<small class="wp-powod">${esc(b)}</small>` : ''}`; };
    WO.sekcje.push({ przed: true, html: k => {
      const s = UI.stan, ja = UI.ja; if (Z.patroni(s, k).length) return '';
      const c = Z.kontrola(s, k, ja), zl = Z.zlozaNarodu(s, k);
      if (!c) return `<h3 class="sekcja">🏦 Kontrola gospodarki ${temat('kontrola')}</h3><div class="wp-cechy">${F.poziomy.map(P => `<span>🔒 od ${P.od}%: ${P.nazwa.toLowerCase()}, do ${P.pod}% podatków${P.sur ? `, do ${P.sur}% surowców` : ''}</span>`).join('')}</div>`;
      const w = Z.wywozSurowcow(s, k, ja), x = Z.sprzeciwKraju(s, k, ja), koszt = Z.kosztWywozu(s, k, ja, w);
      const suwak = (id, nazwa, v, max, wynik) => `<label class="sat-suwak"><span>${nazwa}</span><input type="range" min="0" max="${max}" step="${F.krok}" value="${v}" data-kontrola="${id}" aria-label="Ile procent"><b data-proc>${v}%</b><span class="zielony" data-wynik>${wynik}</span></label>`;
      return `<h3 class="sekcja">🏦 ${c.P.nazwa} ${temat('kontrola')} <small class="${x ? 'czerwony' : 'zielony'}">${x ? `sprzeciw kraju: wpływy ${znak(-x)} na turę` : 'bez sprzeciwu kraju'}</small></h3><div class="sat-suwaki">
        ${suwak('pod', `${ikona('skarb')} Podatki <small class="wyciszony">do ${c.P.pod}%</small>`, c.pod, c.P.pod, `${kasa(Z.zPodatkowKraju(s, k, ja))} na turę`)}
        ${Object.keys(zl).map(q => (c.P.sur ? suwak(q, `${surowiec(q)} ${esc(Z.SUROWCE[q].nazwa)} <small class="wyciszony">z ${ilosc(q, Math.min(zl[q], Z.limitDaniny(q)))}</small>`, c.sur[q] || 0, c.P.sur, `${ilosc(q, w[q] || 0)} na turę`) : `<div class="sat-suwak"><span>${surowiec(q)} ${esc(Z.SUROWCE[q].nazwa)}</span><small class="wyciszony">🔒 wywóz od ${F.poziomy[1].od}%</small></div>`)).join('')}</div>
        <div class="rzad" style="margin:8px 0">${wyprowadz(k)}${koszt ? `<small class="wyciszony">przewóz surowców ${kasa(koszt)} na turę</small>` : ''}</div>`;
    }, obsluga: (o, k) => o.querySelectorAll('[data-kontrola]').forEach(r => {
      const id = r.dataset.kontrola; r.oninput = () => { r.parentNode.querySelector('[data-proc]').textContent = r.value + '%'; };
      r.onchange = () => { wykonaj(Object.assign({ typ: 'kontrola', co: 'ustaw', cel: k }, id === 'pod' ? { pod: +r.value } : { sur: { [id]: +r.value } }), true); WO.kraj(k); const e = document.querySelector(`#okno [data-kontrola="${id}"]`); if (e) e.focus(); };
    }) });
    WO.zakladki.push({ id: 'dochody', nazwa: 'Dochody', html: () => {
      const s = UI.stan, ja = UI.ja, l = Z.krajeKontrolowane(s, ja), sat = Z.satelityNarodu(s, ja), inne = Z.dochodyWplywow(s, ja), suma = l.reduce((a, k) => a + Z.zPodatkowKraju(s, k, ja), 0) + inne.reduce((a, x) => a + x.ile, 0) + sat.reduce((a, k) => a + Z.zPodatkowSatelity(s, ja, k), 0);
      return `<div class="wp-stan"><span>Z krajów na turę <b class="zielony">+${kasa(zaokr(suma))}</b></span><span>Rynek zbytu <b class="zielony">+${Z.liczba(100 * Z.rynekZbytu(s, ja), 1)}% podatków</b></span></div>
        <div class="wp-lista">${l.map(k => { const w = Z.wywozSurowcow(s, k, ja), x = Z.sprzeciwKraju(s, k, ja); return `<div class="wp-wiersz wp-dochod"><span class="wp-nazwa"><b>${esc(narod(k).nazwa)}</b> <small class="wyciszony">${Math.round(Z.wplyw(s, k, ja))}%</small></span><span class="zielony">+${kasa(Z.zPodatkowKraju(s, k, ja) + inne.filter(y => y.k === k).reduce((a, y) => a + y.ile, 0))}</span><span>${Object.entries(w).map(([q, ile]) => `${surowiec(q)} ${ilosc(q, ile)}`).join(' ')}</span><span class="czerwony">${x ? znak(-x) : ''}</span><span class="rzad">${wyprowadz(k)}<button class="maly" data-kraj="${k}">Otwórz</button></span></div>`; }).join('') || `<div class="wyciszony">Dochód zaczyna się od ${F.poziomy[0].od}% wpływów w kraju.</div>`}</div>`; } });
  });
})(typeof window !== 'undefined' ? window : globalThis);
