// ============================================================================
//  MOCARSTWA – walka o wpływy, etap 2: życie mniejszych krajów
//  charakter, przywódca, wybory i dwa obozy (miasto / wieś), prośby, kryzysy, katastrofy, nacisk i bunt, ruch neutralnych, pamięć kraju
//  Stan kraju (w stan.wp.k[kraj]): prz = cecha przywódcy, sprz = komu sprzyja, wyb = tura wyborów, glosy = wsparcie partii,
//        zd = trwające wydarzenie { typ, do, kto: [...] }, nac = nacisk 0–100, pam = pamięć o mocarstwach −10…10. stan.wp.ruch = ruchy neutralnych
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, R = Z.ZASADY.wplywy, { zaokr, ogr, wpis, los, wybierz } = W;
  Object.assign(R, {
    wybory: { co: 12, kampania: 3, wygrana: 12, glosZaWplywy: 0.5 },   // co ile tur, ile tur wcześniej można wspierać partie, wpływy za wygraną
    zdarzenia: { naKraje: 28, czas: 2, prosba: 8, kryzys: 2, katastrofa: [12, 6, 3] },
    nacisk: { dzialanie: 7, wrogie: 12, spada: 5, bunt: 60, szansa: 0.2, strata: 0.4, obce: 60 },   // bunt: nacisk ≥ 60 i co najmniej 60% obcych wpływów
    ruch: { kraje: 4, nacisk: 40, czas: 8, razy: 0.75 },
    pamiec: { max: 10, zaPunkt: 0.03, co: 6 }
  });
  WP.CHARAKTERY = {
    pieniadze: { nazwa: 'ceni pieniądze', ikona: '💰', grupy: { gospodarka: 1.25, wojsko: 0.85 } },
    bron:      { nazwa: 'ceni broń', ikona: '🎖️', grupy: { wojsko: 1.35, polityka: 0.85 } },
    nauka:     { nazwa: 'ceni naukę i kulturę', ikona: '🎓', grupy: { polityka: 1.2 }, akcje: { szkola: 1.4, studia: 1.4 } },
    wolnosc:   { nazwa: 'ceni niezależność', ikona: '🕊️', grupy: { gospodarka: 0.9, wojsko: 0.7, tajne: 0.8 }, nacisk: 1.4 }
  };
  WP.PRZYWODCY = {
    chciwy:     { nazwa: 'chciwy', opis: 'działania tańsze o 20%', cena: 0.8 },
    dumny:      { nazwa: 'dumny', opis: 'wpływy ×0,85, nacisk ×1,3', razy: 0.85, nacisk: 1.3 },
    przekupny:  { nazwa: 'przekupny', opis: 'działania tajne ×1,3', grupy: { tajne: 1.3 } },
    reformator: { nazwa: 'reformator', opis: 'działania gospodarcze ×1,2', grupy: { gospodarka: 1.2 } },
    wojskowy:   { nazwa: 'wojskowy', opis: 'działania wojskowe ×1,25', grupy: { wojsko: 1.25 } },
    ostrozny:   { nazwa: 'ostrożny', opis: 'nacisk ×0,7', nacisk: 0.7 }
  };
  // stałe cechy kraju zależą tylko od gry i kraju – nie trzeba ich zapisywać
  const skrot = (stan, k, co) => { let h = (stan.ziarno || 1) >>> 0; for (const c of co + k) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return (h ^ (h >>> 15)) >>> 0; };
  const D = WP.dane;
  WP.skrot = skrot;
  Z.charakter = (stan, k) => Object.keys(WP.CHARAKTERY)[skrot(stan, k, 'ch') % 4];
  Z.przywodca = (stan, k) => D(stan, k).prz || Object.keys(WP.PRZYWODCY)[skrot(stan, k, 'prz') % 6];
  Z.obozMiasto = (stan, k) => 35 + skrot(stan, k, 'ob') % 31;   // ile % kraju to obóz miejski (35–65), reszta to wieś
  Z.wyboryKraju = (stan, k) => D(stan, k).wyb || 5 + skrot(stan, k, 'wyb') % R.wybory.co;
  Z.doWyborow = (stan, k) => Z.wyboryKraju(stan, k) - stan.runda;
  Z.nacisk = (stan, k) => D(stan, k).nac || 0;
  Z.pamiec = (stan, k, n) => (D(stan, k).pam || {})[n] || 0;
  Z.zdarzenieKraju = (stan, k) => { const z = D(stan, k).zd; return z && z.do >= stan.runda ? z : null; };
  Z.ruchNeutralnych = (stan, k) => ((stan.wp || {}).ruch || []).find(x => x.do >= stan.runda && x.kraje.includes(k)) || null;
  const zapamietaj = WP.zapamietaj = function (stan, k, n, ile) {
    if (!Z.malyKraj(stan, k)) return;
    const K = WP.kraj(stan, k); K.pam = K.pam || {};
    K.pam[n] = ogr(zaokr((K.pam[n] || 0) + ile, 100), -R.pamiec.max, R.pamiec.max); if (!K.pam[n]) delete K.pam[n];
  };
  const naciskaj = WP.naciskaj = function (stan, k, ile) {
    const K = WP.kraj(stan, k), m = (WP.CHARAKTERY[Z.charakter(stan, k)].nacisk || 1) * (WP.PRZYWODCY[Z.przywodca(stan, k)].nacisk || 1);
    K.nac = ogr(zaokr((K.nac || 0) + ile * (ile > 0 ? m : 1)), 0, 100); if (!K.nac) delete K.nac;
  };
  const nowyPrzywodca = WP.nowyPrzywodca = function (stan, k, sprzyja) {
    const K = WP.kraj(stan, k), byl = Z.przywodca(stan, k);
    K.prz = wybierz(stan, Object.keys(WP.PRZYWODCY).filter(x => x !== byl));
    if (sprzyja) K.sprz = sprzyja; else delete K.sprz;
    for (const f of WP.poZmianieWladzy) f(stan, k, sprzyja);
  };
  WP.naciskRazy = [];        // czynniki nacisku z działań: (stan, n, k) → mnożnik
  WP.poZmianieWladzy = [];   // kolejne etapy: porwani doradcy, zerwane umowy

  // ---- Mnożniki zysku i ceny ----------------------------------------------------------
  WP.mnozniki.push((stan, n, k, A, co) => { const C = WP.CHARAKTERY[Z.charakter(stan, k)]; return [`kraj ${C.nazwa}`, (C.akcje || {})[co] || C.grupy[A.grupa] || 1]; });
  WP.mnozniki.push((stan, n, k, A) => { const P = WP.PRZYWODCY[Z.przywodca(stan, k)]; return [`przywódca ${P.nazwa}`, (P.razy || 1) * ((P.grupy || {})[A.grupa] || 1)]; });
  WP.mnozniki.push((stan, n, k) => (D(stan, k).sprz === n ? ['przywódca ci sprzyja', 1.2] : null));
  WP.mnozniki.push((stan, n, k) => { const p = Z.pamiec(stan, k, n); return p ? [p > 0 ? 'pamięć o pomocy' : 'pamięć o krzywdach', 1 + p * R.pamiec.zaPunkt] : null; });
  WP.mnozniki.push((stan, n, k, A) => { const z = Z.zdarzenieKraju(stan, k); return z && z.typ === 'kryzys' && (A.pomoc || A.grupa === 'wojsko') ? ['kryzys w kraju', R.zdarzenia.kryzys] : null; });
  WP.mnozniki.push((stan, n, k) => (Z.ruchNeutralnych(stan, k) ? ['ruch neutralnych', R.ruch.razy] : null));
  WP.cenyExtra.push((stan, n, k) => WP.PRZYWODCY[Z.przywodca(stan, k)].cena || 1);
  WP.poDzialaniu.push((stan, n, k, A, co, zmiana) => {
    if (A.pomoc) zapamietaj(stan, k, n, 0.5);
    const razy = WP.naciskRazy.reduce((a, f) => a * f(stan, n, k), 1);
    if (A.wrogie) naciskaj(stan, k, R.nacisk.wrogie * razy); else if (!A.bezNacisku && Z.wplyw(stan, k, n) >= 25) naciskaj(stan, k, R.nacisk.dzialanie * razy);
  });

  // ---- Wybory: dwa obozy, wsparcie partii -------------------------------------------------
  const partia = (oboz, nazwa, ikona) => ({ nazwa, ikona, grupa: 'polityka', prog: 0, koszt: 9, zysk: 1.5, przerwa: 1, skala: true, opis: `przed wyborami; głosy obozu dostaje ten, kto wsparł go najmocniej`,
    blad: (stan, n, k) => { const t = Z.doWyborow(stan, k); return t > R.wybory.kampania || t < 0 ? `Wybory za ${t} ${W.tur(t)}, kampania trwa ${R.wybory.kampania} tury.` : null; },
    ukryta: (stan, n, k) => Z.doWyborow(stan, k) > R.wybory.kampania,
    info: (stan, n, k) => `${oboz === 'm' ? Z.obozMiasto(stan, k) : 100 - Z.obozMiasto(stan, k)}% głosów`,
    zrob: (stan, n, k, a) => { const K = WP.kraj(stan, k), g = K.glosy = K.glosy || {}; g[n] = g[n] || { m: 0, w: 0 }; g[n][oboz] = zaokr(g[n][oboz] + R.skala.zysk[[1, 2, 3].includes(+a.skala) ? +a.skala : 1]); } });
  W.tur = t => (t === 1 ? 'turę' : t >= 2 && t <= 4 ? 'tury' : 'tur');
  WP.akcje.partiaMiasto = partia('m', 'Wsparcie partii miejskiej', '🏙️');
  WP.akcje.partiaWies = partia('w', 'Wsparcie partii wiejskiej', '🌾');
  // przewidywany podział głosów: obóz bierze najmocniejszy sponsor, a obecne wpływy dodają połowę swojej wartości
  Z.sondaz = function (stan, k) {
    const g = D(stan, k).glosy || {}, w = {}, miasto = Z.obozMiasto(stan, k);
    for (const [o, ile] of [['m', miasto], ['w', 100 - miasto]]) {
      const suma = Object.values(g).reduce((a, x) => a + x[o], 0);
      if (suma) for (const n in g) w[n] = (w[n] || 0) + ile * g[n][o] / suma;
    }
    for (const n in g) w[n] += Z.wplyw(stan, k, n) * R.wybory.glosZaWplywy;
    return Object.entries(w).filter(x => x[1] > 0).map(([n, ile]) => ({ n, ile })).sort((a, b) => b.ile - a.ile || (a.n < b.n ? -1 : 1));
  };
  function wybory(stan, k) {
    const K = WP.kraj(stan, k), s = Z.sondaz(stan, k).map(x => ({ n: x.n, ile: x.ile * (0.8 + 0.4 * los(stan)) })).sort((a, b) => b.ile - a.ile), kto = s[0] && s[0].n;
    K.wyb = stan.runda + R.wybory.co; delete K.glosy;
    nowyPrzywodca(stan, k, kto);
    if (kto) { WP.zmien(stan, k, kto, R.wybory.wygrana); stan.narody[kto].licz.wybory = (stan.narody[kto].licz.wybory || 0) + 1; }
    WP.oglos(stan, `🌐 Wybory: ${stan.narody[k].nazwa}. ${kto ? `Wygrywa partia, którą wspiera: ${stan.narody[kto].nazwa} (+${R.wybory.wygrana}% wpływów).` : 'Wygrywa partia niezależna.'} Przywódca: ${WP.PRZYWODCY[K.prz].nazwa}.`, k, ...s.map(x => x.n));
  }

  // ---- Wydarzenia: prośba, kryzys, katastrofa --------------------------------------------------
  const PROSBY = ['pieniadze', 'surowiec', 'bron'];
  WP.akcje.prosba = { nazwa: 'Spełnij prośbę', ikona: '🙏', grupa: 'gospodarka', prog: 0, osobno: true, bezLimitu: true, bezNacisku: true, pomoc: true, zysk: R.zdarzenia.prosba, opis: 'kto pierwszy pomoże, dostaje wpływy',
    info: (stan, n, k) => { const z = Z.zdarzenieKraju(stan, k); return z && z.o === 'surowiec' ? Z.ilosc(z.s, z.ile) : ''; },
    koszt: (stan, n, k) => { const z = Z.zdarzenieKraju(stan, k); return !z || z.typ !== 'prosba' || z.o === 'surowiec' ? 0 : z.o === 'bron' ? 12 : 9; },
    blad: (stan, n, k) => { const z = Z.zdarzenieKraju(stan, k); return !z || z.typ !== 'prosba' ? 'Ten kraj o nic teraz nie prosi.' : z.o === 'surowiec' && (stan.narody[n].sur[z.s] || 0) < z.ile ? `Za mało surowca (${Z.SUROWCE[z.s].nazwa}).` : null; },
    zrob: (stan, n, k, a, N, C) => { const z = Z.zdarzenieKraju(stan, k); if (z.o === 'surowiec') { N.sur[z.s] -= z.ile; W.dodajSurowiec(stan, k, z.s, z.ile); } if (z.o === 'bron') W.dodajUlamek(C, 'wojsko', 0.5); delete WP.kraj(stan, k).zd; zapamietaj(stan, k, n, 1.5); } };
  WP.akcje.ratunek = { nazwa: 'Pomoc po katastrofie', ikona: '🚑', grupa: 'gospodarka', prog: 0, osobno: true, bezLimitu: true, bezNacisku: true, pomoc: true, koszt: 10, opis: `kolejno +${R.zdarzenia.katastrofa.join('%, +')}% wpływów`,
    zysk: (stan, n, k) => { const z = Z.zdarzenieKraju(stan, k); return (z && z.typ === 'katastrofa' && R.zdarzenia.katastrofa[z.kto.length]) || 0; },
    blad: (stan, n, k) => { const z = Z.zdarzenieKraju(stan, k); return !z || z.typ !== 'katastrofa' ? 'W tym kraju nie ma teraz katastrofy.' : z.kto.includes(n) ? 'Twoja pomoc już dotarła.' : z.kto.length >= 3 ? 'Kraj ma już dość pomocy.' : null; },
    zrob: (stan, n, k) => { Z.zdarzenieKraju(stan, k).kto.push(n); zapamietaj(stan, k, n, 2); } };
  Z.opisZdarzenia = function (stan, k) {
    const z = Z.zdarzenieKraju(stan, k);
    if (!z) return null;
    const N = stan.narody[k].nazwa;
    if (z.typ === 'prosba') return { ikona: '🙏', akcja: 'prosba', tekst: `${N} prosi o ${z.o === 'pieniadze' ? 'pieniądze' : z.o === 'bron' ? 'broń' : `surowiec: ${Z.SUROWCE[z.s].nazwa}, ${Z.ilosc(z.s, z.ile)}`}` };
    if (z.typ === 'katastrofa') return { ikona: '🚑', akcja: 'ratunek', tekst: `${N}: ${z.o}` };
    return { ikona: '🔥', akcja: null, tekst: `${N}: ${z.o}. Pomoc i wojsko dają ×${R.zdarzenia.kryzys} wpływów` };
  };
  const istotny = WP.istotny = (stan, n, k, sas) => Z.wplyw(stan, k, n) > 0 || (sas || Z.sasiedniNarody(stan, n)).includes(k);
  function noweZdarzenie(stan, k) {
    const K = WP.kraj(stan, k), x = los(stan), z = { od: stan.runda, do: stan.runda + R.zdarzenia.czas, kto: [] };
    if (x < 0.5) { z.typ = 'prosba'; z.o = wybierz(stan, PROSBY); if (z.o === 'surowiec') { z.s = wybierz(stan, ['wegiel', 'ropa', 'gaz', 'zelazo'].filter(s => Z.SUROWCE[s])); z.ile = 2; } }
    else if (x < 0.8) { z.typ = 'kryzys'; z.o = wybierz(stan, ['kryzys gospodarczy', 'fala strajków', 'spór na granicy', 'brak żywności']); }
    else { z.typ = 'katastrofa'; z.o = wybierz(stan, ['trzęsienie ziemi', 'powódź', 'susza', 'pożary']); }
    K.zd = z;
  }

  // ---- Koniec rundy -----------------------------------------------------------------------------
  WP.runda.push((stan, male, moc) => {
    for (const k of male) {
      const K = WP.kraj(stan, k);
      if (K.zd && K.zd.do <= stan.runda) delete K.zd;
      if (Z.doWyborow(stan, k) <= 0) wybory(stan, k);
      if (K.pam && stan.runda % R.pamiec.co === 0) for (const n of Object.keys(K.pam)) zapamietaj(stan, k, n, -Math.sign(K.pam[n]) * Math.min(1, Math.abs(K.pam[n])));
      // bunt przeciw obcym: traci ten, kto prowadzi (satelity buntują się po swojemu)
      const [l] = Z.wplywyKraju(stan, k), nac = K.nac || 0;
      if (l && nac >= R.nacisk.bunt && 100 - Z.niezaleznosc(stan, k) >= R.nacisk.obce && !Z.patroni(stan, k).length && los(stan) < R.nacisk.szansa) {
        const ile = zaokr(l.ile * R.nacisk.strata); WP.zmien(stan, k, l.n, -ile); delete K.nac;
        WP.oglos(stan, `🌐 ⚠ Bunt przeciw obcym: ${stan.narody[k].nazwa}. ${stan.narody[l.n].nazwa} traci ${W.lb(ile)}% wpływów.`, k, l.n);
      } else if (nac) naciskaj(stan, k, -R.nacisk.spada);
    }
    // ruch neutralnych: kilka krajów regionu pod silnym naciskiem broni się razem
    stan.wp.ruch = (stan.wp.ruch || []).filter(x => x.do > stan.runda);
    for (const r of Object.keys(Z.REGIONY)) {
      if (stan.wp.ruch.some(x => x.r === r)) continue;
      const l = male.filter(k => Z.nacisk(stan, k) >= R.ruch.nacisk && Z.region(stan, k) === r && !Z.patroni(stan, k).length);
      if (l.length < R.ruch.kraje) continue;
      stan.wp.ruch.push({ r, kraje: l, do: stan.runda + R.ruch.czas });
      wpis(stan, `🌐 Ruch neutralnych (${Z.REGIONY[r]}): ${l.map(k => stan.narody[k].nazwa).join(', ')}. Wpływy rosną tam wolniej.`, 'dyplomacja', [...l, ...moc]);
    }
    if (!stan.wp.ruch.length) delete stan.wp.ruch;
    // nowe wydarzenia: kilka na świecie, a każdy gracz ma co turę 1–2 z krajów, które go dotyczą
    if (stan.runda < 2) return;
    const wolne = male.filter(k => !stan.wp.k[k].zd);
    const dodaj = lista => { if (!lista.length) return; const k = wybierz(stan, lista); noweZdarzenie(stan, k); wolne.splice(wolne.indexOf(k), 1); };
    for (let i = Math.max(1, Math.round(male.length / R.zdarzenia.naKraje)); i > 0; i--) dodaj(wolne);
    for (const n of moc) if (stan.narody[n].gracz === 'czlowiek') {
      const sas = Z.sasiedniNarody(stan, n), bliskie = wolne.filter(k => istotny(stan, n, k, sas));
      if (!male.some(k => (stan.wp.k[k].zd || {}).od === stan.runda && istotny(stan, n, k, sas))) dodaj(bliskie);
    }
  });
  Z.haki.tura.push((stan, n, N) => {
    if (N.gracz !== 'czlowiek' || !stan.wp) return;
    const sas = Z.sasiedniNarody(stan, n), moje = Z.maleKraje(stan).filter(k => { const z = Z.zdarzenieKraju(stan, k); return z && z.od >= stan.runda - 1 && istotny(stan, n, k, sas); });
    for (const k of moje.sort((a, b) => Z.wplyw(stan, b, n) - Z.wplyw(stan, a, n)).slice(0, 2)) { const o = Z.opisZdarzenia(stan, k); N.raport.push(`🌐 ${o.ikona} ${o.tekst}.`); }
    const wyb = Z.krajeZWplywem(stan, n, 10).filter(k => Z.doWyborow(stan, k) === R.wybory.kampania);
    if (wyb.length) N.raport.push(`🌐 🗳️ Wybory za ${R.wybory.kampania} tury: ${wyb.map(k => stan.narody[k].nazwa).join(', ')}.`);
  });
  Z.haki.wojna.push((stan, a, b) => {
    if (!Z.mocarstwo(stan, a) || !Z.malyKraj(stan, b)) return;
    zapamietaj(stan, b, a, -2 * R.pamiec.max);
    for (const x of WP.maleSasiednie(stan, b)) zapamietaj(stan, x, a, -3);
    const ruch = Z.ruchNeutralnych(stan, b);
    if (ruch) for (const x of ruch.kraje) if (x !== b && Z.malyKraj(stan, x)) { Z.zmienRelacje(stan, a, x, -20); WP.zmien(stan, x, a, -10); }
  });
  Z.haki.przewrot.push((stan, k, sponsor) => { if (Z.malyKraj(stan, k)) nowyPrzywodca(stan, k, Z.mocarstwo(stan, sponsor) ? sponsor : null); });

  // ---- Komputer -------------------------------------------------------------------------------------
  WP.gdyAI = WP.gdyAI || [];
  WP.gdyAI.push((AI, A) => {
    A.ocenyKraju.push((stan, n, k, moj) => { const z = Z.zdarzenieKraju(stan, k), nac = Z.nacisk(stan, k); return (z && z.typ === 'kryzys' ? 0.8 : 0) + Z.pamiec(stan, k, n) * 0.05 + (Z.doWyborow(stan, k) <= R.wybory.kampania && moj >= 10 ? 0.5 : 0) - (nac >= 50 && moj >= 50 ? 1.5 : 0); });
    A.ocenyAkcji.push((stan, n, k, co, w) => (co === 'partiaMiasto' || co === 'partiaWies' ? w * 3 : w));
    A.dodatkowe.push((stan, n, N, kasa, cele) => {   // odpowiedzi na wydarzenia: kraje, na których mu zależy, i sąsiedzi
      let wydane = 0; const sas = new Set(Z.sasiedniNarody(stan, n)), chce = new Set(cele.map(x => x.k));
      for (const k of Z.maleKraje(stan)) {
        const z = Z.zdarzenieKraju(stan, k);
        if (!z || z.typ === 'kryzys' || !(chce.has(k) || (sas.has(k) || Z.wplyw(stan, k, n) >= 5) && A.gust(stan, n, k + stan.runda) < 0.35)) continue;
        const co = z.typ === 'prosba' ? 'prosba' : 'ratunek', c = Z.cenaWplywu(stan, n, k, co, {});
        if (z.o === 'surowiec' && N.sur[z.s] < z.ile + 4) continue;
        if (wydane + c <= kasa * 0.5 && Z.akcja(stan, n, { typ: 'wplyw', co, cel: k }).ok) wydane += c;
      }
      return wydane;
    });
  });

  // ---- Okna ------------------------------------------------------------------------------------------
  (global.OknoWplywowDodatki = global.OknoWplywowDodatki || []).push(WO => {
    const { UI, esc, narod } = WO.P, zostalo = t => `${Math.max(1, t)} ${W.tur(Math.max(1, t)).replace('turę', 'tura')}`;
    const wiersz = (k, tu) => { const s = UI.stan, z = Z.zdarzenieKraju(s, k), o = Z.opisZdarzenia(s, k); return `<div class="wp-zdarzenie"><span class="wp-ikona">${o.ikona}</span><span><b>${esc(o.tekst)}</b><small class="wyciszony">${zostalo(z.do - s.runda)}</small></span>${o.akcja ? WO.karta(k, o.akcja) : ''}${tu ? '' : `<button class="maly" data-kraj="${k}">${esc(narod(k).nazwa)}</button>`}</div>`; };
    const czeka = () => { const s = UI.stan, sas = Z.sasiedniNarody(s, UI.ja); return Z.maleKraje(s).filter(k => Z.zdarzenieKraju(s, k)).map(k => ({ k, moje: istotny(s, UI.ja, k, sas) })).sort((a, b) => b.moje - a.moje || Z.wplyw(s, b.k, UI.ja) - Z.wplyw(s, a.k, UI.ja)); };
    WO.sekcje.push({ przed: true, html: k => {
      const s = UI.stan, C = WP.CHARAKTERY[Z.charakter(s, k)], P = WP.PRZYWODCY[Z.przywodca(s, k)], m = Z.obozMiasto(s, k), t = Z.doWyborow(s, k), nac = Z.nacisk(s, k), pam = Z.pamiec(s, k, UI.ja), sprz = D(s, k).sprz, ruch = Z.ruchNeutralnych(s, k), sond = t <= R.wybory.kampania ? Z.sondaz(s, k) : [];
      return `<div class="wp-cechy"><span>${C.ikona} ${C.nazwa}</span><span title="${esc(P.opis)}">👤 przywódca: <b>${P.nazwa}</b>${sprz ? `, sprzyja: ${esc(narod(sprz).nazwa)}` : ''}</span><span>🏙️ ${m}% · 🌾 ${100 - m}%</span>
        <span>🗳️ wybory za <b>${t} ${W.tur(t)}</b>${sond.length ? ' – ' + sond.slice(0, 3).map(x => `${esc(narod(x.n).nazwa)} ${Math.round(x.ile)}`).join(', ') : ''}</span>
        <span class="${nac >= R.nacisk.bunt ? 'czerwony' : ''}">✊ nacisk <b>${Math.round(nac)}</b> / ${R.nacisk.bunt}</span>${pam ? `<span class="${pam > 0 ? 'zielony' : 'czerwony'}">🧠 pamięć ${pam > 0 ? '+' : '−'}${Z.liczba(Math.abs(pam), 1)}</span>` : ''}${ruch ? `<span>🕊️ ruch neutralnych: ${zostalo(ruch.do - s.runda)}</span>` : ''}</div>
        ${Z.zdarzenieKraju(s, k) ? wiersz(k, true) : ''}`; } });
    WO.zakladki.push({ id: 'zdarzenia', nazwa: 'Wydarzenia', licznik: () => czeka().filter(x => x.moje && Z.opisZdarzenia(UI.stan, x.k).akcja && !Z.bladWplywu(UI.stan, UI.ja, x.k, Z.opisZdarzenia(UI.stan, x.k).akcja, {}, true)).length,
      html: () => { const l = czeka(), g = (t, w) => (w.length ? `<h3 class="sekcja">${t}</h3>${w.map(x => wiersz(x.k)).join('')}` : ''); return (g('Twoje kraje i sąsiedzi', l.filter(x => x.moje)) + g('Reszta świata', l.filter(x => !x.moje))) || '<div class="wyciszony">Brak wydarzeń.</div>'; } });
    WO.znaczkiKraju.push(k => { const o = Z.opisZdarzenia(UI.stan, k); return (o ? o.ikona : '') + (Z.doWyborow(UI.stan, k) <= R.wybory.kampania ? '🗳️' : ''); });
  });
})(typeof window !== 'undefined' ? window : globalThis);
