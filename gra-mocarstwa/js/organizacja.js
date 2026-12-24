// ============================================================================
//  MOCARSTWA – gra organizacją (24.12.2026): wspólna podstawa kampanii firmy, kartelu, koncernu medialnego i sześciu następnych
//  To osobna, mała gra obok mapy państw: ludzie, pieniądze, regiony, rywale i uwaga władz. Okno: js/okno-organizacji.js.
//  Kampanie: js/org-*.js (Z.ORG[id]). Mapy regionów: scenariusze/organizacje.js.
//
//  Definicja kampanii Z.ORG[id]:
//    nazwa, ikona, opis, kolor, mapa ('swiat' albo klucz z window.MAPY_ORGANIZACJI), kraje + wybor + nazwaMiejsca + opisMiejsca (wybór na starcie, może go nie być)
//    slowa { udzial, ludzie, uwaga, wejscie } – jak kampania nazywa swoje rzeczy; koniecUwagi – tekst porażki przy uwadze 100
//    regiony { id: { n, typ, w (wartość: mln $ na turę przy 100% udziału), t (trudność 0–5) } }
//    rywale { id: { n, kolor, sila, char: 'agresywny' | 'ostrozny' | 'chciwy' } }
//    role { id: { n, i } }, imiona [..], inst { id: { n, i } } (instytucje 0–100), mierniki { id: { n, d (pełna nazwa), zly } }
//    ob { id: { n, i, op, k, mod, gdzie(o, r) } } – obiekty w regionach; ul { id: { n, i, op, k, wym, mod } } – rozwój
//    akcje { id: { n, i, rola, cel: 'reg' | 'ryw' | 'inst' | 'kto' | 'bez' (albo cele(o) + nc(o, c) = własna lista i nazwy), k (koszt), uw (uwaga), b (szansa), op (opis skutku), raz (co ile tur), blad(o, c), tak(o, c, L), nie(o, c, L), ukryte(o), bez: true = bez człowieka } }
//    sceny { id: { ikona, t, tekst, o: [opcje H.O] } }, zdarz [sceny losowe], rozdzialy [6 × { nazwa, limit, odRazu, cel, trudne, medale, start, wyd, runda, czesci, porazka, ok, medal, final, zaPozno }]
//    nowa(o) – początek, tura(o) – co turę, dochod(o, l) – dodatkowe wiersze dochodu [opis, kwota], karta(o) – własna zakładka okna { t, i, l: [części: { typ: 'przyciski' | 'paski' | 'lista' | 'tekst', t, l }] }, ruchy { typ: f(o, a) }
//  Stan o: { org, id, n, poz, nr, tura, od, limit, los, kasa, uw, ludzie, kand, reg { id: { u: { ja, rywal… }, ob: {} } }, ryw, inst, mi, ul, d, kol, byly, h, rap, raz, powt, medale, wynik }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, MI = Z.MISJE, POZ = Z.ZASADY.misje.poziomy;
  const R = Z.ZASADY.organizacja = {
    ludzi: 4, um: 0.07, trud: 0.045, uwagaSpada: 3, uwagaProg: 45, place: [0, 0.4, 0.7, 1.1, 1.6, 2.3], najem: 2.5, dlug: 3,
    start: { latwy: 1.35, sredni: 1.05, trudny: 1.05, legenda: 1.1 }, zdarzenie: 0.45, historia: 40,
    koszty: { od: 9, pot: 0.72 },        // ceny działań rosną z przychodem
    rozrost: { co: 130, maks: 0.4 },     // koszty rozrostu: część przychodu, tym większa, im większy udział
    maleje: 150, opor: 150                // coraz trudniej o następne procenty; rywale mocniej naciskają na dużych
  };
  Z.ORG = {};
  const zaokr = (x, d = 10) => Math.round(x * d) / d, ogr = (x, a, b) => Math.max(a, Math.min(b, x));
  const los = o => { o.los = (o.los * 16807) % 2147483647; return o.los / 2147483647; };
  const wybierz = (o, l) => l[Math.floor(los(o) * l.length)];
  const def = o => Z.ORG[o.id], P = o => POZ[o.poz] || POZ.sredni, txt = (x, ...a) => (typeof x === 'function' ? x(...a) : x);
  const roz = o => MI[Z.KAMPANIE[o.id].rozdzialy[o.nr - 1]];
  Z.orgDef = def; Z.orgRozdzial = roz;
  Z.orgKasa = x => `${x < 0 ? '−' : ''}${Z.liczba(Math.abs(zaokr(x, Math.abs(x) >= 100 ? 1 : 10)), 1)} mln $`;
  const mod = (o, k) => { const D = def(o); let s = 0; for (const u of o.ul) s += ((D.ul[u] || {}).mod || {})[k] || 0; for (const x of o.mody || []) if (!x.do || x.do >= o.tura) s += x.mod[k] || 0; return s; };
  const modReg = (o, r, k) => { let s = 0; for (const [b, ile] of Object.entries(o.reg[r].ob)) s += (((def(o).ob[b] || {}).mod || {})[k] || 0) * ile; return s; };

  // ---- Udziały w regionach (0–100, reszta jest wolna) -------------------------------------------------------------------------------------
  const suma = (o, r) => Object.values(o.reg[r].u).reduce((a, x) => a + x, 0), udz = (o, r, kto = 'ja') => o.reg[r].u[kto] || 0;
  function udzial(o, r, v, kto = 'ja', od) {
    const U = o.reg[r].u; U[kto] = U[kto] || 0; const przed = U[kto];
    if (v < 0) { U[kto] = Math.max(0, U[kto] + v); if (od) U[od] = (U[od] || 0) + przed - U[kto]; }
    else {
      if (kto === 'ja') v *= 1 - U.ja / R.maleje;
      let z = Math.min(v, 100 - U[kto]);
      if (!od) { const w = Math.min(z, Math.max(0, 100 - suma(o, r))); U[kto] += w; z -= w; }
      for (let i = 0; i < 6 && z > 0.01; i++) { const x = od || Object.keys(U).filter(k => k !== kto && U[k] > 0).sort((a, b) => U[b] - U[a])[0]; if (!x || !U[x]) break; const w = Math.min(z, U[x]); U[x] -= w; U[kto] += w; z -= w; if (od) break; }
    }
    for (const k in U) U[k] = zaokr(U[k]); return zaokr(U[kto] - przed);
  }
  const pan = (o, r) => { const l = Object.entries(o.reg[r].u).sort((a, b) => b[1] - a[1])[0]; return l && l[1] >= 30 ? l[0] : null; };
  const moje = (o, prog = 50) => Object.keys(o.reg).filter(r => udz(o, r) >= prog);
  // udział w całości, ważony wartością regionów
  const razem = (o, kto = 'ja') => { const D = def(o); let a = 0, b = 0; for (const [r, X] of Object.entries(D.regiony)) { a += udz(o, r, kto) * X.w; b += X.w; } return b ? a / b : 0; };

  // ---- Zmiany stanu używane w scenach i akcjach ------------------------------------------------------------------------------------------------
  const kasa = (o, v) => { o.kasa = zaokr(o.kasa + v); return v; };
  const uwaga = (o, v) => { o.uw = zaokr(ogr(o.uw + (v > 0 ? v * (1 + Math.max(-0.7, mod(o, 'uwaga'))) * (0.5 + P(o).sila / 2) : v), 0, 100)); };
  const inst = (o, k, v) => { o.inst[k] = zaokr(ogr((o.inst[k] || 0) + v, 0, 100)); };
  const mier = (o, k, v) => { o.mi[k] = zaokr(ogr((o.mi[k] || 0) + v, 0, 100)); };
  const lojal = (o, v, l = o.ludzie) => { for (const L of l) L.loj = ogr(Math.round(L.loj + v * (L.cecha === 'wierny' && v < 0 ? 0.4 : 1)), 0, 100); };
  const stos = (o, r, v) => { if (o.ryw[r]) o.ryw[r].st = ogr(Math.round(o.ryw[r].st + v), -100, 100); };
  const zyja = o => Object.keys(o.ryw).filter(r => o.ryw[r].zyje), rozejm = (o, r) => !!(o.ryw[r] && o.ryw[r].umowa >= o.tura);
  const notuj = (o, t, w) => { o.h.push({ t: o.tura, x: t, w: w ? 1 : 0 }); if (o.h.length > R.historia) o.h.shift(); };
  const rap = (o, t, w) => { o.rap.push({ x: t, w: w ? 1 : 0 }); notuj(o, t, w); };
  const przec = t => String(t).replace(/(\d)\.(\d)/g, '$1,$2');
  // najsilniejszy rywal w regionie; styl = stałe zmiany liczone co turę od nowa (klucz k)
  const naj = (o, r) => { const l = Object.entries(o.reg[r].u).filter(([k, v]) => k !== 'ja' && v > 0).sort((a, b) => b[1] - a[1])[0]; return l && l[0]; };
  const styl = (o, k, m) => { o.mody = (o.mody || []).filter(x => x.k !== k); if (m) o.mody.push({ k, mod: m }); };
  const zn = v => (v > 0 ? '+' : '−') + Z.liczba(Math.abs(zaokr(v)), 1);
  // skrót zmian: kasa, uw, loj, udz (udział we wszystkich moich regionach), i_<instytucja>, m_<miernik>, r_<rywal> (stosunki)
  const NAZWA = (o, k) => { const D = def(o); return k === 'kasa' ? 'pieniądze' : k === 'uw' ? (D.slowa.uwagaKr || 'uwaga') : k === 'loj' ? 'lojalność' : k === 'udz' ? (D.slowa.udzial || 'udział') : k[0] === 'i' ? D.inst[k.slice(2)].n : k[0] === 'm' ? D.mierniki[k.slice(2)].n : (o.ryw[k.slice(2)] ? D.rywale[k.slice(2)].n : k); };
  const zle = (o, k, v) => (k === 'uw' ? v > 0 : k[0] === 'm' && k[1] === '_' ? !!def(o).mierniki[k.slice(2)].zly === v > 0 : v < 0);
  const skala = (o, k, v) => { if (k === 'kasa') v *= Z.orgSkala(o); return zle(o, k, v) ? v * (0.5 + P(o).sila / 2) : v; };
  const zmien = (o, mm) => { for (const [k, v0] of Object.entries(mm || {})) { const v = skala(o, k, v0); if (k === 'kasa') kasa(o, v); else if (k === 'uw') o.uw = zaokr(ogr(o.uw + v, 0, 100)); else if (k === 'loj') lojal(o, v); else if (k === 'udz') { for (const r of Object.keys(o.reg)) if (udz(o, r) > 0) udzial(o, r, v); } else if (k[0] === 'i') inst(o, k.slice(2), v); else if (k[0] === 'm') mier(o, k.slice(2), v); else stos(o, k.slice(2), v); } };
  const opisz = (o, mm) => Object.entries(mm || {}).filter(([k, v]) => v && !(k[0] === 'r' && k[1] === '_' && !(o.ryw[k.slice(2)] || {}).zyje)).map(([k, v]) => { const w = skala(o, k, v); return { t: k === 'kasa' ? `${w > 0 ? '+' : '−'}${Z.orgKasa(Math.abs(w))}` : `${NAZWA(o, k)} ${zn(k === 'loj' || k[0] === 'r' ? Math.round(w) : w)}`, dobry: !zle(o, k, v) }; });
  // kwoty w scenach rosną razem z organizacją: 1 = 1 mln $ na początku
  Z.orgSkala = o => zaokr(Math.max(1, Math.min(14, 0.55 + Z.orgDochod(o).przychod / 14)), 100);
  // opcja sceny: tekst, zmiany, wynik, funkcja (zwraca dopisek), dopisek przed wyborem, warunek
  const O = (t, mm, w, f, op, gdy) => ({ t, mm: mm || {}, w, f, op, gdy });

  // ---- Ludzie -----------------------------------------------------------------------------------------------------------------------------------------
  const CECHY = Z.ORG_CECHY = { dyskretny: { n: 'dyskretna natura', op: 'uwaga −40%' }, ryzykant: { n: 'lubi ryzyko', op: 'szansa +8%, uwaga +30%' }, wierny: { n: 'wierność', op: 'lojalność spada wolniej' }, chciwy: { n: 'lubi pieniądze', op: 'umiejętność +1, płaca +60%' }, znany: { n: 'znajomości', op: 'koszt działań −25%' } };
  function osoba(o, rola, um, cecha) {
    const D = def(o), zaj = new Set(o.ludzie.concat(o.kand).map(x => x.im)), l = D.imiona.filter(x => !zaj.has(x)), c = cecha === undefined ? (los(o) < 0.6 ? wybierz(o, Object.keys(CECHY)) : '') : cecha;
    const u = ogr(um + (c === 'chciwy' ? 1 : 0), 1, 5);
    return { id: 'c' + o.nid++, im: wybierz(o, l.length ? l : D.imiona), rola, um: u, loj: 55 + Math.floor(los(o) * 25), pl: zaokr(R.place[u] * (c === 'chciwy' ? 1.6 : 1)), cecha: c, zaj: 0, do: 0 };
  }
  const nowiKandydaci = o => { const l = Object.keys(def(o).role); o.kand = [0, 1, 2].map(() => osoba(o, wybierz(o, l), los(o) < 0.5 ? 2 : los(o) < 0.5 ? 1 : 3)); };
  Z.orgMiejsca = o => R.ludzi + mod(o, 'miejsca');
  Z.orgKosztNajmu = (o, L) => zaokr(L.pl * R.najem * (1 + mod(o, 'najem')));
  const wolni = o => o.ludzie.filter(L => !L.zaj && !(L.do > o.tura));
  Z.orgWolni = wolni;
  const zabierz = (o, L, tur, t) => { L.do = o.tura + tur; L.pow = t; };   // areszt, rany, podróż

  // ---- Dochód ----------------------------------------------------------------------------------------------------------------------------------------------
  Z.orgDochod = function (o) {
    const D = def(o), l = []; let reg = 0;
    for (const [r, X] of Object.entries(D.regiony)) reg += X.w * udz(o, r) / 100 * (1 + modReg(o, r, 'dochod'));
    reg *= (D.dochodReg === undefined ? 1 : D.dochodReg) * (1 + mod(o, 'dochod')); if (reg) l.push([D.slowa.dochod || 'Regiony', reg]);
    if (D.dochod) D.dochod(o, l);
    const ob = Object.keys(o.reg).reduce((a, r) => a + Object.entries(o.reg[r].ob).reduce((b, [k, i]) => b + ((D.ob[k] || {}).utrz || 0) * i, 0), 0), pl = o.ludzie.reduce((a, L) => a + L.pl, 0) * (1 + mod(o, 'place'));
    const przychod = l.reduce((a, [, v]) => a + Math.max(0, v), 0), wielki = przychod * Math.min(R.rozrost.maks, razem(o) / R.rozrost.co);
    if (ob) l.push(['Utrzymanie obiektów', -ob * (1 + przychod / 130)]); if (wielki >= 0.1) l.push(['Koszty rozrostu', -wielki]); l.push(['Płace', -pl * (1 + przychod / 90)]);
    return { l: l.map(([t, v]) => [t, zaokr(v)]), przychod: zaokr(przychod), netto: zaokr(l.reduce((a, [, v]) => a + v, 0)) };
  };

  // ---- Działania -------------------------------------------------------------------------------------------------------------------------------------------
  const cele = Z.orgCele = (o, id) => { const D = def(o), A = D.akcje[id]; return A.cele ? A.cele(o) : A.cel === 'reg' ? Object.keys(o.reg) : A.cel === 'ryw' ? zyja(o) : A.cel === 'inst' ? Object.keys(o.inst) : A.cel === 'kto' ? o.ludzie.map(L => L.id) : ['']; };
  Z.orgNazwaCelu = (o, id, c) => { const D = def(o), A = D.akcje[id]; return A.nc ? A.nc(o, c) : A.cel === 'reg' ? D.regiony[c].n : A.cel === 'ryw' ? D.rywale[c].n : A.cel === 'inst' ? D.inst[c].n : A.cel === 'kto' ? (o.ludzie.find(L => L.id === c) || {}).im || '' : ''; };
  Z.orgKto = (o, id, kto) => { const A = def(o).akcje[id]; if (A.bez) return null; const l = wolni(o).filter(L => !A.rola || L.rola === A.rola || L.rola === 'szef'); return kto ? l.find(L => L.id === kto) || null : l.sort((a, b) => (A.rola ? (b.rola === A.rola) - (a.rola === A.rola) : 0) || b.um - a.um || (a.id < b.id ? -1 : 1))[0] || null; };
  Z.orgKoszt = (o, id, c, L) => { const A = def(o).akcje[id]; return zaokr((txt(A.k, o, c) || 0) * (A.stala ? 1 : Z.orgSkalaKosztu(o)) * (1 + mod(o, 'koszty')) * (L && L.cecha === 'znany' ? 0.75 : 1)); };
  Z.orgSkalaKosztu = o => zaokr(Math.max(1, Math.pow(Z.orgDochod(o).przychod / R.koszty.od, R.koszty.pot)), 100);
  Z.orgSzansa = function (o, id, c, L) {
    const A = def(o).akcje[id], b = txt(A.b, o, c); if (b === undefined || b >= 1) return 1;
    return ogr(b + (L ? (L.um - 2) * R.um + (L.cecha === 'ryzykant' ? 0.08 : 0) : 0) + mod(o, 'szansa') + (A.rola ? mod(o, 's_' + A.rola) : 0) + mod(o, 'a_' + id) - (A.cel === 'reg' ? Math.max(0, (def(o).regiony[c].t || 0) + modReg(o, c, 'trud')) * R.trud : 0) - (P(o).sila - 1) * 0.35, 0.05, 0.97);
  };
  Z.orgUwaga = (o, id, c, L) => { const A = def(o).akcje[id], v = txt(A.uw, o, c) || 0; return v > 0 ? zaokr(v * (1 + Math.max(-0.7, mod(o, 'uwaga'))) * (L && L.cecha === 'dyskretny' ? 0.6 : L && L.cecha === 'ryzykant' ? 1.3 : 1) * (0.5 + P(o).sila / 2)) : v; };
  Z.orgBlad = function (o, id, c, kto) {
    const D = def(o), A = D.akcje[id]; if (!A) return 'Nie ma takiego działania.'; if (o.wynik) return 'Rozdział jest zakończony.';
    if (A.ukryte && A.ukryte(o)) return 'Niedostępne w tym rozdziale.'; if (A.cel !== 'bez' && !cele(o, id).includes(c)) return 'Wybierz cel.';
    const L = Z.orgKto(o, id, kto); if (!A.bez && !L) return wolni(o).length ? `Potrzebna osoba: ${D.role[A.rola] ? D.role[A.rola].n : 'wolna'}.` : 'Wszyscy są zajęci do następnej tury.';
    if (A.raz && o.raz[id] && o.tura - o.raz[id] < A.raz) return A.raz === 1 ? 'Raz na turę.' : `Jeszcze ${A.raz - (o.tura - o.raz[id])} ${Z.wew.tur(A.raz - (o.tura - o.raz[id]))}.`;
    const b = A.blad && A.blad(o, c, L); if (b) return b;
    const k = Z.orgKoszt(o, id, c, L); return k > o.kasa ? `Za mało pieniędzy (potrzeba ${Z.orgKasa(k)}).` : null;
  };
  const RUCHY = Z.ORG_RUCHY = {
    akcja(o, a, wymus) {
      const D = def(o), A = D.akcje[a.id], b = Z.orgBlad(o, a.id, a.cel || '', a.kto); if (b) return { ok: false, blad: b };
      const L = Z.orgKto(o, a.id, a.kto), c = a.cel || '', gdzie = Z.orgNazwaCelu(o, a.id, c), p = Z.orgSzansa(o, a.id, c, L), k = Z.orgKoszt(o, a.id, c, L), u = Z.orgUwaga(o, a.id, c, L);
      kasa(o, -k); o.raz[a.id] = o.tura; if (L) L.zaj = 1; const udane = wymus ? wymus === 'tak' : p >= 1 || los(o) < p;
      if (u) o.uw = zaokr(ogr(o.uw + (udane ? u : u > 0 ? u * 1.4 : 0), 0, 100));
      const w = przec((udane ? A.tak(o, c, L) : A.nie ? A.nie(o, c, L) : '') || (udane ? 'Udało się.' : 'Nie udało się.'));
      if (L && udane) L.um = Math.min(5, zaokr(L.um + 0.12, 100)); if (L && !udane) L.loj = Math.max(0, L.loj - 2);
      notuj(o, `${A.i} ${txt(A.n, o)}${gdzie ? ` (${gdzie})` : ''}: ${w}`); sprawdz(o);
      return { ok: true, udane, tekst: w };
    },
    scena(o, a) {
      const D = def(o), S = D.sceny[o.kol[0]], x = S && S.o[a.i]; if (!x) return { ok: false, blad: 'Nie ma takiego wyboru.' };
      const b = bledyOpcji(o, S)[a.i]; if (b) return { ok: false, blad: b };
      o.kol.shift(); zmien(o, x.mm); const d = x.f ? x.f(o) : ''; const w = przec([txt(x.w, o), d].filter(Boolean).join(' ') || txt(x.t, o) + '.'); notuj(o, `${txt(S.t, o)}: ${txt(x.t, o)}`); sprawdz(o); return { ok: true, tekst: w };
    },
    zatrudnij(o, a) { const L = o.kand.find(x => x.id === a.kto); if (!L) return { ok: false, blad: 'Tej osoby już nie ma.' }; if (o.ludzie.length >= Z.orgMiejsca(o)) return { ok: false, blad: `Brak miejsc (najwyżej ${Z.orgMiejsca(o)}).` }; const k = Z.orgKosztNajmu(o, L); if (k > o.kasa) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.orgKasa(k)}).` }; kasa(o, -k); o.kand = o.kand.filter(x => x !== L); o.ludzie.push(L); return { ok: true, tekst: `${L.im}: od dziś z nami.` }; },
    zwolnij(o, a) { const L = o.ludzie.find(x => x.id === a.kto); if (!L || L.rola === 'szef') return { ok: false, blad: 'Tej osoby nie można zwolnić.' }; o.ludzie = o.ludzie.filter(x => x !== L); if (L.loj < 40) uwaga(o, 5); return { ok: true, tekst: `${L.im}: pożegnanie${L.loj < 40 ? ' w złej atmosferze' : ''}.` }; },
    premia(o, a) { const L = o.ludzie.find(x => x.id === a.kto), k = L && Z.orgKosztPremii(o, L); if (!L) return { ok: false, blad: 'Nie ma takiej osoby.' }; if (L.loj >= 100) return { ok: false, blad: 'Lojalność jest już najwyższa.' }; if (k > o.kasa) return { ok: false, blad: 'Za mało pieniędzy.' }; kasa(o, -k); L.loj = Math.min(100, L.loj + 15); return { ok: true, tekst: `${L.im}: lojalność ${L.loj}.` }; },
    rozwoj(o, a) { const b = Z.orgBladRozwoju(o, a.id); if (b) return { ok: false, blad: b }; kasa(o, -Z.orgKosztRozwoju(o, a.id)); o.ul.push(a.id); const U = def(o).ul[a.id]; if (U.f) U.f(o); notuj(o, `${U.i} ${U.n}`); sprawdz(o); return { ok: true, tekst: `${U.n}: gotowe.` }; },
    buduj(o, a) { const b = Z.orgBladBudowy(o, a.ob, a.cel); if (b) return { ok: false, blad: b }; const B = def(o).ob[a.ob]; kasa(o, -Z.orgKosztBudowy(o, a.ob, a.cel)); const X = o.reg[a.cel].ob; X[a.ob] = (X[a.ob] || 0) + 1; if (B.f) B.f(o, a.cel); notuj(o, `${B.i} ${B.n}: ${def(o).regiony[a.cel].n}`); sprawdz(o); return { ok: true, tekst: `${B.n}: ${def(o).regiony[a.cel].n}.` }; },
    koniec(o) { return Z.orgKoniecTury(o); }
  };
  Z.orgKosztPremii = (o, L) => zaokr(Math.max(0.5, L.pl * 1.2));
  Z.orgKosztRozwoju = (o, id) => zaokr(def(o).ul[id].k * (1 + o.ul.length * 0.12) * (1 + mod(o, 'koszty')));
  Z.orgBladRozwoju = (o, id) => { const U = def(o).ul[id]; if (!U) return 'Nie ma takiego ulepszenia.'; if (o.ul.includes(id)) return 'Już jest.'; if (U.wym && !o.ul.includes(U.wym)) return `Najpierw: ${def(o).ul[U.wym].n}.`; const k = Z.orgKosztRozwoju(o, id); return k > o.kasa ? `Za mało pieniędzy (potrzeba ${Z.orgKasa(k)}).` : null; };
  Z.orgKosztBudowy = (o, b, r) => zaokr(def(o).ob[b].k * (1 + Object.values(o.reg).reduce((a, X) => a + (X.ob[b] || 0), 0) * 0.15) * (1 + mod(o, 'koszty')));
  Z.orgBladBudowy = (o, b, r) => { const B = def(o).ob[b], X = o.reg[r]; if (!B || !X) return 'Nie można tu budować.'; if ((X.ob[b] || 0) >= (B.maks || 1)) return 'Już stoi.'; if (udz(o, r) < (B.min === undefined ? 15 : B.min)) return `Potrzebny ${def(o).slowa.udzial || 'udział'} ${B.min === undefined ? 15 : B.min}%.`; const g = B.gdzie && B.gdzie(o, r); if (g) return g; const k = Z.orgKosztBudowy(o, b, r); return k > o.kasa ? `Za mało pieniędzy (potrzeba ${Z.orgKasa(k)}).` : null; };
  // gdy na żadną odpowiedź nie ma pieniędzy, najtańsza jest dostępna mimo to (na kredyt)
  const bledyOpcji = (o, S) => { const l = S.o.map(x => Z.orgBladOpcji(o, x)); if (l.every(Boolean)) { const i = S.o.map((x, j) => [x.gdy && x.gdy(o) ? -1e9 : x.mm.kasa || 0, -j]).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0][1]; l[-i] = null; } return l; };
  Z.orgBladOpcji = (o, x) => { const g = x.gdy && x.gdy(o); if (g) return g; return x.mm.kasa < 0 && o.kasa + skala(o, 'kasa', x.mm.kasa) < 0 ? 'Za mało pieniędzy.' : null; };
  Z.orgScena = o => { const id = o.kol[0], S = id && def(o).sceny[id]; if (!S) return null; const bl = bledyOpcji(o, S); return { id, ikona: S.ikona, t: txt(S.t, o), tekst: txt(S.tekst, o), o: S.o.map((x, i) => ({ i, t: txt(x.t, o), op: txt(x.op, o) || '', sk: opisz(o, x.mm), blad: bl[i] })) }; };
  Z.orgRuch = function (o, a, wymus) { if (o.wynik) return { ok: false, blad: 'Rozdział jest zakończony.' }; const f = RUCHY[a.typ] || (def(o).ruchy || {})[a.typ]; return f ? f(o, a, wymus) : { ok: false, blad: 'Nieznany ruch.' }; };
  const scena = (o, id) => { if (def(o).sceny[id] && !o.kol.includes(id)) o.kol.push(id); };

  // ---- Rywale: co turę przejmują trochę udziałów; rozejm chroni gracza ---------------------------------------------------------------------------------
  function ruchRywali(o) {
    const D = def(o), S = P(o).sila * (1 + razem(o) / R.opor); if (D.bezRywali) return;
    for (const r of zyja(o)) {
      const X = o.ryw[r], C = D.rywale[r].char, ile = ogr(Math.round(X.sila * S / 34), 1, 3); if (X.stop >= o.tura) continue;
      for (let i = 0; i < ile; i++) {
        const l = Object.keys(o.reg).map(g => { const wolne = 100 - suma(o, g), u = udz(o, g, r), ja = udz(o, g); return [g, (u > 0 ? 12 + u * 0.5 : 2) + wolne * 0.25 + (!rozejm(o, r) && ja > 0 ? ja * (C === 'agresywny' ? 0.5 : 0.2) * (X.st < 0 ? 1.4 : 0.7) : 0) + D.regiony[g].w * (C === 'chciwy' ? 6 : 2) - (u > 85 ? 60 : 0)]; }).filter(x => x[1] > 0);
        let s = los(o) * l.reduce((a, x) => a + x[1], 0), g = l[0][0]; for (const [k, w] of l) { s -= w; if (s <= 0) { g = k; break; } }
        const v = (1.6 + los(o) * 2.6 + X.sila / 45) * S * (1 + mod(o, 'rywale')), wolne = 100 - suma(o, g), ja = udz(o, g), inni = zyja(o).filter(q => q !== r && udz(o, g, q) > 0);
        if (wolne >= 3) udzial(o, g, Math.min(v, wolne), r);
        else if (ja > 0 && !rozejm(o, r) && (!inni.length || los(o) < 0.45 + (C === 'agresywny' ? 0.2 : 0) - X.st / 300)) { const d = v * Math.max(0.2, 1 - modReg(o, g, 'obrona') - mod(o, 'obrona')), w = udzial(o, g, d, r, 'ja'); if (w >= 1.5) rap(o, `${D.rywale[r].n}: ${D.regiony[g].n} −${Z.liczba(w, 1)}%`); }
        else if (inni.length) udzial(o, g, v, r, wybierz(o, inni));
      }
      X.sila = zaokr(ogr(X.sila + (razem(o, r) * 1.1 + 14 - X.sila) * 0.06 + (los(o) - 0.45) * 1.5, 3, 100));
      X.st = Math.round(X.st + (X.st > 0 ? -1 : X.st < -10 ? 1 : 0) - (razem(o) > 35 ? 1 : 0));
      if (X.umowa && X.umowa < o.tura) { delete X.umowa; rap(o, `${D.rywale[r].n}: rozejm się skończył.`); }
      if (razem(o, r) < 1 && X.sila < 14) { X.zyje = false; for (const g in o.reg) delete o.reg[g].u[r]; rap(o, `${D.rywale[r].n}: koniec działalności.`, 1); if (D.upadek) D.upadek(o, r); }
    }
  }
  // uwaga władz powyżej progu: kontrola – kara, utrata udziału albo człowiek wyłączony z pracy
  function kontrola(o) {
    const D = def(o); if (o.uw <= R.uwagaProg || los(o) >= (o.uw - R.uwagaProg) / 85) return;
    if (D.kontrola) { D.kontrola(o); o.uw = Math.max(0, zaokr(o.uw - 11)); return; }
    const t = los(o), l = o.ludzie.filter(L => L.rola !== 'szef' && !(L.do > o.tura)), r = moje(o, 8).sort((a, b) => udz(o, b) - udz(o, a))[0], W = D.kontrole;
    if (t < 0.4 && l.length > 1) { const L = wybierz(o, l); zabierz(o, L, 2, W.czlowiekKr); rap(o, `🚨 ${W.czlowiek}: ${L.im} (2 tury).`, 1); }
    else if (t < 0.7 && r) { const v = -udzial(o, r, -(5 + los(o) * 6)); rap(o, `🚨 ${W.region}: ${D.regiony[r].n} −${Z.liczba(v, 1)}%.`, 1); }
    else { const k = zaokr(Math.max(1, Math.min(o.kasa * 0.25, 4 * Z.orgSkala(o)))); if (o.kasa > 0) kasa(o, -k); rap(o, `🚨 ${W.kara}: −${Z.orgKasa(k)}.`, 1); }
    o.uw = Math.max(0, zaokr(o.uw - 11));
  }

  // ---- Koniec tury -------------------------------------------------------------------------------------------------------------------------------------------
  Z.orgKoniecTury = function (o) {
    if (o.wynik) return { ok: false, blad: 'Rozdział jest zakończony.' };
    const D = def(o), RO = roz(o); o.rap = [];
    const doch = Z.orgDochod(o), byl = razem(o); kasa(o, doch.netto); o.rap.push({ x: `Dochód: ${doch.netto >= 0 ? '+' : ''}${Z.orgKasa(doch.netto)}`, w: 0 });
    o.uw = zaokr(Math.max(0, o.uw - R.uwagaSpada - mod(o, 'cisza')));
    if (D.tura) D.tura(o); if (RO.runda) RO.runda(o);
    ruchRywali(o); kontrola(o); if (Math.abs(razem(o) - byl) >= 0.1) o.rap.push({ x: `Nasz ${D.slowa.udzial || 'udział'}: ${zn(razem(o) - byl)} pkt (${Z.liczba(razem(o), 1)}%)`, w: 0 });
    // ludzie: lojalność, odejścia, powroty
    if (o.kasa < 0) { o.dl = (o.dl || 0) + 1; lojal(o, -12); rap(o, `⚠ Brakuje pieniędzy na płace (${o.dl} z ${R.dlug} tur).`, 1); } else { o.dl = 0; lojal(o, o.uw > 70 ? -3 : 1); }
    for (const L of o.ludzie.slice()) { L.zaj = 0; if (L.rola !== 'szef' && L.loj < 22 && los(o) < 0.45) { o.ludzie = o.ludzie.filter(x => x !== L); uwaga(o, 9); rap(o, `💔 ${L.im}: odejście z całą wiedzą o nas.`, 1); if (D.zdrada) D.zdrada(o, L); } else if (L.do === o.tura + 1) { rap(o, `${L.im}: powrót do pracy.`); delete L.pow; } }
    o.mody = (o.mody || []).filter(x => !x.do || x.do > o.tura);
    sprawdz(o, Z.orgTuraRozdzialu(o) >= o.limit);
    o.tura++; if (o.tura % 2 === 1 || !o.kand.length) nowiKandydaci(o);
    if (!o.wynik) { wydarzenia(o); if (!o.kol.length && los(o) < R.zdarzenie && D.zdarz.length) { let l = D.zdarz.filter(x => !o.zd.includes(x)); if (!l.length) { o.zd = []; l = D.zdarz; } const x = wybierz(o, l); o.zd.push(x); scena(o, x); } }
    return { ok: true, tekst: '', rap: o.rap, dochod: doch };
  };
  Z.orgTuraRozdzialu = o => o.tura - o.od + 1;
  Z.orgZostalo = o => Math.max(0, o.limit - Z.orgTuraRozdzialu(o) + 1);
  function wydarzenia(o) { const t = Z.orgTuraRozdzialu(o); (roz(o).wyd || []).forEach(([r, x], i) => { if (r > t || o.byly.includes(i)) return; o.byly.push(i); if (typeof x === 'function') x(o); else scena(o, x); }); }

  // ---- Cel rozdziału, wynik, następny rozdział ---------------------------------------------------------------------------------------------------------------
  Z.orgCzesci = o => roz(o).czesci(o);
  Z.orgSpelniony = o => { const D = roz(o); return D.ok ? !!D.ok(o) : D.czesci(o).every(c => c.ok); };
  Z.orgPostep = o => { const l = Z.orgCzesci(o); return l.length ? l.reduce((a, c) => a + (c.ok ? 1 : c.p !== undefined ? ogr(c.p, 0, 1) : c.cel ? ogr(c.jest / c.cel, 0, 1) * 0.99 : 0), 0) / l.length : 0; };
  Z.orgMedal = o => { const D = roz(o); if (!Z.orgSpelniony(o)) return 0; const u = Z.orgTuraRozdzialu(o) / o.limit; return ogr(D.medal ? D.medal(o) : u <= 0.8 ? 3 : u <= 0.9 ? 2 : 1, 1, 3); };
  function wynik(o, wygrana, tekst) { if (o.wynik) return; o.wynik = { wygrana, medal: wygrana ? Z.orgMedal(o) || 1 : 0, tekst, t: o.tura }; notuj(o, `${wygrana ? '🏅' : '🏳️'} ${roz(o).nazwa}`, 1); }
  Z.orgWynik = wynik;
  function sprawdz(o, limit) {
    if (o.wynik) return; const D = def(o), RO = roz(o);
    const p = o.uw >= 100 ? txt(D.koniecUwagi, o) : (o.dl || 0) >= R.dlug ? 'Skończyły się pieniądze, a po nich skończyli się ludzie.' : (D.porazka && D.porazka(o)) || (RO.porazka && RO.porazka(o)) || null;
    if (p) { wynik(o, false, p); return; }
    const ok = Z.orgSpelniony(o); if (ok && (RO.odRazu || limit)) wynik(o, true, txt(RO.final, o) || 'Cel osiągnięty.'); else if (limit) wynik(o, false, txt(RO.zaPozno, o) || 'Skończył się czas.');
  }
  Z.nowaOrg = function ({ id, n, poz, ziarno }) {
    const D = Z.ORG[id], po = POZ[poz] ? poz : 'sredni', o = { org: 1, id, n: D.kraje && D.kraje.includes(n) ? n : (D.kraje || [''])[0], poz: po, nr: 1, tura: 1, od: 1, limit: 0, los: (Math.abs(ziarno || Date.now()) % 2147483646) + 1, nid: 1, kasa: 0, uw: 10, ludzie: [], kand: [], reg: {}, ryw: {}, inst: {}, mi: {}, ul: [], d: {}, kol: [], byly: [], zd: [], h: [], rap: [], raz: {}, mody: [], powt: 0, medale: [], wynik: null };
    for (let i = 0; i < 5; i++) los(o);
    for (const r in D.regiony) o.reg[r] = { u: { ja: 0 }, ob: {} };
    for (const [r, X] of Object.entries(D.rywale || {})) o.ryw[r] = { sila: zaokr(X.sila * (0.6 + P(o).sila * 0.4)), st: X.st || 0, zyje: true };
    for (const k in D.inst || {}) o.inst[k] = 0; for (const k in D.mierniki || {}) o.mi[k] = 0;
    o.kasa = 12; D.nowa(o); o.kasa = zaokr(o.kasa * R.start[po]); nowiKandydaci(o); zacznij(o); return o;
  };
  function zacznij(o) {
    const RO = roz(o); o.od = o.tura; o.limit = Math.max(3, Math.round(RO.limit * P(o).limit)); o.wynik = null; o.kol = []; o.byly = [];
    if (RO.start) RO.start(o); if (RO.scena) scena(o, RO.scena); wydarzenia(o);
  }
  Z.orgJestNastepny = o => !!(o.wynik && o.wynik.wygrana && Z.KAMPANIE[o.id].rozdzialy[o.nr]);
  Z.orgNastepny = o => { if (!Z.orgJestNastepny(o)) return false; o.medale[o.nr - 1] = o.wynik.medal; o.nr++; notuj(o, `Rozdział ${o.nr}: ${roz(o).nazwa}`, 1); for (const L of o.ludzie) L.zaj = 0; zacznij(o); return true; };
  Z.orgPowtorz = (kopia, powt) => { const l = Z.powtorkiKampanii(kopia.poz); if (l !== null && powt >= l) return null; const o = JSON.parse(JSON.stringify(kopia)); o.powt = powt + 1; o.los = (o.los * 31 + 7919 * (powt + 1)) % 2147483647 || 1; return o; };
  Z.orgPowtorek = o => { const l = Z.powtorkiKampanii(o.poz); return l === null ? Infinity : Math.max(0, l - o.powt); };

  // ---- Rejestracja kampanii: rozdziały trafiają też do Z.MISJE (nazwa, limit) i Z.KAMPANIE (lista w menu) ----------------------------------------------------
  Z.organizacja = function (id, D) {
    D.id = id; D.slowa = D.slowa || {}; D.zdarz = D.zdarz || []; for (const k of ['ob', 'ul', 'akcje', 'sceny', 'inst', 'mierniki', 'rywale']) D[k] = D[k] || {};
    D.kontrole = D.kontrole || { czlowiek: 'Areszt', czlowiekKr: 'areszt', region: 'Kontrola', kara: 'Grzywna' }; Z.ORG[id] = D;
    Z.KAMPANIE[id] = { id, org: true, nazwa: D.nazwa, ikona: D.ikona, opis: D.opis, kraje: D.kraje || [''], wybor: D.wybor, nazwaMiejsca: D.nazwaMiejsca, opisMiejsca: D.opisMiejsca, epilog: D.epilog, rozdzialy: D.rozdzialy.map((x, i) => `${id}-${i + 1}`) };
    D.rozdzialy.forEach((x, i) => { MI[`${id}-${i + 1}`] = Object.assign({ id: `${id}-${i + 1}`, typ: 'rozdzial', kampania: id, nr: i + 1, org: true, ikona: D.ikona, medale: ['cel w terminie', 'do 90% czasu', 'do 80% czasu'], dzialania: {}, sceny: {} }, x); });
    if (!Z.KOLEJNOSC_KAMPANII.includes(id)) Z.KOLEJNOSC_KAMPANII.push(id);
  };
  // gotowe części celu: wartość z progiem i miernik, którego trzeba pilnować
  const cz = (opis, jest, cel, t, x) => Object.assign({ opis, jest, cel, ok: jest >= cel, t: t || `${Z.liczba(jest, 1)} / ${Z.liczba(cel, 1)}` }, x);
  const pil = (opis, v, prog = 100, x) => Object.assign({ opis, jest: 1, cel: 1, ok: v < prog, p: 1, pas: v / 100, t: `${Math.round(v)} / ${prog}`, zle: v >= prog * 0.75 }, x);
  const PZ = (poz, l, s, t, le) => ({ latwy: l, sredni: s, trudny: t, legenda: le }[poz] || s);
  // próg celu względem stanu z początku rozdziału: co najmniej min, ale zawsze o plus więcej niż teraz (najwyżej maks)
  const prog = (o, k, teraz, min, plus, maks = 100) => (o.d['cel_' + k] = zaokr(Math.min(maks, Math.max(min, teraz + plus))));
  const celu = (o, k) => o.d['cel_' + k];
  Z.orgPomoc = { naj, styl, przec, prog, celu, zaokr, ogr, los, wybierz, def, P, mod, modReg, suma, udz, udzial, pan, moje, razem, kasa, uwaga, inst, mier, lojal, stos, zyja, rozejm, notuj, rap, zmien, O, osoba, wolni, zabierz, scena, cz, pil, PZ, wynik, txt };
})(typeof window !== 'undefined' ? window : globalThis);
