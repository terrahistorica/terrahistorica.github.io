// ============================================================================
//  MOCARSTWA – kampanie: wspólne okna (lista, okładka rozdziału, wynik, menu, zasady) i zapis w przeglądarce
//  Szkielet: js/kampanie/rdzen.js. Ekran każdej kampanii rysuje się sam: Z.KG.EKRANY[id] = {
//    wejdz(el, k, api)    el = pusty element na cały ekran (klasa kg-<id>); tu powstaje układ i obsługa kliknięć
//    odswiez()            opcjonalnie: przerysowanie (np. po zmianie rozmiaru okna)
//    wyjdz()              opcjonalnie: sprzątanie (zegary, animacje, nasłuch klawiatury)
//    zasady(k)            HTML objaśnienia „Jak grać” (h3, p, ul, table); jedyne miejsce na tłumaczenie zasad
//    okladka(k)           opcjonalnie: HTML wstępu do rozdziału w stylu kampanii (list, telegram, gazeta…); bez tego zwykły opis ze spisu
//    wynik(k)             opcjonalnie: HTML nad celami w oknie wyniku
//  }
//  api = { zapisz(), sprawdz() (po każdym ruchu: zapis i okno wyniku, gdy rozdział się skończył → true), menu(), cel(), zasady(),
//          okno(html, { klasa, zamykalne, poZamknieciu }) → element, zamknij(), pytaj(tekst, { tak, nie }) → Promise<bool>, komunikat(t, 'dobry' | 'blad' | ''), esc, dzwiek(nazwa) }
// ============================================================================
(function (global) {
  'use strict';
  const KG = global.Mocarstwa.KG, EKRANY = KG.EKRANY = KG.EKRANY || {}, PRE = 'gra-mocarstwa-kg-', KATALOG = (document.currentScript && document.currentScript.src || '').replace(/ekran\.js.*$/, ''), WERSJA = 1;
  const esc = t => String(t === undefined || t === null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const E = { k: null, kopia: null, gra: null, wyjscie: null, medale: null }; let korzen = null, scena = null, warstwa = null, wiesci = null;
  const dzwiek = n => { if (global.Dzwieki) global.Dzwieki.graj(n); };

  // ---- Zapis: jedna partia na kampanię ---------------------------------------------------------------------------------------------------------------
  const wczytaj = id => { try { const x = JSON.parse(localStorage.getItem(PRE + id) || 'null'); return x && x.w === WERSJA && x.k && KG.SPIS[id] ? x : null; } catch (e) { return null; } };
  const zapisz = () => { if (!E.k) return; try { localStorage.setItem(PRE + E.k.id, JSON.stringify({ w: WERSJA, t: Date.now(), k: E.k, kopia: E.kopia })); } catch (e) { /* bez pamięci przeglądarki gra działa dalej */ } };
  const usun = id => { try { localStorage.removeItem(PRE + id); } catch (e) { /* nic */ } };
  KG.zapisy = () => KG.KOLEJNOSC.map(id => [id, wczytaj(id)]).filter(x => x[1]).sort((a, b) => b[1].t - a[1].t).map(([id, x]) => ({ id, nr: x.k.nr, poz: x.k.poz, t: x.t }));

  // ---- Pliki kampanii wczytują się dopiero przy wejściu -----------------------------------------------------------------------------------------------
  const skrypt = p => new Promise((ok, zle) => { const s = document.createElement('script'); s.src = KATALOG + p; s.onload = ok; s.onerror = () => zle(new Error('Nie udało się wczytać pliku ' + p)); document.head.appendChild(s); });
  const styl = p => new Promise(ok => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = KATALOG + p; l.onload = l.onerror = ok; document.head.appendChild(l); });
  async function wczytajPliki(id) {
    if (!KG.GRY[id]) await skrypt(id + '.js');
    if (!EKRANY[id]) await Promise.all([styl(id + '.css'), skrypt(id + '-ekran.js')]);
  }
  KG.wczytajPliki = wczytajPliki;

  // ---- Okna ---------------------------------------------------------------------------------------------------------------------------------------------------
  function podstawa() {
    if (korzen) return; korzen = document.createElement('div'); korzen.id = 'kampania';
    korzen.innerHTML = '<div class="kg-scena"></div><div class="kg-warstwa" hidden></div><div class="kg-wiesci" role="status"></div>';
    [scena, warstwa, wiesci] = korzen.children; document.body.appendChild(korzen);
    warstwa.addEventListener('pointerdown', e => { if (e.target === warstwa && warstwa.dataset.zam === '1') zamknij(); });
  }
  let poZam = null;
  function okno(html, { klasa = '', zamykalne = true, poZamknieciu } = {}) {
    podstawa(); warstwa.hidden = false; warstwa.dataset.zam = zamykalne ? '1' : ''; warstwa.innerHTML = `<div class="kg-okno ${klasa}" role="dialog" aria-modal="true">${zamykalne ? '<button class="kg-x" aria-label="Zamknij">✕</button>' : ''}${html}</div>`;
    poZam = poZamknieciu || null; const o = warstwa.firstChild, x = o.querySelector('.kg-x'); if (x) x.onclick = zamknij; const f = o.querySelector('[data-focus],button.glowny'); if (f) f.focus({ preventScroll: true }); return o;
  }
  function zamknij() { if (!warstwa || warstwa.hidden) return; warstwa.hidden = true; warstwa.innerHTML = ''; const f = poZam; poZam = null; if (f) f(); }
  function komunikat(t, typ = '') { podstawa(); const d = document.createElement('div'); d.className = 'kg-wiesc ' + typ; d.textContent = t; wiesci.appendChild(d); while (wiesci.children.length > 3) wiesci.firstChild.remove(); setTimeout(() => d.classList.add('znika'), 3600); setTimeout(() => d.remove(), 4100); if (typ) dzwiek(typ); }
  const pytaj = (t, { tak = 'Tak', nie = 'Anuluj' } = {}) => new Promise(ok => { let w = false; const o = okno(`<p class="kg-pytanie">${esc(t)}</p><div class="kg-stopka"><button data-o="nie">${esc(nie)}</button><button data-o="tak" class="glowny">${esc(tak)}</button></div>`, { klasa: 'waskie', poZamknieciu: () => ok(w) }); o.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { w = b.dataset.o === 'tak'; zamknij(); }); });
  const celeHtml = k => `<ul class="kg-cele">${KG.cele(k).map(c => { const p = c.ok ? 1 : c.p !== undefined ? c.p : c.cel ? KG.ogr(c.jest / c.cel, 0, 1) : 0; return `<li class="${c.ok ? 'dobrze' : c.zle ? 'zle' : ''}"><span>${c.ok ? '✔' : '○'} ${esc(c.t)}</span><b>${esc(c.tekst !== undefined ? c.tekst : `${KG.liczba(c.jest, 1)} / ${KG.liczba(c.cel, 1)}`)}</b><i><i style="width:${Math.round(p * 100)}%"></i></i></li>`; }).join('')}</ul>`;
  KG.celeHtml = celeHtml;

  // ---- Wejście, okładka, wynik -----------------------------------------------------------------------------------------------------------------------------------
  const api = { zapisz, menu, cel: () => okladka(null), zasady, okno, zamknij, pytaj, komunikat, esc, dzwiek, celeHtml,
    sprawdz() { zapisz(); if (E.k && E.k.wynik) { wynik(); return true; } return false; } };
  function wejdz(nowy) {
    podstawa(); zamknij(); if (E.gra && E.gra.wyjdz) E.gra.wyjdz(); const X = KG.SPIS[E.k.id]; E.gra = EKRANY[E.k.id];
    korzen.className = 'kg-' + E.k.id; korzen.hidden = false; korzen.style.setProperty('--kg', X.kolor || '#d9a85a'); document.body.classList.add('w-kampanii');
    const swieza = document.createElement('div'); swieza.className = 'kg-scena'; scena.replaceWith(swieza); scena = swieza;   // nowy element: stare nasłuchy znikają
    zapisz(); E.gra.wejdz(scena, E.k, api); if (E.k.wynik) wynik(); else if (nowy) okladka(() => {});
  }
  const rozdz = k => KG.SPIS[k.id].rozdzialy[k.nr - 1];
  function okladka(po) {
    const k = E.k, X = KG.SPIS[k.id], R = rozdz(k), pw = KG.zostaloPowtorek(k);
    const o = okno(`<div class="kg-okladka">${E.gra.okladka ? E.gra.okladka(k) : `<h2>${esc(R.nazwa)}</h2><p>${esc(R.cel)}</p>`}</div><h3 class="kg-nr">Rozdział ${k.nr} z ${X.rozdzialy.length}: ${esc(R.nazwa)}</h3>${celeHtml(k)}
      <p class="kg-drobne">Poziom ${esc(KG.POZIOMY[k.poz].nazwa.toLowerCase())} · powtórki: ${pw === Infinity ? 'bez limitu' : pw}</p><div class="kg-stopka"><button data-z>📖 Jak grać</button><button class="glowny" data-d>${po ? 'Zaczynamy ▶' : 'Wróć do gry'}</button></div>`, { klasa: 'okladka', zamykalne: !po });
    o.querySelector('[data-d]').onclick = () => { zamknij(); if (po) po(); }; o.querySelector('[data-z]').onclick = () => zasady(() => okladka(po));
  }
  function zasady(po) { const o = okno(`<div class="kg-zasady"><h2>📖 Jak grać</h2>${E.gra.zasady ? E.gra.zasady(E.k) : ''}</div><div class="kg-stopka"><button class="glowny" data-d>Rozumiem</button></div>`, { klasa: 'szerokie', poZamknieciu: typeof po === 'function' ? po : null }); o.querySelector('[data-d]').onclick = zamknij; }
  function wynik() {
    const k = E.k, W = k.wynik, X = KG.SPIS[k.id], D = KG.GRY[k.id], dalej = KG.jestNastepny(k), pw = KG.zostaloPowtorek(k), ost = W.wygrana && KG.ostatni(k);
    const nowy = W.wygrana && !W.zapis && E.medale && E.medale.zapisz(KG.idMedalu(k.id, k.nr), k.poz, W.medal); if (!W.zapis) { W.zapis = 1; dzwiek(W.wygrana ? (ost ? 'zwyciestwo' : 'osiagniecie') : 'porazka'); } zapisz();
    const med = k.medale.slice(0, k.nr - 1).concat(W.medal), powt = pw > 0 && (!W.wygrana || W.medal < 3) && E.kopia;
    const o = okno(`<div class="kg-wynik ${W.wygrana ? 'wygrana' : 'porazka'}"><div class="kg-duzy">${W.wygrana ? KG.ZNAK[W.medal] : '🏳️'}</div><h2>${esc(ost ? X.nazwa + ': koniec' : rozdz(k).nazwa)}</h2><p>${esc(W.tekst)}</p>${ost && D.epilog ? `<p class="kg-epilog">${esc(D.epilog(k))}</p>` : ''}${E.gra.wynik ? E.gra.wynik(k) : ''}${nowy ? '<p class="kg-nowy">Nowy najlepszy medal</p>' : ''}</div>
      ${celeHtml(k)}<p class="kg-kropki">${X.rozdzialy.map((r, i) => `<span title="${esc(r.nazwa)}">${med[i] ? KG.ZNAK[med[i]] : i === k.nr - 1 && !W.wygrana ? '✕' : '○'}</span>`).join('')}</p>
      <div class="kg-stopka"><button data-o="lista">📚 Kampanie</button>${powt ? `<button data-o="powt" class="${W.wygrana ? '' : 'glowny'}">🔁 Powtórz rozdział${pw === Infinity ? '' : ` (${pw})`}</button>` : ''}${dalej ? `<button data-o="dalej" class="glowny">Rozdział ${k.nr + 1} ▶</button>` : ''}</div>`, { klasa: 'okno-wyniku', zamykalne: false });
    o.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const x = b.dataset.o; if (x === 'powt') powtorz(); else if (x === 'dalej') { KG.nastepny(k); E.kopia = JSON.stringify(k); wejdz(true); } else { if (!dalej && !powt) usun(k.id); wyjdz('lista'); } });
  }
  function powtorz() { const n = E.kopia && KG.powtorz(E.kopia, E.k.powt); if (!n) { komunikat('Nie ma już powtórek.', 'blad'); return; } E.k = n; wejdz(true); }
  function wyjdz(gdzie) { zapisz(); zamknij(); if (E.gra && E.gra.wyjdz) E.gra.wyjdz(); E.gra = null; E.k = null; korzen.hidden = true; scena.innerHTML = ''; document.body.classList.remove('w-kampanii'); if (E.wyjscie) E.wyjscie(gdzie); }
  function menu() {
    const k = E.k, X = KG.SPIS[k.id], pw = KG.zostaloPowtorek(k);
    const o = okno(`<h2>${X.ikona} ${esc(X.nazwa)}</h2><p class="kg-drobne">Rozdział ${k.nr}: ${esc(rozdz(k).nazwa)}</p><div class="kg-menu"><button data-m="graj" class="glowny">▶ Graj dalej</button><button data-m="cel">🎯 Cel rozdziału</button><button data-m="zasady">📖 Jak grać</button>${pw > 0 && E.kopia ? `<button data-m="powt">🔁 Zacznij rozdział od nowa${pw === Infinity ? '' : ` (${pw})`}</button>` : ''}<button data-m="wyjdz">🚪 Zapisz i wyjdź</button></div>`, { klasa: 'waskie' });
    o.querySelectorAll('[data-m]').forEach(b => b.onclick = async () => { const m = b.dataset.m; if (m === 'graj') zamknij(); else if (m === 'cel') okladka(null); else if (m === 'zasady') zasady(); else if (m === 'wyjdz') wyjdz('menu'); else if (await pytaj('Zacząć rozdział od nowa? Postęp tego rozdziału przepadnie.', { tak: 'Od nowa' })) powtorz(); });
  }

  // ---- Wejście z zewnątrz ----------------------------------------------------------------------------------------------------------------------------------------
  // wyjscie(gdzie: 'menu' | 'lista'); medale = { zapisz(id, poz, medal) → czy nowy najlepszy, dla(id) → { poziom: medal } }
  KG.ustaw = x => Object.assign(E, x);
  KG.zacznij = async function (id, ust) { podstawa(); await wczytajPliki(id); E.k = KG.nowa(id, Object.assign({ ziarno: Date.now() }, ust)); E.kopia = JSON.stringify(E.k); wejdz(true); };
  KG.wznow = async function (id) { const x = wczytaj(id); if (!x) return false; podstawa(); await wczytajPliki(id); E.k = x.k; E.kopia = x.kopia; wejdz(false); return true; };
  KG.partia = () => E.k; KG.oknoOtwarte = () => !!(warstwa && !warstwa.hidden); KG.wejdzZ = (k, okl) => { E.k = k; E.kopia = JSON.stringify(k); wejdz(!!okl); };

  // ---- Lista kampanii i wybór poziomu -------------------------------------------------------------------------------------------------------------------------------
  const medal = r => Math.max(0, ...Object.values(E.medale ? E.medale.dla(r) : {}));
  KG.medaleKampanii = id => KG.SPIS[id].rozdzialy.map((r, i) => medal(KG.idMedalu(id, i + 1)));
  KG.ileUkonczonych = () => KG.KOLEJNOSC.filter(id => medal(KG.idMedalu(id, KG.SPIS[id].rozdzialy.length))).length;
  const kropki = l => l.map(x => (x ? KG.ZNAK[x] : '○')).join(' ');
  // otworz(html, klasa) → element okna (z gry głównej albo z podglądu)
  KG.lista = function (otworz, wstecz) {
    const zap = Object.fromEntries(KG.zapisy().map(z => [z.id, z]));
    const o = otworz(`<h2>📚 Kampanie</h2><div class="kg-karty">${KG.KOLEJNOSC.map(id => { const X = KG.SPIS[id], z = zap[id]; return `<button class="kg-karta" data-id="${id}" style="--kg:${X.kolor}"><span class="kg-ik">${X.ikona}</span><b>${esc(X.nazwa)}</b><em>${esc(X.gatunek)}</em><p>${esc(X.opis)}</p><small>${z ? `<strong>▶ Rozdział ${z.nr} z ${X.rozdzialy.length}</strong>` : `${X.rozdzialy.length} rozdziałów`}</small><small>${kropki(KG.medaleKampanii(id))}</small></button>`; }).join('')}</div><div class="kg-stopka"><button data-w>← Wstecz</button></div>`, 'szerokie');
    o.querySelectorAll('[data-id]').forEach(b => b.onclick = () => KG.wybor(b.dataset.id, otworz, () => KG.lista(otworz, wstecz))); o.querySelector('[data-w]').onclick = wstecz;
  };
  const wyb = { poz: 'sredni', w: {} };
  KG.wybor = function (id, otworz, wstecz) {
    const X = KG.SPIS[id], z = wczytaj(id), W = X.wybor, w = W && (wyb.w[id] || W.l[0].id), ten = W && W.l.find(x => x.id === w);
    const o = otworz(`<div class="kg-wybor" style="--kg:${X.kolor}"><h2>${X.ikona} ${esc(X.nazwa)} <em>${esc(X.gatunek)}</em></h2><p>${esc(X.opis)}</p>
      ${W ? `<h3>${esc(W.t)}</h3><div class="kg-opcje">${W.l.map(x => `<button data-wyb="${x.id}" class="${x.id === w ? 'wybrany' : ''}">${esc(x.n)}</button>`).join('')}</div>${ten.op ? `<p class="kg-drobne">${esc(ten.op)}</p>` : ''}` : ''}
      <h3>Poziom trudności</h3><div class="kg-opcje">${Object.entries(KG.POZIOMY).map(([p, P]) => `<button data-poz="${p}" class="${p === wyb.poz ? 'wybrany' : ''}">${esc(P.nazwa)}</button>`).join('')}</div><p class="kg-drobne">${esc(KG.POZIOMY[wyb.poz].opis)}</p>
      <h3>Rozdziały</h3><ol class="kg-rozdzialy">${X.rozdzialy.map((r, i) => { const m = E.medale ? E.medale.dla(KG.idMedalu(id, i + 1))[wyb.poz] || 0 : 0; return `<li><b>${esc(r.nazwa)}</b><span>${esc(r.cel)}</span><i>${m ? KG.ZNAK[m] : '○'}</i></li>`; }).join('')}</ol></div>
      <div class="kg-stopka"><button data-w>← Wstecz</button>${z ? `<button data-wznow class="glowny">▶ Wznów rozdział ${z.k.nr} (${esc(KG.POZIOMY[z.k.poz].nazwa.toLowerCase())})</button>` : ''}<button data-start class="${z ? '' : 'glowny'}">${z ? 'Zacznij od nowa' : 'Rozpocznij ▶'}</button></div>`, 'srednie');
    const jeszcze = () => KG.wybor(id, otworz, wstecz), blad = e => komunikat(e.message, 'blad');
    o.querySelectorAll('[data-wyb]').forEach(b => b.onclick = () => { wyb.w[id] = b.dataset.wyb; jeszcze(); }); o.querySelectorAll('[data-poz]').forEach(b => b.onclick = () => { wyb.poz = b.dataset.poz; jeszcze(); });
    o.querySelector('[data-w]').onclick = wstecz; o.querySelector('[data-start]').onclick = async () => { if (z && !await pytaj('Zacząć kampanię od nowa? Poprzedni zapis tej kampanii przepadnie.', { tak: 'Od nowa' })) return; KG.zacznij(id, { poz: wyb.poz, wybor: w }).catch(blad); };
    const q = o.querySelector('[data-wznow]'); if (q) q.onclick = () => KG.wznow(id).catch(blad);
  };
  let zmiana = 0; global.addEventListener('resize', () => { clearTimeout(zmiana); zmiana = setTimeout(() => { if (E.gra && E.gra.odswiez) E.gra.odswiez(); }, 120); });
  document.addEventListener('keydown', e => { if (!E.gra || e.key !== 'Escape' || e.defaultPrevented) return; if (KG.oknoOtwarte()) { if (warstwa.dataset.zam === '1') zamknij(); } else menu(); });
})(window);
