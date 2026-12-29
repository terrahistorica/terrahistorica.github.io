// ============================================================================
//  Kto, gdzie, kiedy – ekrany: teczki (lista), tablica (zagadka) i wynik. Adres: #<id>.
//  Zaznaczenia gracza: st.zn = [[e * E + f, 1 albo -1]…] w kolejności stawiania. Niedokończone sprawy: localStorage „th-kgk”, medale: Kartoteka.
//  Podpowiedzi liczy LOGIKA.krok z tego, co gracz ma już na tablicy.
//  Nowe rodzaje zagadek (mapa, scena, gdzie, klatki, tłum, rozkład, przeprawa, podarty) są w typy/*.js, opis w typy/wspolne.js.
// ============================================================================
(function () {
  'use strict';
  const Z = ZAGADKI, L = LOGIKA, el = document.getElementById('gra'), GRA = 'kto-gdzie-kiedy', KL = 'th-kgk', esc = TH.esc;
  const RODZAJE = { tabela: ['Tabela', '<path d="M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16"/>'], plan: ['Plan', '<path d="M12 21s-6-6.500-6-11a6 6 0 0 1 12 0c0 4.500-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>'], os: ['Oś czasu', '<path d="M2 12h20"/><circle cx="6" cy="12" r="2.500"/><circle cx="12" cy="12" r="2.500"/><circle cx="18" cy="12" r="2.500"/>'], klamcy: ['Kto kłamie', '<path d="M3 4h12v8H9l-4 3v-3H3zM17 8h4v8h-2v3l-4-3h-5v-1.500"/>'] };
  const ik = d => `<svg class="ikona" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  TH.pasek();
  Z.LISTA.forEach(z => (z.kat || []).forEach(k => { if (k.mapa) k.xy = k.mapa[1].map(n => MAPKI[k.mapa[0]].p[n]); }));
  let zapis = Object.assign({ stany: {} }, TH.pamiec.czytaj(KL, {})), b = null;
  const NOWE = TYPY.LISTA, WSZ = [...NOWE, ...Z.LISTA];
  const pisz = () => TH.pamiec.pisz(KL, zapis), wyniki = () => TH.kartoteka.gra(GRA), duza = t => t[0].toUpperCase() + t.slice(1);
  const medal = st => st.podp + st.zle === 0 ? 3 : st.podp + st.zle <= 2 ? 2 : 1;

  // ── teczki ────────────────────────────────────────────────────────────────
  function teczki() {
    odejdz(); document.title = 'Kto, gdzie, kiedy – Terra Historica'; document.body.dataset.z = '';
    const w = wyniki(), gotowe = WSZ.filter(z => w[z.id]).length, stan = z => { const x = w[z.id]; return x ? `<i class="medal m${x.medal}"></i>${TH.MEDALE[x.medal]}` : zapis.stany[z.id] ? 'zaczęta' : ''; };
    el.innerHTML = `<div class="lista"><header class="tytul"><h1>Kto, gdzie, kiedy</h1><p>Osiem rodzajów śledztw i klasyczna dedukcja. Wystarczy patrzeć i myśleć, dat nie trzeba znać na pamięć.</p><p class="licznik"><b>${gotowe}</b> z ${WSZ.length} zagadek</p><p class="tyt-g"><button type="button" class="linkowy" data-o="ogolne">Jak grać</button><button type="button" class="linkowy" data-o="jak">Zasady tabeli</button><button type="button" class="linkowy" data-o="notes">Notes śledczego</button></p></header>
      ${TYPY.GRUPY.map(([n, l]) => `<h2 class="dzial-n">${n}</h2><div class="rodzaje">${l.map(r => { const T = TYPY[r]; return `<section class="rodz th-karta" aria-labelledby="r-${r}"><div class="rys" aria-hidden="true">${T.obrazek}</div><h3 id="r-${r}">${T.nazwa}</h3><p>${T.opis}</p><ol>${NOWE.filter(z => z.rodzaj === r).map(z => `<li><a href="#${z.id}" class="p${z.poziom} ${w[z.id] ? 'gotowa' : ''}"><i class="szpilka"></i><span><b>${z.tytul}</b><small>${TYPY.POZIOMY[z.poziom - 1]}${stan(z) ? `<span>${stan(z)}</span>` : ''}</small></span></a></li>`).join('')}</ol></section>`; }).join('')}</div>`).join('')}
      <h2 class="dzial-n" id="klasyczna">Klasyczna dedukcja <small>wskazówki i tabela</small></h2>
      ${Z.TECZKI.map((t, i) => `<section class="teczka th-karta t${i}" aria-labelledby="t${i}"><div class="t-nagl"><h2 id="t${i}">${t.nazwa}</h2><span>${t.stopien}</span></div><div class="sprawy">${Z.LISTA.filter(z => z.teczka === i).map(z => { const x = w[z.id]; return `<a class="sprawa ${x ? 'gotowa' : ''}" href="#${z.id}"><i class="szpilka"></i><span class="s-gora"><span>${z.rok}</span><span>${ik(RODZAJE[z.rodzaj][1])}${RODZAJE[z.rodzaj][0]}</span></span><b>${z.tytul}</b><span class="s-m">${z.miejsce}</span><span class="s-stan">${x ? `<i class="medal m${x.medal}"></i>${TH.MEDALE[x.medal]}` : zapis.stany[z.id] ? 'zaczęta' : 'nierozwiązana'}</span></a>`; }).join('')}</div></section>`).join('')}</div>`;
  }
  const OKNA = {
    ogolne: `<h2>Jak grać</h2><p>U góry jest osiem rodzajów śledztw, po cztery zagadki od łatwej do bardzo trudnej. Każdy rodzaj ma własne zasady. Przeczytasz je przy zagadce, po kliknięciu „Jak grać”.</p><p>Niżej jest klasyczna dedukcja: lista wskazówek i tabela.</p><h3>Medale</h3><p>Złoto jest za rozwiązanie bez podpowiedzi i bez błędu. Srebro jest, gdy było ich razem jedno lub dwa. Potem jest brąz. Czas niczego nie zabiera.</p><h3>Podpowiedź</h3><p>Uczy sposobu i mówi, gdzie patrzeć. Nie poda odpowiedzi.</p><h3>Co jest prawdą</h3><p>Osoby i same zagadki są wymyślone. Miejsce, czas i realia są prawdziwe. Po rozwiązaniu przeczytasz, co się wtedy naprawdę działo.</p><button type="button" class="th-przycisk" data-zamknij>Gramy</button>`,
    jak: `<h2>Jak grać</h2><p>Każda zagadka ma dokładnie jedno rozwiązanie. Da się do niego dojść krok po kroku, bez zgadywania.</p>
      <h3>Tablica</h3><p>Pole łączy dwie rzeczy, na przykład osobę i dzień. Kliknij raz, żeby postawić <b class="zn-x">✗</b> (na pewno nie). Kliknij drugi raz, żeby postawić <b class="zn-t">✓</b> (na pewno tak). Trzecie kliknięcie czyści pole. Po ✓ reszta wiersza i kolumny wykreśla się sama.</p>
      <h3>Plan i oś czasu</h3><p>Wybierz osobę, a potem kliknij miejsce. To to samo, co ✓ na tablicy. Miejsca wykluczone dla wybranej osoby są przygaszone.</p>
      <h3>Kto kłamie</h3><p>Każda kolumna to jedno założenie: „przyjmijmy, że to ta osoba”. Oceń w niej zdania jako prawdę albo fałsz i sprawdź, czy zgadza się liczba kłamstw.</p>
      <h3>Medale</h3><p>Złoto jest za rozwiązanie bez podpowiedzi i bez błędnego sprawdzenia. Srebro jest, gdy było ich razem jedno lub dwa. Potem jest brąz. Czas niczego nie zabiera.</p>
      <h3>Podpowiedź</h3><p>Powie, której wskazówki użyć teraz i jak o niej myśleć. Nie poda odpowiedzi. Jeśli na tablicy jest błąd, pokaże, gdzie go szukać.</p>
      <h3>Co jest prawdą</h3><p>Osoby i same zagadki są wymyślone. Miejsce, czas i realia są prawdziwe. Po rozwiązaniu przeczytasz, co się wtedy naprawdę działo.</p><button type="button" class="th-przycisk" data-zamknij>Gramy</button>`,
    notes: `<h2>Notes śledczego</h2><p>Siedem sposobów, które wystarczą do każdej zagadki. Zaglądanie tutaj nic nie kosztuje.</p><ol class="notes">
      <li><b>Zacznij od pewnych</b><p>Najpierw wskazówki, które mówią wprost: „tak” albo „nie”. Każde ✓ wykreśla od razu całą resztę.</p></li>
      <li><b>Zostało jedno pole</b><p>Gdy w wierszu albo kolumnie jest tylko jedno wolne pole, tam musi być ✓.</p></li>
      <li><b>Dwa imiona tej samej osoby</b><p>Jeśli Anna pojechała do Wilna, to „Anna” i „osoba z Wilna” znaczą to samo. Każde wykreślenie przy Annie przepisz do Wilna i na odwrót.</p></li>
      <li><b>Kolejność obcina brzegi</b><p>„A przed B” znaczy, że A nie jest ostatnie, a B nie jest pierwsze. Im więcej już wykreślone, tym mocniej to działa, więc wracaj do takich wskazówek.</p></li>
      <li><b>Dokładny odstęp</b><p>„Dwa dni później” sprawdzaj parami: dla każdego wolnego dnia pierwszej osoby zobacz, czy wolny jest dzień drugiej. Jeśli nie, wykreśl.</p></li>
      <li><b>Dwoje na dwa miejsca</b><p>Gdy dwie osoby mają razem tylko dwa wolne miejsca, zajmą właśnie je. U wszystkich innych możesz te miejsca wykreślić.</p></li>
      <li><b>Załóżmy, że…</b><p>Gdy nic prostszego nie zostało, przyjmij jedno pole na próbę i idź dalej. Sprzeczność znaczy, że założenie było złe. Wtedy stawiasz tam ✗.</p></li></ol>
      <h3>Gdy ktoś kłamie</h3><p>Szukaj dwóch zdań, które nie mogą być prawdziwe naraz: jedno z nich jest fałszywe. Szukaj też zdań, które się nawzajem potwierdzają: są albo oba prawdziwe, albo oba fałszywe. Potem policz kłamstwa.</p><button type="button" class="th-przycisk" data-zamknij>Wracam</button>`
  };
  el.addEventListener('click', e => { const x = e.target.closest('[data-o]'); if (x && (OKNA[x.dataset.o] || x.dataset.o === 'typ')) TH.okno(x.dataset.o === 'typ' && b ? `<h2>${TYPY[b.z.rodzaj].nazwa}</h2>${TYPY[b.z.rodzaj].jak}<h3>Medale</h3><p>Złoto: bez podpowiedzi i bez błędu. Srebro: razem jedno lub dwa. Czas niczego nie zabiera.</p><button type="button" class="th-przycisk" data-zamknij>Gramy</button>` : OKNA[x.dataset.o]); });

  // ── zagadka: część wspólna ────────────────────────────────────────────────
  const nowy = () => ({ zn: [], uz: [], kl: {}, wsk: null, podp: 0, zle: 0, rady: 0, czas: 0, pod: null });
  function odejdz() { if (!b) return; b.st.czas = b.zegar.czas(); b.zegar.koniec(); if (b.ruszona) { zapis.stany[b.z.id] = b.st; pisz(); } b = null; }
  function sprawa(z) {
    odejdz(); const st = Object.assign(nowy(), zapis.stany[z.id]), kl = z.rodzaj === 'klamcy';
    b = { z, st, m: kl ? null : L.model(z), hist: [], ruszona: !!zapis.stany[z.id], osoba: 0, blok: 0, wn: 0, zegar: TH.zegar(st.czas, s => { const c = el.querySelector('.zegar b'); if (c) c.textContent = TH.mmss(s); }) };
    document.title = `${z.tytul} – Kto, gdzie, kiedy`; document.body.dataset.z = z.teczka;
    el.innerHTML = `<div class="stol-z r-${z.rodzaj}"><header class="nagl"><a class="wroc" href="#">‹ Zagadki</a><div><p>${z.miejsce}</p><h1>${z.tytul}</h1></div><div class="zegar" title="Czas nie wpływa na medal"><b>0:00</b><span>bez pośpiechu</span></div></header>
      <p class="wstep">${z.wstep} <button type="button" class="linkowy" data-o="jak">Jak grać</button></p>
      ${kl ? '<section class="zeznania th-karta" id="tab" aria-label="Zeznania"></section>' : `<div class="uklad"><section class="wskazowki th-karta" aria-labelledby="wn"><h2 id="wn">${z.pytanie}</h2><ol id="wsk"></ol><p class="drobne">Kliknij wskazówkę, żeby ją odhaczyć. <button type="button" class="linkowy" data-o="notes">Notes śledczego</button></p></section><div class="robocze">${z.rodzaj === 'tabela' ? '' : '<section class="obraz th-karta" id="obraz" aria-label="Plan"></section>'}<section class="tablica th-karta" id="tab" aria-label="Tablica"></section></div></div>`}
      <footer class="dol">${kl ? '' : '<div class="dol-wsk"><button type="button" data-a="w:-1" aria-label="Poprzednia wskazówka">‹</button><p></p><button type="button" data-a="w:1" aria-label="Następna wskazówka">›</button></div>'}<div class="dol-s"></div><div class="dol-g"><button type="button" class="th-przycisk th-przycisk--cichy" id="cofnij">Cofnij</button><button type="button" class="th-przycisk th-przycisk--cichy" id="podp">Podpowiedź</button><button type="button" class="th-przycisk" id="spr">Sprawdź</button></div><div class="komunikat" role="status"></div></footer></div>`;
    el.querySelector('#cofnij').onclick = cofnij; el.querySelector('#podp').onclick = podpowiedz; el.querySelector('#spr').onclick = kl ? sprawdzKlamcow : sprawdz;
    if (!kl) szkielet(); rysuj(); if (st.pod) powiedz(st.pod, 1); b.zegar.start(); scrollTo(0, 0);
  }
  // ── nowe rodzaje: wspólna rama, reszta w typy/*.js ────────────────────────
  function nowa(z) {
    odejdz(); const T = TYPY[z.rodzaj], st = Object.assign(nowy(), zapis.stany[z.id]); if (!st.s) st.s = T.stan(z);
    b = { z, st, nowy: 1, hist: [], ruszona: !!zapis.stany[z.id], zegar: TH.zegar(st.czas, s => { const c = el.querySelector('.zegar b'); if (c) c.textContent = TH.mmss(s); }) };
    document.title = `${z.tytul} – Kto, gdzie, kiedy`; document.body.dataset.z = z.poziom - 1;
    el.innerHTML = `<div class="stol-z r-${z.rodzaj}"><header class="nagl"><a class="wroc" href="#">‹ Zagadki</a><div><p>${z.miejsce}</p><h1>${z.tytul}</h1></div><div class="zegar" title="Czas nie wpływa na medal"><b>0:00</b><span>bez pośpiechu</span></div></header>
      <p class="wstep">${z.wstep} <button type="button" class="linkowy" data-o="typ">Jak grać</button></p><div id="pole" class="typ typ-${z.rodzaj}"><p class="drobne">Wczytuję…</p></div>
      <footer class="dol"><div class="dol-s"></div><div class="dol-g"><button type="button" class="th-przycisk th-przycisk--cichy" id="cofnij">Cofnij</button><button type="button" class="th-przycisk th-przycisk--cichy" id="podp">Podpowiedź</button><button type="button" class="th-przycisk" id="spr">${T.przycisk || 'Sprawdź'}</button></div><div class="komunikat" role="status"></div></footer></div>`;
    const moja = b, A = b.A = { z, st, el: el.querySelector('#pole'), get s() { return st.s; },
      /** zmiana stanu, którą można cofnąć */
      zmien(fn, bez) { if (!bez) { b.hist.push(JSON.stringify(st.s)); if (b.hist.length > 300) b.hist.shift(); st.pod = null; powiedz(''); } b.ruszona = true; fn(st.s); odswiez(); },
      powiedz, blad(t) { st.zle++; b.ruszona = true; st.pod = t; odswiez(); powiedz(t, 1); }, cofnij: () => cofnijN(), rozmiar };
    const odswiez = b.odswiez = () => { b.gra.rysuj(); pasekStanu(); };
    const cofnijN = () => { if (!b.hist.length) return; st.s = JSON.parse(b.hist.pop()); odswiez(); };
    el.querySelector('#cofnij').onclick = () => { powiedz(''); st.pod = null; cofnijN(); };
    el.querySelector('#podp').onclick = () => { if (!b.gra) return; const t = b.gra.rada(st.rady); if (!t) return powiedz('Nie ma więcej podpowiedzi do tej zagadki. Zajrzyj jeszcze raz do „Jak grać”.'); if (t === b.ostR) return powiedz(t, 1); b.ostR = t; st.podp++; st.rady++; b.ruszona = true; st.pod = t; pasekStanu(); powiedz(t, 1); };
    el.querySelector('#spr').onclick = () => { if (!b.gra) return; const w = b.gra.sprawdz(); if (w.ok) return zakoncz(w.html, z.droga); if (w.blad) A.blad(w.t); else powiedz(w.t); };
    pasekStanu(); scrollTo(0, 0);
    TYPY.wczytaj(z.plik).then(() => { if (b !== moja) return; b.gra = T.start(A); odswiez(); if (st.pod) powiedz(st.pod, 1); b.zegar.start(); }).catch(() => { if (b === moja) A.el.innerHTML = '<p>Nie udało się wczytać zagadki. Odśwież stronę.</p>'; });
  }
  function pasekStanu() {
    const { st, z } = b, m = medal(st); el.querySelector('#cofnij').disabled = !b.hist.length;
    el.querySelector('.dol-s').innerHTML = `<i class="medal m${m}"></i><span>Na teraz: <b>${TH.MEDALE[m]}</b></span><span>Podpowiedzi: ${st.podp}</span><span>Błędy: ${st.zle}</span>`;
    if (b.ruszona) { st.czas = b.zegar.czas(); zapis.stany[z.id] = st; pisz(); } rozmiar();
  }
  const powiedz = (t, rada) => { const k = el.querySelector('.komunikat'); k.className = 'komunikat' + (rada ? ' rada' : ''); k.innerHTML = t; rozmiar(); };
  const rozmiar = () => { const d = el.querySelector('.dol'); if (d) el.firstChild.style.setProperty('--dol', d.offsetHeight + 'px'); };
  const zapamietaj = () => { b.hist.push(JSON.stringify([b.st.zn, b.st.kl, b.st.wsk])); if (b.hist.length > 200) b.hist.shift(); b.ruszona = true; b.st.pod = null; powiedz(''); };
  function cofnij() { if (!b.hist.length) return; [b.st.zn, b.st.kl, b.st.wsk] = JSON.parse(b.hist.pop()); powiedz(''); b.st.pod = null; rysuj(); }
  function rysuj() {
    const { z, st } = b, kl = z.rodzaj === 'klamcy';
    if (kl) klamcy(); else { tablica(); if (z.rodzaj !== 'tabela') obraz(); wskazowki(); }
    el.querySelector('#cofnij').disabled = !b.hist.length; const m = medal(st);
    el.querySelector('.dol-s').innerHTML = `<i class="medal m${m}"></i><span>Na teraz: <b>${TH.MEDALE[m]}</b></span><span>Podpowiedzi: ${st.podp}</span><span>Błędy: ${st.zle}</span>`;
    if (b.ruszona) { st.czas = b.zegar.czas(); zapis.stany[z.id] = st; pisz(); } rozmiar();
  }

  // ── tablica ───────────────────────────────────────────────────────────────
  const klucz = (e, f) => Math.min(e, f) * b.m.E + Math.max(e, f), znak = (e, f) => { const x = b.st.zn.find(q => q[0] === klucz(e, f)); return x ? x[1] : 0; };
  /** 1 ✓, -1 ✗ gracza, -2 ✗ samo z siebie (bo ✓ stoi w tym samym wierszu lub kolumnie), 0 puste */
  const pole = (e, f) => { const v = znak(e, f); if (v === 1) return 1; const { N } = b.m, ke = b.m.kat(e) * N, kf = b.m.kat(f) * N; for (let i = 0; i < N; i++) if ((ke + i !== e && znak(ke + i, f) === 1) || (kf + i !== f && znak(e, kf + i) === 1)) return -2; return v; };
  function postaw(e, f, v) {
    zapamietaj(); const { N } = b.m, usun = k => { b.st.zn = b.st.zn.filter(q => q[0] !== k); }; usun(klucz(e, f));
    if (v === 1) for (let i = 0; i < N; i++) { const x = b.m.kat(e) * N + i, y = b.m.kat(f) * N + i; if (znak(x, f) === 1) usun(klucz(x, f)); if (znak(e, y) === 1) usun(klucz(e, y)); }
    if (v) b.st.zn.push([klucz(e, f), v]); rysuj();
  }
  /** co już wiadomo o osobach: przez ✓, także pośrednio */
  function ustalone() {
    const { N, K, E } = b.m, gr = [...Array(E).keys()], kto = x => { while (gr[x] !== x) x = gr[x]; return x; };
    for (const [k, v] of b.st.zn) if (v === 1) gr[kto(Math.floor(k / E))] = kto(k % E);
    return Array.from({ length: N }, (_, o) => Array.from({ length: K }, (_, d) => { if (!d) return o; const l = []; for (let v = 0; v < N; v++) if (kto(d * N + v) === kto(o)) l.push(d * N + v); return l.length === 1 ? l[0] : null; }));
  }
  const bloki = () => { const K = b.m.K, w = []; for (const r of [0, ...Array.from({ length: Math.max(0, K - 2) }, (_, i) => K - 1 - i)]) for (let c = 1; c < K; c++) if (!r || c < r) w.push([r, c]); return w; };
  function szkielet() {
    const { z, m } = b, { N, K } = m, bl = bloki(), wiersze = [...new Set(bl.map(x => x[0]))];
    el.querySelector('#tab').innerHTML = `<h2 class="ukryte">Tablica</h2><div class="zakladki" role="group" aria-label="Która część tablicy">${bl.length > 1 ? bl.map(([r, c], i) => `<button type="button" data-a="b:${i}">${z.kat[r].nazwa} i ${z.kat[c].nazwa.toLowerCase()}</button>`).join('') : ''}</div>
      <div class="siatka" style="--n:${N}; --k:${K - 1}">${bl.map(([r, c], i) => `<div class="blok ${r === 0 ? 'gora' : ''} ${c === 1 ? 'lewy' : ''}" data-b="${i}" style="grid-column:${c}; grid-row:${wiersze.indexOf(r) + 1}"><div class="rog"><span>${z.kat[r].nazwa}</span></div>${z.kat[c].w.map((t, v) => `<div class="kol ${t.length < 3 ? 'krotka' : ''}" data-e="${c * N + v}"><span>${t}</span></div>`).join('')}${z.kat[r].w.map((t, u) => `<div class="wie" data-e="${r * N + u}">${t}</div>${z.kat[c].w.map((_, v) => `<button type="button" class="pole" data-a="p:${r * N + u}:${c * N + v}" tabindex="${!u && !v ? 0 : -1}"></button>`).join('')}`).join('')}</div>`).join('')}</div>
      <p class="drobne">Jedno kliknięcie: <b class="zn-x">✗</b>, drugie: <b class="zn-t">✓</b>, trzecie czyści pole.</p>${z.rodzaj === 'tabela' ? '<div id="ust"></div>' : ''}`;
  }
  const ZN = { 1: ['✓', 'tak', 'tak'], '-1': ['✗', 'nie', 'nie'], '-2': ['✗', 'auto', 'wykluczone'], 0: ['', '', 'puste'] };
  function tablica() {
    const n = b.m.nazwy;
    el.querySelectorAll('.pole').forEach(p => { const [, e, f] = p.dataset.a.split(':').map(Number), q = ZN[pole(e, f)]; p.textContent = q[0]; p.className = 'pole ' + q[1]; p.setAttribute('aria-label', `${n[e]}, ${n[f]}: ${q[2]}`); });
    el.querySelectorAll('.blok').forEach(x => x.classList.toggle('widac', +x.dataset.b === b.blok)); el.querySelectorAll('.zakladki button').forEach((x, i) => x.setAttribute('aria-pressed', i === b.blok));
    const u = el.querySelector('#ust'); if (u) u.innerHTML = tabelaWyniku(ustalone(), 'Już wiadomo');
  }
  const tabelaWyniku = (u, tyt) => `<table class="ust"><caption>${tyt}</caption><thead><tr>${b.z.kat.map(k => `<th scope="col">${k.nazwa}</th>`).join('')}</tr></thead><tbody>${u.map(w => `<tr>${w.map((x, d) => d ? `<td data-k="${b.z.kat[d].nazwa}">${x === null ? '<span class="brak">?</span>' : duza(b.m.nazwy[x])}</td>` : `<th scope="row">${b.m.nazwy[x]}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
  function wskazowki() {
    const { z, st } = b; el.querySelector('#wsk').innerHTML = z.wsk.map((w, i) => `<li><button type="button" data-a="u:${i}" aria-pressed="${st.uz.includes(i)}" class="${b.swieci === i ? 'swieci' : ''}">${w.t}</button></li>`).join('');
    el.querySelector('.dol-wsk p').innerHTML = `<b>${b.wn + 1}.</b> ${z.wsk[b.wn].t}`; el.querySelector('.dol-wsk').classList.toggle('swieci', b.swieci === b.wn);
  }

  // ── plan i oś ─────────────────────────────────────────────────────────────
  const skrot = o => (b.z.kat[0].kr || b.z.kat[0].w)[o];
  function obraz() {
    const { z, m } = b, d = z.kat.findIndex(k => k.id === (z.plan || z.os)), k = z.kat[d], u = ustalone(), N = m.N, a = document.activeElement, fk = a && a.dataset && a.dataset.a;
    const tu = v => u.findIndex(w => w[d] === d * N + v), reszta = v => { const o = tu(v), t = []; for (let c = 1; c < m.K; c++) if (c !== d) { let x = o >= 0 ? u[o][c] : null; if (x === null) for (let i = 0; i < N; i++) if (znak(c * N + i, d * N + v) === 1) x = c * N + i; if (x !== null) t.push(m.nazwy[x]); } return t; };
    const zetony = `<div class="zetony" role="group" aria-label="Wybierz: ${esc(k.nazwa)}">${z.kat[0].w.map((n, o) => `<button type="button" data-a="o:${o}" aria-pressed="${b.osoba === o}" class="${u[o][d] === null ? '' : 'jest'}">${n}</button>`).join('')}</div>`;
    const stan = v => tu(v) === b.osoba ? 'moje' : tu(v) >= 0 ? 'zajete' : pole(b.osoba, d * N + v) < 0 ? 'nie' : '', opis = v => `${k.w[v]}: ${tu(v) >= 0 ? skrot(tu(v)) : stan(v) === 'nie' ? 'wykluczone dla wybranej osoby' : 'wolne'}`;
    let ob;
    if (z.rodzaj === 'os') ob = `<ol class="os" style="--n:${N}">${k.w.map((n, v) => `<li><button type="button" data-a="m:${v}" class="${stan(v)}" aria-label="${esc(opis(v))}"><i class="szpilka"></i><span class="o-m">${/^\d+$/.test(n) ? `${k.nazwa.split(' ')[0]} ${n}` : n}</span><b>${tu(v) >= 0 ? skrot(tu(v)) : stan(v) === 'nie' ? '✗' : ''}</b>${reszta(v).map(t => `<span class="o-r">${t}</span>`).join('')}</button></li>`).join('')}</ol>`;
    else {
      const P = PLANY[z.id], xy = P.xy || k.xy;
      ob = `<svg class="plan pl-${z.id}" viewBox="0 0 ${P.w} ${P.h}" role="group" aria-label="Plan">${P.tlo}${k.w.map((n, v) => { const [x, y] = xy[v], o = tu(v), r = reszta(v), [lx, ly, ko] = (P.napis && P.napis[v]) || [0, 34, 'middle']; return `<g class="mies ${stan(v)}" data-a="m:${v}" role="button" tabindex="0" aria-label="${esc(opis(v))}" transform="translate(${x} ${y})"><circle class="cel" r="30"/><circle class="pin" r="${P.r || 11}"/>${stan(v) === 'nie' ? '<path class="iks" d="M-5-5L5 5M5-5L-5 5"/>' : ''}<text class="m-n" x="${lx}" y="${ly}" text-anchor="${ko}">${P.nazwy ? P.nazwy[v] : n}</text>${o >= 0 ? `<g class="kto" style="--g:${P.pietra && v % 2 ? -32 : 0}px"><rect x="${-(skrot(o).length * 5.200 + 12)}" y="-44" width="${skrot(o).length * 10.400 + 24}" height="28" rx="7"/><text y="-24" text-anchor="middle">${skrot(o)}</text></g>` : ''}${r.length ? `<text class="m-r" x="${lx}" y="${ly + (P.pietra && v % 2 ? 46 : 21)}" text-anchor="${ko}">${r.join(', ')}</text>` : ''}</g>`; }).join('')}</svg>`;
    }
    el.querySelector('#obraz').innerHTML = zetony + ob; if (fk && /^[om]:/.test(fk)) { const e = el.querySelector(`#obraz [data-a="${fk}"]`); if (e) e.focus({ preventScroll: true }); }
  }
  function namiejsce(v) {
    const { z, m } = b, d = z.kat.findIndex(k => k.id === (z.plan || z.os)), f = d * m.N + v, t = znak(b.osoba, f) === 1;
    postaw(b.osoba, f, t ? 0 : 1); if (!t) { const u = ustalone(); for (let i = 1; i < m.N; i++) { const o = (b.osoba + i) % m.N; if (u[o][d] === null) { b.osoba = o; break; } } obraz(); }
  }

  // ── kliknięcia i klawiatura ───────────────────────────────────────────────
  function akcja(x) {
    const [a, p, q] = x.dataset.a.split(':'), i = +p;
    if (a === 'p') { const v = pole(i, +q); if (v === -2) return powiedz('To pole jest już wykluczone: ✓ stoi w tym samym wierszu albo kolumnie.'); postaw(i, +q, v === 0 ? -1 : v === -1 ? 1 : 0); }
    else if (a === 'b') { b.blok = i; tablica(); }
    else if (a === 'o') { b.osoba = i; obraz(); }
    else if (a === 'm') namiejsce(i);
    else if (a === 'u') { const u = b.st.uz, j = u.indexOf(i); if (j < 0) u.push(i); else u.splice(j, 1); b.wn = i; b.ruszona = true; const f = document.activeElement === x; rysuj(); if (f) el.querySelector(`[data-a="u:${i}"]`).focus(); }
    else if (a === 'w') { b.wn = (b.wn + i + b.z.wsk.length) % b.z.wsk.length; wskazowki(); rozmiar(); }
    else if (a === 'k') { zapamietaj(); const k = `${p}:${q}`, v = b.st.kl[k]; if (!v) b.st.kl[k] = 'P'; else if (v === 'P') b.st.kl[k] = 'F'; else delete b.st.kl[k]; rysuj(); el.querySelector(`[data-a="${x.dataset.a}"]`).focus({ preventScroll: true }); }
    else if (a === 's') { zapamietaj(); b.st.wsk = b.st.wsk === i ? null : i; rysuj(); el.querySelector(`[data-a="${x.dataset.a}"]`).focus({ preventScroll: true }); }
  }
  el.addEventListener('click', e => { const x = e.target.closest('[data-a]'); if (x && b && !b.nowy) akcja(x); });
  el.addEventListener('keydown', e => {
    const x = e.target.closest && e.target.closest('[data-a]'); if (!x || !b || b.nowy) return;
    if ((e.key === 'Enter' || e.key === ' ') && x.tagName === 'g') { e.preventDefault(); akcja(x); }
    if (!/^Arrow/.test(e.key) || !x.matches('.pole, .oc')) return; e.preventDefault();
    const r = x.getBoundingClientRect(), [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; let naj = null;
    for (const p of el.querySelectorAll('.pole, .oc')) { const q = p.getBoundingClientRect(); if (!q.width || p === x) continue; const a = (q.x - r.x) * dx + (q.y - r.y) * dy, bok = Math.abs((q.x - r.x) * dy) + Math.abs((q.y - r.y) * dx); if (a > 2 && bok < 8 && (!naj || a < naj.a)) naj = { p, a }; }
    if (naj) { x.tabIndex = -1; naj.p.tabIndex = 0; naj.p.focus(); }
  });
  el.addEventListener('pointerover', e => { const p = e.target.closest && e.target.closest('.pole'); el.querySelectorAll('.kol.hl, .wie.hl').forEach(x => x.classList.remove('hl')); if (p) { const [, a, c] = p.dataset.a.split(':'); el.querySelectorAll(`.kol[data-e="${a}"], .wie[data-e="${a}"], .kol[data-e="${c}"], .wie[data-e="${c}"]`).forEach(x => x.classList.add('hl')); } });

  // ── sprawdzanie i podpowiedzi: tablica ────────────────────────────────────
  const naprawde = (e, f) => L.para(b.m, e, b.m.kat(f)) === f;
  const zlyZnak = () => b.st.zn.findIndex(([k, v]) => (v === 1) !== naprawde(Math.floor(k / b.m.E), k % b.m.E));
  function sprawdz() {
    const { z, m, st } = b, u = ustalone();
    if (u.some(w => w.includes(null))) { const o = u.findIndex(w => w.includes(null)); return powiedz(`Jeszcze nie wszystko jest ustalone. Brakuje ✓, na przykład przy: ${m.nazwy[o]}, ${z.kat[u[o].indexOf(null)].nazwa.toLowerCase()}.`); }
    const w = z.kat.map((_, d) => Array.from({ length: m.N }, (_, v) => u.findIndex(q => q[d] === d * m.N + v))), zle = m.reg.map((r, i) => L.prawda(m, w, r) ? -1 : i).filter(i => i >= 0);
    if (zle.length === (z.falszywych || 0)) return koniec(u, zle);
    st.zle++; b.ruszona = true; if (!z.falszywych) b.swieci = zle[0];
    st.pod = z.falszywych ? `Coś się nie zgadza. Ten układ przeczy ${TH.ile(zle.length, 'zdaniu', 'zdaniom', 'zdaniom')}, a zmyślone jest tylko jedno.` : `Coś się nie zgadza. To rozwiązanie łamie wskazówkę ${zle[0] + 1}: „${z.wsk[zle[0]].t}”`; rysuj(); powiedz(st.pod, 1);
  }
  const REL = {
    przed: 'mówi o kolejności. Kto jest wcześniej, nie może mieć ostatniego wolnego miejsca. Kto jest później, nie może mieć pierwszego. Weź pod uwagę to, co już wykreślone.', tuzprzed: 'mówi o dwóch miejscach zaraz po sobie. Dla każdego wolnego miejsca pierwszego sprawdź, czy następne jest wolne dla drugiego.',
    wczesniejo: 'podaje dokładny odstęp i kolejność. Dla każdego wolnego miejsca pierwszego policz, gdzie wypada drugie, i zobacz, czy to pole jest jeszcze wolne.', odstep: 'podaje dokładny odstęp, ale nie mówi, kto był pierwszy. Dla każdego wolnego miejsca sprawdź obie strony. Jeśli żadna nie pasuje, wykreśl.', przedconajmniej: 'podaje najmniejszy odstęp. Kto jest wcześniej, nie zmieści się pod koniec, a kto jest później, na początku.',
    obok: 'mówi o sąsiadach. Dla każdego wolnego miejsca sprawdź, czy któreś sąsiednie jest wolne dla drugiej strony.', krok: 'podaje odległość na planie. Dla każdego wolnego miejsca policz, co leży dokładnie tyle odcinków dalej.', polnoc: 'mówi, co jest dalej na północ, a co na południe. Kto jest na północ od kogoś, nie może być na samym dole planu, a ten drugi na samej górze.', zachod: 'porównuje położenie wschód–zachód. Kto jest dalej na zachód, nie może być na prawym skraju, a ten drugi na lewym.',
    kolumna: 'mówi o jednej kolumnie. Sprawdź, w których kolumnach są jeszcze dwa pasujące miejsca.', rzad: 'mówi o jednym rzędzie. Sprawdź, które pary miejsc w rzędach są jeszcze wolne dla obu.', tasamastrona: 'mówi, że coś jest po tej samej stronie. Jeśli znasz stronę jednego, znasz stronę drugiego.', innastrona: 'mówi o dwóch różnych stronach. Jeśli jedno na pewno jest po jednej stronie, drugie musi być po przeciwnej.', 'nie-obok': 'zabrania sąsiedztwa. Gdy znasz jedno miejsce, wykreśl drugiemu wszystkie miejsca obok.'
  };
  const oRegule = r => r.op === '=' ? 'mówi wprost, co do siebie pasuje. Postaw ✓.' : r.op === '!=' || r.op === 'zaden' ? 'coś wyklucza. Postaw tam ✗.' : r.op === 'lub' ? 'zostawia tylko kilka możliwości. Wykreśl w tym wierszu całą resztę.' : r.op === 'rel' ? REL[r.naz] || 'łączy dwie rzeczy. Sprawdź po kolei każde wolne miejsce jednej i zobacz, czy zostaje coś dla drugiej.'
    : r.naz === 'albo' ? 'daje dwa zdania, z których prawdziwe jest dokładnie jedno. Zobacz, czy któreś jest już niemożliwe albo już pewne.' : r.naz === 'jesli' ? 'zaczyna się od „jeśli”. Zobacz, czy pierwsza część jest już pewna. Wtedy druga też jest pewna. A jeśli druga jest niemożliwa, to pierwsza też odpada.' : r.naz === 'warianty' ? 'ma dwa warianty. Rozpisz oba. Jeśli jeden prowadzi do sprzeczności, zostaje drugi. To, co wychodzi tak samo w obu, jest pewne.' : 'łączy kilka informacji. Rozbij ją i użyj każdej osobno. ' + (() => { const x = r.w[0].find(q => q.op === 'rel'); return x ? 'Jedna z nich ' + (REL[x.naz] || '') : ''; })();
  const cyt = t => t[0] === '„' ? t : `„${t}”`;
  function trescKroku(k) {
    const { z, m } = b, n = m.nazwy, gdzie = k.el.length ? `Popatrz na ${cyt(n[k.el[0][0]])} i kategorię: ${z.kat[m.kat(k.el[0][1])].nazwa.toLowerCase()}.` : '';
    if (k.w !== null) return [`Użyj teraz wskazówki ${k.w + 1}. ${duza(oRegule(m.reg[k.w]))}`, gdzie];
    if (k.t === 'jedno') return ['Nie potrzebujesz nowej wskazówki. Gdzieś na tablicy w wierszu albo kolumnie zostało tylko jedno wolne pole. Tam musi być ✓.', `Popatrz na ${cyt(n[k.e])} i kategorię: ${z.kat[m.kat(k.f)].nazwa.toLowerCase()}.`];
    if (k.t === 'razem') return ['Masz już parę, która na pewno idzie razem. To dwa imiona tej samej osoby. Wszystko, co wykreślone przy jednym, wykreśl też przy drugim.', `Chodzi o parę: ${cyt(n[k.e])} i ${cyt(n[k.f])}.`];
    if (k.t === 'grupa') return [`Szukaj w jednej kategorii. ${k.s.length === 2 ? 'Dwie rzeczy mają razem tylko dwa wolne miejsca' : 'Trzy rzeczy mają razem tylko trzy wolne miejsca'}, więc zajmą właśnie je. U wszystkich innych te miejsca można wykreślić.`, `Popatrz na: ${k.s.map(x => n[x]).join(', ')}.`];
    if (k.t === 'rozne') return [`Znajdź dwie rzeczy, które nie mają ani jednego wspólnego wolnego pola w kategorii: ${z.kat[k.d].nazwa.toLowerCase()}. Nie mogą należeć do tej samej osoby, więc między nimi jest ✗.`, `Porównaj ${cyt(n[k.e])} i ${cyt(n[k.f])}.`];
    return [`Teraz potrzebna jest próba. Wybierz pole, przyjmij, że jest tam ✓, i idź dalej${k.uz.length ? ` ze ${k.uz.length > 1 ? 'wskazówkami' : 'wskazówką'} ${k.uz.map(x => x + 1).sort((a, c) => a - c).join(', ')}` : ''}. Jeśli dojdziesz do sprzeczności, w tym polu jest ✗.`, `Zacznij próbę od pola: ${cyt(n[k.e])} i ${cyt(n[k.f])}.`];
  }
  function zaplac(t, w = null) { b.st.podp++; b.ruszona = true; b.st.pod = t; b.swieci = w; if (w !== null) b.wn = w; rysuj(); powiedz(t, 1); }
  function podpowiedz() {
    const { z, st, m } = b; if (z.rodzaj === 'klamcy') return radaKlamcow();
    const i = zlyZnak();
    if (i >= 0) { const [k] = st.zn[i], e = Math.floor(k / m.E), f = k % m.E; zaplac(`Na tablicy jest błąd. Szukaj go przy ${cyt(m.nazwy[e])} w kategorii: ${z.kat[m.kat(f)].nazwa.toLowerCase()}. <button type="button" class="linkowy" id="dobry">Cofnij do ostatniego dobrego stanu</button>`); return; }
    if (z.falszywych) { if (st.rady >= z.rady.length) return powiedz('Nie ma więcej podpowiedzi do tej zagadki. Zajrzyj do notesu śledczego.'); return zaplac(z.rady[st.rady++]); }
    const P = L.pusta(m); for (const [k, v] of st.zn) { const e = Math.floor(k / m.E), f = k % m.E; if (v === -1) L.skresl(m, P, e, f); else L.ustal(m, P, e, f).forEach(([a, c]) => L.skresl(m, P, a, c)); }
    let k = L.krok(m, P); if (!k) { if (!ustalone().some(w => w.includes(null))) return powiedz('Wszystko jest już ustalone. Naciśnij „Sprawdź”.'); k = { t: 'jedno', w: null, el: [], ...(() => { const u = ustalone(), o = u.findIndex(w => w.includes(null)), d = u[o].indexOf(null); return { e: o, f: L.kand(m, P, o, d)[0] }; })() }; }
    const zn = JSON.stringify([k.t, k.w, k.el[0]]), [t, dalej] = trescKroku(k);
    if (b.ost === zn) { if (b.ost2) return powiedz(st.pod, 1); b.ost2 = 1; return zaplac(`${t} ${dalej}`, k.w); }
    b.ost = zn; b.ost2 = 0; zaplac(t, k.w);
  }
  el.addEventListener('click', e => { if (e.target.id === 'dobry' && b) { const i = zlyZnak(); if (i >= 0) { zapamietaj(); b.st.zn = b.st.zn.slice(0, i); rysuj(); } } });

  // ── kto kłamie ────────────────────────────────────────────────────────────
  function klamcy() {
    const { z, st } = b, os = z.osoby, n = z.zdania.length;
    const ile = (s, v) => z.zdania.filter((_, i) => st.kl[`${i}:${s}`] === v).length;
    el.querySelector('#tab').innerHTML = `<div class="z-nagl"><h2>${z.pytanie}</h2><p class="zasada">${z.zasada}</p></div><div class="z-tab" style="--n:${os.length}"><div class="z-w z-h"><p>Każda kolumna to założenie. Przyjmij, że to ta osoba, i oceń w kolumnie wszystkie zdania. Kliknięcie: <b class="zn-t">P</b> prawda, drugie: <b class="zn-x">F</b> fałsz.</p>${os.map((o, s) => `<div class="z-k ${st.wsk === s ? 'wsk' : ''}"><small>jeśli to</small>${o}</div>`).join('')}</div>
      ${z.zdania.map((q, i) => `<div class="z-w ${i && z.zdania[i - 1].kto === q.kto ? 'ciag' : ''}"><div class="z-kto"><p class="z-os"><b>${os[q.kto]}</b> <span>${z.role[q.kto]}</span></p><p class="z-t"><i>${i + 1}</i>${q.t}</p></div>${os.map((o, s) => { const v = st.kl[`${i}:${s}`] || ''; return `<button type="button" class="oc ${v} ${st.wsk === s ? 'wsk' : ''}" data-a="k:${i}:${s}" aria-label="Jeśli to ${o}, zdanie ${i + 1}: ${v === 'P' ? 'prawda' : v ? 'fałsz' : 'bez oceny'}">${v}</button>`; }).join('')}</div>`).join('')}
      <div class="z-w z-f"><p>Fałszywe zdania</p>${os.map((_, s) => `<div class="z-i">${ile(s, 'P') + ile(s, 'F') ? ile(s, 'F') : '–'}</div>`).join('')}</div>
      <div class="z-w z-f"><p>Kogo wskazujesz?</p>${os.map((o, s) => `<button type="button" class="winny" data-a="s:${s}" aria-pressed="${st.wsk === s}" aria-label="Wskazuję: ${o}">${st.wsk === s ? 'to on' : 'wskaż'}</button>`).join('')}</div></div><p class="drobne"><button type="button" class="linkowy" data-o="notes">Notes śledczego</button></p>`;
  }
  const oceny = s => b.z.zdania.map((_, i) => ({ P: true, F: false })[b.st.kl[`${i}:${s}`]]);
  function sprawdzKlamcow() {
    const { z, st } = b, s = st.wsk; if (s === null) return powiedz('Najpierw wskaż osobę w ostatnim wierszu.'); const T = oceny(s), o = z.osoby[s];
    if (T.includes(undefined)) return powiedz(`Oceń wszystkie zdania w kolumnie „${o}”. Bez uzasadnienia nie można nikogo wskazać.`);
    const i = z.zdania.findIndex((q, j) => L.zdanie(q.r, s, T) !== T[j]); let t = '';
    if (i >= 0) t = `Zdanie ${i + 1} ma w kolumnie „${o}” zły znak. Przyjmij, że to ${o}, i przeczytaj je jeszcze raz.`;
    else if (!L.zasada(z, s, T)) { const p = z.naOsobe && z.osoby.find((_, k) => z.zdania.filter((q, j) => q.kto === k && T[j]).length !== 1), f = T.filter(x => !x).length; t = z.naOsobe ? `To nie może być ${o}. ${p} ma wtedy dwa zdania prawdziwe albo dwa fałszywe.` : `To nie może być ${o}. Fałszywe zdania: ${f}, a powinno ich być ${z.klamstw}.`; }
    if (!t) return koniec(); st.zle++; b.ruszona = true; st.pod = t; rysuj(); powiedz(t, 1);
  }
  function radaKlamcow() {
    const { z, st } = b;
    for (let s = 0; s < z.osoby.length; s++) { const w = L.swiaty(z, s), T = oceny(s), i = T.findIndex((v, j) => v !== undefined && w.length && w.every(q => q[j] !== v)); if (i >= 0) return zaplac(`W kolumnie „${z.osoby[s]}” zdanie ${i + 1} ma zły znak. Przyjmij, że to ${z.osoby[s]}, i przeczytaj je dosłownie jeszcze raz.`); }
    if (st.rady < z.rady.length) return zaplac(z.rady[st.rady++]); powiedz('Nie ma więcej podpowiedzi do tej zagadki. Przejdź spokojnie kolumnę po kolumnie.');
  }

  // ── wynik ─────────────────────────────────────────────────────────────────
  const drogaHtml = () => {
    if (b.z.droga) return b.z.droga.map(t => `<li>${t}</li>`).join('');
    const { m } = b, n = m.nazwy, pary = l => l.map(([e, f]) => { const [x, y] = m.kat(e) <= m.kat(f) ? [e, f] : [f, e]; return `${n[x]} – ${n[y]}`; }).join('; ');
    return L.droga(m).kr.map(k => { const x = pary(k.el), par = k.e !== undefined && k.f !== undefined ? pary([[k.e, k.f]]) : ''; return `<li>${k.t === '=' ? `<b>Wskazówka ${k.w + 1}</b> <span class="zn-t">✓</span> ${pary([[m.reg[k.w].a, m.reg[k.w].b]])}` : k.w !== null ? `<b>Wskazówka ${k.w + 1}</b> <span class="zn-x">✗</span> ${x}` : k.t === 'jedno' ? `<b>Zostało jedno wolne pole</b> <span class="zn-t">✓</span> ${par}` : k.t === 'razem' ? `<b>${par} to jedno</b>, więc też <span class="zn-x">✗</span> ${x}` : k.t === 'grupa' ? `<b>${k.s.map(q => n[q]).join(' i ')}</b> dzielą miejsca: ${k.x.map(q => n[q]).join(', ')}. U innych <span class="zn-x">✗</span> ${x}` : k.t === 'rozne' ? `<b>Brak wspólnego pola</b> (${b.z.kat[k.d].nazwa.toLowerCase()}) <span class="zn-x">✗</span> ${x}` : `<b>Próba</b>: gdyby ${par}, wyszłaby sprzeczność${k.uz.length ? ` ze wskazówkami ${k.uz.map(q => q + 1).sort((a, c) => a - c).join(', ')}` : ''}. <span class="zn-x">✗</span>`}</li>`; }).join('');
  };
  const zakoncz = (rozw, droga) => koniec(null, null, { rozw, droga: droga.map(t => `<li>${t}</li>`).join('') });
  function koniec(u, zle, gotowe) {
    const { z, st } = b, me = medal(st), czas = b.zegar.czas(), przed = TH.kartoteka.stan().stopien, os = TH_OSIAGNIECIA.stan().filter(x => x.jest).map(x => x.id);
    const zapisane = TH.kartoteka.zapisz(GRA, z.id, { medal: me, czas, podp: st.podp, zle: st.zle }), po = TH.kartoteka.stan(), nowe = TH_OSIAGNIECIA.stan().filter(x => x.jest && !os.includes(x.id));
    const rozw = gotowe ? gotowe.rozw : z.rodzaj === 'klamcy' ? `<p class="winnyto">${z.osoby[st.wsk]}, ${z.role[st.wsk]}</p><p>${z.naOsobe ? 'Prawdziwe zdania' : 'Fałszywe zdania'}: ${oceny(st.wsk).map((v, i) => v === !!z.naOsobe ? i + 1 : 0).filter(Boolean).join(', ')}.</p>` : tabelaWyniku(u, 'Rozwiązanie') + (zle.length ? `<p>Zmyślone było zdanie ${zle[0] + 1}: „${z.wsk[zle[0]].t}”</p>` : ''), droga = gotowe ? gotowe.droga : drogaHtml();
    b.zegar.koniec(); b = null; delete zapis.stany[z.id]; pisz();
    const w = wyniki(), L2 = gotowe ? NOWE : Z.LISTA, i = L2.indexOf(z), nast = [...L2.slice(i + 1), ...L2.slice(0, i)].find(x => !w[x.id]), T = Z.TLO[z.id] || { notka: '', zrodla: [] };
    el.innerHTML = `<div class="wynik"><header><p>${z.miejsce}</p><h1>${z.tytul}</h1></header>
      <div class="medalrz">${ODZNAKI.medal(me)}<div><b>${duza(TH.MEDALE[me])}</b><span>Czas ${TH.mmss(czas)}. Podpowiedzi: ${st.podp}. Błędne sprawdzenia: ${st.zle}.</span>${po.stopien > przed ? `<span class="awans">Nowy stopień w Kartotece: ${po.nazwa}</span>` : ''}${zapisane ? '' : '<span>Przeglądarka nie pozwala zapisać wyniku.</span>'}</div></div>
      ${nowe.length ? `<ul class="nowe-os" aria-label="Nowe osiągnięcia">${nowe.map(x => `<li>${ODZNAKI.osiagniecie(x.znak, true)}<div><b>${x.nazwa}</b><span>Nowe osiągnięcie w Kartotece</span></div></li>`).join('')}</ul>` : ''}
      <section class="rozw th-karta"><h2>Zagadka rozwiązana</h2>${rozw}<details><summary>Jak do tego dojść krok po kroku</summary><ol class="droga">${droga}</ol></details></section>
      <section class="naprawde th-karta"><h2>Naprawdę było tak</h2>${T.notka.split('\n').map(x => `<p>${x}</p>`).join('')}<p class="drobne">Osoby i sama zagadka są wymyślone. Fakty w tej notce mają źródła.</p><details><summary>Źródła (${T.zrodla.length})</summary><ul>${T.zrodla.map(q => `<li><a href="${esc(q.u)}" target="_blank" rel="noopener">${esc(q.t)}</a><span>${esc(q.w)}</span></li>`).join('')}</ul></details></section>
      <div class="dalej">${nast ? `<a class="th-przycisk" href="#${nast.id}">Następna: ${nast.tytul}</a>` : ''}<a class="th-przycisk th-przycisk--cichy" href="#">Wszystkie zagadki</a>${T.widok ? `<a class="th-przycisk th-przycisk--cichy" href="${TH.korzen}mapa-historyczna/index.html?rok=${T.rok || z.rok}&amp;widok=${T.widok}">Mapa: rok ${T.rok || z.rok}</a>` : ''}<button type="button" class="linkowy" id="jeszcze">Rozwiąż jeszcze raz</button></div></div>`;
    el.querySelector('#jeszcze').onclick = () => (gotowe ? nowa : sprawa)(z); scrollTo(0, 0); const n = el.querySelector('h1'); n.tabIndex = -1; n.focus({ preventScroll: true });
  }
  function trasa() { const z = WSZ.find(x => x.id === location.hash.slice(1)); if (z) (TYPY[z.rodzaj] ? nowa : sprawa)(z); else { teczki(); scrollTo(0, 0); } }
  addEventListener('hashchange', trasa); addEventListener('resize', rozmiar); addEventListener('pagehide', () => { if (b && b.ruszona) { b.st.czas = b.zegar.czas(); pisz(); } });
  window.KGK_TEST = { b: () => b, tresc: trescKroku }; trasa();
})();
