// ============================================================================
//  MOCARSTWA – sztuczna inteligencja państw komputerowych (wersja 2)
//  AI korzysta wyłącznie z Mocarstwa.akcja(...), tak jak gracz-człowiek.
// ============================================================================
(function (global) {
  'use strict';
  const M = global.Mocarstwa;
  const AI = {};
  // komputer dotrzymuje paktów o nieagresji – nie wypowiada wojny, dopóki pakt trwa
  const wypowiedz = (stan, n, cel) => (M.pakt(stan, n, cel) ? { ok: false } : M.akcja(stan, n, { typ: 'wojna', cel }));
  const REZERWA = 12;   // tyle pieniędzy komputer zostawia na zamówienia surowców
  // zapas pieniędzy na surowce do utrzymania (× zużycie na turę): mocarstwo płaci za kontrakty na początku tury, zanim zacznie wydawać,
  // więc wystarczy mu mniejszy; zwykłe państwo kupuje większe partie na rynku krajowym
  const naSurowce = (stan, n) => (M.mocarstwo(stan, n) ? 4 : 8);
  let oszczedza = false;  // w tej turze państwo odkłada pieniądze na krok rozwoju wymagany przez zadanie

  // ---- Odpowiedzi na propozycje ------------------------------------------------
  // Zwraca true/false albo { zgoda, powod }
  AI.ocenPropozycje = function (stan, p) {
    const ja = p.do, on = p.od;
    const rel = M.relacja(stan, ja, on);
    if (p.typ === 'sojusz') {
      if (M.wWojnie(stan, ja, on)) return false;
      for (const w of M.wrogowie(stan, on)) if (M.wSojuszu(stan, ja, w)) return { zgoda: false, powod: 'walczysz z jego sojusznikiem' };
      const wspolnyWrog = M.wrogowie(stan, on).some(w => M.wWojnie(stan, ja, w));
      if (wspolnyWrog && rel >= 0) return true;
      const prog = 40 - 2 * stan.narody[on].d.dyplomacja;
      return rel >= prog ? true : { zgoda: false, powod: `za słabe relacje (potrzeba ${prog})` };
    }
    if (p.typ === 'pakt') {
      if (M.wWojnie(stan, ja, on)) return false;
      if (rel <= -50) return { zgoda: false, powod: 'zbyt wrogie relacje' };
      // silniejszy, agresywny sąsiad nie chce wiązać sobie rąk
      if (M.styk(stan, ja, on) && stan.narody[ja].agresja >= 0.15 && rel < 10 && M.silaWojska(stan, ja) > M.silaWojska(stan, on) * 1.25) return { zgoda: false, powod: 'nie chce wiązać sobie rąk' };
      return true;
    }
    if (p.typ === 'ultimatum') return M.los(stan) < M.szansaUltimatum(stan, on, ja);   // ustępuje tym chętniej, im większa przewaga żądającego
    if (p.typ === 'pokoj' && p.satelita === on) return true;                            // przeciwnik sam oddaje się w zależność
    if (p.typ === 'pokoj' && p.satelita === ja) {                                       // żądają, żebym został państwem satelickim
      const wyn = M.wynikWojny(stan, ja, on);
      if (!wyn) return false;
      const sily = M.silaNaFroncie(stan, ja, on) / M.silaNaFroncie(stan, on, ja);
      const kleska = wyn.postep <= -50 || (wyn.stracone > 0 && sily < 0.75) || sily < 0.45 || (stan.narody[ja].d.stabilnosc <= -3 && wyn.postep < 0);
      return kleska ? true : { zgoda: false, powod: 'nie czuje się pokonany – zależność przyjmie dopiero po klęskach na froncie' };
    }
    if (p.typ === 'pokoj') {
      if (!M.styk(stan, ja, on)) return true;
      const W = M.wojna(stan, ja, on);
      const dlugosc = W ? stan.runda - W.od : 0;
      const moj = M.postep(stan, ja, on);
      const sily = M.silaNaFroncie(stan, ja, on) / M.silaNaFroncie(stan, on, ja);
      if (sily < 0.9 || moj < -20) return true;
      if (stan.narody[ja].d.stabilnosc <= -2) return true;
      if (dlugosc >= 10) return true;
      return { zgoda: false, powod: 'uważa, że wygrywa tę wojnę' };
    }
    return AI.ocenOferte(stan, p);
  };

  // Wartość składnika układu w pieniądzach: koszt dla dającego i zysk dla biorącego
  function koszt(stan, x, dawca) {
    const D = stan.narody[dawca];
    if (x.typ === 'pieniadze') return x.ile;
    if (x.typ === 'surowiec') {
      const zuz = M.zuzycie(stan, dawca).razem[x.s] || 0;
      const potrzebne = D.sur[x.s] - x.ile < zuz * 4;
      return x.ile * M.SUROWCE[x.s].cena * (potrzebne ? 1.8 : 0.9);
    }
    if (x.typ === 'przywilej') return M.podatki(stan, dawca).brutto * M.ZASADY.przywilejProcent * M.ZASADY.przywilejTury;
    if (x.typ === 'blokada') {
      const rel = M.relacja(stan, dawca, x.cel);
      if (rel > 20 || M.wSojuszu(stan, dawca, x.cel) || M.maUmowe(stan, dawca, x.cel)) return Infinity;
      if (M.wWojnie(stan, dawca, x.cel)) return 5;
      return 45 + Math.max(0, rel) * 1.5 + M.silaWojska(stan, x.cel) * 3;
    }
    return Infinity;
  }
  function zysk(stan, x, odbiorca) {
    const O = stan.narody[odbiorca];
    if (x.typ === 'pieniadze') return x.ile;
    if (x.typ === 'surowiec') {
      const zuz = M.zuzycie(stan, odbiorca).razem[x.s] || 0;
      const brak = O.sur[x.s] + M.wDrodze(stan, odbiorca, x.s) < Math.max(4, zuz * 3);
      const miejsce = M.pojemnosc(stan, odbiorca) - O.sur[x.s];
      return Math.min(x.ile, miejsce) * M.SUROWCE[x.s].cena * (brak ? 1.2 : 0.7);
    }
    if (x.typ === 'przywilej') return M.podatki(stan, x.dawca).brutto * M.ZASADY.przywilejProcent * M.ZASADY.przywilejTury * 0.9;
    if (x.typ === 'blokada') return M.relacja(stan, odbiorca, x.cel) < -30 ? 30 : 0;
    return 0;
  }
  const wartoscUmowy = (stan, n) => (M.wolneUmowy(stan, n) > 0 ? M.podatki(stan, n).brutto * M.ZASADY.podatkiUmowa * 8 : 0);

  AI.ocenOferte = function (stan, p) {
    const ja = p.do, on = p.od, rel = M.relacja(stan, ja, on);
    if (M.wWojnie(stan, ja, on)) return { zgoda: false, powod: 'trwa wojna' };
    if (rel <= -40) return { zgoda: false, powod: 'zbyt wrogie relacje' };
    let dostaje = 0, oddaje = 0;
    for (const x of p.daje) dostaje += zysk(stan, Object.assign({ dawca: on }, x), ja);
    for (const x of p.chce) oddaje += koszt(stan, x, ja);
    if (oddaje === Infinity) return { zgoda: false, powod: 'nie wystąpi przeciw zaprzyjaźnionemu państwu' };
    if (p.sojusz) {
      if (M.wSojuszu(stan, ja, on)) return { zgoda: false, powod: 'już jesteście w sojuszu' };
      for (const w of M.wrogowie(stan, on)) if (M.wSojuszu(stan, ja, w)) return { zgoda: false, powod: 'walczysz z jego sojusznikiem' };
      const prog = 40 - 2 * stan.narody[on].d.dyplomacja, wspolnyWrog = M.wrogowie(stan, on).some(w => M.wWojnie(stan, ja, w));
      if (rel >= prog || (wspolnyWrog && rel >= 0)) dostaje += 15 + (M.wrogowie(stan, ja).length ? 25 : 0);   // sam chce sojuszu – a w czasie wojny bardzo
      else oddaje += (prog - rel) * 2.5 + (M.wrogowie(stan, on).length ? 30 : 0);   // trzeba go przekonać: ok. 25 mln $ za każdy brakujący punkt relacji, drożej, gdy prosisz w czasie wojny
    }
    if (p.umowa) {
      if (rel < -10) return { zgoda: false, powod: 'za słabe relacje na umowę handlową' };
      dostaje += wartoscUmowy(stan, ja);
    }
    if (oddaje <= 0) return dostaje > 0 || !(p.umowa || p.sojusz) ? true : { zgoda: false, powod: 'nic na tym nie zyskuje' };
    const marza = Math.max(0.7, Math.min(1.8, 1.25 - 0.004 * rel - 0.03 * (stan.narody[on].d.dyplomacja - stan.narody[ja].d.dyplomacja)));
    return dostaje >= oddaje * marza ? true : { zgoda: false, powod: `chce więcej w zamian (to, co dostaje, wycenia na ${M.kasa(Math.round(dostaje))}, a oczekuje co najmniej ${M.kasa(Math.round(oddaje * marza))})` };
  };

  // ---- Tura komputera -------------------------------------------------------------
  AI.tura = function (stan, n) {
    const N = stan.narody[n];
    if (!N.zyje) return;
    for (const p of stan.propozycje.filter(p => p.do === n)) {
      const odp = AI.ocenPropozycje(stan, p);
      M.akcja(stan, n, { typ: 'odpowiedz', id: p.id, zgoda: odp === true || !!(odp && odp.zgoda) });
    }
    const wojna = M.wrogowie(stan, n).length > 0;
    const potrz = M.potrzebyZadan(stan, n);   // czego wymagają zadania tego państwa (puste, gdy zadań nie ma)
    tajne(stan, n, N, wojna, potrz);
    const chce = rozwoj(stan, n, N, wojna, potrz);
    zamowienia(stan, n, N, chce, potrz);
    budowa(stan, n, N, wojna, potrz);
    programy(stan, n, N, potrz);
    dyplomacja(stan, n, N, potrz);
    wojenne(stan, n, N);
    if (wojna) for (const sat of M.satelityNarodu(stan, n)) if (!M.kontyngent(stan, sat) && Object.keys(M.mozliwyKontyngent(stan, sat)).length) M.akcja(stan, n, { typ: 'kontyngent', cel: sat });   // wojna: wojska od państw satelickich
    szlaki(stan, n, N, potrz);
    specjalne(stan, n, N, potrz);
    inwestycje(stan, n, N, wojna);
    zadania(stan, n, N, potrz);
    M.akcja(stan, n, { typ: 'koniecTury' });
  };

  // Firmy zagraniczne: bogate państwo w czasie pokoju lokuje pieniądze u najlepszego przyjaciela
  function inwestycje(stan, n, N, wojna) {
    const R = M.ZASADY.inwestycje, moje = stan.inwestycje.filter(i => i.od === n);
    if (!N.zyje || wojna || moje.length >= R.max || N.skarb < M.kosztInwestycji(stan, n) + REZERWA + 45 || M.los(stan) > 0.35) return;
    const cel = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !M.wWojnie(stan, n, x) && M.relacja(stan, n, x) >= 25
      && !M.wrogowie(stan, x).length && moje.filter(i => i.w === x).length < R.naPanstwo)
      .sort((a, b) => M.relacja(stan, n, b) - M.relacja(stan, n, a))[0];
    if (cel) M.akcja(stan, n, { typ: 'inwestuj', cel });
  }

  // Szlaki morskie: przejmowanie statków wrogów i skłóconych państw, blokada szlaku, z którego korzysta wróg
  function szlaki(stan, n, N, potrz) {
    if (!N.zyje || N.spec.includes('flota')) return;
    const zuz = M.zuzycie(stan, n).razem;
    const moge = r => {
      const S = M.SPECJALNE[r], k = M.kosztSpecjalnej(stan, n, r);
      return N.d.flota >= S.min && N.skarb >= k.pieniadze + REZERWA + 25 && Object.entries(k.sur).every(([s, q]) => N.sur[s] >= q + (zuz[s] || 0) * 2);
    };
    const bliski = x => M.wSojuszu(stan, n, x) || M.maUmowe(stan, n, x) || M.relacja(stan, n, x) >= M.ZASADY.przyjazn.prog;
    const wrog = x => M.wWojnie(stan, n, x) || M.relacja(stan, n, x) <= -30;
    const dlaZadania = potrz.morskie > 0 || potrz.bojowe > 0;
    // przejmowanie statków: łup musi należeć do wroga (albo – gdy wymaga tego zadanie – do kogoś obcego)
    // szlaki w losowej kolejności, ruchliwe częściej (waga = liczba państw na szlaku) – dzięki temu każde państwo
    // jest narażone podobnie, a nie tylko te, które pływają mało uczęszczanym szlakiem
    const kolejnoscSzlakow = Object.keys(M.SZLAKI).map(id => [-Math.log(Math.max(1e-9, M.los(stan))) / Math.max(1, M.celeNaSzlaku(stan, n, id).length), id]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
    if (moge('kaperstwo')) for (const id of kolejnoscSzlakow) {
      const lup = M.lupNaSzlaku(stan, n, id);
      if (!lup || bliski(lup.kto) || !(wrog(lup.kto) || (dlaZadania && M.los(stan) < 0.5))) continue;
      if (M.szansaNaSzlaku(stan, n, id, 'kaperstwo') < 0.5) continue;
      M.akcja(stan, n, { typ: 'specjalna', rodzaj: 'kaperstwo', szlak: id });
      return;
    }
    // blokada szlaku: gdy korzysta z niego wróg na wojnie (czasem: skłócone mocarstwo), a ucierpi najwyżej dwóch przyjaciół
    const mocarstwa = M.scen(stan).grywalne || [];
    const cele = M.wrogowie(stan, n).concat(M.los(stan) < 0.35 ? mocarstwa.filter(x => x !== n && stan.narody[x].zyje && wrog(x) && !M.wSojuszu(stan, n, x)) : []);
    if (moge('blokadaSzlaku')) for (const x of cele) {
      const id = M.szlakNarodu(stan, x);
      if (id === M.szlakNarodu(stan, n) && !M.wWojnie(stan, n, x)) continue;   // własnego szlaku bez wojny nie zamyka
      if (M.blokadaSzlaku(stan, id) || M.zd(stan, x).bezBlokad) continue;
      if (M.celeNaSzlaku(stan, n, id).filter(bliski).length > 2 || M.szansaNaSzlaku(stan, n, id, 'blokadaSzlaku') < 0.5) continue;
      M.akcja(stan, n, { typ: 'specjalna', rodzaj: 'blokadaSzlaku', szlak: id });
      return;
    }
  }

  // Operacje specjalne wojsk: most powietrzny, misje u przyjaciół, a przeciw wrogom, skłóconym sąsiadom
  // i liderowi wyścigu o zadania – rajdy, przechwycenia, blokady i naloty
  function specjalne(stan, n, N, potrz) {
    if (!N.zyje) return;
    const zuz = M.zuzycie(stan, n).razem;
    const moge = r => {
      const S = M.SPECJALNE[r], k = M.kosztSpecjalnej(stan, n, r);
      return N.d[S.rodzaj] >= S.min && !N.spec.includes(S.rodzaj) && N.skarb >= k.pieniadze + REZERWA + 25
        && Object.entries(k.sur).every(([s, q]) => N.sur[s] >= q + (zuz[s] || 0) * 2);
    };
    const zrob = (r, cel) => M.akcja(stan, n, { typ: 'specjalna', rodzaj: r, cel });
    const zywe = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje);
    // most powietrzny: dostawa daleko albo brakuje tego, co płynie
    if (moge('most') && N.dostawy.some(d => d.za >= 2 || (zuz[d.s] && N.sur[d.s] < zuz[d.s] * 2))) zrob('most');
    // misja stabilizacyjna – gdy pomaga w zadaniu (relacje z konkretnym państwem, misje, dowolne operacje specjalne)
    const doPoprawy = potrz.relacje.filter(x => stan.narody[x].zyje && !M.wWojnie(stan, n, x));
    if (moge('misja') && (doPoprawy.length || potrz.misje > 0 || potrz.spec > 0)) {
      const cel = doPoprawy[0] || zywe.filter(x => !M.wWojnie(stan, n, x)).sort((a, b) => M.relacja(stan, n, b) - M.relacja(stan, n, a))[0];
      if (cel) zrob('misja', cel);
    }
    const obcy = x => !M.wSojuszu(stan, n, x) && !M.maUmowe(stan, n, x) && M.relacja(stan, n, x) < M.ZASADY.przyjazn.prog;   // przyjaciół się nie atakuje
    // zwiad lotniczy do zadania: tam, gdzie szansa największa
    if (potrz.zwiady > 0 && moge('zwiad')) {
      const cel = zywe.filter(obcy).sort((a, b) => M.szansaSpecjalnej(stan, n, b, 'zwiad') - M.szansaSpecjalnej(stan, n, a, 'zwiad'))[0];
      if (cel && M.szansaSpecjalnej(stan, n, cel, 'zwiad') >= 0.5) zrob('zwiad', cel);
    }
    // przeciw komu działać zbrojnie: wróg na wojnie, państwo, z którym jest bardzo źle, czasem lider wyścigu
    let cel = M.wrogowie(stan, n)[0] || null;
    if (!cel && M.los(stan) < 0.4) cel = zywe.filter(x => M.relacja(stan, n, x) <= -30 && !M.wSojuszu(stan, n, x)).sort((a, b) => M.relacja(stan, n, a) - M.relacja(stan, n, b))[0] || null;
    if (!cel && N.zad && M.los(stan) < 0.08) {
      cel = zywe.filter(x => stan.narody[x].zad && stan.narody[x].zad.pkt >= 30 && stan.narody[x].zad.pkt > N.zad.pkt && obcy(x))
        .sort((a, b) => stan.narody[b].zad.pkt - stan.narody[a].zad.pkt)[0] || null;
    }
    // zadania wymagają operacji bojowych: wybierz to, czego brakuje, i cel, przy którym szansa jest największa
    const kolejka = [];
    if (potrz.rajd > 0) kolejka.push('rajd');
    if (potrz.nalot > 0) kolejka.push('bombowce');
    if (potrz.morskie > 0) kolejka.push('konwoj', 'blokada');
    const dlaZadania = kolejka.length > 0 || potrz.bojowe > 0;
    for (const r of ['desant', 'bombowce', 'rajd', 'konwoj', 'blokada']) if (!kolejka.includes(r)) kolejka.push(r);
    const dostepne = kolejka.filter(r => moge(r));
    if (!cel && dlaZadania && dostepne.length) {
      const szansa = x => Math.max(...dostepne.filter(r => r !== 'desant').map(r => M.szansaSpecjalnej(stan, n, x, r)), 0);
      const kand = zywe.filter(obcy).map(x => [x, szansa(x) - M.relacja(stan, n, x) / 400]).sort((a, b) => b[1] - a[1]);
      if (kand.length && kand[0][1] >= 0.5) cel = kand[0][0];
    }
    if (!cel) return;
    for (const r of kolejka) {
      if (!N.zyje || !stan.narody[cel].zyje || !moge(r)) continue;
      const wojna = M.wWojnie(stan, n, cel);
      if (r === 'desant' && !wojna) continue;
      if (r === 'konwoj' && !stan.narody[cel].dostawy.length) continue;
      if (r === 'blokada' && (M.blokadaMorska(stan, cel) || M.zd(stan, cel).bezBlokad)) continue;
      if (M.szansaSpecjalnej(stan, n, cel, r) < 0.4) continue;
      zrob(r, cel);
      if (!M.wWojnie(stan, n, cel)) break;   // w czasie pokoju najwyżej jedna wroga operacja na turę
    }
  }

  // Zadania: złoto do banku, pomoc zagraniczna, a zadanie, które długo nie idzie – wymiana na inne
  function zadania(stan, n, N, potrz) {
    if (!N.zyje) return;
    // ochrona prewencyjna: w czasie wojny, po niedawnym ataku albo gdy państwo jest blisko zwycięstwa
    const wojna = M.wrogowie(stan, n).length > 0, pod = N.napad && stan.runda - N.napad <= 2, lider = N.zad && N.zad.pkt >= 40;
    if ((wojna || pod || lider) && M.tarcze(stan, n).length < (wojna ? 2 : 1) && N.skarb > REZERWA + 30 + M.kosztOchrony(stan, n) * 2) M.akcja(stan, n, { typ: 'ochrona' });
    // przerób nadwyżek uranu i kobaltu (zapas na zadania i budowę zostaje); głowica – gdy grozi wojna
    const potrzUran = (potrz.sur.uran || 0) + 4, potrzKobalt = (potrz.sur.kobalt || 0) + 4;
    if (N.skarb > REZERWA + 40) {
      if ((wojna || pod) && N.glowice < 2 && N.sur.uran >= 8 + potrzUran) M.akcja(stan, n, { typ: 'przerob', rodzaj: 'glowica' });
      if (N.sur.uran >= 3 + potrzUran) M.akcja(stan, n, { typ: 'przerob', rodzaj: 'atom' });
      if (N.sur.kobalt >= 3 + potrzKobalt) M.akcja(stan, n, { typ: 'przerob', rodzaj: wojna ? 'stopy' : 'akumulatory' });
    }
    // sojusznicy: prośba o pomoc w czasie wojny albo gdy brakuje pieniędzy
    if (wojna || N.skarb < REZERWA) for (const x of M.sojusznicy(stan, n)) if (!N.prosby[x] || stan.runda - N.prosby[x] >= M.ZASADY.prosba.tury) M.akcja(stan, n, { typ: 'prosba', cel: x });
    if (!N.zad) return;
    const zapas = REZERWA + 40;
    if (potrz.zloto > N.bank.ile && N.sur.zloto > 0) M.akcja(stan, n, { typ: 'bankWplac', ile: N.sur.zloto });
    const cele = potrz.relacje.filter(x => stan.narody[x].zyje && !M.wWojnie(stan, n, x));
    if (potrz.pomoc > 0 && N.skarb > zapas + potrz.pomoc) {
      const kand = cele.length ? cele : Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !M.wWojnie(stan, n, x)).sort((a, b) => M.relacja(stan, n, b) - M.relacja(stan, n, a)).slice(0, 1);
      if (kand.length) M.akcja(stan, n, { typ: 'dar', cel: kand[0], kwota: Math.ceil(potrz.pomoc) });
    }
    for (const x of cele) {
      const kwota = Math.max(5, Math.round(M.podatki(stan, x).brutto * 0.4));
      if (N.skarb > zapas + kwota * 2) M.akcja(stan, n, { typ: 'dar', cel: x, kwota });
    }
    N.zad.male.forEach((z, i) => {
      if (z && stan.runda - z.od >= 8 && N.skarb > zapas + 3 * M.kosztWymiany(stan, n)) M.akcja(stan, n, { typ: 'wymienZadanie', i });
    });
  }

  // Rozwój działów: kupuje to, na co go stać; zwraca listę surowców, których zabrakło
  function rozwoj(stan, n, N, wojna, potrz) {
    const d = N.d, a = N.agresja;
    oszczedza = false;
    const zagrozenie = wojna || M.sasiedniNarody(stan, n).some(x => M.relacja(stan, n, x) < -40);
    const waga = {
      gospodarka: 3, technologia: 1.5, stabilnosc: d.stabilnosc < 0 ? 4 : 1.2,
      wojsko: 0.8 + a * 4 + (wojna ? 4 : zagrozenie ? 1.5 : 0),
      flota: 0.5 + a * 2 + (wojna ? 2 : 0), lotnictwo: 0.6 + a * 2 + (wojna ? 3 : zagrozenie ? 1 : 0),
      wywiadW: 0.8, wywiadZ: 0.4 + a * 1.5, dyplomacja: 0.8,
      korupcja: d.korupcja * 1.2, wplywy: d.wplywy * 1.0
    };
    // działy potrzebne do zadań mają pierwszeństwo
    const zadaniowe = new Set(Object.keys(potrz.d).filter(k => (M.DZIALY[k].minus ? d[k] > potrz.d[k] : d[k] < potrz.d[k])));
    const kand = Object.keys(waga).map(k => {
      const poziom = M.DZIALY[k].minus ? 0 : Math.max(0, d[k]);
      const zMinusa = !M.DZIALY[k].minus && d[k] < 0 ? 1 - d[k] * 0.5 : 1;   // ujemne działy naprawia chętniej
      return { k, o: (zadaniowe.has(k) ? 50 : waga[k] * zMinusa / Math.pow(poziom + 1, 1.2)) * (0.8 + M.los(stan) * 0.4) };
    }).filter(x => x.o > 0 && M.kosztRozwoju(stan, n, x.k)).sort((x, y) => y.o - x.o);
    const chce = {};
    const zuz = M.zuzycie(stan, n).razem;
    const rezerwa = REZERWA + naSurowce(stan, n) * Object.values(zuz).reduce((a, b) => a + b, 0);   // pieniądze na surowce do utrzymania
    // bogate państwo rozwija więcej działów naraz (zamiast odkładać pieniądze bez końca)
    const limit = Math.min(4, 2 + Math.floor(N.skarb / 500));
    let kupione = 0, braki = 0;
    for (const x of kand) {
      if (kupione >= limit) break;
      const k = M.kosztRozwoju(stan, n, x.k);
      if (N.skarb - k.pieniadze < rezerwa) {
        // na krok potrzebny do zadania są surowce, ale brakuje pieniędzy: odkładamy, zamiast wydawać na co innego
        if (zadaniowe.has(x.k) && Object.entries(k.sur).every(([s, q]) => N.sur[s] >= q + (zuz[s] || 0) * 3)) { oszczedza = true; break; }
        if (braki++ >= limit - 1) break; continue;
      }
      // zapas na 3 tury utrzymania zostaje nietknięty
      const brakuje = Object.entries(k.sur).filter(([s, q]) => N.sur[s] < q + (zuz[s] || 0) * 3);
      if (brakuje.length) {
        if (braki++ < limit) for (const [s, q] of brakuje) chce[s] = Math.max(chce[s] || 0, q + (zuz[s] || 0) * 4);
        continue;
      }
      if (M.akcja(stan, n, { typ: 'rozwin', dzial: x.k }).ok) kupione++;
    }
    return chce;
  }

  // Tanie programy za resztę pieniędzy (2 na turę, bogate państwo więcej)
  function programy(stan, n, N, potrz) {
    const zuz = M.zuzycie(stan, n).razem;
    const rezerwa = REZERWA + 15 + naSurowce(stan, n) * Object.values(zuz).reduce((a, b) => a + b, 0);
    if (oszczedza && !potrz.programy) return;
    let ile = 0;
    for (const k of ['gospodarka', 'stabilnosc', 'technologia', 'wojsko', 'korupcja', 'wplywy', 'wywiadW', 'dyplomacja', 'wywiadZ', 'lotnictwo', 'flota']) {
      if (ile >= Math.min(5, 2 + Math.floor(N.skarb / 300)) + Math.min(4, potrz.programy)) break;
      const koszt = M.kosztProgramu(stan, n, k);
      if (koszt === null || N.skarb - koszt < rezerwa) continue;
      if (M.akcja(stan, n, { typ: 'program', dzial: k }).ok) ile++;
    }
  }

  // Działania wojenne: ofensywa przy przewadze, czasem nalot albo uderzenie rakietowe
  function wojenne(stan, n, N) {
    for (const x of M.wrogowie(stan, n)) {
      if (!N.zyje || !M.wWojnie(stan, n, x)) continue;
      // postawa na froncie: silniejszy naciera, słabszy (albo wyraźnie przegrywający) okopuje się
      const stosunek = M.silaNatarcia(stan, n, x) / M.silaObrony(stan, x, n), po = M.postep(stan, n, x);
      const chce = stosunek >= 1.1 && po > -40 ? 'natarcie' : stosunek <= 0.8 || po <= -40 ? 'obrona' : 'rownowaga';
      if (chce !== M.postawa(stan, n, x)) M.akcja(stan, n, { typ: 'postawa', cel: x, postawa: chce });
      // działania przesuwające front: tylko gdy prognoza jest dobra i zostaje zapas surowców na utrzymanie wojska
      const zuz = M.zuzycie(stan, n).razem;
      const stac = r => { const k = M.kosztAtaku(stan, n, r); return N.skarb >= k.pieniadze + REZERWA + 15 && Object.entries(k.sur).every(([s, q]) => N.sur[s] >= q + (zuz[s] || 0) * 2); };
      const proba = (r, warunek) => { if (!N.zyje || !M.wWojnie(stan, n, x) || !stac(r)) return; const p = M.prognozaAtaku(stan, n, x, r); if (p && warunek(p)) M.akcja(stan, n, { typ: 'atak', rodzaj: r, cel: x }); };
      const lad = M.frontLadowy(stan, n, x);
      // najpierw ostrzał – burzy okopy przed szturmem; kto się broni, nie wychodzi z okopów do szturmu
      if (lad) proba('artyleria', p => p.ruch >= 5 || M.okopy(stan, x, n) > 0);
      if (chce !== 'obrona') {
        if (lad) proba('ofensywa', p => p.ruch >= 6);
        if (lad) proba('pancerne', p => p.szansa >= 0.55);
      }
      if (lad && po <= -15) proba('kontratak', p => p.ruch >= 8);
      proba('powietrzne', p => p.ruch >= 5);
      proba('morskie', p => p.ruch >= 5);
      if (!N.zyje || !M.wWojnie(stan, n, x)) continue;
      if (N.skarb > 45 && M.los(stan) < 0.35 && M.szansaAtaku(stan, n, x) >= 0.4) M.akcja(stan, n, { typ: 'atak', rodzaj: M.los(stan) < 0.5 ? 'nalot' : 'uderzenie', cel: x });
    }
  }

  // Surowce: mocarstwo podpisuje kontrakty (i wystawia nadwyżki na eksport), zwykłe państwo kupuje na rynku krajowym.
  // Najpierw utrzymanie obywateli i wojska, potem surowce pod rozwój.
  function zamowienia(stan, n, N, chce, potrz) {
    // surowce potrzebne do zadań: zapasy, złoto do banku, materiały na wymagane budynki
    for (const [s, ile] of Object.entries(potrz.sur)) chce[s] = Math.max(chce[s] || 0, ile);
    if (potrz.zloto > N.bank.ile) chce.zloto = Math.max(chce.zloto || 0, Math.min(15, potrz.zloto - N.bank.ile));
    for (const [typ, ile] of Object.entries(potrz.bud)) {
      if (M.liczbaBudynkow(stan, n, typ, true) >= ile) continue;
      for (const [s, q] of Object.entries(M.BUDYNKI[typ].sur)) chce[s] = Math.max(chce[s] || 0, q + (M.zuzycie(stan, n).razem[s] || 0) * 4);
    }
    const zuz = M.zuzycie(stan, n).razem, cap = M.pojemnosc(stan, n), wyd = M.wydobycie(stan, n), K = M.ZASADY.kontrakty;
    const netto = s => Math.max(0, (zuz[s] || 0) - (wyd[s] || 0));
    const mam = s => N.sur[s] + M.wDrodze(stan, n, s);
    if (!M.mocarstwo(stan, n)) {
      // zwykłe państwo: najwyżej dwa zakupy na turę, zaczyna od tego, czego zabraknie najszybciej
      const braki = Object.keys(M.SUROWCE).map(s => ({ s, cel: Math.min(cap, Math.max(netto(s) * 10, chce[s] || 0)), zapas: netto(s) > 0 ? mam(s) / netto(s) : 50 }))
        .filter(x => mam(x.s) < x.cel).sort((a, b) => a.zapas - b.zapas);
      for (const x of braki.slice(0, K.krajowy.naTure)) {
        const ile = Math.min(K.krajowy.ile, Math.ceil(x.cel - mam(x.s)));
        if (ile >= 1 && (x.zapas < 6 || N.skarb > ile * M.cenaKrajowa(stan, n, x.s) + REZERWA)) M.akcja(stan, n, { typ: 'zaopatrzenie', s: x.s, ile });
      }
    } else {
      // 1. oferta eksportu: stała nadwyżka wydobycia nad zużyciem (i trochę zapasu, gdy magazyn pełny); wrogom nie sprzedaje
      const zakaz = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && M.mocarstwo(stan, x) && M.relacja(stan, n, x) <= -40);
      for (const s in M.SUROWCE) {
        const sprzedane = M.sprzedane(stan, n, s), teraz = ((N.eksport || {})[s] || {}).ile || 0;
        let nadw = Math.floor((wyd[s] || 0) - (zuz[s] || 0) - ((chce[s] || 0) > N.sur[s] ? 1 : 0));
        if (N.sur[s] > cap * 0.7 && !((chce[s] || 0) > N.sur[s])) nadw = Math.max(nadw, 0) + 1;
        const cel = Math.max(sprzedane, Math.min(K.eksportMax, Math.max(0, nadw)));
        if (cel !== teraz) M.akcja(stan, n, { typ: 'eksport', s, ile: cel, zakaz });
      }
      // 2. zakupy: czego zabraknie w ciągu kilku tur, licząc to, co już przychodzi z kontraktów
      const potrzeby = [];
      for (const s in M.SUROWCE) {
        const cel = Math.min(cap, Math.max(netto(s) * 5, chce[s] || 0)), bilans = M.zKontraktow(stan, n, s) - netto(s);   // kontrakt jest pewny – wystarczy mniejszy zapas niż dawniej
        const brak = cel - (mam(s) + bilans * 4);
        if (brak <= 0) continue;
        // na turę: to, czego stale brakuje, plus uzupełnienie zapasu rozłożone na trzy tury (bez wykupywania całego rynku na zapas)
        // (w pierwszych turach komputer kupuje ostrożniej – zapasy startowe wystarczają, a rynek nie znika, zanim ruszy się gracz)
        potrzeby.push({ s, brak, naTure: Math.min(6, 1 + stan.runda, Math.max(1, Math.ceil(Math.max(0, -bilans) + Math.max(0, cel - mam(s)) / 3))), zapas: netto(s) > 0 ? mam(s) / netto(s) : 50, stale: netto(s) > 0 && bilans < 0 });
      }
      potrzeby.sort((a, b) => a.zapas - b.zapas);
      const oferty = potrzeby.length ? M.ofertyKontraktow(stan, n).filter(o => !o.odmowa && o.wolne > 0) : [];
      const dochod = M.podatki(stan, n).netto;
      let stale = M.kontraktyNarodu(stan, n).reduce((a, k) => a + k.ile * k.cena, 0);
      for (const p of potrzeby) {
        const pilne = p.zapas < 3;
        const o = M.wolneKontrakty(stan, n) > 0 ? oferty.filter(x => x.s === p.s && x.wolne > 0).sort((a, b) => a.cena - b.cena || b.wolne - a.wolne)[0] : null;
        if (o) {
          let ile = Math.min(p.naTure, o.wolne);
          // stałe wydatki na kontrakty nie mogą zjeść całego dochodu; bogaty może sobie pozwolić na więcej
          const pulap = dochod * (0.8 + Math.min(0.6, N.skarb / 400));
          while (ile > 1 && (N.skarb < ile * o.cena + (pilne ? 0 : REZERWA) || (!pilne && stale + ile * o.cena > pulap))) ile--;
          if (!pilne && (N.skarb < ile * o.cena + REZERWA || stale + ile * o.cena > pulap)) continue;
          const tury = p.stale && N.skarb > 120 ? 8 : 4;
          if (M.akcja(stan, n, { typ: 'kontrakt', od: o.od, s: p.s, ile, tury }).ok) { o.wolne -= ile; stale += ile * o.cena; continue; }
        }
        // nie ma kontraktu, a zapas się kończy: czarny rynek
        if (N.czarny === stan.runda) continue;
        if (pilne) M.akcja(stan, n, { typ: 'czarnyRynek', s: p.s, ile: Math.min(K.czarny.ile, Math.max(1, Math.ceil(netto(p.s) * 3))) });
        else if (N.skarb > 140 && p.brak >= 2) M.akcja(stan, n, { typ: 'czarnyRynek', s: p.s, ile: Math.min(K.czarny.ile, Math.ceil(p.brak)) });   // bogaty dokupuje to, czego brakuje do rozwoju
      }
    }
    // nadwyżki ponad 90% magazynu idą na sprzedaż
    for (const s in M.SUROWCE) if (N.sur[s] > cap * 0.9 && !(chce[s] > 0)) M.akcja(stan, n, { typ: 'sprzedaj', s, ile: Math.floor(cap * 0.3) });
  }

  function budowa(stan, n, N, wojna, potrz) {
    const stac = (typ, zapas) => {
      const k = M.kosztBudowy(stan, n, typ, 'budowa');
      return N.skarb >= k.pieniadze * zapas + REZERWA + 25 && Object.entries(k.sur).every(([s, q]) => N.sur[s] >= q + (M.zuzycie(stan, n).razem[s] || 0) * 3);
    };
    // budynki wymagane przez zadania – przed wszystkim innym; gdy brakuje surowców, a pieniądze są, odkup od inwestorów
    for (const [typ, ile] of Object.entries(potrz.bud)) {
      if (M.liczbaBudynkow(stan, n, typ, true) >= ile) continue;
      // kopalnia do zadania: surowiec, który państwo zużywa i ma jego złoże, a jak takiego nie ma – najbogatsze złoże
      const zz = M.zuzycie(stan, n).razem;
      const s = M.BUDYNKI[typ].wybor ? Object.keys(M.SUROWCE).filter(x => M.zloze(stan, n, x) > 0).sort((a, b) => (zz[b] || 0) * M.mnoznikZloza(stan, n, b) - (zz[a] || 0) * M.mnoznikZloza(stan, n, a) || M.zloze(stan, n, b) - M.zloze(stan, n, a))[0] : undefined;
      if (M.BUDYNKI[typ].wybor && !s) continue;
      if (stac(typ, 1.1)) { if (kup(stan, n, typ, s)) return; }
      else if (M.BUDYNKI[typ].kupno && N.skarb >= M.kosztBudowy(stan, n, typ, 'kupno').pieniadze + REZERWA + 40 && M.akcja(stan, n, { typ: 'buduj', budynek: typ, s, tryb: 'kupno' }).ok) return;
    }
    if (oszczedza || N.budowy.length >= (N.skarb > 400 ? 4 : 2)) return;
    // kopalnia surowca, którego państwo zużywa najwięcej
    const zuz = M.zuzycie(stan, n).razem, wyd = M.wydobycie(stan, n);
    const braki = Object.keys(zuz).filter(s => zuz[s] > (wyd[s] || 0) && !N.budowy.some(b => b.s === s) && M.zloze(stan, n, s) > 0).sort((a, b) => zuz[b] * M.mnoznikZloza(stan, n, b) - zuz[a] * M.mnoznikZloza(stan, n, a));   // tylko tam, gdzie jest złoże
    if (braki.length && stac('kopalnia', 1.3) && M.liczbaBudynkow(stan, n, 'kopalnia', true) < 3) { kup(stan, n, 'kopalnia', braki[0]); return; }
    // na dużą kopalnię nie stać – mała kopalnia brakującego surowca
    if (braki.length && stac('szyb', 1.5) && kup(stan, n, 'szyb', braki[0])) return;
    // mocarstwo z bogatym złożem buduje kopalnię na eksport (kontrakty dają lepszą cenę niż zwykła sprzedaż)
    if (!wojna && M.mocarstwo(stan, n) && stac('kopalnia', 1.8) && M.liczbaBudynkow(stan, n, 'kopalnia', true) < 3 && M.los(stan) < 0.3) {
      const bogate = Object.keys(M.SUROWCE).filter(s => M.zloze(stan, n, s) >= 4 && !N.kopalnie[s] && !N.budowy.some(b => b.s === s))
        .sort((a, b) => M.SUROWCE[b].cena * M.SUROWCE[b].wydobycie * M.mnoznikZloza(stan, n, b) - M.SUROWCE[a].cena * M.SUROWCE[a].wydobycie * M.mnoznikZloza(stan, n, a));
      if (bogate.length && kup(stan, n, 'kopalnia', bogate[0])) return;
    }
    // rozbudowa: najpierw to, co najbardziej pomaga (firmy, kopalnie zużywanych surowców, w czasie wojny – zbrojeniówka)
    if (N.obiekty.length && M.los(stan) < 0.6) {
      const waga = o => (o.typ === 'firma' ? 3 : o.typ === 'kopalnia' || o.typ === 'szyb' ? ((zuz[o.s] || 0) > 0 ? 2.5 : 1.2) : o.typ === 'zbrojeniownia' ? (wojna ? 4 : 1) : o.typ === 'warsztat' ? 2 : o.typ === 'port' ? (M.wolneKontrakty(stan, n) <= 0 ? 2.5 : 0.5) : o.typ === 'elektrownia' ? 1.5 : M.BUDYNKI[o.typ].coTure ? 1.2 : 0.6);
      const kand = N.obiekty.map((o, i) => ({ o, i, k: M.kosztRozbudowy(stan, n, i) })).filter(x => x.k && x.o.rozb !== stan.runda
        && N.skarb >= x.k.pieniadze * 1.4 + REZERWA + 25 && Object.entries(x.k.sur).every(([s, q]) => N.sur[s] >= q + (zuz[s] || 0) * 3))
        .sort((a, b) => waga(b.o) / b.k.pieniadze - waga(a.o) / a.k.pieniadze);
      if (kand.length && M.akcja(stan, n, { typ: 'rozbuduj', i: kand[0].i }).ok) return;
    }
    if (wojna && N.d.wojsko >= 2 && stac('zbrojeniownia', 1.2) && kup(stan, n, 'zbrojeniownia')) return;
    if (stac('firma', 1.4) && M.liczbaBudynkow(stan, n, 'firma', true) < 3 + N.d.gospodarka && kup(stan, n, 'firma')) return;
    if (stac('elektrownia', 1.5) && kup(stan, n, 'elektrownia')) return;
    if (N.skarb > 250 && stac('port', 2) && kup(stan, n, 'port')) return;
    // małe budynki (jeden na turę): najpierw te, które rozwijają dział potrzebny do zadania, potem warsztaty i reszta
    const waga = t => (Object.keys(M.BUDYNKI[t].coTure || {}).some(k => k in potrz.d) ? 3 : M.BUDYNKI[t].pkb ? 2 : M.BUDYNKI[t].pojemnosc ? 0.5 : 1) + M.los(stan) * 0.5;
    const male = Object.keys(M.BUDYNKI).filter(t => M.BUDYNKI[t].maly && !M.BUDYNKI[t].wybor).map(t => [t, waga(t)]).sort((a, b) => b[1] - a[1]);
    for (const [t] of male) if (stac(t, 1.5) && kup(stan, n, t)) return;
  }
  function kup(stan, n, typ, s) {
    const B = M.BUDYNKI[typ];
    if (B.max && M.liczbaBudynkow(stan, n, typ, true) >= B.max) return false;
    return M.akcja(stan, n, { typ: 'buduj', budynek: typ, s, tryb: 'budowa' }).ok;
  }

  function dyplomacja(stan, n, N, potrz) {
    const wrogowie = M.wrogowie(stan, n);
    // pokój, gdy wojna idzie źle albo nie ma jak walczyć
    const pat = M.patron(stan, n);
    for (const x of wrogowie) {
      const W = M.wojna(stan, n, x);
      if (!W) continue;
      const dl = stan.runda - W.od, moj = M.postep(stan, n, x), wyn = M.wynikWojny(stan, n, x);
      // wyraźne zwycięstwo: pokój pod warunkiem, że pokonany zostanie państwem satelickim
      if (wyn && moj >= 0 && (moj >= 50 || wyn.zajete > 0) && dl >= 2 && M.los(stan) < 0.3) { M.akcja(stan, n, { typ: 'pokoj', cel: x, warunek: 'satelita' }); continue; }
      if ((!M.styk(stan, n, x) && dl >= 2) || (moj < -35 && dl >= 3) || N.d.stabilnosc <= -3 || dl >= 12) {
        // klęska przy wspólnej granicy: czasem lepiej oddać się w zależność, niż stracić wszystko
        const poddanie = wyn && M.styk(stan, n, x) && (moj <= -50 || wyn.stracone > 0) && M.los(stan) < 0.5;
        if (M.los(stan) < 0.5) M.akcja(stan, n, poddanie ? { typ: 'pokoj', cel: x, warunek: 'poddanie' } : { typ: 'pokoj', cel: x });
      }
    }
    // państwo satelickie buntuje się, gdy patron słabnie
    if (pat && !wrogowie.length && N.d.stabilnosc > -2) {
      const P = stan.narody[pat];
      const slaby = M.silaWojska(stan, pat) < M.silaWojska(stan, n) * 0.9 || P.d.stabilnosc <= -3 || M.wrogowie(stan, pat).some(x => M.postep(stan, pat, x) <= -40);
      if (slaby && M.los(stan) < 0.2) wypowiedz(stan, n, pat);
    }
    // ultimatum wobec słabszego sąsiada: koncesja gospodarcza, wojskowa albo polityczna; po odmowie czasem wojna
    if (!wrogowie.length && !pat && N.ult !== stan.runda && N.d.wojsko >= 1 && M.los(stan) < 0.01 + N.agresja * 0.12) {
      const R = M.ZASADY.koncesje;
      const kand = M.sasiedniNarody(stan, n).filter(x => stan.narody[x].zyje && !M.wSojuszu(stan, n, x) && !M.maUmowe(stan, n, x) && M.relacja(stan, n, x) < 20
        && !(N.ultimata[x] && stan.runda - N.ultimata[x] < R.przerwa)).map(x => [x, M.szansaUltimatum(stan, n, x)]).filter(x => x[1] >= 0.45).sort((a, b) => b[1] - a[1]);
      if (kand.length) {
        const cel = kand[0][0];
        const rodzaje = ['gospodarcza', 'gospodarcza', 'wojskowa'].concat(M.sojusznicy(stan, cel).length ? ['polityczna'] : []).filter(r => !stan.koncesje.some(k => k.od === cel && k.dla === n && k.typ === r));
        if (rodzaje.length) {
          const w = M.akcja(stan, n, { typ: 'ultimatum', cel, rodzaj: rodzaje[Math.floor(M.los(stan) * rodzaje.length)] });
          if (w.ok && w.zgoda === false) { if (M.los(stan) < 0.1 + N.agresja * 0.6) wypowiedz(stan, n, cel); delete N.casus[cel]; }
        }
      }
    }
    // człowiek odrzucił ultimatum: jedna decyzja, czy spełnić groźbę
    for (const x of Object.keys(N.casus || {})) {
      if (N.casus[x] < stan.runda || !stan.narody[x].zyje || M.wWojnie(stan, n, x)) { delete N.casus[x]; continue; }
      if (stan.narody[x].gracz !== 'czlowiek') continue;
      if (!pat && M.przewaga(stan, n, x) >= 1.1 && M.los(stan) < 0.15 + N.agresja * 0.6) wypowiedz(stan, n, x);
      delete N.casus[x];
    }
    // nowa wojna – tylko państwa agresywne, z wojskiem i przewagą
    if (!pat && N.agresja > 0.04 && N.d.wojsko >= 2 && !M.wrogowie(stan, n).length && N.d.stabilnosc > -2 && M.los(stan) < N.agresja * 1.5) {
      const moja = M.silaWojska(stan, n);
      let najl = null, ocena = 0;
      for (const x of M.sasiedniNarody(stan, n)) {
        if (M.wSojuszu(stan, n, x)) continue;
        const rel = M.relacja(stan, n, x);
        if (rel > 20 || (rel > -10 && N.agresja < 0.2)) continue;   // przy neutralnych relacjach atakują tylko państwa agresywne
        let obrona = M.silaKoalicji(stan, x, n) * M.premiaObroncy(stan, x, n);
        if (M.wrogowie(stan, x).length) obrona *= 0.7;
        const stosunek = moja / obrona;
        if (stosunek >= 1.25 && stosunek * (1 - rel / 200) > ocena) { najl = x; ocena = stosunek * (1 - rel / 200); }
      }
      if (najl) wypowiedz(stan, n, najl);
    }
    // mobilizacja w czasie wojny, gdy są surowce
    if (wrogowie.length && (M.zd(stan, n).darmowaMobilizacja || (N.sur.zelazo >= 8 && N.sur.ropa >= 6))) M.akcja(stan, n, { typ: 'mobilizacja' });
    // umowy handlowe z przyjaznymi państwami
    if (M.wolneUmowy(stan, n) > 0 && M.los(stan) < (potrz.umowy > M.umowyNarodu(stan, n).length ? 0.6 : 0.2)) {   // handel się opłaca: podatki, tańsze kontrakty i miejsce na kolejny
      const kand = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !M.maUmowe(stan, n, x) && !M.wWojnie(stan, n, x)
        && M.relacja(stan, n, x) >= 0 && M.wolneUmowy(stan, x) > 0 && !stan.propozycje.some(p => p.od === n && p.do === x));
      if (kand.length) M.akcja(stan, n, { typ: 'umowa', cel: kand[Math.floor(M.los(stan) * kand.length)] });
    }
    // szukanie sojusznika przeciw wrogowi
    if (wrogowie.length && M.los(stan) < 0.15) {
      const wrog = wrogowie[0];
      const kand = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !M.wSojuszu(stan, n, x)
        && !M.wWojnie(stan, n, x) && M.relacja(stan, n, x) >= 30 && M.relacja(stan, x, wrog) < -20);
      if (kand.length) M.akcja(stan, n, { typ: 'sojusz', cel: kand[Math.floor(M.los(stan) * kand.length)] });
    }
    // pakt o nieagresji: słabsze państwo zabezpiecza się przed silniejszym, nieprzyjaznym sąsiadem
    if (!wrogowie.length && !pat && M.los(stan) < 0.025) {
      const moja = M.silaWojska(stan, n);
      const kand = M.sasiedniNarody(stan, n).filter(x => stan.narody[x].zyje && !M.pakt(stan, n, x) && !M.wSojuszu(stan, n, x) && !M.wWojnie(stan, n, x)
        && M.relacja(stan, n, x) > -50 && M.relacja(stan, n, x) < 20 && M.silaWojska(stan, x) > moja * 1.1 && !stan.propozycje.some(p => p.od === n && p.do === x))
        .sort((a, b) => M.silaWojska(stan, b) - M.silaWojska(stan, a));
      if (kand.length) M.akcja(stan, n, { typ: 'pakt', cel: kand[0] });
    }
    // sojusz w czasie pokoju: z bardzo bliskim partnerem (manewry, wywiad, tańsze kontrakty, technologia) – najwyżej dwóch sojuszników
    if (!wrogowie.length && !pat && M.sojusznicyTraktatowi(stan, n).length < 2 && M.los(stan) < 0.04) {
      const kand = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !M.wSojuszu(stan, n, x) && !M.wrogowie(stan, x).length && !M.patron(stan, x)
        && M.relacja(stan, n, x) >= 60 && M.sojusznicyTraktatowi(stan, x).length < 2 && !stan.propozycje.some(p => p.od === n && p.do === x));
      if (kand.length) M.akcja(stan, n, { typ: 'sojusz', cel: kand.sort((a, b) => M.relacja(stan, n, b) - M.relacja(stan, n, a))[0] });
    }
    // pomoc dla przyjaciół prowadzących wojnę z naszymi przeciwnikami (raz na rok)
    if (stan.kwartal === 2 && N.skarb > 120) {
      for (const x of Object.keys(stan.narody)) {
        if (x === n || !stan.narody[x].zyje || M.relacja(stan, n, x) < 50) continue;
        if (M.wrogowie(stan, x).some(w => M.relacja(stan, n, w) < -30)) { M.akcja(stan, n, { typ: 'dar', cel: x, kwota: Math.round(N.skarb * 0.08) }); break; }
      }
    }
    // własne cieśniny: blokada dla wrogów, zdjęcie blokady po pokoju
    for (const c of M.ciesninyNarodu(stan, n)) {
      for (const x of M.wrogowie(stan, n)) if (!stan.blokady.some(b => b.c === c && b.cel === x)) M.akcja(stan, n, { typ: 'blokuj', c, cel: x });
      for (const b of stan.blokady.filter(b => b.c === c && b.kto === n && !b.do)) {
        if (!M.wWojnie(stan, n, b.cel) && M.relacja(stan, n, b.cel) > -50) M.akcja(stan, n, { typ: 'odblokuj', c, cel: b.cel });
      }
    }
  }

  // Operacje tajne przeciw wrogom i rywalom
  function tajne(stan, n, N, wojna, potrz) {
    // finansowanie opozycji u wroga albo mocno skłóconego państwa; koniec, gdy brakuje pieniędzy albo stosunki się poprawiły
    const Ro = M.ZASADY.opozycja, finans = M.opozycjaNarodu(stan, n);
    for (const x of finans) if (N.skarb < 40 || (M.relacja(stan, n, x) > 0 && !M.wWojnie(stan, n, x))) M.akcja(stan, n, { typ: 'opozycjaStop', cel: x });
    if (N.d.wywiadZ >= 2 && N.skarb > 90 && M.opozycjaNarodu(stan, n).length < Ro.max && M.los(stan) < 0.12) {
      const cele = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !finans.includes(x) && (M.wWojnie(stan, n, x) || M.relacja(stan, n, x) <= -40)
        && M.skutecznoscOpozycji(stan, n, x) >= 0.5 && M.wykrycieOpozycji(stan, n, x) <= 0.15).sort((a, b) => stan.narody[a].d.stabilnosc - stan.narody[b].d.stabilnosc);
      if (cele.length) M.akcja(stan, n, { typ: 'opozycja', cel: cele[0] });
    }
    // zadanie wymaga udanych operacji: tania operacja przeciw państwu, z którym relacje są najgorsze
    if (potrz.ops > 0 && N.skarb > REZERWA + 60 + M.kosztOperacji(stan, n, 'wplywy') * 2) {
      const cele = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && !M.maUmowe(stan, n, x) && !M.wSojuszu(stan, n, x) && M.szansaOperacji(stan, n, x) >= 0.35)
        .sort((a, b) => M.relacja(stan, n, a) - M.relacja(stan, n, b) || M.szansaOperacji(stan, n, b) - M.szansaOperacji(stan, n, a));
      if (cele.length) { M.akcja(stan, n, { typ: 'operacja', rodzaj: M.los(stan) < 0.5 ? 'wplywy' : 'korupcja', cel: cele[0] }); return; }
    }
    if (N.d.wywiadZ < 1 || N.skarb < 65 || M.los(stan) > 0.15 + N.agresja * 0.3) return;
    const cele = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && (M.wWojnie(stan, n, x) || M.relacja(stan, n, x) <= -50)
      && M.szansaOperacji(stan, n, x) >= 0.4);
    if (!cele.length) return;
    const cel = cele[Math.floor(M.los(stan) * cele.length)], C = stan.narody[cel];
    let rodzaje = M.wWojnie(stan, n, cel) ? ['dywersja', 'dywersjaF', 'dywersjaL', 'sabotaz', 'terror'].filter(r => { const d = M.OPERACJE[r].dzial; return !d || M.poziomy(C)[d] > M.minPoziom(d); }) : ['terror', 'korupcja', 'wplywy', 'sabotaz'];
    if (C.d.technologia > N.d.technologia + 1) rodzaje.push('kradziez');
    M.akcja(stan, n, { typ: 'operacja', rodzaj: rodzaje[Math.floor(M.los(stan) * rodzaje.length)], cel });
  }

  global.MocarstwaAI = AI;
  if (typeof module !== 'undefined') module.exports = AI;
})(typeof window !== 'undefined' ? window : globalThis);
