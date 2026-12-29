// ============================================================================
//  MOCARSTWA – zdolności państw związane z regionami świata: umowy w Amerykach (Meksyk), sieć sojuszników (Iran),
//  wojska górskie (Pakistan), Głos Afryki (RPA), Pan Morza Śródziemnego (Włochy), Brama między kontynentami (Egipt), Broń naftowa (Arabia Saudyjska). Liczby i opisy: Z.ZDOLNOSCI w js/logika.js, przydział: scenariusze/bonusy-stale.js.
//  Zdolności ekspansji (Kanada, Indonezja, góry Pakistanu) czyta js/ekspansja.js z pola „eks”.
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { zaokr } = W;

  // umowy handlowe z państwami z podanych regionów: o ile więcej PKB dają firmy
  Z.premiaUmowRegionu = function (stan, n) {
    const F = Z.zd(stan, n).firmyUmowa;
    return F ? Math.min(F.max, F.za * Z.umowyNarodu(stan, n).filter(x => F.regiony.includes(Z.region(stan, x))).length) : 0;
  };
  // zaprzyjaźnione kraje regionu: o ile wyższe podatki
  Z.premiaPrzyjaciolRegionu = function (stan, n) {
    const F = Z.zd(stan, n).podatkiPrzyjaciel; if (!F) return 0;
    let ile = 0; for (const x in stan.narody) if (x !== n && stan.narody[x].zyje && Z.region(stan, x) === F.region && Z.relacja(stan, n, x) >= Z.ZASADY.przyjazn.prog) ile++;
    return Math.min(F.max, F.za * ile);
  };
  Z.haki.mnoznikPodatkow.push((stan, n) => Z.premiaPrzyjaciolRegionu(stan, n));

  // tańsze działania wpływów w jednym regionie albo nad jednym morzem (nazwy krajów ze scenariuszy)
  const NAD_MORZEM = { srodziemne: new Set(['Hiszpania', 'Francja', 'Włochy', 'Malta', 'Słowenia', 'Chorwacja', 'Bośnia i Hercegowina', 'Czarnogóra', 'Jugosławia', 'Austro-Węgry', 'Albania', 'Grecja', 'Turcja', 'Imperium Osmańskie', 'Cypr', 'Cypr Północny',
    'Syria', 'Liban', 'Izrael', 'Palestyna (Zachodni Brzeg)', 'Egipt', 'Libia', 'Tunezja', 'Algieria', 'Maroko']) };
  Z.krajNadMorzem = (stan, k, morze) => !!k && !!stan.narody[k] && !!NAD_MORZEM[morze] && NAD_MORZEM[morze].has(stan.narody[k].nazwa);
  WP.cenyExtra.push((stan, n, k) => { const F = Z.zd(stan, n).wplywy; return F && (F.morze ? Z.krajNadMorzem(stan, k, F.morze) : Z.region(stan, k) === F.region) ? F.cena : 1; });

  // kraje górskie (nazwy ze scenariuszy)
  const GORSKIE = new Set(['Afganistan', 'Nepal', 'Bhutan', 'Tybet', 'Tadżykistan', 'Kirgistan', 'Szwajcaria', 'Austria', 'Austro-Węgry', 'Gruzja', 'Armenia', 'Etiopia', 'Boliwia', 'Peru', 'Ekwador', 'Chile', 'Kolumbia', 'Iran', 'Persja', 'Turcja', 'Imperium Osmańskie',
    'Jugosławia', 'Serbia', 'Czarnogóra', 'Bośnia i Hercegowina', 'Albania', 'Macedonia Północna', 'Kosowo', 'Grecja', 'Bułgaria', 'Laos', 'Lesotho', 'Andora', 'Liechtenstein', 'Jemen', 'Jemen Północny']);
  Z.krajGorski = (stan, n) => !!n && !!stan.narody[n] && GORSKIE.has(stan.narody[n].nazwa);

  // sieć sojuszników: w czasie wojny kraje regionu, w których państwo ma dość wpływów, przysyłają co turę ochotników
  Z.ochotnicyNaTure = function (stan, n) {
    const zd = Z.zd(stan, n), O = zd.ochotnicy; if (!O || !Z.wrogowie(stan, n).length) return 0;
    return Math.min(O.max, O.ile * Z.krajeZWplywem(stan, n, O.od).filter(k => Z.region(stan, k) === zd.wplywy.region && !Z.wWojnie(stan, n, k)).length);
  };
  Z.haki.tura.push((stan, n, N) => {
    const q = Z.ochotnicyNaTure(stan, n); if (!q) return;
    W.dodajUlamek(N, 'wojsko', zaokr(q / Z.DZIALY.wojsko.jedn.krok, 1000));
    if (N.gracz === 'czlowiek') N.raport.push(`🤝 ${Z.zd(stan, n).nazwa}: przybyło ${q} tys. ochotników.`);
  });

  // brama między kontynentami: wojsko dociera do krajów tych regionów jak przez granicę (zasięg, przerzut, zaopatrzenie)
  Z.przezBrame = (stan, n, x) => { const B = Z.zd(stan, n).brama; return !!B && !!x && !!stan.narody[x] && B.includes(Z.region(stan, x)); };
  { const zasieg = Z.zasieg, przerzut = Z.przerzut;
    Z.zasieg = (stan, a, b) => { const z = zasieg(stan, a, b); return z === 'daleko' && Z.przezBrame(stan, a, b) ? 'morze' : z; };
    Z.przerzut = (stan, n, x) => (Z.przezBrame(stan, n, x) ? 1 : przerzut(stan, n, x)); }

  // ---- Broń naftowa: { typ: 'ropa', co: 'cena', v: −1 | 0 | 1 } albo { co: 'odetnij' | 'przywroc', cel }. Stan: stan.brN = { v, vR: tura zmiany, od: { kraj: do tury }, odR } ----
  const { AKCJE, wpis } = W, zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa;
  const B0 = Z.ZASADY.bronNaftowa = {
    ropa: [-0.3, 0, 0.45], paliwo: [-0.15, 0, 0.25], co: 3,         // nacisk na cenę świata: obniżona, zwykła, podniesiona; zmiana co „co” tur
    dochod: [-3, 0, 12], relacje: [1, 0, -1],                      // na turę (×10 mln $, rośnie z dochodem kraju) i relacje z mocarstwami bez własnej ropy
    odciecie: { ile: 2, tury: 6, co: 2, relacje: 20, naTure: 2, inni: 1.5 }   // naraz, na ile tur, przerwa; reszta świata sprzedaje mu ropę o tyle drożej
  };
  Z.panRopy = stan => Object.keys(stan.narody).find(n => stan.narody[n].zyje && Z.zd(stan, n).bronNaftowa) || null;
  const br = stan => (stan.brN && Z.panRopy(stan) ? stan.brN : null);
  Z.cenaRopySterowana = stan => { const b = br(stan); return b ? b.v || 0 : 0; };
  Z.naciskCeny = (stan, s) => (B0[s] && (s === 'ropa' || s === 'paliwo') ? B0[s][Z.cenaRopySterowana(stan) + 1] : 0);
  Z.odcietyOdRopy = (stan, n) => { const b = br(stan); return !!(b && b.od && b.od[n] >= stan.runda); };
  const kraje = (stan, n) => Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && Z.mocarstwo(stan, x));
  Z.dochodZRopy = (stan, n) => { const v = Z.zd(stan, n).bronNaftowa ? B0.dochod[Z.cenaRopySterowana(stan) + 1] : 0; return v ? zaokr(v * (v > 0 ? 1 + Math.min(4, stan.runda / 10) : 1)) : 0; };
  Z.haki.dochod.push((stan, n) => (stan.brN ? Z.dochodZRopy(stan, n) : 0));
  Z.haki.cenaKontraktu.push((stan, n, od, s) => { if (s !== 'ropa' && s !== 'paliwo' || !stan.brN || !Z.odcietyOdRopy(stan, n)) return null; const p = Z.panRopy(stan); return od === p || (!Z.mocarstwo(stan, od) && Z.region(stan, od) === 'wschod' && od !== Z.patron(stan, n)) ? { m: 1, odmowa: `broń naftowa: ${naz(stan, p)}` } : { m: B0.odciecie.inni, opis: `broń naftowa +${Math.round((B0.odciecie.inni - 1) * 100)}%` }; });
  Z.bladRopy = function (stan, n, co, cel) {
    if (!Z.zd(stan, n).bronNaftowa || !Z.mocarstwo(stan, n)) return 'To potrafi tylko pan ropy.'; const b = stan.brN || {}, Q = B0.odciecie, ile = Object.values(b.od || {}).filter(t => t >= stan.runda).length, za = r => `Znów za ${r} ${r === 1 ? 'turę' : 'tury'}.`;
    if (co === 'cena') return b.vR !== undefined && b.vR + B0.co > stan.runda ? za(b.vR + B0.co - stan.runda) : null;
    if (!cel || !Object.hasOwn(stan.narody, cel) || cel === n || !stan.narody[cel].zyje) return 'Wybierz państwo.';
    if (co === 'przywroc') return Z.odcietyOdRopy(stan, cel) ? null : 'To państwo nie jest odcięte.';
    if (Z.odcietyOdRopy(stan, cel)) return 'Już odcięte.'; if (Z.zalezne(stan, n, cel) || Z.wSojuszu(stan, n, cel)) return 'To twój sojusznik.'; if (ile >= Q.ile) return `Najwyżej ${Q.ile} państwa naraz.`;
    return b.odR !== undefined && b.odR + Q.co > stan.runda ? za(b.odR + Q.co - stan.runda) : null;
  };
  AKCJE.ropa = function (stan, n, a, N) {
    if (!['cena', 'odetnij', 'przywroc'].includes(a.co)) return zle('Nieznane działanie.'); const e = Z.bladRopy(stan, n, a.co, a.cel); if (e) return zle(e); const b = stan.brN = stan.brN || { v: 0 };
    if (a.co === 'cena') { const v = +a.v; if (![-1, 0, 1].includes(v)) return zle('Wybierz cenę.'); if (v === (b.v || 0)) return zle('Taka cena już obowiązuje.'); b.v = v; b.vR = stan.runda; const t = v > 0 ? 'podnosi cenę ropy na świecie' : v < 0 ? 'obniża cenę ropy na świecie' : 'przestaje sterować ceną ropy'; wpis(stan, `🛢️ ${N.nazwa} ${t}.`, 'wazne', [n]); return { ok: true, tekst: v > 0 ? 'Ropa drożeje na całym świecie.' : v < 0 ? 'Ropa tanieje na całym świecie.' : 'Cena ropy wraca do zwykłej.' }; }
    if (a.co === 'przywroc') { delete b.od[a.cel]; Z.zmienRelacje(stan, n, a.cel, 10); wpis(stan, `🛢️ ${N.nazwa} znów sprzedaje ropę: ${naz(stan, a.cel)}.`, 'dyplomacja', [n, a.cel]); return { ok: true, tekst: `${naz(stan, a.cel)}: dostawy ropy wracają.` }; }
    const Q = B0.odciecie; (b.od = b.od || {})[a.cel] = stan.runda + Q.tury - 1; b.odR = stan.runda; Z.zmienRelacje(stan, n, a.cel, -Q.relacje);
    const l = (stan.kontrakty || []).filter(k => k.dla === a.cel && (k.s === 'ropa' || k.s === 'paliwo') && (k.od === n || (!Z.mocarstwo(stan, k.od) && Z.region(stan, k.od) === 'wschod' && k.od !== Z.patron(stan, a.cel)))); for (const k of l) W.zakonczKontrakt(stan, k, 'broń naftowa');
    wpis(stan, `🛢️ ⚠ ${N.nazwa} odcina ropę: ${naz(stan, a.cel)}${l.length ? ` (zerwane kontrakty: ${l.length})` : ''}.`, 'wazne', [n, a.cel]); return { ok: true, tekst: `${naz(stan, a.cel)} bez ropy z Bliskiego Wschodu przez ${Q.tury} tur. Relacje −${Q.relacje}.` };
  };
  Z.haki.runda.push(stan => {
    const b = stan.brN; if (!b) return; const n = Z.panRopy(stan); if (!n) { delete stan.brN; return; }
    const r = B0.relacje[(b.v || 0) + 1]; if (r) for (const x of kraje(stan, n)) if (!Z.wSojuszu(stan, n, x) && Z.stopienZloza(stan, x, 'ropa') < 2) Z.zmienRelacje(stan, n, x, r);
    if (b.od) { for (const x of Object.keys(b.od)) { if (b.od[x] < stan.runda || !stan.narody[x].zyje) delete b.od[x]; else Z.zmienRelacje(stan, n, x, -B0.odciecie.naTure); } if (!Object.keys(b.od).length) delete b.od; }
  });
  WP.gdyAI.push(AI => {
    const wladza = AI.wladza;
    AI.wladza = function (stan, n, N) {
      if (wladza) wladza(stan, n, N); if (!Z.zd(stan, n).bronNaftowa || !Z.mocarstwo(stan, n) || stan.runda < 5) return;
      if (!Z.bladRopy(stan, n, 'cena') && W.los(stan) < 0.12) { const l = kraje(stan, n), sr = l.reduce((a, x) => a + Z.relacja(stan, n, x), 0) / Math.max(1, l.length), v = sr < -15 ? -1 : sr > 0 ? 1 : 0; if (v !== Z.cenaRopySterowana(stan)) Z.akcja(stan, n, { typ: 'ropa', co: 'cena', v }); }
      const w = kraje(stan, n).filter(x => (Z.wWojnie(stan, n, x) || Z.relacja(stan, n, x) < -55) && !Z.bladRopy(stan, n, 'odetnij', x)).sort((x, y) => Z.relacja(stan, n, x) - Z.relacja(stan, n, y))[0]; if (w && W.los(stan) < 0.25) Z.akcja(stan, n, { typ: 'ropa', co: 'odetnij', cel: w });
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
