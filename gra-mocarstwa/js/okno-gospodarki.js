// ============================================================================
//  MOCARSTWA – okno „Gospodarka”: inflacja, stal i paliwo, prąd i żywność, ceny świata, giełda
//  Zasady: js/gospodarka.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const P = WO.P, { M, UI, okno, temat, esc, kropka, narod, kasa, ikona, tury, surowiec, ilosc } = P, F = M.ZASADY.finanse, json = WO.pom.json;
  const t = d => `${d} ${tury(d)}`, l1 = x => M.liczba(x, 1), proc = x => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(Math.round(x))}%`;
  const zak = WO.zakladkiGospodarki = [];
  let teraz = 'przeglad';
  const akcja = (a, tresc, blad, klasa = '') => `<button class="maly ${klasa}" data-wp='${json(a)}' ${blad ? 'disabled' : ''} title="${esc(blad || '')}">${tresc}</button>`;
  // mały wykres z ostatnich tur (opis słowny w title)
  const wykres = (h, opis) => {
    if (!h || h.length < 2) return '<span class="wyciszony">–</span>';
    const mn = Math.min(...h), mx = Math.max(...h), d = mx - mn || 1, pkt = h.map((v, i) => [2 + i * 76 / (h.length - 1), 18 - (v - mn) / d * 14]);
    return `<svg class="go-wykres" viewBox="0 0 80 22" role="img" aria-label="${esc(opis)}"><title>${esc(opis)}</title><polyline points="${pkt.map(p => p.map(x => x.toFixed(1)).join(',')).join(' ')}"/><circle cx="${pkt[pkt.length - 1][0]}" cy="${pkt[pkt.length - 1][1].toFixed(1)}" r="2.4"/></svg>`;
  };
  const pasek = (x, ile, klasa) => `<span class="kr-slup"><span class="${klasa}" style="width:${Math.max(1, Math.min(100, ile * 100))}%"></span></span>`;
  // „Postaw” budynek od razu z okna: koszt i powód, gdy się nie da
  const postaw = typ => {
    const s = UI.stan, ja = UI.ja, N = narod(ja), B = M.BUDYNKI[typ], k = M.kosztBudowy(s, ja, typ, 'budowa'), wB = N.budowy.filter(b => b.typ === typ).length, ile = M.liczbaBudynkow(s, ja, typ);
    const brak = M.blokadaAtomu(s, ja, typ) || (B.max && M.liczbaBudynkow(s, ja, typ, true) >= B.max ? `Najwyżej ${B.max}` : '') || (N.skarb < k.pieniadze ? 'Za mało pieniędzy' : '') || (Object.entries(k.sur).filter(([x, q]) => N.sur[x] < q).map(([x]) => `Brakuje: ${M.SUROWCE[x].nazwa.toLowerCase()}`)[0] || '');
    return `<div class="kr-karta"><b>${esc(B.nazwa)}</b><span>${esc(M.efektBudynku(typ, 1))}</span><small class="wyciszony">Masz ${ile}${wB ? `, w budowie ${wB}` : ''}</small>
      ${akcja({ typ: 'buduj', budynek: typ, tryb: 'budowa' }, `Zbuduj <small>${kasa(k.pieniadze)}${Object.entries(k.sur).map(([x, q]) => ` · ${M.SUROWCE[x].nazwa.toLowerCase()} ${ilosc(x, q)}`).join('')}</small>`, brak, 'glowny')}${brak ? `<small class="wp-powod">${esc(brak)}</small>` : ''}</div>`;
  };
  const bilans = (x, q) => Math.abs(q) < 0.05 ? `<b>${ilosc(x, 0)}</b>` : `<b class="${q > 0.05 ? 'zielony' : q < -0.05 ? 'czerwony' : ''}">${q > 0 ? '+' : q < 0 ? '−' : ''}${ilosc(x, Math.abs(Math.round(q * 10) / 10))}</b>`;
  const cenaS = x => M.cenaSwiata(UI.stan, x), klCeny = x => (x > 1.05 ? 'czerwony' : x < 0.95 ? 'zielony' : '');

  // ---- Przegląd ----
  zak.push({ id: 'przeglad', nazwa: 'Przegląd', html: () => {
    const s = UI.stan, ja = UI.ja, N = narod(ja), g = N.go, I = F.inflacja, cel = M.celInflacji(s, ja), p = M.pradKraju(s, ja), zuz = M.zuzycie(s, ja), wyd = M.wydobycie(s, ja), zy = (wyd.zywnosc || 0) + M.zKontraktow(s, ja, 'zywnosc') - (zuz.cyw.zywnosc || 0), d = M.dywidendy(s, ja);
    const cz = M.czekaStopy(s, ja), cd = M.czekaDodruk(s, ja), kd = M.kwotaDodruku(s, ja);
    const stopy = ['Niskie', 'Zwykłe', 'Wysokie'].map((n, i) => { const S = I.stopy[i];
      return `<button class="${i === g.st ? 'wybrany' : ''}" data-wp='${json({ typ: 'finanse', co: 'stopy', p: i })}' ${i === g.st || cz ? 'disabled' : ''} aria-pressed="${i === g.st}"><b>${n}</b><span class="kr-skutki">${S.v ? `<span class="${S.v > 0 ? 'zly' : 'dobry'}">inflacja ${S.v > 0 ? '+' : '−'}${Math.abs(S.v)} pkt</span>` : ''}${S.podatki ? `<span class="${S.podatki > 0 ? 'dobry' : 'zly'}">podatki ${proc(S.podatki * 100)}</span>` : ''}</span></button>`; }).join('');
    const towar = x => { const wy = wyd[x] || 0, ze = (zuz.razem[x] || 0);
      return `<tr><td>${surowiec(x)} <b>${esc(M.SUROWCE[x].nazwa)}</b></td><td>${ilosc(x, N.sur[x])}</td><td>${wy ? '+' + ilosc(x, wy) : '–'}</td><td>${M.zKontraktow(s, ja, x) ? '+' + ilosc(x, M.zKontraktow(s, ja, x)) : '–'}</td><td>${ze ? '−' + ilosc(x, ze) : '–'}</td><td class="akcje"><button class="maly" data-otworz="karty:${x}">Kontrakt</button></td></tr>`; };
    return `<div class="wp-cechy"><span>💹 Inflacja <b class="${g.inf > I.gniew ? 'czerwony' : ''}">${l1(g.inf)}%</b>${Math.abs(cel - g.inf) >= 0.1 ? ` → <b class="${cel > g.inf ? 'czerwony' : 'zielony'}">${l1(cel)}%</b>` : ''}</span>
        <span>🔌 Prąd <b class="${g.prad < 1 ? 'czerwony' : 'zielony'}">${Math.round(g.prad * 100)}%</b> <small>${l1(p.daje)} z ${l1(p.bierze)} GW</small></span><span>🌾 Żywność ${bilans('zywnosc', zy)}</span><span>📈 Dywidendy <b class="${d ? 'zielony' : ''}">${kasa(d)}</b></span></div>
      <h3 class="sekcja">Inflacja</h3><div class="kr-skladniki"><div><span>Skąd się bierze</span><span class="kr-skutki">${M.skladnikiInflacji(s, ja).map(x => `<span class="${x.v > 0 ? 'zly' : 'dobry'}">${esc(x.opis)} ${x.v > 0 ? '+' : '−'}${l1(Math.abs(x.v))}</span>`).join('')}</span></div>
        <div><span>Skutki</span><span class="kr-skutki"><span class="${g.k ? 'zly' : ''}">wszystkie koszty +${l1((g.k || 0) * 100)}%</span>${g.inf > I.gniew ? `<span class="zly">poparcie −${l1((g.inf - I.gniew) / I.poparcie * 5)}%</span>` : ''}</span></div><div><span>Ostatnie tury</span><span>${wykres(g.h, `Inflacja: ${(g.h || []).map(l1).join('%, ')}%`)}</span></div></div>
      <h3 class="sekcja">Stopy procentowe${cz ? ` <small class="wyciszony">zmiana za ${t(cz)}</small>` : ''}</h3><div class="kr-poziomy">${stopy}</div>
      <div class="rzad" style="margin-top:8px">${akcja({ typ: 'finanse', co: 'dodruk' }, `🖨️ Dodruk +${kasa(kd)} <small>inflacja +${I.dodruk.v} pkt</small>`, cd ? `Następny za ${t(cd)}` : '')}${cd ? `<small class="wyciszony">Następny za ${t(cd)}.</small>` : ''}</div>
      <h3 class="sekcja">Stal, paliwo i żywność</h3><table class="tabela"><thead><tr><th>Towar</th><th>Masz</th><th>Własna produkcja</th><th>Kontrakty</th><th>Zużycie</th><th></th></tr></thead><tbody>${towar('stal')}${towar('paliwo')}${towar('zywnosc')}</tbody></table>`;
  } });

  // ---- Prąd i żywność ----
  zak.push({ id: 'prad', nazwa: 'Prąd i żywność', html: () => {
    const s = UI.stan, ja = UI.ja, p = M.pradKraju(s, ja), mx = Math.max(p.daje, p.bierze, 1), pl = M.plonyKraju(s, ja), je = M.zuzycie(s, ja).cyw.zywnosc || 0, kon = M.zKontraktow(s, ja, 'zywnosc'), su = M.suszaTrwa(s, ja), mz = Math.max(pl.razem + kon, je, 1), ziem = M.zyznosc(s, ja);
    const lista = l => l.map(x => `<div><span>${esc(x.co)}</span><b>${l1(x.v)} GW</b></div>`).join('');
    const wiersz = (n, v, m, kl, tx) => `<div><span>${n}</span>${pasek(0, v / m, kl)}<b>${tx}</b></div>`;
    return `<h3 class="sekcja">Prąd</h3><div class="kr-sondaz">${wiersz('Produkcja', p.daje, mx, 'go-dobry', l1(p.daje) + ' GW')}${wiersz('Zużycie', p.bierze, mx, p.wsk < 1 ? 'go-zly' : 'go-zwykly', l1(p.bierze) + ' GW')}</div>
      <div class="wp-cechy" style="margin-top:8px"><span>Budynki pracują z mocą <b class="${p.wsk < 1 ? 'czerwony' : 'zielony'}">${Math.round(p.wsk * 100)}%</b></span><span>Sprzedaż nadwyżki ${l1(M.eksportPradu(s, ja).gw)} GW <b class="zielony">+${kasa(M.eksportPradu(s, ja).ile)}</b></span></div>
      <div class="go-dwie"><div class="go-lista"><small>Skąd jest</small>${lista(p.skad)}</div><div class="go-lista"><small>Kto zużywa</small>${lista(p.kto.slice(0, 8))}</div></div>
      <div class="kr-karty" style="margin-top:8px">${['elektrownia', 'wiatrak', 'panele'].filter(x => !(M.BUDYNKI[x].odRoku > s.rok)).map(postaw).join('')}</div>
      <h3 class="sekcja">Żywność</h3><div class="kr-sondaz">${wiersz('Rolnictwo', pl.rola, mz, 'go-dobry', ilosc('zywnosc', Math.round(pl.rola * 10) / 10))}${wiersz('Farmy', pl.farmy, mz, 'go-dobry', ilosc('zywnosc', Math.round(pl.farmy * 10) / 10))}${wiersz('Kontrakty', kon, mz, 'go-dobry', ilosc('zywnosc', kon))}${wiersz('Zużycie', je, mz, pl.razem + kon < je ? 'go-zly' : 'go-zwykly', ilosc('zywnosc', Math.round(je * 10) / 10))}</div>
      <div class="wp-cechy" style="margin-top:8px"><span>Ziemia <b>${F.rola.nazwy[ziem]}</b> <small>plony farm ×${M.liczba(F.rola.zyznosc[ziem], 1)}</small></span><span>W magazynie <b>${ilosc('zywnosc', narod(ja).sur.zywnosc)}</b></span>${su ? `<span class="czerwony">☀️ Susza: jeszcze <b>${t(su)}</b></span>` : ''}</div>
      <div class="kr-karty" style="margin-top:8px">${postaw('farma')}</div>
      <div class="rzad" style="margin-top:8px"><button class="maly" data-otworz="karty:zywnosc">${ikona('karty')} Kontrakty na żywność</button></div>`;
  } });

  // ---- Ceny świata ----
  zak.push({ id: 'ceny', nazwa: 'Ceny świata', html: () => {
    const s = UI.stan, ja = UI.ja, N = narod(ja), zuz = M.zuzycie(s, ja).razem, wyd = M.wydobycie(s, ja);
    return `<div class="tabela-przewin"><table class="tabela go-ceny"><thead><tr><th>Surowiec</th><th>Cena świata</th><th>Ostatnie tury</th><th>Masz</th><th>Twój bilans na turę</th><th></th></tr></thead><tbody>${M.GRUPY_SUROWCOW.filter(([, l]) => !M.SUROWCE[l[0]].spec).map(([gr, l]) => `<tr class="grupa"><td colspan="6">${gr}</td></tr>` + l.map(x => { const S = M.SUROWCE[x];
      const c = cenaS(x), h = (s.cenyH || {})[x], pop = h && h.length > 1 ? c - h[h.length - 2] : 0, w = (s.wstrz || []).find(q => q.s === x), bil = (wyd[x] || 0) + M.zKontraktow(s, ja, x) - (zuz[x] || 0) - M.sprzedane(s, ja, x);
      return `<tr><td>${surowiec(x)} <b>${esc(S.nazwa)}</b></td><td><b class="${klCeny(c)}">${Math.round(c * 100)}%</b> ${Math.abs(pop) >= 0.01 ? `<span class="${pop > 0 ? 'czerwony' : 'zielony'}">${pop > 0 ? '▲' : '▼'} ${Math.round(Math.abs(pop) * 100)}</span>` : ''}<div class="opis">zwykła ${kasa(S.cena)} za ${ilosc(x, 1)}</div>${w ? `<div class="opis">${w.v > 0 ? 'drożeje' : 'tanieje'} jeszcze ${t(Math.max(1, w.do - s.runda + 1))}</div>` : ''}</td>
        <td>${wykres(h, `${S.nazwa}: ${(h || []).map(v => Math.round(v * 100) + '%').join(', ')}`)}</td><td>${ilosc(x, N.sur[x])}</td><td>${bilans(x, bil)}</td>
        <td class="akcje"><button class="maly" data-otworz="karty:${x}">Kup</button><button class="maly" data-otworz="sklep:surowce" ${N.sur[x] < 1 ? 'disabled' : ''}>Sprzedaj</button></td></tr>`; }).join('')).join('')}</tbody></table></div>`;
  } });

  // ---- Giełda ----
  let ileAkcji = 1;
  zak.push({ id: 'gielda', nazwa: 'Giełda', html: () => {
    const s = UI.stan, ja = UI.ja, G = F.gielda, mam = M.portfel(s, ja), wart = mam.reduce((a, x) => a + x.wartosc, 0);
    const l = M.spolki(s).filter(n => n !== ja).sort((a, b) => M.udzial(s, ja, b) - M.udzial(s, ja, a) || M.cenaAkcji(s, b) - M.cenaAkcji(s, a));
    return `<div class="wp-cechy"><span>Twoje udziały <b>${kasa(wart)}</b></span><span>Dywidendy <b class="${mam.length ? 'zielony' : ''}">${kasa(M.dywidendy(s, ja))}</b> na turę</span><span>Prowizja <b>${Math.round(G.prowizja * 100)}%</b></span><span>Najwyżej <b>${G.naPanstwo}%</b> jednego państwa</span></div>
      <div class="rzad" style="margin:8px 0"><small class="wyciszony">Ile naraz:</small>${[1, 5, 10].map(i => `<button class="maly ${i === ileAkcji ? 'glowny' : ''}" data-ile-akcji="${i}" aria-pressed="${i === ileAkcji}">${i}%</button>`).join('')}</div>
      <div class="tabela-przewin"><table class="tabela go-gielda"><thead><tr><th>Państwo</th><th>1% udziałów</th><th>Ostatnie tury</th><th>Dywidenda z 1%</th><th>Masz</th><th></th></tr></thead><tbody>${l.map(n => {
        const c = M.cenaAkcji(s, n), h = ((s.gielda || {}).h || {})[n], zm = h && h.length > 1 ? (h[h.length - 1] / h[h.length - 2] - 1) * 100 : 0, u = M.udzial(s, ja, n), bk = M.bladAkcji(s, ja, 'kup', n, ileAkcji), sp = Math.min(u, ileAkcji), bs = u ? M.bladAkcji(s, ja, 'sprzedaj', n, sp) : 'Nie masz udziałów', p = mam.find(x => x.cel === n);
        return `<tr class="${u ? 'go-moje' : ''}"><td>${kropka(narod(n).kolor)}<b>${esc(narod(n).nazwa)}</b>${p && p.wojna ? ' <span class="znacznik wojna">zamrożone</span>' : ''}</td><td style="white-space:nowrap"><b>${kasa(c)}</b> ${Math.abs(zm) >= 0.5 ? `<span class="${zm > 0 ? 'zielony' : 'czerwony'}">${zm > 0 ? '▲' : '▼'} ${Math.round(Math.abs(zm))}%</span>` : ''}</td>
          <td>${wykres(h, `${narod(n).nazwa}: ${(h || []).map(v => kasa(v)).join(', ')}`)}</td><td>${kasa(M.dywidendaZ1(s, n))}</td><td>${u ? `<b>${u}%</b> <small class="wyciszony">${kasa(p ? p.wartosc : 0)}</small>` : '–'}</td>
          <td class="akcje">${akcja({ typ: 'gielda', co: 'kup', cel: n, ile: ileAkcji }, `Kup ${ileAkcji}% <small>${kasa(M.kosztAkcji(s, n, ileAkcji))}</small>`, bk, 'glowny')}${u ? akcja({ typ: 'gielda', co: 'sprzedaj', cel: n, ile: sp }, `Sprzedaj ${sp}% <small>${kasa(M.zyskAkcji(s, n, sp))}</small>`, bs) : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
  }, po: o => o.querySelectorAll('[data-ile-akcji]').forEach(b => b.onclick = () => { ileAkcji = +b.dataset.ileAkcji; WO.gospodarka(); }) });

  WO.gospodarka = function (z) {
    if (z && zak.some(x => x.id === z)) teraz = z;
    if (!narod(UI.ja).go) return;
    const Zk = zak.find(x => x.id === teraz) || zak[0];
    const o = okno(`<h2>${ikona('gielda')} Gospodarka ${temat({ przeglad: 'inflacja', prad: 'prad', atom: 'atom', ceny: 'cenySwiata', gielda: 'gielda', niezaleznosc: 'posrednicy' }[Zk.id] || 'inflacja')}${Zk.id === 'przeglad' ? temat('towary', 'Stal i paliwo') : Zk.id === 'prad' ? temat('zywnosc', 'Żywność') : ''}</h2>
      <div class="zakladki wp-zakladki">${zak.map(x => `<button data-gozak="${x.id}" class="${x === Zk ? 'aktywna' : ''}">${x.nazwa}</button>`).join('')}</div>
      ${Zk.html()}`, { klasa: 'szerokie wp-okno kr-okno' });
    WO.obsluz(o, () => WO.gospodarka());
    o.querySelectorAll('[data-gozak]').forEach(b => b.onclick = () => WO.gospodarka(b.dataset.gozak));
    o.querySelectorAll('[data-otworz]').forEach(b => b.onclick = () => WO.otworz(b.dataset.otworz));
    if (Zk.po) Zk.po(o);
  };
  // wiersze w panelu swojego państwa
  WO.gospPanel = kto => {
    const g = narod(kto).go; if (!g || kto !== UI.ja) return '';
    return `<span>Inflacja</span><span class="${g.inf > F.inflacja.gniew ? 'czerwony' : ''}">${l1(g.inf)}%</span>${g.prad < 1 ? `<span>Prąd</span><span class="czerwony">${Math.round(g.prad * 100)}%</span>` : ''}`;
  };
});
