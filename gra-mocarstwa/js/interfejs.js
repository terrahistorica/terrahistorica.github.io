// ============================================================================
//  MOCARSTWA – interfejs (menu, panele, okna, obsługa kliknięć), wersja 2
// ============================================================================
(function () {
  'use strict';
  const M = window.Mocarstwa;
  const GM = window.GraMapa;
  const { ikona, surowiec } = window.IkonyGry;
  const kompakt = matchMedia('(max-width: 900px), (max-height: 530px)');
  const KLUCZ_ZAPISU = 'gra-mocarstwa-zapis-v14';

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
  function bonusHtml(b) {
    return Object.entries(b).map(([k, v]) => `<div class="bonus"><span>${ikona(k)} ${esc(M.DZIALY[k].nazwa)}</span><b class="${v === 0 ? 'wyciszony' : zlyStan(k, v) ? 'czerwony' : 'zielony'}">${v === 0 ? '–' : M.zmiana(k, 0, v)}</b></div>`).join('');
  }
  function dzialyHtml(N) {
    return '<div class="dzialy">' + Object.entries(M.DZIALY).map(([k, D]) => `
      <div class="dzial" title="${esc(D.opis)}"><span class="ik">${ikona(k)}</span><span class="nz">${esc(D.nazwa)}</span>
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
        <div class="stopka"><button id="w-wstecz">← Scenariusze</button><button class="glowny" id="w-start" ${gracze.length ? '' : 'disabled'}>Losuj bonusy ▶</button></div>`;
      o.querySelectorAll('[data-n]').forEach(b => b.onclick = () => przelacz(b.dataset.n));
      o.querySelectorAll('[data-usun]').forEach(b => b.onclick = () => przelacz(b.dataset.usun));
      o.querySelector('#w-wstecz').onclick = wyborScenariusza;
      o.querySelector('#w-start').onclick = () => rozpocznij(scenId, gracze.slice());
    };
    rysuj();
  }

  // Przed grą: każdy gracz wybiera jeden z pięciu wylosowanych zestawów bonusów
  function wyborZestawow(kolejka, potem) {
    const n = kolejka.find(x => narod(x).zestawy);
    if (!n) { potem(); return; }
    const N = narod(n);
    GM.odswiez(UI.stan, { podglad: new Set([n]) });
    const karty = N.zestawy.map((z, i) => (z.ukryty
      ? `<button class="karta zakryta" data-zestaw="${i}"><div class="znak-zap">?</div><div class="hrhr">Duże ryzyko<br>Duża nagroda</div></button>`
      : `<button class="karta" data-zestaw="${i}"><div class="rok">Zestaw ${i + 1}</div><div class="bonusy">${bonusHtml(z.b)}</div></button>`)).join('');
    const o = okno(`
      <div class="wyciszony">Losowanie bonusów przed grą${kolejka.length > 1 ? ' · przekaż komputer graczowi' : ''}</div>
      <h2 style="font-size:24px">${kropka(N.kolor)}${esc(N.nazwa)}</h2>
      <p>Wybierz jeden z pięciu zestawów. Dwie zakryte karty dają większe premie i kary. Ich zawartość poznasz dopiero po wyborze.</p>
      ${N.stale || N.zdolnosc ? `<div class="szansa"><b>To państwo ma zawsze:</b>${N.stale ? `<div class="bonusy">${bonusHtml(N.stale)}</div>` : ''}${zdolnoscHtml(N)}</div>` : ''}
      <div class="zestawy">${karty}</div>`, { klasa: 'szerokie', zamykalne: false });
    o.querySelectorAll('[data-zestaw]').forEach(k => k.onclick = () => {
      const z = N.zestawy[+k.dataset.zestaw];
      M.akcja(UI.stan, n, { typ: 'wybierzZestaw', i: +k.dataset.zestaw });
      if (!z.ukryty) { wyborZestawow(kolejka, potem); return; }
      // zakryty zestaw: pokaż, co się wylosowało
      const o2 = okno(`<div class="wyciszony">Zakryta karta</div>
        <h2 style="font-size:22px">${kropka(N.kolor)}${esc(N.nazwa)} – wylosowany zestaw</h2>
        <div class="bonusy">${bonusHtml(z.b)}</div>
        <div class="stopka"><button class="glowny" id="z-dalej">Dalej ▶</button></div>`, { klasa: 'waskie', zamykalne: false });
      o2.querySelector('#z-dalej').onclick = () => wyborZestawow(kolejka, potem);
    });
  }

  // ---- Przebieg gry ---------------------------------------------------------
  function rozpocznij(scenId, gracze) {
    UI.stan = M.nowaGra({ scenariusz: scenId, gracze });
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
  function rozbudowaHtml() {
    const s = UI.stan, ja = UI.ja, N = narod(ja), maks = M.maxPoziomBudynku();
    if (!N.obiekty.length) return '<div class="uwaga">Nowy budynek to poziom 1 (60% pełnej wartości za 60% ceny). Gdy stanie na mapie, rozbudujesz go tutaj albo po kliknięciu jego znacznika – do poziomu 4.</div>';
    const wiersze = N.obiekty.map((o, i) => ({ o, i })).sort((a, b) => Object.keys(M.BUDYNKI).indexOf(a.o.typ) - Object.keys(M.BUDYNKI).indexOf(b.o.typ) || (b.o.poz || 1) - (a.o.poz || 1)).map(({ o, i }) => {
      const B = M.BUDYNKI[o.typ], poz = o.poz || 1, k = M.kosztRozbudowy(s, ja, i);
      const nie = !k || o.rozb === s.runda || N.skarb < k.pieniadze || Object.entries(k.sur).some(([x, q]) => N.sur[x] < q);
      return `<tr><td>${sym(M.znakBudynku(o))} <b>${esc(B.nazwa)}</b>${o.s ? ' – ' + esc(M.SUROWCE[o.s].nazwa.toLowerCase()) : ''}<div class="opis">${esc(M.nazwaT(s, o.t))}</div></td>
        <td style="white-space:nowrap" title="Poziom ${poz} z ${maks}"><span class="zloty">${'●'.repeat(poz)}</span><span class="wyciszony">${'○'.repeat(maks - poz)}</span></td>
        <td>${esc(M.efektBudynku(o.typ, poz))}${k ? `<div class="opis">po rozbudowie: ${esc(M.efektBudynku(o.typ, k.poziom))}</div>` : ''}</td>
        <td class="akcje">${k ? `<button class="maly" data-rozbuduj="${i}" ${nie ? 'disabled' : ''}>${o.rozb === s.runda ? 'już w tej turze' : `⬆ Poziom ${k.poziom}`}</button><div class="opis">${kosztHtml(k, N)}</div>` : '<span class="wyciszony">najwyższy poziom</span>'}</td></tr>`;
    }).join('');
    return `<h3 class="sekcja">Twoje budynki – rozbudowa</h3><table class="tabela"><thead><tr><th>Budynek</th><th>Poziom</th><th>Co daje</th><th>Rozbudowa</th></tr></thead><tbody>${wiersze}</tbody></table>
      <div class="uwaga">Poziomy dają 60%, 100%, 150% i 225% pełnej wartości budynku. Rozbudowa działa od razu, jeden poziom na turę na budynek. Sabotaż albo nalot zabiera rozbudowanemu budynkowi jeden poziom zamiast go niszczyć.</div>`;
  }

  // Kontyngent od państwa satelickiego: przycisk i pytanie przed wysłaniem prośby
  function przyciskKontyngentu(sat) {
    const s = UI.stan, k = M.kontyngent(s, sat), moze = M.opisKontyngentu(M.mozliwyKontyngent(s, sat));
    if (k) return `<button class="maly" disabled title="Kontyngent już u ciebie służy – wróci za ${Math.max(1, k.do - s.runda)} tur">🪖 Kontyngent</button>`;
    if (!moze) return '<button class="maly" disabled title="To państwo nie ma już wojsk, które mogłoby wysłać">🪖 Kontyngent</button>';
    return `<button class="maly glowny" data-kontyngent="${sat}" title="Satelita wyśle do twojej armii: ${esc(moze)} – na ${M.ZASADY.kontyngent.tury} tur">🪖 Kontyngent</button>`;
  }
  function prosOKontyngent(sat) {
    const s = UI.stan, R = M.ZASADY.kontyngent, moze = M.opisKontyngentu(M.mozliwyKontyngent(s, sat));
    if (M.kontyngent(s, sat) || !moze) return false;
    if (!confirm(`Poprosić ${narod(sat).nazwa} o kontyngent?\n\nDo twojej armii trafi: ${moze}.\nWojska służą u ciebie ${R.tury} tur, potem wracają. Na ten czas ${narod(sat).nazwa} słabnie o tyle samo, a ty utrzymujesz te wojska (zużywają twoje surowce).\n\nRelacje −${R.relacje}. Bunt albo uwolnienie satelity odsyła wojska od razu.`)) return false;
    wykonaj({ typ: 'kontyngent', cel: sat });
    return true;
  }

  function przygotujGre() {
    UI.faza = 'gra';
    pierwszyWidok = true;
    celWojsk = szlakWojsk = celOperacji = celInwestycji = null;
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
      else if (co === 'uwolnij') { if (confirm(`Uwolnić ${narod(arg).nazwa} z zależności? Przestanie płacić trybut.`)) wykonaj({ typ: 'uwolnij', cel: arg }); }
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
  function opisKoncesji(rodzaj, dlaMnie) {
    const R = M.ZASADY.koncesje, kto = dlaMnie ? ['oddajesz', 'przekazujesz', 'zrywasz', 'nie zawrzesz', 'demobilizujesz', 'oddajesz'] : ['oddaje ci', 'przekazuje', 'zrywa', 'nie zawrze', 'demobilizuje', 'oddaje ci'];
    if (rodzaj === 'gospodarcza') return `przez ${R.tury} tur ${kto[0]} ${Math.round(R.podatki * 100)}% podatków i od razu ${kto[1]} część najcenniejszego zapasu surowców (do ${R.surowiec * 1000} t albo ${R.surowiec * 10} kg)`;
    if (rodzaj === 'polityczna') return `${kto[2]} wszystkie sojusze i przez ${R.tury} tur ${kto[3]} nowych; rosną obce wpływy${dlaMnie ? '' : ', a twoja dyplomacja zyskuje pół kroku'}`;
    return `${kto[4]} część wojsk (każdy rodzaj −1/2 kroku) i na ${R.tury} tur ${kto[5]} bazy${dlaMnie ? ' (jego wojska +10% siły, tracisz premię obrońcy przeciw niemu)' : ': twoje wojska +' + Math.round(R.bazy * 100) + '% siły, a on traci premię obrońcy przeciw tobie'}`;
  }
  function opisPropozycji(p) {
    const s = UI.stan;
    if (p.typ === 'sojusz') return 'proponuje <b>sojusz</b>';
    if (p.typ === 'pakt') return `proponuje <b>pakt o nieagresji</b> <span class="wyciszony">(na ${M.ZASADY.pakt.tury} tur: żadnej wojny między wami, relacje rosną co turę)</span>`;
    if (p.typ === 'pokoj') return p.satelita === p.do ? 'proponuje <b>pokój pod warunkiem, że zostaniesz jego państwem satelickim</b> <span class="wyciszony">(trybut 20% podatków, koniec twoich sojuszy, żadnych własnych wojen)</span>'
      : p.satelita === p.od ? 'proponuje <b>pokój i oddaje się w zależność</b> – zostanie twoim państwem satelickim' : 'proponuje <b>pokój</b>';
    if (p.typ === 'ultimatum') return `<b class="czerwony">stawia ultimatum: ${esc(M.KONCESJE[p.rodzaj].nazwa.toLowerCase())}</b> – ${esc(opisKoncesji(p.rodzaj, true))}.
      <span class="wyciszony">Odmowa: relacje −${M.ZASADY.koncesje.odmowa}, może wypowiedzieć wojnę (ma przewagę ×${M.liczba(M.przewaga(s, p.od, p.do), 1)}); twoje poparcie lekko wzrośnie. Brak odpowiedzi = odmowa.</span>`;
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

  // Początek tury: co przyszło, co się wydarzyło, propozycje – potem kontrakty surowcowe
  function raportTury(n) {
    const s = UI.stan, N = narod(n);
    const od = UI.widziane[n];
    const wpisy = od === undefined ? [] : s.dziennik.filter(d => d.nr > od && d.typ !== 'info' && (d.tylko ? d.tylko === n : d.kto.includes(n) || d.typ === 'zadanie'));
    UI.widziane[n] = s.dziennikNr;
    const o = okno(`<h2>${ikona("kalendarz")} ${M.data(s)} <small>Raport kwartalny</small></h2>
      <h3 class="sekcja">${esc(N.nazwa)} · tura ${s.runda}</h3>
      <div class="raport">${N.raport.map(t => `<div class="${/^(⚠|🌪)/.test(t) ? 'czerwony' : /^✨/.test(t) ? 'zielony' : ''}">${esc(t)}</div>`).join('')}${M.kryzys(s) ? `<div class="zloty">🌍 Trwa: ${esc(M.kryzys(s).nazwa)}${M.kryzys(s).c ? ' (' + esc(M.CIESNINY[M.kryzys(s).c].nazwa) + ')' : ''} – ${esc(M.kryzys(s).opis)}.</div>` : ''}</div>
      ${propozycjeHtml(s, n)}
      ${wpisy.length ? `<h3 class="sekcja">Co się wydarzyło</h3><div class="raport">${wpisy.slice(-20).map(d => `<div class="${d.typ === 'tajne' ? 'zloty' : ''}">${esc(d.d)} · ${esc(d.tekst)}</div>`).join('')}</div>` : ''}
      ${N.zad ? `<h3 class="sekcja">Zadania – ${N.zad.pkt} / ${M.ZASADY.zadania.cel} pkt</h3><div class="raport">${zadaniaSkrot(n)}</div>` : ''}
      <div class="stopka"><button data-zamknij>Zamknij</button>${N.zad ? `<button id="r-zad">${ikona("zadania")} Zadania</button>` : ''}<button class="glowny" id="r-karty">${ikona("karty")} Kontrakty</button></div>`, { klasa: 'srednie' });
    if (N.zad) o.querySelector('#r-zad').onclick = () => oknoZadan();
    obsluzPropozycje(o);
    o.querySelector('#r-karty').onclick = () => oknoKart();
  }

  // ---- Zadania ------------------------------------------------------------------
  const pasekZadania = p => `<span class="poziom zad"><span style="width:${Math.round(p * 100)}%"></span></span>`;
  const aktywneZadania = N => (N.zad ? [N.zad.duze].concat(N.zad.male).filter(Boolean) : []);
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
      ${Zd.duze ? karta(Zd.duze) : '<div class="zadanie duze zrobione">✔ Zadanie główne wykonane</div>'}
      <div class="zad-male">${Zd.male.map((z, i) => (z ? karta(z, i) : '')).join('')}</div>
      ${Zd.zrobione.length ? `<h3 class="sekcja">Wykonane</h3><div class="raport">${Zd.zrobione.map(z => `<div>✔ ${esc(z.nazwa)} <span class="zloty">+${z.pkt}</span> <span class="wyciszony">· tura ${z.r}</span></div>`).join('')}</div>` : ''}
      ${rywale.length ? `<h3 class="sekcja">Rywale</h3><div class="zad-rywale">${rywale.map(n => `<span>${kropka(narod(n).kolor)}${esc(narod(n).nazwa)} <b>${narod(n).zad.pkt}</b></span>`).join('')}</div>` : ''}`, {});
    o.querySelectorAll('[data-wymien]').forEach(b => b.onclick = () => { wykonaj({ typ: 'wymienZadanie', i: +b.dataset.wymien }); oknoZadan(); });
  }

  function koniecTury() {
    if (UI.faza !== 'gra' || !UI.ja) return;
    M.akcja(UI.stan, UI.ja, { typ: 'koniecTury' });
    UI.wybrane = null; UI.ja = null;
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

  function klikMapy(tid, latlng) {
    if (UI.faza !== 'gra') return;
    const N = UI.ja && narod(UI.ja);
    // gotowy budynek czeka na miejsce: kliknięcie na własnej ziemi stawia znacznik
    if (N && N.czeka.length) {
      if (!tid || !latlng || UI.stan.t[tid].w !== UI.ja) { komunikat('Wybierz miejsce na terenie swojego państwa.', 'blad'); return; }
      wykonaj({ typ: 'postaw', i: 0, t: tid, p: [latlng.lat, ((latlng.lng + 540) % 360) - 180] });
      return;
    }
    UI.wybrane = tid || null;
    renderuj();
  }

  // pasek nad mapą: „wskaż miejsce dla gotowego budynku”
  function renderBaner() {
    const b = $('#baner'), N = narod(UI.ja);
    $('#map').classList.toggle('stawianie', N.czeka.length > 0);
    if (!N.czeka.length) { b.hidden = true; return; }
    const x = N.czeka[0], B = M.BUDYNKI[x.typ];
    b.hidden = false;
    b.innerHTML = `🏗️ Gotowe: <b>${sym(M.znakBudynku(x))} ${esc(B.nazwa)}${x.s ? ' (' + esc(M.SUROWCE[x.s].nazwa) + ')' : ''}</b> – kliknij na mapie miejsce na terenie swojego państwa${N.czeka.length > 1 ? ` <span class="wyciszony">(w kolejce jeszcze ${N.czeka.length - 1})</span>` : ''}
      <button class="maly" id="baner-auto">Postaw w stolicy</button>`;
    $('#baner-auto').onclick = () => wykonaj({ typ: 'postaw', i: 0, t: N.stolica, p: M.scen(UI.stan).terytoria[N.stolica].s });
  }

  // ---- Kontrakty surowcowe --------------------------------------------------------
  // Zakładki: rynek (oferty eksporterów), moje kontrakty, oferta eksportu, czarny rynek
  let zakKontr = 'rynek', surKontr = 'ropa';
  function oknoKart(zak, sur) {
    if (typeof zak === 'string') zakKontr = zak;
    if (typeof sur === 'string' && M.SUROWCE[sur]) surKontr = sur;
    const s = UI.stan, ja = UI.ja, N = narod(ja), R = M.ZASADY, K = R.kontrakty;
    const zuz = M.zuzycie(s, ja).razem, wyd = M.wydobycie(s, ja), cap = M.pojemnosc(s, ja);
    const moje = M.kontraktyNarodu(s, ja), sprzedaje = M.kontraktySprzedazy(s, ja), limit = M.limitKontraktow(s, ja);
    const szlakBlok = M.szlakZablokowany(s, ja), blok = M.blokadySurowcow(s, ja);
    const naTure = moje.reduce((a, k) => a + k.ile * k.cena, 0);
    const jedn = x => (M.jednostkaSurowca(x) === 't' ? '1000 t' : '10 kg');
    const bilans = x => (wyd[x] || 0) + M.zKontraktow(s, ja, x) - (zuz[x] || 0);
    const plus = (v, x) => `<span class="${v > 0 ? 'zielony' : v < 0 ? 'czerwony' : 'wyciszony'}">${v > 0 ? '+' : v < 0 ? '−' : ''}${ilosc(x, Math.abs(Math.round(v * 10) / 10))}</span>`;
    const zloze = x => { const r = M.zloze(s, ja, x); return `<span class="${r >= 4 ? 'zielony' : r === 0 ? 'czerwony' : ''}" title="Wielkość złoża decyduje o wydajności twoich kopalń tego surowca">${esc(R.zloza.nazwy[r])}${r ? ` ×${String(M.mnoznikZloza(s, ja, x)).replace('.', ',')}` : ''}</span>`; };
    const zakladki = [['rynek', '🌍 Rynek'], ['moje', `📦 Moje kontrakty (${moje.length}/${limit})`], ['eksport', `🚢 Eksport${sprzedaje.length ? ` (${sprzedaje.length})` : ''}`], ['czarny', '🕶 Czarny rynek']];
    let tresc = '';

    if (zakKontr === 'rynek') {
      const x = surKontr, S = M.SUROWCE[x];
      const oferty = M.ofertyKontraktow(s, ja, x).sort((a, b) => (!!a.odmowa - !!b.odmowa) || (!a.wolne - !b.wolne) || a.cena - b.cena || b.wolne - a.wolne);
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
            <label>na turę <input type="number" min="1" max="${o.wolne}" value="${Math.min(o.wolne, potrzeba)}" data-ile></label>
            <label>przez <select data-tury>${ceny.map(([t, c]) => `<option value="${t}" data-cena="${c}">${t} tur – ${kasa(c)}</option>`).join('')}</select></label>
            <button class="glowny maly" data-podpisz ${mozna ? '' : 'disabled'}>Podpisz</button><div class="opis" data-koszt></div></div>`}</td></tr>`;
      }).join('');
      tresc = `<div class="surowce-wybor">${Object.keys(M.SUROWCE).map(k => `<button data-sur-k="${k}" class="${k === x ? 'aktywna' : ''}" title="${esc(M.SUROWCE[k].nazwa)}: w magazynie ${ilosc(k, N.sur[k])}, bilans na turę ${bilans(k) >= 0 ? '+' : '−'}${ilosc(k, Math.abs(Math.round(bilans(k) * 10) / 10))}">${surowiec(k)}<span>${esc(M.SUROWCE[k].nazwa)}</span><small class="${bilans(k) < 0 ? 'czerwony' : 'wyciszony'}">${ilosc(k, N.sur[k])}</small></button>`).join('')}</div>
        <div class="siatka kontrakt-bilans"><span>Magazyn</span><span>${ilosc(x, N.sur[x])} / ${ilosc(x, cap)}</span><span>W drodze</span><span>${ilosc(x, M.wDrodze(s, ja, x))}</span>
          <span>Zużycie na turę</span><span>${ilosc(x, zuz[x] || 0)}</span><span>Wydobycie na turę</span><span>${ilosc(x, Math.round((wyd[x] || 0) * 100) / 100)}</span>
          <span>Z kontraktów na turę</span><span>${ilosc(x, M.zKontraktow(s, ja, x))}</span><span>Bilans na turę</span><span>${plus(bilans(x), x)}</span>
          <span>Twoje złoże</span><span>${zloze(x)}</span><span>Cena bazowa</span><span>${kasa(S.cena)} / ${jedn(x)}</span></div>
        ${blok.has(x) && !szlakBlok ? `<div class="czerwony" style="font-size:12px;margin-bottom:6px">⛔ Blokada: dostawy tego surowca zza morza są droższe o ${Math.round((R.blokadaCena - 1) * 100)}% i płyną o turę dłużej.</div>` : ''}
        ${wiersze ? `<table class="tabela"><thead><tr><th>Dostawca</th><th>Wolne na turę</th><th>Cena</th><th>Kontrakt</th></tr></thead><tbody>${wiersze}</tbody></table>` : '<div class="uwaga">Nikt nie eksportuje teraz tego surowca. Zostaje czarny rynek albo własna kopalnia.</div>'}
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
          <td><div class="kontrakt-form" data-eksport="${x}"><label>na turę <input type="number" min="${sprzedane}" max="${K.eksportMax}" value="${e.ile}" data-ile></label>
            <button class="maly" data-ustaw>Ustaw</button>
            <select data-zakaz-dodaj title="Państwo z tej listy nie podpisze z tobą kontraktu na ten surowiec"><option value="">nie sprzedawaj…</option>${inne.filter(y => !e.zakaz.includes(y)).map(y => `<option value="${y}">${esc(narod(y).nazwa)}</option>`).join('')}</select></div>
            ${e.zakaz.length ? `<div class="opis">nie sprzedajesz: ${e.zakaz.map(y => `<button class="maly" data-zakaz-usun="${x}:${y}" title="Usuń z listy">${esc(narod(y).nazwa)} ✕</button>`).join(' ')}</div>` : ''}</td>
          <td>${kupcy.length ? kupcy.map(k => `<div>${kropka(narod(k.dla).kolor)}${esc(narod(k.dla).nazwa)}: <b>${ilosc(x, k.ile)}</b> po ${kasa(k.cena)}, jeszcze ${k.zostalo} ${tury(k.zostalo)} <button class="maly wojna" data-zerwij-k="${k.id}" title="Zerwanie: płacisz kupcowi karę (wartość ${K.kara} dostaw), relacje −${K.relacjeZerwania}">Zerwij</button></div>`).join('') : '<span class="wyciszony">brak kupców</span>'}</td></tr>`;
      }).join('');
      tresc = `<table class="tabela"><thead><tr><th>Surowiec</th><th>Magazyn</th><th>Oferta eksportu</th><th>Podpisane kontrakty</th></tr></thead><tbody>${wiersze}</tbody></table>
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
    o.querySelectorAll('[data-oferta]').forEach(f => {
      const ile = f.querySelector('[data-ile]'), sel = f.querySelector('[data-tury]'), koszt = f.querySelector('[data-koszt]'), b = f.querySelector('[data-podpisz]');
      const licz = () => { const q = Math.max(0, Math.floor(+ile.value || 0)), c = +sel.selectedOptions[0].dataset.cena; koszt.textContent = q ? `${kasa(q * c)} na turę, razem ${kasa(q * c * +sel.value)}` : ''; if (!b.dataset.blok) b.disabled = !q || q > +ile.max || N.skarb < q * c; };
      if (b.disabled) b.dataset.blok = '1';
      ile.oninput = sel.onchange = licz; licz();
      b.onclick = () => { wykonaj({ typ: 'kontrakt', od: f.dataset.oferta, s: surKontr, ile: +ile.value, tury: +sel.value }); oknoKart(); };
    });
    o.querySelectorAll('[data-zerwij-k]').forEach(b => b.onclick = () => {
      const k = s.kontrakty.find(x => x.id === +b.dataset.zerwijK); if (!k) return;
      const kara = Math.min(N.skarb, Math.round(K.kara * k.ile * k.cena * 10) / 10), druga = narod(k.dla === ja ? k.od : k.dla).nazwa;
      if (confirm(`Zerwać kontrakt (${M.SUROWCE[k.s].nazwa}, ${druga})?\n\nZapłacisz karę ${kasa(kara)}, a relacje spadną o ${K.relacjeZerwania}.`)) { wykonaj({ typ: 'zerwijKontrakt', id: k.id }); oknoKart(); }
    });
    const zakazy = x => ((N.eksport || {})[x] || {}).zakaz || [];
    o.querySelectorAll('[data-eksport]').forEach(f => {
      const x = f.dataset.eksport, ile = () => +f.querySelector('[data-ile]').value;
      f.querySelector('[data-ustaw]').onclick = () => { wykonaj({ typ: 'eksport', s: x, ile: ile(), zakaz: zakazy(x) }); oknoKart(); };
      f.querySelector('[data-zakaz-dodaj]').onchange = e => { if (e.target.value) { wykonaj({ typ: 'eksport', s: x, ile: ile(), zakaz: zakazy(x).concat(e.target.value) }); oknoKart(); } };
    });
    o.querySelectorAll('[data-zakaz-usun]').forEach(b => b.onclick = () => { const [x, y] = b.dataset.zakazUsun.split(':'); wykonaj({ typ: 'eksport', s: x, ile: ((N.eksport || {})[x] || {}).ile || 0, zakaz: zakazy(x).filter(z => z !== y) }); oknoKart(); });
    o.querySelectorAll('[data-czarny]').forEach(b => b.onclick = () => { const [x, q] = b.dataset.czarny.split(':'); wykonaj({ typ: 'czarnyRynek', s: x, ile: +q }); oknoKart(); });
    o.querySelector('#k-sklep').onclick = () => sklep();
  }

  // ---- Sklep ------------------------------------------------------------------------
  let zakladka = 'rozwoj', celOperacji = null;
  function sklep(z, cel) {
    if (z) zakladka = z;
    if (cel) celOperacji = cel;
    const s = UI.stan, ja = UI.ja, N = narod(ja);
    const tabs = [['rozwoj', 'Rozwój działów'], ['budowa', 'Infrastruktura'], ['tajne', 'Operacje tajne'], ['surowce', 'Surowce']];
    let tresc = '';
    if (zakladka === 'rozwoj') {
      tresc = `<table class="tabela"><thead><tr><th>Dział</th><th>Stan</th><th>Pełny krok</th><th>Tani program <small>(raz na turę)</small></th></tr></thead><tbody>` + Object.entries(M.DZIALY).map(([k, D]) => {
        const koszt = M.kosztRozwoju(s, ja, k), kp = M.kosztProgramu(s, ja, k);
        const brak = !koszt || N.skarb < koszt.pieniadze || Object.entries(koszt.sur).some(([x, q]) => N.sur[x] < q);
        const maly = M.zmiana(k, 0, (D.minus ? -1 : 1) * M.ZASADY.program.czesc);
        return `<tr><td>${ikona(k)} <b>${esc(D.nazwa)}</b><div class="opis">${esc(D.opis)}</div></td>
          <td style="white-space:nowrap">${pasek(k, N.d[k])} <b class="${zlyStan(k, N.d[k]) ? 'czerwony' : ''}">${stanDzialu(N, k)}</b></td>
          <td><button class="maly" data-rozwin="${k}" ${brak ? 'disabled' : ''}>${!koszt ? (D.minus ? 'brak' : 'maks.') : D.minus ? `Obniż ${M.zmiana(k, N.d[k], N.d[k] - 1)}` : `Rozwiń ${M.zmiana(k, N.d[k], N.d[k] + 1)}`}</button>
            <div class="opis">${koszt ? kosztHtml(koszt, N) : ''}</div></td>
          <td><button class="maly" data-program="${k}" ${kp === null || N.prog[k] || N.skarb < kp ? 'disabled' : ''}>${N.prog[k] ? 'już w tej turze' : kp === null ? '–' : `${esc(M.PROGRAMY[k])}: ${maly}`}</button>
            <div class="opis">${kp !== null && !N.prog[k] ? `<span class="kz ${N.skarb < kp ? 'czerwony' : ''}">${ikona("skarb")} ${kasa(kp)}</span> · bez surowców` : ''}</div></td></tr>`;
      }).join('') + '</tbody></table><div class="uwaga">Pełny krok można kupować dowolnie wiele razy w turze (każdy kolejny jest droższy). Tani program to 1/5 kroku za samą gotówkę – po jednym na dział w każdej turze. Czerwony koszt = tego ci brakuje.</div>';
    } else if (zakladka === 'budowa') {
      const pierwszyMaly = Object.keys(M.BUDYNKI).find(t => M.BUDYNKI[t].maly);
      tresc = `<table class="tabela"><thead><tr><th>Obiekt</th><th>Masz</th><th>Budowa od zera</th><th>Odkup od inwestorów</th></tr></thead><tbody>` + Object.entries(M.BUDYNKI).map(([typ, B]) => {
        const kb = M.kosztBudowy(s, ja, typ, 'budowa'), kk = M.kosztBudowy(s, ja, typ, 'kupno');
        const ile = M.liczbaBudynkow(s, ja, typ), wBud = N.budowy.filter(b => b.typ === typ).length;
        const pelne = B.max && ile + wBud >= B.max;
        const nb = pelne || N.skarb < kb.pieniadze || Object.entries(kb.sur).some(([x, q]) => N.sur[x] < q);
        const wybor = B.wybor ? `<div><select data-sur="${typ}" title="Wydajność kopalni zależy od wielkości twojego złoża; bez złoża kopalni nie zbudujesz">${Object.entries(M.SUROWCE).map(([x, S]) => { const r = M.zloze(s, ja, x), w = Math.round((typ === 'szyb' ? M.wydobycieSzybu(x) : S.wydobycie) * M.mnoznikZloza(s, ja, x) * 100) / 100;
          return `<option value="${x}" ${r ? '' : 'disabled'}>${esc(S.nazwa)} – ${r ? `złoże ${M.ZASADY.zloza.nazwy[r]}, +${ilosc(x, w)} na turę` : 'brak złoża'}</option>`; }).join('')}</select></div>` : '';
        const naglowek = typ === pierwszyMaly ? '<tr class="grupa"><td colspan="4">Małe budynki – tanie, gotowe w 1 turę, mniejsze korzyści</td></tr>' : '';
        return `${naglowek}<tr><td>${sym(M.znakBudynku({ typ }))} <b>${esc(B.nazwa)}</b><div class="opis">${esc(B.opis)}${B.max ? ` · najwyżej ${B.max}` : ''}</div>${wybor}</td>
          <td>${ile}${wBud ? ` <small class="wyciszony">(+${wBud} w budowie)</small>` : ''}</td>
          <td><button class="maly" data-buduj="${typ}:budowa" ${nb ? 'disabled' : ''}>Buduj · ${kb.tury} ${tury(kb.tury)}</button><div class="opis">${kosztHtml(kb, N)}</div></td>
          <td>${kk ? `<button class="maly" data-buduj="${typ}:kupno" ${pelne || N.skarb < kk.pieniadze ? 'disabled' : ''}>Odkup · 1 turę</button><div class="opis">${kosztHtml(kk, N)}</div>` : '<span class="wyciszony">–</span>'}</td></tr>`;
      }).join('') + '</tbody></table>'
        + rozbudowaHtml()
        + (N.budowy.length ? `<div class="uwaga">W budowie: ${N.budowy.map(b => `${sym(M.znakBudynku(b), 15)} ${esc(M.BUDYNKI[b.typ].nazwa)}${b.s ? ' (' + esc(M.SUROWCE[b.s].nazwa) + ')' : ''} – za ${b.za} ${tury(b.za)}`).join(' · ')}</div>` : '')
        + firmyZagraniczne();
    } else if (zakladka === 'tajne') {
      if (!celOperacji || !narod(celOperacji) || !narod(celOperacji).zyje || celOperacji === ja) celOperacji = zywi(ja)[0];
      const C = narod(celOperacji), szansa = M.szansaOperacji(s, ja, celOperacji), limit = M.limitOperacji(s, ja);
      const zablok = N.ops.length >= M.ZASADY.operacjiMax;
      tresc = `<div class="rzad" style="margin-bottom:8px"><span>Cel:</span><select id="op-cel" style="flex:1">${opcjeNarodow(ja, celOperacji)}</select></div>
        <div class="szansa">Szansa powodzenia: <b class="${szansa >= 0.5 ? 'zielony' : 'czerwony'}">${Math.round(szansa * 100)}%</b>
          <span class="wyciszony">– twój wywiad zagraniczny: ${stanDzialu(N, 'wywiadZ')}, kontrwywiad celu: ${stanDzialu(C, 'wywiadW')}${C.d.wplywy ? `, obce wpływy u celu: ${M.fmtDzial('wplywy', C.d.wplywy, true)}` : ''}</span><br>
          Operacje w tej turze: <b>${N.ops.length}</b> <span class="wyciszony">– pierwsze ${limit} w zwykłej cenie, każda kolejna droższa o ${Math.round(M.ZASADY.operacjaDoplata * 100)}% (najwyżej ${M.ZASADY.operacjiMax} na turę)</span></div>
        <table class="tabela"><tbody>` + Object.entries(M.OPERACJE).map(([r, O]) => {
          const koszt = M.kosztOperacji(s, ja, r);
          const nie = zablok || N.skarb < koszt || (r === 'kradziez' && C.d.technologia <= N.d.technologia);
          return `<tr><td>${O.ikona} <b>${esc(O.nazwa)}</b><div class="opis">${esc(O.opis)}</div></td><td class="${N.skarb < koszt ? 'czerwony' : ''}" style="white-space:nowrap">${ikona("skarb")} ${kasa(koszt)}</td>
            <td class="akcje"><button class="maly wojna" data-op="${r}" ${nie ? 'disabled' : ''}>Zleć</button></td></tr>`;
        }).join('') + `</tbody></table>${opozycjaHtml()}<div class="uwaga">Nieudana operacja często zdradza sprawcę (relacje −40, także gorsze stosunki z sojusznikami celu). Udana zwykle pozostaje anonimowa – chyba że cel ma silny wywiad wewnętrzny.</div>`;
    } else {
      const zuz = M.zuzycie(s, ja), cap = M.pojemnosc(s, ja), wyd = M.wydobycie(s, ja), blok = M.blokadySurowcow(s, ja), mob = M.ZASADY.mobilizacja, kosztMob = M.kosztMobilizacji(s, ja);
      tresc = `<table class="tabela"><thead><tr><th>Surowiec</th><th>Zapas (magazyn)</th><th>Zużycie / turę</th><th>Wydobycie</th><th>W drodze</th><th>Sprzedaż</th></tr></thead><tbody>` + Object.entries(M.SUROWCE).map(([x, S]) => {
        const dost = N.dostawy.filter(d => d.s === x).map(d => `${d.ile} za ${d.za} ${tury(d.za)}`).join(', ');
        return `<tr><td>${surowiec(x)} <b>${esc(S.nazwa)}</b>${blok.has(x) ? ' <span class="czerwony" title="blokada cieśniny">⛔</span>' : ''}</td><td><b>${ilosc(x, N.sur[x])}</b> <small class="wyciszony">z ${ilosc(x, cap)}</small></td>
          <td>${zuz.razem[x] ? `${ilosc(x, zuz.razem[x])} <small class="wyciszony">(obywatele ${ilosc(x, zuz.cyw[x] || 0)}, wojsko ${ilosc(x, zuz.woj[x] || 0)})</small>` : '–'}</td>
          <td>${wyd[x] ? '+' + ilosc(x, wyd[x]) : '–'}</td><td>${N.dostawy.filter(d => d.s === x).map(d => `${ilosc(x, d.ile)} za ${d.za} ${tury(d.za)}`).join(', ') || '–'}</td>
          <td class="akcje"><button class="maly" data-sprzedaj="${x}:5" ${N.sur[x] < 5 ? 'disabled' : ''}>${ilosc(x, 5)} za ${kasa(5 * M.cenaSprzedazy(s, ja, x))}</button><button class="maly" data-sprzedaj="${x}:${N.sur[x]}" ${N.sur[x] < 1 ? 'disabled' : ''}>wszystko</button></td></tr>`;
      }).join('') + `</tbody></table>
        <div class="szansa"><b>🪖 Mobilizacja</b> – siła wojska +${Math.round((mob.premia - 1) * 100)}% do końca tej tury (przydatne w czasie wojny). Koszt: ${Object.keys(kosztMob.sur).length ? kosztHtml(kosztMob, N) : 'za darmo'}
          <button class="maly" id="s-mob" style="margin-left:8px" ${N.mob === s.runda || Object.entries(kosztMob.sur).some(([x, q]) => N.sur[x] < q) ? 'disabled' : ''}>${N.mob === s.runda ? 'trwa' : 'Ogłoś'}</button></div>
        <div class="szansa"><b>🏦 Bank złota</b> – złoto odłożone w banku drożeje o ${M.liczba(M.ZASADY.bank.procent * 100, 1)}% co turę. Premię dostajesz tylko przy sprzedaży prosto z banku; złoto wypłacone do magazynu (np. na rozwój dyplomacji) ją traci.<br>
          W banku: <b>${ilosc('zloto', N.bank.ile)}</b>${N.bank.ile ? ` · premia <b class="zielony">+${Math.round(N.bank.premia * 100)}%</b> · wartość przy sprzedaży <b>${kasa(M.wartoscBanku(s, ja))}</b>` : ''} · w magazynie: ${ilosc('zloto', N.sur.zloto)}
          <div class="rzad" style="margin-top:6px">
            <button class="maly" data-bank="bankWplac:5" ${N.sur.zloto < 5 ? 'disabled' : ''}>Wpłać ${ilosc('zloto', 5)}</button>
            <button class="maly" data-bank="bankWplac:${N.sur.zloto}" ${N.sur.zloto < 1 ? 'disabled' : ''}>Wpłać wszystko</button>
            <button class="maly" data-bank="bankSprzedaj:5" ${N.bank.ile < 5 ? 'disabled' : ''}>Sprzedaj ${ilosc('zloto', 5)} za ${kasa(M.wartoscBanku(s, ja, 5))}</button>
            <button class="maly" data-bank="bankSprzedaj:${N.bank.ile}" ${N.bank.ile < 1 ? 'disabled' : ''}>Sprzedaj wszystko</button>
            <button class="maly" data-bank="bankWyplac:${N.bank.ile}" ${N.bank.ile < 1 ? 'disabled' : ''}>Wypłać do magazynu (bez premii)</button>
          </div></div>
        <div class="szansa"><b>🏭 Przerób uranu i kobaltu</b> – każdy projekt raz na turę.
          <table class="tabela" style="margin-top:4px"><tbody>${Object.entries(M.PRZEROB).map(([r, P]) => {
            const k = { pieniadze: Math.round(P.koszt * (1 + M.ZASADY.doplataKorupcja * N.d.korupcja) * 10) / 10, sur: P.sur };
            const powod = N.przerob.includes(r) ? 'już w tej turze' : P.max && N.glowice >= P.max ? `masz ${P.max}` : N.skarb < k.pieniadze || Object.entries(k.sur).some(([x, q]) => N.sur[x] < q) ? 'nie stać cię' : '';
            return `<tr><td>${P.ikona} <b>${esc(P.nazwa)}</b>${r === 'glowica' && N.glowice ? ` <span class="wyciszony">(masz ${N.glowice})</span>` : ''}<div class="opis">${esc(P.opis)}</div></td><td>${kosztHtml(k, N)}</td>
              <td class="akcje"><button class="maly" data-przerob="${r}" ${powod ? 'disabled' : ''}>${powod || 'Uruchom'}</button></td></tr>`;
          }).join('')}</tbody></table></div>
        <div class="uwaga">Surowce kupujesz w kontraktach (przycisk „Kontrakty”). Zwykła sprzedaż daje ${Math.round(M.cenaSprzedazy(s, ja, 'wegiel') / M.SUROWCE.wegiel.cena * 100)}% zwykłej ceny (złoto ${Math.round(M.cenaSprzedazy(s, ja, 'zloto') / M.SUROWCE.zloto.cena * 100)}% – dobrze trzyma wartość). Możesz je też przekazać innemu państwu albo wymienić w negocjacjach (🤝 Dyplomacja). Gdy zabraknie surowców dla obywateli, spada stabilność; gdy dla wojska – walczy z połową siły.</div>`;
    }
    const o = okno(`<h2>${ikona("sklep")} Sklep <small class="wyciszony" style="font-size:14px;font-weight:400">· skarbiec ${ikona("skarb")} ${kasa(N.skarb)}</small></h2>
      <div class="zakladki">${tabs.map(([k, n]) => `<button data-zak="${k}" class="${k === zakladka ? 'aktywna' : ''}">${ikona(k)} ${n}</button>`).join('')}</div>${tresc}`, { klasa: 'szerokie' });
    o.querySelectorAll('[data-zak]').forEach(b => b.onclick = () => sklep(b.dataset.zak));
    o.querySelectorAll('[data-rozwin]').forEach(b => b.onclick = () => { wykonaj({ typ: 'rozwin', dzial: b.dataset.rozwin }); sklep(); });
    o.querySelectorAll('[data-rozbuduj]').forEach(b => b.onclick = () => { wykonaj({ typ: 'rozbuduj', i: +b.dataset.rozbuduj }); sklep(); });
    const inwB = o.querySelector('#inw-kup');
    if (inwB) {
      o.querySelector('#inw-cel').onchange = e => { celInwestycji = e.target.value; };
      inwB.onclick = () => { celInwestycji = o.querySelector('#inw-cel').value; wykonaj({ typ: 'inwestuj', cel: celInwestycji }); sklep(); };
    }
    o.querySelectorAll('[data-buduj]').forEach(b => b.onclick = () => {
      const [typ, tryb] = b.dataset.buduj.split(':');
      const wybor = o.querySelector(`[data-sur="${typ}"]`);
      wykonaj({ typ: 'buduj', budynek: typ, tryb, s: wybor ? wybor.value : null });
      sklep();
    });
    const opB = o.querySelector('#opo-przycisk');
    if (opB) opB.onclick = () => { wykonaj({ typ: opB.dataset.stop ? 'opozycjaStop' : 'opozycja', cel: celOperacji }); sklep(); };
    o.querySelectorAll('[data-opo-stop]').forEach(b => b.onclick = () => { wykonaj({ typ: 'opozycjaStop', cel: b.dataset.opoStop }); sklep(); });
    const sel = o.querySelector('#op-cel');
    if (sel) sel.onchange = () => sklep('tajne', sel.value);
    o.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { wykonaj({ typ: 'operacja', rodzaj: b.dataset.op, cel: celOperacji }); sklep(); });
    o.querySelectorAll('[data-sprzedaj]').forEach(b => b.onclick = () => { const [x, ile] = b.dataset.sprzedaj.split(':'); wykonaj({ typ: 'sprzedaj', s: x, ile: +ile }); sklep(); });
    o.querySelectorAll('[data-program]').forEach(b => b.onclick = () => { wykonaj({ typ: 'program', dzial: b.dataset.program }); sklep(); });
    o.querySelectorAll('[data-przerob]').forEach(b => b.onclick = () => { wykonaj({ typ: 'przerob', rodzaj: b.dataset.przerob }); sklep(); });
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
  function dyplomacja(skupNa) {
    const s = UI.stan, ja = UI.ja, N = narod(ja);
    if (skupNa) { filtrDyp = 'wszystkie'; szukajDyp = narod(skupNa).nazwa; }
    const sasiedzi = new Set(M.sasiedniNarody(s, ja));
    const rank = M.ranking(s);
    const top = new Set(rank.slice(0, 12).map(r => r.id));
    let lista = rank.filter(r => r.id !== ja);
    if (filtrDyp === 'wazne') lista = lista.filter(r => sasiedzi.has(r.id) || top.has(r.id) || M.wSojuszu(s, ja, r.id) || M.wWojnie(s, ja, r.id) || M.maUmowe(s, ja, r.id));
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
        + (M.opozycjaNarodu(s, ja).includes(r.id) ? '<span class="znacznik" title="Finansujesz tu opozycję">🔥 opozycja</span>' : '');
      const akcje = wojna
        ? `<button class="maly wojna" data-atak="${r.id}">⚔ Działania wojenne</button><button class="maly" data-pokoj="${r.id}" ${czeka ? 'disabled' : ''}>🕊 Pokój</button>`
        : `${soj ? `<button class="maly glowny" data-prosba="${r.id}" ${N.prosby[r.id] && s.runda - N.prosby[r.id] < M.ZASADY.prosba.tury ? 'disabled title="Niedawno prosiłeś o pomoc"' : 'title="Sojusznik da pieniądze i brakujący surowiec, a w czasie wojny stanie po twojej stronie"'}>🆘 Poproś o pomoc</button>${mojSat ? `${przyciskKontyngentu(r.id)}<button class="maly" data-uwolnij="${r.id}">Uwolnij</button>` : mojPat ? '' : `<button class="maly" data-zerwij="${r.id}">Zerwij sojusz</button>`}` : `<button class="maly" data-sojusz="${r.id}" ${czeka ? 'disabled' : ''}>Sojusz</button>${M.pakt(s, ja, r.id) ? '' : `<button class="maly" data-pakt="${r.id}" ${czeka ? 'disabled' : ''} title="Pakt o nieagresji na ${M.ZASADY.pakt.tury} tur: żadnej wojny między wami, relacje rosną co turę">Pakt</button>`}`}
           ${handel ? `<button class="maly" data-zerwij-umowe="${r.id}">Zerwij handel</button>` : `<button class="maly" data-umowa="${r.id}" ${czeka ? 'disabled' : ''}>Handel</button>`}
           <button class="maly" data-negocjuj="${r.id}">Negocjuj</button>
           <button class="maly" data-dar="${r.id}">Pomoc</button>
           ${mojPat || (soj && !mojSat) ? '' : `<button class="maly wojna" data-ultimatum="${r.id}" title="Zażądaj koncesji pod groźbą ataku">Ultimatum</button>`}
           <button class="maly wojna" data-wojna="${r.id}">${mojPat ? 'Bunt' : 'Wojna'}</button>`;
      return `<tr><td>${kropka(r.kolor)}${esc(r.nazwa)} ${r.gracz === 'czlowiek' ? '<span class="znacznik ja">gracz</span>' : ''} ${sasiedzi.has(r.id) ? '<span class="wyciszony" title="sąsiad">◆</span>' : ''}</td>
        <td>${r.potega}</td><td>${M.silaPkt(r.sila)}</td>
        <td class="${rel > 20 ? 'zielony' : rel < -20 ? 'czerwony' : ''}">${rel > 0 ? '+' : ''}${rel}</td>
        <td>${status}</td><td class="akcje">${akcje}</td></tr>`;
    }).join('');
    const o = okno(`
      <h2>${ikona("dyplomacja")} Dyplomacja – ${esc(N.nazwa)}</h2>
      ${propozycjeHtml(s, ja)}
      <div class="podsumowanie">
        <div><span class="wyciszony">Sojusze:</span> ${moje.length ? moje.map(g => esc(g.nazwa)).join(', ') : 'brak'}</div>
        ${M.patron(s, ja) ? `<div class="czerwony">⛓ Jesteś państwem satelickim – patron: ${esc(narod(M.patron(s, ja)).nazwa)}. Oddajesz ${Math.round(M.ZASADY.satelita.trybut * 100)}% podatków, nie zawierasz sojuszy i nie wypowiadasz wojen. Wyjście: bunt, czyli wojna z patronem.</div>` : ''}
        ${M.satelityNarodu(s, ja).length ? `<div><span class="wyciszony">Twoje państwa satelickie:</span> <span class="zielony">${M.satelityNarodu(s, ja).map(x => esc(narod(x).nazwa)).join(', ')}</span> <span class="wyciszony">– każde oddaje ci ${Math.round(M.ZASADY.satelita.trybut * 100)}% podatków i daje +${M.ZASADY.satelita.potega} potęgi</span></div>` : ''}
        <div><span class="wyciszony">Przyjazne państwa (relacje +${M.ZASADY.przyjazn.prog} i więcej):</span> ${M.przyjaciele(s, ja).length ? `<span class="zielony">${M.przyjaciele(s, ja).length} → podatki +${Math.round(100 * M.ZASADY.przyjazn.podatki * Math.min(M.ZASADY.przyjazn.max, M.przyjaciele(s, ja).length))}%</span>` : 'brak'} <span class="wyciszony">· każde daje +${Math.round(M.ZASADY.przyjazn.podatki * 100)}% podatków (najwyżej ${M.ZASADY.przyjazn.max}), nie nęka cię operacjami, a umowa handlowa przy relacjach +${M.ZASADY.przyjazn.umowaProg} jest warta półtorej</span></div>
        <div><span class="wyciszony">Wojny:</span> ${wrogowie.length ? wrogowie.map(w => `<span class="czerwony">${esc(narod(w).nazwa)}</span> (front ${front(w)})`).join(', ') : 'brak'}</div>
        <div><span class="wyciszony">Umowy handlowe (${umowy.length}/${M.limitUmow(s, ja)}):</span> ${umowy.length ? umowy.map(x => esc(narod(x).nazwa)).join(', ') + ` <span class="zielony">→ podatki +${Math.round(100 * M.premiaHandlowa(s, ja))}%, +${umowy.length * M.ZASADY.kontrakty.umowa} do limitu kontraktów, kontrakty u partnerów −${Math.round(100 * M.ZASADY.kontrakty.rabatUmowy)}%</span>` : 'brak'}${M.szlakZablokowany(s, ja) ? ' <span class="czerwony">🚫 twój szlak morski jest zablokowany – dochód z umów o połowę mniejszy</span>' : ''}</div>
        <div><span class="wyciszony">Firmy zagraniczne:</span> twoje za granicą: ${(s.inwestycje || []).filter(i => i.od === ja).length}, obce u ciebie: ${M.inwestycjeW(s, ja).length} <button class="maly" id="d-inw">${sym(M.ZNAKI.inwestycja, 15)} Inwestuj</button></div>
        ${place.length || biore.length ? `<div><span class="wyciszony">Przywileje:</span> ${biore.map(p => `<span class="zielony">od ${esc(narod(p.od).nazwa)} (do ${p.do - s.runda} tur)</span>`).concat(place.map(p => `<span class="czerwony">dla ${esc(narod(p.dla).nazwa)} (do ${p.do - s.runda} tur)</span>`)).join(', ')}</div>` : ''}
      </div>
      <div class="rzad" style="margin-bottom:8px">
        <select id="d-filtr"><option value="wazne">Sąsiedzi, partnerzy, wrogowie i najsilniejsi</option><option value="wszystkie">Wszystkie państwa</option></select>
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
    akcja('wojna', cel => {
      const dolacza = M.sojusznicy(s, cel).filter(x => x !== ja && !M.wSojuszu(s, x, ja));
      const tekst = `Wypowiedzieć wojnę: ${narod(cel).nazwa}?\n\nTwoja siła wojska: ${M.silaPkt(M.silaWojska(s, ja))} pkt, jego: ${M.silaPkt(M.silaWojska(s, cel))} pkt (obrońca ma +${Math.round((M.premiaObroncy(s, cel) - 1) * 100)}%).`
        + (dolacza.length ? `\n\nPo jego stronie do wojny wejdą sojusznicy:\n• ${dolacza.map(x => narod(x).nazwa).join('\n• ')}` : '\n\nNie ma sojuszników, którzy by go bronili.')
        + (M.styk(s, ja, cel) ? '' : '\n\nNie macie wspólnej granicy – nie zdobędziesz terytorium. Kto doprowadzi front do 100, wygrywa wojnę: pokonany płaci kontrybucję i zostaje państwem satelickim zwycięzcy.')
        + (M.wSojuszu(s, ja, cel) ? '\n\nUwaga: to twój sojusznik – zerwiesz sojusz!' : '')
        + (M.pakt(s, ja, cel) ? `\n\nUwaga: macie pakt o nieagresji! Złamanie go kosztuje ${M.ZASADY.pakt.stabilnosc * 5}% poparcia i ${M.ZASADY.pakt.opinia} punktów relacji ze wszystkimi mocarstwami.` : '');
      if (confirm(tekst)) { wykonaj({ typ: 'wojna', cel }); dyplomacja(); }
    });
    akcja('ultimatum', cel => ultimatum(cel));
    akcja('uwolnij', cel => { if (confirm(`Uwolnić ${narod(cel).nazwa} z zależności? Przestanie płacić trybut, relacje +40.`)) { wykonaj({ typ: 'uwolnij', cel }); dyplomacja(); } });
    akcja('kontyngent', cel => { if (prosOKontyngent(cel)) dyplomacja(); });
    akcja('sojusz', cel => negocjacje(cel, true));   // sojusz z warunkami: w negocjacjach można dołożyć zapłatę
    akcja('umowa', cel => { wykonaj({ typ: 'umowa', cel }); dyplomacja(); });
    akcja('pakt', cel => { wykonaj({ typ: 'pakt', cel }); dyplomacja(); });
    akcja('pokoj', cel => { wykonaj({ typ: 'pokoj', cel }); dyplomacja(); });
    akcja('zerwij', cel => { if (confirm('Zerwać sojusz? Relacje się pogorszą.')) { wykonaj({ typ: 'zerwij', cel }); dyplomacja(); } });
    akcja('zerwij-umowe', cel => { if (confirm('Zerwać umowę handlową? Relacje się pogorszą.')) { wykonaj({ typ: 'zerwijUmowe', cel }); dyplomacja(); } });
    akcja('negocjuj', cel => negocjacje(cel));
    akcja('atak', cel => wojna(cel));
    akcja('dar', cel => pomoc(cel));
    akcja('prosba', cel => { wykonaj({ typ: 'prosba', cel }); dyplomacja(); });
    if (skupNa) szukajDyp = '';
  }

  // Ultimatum: koncesja gospodarcza, polityczna albo wojskowa pod groźbą ataku
  function ultimatum(cel) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), C = narod(cel), R = M.ZASADY.koncesje;
    const prz = M.przewaga(s, ja, cel), szansa = M.szansaUltimatum(s, ja, cel);
    const przerwa = N.ultimata[cel] && s.runda - N.ultimata[cel] < R.przerwa ? R.przerwa - (s.runda - N.ultimata[cel]) : 0;
    const powod = prz < R.przewaga ? 'za słaba groźba' : N.ult === s.runda ? 'jedno na turę' : przerwa ? `za ${przerwa} tur` : M.wWojnie(s, ja, cel) ? 'trwa wojna' : '';
    const wiersze = Object.entries(M.KONCESJE).map(([r, K]) => {
      const juz = s.koncesje.find(k => k.od === cel && k.dla === ja && k.typ === r);
      return `<tr><td>${K.ikona} <b>${esc(K.nazwa)}</b><div class="opis">${esc(C.nazwa)} ${esc(opisKoncesji(r, false))}</div></td>
        <td class="akcje"><button class="maly wojna" data-zadaj="${r}" ${powod || juz ? 'disabled' : ''}>${juz ? `obowiązuje jeszcze ${juz.do - s.runda} tur` : powod || 'Postaw ultimatum'}</button></td></tr>`;
    }).join('');
    const o = okno(`<h2>${ikona("dziennik")} Ultimatum: ${kropka(C.kolor)}${esc(C.nazwa)}</h2>
      <div class="szansa">Twoja siła wobec jego obrony (razem z sojusznikami i premią obrońcy): <b class="${prz >= R.przewaga ? 'zielony' : 'czerwony'}">×${M.liczba(prz, 2)}</b> <span class="wyciszony">– groźba jest wiarygodna od ×${M.liczba(R.przewaga, 1)}</span><br>
        Szansa, że ustąpi: <b class="${szansa >= 0.5 ? 'zielony' : 'czerwony'}">${Math.round(szansa * 100)}%</b>
        <span class="wyciszony">– rośnie z przewagą, twoją dyplomacją i wspólną granicą; maleje, gdy on ma wysokie poparcie albo ty prowadzisz już wojnę${M.patron(s, cel) === ja ? '; to twoje państwo satelickie, więc ustępuje dużo łatwiej' : ''}</span></div>
      <table class="tabela"><tbody>${wiersze}</tbody></table>
      <div class="uwaga">Samo postawienie ultimatum psuje relacje o ${R.relacje} (i o ${R.opinia} z jego przyjaciółmi). <b>Gdy ustąpi</b> – koncesja działa ${R.tury} tur. <b>Gdy odmówi</b> – relacje −${R.odmowa}, jego poparcie lekko rośnie, a ty przez ${R.casus} tury możesz wypowiedzieć mu wojnę bez utraty poparcia u siebie. Jedno ultimatum na turę; to samo państwo można naciskać raz na ${R.przerwa} tur. Gracz-człowiek odpowiada w swojej turze.</div>
      <div class="stopka"><button id="u-wroc">← Dyplomacja</button></div>`, { klasa: 'srednie' });
    o.querySelectorAll('[data-zadaj]').forEach(b => b.onclick = () => { wykonaj({ typ: 'ultimatum', cel, rodzaj: b.dataset.zadaj }); ultimatum(cel); });
    o.querySelector('#u-wroc').onclick = () => dyplomacja();
  }

  // Działania wojenne przeciw państwu, z którym trwa wojna
  const wojna_ = cel => wojna(cel);
  function wojna(cel) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), C = narod(cel);
    if (!C.zyje || !M.wWojnie(s, ja, cel)) { dyplomacja(); return; }
    const po = M.postep(s, ja, cel), szansa = M.szansaAtaku(s, ja, cel), wyn = M.wynikWojny(s, ja, cel);
    const moja = M.silaNatarcia(s, ja, cel), jego = M.silaObrony(s, cel, ja);
    // wojna pozycyjna: postawa, okopy, wyczerpanie natarcia, sojusznicy, spodziewany ruch frontu na koniec tury
    const Rp = M.ZASADY.pozycyjna, mojaPostawa = M.postawa(s, ja, cel), jegoPostawa = M.postawa(s, cel, ja), zmieniona = M.postawaZmieniona(s, ja, cel);
    const okopyHtml = n => `<span class="zloty">${'▮'.repeat(n)}</span><span class="wyciszony">${'▯'.repeat(Rp.okopyMax - n)}</span>`;
    const wycz = Math.round((1 - M.wyczerpanie(s, ja, cel)) * 100), sojMoi = M.silaSojusznikowNaFroncie(s, ja, cel), sojJego = M.silaSojusznikowNaFroncie(s, cel, ja), samo = M.prognozaFrontu(s, ja, cel);
    const pozycyjna = `<div class="postawy"><b>Postawa twoich wojsk:</b>
        ${Object.entries(M.POSTAWY).map(([k, P]) => `<button class="maly ${k === mojaPostawa ? 'glowny' : ''}" data-postawa="${k}" ${k === mojaPostawa || zmieniona ? 'disabled' : ''} title="${esc(P.opis)}">${P.ikona} ${esc(P.nazwa)}</button>`).join(' ')}
        ${zmieniona ? '<span class="wyciszony">zmieniona w tej turze</span>' : ''}
        <div class="opis">${esc(M.POSTAWY[mojaPostawa].nazwa)}: ${esc(M.POSTAWY[mojaPostawa].opis)}.</div></div>
      <div>🧱 Okopy: twoje ${okopyHtml(M.okopy(s, ja, cel))} · wroga ${okopyHtml(M.okopy(s, cel, ja))} <span class="wyciszony">(postawa wroga: ${esc(M.POSTAWY[jegoPostawa].nazwa.toLowerCase())}; każdy poziom to +${Math.round(Rp.okop * 100)}% obrony, ostrzał artyleryjski burzy jeden)</span></div>
      ${wycz > 0 ? `<div class="zloty">Wyczerpanie natarcia: −${wycz}% siły – im głębiej na terenie wroga, tym trudniej iść dalej.</div>` : ''}
      ${sojMoi > 0 || sojJego > 0 ? `<div>🤝 Sojusznicy na tym froncie (liczy się ${Math.round(M.ZASADY.wojna.sojusznik * 100)}% ich siły): twoi <b>+${M.silaPkt(sojMoi)} pkt</b> · wroga <b>+${M.silaPkt(sojJego)} pkt</b></div>` : ''}
      <div>Na koniec tury front ruszy sam o około <b class="${samo > 0 ? 'zielony' : samo < 0 ? 'czerwony' : ''}">${samo > 0 ? '+' : ''}${samo}</b> <span class="wyciszony">(bez twoich rozkazów; zależy od sił, postaw i okopów obu stron)</span></div>`;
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
      const zakaz = A.lad && !M.frontLadowy(s, ja, cel) ? 'brak granicy lądowej' : r === 'kontratak' && po >= 0 ? 'tylko gdy przegrywasz' : '';
      const nie = uzyte || !!zakaz || N.skarb < k.pieniadze || Object.entries(k.sur).some(([x, q]) => N.sur[x] < q);
      const dobrze = zakaz ? false : r === 'ofensywa' ? moja >= jego : pr ? (r === 'pancerne' ? pr.szansa >= 0.5 : pr.ruch > 0) : szansa >= 0.5;
      const info = zakaz || (r === 'ofensywa' ? `przewaga ×${(moja / jego).toFixed(2)}` : pr ? (r === 'pancerne' ? `szansa ${Math.round(pr.szansa * 100)}%` : `front ok. ${pr.ruch > 0 ? '+' : ''}${pr.ruch}`) : `szansa ${Math.round(szansa * 100)}%`);
      return `<tr><td>${A.ikona} <b>${esc(A.nazwa)}</b><div class="opis">${esc(A.opis)}</div></td><td>${kosztHtml(k, N)}</td>
        <td style="white-space:nowrap" class="${dobrze ? 'zielony' : 'czerwony'}">${info}</td>
        <td class="akcje"><button class="maly wojna" data-rozkaz="${r}" ${nie ? 'disabled' : ''}>${uzyte ? 'już w tej turze' : 'Wydaj rozkaz'}</button></td></tr>`;
    }).join('');
    const o = okno(`<h2>${ikona("wojsko")} Wojna: ${kropka(N.kolor)}${esc(N.nazwa)} – ${kropka(C.kolor)}${esc(C.nazwa)}</h2>
      <div class="szansa">
        <div class="bilans-frontu"><span>−100</span><div class="skala-frontu" style="--postep:${Math.max(0, Math.min(100, 50 + po / 2))}%"></div><span>+100</span></div>
        Front: <b class="${po > 0 ? 'zielony' : po < 0 ? 'czerwony' : ''}">${po > 0 ? '+' : ''}${Math.round(po)}/100</b>
        <span class="wyciszony">(${M.styk(s, ja, cel) ? 'przy +100 zdobywasz terytorium wroga, a front wraca do 0 i walka toczy się o następne; przy −100 tracisz własne' : 'przy +100 wróg kapituluje i wojna się kończy; przy −100 kapitulujesz ty'})</span>
        · zajęte terytoria: <b class="zielony">${wyn.zajete}</b> · stracone: <b class="czerwony">${wyn.stracone}</b> · ${wyn.tury}. tura wojny<br>
        ${wyn.sporne ? `<span class="${po > 0 ? 'zielony' : 'czerwony'}">Okupacja: ${po > 0 ? 'zajmujesz' : esc(C.nazwa) + ' zajmuje'} ${Math.round(Math.abs(po))}% terytorium „${esc(M.nazwaT(s, wyn.sporne))}” – ${po > 0 ? 'wróg traci' : 'tracisz'} już tę część dochodów z niego.</span><br>` : ''}
        <b>Front ${M.rodzajFrontu(s, ja, cel) === 'lad' ? 'lądowy' : 'morski'}</b> <span class="wyciszony">(${M.rodzajFrontu(s, ja, cel) === 'lad' ? 'liczą się wojska lądowe 70% i lotnictwo 30%' : 'przez morze: flota 50%, lotnictwo 30%, wojska lądowe 20%'})</span><br>
        Twoja siła w natarciu: <b>${M.silaPkt(moja)} pkt</b> · siła wroga w obronie: <b>${M.silaPkt(jego)} pkt</b> · wróg ma: ${M.WOJSKA.map(k => ikona(k) + ' ' + stanDzialu(C, k)).join(' · ')}
        ${M.styk(s, ja, cel) ? '' : `<br><span class="zloty">Nie macie wspólnej granicy, więc nie ma terytorium do zajęcia. Kto doprowadzi front do 100, wygrywa wojnę: pokonany płaci kontrybucję (${Math.round(M.ZASADY.wojna.kontrybucja * 100)}% skarbca) i zostaje państwem satelickim zwycięzcy.</span>`}
        ${N.zaop ? '' : '<br><span class="czerwony">Twoje wojsko nie ma zaopatrzenia – walczy z połową siły.</span>'}
        ${pozycyjna}</div>
      <table class="tabela"><thead><tr><th>Działanie</th><th>Koszt</th><th>Ocena</th><th></th></tr></thead><tbody>${wiersze}</tbody></table>
      <div class="uwaga">Każde działanie można wydać raz na turę przeciw jednemu wrogowi. Niezależnie od tego front przesuwa się sam na koniec każdej tury. Mobilizacja (🏪 Sklep → Surowce) dodaje 30% siły w tej turze.</div>
      <div class="szansa"><b>🕊 Traktat pokojowy</b> <span class="wyciszony">– granice zostają jak na froncie. Zapis o zależności robi z pokonanego <b>państwo satelickie</b>: oddaje patronowi ${Math.round(M.ZASADY.satelita.trybut * 100)}% podatków, wychodzi z sojuszy i nie wypowiada wojen; patron i satelita bronią się nawzajem. Komputer zgodzi się na zależność dopiero po klęskach (front około −50, utrata terytorium albo wyraźnie słabsze wojsko).</span>
        ${czekaPokoj ? '<div class="wyciszony" style="margin-top:8px">Twoja propozycja czeka na odpowiedź.</div>' : ''}
        <div class="warunki-pokoju">
          <div><button class="maly" data-pokoj="" ${czekaPokoj ? 'disabled' : ''}>🕊 Pokój bez warunków</button><span>Nikt nikomu nie podlega. ${esc(C.nazwa)}: ${zapowiedz(null)}</span></div>
          <div><button class="maly glowny" data-pokoj="satelita" ${czekaPokoj ? 'disabled' : ''}>⛓ ${esc(C.nazwa)} podporządkowuje się tobie</button><span><b>Ty jesteś patronem</b>, a ${esc(C.nazwa)} – twoim państwem satelickim (płaci ci trybut). ${esc(C.nazwa)}: ${zapowiedz(cel)}</span></div>
          <div><button class="maly wojna" data-pokoj="poddanie" ${czekaPokoj ? 'disabled' : ''}>🏳 Kapitulacja: to TY się poddajesz</button><span class="czerwony"><b>${esc(N.nazwa)} zostaje państwem satelickim</b>, a patronem jest ${esc(C.nazwa)}: płacisz trybut, tracisz sojusze, nie wypowiadasz wojen.</span></div>
        </div></div>
      <div class="stopka"><button id="w-spec">🎖️ Operacje specjalne</button><button id="w-wroc">← Dyplomacja</button></div>`, { klasa: 'szerokie' });
    o.querySelector('#w-spec').onclick = () => wojska(cel);
    o.querySelectorAll('[data-rozkaz]').forEach(b => b.onclick = () => { wykonaj({ typ: 'atak', rodzaj: b.dataset.rozkaz, cel }); wojna(cel); });
    o.querySelectorAll('[data-postawa]').forEach(b => b.onclick = () => { wykonaj({ typ: 'postawa', cel, postawa: b.dataset.postawa }); wojna(cel); });
    o.querySelectorAll('[data-pokoj]').forEach(b => b.onclick = () => {
      const warunek = b.dataset.pokoj || undefined;
      if (warunek === 'poddanie' && !confirm(`KAPITULACJA – to TY się poddajesz.\n\n${N.nazwa} zostanie państwem satelickim, a patronem będzie ${C.nazwa}.\nBędziesz oddawać ${Math.round(M.ZASADY.satelita.trybut * 100)}% podatków, stracisz sojusze i nie wypowiesz żadnej wojny (poza buntem przeciw patronowi).${po > 0 ? `\n\nUWAGA: wygrywasz tę wojnę (front +${Math.round(po)}/100).` : ''}\n\nJeśli chciałeś podporządkować sobie państwo ${C.nazwa}, kliknij Anuluj i wybierz przycisk „${C.nazwa} podporządkowuje się tobie”.`)) return;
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
    const karty = M.WOJSKA.map(k => `<div class="rodzaj-wojsk ${N.spec.includes(k) ? 'uzyte' : ''}">
        <div class="rw-nazwa">${ikona(k)} ${esc(M.DZIALY[k].nazwa)}</div>
        <div class="rw-stan">${stanDzialu(N, k)}</div>
        <div class="wyciszony">siła ${M.silaPkt(M.silaRodzaju(s, ja, k))} pkt · ${esc(C.nazwa)}: ${stanDzialu(C, k, true)}</div>
        <div class="${N.spec.includes(k) ? 'wyciszony' : 'zielony'}">${N.spec.includes(k) ? 'operacja w tej turze już była' : 'gotowe do operacji'}</div></div>`).join('');
    const wiersze = Object.entries(M.SPECJALNE).map(([r, S]) => {
      const k = M.kosztSpecjalnej(s, ja, r), szansa = S.szlak ? M.szansaNaSzlaku(s, ja, szlakWojsk, r) : M.szansaSpecjalnej(s, ja, S.cel ? celWojsk : null, r);
      const powod = S.szlak && N.d[S.rodzaj] >= S.min && !N.spec.includes(S.rodzaj) && (r === 'kaperstwo' ? !lupSzlaku : M.blokadaSzlaku(s, szlakWojsk)) ? (r === 'kaperstwo' ? 'brak obcych transportów' : 'szlak już zablokowany')
        : N.d[S.rodzaj] < S.min ? `wymaga: ${M.fmtDzial(S.rodzaj, S.min)}` : N.spec.includes(S.rodzaj) ? 'już w tej turze' : S.wojna && !wojna ? 'tylko w czasie wojny'
        : r === 'misja' && wojna ? 'nie dla wroga' : r === 'konwoj' && !C.dostawy.length ? 'nic do niego nie płynie' : r === 'most' && !N.dostawy.length ? 'brak dostaw w drodze'
        : r === 'blokada' && M.zd(s, celWojsk).bezBlokad ? 'odporny na blokady' : N.skarb < k.pieniadze || Object.entries(k.sur).some(([x, q]) => N.sur[x] < q) ? 'nie stać cię' : '';
      return `<tr><td>${ikona(S.rodzaj)}</td><td>${S.ikona} <b>${esc(S.nazwa)}</b>${S.szlak ? ` <span class="znacznik">szlak: ${esc(M.SZLAKI[szlakWojsk].nazwa)}</span>` : ''}${r === 'blokadaSzlaku' ? ` <span class="znacznik wojna">relacje −${M.ZASADY.szlaki.relacje} z ${celeSzlaku.length} państwami</span>` : S.wrogie >= 20 && !(wojna && !S.szlak) ? ` <span class="znacznik wojna">relacje −${S.wrogie}</span>` : ''}<div class="opis">${esc(S.opis)}</div></td>
        <td>${kosztHtml(k, N)}</td><td style="white-space:nowrap" class="${szansa >= 0.5 ? 'zielony' : 'czerwony'}">${S.pewna ? 'pewne' : Math.round(szansa * 100) + '%'}</td>
        <td class="akcje"><button class="maly ${S.wrogie >= 20 || S.wojna ? 'wojna' : ''}" data-spec="${r}" ${powod ? 'disabled' : ''}>${powod || 'Wykonaj'}</button></td></tr>`;
    }).join('');
    const o = okno(`<h2>${ikona("wojsko")} Wojsko <span class="wyciszony" style="font-size:14px;font-weight:400">· ${esc(N.nazwa)} · siła ogólna ${M.silaPkt(M.silaWojska(s, ja))} pkt</span></h2>
      <div class="rodzaje-wojsk">${karty}</div>
      <div class="szansa ochrona"><b>🛡️ Ochrona prewencyjna</b> – tarcza wykupiona zawczasu odpiera <b>jeden dowolny atak</b> na twoje państwo: operację tajną, operację specjalną wojsk albo działanie wojenne (ofensywę, nalot, rakiety). Napastnik płaci i ponosi straty, a ty dowiadujesz się, kto to był. Tarcza działa ${R.tury} tury; inne państwa jej nie widzą (chyba że zrobią zwiad lotniczy).<br>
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
      <div class="uwaga">Każdy rodzaj wojsk może wykonać jedną operację specjalną na turę. Szansa zależy od przewagi w tym rodzaju wojsk nad celem (i trochę od technologii); nieudana operacja to straty własne. Operacje przeciw innemu państwu są jawne i psują relacje – mogą skończyć się wojną. Wojska rozwijasz w 🏪 Sklep → Rozwój działów.${wojna ? '' : ' Ofensywa, naloty i uderzenia rakietowe są dostępne w czasie wojny (okno wojny).'}</div>
      <div class="stopka">${wojna ? '<button id="ws-wojna">⚔ Działania wojenne</button>' : ''}<button id="ws-sklep">🏪 Rozwój wojsk</button><button data-zamknij>Zamknij</button></div>`, { klasa: 'szerokie' });
    o.querySelector('#ws-cel').onchange = e => wojska(e.target.value);
    o.querySelector('#ws-szlak').onchange = e => wojska(null, e.target.value);
    o.querySelectorAll('[data-spec]').forEach(b => b.onclick = () => { wykonaj({ typ: 'specjalna', rodzaj: b.dataset.spec, cel: celWojsk, szlak: szlakWojsk }); wojska(); });
    o.querySelector('#ws-sklep').onclick = () => sklep('rozwoj');
    o.querySelector('#ws-ochrona').onclick = () => { wykonaj({ typ: 'ochrona' }); wojska(); };
    if (wojna) o.querySelector('#ws-wojna').onclick = () => wojna_(celWojsk);
  }

  // pole ilości surowca: wpisujesz tony albo kilogramy, gra przelicza na swoje jednostki
  function poleSurowca(o, idSel, idIle, idJedn) {
    const sel = o.querySelector(idSel), ile = o.querySelector(idIle), jedn = o.querySelector(idJedn);
    const ustaw = () => {
      if (!sel.value) { jedn.textContent = ''; return; }
      const m = M.mnoznikSurowca(sel.value);
      ile.step = m; ile.min = 0; ile.value = 5 * m; jedn.textContent = M.jednostkaSurowca(sel.value);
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
  function negocjacje(cel, zSojuszem) {
    const s = UI.stan, ja = UI.ja, N = narod(ja), C = narod(cel), R = M.ZASADY;
    const strona = (p, kto, K, drugi) => {
      const sur = Object.keys(M.SUROWCE).filter(x => K.sur[x] > 0);
      const cies = M.ciesninyNarodu(s, kto);
      return `<div class="strona"><h3>${p === 'd' ? 'Daję' : 'Chcę'} <small class="wyciszony">(${esc(K.nazwa)}: ${ikona("skarb")} ${kasa(K.skarb)})</small></h3>
        <label>${ikona("skarb")} Pieniądze <input type="number" id="n-${p}-pien" min="0" step="10" value="0"> mln $</label>
        <label>Surowiec <select id="n-${p}-sur"><option value="">–</option>${sur.map(x => `<option value="${x}">${esc(M.SUROWCE[x].nazwa)} (ma ${ilosc(x, K.sur[x])})</option>`).join('')}</select>
          <input type="number" id="n-${p}-ile" min="0" value="0"> <span id="n-${p}-jedn"></span></label>
        <label class="pole"><input type="checkbox" id="n-${p}-przyw"> 📜 Przywileje handlowe <small class="wyciszony">– ${Math.round(R.przywilejProcent * 100)}% podatków państwa ${esc(K.nazwa)} trafia do drugiej strony przez ${R.przywilejTury} tur</small></label>
        ${cies.length ? `<label>⛔ Blokada <select id="n-${p}-cies"><option value="">–</option>${cies.map(c => `<option value="${c}">${esc(M.CIESNINY[c].nazwa)}</option>`).join('')}</select></label>
          <label>wobec <select id="n-${p}-cel">${opcjeNarodow(kto)}</select> <small class="wyciszony">na ${R.blokadaTury} tur</small></label>` : `<div class="wyciszony" style="font-size:12px">${esc(K.nazwa)} nie kontroluje żadnej cieśniny.</div>`}
      </div>`;
    };
    const mozeUmowa = !M.maUmowe(s, ja, cel) && M.wolneUmowy(s, ja) > 0 && M.wolneUmowy(s, cel) > 0;
    const mozeSojusz = !M.wSojuszu(s, ja, cel);
    const o = okno(`<h2>${ikona("stabilnosc")} Negocjacje: ${kropka(N.kolor)}${esc(N.nazwa)} ↔ ${kropka(C.kolor)}${esc(C.nazwa)}</h2>
      <div class="wyciszony" style="font-size:13px">Relacje: ${M.relacja(s, ja, cel)} · twoja dyplomacja: ${M.fmtDzial('dyplomacja', N.d.dyplomacja)}, jego: ${M.fmtDzial('dyplomacja', C.d.dyplomacja)}. Im lepsze relacje i silniejsza dyplomacja, tym mniej trzeba dopłacić.</div>
      <div class="dwie">${strona('d', ja, N, cel)}${strona('c', cel, C, ja)}</div>
      <label class="pole"><input type="checkbox" id="n-umowa" ${mozeUmowa ? '' : 'disabled'}> 🤝 Dodaj umowę handlową <small class="wyciszony">– obie strony +${Math.round(R.podatkiUmowa * 100)}% podatków${mozeUmowa ? '' : M.maUmowe(s, ja, cel) ? ' (już obowiązuje)' : ' (któraś strona nie ma wolnego miejsca)'}</small></label>
      <label class="pole"><input type="checkbox" id="n-sojusz" ${mozeSojusz ? '' : 'disabled'} ${zSojuszem && mozeSojusz ? 'checked' : ''}> 🛡️ Zawrzyj sojusz <small class="wyciszony">– ${mozeSojusz ? (M.relacja(s, ja, cel) >= 40 - 2 * N.d.dyplomacja ? 'relacje są dość dobre, powinien się zgodzić bez dopłaty' : 'relacje są za słabe – przekonaj go zapłatą: pieniędzmi, surowcami albo przywilejami handlowymi (stały dochód z twoich podatków)') : 'już jesteście w sojuszu'}. Możesz też zażądać zapłaty za swój sojusz.</small></label>
      <div class="stopka"><button id="n-wroc">← Dyplomacja</button><button class="glowny" id="n-wyslij">Zaproponuj układ</button></div>`, { klasa: 'szerokie' });
    const ileSur = { d: poleSurowca(o, '#n-d-sur', '#n-d-ile', '#n-d-jedn'), c: poleSurowca(o, '#n-c-sur', '#n-c-ile', '#n-c-jedn') };
    const zbierz = p => {
      const v = id => o.querySelector(`#n-${p}-${id}`);
      const lista = [];
      if (+v('pien').value > 0) lista.push({ typ: 'pieniadze', ile: Math.round(+v('pien').value / M.MLN * 10) / 10 });
      if (v('sur').value && ileSur[p]() > 0) lista.push({ typ: 'surowiec', s: v('sur').value, ile: ileSur[p]() });
      if (v('przyw').checked) lista.push({ typ: 'przywilej' });
      if (v('cies') && v('cies').value) lista.push({ typ: 'blokada', c: v('cies').value, cel: v('cel').value });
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
    const r = M.ranking(s).map((x, i) => Object.assign({ nr: i + 1 }, x)).filter(x => x.nr <= 40 || x.gracz === 'czlowiek');
    const o = okno(`<h2>${ikona("ranking")} Ranking – ${M.data(s)}</h2>
      <table class="tabela"><thead><tr><th>#</th><th>Państwo</th><th title="Punkty za zadania">🎯 Zadania</th><th>⭐ Potęga</th>${dz.map(([k, D]) => `<th title="${esc(D.nazwa)}">${ikona(k)}</th>`).join('')}<th>Ziemie</th></tr></thead><tbody>
      ${r.map(x => `<tr ${x.id === UI.ja ? 'style="outline:1px solid var(--zloty)"' : ''}><td>${x.nr}</td><td>${kropka(x.kolor)}${esc(x.nazwa)} ${x.gracz === 'czlowiek' ? '<span class="znacznik ja">gracz</span>' : ''}</td>
        <td>${x.zadania === null ? '<span class="wyciszony">–</span>' : `<b class="zloty">${x.zadania}</b><small class="wyciszony">/${M.ZASADY.zadania.cel}</small>`}</td><td><b>${x.potega}</b></td>${dz.map(([k, D]) => `<td class="${zlyStan(k, x.d[k]) ? 'czerwony' : ''}" style="white-space:nowrap">${stanDzialu(narod(x.id), k, true)}</td>`).join('')}<td>${Math.round(x.ziemie * 100)}%</td></tr>`).join('')}
      </tbody></table>
      <div class="uwaga">Punkty potęgi: +1 za każdy krok rozwoju działu (np. +50 tys. żołnierzy albo +10 mld $ PKB), −1 za każdy krok korupcji i obcych wpływów, 10 za komplet własnych ziem, +1 za duży budynek i +0,5 za mały (razem najwyżej ${M.ZASADY.potegaBudynkiMax}), +2 za umowę handlową. O zwycięstwie decydują zadania (🎯): wygrywa, kto pierwszy zbierze ${M.ZASADY.zadania.cel} punktów; zadania mają tylko mocarstwa, reszta świata jest tłem. Kolumny działów: żołnierze, okręty, samoloty, agenci, funkcjonariusze, PKB, placówki, naukowcy, poparcie, korupcja, obce wpływy.</div>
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
    o.querySelector('#g-nowa').onclick = () => { if (confirm('Wyjść do menu? Gra zostanie zapisana i można ją kontynuować.')) { zapiszLokalnie(); menuStart(); } };
    // bez zapisywania: cała partia przepada – zapis automatyczny jest usuwany
    o.querySelector('#g-bez').onclick = () => { if (confirm('Porzucić tę partię? Zapis zostanie usunięty i nie będzie można jej kontynuować.')) { localStorage.removeItem(KLUCZ_ZAPISU); menuStart(); } };
  }

  function zasady(powrot) {
    const R = M.ZASADY;
    const o = okno(`<h2>❓ Jak grać</h2>
      <div style="font-size:14px">
      <p><b>Cel:</b> jako pierwszy wykonać zadania warte razem ${R.zadania.cel} punktów (🎯) albo – przy kilku graczach – przetrwać jako ostatni. Każde mocarstwo dostaje na początku jedno zadanie główne za 30 punktów i ${R.zadania.male} małych po około 10. Zadania są trudne i wymagają wojska: każde zadanie główne obejmuje udane operacje bojowe (rajdy, blokady, przechwycenia, naloty, desant, działania wojenne), a co najmniej ${R.zadania.wojskowe} małe zadania są wojskowe. Małe zadanie można wymienić na inne za pieniądze – pierwsza wymiana kosztuje ${kasa(R.zadania.wymiana)}, każda następna o ${Math.round((R.zadania.wzrost - 1) * 100)}% więcej. Jedna tura = jeden kwartał.</p>
      <p><b>Start:</b> wszystkie państwa zaczynają równo: 250 tys. żołnierzy, 20 okrętów, 100 samolotów, 500 agentów, 1000 funkcjonariuszy kontrwywiadu, PKB 30 mld $, 50 placówek dyplomatycznych, 50 tys. naukowców, 50% poparcia, bez korupcji i obcych wpływów. Państwa, którymi można grać, mają do tego dwa stałe bonusy i jedną zdolność specjalną (widać je przy wyborze państwa i w panelu po lewej). Przed grą wybierasz jeden z pięciu wylosowanych zestawów bonusów: trzy odkryte i dwa zakryte („high risk high reward” – większe plusy i większe minusy).</p>
      <p><b>Tura:</b></p>
      <ul>
        <li><b>Podatki</b> wpływają same – to około 1% PKB na turę; korupcja i obce wpływy je zmniejszają. Wszystkie ceny są w milionach dolarów.</li>
        <li><b>📦 Kontrakty surowcowe</b> (zamiast kart): surowce kupujesz od państw-eksporterów. Wybierasz dostawcę, ilość na turę i czas (${Object.keys(R.kontrakty.czas).join(' / ')} tur – dłuższy kontrakt jest tańszy). Cena jest stała przez cały kontrakt i zależy od relacji z dostawcą: od ${R.kontrakty.przyjazne} taniej o ${Math.round(R.kontrakty.rabatPrzyjazny * 100)}%, poniżej ${R.kontrakty.chlodne} drożej o ${Math.round(R.kontrakty.doplataChlodna * 100)}%, poniżej ${R.kontrakty.minRelacje} dostawca odmawia. Podaż każdego eksportera jest wspólna dla wszystkich kupców – kto pierwszy podpisze, ten ma. Pierwsza dostawa wyrusza od razu, potem co turę; każda dociera turę po wysłaniu i jest płatna przy wysyłce. Naraz możesz mieć ${R.kontrakty.limit} kontrakty, +1 za każde ${R.kontrakty.dyplomacja * M.DZIALY.dyplomacja.jedn.krok} placówek dyplomatycznych, +${R.kontrakty.port} za port i +${R.kontrakty.umowa} za każdą umowę handlową.</li>
        <li><b>Co psuje dostawy:</b> zablokowany szlak morski wstrzymuje dostawy zza morza (nie płacisz, ale czas kontraktu biegnie); sąsiad lądowy dostarcza mimo blokady. Dostawca w stanie wojny przysyła połowę. Gdy zabraknie ci pieniędzy, dostawa przepada, a druga taka tura z rzędu zrywa kontrakt z karą. Zerwanie kontraktu kosztuje wartość ${R.kontrakty.kara} dostaw i ${R.kontrakty.relacjeZerwania} punktów relacji; wojna między stronami kończy go bez kary.</li>
        <li><b>🚢 Eksport:</b> mocarstwo sprzedaje tylko to, co samo wystawi ze swoich magazynów (zakładka „Eksport”: ilość na turę i lista państw, którym nie sprzedajesz). Kupcy sami podpisują kontrakty, a ty dostajesz całą zapłatę. <b>🕶 Czarny rynek:</b> najwyżej ${R.kontrakty.czarny.ile} jednostek raz na turę za ${R.kontrakty.czarny.cena}× cenę – na wypadek, gdy kontraktu nie ma.</li>
        <li><b>⛏ Złoża:</b> każde mocarstwo ma własne złoża (brak, ubogie, małe, średnie, bogate, ogromne). Kopalnia na ubogim złożu wydobywa ${Math.round(R.zloza.mnoznik[1] * 100)}%, na średnim 100%, na ogromnym ${Math.round(R.zloza.mnoznik[5] * 100)}% zwykłej ilości, a bez złoża kopalni nie da się zbudować. Start jest równy: złoże samo nic nie daje. Zdobycie terytorium eksportera daje złoże tego surowca i połowę jego eksportu do twoich magazynów.</li>
        <li><b>🎯 Zadania</b> (przycisk 🎯 na górnym pasku): zadanie zalicza się samo, gdy spełnisz warunek. Nowych zadań nie ma – małe możesz wymienić przyciskiem 🎲. Punkty rywali widać w oknie zadań i w rankingu.</li>
        <li><b>🎖️ Wojsko:</b> trzy rodzaje wojsk – lądowe, marynarka, lotnictwo – rozwijasz osobno. Każdy może raz na turę wykonać operację specjalną: rajd komandosów, misję stabilizacyjną, blokadę portów, przechwycenie transportu, blokadę szlaku morskiego, przejmowanie statków, desant, most powietrzny, zwiad lotniczy albo nalot z zaskoczenia.</li>
        <li><b>🛡️ Ochrona prewencyjna</b> (okno 🎖️ Wojsko): tarcza za ${kasa(R.ochrona.koszt)} odpiera jeden dowolny atak – operację tajną, operację specjalną albo działanie wojenne. Działa ${R.ochrona.tury} tury, naraz możesz mieć ${R.ochrona.max}, każda kolejna jest droższa o ${Math.round(R.ochrona.wzrost * 100)}%.</li>
        <li><b>🤝 Dobre relacje:</b> każde państwo z relacjami +${R.przyjazn.prog} lub lepszymi daje +${Math.round(R.przyjazn.podatki * 100)}% podatków (liczy się najwyżej ${R.przyjazn.max}) i nie użyje przeciw tobie operacji wojskowych. Umowa handlowa przy relacjach +${R.przyjazn.umowaProg} daje półtora raza więcej. Sojusznika możesz raz na ${R.prosba.tury} tury poprosić o pomoc (🆘 w Dyplomacji): da pieniądze i brakujący surowiec, a w czasie wojny stanie po twojej stronie.</li>
        <li><b>📜 Umowy handlowe:</b> każda daje +${Math.round(R.podatkiUmowa * 100)}% podatków, miejsce na jeden kontrakt surowcowy więcej i kontrakty u tego partnera tańsze o ${Math.round(R.kontrakty.rabatUmowy * 100)}%.</li>
        <li><b>🏭 Firmy zagraniczne</b> (Sklep → Infrastruktura albo przycisk „Inwestuj” przy państwie): kosztują ${kasa(R.inwestycje.koszt)} (każda kolejna +15%), dają tobie +${R.inwestycje.pkb} mld $ PKB, a gospodarzowi +${R.inwestycje.pkbGospodarza} mld $. Gospodarz przejmuje firmę, gdy wybuchnie między wami wojna albo relacje spadną do ${R.inwestycje.nacjonalizacja}.</li>
        <li><b>🚢 Szlaki morskie:</b> każde państwo korzysta ze szlaku najbliższego swojej stolicy – tamtędy płyną jego dostawy i handel. Flota może <b>zablokować szlak</b> na ${R.szlaki.blokadaTury} tury (wszyscy użytkownicy oprócz ciebie i sojuszników: surowce masowe +${Math.round((R.blokadaCena - 1) * 100)}% z dopłatą dla ciebie, dostawy o turę dłużej, dochód z umów o połowę mniejszy) albo <b>przejmować statki</b> – zabrać najcenniejszy transport płynący szlakiem (okradzione państwo przez ${R.szlaki.konwoj} tury pływa potem w konwojach i jest bezpieczne). Kliknij szlak na mapie albo otwórz 🎖️ Wojsko.</li>
        <li><b>🗺 Znaczniki na mapie</b> to symbole jak na mapie historycznej: stolice, budynki, kopalnie, firmy zagraniczne, cieśniny, kanały i szlaki. Najedź, aby zobaczyć nazwę; kliknij, aby zobaczyć opis. Spis symboli: przycisk „Legenda” w lewym dolnym rogu. Przycisk „Obiekty” obok legendy chowa wszystkie znaczniki i szlaki, gdy chcesz zobaczyć samą mapę.</li>
        <li><b>⚔ Wynik wojny na mapie:</b> na terytorium każdego walczącego państwa stoi znacznik skrzyżowanych mieczy (zielony – wygrywa, żółty – wyrównana, czerwony – przegrywa); po kliknięciu widać, z kim walczy, wynik frontu oraz zajęte i stracone terytoria. Część spornego terytorium za linią frontu jest zakreskowana jako <b>okupowana</b> – front +40 to 40% terytorium, a okupant od razu przejmuje połowę dochodów z tej części.</li>
        <li><b>🏗 Rozbudowa budynków:</b> nowy budynek to poziom 1 – daje ${Math.round(R.rozbudowa.poziomy[1] * 100)}% pełnej wartości za ${Math.round(R.rozbudowa.poziomy[1] * 100)}% ceny. Rozbudowa (Sklep → Budowa albo kliknięcie znacznika na mapie) podnosi go do ${R.rozbudowa.poziomy.slice(2).map(x => Math.round(x * 100) + '%').join(', ')}. Jeden poziom na turę na budynek, działa od razu. Sabotaż i nalot zabierają rozbudowanemu budynkowi jeden poziom.</li>
        <li><b>🪖 Minimum wojsk:</b> żadne działanie nie zbije armii poniżej ${M.fmtDzial('wojsko', R.minWojsko)}, floty poniżej ${M.fmtDzial('flota', R.minWojsko)} i lotnictwa poniżej ${M.fmtDzial('lotnictwo', R.minWojsko)}. Dywersja zabiera zawsze cały krok (50 tys. żołnierzy, 5 okrętów albo 20 samolotów) – są trzy osobne operacje: w armii, we flocie i w lotnictwie.</li>
        <li><b>🧱 Wojna pozycyjna:</b> front sam rusza się teraz o połowę wolniej – o wyniku decydują rozkazy. Na każdym froncie wybierasz postawę (raz na turę): <b>natarcie</b> (+${Math.round((R.pozycyjna.natarcie - 1) * 100)}% siły przy ruchu frontu, ale co turę tracisz 5 tys. żołnierzy i porzucasz okopy), <b>równowaga</b> albo <b>obrona</b> (+${Math.round((R.pozycyjna.obrona - 1) * 100)}% siły i co turę nowy poziom okopów, ale front nie pójdzie na twoją korzyść). Okopy: do ${R.pozycyjna.okopyMax} poziomów, każdy +${Math.round(R.pozycyjna.okop * 100)}% obrony; ostrzał artyleryjski burzy poziom, a własny szturm (ofensywa, uderzenie pancerne, kontratak) wyprowadza wojsko z okopów. Wyczerpanie natarcia: przy froncie +100 nacierający ma o ${Math.round(R.pozycyjna.wyczerpanie * 100)}% mniej siły. Desant daje +${R.specjalne.desant}. Sojusznicy walczący z tym samym wrogiem liczą się w ${Math.round(R.wojna.sojusznik * 100)}% we wszystkich działaniach.</li>
        <li><b>⚔ Działania na froncie:</b> oprócz ofensywy front przesuwają: ostrzał artyleryjski (pewny mały krok), uderzenie pancerne (ryzykowne: +25 albo −8), ofensywa powietrzna i wsparcie floty (liczy się przewaga w lotnictwie albo flocie) oraz kontratak (tylko gdy przegrywasz). Każde raz na turę na wroga; okno wojny pokazuje spodziewany ruch frontu.</li>
        <li><b>🤝 Sojusz daje więcej:</b> każdy sojusznik to +${Math.round(R.sojusz.manewry * 100)}% siły wojsk (najwyżej +${Math.round(R.sojusz.manewry * R.sojusz.manewryMax * 100)}%) i trudniejsze obce operacje tajne przeciw wam (−${Math.round(R.sojusz.wywiad * 100)} pkt proc. szansy za sojusznika). Sojusznik sprzedaje surowce ${Math.round(R.sojusz.kontrakty * 100)}% taniej (może odmówić przy złych relacjach), a słabszy technologicznie co turę nadrabia do silniejszego.</li>
        <li><b>📜 Staż umów:</b> co ${R.staz.co} tury trwania umowa handlowa daje +${Math.round(R.staz.podatki * 100)}% podatków więcej (najwyżej +${Math.round(R.staz.podatki * R.staz.max * 100)}%), a relacje partnerów handlowych i sojuszników rosną o ${R.staz.relacje}.</li>
        <li><b>🕊 Pakt o nieagresji:</b> nowa umowa na ${R.pakt.tury} tur (przycisk „Pakt” w Dyplomacji). Relacje +${R.pakt.start} od razu i +${R.pakt.relacje} co turę. Wojnę można wypowiedzieć mimo paktu, ale kosztuje to ${R.pakt.stabilnosc * 5}% poparcia i ${R.pakt.opinia} punktów relacji ze wszystkimi mocarstwami. Komputer paktów nie łamie.</li>
        <li><b>⛓ Państwa satelickie:</b> w oknie wojny możesz zaproponować pokój z zapisem o zależności. Satelita oddaje patronowi ${Math.round(R.satelita.trybut * 100)}% podatków, wychodzi z sojuszy i nie wypowiada wojen; patron i satelita bronią się nawzajem, a każdy satelita to +${R.satelita.potega} potęgi. Zależność kończy bunt (wojna z patronem), uwolnienie albo przewrót. Patron może poprosić satelitę o <b>🪖 kontyngent</b>: ${M.opisKontyngentu({ wojsko: R.kontyngent.kroki, flota: R.kontyngent.kroki, lotnictwo: R.kontyngent.kroki })} służy w jego armii przez ${R.kontyngent.tury} tur, a potem wraca (przycisk w Dyplomacji i na znaczniku satelity).</li>
        <li><b>📜 Ultimatum</b> (🤝 Dyplomacja albo panel państwa): mając siłę co najmniej ${M.liczba(R.koncesje.przewaga, 1)}× większą od obrony słabszego państwa, możesz pod groźbą ataku wymusić koncesję gospodarczą (${Math.round(R.koncesje.podatki * 100)}% jego podatków i surowce), polityczną (zrywa sojusze) albo wojskową (demobilizacja i bazy). Odmowa daje ci powód do wojny.</li>
        <li><b>🔥 Finansowanie opozycji</b> (Sklep → Operacje tajne): płacisz co turę ${kasa(R.opozycja.koszt)}, a poparcie rządu w wybranym państwie stale spada; przy bardzo niskim poparciu może dojść do przewrotu i przyjaznego ci rządu. Kontrwywiad celu może siatkę wykryć.</li>
        <li><b>🗺 Podkład mapy:</b> przycisk warstw obok legendy przełącza atlas polityczny, mapę fizyczną szczegółową, fizyczną i widok bez podkładu. Róża wiatrów przenosi widok do twojej stolicy. Kliknij nazwę swojego państwa u góry, aby rozwinąć lub ukryć panel.</li>
        <li><b>⚛️ Uran i kobalt</b> (Sklep → Surowce → Przerób): energetyka jądrowa (PKB), głowice jądrowe (+${Math.round(R.glowicaObrona * 100)}% obrony każda), stopy dla wojska i akumulatory (technologia).</li>
        <li><b>⚔ Łupy wojenne:</b> zdobywając terytorium, przejmujesz połowę stojących tam budynków i ${Math.round(R.lupy.skarb * 100)}% skarbca pokonanego; kto zajmie całe państwo, bierze też jego zapasy.</li>
        <li><b>Utrzymanie:</b> obywatele i wojsko co turę zużywają surowce. Brak dla obywateli = poparcie −5%, brak dla wojska = połowa siły. Resztą surowców rozporządzasz sam: rozwój, budowa, sprzedaż, handel z innymi, mobilizacja.</li>
        <li><b>🏪 Sklep:</b> rozwój działów (pełne kroki – ile chcesz na turę – oraz tanie programy: 1/5 kroku za samą gotówkę, po jednym na dział), infrastruktura (duże budynki: budowa 1–2 tury albo droższy odkup od prywatnych inwestorów w 1 turę; małe budynki i małe kopalnie: tanie, gotowe w 1 turę, mniejsze korzyści) i operacje tajne (kolejne w tej samej turze są droższe). Gotowy budynek stawiasz na mapie na swojej ziemi – jeśli stracisz to terytorium, stracisz i budynek.</li>
        <li><b>🏦 Bank złota</b> (Sklep → Surowce): złoto w banku drożeje o ${M.liczba(R.bank.procent * 100, 1)}% co turę; premia liczy się tylko przy sprzedaży z banku.</li>
        <li><b>🤝 Dyplomacja:</b> sojusze (także z warunkami: w negocjacjach dopłacasz pieniędzmi, surowcami albo przywilejami – albo żądasz zapłaty), wojny, umowy handlowe, pomoc, a w negocjacjach także przywileje i blokady cieśnin (np. namów Iran, by zamknął Ormuz dla twojego rywala).</li>
      </ul>
      <p><b>Operacje tajne:</b> szansa zależy od twojego wywiadu zagranicznego i wywiadu wewnętrznego ofiary. Wpadka psuje relacje.</p>
      <p><b>Wojna:</b> nie ma wojsk na mapie – co turę porównywana jest siła obu stron na froncie. Gdy macie granicę lądową, liczą się wojska lądowe (70%) i lotnictwo (30%); gdy dzieli was morze – flota (50%), lotnictwo (30%) i wojska lądowe (20%). Do tego technologia, fabryki zbrojeniowe, zaopatrzenie i sojusznicy. Front przesuwa się w stronę silniejszego; po dojściu do 100 pada jedno terytorium przy granicy. Obrońca ma premię +${Math.round((R.wojna.obronca - 1) * 100)}%. Długa wojna obniża stabilność.</p>
      <p><b>Fronty na mapie:</b> w czasie wojny strzałki pokazują, gdzie stykają się walczące państwa i kto naciera (im dłuższa strzałka, tym bliżej zdobycia terytorium; przerywany obrys = front morski).</p>
      <p><b>Działania wojenne:</b> w czasie wojny możesz co turę wydać rozkazy: ofensywę i pięć innych działań przesuwających front (ostrzał, uderzenie pancerne, ofensywa powietrzna, wsparcie floty, kontratak), nalot na infrastrukturę i uderzenie rakietowe na armię wroga (🤝 Dyplomacja → ⚔ Działania wojenne).</p>
      <p><b>Dobre wydarzenia:</b> co turę jest ${Math.round(R.szczescie * 100)}% szansy na coś dobrego – nowe złoże, boom eksportowy, przełom naukowy, falę entuzjazmu albo napływ ochotników do wojska.</p>
      <p><b>Katastrofy:</b> co turę jest ${Math.round(R.katastrofy.lokalna * 100)}% szansy na katastrofę lokalną w twoim państwie (trzęsienie ziemi, huragan, powódź, tornado, susza, epidemia) i ${Math.round(R.katastrofy.globalna * 100)}% na globalną (kryzys naftowy, recesja, zator w cieśninie, pandemia, krach złota).</p>
      <p><b>Stabilność</b> to poparcie społeczne: poniżej 50% obniża podatki, a przy 30% i mniej państwo zaczyna się sypać.</p></div>
      <div class="stopka"><button class="glowny" id="z-ok">Rozumiem</button></div>`);
    o.querySelector('#z-ok').onclick = () => (powrot ? powrot() : zamknijOkno());
  }

  // ---- Rysowanie paneli -------------------------------------------------------
  function renderuj() {
    if (UI.faza !== 'gra' || !UI.stan) return;
    GM.odswiez(UI.stan, { wybrane: UI.wybrane, ja: UI.ja });
    if (!UI.ja) return;
    renderPasek();
    renderPanel();
    renderDziennik();
    renderBaner();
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
    $('#b-karty').onclick = () => oknoKart();
    $('#b-sklep').onclick = () => sklep();
    $('#b-dyp').onclick = () => dyplomacja();
    $('#b-woj').onclick = () => wojska();
    $('#b-rank').onclick = () => ranking();
    $('#b-menu').onclick = menuGry;
    $('#b-tura').onclick = koniecTury;
  }

  // Lewy panel: moje państwo albo kliknięte obce państwo
  let panelOtwarty = !kompakt.matches;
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
    let html = `<div class="panstwo-naglowek">
      <button class="zamknij" id="t-zamknij" title="${t ? 'Wróć do mojego państwa' : 'Ukryj panel'}">${ikona(t ? 'zamknij' : 'ukryj')}</button>
      <small>${t ? esc(M.nazwaT(s, t)) + (N.stolica === t ? ' · stolica' : '') + (T.r !== T.w ? ' · okupowane (' + esc(narod(T.r).nazwa) + ')' : '') : 'Twoje państwo'}</small>
      <h2>${kropka(N.kolor)}${esc(N.nazwa)}</h2>
      </div>${zdolnoscHtml(N)}
      <div class="siatka">
        ${N.zad ? `<span>Zadania</span><span>${ikona("zadania")} ${N.zad.pkt} / ${M.ZASADY.zadania.cel} pkt</span>` : ''}
        <span>Potęga</span><span>${ikona("potega")} ${M.potega(s, kto)}</span>
        ${moje ? `<span>Przyjaciele</span><span>${M.przyjaciele(s, kto).length} <small class="wyciszony">podatki +${Math.round(100 * M.ZASADY.przyjazn.podatki * Math.min(M.ZASADY.przyjazn.max, M.przyjaciele(s, kto).length))}%</small></span>` : ''}
        ${N.glowice ? `<span>Głowice jądrowe</span><span>${'☢️'.repeat(N.glowice)} <small class="wyciszony">obrona +${Math.round(N.glowice * M.ZASADY.glowicaObrona * 100)}%</small></span>` : ''}
        ${moje || M.wglad(s, ja, kto) ? `<span>Ochrona</span><span>${M.tarcze(s, kto).length ? '🛡️'.repeat(M.tarcze(s, kto).length) + ` <small class="wyciszony">do ${M.tarcze(s, kto).map(d => d - s.runda + 1).join(', ')} tur</small>` : '<span class="wyciszony">brak</span>'}</span>` : ''}
        <span>Siła wojska</span><span>${M.silaPkt(M.silaWojska(s, kto))} pkt${N.zaop ? '' : ' <small class="czerwony">bez zaopatrzenia</small>'}</span>
        <span>PKB</span><span>${M.liczba(M.podatki(s, kto).podstawa, 1)} mld $</span>
        <span>Podatki / turę</span><span>${kasa(M.podatki(s, kto).netto)}</span>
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
        <summary>Działy państwa</summary>${dzialyHtml(N)}
      </details>`;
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
    if (bud.length) html += `<h3>Infrastruktura</h3><div class="bud-lista">${bud.join('')}</div>`;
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
      const o = $('#okno');
      if (o && o.querySelector('.zamknij')) zamknijOkno(); else if (!o) { if (kompakt.matches) { panelOtwarty = false; zwinDziennik(true); } UI.wybrane = null; renderuj(); }
    });
    menuStart();
    // mapa w tle menu
    GM.wczytaj(window.SCENARIUSZE['2026']).then(() => { if (UI.faza === 'menu') GM.odswiez(M.nowaGra({ scenariusz: '2026', gracze: [], ziarno: 1 })); }).catch(() => {});
  });
})();
