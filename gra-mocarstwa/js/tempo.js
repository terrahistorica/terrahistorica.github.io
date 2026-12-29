// ============================================================================
//  MOCARSTWA – szybsza i wygodniejsza gra: kierunek państwa (trzy stałe premie w trakcie partii), lista budowy (przypomnienie),
//  powtarzanie zakupów z poprzedniej tury, stały zapas surowców na budowy
//  Okna: js/okno-tempa.js. Objaśnienia: js/opisy.js.
//  Stan: N.kier = [wybrane kierunki], N.lista = [pozycja], N.zkp = { r, l: [pozycja] } zakupy tej tury, N.zkpP = [pozycja] z poprzedniej,
//    N.auto.min = { surowiec: ile jednostek trzymać }; pozycja = { co: 'buduj'|'rozbuduj'|'miasto'|'zamow'|'notatka', typ, s, m, poza, ile, t }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr } = W;
  const F = Z.ZASADY.tempo = {
    kierunek: [8, 18, 28],                 // tury, w których państwo wybiera kierunek
    lista: 30, notatka: 80, minimum: [0, 5, 10, 20, 40] // najwięcej pozycji na liście; do wyboru stały zapas surowca (jednostki)
  };
  const zle = blad => ({ ok: false, blad }), czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); };

  // ---- Kierunek państwa -----------------------------------------------------------------------------------------------------
  Z.KIERUNKI = [
    { przemysl: { nazwa: 'Kraj fabryk', ikona: '🏭', mod: { podatki: 0.06, budowa: 0.06 } }, armia: { nazwa: 'Naród pod bronią', ikona: '🪖', mod: { sila: 0.06, rekrut: 0.1, sprzet: 0.04 } }, szkola: { nazwa: 'Kraj szkół', ikona: '🎓', mod: { nauka: 0.2, podatki: 0.02 } } },
    { handel: { nazwa: 'Światowy handel', ikona: '🚢', mod: { kontrakty: 0.12, zagranica: 0.2, podatki: 0.03 } }, wplywy: { nazwa: 'Głos świata', ikona: '🌐', mod: { wplywy: 0.12, poparcie: 0.4 } }, twierdza: { nazwa: 'Tajne państwo', ikona: '🕵️', mod: { wywiad: 0.15, duchy: 0.1, sila: 0.04 } } },
    { potega: { nazwa: 'Machina wojenna', ikona: '⚙️', mod: { fabryki: 0.25, sprzet: 0.08, sila: 0.04 } }, dobrobyt: { nazwa: 'Państwo dobrobytu', ikona: '🏡', mod: { podatki: 0.08, poparcie: 0.6 } }, wiedza: { nazwa: 'Mocarstwo wiedzy', ikona: '🔬', mod: { nauka: 0.25, budowa: 0.05, podatki: 0.03 } } }
  ];
  const zKierunkami = stan => !stan.misja && !stan.org;
  // którego kierunku można teraz wybrać (0–2) albo null
  Z.kierunekDoWyboru = function (stan, n) { const N = stan.narody[n], i = (N.kier || []).length; return zKierunkami(stan) && Z.mocarstwo(stan, n) && N.kr && i < F.kierunek.length && stan.runda >= F.kierunek[i] ? i : null; };
  AKCJE.kierunekPanstwa = function (stan, n, a, N) {
    const i = Z.kierunekDoWyboru(stan, n); if (i === null) return zle(`Następny wybór: tura ${F.kierunek[(N.kier || []).length] || '–'}.`);
    if (!Object.hasOwn(Z.KIERUNKI[i], a.k || '')) return zle('Nie ma takiego kierunku.');
    (N.kier = N.kier || []).push(a.k); Z.przeliczKraj(stan, n);
    return { ok: true, tekst: `Kierunek państwa: ${Z.KIERUNKI[i][a.k].nazwa}.` };
  };
  Z.haki.kraj.push((stan, n, dodaj) => { (stan.narody[n].kier || []).forEach((k, i) => { const K = Z.KIERUNKI[i][k]; if (K) dodaj(K.nazwa.toLowerCase(), {}, K.mod); }); });
  const WG_CHARAKTERU = { zdobywca: ['armia', 'twierdza', 'potega'], kupiec: ['przemysl', 'handel', 'dobrobyt'], dyplomata: ['szkola', 'wplywy', 'dobrobyt'], strateg: ['przemysl', 'twierdza', 'potega'], msciwy: ['armia', 'twierdza', 'potega'], samotnik: ['przemysl', 'handel', 'wiedza'], honorowy: ['armia', 'wplywy', 'dobrobyt'], kaprysny: ['szkola', 'handel', 'wiedza'] };
  Z.haki.tura.push((stan, n, N) => { if (czlowiek(N) || !Z.mocarstwo(stan, n)) return; const i = Z.kierunekDoWyboru(stan, n); if (i !== null) { (N.kier = N.kier || []).push((WG_CHARAKTERU[N.os] || WG_CHARAKTERU.strateg)[i]); Z.przeliczKraj(stan, n); } });

  // ---- Pozycje: wspólny zapis zakupu na liście i w powtórce ----------------------------------------------------------------------
  const naTyp = (N, x) => N.obiekty.map((o, i) => ({ o, i })).filter(({ o }) => o.typ === x.typ && !o.wl && !o.sab && !o.fuz && (!x.m || o.m === x.m)).sort((a, b) => (a.o.poz || 1) - (b.o.poz || 1));
  Z.nazwaPozycji = function (stan, x) {
    if (x.co === 'notatka') return x.t;
    const m = x.m && Z.miasto(stan, x.m), gdzie = m ? ` (${m.n})` : '', ile = x.ile > 1 ? `${x.ile}× ` : '';
    return ile + (x.co === 'zamow' ? Z.nazwaSprzetu(stan, x.typ) : x.co === 'miasto' ? `Rozbudowa miasta${gdzie}` : `${x.co === 'rozbuduj' ? 'Rozbudowa: ' : ''}${Z.BUDYNKI[x.typ].nazwa}${x.s ? ` – ${Z.SUROWCE[x.s].nazwa.toLowerCase()}` : ''}${gdzie}`);
  };
  // koszt jednej sztuki (sprzęt: całej partii) albo null, gdy nie ma czego kupić
  Z.kosztPozycji = function (stan, n, x) {
    const N = stan.narody[n]; if (x.co === 'notatka') return null;
    if (x.co === 'buduj') return Z.kosztBudowy(stan, n, x.typ, 'budowa', x.s || undefined);
    if (x.co === 'rozbuduj') { const l = naTyp(N, x); for (const { i } of l) { const k = Z.kosztRozbudowy(stan, n, i); if (k) return Object.assign({ i }, k); } return null; }
    if (x.co === 'miasto') return Z.kosztMiasta(stan, n, x.m);
    return Z.kosztZamowienia(stan, n, x.typ, x.ile, x.od || n);
  };
  Z.brakiPozycji = function (stan, n, x) {   // czego brakuje, żeby kupić to teraz: { pieniadze, sur } albo null
    const N = stan.narody[n], k = Z.kosztPozycji(stan, n, x); if (!k) return null; const sur = {};
    for (const [s, q] of Object.entries(k.sur || {})) if (N.sur[s] < q) sur[s] = zaokr(q - N.sur[s], 100);
    const p = zaokr(Math.max(0, k.pieniadze - N.skarb)); return p > 0 || Object.keys(sur).length ? { pieniadze: p, sur } : null;
  };
  function poprawna(stan, n, x) {
    if (!x || typeof x !== 'object') return null; if (x.co === 'notatka') { const t = String(x.t || '').trim().slice(0, F.notatka); return t ? { co: 'notatka', t } : null; } const ile = Math.max(1, Math.min(x.co === 'zamow' ? 100000 : 20, Math.floor(+x.ile) || 1));
    if (x.co === 'zamow') return Object.hasOwn(Z.SPRZET, x.typ || '') ? Object.assign({ co: 'zamow', typ: x.typ, ile }, x.od && stan.narody[x.od] && x.od !== n ? { od: x.od } : {}) : null;
    const m = x.m && Z.miasto(stan, x.m); if (x.m && (!m || m.kto !== n)) return null;
    if (x.co === 'miasto') return m ? { co: 'miasto', m: x.m, ile } : null;
    if (!['buduj', 'rozbuduj'].includes(x.co) || !Object.hasOwn(Z.BUDYNKI, x.typ || '')) return null; const B = Z.BUDYNKI[x.typ];
    const w = { co: x.co, typ: x.typ, ile }; if (x.co === 'buduj' && B.wybor) { if (!Z.KOPALINY.includes(x.s)) return null; w.s = x.s; } if (m) w.m = x.m; if (x.co === 'buduj' && x.poza !== undefined && x.poza !== null) w.poza = !!x.poza; return w;
  }
  // kupuje jedną sztukę (sprzęt: całą partię)
  function kup(stan, n, x) {
    if (x.co === 'buduj') return Z.akcja(stan, n, Object.assign({ typ: 'buduj', budynek: x.typ, tryb: 'budowa', s: x.s || null }, x.m ? { m: x.m } : {}, x.poza !== undefined ? { poza: x.poza } : {}));
    if (x.co === 'rozbuduj') { const k = Z.kosztPozycji(stan, n, x); return k ? Z.akcja(stan, n, { typ: 'rozbuduj', i: k.i }) : zle('Nie ma czego rozbudować.'); }
    if (x.co === 'miasto') return Z.akcja(stan, n, { typ: 'rozbudujMiasto', m: x.m });
    return Z.akcja(stan, n, Object.assign({ typ: 'zamow', sprzet: x.typ, ile: x.ile }, x.od ? { od: x.od } : {}));
  }

  // ---- Lista budowy: przypomnienie gracza, co chce zrobić. Gra niczego z niej sama nie kupuje ------------------------------------------------
  const razem = (stan, l) => { const w = new Map(); for (const x of l) { const k = Z.nazwaPozycji(stan, Object.assign({}, x, { ile: 1 })); w.set(k, (w.get(k) || 0) + (x.ile || 1)); } return [...w].map(([k, q]) => (q > 1 ? `${q}× ${k}` : k)).join(', '); };
  let zapisuj = true;
  Z.haki.poczatek.push((stan, n, N) => {
    if (!czlowiek(N) || N.zestawy) return;
    if (N.zkp && N.zkp.r < stan.runda) { N.zkpP = N.zkp.l; delete N.zkp; }
  });
  AKCJE.lista = function (stan, n, a, N) {
    const l = N.lista || [];
    if (a.co === 'dodaj') { const x = poprawna(stan, n, a.x); if (!x) return zle('Nie da się tego dodać.'); if (l.length >= F.lista) return zle(`Na liście mieści się ${F.lista} pozycji.`); N.lista = l.concat(x); return { ok: true, tekst: `Na liście: ${Z.nazwaPozycji(stan, x)}.` }; }
    if (!l.length) return zle('Lista jest pusta.');
    if (a.co === 'czysc') { delete N.lista; return { ok: true, tekst: 'Lista wyczyszczona.' }; }
    const i = Math.floor(+a.i); if (!(i >= 0 && i < l.length)) return zle('Nie ma takiej pozycji.');
    if (a.co === 'usun') { l.splice(i, 1); if (!l.length) delete N.lista; return { ok: true, tekst: 'Usunięto z listy.' }; }
    if (a.co === 'wyzej' && i > 0) { [l[i - 1], l[i]] = [l[i], l[i - 1]]; return { ok: true, tekst: 'Przesunięto.' }; }
    if (a.co === 'kup') {   // ręczny zakup jednej pozycji: po nim znika z listy albo zostaje o jedną sztukę mniej
      const x = l[i]; if (x.co === 'notatka') return zle('To tylko notatka.'); const w = kup(stan, n, x); if (!w.ok) return w;
      const j = (N.lista || []).indexOf(x); if (j >= 0) { if (x.co !== 'zamow' && x.ile > 1) x.ile--; else N.lista.splice(j, 1); if (!N.lista.length) delete N.lista; } return w;
    }
    return zle('Nie da się.');
  };
  // stare zapisy: lista nie kupuje już sama, a budynki usunięte z gry znikają z list
  { const dostosuj = Z.dostosujZapis, jest = x => (x.co !== 'buduj' && x.co !== 'rozbuduj') || Object.hasOwn(Z.BUDYNKI, x.typ || '');
    Z.dostosujZapis = stan => { const s = dostosuj(stan); if (s && s.narody) for (const N of Object.values(s.narody)) { delete N.listaStop; if (N.lista) { N.lista = N.lista.filter(jest); if (!N.lista.length) delete N.lista; } if (N.zkp) N.zkp.l = N.zkp.l.filter(jest); if (N.zkpP) N.zkpP = N.zkpP.filter(jest); } return s; }; }

  // ---- Powtórka zakupów z poprzedniej tury ---------------------------------------------------------------------------------------------------------
  // przed rozbudową zapamiętuje rodzaj budynku: po niej numer mógłby wskazywać co innego
  Z.haki.akcja.push((stan, n, a, w, N) => {
    if (!zapisuj || !czlowiek(N) || !w.ok) return; let x = null;
    if (a.typ === 'buduj' && a.tryb !== 'kupno') x = { co: 'buduj', typ: a.budynek, s: a.s || undefined, m: a.m, poza: a.poza, ile: 1 };
    else if (a.typ === 'rozbuduj' && N.obiekty[a.i]) x = { co: 'rozbuduj', typ: N.obiekty[a.i].typ, ile: 1 };
    else if (a.typ === 'rozbudujMiasto') x = { co: 'miasto', m: a.m, ile: 1 }; else if (a.typ === 'zamow') x = { co: 'zamow', typ: a.sprzet, od: a.od, ile: +a.ile };
    if (x) x = poprawna(stan, n, x); if (!x) return;
    if (!N.zkp || N.zkp.r !== stan.runda) { if (N.zkp) N.zkpP = N.zkp.l; N.zkp = { r: stan.runda, l: [] }; }
    const { ile, ...r } = x, klucz = JSON.stringify(r), jest = N.zkp.l.find(y => { const { ile: _, ...q } = y; return JSON.stringify(q) === klucz; }); if (jest) jest.ile += ile; else if (N.zkp.l.length < 30) N.zkp.l.push(x);
  });
  Z.zakupyPoprzednie = (stan, n) => { const N = stan.narody[n]; return (N.zkp && N.zkp.r < stan.runda ? N.zkp.l : N.zkpP) || []; };
  AKCJE.powtorz = function (stan, n, a, N) {
    const l = Z.zakupyPoprzednie(stan, n).map(x => Object.assign({}, x)); if (!l.length) return zle('W poprzedniej turze nic nie kupiono.');
    const byl = N.skarb, kupione = []; let nie = 0, powod = ''; const kupuj = x => { const w = kup(stan, n, x); if (!w.ok && !powod) powod = w.blad; return w.ok; };
    for (const x of l) { if (x.co === 'zamow') { if (kupuj(x)) kupione.push(x); else nie++; continue; } let ile = 0; while (ile < x.ile && kupuj(x)) ile++; if (ile) kupione.push(Object.assign({}, x, { ile })); nie += x.ile - ile; }
    return kupione.length ? { ok: true, tekst: `Powtórzono: ${razem(stan, kupione)} (${Z.kasa(zaokr(byl - N.skarb))}).${nie ? ` Bez ${nie}: ${powod}` : ''}` } : zle(powod || 'Nie udało się nic kupić.');
  };

  // ---- Stały zapas surowca (na budowy i zbrojenia): automat podpisuje kontrakt, gdy w magazynie jest mniej ------------------------------------------
  { const automat = AKCJE.automat;
    AKCJE.automat = function (stan, n, a, N) {
      if (a.co !== 'minimum') return automat(stan, n, a, N); if (!Z.SUROWCE[a.s] || Z.SUROWCE[a.s].spec || !F.minimum.includes(+a.ile)) return zle('Nie ma takiego automatu.');
      const A = N.auto = N.auto || { zapas: {} }; A.min = A.min || {}; if (+a.ile) A.min[a.s] = +a.ile; else delete A.min[a.s]; if (!Object.keys(A.min).length) delete A.min;
      return { ok: true, tekst: `${Z.SUROWCE[a.s].nazwa}: ${+a.ile ? `stały zapas ${Z.ilosc(a.s, +a.ile)}` : 'bez stałego zapasu'}.` };
    }; }
  Z.haki.poczatek.push((stan, n, N) => {
    if (!czlowiek(N) || N.zestawy || !N.auto || !N.auto.min) return; const zuz = Z.zuzycie(stan, n).razem, wyd = Z.wydobycie(stan, n);
    for (const [s, cel] of Object.entries(N.auto.min)) {
      const naTure = (wyd[s] || 0) + Z.zKontraktow(stan, n, s) - (zuz[s] || 0), brak = cel - N.sur[s] - Z.wDrodze(stan, n, s) - Math.max(0, naTure) * 2; if (brak < 1) continue;
      const o = Z.ofertyKontraktow(stan, n, s).filter(q => !q.odmowa && q.wolne >= 1).sort((a, b) => a.cena - b.cena)[0], ile = o ? Math.floor(Math.min(o.wolne, Math.ceil(Math.max(0, -naTure) + brak / 3))) : 0;
      const w = ile >= 1 ? Z.akcja(stan, n, { typ: 'kontrakt', od: o.od, s, ile, tury: 4 }) : zle('nikt nie sprzedaje');
      raport(N, w.ok ? `🔁 Stały zapas: ${Z.SUROWCE[s].nazwa} – nowy kontrakt, ${stan.narody[o.od].nazwa}.` : `⚠ Stały zapas: ${Z.SUROWCE[s].nazwa} – ${w.blad.replace(/\.$/, '')}.`);
    }
  });

  // ---- Doradca ----
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    const i = Z.kierunekDoWyboru(stan, n); if (i !== null) dodaj({ id: 'kierp', w: 88, t: `Wybierz kierunek państwa: ${Object.values(Z.KIERUNKI[i]).map(k => k.nazwa.toLowerCase()).join(', ')}.`, okno: 'kierunek', wazne: true });
  });
})(typeof window !== 'undefined' ? window : globalThis);
