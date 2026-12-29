// ============================================================================
//  MOCARSTWA – lista budowy (okno i panel na ekranie gry) i powtórka zakupów, kierunek państwa, zakładka „Zbrojenia” (sąsiedzi), etap wojny i warunki kapitulacji
//  Zasady: js/tempo.js, js/zbrojenia-swiat.js, js/podboj.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const P = WO.P, { M, UI, okno, temat, esc, kropka, narod, kasa, ikona, tury } = P, json = WO.pom.json;
  const t = d => `${d} ${tury(d)}`, NAZWA = x => `${kropka(narod(x).kolor)}${esc(narod(x).nazwa)}`, pr = x => Math.round(x * 100) + '%';
  const akcja = (a, tresc, blad, klasa = '') => `<button class="maly ${klasa}" data-wp='${json(a)}' ${blad ? 'disabled' : ''} title="${esc(blad || '')}">${tresc}</button>`;
  const powod = b => (b ? `<small class="wp-powod">${esc(b)}</small>` : '');
  const skutki = mod => M.opisSkutkow(mod).map(x => `<span class="${x.dobry ? 'dobry' : 'zly'}">${esc(x.t)}</span>`).join('');

  // ---- Lista budowy ----
  let co = 'buduj', typ = 'firma', sur = 'zelazo', miasto = '', ile = 1;
  const kosztTxt = k => (k ? [kasa(k.pieniadze)].concat(Object.entries(k.sur || {}).filter(([, q]) => q > 0).map(([s, q]) => `${esc(M.SUROWCE[s].nazwa.toLowerCase())} ${M.ilosc(s, q)}`)).join(' · ') : '–');
  const poleNotatki = '<form class="rzad te-notatka"><input type="text" name="t" maxlength="80" placeholder="Własna notatka" aria-label="Własna notatka"><button class="maly">+ Dodaj</button></form>';
  const notatka = (o, potem) => { const f = o.querySelector('.te-notatka'); if (f) f.onsubmit = e => { e.preventDefault(); const v = f.elements.t.value.trim(); if (!v) return; P.wykonaj({ typ: 'lista', co: 'dodaj', x: { co: 'notatka', t: v } }, true); potem(); }; };
  // pozycje listy: wspólne dla okna i panelu na ekranie gry
  const wierszeListy = () => {
    const s = UI.stan, ja = UI.ja, l = narod(ja).lista || []; if (!l.length) return '<p class="wyciszony">Lista jest pusta.</p>';
    return `<ol class="te-lista">${l.map((q, i) => { const k = M.kosztPozycji(s, ja, q), b = k && M.brakiPozycji(s, ja, q), nota = q.co === 'notatka'; return `<li><span class="te-co"><b>${esc(M.nazwaPozycji(s, q))}</b>${k ? `<small class="${b ? 'wyciszony' : 'zielony'}">${kosztTxt(k)}</small>` : ''}</span><span class="te-akcje">${nota || !k ? '' : akcja({ typ: 'lista', co: 'kup', i }, 'Kup', b ? 'Za mało pieniędzy albo surowców.' : '', 'glowny')}${i ? akcja({ typ: 'lista', co: 'wyzej', i }, '↑') : ''}${akcja({ typ: 'lista', co: 'usun', i }, '✕')}</span></li>`; }).join('')}</ol>`;
  };
  // panel na ekranie gry: włącza się przyciskiem i zostaje, dopóki go nie zamkniesz
  const KLUCZ = 'gra-mocarstwa-panel-listy'; let widac = false; try { widac = localStorage.getItem(KLUCZ) === '1'; } catch (e) { /* bez zapamiętania */ }
  const ustaw = w => { widac = w; try { localStorage.setItem(KLUCZ, w ? '1' : '0'); } catch (e) { /* bez zapamiętania */ } WO.panelListy(); };
  WO.pokazListe = () => { P.zamknijOkno(); ustaw(true); };
  WO.przelaczListe = () => ustaw(!widac);
  WO.panelListy = function () {
    const p = document.querySelector('#lista-panel'); if (!p) return; p.hidden = !widac || !UI.ja || UI.faza !== 'gra'; if (p.hidden) { p.innerHTML = ''; return; }
    const pisze = p.contains(document.activeElement) && document.activeElement.name === 't' ? document.activeElement.value : null, y = (p.querySelector('.te-przewin') || {}).scrollTop || 0;
    p.innerHTML = `<div class="te-gora"><b>📋 Lista budowy</b><button class="maly" data-dodaj title="Dodaj budynek, rozbudowę albo sprzęt">+ Budynek</button><button class="maly" data-schowaj aria-label="Schowaj listę">✕</button></div><div class="te-przewin">${wierszeListy()}</div>${poleNotatki}`;
    p.querySelector('.te-przewin').scrollTop = y; if (pisze !== null) { const e = p.querySelector('[name=t]'); e.value = pisze; e.focus(); }
    WO.obsluz(p, () => WO.panelListy()); notatka(p, () => { WO.panelListy(); const e = p.querySelector('[name=t]'); if (e) e.focus(); });
    p.querySelector('[data-schowaj]').onclick = () => ustaw(false); p.querySelector('[data-dodaj]').onclick = () => WO.listaBudowy();
  };
  WO.listaBudowy = function () {
    const s = UI.stan, ja = UI.ja, N = narod(ja), l = N.lista || [], pop = M.zakupyPoprzednie(s, ja), mi = M.miasta(s, ja).filter(m => !m.wl);
    const typy = co === 'zamow' ? Object.keys(M.SPRZET).filter(x => M.znaTechnologie(s, ja, x)) : co === 'rozbuduj' ? [...new Set(N.obiekty.filter(o => !o.wl && !o.fuz).map(o => o.typ))] : Object.keys(M.BUDYNKI).filter(x => !M.blokadaAtomu(s, ja, x));
    const nazwa = x => (co === 'zamow' ? M.nazwaSprzetu(s, x) : M.BUDYNKI[x].nazwa); typy.sort((a, b) => nazwa(a).localeCompare(nazwa(b), 'pl')); if (co !== 'miasto' && !typy.includes(typ)) typ = typy.includes('firma') ? 'firma' : typy[0];
    if (co === 'miasto' && !mi.some(m => m.id === miasto)) miasto = (mi[0] || {}).id || '';
    const wybor = co !== 'miasto' && M.BUDYNKI[typ] && M.BUDYNKI[typ].wybor && co === 'buduj', x = Object.assign({ co, ile }, co === 'miasto' ? {} : { typ }, wybor ? { s: sur } : {}, miasto && co !== 'zamow' ? { m: miasto } : {});
    const sel = (id, op, w) => `<select id="${id}">${op.map(([k, n]) => `<option value="${esc(k)}" ${String(k) === String(w) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    const o = okno(`<h2>📋 Lista budowy ${temat('lista')}</h2>
      ${wierszeListy()}${l.length ? `<div class="rzad" style="margin-top:8px">${akcja({ typ: 'lista', co: 'czysc' }, 'Wyczyść listę')}</div>` : ''}
      <h3 class="sekcja">Dodaj</h3>${poleNotatki}<div class="rzad te-dodaj">${sel('li-co', [['buduj', 'Nowy budynek'], ['rozbuduj', 'Rozbudowa budynku'], ['miasto', 'Rozbudowa miasta'], ['zamow', 'Sprzęt i żołnierze']], co)}
        ${co === 'miasto' ? '' : sel('li-typ', typy.map(y => [y, nazwa(y)]), typ)}${wybor ? sel('li-sur', M.KOPALINY.map(y => [y, M.SUROWCE[y].nazwa]), sur) : ''}
        ${co === 'zamow' ? '' : sel('li-mia', (co === 'miasto' ? [] : [['', 'dowolne miasto']]).concat(mi.map(m => [m.id, m.n])), miasto)}<input type="number" id="li-ile" min="1" max="${co === 'zamow' ? 100000 : 20}" value="${ile}" aria-label="Ile" style="width:84px">
        ${akcja({ typ: 'lista', co: 'dodaj', x }, '+ Na listę', l.length >= M.ZASADY.tempo.lista ? 'Lista jest pełna.' : '', 'glowny')}</div>
      <h3 class="sekcja">Zakupy z poprzedniej tury</h3>${pop.length ? `<p>${pop.map(y => esc(M.nazwaPozycji(s, y))).join(', ')}</p>${akcja({ typ: 'powtorz' }, '🔂 Kup to samo jeszcze raz', '', 'glowny')}` : '<p class="wyciszony">W poprzedniej turze nic nie kupiono.</p>'}
      <div class="stopka"><button data-na-ekran>📌 Pokaż na ekranie gry</button><button data-otworz="sklep:budowa">${ikona('sklep')} Sklep</button><button class="glowny" data-zamknij>Zamknij</button></div>`, { klasa: 'srednie wp-okno' });
    WO.obsluz(o, () => { WO.panelListy(); WO.listaBudowy(); }); notatka(o, () => WO.listaBudowy()); o.querySelector('[data-na-ekran]').onclick = () => WO.pokazListe(); o.querySelectorAll('[data-otworz]').forEach(b => b.onclick = () => WO.otworz(b.dataset.otworz));
    const zm = (id, f) => { const e = o.querySelector('#' + id); if (e) e.onchange = () => { f(e.value); WO.listaBudowy(); }; };
    zm('li-co', v => { co = v; ile = 1; miasto = ''; }); zm('li-typ', v => { typ = v; }); zm('li-sur', v => { sur = v; }); zm('li-mia', v => { miasto = v; }); zm('li-ile', v => { ile = Math.max(1, Math.floor(+v) || 1); });
  };
  WO.naListe = (t0, s0) => { P.wykonaj({ typ: 'lista', co: 'dodaj', x: Object.assign({ co: 'buduj', typ: t0, ile: 1 }, s0 ? { s: s0 } : {}) }); WO.panelListy(); };
  const naglowek = () => { const N = narod(UI.ja), l = N.lista || [], pop = M.zakupyPoprzednie(UI.stan, UI.ja); return `<button class="maly" data-otworz="panelListy">📋 Lista budowy${l.length ? ` (${l.length})` : ''}</button>${pop.length ? akcja({ typ: 'powtorz' }, '🔂 Powtórz zakupy') : ''}`; };
  WO.listaPrzyciski = naglowek;

  // broń z surowców specjalnych: ile brakuje i o ile drożej (sklep, zamówienia)
  WO.zamiennikHtml = (typ, ile, od) => { const s = UI.stan, b = od && od !== UI.ja ? null : M.bronSpecjalna(s, UI.ja, typ, M.SPRZET[typ].cena * ile); if (!b) return ''; const n = esc(M.SUROWCE[b.s].nazwa.toLowerCase()); return b.doplata ? ` · <span class="czerwony">brakuje: ${n} ${M.ilosc(b.s, b.ile - b.ma)}, cena +${pr(b.doplata)}</span>` : ''; };

  // ---- Kierunek państwa ----
  WO.kierunekPanstwa = function () {
    const s = UI.stan, ja = UI.ja, N = narod(ja), i = M.kierunekDoWyboru(s, ja), F = M.ZASADY.tempo.kierunek;
    const o = okno(`<h2>🧭 Kierunek państwa ${temat('kierunekPanstwa')}</h2>${M.KIERUNKI.map((K, nr) => `<h3 class="sekcja">Tura ${F[nr]}</h3><div class="kr-karty">${Object.entries(K).map(([k, X]) => { const mam = (N.kier || [])[nr] === k; return `<div class="kr-karta ${mam ? 'dziala' : ''}"><b>${X.ikona} ${esc(X.nazwa)}</b><span class="kr-skutki">${skutki(X.mod)}</span>${mam ? '<small class="zielony">wybrany na stałe</small>' : i === nr ? akcja({ typ: 'kierunekPanstwa', k }, 'Wybierz', '', 'glowny') : ''}</div>`; }).join('')}</div>`).join('')}
      <div class="stopka"><button class="glowny" data-zamknij>Zamknij</button></div>`, { klasa: 'szerokie wp-okno kr-okno' });
    WO.obsluz(o, () => WO.kierunekPanstwa());
  };

  // ---- Zakładka „Zbrojenia”: armie sąsiadów ----
  WO.zakladkiDowodztwa.splice(1, 0, { id: 'zbrojenia', nazwa: 'Sąsiedzi', temat: 'wyscig', html: () => {
    const s = UI.stan, ja = UI.ja, l = M.podgladZbrojen(s, ja), moja = M.silaWojska(s, ja), T = M.trendZbrojen(s, ja), K = M.kosztImperium(s, ja), I = narod(ja).imp;
    const zm = x => `<span class="${x > 0 ? 'czerwony' : x < 0 ? 'zielony' : 'wyciszony'}">${x > 0 ? '▲ +' : x < 0 ? '▼ −' : ''}${M.silaPkt(Math.abs(x))}</span>`, gr = x => { const O = M.znanaOsobowosc(s, ja, x); return O ? `${O.ikona} ${esc(O.nazwa)}` : '<span class="wyciszony">?</span>'; };
    return `<div class="wp-cechy"><span>Twoja armia <b>${M.silaPkt(moja)} pkt</b></span><span>W ${M.ZASADY.wyscig.tury} tury <b>${T.zmiana >= 0 ? '+' : '−'}${M.silaPkt(Math.abs(T.zmiana))}</b></span>${narod(ja).zmP >= s.runda ? `<span class="czerwony">Armia odpoczywa: atak −${pr(M.ZASADY.podboj.zmeczenie.sila)}, jeszcze ${t(narod(ja).zmP - s.runda + 1)}</span>` : ''}${K ? `<span>Koszt imperium: podatki <b class="czerwony">−${pr(K)}</b> <small class="wyciszony">(mocarstwa ${I.m}, małe kraje ${I.s})</small></span>` : ''}</div>
      <table class="tabela"><thead><tr><th>Państwo</th><th>Armia</th><th>W ${M.ZASADY.wyscig.tury} tury</th><th>Do twojej</th><th>Przywódca</th><th>Relacje</th></tr></thead><tbody>${l.map(x => `<tr><td>${NAZWA(x.n)}${x.sasiad ? '' : ' <small class="wyciszony">daleko</small>'}${x.szybko ? ' <small class="czerwony">⚠ szybko się zbroi</small>' : ''}${x.wojna ? ' <small class="zloty">⚔ walczy</small>' : ''}</td><td>≈ ${M.silaPkt(x.sila)} pkt</td><td>${zm(x.zmiana)}</td><td><b class="${x.razy > 1.2 ? 'czerwony' : x.razy < 0.8 ? 'zielony' : ''}">×${M.liczba(x.razy, 1)}</b></td><td>${gr(x.n)}</td><td>${M.relacja(s, ja, x.n)}</td></tr>`).join('')}</tbody></table>`;
  } });

  // ---- Wojna: etap, najdalszy ruch frontu, kapitulacja ----
  WO.podbojPanel = function (cel) {
    const s = UI.stan, ja = UI.ja; if (s.misja || s.org) return ''; const Pd = M.ZASADY.podboj, e = M.etapWojny(s, ja, cel), b = M.bladKapitulacji(s, ja, cel), q = M.beznadziejna(s, ja, cel, Pd.kapitulacja.zgoda), czeka = s.propozycje.some(p => p.od === ja && p.do === cel);
    const N = narod(ja), Q = Pd.kapitulacja, brak = b || (czeka ? 'Czekasz na odpowiedź.' : '');
    return `<div class="szansa">${WO.lupHtml ? WO.lupHtml(cel) : ''}<div class="wp-cechy">${temat('podboj')}${e === null ? '' : `<span>Etap wojny <b>${e + 1}/3: ${esc(Pd.etapy[e].nazwa)}</b></span><span>Zdobyte <b>${pr(q.czesc)}</b> kraju</span><span>Obrona wroga <b class="${Pd.etapy[e].obrona ? 'czerwony' : ''}">+${pr(Pd.etapy[e].obrona)}</b></span><span>Front w tej turze: jeszcze <b>${M.zostaloFrontu(s, ja, cel)}</b> z ${M.limitFrontu(s, ja, cel)}</span>`}${N.zmP >= s.runda ? `<span class="czerwony">Armia odpoczywa: atak −${pr(Pd.zmeczenie.sila)}</span>` : ''}</div>
      <div class="rzad">${akcja({ typ: 'warunki', co: 'kapit', cel }, '🏳 Zażądaj kapitulacji całego kraju', brak, 'glowny')}<span class="kr-skutki"><span class="${q.sily >= Q.zgoda ? 'dobry' : 'zly'}">przewaga ×${M.liczba(q.sily, 1)} z ×${Q.zgoda}</span><span class="${q.czesc * 100 >= Q.front ? 'dobry' : 'zly'}">zdobyte ${pr(q.czesc)} z ${Q.front}%</span></span>${powod(brak)}</div>
      <div class="rzad" style="margin-top:6px">${akcja({ typ: 'warunki', co: 'pokojW', cel }, '🕊 Poproś o pokój na warunkach', czeka ? 'Czekasz na odpowiedź.' : '')}<small class="wyciszony">oddajesz: ${(z => [z.t ? esc(M.nazwaT(s, z.t)) : '', z.kasa ? kasa(z.kasa) : '', 'reparacje', z.pl.length ? `placówki: ${z.pl.length}` : ''].filter(Boolean).join(', '))(M.ofertaPokoju(s, ja, cel))}</small></div></div>`;
  };

  if (WO.okna) Object.assign(WO.okna, { lista: () => WO.listaBudowy(), panelListy: () => WO.pokazListe(), kierunek: () => WO.kierunekPanstwa() });
});
