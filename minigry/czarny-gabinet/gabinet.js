// ============================================================================
//  Czarny gabinet – ekrany: szafa z wiadomościami, biurko z zagadką, wynik
//  Zagadki z listy PROBA nie pokazują tekstu na żywo: gracz wnioskuje ustawienie i dopiero je sprawdza (błąd: +15 s).
//  Adres: #<id wiadomości> otwiera zagadkę. Postępy zagadki: localStorage „th-gabinet”, medale: Kartoteka.
// ============================================================================
(function () {
  'use strict';
  const { EPOKI, SPRAWY } = GABINET, S = SZYFRY, el = document.getElementById('gra'), GRA = 'czarny-gabinet', KL = 'th-gabinet', esc = TH.esc;
  const KARA = [30, 60, 120], KARA_ZLE = 15, PROG = 2, PROBA = ['haslo', 'namierzanie', 'kratownica', 'przeplot', 'enigma'];   // sekundy doliczane za podpowiedzi i pomyłkę; ile spraw otwiera następną szufladę
  SPRAWY.forEach(s => S.RODZAJE[s.typ].przygotuj(s));
  TH.pasek();
  let zapis = Object.assign({ stany: {}, wszystko: false }, TH.pamiec.czytaj(KL, {})), biezaca = null;
  if (zapis.wersja !== 2) zapis = { wersja: 2, stany: {}, wszystko: zapis.wszystko };   // nowe zagadki: stare, niedokończone próby nie pasują
  zapis.lekcje = zapis.lekcje || {}; zapis.notatki = zapis.notatki || {};
  const pisz = () => TH.pamiec.pisz(KL, zapis), wyniki = () => TH.kartoteka.gra(GRA), zEpoki = i => SPRAWY.filter(s => s.epoka === i);
  const otwarta = i => i === 0 || zapis.wszystko || zEpoki(i).some(s => wyniki()[s.id]) || zEpoki(i - 1).filter(s => wyniki()[s.id]).length >= PROG;

  const LAK = i => i < 2 ? '<svg class="lak" viewBox="-26 -26 52 52" aria-hidden="true"><path class="cien" d="M2-23c9-2 15 4 18 11 6 6 5 13 1 19-1 9-8 14-16 13-7 5-15 3-19-3-8-2-11-9-9-16-3-8 1-15 8-17 4-6 11-9 17-7z"/><path class="wosk" d="M1-24c9-2 15 4 18 10 6 6 5 13 1 19-1 9-8 14-16 13-7 5-15 3-19-3-8-2-11-9-9-16-3-8 1-15 8-17C-12-23-5-26 1-24z"/><circle class="cien" cx="-1" cy="-2" r="14"/><circle class="wosk" cy="-1" r="13"/><path class="blask" d="M-17-9c2-6 7-10 13-11-5 3-9 7-10 12z"/><text y="4">TH</text><path class="pol" d="M-24 6L-9-1-3 5 6-6l8 4L25-9"/></svg>'
    : i < 4 ? `<svg class="lak znaczek" viewBox="0 0 58 34" aria-hidden="true"><rect x="30" y="1" width="26" height="32" stroke-dasharray="2.500 1.500"/><path class="rys" d="${i === 2 ? 'M36 26h14l-3-9 3-9H36l3 9z' : 'M42 7h2l5 20h-3l-3-13-3 13h-3z'}"/><path d="M1 12c5-4 9 4 14 0s9 4 14 0 9 4 14 0M1 19c5-4 9 4 14 0s9 4 14 0 9 4 14 0M1 26c5-4 9 4 14 0s9 4 14 0 9 4 14 0"/></svg>` : '<svg class="lak pieczatka" viewBox="0 0 64 36" aria-hidden="true"><rect x="2" y="4" width="60" height="26" rx="3"/><text x="32" y="22">TAJNE</text></svg>';

  // ── szafa ─────────────────────────────────────────────────────────────────
  function szafa() {
    zamknij(); document.title = 'Czarny gabinet – Terra Historica'; document.body.dataset.epoka = ''; document.body.className = 'szafa-tlo';
    const w = wyniki(), ile = SPRAWY.filter(s => w[s.id]).length;
    el.innerHTML = `<div class="szafa"><header class="tytul"><h1>Czarny gabinet</h1><p>Dawniej w takich pokojach po cichu otwierano cudze listy. Złam szyfr i sprawdź, co było w środku.</p><p class="licznik"><b>${ile}</b> z ${SPRAWY.length} wiadomości <button type="button" class="linkowy" id="jak">Jak grać</button></p></header>
      ${EPOKI.map((e, i) => { const ot = otwarta(i); return `<section class="szuflada th-karta e${i} ${ot ? '' : 'zamknieta'}" aria-labelledby="ep${i}"><div class="tabliczka"><h2 id="ep${i}">${e.nazwa}</h2><span>${e.lata}</span></div><p class="eopis">${ot ? e.opis : `Szuflada otworzy się po ${PROG} wiadomościach z poprzedniej.`}</p>
        <div class="koperty">${zEpoki(i).map(s => { const x = w[s.id]; return `<a class="koperta ${x ? 'gotowa' : ''}" ${ot ? `href="#${s.id}"` : 'aria-disabled="true"'}>${LAK(i)}<span class="k-rok">${s.rok}</span><b>${s.tytul}</b><span class="k-stan">${x ? `<i class="medal m${x.medal}"></i>${x.medal ? `${TH.MEDALE[x.medal]}, ${TH.mmss(x.czas)}` : 'odsłonięta'}` : zapis.stany[s.id] ? 'zaczęta' : ot ? 'zapieczętowana' : 'zamknięta'}</span></a>`; }).join('')}</div></section>`; }).join('')}
      ${EPOKI.every((_, i) => otwarta(i)) ? '' : '<p class="srodkiem"><button type="button" class="th-przycisk th-przycisk--cichy" id="wszystko">Otwórz wszystkie szuflady</button></p>'}</div>`;
    el.querySelector('#jak').onclick = jakGrac;
    const o = el.querySelector('#wszystko'); if (o) o.onclick = () => { zapis.wszystko = true; pisz(); szafa(); };
  }
  function jakGrac() {
    const s = biezaca && biezaca.s; if (biezaca) biezaca.zegar.stop();
    TH.okno(`<h2>Jak grać</h2><p>Wybierz kopertę. Po lewej leży przechwycona wiadomość, po prawej narzędzie. W pierwszej szufladzie tekst zmienia się na żywo. W następnych najpierw wywnioskuj ustawienie z poszlak, a potem je sprawdź.</p>
      <h3>Notatnik szyfranta</h3><p>Zakładka obok narzędzia. Mówi, jak działa ten szyfr i jak się go łamie, na małym przykładzie. Jest za darmo i zegar wtedy stoi. Możesz tam też zapisywać własne notatki.</p>
      <h3>Zegar i medale</h3><p>Zegar tylko mierzy czas, nie da się przez niego przegrać. Szybkie rozwiązanie to złoto, wolniejsze srebro, a każde inne brąz.${s ? ` Tutaj złoto jest do ${TH.mmss(s.czas[0] * 60)}, a srebro do ${TH.mmss(s.czas[1] * 60)}.` : ''} Zegar stoi, gdy to okno jest otwarte albo gdy przejdziesz do innej karty przeglądarki.</p>
      <h3>Podpowiedzi</h3><p>Są trzy i mówią, co zrobić dalej, ale nigdy nie podają odpowiedzi. Doliczają kolejno 30 sekund, minutę i dwie minuty. Potem można odsłonić rozwiązanie, ale bez medalu. Błędna próba dolicza 15 sekund.</p>
      <h3>Teksty</h3><p>Wiadomości są bez polskich znaków, jak w dawnych telegramach: ŻÓŁW to ZOLW. Są wymyślone na potrzeby gry. Prawdziwa historia czeka po rozwiązaniu, razem ze źródłami.</p>
      <h3>Klawiatura</h3><p>Litery wpisują się w wybrane pole, strzałki przechodzą dalej.</p><button type="button" class="th-przycisk" data-zamknij>Gramy</button>`, { poZamknieciu: () => { if (biezaca && !biezaca.koniec && biezaca.karta === 'narz') biezaca.zegar.start(); } });
  }

  // ── biurko ────────────────────────────────────────────────────────────────
  function zamknij() { if (!biezaca) return; if (!biezaca.koniec) utrwal(); biezaca.zegar.koniec(); NARZEDZIA.cisza(); biezaca = null; }
  function utrwal() { const b = biezaca; zapis.stany[b.s.id] = { st: b.st, czas: Math.round(b.zegar.czas()), podp: b.podp, zle: b.zle }; pisz(); }
  function zagadka(s) {
    zamknij(); const R = S.RODZAJE[s.typ], z = zapis.stany[s.id]; let st = z && z.st;
    try { if (st) { st = Object.assign(R.start(s), st); R.odczyt(s, st); } else st = R.start(s); } catch { st = R.start(s); }
    document.title = `${s.tytul} – Czarny gabinet`; document.body.dataset.epoka = s.epoka; document.body.className = 'biurko-tlo';
    const nr = SPRAWY.indexOf(s) + 1;
    el.innerHTML = `<div class="biurko t-${s.typ}"><header class="nagl"><a class="wroc" href="#">‹ Szafa</a><div><p>${EPOKI[s.epoka].nazwa} · wiadomość ${nr} z ${SPRAWY.length} · ${s.rok}</p><h1>${s.tytul}</h1></div><div class="zegar" role="timer" aria-label="Czas"><b>0:00</b><span></span></div></header>
      <p class="wstep">${s.wstep} <button type="button" class="linkowy" id="jak">Jak grać</button></p><ul class="podp" aria-live="polite"></ul>
      <div class="stol"><section class="kartka" aria-label="Przechwycona wiadomość"></section><div class="prawa"><div class="karty" role="tablist"><button type="button" role="tab" id="k-narz" aria-controls="p-narz">Narzędzie</button><button type="button" role="tab" id="k-not" aria-controls="p-not">Notatnik szyfranta</button></div><section class="narz" id="p-narz" role="tabpanel" aria-labelledby="k-narz"></section><section class="notes" id="p-not" role="tabpanel" aria-labelledby="k-not" hidden></section></div></div>
      <footer class="odczyt"><p class="odczyt-tekst" aria-live="off"></p><div class="odczyt-g"><button type="button" class="th-przycisk th-przycisk--cichy" id="podp"></button><button type="button" class="th-przycisk" id="spr">${s.typ === 'enigma' ? 'Przepisz depeszę na maszynie' : PROBA.includes(s.typ) ? 'Odczytaj z tym ustawieniem' : 'To jest ta wiadomość'}</button></div><p class="komunikat" role="status"></p></footer></div>`;
    const b = biezaca = { s, st, podp: z ? z.podp : 0, zle: z && z.zle || 0, koniec: false, karta: 'narz' };
    if (s.wariant === 'kable' && !st.odcz) st.odcz = R.odczyt(s, st);
    const zg = el.querySelector('.zegar');
    b.zegar = TH.zegar(z ? z.czas : 0, c => { zg.firstChild.textContent = TH.mmss(c); const m = medal(s, c); zg.dataset.m = m; zg.lastChild.textContent = m === 3 ? `złoto do ${TH.mmss(s.czas[0] * 60)}` : m === 2 ? `srebro do ${TH.mmss(s.czas[1] * 60)}` : 'brąz'; });
    el.querySelector('#jak').onclick = jakGrac; el.querySelector('#podp').onclick = podpowiedz; el.querySelector('#spr').onclick = sprawdz;
    el.querySelector('#k-narz').onclick = () => karta('narz'); el.querySelector('#k-not').onclick = () => karta('not');
    rysuj(); podpisy(); karta(zapis.lekcje[s.id] || z ? 'narz' : 'not'); scrollTo(0, 0);
  }
  /** zakładki: narzędzie albo Notatnik szyfranta (wtedy zegar stoi) */
  function karta(k) {
    const b = biezaca, n = el.querySelector('#p-not'); b.karta = k; el.querySelector('#p-narz').hidden = k !== 'narz'; n.hidden = k !== 'not'; el.firstChild.classList.toggle('czyta', k === 'not');
    for (const x of ['narz', 'not']) el.querySelector('#k-' + x).setAttribute('aria-selected', x === k);
    if (k === 'narz') return b.zegar.start();
    b.zegar.stop(); NARZEDZIA.cisza(); zapis.lekcje[b.s.id] = 1; pisz(); n.innerHTML = NOTATNIK.html(b.s.id, zapis.notatki[b.s.id]) + '<button type="button" class="th-przycisk" id="donarz">Do narzędzia</button>';
    n.querySelector('#notatki').oninput = e => { zapis.notatki[b.s.id] = e.target.value; pisz(); }; n.querySelector('#donarz').onclick = () => { karta('narz'); if (innerWidth <= 1000) el.querySelector('.prawa').scrollIntoView(); };
  }
  const medal = (s, c) => c <= s.czas[0] * 60 ? 3 : c <= s.czas[1] * 60 ? 2 : 1;
  const grupy = (s, t) => s.bezSpacji || ['laska', 'kratownica', 'przeplot', 'kolumny', 'enigma'].includes(s.typ) ? (S.czysty(t).match(/.{1,5}/g) || []).join(' ') : t;
  function odczyt() { const b = biezaca, o = el.querySelector('.odczyt-tekst'); o.hidden = b.n.pasek === false; if (o.hidden) return; const pr = PROBA.includes(b.s.typ); o.classList.toggle('puste', pr && !b.st.odcz); o.textContent = !pr ? grupy(b.s, S.RODZAJE[b.s.typ].odczyt(b.s, b.st)) : b.st.odcz ? grupy(b.s, b.st.odcz) : 'Tu pojawi się tekst, gdy sprawdzisz swoje ustawienie.'; }
  /** dla narzędzi: kara(tekst) – zły wniosek, powiedz(tekst) – komunikat pod tekstem */
  const gra = {
    powiedz: t => { el.querySelector('.komunikat').textContent = t; },
    kara: t => { const b = biezaca; b.zegar.dodaj(KARA_ZLE); b.zle++; b.zla = true; b.zmiana = false; gra.powiedz(`${t} Doliczono ${KARA_ZLE} sekund.`); utrwal(); }
  };
  function rysuj() {
    const b = biezaca, a = document.activeElement, klucz = a && a.dataset && a.dataset.a, wys = [...el.querySelectorAll('[data-przew], .wstazka, .kartka')].map(x => [x.className, x.scrollLeft, x.scrollTop]);
    b.n = NARZEDZIA[b.s.typ](b.s, b.st, gra.zmien = (_, lekko) => { if (lekko) odczyt(); else rysuj(); el.querySelector('.komunikat').textContent = ''; b.zmiana = true; }, gra);
    el.querySelector('.kartka').innerHTML = `<div class="papier">${b.n.dok}${b.s.dopisek ? `<p class="odreczne">${esc(b.s.dopisek)}</p>` : ''}</div>${b.n.pod || ''}`; el.querySelector('.narz').innerHTML = b.n.nar;
    for (const [k, x, y] of wys) { const e = [...el.querySelectorAll('.wstazka, .kartka')].find(q => q.className === k); if (e) { e.scrollLeft = x; e.scrollTop = y; } }
    if (b.n.po) b.n.po(el); odczyt(); el.firstChild.style.setProperty('--dol', el.querySelector('.odczyt').offsetHeight + 'px');
    if (klucz) { const e = [...el.querySelectorAll('[data-a]')].find(x => x.dataset.a === klucz && !x.disabled); if (e) e.focus({ preventScroll: true }); }
  }
  el.addEventListener('click', e => {
    const x = e.target.closest('[data-a]'); if (!x || !biezaca || biezaca.koniec || biezaca.pisze || x.disabled) return;
    const [a, ...r] = x.dataset.a.split(':'), f = biezaca.n.akcje[a]; if (f) f(r.join(':'), x);
  });
  document.addEventListener('keydown', e => {
    if (!biezaca || biezaca.koniec || biezaca.pisze || biezaca.karta !== 'narz' || !biezaca.n.klawisz || document.querySelector('dialog[open]') || e.target.matches('input, select, textarea')) return;
    if (biezaca.n.klawisz(e)) e.preventDefault();
  });
  function podpisy() {
    const b = biezaca, u = el.querySelector('.podp'), p = el.querySelector('#podp');
    u.innerHTML = b.s.podpowiedzi.slice(0, b.podp).map((t, i) => `<li><b>${['Na co patrzeć', 'Jak to policzyć', 'Pierwszy krok'][i]}</b> ${esc(t)}</li>`).join('');
    p.textContent = b.podp < 3 ? `Podpowiedź (+${TH.mmss(KARA[b.podp])})` : 'Odsłoń rozwiązanie';
  }
  function podpowiedz() {
    const b = biezaca;
    if (b.podp >= 3) { const d = TH.okno('<h2>Odsłonić rozwiązanie?</h2><p>Zobaczysz tekst i prawdziwą historię, ale ta wiadomość nie da medalu. Możesz ją potem rozwiązać jeszcze raz.</p><button type="button" class="th-przycisk" id="tak">Odsłoń</button> <button type="button" class="th-przycisk th-przycisk--cichy" data-zamknij>Próbuję dalej</button>'); d.querySelector('#tak').onclick = () => { d.close(); b.st = S.RODZAJE[b.s.typ].rozwiazanie(b.s); koniec(0); }; return; }
    b.zegar.dodaj(KARA[b.podp]); b.podp++;
    podpisy(); utrwal();
  }
  /** zagadki bez podglądu: odczyt pojawia się dopiero po sprawdzeniu ustawienia */
  async function proba() {
    const b = biezaca, o = S.RODZAJE[b.s.typ].odczyt(b.s, b.st), brak = b.n.brak && b.n.brak(); if (b.pisze) return;
    if (brak) return gra.powiedz(brak);
    if (o === b.st.odcz) return gra.powiedz('Od ostatniej próby nic się nie zmieniło.');
    if (b.s.typ === 'enigma') { b.pisze = true; b.zegar.stop(); await NARZEDZIA.pisz(o); if (biezaca !== b) return; b.pisze = false; b.zegar.start(); }
    b.st.odcz = o; if (S.trafione(b.s, b.st)) return koniec(medal(b.s, b.zegar.czas()));
    rysuj(); if (b.s.wariant === 'kable' && b.st.kable.every(x => b.s.klucz.kable.includes(x))) { utrwal(); return gra.powiedz('Ten kabel poprawił tekst. Zobacz, które litery jeszcze się nie zgadzają.'); }
    gra.kara('Z takim ustawieniem tekst nie ma sensu.');
  }
  function sprawdz() {
    if (biezaca.karta === 'not') karta('narz');
    if (PROBA.includes(biezaca.s.typ)) return proba();
    const b = biezaca, o = S.RODZAJE[b.s.typ].odczyt(b.s, b.st), k = el.querySelector('.komunikat');
    if (S.trafione(b.s, b.st)) return koniec(medal(b.s, b.zegar.czas()));
    const luki = (o.match(/·+/g) || []).length; if (luki) { k.textContent = `Brakuje jeszcze liter albo słów: ${luki}.`; return; }
    if (!b.zmiana && b.zla) { k.textContent = 'Od ostatniej próby nic się nie zmieniło.'; return; }
    gra.kara('To jeszcze nie to.');
  }

  // ── wynik ─────────────────────────────────────────────────────────────────
  function koniec(m) {
    const b = biezaca, s = b.s, h = HISTORIA[s.id], czas = Math.round(b.zegar.czas()); b.koniec = true; b.zegar.koniec(); NARZEDZIA.cisza();
    const przed = TH.kartoteka.stan().stopien, osPrzed = TH_OSIAGNIECIA.stan().filter(x => x.jest).map(x => x.id), zapisane = TH.kartoteka.zapisz(GRA, s.id, { medal: m, czas, podp: b.podp, zle: b.zle }), po = TH.kartoteka.stan(), nowe = TH_OSIAGNIECIA.stan().filter(x => x.jest && !osPrzed.includes(x.id)); delete zapis.stany[s.id]; pisz();
    const i = SPRAWY.indexOf(s), w = wyniki(), nast = [...SPRAWY.slice(i + 1), ...SPRAWY.slice(0, i)].find(x => !w[x.id] && otwarta(x.epoka));
    const t = s.jawny.replace(/ \| /g, '. ');
    el.innerHTML = `<div class="wynik"><header><p>${s.rok}</p><h1>${m ? 'Szyfr złamany' : 'Rozwiązanie'}</h1></header>
      <div class="papier czysto"><span class="stempel">${m ? 'ODCZYTANO' : 'ODSŁONIĘTO'}</span><p>${esc(t)}</p></div>
      <div class="medalrz">${ODZNAKI.medal(m)}<div><b>${m ? TH.MEDALE[m][0].toUpperCase() + TH.MEDALE[m].slice(1) : 'Bez medalu'}</b><span>Czas ${TH.mmss(czas)}${b.podp ? `, podpowiedzi: ${b.podp}` : ', bez podpowiedzi'}</span>${po.stopien > przed ? `<span class="awans">Nowy stopień w Kartotece: ${po.nazwa}</span>` : ''}${zapisane ? '' : '<span>Przeglądarka nie pozwala zapisać wyniku.</span>'}</div></div>
      ${nowe.length ? `<ul class="nowe-os" aria-label="Nowe osiągnięcia">${nowe.map(x => `<li>${ODZNAKI.osiagniecie(x.znak, true)}<div><b>${x.nazwa}</b><span>Nowe osiągnięcie w Kartotece</span></div></li>`).join('')}</ul>` : ''}
      <section class="naprawde"><h2>Naprawdę</h2><p>${esc(h.tekst)}</p>${h.uwaga ? `<p class="uwaga">${esc(h.uwaga)}</p>` : ''}<p class="uwaga">Treść odczytanej wiadomości ${s.id === 'zimmermann' ? 'jest skrótem prawdziwego telegramu' : 'została wymyślona na potrzeby gry'}.</p>
      <details><summary>Źródła (${h.zrodla.length})</summary><ul>${h.zrodla.map(q => `<li><a href="${esc(q.u)}" target="_blank" rel="noopener">${esc(q.t)}</a><span>${esc(q.w)}</span></li>`).join('')}</ul></details></section>
      <div class="dalej">${nast ? `<a class="th-przycisk" href="#${nast.id}">Następna: ${nast.tytul}</a>` : ''}<a class="th-przycisk th-przycisk--cichy" href="#">Wróć do szafy</a>${h.mapa ? `<a class="th-przycisk th-przycisk--cichy" href="${TH.korzen}mapa-historyczna/index.html?rok=${h.mapa.rok}&amp;widok=${h.mapa.widok}">Mapa: rok ${h.mapa.rok}</a>` : ''}<button type="button" class="linkowy" id="jeszcze">Rozwiąż jeszcze raz</button></div></div>`;
    el.querySelector('#jeszcze').onclick = () => zagadka(s); scrollTo(0, 0); const n = el.querySelector('h1'); n.tabIndex = -1; n.focus({ preventScroll: true });
  }

  function trasa() { const s = SPRAWY.find(x => x.id === location.hash.slice(1)); if (s && otwarta(s.epoka)) zagadka(s); else szafa(); }
  addEventListener('hashchange', trasa); addEventListener('pagehide', () => { if (biezaca && !biezaca.koniec) utrwal(); });
  setInterval(() => { if (biezaca && !biezaca.koniec) utrwal(); }, 10000);
  window.GABINET_TEST = { biezaca: () => biezaca, rysuj };
  trasa();
})();
