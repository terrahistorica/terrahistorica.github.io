// ============================================================================
//  MOCARSTWA – oprawa: gazeta świata, osiągnięcia, film z partii, ustawienia dźwięku i ruchu, dźwięki po ruchach gracza
//  Dane: js/kronika-partii.js, dźwięki: js/dzwieki.js, ruch: js/mapa-ruch.js. Objaśnienia: js/opisy.js.
// ============================================================================
(window.OknoWplywowDodatki = window.OknoWplywowDodatki || []).push(WO => {
  'use strict';
  const P = WO.P, { M, UI, GM, okno, temat, esc, kropka, narod, tury, zamknijOkno, renderuj, komunikat } = P, D = window.Dzwieki, $ = s => document.querySelector(s);
  const graj = n => D && D.graj(n);

  // ---- Dźwięki po ruchach -----------------------------------------------------------------------------------------------------
  const DZWIEK = {
    buduj: 'budowa', rozbuduj: 'budowa', rozbudujHurt: 'budowa', rozbudujMiasto: 'budowa', umocnijMiasto: 'budowa', miasto: 'budowa', umocnij: 'budowa', postaw: 'budowa', kolej: 'budowa', linia: 'budowa', stacja: 'budowa', baza: 'budowa', odbuduj: 'budowa', przedmiescia: 'budowa', fuzja: 'budowa',
    kontrakt: 'kasa', eksport: 'kasa', sprzedaj: 'kasa', sprzedajBudynek: 'kasa', inwestuj: 'kasa', ulepszInwestycje: 'kasa', wykupFirme: 'kasa', gielda: 'kasa', kopalniaZag: 'kasa', ulepszKopalnieZag: 'kasa', bankWplac: 'kasa', bankSprzedaj: 'kasa', zloto: 'kasa', kredyt: 'kasa', zamow: 'kasa', ofertaBroni: 'kasa',
    wojna: 'wojna', mobilizacja: 'wojna', atak: 'bitwa', szturm: 'bitwa', specjalna: 'bitwa', cwiczenia: 'bitwa', uderzenie: 'wybuch', wiadomosc: 'wiadomosc', sojusz: 'pokoj', zgoda: 'pokoj'
  };
  WO.poAkcji = function (a, w) {
    if (!w.ok) graj('blad'); else if ((w.zadania || []).length) graj('osiagniecie'); else if (a.typ === 'pokoj' && w.zgoda !== false) graj('pokoj'); else if (w.zgoda === false || w.udana === false) graj('blad'); else if (DZWIEK[a.typ]) graj(DZWIEK[a.typ]); else if (w.tekst) graj('dobry');
    clearTimeout(WO._osi); WO._osi = setTimeout(WO.sprawdzOsiagniecia, 250);
  };
  const znaneWojny = {};
  WO.dzwiekTury = function (n) {
    const s = UI.stan, w = M.wrogowie(s, n), bylo = znaneWojny[n]; znaneWojny[n] = w.slice();
    if (bylo && w.some(x => !bylo.includes(x))) graj('wojna'); else if (bylo && bylo.length && !w.length) graj('pokoj'); else if ((s.gaz || []).some(g => g.co === 'uderzenie' && g.r >= s.runda - 1)) graj('wybuch'); else graj('tura');
    if (M.wiadomosci(s, n).some(x => x.r === s.runda)) setTimeout(() => graj('wiadomosc'), 900);
    setTimeout(WO.sprawdzOsiagniecia, 400);
  };
  WO.dzwiekKonca = (k, n) => { const l = k ? [k.zwyciezca].concat(k.razem || []) : [], ja = n || Object.keys(UI.stan.narody).find(x => narod(x).gracz === 'czlowiek'); setTimeout(() => graj(l.includes(ja) ? 'zwyciestwo' : 'porazka'), 200); WO.sprawdzOsiagniecia(); };
  WO.nastroj = () => { if (!D) return; if (UI.faza === 'menu' || !UI.stan) D.nastroj('menu', '2026'); else D.nastroj(UI.ja && M.wrogowie(UI.stan, UI.ja).length ? 'wojna' : 'pokoj', UI.stan.rok < 1960 ? '1936' : '2026'); };

  // ---- Dźwięk i ruch: ustawienia ----
  WO.ustawienia = function (powrot) {
    const u = D.stan(), suw = (k, nazwa) => `<label class="op-suwak"><span>${nazwa}</span><input type="range" min="0" max="100" step="5" value="${Math.round(u[k] * 100)}" data-suwak="${k}"><b>${Math.round(u[k] * 100)}%</b></label>`;
    const o = okno(`<h2>🔊 Dźwięk i ruch</h2>
      <label class="przelacznik-rozb"><input type="checkbox" id="op-wl" ${u.wl ? 'checked' : ''}> Dźwięk włączony</label>
      ${suw('d', 'Dźwięki')}${suw('m', 'Muzyka')}
      <label class="przelacznik-rozb"><input type="checkbox" id="op-ruch" ${GM.ruch() ? 'checked' : ''}> Ruch na mapie: statki, pociągi, samoloty i fronty</label>
      <div class="stopka"><button class="glowny" id="op-ok">Gotowe</button></div>`, { klasa: 'waskie', zamykalne: !powrot });
    o.querySelector('#op-wl').onchange = e => { D.ustaw({ wl: e.target.checked }); graj('dobry'); };
    o.querySelectorAll('[data-suwak]').forEach(x => { x.oninput = () => { D.ustaw({ [x.dataset.suwak]: x.value / 100 }); x.nextElementSibling.textContent = x.value + '%'; }; x.onchange = () => { if (x.dataset.suwak === 'd') graj('dobry'); }; });
    o.querySelector('#op-ruch').onchange = e => GM.ustawRuch(e.target.checked);
    o.querySelector('#op-ok').onclick = () => (powrot ? powrot() : zamknijOkno());
  };
  WO.przelaczDzwiek = () => { const wl = !D.stan().wl; D.ustaw({ wl }); komunikat(wl ? '🔊 Dźwięk włączony.' : '🔇 Dźwięk wyłączony.'); };

  // ---- Gazeta świata ----
  const zm = v => `<b class="${v > 0 ? 'gaz-gora' : v < 0 ? 'gaz-dol' : ''}">${v > 0.0005 ? '▲' : v < -0.0005 ? '▼' : '='} ${M.liczba(Math.abs(v) * 100, 1)}%</b>`;
  WO.gazeta = function () {
    const s = UI.stan, G = M.gazeta(s, UI.ja);
    const o = okno(`<article class="gaz"><header><small>Nr ${G.nr}</small><h2>${esc(G.nazwa)}</h2><small>${esc(G.data)}</small></header>
      <section class="gaz-glowna"><span class="gaz-ikona">${G.glowna.i}</span><h3>${esc(G.glowna.t)}</h3>${G.glowna.o ? `<p>${esc(G.glowna.o)}</p>` : ''}</section>
      <div class="gaz-szpalty"><div>${G.reszta.map(x => `<section><h4>${x.i} ${esc(x.t)}</h4>${x.o ? `<p>${esc(x.o)}</p>` : ''}</section>`).join('') || '<section><p>Innych wiadomości brak.</p></section>'}</div>
      <aside>${G.ceny.length ? `<h4>Ceny na świecie</h4><ul>${G.ceny.map(x => `<li><span>${esc(M.SUROWCE[x.s].nazwa)}</span>${zm(x.v)}</li>`).join('')}</ul>` : ''}
        ${G.twoje.length ? `<h4>Z kraju: ${esc(narod(UI.ja).nazwa)}</h4>${G.twoje.map(x => `<p>${esc(x)}</p>`).join('')}` : ''}
        <h4>Ogłoszenia drobne</h4>${G.ogloszenia.map(x => `<p><i>${esc(x)}</i></p>`).join('')}<h4>Horoskop dla rządzących</h4><p>${esc(G.horoskop)}</p></aside></div></article>
      <div class="stopka"><button class="glowny" data-zamknij>Zamknij</button></div>`, { klasa: 'srednie gaz-okno' });
    o.scrollTop = 0; graj('wiadomosc');
  };
  WO.gazetaNaglowek = () => { const G = M.gazeta(UI.stan, UI.ja); return `<button class="gaz-pasek" data-gazeta><small>${esc(G.nazwa)}</small><b>${G.glowna.i} ${esc(G.glowna.t)}</b><span>Czytaj →</span></button>`; };

  // ---- Osiągnięcia: pamięć przeglądarki, wspólne dla wszystkich partii ----
  const KLUCZ = 'gra-mocarstwa-osiagniecia';
  const zdobyte = () => { try { const z = JSON.parse(localStorage.getItem(KLUCZ)); return z && typeof z === 'object' ? z : {}; } catch (e) { return {}; } };
  WO.ileOsiagniec = () => { const z = zdobyte(); return M.OSIAGNIECIA.filter(x => z[x.id]).length; };
  WO.sprawdzOsiagniecia = function () {
    const s = UI.stan, ja = UI.ja; if (!s || !ja || UI.faza !== 'gra' || M.jestMisja(s) || narod(ja).gracz !== 'czlowiek') return; const z = zdobyte(), n = M.noweOsiagniecia(s, ja, Object.keys(z)); if (!n.length) return;
    for (const x of n) z[x.id] = { d: new Date().toLocaleDateString('pl-PL'), k: narod(ja).nazwa }; try { localStorage.setItem(KLUCZ, JSON.stringify(z)); } catch (e) { return; }
    n.slice(0, 3).forEach((x, i) => setTimeout(() => { komunikat(`🏅 Osiągnięcie: ${x.i} ${x.t}`, 'zadanie', 6000); if (!i) graj('osiagniecie'); }, i * 500));
  };
  WO.osiagniecia = function (powrot) {
    const z = zdobyte(), l = M.OSIAGNIECIA.slice().sort((a, b) => !!z[b.id] - !!z[a.id]);
    const o = okno(`<h2>🏅 Osiągnięcia <small>${WO.ileOsiagniec()} z ${M.OSIAGNIECIA.length}</small></h2>
      <div class="osi">${l.map(x => `<div class="${z[x.id] ? 'jest' : ''}"><span>${z[x.id] ? x.i : '🔒'}</span><div><b>${esc(x.t)}</b><small>${esc(x.o)}</small>${z[x.id] ? `<small class="zloty">${esc(z[x.id].d)} · ${esc(z[x.id].k)}</small>` : ''}</div></div>`).join('')}</div>
      <div class="stopka"><button class="glowny" id="osi-ok">Zamknij</button></div>`, { klasa: 'srednie', zamykalne: !powrot });
    o.querySelector('#osi-ok').onclick = () => (powrot ? powrot() : zamknijOkno());
  };

  // ---- Film z partii: ta sama mapa, tura po turze ----
  let film = null;
  WO.film = function (powrot) {
    const s = UI.stan, F = s.film; if (!F || s.runda - F.od < 1) { komunikat('Film będzie gotowy po pierwszej turze.', 'blad'); return; }
    const faza = UI.faza, d = document.createElement('div'); zamknijOkno(); UI.faza = 'film'; document.body.classList.add('tryb-film'); d.id = 'film';
    d.innerHTML = `<div class="film-gora"><b id="film-data"></b><div id="film-co"></div></div><div class="film-dol"><button id="film-start" aria-label="Od początku">⏮</button><button id="film-gra" class="glowny" aria-label="Odtwarzaj albo zatrzymaj">⏸</button><input type="range" id="film-os" min="${F.od}" max="${s.runda}" value="${F.od}" aria-label="Tura"><button id="film-tempo" aria-label="Szybkość">1×</button><button id="film-koniec">✕ Koniec</button></div>`;
    document.body.appendChild(d); film = { r: F.od, gra: true, tempo: 1, zegar: null }; GM.swiat();
    const pokaz = () => {
      GM.odswiez(M.filmStan(s, film.r), { ja: null, film: true }); d.querySelector('#film-data').textContent = `${M.dataTury(s, film.r)} · tura ${film.r}`; d.querySelector('#film-os').value = film.r;
      const l = M.filmZdarzenia(s, film.r); d.querySelector('#film-co').innerHTML = l.slice(0, 5).map(x => `<div>${esc(x)}</div>`).join('') + (l.length > 5 ? `<div class="wyciszony">i jeszcze ${l.length - 5}</div>` : ''); return l.length;
    };
    const krok = () => { clearTimeout(film.zegar); if (!film.gra) return; const ile = pokaz(); if (film.r >= s.runda) { film.gra = false; przycisk(); return; } film.zegar = setTimeout(() => { film.r++; krok(); }, (ile ? 1700 : 700) / film.tempo); };
    const przycisk = () => { d.querySelector('#film-gra').textContent = film.gra ? '⏸' : '▶'; };
    d.querySelector('#film-gra').onclick = () => { film.gra = !film.gra; if (film.gra && film.r >= s.runda) film.r = F.od; przycisk(); krok(); };
    d.querySelector('#film-start').onclick = () => { film.r = F.od; pokaz(); krok(); };
    d.querySelector('#film-os').oninput = e => { film.r = +e.target.value; film.gra = false; przycisk(); clearTimeout(film.zegar); pokaz(); };
    d.querySelector('#film-tempo').onclick = e => { film.tempo = film.tempo >= 4 ? 1 : film.tempo * 2; e.target.textContent = film.tempo + '×'; };
    const koniec = () => { clearTimeout(film.zegar); film = null; d.remove(); document.removeEventListener('keydown', esc1, true); document.body.classList.remove('tryb-film'); UI.faza = faza; if (UI.ja && faza === 'gra') renderuj(); else GM.odswiez(s, { ja: UI.ja }); if (powrot) powrot(); };
    const esc1 = e => { if (e.key === 'Escape') { e.stopPropagation(); koniec(); } else if (e.key === ' ') { e.preventDefault(); d.querySelector('#film-gra').click(); } }; document.addEventListener('keydown', esc1, true);
    d.querySelector('#film-koniec').onclick = koniec; krok();
  };
  WO.obsluzOprawe = o => { o.querySelectorAll('[data-gazeta]').forEach(b => b.onclick = () => WO.gazeta()); o.querySelectorAll('[data-film]').forEach(b => b.onclick = () => WO.film(() => WO.zwyciestwo('historia'))); };
});
