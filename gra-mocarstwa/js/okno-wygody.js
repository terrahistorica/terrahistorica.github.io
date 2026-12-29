// ============================================================================
//  MOCARSTWA – wygoda: panel doradcy (z samouczkiem i cofaniem), lista przed końcem tury, prognoza, automaty,
//  porównanie państw, zapisy gry, skróty klawiszowe (zasady: js/start.js)
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const P = WO.P, { M, UI, okno, temat, esc, kropka, narod, kasa, ikona, wykonaj, tury, zamknijOkno, renderuj, komunikat, pytaj, surowiec, ilosc, zywi } = P;
  const $ = s => document.querySelector(s);
  const pam = (k, w) => { try { if (w === undefined) return JSON.parse(localStorage.getItem('gra-mocarstwa-' + k)); localStorage.setItem('gra-mocarstwa-' + k, JSON.stringify(w)); } catch (e) { /* bez zapamiętania */ } return null; };

  // ---- Otwieranie okien z podpowiedzi: „co:argument”. Kolejne części gry dopisują WO.okna[co] = arg => … ----
  WO.okna = {
    sklep: a => P.sklep(a || undefined), karty: a => P.karty('rynek', a, null), dyplomacja: a => P.dyplomacja(a), wplywy: a => WO.lista(a), zwyciestwo: a => WO.zwyciestwo(a || 'drogi'),
    arsenal: a => WO.arsenal(a), wojna: a => P.wojna(a), wojsko: () => P.wojska(), ranking: () => P.ranking(), prognoza: () => WO.prognoza(), automaty: () => WO.automaty(), mapa: () => { zamknijOkno(); }, kraj: a => WO.krajOkno(a || 'przeglad'), gospodarka: a => WO.gospodarka(a || 'przeglad'), dowodztwo: a => WO.dowodztwo(a || 'armia'), nauka: a => WO.nauka(a || 'drzewko'), rywale: a => WO.rywale(a), gazeta: () => WO.gazeta()
  };
  WO.otworz = o => { const [co, a] = String(o).split(':'); if (WO.okna[co]) WO.okna[co](a); };
  const zwyc = WO.zwyciestwo;
  WO.zwyciestwo = (...a) => { if (UI.ja && narod(UI.ja).samo) wykonaj({ typ: 'samouczek', co: 'zobacz' }, true); return zwyc(...a); };

  // ---- Panel doradcy: stała karta obok mapy ----
  let otwarty = pam('doradca'); if (otwarty === null) otwarty = !matchMedia('(max-width: 900px), (max-height: 640px)').matches;
  WO.doradca = function () {
    const p = $('#doradca'), s = UI.stan, ja = UI.ja;
    if (!p) return;
    p.hidden = !ja || UI.faza !== 'gra';
    if (p.hidden) return;
    const K = M.krokSamouczka(s, ja), l = M.porady(s, ja).slice(0, 3), cof = P.cofki();
    const samo = K ? `<div class="dor-samo"><small>🎓 Samouczek ${K.nr}/${M.SAMOUCZEK.length}</small>${K.czeka ? '<b>Na dziś wystarczy</b><span>Zakończ turę, a dostaniesz następny krok.</span>'
      : `<b>${esc(K.t)}</b><span>${esc(K.o)}</span><button class="maly glowny" data-otworz="${K.okno}">Pokaż</button>`}</div>` : '';
    p.classList.toggle('zwiniety', !otwarty);
    p.innerHTML = `<div class="dor-gora"><button id="dor-zwin" aria-expanded="${otwarty}">💡 Doradca <span class="wyciszony">(${l.length + (K && !K.czeka ? 1 : 0)})</span>${ikona('dol')}</button>
        <button class="maly" id="dor-cofnij" ${cof ? '' : 'disabled'} title="Cofnij ostatni ruch (Z). Nie da się cofnąć ruchu, w którym było losowanie." aria-label="Cofnij ostatni ruch">↩ Cofnij</button><button class="maly" id="dor-lista" title="Lista budowy na ekranie gry">📋 Lista${(narod(ja).lista || []).length ? ` (${narod(ja).lista.length})` : ''}</button></div>
      ${otwarty ? `<div class="dor-lista">${samo}${l.map(x => `<button class="dor-rada" data-otworz="${esc(x.okno)}">${esc(x.t)}</button>`).join('')}</div>
      <div class="dor-dol"><button class="maly" data-otworz="prognoza">📈 Prognoza</button><button class="maly" data-otworz="automaty">🔁 Automaty</button></div>` : ''}`;
    $('#dor-zwin').onclick = () => { otwarty = !otwarty; pam('doradca', otwarty); WO.doradca(); };
    $('#dor-cofnij').onclick = () => P.cofnij(); if ($('#dor-lista')) $('#dor-lista').onclick = () => WO.przelaczListe(); if (WO.panelListy) WO.panelListy();
    p.querySelectorAll('[data-otworz]').forEach(b => b.onclick = () => WO.otworz(b.dataset.otworz));
  };

  // ---- Przed końcem tury: sprawy, które czekają ----
  // najwyżej 10 wierszy; ustawy, ministrowie i generałowie mają zawsze swoje miejsce
  const ZAWSZE = ['ust', 'min', 'gen'], listaWaznych = l => { const st = l.filter(x => ZAWSZE.includes(x.id)); return l.filter(x => !ZAWSZE.includes(x.id)).slice(0, 10 - st.length).concat(st); };
  WO.listaKonca = function (dalej) {
    const l = pam('lista') === false ? [] : listaWaznych(M.porady(UI.stan, UI.ja).filter(x => x.wazne));
    if (!l.length) { dalej(); return; }
    const o = okno(`<h2>${ikona('zadania')} Przed końcem tury</h2>
      <div class="do-zrobienia">${l.map(x => `<button data-otworz="${esc(x.okno)}">${esc(x.t)} <span>→</span></button>`).join('')}</div>
      <label class="przelacznik-rozb" style="margin:10px 0 0"><input type="checkbox" id="dz-nie"> Nie pokazuj tej listy</label>
      <div class="stopka"><button data-zamknij>Wróć do gry</button><button class="glowny" id="dz-tak">Zakończ turę</button></div>`, { klasa: 'waskie' });
    o.querySelectorAll('[data-otworz]').forEach(b => b.onclick = () => WO.otworz(b.dataset.otworz));
    o.querySelector('#dz-nie').onchange = e => pam('lista', !e.target.checked);
    o.querySelector('#dz-tak').onclick = dalej;
    o.querySelector('#dz-tak').focus();
  };

  // ---- Prognoza na 5 tur ----
  WO.prognoza = function () {
    const s = UI.stan, ja = UI.ja, N = narod(ja), l = M.prognoza(s, ja), zuz = M.zuzycie(s, ja).razem;
    const kom = (x, zle) => `<td style="white-space:nowrap" class="${zle ? 'czerwony' : ''}">${x}</td>`;
    const sur = Object.keys(M.SUROWCE).filter(x => zuz[x] || N.sur[x] || l.some(t => t.sur[x])).map(x => `<tr><td>${surowiec(x)} ${esc(M.SUROWCE[x].nazwa)}</td>${kom(ilosc(x, N.sur[x]))}${l.map(t => kom(t.brak[x] ? 'brak' : ilosc(x, Math.floor(t.sur[x] * 10) / 10), t.brak[x])).join('')}</tr>`).join('');
    const o = okno(`<h2>📈 Prognoza na ${l.length} tur ${temat('wygoda')}</h2>
      <table class="tabela prognoza"><thead><tr><th></th><th>Teraz</th>${l.map(t => `<th>Tura ${t.tura}</th>`).join('')}</tr></thead><tbody>
      <tr><td>${ikona('skarb')} <b>Skarbiec</b></td>${kom(kasa(N.skarb), N.skarb < 0)}${l.map(t => kom(`<b>${kasa(t.skarb)}</b>`, t.skarb < 0)).join('')}</tr>
      ${M.podatki(s, ja).panstwo >= 1 ? `<tr><td>Koszty państwa (już odjęte)</td>${kom('−' + kasa(M.podatki(s, ja).panstwo))}${l.map(() => kom('')).join('')}</tr>` : ''}<tr><td>Dochód</td>${kom('')}${l.map(t => kom('+' + kasa(t.dochod))).join('')}</tr>
      <tr><td>Kontrakty</td>${kom('')}${l.map(t => kom(t.kontrakty ? '−' + kasa(t.kontrakty) : '–')).join('')}</tr>${sur}</tbody></table>
      <div class="stopka"><button data-otworz="automaty">🔁 Automaty</button><button data-otworz="karty">${ikona('karty')} Kontrakty</button><button class="glowny" data-zamknij>Zamknij</button></div>`, { klasa: 'szerokie' });
    o.querySelectorAll('[data-otworz]').forEach(b => b.onclick = () => WO.otworz(b.dataset.otworz));
  };

  // ---- Automaty ----
  WO.automaty = function () {
    const s = UI.stan, ja = UI.ja, N = narod(ja), A = N.auto || { zapas: {} }, zuz = M.zuzycie(s, ja).razem, wyd = M.wydobycie(s, ja);
    const wiersze = Object.keys(M.SUROWCE).filter(x => zuz[x] > 0 || A.zapas[x]).map(x => `<tr><td>${surowiec(x)} <b>${esc(M.SUROWCE[x].nazwa)}</b></td><td>${ilosc(x, N.sur[x])}</td><td>${ilosc(x, zuz[x] || 0)}</td><td>${ilosc(x, Math.round(((wyd[x] || 0) + M.zKontraktow(s, ja, x)) * 10) / 10)}</td>
      <td><select data-zapas="${x}" aria-label="Zapas: ${esc(M.SUROWCE[x].nazwa)}">${M.ZASADY.automaty.zapasy.map(t => `<option value="${t}" ${(A.zapas[x] || 0) === t ? 'selected' : ''}>${t ? `na ${t} ${tury(t)}` : 'wyłączony'}</option>`).join('')}</select></td></tr>`).join('');
    const o = okno(`<h2>🔁 Automaty ${temat('wygoda')}</h2>
      <label class="przelacznik-duzy"><input type="checkbox" id="au-kon" ${A.kontrakty ? 'checked' : ''}><span><b>Odnawiaj kontrakty</b><small>Ten sam dostawca i ta sama ilość, najwyżej ${Math.round((M.ZASADY.automaty.drozej - 1) * 100)}% drożej</small></span></label>
      <h3 class="sekcja">Zapas surowców</h3>
      <table class="tabela"><thead><tr><th>Surowiec</th><th>Masz</th><th>Zużycie / turę</th><th>Przychodzi / turę</th><th>Trzymaj zapas</th></tr></thead><tbody>${wiersze}</tbody></table>
      <h3 class="sekcja">Stały zapas na budowy i zbrojenia</h3><div class="te-min">${['cement', 'stal', 'zelazo', 'aluminium', 'elektronika', 'chemikalia', 'wegiel', 'gaz', 'ropa', 'paliwo'].filter(x => M.SUROWCE[x]).map(x => `<label><span>${surowiec(x)} ${esc(M.SUROWCE[x].nazwa)} <small class="wyciszony">masz ${ilosc(x, N.sur[x])}</small></span><select data-min="${x}">${M.ZASADY.tempo.minimum.map(q => `<option value="${q}" ${((A.min || {})[x] || 0) === q ? 'selected' : ''}>${q ? ilosc(x, q) : 'bez zapasu'}</option>`).join('')}</select></label>`).join('')}</div>
      <div class="stopka"><button class="glowny" data-zamknij>Gotowe</button></div>`, { klasa: 'srednie' });
    o.querySelectorAll('[data-min]').forEach(x => x.onchange = () => wykonaj({ typ: 'automat', co: 'minimum', s: x.dataset.min, ile: +x.value }));
    o.querySelector('#au-kon').onchange = e => wykonaj({ typ: 'automat', co: 'kontrakty', wl: e.target.checked });
    o.querySelectorAll('[data-zapas]').forEach(x => x.onchange = () => wykonaj({ typ: 'automat', co: 'zapas', s: x.dataset.zapas, tury: +x.value }));
  };

  // ---- Porównanie dwóch państw ----
  WO.porownanie = function (a, b) {
    const s = UI.stan, ja = UI.ja, rank = M.ranking(s).map(x => x.id);
    a = a && narod(a) ? a : ja; b = b && narod(b) && b !== a ? b : rank.find(x => x !== a && M.mocarstwo(s, x)) || rank.find(x => x !== a);
    const jawne = n => M.widziWszystko(s, ja, n), rap = (n, r, pole) => { const x = M.raport(s, ja, n, r); return x && x.d[pole] !== undefined ? x.d[pole] : null; };
    // [nazwa, wartość na żywo, wartość z raportu zwiadu, napis]
    const w = [
      ['⭐ Potęga', n => M.potega(s, n), n => (P.potegaDla(n) || {}).v, x => M.liczba(x, 0)],
      ['💵 PKB', n => M.podatki(s, n).podstawa, n => rap(n, 'gospodarka', 'pkb'), x => M.liczba(x, 1) + ' mld $'],
      ['🏦 Podatki na turę', n => M.podatki(s, n).netto, n => rap(n, 'gospodarka', 'dochod'), x => kasa(x)],
      ['⚔ Siła wojska', n => M.silaWojska(s, n), n => (P.silaDla(n) || {}).v, x => M.silaPkt(x) + ' pkt'],
      ['🔬 Technologia wojska', n => M.techWojska(narod(n)), n => rap(n, 'wojsko', 'tw'), x => M.fmtTw(x)],
      ...Object.keys(M.DZIALY).filter(k => k !== 'gospodarka').map(k => [`${M.DZIALY[k].ikona} ${esc(M.DZIALY[k].nazwa)}`, n => narod(n).d[k] + ((narod(n).ul || {})[k] || 0), n => { const z = P.dzialRap()[k]; return z ? rap(n, z[0], z[1]) : null; }, null, k]),
      ['🗺️ Ziemie', n => M.ziemie(s, n), n => M.ziemie(s, n), x => Math.round(x * 100) + '%'],
      ['🌐 Kraje w strefie wpływów', n => M.strefa(s, n).length, n => M.strefa(s, n).length, x => String(x)],
      ['🛡️ Sojusznicy', n => M.sojusznicy(s, n).length, n => M.sojusznicy(s, n).length, x => String(x)]
    ].map(([nz, zywo, zRap, napis, k]) => {
      const v = [a, b].map(n => (jawne(n) ? { v: zywo(n), z: false } : { v: zRap(n), z: true }));
      const txt = x => (x.v === null || x.v === undefined ? '<span class="wyciszony">?</span>' : k ? (x.z ? `≈${M.liczba(x.v, 1)}${esc(M.DZIALY[k].jedn.po)}` : esc(M.fmtDzial(k, x.v))) : (x.z && !/Ziemie|Kraje|Soj/.test(nz) ? '≈' : '') + napis(x.v));
      const porownywalne = v.every(x => typeof x.v === 'number') && (!k || v[0].z === v[1].z), minus = k && M.DZIALY[k].minus;
      const lepszy = porownywalne && v[0].v !== v[1].v ? ((v[0].v > v[1].v) !== !!minus ? 0 : 1) : -1;
      return `<tr><td>${nz}</td>${v.map((x, i) => `<td class="${lepszy === i ? 'zielony' : ''}" style="white-space:nowrap">${lepszy === i ? '<b>' : ''}${txt(x)}${lepszy === i ? '</b>' : ''}</td>`).join('')}</tr>`;
    }).join('');
    const wybor = (id, x) => `<select id="${id}" aria-label="Państwo">${zywi().map(n => `<option value="${n}" ${n === x ? 'selected' : ''}>${esc(narod(n).nazwa)}</option>`).join('')}</select>`;
    const o = okno(`<h2>⚖️ Porównanie państw</h2>
      <div class="rzad porownanie-wybor">${wybor('po-a', a)}<b>i</b>${wybor('po-b', b)}</div>
      <table class="tabela"><thead><tr><th></th><th>${kropka(narod(a).kolor)}${esc(narod(a).nazwa)}</th><th>${kropka(narod(b).kolor)}${esc(narod(b).nazwa)}</th></tr></thead><tbody>${w}</tbody></table>
      <div class="stopka"><button data-otworz="ranking">${ikona('ranking')} Ranking</button><button class="glowny" data-zamknij>Zamknij</button></div>`, { klasa: 'srednie' });
    o.querySelector('#po-a').onchange = e => WO.porownanie(e.target.value, b === e.target.value ? a : b);
    o.querySelector('#po-b').onchange = e => WO.porownanie(a === e.target.value ? b : a, e.target.value);
    o.querySelector('[data-otworz]').onclick = () => P.ranking();
  };

  // ---- Zapisy gry: baza przeglądarki (IndexedDB), najwyżej tyle ręcznych zapisów; zapis automatyczny zostaje osobno ----
  const MAKS = 12;
  const baza = () => new Promise((ok, zle) => { const r = indexedDB.open('gra-mocarstwa', 1); r.onupgradeneeded = () => r.result.createObjectStore('zapisy', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => zle(r.error); });
  const zBazy = async (tryb, f) => { const b = await baza(); try { return await new Promise((ok, zle) => { const t = b.transaction('zapisy', tryb), r = f(t.objectStore('zapisy')); t.oncomplete = () => ok(r && r.result); t.onerror = () => zle(t.error); }); } finally { b.close(); } };
  const lista = async () => (await zBazy('readonly', m => m.getAll())).sort((a, b) => b.czas - a.czas);
  const godzina = c => new Date(c).toLocaleString('pl-PL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const opisGry = st => `${Object.values(st.narody).filter(n => n.gracz === 'czlowiek').map(n => n.nazwa).join(', ')} · ${M.data(st)} · tura ${st.runda}`;
  WO.zapisy = async function (powrot) {
    const wGrze = UI.faza === 'gra' && !!UI.stan;
    let l; try { l = await lista(); } catch (e) { komunikat('Przeglądarka nie pozwala na zapisy – użyj zapisu do pliku.', 'blad', 6000); l = []; }
    const o = okno(`<h2>💾 Zapisy gry ${temat('zapis')}</h2>
      ${wGrze ? `<div class="rzad"><input type="text" id="za-nazwa" maxlength="40" placeholder="Nazwa zapisu" aria-label="Nazwa zapisu" style="flex:1;min-width:0" value="${esc(opisGry(UI.stan).slice(0, 40))}"><button class="glowny" id="za-nowy" ${l.length >= MAKS ? 'disabled' : ''}>Zapisz</button></div>${l.length >= MAKS ? `<div class="opis">Masz już ${MAKS} zapisów. Usuń któryś albo go nadpisz.</div>` : ''}` : ''}
      ${l.length ? `<table class="tabela"><thead><tr><th>Zapis</th><th>Zapisano</th><th></th></tr></thead><tbody>${l.map(z => `<tr><td><b>${esc(z.nazwa)}</b><div class="opis">${esc(z.opis)}</div></td><td style="white-space:nowrap">${godzina(z.czas)}</td>
        <td class="akcje"><button class="maly glowny" data-wczytaj="${z.id}">Wczytaj</button>${wGrze ? `<button class="maly" data-nadpisz="${z.id}">Nadpisz</button>` : ''}<button class="maly" data-usun="${z.id}" aria-label="Usuń zapis">🗑</button></td></tr>`).join('')}</tbody></table>` : '<p class="wyciszony">Nie masz jeszcze żadnych zapisów.</p>'}
      <div class="stopka">${powrot ? '<button id="za-wroc">← Wstecz</button>' : ''}<button id="za-plik">📂 Wczytaj z pliku</button>${wGrze ? '<button id="za-doplik">⬇ Zapisz do pliku</button>' : ''}</div>`, { klasa: 'srednie', zamykalne: wGrze });
    const zapisz = async (id, nazwa) => {
      try { await zBazy('readwrite', m => m.put({ id: id || 'z' + Date.now(), nazwa: (nazwa || '').trim() || opisGry(UI.stan), opis: opisGry(UI.stan), czas: Date.now(), wersja: M.WERSJA_ZAPISU, dane: JSON.stringify({ stan: UI.stan, widziane: UI.widziane }) })); komunikat('Gra zapisana.', 'dobry'); }
      catch (e) { komunikat('Nie udało się zapisać: ' + e.message, 'blad', 6000); }
      WO.zapisy(powrot);
    };
    const znajdz = id => l.find(z => z.id === id);
    if (o.querySelector('#za-nowy')) o.querySelector('#za-nowy').onclick = () => zapisz(null, o.querySelector('#za-nazwa').value);
    o.querySelectorAll('[data-nadpisz]').forEach(b => b.onclick = async () => { const z = znajdz(b.dataset.nadpisz); if (await pytaj(`Nadpisać zapis „${z.nazwa}”?`, { tak: 'Nadpisz', ikona: '💾' })) zapisz(z.id, z.nazwa); });
    o.querySelectorAll('[data-usun]').forEach(b => b.onclick = async () => { const z = znajdz(b.dataset.usun); if (await pytaj(`Usunąć zapis „${z.nazwa}”?`, { tak: 'Usuń', grozne: true, ikona: '🗑️' })) { await zBazy('readwrite', m => m.delete(z.id)); WO.zapisy(powrot); } });
    o.querySelectorAll('[data-wczytaj]').forEach(b => b.onclick = async () => {
      const z = znajdz(b.dataset.wczytaj);
      if (z.wersja !== M.WERSJA_ZAPISU) { komunikat('Ten zapis pochodzi ze starszej wersji gry.', 'blad'); return; }
      if (wGrze && !await pytaj(`Wczytać „${z.nazwa}”?\n\nObecna gra przepadnie, jeśli jej nie zapiszesz.`, { tak: 'Wczytaj', ikona: '📂' })) return;
      P.wznow(JSON.parse(z.dane));
    });
    o.querySelector('#za-plik').onclick = P.wczytajZPliku;
    if (o.querySelector('#za-doplik')) o.querySelector('#za-doplik').onclick = P.zapiszDoPliku;
    if (powrot) o.querySelector('#za-wroc').onclick = powrot;
  };
  WO.ileZapisow = async () => { try { return await zBazy('readonly', m => m.count()); } catch (e) { return 0; } };

  // ---- Skróty klawiszowe ----
  WO.SKROTY = [
    ['S', 'Sklep', () => P.sklep()], ['K', 'Kontrakty', () => P.karty(undefined, undefined, null)], ['W', 'Wojsko', () => P.wojska(), 'wojsko'], ['D', 'Dyplomacja', () => P.dyplomacja(), 'dyplomacja'], ['P', 'Wpływy', () => WO.lista(), 'wplywy'],
    ['A', 'Arsenał', () => WO.arsenal(), 'arsenal'], ['U', 'Kraj', () => WO.krajOkno(), 'kraj'], ['G', 'Gospodarka', () => WO.gospodarka(), 'gospodarka'], ['N', 'Nauka', () => WO.nauka(), 'nauka'], ['H', 'Dowództwo', () => WO.dowodztwo(), 'wojsko'], ['L', 'Rywale i wydarzenia', () => WO.rywale(), 'dyplomacja'], ['R', 'Ranking', () => P.ranking(), 'ranking'], ['C', 'Zwycięstwo', () => WO.zwyciestwo('drogi')], ['T', 'Raport tury', () => P.raportTury(UI.ja)], ['F', 'Prognoza', () => WO.prognoza()], ['O', 'Porównanie państw', () => WO.porownanie()],
    ['B', 'Gazeta świata', () => WO.gazeta()], ['V', 'Włącz albo wyłącz dźwięk', () => WO.przelaczDzwiek()], ['Z', 'Cofnij ostatni ruch', () => P.cofnij()], ['E', 'Zakończ turę', () => P.koniecTury()], ['M', 'Menu', () => P.menuGry()]
  ];
  WO.skroty = function () {
    okno(`<h2>⌨️ Skróty klawiszowe</h2><div class="skroty">${WO.SKROTY.map(([k, n]) => `<span><kbd>${k}</kbd> ${esc(n)}</span>`).join('')}<span><kbd>Esc</kbd> Zamknij okno</span><span><kbd>?</kbd> Ta lista</span></div>
      <div class="stopka"><button class="glowny" data-zamknij>Zamknij</button></div>`, { klasa: 'waskie' });
  };
  // zwraca true, gdy klawisz coś zrobił
  WO.klawisz = function (e) {
    if (UI.faza !== 'gra' || !UI.ja || e.altKey || e.metaKey || e.target.closest('input, select, textarea') || $('.tlo-pytania, .dane-okno') || !$('#mysli').hidden) return false;
    const o = $('#okno'); if (o && !o.querySelector('.zamknij')) return false;   // okna, których nie wolno pominąć
    const k = e.key.toUpperCase();
    if (e.ctrlKey) { if (k === 'Z' && !e.shiftKey) { P.cofnij(); return true; } return false; }
    if (k === '?') { WO.skroty(); return true; }
    const S = WO.SKROTY.find(x => x[0] === k);
    if (!S || (S[3] && !M.widacPrzycisk(UI.stan, UI.ja, S[3]))) return false;
    S[2](); return true;
  };
});
