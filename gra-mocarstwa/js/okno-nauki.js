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

  zak.push({ id: 'drzewko', nazwa: 'Drzewko', temat: 'technologie', html: () => {
    const s = UI.stan, ja = UI.ja, B = M.badania(s, ja), D = M.drzewko(s), pkt = M.punktyNauki(s, ja), co = B.co && M.technologia(s, B.co), k = co ? M.kosztTech(s, ja, B.co) : 0;
    const w = wybrana && M.technologia(s, wybrana);
    const szczegoly = () => {
      if (!w) return '';
      const id = w.T.id, b = M.bladTech(s, ja, id), zna = M.znaTech(s, ja, id), kto = M.ktoZna(s, id).filter(x => x !== ja), c = M.cenaLicencji(s, ja, id);
      const kup = !b && kto.length ? kto.slice().sort((x, y) => M.relacja(s, ja, y) - M.relacja(s, ja, x)).slice(0, 4) : [];
      return `<div class="kr-karta na-szczegoly"><b>${esc(w.T.nazwa)}</b>${skutki(w.T)}<span>${zna ? '<b class="zielony">Znasz ją</b>' : `Koszt <b>${M.kosztTech(s, ja, id)} pkt</b>${b ? '' : ` · około ${t(M.turyBadan(s, ja, id))}`}`}${kto.length ? ` · znają ją: ${kto.slice(0, 6).map(NAZWA).join(', ')}${kto.length > 6 ? ` i ${kto.length - 6} innych` : ''}` : ''}</span>
        ${zna ? '' : `<span class="rzad">${akcja({ typ: 'badania', co: 'wybierz', id }, B.co === id ? 'W trakcie badań' : 'Badaj', b || (B.co === id ? 'W trakcie badań' : ''), 'glowny')}</span>${powod(b)}`}
        ${kup.length ? `<small class="wyciszony">Licencja za ${kasa(c)}:</small>${kup.map(x => { const bl = s.propozycje.some(p => p.od === ja && p.do === x && p.typ === 'licencja') ? 'Czekasz na odpowiedź.' : M.haki.propozycja.licencja.blad(s, ja, x, { tech: id }); return `<span class="rzad">${akcja({ typ: 'badania', co: 'licencja', cel: x, id }, `Kup: ${kropka(narod(x).kolor)}${NAZWA(x)}`, bl)} ${bl ? powod(bl) : `<small>${odpowiedz(x, id)}</small>`}</span>`; }).join('')}` : ''}</div>`; };
    return `<div class="wp-cechy"><span>🔬 Punkty na turę <b class="zielony">+${l1(pkt)}</b></span><span>Zebrane <b>${l1(B.p)}</b></span><span>Znasz <b>${B.zn.length}</b> z 24</span></div>
      <div class="na-badanie">${co ? `<span>Teraz: <b>${esc(co.T.nazwa)}</b></span>${pasek(B.p / k * 100, 'go-dobry')}<b>${l1(Math.min(B.p, k))} / ${k}</b><small class="wyciszony">${t(M.turyBadan(s, ja, B.co))}</small>` : '<b class="zloty">Naukowcy czekają na zadanie. Wybierz technologię.</b>'}</div>
      ${szczegoly()}
      <div class="na-drzewko">${Object.values(D).map(X => `<div class="na-galaz"><h3>${X.ikona} ${esc(X.nazwa)}</h3>${X.l.map((T, i) => { const zna = M.znaTech(s, ja, T.id), b = M.bladTech(s, ja, T.id), stan = zna ? 'znana' : B.co === T.id ? 'badana' : b ? 'dalej' : 'mozna';
        return `<button class="na-tech ${stan} ${wybrana === T.id ? 'wybrany' : ''}" data-tech="${T.id}" aria-pressed="${wybrana === T.id}"><b>${zna ? '✓ ' : B.co === T.id ? '🔬 ' : ''}${esc(T.nazwa)}</b><small>${zna ? '' : `${M.kosztTech(s, ja, T.id)} pkt · `}${M.opisSkutkow(T.mod).map(x => esc(x.t)).join(', ')}${T.oczy ? `, ${esc(M.oczyTyp(s).nazwa.toLowerCase())}` : ''}</small></button>`; }).join('')}</div>`).join('')}</div>`;
  }, po: o => o.querySelectorAll('[data-tech]').forEach(b => b.onclick = () => { wybrana = wybrana === b.dataset.tech ? null : b.dataset.tech; WO.nauka(); }) });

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
  WO.licznikNauki = () => { const B = M.badania(UI.stan, UI.ja); return B && !B.co && M.dostepneTech(UI.stan, UI.ja).length ? '!' : 0; };
  WO.naukaPanel = kto => { const B = M.badania(UI.stan, kto); if (!B || kto !== UI.ja) return ''; const x = B.co && M.technologia(UI.stan, B.co); return `<span>Badania</span><span>${x ? `${esc(x.T.nazwa)} <small class="wyciszony">${t(M.turyBadan(UI.stan, kto, B.co))}</small>` : '<span class="czerwony">brak zadania</span>'}</span>`; };
});
