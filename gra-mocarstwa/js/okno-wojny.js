// ============================================================================
//  MOCARSTWA – okno „Dowództwo”: wyszkolenie i ćwiczenia, generałowie, fronty, okupacja, bazy, konferencja pokojowa
//  oraz część okna wojny (kierunki, pogoda, zaopatrzenie). Zasady: js/wojna.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const P = WO.P, { M, UI, GM, okno, temat, esc, kropka, narod, kasa, ikona, tury, surowiec, ilosc, wykonaj } = P, F = M.ZASADY.dowodzenie, json = WO.pom.json;
  const t = d => `${d} ${tury(d)}`, l1 = x => M.liczba(x, 1), zn = (x, d = 0) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${M.liczba(Math.abs(x), d)}`, NAZWA = x => esc(narod(x).nazwa);
  const akcja = (a, tresc, blad, klasa = '') => `<button class="maly ${klasa}" data-wp='${json(a)}' ${blad ? 'disabled' : ''} title="${esc(blad || '')}">${tresc}</button>`;
  const powod = b => (b ? `<small class="wp-powod">${esc(b)}</small>` : ''), kl = v => (v > 0 ? 'zielony' : v < 0 ? 'czerwony' : '');
  const pasek = (v, klasa) => `<span class="kr-slup"><span class="${klasa}" style="width:${Math.max(1, Math.min(100, v))}%"></span></span>`, gwiazdki = p => `<span class="zloty" title="poziom ${p}">${'★'.repeat(p)}<span class="wyciszony">${'☆'.repeat(3 - p)}</span></span>`;
  const premia = g => { const G = M.GENERALOWIE[g.s], v = M.premiaGenerala(g); return G.sztuki ? `+${M.liczba(v, 1)} pkt` : `+${Math.round(G.pkt ? v : v * 100)}%`; };
  const odpowiedz = (typ, cel) => { const s = UI.stan; if (narod(cel).gracz !== 'ai' || !window.MocarstwaAI) return '<span class="wyciszony">odpowie w swojej turze</span>'; const o = window.MocarstwaAI.ocenPropozycje(s, { typ, od: UI.ja, do: cel }); return o === true || (o && o.zgoda) ? '<span class="zielony">zgodzi się</span>' : `<span class="czerwony">odmówi${o && o.powod ? ` – ${esc(o.powod)}` : ''}</span>`; };
  const czeka = (typ, cel) => UI.stan.propozycje.some(p => p.od === UI.ja && p.do === cel && p.typ === typ);
  const zak = WO.zakladkiDowodztwa = [];
  let teraz = 'armia';

  // ---- Panel frontu: kierunki, pogoda, zaopatrzenie, dowódcy (także w oknie wojny) ----
  let kier = {};   // wybrany kierunek uderzeń: wróg → 0–2 (brak = cały front)
  WO.kierunekAtaku = cel => kier[cel];
  WO.frontPanel = function (cel) {
    const s = UI.stan, ja = UI.ja, p = M.kierunkiFrontu(s, ja, cel), nz = M.nazwyKierunkow(s, ja, cel), moje = M.podzialWojsk(s, ja, cel), jego = M.podzialWojsk(s, cel, ja), zna = M.znaSileWojska(s, ja, cel, 3), Po = M.pogoda(s, ja, cel), z = M.zaopatrzenieFrontu(s, ja, cel);
    const K = F.kierunki, gen = M.generalowieNaFroncie(s, ja, cel), kon = (M.armia(s, ja).konw || {})[cel] >= s.runda, kk = M.kosztKonwoju(s, ja), N = narod(ja), brakK = kon ? 'Konwoje już jadą' : N.skarb < kk.pieniadze ? 'Za mało pieniędzy' : N.sur.paliwo < kk.sur.paliwo ? 'Brakuje paliwa' : '';
    if (kier[cel] !== undefined && Math.abs(p[kier[cel]]) >= 100) delete kier[cel];
    const u = moje || [30, 40, 30], zmien = (i, v) => { const n = u.slice(), inne = [0, 1, 2].filter(j => j !== i).sort((a, b) => (v > 0 ? n[b] - n[a] : n[a] - n[b])), j = inne.find(x => (v > 0 ? n[x] > K.min : n[x] < K.max)); if (j === undefined || n[i] + v < K.min || n[i] + v > K.max) return null; n[i] += v; n[j] -= v; return n; };
    const guzik = (i, v) => { const n = zmien(i, v), stoi = Math.abs(p[i]) >= 100; return `<button class="maly" data-wp='${json({ typ: 'kierunki', cel, p: n || u })}' ${n && !stoi ? '' : 'disabled'} aria-label="${v > 0 ? 'więcej' : 'mniej'} wojsk: ${esc(nz[i])}">${v > 0 ? '+' : '−'}</button>`; };
    return `<div class="wo-front">
      <div class="wp-cechy"><span title="Pogoda">${Po.teraz.ikona} ${esc(Po.teraz.nazwa)}${Po.potem ? ` <small class="wyciszony">potem ${Po.potem.ikona} ${esc(Po.potem.nazwa)}</small>` : ''}</span>
        <span>🚚 Zaopatrzenie <b class="${z.v < 70 ? 'czerwony' : z.v < 90 ? 'zloty' : 'zielony'}">${z.v}%</b>${z.sk.length ? ` <small class="wyciszony">${z.sk.map(x => `${esc(x.opis)} ${zn(x.v)}`).join(', ')}</small>` : ''}</span>
        ${gen.map(g => `<span>${GM.znak('generalowie', g.s)} ${esc(M.GENERALOWIE[g.s].nazwa)} <b class="zielony">${premia(g)}</b></span>`).join('')}${M.bazyObok(s, ja, cel).length ? `<span>${GM.znak('baza')} Bazy w pobliżu <b class="zielony">+${Math.round(F.bazy.sila * 100 * Math.min(F.bazy.max, M.bazyObok(s, ja, cel).length))}%</b></span>` : ''}
        ${z.v < 100 ? akcja({ typ: 'konwojFrontu', cel }, `🚚 Konwoje +${F.zaopatrzenie.konwoj}% <small>${kasa(kk.pieniadze)} · paliwo ${ilosc('paliwo', kk.sur.paliwo)}</small>`, brakK) : ''}</div>
      <div class="wo-kierunki">${nz.map((n, i) => `<div class="${Math.abs(p[i]) >= 100 ? 'przelamany' : ''}"><b>${esc(n)}</b><div class="skala-frontu" style="--postep:${Math.max(0, Math.min(100, 50 + p[i] / 2))}%"></div><b class="${kl(p[i])}">${Math.abs(p[i]) >= 100 ? (p[i] > 0 ? 'przełamany' : 'stracony') : zn(Math.round(p[i]))}</b>
        <span class="wo-udzial">${guzik(i, -K.krok)}<span>${moje ? moje[i] : 33}%</span>${guzik(i, K.krok)}</span><small class="wyciszony">wróg ${zna ? `${jego ? jego[i] : 33}%` : '?'}</small></div>`).join('')}</div>
      <div class="rzad" style="margin-top:6px"><small class="wyciszony">Twoje wojska:</small>${akcja({ typ: 'kierunki', cel, p: null }, 'Po równo', moje ? '' : 'Stoją po równo')}<small class="wyciszony">Uderzenia:</small>${['cały front', ...nz].map((n, i) => `<button class="maly ${(kier[cel] === undefined ? 0 : kier[cel] + 1) === i ? 'glowny' : ''}" data-kier="${i}" ${i && Math.abs(p[i - 1]) >= 100 ? 'disabled' : ''} aria-pressed="${(kier[cel] === undefined ? 0 : kier[cel] + 1) === i}">${esc(n)}</button>`).join('')}</div></div>`;
  };
  WO.frontObsluz = function (o, cel, odswiez) {
    o.querySelectorAll('[data-kier]').forEach(b => b.onclick = () => { if (+b.dataset.kier) kier[cel] = +b.dataset.kier - 1; else delete kier[cel]; odswiez(); });
    o.querySelectorAll('[data-dow]').forEach(b => b.onclick = () => WO.dowodztwo(b.dataset.dow));
  };
  // wiersz w traktacie pokojowym
  WO.konferencjaWiersz = function (cel) {
    const s = UI.stan, ja = UI.ja, b = czeka('konf', cel) ? 'Żądanie czeka na odpowiedź.' : M.bladKonferencji(s, ja, cel);
    return `<div>${akcja({ typ: 'konferencja', co: 'zadaj', cel }, '🕊️ Konferencja pokojowa', b, 'glowny')}<span>Wybierasz warunki za punkty wkładu: masz <b>${M.wkladWojenny(s, ja, cel)}</b>. ${b ? esc(b) : `${NAZWA(cel)}: ${odpowiedz('konf', cel)}`}</span></div>`;
  };

  // ---- Armia ----
  let sojusznik = null;
  zak.push({ id: 'armia', nazwa: 'Armia', temat: 'dowodzenie', html: () => {
    const s = UI.stan, ja = UI.ja, A = M.armia(s, ja), zal = M.zaloga(s, ja), soj = M.sojusznicyTraktatowi(s, ja).filter(x => narod(x).zyje); if (!soj.includes(sojusznik)) sojusznik = soj[0] || null;
    const karta = co => { const C = F.cwiczenia[co], k = M.kosztCwiczen(s, ja, co), b = M.bladCwiczen(s, ja, co, sojusznik);
      return `<div class="kr-karta"><b>${{ male: '🎯', duze: '🎖️', wspolne: '🤝' }[co]} ${esc(C.nazwa)}</b><span class="kr-skutki"><span class="dobry">wyszkolenie +${l1(M.zyskCwiczen(s, ja, co))}</span>${C.sasiedzi ? `<span class="zly">nieprzyjaźni sąsiedzi −${C.sasiedzi} relacji</span>` : ''}${C.relacje ? `<span class="dobry">relacje +${C.relacje}</span>` : ''}</span>
        ${co === 'wspolne' && soj.length ? `<select id="wo-soj" aria-label="Sojusznik">${soj.map(x => `<option value="${x}" ${x === sojusznik ? 'selected' : ''}>${NAZWA(x)}</option>`).join('')}</select>` : ''}
        ${akcja({ typ: 'cwiczenia', co, z: co === 'wspolne' ? sojusznik : undefined }, `Zacznij <small>${kasa(k.pieniadze)} · ropa ${ilosc('ropa', k.sur.ropa)}</small>`, b, 'glowny')}${powod(b)}</div>`; };
    const wiersz = (n, v, m, opis) => `<div><span>${n}</span>${pasek(v, 'go-dobry')}<b>${Math.round(v)}</b><small class="zielony">+${l1(m * v)}% siły</small>${opis ? `<small class="wyciszony">${opis}</small>` : ''}</div>`;
    return `<div class="wp-cechy"><span>Siła wojska <b>${M.silaPkt(M.silaWojska(s, ja))} pkt</b></span><span>Żołnierze <b class="zielony">${esc(M.stopienWojska(A.dosw))}</b></span>${zal ? `<span>Załogi na zajętej ziemi <b class="czerwony">−${Math.round(zal * 100)}%</b> siły</span>` : ''}</div>
      <div class="wo-paski">${wiersz('Wyszkolenie', A.wysz, F.wyszkolenie.max, `bez ćwiczeń −${l1(F.wyszkolenie.spadek)} na turę`)}${wiersz('Doświadczenie', A.dosw, F.doswiadczenie.max, 'rośnie w walce')}</div>
      <h3 class="sekcja">Ćwiczenia <small class="wyciszony">raz na turę, w czasie pokoju</small></h3><div class="kr-karty">${['male', 'duze', 'wspolne'].map(karta).join('')}</div>`;
  }, po: o => { const x = o.querySelector('#wo-soj'); if (x) x.onchange = () => { sojusznik = x.value; WO.dowodztwo(); }; } });

  // ---- Generałowie ----
  zak.push({ id: 'generalowie', nazwa: 'Generałowie', temat: 'generalowie', html: () => {
    const s = UI.stan, ja = UI.ja, A = M.armia(s, ja), G = F.generalowie, wr = M.wrogowie(s, ja), N = narod(ja);
    const moi = A.gen.map((g, i) => { const S = M.GENERALOWIE[g.s], ran = g.ran >= s.runda;
      return `<div class="kr-karta ${g.w ? 'dziala' : ''}"><b>${GM.znak('generalowie', g.s, 28)} ${esc(S.nazwa)}</b><span>${gwiazdki(g.p)} <b class="zielony">${premia(g)}</b></span><small class="wyciszony">${esc(S.opis)}</small>${ran ? `<small class="czerwony">Ranny, wraca za ${t(g.ran - s.runda + 1)}</small>` : ''}${g.p < 3 ? `<small class="wyciszony">Awans za ${t(Math.max(1, G.prog[g.p] - g.d))} walki</small>` : ''}
        <span class="rzad">${wr.map(x => akcja({ typ: 'general', co: 'przydziel', i, cel: x }, `Front: ${NAZWA(x)}`, g.w === x ? 'Dowodzi tutaj' : A.gen.filter(y => y.w === x).length >= G.naWojne ? `Najwyżej ${G.naWojne} na froncie` : '', g.w === x ? 'glowny' : '')).join('')}${wr.length ? akcja({ typ: 'general', co: 'przydziel', i }, 'Sztab', g.w ? '' : 'Jest w sztabie', g.w ? '' : 'glowny') : ''}</span>
        ${akcja({ typ: 'general', co: 'zwolnij', i }, 'Zwolnij')}</div>`; });
    for (let i = moi.length; i < G.max; i++) moi.push('<div class="kr-karta pusta">Wolne miejsce</div>');
    const kand = (A.kand || []).map((g, i) => { const S = M.GENERALOWIE[g.s], c = M.kosztGenerala(s, ja, g), b = A.gen.length >= G.max ? `Najwyżej ${G.max} generałów` : N.skarb < c ? 'Za mało pieniędzy' : '';
      return `<div class="kr-karta"><b>${GM.znak('generalowie', g.s, 28)} ${esc(S.nazwa)}</b><span>${gwiazdki(g.p)} <b class="zielony">${premia(g)}</b></span><small class="wyciszony">${esc(S.opis)}</small>${akcja({ typ: 'general', co: 'mianuj', i }, `Mianuj <small>${kasa(c)}</small>`, b, 'glowny')}${powod(b)}</div>`; }).join('');
    return `<h3 class="sekcja">Twoi generałowie</h3><div class="kr-karty">${moi.join('')}</div><h3 class="sekcja">Kandydaci <small class="wyciszony">nowi za ${t(Math.max(1, (A.kandR || s.runda) + G.co - s.runda))}</small></h3><div class="kr-karty">${kand || '<div class="wyciszony">Brak kandydatów.</div>'}</div>`;
  } });

  // ---- Fronty ----
  zak.push({ id: 'fronty', nazwa: 'Fronty', temat: 'kierunki', html: () => {
    const s = UI.stan, ja = UI.ja, wr = M.wrogowie(s, ja);
    return wr.length ? wr.map(x => { const p = M.postep(s, ja, x); return `<h3 class="sekcja">${kropka(narod(x).kolor)}${NAZWA(x)} <b class="${kl(p)}">${zn(Math.round(p))}</b> <button class="maly" data-otworz="wojna:${x}">Działania wojenne</button></h3>${WO.frontPanel(x)}`; }).join('') : '<p class="wyciszony">Nie prowadzisz wojny.</p>';
  }, po: o => WO.frontObsluz(o, null, () => WO.dowodztwo()) });

  // ---- Okupacja ----
  zak.push({ id: 'okupacja', nazwa: 'Okupacja', temat: 'okupacja', html: () => {
    const s = UI.stan, ja = UI.ja, O = F.okupacja, l = M.okupacje(s, ja), zal = M.zaloga(s, ja);
    if (!l.length) return '<p class="wyciszony">Nie masz zajętych ziem, na których trwa opór.</p>';
    return `<div class="wp-cechy"><span>Zajęte ziemie z oporem <b>${l.length}</b></span><span>Załogi wiążą <b class="${zal ? 'czerwony' : ''}">${Math.round(zal * 100)}%</b> siły wojska</span></div><div class="kr-karty wo-ziemie">${l.map(x => { const z = M.zmianaOporu(s, ja, x), R = narod(s.t[x.t].r);
      return `<div class="kr-karta ${x.op >= O.powstanie ? 'slaba' : ''}"><b>${esc(M.nazwaT(s, x.t))}</b><small class="wyciszony">dawniej ${R ? esc(R.nazwa) : '–'}</small><div class="wo-opor"><span>Opór</span>${pasek(x.op, x.op > 50 ? 'go-zly' : 'go-zwykly')}<b>${x.op} <small class="${z > 0 ? 'czerwony' : 'zielony'}">${zn(z)}</small></b></div><small>Budynki pracują z mocą <b>${Math.round((1 - O.praca * x.op / 100) * 100)}%</b></small>
        <span class="rzad">${O.rzady.map((r, i) => akcja({ typ: 'okupacja', t: x.t, rz: i }, `${esc(r.nazwa)} <small>opór ${zn(r.opor)}</small>`, x.rz === i ? 'Wybrane' : '', x.rz === i ? 'glowny' : '')).join('')}</span><span class="rzad">${O.zaloga.map((r, i) => akcja({ typ: 'okupacja', t: x.t, z: i }, `${esc(r.nazwa)} <small>opór ${zn(r.opor)}${r.sila ? `, siła −${Math.round(r.sila * 100)}%` : ''}</small>`, x.z === i ? 'Wybrane' : '', x.z === i ? 'glowny' : '')).join('')}</span></div>`; }).join('')}</div>`;
  } });

  // ---- Bazy ----
  const SKAD = { wplyw: 'dzięki wpływom', sojusz: 'u sojusznika', ultimatum: 'po ultimatum', traktat: 'po konferencji' };
  zak.push({ id: 'bazy', nazwa: 'Bazy', temat: 'bazy', html: () => {
    const s = UI.stan, ja = UI.ja, moje = M.bazyNarodu(s, ja), obce = (s.bazyL || []).filter(b => b.k === ja && narod(b.n).zyje), wr = M.wrogowie(s, ja);
    const soj = M.sojusznicyTraktatowi(s, ja).filter(x => M.mocarstwo(s, x) && !moje.some(b => b.k === x));
    return `<h3 class="sekcja">Twoje bazy</h3>${moje.length ? `<div class="kr-karty">${moje.map(b => { const fr = wr.filter(x => M.bazyObok(s, ja, x).some(q => q.k === b.k)); return `<div class="kr-karta ${fr.length ? 'dziala' : ''}"><b>${GM.znak('baza', undefined, 22)} ${kropka(narod(b.k).kolor)}${NAZWA(b.k)}</b><small class="wyciszony">${SKAD[b.z]}</small>${fr.length ? `<span class="kr-skutki"><span class="dobry">siła +${Math.round(F.bazy.sila * 100)}% przeciw: ${fr.map(NAZWA).join(', ')}</span></span>` : ''}${akcja({ typ: 'baza', co: 'wycofaj', cel: b.k }, 'Zamknij bazę')}</div>`; }).join('')}</div>` : '<p class="wyciszony">Nie masz baz za granicą.</p>'}
      <h3 class="sekcja">Postaw bazę</h3><div class="kr-karty">${soj.map(x => { const b = czeka('bazaSoj', x) ? 'Czekasz na odpowiedź.' : M.haki.propozycja.bazaSoj.blad(s, ja, x); return `<div class="kr-karta"><b>${kropka(narod(x).kolor)}${NAZWA(x)}</b><span>${b ? '' : odpowiedz('bazaSoj', x)}</span>${akcja({ typ: 'baza', co: 'popros', cel: x }, `Poproś o zgodę <small>${kasa(M.kosztBazy(s, ja))}</small>`, b, 'glowny')}${powod(b)}</div>`; }).join('')}
        <div class="kr-karta"><b>Mały kraj</b><span>Od ${M.ZASADY.wplywy && M.ZASADY.wplywy.wojsko && M.ZASADY.wplywy.wojsko.baza && M.ZASADY.wplywy.wojsko.baza.od || 25}% wpływów.</span><button class="maly" data-otworz="wplywy">${ikona('wplywy')} Okno „Wpływy”</button></div>
        <div class="kr-karta"><b>Inne mocarstwo</b><span>Ultimatum: ustępstwa wojskowe.</span><button class="maly" data-otworz="dyplomacja">${ikona('dyplomacja')} Dyplomacja</button></div></div>
      ${obce.length ? `<h3 class="sekcja">Obce bazy u ciebie</h3><div class="kr-karty">${obce.map(b => { const cz = b.z === 'sojusz' ? 0 : Math.max(0, b.od + F.bazy.usun - s.runda); return `<div class="kr-karta"><b>${GM.znak(M.wWojnie(s, ja, b.n) ? 'bazaWroga' : 'bazaInna', undefined, 22)} ${kropka(narod(b.n).kolor)}${NAZWA(b.n)}</b><small class="wyciszony">${SKAD[b.z]}</small>${akcja({ typ: 'baza', co: 'usun', cel: b.n }, `Usuń bazę <small>relacje −${F.bazy.uraz}</small>`, cz ? `Możesz za ${t(cz)}` : '', 'wojna')}${powod(cz ? `Możesz za ${t(cz)}` : '')}</div>`; }).join('')}</div>` : ''}`;
  } });

  // ---- Konferencja ----
  let ziemia = null;
  zak.push({ id: 'konferencja', nazwa: 'Konferencja', temat: 'konferencja', html: () => {
    const s = UI.stan, ja = UI.ja, k = M.konferencjaNarodu(s, ja), wr = M.wrogowie(s, ja);
    if (k) {
      const zi = M.ziemieDoWziecia(s, ja, k.prz); if (!zi.includes(ziemia)) ziemia = zi[0] || null;
      return `<div class="wp-cechy"><span>Pokonany <b>${kropka(narod(k.prz).kolor)}${NAZWA(k.prz)}</b></span><span>Twoje punkty <b class="zloty">${k.ucz[ja]}</b></span>${Object.keys(k.start).filter(x => x !== ja).map(x => `<span>${NAZWA(x)} <b>${k.start[x]}</b></span>`).join('')}<span>Czas: <b>${t(Math.max(1, k.do - s.runda + 1))}</b></span></div>
        <div class="kr-karty">${Object.entries(M.WARUNKI).map(([co, X]) => { const b = M.bladWarunku(s, k, ja, co); return `<div class="kr-karta ${b ? 'slaba' : ''}"><b>${co === 'baza' ? GM.znak('baza') : X.ikona} ${esc(X.nazwa)}</b><span>${esc(M.opisWarunku(X))}</span>${co === 'ziemia' && zi.length > 1 ? `<select id="wo-ziemia" aria-label="Terytorium">${zi.map(x => `<option value="${x}" ${x === ziemia ? 'selected' : ''}>${esc(M.nazwaT(s, x))}</option>`).join('')}</select>` : ''}
          ${akcja({ typ: 'konferencja', co: 'wybierz', w: co, id: k.id, t: co === 'ziemia' ? ziemia : undefined }, `Wybierz <small>${M.cenaWarunku(s, k, ja, co)} pkt</small>`, b, 'glowny')}${powod(b)}</div>`; }).join('')}</div>
        ${k.wzieli.length ? `<h3 class="sekcja">Uzgodnione</h3><div class="kr-skutki">${k.wzieli.map(x => `<span>${NAZWA(x.n)}: ${esc(M.WARUNKI[x.co].nazwa.toLowerCase())}</span>`).join('')}</div>` : ''}
        <div class="rzad" style="margin-top:10px">${akcja({ typ: 'konferencja', co: 'koniec', id: k.id }, 'Zakończ rozmowy')}</div>`;
    }
    return `${wr.length ? `<div class="kr-karty">${wr.map(x => { const b = czeka('konf', x) ? 'Żądanie czeka na odpowiedź.' : M.bladKonferencji(s, ja, x); return `<div class="kr-karta"><b>${kropka(narod(x).kolor)}${NAZWA(x)}</b><span>Twój wkład <b>${M.wkladWojenny(s, ja, x)} pkt</b> · front <b class="${kl(M.postep(s, ja, x))}">${zn(Math.round(M.postep(s, ja, x)))}</b></span>${b ? '' : `<span>${odpowiedz('konf', x)}</span>`}${akcja({ typ: 'konferencja', co: 'zadaj', cel: x }, 'Zażądaj konferencji', b, 'glowny')}${powod(b)}</div>`; }).join('')}</div>` : '<p class="wyciszony">Nie prowadzisz wojny.</p>'}
      <h3 class="sekcja">Warunki do wyboru</h3><table class="tabela"><thead><tr><th>Warunek</th><th>Co daje</th><th>Cena</th></tr></thead><tbody>${Object.entries(M.WARUNKI).map(([co, X]) => `<tr><td>${co === 'baza' ? GM.znak('baza') : X.ikona} <b>${esc(X.nazwa)}</b></td><td>${esc(M.opisWarunku(X))}</td><td>${X.cena} pkt</td></tr>`).join('')}</tbody></table>`;
  }, po: o => { const x = o.querySelector('#wo-ziemia'); if (x) x.onchange = () => { ziemia = x.value; WO.dowodztwo(); }; } });

  WO.dowodztwo = function (z) {
    if (z && zak.some(x => x.id === z)) teraz = z;
    const Zk = zak.find(x => x.id === teraz) || zak[0], s = UI.stan, ja = UI.ja, ile = { fronty: M.wrogowie(s, ja).length, okupacja: M.okupacje(s, ja).length, bazy: M.bazyNarodu(s, ja).length, generalowie: M.armia(s, ja).gen.length, konferencja: M.konferencjaNarodu(s, ja) ? '!' : 0 };
    const o = okno(`<h2>🎖️ Dowództwo ${temat(Zk.temat)}</h2>
      <div class="zakladki wp-zakladki">${zak.map(x => `<button data-dozak="${x.id}" class="${x === Zk ? 'aktywna' : ''}">${x.nazwa}${ile[x.id] ? ` <small>${ile[x.id]}</small>` : ''}</button>`).join('')}</div>
      ${Zk.html()}
      <div class="stopka"><button data-otworz="wojsko">← Wojsko</button></div>`, { klasa: 'szerokie wp-okno kr-okno' });
    WO.obsluz(o, () => WO.dowodztwo());
    o.querySelectorAll('[data-dozak]').forEach(b => b.onclick = () => WO.dowodztwo(b.dataset.dozak));
    o.querySelectorAll('[data-otworz]').forEach(b => b.onclick = () => WO.otworz(b.dataset.otworz));
    if (Zk.po) Zk.po(o);
  };
  // pasek w oknie „Wojsko”
  WO.dowodztwoPasek = function () {
    const s = UI.stan, ja = UI.ja, A = M.armia(s, ja), k = M.konferencjaNarodu(s, ja), op = M.okupacje(s, ja).length;
    return `<div class="wp-cechy"><span>🎯 Wyszkolenie <b>${Math.round(A.wysz)}</b></span><span>🎖️ Doświadczenie <b>${Math.round(A.dosw)}</b> <small class="wyciszony">${esc(M.stopienWojska(A.dosw))}</small></span><span>Generałowie <b>${A.gen.length}</b></span><span>${GM.znak('baza')} Bazy <b>${M.bazyNarodu(s, ja).length}</b></span>${op ? `<span>Okupacja <b>${op}</b></span>` : ''}
      <button class="maly glowny" data-dow="armia">Dowództwo</button><button class="maly" data-dow="generalowie">Generałowie</button><button class="maly" data-dow="bazy">Bazy</button>${op ? '<button class="maly" data-dow="okupacja">Okupacja</button>' : ''}${k ? '<button class="maly glowny" data-dow="konferencja">Konferencja pokojowa</button>' : ''}</div>`;
  };
});
