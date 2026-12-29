// ============================================================================
//  MOCARSTWA – nastawienie ludzi w zajętym kraju: od wrogości do zadowolenia z życia pod twoimi rządami (1.01)
//  Kraj pod dobrymi rządami rozwija się sam, zadowolony daje więcej, nie potrzebuje załogi i może sam poprosić o przyłączenie.
//  Reszta zarządzania zajętym krajem: js/okupacja.js. Okno: js/okno-okupacji.js. Objaśnienia: js/opisy.js.
//  Stan: N.okK[kraj] = { …, na: nastawienie −100…100, bud: ostatnio policzone budynki i miasta, zi: ile ziem wtedy, roz: punkty rozwoju, rozN: ile razy urósł,
//        pr: { szkoly, praca: do której tury }, sam: 1 = własny samorząd }; stan.t[x].wz = mnożnik zysków ziemi, która przyłączyła się sama
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, wpis } = W, O = Z.ZASADY.dowodzenie.okupacja;
  const F = Z.ZASADY.nastawienie = {
    start: -40, wyzwoliciel: -15,                      // na początku; demokracja, która obaliła dyktaturę, zaczyna lepiej
    progi: [-50, -10, 20, 50], nazwy: ['Wrogość', 'Niechęć', 'Obojętność', 'Przychylność', 'Zadowolenie'],
    rzady: [3, 1, -5], podatki: 2, surowce: 1.5,        // na turę; suwaki: tyle przy 0%, tyle samo na minus przy 100%
    zaloga: [0.5, 0, -1], opor: { od: 50, ile: -1 },
    budynek: 3, budynekMax: 12, uslugi: { ile: 0.5, max: 2, typy: ['szpital', 'uczelnia', 'liceum', 'osiedle'] },
    dobrobyt: { poparcie: [[80, 2], [60, 1]], niskie: 30, pokoj: 1, wojna: -1, gospodarka: 1, miejsce: 5 },
    programy: {
      szkoly: { nazwa: 'Szkoły i szpitale', ikona: '🏫', koszt: 6, zaZiemie: 2, tury: 8, ile: 2 },
      praca: { nazwa: 'Praca i mieszkania', ikona: '🏘️', koszt: 8, zaZiemie: 3, tury: 8, ile: 2, rozwoj: 1 },
      samorzad: { nazwa: 'Własny samorząd', ikona: '🏛️', koszt: 5, zaZiemie: 2, ile: 2, zysk: 0.9, koniec: -20 }
    },
    zmiany: { odbuduj: 8, werbuj: -8, policja: -8 }, ostre: ['aresztowania', 'godzina', 'czystka'],   // jednorazowo za rozkazy
    zadowolony: 50, oporZa: 20, oporZadowolony: -8, oporWrogi: 2,   // opór na turę: −nastawienie / oporZa, zadowolony kraj sam gasi bunt
    zysk: 0.25,                                         // tyle więcej daje kraj przy nastawieniu 100
    rozwoj: { prog: 6, zwykly: 1, zadowolony: 2, ludzie: 10, ziem: 4, max: 3, budynek: 4, miasto: 7 },
    ochotnicy: { ile: 2, zaZiemie: 1, max: 10 },        // tys. żołnierzy na turę
    dolacz: { od: 75, sasiedzi: 10, gniew: -8 }
  };
  const Pr = F.programy, zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, raport = (N, t) => { if (N.gracz === 'czlowiek') N.raport.push(t); };
  const okk = (stan, n, k) => ((stan.narody[n].okK || {})[k]) || {}, moje = (stan, n, k) => Object.keys(stan.t).filter(t => stan.t[t].w === n && stan.t[t].r === k && !stan.t[t].wc);
  const poziomStart = (stan, n, k) => { const l = moje(stan, n, k), op = l.reduce((a, t) => a + (stan.t[t].ok ? stan.t[t].ok.op : 0), 0) / Math.max(1, l.length); return Math.round((Z.ustroj(stan, k) === 'dyktatura' && Z.ustroj(stan, n) === 'demokracja' ? F.wyzwoliciel : F.start) + Math.max(0, O.start - op) / 3); };

  Z.nastawienie = (stan, n, k) => { const u = okk(stan, n, k); return Number.isFinite(u.na) ? u.na : poziomStart(stan, n, k); };
  Z.nazwaNastawienia = v => F.nazwy[F.progi.filter(p => v >= p).length];
  Z.zadowolonyKraj = (stan, n, k) => Z.nastawienie(stan, n, k) >= F.zadowolony;
  Z.programDziala = (stan, n, k, co) => { const u = okk(stan, n, k); return co === 'samorzad' ? !!u.sam : ((u.pr || {})[co] || 0) >= stan.runda; };
  const mnoznik = (stan, n, k) => (1 + F.zysk * Math.max(0, Z.nastawienie(stan, n, k)) / 100) * (okk(stan, n, k).sam ? Pr.samorzad.zysk : 1);
  Z.premiaNastawienia = (stan, n, k) => Math.round((mnoznik(stan, n, k) - 1) * 100) / 100;

  // co teraz zmienia nastawienie na turę: [{ co, v }]
  Z.powodyNastawienia = function (stan, n, k) {
    const N = stan.narody[n], x = Z.zajetyKraj(stan, n, k); if (!x) return []; const l = [], D = F.dobrobyt, dodaj = (co, v) => { v = Math.round(v * 10) / 10; if (v) l.push({ co, v }); };
    dodaj(`rządy: ${O.rzady[x.rz].nazwa.toLowerCase()}`, F.rzady[x.rz]); dodaj(x.pod < 50 ? 'niskie podatki' : 'wysokie podatki', (50 - x.pod) / 50 * F.podatki); dodaj(x.sur < 50 ? 'mało zabieranych surowców' : 'dużo zabieranych surowców', (50 - x.sur) / 50 * F.surowce);
    if (x.op > 0) dodaj(O.zaloga[x.z].nazwa.toLowerCase(), F.zaloga[x.z]); if (x.op >= F.opor.od) dodaj('walki z ruchem oporu', F.opor.ile);
    const ziemie = new Set(x.t); dodaj('szpitale, szkoły i osiedla', Math.min(F.uslugi.max, F.uslugi.ile * N.obiekty.filter(o => ziemie.has(o.t) && F.uslugi.typy.includes(o.typ) && !Z.nieDziala(N, o)).length));
    for (const co of Object.keys(Pr)) if (Z.programDziala(stan, n, k, co)) dodaj(Pr[co].nazwa.toLowerCase(), Pr[co].ile);
    const pop = Z.poparcieProc(N), wyz = D.poparcie.find(q => pop >= q[0]); if (wyz) dodaj('wysokie poparcie w twoim państwie', wyz[1]); else if (pop < D.niskie) dodaj('niskie poparcie w twoim państwie', -1);
    if (Z.wrogowie(stan, n).length) dodaj('twoje wojny', D.wojna); else dodaj('pokój', D.pokoj);
    const p0 = Z.podatki(stan, n).podstawa; if (Object.keys(stan.narody).filter(m => m !== n && stan.narody[m].zyje && Z.mocarstwo(stan, m) && Z.podatki(stan, m).podstawa > p0).length < D.miejsce) dodaj('twoja mocna gospodarka', D.gospodarka);
    return l;
  };
  Z.zmianaNastawienia = (stan, n, k) => Math.round(Z.powodyNastawienia(stan, n, k).reduce((a, x) => a + x.v, 0) * 10) / 10;
  Z.tempoRozwoju = function (stan, n, k) { const x = Z.zajetyKraj(stan, n, k); if (!x || x.rz === 2 || Z.wWojnie(stan, n, k)) return 0; return (Z.zadowolonyKraj(stan, n, k) ? F.rozwoj.zadowolony : F.rozwoj.zwykly) + (Z.programDziala(stan, n, k, 'praca') ? Pr.praca.rozwoj : 0); };
  Z.ochotnicyZajetego = (stan, n, k) => (Z.zadowolonyKraj(stan, n, k) ? Math.min(F.ochotnicy.max, F.ochotnicy.ile + F.ochotnicy.zaZiemie * moje(stan, n, k).length) : 0);

  // ---- Zyski i opór zależą od nastawienia --------------------------------------------------------------------------------------------
  { const zysk = Z.zyskOkupacji, opor = Z.oporZPodatkow, koszt = Z.kosztZajetego, blad = Z.bladZajetego, zajety = AKCJE.zajety, policja = AKCJE.policja;
    Z.zyskOkupacji = (stan, n, T, o) => (T.wc ? T.wz || 1 : Math.round(zysk(stan, n, T, o) * mnoznik(stan, n, T.r) * 100) / 100);
    Z.oporZPodatkow = function (stan, n, ok) {
      const T = ok.t !== undefined ? stan.t[ok.t] : Object.values(stan.t).find(x => x.ok === ok), v = T && T.r !== n ? Z.nastawienie(stan, n, T.r) : 0;
      return opor(stan, n, ok) + (v >= F.zadowolony ? F.oporZadowolony : v > 0 ? -Math.round(v / F.oporZa * 10) / 10 : v < F.progi[0] ? F.oporWrogi : 0);
    };
    Z.kosztZajetego = (stan, n, k, co) => { const P = Object.hasOwn(Pr, co) ? Pr[co] : null; return P ? zaokr((P.koszt + P.zaZiemie * Math.max(1, moje(stan, n, k).length)) * Z.mnoznikCenBroni(stan, n) * W.doplata(stan.narody[n])) : koszt(stan, n, k, co); };
    Z.bladZajetego = function (stan, n, k, co, komu) {
      const e = blad(stan, n, k, co, komu); if (e) return e;
      if (Object.hasOwn(Pr, co)) { if (co === 'samorzad' && okk(stan, n, k).sam) return null; if (Z.programDziala(stan, n, k, co)) { const t = okk(stan, n, k).pr[co] - stan.runda + 1; return `Trwa, jeszcze ${t} ${t === 1 ? 'turę' : t < 5 ? 'tury' : 'tur'}.`; } if (stan.narody[n].skarb < Z.kosztZajetego(stan, n, k, co)) return 'Za mało pieniędzy.'; }
      if (co === 'dolacz') { if (Z.nastawienie(stan, n, k) < F.dolacz.od) return `Nastawienie musi wzrosnąć do +${F.dolacz.od}.`; if (Z.zajetyKraj(stan, n, k).op > 0) return 'Najpierw musi wygasnąć opór.'; if (Z.wWojnie(stan, n, k)) return 'Trwa wojna z tym krajem.'; }
      return null;
    };
    const zmien = (stan, n, k, ile) => { const N = stan.narody[n]; N.okK = N.okK || {}; const u = N.okK[k] = N.okK[k] || {}; u.na = ogr(Math.round((Z.nastawienie(stan, n, k) + ile) * 10) / 10, -100, 100); return u; };
    AKCJE.zajety = function (stan, n, a, N) {
      const k = a.cel, co = a.co;
      if (!Object.hasOwn(Pr, co) && co !== 'dolacz') { const na = Object.hasOwn(stan.narody, k) && Z.zajetyKraj(stan, n, k) ? Z.nastawienie(stan, n, k) : 0, w = zajety(stan, n, a, N); if (w.ok && F.zmiany[co]) { const u = zmien(stan, n, k, 0); u.na = ogr(na + F.zmiany[co], -100, 100); } return w; }
      if (!Object.hasOwn(stan.narody, k)) return zle('Nie okupujesz tego kraju.'); const b = Z.bladZajetego(stan, n, k, co); if (b) return zle(b); const K = naz(stan, k);
      if (co === 'dolacz') return dolacz(stan, n, k, N);
      const u = zmien(stan, n, k, 0), P = Pr[co]; if (co === 'samorzad' && u.sam) { delete u.sam; zmien(stan, n, k, P.koniec); odswiez(stan, n); return { ok: true, tekst: `${K}: koniec samorządu, nastawienie ${P.koniec}.` }; }
      N.skarb = zaokr(N.skarb - Z.kosztZajetego(stan, n, k, co)); if (co === 'samorzad') u.sam = 1; else (u.pr = u.pr || {})[co] = stan.runda + P.tury - 1;
      odswiez(stan, n); return { ok: true, tekst: `${K}: ${P.nazwa.toLowerCase()}, nastawienie +${P.ile} na turę${P.tury ? ` przez ${P.tury} tur` : ''}.` };
    };
    AKCJE.policja = function (stan, n, a, N) { const okup = F.ostre.includes(a.co) && a.cel && a.cel !== n && Object.hasOwn(stan.narody, a.cel) && !Z.jestPatronem(stan, n, a.cel) && Z.zajetyKraj(stan, n, a.cel), w = policja(stan, n, a, N); if (w.ok && okup) zmien(stan, n, a.cel, F.zmiany.policja); return w; };
  }
  const odswiez = (stan, n) => { Z.odswiezOkupacje(stan); Z.pracaOkupacji(stan, n); W.synchronizuj(stan, n); };

  // ---- Kraj sam prosi o przyłączenie ---------------------------------------------------------------------------------------------------
  function dolacz(stan, n, k, N) {
    const l = moje(stan, n, k), wz = Math.round((1 + F.zysk * Z.nastawienie(stan, n, k) / 100) * 100) / 100, sas = new Set();
    for (const t of l) { for (const y of Object.keys(Z.sasiedzi(stan, t) || {})) if (stan.t[y] && stan.t[y].w !== n && stan.t[y].w !== k) sas.add(stan.t[y].w); stan.t[t].wc = 1; stan.t[t].wz = wz; delete stan.t[t].ok; }
    delete N.okK[k]; if (!Object.keys(N.okK).length) delete N.okK; for (const x of sas) if (stan.narody[x] && stan.narody[x].zyje) Z.zmienRelacje(stan, n, x, F.dolacz.sasiedzi); if (Z.dodajGniew) Z.dodajGniew(stan, n, F.dolacz.gniew); odswiez(stan, n);
    wpis(stan, `🎉 ${naz(stan, k)}: ludzie zagłosowali za przyłączeniem do państwa ${N.nazwa}.`, 'wazne', [n]);
    return { ok: true, tekst: `${naz(stan, k)} dołącza z własnej woli: ziemia daje +${Math.round((wz - 1) * 100)}% na stałe, sąsiedzi +${F.dolacz.sasiedzi}.` };
  }

  // ---- Rozwój kraju: ludzie, budynki i miasta rosną za darmo ------------------------------------------------------------------------------
  const wynikBudynkow = (stan, n, k) => { const z = new Set(moje(stan, n, k)); return stan.narody[n].obiekty.filter(o => z.has(o.t) && !Z.BUDYNKI[o.typ].fabryka && !['koszary', 'kopalnia', 'szyb'].includes(o.typ)).reduce((a, o) => a + (o.poz || 1), 0) + Z.miasta(stan, n).filter(m => z.has(m.t)).reduce((a, m) => a + m.poz, 0); };
  function rozwin(stan, n, k, u) {
    const N = stan.narody[n], R = F.rozwoj, l = moje(stan, n, k), z = new Set(l), ile = Math.min(R.max, 1 + Math.floor(l.length / R.ziem)), nowe = [];
    for (let i = 0; i < ile; i++) {
      const m = Z.miasta(stan, n).filter(x => z.has(x.t) && !x.wl && !x.okr && x.poz < R.miasto).sort((a, b) => a.poz - b.poz)[0], o = N.obiekty.filter(x => z.has(x.t) && !x.wl && !Z.BUDYNKI[x.typ].fabryka && x.typ !== 'koszary' && x.typ !== 'atomowa' && (x.poz || 1) < R.budynek).sort((a, b) => (a.poz || 1) - (b.poz || 1))[0];
      u.rozN = (u.rozN || 0) + 1; if (o && (!m || u.rozN % 2)) { o.poz = (o.poz || 1) + 1; nowe.push(`${Z.BUDYNKI[o.typ].nazwa} poziom ${o.poz}`); } else if (m) { m.poz++; nowe.push(`${m.n} poziom ${m.poz}`); }
    }
    return nowe;
  }
  Z.haki.tura.push((stan, n, N) => {
    if (!Z.mocarstwo(stan, n)) return; const l = Z.zajeteKraje(stan, n); if (!l.length) { if (Object.values(stan.t).some(T => T.wz && T.w === n)) Z.pracaOkupacji(stan, n); return; } let zmiana = 0; N.okK = N.okK || {};
    for (const x of l) {
      const k = x.k, u = N.okK[k] = N.okK[k] || {}, teraz = Z.nastawienie(stan, n, k), b = wynikBudynkow(stan, n, k), nowe = u.bud === undefined || u.zi !== x.t.length ? 0 : Math.max(0, b - u.bud), v = ogr(Math.round((teraz + Z.zmianaNastawienia(stan, n, k) + Math.min(F.budynekMax, nowe * F.budynek)) * 10) / 10, -100, 100);
      const t0 = Z.nazwaNastawienia(teraz), t1 = Z.nazwaNastawienia(v); u.na = v; if (t0 !== t1) { raport(N, `${v > teraz ? '😊' : '😠'} ${naz(stan, k)}: nastawienie ludzi to teraz ${t1.toLowerCase()}.`); zmiana = 1; }
      if (v >= F.zadowolony) { let zgasl = 0; if (x.zm <= 0) for (const t of x.t) if (stan.t[t].ok) { delete stan.t[t].ok; zgasl = 1; } if (zgasl) { zmiana = 1; raport(N, `🏳️ ${naz(stan, k)}: koniec oporu, załoga nie jest już potrzebna.`); } W.dodajUlamek(N, 'wojsko', Z.ochotnicyZajetego(stan, n, k) / Z.DZIALY.wojsko.jedn.krok); }
      const tempo = Z.tempoRozwoju(stan, n, k); u.roz = (u.roz || 0) + tempo;
      if (tempo) { const z = new Set(x.t); for (const m of Z.miasta(stan, n)) if (z.has(m.t) && !m.wl && !m.okr) m.lud = Math.max(m.lud, Math.min(Z.maxLudnosc(m), m.lud + F.rozwoj.ludzie * tempo / 2)); }
      if (u.roz >= F.rozwoj.prog) { u.roz -= F.rozwoj.prog; const w = rozwin(stan, n, k, u); if (w.length) { zmiana = 1; raport(N, `🌱 ${naz(stan, k)} się rozwija: ${w.join(', ')}.`); } }
      u.bud = wynikBudynkow(stan, n, k); u.zi = x.t.length; if (u.pr) { for (const co of Object.keys(u.pr)) if (u.pr[co] < stan.runda) delete u.pr[co]; if (!Object.keys(u.pr).length) delete u.pr; }
    }
    if (zmiana) odswiez(stan, n); else Z.pracaOkupacji(stan, n);
  });
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => { if (!Z.mocarstwo(stan, n)) return; const x = Z.zajeteKraje(stan, n).find(q => !Z.bladZajetego(stan, n, q.k, 'dolacz')); if (x) dodaj({ id: 'dolaczK' + x.k, w: 62, t: `${naz(stan, x.k)}: ludzie chcą dołączyć do twojego państwa.`, okno: 'okupacja:' + x.k }); });

  // ---- Komputer: przyłącza chętnych, a gdy ma pieniądze, prowadzi programy ------------------------------------------------------------------
  WP.gdyAI.push(AI => {
    const wladza = AI.wladza;
    AI.wladza = function (stan, n, N) {
      if (Z.mocarstwo(stan, n)) for (const x of Z.zajeteKraje(stan, n)) { const zrob = co => !Z.bladZajetego(stan, n, x.k, co) && Z.akcja(stan, n, { typ: 'zajety', co, cel: x.k }).ok; if (zrob('dolacz')) continue; for (const co of ['praca', 'szkoly']) if (N.skarb > Z.kosztZajetego(stan, n, x.k, co) * 5) zrob(co); }
      if (wladza) wladza(stan, n, N);
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
