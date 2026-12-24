// ============================================================================
//  MOCARSTWA – ekran gry organizacją (firma, kartel, bank…): mapa regionów, ludzie, działania, rywale, raport tury
//  Zasady: js/organizacja.js, kampanie: js/org-*.js. Zapis: ZAPIS = { stan, kopia } (kopia = początek rozdziału, do powtórki).
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const { M, UI, okno, temat, esc, tury, komunikat, zamknijOkno } = WO.P, ZAPIS = 'gra-mocarstwa-organizacja', ZNAK = ['', '🥉', '🥈', '🥇'];
  const O = { o: null, kopia: null, zak: 'region', reg: '', kto: '', cel: {} }; let el = null;
  const D = () => M.orgDef(O.o), kasa = x => M.orgKasa(x), proc = x => M.liczba(x, x < 10 ? 1 : 0) + '%', lt = (x, d = 1) => M.liczba(x, d);
  const zapisz = () => { try { localStorage.setItem(ZAPIS, JSON.stringify({ stan: O.o, kopia: O.kopia })); } catch (e) { /* bez pamięci przeglądarki gra działa dalej */ } };
  const wczytaj = () => { try { const x = JSON.parse(localStorage.getItem(ZAPIS) || 'null'); return x && x.stan && M.ORG[x.stan.id] ? x : null; } catch (e) { return null; } };
  const usun = () => { try { localStorage.removeItem(ZAPIS); } catch (e) { /* nic */ } };
  WO.zapisOrganizacji = () => { const x = wczytaj(); return x ? { nazwa: M.ORG[x.stan.id].nazwa, ikona: M.ORG[x.stan.id].ikona, nr: x.stan.nr } : null; };
  WO.nowaOrganizacja = (id, n, poz) => { O.o = M.nowaOrg({ id, n, poz, ziarno: Date.now() % 1e9 }); O.kopia = JSON.stringify(O.o); wejdz(true); };
  WO.wznowOrganizacje = () => { const x = wczytaj(); if (!x) return false; O.o = x.stan; O.kopia = x.kopia; wejdz(false); return true; };

  function wejdz(nowy) {
    UI.faza = 'organizacja'; zamknijOkno(); O.reg = Object.keys(O.o.reg).sort((a, b) => M.orgPomoc.udz(O.o, b) - M.orgPomoc.udz(O.o, a))[0]; O.zak = 'region'; O.kto = ''; O.cel = {};
    if (!el) { el = document.createElement('div'); el.id = 'org'; el.addEventListener('click', klik); document.body.appendChild(el); }
    el.hidden = false; el.style.setProperty('--org', D().kolor || '#3f8efc'); zapisz(); rysuj(); if (nowy) cel(dalej); else dalej();
  }
  const wyjdz = () => { el.hidden = true; el.innerHTML = ''; WO.P.menuStart(); };
  // kolejka okien: wynik rozdziału albo scena czekająca na decyzję
  function dalej() { if (O.o.wynik) return koniec(); if (M.orgScena(O.o)) return scena(); zamknijOkno(); }
  function ruch(a) {
    const r = M.orgRuch(O.o, a); if (!r.ok) { komunikat(r.blad, 'blad'); return r; }
    if (O.kto && !M.orgWolni(O.o).some(L => L.id === O.kto)) O.kto = '';
    zapisz(); rysuj(); return r;
  }

  // ---- Okna: cel, scena, koniec rozdziału ----------------------------------------------------------------------------------------------------
  const czesci = o => M.orgCzesci(o).map(c => { const p = c.ok ? (c.pas === undefined ? 1 : c.pas) : c.pas !== undefined ? c.pas : c.p !== undefined ? c.p : c.cel ? c.jest / c.cel : 0; return `<div class="mi-czesc ${c.zle || (c.pas !== undefined && !c.ok) ? 'zle' : c.ok ? 'dobrze' : ''}"><span>${c.ok ? '✔ ' : ''}${esc(c.opis)}</span><b>${esc(c.t)}</b><span class="zw-pasek"><span style="width:${Math.max(0, Math.min(100, p * 100))}%"></span></span></div>`; }).join('');
  const txt = (x, ...a) => (typeof x === 'function' ? x(...a) : x);
  function cel(po) {
    const o = O.o, R = M.orgRozdzial(o), K = M.KAMPANIE[o.id], pw = M.orgPowtorek(o);
    const w = okno(`<div class="mi-scena"><div class="mi-obraz">${D().ikona}</div><h2>${esc(R.nazwa)}</h2><p>${esc(K.nazwa)} · rozdział ${o.nr} z ${K.rozdzialy.length}</p></div>
      <div class="mi-cel"><div><small>Cel</small><b>${esc(txt(R.cel, o.poz))}</b></div><div><small>Czas</small><b>${M.orgZostalo(o)} ${tury(M.orgZostalo(o))}</b></div><div><small>Poziom</small><b>${esc(M.ZASADY.misje.poziomy[o.poz].nazwa)}</b></div><div><small>Powtórki</small><b>${pw === Infinity ? 'bez limitu' : pw}</b></div><div class="mi-szeroko"><small>Trudność</small><span>${esc(R.trudne || '')}</span></div></div>
      <div class="mi-czesci">${czesci(o)}</div>
      <div class="mi-medale">${(R.medale || M.MISJE[`${o.id}-${o.nr}`].medale).map((t, i) => `<div><span>${ZNAK[i + 1]}</span><span>${esc(t)}</span></div>`).join('')}</div>
      <div class="stopka">${temat('organizacja')}<button class="glowny" id="org-ok">${po ? 'Zaczynamy ▶' : 'Zamknij'}</button></div>`, { klasa: 'srednie', zamykalne: !po });
    w.querySelector('#org-ok').onclick = () => { zamknijOkno(); if (po) po(); };
  }
  function scena() {
    const S = M.orgScena(O.o), w = okno(`<div class="mi-scena"><div class="mi-obraz">${S.ikona}</div><h2>${esc(S.t)}</h2><p>${esc(S.tekst)}</p></div>
      <div class="mi-opcje org-opcje">${S.o.map(x => `<button data-i="${x.i}" ${x.blad ? 'disabled' : ''}><b>${esc(x.t)}</b><span class="org-skutki">${x.sk.map(k => `<span class="${k.dobry ? 'dobrze' : 'zle'}">${esc(k.t)}</span>`).join('')}${x.op ? `<span>${esc(x.op)}</span>` : ''}${x.blad ? `<span class="zle">${esc(x.blad)}</span>` : ''}</span></button>`).join('')}</div>`, { klasa: 'srednie', zamykalne: false });
    w.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
      const r = ruch({ typ: 'scena', i: +b.dataset.i }); if (!r.ok) return;
      const v = okno(`<div class="mi-scena"><div class="mi-obraz">${S.ikona}</div><h2>${esc(S.t)}</h2><p>${esc(r.tekst)}</p></div><div class="stopka"><button class="glowny" id="org-ok">Dalej ▶</button></div>`, { klasa: 'waskie', zamykalne: false });
      v.querySelector('#org-ok').onclick = dalej;
    });
  }
  function koniec() {
    const o = O.o, W = o.wynik, K = M.KAMPANIE[o.id], R = M.orgRozdzial(o), nast = M.orgJestNastepny(o), pw = M.orgPowtorek(o), ost = W.wygrana && !nast;
    const nowy = W.wygrana && !W.zapis && WO.zapiszMedal(`${o.id}-${o.nr}`, o.poz, W.medal); if (!W.zapis) { W.zapis = 1; zapisz(); }
    const med = o.medale.slice(0, o.nr - 1).concat(W.medal || 0), powt = pw > 0 && (!W.wygrana || W.medal < 3);
    const w = okno(`<div class="mi-scena"><div class="mi-obraz">${W.wygrana ? ZNAK[W.medal] : '🏳️'}</div><h2>${esc(ost ? `${K.nazwa}: koniec` : R.nazwa)}</h2><p>${esc(W.tekst)}${ost && D().epilog ? ' ' + esc(D().epilog(o)) : ''}</p>${nowy ? '<p class="mi-nowy">Nowy najlepszy medal</p>' : ''}</div>
      <div class="mi-czesci">${czesci(o)}</div><p class="mi-kropki org-srodek">${K.rozdzialy.map((r, i) => `<span class="${med[i] ? 'jest' : ''}">${med[i] ? ZNAK[med[i]] : '○'}</span>`).join('')}</p>
      <div class="stopka"><button id="org-lista">📖 Kampanie</button>${powt ? `<button id="org-powt" class="${W.wygrana ? '' : 'glowny'}">🔁 Powtórz rozdział${pw === Infinity ? '' : ` (${pw})`}</button>` : ''}${nast ? `<button id="org-dalej" class="glowny">Rozdział ${o.nr + 1} ▶</button>` : ''}</div>`, { klasa: 'srednie', zamykalne: false });
    w.querySelector('#org-lista').onclick = () => { if (!nast && !powt) usun(); el.hidden = true; el.innerHTML = ''; WO.kampanie(WO.P.menuStart); };
    const p = w.querySelector('#org-powt'), d = w.querySelector('#org-dalej');
    if (p) p.onclick = () => { const n = M.orgPowtorz(JSON.parse(O.kopia), o.powt); if (n) { O.o = n; wejdz(true); } };
    if (d) d.onclick = () => { M.orgNastepny(o); O.kopia = JSON.stringify(o); wejdz(true); };
  }

  // ---- Mapa -----------------------------------------------------------------------------------------------------------------------------------------------
  const kolor = k => (k === 'ja' ? D().kolor : (D().rywale[k] || {}).kolor) || '#7b8b99';
  function mapa() {
    const o = O.o, X = window.MAPY_ORGANIZACJI[D().mapa], H = M.orgPomoc;
    return `<svg viewBox="0 0 ${X.w} ${X.h}" class="org-mapa ${D().mapa === 'swiat' ? 'swiat' : ''}" role="img" aria-label="Mapa regionów">${X.obce ? `<defs><filter id="org-rozmycie"><feGaussianBlur stdDeviation="26"/></filter><mask id="org-maska"><rect x="52" y="52" width="${X.w - 104}" height="${X.h - 104}" fill="#fff" filter="url(#org-rozmycie)"/></mask></defs><path class="obce" mask="url(#org-maska)" d="${X.obce}"/>` : ''}
      ${Object.entries(X.r).map(([r, k]) => { const p = H.pan(o, r), u = p ? H.udz(o, r, p) : 0; return `<path data-reg="${r}" class="reg ${r === O.reg ? 'wybrany' : ''}" d="${k.d}" fill="${p ? kolor(p) : '#50606c'}" fill-opacity="${p ? (0.28 + u / 160).toFixed(2) : 0.5}"><title>${esc(D().regiony[r].n)}</title></path>`; }).join('')}
      ${Object.entries(X.r).map(([r, k]) => { const ja = H.udz(o, r), ob = Object.entries(o.reg[r].ob).filter(([, i]) => i).map(([b]) => D().ob[b].i).join(''), zn = D().znak ? D().znak(o, r) || '' : ''; return `<g class="podpis" transform="translate(${k.x},${k.y})"><text class="naz">${esc(D().regiony[r].kr || D().regiony[r].n)}</text><text y="17" class="${ja ? 'ja' : 'zero'}">${ja ? proc(ja) : '–'}${zn ? ' ' + zn : ''}</text>${ob ? `<text y="33" class="ob">${ob}</text>` : ''}</g>`; }).join('')}</svg>`;
  }

  // ---- Panel: zakładki --------------------------------------------------------------------------------------------------------------------------------------
  const pasek = (t, v, maks = 100, zly, d) => `<div class="org-pasek ${zly ? 'zly' : ''}"><span>${esc(t)}</span><span class="zw-pasek"><span style="width:${Math.max(0, Math.min(100, v / maks * 100))}%"></span></span><b>${d === undefined ? Math.round(v) : d}</b></div>`;
  const gwiazdki = L => '★'.repeat(Math.floor(L.um)) + '☆'.repeat(5 - Math.floor(L.um));
  function dzialanie(id, c) {
    const o = O.o, A = D().akcje[id]; if (A.ukryte && A.ukryte(o)) return '';
    let L = M.orgKto(o, id, O.kto) || M.orgKto(o, id); const b = M.orgBlad(o, id, c, L ? L.id : undefined), p = M.orgSzansa(o, id, c, L), u = M.orgUwaga(o, id, c, L), k = M.orgKoszt(o, id, c, L);
    return `<button class="org-akcja" data-akcja="${id}" data-cel="${esc(c)}" data-kto="${L ? L.id : ''}" ${b ? 'disabled' : ''}><span class="ik">${A.i}</span><span><b>${esc(txt(A.n, o))}</b><small>${esc(txt(A.op, o, c))}</small><small class="org-koszt">${b ? `<span class="zle">${esc(b)}</span>` : `<span>${k ? kasa(k) : 'bez kosztów'}</span>${p < 1 ? `<span>szansa ${Math.round(p * 100)}%</span>` : ''}${u ? `<span class="${u > 0 ? 'zle' : 'dobrze'}">${esc(D().slowa.uwagaKr || 'uwaga')} ${u > 0 ? '+' : '−'}${lt(Math.abs(u))}</span>` : ''}${L ? `<span>${esc(L.im)}</span>` : ''}`}</small></span></button>`;
  }
  const akcje = f => Object.entries(D().akcje).filter(([, A]) => f(A));
  const siatka = h => (h ? `<div class="org-akcje">${h}</div>` : '');
  const PANEL = {
    region() {
      const o = O.o, r = O.reg, X = D().regiony[r], H = M.orgPomoc, l = Object.entries(o.reg[r].u).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]), wolne = Math.max(0, 100 - H.suma(o, r)), T = (D().typy || {})[X.typ];
      const bud = Object.entries(D().ob).filter(([b, B]) => !(B.gdzie && B.gdzie(o, r) && !o.reg[r].ob[b])).map(([b, B]) => { const jest = o.reg[r].ob[b] || 0, bl = M.orgBladBudowy(o, b, r); return `<button class="org-akcja" data-buduj="${b}" ${bl ? 'disabled' : ''}><span class="ik">${B.i}</span><span><b>${esc(B.n)}${jest > 1 ? ` ×${jest}` : ''}</b><small>${esc(B.op)}</small><small class="org-koszt">${bl ? `<span class="${jest ? 'dobrze' : 'zle'}">${esc(bl)}</span>` : `<span>${kasa(M.orgKosztBudowy(o, b, r))}</span>${B.utrz ? `<span>utrzymanie ${kasa(B.utrz)}</span>` : ''}`}</small></span></button>`; }).join('');
      return `<h3>${T ? T.i + ' ' : ''}${esc(X.n)}</h3><div class="org-fakty"><span>Wartość <b>${kasa(X.w * (D().dochodReg === undefined ? 1 : D().dochodReg))}</b></span><span>Trudność <b>${X.t} z 5</b></span>${T ? `<span>${esc(T.n)}</span>` : ''}${D().opisRegionu ? D().opisRegionu(o, r).map(x => `<span>${esc(x[0])} <b>${esc(x[1])}</b></span>`).join('') : ''}</div>
        <div class="org-stos">${l.map(([k, v]) => `<span style="width:${v}%;background:${kolor(k)}" title="${esc(k === 'ja' ? 'Ty' : D().rywale[k].n)}"></span>`).join('')}</div>
        <div class="org-legenda">${l.map(([k, v]) => `<span><i style="background:${kolor(k)}"></i>${esc(k === 'ja' ? 'Ty' : D().rywale[k].n)} <b>${proc(v)}</b></span>`).join('')}${wolne >= 1 ? `<span><i></i>${esc(D().slowa.wolne || 'wolne')} <b>${proc(wolne)}</b></span>` : ''}</div>
        ${siatka(akcje(A => A.cel === 'reg').map(([id]) => dzialanie(id, r)).join(''))}${bud ? `<h4>Budowa</h4>${siatka(bud)}` : ''}`;
    },
    dzialania() {
      const o = O.o, wl = akcje(A => !['reg', 'ryw', 'inst', 'kto', 'bez'].includes(A.cel)).filter(([, A]) => !(A.ukryte && A.ukryte(o)));
      return siatka(akcje(A => A.cel === 'bez').map(([id]) => dzialanie(id, '')).join('')) + wl.map(([id, A]) => { const l = M.orgCele(o, id), c = l.includes(O.cel[id]) ? O.cel[id] : l[0]; return `<h4>${esc(txt(A.n, o))}</h4>${l.length > 1 ? `<div class="org-wybor">${l.map(x => `<button data-cele="${id}" data-c="${esc(x)}" class="${x === c ? 'wybrany' : ''}">${esc(A.nc(o, x))}</button>`).join('')}</div>` : ''}${l.length ? siatka(dzialanie(id, c)) : `<p class="wyciszony">${esc(A.pusto || 'Brak celów.')}</p>`}`; }).join('');
    },
    ludzie() {
      const o = O.o, R = D().role, kto = akcje(A => A.cel === 'kto'), osoba = (L, h) => `<div class="org-osoba"><div><b>${esc(L.im)}</b><small>${L.rola === 'szef' ? '👑 Szefostwo' : `${R[L.rola].i} ${esc(R[L.rola].n)}`} · <span class="org-gw">${gwiazdki(L)}</span></small>${L.cecha ? `<small>${esc(M.ORG_CECHY[L.cecha].n)}: ${esc(M.ORG_CECHY[L.cecha].op)}</small>` : ''}</div>${h}</div>`;
      return `<h3>${esc(D().slowa.ludzie || 'Ludzie')} <small>${o.ludzie.length} z ${M.orgMiejsca(o)}</small></h3>${o.ludzie.map(L => osoba(L, L.rola === 'szef' ? '' : `<div class="org-prawo"><small class="${L.loj < 35 ? 'zle' : ''}">lojalność ${L.loj} · płaca ${kasa(L.pl)}${L.do > o.tura ? ` · ${esc(L.pow || 'poza pracą')} (${L.do - o.tura})` : ''}</small><span><button class="maly" data-premia="${L.id}" ${L.loj >= 100 || M.orgKosztPremii(o, L) > o.kasa ? 'disabled' : ''}>Premia ${kasa(M.orgKosztPremii(o, L))}</button> <button class="maly" data-zwolnij="${L.id}">Zwolnij</button></span></div>`) + (kto.length ? siatka(kto.map(([id, A]) => (A.blad && M.orgBlad(o, id, L.id) === '' ? '' : dzialanie(id, L.id))).join('')) : '')).join('')}
        <h4>Do zatrudnienia</h4>${o.kand.length ? o.kand.map(L => osoba(L, `<div class="org-prawo"><small>płaca ${kasa(L.pl)}</small><button class="maly" data-zatrudnij="${L.id}" ${M.orgKosztNajmu(o, L) > o.kasa || o.ludzie.length >= M.orgMiejsca(o) ? 'disabled' : ''}>Zatrudnij ${kasa(M.orgKosztNajmu(o, L))}</button></div>`)).join('') : '<p class="wyciszony">Nowe osoby zgłoszą się w następnych turach.</p>'}`;
    },
    rozwoj() {
      const o = O.o; return siatka(Object.entries(D().ul).map(([id, U]) => { const b = M.orgBladRozwoju(o, id), jest = o.ul.includes(id); return `<button class="org-akcja ${jest ? 'jest' : ''}" data-rozwoj="${id}" ${b ? 'disabled' : ''}><span class="ik">${U.i}</span><span><b>${esc(U.n)}</b><small>${esc(U.op)}</small><small class="org-koszt">${b ? `<span class="${jest ? 'dobrze' : 'zle'}">${esc(b)}</span>` : `<span>${kasa(M.orgKosztRozwoju(o, id))}</span>`}</small></span></button>`; }).join(''));
    },
    rywale() {
      const o = O.o, H = M.orgPomoc; return Object.entries(o.ryw).map(([r, X]) => `<div class="org-rywal ${X.zyje ? '' : 'koniec'}"><h4><i style="background:${kolor(r)}"></i>${esc(D().rywale[r].n)} <small>${X.zyje ? proc(H.razem(o, r)) : esc(D().slowa.upadek || 'koniec działalności')}</small></h4>${X.zyje ? `<div class="org-fakty"><span>Siła <b>${Math.round(X.sila)}</b></span><span>Stosunki <b class="${X.st < -10 ? 'zle' : X.st > 10 ? 'dobrze' : ''}">${X.st > 0 ? '+' : ''}${X.st}</b></span>${H.rozejm(o, r) ? `<span>Rozejm <b>${X.umowa - o.tura + 1} ${tury(X.umowa - o.tura + 1)}</b></span>` : ''}${D().opisRywala ? D().opisRywala(o, r).map(x => `<span>${esc(x[0])} <b>${esc(x[1])}</b></span>`).join('') : ''}</div>${siatka(akcje(A => A.cel === 'ryw').map(([id]) => dzialanie(id, r)).join(''))}` : ''}</div>`).join('');
    },
    inst() { const o = O.o; return Object.entries(D().inst).map(([k, X]) => `<div class="org-rywal"><h4>${X.i} ${esc(X.n[0].toUpperCase() + X.n.slice(1))}</h4>${pasek(D().slowa.inst || 'Wpływ', o.inst[k])}${X.op ? `<small>${esc(X.op)}</small>` : ''}${siatka(akcje(A => A.cel === 'inst').map(([id]) => dzialanie(id, k)).join(''))}</div>`).join(''); },
    karta() {
      const K = D().karta(O.o); return K.l.filter(c => c.typ === 'tekst' ? c.t : c.l && c.l.length).map(c => `${c.t && c.typ !== 'tekst' ? `<h4>${esc(c.t)}</h4>` : ''}${c.typ === 'paski' ? c.l.map(([t, v, m, z]) => pasek(t, v, m || 100, z)).join('') : c.typ === 'przyciski' ? siatka(c.l.map(x => `<button class="org-akcja bez-ik ${x.wybrany ? 'wybrany' : ''}" data-ruch='${esc(JSON.stringify(x.a))}' ${x.blad || x.wybrany ? 'disabled' : ''}><span><b>${esc(x.t)}</b>${x.op ? `<small>${esc(x.op)}</small>` : ''}${x.blad && !x.wybrany ? `<small class="zle">${esc(x.blad)}</small>` : ''}</span></button>`).join('')) : c.typ === 'handel' ? `<div class="org-handel">${c.l.map(x => `<div><span>${esc(x.n)}</span><b class="${x.tanio ? 'dobrze' : x.drogo ? 'drogo' : ''}">${esc(x.c)}</b><span class="org-hp">${x.kup.concat(x.sprz).map(p => `<button class="maly ${p.a.typ === 'kup' ? 'kup' : 'sprz'}" title="${p.a.typ === 'kup' ? 'Kup' : 'Sprzedaj'}" data-ruch='${esc(JSON.stringify(p.a))}'>${esc(p.t)}</button>`).join('')}</span></div>`).join('')}</div>` : c.typ === 'lista' ? `<div class="org-lista">${c.l.map(x => (Array.isArray(x) ? `<div><span>${esc(x[0])}</span><b>${esc(x[1])}</b></div>` : `<div><span>${esc(x)}</span></div>`)).join('')}</div>` : `<p>${esc(c.t)}</p>`}`).join('');
    },
    kronika() { return `<div class="org-lista">${O.o.h.slice().reverse().map(x => `<div class="${x.w ? 'wazne' : ''}"><small>${x.t}</small><span>${esc(x.x)}</span></div>`).join('') || '<p class="wyciszony">Jeszcze nic się nie wydarzyło.</p>'}</div>`; }
  };
  const zakladki = () => { const d = D(), K = d.karta && d.karta(O.o), l = [['region', '🗺️', d.slowa.region || 'Region'], ['dzialania', '⚡', 'Działania'], ['ludzie', '👥', d.slowa.ludzie || 'Ludzie'], ['rozwoj', '🔧', 'Rozwój']]; if (Object.keys(d.rywale).length) l.push(['rywale', '⚔️', d.slowa.rywale || 'Rywale']); if (Object.keys(d.inst).length) l.push(['inst', '🏛️', d.slowa.instytucje || 'Instytucje']); if (K) l.push(['karta', K.i, K.t]); l.push(['kronika', '📜', 'Kronika']); return l; };

  // ---- Cały ekran ----------------------------------------------------------------------------------------------------------------------------------------------
  function rysuj() {
    const o = O.o, d = D(), R = M.orgRozdzial(o), K = M.KAMPANIE[o.id], dc = M.orgDochod(o), Z = zakladki(), wolni = M.orgWolni(o), przew = el.querySelector('.org-tresc'), sc = przew && O.byla === O.zak ? przew.scrollTop : 0; O.byla = O.zak;
    if (!Z.some(z => z[0] === O.zak)) O.zak = 'region';
    const zlyMier = Object.entries(d.mierniki).filter(([k]) => !(txt(d.ukryte, o) || []).includes(k));
    el.innerHTML = `<header class="org-gora"><button data-co="menu" title="Menu">☰</button><div class="org-tytul"><b>${d.ikona} ${esc(d.nazwa)}</b><small>${o.nr}. ${esc(R.nazwa)}</small></div>
        <div class="org-licz"><small>Tura</small><b>${M.orgTuraRozdzialu(o)} z ${o.limit}</b></div>
        <div class="org-licz ${o.kasa < 0 ? 'zle' : ''}" title="${esc(dc.l.map(([t, v]) => `${t}: ${v > 0 ? '+' : ''}${kasa(v)}`).join('\n'))}"><small>Pieniądze</small><b>${kasa(o.kasa)} <span class="${dc.netto < 0 ? 'zle' : 'dobrze'}">${dc.netto >= 0 ? '+' : ''}${kasa(dc.netto).replace(' mln $', '')}</span></b></div>
        <div class="org-licz org-uwaga ${o.uw >= 70 ? 'zle' : ''}"><small>${esc(d.slowa.uwaga || 'Uwaga władz')}</small><b>${Math.round(o.uw)} <span class="zw-pasek"><span style="width:${o.uw}%"></span></span></b></div>
        ${temat('organizacja')}<button data-co="tura" class="glowny org-tura">Zakończ turę ▶</button></header>
      <main class="org-lewa"><button class="org-cel" data-co="cel"><small>Cel</small><b>${esc(txt(R.cel, o.poz))}</b></button><div class="mi-czesci org-czesci">${czesci(o)}</div><div class="org-ramka">${mapa()}</div>
        <div class="org-dol">${zlyMier.length ? `<div class="org-mierniki">${zlyMier.map(([k, X]) => pasek(X.d || X.n, o.mi[k], 100, X.zly ? o.mi[k] >= 50 : o.mi[k] < 25)).join('')}</div>` : ''}<div class="org-raport">${o.rap.length ? o.rap.map(x => `<div class="${x.w ? 'wazne' : ''}">${esc(x.x)}</div>`).join('') : '<div class="wyciszony">Raport tury pojawi się po jej zakończeniu.</div>'}</div></div></main>
      <aside class="org-panel"><nav>${Z.map(([k, i, n]) => `<button data-zak="${k}" class="${k === O.zak ? 'aktywna' : ''}"><span>${i}</span>${esc(n)}</button>`).join('')}</nav>
        <div class="org-wolni"><small>Wolni: ${wolni.length} z ${o.ludzie.length}</small>${o.ludzie.map(L => { const w = wolni.includes(L); return `<button data-osoba="${L.id}" class="${L.id === O.kto ? 'wybrany' : ''}" ${w ? '' : 'disabled'} title="${esc(L.im)}">${L.rola === 'szef' ? '👑' : d.role[L.rola].i} ${Math.floor(L.um)}</button>`; }).join('')}</div>
        <div class="org-tresc">${PANEL[O.zak]()}</div></aside>`;
    const t = el.querySelector('.org-tresc'); if (t) t.scrollTop = sc;
  }
  function klik(e) {
    const b = e.target.closest('[data-reg],[data-zak],[data-osoba],[data-akcja],[data-buduj],[data-rozwoj],[data-premia],[data-zwolnij],[data-zatrudnij],[data-cele],[data-ruch],[data-co]'); if (!b || b.disabled) return; const x = b.dataset;
    if (x.reg) { O.reg = x.reg; O.zak = 'region'; O.byla = ''; rysuj(); return; }
    if (x.zak) { O.zak = x.zak; O.byla = ''; rysuj(); return; }
    if (x.osoba) { O.kto = O.kto === x.osoba ? '' : x.osoba; rysuj(); return; }
    if (x.cele) { O.cel[x.cele] = x.c; rysuj(); return; }
    const po = r => { if (!r.ok) return; if (r.tekst) komunikat(r.tekst, r.udane === false ? 'blad' : 'dobry', 4500); if (O.o.wynik || M.orgScena(O.o)) dalej(); };
    if (x.akcja) po(ruch({ typ: 'akcja', id: x.akcja, cel: x.cel, kto: x.kto || undefined }));
    else if (x.buduj) po(ruch({ typ: 'buduj', ob: x.buduj, cel: O.reg })); else if (x.rozwoj) po(ruch({ typ: 'rozwoj', id: x.rozwoj }));
    else if (x.premia) po(ruch({ typ: 'premia', kto: x.premia })); else if (x.zatrudnij) po(ruch({ typ: 'zatrudnij', kto: x.zatrudnij })); else if (x.zwolnij) po(ruch({ typ: 'zwolnij', kto: x.zwolnij }));
    else if (x.ruch) po(ruch(JSON.parse(x.ruch)));
    else if (x.co === 'cel') cel(null); else if (x.co === 'tura') tura(); else if (x.co === 'menu') menu();
  }
  function tura() { if (O.o.wynik || M.orgScena(O.o)) { dalej(); return; } const r = ruch({ typ: 'koniec' }); if (r.ok) dalej(); }
  function menu() {
    const w = okno(`<h2>${D().ikona} ${esc(D().nazwa)}</h2><div class="przyciski org-menu"><button class="glowny" data-m="graj">▶ Graj dalej</button><button data-m="cel">🎯 Cel rozdziału</button>${M.orgPowtorek(O.o) > 0 ? '<button data-m="powt">🔁 Powtórz rozdział</button>' : ''}<button data-m="wyjdz">🚪 Zapisz i wyjdź do menu</button></div>`, { klasa: 'waskie' });
    w.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const m = b.dataset.m; if (m === 'graj') zamknijOkno(); else if (m === 'cel') cel(null); else if (m === 'wyjdz') { zapisz(); zamknijOkno(); wyjdz(); } else { const n = M.orgPowtorz(JSON.parse(O.kopia), O.o.powt); if (n) { O.o = n; wejdz(true); } } });
  }
  document.addEventListener('keydown', e => { if (!el || el.hidden || UI.faza !== 'organizacja' || document.querySelector('#okno') || e.target.closest('input,select,textarea,button')) return; if (e.key === 'Enter') { e.preventDefault(); tura(); } else if (e.key === 'Escape') { e.preventDefault(); menu(); } });
  WO.orgStan = () => O.o;
});
