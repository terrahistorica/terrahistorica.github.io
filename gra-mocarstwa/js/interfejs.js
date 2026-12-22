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

  function okno(html, { klasa = '', przyMapie = false, zamykalne = true } = {}) {
    const poprzednie = $('#okno .okno');
    const przewiniecie = poprzednie?.scrollTop || 0;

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
    document.body.appendChild(tlo);
    const zak = pole.querySelector('[data-zak].aktywna');
    const tenSamSklep = zak && zak.dataset.zak === poprzednie?.querySelector('[data-zak].aktywna')?.dataset.zak;
    const teSameKarty = pole.querySelector('.surowce-wybor') && poprzednie?.querySelector('.surowce-wybor');
    if (teSameKarty || tenSamSklep) pole.scrollTop = przewiniecie;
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

  function wykonaj(akcja) {
    const w = M.akcja(UI.stan, UI.ja, akcja);
    if (!w.ok) komunikat(w.blad, 'blad', 5000);
    else if (w.tekst) komunikat(w.tekst, w.zgoda === false || w.udana === false ? 'blad' : 'dobry', w.zgoda === false ? 7000 : 3500);
    for (const t of w.zadania || []) komunikat('🎯 ' + t, 'zadanie', 6000);
    renderuj();
    // wykonanie ostatniego zadania kończy grę od razu, w środku tury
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
      return d && d.stan && d.stan.wersja === M.WERSJA_ZAPISU ? d : null;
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
    UI.faza = 'menu';
    $('#gra-ui').hidden = true;
    const zapis = wczytajLokalnie();
    let opisZapisu = '';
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
          <button id="m-plik">Wczytaj z pliku</button>
          <button id="m-zasady">Jak grać?</button>
        </div>
        <a href="../index.html">← wszystkie mapy</a>
      </div>`, { klasa: 'waskie', zamykalne: false });
    o.parentElement.classList.add('tlo-menu');   // tło: grafika/menu.jpg
    if (zapis) o.querySelector('#m-kontynuuj').onclick = () => wznow(zapis);
    o.querySelector('#m-nowa').onclick = wyborScenariusza;
    o.querySelector('#m-plik').onclick = wczytajZPliku;
    o.querySelector('#m-zasady').onclick = () => zasady(menuStart);
  }

  function wyborScenariusza() {
    const karty = Object.values(window.SCENARIUSZE).sort((a, b) => a.rok - b.rok).map(s => `
      <button class="karta" data-scen="${s.id}">
        <div class="rok">${s.rok}</div>
        <h3>${esc(s.nazwa.replace(/ [0-9]{4}$/, ''))}</h3>
        <p>${esc(s.opis)}</p>
        <p>${Object.keys(s.narody).length} państw · ${Object.keys(s.terytoria).length} terytoriów</p>
      </button>`).join('');
    const o = okno(`<h2>Wybierz scenariusz</h2><div class="karty">${karty}</div>
      <div class="stopka"><button id="s-wstecz">← Wstecz</button></div>`, { zamykalne: false });
    o.querySelectorAll('.karta').forEach(k => k.onclick = () => wyborPanstw(k.dataset.scen));
    o.querySelector('#s-wstecz').onclick = menuStart;
  }

  async function wyborPanstw(scenId) {
    const sc = window.SCENARIUSZE[scenId];
    try { await GM.wczytaj(sc); } catch (e) { komunikat(e.message + ' (uruchom grę przez Live Server)', 'blad', 6000); return; }
    GM.swiat();
    const podglad = M.nowaGra({ scenariusz: scenId, gracze: [], ziarno: 1 });
    UI.stan = podglad; UI.faza = 'wybor';
    const gracze = [];
    let trudnosc = 'agresywny';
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
      const polecane = sc.grywalne.map(n => {
        const N = podglad.narody[n];
        const Zd = M.ZDOLNOSCI[N.zdolnosc];
        return `<button class="maly ${gracze.includes(n) ? 'wybrany' : ''}" data-n="${n}" title="${esc(staleTekst(N))}${Zd ? ' · ' + esc(Zd.nazwa) + ': ' + esc(Zd.opis) : ''}">${kropka(N.kolor)}${esc(N.nazwa)}</button>`;
      }).join('');
      const lista = gracze.map((n, i) => {
        const N = podglad.narody[n];
        return `<div class="gracz"><span class="nr">${i + 1}.</span>${kropka(N.kolor)}<span class="nazwa">${esc(N.nazwa)}
          ${N.stale ? `<div class="opis">Stałe bonusy: ${esc(staleTekst(N))}</div>` : ''}${zdolnoscHtml(N)}</span>
          <button class="maly" data-usun="${n}">✕</button></div>`;
      }).join('') || '<div class="wyciszony">Nikt jeszcze nie wybrał państwa.</div>';
      o.innerHTML = `
        <h2>${esc(sc.nazwa)}</h2>
        <div class="wyciszony" style="font-size:13px">${esc(sc.opis)}</div>
        <h3 class="sekcja">Państwa do wyboru (${sc.grywalne.length})</h3>
        <div class="panstwa-wybor">${polecane}</div>
        <div class="uwaga">Możesz też kliknąć wyróżnione państwo na mapie. Wszystkie państwa startują równo – o sile decydują wylosowane bonusy i twoje decyzje. Każde wybrane państwo to osobny gracz (gracie na zmianę przy jednym komputerze). Pozostałymi państwami świata kieruje komputer.</div>
        <h3 class="sekcja">Gracze</h3>
        <div class="gracze-lista">${lista}</div>
        <h3 class="sekcja">Poziom trudności</h3>
        <div class="panstwa-wybor">${Object.entries(M.ZASADY.trudnosc).map(([k, T]) => `<button class="maly ${k === trudnosc ? 'wybrany' : ''}" data-trud="${k}" title="${esc(T.opis)}">${esc(T.nazwa)}</button>`).join('')}</div>
        <div class="uwaga">${esc(M.ZASADY.trudnosc[trudnosc].nazwa)}: ${esc(M.ZASADY.trudnosc[trudnosc].opis)}.</div>
        <div class="stopka"><button id="w-wstecz">← Scenariusze</button><button class="glowny" id="w-start" ${gracze.length ? '' : 'disabled'}>Losuj bonusy ▶</button></div>`;
      o.querySelectorAll('[data-n]').forEach(b => b.onclick = () => przelacz(b.dataset.n));
      o.querySelectorAll('[data-usun]').forEach(b => b.onclick = () => przelacz(b.dataset.usun));
      o.querySelectorAll('[data-trud]').forEach(b => b.onclick = () => { trudnosc = b.dataset.trud; rysuj(); });
      o.querySelector('#w-wstecz').onclick = wyborScenariusza;
      o.querySelector('#w-start').onclick = () => rozpocznij(scenId, gracze.slice(), trudnosc);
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
    const karty = N.zestawy.map((z, i) => `<button class="karta zakryta" data-zestaw="${i}"><div class="znak-zap">?</div><div class="hrhr">Karta ${i + 1}</div></button>`).join('');
    const o = okno(`
      <div class="wyciszony">Losowanie bonusów przed grą${kolejka.length > 1 ? ' · przekaż komputer graczowi' : ''}</div>
      <h2 style="font-size:24px">${kropka(N.kolor)}${esc(N.nazwa)}</h2>
      <p>Wybierz jedną z pięciu zakrytych kart. Dwie karty mają same plusy, trzy są mieszane (plusy i minusy) – nie wiesz, która jest która. Po wyborze zobaczysz wszystkie pięć.</p>
      ${N.stale || N.zdolnosc ? `<div class="szansa"><b>To państwo ma zawsze:</b>${N.stale ? `<div class="bonusy">${bonusHtml(N.stale)}</div>` : ''}${zdolnoscHtml(N)}</div>` : ''}
      <div class="zestawy">${karty}</div>`, { klasa: 'szerokie', zamykalne: false });
    o.querySelectorAll('[data-zestaw]').forEach(k => k.onclick = () => {
      M.akcja(UI.stan, n, { typ: 'wybierzZestaw', i: +k.dataset.zestaw });
      const od = N.odkryte || { karty: [], wybrana: -1 };
      const odkryte = od.karty.map((z, i) => `<div class="karta odkryta ${i === od.wybrana ? 'wybrana' : 'wyciszona'}">
        <div class="rok">${i === od.wybrana ? '✔ Twoja karta' : `Karta ${i + 1}`}</div><div class="typ-karty ${z.typ}">${esc(TYPY_KART[z.typ] || '')}</div>
        <div class="bonusy">${Object.keys(z.b).length ? bonusHtml(z.b) : '<div class="wyciszony">bez zmian</div>'}</div></div>`).join('');
      const o2 = okno(`<div class="wyciszony">Karty odsłonięte</div>
        <h2 style="font-size:22px">${kropka(N.kolor)}${esc(N.nazwa)} – wylosowana karta</h2>
        <div class="zestawy">${odkryte}</div>
        <div class="uwaga">Firmy z karty dochodzą do startowych (albo z nich ubywają), a afery i obce siatki są ukryte w twoich budynkach – znajdziesz je śledztwem.</div>
        <div class="stopka"><button class="glowny" id="z-dalej">Dalej ▶</button></div>`, { klasa: 'szerokie', zamykalne: false });
      o2.querySelector('#z-dalej').onclick = () => wyborZestawow(kolejka, potem);
    });
  }

  // ---- Przebieg gry ---------------------------------------------------------
  function rozpocznij(scenId, gracze, trudnosc) {
    UI.stan = M.nowaGra({ scenariusz: scenId, gracze, trudnosc });
    UI.widziane = {}; UI.wybrane = null; UI.ja = null;
    GM.naKlik = () => {};
    wyborZestawow(gracze, () => { zamknijOkno(); przygotujGre(); petla(); });
  }

  async function wznow(dane) {
    const sc = window.SCENARIUSZE[dane.stan.scenariusz];
    if (!sc) { komunikat('Brak scenariusza ' + dane.stan.scenariusz, 'blad'); return; }
    try { await GM.wczytaj(sc); } catch (e) { komunikat(e.message, 'blad', 6000); return; }
    UI.stan = dane.stan; UI.widziane = dane.widziane || {}; UI.wybrane = null; UI.ja = null;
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
  function rozbudowaHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), maks = M.maxPoziomBudynku();
    if (!N.obiekty.length) return '<div class="uwaga">Nowy budynek to poziom 1 (60% pełnej wartości za 60% ceny). Gdy stanie na mapie, rozbudujesz go tutaj albo po kliknięciu jego znacznika – do poziomu 4.</div>';
    // przełącznik: ukryj budynki na najwyższym poziomie (zostają tylko te, które da się jeszcze ulepszyć); wybór pamięta przeglądarka
    const ukryj = ukryjMaksymalne(), naMaks = N.obiekty.filter(o => (o.poz || 1) >= maks).length;
    const wiersze = N.obiekty.map((o, i) => ({ o, i })).filter(({ o }) => !ukryj || (o.poz || 1) < maks).sort((a, b) => Object.keys(M.BUDYNKI).indexOf(a.o.typ) - Object.keys(M.BUDYNKI).indexOf(b.o.typ) || (b.o.poz || 1) - (a.o.poz || 1)).map(({ o, i }) => {
      const B = M.BUDYNKI[o.typ], poz = o.poz || 1, k = M.kosztRozbudowy(s, ja, i);
      const nie = !k || o.rozb === s.runda || N.skarb < k.pieniadze || Object.entries(k.sur).some(([x, q]) => N.sur[x] < q);
      return `<tr><td>${sym(M.znakBudynku(o))} <b>${esc(B.nazwa)}</b>${o.s ? ' – ' + esc(M.SUROWCE[o.s].nazwa.toLowerCase()) : ''}<div class="opis">${esc(M.nazwaT(s, o.t))}</div></td>
        <td style="white-space:nowrap" title="Poziom ${poz} z ${maks}"><span class="zloty">${'●'.repeat(poz)}</span><span class="wyciszony">${'○'.repeat(maks - poz)}</span></td>
        <td>${esc(M.efektBudynku(o.typ, poz))}${k ? `<div class="opis">po rozbudowie: ${esc(M.efektBudynku(o.typ, k.poziom))}</div>` : ''}</td>
        <td class="akcje">${k ? `<button class="maly" data-rozbuduj="${i}" ${nie ? 'disabled' : ''}>${o.rozb === s.runda ? 'już w tej turze' : `⬆ Poziom ${k.poziom}`}</button>${kosztBlok('Rozbudowa', kosztHtml(k, N))}` : '<span class="wyciszony">najwyższy poziom</span>'}${naprawaHtml(o, i)}</td></tr>`;
    }).join('');
    return `<h3 class="sekcja">Twoje budynki – rozbudowa <label class="przelacznik-rozb" title="Ukrywa budynki na poziomie ${maks} – zostają tylko te, które można ulepszyć"><input type="checkbox" id="r-ukryj" ${ukryj ? 'checked' : ''}> ukryj budynki na poziomie ${maks} (${naMaks})</label></h3>
      ${wiersze ? `<table class="tabela"><thead><tr><th>Budynek</th><th>Poziom</th><th>Co daje</th><th>Rozbudowa</th></tr></thead><tbody>${wiersze}</tbody></table>` : '<div class="opis">Wszystkie budynki mają już najwyższy poziom.</div>'}
      <div class="uwaga">Poziomy dają 60%, 100%, 150% i 225% pełnej wartości budynku. Rozbudowa działa od razu, jeden poziom na turę na budynek. Sabotaż zabiera budynkowi 1–3 poziomy (budynek na poziomie 1 znika) i budynek stoi, dopóki go nie odbudujesz (${Math.round(M.ZASADY.sabotaz.odbudowa * 100)}% wartości, gotowe w następnej turze). Sprzedaż zwraca ${Math.round(M.ZASADY.sabotaz.sprzedaz * 100)}% włożonych pieniędzy.</div>`;
  }

  // ---- Miasta (wersja 18): lista w Sklepie, kolej, nowe miasto, szturm, widok miasta --------------------------------
  let miastoBudowy = '';                       // Sklep → Infrastruktura: w którym mieście budować ('' = gra wybiera sama)
  const gdzieBudowy = {}, surBudowy = {};      // „w mieście / poza miastem” i surowiec kopalni – zostają po odświeżeniu okna
  const stacNa = (k, N) => !!k && N.skarb >= k.pieniadze && Object.entries(k.sur || {}).every(([x, q]) => N.sur[x] >= q);
  const mln = tys => M.liczba(tys / 1000, tys < 1000 ? 2 : 1);
  function miastaHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY.miasta, RK = M.ZASADY.kolej;
    const lista = M.miasta(s, ja), wBud = M.miastaWBudowie(s, ja);
    const wiersze = lista.map(m => {
      const z = M.zatrudnienie(s, m), k = M.kosztMiasta(s, ja, m.id), ku = M.kosztUmocnienMiasta(s, ja, m.id), r = M.przyrostMiasta(s, m);
      const nieRozb = !k || m.rozb === s.runda || m.wl || m.okr || !stacNa(k, N);
      return `<tr><td>🏙️ <b>${esc(m.n)}</b>${m.stol && !m.wl ? ' <span class="zloty">· stolica</span>' : ''}${m.wl ? ` <span class="czerwony">· zdobyte (${esc(narod(m.wl).nazwa)})</span>` : ''}${m.okr ? ' <span class="czerwony">· w okrążeniu</span>' : ''}
          <div class="opis">${esc(M.nazwaT(s, m.t))}${m.morze ? ' · nad morzem' : ''}${m.um ? ` · umocnienia ${m.um}/${R.umocnienia.koszt.length - 1}` : ''}</div></td>
        <td style="white-space:nowrap"><b>${m.poz}</b> <span class="wyciszony">z ${R.lud.length - 1}</span></td>
        <td style="white-space:nowrap"><b>${mln(m.lud)}</b> / ${mln(M.maxLudnosc(m))} mln<div class="opis">${r > 0 ? `+${M.liczba(r * 100, 1)}% na turę` : m.lud >= M.maxLudnosc(m) ? 'pełne – rozbuduj miasto' : 'bez przyrostu'}</div></td>
        <td style="white-space:nowrap">${z.zajete}/${z.miejsca}<div class="opis">wolnych rąk ${M.liczba(z.wolni, 0)} tys.${z.stoi ? ` · <span class="czerwony">${z.stoi} stoi</span>` : ''}</div></td>
        <td class="akcje-miasta"><div class="przyciski-miasta"><button class="przycisk-miasta glowny" data-miasto-widok="${m.id}">🏙️ Widok miasta</button>
          ${k ? `<button class="przycisk-miasta" data-miasto-rozb="${m.id}" ${nieRozb ? 'disabled' : ''}>${m.rozb === s.runda ? 'już w tej turze' : `⬆ Poziom ${k.poziom}`}</button>` : ''}
          ${ku ? `<button class="przycisk-miasta" data-miasto-um="${m.id}" ${stacNa(ku, N) ? '' : 'disabled'}>🧱 Umocnij (${ku.poziom})</button>` : ''}</div>
          <div class="koszty-miasta">${k ? kosztBlok('Rozbudowa', kosztHtml(k, N), `do ${mln(R.lud[k.poziom])} mln, ${R.miejsca[k.poziom]} miejsc`) : '<div class="opis">najwyższy poziom</div>'}${ku ? kosztBlok('Umocnienia', kosztHtml(ku, N), `obrona +${Math.round(ku.poziom * R.umocnienia.obrona * 100)}%`) : ''}</div></td></tr>`;
    }).join('');
    const kk = M.kosztKolei(s, ja), kn = M.kosztNowegoMiasta(s, ja), ileMiast = lista.length + wBud.length;
    const kolejOpis = p => `mobilizacja ×${M.liczba(RK.mobilizacja[p] || 1, 2)}, PKB z budynków +${Math.round((RK.pkb[p] || 0) * 100)}%, podwójna dostawa od sąsiadów ${Math.round((RK.dostawa[p] || 0) * 100)}%`;
    return `<h3 class="sekcja">🏙️ Miasta i kolej</h3>
      <table class="tabela"><thead><tr><th>Miasto</th><th>Poziom</th><th>Ludność</th><th>Miejsca</th><th class="srodek">Widok i rozbudowa</th></tr></thead><tbody>${wiersze || '<tr><td colspan="5" class="wyciszony">Nie masz żadnego miasta.</td></tr>'}</tbody></table>
      ${wBud.length ? `<div class="opis">Nowe miasta w budowie: ${wBud.map(m => `${esc(m.n)} (gotowe za ${m.za} ${tury(m.za)})`).join(', ')}</div>` : ''}
      <div class="szansa"><b>🚆 Kolej</b> – poziom <b>${N.kolej || 0}</b> z ${RK.max}${N.kolej ? `: ${kolejOpis(N.kolej)}` : ' – <span class="czerwony">bez kolei nie ma mobilizacji</span>'}.
        ${kk ? `<div class="koszt-z-przyciskiem"><button class="maly" id="b-kolej" ${N.kolejR === s.runda || !stacNa(kk, N) ? 'disabled' : ''}>${N.kolejR === s.runda ? 'już w tej turze' : `⬆ Poziom ${kk.poziom}`}</button>${kosztBlok('Rozbudowa kolei', kosztHtml(kk, N), 'da: ' + kolejOpis(kk.poziom))}</div>` : '<span class="wyciszony">najwyższy poziom</span>'}</div>
      <div class="szansa"><b>🏗️ Nowe miasto</b> – zaczyna od poziomu 1 i ${R.nowe.lud} tys. mieszkańców. Najwyżej ${R.nowe.max} miast (masz ${ileMiast}).
        <div class="koszt-z-przyciskiem"><button class="maly" id="b-nowe-miasto" ${ileMiast >= R.nowe.max || !stacNa(kn, N) ? 'disabled' : ''}>Wskaż miejsce na mapie</button>${kosztBlok('Koszt', kosztHtml(kn, N), `gotowe za ${kn.tury} ${tury(kn.tury)}`)}</div></div>
      <div class="uwaga">Budynki zatrudniają mieszkańców swojego miasta – gdy ludzi zabraknie, ostatnie budynki stoją. Ludność rośnie co turę (szybciej ze szpitalem i przy dobrym poparciu, wolniej w czasie wojny), ale tylko do granicy poziomu miasta. Rekruci z koszar i polegli żołnierze ubywają z ludności.</div>`;
  }
  // Okno wojny: okrążone miasta – twoje (bronią się z zapasów) i wroga (możesz je szturmować)
  function miastaWojnyHtml(cel) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY.miasta, RS = R.szturm;
    const wroga = (s.miasta || []).filter(m => m.kto === cel && m.okr && m.okr.zw === ja), moje = (s.miasta || []).filter(m => m.kto === ja && m.okr && m.okr.zw === cel);
    const zdobyte = (s.miasta || []).filter(m => m.kto === ja && m.wl === cel);
    if (!wroga.length && !moje.length && !zdobyte.length) return `<div class="opis" style="margin:8px 0">🏙️ Terytorium pada dopiero wtedy, gdy padną wszystkie jego miasta. Miasta za linią frontu są okrążone: bronią się z zapasów, głodują i kapitulują albo zdobywa się je szturmem (${kasa(M.kosztSzturmu(s, ja).pieniadze)}, co najmniej ${RS.piechota} tys. piechoty i ${RS.haubice} haubic).</div>`;
    const zap = m => Object.entries(m.okr.sur || {}).filter(([, q]) => q > 0).map(([x, q]) => `${surowiec(x)} ${ilosc(x, q)}`).join(' ') || '<span class="czerwony">brak</span>';
    const ks = M.kosztSzturmu(s, ja), uzyty = m => N.ataki.includes('szturm:' + m.id);
    return `<h3 class="sekcja">🏙️ Miasta w okrążeniu</h3><table class="tabela"><thead><tr><th>Miasto</th><th>Ludność</th><th>Zapasy</th><th></th></tr></thead><tbody>
      ${wroga.map(m => { const sz = M.szansaSzturmu(s, ja, m); return `<tr><td><b>${esc(m.n)}</b> <span class="wyciszony">· ${esc(narod(m.kto).nazwa)}</span><div class="opis">okrążone od tury ${m.okr.od}${m.okr.glod ? ` · głód ${m.okr.glod} ${tury(m.okr.glod)}` : ''}${m.um ? ` · umocnienia ${m.um}` : ''}</div></td>
        <td style="white-space:nowrap">${mln(m.lud)} mln<div class="opis">kapituluje przy ${mln(m.okr.lud0 * (1 - R.oblezenie.kapitulacja))} mln</div></td><td>${zap(m)}</td>
        <td class="akcje"><button class="maly wojna" data-szturm="${m.id}" ${uzyty(m) || !stacNa(ks, N) ? 'disabled' : ''}>${uzyty(m) ? 'już w tej turze' : '🏰 Szturm'}</button><div class="opis ${sz >= 0.5 ? 'zielony' : 'czerwony'}">szansa ${Math.round(sz * 100)}% · ${kosztHtml(ks, N)}</div></td></tr>`; }).join('')}
      ${moje.map(m => `<tr><td><b>${esc(m.n)}</b> <span class="zloty">· twoje</span><div class="opis">okrążone od tury ${m.okr.od}${m.okr.glod ? ` · <span class="czerwony">głód ${m.okr.glod} ${tury(m.okr.glod)}</span>` : ''}</div></td>
        <td style="white-space:nowrap">${mln(m.lud)} mln<div class="opis">kapituluje przy ${mln(m.okr.lud0 * (1 - R.oblezenie.kapitulacja))} mln</div></td><td>${zap(m)}</td>
        <td class="akcje">${m.um < R.umocnienia.koszt.length - 1 ? `<button class="maly" data-miasto-um="${m.id}" ${stacNa(M.kosztUmocnienMiasta(s, ja, m.id), N) ? '' : 'disabled'}>🧱 Umocnij</button>` : ''}<button class="maly" data-miasto-widok="${m.id}">Widok</button></td></tr>`).join('')}
      ${zdobyte.map(m => `<tr><td><b>${esc(m.n)}</b> <span class="zielony">· zdobyte</span></td><td>${mln(m.lud)} mln</td><td class="wyciszony">–</td><td class="akcje"><button class="maly" data-miasto-widok="${m.id}">Widok</button></td></tr>`).join('')}
      </tbody></table>
      <div class="opis">Szturm: szansa = twoja siła natarcia ÷ (twoja siła + obrona wroga × umocnienia miasta × osłabienie głodem). Udany: miasto twoje, giną ${RS.zwyciestwo} tys. twoich żołnierzy i ${Math.round(RS.ludnosc * 100)}% mieszkańców; nieudany: ${RS.porazka} tys. poległych. Okrążone miasto zużywa ${M.liczba(R.oblezenie.paliwo, 1)} tys. t paliwa na 1 mln mieszkańców na turę; bez zapasów traci ${Math.round(R.oblezenie.glod * 100)}% ludności i ${Math.round(R.oblezenie.oslabienie * 100)}% obrony co turę, a po utracie ${Math.round(R.oblezenie.kapitulacja * 100)}% ludności kapituluje.</div>`;
  }
  async function szturmMiasta(id) {
    const s = UI.stan, m = M.miasto(s, id);
    if (!m) return;
    if (!await pytaj(`Szturm na ${m.n}?\n\nKoszt: ${kasa(M.kosztSzturmu(s, UI.ja).pieniadze)}. Szansa: ${Math.round(M.szansaSzturmu(s, UI.ja, m) * 100)}%.\nUdany: miasto twoje (giną ${M.ZASADY.miasta.szturm.zwyciestwo} tys. twoich żołnierzy). Nieudany: ${M.ZASADY.miasta.szturm.porazka} tys. poległych.`, { tak: 'Do szturmu', grozne: true, ikona: '🏰' })) return false;
    return wykonaj({ typ: 'szturm', m: id });
  }
  // przyciski miast w oknach (Sklep, wojna, widok miasta); powrot = odświeżenie okna, z którego kliknięto
  function obsluzMiasta(o, powrot) {
    o.querySelectorAll('[data-miasto-widok]').forEach(b => b.onclick = () => widokMiasta(b.dataset.miastoWidok, powrot));
    o.querySelectorAll('[data-miasto-rozb]').forEach(b => b.onclick = () => { wykonaj({ typ: 'rozbudujMiasto', m: b.dataset.miastoRozb }); powrot(); });
    o.querySelectorAll('[data-miasto-um]').forEach(b => b.onclick = () => { wykonaj({ typ: 'umocnijMiasto', m: b.dataset.miastoUm }); powrot(); });
    o.querySelectorAll('[data-szturm]').forEach(b => b.onclick = () => szturmMiasta(b.dataset.szturm).then(w => { if (w !== false) powrot(); }));
    const k = o.querySelector('#b-kolej');
    if (k) k.onclick = () => { wykonaj({ typ: 'kolej' }); powrot(); };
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
    // miasto nad morzem (poziomy 4–9) ma mapę portową: największy plac nad wodą (GR.port) jest placem portu
    const GR = (m.morze && GG.portowe && GG.portowe[Math.min(m.poz, 9)]) || GG.mapy[Math.min(m.poz, 9)] || null, ilePlacow = GR ? GR.place.length : (R.miejsca[m.poz] || 1);
    const placPortu = GR && GR.port !== undefined ? GR.port : -1;
    const grafika = typ => GG.budynki[typ] && GG.budynki[typ][pora] ? GG.budynki[typ] : null;
    const stanBud = o => o.wl ? `zajęty (${esc(narod(o.wl).nazwa)})` : o.sab ? (o.naprawa ? 'w odbudowie' : 'stoi po sabotażu') : o.stoi ? 'stoi – brak ludzi' : 'działa';
    const infoBud = o => `${esc(M.BUDYNKI[o.typ].nazwa)}${o.s ? ' – ' + esc(M.SUROWCE[o.s].nazwa.toLowerCase()) : ''} · poziom ${o.poz || 1}|${stanBud(o)} · ${M.pracownicy(o.typ) ? `zatrudnia ${M.pracownicy(o.typ)} tys.` : 'bez pracowników'}|kliknij – szczegóły`;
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
    reszta.slice(0, wolneIdx.length).forEach((p, j) => { place[wolneIdx[j]] = p; });
    const nadmiar = reszta.slice(wolneIdx.length);
    const placHtml = (p, styl, k) => {
      const port = k === placPortu ? ' plac-portu' : '';
      if (p && p.x) { const o = p.x.o;
        return `<div class="plac plan-budynek${port}${o.stoi ? ' stoi' : ''}${o.sab ? ' sab' : ''}${o.wl ? ' zajety' : ''}" ${styl} data-info="${infoBud(o)}" data-k="${p.x.i}">${obraz(o)}
          <span class="plac-poz" title="Poziom budynku">${o.poz || 1}</span>${o.sab ? '<span class="plac-stan">💥</span>' : o.stoi ? '<span class="plac-stan" title="Stoi – brak ludzi">⚠</span>' : ''}
          <small>${esc(M.BUDYNKI[o.typ].nazwa)}</small></div>`; }
      if (p && p.b) return `<div class="plac budowa${port}" ${styl} data-info="${esc(M.BUDYNKI[p.b.typ].nazwa)} – w budowie|gotowe za ${p.b.za} ${tury(p.b.za)}|">${obraz(p.b)}<small>🏗️ ${esc(M.BUDYNKI[p.b.typ].nazwa)} · za ${p.b.za} ${tury(p.b.za)}</small></div>`;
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
      statek = `<img class="statek" src="${GG.statek[pora]}" alt="" draggable="false" style="left:${proc((x0 + x1) / 2 - sw / 2, GR.w)};top:${proc(dol - sh, GR.h)};width:${proc(sw, GR.w)};z-index:${2 + Math.round(dol / 20)}">`;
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
      <div class="miasto-wiersz"><span>Ludność${jawne ? '' : ' <small class="wyciszony">(szacunek ±20%)</small>'}</span><b>${jawne ? '' : '≈'}${mln(lud)} / ${mln(M.maxLudnosc(m))} mln</b></div><div class="miasto-pasek"><span style="width:${procLud}%"></span></div>
      ${jawne ? '' : '<div class="opis">Budynki, zatrudnienie i budowy cudzego miasta znasz tylko ze zwiadu budynków (panel państwa → Wywiad).</div>'}
      <div class="opis" ${jawne ? '' : 'hidden'}>${pr > 0 ? `przyrost +${M.liczba(pr * 100, 1)}% na turę` : m.lud >= M.maxLudnosc(m) ? 'pełne – rozbudowa podniesie granicę' : 'bez przyrostu (okrążenie, budowa albo zdobyte miasto)'}</div>
      ${jawne ? `<div class="miasto-wiersz"><span>Miejsca na budynki</span><b>${z.zajete} / ${z.miejsca}</b></div><div class="miasto-pasek"><span style="width:${procMiejsc}%"></span></div>
      <div class="miasto-wiersz"><span>Pracuje</span><b>${M.liczba(z.pracuje, 0)} tys.</b></div>
      <div class="miasto-wiersz"><span>Zarezerwowani na budowy</span><b>${M.liczba(z.rezerwa, 0)} tys.</b></div>
      <div class="miasto-wiersz"><span>Wolne ręce do pracy</span><b class="${z.wolni < 50 ? 'czerwony' : 'zielony'}">${M.liczba(z.wolni, 0)} tys.</b></div>` : `<div class="miasto-wiersz"><span>Miejsca na budynki</span><b>${z.miejsca}</b></div>`}
      ${jawne && z.stoi ? `<div class="czerwony">${z.stoi} ${z.stoi === 1 ? 'budynek stoi' : 'budynki stoją'} – brak ludzi do pracy.</div>` : ''}
      <div class="miasto-wiersz"><span>Umocnienia</span><b>${m.um || 0} / ${R.umocnienia.koszt.length - 1}${m.um ? ` (+${Math.round(m.um * R.umocnienia.obrona * 100)}%)` : ''}</b></div>
      ${m.okr ? `<div class="czerwony">🔥 Okrążone przez: ${esc(narod(m.okr.zw).nazwa)} (od tury ${m.okr.od}). Zapasy: ${Object.entries(m.okr.sur || {}).filter(([, q]) => q > 0).map(([x, q]) => `${surowiec(x)} ${ilosc(x, q)}`).join(' ') || 'brak'}${m.okr.glod ? ` · głód ${m.okr.glod} ${tury(m.okr.glod)}` : ''}</div>` : ''}
      <h3 class="sekcja">Budynki (${B.length}${jawne ? '' : ' znanych'})</h3>
      <div class="miasto-lista">${Object.values(grupy).map(g => `<div>${sym(M.znakBudynku(g.o), 16)} ${esc(M.BUDYNKI[g.o.typ].nazwa)}${g.o.s ? ' – ' + esc(M.SUROWCE[g.o.s].nazwa.toLowerCase()) : ''} <b>×${g.ile}</b>${g.stoi ? ` <span class="czerwony">(${g.stoi} stoi)</span>` : ''}</div>`).join('') || '<div class="wyciszony">Brak budynków.</div>'}
        ${budowy.map(b => `<div class="wyciszony">${sym(M.znakBudynku(b), 16)} ${esc(M.BUDYNKI[b.typ].nazwa)} – w budowie, za ${b.za} ${tury(b.za)}</div>`).join('')}
        ${czeka.map(b => `<div class="zloty">${sym(M.znakBudynku(b), 16)} ${esc(M.BUDYNKI[b.typ].nazwa)} – gotowy, czeka na miejsce</div>`).join('')}</div>
      <div class="miasto-przyciski">
        ${k ? `<button class="przycisk-miasta glowny" data-miasto-rozb="${m.id}" ${m.rozb === s.runda || m.wl || m.okr || !stacNa(k, N) ? 'disabled' : ''}>${m.rozb === s.runda ? 'już rozbudowane w tej turze' : `⬆ Poziom ${k.poziom}`}</button>${kosztBlok('Rozbudowa', kosztHtml(k, N), `do ${mln(R.lud[k.poziom])} mln, ${R.miejsca[k.poziom]} miejsc`)}` : ''}
        ${ku ? `<button class="przycisk-miasta" data-miasto-um="${m.id}" ${stacNa(ku, N) ? '' : 'disabled'}>🧱 Umocnienia ${ku.poziom}</button>${kosztBlok('Umocnienia', kosztHtml(ku, N), `obrona przy szturmie +${Math.round(ku.poziom * R.umocnienia.obrona * 100)}%`)}` : ''}
        ${szturm ? `<button class="przycisk-miasta wojna" data-szturm="${m.id}">🏰 Szturm · szansa ${Math.round(M.szansaSzturmu(s, ja, m) * 100)}%</button>${kosztBlok('Szturm', kosztHtml(M.kosztSzturmu(s, ja), N))}` : ''}
        <button class="przycisk-miasta" id="mw-mapa">🗺 Pokaż na mapie</button>
      </div></aside>`;
    const odswiez = i => widokMiasta(id, powrot, i);
    const naglowek = `<h2><span>🏙️ ${esc(m.n)}${m.stol && !m.wl ? ' <span class="zloty" title="Stolica">👑</span>' : ''}</span>
      <span class="miasto-chipy"><span>poziom <b>${m.poz}</b></span><span>${jawne ? '' : '≈'}<b>${mln(lud)}</b> mln</span>${jawne ? `<span>place <b>${z.zajete}/${z.miejsca}</b></span><span>wolne ręce <b class="${z.wolni < 50 ? 'czerwony' : ''}">${M.liczba(z.wolni, 0)} tys.</b></span>` : ''}<span class="wyciszony">${noc ? '🌙 noc' : '☀️ dzień'}</span></span></h2>
      <div class="miasto-pasek-gorny">
        ${moje && !m.wl && !m.okr && !(m.za > 0) ? `<button class="przycisk-miasta glowny" id="mw-buduj">🏗️ Buduj w mieście</button>` : ''}
        ${powrot ? '<button class="przycisk-miasta" id="mw-wroc">← Wróć</button>' : ''}
      </div>`;
    const o = okno(`${naglowek}
      <div class="miasto-widok"><div class="miasto-scena-pole">${scena}</div>${pasek || '<div></div>'}${bok}<div class="bud-karta" hidden></div><div class="plan-dymek" hidden></div></div>`, { klasa: 'miasto-okno' });
    obsluzMiasta(o, () => odswiez());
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
      const mojB = moje && !b.wl, kr = mojB ? M.kosztRozbudowy(s, ja, i) : null, prac = M.pracownicy(b.typ);
      const wiersz = (a, w) => `<div class="miasto-wiersz"><span>${a}</span><b>${w}</b></div>`;
      karta.innerHTML = `<button class="zamknij-karte" title="Zamknij">✕</button>
        <div class="bud-karta-obraz ${pora}">${g ? `<img src="${g[pora]}" alt="">` : znak(b, 96)}</div>
        <div class="bud-karta-tresc">
          <h3>${esc(Bd.nazwa)}${b.s ? ' – ' + esc(M.SUROWCE[b.s].nazwa.toLowerCase()) : ''}</h3>
          ${wiersz('Poziom', `${poz} z ${maks}`)}<div class="miasto-pasek"><span style="width:${Math.round(poz / maks * 100)}%"></span></div>
          ${wiersz('Stan', `<span class="${b.sab || b.stoi || b.wl ? 'czerwony' : 'zielony'}">${stanBud(b)}</span>`)}
          ${wiersz('Pracownicy', prac ? `${prac} tys.${b.stoi ? ' <span class="czerwony">(brak – stoi)</span>' : ''}` : 'nie potrzebuje')}
          ${wiersz('Miejsce', `${esc(m.n)} · ${b.poza ? 'poza miastem' : 'w mieście'}${b.t !== undefined ? ' · ' + esc(M.nazwaT(s, b.t)) : ''}`)}
          ${wiersz('Właściciel', `${esc(K.nazwa)}${b.wl ? ` <span class="czerwony">(zajęty przez: ${esc(narod(b.wl).nazwa)})</span>` : ''}`)}
          ${wiersz('Wartość', kasa(Math.round(M.wartoscBudynku(b.typ, poz))))}
          <div class="bud-efekt"><span class="wyciszony">Daje teraz:</span> ${esc(M.efektBudynku(b.typ, poz))}</div>
          ${poz < maks ? `<div class="bud-efekt"><span class="wyciszony">Na poziomie ${poz + 1}:</span> ${esc(M.efektBudynku(b.typ, poz + 1))}</div>` : '<div class="bud-efekt zielony">Najwyższy poziom.</div>'}
          ${mojB ? `<div class="bud-akcje">
            ${kr ? `<div class="koszt-z-przyciskiem"><button class="maly glowny" data-bud-rozb ${b.rozb === s.runda || b.sab || !stacNa(kr, N) ? 'disabled' : ''}>⬆ Rozbuduj do ${kr.poziom}</button>${kosztBlok('Rozbudowa', kosztHtml(kr, N), b.rozb === s.runda ? 'już rozbudowany w tej turze' : '')}</div>` : ''}
            ${naprawaHtml(b, i)}</div>` : !moje ? '' : '<div class="opis">Zajętego budynku nie rozbudujesz ani nie sprzedasz.</div>'}
        </div>`;
      karta.hidden = false; dymek.hidden = true;
      karta.querySelector('.zamknij-karte').onclick = () => { karta.hidden = true; };
      const r = karta.querySelector('[data-bud-rozb]');
      if (r) r.onclick = () => { wykonaj({ typ: 'rozbuduj', i }); odswiez(i); };
      const od = karta.querySelector('[data-odbuduj]');
      if (od) od.onclick = () => { wykonaj({ typ: 'odbuduj', i }); odswiez(i); };
      const sp = karta.querySelector('[data-sprzedaj]');
      if (sp) sp.onclick = () => sprzedajBudynek(i).then(ok => { if (ok) odswiez(); });
    };
    pole.querySelectorAll('[data-k]').forEach(g => g.onclick = () => pokazKarte(+g.dataset.k));
    if (pokazI !== undefined) pokazKarte(pokazI);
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
    if (!await pytaj(`Poprosić ${narod(sat).nazwa} o specjalną pomoc wojenną?\n\nDo twojej armii trafi: ${moze} (oraz pieniądze i brakujący surowiec). ${narod(sat).nazwa} nie wypowie przez to wojny.\nWojska służą u ciebie ${R.tury} tur, potem wracają. Na ten czas ${narod(sat).nazwa} słabnie o tyle samo, a ty utrzymujesz te wojska (zużywają twoje surowce).\n\nRelacje −${R.relacje}. Bunt albo uwolnienie satelity odsyła wojska od razu.`, { tak: 'Poproś o pomoc', ikona: '🪖' })) return false;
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
      else if (co === 'szturm') szturmMiasta(arg);
      else if (co === 'uwolnij') pytaj(`Uwolnić ${narod(arg).nazwa} z zależności?\n\nPrzestanie płacić trybut.`, { tak: 'Uwolnij', ikona: '🕊️' }).then(ok => { if (ok) wykonaj({ typ: 'uwolnij', cel: arg }); });
    };
    GM.opisTooltip = tid => {
      const s = UI.stan, T = s.t[tid], N = narod(T.w);
      let h = `<b>${esc(M.nazwaT(s, tid))}</b><br>${kropka(N.kolor)}${esc(N.nazwa)}`;
      const zl = Object.entries(M.zlozaTerytorium(s, tid));
      if (zl.length) h += `<br><span class="wyciszony">Eksport:</span> ${zl.map(([x, q]) => `${esc(M.SUROWCE[x].nazwa)} ${ilosc(x, q)}`).join(', ')} <span class="wyciszony">na turę</span>`;
      if (T.r !== T.w) h += `<br><span class="wyciszony">okupowane (${esc(narod(T.r).nazwa)})</span>`;
      const pat = M.patron(s, T.w);
      if (pat) h += `<br><span class="zloty">państwo satelickie – patron: ${esc(narod(pat).nazwa)}</span>`;
      for (const o of M.okupacjeFrontowe(s)) if (o.t === tid) h += `<br><span class="czerwony">front: ${esc(narod(o.kto).nazwa)} zajmuje ${Math.round(o.ulamek * 100)}%</span>`;
      if (UI.ja && T.w !== UI.ja) {
        if (M.wWojnie(s, UI.ja, T.w)) h += '<br><span class="czerwony">⚔ wróg</span>';
        else if (M.wSojuszu(s, UI.ja, T.w)) h += '<br><span class="zielony">🤝 sojusznik</span>';
      }
      return h;
    };
  }

  // Tury komputera, aż przyjdzie kolej człowieka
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
    UI.ja = n; UI.wybrane = null;
    const N = narod(n);
    const dalej = () => {
      zamknijOkno();
      renderuj();
      if (UI.widziane[n] === undefined || ludzie().length > 1 || pierwszyWidok) GM.pokaz(M.scen(UI.stan).terytoria[N.stolica].s, kompakt.matches ? 3.75 : 4.25);
      pierwszyWidok = false;
      raportTury(n);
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
    ['kraj', '🏛️ Kraj i finanse'], ['dostawy', '🚚 Dostawy'], ['kontrakty', '📦 Kontrakty'], ['budowy', '🏗️ Budowy'],
    ['zadania', '🎯 Zadania wykonane'], ['uklady', '🤝 Układy i dyplomacja'], ['wojna', '⚔ Wojna'], ['wywiad', '🕵️ Korupcja i wywiad'], ['inne', '🌍 Świat']
  ];
  // t = tekst wpisu, typ = typ wpisu w dzienniku (null = wiersz raportu własnego państwa)
  function kategoriaRaportu(t, typ) {
    if (/^🎯|wykonane zadanie/.test(t)) return 'zadania';
    if (/^(Dostawa|🏭|⛔ Kontrakt|⚠ Kontrakt|📦 Kontrakt:|Magazyny pełne)/.test(t)) return 'dostawy';
    if (/kontrakt/i.test(t)) return 'kontrakty';
    if (/^Gotowe:/.test(t)) return Object.values(M.UMOCNIENIA).some(u => t.includes(u.nazwa)) ? 'wojna' : 'budowy';
    if (typ === 'tajne' || /^(💸|🎭|🕵|Opozycja|⚠ Finansowanie opozycji|⚠ Zabrakło pieniędzy na opozycję)/.test(t)) return 'wywiad';
    if (typ === 'wojna' || /^(⚠ Wojsko|⚔|💣|🚀|🛡)/.test(t) || (typ === 'wazne' && /wojn|front|desant|nalot|okup/i.test(t))) return 'wojna';
    if (typ === 'dyplomacja' || (typ === 'wazne' && /sojusz|pokój|pakt|satelit|umow|ultimatum|koncesj/i.test(t))) return 'uklady';
    return typ === null ? 'kraj' : 'inne';
  }
  function raportTury(n) {
    const s = UI.stan, N = narod(n);
    const od = UI.widziane[n];
    // wpisy dziennika od ostatniej tury gracza (plus jego prywatne wpisy „info”, np. sprzęt z obcych fabryk)
    const wpisy = od === undefined ? [] : s.dziennik.filter(d => d.nr > od && (d.typ !== 'info' || d.tylko === n) && (d.tylko ? d.tylko === n : d.kto.includes(n) || d.typ === 'zadanie'));
    UI.widziane[n] = s.dziennikNr;
    const kat = Object.fromEntries(KATEGORIE_RAPORTU.map(([k]) => [k, []]));
    const klasa = t => (/^(⚠|🌪|⛔)/.test(t) ? 'czerwony' : /^✨/.test(t) ? 'zielony' : '');
    for (const t of N.raport) kat[kategoriaRaportu(t, null)].push(`<div class="${klasa(t)}">${esc(t)}</div>`);
    if (M.kryzys(s)) kat.kraj.push(`<div class="zloty">🌍 Trwa: ${esc(M.kryzys(s).nazwa)}${M.kryzys(s).c ? ' (' + esc(M.CIESNINY[M.kryzys(s).c].nazwa) + ')' : ''} – ${esc(M.kryzys(s).opis)}.</div>`);
    for (const d of wpisy) kat[kategoriaRaportu(d.tekst, d.typ)].push(`<div class="${d.typ === 'tajne' ? 'zloty' : klasa(d.tekst)}">${esc(d.d)} · ${esc(d.tekst)}</div>`);
    const sekcje = KATEGORIE_RAPORTU.filter(([k]) => kat[k].length).map(([k, nazwa]) => {
      const wiersze = kat[k].slice(-30), alarm = wiersze.some(w => w.startsWith('<div class="czerwony"'));
      return `<details class="kat-raportu" ${k === 'kraj' || k === 'zadania' || alarm ? 'open' : ''}><summary>${nazwa} <span class="wyciszony">(${kat[k].length})</span>${alarm ? ' <span class="czerwony">⚠</span>' : ''}</summary><div class="raport">${wiersze.join('')}</div></details>`;
    }).join('');
    const o = okno(`<h2>${ikona("kalendarz")} ${M.data(s)} <small>Raport kwartalny</small></h2>
      <h3 class="sekcja">${esc(N.nazwa)} · tura ${s.runda}</h3>
      ${sekcje || '<div class="wyciszony">Spokojny kwartał.</div>'}
      ${propozycjeHtml(s, n)}
      ${N.zad ? `<h3 class="sekcja">Zadania – ${N.zad.pkt} / ${M.ZASADY.zadania.cel} pkt</h3><div class="raport">${zadaniaSkrot(n)}</div>` : ''}
      <div class="stopka"><button data-zamknij>Zamknij</button>${N.zad ? `<button id="r-zad">${ikona("zadania")} Zadania</button>` : ''}<button class="glowny" id="r-karty">${ikona("karty")} Kontrakty</button></div>`, { klasa: 'srednie' });
    if (N.zad) o.querySelector('#r-zad').onclick = () => oknoZadan();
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
      return `<div class="postep-zadania">${pasekZadania(p)}<span>${i.duze ? '<b>' + esc(i.nazwa) + ':</b> ' : ''}${esc(i.opis)}</span><b class="zloty">+${i.pkt}</b></div>`;
    }).join('') || '<div class="wyciszony">Wszystkie zadania wykonane.</div>';
  }
  function oknoZadan() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), Zd = N.zad, cel = M.ZASADY.zadania.cel;
    if (!Zd) return;
    const karta = (z, i) => {
      const info = M.zadanieInfo(s, ja, z);
      return `<div class="zadanie ${info.duze ? 'duze' : ''}">
        <div class="zad-gora"><span class="zad-nazwa">${info.duze ? '⭐ Zadanie główne · ' : ''}${esc(info.nazwa)}</span><span class="zad-pkt">+${info.pkt} pkt</span></div>
        ${info.czesci.map(c => `<div class="zad-czesc ${c.ok ? 'ok' : ''}"><span>${c.ok ? '✔' : '○'} ${esc(c.opis)}</span>${pasekZadania(c.p)}</div>`).join('')}
        ${info.duze ? '' : `<div class="zad-dol"><button class="maly" data-wymien="${i}" title="Losuje inne małe zadanie. Każda wymiana jest droższa od poprzedniej.">🎲 Wymień za ${kasa(M.kosztWymiany(s, ja))}</button></div>`}
      </div>`;
    };
    const rywale = Object.keys(s.narody).filter(n => n !== ja && narod(n).zyje && narod(n).zad).sort((a, b) => narod(b).zad.pkt - narod(a).zad.pkt || narod(a).nazwa.localeCompare(narod(b).nazwa, 'pl')).slice(0, 8);
    const o = okno(`<h2>${ikona("zadania")} Zadania <span class="wyciszony" style="font-size:14px;font-weight:400">· ${esc(N.nazwa)}</span></h2>
      <div class="zad-wynik"><b>${Zd.pkt}</b> / ${cel} pkt <span class="poziom zad szeroki"><span style="width:${Math.min(100, Math.round(100 * Zd.pkt / cel))}%"></span></span></div>
      <p class="uwaga" style="margin:0 0 10px">Wygrywa państwo, które pierwsze wykona zadania warte razem ${cel} punktów. Zadanie zalicza się samo, gdy tylko spełnisz warunek. Nowych zadań nie będzie – małe możesz za to wymienić na inne (kolejna wymiana kosztuje więcej).</p>
      ${M.zadaniaGlowne(N).map(z => (z ? karta(z) : '<div class="zadanie duze zrobione">✔ Zadanie główne wykonane</div>')).join('')}
      <div class="zad-male">${Zd.male.map((z, i) => (z ? karta(z, i) : '')).join('')}</div>
      ${Zd.zrobione.length ? `<h3 class="sekcja">Wykonane</h3><div class="raport">${Zd.zrobione.map(z => `<div>✔ ${esc(z.nazwa)} <span class="zloty">+${z.pkt}</span> <span class="wyciszony">· tura ${z.r}</span></div>`).join('')}</div>` : ''}
      ${rywale.length ? `<h3 class="sekcja">Rywale</h3><div class="zad-rywale">${rywale.map(n => `<span>${kropka(narod(n).kolor)}${esc(narod(n).nazwa)} <b>${narod(n).zad.pkt}</b></span>`).join('')}</div>` : ''}`, {});
    o.querySelectorAll('[data-wymien]').forEach(b => b.onclick = () => { wykonaj({ typ: 'wymienZadanie', i: +b.dataset.wymien }); oknoZadan(); });
  }

  function koniecTury() {
    if (UI.faza !== 'gra' || !UI.ja) return;
    M.akcja(UI.stan, UI.ja, { typ: 'koniecTury' });
    UI.wybrane = null; UI.ja = null; UI.umocnij = null; UI.sledztwo = null; UI.noweMiasto = null; UI.zwiadBud = null; UI.umStart = null;
    GM.podgladKola(null);
    $('#wojny-panel').hidden = true;
    zamknijOkno();
    petla();
  }

  function pokazKoniec(n, wTrakcieTury) {
    const k = UI.stan.koniec;
    if (k) k.pokazane = true;
    const Zw = k && k.zwyciezca ? narod(k.zwyciezca) : null;
    const powod = !k ? '' : k.powod === 'zadania' ? `Wykonane zadania warte ${Zw.zad.pkt} punktów (potrzeba ${M.ZASADY.zadania.cel}).` : k.powod === 'ostatni' ? 'Ostatni gracz, który przetrwał.' : 'Wszystkie państwa graczy upadły.';
    const lista = k && k.powod === 'zadania' ? `<div class="raport" style="text-align:left;margin-top:8px">${Zw.zad.zrobione.map(z => `<div>✔ ${esc(z.nazwa)} <span class="zloty">+${z.pkt}</span> <span class="wyciszony">· tura ${z.r}</span></div>`).join('')}</div>` : '';
    const o = okno(`<div style="text-align:center" class="koniec-gry">
      <h2 style="font-size:26px">${Zw ? '🏆 ' + esc(Zw.nazwa) : 'Koniec gry'}</h2>
      <p>${powod}</p>${lista}
      <div class="rzad" style="justify-content:center;margin-top:14px">
        ${n ? '<button class="glowny" id="k-dalej">Graj dalej</button>' : ''}
        <button id="k-ranking">Ranking</button><button id="k-menu">Menu główne</button></div></div>`, { klasa: 'waskie', zamykalne: false });
    if (n) o.querySelector('#k-dalej').onclick = () => { if (wTrakcieTury) { zamknijOkno(); renderuj(); } else rozpocznijTure(n); };
    o.querySelector('#k-ranking').onclick = () => ranking(() => pokazKoniec(n, wTrakcieTury));
    o.querySelector('#k-menu').onclick = () => { localStorage.removeItem(KLUCZ_ZAPISU); menuStart(); };
  }

  const dlugosc = lng => ((lng + 540) % 360) - 180;   // długość geograficzna sprowadzona do −180…180
  function klikMapy(tid, latlng) {
    if (UI.faza !== 'gra') return;
    const N = UI.ja && narod(UI.ja);
    // gotowy budynek czeka na miejsce: kliknięcie na własnej ziemi stawia znacznik
    if (N && N.czeka.length) {
      if (!tid || !latlng || UI.stan.t[tid].w !== UI.ja) { komunikat('Wybierz miejsce na terenie swojego państwa.', 'blad'); return; }
      wykonaj({ typ: 'postaw', i: 0, t: tid, p: [latlng.lat, dlugosc(latlng.lng)] });
      return;
    }
    // nowe miasto (Sklep → Infrastruktura → Miasta i kolej): kliknięcie wskazuje miejsce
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
      b.innerHTML = `🏗️ Gotowe: <b>${sym(M.znakBudynku(x))} ${esc(B.nazwa)}${x.s ? ' (' + esc(M.SUROWCE[x.s].nazwa) + ')' : ''}</b> – kliknij miejsce na mapie${m ? ` w zasięgu dojazdu z miasta <b>${esc(m.n)}</b> <span class="wyciszony">(do ${D}° od niego – przerywane koło; nie w samym mieście – czerwone koło)</span>` : ' na terenie swojego państwa'}${N.czeka.length > 1 ? ` <span class="wyciszony">(w kolejce jeszcze ${N.czeka.length - 1})</span>` : ''}
        <button class="maly" id="baner-auto">Wybierz miejsce sam</button>`;
      $('#baner-auto').onclick = () => {
        const q = m && m.kto === UI.ja ? M.miejscePozaMiastem(s, UI.ja, m) : { t: N.stolica, p: M.miejsceBudynku(s, UI.ja, x.typ, N.stolica) };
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
      b.innerHTML = `${sym([M.ZNAKI.umocnienia[UI.umocnij], '#f5c542'])} <b>${esc(U.nazwa)}</b> (${kasa(U.koszt * (1 + M.ZASADY.doplataKorupcja * N.d.korupcja))}) – ${linia ? (UI.umStart ? `<b class="zloty">kliknij koniec linii</b> (najwyżej ${M.liczba(R.linie[UI.umocnij], 1)}° od początku – dłuższa zostanie przycięta)` : `kliknij <b>początek</b> linii, potem jej koniec (do ${M.liczba(R.linie[UI.umocnij], 1)}°)`) : `kliknij środek koła (promień ${M.liczba(R.kola[UI.umocnij], 1)}°)`}. <span class="wyciszony">Działa, gdy linia frontu dojdzie do któregokolwiek punktu kształtu.</span>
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
  let zakKontr = 'rynek', surKontr = 'ropa', dostKontr = null;
  function oknoKart(zak, sur, dost) {
    if (typeof zak === 'string') zakKontr = zak;
    if (typeof sur === 'string' && M.SUROWCE[sur]) surKontr = sur;
    if (dost !== undefined) dostKontr = dost;
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY, K = R.kontrakty;
    const zuz = M.zuzycie(s, ja).razem, wyd = M.wydobycie(s, ja), cap = M.pojemnosc(s, ja);
    const moje = M.kontraktyNarodu(s, ja), sprzedaje = M.kontraktySprzedazy(s, ja), limit = M.limitKontraktow(s, ja);
    const szlakBlok = M.szlakZablokowany(s, ja), blok = M.blokadySurowcow(s, ja);
    const naTure = moje.reduce((a, k) => a + k.ile * k.cena, 0);
    const jedn = x => (M.jednostkaSurowca(x) === 't' ? '1000 t' : '10 kg');
    // pola ilości: gracz wpisuje tony albo kilogramy (20 kg = 20), gra przelicza na swoje jednostki
    const mn = x => M.mnoznikSurowca(x), jd = x => M.jednostkaSurowca(x);
    const bilans = x => (wyd[x] || 0) + M.zKontraktow(s, ja, x) - (zuz[x] || 0);
    const plus = (v, x) => `<span class="${v > 0 ? 'zielony' : v < 0 ? 'czerwony' : 'wyciszony'}">${v > 0 ? '+' : v < 0 ? '−' : ''}${ilosc(x, Math.abs(Math.round(v * 10) / 10))}</span>`;
    const zloze = x => { const r = M.stopienZloza(s, ja, x); return `<span class="${r >= 2 ? 'zielony' : r === 0 ? 'czerwony' : ''}" title="Złoże decyduje o wydajności twoich kopalń tego surowca; na ubogim kontrakty są tańsze o ${Math.round(R.zloza.importUbogie * 100)}%">${esc(M.nazwaZloza(s, ja, x))} ×${String(M.mnoznikZloza(s, ja, x)).replace('.', ',')}</span>`; };
    const zakladki = [['rynek', '🌍 Rynek'], ['moje', `📦 Moje kontrakty (${moje.length}/${limit})`], ['eksport', `🚢 Eksport${sprzedaje.length ? ` (${sprzedaje.length})` : ''}`], ['czarny', '🕶 Czarny rynek']];
    let tresc = '';

    if (zakKontr === 'rynek') {
      if (dostKontr && !narod(dostKontr)?.zyje) dostKontr = null;
      const odDost = dostKontr ? M.ofertyKontraktow(s, ja).filter(o => o.od === dostKontr) : [];
      if (dostKontr && odDost.length && !odDost.some(o => o.s === surKontr)) surKontr = odDost[0].s;
      const x = surKontr, S = M.SUROWCE[x];
      const oferty = M.ofertyKontraktow(s, ja, x).filter(o => !dostKontr || o.od === dostKontr).sort((a, b) => (!!a.odmowa - !!b.odmowa) || (!a.wolne - !b.wolne) || a.cena - b.cena || b.wolne - a.wolne);
      const potrzeba = Math.max(1, Math.ceil(-bilans(x)));
      const wiersze = oferty.map(o => {
        const D = narod(o.od), mozna = !o.odmowa && o.wolne > 0 && moje.length < limit;
        const ceny = Object.keys(K.czas).map(t => [t, M.cenaKontraktu(s, ja, o.od, x, +t).cena]);
        const znaki = (o.ladem ? '<span class="znacznik" title="Sąsiad lądowy: dostawy idą koleją, blokady morskie ich nie zatrzymają">🚂 lądem</span>' : '<span class="znacznik" title="Dostawy płyną morzem: blokada twojego szlaku je wstrzyma">🚢 morzem</span>')
          + (M.wrogowie(s, o.od).length ? `<span class="znacznik wojna" title="Dostawca prowadzi wojnę – przysyła ${Math.round(K.wojnaDostawcy * 100)}% zamówionej ilości">⚔ wojna</span>` : '')
          + (M.patron(s, o.od) === ja ? '<span class="znacznik sojusz">twój satelita</span>' : '') + (M.maUmowe(s, ja, o.od) ? '<span class="znacznik">handel</span>' : '') + (M.mocarstwo(s, o.od) ? '<span class="znacznik" title="Mocarstwo sprzedaje z własnych magazynów">mocarstwo</span>' : '');
        return `<tr class="${mozna ? '' : 'wyciszony'}"><td>${kropka(D.kolor)}<b>${esc(D.nazwa)}</b> <span class="wyciszony" title="Relacje">(${M.relacja(s, ja, o.od) > 0 ? '+' : ''}${M.relacja(s, ja, o.od)})</span><div class="opis">${znaki}</div></td>
          <td title="Wolne / cały eksport na turę" style="white-space:nowrap"><b>${ilosc(x, o.wolne)}</b> <span class="wyciszony">z ${ilosc(x, o.podaz)}</span></td>
          <td title="${esc(o.czynniki.length ? o.czynniki.join(', ') : 'cena bazowa')}"><b>${kasa(o.cena)}</b> <span class="wyciszony">/ ${jedn(x)}</span>${o.czynniki.length ? `<div class="opis">${esc(o.czynniki.join(', '))}</div>` : ''}</td>
          <td class="akcje">${o.odmowa ? `<span class="czerwony">odmowa: ${esc(o.odmowa)}</span>` : !o.wolne ? '<span class="wyciszony">wszystko sprzedane</span>' : `<div class="kontrakt-form" data-oferta="${o.od}">
            <label>na turę <input type="number" min="${mn(x)}" max="${o.wolne * mn(x)}" step="${mn(x)}" value="${Math.min(o.wolne, potrzeba) * mn(x)}" data-ile> ${jd(x)}</label>
            <label>przez <select data-tury>${ceny.map(([t, c]) => `<option value="${t}" data-cena="${c}">${t} tur – ${kasa(c)}</option>`).join('')}</select></label>
            <button class="glowny maly" data-podpisz ${mozna ? '' : 'disabled'}>Podpisz</button><div class="opis" data-koszt></div></div>`}</td></tr>`;
      }).join('');
      tresc = `${dostKontr ? `<div class="szansa">Oferty tylko od: ${kropka(narod(dostKontr).kolor)}<b>${esc(narod(dostKontr).nazwa)}</b>${odDost.length ? ` – sprzedaje: ${odDost.map(o => esc(M.SUROWCE[o.s].nazwa.toLowerCase())).join(', ')}` : ' – nie ma teraz nic na rynku'}. <button class="maly" id="k-wszyscy">Pokaż wszystkich dostawców</button> <button class="maly" id="k-negocjuj">Kontrakt w negocjacjach →</button><div class="opis">W negocjacjach kontrakt może być częścią układu – wtedy dostawca nie musi mieć wolnej oferty na rynku, a relacje nie muszą być dobre.</div></div>` : ''}<div class="surowce-wybor">${Object.keys(M.SUROWCE).map(k => `<button data-sur-k="${k}" class="${k === x ? 'aktywna' : ''}${dostKontr && !odDost.some(o => o.s === k) ? ' wyciszony' : ''}" title="${esc(M.SUROWCE[k].nazwa)}: w magazynie ${ilosc(k, N.sur[k])}, bilans na turę ${bilans(k) >= 0 ? '+' : '−'}${ilosc(k, Math.abs(Math.round(bilans(k) * 10) / 10))}">${surowiec(k)}<span>${esc(M.SUROWCE[k].nazwa)}</span><small class="${bilans(k) < 0 ? 'czerwony' : 'wyciszony'}">${ilosc(k, N.sur[k])}</small></button>`).join('')}</div>
        <div class="siatka kontrakt-bilans"><span>Magazyn</span><span>${ilosc(x, N.sur[x])} / ${ilosc(x, cap)}</span><span>W drodze</span><span>${ilosc(x, M.wDrodze(s, ja, x))}</span>
          <span>Zużycie na turę</span><span>${ilosc(x, zuz[x] || 0)}</span><span>Wydobycie na turę</span><span>${ilosc(x, Math.round((wyd[x] || 0) * 100) / 100)}</span>
          <span>Z kontraktów na turę</span><span>${ilosc(x, M.zKontraktow(s, ja, x))}</span><span>Bilans na turę</span><span>${plus(bilans(x), x)}</span>
          <span>Twoje złoże</span><span>${zloze(x)}</span><span>Cena bazowa</span><span>${kasa(S.cena)} / ${jedn(x)}</span></div>
        ${blok.has(x) && !szlakBlok ? `<div class="czerwony" style="font-size:12px;margin-bottom:6px">⛔ Blokada: dostawy tego surowca zza morza są droższe o ${Math.round((R.blokadaCena - 1) * 100)}% i płyną o turę dłużej.</div>` : ''}
        ${wiersze ? `<table class="tabela"><thead><tr><th>Dostawca</th><th>Wolne na turę</th><th>Cena</th><th>Kontrakt</th></tr></thead><tbody>${wiersze}</tbody></table>` : `<div class="uwaga">${dostKontr ? `${esc(narod(dostKontr).nazwa)} nie sprzedaje teraz tego surowca na rynku.` : 'Nikt nie eksportuje teraz tego surowca. Zostaje czarny rynek albo własna kopalnia.'}</div>`}
        <div class="uwaga">Podaż każdego eksportera jest wspólna dla wszystkich kupców – kto pierwszy podpisze, ten ma. Cena jest stała przez cały kontrakt i zależy od relacji z dostawcą (od ${K.przyjazne}: −${Math.round(K.rabatPrzyjazny * 100)}%, poniżej ${K.chlodne}: +${Math.round(K.doplataChlodna * 100)}%, poniżej ${K.minRelacje}: odmowa). Pierwsza dostawa wyrusza od razu, każda dociera turę po wysłaniu.</div>`;
    } else if (zakKontr === 'moje') {
      const wiersze = moje.map(k => {
        const D = narod(k.od), ladem = M.styk(s, ja, k.od), kara = Math.min(N.skarb, Math.round(K.kara * k.ile * k.cena * 10) / 10);
        const stan = !ladem && szlakBlok ? '<span class="czerwony">⛔ wstrzymany (blokada szlaku)</span>' : M.wrogowie(s, k.od).length ? `<span class="zloty">⚔ dostawca w stanie wojny – ${Math.round(K.wojnaDostawcy * 100)}% dostaw</span>` : k.brak ? '<span class="czerwony">⚠ ostatnia dostawa nieopłacona</span>' : k.pusto ? '<span class="czerwony">⚠ dostawca nie miał towaru</span>' : !ladem && blok.has(k.s) ? '<span class="czerwony">⛔ blokada: +50%, o turę dłużej</span>' : '<span class="zielony">w toku</span>';
        return `<tr><td>${surowiec(k.s)} <b>${esc(M.SUROWCE[k.s].nazwa)}</b><div class="opis">${kropka(D.kolor)}${esc(D.nazwa)} · ${ladem ? '🚂 lądem' : '🚢 morzem'}</div></td>
          <td><b>${ilosc(k.s, k.ile)}</b> na turę<div class="opis">po ${kasa(k.cena)} / ${jedn(k.s)}</div></td><td><b>${kasa(k.ile * k.cena)}</b> na turę</td>
          <td>zostało dostaw: <b>${k.zostalo}</b> z ${k.tury}<div class="opis">${stan}</div></td>
          <td class="akcje"><button class="maly wojna" data-zerwij-k="${k.id}" title="Kara: wartość ${K.kara} dostaw dla dostawcy i relacje −${K.relacjeZerwania}">Zerwij (kara ${kasa(kara)})</button></td></tr>`;
      }).join('');
      tresc = `${wiersze ? `<table class="tabela"><thead><tr><th>Surowiec</th><th>Ilość</th><th>Koszt</th><th>Czas</th><th></th></tr></thead><tbody>${wiersze}</tbody></table>` : '<div class="uwaga" style="margin:10px 0">Nie masz jeszcze żadnego kontraktu. Oferty znajdziesz w zakładce „Rynek”.</div>'}
        <div class="siatka" style="margin-top:10px"><span>Kontrakty</span><span>${moje.length} z ${limit}</span><span>Stały koszt na turę</span><span>${kasa(naTure)}</span><span>Podatki na turę</span><span>${kasa(M.podatki(s, ja).netto)}</span></div>
        <div class="uwaga">Limit kontraktów: ${K.limit} na start, +1 za każde ${K.dyplomacja * M.DZIALY.dyplomacja.jedn.krok} placówek dyplomatycznych, +${K.port} za port, +${K.umowa} za każdą umowę handlową. Za dostawy płacisz co turę, na początku swojej tury. Gdy zabraknie pieniędzy, dostawa przepada, a druga taka tura z rzędu zrywa kontrakt z karą. Wojna z dostawcą kończy kontrakt bez kary.</div>`;
    } else if (zakKontr === 'eksport') {
      const inne = Object.keys(s.narody).filter(x => x !== ja && narod(x).zyje && M.mocarstwo(s, x)).sort((a, b) => narod(a).nazwa.localeCompare(narod(b).nazwa, 'pl'));
      const wiersze = Object.keys(M.SUROWCE).map(x => {
        const e = (N.eksport || {})[x] || { ile: 0, zakaz: [] }, sprzedane = M.sprzedane(s, ja, x), kupcy = sprzedaje.filter(k => k.s === x);
        return `<tr><td>${surowiec(x)} <b>${esc(M.SUROWCE[x].nazwa)}</b><div class="opis">złoże: ${zloze(x)}</div></td>
          <td>${ilosc(x, N.sur[x])}<div class="opis">bilans ${plus(bilans(x) - sprzedane, x)} na turę</div></td>
          <td><div class="kontrakt-form" data-eksport="${x}"><label>na turę <input type="number" min="${sprzedane * mn(x)}" max="${K.eksportMax * mn(x)}" step="${mn(x)}" value="${e.ile * mn(x)}" data-ile> ${jd(x)}</label>
            <button class="maly" data-ustaw>Ustaw</button>
            <select data-zakaz-dodaj title="Państwo z tej listy nie podpisze z tobą kontraktu na ten surowiec"><option value="">nie sprzedawaj…</option>${inne.filter(y => !e.zakaz.includes(y)).map(y => `<option value="${y}">${esc(narod(y).nazwa)}</option>`).join('')}</select></div>
            ${e.zakaz.length ? `<div class="opis">nie sprzedajesz: ${e.zakaz.map(y => `<button class="maly" data-zakaz-usun="${x}:${y}" title="Usuń z listy">${esc(narod(y).nazwa)} ✕</button>`).join(' ')}</div>` : ''}</td>
          <td>${kupcy.length ? kupcy.map(k => `<div>${kropka(narod(k.dla).kolor)}${esc(narod(k.dla).nazwa)}: <b>${ilosc(x, k.ile)}</b> po ${kasa(k.cena)}, jeszcze ${k.zostalo} ${tury(k.zostalo)}${k.wstrzymany ? ' <span class="czerwony">⏸ wstrzymany</span>' : ''} <button class="maly" data-wstrzymaj="${k.id}" title="${k.wstrzymany ? 'Wznów dostawy' : `Wstrzymaj dostawy: kupiec nie płaci, a czas kontraktu biegnie; relacje −${M.ZASADY.wstrzymanie.relacje}`}">${k.wstrzymany ? '▶ Wznów' : '⏸ Wstrzymaj'}</button> <button class="maly wojna" data-zerwij-k="${k.id}" title="Zerwanie: płacisz kupcowi karę (wartość ${K.kara} dostaw), relacje −${K.relacjeZerwania}">Zerwij</button></div>`).join('') : '<span class="wyciszony">brak kupców</span>'}</td></tr>`;
      }).join('');
      // podsumowanie: przychód z kontraktów eksportowych, wartość towaru przy zwykłej sprzedaży i koszt dokupienia tego samego surowca
      const sumy = Object.keys(M.SUROWCE).map(x => {
        const sp = sprzedaje.filter(k => k.s === x), ku = moje.filter(k => k.s === x);
        if (!sp.length) return null;
        const ile = sp.reduce((a, k) => a + k.ile, 0), przychod = sp.reduce((a, k) => a + k.ile * k.cena, 0), zwykla = ile * M.cenaSprzedazy(s, ja, x);
        const dokup = Math.min(ile, ku.reduce((a, k) => a + k.ile, 0)), cenaKupna = ku.length ? ku.reduce((a, k) => a + k.ile * k.cena, 0) / ku.reduce((a, k) => a + k.ile, 0) : 0;
        return { x, ile, przychod, zwykla, kosztDokupu: dokup * cenaKupna, zysk: przychod - dokup * cenaKupna };
      }).filter(Boolean);
      const suma = k => sumy.reduce((a, w) => a + w[k], 0);
      const podsumowanie = sumy.length ? `<h3 class="sekcja">Koszty i zyski eksportu (na turę)</h3><table class="tabela"><thead><tr><th>Surowiec</th><th>Sprzedajesz</th><th>Przychód</th><th>Zwykła sprzedaż dałaby</th><th>Dokupujesz w kontraktach</th><th>Zysk</th></tr></thead><tbody>
        ${sumy.map(w => `<tr><td>${surowiec(w.x)} ${esc(M.SUROWCE[w.x].nazwa)}</td><td>${ilosc(w.x, w.ile)}</td><td class="zielony">${kasa(w.przychod)}</td><td class="wyciszony">${kasa(w.zwykla)}</td><td class="${w.kosztDokupu ? 'czerwony' : 'wyciszony'}">${w.kosztDokupu ? '−' + kasa(w.kosztDokupu) : '–'}</td><td><b class="${w.zysk >= 0 ? 'zielony' : 'czerwony'}">${w.zysk < 0 ? '−' : ''}${kasa(Math.abs(w.zysk))}</b></td></tr>`).join('')}
        <tr class="grupa"><td>Razem</td><td></td><td class="zielony">${kasa(suma('przychod'))}</td><td class="wyciszony">${kasa(suma('zwykla'))}</td><td class="czerwony">${suma('kosztDokupu') ? '−' + kasa(suma('kosztDokupu')) : '–'}</td><td><b class="${suma('zysk') >= 0 ? 'zielony' : 'czerwony'}">${suma('zysk') < 0 ? '−' : ''}${kasa(Math.abs(suma('zysk')))}</b></td></tr></tbody></table>
        <div class="opis">Zysk = przychód z kontraktów eksportowych minus koszt tego samego surowca, który dokupujesz w swoich kontraktach (po ich średniej cenie). „Zwykła sprzedaż” – tyle dostałbyś, sprzedając ten towar bez kontraktu.</div>` : '<div class="opis" style="margin:8px 0">Nikt jeszcze nie kupuje od ciebie surowców – podsumowanie kosztów i zysków pojawi się po pierwszym kontrakcie.</div>';
      tresc = `<table class="tabela"><thead><tr><th>Surowiec</th><th>Magazyn</th><th>Oferta eksportu</th><th>Podpisane kontrakty</th></tr></thead><tbody>${wiersze}</tbody></table>
        ${podsumowanie}
        <div class="uwaga">Ustawiasz, ile surowca na turę wystawiasz na sprzedaż (najwyżej ${ilosc('wegiel', K.eksportMax)} / ${ilosc('uran', K.eksportMax)}) i komu nie sprzedajesz. Kupcy sami podpisują kontrakty po cenie zależnej od waszych relacji, a ty dostajesz całą zapłatę – więcej niż przy zwykłej sprzedaży (${Math.round(M.cenaSprzedazy(s, ja, 'wegiel') / M.SUROWCE.wegiel.cena * 100)}% ceny). Towar idzie z twoich magazynów: gdy dwa razy z rzędu go zabraknie, kontrakt wygasa i psuje relacje. Najlepiej eksportować to, co wydobywasz na bogatym złożu.</div>`;
    } else {
      const uzyty = N.czarny === s.runda;
      const wiersze = Object.keys(M.SUROWCE).map(x => { const c = M.cenaCzarnegoRynku(s, ja, x);
        return `<tr><td>${surowiec(x)} <b>${esc(M.SUROWCE[x].nazwa)}</b><div class="opis">w magazynie ${ilosc(x, N.sur[x])}, bilans ${plus(bilans(x), x)} na turę</div></td><td><b>${kasa(c)}</b> / ${jedn(x)}</td>
          <td class="akcje">${[1, 3, K.czarny.ile].map(q => `<button class="maly" data-czarny="${x}:${q}" ${uzyty || N.skarb < q * c ? 'disabled' : ''}>${ilosc(x, q)} za ${kasa(q * c)}</button>`).join(' ')}</td></tr>`; }).join('');
      tresc = `${uzyty ? '<div class="czerwony" style="margin-bottom:8px">W tej turze już korzystałeś z czarnego rynku.</div>' : ''}<table class="tabela"><tbody>${wiersze}</tbody></table>
        <div class="uwaga">Czarny rynek ratuje, gdy nie ma kontraktu: najwyżej ${K.czarny.ile} jednostek jednego surowca, raz na turę, za ${K.czarny.cena}× cenę bazową. Towar dotrze w następnej turze. Blokady i relacje nie mają tu znaczenia.</div>`;
    }

    const o = okno(`<h2>${ikona("karty")} Kontrakty surowcowe – ${M.data(s)}</h2>
      <div class="wyciszony" style="margin-bottom:10px">Skarbiec: <b style="color:var(--text)">${ikona("skarb")} ${kasa(N.skarb)}</b> · kontrakty: <b style="color:var(--text)">${moje.length} / ${limit}</b> · stały koszt: <b style="color:var(--text)">${kasa(naTure)}</b> na turę
        ${szlakBlok ? `<br><span class="czerwony">🚫 ${esc(M.SZLAKI[M.szlakNarodu(s, ja)].nazwa)} jest zablokowany (${esc(narod(szlakBlok.kto).nazwa)}): dostawy zza morza są wstrzymane – nie płacisz, ale czas kontraktów biegnie. Dostawy od sąsiadów lądowych idą normalnie.</span>` : ''}</div>
      <div class="zakladki">${zakladki.map(([k, n]) => `<button data-zak="${k}" class="${k === zakKontr ? 'aktywna' : ''}">${n}</button>`).join('')}</div>
      ${tresc}
      <div class="stopka"><button id="k-sklep">${ikona("sklep")} Sklep</button><button class="glowny" data-zamknij>Gotowe</button></div>`, { klasa: 'szerokie' });
    o.querySelectorAll('[data-zak]').forEach(b => b.onclick = () => oknoKart(b.dataset.zak));
    o.querySelectorAll('[data-sur-k]').forEach(b => b.onclick = () => oknoKart('rynek', b.dataset.surK));
    const wszB = o.querySelector('#k-wszyscy');
    if (wszB) wszB.onclick = () => oknoKart('rynek', null, null);
    const negB = o.querySelector('#k-negocjuj');
    if (negB) negB.onclick = () => negocjacje(dostKontr, false, true);
    o.querySelectorAll('[data-oferta]').forEach(f => {
      const ile = f.querySelector('[data-ile]'), sel = f.querySelector('[data-tury]'), koszt = f.querySelector('[data-koszt]'), b = f.querySelector('[data-podpisz]');
      const q = () => Math.max(0, Math.round((+ile.value || 0) / mn(surKontr)));   // jednostki gry z ton / kilogramów
      const licz = () => { const c = +sel.selectedOptions[0].dataset.cena; koszt.textContent = q() ? `${ilosc(surKontr, q())}: ${kasa(q() * c)} na turę, razem ${kasa(q() * c * +sel.value)}` : ''; if (!b.dataset.blok) b.disabled = !q() || q() * mn(surKontr) > +ile.max || N.skarb < q() * c; };
      if (b.disabled) b.dataset.blok = '1';
      ile.oninput = sel.onchange = licz; licz();
      b.onclick = () => { wykonaj({ typ: 'kontrakt', od: f.dataset.oferta, s: surKontr, ile: q(), tury: +sel.value }); oknoKart(); };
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
    o.querySelectorAll('[data-czarny]').forEach(b => b.onclick = () => { const [x, q] = b.dataset.czarny.split(':'); wykonaj({ typ: 'czarnyRynek', s: x, ile: +q }); oknoKart(); });
    o.querySelector('#k-sklep').onclick = () => sklep();
  }

  // ---- Sklep → Sprzęt wojskowy ----------------------------------------------------------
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
  const doplataN = N => 1 + M.ZASADY.doplataKorupcja * N.d.korupcja;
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
      : '<span class="wyciszony">Żadna operacja go nie wymaga – działa przez siłę wojsk na froncie (patrz opis i „mocny / słaby przeciw”).</span>';
  }
  function sprzetHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), Rz = M.ZASADY.zbrojenia;
    if (!M.FABRYKI.includes(fabSprzetu)) fabSprzetu = M.FABRYKI[0];
    const f = fabSprzetu, B = M.BUDYNKI[f], ma = N.bud[f] > 0, poz = M.poziomFabryki(s, ja, f), moc = M.mocProdukcji(s, ja, f);
    const wBud = N.budowy.filter(b => b.typ === f).length, kb = M.kosztBudowy(s, ja, f, 'budowa');
    const nb = (B.max && M.liczbaBudynkow(s, ja, f) + wBud >= B.max) || N.skarb < kb.pieniadze || Object.entries(kb.sur).some(([x, q]) => N.sur[x] < q);
    const czas = ma ? M.czasProdukcji(s, ja, f) : null, zajete = ma && N.produkcja.some(z => M.SPRZET[z.typ].fab === f);
    const wKolejce = typ => zamowieniaDla(s, ja).reduce((a, { z }) => a + (z.typ === typ ? z.zostalo : 0), 0);
    const pod = M.FABRYKI.map(x => `<button class="maly ${x === f ? 'glowny' : ''}" data-fab="${x}" title="${esc(M.BUDYNKI[x].nazwa)}${N.bud[x] ? '' : ' – nie masz tej fabryki'}">${sym(M.ZNAKI.budynki[x], 15)} ${esc(M.BUDYNKI[x].nazwa)}${N.bud[x] ? '' : ' <span class="wyciszony">✕</span>'}</button>`).join('');
    const stanFab = ma
      ? `<b>${sym(M.ZNAKI.budynki[f], 16)} ${esc(B.nazwa)}</b>: ${N.bud[f]} szt. · najlepszy poziom <b>${poz}</b> · produkcja za <b>${kasa(moc)}</b> na turę${Rz.rabaty[poz] ? ` · ceny −${Math.round(Rz.rabaty[poz] * 100)}%` : ''}
         · ${zajete ? `kolejka: około <b>${czas}</b> ${tury(czas)}` : '<span class="wyciszony">bez zamówień</span>'}
         ${f === 'koszary' ? '' : `<div style="margin-top:6px"><label><input type="checkbox" data-oferta="${f}" ${(N.oferta || {})[f] ? 'checked' : ''}> Sprzedawaj sprzęt z tej fabryki innym państwom</label> <span class="wyciszony">(kupują po cenie o ${Math.round((Rz.import - 1) * 100)}% wyższej przy relacjach ${Rz.importRelacje}+; pieniądze dostajesz od razu, a zamówienia zajmują twoją fabrykę)</span></div>`}
         <div class="opis">Rozbudowa fabryki (Infrastruktura → Twoje budynki) przyspiesza produkcję i obniża ceny.</div>`
      : `<b>Nie masz fabryki: ${esc(B.nazwa)}.</b> ${wBud ? '<span class="zloty">W budowie.</span>' : `<button class="maly glowny" data-buduj="${f}:budowa" ${nb ? 'disabled' : ''}>Zbuduj · ${kb.tury} ${tury(kb.tury)}</button> <span class="opis">${kosztHtml(kb, N)}</span>`}
         <div class="opis">${f === 'koszary' ? 'Bez koszar nie powołasz nowych żołnierzy.' : `Możesz też zamówić sprzęt w fabrykach innych państw – drożej o ${Math.round((Rz.import - 1) * 100)}%, potrzebne relacje co najmniej ${Rz.importRelacje} (albo sojusz) i pokój.`}${f === 'koszary' ? ' Koszary to obozy poza miastami – nie zatrudniają mieszkańców, ale każdy rekrut ubywa z ludności.' : ` Fabryka stoi w mieście albo poza nim (w zasięgu dojazdu) i zatrudnia ${M.pracownicy(f)} tys. mieszkańców.`}</div>`;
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
        : `<div class="kontrakt-form"><label>${S.piechota ? 'tys. żołnierzy' : 'sztuk'} <input type="number" min="1" step="1" value="${ile}" data-ile="${typ}"></label>
            ${wl ? '' : `<select data-od="${typ}" title="Sprzedawca">${sprz.map(x => `<option value="${x}" ${x === od ? 'selected' : ''}>${esc(narod(x).nazwa)} – ${kasa(M.cenaSprzetu(s, ja, typ, x) * doplataN(N))}/szt. · ~${M.czasProdukcji(s, x, f, S.cena * ile)} ${tury(M.czasProdukcji(s, x, f, S.cena * ile))}</option>`).join('')}</select>`}
            <button class="maly glowny" data-zamow="${typ}">Zamów</button>
            <div class="opis">razem ${kasa(cena * ile)}${Object.entries(M.surowceZamowienia(typ, S.cena * ile)).map(([x, w]) => ` · ${surowiec(x)} ${ilosc(x, w)}`).join('')}${wl ? ` · gotowe za ~${M.czasProdukcji(s, ja, f, S.cena * ile)} ${tury(M.czasProdukcji(s, ja, f, S.cena * ile))}` : ''}</div></div>`;
      return `<tr><td><div class="nazwa-dane"><b>${esc(M.nazwaSprzetu(s, typ))}</b> <span class="wyciszony">· ${esc(GRUPY_SPRZETU[S.grupa] || S.grupa)}</span>${przyciskDanych('sprzet:' + typ)}</div>${tech ? `<div class="opis ${zna ? 'zielony' : 'czerwony'}">wymaga technologii wojska: ${esc(M.fmtTw(tech))} (masz ${esc(M.fmtTw(M.techWojska(N)))})${zna ? '' : (ma ? ' – twoja fabryka go nie zbuduje, zostaje import' : ' – tylko import')}</div>` : ''}</td>
        <td style="white-space:nowrap"><b>${S.piechota ? stanDzialu(N, 'wojsko', true) : M.ileSprzetu(N, typ)}</b>${q ? `<div class="opis">+${q} w produkcji</div>` : ''}</td>
        <td style="white-space:nowrap" title="Siła jednej sztuki (1 = tysiąc żołnierzy piechoty)">${M.liczba(S.moc, 2)}${S.ropa ? `<div class="opis">${surowiec('ropa')} ${ilosc('ropa', S.ropa)}/turę</div>` : ''}</td>
        <td style="white-space:nowrap">${cena === null ? '–' : kasa(cena)}<div class="opis">${S.piechota ? 'za 1000 żołnierzy' : 'za sztukę'}</div></td>
        <td class="akcje">${zamowienie}</td></tr>`;
    }).join('');
    // kolejka: moje zamówienia (u mnie i za granicą) oraz cudze zamówienia w moich fabrykach
    const moje = zamowieniaDla(s, ja), obce = N.produkcja.filter(z => z.dla !== ja);
    const kolejka = moje.length || obce.length ? `<h3 class="sekcja">Zamówienia w produkcji</h3><table class="tabela"><thead><tr><th>Sprzęt</th><th>Zostało</th><th>Gdzie</th><th></th></tr></thead><tbody>
      ${moje.map(({ z, prod }) => `<tr><td><b>${esc(M.nazwaSprzetu(s, z.typ))}</b></td><td>${z.zostalo} z ${z.ile}${M.SPRZET[z.typ].piechota ? ' tys.' : ''}</td>
        <td>${prod === ja ? 'twoja fabryka' : esc(narod(prod).nazwa)} <span class="wyciszony">· ${esc(M.BUDYNKI[M.SPRZET[z.typ].fab].nazwa.toLowerCase())}</span></td>
        <td class="akcje">${prod === ja ? `<button class="maly" data-anuluj="${z.id}" title="Wraca połowa ceny niewyprodukowanych sztuk">Anuluj (zwrot ${kasa(z.zostalo * M.cenaSprzetu(s, ja, z.typ) * 0.5)})</button>` : '<span class="wyciszony">opłacone</span>'}</td></tr>`).join('')}
      ${obce.map(z => `<tr><td><b>${esc(M.nazwaSprzetu(s, z.typ))}</b> <span class="wyciszony">dla: ${esc(narod(z.dla).nazwa)}</span></td><td>${z.zostalo} z ${z.ile}</td><td>twoja fabryka <span class="wyciszony">· zamówienie z zagranicy</span></td><td class="wyciszony">opłacone</td></tr>`).join('')}
      </tbody></table>` : '';
    // mobilizacja (podzakładka Koszary): siła zależy od poziomu kolei, bez kolei – nie ma mobilizacji
    const kosztMob = M.kosztMobilizacji(s, ja), RK = M.ZASADY.kolej;
    const mob = f === 'koszary' ? `<div class="szansa"><b>🪖 Mobilizacja</b> – siła wojska ×${M.liczba(M.premiaMobilizacji(N), 2)} do końca tej tury (kolej poziom ${N.kolej || 0}: ${RK.mobilizacja.slice(1).map((x, i) => `${i + 1} → ×${M.liczba(x, 2)}`).join(', ')}). 
          <div class="koszt-z-przyciskiem"><button class="maly" id="s-mob" ${!N.kolej || N.mob === s.runda || Object.entries(kosztMob.sur).some(([x, q]) => N.sur[x] < q) ? 'disabled' : ''}>${N.mob === s.runda ? 'trwa' : 'Ogłoś'}</button>${kosztBlok('Koszt mobilizacji', Object.keys(kosztMob.sur).length ? kosztHtml(kosztMob, N) : 'za darmo')}</div>
          ${N.kolej ? '' : '<div class="czerwony">Bez kolei nie ma mobilizacji – odbuduj ją (Infrastruktura → Miasta i kolej).</div>'}</div>` : '';
    return `<div class="rzad podzakladki" style="margin-bottom:8px">${pod}</div><div class="szansa">${stanFab}</div>${mob}
      <table class="tabela"><thead><tr><th>Sprzęt</th><th>Masz</th><th>Siła</th><th>Cena</th><th>Zamówienie</th></tr></thead><tbody>${wiersze}</tbody></table>
      ${kolejka}
      <div class="uwaga">Fabryka buduje co turę sprzęt za kwotę równą swojej mocy produkcji; gotowe sztuki od razu trafiają do armii. Zamówienie płacisz od razu (pieniądze i surowce). Sprzęt pali ropę co turę. Każda operacja wymaga konkretnego sprzętu – wymagania widać w oknie 🎖️ Wojsko i w oknie wojny.</div>`;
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
    return atomHtml() + `<div class="szansa">Fortyfikacje stawiasz kliknięciem na mapie: na własnej ziemi albo na części ziemi wroga, którą zajęły już twoje wojska (bronią jej przed kontratakiem).
        Działają, gdy linia frontu jest blisko – w pasie ${Math.round(R.zasieg * 100)}% szerokości terytorium od niej. Premie się sumują, najwyżej do +${Math.round(R.max * 100)}%; na jednym terytorium najwyżej ${R.naTerytorium} fortyfikacji.
        Gdy front przejdzie przez fortyfikację, przepada; ostrzał artyleryjski wroga może ją zburzyć.${fronty ? '<div style="margin-top:6px">' + fronty + '</div>' : ''}</div>
      <table class="tabela"><thead><tr><th>Fortyfikacja</th><th>Obrona</th><th>Budowa</th><th>Koszt</th><th></th></tr></thead><tbody>${wiersze}</tbody></table>
      ${lista ? `<h3 class="sekcja">Twoje fortyfikacje</h3><table class="tabela"><thead><tr><th>Terytorium</th><th>Fortyfikacje</th><th>Limit</th></tr></thead><tbody>${lista}</tbody></table><div class="uwaga">Złote – gotowe (zielona podpowiedź: działa teraz na froncie), szare – w budowie.</div>` : ''}`;
  }

  // Sklep → Zbrojenia: głowice jądrowe (z elektrowni atomowej) i stan elektrowni atomowych
  function atomHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), A = M.ZASADY.atom, G = A.glowica, w = N.glowiceW || [];
    const k = M.kosztGlowicy(s, ja), bl = M.bladGlowicy(s, ja), nie = !!bl || N.skarb < k.pieniadze || Object.entries(k.sur).some(([x, q]) => N.sur[x] < q);
    const el = N.obiekty.filter(o => o.typ === 'atomowa'), ob = Math.round(M.ZASADY.glowicaObrona * 100);
    return `<div class="szansa"><b>☢️ Głowice jądrowe</b>: masz <b>${N.glowice || 0}</b> z ${G.max}${w.length ? ` <span class="wyciszony">(+${w.length} w produkcji – gotowe za ${w.join(', ')} ${tury(Math.max(...w))})</span>` : ''}${N.glowice ? ` · obrona <b class="zielony">+${(N.glowice || 0) * ob}%</b>` : ''}
      <div class="opis">Każda głowica to +${ob}% siły w obronie. Przy ${G.nietykalny} głowicach nikt nie zdobędzie twojej ziemi ani nie zrobi z ciebie państwa satelickiego (wojna dalej jest możliwa). Głowice powstają w elektrowni atomowej na poziomie co najmniej ${G.poziom} (Sklep → Infrastruktura), ${G.tury} tury.</div>
      <div class="koszt-z-przyciskiem"><button class="maly glowny" id="z-glowica" ${nie ? 'disabled' : ''}>☢️ Zbuduj głowicę</button>${kosztBlok('Głowica', kosztHtml(k, N), `gotowa za ${G.tury} ${tury(G.tury)}`)}${bl ? ` <span class="czerwony">${esc(bl)}</span>` : ''}</div>
      ${el.length ? `<div class="opis" style="margin-top:4px">Elektrownie atomowe: ${el.map(o => `poziom ${o.poz || 1}${o.stoi ? ' (stoi – brak pracowników)' : ''}`).join(', ')} · uran ${ilosc('uran', M.mocBudynkow(s, ja, 'atomowa') * A.uran)} na turę${N.sur.uran < 1 ? ' – <span class="czerwony">brak uranu, elektrownie stoją</span>' : ''} · ryzyko awarii reaktora ${M.liczba(M.szansaAwarii(s, ja) * 100, 2)}% na turę na elektrownię (mniejsze przy lepszej technologii wojska)</div>` : ''}</div>`;
  }

  // przyciski zakładek Sprzęt wojskowy i Zbrojenia
  function obsluzSprzet(o) {
    o.querySelectorAll('[data-fab]').forEach(b => b.onclick = () => { fabSprzetu = b.dataset.fab; sklep('sprzet'); });
    o.querySelectorAll('[data-ops-sprzet]').forEach(b => b.onclick = () => { const x = b.dataset.opsSprzet; if (opsOtwarte.has(x)) opsOtwarte.delete(x); else opsOtwarte.add(x); sklep('sprzet'); });
    o.querySelectorAll('[data-ile]').forEach(i => i.onchange = () => { ileZamowienia[i.dataset.ile] = Math.max(1, Math.floor(+i.value || 1)); sklep('sprzet'); });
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
    if (zG) zG.onclick = () => { wykonaj({ typ: 'glowica' }); sklep('zbrojenia'); };
    o.querySelectorAll('[data-umocnij]').forEach(b => b.onclick = () => { UI.umocnij = b.dataset.umocnij; UI.umStart = null; zamknijOkno(); renderuj(); komunikat('Kliknij na mapie miejsce fortyfikacji. „Gotowe” na pasku u góry kończy stawianie.', '', 5000); });
  }

  // ---- Sklep ------------------------------------------------------------------------
  // ---- Sklep → Działy państwa: jak rośnie każdy dział, cel stabilności, śledztwa (afery i obce siatki) ----
  function dzialyKrajuHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), cs = M.celStabilnosci(s, ja), krokS = M.DZIALY.stabilnosc.jedn.krok;
    const wiersze = Object.entries(M.DZIALY).map(([k, D]) => `<tr><td>${ikona(k)} <b>${esc(D.nazwa)}</b><div class="opis">${esc(D.opis)}</div></td>
      <td style="white-space:nowrap">${pasek(k, N.d[k])} <b class="${zlyStan(k, N.d[k]) ? 'czerwony' : ''}">${stanDzialu(N, k)}</b></td>
      <td>${D.rekrutacja ? `<button class="maly" data-zak-idz="sprzet">${sym(M.ZNAKI.budynki.koszary, 15)} Rekrutacja w koszarach →</button>` : `<span class="opis">${esc(D.jak || '')}</span>`}</td></tr>`).join('');
    const sklad = cs.skladniki.map(x => `<div>${esc(x.opis)}: <b class="${x.v >= 0 ? 'zielony' : 'czerwony'}">${x.v >= 0 ? '+' : '−'}${M.liczba(Math.abs(x.v) * krokS, 1)}%</b></div>`).join('');
    const teraz = N.d.stabilnosc + ((N.ul || {}).stabilnosc || 0);
    // sprzęt w sztukach: czołgi, samoloty, okręty (z rozbiciem na typy i tym, co jest w produkcji)
    const wKol = zamowieniaDla(s, ja), grupaSprzetu = (nazwa, ikonka, f) => {
      const typy = Object.keys(M.SPRZET).filter(t => f(M.SPRZET[t])), ile = typy.reduce((a, t) => a + M.ileSprzetu(N, t), 0);
      const prod = wKol.reduce((a, { z }) => a + (typy.includes(z.typ) ? z.zostalo : 0), 0);
      const lista = typy.filter(t => M.ileSprzetu(N, t)).map(t => `${M.ileSprzetu(N, t)}× ${esc(M.nazwaSprzetu(s, t))}`).join(', ');
      return `<div class="sprzet-licznik"><div class="ile">${ikonka} ${nazwa}: <b>${M.liczba(ile)}</b>${prod ? ` <span class="wyciszony">(+${prod} w produkcji)</span>` : ''}</div><div class="opis">${lista || 'brak'}</div></div>`;
    };
    const sprzetLicz = grupaSprzetu('Czołgi', '🛡️', S => S.grupa === 'czolg') + grupaSprzetu('Samoloty', '✈️', S => S.kat === 'lotnictwo') + grupaSprzetu('Okręty', '⚓', S => S.kat === 'flota');
    return `<table class="tabela"><thead><tr><th>Dział</th><th>Stan</th><th>Jak rośnie</th></tr></thead><tbody>${wiersze}</tbody></table>
      ${naukaHtml()}
      <div class="szansa"><b>🎖️ Sprzęt wojskowy</b> <span class="wyciszony">(zamówienia: Sklep → Sprzęt wojskowy)</span><div class="sprzet-liczniki">${sprzetLicz}</div></div>
      <div class="szansa"><b>⚖️ Stabilność – poziom docelowy: ${esc(M.fmtDzial('stabilnosc', cs.cel))}</b> <span class="wyciszony">(teraz ${esc(M.fmtDzial('stabilnosc', teraz))}; co turę zbliża się o najwyżej ${M.liczba(M.ZASADY.stabilnosc.dryf * krokS, 1)}%)</span>
        <div class="opis" style="margin-top:4px">${sklad || 'brak czynników'}</div></div>
      ${sledztwaHtml()}`;
  }
  // Sklep → Działy państwa: naukowcy (limit z laboratoriów), technologia wojska i dofinansowanie uczelni i szkół
  function naukaHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), RN = M.ZASADY.nauka, krok = M.DZIALY.technologia.jedn.krok;
    const lim = M.limitNaukowcow(N), lab = M.mocBudynkow(s, ja, 'laboratorium'), pk = M.pakiet(s, ja), szkoly = ['uczelnia', 'centrum', 'akademia', 'szkolaKW', 'osrodek'].some(t => N.bud[t] > 0);
    const pakiety = Object.entries(RN.pakiety).map(([r, P]) => { const k = Math.round(P.koszt * doplataN(N) * 100) / 100;
      return `<button class="maly" data-pakiet="${r}" ${N.skarb < k ? 'disabled' : ''} title="Przez ${RN.tury} tury uczelnie, centra badawcze i szkoły wywiadu kształcą o ${Math.round(P.premia * 100)}% więcej">${esc(P.nazwa)}: +${Math.round(P.premia * 100)}% · ${kasa(k)}</button>`; }).join(' ');
    return `<div class="szansa"><b>🔬 Nauka i technologia wojska</b>
      <div>Naukowcy: <b>${M.fmtStan(s, ja, 'technologia')}</b> z limitu <b class="${M.poziomy(N).technologia >= lim - 1e-9 ? 'czerwony' : ''}">${M.fmtDzial('technologia', lim)}</b> <span class="wyciszony">(100 tys. albo tyle, ile na starcie, + ${M.liczba(RN.lab * krok)} tys. za każde laboratorium na pełnym poziomie)</span></div>
      <div>Technologia wojska: <b>${M.fmtTw(M.techWojska(N))}</b> <span class="wyciszony">– każdy poziom +${Math.round(M.ZASADY.zbrojenia.technologia * 100)}% siły wojsk, nowoczesny sprzęt i lepsze operacje wojskowe; rośnie w laboratoriach: ${lab ? `+${M.liczba(RN.tw * lab, 2)} na turę za ${ilosc('kobalt', RN.kobalt * lab)} kobaltu` : 'nie masz laboratorium (Sklep → Infrastruktura)'}</span></div>
      <div class="rzad" style="margin-top:6px">🎓 Dofinansowanie uczelni i szkół na ${RN.tury} tury (wszystkie budynki szkolące): ${pk ? `<b class="zielony">trwa – ${esc(RN.pakiety[pk.r].nazwa.toLowerCase())}, do tury ${pk.do}</b>` : szkoly ? pakiety : '<span class="wyciszony">nie masz uczelni, centrum badawczego ani szkoły wywiadu</span>'}</div></div>`;
  }
  function sledztwaHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY.sledztwo, lim = M.limitSledztw(s, ja);
    const znane = N.obiekty.map((o, i) => ({ o, i })).filter(x => x.o.korW || x.o.siatkaW);
    const wiersze = znane.map(({ o, i }) => {
      const gdzie = `${sym(M.znakBudynku(o), 15)} <b>${esc(M.BUDYNKI[o.typ].nazwa)}</b> <span class="wyciszony">· ${esc(M.nazwaT(s, o.t))}</span>`;
      const cz = [];
      if (o.korW) { const k = M.kosztKadry(s, ja, i); cz.push(`<span class="czerwony">${sym(M.ZNAKI.korupcja, 15)} afera korupcyjna</span> <button class="maly glowny" data-kadra="${i}" ${N.skarb < k ? 'disabled' : ''}>Wymień kadrę · ${kasa(k)}</button>`); }
      if (o.siatkaW) { const sp = narod(o.siatka); cz.push(`<span class="czerwony">${sym(M.ZNAKI.siatka, 15)} siatka agentów${sp ? ': ' + esc(sp.nazwa) : ''}</span> <button class="maly wojna" data-wydal="${i}">Wydal agentów${sp ? ` · relacje −${R.wydalenie}` : ''}</button>`); }
      return `<tr><td>${gdzie}</td><td class="akcje">${cz.join('<br>')}</td></tr>`;
    }).join('');
    return `<div class="szansa"><b>🔍 Śledztwa</b> – afery korupcyjne (${N.d.korupcja}) i obce siatki agentów (${N.d.wplywy}) kryją się w twoich budynkach, ale nie wiesz w których.
      Śledztwo (${kasa(M.kosztSledztwa(s, ja))}) obejmuje jedno miasto i budynki w zasięgu jego dojazdu: każda sprawa wychodzi na jaw z szansą około <b>${Math.round(M.szansaSledztwa(s, ja, null) * 100)}%</b> (siatki trudniej, gdy sponsor ma silny wywiad).
      W tej turze: <b>${N.sled || 0} / ${lim}</b> <span class="wyciszony">(więcej daje silniejszy wywiad wewnętrzny)</span>. Szansa nowej afery w turze: ${Math.round(M.szansaKorupcji(s, ja) * 100)}%.
      <div class="opis">Afera niewykryta przez ${R.afera} tur rozkrada budynek do zera (znika). Obca siatka oddaje sponsorowi ${Math.round(R.siatka * 100)}% podatków z budynku.</div>
      <div class="rzad" style="margin-top:8px"><select id="s-miasto">${M.miasta(s, ja).map(m => `<option value="${m.id}">${esc(m.n)} (${N.obiekty.filter(o => o.m === m.id).length} bud.)</option>`).join('')}</select><button class="maly glowny" id="s-sledztwo-m" ${(N.sled || 0) >= lim || N.skarb < M.kosztSledztwa(s, ja) ? 'disabled' : ''}>🔍 Śledztwo w tym mieście</button><button class="maly" id="s-sledztwo" ${(N.sled || 0) >= lim ? 'disabled' : ''}>Wskaż na mapie</button></div>
      ${wiersze ? `<table class="tabela" style="margin-top:6px"><tbody>${wiersze}</tbody></table>` : '<div class="opis" style="margin-top:6px">Na razie nic nie wykryto.</div>'}
      <div class="opis">Wymiana kadry kosztuje około ${Math.round(M.ZASADY.korupcja.kadra * 100)}% wartości budynku – budynek pracuje dalej. Wydalenie agentów nic nie kosztuje, ale psuje relacje ze sponsorem.</div></div>`;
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
    if (O.wybor === 's') return sel('s', `<option value="">najcenniejszy zapas</option>${Object.entries(M.SUROWCE).map(([x, S]) => `<option value="${x}">${esc(S.nazwa)}</option>`).join('')}`, 'Surowiec:');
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
  function otworzDane(klucz) {
    const [rodzaj, id, cel] = klucz.split(':'), s = UI.stan, ja = UI.ja, N = narod(ja);
    if (!s || !N) return;
    if (rodzaj === 'budynek' && M.BUDYNKI[id]) {
      const B = M.BUDYNKI[id], maks = M.maxPoziomBudynku(), P = M.ZASADY.rozbudowa.poziomy, gm = window.GRAFIKI_MIAST && window.GRAFIKI_MIAST.budynki[id];
      const sb = B.wybor ? surBudowy[id] : undefined, kb = M.kosztBudowy(s, ja, id, 'budowa', sb), kk = M.kosztBudowy(s, ja, id, 'kupno', sb);
      const g = M.gdzie(id), prac = M.pracownicy(id), atom = M.blokadaAtomu(s, ja, id), ile = M.liczbaBudynkow(s, ja, id), wBud = N.budowy.filter(b => b.typ === id).length;
      const gdzie = g === 'miasto' ? (id === 'port' ? 'w mieście nad morzem (zajmuje miejsce w mieście)' : 'w mieście (zajmuje miejsce w mieście)') : g === 'poza' ? `poza miastem, do ${M.ZASADY.miasta.dojazd}° od swojego miasta` : g === 'oboz' ? 'obóz poza miastami' : `do wyboru: w mieście (zajmuje miejsce) albo poza miastem (do ${M.ZASADY.miasta.dojazd}°)`;
      const zloza = B.wybor ? `<table class="tabela"><thead><tr><th>Surowiec</th><th>Złoże</th><th>Wydobycie na turę (przy 100%)</th><th>Cena kopalni</th></tr></thead><tbody>${Object.entries(M.SUROWCE).map(([x, S]) => { const w = Math.round((id === 'szyb' ? M.wydobycieSzybu(x) : S.wydobycie) * M.mnoznikZloza(s, ja, x) * 100) / 100;
        return `<tr><td>${surowiec(x)} ${esc(S.nazwa)}</td><td>${esc(M.nazwaZloza(s, ja, x))}</td><td>+${ilosc(x, w)}</td><td>${Math.round(M.ZASADY.zloza.cenaKopalni[M.stopienZloza(s, ja, x)] * 100)}%</td></tr>`; }).join('')}</tbody></table>` : '';
      pokazDane(`${sym(M.znakBudynku({ typ: id }), 26)} ${esc(B.nazwa)}`, `<div class="dane-gora">${gm ? `<img class="dane-obraz" src="${gm.dzien}" alt="">` : ''}<div>
        ${dSekcja('Co daje', `<p>${esc(B.opis)}</p>`)}
        ${dSekcja('Budowa', dWiersz('Budowa od zera', `${kosztHtml(kb, N)} · ${kb.tury} ${tury(kb.tury)}`) + dWiersz('Odkup od inwestorów', kk ? `${kosztHtml(kk, N)} · 1 turę` : 'nie ma') + (B.wzrost ? dWiersz('Każdy kolejny', `droższy o ${Math.round(B.wzrost * 100)}%`) : '') + (atom ? dWiersz('Przeszkoda', `<span class="czerwony">${esc(atom)}</span>`) : ''))}
        ${dSekcja('Gdzie i kto pracuje', dWiersz('Stoi', gdzie) + dWiersz('Pracownicy', prac ? `${prac} tys. mieszkańców swojego miasta` : 'nie zatrudnia mieszkańców') + (B.minMiasto ? dWiersz('Miasto', `od poziomu ${B.minMiasto}`) : '') + (B.max ? dWiersz('Limit', `najwyżej ${B.max} w państwie`) : '') + (B.maxMiasto ? dWiersz('Limit w mieście', `najwyżej ${B.maxMiasto}`) : '') + dWiersz('Masz', `${ile}${wBud ? ` (+${wBud} w budowie)` : ''}`))}
        </div></div>
        ${dSekcja('Poziomy', `<table class="tabela"><thead><tr><th>Poziom</th><th>Co daje</th><th>Wartość budynku</th></tr></thead><tbody>${Array.from({ length: maks }, (_, i) => i + 1).map(p => `<tr><td><b>${p}</b></td><td>${esc(M.efektBudynku(id, p))}</td><td>${Math.round(P[p] * 100)}%</td></tr>`).join('')}</tbody></table><p class="opis">Nowy budynek to poziom 1; rozbudowa – Infrastruktura → Twoje budynki albo karta budynku w widoku miasta.</p>`)}
        ${dSekcja('Złoża (wydajność kopalni)', zloza)}`);
    } else if (rodzaj === 'sprzet' && M.SPRZET[id]) {
      const S = M.SPRZET[id], K = M.KONTRY[S.grupa], tech = M.wymaganaTechnologia(id), zna = M.znaTechnologie(s, ja, id), ma = N.bud[S.fab] > 0;
      const cena = ma && zna ? M.cenaSprzetu(s, ja, id) * doplataN(N) : null;
      pokazDane(`${esc(M.nazwaSprzetu(s, id))} <small class="wyciszony">· ${esc(GRUPY_SPRZETU[S.grupa] || S.grupa)}</small>`,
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
      const O = M.OPERACJE[id], c = narod(cel) ? cel : celOperacji, k = M.kosztOperacji(s, ja, id);
      pokazDane(`${O.ikona} ${esc(O.nazwa)}`, dSekcja('Co robi', `<p>${esc(O.opis)}</p>`)
        + dSekcja('Teraz', dWiersz('Koszt', `${ikona('skarb')} ${kasa(k)}`) + (c ? dWiersz(`Szansa (cel: ${esc(narod(c).nazwa)})`, `${Math.round(M.szansaOperacji(s, ja, c) * 100)}%`) : '') + dWiersz('Fałszywa flaga', `+${kasa(M.kosztFlagi(s, ja))} – przy wykryciu winą z szansą ${Math.round(M.ZASADY.tajne.flagaSzansa * 100)}% obarczy wskazane państwo`))
        + dSekcja('Ryzyko wykrycia', dWiersz('Operacja udana', '10% + 6% za każdy poziom przewagi wywiadu wewnętrznego celu nad twoim zagranicznym (najwyżej 60%)') + dWiersz('Operacja nieudana', '50% + 5% za każdy poziom wywiadu wewnętrznego celu (najwyżej 90%)') + dWiersz('Gdy wykryją sprawcę', 'relacje z celem −40, z każdym jego sojusznikiem −15')));
    } else if (rodzaj === 'specjalna' && M.SPECJALNE[id]) {
      const S = M.SPECJALNE[id], c = narod(cel) ? cel : celWojsk, k = M.kosztSpecjalnej(s, ja, id);
      const szansa = S.szlak ? M.szansaNaSzlaku(s, ja, szlakWojsk, id) : M.szansaSpecjalnej(s, ja, S.cel ? c : null, id);
      pokazDane(`${S.ikona} ${esc(S.nazwa)} <small class="wyciszony">· ${esc((M.RODZAJE_WOJSK[S.rodzaj] || {}).nazwa || S.rodzaj)}</small>`,
        dSekcja('Co robi', `<p>${esc(S.opis)}</p>`)
        + dSekcja('Wymagany sprzęt', (S.alt ? S.alt.map(wymaganiaHtml).join('<div class="opis">albo</div>') : wymaganiaHtml(S.wym)) + wymaganiaHtml(S.wym2))
        + dSekcja('Teraz', dWiersz('Koszt', kosztHtml(k, N)) + dWiersz('Szansa', S.pewna ? 'pewne' : `${Math.round(szansa * 100)}%`) + (S.wrogie ? dWiersz('Relacje z celem', `<span class="czerwony">−${S.wrogie}</span>`) : '') + (S.wojna ? dWiersz('Kiedy', 'tylko w czasie wojny') : '') + (S.sojusznik ? dWiersz('Dla kogo', 'tylko dla sojusznika') : '') + (S.szlak ? dWiersz('Szlak', esc(M.SZLAKI[szlakWojsk].nazwa)) : ''))
        + dSekcja('Zasady', dWiersz('Jak często', 'każdy rodzaj wojsk – jedna operacja specjalna na turę') + dWiersz('Szansa', 'zależy od przewagi w tym rodzaju wojsk nad celem i od różnicy technologii wojska (od 15% do 90%)') + dWiersz('Po porażce', 'możesz stracić część wymaganego sprzętu (lepsza technologia – mniejsze ryzyko)')));
    } else if (rodzaj === 'atak' && M.ATAKI[id]) {
      const A = M.ATAKI[id], k = M.kosztAtaku(s, ja, id);
      pokazDane(`${A.ikona} ${esc(A.nazwa)}`, dSekcja('Co robi', `<p>${esc(A.opis)}</p>`)
        + dSekcja('Wymagany sprzęt', wymaganiaHtml(A.wym))
        + dSekcja('Teraz', dWiersz('Koszt', kosztHtml(k, N)) + (A.lad ? dWiersz('Warunek', 'potrzebna granica lądowa z wrogiem') : '') + (id === 'kontratak' ? dWiersz('Warunek', 'tylko gdy przegrywasz (front poniżej 0)') : '') + dWiersz('Jak często', 'raz na turę przeciw jednemu wrogowi')));
    }
  }

  // jeden nasłuch na całą grę: przycisk „📄 Dane” w dowolnym oknie (faza przechwytywania – kliknięcie nie trafia do wiersza tabeli)
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-dane]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    otworzDane(b.dataset.dane);
  }, true);

  let zakladka = 'rozwoj', celOperacji = null;
  function sklep(z, cel) {
    if (z) zakladka = z;
    if (cel) celOperacji = cel;
    const s = UI.stan, ja = UI.ja, N = narod(ja);
    const tabs = [['rozwoj', 'Działy państwa'], ['budowa', 'Infrastruktura'], ['sprzet', 'Sprzęt wojskowy'], ['zbrojenia', 'Zbrojenia'], ['tajne', 'Operacje tajne'], ['surowce', 'Surowce']];
    let tresc = '';
    if (zakladka === 'sprzet') tresc = sprzetHtml();
    else if (zakladka === 'zbrojenia') tresc = zbrojeniaHtml();
    else if (zakladka === 'rozwoj') tresc = dzialyKrajuHtml();
    else if (zakladka === 'budowa') {
      const pierwszyMaly = Object.keys(M.BUDYNKI).find(t => M.BUDYNKI[t].maly), mojeMiasta = M.miasta(s, ja);
      if (miastoBudowy && !mojeMiasta.some(m => m.id === miastoBudowy)) miastoBudowy = '';
      tresc = miastaHtml() + `<h3 class="sekcja">Budynki</h3><div class="rzad" style="margin-bottom:8px"><label for="b-miasto">Buduj w mieście:</label> <select id="b-miasto"><option value="">sama gra wybierze (najwięcej wolnego miejsca)</option>${mojeMiasta.filter(m => !m.wl && !m.okr).map(m => { const z = M.zatrudnienie(s, m); return `<option value="${m.id}" ${m.id === miastoBudowy ? 'selected' : ''}>${esc(m.n)} – miejsca ${z.zajete}/${z.miejsca}, wolnych rąk ${M.liczba(z.wolni, 0)} tys.${m.morze ? ' · nad morzem' : ''}</option>`; }).join('')}</select></div>
        <table class="tabela"><thead><tr><th>Obiekt</th><th>Masz</th><th>Budowa od zera</th><th>Odkup od inwestorów</th></tr></thead><tbody>` + Object.entries(M.BUDYNKI).map(([typ, B]) => {
        if (B.wybor && !M.SUROWCE[surBudowy[typ]]) surBudowy[typ] = 'wegiel';
        const sb = B.wybor ? surBudowy[typ] : undefined, kb = M.kosztBudowy(s, ja, typ, 'budowa', sb), kk = M.kosztBudowy(s, ja, typ, 'kupno', sb);
        const ile = M.liczbaBudynkow(s, ja, typ), wBud = N.budowy.filter(b => b.typ === typ).length;
        const pelne = B.max && ile + wBud >= B.max, atom = M.blokadaAtomu(s, ja, typ);
        const nb = pelne || !!atom || N.skarb < kb.pieniadze || Object.entries(kb.sur).some(([x, q]) => N.sur[x] < q);
        const wybor = B.wybor ? `<div><select data-sur="${typ}" title="Wydajność kopalni zależy od złoża; na ubogim i małym złożu kopalnia jest tańsza (brak złoża = ubogie)">${Object.entries(M.SUROWCE).map(([x, S]) => { const w = Math.round((typ === 'szyb' ? M.wydobycieSzybu(x) : S.wydobycie) * M.mnoznikZloza(s, ja, x) * 100) / 100, c = M.ZASADY.zloza.cenaKopalni[M.stopienZloza(s, ja, x)];
          return `<option value="${x}" ${x === surBudowy[typ] ? 'selected' : ''}>${esc(S.nazwa)} – złoże ${esc(M.nazwaZloza(s, ja, x))}, +${ilosc(x, w)} na turę${c < 1 ? `, cena ${Math.round(c * 100)}%` : ''}</option>`; }).join('')}</select></div>` : '';
        // gdzie stoi budynek i ilu ludzi zatrudnia (pracownicy z miasta, do którego jest przypisany)
        const g = M.gdzie(typ), prac = M.pracownicy(typ);
        const gdzie = g === 'oba' ? `<div><select data-gdzie="${typ}" title="Poza miastem: nie zajmuje miejsca w mieście, ludzie dojeżdżają (do ${M.ZASADY.miasta.dojazd}°)"><option value="poza" ${gdzieBudowy[typ] !== 'miasto' ? 'selected' : ''}>poza miastem (wskażesz miejsce)</option><option value="miasto" ${gdzieBudowy[typ] === 'miasto' ? 'selected' : ''}>w mieście (zajmie miejsce)</option></select></div>` : '';
        const naglowek = typ === pierwszyMaly ? '<tr class="grupa"><td colspan="4">Małe budynki – tanie, gotowe w 1 turę, mniejsze korzyści</td></tr>' : '';
        return `${naglowek}<tr><td><div class="nazwa-dane">${sym(M.znakBudynku({ typ }))} <b>${esc(B.nazwa)}</b>${przyciskDanych('budynek:' + typ)}</div>${wybor}${gdzie}</td>
          <td>${ile}${wBud ? ` <small class="wyciszony">(+${wBud} w budowie)</small>` : ''}</td>
          <td><button class="maly" data-buduj="${typ}:budowa" ${nb ? 'disabled' : ''}>Buduj · ${kb.tury} ${tury(kb.tury)}</button><div class="opis">${kosztHtml(kb, N)}</div>${atom ? `<div class="opis czerwony">${esc(atom)}</div>` : ''}</td>
          <td>${kk ? `<button class="maly" data-buduj="${typ}:kupno" ${pelne || atom || N.skarb < kk.pieniadze ? 'disabled' : ''}>Odkup · 1 turę</button><div class="opis">${kosztHtml(kk, N)}</div>` : '<span class="wyciszony">–</span>'}</td></tr>`;
      }).join('') + '</tbody></table>'
        + rozbudowaHtml()
        + (N.budowy.length ? `<div class="uwaga">W budowie: ${N.budowy.map(b => { const m = b.m && M.miasto(s, b.m); return `${sym(M.znakBudynku(b), 15)} ${esc(M.BUDYNKI[b.typ].nazwa)}${b.s ? ' (' + esc(M.SUROWCE[b.s].nazwa) + ')' : ''}${m ? ` <span class="wyciszony">${b.poza ? 'przy' : 'w'} ${esc(m.n)}</span>` : ''} – za ${b.za} ${tury(b.za)}`; }).join(' · ')}</div>` : '')
        + firmyZagraniczne();
    } else if (zakladka === 'tajne') {
      if (!celOperacji || !narod(celOperacji) || !narod(celOperacji).zyje || celOperacji === ja) celOperacji = zywi(ja)[0];
      const C = narod(celOperacji), szansa = M.szansaOperacji(s, ja, celOperacji), limit = M.limitOperacji(s, ja);
      const zablok = N.ops.length >= M.ZASADY.operacjiMax;
      tresc = `<div class="rzad" style="margin-bottom:8px"><span>Cel:</span><select id="op-cel" style="flex:1">${opcjeNarodow(ja, celOperacji)}</select></div>
        <div class="szansa">Szansa powodzenia: <b class="${szansa >= 0.5 ? 'zielony' : 'czerwony'}">${Math.round(szansa * 100)}%</b>
          <span class="wyciszony">– twój wywiad zagraniczny: ${stanDzialu(N, 'wywiadZ')}, kontrwywiad celu: ${M.widziWszystko(s, ja, celOperacji) ? stanDzialu(C, 'wywiadW') : (r => r ? M.liczba(r.d.kontrwywiad, 0) + ' (≈ tura ' + r.r + ')' : '? (zwiad: dyplomacja)')(M.raport(s, ja, celOperacji, 'dyplomacja'))}</span><br>
          Operacje w tej turze: <b>${N.ops.length}</b> <span class="wyciszony">– pierwsze ${limit} w zwykłej cenie, każda kolejna droższa o ${Math.round(M.ZASADY.operacjaDoplata * 100)}% (najwyżej ${M.ZASADY.operacjiMax} na turę)</span></div>
        <div class="rzad" style="margin:6px 0"><span title="Gdy cel wykryje operację, z szansą ${Math.round(M.ZASADY.tajne.flagaSzansa * 100)}% winą obarczy wskazane państwo">🏳️ Fałszywa flaga (+${kasa(M.kosztFlagi(s, ja))}):</span><select id="op-flaga" style="flex:1"><option value="">bez flagi</option>${zywi(ja).filter(x => x !== celOperacji).map(x => `<option value="${x}" ${x === UI.flaga ? 'selected' : ''}>${esc(narod(x).nazwa)}</option>`).join('')}</select></div>
        <table class="tabela"><tbody>` + Object.entries(M.OPERACJE).map(([r, O]) => {
          const koszt = M.kosztOperacji(s, ja, r) + (UI.flaga ? M.kosztFlagi(s, ja) : 0);
          const nie = zablok || N.skarb < koszt || (r === 'kradziez' && M.poziomy(C).technologia <= M.poziomy(N).technologia);
          return `<tr data-wiersz="${r}"><td><div class="nazwa-dane">${O.ikona} <b>${esc(O.nazwa)}</b>${przyciskDanych('operacja:' + r + ':' + celOperacji)}</div>${wyborOperacji(r, celOperacji)}</td><td class="${N.skarb < koszt ? 'czerwony' : ''}" style="white-space:nowrap">${ikona("skarb")} ${kasa(koszt)}</td>
            <td class="akcje"><button class="maly wojna" data-op="${r}" ${nie ? 'disabled' : ''}>Zleć</button></td></tr>`;
        }).join('') + `</tbody></table>${opozycjaHtml()}<div class="uwaga">Nieudana operacja często zdradza sprawcę (relacje −40, także gorsze stosunki z sojusznikami celu). Udana zwykle pozostaje anonimowa – chyba że cel ma silny wywiad wewnętrzny.</div>`;
    } else {
      const zuz = M.zuzycie(s, ja), cap = M.pojemnosc(s, ja), wyd = M.wydobycie(s, ja), blok = M.blokadySurowcow(s, ja);
      const RR = M.ZASADY.rynek;
      tresc = `<table class="tabela"><thead><tr><th>Surowiec</th><th>Zapas (magazyn)</th><th>Zużycie / turę</th><th>Wydobycie</th><th>Złoże</th><th>W drodze</th><th>Sprzedaż</th></tr></thead><tbody>` + Object.entries(M.SUROWCE).map(([x, S]) => {
        const zost = M.porcjeDoSprzedazy(s, ja, x), ile = Math.max(0, Math.min(zost, Math.floor(N.sur[x] / RR.porcja))), dw = M.doWyczerpania(s, ja, x), kop = (N.kopalnie[x] || 0) + (N.szyby[x] || 0);
        const cena = M.cenaRynkowa(s, x);
        return `<tr><td>${surowiec(x)} <b>${esc(S.nazwa)}</b>${blok.has(x) ? ' <span class="czerwony" title="blokada cieśniny">⛔</span>' : ''}</td><td><b>${ilosc(x, N.sur[x])}</b> <small class="wyciszony">z ${ilosc(x, cap)}</small></td>
          <td>${zuz.razem[x] ? `<b>${ilosc(x, zuz.razem[x])}</b><div class="opis">obywatele ${ilosc(x, zuz.cyw[x] || 0)} · wojsko ${ilosc(x, zuz.woj[x] || 0)}</div>` : '–'}</td>
          <td>${wyd[x] ? '+' + ilosc(x, wyd[x]) : '–'}</td>
          <td><span class="${M.stopienZloza(s, ja, x) >= 2 ? 'zielony' : M.stopienZloza(s, ja, x) === 0 ? 'czerwony' : ''}">${esc(M.nazwaZloza(s, ja, x))}</span>${kop && dw !== null ? `<div class="opis" title="Po wydobyciu tej ilości złoże spadnie o stopień">do wyczerpania ${ilosc(x, dw)}</div>` : ''}</td>
          <td>${N.dostawy.filter(d => d.s === x).map(d => `${ilosc(x, d.ile)} za ${d.za} ${tury(d.za)}`).join(', ') || '–'}</td>
          <td class="akcje"><button class="maly" data-sprzedaj="${x}:1" ${ile < 1 ? 'disabled' : ''}>${ilosc(x, RR.porcja)} za ${kasa(M.wartoscSprzedazy(s, ja, x, 1))}</button>${ile > 1 ? `<button class="maly" data-sprzedaj="${x}:${ile}">${ilosc(x, ile * RR.porcja)} za ${kasa(M.wartoscSprzedazy(s, ja, x, ile))}</button>` : ''}
            <div class="opis"><span class="${cena < 1 ? 'czerwony' : ''}">cena świata ${Math.round(cena * 100)}%</span> · zostało ${zost} ${zost === 1 ? 'porcja' : zost >= 2 && zost <= 4 ? 'porcje' : 'porcji'}</div></td></tr>`;
      }).join('') + `</tbody></table>
        <div class="szansa"><b>🏦 Bank złota</b> – złoto odłożone w banku drożeje o ${M.liczba(M.ZASADY.bank.procent * 100, 1)}% co turę. Premię dostajesz tylko przy sprzedaży prosto z banku; złoto wypłacone do magazynu (np. na rozwój dyplomacji) ją traci.<br>
          W banku: <b>${ilosc('zloto', N.bank.ile)}</b>${N.bank.ile ? ` · premia <b class="zielony">+${Math.round(N.bank.premia * 100)}%</b> · wartość przy sprzedaży <b>${kasa(M.wartoscBanku(s, ja))}</b>` : ''} · w magazynie: ${ilosc('zloto', N.sur.zloto)}
          <div class="rzad" style="margin-top:6px">
            <button class="maly" data-bank="bankWplac:5" ${N.sur.zloto < 5 ? 'disabled' : ''}>Wpłać ${ilosc('zloto', 5)}</button>
            <button class="maly" data-bank="bankWplac:${N.sur.zloto}" ${N.sur.zloto < 1 ? 'disabled' : ''}>Wpłać wszystko</button>
            <button class="maly" data-bank="bankSprzedaj:5" ${N.bank.ile < 5 ? 'disabled' : ''}>Sprzedaj ${ilosc('zloto', 5)} za ${kasa(M.wartoscBanku(s, ja, 5))}</button>
            <button class="maly" data-bank="bankSprzedaj:${N.bank.ile}" ${N.bank.ile < 1 ? 'disabled' : ''}>Sprzedaj wszystko</button>
            <button class="maly" data-bank="bankWyplac:${N.bank.ile}" ${N.bank.ile < 1 ? 'disabled' : ''}>Wypłać do magazynu (bez premii)</button>
          </div></div>
        <div class="szansa"><b>⚙️ Premia przetwórstwa</b>: gdy co najmniej ${Math.round(M.ZASADY.zloza.przetworstwo.prog * 100)}% zużywanych surowców przychodzi z kontraktów, twoje firmy dają +${Math.round(M.ZASADY.zloza.przetworstwo.pkb * 100)}% PKB – ${M.przetworstwo(s, ja) ? '<b class="zielony">masz ją teraz</b>' : '<span class="wyciszony">teraz jej nie masz</span>'}.</div>
        <div class="uwaga">Surowce kupujesz w kontraktach (przycisk „Kontrakty”). Sprzedaje się porcjami po ${ilosc('wegiel', RR.porcja)} albo ${ilosc('uran', RR.porcja)}, najwyżej ${RR.naTure} porcji jednego surowca na turę. Cena jest wspólna dla całego świata: każda sprzedana porcja (twoja albo cudza) obniża ją o ${Math.round(RR.spadek * 100)}% (najniżej do ${Math.round(RR.min * 100)}% zwykłej), a co turę wraca o ${Math.round(RR.odbicie * 100)}%. Przy pełnej cenie sprzedaż daje ${Math.round(M.cenaSprzedazy(s, ja, 'wegiel') / M.SUROWCE.wegiel.cena / M.cenaRynkowa(s, 'wegiel') * 100)}% ceny bazowej (złoto ${Math.round(M.cenaSprzedazy(s, ja, 'zloto') / M.SUROWCE.zloto.cena / M.cenaRynkowa(s, 'zloto') * 100)}% – dobrze trzyma wartość). Złoża się wyczerpują: po wydobyciu określonej ilości spadają o stopień (ubogie już nie). Możesz je też przekazać innemu państwu albo wymienić w negocjacjach (🤝 Dyplomacja). Gdy zabraknie surowców dla obywateli, spada stabilność; gdy dla wojska – walczy z połową siły.</div>`;
    }
    const o = okno(`<h2>${ikona("sklep")} Sklep <small class="wyciszony" style="font-size:14px;font-weight:400">· skarbiec ${ikona("skarb")} ${kasa(N.skarb)}</small></h2>
      <div class="zakladki">${tabs.map(([k, n]) => `<button data-zak="${k}" class="${k === zakladka ? 'aktywna' : ''}">${ikona(k)} ${n}</button>`).join('')}</div>${tresc}`, { klasa: 'szerokie' });
    o.querySelectorAll('[data-zak]').forEach(b => b.onclick = () => sklep(b.dataset.zak));
    o.querySelectorAll('[data-zak-idz]').forEach(b => b.onclick = () => sklep(b.dataset.zakIdz));
    obsluzSprzet(o);
    o.querySelectorAll('[data-kadra]').forEach(b => b.onclick = () => { wykonaj({ typ: 'kadra', i: +b.dataset.kadra }); sklep(); });
    o.querySelectorAll('[data-wydal]').forEach(b => b.onclick = () => { wykonaj({ typ: 'wydal', i: +b.dataset.wydal }); sklep(); });
    const sM = o.querySelector('#s-sledztwo-m');
    if (sM) sM.onclick = () => { const w = wykonaj({ typ: 'sledztwo', miasto: o.querySelector('#s-miasto').value }); if (w.ok) sklep('rozwoj'); };
    const sB = o.querySelector('#s-sledztwo');
    if (sB) sB.onclick = () => { UI.sledztwo = true; UI.umocnij = null; zamknijOkno(); renderuj(); komunikat('Kliknij na mapie środek koła śledztwa.', '', 4000); };
    o.querySelectorAll('[data-rozbuduj]').forEach(b => b.onclick = () => { wykonaj({ typ: 'rozbuduj', i: +b.dataset.rozbuduj }); sklep(); });
    o.querySelectorAll('[data-odbuduj]').forEach(b => b.onclick = () => { wykonaj({ typ: 'odbuduj', i: +b.dataset.odbuduj }); sklep(); });
    o.querySelectorAll('[data-sprzedaj]').forEach(b => b.onclick = () => sprzedajBudynek(+b.dataset.sprzedaj).then(ok => { if (ok) sklep(); }));
    const rU = o.querySelector('#r-ukryj');
    if (rU) rU.onchange = () => { try { localStorage.setItem(KLUCZ_UKRYJ, rU.checked ? '1' : '0'); } catch (e) { /* bez zapamiętania */ } sklep(); };
    const inwB = o.querySelector('#inw-kup');
    if (inwB) {
      o.querySelector('#inw-cel').onchange = e => { celInwestycji = e.target.value; };
      inwB.onclick = () => { celInwestycji = o.querySelector('#inw-cel').value; wykonaj({ typ: 'inwestuj', cel: celInwestycji }); sklep(); };
    }
    o.querySelectorAll('[data-buduj]').forEach(b => b.onclick = () => {
      const [typ, tryb] = b.dataset.buduj.split(':');
      const wybor = o.querySelector(`[data-sur="${typ}"]`), a = { typ: 'buduj', budynek: typ, tryb, s: wybor ? wybor.value : null };
      if (M.gdzie(typ) !== 'oboz' && miastoBudowy) a.m = miastoBudowy;
      if (M.gdzie(typ) === 'oba') a.poza = gdzieBudowy[typ] !== 'miasto';
      wykonaj(a);
      sklep();
    });
    // wybory zostają po odświeżeniu okna: miasto budowy, „w mieście / poza miastem”, surowiec kopalni
    const bM = o.querySelector('#b-miasto');
    if (bM) bM.onchange = () => { miastoBudowy = bM.value; sklep(); };
    o.querySelectorAll('[data-gdzie]').forEach(x => x.onchange = () => { gdzieBudowy[x.dataset.gdzie] = x.value; });
    o.querySelectorAll('[data-sur]').forEach(x => x.onchange = () => { surBudowy[x.dataset.sur] = x.value; sklep(); });   // cena kopalni zależy od złoża
    o.querySelectorAll('[data-pakiet]').forEach(b => b.onclick = () => { wykonaj({ typ: 'dofinansowanie', rodzaj: b.dataset.pakiet }); sklep(); });
    obsluzMiasta(o, () => sklep());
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
    o.querySelectorAll('[data-sprzedaj]').forEach(b => b.onclick = () => { const [x, porcje] = b.dataset.sprzedaj.split(':'); wykonaj({ typ: 'sprzedaj', s: x, porcje: +porcje }); sklep(); });
    o.querySelectorAll('[data-bank]').forEach(b => b.onclick = () => { const [typ, ile] = b.dataset.bank.split(':'); wykonaj({ typ, ile: +ile }); sklep(); });
    const mobB = o.querySelector('#s-mob');
    if (mobB) mobB.onclick = () => { wykonaj({ typ: 'mobilizacja' }); sklep(); };
  }

  // Sklep → Operacje tajne: finansowanie opozycji w wybranym państwie
  function opozycjaHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY.opozycja, cel = celOperacji, C = narod(cel);
    const moje = M.opozycjaNarodu(s, ja), trwa = moje.includes(cel), koszt = M.kosztOpozycji(s, ja);
    const skut = M.skutecznoscOpozycji(s, ja, cel), wykr = M.wykrycieOpozycji(s, ja, cel);
    return `<div class="szansa" style="margin-top:12px"><b>🔥 Finansowanie opozycji</b> – stała, cicha destabilizacja: płacisz co turę <b>${kasa(koszt)}</b>, a poparcie rządu w państwie ${esc(C.nazwa)} spada co turę o około <b>${M.liczba(5 * R.efekt * skut, 1)}%</b>
      <span class="wyciszony">(twój wywiad zagraniczny przeciw jego kontrwywiadowi; skuteczność ${Math.round(skut * 100)}%)</span>. Ryzyko wykrycia: <b class="${wykr <= 0.12 ? 'zielony' : 'czerwony'}">${Math.round(wykr * 100)}% na turę</b> – wtedy siatka wpada, relacje −${R.relacje}, a rząd odzyskuje część poparcia.
      Gdy poparcie spadnie do ${50 + 5 * R.przewrotOd}%, co turę jest ${Math.round(R.przewrot * 100)}% szansy na <b>przewrót</b>: nowy rząd zrywa sojusze i zależność od patrona, kończy wojnę z tobą i wiąże się z tobą (relacje +${R.poPrzewrocie}).
      Teraz poparcie: <b>${stanDzialu(C, 'stabilnosc')}</b>.
      <div class="rzad" style="margin-top:8px"><button class="maly ${trwa ? '' : 'wojna'}" id="opo-przycisk" ${trwa ? 'data-stop="1"' : ''} ${!trwa && (moje.length >= R.max || N.skarb < koszt) ? 'disabled' : ''}>${trwa ? 'Wstrzymaj finansowanie' : moje.length >= R.max ? `najwyżej ${R.max} państwa naraz` : `Finansuj opozycję: ${esc(C.nazwa)}`}</button>
        ${moje.filter(x => x !== cel).map(x => `<span class="wyciszony">${esc(narod(x).nazwa)} (${stanDzialu(narod(x), 'stabilnosc', true)})</span><button class="maly" data-opo-stop="${x}">wstrzymaj</button>`).join('')}</div></div>`;
  }

  // Sklep → Infrastruktura: firmy zagraniczne (własne za granicą i cudze u nas)
  let celInwestycji = null;
  function firmyZagraniczne() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY.inwestycje;
    const moje = (s.inwestycje || []).filter(i => i.od === ja), obce = M.inwestycjeW(s, ja), koszt = M.kosztInwestycji(s, ja);
    const mozna = n => !M.wWojnie(s, ja, n) && M.relacja(s, ja, n) >= R.relacje && moje.filter(i => i.w === n).length < R.naPanstwo;
    const kand = zywi(ja).filter(mozna).sort((a, b) => M.relacja(s, ja, b) - M.relacja(s, ja, a));
    if (!kand.includes(celInwestycji)) celInwestycji = kand[0] || null;
    const pelne = moje.length >= R.max;
    return `<div class="szansa" style="margin-top:12px"><b>${sym(M.ZNAKI.inwestycja)} Firmy zagraniczne</b> – droższe od zwykłych firm, ale zyskowniejsze: tobie <b>+${R.pkb} mld $ PKB</b> (około +${kasa(R.pkb)} podatków na turę), a państwu, w którym stoją, +${R.pkbGospodarza} mld $ PKB. Nie wymagają surowców, budowa trwa ${R.tury} tury, inwestycja poprawia relacje (+6).
      Potrzebne relacje co najmniej ${R.relacje}; najwyżej ${R.max} firm, po ${R.naPanstwo} w jednym państwie. <span class="czerwony">Ryzyko:</span> gospodarz przejmie firmę, gdy wybuchnie między wami wojna albo relacje spadną do ${R.nacjonalizacja}.
      <div class="rzad" style="margin-top:8px"><span>Państwo:</span>
        <select id="inw-cel" style="flex:1" ${kand.length ? '' : 'disabled'}>${kand.map(n => `<option value="${n}" ${n === celInwestycji ? 'selected' : ''}>${esc(narod(n).nazwa)} (relacje ${M.relacja(s, ja, n) > 0 ? '+' : ''}${M.relacja(s, ja, n)})</option>`).join('') || '<option>brak państw z wystarczającymi relacjami</option>'}</select>
        <button class="maly glowny" id="inw-kup" ${pelne || !kand.length || N.skarb < koszt ? 'disabled' : ''}>${pelne ? `masz już ${R.max}` : `Zainwestuj · ${ikona("skarb")} ${kasa(koszt)}`}</button></div>
      ${moje.length ? `<div style="margin-top:8px"><span class="wyciszony">Twoje firmy za granicą (${moje.length}/${R.max}):</span> ${moje.map(i => `${esc(narod(i.w).nazwa)}${i.za > 0 ? ` <small class="wyciszony">(za ${i.za} ${tury(i.za)})</small>` : ''}`).join(' · ')}</div>` : ''}
      ${obce.length ? `<div style="margin-top:4px"><span class="wyciszony">Obce firmy u ciebie (+${obce.length * R.pkbGospodarza} mld $ PKB):</span> ${obce.map(i => esc(narod(i.od).nazwa)).join(' · ')}</div>` : ''}</div>`;
  }

  // ---- Dyplomacja ---------------------------------------------------------------------
  let filtrDyp = 'wazne', szukajDyp = '';
  // małe okno wyboru państwa z listy (wspólny atak, wspólne sankcje)
  function wybierzPanstwo(tytul, opis, lista, f) {
    if (!lista.length) { komunikat('Nie ma kogo wybrać.', 'blad'); return; }
    const o = okno(`<h2>${esc(tytul)}</h2><div class="opis">${esc(opis)}</div>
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
            ? `<button class="maly glowny" data-prosba="${r.id}" ${N.prosby[r.id] && s.runda - N.prosby[r.id] < M.ZASADY.prosba.tury ? 'disabled title="Niedawno prosiłeś o pomoc"' : `title="Sojusznik da pieniądze i brakujący surowiec, a w czasie wojny przyśle mały kontyngent na ${M.ZASADY.pomocSojusznika.kontyngent.tury} tury – sam nie wypowie wojny"`}>🆘 Poproś o pomoc</button>${mojSat || mojPat ? przyciskKontyngentu(r.id) : ''}<button class="maly" data-negocjuj="${r.id}">Negocjuj</button>`
            : `<button class="maly" data-negocjuj="${r.id}">Negocjuj</button><button class="maly" data-kontrakt="${r.id}" title="Kontrakt surowcowy z tym państwem">📦 Kontrakt</button>`;
          const wsp = [
            soj ? (mojSat ? `<button class="maly" data-uwolnij="${r.id}">Uwolnij</button>` : mojPat ? '' : `<button class="maly" data-zerwij="${r.id}">Zerwij sojusz</button>`)
              : `<button class="maly" data-sojusz="${r.id}" ${czeka ? 'disabled' : ''}>Sojusz</button>${M.pakt(s, ja, r.id) ? '' : `<button class="maly" data-pakt="${r.id}" ${czeka ? 'disabled' : ''} title="Pakt o nieagresji na ${M.ZASADY.pakt.tury} tur: żadnej wojny między wami, relacje rosną co turę">Pakt</button>`}`,
            handel ? `<button class="maly" data-zerwij-umowe="${r.id}">Zerwij handel</button>` : `<button class="maly" data-umowa="${r.id}" ${czeka ? 'disabled' : ''}>Handel</button>`,
            `<button class="maly" data-dar="${r.id}">Pomoc</button>`,
            soj ? `<button class="maly" data-kontrakt="${r.id}" title="Kontrakt surowcowy z tym państwem">📦 Kontrakt</button>` : '',
            plac && plac.rodzaj === 'ambasada' ? '' : `<button class="maly" data-placowka="${r.id}" title="Konsulat albo ambasada – twoja siła dyplomatyczna">🏛 ${plac ? 'Ambasada' : 'Placówka'}</button>`,
            `<button class="maly" data-naukowcy="${r.id}" ${nk.ok ? '' : 'disabled'} title="${nk.ok ? `Technologia +${M.liczba(nk.zysk * M.DZIALY.technologia.jedn.krok, 1)} tys. naukowców za ${kasa(nk.koszt)}; relacje −${M.ZASADY.naukowcy.relacje}` : 'Naukowcy: ' + esc(nk.powod)}">🔬 Naukowcy</button>`,
            soj && M.mocarstwo(s, r.id) && M.sankcjeOd(s, ja).length ? `<button class="maly" data-wsp-sankcje="${r.id}" title="Poproś sojusznika o dołączenie do twoich sankcji">🤝 Wspólne sankcje</button>` : ''
          ].join('');
          const nacisk = [
            M.mocarstwo(s, ja) && !soj && !mojSat && !mojPat ? (M.sankcjeOd(s, ja).some(x => x.cel === r.id) ? `<button class="maly" data-znies="${r.id}" title="Relacje +${M.ZASADY.sankcje.znies}">Znieś sankcje</button>` : `<button class="maly wojna" data-sankcje="${r.id}" title="Na ${M.ZASADY.sankcje.tury} tur: jego podatki −${Math.round(M.ZASADY.sankcje.podatki * 100)}% za każde mocarstwo w koalicji (najwyżej −${Math.round(M.ZASADY.sankcje.max * 100)}%), bez kontraktów i umów; relacje −${M.ZASADY.sankcje.relacje}">🚫 Sankcje</button>`) : '',
            sasiedzi.has(r.id) && !soj ? `<button class="maly" data-tranzyt="${r.id}" title="Dostawy koleją przez twój kraj do i od tego państwa: zablokowane jadą turę dłużej i drożeją o ${Math.round(M.ZASADY.tranzyt.cena * 100)}%; relacje −${M.ZASADY.tranzyt.relacje}">${M.blokujeTranzyt(s, ja, r.id) ? 'Odblokuj tranzyt' : '⛔ Tranzyt'}</button>` : '',
            mojPat || (soj && !mojSat) ? '' : `<button class="maly wojna" data-ultimatum="${r.id}" title="Zażądaj koncesji pod groźbą ataku">Ultimatum</button>`,
            `<button class="maly wojna" data-wojna="${r.id}" ${M.wojnaDozwolona(s) ? '' : `disabled title="Pokój na start: wojnę można wypowiedzieć od tury ${M.ZASADY.pokojStart + 1}"`}>${mojPat ? 'Bunt' : 'Wojna'}</button>`
          ].join('');
          return glowne + `<details class="wiecej"><summary title="Pozostałe działania">⋯ Więcej</summary><div class="wiecej-menu"><small>Współpraca</small><div>${wsp}</div>${nacisk ? `<small>Nacisk</small><div>${nacisk}</div>` : ''}</div></details>`;
        })();
      return `<tr><td>${kropka(r.kolor)}${esc(r.nazwa)} ${r.gracz === 'czlowiek' ? '<span class="znacznik ja">gracz</span>' : ''} ${sasiedzi.has(r.id) ? '<span class="wyciszony" title="sąsiad">◆</span>' : ''}</td>
        <td>${(q => q ? q.v + zTury(q.R) : nieznaneKrotko('dyplomacja'))(potegaDla(r.id))}</td><td>${(q => q ? M.silaPkt(q.v) + zTury(q.R) : nieznaneKrotko('wojsko'))(silaDla(r.id))}</td>
        <td class="${rel > 20 ? 'zielony' : rel < -20 ? 'czerwony' : ''}">${rel > 0 ? '+' : ''}${rel}</td>
        <td>${status}</td><td class="akcje">${akcje}</td></tr>`;
    }).join('');
    const o = okno(`
      <h2>${ikona("dyplomacja")} Dyplomacja – ${esc(N.nazwa)}</h2>
      ${propozycjeHtml(s, ja)}
      <div class="podsumowanie">
        ${M.patron(s, ja) ? `<div class="rzad"><button class="maly glowny" id="d-wykup" title="Oddajesz patronowi na stałe ${Math.round(M.ZASADY.niezaleznosc.wykup * 100)}% firm i fabryk – budynki zostają na miejscu, ale pracują dla niego">🕊 Wykup niezależność</button></div>` : ''}
        <div><span class="wyciszony">Sojusze:</span> ${moje.length ? moje.map(g => esc(g.nazwa)).join(', ') : 'brak'}</div>
        ${M.patron(s, ja) ? `<div class="czerwony">⛓ Jesteś państwem satelickim – patron: ${esc(narod(M.patron(s, ja)).nazwa)}. Oddajesz ${Math.round(M.ZASADY.satelita.trybut * 100)}% podatków, nie zawierasz sojuszy i nie wypowiadasz wojen. Wyjście: bunt, czyli wojna z patronem.</div>` : ''}
        ${M.satelityNarodu(s, ja).length ? `<div><span class="wyciszony">Twoje państwa satelickie:</span> <span class="zielony">${M.satelityNarodu(s, ja).map(x => esc(narod(x).nazwa)).join(', ')}</span> <span class="wyciszony">– każde oddaje ci ${Math.round(M.ZASADY.satelita.trybut * 100)}% podatków i daje +${M.ZASADY.satelita.potega} potęgi</span></div>` : ''}
        <div><span class="wyciszony">Przyjazne państwa (relacje +${M.ZASADY.przyjazn.prog} i więcej):</span> ${M.przyjaciele(s, ja).length ? `<span class="zielony">${M.przyjaciele(s, ja).length} → podatki +${Math.round(100 * M.ZASADY.przyjazn.podatki * Math.min(M.ZASADY.przyjazn.max, M.przyjaciele(s, ja).length))}%</span>` : 'brak'} <span class="info-i" title="Każde daje +${Math.round(M.ZASADY.przyjazn.podatki * 100)}% podatków (najwyżej ${M.ZASADY.przyjazn.max}), nie nęka cię operacjami, a umowa handlowa przy relacjach +${M.ZASADY.przyjazn.umowaProg} jest warta półtorej">ⓘ</span></div>
        <div><span class="wyciszony">Wojny:</span> ${wrogowie.length ? wrogowie.map(w => `<span class="czerwony">${esc(narod(w).nazwa)}</span> (front ${front(w)})`).join(', ') : 'brak'}</div>
        <div><span class="wyciszony">Umowy handlowe (${umowy.length}/${M.limitUmow(s, ja)}):</span> ${umowy.length ? umowy.map(x => esc(narod(x).nazwa)).join(', ') + ` <span class="zielony">→ podatki +${Math.round(100 * M.premiaHandlowa(s, ja))}%, +${umowy.length * M.ZASADY.kontrakty.umowa} do limitu kontraktów, kontrakty u partnerów −${Math.round(100 * M.ZASADY.kontrakty.rabatUmowy)}%</span>` : 'brak'}${M.szlakZablokowany(s, ja) ? ' <span class="czerwony">🚫 twój szlak morski jest zablokowany – dochód z umów o połowę mniejszy</span>' : ''}</div>
        <div><span class="wyciszony">Placówki dyplomatyczne:</span> ${(() => { const pl = M.placowkiNarodu(s, ja), a = pl.filter(p => p.rodzaj === 'ambasada').length; return pl.length ? `${a} ${a === 1 ? 'ambasada' : 'ambasad'}, ${pl.length - a} ${pl.length - a === 1 ? 'konsulat' : 'konsulatów'} <span class="zielony">→ siła dyplomacji ${esc(M.fmtDzial('dyplomacja', N.d.dyplomacja + ((N.ul || {}).dyplomacja || 0)))}</span>` : 'brak – otwórz konsulat albo ambasadę przyciskiem 🏛 przy państwie'; })()}</div>
        <div><span class="wyciszony">Firmy zagraniczne:</span> twoje za granicą: ${(s.inwestycje || []).filter(i => i.od === ja).length}, obce u ciebie: ${M.inwestycjeW(s, ja).length} <button class="maly" id="d-inw">${sym(M.ZNAKI.inwestycja, 15)} Inwestuj</button></div>
        ${place.length || biore.length ? `<div><span class="wyciszony">Przywileje:</span> ${biore.map(p => `<span class="zielony">od ${esc(narod(p.od).nazwa)} (do ${p.do - s.runda} tur)</span>`).concat(place.map(p => `<span class="czerwony">dla ${esc(narod(p.dla).nazwa)} (do ${p.do - s.runda} tur)</span>`)).join(', ')}</div>` : ''}
      </div>
      <div class="rzad" style="margin-bottom:8px">
        <select id="d-filtr"><option value="wazne">Wrogowie, sojusznicy, sąsiedzi, partnerzy i mocarstwa</option><option value="wszystkie">Wszystkie państwa</option></select>
        <input type="search" id="d-szukaj" placeholder="Szukaj państwa…" value="${esc(szukajDyp)}" style="flex:1">
        <button id="d-ciesniny">⚓ Cieśniny i blokady</button>
      </div>
      <table class="tabela"><thead><tr><th>Państwo</th><th title="Potęga">⭐</th><th title="Siła wojska">🪖</th><th>Relacje</th><th>Status</th><th></th></tr></thead><tbody>${wiersze || '<tr><td colspan="6" class="wyciszony">Brak państw</td></tr>'}</tbody></table>
      <div class="uwaga">Sojusze są obronne: gdy ktoś zaatakuje twojego sojusznika, wchodzisz do wojny (i odwrotnie). Sojusznicy mają też wspólne manewry (+${Math.round(M.ZASADY.sojusz.manewry * 100)}% siły wojsk za każdego, do +${Math.round(M.ZASADY.sojusz.manewry * M.ZASADY.sojusz.manewryMax * 100)}%), wymianę wywiadowczą, kontrakty tańsze o ${Math.round(M.ZASADY.sojusz.kontrakty * 100)}% i wymianę technologii. Pakt = pakt o nieagresji na ${M.ZASADY.pakt.tury} tur. Handel = umowa handlowa: obie strony +${Math.round(M.ZASADY.podatkiUmowa * 100)}% podatków, miejsce na jeden kontrakt surowcowy więcej i kontrakty u tego partnera tańsze o ${Math.round(M.ZASADY.kontrakty.rabatUmowy * 100)}%. Handel płynie szlakiem morskim – blokada szlaku zmniejsza dochód z umów o połowę. W negocjacjach wymienisz pieniądze, surowce, przywileje i blokady cieśnin. ◆ = sąsiad.</div>`, { klasa: 'szerokie' });
    obsluzPropozycje(o, () => dyplomacja());
    o.querySelector('#d-filtr').value = filtrDyp;
    o.querySelector('#d-filtr').onchange = e => { filtrDyp = e.target.value; dyplomacja(); };
    const szuk = o.querySelector('#d-szukaj');
    szuk.oninput = () => { szukajDyp = szuk.value; clearTimeout(szuk._t); szuk._t = setTimeout(() => { if (!szuk.isConnected) return; dyplomacja(); const n = $('#d-szukaj'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 300); };
    o.querySelector('#d-ciesniny').onclick = ciesniny;
    o.querySelector('#d-inw').onclick = () => sklep('budowa');
    const akcja = (atr, f) => o.querySelectorAll(`[data-${atr}]`).forEach(b => b.onclick = () => f(b.getAttribute('data-' + atr)));
    akcja('wojna', async cel => {
      const dolacza = M.sojusznicy(s, cel).filter(x => x !== ja && !M.wSojuszu(s, x, ja));
      const tekst = `Wypowiedzieć wojnę: ${narod(cel).nazwa}?\n\nTwoja siła wojska: ${M.silaPkt(M.silaWojska(s, ja))} pkt, jego: ${M.silaPkt(M.silaWojska(s, cel))} pkt (obrońca ma +${Math.round((M.premiaObroncy(s, cel) - 1) * 100)}%).`
        + (dolacza.length ? `\n\nPo jego stronie do wojny wejdą sojusznicy:\n• ${dolacza.map(x => narod(x).nazwa).join('\n• ')}` : '\n\nNie ma sojuszników, którzy by go bronili.')
        + (M.styk(s, ja, cel) ? '' : '\n\nNie macie wspólnej granicy – nie zdobędziesz terytorium. Kto doprowadzi front do 100, wygrywa wojnę: pokonany płaci kontrybucję i zostaje państwem satelickim zwycięzcy.')
        + (M.wSojuszu(s, ja, cel) ? '\n\nUwaga: to twój sojusznik – zerwiesz sojusz!' : '')
        + (M.pakt(s, ja, cel) ? `\n\nUwaga: macie pakt o nieagresji! Złamanie go kosztuje ${M.ZASADY.pakt.stabilnosc * 5}% poparcia i ${M.ZASADY.pakt.opinia} punktów relacji ze wszystkimi mocarstwami.` : '');
      if (await pytaj(tekst, { tak: 'Wypowiedz wojnę', grozne: true, ikona: '⚔️' })) { wykonaj({ typ: 'wojna', cel }); dyplomacja(); }
    });
    akcja('ultimatum', cel => ultimatum(cel));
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
    akcja('naukowcy', async cel => { const w = M.naukowcy(s, ja, cel); if (await pytaj(`Sprowadzić naukowców z państwa ${narod(cel).nazwa}?\n\nTwoja technologia +${M.liczba(w.zysk * M.DZIALY.technologia.jedn.krok, 1)} tys. naukowców, stypendia ${kasa(w.koszt)}.\nTam ubędzie ${M.liczba(M.ZASADY.naukowcy.strata * M.DZIALY.technologia.jedn.krok, 1)} tys., relacje −${M.ZASADY.naukowcy.relacje}. Z tego samego państwa znów za ${M.ZASADY.naukowcy.przerwa} tury.`, { tak: 'Sprowadź', ikona: '🔬' })) { wykonaj({ typ: 'naukowcy', cel }); dyplomacja(); } });
    akcja('kontrakt', cel => oknoKart('rynek', null, cel));
    akcja('sankcje', async cel => { if (await pytaj(`Nałożyć sankcje na: ${narod(cel).nazwa}?\n\nKontrakty i umowy handlowe między wami się kończą, relacje −${M.ZASADY.sankcje.relacje}.`, { tak: 'Nałóż sankcje', grozne: true, ikona: '🚫' })) { wykonaj({ typ: 'sankcje', cel }); dyplomacja(); } });
    akcja('znies', cel => { wykonaj({ typ: 'zniesSankcje', cel }); dyplomacja(); });
    akcja('tranzyt', cel => { wykonaj({ typ: 'tranzyt', cel }); dyplomacja(); });
    akcja('wspolny', cel => wybierzPanstwo(`🤝 Wspólny atak na: ${narod(cel).nazwa}`, `Sojusznik wyśle ${Math.round(M.ZASADY.wspolny.czesc * 100)}% piechoty i sprzętu lądowego (dotrą po ${M.ZASADY.wspolny.tury} turach, ${M.ZASADY.wspolny.daleko} bez wspólnej granicy). Zdobyte miasta dzielicie, pokonany zostaje wspólnym satelitą. Odmowa nic nie kosztuje ciebie, a ten sam sojusznik może być proszony raz na ${M.ZASADY.prosbaSoj.co} tury.`,
      M.sojusznicy(s, ja).filter(x => !M.wWojnie(s, x, cel) && !M.wSojuszu(s, x, cel)), x => { wykonaj({ typ: 'wspolnyAtak', sojusznik: x, cel }); dyplomacja(); }));
    akcja('wsp-sankcje', soj => wybierzPanstwo(`🤝 Wspólne sankcje z: ${narod(soj).nazwa}`, 'Na kogo sojusznik ma nałożyć sankcje razem z tobą?',
      M.sankcjeOd(s, ja).map(x => x.cel).filter(x => !M.sankcjeOd(s, soj).some(y => y.cel === x)), cel => { wykonaj({ typ: 'wspolneSankcje', sojusznik: soj, cel }); dyplomacja(); }));
    const wyk = o.querySelector('#d-wykup');
    if (wyk) wyk.onclick = async () => { if (await pytaj(`Wykupić niezależność?\n\nPatron dostanie na stałe ${Math.round(M.ZASADY.niezaleznosc.wykup * 100)}% twoich firm i fabryk.`, { tak: 'Wykup', ikona: '🗽' })) { wykonaj({ typ: 'wykup' }); dyplomacja(); } };
    if (skupNa) szukajDyp = '';
  }

  // Placówka dyplomatyczna w wybranym państwie: konsulat albo ambasada (konsulat można podnieść do ambasady)
  function placowkaOkno(cel) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), C = narod(cel), R = M.ZASADY.placowki, jest = M.placowka(s, ja, cel), rel = M.relacja(s, ja, cel);
    const wiersz = r => {
      const P = R[r], k = M.kosztPlacowki(s, ja, r, cel);
      const powod = jest && (jest.rodzaj === r || (r === 'konsulat' && jest.rodzaj === 'ambasada')) ? 'już masz' : jest && r === 'konsulat' ? 'masz już konsulat' : M.wWojnie(s, ja, cel) ? 'trwa wojna' : rel < R.minRelacje ? `relacje poniżej ${R.minRelacje}` : k === null ? '–' : N.skarb < k ? 'za mało pieniędzy' : '';
      return `<tr><td>${sym(M.ZNAKI[r])} <b>${esc(P.nazwa)}</b><div class="opis">dyplomacja +${M.liczba(P.dyplomacja * M.DZIALY.dyplomacja.jedn.krok, 1)} placówek · relacje +${P.relacje} co turę (do +${R.relacjeMax}) · kontrakty od tego państwa −${Math.round(P.rabat * 100)}% · w negocjacjach liczy się jak +${P.negocjacje} relacji</div></td>
        <td style="white-space:nowrap">${k === null ? '–' : kasa(k)}${jest && jest.rodzaj === 'konsulat' && r === 'ambasada' ? '<div class="opis">dopłata do konsulatu</div>' : ''}</td>
        <td class="akcje"><button class="maly glowny" data-otworz="${r}" ${powod ? 'disabled' : ''}>${powod || 'Otwórz'}</button></td></tr>`;
    };
    const o = okno(`<h2>🏛️ Placówka: ${kropka(C.kolor)}${esc(C.nazwa)}</h2>
      <div class="szansa">Masz tam: <b>${jest ? esc(R[jest.rodzaj].nazwa.toLowerCase()) : 'nic'}</b> · relacje ${rel > 0 ? '+' : ''}${rel} · twoich placówek: ${M.placowkiNarodu(s, ja).length} (każda następna droższa o ${Math.round(R.wzrost * 100)}%)</div>
      <table class="tabela"><tbody>${wiersz('konsulat')}${wiersz('ambasada')}</tbody></table>
      <div class="uwaga">Placówki to twoja siła dyplomatyczna: z nich bierze się dział „Siła dyplomacji”. Wojna z gospodarzem zamyka placówkę (dyplomacja spada). Do traktatów placówka nie jest potrzebna.</div>
      <div class="stopka"><button id="pl-wroc">← Dyplomacja</button></div>`, { klasa: 'srednie' });
    o.querySelectorAll('[data-otworz]').forEach(b => b.onclick = () => { wykonaj({ typ: 'placowka', cel, rodzaj: b.dataset.otworz }); placowkaOkno(cel); });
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
        : r === 'gospodarcza' ? `<div class="opis">surowiec: <select id="u-s"><option value="">najcenniejszy z jego wydobycia</option>${Object.keys(M.SUROWCE).map(x => `<option value="${x}">${esc(M.SUROWCE[x].nazwa)}</option>`).join('')}</select></div>` : '';
      return `<tr><td>${K.ikona} <b>${esc(K.nazwa)}</b><div class="opis">${esc(C.nazwa)} ${esc(opisKoncesji(r, false))}</div>${wybor}</td>
        <td class="akcje"><button class="maly wojna" data-zadaj="${r}" ${powod || juz ? 'disabled' : ''}>${juz ? `obowiązuje jeszcze ${juz.do - s.runda} tur` : powod || 'Postaw ultimatum'}</button></td></tr>`;
    }).join('');
    const o = okno(`<h2>${ikona("dziennik")} Ultimatum: ${kropka(C.kolor)}${esc(C.nazwa)}</h2>
      <div class="szansa">Twoja siła wobec jego obrony (razem z sojusznikami i premią obrońcy): ${M.widziWszystko(s, ja, cel) || M.raport(s, ja, cel, 'wojsko') ? `<b class="${prz >= R.przewaga ? 'zielony' : 'czerwony'}">×${M.liczba(prz, 2)}</b> <span class="wyciszony">– groźba jest wiarygodna od ×${M.liczba(R.przewaga, 1)}</span>` : `<b class="${prz >= R.przewaga ? 'zielony' : 'czerwony'}">${prz >= R.przewaga ? 'groźba wiarygodna' : 'groźba niewiarygodna'}</b> <span class="wyciszony">(ocena sztabu – dokładnie po zwiadzie wojskowym)</span>`}<br>
        Szansa, że ustąpi: <b class="${szansa >= 0.5 ? 'zielony' : 'czerwony'}">${Math.round(szansa * 100)}%</b>
        <span class="wyciszony">– rośnie z przewagą, twoją dyplomacją i wspólną granicą; maleje, gdy on ma wysokie poparcie albo ty prowadzisz już wojnę${M.patron(s, cel) === ja ? '; to twoje państwo satelickie, więc ustępuje dużo łatwiej' : ''}</span></div>
      <table class="tabela"><tbody>${wiersze}</tbody></table>
      <div class="uwaga">Samo postawienie ultimatum psuje relacje o ${R.relacje} (i o ${R.opinia} z jego przyjaciółmi). <b>Gdy ustąpi</b> – koncesja działa ${R.tury} tur. <b>Gdy odmówi</b> – relacje −${R.odmowa}, jego poparcie lekko rośnie, a ty przez ${R.casus} tury możesz wypowiedzieć mu wojnę bez utraty poparcia u siebie. Jedno ultimatum na turę; to samo państwo można naciskać raz na ${R.przerwa} tur. Gracz-człowiek odpowiada w swojej turze.</div>
      <div class="stopka"><button id="u-wroc">← Dyplomacja</button></div>`, { klasa: 'srednie' });
    o.querySelectorAll('[data-zadaj]').forEach(b => b.onclick = () => {
      const r = b.dataset.zadaj, a = { typ: 'ultimatum', cel, rodzaj: r };
      if (r === 'embargo') a.na = o.querySelector('#u-na').value;
      if (r === 'gospodarcza' && o.querySelector('#u-s').value) a.s = o.querySelector('#u-s').value;
      wykonaj(a); ultimatum(cel);
    });
    o.querySelector('#u-wroc').onclick = () => dyplomacja();
  }

  // wagi rodzajów wojsk na froncie lądowym / morskim (ZASADY.front), np. „wojska lądowe ×1, lotnictwo ×0,8, marynarka ×0,15”
  const wagiFrontu = f => Object.entries(M.ZASADY.front[f]).sort((a, b) => b[1] - a[1]).map(([k, w]) => `${M.RODZAJE_WOJSK[k].nazwa.toLowerCase()} ×${M.liczba(w, 2)}`).join(', ');
  // wymagany sprzęt do działania albo operacji – zielony, gdy go masz, czerwony, gdy brakuje
  function wymaganiaHtml(wym) {
    if (!wym) return '';
    const s = UI.stan, ma = M.maSprzetu(s, UI.ja, wym), piech = wym.typy.every(t => M.SPRZET[t].piechota);
    return `<div class="opis ${ma >= wym.ile ? 'zielony' : 'czerwony'}">wymaga: ${wym.ile}${piech ? ' tys.' : ' szt.'} – ${wym.typy.map(t => esc(M.nazwaSprzetu(s, t))).join(' / ')} <span class="wyciszony">(masz ${ma})</span></div>`;
  }
  // Małe okno zamówienia sprzętu, którego brakuje do działania albo operacji (wym = { typy, ile }); wroc = okno, do którego wraca
  function oknoZamowienia(wym, wroc) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), brakuje = Math.max(1, wym.ile - M.maSprzetu(s, ja, wym));
    const wKol = typ => zamowieniaDla(s, ja).reduce((a, { z }) => a + (z.typ === typ ? z.zostalo : 0), 0);
    const wiersze = wym.typy.map(typ => {
      const S = M.SPRZET[typ], tech = M.wymaganaTechnologia(typ), zna = M.znaTechnologie(s, ja, typ), wlasna = N.bud[S.fab] > 0 && zna;
      const sprz = S.piechota ? [] : M.sprzedawcy(s, ja, typ).sort((a, b) => M.cenaSprzetu(s, ja, typ, a) - M.cenaSprzetu(s, ja, typ, b));
      const zrodla = (wlasna ? [''] : []).concat(sprz);
      const opis = `<b>${esc(M.nazwaSprzetu(s, typ))}</b><div class="opis">masz ${S.piechota ? stanDzialu(N, 'wojsko', true) : M.ileSprzetu(N, typ)}${wKol(typ) ? ` · w produkcji ${wKol(typ)}` : ''}${tech ? ` · technologia wojska: ${esc(M.fmtTw(tech))}${zna ? '' : ' <span class="czerwony">(za mało – tylko import)</span>'}` : ''}</div>`;
      if (!zrodla.length) return `<tr><td>${opis}</td><td class="wyciszony">${S.piechota ? 'potrzebne koszary' : N.bud[S.fab] && !zna ? 'za niska technologia wojska, brak eksportera' : 'nie masz fabryki, brak eksportera'}</td></tr>`;
      return `<tr><td>${opis}</td><td><div class="kontrakt-form" data-zam="${typ}"><label>${S.piechota ? 'tys. żołnierzy' : 'sztuk'} <input type="number" min="1" step="1" value="${brakuje}" data-ile></label>
        <select data-od>${zrodla.map(x => `<option value="${x}">${x ? esc(narod(x).nazwa) : 'twoja fabryka'} – ${kasa(M.cenaSprzetu(s, ja, typ, x || null) * doplataN(N))}/szt.</option>`).join('')}</select>
        <button class="maly glowny" data-zamow-teraz>Zamów</button><div class="opis" data-koszt></div></div></td></tr>`;
    }).join('');
    const o = okno(`<h2>🛒 Zamów brakujący sprzęt</h2>
      <div class="szansa">Potrzeba razem: <b>${wym.ile}</b> ${wym.typy.every(t => M.SPRZET[t].piechota) ? 'tys.' : 'szt.'} (${wym.typy.map(t => esc(M.nazwaSprzetu(s, t))).join(' / ')}) · masz <b>${M.maSprzetu(s, ja, wym)}</b> · skarbiec ${ikona("skarb")} ${kasa(N.skarb)}</div>
      <table class="tabela"><tbody>${wiersze}</tbody></table>
      <div class="uwaga">Zamówienie płacisz od razu (pieniądze i surowce); sprzęt trafia do armii, gdy fabryka go zbuduje – zwykle w ciągu jednej–kilku tur.</div>
      <div class="stopka"><button id="zm-wroc">← Wróć</button></div>`, { klasa: 'srednie' });
    o.querySelectorAll('[data-zam]').forEach(f => {
      const typ = f.dataset.zam, S = M.SPRZET[typ], ile = f.querySelector('[data-ile]'), od = f.querySelector('[data-od]'), koszt = f.querySelector('[data-koszt]');
      const licz = () => { const q = Math.max(1, Math.floor(+ile.value || 1)), c = M.cenaSprzetu(s, ja, typ, od.value || null) * doplataN(N), prod = od.value || ja;
        koszt.textContent = `razem ${kasa(c * q)}${Object.entries(M.surowceZamowienia(typ, S.cena * q)).map(([x, w]) => ` · ${M.SUROWCE[x].nazwa.toLowerCase()} ${ilosc(x, w)}`).join('')} · gotowe za ~${M.czasProdukcji(s, prod, S.fab, S.cena * q)} ${tury(M.czasProdukcji(s, prod, S.fab, S.cena * q))}`; };
      ile.oninput = od.onchange = licz; licz();
      f.querySelector('[data-zamow-teraz]').onclick = () => {
        const w = wykonaj(Object.assign({ typ: 'zamow', sprzet: typ, ile: Math.max(1, Math.floor(+ile.value || 1)) }, od.value ? { od: od.value } : {}));
        if (w.ok) wroc(); else licz();
      };
    });
    o.querySelector('#zm-wroc').onclick = wroc;
  }

  // Działania wojenne przeciw państwu, z którym trwa wojna
  const wojna_ = cel => wojna(cel);
  function wojna(cel) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), C = narod(cel);
    if (!C.zyje || !M.wWojnie(s, ja, cel)) { dyplomacja(); return; }
    const po = M.postep(s, ja, cel), szansa = M.szansaAtaku(s, ja, cel), wyn = M.wynikWojny(s, ja, cel);
    const moja = M.silaNatarcia(s, ja, cel), jego = M.silaObrony(s, cel, ja);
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
        <div class="opis">${esc(M.POSTAWY[mojaPostawa].nazwa)}: ${esc(M.POSTAWY[mojaPostawa].opis)}.</div></div>
      <div>🧱 Fortyfikacje przy froncie: twoje ${fortyfikacje(ja)} · wroga ${fortyfikacje(cel)} <button class="maly" id="w-zbroj">Zbrojenia →</button> <span class="wyciszony">(postawa wroga: ${esc(M.POSTAWY[jegoPostawa].nazwa.toLowerCase())}; ostrzał artyleryjski burzy fortyfikacje)</span></div>
      ${wycz > 0 ? `<div class="zloty">Wyczerpanie natarcia: −${wycz}% siły – im głębiej na terenie wroga, tym trudniej iść dalej.</div>` : ''}
      ${(q => q.length ? `<div>🤝 Pomagają ci bez wojny (liczy się ${Math.round(M.ZASADY.pomocSojusznika.sila * 100)}% ich siły; najwyżej ${M.ZASADY.pomocSojusznika.max}): <b>${q.map(x => esc(narod(x).nazwa)).join(', ')}</b> <span class="wyciszony">– o kontyngent poproś przyciskiem 🆘 w Dyplomacji</span></div>` : '')(M.pomocnicy(s, ja, cel))}
      ${(q => q.length ? `<div>🤝 Wrogowi pomagają bez wojny: <b>${q.map(x => esc(narod(x).nazwa)).join(', ')}</b></div>` : '')(M.pomocnicy(s, cel, ja))}
      ${sojMoi > 0 || sojJego > 0 ? `<div>🤝 Sojusznicy na tym froncie (liczy się ${Math.round(M.ZASADY.wojna.sojusznik * 100)}% siły walczących i ${Math.round(M.ZASADY.pomocSojusznika.sila * 100)}% pomagających): twoi <b>+${M.silaPkt(sojMoi)} pkt</b> · wroga ${zna ? `<b>+${M.silaPkt(sojJego)} pkt</b>` : sojJego > 0 ? '<b>są</b>' : '<b>brak</b>'}</div>` : ''}
      <div>Na koniec tury front ruszy sam ${zna ? `o około <b class="${samo > 0 ? 'zielony' : samo < 0 ? 'czerwony' : ''}">${samo > 0 ? '+' : ''}${samo}</b>` : `<b class="${samo > 0 ? 'zielony' : samo < 0 ? 'czerwony' : ''}">${samo > 0 ? 'raczej na twoją korzyść' : samo < 0 ? 'raczej na korzyść wroga' : 'raczej w miejscu'}</b>`} <span class="wyciszony">(bez twoich rozkazów; zależy od sił, postaw i fortyfikacji obu stron)</span></div>`;
    const czekaPokoj = s.propozycje.some(p => p.od === ja && p.do === cel && p.typ === 'pokoj');
    // co odpowie komputer na pokój bez warunków i na żądanie zależności (jego decyzja nie zależy od losu)
    const zapowiedz = satelita => {
      if (C.gracz !== 'ai' || !window.MocarstwaAI) return '<span class="wyciszony">odpowie w swojej turze</span>';
      const odp = window.MocarstwaAI.ocenPropozycje(s, Object.assign({ typ: 'pokoj', od: ja, do: cel }, satelita ? { satelita } : {}));
      return odp === true || (odp && odp.zgoda) ? '<span class="zielony">zgodzi się</span>' : `<span class="czerwony">odmówi${odp && odp.powod ? ' – ' + esc(odp.powod) : ''}</span>`;
    };
    const wiersze = Object.entries(M.ATAKI).map(([r, A]) => {
      const k = M.kosztAtaku(s, ja, r), uzyte = N.ataki.includes(r + ':' + cel);
      const pr = A.front ? M.prognozaAtaku(s, ja, cel, r) : null;
      const brak = M.brakSprzetu(s, ja, A.wym);
      const zakaz = A.lad && !M.frontLadowy(s, ja, cel) ? 'brak granicy lądowej' : r === 'kontratak' && po >= 0 ? 'tylko gdy przegrywasz' : brak ? 'brak sprzętu' : '';
      const nie = uzyte || !!zakaz || N.skarb < k.pieniadze || Object.entries(k.sur).some(([x, q]) => N.sur[x] < q);
      const dobrze = zakaz ? false : r === 'ofensywa' ? moja >= jego : pr ? (r === 'pancerne' ? pr.szansa >= 0.5 : pr.ruch > 0) : szansa >= 0.5;
      const info = zakaz || (!zna ? (dobrze ? 'sztab: warto' : 'sztab: ryzykowne') : r === 'ofensywa' ? `przewaga ×${(moja / jego).toFixed(2)}` : pr ? (r === 'pancerne' ? `szansa ${Math.round(pr.szansa * 100)}%` : `front ok. ${pr.ruch > 0 ? '+' : ''}${pr.ruch}`) : `szansa ${Math.round(szansa * 100)}%`);
      return `<tr><td><div class="nazwa-dane">${A.ikona} <b>${esc(A.nazwa)}</b>${przyciskDanych('atak:' + r + ':' + cel)}</div>${wymaganiaHtml(A.wym)}</td><td>${kosztHtml(k, N)}</td>
        <td style="white-space:nowrap" class="${dobrze ? 'zielony' : 'czerwony'}">${info}</td>
        <td class="akcje"><button class="maly wojna" data-rozkaz="${r}" ${nie ? 'disabled' : ''}>${uzyte ? 'już w tej turze' : 'Wydaj rozkaz'}</button>${brak ? `<button class="maly glowny" data-zamow-wym="${r}" title="Zamów brakujący sprzęt">🛒 Zamów</button>` : ''}</td></tr>`;
    }).join('');
    const o = okno(`<h2>${ikona("wojsko")} Wojna: ${kropka(N.kolor)}${esc(N.nazwa)} – ${kropka(C.kolor)}${esc(C.nazwa)}</h2>
      <div class="szansa">
        <div class="bilans-frontu"><span>−100</span><div class="skala-frontu" style="--postep:${Math.max(0, Math.min(100, 50 + po / 2))}%"></div><span>+100</span></div>
        Front: <b class="${po > 0 ? 'zielony' : po < 0 ? 'czerwony' : ''}">${po > 0 ? '+' : ''}${Math.round(po)}/100</b>
        <span class="wyciszony">(${M.styk(s, ja, cel) ? 'przy +100 zdobywasz terytorium wroga, a front wraca do 0 i walka toczy się o następne; przy −100 tracisz własne' : 'przy +100 wróg kapituluje i wojna się kończy; przy −100 kapitulujesz ty'})</span>
        · zajęte terytoria: <b class="zielony">${wyn.zajete}</b> · stracone: <b class="czerwony">${wyn.stracone}</b> · ${wyn.tury}. tura wojny<br>
        ${wyn.sporne ? `<span class="${po > 0 ? 'zielony' : 'czerwony'}">Okupacja: ${po > 0 ? 'zajmujesz' : esc(C.nazwa) + ' zajmuje'} ${Math.round(Math.abs(po))}% terytorium „${esc(M.nazwaT(s, wyn.sporne))}” – ${po > 0 ? 'wróg traci' : 'tracisz'} już tę część dochodów z niego.</span><br>` : ''}
        <b>Front ${M.rodzajFrontu(s, ja, cel) === 'lad' ? 'lądowy' : 'morski'}</b> <span class="wyciszony">(liczą się: ${wagiFrontu(M.rodzajFrontu(s, ja, cel))})</span><br>
        ${zna ? `Twoja siła w natarciu: <b>${M.silaPkt(moja)} pkt</b> · siła wroga w obronie: <b>${M.silaPkt(jego)} pkt</b>${zTury(rw && !M.widziWszystko(s, ja, cel) ? rw : null)}<br>
        <span class="wyciszony">Siła rodzajów wojsk (bez mnożników) – ty / wróg:</span> ${M.WOJSKA.map(k => `${ikona(k)} ${M.silaPkt(M.mocRodzaju(s, ja, k) / M.ZASADY.zbrojenia.norma)} / ${M.silaPkt(M.mocRodzaju(s, cel, k) / M.ZASADY.zbrojenia.norma)}`).join(' · ')}` : `Twoja siła w natarciu: <b>${M.silaPkt(moja)} pkt</b> · ${ocena}`}
        ${M.styk(s, ja, cel) ? '' : `<br><span class="zloty">Nie macie wspólnej granicy, więc nie ma terytorium do zajęcia. Kto doprowadzi front do 100, wygrywa wojnę: pokonany płaci kontrybucję (${Math.round(M.ZASADY.wojna.kontrybucja * 100)}% skarbca) i zostaje państwem satelickim zwycięzcy.</span>`}
        ${N.zaop ? '' : '<br><span class="czerwony">Twoje wojsko nie ma zaopatrzenia – walczy z połową siły.</span>'}
        ${pozycyjna}</div>
      <table class="tabela"><thead><tr><th>Działanie</th><th>Koszt</th><th>Ocena</th><th></th></tr></thead><tbody>${wiersze}</tbody></table>
      <div class="uwaga">Każde działanie można wydać raz na turę przeciw jednemu wrogowi. Niezależnie od tego front przesuwa się sam na koniec każdej tury. Mobilizacja (🏪 Sklep → Sprzęt wojskowy → Koszary) dodaje siły w tej turze – tym więcej, im lepsza kolej (teraz ×${M.liczba(M.premiaMobilizacji(N), 2)}).</div>
      ${miastaWojnyHtml(cel)}
      <div class="szansa"><b>🕊 Traktat pokojowy</b> <span class="wyciszony">– granice zostają jak na froncie. Zapis o zależności robi z pokonanego <b>państwo satelickie</b>: oddaje patronowi ${Math.round(M.ZASADY.satelita.trybut * 100)}% podatków, wychodzi z sojuszy i nie wypowiada wojen; patron i satelita bronią się nawzajem. Komputer zgodzi się na zależność dopiero po klęskach (front około −50, utrata terytorium albo wyraźnie słabsze wojsko).</span>
        ${czekaPokoj ? '<div class="wyciszony" style="margin-top:8px">Twoja propozycja czeka na odpowiedź.</div>' : ''}
        <div class="warunki-pokoju">
          <div><button class="maly" data-pokoj="" ${czekaPokoj ? 'disabled' : ''}>🕊 Pokój bez warunków</button><span>Nikt nikomu nie podlega. ${esc(C.nazwa)}: ${zapowiedz(null)}</span></div>
          <div><button class="maly glowny" data-pokoj="satelita" ${czekaPokoj ? 'disabled' : ''}>⛓ ${esc(C.nazwa)} podporządkowuje się tobie</button><span><b>Ty jesteś patronem</b>, a ${esc(C.nazwa)} – twoim państwem satelickim (płaci ci trybut). ${esc(C.nazwa)}: ${zapowiedz(cel)}</span></div>
          <div><button class="maly wojna" data-pokoj="poddanie" ${czekaPokoj ? 'disabled' : ''}>🏳 Kapitulacja: to TY się poddajesz</button><span class="czerwony"><b>${esc(N.nazwa)} zostaje państwem satelickim</b>, a patronem jest ${esc(C.nazwa)}: płacisz trybut, tracisz sojusze, nie wypowiadasz wojen.</span></div>
        </div></div>
      <div class="stopka"><button id="w-spec">🎖️ Operacje specjalne</button><button id="w-wroc">← Dyplomacja</button></div>`, { klasa: 'szerokie' });
    o.querySelector('#w-spec').onclick = () => wojska(cel);
    obsluzMiasta(o, () => wojna(cel));
    o.querySelector('#w-zbroj').onclick = () => sklep('zbrojenia');
    o.querySelectorAll('[data-rozkaz]').forEach(b => b.onclick = () => { wykonaj({ typ: 'atak', rodzaj: b.dataset.rozkaz, cel }); wojna(cel); });
    o.querySelectorAll('[data-zamow-wym]').forEach(b => b.onclick = () => oknoZamowienia(M.ATAKI[b.dataset.zamowWym].wym, () => wojna(cel)));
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
        <div class="rw-nazwa">${ikona(k)} ${esc(M.RODZAJE_WOJSK[k].nazwa)}</div>
        <div class="rw-stan">${M.silaPkt(M.silaRodzaju(s, ja, k))} pkt</div>
        <div class="opis">${k === 'wojsko' ? stanDzialu(N, 'wojsko') + (lista.length ? ' · ' : '') : ''}${lista.length ? lista.slice(0, 6).map(([t, q]) => `${q}× ${esc(M.nazwaSprzetu(s, t))}`).join(', ') + (lista.length > 6 ? ` (+${lista.length - 6} ${lista.length - 6 === 1 ? 'typ' : lista.length - 6 < 5 ? 'typy' : 'typów'})` : '') : k === 'wojsko' ? '' : '<span class="wyciszony">brak sprzętu</span>'}</div>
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
    const wiersze = Object.entries(M.SPECJALNE).map(([r, S]) => {
      const k = M.kosztSpecjalnej(s, ja, r), szansa = S.szlak ? M.szansaNaSzlaku(s, ja, szlakWojsk, r) : M.szansaSpecjalnej(s, ja, S.cel ? celWojsk : null, r);
      const brak = M.brakSprzetu(s, ja, M.wymOperacji(s, ja, S)) || M.brakSprzetu(s, ja, S.wym2);
      const powod = S.szlak && !brak && !N.spec.includes(S.rodzaj) && (r === 'kaperstwo' ? !lupSzlaku : M.blokadaSzlaku(s, szlakWojsk)) ? (r === 'kaperstwo' ? 'brak obcych transportów' : 'szlak już zablokowany')
        : brak ? 'brak sprzętu' : N.spec.includes(S.rodzaj) ? 'już w tej turze' : S.wojna && !wojna ? 'tylko w czasie wojny'
        : r === 'misja' && wojna ? 'nie dla wroga' : r === 'konwoj' && !C.dostawy.length ? 'nic do niego nie płynie' : r === 'most' && !N.dostawy.length ? 'brak dostaw w drodze'
        : r === 'blokada' && M.zd(s, celWojsk).bezBlokad ? 'odporny na blokady' : S.sojusznik && !M.wSojuszu(s, ja, celWojsk) ? 'tylko z sojusznikiem' : r === 'zrzut' && !okrazone.length ? 'brak okrążonych miast' : r === 'spadochron' && wojna && !przyFroncie.length ? 'brak miast przy froncie' : N.skarb < k.pieniadze || Object.entries(k.sur).some(([x, q]) => N.sur[x] < q) ? 'nie stać cię' : '';
      return `<tr data-wiersz-s="${r}"><td>${ikona(S.rodzaj)}</td><td>${S.ikona} <b>${esc(S.nazwa)}</b>${S.szlak ? ` <span class="znacznik">szlak: ${esc(M.SZLAKI[szlakWojsk].nazwa)}</span>` : ''}${r === 'blokadaSzlaku' ? ` <span class="znacznik wojna">relacje −${M.ZASADY.szlaki.relacje} z ${celeSzlaku.length} państwami</span>` : S.wrogie >= 20 && !(wojna && !S.szlak) ? ` <span class="znacznik wojna">relacje −${S.wrogie}</span>` : ''}${przyciskDanych('specjalna:' + r + ':' + celWojsk)}${S.alt ? S.alt.map(wymaganiaHtml).join('<div class="opis">albo</div>') : wymaganiaHtml(S.wym)}${wymaganiaHtml(S.wym2)}${wyborSpecjalnej(r, celWojsk)}</td>
        <td>${kosztHtml(k, N)}</td><td style="white-space:nowrap" class="${szansa >= 0.5 ? 'zielony' : 'czerwony'}">${S.pewna ? 'pewne' : Math.round(szansa * 100) + '%'}</td>
        <td class="akcje"><button class="maly ${S.wrogie >= 20 || S.wojna ? 'wojna' : ''}" data-spec="${r}" ${powod ? 'disabled' : ''}>${powod || 'Wykonaj'}</button>${brak ? `<button class="maly glowny" data-zamow-wym="${r}" title="Zamów brakujący sprzęt">🛒 Zamów</button>` : ''}</td></tr>`;
    }).join('');
    const o = okno(`<h2>${ikona("wojsko")} Wojsko <span class="wyciszony" style="font-size:14px;font-weight:400">· ${esc(N.nazwa)} · siła ogólna ${M.silaPkt(M.silaWojska(s, ja))} pkt</span></h2>
      <div class="rodzaje-wojsk">${karty}</div>
      <div class="szansa ochrona"><b>🛡️ Ochrona prewencyjna</b> <span class="wyciszony">– odpiera jeden dowolny atak przez ${R.tury} tury</span> <span class="info-i" title="Tarcza wykupiona zawczasu odpiera jeden dowolny atak na twoje państwo: operację tajną, operację specjalną wojsk albo działanie wojenne (ofensywę, nalot, rakiety). Napastnik płaci i ponosi straty, a ty dowiadujesz się, kto to był. Tarcza działa ${R.tury} tury; inne państwa jej nie widzą (chyba że zrobią zwiad lotniczy).">ⓘ</span><br>
        Masz: <b>${tarcze.length ? tarcze.map(d => `🛡️ <small class="wyciszony">jeszcze ${d - s.runda + 1} ${tury(d - s.runda + 1)}</small>`).join(' ') : 'brak'}</b>
        <button class="maly" id="ws-ochrona" ${tarcze.length >= R.max || N.skarb < M.kosztOchrony(s, ja) ? 'disabled' : ''}>${tarcze.length >= R.max ? `najwyżej ${R.max} naraz` : `Wykup tarczę za ${kasa(M.kosztOchrony(s, ja))}`}</button>
        ${N.napad && s.runda - N.napad <= 2 ? '<span class="czerwony">· niedawno byłeś celem ataku</span>' : ''}</div>
      <div class="rzad" style="margin:12px 0 6px"><b>Operacje specjalne</b> <span class="wyciszony">przeciw / dla:</span>
        <select id="ws-cel">${opcjeNarodow(ja, celWojsk)}</select>
        <span class="wyciszony">${wojna ? '<span class="czerwony">⚔ trwa wojna</span>' : 'relacje ' + M.relacja(s, ja, celWojsk)}${M.blokadaMorska(s, celWojsk) ? ' · ⛔ porty pod blokadą' : ''}</span></div>
      <div class="rzad" style="margin:0 0 6px"><span class="wyciszony">${sym(M.ZNAKI.szlak, 16)} Szlak morski (blokada szlaku, przejmowanie statków):</span>
        <select id="ws-szlak">${Object.entries(M.SZLAKI).map(([id, S]) => `<option value="${id}" ${id === szlakWojsk ? 'selected' : ''}>${esc(S.nazwa)}${id === M.szlakNarodu(s, ja) ? ' (twój)' : ''}${M.blokadaSzlaku(s, id) ? ' – zablokowany' : ''}</option>`).join('')}</select>
        <span class="wyciszony">dotyczy ${celeSzlaku.length} państw${celeSzlaku.filter(x => (M.scen(s).grywalne || []).includes(x)).length ? ' (' + celeSzlaku.filter(x => (M.scen(s).grywalne || []).includes(x)).map(x => esc(narod(x).nazwa)).join(', ') + ')' : ''} · ${lupSzlaku ? `najcenniejszy transport: ${surowiec(lupSzlaku.d.s)} ${ilosc(lupSzlaku.d.s, lupSzlaku.d.ile)} (${esc(narod(lupSzlaku.kto).nazwa)})` : 'brak obcych transportów'}</span></div>
      <table class="tabela"><thead><tr><th></th><th>Operacja</th><th>Koszt</th><th>Szansa</th><th></th></tr></thead><tbody>${wiersze}</tbody></table>
      <div class="uwaga">Każdy rodzaj wojsk może wykonać jedną operację specjalną na turę. Szansa zależy od przewagi w tym rodzaju wojsk nad celem (i trochę od technologii); nieudana operacja to straty własne. Operacje przeciw innemu państwu są jawne i psują relacje – mogą skończyć się wojną. Każda operacja wymaga konkretnego sprzętu; nieudana kosztuje część użytego sprzętu. Żołnierzy i sprzęt zamawiasz w 🏪 Sklep → Sprzęt wojskowy.${wojna ? '' : ' Ofensywa, naloty i uderzenia rakietowe są dostępne w czasie wojny (okno wojny).'}</div>
      <div class="stopka">${wojna ? '<button id="ws-wojna">⚔ Działania wojenne</button>' : ''}<button id="ws-sklep">🏪 Sprzęt wojskowy</button><button data-zamknij>Zamknij</button></div>`, { klasa: 'szerokie' });
    o.querySelector('#ws-cel').onchange = e => wojska(e.target.value);
    o.querySelector('#ws-szlak').onchange = e => wojska(null, e.target.value);
    o.querySelectorAll('[data-spec]').forEach(b => b.onclick = () => {
      const a = { typ: 'specjalna', rodzaj: b.dataset.spec, cel: celWojsk, szlak: szlakWojsk }, w = o.querySelector(`[data-wiersz-s="${b.dataset.spec}"]`);
      if (w) w.querySelectorAll('[data-p]').forEach(x => { if (x.value) a[x.dataset.p] = x.dataset.p === 'obiekt' ? JSON.parse(x.value) : x.value; });
      if (a.obiekt) { delete a.miasto; delete a.bud; }
      wykonaj(a); wojska();
    });
    o.querySelectorAll('[data-zamow-wym]').forEach(b => b.onclick = () => { const S = M.SPECJALNE[b.dataset.zamowWym], w1 = M.wymOperacji(UI.stan, UI.ja, S); oknoZamowienia(M.brakSprzetu(UI.stan, UI.ja, w1) || !S.wym2 ? w1 : S.wym2, () => wojska()); });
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
      <p class="wyciszony">Bezzwrotna pomoc poprawia relacje (im większa wobec jego gospodarki, tym bardziej). Masz ${ikona("skarb")} ${kasa(N.skarb)}.</p>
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
    const s = UI.stan, ja = UI.ja, N = narod(ja), C = narod(cel), R = M.ZASADY;
    const strona = (p, kto, K, drugi) => {
      // cudzy skarb i zapasy znasz tylko ze zwiadu gospodarki (≈); bez raportu lista wszystkich surowców
      const jaw = kto === ja || M.widziWszystko(s, ja, kto), Rg = jaw ? null : M.raport(s, ja, kto, 'gospodarka');
      const sur = Object.keys(M.SUROWCE).filter(x => jaw ? K.sur[x] > 0 : !Rg || !Rg.d.sur || Rg.d.sur[x] > 0);
      const ma = x => jaw ? ilosc(x, K.sur[x]) : Rg && Rg.d.sur ? '≈' + ilosc(x, Rg.d.sur[x] || 0) : '?';
      const skarb = jaw ? kasa(K.skarb) : Rg ? '≈' + kasa(Rg.d.skarb) : '? <span title="Zwiad gospodarki w panelu państwa">(bez zwiadu)</span>';
      const cies = M.ciesninyNarodu(s, kto);
      // kontrakt: dostawca = ta strona, kupiec = druga (kupuje tylko mocarstwo); zwykłe państwo sprzedaje ze złóż
      const zloza = M.mocarstwo(s, kto) ? Object.keys(M.SUROWCE) : Object.keys(M.zlozaNarodu(s, kto));
      const kontrakt = !M.mocarstwo(s, drugi) ? '' : zloza.length ? `<label>📦 Kontrakt <select id="n-${p}-ks"><option value="">–</option>${zloza.map(x => `<option value="${x}" ${zKontraktem && p === 'c' && x === zloza[0] ? 'selected' : ''}>${esc(M.SUROWCE[x].nazwa)}</option>`).join('')}</select>
          <input type="number" id="n-${p}-kile" min="0" value="0"> <span id="n-${p}-kjedn"></span> na turę przez <select id="n-${p}-kt">${Object.keys(R.kontrakty.czas).map(x => `<option value="${x}">${x} tur</option>`).join('')}</select></label>
          <div class="opis">${esc(K.nazwa)} dostarcza co turę, ${esc(narod(drugi).nazwa)} płaci cenę kontraktu (${p === 'd' ? 'twoja placówka i relacje obniżają cenę dla niego' : 'twoja placówka i relacje obniżają cenę'}).</div>` : `<div class="wyciszony" style="font-size:12px">${esc(K.nazwa)} nie ma surowców na kontrakt.</div>`;
      return `<div class="strona"><h3>${p === 'd' ? 'Daję' : 'Chcę'} <small class="wyciszony">(${esc(K.nazwa)}: ${ikona("skarb")} ${skarb})</small></h3>
        <label>${ikona("skarb")} Pieniądze <input type="number" id="n-${p}-pien" min="0" step="10" value="0"> mln $</label>
        <label>Surowiec <select id="n-${p}-sur"><option value="">–</option>${sur.map(x => `<option value="${x}">${esc(M.SUROWCE[x].nazwa)} (ma ${ma(x)})</option>`).join('')}</select>
          <input type="number" id="n-${p}-ile" min="0" value="0"> <span id="n-${p}-jedn"></span></label>
        <label class="pole"><input type="checkbox" id="n-${p}-przyw"> 📜 Przywileje handlowe <small class="wyciszony">– ${Math.round(R.przywilejProcent * 100)}% podatków państwa ${esc(K.nazwa)} trafia do drugiej strony przez ${R.przywilejTury} tur</small></label>
        ${cies.length ? `<label>⛔ Blokada <select id="n-${p}-cies"><option value="">–</option>${cies.map(c => `<option value="${c}">${esc(M.CIESNINY[c].nazwa)}</option>`).join('')}</select></label>
          <label>wobec <select id="n-${p}-cel">${opcjeNarodow(kto)}</select> <small class="wyciszony">na ${R.blokadaTury} tur</small></label>` : `<div class="wyciszony" style="font-size:12px">${esc(K.nazwa)} nie kontroluje żadnej cieśniny.</div>`}
        <label>⛔ Embargo na <select id="n-${p}-emb"><option value="">–</option>${zywi(kto).filter(x => x !== drugi).map(x => `<option value="${x}">${esc(narod(x).nazwa)}</option>`).join('')}</select> <small class="wyciszony">${esc(K.nazwa)} nie handluje z nim przez ${R.embargo.tury} tur</small></label>
        ${kontrakt}
      </div>`;
    };
    const mozeUmowa = !M.maUmowe(s, ja, cel) && M.wolneUmowy(s, ja) > 0 && M.wolneUmowy(s, cel) > 0;
    const mozeSojusz = !M.wSojuszu(s, ja, cel);
    const o = okno(`<h2>${ikona("stabilnosc")} Negocjacje: ${kropka(N.kolor)}${esc(N.nazwa)} ↔ ${kropka(C.kolor)}${esc(C.nazwa)}</h2>
      <div class="wyciszony" style="font-size:13px">Relacje: ${M.relacja(s, ja, cel)} · twoja dyplomacja: ${M.fmtDzial('dyplomacja', N.d.dyplomacja)}, jego: ${M.widziWszystko(s, ja, cel) ? M.fmtDzial('dyplomacja', C.d.dyplomacja) : (R => R ? '≈' + M.liczba(R.d.placowki, 1) + esc(M.DZIALY.dyplomacja.jedn.po) : '?')(M.raport(s, ja, cel, 'dyplomacja'))}. Im lepsze relacje i silniejsza dyplomacja, tym mniej trzeba dopłacić.</div>
      <div class="dwie">${strona('d', ja, N, cel)}${strona('c', cel, C, ja)}</div>
      <label class="pole"><input type="checkbox" id="n-umowa" ${mozeUmowa ? '' : 'disabled'}> 🤝 Dodaj umowę handlową <small class="wyciszony">– obie strony +${Math.round(R.podatkiUmowa * 100)}% podatków${mozeUmowa ? '' : M.maUmowe(s, ja, cel) ? ' (już obowiązuje)' : ' (któraś strona nie ma wolnego miejsca)'}</small></label>
      <label class="pole"><input type="checkbox" id="n-sojusz" ${mozeSojusz ? '' : 'disabled'} ${zSojuszem && mozeSojusz ? 'checked' : ''}> 🛡️ Zawrzyj sojusz <small class="wyciszony">– ${mozeSojusz ? (M.relacja(s, ja, cel) >= 40 - 2 * N.d.dyplomacja ? 'relacje są dość dobre, powinien się zgodzić bez dopłaty' : 'relacje są za słabe – przekonaj go zapłatą: pieniędzmi, surowcami albo przywilejami handlowymi (stały dochód z twoich podatków)') : 'już jesteście w sojuszu'}. Możesz też zażądać zapłaty za swój sojusz.</small></label>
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
      return lista;
    };
    o.querySelector('#n-wroc').onclick = () => dyplomacja();
    o.querySelector('#n-wyslij').onclick = () => {
      const w = wykonaj({ typ: 'oferta', cel, daje: zbierz('d'), chce: zbierz('c'), umowa: o.querySelector('#n-umowa').checked, sojusz: o.querySelector('#n-sojusz').checked });
      if (w.ok && w.zgoda !== false) dyplomacja();
    };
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
    const o = okno(`<h2>${ikona("flota")} Cieśniny i blokady</h2>
      <table class="tabela"><thead><tr><th>Cieśnina · surowce</th><th>Kontroluje</th><th>Zamknięta dla</th><th></th></tr></thead><tbody>${wiersze}</tbody></table>
      <div class="uwaga">Państwo objęte blokadą płaci za zamówienia tych surowców +${Math.round((M.ZASADY.blokadaCena - 1) * 100)}% i czeka na nie o 1 turę dłużej. Blokada psuje relacje z zablokowanym (−30). Cudzą cieśninę zamkniesz przez negocjacje: zaproponuj coś jej właścicielowi w zamian za blokadę.</div>
      <div class="stopka"><button id="c-wroc">← Dyplomacja</button></div>`, { klasa: 'szerokie' });
    o.querySelectorAll('[data-blokuj]').forEach(b => b.onclick = () => { wykonaj({ typ: 'blokuj', c: b.dataset.blokuj, cel: o.querySelector(`[data-cel="${b.dataset.blokuj}"]`).value }); ciesniny(); });
    o.querySelectorAll('[data-odblokuj]').forEach(b => b.onclick = () => { const [c, cel] = b.dataset.odblokuj.split(':'); wykonaj({ typ: 'odblokuj', c, cel }); ciesniny(); });
    o.querySelector('#c-wroc').onclick = () => dyplomacja();
  }

  function ranking(powrot) {
    const s = UI.stan, dz = Object.entries(M.DZIALY);
    // pierwsza czterdziestka, a pod nią gracze, którzy się w niej nie zmieścili (ze swoim prawdziwym miejscem)
    // potęga i działy innych tylko z raportów zwiadu; kolejność według punktów zadań, potem znanej potęgi (bez zdradzania ukrytej)
    const r = M.ranking(s).map(x => Object.assign({ jawne: M.widziWszystko(s, UI.ja, x.id), pot: potegaDla(x.id) }, x))
      .sort((a, b) => (b.zadania || 0) - (a.zadania || 0) || (b.zadania !== null) - (a.zadania !== null) || (b.pot ? b.pot.v : -1e9) - (a.pot ? a.pot.v : -1e9) || a.nazwa.localeCompare(b.nazwa, 'pl'))
      .map((x, i) => Object.assign({ nr: i + 1 }, x)).filter(x => x.nr <= 40 || x.gracz === 'czlowiek');
    const komorka = (x, k) => {
      if (x.jawne) return `<td class="${zlyStan(k, x.d[k]) ? 'czerwony' : ''}" style="white-space:nowrap">${stanDzialu(narod(x.id), k, true)}</td>`;
      const z = DZIALY_Z_RAPORTU[k], R = z && M.raport(s, UI.ja, x.id, z[0]), v = R && R.d[z[1]];
      return `<td style="white-space:nowrap">${R && v !== undefined ? `<span title="Raport z tury ${R.r}">≈${M.liczba(v, 1)}${esc(M.DZIALY[k].jedn.po)}</span>` : '<span class="wyciszony">?</span>'}</td>`;
    };
    const o = okno(`<h2>${ikona("ranking")} Ranking – ${M.data(s)}</h2>
      <table class="tabela"><thead><tr><th>#</th><th>Państwo</th><th title="Punkty za zadania">🎯 Zadania</th><th>⭐ Potęga</th>${dz.map(([k, D]) => `<th title="${esc(D.nazwa)}">${ikona(k)}</th>`).join('')}<th>Ziemie</th></tr></thead><tbody>
      ${r.map(x => `<tr ${x.id === UI.ja ? 'style="outline:1px solid var(--zloty)"' : ''}><td>${x.nr}</td><td>${kropka(x.kolor)}${esc(x.nazwa)} ${x.gracz === 'czlowiek' ? '<span class="znacznik ja">gracz</span>' : ''}</td>
        <td>${x.zadania === null ? '<span class="wyciszony">–</span>' : `<b class="zloty">${x.zadania}</b><small class="wyciszony">/${M.ZASADY.zadania.cel}</small>`}</td><td>${x.jawne ? `<b>${x.potega}</b>` : x.pot ? `<span title="Raport z tury ${x.pot.R.r}">≈${x.pot.v}</span>` : '<span class="wyciszony">?</span>'}</td>${dz.map(([k]) => komorka(x, k)).join('')}<td>${Math.round(x.ziemie * 100)}%</td></tr>`).join('')}
      </tbody></table>
      <div class="uwaga">Punkty potęgi: +1 za każdy krok rozwoju działu (np. +50 tys. żołnierzy albo +10 mld $ PKB), −1 za każdy krok korupcji i obcych wpływów, 10 za komplet własnych ziem, +1 za duży budynek i +0,5 za mały (razem najwyżej ${M.ZASADY.potegaBudynkiMax}), +2 za umowę handlową. O zwycięstwie decydują zadania (🎯): wygrywa, kto pierwszy zbierze ${M.ZASADY.zadania.cel} punktów; zadania mają tylko mocarstwa, reszta świata jest tłem. Kolumny działów: żołnierze, okręty, samoloty, agenci, funkcjonariusze, PKB, placówki, naukowcy, poparcie, korupcja, obce wpływy. Potęgę i działy innych państw znasz tylko z raportów zwiadu (≈, mogą się mylić o 10–20%); „?” – brak raportu. Kolejność: punkty zadań, mocarstwa przed resztą, potem znana potęga, a bez raportu – alfabetycznie.</div>
      ${powrot ? '<div class="stopka"><button id="rk-wroc">← Wróć</button></div>' : ''}`, { klasa: 'szerokie' });
    if (powrot) o.querySelector('#rk-wroc').onclick = powrot;
  }

  function menuGry() {
    const o = okno(`<h2>${ikona("menu")} Menu</h2>
      <div class="przyciski" style="display:flex;flex-direction:column;gap:8px">
        <button id="g-plik">💾 Zapisz grę do pliku</button>
        <button id="g-wczytaj">📂 Wczytaj grę z pliku</button>
        <button id="g-zasady">❓ Jak grać?</button>
        <button id="g-nowa">Zapisz i wyjdź do menu</button>
        <button class="wojna" id="g-bez">🚪 Zamknij bez zapisywania (porzuć partię)</button>
      </div>
      <div class="uwaga">Gra zapisuje się sama po każdej turze w tej przeglądarce. Plik to kopia zapasowa albo przeniesienie gry na inny komputer.</div>`, { klasa: 'waskie' });
    o.querySelector('#g-plik').onclick = () => { zapiszDoPliku(); zamknijOkno(); };
    o.querySelector('#g-wczytaj').onclick = wczytajZPliku;
    o.querySelector('#g-zasady').onclick = () => zasady();
    o.querySelector('#g-nowa').onclick = () => pytaj('Wyjść do menu?\n\nGra zostanie zapisana i można ją kontynuować.', { tak: 'Wyjdź do menu', ikona: '🏠' }).then(ok => { if (ok) { zapiszLokalnie(); menuStart(); } });
    // bez zapisywania: cała partia przepada – zapis automatyczny jest usuwany
    o.querySelector('#g-bez').onclick = () => pytaj('Porzucić tę partię?\n\nZapis zostanie usunięty i nie będzie można jej kontynuować.', { tak: 'Porzuć partię', grozne: true, ikona: '🗑️' }).then(ok => { if (ok) { localStorage.removeItem(KLUCZ_ZAPISU); menuStart(); } });
  }

  function zasady(powrot) {
    const R = M.ZASADY;
    const o = okno(`<h2>❓ Jak grać</h2>
      <div style="font-size:14px">
      <p><b>Cel:</b> jako pierwszy wykonać zadania warte razem ${R.zadania.cel} punktów (🎯) albo – przy kilku graczach – przetrwać jako ostatni. Każde mocarstwo dostaje na początku dwa zadania główne po 30 punktów i ${R.zadania.male} małych po około 10. Zadania są trudne (np. 10 nowych firm, kilka ambasad, przejęcie państw) i wymagają wojska: każde zadanie główne obejmuje udane operacje bojowe (rajdy, blokady, przechwycenia, naloty, desant, działania wojenne), a co najmniej ${R.zadania.wojskowe} małe zadania są wojskowe. Małe zadanie można wymienić na inne za pieniądze – pierwsza wymiana kosztuje ${kasa(R.zadania.wymiana)}, każda następna o ${Math.round((R.zadania.wzrost - 1) * 100)}% więcej. Jedna tura = jeden kwartał.</p>
      <p><b>Start:</b> wszystkie państwa zaczynają równo: 250 tys. żołnierzy (bez czołgów, samolotów i okrętów – sprzęt trzeba zamówić), 500 agentów, 1000 funkcjonariuszy kontrwywiadu, ${R.gospodarka.firmy} firm i ${R.gospodarka.warsztaty} warsztaty (PKB około ${Math.round(M.BUDYNKI.firma.pkb * R.gospodarka.firmy + M.BUDYNKI.warsztat.pkb * R.gospodarka.warsztaty)} mld $), 50 placówek dyplomatycznych, 50 tys. naukowców, 50% poparcia, bez afer i obcych siatek. Państwa, którymi można grać, mają do tego dwa stałe bonusy i jedną zdolność specjalną (widać je przy wyborze państwa i w panelu po lewej). Przed grą wybierasz jedną z pięciu <b>zakrytych kart</b>: dwie mają same plusy, trzy są mieszane; po wyborze odsłaniają się wszystkie. Plus w gospodarce to dodatkowe firmy na start (${R.gospodarka.firmyZaKrok} na krok), minus – mniej firm. Poziom trudności (wybierany przy państwach) decyduje, jak agresywny jest komputer.</p>
      <p><b>Tura:</b></p>
      <ul>
        <li><b>Podatki</b> wpływają same – to około 1% PKB na turę; korupcja i obce wpływy je zmniejszają. Wszystkie ceny są w milionach dolarów.</li>
        <li><b>🏭 Gospodarka to budynki:</b> PKB to suma tego, co dają firmy (${M.BUDYNKI.firma.pkb} mld $ przy pełnej wartości), warsztaty i fabryki – i nic więcej. Chcesz bogatszego państwa: buduj i rozbudowuj firmy. Utracona ziemia zabiera PKB razem z budynkami, a budynki na zajętej ziemi wroga pracują dla ciebie.</li>
        <li><b>Działy rosną same z siebie, nie za pieniądze:</b> wywiad – akademie wywiadu, szkoły kontrwywiadu i ośrodki wywiadu; technologia – uczelnie, centra badawcze i 🔬 naukowcy sprowadzeni z zagranicy (Dyplomacja; tam ich ubywa, relacje −${R.naukowcy.relacje}, z jednego państwa raz na ${R.naukowcy.przerwa} tury); dyplomacja – 🏛 konsulaty i ambasady w wybranych państwach (relacje rosną co turę, kontrakty tańsze, łatwiejsze negocjacje; wojna je zamyka). Stabilność co turę zbliża się do poziomu docelowego, który wynika z sytuacji kraju (szpitale, wzrost PKB, wojny i ich wynik, straty, braki, afery) – rozkład widać w Sklep → Działy państwa.</li>
        <li><b>💸 Korupcja i 🎭 obce wpływy</b> to konkretne afery i siatki agentów ukryte w twoich budynkach. Znajdziesz je <b>śledztwem</b> (koło na mapie, ${R.sledztwo.promien}° promienia; liczba śledztw na turę rośnie z kontrwywiadem): aferę zamyka wymiana kadry (około ${Math.round(R.korupcja.kadra * 100)}% wartości budynku), siatkę – wydalenie agentów (relacje ze sponsorem −${R.sledztwo.wydalenie}).</li>
        <li><b>🔬 Technologia wojska</b> to osobna wartość: każdy poziom to +${Math.round(R.zbrojenia.technologia * 100)}% siły wszystkich wojsk i lepsze operacje wojskowe; najnowocześniejszy sprzęt (np. F-35, B-2, lotniskowce) wymaga odpowiedniego poziomu – bez niego zostaje import od państw, które go znają. Rośnie tylko w <b>laboratoriach</b> (+${M.liczba(R.nauka.tw, 2)} poziomu na turę za laboratorium na pełnym poziomie, zużywa ${R.nauka.kobalt} kobaltu). Naukowcy (dział technologia) dają podatki, szybszą budowę, operacje tajne i zadania; ich liczba ma limit: 100 tys. (albo tyle, ile na starcie) + ${M.liczba(R.nauka.lab * M.DZIALY.technologia.jedn.krok)} tys. za laboratorium. <b>🎓 Dofinansowanie</b> (Sklep → Działy państwa) przez ${R.nauka.tury} tury przyspiesza wszystkie uczelnie, centra badawcze i szkoły wywiadu.</li>
        <li><b>📦 Kontrakty surowcowe</b> (zamiast kart): surowce kupujesz od państw-eksporterów. Wybierasz dostawcę, ilość na turę i czas (${Object.keys(R.kontrakty.czas).join(' / ')} tur – dłuższy kontrakt jest tańszy). Cena jest stała przez cały kontrakt i zależy od relacji z dostawcą: od ${R.kontrakty.przyjazne} taniej o ${Math.round(R.kontrakty.rabatPrzyjazny * 100)}%, poniżej ${R.kontrakty.chlodne} drożej o ${Math.round(R.kontrakty.doplataChlodna * 100)}%, poniżej ${R.kontrakty.minRelacje} dostawca odmawia. Podaż każdego eksportera jest wspólna dla wszystkich kupców – kto pierwszy podpisze, ten ma. Pierwsza dostawa wyrusza od razu, potem co turę; każda dociera turę po wysłaniu i jest płatna przy wysyłce. Kontrakt możesz też wynegocjować w Dyplomacji (📦 przy państwie albo jako część układu w negocjacjach) – wtedy dostawca nie musi mieć wolnej oferty na rynku. Naraz możesz mieć ${R.kontrakty.limit} kontrakty, +1 za każde ${R.kontrakty.dyplomacja * M.DZIALY.dyplomacja.jedn.krok} placówek dyplomatycznych, +${R.kontrakty.port} za port i +${R.kontrakty.umowa} za każdą umowę handlową.</li>
        <li><b>Co psuje dostawy:</b> zablokowany szlak morski wstrzymuje dostawy zza morza (nie płacisz, ale czas kontraktu biegnie); sąsiad lądowy dostarcza mimo blokady. Dostawca w stanie wojny przysyła połowę. Gdy zabraknie ci pieniędzy, dostawa przepada, a druga taka tura z rzędu zrywa kontrakt z karą. Zerwanie kontraktu kosztuje wartość ${R.kontrakty.kara} dostaw i ${R.kontrakty.relacjeZerwania} punktów relacji; wojna między stronami kończy go bez kary.</li>
        <li><b>🚢 Eksport:</b> mocarstwo sprzedaje tylko to, co samo wystawi ze swoich magazynów (zakładka „Eksport”: ilość na turę i lista państw, którym nie sprzedajesz). Kupcy sami podpisują kontrakty, a ty dostajesz całą zapłatę. <b>🕶 Czarny rynek:</b> najwyżej ${R.kontrakty.czarny.ile} jednostek raz na turę za ${R.kontrakty.czarny.cena}× cenę – na wypadek, gdy kontraktu nie ma.</li>
        <li><b>⛏ Złoża:</b> każde mocarstwo ma złoża czterech stopni: ${R.zloza.nazwy.map((x, i) => `${x} ×${String(R.zloza.mnoznik[i]).replace('.', ',')}`).join(', ')} (mnożnik wydobycia kopalni; brak złoża liczy się jak ubogie). Kopalnia na ubogim złożu kosztuje ${Math.round(R.zloza.cenaKopalni[0] * 100)}%, na małym ${Math.round(R.zloza.cenaKopalni[1] * 100)}% ceny, a mocarstwo z ubogim złożem kupuje ten surowiec w kontraktach o ${Math.round(R.zloza.importUbogie * 100)}% taniej. Złoża się wyczerpują: po wydobyciu ${R.zloza.wyczerpanie}× zwykłego wydobycia kopalni (razy mnożnik niższego stopnia) spadają o stopień – ubogie już nie spadają. Gdy co najmniej ${Math.round(R.zloza.przetworstwo.prog * 100)}% zużycia pokrywają kontrakty, firmy dają +${Math.round(R.zloza.przetworstwo.pkb * 100)}% PKB (przetwórstwo). Zdobycie terytorium eksportera daje złoże tego surowca i połowę jego eksportu do twoich magazynów.</li>
        <li><b>💱 Rynek surowców:</b> sprzedaż idzie porcjami po ${R.rynek.porcja} jednostek, najwyżej ${R.rynek.naTure} porcji jednego surowca na turę. Każda porcja sprzedana przez kogokolwiek obniża światową cenę o ${Math.round(R.rynek.spadek * 100)}% (do ${Math.round(R.rynek.min * 100)}%), a cena co turę odbija o ${Math.round(R.rynek.odbicie * 100)}%.</li>
        <li><b>🎯 Zadania</b> (przycisk 🎯 na górnym pasku): zadanie zalicza się samo, gdy spełnisz warunek. Nowych zadań nie ma – małe możesz wymienić przyciskiem 🎲. Punkty rywali widać w oknie zadań i w rankingu.</li>
        <li><b>🎖️ Wojsko to konkretny sprzęt:</b> piechota (tysiące żołnierzy z koszar), czołgi i wozy bojowe, artyleria i wyrzutnie rakiet, obrona przeciwlotnicza, śmigłowce, logistyka, samoloty i okręty. Siła wojsk to suma siły sprzętu, a każdy typ jest mocny przeciw jednym i słaby przeciw innym (np. A-10 niszczy czołgi, ale łatwo go strącić myśliwcom i obronie przeciwlotniczej). Sprzęt zamawiasz w 🏪 Sklep → Sprzęt wojskowy: we własnej fabryce danego typu (${M.FABRYKI.length} rodzajów; wyższy poziom fabryki = szybciej i taniej) albo za granicą, u państwa z taką fabryką i wystawioną ofertą – o ${Math.round((R.zbrojenia.import - 1) * 100)}% drożej, przy relacjach ${R.zbrojenia.importRelacje}+ (pieniądze dostaje sprzedawca). Każda operacja wymaga konkretnego sprzętu (np. rajd – śmigłowców Black Hawk, blokada portów – niszczycieli). Rodzaj wojsk może raz na turę wykonać operację specjalną: rajd komandosów, misję stabilizacyjną, blokadę portów, przechwycenie transportu, blokadę szlaku morskiego, przejmowanie statków, desant, most powietrzny, zwiad lotniczy albo nalot z zaskoczenia.</li>
        <li><b>🏭 Gdzie stoją budynki:</b> w stolicy (w kole wokół siedziby rządu) stoją tylko firmy i szpitale; kopalnie, fabryki i reszta budynków – w pozostałej części kraju.</li>
        <li><b>🛡️ Ochrona prewencyjna</b> (okno 🎖️ Wojsko): tarcza za ${kasa(R.ochrona.koszt)} odpiera jeden dowolny atak – operację tajną, operację specjalną albo działanie wojenne. Działa ${R.ochrona.tury} tury, naraz możesz mieć ${R.ochrona.max}, każda kolejna jest droższa o ${Math.round(R.ochrona.wzrost * 100)}%.</li>
        <li><b>🤝 Dobre relacje:</b> każde państwo z relacjami +${R.przyjazn.prog} lub lepszymi daje +${Math.round(R.przyjazn.podatki * 100)}% podatków (liczy się najwyżej ${R.przyjazn.max}) i nie użyje przeciw tobie operacji wojskowych. Umowa handlowa przy relacjach +${R.przyjazn.umowaProg} daje półtora raza więcej. Sojusznika możesz raz na ${R.prosba.tury} tury poprosić o pomoc (🆘 w Dyplomacji): da pieniądze i brakujący surowiec, a w czasie wojny stanie po twojej stronie.</li>
        <li><b>📜 Umowy handlowe:</b> każda daje +${Math.round(R.podatkiUmowa * 100)}% podatków, miejsce na jeden kontrakt surowcowy więcej i kontrakty u tego partnera tańsze o ${Math.round(R.kontrakty.rabatUmowy * 100)}%.</li>
        <li><b>🏭 Firmy zagraniczne</b> (Sklep → Infrastruktura albo przycisk „Inwestuj” przy państwie): kosztują ${kasa(R.inwestycje.koszt)} (każda kolejna +15%), dają tobie +${R.inwestycje.pkb} mld $ PKB, a gospodarzowi +${R.inwestycje.pkbGospodarza} mld $. Gospodarz przejmuje firmę, gdy wybuchnie między wami wojna albo relacje spadną do ${R.inwestycje.nacjonalizacja}.</li>
        <li><b>🚢 Szlaki morskie:</b> każde państwo korzysta ze szlaku najbliższego swojej stolicy – tamtędy płyną jego dostawy i handel. Flota może <b>zablokować szlak</b> na ${R.szlaki.blokadaTury} tury (wszyscy użytkownicy oprócz ciebie i sojuszników: surowce masowe +${Math.round((R.blokadaCena - 1) * 100)}% z dopłatą dla ciebie, dostawy o turę dłużej, dochód z umów o połowę mniejszy) albo <b>przejmować statki</b> – zabrać najcenniejszy transport płynący szlakiem (okradzione państwo przez ${R.szlaki.konwoj} tury pływa potem w konwojach i jest bezpieczne). Kliknij szlak na mapie albo otwórz 🎖️ Wojsko.</li>
        <li><b>🗺 Znaczniki na mapie</b> to symbole jak na mapie historycznej: stolice, budynki, kopalnie, firmy zagraniczne, cieśniny, kanały i szlaki. Najedź, aby zobaczyć nazwę; kliknij, aby zobaczyć opis. Spis symboli: przycisk „Legenda” w lewym dolnym rogu. Przycisk „Obiekty” obok legendy chowa wszystkie znaczniki i szlaki, gdy chcesz zobaczyć samą mapę.</li>
        <li><b>⚔ Wynik wojny na mapie:</b> na terytorium każdego walczącego państwa stoi znacznik skrzyżowanych mieczy (zielony – wygrywa, żółty – wyrównana, czerwony – przegrywa); po kliknięciu widać, z kim walczy, wynik frontu oraz zajęte i stracone terytoria. Wszystkie trwające wojny są też w panelu <b>Wojny</b> po prawej (twoje na górze; kliknięcie otwiera okno wojny). Część spornego terytorium za linią frontu jest zakreskowana jako <b>okupowana</b> – front +40 to 40% terytorium, a okupant od razu przejmuje połowę dochodów z tej części. Fabryki, kopalnie i inne budynki za linią frontu pracują dla okupanta, dopóki front się nie cofnie; gdy terytorium padnie, wszystkie przechodzą na zwycięzcę.</li>
        <li><b>🏗 Rozbudowa budynków:</b> nowy budynek to poziom 1 – daje ${Math.round(R.rozbudowa.poziomy[1] * 100)}% pełnej wartości za ${Math.round(R.rozbudowa.poziomy[1] * 100)}% ceny. Rozbudowa (Sklep → Budowa albo kliknięcie znacznika na mapie) podnosi go do ${R.rozbudowa.poziomy.slice(2).map(x => Math.round(x * 100) + '%').join(', ')}. Jeden poziom na turę na budynek, działa od razu. Sabotaż i nalot zabierają rozbudowanemu budynkowi jeden poziom.</li>
        <li><b>🪖 Minimum wojsk:</b> żadne działanie nie zbije piechoty poniżej ${M.fmtDzial('wojsko', R.minWojsko)}. Dywersja w armii zabiera 50 tys. żołnierzy, a dywersje we flocie i w lotnictwie niszczą 10% okrętów albo samolotów (co najmniej jeden).</li>
        <li><b>🧱 Wojna pozycyjna:</b> front sam rusza się teraz o połowę wolniej – o wyniku decydują rozkazy. Na każdym froncie wybierasz postawę (raz na turę): <b>natarcie</b> (+${Math.round((R.pozycyjna.natarcie - 1) * 100)}% siły przy ruchu frontu, ale co turę tracisz 5 tys. żołnierzy), <b>równowaga</b> albo <b>obrona</b> (+${Math.round((R.pozycyjna.obrona - 1) * 100)}% siły, ale front nie pójdzie na twoją korzyść). <b>Fortyfikacje</b> (okopy, pola minowe, zapory, bunkry, schrony, umocnione rejony) kupujesz w 🏪 Sklep → Zbrojenia i stawiasz kliknięciem na mapie – na własnej ziemi albo na zajętej części ziemi wroga. Chronią teren wokół siebie, gdy linia frontu podejdzie na ${Math.round(R.umocnienia.zasieg * 100)}% szerokości terytorium (razem najwyżej +${Math.round(R.umocnienia.max * 100)}% obrony); przepadają, gdy front przez nie przejdzie, a ostrzał artyleryjski może je zburzyć. Wyczerpanie natarcia: przy froncie +100 nacierający ma o ${Math.round(R.pozycyjna.wyczerpanie * 100)}% mniej siły. Desant daje +${R.specjalne.desant}. Sojusznicy walczący z tym samym wrogiem liczą się w ${Math.round(R.wojna.sojusznik * 100)}% we wszystkich działaniach.</li>
        <li><b>⚔ Działania na froncie:</b> oprócz ofensywy front przesuwają: ostrzał artyleryjski (pewny mały krok), uderzenie pancerne (ryzykowne: +25 albo −8), ofensywa powietrzna i wsparcie floty (liczy się przewaga w lotnictwie albo flocie) oraz kontratak (tylko gdy przegrywasz). Każde raz na turę na wroga; okno wojny pokazuje spodziewany ruch frontu.</li>
        <li><b>🤝 Sojusz daje więcej:</b> każdy sojusznik to +${Math.round(R.sojusz.manewry * 100)}% siły wojsk (najwyżej +${Math.round(R.sojusz.manewry * R.sojusz.manewryMax * 100)}%) i trudniejsze obce operacje tajne przeciw wam (−${Math.round(R.sojusz.wywiad * 100)} pkt proc. szansy za sojusznika). Sojusznik sprzedaje surowce ${Math.round(R.sojusz.kontrakty * 100)}% taniej (może odmówić przy złych relacjach), a słabszy technologicznie co turę nadrabia do silniejszego.</li>
        <li><b>📜 Staż umów:</b> co ${R.staz.co} tury trwania umowa handlowa daje +${Math.round(R.staz.podatki * 100)}% podatków więcej (najwyżej +${Math.round(R.staz.podatki * R.staz.max * 100)}%), a relacje partnerów handlowych i sojuszników rosną o ${R.staz.relacje}.</li>
        <li><b>🕊 Pakt o nieagresji:</b> nowa umowa na ${R.pakt.tury} tur (przycisk „Pakt” w Dyplomacji). Relacje +${R.pakt.start} od razu i +${R.pakt.relacje} co turę. Wojnę można wypowiedzieć mimo paktu, ale kosztuje to ${R.pakt.stabilnosc * 5}% poparcia i ${R.pakt.opinia} punktów relacji ze wszystkimi mocarstwami. Komputer paktów nie łamie.</li>
        <li><b>⛓ Państwa satelickie:</b> w oknie wojny możesz zaproponować pokój z zapisem o zależności. Satelita oddaje patronowi ${Math.round(R.satelita.trybut * 100)}% podatków, wychodzi z sojuszy i nie wypowiada wojen; patron i satelita bronią się nawzajem, a każdy satelita to +${R.satelita.potega} potęgi. Zależność kończy bunt (wojna z patronem), uwolnienie albo przewrót. Patron może poprosić satelitę o <b>🪖 kontyngent</b>: ${M.opisKontyngentu({ wojsko: R.kontyngent.kroki })} i ${Math.round(R.kontyngent.sprzet * 100)}% jego sprzętu służy w armii patrona przez ${R.kontyngent.tury} tur, a potem wraca (przycisk w Dyplomacji i na znaczniku satelity).</li>
        <li><b>📜 Ultimatum</b> (🤝 Dyplomacja albo panel państwa): mając siłę co najmniej ${M.liczba(R.koncesje.przewaga, 1)}× większą od obrony słabszego państwa, możesz pod groźbą ataku wymusić koncesję gospodarczą (${Math.round(R.koncesje.podatki * 100)}% jego podatków i surowce), polityczną (zrywa sojusze) albo wojskową (demobilizacja i bazy). Odmowa daje ci powód do wojny.</li>
        <li><b>🕵️ Ukryte dane i zwiady:</b> o innych państwach wiesz tylko to, co jawne – terytorium, miasta (ludność ±20%), relacje, sojusze, wojny, umowy, satelitów i punkty zadań. Potęgę, siłę, PKB, działy, sprzęt, skarb, surowce i budynki poznasz ze zwiadu (panel państwa → Wywiad): wojsko ${kasa(R.zwiady.ceny.wojsko)}, gospodarka ${kasa(R.zwiady.ceny.gospodarka)}, technologia ${kasa(R.zwiady.ceny.technologia)}, dyplomacja ${kasa(R.zwiady.ceny.dyplomacja)}, stabilność ${kasa(R.zwiady.ceny.stabilnosc)}, budynki ${kasa(R.zwiady.ceny.budynki)} (w mieście albo w kole ${M.liczba(R.zwiady.promien, 1)}°). Szansa ${Math.round(R.zwiady.szansa * 100)}% i +${Math.round(R.zwiady.zaPoziom * 100)}% za każdy poziom przewagi wywiadu nad jego kontrwywiadem (od ${Math.round(R.zwiady.min * 100)}% do ${Math.round(R.zwiady.max * 100)}%); najwyżej ${R.zwiady.limit} zwiady na turę i +1 za każde ${R.zwiady.agentow} agentów. Raport pokazuje stan z danej tury i myli się o 10–20%. Sojusznicy wymieniają raporty sami (można to wyłączyć). Bez zwiadu wojskowego okno wojny daje tylko ocenę słowną.</li>
        <li><b>🚫 Sankcje, embargo i tranzyt</b> (🤝 Dyplomacja, tylko mocarstwa): sankcje na ${R.sankcje.tury} tur – kontrakty i umowa z celem przepadają, a jego podatki spadają o ${Math.round(R.sankcje.podatki * 100)}% za każde mocarstwo, które je nałożyło (razem najwyżej ${Math.round(R.sankcje.max * 100)}%). Embargo wymusisz ultimatum albo w negocjacjach. Blokada tranzytu: dostawy koleją przez twój kraj (trasa przez najwyżej ${R.tranzyt.kraje} kraje) jadą turę dłużej i drożej o ${Math.round(R.tranzyt.cena * 100)}%. Dostawca może wstrzymać kontrakt (relacje −${R.wstrzymanie.relacje}).</li>
        <li><b>🛡️ Sojusznicy w wojnie:</b> gdy ktoś napadnie twojego sojusznika, wojnę wypowiadają mu tylko ci sojusznicy, którzy z nim graniczą. Pozostali pomagają bez wojny – naraz najwyżej ${R.pomocSojusznika.max} najsilniejszych, na froncie liczy się ${Math.round(R.pomocSojusznika.sila * 100)}% ich siły, a na prośbę 🆘 dają pieniądze, surowiec i w czasie wojny mały kontyngent (${Math.round(R.pomocSojusznika.kontyngent.kroki * M.DZIALY.wojsko.jedn.krok)} tys. żołnierzy i ${Math.round(R.pomocSojusznika.kontyngent.sprzet * 100)}% sprzętu na ${R.pomocSojusznika.kontyngent.tury} tury). Satelity i patroni nie przystępują do wojen – można ich poprosić o specjalną pomoc wojenną (🪖 Kontyngent: wojska na ${R.kontyngent.tury} tur, pieniądze i surowiec). Pełne dane sojuszników, satelitów i patrona widzisz bez zwiadu.</li>
        <li><b>⚔ Wspólny atak:</b> w wojnie możesz poprosić sojusznika, by też wypowiedział wojnę – wyśle ${Math.round(R.wspolny.czesc * 100)}% piechoty i sprzętu lądowego (dotrą za ${R.wspolny.tury} tury, ${R.wspolny.daleko} bez wspólnej granicy), podbite miasta dzielicie po kolei, a pokonany może mieć dwóch patronów. Odmowa prośby sojusznika kosztuje −${R.prosbaSoj.odmowa} relacji; ta sama prośba najwyżej raz na ${R.prosbaSoj.co} tury.</li>
        <li><b>🛡️ Gwarancja nieagresji i wykup:</b> ultimatum „gwarancja” zabiera słabszemu na stałe ${Math.round(R.niezaleznosc.gwarancja * 100)}% firm i fabryk w zamian za ${R.niezaleznosc.tury} tur pokoju. Satelita może się wykupić, oddając patronowi ${Math.round(R.niezaleznosc.wykup * 100)}% firm i fabryk.</li>
        <li><b>💥 Sabotaż, odbudowa i sprzedaż:</b> sabotaż zabiera budynkowi 1, 2 albo 3 poziomy (${R.sabotaz.poziomy.map(x => Math.round(x * 100) + '%').join(' / ')}), a budynek stoi, dopóki go nie odbudujesz (${Math.round(R.sabotaz.odbudowa * 100)}% wartości, gotowe w następnej turze). Każdy budynek możesz sprzedać za ${Math.round(R.sabotaz.sprzedaz * 100)}% włożonych pieniędzy (Sklep → Budowa albo dymek na mapie). Śledztwo (${kasa(R.sledztwo.koszt)}) obejmuje całe miasto; afera niewykryta przez ${R.sledztwo.afera} tur niszczy budynek, a obca siatka zabiera sponsorowi ${Math.round(R.sledztwo.siatka * 100)}% podatku z budynku.</li>
        <li><b>🧱 Fortyfikacje:</b> okopy, miny, zapory i rejon umocniony to linie (dwa kliknięcia: początek i koniec), bunkry i schrony – koła. Działają, gdy front dojdzie do któregokolwiek punktu, a przepadają dopiero, gdy przejdzie przez cały kształt.</li>
        <li><b>🔥 Finansowanie opozycji</b> (Sklep → Operacje tajne): płacisz co turę ${kasa(R.opozycja.koszt)}, a poparcie rządu w wybranym państwie stale spada; przy bardzo niskim poparciu może dojść do przewrotu i przyjaznego ci rządu. Kontrwywiad celu może siatkę wykryć.</li>
        <li><b>🗺 Podkład mapy:</b> przycisk warstw obok legendy przełącza atlas polityczny, mapę fizyczną szczegółową, fizyczną i widok bez podkładu. Róża wiatrów przenosi widok do twojej stolicy. Kliknij nazwę swojego państwa u góry, aby rozwinąć lub ukryć panel.</li>
        <li><b>☢️ Atom:</b> elektrownia atomowa (Sklep → Infrastruktura) oszczędza ${M.liczba(R.atom.wegiel, 1)} węgla i ${M.liczba(R.atom.gaz, 1)} gazu na turę oraz ${Math.round(R.atom.ropa * 100)}% ropy wojska (najwyżej ${Math.round(R.atom.ropaMax * 100)}%), ale zużywa ${R.atom.uran} uranu – bez uranu stoi. Na poziomie ${R.atom.glowica.poziom}+ buduje <b>głowice jądrowe</b> (Sklep → Zbrojenia; ${kasa(R.atom.glowica.koszt)} i ${R.atom.glowica.sur.uran} uranu, ${R.atom.glowica.tury} tury, najwyżej ${R.atom.glowica.max}): każda +${Math.round(R.glowicaObrona * 100)}% obrony, a przy ${R.atom.glowica.nietykalny} nikt nie zajmie twojej ziemi ani nie zrobi z ciebie satelity. Reaktor może ulec awarii (około ${M.liczba(R.atom.awaria.szansa * 100, 1)}% na turę, mniej przy lepszej technologii wojska; sabotaż – ${Math.round(R.atom.awaria.sabotaz * 100)}%): elektrownia przepada, a kraj i sąsiedzi przez kilka tur tracą ludność i poparcie (skażenie).${UI.stan && UI.stan.scenariusz === '1936' ? ` W 1936 r. atom wymaga technologii wojska ${R.atom.tech1936}.` : ''}</li>
        <li><b>⚔ Łupy wojenne:</b> zdobywając terytorium, przejmujesz wszystkie stojące tam budynki i ${Math.round(R.lupy.skarb * 100)}% skarbca pokonanego; kto zajmie całe państwo, bierze też jego zapasy.</li>
        <li><b>Utrzymanie:</b> obywatele i wojsko co turę zużywają surowce. Brak dla obywateli = poparcie −5%, brak dla wojska = połowa siły. Resztą surowców rozporządzasz sam: rozwój, budowa, sprzedaż, handel z innymi, mobilizacja.</li>
        <li><b>🏪 Sklep:</b> działy państwa (jak rośnie każdy dział, cel stabilności, śledztwa), infrastruktura (duże budynki: budowa 1–2 tury albo droższy odkup od prywatnych inwestorów w 1 turę; małe budynki i małe kopalnie: tanie, gotowe w 1 turę, mniejsze korzyści), sprzęt wojskowy (zamówienia, rekrutacja, sprzedaż sprzętu innym), zbrojenia (fortyfikacje) i operacje tajne (kolejne w tej samej turze są droższe). Gotowy budynek stawiasz na mapie na swojej ziemi – jeśli stracisz to terytorium, stracisz i budynek.</li>
        <li><b>🏦 Bank złota</b> (Sklep → Surowce): złoto w banku drożeje o ${M.liczba(R.bank.procent * 100, 1)}% co turę; premia liczy się tylko przy sprzedaży z banku.</li>
        <li><b>🤝 Dyplomacja:</b> sojusze (także z warunkami: w negocjacjach dopłacasz pieniędzmi, surowcami albo przywilejami – albo żądasz zapłaty), wojny, umowy handlowe, pomoc, placówki, naukowcy, a w negocjacjach także przywileje, kontrakty surowcowe i blokady cieśnin (np. namów Iran, by zamknął Ormuz dla twojego rywala). Przy każdej liście państw jest pole „Szukaj…”.</li>
      </ul>
      <p><b>Operacje tajne:</b> szansa zależy od twojego wywiadu zagranicznego i wywiadu wewnętrznego ofiary. Wpadka psuje relacje.</p>
      <p><b>Miasta (wersja 18):</b> każde mocarstwo zaczyna z 3 prawdziwymi miastami (stolica: poziom 4, ${M.liczba(M.ZASADY.miasta.start.stolica.lud / 1000, 1)} mln mieszkańców; dwa pozostałe: poziom 3, ${M.liczba(M.ZASADY.miasta.start.inne.lud / 1000, 1)} mln), inne państwa z 2. Poziom miasta (1–${M.ZASADY.miasta.lud.length - 1}) wyznacza, ilu ludzi w nim zamieszka i ile budynków się zmieści (${M.ZASADY.miasta.miejsca.slice(1).join(' / ')} placów). Widok miasta pokazuje grafikę z placami – na zmianę nocą i za dnia. Budynki zatrudniają mieszkańców – bez ludzi stoją. Firmy, warsztaty, szpitale, uczelnie, centra, akademie, ośrodki wywiadu i magazyny stoją w mieście; kopalnie i szyby poza nim (do ${M.ZASADY.miasta.dojazd}° – stamtąd dojeżdżają pracownicy); fabryki, elektrownie i składy – do wyboru; port tylko w mieście nad morzem od poziomu ${M.BUDYNKI.port.minMiasto} (bez portu nie ma stoczni ani floty); koszary to obozy. Ludność rośnie co turę o około ${M.liczba(M.ZASADY.miasta.przyrost * 100, 1)}%; rekruci i polegli żołnierze z niej ubywają. Nowe miasto (najwyżej ${M.ZASADY.miasta.nowe.max}) i rozbudowę kolei kupisz w 🏪 Sklep → Infrastruktura.</p>
      <p><b>Kolej i porty:</b> kolej daje mobilizację (bez kolei jej nie ma), premię do PKB z budynków i szansę na podwójną dostawę kontraktu od sąsiada; port – szansę na podwójną dostawę morską (relacje z dostawcą rosną).</p>
      <p><b>Oblężenia:</b> terytorium pada dopiero wtedy, gdy padną wszystkie jego miasta. Miasto za linią frontu jest okrążone: dostaje część zapasów paliwa kraju i broni się, dopóki starczy; potem głoduje (ludność −${Math.round(M.ZASADY.miasta.oblezenie.glod * 100)}%, obrona −${Math.round(M.ZASADY.miasta.oblezenie.oslabienie * 100)}% na turę) i po utracie ${Math.round(M.ZASADY.miasta.oblezenie.kapitulacja * 100)}% ludności kapituluje. Oblegający może je zdobyć szturmem (okno wojny albo kliknięcie miasta na mapie).</p>
      <p><b>Wojna:</b> nie ma wojsk na mapie – co turę porównywana jest siła obu stron na froncie. Gdy macie granicę lądową, liczą się: ${wagiFrontu('lad')}; gdy dzieli was morze: ${wagiFrontu('morze')}. Do tego to, kto jest mocny przeciw komu, technologia, zaopatrzenie (ciężarówki, samoloty transportowe), fortyfikacje i sojusznicy. Front przesuwa się w stronę silniejszego; po dojściu do 100 pada jedno terytorium przy granicy. Obrońca ma premię +${Math.round((R.wojna.obronca - 1) * 100)}%. Długa wojna obniża stabilność.</p>
      <p><b>Fronty na mapie:</b> zakreskowana część spornego terytorium to ziemia zajęta przez nacierającego (im dalej front, tym większa). Wynik każdej wojny, turę wojny i prognozę ruchu frontu pokazuje panel <b>Wojny</b> po prawej stronie.</p>
      <p><b>Działania wojenne:</b> w czasie wojny możesz co turę wydać rozkazy: ofensywę i pięć innych działań przesuwających front (ostrzał, uderzenie pancerne, ofensywa powietrzna, wsparcie floty, kontratak), nalot na infrastrukturę i uderzenie rakietowe na armię wroga (🤝 Dyplomacja → ⚔ Działania wojenne).</p>
      <p><b>Dobre wydarzenia:</b> co turę jest ${Math.round(R.szczescie * 100)}% szansy na coś dobrego – nowe złoże, boom eksportowy, przełom naukowy, falę entuzjazmu albo napływ ochotników do wojska.</p>
      <p><b>Katastrofy:</b> co turę jest ${Math.round(R.katastrofy.lokalna * 100)}% szansy na katastrofę lokalną w twoim państwie (trzęsienie ziemi, huragan, powódź, tornado, susza, epidemia) i ${Math.round(R.katastrofy.globalna * 100)}% na globalną (kryzys naftowy, recesja, zator w cieśninie, pandemia, krach złota).</p>
      <p><b>Stabilność</b> to poparcie społeczne: poniżej 50% obniża podatki, a przy 30% i mniej państwo zaczyna się sypać. Nie kupisz jej – zmienia się co turę w stronę poziomu docelowego.</p>
      <p><b>Raport kwartalny</b> jest podzielony na kategorie (kraj, dostawy, kontrakty, budowy, zadania, układy, wojna, wywiad, świat) – kliknij nagłówek, aby rozwinąć albo zwinąć.</p></div>
      <div class="stopka"><button class="glowny" id="z-ok">Rozumiem</button></div>`);
    o.querySelector('#z-ok').onclick = () => (powrot ? powrot() : zamknijOkno());
  }

  // ---- Rysowanie paneli -------------------------------------------------------
  function renderuj() {
    if (UI.faza !== 'gra' || !UI.stan) return;
    // przy stawianiu budynku poza miastem mapa pokazuje zasięg dojazdu z jego miasta i samo miasto (tam go nie postawisz)
    const N = UI.ja && narod(UI.ja), x = N && N.czeka[0], mx = x && x.m && M.miasto(UI.stan, x.m);
    // linia fortyfikacji w trakcie stawiania: koło największej długości wokół jej początku
    const kolo = mx ? { s: mx.p, r: M.ZASADY.miasta.dojazd, rm: M.promienMiasta(mx) } : UI.umocnij && UI.umStart ? { s: UI.umStart.p, r: M.ZASADY.umocnienia.linie[UI.umocnij] } : null;
    GM.odswiez(UI.stan, { wybrane: UI.wybrane, ja: UI.ja, kolo });
    GM.podgladKola(N && !N.czeka.length ? (UI.sledztwo ? M.promienSledztwa() : UI.noweMiasto ? M.ZASADY.miasta.nowe.odstep : UI.umocnij && !UI.umStart && M.ZASADY.umocnienia.kola[UI.umocnij] ? M.ZASADY.umocnienia.kola[UI.umocnij] : null) : null);
    renderWojny();
    if (!UI.ja) return;
    renderPasek();
    renderPanel();
    renderDziennik();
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
    const sur = Object.entries(M.SUROWCE).map(([x, S]) => {
      const malo = zuz[x] && N.sur[x] < zuz[x] * 2;
      return `<span class="${malo ? 'czerwony' : ''}" title="${esc(S.nazwa)}: ${ilosc(x, N.sur[x])} (magazyn ${ilosc(x, cap)}) · zużycie ${ilosc(x, zuz[x] || 0)}/turę · w drodze ${ilosc(x, M.wDrodze(s, ja, x))}">${surowiec(x)}<span><small>${esc(S.nazwa)}</small>${ilosc(x, N.sur[x])}</span></span>`;
    }).join('');
    const cel = M.ZASADY.zadania.cel, kryzys = M.kryzys(s);
    const dochod = p.netto + p.dostaje + p.inne;
    const oferty = s.propozycje.filter(x => x.do === ja).length;
    $('#pasek').innerHTML = `
      <div class="metryki">
        <button id="b-panstwo" title="Pokaż lub ukryj panel państwa" aria-controls="panel-teren">
          ${ikona('korona')}<span><small>Mocarstwa</small><strong>${esc(N.nazwa)}</strong></span>${ikona('dol')}
        </button>
        <div class="stat data">${ikona('kalendarz')}<span><small>Tura ${s.runda}</small>${M.data(s)}</span></div>
        <div class="stat skarb" title="Skarbiec · podatki na turę${p.dostaje ? ' (w tym z przywilejów ' + kasa(p.dostaje) + ')' : ''}">
          ${ikona('skarb')}<span><small>Skarbiec</small>${kasa(N.skarb)}</span>
          <span class="${dochod >= 0 ? 'zielony' : 'czerwony'}">${dochod >= 0 ? '+' : ''}${kasa(dochod)}</span>
        </div>
        ${N.zad ? `<button class="stat" id="b-zad" title="Zadania – zbierz ${cel} pkt, aby wygrać">${ikona('zadania')}<span><small>Zadania</small>${N.zad.pkt} / ${cel} pkt</span>${pasekZadania(Math.min(1, N.zad.pkt / cel))}</button>` : ''}
        <div class="stat potega" title="Potęga państwa w rankingu">${ikona('potega')}<span><small>Potęga</small>${M.potega(s, ja)}</span></div>
        <button class="glowny" id="b-tura">Zakończ turę ${ikona('dalej')}</button>
        <button id="b-menu" title="Menu" aria-label="Menu">${ikona('menu')}</button>
      </div>
      <button class="surowce" id="b-sur" title="Magazyn i zużycie surowców">${sur}</button>
      ${kryzys ? `<div class="kryzys" title="${esc(kryzys.opis)}">${ikona('wplywy')} ${esc(kryzys.nazwa)}${kryzys.c ? ' · ' + esc(M.CIESNINY[kryzys.c].nazwa) : ''} · jeszcze ${s.kryzys.do - s.runda + 1} ${tury(s.kryzys.do - s.runda + 1)}</div>` : ''}`;
    $('#rozkazy').innerHTML = `
      <button id="b-karty">${ikona('karty')}Kontrakty</button>
      <button id="b-sklep">${ikona('sklep')}Sklep</button>
      <button id="b-woj">${ikona('wojsko')}Wojsko</button>
      <button id="b-dyp">${ikona('dyplomacja')}Dyplomacja${oferty ? `<b>${oferty}</b>` : ''}</button>
      <button id="b-rank">${ikona('ranking')}Ranking</button>`;
    $('#b-panstwo').onclick = () => {
      if (UI.wybrane) { UI.wybrane = null; panelOtwarty = true; renderuj(); }
      else { panelOtwarty = !panelOtwarty; renderPanel(); }
    };
    $('#b-sur').onclick = () => sklep('surowce');
    if ($('#b-zad')) $('#b-zad').onclick = oknoZadan;
    $('#b-karty').onclick = () => oknoKart(undefined, undefined, null);
    $('#b-sklep').onclick = () => sklep();
    $('#b-dyp').onclick = () => dyplomacja();
    $('#b-woj').onclick = () => wojska();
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
      const Z = M.ZWIADY[r], R = r === 'budynki' ? M.znaneBudynki(s, ja, kto)[0] : M.raport(s, ja, kto, r), k = M.kosztZwiadu(s, ja, r);
      const stan = R ? `<small class="wyciszony">raport z tury ${R.r}${R.od ? ' · od: ' + esc(narod(R.od).nazwa) : ''}</small>` : '<small class="wyciszony">brak raportu</small>';
      const przycisk = r === 'budynki'
        ? `<select id="zw-miasto">${M.miasta(s, kto).map(m => `<option value="${m.id}">${esc(m.n)}</option>`).join('')}</select><button class="maly" data-zwiad="budynki" ${teraz >= lim || N.skarb < k ? 'disabled' : ''}>${kasa(k)}</button><button class="maly" id="zw-punkt" title="Koło o promieniu ${M.liczba(M.ZASADY.zwiady.promien, 1)}° wokół wskazanego punktu" ${teraz >= lim || N.skarb < k ? 'disabled' : ''}>📍 punkt</button>`
        : `<button class="maly" data-zwiad="${r}" ${teraz >= lim || N.skarb < k ? 'disabled' : ''}>${kasa(k)}</button>`;
      return `<div class="front" title="${esc(Z.opis)}"><span>${Z.ikona} ${esc(Z.nazwa)} ${stan}</span><span class="rzad">${przycisk}</span></div>`;
    };
    const soj = M.sojusznicy(s, ja).includes(kto), wyl = (N.bezWymiany || {})[kto] || (C.bezWymiany || {})[ja];
    return `<h3>🕵️ Wywiad</h3><div class="opis">Zwiad: szansa ${szansa}%, w tej turze ${teraz}/${lim}. Raport pokazuje stan z danej tury, liczby mogą się mylić o 10–20%.</div>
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
    if (kompakt.matches) zwinDziennik(true);
    if (p.dataset.kto !== kto) p.scrollTop = 0;
    const dzialy = p.dataset.kto === kto ? p.querySelector('.stan-dzialow') : null;
    p.dataset.kto = kto;
    // ukryte dane (wersja 18): cudze państwo bez wglądu – liczby tylko z raportów zwiadu (z błędem ±10–20%)
    const jawne = M.widziWszystko(s, ja, kto), rap = r => (jawne ? null : M.raport(s, ja, kto, r));
    const rWoj = rap('wojsko'), rGosp = rap('gospodarka'), rPot = jawne ? null : M.raportPotegi(s, ja, kto);
    let html = `<div class="panstwo-naglowek">
      <button class="zamknij" id="t-zamknij" title="${t ? 'Wróć do mojego państwa' : 'Ukryj panel'}">${ikona(t ? 'zamknij' : 'ukryj')}</button>
      <small>${t ? esc(M.nazwaT(s, t)) + (N.stolica === t ? ' · stolica' : '') + (T.r !== T.w ? ' · okupowane (' + esc(narod(T.r).nazwa) + ')' : '') : 'Twoje państwo'}</small>
      <h2>${kropka(N.kolor)}${esc(N.nazwa)}</h2>
      </div>${zdolnoscHtml(N)}
      <div class="siatka">
        ${N.zad ? `<span>Zadania</span><span>${ikona("zadania")} ${N.zad.pkt} / ${M.ZASADY.zadania.cel} pkt</span>` : ''}
        ${jawne ? `<span>Potęga</span><span>${ikona("potega")} ${M.potega(s, kto)}</span>` : `<span>Potęga</span><span>${rPot ? `${ikona("potega")} ${rPot.d.potega}${zTury(rPot)}` : nieznane('wojsko')}</span>`}
        ${moje ? `<span>Przyjaciele</span><span>${M.przyjaciele(s, kto).length} <small class="wyciszony">podatki +${Math.round(100 * M.ZASADY.przyjazn.podatki * Math.min(M.ZASADY.przyjazn.max, M.przyjaciele(s, kto).length))}%</small></span>` : ''}
        ${jawne && N.glowice ? `<span>Głowice jądrowe</span><span>${'☢️'.repeat(N.glowice)} <small class="wyciszony">obrona +${Math.round(N.glowice * M.ZASADY.glowicaObrona * 100)}%${M.nietykalny(s, kto) ? ' · nietykalne' : ''}</small></span>` : ''}
        ${!jawne && rWoj && rWoj.d.glowice ? `<span>Głowice jądrowe</span><span>${'☢️'.repeat(rWoj.d.glowice)}${zTury(rWoj)}</span>` : ''}
        ${jawne ? `<span>Technologia wojska</span><span>${M.fmtTw(M.techWojska(N))}</span>` : rWoj ? `<span>Technologia wojska</span><span>${M.fmtTw(rWoj.d.tw)}${zTury(rWoj)}</span>` : ''}
        ${jawne ? `<span>Ochrona</span><span>${M.tarcze(s, kto).length ? '🛡️'.repeat(M.tarcze(s, kto).length) + ` <small class="wyciszony">do ${M.tarcze(s, kto).map(d => d - s.runda + 1).join(', ')} tur</small>` : '<span class="wyciszony">brak</span>'}</span>` : ''}
        ${jawne ? `<span>Siła wojska</span><span>${M.silaPkt(M.silaWojska(s, kto))} pkt${N.zaop ? '' : ' <small class="czerwony">bez zaopatrzenia</small>'}</span>` : `<span>Siła wojska</span><span>${rWoj ? `${M.silaPkt(rWoj.d.sila)} pkt${zTury(rWoj)}` : nieznane('wojsko')}</span>`}
        ${jawne ? `<span>PKB</span><span>${M.liczba(M.podatki(s, kto).podstawa, 1)} mld $</span>` : `<span>PKB</span><span>${rGosp ? `${M.liczba(rGosp.d.pkb, 1)} mld $${zTury(rGosp)}` : nieznane('gospodarka')}</span>`}
        ${jawne ? `<span>Podatki / turę</span><span>${kasa(M.podatki(s, kto).netto)}</span>` : rGosp ? `<span>Podatki / turę</span><span>${kasa(rGosp.d.dochod)}${zTury(rGosp)}</span>` : ''}
        ${M.sankcjeNa(s, kto).length ? `<span>Sankcje</span><span class="czerwony" title="${esc(M.sankcjeNa(s, kto).map(x => narod(x.od).nazwa + ' (do tury ' + x.do + ')').join(', '))}">🚫 ${M.sankcjeNa(s, kto).length} · podatki −${Math.round(M.karaSankcji(s, kto) * 100)}%</span>` : ''}
        ${M.embargoNa(s, kto).length ? `<span>Embargo</span><span class="czerwony">⛔ ${M.embargoNa(s, kto).map(x => esc(narod(x.dla).nazwa)).join(', ')}</span>` : ''}
        <span>Ziemie</span><span>${Math.round(M.ziemie(s, kto) * 100)}%</span>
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
    if (!moje && M.wglad(s, ja, kto)) html += `<h3>🛰️ Zwiad lotniczy</h3><div class="raport" style="font-size:12.5px">
      <div>Skarbiec: <b>${kasa(N.skarb)}</b> · w drodze: ${N.dostawy.length ? N.dostawy.map(d => `${surowiec(d.s)} ${ilosc(d.s, d.ile)}`).join(' ') : 'nic'}</div>
      <div>${Object.keys(M.SUROWCE).map(x => `${surowiec(x)} ${ilosc(x, N.sur[x])}`).join(' · ')}</div>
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
      html += `<h3>Infrastruktura</h3>${zn.length ? `<div class="bud-lista">${Object.entries(wg).map(([typ, ile]) => zb(M.znakBudynku({ typ }), ile, M.BUDYNKI[typ].nazwa)).join('')}</div><div class="opis">Tylko budynki znane ze zwiadów.</div>` : '<div class="opis">Nieznana – zleć zwiad budynków (sekcja Wywiad).</div>'}`;
    }
    if (moje) {
      if (N.budowy.length) html += `<h3>W budowie</h3>` + N.budowy.map(b => `<div class="front"><span>${sym(M.znakBudynku(b), 15)} ${esc(M.BUDYNKI[b.typ].nazwa)}</span><span>${b.za} ${tury(b.za)}</span></div>`).join('');
      if (N.dostawy.length) html += `<h3>Dostawy w drodze</h3>` + N.dostawy.map(d => `<div class="front"><span>${surowiec(d.s)} ${esc(M.SUROWCE[d.s].nazwa)} ${ilosc(d.s, d.ile)}</span><span>${d.za} ${tury(d.za)}</span></div>`).join('');
      const blok = [...M.blokadySurowcow(s, ja)];
      if (blok.length) html += `<div class="uwaga czerwony">⛔ Blokada utrudnia ci zakup: ${blok.map(x => M.SUROWCE[x].nazwa).join(', ')}.</div>`;
    } else {
      const st = [M.wWojnie(s, ja, kto) ? '<span class="znacznik wojna">wojna</span>' : '', M.wSojuszu(s, ja, kto) ? '<span class="znacznik sojusz">sojusz</span>' : '', M.maUmowe(s, ja, kto) ? '<span class="znacznik">handel</span>' : ''].join(' ');
      html += `<div class="kontakty"><div>${st}</div><div class="rzad"><button class="maly" id="t-dyp">${ikona("dyplomacja")} Dyplomacja</button><button class="maly" id="t-neg" ${M.wWojnie(s, ja, kto) ? 'disabled' : ''}>${ikona("stabilnosc")} Negocjuj</button><button class="maly" id="t-op">${ikona("tajne")} Operacje tajne</button>${N.zyje ? `<button class="maly" id="t-spec">${ikona("wojsko")} Operacje specjalne</button>` : ''}<button class="maly wojna" id="t-ult" ${M.wWojnie(s, ja, kto) || M.patron(s, ja) === kto || (M.wSojuszu(s, ja, kto) && M.patron(s, kto) !== ja) ? 'disabled' : ''} title="Zażądaj koncesji pod groźbą ataku">${ikona("dziennik")} Ultimatum</button><button class="maly" id="t-inw" ${M.wWojnie(s, ja, kto) ? 'disabled' : ''} title="Firma zagraniczna w tym państwie – szczegóły w Sklep → Infrastruktura">${sym(M.ZNAKI.inwestycja, 15)} Inwestuj</button>${M.wWojnie(s, ja, kto) ? '<button class="maly wojna" id="t-wojna">⚔ Działania wojenne</button>' : ''}</div></div>`;
    }
    p.innerHTML = html;
    const kontakty = p.querySelector('.kontakty');
    if (kontakty) p.querySelector('.panstwo-naglowek').after(kontakty);
    if ($('#t-spec')) $('#t-spec').onclick = () => wojska(kto);
    obsluzWywiad(p, kto);
    p.querySelectorAll('[data-front]').forEach(el => el.onclick = () => wojna(el.dataset.front));
    p.querySelector('#t-zamknij').onclick = () => {
      if (t) { UI.wybrane = null; renderuj(); }
      else { panelOtwarty = false; renderPanel(); }
    };
    if (!moje) {
      p.querySelector('#t-dyp').onclick = () => dyplomacja(kto);
      p.querySelector('#t-neg').onclick = () => negocjacje(kto);
      p.querySelector('#t-op').onclick = () => sklep('tajne', kto);
      p.querySelector('#t-ult').onclick = () => ultimatum(kto);
      p.querySelector('#t-inw').onclick = () => { celInwestycji = kto; sklep('budowa'); };
      const tw = p.querySelector('#t-wojna'); if (tw) tw.onclick = () => wojna(kto);
    }
  }

  function zwinDziennik(zwin) {
    $('#dziennik').classList.toggle('zwiniety', zwin);
    $('#dziennik-naglowek').setAttribute('aria-expanded', !zwin);
  }
  let tylkoMoje = false;
  function renderDziennik() {
    const s = UI.stan, ja = UI.ja;
    const wpisy = s.dziennik.filter(d => (!d.tylko || d.tylko === ja) && (!tylkoMoje || d.kto.includes(ja))).slice(-80).reverse();
    if (!wpisy.length) { $('#dziennik-lista').innerHTML = '<div class="uwaga">Brak wydarzeń w tym widoku.</div>'; return; }
    $('#dziennik-lista').innerHTML = wpisy.map(d => `<div class="wpis ${d.typ} ${d.kto.includes(ja) ? 'moj' : ''}"><span class="d">${esc(d.d)}</span>${esc(d.tekst)}</div>`).join('');
  }

  // ---- Start ------------------------------------------------------------------
  document.addEventListener('DOMContentLoaded', () => {
    GM.start();
    new ResizeObserver(() => {
      document.documentElement.style.setProperty('--pasek', $('#pasek').offsetHeight + 'px');
    }).observe($('#pasek'));
    $('#centrum').onclick = () => GM.pokaz(M.scen(UI.stan).terytoria[narod(UI.ja).stolica].s);
    const naglowek = $('#dziennik-naglowek');
    naglowek.innerHTML = ikona('dziennik') + 'Dziennik wydarzeń' + ikona('dol');
    $('#dziennik-filtr').onclick = e => {
      tylkoMoje = !tylkoMoje;
      e.currentTarget.textContent = tylkoMoje ? 'Tylko moje' : 'Wszystko';
      e.currentTarget.setAttribute('aria-pressed', tylkoMoje);
      renderDziennik();
    };
    naglowek.onclick = () => {
      const otworz = $('#dziennik').classList.contains('zwiniety');
      if (kompakt.matches && otworz) {
        panelOtwarty = false; UI.wybrane = null; renderuj();
      }
      zwinDziennik(!otworz);
    };
    zwinDziennik(kompakt.matches);
    kompakt.addEventListener('change', () => {
      panelOtwarty = !kompakt.matches;
      zwinDziennik(kompakt.matches);
      if (UI.faza === 'gra' && UI.ja) renderPanel();
    });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || UI.faza !== 'gra') return;
      if (!$('#okno') && $('.legenda-lista:not([hidden])')) { $('[data-co="legenda"]').click(); return; }
      if (!$('#okno') && UI.umocnij) { UI.umocnij = UI.umStart = null; renderuj(); return; }   // koniec stawiania fortyfikacji
      const o = $('#okno');
      if (o && o.querySelector('.zamknij')) zamknijOkno(); else if (!o) { if (kompakt.matches) { panelOtwarty = false; zwinDziennik(true); } UI.wybrane = null; renderuj(); }
    });
    menuStart();
    // mapa w tle menu
    GM.wczytaj(window.SCENARIUSZE['2026']).then(() => { if (UI.faza === 'menu') GM.odswiez(M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 1 })); }).catch(() => {});
  });
})();
