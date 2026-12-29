// ============================================================================
//  MOCARSTWA – rywale i wydarzenia: charaktery przywódców, wiadomości, pamięć krzywd (odwieczny wróg), koalicja przeciw liderowi,
//  decyzje z trudnym wyborem, wydarzenia z epoki
//  Okno: js/okno-rywali.js. Objaśnienia: js/opisy.js.
//  Stan: N.os = charakter (tylko komputer), N.wiad = [{ id, od, rodz, t, r, odp }], N.dyl = { id, k (kogo dotyczy) }, N.dylR = tura ostatniej decyzji, N.dylB = [ostatnie decyzje]
//  stan.krz = { 'ofiara>sprawca': punkty }, stan.koal = { l: lider, cz: [członkowie], od, nie: { państwo: do tury } }, stan.ep = { byly: [id], ost: tura }
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { AKCJE, zaokr, ogr, wpis, doplata } = W;
  const F = Z.ZASADY.rywale = {
    // punkty krzywdy (0–100): kto je dostaje, ten pamięta; od „wrog” to odwieczny wróg: relacje najwyżej „sufit”, +„sila” na froncie przeciw niemu
    krzywdy: { wojna: 35, ziemia: 12, ultimatum: 15, uderzenie: 50, satelita: 30, przewrot: 30, koalicja: 8, spadek: 0.6, wrog: 50, max: 100, sufit: -15, sila: 0.04, relacje: 4, zgoda: { koszt: 38, ile: 35, relacje: 12, przerwa: 6, min: -70 } },
    // koalicja: powstaje, gdy ktoś jest „prog” drogi do zwycięstwa; rozpada się poniżej „koniec” albo po „tury” turach
    koalicja: { prog: 0.75, koniec: 0.62, tury: 14, min: 3, max: 8, relacje: 2, relacjeMax: 45, sila: 0.08, lider: 2, przekup: 42, przerwa: 10 },
    wiadomosci: { naTure: 2, przerwa: 5, ile: 14, szansa: 0.35, mila: 3, ostra: -5, poparcie: 0.1 },
    dylematy: { od: 3, co: 4, pamiec: 9 },
    epoka: { co: 6, szansa: 0.5 }
  };
  const czlowiek = N => N.gracz === 'czlowiek', raport = (N, t) => { if (czlowiek(N)) N.raport.push(t); }, naz = (stan, n) => stan.narody[n].nazwa, zle = blad => ({ ok: false, blad });
  const moc = stan => Z.scen(stan).grywalne.filter(n => stan.narody[n] && stan.narody[n].zyje);
  function los(stan) {   // własny ciąg losowań – nie zmienia reszty gry
    let t = (stan.losRy = ((stan.losRy === undefined ? (stan.ziarno || 1) ^ 0x2F6B91C3 : stan.losRy) + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const wez = (stan, l) => l[Math.floor(los(stan) * l.length)];

  // ---- Charaktery przywódców: agresja = mnożnik skłonności do wojny, chec = poprawka do relacji przy propozycjach, uraza = jak długo pamięta krzywdy ----
  Z.OSOBOWOSCI = {
    zdobywca: { nazwa: 'Zdobywca', ikona: '⚔️', opis: 'dużo wydaje na armię, chętnie zaczyna wojny, niechętnie podpisuje pakty', agresja: 1.6, chec: { pakt: -12, sojusz: -4 }, uraza: 1 },
    kupiec: { nazwa: 'Kupiec', ikona: '💰', opis: 'chętnie handluje, stawia placówki i firmy, unika wojen', agresja: 0.5, chec: { umowa: 12, licencja: 15, uklad: 8 }, uraza: 0.8 },
    dyplomata: { nazwa: 'Dyplomata', ikona: '🤝', opis: 'wydaje na wpływy, łatwiej zgadza się na sojusze i pakty', agresja: 0.5, chec: { sojusz: 10, pakt: 15, umowa: 5, bazaSoj: 5 }, uraza: 0.7 },
    strateg: { nazwa: 'Strateg', ikona: '♟️', opis: 'pilnuje równowagi sił, pierwszy wchodzi do koalicji', agresja: 1, chec: { sojusz: 4 }, uraza: 1, koalicja: 0.3 },
    msciwy: { nazwa: 'Pamiętliwy', ikona: '🔥', opis: 'każdą krzywdę pamięta dwa razy mocniej', agresja: 1.05, chec: {}, uraza: 2 },
    samotnik: { nazwa: 'Samotnik', ikona: '🏔️', opis: 'zbroi się i rozwija sam, nie lubi sojuszy ani obcych baz', agresja: 0.8, chec: { sojusz: -20, bazaSoj: -30, pakt: 5 }, uraza: 1, koalicja: -0.3 },
    honorowy: { nazwa: 'Honorowy', ikona: '🛡️', opis: 'ceni pakty i sojusze, szybko wybacza', agresja: 0.85, chec: { pakt: 10, sojusz: 5 }, uraza: 0.6 },
    kaprysny: { nazwa: 'Kapryśny', ikona: '🎲', opis: 'raz łatwo się zgadza, raz odmawia', agresja: 1, chec: {}, uraza: 1.1, kaprys: 16 }
  };
  Z.osobowosc = (stan, n) => Z.OSOBOWOSCI[stan.narody[n].os] || null;
  // charakter widać przy placówce, sojuszu albo świeżym raporcie dyplomatycznym
  Z.znanaOsobowosc = (stan, ja, n) => (Z.osobowosc(stan, n) && (Z.widziWszystko(stan, ja, n) || Z.placowka(stan, ja, n) || Z.raport(stan, ja, n, 'dyplomacja')) ? Z.osobowosc(stan, n) : null);
  // poprawka do relacji, gdy „ja” ocenia propozycję państwa „on”: charakter i dawne krzywdy
  Z.sympatia = function (stan, ja, on, typ) {
    const O = Z.osobowosc(stan, ja); let v = -Z.krzywda(stan, ja, on) / 5;
    if (O) { v += (O.chec || {})[typ] || 0; if (O.kaprys) v += (WP.skrot(stan, ja, 'ka' + Math.floor(stan.runda / 2) + on) / 4294967296 * 2 - 1) * O.kaprys; }
    if (stan.koal && stan.koal.l === on && stan.koal.cz.includes(ja)) v -= 20;
    return Math.round(v);
  };
  Z.chec = (stan, ja, on, typ) => Z.relacja(stan, ja, on) + Z.sympatia(stan, ja, on, typ);

  // ---- Pamięć krzywd -----------------------------------------------------------------------------------------------------------
  const K = F.krzywdy;
  Z.krzywda = (stan, n, x) => (stan.krz && stan.krz[n + '>' + x]) || 0;   // ile n pamięta państwu x
  Z.odwiecznyWrog = (stan, a, b) => !!stan.krz && (Z.krzywda(stan, a, b) >= K.wrog || Z.krzywda(stan, b, a) >= K.wrog);
  function skrzywdz(stan, ofiara, sprawca, v) {
    if (!stan.narody[ofiara] || !stan.narody[sprawca] || !Z.mocarstwo(stan, ofiara) || !Z.mocarstwo(stan, sprawca) || ofiara === sprawca) return;
    const O = Z.osobowosc(stan, ofiara), kl = ofiara + '>' + sprawca, byl = Z.odwiecznyWrog(stan, ofiara, sprawca); stan.krz = stan.krz || {};
    stan.krz[kl] = Math.min(K.max, Math.round(((stan.krz[kl] || 0) + v * (O ? O.uraza : 1)) * 10) / 10);
    if (!byl && Z.odwiecznyWrog(stan, ofiara, sprawca)) wpis(stan, `🔥 Odwieczni wrogowie: ${naz(stan, ofiara)} i ${naz(stan, sprawca)}.`, 'wazne', [ofiara, sprawca]);
  }
  Z.skrzywdz = skrzywdz;
  Z.haki.wojna.push((stan, a, b) => skrzywdz(stan, b, a, K.wojna));
  Z.haki.ziemia.push((stan, t, stary, nowy) => { if (stan.t[t].r !== nowy) skrzywdz(stan, stary, nowy, K.ziemia); });   // odzyskanie własnej ziemi to nie krzywda
  Z.haki.koncesja.push((stan, n, cel) => skrzywdz(stan, cel, n, K.ultimatum));
  Z.haki.uderzenie.push((stan, n, a) => skrzywdz(stan, a.cel, n, K.uderzenie));
  Z.haki.satelita.push((stan, s, pat) => skrzywdz(stan, s, pat, K.satelita));
  Z.haki.przewrot.push((stan, cel, sponsor) => { if (sponsor) skrzywdz(stan, cel, sponsor, K.przewrot); });
  Z.premiaWrogosci = (stan, a, b) => (stan.krz && Z.odwiecznyWrog(stan, a, b) ? K.sila : 0) + (stan.koal && stan.koal.l === b && stan.koal.cz.includes(a) ? F.koalicja.sila : 0);
  // pojednanie: zapłata i wspólne przeprosiny
  Z.kosztZgody = (stan, n) => zaokr(K.zgoda.koszt * doplata(stan.narody[n]));
  W.NAZWY_PROP.zgoda = 'pojednania';
  Z.haki.propozycja.zgoda = {
    blad: (stan, n, cel) => (!Z.krzywda(stan, n, cel) && !Z.krzywda(stan, cel, n) ? 'Nie ma między wami dawnych krzywd.' : Z.wWojnie(stan, n, cel) ? 'Najpierw zawrzyjcie pokój.' : (stan.narody[n].zgo || {})[cel] > stan.runda ? 'Niedawno już próbowaliście się pogodzić.' : stan.narody[n].skarb < Z.kosztZgody(stan, n) ? `Za mało pieniędzy (potrzeba ${Z.kasa(Z.kosztZgody(stan, n))}).` : null),
    przyjmij: (stan, p) => {
      const c = Z.kosztZgody(stan, p.od), A = stan.narody[p.od], B = stan.narody[p.do]; A.skarb = zaokr(A.skarb - c); B.skarb = zaokr(B.skarb + c); A.zgo = Object.assign({}, A.zgo, { [p.do]: stan.runda + K.zgoda.przerwa });
      for (const k of [p.od + '>' + p.do, p.do + '>' + p.od]) if (stan.krz && stan.krz[k]) { stan.krz[k] -= K.zgoda.ile; if (stan.krz[k] <= 0) delete stan.krz[k]; } sprzataj(stan);
      Z.zmienRelacje(stan, p.od, p.do, K.zgoda.relacje); wpis(stan, `🕊️ Pojednanie: ${A.nazwa} i ${B.nazwa}.`, 'dyplomacja', [p.od, p.do]);
    },
    ocen: (stan, p) => (Z.relacja(stan, p.do, p.od) < K.zgoda.min ? { zgoda: false, powod: `za wcześnie, relacje poniżej ${K.zgoda.min}` } : true),
    opis: (stan, p) => `proponuje <b>pojednanie</b>: płaci ${Z.kasa(Z.kosztZgody(stan, p.od))}, a dawne krzywdy maleją`
  };
  AKCJE.zgoda = (stan, n, a) => W.propozycja(stan, n, a.cel, { typ: 'zgoda' });
  const sprzataj = stan => { if (stan.krz && !Object.keys(stan.krz).length) delete stan.krz; };

  // ---- Koalicja przeciw liderowi --------------------------------------------------------------------------------------------------
  const Q = F.koalicja;
  Z.koalicjaLidera = stan => stan.koal || null;
  const zLiderem = (stan, n, l) => Z.wSojuszu(stan, n, l) || (Z.blokMocarstwa && (Z.blokMocarstwa(stan, n) || { moc: [] }).moc.includes(l));
  function koalicjaRunda(stan) {
    const post = n => Z.bliskoWygranej(stan, n) / 100, K1 = stan.koal;
    if (K1) {
      K1.cz = K1.cz.filter(n => stan.narody[n].zyje && !zLiderem(stan, n, K1.l) && !Z.patron(stan, n));
      if (!stan.narody[K1.l].zyje || post(K1.l) < Q.koniec || stan.runda - K1.od >= Q.tury || K1.cz.length < 2) { wpis(stan, `🤝 Koalicja przeciw państwu ${naz(stan, K1.l)} kończy działalność.`, 'dyplomacja', K1.cz.concat(K1.l)); stan.koalPo = stan.runda + 6; delete stan.koal; return; }
      for (let i = 0; i < K1.cz.length; i++) { const a = K1.cz[i]; Z.zmienRelacje(stan, a, K1.l, -Q.lider); for (const b of K1.cz.slice(i + 1)) if (Z.relacja(stan, a, b) < Q.relacjeMax && !Z.wWojnie(stan, a, b)) Z.zmienRelacje(stan, a, b, Q.relacje); }
      for (const n of kandydaci(stan, K1.l)) if (K1.cz.length < Q.max && !K1.cz.includes(n) && !((K1.nie || {})[n] > stan.runda) && !czlowiek(stan.narody[n]) && los(stan) < 0.25) { K1.cz.push(n); wpis(stan, `🤝 ${naz(stan, n)} wchodzi do koalicji przeciw państwu ${naz(stan, K1.l)}.`, 'dyplomacja', [n, K1.l]); }
      return;
    }
    if (stan.runda < 10 || stan.koalPo > stan.runda || stan.koniec) return;
    const l = moc(stan).map(n => ({ n, p: post(n) })).sort((a, b) => b.p - a.p || (a.n < b.n ? -1 : 1))[0]; if (!l || l.p < Q.prog) return;
    const cz = kandydaci(stan, l.n).filter(n => !czlowiek(stan.narody[n]) && WP.skrot(stan, n, 'koa' + l.n) / 4294967296 + ((Z.osobowosc(stan, n) || {}).koalicja || 0) > 0.4).slice(0, Q.max); if (cz.length < Q.min) return;
    stan.koal = { l: l.n, cz, od: stan.runda }; for (const n of cz) skrzywdz(stan, l.n, n, K.koalicja);
    wpis(stan, `🤝 Koalicja przeciw liderowi (${naz(stan, l.n)}): ${cz.map(x => naz(stan, x)).join(', ')}.`, 'wazne', moc(stan)); if (Z.notuj) Z.notuj(stan, `🤝 Koalicja przeciw państwu ${naz(stan, l.n)}`);
  }
  const kandydaci = (stan, l) => moc(stan).filter(n => n !== l && !Z.kupiony(stan, l, n) && !zLiderem(stan, n, l) && !Z.patron(stan, n) && Z.relacja(stan, n, l) < 30).sort((a, b) => Z.relacja(stan, a, l) - Z.relacja(stan, b, l) || (a < b ? -1 : 1));
  Z.kosztPrzekupienia = (stan, n) => zaokr(Q.przekup * doplata(stan.narody[n]));
  AKCJE.koalicja = function (stan, n, a, N) {
    const C = stan.koal; if (!C) return zle('Nie ma teraz żadnej koalicji.'); if (!Z.mocarstwo(stan, n)) return zle('Do koalicji należą tylko mocarstwa.');
    if (a.co === 'dolacz') { if (C.l === n) return zle('Ta koalicja jest przeciw tobie.'); if (C.cz.includes(n)) return zle('Już do niej należysz.'); if (zLiderem(stan, n, C.l)) return zle('Lider jest twoim sojusznikiem.'); if (Z.patron(stan, n)) return zle('Masz patrona.'); if (C.cz.length >= Q.max + 1) return zle('Koalicja nie przyjmuje już nowych państw.'); C.cz.push(n); Z.zmienRelacje(stan, n, C.l, -8); wpis(stan, `🤝 ${N.nazwa} wchodzi do koalicji przeciw państwu ${naz(stan, C.l)}.`, 'dyplomacja', [n, C.l]); return { ok: true, tekst: 'Jesteś w koalicji.' }; }
    if (a.co === 'odejdz') { if (!C.cz.includes(n)) return zle('Nie należysz do koalicji.'); C.cz = C.cz.filter(x => x !== n); C.nie = C.nie || {}; C.nie[n] = stan.runda + Q.przerwa; for (const x of C.cz) Z.zmienRelacje(stan, n, x, -4); return { ok: true, tekst: 'Odchodzisz z koalicji.' }; }
    if (a.co === 'przekup') {
      if (C.l !== n) return zle('Ta koalicja nie jest przeciw tobie.'); if (!C.cz.includes(a.cel)) return zle('To państwo nie należy do koalicji.'); if (N.przk === stan.runda) return zle('Jedno państwo na turę.');
      if (czlowiek(stan.narody[a.cel])) return zle('Tego państwa nie przekupisz.'); const c = Z.kosztPrzekupienia(stan, n); if (N.skarb < c) return zle(`Za mało pieniędzy (potrzeba ${Z.kasa(c)}).`);
      N.skarb = zaokr(N.skarb - c); stan.narody[a.cel].skarb = zaokr(stan.narody[a.cel].skarb + c); N.przk = stan.runda; C.cz = C.cz.filter(x => x !== a.cel); C.nie = C.nie || {}; C.nie[a.cel] = stan.runda + Q.przerwa; Z.zmienRelacje(stan, n, a.cel, 10);
      return { ok: true, tekst: `${naz(stan, a.cel)} odchodzi z koalicji.` };
    }
    return zle('Nieznane polecenie.');
  };

  // ---- Wiadomości od rywali ---------------------------------------------------------------------------------------------------------
  // gdy(stan, x = rywal, h = gracz) → waga (0 = nie pasuje); t = teksty (ton zależy od charakteru, gdy jest „os”)
  const silniejszy = (stan, a, b) => Z.silaWojska(stan, a) / Math.max(0.01, Z.silaWojska(stan, b));
  Z.WIADOMOSCI = {
    powitanie: { ikona: '👋', raz: true, gdy: (s, x, h) => (s.runda <= 4 && Z.styk(s, x, h) ? 3 : 0), t: ['Witamy sąsiada. Liczymy na spokojną współpracę.', 'Nowe rządy, nowy początek. Zobaczymy, jak się ułoży.'], os: { zdobywca: ['Mamy wspólną granicę. Pilnujcie jej dobrze.'], kupiec: ['Witamy sąsiada. Mamy sporo towaru na sprzedaż.'] } },
    grozba: { ikona: '⚠️', gdy: (s, x, h) => (Z.relacja(s, x, h) < -35 && !Z.wWojnie(s, x, h) && Z.styk(s, x, h) && silniejszy(s, x, h) > 1.1 ? 4 : 0), t: ['Nasza cierpliwość się kończy.', 'Radzimy uważać na granicy.'], os: { zdobywca: ['Nasze czołgi stoją kilka godzin drogi od was.'], strateg: ['Liczymy wasze dywizje. Wychodzi nam mało.'] } },
    slabosc: { ikona: '🪖', gdy: (s, x, h) => (Z.relacja(s, x, h) < 10 && Z.styk(s, x, h) && silniejszy(s, x, h) > 2 ? 2 : 0), t: ['Wasze wojsko nie robi na nas wrażenia.', 'Z taką armią lepiej nie szukać kłopotów.'] },
    przyjazn: { ikona: '🌿', gdy: (s, x, h) => (Z.relacja(s, x, h) >= 40 ? 2 : 0), t: ['Cenimy naszą przyjaźń.', 'Dobrze mieć takiego partnera.'], os: { dyplomata: ['Takie relacje to najlepsza polisa dla obu krajów.'], samotnik: ['Rzadko komu ufamy. Wam ufamy.'] } },
    lider: { ikona: '🏁', gdy: (s, x, h) => (Z.bliskoWygranej(s, h) >= 65 && !Z.wSojuszu(s, x, h) ? 5 : 0), t: ['Nie pozwolimy wam wygrać bez walki.', 'Cały świat patrzy na wasze postępy. My też.'], os: { strateg: ['Za duża przewaga jednego państwa szkodzi wszystkim.'] } },
    wojna: { ikona: '⚔️', gdy: (s, x, h) => (Z.wrogowie(s, h).some(w => Z.wSojuszu(s, w, x)) && !Z.wWojnie(s, x, h) ? 5 : 0), t: ['Walczycie z naszym sojusznikiem. Zapamiętamy to.'], os: { honorowy: ['Sojusznika nie zostawiamy samego.'] } },
    wspolny: { ikona: '🎯', gdy: (s, x, h) => (moc(s).some(w => w !== x && w !== h && Z.relacja(s, x, w) < -40 && Z.relacja(s, h, w) < -40) ? 2 : 0), t: ['Mamy wspólnego wroga. Może warto porozmawiać?'], okno: 'dyplomacja' },
    protesty: { ikona: '📢', gdy: (s, x, h) => (s.narody[h].d.stabilnosc <= -2 ? 2 : 0), t: ['Słyszymy o protestach na waszych ulicach.', 'Niespokojny kraj to słaby kraj.'] },
    klimat: { ikona: '🌍', gdy: (s, x, h) => (s.kl && s.kl.por.includes(x) && !s.kl.por.includes(h) && Z.truciciele(s).slice(0, 4).some(q => q.n === h) ? 4 : 0), t: ['Wasze kominy szkodzą całemu światu. Dołączcie do porozumienia.'], okno: 'nauka:klimat' },
    handel: { ikona: '📦', gdy: (s, x, h) => (Z.relacja(s, x, h) >= 10 && Z.wolneUmowy(s, h) > 0 && Z.wolneUmowy(s, x) > 0 && !Z.maUmowe(s, x, h) ? 2 : 0), t: ['Umowa handlowa opłaciłaby się obu stronom.'], os: { kupiec: ['Pieniądze lubią spokój. Podpiszmy umowę handlową.'] }, okno: 'dyplomacja' },
    krzywda: { ikona: '🔥', gdy: (s, x, h) => (Z.krzywda(s, x, h) >= 30 ? 3 : 0), t: ['Nie zapomnieliśmy, co nam zrobiliście.'], os: { msciwy: ['Mamy długą listę krzywd. Jesteście na pierwszym miejscu.'], honorowy: ['Pamiętamy krzywdy, ale umiemy też wybaczać.'] }, okno: 'rywale:rywale' },
    nauka: { ikona: '🔬', gdy: (s, x, h) => { const A = s.narody[x].bad, B = s.narody[h].bad; return A && B && A.zn.length >= B.zn.length + 3 ? 2 : 0; }, t: ['Nasi naukowcy są już dużo dalej niż wasi.'], os: { kupiec: ['Mamy technologie, których wam brakuje. Wszystko ma swoją cenę.'] }, okno: 'nauka:drzewko' },
    atom: { ikona: '☢️', gdy: (s, x, h) => (s.narody[h].glowice > 0 && !s.narody[x].glowice && Z.relacja(s, x, h) < 20 ? 3 : 0), t: ['Wasze głowice nie dają nam spać.', 'Broń jądrowa nie czyni nikogo bezpieczniejszym.'], okno: 'arsenal' },
    sankcje: { ikona: '🚫', gdy: (s, x, h) => (Z.sankcjeOd(s, h).some(q => q.cel === x) ? 5 : 0), t: ['Wasze sankcje niczego nie zmienią.', 'Kto zamyka granice dla handlu, ten sam traci.'], os: { kupiec: ['Zdejmijcie sankcje, a wrócimy do interesów.'] } },
    bogaty: { ikona: '💵', gdy: (s, x, h) => (Z.podatki(s, h).podstawa > Z.podatki(s, x).podstawa * 1.5 ? 1 : 0), t: ['Wasza gospodarka robi wrażenie.', 'Bogactwo to jeszcze nie siła.'], os: { kupiec: ['Bogaty partner to dobry partner. Porozmawiajmy o handlu.'], zdobywca: ['Macie dużo do stracenia.'] } },
    ustroj: { ikona: '🏛️', gdy: (s, x, h) => (s.narody[x].kr && s.narody[h].kr && s.narody[x].kr.u !== s.narody[h].kr.u && Z.relacja(s, x, h) < 25 ? 1 : 0), t: ['Wasz ustrój to droga donikąd.', 'Różnimy się w wielu sprawach, ale rozmawiać trzeba.'] },
    spokoj: { ikona: '📨', gdy: (s, x, h) => (Math.abs(Z.relacja(s, x, h)) < 40 ? 1 : 0), t: ['Z ciekawością patrzymy na wasze plany.', 'Nasi ludzie pytają, co zamierzacie dalej.', 'U nas spokojnie. Mamy nadzieję, że u was też.'], os: { dyplomata: ['Zapraszamy na rozmowy, kiedy tylko zechcecie.'], samotnik: ['Nie wtrącajcie się do nas, a my nie wtrącimy się do was.'], strateg: ['Uważnie liczymy, kto jest silny, a kto tylko udaje.'], kaprysny: ['Dziś mamy dobry dzień. Jutro może być inaczej.'] } },
    wplywy: { ikona: '🌐', gdy: (s, x, h) => { if (!s.wp) return 0; return Z.krajeZWplywem(s, x, 25).some(k => Z.wplyw(s, k, h) >= 25) ? 2 : 0; }, t: ['Trzymajcie się z daleka od naszych sojuszników.', 'Ten region od dawna należy do naszej strefy.'] }
  };
  Z.wiadomosci = (stan, n) => stan.narody[n].wiad || [];
  function wyslij(stan, od, h, rodz) {
    const X = Z.WIADOMOSCI[rodz], os = stan.narody[od].os, l = (X.os && X.os[os] && los(stan) < 0.7 ? X.os[os] : X.t), N = stan.narody[h];
    N.wiad = (N.wiad || []).concat({ id: stan.nastepneId++, od, rodz, t: wez(stan, l), r: stan.runda }).slice(-F.wiadomosci.ile);
    if (N.autoList) AKCJE.wiadomosc(stan, h, { id: N.wiad[N.wiad.length - 1].id, co: 'mila' }, N);   // gracz włączył „zawsze odpowiadaj uprzejmie”
  }
  function noweWiadomosci(stan, h) {
    const N = stan.narody[h], R = F.wiadomosci, mial = N.wiad || []; let ile = 0;
    const l = moc(stan).filter(x => x !== h && !czlowiek(stan.narody[x]) && !mial.some(w => w.od === x && stan.runda - w.r < R.przerwa));
    for (const x of l.sort((a, b) => Math.abs(Z.relacja(stan, b, h)) + (Z.styk(stan, b, h) ? 30 : 0) - Math.abs(Z.relacja(stan, a, h)) - (Z.styk(stan, a, h) ? 30 : 0) || (a < b ? -1 : 1)).slice(0, 10)) {
      if (ile >= R.naTure) break; if (los(stan) >= R.szansa) continue;
      const w = Object.entries(Z.WIADOMOSCI).filter(([k, X]) => !mial.some(m => m.rodz === k && (X.raz ? m.od === x : stan.runda - m.r < 3))).map(([k, X]) => [k, X.gdy(stan, x, h)]).filter(q => q[1] > 0); if (!w.length) continue;
      let y = los(stan) * w.reduce((a, b) => a + b[1], 0), wyb = w[0][0]; for (const [k, v] of w) { y -= v; if (y < 0) { wyb = k; break; } }
      wyslij(stan, x, h, wyb); ile++;
    }
  }
  AKCJE.wiadomosc = function (stan, n, a, N) {
    const w = (N.wiad || []).find(x => x.id === +a.id), R = F.wiadomosci; if (!w) return zle('Nie ma takiej wiadomości.'); if (w.odp) return zle('Odpowiedź już poszła.'); if (!['mila', 'ostra'].includes(a.co)) return zle('Nieznane polecenie.');
    w.odp = a.co; if (stan.narody[w.od].zyje) Z.zmienRelacje(stan, n, w.od, R[a.co]); if (a.co === 'ostra') W.dodajUlamek(N, 'stabilnosc', R.poparcie);
    return { ok: true, tekst: a.co === 'mila' ? `Uprzejma odpowiedź: relacje +${R.mila}.` : `Stanowcza odpowiedź: relacje −${-R.ostra}, poparcie +${Z.liczba(R.poparcie * 5, 1)}%.` };
  };

  // { wl }: na każdą nową wiadomość gra sama odpowiada uprzejmie; włączenie odpowiada też na te, które jeszcze czekają
  AKCJE.autoList = function (stan, n, a, N) {
    if (!a.wl) { delete N.autoList; return { ok: true, tekst: 'Na wiadomości odpowiadasz znowu samodzielnie.' }; }
    N.autoList = 1; const l = (N.wiad || []).filter(w => !w.odp && stan.runda - w.r <= 1); for (const w of l) AKCJE.wiadomosc(stan, n, { id: w.id, co: 'mila' }, N);
    return { ok: true, tekst: `Gra odpowiada uprzejmie na każdą wiadomość: relacje +${F.wiadomosci.mila}.` };
  };

  // ---- Decyzje z trudnym wyborem ------------------------------------------------------------------------------------------------------
  // skutki: kasa (część podatków z jednej tury), pop (kroki poparcia), nauka (kroki naukowców), bad (punkty badań), zol (kroki żołnierzy), dosw, afera, inf (pkt inflacji),
  //         sur { surowiec: ile }, gr { grupa: ile }, rel { sasiedzi / swiat / kto: ile } (kto = państwo, którego dotyczy decyzja), wpl (wpływy w pięciu krajach), krz (krzywda u „kto”)
  Z.DYLEMATY = {
    strajk: { t: 'Górnicy strajkują i żądają podwyżek.', ikona: '⛏️', gdy: (s, n) => Object.keys(s.narody[n].kopalnie).length > 0, o: [['Podwyżki', { kasa: -0.4, gr: { rob: 12 } }], ['Wojsko do kopalń', { gr: { rob: -14, woj: 4 }, pop: -0.4 }], ['Rozmowy bez końca', { sur: { wegiel: -3 }, gr: { rob: -4 } }]] },
    fabryka: { t: 'Wielka fabryka chce stanąć obok parku narodowego.', ikona: '🏭', o: [['Zgoda', { kasa: 0.5, gr: { biz: 10, wie: -8 }, pop: -0.2 }], ['Odmowa', { gr: { biz: -8, wie: 6 }, pop: 0.2 }]] },
    uchodzcy: { t: 'Na granicy czekają tysiące uchodźców.', ikona: '🚶', gdy: (s, n) => s.wojny.length > 0, o: [['Przyjąć', { kasa: -0.3, rel: { swiat: 2 }, pop: -0.3, gr: { biz: 5 } }], ['Przyjąć część', { kasa: -0.15, rel: { swiat: 1 } }], ['Zamknąć granicę', { rel: { swiat: -2 }, gr: { wie: 8 } }]] },
    szpieg: { t: 'Złapano szpiega z obcego państwa.', ikona: '🕵️', kto: true, o: [['Wymiana po cichu', { rel: { kto: 6 }, kasa: 0.15 }], ['Głośny proces', { rel: { kto: -12 }, pop: 0.6 }], ['Odesłać do domu', { rel: { kto: 3 }, pop: -0.2 }]] },
    general: { t: 'Generałowie chcą większych pieniędzy na wojsko.', ikona: '🎖️', o: [['Dać pieniądze', { kasa: -0.4, zol: 0.5, gr: { woj: 12 } }], ['Odmówić', { gr: { woj: -12 }, pop: 0.2 }]] },
    gazeta: { t: 'Gazeta ma dowody na oszustwa ministra.', ikona: '📰', o: [['Dymisja i śledztwo', { pop: 0.4, kasa: -0.1, gr: { biz: -4 } }], ['Wykupić nakład', { kasa: -0.3, pop: 0.1, gr: { rob: -3 } }], ['Zaprzeczyć', { afera: 1, pop: -0.1 }]] },
    zboze: { t: 'Zbiory są rekordowe. Co zrobić z nadwyżką?', ikona: '🌾', o: [['Do magazynów', { sur: { zywnosc: 5 } }], ['Sprzedać za granicę', { kasa: 0.35, gr: { wie: 6 } }], ['Rozdać biednym', { pop: 0.5, gr: { wie: -5 } }]] },
    pozar: { t: 'Pożary lasów zbliżają się do miast.', ikona: '🔥', o: [['Wszystkie siły', { kasa: -0.35, pop: 0.3 }], ['Prosić sąsiadów o pomoc', { rel: { sasiedzi: 3 }, pop: -0.2 }], ['Ewakuacja', { sur: { zywnosc: -3 }, pop: -0.3 }]] },
    naukowiec: { t: 'Słynny naukowiec chce wyjechać za granicę.', ikona: '🔬', o: [['Dać mu laboratorium', { kasa: -0.35, bad: 15 }], ['Zakazać wyjazdu', { nauka: 0.1, pop: -0.3, rel: { swiat: -1 } }], ['Pozwolić', { nauka: -0.2, rel: { swiat: 1 } }]] },
    stadion: { t: 'Kraj może zorganizować wielkie zawody sportowe.', ikona: '🏟️', o: [['Organizujemy', { kasa: -0.6, pop: 0.7, wpl: 1.5 }], ['Rezygnujemy', { kasa: 0.1, pop: -0.2 }]] },
    podatek: { t: 'Najbogatsi wywożą pieniądze za granicę.', ikona: '💼', o: [['Wysokie kary', { kasa: 0.5, gr: { biz: -14, rob: 8 } }], ['Ulga za powrót', { kasa: 0.25, gr: { biz: 8, rob: -6 } }], ['Nic nie robić', { afera: 1 }]] },
    most: { t: 'Zawalił się stary most. Ludzie pytają, kto zawinił.', ikona: '🌉', o: [['Odbudowa od zaraz', { kasa: -0.4, pop: 0.3 }], ['Kara dla urzędników', { pop: 0.1, gr: { rob: 3 } }], ['Winni są poprzednicy', { pop: -0.3 }]] },
    pokazy: { t: 'Sąsiad robi wielkie manewry tuż przy granicy.', ikona: '🪖', kto: 'sasiad', o: [['Własne manewry', { kasa: -0.3, dosw: 4, rel: { kto: -6 }, gr: { woj: 6 } }], ['Telefon do przywódcy', { rel: { kto: 5 }, pop: -0.1 }], ['Udawać, że nic się nie dzieje', { gr: { woj: -5 } }]] },
    pomnik: { t: 'Historycy spierają się o pomnik z trudnych czasów.', ikona: '🗿', kto: 'sasiad', o: [['Zostawić', { pop: 0.3, rel: { kto: -5 } }], ['Przenieść do muzeum', { pop: -0.2, rel: { kto: 6 } }]] },
    epidemia: { t: 'W kilku miastach szerzy się groźna choroba.', ikona: '🦠', o: [['Zamknąć miasta', { kasa: -0.4, pop: -0.1 }], ['Kupić leki', { kasa: -0.55, pop: 0.4 }], ['Czekać', { pop: -0.7 }]] },
    drukarze: { t: 'Bank proponuje dodrukować trochę pieniędzy.', ikona: '🖨️', gdy: (s, n) => !!s.narody[n].go, o: [['Drukować', { kasa: 0.7, inf: 1.2 }], ['Odmówić', { inf: -0.4, gr: { biz: 3 } }]] },
    koncern: { t: 'Wielki koncern oferuje pieniądze za zwolnienie z podatków.', ikona: '🤵', o: [['Zgoda', { kasa: 0.6, afera: 1, gr: { biz: 8, rob: -6 } }], ['Odmowa', { gr: { biz: -5, rob: 5 }, pop: 0.2 }]] },
    dzieci: { t: 'Nauczyciele proszą o pieniądze na szkoły.', ikona: '🏫', o: [['Dać', { kasa: -0.35, nauka: 0.15, gr: { rob: 5 } }], ['Dać połowę', { kasa: -0.18, nauka: 0.05 }], ['Odmówić', { gr: { rob: -6 }, pop: -0.2 }]] },
    ropa: { t: 'Tankowiec rozbił się u wybrzeży.', ikona: '🛢️', gdy: (s, n) => Z.maMorze(s, n), o: [['Sprzątać na własny koszt', { kasa: -0.35, pop: 0.3, rel: { swiat: 1 } }], ['Przejąć ropę', { sur: { ropa: 4 }, pop: -0.3, rel: { sasiedzi: -3 } }]] },
    rolnicy: { t: 'Rolnicy blokują drogi traktorami.', ikona: '🚜', o: [['Dopłaty', { kasa: -0.35, gr: { wie: 14 } }], ['Usunąć blokady', { gr: { wie: -14, biz: 5 }, pop: -0.2 }], ['Cła na obcą żywność', { gr: { wie: 8, biz: -5 }, rel: { sasiedzi: -3 } }]] },
    weterani: { t: 'Weterani proszą o wyższe emerytury.', ikona: '🏅', o: [['Podnieść', { kasa: -0.3, gr: { woj: 10 }, pop: 0.2 }], ['Dać ordery', { gr: { woj: 2 } }], ['Odmówić', { gr: { woj: -8 }, pop: -0.2 }]] },
    wojnaPrasa: { t: 'Rodziny żołnierzy pytają, kiedy skończy się wojna.', ikona: '✉️', gdy: (s, n) => Z.wrogowie(s, n).length > 0, o: [['Urlopy dla żołnierzy', { zol: -0.3, pop: 0.5 }], ['Orędzie do narodu', { pop: 0.2, gr: { woj: 4 } }], ['Cenzura listów', { pop: -0.4, dosw: 3 }]] },
    okret: { t: 'Obcy okręt wpłynął na wasze wody.', ikona: '🚢', kto: true, gdy: (s, n) => Z.maMorze(s, n), o: [['Zatrzymać załogę', { rel: { kto: -14 }, pop: 0.5, kasa: 0.2 }], ['Eskorta do granicy', { rel: { kto: 2 } }], ['Strzały ostrzegawcze', { rel: { kto: -8 }, gr: { woj: 6 } }]] },
    pozyczka: { t: 'Biedny kraj prosi o umorzenie długu.', ikona: '🧾', o: [['Umorzyć', { kasa: -0.3, wpl: 2 }], ['Rozłożyć na raty', { wpl: 0.6 }], ['Żądać całości', { kasa: 0.25, wpl: -1 }]] }
  };
  Z.kwotaDecyzji = (stan, n, v) => zaokr(v * Math.max(6, Z.podatki(stan, n).netto));
  // czytelna lista skutków: [{ t, dobry }]
  Z.opisDecyzji = function (stan, n, e, kto) {
    const w = [], zn = (v, d = 0) => `${v > 0 ? '+' : '−'}${Z.liczba(Math.abs(v), d)}`, d = (t, v) => w.push({ t, dobry: v > 0 });
    if (e.kasa) { const k = Z.kwotaDecyzji(stan, n, e.kasa); d(`${k > 0 ? '+' : '−'}${Z.kasa(Math.abs(k))}`, k); } if (e.pop) d(`poparcie ${zn(e.pop * 5, 1)}%`, e.pop); if (e.nauka) d(`${zn(e.nauka * Z.DZIALY.technologia.jedn.krok, 1)} tys. naukowców`, e.nauka); if (e.bad) d(`${zn(e.bad)} punktów badań`, e.bad);
    if (e.zol) d(`${zn(e.zol * Z.DZIALY.wojsko.jedn.krok)} tys. żołnierzy`, e.zol); if (e.dosw) d(`doświadczenie wojska ${zn(e.dosw)}`, e.dosw); if (e.afera) d('afera korupcyjna', -1); if (e.inf) d(`inflacja ${zn(e.inf, 1)} pkt`, -e.inf);
    for (const [s, q] of Object.entries(e.sur || {})) d(`${Z.SUROWCE[s].nazwa.toLowerCase()} ${q > 0 ? '+' : '−'}${Z.ilosc(s, Math.abs(q))}`, q); if (stan.narody[n].kr) for (const [g, q] of Object.entries(e.gr || {})) d(`${Z.GRUPY[g].nazwa.toLowerCase()} ${zn(q)}`, q);
    const R = e.rel || {}; if (R.kto && kto && stan.narody[kto]) d(`relacje (${naz(stan, kto)}) ${zn(R.kto)}`, R.kto); if (R.sasiedzi) d(`relacje z sąsiadami ${zn(R.sasiedzi)}`, R.sasiedzi); if (R.swiat) d(`relacje ze wszystkimi ${zn(R.swiat)}`, R.swiat); if (e.wpl) d(`wpływy ${zn(e.wpl, 1)}% w pięciu krajach`, e.wpl);
    return w;
  };
  function skutkiDecyzji(stan, n, e, kto) {
    const N = stan.narody[n];
    if (e.kasa) N.skarb = zaokr(N.skarb + Z.kwotaDecyzji(stan, n, e.kasa)); if (e.pop) W.dodajUlamek(N, 'stabilnosc', e.pop); if (e.nauka) W.dodajUlamek(N, 'technologia', e.nauka); if (e.bad && N.bad) N.bad.p = Math.max(0, N.bad.p + e.bad); if (e.zol) W.dodajUlamek(N, 'wojsko', e.zol);
    if (e.dosw && Z.mocarstwo(stan, n)) { const A = N.woj || (N.woj = { wysz: 0, dosw: 0, gen: [] }); A.dosw = ogr(A.dosw + e.dosw, 0, 100); } for (let i = 0; i < (e.afera || 0); i++) W.zasiej(stan, n, 'kor', null); if (e.inf && N.go) N.go.inf = ogr(Math.round((N.go.inf + e.inf) * 100) / 100, 0, Z.ZASADY.finanse.inflacja.max);
    for (const [s, q] of Object.entries(e.sur || {})) if (q > 0) W.dodajSurowiec(stan, n, s, q); else N.sur[s] = Math.max(0, N.sur[s] + q); if (N.kr) for (const [g, q] of Object.entries(e.gr || {})) N.kr.gr[g] = ogr(N.kr.gr[g] + q, 0, 100);
    const R = e.rel || {}; if (R.kto && kto && stan.narody[kto] && stan.narody[kto].zyje) Z.zmienRelacje(stan, n, kto, R.kto); if (R.sasiedzi) for (const x of Z.sasiedniNarody(stan, n)) if (stan.narody[x].zyje) Z.zmienRelacje(stan, n, x, R.sasiedzi); if (R.swiat) for (const x of moc(stan)) if (x !== n) Z.zmienRelacje(stan, n, x, R.swiat);
    if (e.wpl && stan.wp && Z.mocarstwo(stan, n)) for (const k of Z.krajeZWplywem(stan, n).sort((a, b) => Z.wplyw(stan, b, n) - Z.wplyw(stan, a, n) || (a < b ? -1 : 1)).slice(0, 5)) WP.zmien(stan, k, n, e.wpl);
    W.synchronizuj(stan, n);
  }
  Z.dylemat = (stan, n) => { const d = stan.narody[n].dyl; return d && Z.DYLEMATY[d.id] ? Object.assign({ ile: Z.DYLEMATY[d.id].o.length }, d) : null; };
  AKCJE.decyzja = function (stan, n, a, N) {
    const d = N.dyl, i = Math.floor(+a.i); if (!d) return zle('Nie ma teraz decyzji do podjęcia.'); const X = Z.DYLEMATY[d.id], o = X.o[i]; if (!o || String(a.i) !== String(i)) return zle('Nie ma takiego wyboru.');
    if (o[1].kasa < 0 && N.skarb + Z.kwotaDecyzji(stan, n, o[1].kasa) < 0) return zle('Za mało pieniędzy.');
    delete N.dyl; skutkiDecyzji(stan, n, o[1], d.k); return { ok: true, tekst: `${X.ikona} ${o[0]}: ${Z.opisDecyzji(stan, n, o[1], d.k).map(x => x.t).join(', ') || 'bez skutków'}.` };
  };
  function nowyDylemat(stan, n, N) {
    const R = F.dylematy, faza = WP.skrot(stan, n, 'dyl') % R.co; if (stan.runda < R.od || (stan.runda + faza) % R.co || N.dyl) return;
    const byly = N.dylB || [], l = Object.keys(Z.DYLEMATY).filter(id => !byly.includes(id) && (!Z.DYLEMATY[id].gdy || Z.DYLEMATY[id].gdy(stan, n))); if (!l.length) return;
    const id = wez(stan, l), X = Z.DYLEMATY[id]; let k = null;
    if (X.kto) { const c = X.kto === 'sasiad' ? Z.sasiedniNarody(stan, n).filter(x => Z.mocarstwo(stan, x) && !Z.wSojuszu(stan, n, x) && !Z.wWojnie(stan, n, x)) : moc(stan).filter(x => x !== n && !Z.wSojuszu(stan, n, x) && !Z.wWojnie(stan, n, x)); if (!c.length) return; k = wez(stan, c.sort()); }
    N.dyl = { id, k, r: stan.runda }; N.dylB = byly.concat(id).slice(-R.pamiec);
  }
  // gdy gracz nie wybrał, dzieje się ostatni wariant (na początku jego następnej tury)
  function domyslna(stan, n, N) { const X = Z.DYLEMATY[N.dyl.id], o = X.o[X.o.length - 1], k = N.dyl.k; delete N.dyl; skutkiDecyzji(stan, n, o[1], k); raport(N, `⚖️ Bez twojej decyzji: ${o[0].toLowerCase()} (${Z.opisDecyzji(stan, n, o[1], k).map(x => x.t).join(', ')}).`); }

  // ---- Wydarzenia z epoki -----------------------------------------------------------------------------------------------------------------
  // z datą (scenariusze historyczne): { id, rok, kw, t, o, zrob }; losowe (2026): bez daty. Zwykły 1936 jest bez wydarzeń (decyzja użytkownika).
  const wszyscy = (stan, f) => { for (const n of moc(stan)) f(stan.narody[n], n); };
  const strata = (stan, N, n, v) => { N.skarb = zaokr(N.skarb - Math.min(Math.max(0, N.skarb), v * Math.max(0, Z.podatki(stan, n).netto))); };   // nikt nie wpada przez to w długi
  const cena = (stan, s, v, tury = 4) => { stan.wstrz = (stan.wstrz || []).filter(x => x.s !== s).concat({ s, v, do: stan.runda + tury - 1 }); };
  const zPkt = (stan, ile, f) => { const l = moc(stan).slice(), w = []; while (w.length < ile && l.length) w.push(l.splice(Math.floor(los(stan) * l.length), 1)[0]); w.forEach(n => f(stan.narody[n], n)); return w.map(n => naz(stan, n)).join(', '); };
  Z.narzedziaEpoki = { wszyscy, strata, cena, zPkt, skutki: skutkiDecyzji };   // dla js/epoki.js
  Z.WYDARZENIA_EPOKI = {
    2026: [
      { id: 'baterie', ikona: '🔋', t: 'Wyścig o baterie', o: 'metale rzadkie i kobalt drożeją', zrob: s => { cena(s, 'rzadkie', 0.35, 5); cena(s, 'kobalt', 0.3, 5); } },
      { id: 'internet', ikona: '🖥️', t: 'Wielka awaria internetu', o: 'każde mocarstwo traci 15% podatków z jednej tury', zrob: s => wszyscy(s, (N, n) => strata(s, N, n, 0.15)) },
      { id: 'zbiory', ikona: '🌾', t: 'Rekordowe zbiory na świecie', o: 'żywność tanieje', zrob: s => cena(s, 'zywnosc', -0.3) },
      { id: 'susze', ikona: '☀️', t: 'Fala suszy', o: 'plony o połowę mniejsze przez 2 tury', zrob: s => zPkt(s, 5, N => { if (N.go) N.go.susza = s.runda + 1; }) },
      { id: 'szczyt', ikona: '🕊️', t: 'Światowy szczyt pokojowy', o: 'relacje mocarstw, które nie walczą, +4', zrob: s => { const l = moc(s); l.forEach((a, i) => l.slice(i + 1).forEach(b => { if (!Z.wWojnie(s, a, b)) Z.zmienRelacje(s, a, b, 4); })); } },
      { id: 'wyciek', ikona: '📂', t: 'Wyciek tajnych dokumentów', o: 'relacje ze wszystkimi −6', zrob: s => zPkt(s, 1, (N, n) => { for (const x of moc(s)) if (x !== n) Z.zmienRelacje(s, n, x, -6); }) },
      { id: 'ai', ikona: '🤖', t: 'Przełom w sztucznej inteligencji', o: 'każde mocarstwo dostaje 12 punktów badań', zrob: s => wszyscy(s, N => { if (N.bad) N.bad.p += 12; }) },
      { id: 'ropa', ikona: '🛢️', t: 'Umowa państw naftowych', o: 'ropa i paliwo drożeją', zrob: s => { cena(s, 'ropa', 0.3); cena(s, 'paliwo', 0.3); } },
      { id: 'atom', ikona: '⚛️', t: 'Moda na atom', o: 'uran drożeje', zrob: s => cena(s, 'uran', 0.4, 6) },
      { id: 'stal', ikona: '🏗️', t: 'Nadmiar stali na rynku', o: 'stal i ruda żelaza tanieją', zrob: s => { cena(s, 'stal', -0.25); cena(s, 'zelazo', -0.2); } },
      { id: 'haker', ikona: '💻', t: 'Ataki hakerów na banki', o: 'strata 25% podatków z jednej tury', zrob: s => zPkt(s, 4, (N, n) => strata(s, N, n, 0.25)) }
    ]
  };
  Z.wydarzeniaEpoki = stan => Z.WYDARZENIA_EPOKI[stan.scenariusz] || [];
  function epokaRunda(stan) {
    const l = Z.wydarzeniaEpoki(stan); if (!l.length) return;
    const E = stan.ep = stan.ep || { byly: [], ost: 0 };
    const zrob = x => { E.byly.push(x.id); E.ost = stan.runda; const kto = x.zrob ? x.zrob(stan) : null; wpis(stan, `${x.ikona || '📰'} ${x.t}: ${x.o}${typeof kto === 'string' && kto ? ` (${kto})` : ''}.`, 'wazne', moc(stan)); const d = stan.dziennik[stan.dziennik.length - 1]; if (d && d.nr === stan.dziennikNr) d.ep = x.rok ? 2 : 1; if (Z.notuj) Z.notuj(stan, `${x.ikona || '📰'} ${x.t}`); };
    for (const x of l) if (x.rok && !E.byly.includes(x.id) && (stan.rok > x.rok || (stan.rok === x.rok && stan.kwartal >= x.kw))) { if (!x.gdy || x.gdy(stan)) zrob(x); else E.byly.push(x.id); }
    const los1 = l.filter(x => !x.rok && !E.byly.includes(x.id) && (!x.gdy || x.gdy(stan)));
    if (los1.length && stan.runda >= 4 && stan.runda - E.ost >= F.epoka.co && los(stan) < F.epoka.szansa) zrob(wez(stan, los1));
    if (!l.some(x => x.rok) && E.byly.length >= l.length - 3) E.byly = E.byly.slice(-3);   // wydarzenia losowe mogą wrócić po długim czasie
  }

  // ---- Start, stare zapisy, tury -------------------------------------------------------------------------------------------------------------
  function uzupelnij(stan) {
    const kl = Object.keys(Z.OSOBOWOSCI);
    for (const n of moc(stan)) { const N = stan.narody[n]; if (czlowiek(N) || N.os) continue; N.os = kl[WP.skrot(stan, n, 'osob') % kl.length]; N.agresja = Math.round((N.agresja || 0.03) * Z.OSOBOWOSCI[N.os].agresja * 1000) / 1000; }
    return stan;
  }
  { const nowa = Z.nowaGra, dostosuj = Z.dostosujZapis; Z.nowaGra = ust => uzupelnij(nowa(ust)); Z.dostosujZapis = stan => { const s = dostosuj(stan); return s && s.narody && s.relacje ? uzupelnij(s) : s; }; }
  Z.haki.runda.push(stan => {
    if (stan.krz) { for (const k of Object.keys(stan.krz)) { const [a, b] = k.split('>'); if (!stan.narody[a].zyje || !stan.narody[b].zyje) { delete stan.krz[k]; continue; } if (Z.wWojnie(stan, a, b)) continue; stan.krz[k] = Math.round((stan.krz[k] - K.spadek / ((Z.osobowosc(stan, a) || { uraza: 1 }).uraza >= 1.5 ? 2 : 1)) * 10) / 10; if (stan.krz[k] <= 0) { delete stan.krz[k]; continue; } if (stan.krz[k] >= K.wrog && !Z.wSojuszu(stan, a, b) && Z.relacja(stan, a, b) > K.sufit) Z.zmienRelacje(stan, a, b, Math.max(-K.relacje, K.sufit - Z.relacja(stan, a, b))); } sprzataj(stan); }
    koalicjaRunda(stan); epokaRunda(stan);
  });
  Z.haki.tura.push((stan, n, N) => {
    if (!Z.mocarstwo(stan, n)) return;
    if (N.dyl && N.dyl.r < stan.runda) domyslna(stan, n, N);
    nowyDylemat(stan, n, N); if (czlowiek(N)) noweWiadomosci(stan, n);
  });
  Z.haki.upadek.push((stan, n) => { const N = stan.narody[n]; delete N.dyl; delete N.wiad; if (stan.koal) stan.koal.cz = stan.koal.cz.filter(x => x !== n); });
  if (Z.PORADY) Z.PORADY.push((stan, n, N, dodaj) => {
    if (N.dyl) dodaj({ id: 'dyl', w: 92, t: `Decyzja: ${Z.DYLEMATY[N.dyl.id].t}`, okno: 'rywale:decyzje', wazne: true });
    const C = stan.koal; if (C && C.l === n) dodaj({ id: 'koal', w: 78, t: `Koalicja przeciw tobie: ${C.cz.length} państw. Przekup kogoś albo wzmocnij obronę.`, okno: 'rywale:koalicja' }); else if (C && !C.cz.includes(n) && !zLiderem(stan, n, C.l)) dodaj({ id: 'koald', w: 42, t: `Powstała koalicja przeciw państwu ${naz(stan, C.l)}. Możesz dołączyć.`, okno: 'rywale:koalicja' });
  });

  // ---- Komputer ----------------------------------------------------------------------------------------------------------------------------------
  WP.gdyAI.push((AI, A0) => {
    AI.rywale = function (stan, n, N) {
      if (N.dyl) {   // wybiera według nastroju kraju i kasy
        const X = Z.DYLEMATY[N.dyl.id], biedny = N.skarb < 30, slaby = N.d.stabilnosc < 0, l = X.o.map(([, e], i) => ({ i, w: A0.gust(stan, n, 'dy' + N.dyl.id + i) + (e.kasa || 0) * (biedny ? 1.2 : 0.3) + (e.pop || 0) * (slaby ? 1.2 : 0.5) + (e.afera ? -0.4 : 0) + (e.bad ? 0.3 : 0) })).sort((a, b) => b.w - a.w);
        for (const { i } of l) if (Z.akcja(stan, n, { typ: 'decyzja', i }).ok) break;
      }
      const C = stan.koal; if (C && C.l === n && N.skarb > Z.kosztPrzekupienia(stan, n) * 2.5 && los(stan) < 0.3) { const x = C.cz.filter(k => !czlowiek(stan.narody[k])).sort((a, b) => Z.relacja(stan, n, b) - Z.relacja(stan, n, a))[0]; if (x) Z.akcja(stan, n, { typ: 'koalicja', co: 'przekup', cel: x }); }
      if (C && C.cz.includes(n) && Z.relacja(stan, n, C.l) < 0 && los(stan) < 0.06) Z.akcja(stan, n, { typ: 'sankcje', cel: C.l });
      // pojednanie: łagodniejsi przywódcy, gdy mają pieniądze
      if (stan.krz && N.skarb > 100 && (Z.osobowosc(stan, n) || { uraza: 1 }).uraza < 1 && los(stan) < 0.06) { const x = moc(stan).find(k => k !== n && Z.krzywda(stan, k, n) >= 25 && !Z.haki.propozycja.zgoda.blad(stan, n, k)); if (x) Z.akcja(stan, n, { typ: 'zgoda', cel: x }); }
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
