// ============================================================================
//  MOCARSTWA – tryb kontynentu (24.12.2026): gra z danego roku, ale tylko na jednym kontynencie
//  Z każdego scenariusza (1914, 1936, 1945, 1962, 2026) powstaje mniejszy: państwa z wybranego kontynentu, a kolonie jako osobne kraje.
//  Gra 8–12 państw (człowiek wybiera dowolne), o resztę walczą na wpływy. Świat poza kontynentem to tylko rynek światowy.
//  Pochodny scenariusz ma nazwę k_ROK_KONTYNENT_PAŃSTWO.PAŃSTWO… – z niej samej da się go odtworzyć, więc zapis gry trzyma tylko nazwę.
//  Nowa gra: Z.nowaGra({ scenariusz: '2026', kontynent: 'europa', gracze: ['POL'], … }). Miasta małych krajów: scenariusze/kontynenty.js.
//  Musi być wczytany po js/drogi.js, a przed js/ai.js.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, { zaokr, calk } = W;
  const F = Z.ZASADY.kontynent = {
    gra: { od: 8, do: 12, naPanstwo: 4.2 },        // jedno grające państwo na tyle krajów kontynentu
    // jeden mały bonus na państwo (dział, ile kroków)
    bonusy: [['wojsko', 1], ['wywiadZ', 1], ['wywiadW', 1], ['gospodarka', 0.5], ['dyplomacja', 1], ['technologia', 1], ['stabilnosc', 1]],
    zloza: { min: 15, max: 17, puste: 1 },         // suma wielkości złóż (0–5) każdego grającego państwa
    eksporterow: 3,                                // co najmniej tylu neutralnych sprzedaje każdy surowiec
    // progi dróg: udział = liczba / liczba grających państw; imperium i cienie – sztuki na jedno grające państwo
    progi: { hegemon: 2.4, gospodarka: 1.45, imperium: 0.85, cien: 0.36, kworum: 0.5, bankier: 0.7 },
    wylaczone: ['nauka', 'odkrywca', 'apokalipsa'],
    // rynek światowy: zakup od ręki (dostawa w następnej turze), drożej niż w kontrakcie; na surowiec i razem na turę
    rynek: { cena: 1.45, ile: 5, razem: 12 }
  };
  Z.KONTYNENTY = {
    europa: { nazwa: 'Europa', czego: 'Europy', gdzie: 'w Europie', widok: [[34, -13], [68, 42]] },
    afryka: { nazwa: 'Afryka', czego: 'Afryki', gdzie: 'w Afryce', widok: [[-35, -20], [37, 54]] },
    ameryki: { nazwa: 'Ameryki', czego: 'Ameryk', gdzie: 'w Amerykach', widok: [[-54, -128], [58, -34]] },
    azja: { nazwa: 'Azja i Australia', czego: 'Azji i Australii', gdzie: 'w Azji i Australii', widok: [[-44, 32], [56, 178]] }
  };
  const tajne = (klucz, w) => { let h = 2166136261; for (const c of klucz + '|' + w) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ (h >>> 13)) >>> 0; };
  // kontynent według położenia (środek terytorium)
  const AFRYKA = ['ERI', 'SDN', '531', '625'], BEZ = ['ATF'];   // BEZ: bezludne wyspy – nie grają
  Z.kontynentPunktu = ([a, b], t) => (b < -30 && !(b < -130 && a < 30) ? 'ameryki' : b < -130 || (b >= 130 && a < 0) ? 'azja' : a >= 35.5 && b < 41 ? 'europa' : a >= 43.3 && b < 50 ? 'europa' : a >= 50 && b < 64 ? 'europa'
    : b >= 58 ? 'azja' : (a >= 12.5 && b >= 34.5 && !AFRYKA.includes(t)) || (a >= 34.5 && b >= 32) ? 'azja' : 'afryka');

  // ---- Kraje kontynentu: { narody: { id: { nazwa, kolor, stolica, agresja, kol } }, t: { terytorium: właściciel } } ----
  const pamKraje = {};
  const daneB = B => B.dane || B.id;
  Z.krajeKontynentu = function (baza, k) {
    const kl = baza + '|' + k; if (pamKraje[kl]) return pamKraje[kl];
    const B = global.SCENARIUSZE[baza], narody = {}, t = {};
    for (const [id, T] of Object.entries(B.terytoria)) {
      if (BEZ.includes(id)) continue;
      const N = B.narody[T.w], dom = Z.kontynentPunktu(B.terytoria[N.stolica].s, N.stolica) === k;
      if (N.stolica !== id && Z.kontynentPunktu(T.s, id) !== k) continue;
      if (N.stolica === id && !dom) continue;
      if (dom) { t[id] = T.w; narody[T.w] = narody[T.w] || Object.assign({}, N); continue; }
      // kolonia albo zamorska część obcego państwa: osobny kraj pod własną nazwą
      const n = B.narody[id] ? id + 'k' : id, h = tajne(id, 'kolor');
      t[id] = n; narody[n] = { nazwa: T.n, kolor: kolor(h % 360, 32 + h % 23, 48 + (h >> 9) % 16), stolica: id, agresja: 0.05 + (h % 5) / 100, kol: T.w };
    }
    return (pamKraje[kl] = { narody, t });
  };
  function kolor(h, s, l) {
    s /= 100; l /= 100; const a = s * Math.min(l, 1 - l), f = n => { const q = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(q - 3, 9 - q, 1)))).toString(16).padStart(2, '0'); };
    return '#' + f(0) + f(8) + f(4);
  }
  // ważność kraju: przybliżona powierzchnia (otoczka), wyspy na linii zmiany daty i Grenlandia mało, kraje niepodległe przed koloniami – komputer dostaje największe i znane mocarstwa
  function wielkosc(B, K, n) {
    const kszt = (global.KSZTALTY || {})[daneB(B)] || {}; let s = 0;
    for (const t in K.t) if (K.t[t] === n) { const h = (kszt[t] || {}).h; if (!h || B.terytoria[t].n === 'Grenlandia' || Math.max(...h.map(p => p[1])) - Math.min(...h.map(p => p[1])) > 170) { s += 1; continue; } let p = 0; for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length]; p += a[1] * b[0] - b[1] * a[0]; } s += Math.abs(p) / 2 * Math.cos(h[0][0] * Math.PI / 180); }
    return s * (K.narody[n].kol ? 1 : 4);
  }
  // kto gra: wybrani ludzie i dobrani rywale (najpierw mocarstwa ze zwykłej gry, potem największe kraje)
  Z.graczeKontynentu = function (baza, k, ludzie) {
    const B = global.SCENARIUSZE[baza], K = Z.krajeKontynentu(baza, k), l = Object.keys(K.narody), ile = Math.max(F.gra.od, Math.min(F.gra.do, Math.round(l.length / F.gra.naPanstwo)));
    const w = ludzie.filter(n => K.narody[n]), kand = l.filter(n => !w.includes(n)).map(n => ({ n, o: (B.grywalne.includes(n) ? 1e6 : 0) + wielkosc(B, K, n) })).sort((a, b) => b.o - a.o || (a.n < b.n ? -1 : 1));
    return w.concat(kand.slice(0, Math.max(0, ile - w.length)).map(x => x.n));
  };
  Z.idKontynentu = (baza, k, gracze) => ['k', baza, k].concat(gracze && gracze.length ? gracze.join('.') : []).join('_');

  // ---- Miasta: grające państwo ma trzy, neutralne dwa ----
  const odl = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos(a[0] * Math.PI / 180));
  const zTekstu = tx => { let x = (global.KONTYNENTY_MIASTA || {})[tx] || ''; if (x[0] === '=') x = global.KONTYNENTY_MIASTA[x.slice(1)] || ''; return x.split(', ').filter(Boolean).map(q => { const m = q.match(/^(.*) (-?[\d.]+) (-?[\d.]+)$/); return { n: m[1], p: [+m[2], +m[3]] }; }); };
  function miastaKraju(B, K, n, ile) {
    const D = daneB(B), M0 = (global.MIASTA || {})[D] || {}, MT = (global.MIASTA_TERYTORIA || {})[D] || {}, N = K.narody[n], ter = Object.keys(K.t).filter(t => K.t[t] === n).sort((a, b) => (b === N.stolica) - (a === N.stolica)), l = [];
    const morze = (t, p) => ((MT[t] || {}).w || []).some(q => odl(q, p) <= 0.8) ? 1 : 0;
    const dodaj = (x, t, odstep) => { if (l.length < ile && !l.some(y => y.n === x.n || odl(y.p, x.p) < odstep)) l.push({ n: x.n, p: x.p.slice(), t, morze: x.morze === undefined ? morze(t, x.p) : x.morze }); };
    for (const x of M0[N.kol || n] || []) if (ter.includes(x.t)) dodaj(x, x.t, 0);
    for (const t of ter) for (const x of zTekstu(B.terytoria[t].n)) dodaj(x, t, l.length ? 0.12 : 0);
    for (const t of ter) for (const x of (MT[t] || {}).k || []) dodaj({ n: x[0], p: [x[1], x[2]] }, t, 0.5);
    // brakuje: miejsca wewnątrz granic, jak najdalej od pozostałych miast
    for (let i = 1; l.length < ile && i < 4; i++) {
      const t = ter[(i - 1) % ter.length], m = (((global.KSZTALTY || {})[D] || {})[t] || {}).m || [], p = m.map(q => [q, Math.min(...l.map(y => odl(y.p, q)), 99)]).sort((a, b) => b[1] - a[1])[0], s = B.terytoria[t].s;
      dodaj({ n: l.length ? 'Nowe Miasto' + (i > 1 ? ' ' + i : '') : B.terytoria[t].n, p: p ? p[0] : [s[0] + 0.15 * i, s[1] + 0.15 * i] }, t, 0);
    }
    return l;
  }
  // ---- Złoża grającego państwa: prawdziwe, wyrównane do tej samej sumy ----
  function zlozaKraju(B, K, n) {
    const D = daneB(B), baza = ((global.ZLOZA || {})[D] || {})[n], z = {}, Q = F.zloza;
    for (const s of Z.KOPALINY) z[s] = baza ? baza[s] || 0 : 0;
    if (!baza) for (const [s, T] of Object.entries((global.EKSPORT || {})[D] || {})) if (z[s] !== undefined) for (const [t, v] of Object.entries(T)) if (K.t[t] === n) z[s] = Math.min(5, Math.max(z[s], 2 + Math.round(v / 3)));
    const kol = Z.KOPALINY.slice().sort((a, b) => tajne(n, a) - tajne(n, b)), suma = () => Object.values(z).reduce((a, b) => a + b, 0);
    // co trzeba mieć na życie: węgiel, żelazo, ropa i gaz łatwiej o większe złoże niż uran, kobalt czy metale rzadkie
    const chetnie = kol.slice().sort((a, b) => ['uran', 'rzadkie', 'kobalt', 'zloto'].includes(a) - ['uran', 'rzadkie', 'kobalt', 'zloto'].includes(b));
    for (let i = 0; suma() < Q.min && i < 60; i++) { const s = chetnie[i % chetnie.length], gl = i % chetnie.length; if (z[s] < (gl < 2 ? 4 : gl < 4 ? 3 : 2)) z[s]++; }
    while (suma() > Q.max) { const s = kol.slice().sort((a, b) => z[b] - z[a])[0]; z[s]--; }
    return z;
  }
  // ---- Eksport surowców: neutralne kraje kontynentu; każdy surowiec ma co najmniej kilku sprzedawców ----
  function eksportKontynentu(B, K, graja) {
    const D = daneB(B), w = {}, neutralne = Object.keys(K.t).filter(t => !graja.includes(K.t[t]) && K.narody[K.t[t]].stolica === t);
    for (const [s, T] of Object.entries((global.EKSPORT || {})[D] || {})) {
      const x = w[s] = Object.fromEntries(Object.entries(T).filter(([t]) => K.t[t] && !graja.includes(K.t[t]))), ile = Math.min(neutralne.length, Math.max(F.eksporterow, Math.round(neutralne.length / 6)));
      for (const t of neutralne.slice().sort((a, b) => tajne(a, s) - tajne(b, s))) { if (Object.keys(x).length >= ile) break; if (!x[t]) x[t] = 2 + tajne(t, 'ile' + s) % 2; }
    }
    return w;
  }

  // ---- Pochodny scenariusz ----
  const wpisz = (tab, id, v) => { const T = global[tab] = global[tab] || {}; if (!Object.hasOwn(T, id)) Object.defineProperty(T, id, { value: v, enumerable: false, configurable: true, writable: true }); };   // niewidoczny na listach scenariuszy
  Z.scenKontynentu = function (id) {
    const S0 = (global.SCENARIUSZE || {})[id]; if (S0) return S0;
    const cz = String(id).split('_'), B = cz[0] === 'k' && global.SCENARIUSZE[cz[1]], C = Object.hasOwn(Z.KONTYNENTY, cz[2] || '') && Z.KONTYNENTY[cz[2]]; if (!B || !C) return undefined;
    const K = Z.krajeKontynentu(cz[1], cz[2]), graja = cz[3] ? cz.slice(3).join('_').split('.').filter(n => K.narody[n]) : Object.keys(K.narody), pelny = !!cz[3], ile = Math.max(1, pelny ? graja.length : Z.graczeKontynentu(cz[1], cz[2], []).length), P = F.progi, D = daneB(B);
    const terytoria = {}, wsz = Object.keys(K.narody).length;
    for (const [t, w] of Object.entries(K.t)) terytoria[t] = Object.assign({}, B.terytoria[t], { w, sas: Object.fromEntries(Object.entries(B.terytoria[t].sas || {}).filter(([x]) => K.t[x])) });
    const sc = {
      id, dane: id, epoka: Z.epoka({ scenariusz: B.id }), kontynent: cz[2], baza: cz[1], mapa: B.mapa, rok: B.rok, kwartal: B.kwartal, nazwa: `${C.nazwa} ${B.rok}`,
      opis: `${B.nazwa}, ale tylko ${C.gdzie}: ${wsz} krajów. ${ile} państw gra o zwycięstwo z równymi siłami, reszta jest neutralna. Świat poza kontynentem to tylko rynek surowców.`,
      ciesniny: Object.fromEntries(Object.entries(B.ciesniny || {}).filter(([, t]) => K.t[t])), narody: K.narody, terytoria, grywalne: graja,
      wojny: [], sojusze: [], relacje: [],   // każdy zaczyna sam: bez dawnych sojuszy, wojen i uraz
      progi: { hegemon: Math.min(0.6, P.hegemon / ile), gospodarka: Math.min(0.5, P.gospodarka / ile), imperium: Math.max(4, Math.round(P.imperium * ile)), cien: Math.max(3, Math.round(P.cien * ile)), kworum: P.kworum, bankier: P.bankier }
    };
    if (B.atom !== undefined) sc.atom = B.atom;
    wpisz('SCENARIUSZE', id, sc);
    wpisz('MIASTA', id, Object.fromEntries(Object.keys(K.narody).map(n => [n, miastaKraju(B, K, n, graja.includes(n) ? 3 : 2)])));
    wpisz('ZLOZA', id, Object.fromEntries(graja.map(n => [n, zlozaKraju(B, K, n)])));
    wpisz('EKSPORT', id, pelny ? eksportKontynentu(B, K, graja) : {});
    wpisz('BONUSY_STALE', id, Object.fromEntries(graja.map(n => { const b = F.bonusy[tajne(n + cz[1], 'bonus') % F.bonusy.length]; return [n, { bonusy: { [b[0]]: b[1] } }]; })));
    for (const x of ['KSZTALTY', 'MIASTA_TERYTORIA']) wpisz(x, id, (global[x] || {})[D] || {});
    for (const x of ['ZYZNOSC', 'USTROJ_KRAJU']) if (Z[x] && !Z[x][id]) Object.defineProperty(Z[x], id, { value: Z[x][D] || {}, enumerable: false });
    return sc;
  };
  Z.kontynent = stan => (stan && (Z.scen(stan) || {}).kontynent) || null;

  // nazwy dróg i opisy mówią o kontynencie zamiast o świecie
  const NAZWY = { przywodca: ['nazwa', 'Przywódca świata', 'Przywódca kontynentu'], gospodarka: ['opis', 'udział w PKB świata', 'udział w PKB kontynentu'], bankier: ['nazwa', 'Bankier świata', 'Bankier kontynentu'] };
  for (const [id, [pole]] of Object.entries(NAZWY)) if (Z.DROGI[id]) NAZWY[id][1] = Z.DROGI[id][pole];
  const nazwij = stan => { const k = !!Z.kontynent(stan); for (const [id, [pole, swiat, kont]] of Object.entries(NAZWY)) if (Z.DROGI[id]) Z.DROGI[id][pole] = k ? kont : swiat; };
  { const nowa = Z.nowaGra, dostosuj = Z.dostosujZapis;
    Z.nowaGra = function (ust) {
      if (ust.kontynent && Object.hasOwn(Z.KONTYNENTY, ust.kontynent)) {
        const id = Z.idKontynentu(ust.scenariusz, ust.kontynent, ust.podglad ? null : Z.graczeKontynentu(ust.scenariusz, ust.kontynent, ust.gracze || [])); Z.scenKontynentu(id);
        ust = Object.assign({}, ust, { scenariusz: id });
      } else if (!global.SCENARIUSZE[ust.scenariusz]) Z.scenKontynentu(ust.scenariusz);
      if (global.SCENARIUSZE[ust.scenariusz].kontynent) ust = Object.assign({}, ust, { wylaczone: [...new Set((ust.wylaczone || []).concat(F.wylaczone))] });
      const s = nowa(ust); nazwij(s); return s;
    };
    Z.dostosujZapis = stan => { if (stan && stan.scenariusz) Z.scen(stan); const s = dostosuj(stan); if (s && s.scenariusz && s.narody) nazwij(s); return s; };
  }
  // ekspansja (wyspy, Arktyka, kosmos…) to sprawa całego świata – na kontynencie jej nie ma
  if (Z.sektory) { const sek = Z.sektory, ob = Z.obszary; Z.sektory = (stan, o) => (Z.kontynent(stan) ? [] : sek(stan, o)); Z.obszary = stan => (Z.kontynent(stan) ? [] : ob(stan)); }

  if (Z.widacPrzycisk) { const wid = Z.widacPrzycisk; Z.widacPrzycisk = (stan, n, co) => (co === 'ekspansja' && Z.kontynent(stan) ? false : wid(stan, n, co)); }

  // ---- Rynek światowy: świat poza kontynentem sprzedaje surowce od ręki ----
  Z.cenaRynkuSwiata = (stan, n, s) => zaokr(Z.SUROWCE[s].cena * F.rynek.cena * Z.cenaSwiata(stan, s) * (Z.blokadySurowcow(stan, n).has(s) ? Z.ZASADY.blokadaCena : 1), 100);
  Z.kupioneNaRynku = (stan, n) => { const q = stan.narody[n].rySw; return q && q.r === stan.runda ? q : { r: stan.runda, s: {}, ile: 0 }; };
  Z.wolnyRynekSwiata = (stan, n, s) => { const q = Z.kupioneNaRynku(stan, n); return Math.max(0, Math.min(F.rynek.ile - (q.s[s] || 0), F.rynek.razem - q.ile)); };
  // { typ: 'rynekSwiata', s, ile }
  W.AKCJE.rynekSwiata = function (stan, n, a, N) {
    if (!Z.kontynent(stan)) return { ok: false, blad: 'Rynek światowy działa tylko w trybie kontynentu.' };
    if (!Z.mocarstwo(stan, n)) return { ok: false, blad: 'Tylko dla grających państw.' };
    const ile = calk(a.ile); if (!Object.hasOwn(Z.SUROWCE, String(a.s)) || ile < 1) return { ok: false, blad: 'Zła ilość.' };
    if (ile > Z.wolnyRynekSwiata(stan, n, a.s)) return { ok: false, blad: 'Limit zakupów w tej turze.' };
    const c = zaokr(ile * Z.cenaRynkuSwiata(stan, n, a.s)); if (N.skarb < c) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` };
    N.skarb = zaokr(N.skarb - c); const q = N.rySw = Z.kupioneNaRynku(stan, n); q.s[a.s] = (q.s[a.s] || 0) + ile; q.ile += ile;
    N.dostawy.push({ s: a.s, ile, za: 1 + (Z.blokadySurowcow(stan, n).has(a.s) ? 1 : 0) });
    return { ok: true, tekst: `Rynek światowy: ${Z.SUROWCE[a.s].nazwa} ${Z.ilosc(a.s, ile)} za ${Z.kasa(c)}.` };
  };
  // komputer dokupuje to, czego zabraknie w najbliższych dwóch turach, i to, co wstrzymuje rozbudowę
  Z.importKomputera = function (stan, n, N) {
    if (!Z.kontynent(stan) || !Z.mocarstwo(stan, n)) return;
    const zuz = Z.zuzycie(stan, n).razem, wyd = Z.wydobycie(stan, n), br = N.brakRozwoju && stan.runda - N.brakRozwoju.r <= 1 ? N.brakRozwoju.sur : {}, l = [];
    for (const s of Object.keys(Z.SUROWCE)) {
      const naTure = (zuz[s] || 0) - (wyd[s] || 0) - Z.zKontraktow(stan, n, s), brak = Math.ceil(2 * naTure - N.sur[s] - Z.wDrodze(stan, n, s)), rozw = N.skarb > 40 && br[s] ? Math.min(4, br[s]) - Z.wDrodze(stan, n, s) : 0;
      if (brak > 0 || rozw > 0) l.push({ s, ile: Math.max(brak, rozw), pilne: brak > 0 });
    }
    for (const x of l.sort((a, b) => b.pilne - a.pilne)) { const ile = Math.min(x.ile, Z.wolnyRynekSwiata(stan, n, x.s), Math.floor(N.skarb * (x.pilne ? 0.5 : 0.2) / Z.cenaRynkuSwiata(stan, n, x.s))); if (ile >= 1) Z.akcja(stan, n, { typ: 'rynekSwiata', s: x.s, ile }); }
  };

  // ---- Okno kontraktów: zakupy na rynku światowym ----
  (global.OknoWplywowDodatki = global.OknoWplywowDodatki || []).push(WO => {
    const { UI, kasa, ilosc, surowiec, esc, wykonaj, temat } = WO.P;
    WO.rynekSwiata = {
      html: () => {
        const s = UI.stan, ja = UI.ja; if (!Z.kontynent(s)) return '';
        const q = Z.kupioneNaRynku(s, ja), karta = x => { const w = Z.wolnyRynekSwiata(s, ja, x), c = Z.cenaRynkuSwiata(s, ja, x), b = ile => `<button class="maly" data-rsw="${x}:${ile}" ${ile > w || s.narody[ja].skarb < ile * c ? 'disabled' : ''}>+${ilosc(x, ile)}</button>`; return `<div class="rsw"><span>${surowiec(x)} <b>${esc(Z.SUROWCE[x].nazwa)}</b></span><small class="wyciszony">${kasa(c)} za ${ilosc(x, 1)}</small><span class="rzad">${b(1)}${b(3)}</span></div>`; };
        return `<div class="rzad" style="margin:8px 0">${temat('kontynent')} <span class="wyciszony">Kupione w tej turze: <b>${q.ile} / ${F.rynek.razem}</b>, jednego surowca najwyżej ${F.rynek.ile}</span></div><div class="rsw-siatka">${Object.keys(Z.SUROWCE).map(karta).join('')}</div>`;
      },
      obsluga: (o, odnow) => o.querySelectorAll('[data-rsw]').forEach(b => b.onclick = () => { const [x, ile] = b.dataset.rsw.split(':'); wykonaj({ typ: 'rynekSwiata', s: x, ile: +ile }); odnow(); })
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
