// ============================================================================
//  MOCARSTWA – walka o wpływy, etap 3: gospodarka w mniejszych krajach
//  pożyczki z zastawem i wykup długu, rynek zbytu, dostawy paliw, wspólna waluta, korytarze, przetargi, wojna cenowa,
//  wyłączność na surowce, nacjonalizacja, specjalna strefa ekonomiczna, afery firm
//  Stan kraju: dlug { n, ile, do }, port { n }, pal { n, do }, wal { n }, kor { mocarstwo: 1 }, wyl { n, do }, sse { n }, nacj { n, cel, do }, afera { n, do };
//  stan.wp.przetargi = [{ id, k, do, oferty: { mocarstwo: kwota } }]
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, R = Z.ZASADY.wplywy, D = WP.dane, { zaokr, ogr, wpis, los, wybierz } = W;
  const G = R.gospodarka = {
    pozyczka: { kwota: 25, odsetki: 0.25, czas: 8, splata: 0.6, zastaw: 8 }, wykup: 1.3,
    zbyt: { kraj: 0.012, max: 0.18 },                                  // rynek zbytu: podatki +1,2% za kraj w strefie, najwyżej +18%
    paliwa: { ile: 4, czas: 6, stale: 0.8, moje: 1.2, inni: 0.85 },
    waluta: { podatki: 0.04, stale: 0.4, min: 40 }, sse: { podatki: 0.04, firma: 0.6, stale: 0.4 },
    korytarz: { kraje: 3, stale: 0.4 }, wylacznosc: 8, przetarg: { szansa: 0.4, min: 10, wplywy: 12, czas: 2 },
    cenowa: { strata: 6, firma: 0.5 }, nacjonalizacja: { zwrot: 0.4, strata: 10 }, afera: { szansa: 0.012, strata: 8, zysk: 4, czas: 2 }
  };
  const naz = (stan, n) => stan.narody[n].nazwa;
  const firmy = WP.firmy = (stan, n, k) => (stan.inwestycje || []).filter(i => i.od === n && i.w === k);
  const kopalnie = WP.kopalnie = (stan, n, k) => (stan.kopZag || []).filter(x => x.od === n && x.w === k);
  // rywal, przeciw któremu idzie działanie: wskazany albo najsilniejszy w kraju
  WP.rywale = (stan, n, k) => Z.wplywyKraju(stan, k).filter(x => x.n !== n).map(x => x.n);
  WP.rywal = (stan, n, k, a) => { const l = WP.rywale(stan, n, k); return a && l.includes(a.rywal) ? a.rywal : l[0] || null; };
  const urazRywala = WP.urazRywala = (stan, n, r, ile) => { Z.zmienRelacje(stan, n, r, -ile); };
  const nowaFirma = (stan, n, k, wl) => { const t = stan.narody[k].stolica, s = Z.scen(stan).terytoria[t].s; stan.inwestycje.push({ id: stan.nastepneId++, poz: 1, wl, od: n, w: k, t, p: [zaokr(s[0] + (los(stan) - 0.5) * 1.2, 100), zaokr(s[1] + (los(stan) - 0.5) * 1.8, 100)], za: 0 }); };
  // nagrody też trzymają się limitów: firm (razem i w jednym kraju) oraz kopalni za granicą
  const miejsceNaFirme = (stan, n, k) => { const Ri = Z.ZASADY.inwestycje, l = (stan.inwestycje || []).filter(i => i.od === n); return l.length < Z.limitFirmZag(stan, n) && l.filter(i => i.w === k).length < Z.naPanstwo(stan, n, k, Ri); };
  const miejsceNaKopalnie = (stan, n, k) => { const l = Z.kopalnieZag(stan, n).filter(x => x.od !== x.w); return l.length < Z.limitKopalniZag(stan, n) && l.filter(x => x.w === k).length < Z.naPanstwo(stan, n, k, Z.ZASADY.zloza.zagranica); };
  // zabiera firmy i kopalnie mocarstwa w kraju; zwraca oddane pieniądze
  function zabierz(stan, n, k, zwrot, ile = 99) {
    let kasa = 0;
    for (const i of firmy(stan, n, k).slice(0, ile)) { kasa += Z.wlozoneWInwestycje(i) * zwrot; stan.inwestycje = stan.inwestycje.filter(x => x !== i); ile--; }
    for (const i of kopalnie(stan, n, k).slice(0, Math.max(0, ile))) { kasa += (i.wl || 0) * zwrot; stan.kopZag = stan.kopZag.filter(x => x !== i); }
    kasa = zaokr(kasa); stan.narody[n].skarb = zaokr(stan.narody[n].skarb + kasa);
    return kasa;
  }

  // ---- Pożyczki -------------------------------------------------------------------------------
  Object.assign(WP.akcje, {
    pozyczka: { nazwa: 'Pożyczka', ikona: '🏦', grupa: 'gospodarka', prog: 10, koszt: G.pozyczka.kwota, zysk: 6, przerwa: 4, opis: `spłata po ${G.pozyczka.czas} turach z odsetkami ${Math.round(G.pozyczka.odsetki * 100)}%; gdy kraj nie spłaci, przejmujesz kopalnię albo port`,
      blad: (stan, n, k) => (D(stan, k).dlug ? `Kraj spłaca już dług (wierzyciel: ${naz(stan, D(stan, k).dlug.n)}).` : null),
      zrob: (stan, n, k, a) => { const c = Z.cenaWplywu(stan, n, k, 'pozyczka', a); WP.kraj(stan, k).dlug = { n, ile: c, do: stan.runda + G.pozyczka.czas }; stan.narody[k].skarb = zaokr(stan.narody[k].skarb + c); } },
    wykupDlugu: { nazwa: 'Wykup długu', ikona: '🧾', grupa: 'gospodarka', prog: 0, zysk: 7, przerwa: 4, opis: 'przejmujesz dług, który dał rywal, razem z zastawem',
      koszt: (stan, n, k) => ((D(stan, k).dlug || {}).ile || 0) * G.wykup / Math.max(0.01, (D(stan, k).sk || 1) * Z.mnoznikCenWplywow(stan, n)),
      ukryta: (stan, n, k) => !D(stan, k).dlug || D(stan, k).dlug.n === n,
      blad: (stan, n, k) => { const d = D(stan, k).dlug; return !d ? 'Kraj nie ma długu.' : d.n === n ? 'To twój dług.' : null; },
      zrob: (stan, n, k) => { const d = WP.kraj(stan, k).dlug, byl = d.n; stan.narody[byl].skarb = zaokr(stan.narody[byl].skarb + d.ile * 1.1); d.n = n; WP.zmien(stan, k, byl, -4); WP.oglos(stan, `🌐 ${naz(stan, n)} wykupuje dług kraju: ${naz(stan, k)}. Poprzedni wierzyciel: ${naz(stan, byl)}.`, k, n, byl); } },
    paliwa: { nazwa: 'Dostawy paliw', ikona: '⛽', grupa: 'gospodarka', prog: 10, koszt: 6, zysk: 4, przerwa: 3, pomoc: true, opis: `oddajesz paliwo z magazynu; przez ${G.paliwa.czas} tur kraj jest zależny: twoje wpływy ×${W.lb(G.paliwa.moje)}, rywali ×${W.lb(G.paliwa.inni)}`,
      info: (stan, n) => { const s = paliwo(stan, n); return s ? `${Z.ilosc(s, G.paliwa.ile)} (${Z.SUROWCE[s].nazwa.toLowerCase()})` : 'brak paliwa'; },
      blad: (stan, n, k) => { const p = D(stan, k).pal; return p && p.n !== n ? `Paliwa dostarcza już: ${naz(stan, p.n)} (do końca: ${p.do - stan.runda}).` : paliwo(stan, n) ? null : 'Za mało paliw w magazynie.'; },
      zrob: (stan, n, k) => { const s = paliwo(stan, n); stan.narody[n].sur[s] -= G.paliwa.ile; W.dodajSurowiec(stan, k, s, G.paliwa.ile); WP.kraj(stan, k).pal = { n, do: stan.runda + G.paliwa.czas }; } },
    waluta: { nazwa: 'Wspólna waluta', ikona: '💱', grupa: 'gospodarka', prog: 50, koszt: 30, zysk: 3, przerwa: 6, opis: `${Math.round(G.waluta.podatki * 100)}% podatków kraju co turę, dopóki masz ${G.waluta.min}% wpływów`,
      blad: (stan, n, k) => { const w = D(stan, k).wal; return w ? `Kraj używa już waluty: ${naz(stan, w.n)}.` : null; }, zrob: (stan, n, k) => { WP.kraj(stan, k).wal = { n }; } },
    korytarz: { nazwa: 'Korytarz handlowy', ikona: '🛤️', grupa: 'gospodarka', prog: 25, koszt: 36, zysk: 5, przerwa: 5, pomoc: true, opis: `kolej przez ${G.korytarz.kraje} sąsiednie kraje: wpływy w każdym i +${W.lb(G.korytarz.stale)}% co turę`,
      info: (stan, n, k) => trasa(stan, n, k).slice(1).map(x => naz(stan, x)).join(', '),
      blad: (stan, n, k) => ((D(stan, k).kor || {})[n] ? 'Twój korytarz już tędy biegnie.' : trasa(stan, n, k).length < 2 ? 'Brak sąsiedniego kraju na trasie.' : null),
      zrob: (stan, n, k) => { const t = trasa(stan, n, k); for (const x of t) { const K = WP.kraj(stan, x); K.kor = K.kor || {}; K.kor[n] = 1; if (x !== k) WP.zmien(stan, x, n, 5); } return `Trasa: ${t.map(x => naz(stan, x)).join(' – ')}.`; } },
    wylacznosc: { nazwa: 'Wyłączność na surowce', ikona: '🔐', grupa: 'gospodarka', prog: 50, koszt: 22, zysk: 2, przerwa: 4, opis: `przez ${G.wylacznosc} tur nikt inny nie podpisze tu kontraktu ani nie kupi kopalni`,
      blad: (stan, n, k) => { const w = D(stan, k).wyl; return w && w.do > stan.runda ? `Wyłączność ma już: ${naz(stan, w.n)}.` : null; }, zrob: (stan, n, k) => { WP.kraj(stan, k).wyl = { n, do: stan.runda + G.wylacznosc }; } },
    sse: { nazwa: 'Specjalna strefa ekonomiczna', ikona: '🏗️', grupa: 'gospodarka', prog: 25, koszt: 34, zysk: 5, przerwa: 6, pomoc: true, opis: `co turę ${Math.round(G.sse.podatki * 100)}% podatków kraju i ${Z.kasa(G.sse.firma)} za każdą twoją firmę`,
      blad: (stan, n, k) => { const s = D(stan, k).sse; return s ? `Strefę prowadzi już: ${naz(stan, s.n)}.` : null; }, zrob: (stan, n, k) => { WP.kraj(stan, k).sse = { n }; } },
    cenowa: { nazwa: 'Wojna cenowa', ikona: '📉', grupa: 'gospodarka', prog: 10, koszt: 14, zysk: 2, przerwa: 3, rywal: true, wrogie: true, opis: `rywal −${G.cenowa.strata}% wpływów, ${Math.round(G.cenowa.firma * 100)}% szans, że zamknie firmę`,
      blad: (stan, n, k, a) => (WP.rywal(stan, n, k, a) ? null : 'Nie ma tu rywala.'),
      zrob: (stan, n, k, a) => { const r = WP.rywal(stan, n, k, a), f = firmy(stan, r, k); WP.zmien(stan, k, r, -G.cenowa.strata); urazRywala(stan, n, r, 4); const z = f.length && los(stan) < G.cenowa.firma; if (z) zabierz(stan, r, k, 0.5, 1); WP.oglos(stan, `🌐 Wojna cenowa: ${naz(stan, n)} wypiera z rynku (${naz(stan, k)}): ${naz(stan, r)}${z ? ', które zamyka firmę' : ''}.`, k, n, r); return `${naz(stan, r)} −${G.cenowa.strata}%${z ? ', zamyka firmę' : ''}.`; } },
    nacjonalizacja: { nazwa: 'Namów do nacjonalizacji', ikona: '🏛️', grupa: 'gospodarka', prog: 25, koszt: 18, zysk: 1, przerwa: 5, rywal: true, wrogie: true, opis: `kraj w następnej turze zabiera firmy i kopalnie rywala; rywal dostaje ostrzeżenie i ${Math.round(G.nacjonalizacja.zwrot * 100)}% wartości`,
      blad: (stan, n, k, a) => { const r = WP.rywal(stan, n, k, a); return D(stan, k).nacj ? 'Nacjonalizacja jest już przygotowywana.' : !r ? 'Nie ma tu rywala.' : firmy(stan, r, k).length + kopalnie(stan, r, k).length ? null : `${naz(stan, r)} nie ma tu firm ani kopalni.`; },
      zrob: (stan, n, k, a) => { const r = WP.rywal(stan, n, k, a); WP.kraj(stan, k).nacj = { n, cel: r, do: stan.runda + 1 }; urazRywala(stan, n, r, 6); WP.oglos(stan, `🌐 ⚠ ${naz(stan, k)} zapowiada nacjonalizację firm i kopalni: ${naz(stan, r)}.`, k, n, r); } },
    obronaFirm: { nazwa: 'Zatrzymaj nacjonalizację', ikona: '🛑', grupa: 'gospodarka', prog: 0, koszt: 12, zysk: 0, przerwa: 1, osobno: true, bezLimitu: true, bezNacisku: true, opis: 'odszkodowanie dla kraju, firmy zostają',
      blad: (stan, n, k) => ((D(stan, k).nacj || {}).cel === n ? null : 'Nic nie grozi twoim firmom.'), zrob: (stan, n, k) => { delete WP.kraj(stan, k).nacj; } },
    naglosnij: { nazwa: 'Nagłośnij aferę', ikona: '📰', grupa: 'polityka', prog: 0, koszt: 5, zysk: G.afera.zysk, przerwa: 1, osobno: true, bezLimitu: true, bezNacisku: true, opis: `właściciel firmy −${G.afera.strata}% wpływów`,
      blad: (stan, n, k) => { const a = D(stan, k).afera; return !a ? 'Nie ma tu afery.' : a.n === n ? 'To afera twojej firmy.' : null; },
      zrob: (stan, n, k) => { const K = WP.kraj(stan, k), r = K.afera.n; delete K.afera; WP.zmien(stan, k, r, -G.afera.strata); urazRywala(stan, n, r, 3); WP.oglos(stan, `🌐 Afera firmy (${naz(stan, k)}): ${naz(stan, r)} traci wpływy, nagłośnił ją rywal: ${naz(stan, n)}.`, k, n, r); } },
    wycisz: { nazwa: 'Wycisz aferę', ikona: '🤫', grupa: 'polityka', prog: 0, koszt: 7, zysk: 0, przerwa: 1, osobno: true, bezLimitu: true, bezNacisku: true, opis: 'rywale nie zdążą jej nagłośnić',
      blad: (stan, n, k) => ((D(stan, k).afera || {}).n === n ? null : 'Twoje firmy nie mają tu afery.'), zrob: (stan, n, k) => { delete WP.kraj(stan, k).afera; } }
  });
  function paliwo(stan, n) { const S = stan.narody[n].sur; return ['ropa', 'gaz', 'wegiel'].filter(s => S[s] >= G.paliwa.ile).sort((a, b) => S[b] - S[a])[0] || null; }
  // trasa korytarza: kraj i kolejno sąsiedzi, w których mocarstwo ma najwięcej wpływów
  function trasa(stan, n, k) {
    const t = [k];
    while (t.length < G.korytarz.kraje) {
      const x = WP.maleSasiednie(stan, t[t.length - 1]).filter(y => !t.includes(y) && !(D(stan, y).kor || {})[n] && !Z.wWojnie(stan, n, y)).sort((a, b) => Z.wplyw(stan, b, n) - Z.wplyw(stan, a, n) || (a < b ? -1 : 1))[0];
      if (!x) break;
      t.push(x);
    }
    return t;
  }
  WP.trasa = trasa;

  // ---- Stałe wpływy, mnożniki, dochody ------------------------------------------------------------
  const umowa = (pole, nazwa, ile) => WP.stale.push((stan, k, n) => ((D(stan, k)[pole] || {}).n === n ? [nazwa, ile] : null));
  umowa('port', 'Przejęty port', 0.8); umowa('pal', 'Dostawy paliw', G.paliwa.stale); umowa('wal', 'Wspólna waluta', G.waluta.stale); umowa('sse', 'Specjalna strefa', G.sse.stale);
  WP.stale.push((stan, k, n) => ((D(stan, k).kor || {})[n] ? ['Korytarz handlowy', G.korytarz.stale] : null));
  WP.mnozniki.push((stan, n, k) => { const p = D(stan, k).pal; return p ? (p.n === n ? ['zależność od twoich paliw', G.paliwa.moje] : [`paliwa: ${naz(stan, p.n)}`, G.paliwa.inni]) : null; });
  Z.rynekZbytu = (stan, n) => (stan.wp && Z.mocarstwo(stan, n) ? Math.min(G.zbyt.max, Z.strefa(stan, n).length * G.zbyt.kraj) : 0);
  Z.haki.mnoznikPodatkow.push(Z.rynekZbytu);
  Z.dochodyWplywow = function (stan, n) {
    const w = [];
    if (stan.wp && Z.mocarstwo(stan, n)) for (const [k, K] of Object.entries(stan.wp.k)) {
      if (K.wal && K.wal.n === n) w.push({ k, co: 'waluta', ile: zaokr((K.nt || 0) * G.waluta.podatki) });
      if (K.sse && K.sse.n === n) w.push({ k, co: 'strefa ekonomiczna', ile: zaokr((K.nt || 0) * G.sse.podatki + G.sse.firma * firmy(stan, n, k).filter(i => !(i.za > 0)).length) });
    }
    return w;
  };
  Z.haki.dochod.push((stan, n) => Z.dochodyWplywow(stan, n).reduce((a, x) => a + x.ile, 0));
  const wylacznosc = (stan, n, k) => { const w = D(stan, k).wyl; return w && w.n !== n && w.do > stan.runda ? w : null; };
  Z.haki.cenaKontraktu.push((stan, n, od, s, czarny) => { const w = !czarny && wylacznosc(stan, n, od); return w ? { m: 1, odmowa: `wyłączność ma ${naz(stan, w.n)}` } : null; });
  Z.haki.kopalnia.push((stan, n, cel) => { const w = wylacznosc(stan, n, cel); return w ? `${naz(stan, cel)}: wyłączność na surowce ma ${naz(stan, w.n)}.` : null; });

  // ---- Przetargi z ukrytymi ofertami --------------------------------------------------------------------
  Z.przetargi = stan => ((stan.wp || {}).przetargi || []).filter(p => stan.narody[p.k].zyje);
  W.AKCJE.przetarg = function (stan, n, a, N) {
    const p = Z.przetargi(stan).find(x => String(x.id) === String(a.id)), ile = zaokr(+a.kwota);
    if (!p || !Z.mocarstwo(stan, n)) return { ok: false, blad: 'Nie ma takiego przetargu.' };
    if (p.tylko && !p.tylko.includes(n)) return { ok: false, blad: 'Kraj czeka tylko na oferty dwóch najsilniejszych mocarstw.' };
    if (p.oferty[n]) return { ok: false, blad: 'Twoja oferta jest już złożona.' };
    if (Z.wWojnie(stan, n, p.k)) return { ok: false, blad: 'Trwa wojna z tym krajem.' };
    if (!(ile >= G.przetarg.min)) return { ok: false, blad: `Najmniejsza oferta to ${Z.kasa(G.przetarg.min)}.` };
    if (N.skarb < ile) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(ile)}).` };
    N.skarb = zaokr(N.skarb - ile); p.oferty[n] = ile;
    return { ok: true, tekst: `Oferta złożona: ${Z.kasa(ile)} (${naz(stan, p.k)}). ${p.tylko ? 'Kraj zatrzyma pieniądze obu stron.' : 'Przegrani dostają pieniądze z powrotem.'}` };
  };
  function rozstrzygnijPrzetarg(stan, p) {
    const l = Object.entries(p.oferty).filter(([n]) => stan.narody[n].zyje).map(([n, ile]) => ({ n, ile, w: ile * (1 + Z.wplyw(stan, p.k, n) / 200) })).sort((a, b) => b.w - a.w || (a.n < b.n ? -1 : 1));
    if (p.tylko) {   // licytacja dwóch rywali: kraj bierze pieniądze od obu, a kto nic nie dał, też traci
      const Lc = R.polityka.licytacja, zyje = p.tylko.filter(n => stan.narody[n].zyje), z = l[0] && l[0].n;
      if (!Z.malyKraj(stan, p.k) || zyje.length < 2) { for (const x of l) stan.narody[x.n].skarb = zaokr(stan.narody[x.n].skarb + x.ile); return; }
      stan.narody[p.k].skarb = zaokr(stan.narody[p.k].skarb + l.reduce((a, x) => a + x.ile, 0));
      for (const n of zyje) if (n !== z) WP.zmien(stan, p.k, n, z ? -Lc.strata : -Lc.nikt);
      if (z) WP.zmien(stan, p.k, z, Lc.wygrana);
      WP.oglos(stan, z ? `🌐 Licytacja (${naz(stan, p.k)}): ${naz(stan, z)} daje więcej (+${Lc.wygrana}%), ${naz(stan, zyje.find(n => n !== z))} −${Lc.strata}%.` : `🌐 Licytacja (${naz(stan, p.k)}): nikt nic nie dał, oboje −${Lc.nikt}%.`, p.k, ...zyje);
      return;
    }
    if (!l.length) return;
    for (const x of l.slice(1)) stan.narody[x.n].skarb = zaokr(stan.narody[x.n].skarb + x.ile);
    const z = l[0].n;
    if (!Z.malyKraj(stan, p.k)) { stan.narody[z].skarb = zaokr(stan.narody[z].skarb + l[0].ile); return; }
    stan.narody[p.k].skarb = zaokr(stan.narody[p.k].skarb + l[0].ile / 2);
    const firma = !p.konf && miejsceNaFirme(stan, z, p.k), wpl = p.konf ? R.swiat.konferencja.wplywy : G.przetarg.wplywy;   // konf = konferencja światowa (etap 6)
    WP.zmien(stan, p.k, z, wpl); if (firma) nowaFirma(stan, z, p.k, l[0].ile);
    WP.oglos(stan, `🌐 ${p.konf ? 'Konferencja' : 'Przetarg'} (${naz(stan, p.k)}): wygrywa ${naz(stan, z)} (+${wpl}% wpływów${firma ? ' i firma' : ''}).`, p.k, ...l.map(x => x.n));
  }

  // ---- Koniec rundy -----------------------------------------------------------------------------------------
  WP.runda.push((stan, male, moc) => {
    for (const k of male) {
      const K = WP.kraj(stan, k), C = stan.narody[k];
      for (const pole of ['dlug', 'port', 'pal', 'wal', 'wyl', 'sse', 'nacj', 'afera']) if (K[pole] && (!moc.includes(K[pole].n) || Z.wWojnie(stan, K[pole].n, k) || (['pal', 'wyl', 'afera'].includes(pole) && K[pole].do <= stan.runda))) delete K[pole];
      if (K.kor) { for (const n of Object.keys(K.kor)) if (!moc.includes(n) || Z.wWojnie(stan, n, k)) delete K.kor[n]; if (!Object.keys(K.kor).length) delete K.kor; }
      if (K.wal && Z.wplyw(stan, k, K.wal.n) < G.waluta.min) { WP.oglos(stan, `🌐 ${C.nazwa} rezygnuje ze wspólnej waluty: ${naz(stan, K.wal.n)}.`, k, K.wal.n); delete K.wal; }
      if (K.dlug && K.dlug.do <= stan.runda) {
        const { n, ile } = K.dlug, zwrot = zaokr(ile * (1 + G.pozyczka.odsetki)); delete K.dlug;
        if (los(stan) < G.pozyczka.splata) { stan.narody[n].skarb = zaokr(stan.narody[n].skarb + zwrot); C.skarb = Math.max(0, zaokr(C.skarb - zwrot)); WP.oglos(stan, `🌐 ${C.nazwa} spłaca pożyczkę: ${naz(stan, n)} dostaje ${Z.kasa(zwrot)}.`, k, n); }
        else {
          const m = miejsceNaKopalnie(stan, n, k) && Z.miejscaKopalni(stan, k).filter(x => x.wolne > 0)[0]; let co = 'port';
          if (m) { co = 'kopalnię'; (stan.kopZag = stan.kopZag || []).push({ id: stan.nastepneId++, od: n, w: k, t: m.t, s: m.s, za: 0, wl: ile }); } else K.port = { n };
          WP.zmien(stan, k, n, G.pozyczka.zastaw); WP.oglos(stan, `🌐 ${C.nazwa} nie spłaca pożyczki. ${naz(stan, n)} przejmuje ${co} (+${G.pozyczka.zastaw}% wpływów).`, k, n);
        }
      }
      if (K.nacj && K.nacj.do <= stan.runda) {
        const r = K.nacj.cel; delete K.nacj;
        if (stan.narody[r].zyje && firmy(stan, r, k).length + kopalnie(stan, r, k).length) { const kasa = zabierz(stan, r, k, G.nacjonalizacja.zwrot); WP.zmien(stan, k, r, -G.nacjonalizacja.strata); WP.oglos(stan, `🌐 ⚠ ${C.nazwa} nacjonalizuje firmy i kopalnie. ${naz(stan, r)} dostaje ${Z.kasa(kasa)} odszkodowania.`, k, r); }
      }
      if (!K.afera) for (const n of new Set((stan.inwestycje || []).filter(i => i.w === k && moc.includes(i.od)).map(i => i.od))) if (los(stan) < G.afera.szansa * firmy(stan, n, k).length) { K.afera = { n, do: stan.runda + G.afera.czas }; WP.oglos(stan, `🌐 ⚠ Afera firmy: ${naz(stan, n)}, kraj: ${C.nazwa}. Rywale mogą ją nagłośnić.`, k, n); break; }
    }
    const Pr = stan.wp.przetargi = stan.wp.przetargi || [];
    for (const p of Pr.filter(p => p.do <= stan.runda)) rozstrzygnijPrzetarg(stan, p);
    stan.wp.przetargi = Pr.filter(p => p.do > stan.runda && Z.malyKraj(stan, p.k));
    if (stan.runda >= 3 && los(stan) < G.przetarg.szansa && stan.wp.przetargi.filter(p => !p.tylko && !p.konf).length < 2) {
      const l = male.filter(k => !Z.patroni(stan, k).length && !stan.wp.przetargi.some(p => p.k === k)), k = l.length && wybierz(stan, l);
      if (k) { stan.wp.przetargi.push({ id: stan.nastepneId++, k, do: stan.runda + G.przetarg.czas, oferty: {} }); wpis(stan, `🌐 Przetarg: ${naz(stan, k)}. Oferty przez ${G.przetarg.czas} tury.`, 'dyplomacja', [k, ...moc]); }
    }
  });

  // ---- Komputer --------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A) => {
    const waga = { waluta: 4, sse: 2.8, wylacznosc: 4, korytarz: 2.6, pozyczka: 2, wykupDlugu: 1.4, paliwa: 0.9 };
    A.ocenyAkcji.push((stan, n, k, co, w) => {
      if (co === 'cenowa' || co === 'nacjonalizacja') { const r = WP.rywal(stan, n, k); return !r || Z.wSojuszu(stan, n, r) ? 0 : w * (co === 'cenowa' ? 2.6 : 14) * (Z.wplyw(stan, k, r) >= 20 ? 1.2 : 0.5); }
      return waga[co] ? w * waga[co] : w;
    });
    A.dodatkowe.push((stan, n, N, kasa, cele) => {
      let wydane = 0; const rob = (co, k) => { const c = Z.cenaWplywu(stan, n, k, co, {}); if (wydane + c <= kasa * 0.5 && Z.akcja(stan, n, { typ: 'wplyw', co, cel: k }).ok) wydane += c; };
      for (const [k, K] of Object.entries((stan.wp || { k: {} }).k)) {
        if (K.nacj && K.nacj.cel === n && A.gust(stan, n, k + 'n' + stan.runda) < 0.7) rob('obronaFirm', k);
        if (K.afera && Z.malyKraj(stan, k)) { if (K.afera.n === n) { if (A.gust(stan, n, k + 'w' + stan.runda) < 0.5) rob('wycisz', k); } else if (!Z.wSojuszu(stan, n, K.afera.n) && Z.wplyw(stan, k, n) >= 5 && A.gust(stan, n, k + 'g' + stan.runda) < 0.4) rob('naglosnij', k); }
      }
      for (const p of Z.przetargi(stan)) if (!p.oferty[n] && (p.tylko ? p.tylko.includes(n) : cele.some(x => x.k === p.k) || A.gust(stan, n, p.k + p.id) < 0.25)) {
        const ile = Math.round((kasa - wydane) * (0.2 + 0.35 * A.gust(stan, n, 'oferta' + p.id)));
        if (ile >= G.przetarg.min && Z.akcja(stan, n, { typ: 'przetarg', id: p.id, kwota: ile }).ok) wydane += ile;
      }
      return wydane;
    });
  });

  // ---- Okna -----------------------------------------------------------------------------------------------------------
  (global.OknoWplywowDodatki = global.OknoWplywowDodatki || []).push(WO => {
    const { UI, esc, narod, kasa } = WO.P;
    const wiersz = p => { const s = UI.stan, Lc = R.polityka && R.polityka.licytacja, moja = p.oferty[UI.ja], N = narod(UI.ja), pod = Math.max(G.przetarg.min, Math.min(Math.round(N.skarb / 3), 60)); return `<div class="wp-zdarzenie wp-form"><span class="wp-ikona">📑</span><span><b>${p.tylko ? 'Licytacja' : p.konf ? 'Konferencja światowa' : 'Przetarg'}: ${esc(narod(p.k).nazwa)}</b><small class="wyciszony">rozstrzygnięcie za ${p.do - s.runda} ${W.tur(p.do - s.runda)} · ${p.tylko ? `${p.tylko.map(n => esc(narod(n).nazwa)).join(' – ')} · +${Lc.wygrana}% albo −${Lc.strata}%` : p.konf ? `+${R.swiat.konferencja.wplywy}%` : `+${G.przetarg.wplywy}% i firma`}</small></span>${p.tylko && !p.tylko.includes(UI.ja) ? '' : moja ? `<span>twoja oferta <b>${kasa(moja)}</b></span>` : `<label class="wp-pole"><input type="number" data-pole="kwota" min="${G.przetarg.min}" step="1" value="${pod}" aria-label="Oferta (×10 mln $)"> ×10 mln $</label><button class="maly glowny" data-wp='${WO.pom.json({ typ: 'przetarg', id: p.id })}'>Złóż ofertę</button>`}<button class="maly" data-kraj="${p.k}">${esc(narod(p.k).nazwa)}</button></div>`; };
    WO.sekcje.push({ przed: true, html: k => {
      const s = UI.stan, K = WP.dane(s, k), t = d => `${d - s.runda} ${W.tur(d - s.runda)}`, kto = n => `<b class="${n === UI.ja ? 'zloty' : ''}">${esc(narod(n).nazwa)}</b>`;
      const l = [K.dlug && `🏦 dług ${kasa(K.dlug.ile)}: ${kto(K.dlug.n)}, spłata za ${t(K.dlug.do)}`, K.port && `⚓ port: ${kto(K.port.n)}`, K.pal && `⛽ paliwa: ${kto(K.pal.n)}, ${t(K.pal.do)}`, K.wal && `💱 waluta: ${kto(K.wal.n)}`, K.sse && `🏗️ strefa ekonomiczna: ${kto(K.sse.n)}`,
        K.wyl && K.wyl.do > s.runda && `🔐 wyłączność: ${kto(K.wyl.n)}, ${t(K.wyl.do)}`, K.kor && `🛤️ korytarz: ${Object.keys(K.kor).map(kto).join(', ')}`].filter(Boolean);
      return (l.length ? `<div class="wp-cechy">${l.map(x => `<span>${x}</span>`).join('')}</div>` : '')
        + (K.nacj ? `<div class="wp-zdarzenie"><span class="wp-ikona">🏛️</span><span><b>Nacjonalizacja w następnej turze: ${esc(narod(K.nacj.cel).nazwa)}</b></span>${K.nacj.cel === UI.ja ? WO.karta(k, 'obronaFirm') : ''}</div>` : '')
        + (K.afera ? `<div class="wp-zdarzenie"><span class="wp-ikona">📰</span><span><b>Afera firmy: ${esc(narod(K.afera.n).nazwa)}</b></span>${WO.karta(k, K.afera.n === UI.ja ? 'wycisz' : 'naglosnij')}</div>` : '')
        + Z.przetargi(s).filter(p => p.k === k).map(wiersz).join(''); } });
    WO.zakladki.push({ id: 'przetargi', nazwa: 'Przetargi', licznik: () => Z.przetargi(UI.stan).filter(p => !p.oferty[UI.ja] && (!p.tylko || p.tylko.includes(UI.ja))).length, html: () => Z.przetargi(UI.stan).map(wiersz).join('') || '<div class="wyciszony">Brak przetargów.</div>' });
    WO.znaczkiKraju.push(k => { const K = WP.dane(UI.stan, k); return (K.nacj && K.nacj.cel === UI.ja ? '🏛️' : '') + (K.afera ? '📰' : ''); });
  });
})(typeof window !== 'undefined' ? window : globalThis);
