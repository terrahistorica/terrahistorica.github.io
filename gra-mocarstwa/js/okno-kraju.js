// ============================================================================
//  MOCARSTWA – okno „Kraj”: przegląd (ustrój, żądania rządu, grupy społeczne), ustawy, ministrowie, podatki i budżet, wybory
//  Zasady: js/kraj.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, okno, temat, esc, narod, kasa, ikona, tury } = WO.P, K = M.ZASADY.kraj, json = WO.pom.json;
  const t = d => `${d} ${tury(d)}`, pr = x => M.liczba(x, x % 1 ? 1 : 0) + '%';
  const zak = WO.zakladkiKraju = [];
  let teraz = 'przeglad';
  const skutki = mod => M.opisSkutkow(mod).map(x => `<span class="${x.dobry ? 'dobry' : 'zly'}">${esc(x.t)}</span>`).join('');
  const nastroje = (gr, zNazwa) => Object.entries(gr || {}).filter(([, v]) => v).map(([g, v]) => `<span class="${v > 0 ? 'dobry' : 'zly'}" title="${esc(M.GRUPY[g].nazwa)}">${M.GRUPY[g].ikona} ${zNazwa ? M.GRUPY[g].nazwa.toLowerCase() + ' ' : ''}${v > 0 ? '+' : '−'}${Math.abs(v)}</span>`).join('');
  const zmiany = (x, zNazwa) => `<span class="kr-skutki">${skutki(x.mod)}${nastroje(x.gr, zNazwa)}</span>`;
  WO.skutkiKraju = skutki;
  const partia = p => `<i class="kr-partia" style="background:${M.PARTIE[p].kolor}"></i>${esc(M.PARTIE[p].nazwa)}`;
  const przycisk = (a, tresc, blad, klasa = '') => `<button class="maly ${klasa}" data-wp='${json(Object.assign({ typ: 'kraj' }, a))}' ${blad ? 'disabled' : ''} title="${esc(blad || '')}">${tresc}</button>`;

  // ---- Przegląd ----
  zak.push({ id: 'przeglad', nazwa: 'Przegląd', licznik: () => (narod(UI.ja).kr.zad ? 1 : 0), html: () => {
    const s = UI.stan, ja = UI.ja, N = narod(ja), kr = N.kr, cel = 50 + 5 * M.celStabilnosci(s, ja).cel, r = M.ryzykoPrzewrotu(s, ja), S = M.PARTIE[kr.rz ? kr.rz.p : 'kons'];
    const zad = kr.zad ? `<div class="wp-zdarzenie kr-zadanie"><span class="wp-ikona">📋</span><span><b>${esc(M.PARTIE[kr.rz.p].nazwa)} żąda</b><small class="${kr.zad.do - s.runda <= 1 ? 'czerwony' : ''}">zostało ${t(kr.zad.do - s.runda + 1)}</small></span>
      <span class="kr-lista">${kr.zad.w.map(x => { const ok = M.spelnione(s, ja, x); return `<span class="zad-czesc ${ok ? 'ok' : ''}">${ok ? '✔' : '○'} ${esc(M.opisZadaniaRzadu(s, ja, x))}</span>`; }).join('')}</span></div>` : '';
    const grupa = g => { const G = M.GRUPY[g], v = kr.gr[g], c = M.celGrupy(s, ja, g), d = Math.round(c - v), pow = M.powodyGrupy(s, ja, g).sort((a, b) => a.v - b.v);
      return `<div class="kr-grupa ${v < K.grupy.nisko ? 'zla' : v > K.grupy.wysoko ? 'dobra' : ''}"><div class="kr-gora"><b>${G.ikona} ${esc(G.nazwa)}</b><span><b>${Math.round(v)}</b>${Math.abs(d) >= 1 ? ` <span class="${d > 0 ? 'zielony' : 'czerwony'}">→ ${Math.round(c)}</span>` : ''}</span></div>
        <span class="kr-pasek"><span style="width:${v}%"></span><i style="left:${K.grupy.nisko}%"></i><i style="left:${K.grupy.wysoko}%"></i></span>
        <span class="kr-skutki">${pow.map(x => `<span class="${x.v > 0 ? 'dobry' : 'zly'}">${esc(x.opis)} ${x.v > 0 ? '+' : '−'}${Math.abs(x.v)}</span>`).join('')}</span>
        ${przycisk({ co: 'gest', g }, `🤝 Spotkanie +${K.grupy.gest.ile} <small>${kasa(M.cenaGestu(s, ja))}</small>`, kr.gest === s.runda ? 'Jedno spotkanie na turę' : N.skarb < M.cenaGestu(s, ja) ? 'Za mało pieniędzy' : '')}</div>`; };
    return `<div class="wp-cechy"><span>${M.USTROJE[kr.u].ikona} <b>${esc(M.USTROJE[kr.u].nazwa)}</b></span>
        ${kr.wyb ? `<span>Rządzi: <b>${partia(kr.rz ? kr.rz.p : 'kons')}</b></span><span>🗳️ Wybory za <b>${t(kr.wyb - s.runda)}</b></span>` : `<span class="${r > 0 ? 'czerwony' : ''}">💥 Ryzyko przewrotu <b>${Math.round(r * 100)}%</b> na turę</span>`}
        <span>Poparcie <b>${pr(Math.round(M.poparcieProc(N) * 10) / 10)}</b> → <b class="${cel >= M.poparcieProc(N) ? 'zielony' : 'czerwony'}">${pr(Math.round(cel * 10) / 10)}</b></span>
        ${N.wyk ? `<span>🎓 Wykształcenie: PKB <b class="zielony">+${M.liczba(N.wyk * 100, 1)}%</b></span>` : ''}</div>
      ${zad}
      <h3 class="sekcja">Grupy społeczne</h3><div class="kr-grupy">${Object.keys(M.GRUPY).map(grupa).join('')}</div>
      <h3 class="sekcja">Skąd biorą się zmiany</h3><div class="kr-skladniki">${M.skladnikiKraju(s, ja).filter(x => Object.keys(x.mod).length).map(x => `<div><span>${esc(x.co)}</span><span class="kr-skutki">${skutki(x.mod)}</span></div>`).join('') || '<span class="wyciszony">Brak.</span>'}
        <div class="kr-razem"><span>Razem</span><span class="kr-skutki">${skutki(N.mod) || '<span>bez zmian</span>'}</span></div></div>`;
  } });

  // ---- Ustawy ----
  zak.push({ id: 'ustawy', nazwa: 'Ustawy', html: () => {
    const s = UI.stan, ja = UI.ja, kr = narod(ja).kr, zada = new Set(kr.zad ? kr.zad.w.filter(x => x.t === 'ustawa').map(x => x.id) : []);
    const karta = id => { const U = M.USTAWY[id], dz = kr.ust.find(u => u.id === id), b = dz ? M.bladUchylenia(s, ja, id) : M.bladUstawy(s, ja, id);
      return `<div class="kr-karta ${dz ? 'dziala' : ''} ${b && !dz ? 'slaba' : ''}"><b>${U.ikona} ${esc(U.nazwa)}${zada.has(id) ? ' <span class="znacznik wojna">żądanie</span>' : ''}</b>${zmiany(U)}
        ${(U.nie || []).length ? `<small class="wyciszony">Wyklucza się z: ${U.nie.map(x => esc(M.USTAWY[x].nazwa)).join(', ')}</small>` : ''}
        ${dz ? przycisk({ co: 'uchyl', id }, `Uchyl <small>${kasa(M.cenaUstawy(s, ja, true))}</small>`, b) : przycisk({ co: 'ustawa', id }, `Uchwal <small>${kasa(M.cenaUstawy(s, ja))}</small>`, b, 'glowny')}${b ? `<small class="wp-powod">${esc(b)}</small>` : ''}</div>`; };
    const moje = kr.ust.map(u => u.id), waga = id => (zada.has(id) ? 0 : (M.USTAWY[id].ustroj && !M.USTAWY[id].ustroj.includes(kr.u)) ? 3 : (M.USTAWY[id].nie || []).some(x => moje.includes(x)) ? 2 : 1), poKolei = l => l.map(id => [waga(id), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);   // najpierw żądane, na końcu te, których teraz nie można mieć
    return `<h3 class="sekcja">Działające ${moje.length} z ${M.limitUstaw(s, ja)} <small class="wyciszony">w tej turze zmian: ${M.limitZmianUstaw(s, ja) - M.zostaloUstaw(s, ja)} z ${M.limitZmianUstaw(s, ja)}</small></h3><div class="kr-karty">${moje.map(karta).join('')}${Array.from({ length: K.ustawy.max - moje.length }, () => '<div class="kr-karta pusta">Wolne miejsce</div>').join('')}</div>
      ${M.GRUPY_USTAW.map(([nazwa, l]) => { const w = poKolei(l.filter(id => !moje.includes(id))); return w.length ? `<h3 class="sekcja">${nazwa}</h3><div class="kr-karty">${w.map(karta).join('')}</div>` : ''; }).join('')}`;
  } });

  // ---- Ministrowie ----
  zak.push({ id: 'ministrowie', nazwa: 'Ministrowie', html: () => {
    const s = UI.stan, ja = UI.ja, N = narod(ja), kr = N.kr;
    const zestawy = `<h3 class="sekcja">🎁 Gotowe zestawy</h3><div class="kr-karty">${Object.entries(M.PAKIETY_MINISTROW).map(([id, X]) => { const P = M.pakietMinistrow(s, ja, id), gotowy = !P.nowi.length;
      return `<div class="kr-karta ${gotowy ? 'dziala' : ''}"><b>${X.ikona} ${esc(X.nazwa)}</b>${zmiany(P, true)}${przycisk({ co: 'pakietMin', id }, gotowy ? 'Ten rząd już pracuje' : `Powołaj ${P.nowi.length} z 6 <small>${kasa(P.cena)}</small>`, gotowy ? 'Ten rząd już pracuje' : N.skarb < P.cena ? 'Za mało pieniędzy' : '', 'glowny')}</div>`; }).join('')}</div>`;
    return zestawy + Object.entries(M.RESORTY).map(([r, R]) => { const m = kr.min[r];
      return `<h3 class="sekcja">${R.ikona} ${esc(R.nazwa)}</h3><div class="kr-karty">
        <div class="kr-karta ${m ? 'dziala' : 'pusta'}">${m ? `<b>${esc(M.nazwaMinistra(r, m))}</b>${zmiany({ mod: M.skutkiMinistra(r, m), gr: R.zawody[m.z].gr })}${przycisk({ co: 'dymisja', r }, 'Odwołaj')}` : 'Wolne stanowisko'}</div>
        ${(kr.kand[r] || []).map((k, i) => { const c = M.cenaMinistra(s, ja, r, k); return `<div class="kr-karta"><b>${esc(M.nazwaMinistra(r, k))}</b>${zmiany({ mod: M.skutkiMinistra(r, k), gr: R.zawody[k.z].gr })}${przycisk({ co: 'minister', r, i }, `Powołaj <small>${kasa(c)}</small>`, N.skarb < c ? 'Za mało pieniędzy' : '', 'glowny')}</div>`; }).join('')}</div>`; }).join('')
      + `<div class="opis">Nowi kandydaci: za ${t(K.ministrowie.co - (s.runda - 1) % K.ministrowie.co)}.</div>`;
  } });

  // ---- Podatki i budżet ----
  zak.push({ id: 'budzet', nazwa: 'Podatki i budżet', html: () => {
    const s = UI.stan, ja = UI.ja, kr = narod(ja).kr, p = M.podatki(s, ja);
    const wiersz = (nazwa, ik, co, lista, nazwy, wybrany, akcja) => { const cz = M.czekaBudzet(s, ja, co);
      return `<h3 class="sekcja">${ik} ${nazwa}${cz ? ` <small class="wyciszony">zmiana za ${t(cz)}</small>` : ''}</h3><div class="kr-poziomy">${lista.map((x, i) => `<button class="${i === wybrany ? 'wybrany' : ''}" data-wp='${json(Object.assign({ typ: 'kraj' }, akcja, { p: i }))}' ${i === wybrany || cz ? 'disabled' : ''} aria-pressed="${i === wybrany}"><b>${nazwy[i]}</b>${zmiany(x)}</button>`).join('')}</div>`; };
    const B = ['Mało', 'Zwykle', 'Dużo'];
    return `<div class="wp-cechy"><span>Podatki na turę <b>${kasa(p.brutto)}</b></span>${p.panstwo >= 1 ? `<span>Koszty państwa <b>−${kasa(p.panstwo)}</b></span>` : ''}<span>Do skarbca <b>${kasa(p.netto)}</b></span></div>
      ${wiersz('Podatki', '🧾', 'p', K.podatki, ['Niskie', 'Zwykłe', 'Wysokie'], kr.p, { co: 'podatki' })}
      ${wiersz('Wojsko', '🎖️', 'woj', K.budzet.woj, B, kr.b.woj, { co: 'budzet', dz: 'woj' })}
      ${wiersz('Nauka', '🎓', 'nau', K.budzet.nau, B, kr.b.nau, { co: 'budzet', dz: 'nau' })}
      ${wiersz('Ludzie', '👪', 'lud', K.budzet.lud, B, kr.b.lud, { co: 'budzet', dz: 'lud' })}`;
  } });

  // ---- Wybory ----
  zak.push({ id: 'wybory', nazwa: 'Wybory', ukryta: () => !narod(UI.ja).kr.wyb, html: () => {
    const s = UI.stan, ja = UI.ja, kr = narod(ja).kr, so = M.sondazKraju(s, ja), C = K.wybory.kampania, b = M.bladKampanii(s, ja), P = kr.rz && M.PARTIE[kr.rz.p];
    const paski = (w, dop) => `<div class="kr-sondaz">${Object.keys(w).sort((x, y) => w[y] - w[x]).map(p => `<div><span>${partia(p)}${p === 'kons' ? ' <small class="wyciszony">ty</small>' : ''}</span><span class="kr-slup"><span style="width:${Math.min(100, w[p] * 1.6)}%;background:${M.PARTIE[p].kolor}"></span></span><b>${pr(w[p])}</b></div>`).join('')}</div>${dop || ''}`;
    return `<div class="wp-cechy"><span>🗳️ Wybory za <b>${t(kr.wyb - s.runda)}</b> (tura ${kr.wyb})</span><span>Rządzi: <b>${partia(kr.rz ? kr.rz.p : 'kons')}</b></span></div>
      <h3 class="sekcja">Sondaż <small class="wyciszony">błąd do ±${K.wybory.blad} pkt</small></h3>${paski(so)}
      <div class="rzad" style="margin-top:8px">${przycisk({ co: 'kampania' }, `📣 Kampania +${C.ile} pkt <small>${kasa(M.cenaKampanii(s, ja))} · ${kr.camp} / ${C.max}</small>`, b, 'glowny')}${b ? `<small class="wyciszony">${esc(b)}</small>` : ''}</div>
      ${P ? `<h3 class="sekcja">Rządy: ${esc(P.nazwa)}</h3>${zmiany(P)}` : ''}
      ${kr.wynik ? `<h3 class="sekcja">Ostatnie wybory (tura ${kr.wynik.r})</h3>${paski(kr.wynik.w)}` : ''}`;
  } });

  WO.krajOkno = function (z) {
    if (z) teraz = z;
    if (!narod(UI.ja).kr) return;
    const widoczne = zak.filter(x => !(x.ukryta && x.ukryta())), Zk = widoczne.find(x => x.id === teraz) || widoczne[0];
    const o = okno(`<h2>${ikona('kraj')} Kraj ${temat({ ustawy: 'ustawy', ministrowie: 'ustawy', budzet: 'budzet', wybory: 'wyboryKraj', policja: 'tajnaPolicja' }[Zk.id] || 'kraj')}</h2>
      <div class="zakladki wp-zakladki">${widoczne.map(x => { const l = x.licznik ? x.licznik() : 0; return `<button data-krzak="${x.id}" class="${x === Zk ? 'aktywna' : ''}">${x.nazwa}${l ? ` <b class="wp-ile">${l}</b>` : ''}</button>`; }).join('')}${M.KIERUNKI && !UI.stan.misja && !UI.stan.org ? `<button data-kierunek>🧭 Kierunek${M.kierunekDoWyboru(UI.stan, UI.ja) !== null ? ' <b class="wp-ile">!</b>' : ''}</button>` : ''}</div>
      ${Zk.html()}`, { klasa: 'szerokie wp-okno kr-okno' });
    if (Zk.po) Zk.po(o);
    WO.obsluz(o, () => WO.krajOkno()); { const kp = o.querySelector('[data-kierunek]'); if (kp) kp.onclick = () => WO.kierunekPanstwa(); }
    o.querySelectorAll('[data-krzak]').forEach(b => b.onclick = () => WO.krajOkno(b.dataset.krzak));
  };
  // liczba na przycisku: żądanie rządu
  WO.licznikKraju = () => { const kr = narod(UI.ja).kr; return kr && kr.zad ? kr.zad.w.filter(x => !M.spelnione(UI.stan, UI.ja, x)).length : 0; };
  // wiersze w panelu państwa (swoim i cudzym)
  WO.krajPanel = kto => {
    const kr = M.kraj(UI.stan, kto); if (!kr) return '';
    return `<span>Ustrój</span><span>${M.USTROJE[kr.u].ikona} ${esc(M.USTROJE[kr.u].nazwa)}</span>${kr.wyb ? `<span>Rządzi</span><span>${partia(kr.rz ? kr.rz.p : 'kons')}</span>` : ''}
      ${kr.ust.length ? `<span>Ustawy</span><span>${kr.ust.map(u => `<span title="${esc(M.opisSkutkow(M.USTAWY[u.id].mod).map(x => x.t).join(', '))}">${esc(M.USTAWY[u.id].nazwa)}</span>`).join(', ')}</span>` : ''}`;
  };
});
