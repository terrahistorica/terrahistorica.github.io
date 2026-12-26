// ============================================================================
//  MOCARSTWA – okno „Nauka”: drzewko technologii, licencje, zwiad z orbity (nasłuch w 1936), klimat
//  Zasady: js/nauka.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const P = WO.P, { M, UI, GM, okno, temat, esc, kropka, narod, kasa, ikona, tury, wykonaj } = P, F = M.ZASADY.badania, KL = M.ZASADY.klimat, json = WO.pom.json;
  const t = d => `${d} ${tury(d)}`, l1 = x => M.liczba(x, 1), NAZWA = x => esc(narod(x).nazwa);
  const akcja = (a, tresc, blad, klasa = '') => `<button class="maly ${klasa}" data-wp='${json(a)}' ${blad ? 'disabled' : ''} title="${esc(blad || '')}">${tresc}</button>`;
  const powod = b => (b ? `<small class="wp-powod">${esc(b)}</small>` : ''), pasek = (v, kl) => `<span class="kr-slup"><span class="${kl}" style="width:${Math.max(1, Math.min(100, v))}%"></span></span>`;
  const skutki = T => `<span class="kr-skutki">${M.opisSkutkow(T.mod).map(x => `<span class="${x.dobry ? 'dobry' : 'zly'}">${esc(x.t)}</span>`).join('')}${T.oczy ? `<span class="dobry">${esc(M.oczyTyp(UI.stan).nazwa.toLowerCase())}</span>` : ''}${T.zaklocanie ? '<span class="dobry">niszczenie obcego zwiadu</span>' : ''}${T.oczyMax ? '<span class="dobry">+1 zwiad naraz</span>' : ''}</span>`;
  const odpowiedz = (cel, id) => { if (narod(cel).gracz !== 'ai' || !window.MocarstwaAI) return '<span class="wyciszony">odpowie w swojej turze</span>'; const o = window.MocarstwaAI.ocenPropozycje(UI.stan, { typ: 'licencja', od: UI.ja, do: cel, tech: id }); return o === true || (o && o.zgoda) ? '<span class="zielony">zgodzi się</span>' : `<span class="czerwony">odmówi${o && o.powod ? ` – ${esc(o.powod)}` : ''}</span>`; };
  const zak = [];
  let teraz = 'drzewko', wybrana = null;

  // przycisk startu badania: zwykły albo z zamiennikiem
  const start = id => {
    const s = UI.stan, ja = UI.ja, N = narod(ja), B = M.badania(s, ja), k = M.kosztBadania(s, ja, id), brak = Object.keys(k.brak).length, mj = M.miejscaBadan(s, ja), c = M.wew.zaokr(k.pieniadze + k.zamiennik);
    const pelne = B.w.length >= mj ? (B.w.length >= F.miejsc ? `Najwyżej ${F.miejsc} badania naraz` : 'Wszystkie miejsca zajęte. Następne daje laboratorium.') : '';
    const wiersz = Object.entries(k.sur).map(([x, q]) => `<span class="${k.brak[x] ? 'czerwony' : ''}">${P.surowiec(x)} ${esc(M.SUROWCE[x].nazwa.toLowerCase())} ${M.ilosc(x, q)}</span>`).join(' · ');
    const skad = Object.keys(k.brak).map(x => `<button class="maly" data-otworz="${M.SUROWCE[x].spec ? 'gospodarka:specjalne' : 'karty:' + x}">Zdobądź: ${esc(M.SUROWCE[x].nazwa.toLowerCase())}</button>`).join('');
    return `<span>Start: <b>${kasa(k.pieniadze)}</b> · ${wiersz}</span><span class="rzad">${akcja({ typ: 'badania', co: 'wybierz', id }, `Badaj <small>${kasa(k.pieniadze)} · ${t(M.turyBadan(s, ja, id))}</small>`, pelne || (brak ? 'Brakuje surowców' : N.skarb < k.pieniadze ? 'Za mało pieniędzy' : ''), 'glowny')}${brak ? akcja({ typ: 'badania', co: 'wybierz', id, zamiennik: true }, `Użyj zamiennika <small>${kasa(c)} · ${t(M.turyBadan(s, ja, id, true))}</small>`, pelne || (N.skarb < c ? 'Za mało pieniędzy' : '')) + skad : ''}</span>${powod(pelne)}`;
  };
  zak.push({ id: 'drzewko', nazwa: 'Drzewko', temat: 'technologie', html: () => {
    const s = UI.stan, ja = UI.ja, B = M.badania(s, ja), D = M.drzewko(s), pkt = M.punktyNauki(s, ja), mj = M.miejscaBadan(s, ja), ile = Object.values(D).reduce((a, X) => a + X.l.length, 0);
    const w = wybrana && M.technologia(s, wybrana);
    const szczegoly = () => {
      if (!w) return '';
      const id = w.T.id, b = M.bladTech(s, ja, id), zna = M.znaTech(s, ja, id), trwa = M.trwaBadanie(s, ja, id), kto = M.ktoZna(s, id).filter(x => x !== ja), c = M.cenaLicencji(s, ja, id), P1 = M.patentAktywny(s, id);
      const kup = !b && !trwa && kto.length ? kto.slice().sort((x, y) => M.relacja(s, ja, y) - M.relacja(s, ja, x)).slice(0, 4) : [];
      return `<div class="kr-karta na-szczegoly"><b>${esc(w.T.nazwa)}</b>${skutki(w.T)}<span>${zna ? '<b class="zielony">Znasz ją</b>' : `Praca naukowców <b>${M.kosztTech(s, ja, id)} pkt</b>`}${kto.length ? ` · znają ją: ${kto.slice(0, 6).map(NAZWA).join(', ')}${kto.length > 6 ? ` i ${kto.length - 6} innych` : ''}` : ''}</span>
        ${P1 ? `<small>📜 Patent: ${P1.n === ja ? 'twój' : NAZWA(P1.n)}, jeszcze ${t(P1.do - s.runda + 1)}${P1.n === ja ? '' : ` · opłata ${kasa(M.oplataPatentu(s, id))} na turę`}</small>` : !zna && !(s.pat || {})[id] && !kto.length ? '<small class="zielony">📜 Pierwszy na świecie dostanie patent.</small>' : ''}
        ${zna ? '' : trwa ? '<b class="zloty">W trakcie badań</b>' : b ? powod(b) : start(id)}
        ${kup.length ? `<small class="wyciszony">Licencja za ${kasa(c)}:</small>${kup.map(x => { const bl = s.propozycje.some(p => p.od === ja && p.do === x && p.typ === 'licencja') ? 'Czekasz na odpowiedź.' : M.haki.propozycja.licencja.blad(s, ja, x, { tech: id }); return `<span class="rzad">${akcja({ typ: 'badania', co: 'licencja', cel: x, id }, `Kup: ${kropka(narod(x).kolor)}${NAZWA(x)}`, bl)} ${bl ? powod(bl) : `<small>${odpowiedz(x, id)}</small>`}</span>`; }).join('')}` : ''}</div>`; };
    const badanie = q => { const x = M.technologia(s, q.id), k = M.kosztPunktow(s, ja, q); return `<div class="na-badanie"><span><b>${esc(x.T.nazwa)}</b>${q.z ? ' <small class="wyciszony">zamiennik</small>' : ''}</span>${pasek(q.p / k * 100, 'go-dobry')}<b>${l1(Math.min(q.p, k))} / ${k}</b><small class="wyciszony">${t(M.turyBadan(s, ja, q.id))}</small>${akcja({ typ: 'badania', co: 'przerwij', id: q.id }, 'Przerwij')}</div>`; };
    return `<div class="wp-cechy"><span>🔬 Punkty na turę <b class="zielony">+${l1(pkt * F.razem[Math.max(1, Math.min(F.miejsc, B.w.length))])}</b></span><span>Badania <b>${B.w.length} z ${mj}</b></span><span>Doświadczenie <b>${Math.round(M.doswiadczenieNauki(narod(ja)))}</b></span>${B.p >= 1 ? `<span>Zapas punktów <b>${l1(B.p)}</b></span>` : ''}<span>Znasz <b>${B.zn.length}</b> z ${ile}</span></div>
      ${B.w.map(badanie).join('') || '<div class="na-badanie"><b class="zloty">Naukowcy czekają na zadanie. Wybierz technologię.</b></div>'}
      ${szczegoly()}
      <div class="na-drzewko">${Object.values(D).map(X => `<div class="na-galaz"><h3>${X.ikona} ${esc(X.nazwa)}</h3>${X.l.map(T => { const zna = M.znaTech(s, ja, T.id), b = M.bladTech(s, ja, T.id), trwa = M.trwaBadanie(s, ja, T.id), stan = zna ? 'znana' : trwa ? 'badana' : b ? 'dalej' : 'mozna';
        return `<button class="na-tech ${stan} ${wybrana === T.id ? 'wybrany' : ''}" data-tech="${T.id}" aria-pressed="${wybrana === T.id}" title="${esc(M.opisTech(T))}"><b>${zna ? '✓ ' : trwa ? '🔬 ' : ''}${esc(T.nazwa)}</b><small>${zna ? '' : `${P.kasa(M.kosztBadania(s, ja, T.id).pieniadze)} ${Object.keys(M.receptaTech(s, T.id)).map(x => P.surowiec(x)).join('')} · `}${M.opisSkutkow(T.mod).map(x => esc(x.t)).join(', ')}${T.oczy ? `, ${esc(M.oczyTyp(s).nazwa.toLowerCase())}` : ''}</small></button>`; }).join('')}</div>`).join('')}</div>`;
  }, po: o => o.querySelectorAll('[data-tech]').forEach(b => b.onclick = () => { wybrana = wybrana === b.dataset.tech ? null : b.dataset.tech; WO.nauka(); }) });

  // ---- Naukowcy: przydział, doświadczenie, wybitni uczeni, patenty ----
  let plan = null;
  zak.push({ id: 'ludzie', nazwa: 'Naukowcy', temat: 'naukowcy', html: () => {
    const s = UI.stan, ja = UI.ja, N = narod(ja), K = N.nk, Q = M.ZASADY.badacze, war = M.warunkiNauki(s, ja), p = plan || K.plan || K.p, suma = Object.values(p).reduce((a, b) => a + b, 0), pat = M.patenty(s, ja), moi = M.uczeniPanstwa(s, ja);
    const sk = M.skutkiNaukowcow(s, ja, p), opis = z => (z === 'bad' ? [{ t: `tempo badań ×${M.liczba(p.bad / Q.przydzial.bad, 2)}`, dobry: p.bad >= Q.przydzial.bad }] : M.opisSkutkow(Object.fromEntries(Object.keys(Q.skutki[z]).map(k => [k, sk[k]]))));
    const uczony = (id, klasa, dol) => { const U = M.uczony(s, id), D = M.drzewko(s)[U.gal]; return `<div class="kr-karta ${klasa}"><b>${D.ikona} ${esc(U.nazwa)}</b><span class="kr-skutki">${M.opisSkutkow(M.DZIEDZINY[U.gal]).map(x => `<span class="dobry">${esc(x.t)}</span>`).join('')}<span class="dobry">badania „${esc(D.nazwa)}” +${Math.round(Q.uczeni.tempo * 100)}%</span></span>${dol}</div>`; };
    const cudzy = Object.keys(s.ucz.w).filter(id => s.ucz.w[id][0] !== ja).sort((a, b) => M.szansaPodkupienia(s, ja, b) - M.szansaPodkupienia(s, ja, a)).slice(0, 8);
    return `<div class="wp-cechy"><span>🧑‍🔬 Naukowcy <b>${l1(M.ileNaukowcow(N))} tys.</b></span><span>🎓 Doświadczenie <b>${Math.round(K.d)} / 100</b> <small class="zielony">+${M.liczba(M.przyrostDoswiadczenia(s, ja), 1)}</small></span><span>Tempo badań <b>×${M.liczba(1 + K.d / 100, 2)}</b></span><span title="${esc(war.l.map(([n, v]) => `${n} ${v >= 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))}`).join(', '))}">🧳 Warunki pracy <b class="${war.v < Q.wyjazdy.prog ? 'czerwony' : war.v >= Q.wyjazdy.dobre ? 'zielony' : ''}">${war.v < Q.wyjazdy.prog ? 'złe, ludzie wyjeżdżają' : war.v >= Q.wyjazdy.dobre ? 'dobre, przyjeżdżają z zagranicy' : 'zwykłe'}</b>${K.mig ? ` <small>${K.mig > 0 ? '+' : '−'}${l1(Math.abs(K.mig))} tys.</small>` : ''}</span></div>
      <h3 class="sekcja">Przydział</h3><div class="na-przydzial">${Object.entries(M.ZADANIA_NAUKI).map(([z, [n, i]]) => `<label><span>${i} ${n}</span><input type="range" min="0" max="100" step="5" value="${p[z]}" data-przydzial="${z}" aria-label="${n}"><b>${p[z]}%</b><span class="kr-skutki">${opis(z).map(x => `<span class="${x.dobry ? 'dobry' : 'zly'}">${esc(x.t)}</span>`).join('')}</span></label>`).join('')}
        <div class="rzad"><b class="${suma === 100 ? '' : 'czerwony'}">Razem ${suma}%</b><button class="maly glowny" data-przydzial-ok ${plan && suma === 100 ? '' : 'disabled'}>Zatwierdź</button>${plan ? '<button class="maly" data-przydzial-nie>Cofnij</button>' : K.plan ? '<small class="zloty">Rusza od następnej tury</small>' : ''}</div></div>
      <h3 class="sekcja">Twoi wybitni uczeni <small class="wyciszony">${moi.length} z ${Q.uczeni.max}</small></h3><div class="kr-karty">${moi.map(id => uczony(id, 'dziala', akcja({ typ: 'uczony', co: 'zwolnij', id }, 'Zakończ współpracę'))).join('') || '<p class="wyciszony">Nikt jeszcze dla ciebie nie pracuje.</p>'}</div>
      <h3 class="sekcja">Szukają pracy</h3><div class="kr-karty">${M.wolniUczeni(s).map(id => { const b = M.bladUczonego(s, ja, id); return uczony(id, '', akcja({ typ: 'uczony', co: 'zatrudnij', id }, `Zatrudnij <small>${kasa(M.cenaUczonego(s, ja))}</small>`, b, 'glowny') + powod(b)); }).join('')}</div>
      ${cudzy.length ? `<h3 class="sekcja">Pracują dla innych</h3><div class="kr-karty">${cudzy.map(id => { const b = M.bladUczonego(s, ja, id), kto = s.ucz.w[id][0]; return uczony(id, '', `<small>${kropka(narod(kto).kolor)}${NAZWA(kto)}</small>${akcja({ typ: 'uczony', co: 'zatrudnij', id }, `Podkup <small>${kasa(M.cenaUczonego(s, ja, true))} · szansa ${Math.round(M.szansaPodkupienia(s, ja, id) * 100)}% · relacje −${Q.uczeni.podkup.relacje}</small>`, b, 'wojna')}${powod(b)}`); }).join('')}</div>` : ''}
      <h3 class="sekcja">Patenty <small class="wyciszony">${pat.dostaje ? `dostajesz ${kasa(pat.dostaje)} na turę` : ''}${pat.dostaje && pat.placi ? ', ' : ''}${pat.placi ? `płacisz ${kasa(pat.placi)} na turę` : ''}</small></h3>
      ${pat.moje.length ? `<table class="tabela"><thead><tr><th>Twój patent</th><th>Płacą</th><th>Na turę</th><th>Jeszcze</th></tr></thead><tbody>${pat.moje.map(x => `<tr><td>${esc(M.technologia(s, x.id).T.nazwa)}</td><td>${x.kto.length ? x.kto.map(NAZWA).join(', ') : '–'}</td><td>${x.ile ? kasa(x.ile) : '–'}</td><td>${t(x.do - s.runda + 1)}</td></tr>`).join('')}</tbody></table>` : '<p class="wyciszony">Nie masz teraz patentów.</p>'}
      ${pat.cudze.length ? `<p>Płacisz za: ${pat.cudze.map(x => `${esc(M.technologia(s, x.id).T.nazwa)} (${NAZWA(x.n)}, ${kasa(x.ile)})`).join(', ')}.</p>` : ''}`;
  }, po: o => {
    const K = narod(UI.ja).nk;
    // przesunięcie jednego suwaka zabiera albo oddaje resztę pozostałym, żeby razem było 100%
    o.querySelectorAll('[data-przydzial]').forEach(q => q.onchange = () => {
      const z = q.dataset.przydzial, p = Object.assign({}, plan || K.plan || K.p); let r = 100 - (+q.value) - Object.keys(p).filter(k => k !== z).reduce((a, k) => a + p[k], 0); p[z] = +q.value;
      for (const k of Object.keys(p).filter(k => k !== z).sort((a, b) => (r > 0 ? p[a] - p[b] : p[b] - p[a]))) { const d = Math.max(-p[k], Math.min(100 - p[k], r)); p[k] += d; r -= d; if (!r) break; }
      plan = p; WO.nauka();
    });
    const ok = o.querySelector('[data-przydzial-ok]'), nie = o.querySelector('[data-przydzial-nie]');
    if (ok) ok.onclick = () => { const p = plan; plan = null; wykonaj({ typ: 'naukowcyPlan', p }); WO.nauka(); }; if (nie) nie.onclick = () => { plan = null; WO.nauka(); };
  } });

  // ---- Zwiad: satelity szpiegowskie albo stacje nasłuchu ----
  let cel = null;
  zak.push({ id: 'zwiad', nazwa: () => (M.epoka(UI.stan) === '2026' ? 'Satelity' : 'Nasłuch'), temat: 'oczy', html: () => {
    const s = UI.stan, ja = UI.ja, T = M.oczyTyp(s), l = M.oczy(s, ja), mx = M.oczyMax(s, ja), inne = M.scen(s).grywalne.filter(x => x !== ja && narod(x).zyje && !l.some(o => o.cel === x)), k = M.kosztOczu(s, ja);
    if (!inne.includes(cel)) cel = M.wrogowie(s, ja).find(x => inne.includes(x)) || M.sasiedniNarody(s, ja).find(x => inne.includes(x)) || inne[0] || null;
    const b = M.bladOczu(s, ja, cel), obce = M.obceOczy(s, ja), widac = M.mozeZaklocac(s, ja), O = M.ZASADY.oczy, lista = wyb => inne.slice().sort((x, y) => narod(x).nazwa.localeCompare(narod(y).nazwa, 'pl')).map(x => `<option value="${x}" ${x === wyb ? 'selected' : ''}>${NAZWA(x)}</option>`).join('');
    return `<h3 class="sekcja">${GM.znak('oczy', M.epoka(s), 20)} Twój zwiad <small class="wyciszony">${l.length} z ${mx}</small></h3><div class="kr-karty wo-ziemie">${l.map(o => `<div class="kr-karta dziala"><b>${GM.znak('oczy', M.epoka(s), 24)} ${kropka(narod(o.cel).kolor)}${NAZWA(o.cel)}</b><small class="wyciszony">jeszcze ${t(o.do - s.runda + 1)}</small><span>Widzisz pełne dane${M.wWojnie(s, ja, o.cel) ? `, siła na froncie <b class="zielony">+${Math.round(O.sila * 100)}%</b>` : ''}</span>
        <span class="rzad"><button class="maly" data-kraj-oczu="${o.cel}">Pokaż państwo</button><select data-nowy-cel="${o.id}" ${o.zm === s.runda ? 'disabled' : ''} aria-label="Zmień cel"><option value="">Zmień cel…</option>${lista()}</select></span></div>`).join('')}
        <div class="kr-karta"><b>${esc(T.nazwa)}</b><span>Pełne dane o jednym państwie przez ${t(T.tury)}</span><select id="na-cel" aria-label="Państwo">${lista(cel)}</select>${akcja({ typ: 'oczy', co: 'wyslij', cel }, `Zacznij <small>${kasa(k.pieniadze)}${Object.entries(k.sur).map(([x, q]) => ` · ${M.SUROWCE[x].nazwa.toLowerCase()} ${M.ilosc(x, q)}`).join('')}</small>`, b, 'glowny')}${powod(b)}</div></div>
      <h3 class="sekcja">Obcy zwiad nad tobą</h3>${!widac ? `<p class="wyciszony">Zobaczysz go dzięki technologii „${esc(Object.values(M.drzewko(s)).flatMap(x => x.l).find(x => x.zaklocanie).nazwa)}”.</p>` : obce.length ? `<div class="kr-karty">${obce.map(x => `<div class="kr-karta"><b>${kropka(narod(x).kolor)}${NAZWA(x)}</b>${akcja({ typ: 'oczy', co: 'zakloc', cel: x }, `Zniszcz <small>${kasa(M.wew.zaokr(O.zaklocKoszt * M.wew.doplata(narod(ja))))} · relacje −${O.zaklocRelacje}</small>`, '', 'wojna')}</div>`).join('')}</div>` : '<p class="wyciszony">Nikt cię teraz nie obserwuje.</p>'}`;
  }, po: o => {
    const x = o.querySelector('#na-cel'); if (x) x.onchange = () => { cel = x.value; WO.nauka(); };
    o.querySelectorAll('[data-nowy-cel]').forEach(q => q.onchange = () => { if (q.value) { wykonaj({ typ: 'oczy', co: 'cel', id: +q.dataset.nowyCel, cel: q.value }); WO.nauka(); } });
    o.querySelectorAll('[data-kraj-oczu]').forEach(q => q.onclick = () => { P.zamknijOkno(); UI.wybrane = narod(q.dataset.krajOczu).stolica; P.renderuj(); });
  } });

  // ---- Klimat ----
  zak.push({ id: 'klimat', nazwa: 'Klimat', temat: 'klimat', jest: () => M.klimatDziala(UI.stan), html: () => {
    const s = UI.stan, ja = UI.ja, K = s.kl, W1 = M.wplywKlimatu(s), l = M.truciciele(s), razem = M.emisjaSwiata(s), moja = l.find(x => x.n === ja), nr = l.indexOf(moja) + 1, w = K.por.includes(ja), cz = M.czekaFundusz(s, ja), c = M.kosztFunduszu(s, ja), wroc = (K.wyj || {})[ja] > s.runda ? `Możesz wrócić za ${t(K.wyj[ja] - s.runda)}` : '', mx = l[0] ? l[0].e : 1;
    const N = narod(ja), brakF = cz ? `Następna wpłata za ${t(cz)}` : !M.krajeZWplywem(s, ja).length ? 'Nie masz wpływów w żadnym kraju' : N.skarb < c ? 'Za mało pieniędzy' : '';
    return `<div class="wp-cechy"><span>🌡️ Świat cieplejszy o <b class="${K.t > 2 ? 'czerwony' : 'zloty'}">${M.liczba(K.t, 2)} °C</b></span><span>Emisja świata <b>${Math.round(razem / (K.e0 || razem) * 100)}%</b> <small class="wyciszony">początkowej</small></span><span>Plony <b class="${W1.plony < 1 ? 'czerwony' : ''}">${W1.plony < 1 ? `−${Math.round((1 - W1.plony) * 100)}%` : 'bez zmian'}</b></span><span>Katastrofy <b class="${W1.katastrofy > 1 ? 'czerwony' : ''}">${W1.katastrofy > 1 ? `+${Math.round((W1.katastrofy - 1) * 100)}%` : 'bez zmian'}</b></span></div>
      <h3 class="sekcja">Emisja państw <small class="wyciszony">twoje miejsce: ${nr}</small></h3><div class="kr-sondaz">${l.slice(0, 6).concat(nr > 6 ? [moja] : []).map(x => `<div><span>${kropka(narod(x.n).kolor)}${NAZWA(x.n)}${K.por.includes(x.n) ? ' 🌍' : ''}</span>${pasek(x.e / mx * 100, x.n === ja ? 'go-zwykly' : 'go-zly')}<b>${l1(x.e)}</b></div>`).join('')}</div>
      <h3 class="sekcja">Co możesz zrobić</h3><div class="kr-karty"><div class="kr-karta ${w ? 'dziala' : ''}"><b>🌍 Porozumienie klimatyczne</b><span class="kr-skutki">${M.opisSkutkow(KL.czlonek).map(x => `<span class="${x.dobry ? 'dobry' : 'zly'}">${esc(x.t)}</span>`).join('')}</span><small class="wyciszony">Należy: ${K.por.length}${K.por.length ? ` (${K.por.slice(0, 5).map(NAZWA).join(', ')}${K.por.length > 5 ? '…' : ''})` : ''}</small>${w ? akcja({ typ: 'klimat', co: 'wyjdz' }, `Wyjdź <small>relacje z członkami −${KL.wyjscie}</small>`) : akcja({ typ: 'klimat', co: 'wejdz' }, `Dołącz <small>relacje z członkami +${KL.relacje}</small>`, wroc, 'glowny')}${powod(w ? '' : wroc)}</div>
        <div class="kr-karta"><b>💧 Fundusz klimatyczny</b><span class="kr-skutki"><span class="dobry">+${l1(KL.fundusz.wplywy)}% wpływów w ${KL.fundusz.kraje} krajach</span></span>${akcja({ typ: 'klimat', co: 'fundusz' }, `Wpłać <small>${kasa(c)}</small>`, brakF, 'glowny')}${powod(brakF)}</div>
        <div class="kr-karta"><b>🌬️ Czysty prąd</b><span>Każda elektrownia: emisja +${KL.emisja.elektrownia}. Wiatraki, panele i atom: 0.</span><button class="maly" data-otworz="gospodarka:prad">Prąd</button></div></div>`;
  } });

  WO.nauka = function (z) {
    const s = UI.stan, ja = UI.ja, l = zak.filter(x => !x.jest || x.jest()); if (!M.badania(s, ja)) return;
    if (z && l.some(x => x.id === z)) teraz = z;
    const Zk = l.find(x => x.id === teraz) || l[0], naz = x => (typeof x.nazwa === 'function' ? x.nazwa() : x.nazwa);
    const o = okno(`<h2>${ikona('nauka')} Nauka ${temat(Zk.temat)}</h2>
      <div class="zakladki wp-zakladki">${l.map(x => `<button data-nazak="${x.id}" class="${x === Zk ? 'aktywna' : ''}">${naz(x)}</button>`).join('')}</div>
      ${Zk.html()}`, { klasa: 'szerokie wp-okno kr-okno' });
    WO.obsluz(o, () => WO.nauka());
    o.querySelectorAll('[data-nazak]').forEach(b => b.onclick = () => WO.nauka(b.dataset.nazak));
    o.querySelectorAll('[data-otworz]').forEach(b => b.onclick = () => WO.otworz(b.dataset.otworz));
    if (Zk.po) Zk.po(o);
  };
  WO.licznikNauki = () => { const B = M.badania(UI.stan, UI.ja); return B && !B.w.length && M.dostepneTech(UI.stan, UI.ja).length ? '!' : 0; };
  WO.naukaPanel = kto => { const B = M.badania(UI.stan, kto); if (!B || kto !== UI.ja) return ''; return `<span>Badania</span><span>${B.w.length ? B.w.map(q => `${esc(M.technologia(UI.stan, q.id).T.nazwa)} <small class="wyciszony">${t(M.turyBadan(UI.stan, kto, q.id))}</small>`).join('<br>') : '<span class="czerwony">brak zadania</span>'}</span>`; };
});
