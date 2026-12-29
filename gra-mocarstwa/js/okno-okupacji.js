// ============================================================================
//  MOCARSTWA – okno „Okupacja” (Wojsko → Okupacja): zarządzanie krajem okupowanym
//  Zasady: js/okupacja.js, js/nastawienie.js, js/wojna.js, js/wladza.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, temat, esc, kropka, narod, kasa, ikona, wykonaj, surowiec, ilosc } = WO.P, json = WO.pom.json, F = M.ZASADY.okupowane, Nz = M.ZASADY.nastawienie, O = M.ZASADY.dowodzenie.okupacja;
  const zn = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${M.liczba(Math.abs(v), 1)}`, NAZWA = k => `${kropka(narod(k).kolor)}${esc(narod(k).nazwa)}`, kl = v => (v > 0 ? 'czerwony' : 'zielony');
  let wybrany = null;
  // łup za podbicie całego kraju: tekst do pytania przed wojną i panel w oknie wojny
  const lup = cel => { const s = UI.stan, L = M.podgladLupu(s, UI.ja, cel), v = M.kasa(Object.entries(L.sur).reduce((a, [x, q]) => a + q * M.SUROWCE[x].cena, 0)); return [`pieniądze ok. ${M.kasa(L.kasa)}`, Object.keys(L.sur).length ? `surowce warte ${v}` : '', Object.keys(L.sprzet).length ? `sprzęt: ${Object.values(L.sprzet).reduce((a, x) => a + x, 0)} szt.` : '', L.tech ? `technologia: ${M.technologia(s, L.tech).T.nazwa}` : '', L.naukowcy ? `${M.liczba(L.naukowcy, 1)} tys. naukowców` : ''].filter(Boolean); };
  const widac = cel => M.mocarstwo(UI.stan, UI.ja) && M.widziWszystko(UI.stan, UI.ja, cel) || !!M.raport(UI.stan, UI.ja, cel, 'gospodarka') || !M.mocarstwo(UI.stan, cel);
  WO.lupTekst = cel => (M.mocarstwo(UI.stan, UI.ja) ? `\n\n💰 Łup za podbicie całego kraju: ${widac(cel) ? lup(cel).join(', ') : 'nieznany, zrób zwiad gospodarki'}.${M.ustroj(UI.stan, cel) === 'dyktatura' ? '\n\n🪖 To dyktatura: demokracje złoszczą się o połowę mniej.' : ''}` : '');
  WO.lupHtml = cel => (M.mocarstwo(UI.stan, UI.ja) ? `<div class="wp-cechy"><span>💰 Łup: <b class="zielony">${esc(widac(cel) ? lup(cel).join(', ') : 'nieznany (zrób zwiad gospodarki)')}</b></span></div>` : '');
  const guzik = (k, co, tresc, opis, reszta = {}) => { const b = M.bladZajetego(UI.stan, UI.ja, k, co, reszta.komu); return `<div class="sat-rozkaz"><button class="maly ${reszta.klasa || ''}" data-wp='${json(Object.assign({ typ: 'zajety', co, cel: k }, reszta.komu ? { komu: reszta.komu } : {}))}' ${b ? 'disabled' : ''} title="${esc(b || '')}" ${reszta.pytaj ? `data-pytaj="${esc(reszta.pytaj)}" data-tak="${esc(reszta.tak)}"` : ''}>${tresc}${opis ? ` <small>${opis}</small>` : ''}</button>${b ? `<small class="wp-powod">${esc(b)}</small>` : ''}</div>`; };
  const wybor = (k, pole, lista, teraz, opis) => `<div class="ok-wybor">${lista.map((r, i) => `<button class="maly ${teraz === i ? 'glowny' : ''}" data-wp='${json({ typ: 'zajety', co: 'ustaw', cel: k, [pole]: i })}' ${teraz === i ? 'disabled' : ''} aria-pressed="${teraz === i}">${esc(r.nazwa)}<small>${opis(r, i)}</small></button>`).join('')}</div>`;

  WO.zajetyKraj = k => { wybrany = k || wybrany; WO.dowodztwo('okupacja'); };
  const Zk = WO.zakladkiDowodztwa.find(x => x.id === 'okupacja');
  Zk.nazwa = 'Okupowane kraje'; Zk.temat = 'okupacja';
  Zk.html = () => {
    const s = UI.stan, ja = UI.ja, l = M.mocarstwo(s, ja) ? M.zajeteKraje(s, ja) : [], wc = Object.keys(s.narody).filter(k => k !== ja && M.wcielonyKraj(s, ja, k));
    const wcielone = wc.length ? `<div class="wp-cechy"><span>Wcielone na stałe: ${wc.map(NAZWA).join(', ')}</span></div>` : '', placowki = WO.okupacjaWiecej ? WO.okupacjaWiecej() : '';
    if (!l.length) return `<p class="wyciszony">Nie okupujesz żadnego kraju.</p>${wcielone}${placowki}`;
    if (!l.some(x => x.k === wybrany)) wybrany = l[0].k;
    const x = l.find(q => q.k === wybrany), k = x.k, y = M.zyskZajetego(s, ja, k), zal = M.zaloga(s, ja), sur = Object.entries(y.sur), kup = M.kupcyZajetego(s, ja, k), moc = v => `×${M.liczba(F.zyskMin + F.zyskZakres * v / 100, 2)}`, ks = co => kasa(M.kosztZajetego(s, ja, k, co));
    const na = M.nastawienie(s, ja, k), pw = M.powodyNastawienia(s, ja, k), dn = M.zmianaNastawienia(s, ja, k), u = (s.narody[ja].okK || {})[k] || {}, tempo = M.tempoRozwoju(s, ja, k), kz = v => (v < 0 ? 'czerwony' : 'zielony'), kn = na <= -50 ? 'czerwony' : na >= 20 ? 'zielony' : '', pn = M.premiaNastawienia(s, ja, k), och = M.ochotnicyZajetego(s, ja, k);
    const suwak = (id, nazwa, v, wynik) => `<label class="sat-suwak"><span>${nazwa}</span><input type="range" min="0" max="100" step="${F.krok}" value="${v}" data-okup="${id}" aria-label="Ile procent"><b data-proc>${v}%</b><span class="zielony" data-wynik>${wynik}</span></label>`;
    return `${l.length > 1 ? `<div class="zakladki">${l.map(q => `<button data-okraj="${q.k}" class="${q.k === k ? 'aktywna' : ''}">${NAZWA(q.k)}${q.op ? ` <small class="${q.op >= 70 ? 'czerwony' : ''}">${q.op}</small>` : ' <small class="zielony">spokój</small>'}</button>`).join('')}</div>` : ''}${wcielone}
      <h3 class="sekcja">${NAZWA(k)} ${x.t.length === 1 && M.nazwaT(s, x.t[0]) === s.narody[k].nazwa ? '' : `<small class="wyciszony">${x.t.map(t => esc(M.nazwaT(s, t))).slice(0, 6).join(', ')}${x.t.length > 6 ? ` i ${x.t.length - 6} innych` : ''}</small>`}</h3>
      <div class="sat-stan">
        <div><span>Nastawienie ludzi</span><b class="${kn}">${esc(M.nazwaNastawienia(na))} ${zn(Math.round(na)) || 0}</b><span class="ok-nastroj"><i style="left:${(na + 100) / 2}%"></i></span><small class="${kz(dn)}">${zn(dn) || 0} na turę</small></div>
        <div><span>Rozwój kraju</span><b>${Math.min(100, Math.round((u.roz || 0) / Nz.rozwoj.prog * 100))}%</b><span class="kr-pasek"><span style="width:${Math.min(100, (u.roz || 0) / Nz.rozwoj.prog * 100)}%"></span></span><small class="${tempo ? 'zielony' : 'czerwony'}">${tempo ? (q => `za ${q} ${q === 1 ? 'turę' : q < 5 ? 'tury' : 'tur'} coś urośnie`)(Math.max(1, Math.ceil((Nz.rozwoj.prog - (u.roz || 0)) / tempo))) : 'stoi w miejscu'}</small></div>
        <div><span>Opór</span><b class="${x.op >= 70 ? 'czerwony' : ''}">${x.op} / 100</b><span class="kr-pasek sat-opor"><span style="width:${x.op}%"></span><i style="left:${O.powstanie}%"></i></span><small class="${kl(x.zm)}">${x.op ? `${zn(x.zm)} na turę` : 'spokój'}</small></div>
        <div><span>Daje PKB</span><b class="zielony">${M.liczba(y.pkb, 1)} mld $</b><small class="wyciszony">opór zabiera ${Math.round(O.praca * x.op)}%</small></div>
        <div><span>Kopalnie na turę</span><b>${sur.map(([q, ile]) => `${surowiec(q)} ${ilosc(q, ile)}`).join(' ') || '–'}</b></div>
        <div><span>Załogi wiążą</span><b class="${zal ? 'czerwony' : 'zielony'}">${Math.round(zal * 100)}%</b><small class="wyciszony">siły wojska (wszystkie)</small></div>
      </div>
      <div class="wp-cechy">${pw.map(q => `<span>${esc(q.co)} <b class="${kz(q.v)}">${zn(q.v)}</b></span>`).join('')}</div>
      ${pn || och ? `<div class="wp-cechy">${pn ? `<span>Zyski z kraju <b class="${kz(pn)}">${zn(Math.round(pn * 100))}%</b></span>` : ''}${och ? `<span>Ochotnicy <b class="zielony">+${och} tys. na turę</b></span>` : ''}</div>` : ''}
      <h3 class="sekcja">Programy dla ludzi</h3><div class="sat-rozkazy">${Object.entries(Nz.programy).map(([co, P]) => guzik(k, co, `${P.ikona} ${co === 'samorzad' && u.sam ? 'Odbierz samorząd' : P.nazwa}`, co === 'samorzad' && u.sam ? `nastawienie ${zn(P.koniec)}` : `${ks(co)} · nastawienie ${zn(P.ile)} na turę${P.rozwoj ? ', szybszy rozwój' : ''}${P.zysk ? `, zyski ${zn(Math.round((P.zysk - 1) * 100))}%` : ''}${P.tury ? ` · ${P.tury} tur` : ' · na stałe'}`)).join('')}</div>
      <h3 class="sekcja">Sposób rządzenia</h3>${wybor(k, 'rz', O.rzady, x.rz, (r, i) => `nastawienie ${zn(Nz.rzady[i])}, opór ${zn(r.opor)}, zysk ×${M.liczba(r.zysk, 1)}${r.relacje ? `, świat ${zn(r.relacje)}` : ''}`)}
      <h3 class="sekcja">Załoga</h3>${wybor(k, 'z', O.zaloga, x.z, r => `opór ${zn(r.opor)}${r.sila ? `, siła −${M.liczba(r.sila * 100 * x.t.length, 1)}%` : ''}`)}
      <h3 class="sekcja">Co ci oddaje</h3><div class="sat-suwaki">${suwak('pod', `${ikona('skarb')} Podatki`, x.pod, `zysk ${moc(x.pod)}, opór ${zn((x.pod - F.srodek) / F.srodek * F.oporPodatki) || 0}`)}${suwak('sur', '⛏️ Surowce', x.sur, `wydobycie ${moc(x.sur)}, opór ${zn((x.sur - F.srodek) / F.srodek * F.oporSurowce) || 0}`)}</div>
      <h3 class="sekcja">Rozkazy</h3><div class="sat-rozkazy">${guzik(k, 'odbuduj', '🏗️ Odbudowa kraju', `${ks('odbuduj')} · opór ${zn(F.odbudowa.opor)}, nastawienie ${zn(Nz.zmiany.odbuduj)}`)}${guzik(k, 'werbuj', '🪖 Werbunek', `${ks('werbuj')} · +${M.liczba(M.werbunekZajetego(s, ja, k) * M.DZIALY.wojsko.jedn.krok, 0)} tys. · opór +${F.werbunek.opor}, nastawienie ${zn(Nz.zmiany.werbuj)}`)}</div>
      <h3 class="sekcja">Przyszłość kraju</h3><div class="sat-rozkazy">
        ${guzik(k, 'dolacz', '🎉 Przyłącz za zgodą ludzi', `za darmo · zyski ${zn(Math.round(Nz.zysk * Math.max(Nz.dolacz.od, na)))}% na stałe`, { klasa: 'glowny', pytaj: `Głosowanie w kraju: ${narod(k).nazwa}\n\nLudzie chcą dołączyć do twojego państwa. Świat się nie złości, sąsiedzi +${Nz.dolacz.sasiedzi}.`, tak: 'Przyłącz' })}
        ${guzik(k, 'wciel', '🏴 Wciel na stałe', `${ks('wciel')} · świat −${F.wcielenie.relacje}`, { pytaj: `Wcielić na stałe: ${narod(k).nazwa}?\n\nKoniec oporu i załóg, budynki pracują w całości. Koszt ${ks('wciel')}.`, tak: 'Wciel' })}
        ${guzik(k, 'satelita', '⛓ Zrób satelitę', 'własny rząd, danina', { pytaj: `Państwo satelickie: ${narod(k).nazwa}?\n\nOddajesz mu ziemię z budynkami. Kraj płaci ci daninę.`, tak: 'Zrób satelitę' })}
        ${guzik(k, 'wolnosc', '🕊️ Oddaj wolność', `relacje +${F.wolnosc.relacje}, świat +${F.wolnosc.swiat}, gniew ${zn(F.wolnosc.gniew)}`, { pytaj: `Oddać wolność: ${narod(k).nazwa}?\n\nTracisz tę ziemię i jej budynki.`, tak: 'Oddaj' })}</div>
      <h3 class="sekcja">💱 Sprzedaj innemu państwu</h3>${kup.length ? `<div class="sat-rozkazy">${kup.map(q => guzik(k, 'sprzedaj', NAZWA(q.n), `+${kasa(q.cena)}`, { komu: q.n, pytaj: `Sprzedać: ${narod(k).nazwa}?\n\nKupuje ${narod(q.n).nazwa} za ${kasa(q.cena)}. Tracisz tę ziemię i jej budynki.`, tak: 'Sprzedaj' })).join('')}</div>` : '<p class="wyciszony">Teraz nikt nie kupi tej ziemi.</p>'}
      ${WO.rozkazyPolicji && x.op ? `<h3 class="sekcja">🕶️ Tajna policja ${temat('tajnaPolicja')}</h3>${WO.budzetPolicji()}${WO.rozkazyPolicji(k, 'okup')}` : ''}${placowki}`;
  };
  Zk.po = o => {
    o.querySelectorAll('[data-okraj]').forEach(b => b.onclick = () => WO.zajetyKraj(b.dataset.okraj));
    o.querySelectorAll('[data-okup]').forEach(r => { const w = r.parentNode; r.oninput = () => { w.querySelector('[data-proc]').textContent = r.value + '%'; }; r.onchange = () => { wykonaj({ typ: 'zajety', co: 'ustaw', cel: wybrany, [r.dataset.okup]: +r.value }, true); WO.dowodztwo('okupacja'); const n = document.querySelector(`#okno [data-okup="${r.dataset.okup}"]`); if (n) n.focus(); }; });
  };
  if (WO.okna) WO.okna.okupacja = k => WO.zajetyKraj(k);
});
