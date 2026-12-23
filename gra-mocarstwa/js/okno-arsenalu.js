// ============================================================================
//  MOCARSTWA – okno „Arsenał”: broń masowego rażenia, obrona, atak i groźby, co wiadomo o innych
//  Przyciski jak w oknie wpływów: data-wp = gotowa akcja gry (obsługuje je WO.obsluz). Etap 2 dokłada zakładkę (WO.zakladkiArs).
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, GM, okno, temat, esc, kropka, narod, kasa, ikona, renderuj, surowiec, ilosc, tury } = WO.P, R = M.ZASADY.bronie, json = WO.pom.json;
  const pr = x => Math.round(x * 100) + '%', opcje = l => l.map(([w, n]) => `<option value="${esc(w)}">${esc(n)}</option>`).join('');
  const kto = n => `${kropka(narod(n).kolor)}<b class="${n === UI.ja ? 'zloty' : ''}">${esc(narod(n).nazwa)}</b>`;
  const zakladki = WO.zakladkiArs = [];
  let zak = 'bron', cel = null;
  const cena = k => { const N = narod(UI.ja); return `<span class="${N.skarb < k.pieniadze ? 'czerwony' : ''}">${kasa(k.pieniadze)}</span>${Object.entries(k.sur || {}).map(([s, q]) => ` <span class="${N.sur[s] < q ? 'czerwony' : ''}" title="${esc(M.SUROWCE[s].nazwa)}">${surowiec(s)}${ilosc(s, q)}</span>`).join('')} · ${k.tury} ${tury(k.tury)}`; };
  const stac = k => { const N = narod(UI.ja); return N.skarb >= k.pieniadze && Object.entries(k.sur || {}).every(([s, q]) => N.sur[s] >= q); };
  // karta: ikona, nazwa, stan, cena, powód blokady
  WO.kartaArs = function (x) {
    return `<button class="wp-akcja ars-karta" data-wp='${json(x.a)}' ${x.bl || !stac(x.k) ? 'disabled' : ''} ${x.pytaj ? `data-pytaj="${esc(x.pytaj)}"` : ''}><span class="wp-ikona">${x.i}</span><b>${esc(x.n)}${x.stan ? ` <span class="ars-stan">${x.stan}</span>` : ''}</b><small>${x.koniec ? '' : cena(x.k)}</small>${x.opis ? `<small class="wyciszony">${x.opis}</small>` : ''}${x.bl ? `<small class="wp-powod">${esc(x.bl)}</small>` : ''}</button>`;
  };
  const prod = co => { const w = co === 'atom' ? narod(UI.ja).glowiceW || [] : M.arsenal(UI.stan, UI.ja).prod.filter(x => x.co === co).map(x => x.za); return w.length ? ` <span class="wyciszony">+${w.length}</span>` : ''; };
  zakladki.push({ id: 'bron', nazwa: 'Broń', html: () => {
    const s = UI.stan, ja = UI.ja, A = M.arsenal(s, ja), G = M.ZASADY.atom.glowica;
    const karty = ['chem', 'bio'].map(co => WO.kartaArs({ a: { typ: 'bron', co }, i: GM.znak('bronie', co, 26), n: M.BRONIE[co].nazwa, stan: `${A[co]} / ${R[co].max}${prod(co)}`, k: M.kosztBroni(s, ja, co), bl: M.bladBroni(s, ja, co) }));
    karty.push(WO.kartaArs({ a: { typ: 'glowica' }, i: GM.znak('bronie', 'atom', 26), n: 'Głowica jądrowa', stan: `${narod(ja).glowice || 0} / ${G.max}${prod('atom')}`, k: M.kosztGlowicy(s, ja), bl: M.bladGlowicy(s, ja) }));
    karty.push(WO.kartaArs({ a: { typ: 'bron', co: 'rakiety' }, i: GM.znak('bronie', 'rakiety', 26), n: A.rak < 3 ? M.nazwaRakiet(s, A.rak + 1) : M.nazwaRakiet(s, 3), stan: `${A.rak} / 3${prod('rakiety')}`, koniec: A.rak >= 3, k: M.kosztBroni(s, ja, 'rakiety'), bl: M.bladBroni(s, ja, 'rakiety'), opis: `zasięg teraz: ${esc(M.nazwaRakiet(s, A.rak))}` }));
    return `<div class="wp-akcje">${karty.join('')}</div>`;
  } });
  zakladki.push({ id: 'obrona', nazwa: 'Obrona', html: () => {
    const s = UI.stan, ja = UI.ja;
    return `<div class="wp-akcje">${Object.entries(M.OBRONA).map(([co, X]) => { const p = M.obrona(s, ja, co); return WO.kartaArs({ a: { typ: 'bron', co }, i: GM.znak('obrona', co, 26), n: X.nazwa, stan: `${p} / ${R.obrona.max}${prod(co)}`, koniec: p >= R.obrona.max, k: M.kosztBroni(s, ja, co), bl: M.bladBroni(s, ja, co), opis: `na poziom: ${esc(X.opis)}` }); }).join('')}</div>`;
  } });
  zakladki.push({ id: 'atak', nazwa: 'Atak', html: () => {
    const s = UI.stan, ja = UI.ja, wr = M.wrogowie(s, ja), mam = Object.keys(M.BRONIE).filter(co => M.ileBroni(s, ja, co) > 0);
    const wrog = x => {
      const po = Math.round(M.postep(s, ja, x)), mia = M.miasta(s, x).sort((a, b) => b.lud - a.lud), odw = M.maOdwet(s, ja, x), p = M.potrzebneRakiety(s, ja, x), t = M.szansaTarczy(s, x);
      return `<div class="wp-zdarzenie wp-form ars-atak"><span class="wp-ikona">⚔</span><span><b>${esc(narod(x).nazwa)}</b><small>front ${po > 0 ? '+' : ''}${po}${odw ? ' · <span class="zielony">prawo do odwetu</span>' : ''}${M.znanyArsenal(s, ja, x) ? ` · tarcza ${pr(t)}` : ''}</small></span>
        <label class="wp-pole">Cel <select data-pole="miejsce"><option value="front">Front</option>${opcje(mia.map(m => [m.id, `${m.n} (${M.liczba(Math.round(M.ludnoscDla(s, ja, m)))} tys.)`]))}</select></label>
        ${M.arsenal(s, ja).rak < p ? `<span class="czerwony">Za daleko – potrzebne ${esc(M.nazwaRakiet(s, p))}</span>` : Object.keys(M.BRONIE).map(co => { const S = R.skutki[co], q = odw ? R.odwet.razy : 1, bl = M.bladUderzenia(s, ja, { co, cel: x, gdzie: 'front' });
          return `<button class="maly wojna" data-wp='${json({ typ: 'uderzenie', co, cel: x })}' ${bl ? 'disabled' : ''} title="${esc(bl || '')}" data-tak="Uderz" data-pytaj="${esc(`${M.BRONIE[co].nazwa}: ${narod(x).nazwa}.\nRelacje ze wszystkimi −${Math.round(S.relacje * q)}, poparcie −${M.liczba(S.poparcie * q * 5, 1)}%, napięcie +${Math.round(S.napiecie * q)}.`)}">${GM.znak('bronie', co, 16)} ${M.ileBroni(s, ja, co)}</button>`; }).join('')}</div>`;
    };
    const cele = WO.P.zywi(ja).filter(x => !M.wSojuszu(s, ja, x) && (M.mocarstwo(s, x) || M.wWojnie(s, ja, x))).sort((a, b) => M.relacja(s, ja, a) - M.relacja(s, ja, b));
    if (!cel || !cele.includes(cel)) cel = cele[0] || null;
    const wojna = cel && M.wWojnie(s, ja, cel), kraje = cel ? M.krajeZWplywem(s, cel, 5).sort((a, b) => M.wplyw(s, b, cel) - M.wplyw(s, a, cel)) : [];
    return `<h3 class="sekcja">Uderzenie <small class="wyciszony">${R.uderzenia - M.uderzeniaTeraz(s, ja)} / ${R.uderzenia} w tej turze</small></h3>
      ${wr.map(wrog).join('') || '<div class="wyciszony">Nie prowadzisz wojny.</div>'}
      <table class="tabela ars-tabela"><thead><tr><th></th><th>Front</th><th>Miasto</th></tr></thead><tbody>${Object.entries(M.BRONIE).map(([co, X]) => { const S = R.skutki[co]; return `<tr><td>${GM.znak('bronie', co, 20)} ${X.nazwa}</td><td>front +${S.front}, żołnierze −${pr(S.wojsko)}${S.sprzet ? `, sprzęt −${pr(S.sprzet)}` : ''}</td><td>ludność −${pr(S.miasto)}${S.budynki ? `, budynki −${pr(S.budynki)}` : ''}${co === 'bio' ? ', epidemia' : ', skażenie'}</td></tr>`; }).join('')}</tbody></table>
      <h3 class="sekcja">Groźba</h3>
      ${!mam.length ? '<div class="wyciszony">Nie masz broni.</div>' : cel ? `<div class="wp-zdarzenie wp-form"><label class="wp-pole">Komu <select data-ars-cel data-pole="cel">${cele.map(x => `<option value="${x}" ${x === cel ? 'selected' : ''}>${esc(narod(x).nazwa)} (relacje ${M.relacja(s, ja, x)})</option>`).join('')}</select></label>
        <label class="wp-pole">Broń <select data-pole="co">${opcje(mam.slice().reverse().map(co => [co, `${M.BRONIE[co].nazwa} (szansa ${pr(M.strach(s, ja, cel, co))})`]))}</select></label>
        <label class="wp-pole">Żądanie <select data-pole="zada">${opcje(wojna ? [['pokoj', 'pokój']] : [['kasa', `${pr(R.szantaz.kasa)} skarbca`]].concat(kraje.length ? [['kraj', 'wpływy w kraju']] : []))}</select></label>
        ${!wojna && kraje.length ? `<label class="wp-pole">Kraj <select data-pole="k">${opcje(kraje.map(k => [k, `${narod(k).nazwa} (${Math.round(M.wplyw(s, k, cel))}%)`]))}</select></label>` : ''}
        <button class="maly wojna" data-wp='${json({ typ: 'szantaz' })}' data-pytaj="${esc(`Zagrozić: ${narod(cel).nazwa}? Relacje −${R.szantaz.relacje}, napięcie +${R.szantaz.napiecie}.`)}">Zagroź</button></div>` : '<div class="wyciszony">Brak celów.</div>'}`;
  }, obsluga: o => { const x = o.querySelector('[data-ars-cel]'); if (x) x.onchange = () => { cel = x.value; WO.arsenal(); }; } });
  zakladki.push({ id: 'swiat', nazwa: 'Świat', html: () => {
    const s = UI.stan, ja = UI.ja, mam = A => A.chem || A.bio || A.atom || A.rak, l = WO.P.zywi(ja).filter(n => M.mocarstwo(s, n)).map(n => ({ n, A: M.znanyArsenal(s, ja, n) })), zn = l.filter(x => x.A), uch = ['bron', 'inspekcje'].map(t => M.uchwala(s, t)).filter(Boolean);
    return `${uch.length ? `<div class="wp-cechy">${uch.map(u => `<span>📜 ${M.WPLYWY.TEMATY[u.temat].nazwa}, ${u.do - s.runda} ${tury(u.do - s.runda)}</span>`).join('')}</div>` : ''}
      ${M.epidemie(s).map(e => `<div class="wp-zdarzenie"><span class="wp-ikona">${GM.znak('bronie', 'bio', 22)}</span><span><b>Epidemia</b><small>${Object.keys(e.k).map(n => esc(narod(n).nazwa)).join(', ')}</small></span></div>`).join('')}
      <h3 class="sekcja">Arsenały mocarstw</h3><div class="wp-lista">${zn.filter(x => mam(x.A)).map(({ n, A }) => `<div class="wp-region"><span>${kto(n)}</span><span>${['chem', 'bio', 'atom'].map(co => `<span title="${esc(M.BRONIE[co].nazwa)}">${GM.znak('bronie', co, 16)}${A[co]}</span>`).join(' · ')} · <span title="Rakiety">${GM.znak('bronie', 'rakiety', 16)}${A.rak}</span></span><span class="wyciszony">${A.r === s.runda ? 'teraz' : 'tura ' + A.r}</span></div>`).join('')}</div>
      <div class="wyciszony">Bez broni: ${zn.filter(x => !mam(x.A)).length} · nieznane: ${l.length - zn.length} z ${l.length} (zwiad: wojsko)</div>`;
  } });
  // ---- Zagłada: własny projekt i cudze wykryte projekty ----
  const AP = M.ZASADY.apokalipsa, STOPNIE = ['', 'wykryty', 'sankcje', 'koalicja', 'odliczanie'], t = d => { const x = Math.max(0, d); return `${x} ${tury(x)}`; };
  WO.zegarPasek = (z, odl) => `<div class="wp-nap"><span class="wp-pasek duzy"><span style="width:${z}%;background:${z >= 75 ? '#c5463a' : z >= 50 ? '#d9743f' : z >= 25 ? '#d9a441' : '#5fae7d'}"></span>${[25, 50, 75].map(p => `<i style="left:${p}%"></i>`).join('')}</span><b>${odl != null ? `⏳ ${t(odl)}` : `${Math.round(z)} / 100`}</b></div>`;
  const karta = (co, i, n, stan, opis) => { const bl = M.bladApokalipsy(UI.stan, UI.ja, co), c = M.cenaApokalipsy(UI.stan, UI.ja, co); return `<button class="wp-akcja ars-karta" data-wp='${json({ typ: 'apokalipsa', co })}' ${bl ? 'disabled' : ''}><span class="wp-ikona">${i}</span><b>${n}${stan ? ` <span class="ars-stan">${stan}</span>` : ''}</b><small>${kasa(c)}</small><small class="wyciszony">${opis}</small>${bl ? `<small class="wp-powod">${esc(bl)}</small>` : ''}</button>`; };
  zakladki.push({ id: 'zaglada', nazwa: 'Zagłada', ukryta: () => !M.drogaWlaczona(UI.stan, 'apokalipsa'), licznik: () => M.znaneApokalipsy(UI.stan, UI.ja).filter(n => M.stopienApokalipsy(UI.stan, n) >= 2).length, html: () => {
    const s = UI.stan, ja = UI.ja, N = narod(ja), a = N.apo, st = M.stopienApokalipsy(s, ja), obce = M.znaneApokalipsy(s, ja), moc = WO.P.zywi(ja).filter(n => M.mocarstwo(s, n) && !obce.includes(n)).sort((x, y) => M.relacja(s, ja, x) - M.relacja(s, ja, y));
    const roz = (n, jak, i, nazwa) => { const bl = M.bladRozbrojenia(s, ja, n, jak); return `<button class="maly ${jak === 'nalot' ? 'wojna' : ''}" data-wp='${json({ typ: 'rozbroj', cel: n, jak })}' ${bl ? 'disabled' : ''} title="${esc(bl || '')}">${i} ${nazwa} <small>${kasa(M.cenaRozbrojenia(s, ja, jak))} · ${pr(M.szansaRozbrojenia(s, ja, n, jak))}</small></button>`; };
    const moj = !a ? `<div class="wp-akcje">${karta('start', '☢️', 'Projekt zagłady', '', 'zegar do 100, potem 5 tur')}</div>` : `${WO.zegarPasek(a.z, a.odl)}
      <div class="wp-cechy"><span class="${a.wyk ? 'czerwony' : 'zielony'}">${a.wyk ? 'wykryty: ' + STOPNIE[st] : `tajny, wykrycie ${pr(M.szansaWykrycia(s, ja))} na turę`}</span>${st >= 2 ? `<span class="czerwony">podatki −${pr(AP.swiat.podatki)}</span><span class="czerwony">handel zerwany</span>` : ''}${M.koalicja(s, ja).length ? `<span class="czerwony">wrogie mocarstwa: ${M.koalicja(s, ja).length}</span>` : ''}<span>poparcie −${M.liczba(AP.kraj.poparcie[[50, 75].filter(p => a.z >= p).length] * 5, 1)}% na turę</span></div>
      <div class="ars-czesci">${M.czesciZegara(s, ja).map(x => `<div><span>${x.nazwa}</span><span class="poziom zad"><span style="width:${Math.min(100, 100 * x.jest / x.ile)}%"></span></span><b>${x.jest} / ${x.ile}</b><small class="${x.daje >= x.waga ? 'zielony' : 'wyciszony'}">+${Math.round(x.daje)} z ${x.waga}</small></div>`).join('')}</div>
      <div class="wp-akcje">${karta('schron', '🏰', 'Schron rządu', a.sch ? 'gotowy' : a.schZa ? t(a.schZa) : '', `+${AP.wagi.schron[1]} do zegara`)}${karta('zaklady', '🕳️', 'Tajne zakłady', `${a.ukr} / ${AP.ukrycie.zaklady.max}`, 'trudniej wykryć i sabotować')}${karta('dane', '📄', 'Fałszywe dane', a.dane > s.runda ? t(a.dane - s.runda) : '', 'wykrycie o połowę rzadsze')}${karta('inspektorzy', '🤐', 'Przekupieni inspektorzy', a.insp > s.runda ? t(a.insp - s.runda) : '', 'inspekcje cię omijają')}</div>
      <button class="maly" data-wp='${json({ typ: 'apokalipsa', co: 'porzuc' })}' data-tak="Porzuć" data-pytaj="${a.wyk && a.naj >= AP.progi.sankcje ? `Porzucić projekt? Tracisz arsenał i ${pr(AP.kleska.skarb)} skarbca, podatki −${pr(AP.kleska.podatki)} przez ${AP.kleska.tury} tur.` : 'Porzucić projekt? Broń zostaje.'}">Porzuć projekt</button>`;
    return `<h3 class="sekcja">Twój projekt ${temat('apokalipsa')}</h3>${moj}
      ${obce.map(n => { const o = narod(n).apo, zas = Object.entries(o.zasl).sort((x, y) => y[1] - x[1]).slice(0, 4); return `<h3 class="sekcja">${esc(narod(n).nazwa)}: ${STOPNIE[M.stopienApokalipsy(s, n)]}</h3>${WO.zegarPasek(o.z, o.odl)}
        <div class="wp-cechy"><span>${['atom', 'bio', 'chem'].map(co => GM.znak('bronie', co, 16) + M.ileBroni(s, n, co)).join(' · ')} · ${GM.znak('bronie', 'rakiety', 16)}${M.arsenal(s, n).rak}</span>${zas.length ? `<span>zasługi: ${zas.map(([x, q]) => `${kto(x)} ${M.liczba(q, 1)}`).join(', ')}</span>` : ''}</div>
        <div class="rzad">${roz(n, 'sabotaz', '🕵️', 'Sabotaż')}${roz(n, 'nalot', '✈️', 'Nalot')}<button class="maly" data-ars-wojna="${n}">⚔ Wojna i dyplomacja</button></div>`; }).join('')}
      <h3 class="sekcja">Szukaj projektu</h3><div class="wp-zdarzenie wp-form"><label class="wp-pole">Mocarstwo <select data-pole="cel">${opcje(moc.map(n => [n, `${narod(n).nazwa} (${pr(M.szansaRozbrojenia(s, ja, n, 'szukaj'))})`]))}</select></label><button class="maly glowny" data-wp='${json({ typ: 'rozbroj', jak: 'szukaj' })}' ${N.apoR === s.runda ? 'disabled' : ''}>🔍 Szukaj <small>${kasa(M.cenaRozbrojenia(s, ja, 'szukaj'))}</small></button></div>`;
  }, obsluga: o => o.querySelectorAll('[data-ars-wojna]').forEach(b => b.onclick = () => (M.wWojnie(UI.stan, UI.ja, b.dataset.arsWojna) ? WO.P.wojna(b.dataset.arsWojna) : WO.P.dyplomacja(b.dataset.arsWojna))) });
  // pasek u góry: najwyższy znany zegar (od progu sankcji) – także własny
  WO.pasekZegara = function () {
    const s = UI.stan, l = M.znaneApokalipsy(s, UI.ja).concat(narod(UI.ja).apo ? UI.ja : []).filter(n => M.zegar(s, n) >= 50 || narod(n).apo.odl != null).sort((a, b) => M.zegar(s, b) - M.zegar(s, a)), n = l[0];
    return n ? `<button class="kryzys zegar" data-zegar>☢️ Zegar zagłady: ${esc(narod(n).nazwa)} ${narod(n).apo.odl != null ? `⏳ ${t(narod(n).apo.odl)}` : `${Math.round(M.zegar(s, n))} / 100`}</button>` : '';
  };
  WO.arsenal = function (z) {
    if (z) zak = z;
    const s = UI.stan, ja = UI.ja, Zk = zakladki.find(x => x.id === zak && !(x.ukryta && x.ukryta())) || zakladki[0], N = narod(ja);
    const o = okno(`<h2>${ikona('arsenal')} Arsenał ${temat('bronie')}</h2>
      <div class="wp-stan">${Object.entries(M.BRONIE).map(([co, X]) => `<span title="${esc(X.nazwa)}">${GM.znak('bronie', co)} <b>${M.ileBroni(s, ja, co)}</b></span>`).join('')}<span title="Rakiety">${GM.znak('bronie', 'rakiety')} <b>${M.arsenal(s, ja).rak}</b></span><span>Laboratorium <b>${M.poziomLaboratorium(s, ja) || '–'}</b></span><span>Technologia wojska <b>${M.fmtTw(M.techWojska(N))}</b></span><span>Skarbiec <b>${kasa(N.skarb)}</b></span></div>
      <div class="zakladki wp-zakladki">${zakladki.filter(x => !(x.ukryta && x.ukryta())).map(x => { const l = x.licznik ? x.licznik() : 0; return `<button data-azak="${x.id}" class="${x === Zk ? 'aktywna' : ''}">${x.nazwa}${l ? ` <b class="wp-ile">${l}</b>` : ''}</button>`; }).join('')}</div>
      ${Zk.html()}`, { klasa: 'szerokie wp-okno' });
    WO.obsluz(o, () => WO.arsenal());
    o.querySelectorAll('[data-azak]').forEach(b => b.onclick = () => WO.arsenal(b.dataset.azak));
    if (Zk.obsluga) Zk.obsluga(o);
  };
  WO.licznikArs = () => zakladki.reduce((a, x) => a + (x.licznik ? x.licznik() : 0), 0);
});
