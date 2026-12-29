// ============================================================================
//  MOCARSTWA – interfejs (menu, panele, okna, obsługa kliknięć), wersja 2
// ============================================================================
(function () {
  'use strict';
  const M = window.Mocarstwa;
  const GM = window.GraMapa;
  const { ikona, surowiec } = window.IkonyGry;
  const kompakt = matchMedia('(max-width: 900px), (max-height: 530px)');
  const KLUCZ_ZAPISU = 'gra-mocarstwa-zapis-v18';   // wersja 18 (miasta): starsze zapisy się nie wczytują

  const UI = { stan: null, ja: null, wybrane: null, widziane: {}, faza: 'menu' };
  window.GraUI = UI;   // podgląd w konsoli (F12): GraUI.stan

  // ---- Pomocnicze -------------------------------------------------------------
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (x, m = 1) => (Math.round(x * Math.pow(10, m)) / Math.pow(10, m)).toLocaleString('pl-PL');
  const kropka = kol => `<span class="kropka" style="background:${GM.kolor(kol)}"></span>`;
  const sym = (znak, px = 18) => GM.symbol(znak[0], znak[1], px).replace('class="sz"', 'class="sz w-tekscie"');   // symbol z mapy wstawiony w tekst
  const narod = n => UI.stan.narody[n];
  const kasa = M.kasa, ilosc = M.ilosc;   // pieniądze w mln/mld $, surowce w tonach i kg
  const tury = n => (n === 1 ? 'turę' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'tury' : 'tur');
  const zywi = (bez) => Object.keys(UI.stan.narody).filter(n => narod(n).zyje && n !== bez).sort((a, b) => narod(a).nazwa.localeCompare(narod(b).nazwa, 'pl'));
  const opcjeNarodow = (bez, wybrany) => zywi(bez).map(n => `<option value="${n}" ${n === wybrany ? 'selected' : ''}>${esc(narod(n).nazwa)}</option>`).join('');

  function komunikat(tekst, typ = '', czas = 3500) {
    const d = document.createElement('div');
    d.className = 'komunikat ' + typ;
    d.textContent = tekst;
    const pole = $('#komunikaty');
    pole.appendChild(d);
    while (pole.children.length > 3) pole.firstChild.remove();   // najwyżej 3 naraz, żeby nie zasłaniały okna
    setTimeout(() => d.remove(), czas);
  }

  // Porządek okien (wersja 18, etap 4): długie opisy w wierszach – jedna linia, pełny tekst w dymku i po kliknięciu;
  // długie objaśnienia pod tabelami – zwinięte w „Jak to działa”; puste „?” przygaszone; menu „⋯ Więcej” – otwarte tylko jedno.
  const INTERAKTYWNE = 'button,select,input,textarea,a,details';
  function porzadkujOkno(pole) {
    for (const d of pole.querySelectorAll('td .opis')) {
      if (d.classList.contains('czerwony') || d.classList.contains('zielony')) continue;   // powody i wymagania zawsze w całości
      if (d.querySelector(INTERAKTYWNE + ',svg,img') || d.textContent.trim().length < 60) continue;
      d.classList.add('skrot'); d.title = d.textContent.trim().replace(/\s+/g, ' ');
      d.addEventListener('click', () => d.classList.toggle('rozwin'));
    }
    for (const d of pole.querySelectorAll('.uwaga, .opis')) {
      if (d.closest('td, .karta, .zestawy, details, .menu-start, .kontrakt-form, .karta-sur, .szansa, .podsumowanie') || d.querySelector(INTERAKTYWNE) || d.textContent.trim().length < 180) continue;
      const det = document.createElement('details'); det.className = 'info';
      det.innerHTML = '<summary>ⓘ Jak to działa</summary>';
      d.replaceWith(det); det.appendChild(d);
    }
    for (const td of pole.querySelectorAll('td')) if (td.textContent.trim() === '?' || td.textContent.trim() === '–') td.classList.add('brak-danych');
    const menu = [...pole.querySelectorAll('details.wiecej')];
    for (const d of menu) d.addEventListener('toggle', () => { if (d.open) for (const x of menu) if (x !== d) x.open = false; });
  }
  // Zwijane sekcje: każdy nagłówek sekcji w oknie (h3.sekcja) i w panelu państwa zwija i rozwija to, co jest pod nim.
  // Gra pamięta wybór (przeglądarka); data-zwin na nagłówku = na początku zwinięta.
  const KLUCZ_ZWINIETE = 'gra-mocarstwa-zwiniete', KLUCZ_ZAKLADKI = 'gra-mocarstwa-male-zakladki';
  const zPamieci = (k, brak) => { try { const w = JSON.parse(localStorage.getItem(k)); return w === null ? brak : w; } catch (e) { return brak; } };
  const doPamieci = (k, w) => { try { localStorage.setItem(k, JSON.stringify(w)); } catch (e) { /* bez zapamiętania */ } };
  function zwijaneSekcje(pole, naglowki = 'h3.sekcja') {
    const wynik = [];
    for (const h of pole.querySelectorAll(naglowki)) {
      if (h.closest('details, .dane-okno')) continue;
      const kopia = h.cloneNode(true);
      kopia.querySelectorAll('button, label, small, span:not(.nazwa-sekcji)').forEach(x => x.remove());
      const klucz = kopia.textContent.replace(/[0-9()/+·–-]/g, ' ').trim().replace(/\s+/g, ' ');
      const d = document.createElement('details'), sum = document.createElement('summary'), cialo = document.createElement('div');
      d.className = 'sekcja-zwijana'; cialo.className = 'sekcja-tresc';
      const pamiec = zPamieci(KLUCZ_ZWINIETE, {});
      d.open = klucz in pamiec ? !pamiec[klucz] : !h.hasAttribute('data-zwin');
      let x = h.nextSibling;
      h.replaceWith(d); sum.appendChild(h); d.append(sum, cialo);
      while (x && !(x.nodeType === 1 && (x.matches(naglowki) || x.matches('.stopka, .zakladki, .kontakty, .uwaga.czerwony, .miasto-przyciski')))) { const n = x.nextSibling; cialo.appendChild(x); x = n; }
      d.addEventListener('toggle', () => { const p = zPamieci(KLUCZ_ZWINIETE, {}); p[klucz] = d.open ? 0 : 1; doPamieci(KLUCZ_ZWINIETE, p); });
      wynik.push(d);
    }
    return wynik;
  }
  // przyciski okna: „zwiń / rozwiń wszystko” (gdy sekcji jest kilka) i „same ikony” przy rzędzie zakładek
  function przyciskiZwijania(pole, sekcje) {
    const zak = pole.querySelector('.zakladki'), miejsce = pole.querySelector('h2');
    if (!miejsce) return;
    const boks = document.createElement('span'); boks.className = 'zwijanie';
    if (sekcje.length > 1) {
      const b = document.createElement('button'); b.className = 'maly'; b.type = 'button'; b.dataset.zwinWszystko = '';
      const napis = () => { const otw = sekcje.some(d => d.open); b.textContent = otw ? '▴ Zwiń wszystko' : '▾ Rozwiń wszystko'; return otw; };
      napis(); b.onclick = () => { const otw = napis(); for (const d of sekcje) d.open = !otw; napis(); };
      sekcje.forEach(d => d.addEventListener('toggle', napis));
      boks.appendChild(b);
    }
    if (zak) {
      const b = document.createElement('button'); b.className = 'maly'; b.type = 'button'; b.dataset.maleZakladki = '';
      const ustaw = m => { zak.classList.toggle('male', m); b.textContent = m ? '»' : '«'; b.title = m ? 'Pokaż nazwy zakładek' : 'Zwiń zakładki do samych ikon'; b.setAttribute('aria-label', b.title); };
      ustaw(!!zPamieci(KLUCZ_ZAKLADKI, false));
      b.onclick = () => { const m = !zak.classList.contains('male'); ustaw(m); doPamieci(KLUCZ_ZAKLADKI, m); };
      boks.appendChild(b);
    }
    if (boks.children.length) miejsce.appendChild(boks);
  }
  // Pytanie „Tak / Anuluj” w stylu gry (zamiast confirm() przeglądarki). Tekst: pierwszy akapit = pytanie (nagłówek), dalsze akapity (\n\n) = opis.
  // Zwraca Promise<boolean>. opcje: tak / nie = napisy przycisków, grozne = czerwony przycisk i domyślnie „Anuluj” (wojna, kapitulacja, utrata zapisu…), ikona.
  // Esc i kliknięcie obok = Anuluj; okno pod spodem zostaje bez zmian.
  function pytaj(tekst, { tak = 'Tak', nie = 'Anuluj', grozne = false, ikona = '' } = {}) {
    return new Promise(gotowe => {
      const [pyt, ...reszta] = String(tekst).split('\n\n'), lin = x => esc(x).replace(/\n/g, '<br>');
      const tlo = document.createElement('div');
      tlo.className = 'tlo-pytania';
      tlo.innerHTML = `<div class="pytanie${grozne ? ' grozne' : ''}" role="alertdialog" aria-modal="true" aria-labelledby="pytanie-tytul">
        <h3 id="pytanie-tytul">${ikona ? `<span class="pytanie-ikona">${ikona}</span>` : ''}<span>${lin(pyt)}</span></h3>
        ${reszta.length ? `<div class="pytanie-opis">${reszta.map(a => `<p>${lin(a)}</p>`).join('')}</div>` : ''}
        <div class="pytanie-przyciski"><button data-nie>${esc(nie)}</button><button data-tak class="${grozne ? 'wojna mocna' : 'glowny'}">${esc(tak)}</button></div></div>`;
      const poprzedni = document.activeElement;
      const koniec = w => { window.removeEventListener('keydown', klaw, true); tlo.remove(); if (poprzedni && poprzedni.isConnected && poprzedni.focus) poprzedni.focus(); gotowe(w); };
      const klaw = e => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); koniec(false); }
        else if (e.key === 'Tab') { const b = [...tlo.querySelectorAll('button')], i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); }
      };
      window.addEventListener('keydown', klaw, true);
      tlo.onclick = e => { if (e.target === tlo) koniec(false); };
      tlo.querySelector('[data-tak]').onclick = () => koniec(true);
      tlo.querySelector('[data-nie]').onclick = () => koniec(false);
      document.body.appendChild(tlo);
      tlo.querySelector(grozne ? '[data-nie]' : '[data-tak]').focus();
    });
  }

  // Okno „📄 Dane” na cały ekran (nad bieżącym oknem, które zostaje bez zmian): wszystkie dane o budynku, sprzęcie, fortyfikacji, operacji
  // albo działaniu wojennym. Przycisk: przyciskDanych('rodzaj:klucz[:cel]'); kliknięcie obsługuje jeden nasłuch na dokumencie (otworzDane).
  const przyciskDanych = klucz => `<button class="maly przycisk-dane" data-dane="${esc(klucz)}" title="Wszystkie dane o tym obiekcie">📄 Dane</button>`;
  // strona z objaśnieniem zasad (js/opisy.js); napis = dopisek, gdy obok siebie stoi kilka przycisków
  const temat = (klucz, napis) => `<button class="maly przycisk-dane" data-dane="temat:${klucz}" title="Jak to działa: ${esc(OPISY[klucz].t)}">📄 ${napis ? esc(napis) : 'Dane'}</button>`;
  const OPISY = window.OpisyGry(M, UI);
  function pokazDane(tytul, html) {
    const tlo = document.createElement('div');
    tlo.className = 'tlo-danych';
    tlo.innerHTML = `<div class="dane-okno" role="dialog" aria-modal="true" aria-labelledby="dane-tytul">
      <div class="dane-naglowek"><h2 id="dane-tytul">${tytul}</h2><button class="maly" data-dane-wroc>← Wróć</button></div>
      <div class="dane-tresc">${html}</div></div>`;
    const poprzedni = document.activeElement;
    const koniec = () => { window.removeEventListener('keydown', klaw, true); tlo.remove(); if (poprzedni && poprzedni.isConnected && poprzedni.focus) poprzedni.focus(); };
    const klaw = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); koniec(); } };
    window.addEventListener('keydown', klaw, true);
    tlo.onclick = e => { if (e.target === tlo) koniec(); };
    tlo.querySelector('[data-dane-wroc]').onclick = koniec;
    document.body.appendChild(tlo);
    tlo.querySelector('[data-dane-wroc]').focus();
  }
  // koszt z etykietą: dwie wyśrodkowane linijki – pogrubiona etykieta („Rozbudowa:”), pod nią koszt (i ewentualnie mały dopisek)
  const kosztBlok = (etykieta, koszt, dopisek) => `<div class="koszt-blok"><b>${etykieta}:</b><span>${koszt}</span>${dopisek ? `<small>${dopisek}</small>` : ''}</div>`;

  // „to samo okno”: ten sam tytuł (bez liczb i przycisków) i te same zakładki – po każdej akcji zostaje w tym samym miejscu, z tymi samymi rozwiniętymi częściami
  function kluczOkna(p) {
    const h = p && p.querySelector('h1,h2'); if (!h) return null;
    const k = h.cloneNode(true); k.querySelectorAll('button, small, .zwijanie, .wyciszony').forEach(x => x.remove());
    return k.textContent.replace(/[\d\s.,]+/g, ' ').trim() + [...p.querySelectorAll('.aktywna')].filter(x => x.closest('.zakladki, .wp-zakladki')).map(x => JSON.stringify({ ...x.dataset })).join();
  }
  const opisSzczegolow = d => (d.querySelector('summary') ? d.querySelector('summary').textContent.replace(/[\d\s.,+−()/-]+/g, ' ').trim() : '');
  function okno(html, { klasa = '', przyMapie = false, zamykalne = true } = {}) {
    const poprzednie = $('#okno .okno');
    const przewiniecie = poprzednie?.scrollTop || 0;
    const byloKlucz = kluczOkna(poprzednie), otwarte = {};
    const PRZEWIJANE = '.tabela-ramka, .tabela-przewin, .zakladki, [data-przewin]', przewiniete = poprzednie ? [...poprzednie.querySelectorAll(PRZEWIJANE)].map(x => [x.className, x.scrollTop, x.scrollLeft]) : [];   // długie tabele przewijają się same
    if (byloKlucz) poprzednie.querySelectorAll('details:not(.sekcja-zwijana):not(.wiecej)').forEach(d => { otwarte[opisSzczegolow(d)] = d.open; });
    zamknijOkno();
    const tlo = document.createElement('div');
    tlo.className = 'tlo-okna' + (przyMapie ? ' przy-mapie' : '');
    tlo.id = 'okno';
    tlo.innerHTML = `<div class="okno ${klasa}">${zamykalne ? '<button class="zamknij" data-zamknij>✕</button>' : ''}${html}</div>`;
    const pole = tlo.firstElementChild;
    const tytul = pole.querySelector('h1,h2');
    if (tytul) { tytul.id = 'tytul-okna'; pole.setAttribute('aria-labelledby', tytul.id); }
    else pole.setAttribute('aria-label', 'Wybór państwa');
    pole.setAttribute('role', 'dialog');
    if (!przyMapie) pole.setAttribute('aria-modal', 'true');
    const zamknij = pole.querySelector('.zamknij');
    if (zamknij) {
      zamknij.setAttribute('aria-label', 'Zamknij');
      zamknij.innerHTML = ikona('zamknij');
    }
    for (const tabela of pole.querySelectorAll('table')) {
      const ramka = document.createElement('div');
      ramka.className = 'tabela-ramka';
      tabela.replaceWith(ramka);
      ramka.appendChild(tabela);
      // Na wąskim ekranie każdy wiersz dostaje własne podpisy pól.
      const th = [...tabela.querySelectorAll('th')];
      if (th.length > 6) { ramka.classList.add('ranking'); continue; }
      for (const row of tabela.tBodies[0]?.rows || []) {
        for (const [i, td] of [...row.cells].entries()) {
          const label = th[i]?.title || th[i]?.textContent;
          if (label && i && td.colSpan === 1) td.dataset.pole = label;
        }
      }
    }
    szukajkiPanstw(pole);
    porzadkujOkno(pole);
    if (UI.stan && UI.ja && !pole.querySelector('.zestawy')) { const sekcje = zwijaneSekcje(pole); if (!pole.classList.contains('miasto-okno')) przyciskiZwijania(pole, sekcje); }
    document.body.appendChild(tlo);
    const zak = pole.querySelector('[data-zak].aktywna');
    const tenSamSklep = zak && zak.dataset.zak === poprzednie?.querySelector('[data-zak].aktywna')?.dataset.zak;
    const teSameKarty = pole.querySelector('.surowce-wybor') && poprzednie?.querySelector('.surowce-wybor');
    const toSamo = !!byloKlucz && kluczOkna(pole) === byloKlucz;
    if (toSamo) pole.querySelectorAll('details:not(.sekcja-zwijana):not(.wiecej)').forEach(d => { const k = opisSzczegolow(d); if (k in otwarte) d.open = otwarte[k]; });
    if (teSameKarty || tenSamSklep || toSamo) {
      if (przewiniete.some(x => x[1] || x[2])) { const teraz = [...pole.querySelectorAll(PRZEWIJANE)]; przewiniete.forEach(([kl, y, x], i) => { const e = teraz[i]; if (e && e.className === kl) { e.scrollTop = y; e.scrollLeft = x; } }); }
      pole.scrollTop = przewiniecie;
    }
    $('#gra-ui').inert = true;
    $('#map').inert = !przyMapie;
    tlo.addEventListener('click', e => {
      if (e.target.closest('[data-zamknij]')) zamknijOkno();
      else if (e.target === tlo && zamykalne && !przyMapie) zamknijOkno();
    });
    return tlo.querySelector('.okno');
  }
  // Przy każdej liście państw: pole wyszukiwania. Wpisane litery zawężają listę; gdy zostaje jedno państwo
  // (albo po Enter – pierwsze z listy), zostaje wybrane.
  function szukajkiPanstw(pole) {
    if (!UI.stan) return;
    for (const sel of pole.querySelectorAll('select')) {
      const opcje = [...sel.options].filter(x => x.value);
      if (opcje.length < 6 || !opcje.every(x => UI.stan.narody[x.value])) continue;
      const inp = document.createElement('input');
      inp.type = 'search'; inp.className = 'szukaj-panstwa'; inp.placeholder = 'Szukaj…'; inp.setAttribute('aria-label', 'Szukaj państwa na liście');
      sel.before(inp);
      const filtruj = () => {
        const q = inp.value.trim().toLowerCase();
        return [...sel.options].filter(x => { const ok = !q || !x.value || x.textContent.toLowerCase().includes(q); x.hidden = !ok; return ok && x.value; });
      };
      const wybierz = x => { if (x && sel.value !== x.value) { sel.value = x.value; sel.dispatchEvent(new Event('change', { bubbles: true })); } };
      inp.oninput = () => { const w = filtruj(); if (w.length === 1) wybierz(w[0]); };
      inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); wybierz(filtruj()[0]); } };
    }
  }
  function zamknijOkno() {
    $('#okno')?.remove();
    $('#gra-ui').inert = $('#map').inert = false;
  }

  // ---- Cofanie ruchów: przed każdym ruchem gracza powstaje kopia stanu. Ruch, w którym było losowanie (albo który coś odkrywa),
  //      czyści listę – cofać można tylko do niego. Lista znika na końcu tury.
  const NIE_COFNIESZ = new Set(['koniecTury', 'sledztwo', 'zwiad', 'atak', 'specjalna', 'operacja', 'szturm', 'wybierzZestaw', 'wybierzPakiet', 'przelosuj', 'samouczek']);
  const COFEK = 8;
  let cofki = [];
  const akcjaGry = M.akcja, losy = s => Object.keys(s).filter(k => k.startsWith('los')).map(k => s[k]).join();   // każda część gry ma własny ciąg losowań
  M.akcja = function (stan, n, a) {
    if (stan !== UI.stan || !n || n !== UI.ja || UI.faza !== 'gra') return akcjaGry(stan, n, a);
    const przed = NIE_COFNIESZ.has(a.typ) ? null : JSON.stringify(stan), los = losy(stan), w = akcjaGry(stan, n, a), nowy = losy(stan);
    ruchow++; if (!w.ok && nowy === los) return w;
    if (przed && w.ok && nowy === los && !stan.koniec) { cofki.push(przed); if (cofki.length > COFEK) cofki.shift(); } else if (a.typ !== 'samouczek') cofki = [];
    return w;
  };
  function cofnij() {
    if (!cofki.length) { komunikat('Nie ma czego cofnąć. Ruchów z losowaniem nie da się cofnąć.', 'blad'); return; }
    UI.stan = JSON.parse(cofki.pop());
    renderuj(); odswiezOkno(); komunikat('↩ Cofnięto ostatni ruch.');
  }
  // ---- Okno zostaje otwarte po cofnięciu ruchu: każde okno pamięta, czym zostało otwarte, i otwiera się jeszcze raz ze świeżym stanem gry ----
  //      (funkcja, która po drodze wykonała ruch, się nie liczy – np. „Zbuduj” koszary – wtedy pamiętane jest okno otwarte po tym ruchu)
  let otwieracz = null, ruchow = 0;
  const pamietaj = f => function (...a) {
    const przed = $('#okno'), ile = ruchow;
    try { return f.apply(this, a); }
    finally { const o = $('#okno'); if (ile === ruchow && o && o !== przed) otwieracz = { o, otworz: () => pamietaj(f)(...a) }; }
  };
  function odswiezOkno() {
    const o = $('#okno'); if (!o) return;
    const zak = o.querySelector('.zakladki .aktywna, .wp-zakladki .aktywna'), tenSam = otwieracz && otwieracz.o === o;
    try { if (tenSam) otwieracz.otworz(); else if (zak && zak.onclick) zak.click(); else zamknijOkno(); }
    catch (e) { console.error(e); zamknijOkno(); }   // np. okno rzeczy, która po cofnięciu już nie istnieje
    if ($('#okno') === o) zamknijOkno();              // nie odświeżyło się: lepiej zamknąć, niż pokazywać stare liczby
  }

  // cicho: bez dymku przy odmowie (gdy odpowiedź pokazuje samo okno)
  function wykonaj(akcja, cicho) {
    const w = M.akcja(UI.stan, UI.ja, akcja);
    if (!w.ok) komunikat(w.blad, 'blad', 5000);
    else if (w.tekst && !(cicho && (w.zgoda === false || w.udana !== undefined))) komunikat(w.tekst, w.zgoda === false || w.udana === false ? 'blad' : 'dobry', w.zgoda === false ? 7000 : 3500);
    for (const t of w.zadania || []) komunikat('🎯 ' + t, 'zadanie', 6000);
    if (w.samouczek) komunikat('🎓 ' + w.samouczek, 'zadanie', 6000);
    WO.poAkcji(akcja, w);   // dźwięk i osiągnięcia (js/okno-oprawy.js)
    renderuj();
    if (w.ok && akcja.typ !== 'nakaz' && M.decyzjePoWojnie(UI.stan, UI.ja).length) setTimeout(() => { if (UI.ja) WO.poZwyciestwie(); }, 60);   // wojna wygrana w środku tury
    // niektóre drogi kończą grę od razu, w środku tury
    // (z opóźnieniem – żeby okno, z którego kliknięto, nie zasłoniło ogłoszenia wyniku)
    if (UI.stan.koniec && !UI.stan.koniec.pokazane) { UI.stan.koniec.pokazane = true; zapiszLokalnie(); setTimeout(() => pokazKoniec(UI.ja, true), 50); }
    return w;
  }

  // pasek działu: skala od najgorszego do najlepszego stanu
  function pasek(k, poziom) {
    const D = M.DZIALY[k];
    const p = Math.max(0, Math.min(1, D.minus ? poziom / 10 : (poziom + 5) / 15));
    return `<span class="poziom ${D.minus || poziom < 0 ? 'minus' : ''}"><span style="width:${Math.round(p * 100)}%"></span></span>`;
  }
  const zlyStan = (k, v) => (M.DZIALY[k].minus ? v > 0 : v < 0);
  // stan działu państwa razem z „ułamkiem kroku” (np. Mosad: 520 agentów)
  const stanDzialu = (N, k, krotko) => M.fmtDzial(k, N.d[k] + ((N.ul || {})[k] || 0), krotko);
  function zdolnoscHtml(N) {
    const Zd = M.ZDOLNOSCI[N.zdolnosc];
    return Zd ? `<div class="zdolnosc"><b>✦ ${esc(Zd.nazwa)}</b> – ${esc(Zd.opis)}</div>` : '';
  }
  const staleTekst = N => (N.stale ? Object.entries(N.stale).map(([k, v]) => `${M.DZIALY[k].nazwa} ${M.zmiana(k, 0, v)}`).join(', ') : '');
  function kosztHtml(k, N) {
    const cz = [];
    if (k.pieniadze) cz.push(`<span class="kz ${N.skarb < k.pieniadze ? 'czerwony' : ''}">${ikona("skarb")} ${kasa(k.pieniadze)}</span>`);
    for (const [s, q] of Object.entries(k.sur || {})) cz.push(`<span class="kz ${N.sur[s] < q ? 'czerwony' : ''}" title="${M.SUROWCE[s].nazwa} (masz ${ilosc(s, N.sur[s])})">${surowiec(s)} ${ilosc(s, q)}</span>`);
    return cz.join(' · ');
  }
  // surowce w grupach (M.GRUPY_SUROWCOW): f(klucz) → html; naglowek(nazwa) → nagłówek grupy, pusty dla grup bez surowców
  const wGrupach = (f, naglowek, filtr = () => true) => M.GRUPY_SUROWCOW.map(([n, l]) => { const w = l.filter(filtr); return w.length ? naglowek(n) + w.map(f).join('') : ''; }).join('');
  const wierszGrupy = kolumn => n => `<tr class="grupa"><td colspan="${kolumn}">${n}</td></tr>`;
  // lista bonusów zestawu: zmiana w każdym dziale (zielone = dobrze, czerwone = źle)
  // (gospodarka na karcie = firmy na start, korupcja = afery, wpływy = obce siatki w budynkach)
  const ileSlowo = (x, jeden, kilka, wiele) => (x === 1 ? jeden : x % 10 >= 2 && x % 10 <= 4 && (x % 100 < 12 || x % 100 > 14) ? kilka : wiele);
  function zmianaBonusu(k, v) {
    if (k === 'gospodarka') { const f = Math.round(v * M.ZASADY.gospodarka.firmyZaKrok); return `${f > 0 ? '+' : '−'}${Math.abs(f)} ${ileSlowo(Math.abs(f), 'firma', 'firmy', 'firm')}`; }
    if (k === 'korupcja') return `+${v} ${ileSlowo(v, 'afera', 'afery', 'afer')}`;
    if (k === 'wplywy') return `+${v} ${ileSlowo(v, 'obca siatka', 'obce siatki', 'obcych siatek')}`;
    return M.zmiana(k, 0, v);
  }
  function bonusHtml(b) {
    return Object.entries(b).map(([k, v]) => `<div class="bonus"><span>${ikona(k)} ${esc(M.DZIALY[k].nazwa)}</span><b class="${v === 0 ? 'wyciszony' : zlyStan(k, v) ? 'czerwony' : 'zielony'}">${v === 0 ? '–' : zmianaBonusu(k, v)}</b></div>`).join('');
  }
  function dzialyHtml(N) {
    return '<div class="dzialy">' + Object.entries(M.DZIALY).map(([k, D]) => `
      <div class="dzial" title="${esc(D.opis)}${D.jak ? ' Jak rośnie: ' + esc(D.jak) + '.' : ''}"><span class="ik">${ikona(k)}</span><span class="nz">${esc(D.nazwa)}</span>
      <b class="${zlyStan(k, N.d[k]) ? 'czerwony' : ''}">${stanDzialu(N, k)}</b></div>`).join('') + '</div>';
  }

  // ---- Zapis --------------------------------------------------------------------
  function zapiszLokalnie() {
    try { localStorage.setItem(KLUCZ_ZAPISU, JSON.stringify({ stan: UI.stan, widziane: UI.widziane })); } catch (e) { console.warn('Zapis nieudany', e); }
  }
  function wczytajLokalnie() {
    try {
      const d = JSON.parse(localStorage.getItem(KLUCZ_ZAPISU) || 'null');
      return d && d.stan && d.stan.wersja === M.WERSJA_ZAPISU && !d.stan.kamp ? d : null;   // stan.kamp: kampania sprzed 27.12.2026, dziś osobna gra
    } catch (e) { return null; }
  }
  function zapiszDoPliku() {
    const s = UI.stan;
    const blob = new Blob([JSON.stringify({ stan: s, widziane: UI.widziane }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mocarstwa-${s.scenariusz}-${s.rok}-kw${s.kwartal}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function wczytajZPliku() {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
      try {
        const dane = JSON.parse(await inp.files[0].text());
        if (!dane.stan || !dane.stan.narody) throw new Error('To nie jest zapis gry.');
        if (dane.stan.wersja !== M.WERSJA_ZAPISU) throw new Error('Ten zapis pochodzi ze starszej wersji gry (inne zasady).');
        await wznow(dane);
      } catch (e) { komunikat('Nie udało się wczytać: ' + e.message, 'blad', 6000); }
    };
    inp.click();
  }

  // ---- Menu startowe ---------------------------------------------------------
  function menuStart() {
    UI.faza = 'menu'; WO.nastroj();
    $('#gra-ui').hidden = true;
    const zapis = wczytajLokalnie();
    const kamp = WO.ostatniaKampania(); let opisZapisu = '';
    if (zapis) {
      const g = Object.values(zapis.stan.narody).filter(n => n.gracz === 'czlowiek').map(n => n.nazwa);
      opisZapisu = `${g.join(', ')} · ${M.data(zapis.stan)}`;
    }
    const o = okno(`
      <div class="menu-start">
        <h1>MOCARSTWA</h1>
        <div class="podtytul">gra strategiczna o potęgę na mapie świata</div>
        <div class="przyciski">
          ${zapis ? `<button class="glowny" id="m-kontynuuj">▶ Kontynuuj<br><small>${esc(opisZapisu)}</small></button>` : ''}
          <button ${zapis ? '' : 'class="glowny"'} id="m-nowa">Nowa gra</button>
          ${kamp ? `<button id="m-kamp">▶ ${kamp.ikona} ${esc(kamp.nazwa)}<br><small>rozdział ${kamp.nr}</small></button>` : ''}
          <button id="m-kampanie">📖 Kampanie <small>${WO.ileKampanii()} z ${M.KG.KOLEJNOSC.length}</small></button>
          <button id="m-wyzwania">🏅 Wyzwania <small>${WO.ileMedali(M.WYZWANIA)} z ${M.WYZWANIA.length}</small></button>
          <button id="m-plik">Wczytaj grę</button>
          <button id="m-zasady">Jak grać?</button>
          <button id="m-osi">🎖️ Osiągnięcia <small>${WO.ileOsiagniec()} z ${M.OSIAGNIECIA.length}</small></button>
          <button id="m-dzwiek">🔊 Dźwięk i ruch</button>
        </div>
        <a href="../index.html">← wszystkie mapy</a>
      </div>`, { klasa: 'waskie', zamykalne: false });
    o.parentElement.classList.add('tlo-menu');   // tło: grafika/menu.jpg
    if (zapis) o.querySelector('#m-kontynuuj').onclick = () => wznow(zapis);
    o.querySelector('#m-nowa').onclick = wyborScenariusza;
    if (kamp) o.querySelector('#m-kamp').onclick = () => WO.wznowKampanie(kamp.id);
    o.querySelector('#m-kampanie').onclick = () => WO.kampanie(menuStart);
    o.querySelector('#m-wyzwania').onclick = () => WO.wyzwania(menuStart);
    o.querySelector('#m-plik').onclick = () => WO.zapisy(menuStart);
    o.querySelector('#m-zasady').onclick = () => zasady(menuStart);
    o.querySelector('#m-osi').onclick = () => WO.osiagniecia(menuStart);
    o.querySelector('#m-dzwiek').onclick = () => WO.ustawienia(menuStart);
  }

  // start historyczny: różnica sił i sojusznicy (scenariusze/1936h.js)
  function startTekst(sc, n) {
    if (!sc.historyczny) return '';
    const s = (sc.sily || {})[n] || {}, l = staleTekst({ stale: Object.fromEntries(Object.entries(s).filter(([k]) => k !== 'skarb')) }), soj = [...new Set((sc.sojusze || []).filter(g => g.czlonkowie.includes(n)).flatMap(g => g.czlonkowie))].filter(x => x !== n).map(x => sc.narody[x].nazwa);
    return `<div class="opis">Na start: ${esc(l || 'bez różnic')}${s.skarb ? `, pieniądze ×${M.liczba(s.skarb, 1)}` : ''}${soj.length ? ` · sojusznicy: ${esc(soj.join(', '))}` : ''}</div>`;
  }
  let kontWybor = '';   // tryb kontynentu: '' = cały świat (js/kontynent.js)
  const OBRAZY_LAT = new Set(['1914', '1936', '1936h', '1945', '1962', '2026']);   // obrazy kart: grafika/lata/<id>.webp (narzedzia/grafiki-lat.js)
  function wyborScenariusza() {
    const opisK = s => { const K = M.krajeKontynentu(s.id, kontWybor); return `${Object.keys(K.narody).length} krajów · gra ${M.graczeKontynentu(s.id, kontWybor, []).length} państw`; };
    const karty = Object.values(window.SCENARIUSZE).filter(s => !s.ukryty && (!kontWybor || !s.historyczny)).sort((a, b) => a.rok - b.rok || (a.id < b.id ? -1 : 1)).map(s => `
      <button class="karta" data-scen="${s.id}"${OBRAZY_LAT.has(s.id) ? ` style="--obraz:url(grafika/lata/${s.id}.webp)"` : ''}>
        <div class="rok">${s.rok}</div>
        <h3>${esc(kontWybor ? M.KONTYNENTY[kontWybor].nazwa : s.nazwa.replace(/ [0-9]{4}$/, ''))}</h3><p><span class="znaczek">${s.historyczny ? '📜 Prawdziwe siły' : '⚖️ Równy start'}</span></p>
        ${kontWybor ? `<p>${opisK(s)}</p>` : `<p>${esc(s.opis)}</p>
        <p>${Object.keys(s.narody).length} państw · ${Object.keys(s.terytoria).length} terytoriów</p>`}
      </button>`).join('');
    const o = okno(`<h2>Wybierz scenariusz</h2>
      <div class="panstwa-wybor kontynenty">${[['', '🌍 Cały świat']].concat(Object.entries(M.KONTYNENTY).map(([k, K]) => [k, K.nazwa])).map(([k, n]) => `<button class="${k === kontWybor ? 'wybrany' : ''}" data-kont="${k}" aria-pressed="${k === kontWybor}">${esc(n)}</button>`).join('')} ${temat('kontynent')}</div>
      <div class="karty">${karty}</div>
      <div class="stopka"><button id="s-wstecz">← Wstecz</button></div>`, { zamykalne: false, klasa: 'okno-scenariusze' });
    o.querySelectorAll('[data-kont]').forEach(b => b.onclick = () => { kontWybor = b.dataset.kont; wyborScenariusza(); });
    o.querySelectorAll('.karta').forEach(k => k.onclick = () => wyborPanstw(k.dataset.scen, kontWybor));
    o.querySelector('#s-wstecz').onclick = menuStart;
  }

  async function wyborPanstw(baza, kont) {
    const sc = kont ? M.scenKontynentu(M.idKontynentu(baza, kont)) : window.SCENARIUSZE[baza], scenId = sc.id;
    try { await GM.wczytaj(sc); } catch (e) { komunikat(e.message + ' (uruchom grę przez Live Server)', 'blad', 6000); return; }
    const podglad = M.nowaGra({ scenariusz: scenId, gracze: [], ziarno: 1 });
    UI.stan = podglad; UI.faza = 'wybor'; GM.swiat(sc);
    const gracze = [];
    let trudnosc = 'agresywny', poziom = 'sredni', prosty = false;
    GM.opisTooltip = tid => `<b>${esc(sc.terytoria[tid].n)}</b><br>${esc(podglad.narody[podglad.t[tid].w].nazwa)}${sc.grywalne.includes(podglad.t[tid].w) ? '<br><span class="zielony">można grać</span>' : ''}`;
    const przelacz = n => {
      const i = gracze.indexOf(n);
      if (i >= 0) gracze.splice(i, 1); else gracze.push(n);
      rysuj();
    };
    const moznaGrac = new Set(sc.grywalne);
    GM.naKlik = tid => {
      if (!tid) return;
      const n = podglad.t[tid].w;
      if (moznaGrac.has(n)) przelacz(n); else komunikat(`${podglad.narody[n].nazwa}: tym państwem kieruje komputer – wybierz jedno z wyróżnionych.`, 'blad');
    };
    const o = okno('', { przyMapie: true, zamykalne: false });
    const rysuj = () => {
      GM.odswiez(podglad, { podglad: new Set(gracze), grywalne: moznaGrac });
      const polecane = (kont ? sc.grywalne.slice().sort((a, b) => podglad.narody[a].nazwa.localeCompare(podglad.narody[b].nazwa, 'pl')) : sc.grywalne).map(n => {
        const N = podglad.narody[n];
        const Zd = M.ZDOLNOSCI[N.zdolnosc];
        return `<button class="maly ${gracze.includes(n) ? 'wybrany' : ''}" data-n="${n}" title="${esc(staleTekst(N))}${Zd ? ' · ' + esc(Zd.nazwa) + ': ' + esc(Zd.opis) : ''}">${kropka(N.kolor)}${esc(N.nazwa)}</button>`;
      }).join('');
      const lista = gracze.map((n, i) => {
        const N = podglad.narody[n];
        return `<div class="gracz"><span class="nr">${i + 1}.</span>${kropka(N.kolor)}<span class="nazwa">${esc(N.nazwa)}
          ${N.stale ? `<div class="opis">Stałe bonusy: ${esc(staleTekst(N))}</div>` : ''}${startTekst(sc, n)}${zdolnoscHtml(N)}</span>
          <button class="maly" data-usun="${n}">✕</button></div>`;
      }).join('') || '<div class="wyciszony">Nikt jeszcze nie wybrał państwa.</div>';
      o.innerHTML = `
        <h2>${esc(sc.nazwa)}</h2>
        <div class="wyciszony" style="font-size:13px">${esc(sc.opis)}</div>
        <h3 class="sekcja">Państwa do wyboru (${sc.grywalne.length})${kont ? ' ' + temat('kontynent') : ''}</h3>
        <div class="panstwa-wybor">${polecane}</div>
        <div class="uwaga">Możesz też kliknąć wyróżnione państwo na mapie. ${sc.historyczny ? 'Państwa startują z różną siłą, sojuszami i relacjami.' : 'Wszystkie państwa startują równo – o sile decydują wylosowane bonusy i twoje decyzje.'} Każde wybrane państwo to osobny gracz (gracie na zmianę przy jednym komputerze). Pozostałymi państwami ${kont ? 'kontynentu' : 'świata'} kieruje komputer.</div>
        <h3 class="sekcja">Gracze</h3>
        <div class="gracze-lista">${lista}</div>
        ${kont && gracze.length ? `<div class="opis">Rywale (${M.graczeKontynentu(baza, kont, gracze).length - gracze.length}): ${M.graczeKontynentu(baza, kont, gracze).filter(n => !gracze.includes(n)).map(n => kropka(podglad.narody[n].kolor) + esc(podglad.narody[n].nazwa)).join(', ')}</div>` : ''}
        <h3 class="sekcja">Poziom trudności ${temat('trudnosc')}</h3>
        <div class="panstwa-wybor">${Object.entries(M.ZASADY.poziomy).map(([k, T]) => `<button class="maly ${k === poziom ? 'wybrany' : ''}" data-poziom="${k}">${esc(T.nazwa)}</button>`).join('')}</div>
        <div class="opis">${esc(M.ZASADY.poziomy[poziom].opis)}</div>
        <h3 class="sekcja">Zachowanie rywali</h3>
        <div class="panstwa-wybor">${Object.entries(M.ZASADY.trudnosc).map(([k, T]) => `<button class="maly ${k === trudnosc ? 'wybrany' : ''}" data-trud="${k}" title="${esc(T.opis)}">${esc(T.nazwa)}</button>`).join('')}</div>
        <div class="opis">${esc(M.ZASADY.trudnosc[trudnosc].opis)}</div>
        <label class="przelacznik-duzy"><input type="checkbox" id="w-prosty" ${prosty ? 'checked' : ''}><span><b>🎓 Samouczek i tryb prosty</b><small>10 kroków na początek, a kolejne przyciski pojawiają się z czasem</small></span></label>
        <div class="stopka"><button id="w-wstecz">← Scenariusze</button><button class="glowny" id="w-start" ${gracze.length ? '' : 'disabled'}>Losuj bonusy ▶</button></div>`;
      o.querySelectorAll('[data-n]').forEach(b => b.onclick = () => przelacz(b.dataset.n));
      o.querySelectorAll('[data-usun]').forEach(b => b.onclick = () => przelacz(b.dataset.usun));
      o.querySelectorAll('[data-trud]').forEach(b => b.onclick = () => { trudnosc = b.dataset.trud; rysuj(); });
      o.querySelectorAll('[data-poziom]').forEach(b => b.onclick = () => { poziom = b.dataset.poziom; rysuj(); });
      o.querySelector('#w-prosty').onchange = e => { prosty = e.target.checked; };
      o.querySelector('#w-wstecz').onclick = wyborScenariusza;
      o.querySelector('#w-start').onclick = () => rozpocznij(Object.assign({ scenariusz: baza, gracze: gracze.slice(), trudnosc, poziom, prosty }, kont ? { kontynent: kont } : {}));
    };
    rysuj();
  }

  // Przed grą: każdy gracz wybiera jedną z pięciu zakrytych kart bonusów; po wyborze odsłaniają się wszystkie
  const TYPY_KART = { plusy: 'Same plusy', mieszana: 'Mieszana', minusy: 'Same minusy' };
  function wyborZestawow(kolejka, potem) {
    const n = kolejka.find(x => narod(x).zestawy);
    if (!n) { potem(); return; }
    const N = narod(n);
    GM.odswiez(UI.stan, { podglad: new Set([n]) });
    const wybrany = M.PAKIETY[pakiet] ? pakiet : null;
    const karty = N.zestawy.map((z, i) => `<button class="karta zakryta" data-zestaw="${i}"><div class="znak-zap">?</div><div class="hrhr">Karta ${i + 1}</div></button>`).join('');
    const o = okno(`
      <div class="wyciszony">Losowanie bonusów przed grą${kolejka.length > 1 ? ' · przekaż komputer graczowi' : ''}</div>
      <h2 style="font-size:24px">${kropka(N.kolor)}${esc(N.nazwa)}</h2>
      <p>Wybierz pakiet albo kartę ${temat('karty')}</p>
      ${N.stale || N.zdolnosc ? `<div class="szansa"><b>To państwo ma zawsze:</b>${N.stale ? `<div class="bonusy">${bonusHtml(N.stale)}</div>` : ''}${zdolnoscHtml(N)}</div>` : ''}
      <h3 class="sekcja">🎁 Pakiety bonusów</h3>
      <div class="pakiety">${Object.entries(M.PAKIETY).map(([id, P]) => `<button class="pakiet ${id === wybrany ? 'wybrany' : ''}" data-pakiet="${id}"><b>${P.ikona} ${esc(P.nazwa)}</b>${P.b.map(k => `<span>${nazwaBonusu(k)}<i>${zakresBonusu(k)}</i></span>`).join('')}${P.premie ? `<span class="kr-skutki">${M.opisSkutkow(P.premie).map(x => `<span class="dobry">${esc(x.t)}</span>`).join('')}</span>` : ''}<small class="pakiet-bud">🏗️ ${esc(tekstBudynkow(n, id))}</small><small class="pakiet-ukryty">❓ Ukryty bonus</small></button>`).join('')}</div>
      <div class="stopka"><button class="glowny" id="z-pakiet" ${wybrany ? '' : 'disabled'}>🎲 Losuj bonusy</button></div>
      <h3 class="sekcja">🎴 Karty <span class="wyciszony">2 × same plusy, 3 × mieszana</span></h3>
      <div class="zestawy">${karty}</div>`, { klasa: 'szerokie', zamykalne: false });
    o.querySelectorAll('[data-pakiet]').forEach(b => b.onclick = () => { pakiet = b.dataset.pakiet; o.querySelectorAll('[data-pakiet]').forEach(x => x.classList.toggle('wybrany', x === b)); o.querySelector('#z-pakiet').disabled = false; });
    o.querySelector('#z-pakiet').onclick = () => { const w = M.akcja(UI.stan, n, { typ: 'wybierzPakiet', id: pakiet }); if (w.ok) { pakiet = null; wynikiPakietu(n, () => wyborZestawow(kolejka, potem)); } else komunikat(w.blad, 'blad'); };
    o.querySelectorAll('[data-zestaw]').forEach(k => k.onclick = () => {
      M.akcja(UI.stan, n, { typ: 'wybierzZestaw', i: +k.dataset.zestaw });
      const od = N.odkryte || { karty: [], wybrana: -1 };
      const odkryte = od.karty.map((z, i) => `<div class="karta odkryta ${i === od.wybrana ? 'wybrana' : 'wyciszona'}">
        <div class="rok">${i === od.wybrana ? '✔ Twoja karta' : `Karta ${i + 1}`}</div><div class="typ-karty ${z.typ}">${esc(TYPY_KART[z.typ] || '')}</div>
        <div class="bonusy">${bonusHtml(Object.fromEntries(Object.entries(z.b).filter(([, v]) => v))) || '<div class="wyciszony">bez zmian</div>'}${(z.dod || []).map(k => M.DODATKI_KART[k]).filter(Boolean).map(D => `<div class="dodatek-karty"><b>${D.ikona} ${esc(D.nazwa)}</b><small>${esc(D.opis)}</small></div>`).join('')}${z.bud && M.PAKIETY[z.bud] ? `<div class="dodatek-karty"><b>🏗️ Budynki na start</b><small>${esc(tekstBudynkow(n, z.bud))}</small></div>` : ''}</div></div>`).join('');
      const o2 = okno(`<div class="wyciszony">Karty odsłonięte</div>
        <h2 style="font-size:22px">${kropka(N.kolor)}${esc(N.nazwa)} – wylosowana karta</h2>
        <div class="zestawy">${odkryte}</div>
        <div>${temat('karty', 'Karty i dodatki')} ${temat('sledztwa', 'Korupcja i wpływy z karty')}</div>
        <div class="stopka"><button class="glowny" id="z-dalej">Dalej ▶</button></div>`, { klasa: 'szerokie', zamykalne: false });
      o2.querySelector('#z-dalej').onclick = () => wyborZestawow(kolejka, potem);
    });
  }

  // Pakiet zamiast karty: pięć stałych bonusów (losuje się wysokość każdego), budynki na start i jeden ukryty dodatek
  let pakiet = null;
  const tekstBudynkow = (n, id) => { const l = {}; for (const b of M.budynkiPakietu(UI.stan, n, id)) { const k = `${M.BUDYNKI[b.typ].nazwa}${b.s ? ' (' + M.SUROWCE[b.s].nazwa.toLowerCase() + ')' : ''}${b.poz > 1 ? ` poziom ${b.poz}` : ''}`; l[k] = (l[k] || 0) + 1; } return Object.entries(l).map(([k, x]) => (x > 1 ? `${x} × ${k}` : k)).join(', '); };
  const premia = k => M.PREMIE[k] && M.PREMIE[k].wartosci;
  const wartBonusu = (k, w) => { const v = M.wartoscZetonu(k, w); return premia(k) ? `+${Math.round(v * 100)}%` : zmianaBonusu(k, v); };
  const nazwaBonusu = k => (premia(k) ? `<em>${M.PREMIE[k].ikona}</em> <u>${esc(M.PREMIE[k].nazwa)}</u>` : `<em>${ikona(k)}</em> <u>${esc(M.DZIALY[k].nazwa)}</u>`);
  const zakresBonusu = k => { const a = wartBonusu(k, 0), b = wartBonusu(k, 3); return `${(a.match(/^\+[\d\s,]*\d/) || [a])[0]} – ${b.replace(/^\+/, '')}`; };
  function wynikiPakietu(n, dalej, zmieniony = -1, lepiej = false) {
    const N = narod(n), R = M.ZASADY.zetony, KLASY = ['maly-plus', 'sredni-plus', 'duzy-plus', 'wielki-plus'], od = N.odkryte || {}, P = M.PAKIETY[od.pakiet];
    const o = okno(`<div class="wyciszony">Wyniki losowania</div><h2 style="font-size:22px">${kropka(N.kolor)}${esc(N.nazwa)}${P ? ` – pakiet ${esc(P.nazwa.toLowerCase())}` : ''} ${temat('karty')}</h2>
      ${od.zetony ? `<p>🎲 Kliknij bonus, żeby wylosować go jeszcze raz. Zostało: <b class="${od.rzuty ? 'zloty' : 'wyciszony'}">${od.rzuty || 0} z ${R.rzuty}</b></p>` : ''}
      <div class="zetony-wyniki">${(od.zetony || []).map((x, i) => { const b = M.bladPrzelosowania(UI.stan, n, i); return `<button class="zeton-wynik ${zmieniony < 0 || zmieniony === i ? 'nowy' : ''} ${KLASY[x.w]}" data-rzut="${i}" ${b ? 'disabled' : ''} title="${esc(b || 'Losuj jeszcze raz')}" style="animation-delay:${zmieniony < 0 ? i * 0.18 : 0}s"><small>${esc(R.nazwy[x.w])}</small><b>${wartBonusu(x.k, x.w)}</b><span>${nazwaBonusu(x.k)}</span><i class="rzut-stan">${zmieniony === i ? (lepiej ? '<b class="zielony">▲ lepiej</b>' : 'bez zmian') : b ? '' : '🎲 losuj jeszcze raz'}</i></button>`; }).join('')}</div>
      ${M.DODATKI_KART[od.dod] ? `<div class="dodatek-karty ukryty-bonus"><b>❓ Ukryty bonus: ${M.DODATKI_KART[od.dod].ikona} ${esc(M.DODATKI_KART[od.dod].nazwa)}</b><small>${esc(M.DODATKI_KART[od.dod].opis)}</small></div>` : ''}
      ${P ? `<div class="dodatek-karty"><b>🏗️ Budynki na start</b><small>${esc(tekstBudynkow(n, od.pakiet))}</small></div>` : ''}
      <div class="stopka"><button class="glowny" id="z-koniec">Dalej ▶</button></div>`, { klasa: 'srednie', zamykalne: false });
    o.querySelectorAll('[data-rzut]').forEach(b => b.onclick = () => { const w = M.akcja(UI.stan, n, { typ: 'przelosuj', i: +b.dataset.rzut }); if (w.ok) wynikiPakietu(n, dalej, +b.dataset.rzut, w.lepiej); else komunikat(w.blad, 'blad'); });
    o.querySelector('#z-koniec').onclick = dalej;
  }

  // dopłata za kolejny poziom w tej samej turze
  const dopTury = (s, n, x) => { const d = M.doplataTury(s, n, x) - 1; return d > 0.001 ? `kolejny poziom w tej turze: +${Math.round(d * 100)}% ceny` : ''; };
  // ---- Przebieg gry ---------------------------------------------------------
  async function rozpocznij(ust) {
    const stan = M.nowaGra(ust);
    try { await GM.wczytaj(M.scen(stan)); } catch (e) { komunikat(e.message, 'blad', 6000); return; }
    UI.stan = stan;
    UI.widziane = {}; UI.wybrane = null; UI.ja = null;
    GM.naKlik = () => {};
    wyborZestawow(ust.gracze, () => { zamknijOkno(); przygotujGre(); petla(); });
  }

  // wyzwanie: bez kart, od razu na mapę (js/misje.js); gotowy = stan przygotowany wcześniej
  async function rozpocznijMisje(ust, gotowy) {
    const stan = gotowy || M.nowaMisja(Object.assign({ ziarno: Date.now() % 1e9 }, ust));
    try { await GM.wczytaj(M.scen(stan)); } catch (e) { komunikat(e.message, 'blad', 6000); return; }
    UI.stan = stan; UI.widziane = {}; UI.wybrane = null; UI.ja = null;
    zamknijOkno(); przygotujGre(); petla();
  }

  async function wznow(dane) {
    if (dane.stan.kamp) { komunikat('Ten zapis pochodzi ze starej wersji kampanii.', 'blad', 6000); return; }
    const sc = M.scen(dane.stan);
    if (!sc) { komunikat('Brak scenariusza ' + dane.stan.scenariusz, 'blad'); return; }
    try { await GM.wczytaj(sc); } catch (e) { komunikat(e.message, 'blad', 6000); return; }
    UI.stan = M.dostosujZapis(dane.stan); M.rozsunBudynki(UI.stan); UI.widziane = dane.widziane || {}; UI.wybrane = null; UI.ja = null;
    const ludzie = Object.keys(UI.stan.narody).filter(n => narod(n).gracz === 'czlowiek');
    wyborZestawow(ludzie, () => { zamknijOkno(); przygotujGre(); petla(); });
  }

  // Sklep → Budowa: własne budynki stojące na mapie, ich poziom i przycisk rozbudowy
  const KLUCZ_UKRYJ = 'gra-mocarstwa-ukryj-maks';
  const ukryjMaksymalne = () => { try { return localStorage.getItem(KLUCZ_UKRYJ) === '1'; } catch (e) { return false; } };
  // budynek po sabotażu: odbudowa (właściciel zleca) i sprzedaż za część włożonych pieniędzy – Sklep → Budowa i dymek na mapie
  function naprawaHtml(o, i) {
    const s = UI.stan, ja = UI.ja, N = narod(ja);
    if (o.wl) return '';
    const ko = o.sab ? M.kosztOdbudowy(s, ja, i) : 0, cena = M.cenaSprzedazyBudynku(s, ja, i);
    return `${o.sab ? (o.naprawa ? '<div class="zloty">🔧 odbudowa – ruszy w następnej turze</div>' : `<div class="czerwony">💥 stoi po sabotażu</div><button class="maly glowny" data-odbuduj="${i}" ${N.skarb < ko ? 'disabled' : ''}>🔧 Odbuduj · ${kasa(ko)}</button>`) : ''}
      <button class="maly" data-sprzedaj="${i}" title="Zwraca ${Math.round(M.ZASADY.sabotaz.sprzedaz * 100)}% pieniędzy włożonych w budowę i rozbudowę">Sprzedaj · ${kasa(cena)}</button>`;
  }
  async function sprzedajBudynek(i) {
    const o = narod(UI.ja).obiekty[i];
    if (!o) return false;
    if (!await pytaj(`Sprzedać: ${M.BUDYNKI[o.typ].nazwa} (poziom ${o.poz || 1}, ${M.nazwaT(UI.stan, o.t)}) za ${kasa(M.cenaSprzedazyBudynku(UI.stan, UI.ja, i))}?\n\nBudynek zniknie z mapy.`, { tak: 'Sprzedaj', ikona: '💰' })) return false;
    wykonaj({ typ: 'sprzedajBudynek', i });
    return true;
  }
  let hurtTyp = 'wszystko';   // rozbudowa hurtem: wybrany rodzaj budynku
  function rozbudowaHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), maks = M.maxPoziomBudynku();
    if (!N.obiekty.length) return '<div class="opis">Nie masz jeszcze budynków.</div>';
    // przełącznik: ukryj budynki na najwyższym poziomie (zostają tylko te, które da się jeszcze ulepszyć); wybór pamięta przeglądarka
    const ukryj = ukryjMaksymalne(), naMaks = N.obiekty.filter(o => (o.poz || 1) >= maks).length;
    const lista = N.obiekty.map((o, i) => ({ o, i })).filter(({ o }) => !ukryj || (o.poz || 1) < maks).sort((a, b) => Object.keys(M.BUDYNKI).indexOf(a.o.typ) - Object.keys(M.BUDYNKI).indexOf(b.o.typ) || (b.o.poz || 1) - (a.o.poz || 1));
    const wiersz = ({ o, i }) => {
      const B = M.BUDYNKI[o.typ], poz = o.poz || 1, k = M.kosztRozbudowy(s, ja, i);
      const nie = !k || N.skarb < k.pieniadze || Object.entries(k.sur).some(([x, q]) => N.sur[x] < q);
      const firma = o.typ === 'firma' && !o.fuz && M.partnerzyFuzji(s, ja, i).length;
      return `<tr><td>${sym(M.znakBudynku(o))} <b>${esc(o.fuz ? 'Koncern (po fuzji)' : B.nazwa)}</b>${o.s ? ' – ' + esc(M.SUROWCE[o.s].nazwa.toLowerCase()) : ''}<div class="opis">${esc(o.m && M.miasto(s, o.m) ? M.miasto(s, o.m).n : M.nazwaT(s, o.t))}${o.stoi ? ' · <span class="czerwony">stoi – brak ludzi</span>' : o.wyl ? ' · <span class="zloty">zatrzymany</span>' : ''}</div>${WO.pracaBudynku(i)}</td>
        <td style="white-space:nowrap" title="Poziom ${poz} z ${maks}"><span class="zloty">${'●'.repeat(poz)}</span><span class="wyciszony">${'○'.repeat(maks - poz)}</span></td>
        <td>${opisEfektu(o)}${k && !o.fuz ? `<div class="opis">po rozbudowie: ${esc(M.efektBudynku(o.typ, k.poziom))}</div>` : ''}</td>
        <td class="akcje akcje-budynku">${k ? `<span class="opis">${kosztHtml(k, N)}</span><button class="maly" data-rozbuduj="${i}" ${nie ? 'disabled' : ''}>⬆ Poziom ${k.poziom}</button>` : '<span class="wyciszony">najwyższy poziom</span>'}${firma ? `<button class="maly glowny" data-fuzja="${i}" title="Połącz z inną firmą z tego miasta – razem zarabiają coraz więcej">🤝 Połącz</button>` : ''}${naprawaHtml(o, i)}</td></tr>`;
    };
    const grupy = GRUPY_BUDYNKOW.map(([nazwa], g) => { const l = lista.filter(({ o }) => grupaBudynku(o.typ) === g); return l.length ? `<h3 class="sekcja">${nazwa} <span class="wyciszony">(${l.length})</span></h3><table class="tabela"><thead><tr><th>Budynek</th><th>Poziom</th><th>Co daje</th><th>Rozbudowa</th></tr></thead><tbody>${l.map(wiersz).join('')}</tbody></table>` : ''; }).join('');
    const typy = [...new Set(N.obiekty.filter(o => !o.wl && !o.fuz && (o.poz || 1) < maks).map(o => o.typ))], H = M.planHurtu(s, ja, hurtTyp), hurt = typy.length ? `<div class="rzad hurt"><b>⬆ Hurtem:</b><select id="hurt-typ" aria-label="Budynki do rozbudowy"><option value="wszystko">wszystkie budynki</option>${typy.map(t => `<option value="${t}" ${t === hurtTyp ? 'selected' : ''}>${esc(M.BUDYNKI[t].nazwa)}</option>`).join('')}</select>
      <button class="maly glowny" id="hurt-ok" ${H.plan.length ? '' : 'disabled'}>Rozbuduj ${H.plan.length} z ${H.wszystkich}</button><span class="opis">${H.plan.length ? kosztHtml(H.koszt, N) : 'nie stać cię na żaden'}</span></div>` : '';
    return hurt + WO.pasekZakladow() + `<div class="rzad" style="margin-bottom:8px">${temat('budynki', 'Rozbudowa')} ${temat('szkoly', 'Licea i uczelnie')} ${temat('fuzja', 'Fuzje firm')} <label class="przelacznik-rozb" title="Ukrywa budynki na poziomie ${maks} – zostają tylko te, które można ulepszyć"><input type="checkbox" id="r-ukryj" ${ukryj ? 'checked' : ''}> ukryj budynki na poziomie ${maks} (${naMaks})</label></div>
      ${grupy || '<div class="opis">Wszystkie budynki mają już najwyższy poziom.</div>'}`;
  }
  // co daje stojący budynek: zwykły – efekt poziomu; firma po fuzji – jej prawdziwe PKB i wzrost
  function opisEfektu(o) {
    if (!o.fuz) return esc(M.efektBudynku(o.typ, o.poz || 1));
    const F = M.ZASADY.fuzja, x = M.mnoznikFuzji(o);
    return `<b class="zielony">+${M.liczba(M.pkbObiektu(UI.stan, UI.ja, o), 1)} mld $ PKB</b> <span class="wyciszony">· zysk ×${M.liczba(x, 2)}, ${x >= F.max ? 'największy możliwy' : `co turę +${Math.round(F.wzrost * 100)}%`}</span>`;
  }
  // Fuzja: wybór drugiej firmy z tego samego miasta. wroc = odświeżenie okna, z którego kliknięto (dostaje ok = czy połączono)
  function oknoFuzji(i, wroc) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), o = N.obiekty[i], F = M.ZASADY.fuzja, lista = o ? M.partnerzyFuzji(s, ja, i) : [];
    if (!lista.length) { komunikat('W tym mieście nie ma drugiej firmy do połączenia.', 'blad'); return; }
    const m = M.miasto(s, o.m), moja = M.pkbObiektu(s, ja, o), widziane = new Set();
    const wiersze = lista.filter(j => { const p = N.obiekty[j].poz || 1; if (widziane.has(p)) return false; widziane.add(p); return true; }).map(j => {
      const d = N.obiekty[j], razem = moja + M.pkbObiektu(s, ja, d), k = M.kosztFuzji(s, ja, i, j), po = tur => `+${M.liczba(razem * Math.min(F.max, 1 + F.wzrost * tur), 1)}`;
      return `<tr><td><b>Firma</b> <span class="wyciszony">poziom ${d.poz || 1}</span></td><td style="white-space:nowrap">${po(0)} mld $</td><td class="zielony" style="white-space:nowrap">${po(10)} mld $</td><td class="zielony" style="white-space:nowrap">${po(20)} mld $</td>
        <td class="akcje"><button class="maly glowny" data-lacz="${j}" ${N.skarb < k ? 'disabled' : ''}>🤝 Połącz · ${kasa(k)}</button></td></tr>`; }).join('');
    const ok = okno(`<h2>🤝 Fuzja firm – ${esc(m.n)} ${temat('fuzja')}</h2>
      <div class="szansa">Twoja firma: poziom <b>${o.poz || 1}</b>, <b>+${M.liczba(moja, 1)} mld $</b> PKB. Pracownicy: <b>${2 * M.pracownicy('firma')} → ${F.pracownicy} tys.</b></div>
      <table class="tabela"><thead><tr><th>Połącz z</th><th>PKB od razu</th><th>Po 10 turach</th><th>Po 20 turach</th><th></th></tr></thead><tbody>${wiersze}</tbody></table>
      <div class="stopka"><button id="fu-wroc">← Wróć</button></div>`, { klasa: 'srednie' });
    ok.querySelector('#fu-wroc').onclick = () => wroc(false);
    ok.querySelectorAll('[data-lacz]').forEach(b => b.onclick = () => wroc(wykonaj({ typ: 'fuzja', i, j: +b.dataset.lacz }).ok));
  }

  // ---- Miasta (wersja 18): lista w Sklepie, kolej, nowe miasto, szturm, widok miasta --------------------------------
  let miastoBudowy = '';                       // miasto wybrane w widoku miasta („Buduj w mieście”) – pierwsze na liście w oknie budowy
  const gdzieBudowy = {}, surBudowy = {};      // „w mieście / poza miastem” i surowiec kopalni – zostają po odświeżeniu okna
  const stacNa = (k, N) => !!k && N.skarb >= k.pieniadze && Object.entries(k.sur || {}).every(([x, q]) => N.sur[x] >= q);
  const ludn = tys => (tys < 1000 ? `${M.liczba(tys, 0)} tys.` : `${M.liczba(tys / 1000, 2)} mln`);   // ludność: „680 tys.” albo „1,45 mln”
  // Miasta w zwijanych grupach według kraju pochodzenia (gdy państwo ma miasta z innych krajów); wybór jest pamiętany
  const KLUCZ_GRUP = 'mocarstwa-zwiniete-kraje', krajMiasta = m => { const T = UI.stan.t[m.t]; return T && narod(T.r) ? T.r : m.kto; };
  // l = miasta, tresc(lista) → HTML grupy, opis(lista) → dopisek w nagłówku
  function grupyKrajow(okienko, l, tresc, opis) {
    const g = new Map(); for (const m of l) { const k = krajMiasta(m); if (!g.has(k)) g.set(k, []); g.get(k).push(m); }
    if (g.size < 2) return tresc(l);
    const pam = zPamieci(KLUCZ_GRUP, {}), kraje = [...g.keys()].sort((a, b) => (b === UI.ja) - (a === UI.ja) || g.get(b).length - g.get(a).length || (narod(a).nazwa < narod(b).nazwa ? -1 : 1));
    return kraje.map(k => `<details class="grupa-kraju" data-grupa="${okienko}|${k}" ${pam[okienko + '|' + k] ? '' : 'open'}><summary>${kropka(narod(k).kolor)}<b>${esc(narod(k).nazwa)}</b> <small class="wyciszony">${opis(g.get(k))}</small></summary>${tresc(g.get(k))}</details>`).join('');
  }
  function obsluzGrupy(o) { o.querySelectorAll('details[data-grupa]').forEach(d => d.addEventListener('toggle', () => { const p = zPamieci(KLUCZ_GRUP, {}); if (d.open) delete p[d.dataset.grupa]; else p[d.dataset.grupa] = 1; doPamieci(KLUCZ_GRUP, p); })); }
  const ileMiast = n => `${n} ${n === 1 ? 'miasto' : n % 10 >= 2 && n % 10 <= 4 && (n < 10 || n > 20) ? 'miasta' : 'miast'}`;
  function miastaHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY.miasta;
    const lista = M.miasta(s, ja), wBud = M.miastaWBudowie(s, ja);
    const wiersz = m => {
      const z = M.zatrudnienie(s, m), k = M.kosztMiasta(s, ja, m.id), ku = M.kosztUmocnienMiasta(s, ja, m.id), r = M.przyrostMiasta(s, m);
      const nieRozb = !k || m.wl || m.okr || !stacNa(k, N);
      return `<tr><td>🏙️ <b>${esc(m.n)}</b>${m.stol && !m.wl ? ' <span class="zloty">· stolica</span>' : ''}${m.wl ? ` <span class="czerwony">· zdobyte (${esc(narod(m.wl).nazwa)})</span>` : ''}${m.okr ? ' <span class="czerwony">· w okrążeniu</span>' : ''}
          <div class="opis">${esc(M.nazwaT(s, m.t))}${m.morze ? ' · nad morzem' : ''}${m.um ? ` · umocnienia ${m.um}/${R.umocnienia.koszt.length - 1}` : ''}</div></td>
        <td style="white-space:nowrap"><b>${m.poz}</b> <span class="wyciszony">z ${R.lud.length - 1}</span></td>
        <td style="white-space:nowrap"><b>${ludn(m.lud)}</b> / ${ludn(M.maxLudnosc(m))}<div class="opis">${m.lud >= M.maxLudnosc(m) && r >= 0 ? 'pełne' : r > 0 ? `+${M.liczba(r * 100, 1)}% na turę` : r < 0 ? `<span class="czerwony">−${M.liczba(-r * 100, 1)}% na turę</span>` : 'bez przyrostu'}</div></td>
        <td style="white-space:nowrap">${z.zajete}/${z.miejsca}<div class="opis">wolnych rąk ${M.liczba(z.wolni, 0)} tys.${z.stoi ? ` · <span class="czerwony">${z.stoi} stoi</span>` : ''}</div></td>
        <td class="akcje-miasta"><div class="przyciski-miasta"><button class="przycisk-miasta glowny" data-miasto-widok="${m.id}">🏙️ Widok miasta</button>
          ${k ? `<button class="przycisk-miasta" data-miasto-rozb="${m.id}" ${nieRozb ? 'disabled' : ''}>⬆ Poziom ${k.poziom}</button>` : ''}
          ${ku ? `<button class="przycisk-miasta" data-miasto-um="${m.id}" ${stacNa(ku, N) ? '' : 'disabled'}>🧱 Umocnij (${ku.poziom})</button>` : ''}</div>
          <div class="koszty-miasta">${k ? kosztBlok('Rozbudowa', kosztHtml(k, N), coDaPoziom(k.poziom, m)) : '<div class="opis">najwyższy poziom</div>'}${ku ? kosztBlok('Umocnienia', kosztHtml(ku, N), `obrona +${Math.round(ku.poziom * R.umocnienia.obrona * 100)}%`) : ''}</div></td></tr>`;
    };
    const tabela = l => `<table class="tabela"><thead><tr><th>Miasto</th><th>Poziom</th><th>Ludność</th><th>Miejsca</th><th class="srodek">Widok i rozbudowa</th></tr></thead><tbody>${l.map(wiersz).join('') || '<tr><td colspan="5" class="wyciszony">Nie masz żadnego miasta.</td></tr>'}</tbody></table>`;
    const kn = M.kosztNowegoMiasta(s, ja), razemMiast = lista.length + wBud.length;
    return `<h3 class="sekcja">🏙️ Miasta ${temat('miasta', 'Miasta')}</h3>
      ${grupyKrajow('miasta', lista, tabela, l => `${ileMiast(l.length)} · ${ludn(l.reduce((a, m) => a + m.lud, 0))}`)}
      ${wBud.length ? `<div class="opis">Nowe miasta w budowie: ${wBud.map(m => `${esc(m.n)} (gotowe za ${m.za} ${tury(m.za)})`).join(', ')}</div>` : ''}
      ${ludnoscHtml()}
      <h3 class="sekcja">🏗️ Nowe miasto</h3><div class="szansa">Miasta: <b>${razemMiast} z ${R.nowe.max}</b> · ${R.nowe.lud} tys. mieszkańców na start
        <div class="koszt-z-przyciskiem"><button class="maly" id="b-nowe-miasto" ${razemMiast >= R.nowe.max || !stacNa(kn, N) ? 'disabled' : ''}>Wskaż miejsce na mapie</button>${kosztBlok('Koszt', kosztHtml(kn, N), `gotowe za ${kn.tury} ${tury(kn.tury)}`)}</div></div>`;
  }
  // co daje następny poziom miasta – krótko pod przyciskiem rozbudowy
  const coDaPoziom = p => { const R = M.ZASADY.miasta; return `${ludn(R.lud[p])} · ${R.miejsca[p]} miejsc · +${Math.round(R.pkb[p] * 100)}% PKB`; };
  // Sklep → Miasta i ludność: podsumowanie ludności, polityka ludnościowa i przesiedlenia
  const przesiedlenie = { z: null, do: null };
  function ludnoscHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY.miasta, r = M.rynekPracy(s, ja), bz = M.bezrobocie(s, ja), pol = N.pol ? N.pol.typ : '';
    const za = N.polOd === undefined ? 0 : Math.max(0, N.polOd + M.POLITYKA_TURY - s.runda), proc = x => Math.round(x * 100) + '%';
    const ocena = bz > R.bezrobocie.prog ? '<span class="czerwony">za mało pracy</span>' : bz < 0.08 ? '<span class="czerwony">brakuje ludzi</span>' : '<span class="zielony">w porządku</span>';
    const pasek = (cz, kl = '') => `<div class="miasto-pasek ${kl}"><span style="width:${Math.min(100, Math.round(cz * 100))}%"></span></div>`;
    const przyciski = [['', { nazwa: 'Neutralna', ikona: '⚖️', opis: 'bez kosztów i skutków' }]].concat(Object.entries(M.POLITYKI)).map(([k, P]) =>
      `<button class="polityka ${k === pol ? 'wybrana' : ''}" data-polityka="${k}" ${k === pol || za ? 'disabled' : ''}><b>${P.ikona} ${esc(P.nazwa)}</b><small>${P.koszt ? `${kasa(M.kosztPolityki(s, ja, k))} na turę` : 'bez kosztu'}${k && k === pol && N.pol.stop ? ' · czeka na pieniądze' : ''}</small></button>`).join('');
    const miasta = M.miasta(s, ja).filter(m => !m.wl && !m.okr);
    if (!miasta.some(m => m.id === przesiedlenie.z)) przesiedlenie.z = (miasta.slice().sort((a, b) => M.zatrudnienie(s, b).wolni - M.zatrudnienie(s, a).wolni)[0] || {}).id;
    if (!miasta.some(m => m.id === przesiedlenie.do) || przesiedlenie.do === przesiedlenie.z) przesiedlenie.do = (miasta.filter(m => m.id !== przesiedlenie.z).sort((a, b) => M.zatrudnienie(s, a).wolni - M.zatrudnienie(s, b).wolni)[0] || {}).id;
    const ile = miasta.length > 1 ? M.limitPrzesiedlenia(s, ja, przesiedlenie.z, przesiedlenie.do) : 0, kp = M.kosztPrzesiedlenia(s, ja, ile);
    const wybor = (co, bez) => `<select id="lu-${co}">${miasta.filter(m => m.id !== bez).map(m => `<option value="${m.id}" ${m.id === przesiedlenie[co] ? 'selected' : ''}>${esc(m.n)} (wolnych rąk ${M.liczba(M.zatrudnienie(s, m).wolni, 0)} tys.)</option>`).join('')}</select>`;
    return `<h3 class="sekcja">👪 Ludność ${temat('ludnosc')}</h3>
      <div class="szansa ludnosc"><div><span>Mieszkańcy miast</span><b>${ludn(r.lud)} / ${ludn(r.max)}</b>${pasek(r.lud / Math.max(1, r.max))}</div>
        <div><span>Pracuje</span><b>${M.liczba(r.pracuje, 0)} tys.${r.rezerwa ? ` <small class="wyciszony">+ ${M.liczba(r.rezerwa, 0)} na budowy</small>` : ''}</b>${pasek(r.pracuje / Math.max(1, r.lud))}</div>
        <div><span>Bez pracy</span><b>${M.liczba(r.wolni, 0)} tys. (${proc(bz)})</b>${ocena}</div></div>
      ${miasta.some(m => krajMiasta(m) !== krajMiasta(miasta[0])) ? grupyKrajow('ludnosc', miasta, l => `<table class="tabela"><thead><tr><th>Miasto</th><th>Ludność</th><th>Pracuje</th><th>Wolnych rąk</th></tr></thead><tbody>${l.map(m => { const z = M.zatrudnienie(s, m); return `<tr><td><b>${esc(m.n)}</b></td><td>${ludn(m.lud)} / ${ludn(M.maxLudnosc(m))}</td><td>${M.liczba(Math.max(0, m.lud - z.wolni), 0)} tys.</td><td>${M.liczba(z.wolni, 0)} tys.</td></tr>`; }).join('')}</tbody></table>`, l => `${ludn(l.reduce((a, m) => a + m.lud, 0))} · bez pracy ${M.liczba(l.reduce((a, m) => a + M.zatrudnienie(s, m).wolni, 0), 0)} tys.`) : ''}
      <div class="opis" style="margin:8px 0 4px">Polityka ludnościowa${za ? ` – zmiana możliwa za ${za} ${tury(za)}` : ` – zmiana najwyżej co ${M.POLITYKA_TURY} tury`}</div><div class="polityki">${przyciski}</div>
      ${wiecejLudziHtml(miasta)}
      ${miasta.length > 1 ? `<div class="rzad" style="margin-top:10px"><span>🚚 Przesiedl ludzi bez pracy:</span>${wybor('z')}<span>→</span>${wybor('do', przesiedlenie.z)}<button class="maly glowny" id="lu-przesiedl" data-ile="${ile}" ${ile < 10 || N.skarb < kp ? 'disabled' : ''}>${ile < 10 ? 'teraz nie da się' : `Przesiedl ${ile} tys. · ${kasa(kp)}`}</button></div>` : ''}`;
  }
  // więcej rąk do pracy: przedmieścia i pracownicy z zagranicy w wybranym mieście, robotyzacja całego kraju
  let miastoLudzi = null;
  function wiecejLudziHtml(miasta) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY.miasta, P = R.przedmiescia, lista = miasta.filter(m => !(m.za > 0));
    if (!lista.length) return '';
    if (!lista.some(m => m.id === miastoLudzi)) miastoLudzi = lista.slice().sort((a, b) => M.zatrudnienie(s, a).wolni - M.zatrudnienie(s, b).wolni)[0].id;
    const m = M.miasto(s, miastoLudzi), kp = M.kosztPrzedmiesc(s, ja, m), lim = M.limitSprowadzenia(s, ja, m), kr = M.kosztRobotyzacji(s, ja), rob = N.robot || 0, pw = M.planPrzedmiesc(s, ja);
    const ile = [50, 100, 150].filter(x => x <= lim); if (!ile.length && lim >= 10) ile.push(lim);
    return `<h3 class="sekcja">👷 Więcej rąk do pracy ${temat('ludnosc')}</h3><div class="szansa">
      <div class="rzad"><span>Miasto:</span><select id="lu-miasto">${lista.map(x => `<option value="${x.id}" ${x.id === miastoLudzi ? 'selected' : ''}>${esc(x.n)} · ${ludn(x.lud)} z ${ludn(M.maxLudnosc(x))} · wolnych rąk ${M.liczba(M.zatrudnienie(s, x).wolni, 0)} tys.</option>`).join('')}</select></div>
      <div class="rzad" style="margin-top:8px"><b>🏘️ Przedmieścia ${m.przed || 0}/${P.max}</b>${kp ? `<button class="maly glowny" id="lu-przedm" ${m.przedR === s.runda || N.skarb < kp.pieniadze ? 'disabled' : ''}>${m.przedR === s.runda ? 'już w tej turze' : `+${P.lud} tys. miejsc, +${P.odRazu} tys. ludzi · ${kasa(kp.pieniadze)}`}</button>` : '<span class="wyciszony">komplet</span>'}${pw.miasta > 1 ? `<button class="maly" id="lu-przedm-wsz" ${pw.stac.length ? '' : 'disabled'}>Zbuduj wszędzie przedmieścia · ${pw.stac.length === pw.miasta ? `${pw.miasta} miast · ${kasa(pw.razem)}` : pw.stac.length ? `stać cię na ${pw.stac.length} z ${pw.miasta} miast · ${kasa(pw.koszt)}` : `${pw.miasta} miast · ${kasa(pw.razem)}`}</button>` : ''}</div>
      <div class="rzad" style="margin-top:8px"><b>🧳 Pracownicy z zagranicy</b>${ile.map(x => { const c = M.kosztSprowadzenia(s, ja, x); return `<button class="maly" data-lu-sprow="${x}" ${N.skarb < c ? 'disabled' : ''}>+${x} tys. · ${kasa(c)}</button>`; }).join('') || '<span class="wyciszony">brak miejsca w mieście albo limit tury</span>'}</div>
      <div class="rzad" style="margin-top:8px"><b>🤖 Robotyzacja ${rob}/${R.robotyzacja.koszt.length - 1}</b>${rob ? `<span class="zielony">−${Math.round(rob * R.robotyzacja.czesc * 100)}% pracowników</span>` : ''}${kr ? `<button class="maly glowny" id="lu-robot" ${N.robotR === s.runda || !stacNa(kr, N) ? 'disabled' : ''}>${N.robotR === s.runda ? 'już w tej turze' : `⬆ Poziom ${kr.poziom}`}</button><span class="opis">${kosztHtml(kr, N)}</span>` : '<span class="wyciszony">najwyższy poziom</span>'}</div></div>`;
  }
  function obsluzLudnosc(o, powrot) {
    const lm = o.querySelector('#lu-miasto'), lp = o.querySelector('#lu-przedm'), lr = o.querySelector('#lu-robot');
    if (lm) lm.onchange = () => { miastoLudzi = lm.value; powrot(); };
    if (lp) lp.onclick = () => { wykonaj({ typ: 'przedmiescia', m: miastoLudzi }); powrot(); };
    const lw = o.querySelector('#lu-przedm-wsz'); if (lw) lw.onclick = () => { wykonaj({ typ: 'przedmiesciaWszedzie' }); powrot(); };
    if (lr) lr.onclick = () => { wykonaj({ typ: 'robotyzacja' }); powrot(); };
    o.querySelectorAll('[data-lu-sprow]').forEach(b => b.onclick = () => { wykonaj({ typ: 'sprowadz', m: miastoLudzi, ile: +b.dataset.luSprow }); powrot(); });
    o.querySelectorAll('[data-polityka]').forEach(b => b.onclick = () => { wykonaj({ typ: 'polityka', co: b.dataset.polityka }); powrot(); });
    for (const co of ['z', 'do']) { const x = o.querySelector('#lu-' + co); if (x) x.onchange = () => { przesiedlenie[co] = x.value; powrot(); }; }
    const p = o.querySelector('#lu-przesiedl');
    if (p) p.onclick = () => { wykonaj({ typ: 'przesiedl', z: przesiedlenie.z, do: przesiedlenie.do, ile: +p.dataset.ile }); powrot(); };
  }
  // Okno wojny: okrążone miasta – twoje (bronią się z zapasów) i wroga (możesz je szturmować)
  function miastaWojnyHtml(cel) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY.miasta, RS = R.szturm;
    const wroga = (s.miasta || []).filter(m => m.kto === cel && m.okr && m.okr.zw === ja), moje = (s.miasta || []).filter(m => m.kto === ja && m.okr && m.okr.zw === cel);
    const zdobyte = (s.miasta || []).filter(m => m.kto === ja && m.wl === cel);
    if (!wroga.length && !moje.length && !zdobyte.length) return `<div class="opis" style="margin:8px 0">🏙️ Żadne miasto nie jest okrążone. ${temat('oblezenia', 'Oblężenia')}</div>`;
    const zap = m => Object.entries(m.okr.sur || {}).filter(([, q]) => q > 0).map(([x, q]) => `${surowiec(x)} ${ilosc(x, q)}`).join(' ') || '<span class="czerwony">brak</span>';
    const ksz = m => M.kosztSzturmu(s, ja, m), uzyty = m => M.ileAtakow(s, ja, 'szturm:' + m.id) >= M.ZASADY.wojna.powtorzen;
    return `<h3 class="sekcja">🏙️ Miasta w okrążeniu ${temat('oblezenia')}</h3><table class="tabela"><thead><tr><th>Miasto</th><th>Ludność</th><th>Zapasy</th><th></th></tr></thead><tbody>
      ${wroga.map(m => { const sz = M.szansaSzturmu(s, ja, m); return `<tr><td><b>${esc(m.n)}</b> <span class="wyciszony">· ${esc(narod(m.kto).nazwa)}</span><div class="opis">okrążone od tury ${m.okr.od}${m.okr.glod ? ` · głód ${m.okr.glod} ${tury(m.okr.glod)}` : ''}${m.um ? ` · umocnienia ${m.um}` : ''}</div></td>
        <td style="white-space:nowrap">${ludn(m.lud)}<div class="opis">kapituluje przy ${ludn(m.okr.lud0 * (1 - R.oblezenie.kapitulacja))}</div></td><td>${zap(m)}</td>
        <td class="akcje"><button class="maly wojna" data-szturm="${m.id}" ${uzyty(m) || !stacNa(ksz(m), N) ? 'disabled' : ''}>🏰 Szturm</button><div class="opis ${sz >= 0.5 ? 'zielony' : 'czerwony'}">szansa ${Math.round(sz * 100)}% · ${kosztHtml(ksz(m), N)}</div></td></tr>`; }).join('')}
      ${moje.map(m => `<tr><td><b>${esc(m.n)}</b> <span class="zloty">· twoje</span><div class="opis">okrążone od tury ${m.okr.od}${m.okr.glod ? ` · <span class="czerwony">głód ${m.okr.glod} ${tury(m.okr.glod)}</span>` : ''}</div></td>
        <td style="white-space:nowrap">${ludn(m.lud)}<div class="opis">kapituluje przy ${ludn(m.okr.lud0 * (1 - R.oblezenie.kapitulacja))}</div></td><td>${zap(m)}</td>
        <td class="akcje">${m.um < R.umocnienia.koszt.length - 1 ? `<button class="maly" data-miasto-um="${m.id}" ${stacNa(M.kosztUmocnienMiasta(s, ja, m.id), N) ? '' : 'disabled'}>🧱 Umocnij</button>` : ''}<button class="maly" data-miasto-widok="${m.id}">Widok</button></td></tr>`).join('')}
      ${zdobyte.map(m => `<tr><td><b>${esc(m.n)}</b> <span class="zielony">· zdobyte</span></td><td>${ludn(m.lud)}</td><td class="wyciszony">–</td><td class="akcje"><button class="maly" data-miasto-widok="${m.id}">Widok</button></td></tr>`).join('')}
      </tbody></table>`;
  }
  async function szturmMiasta(id) {
    const s = UI.stan, m = M.miasto(s, id);
    if (!m) return;
    if (!await pytaj(`Szturm na ${m.n}?\n\nKoszt: ${kasa(M.kosztSzturmu(s, UI.ja, m).pieniadze)}. Szansa: ${Math.round(M.szansaSzturmu(s, UI.ja, m) * 100)}%.\nUdany: miasto twoje (giną ${M.ZASADY.miasta.szturm.zwyciestwo} tys. twoich żołnierzy). Nieudany: ${M.ZASADY.miasta.szturm.porazka} tys. poległych.`, { tak: 'Do szturmu', grozne: true, ikona: '🏰' })) return false;
    return wykonaj({ typ: 'szturm', m: id });
  }
  // przyciski miast w oknach (Sklep, wojna, widok miasta); powrot = odświeżenie okna, z którego kliknięto
  function obsluzMiasta(o, powrot) {
    obsluzGrupy(o);
    o.querySelectorAll('[data-miasto-widok]').forEach(b => b.onclick = () => widokMiasta(b.dataset.miastoWidok, powrot));
    o.querySelectorAll('[data-miasto-rozb]').forEach(b => b.onclick = () => { wykonaj({ typ: 'rozbudujMiasto', m: b.dataset.miastoRozb }); powrot(); });
    o.querySelectorAll('[data-miasto-um]').forEach(b => b.onclick = () => { wykonaj({ typ: 'umocnijMiasto', m: b.dataset.miastoUm }); powrot(); });
    o.querySelectorAll('[data-szturm]').forEach(b => b.onclick = () => szturmMiasta(b.dataset.szturm).then(w => { if (w !== false) powrot(); }));
    const nm = o.querySelector('#b-nowe-miasto');
    if (nm) nm.onclick = () => { UI.noweMiasto = true; UI.umocnij = UI.sledztwo = null; zamknijOkno(); renderuj(); komunikat('Kliknij na mapie miejsce nowego miasta.', '', 4000); };
  }

  // Widok miasta (wersja 18): cała grafika miasta danego poziomu (js/grafiki-miast.js – mapy dzień/noc, place z żółtych narożników),
  // na placach grafiki budynków (dzień/noc jak miasto; budynek bez grafiki – jego symbol), budynki spoza miasta w pasku na dole.
  // Kliknięcie budynku – karta budynku (pracownicy, poziom, efekt, stan, rozbudowa, odbudowa, sprzedaż); „📋 Miasto” – panel z podsumowaniem.
  // pokazI = numer własnego budynku, którego kartę otworzyć od razu (po rozbudowie w karcie)
  function widokMiasta(id, powrot, pokazI) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), m = M.miasto(s, id);
    if (!m) return;
    const R = M.ZASADY.miasta, K = narod(m.kto), moje = m.kto === ja, z = M.zatrudnienie(s, m), D = R.dojazd;
    const jawne = !K || M.widziWszystko(s, ja, m.kto), lud = M.ludnoscDla(s, ja, m);
    const B = K ? (jawne ? (K.obiekty || []).map((o, i) => ({ o, i })) : M.widoczneBudynki(s, ja, m.kto)).filter(x => x.o.m === m.id) : [];
    const budowy = K && jawne ? K.budowy.filter(b => b.m === m.id) : [], czeka = K && jawne ? K.czeka.filter(b => b.m === m.id) : [];
    // w każdym państwie miasta na zmianę – 1. nocą, 2. za dnia, 3. nocą…
    const nrMiasta = K ? Math.max(0, M.miasta(s, m.kto).findIndex(x => x.id === m.id)) : 0, noc = nrMiasta % 2 === 0, pora = noc ? 'noc' : 'dzien';
    const GG = window.GRAFIKI_MIAST || { mapy: {}, budynki: {} };
    // miasto nad morzem ma zawsze mapę portową: największy plac nad wodą (GR.port) jest placem portu. Map portowych dla poziomów 1–3 nie ma,
    // więc małe miasto dostaje mapę poziomu 4 z zablokowanym nabrzeżem. Gdy miejsc jest więcej niż placów (zdolność Indii) – mapa następnego poziomu.
    const portMozliwy = m.poz >= M.BUDYNKI.port.minMiasto, potrzebaPlacow = z.miejsca + (m.morze && !portMozliwy ? 1 : 0);
    const mapa = (zbior, od) => { if (!zbior) return null; for (let q = Math.min(od, 9); q <= 9; q++) if (zbior[q] && zbior[q].place.length >= potrzebaPlacow) return zbior[q]; return zbior[9] || null; };
    const GR = (m.morze && mapa(GG.portowe, Math.max(4, m.poz))) || mapa(GG.mapy, m.poz), ilePlacow = GR ? GR.place.length : (R.miejsca[m.poz] || 1);
    const placPortu = GR && GR.port !== undefined ? GR.port : -1;
    const grafika = typ => GG.budynki[typ] && GG.budynki[typ][pora] ? GG.budynki[typ] : null;
    const stanBud = o => o.wl ? `zajęty (${esc(narod(o.wl).nazwa)})` : o.sab ? (o.naprawa ? 'w odbudowie' : 'stoi po sabotażu') : o.wyl ? 'zatrzymany' : o.stoi ? 'stoi – brak ludzi' : 'działa';
    const infoBud = o => `${esc(M.BUDYNKI[o.typ].nazwa)}${o.s ? ' – ' + esc(M.SUROWCE[o.s].nazwa.toLowerCase()) : ''} · poziom ${o.poz || 1}|${stanBud(o)} · ${M.pracownicyObiektu(s, m, o) ? `zatrudnia ${M.pracownicyObiektu(s, m, o)} tys.` : 'bez pracowników'}|kliknij – szczegóły`;
    const znak = (o, px) => GM.symbol(M.znakBudynku(o)[0], M.znakBudynku(o)[1], px);
    // obrazek budynku na placu: grafika (oparta o dół placu) albo symbol w kółku
    const obraz = o => { const g = grafika(o.typ);
      return g ? `<img class="bud-obraz" src="${g[pora]}" alt="" draggable="false" style="--prop:${g.prop}">` : `<div class="bud-symbol">${znak(o, 64)}</div>`; };
    const naPlacu = B.filter(x => !x.o.poza).map(x => ({ x })).concat(budowy.filter(b => !b.poza).map(b => ({ b })));
    // rozkład na place: port (stojący albo w budowie) na placu portu, reszta po kolei na pozostałych; plac portu bez portu bierze budynek dopiero, gdy brakuje innych placów
    const place = Array.from({ length: ilePlacow }, () => null);
    let reszta = naPlacu;
    if (placPortu >= 0) { const k = naPlacu.findIndex(p => (p.x ? p.x.o.typ : p.b.typ) === 'port'); if (k >= 0) { place[placPortu] = naPlacu[k]; reszta = naPlacu.filter((_, j) => j !== k); } }
    const wolneIdx = place.map((_, k) => k).filter(k => k !== placPortu).concat(placPortu >= 0 && !place[placPortu] ? [placPortu] : []);
    // place ponad liczbę miejsc miasta są zablokowane do rozbudowy; nabrzeże – do poziomu, od którego można mieć port
    const zwykle = z.miejsca - (placPortu >= 0 && portMozliwy ? 1 : 0), zamkniete = new Set(place.map((_, k) => k).filter(k => k !== placPortu).slice(Math.max(0, zwykle)).concat(placPortu >= 0 && !portMozliwy ? [placPortu] : []));
    reszta.slice(0, wolneIdx.length).forEach((p, j) => { place[wolneIdx[j]] = p; });
    const nadmiar = reszta.slice(wolneIdx.length);
    const placHtml = (p, styl, k) => {
      const port = k === placPortu ? ' plac-portu' : '';
      if (p && p.x) { const o = p.x.o;
        return `<div class="plac plan-budynek${port}${o.stoi ? ' stoi' : ''}${o.sab ? ' sab' : ''}${o.wl ? ' zajety' : ''}" ${styl} data-info="${infoBud(o)}" data-k="${p.x.i}">${obraz(o)}
          <span class="plac-poz" title="Poziom budynku">${o.poz || 1}</span>${o.sab ? '<span class="plac-stan">💥</span>' : o.stoi ? '<span class="plac-stan" title="Stoi – brak ludzi">⚠</span>' : ''}
          <small>${esc(M.BUDYNKI[o.typ].nazwa)}</small></div>`; }
      if (p && p.b) return `<div class="plac budowa${port}" ${styl} data-info="${esc(M.BUDYNKI[p.b.typ].nazwa)} – w budowie|gotowe za ${p.b.za} ${tury(p.b.za)}|">${obraz(p.b)}<small>🏗️ ${esc(M.BUDYNKI[p.b.typ].nazwa)} · za ${p.b.za} ${tury(p.b.za)}</small></div>`;
      if (zamkniete.has(k)) return `<div class="plac pusty zamkniety${port}" ${styl} title="${port ? `Nabrzeże – port od poziomu miasta ${M.BUDYNKI.port.minMiasto}` : 'Ten plac odblokuje rozbudowa miasta'}"><span>🔒</span></div>`;
      const wolny = moje && !m.wl && !m.okr && !(m.za > 0);
      const tytul = port ? 'Plac portu (nabrzeże)' : 'Wolny plac';
      return `<div class="plac pusty${port}${jawne ? '' : ' nieznany'}" ${styl} ${wolny ? `data-pusty title="${tytul} – kliknij, aby budować w tym mieście"` : jawne ? `title="${tytul}"` : 'title="Nieznane – zwiad budynków"'}>${wolny ? '<span>＋</span>' : jawne ? '' : '<span>?</span>'}</div>`;
    };
    const kol = Math.ceil(Math.sqrt(ilePlacow * 1.9)), wier = Math.ceil(ilePlacow / kol);
    const proc = (a, b) => (a / b * 100).toFixed(2) + '%';
    // statek przy porcie: odcięty od grafiki portu, pływa w pasie wody pod placem portu (GR.woda); skala jak lądowa część portu
    // (ląd: wysokość do 170% placu, szerokość do 98% placu – tak samo jak .plac-portu .bud-obraz w gra.css)
    const portNaPlacu = placPortu >= 0 && place[placPortu] && place[placPortu].x && place[placPortu].x.o.typ === 'port' ? place[placPortu].x.o : null;
    let statek = '';
    if (GR && portNaPlacu && !portNaPlacu.sab && GR.woda && GG.statek && GG.statek[pora] && grafika('port')) {
      const [x0, y0, x1, y1] = GR.place[placPortu], lw = x1 - x0, lh = y1 - y0, pl = grafika('port').prop;
      const ladH = Math.min(1.7 * lh, 0.98 * lw / pl), sw = ladH * pl * GG.statek.wzgl, sh = sw / GG.statek.prop;
      const dol = (GR.woda[0] + GR.woda[1]) / 2 + 0.175 * sh;   // środek kadłuba (dolne 35% grafiki statku) na środku pasa wody
      statek = `<img class="statek" src="${GG.statek[pora]}" alt="" draggable="false" style="left:${proc((x0 + x1) / 2 - sw / 2 - 0.06 * lw, GR.w)};top:${proc(dol - sh, GR.h)};width:${proc(sw, GR.w)};z-index:${2 + Math.round(dol / 20)}">`;
    }
    const scena = GR
      ? `<div class="miasto-scena ${pora}" style="--prop:${GR.w / GR.h}"><img class="miasto-tlo" src="${GR[pora]}" alt="" draggable="false">${place.map((p, k) => { const [x0, y0, x1, y1] = GR.place[k]; return placHtml(p, `style="left:${proc(x0, GR.w)};top:${proc(y0, GR.h)};width:${proc(x1 - x0, GR.w)};height:${proc(y1 - y0, GR.h)};z-index:${2 + Math.round(y1 / 20)}"`, k); }).join('')}${statek}</div>`
      : `<div class="miasto-scena rysowana ${pora}" style="--prop:1.7778;grid-template-columns:repeat(${kol},1fr);grid-template-rows:repeat(${wier},1fr)">${place.map(p => placHtml(p, '')).join('')}</div>`;
    const poza = B.filter(x => x.o.poza), bPoza = budowy.filter(b => b.poza);
    const pasek = `<div class="miasto-poza"><span class="wyciszony">Poza miastem (do ${D}°):</span>
      ${poza.map(({ o, i }) => `<span class="poza-bud plan-budynek${o.stoi ? ' stoi' : ''}" data-info="${infoBud(o)}" data-k="${i}">${znak(o, 22)}<small>${o.poz || 1}</small></span>`).join('')}
      ${bPoza.map(b => `<span class="poza-bud budowa" title="${esc(M.BUDYNKI[b.typ].nazwa)} – w budowie, za ${b.za} ${tury(b.za)}">${znak(b, 22)}<small>🏗️</small></span>`).join('')}
      ${czeka.map(b => `<span class="poza-bud budowa" title="${esc(M.BUDYNKI[b.typ].nazwa)} – gotowy, czeka na wskazanie miejsca">${znak(b, 22)}<small>⏳</small></span>`).join('')}
      ${nadmiar.length ? `<span class="wyciszony">· w mieście bez placu: ${nadmiar.length}</span>` : ''}
      ${!poza.length && !bPoza.length && !czeka.length ? `<span class="wyciszony">${jawne ? 'brak budynków' : 'nieznane – zwiad budynków'}</span>` : ''}</div>`;
    // podsumowanie miasta (panel „📋 Miasto”)
    const grupy = {};
    for (const { o } of B) { const k = o.typ + (o.s ? ':' + o.s : ''); (grupy[k] = grupy[k] || { o, ile: 0, stoi: 0 }).ile++; if (o.stoi) grupy[k].stoi++; }
    const pr = M.przyrostMiasta(s, m), procLud = Math.min(100, Math.round(lud / Math.max(1, M.maxLudnosc(m)) * 100)), procMiejsc = Math.min(100, Math.round(z.zajete / Math.max(1, z.miejsca) * 100));
    const k = moje ? M.kosztMiasta(s, ja, m.id) : null, ku = moje ? M.kosztUmocnienMiasta(s, ja, m.id) : null;
    const szturm = m.okr && m.okr.zw === ja && M.wWojnie(s, ja, m.kto);
    const bok = `<aside class="miasto-bok">
      <div><b>${K ? esc(K.nazwa) : ''}</b>${moje ? ' (ty)' : ''}${m.stol && !m.wl ? ' · <span class="zloty">stolica</span>' : ''} · ${esc(M.nazwaT(s, m.t))}</div>
      ${m.wl ? `<div class="czerwony">Zdobyte – prawowity właściciel: ${esc(narod(m.wl).nazwa)}.</div>` : ''}
      ${m.za > 0 ? `<div class="zloty">W budowie – gotowe za ${m.za} ${tury(m.za)}.</div>` : ''}
      <div class="miasto-wiersz"><span>Poziom</span><b>${m.poz} z ${R.lud.length - 1}</b></div>
      <div class="miasto-wiersz"><span>Ludność${jawne ? '' : ' <small class="wyciszony">(szacunek ±20%)</small>'}</span><b>${jawne ? '' : '≈'}${ludn(lud)} / ${ludn(M.maxLudnosc(m))}</b></div><div class="miasto-pasek"><span style="width:${procLud}%"></span></div>
      ${jawne ? '' : `<div>${temat('zwiady', 'Dane innych państw')}</div>`}
      <div class="opis" ${jawne ? '' : 'hidden'}>${m.lud >= M.maxLudnosc(m) && pr >= 0 ? 'pełne' : pr > 0 ? `przyrost +${M.liczba(pr * 100, 1)}% na turę` : pr < 0 ? `<span class="czerwony">ubywa ${M.liczba(-pr * 100, 1)}% na turę</span>` : 'bez przyrostu'}</div>
      ${jawne ? `<div class="miasto-wiersz"><span>Miejsca na budynki</span><b>${z.zajete} / ${z.miejsca}</b></div><div class="miasto-pasek"><span style="width:${procMiejsc}%"></span></div>
      <div class="miasto-wiersz"><span>Pracuje</span><b>${M.liczba(z.pracuje, 0)} tys.</b></div>
      <div class="miasto-wiersz"><span>Zarezerwowani na budowy</span><b>${M.liczba(z.rezerwa, 0)} tys.</b></div>
      <div class="miasto-wiersz"><span>Wolne ręce do pracy</span><b class="${z.wolni < 50 ? 'czerwony' : 'zielony'}">${M.liczba(z.wolni, 0)} tys.</b></div>` : `<div class="miasto-wiersz"><span>Miejsca na budynki</span><b>${z.miejsca}</b></div>`}
      ${jawne && z.stoi ? `<div class="czerwony">${z.stoi} ${z.stoi === 1 ? 'budynek stoi' : 'budynki stoją'} – brak ludzi do pracy.</div>` : ''}
      ${R.pkb[m.poz] ? `<div class="miasto-wiersz"><span>Budynki w mieście</span><b class="zielony">+${Math.round(R.pkb[m.poz] * 100)}% PKB</b></div>` : ''}
      ${Object.entries(R.dzielnice).filter(([q]) => m.poz >= +q).map(([, D]) => `<div class="opis zielony">✔ ${esc(D.nazwa)}</div>`).join('')}
      <div class="miasto-wiersz"><span>Umocnienia</span><b>${m.um || 0} / ${R.umocnienia.koszt.length - 1}${m.um ? ` (+${Math.round(m.um * R.umocnienia.obrona * 100)}%)` : ''}</b></div>
      ${m.okr ? `<div class="czerwony">🔥 Okrążone przez: ${esc(narod(m.okr.zw).nazwa)} (od tury ${m.okr.od}). Zapasy: ${Object.entries(m.okr.sur || {}).filter(([, q]) => q > 0).map(([x, q]) => `${surowiec(x)} ${ilosc(x, q)}`).join(' ') || 'brak'}${m.okr.glod ? ` · głód ${m.okr.glod} ${tury(m.okr.glod)}` : ''}</div>` : ''}
      <h3 class="sekcja">Budynki (${B.length}${jawne ? '' : ' znanych'})</h3>
      <div class="miasto-lista">${Object.values(grupy).map(g => `<div>${sym(M.znakBudynku(g.o), 16)} ${esc(M.BUDYNKI[g.o.typ].nazwa)}${g.o.s ? ' – ' + esc(M.SUROWCE[g.o.s].nazwa.toLowerCase()) : ''} <b>×${g.ile}</b>${g.stoi ? ` <span class="czerwony">(${g.stoi} stoi)</span>` : ''}</div>`).join('') || '<div class="wyciszony">Brak budynków.</div>'}
        ${budowy.map(b => `<div class="wyciszony">${sym(M.znakBudynku(b), 16)} ${esc(M.BUDYNKI[b.typ].nazwa)} – w budowie, za ${b.za} ${tury(b.za)}</div>`).join('')}
        ${czeka.map(b => `<div class="zloty">${sym(M.znakBudynku(b), 16)} ${esc(M.BUDYNKI[b.typ].nazwa)} – gotowy, czeka na miejsce</div>`).join('')}</div>
      ${moje && !m.wl ? `<h3 class="sekcja">🔍 Korupcja i obce siatki ${temat('sledztwa')}</h3>${sprawyHtml(x => x.o.m === m.id) || '<div class="wyciszony">Nic nie wykryto.</div>'}` : ''}
      <div class="miasto-przyciski">
        ${moje && !m.wl ? przyciskSledztwa(m.id) : ''}
        ${k ? `<button class="przycisk-miasta glowny" data-miasto-rozb="${m.id}" ${m.wl || m.okr || !stacNa(k, N) ? 'disabled' : ''}>⬆ Poziom ${k.poziom}</button>${kosztBlok('Rozbudowa', kosztHtml(k, N), coDaPoziom(k.poziom, m))}` : ''}
        ${ku ? `<button class="przycisk-miasta" data-miasto-um="${m.id}" ${stacNa(ku, N) ? '' : 'disabled'}>🧱 Umocnienia ${ku.poziom}</button>${kosztBlok('Umocnienia', kosztHtml(ku, N), `obrona przy szturmie +${Math.round(ku.poziom * R.umocnienia.obrona * 100)}%`)}` : ''}
        ${szturm ? `<button class="przycisk-miasta wojna" data-szturm="${m.id}">🏰 Szturm · szansa ${Math.round(M.szansaSzturmu(s, ja, m) * 100)}%</button>${kosztBlok('Szturm', kosztHtml(M.kosztSzturmu(s, ja, m), N))}` : ''}
        <button class="przycisk-miasta" id="mw-mapa">🗺 Pokaż na mapie</button>
      </div></aside>`;
    const odswiez = i => widokMiasta(id, powrot, i);
    const naglowek = `<h2><span>🏙️ ${esc(m.n)}${m.stol && !m.wl ? ' <span class="zloty" title="Stolica">👑</span>' : ''}</span>
      <span class="miasto-chipy"><span>poziom <b>${m.poz}</b></span><span>${jawne ? '' : '≈'}<b>${ludn(lud)}</b></span></span></h2>
      <div class="miasto-pasek-gorny">
        ${moje && !m.wl && !m.okr && !(m.za > 0) ? `<button class="przycisk-miasta glowny" id="mw-buduj">🏗️ Buduj w mieście</button>` : ''}
        ${moje && !m.wl && !(m.za > 0) ? `<button class="przycisk-miasta" data-sledztwo-m="${m.id}" ${bladSledztwa() ? 'disabled' : ''} title="${esc(bladSledztwa() || 'Szuka afer korupcyjnych i obcych agentów w budynkach tego miasta')}">🔍 Sprawdź korupcję · ${kasa(M.kosztSledztwa(s, ja))}</button>` : ''}
        ${powrot ? '<button class="przycisk-miasta" id="mw-wroc">← Wróć</button>' : ''}
      </div>`;
    const o = okno(`${naglowek}
      <div class="miasto-widok"><div class="miasto-scena-pole">${scena}</div>${pasek || '<div></div>'}${bok}<div class="bud-karta" hidden></div><div class="plan-dymek" hidden></div></div>`, { klasa: 'miasto-okno' });
    obsluzMiasta(o, () => odswiez());
    obsluzSprawy(o, () => odswiez());
    const wr = o.querySelector('#mw-wroc');
    if (wr) wr.onclick = () => powrot();
    const bu = o.querySelector('#mw-buduj');
    if (bu) bu.onclick = () => { miastoBudowy = m.id; sklep('budowa'); };
    o.querySelectorAll('[data-pusty]').forEach(p => p.onclick = () => { miastoBudowy = m.id; sklep('budowa'); });
    o.querySelector('#mw-mapa').onclick = () => { zamknijOkno(); GM.pokaz(m.p, 6); };
    // dymek po najechaniu na budynek
    const pole = o.querySelector('.miasto-widok'), dymek = o.querySelector('.plan-dymek'), karta = o.querySelector('.bud-karta');
    pole.querySelectorAll('[data-info]').forEach(g => {
      g.onmousemove = e => { const r = pole.getBoundingClientRect(); dymek.style.left = Math.min(r.width - 240, e.clientX - r.left + 14) + 'px'; dymek.style.top = Math.min(r.height - 80, e.clientY - r.top + 14) + 'px'; };
      g.onmouseenter = e => { const [a, b, c] = g.dataset.info.split('|'); dymek.innerHTML = `<b>${a}</b><br>${b}${c ? `<br><span class="wyciszony">${c}</span>` : ''}`; dymek.hidden = false; g.onmousemove(e); };
      g.onmouseleave = () => { dymek.hidden = true; };
    });
    // karta budynku: wszystko o budynku i – dla własnego – rozbudowa, odbudowa, sprzedaż
    const pokazKarte = i => {
      const x = B.find(y => y.i === i); if (!x) return;
      const b = x.o, Bd = M.BUDYNKI[b.typ], poz = b.poz || 1, maks = M.maxPoziomBudynku(), g = grafika(b.typ);
      const mojB = moje && !b.wl, kr = mojB ? M.kosztRozbudowy(s, ja, i) : null, prac = M.pracownicyObiektu(s, m, b);
      const wiersz = (a, w) => `<div class="miasto-wiersz"><span>${a}</span><b>${w}</b></div>`;
      karta.innerHTML = `<button class="zamknij-karte" title="Zamknij">✕</button>
        <div class="bud-karta-obraz ${pora}">${g ? `<img src="${g[pora]}" alt="">` : znak(b, 96)}</div>
        <div class="bud-karta-tresc">
          <h3>${esc(b.fuz ? 'Koncern (po fuzji)' : Bd.nazwa)}${b.s ? ' – ' + esc(M.SUROWCE[b.s].nazwa.toLowerCase()) : ''}</h3>
          ${wiersz('Poziom', `${poz} z ${maks}`)}<div class="miasto-pasek"><span style="width:${Math.round(poz / maks * 100)}%"></span></div>
          ${wiersz('Stan', `<span class="${b.sab || b.stoi || b.wl ? 'czerwony' : 'zielony'}">${stanBud(b)}</span>`)}
          ${wiersz('Pracownicy', prac ? `${prac} tys.${b.stoi ? ' <span class="czerwony">(brak – stoi)</span>' : ''}` : 'nie potrzebuje')}
          ${wiersz('Miejsce', `${esc(m.n)} · ${b.poza ? 'poza miastem' : 'w mieście'}${b.t !== undefined ? ' · ' + esc(M.nazwaT(s, b.t)) : ''}`)}
          ${wiersz('Właściciel', `${esc(K.nazwa)}${b.wl ? ` <span class="czerwony">(zajęty przez: ${esc(narod(b.wl).nazwa)})</span>` : ''}`)}
          ${wiersz('Wartość', kasa(Math.round(M.wartoscBudynku(b.typ, poz))))}
          ${Bd.pkb || b.s ? `<div class="bud-efekt">${moje ? opisEfektu(b) : esc(M.efektBudynku(b.typ, poz))}</div>` : ''}<div>${przyciskDanych('budynek:' + b.typ)}</div>
          ${b.fuz ? wiersz('Od fuzji', `${b.fuz.t} ${tury(b.fuz.t)}`) : ''}
          ${mojB ? `<div class="bud-akcje">
            ${kr ? `<div class="koszt-z-przyciskiem"><button class="maly glowny" data-bud-rozb ${b.sab || !stacNa(kr, N) ? 'disabled' : ''}>⬆ Rozbuduj do ${kr.poziom}</button>${kosztBlok('Rozbudowa', kosztHtml(kr, N), dopTury(s, ja, b))}</div>` : ''}
            ${b.typ === 'firma' && M.partnerzyFuzji(s, ja, i).length ? `<button class="maly glowny" data-bud-fuzja>🤝 Połącz z inną firmą</button>` : ''}${WO.pracaBudynku(i)}${naprawaHtml(b, i)}</div>` : ''}
        </div>`;
      karta.hidden = false; dymek.hidden = true;
      karta.querySelector('.zamknij-karte').onclick = () => { karta.hidden = true; };
      const r = karta.querySelector('[data-bud-rozb]');
      if (r) r.onclick = () => { wykonaj({ typ: 'rozbuduj', i }); odswiez(i); };
      const fz = karta.querySelector('[data-bud-fuzja]');
      if (fz) fz.onclick = () => oknoFuzji(i, () => odswiez());
      WO.obsluzPrace(karta, () => odswiez(i));
      const od = karta.querySelector('[data-odbuduj]');
      if (od) od.onclick = () => { wykonaj({ typ: 'odbuduj', i }); odswiez(i); };
      const sp = karta.querySelector('[data-sprzedaj]');
      if (sp) sp.onclick = () => sprzedajBudynek(i).then(ok => { if (ok) odswiez(); });
    };
    pole.querySelectorAll('[data-k]').forEach(g => g.onclick = () => pokazKarte(+g.dataset.k));
    if (pokazI !== undefined) pokazKarte(pokazI);
  }

  // ---- Śledztwa: wykryte afery i obce siatki oraz przycisk śledztwa w mieście (widok miasta, Sklep → Państwo, dymek na mapie) ----
  function sprawyHtml(filtr) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY.sledztwo;
    const wiersze = N.obiekty.map((o, i) => ({ o, i })).filter(x => (x.o.korW || x.o.siatkaW) && (!filtr || filtr(x))).map(({ o, i }) => {
      const mi = o.m && M.miasto(s, o.m), cz = [];
      if (o.korW) { const k = M.kosztKadry(s, ja, i); cz.push(`<span class="czerwony">${sym(M.ZNAKI.korupcja, 15)} afera korupcyjna</span> <button class="maly glowny" data-kadra="${i}" ${N.skarb < k ? 'disabled' : ''}>Wymień kadrę · ${kasa(k)}</button>`); }
      if (o.siatkaW) { const sp = narod(o.siatka); cz.push(`<span class="czerwony">${sym(M.ZNAKI.siatka, 15)} obcy agenci${sp ? ': ' + esc(sp.nazwa) : ''}</span> <button class="maly wojna" data-wydal="${i}">Wydal agentów${sp ? ` · relacje −${R.wydalenie}` : ''}</button>`); }
      return `<div class="sprawa"><div>${sym(M.znakBudynku(o), 15)} <b>${esc(M.BUDYNKI[o.typ].nazwa)}</b> <span class="wyciszony">· ${esc(mi ? mi.n : M.nazwaT(s, o.t))}</span></div>${cz.map(x => `<div>${x}</div>`).join('')}</div>`;
    }).join('');
    return wiersze ? `<div class="sprawy">${wiersze}</div>` : '';
  }
  function bladSledztwa() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), lim = M.limitSledztw(s, ja);
    return (N.sled || 0) >= lim ? `W tej turze były już wszystkie śledztwa (${lim})` : N.skarb < M.kosztSledztwa(s, ja) ? 'Za mało pieniędzy na śledztwo' : '';
  }
  function przyciskSledztwa(id) {
    const s = UI.stan, ja = UI.ja, bl = bladSledztwa();
    return `<button class="przycisk-miasta" data-sledztwo-m="${id}" ${bl ? 'disabled' : ''}>🔍 Sprawdź korupcję</button>${kosztBlok('Śledztwo', `${ikona('skarb')} ${kasa(M.kosztSledztwa(s, ja))}`, bl || `szansa na każdą sprawę ok. ${Math.round(M.szansaSledztwa(s, ja, null) * 100)}%, w tej turze ${narod(ja).sled || 0} z ${M.limitSledztw(s, ja)}`)}`;
  }
  function obsluzSprawy(o, powrot) {
    o.querySelectorAll('[data-sledztwo-m]').forEach(b => b.onclick = () => { wykonaj({ typ: 'sledztwo', miasto: b.dataset.sledztwoM }); powrot(); });
    o.querySelectorAll('[data-kadra]').forEach(b => b.onclick = () => { wykonaj({ typ: 'kadra', i: +b.dataset.kadra }); powrot(); });
    o.querySelectorAll('[data-wydal]').forEach(b => b.onclick = () => { wykonaj({ typ: 'wydal', i: +b.dataset.wydal }); powrot(); });
  }

  // Kontyngent od państwa satelickiego: przycisk i pytanie przed wysłaniem prośby
  function przyciskKontyngentu(sat) {
    const s = UI.stan, k = M.kontyngent(s, sat), moze = M.opisKontyngentu(M.mozliwyKontyngent(s, sat), s);
    if (k) return `<button class="maly" disabled title="Kontyngent już u ciebie służy – wróci za ${Math.max(1, k.do - s.runda)} tur">🪖 Kontyngent</button>`;
    if (!moze) return '<button class="maly" disabled title="To państwo nie ma już wojsk, które mogłoby wysłać">🪖 Kontyngent</button>';
    return `<button class="maly glowny" data-kontyngent="${sat}" title="Specjalna pomoc wojenna: ${M.patroni(s, UI.ja).includes(sat) ? 'patron' : 'satelita'} wyśle do twojej armii ${esc(moze)} na ${M.ZASADY.kontyngent.tury} tur, do tego pieniądze i brakujący surowiec – sam nie wypowie wojny">🪖 Kontyngent</button>`;
  }
  async function prosOKontyngent(sat) {
    const s = UI.stan, R = M.ZASADY.kontyngent, moze = M.opisKontyngentu(M.mozliwyKontyngent(s, sat), s);
    if (M.kontyngent(s, sat) || !moze) return false;
    if (!await pytaj(`Poprosić ${narod(sat).nazwa} o specjalną pomoc wojenną?\n\nDo twojej armii trafi: ${moze} (oraz pieniądze i brakujący surowiec). ${narod(sat).nazwa} nie wypowie przez to wojny.\nWojska służą u ciebie ${R.tury} tur, potem wracają. Na ten czas ${narod(sat).nazwa} słabnie o tyle samo, a ty utrzymujesz te wojska (zużywają twoje surowce).${M.jestPatronem(s, UI.ja, sat) ? `\n\nOpór satelity +${R.relacje}.` : ''} Bunt albo uwolnienie satelity odsyła wojska od razu.`, { tak: 'Poproś o pomoc', ikona: '🪖' })) return false;
    wykonaj({ typ: 'kontyngent', cel: sat });
    return true;
  }

  function przygotujGre() {
    UI.faza = 'gra';
    pierwszyWidok = true;
    celWojsk = szlakWojsk = celOperacji = celInwestycji = UI.umocnij = UI.sledztwo = UI.noweMiasto = UI.zwiadBud = UI.umStart = null;
    filtrDyp = 'wazne'; szukajDyp = ''; zakladka = 'rozwoj';
    $('#gra-ui').hidden = false;
    GM.naKlik = klikMapy;
    GM.naPrzycisk = (co, arg) => {
      if (UI.faza !== 'gra' || !UI.ja) return;
      if (co === 'flota') wojska(null, arg);
      else if (co === 'ciesniny') ciesniny();
      else if (co === 'panstwo') { UI.wybrane = arg; renderuj(); }
      else if (co === 'wojna') wojna(arg);
      else if (co === 'kontyngent') prosOKontyngent(arg);
      else if (co === 'rozbuduj') wykonaj({ typ: 'rozbuduj', i: +arg });
      else if (co === 'kadra') wykonaj({ typ: 'kadra', i: +arg });
      else if (co === 'odbuduj') wykonaj({ typ: 'odbuduj', i: +arg });
      else if (co === 'sprzedaj') sprzedajBudynek(+arg);
      else if (co === 'wydal') { const o = narod(UI.ja).obiekty[+arg], sp = o && narod(o.siatka); (sp ? pytaj(`Wydalić agentów państwa ${sp.nazwa}?\n\nRelacje −${M.ZASADY.sledztwo.wydalenie}.`, { tak: 'Wydal', ikona: '🕵️' }) : Promise.resolve(true)).then(ok => { if (ok) wykonaj({ typ: 'wydal', i: +arg }); }); }
      else if (co === 'sledztwo') { const o = narod(UI.ja).obiekty[+arg]; if (o) { UI.sledztwo = null; wykonaj(o.m ? { typ: 'sledztwo', miasto: o.m } : { typ: 'sledztwo', p: o.p }); } }
      else if (co === 'miasto') widokMiasta(arg);
      else if (co === 'sledztwoM') { wykonaj({ typ: 'sledztwo', miasto: arg }); widokMiasta(arg); }
      else if (co === 'zamknijPl') zamknijPlacowke(arg, true);
      else if (co === 'placowka') placowkaOkno(arg);
      else if (co === 'firmy') sklep('budowa', null, 'firmy-zagr');
      else if (co === 'bazy') WO.dowodztwo('bazy');
      else if (co === 'eks') WO.ekspansja(null, arg);
      else if (co === 'eksObszar') WO.ekspansja(arg);
      else if (co === 'szturm') szturmMiasta(arg);
      else if (co === 'satelita') WO.satelita(arg);
      else if (co === 'uwolnij') pytaj(`Uwolnić ${narod(arg).nazwa} z zależności?\n\nPrzestanie płacić trybut.`, { tak: 'Uwolnij', ikona: '🕊️' }).then(ok => { if (ok) wykonaj({ typ: 'uwolnij', cel: arg }); });
    };
    GM.opisTooltip = tid => {
      const s = UI.stan, T = s.t[tid], N = narod(T.w);
      let h = `<b>${esc(M.nazwaT(s, tid))}</b><br>${kropka(N.kolor)}${esc(N.nazwa)}`;
      // eksport kraju: ile jest jeszcze do kupienia, a ile sprzedaje w ogóle (to samo, co na rynku w Kontraktach)
      const zl = M.surowceSwiata(s).map(x => [x, M.podazEksportu(s, T.w, x)]).filter(x => x[1] > 0);
      if (zl.length) h += `<br><span class="wyciszony">Eksport kraju na turę:</span>${zl.map(([x, q]) => { const w = M.wolnyEksport(s, T.w, x); return `<br>${esc(M.SUROWCE[x].nazwa)}: ${w > 0 ? `<span class="zielony">wolne ${ilosc(x, w)}</span> z ${ilosc(x, q)}` : `<span class="czerwony">sprzedane</span> <span class="wyciszony">(${ilosc(x, q)})</span>`}`; }).join('')}`;
      if (T.r !== T.w) h += `<br><span class="wyciszony">okupowane (${esc(narod(T.r).nazwa)})</span>`;
      const pat = M.patron(s, T.w);
      if (pat) h += `<br><span class="zloty">państwo satelickie – patron: ${esc(narod(pat).nazwa)}</span>`;
      for (const o of M.okupacjeFrontowe(s)) if (o.t === tid) h += `<br><span class="czerwony">front: ${esc(narod(o.kto).nazwa)} zajmuje ${Math.round(o.ulamek * 100)}%</span>`;
      if (UI.ja && T.w !== UI.ja) {
        h += WO.dymek(T.w);
        if (M.wWojnie(s, UI.ja, T.w)) h += '<br><span class="czerwony">⚔ wróg</span>';
        else if (M.wSojuszu(s, UI.ja, T.w)) h += '<br><span class="zielony">🤝 sojusznik</span>';
      }
      return h;
    };
  }

  // Tury komputera, aż przyjdzie kolej człowieka
  // okna walki o wpływy (js/okno-wplywow.js i pliki kolejnych etapów)
  const WO = window.OknoWplywow({ M, UI, GM, okno, wykonaj, temat, esc, kropka, narod, kasa, ikona, renderuj, zamknijOkno, pytaj, komunikat, tury, surowiec, ilosc, zywi, wojna: x => wojna(x), dyplomacja: x => dyplomacja(x),
    sklep: (...a) => sklep(...a), karty: (...a) => oknoKart(...a), wojska: (...a) => wojska(...a), ranking: x => ranking(x), raportTury: n => raportTury(n), koniecTury: () => koniecTury(), rozpocznijMisje: (u, g) => rozpocznijMisje(u, g), usunZapis: () => localStorage.removeItem(KLUCZ_ZAPISU), menuGry: () => menuGry(), menuStart: () => menuStart(), cofnij, cofki: () => cofki.length,
    wznow: d => wznow(d), wczytajZPliku, zapiszDoPliku, zapiszLokalnie, potegaDla: n => potegaDla(n), silaDla: n => silaDla(n), dzialRap: () => DZIALY_Z_RAPORTU, sym, grupyKrajow, obsluzGrupy, ileMiast });
  UI.wplywy = WO;
  for (const f of window.OknoWplywowDodatki || []) f(WO);
  // okna, które po „Cofnij” mają zostać otwarte (pamietaj – wyżej)
  for (const k of Object.keys(WO)) if (typeof WO[k] === 'function' && !/Html$|^(dymek|obsluz|frontObsluz|poAkcji|poZwyciestwie|scenaMisji)$/.test(k)) WO[k] = pamietaj(WO[k]);
  sklep = pamietaj(sklep); dyplomacja = pamietaj(dyplomacja); wojna = pamietaj(wojna); wojska = pamietaj(wojska); oknoKart = pamietaj(oknoKart); widokMiasta = pamietaj(widokMiasta); oknoFuzji = pamietaj(oknoFuzji);
  oknoBudowy = pamietaj(oknoBudowy); wyborZloza = pamietaj(wyborZloza); placowkaOkno = pamietaj(placowkaOkno); ultimatum = pamietaj(ultimatum); oknoZamowienia = pamietaj(oknoZamowienia); pomoc = pamietaj(pomoc);
  negocjacje = pamietaj(negocjacje); ciesniny = pamietaj(ciesniny); ranking = pamietaj(ranking); wyborOperacji = pamietaj(wyborOperacji); otworzDane = pamietaj(otworzDane);

  function petla() {
    const m = $('#mysli'); m.hidden = false;
    setTimeout(() => {
      let n = null;
      try { n = M.dalej(UI.stan); } catch (e) { console.error(e); komunikat('Błąd w turze komputera – szczegóły w konsoli (F12).', 'blad', 8000); }
      m.hidden = true;
      zapiszLokalnie();
      if (UI.stan.koniec && !UI.stan.koniec.pokazane) { pokazKoniec(n); return; }
      if (!n) { pokazKoniec(null); return; }
      rozpocznijTure(n);
    }, 30);
  }

  const ludzie = () => Object.keys(UI.stan.narody).filter(n => narod(n).gracz === 'czlowiek' && narod(n).zyje);

  let pierwszyWidok;
  function rozpocznijTure(n) {
    UI.ja = n; UI.wybrane = null; cofki = []; otwieracz = null;
    const N = narod(n);
    const dalej = () => {
      zamknijOkno();
      renderuj();
      if (UI.widziane[n] === undefined || ludzie().length > 1 || pierwszyWidok) GM.pokaz(M.scen(UI.stan).terytoria[N.stolica].s, kompakt.matches ? 3.75 : 4.25);
      pierwszyWidok = false;
      const raport = () => { if (!WO.poZwyciestwie(() => raportTury(n))) raportTury(n); };   // wygrana wojna: najpierw wybór, co dalej z pokonanym krajem
      if (!WO.scenaMisji(raport)) raport();   // wyzwania: najpierw decyzja
      WO.dzwiekTury(n);
      const nowe = M.odkryciaTury(UI.stan, n).map(k => ({ kraj: 'Kraj', dyplomacja: 'Dyplomacja', wplywy: 'Wpływy', wojsko: 'Wojsko', ranking: 'Ranking', arsenal: 'Arsenał' }[k])).filter(Boolean);
      if (nowe.length) komunikat(`🎓 Nowe przyciski: ${nowe.join(', ')}.`, 'zadanie', 6000);
    };
    if (ludzie().length > 1) {
      const o = okno(`<div style="text-align:center">
        <div class="wyciszony">${M.data(UI.stan)} · przekaż komputer graczowi</div>
        <h2 style="font-size:28px;margin:10px 0">${kropka(N.kolor)}${esc(N.nazwa)}</h2>
        <button class="glowny" id="p-start">Zaczynam turę ▶</button></div>`, { klasa: 'waskie', zamykalne: false });
      o.querySelector('#p-start').onclick = dalej;
    } else dalej();
  }

  // opis koncesji: dlaMnie = z punktu widzenia państwa, które ma ustąpić
  // opis koncesji z liczb ZASADY: dlaMnie – ultimatum postawione mnie (forma „oddajesz”), p – propozycja (wskazany surowiec, cel embarga)
  function opisKoncesji(rodzaj, dlaMnie, p) {
    const R = M.ZASADY.koncesje, Rn = M.ZASADY.niezaleznosc, pr = x => Math.round(x * 100) + '%';
    const f = (ja, on) => (dlaMnie ? ja : on);
    const sur = p && p.s && M.SUROWCE[p.s] ? M.SUROWCE[p.s].nazwa.toLowerCase() : f('najcenniejszego surowca', 'wybranego surowca');
    if (rodzaj === 'gospodarcza') return `przez ${R.tury} tur ${f('oddajesz', 'oddaje ci')} ${pr(R.podatki)} podatków i co turę ${pr(R.wydobycie)} wydobycia: ${sur} (gdy go nie wydobywa – ${pr(R.zapas)} zapasu, najwyżej ${R.zapasMax} jednostki)`;
    if (rodzaj === 'polityczna') return `${f('zrywasz', 'zrywa')} wszystkie sojusze i przez ${R.tury} tur ${f('nie zawrzesz', 'nie zawrze')} nowych; kontrakty ${f('żądającego u ciebie', 'twoje u niego')} tańsze o ${pr(R.kontrakty)}, umowa daje ${pr(R.umowy)} więcej; rosną obce wpływy${dlaMnie ? '' : `, a twoja dyplomacja zyskuje ${M.liczba(R.dyplomacja, 1)} kroku`}`;
    if (rodzaj === 'wojskowa') return `${f('demobilizujesz', 'demobilizuje')} ${pr(R.piechota)} piechoty i ${f('oddajesz', 'oddaje ci')} na stałe ${pr(R.sprzet)} każdego typu sprzętu; na ${R.tury} tur ${f('oddajesz', 'oddaje')} bazy${dlaMnie ? ' (jego wojska +' + pr(R.bazy) + ' siły, tracisz premię obrońcy przeciw niemu)' : ': twoje wojska +' + pr(R.bazy) + ' siły, a on traci premię obrońcy przeciw tobie'}`;
    if (rodzaj === 'gwarancja') return `${f('oddajesz', 'oddaje ci')} na stałe ${pr(Rn.gwarancja)} ${f('swoich', 'swoich')} firm i fabryk, a w zamian przez ${Rn.tury} tur ${f('żądający cię nie zaatakuje', 'go nie zaatakujesz')} (pakt o nieagresji)`;
    if (rodzaj === 'embargo') return `przez ${M.ZASADY.embargo.tury} tur ${f('nie handlujesz', 'nie handluje')} z: ${p && p.na && narod(p.na) ? narod(p.na).nazwa : 'wskazanym państwem'} (kontrakty wygasają, nowych nie podpisze)`;
    return M.KONCESJE[rodzaj] ? M.KONCESJE[rodzaj].opis : '';
  }
  function opisPropozycji(p) {
    const s = UI.stan;
    if (M.haki.propozycja[p.typ]) return M.haki.propozycja[p.typ].opis(s, p);
    if (p.typ === 'sojusz') return 'proponuje <b>sojusz</b>';
    if (p.typ === 'pakt') return `proponuje <b>pakt o nieagresji</b> <span class="wyciszony">(na ${M.ZASADY.pakt.tury} tur: żadnej wojny między wami, relacje rosną co turę)</span>`;
    if (p.typ === 'pokoj') return p.satelita === p.do ? 'proponuje <b>pokój pod warunkiem, że zostaniesz jego państwem satelickim</b> <span class="wyciszony">(trybut 20% podatków, koniec twoich sojuszy, żadnych własnych wojen)</span>'
      : p.satelita === p.od ? 'proponuje <b>pokój i oddaje się w zależność</b> – zostanie twoim państwem satelickim' : 'proponuje <b>pokój</b>';
    if (p.typ === 'ultimatum') return `<b class="czerwony">stawia ultimatum: ${esc(M.KONCESJE[p.rodzaj].nazwa.toLowerCase())}</b> – ${esc(opisKoncesji(p.rodzaj, true, p))}.
      <span class="wyciszony">Odmowa: relacje −${M.ZASADY.koncesje.odmowa}, może wypowiedzieć wojnę (ma przewagę ×${M.liczba(M.przewaga(s, p.od, p.do), 1)}); twoje poparcie lekko wzrośnie. Brak odpowiedzi = odmowa.</span>`;
    if (p.typ === 'wspolny') { const Wr = M.ZASADY.wspolny; return `proponuje <b class="czerwony">wspólny atak na: ${esc(narod(p.cel).nazwa)}</b> <span class="wyciszony">(wypowiesz mu wojnę i wyślesz ${Math.round(Wr.czesc * 100)}% piechoty i sprzętu lądowego – dotrą za ${Wr.tury} tury, ${Wr.daleko} bez wspólnej granicy; podbite miasta dzielicie po kolei. Odmowa: relacje −${M.ZASADY.prosbaSoj.odmowa})</span>`; }
    if (p.typ === 'sankcjeWsp') { const Sr = M.ZASADY.sankcje; return `prosi o <b>wspólne sankcje wobec: ${esc(narod(p.cel).nazwa)}</b> <span class="wyciszony">(na ${Sr.tury} tur: −${Math.round(Sr.podatki * 100)}% jego podatków za każde mocarstwo, razem najwyżej −${Math.round(Sr.max * 100)}%; kończą się wasze kontrakty i umowa z nim, relacje −${Sr.relacje}. Odmowa: relacje −${M.ZASADY.prosbaSoj.odmowa})</span>`; }
    const cz = [];
    if (p.sojusz) cz.push('<b>🛡️ sojusz</b>');
    if (p.umowa) cz.push('<b>umowa handlowa</b>');
    if (p.daje.length) cz.push('daje: ' + p.daje.map(x => esc(M.opisPozycji(s, x))).join(', '));
    if (p.chce.length) cz.push('chce: ' + p.chce.map(x => esc(M.opisPozycji(s, x))).join(', '));
    return 'proponuje układ – ' + cz.join('; ');
  }

  // Po zamknięciu raportu gracz może nadal odpowiedzieć w dyplomacji.
  function propozycjeHtml(s, n) {
    const prop = s.propozycje.filter(p => p.do === n);
    const htmlProp = prop.map(p => `<tr><td>${kropka(narod(p.od).kolor)}${esc(narod(p.od).nazwa)}</td><td>${opisPropozycji(p)}</td>
      <td class="akcje"><button class="maly glowny" data-tak="${p.id}">${p.typ === 'ultimatum' ? 'Ustąp' : 'Przyjmij'}</button><button class="maly" data-nie="${p.id}">Odrzuć</button></td></tr>`).join('');
    if (!prop.length) return '';
    return `<section class="propozycje"><h3 class="sekcja">Propozycje dyplomatyczne</h3><table class="tabela">${htmlProp}</table></section>`;
  }
  function obsluzPropozycje(o, poOdpowiedzi) {
    o.querySelectorAll('[data-tak],[data-nie]').forEach(b => b.onclick = () => {
      const w = wykonaj({ typ: 'odpowiedz', id: +(b.dataset.tak || b.dataset.nie), zgoda: !!b.dataset.tak });
      if (!w.ok) return;
      if (poOdpowiedzi) { poOdpowiedzi(); return; }
      b.closest('tr').remove();
      if (!o.querySelector('[data-tak]')) o.querySelector('.propozycje').remove();
    });
  }

  // Początek tury: raport w rozwijanych kategoriach, propozycje, zadania – potem kontrakty surowcowe
  const KATEGORIE_RAPORTU = [
    ['kraj', '🏛️ Kraj i finanse'], ['epoka', '📰 Wydarzenia z epoki'], ['dostawy', '🚚 Dostawy'], ['kontrakty', '📦 Kontrakty'], ['budowy', '🏗️ Budowy'],
    ['zwyciestwo', '🏁 Drogi do zwycięstwa'], ['zadania', '🎯 Zadania wykonane'], ['wplywy', '🌐 Wpływy'], ['uklady', '🤝 Układy i dyplomacja'], ['wojna', '⚔ Wojna'], ['bronie', '☣️ Broń i epidemie'], ['wywiad', '🕵️ Korupcja i wywiad'], ['inne', '🌍 Świat']
  ];
  // t = tekst wpisu, typ = typ wpisu w dzienniku (null = wiersz raportu własnego państwa)
  function kategoriaRaportu(t, typ) {
    if (/^🎯|wykonane zadanie/.test(t)) return 'zadania';
    if (/^(🏁|🏆|🔭|🗳️|👥|🏦)/.test(t)) return 'zwyciestwo';
    if (/^🌐/.test(t)) return 'wplywy';
    if (/^(☣️|🧪|🦠|☢️|🌟|🚀|😷|💉|🏚️|🛰️)/.test(t)) return 'bronie';
    if (/^(Dostawa|🏭|⛔ Kontrakt|⚠ Kontrakt|📦 Kontrakt:|Magazyny pełne)/.test(t)) return 'dostawy';
    if (/kontrakt/i.test(t)) return 'kontrakty';
    if (/^Gotowe:/.test(t)) return Object.values(M.UMOCNIENIA).some(u => t.includes(u.nazwa)) ? 'wojna' : 'budowy';
    if (typ === 'tajne' || /^(💸|🎭|🕵|Opozycja|⚠ Finansowanie opozycji|⚠ Zabrakło pieniędzy na opozycję)/.test(t)) return 'wywiad';
    if (typ === 'wojna' || /^(⚠ Wojsko|⚔|💣|🚀|🛡)/.test(t) || (typ === 'wazne' && /wojn|front|desant|nalot|okup/i.test(t))) return 'wojna';
    if (typ === 'dyplomacja' || (typ === 'wazne' && /sojusz|pokój|pakt|satelit|umow|ultimatum|koncesj/i.test(t))) return 'uklady';
    return typ === null ? 'kraj' : 'inne';
  }
  const raportOd = {};   // państwo → { runda, od }: od którego wpisu dziennika zaczyna się raport tej tury
  function raportTury(n) {
    const s = UI.stan, N = narod(n);
    // przy ponownym otwarciu w tej samej turze pokazuje to samo co na jej początku (i to, co wydarzyło się od tego czasu)
    const ponownie = raportOd[n] && raportOd[n].runda === s.runda;
    const od = ponownie ? raportOd[n].od : UI.widziane[n];
    raportOd[n] = { runda: s.runda, od };
    // wpisy dziennika od ostatniej tury gracza (plus jego prywatne wpisy „info”, np. sprzęt z obcych fabryk)
    const wpisy = od === undefined ? [] : s.dziennik.filter(d => d.nr > od && (d.typ !== 'info' || d.tylko === n) && (d.tylko ? d.tylko === n : d.kto.includes(n) || d.typ === 'zadanie'));
    UI.widziane[n] = s.dziennikNr;
    const kat = Object.fromEntries(KATEGORIE_RAPORTU.map(([k]) => [k, []]));
    const klasa = t => (/^(⚠|🌪|⛔|🌐 ⚠|☢️ ⚠)/.test(t) ? 'czerwony' : /^✨/.test(t) ? 'zielony' : '');
    for (const t of N.raport) kat[kategoriaRaportu(t, null)].push(`<div class="${klasa(t)}">${esc(t)}</div>`);
    if (M.kryzys(s)) kat.kraj.push(`<div class="zloty">🌍 Trwa: ${esc(M.kryzys(s).nazwa)}${M.kryzys(s).c ? ' (' + esc(M.CIESNINY[M.kryzys(s).c].nazwa) + ')' : ''} – ${esc(M.kryzys(s).opis)}. ${przyciskDanych('kryzys')}</div>`);
    for (const d of wpisy) kat[d.ep ? 'epoka' : kategoriaRaportu(d.tekst, d.typ)].push(`<div class="${d.typ === 'tajne' ? 'zloty' : klasa(d.tekst)}">${esc(d.d)} · ${esc(d.tekst)}</div>`);
    const sekcje = KATEGORIE_RAPORTU.filter(([k]) => kat[k].length).map(([k, nazwa]) => {
      const wiersze = kat[k].slice(-30), alarm = wiersze.some(w => w.startsWith('<div class="czerwony"'));
      return `<details class="kat-raportu" ${k === 'kraj' || k === 'epoka' || k === 'zadania' || alarm ? 'open' : ''}><summary>${nazwa} <span class="wyciszony">(${kat[k].length})</span>${alarm ? ' <span class="czerwony">⚠</span>' : ''}</summary><div class="raport">${wiersze.join('')}</div></details>`;
    }).join('');
    const stare = od === undefined ? [] : s.dziennik.filter(d => d.nr <= od && (!d.tylko || d.tylko === n)).slice(-60).reverse();
    const historia = stare.map(d => `<div class="${d.kto.includes(n) ? '' : 'wyciszony'}">${esc(d.d)} · ${esc(d.tekst)}</div>`).join('');
    const o = okno(`<h2>${ikona("kalendarz")} ${M.data(s)} <small>Raport kwartalny</small></h2>
      ${s.runda > 1 ? WO.gazetaNaglowek() : ''}
      <h3 class="sekcja">${esc(N.nazwa)} · tura ${s.runda}</h3>
      ${sekcje || '<div class="wyciszony">Spokojny kwartał.</div>'}
      ${historia ? `<details class="kat-raportu"><summary>📚 Wcześniejsze wydarzenia <span class="wyciszony">(ostatnie ${stare.length})</span></summary><div class="raport">${historia}</div></details>` : ''}
      ${WO.raportRywale()}
      ${propozycjeHtml(s, n)}
      ${WO.ileNagrod() ? `<h3 class="sekcja">🎁 Nagrody do wybrania</h3>${WO.nagrodyHtml()}` : ''}
      ${N.zad ? `<h3 class="sekcja">Zadania</h3><div class="raport">${zadaniaSkrot(n)}</div>` : ''}
      <div class="stopka"><button data-zamknij>Zamknij</button>${N.zad ? `<button id="r-zad">${ikona("zadania")} Zwycięstwo</button>` : ''}<button class="glowny" id="r-karty">${ikona("karty")} Kontrakty</button></div>`, { klasa: 'srednie' });
    if (N.zad) o.querySelector('#r-zad').onclick = () => WO.zwyciestwo('drogi');
    WO.obsluzOprawe(o); WO.obsluz(o, () => raportTury(n));   // wybór nagród, decyzja, odpowiedzi na wiadomości
    o.querySelectorAll('[data-otworz]').forEach(b => b.onclick = () => WO.otworz(b.dataset.otworz));
    obsluzPropozycje(o);
    o.querySelector('#r-karty').onclick = () => oknoKart(undefined, undefined, null);
  }

  // ---- Zadania ------------------------------------------------------------------
  const pasekZadania = p => `<span class="poziom zad"><span style="width:${Math.round(p * 100)}%"></span></span>`;
  const aktywneZadania = N => M.zadaniaNarodu(N);
  // krótka lista do raportu tury: jedno zadanie w wierszu
  function zadaniaSkrot(n) {
    const s = UI.stan, N = narod(n);
    return aktywneZadania(N).map(z => {
      const i = M.zadanieInfo(s, n, z), p = i.czesci.reduce((a, c) => a + c.p, 0) / i.czesci.length;
      return `<div class="postep-zadania">${pasekZadania(p)}<span>${i.duze ? '<b>' + esc(i.nazwa) + ':</b> ' : ''}${esc(i.opis)}</span><b>${i.duze ? '🎁🎁' : '🎁'}</b></div>`;
    }).join('') || '<div class="wyciszony">Wszystkie zadania wykonane.</div>';
  }

  function koniecTury() {
    if (UI.faza !== 'gra' || !UI.ja) return;
    WO.listaKonca(zakonczTure);
  }
  function zakonczTure() {
    cofki = [];
    M.akcja(UI.stan, UI.ja, { typ: 'koniecTury' });
    UI.wybrane = null; UI.ja = null; UI.umocnij = null; UI.sledztwo = null; UI.noweMiasto = null; UI.zwiadBud = null; UI.umStart = null;
    GM.podgladKola(null);
    $('#wojny-panel').hidden = $('#doradca').hidden = $('#lista-panel').hidden = true;
    zamknijOkno();
    petla();
  }

  function pokazKoniec(n, wTrakcieTury) {
    const k = UI.stan.koniec, X = WO.koniecHtml(k);
    if (k) k.pokazane = true;
    const o = okno(`<div class="koniec-gry"><h2>${X.tytul}</h2>${X.droga ? `<p class="koniec-droga">🏆 ${esc(X.droga)}</p>` : ''}${X.razem ? `<p>${X.razem}</p>` : ''}<p>${esc(X.tekst)}</p>${X.dodatek || ''}${WO.czasPartii() ? `<p>⏱ Czas gry: <b>${WO.czasSlownie(WO.czasPartii())}</b></p>` : ''}</div>
      <h3 class="sekcja">Przebieg partii</h3>${WO.wykresHtml()}<h3 class="sekcja">Ważne chwile</h3>${WO.chwileHtml(12)}
      <div class="rzad" style="justify-content:center;margin-top:14px">
        ${(X.przyciski || []).map(p => `<button id="${p.id}" class="${p.glowny ? 'glowny' : ''}">${esc(p.t)}</button>`).join('')}
        ${n && !(k && k.zamknieta) ? '<button class="glowny" id="k-dalej">Graj dalej</button>' : ''}
        <button id="k-film">🎬 Film z partii</button><button id="k-ranking">Ranking</button><button id="k-menu">Menu główne</button></div>`, { klasa: 'srednie', zamykalne: false });
    WO.wykresObsluga(o); WO.dzwiekKonca(k, n);
    for (const p of X.przyciski || []) o.querySelector('#' + p.id).onclick = p.f;
    o.querySelector('#k-film').onclick = () => WO.film(() => pokazKoniec(n, wTrakcieTury));
    if (o.querySelector('#k-dalej')) o.querySelector('#k-dalej').onclick = () => { if (wTrakcieTury) { zamknijOkno(); renderuj(); } else rozpocznijTure(n); };
    o.querySelector('#k-ranking').onclick = () => ranking(() => pokazKoniec(n, wTrakcieTury));
    o.querySelector('#k-menu').onclick = () => { localStorage.removeItem(KLUCZ_ZAPISU); menuStart(); };
  }

  const dlugosc = lng => ((lng + 540) % 360) - 180;   // długość geograficzna sprowadzona do −180…180
  function klikMapy(tid, latlng) {
    if (UI.faza !== 'gra') return;
    const N = UI.ja && narod(UI.ja);
    // gotowy budynek czeka na miejsce: kliknięcie na własnej ziemi stawia znacznik
    if (N && N.czeka.length) {
      if (!latlng || (!M.BUDYNKI[N.czeka[0].typ].brzeg && (!tid || UI.stan.t[tid].w !== UI.ja))) { komunikat('Wybierz miejsce na terenie swojego państwa.', 'blad'); return; }
      wykonaj({ typ: 'postaw', i: 0, t: tid, p: [latlng.lat, dlugosc(latlng.lng)] });
      return;
    }
    // nowe miasto (Sklep → Miasta i ludność): kliknięcie wskazuje miejsce
    if (N && UI.noweMiasto) {
      if (!tid || !latlng) { komunikat('Kliknij na terenie swojego państwa.', 'blad'); return; }
      const p = [latlng.lat, dlugosc(latlng.lng)], bl = M.bladNowegoMiasta(UI.stan, UI.ja, tid, p);
      if (bl) { komunikat(bl, 'blad', 5000); return; }
      if (wykonaj({ typ: 'miasto', t: tid, p }).ok) { UI.noweMiasto = null; renderuj(); }
      return;
    }
    // zwiad budynków w kole wokół wskazanego punktu (panel obcego państwa → Wywiad → punkt)
    if (N && UI.zwiadBud) {
      if (!latlng) return;
      const w = wykonaj({ typ: 'zwiad', cel: UI.zwiadBud, rodzaj: 'budynki', p: [latlng.lat, dlugosc(latlng.lng)] });
      if (w.ok) { UI.zwiadBud = null; renderuj(); }
      return;
    }
    // stawianie fortyfikacji (Sklep → Zbrojenia): każde kliknięcie stawia jedną, dopóki gracz nie zakończy
    if (N && UI.umocnij) {
      if (!tid || !latlng) { komunikat('Kliknij w granicach terytorium.', 'blad'); return; }
      const p = [latlng.lat, dlugosc(latlng.lng)];
      if (!M.mozeUmocnic(UI.stan, UI.ja, tid, p)) { komunikat('Tu nie postawisz fortyfikacji: tylko na własnej ziemi (poza częścią zajętą przez wroga) albo na części ziemi wroga zajętej przez twoje wojska.', 'blad', 6000); return; }
      // linia (okopy, miny, zapory, rejon): pierwsze kliknięcie – początek, drugie – koniec; koło (bunkry, schrony): jedno kliknięcie
      if (M.ksztaltUmocnienia(UI.umocnij) === 'linia') {
        if (!UI.umStart) { UI.umStart = { t: tid, p }; renderuj(); return; }
        const st = UI.umStart; UI.umStart = null;
        wykonaj({ typ: 'umocnij', rodzaj: UI.umocnij, t: st.t, p: st.p, p2: p, t2: tid });
        return;
      }
      wykonaj({ typ: 'umocnij', rodzaj: UI.umocnij, t: tid, p });
      return;
    }
    // śledztwo: kliknięcie wyznacza środek koła
    if (N && UI.sledztwo) {
      if (!latlng) return;
      const w = wykonaj({ typ: 'sledztwo', p: [latlng.lat, dlugosc(latlng.lng)] });
      if (w.ok) { UI.sledztwo = null; renderuj(); if (w.udana) sklep('rozwoj'); }
      return;
    }
    UI.wybrane = tid || null;
    renderuj();
  }

  // pasek nad mapą: „wskaż miejsce dla gotowego budynku” albo „wskaż miejsce fortyfikacji”
  function renderBaner() {
    const b = $('#baner'), s = UI.stan, N = narod(UI.ja);
    $('#map').classList.toggle('stawianie', N.czeka.length > 0 || !!UI.umocnij || !!UI.sledztwo || !!UI.noweMiasto || !!UI.zwiadBud);
    if (N.czeka.length) {
      // gotowy budynek poza miastem: miejsce w zasięgu dojazdu z jego miasta (stamtąd ma pracowników), ale nie w samym mieście
      const x = N.czeka[0], B = M.BUDYNKI[x.typ], m = x.m && M.miasto(s, x.m), D = M.ZASADY.miasta.dojazd;
      b.hidden = false;
      b.innerHTML = `🏗️ Gotowe: <b>${sym(M.znakBudynku(x))} ${esc(B.nazwa)}${x.s ? ' (' + esc(M.SUROWCE[x.s].nazwa) + ')' : ''}</b> – kliknij miejsce na mapie${m ? `${B.brzeg && M.miejscaNadMorzem(s, UI.ja, m).length ? ` nad morzem – <b>niebieskie punkty</b> przy mieście <b>${esc(m.n)}</b>` : ` w zasięgu dojazdu z miasta <b>${esc(m.n)}</b> <span class="wyciszony">(do ${D}° od niego – przerywane koło; nie w samym mieście – czerwone koło)</span>`}` : ' na terenie swojego państwa'}${N.czeka.length > 1 ? ` <span class="wyciszony">(w kolejce jeszcze ${N.czeka.length - 1})</span>` : ''}
        <button class="maly" id="baner-auto">Wybierz miejsce sam</button>`;
      $('#baner-auto').onclick = () => {
        const q = m && m.kto === UI.ja ? M.miejscePozaMiastem(s, UI.ja, m, x.typ) : { t: N.stolica, p: M.miejsceBudynku(s, UI.ja, x.typ, N.stolica) };
        wykonaj({ typ: 'postaw', i: 0, t: q.t, p: q.p });
      };
      return;
    }
    if (UI.noweMiasto) {
      const R = M.ZASADY.miasta, k = M.kosztNowegoMiasta(s, UI.ja);
      b.hidden = false;
      b.innerHTML = `🏙️ <b>Nowe miasto</b> (${kosztHtml(k, N)} · gotowe za ${k.tury} ${tury(k.tury)}) – kliknij miejsce na terenie swojego państwa. <span class="wyciszony">Co najmniej ${R.nowe.odstep}° od innych miast (koło przy kursorze); nad morzem będzie mogło mieć port. Nazwę dostanie od najbliższej prawdziwej miejscowości.</span>
        <button class="maly" id="baner-koniec">Anuluj</button>`;
      $('#baner-koniec').onclick = () => { UI.noweMiasto = null; renderuj(); };
      return;
    }
    if (UI.umocnij) {
      const U = M.UMOCNIENIA[UI.umocnij], R = M.ZASADY.umocnienia;
      // przyciski „przy froncie”: komputer wybiera miejsce w zasięgu linii frontu z danym wrogiem
      const fronty = M.wrogowie(s, UI.ja).map(x => ({ x, m: M.miejsceUmocnienia(s, UI.ja, x) })).filter(f => f.m);
      b.hidden = false;
      const linia = M.ksztaltUmocnienia(UI.umocnij) === 'linia';
      b.innerHTML = `${sym([M.ZNAKI.umocnienia[UI.umocnij], '#f5c542'])} <b>${esc(U.nazwa)}</b> (${kasa(U.koszt * M.doplata(N))}) – ${linia ? (UI.umStart ? `<b class="zloty">kliknij koniec linii</b> (najwyżej ${M.liczba(R.linie[UI.umocnij], 1)}° od początku – dłuższa zostanie przycięta)` : `kliknij <b>początek</b> linii, potem jej koniec (do ${M.liczba(R.linie[UI.umocnij], 1)}°)`) : `kliknij środek koła (promień ${M.liczba(R.kola[UI.umocnij], 1)}°)`}. <span class="wyciszony">Działa, gdy linia frontu dojdzie do któregokolwiek punktu kształtu.</span>
        ${UI.umStart ? '<button class="maly" id="baner-od-nowa">Od nowa</button>' : ''}
        ${fronty.map(f => `<button class="maly" data-przy="${f.x}">Przy froncie: ${esc(narod(f.x).nazwa)}</button>`).join('')}
        <button class="maly" id="baner-koniec">Gotowe</button>`;
      b.querySelectorAll('[data-przy]').forEach(x => x.onclick = () => { const f = fronty.find(q => q.x === x.dataset.przy); UI.umStart = null; wykonaj(Object.assign({ typ: 'umocnij', rodzaj: UI.umocnij, t: f.m.t, p: f.m.p }, linia && f.m.kier ? { kier: f.m.kier } : {})); });
      $('#baner-koniec').onclick = () => { UI.umocnij = UI.umStart = null; renderuj(); };
      const od = $('#baner-od-nowa');
      if (od) od.onclick = () => { UI.umStart = null; renderuj(); };
      return;
    }
    if (UI.zwiadBud) {
      const k = M.kosztZwiadu(s, UI.ja, 'budynki');
      b.hidden = false;
      b.innerHTML = `🏭 <b>Zwiad budynków: ${esc(narod(UI.zwiadBud).nazwa)}</b> (${kasa(k)}) – kliknij środek koła o promieniu ${M.liczba(M.ZASADY.zwiady.promien, 1)}°. <button class="maly" id="baner-koniec">Anuluj</button>`;
      $('#baner-koniec').onclick = () => { UI.zwiadBud = null; renderuj(); };
      return;
    }
    if (UI.sledztwo) {
      const lim = M.limitSledztw(s, UI.ja);
      b.hidden = false;
      b.innerHTML = `🔍 <b>Śledztwo</b> (${kasa(M.kosztSledztwa(s, UI.ja))}) – kliknij swoje miasto albo miejsce przy nim. Sprawdzone zostaną budynki w mieście i w zasięgu jego dojazdu. <span class="wyciszony">W tej turze: ${N.sled || 0}/${lim}.</span> <button class="maly" id="baner-koniec">Anuluj</button>`;
      $('#baner-koniec').onclick = () => { UI.sledztwo = null; renderuj(); };
      return;
    }
    b.hidden = true;
  }

  // ---- Kontrakty surowcowe --------------------------------------------------------
  // Zakładki: rynek (oferty eksporterów), moje kontrakty, oferta eksportu, czarny rynek
  // dost = tylko oferty jednego dostawcy (z okna dyplomacji); null = wszyscy
  let zakKontr = 'rynek', surKontr = 'ropa', dostKontr = null, sortKontr = 'cena';
  const wahanie = v => (v ? ` <span class="wahanie ${v > 0 ? 'czerwony' : 'zielony'}" title="Losowe wahanie ceny tego dostawcy w tej turze">${v > 0 ? '▲' : '▼'} ${Math.round(Math.abs(v) * 100)}%</span>` : '');
  // Kontrakty → Złoża państw: co ma pod ziemią każdy kraj, z wyszukiwarką, filtrem surowca i sortowaniem; stąd kupuje się kontrakt albo kopalnię
  let szukKontr = '', szukDost = '', surZloz = '', sortZloz = 'zloze';
  function zlozaPanstwHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), st = ['ubogie', 'małe', 'średnie', 'ogromne'];
    const kraje = zywi().filter(n => n !== ja).map(n => {
      const moc = M.mocarstwo(s, n), zl = moc ? {} : M.pelneZlozaNarodu(s, n), wolne = x => M.wolnyEksport(s, n, x), miejsca = M.miejscaKopalni(s, n);
      const lista = M.KOPALINY.filter(x => (!surZloz || x === surZloz) && (moc ? M.stopienZloza(s, n, x) > 0 || wolne(x) > 0 : zl[x] > 0)).map(x => ({ x, ile: moc ? M.podazEksportu(s, n, x) : zl[x], st: moc ? M.stopienZloza(s, n, x) : null, wolne: wolne(x), kop: miejsca.filter(q => q.s === x).reduce((a, q) => a + q.wolne, 0) }));
      const waga = q => M.SUROWCE[q.x].cena;
      return { n, moc, lista, zloze: lista.reduce((a, q) => a + waga(q) * (q.st === null ? q.ile : q.st * M.SUROWCE[q.x].wydobycie), 0), wolne: lista.reduce((a, q) => a + waga(q) * q.wolne, 0) };
    }).filter(k => k.lista.length || (szukKontr && !surZloz));
    const wg = { zloze: (a, b) => b.zloze - a.zloze, wolne: (a, b) => b.wolne - a.wolne, relacje: (a, b) => M.relacja(s, ja, b.n) - M.relacja(s, ja, a.n), nazwa: (a, b) => narod(a.n).nazwa.localeCompare(narod(b.n).nazwa, 'pl') };
    kraje.sort((a, b) => wg[sortZloz](a, b) || wg.nazwa(a, b));
    // własny kraj na górze listy: złoża, wydobycie i budowa kopalni
    const ludzi = (typ, x) => M.pracownicyBudowy(s, ja, typ, x), zyskK = (typ, x) => Math.round((typ === 'szyb' ? M.wydobycieSzybu(x) : M.SUROWCE[x].wydobycie) * M.mnoznikZloza(s, ja, x) * M.ZASADY.rozbudowa.zyski[1] * 10) / 10, wydM = M.wydobycie(s, ja);
    const przyciskK = (typ, x, nazwa) => { const k = M.kosztBudowy(s, ja, typ, 'budowa', x), nie = N.skarb < k.pieniadze ? 'Za mało pieniędzy' : Object.entries(k.sur).some(([y, q]) => N.sur[y] < q) ? 'Brakuje surowców' : ''; return `<button class="maly glowny" data-z-moja="${typ}:${x}" ${nie ? 'disabled' : ''} title="${esc(nie || `+${ilosc(x, zyskK(typ, x))} na turę, ${ludzi(typ, x)} tys. pracowników`)}">⛏️ ${nazwa} · ${kasa(k.pieniadze)}</button>`; };
    const mojKraj = M.mocarstwo(s, ja) && (!szukKontr || N.nazwa.toLowerCase().includes(szukKontr.toLowerCase())) ? `<div class="zloza-kraj moj" data-szukaj="${esc(N.nazwa.toLowerCase())}"><div class="zloza-nazwa">${kropka(N.kolor)}<b>${esc(N.nazwa)}</b> <span class="znacznik">twój kraj</span></div>
      ${M.KOPALINY.filter(x => !surZloz || x === surZloz).sort((a, b) => M.stopienZloza(s, ja, b) - M.stopienZloza(s, ja, a)).map(x => { const st0 = M.stopienZloza(s, ja, x), ile = (N.kopalnie[x] || 0) + (N.szyby[x] || 0);
        return `<div class="zloza-wiersz"><span>${surowiec(x)} ${esc(M.SUROWCE[x].nazwa)}</span><span class="${st0 >= 2 ? 'zielony' : st0 === 0 ? 'wyciszony' : ''}">złoże ${esc(st[st0])}</span><span class="${ile ? 'zielony' : 'wyciszony'}">${ile ? `kopalnie: ${ile} · +${ilosc(x, wydM[x] || 0)}` : 'bez kopalni'}</span><span class="rzad">${przyciskK('kopalnia', x, 'Kopalnia')}${przyciskK('szyb', x, 'Mała')}</span></div>`; }).join('')}</div>` : '';
    const ileMoich = M.kopalnieZag(s, ja).filter(k => k.od !== k.w).length;
    return `<div class="rzad" style="margin-bottom:8px"><input type="search" class="szukaj-kraju" data-szukaj-kraju placeholder="Szukaj kraju…" aria-label="Szukaj kraju" value="${esc(szukKontr)}"><span class="wyciszony">Kopalnie za granicą: <b>${ileMoich}/${M.limitKopalniZag(s, ja)}</b></span></div>
      <div class="surowce-wybor"><button data-sur-z="" class="${surZloz ? '' : 'aktywna'}"><span>Wszystkie</span></button>${M.KOPALINY.map(x => `<button data-sur-z="${x}" class="${x === surZloz ? 'aktywna' : ''}">${surowiec(x)}<span>${esc(M.SUROWCE[x].nazwa)}</span></button>`).join('')}</div>
      <div class="rzad" style="margin:8px 0"><small class="wyciszony">Sortuj:</small>${[['zloze', 'największe złoża'], ['wolne', 'wolny eksport'], ['relacje', 'relacje'], ['nazwa', 'nazwa']].map(([k, n]) => `<button class="maly ${sortZloz === k ? 'glowny' : ''}" data-sort-z="${k}">${n}</button>`).join('')}</div>
      ${mojKraj ? `<h3 class="sekcja">Twój kraj</h3><div class="zloza-lista">${mojKraj}</div>` : ''}
      ${[['Mniejsze kraje – kopalnie i kontrakty', kraje.filter(k => !k.moc)], ['Mocarstwa – tylko kontrakty', kraje.filter(k => k.moc)]].filter(g => g[1].length).map(([tyt, l]) => `<h3 class="sekcja">${tyt} (${l.length})</h3><div class="zloza-lista">${l.map(k => { const D = narod(k.n), rel = M.relacja(s, ja, k.n);
        return `<div class="zloza-kraj" data-szukaj="${esc(D.nazwa.toLowerCase())}"><div class="zloza-nazwa">${kropka(D.kolor)}<b>${esc(D.nazwa)}</b> <span class="wyciszony">(${rel > 0 ? '+' : ''}${rel})</span>${k.moc ? ' <span class="znacznik">mocarstwo</span>' : ''}</div>
          ${k.lista.map(q => { const bl = q.kop || !k.moc ? M.bladKopalniZag(s, ja, k.n, q.x) : null, c = M.kosztKopalniZag(s, ja, q.x);
            return `<div class="zloza-wiersz"><span>${surowiec(q.x)} ${esc(M.SUROWCE[q.x].nazwa)}</span><span>${q.st === null ? `<b>${ilosc(q.x, q.ile)}</b>/turę` : `złoże ${esc(st[q.st])}`}</span><span class="${q.wolne ? 'zielony' : 'wyciszony'}">wolne ${ilosc(q.x, q.wolne)}</span>
              <span class="rzad"><button class="maly" data-z-kontrakt="${k.n}:${q.x}" ${q.wolne ? '' : 'disabled'}>Kup kontrakt</button>${k.moc ? '' : `<button class="maly glowny" data-z-kopalnia="${k.n}:${q.x}" ${bl || N.skarb < c ? 'disabled' : ''} title="${esc(bl || `+${ilosc(q.x, M.SUROWCE[q.x].wydobycie)} na turę, wolne miejsca: ${q.kop}`)}">⛏️ Kopalnia · ${kasa(c)}</button>`}</span></div>`; }).join('') || '<div class="wyciszony">brak złóż</div>'}</div>`; }).join('')}</div>`).join('') || (mojKraj ? '' : '<div class="wyciszony">Żaden kraj nie pasuje.</div>')}`;
  }
  function oknoKart(zak, sur, dost) {
    if (typeof zak === 'string') zakKontr = zak;
    if (typeof sur === 'string' && M.SUROWCE[sur]) surKontr = sur;
    if (dost !== undefined) dostKontr = dost;
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY, K = R.kontrakty;
    const zuz = M.zuzycie(s, ja).razem, wyd = M.wydobycie(s, ja), cap = M.pojemnosc(s, ja);
    const moje = M.kontraktyNarodu(s, ja), sprzedaje = M.kontraktySprzedazy(s, ja), limit = M.limitKontraktow(s, ja);
    const szlakBlok = M.szlakZablokowany(s, ja), blok = M.blokadySurowcow(s, ja);
    const kosztNaTure = k => Math.round((k.czarny ? k.ile * k.cena * K.czarny.naTure : k.ile * k.cena * (1 + K.clo)) * 100) / 100;   // zwykły kontrakt: z cłem; przemyt: dwie dostawy bez cła
    const zwykle = moje.filter(k => !k.czarny), przemyty = moje.filter(k => k.czarny);
    const naTure = moje.reduce((a, k) => a + kosztNaTure(k), 0);
    const jedn = x => (M.jednostkaSurowca(x) === 't' ? '1000 t' : '10 kg');
    // pola ilości: gracz wpisuje tony albo kilogramy (20 kg = 20), gra przelicza na swoje jednostki
    const mn = x => M.mnoznikSurowca(x), jd = x => M.jednostkaSurowca(x);
    const bilans = x => (wyd[x] || 0) + M.zKontraktow(s, ja, x) - (zuz[x] || 0);
    const plus = (v, x) => `<span class="${v > 0 ? 'zielony' : v < 0 ? 'czerwony' : 'wyciszony'}">${v > 0 ? '+' : v < 0 ? '−' : ''}${ilosc(x, Math.abs(Math.round(v * 10) / 10))}</span>`;
    const zloze = x => { if (M.SUROWCE[x].towar) return 'towar'; const r = M.stopienZloza(s, ja, x); return `<span class="${r >= 2 ? 'zielony' : r === 0 ? 'czerwony' : ''}" title="Złoże decyduje o wydajności twoich kopalń tego surowca; na ubogim kontrakty są tańsze o ${Math.round(R.zloza.importUbogie * 100)}%">${esc(M.nazwaZloza(s, ja, x))} ×${String(M.mnoznikZloza(s, ja, x)).replace('.', ',')}</span>`; };
    const zakladki = [['rynek', '🌍 Rynek'], ['moje', `📦 Moje kontrakty (${zwykle.length}/${limit}${przemyty.length ? ` + ${przemyty.length} 🕶` : ''})`], ['eksport', `🚢 Eksport${sprzedaje.length ? ` (${sprzedaje.length})` : ''}`], ['zloza', '⛏️ Złoża państw'], ['czarny', '🕶 Czarny rynek']];
    if (M.kontynent(s)) zakladki.splice(1, 0, ['swiat', '🌐 Rynek światowy']); else if (zakKontr === 'swiat') zakKontr = 'rynek';   // tryb kontynentu
    let tresc = '';

    if (zakKontr === 'swiat') tresc = WO.rynekSwiata.html();
    else if (zakKontr === 'zloza') tresc = zlozaPanstwHtml();
    else if (zakKontr === 'rynek' || zakKontr === 'czarny') {
      // czarny rynek = te same oferty, ale przemyt: drożej, dwie dostawy na turę, bez cła, blokad i pytania o relacje
      const cz = zakKontr === 'czarny', C = K.czarny, mam = cz ? przemyty.length : zwykle.length, maks = cz ? C.max : limit;
      if (dostKontr && !narod(dostKontr)?.zyje) dostKontr = null;
      const odDost = dostKontr ? M.ofertyKontraktow(s, ja, undefined, cz).filter(o => o.od === dostKontr) : [];
      if (dostKontr && odDost.length && !odDost.some(o => o.s === surKontr)) surKontr = odDost[0].s;
      const x = surKontr, S = M.SUROWCE[x];
      const poCenie = (a, b) => a.cena - b.cena, poIlosci = (a, b) => b.wolne - a.wolne, poRelacjach = (a, b) => M.relacja(s, ja, b.od) - M.relacja(s, ja, a.od);
      const sort = sortKontr === 'ilosc' ? (a, b) => poIlosci(a, b) || poCenie(a, b) : sortKontr === 'relacje' ? (a, b) => poRelacjach(a, b) || poCenie(a, b) : (a, b) => poCenie(a, b) || poIlosci(a, b);
      const oferty = M.ofertyKontraktow(s, ja, x, cz).filter(o => (!dostKontr || o.od === dostKontr) && !(cz && narod(o.od).gracz === 'czlowiek')).map(o => (cz ? Object.assign(o, { wolne: Math.floor(o.wolne / C.naTure), podaz: Math.floor(o.podaz / C.naTure) }) : o))
        .sort((a, b) => (!!a.odmowa - !!b.odmowa) || (!a.wolne - !b.wolne) || sort(a, b));
      const potrzeba = Math.max(1, Math.ceil(-bilans(x) / (cz ? C.naTure : 1)));
      const wiersze = oferty.map(o => {
        const D = narod(o.od), mozna = !o.odmowa && o.wolne > 0 && mam < maks;
        const ceny = Object.keys(K.czas).map(t => [t, M.cenaKontraktu(s, ja, o.od, x, +t, cz).cena]);
        const znaki = cz ? (o.wolne ? '<span class="znacznik">🕶 przemyt</span>' : '') : (o.ladem ? '<span class="znacznik" title="Sąsiad lądowy: dostawy idą koleją, blokady morskie ich nie zatrzymają">🚂 lądem</span>' : '<span class="znacznik" title="Dostawy płyną morzem: blokada twojego szlaku je wstrzyma">🚢 morzem</span>')
          + (M.wrogowie(s, o.od).length ? `<span class="znacznik wojna" title="Dostawca prowadzi wojnę – przysyła ${Math.round(K.wojnaDostawcy * 100)}% zamówionej ilości">⚔ wojna</span>` : '')
          + (M.patron(s, o.od) === ja ? '<span class="znacznik sojusz">twój satelita</span>' : '') + (M.maUmowe(s, ja, o.od) ? '<span class="znacznik">handel</span>' : '') + (M.mocarstwo(s, o.od) ? '<span class="znacznik" title="Mocarstwo sprzedaje z własnych magazynów">mocarstwo</span>' : '');
        return `<tr data-szukaj="${esc(D.nazwa.toLowerCase())}" class="${mozna ? '' : 'wyciszony'}"><td>${kropka(D.kolor)}<b>${esc(D.nazwa)}</b> <span class="wyciszony" title="Relacje">(${M.relacja(s, ja, o.od) > 0 ? '+' : ''}${M.relacja(s, ja, o.od)})</span> <button class="maly" data-zloza-kraju="${o.od}" title="Wszystkie złoża tego kraju">⛏️ Złoża</button><div class="opis">${znaki}</div></td>
          <td title="${cz ? 'Najwięcej w jednej dostawie' : 'Wolne / cały eksport na turę'}" style="white-space:nowrap"><b>${ilosc(x, o.wolne)}</b> <span class="wyciszony">z ${ilosc(x, o.podaz)}</span></td>
          <td title="${esc(o.czynniki.length ? o.czynniki.join(', ') : 'cena bazowa')}"><b>${kasa(o.cena)}</b> <span class="wyciszony">/ ${jedn(x)}</span>${wahanie(M.wahanieCeny(s, o.od, x))}${o.czynniki.length ? `<div class="opis">${esc(o.czynniki.filter(y => !y.startsWith('cena w tej turze')).join(', '))}</div>` : ''}</td>
          <td class="akcje">${o.odmowa ? `<span class="czerwony">odmowa: ${esc(o.odmowa)}</span>` : !o.wolne ? '<span class="wyciszony">wszystko sprzedane</span>' : `<div class="kontrakt-form" data-oferta="${o.od}">
            <label>${cz ? 'w dostawie' : 'na turę'} <input type="number" min="${mn(x)}" max="${o.wolne * mn(x)}" step="${mn(x)}" value="${Math.min(o.wolne, potrzeba) * mn(x)}" data-ile> ${jd(x)}</label>
            <label>${cz ? 'dostaw' : 'przez'} <select data-tury>${ceny.map(([t, c]) => `<option value="${t}" data-cena="${c}">${cz ? t : t + ' tur'} – ${kasa(c)}${K.czas[t] < 1 ? ` (−${Math.round((1 - K.czas[t]) * 100)}%)` : ''}</option>`).join('')}</select></label>
            <button class="glowny maly" data-podpisz ${mozna ? '' : 'disabled'}>${cz ? 'Umów przemyt' : 'Podpisz'}</button><div class="opis" data-koszt></div></div>`}</td></tr>`;
      }).join('');
      const wykr = M.wykryciePrzemytu(s, ja);
      const wstep = cz ? `<div class="szansa"><b>🕶 Przemyt</b> ${temat('przemyt')} · ${C.naTure} dostawy na turę · cena +${Math.round((C.cena - 1) * 100)}% · bez cła i blokad · do ${ilosc('ropa', C.odReki)} / ${ilosc('uran', C.odReki)} dociera od razu
        <br>Szansa wykrycia: <b class="${wykr <= 0.06 ? 'zielony' : 'czerwony'}">${Math.round(wykr * 100)}% na turę</b> · masz ${mam} z ${maks}</div>` : '';
      const naglowek = (k, napis) => `<th><button class="sort ${sortKontr === k ? 'aktywny' : ''}" data-sort-k="${k}" title="Sortuj: ${napis.toLowerCase()}">${napis} ${sortKontr === k ? '▼' : '↕'}</button></th>`;
      tresc = `${wstep}${dostKontr ? `<div class="szansa">Oferty tylko od: ${kropka(narod(dostKontr).kolor)}<b>${esc(narod(dostKontr).nazwa)}</b>${odDost.length ? ` – sprzedaje: ${odDost.map(o => esc(M.SUROWCE[o.s].nazwa.toLowerCase())).join(', ')}` : ' – nie ma teraz nic na rynku'}. <button class="maly" id="k-wszyscy">Pokaż wszystkich dostawców</button> <button class="maly" id="k-negocjuj">Kontrakt w negocjacjach →</button></div>` : ''}<div class="surowce-wybor grupy">${M.GRUPY_SUROWCOW.map(([n, l]) => `<div class="sur-gr" style="--n:${l.length}"><b>${n}</b>${l.map(k => `<button data-sur-k="${k}" class="${k === x ? 'aktywna' : ''}${dostKontr && !odDost.some(o => o.s === k) ? ' wyciszony' : ''}" title="${esc(M.SUROWCE[k].nazwa)}: w magazynie ${ilosc(k, N.sur[k])}, bilans na turę ${bilans(k) >= 0 ? '+' : '−'}${ilosc(k, Math.abs(Math.round(bilans(k) * 10) / 10))}">${surowiec(k)}<span>${esc(M.SUROWCE[k].nazwa)}</span><small class="${bilans(k) < 0 ? 'czerwony' : 'wyciszony'}">${ilosc(k, N.sur[k])}</small></button>`).join('')}</div>`).join('')}</div>
        <div class="siatka kontrakt-bilans"><span>Magazyn</span><span>${ilosc(x, N.sur[x])} / ${ilosc(x, cap)}</span><span>W drodze</span><span>${ilosc(x, M.wDrodze(s, ja, x))}</span>
          <span>Zużycie na turę</span><span>${ilosc(x, zuz[x] || 0)}</span><span>Wydobycie na turę</span><span>${ilosc(x, Math.round((wyd[x] || 0) * 100) / 100)}</span>
          <span>Z kontraktów na turę</span><span>${ilosc(x, M.zKontraktow(s, ja, x))}</span><span>Bilans na turę</span><span>${plus(bilans(x), x)}</span>
          <span>Twoje złoże</span><span>${zloze(x)}</span><span>Cena bazowa</span><span>${kasa(S.cena)} / ${jedn(x)}</span></div>
        ${blok.has(x) && !szlakBlok ? `<div class="czerwony" style="font-size:12px;margin-bottom:6px">⛔ Blokada: dostawy tego surowca zza morza są droższe o ${Math.round((R.blokadaCena - 1) * 100)}% i płyną o turę dłużej.</div>` : ''}
        ${dostKontr ? '' : `<input type="search" class="szukaj-kraju" data-szukaj-kraju placeholder="Szukaj dostawcy…" aria-label="Szukaj dostawcy" value="${esc(szukDost)}">`}
        <div class="uwaga" data-nic-nie-pasuje hidden>Żaden dostawca nie pasuje do wyszukiwania. <button class="maly" data-wyczysc-szukanie>Pokaż wszystkich</button></div>
        <div class="rzad sort-telefon"><small class="wyciszony">Sortuj:</small>${[['cena', 'cena'], ['ilosc', 'wolna ilość'], ['relacje', 'relacje']].map(([k, n]) => `<button class="maly ${sortKontr === k ? 'glowny' : ''}" data-sort-k="${k}">${n}</button>`).join('')}</div>
        ${wiersze ? `<table class="tabela"><thead><tr>${naglowek('relacje', 'Dostawca')}${naglowek('ilosc', cz ? 'Wolne na dostawę' : 'Wolne na turę')}${naglowek('cena', 'Cena')}<th>Kontrakt</th></tr></thead><tbody>${wiersze}</tbody></table>` : `<div class="uwaga">${dostKontr ? `${esc(narod(dostKontr).nazwa)} nie sprzedaje teraz tego surowca na rynku.` : 'Nikt nie eksportuje teraz tego surowca. Zostaje własna kopalnia albo negocjacje.'}</div>`}`;
    } else if (zakKontr === 'moje') {
      const wiersze = moje.map(k => {
        const D = narod(k.od), ladem = M.styk(s, ja, k.od), kara = Math.min(N.skarb, Math.round(K.kara * k.ile * k.cena * 10) / 10);
        const stan = k.czarny ? `<span class="zloty">🕶 wykrycie: ${Math.round(M.wykryciePrzemytu(s, ja) * 100)}% na turę</span>` : !ladem && szlakBlok ? '<span class="czerwony">⛔ wstrzymany (blokada szlaku)</span>' : M.wrogowie(s, k.od).length ? `<span class="zloty">⚔ dostawca w stanie wojny – ${Math.round(K.wojnaDostawcy * 100)}% dostaw</span>` : k.brak ? '<span class="czerwony">⚠ ostatnia dostawa nieopłacona</span>' : k.pusto ? '<span class="czerwony">⚠ dostawca nie miał towaru</span>' : !ladem && blok.has(k.s) ? '<span class="czerwony">⛔ blokada: +50%, o turę dłużej</span>' : '<span class="zielony">w toku</span>';
        return `<tr><td>${surowiec(k.s)} <b>${esc(M.SUROWCE[k.s].nazwa)}</b><div class="opis">${kropka(D.kolor)}${esc(D.nazwa)} · ${k.czarny ? '🕶 przemyt' : ladem ? '🚂 lądem' : '🚢 morzem'}</div></td>
          <td><b>${k.czarny ? `${K.czarny.naTure} × ` : ''}${ilosc(k.s, k.ile)}</b> na turę<div class="opis">po ${kasa(k.cena)} / ${jedn(k.s)}</div></td><td><b>${kasa(kosztNaTure(k))}</b> na turę<div class="opis">${k.czarny ? 'bez cła' : `w tym cło ${Math.round(K.clo * 100)}%`}</div></td>
          <td>zostało dostaw: <b>${k.zostalo}</b> z ${k.tury}<div class="opis">${stan}</div></td>
          <td class="akcje"><button class="maly wojna" data-zerwij-k="${k.id}" title="Kara: wartość ${K.kara} dostaw dla dostawcy i relacje −${K.relacjeZerwania}">Zerwij (kara ${kasa(kara)})</button></td></tr>`;
      }).join('');
      tresc = `${wiersze ? `<table class="tabela"><thead><tr><th>Surowiec</th><th>Ilość</th><th>Koszt</th><th>Czas</th><th></th></tr></thead><tbody>${wiersze}</tbody></table>` : '<div class="uwaga" style="margin:10px 0">Nie masz jeszcze żadnego kontraktu. Oferty znajdziesz w zakładce „Rynek”.</div>'}
        <div class="siatka" style="margin-top:10px"><span>Kontrakty</span><span>${zwykle.length} z ${limit}</span><span>Przemyt</span><span>${przemyty.length} z ${K.czarny.max}</span><span>Stały koszt na turę</span><span>${kasa(naTure)}</span><span>Podatki na turę</span><span>${kasa(M.podatki(s, ja).netto)}</span></div>`;
    } else if (zakKontr === 'eksport') {
      const inne = Object.keys(s.narody).filter(x => x !== ja && narod(x).zyje && M.mocarstwo(s, x)).sort((a, b) => narod(a).nazwa.localeCompare(narod(b).nazwa, 'pl'));
      const wiersze = wGrupach(x => {
        const e = (N.eksport || {})[x] || { ile: 0, zakaz: [] }, sprzedane = M.sprzedane(s, ja, x), kupcy = sprzedaje.filter(k => k.s === x);
        return `<tr><td>${surowiec(x)} <b>${esc(M.SUROWCE[x].nazwa)}</b><div class="opis">złoże: ${zloze(x)}</div></td>
          <td>${ilosc(x, N.sur[x])}<div class="opis">bilans ${plus(bilans(x) - sprzedane, x)} na turę</div></td>
          <td><div class="kontrakt-form" data-eksport="${x}"><label>na turę <input type="number" min="${sprzedane * mn(x)}" max="${K.eksportMax * mn(x)}" step="${mn(x)}" value="${e.ile * mn(x)}" data-ile> ${jd(x)}</label>
            <button class="maly" data-ustaw>Ustaw</button>
            <select data-zakaz-dodaj title="Państwo z tej listy nie podpisze z tobą kontraktu na ten surowiec"><option value="">nie sprzedawaj…</option>${inne.filter(y => !e.zakaz.includes(y)).map(y => `<option value="${y}">${esc(narod(y).nazwa)}</option>`).join('')}</select></div>
            ${e.zakaz.length ? `<div class="opis">nie sprzedajesz: ${e.zakaz.map(y => `<button class="maly" data-zakaz-usun="${x}:${y}" title="Usuń z listy">${esc(narod(y).nazwa)} ✕</button>`).join(' ')}</div>` : ''}</td>
          <td>${kupcy.length ? kupcy.map(k => `<div>${kropka(narod(k.dla).kolor)}${esc(narod(k.dla).nazwa)}: <b>${ilosc(x, k.ile)}</b> po ${kasa(k.cena)}, jeszcze ${k.zostalo} ${tury(k.zostalo)}${k.wstrzymany ? ' <span class="czerwony">⏸ wstrzymany</span>' : ''} <button class="maly" data-wstrzymaj="${k.id}" title="${k.wstrzymany ? 'Wznów dostawy' : `Wstrzymaj dostawy: kupiec nie płaci, a czas kontraktu biegnie; relacje −${M.ZASADY.wstrzymanie.relacje}`}">${k.wstrzymany ? '▶ Wznów' : '⏸ Wstrzymaj'}</button> <button class="maly wojna" data-zerwij-k="${k.id}" title="Zerwanie: płacisz kupcowi karę (wartość ${K.kara} dostaw), relacje −${K.relacjeZerwania}">Zerwij</button></div>`).join('') : '<span class="wyciszony">brak kupców</span>'}</td></tr>`;
      }, wierszGrupy(4), x => M.jestSurowiec(s, x));
      // podsumowanie: przychód z kontraktów eksportowych, wartość towaru przy zwykłej sprzedaży i koszt dokupienia tego samego surowca
      const sumy = Object.keys(M.SUROWCE).map(x => {
        const sp = sprzedaje.filter(k => k.s === x), ku = moje.filter(k => k.s === x);
        if (!sp.length) return null;
        const ile = sp.reduce((a, k) => a + k.ile, 0), przychod = sp.reduce((a, k) => a + k.ile * k.cena, 0), zwykla = ile * M.cenaSprzedazy(s, ja, x);
        const dokup = Math.min(ile, ku.reduce((a, k) => a + k.ile, 0)), cenaKupna = ku.length ? ku.reduce((a, k) => a + k.ile * k.cena, 0) / ku.reduce((a, k) => a + k.ile, 0) : 0;
        return { x, ile, przychod, zwykla, kosztDokupu: dokup * cenaKupna, zysk: przychod - dokup * cenaKupna };
      }).filter(Boolean);
      const suma = k => sumy.reduce((a, w) => a + w[k], 0);
      const podsumowanie = sumy.length ? `<h3 class="sekcja">Koszty i zyski eksportu (na turę) ${temat('eksport')}</h3><table class="tabela"><thead><tr><th>Surowiec</th><th>Sprzedajesz</th><th>Przychód</th><th>Zwykła sprzedaż dałaby</th><th>Dokupujesz w kontraktach</th><th>Zysk</th></tr></thead><tbody>
        ${sumy.map(w => `<tr><td>${surowiec(w.x)} ${esc(M.SUROWCE[w.x].nazwa)}</td><td>${ilosc(w.x, w.ile)}</td><td class="zielony">${kasa(w.przychod)}</td><td class="wyciszony">${kasa(w.zwykla)}</td><td class="${w.kosztDokupu ? 'czerwony' : 'wyciszony'}">${w.kosztDokupu ? '−' + kasa(w.kosztDokupu) : '–'}</td><td><b class="${w.zysk >= 0 ? 'zielony' : 'czerwony'}">${w.zysk < 0 ? '−' : ''}${kasa(Math.abs(w.zysk))}</b></td></tr>`).join('')}
        <tr class="grupa"><td>Razem</td><td></td><td class="zielony">${kasa(suma('przychod'))}</td><td class="wyciszony">${kasa(suma('zwykla'))}</td><td class="czerwony">${suma('kosztDokupu') ? '−' + kasa(suma('kosztDokupu')) : '–'}</td><td><b class="${suma('zysk') >= 0 ? 'zielony' : 'czerwony'}">${suma('zysk') < 0 ? '−' : ''}${kasa(Math.abs(suma('zysk')))}</b></td></tr></tbody></table>` : '<div class="opis" style="margin:8px 0">Nikt jeszcze nie kupuje od ciebie surowców – podsumowanie kosztów i zysków pojawi się po pierwszym kontrakcie.</div>';
      tresc = `<table class="tabela"><thead><tr><th>Surowiec</th><th>Magazyn</th><th>Oferta eksportu</th><th>Podpisane kontrakty</th></tr></thead><tbody>${wiersze}</tbody></table>
        ${podsumowanie}`;
    }

    const o = okno(`<h2>${ikona("karty")} Kontrakty surowcowe – ${M.data(s)} ${temat('kontrakty', 'Kontrakty')} ${temat('zloza', 'Złoża')} ${temat('szlaki', 'Szlaki')}</h2>
      <div class="wyciszony" style="margin-bottom:10px">Skarbiec: <b style="color:var(--text)">${ikona("skarb")} ${kasa(N.skarb)}</b> · kontrakty: <b style="color:var(--text)">${zwykle.length} / ${limit}</b> ${M.rozwojEksportu(s) < 1 ? `· eksport mniejszych krajów: <b class="zloty">${Math.round(M.rozwojEksportu(s) * 100)}%</b> ` : ''}· stały koszt: <b style="color:var(--text)">${kasa(naTure)}</b> na turę
        ${szlakBlok ? `<br><span class="czerwony">🚫 ${esc(M.SZLAKI[M.szlakNarodu(s, ja)].nazwa)} jest zablokowany (${esc(narod(szlakBlok.kto).nazwa)}): dostawy zza morza są wstrzymane – nie płacisz, ale czas kontraktów biegnie. Dostawy od sąsiadów lądowych idą normalnie.</span>` : ''}</div>
      <div class="zakladki">${zakladki.map(([k, n]) => `<button data-zak="${k}" class="${k === zakKontr ? 'aktywna' : ''}">${n}</button>`).join('')}</div>
      ${tresc}
      <div class="stopka"><button id="k-sklep">${ikona("sklep")} Sklep</button><button class="glowny" data-zamknij>Gotowe</button></div>`, { klasa: 'szerokie' });
    WO.rynekSwiata.obsluga(o, () => oknoKart());
    o.querySelectorAll('[data-zak]').forEach(b => b.onclick = () => oknoKart(b.dataset.zak));
    // kliknięty surowiec zawsze się otwiera: gdy wybrany dostawca go nie ma, lista pokazuje wszystkich dostawców
    o.querySelectorAll('[data-sur-k]').forEach(b => b.onclick = () => { const x = b.dataset.surK; oknoKart(zakKontr, x, dostKontr && !M.ofertyKontraktow(s, ja, x, zakKontr === 'czarny').some(q => q.od === dostKontr) ? null : undefined); });
    o.querySelectorAll('[data-sort-k]').forEach(b => b.onclick = () => { sortKontr = b.dataset.sortK; oknoKart(); });
    const szuk = o.querySelector('[data-szukaj-kraju]');
    if (szuk) {
      const f = () => {
        if (zakKontr === 'zloza') szukKontr = szuk.value; else szukDost = szuk.value;
        const q = szuk.value.trim().toLowerCase(), w = [...o.querySelectorAll('[data-szukaj]')], nic = o.querySelector('[data-nic-nie-pasuje]');
        w.forEach(x => { x.hidden = !!q && !x.dataset.szukaj.includes(q); });
        if (nic) nic.hidden = !w.length || w.some(x => !x.hidden);
      };
      szuk.oninput = f; f();
      const wycz = o.querySelector('[data-wyczysc-szukanie]'); if (wycz) wycz.onclick = () => { szuk.value = ''; f(); };
    }
    o.querySelectorAll('[data-zloza-kraju]').forEach(b => b.onclick = () => { szukKontr = narod(b.dataset.zlozaKraju).nazwa; surZloz = ''; oknoKart('zloza', undefined, null); });
    o.querySelectorAll('[data-sur-z]').forEach(b => b.onclick = () => { surZloz = b.dataset.surZ; oknoKart(); });
    o.querySelectorAll('[data-sort-z]').forEach(b => b.onclick = () => { sortZloz = b.dataset.sortZ; oknoKart(); });
    o.querySelectorAll('[data-z-kontrakt]').forEach(b => b.onclick = () => { const [od, x] = b.dataset.zKontrakt.split(':'); szukKontr = ''; oknoKart('rynek', x, od); });
    o.querySelectorAll('[data-z-kopalnia]').forEach(b => b.onclick = () => { const [cel, x] = b.dataset.zKopalnia.split(':'); wykonaj({ typ: 'kopalniaZag', cel, s: x }); oknoKart(); });
    o.querySelectorAll('[data-z-moja]').forEach(b => b.onclick = () => { const [typ, x] = b.dataset.zMoja.split(':'); surBudowy[typ] = x; zeZloz = true; oknoBudowy(typ, 'budowa'); });
    const wszB = o.querySelector('#k-wszyscy');
    if (wszB) wszB.onclick = () => oknoKart(undefined, null, null);
    const negB = o.querySelector('#k-negocjuj');
    if (negB) negB.onclick = () => negocjacje(dostKontr, false, true);
    o.querySelectorAll('[data-oferta]').forEach(f => {
      const ile = f.querySelector('[data-ile]'), sel = f.querySelector('[data-tury]'), koszt = f.querySelector('[data-koszt]'), b = f.querySelector('[data-podpisz]');
      const q = () => Math.max(0, Math.round((+ile.value || 0) / mn(surKontr)));   // jednostki gry z ton / kilogramów
      const licz = () => { const c = +sel.selectedOptions[0].dataset.cena; const cz = zakKontr === 'czarny', p = M.kosztPierwszejDostawy(s, ja, f.dataset.oferta, surKontr, q(), c, cz), razem = q() * c * +sel.value * (cz ? 1 : 1 + K.clo);
        koszt.textContent = q() ? (cz ? `${K.czarny.naTure} × ${ilosc(surKontr, q())} na turę: ${kasa(p)}, razem ${kasa(razem)}` : `${ilosc(surKontr, q())}: ${kasa(p)} na turę z cłem ${Math.round(K.clo * 100)}%, razem ${kasa(razem)}`) : ''; const zaDuzo = q() * mn(surKontr) > +ile.max;
        const powod = b.dataset.blok ? (zakKontr === 'czarny' ? `Masz już ${K.czarny.max} umowy przemytu – więcej się nie da.` : `Limit kontraktów pełny (${zwykle.length} z ${limit}). Zwiększa go port, dyplomacja i umowy handlowe.`) : !q() ? 'Wpisz ilość.' : zaDuzo ? `Najwięcej ${ilosc(surKontr, Math.round(+ile.max / mn(surKontr)))} na turę.` : N.skarb < p ? `Za mało pieniędzy: potrzeba ${kasa(p)}, masz ${kasa(N.skarb)}.` : '';
        if (powod) koszt.insertAdjacentHTML('beforeend', `<div class="czerwony">${esc(powod)}</div>`);   // zawsze widać, dlaczego przycisk nie działa
        b.disabled = !!powod; };
      if (b.disabled) b.dataset.blok = '1';
      ile.oninput = sel.onchange = licz; licz();
      b.onclick = () => { wykonaj({ typ: 'kontrakt', od: f.dataset.oferta, s: surKontr, ile: q(), tury: +sel.value, czarny: zakKontr === 'czarny' }); oknoKart(); };
    });
    o.querySelectorAll('[data-wstrzymaj]').forEach(b => b.onclick = () => { wykonaj({ typ: 'wstrzymaj', id: +b.dataset.wstrzymaj }); oknoKart(); });
    o.querySelectorAll('[data-zerwij-k]').forEach(b => b.onclick = () => {
      const k = s.kontrakty.find(x => x.id === +b.dataset.zerwijK); if (!k) return;
      const kara = Math.min(N.skarb, Math.round(K.kara * k.ile * k.cena * 10) / 10), druga = narod(k.dla === ja ? k.od : k.dla).nazwa;
      pytaj(`Zerwać kontrakt (${M.SUROWCE[k.s].nazwa}, ${druga})?\n\nZapłacisz karę ${kasa(kara)}, a relacje spadną o ${K.relacjeZerwania}.`, { tak: 'Zerwij kontrakt', grozne: true, ikona: '📦' }).then(ok => { if (ok) { wykonaj({ typ: 'zerwijKontrakt', id: k.id }); oknoKart(); } });
    });
    const zakazy = x => ((N.eksport || {})[x] || {}).zakaz || [];
    o.querySelectorAll('[data-eksport]').forEach(f => {
      const x = f.dataset.eksport, ile = () => Math.max(0, Math.round((+f.querySelector('[data-ile]').value || 0) / mn(x)));
      f.querySelector('[data-ustaw]').onclick = () => { wykonaj({ typ: 'eksport', s: x, ile: ile(), zakaz: zakazy(x) }); oknoKart(); };
      f.querySelector('[data-zakaz-dodaj]').onchange = e => { if (e.target.value) { wykonaj({ typ: 'eksport', s: x, ile: ile(), zakaz: zakazy(x).concat(e.target.value) }); oknoKart(); } };
    });
    o.querySelectorAll('[data-zakaz-usun]').forEach(b => b.onclick = () => { const [x, y] = b.dataset.zakazUsun.split(':'); wykonaj({ typ: 'eksport', s: x, ile: ((N.eksport || {})[x] || {}).ile || 0, zakaz: zakazy(x).filter(z => z !== y) }); oknoKart(); });
    o.querySelector('#k-sklep').onclick = () => sklep();
  }

  // ---- Sklep → Zbrojenia ----------------------------------------------------------
  // Każda fabryka ma swoją podzakładkę: stan fabryki, lista sprzętu z ceną i zamówieniem (we własnej fabryce albo
  // u sprzedawcy za granicą), oferta sprzedaży dla innych państw. Pod spodem kolejka zamówień.
  const GRUPY_SPRZETU = {
    mysliwiec: 'myśliwce', szturmowy: 'samoloty szturmowe', bombowiec: 'bombowce', dron: 'drony', transportowy: 'samoloty transportowe',
    tankowiec: 'tankowce', awacs: 'samoloty dowodzenia', piechota: 'piechota', czolg: 'czołgi', bwp: 'wozy bojowe', artyleria: 'artyleria',
    rakiety: 'wyrzutnie rakiet', opl: 'obrona przeciwlotnicza', smiglowiec: 'śmigłowce szturmowe', smiglowiecTr: 'śmigłowce transportowe',
    logistyka: 'logistyka', niszczyciel: 'niszczyciele', fregata: 'fregaty', podwodny: 'okręty podwodne', lotniskowiec: 'lotniskowce',
    desantowy: 'okręty desantowe', odstraszanie: 'okręty z rakietami jądrowymi'
  };
  let fabSprzetu = 'koszary';
  const ileZamowienia = {}, sprzedawcaZamowienia = {};   // wpisane w formularzu (zostają po odświeżeniu okna)
  const doplataN = N => M.doplata(N);   // ta sama dopłata, którą dolicza gra: korupcja, poziom trudności, premie, inflacja
  // sprzęt zamówiony przez państwo ja we wszystkich fabrykach świata
  const zamowieniaDla = (s, ja) => Object.entries(s.narody).flatMap(([n, P]) => (P.produkcja || []).filter(z => z.dla === ja).map(z => ({ z, prod: n })));
  // Operacje, do których potrzebny jest dany model sprzętu: działania wojenne (ATAKI) i operacje specjalne (SPECJALNE)
  const opsOtwarte = new Set();
  function operacjeSprzetuHtml(typ) {
    const s = UI.stan, ja = UI.ja, lista = [];
    const dodaj = (A, rodzaj) => {
      if (!A.wym || !A.wym.typy.includes(typ)) return;
      const ma = M.maSprzetu(s, ja, A.wym), inne = A.wym.typy.filter(x => x !== typ).map(x => M.nazwaSprzetu(s, x));
      lista.push(`<li>${A.ikona || ''} <b>${esc(A.nazwa)}</b> <span class="wyciszony">· ${rodzaj}</span> – potrzeba ${A.wym.ile} szt.${inne.length ? ` (liczą się też: ${esc(inne.join(' / '))})` : ''}
        <span class="${ma >= A.wym.ile ? 'zielony' : 'czerwony'}">· masz ${ma}</span></li>`);
    };
    for (const A of Object.values(M.ATAKI)) dodaj(A, 'działanie wojenne (okno wojny)');
    for (const A of Object.values(M.SPECJALNE)) dodaj(A, `operacja specjalna – ${esc((M.RODZAJE_WOJSK[A.rodzaj] || {}).nazwa || A.rodzaj).toLowerCase()} (okno 🎖️ Wojsko)`);
    return lista.length ? `<b>Operacje, do których potrzebny jest ten sprzęt:</b><ul>${lista.join('')}</ul>`
      : '<span class="wyciszony">brak</span>';
  }
  function sprzetHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), Rz = M.ZASADY.zbrojenia;
    if (!M.FABRYKI.includes(fabSprzetu)) fabSprzetu = M.FABRYKI[0];
    const f = fabSprzetu, B = M.BUDYNKI[f], ma = N.bud[f] > 0, poz = M.poziomFabryki(s, ja, f), moc = M.mocProdukcji(s, ja, f);
    const wBud = N.budowy.filter(b => b.typ === f).length, kb = M.kosztBudowy(s, ja, f, 'budowa');
    const nb = (B.max && M.liczbaBudynkow(s, ja, f) + wBud >= M.limitBudynku(s, ja, f)) || N.skarb < kb.pieniadze || Object.entries(kb.sur).some(([x, q]) => N.sur[x] < q);
    const czas = ma ? M.czasProdukcji(s, ja, f) : null, zajete = ma && N.produkcja.some(z => M.SPRZET[z.typ].fab === f);
    const wKolejce = typ => zamowieniaDla(s, ja).reduce((a, { z }) => a + (z.typ === typ ? z.zostalo : 0), 0);
    const pod = M.FABRYKI.map(x => { const n = N.bud[x] || 0, bud = N.budowy.some(b => b.typ === x), prac = n && N.produkcja.some(z => M.SPRZET[z.typ].fab === x);
      return `<button class="fab-kafel ${x === f ? 'aktywna' : ''} ${n ? 'jest' : ''}" data-fab="${x}" aria-pressed="${x === f}">${sym(M.ZNAKI.budynki[x], 26)}<b>${esc(M.BUDYNKI[x].nazwa)}</b><small>${n ? `${n > 1 ? n + ' × ' : ''}poziom ${M.poziomFabryki(s, ja, x)}${prac ? ' · pracuje' : ' · wolna'}` : bud ? 'w budowie' : 'nie masz'}</small></button>`; }).join('');
    const stanFab = ma
      ? `<div class="fab-stan"><div class="wp-cechy"><span>Produkcja <b>${kasa(moc)}</b> na turę</span>${Rz.rabaty[poz] ? `<span>Ceny <b class="zielony">−${Math.round(Rz.rabaty[poz] * 100)}%</b></span>` : ''}<span>Zamówienia <b>${zajete ? `około ${czas} ${tury(czas)}` : 'brak'}</b></span></div>
         ${f === 'koszary' ? '' : `<label class="fab-przelacznik" title="Kupują przy relacjach ${Rz.importRelacje} i lepszych. Pieniądze dostajesz od razu, a zamówienia zajmują twoją fabrykę."><input type="checkbox" data-oferta="${f}" ${(N.oferta || {})[f] ? 'checked' : ''}> <span>Sprzedawaj za granicę <b class="zielony">+${Math.round((Rz.import - 1) * 100)}% ceny</b></span></label>`}</div>`
      : `<div class="fab-stan"><b>${esc(B.nazwa)}: nie masz tej fabryki</b>${wBud ? '<span class="zloty">W budowie</span>' : `<span class="fab-koszt">${kosztHtml(kb, N)} · ${kb.tury} ${tury(kb.tury)}</span><button class="glowny" data-buduj="${f}:budowa" ${nb ? 'disabled' : ''}>Zbuduj</button>`}</div>`;
    const wiersze = Object.entries(M.SPRZET).filter(([, S]) => S.fab === f).map(([typ, S]) => {
      // własna fabryka buduje tylko sprzęt, na który państwo ma technologię; inny – tylko import
      const tech = M.wymaganaTechnologia(typ), zna = M.znaTechnologie(s, ja, typ), wl = ma && zna;
      const sprz = wl ? [] : M.sprzedawcy(s, ja, typ).sort((a, b) => M.cenaSprzetu(s, ja, typ, a) - M.cenaSprzetu(s, ja, typ, b));
      if (!wl && !sprz.includes(sprzedawcaZamowienia[typ])) sprzedawcaZamowienia[typ] = sprz[0];
      const od = wl ? null : sprzedawcaZamowienia[typ];
      const cena = wl || od ? M.cenaSprzetu(s, ja, typ, od) * doplataN(N) : null;
      const q = wKolejce(typ), ile = ileZamowienia[typ] || (S.piechota ? 50 : 1);
      const zamowienie = S.piechota && !ma ? '<span class="wyciszony">potrzebne koszary</span>'
        : !wl && !sprz.length ? `<span class="wyciszony">${ma && !zna ? 'za niska technologia wojska, brak eksportera' : 'brak eksportera'}</span>`
        : `<div class="fab-zamow">${wl ? '' : `<select data-od="${typ}" aria-label="Sprzedawca">${sprz.map(x => `<option value="${x}" ${x === od ? 'selected' : ''}>${esc(narod(x).nazwa)} · ${kasa(M.cenaSprzetu(s, ja, typ, x) * doplataN(N))} · ${M.czasProdukcji(s, x, f, S.cena * ile)} ${tury(M.czasProdukcji(s, x, f, S.cena * ile))}</option>`).join('')}</select>`}
            <span class="fab-ile"><button data-krok-ile="${typ}:-1" aria-label="Mniej">−</button><input type="number" min="1" step="1" value="${ile}" data-ile="${typ}" aria-label="${S.piechota ? 'Tysiące żołnierzy' : 'Sztuki'}"><button data-krok-ile="${typ}:1" aria-label="Więcej">+</button></span>
            <button class="glowny" data-zamow="${typ}">Zamów <small>${kasa((M.kosztZamowienia(s, ja, typ, ile, od || ja) || { pieniadze: cena * ile }).pieniadze)}</small></button>
            <div class="opis">${S.piechota ? 'tysiące żołnierzy' : 'sztuki'}${Object.entries((M.kosztZamowienia(s, ja, typ, ile, od || ja) || { sur: M.surowceZamowienia(typ, S.cena * ile) }).sur).map(([x, w]) => ` · ${surowiec(x)} ${ilosc(x, w)}`).join('')}${WO.zamiennikHtml(typ, ile, od)}${wl ? ` · za około ${M.czasProdukcji(s, ja, f, S.cena * ile)} ${tury(M.czasProdukcji(s, ja, f, S.cena * ile))}` : ''}</div></div>`;
      return `<tr><td><div class="nazwa-dane">${GM.znak('sprzet', typ, 26)} <b>${esc(M.nazwaSprzetu(s, typ))}</b> <span class="wyciszony">· ${esc(GRUPY_SPRZETU[S.grupa] || S.grupa)}</span>${przyciskDanych('sprzet:' + typ)}</div>${tech ? `<div class="opis ${zna ? 'zielony' : 'czerwony'}">wymaga technologii wojska: ${esc(M.fmtTw(tech))} (masz ${esc(M.fmtTw(M.techWojska(N)))})${zna ? '' : (ma ? ' – twoja fabryka go nie zbuduje, zostaje import' : ' – tylko import')}</div>` : ''}</td>
        <td style="white-space:nowrap"><b>${S.piechota ? stanDzialu(N, 'wojsko', true) : M.ileSprzetu(N, typ)}</b>${q ? `<div class="opis">+${q} w produkcji</div>` : ''}</td>
        <td style="white-space:nowrap" title="Siła jednej sztuki (1 = tysiąc żołnierzy piechoty)">${M.liczba(S.moc, 2)}${S.ropa ? `<div class="opis">${surowiec('ropa')} ${ilosc('ropa', S.ropa)}/turę</div>` : ''}</td>
        <td style="white-space:nowrap">${cena === null ? '–' : kasa(cena)}<div class="opis">${S.piechota ? 'za 1000 żołnierzy' : 'za sztukę'}</div></td>
        <td class="akcje">${zamowienie}</td></tr>`;
    }).join('');
    // kolejka: moje zamówienia (u mnie i za granicą) oraz cudze zamówienia w moich fabrykach
    const moje = zamowieniaDla(s, ja), obce = N.produkcja.filter(z => z.dla !== ja);
    const kolejka = moje.length || obce.length ? `<h3 class="sekcja">Zamówienia w produkcji</h3><table class="tabela"><thead><tr><th>Sprzęt</th><th>Zostało</th><th>Gdzie</th><th></th></tr></thead><tbody>
      ${moje.map(({ z, prod }) => `<tr><td>${GM.znak('sprzet', z.typ, 20)} <b>${esc(M.nazwaSprzetu(s, z.typ))}</b></td><td>${z.zostalo} z ${z.ile}${M.SPRZET[z.typ].piechota ? ' tys.' : ''}</td>
        <td>${prod === ja ? 'twoja fabryka' : esc(narod(prod).nazwa)} <span class="wyciszony">· ${esc(M.BUDYNKI[M.SPRZET[z.typ].fab].nazwa.toLowerCase())}</span></td>
        <td class="akcje">${prod === ja ? `<button class="maly" data-anuluj="${z.id}" title="Wraca połowa ceny niewyprodukowanych sztuk">Anuluj <small>zwrot ${kasa(z.zostalo * M.cenaSprzetu(s, ja, z.typ) * 0.5)}</small></button>` : '<span class="wyciszony">opłacone</span>'}</td></tr>`).join('')}
      ${obce.map(z => `<tr><td>${GM.znak('sprzet', z.typ, 20)} <b>${esc(M.nazwaSprzetu(s, z.typ))}</b> <span class="wyciszony">dla: ${esc(narod(z.dla).nazwa)}</span></td><td>${z.zostalo} z ${z.ile}</td><td>twoja fabryka <span class="wyciszony">· zamówienie z zagranicy</span></td><td class="wyciszony">opłacone</td></tr>`).join('')}
      </tbody></table>` : '';
    // mobilizacja (podzakładka Koszary): siła zależy od poziomu kolei, bez kolei – nie ma mobilizacji
    const kosztMob = M.kosztMobilizacji(s, ja);
    const mob = f === 'koszary' ? `<div class="fab-stan"><div><b>🪖 Mobilizacja</b> ${temat('kolej')}<small>siła wojska ×${M.liczba(M.premiaMobilizacji(N), 2)} do końca tej tury</small></div><span class="fab-koszt">${Object.keys(kosztMob.sur).length ? kosztHtml(kosztMob, N) : 'za darmo'}</span><button id="s-mob" ${!N.kolej || N.mob === s.runda || Object.entries(kosztMob.sur).some(([x, q]) => N.sur[x] < q) ? 'disabled' : ''}>${N.mob === s.runda ? 'Trwa' : 'Ogłoś'}</button>
          ${N.kolej ? '' : '<small class="czerwony">Bez kolei nie ma mobilizacji. Odbuduj ją: Sklep → Kolej.</small>'}</div>` : '';
    const RG = M.ZASADY.gospodarkaWojenna, zaGw = N.gwOd === undefined ? 0 : Math.max(0, N.gwOd + RG.tury - s.runda);
    const start = M.armiaNaStart(s, ja) ? `<div class="wp-cechy"><span>🎖️ Tania armia na start: ceny <b class="zielony">−${Math.round(M.ZASADY.startArmii.cena * 100)}%</b>, fabryki broni <b class="zielony">+${Math.round(M.ZASADY.startArmii.produkcja * 100)}%</b>, jeszcze ${M.ZASADY.startArmii.tury - s.runda + 1} ${tury(M.ZASADY.startArmii.tury - s.runda + 1)}</span></div>` : '';
    const gw = `<div class="fab-stan"><div><b>⚙️ Gospodarka ${N.gw ? 'wojenna' : 'pokojowa'}</b> ${temat('gospodarkaWojenna')}<small>Wojenna: fabryki broni <span class="zielony">+${Math.round(RG.produkcja * 100)}%</span>, sprzęt <span class="zielony">−${Math.round(RG.rabat * 100)}%</span>, firmy <span class="czerwony">−${Math.round(RG.firmy * 100)}%</span>, poparcie <span class="czerwony">−${M.liczba(-RG.poparcie * 5, 1)}%</span></small>${zaGw ? `<small>zmiana możliwa za ${zaGw} ${tury(zaGw)}</small>` : ''}</div><button class="${N.gw ? '' : 'glowny'}" id="s-gw" ${zaGw ? 'disabled' : ''}>${N.gw ? 'Wróć do pokojowej' : 'Włącz wojenną'}</button></div>`;
    return `<h3 class="sekcja">🔫 Fabryki i zamówienia ${temat('sprzet', 'Zamawianie sprzętu')}</h3>${start}${gw}<div class="fab-wybor">${pod}</div>${stanFab}${mob}
      <table class="tabela"><thead><tr><th>Sprzęt</th><th>Masz</th><th>Siła</th><th>Cena</th><th>Zamówienie</th></tr></thead><tbody>${wiersze}</tbody></table>
      ${kolejka}`;
  }

  // ---- Sklep → Zbrojenia: fortyfikacje stawiane na mapie ----
  function zbrojeniaHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY.umocnienia;
    const wiersze = Object.entries(M.UMOCNIENIA).map(([r, U]) => {
      const k = { pieniadze: Math.round(U.koszt * doplataN(N) * 100) / 100, sur: U.sur };
      const nie = N.skarb < k.pieniadze || Object.entries(k.sur).some(([x, q]) => N.sur[x] < q);
      return `<tr><td><div class="nazwa-dane">${sym([M.ZNAKI.umocnienia[r], '#f5c542'])} <b>${esc(U.nazwa)}</b>${U.opis.includes(';') ? przyciskDanych('umocnienie:' + r) : ''}</div></td>
        <td style="white-space:nowrap"><b class="zielony">+${Math.round(U.obrona * 100)}%</b> obrony</td><td style="white-space:nowrap">${U.tury} ${tury(U.tury)}</td>
        <td>${kosztHtml(k, N)}</td><td class="akcje"><button class="maly glowny" data-umocnij="${r}" ${nie ? 'disabled' : ''}>Postaw na mapie</button></td></tr>`;
    }).join('');
    // moje fortyfikacje według terytoriów
    const moje = (s.umocnienia || []).filter(u => u.kto === ja), wg = {};
    for (const u of moje) (wg[u.t] = wg[u.t] || []).push(u);
    const dzialaja = new Set(M.wrogowie(s, ja).flatMap(x => M.umocnieniaNaFroncie(s, ja, x).map(u => u.id)));
    const lista = Object.entries(wg).map(([t, l]) => `<tr><td><b>${esc(M.nazwaT(s, t))}</b>${s.t[t].w !== ja ? ' <span class="czerwony">(ziemia wroga)</span>' : ''}</td>
      <td>${l.map(u => `<span title="${esc(M.UMOCNIENIA[u.typ].nazwa)}${u.za > 0 ? ' – w budowie' : dzialaja.has(u.id) ? ' – działa na froncie' : ''}" class="${u.za > 0 ? 'wyciszony' : dzialaja.has(u.id) ? 'zielony' : ''}">${sym([M.ZNAKI.umocnienia[u.typ], u.za > 0 ? '#9aa4b8' : '#f5c542'], 16)}</span>`).join(' ')}</td>
      <td>${l.length} / ${R.naTerytorium}</td></tr>`).join('');
    const fronty = M.wrogowie(s, ja).map(x => `<div>⚔ ${esc(narod(x).nazwa)}: twoje fortyfikacje <b class="zielony">+${Math.round(M.bonusUmocnien(s, ja, x) * 100)}%</b> obrony · wroga <b class="czerwony">+${Math.round(M.bonusUmocnien(s, x, ja) * 100)}%</b></div>`).join('');
    return `<h3 class="sekcja" id="s-fort">🧱 Fortyfikacje ${temat('fortyfikacje')}</h3>${fronty ? `<div class="szansa">${fronty}</div>` : ''}
      <table class="tabela"><thead><tr><th>Fortyfikacja</th><th>Obrona</th><th>Budowa</th><th>Koszt</th><th></th></tr></thead><tbody>${wiersze}</tbody></table>
      ${lista ? `<h3 class="sekcja">Twoje fortyfikacje</h3><table class="tabela"><thead><tr><th>Terytorium</th><th>Fortyfikacje</th><th>Limit</th></tr></thead><tbody>${lista}</tbody></table>` : ''}<h3 class="sekcja">${GM.znak('bronie', 'atom', 20)} Broń jądrowa</h3>${atomHtml()}`;
  }

  // Sklep → Zbrojenia: głowice jądrowe (z elektrowni atomowej) i stan elektrowni atomowych
  function atomHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), A = M.ZASADY.atom, G = A.glowica, w = N.glowiceW || [];
    const k = M.kosztGlowicy(s, ja), bl = M.bladGlowicy(s, ja), nie = !!bl || N.skarb < k.pieniadze || Object.entries(k.sur).some(([x, q]) => N.sur[x] < q);
    const el = N.obiekty.filter(o => o.typ === 'atomowa'), ob = Math.round(M.ZASADY.glowicaObrona * 100);
    return `<div class="szansa"><b>${GM.znak('bronie', 'atom')} Głowice jądrowe</b> ${temat('atom')}: masz <b>${N.glowice || 0}</b> z ${G.max}${w.length ? ` <span class="wyciszony">(+${w.length} w produkcji – gotowe za ${w.join(', ')} ${tury(Math.max(...w))})</span>` : ''}${N.glowice ? ` · obrona <b class="zielony">+${(N.glowice || 0) * ob}%</b>` : ''}
      <div class="koszt-z-przyciskiem"><button class="maly glowny" id="z-glowica" ${nie ? 'disabled' : ''}>${GM.znak('bronie', 'atom', 16)} Zbuduj głowicę</button>${kosztBlok('Głowica', kosztHtml(k, N), `gotowa za ${k.tury} ${tury(k.tury)}${k.mat ? ' · z materiału z elektrowni' : ''}`)}${bl ? ` <span class="czerwony">${esc(bl)}</span>` : ''}</div>
      ${el.length ? `<div class="opis" style="margin-top:4px">Elektrownie atomowe: ${el.map(o => `poziom ${o.poz || 1}${o.stoi ? ' (stoi – brak pracowników)' : ''}`).join(', ')} · uran ${ilosc('uran', Math.round(M.uranAtomu(N) * 10) / 10)} na turę${N.sur.uran < 1 ? ' – <span class="czerwony">brak uranu, elektrownie stoją</span>' : ''} <button class="maly" data-idz-atom>Tryby pracy i bezpieczeństwo</button></div>` : ''}</div>`;
  }

  // przyciski zakładek Sprzęt wojskowy i Zbrojenia
  function obsluzSprzet(o) {
    o.querySelectorAll('[data-fab]').forEach(b => b.onclick = () => { fabSprzetu = b.dataset.fab; sklep('sprzet'); });
    o.querySelectorAll('[data-ops-sprzet]').forEach(b => b.onclick = () => { const x = b.dataset.opsSprzet; if (opsOtwarte.has(x)) opsOtwarte.delete(x); else opsOtwarte.add(x); sklep('sprzet'); });
    o.querySelectorAll('[data-ile]').forEach(i => i.onchange = () => { ileZamowienia[i.dataset.ile] = Math.max(1, Math.floor(+i.value || 1)); sklep('sprzet'); });
    o.querySelectorAll('[data-krok-ile]').forEach(b => b.onclick = () => { const [t, d] = b.dataset.krokIle.split(':'), k = M.SPRZET[t].piechota ? 10 : 1; ileZamowienia[t] = Math.max(1, (ileZamowienia[t] || (M.SPRZET[t].piechota ? 50 : 1)) + d * k); sklep('sprzet'); });
    o.querySelectorAll('[data-od]').forEach(x => x.onchange = () => { sprzedawcaZamowienia[x.dataset.od] = x.value; sklep('sprzet'); });
    o.querySelectorAll('[data-zamow]').forEach(b => b.onclick = () => {
      const typ = b.dataset.zamow, pole = o.querySelector(`[data-ile="${typ}"]`), wyb = o.querySelector(`[data-od="${typ}"]`);
      const ile = Math.max(1, Math.floor(+(pole && pole.value) || 1));
      ileZamowienia[typ] = ile;
      wykonaj(Object.assign({ typ: 'zamow', sprzet: typ, ile }, wyb ? { od: wyb.value } : {}));
      sklep('sprzet');
    });
    o.querySelectorAll('[data-anuluj]').forEach(b => b.onclick = () => { wykonaj({ typ: 'anulujZamowienie', id: +b.dataset.anuluj }); sklep('sprzet'); });
    o.querySelectorAll('[data-oferta]').forEach(c => c.onchange = () => { wykonaj({ typ: 'ofertaBroni', fab: c.dataset.oferta, wl: c.checked }); sklep('sprzet'); });
    const zG = o.querySelector('#z-glowica');
    const ia = o.querySelector('[data-idz-atom]'); if (ia) ia.onclick = () => WO.gospodarka('atom');
    if (zG) zG.onclick = () => { wykonaj({ typ: 'glowica' }); sklep('zbrojenia'); };
    o.querySelectorAll('[data-umocnij]').forEach(b => b.onclick = () => { UI.umocnij = b.dataset.umocnij; UI.umStart = null; zamknijOkno(); renderuj(); komunikat('Kliknij na mapie miejsce fortyfikacji. „Gotowe” na pasku u góry kończy stawianie.', '', 5000); });
  }

  // ---- Sklep ------------------------------------------------------------------------
  // ---- Sklep → Państwo: jak rośnie każdy dział, cel stabilności, śledztwa (afery i obce siatki) ----
  function dzialyKrajuHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), cs = M.celStabilnosci(s, ja), krokS = M.DZIALY.stabilnosc.jedn.krok;
    const wiersze = Object.entries(M.DZIALY).map(([k, D]) => `<tr><td>${ikona(k)} <b>${esc(D.nazwa)}</b></td>
      <td style="white-space:nowrap">${pasek(k, N.d[k])} <b class="${zlyStan(k, N.d[k]) ? 'czerwony' : ''}">${stanDzialu(N, k)}</b></td>
      <td>${D.rekrutacja ? `<button class="maly" data-zak-idz="sprzet">${sym(M.ZNAKI.budynki.koszary, 15)} Rekrutacja w koszarach →</button>` : ''}</td></tr>`).join('');
    const sklad = cs.skladniki.map(x => `<div>${esc(x.opis)}: <b class="${x.v >= 0 ? 'zielony' : 'czerwony'}">${x.v >= 0 ? '+' : '−'}${M.liczba(Math.abs(x.v) * krokS, 1)}%</b></div>`).join('');
    const teraz = N.d.stabilnosc + ((N.ul || {}).stabilnosc || 0);
    // sprzęt w sztukach: czołgi, samoloty, okręty (z rozbiciem na typy i tym, co jest w produkcji)
    const wKol = zamowieniaDla(s, ja), grupaSprzetu = (nazwa, ikonka, f) => {
      const typy = Object.keys(M.SPRZET).filter(t => f(M.SPRZET[t])), ile = typy.reduce((a, t) => a + M.ileSprzetu(N, t), 0);
      const prod = wKol.reduce((a, { z }) => a + (typy.includes(z.typ) ? z.zostalo : 0), 0);
      const lista = typy.filter(t => M.ileSprzetu(N, t)).map(t => `<span class="sprzet-szt">${GM.znak('sprzet', t, 18)}${M.ileSprzetu(N, t)}× ${esc(M.nazwaSprzetu(s, t))}</span>`).join(' ');
      return `<div class="sprzet-licznik"><div class="ile">${ikonka} ${nazwa}: <b>${M.liczba(ile)}</b>${prod ? ` <span class="wyciszony">(+${prod} w produkcji)</span>` : ''}</div><div class="opis">${lista || 'brak'}</div></div>`;
    };
    const sprzetLicz = grupaSprzetu('Czołgi', GM.znak('sprzet', 'abrams', 22), S => S.grupa === 'czolg') + grupaSprzetu('Samoloty', GM.znak('rodzaje', 'lotnictwo', 22), S => S.kat === 'lotnictwo') + grupaSprzetu('Okręty', GM.znak('rodzaje', 'flota', 22), S => S.kat === 'flota');
    return `<div class="rzad" style="margin-bottom:8px">${temat('dzialy', 'Działy')} ${temat('podatki', 'Podatki')}</div><h3 class="sekcja">🏛️ Działy</h3><table class="tabela"><thead><tr><th>Dział</th><th>Stan</th><th></th></tr></thead><tbody>${wiersze}</tbody></table>
      ${naukaHtml()}
      <h3 class="sekcja">🎖️ Sprzęt wojskowy</h3><div class="szansa"><div class="sprzet-liczniki">${sprzetLicz}</div></div>
      <h3 class="sekcja">⚖️ Poparcie ${temat('stabilnosc')}</h3><div class="szansa">Teraz <b>${esc(M.fmtDzial('stabilnosc', teraz))}</b> → dąży do <b>${esc(M.fmtDzial('stabilnosc', cs.cel))}</b>
        <div class="opis" style="margin-top:4px">${sklad || 'brak czynników'}</div></div>
      ${sledztwaHtml()}`;
  }
  // Sklep → Państwo: naukowcy (limit z laboratoriów), technologia wojska i dofinansowanie uczelni i szkół
  function naukaHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), RN = M.ZASADY.nauka, krok = M.DZIALY.technologia.jedn.krok;
    const lim = M.limitNaukowcow(N), lab = M.mocBudynkow(s, ja, 'laboratorium'), pk = M.pakiet(s, ja), szkoly = ['liceum', 'uczelnia', 'centrum', 'akademia', 'szkolaKW'].some(t => N.bud[t] > 0);
    const pakiety = Object.entries(RN.pakiety).map(([r, P]) => { const k = Math.round(P.koszt * doplataN(N) * 100) / 100;
      return `<button class="maly" data-pakiet="${r}" ${N.skarb < k ? 'disabled' : ''} title="Przez ${RN.tury} tury licea, uczelnie, centra badawcze i szkoły wywiadu kształcą o ${Math.round(P.premia * 100)}% więcej">${esc(P.nazwa)}: +${Math.round(P.premia * 100)}% · ${kasa(k)}</button>`; }).join(' ');
    return `<h3 class="sekcja">🔬 Nauka i technologia ${temat('nauka')}</h3><div class="szansa">
      <div>Naukowcy: <b>${M.fmtStan(s, ja, 'technologia')}</b> z limitu <b class="${M.poziomy(N).technologia >= lim - 1e-9 ? 'czerwony' : ''}">${M.fmtDzial('technologia', lim)}</b></div>
      <div>Technologia wojska: <b>${M.fmtTw(M.techWojska(N))}</b> <span class="wyciszony">– ${lab ? `+${M.liczba(RN.tw * lab, 2)} na turę za ${ilosc('kobalt', RN.kobalt * lab)} kobaltu` : 'nie masz laboratorium (Sklep → Buduj)'}</span></div>
      <div class="rzad" style="margin-top:6px">🎓 Dofinansowanie uczelni i szkół na ${RN.tury} tury (wszystkie budynki szkolące): ${pk ? `<b class="zielony">trwa – ${esc(RN.pakiety[pk.r].nazwa.toLowerCase())}, do tury ${pk.do}</b>` : szkoly ? pakiety : '<span class="wyciszony">nie masz uczelni, centrum badawczego ani szkoły wywiadu</span>'}</div></div>`;
  }
  function sledztwaHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY.sledztwo, lim = M.limitSledztw(s, ja);
    return `<h3 class="sekcja">🔍 Śledztwa ${temat('sledztwa')}</h3><div class="szansa">
      <div>Ukryte w budynkach: afery <b>${N.d.korupcja}</b>, obce siatki <b>${N.d.wplywy}</b> · koszt <b>${kasa(M.kosztSledztwa(s, ja))}</b> · szansa na każdą sprawę ok. <b>${Math.round(M.szansaSledztwa(s, ja, null) * 100)}%</b> · w tej turze <b>${N.sled || 0} / ${lim}</b></div>
      <div class="rzad" style="margin-top:8px"><select id="s-miasto">${M.miasta(s, ja).map(m => `<option value="${m.id}">${esc(m.n)} (${N.obiekty.filter(o => o.m === m.id).length} bud.)</option>`).join('')}</select><button class="maly glowny" id="s-sledztwo-m" ${(N.sled || 0) >= lim || N.skarb < M.kosztSledztwa(s, ja) ? 'disabled' : ''}>🔍 Śledztwo w tym mieście</button><button class="maly" id="s-sledztwo" ${(N.sled || 0) >= lim ? 'disabled' : ''}>Wskaż na mapie</button></div>
      ${sprawyHtml() || '<div class="opis" style="margin-top:6px">Na razie nic nie wykryto.</div>'}</div>`;
  }

  // wybory do operacji tajnej (wersja 18): pola z data-p trafiają do akcji
  function wyborOperacji(r, cel) {
    const s = UI.stan, ja = UI.ja, O = M.OPERACJE[r], C = narod(cel);
    if (!C) return '';
    const sel = (p, opcje, etykieta) => `<div class="rzad" style="margin-top:4px"><small>${etykieta}</small><select data-p="${p}">${opcje}</select></div>`;
    const miasta = M.miasta(s, cel).map(m => `<option value="${m.id}">${esc(m.n)}</option>`).join('');
    if (r === 'sabotaz') {
      const znane = M.znaneBudynki(s, ja, cel).flatMap(R => (R.d.lista || []).map(x => ({ x, r: R.r }))), byly = new Set();
      const opcje = znane.filter(({ x }) => { const k = x.typ + x.p; if (byly.has(k)) return false; byly.add(k); return true; })
        .map(({ x, r: tura }) => `<option value='${esc(JSON.stringify({ typ: x.typ, p: x.p }))}'>${esc(M.BUDYNKI[x.typ].nazwa)} · poz. ${x.poz}${x.m && M.miasto(s, x.m) ? ' · ' + esc(M.miasto(s, x.m).n) : ''} (tura ${tura})</option>`).join('');
      return sel('obiekt', `<option value="">losowy albo w mieście ↓</option>${opcje}`, 'Znany budynek:')
        + `<div class="rzad" style="margin-top:4px"><small>albo w mieście:</small><select data-p="miasto"><option value="">dowolnym</option>${miasta}</select><select data-p="bud"><option value="">każdy rodzaj</option>${Object.entries(M.BUDYNKI).map(([t, B]) => `<option value="${t}">${esc(B.nazwa)}</option>`).join('')}</select></div>`;
    }
    if (O.wybor === 'co') return sel('co', '<option value="">elektrownia, a gdy jej nie ma – kolej</option><option value="elektrownia">elektrownia</option><option value="kolej">kolej</option>', 'Cel:');
    if (O.wybor === 'miasto') return sel('miasto', `<option value="">miasto z największą liczbą firm</option>${miasta}`, 'Miasto:');
    if (O.wybor === 's') return sel('s', `<option value="">najcenniejszy zapas</option>${Object.entries(M.SUROWCE).filter(([x]) => M.jestSurowiec(UI.stan, x)).map(([x, S]) => `<option value="${x}">${esc(S.nazwa)}</option>`).join('')}`, 'Surowiec:');
    if (O.wybor === 'wobec') return sel('wobec', `<option value="">jego najbliższy przyjaciel</option>${zywi(ja).filter(x => x !== cel).map(x => `<option value="${x}">${esc(narod(x).nazwa)}</option>`).join('')}`, 'Poróżnij z:');
    if (O.wybor === 'sprzet') {
      const R = M.raport(s, ja, cel, 'wojsko'), typy = R ? Object.keys(R.d.sprzet || {}).filter(t => M.SPRZET[t] && !M.SPRZET[t].piechota) : [];
      return sel('sprzet', `<option value="">najcenniejszy sprzęt</option>${typy.map(t => `<option value="${t}">${esc(M.nazwaSprzetu(s, t))}</option>`).join('')}`, R ? 'Sprzęt:' : 'Sprzęt (bez zwiadu wojska – na ślepo):');
    }
    return '';
  }

  // ---- treść okien „📄 Dane” ----
  const dWiersz = (a, b) => `<div class="dane-wiersz"><span>${a}</span><b>${b}</b></div>`;
  const dSekcja = (tytul, html) => html ? `<section class="dane-sekcja"><h3>${tytul}</h3>${html}</section>` : '';
  // szczegóły trwającego kryzysu światowego: skutek, czas i to, co znaczy dla mojego państwa
  function daneKryzysu() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), K = M.kryzys(s);
    if (!K) return;
    const typ = s.kryzys.typ, zuz = M.zuzycie(s, ja).razem, wyd = M.wydobycie(s, ja), zost = s.kryzys.do - s.runda + 1;
    const sur = typ === 'kryzysNaftowy' ? ['ropa', 'gaz'] : typ === 'zator' ? M.CIESNINY[K.c].sur : typ === 'krachZlota' ? ['zloto'] : [];
    const moje = s.kontrakty.filter(k => k.dla === ja && sur.includes(k.s));
    const procent = typ === 'recesja' ? 15 : typ === 'pandemia' ? 10 : 0, netto = M.podatki(s, ja).netto;
    pokazDane(`🌍 ${esc(K.nazwa)}`,
      dSekcja('Co się dzieje', `<p>${esc(K.opis.charAt(0).toUpperCase() + K.opis.slice(1))}.</p>` + (K.c ? dWiersz('Cieśnina', esc(M.CIESNINY[K.c].nazwa)) : '') + dWiersz('Kogo dotyczy', 'wszystkich państw') + dWiersz('Potrwa jeszcze', `${zost} ${tury(zost)}`))
      + dSekcja('Co to znaczy dla ciebie', (procent ? dWiersz('Podatki teraz', `${kasa(netto)} <span class="czerwony">(−${procent}%)</span>`) : '')
        + (sur.length && typ !== 'krachZlota' ? `<table class="tabela"><thead><tr><th>Surowiec</th><th>Zapas</th><th>Zużycie / turę</th><th>Wydobycie</th><th>Twoje kontrakty</th></tr></thead><tbody>${sur.map(x => { const kk = moje.filter(k => k.s === x); return `<tr><td>${surowiec(x)} ${esc(M.SUROWCE[x].nazwa)}</td><td>${ilosc(x, N.sur[x])}</td><td>${ilosc(x, zuz[x] || 0)}</td><td>${ilosc(x, wyd[x] || 0)}</td><td>${kk.length ? kk.map(k => `${ilosc(x, k.ile)} (${esc(narod(k.od).nazwa)})`).join('<br>') : '–'}</td></tr>`; }).join('')}</tbody></table><p class="opis">${typ === 'zator' ? 'Drożej i dłużej idą dostawy, które płyną tą cieśniną. Dostawy koleją jadą bez zmian.' : 'Ceny w kontraktach podpisanych wcześniej się nie zmieniają – drożeją tylko nowe.'}</p>` : '')
        + (typ === 'krachZlota' ? dWiersz('Złoto w magazynie', ilosc('zloto', N.sur.zloto)) + dWiersz('Złoto w banku', ilosc('zloto', N.bank.ile)) + dWiersz('Cena sprzedaży', '<span class="czerwony">o 30% niższa</span>') : ''))
      + `<div class="rzad">${temat('wydarzenia', 'Wydarzenia losowe')}</div>`);
  }
  function otworzDane(klucz) {
    const [rodzaj, id, cel] = klucz.split(':'), s = UI.stan, ja = UI.ja;
    if (rodzaj === 'temat' && OPISY[id]) { pokazDane(`${OPISY[id].i} ${esc(OPISY[id].t)}`, OPISY[id].h()); return; }
    const N = s && ja && narod(ja);
    if (!N) return;
    if (rodzaj === 'kryzys') { daneKryzysu(); return; }
    if (rodzaj === 'budynek' && M.BUDYNKI[id]) {
      const B = M.BUDYNKI[id], maks = M.maxPoziomBudynku(), P = M.ZASADY.rozbudowa.poziomy, gm = window.GRAFIKI_MIAST && window.GRAFIKI_MIAST.budynki[id];
      const sb = B.wybor ? surBudowy[id] : undefined, kb = M.kosztBudowy(s, ja, id, 'budowa', sb), kk = M.kosztBudowy(s, ja, id, 'kupno', sb);
      const g = M.gdzie(id), prac = B.wybor ? M.pracownicyBudowy(s, ja, id, sb || 'wegiel') : M.pracownicy(id), atom = M.blokadaAtomu(s, ja, id), ile = M.liczbaBudynkow(s, ja, id), wBud = N.budowy.filter(b => b.typ === id).length;
      const gdzie = g === 'miasto' ? (id === 'port' ? 'w mieście nad morzem (zajmuje miejsce w mieście)' : 'w mieście (zajmuje miejsce w mieście)') : g === 'poza' ? (B.brzeg ? `na wybrzeżu, do ${M.ZASADY.miasta.dojazd}° od swojego miasta nad morzem` : `poza miastem, do ${M.ZASADY.miasta.dojazd}° od swojego miasta`) : g === 'oboz' ? 'obóz poza miastami' : `do wyboru: w mieście (zajmuje miejsce) albo poza miastem (do ${M.ZASADY.miasta.dojazd}°)`;
      const zloza = B.wybor ? `<table class="tabela"><thead><tr><th>Surowiec</th><th>Złoże</th><th>Wydobycie na turę (przy 100%)</th><th>Pracownicy</th><th>Cena kopalni</th></tr></thead><tbody>${M.KOPALINY.map(x => [x, M.SUROWCE[x]]).map(([x, S]) => { const w = Math.round((id === 'szyb' ? M.wydobycieSzybu(x) : S.wydobycie) * M.mnoznikZloza(s, ja, x) * 100) / 100;
        return `<tr><td>${surowiec(x)} ${esc(S.nazwa)}</td><td>${esc(M.nazwaZloza(s, ja, x))}</td><td>+${ilosc(x, w)}</td><td>${M.pracownicyBudowy(s, ja, id, x)} tys.</td><td>${Math.round(M.ZASADY.zloza.cenaKopalni[M.stopienZloza(s, ja, x)] * 100)}%</td></tr>`; }).join('')}</tbody></table>` : '';
      pokazDane(`${sym(M.znakBudynku({ typ: id }), 26)} ${esc(B.nazwa)}`, `<div class="dane-gora">${gm ? `<img class="dane-obraz" src="${gm.dzien}" alt="">` : ''}<div>
        ${dSekcja('Co daje', `<p>${esc(B.opis)}</p>`)}
        ${dSekcja('Budowa', dWiersz('Budowa od zera', `${kosztHtml(kb, N)} · ${kb.tury} ${tury(kb.tury)}`) + dWiersz('Odkup od inwestorów', kk ? `${kosztHtml(kk, N)} · 1 turę` : 'nie ma') + (B.wzrost ? dWiersz('Każdy kolejny', `droższy o ${Math.round(B.wzrost * 100)}%`) : '') + (atom ? dWiersz('Przeszkoda', `<span class="czerwony">${esc(atom)}</span>`) : ''))}
        ${dSekcja('Gdzie i kto pracuje', dWiersz('Stoi', gdzie) + dWiersz('Pracownicy', prac ? `${prac} tys. mieszkańców swojego miasta` : 'nie zatrudnia mieszkańców') + (B.minMiasto ? dWiersz('Miasto', `od poziomu ${B.minMiasto}`) : '') + (B.max ? dWiersz('Limit', `najwyżej ${B.max} w państwie`) : '') + (M.ZASADY.finanse.prad.bierze[id] ? dWiersz('Prąd', `${M.liczba(M.ZASADY.finanse.prad.bierze[id], 2)} GW na poziomie 1`) : '') + (B.maxMiasto ? dWiersz('Limit w mieście', `najwyżej ${B.maxMiasto}`) : '') + dWiersz('Masz', `${ile}${wBud ? ` (+${wBud} w budowie)` : ''}`))}
        </div></div>
        ${dSekcja('Poziomy', `<table class="tabela"><thead><tr><th>Poziom</th><th>Co daje</th><th>Zyski</th><th>Wartość (cena)</th></tr></thead><tbody>${Array.from({ length: maks }, (_, i) => i + 1).map(p => `<tr><td><b>${p}</b></td><td>${esc(M.efektBudynku(id, p))}</td><td class="zielony">${Math.round(M.ZASADY.rozbudowa.zyski[p] * 100)}%</td><td>${Math.round(P[p] * 100)}%</td></tr>`).join('')}</tbody></table><p class="opis">Nowy budynek to poziom 1. Rozbudujesz go w Sklepie (Moje budynki) albo na karcie budynku w widoku miasta.</p>`)}
        ${dSekcja('Złoża (wydajność kopalni)', zloza)}`);
    } else if (rodzaj === 'sprzet' && M.SPRZET[id]) {
      const S = M.SPRZET[id], K = M.KONTRY[S.grupa], tech = M.wymaganaTechnologia(id), zna = M.znaTechnologie(s, ja, id), ma = N.bud[S.fab] > 0;
      const cena = ma && zna ? M.cenaSprzetu(s, ja, id) * doplataN(N) : null;
      pokazDane(`${GM.znak('sprzet', id, 40)} ${esc(M.nazwaSprzetu(s, id))} <small class="wyciszony">· ${esc(GRUPY_SPRZETU[S.grupa] || S.grupa)}</small>`,
        dSekcja('Opis', `<p>${esc(S.opis)}</p>`)
        + dSekcja('Parametry', dWiersz('Siła jednej sztuki', `${M.liczba(S.moc, 2)} <span class="wyciszony">(1 = tysiąc żołnierzy piechoty)</span>`) + (S.ropa ? dWiersz('Paliwo', `${surowiec('ropa')} ${ilosc('ropa', S.ropa)} na turę`) : '') + dWiersz('Fabryka', esc(M.BUDYNKI[S.fab].nazwa)) + dWiersz('Cena w twojej fabryce', cena === null ? `<span class="wyciszony">${!ma ? `brak fabryki (${esc(M.BUDYNKI[S.fab].nazwa)})` : 'za niska technologia wojska'}</span>` : `${kasa(cena)} ${S.piechota ? 'za 1000 żołnierzy' : 'za sztukę'}`) + dWiersz('Masz', S.piechota ? stanDzialu(N, 'wojsko', true) : M.ileSprzetu(N, id)))
        + (tech ? dSekcja('Technologia', dWiersz('Wymaga technologii wojska', `<span class="${zna ? 'zielony' : 'czerwony'}">${esc(M.fmtTw(tech))}</span> (masz ${esc(M.fmtTw(M.techWojska(N)))})`)) : '')
        + (K ? dSekcja('Na polu walki', dWiersz('Mocny przeciw', K.mocny.length ? esc(K.mocny.map(g => GRUPY_SPRZETU[g] || g).join(', ')) : '–') + dWiersz('Słaby przeciw', esc(K.slaby.map(g => GRUPY_SPRZETU[g] || g).join(', ')))) : '')
        + dSekcja('Operacje', operacjeSprzetuHtml(id)));
    } else if (rodzaj === 'umocnienie' && M.UMOCNIENIA[id]) {
      const U = M.UMOCNIENIA[id], R = M.ZASADY.umocnienia, k = { pieniadze: Math.round(U.koszt * doplataN(N) * 100) / 100, sur: U.sur };
      pokazDane(`${sym([M.ZNAKI.umocnienia[id], '#f5c542'], 26)} ${esc(U.nazwa)}`,
        dSekcja('Działanie', `<p>${esc(U.opis)}</p>`)
        + dSekcja('Parametry', dWiersz('Obrona', `<span class="zielony">+${Math.round(U.obrona * 100)}%</span>`) + dWiersz('Budowa', `${U.tury} ${tury(U.tury)}`) + dWiersz('Koszt', kosztHtml(k, N)) + dWiersz('Zasięg', `pas ${Math.round(R.zasieg * 100)}% szerokości terytorium od linii frontu`) + dWiersz('Limit', `najwyżej ${R.naTerytorium} fortyfikacji na terytorium, premie razem do +${Math.round(R.max * 100)}%`)));
    } else if (rodzaj === 'operacja' && M.OPERACJE[id]) {
      const O = M.OPERACJE[id], c = narod(cel) ? cel : celOperacji, k = M.kosztOperacji(s, ja, id, c), zn = c ? M.rabatWywiadu(s, ja, c) : 0;
      pokazDane(`${O.ikona} ${esc(O.nazwa)}`, dSekcja('Co robi', `<p>${esc(O.opis)}</p>`)
        + dSekcja('Teraz', dWiersz('Koszt', `${ikona('skarb')} ${kasa(k)}${zn > 0 ? ` <span class="zielony">(zniżka za dobry wywiad −${Math.round(zn * 100)}%)</span>` : ''}`) + (c ? dWiersz(`Szansa (cel: ${esc(narod(c).nazwa)})`, `${Math.round(M.szansaOperacji(s, ja, c) * 100)}%`) : '') + dWiersz('Fałszywa flaga', `+${kasa(M.kosztFlagi(s, ja, c))} – przy wykryciu winą z szansą ${Math.round(M.ZASADY.tajne.flagaSzansa * 100)}% obarczy wskazane państwo`))
        + dSekcja('Ryzyko wykrycia', dWiersz('Operacja udana', '10% + 6% za każdy poziom przewagi wywiadu wewnętrznego celu nad twoim zagranicznym (najwyżej 60%)') + dWiersz('Operacja nieudana', '50% + 5% za każdy poziom wywiadu wewnętrznego celu (najwyżej 90%)') + dWiersz('Gdy wykryją sprawcę', 'relacje z celem −40, z każdym jego sojusznikiem −15')));
    } else if (rodzaj === 'specjalna' && M.SPECJALNE[id]) {
      const S = M.SPECJALNE[id], c = narod(cel) ? cel : celWojsk, k = M.kosztSpecjalnej(s, ja, id);
      const szansa = S.szlak ? M.szansaNaSzlaku(s, ja, szlakWojsk, id) : M.szansaSpecjalnej(s, ja, S.cel ? c : null, id);
      pokazDane(`${S.ikona} ${esc(S.nazwa)} <small class="wyciszony">· ${esc((M.RODZAJE_WOJSK[S.rodzaj] || {}).nazwa || S.rodzaj)}</small>`,
        dSekcja('Co robi', `<p>${esc(S.opis)}</p>`)
        + dSekcja('Wymagany sprzęt', (S.alt ? S.alt.map(wymaganiaHtml).join('<div class="opis">albo</div>') : wymaganiaHtml(S.wym)) + wymaganiaHtml(S.wym2) + (S.cel && c ? transportHtml(M.zasiegOperacji(s, ja, c, S)) : ''))
        + dSekcja('Teraz', dWiersz('Koszt', kosztHtml(k, N)) + dWiersz('Szansa', S.pewna ? 'pewne' : `${Math.round(szansa * 100)}%`) + (S.wrogie ? dWiersz('Relacje z celem', `<span class="czerwony">−${S.wrogie}</span>`) : '') + (S.wojna ? dWiersz('Kiedy', 'tylko w czasie wojny') : '') + (S.sojusznik ? dWiersz('Dla kogo', 'tylko dla sojusznika') : '') + (S.szlak ? dWiersz('Szlak', esc(M.SZLAKI[szlakWojsk].nazwa)) : ''))
        + dSekcja('Zasady', dWiersz('Jak często', 'każdy rodzaj wojsk – jedna operacja specjalna na turę') + dWiersz('Szansa', 'zależy od przewagi w tym rodzaju wojsk nad celem i od różnicy technologii wojska (od 15% do 90%)') + dWiersz('Po porażce', 'możesz stracić część wymaganego sprzętu (lepsza technologia – mniejsze ryzyko)')));
    } else if (rodzaj === 'atak' && M.ATAKI[id]) {
      const A = M.ATAKI[id], k = M.kosztAtaku(s, ja, id, cel);
      pokazDane(`${A.ikona} ${esc(A.nazwa)}`, dSekcja('Co robi', `<p>${esc(A.opis)}</p>`)
        + dSekcja('Wymagany sprzęt', wymaganiaHtml(A.wym) + (narod(cel) ? transportHtml(M.zasiegOperacji(s, ja, cel, A)) : ''))
        + dSekcja('Teraz', dWiersz('Koszt', kosztHtml(k, N)) + (A.lad ? dWiersz('Warunek', 'potrzebna granica lądowa z wrogiem') : '') + (id === 'kontratak' ? dWiersz('Warunek', 'tylko gdy przegrywasz (front poniżej 0)') : '') + dWiersz('Jak często', `najwyżej ${M.ZASADY.wojna.powtorzen} razy na turę przeciw jednemu wrogowi, każdy następny +${Math.round(M.ZASADY.wojna.powtorzenie * 100)}% ceny`)));
    }
  }

  // Kliknięcia nie giną: (1) przeglądarka nie zaczyna przeciągać zaznaczonego tekstu ani ikon, (2) gdy okno odświeży się
  // między naciśnięciem a puszczeniem przycisku myszy (np. zmiana liczby w polu), kliknięcie trafia w ten sam przycisk nowego okna.
  document.addEventListener('dragstart', e => { if (!(e.target.closest && e.target.closest('input,textarea'))) e.preventDefault(); });
  let wcisniety = null;
  const podpisGuzika = b => b.id + '|' + JSON.stringify(b.dataset) + '|' + (Object.keys(b.dataset).length || b.id ? '' : b.textContent.trim());
  document.addEventListener('pointerdown', e => { const b = e.button === 0 && e.target.closest && e.target.closest('.okno button'); wcisniety = b ? { b, p: podpisGuzika(b) } : null; }, true);
  document.addEventListener('pointerup', e => {
    const w = wcisniety; wcisniety = null;
    if (!w || w.b.isConnected) return;
    const pod = document.elementFromPoint(e.clientX, e.clientY), n = pod && pod.closest('.okno button');
    if (n && !n.disabled && podpisGuzika(n) === w.p) n.click();
  }, true);

  // jeden nasłuch na całą grę: przycisk „📄 Dane” w dowolnym oknie (faza przechwytywania – kliknięcie nie trafia do wiersza tabeli)
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-dane]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    otworzDane(b.dataset.dane);
  }, true);

  // Zakładki Sklepu – od najczęściej używanych. Budynki do postawienia i operacje tajne są pogrupowane; grupę można zwinąć.
  const ZAKLADKI = [['miasta', 'Miasta i ludność'], ['kolej', 'Kolej'], ['budowa', 'Buduj'], ['budynki', 'Moje budynki'], ['surowce', 'Surowce'], ['rozwoj', 'Państwo'], ['sprzet', 'Zbrojenia'], ['tajne', 'Operacje tajne']];
  const GRUPY_BUDYNKOW = [['🏭 Gospodarka i surowce', ['firma', 'warsztat', 'farma', 'kopalnia', 'szyb', 'huta', 'rafineria', 'hutaAl', 'fabElek', 'chemia', 'cementownia', 'port', 'recykling', 'magazyn']], ['⚡ Prąd', ['elektrownia', 'atomowa', 'wiatrak', 'panele']], ['👪 Mieszkańcy', ['osiedle', 'szpital', 'automat']],
    ['🎓 Nauka i wywiad', ['liceum', 'uczelnia', 'centrum', 'laboratorium', 'akademia', 'szkolaKW']], ['⚔️ Wojsko i fabryki zbrojeniowe', ['koszary', 'zaklPancerne', 'zaklArtylerii', 'zaklRakietowe', 'zaklSmiglowcow', 'zaklPojazdow', 'zaklLotnicze', 'stoczniaWoj']]];
  const grupaBudynku = typ => Math.max(0, GRUPY_BUDYNKOW.findIndex(g => g[1].includes(typ)));   // nowy typ bez grupy trafia do pierwszej
  const GRUPY_OPERACJI = [['💥 Zamachy i sabotaż', ['terror', 'sabotaz', 'cyber', 'zamach', 'dywersja', 'dywersjaF', 'dywersjaL']], ['🎭 Wpływ na politykę', ['korupcja', 'wplywy', 'strajki', 'dezinformacja']], ['🕵️ Kradzież i werbunek', ['kradziez', 'magazyn', 'werbunek', 'podwojni']]];
  let zakladka = 'miasta', celOperacji = null;
  function sklep(z, cel, doCzego) {
    if (z === 'zbrojenia') { z = 'sprzet'; doCzego = doCzego || 's-fort'; }
    if (z) zakladka = z;
    if (cel) celOperacji = cel;
    const s = UI.stan, ja = UI.ja, N = narod(ja);
    let tresc = '';
    if (zakladka === 'sprzet') tresc = sprzetHtml() + zbrojeniaHtml();
    else if (zakladka === 'miasta') tresc = miastaHtml();
    else if (zakladka === 'kolej') tresc = WO.kolejHtml();
    else if (zakladka === 'budynki') tresc = rozbudowaHtml();
    else if (zakladka === 'rozwoj') tresc = dzialyKrajuHtml();
    else if (zakladka === 'budowa') {
      const wybraneM = miastoBudowy && M.miasto(s, miastoBudowy);
      if (!wybraneM || wybraneM.kto !== ja) miastoBudowy = '';
      const wiersz = ([typ, B]) => {
        if (B.wybor && !M.SUROWCE[surBudowy[typ]]) surBudowy[typ] = 'wegiel';
        const sb = B.wybor ? surBudowy[typ] : undefined, kb = M.kosztBudowy(s, ja, typ, 'budowa', sb), kk = M.kosztBudowy(s, ja, typ, 'kupno', sb);
        const ile = M.liczbaBudynkow(s, ja, typ), wBud = N.budowy.filter(b => b.typ === typ).length;
        const pelne = B.max && ile + wBud >= M.limitBudynku(s, ja, typ), atom = M.blokadaAtomu(s, ja, typ);
        const nb = pelne || !!atom || N.skarb < kb.pieniadze || Object.entries(kb.sur).some(([x, q]) => N.sur[x] < q);
        return `<tr><td><div class="nazwa-dane">${sym(M.znakBudynku({ typ }))} <b>${esc(B.nazwa)}</b>${przyciskDanych('budynek:' + typ)}</div>${B.wybor ? wyborZloza(typ) : ''}</td>
          <td>${ile}${wBud ? ` <small class="wyciszony">(+${wBud} w budowie)</small>` : ''}</td>
          <td><button class="maly" data-buduj="${typ}:budowa" ${nb ? 'disabled' : ''}>Buduj · ${kb.tury} ${tury(kb.tury)}</button>${pelne || atom ? '' : ` <button class="maly" data-na-liste="${typ}" title="Zapisz na liście budowy">📋</button>`}<div class="opis">${kosztHtml(kb, N)}</div>${atom ? `<div class="opis czerwony">${esc(atom)}</div>` : ''}</td>
          <td>${kk ? `<button class="maly" data-buduj="${typ}:kupno" ${pelne || atom || !M.zostaloOdkupu(s, ja, typ) || N.skarb < kk.pieniadze ? 'disabled' : ''}>Odkup · 1 turę</button><div class="opis">${M.zostaloOdkupu(s, ja, typ) ? `${kosztHtml(kk, N)} · zostało ${M.zostaloOdkupu(s, ja, typ)} z ${M.ZASADY.odkup}` : 'odkupiono komplet'}</div>` : '<span class="wyciszony">–</span>'}</td></tr>`;
      };
      tresc = `<div class="rzad" style="margin-bottom:8px">${WO.listaPrzyciski ? WO.listaPrzyciski() : ''} ${temat('budynki', 'Jak budować')} <span class="opis">${miastoBudowy ? `Budujesz w mieście: <b>${esc(wybraneM.n)}</b> <button class="maly" id="b-bez-miasta">zmień</button>` : ''}</span></div>`
        + (N.budowy.length ? `<div class="szansa"><b>🏗️ W budowie:</b> ${N.budowy.map(b => { const m = b.m && M.miasto(s, b.m); return `${sym(M.znakBudynku(b), 15)} ${esc(M.BUDYNKI[b.typ].nazwa)}${b.s ? ' (' + esc(M.SUROWCE[b.s].nazwa) + ')' : ''}${m ? ` <span class="wyciszony">${b.poza ? 'przy' : 'w'} ${esc(m.n)}</span>` : ''} – za ${b.za} ${tury(b.za)}`; }).join(' · ')}</div>` : '')
        + GRUPY_BUDYNKOW.map(([nazwa], g) => `<h3 class="sekcja"${g === GRUPY_BUDYNKOW.length - 1 ? ' data-zwin' : ''}>${nazwa}</h3><table class="tabela budowa-lista"><thead><tr><th>Budynek</th><th>Masz</th><th>Budowa od zera</th><th>Odkup od inwestorów</th></tr></thead><tbody>${Object.entries(M.BUDYNKI).filter(([typ]) => grupaBudynku(typ) === g).map(wiersz).join('')}</tbody></table>`).join('') + firmyZagraniczne() + kopalnieZagHtml();
    } else if (zakladka === 'tajne') {
      if (!celOperacji || !narod(celOperacji) || !narod(celOperacji).zyje || celOperacji === ja) celOperacji = zywi(ja)[0];
      const C = narod(celOperacji), szansa = M.szansaOperacji(s, ja, celOperacji), limit = M.limitOperacji(s, ja);
      const zablok = N.ops.length >= M.ZASADY.operacjiMax, znizkaW = M.rabatWywiadu(s, ja, celOperacji);
      tresc = `<div class="rzad" style="margin-bottom:8px"><span>Cel:</span><select id="op-cel" style="flex:1">${opcjeNarodow(ja, celOperacji)}</select></div>
        <div class="szansa">${temat('operacje')} Szansa powodzenia: <b class="${szansa >= 0.5 ? 'zielony' : 'czerwony'}">${Math.round(szansa * 100)}%</b>${znizkaW > 0 ? ` · zniżka za dobry wywiad: <b class="zielony">−${Math.round(znizkaW * 100)}%</b>` : ''}
          <span class="wyciszony">– twój wywiad zagraniczny: ${stanDzialu(N, 'wywiadZ')}, kontrwywiad celu: ${M.widziWszystko(s, ja, celOperacji) ? stanDzialu(C, 'wywiadW') : (r => r ? M.liczba(r.d.kontrwywiad, 0) + ' (≈ tura ' + r.r + ')' : '? (zwiad: dyplomacja)')(M.raport(s, ja, celOperacji, 'dyplomacja'))}</span><br>
          Operacje w tej turze: <b>${N.ops.length}</b> z ${M.ZASADY.operacjiMax} <span class="wyciszony">(w zwykłej cenie: ${limit})</span></div>
        <div class="rzad" style="margin:6px 0"><span title="Gdy cel wykryje operację, z szansą ${Math.round(M.ZASADY.tajne.flagaSzansa * 100)}% winą obarczy wskazane państwo">🏳️ Fałszywa flaga (+${kasa(M.kosztFlagi(s, ja, celOperacji))}):</span><select id="op-flaga" style="flex:1"><option value="">bez flagi</option>${zywi(ja).filter(x => x !== celOperacji).map(x => `<option value="${x}" ${x === UI.flaga ? 'selected' : ''}>${esc(narod(x).nazwa)}</option>`).join('')}</select></div>
        ` + GRUPY_OPERACJI.map(([nazwa, klucze]) => `<h3 class="sekcja">${nazwa}</h3><table class="tabela"><tbody>${klucze.filter(r => M.OPERACJE[r]).map(r => [r, M.OPERACJE[r]]).map(([r, O]) => {
          const koszt = M.kosztOperacji(s, ja, r, celOperacji) + (UI.flaga ? M.kosztFlagi(s, ja, celOperacji) : 0);
          const nie = zablok || N.skarb < koszt || (r === 'kradziez' && M.poziomy(C).technologia <= M.poziomy(N).technologia);
          return `<tr data-wiersz="${r}"><td><div class="nazwa-dane">${O.ikona} <b>${esc(O.nazwa)}</b>${przyciskDanych('operacja:' + r + ':' + celOperacji)}</div>${wyborOperacji(r, celOperacji)}</td><td class="${N.skarb < koszt ? 'czerwony' : ''}" style="white-space:nowrap">${ikona("skarb")} ${kasa(koszt)}</td>
            <td class="akcje"><button class="maly wojna" data-op="${r}" ${nie ? 'disabled' : ''}>Zleć</button></td></tr>`;
        }).join('')}</tbody></table>`).join('') + `<h3 class="sekcja">🔥 Finansowanie opozycji ${temat('opozycja')}</h3>${opozycjaHtml()}`;
    } else {
      const zuz = M.zuzycie(s, ja), cap = M.pojemnosc(s, ja), wyd = M.wydobycie(s, ja), blok = M.blokadySurowcow(s, ja);
      const RR = M.ZASADY.rynek;
      tresc = `<div class="rzad" style="margin-bottom:8px">${temat('rynek', 'Sprzedaż')} ${temat('utrzymanie', 'Zużycie')} ${temat('zloza', 'Złoża')} <button class="maly" data-otworz="gospodarka:materialy">Materiały i zakłady</button> <button class="maly" data-otworz="gospodarka:specjalne">Surowce specjalne</button></div><h3 class="sekcja">📦 Magazyn i sprzedaż</h3><table class="tabela"><thead><tr><th>Surowiec</th><th>Zapas (magazyn)</th><th>Zużycie / turę</th><th>Wydobycie</th><th>Złoże</th><th>W drodze</th><th>Sprzedaż</th></tr></thead><tbody>` + wGrupach(x => {
        const S = M.SUROWCE[x];
        const zost = M.porcjeDoSprzedazy(s, ja, x), ile = Math.max(0, Math.min(zost, Math.floor(N.sur[x] / RR.porcja))), dw = M.doWyczerpania(s, ja, x), kop = (N.kopalnie[x] || 0) + (N.szyby[x] || 0);
        const cena = M.cenaRynkowa(s, x);
        return `<tr><td>${surowiec(x)} <b>${esc(S.nazwa)}</b>${blok.has(x) ? ' <span class="czerwony" title="blokada cieśniny">⛔</span>' : ''}</td><td><b>${ilosc(x, N.sur[x])}</b> <small class="wyciszony">z ${ilosc(x, cap)}</small></td>
          <td>${zuz.razem[x] ? `<b>${ilosc(x, zuz.razem[x])}</b><div class="opis">obywatele ${ilosc(x, zuz.cyw[x] || 0)} · wojsko ${ilosc(x, zuz.woj[x] || 0)}${zuz.prz[x] ? ` · przetwórstwo ${ilosc(x, zuz.prz[x])}` : ''}</div>` : '–'}</td>
          <td>${wyd[x] ? '+' + ilosc(x, wyd[x]) : '–'}</td>
          <td>${S.towar ? '<span class="wyciszony">towar</span>' : ''}<span ${S.towar ? 'hidden' : ''} class="${M.stopienZloza(s, ja, x) >= 2 ? 'zielony' : M.stopienZloza(s, ja, x) === 0 ? 'czerwony' : ''}">${esc(M.nazwaZloza(s, ja, x))}</span>${kop && dw !== null ? `<div class="opis" title="Po wydobyciu tej ilości złoże spadnie o stopień">do wyczerpania ${ilosc(x, dw)}</div>` : ''}</td>
          <td>${N.dostawy.filter(d => d.s === x).map(d => `${ilosc(x, d.ile)} za ${d.za} ${tury(d.za)}`).join(', ') || '–'}</td>
          <td class="akcje"><button class="maly" data-sprzedaj="${x}:1" ${ile < 1 ? 'disabled' : ''}>${ilosc(x, RR.porcja)} za ${kasa(M.wartoscSprzedazy(s, ja, x, 1))}</button>${ile > 1 ? `<button class="maly" data-sprzedaj="${x}:${ile}">${ilosc(x, ile * RR.porcja)} za ${kasa(M.wartoscSprzedazy(s, ja, x, ile))}</button>` : ''}
            <div class="opis"><span class="${cena < 1 ? 'czerwony' : ''}">cena świata ${Math.round(cena * 100)}%</span> · zostało ${zost} ${zost === 1 ? 'porcja' : zost >= 2 && zost <= 4 ? 'porcje' : 'porcji'}</div></td></tr>`;
      }, wierszGrupy(7), x => M.jestSurowiec(s, x)) + `</tbody></table>
        <h3 class="sekcja">🏦 Bank złota ${temat('zloto')}</h3><div class="szansa">
          <div class="miasto-wiersz"><span>Rezerwa złota</span><b class="${M.premiaRezerwy(s, ja) > 0 ? 'zielony' : ''}">+${M.liczba(M.premiaRezerwy(s, ja) * 100, 1)}% podatków z ${Math.round(M.maxRezerwy(s, ja) * 100)}%</b></div><div class="miasto-pasek"><span style="width:${Math.round(M.pokrycieZlota(s, ja) * 100)}%"></span></div>
          W banku: <b>${ilosc('zloto', N.bank.ile)}</b>${N.bank.ile ? ` · premia <b class="zielony">+${Math.round(N.bank.premia * 100)}%</b> · wartość przy sprzedaży <b>${kasa(M.wartoscBanku(s, ja))}</b>` : ''} · w magazynie: ${ilosc('zloto', N.sur.zloto)}
          <div class="rzad" style="margin-top:6px">
            <button class="maly" data-bank="bankWplac:5" ${N.sur.zloto < 5 ? 'disabled' : ''}>Wpłać ${ilosc('zloto', 5)}</button>
            <button class="maly" data-bank="bankWplac:${N.sur.zloto}" ${N.sur.zloto < 1 ? 'disabled' : ''}>Wpłać wszystko</button>
            <button class="maly" data-bank="bankSprzedaj:5" ${N.bank.ile < 5 ? 'disabled' : ''}>Sprzedaj ${ilosc('zloto', 5)} za ${kasa(M.wartoscBanku(s, ja, 5))}</button>
            <button class="maly" data-bank="bankSprzedaj:${N.bank.ile}" ${N.bank.ile < 1 ? 'disabled' : ''}>Sprzedaj wszystko</button>
            <button class="maly" data-bank="bankWyplac:${N.bank.ile}" ${N.bank.ile < 1 ? 'disabled' : ''}>Wypłać do magazynu (bez premii)</button>
          </div></div>
        ${WO.zlotoHtml()}
        <div class="szansa"><b>⚙️ Premia przetwórstwa</b>: ${M.przetworstwo(s, ja) ? '<b class="zielony">masz ją teraz</b>' : '<span class="wyciszony">teraz jej nie masz</span>'} ${temat('kontrakty')}</div>`;
    }
    const o = okno(`<h2>${ikona("sklep")} Sklep <small class="wyciszony" style="font-size:14px;font-weight:400">· skarbiec ${ikona("skarb")} ${kasa(N.skarb)}</small></h2>
      <div class="zakladki">${ZAKLADKI.map(([k, n]) => `<button data-zak="${k}" title="${n}" class="${k === zakladka ? 'aktywna' : ''}">${ikona(k)} <span class="nazwa-zak">${n}</span></button>`).join('')}</div>${tresc}`, { klasa: 'szerokie' });
    o.querySelectorAll('[data-zak]').forEach(b => b.onclick = () => sklep(b.dataset.zak));
    o.querySelectorAll('[data-zak-idz]').forEach(b => b.onclick = () => sklep(b.dataset.zakIdz));
    if (zakladka === 'kolej') WO.obsluzKolej(o, () => sklep());
    obsluzSprzet(o);
    o.querySelectorAll('[data-kadra]').forEach(b => b.onclick = () => { wykonaj({ typ: 'kadra', i: +b.dataset.kadra }); sklep(); });
    o.querySelectorAll('[data-wydal]').forEach(b => b.onclick = () => { wykonaj({ typ: 'wydal', i: +b.dataset.wydal }); sklep(); });
    const sM = o.querySelector('#s-sledztwo-m');
    if (sM) sM.onclick = () => { const w = wykonaj({ typ: 'sledztwo', miasto: o.querySelector('#s-miasto').value }); if (w.ok) sklep('rozwoj'); };
    const sB = o.querySelector('#s-sledztwo');
    if (sB) sB.onclick = () => { UI.sledztwo = true; UI.umocnij = null; zamknijOkno(); renderuj(); komunikat('Kliknij na mapie środek koła śledztwa.', '', 4000); };
    WO.obsluzPrace(o, () => sklep());
    o.querySelectorAll('[data-rozbuduj]').forEach(b => b.onclick = () => { wykonaj({ typ: 'rozbuduj', i: +b.dataset.rozbuduj }); sklep(); });
    if (o.querySelector('#hurt-typ')) { o.querySelector('#hurt-typ').onchange = e => { hurtTyp = e.target.value; sklep(); }; o.querySelector('#hurt-ok').onclick = () => { wykonaj({ typ: 'rozbudujHurt', co: hurtTyp }); sklep(); }; }
    o.querySelectorAll('[data-fuzja]').forEach(b => b.onclick = () => oknoFuzji(+b.dataset.fuzja, () => sklep()));
    o.querySelectorAll('[data-odbuduj]').forEach(b => b.onclick = () => { wykonaj({ typ: 'odbuduj', i: +b.dataset.odbuduj }); sklep(); });
    o.querySelectorAll('[data-sprzedaj]').forEach(b => b.onclick = () => sprzedajBudynek(+b.dataset.sprzedaj).then(ok => { if (ok) sklep(); }));
    const rU = o.querySelector('#r-ukryj');
    if (rU) rU.onchange = () => { try { localStorage.setItem(KLUCZ_UKRYJ, rU.checked ? '1' : '0'); } catch (e) { /* bez zapamiętania */ } sklep(); };
    const inwB = o.querySelector('#inw-kup');
    if (inwB) {
      const doFirm = () => { const y = $('#okno .okno').scrollTop; sklep(); $('#okno .okno').scrollTop = y; };
      o.querySelector('#inw-cel').onchange = e => { celInwestycji = e.target.value; doFirm(); };
      o.querySelectorAll('[data-inw-ulepsz]').forEach(b => b.onclick = () => { wykonaj({ typ: 'ulepszInwestycje', id: b.dataset.inwUlepsz }); doFirm(); });
      o.querySelectorAll('[data-inw-wykup]').forEach(b => b.onclick = () => { wykonaj({ typ: 'wykupFirme', cel: celInwestycji, poz: +b.dataset.inwWykup }); doFirm(); });
      o.querySelectorAll('[data-inw-zamknij]').forEach(b => b.onclick = () => zamknijFirme(b.dataset.inwZamknij, 'obca' in b.dataset).then(doFirm));
      inwB.onclick = () => { celInwestycji = o.querySelector('#inw-cel').value; wykonaj({ typ: 'inwestuj', cel: celInwestycji }); sklep(); };
    }
    o.querySelectorAll('[data-sur-bud]').forEach(x => x.onchange = () => { surBudowy[x.dataset.surBud] = x.value; sklep(); });
    o.querySelectorAll('[data-na-liste]').forEach(b => b.onclick = () => { WO.naListe(b.dataset.naListe, M.BUDYNKI[b.dataset.naListe].wybor ? surBudowy[b.dataset.naListe] : null); sklep(); });
    o.querySelectorAll('[data-buduj]').forEach(b => b.onclick = () => { const [typ, tryb] = b.dataset.buduj.split(':'); zeZloz = false; oknoBudowy(typ, tryb); });
    const bezM = o.querySelector('#b-bez-miasta');
    if (bezM) bezM.onclick = () => { miastoBudowy = ''; sklep(); };
    o.querySelectorAll('[data-pakiet]').forEach(b => b.onclick = () => { wykonaj({ typ: 'dofinansowanie', rodzaj: b.dataset.pakiet }); sklep(); });
    obsluzMiasta(o, () => sklep());
    obsluzZloto(o, () => sklep());
    const opB = o.querySelector('#opo-przycisk');
    if (opB) opB.onclick = () => { wykonaj({ typ: opB.dataset.stop ? 'opozycjaStop' : 'opozycja', cel: celOperacji }); sklep(); };
    o.querySelectorAll('[data-opo-stop]').forEach(b => b.onclick = () => { wykonaj({ typ: 'opozycjaStop', cel: b.dataset.opoStop }); sklep(); });
    const sel = o.querySelector('#op-cel');
    if (sel) sel.onchange = () => sklep('tajne', sel.value);
    o.querySelectorAll('[data-op]').forEach(b => b.onclick = () => {
      // dodatkowe wybory z wiersza operacji (wersja 18): cel sabotażu, miasto, sprzęt, surowiec, państwo; fałszywa flaga
      const a = { typ: 'operacja', rodzaj: b.dataset.op, cel: celOperacji }, w = o.querySelector(`[data-wiersz="${b.dataset.op}"]`);
      if (w) w.querySelectorAll('[data-p]').forEach(x => { if (x.value) a[x.dataset.p] = x.dataset.p === 'obiekt' ? JSON.parse(x.value) : x.value; });
      if (a.obiekt) { delete a.miasto; delete a.bud; }
      if (UI.flaga) a.flaga = UI.flaga;
      wykonaj(a); sklep();
    });
    const fl = o.querySelector('#op-flaga');
    if (fl) fl.onchange = () => { UI.flaga = fl.value || null; sklep(); };
    if (zakladka === 'surowce') o.querySelectorAll('[data-sprzedaj]').forEach(b => b.onclick = () => { const [x, porcje] = b.dataset.sprzedaj.split(':'); wykonaj({ typ: 'sprzedaj', s: x, porcje: +porcje }); sklep(); });
    o.querySelectorAll('[data-bank]').forEach(b => b.onclick = () => { const [typ, ile] = b.dataset.bank.split(':'); wykonaj({ typ, ile: +ile }); sklep(); });
    const mobB = o.querySelector('#s-mob');
    if (mobB) mobB.onclick = () => { wykonaj({ typ: 'mobilizacja' }); sklep(); };
    const gwB = o.querySelector('#s-gw');
    if (gwB) gwB.onclick = () => { wykonaj({ typ: 'gospodarkaWojenna', wl: !UI.stan.narody[UI.ja].gw }); sklep(); };
    obsluzLudnosc(o, () => sklep());
    if (doCzego) { const c = o.querySelector('#' + doCzego), d = c?.closest('details'); if (d) d.open = true; c?.scrollIntoView({ block: 'start' }); }
  }

  // wybór surowca kopalni w wierszu listy „Buduj”: złoże, wydobycie nowej kopalni i cena (przed kliknięciem „Buduj”)
  function wyborZloza(typ) {
    const s = UI.stan, ja = UI.ja, zysk = M.ZASADY.rozbudowa.zyski[1];
    return `<select data-sur-bud="${typ}" aria-label="Surowiec kopalni">${M.KOPALINY.map(x => [x, M.SUROWCE[x]]).map(([x, S]) => { const w = Math.round((typ === 'szyb' ? M.wydobycieSzybu(x) : S.wydobycie) * M.mnoznikZloza(s, ja, x) * zysk * 100) / 100, c = M.ZASADY.zloza.cenaKopalni[M.stopienZloza(s, ja, x)];
      return `<option value="${x}" ${x === surBudowy[typ] ? 'selected' : ''}>${esc(S.nazwa)} · złoże ${esc(M.nazwaZloza(s, ja, x))} · +${ilosc(x, w)}/turę${c < 1 ? ` · −${Math.round((1 - c) * 100)}% ceny` : ''} · ${M.pracownicyBudowy(s, ja, typ, x)} tys. ludzi</option>`; }).join('')}</select>`;
  }
  // Sklep → „Buduj” / „Odkup”: wybór miasta (surowiec kopalni jest już wybrany na liście)
  let zeZloz = false;   // okno budowy otwarte z Kontrakty → Złoża państw
  function oknoBudowy(typ, tryb) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), B = M.BUDYNKI[typ], g = M.gdzie(typ), kupno = tryb === 'kupno';
    if (B.wybor && !M.SUROWCE[surBudowy[typ]]) surBudowy[typ] = 'wegiel';
    const prac = M.pracownicyBudowy(s, ja, typ, B.wybor ? surBudowy[typ] : null);
    const przewiniecie = $('#okno .okno')?.scrollTop || 0;
    const wroc = () => { if (zeZloz) { zeZloz = false; oknoKart('zloza', undefined, null); return; } sklep(); const p = $('#okno .okno'); if (p) p.scrollTop = budowaScroll; };
    if (!$('#okno .okno-budowy')) budowaScroll = przewiniecie;
    const buduj = m => {
      const a = { typ: 'buduj', budynek: typ, tryb, s: B.wybor ? surBudowy[typ] : null };
      if (m) a.m = m;
      if (g === 'oba') a.poza = gdzieBudowy[typ] !== 'miasto';
      if (wykonaj(a).ok) { miastoBudowy = ''; wroc(); } else if (typ === 'port' || B.brzeg || g === 'oboz') wroc(); else oknoBudowy(typ, tryb);
    };
    if (g === 'oboz' || typ === 'port' || B.brzeg) { buduj(); return; }   // koszary, port i stocznia wojenna stają same – nie ma czego wybierać
    const poza = g === 'poza' || (g === 'oba' && gdzieBudowy[typ] !== 'miasto');
    const k = M.kosztBudowy(s, ja, typ, tryb, B.wybor ? surBudowy[typ] : undefined), stac = stacNa(k, N);
    const lista = M.miasta(s, ja).map(m => ({ m, z: M.zatrudnienie(s, m), blad: M.bladMiasta(s, ja, typ, m.id, poza, B.wybor ? surBudowy[typ] : null) }))
      .sort((a, b) => (!!a.blad - !!b.blad) || ((b.m.id === miastoBudowy) - (a.m.id === miastoBudowy)) || (b.z.miejsca - b.z.zajete) - (a.z.miejsca - a.z.zajete) || b.z.wolni - a.z.wolni);
    const dobre = lista.filter(x => !x.blad), zle = lista.filter(x => x.blad);
    const wiersz = ({ m, z, blad }) => `<tr class="${m.id === miastoBudowy ? 'wybrany' : ''}"><td><b>${esc(m.n)}</b> <span class="wyciszony">poziom ${m.poz}${m.morze ? ' · ⚓ nad morzem' : ''}</span>${blad ? `<div class="opis czerwony">${esc(blad.replace(m.n + ': ', ''))}</div>` : ''}</td>
      ${poza ? '' : `<td style="white-space:nowrap">${Math.max(0, z.miejsca - z.zajete)} <span class="wyciszony">z ${z.miejsca}</span></td>`}<td style="white-space:nowrap">${M.liczba(z.wolni, 0)} tys.</td>
      <td class="akcje">${blad ? '' : `<button class="maly glowny" data-w-miescie="${m.id}" ${stac ? '' : 'disabled'}>${kupno ? 'Odkup' : 'Buduj'} tutaj</button>`}</td></tr>`;
    const glowka = `<thead><tr><th>Miasto</th>${poza ? '' : '<th>Wolne miejsca</th>'}<th>Wolne ręce</th><th></th></tr></thead>`;
    const o = okno(`<div class="okno-budowy"></div><h2>${sym(M.znakBudynku({ typ }), 22)} ${kupno ? 'Odkup' : 'Buduj'}: ${esc(B.nazwa)}${B.wybor ? ` – ${esc(M.SUROWCE[surBudowy[typ]].nazwa.toLowerCase())}` : ''} ${przyciskDanych('budynek:' + typ)}</h2>
      <div class="szansa">${kosztBlok('Koszt', kosztHtml(k, N), `gotowe za ${k.tury} ${tury(k.tury)} · pracownicy: ${prac} tys.`)}${stac ? '' : '<div class="czerwony">Nie stać cię na to teraz.</div>'}</div>
      ${g === 'oba' ? `<div class="rzad" style="margin-bottom:8px"><button class="maly ${poza ? 'glowny' : ''}" data-poza="poza">🌾 Poza miastem</button><button class="maly ${poza ? '' : 'glowny'}" data-poza="miasto">🏙️ W mieście</button></div>` : ''}
      <h3 class="sekcja">${poza ? `Skąd dojadą pracownicy? <small>Budynek stanie poza miastem${B.brzeg ? ', na wybrzeżu' : ''}.</small>` : 'Wybierz miasto'}</h3>
      ${dobre.length ? `<table class="tabela">${glowka}<tbody>${dobre.map(wiersz).join('')}</tbody></table>` : '<div class="czerwony">Żadne miasto nie może teraz przyjąć tego budynku.</div>'}
      ${zle.length ? `<details class="kat-raportu" ${dobre.length ? '' : 'open'}><summary>Miasta, w których się nie da <span class="wyciszony">(${zle.length})</span></summary><table class="tabela">${glowka}<tbody>${zle.map(wiersz).join('')}</tbody></table></details>` : ''}
      <div class="stopka"><button id="bu-wroc">← ${zeZloz ? 'Złoża państw' : 'Sklep'}</button></div>`, { klasa: 'srednie' });
    o.querySelector('#bu-wroc').onclick = wroc;
    o.querySelectorAll('[data-w-miescie]').forEach(b => b.onclick = () => buduj(b.dataset.wMiescie));
    o.querySelectorAll('[data-poza]').forEach(b => b.onclick = () => { gdzieBudowy[typ] = b.dataset.poza; oknoBudowy(typ, tryb); });
  }
  let budowaScroll = 0;

  // Sklep → Surowce: złoto na czas kryzysu (js/okno-zlota.js); Sklep → Buduj, na dole: własne kopalnie za granicą
  function obsluzZloto(o, powrot) {
    WO.obsluz(o, powrot); WO.obsluzZloto(o, powrot);
    o.querySelectorAll('[data-kop-zag-ulepsz]').forEach(b => b.onclick = () => { wykonaj({ typ: 'ulepszKopalnieZag', id: b.dataset.kopZagUlepsz }); powrot(); });
    o.querySelectorAll('[data-kop-zag-sprzedaj]').forEach(b => b.onclick = () => pytaj('Sprzedać kopalnię za granicą?\n\n' + b.title, { tak: 'Sprzedaj', grozne: true, ikona: '⛏️' }).then(ok => { if (ok) { wykonaj({ typ: 'sprzedajKopalnieZag', id: b.dataset.kopZagSprzedaj }); powrot(); } }));
    const kz = o.querySelector('#kz-nowa');
    if (kz) kz.onclick = () => oknoKart('zloza', undefined, null);
  }
  function kopalnieZagHtml() {
    const s = UI.stan, ja = UI.ja, moje = M.kopalnieZag(s, ja), ile = moje.filter(k => k.od !== k.w).length;
    return `<h3 class="sekcja" id="kopalnie-zagr">⛏️ Kopalnie za granicą (${ile}/${M.limitKopalniZag(s, ja)}) ${temat('zloza')}</h3>
      ${moje.length ? `<table class="tabela"><thead><tr><th>Kraj</th><th>Surowiec</th><th>Poziom</th><th>Na turę</th><th></th></tr></thead><tbody>${moje.map(k => { const zw = `Wraca ${kasa(Math.round(k.wl * M.ZASADY.inwestycje.zwrot * 100) / 100)}`, p = M.poziomKopalniZag(k), kr = M.kosztRozbudowyZag(s, k), bl = M.bladRozbudowyZag(s, ja, k);
        return `<tr><td>${kropka(narod(k.w).kolor)}<b>${esc(k.od === k.w ? M.nazwaT(s, k.t) : narod(k.w).nazwa)}</b></td><td>${surowiec(k.s)} ${esc(M.SUROWCE[k.s].nazwa)}</td><td>${p} z ${M.ZASADY.rozbudowa.zyski.length - 1}</td><td style="white-space:nowrap">${k.za > 0 ? `za ${k.za} ${tury(k.za)}` : `<span class="zielony">+${ilosc(k.s, M.wydobycieZag(k))}</span>`}</td><td class="akcje">${kr === null ? '<span class="wyciszony">najwyższy poziom</span>' : k.roz ? `<span class="wyciszony">rozbudowa: za ${k.roz} ${tury(k.roz)} +${ilosc(k.s, M.wydobycieZag(k, p + 1))}</span>` : `<button class="maly glowny" data-kop-zag-ulepsz="${k.id}" ${bl ? 'disabled' : ''} title="${esc(bl || `Po rozbudowie +${ilosc(k.s, M.wydobycieZag(k, p + 1))} na turę`)}">⬆ Rozbuduj · ${kasa(kr)}</button>`}<button class="maly" data-kop-zag-sprzedaj="${k.id}" title="${zw}">Sprzedaj</button></td></tr>`; }).join('')}</tbody></table>` : ''}
      <button class="maly glowny" id="kz-nowa" style="margin:6px 0 2px">⛏️ Złoża państw – kup kopalnię</button>`;
  }

  // Sklep → Operacje tajne: finansowanie opozycji w wybranym państwie
  function opozycjaHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY.opozycja, cel = celOperacji, C = narod(cel);
    const moje = M.opozycjaNarodu(s, ja), trwa = moje.includes(cel), koszt = M.kosztOpozycji(s, ja, cel);
    const skut = M.skutecznoscOpozycji(s, ja, cel), wykr = M.wykrycieOpozycji(s, ja, cel);
    return `<div class="szansa">
      <div>Koszt <b>${kasa(koszt)}</b> na turę · poparcie rządu (${esc(C.nazwa)}) około <b class="zielony">−${M.liczba(5 * R.efekt * skut, 1)}%</b> na turę · ryzyko wykrycia <b class="${wykr <= 0.12 ? 'zielony' : 'czerwony'}">${Math.round(wykr * 100)}%</b> na turę · teraz poparcie: <b>${stanDzialu(C, 'stabilnosc')}</b></div>
      <div class="rzad" style="margin-top:8px"><button class="maly ${trwa ? '' : 'wojna'}" id="opo-przycisk" ${trwa ? 'data-stop="1"' : ''} ${!trwa && (moje.length >= R.max || N.skarb < koszt) ? 'disabled' : ''}>${trwa ? 'Wstrzymaj finansowanie' : moje.length >= R.max ? `najwyżej ${R.max} państwa naraz` : `Finansuj opozycję: ${esc(C.nazwa)}`}</button>
        ${moje.filter(x => x !== cel).map(x => `<span class="wyciszony">${esc(narod(x).nazwa)} (${stanDzialu(narod(x), 'stabilnosc', true)})</span><button class="maly" data-opo-stop="${x}">wstrzymaj</button>`).join('')}</div></div>`;
  }

  // Sklep → Buduj, na dole: firmy zagraniczne (własne za granicą i cudze u nas)
  let celInwestycji = null;
  function firmyZagraniczne() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY.inwestycje;
    const moje = (s.inwestycje || []).filter(i => i.od === ja), obce = M.inwestycjeW(s, ja), koszt = M.kosztInwestycji(s, ja);
    const mozna = n => !M.wWojnie(s, ja, n) && (M.kupiony(s, ja, n) || M.relacja(s, ja, n) >= R.relacje) && moje.filter(i => i.w === n).length < M.naPanstwo(s, ja, n, R);
    const kand = zywi(ja).filter(mozna).sort((a, b) => M.relacja(s, ja, b) - M.relacja(s, ja, a));
    if (!kand.includes(celInwestycji)) celInwestycji = kand[0] || null;
    const pelne = moje.length >= R.max;
    const mld = x => `+${M.liczba(x, 1)} mld $`;
    const wierszMoj = i => {
      const id = M.idInwestycji(i), ku = M.kosztUlepszeniaInwestycji(s, i), nast = ku === null ? null : M.zyskInwestycji(s, Object.assign({}, i, { poz: (i.poz || 1) + 1 }));
      return `<tr><td>${kropka(narod(i.w).kolor)}<b>${esc(narod(i.w).nazwa)}</b>${i.za > 0 ? ` <small class="wyciszony">gotowa za ${i.za} ${tury(i.za)}</small>` : ''}</td><td>poziom ${i.poz || 1}</td><td class="zielony" style="white-space:nowrap">${mld(M.zyskInwestycji(s, i).od)} PKB</td>
        <td class="akcje">${ku === null ? '<span class="wyciszony">najwyższy poziom</span>' : `<button class="maly glowny" data-inw-ulepsz="${id}" ${N.skarb < ku || i.za > 0 ? 'disabled' : ''} title="Po ulepszeniu: ${mld(nast.od)} PKB dla ciebie, ${mld(nast.w)} dla gospodarza">⬆ Ulepsz · ${kasa(ku)}</button>`}
          <button class="maly" data-inw-zamknij="${id}">Zamknij · wraca ${kasa(M.zwrotInwestycji(i))}</button></td></tr>`;
    };
    const wierszObcy = i => `<tr><td>${kropka(narod(i.od).kolor)}<b>${esc(narod(i.od).nazwa)}</b>${i.za > 0 ? ` <small class="wyciszony">w budowie</small>` : ''}</td><td>poziom ${i.poz || 1}</td><td class="zielony" style="white-space:nowrap">${mld(M.zyskInwestycji(s, i).w)} PKB</td>
        <td class="akcje"><button class="maly wojna" data-inw-zamknij="${M.idInwestycji(i)}" data-obca>Zamknij · relacje −${R.zamkniecie}</button></td></tr>`;
    const doKupna = celInwestycji ? Object.entries(M.firmyDoWykupu(s, celInwestycji)) : [], ob = M.obietniceNarodu(s, ja);
    return `<h3 class="sekcja" id="firmy-zagr">${sym(M.ZNAKI.inwestycja)} Firmy zagraniczne (${moje.length}/${R.max}) ${temat('firmyZagraniczne')}</h3>
      ${ob.map(x => `<div class="szansa"><b>🤝 Obietnica:</b> firma w państwie ${esc(narod(x.dla).nazwa)} do tury ${x.do} <span class="czerwony">(niedotrzymana: relacje −${M.ZASADY.udogodnienia.obietnica.kara})</span></div>`).join('')}
      ${moje.length ? `<table class="tabela"><thead><tr><th>Twoja firma w</th><th>Poziom</th><th>Zysk</th><th></th></tr></thead><tbody>${moje.map(wierszMoj).join('')}</tbody></table>` : ''}
      <div class="szansa" style="margin-top:8px"><div class="rzad"><span>Państwo:</span>
        <select id="inw-cel" style="flex:1" ${kand.length ? '' : 'disabled'}>${kand.map(n => `<option value="${n}" ${n === celInwestycji ? 'selected' : ''}>${esc(narod(n).nazwa)} (relacje ${M.relacja(s, ja, n) > 0 ? '+' : ''}${M.relacja(s, ja, n)})</option>`).join('') || '<option>brak państw z wystarczającymi relacjami</option>'}</select></div>
        <div class="rzad" style="margin-top:8px"><button class="maly glowny" id="inw-kup" ${pelne || !kand.length || N.skarb < koszt ? 'disabled' : ''}>${pelne ? `masz już ${R.max}` : `🏗️ Zbuduj nową · ${kasa(koszt)}`}</button>
          ${celInwestycji ? doKupna.map(([poz]) => { const c = Math.round(M.cenaWykupu(s, +poz) * doplataN(N) * 100) / 100, bl = M.bladWykupu(s, ja, celInwestycji, +poz) || (N.skarb < c ? 'Za mało pieniędzy' : '');
            return `<button class="maly" data-inw-wykup="${poz}" ${bl ? 'disabled' : ''} title="${esc(bl || 'Firma od razu pracuje dla ciebie jako firma zagraniczna')}">🏢 Wykup działającą (poziom ${poz}) · ${kasa(c)}</button>`; }).join('') || '<span class="wyciszony">to państwo nie ma firm na sprzedaż</span>' : ''}</div></div>
      ${obce.length ? `<table class="tabela" style="margin-top:8px"><thead><tr><th>Obca firma u ciebie</th><th>Poziom</th><th>Twój zysk</th><th></th></tr></thead><tbody>${obce.map(wierszObcy).join('')}</tbody></table>` : ''}`;
  }
  // zamknięcie firmy zagranicznej (swojej za granicą albo cudzej u siebie)
  async function zamknijFirme(id, obca) {
    const i = UI.stan.inwestycje.find(x => String(M.idInwestycji(x)) === String(id));
    if (!i) return;
    const tekst = obca ? `Zamknąć firmę państwa ${narod(i.od).nazwa}?\n\nStracisz jej wkład w PKB, relacje −${M.ZASADY.inwestycje.zamkniecie}.` : `Zamknąć firmę w państwie ${narod(i.w).nazwa}?\n\nWraca ${kasa(M.zwrotInwestycji(i))} (${Math.round(M.ZASADY.inwestycje.zwrot * 100)}% włożonych pieniędzy), relacje −5.`;
    if (await pytaj(tekst, { tak: 'Zamknij firmę', grozne: true, ikona: '🏢' })) wykonaj({ typ: 'zamknijInwestycje', id });
  }

  // ---- Dyplomacja ---------------------------------------------------------------------
  let filtrDyp = 'wazne', szukajDyp = '';
  // małe okno wyboru państwa z listy (wspólny atak, wspólne sankcje)
  function wybierzPanstwo(tytul, opis, lista, f) {   // opis = temat z js/opisy.js
    if (!lista.length) { komunikat('Nie ma kogo wybrać.', 'blad'); return; }
    const o = okno(`<h2>${esc(tytul)} ${temat(opis)}</h2>
      <div class="rzad" style="margin:10px 0"><select id="wp-lista" style="flex:1">${lista.map(x => `<option value="${x}">${esc(narod(x).nazwa)} (relacje ${M.relacja(UI.stan, UI.ja, x)})</option>`).join('')}</select></div>
      <div class="stopka"><button class="glowny" id="wp-ok">Wyślij</button><button data-zamknij>Anuluj</button></div>`);
    o.querySelector('#wp-ok').onclick = () => f(o.querySelector('#wp-lista').value);
  }
  function dyplomacja(skupNa) {
    const s = UI.stan, ja = UI.ja, N = narod(ja);
    if (skupNa) { filtrDyp = 'wszystkie'; szukajDyp = narod(skupNa).nazwa; }
    const sasiedzi = new Set(M.sasiedniNarody(s, ja));
    const rank = M.ranking(s);
    // „ważne”: wojny, sojusznicy i satelity, sąsiedzi, partnerzy handlowi i mocarstwa – w tej kolejności, potem alfabetycznie
    const waga = r => M.wWojnie(s, ja, r.id) ? 0 : M.wSojuszu(s, ja, r.id) ? 1 : sasiedzi.has(r.id) ? 2 : M.maUmowe(s, ja, r.id) ? 3 : M.mocarstwo(s, r.id) ? 4 : 5;
    let lista = rank.filter(r => r.id !== ja).sort((a, b) => (filtrDyp === 'wazne' ? waga(a) - waga(b) : 0) || a.nazwa.localeCompare(b.nazwa, 'pl'));
    if (filtrDyp === 'wazne') lista = lista.filter(r => waga(r) < 5);
    if (szukajDyp) lista = lista.filter(r => r.nazwa.toLowerCase().includes(szukajDyp.toLowerCase()));
    const moje = s.sojusze.filter(g => g.czlonkowie.includes(ja));
    const wrogowie = M.wrogowie(s, ja), umowy = M.umowyNarodu(s, ja);
    const place = s.przywileje.filter(p => p.od === ja), biore = s.przywileje.filter(p => p.dla === ja);
    const front = x => { const p = M.postep(s, ja, x); return `<span class="${p > 0 ? 'zielony' : p < 0 ? 'czerwony' : ''}">${p > 0 ? '+' : ''}${Math.round(p)}/100</span>`; };
    const wiersze = lista.map(r => {
      const rel = M.relacja(s, ja, r.id);
      const wojna = M.wWojnie(s, ja, r.id), soj = M.wSojuszu(s, ja, r.id), handel = M.maUmowe(s, ja, r.id);
      const czeka = s.propozycje.some(p => p.od === ja && p.do === r.id);
      const mojSat = M.patron(s, r.id) === ja, mojPat = M.patron(s, ja) === r.id, obcyPat = !mojSat && M.patron(s, r.id);
      const konc = s.koncesje.filter(k => (k.od === r.id && k.dla === ja) || (k.od === ja && k.dla === r.id));
      const status = (wojna ? `<span class="znacznik wojna">wojna ${front(r.id)}</span>` : '') + (mojSat ? '<span class="znacznik sojusz">twój satelita</span>' + (M.kontyngent(s, r.id) ? `<span class="znacznik" title="Kontyngent służy w twojej armii: ${esc(M.opisKontyngentu(M.kontyngent(s, r.id).dal))}">🪖 kontyngent ${Math.max(1, M.kontyngent(s, r.id).do - s.runda)} t.</span>` : '') : mojPat ? '<span class="znacznik wojna">twój patron</span>' : soj ? '<span class="znacznik sojusz">sojusz</span>' : '')
        + (M.pakt(s, ja, r.id) ? `<span class="znacznik sojusz" title="Pakt o nieagresji – jeszcze ${M.pakt(s, ja, r.id).do - s.runda} tur">🕊 pakt ${M.pakt(s, ja, r.id).do - s.runda} t.</span>` : '')
        + (obcyPat ? `<span class="znacznik" title="Państwo satelickie – patron: ${esc(narod(obcyPat).nazwa)}">satelita: ${esc(narod(obcyPat).nazwa)}</span>` : '') + (handel ? '<span class="znacznik">handel</span>' : '')
        + konc.map(k => `<span class="znacznik ${k.dla === ja ? 'sojusz' : 'wojna'}" title="${esc(M.KONCESJE[k.typ].nazwa)} – jeszcze ${k.do - s.runda} tur">${M.KONCESJE[k.typ].ikona} ${k.dla === ja ? 'koncesja' : 'ustępstwo'}</span>`).join('')
        + (M.sankcjeOd(s, ja).some(x => x.cel === r.id) ? `<span class="znacznik wojna" title="Twoje sankcje – do tury ${M.sankcjeOd(s, ja).find(x => x.cel === r.id).do}">🚫 twoje sankcje</span>` : '')
        + (M.sankcjeOd(s, r.id).some(x => x.cel === ja) ? '<span class="znacznik wojna" title="Jego sankcje na ciebie">🚫 sankcje na ciebie</span>' : '')
        + (M.blokujeTranzyt(s, ja, r.id) ? '<span class="znacznik" title="Blokujesz tranzyt jego dostaw koleją przez twój kraj">⛔ tranzyt</span>' : '')
        + (M.blokujeTranzyt(s, r.id, ja) ? '<span class="znacznik wojna" title="Blokuje tranzyt twoich dostaw koleją">⛔ blokuje tranzyt</span>' : '')
        + (M.opozycjaNarodu(s, ja).includes(r.id) ? '<span class="znacznik" title="Finansujesz tu opozycję">🔥 opozycja</span>' : '')
        + (M.placowka(s, ja, r.id) ? `<span class="znacznik sojusz" title="Twoja placówka w tym państwie">🏛 ${esc(M.ZASADY.placowki[M.placowka(s, ja, r.id).rodzaj].nazwa.toLowerCase())}</span>` : '')
        + (M.placowka(s, r.id, ja) ? `<span class="znacznik" title="Placówka tego państwa u ciebie">🏛 jego ${esc(M.ZASADY.placowki[M.placowka(s, r.id, ja).rodzaj].nazwa.toLowerCase())}</span>` : '');
      const nk = M.naukowcy(s, ja, r.id), plac = M.placowka(s, ja, r.id);
      const akcje = wojna
        ? `<button class="maly wojna" data-atak="${r.id}">⚔ Działania wojenne</button><button class="maly" data-pokoj="${r.id}" ${czeka ? 'disabled' : ''}>🕊 Pokój</button>${M.partnerAtaku(s, ja, r.id) ? `<span class="znacznik sojusz">razem z: ${esc(narod(M.partnerAtaku(s, ja, r.id)).nazwa)}</span>` : M.sojusznicy(s, ja).some(x => !M.wWojnie(s, x, r.id)) ? `<button class="maly" data-wspolny="${r.id}" title="Poproś sojusznika, by uderzył razem z tobą (${Math.round(M.ZASADY.wspolny.czesc * 100)}% jego piechoty i sprzętu lądowego)">🤝 Wspólny atak</button>` : ''}`
        : (() => {
          const glowne = soj
            ? `<button class="maly glowny" data-prosba="${r.id}" ${N.prosby[r.id] && s.runda - N.prosby[r.id] < M.ZASADY.prosba.tury ? 'disabled title="Niedawno prosiłeś o pomoc"' : `title="Sojusznik da pieniądze i brakujący surowiec, a w czasie wojny przyśle mały kontyngent na ${M.ZASADY.pomocSojusznika.kontyngent.tury} tury – sam nie wypowie wojny"`}>🆘 Poproś o pomoc</button>${mojSat ? `<button class="maly glowny" data-satelita="${r.id}">⛓ Rozkazy</button>` : ''}${mojSat || mojPat ? przyciskKontyngentu(r.id) : ''}<button class="maly" data-negocjuj="${r.id}">Negocjuj</button>`
            : `<button class="maly" data-negocjuj="${r.id}">Negocjuj</button><button class="maly" data-kontrakt="${r.id}" title="Kontrakt surowcowy z tym państwem">📦 Kontrakt</button>`;
          const wsp = [
            soj ? (mojSat ? `<button class="maly" data-uwolnij="${r.id}">Uwolnij</button>` : mojPat ? '' : `<button class="maly" data-zerwij="${r.id}">Zerwij sojusz</button>`)
              : `<button class="maly" data-sojusz="${r.id}" ${czeka ? 'disabled' : ''}>Sojusz</button>${M.pakt(s, ja, r.id) ? '' : `<button class="maly" data-pakt="${r.id}" ${czeka ? 'disabled' : ''} title="Pakt o nieagresji na ${M.ZASADY.pakt.tury} tur: żadnej wojny między wami, relacje rosną co turę">Pakt</button>`}`,
            handel ? `<button class="maly" data-zerwij-umowe="${r.id}">Zerwij handel</button>` : `<button class="maly" data-umowa="${r.id}" ${czeka ? 'disabled' : ''}>Handel</button>`,
            `<button class="maly" data-dar="${r.id}">Pomoc</button>`,
            soj ? `<button class="maly" data-kontrakt="${r.id}" title="Kontrakt surowcowy z tym państwem">📦 Kontrakt</button>` : '',
            `<button class="maly" data-placowka="${r.id}" title="Konsulat albo ambasada: otwórz, ulepsz albo zamknij">🏛 Placówki</button>`,
            `<button class="maly" data-naukowcy="${r.id}" ${nk.ok ? '' : 'disabled'} title="${nk.ok ? `Technologia +${M.liczba(nk.zysk * M.DZIALY.technologia.jedn.krok, 1)} tys. naukowców za ${kasa(nk.koszt)}; relacje −${M.ZASADY.naukowcy.relacje}` : 'Naukowcy: ' + esc(nk.powod)}">🔬 Naukowcy</button>`,
            soj && M.mocarstwo(s, r.id) && M.sankcjeOd(s, ja).length ? `<button class="maly" data-wsp-sankcje="${r.id}" title="Poproś sojusznika o dołączenie do twoich sankcji">🤝 Wspólne sankcje</button>` : ''
          ].join('');
          const nacisk = [
            M.mocarstwo(s, ja) && !mojSat && !mojPat ? (M.sankcjeOd(s, ja).some(x => x.cel === r.id) ? `<button class="maly" data-znies="${r.id}" title="Relacje +${M.ZASADY.sankcje.znies}">Znieś sankcje</button>` : `<button class="maly wojna" data-sankcje="${r.id}" title="Na ${M.ZASADY.sankcje.tury} tur: jego podatki −${Math.round(M.ZASADY.sankcje.podatki * 100)}% za każde mocarstwo w koalicji (najwyżej −${Math.round(M.ZASADY.sankcje.max * 100)}%), bez kontraktów i umów; relacje −${M.ZASADY.sankcje.relacje}">🚫 Sankcje</button>`) : '',
            sasiedzi.has(r.id) && !soj ? `<button class="maly" data-tranzyt="${r.id}" title="Dostawy koleją przez twój kraj do i od tego państwa: zablokowane jadą turę dłużej i drożeją o ${Math.round(M.ZASADY.tranzyt.cena * 100)}%; relacje −${M.ZASADY.tranzyt.relacje}">${M.blokujeTranzyt(s, ja, r.id) ? 'Odblokuj tranzyt' : '⛔ Tranzyt'}</button>` : '',
            mojPat || (soj && !mojSat) ? '' : `<button class="maly wojna" data-ultimatum="${r.id}" title="Zażądaj koncesji pod groźbą ataku">Ultimatum</button>`,
            M.mocarstwo(s, ja) && !soj && !mojPat ? `<button class="maly wojna" data-szykuj="${r.id}" title="Przygotowanie ataku i wspólny atak z sojusznikami przed wypowiedzeniem wojny">🎯 Szykuj atak</button>` : '',
            `<button class="maly wojna" data-wojna="${r.id}" ${M.wojnaDozwolona(s) ? '' : `disabled title="Pokój na start: wojnę można wypowiedzieć od tury ${M.ZASADY.pokojStart + 1}"`}>${mojPat ? 'Bunt' : 'Wojna'}</button>`
          ].join('');
          return glowne + `<details class="wiecej"><summary title="Pozostałe działania">⋯ Więcej</summary><div class="wiecej-menu"><small>Współpraca</small><div>${wsp}</div>${nacisk ? `<small>Nacisk</small><div>${nacisk}</div>` : ''}</div></details>`;
        })();
      return `<tr><td>${kropka(r.kolor)}${esc(r.nazwa)} ${r.gracz === 'czlowiek' ? '<span class="znacznik ja">gracz</span>' : ''} ${sasiedzi.has(r.id) ? '<span class="wyciszony" title="sąsiad">◆</span>' : ''}${WO.znakRywala(r.id)}</td>
        <td>${(q => q ? q.v + zTury(q.R) : nieznaneKrotko('dyplomacja'))(potegaDla(r.id))}</td><td>${(q => q ? M.silaPkt(q.v) + zTury(q.R) : nieznaneKrotko('wojsko'))(silaDla(r.id))}</td>
        <td class="${rel > 20 ? 'zielony' : rel < -20 ? 'czerwony' : ''}">${rel > 0 ? '+' : ''}${rel}</td>
        <td>${status}</td><td class="akcje">${akcje}</td></tr>`;
    }).join('');
    const o = okno(`
      <h2>${ikona("dyplomacja")} Dyplomacja ${temat('relacje', 'Relacje')} ${temat('sojusze', 'Sojusze')} ${temat('umowy', 'Umowy')} ${temat('sankcje', 'Sankcje')}</h2>
      ${WO.zakladkiDyplomacji('panstwa')}
      ${propozycjeHtml(s, ja)}
      <h3 class="sekcja">🧭 Twoja sytuacja</h3>
      <div class="podsumowanie">
        ${M.patron(s, ja) ? `<div class="rzad"><button class="maly glowny" id="d-wykup" title="Oddajesz patronowi na stałe ${Math.round(M.ZASADY.niezaleznosc.wykup * 100)}% firm i fabryk – budynki zostają na miejscu, ale pracują dla niego">🕊 Wykup niezależność</button></div>` : ''}
        <div><span class="wyciszony">Sojusze:</span> ${moje.length ? moje.map(g => esc(g.nazwa)).join(', ') : 'brak'}</div>
        ${M.patron(s, ja) ? `<div class="czerwony">⛓ Jesteś państwem satelickim – patron: ${esc(narod(M.patron(s, ja)).nazwa)}. ${temat('satelity')}</div>` : ''}
        ${M.satelityNarodu(s, ja).length ? `<div><span class="wyciszony">Twoje państwa satelickie:</span> ${M.satelityNarodu(s, ja).map(x => `<button class="maly" data-satelita="${x}">⛓ ${esc(narod(x).nazwa)} · ${kasa(M.zPodatkowSatelity(s, ja, x))}${M.nakazy(s, ja, x).op ? ` · <span class="${M.szansaPowstania(s, ja, x) ? 'czerwony' : ''}">opór ${Math.round(M.nakazy(s, ja, x).op)}</span>` : ''}</button>`).join(' ')}</div>` : ''}
        <div><span class="wyciszony">Przyjazne państwa (relacje +${M.ZASADY.przyjazn.prog} i więcej):</span> ${M.przyjaciele(s, ja).length ? `<span class="zielony">${M.przyjaciele(s, ja).length} → podatki +${Math.round(100 * M.ZASADY.przyjazn.podatki * Math.min(M.ZASADY.przyjazn.max, M.przyjaciele(s, ja).length))}%</span>` : 'brak'} <span class="info-i" title="Każde daje +${Math.round(M.ZASADY.przyjazn.podatki * 100)}% podatków (najwyżej ${M.ZASADY.przyjazn.max}), nie nęka cię operacjami, a umowa handlowa przy relacjach +${M.ZASADY.przyjazn.umowaProg} jest warta półtorej">ⓘ</span></div>
        <div><span class="wyciszony">Wojny:</span> ${wrogowie.length ? wrogowie.map(w => `<span class="czerwony">${esc(narod(w).nazwa)}</span> (front ${front(w)})`).join(', ') : 'brak'}</div>
        <div><span class="wyciszony">Umowy handlowe (${umowy.length}/${M.limitUmow(s, ja)}):</span> ${umowy.length ? umowy.map(x => esc(narod(x).nazwa)).join(', ') + ` <span class="zielony">→ podatki +${Math.round(100 * M.premiaHandlowa(s, ja))}%, +${umowy.length * M.ZASADY.kontrakty.umowa} do limitu kontraktów, kontrakty u partnerów −${Math.round(100 * M.ZASADY.kontrakty.rabatUmowy)}%</span>` : 'brak'}${M.szlakZablokowany(s, ja) ? ' <span class="czerwony">🚫 twój szlak morski jest zablokowany – dochód z umów o połowę mniejszy</span>' : ''}</div>
        <div><span class="wyciszony">Placówki dyplomatyczne:</span> ${(() => { const pl = M.placowkiNarodu(s, ja), a = pl.filter(p => p.rodzaj === 'ambasada').length; return pl.length ? `${a} ${a === 1 ? 'ambasada' : 'ambasad'}, ${pl.length - a} ${pl.length - a === 1 ? 'konsulat' : 'konsulatów'} <span class="zielony">→ siła dyplomacji ${esc(M.fmtDzial('dyplomacja', N.d.dyplomacja + ((N.ul || {}).dyplomacja || 0)))}</span>` : 'brak – otwórz konsulat albo ambasadę przyciskiem 🏛 przy państwie'; })()}</div>
        <div><span class="wyciszony">Obce placówki u ciebie:</span> ${obcePlacowkiHtml()} ${temat('placowki')}</div>
        <div><span class="wyciszony">Firmy zagraniczne:</span> twoje za granicą: ${(s.inwestycje || []).filter(i => i.od === ja).length}, obce u ciebie: ${M.inwestycjeW(s, ja).length} <button class="maly" id="d-inw">${sym(M.ZNAKI.inwestycja, 15)} Inwestuj</button></div>
        ${place.length || biore.length ? `<div><span class="wyciszony">Przywileje:</span> ${biore.map(p => `<span class="zielony">od ${esc(narod(p.od).nazwa)} (do ${p.do - s.runda} tur)</span>`).concat(place.map(p => `<span class="czerwony">dla ${esc(narod(p.dla).nazwa)} (do ${p.do - s.runda} tur)</span>`)).join(', ')}</div>` : ''}
      </div>
      <h3 class="sekcja">🌍 Państwa</h3>
      <div class="rzad" style="margin-bottom:8px">
        <select id="d-filtr"><option value="wazne">Wrogowie, sojusznicy, sąsiedzi, partnerzy i mocarstwa</option><option value="wszystkie">Wszystkie państwa</option></select>
        <input type="search" id="d-szukaj" placeholder="Szukaj państwa…" value="${esc(szukajDyp)}" style="flex:1">
        <button id="d-ciesniny">⚓ Cieśniny i blokady</button>
      </div>
      <table class="tabela"><thead><tr><th>Państwo</th><th title="Potęga">⭐</th><th title="Siła wojska">🪖</th><th>Relacje</th><th>Status</th><th></th></tr></thead><tbody>${wiersze || '<tr><td colspan="6" class="wyciszony">Brak państw</td></tr>'}</tbody></table>`, { klasa: 'szerokie wp-okno kr-okno' });
    obsluzPropozycje(o, () => dyplomacja()); WO.obsluzRywali(o);
    o.querySelector('#d-filtr').value = filtrDyp;
    o.querySelector('#d-filtr').onchange = e => { filtrDyp = e.target.value; dyplomacja(); };
    const szuk = o.querySelector('#d-szukaj');
    szuk.oninput = () => { szukajDyp = szuk.value; clearTimeout(szuk._t); szuk._t = setTimeout(() => { if (!szuk.isConnected) return; dyplomacja(); const n = $('#d-szukaj'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 300); };
    o.querySelector('#d-ciesniny').onclick = ciesniny;
    o.querySelector('#d-inw').onclick = () => sklep('budowa', null, 'firmy-zagr');
    const akcja = (atr, f) => o.querySelectorAll(`[data-${atr}]`).forEach(b => b.onclick = () => f(b.getAttribute('data-' + atr)));
    akcja('wojna', async cel => {
      const dolacza = M.sojusznicy(s, cel).filter(x => x !== ja && !M.wSojuszu(s, x, ja));
      const tekst = `Wypowiedzieć wojnę: ${narod(cel).nazwa}?\n\nTwoja siła wojska: ${M.silaPkt(M.silaWojska(s, ja))} pkt, jego: ${M.silaPkt(M.silaWojska(s, cel))} pkt (obrońca ma +${Math.round((M.premiaObroncy(s, cel) - 1) * 100)}%).${M.ochronaStartu(s, ja) ? '\n\n🛡️ Stracisz ochronę na start.' : ''}`
        + (dolacza.length ? `\n\nPo jego stronie do wojny wejdą sojusznicy:\n• ${dolacza.map(x => narod(x).nazwa).join('\n• ')}` : '\n\nNie ma sojuszników, którzy by go bronili.')
        + (M.styk(s, ja, cel) ? '' : '\n\nNie macie wspólnej granicy – nie zdobędziesz terytorium. Kto doprowadzi front do 100, wygrywa wojnę: pokonany kapituluje i płaci kontrybucję, a ty wybierasz, czy wcielić cały kraj, czy zostawić go jako satelitę.')
        + WO.lupTekst(cel)
        + (M.wSojuszu(s, ja, cel) ? '\n\nUwaga: to twój sojusznik – zerwiesz sojusz!' : '')
        + (M.pakt(s, ja, cel) ? `\n\nUwaga: macie pakt o nieagresji! Złamanie go kosztuje ${M.ZASADY.pakt.stabilnosc * 5}% poparcia i ${M.ZASADY.pakt.opinia} punktów relacji ze wszystkimi mocarstwami.` : '');
      if (await pytaj(tekst, { tak: 'Wypowiedz wojnę', grozne: true, ikona: '⚔️' })) { wykonaj({ typ: 'wojna', cel }); dyplomacja(); }
    });
    akcja('ultimatum', cel => ultimatum(cel)); akcja('szykuj', cel => WO.szykujAtak(cel)); akcja('satelita', cel => WO.satelita(cel));
    akcja('uwolnij', cel => pytaj(`Uwolnić ${narod(cel).nazwa} z zależności?\n\nPrzestanie płacić trybut, relacje +40.`, { tak: 'Uwolnij', ikona: '🕊️' }).then(ok => { if (ok) { wykonaj({ typ: 'uwolnij', cel }); dyplomacja(); } }));
    akcja('kontyngent', cel => prosOKontyngent(cel).then(ok => { if (ok) dyplomacja(); }));
    akcja('sojusz', cel => negocjacje(cel, true));   // sojusz z warunkami: w negocjacjach można dołożyć zapłatę
    akcja('umowa', cel => { wykonaj({ typ: 'umowa', cel }); dyplomacja(); });
    akcja('pakt', cel => { wykonaj({ typ: 'pakt', cel }); dyplomacja(); });
    akcja('pokoj', cel => { wykonaj({ typ: 'pokoj', cel }); dyplomacja(); });
    akcja('zerwij', cel => pytaj(`Zerwać sojusz z państwem ${narod(cel).nazwa}?\n\nRelacje się pogorszą.`, { tak: 'Zerwij sojusz', grozne: true, ikona: '🤝' }).then(ok => { if (ok) { wykonaj({ typ: 'zerwij', cel }); dyplomacja(); } }));
    akcja('zerwij-umowe', cel => pytaj(`Zerwać umowę handlową z państwem ${narod(cel).nazwa}?\n\nRelacje się pogorszą.`, { tak: 'Zerwij umowę', grozne: true, ikona: '📜' }).then(ok => { if (ok) { wykonaj({ typ: 'zerwijUmowe', cel }); dyplomacja(); } }));
    akcja('negocjuj', cel => negocjacje(cel));
    akcja('atak', cel => wojna(cel));
    akcja('dar', cel => pomoc(cel));
    akcja('prosba', cel => { wykonaj({ typ: 'prosba', cel }); dyplomacja(); });
    akcja('placowka', cel => placowkaOkno(cel));
    akcja('wyrzuc', cel => zamknijPlacowke(cel, true).then(() => dyplomacja()));
    akcja('naukowcy', async cel => { const w = M.naukowcy(s, ja, cel); if (await pytaj(`Sprowadzić naukowców z państwa ${narod(cel).nazwa}?\n\nTwoja technologia +${M.liczba(w.zysk * M.DZIALY.technologia.jedn.krok, 1)} tys. naukowców, stypendia ${kasa(w.koszt)}.\nTam ubędzie ${M.liczba(M.ZASADY.naukowcy.strata * M.DZIALY.technologia.jedn.krok, 1)} tys., relacje −${M.ZASADY.naukowcy.relacje}. Z tego samego państwa znów za ${M.ZASADY.naukowcy.przerwa} tury.`, { tak: 'Sprowadź', ikona: '🔬' })) { wykonaj({ typ: 'naukowcy', cel }); dyplomacja(); } });
    akcja('kontrakt', cel => oknoKart('rynek', null, cel));
    akcja('sankcje', async cel => { if (await pytaj(`Nałożyć sankcje na: ${narod(cel).nazwa}?\n\nKontrakty i umowy handlowe między wami się kończą, relacje −${M.ZASADY.sankcje.relacje}.${M.traktat(UI.stan, UI.ja, cel) ? ' To twój sojusznik: sojusz się skończy.' : ''}`, { tak: 'Nałóż sankcje', grozne: true, ikona: '🚫' })) { wykonaj({ typ: 'sankcje', cel }); dyplomacja(); } });
    akcja('znies', cel => { wykonaj({ typ: 'zniesSankcje', cel }); dyplomacja(); });
    akcja('tranzyt', cel => { wykonaj({ typ: 'tranzyt', cel }); dyplomacja(); });
    akcja('wspolny', cel => wybierzPanstwo(`🤝 Wspólny atak na: ${narod(cel).nazwa}`, 'sojusze',
      M.sojusznicy(s, ja).filter(x => !M.wWojnie(s, x, cel) && !M.wSojuszu(s, x, cel)), x => { wykonaj({ typ: 'wspolnyAtak', sojusznik: x, cel }); dyplomacja(); }));
    akcja('wsp-sankcje', soj => wybierzPanstwo(`🤝 Wspólne sankcje z: ${narod(soj).nazwa}`, 'sankcje',
      M.sankcjeOd(s, ja).map(x => x.cel).filter(x => !M.sankcjeOd(s, soj).some(y => y.cel === x)), cel => { wykonaj({ typ: 'wspolneSankcje', sojusznik: soj, cel }); dyplomacja(); }));
    const wyk = o.querySelector('#d-wykup');
    if (wyk) wyk.onclick = async () => { if (await pytaj(`Wykupić niezależność?\n\nPatron dostanie na stałe ${Math.round(M.ZASADY.niezaleznosc.wykup * 100)}% twoich firm i fabryk.`, { tak: 'Wykup', ikona: '🗽' })) { wykonaj({ typ: 'wykup' }); dyplomacja(); } };
    if (skupNa) szukajDyp = '';
  }

  // co daje gospodarzowi cudza ambasada albo konsulat
  // zamknięcie placówki: swojej w państwie cel albo (cudza) placówki państwa cel u siebie
  async function zamknijPlacowke(cel, cudza) {
    const s = UI.stan, ja = UI.ja, p = cudza ? M.placowka(s, cel, ja) : M.placowka(s, ja, cel), R = M.ZASADY.placowki;
    if (!p) return;
    const co = R[p.rodzaj].nazwa.toLowerCase();
    const tekst = cudza ? `Zamknąć placówkę (${co}) państwa ${narod(cel).nazwa} u siebie?\n\nRelacje −${R.wyrzucenie[p.rodzaj]}, tracisz korzyści gospodarza.` : `Zamknąć swoją placówkę (${co}) w państwie ${narod(cel).nazwa}?\n\nWraca ${kasa(M.zwrotPlacowki(p))}, relacje −5, siła dyplomacji spadnie.`;
    if (await pytaj(tekst, { tak: 'Zamknij', grozne: true, ikona: '🏛️' })) wykonaj({ typ: 'zamknijPlacowke', cel, cudza });
  }
  // lista obcych placówek w moim państwie (Dyplomacja i panel mojego państwa)
  function obcePlacowkiHtml(krotko) {
    const s = UI.stan, l = M.placowkiW(s, UI.ja), pr = M.premiaGospodarza(s, UI.ja);
    if (!l.length) return krotko ? '' : 'brak';
    return `<span class="zielony">podatki +${M.liczba(pr * 100, 1)}%</span> ${l.map(p => `<span class="obca-placowka">${sym(M.ZNAKI[p.rodzaj], 14)} ${esc(narod(p.kto).nazwa)} <button class="maly" data-wyrzuc="${p.kto}" title="Zamknij placówkę: ${esc(M.ZASADY.placowki[p.rodzaj].nazwa.toLowerCase())} · relacje −${M.ZASADY.placowki.wyrzucenie[p.rodzaj]}">✕</button></span>`).join(' ')}`;
  }

  // Placówka dyplomatyczna w wybranym państwie: konsulat albo ambasada (konsulat można podnieść do ambasady)
  function placowkaOkno(cel) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), C = narod(cel), R = M.ZASADY.placowki, jest = M.placowka(s, ja, cel), jego = M.placowka(s, cel, ja), rel = M.relacja(s, ja, cel);
    const wiersz = r => {
      const P = R[r], k = M.kosztPlacowki(s, ja, r, cel);
      const powod = jest && (jest.rodzaj === r || (r === 'konsulat' && jest.rodzaj === 'ambasada')) ? 'już masz' : jest && r === 'konsulat' ? 'masz już konsulat' : M.wWojnie(s, ja, cel) ? 'trwa wojna' : rel < R.minRelacje ? `relacje poniżej ${R.minRelacje}` : k === null ? '–' : N.skarb < k ? 'za mało pieniędzy' : '';
      return `<tr><td>${sym(M.ZNAKI[r])} <b>${esc(P.nazwa)}</b></td>
        <td style="white-space:nowrap">${k === null ? '–' : kasa(k)}${jest && jest.rodzaj === 'konsulat' && r === 'ambasada' ? '<div class="opis">dopłata do konsulatu</div>' : ''}</td>
        <td class="akcje"><button class="maly glowny" data-otworz="${r}" ${powod ? 'disabled' : ''}>${powod || 'Otwórz'}</button></td></tr>`;
    };
    const o = okno(`<h2>🏛️ Placówki: ${kropka(C.kolor)}${esc(C.nazwa)} ${temat('placowki')}</h2>
      <div class="szansa">Masz tam: <b>${jest ? esc(R[jest.rodzaj].nazwa.toLowerCase()) : 'nic'}</b> · relacje ${rel > 0 ? '+' : ''}${rel} · twoich placówek: ${M.placowkiNarodu(s, ja).length} (każda następna droższa o ${Math.round(R.wzrost * 100)}%)
        ${jest ? `<div style="margin-top:6px"><button class="maly" id="pl-zamknij">Zamknij swoją placówkę · wraca ${kasa(M.zwrotPlacowki(jest))}, relacje −5</button></div>` : ''}</div>
      <table class="tabela"><tbody>${wiersz('konsulat')}${wiersz('ambasada')}</tbody></table>
      ${jego ? `<div class="szansa"><b>U ciebie działa: ${esc(R[jego.rodzaj].nazwa.toLowerCase())} państwa ${esc(C.nazwa)}</b>
        <button class="maly wojna" id="pl-wyrzuc">Zamknij tę placówkę · relacje −${R.wyrzucenie[jego.rodzaj]}</button></div>` : `<div class="opis">${esc(C.nazwa)} nie ma placówki u ciebie.</div>`}
      <div class="stopka"><button id="pl-wroc">← Dyplomacja</button></div>`, { klasa: 'srednie' });
    o.querySelectorAll('[data-otworz]').forEach(b => b.onclick = () => { wykonaj({ typ: 'placowka', cel, rodzaj: b.dataset.otworz }); placowkaOkno(cel); });
    const zP = o.querySelector('#pl-zamknij'), wP = o.querySelector('#pl-wyrzuc');
    if (zP) zP.onclick = () => zamknijPlacowke(cel, false).then(() => placowkaOkno(cel));
    if (wP) wP.onclick = () => zamknijPlacowke(cel, true).then(() => placowkaOkno(cel));
    o.querySelector('#pl-wroc').onclick = () => dyplomacja();
  }

  // Ultimatum: koncesja gospodarcza, polityczna albo wojskowa pod groźbą ataku
  function ultimatum(cel) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), C = narod(cel), R = M.ZASADY.koncesje;
    const prz = M.przewaga(s, ja, cel), szansa = M.szansaUltimatum(s, ja, cel);
    const przerwa = N.ultimata[cel] && s.runda - N.ultimata[cel] < R.przerwa ? R.przerwa - (s.runda - N.ultimata[cel]) : 0;
    const powod = prz < R.przewaga ? 'za słaba groźba' : N.ult === s.runda ? 'jedno na turę' : przerwa ? `za ${przerwa} tur` : M.wWojnie(s, ja, cel) ? 'trwa wojna' : '';
    const wiersze = Object.entries(M.KONCESJE).map(([r, K]) => {
      const juz = s.koncesje.find(k => k.od === cel && k.dla === ja && k.typ === r);
      const wybor = r === 'embargo' ? `<div class="opis">z kim ma przestać handlować: <select id="u-na">${zywi(ja).filter(x => x !== cel).map(x => `<option value="${x}">${esc(narod(x).nazwa)}</option>`).join('')}</select></div>`
        : r === 'gospodarcza' ? `<div class="opis">surowiec: <select id="u-s"><option value="">najcenniejszy z jego wydobycia</option>${M.surowceSwiata(s).map(x => `<option value="${x}">${esc(M.SUROWCE[x].nazwa)}</option>`).join('')}</select></div>` : '';
      return `<tr><td>${K.ikona} <b>${esc(K.nazwa)}</b>${wybor}</td>
        <td class="akcje"><button class="maly wojna" data-zadaj="${r}" ${powod || juz ? 'disabled' : ''}>${juz ? `obowiązuje jeszcze ${juz.do - s.runda} tur` : powod || 'Postaw ultimatum'}</button></td></tr>`;
    }).join('');
    const o = okno(`<h2>${ikona("dziennik")} Ultimatum: ${kropka(C.kolor)}${esc(C.nazwa)} ${temat('ultimatum')}</h2>
      <div class="szansa">Twoja siła wobec jego obrony (razem z sojusznikami i premią obrońcy): ${M.widziWszystko(s, ja, cel) || M.raport(s, ja, cel, 'wojsko') ? `<b class="${prz >= R.przewaga ? 'zielony' : 'czerwony'}">×${M.liczba(prz, 2)}</b> <span class="wyciszony">– groźba jest wiarygodna od ×${M.liczba(R.przewaga, 1)}</span>` : `<b class="${prz >= R.przewaga ? 'zielony' : 'czerwony'}">${prz >= R.przewaga ? 'groźba wiarygodna' : 'groźba niewiarygodna'}</b> <span class="wyciszony">(ocena sztabu – dokładnie po zwiadzie wojskowym)</span>`}<br>
        Szansa, że ustąpi: <b class="${szansa >= 0.5 ? 'zielony' : 'czerwony'}">${Math.round(szansa * 100)}%</b></div>
      <table class="tabela"><tbody>${wiersze}</tbody></table>
      <div class="stopka"><button id="u-wroc">← Dyplomacja</button></div>`, { klasa: 'srednie' });
    o.querySelectorAll('[data-zadaj]').forEach(b => b.onclick = () => {
      const r = b.dataset.zadaj, a = { typ: 'ultimatum', cel, rodzaj: r };
      if (r === 'embargo') a.na = o.querySelector('#u-na').value;
      if (r === 'gospodarcza' && o.querySelector('#u-s').value) a.s = o.querySelector('#u-s').value;
      wykonaj(a); ultimatum(cel);
    });
    o.querySelector('#u-wroc').onclick = () => dyplomacja();
  }

  // wymagany sprzęt do działania albo operacji – zielony, gdy go masz, czerwony, gdy brakuje
  function wymaganiaHtml(wym) {
    if (!wym) return '';
    const s = UI.stan, ma = M.maSprzetu(s, UI.ja, wym), piech = wym.typy.every(t => M.SPRZET[t].piechota);
    return `<div class="opis ${ma >= wym.ile ? 'zielony' : 'czerwony'}">wymaga: ${wym.ile}${piech ? ' tys.' : ' szt.'} – ${wym.typy.map(t => GM.znak('sprzet', t, 16) + esc(M.nazwaSprzetu(s, t))).join(' / ')} <span class="wyciszony">(masz ${ma})</span></div>`;
  }
  // Małe okno zamówienia sprzętu, którego brakuje do działania albo operacji (wym = { typy, ile }); wroc = okno, do którego wraca
  function oknoZamowienia(wym, wroc) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), brakuje = Math.max(1, wym.ile - M.maSprzetu(s, ja, wym));
    const wKol = typ => zamowieniaDla(s, ja).reduce((a, { z }) => a + (z.typ === typ ? z.zostalo : 0), 0);
    const wiersze = wym.typy.map(typ => {
      const S = M.SPRZET[typ], tech = M.wymaganaTechnologia(typ), zna = M.znaTechnologie(s, ja, typ), wlasna = N.bud[S.fab] > 0 && zna;
      const sprz = S.piechota ? [] : M.sprzedawcy(s, ja, typ).sort((a, b) => M.cenaSprzetu(s, ja, typ, a) - M.cenaSprzetu(s, ja, typ, b));
      const zrodla = (wlasna ? [''] : []).concat(sprz);
      const opis = `${GM.znak('sprzet', typ, 24)} <b>${esc(M.nazwaSprzetu(s, typ))}</b><div class="opis">masz ${S.piechota ? stanDzialu(N, 'wojsko', true) : M.ileSprzetu(N, typ)}${wKol(typ) ? ` · w produkcji ${wKol(typ)}` : ''}${tech ? ` · technologia wojska: ${esc(M.fmtTw(tech))}${zna ? '' : ' <span class="czerwony">(za mało – tylko import)</span>'}` : ''}</div>`;
      if (!zrodla.length) return `<tr><td>${opis}</td><td class="wyciszony">${S.piechota ? 'potrzebne koszary' : N.bud[S.fab] && !zna ? 'za niska technologia wojska, brak eksportera' : 'nie masz fabryki, brak eksportera'}</td></tr>`;
      return `<tr><td>${opis}</td><td><div class="kontrakt-form" data-zam="${typ}"><label>${S.piechota ? 'tys. żołnierzy' : 'sztuk'} <input type="number" min="1" step="1" value="${brakuje}" data-ile></label>
        <select data-od>${zrodla.map(x => `<option value="${x}">${x ? esc(narod(x).nazwa) : 'twoja fabryka'} – ${kasa(M.cenaSprzetu(s, ja, typ, x || null) * doplataN(N))}/szt.</option>`).join('')}</select>
        <button class="maly glowny" data-zamow-teraz>Zamów</button><div class="opis" data-koszt></div></div></td></tr>`;
    }).join('');
    const o = okno(`<h2>🛒 Zamów brakujący sprzęt</h2>
      <div class="szansa">Potrzeba razem: <b>${wym.ile}</b> ${wym.typy.every(t => M.SPRZET[t].piechota) ? 'tys.' : 'szt.'} (${wym.typy.map(t => esc(M.nazwaSprzetu(s, t))).join(' / ')}) · masz <b>${M.maSprzetu(s, ja, wym)}</b> · skarbiec ${ikona("skarb")} ${kasa(N.skarb)}</div>
      <table class="tabela"><tbody>${wiersze}</tbody></table>
      <div class="stopka"><button id="zm-wroc">← Wróć</button></div>`, { klasa: 'srednie' });
    o.querySelectorAll('[data-zam]').forEach(f => {
      const typ = f.dataset.zam, S = M.SPRZET[typ], ile = f.querySelector('[data-ile]'), od = f.querySelector('[data-od]'), koszt = f.querySelector('[data-koszt]');
      const licz = () => { const q = Math.max(1, Math.floor(+ile.value || 1)), prod = od.value || ja, k = M.kosztZamowienia(s, ja, typ, q, prod) || { pieniadze: 0, sur: {} };
        koszt.textContent = `razem ${kasa(k.pieniadze)}${Object.entries(k.sur).map(([x, w]) => ` · ${M.SUROWCE[x].nazwa.toLowerCase()} ${ilosc(x, w)}`).join('')} · gotowe za ~${M.czasProdukcji(s, prod, S.fab, S.cena * q)} ${tury(M.czasProdukcji(s, prod, S.fab, S.cena * q))}`; };
      ile.oninput = od.onchange = licz; licz();
      f.querySelector('[data-zamow-teraz]').onclick = () => {
        const w = wykonaj(Object.assign({ typ: 'zamow', sprzet: typ, ile: Math.max(1, Math.floor(+ile.value || 1)) }, od.value ? { od: od.value } : {}));
        if (w.ok) wroc(); else licz();
      };
    });
    o.querySelector('#zm-wroc').onclick = wroc;
  }

  // dodatkowy sprzęt potrzebny ze względu na odległość celu (transport przez morze, eskorta, samoloty dalekiego zasięgu)
  function transportHtml(zas) {
    if (zas.blad) return `<div class="opis czerwony">🚢 ${esc(zas.blad.replace(/^[^:]+: /, ''))}</div>`;
    return zas.wym.length ? `<div class="opis">🚢 cel ${zas.gdzie === 'daleko' ? 'daleko' : 'za morzem'} – do tego:</div>${zas.wym.map(wymaganiaHtml).join('')}` : '';
  }
  // pierwszy brakujący sprzęt: zwykłe wymagania, a potem transport do celu
  function brakujacySprzet(wym, wym2, cel, A) {
    const s = UI.stan, ja = UI.ja, l = [wym, wym2].concat(cel ? M.zasiegOperacji(s, ja, cel, A).wym : []).filter(Boolean);
    return l.find(x => M.brakSprzetu(s, ja, x)) || wym;
  }

  // Działania wojenne przeciw państwu, z którym trwa wojna
  const wojna_ = cel => wojna(cel);
  function wojna(cel) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), C = narod(cel);
    if (!C.zyje || !M.wWojnie(s, ja, cel)) { dyplomacja(); return; }
    const po = M.postep(s, ja, cel), szansa = M.szansaAtaku(s, ja, cel), wyn = M.wynikWojny(s, ja, cel);
    const moja = M.silaNatarcia(s, ja, cel), jego = M.silaObrony(s, cel, ja), przerzut = M.przerzut(s, ja, cel);
    // bez świeżego zwiadu wojskowego (ostatnie ZNA_TUR tur, swój albo sojusznika) liczby wroga zastępuje ocena słowna
    const rw = M.raport(s, ja, cel, 'wojsko'), zna = M.znaSileWojska(s, ja, cel, ZNA_TUR);
    const slowo = q => q >= 1.5 ? '<b class="zielony">wyraźnie silniejszy</b>' : q >= 1.1 ? '<b class="zielony">nieco silniejszy</b>' : q > 0.9 ? '<b>siły wyrównane</b>' : q > 0.67 ? '<b class="czerwony">nieco słabszy</b>' : '<b class="czerwony">wyraźnie słabszy</b>';
    const ocena = `Według sztabu jesteś ${slowo(moja / Math.max(1e-9, jego))} od wroga <span class="wyciszony">(dokładne liczby po zwiadzie wojskowym – panel państwa → Wywiad)</span>`;
    // wojna pozycyjna: postawa, fortyfikacje, wyczerpanie natarcia, sojusznicy, spodziewany ruch frontu na koniec tury
    const mojaPostawa = M.postawa(s, ja, cel), jegoPostawa = M.postawa(s, cel, ja), zmieniona = M.postawaZmieniona(s, ja, cel);
    const fortyfikacje = n => { const l = M.umocnieniaNaFroncie(s, n, n === ja ? cel : ja); return l.length ? `<b class="${n === ja ? 'zielony' : 'czerwony'}">+${Math.round(M.bonusUmocnien(s, n, n === ja ? cel : ja) * 100)}%</b> <span class="wyciszony">(${l.map(u => esc(M.UMOCNIENIA[u.typ].nazwa.toLowerCase())).join(', ')})</span>` : '<span class="wyciszony">brak</span>'; };
    const wycz = Math.round((1 - M.wyczerpanie(s, ja, cel)) * 100), sojMoi = M.silaSojusznikowNaFroncie(s, ja, cel), sojJego = M.silaSojusznikowNaFroncie(s, cel, ja), samo = M.prognozaFrontu(s, ja, cel);
    const pozycyjna = `<div class="postawy"><b>Postawa twoich wojsk:</b>
        ${Object.entries(M.POSTAWY).map(([k, P]) => `<button class="maly ${k === mojaPostawa ? 'glowny' : ''}" data-postawa="${k}" ${k === mojaPostawa || zmieniona ? 'disabled' : ''} title="${esc(P.opis)}">${P.ikona} ${esc(P.nazwa)}</button>`).join(' ')}
        ${zmieniona ? '<span class="wyciszony">zmieniona w tej turze</span>' : ''}
        </div>
      <div>🧱 Fortyfikacje przy froncie: twoje ${fortyfikacje(ja)} · wroga ${fortyfikacje(cel)} <button class="maly" id="w-zbroj">Zbrojenia →</button> <span class="wyciszony">(postawa wroga: ${esc(M.POSTAWY[jegoPostawa].nazwa.toLowerCase())})</span></div>
      ${wycz > 0 ? `<div class="zloty">Wyczerpanie natarcia: −${wycz}% siły.</div>` : ''}
      ${(q => q.length ? `<div>🤝 Pomagają ci bez wojny (liczy się ${Math.round(M.ZASADY.pomocSojusznika.sila * 100)}% ich siły; najwyżej ${M.ZASADY.pomocSojusznika.max}): <b>${q.map(x => esc(narod(x).nazwa)).join(', ')}</b> <span class="wyciszony">– o kontyngent poproś przyciskiem 🆘 w Dyplomacji</span></div>` : '')(M.pomocnicy(s, ja, cel))}
      ${(q => q.length ? `<div>🤝 Wrogowi pomagają bez wojny: <b>${q.map(x => esc(narod(x).nazwa)).join(', ')}</b></div>` : '')(M.pomocnicy(s, cel, ja))}
      ${sojMoi > 0 || sojJego > 0 ? `<div>🤝 Sojusznicy na tym froncie (liczy się ${Math.round(M.ZASADY.wojna.sojusznik * 100)}% siły walczących i ${Math.round(M.ZASADY.pomocSojusznika.sila * 100)}% pomagających): twoi <b>+${M.silaPkt(sojMoi)} pkt</b> · wroga ${zna ? `<b>+${M.silaPkt(sojJego)} pkt</b>` : sojJego > 0 ? '<b>są</b>' : '<b>brak</b>'}</div>` : ''}
      <div>Na koniec tury front ruszy sam ${zna ? `o około <b class="${samo > 0 ? 'zielony' : samo < 0 ? 'czerwony' : ''}">${samo > 0 ? '+' : ''}${samo}</b>` : `<b class="${samo > 0 ? 'zielony' : samo < 0 ? 'czerwony' : ''}">${samo > 0 ? 'raczej na twoją korzyść' : samo < 0 ? 'raczej na korzyść wroga' : 'raczej w miejscu'}</b>`}</div>`;
    const czekaPokoj = s.propozycje.some(p => p.od === ja && p.do === cel && p.typ === 'pokoj');
    // co odpowie komputer na pokój bez warunków i na żądanie zależności (jego decyzja nie zależy od losu)
    const zapowiedz = satelita => {
      if (C.gracz !== 'ai' || !window.MocarstwaAI) return '<span class="wyciszony">odpowie w swojej turze</span>';
      const odp = window.MocarstwaAI.ocenPropozycje(s, Object.assign({ typ: 'pokoj', od: ja, do: cel }, satelita ? { satelita } : {}));
      return odp === true || (odp && odp.zgoda) ? '<span class="zielony">zgodzi się</span>' : `<span class="czerwony">odmówi${odp && odp.powod ? ' – ' + esc(odp.powod) : ''}</span>`;
    };
    const wiersze = Object.entries(M.ATAKI).map(([r, A]) => {
      const k = M.kosztAtaku(s, ja, r, cel), razy = M.ileAtakow(s, ja, r + ':' + cel), uzyte = razy >= M.ZASADY.wojna.powtorzen;
      const pr = A.front ? M.prognozaAtaku(s, ja, cel, r) : null;
      const zas = M.zasiegOperacji(s, ja, cel, A), brakT = zas.wym.find(x => M.brakSprzetu(s, ja, x)), brak = !zas.blad && (M.brakSprzetu(s, ja, A.wym) || brakT);
      const zakaz = zas.blad ? 'poza zasięgiem' : r === 'kontratak' && po >= 0 ? 'tylko gdy przegrywasz' : brakT ? 'brak transportu' : brak ? 'brak sprzętu' : '';
      const nie = uzyte || !!zakaz || N.skarb < k.pieniadze || Object.entries(k.sur).some(([x, q]) => N.sur[x] < q);
      const dobrze = zakaz ? false : r === 'ofensywa' ? moja >= jego : pr ? (r === 'pancerne' ? pr.szansa >= 0.5 : pr.ruch > 0) : szansa >= 0.5;
      const info = zakaz || (!zna ? (dobrze ? 'sztab: warto' : 'sztab: ryzykowne') : r === 'ofensywa' ? `przewaga ×${(moja / jego).toFixed(2)}` : pr ? (r === 'pancerne' ? `szansa ${Math.round(pr.szansa * 100)}%` : `front ok. ${pr.ruch > 0 ? '+' : ''}${pr.ruch}`) : `szansa ${Math.round(szansa * 100)}%`);
      return `<tr><td><div class="nazwa-dane">${A.ikona} <b>${esc(A.nazwa)}</b>${przyciskDanych('atak:' + r + ':' + cel)}</div>${wymaganiaHtml(A.wym)}${transportHtml(zas)}</td><td>${kosztHtml(k, N)}</td>
        <td style="white-space:nowrap" class="${dobrze ? 'zielony' : 'czerwony'}">${info}</td>
        <td class="akcje"><button class="maly wojna" data-rozkaz="${r}" ${nie ? 'disabled' : ''}>${razy ? `Jeszcze raz (${razy}/${M.ZASADY.wojna.powtorzen})` : 'Wydaj rozkaz'}</button>${brak ? `<button class="maly glowny" data-zamow-wym="${r}" title="Zamów brakujący sprzęt">🛒 Zamów</button>` : ''}</td></tr>`;
    }).join('');
    const o = okno(`<h2>${ikona("wojsko")} Wojna: ${kropka(N.kolor)}${esc(N.nazwa)} – ${kropka(C.kolor)}${esc(C.nazwa)} ${temat('wojna', 'Wojna')} ${temat('zasieg', 'Zasięg i transport')} ${temat('satelity', 'Satelity')}</h2>
      <div class="szansa">
        <div class="bilans-frontu"><span>−100</span><div class="skala-frontu" style="--postep:${Math.max(0, Math.min(100, 50 + po / 2))}%"></div><span>+100</span></div>
        Front: <b class="${po > 0 ? 'zielony' : po < 0 ? 'czerwony' : ''}">${po > 0 ? '+' : ''}${Math.round(po)}/100</b>
        ${po >= 95 && M.nietykalny(s, cel) ? '<div class="zloty">☢️ Front nie pójdzie dalej: wroga chronią głowice jądrowe.</div>' : (l => (po >= 95 && l.length ? `<div class="zloty">🏰 Do wygranej ${l.length === 1 ? 'zostało miasto' : `zostały miasta (${l.length})`}: <b>${l.map(m => esc(m.n)).join(', ')}</b>. Każda udana operacja na froncie zajmuje jedno, szturm też.</div>` : ''))(M.miastaNaFroncie(s, ja, cel))}
        <span class="wyciszony">(${M.styk(s, ja, cel) ? 'przy +100 zdobywasz terytorium' : 'przy +100 wróg kapituluje, a ty go wcielasz albo robisz z niego satelitę'})</span>
        · zajęte terytoria: <b class="zielony">${wyn.zajete}</b> · stracone: <b class="czerwony">${wyn.stracone}</b> · ${wyn.tury}. tura wojny<br>
        ${wyn.sporne ? `<span class="${po > 0 ? 'zielony' : 'czerwony'}">Okupacja: ${po > 0 ? 'zajmujesz' : esc(C.nazwa) + ' zajmuje'} ${Math.round(Math.abs(po))}% terytorium „${esc(M.nazwaT(s, wyn.sporne))}” – ${po > 0 ? 'wróg traci' : 'tracisz'} już tę część dochodów z niego.</span><br>` : ''}
        <b>Front ${M.rodzajFrontu(s, ja, cel) === 'lad' ? 'lądowy' : 'morski'}</b><br>
        ${przerzut < 1 ? `<span class="${przerzut < 0.5 ? 'czerwony' : 'zloty'}">🚢 Wróg jest ${M.zasieg(s, ja, cel) === 'daleko' ? 'daleko' : 'za morzem'}: do natarcia masz czym przewieźć tylko ${Math.round(przerzut * 100)}% wojsk (okręty desantowe: ${M.ileSprzetu(N, 'america')} z ${M.ZASADY.transport.front[M.zasieg(s, ja, cel)]}).</span> <button class="maly" id="w-desant">🛒 Zamów okręty</button><br>` : ''}
        ${zna ? `Twoja siła w natarciu: <b>${M.silaPkt(moja)} pkt</b> · siła wroga w obronie: <b>${M.silaPkt(jego)} pkt</b>${zTury(rw && !M.widziWszystko(s, ja, cel) ? rw : null)}<br>
        <span class="wyciszony">Siła rodzajów wojsk (bez mnożników) – ty / wróg:</span> ${M.WOJSKA.map(k => `${ikona(k)} ${M.silaPkt(M.mocRodzaju(s, ja, k) / M.ZASADY.zbrojenia.norma)} / ${M.silaPkt(M.mocRodzaju(s, cel, k) / M.ZASADY.zbrojenia.norma)}`).join(' · ')}` : `Twoja siła w natarciu: <b>${M.silaPkt(moja)} pkt</b> · ${ocena}`}
        ${N.zaop ? '' : '<br><span class="czerwony">Twoje wojsko nie ma zaopatrzenia – walczy z połową siły.</span>'}
        ${pozycyjna}</div>
      ${WO.podbojPanel ? WO.podbojPanel(cel) : ''}
      <h3 class="sekcja">Kierunki frontu ${temat('kierunki')}</h3>${WO.frontPanel(cel)}
      <table class="tabela"><thead><tr><th>Działanie</th><th>Koszt</th><th>Ocena</th><th></th></tr></thead><tbody>${wiersze}</tbody></table>
      ${miastaWojnyHtml(cel)}
      <div class="szansa"><b>🕊 Traktat pokojowy</b>
        ${czekaPokoj ? '<div class="wyciszony" style="margin-top:8px">Twoja propozycja czeka na odpowiedź.</div>' : ''}
        <div class="warunki-pokoju">
          ${WO.konferencjaWiersz(cel)}
          <div><button class="maly" data-pokoj="" ${czekaPokoj ? 'disabled' : ''}>🕊 Pokój bez warunków</button><span>Nikt nikomu nie podlega. ${esc(C.nazwa)}: ${zapowiedz(null)}</span></div>
          <div><button class="maly glowny" data-pokoj="satelita" ${czekaPokoj ? 'disabled' : ''}>⛓ ${esc(C.nazwa)} podporządkowuje się tobie</button><span><b>Ty jesteś patronem</b>, a ${esc(C.nazwa)} – twoim państwem satelickim (płaci ci trybut). ${esc(C.nazwa)}: ${zapowiedz(cel)}</span></div>
          <div><button class="maly wojna" data-pokoj="poddanie" ${czekaPokoj ? 'disabled' : ''}>🏳 Kapitulacja: to TY się poddajesz</button><span class="czerwony"><b>${esc(N.nazwa)} zostaje państwem satelickim</b>, a patronem jest ${esc(C.nazwa)}: płacisz trybut, tracisz sojusze, nie wypowiadasz wojen.</span></div>
        </div></div>
      <div class="stopka"><button data-dow="generalowie">🎖️ Generałowie</button><button id="w-spec">🎯 Operacje specjalne</button><button id="w-ars">${ikona('arsenal')} Broń masowego rażenia</button><button id="w-wroc">← Dyplomacja</button></div>`, { klasa: 'szerokie' });
    o.querySelector('#w-spec').onclick = () => wojska(cel);
    WO.obsluz(o, () => wojna(cel)); WO.frontObsluz(o, cel, () => wojna(cel));
    o.querySelector('#w-ars').onclick = () => WO.arsenal('atak');
    const des = o.querySelector('#w-desant');
    if (des) des.onclick = () => oknoZamowienia({ typy: ['america'], ile: M.ZASADY.transport.front[M.zasieg(s, ja, cel)] }, () => wojna(cel));
    obsluzMiasta(o, () => wojna(cel));
    o.querySelector('#w-zbroj').onclick = () => sklep('zbrojenia');
    o.querySelectorAll('[data-rozkaz]').forEach(b => b.onclick = () => { wykonaj({ typ: 'atak', rodzaj: b.dataset.rozkaz, cel, k: WO.kierunekAtaku(cel) }); wojna(cel); });
    o.querySelectorAll('[data-zamow-wym]').forEach(b => b.onclick = () => oknoZamowienia(brakujacySprzet(M.ATAKI[b.dataset.zamowWym].wym, null, cel, M.ATAKI[b.dataset.zamowWym]), () => wojna(cel)));
    o.querySelectorAll('[data-postawa]').forEach(b => b.onclick = () => { wykonaj({ typ: 'postawa', cel, postawa: b.dataset.postawa }); wojna(cel); });
    o.querySelectorAll('[data-pokoj]').forEach(b => b.onclick = async () => {
      const warunek = b.dataset.pokoj || undefined;
      if (warunek === 'poddanie' && !await pytaj(`KAPITULACJA – to TY się poddajesz.\n\n${N.nazwa} zostanie państwem satelickim, a patronem będzie ${C.nazwa}.\nBędziesz oddawać ${Math.round(M.ZASADY.satelita.trybut * 100)}% podatków, stracisz sojusze i nie wypowiesz żadnej wojny (poza buntem przeciw patronowi).${po > 0 ? `\n\nUWAGA: wygrywasz tę wojnę (front +${Math.round(po)}/100).` : ''}\n\nJeśli chciałeś podporządkować sobie państwo ${C.nazwa}, kliknij Anuluj i wybierz przycisk „${C.nazwa} podporządkowuje się tobie”.`, { tak: 'Kapituluję', grozne: true, ikona: '🏳️' })) return;
      wykonaj({ typ: 'pokoj', cel, warunek }); wojna(cel);
    });
    o.querySelector('#w-wroc').onclick = () => dyplomacja();
  }

  // Wojska lądowe, marynarka, lotnictwo – stan i operacje specjalne (jedna na turę dla każdego rodzaju wojsk)
  let celWojsk = null, szlakWojsk = null;
  function wojska(cel, szlak) {
    const s = UI.stan, ja = UI.ja, N = narod(ja);
    if (cel) { celWojsk = cel; szlakWojsk = M.szlakNarodu(s, cel); }
    if (szlak) szlakWojsk = szlak;
    if (!celWojsk || !narod(celWojsk)?.zyje || celWojsk === ja) celWojsk = M.wrogowie(s, ja)[0] || M.sasiedniNarody(s, ja)[0] || zywi(ja)[0];
    const C = narod(celWojsk), wojna = M.wWojnie(s, ja, celWojsk);
    if (!M.SZLAKI[szlakWojsk]) szlakWojsk = M.szlakNarodu(s, celWojsk);
    const celeSzlaku = M.celeNaSzlaku(s, ja, szlakWojsk), lupSzlaku = M.lupNaSzlaku(s, ja, szlakWojsk);
    const R = M.ZASADY.ochrona, tarcze = M.tarcze(s, ja);
    // karty rodzajów wojsk: siła i sprzęt (najliczniejsze typy); u wroga – tylko siła
    const sprzetRodzaju = (K, k) => Object.entries(K.sprzet || {}).filter(([t, q]) => q && M.SPRZET[t] && M.SPRZET[t].kat === k).sort((a, b) => b[1] * M.SPRZET[b[0]].moc - a[1] * M.SPRZET[a[0]].moc);
    const karty = M.WOJSKA.map(k => { const lista = sprzetRodzaju(N, k); return `<div class="rodzaj-wojsk ${N.spec.includes(k) ? 'uzyte' : ''}">
        <div class="rw-nazwa">${GM.znak('rodzaje', k, 24)} ${esc(M.RODZAJE_WOJSK[k].nazwa)}</div>
        <div class="rw-stan">${M.silaPkt(M.silaRodzaju(s, ja, k))} pkt</div>
        <div class="opis">${k === 'wojsko' ? stanDzialu(N, 'wojsko') + (lista.length ? ' · ' : '') : ''}${lista.length ? lista.slice(0, 6).map(([t, q]) => `<span class="sprzet-szt">${GM.znak('sprzet', t, 18)}${q}× ${esc(M.nazwaSprzetu(s, t))}</span>`).join(' ') + (lista.length > 6 ? ` (+${lista.length - 6} ${lista.length - 6 === 1 ? 'typ' : lista.length - 6 < 5 ? 'typy' : 'typów'})` : '') : k === 'wojsko' ? '' : '<span class="wyciszony">brak sprzętu</span>'}</div>
        <div class="wyciszony">${esc(C.nazwa)}: ${M.widziWszystko(s, ja, celWojsk) ? M.silaPkt(M.mocRodzaju(s, celWojsk, k) / M.ZASADY.zbrojenia.norma) + ' pkt (bez mnożników)' : nieznaneKrotko('wojsko')}</div>
        <div class="${N.spec.includes(k) ? 'wyciszony' : 'zielony'}">${N.spec.includes(k) ? 'operacja w tej turze już była' : 'gotowe do operacji'}</div></div>`; }).join('');
    // miasta do zrzutu (okrążone: twoje i sojuszników) i desantu (wroga, przy twojej granicy)
    const okrazone = (s.miasta || []).filter(m => m.okr && (m.kto === ja || M.wSojuszu(s, ja, m.kto)));
    const przyFroncie = M.miasta(s, celWojsk).filter(m => !m.okr && Object.keys(M.sasiedzi(s, m.t) || {}).some(t => s.t[t] && s.t[t].w === ja));
    const wyborSpecjalnej = (r, cel) => {
      const sel = (p, opcje) => `<div class="rzad" style="margin-top:4px"><select data-p="${p}">${opcje}</select></div>`;
      if (r === 'zrzut') return okrazone.length ? sel('miasto', okrazone.map(m => `<option value="${m.id}">${esc(m.n)} (${esc(narod(m.kto).nazwa)})</option>`).join('')) : '';
      if (r === 'spadochron') return przyFroncie.length ? sel('miasto', przyFroncie.map(m => `<option value="${m.id}">${esc(m.n)}</option>`).join('')) : '';
      if (r === 'drony') return wyborOperacji('sabotaz', cel);
      return '';
    };
    const wierszeRodzaju = rodzaj => Object.entries(M.SPECJALNE).filter(x => x[1].rodzaj === rodzaj).map(([r, S]) => {
      const k = M.kosztSpecjalnej(s, ja, r), szansa = S.szlak ? M.szansaNaSzlaku(s, ja, szlakWojsk, r) : M.szansaSpecjalnej(s, ja, S.cel ? celWojsk : null, r);
      const cS = S.cel ? celWojsk : null, zas = M.zasiegOperacji(s, ja, cS, S), brakT = zas.wym.find(x => M.brakSprzetu(s, ja, x));
      const brak = !zas.blad && (M.brakSprzetu(s, ja, M.wymOperacji(s, ja, S, cS)) || M.brakSprzetu(s, ja, S.wym2) || brakT);
      const powod = S.szlak && !brak && !N.spec.includes(S.rodzaj) && (r === 'kaperstwo' ? !lupSzlaku : M.blokadaSzlaku(s, szlakWojsk)) ? (r === 'kaperstwo' ? 'brak obcych transportów' : 'szlak już zablokowany')
        : zas.blad ? 'poza zasięgiem' : brakT ? 'brak transportu' : brak ? 'brak sprzętu' : N.spec.includes(S.rodzaj) ? 'już w tej turze' : S.wojna && !wojna ? 'tylko w czasie wojny'
        : r === 'misja' && wojna ? 'nie dla wroga' : r === 'konwoj' && !C.dostawy.length ? 'nic do niego nie płynie' : r === 'most' && !N.dostawy.length ? 'brak dostaw w drodze'
        : r === 'blokada' && M.zd(s, celWojsk).bezBlokad ? 'odporny na blokady' : S.sojusznik && !M.wSojuszu(s, ja, celWojsk) ? 'tylko z sojusznikiem' : r === 'zrzut' && !okrazone.length ? 'brak okrążonych miast' : r === 'spadochron' && wojna && !przyFroncie.length ? 'brak miast przy froncie' : N.skarb < k.pieniadze || Object.entries(k.sur).some(([x, q]) => N.sur[x] < q) ? 'nie stać cię' : '';
      return `<tr data-wiersz-s="${r}"><td>${ikona(S.rodzaj)}</td><td>${S.ikona} <b>${esc(S.nazwa)}</b>${S.szlak ? ` <span class="znacznik">szlak: ${esc(M.SZLAKI[szlakWojsk].nazwa)}</span>` : ''}${r === 'blokadaSzlaku' ? ` <span class="znacznik wojna">relacje −${M.ZASADY.szlaki.relacje} z ${celeSzlaku.length} państwami</span>` : S.wrogie >= 20 && !(wojna && !S.szlak) ? ` <span class="znacznik wojna">relacje −${S.wrogie}</span>` : ''}${przyciskDanych('specjalna:' + r + ':' + celWojsk)}${S.alt && !(cS && zas.gdzie !== 'lad') ? S.alt.map(wymaganiaHtml).join('<div class="opis">albo</div>') : wymaganiaHtml(M.wymOperacji(s, ja, S, cS))}${wymaganiaHtml(S.wym2)}${transportHtml(zas)}${wyborSpecjalnej(r, celWojsk)}</td>
        <td>${kosztHtml(k, N)}</td><td style="white-space:nowrap" class="${szansa >= 0.5 ? 'zielony' : 'czerwony'}">${S.pewna ? 'pewne' : Math.round(szansa * 100) + '%'}</td>
        <td class="akcje"><button class="maly ${S.wrogie >= 20 || S.wojna ? 'wojna' : ''}" data-spec="${r}" ${powod ? 'disabled' : ''}>${powod || 'Wykonaj'}</button>${brak ? `<button class="maly glowny" data-zamow-wym="${r}" title="Zamów brakujący sprzęt">🛒 Zamów</button>` : ''}</td></tr>`;
    }).join('');
    const o = okno(`<h2>${ikona("wojsko")} Wojsko <span class="wyciszony" style="font-size:14px;font-weight:400">· ${esc(N.nazwa)} · siła ogólna ${M.silaPkt(M.silaWojska(s, ja))} pkt</span> ${temat('sprzet', 'Wojsko')} ${temat('zasieg', 'Zasięg')}</h2>
      ${WO.zakladkiWojska('operacje')}
      <h3 class="sekcja">🎖️ Twoje siły</h3><div class="rodzaje-wojsk">${karty}</div>
      <h3 class="sekcja">🛡️ Ochrona prewencyjna ${temat('ochrona')}</h3><div class="szansa ochrona"><span class="wyciszony">Szansa na odparcie ataku:</span> <b class="zielony">${Math.round(M.szansaOchrony(s, ja) * 100)}%</b><br>
        Masz: <b>${tarcze.length ? tarcze.map(d => `🛡️ <small class="wyciszony">jeszcze ${d - s.runda + 1} ${tury(d - s.runda + 1)}</small>`).join(' ') : 'brak'}</b>
        <button class="maly" id="ws-ochrona" ${tarcze.length >= R.max || N.skarb < M.kosztOchrony(s, ja) ? 'disabled' : ''}>${tarcze.length >= R.max ? `najwyżej ${R.max} naraz` : `Wykup tarczę za ${kasa(M.kosztOchrony(s, ja))}`}</button>
        ${N.napad && s.runda - N.napad <= 2 ? '<span class="czerwony">· niedawno byłeś celem ataku</span>' : ''}</div>
      <h3 class="sekcja">🎯 Cel operacji specjalnych ${temat('specjalne')}</h3><div class="rzad" style="margin:0 0 6px"><span class="wyciszony">Państwo:</span>
        <select id="ws-cel">${opcjeNarodow(ja, celWojsk)}</select>
        <span class="wyciszony">${wojna ? '<span class="czerwony">⚔ trwa wojna</span>' : 'relacje ' + M.relacja(s, ja, celWojsk)}${M.blokadaMorska(s, celWojsk) ? ' · ⛔ porty pod blokadą' : ''}</span></div>
      <div class="rzad" style="margin:0 0 6px"><span class="wyciszony">${sym(M.ZNAKI.szlak, 16)} Szlak morski (blokada szlaku, przejmowanie statków):</span>
        <select id="ws-szlak">${Object.entries(M.SZLAKI).map(([id, S]) => `<option value="${id}" ${id === szlakWojsk ? 'selected' : ''}>${esc(S.nazwa)}${id === M.szlakNarodu(s, ja) ? ' (twój)' : ''}${M.blokadaSzlaku(s, id) ? ' – zablokowany' : ''}</option>`).join('')}</select>
        <span class="wyciszony">dotyczy ${celeSzlaku.length} państw${celeSzlaku.filter(x => (M.scen(s).grywalne || []).includes(x)).length ? ' (' + celeSzlaku.filter(x => (M.scen(s).grywalne || []).includes(x)).map(x => esc(narod(x).nazwa)).join(', ') + ')' : ''} · ${lupSzlaku ? `najcenniejszy transport: ${surowiec(lupSzlaku.d.s)} ${ilosc(lupSzlaku.d.s, lupSzlaku.d.ile)} (${esc(narod(lupSzlaku.kto).nazwa)})` : 'brak obcych transportów'}</span></div>
      ${M.WOJSKA.map(k => `<h3 class="sekcja">${GM.znak('rodzaje', k, 20)} ${{ wojsko: 'Operacje lądowe', lotnictwo: 'Operacje lotnicze', flota: 'Operacje morskie' }[k]}</h3><table class="tabela"><thead><tr><th></th><th>Operacja</th><th>Koszt</th><th>Szansa</th><th></th></tr></thead><tbody>${wierszeRodzaju(k)}</tbody></table>`).join('')}
      <div class="stopka">${wojna ? '<button id="ws-wojna">⚔ Działania wojenne</button>' : ''}<button id="ws-sklep">🏪 Sprzęt wojskowy</button></div>`, { klasa: 'szerokie wp-okno kr-okno' });
    WO.obsluzWojska(o); o.querySelector('#ws-cel').onchange = e => wojska(e.target.value);
    WO.frontObsluz(o, null, () => wojska());
    o.querySelector('#ws-szlak').onchange = e => wojska(null, e.target.value);
    o.querySelectorAll('[data-spec]').forEach(b => b.onclick = () => {
      const a = { typ: 'specjalna', rodzaj: b.dataset.spec, cel: celWojsk, szlak: szlakWojsk }, w = o.querySelector(`[data-wiersz-s="${b.dataset.spec}"]`);
      if (w) w.querySelectorAll('[data-p]').forEach(x => { if (x.value) a[x.dataset.p] = x.dataset.p === 'obiekt' ? JSON.parse(x.value) : x.value; });
      if (a.obiekt) { delete a.miasto; delete a.bud; }
      wykonaj(a); wojska();
    });
    o.querySelectorAll('[data-zamow-wym]').forEach(b => b.onclick = () => { const S = M.SPECJALNE[b.dataset.zamowWym], c = S.cel ? celWojsk : null; oknoZamowienia(brakujacySprzet(M.wymOperacji(UI.stan, UI.ja, S, c), S.wym2, c, S), () => wojska()); });
    o.querySelector('#ws-sklep').onclick = () => sklep('sprzet');
    o.querySelector('#ws-ochrona').onclick = () => { wykonaj({ typ: 'ochrona' }); wojska(); };
    if (wojna) o.querySelector('#ws-wojna').onclick = () => wojna_(celWojsk);
  }

  // pole ilości surowca: wpisujesz tony albo kilogramy, gra przelicza na swoje jednostki
  // start = ile jednostek gry wpisać na początek (domyślnie 5)
  function poleSurowca(o, idSel, idIle, idJedn, start = 5) {
    const sel = o.querySelector(idSel), ile = o.querySelector(idIle), jedn = o.querySelector(idJedn);
    const ustaw = () => {
      if (!sel.value) { jedn.textContent = ''; return; }
      const m = M.mnoznikSurowca(sel.value);
      ile.step = m; ile.min = 0; ile.value = start * m; jedn.textContent = M.jednostkaSurowca(sel.value);
    };
    sel.addEventListener('change', ustaw); ustaw();
    return () => (sel.value ? Math.floor(+ile.value / M.mnoznikSurowca(sel.value)) : 0);
  }

  function pomoc(cel) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), C = narod(cel);
    const mam = Object.keys(M.SUROWCE).filter(x => N.sur[x] > 0);
    const o = okno(`<h2>🎁 Pomoc dla: ${esc(C.nazwa)}</h2>
      <p class="wyciszony">Masz ${ikona("skarb")} ${kasa(N.skarb)}. ${temat('relacje')}</p>
      <div class="rzad"><span style="width:90px">${ikona("skarb")} Pieniądze</span><input type="number" id="p-kwota" min="0" max="${Math.floor(N.skarb * M.MLN)}" step="10" value="${Math.floor(N.skarb * 0.1) * M.MLN}" style="width:100px"> mln $ <button id="p-pien">Wyślij</button></div>
      <div class="rzad" style="margin-top:8px"><span style="width:90px">Surowiec</span>
        <select id="p-sur">${mam.map(x => `<option value="${x}">${esc(M.SUROWCE[x].nazwa)} (masz ${ilosc(x, N.sur[x])})</option>`).join('') || '<option value="">brak</option>'}</select>
        <input type="number" id="p-ile" style="width:100px"> <span id="p-jedn"></span> <button id="p-surb" ${mam.length ? '' : 'disabled'}>Wyślij</button></div>
      <div class="stopka"><button id="p-wroc">← Dyplomacja</button></div>`, { klasa: 'srednie' });
    const ileSur = poleSurowca(o, '#p-sur', '#p-ile', '#p-jedn');
    o.querySelector('#p-pien').onclick = () => { wykonaj({ typ: 'dar', cel, kwota: +o.querySelector('#p-kwota').value / M.MLN }); pomoc(cel); };
    o.querySelector('#p-surb').onclick = () => { wykonaj({ typ: 'dar', cel, s: o.querySelector('#p-sur').value, ile: ileSur() }); pomoc(cel); };
    o.querySelector('#p-wroc').onclick = () => dyplomacja();
  }

  // Negocjacje: „daję” i „chcę” – pieniądze, surowiec, przywileje, blokada cieśniny, umowa handlowa
  // zKontraktem = otwarte z okna kontraktów: od razu proponuje kontrakt od tego państwa
  function negocjacje(cel, zSojuszem, zKontraktem) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), C = narod(cel), R = M.ZASADY, U = R.udogodnienia;
    const strona = (p, kto, K, drugi) => {
      // cudzy skarb i zapasy znasz tylko ze zwiadu gospodarki (≈); bez raportu lista wszystkich surowców
      const jaw = kto === ja || M.widziWszystko(s, ja, kto), Rg = jaw ? null : M.raport(s, ja, kto, 'gospodarka');
      const sur = Object.keys(M.SUROWCE).filter(x => jaw ? K.sur[x] > 0 : !Rg || !Rg.d.sur || Rg.d.sur[x] > 0);
      const ma = x => jaw ? ilosc(x, K.sur[x]) : Rg && Rg.d.sur ? '≈' + ilosc(x, Rg.d.sur[x] || 0) : '?';
      const skarb = jaw ? kasa(K.skarb) : Rg ? '≈' + kasa(Rg.d.skarb) : '? <span title="Zwiad gospodarki w panelu państwa">(bez zwiadu)</span>';
      const cies = M.ciesninyNarodu(s, kto);
      // kontrakt: dostawca = ta strona, kupiec = druga (kupuje tylko mocarstwo); zwykłe państwo sprzedaje ze złóż
      const zloza = M.mocarstwo(s, kto) ? Object.keys(M.SUROWCE).filter(x => !M.SUROWCE[x].spec) : Object.keys(M.zlozaNarodu(s, kto));
      const kontrakt = !M.mocarstwo(s, drugi) ? '' : zloza.length ? `<label>📦 Kontrakt <select id="n-${p}-ks"><option value="">–</option>${zloza.map(x => `<option value="${x}" ${zKontraktem && p === 'c' && x === zloza[0] ? 'selected' : ''}>${esc(M.SUROWCE[x].nazwa)}</option>`).join('')}</select>
          <input type="number" id="n-${p}-kile" min="0" value="0"> <span id="n-${p}-kjedn"></span> na turę przez <select id="n-${p}-kt">${Object.keys(R.kontrakty.czas).map(x => `<option value="${x}">${x} tur</option>`).join('')}</select></label>
` : `<div class="wyciszony" style="font-size:12px">${esc(K.nazwa)} nie ma surowców na kontrakt.</div>`;
      return `<div class="strona"><h3>${p === 'd' ? 'Daję' : 'Chcę'} <small class="wyciszony">(${esc(K.nazwa)}: ${ikona("skarb")} ${skarb})</small></h3>
        <label>${ikona("skarb")} Pieniądze <input type="number" id="n-${p}-pien" min="0" step="10" value="0"> mln $</label>
        <label>Surowiec <select id="n-${p}-sur"><option value="">–</option>${sur.map(x => `<option value="${x}">${esc(M.SUROWCE[x].nazwa)} (ma ${ma(x)})</option>`).join('')}</select>
          <input type="number" id="n-${p}-ile" min="0" value="0"> <span id="n-${p}-jedn"></span></label>
        <label class="pole"><input type="checkbox" id="n-${p}-przyw"> 📜 Przywileje handlowe <small class="wyciszony">– ${Math.round(R.przywilejProcent * 100)}% podatków państwa ${esc(K.nazwa)} trafia do drugiej strony przez ${R.przywilejTury} tur</small></label>
        ${cies.length ? `<label>⛔ Blokada <select id="n-${p}-cies"><option value="">–</option>${cies.map(c => `<option value="${c}">${esc(M.CIESNINY[c].nazwa)}</option>`).join('')}</select></label>
          <label>wobec <select id="n-${p}-cel">${opcjeNarodow(kto)}</select> <small class="wyciszony">na ${R.blokadaTury} tur</small></label>` : `<div class="wyciszony" style="font-size:12px">${esc(K.nazwa)} nie kontroluje żadnej cieśniny.</div>`}
        <label>⛔ Embargo na <select id="n-${p}-emb"><option value="">–</option>${zywi(kto).filter(x => x !== drugi).map(x => `<option value="${x}">${esc(narod(x).nazwa)}</option>`).join('')}</select> <small class="wyciszony">${esc(K.nazwa)} nie handluje z nim przez ${R.embargo.tury} tur</small></label>
        ${kontrakt}
        <div class="udogodnienia"><small class="wyciszony">Dodatki do oferty:</small>
          <label class="pole"><input type="checkbox" id="n-${p}-wojska"> 🪖 Wysłanie wojsk <small class="wyciszony">– na ${U.wojska.tury} tur</small></label>
          <label class="pole"><input type="checkbox" id="n-${p}-obietnica"> 🤝 Obietnica inwestycji <small class="wyciszony">– firma w ciągu ${U.obietnica.tury} tur, inaczej relacje −${U.obietnica.kara}</small></label>
          <label class="pole"><input type="checkbox" id="n-${p}-technologia"> 🔬 Przekazanie technologii <small class="wyciszony">– +${M.liczba(U.technologia.zysk * M.DZIALY.technologia.jedn.krok, 1)} tys. naukowców</small></label>
          ${(l => l.length ? `<label>🏢 Firma <select id="n-${p}-firma"><option value="">–</option>${l.map(([poz, ile]) => `<option value="${poz}">poziom ${poz} (${ile} szt.)</option>`).join('')}</select></label>` : '')(Object.entries(M.firmyDoWykupu(s, kto)))}</div>
      </div>`;
    };
    const mozeUmowa = !M.maUmowe(s, ja, cel) && M.wolneUmowy(s, ja) > 0 && M.wolneUmowy(s, cel) > 0;
    const mozeSojusz = !M.wSojuszu(s, ja, cel);
    const o = okno(`<h2>${ikona("stabilnosc")} Negocjacje: ${kropka(N.kolor)}${esc(N.nazwa)} ↔ ${kropka(C.kolor)}${esc(C.nazwa)}</h2>
      <div class="wyciszony" style="font-size:13px">Relacje: ${M.relacja(s, ja, cel)} · twoja dyplomacja: ${M.fmtDzial('dyplomacja', N.d.dyplomacja)}, jego: ${M.widziWszystko(s, ja, cel) ? M.fmtDzial('dyplomacja', C.d.dyplomacja) : (R => R ? '≈' + M.liczba(R.d.placowki, 1) + esc(M.DZIALY.dyplomacja.jedn.po) : '?')(M.raport(s, ja, cel, 'dyplomacja'))}. ${temat('negocjacje')}</div>
      <div class="dwie">${strona('d', ja, N, cel)}${strona('c', cel, C, ja)}</div>
      <label class="pole"><input type="checkbox" id="n-umowa" ${mozeUmowa ? '' : 'disabled'}> 🤝 Dodaj umowę handlową <small class="wyciszony">– obie strony +${Math.round(R.podatkiUmowa * 100)}% podatków${mozeUmowa ? '' : M.maUmowe(s, ja, cel) ? ' (już obowiązuje)' : ' (któraś strona nie ma wolnego miejsca)'}</small></label>
      <label class="pole"><input type="checkbox" id="n-sojusz" ${mozeSojusz ? '' : 'disabled'} ${zSojuszem && mozeSojusz ? 'checked' : ''}> 🛡️ Zawrzyj sojusz <small class="wyciszony">– ${mozeSojusz ? (M.relacja(s, ja, cel) >= 40 - 2 * N.d.dyplomacja ? 'relacje są dość dobre, powinien się zgodzić bez dopłaty' : 'relacje są za słabe – trzeba dołożyć zapłatę') : 'już jesteście w sojuszu'}</small></label>
      <div id="n-wynik"></div>
      <div class="stopka"><button id="n-wroc">← Dyplomacja</button><button class="glowny" id="n-wyslij">Zaproponuj układ</button></div>`, { klasa: 'szerokie' });
    const ileSur = { d: poleSurowca(o, '#n-d-sur', '#n-d-ile', '#n-d-jedn'), c: poleSurowca(o, '#n-c-sur', '#n-c-ile', '#n-c-jedn') };
    const ileKon = { d: o.querySelector('#n-d-ks') ? poleSurowca(o, '#n-d-ks', '#n-d-kile', '#n-d-kjedn', 1) : () => 0, c: o.querySelector('#n-c-ks') ? poleSurowca(o, '#n-c-ks', '#n-c-kile', '#n-c-kjedn', 1) : () => 0 };
    const zbierz = p => {
      const v = id => o.querySelector(`#n-${p}-${id}`);
      const lista = [];
      if (+v('pien').value > 0) lista.push({ typ: 'pieniadze', ile: Math.round(+v('pien').value / M.MLN * 10) / 10 });
      if (v('sur').value && ileSur[p]() > 0) lista.push({ typ: 'surowiec', s: v('sur').value, ile: ileSur[p]() });
      if (v('przyw').checked) lista.push({ typ: 'przywilej' });
      if (v('cies') && v('cies').value) lista.push({ typ: 'blokada', c: v('cies').value, cel: v('cel').value });
      if (v('emb') && v('emb').value) lista.push({ typ: 'embargo', na: v('emb').value });
      if (v('ks') && v('ks').value && ileKon[p]() > 0) lista.push({ typ: 'kontrakt', s: v('ks').value, ile: ileKon[p](), tury: +v('kt').value });
      for (const x of ['wojska', 'obietnica', 'technologia']) if (v(x).checked) lista.push({ typ: x });
      if (v('firma') && v('firma').value) lista.push({ typ: 'firma', poz: +v('firma').value });
      return lista;
    };
    o.querySelector('#n-wroc').onclick = () => dyplomacja();
    o.querySelector('#n-wyslij').onclick = () => {
      const w = wykonaj({ typ: 'oferta', cel, daje: zbierz('d'), chce: zbierz('c'), umowa: o.querySelector('#n-umowa').checked, sojusz: o.querySelector('#n-sojusz').checked }, true);
      odpowiedz = w.zgoda === false ? w.tekst : '';
      if (w.ok && w.zgoda !== false) dyplomacja(); else rysujWynik();   // odmowa: oferta zostaje wpisana, można ją poprawić albo się targować
    };
    // ostatnia odrzucona oferta: ile jest dla nich warta, ile oczekują, licznik ofert i „Targuj się”
    let odpowiedz = '';
    const rysujWynik = () => {
      const pole = o.querySelector('#n-wynik'), g = M.nego(s, ja, cel), T = R.targi;
      if (!g || !g.ost || C.gracz !== 'ai') { pole.innerHTML = ''; return; }
      const w = window.MocarstwaAI.wycena(s, Object.assign({ od: ja, do: cel, typ: 'oferta' }, g.ost)), zostalo = T.proby - g.targi, wolne = T.gratis - g.ile;
      const wycena = w && Number.isFinite(w.oczekuje) ? `Dla niego twoja oferta jest warta <b>${kasa(Math.round(w.dostaje))}</b>, a oczekuje co najmniej <b class="${w.dostaje >= w.oczekuje ? 'zielony' : 'czerwony'}">${kasa(Math.ceil(w.oczekuje))}</b>.${w.dostaje >= w.oczekuje ? ' <b class="zielony">Teraz się zgodzi – wyślij ofertę jeszcze raz.</b>' : ''}` : esc(odpowiedz || 'Na taki układ się nie zgodzi – tu nie chodzi o cenę.');
      const targ = /nie ustępuje/.test(odpowiedz) ? '<span class="czerwony">Tym razem nie ustąpił.</span> ' : /spuszcza/.test(odpowiedz) ? '<span class="zielony">Spuścił z ceny!</span> ' : '';
      pole.innerHTML = `<div class="szansa nego-wynik" role="status"><b>Ostatnia oferta odrzucona.</b> ${targ}${wycena}${g.rabat ? ` <span class="zielony">Utargowałeś już −${Math.round(g.rabat * 100)}%.</span>` : ''}
        <div class="rzad" style="margin-top:6px"><button class="maly glowny" id="n-targuj" ${zostalo <= 0 || !w || !Number.isFinite(w.oczekuje) ? 'disabled' : ''}>${zostalo <= 0 ? 'Nie chce się już targować' : `🗣️ Targuj się · szansa ${Math.round(M.szansaTargu(s, ja, cel) * 100)}% (zostało ${zostalo})`}</button>
          <span class="${wolne > 0 ? 'wyciszony' : 'czerwony'}">${wolne > 0 ? `odrzucone oferty: ${g.ile} z ${T.gratis} bez konsekwencji` : `odrzucone oferty: ${g.ile} – każda następna psuje relacje (−${T.relacje}) i podnosi cenę o ${Math.round(T.drozej * 100)}%`}</span></div></div>`;
      const tb = pole.querySelector('#n-targuj');
      tb.onclick = () => { odpowiedz = wykonaj({ typ: 'targuj', cel }, true).tekst || ''; rysujWynik(); };
    };
    // wracasz do rozpoczętych negocjacji: ostatnia oferta wpisuje się sama
    const ost = (M.nego(s, ja, cel) || {}).ost;
    if (ost && C.gracz === 'ai' && !zKontraktem) {
      const ustaw = (p, id, v) => { const e = o.querySelector(`#n-${p}-${id}`); if (!e) return; if (e.type === 'checkbox') e.checked = !!v; else { e.value = v; e.dispatchEvent(new Event('change')); } };
      for (const [p, l] of [['d', ost.daje || []], ['c', ost.chce || []]]) for (const x of l) {
        if (x.typ === 'pieniadze') ustaw(p, 'pien', Math.round(x.ile * M.MLN));
        else if (x.typ === 'surowiec') { ustaw(p, 'sur', x.s); ustaw(p, 'ile', x.ile * M.mnoznikSurowca(x.s)); }
        else if (x.typ === 'przywilej') ustaw(p, 'przyw', true);
        else if (x.typ === 'blokada') { ustaw(p, 'cies', x.c); ustaw(p, 'cel', x.cel); }
        else if (x.typ === 'embargo') ustaw(p, 'emb', x.na);
        else if (x.typ === 'kontrakt') { ustaw(p, 'ks', x.s); ustaw(p, 'kile', x.ile * M.mnoznikSurowca(x.s)); ustaw(p, 'kt', x.tury); }
        else if (x.typ === 'firma') ustaw(p, 'firma', x.poz);
        else ustaw(p, x.typ, true);
      }
      if (ost.umowa && mozeUmowa) o.querySelector('#n-umowa').checked = true;
      if (ost.sojusz && mozeSojusz) o.querySelector('#n-sojusz').checked = true;
    }
    rysujWynik();
  }

  function ciesniny() {
    const s = UI.stan, ja = UI.ja;
    const wiersze = Object.keys(M.scen(s).ciesniny).map(c => {
      const C = M.CIESNINY[c], kto = M.kontroler(s, c), blok = s.blokady.filter(b => b.c === c);
      const lista = blok.map(b => `${esc(narod(b.cel).nazwa)}${b.do ? ` <small class="wyciszony">(umowa, jeszcze ${b.do - s.runda} tur)</small>` : ''}${kto === ja ? ` <button class="maly" data-odblokuj="${c}:${b.cel}">Zdejmij</button>` : ''}`).join('<br>') || '<span class="wyciszony">otwarta dla wszystkich</span>';
      const moje = kto === ja ? `<div class="rzad"><select data-cel="${c}">${opcjeNarodow(ja)}</select><button class="maly wojna" data-blokuj="${c}">Zablokuj</button></div>` : '';
      return `<tr><td>⚓ <b>${esc(C.nazwa)}</b><div class="opis">${C.sur.map(x => M.SUROWCE[x].ikona + ' ' + esc(M.SUROWCE[x].nazwa)).join(', ')}</div></td>
        <td>${kropka(narod(kto).kolor)}${esc(narod(kto).nazwa)}${kto === ja ? ' <span class="znacznik ja">ty</span>' : ''}</td><td>${lista}</td><td>${moje}</td></tr>`;
    }).join('');
    const o = okno(`<h2>${ikona("flota")} Cieśniny i blokady ${temat('szlaki')}</h2>
      <table class="tabela"><thead><tr><th>Cieśnina · surowce</th><th>Kontroluje</th><th>Zamknięta dla</th><th></th></tr></thead><tbody>${wiersze}</tbody></table>
      <div class="stopka"><button id="c-wroc">← Dyplomacja</button></div>`, { klasa: 'szerokie' });
    o.querySelectorAll('[data-blokuj]').forEach(b => b.onclick = () => { wykonaj({ typ: 'blokuj', c: b.dataset.blokuj, cel: o.querySelector(`[data-cel="${b.dataset.blokuj}"]`).value }); ciesniny(); });
    o.querySelectorAll('[data-odblokuj]').forEach(b => b.onclick = () => { const [c, cel] = b.dataset.odblokuj.split(':'); wykonaj({ typ: 'odblokuj', c, cel }); ciesniny(); });
    o.querySelector('#c-wroc').onclick = () => dyplomacja();
  }

  function ranking(powrot) {
    const s = UI.stan, dz = Object.entries(M.DZIALY);
    // pierwsza czterdziestka, a pod nią gracze, którzy się w niej nie zmieścili (ze swoim prawdziwym miejscem)
    // potęga i działy innych tylko z raportów zwiadu; kolejność według znanego postępu do zwycięstwa, potem znanej potęgi (bez zdradzania ukrytej)
    const r = M.ranking(s).map(x => Object.assign({ dr: M.mocarstwo(s, x.id) ? M.znanyWyscig(s, UI.ja, x.id)[0] || null : null, jawne: M.widziWszystko(s, UI.ja, x.id), pot: potegaDla(x.id) }, x))
      .sort((a, b) => (b.dr ? b.dr.p : -1) - (a.dr ? a.dr.p : -1) || (b.pot ? b.pot.v : -1e9) - (a.pot ? a.pot.v : -1e9) || a.nazwa.localeCompare(b.nazwa, 'pl'))
      .map((x, i) => Object.assign({ nr: i + 1 }, x)).filter(x => x.nr <= 40 || x.gracz === 'czlowiek');
    const komorka = (x, k) => {
      if (x.jawne) return `<td class="${zlyStan(k, x.d[k]) ? 'czerwony' : ''}" style="white-space:nowrap">${stanDzialu(narod(x.id), k, true)}</td>`;
      const z = DZIALY_Z_RAPORTU[k], R = z && M.raport(s, UI.ja, x.id, z[0]), v = R && R.d[z[1]];
      return `<td style="white-space:nowrap">${R && v !== undefined ? `<span title="Raport z tury ${R.r}">≈${M.liczba(v, 1)}${esc(M.DZIALY[k].jedn.po)}</span>` : '<span class="wyciszony">?</span>'}</td>`;
    };
    const o = okno(`<h2>${ikona("ranking")} Ranking – ${M.data(s)} ${temat('potega')}</h2>
      <table class="tabela"><thead><tr><th>#</th><th>Państwo</th><th title="Najlepsza znana droga do zwycięstwa">🏁 Cel</th><th>⭐ Potęga</th>${dz.map(([k, D]) => `<th title="${esc(D.nazwa)}">${ikona(k)}</th>`).join('')}<th>Ziemie</th></tr></thead><tbody>
      ${r.map(x => `<tr ${x.id === UI.ja ? 'style="outline:1px solid var(--zloty)"' : ''}><td>${x.nr}</td><td>${kropka(x.kolor)}${esc(x.nazwa)} ${x.gracz === 'czlowiek' ? '<span class="znacznik ja">gracz</span>' : ''}</td>
        <td style="white-space:nowrap">${x.dr ? `<span title="${esc(M.DROGI[x.dr.id].nazwa)}">${M.DROGI[x.dr.id].ikona}</span> <b class="zloty">${Math.round(x.dr.p * 100)}%</b>` : '<span class="wyciszony">–</span>'}</td><td>${x.jawne ? `<b>${x.potega}</b>` : x.pot ? `<span title="Raport z tury ${x.pot.R.r}">≈${x.pot.v}</span>` : '<span class="wyciszony">?</span>'}</td>${dz.map(([k]) => komorka(x, k)).join('')}<td>${Math.round(x.ziemie * 100)}%</td></tr>`).join('')}
      </tbody></table>
      <div class="stopka">${powrot ? '<button id="rk-wroc">← Wróć</button>' : ''}${UI.ja ? '<button id="rk-por">⚖️ Porównaj państwa</button>' : ''}</div>`, { klasa: 'szerokie' });
    if (UI.ja) o.querySelector('#rk-por').onclick = () => WO.porownanie();
    if (powrot) o.querySelector('#rk-wroc').onclick = powrot;
  }

  function menuGry() {
    const o = okno(`<h2>${ikona("menu")} Menu</h2>
      <div class="przyciski" style="display:flex;flex-direction:column;gap:8px">
        <button id="g-zapisy">💾 Zapisy gry</button>
        <button id="g-automaty">🔁 Automaty</button>
        <button id="g-skroty">⌨️ Skróty klawiszowe</button>
        <button id="g-gazeta">📰 Gazeta świata</button>
        <button id="g-osi">🏅 Osiągnięcia (${WO.ileOsiagniec()} z ${M.OSIAGNIECIA.length})</button>
        <button id="g-dzwiek">🔊 Dźwięk i ruch</button>
        ${narod(UI.ja).prosty ? '<button id="g-odkryj">🎓 Pokaż wszystkie przyciski</button>' : ''}${narod(UI.ja).samo ? '<button id="g-samo">🎓 Wyłącz samouczek</button>' : ''}
        <button id="g-zasady">❓ Jak grać?</button>
        <button id="g-nowa">Zapisz i wyjdź do menu</button>
        <button class="wojna" id="g-bez">🚪 Zamknij bez zapisywania (porzuć partię)</button>
      </div>
      <label class="przelacznik-rozb" style="margin:12px 0 0"><input type="checkbox" id="g-lista" ${zPamieci('gra-mocarstwa-lista', true) ? 'checked' : ''}> Lista spraw przed końcem tury</label>`, { klasa: 'waskie' });
    o.querySelector('#g-zapisy').onclick = () => WO.zapisy();
    o.querySelector('#g-automaty').onclick = () => WO.automaty();
    o.querySelector('#g-skroty').onclick = () => WO.skroty();
    o.querySelector('#g-gazeta').onclick = () => WO.gazeta(); o.querySelector('#g-osi').onclick = () => WO.osiagniecia(); o.querySelector('#g-dzwiek').onclick = () => WO.ustawienia();
    o.querySelector('#g-lista').onchange = e => doPamieci('gra-mocarstwa-lista', e.target.checked);
    for (const [id, co] of [['#g-odkryj', 'odkryj'], ['#g-samo', 'koniec']]) if (o.querySelector(id)) o.querySelector(id).onclick = () => { wykonaj({ typ: 'samouczek', co }); zamknijOkno(); };
    o.querySelector('#g-zasady').onclick = () => zasady();
    o.querySelector('#g-nowa').onclick = () => pytaj('Wyjść do menu?\n\nGra zostanie zapisana i można ją kontynuować.', { tak: 'Wyjdź do menu', ikona: '🏠' }).then(ok => { if (ok) { zapiszLokalnie(); menuStart(); } });
    // bez zapisywania: cała partia przepada – zapis automatyczny jest usuwany
    o.querySelector('#g-bez').onclick = () => pytaj('Porzucić tę partię?\n\nZapis zostanie usunięty i nie będzie można jej kontynuować.', { tak: 'Porzuć partię', grozne: true, ikona: '🗑️' }).then(ok => { if (ok) { localStorage.removeItem(KLUCZ_ZAPISU); menuStart(); } });
  }

  // „Jak grać”: krótki wstęp i spis stron „Dane” (treść: js/opisy.js); działa też z menu głównego
  function zasady(powrot) {
    const grupy = {};
    for (const [k, T] of Object.entries(OPISY)) if (!T.gdy || T.gdy()) (grupy[T.g] = grupy[T.g] || []).push([k, T]);
    const o = okno(`<h2>❓ Jak grać</h2>
      <p><b>Cel:</b> jako pierwszy przejdź do końca jedną z dróg do zwycięstwa. Zacznij od stron „Podstawy”, a resztę czytaj wtedy, gdy będzie potrzebna. Te same strony otwiera przycisk 📄 Dane w każdym oknie gry.</p>
      ${Object.entries(grupy).map(([g, l]) => `<h3 class="sekcja">${esc(g)}</h3><div class="spis-tematow">${l.map(([k, T]) => `<button data-dane="temat:${k}">${T.i} ${esc(T.t)}</button>`).join('')}</div>`).join('')}
      <div class="stopka"><button class="glowny" id="z-ok">Zamknij</button></div>`, { klasa: 'srednie' });
    o.querySelector('#z-ok').onclick = () => (powrot ? powrot() : zamknijOkno());
  }

  // ---- Rysowanie paneli -------------------------------------------------------
  function renderuj() {
    if (UI.faza !== 'gra' || !UI.stan) return;
    WO.nastroj();
    // przy stawianiu budynku poza miastem mapa pokazuje zasięg dojazdu z jego miasta i samo miasto (tam go nie postawisz)
    const N = UI.ja && narod(UI.ja), x = N && N.czeka[0], mx = x && x.m && M.miasto(UI.stan, x.m);
    // linia fortyfikacji w trakcie stawiania: koło największej długości wokół jej początku
    const kolo = mx ? { s: mx.p, r: M.ZASADY.miasta.dojazd, rm: M.promienMiasta(mx) } : UI.umocnij && UI.umStart ? { s: UI.umStart.p, r: M.ZASADY.umocnienia.linie[UI.umocnij] } : null;
    const brzeg = mx && mx.kto === UI.ja && M.BUDYNKI[x.typ].brzeg ? M.miejscaNadMorzem(UI.stan, UI.ja, mx).map(q => q.p) : null;   // stocznia: dozwolone miejsca nad morzem
    GM.odswiez(UI.stan, { wybrane: UI.wybrane, ja: UI.ja, kolo, brzeg });
    GM.podgladKola(N && !N.czeka.length ? (UI.sledztwo ? M.promienSledztwa() : UI.noweMiasto ? M.ZASADY.miasta.nowe.odstep : UI.umocnij && !UI.umStart && M.ZASADY.umocnienia.kola[UI.umocnij] ? M.ZASADY.umocnienia.kola[UI.umocnij] : null) : null);
    renderWojny();
    if (!UI.ja) return;
    renderPasek();
    renderPanel();
    $('#raport-tury').hidden = false;
    WO.doradca();
    renderBaner();
  }

  // Panel wojen (prawa strona): wszystkie trwające wojny, twoje na górze – wynik frontu, tura wojny, prognoza
  let wojnyZwiniete = kompakt.matches;   // na małym ekranie panel zaczyna zwinięty
  function renderWojny() {
    const p = $('#wojny-panel'), s = UI.stan, ja = UI.ja;
    const wojny = (s.wojny || []).filter(w => narod(w.a).zyje && narod(w.b).zyje);
    p.hidden = !ja || !wojny.length;
    if (p.hidden) return;
    // z punktu widzenia: ja (gdy walczę), inaczej strona „a”
    const lista = wojny.map(w => {
      const moja = w.a === ja || w.b === ja, n = w.b === ja ? w.b : w.a, x = n === w.a ? w.b : w.a;
      return { n, x, moja, W: M.wynikWojny(s, n, x), zna: [n, x].every(k => M.znaSileWojska(s, ja, k, ZNA_TUR)) };
    }).sort((a, b) => b.moja - a.moja || Math.abs(b.W.postep) - Math.abs(a.W.postep));
    const zn = v => `<b class="${v > 0 ? 'zielony' : v < 0 ? 'czerwony' : ''}">${v > 0 ? '+' : ''}${Math.round(v)}</b>`;
    p.classList.toggle('zwiniety', wojnyZwiniete);
    const slownie = v => `<b class="${v > 0 ? 'zielony' : v < 0 ? 'czerwony' : ''}" title="Ocena sztabu – liczby po zwiadzie wojskowym">${v > 0 ? '▲' : v < 0 ? '▼' : '–'}</b>`;
    p.innerHTML = `<div class="naglowek"><button id="wojny-naglowek" aria-expanded="${!wojnyZwiniete}">${ikona('wojsko')} Wojny <span class="wyciszony">(${wojny.length})</span>${ikona('dol')}</button></div>
      <div class="lista">${lista.map(({ n, x, moja, W, zna }) => `<button class="wojna-wiersz ${moja ? 'moja' : ''}" data-wojna="${n}:${x}" title="${moja ? 'Otwórz okno wojny' : 'Pokaż państwo'}">
        <span class="strony">${kropka(narod(n).kolor)}${esc(narod(n).nazwa)} <span class="wyciszony">–</span> ${kropka(narod(x).kolor)}${esc(narod(x).nazwa)}</span>
        <span class="wynik">front ${zn(W.postep)}/100 <span class="wyciszony">· ${W.tury}. tura · prognoza</span> ${zna ? zn(W.prognoza) : slownie(W.prognoza)}${W.zajete || W.stracone ? ` <span class="wyciszony">· terytoria</span> <b class="zielony">+${W.zajete}</b>/<b class="czerwony">−${W.stracone}</b>` : ''}</span>
        <span class="skala-mala" style="--postep:${Math.max(0, Math.min(100, 50 + W.postep / 2))}%"></span></button>`).join('')}</div>`;
    p.querySelector('#wojny-naglowek').onclick = () => { wojnyZwiniete = !wojnyZwiniete; renderWojny(); };
    p.querySelectorAll('[data-wojna]').forEach(b => b.onclick = () => {
      const [n, x] = b.dataset.wojna.split(':');
      if (n === ja || x === ja) wojna(n === ja ? x : n);
      else { UI.wybrane = narod(n).stolica; renderuj(); }
    });
  }

  function renderPasek() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), p = M.podatki(s, ja);
    const zuz = M.zuzycie(s, ja).razem, cap = M.pojemnosc(s, ja);
    // pasek: kopaliny i żywność, materiały, a na końcu surowce specjalne, które są w tej partii (też z zerem)
    const sur = Object.entries(M.SUROWCE).filter(([x]) => M.jestSurowiec(s, x)).map(([x, S]) => {
      const malo = zuz[x] && N.sur[x] < zuz[x] * 2;
      return `<span class="${malo ? 'czerwony' : ''}" title="${esc(S.nazwa)}: ${ilosc(x, N.sur[x])} (magazyn ${ilosc(x, cap)}) · zużycie ${ilosc(x, zuz[x] || 0)}/turę · w drodze ${ilosc(x, M.wDrodze(s, ja, x))}">${surowiec(x)}<span><small>${esc(S.nazwa)}</small>${ilosc(x, N.sur[x])}</span></span>`;
    }).join('');
    const kryzys = M.kryzys(s);
    const dochod = p.netto + p.dostaje + p.inne;
    const oferty = s.propozycje.filter(x => x.do === ja).length;
    $('#pasek').innerHTML = `
      <div class="metryki">
        <button id="b-panstwo" title="Pokaż lub ukryj panel państwa" aria-controls="panel-teren">
          ${ikona('korona')}<span><small>Mocarstwa</small><strong>${esc(N.nazwa)}</strong></span>${ikona('dol')}
        </button>
        <div class="stat data">${ikona('kalendarz')}<span><small>Tura ${s.runda}</small>${M.data(s)}</span></div>
        ${WO.pasekCzasu()}
        <button class="stat skarb" id="b-skarb" title="Skarbiec i dochód na turę${p.dostaje ? ' (w tym z przywilejów ' + kasa(p.dostaje) + ')' : ''}. Kliknij: prognoza (F)">
          ${ikona('skarb')}<span><small>Skarbiec</small>${kasa(N.skarb)}</span>
          <span class="${dochod >= 0 ? 'zielony' : 'czerwony'}">${dochod >= 0 ? '+' : ''}${kasa(dochod)}</span>
        </button>
        ${WO.pasekZwyciestwa()}
        <div class="stat potega" title="Potęga państwa w rankingu">${ikona('potega')}<span><small>Potęga</small>${M.potega(s, ja)}</span></div>
        <button class="glowny" id="b-tura" title="Skrót: E">Zakończ turę ${ikona('dalej')}</button>
        <button id="b-menu" title="Menu" aria-label="Menu">${ikona('menu')}</button>
      </div>
      <button class="surowce" id="b-sur" style="--kol:${Math.max(11, Math.ceil(M.surowceSwiata(s).length / 2))}" title="Magazyn i zużycie surowców">${sur}</button>
      ${kryzys ? `<button class="kryzys" data-dane="kryzys" title="${esc(kryzys.nazwa)}: ${esc(kryzys.opis)}. Kliknij, aby zobaczyć szczegóły.">${ikona('wplywy')} ${esc(kryzys.nazwa)}${kryzys.c ? ' · ' + esc(M.CIESNINY[kryzys.c].nazwa) : ''} · jeszcze ${s.kryzys.do - s.runda + 1} ${tury(s.kryzys.do - s.runda + 1)} ⓘ</button>` : ''}${WO.pasekZegara()}`;
    const zeg = $('#pasek [data-zegar]'); if (zeg) zeg.onclick = () => WO.arsenal('zaglada');
    $('#rozkazy').innerHTML = `
      ${[['b-sklep', 'sklep', 'Sklep', 'S'], ['b-karty', 'karty', 'Kontrakty', 'K'], ['b-woj', 'wojsko', 'Wojsko', 'W', 0, 'wojsko'], ['b-dyp', 'dyplomacja', 'Dyplomacja', 'D', oferty + WO.licznikRywali(), 'dyplomacja'],
        ['b-wp', 'wplywy', 'Wpływy', 'P', WO.licznikPaska(), 'wplywy'], ['b-kraj', 'kraj', 'Kraj', 'U', WO.licznikKraju(), 'kraj'], ['b-gosp', 'gielda', 'Gospodarka', 'G', 0, 'gospodarka'], ['b-nauka', 'nauka', 'Nauka', 'N', WO.licznikNauki(), 'nauka'], ['b-eks', 'ekspansja', 'Ekspansja', 'X', WO.licznikEkspansji(), 'ekspansja'], ['b-ars', 'arsenal', 'Arsenał', 'A', WO.licznikArs(), 'arsenal'], ['b-rank', 'ranking', 'Ranking', 'R', 0, 'ranking']]
        .map(([id, ik, nazwa, skrot, licznik, co]) => `<button id="${id}" title="Skrót: ${skrot}" ${co && !M.widacPrzycisk(s, ja, co) ? 'hidden' : ''}>${ikona(ik)}${nazwa}${licznik ? `<b>${licznik}</b>` : ''}</button>`).join('')}`;
    $('#b-panstwo').onclick = () => {
      if (UI.wybrane) { UI.wybrane = null; panelOtwarty = true; renderuj(); }
      else { panelOtwarty = !panelOtwarty; renderPanel(); }
    };
    $('#b-sur').onclick = () => sklep('surowce');
    $('#b-skarb').onclick = () => WO.prognoza();
    if ($('#b-zad')) $('#b-zad').onclick = () => (M.jestMisja(UI.stan) ? WO.misja() : WO.zwyciestwo(WO.ileNagrod() ? 'zadania' : 'drogi'));
    $('#b-karty').onclick = () => oknoKart(undefined, undefined, null);
    $('#b-sklep').onclick = () => sklep();
    $('#b-dyp').onclick = () => dyplomacja();
    $('#b-woj').onclick = () => wojska();
    $('#b-wp').onclick = () => WO.lista();
    $('#b-kraj').onclick = () => WO.krajOkno();
    $('#b-gosp').onclick = () => WO.gospodarka();
    $('#b-nauka').onclick = () => WO.nauka();
    $('#b-ars').onclick = () => WO.arsenal();
    $('#b-eks').onclick = () => WO.ekspansja();
    $('#b-rank').onclick = () => ranking();
    $('#b-menu').onclick = menuGry;
    $('#b-tura').onclick = koniecTury;
  }

  // Lewy panel: moje państwo albo kliknięte obce państwo
  let panelOtwarty = !kompakt.matches;
  // ---- Ukryte dane i zwiady (wersja 18) ----
  // dopisek przy liczbie z raportu: z której tury i od kogo (raport sojusznika)
  const zTury = R => (!R || R.zywo ? '' : ` <small class="wyciszony" title="Raport zwiadu – liczby mogą się mylić o 10–20%">≈ tura ${R.r}${R.od ? ' · ' + esc(narod(R.od).nazwa) : ''}</small>`);
  const nieznaneKrotko = rodzaj => `<span class="wyciszony" title="Nieznane – zleć zwiad: ${esc(M.ZWIADY[rodzaj].nazwa.toLowerCase())} – kliknij państwo na mapie, sekcja Wywiad">?</span>`;
  const nieznane = rodzaj => `<span class="wyciszony" title="Zleć zwiad w sekcji Wywiad">? (zwiad: ${esc(M.ZWIADY[rodzaj].nazwa.toLowerCase())})</span>`;
  // działy cudzego państwa z raportów: rodzaj zwiadu → pole raportu
  const ZNA_TUR = 3;   // okno wojny: zwiad wojskowy młodszy niż tyle tur pokazuje dokładne liczby
  const DZIALY_Z_RAPORTU = { wojsko: ['wojsko', 'zolnierze'], gospodarka: ['gospodarka', 'gospodarka'], technologia: ['technologia', 'naukowcy'], dyplomacja: ['dyplomacja', 'placowki'],
    wywiadZ: ['dyplomacja', 'agenci'], wywiadW: ['dyplomacja', 'kontrwywiad'], stabilnosc: ['stabilnosc', 'poparcie'], korupcja: ['stabilnosc', 'korupcja'], wplywy: ['stabilnosc', 'wplywy'] };
  // potęga i siła cudzego państwa: na żywo przy pełnym wglądzie, inaczej z raportów (potęga z każdego, siła z wojskowego)
  function potegaDla(kto) {
    const R = M.raportPotegi(UI.stan, UI.ja, kto);
    return R ? { v: Math.round(R.d.potega), R } : null;
  }
  function silaDla(kto) {
    const s = UI.stan;
    if (M.widziWszystko(s, UI.ja, kto)) return { v: M.silaWojska(s, kto), R: { zywo: true } };
    const R = M.raport(s, UI.ja, kto, 'wojsko');
    return R && R.d.sila !== undefined ? { v: R.d.sila, R } : null;
  }
  function dzialyZRaportow(kto) {
    const s = UI.stan;
    return `<div class="siatka">${Object.keys(M.DZIALY).map(k => {
      const z = DZIALY_Z_RAPORTU[k], R = z && M.raport(s, UI.ja, kto, z[0]), v = R && R.d[z[1]];
      return `<span>${M.DZIALY[k].ikona} ${esc(M.DZIALY[k].nazwa)}</span><span>${R && v !== undefined ? `${M.liczba(v, 1)}${esc(M.DZIALY[k].jedn.po)}${zTury(R)}` : z ? nieznane(z[0]) : '?'}</span>`;
    }).join('')}</div>`;
  }
  function wywiadHtml(kto) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), C = narod(kto);
    if (!C.zyje || !N || !N.zyje) return '';
    const lim = M.limitZwiadow(s, ja), teraz = M.zwiadyTeraz(s, ja), szansa = Math.round(M.szansaZwiadu(s, ja, kto) * 100);
    const wiersz = r => {
      const Z = M.ZWIADY[r], R = r === 'budynki' ? M.znaneBudynki(s, ja, kto)[0] : M.raport(s, ja, kto, r), k = M.kosztZwiadu(s, ja, r, kto);
      const stan = R ? `<small class="wyciszony">raport z tury ${R.r}${R.od ? ' · od: ' + esc(narod(R.od).nazwa) : ''}</small>` : '<small class="wyciszony">brak raportu</small>';
      const przycisk = r === 'budynki'
        ? `<select id="zw-miasto">${M.miasta(s, kto).map(m => `<option value="${m.id}">${esc(m.n)}</option>`).join('')}</select><button class="maly" data-zwiad="budynki" ${teraz >= lim || N.skarb < k ? 'disabled' : ''}>${kasa(k)}</button><button class="maly" id="zw-punkt" title="Koło o promieniu ${M.liczba(M.ZASADY.zwiady.promien, 1)}° wokół wskazanego punktu" ${teraz >= lim || N.skarb < k ? 'disabled' : ''}>📍 punkt</button>`
        : `<button class="maly" data-zwiad="${r}" ${teraz >= lim || N.skarb < k ? 'disabled' : ''}>${kasa(k)}</button>`;
      return `<div class="front" title="${esc(Z.opis)}"><span>${Z.ikona} ${esc(Z.nazwa)} ${stan}</span><span class="rzad">${przycisk}</span></div>`;
    };
    const soj = M.sojusznicy(s, ja).includes(kto), wyl = (N.bezWymiany || {})[kto] || (C.bezWymiany || {})[ja];
    return `<h3>🕵️ Wywiad ${temat('zwiady')}</h3><div class="opis">Szansa ${szansa}%, w tej turze ${teraz}/${lim}${(r => r > 0 ? `, zniżka za dobry wywiad −${Math.round(r * 100)}%` : '')(M.rabatWywiadu(s, ja, kto))}</div>
      ${Object.keys(M.ZWIADY).map(wiersz).join('')}
      ${soj ? `<div class="front"><span>🤝 Wymiana raportów z tym państwem</span><span><button class="maly" id="zw-wymiana">${wyl ? 'Włącz' : 'Wyłącz'}</button></span></div>` : ''}`;
  }
  function obsluzWywiad(p, kto) {
    p.querySelectorAll('[data-zwiad]').forEach(b => b.onclick = () => {
      const r = b.dataset.zwiad, a = { typ: 'zwiad', cel: kto, rodzaj: r };
      if (r === 'budynki') a.miasto = (p.querySelector('#zw-miasto') || {}).value;
      wykonaj(a); renderuj();
    });
    const pk = p.querySelector('#zw-punkt');
    if (pk) pk.onclick = () => { UI.zwiadBud = kto; UI.umocnij = UI.sledztwo = UI.noweMiasto = null; renderuj(); komunikat('Kliknij na mapie środek koła zwiadu budynków.', '', 5000); };
    const wy = p.querySelector('#zw-wymiana');
    if (wy) wy.onclick = () => { wykonaj({ typ: 'wymianaWywiadu', cel: kto }); renderuj(); };
  }

  function renderPanel() {
    const s = UI.stan, ja = UI.ja, p = $('#panel-teren'), t = UI.wybrane;
    const kto = t ? s.t[t].w : ja, N = narod(kto), moje = kto === ja;
    const T = t ? s.t[t] : null;
    const otwarty = !!t || panelOtwarty;
    $('#b-panstwo').setAttribute('aria-expanded', otwarty);
    p.hidden = !otwarty;
    if (!otwarty) return;
    if (p.dataset.kto !== kto) p.scrollTop = 0;
    const dzialy = p.dataset.kto === kto ? p.querySelector('.stan-dzialow') : null;
    p.dataset.kto = kto;
    // ukryte dane (wersja 18): cudze państwo bez wglądu – liczby tylko z raportów zwiadu (z błędem ±10–20%)
    const jawne = M.widziWszystko(s, ja, kto), rap = r => (jawne ? null : M.raport(s, ja, kto, r));
    const rWoj = rap('wojsko'), rGosp = rap('gospodarka'), rPot = jawne ? null : M.raportPotegi(s, ja, kto);
    let html = `<div class="panstwo-naglowek">
      <button class="zamknij" id="t-zamknij" title="${t ? 'Wróć do mojego państwa' : 'Ukryj panel'}">${ikona(t ? 'zamknij' : 'ukryj')}</button>
      <small>${t ? esc(M.nazwaT(s, t)) + (N.stolica === t ? ' · stolica' : '') + (T.r !== T.w ? ' · okupowane (' + esc(narod(T.r).nazwa) + ')' : '') : 'Twoje państwo'}</small>
      <h2>${kropka(N.kolor)}${esc(N.nazwa)}</h2>${t && T.w === ja && T.r !== ja && M.zajetyKraj(s, ja, T.r) ? `<button class="maly glowny" data-zajety="${T.r}">🏴 Zarządzaj: ${esc(narod(T.r).nazwa)}</button>` : ''}
      </div>${zdolnoscHtml(N)}${moje && Object.keys(N.perki || {}).length ? `<div class="premie">${Object.entries(N.perki).map(([k, v]) => `<span class="znacznik ${v < 0 ? 'wojna' : 'sojusz'}" title="${esc(M.PREMIE[k].opis)}">${M.PREMIE[k].ikona} ${esc(M.PREMIE[k].nazwa)} ${v < 0 ? '−' : '+'}${M.liczba(Math.abs(v) * 100, 1)}%</span>`).join(' ')}</div>` : ''}
      <div class="siatka">
        ${M.mocarstwo(s, kto) && M.znanyWyscig(s, ja, kto)[0] ? (x => `<span>Zwycięstwo</span><span>${M.DROGI[x.id].ikona} ${esc(M.DROGI[x.id].nazwa)} ${Math.round(x.p * 100)}%</span>`)(M.znanyWyscig(s, ja, kto)[0]) : ''}
        ${jawne ? `<span>Potęga</span><span>${ikona("potega")} ${M.potega(s, kto)}</span>` : `<span>Potęga</span><span>${rPot ? `${ikona("potega")} ${rPot.d.potega}${zTury(rPot)}` : nieznane('wojsko')}</span>`}
        ${WO.rywalPanel(kto)}${WO.krajPanel(kto)}${WO.gospPanel(kto)}${WO.naukaPanel(kto)}
        ${M.ochronaStartu(s, kto) ? `<span>Ochrona na start</span><span class="zielony">🛡️ ${M.ochronaStartu(s, kto)} ${tury(M.ochronaStartu(s, kto))}</span>` : ''}
        ${moje ? `<span>Przyjaciele</span><span>${M.przyjaciele(s, kto).length} <small class="wyciszony">podatki +${Math.round(100 * M.ZASADY.przyjazn.podatki * Math.min(M.ZASADY.przyjazn.max, M.przyjaciele(s, kto).length))}%</small></span>` : ''}
        ${jawne && N.glowice ? `<span>Głowice jądrowe</span><span>${GM.znak('bronie', 'atom', 16).repeat(N.glowice)} <small class="wyciszony">obrona +${Math.round(N.glowice * M.ZASADY.glowicaObrona * 100)}%${M.nietykalny(s, kto) ? ' · nietykalne' : ''}</small></span>` : ''}
        ${!jawne && rWoj && rWoj.d.glowice ? `<span>Głowice jądrowe</span><span>${GM.znak('bronie', 'atom', 16).repeat(rWoj.d.glowice)}${zTury(rWoj)}</span>` : ''}
        ${jawne ? `<span>Technologia wojska</span><span>${M.fmtTw(M.techWojska(N))}</span>` : rWoj ? `<span>Technologia wojska</span><span>${M.fmtTw(rWoj.d.tw)}${zTury(rWoj)}</span>` : ''}
        ${jawne ? `<span>Ochrona</span><span>${M.tarcze(s, kto).length ? '🛡️'.repeat(M.tarcze(s, kto).length) + ` <small class="wyciszony">do ${M.tarcze(s, kto).map(d => d - s.runda + 1).join(', ')} tur</small>` : '<span class="wyciszony">brak</span>'}</span>` : ''}
        ${jawne ? `<span>Siła wojska</span><span>${M.silaPkt(M.silaWojska(s, kto))} pkt${N.zaop ? '' : ' <small class="czerwony">bez zaopatrzenia</small>'}</span>` : `<span>Siła wojska</span><span>${rWoj ? `${M.silaPkt(rWoj.d.sila)} pkt${zTury(rWoj)}` : nieznane('wojsko')}</span>`}
        ${jawne ? `<span>PKB</span><span>${M.liczba(M.podatki(s, kto).podstawa, 1)} mld $</span>` : `<span>PKB</span><span>${rGosp ? `${M.liczba(rGosp.d.pkb, 1)} mld $${zTury(rGosp)}` : nieznane('gospodarka')}</span>`}
        ${jawne ? `<span>Podatki / turę</span><span>${kasa(M.podatki(s, kto).netto)}</span>` : rGosp ? `<span>Podatki / turę</span><span>${kasa(rGosp.d.dochod)}${zTury(rGosp)}</span>` : ''}
        ${M.sankcjeNa(s, kto).length ? `<span>Sankcje</span><span class="czerwony" title="${esc(M.sankcjeNa(s, kto).map(x => narod(x.od).nazwa + ' (do tury ' + x.do + ')').join(', '))}">🚫 ${M.sankcjeNa(s, kto).length} · podatki −${Math.round(M.karaSankcji(s, kto) * 100)}%</span>` : ''}
        ${M.embargoNa(s, kto).length ? `<span>Embargo</span><span class="czerwony">⛔ ${M.embargoNa(s, kto).map(x => esc(narod(x.dla).nazwa)).join(', ')}</span>` : ''}
        <span>Ziemie</span><span>${Math.round(M.ziemie(s, kto) * 100)}%</span>
        ${!N.kr && M.ustroj(s, kto) !== 'demokracja' ? `<span>Ustrój</span><span>${M.USTROJE[M.ustroj(s, kto)].ikona} ${M.USTROJE[M.ustroj(s, kto)].nazwa}</span>` : ''}
        ${M.patron(s, kto) ? `<span>Status</span><span class="czerwony">⛓ satelita: ${esc(narod(M.patron(s, kto)).nazwa)}</span>` : ''}
        ${M.satelityNarodu(s, kto).length ? `<span>Satelici</span><span>${M.satelityNarodu(s, kto).map(x => esc(narod(x).nazwa)).join(', ')}</span>` : ''}
        ${s.koncesje.some(k => k.dla === kto || k.od === kto) ? `<span>Koncesje</span><span>${s.koncesje.filter(k => k.dla === kto).map(k => `<span class="zielony" title="${esc(M.KONCESJE[k.typ].nazwa)} od: ${esc(narod(k.od).nazwa)} – jeszcze ${k.do - s.runda} tur">${M.KONCESJE[k.typ].ikona}</span>`).join(' ')} ${s.koncesje.filter(k => k.od === kto).map(k => `<span class="czerwony" title="${esc(M.KONCESJE[k.typ].nazwa)} dla: ${esc(narod(k.dla).nazwa)} – jeszcze ${k.do - s.runda} tur">${M.KONCESJE[k.typ].ikona}↗</span>`).join(' ')}</span>` : ''}
        ${moje && M.opozycjaNarodu(s, kto).length ? `<span>Opozycja</span><span>🔥 ${M.opozycjaNarodu(s, kto).map(x => esc(narod(x).nazwa)).join(', ')}</span>` : ''}
        <span>Szlak morski</span><span>${esc(M.SZLAKI[M.szlakNarodu(s, kto)].nazwa.replace(/^Szlak /, ''))}${M.szlakZablokowany(s, kto) ? ' <small class="czerwony">🚫 zablokowany</small>' : ''}</span>
        ${(s.inwestycje || []).some(i => i.od === kto || i.w === kto) ? `<span>Firmy zagraniczne</span><span>${(s.inwestycje || []).filter(i => i.od === kto).length} za granicą · ${M.inwestycjeW(s, kto).length} obcych</span>` : ''}
        ${moje ? '' : `<span>Relacje z tobą</span><span class="${M.relacja(s, ja, kto) > 20 ? 'zielony' : M.relacja(s, ja, kto) < -20 ? 'czerwony' : ''}">${M.relacja(s, ja, kto)}</span>`}
      </div>
      <details class="stan-dzialow" ${(dzialy?.open ?? moje) ? 'open' : ''}>
        <summary>Działy państwa</summary>${jawne ? dzialyHtml(N) : dzialyZRaportow(kto)}
      </details>${jawne ? '' : wywiadHtml(kto)}`;
    if (!moje) html = html.replace('<div class="siatka">', () => WO.panelHtml(kto) + '<div class="siatka">');
    if (!moje && M.wglad(s, ja, kto)) html += `<h3>🛰️ Zwiad lotniczy</h3><div class="raport" style="font-size:12.5px">
      <div>Skarbiec: <b>${kasa(N.skarb)}</b> · w drodze: ${N.dostawy.length ? N.dostawy.map(d => `${surowiec(d.s)} ${ilosc(d.s, d.ile)}`).join(' ') : 'nic'}</div>
      <div>${Object.keys(M.SUROWCE).filter(x => !M.SUROWCE[x].spec || N.sur[x] > 0).map(x => `${surowiec(x)} ${ilosc(x, N.sur[x])}`).join(' · ')}</div>
      ${N.zad ? zadaniaSkrot(kto) : ''}</div>`;
    const wr = M.wrogowie(s, kto);
    if (wr.length) html += `<h3>Wojny</h3>` + wr.map(x => { const po = M.postep(s, kto, x); return `<div class="front" ${moje ? `data-front="${x}" style="cursor:pointer" title="Działania wojenne"` : ''}><span>${moje ? '⚔ ' : ''}${esc(narod(x).nazwa)}</span><span class="${po > 0 ? 'zielony' : po < 0 ? 'czerwony' : ''}">${po > 0 ? '+' : ''}${Math.round(po)}/100</span></div>`; }).join('');
    const zb = (znak, ile, opis) => `<span class="bud-znak" title="${esc(opis)}">${sym(znak, 17)}${ile}</span>`;
    const bud = Object.entries(N.bud).filter(x => x[1] && !M.BUDYNKI[x[0]].wybor).map(([typ, ile]) => zb(M.znakBudynku({ typ }), ile, M.BUDYNKI[typ].nazwa))
      .concat(Object.entries(N.kopalnie).filter(x => x[1]).map(([x, ile]) => zb(M.ZNAKI.surowce[x], ile, 'Kopalnia: ' + M.SUROWCE[x].nazwa)))
      .concat(Object.entries(N.szyby).filter(x => x[1]).map(([x, ile]) => zb(M.ZNAKI.surowce[x], ile + '<small>m</small>', 'Mała kopalnia: ' + M.SUROWCE[x].nazwa)));
    if (jawne && bud.length) html += `<h3>Infrastruktura</h3><div class="bud-lista">${bud.join('')}</div>`;
    else if (!jawne) {   // cudze budynki: tylko znane ze zwiadów budynków (swoich i partnerów)
      const zn = M.widoczneBudynki(s, ja, kto), wg = {};
      for (const { o } of zn) wg[o.typ] = (wg[o.typ] || 0) + 1;
      html += `<h3>Infrastruktura</h3>${zn.length ? `<div class="bud-lista">${Object.entries(wg).map(([typ, ile]) => zb(M.znakBudynku({ typ }), ile, M.BUDYNKI[typ].nazwa)).join('')}</div>` : '<div class="wyciszony">nieznana</div>'}`;
    }
    if (moje) {
      const op = obcePlacowkiHtml(true);
      if (op) html += `<h3>Obce placówki u ciebie ${temat('placowki')}</h3><div class="opis">${op}</div>`;
      if (N.budowy.length) html += `<h3>W budowie</h3>` + N.budowy.map(b => `<div class="front"><span>${sym(M.znakBudynku(b), 15)} ${esc(M.BUDYNKI[b.typ].nazwa)}</span><span>${b.za} ${tury(b.za)}</span></div>`).join('');
      if (N.dostawy.length) html += `<h3>Dostawy w drodze</h3>` + N.dostawy.map(d => `<div class="front"><span>${surowiec(d.s)} ${esc(M.SUROWCE[d.s].nazwa)} ${ilosc(d.s, d.ile)}</span><span>${d.za} ${tury(d.za)}</span></div>`).join('');
      const blok = [...M.blokadySurowcow(s, ja)];
      if (blok.length) html += `<div class="uwaga czerwony">⛔ Blokada utrudnia ci zakup: ${blok.map(x => M.SUROWCE[x].nazwa).join(', ')}.</div>`;
    } else {
      const st = [M.wWojnie(s, ja, kto) ? '<span class="znacznik wojna">wojna</span>' : '', M.wSojuszu(s, ja, kto) ? '<span class="znacznik sojusz">sojusz</span>' : '', M.maUmowe(s, ja, kto) ? '<span class="znacznik">handel</span>' : ''].join(' ');
      html += `<div class="kontakty"><div>${st}</div><div class="rzad"><button class="maly" id="t-dyp">${ikona("dyplomacja")} Dyplomacja</button><button class="maly" id="t-neg" ${M.wWojnie(s, ja, kto) ? 'disabled' : ''}>${ikona("stabilnosc")} Negocjuj</button>${M.jestPatronem(s, ja, kto) ? '<button class="maly glowny" id="t-sat">⛓ Rozkazy</button>' : ''}${M.zajetyKraj(s, ja, kto) ? '<button class="maly glowny" data-zajety="' + kto + '">🏴 Zajęte ziemie</button>' : ''}<button class="maly" id="t-por">⚖️ Porównaj</button><button class="maly" id="t-op">${ikona("tajne")} Operacje tajne</button>${N.zyje ? `<button class="maly" id="t-spec">${ikona("wojsko")} Operacje specjalne</button>` : ''}<button class="maly wojna" id="t-ult" ${M.wWojnie(s, ja, kto) || M.patron(s, ja) === kto || (M.wSojuszu(s, ja, kto) && M.patron(s, kto) !== ja) ? 'disabled' : ''} title="Zażądaj koncesji pod groźbą ataku">${ikona("dziennik")} Ultimatum</button><button class="maly" id="t-inw" ${M.wWojnie(s, ja, kto) ? 'disabled' : ''} title="Firma zagraniczna w tym państwie – szczegóły w Sklep → Buduj">${sym(M.ZNAKI.inwestycja, 15)} Inwestuj</button>${M.wWojnie(s, ja, kto) ? '<button class="maly wojna" id="t-wojna">⚔ Działania wojenne</button>' : ''}</div></div>`;
    }
    p.innerHTML = html;
    zwijaneSekcje(p, 'h3');
    const kontakty = p.querySelector('.kontakty');
    if (kontakty) p.querySelector('.panstwo-naglowek').after(kontakty);
    p.querySelectorAll('[data-kraj]').forEach(b => b.onclick = () => WO.kraj(b.dataset.kraj));
    if ($('#t-spec')) $('#t-spec').onclick = () => wojska(kto);
    obsluzWywiad(p, kto);
    p.querySelectorAll('[data-wyrzuc]').forEach(b => b.onclick = () => zamknijPlacowke(b.dataset.wyrzuc, true));
    p.querySelectorAll('[data-front]').forEach(el => el.onclick = () => wojna(el.dataset.front));
    p.querySelector('#t-zamknij').onclick = () => {
      if (t) { UI.wybrane = null; renderuj(); }
      else { panelOtwarty = false; renderPanel(); }
    };
    if ($('#t-sat')) $('#t-sat').onclick = () => WO.satelita(kto);
    p.querySelectorAll('[data-zajety]').forEach(b => b.onclick = () => WO.zajetyKraj(b.dataset.zajety));
    if (!moje) {
      p.querySelector('#t-dyp').onclick = () => dyplomacja(kto);
      p.querySelector('#t-neg').onclick = () => negocjacje(kto);
      p.querySelector('#t-op').onclick = () => sklep('tajne', kto);
      p.querySelector('#t-ult').onclick = () => ultimatum(kto);
      p.querySelector('#t-por').onclick = () => WO.porownanie(ja, kto);
      p.querySelector('#t-inw').onclick = () => { celInwestycji = kto; sklep('budowa', null, 'firmy-zagr'); };
      const tw = p.querySelector('#t-wojna'); if (tw) tw.onclick = () => wojna(kto);
    }
  }

  // ---- Start ------------------------------------------------------------------
  document.addEventListener('DOMContentLoaded', () => {
    GM.start();
    new ResizeObserver(() => {
      document.documentElement.style.setProperty('--pasek', $('#pasek').offsetHeight + 'px');
    }).observe($('#pasek'));
    $('#centrum').onclick = () => GM.pokaz(M.scen(UI.stan).terytoria[narod(UI.ja).stolica].s);
    $('#raport-tury').innerHTML = ikona('dziennik') + 'Raport tury';
    $('#raport-tury').onclick = () => { if (UI.faza === 'gra' && UI.ja) raportTury(UI.ja); };
    kompakt.addEventListener('change', () => {
      panelOtwarty = !kompakt.matches;
      if (UI.faza === 'gra' && UI.ja) renderPanel();
    });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') { if (WO.klawisz(e)) e.preventDefault(); return; }
      if (UI.faza !== 'gra') return;
      if (!$('#okno') && $('.legenda-lista:not([hidden])')) { $('[data-co="legenda"]').click(); return; }
      if (!$('#okno') && UI.umocnij) { UI.umocnij = UI.umStart = null; renderuj(); return; }   // koniec stawiania fortyfikacji
      const o = $('#okno');
      if (o && o.querySelector('.zamknij')) zamknijOkno(); else if (!o) { if (kompakt.matches) panelOtwarty = false; UI.wybrane = null; renderuj(); }
    });
    menuStart();
    // mapa w tle menu
    GM.wczytaj(window.SCENARIUSZE['2026']).then(() => { if (UI.faza === 'menu') GM.odswiez(M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 1 })); }).catch(() => {});
  });
})();
