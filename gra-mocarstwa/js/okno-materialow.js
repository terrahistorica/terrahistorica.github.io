// ============================================================================
//  MOCARSTWA – okno „Gospodarka”: zakładki „Materiały” i „Surowce specjalne” (źródła, handel, zastosowania)
//  Zasady: js/materialy.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, temat, esc, kropka, narod, kasa, tury, surowiec, ilosc } = WO.P, json = WO.pom.json, zak = WO.zakladkiGospodarki, H = M.ZASADY.materialy.handel;
  const akcja = (a, tresc, blad, klasa = '') => `<button class="maly ${klasa}" data-wp='${json(a)}' ${blad ? 'disabled' : ''} title="${esc(blad || '')}">${tresc}</button>`;
  const skutki = mod => `<span class="kr-skutki">${M.opisSkutkow(mod).map(x => `<span class="${x.dobry ? 'dobry' : 'zly'}">${esc(x.t)}</span>`).join('')}</span>`;
  // karta zastosowania: surowiec co turę → premia
  const zastosowanie = z => {
    const s = UI.stan, ja = UI.ja, T = M.ZASTOSOWANIA[z], wl = M.zastosowanieWlaczone(s, ja, z), dz = M.zastosowanieDziala(s, ja, z), brak = !wl && narod(ja).sur[T.s] < 1 ? `Brakuje: ${M.SUROWCE[T.s].nazwa.toLowerCase()}` : '';
    return `<div class="kr-karta ${dz ? 'dziala' : ''}"><b>${T.ikona} ${esc(T.nazwa)}</b>${skutki(T.mod)}<small class="wyciszony">${surowiec(T.s)} ${esc(M.SUROWCE[T.s].nazwa)} ${ilosc(T.s, T.q)} na turę${wl ? ` · ${dz ? '<b class="zielony">działa</b>' : 'ruszy w następnej turze'}` : ''}</small>
      ${akcja({ typ: 'zastosowanie', z, wl: !wl }, wl ? 'Wyłącz' : 'Włącz', brak, wl ? '' : 'glowny')}</div>`;
  };
  const surowcowe = f => M.zastosowania(UI.stan).filter(z => f(M.SUROWCE[M.ZASTOSOWANIA[z].s]));
  const plus = (x, q) => (Math.abs(q) < 0.05 ? '–' : `<b class="${q > 0 ? 'zielony' : 'czerwony'}">${q > 0 ? '+' : '−'}${ilosc(x, Math.abs(Math.round(q * 10) / 10))}</b>`);

  zak.splice(1, 0, { id: 'materialy', nazwa: 'Materiały', html: () => {
    const s = UI.stan, ja = UI.ja, N = narod(ja), zuz = M.zuzycie(s, ja).razem, zz = M.zuzycieZastosowan(s, ja), wyd = M.wydobycie(s, ja), am = M.potrzebaAmunicji(s, ja);
    const skad = { stal: 'huta', paliwo: 'rafineria', aluminium: 'hutaAl', elektronika: 'fabElek', chemikalia: 'chemia', cement: 'cementownia', zywnosc: 'farma' };
    const wiersz = x => { const ku = M.zKontraktow(s, ja, x), ze = (zuz[x] || 0) + (zz[x] || 0); return `<tr><td>${surowiec(x)} <b>${esc(M.SUROWCE[x].nazwa)}</b></td><td>${ilosc(x, N.sur[x])}</td><td>${wyd[x] ? '+' + ilosc(x, Math.round(wyd[x] * 10) / 10) : '–'}</td><td>${ku ? '+' + ilosc(x, ku) : '–'}</td><td>${ze ? '−' + ilosc(x, Math.round(ze * 10) / 10) : '–'}</td><td>${plus(x, (wyd[x] || 0) + ku - ze)}</td><td class="akcje"><button class="maly" data-otworz="karty:${x}">Kontrakt</button></td></tr>`; };
    const zaklad = typ => { const B = M.BUDYNKI[typ], k = M.kosztBudowy(s, ja, typ, 'budowa'), wB = N.budowy.filter(b => b.typ === typ).length, ile = M.liczbaBudynkow(s, ja, typ);
      const brak = (B.max && M.liczbaBudynkow(s, ja, typ, true) >= B.max ? `Najwyżej ${B.max}` : '') || (N.skarb < k.pieniadze ? 'Za mało pieniędzy' : '') || (Object.entries(k.sur).filter(([x, q]) => N.sur[x] < q).map(([x]) => `Brakuje: ${M.SUROWCE[x].nazwa.toLowerCase()}`)[0] || '');
      return `<div class="kr-karta"><b>${B.ikona} ${esc(B.nazwa)}</b><span>${esc(M.efektBudynku(typ, 1))}</span><small class="wyciszony">Masz ${ile}${wB ? `, w budowie ${wB}` : ''}</small>${akcja({ typ: 'buduj', budynek: typ, tryb: 'budowa' }, `Zbuduj <small>${kasa(k.pieniadze)}${Object.entries(k.sur).map(([x, q]) => ` · ${M.SUROWCE[x].nazwa.toLowerCase()} ${ilosc(x, q)}`).join('')}</small>`, brak, 'glowny')}${brak ? `<small class="wp-powod">${esc(brak)}</small>` : ''}</div>`; };
    return `${am ? `<div class="wp-cechy"><span class="${N.sur.chemikalia < am * 2 ? 'czerwony' : ''}">🧪 Amunicja na wojnę <b>${ilosc('chemikalia', am)}</b> chemikaliów na turę</span></div>` : ''}
      <h3 class="sekcja">Magazyn ${temat('towary')}</h3><div class="tabela-przewin"><table class="tabela"><thead><tr><th>Materiał</th><th>Masz</th><th>Własna produkcja</th><th>Kontrakty</th><th>Zużycie</th><th>Bilans</th><th></th></tr></thead><tbody>${['boksyt'].concat(M.MATERIALY).map(wiersz).join('')}</tbody></table></div>
      <h3 class="sekcja">Zakłady</h3><div class="kr-karty">${['hutaAl', 'fabElek', 'chemia', 'cementownia', 'huta', 'rafineria'].map(zaklad).join('')}</div>
      <h3 class="sekcja">Zastosowania ${temat('zastosowania')}</h3><div class="kr-karty">${surowcowe(S => !S.spec).map(zastosowanie).join('')}</div>`;
  } }, { id: 'specjalne', nazwa: 'Surowce specjalne', html: () => {
    const s = UI.stan, ja = UI.ja, N = narod(ja), wyd = M.wydobycie(s, ja), zz = M.zuzycieZastosowan(s, ja), FAZY = ['', 'od początku gry', 'środek gry', 'koniec gry'];
    const karta = x => {
      const S = M.SUROWCE[x], o = M.ofertySpec(s, ja, x), d = o.find(q => !q.powod), zost = M.zostaloSpec(s, ja, x), ile = d ? Math.min(d.ile, zost) : 0, spr = !!(N.specSpr || {})[x];
      return `<div class="kr-karta"><b>${surowiec(x)} ${esc(S.nazwa)} <span class="znacznik">${FAZY[S.faza]}</span></b>
        <span>Masz <b>${ilosc(x, N.sur[x])}</b> · na turę ${plus(x, (wyd[x] || 0) - (zz[x] || 0))}</span>
        <small class="wyciszony">Źródło: ${M.zrodlaSurowca(s, x).map(ob => `<button class="maly" data-otworz="ekspansja:${ob}">${M.OBSZARY[ob].ikona} ${esc(M.OBSZARY[ob].nazwa)}</button>`).join(' ')}</small>
        ${o.length ? `<small>Sprzedają: ${o.slice(0, 4).map(q => `${kropka(narod(q.od).kolor)}${esc(narod(q.od).nazwa)} ${ilosc(x, q.ile)}${q.powod ? ` <span class="czerwony">(${esc(q.powod)})</span>` : ` po ${kasa(q.cena)}`}`).join(', ')}</small>` : '<small class="wyciszony">Nikt nie ma teraz nadwyżki na sprzedaż.</small>'}
        ${d ? `<span class="rzad">${[...new Set([1, Math.min(3, ile), ile])].filter(q => q > 0).map(q => akcja({ typ: 'kupSpec', s: x, od: d.od, ile: q }, `Kup ${ilosc(x, q)} <small>${kasa(d.cena * q)}</small>`, N.skarb < d.cena * q ? 'Za mało pieniędzy' : '')).join('') || '<small class="wyciszony">Limit zakupów w tej turze wykorzystany.</small>'}</span>` : ''}
        ${akcja({ typ: 'sprzedazSpec', s: x, wl: !spr }, spr ? '✔ Sprzedajesz nadwyżkę' : `Sprzedawaj nadwyżkę ponad ${ilosc(x, H.zapas)}`, '')}</div>`; };
    return `<div class="rzad">${temat('surowceSpec')}</div><div class="kr-karty">${M.surowceSpecjalne(s).map(karta).join('')}</div>
      <h3 class="sekcja">Zastosowania ${temat('zastosowania')}</h3><div class="kr-karty">${surowcowe(S => S.spec).map(zastosowanie).join('')}</div>`;
  } });
});
