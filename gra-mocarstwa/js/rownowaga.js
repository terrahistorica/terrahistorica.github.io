// ============================================================================
//  MOCARSTWA – równowaga świata: gniew za podboje i koalicja obronna („Świat się broni”), załogi u państw satelickich,
//  traktaty wojskowe: światowy limit zbrojeń, umowa dwóch państw z inspekcjami, zakaz armii dla pokonanego
//  Okno: js/okno-sztabu.js. Sztab wojenny: js/sztab.js. Objaśnienia: js/opisy.js.
//  Stan: stan.agr = { państwo: punkty gniewu }, stan.obr = { l: agresor, cz: [członkowie], st: 1 wspólna obrona / 2 wojna, od, odR: kogo bronić w tej rundzie, ult: tura ataku }
//    stan.satelity[].sila = 1 (zdobyty siłą, wymaga załogi), u.zal = 0 brak / 1 mała / 2 pełna, N.zalS = część siły związana u satelitów, N.zalB = jakiej części załóg brakuje
//    stan.umZb = [{ a, b, do, lim: { państwo: { wojsko, lotnictwo, flota, glowice } }, insp }], N.zak = { do, kto }, N.limP = tury ponad światowym limitem
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, wpis } = W;
  const F = Z.ZASADY.rownowaga = {
    // punkty gniewu: wypowiedzenie wojny, zrobienie satelity siłą, zniknięcie kraju; mocarstwo jako ofiara; wojna z powodem
    // spokoj = po tylu turach bez nowej wojny zaczętej przez to państwo gniew mija „szybko” razy szybciej; dyktatura jako ofiara: demokracje przymykają oko (ZASADY.dyktator)
    agresja: { wojna: 5, satelita: 6, upadek: 5, mocarstwo: 2.5, powod: 0.6, spadek: 2, spokoj: 3, szybko: 2, max: 140 },
    // koalicja: od „prog” wspólna obrona (sankcje, broń dla ofiar), od „wojna” po ostrzeżeniu sama wypowiada wojnę; kończy się poniżej „koniec”
    obrona: { prog: 40, wojna: 75, koniec: 22, min: 2, max: 7, sankcje: 3, relacje: 2, bron: 0.1, ostrzezenie: 2, sily: 1, ilu: 3, broni: 2, przerwa: 5, zmiana: 20, wyrzuty: { uwolnij: 22, odszkodowanie: 15, koszt: 45, co: 3 } },
    // załoga: tys. żołnierzy w małym kraju i w mocarstwie, część przy każdym ustawieniu, zmiana oporu na turę, najwyżej tyle wojska można związać; po „spokoj” turach wystarcza połowa
    zaloga: { maly: 9, zaZiemie: 2, malyMax: 22, mocarstwo: 45, czesc: [0, 0.5, 1], opor: [3, 0, -3], mocOpor: 2, max: 0.6, brak: 9, dyktatura: 1.3, spokoj: 15, nazwy: ['Bez załogi', 'Mała załoga', 'Pełna załoga'] },
    limit: { prog: 1.5, laska: 2, podatki: 0.08, relacje: 3, gniew: 2, od: 8, wniosek: 18, komputer: 1.35 },
    umowa: { tury: 8, luz: 1.1, podatki: 0.015, max: 3, relacje: 8, inspekcja: 8, szansa: 0.6, kara: 30, opinia: 6, oszust: 0.22 },
    zakaz: { tury: 12, sila: 0.5, ulga: 14 }, demobilizacja: { czesc: 0.1, zwrot: 0.3 }
  };
  const zle = blad => ({ ok: false, blad }), naz = (stan, n) => stan.narody[n].nazwa, czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); };
  const tur = t => `${t} ${t === 1 ? 'turę' : t % 10 >= 2 && t % 10 <= 4 && (t < 10 || t > 20) ? 'tury' : 'tur'}`, moce = stan => Object.keys(stan.narody).filter(n => stan.narody[n].zyje && Z.mocarstwo(stan, n)), los = Z.losSztabu;
  const cena = (stan, n, k) => Z.cenaSztabu(stan, n, k);
  // średnia siła mocarstw, raz na rundę
  const sily = new WeakMap();
  Z.sredniaSilaMocarstw = function (stan) { let p = sily.get(stan); if (!p || p.r !== stan.runda) { const l = moce(stan); sily.set(stan, p = { r: stan.runda, v: l.reduce((a, n) => a + Z.silaWojska(stan, n), 0) / Math.max(1, l.length) }); } return p.v; };

  // ---- Gniew świata za podboje -------------------------------------------------------------------------------------------------------
  const A0 = F.agresja, O = F.obrona, dziala = Z.swiatSieBroni = stan => !stan.misja && !stan.org && moce(stan).length >= 5;
  Z.gniewPodboju = (stan, n) => (stan.agr || {})[n] || 0;
  Z.agresorSwiata = stan => (stan.obr ? stan.obr.l : null);
  function gniew(stan, n, ile) { if (!dziala(stan) || !Z.mocarstwo(stan, n)) return; stan.agr = stan.agr || {}; const v = Math.round(ogr((stan.agr[n] || 0) + ile, 0, A0.max) * 10) / 10; if (v > 0) stan.agr[n] = v; else delete stan.agr[n]; }
  Z.dodajGniew = gniew;
  // udział demokracji wśród mocarstw: tyle świata przymyka oko na podbój dyktatury
  const oko = (stan, x) => { if (!Z.ustroj || !stan.narody[x] || Z.ustroj(stan, x) !== 'dyktatura') return 1; const l = moce(stan); return 1 - (1 - Z.ZASADY.dyktator) * l.filter(n => Z.ustroj(stan, n) === 'demokracja').length / Math.max(1, l.length); };
  Z.lagodniejszyGniew = oko;
  const mnGniewu = (stan, n, x) => (Z.CELE_WOJNY[Z.celWojny(stan, n, x)] || { gniew: 1 }).gniew;
  Z.haki.wojna.push((stan, a, b) => {
    if (!dziala(stan)) return; const A = stan.narody[a], K = stan.obr;
    if (Z.zalezne(stan, a, b) || (K && K.l === b)) return;   // bunt satelity i walka z agresorem nie są napaścią
    if (Z.gniewPodboju(stan, b) >= O.prog) return;
    A.wojR = stan.runda;
    gniew(stan, a, A0.wojna * oko(stan, b) * (Z.mocarstwo(stan, b) ? A0.mocarstwo : 1) * ((A.casus || {})[b] >= stan.runda ? A0.powod : 1) * mnGniewu(stan, a, b));
    if (K && K.l === a && K.cz.includes(b)) K.odR = (K.odR || []).concat(b);
  });
  Z.haki.satelita.push((stan, s, pat, dobrowolnie) => {
    const x = (stan.satelity || []).find(q => q.s === s && q.p === pat); if (!x || dobrowolnie || !Z.mocarstwo(stan, pat) || stan.misja) return;   // wyzwania i kampanie mają własną równowagę
    x.sila = 1; x.u = x.u || { pod: null, sur: {}, op: 10 }; gniew(stan, pat, A0.satelita * oko(stan, s) * (Z.mocarstwo(stan, s) ? A0.mocarstwo : 1)); przeliczZalogi(stan, pat);
  });
  Z.haki.upadek.push((stan, n, zw) => { if (zw && stan.narody[zw]) gniew(stan, zw, A0.upadek * oko(stan, n)); if (stan.agr) delete stan.agr[n]; if (stan.obr) { if (stan.obr.l === n) delete stan.obr; else stan.obr.cz = stan.obr.cz.filter(x => x !== n); } if (stan.umZb) { stan.umZb = stan.umZb.filter(u => u.a !== n && u.b !== n); if (!stan.umZb.length) delete stan.umZb; } for (const k of ['zak', 'limP', 'zalS', 'zalB']) delete stan.narody[n][k]; });
  // zmiana celu w trakcie wojny: większy cel to większy gniew, mniejszy trochę go zmniejsza
  Z.zmianaCelu = (stan, n, x, byl, jest) => { const w = Z.wojna(stan, n, x); if (w && w.a === n) gniew(stan, n, A0.wojna * oko(stan, x) * (Z.mocarstwo(stan, x) ? A0.mocarstwo : 1) * (jest - byl) * (jest > byl ? 1.2 : 0.6)); };

  // ---- Koalicja obronna -----------------------------------------------------------------------------------------------------------------
  const chetni = (stan, l) => moce(stan).filter(n => n !== l && !Z.kupiony(stan, l, n) && !Z.wSojuszu(stan, n, l) && !Z.zalezne(stan, n, l) && !Z.patron(stan, n) && !Z.pakt(stan, n, l) && Z.gniewPodboju(stan, n) < O.prog && Z.relacja(stan, n, l) < 45);
  const moze = (stan, n, l) => !Z.wrogowie(stan, n).length && !Z.wSojuszu(stan, n, l) && !Z.pakt(stan, n, l) && !Z.patron(stan, n) && stan.narody[n].d.stabilnosc > -3 && Z.dojdzie(stan, n, l, stan.obr ? stan.obr.cz : []);
  // kogo koalicja chce najbardziej: sąsiad agresora, potem ten, kto dopłynie, silny i niechętny agresorowi
  const przydatny = (stan, n, l) => (Z.styk(stan, n, l) ? 60 : 50 * Z.przerzut(stan, n, l)) + 25 * Math.min(2, Z.silaWojska(stan, n) / Math.max(0.01, Z.sredniaSilaMocarstw(stan))) - 0.4 * Z.relacja(stan, n, l);
  const wojnaKoalicji = (stan, n, l) => { if (!stan.narody[n].zyje || !stan.narody[l].zyje || Z.wWojnie(stan, n, l) || !Z.moznaDolaczyc(stan, n, l)) return false; W.wypowiedzWojne(stan, n, l); return Z.wWojnie(stan, n, l); };
  // o tyle gniew maleje co turę; kto od kilku tur nikogo nie napada, temu świat wybacza szybciej
  Z.spadekGniewu = (stan, n) => A0.spadek * (stan.narody[n].wojR === undefined || stan.runda - stan.narody[n].wojR >= A0.spokoj ? A0.szybko : 1);
  function koalicja(stan) {
    if (!dziala(stan)) { delete stan.obr; delete stan.agr; return; }
    if (stan.agr) for (const n of Object.keys(stan.agr)) { const v = Math.round((stan.agr[n] - Z.spadekGniewu(stan, n)) * 10) / 10; if (v > 0 && stan.narody[n].zyje) stan.agr[n] = v; else delete stan.agr[n]; } if (stan.agr && !Object.keys(stan.agr).length) delete stan.agr;
    let K = stan.obr;
    // ktoś inny podbija dużo więcej: koalicja, która jeszcze nie walczy, zajmuje się groźniejszym
    if (K && !K.cz.some(n => Z.wWojnie(stan, n, K.l))) { const g = Math.max(O.prog, Z.gniewPodboju(stan, K.l) + O.zmiana); if (Object.entries(stan.agr || {}).some(([n, v]) => n !== K.l && v >= g && stan.narody[n].zyje && !Z.patron(stan, n))) { wpis(stan, `🛡️ Sojusz obronny przeciw państwu ${naz(stan, K.l)} kończy działalność.`, 'dyplomacja', K.cz.concat(K.l)); delete stan.obr; delete stan.obrPo; K = undefined; } }
    if (!K) {
      if (stan.obrPo > stan.runda) return; delete stan.obrPo;
      const l = Object.entries(stan.agr || {}).filter(([n, v]) => v >= O.prog && !Z.patron(stan, n)).sort((a, b) => b[1] - a[1])[0]; if (!l) return;
      const cz = chetni(stan, l[0]).filter(n => !czlowiek(stan.narody[n])).map(n => [n, przydatny(stan, n, l[0])]).sort((a, b) => b[1] - a[1]).slice(0, O.max).map(x => x[0]); if (cz.length < O.min) return;
      K = stan.obr = { l: l[0], cz, st: 1, od: stan.runda }; wpis(stan, `🛡️ ⚠ Świat się broni: ${cz.map(n => naz(stan, n)).join(', ')} zawierają sojusz obronny przeciw państwu ${naz(stan, l[0])}.`, 'wazne', moce(stan));
      for (const n of cz.slice(0, O.sankcje)) if (!Z.sankcjeOd(stan, n).some(x => x.cel === K.l)) W.nalozSankcje(stan, n, K.l);
    }
    const L = stan.narody[K.l], pkt = Z.gniewPodboju(stan, K.l); K.cz = K.cz.filter(n => stan.narody[n].zyje && !Z.wSojuszu(stan, n, K.l) && !Z.patron(stan, n));
    const walczy = K.cz.filter(n => Z.wWojnie(stan, n, K.l));
    if (!L.zyje || Z.patron(stan, K.l) || (pkt < O.koniec && !walczy.length) || K.cz.length < O.min) { wpis(stan, `🛡️ Sojusz obronny przeciw państwu ${naz(stan, K.l)} kończy działalność.`, 'dyplomacja', K.cz.concat(K.l)); delete stan.obr; stan.obrPo = stan.runda + O.przerwa; return; }
    for (const n of K.cz) if (Z.relacja(stan, n, K.l) > -60) Z.zmienRelacje(stan, n, K.l, -O.relacje);
    // broń dla wszystkich, którzy walczą z agresorem (oprócz jego satelitów)
    for (const x of Z.wrogowie(stan, K.l)) if (Z.wWojnie(stan, x, K.l)) Z.premiaFrontu(stan, x, K.l, O.bron, 2, 'broń od koalicji');
    // napad na członka: pozostali idą z pomocą
    if (K.odR) { let ile = 0; for (const n of K.cz) if (ile < O.broni && !K.odR.includes(n) && !czlowiek(stan.narody[n]) && moze(stan, n, K.l) && wojnaKoalicji(stan, n, K.l)) ile++; for (const n of K.cz) if (czlowiek(stan.narody[n]) && !Z.wWojnie(stan, n, K.l)) raport(stan.narody[n], `🛡️ ⚠ ${L.nazwa} napada na państwo z twojej koalicji. Sojusznicy czekają na pomoc.`); delete K.odR; }
    if (pkt >= O.wojna && !walczy.length) {
      if (K.ult === undefined) { K.ult = stan.runda + O.ostrzezenie; wpis(stan, `🛡️ ⚠ Koalicja ostrzega państwo ${L.nazwa}: za ${tur(O.ostrzezenie)} wojna. Uspokoi ją uwolnienie satelity albo odszkodowanie.`, 'wazne', moce(stan)); }
      else if (K.ult <= stan.runda && !Z.ochronaStartu(stan, K.l)) {
        const sila = Z.silaWojska(stan, K.l) * O.sily, ilu = O.ilu + (stan.poziom === 'bardzoTrudny' ? 2 : stan.poziom === 'trudny' ? 1 : stan.poziom === 'latwy' ? -1 : 0), l = K.cz.filter(n => !czlowiek(stan.narody[n]) && moze(stan, n, K.l) && Z.moznaDolaczyc(stan, n, K.l)).sort((a, b) => Z.styk(stan, b, K.l) - Z.styk(stan, a, K.l) || Z.silaWojska(stan, b) - Z.silaWojska(stan, a)), ida = [], limit = czlowiek(L) ? Math.min(ilu, Z.ZASADY.dolacza.ilu) : ilu; let s = 0;
        for (const n of l) { if (ida.length >= limit || (s >= sila && ida.length >= 2)) break; ida.push(n); s += Z.silaWojska(stan, n); }
        if (ida.length && s >= sila * 0.45) { K.st = 2; delete K.ult; wpis(stan, `🛡️ ⚔ Koalicja uderza na państwo ${L.nazwa}: ${ida.map(n => naz(stan, n)).join(', ')}.`, 'wazne', moce(stan)); for (const n of ida) if (wojnaKoalicji(stan, n, K.l)) Z.premiaFrontu(stan, n, K.l, 0.1, 4, 'wspólne uderzenie'); for (let i = 1; i < ida.length; i++) stan.wspolne = (stan.wspolne || []).concat({ a: ida[0], b: ida[i], cel: K.l, od: stan.runda, r: 1 }); }
        else K.ult = stan.runda + O.ostrzezenie;
      }
    } else if (pkt < O.wojna) delete K.ult;
    // nowi członkowie
    for (const n of chetni(stan, K.l)) if (K.cz.length < O.max && !K.cz.includes(n) && !czlowiek(stan.narody[n]) && Z.relacja(stan, n, K.l) < 0 && los(stan) < 0.2) { K.cz.push(n); wpis(stan, `🛡️ ${naz(stan, n)} dołącza do sojuszu obronnego przeciw państwu ${L.nazwa}.`, 'dyplomacja', [n, K.l]); }
  }
  // kto walczy razem przeciw agresorowi, ten wspiera się na froncie jak sojusznik
  { const s0 = Z.wSojuszu; Z.wspolnieBroni = (stan, a, b) => !!stan.obr && stan.obr.cz.includes(a) && stan.obr.cz.includes(b) && Z.wWojnie(stan, a, stan.obr.l) && Z.wWojnie(stan, b, stan.obr.l) && !s0(stan, a, b);
    const naFroncie = Z.silaNaFroncie;
    Z.silaNaFroncie = function (stan, n, x) { const s = naFroncie(stan, n, x), K = stan.obr; if (!K || K.l !== x || !K.cz.includes(n)) return s; const r = Z.rodzajFrontu(stan, n, x); let v = s; for (const y of K.cz) if (y !== n && Z.wspolnieBroni(stan, n, y)) v += Z.silaWojska(stan, y, r, x) / Math.sqrt(Math.max(1, Z.wrogowie(stan, y).length)) * Z.mnoznikFrontu(stan, y, x) * Z.ZASADY.wojna.sojusznik; return v; }; }

  // ---- Załogi u państw satelickich ---------------------------------------------------------------------------------------------------------
  const G = F.zaloga;
  Z.wymagaZalogi = (stan, p, s) => { const x = (stan.satelity || []).find(q => q.p === p && q.s === s); return !!(x && x.sila); };
  Z.zalogaSatelity = (stan, p, s) => { const x = (stan.satelity || []).find(q => q.p === p && q.s === s), z = x && x.u ? x.u.zal : undefined; return z === undefined ? 1 : z; };
  // ile tys. żołnierzy wiąże pełna załoga w tym kraju
  Z.pelnaZaloga = function (stan, p, s) { const x = (stan.satelity || []).find(q => q.p === p && q.s === s); if (!x || !x.sila) return 0; const v = Z.mocarstwo(stan, s) ? G.mocarstwo : Math.min(G.malyMax, G.maly + G.zaZiemie * Z.terytoriaNarodu(stan, s).length); return Math.round(v * (x.u && x.u.dykt ? G.dyktatura : 1) * (stan.runda - (x.od || 0) >= G.spokoj ? 0.5 : 1)); };
  Z.zalogiRazem = (stan, p) => Z.satelityNarodu(stan, p).reduce((a, s) => a + Z.pelnaZaloga(stan, p, s) * G.czesc[Z.zalogaSatelity(stan, p, s)], 0);
  function przeliczZalogi(stan, n) { const N = stan.narody[n], r = Z.mocarstwo(stan, n) ? Z.zalogiRazem(stan, n) : 0; if (!r) { delete N.zalS; delete N.zalB; return; } const z = Math.max(1, Z.zolnierze(N)), max = z * G.max; N.zalS = Math.round(Math.min(max, r) / z * 1000) / 1000; const brak = Math.round(Math.max(0, 1 - max / r) * 100) / 100; if (brak) N.zalB = brak; else delete N.zalB; }
  { const zal = Z.zaloga, zmiana = Z.zmianaOporuSatelity;
    Z.zaloga = (stan, n) => Math.min(Math.max(G.max, Z.ZASADY.dowodzenie.okupacja.silaMax), zal(stan, n) + (stan.narody[n].zalS || 0));
    Z.zmianaOporuSatelity = function (stan, p, s) { const v = zmiana(stan, p, s); if (!Z.wymagaZalogi(stan, p, s)) return v; const z = Z.zalogaSatelity(stan, p, s); return Math.round((v + (G.opor[z] + (Z.mocarstwo(stan, s) && z < 2 ? G.mocOpor : 0) + (z ? G.brak * (stan.narody[p].zalB || 0) : 0)) * (Z.podDyktatura(stan, s) ? 0.5 : 1)) * 10) / 10; }; }

  // ---- Światowy limit zbrojeń (głosowanie) ---------------------------------------------------------------------------------------------------------
  const L0 = F.limit; let liczy = false;
  Z.limitZbrojen = stan => (Z.uchwala(stan, 'limit') ? L0.prog * Z.sredniaSilaMocarstw(stan) : 0);
  Z.ponadLimit = (stan, n) => { const l = Z.limitZbrojen(stan); return l > 0 && Z.silaWojska(stan, n) > l; };
  WP.TEMATY.limit = { nazwa: 'Światowy limit zbrojeń', opis: `armia najwyżej ${Z.liczba(L0.prog, 1)} średniej mocarstw; kto ją przekroczy: podatki −${Math.round(L0.podatki * 100)}%, relacje −${L0.relacje} na turę`, gdy: stan => stan.runda >= L0.od && moce(stan).some(n => Z.silaWojska(stan, n) > 1.6 * Z.sredniaSilaMocarstw(stan)) };
  WP.zdania = Object.assign(WP.zdania || {}, { limit: (stan, n) => (Z.silaWojska(stan, n) > 1.3 * Z.sredniaSilaMocarstw(stan) ? 'przeciw' : 'za') });
  Z.haki.mnoznikPodatkow.push((stan, n) => { const N = stan.narody[n]; return (N.limP > L0.laska ? -L0.podatki : 0) + (stan.umZb ? Math.min(F.umowa.max, stan.umZb.filter(u => u.a === n || u.b === n).length) * F.umowa.podatki : 0); });
  function limitRunda(stan) {
    const jest = !!Z.uchwala(stan, 'limit');
    for (const n of moce(stan)) { const N = stan.narody[n]; if (!jest || !Z.ponadLimit(stan, n)) { delete N.limP; continue; } N.limP = (N.limP || 0) + 1; if (N.limP <= L0.laska) { raport(N, `📜 ⚠ Armia przekracza światowy limit zbrojeń. Masz ${tur(L0.laska - N.limP + 1)}, żeby ją zmniejszyć.`); continue; } for (const x of moce(stan)) if (x !== n) Z.zmienRelacje(stan, n, x, -L0.relacje); gniew(stan, n, L0.gniew); raport(N, `📜 Łamiesz światowy limit zbrojeń: podatki −${Math.round(L0.podatki * 100)}%, relacje −${L0.relacje} ze wszystkimi.`); }
  }

  // ---- Umowa dwóch państw o ograniczeniu broni -------------------------------------------------------------------------------------------------------
  const U = F.umowa;
  Z.KAT_UMOWY = { wojsko: 'Czołgi i wozy', lotnictwo: 'Samoloty', flota: 'Okręty', glowice: 'Głowice jądrowe' };
  Z.stanBroni = (stan, n) => { const N = stan.narody[n], w = { wojsko: 0, lotnictwo: 0, flota: 0, glowice: N.glowice || 0 }; for (const [t, q] of Object.entries(N.sprzet || {})) { const S = Z.SPRZET[t]; if (S && !S.piechota && q > 0) w[S.kat] += q; } return w; };
  const minimum = { wojsko: 40, lotnictwo: 25, flota: 4, glowice: 1 };
  Z.umowyZbrojen = (stan, n) => (stan.umZb || []).filter(u => u.a === n || u.b === n);
  Z.umowaZbrojen = (stan, a, b) => (stan.umZb || []).find(u => (u.a === a && u.b === b) || (u.a === b && u.b === a)) || null;
  Z.ponadUmowe = (stan, u, n) => { const w = Z.stanBroni(stan, n); return Object.keys(Z.KAT_UMOWY).filter(k => w[k] > u.lim[n][k]); };
  W.NAZWY_PROP.limitDwoch = 'ograniczenia zbrojeń';
  Z.haki.propozycja.limitDwoch = {
    blad: (stan, n, cel) => (!Z.mocarstwo(stan, n) || !Z.mocarstwo(stan, cel) ? 'Tylko między mocarstwami.' : Z.umowaZbrojen(stan, n, cel) ? 'Taka umowa już działa.' : Z.wWojnie(stan, n, cel) ? 'Trwa wojna.' : null),
    przyjmij: (stan, p) => { const lim = {}; for (const n of [p.od, p.do]) { const w = Z.stanBroni(stan, n); lim[n] = {}; for (const k of Object.keys(Z.KAT_UMOWY)) lim[n][k] = Math.max(minimum[k], Math.ceil(w[k] * U.luz)); } stan.umZb = (stan.umZb || []).concat({ a: p.od, b: p.do, do: stan.runda + U.tury, lim }); Z.zmienRelacje(stan, p.od, p.do, U.relacje); wpis(stan, `📜 Umowa o ograniczeniu zbrojeń: ${naz(stan, p.od)} i ${naz(stan, p.do)} (na ${tur(U.tury)}).`, 'wazne', [p.od, p.do]); },
    ocen: (stan, p) => { const r = Z.relacja(stan, p.do, p.od), s = Z.silaWojska(stan, p.do) / Math.max(0.01, Z.silaWojska(stan, p.od)); return r < -45 ? { zgoda: false, powod: 'nie ufa ci' } : s > 1.4 && r < 40 ? { zgoda: false, powod: 'ma przewagę i chce ją utrzymać' } : r >= -20 || s < 0.85 ? true : { zgoda: false, powod: 'za słabe relacje' }; },
    opis: () => `proponuje <b>ograniczenie zbrojeń</b> na ${tur(U.tury)}: żadna strona nie ma więcej broni niż dziś (+10%). Podatki obu stron +${Z.liczba(U.podatki * 100, 1)}%`
  };
  // komputer dotrzymuje umów (chyba że oszukuje), limitu i zakazu; człowieka powstrzymuje tylko zakaz po przegranej wojnie
  Z.zakazArmii = (stan, n) => { const z = stan.narody[n].zak; return z && z.do > stan.runda ? z : null; };
  { const zamow = AKCJE.zamow;
    AKCJE.zamow = function (stan, n, a, N) {
      const S = Z.SPRZET[a.sprzet], z = Z.zakazArmii(stan, n);
      if (z && S && Z.silaWojska(stan, n) >= F.zakaz.sila * Z.sredniaSilaMocarstw(stan)) return zle(`Traktat pokojowy zabrania ci większej armii, jeszcze ${tur(z.do - stan.runda)}.`);
      if (S && !S.piechota && !czlowiek(N) && stan.umZb) for (const u of Z.umowyZbrojen(stan, n)) if (WP.skrot(stan, n, 'osz' + u.do) / 4294967296 >= U.oszust && Z.stanBroni(stan, n)[S.kat] + Math.floor(+a.ile || 0) > u.lim[n][S.kat]) return zle('Umowa o ograniczeniu zbrojeń.');
      return zamow(stan, n, a, N);
    }; }
  Z.szansaInspekcji = (stan, n, x) => Math.round(ogr(U.szansa + 0.07 * ((stan.narody[n].d.wywiadZ || 0) - (stan.narody[x].d.wywiadW || 0)), 0.2, 0.95) * 100) / 100;
  function nalozZakaz(stan, n, kto) { stan.narody[n].zak = { do: stan.runda + F.zakaz.tury, kto }; }
  if (Z.WARUNKI) Z.WARUNKI.zakaz = { nazwa: 'Zakaz dużej armii', ikona: '📜', cena: 50, wspolny: true, opis: `przez ${tur(F.zakaz.tury)} jego armia ma najwyżej ${Math.round(F.zakaz.sila * 100)}% średniej mocarstw`, blad: (stan, n, x) => (Z.mocarstwo(stan, x) ? null : 'Tylko dla mocarstw.'), zrob: (stan, n, x) => { nalozZakaz(stan, x, n); return tur(F.zakaz.tury); } };

  // ---- Akcja gry: { typ: 'rownowaga', co, … } -----------------------------------------------------------------------------------------------------------
  const CO = {
    dolacz(stan, n) { const K = stan.obr; if (!K) return zle('Nie ma sojuszu obronnego.'); if (!Z.mocarstwo(stan, n) || Z.patron(stan, n)) return zle('Tylko dla niezależnych mocarstw.'); if (K.l === n) return zle('Ten sojusz jest przeciw tobie.'); if (K.cz.includes(n)) return zle('Już do niego należysz.'); if (Z.wSojuszu(stan, n, K.l)) return zle('Agresor to twój sojusznik.'); K.cz.push(n); Z.zmienRelacje(stan, n, K.l, -10); for (const x of K.cz) if (x !== n) Z.zmienRelacje(stan, n, x, 5); return { ok: true, tekst: `Dołączasz do sojuszu obronnego przeciw państwu ${naz(stan, K.l)}.` }; },
    odejdz(stan, n) { const K = stan.obr; if (!K || !K.cz.includes(n)) return zle('Nie należysz do sojuszu obronnego.'); K.cz = K.cz.filter(x => x !== n); for (const x of K.cz) Z.zmienRelacje(stan, n, x, -5); return { ok: true, tekst: 'Odchodzisz z sojuszu obronnego.' }; },
    odszkodowanie(stan, n, a, N) { const Q = O.wyrzuty; if (!Z.gniewPodboju(stan, n)) return zle('Świat nie ma do ciebie pretensji.'); if (N.odsR !== undefined && N.odsR + Q.co > stan.runda) return zle(`Znów za ${tur(N.odsR + Q.co - stan.runda)}.`); const c = cena(stan, n, Q.koszt); if (N.skarb < c) return zle(`Za mało pieniędzy (potrzeba ${Z.kasa(c)}).`); N.skarb = zaokr(N.skarb - c); N.odsR = stan.runda; gniew(stan, n, -Q.odszkodowanie); return { ok: true, tekst: `Wypłacasz odszkodowania: gniew świata −${Q.odszkodowanie}.` }; },
    zaloga(stan, n, a) { const x = (stan.satelity || []).find(q => q.p === n && q.s === a.cel), z = Math.floor(+a.z); if (!x || !x.sila) return zle('Ten kraj nie wymaga załogi.'); if (![0, 1, 2].includes(z)) return zle('Wybierz załogę.'); x.u = x.u || { pod: null, sur: {}, op: 0 }; x.u.zal = z; przeliczZalogi(stan, n); return { ok: true, tekst: `${naz(stan, a.cel)}: ${G.nazwy[z].toLowerCase()}.` }; },
    zalogi(stan, n, a) { const z = Math.floor(+a.z); if (![0, 1, 2].includes(z)) return zle('Wybierz załogę.'); let ile = 0; for (const x of stan.satelity || []) if (x.p === n && x.sila) { x.u = x.u || { pod: null, sur: {}, op: 0 }; x.u.zal = z; ile++; } if (!ile) return zle('Nie masz krajów, które wymagają załogi.'); przeliczZalogi(stan, n); return { ok: true, tekst: `${G.nazwy[z]} we wszystkich podbitych krajach (${ile}).` }; },
    wniosek(stan, n, a, N) { const wp = stan.wp; if (!Z.mocarstwo(stan, n)) return zle('Tylko dla mocarstw.'); if (!wp) return zle('Głosowania jeszcze się nie zaczęły.'); if (stan.runda < L0.od) return zle(`Od tury ${L0.od}.`); if (Z.uchwala(stan, 'limit')) return zle('Limit już obowiązuje.'); if (wp.glos) return zle('Trwa inne głosowanie.'); if (stan.limW > stan.runda) return zle(`Znów za ${tur(stan.limW - stan.runda)}.`); const c = cena(stan, n, L0.wniosek); if (N.skarb < c) return zle(`Za mało pieniędzy (potrzeba ${Z.kasa(c)}).`); N.skarb = zaokr(N.skarb - c); stan.limW = stan.runda + 8; wp.glos = { temat: 'limit', do: stan.runda + Z.ZASADY.wplywy.swiat.glosowanie.czas, g: { [n]: 'za' } }; wpis(stan, `🌐 🗳️ ${N.nazwa} zgłasza światowy limit zbrojeń. Mocarstwa głosują.`, 'wazne', moce(stan)); return { ok: true, tekst: 'Wniosek zgłoszony. Twój głos: za.' }; },
    umowa(stan, n, a) { return W.propozycja(stan, n, a.cel, { typ: 'limitDwoch' }); },
    wypowiedz(stan, n, a) { const u = Z.umowaZbrojen(stan, n, a.cel); if (!u) return zle('Nie ma takiej umowy.'); stan.umZb = stan.umZb.filter(x => x !== u); if (!stan.umZb.length) delete stan.umZb; Z.zmienRelacje(stan, n, a.cel, -12); return { ok: true, tekst: 'Umowa wypowiedziana. Relacje −12.' }; },
    inspekcja(stan, n, a, N) {
      const u = Z.umowaZbrojen(stan, n, a.cel); if (!u) return zle('Nie ma takiej umowy.'); if ((u.insp || {})[n] === stan.runda) return zle('Inspekcja w tej turze już była.'); const c = cena(stan, n, U.inspekcja); if (N.skarb < c) return zle(`Za mało pieniędzy (potrzeba ${Z.kasa(c)}).`); N.skarb = zaokr(N.skarb - c); (u.insp = u.insp || {})[n] = stan.runda;
      const l = Z.ponadUmowe(stan, u, a.cel); if (!l.length || los(stan) >= Z.szansaInspekcji(stan, n, a.cel)) return { ok: true, udana: false, tekst: `Inspektorzy nie znaleźli niczego podejrzanego (${naz(stan, a.cel)}).` };
      stan.umZb = stan.umZb.filter(x => x !== u); if (!stan.umZb.length) delete stan.umZb; Z.zmienRelacje(stan, n, a.cel, -U.kara); for (const x of moce(stan)) if (x !== a.cel && x !== n) Z.zmienRelacje(stan, x, a.cel, -U.opinia); N.casus[a.cel] = stan.runda + 4;
      wpis(stan, `📜 ⚠ Oszustwo: ${naz(stan, a.cel)} łamie umowę o zbrojeniach (${l.map(k => Z.KAT_UMOWY[k].toLowerCase()).join(', ')}). Odkryli to inspektorzy: ${N.nazwa}.`, 'wazne', moce(stan)); return { ok: true, udana: true, tekst: `${naz(stan, a.cel)} oszukuje: ${l.map(k => Z.KAT_UMOWY[k].toLowerCase()).join(', ')}. Umowa zerwana, masz powód do wojny.` };
    },
    // zamiast satelity: pokonany zostaje wolny, płaci i nie może mieć dużej armii
    traktat(stan, n, a, N) {
      const s = a.cel, S = stan.narody[s]; if (!Z.swiezoPokonany(stan, n, s)) return zle('Traktat można narzucić tylko zaraz po wygranej wojnie.'); stan.satelity = stan.satelity.filter(x => !(x.s === s && x.p === n)); if (stan.poZw) stan.poZw = stan.poZw.filter(d => !(d.zw === n && d.prz === s));
      if (Z.mocarstwo(stan, s)) nalozZakaz(stan, s, n); stan.przywileje.push({ od: s, dla: n, do: stan.runda + Z.ZASADY.przywilejTury }); gniew(stan, n, -F.zakaz.ulga); stan.relacje[W.klucz(n, s)] = -20; for (const x of moce(stan)) if (x !== n && x !== s) Z.zmienRelacje(stan, n, x, 3); przeliczZalogi(stan, n); W.synchronizuj(stan, s);
      wpis(stan, `📜 Traktat pokojowy: ${S.nazwa} zostaje wolne, płaci reparacje${Z.mocarstwo(stan, s) ? ` i przez ${tur(F.zakaz.tury)} nie może mieć dużej armii` : ''}. Zwycięzca: ${N.nazwa}.`, 'wazne', [n, s]); return { ok: true, tekst: `${S.nazwa} jest wolne i płaci reparacje. Gniew świata −${F.zakaz.ulga}.` };
    },
    demobilizuj(stan, n, a, N) { const D = F.demobilizacja; if (Z.wrogowie(stan, n).length) return zle('Trwa wojna.'); if (N.demR === stan.runda) return zle('Raz na turę.'); let w = 0; for (const [t, q] of Object.entries(N.sprzet || {})) { const S = Z.SPRZET[t], ile = Math.ceil(q * D.czesc); if (!S || ile < 1) continue; W.dodajSprzet(N, t, -ile); w += ile * S.cena; } const z = Z.zolnierze(N) * D.czesc; W.dodajUlamek(N, 'wojsko', -z / Z.DZIALY.wojsko.jedn.krok); const c = zaokr(w * D.zwrot); N.skarb = zaokr(N.skarb + c); N.demR = stan.runda; return { ok: true, tekst: `Demobilizacja: −${Z.liczba(z, 0)} tys. żołnierzy i 10% sprzętu, +${Z.kasa(c)}.` }; }
  };
  AKCJE.rownowaga = (stan, n, a, N) => (Object.hasOwn(CO, a.co || '') ? CO[a.co](stan, n, a, N) : zle('Nieznane polecenie.'));
  { const uwolnij = AKCJE.uwolnij; if (uwolnij) AKCJE.uwolnij = (stan, n, a, N) => { const sila = Z.wymagaZalogi(stan, n, a.cel), w = uwolnij(stan, n, a, N); if (w.ok && sila) { gniew(stan, n, -O.wyrzuty.uwolnij); przeliczZalogi(stan, n); } return w; }; }

  Z.haki.runda.push(stan => {
    for (const n of moce(stan)) przeliczZalogi(stan, n);
    koalicja(stan); limitRunda(stan);
    if (stan.umZb) { stan.umZb = stan.umZb.filter(u => u.do > stan.runda && !Z.wWojnie(stan, u.a, u.b)); if (!stan.umZb.length) delete stan.umZb; }
    for (const N of Object.values(stan.narody)) if (N.zak && N.zak.do <= stan.runda) { raport(N, '📜 Koniec traktatowego zakazu dużej armii.'); delete N.zak; }
  });

  // ---- Doradca ----
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    const K = stan.obr, g = Z.gniewPodboju(stan, n);
    if (K && K.l === n) dodaj({ id: 'swiat', w: 92, t: K.ult !== undefined ? 'Koalicja zapowiada wojnę. Uwolnij satelitę, zapłać odszkodowanie albo szykuj obronę.' : `Sojusz obronny przeciw tobie: ${K.cz.length} mocarstw.`, okno: 'dowodztwo:rownowaga', wazne: true });
    else if (g >= O.prog * 0.6 && !K) dodaj({ id: 'gniewp', w: 72, t: `Gniew świata: ${Math.round(g)}. Od ${O.prog} mocarstwa sprzymierzą się przeciw tobie.`, okno: 'dowodztwo:rownowaga' });
    if (N.zalB) dodaj({ id: 'zalb', w: 76, t: 'Brakuje wojska na załogi. W podbitych krajach rośnie opór.', okno: 'dowodztwo:rownowaga' });
    if (N.limP) dodaj({ id: 'limp', w: 73, t: 'Armia przekracza światowy limit zbrojeń.', okno: 'dowodztwo:rownowaga' });
  });

  // ---- Komputer ----
  WP.gdyAI.push((AI, A1) => {
    AI.stopZbrojen = (stan, n, wojna) => !wojna && ((!!Z.uchwala(stan, 'limit') && Z.silaWojska(stan, n) > L0.komputer * Z.sredniaSilaMocarstw(stan)) || (!!Z.zakazArmii(stan, n) && Z.silaWojska(stan, n) > F.zakaz.sila * 0.95 * Z.sredniaSilaMocarstw(stan)));
    // ktoś uciekł z siłą wojska: reszta odkłada na wojsko więcej (najwyżej podwójnie), sąsiad agresora jeszcze więcej
    AI.wyscigZbrojen = function (stan, n) {
      const sr = Z.sredniaSilaMocarstw(stan), l = moce(stan), naj = Math.max(...l.filter(x => x !== n).map(x => Z.silaWojska(stan, x)), 0), moja = Z.silaWojska(stan, n), ag = Z.agresorSwiata(stan);
      let m = 1; if (naj > 1.4 * sr) m += Math.min(0.6, 0.4 * (naj / sr - 1.4)); if (moja < 0.7 * sr) m += 0.4; if (ag && ag !== n) m += Z.styk(stan, n, ag) ? 0.5 : 0.2; if (moja > 1.8 * sr) m *= 0.6; return Math.min(2, m);
    };
    const stare = AI.dowodzenie;
    AI.dowodzenie = function (stan, n, N) {
      stare(stan, n, N); if (!Z.mocarstwo(stan, n)) return;
      const wojna = Z.wrogowie(stan, n).length > 0, K = stan.obr;
      // załogi: pełna tam, gdzie rośnie opór
      for (const s of Z.satelityNarodu(stan, n)) if (Z.wymagaZalogi(stan, n, s)) { const op = Z.nakazy(stan, n, s).op, z = Z.zalogaSatelity(stan, n, s), chce = op > 45 ? 2 : op < 20 || wojna ? 1 : z; if (chce !== z) Z.akcja(stan, n, { typ: 'rownowaga', co: 'zaloga', cel: s, z: chce }); }
      if (K && K.l === n && N.skarb > cena(stan, n, O.wyrzuty.koszt) * 1.8 && los(stan) < 0.6) Z.akcja(stan, n, { typ: 'rownowaga', co: 'odszkodowanie' });
      if (K && K.l === n && K.ult !== undefined && los(stan) < 0.4) { const s = Z.satelityNarodu(stan, n).filter(x => Z.wymagaZalogi(stan, n, x)).sort((a, b) => Z.nakazy(stan, n, b).op - Z.nakazy(stan, n, a).op)[0]; if (s) Z.akcja(stan, n, { typ: 'uwolnij', cel: s }); }
      if (Z.ponadLimit(stan, n) && !wojna && N.limP >= L0.laska) Z.akcja(stan, n, { typ: 'rownowaga', co: 'demobilizuj' });
      if (stan.umZb) for (const u of Z.umowyZbrojen(stan, n)) { const x = u.a === n ? u.b : u.a; if (los(stan) < 0.12 && N.skarb > cena(stan, n, U.inspekcja) * 6) Z.akcja(stan, n, { typ: 'rownowaga', co: 'inspekcja', cel: x }); }
      // propozycje: słabszy prosi silnego sąsiada o ograniczenie broni; gdy ktoś ucieka z siłą – wniosek o limit światowy
      if (!wojna && stan.runda > 6 && los(stan) < 0.04) { const moja = Z.silaWojska(stan, n), x = moce(stan).filter(y => y !== n && Z.silaWojska(stan, y) > moja * 1.15 && Z.relacja(stan, n, y) > -40 && !Z.haki.propozycja.limitDwoch.blad(stan, n, y) && !stan.propozycje.some(p => p.od === n && p.do === y)).sort((a, b) => Z.relacja(stan, n, b) - Z.relacja(stan, n, a))[0]; if (x) Z.akcja(stan, n, { typ: 'rownowaga', co: 'umowa', cel: x }); }
      if (stan.runda >= L0.od && stan.wp && !stan.wp.glos && !(stan.limW > stan.runda) && WP.TEMATY.limit.gdy(stan) && Z.silaWojska(stan, n) < Z.sredniaSilaMocarstw(stan) && N.skarb > cena(stan, n, L0.wniosek) * 4 && los(stan) < 0.05) Z.akcja(stan, n, { typ: 'rownowaga', co: 'wniosek' });
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
