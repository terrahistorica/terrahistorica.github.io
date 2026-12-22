// Zakładka „Dane” (etap 9c): przegląd obiektów wybranego roku i kontrola błędów.
//
// Czyta mapa-historyczna/dane/obiekty.json (indeks) i plik obiektów roku. Niczego nie zapisuje.
// Kontrola = te same reguły co narzędzie mapa-historyczna/narzedzia/sprawdz.js (plik js/kontrola-danych.js).
// Kliknięcie błędu albo obiektu otwiera plik w zakładce „Pliki” dokładnie w tym miejscu.

import { esc } from './pomocnicze.js';
import { wczytajKatalog } from './katalogi.js';
import { sprawdzRok } from './kontrola-danych.js';
import {
  czytajJsonZ, wczytajIndeks, lataIndeksu, obiektyRokuZ, nazwyKategorii, NAZWY_TYPOW, IKONY_TYPOW,
  opcjeLat, rokStartowy, odmiana, PLIK_INDEKSU
} from './pliki-studia.js';

const PLIK_ZASAD = 'mapa-historyczna/narzedzia/zasady.json';
const NA_STRONE = 100;
const LIMIT_PROBLEMOW = 300;
const przerwa = () => new Promise(r => setTimeout(r, 0));

export function utworzZakladkeDane({ el, ctx }) {
  let indeks = null, lata = [], rok = null, sciezka = null, obiekty = [], wynik = null, zasady = null;
  let filtrProblemow = 'bledy', wszystkieProblemy = false, ileObiektow = NA_STRONE;
  let przegladTrwa = false, przerwijPrzeglad = false, wczytano = false, numer = 0;

  el.innerHTML = `
    <header class="zk-pasek">
      <h2>Dane</h2>
      <label class="zk-pole">Rok <select id="dn-rok"></select></label>
      <button type="button" class="przycisk maly" id="dn-sprawdz" title="Wczytaj rok jeszcze raz i sprawdź go">🔍 Sprawdź ponownie</button>
      <label class="zk-check" title="Policz powierzchnię każdego obszaru (jak „node sprawdz.js --geometria”). Wyłapuje puste i bardzo małe obszary.">
        <input type="checkbox" id="dn-obrysy"> licz obrysy obszarów <span class="wyciszony">(wolniej)</span></label>
      <span class="zk-odstep"></span>
      <button type="button" class="przycisk maly" id="dn-wszystkie" title="Liczby obiektów, błędów i uwag dla każdego roku">📊 Przegląd wszystkich lat</button>
    </header>
    <div class="zk-tresc">
      <p class="zk-opis">Przegląd obiektów mapy historycznej z pliku roku i <b>kontrola danych</b> – te same reguły co narzędzie
        <code>narzedzia/sprawdz.js</code>. <b>Błąd</b> trzeba poprawić, <b>uwaga</b> to rzecz do sprawdzenia.
        Kliknij wiersz, żeby otworzyć plik w zakładce „Pliki” dokładnie w tym miejscu. Ta zakładka niczego nie zmienia.</p>
      <div id="dn-kafle" class="zk-kafle"></div>
      <section class="zk-karta" id="dn-karta-lat" hidden>
        <h3>Wszystkie lata <span id="dn-lata-stan" class="wyciszony"></span></h3>
        <p class="wyciszony zk-maly">Szybka kontrola: bez sprawdzania kodów państw w obszarach i bez obrysów (to robi kontrola jednego roku). Kliknij rok, żeby go otworzyć.</p>
        <div class="zk-przewijana"><table class="zk-tabela" id="dn-tabela-lat"></table></div>
      </section>
      <section class="zk-karta">
        <h3>Błędy i uwagi</h3>
        <div class="zk-filtry" id="dn-filtry-problemow"></div>
        <div id="dn-problemy" class="zk-lista"></div>
      </section>
      <section class="zk-karta">
        <h3>Obiekty roku <span id="dn-ile-obiektow" class="wyciszony"></span></h3>
        <div class="zk-filtry">
          <select id="dn-typ"><option value="">Wszystkie typy</option>${Object.entries(NAZWY_TYPOW).map(([k, n]) => `<option value="${k}">${IKONY_TYPOW[k]} ${n}</option>`).join('')}</select>
          <select id="dn-kat"><option value="">Wszystkie kategorie</option></select>
          <select id="dn-zrodlo">
            <option value="">Każde źródło</option>
            <option value="dok">📄 Opis z dokumentu (PDF)</option>
            <option value="wlasny">✎ Własny opis</option>
          </select>
          <input type="search" id="dn-szukaj" placeholder="Szukaj w nazwie, opisie, id…" autocomplete="off">
        </div>
        <div class="zk-przewijana"><table class="zk-tabela zk-klikana" id="dn-obiekty"></table></div>
        <button type="button" class="przycisk maly" id="dn-wiecej" hidden>Pokaż kolejne ${NA_STRONE}</button>
      </section>
      <section class="zk-karta">
        <h3>Kategorie roku</h3>
        <div class="zk-przewijana"><table class="zk-tabela zk-klikana" id="dn-kategorie"></table></div>
      </section>
    </div>`;
  const $ = s => el.querySelector(s);

  // ---------- wczytanie roku ----------
  async function granice(r) {
    const w = await czytajJsonZ(ctx.korzen(), `mapa-historyczna/lata/${r}.geojson`).catch(() => null);
    return w?.dane ?? null;
  }
  async function katalogi() {
    const k = ctx.korzen();
    const [sym, ruchy] = await Promise.all([
      wczytajKatalog(k, 'wspolne/symbole.js', 'MojaMapaSymbole'),
      wczytajKatalog(k, 'wspolne/ruchy.js', 'MojaMapaRuchy')
    ]);
    return { symbole: sym?.symbole ?? null, rodzajeRuchow: ruchy?.rodzaje ?? null };
  }

  async function wczytajRok(r) {
    const moj = ++numer;
    rok = r;
    ileObiektow = NA_STRONE;
    $('#dn-kafle').innerHTML = '<div class="zk-ladowanie">Wczytywanie i sprawdzanie roku…</div>';
    $('#dn-problemy').innerHTML = '';
    $('#dn-filtry-problemow').innerHTML = '';
    $('#dn-obiekty').innerHTML = '';
    $('#dn-kategorie').innerHTML = '';
    $('#dn-wiecej').hidden = true;
    try {
      let brak;
      ({ sciezka, obiekty, brak } = await obiektyRokuZ(ctx.korzen(), indeks, r));
      if (moj !== numer) return;
      if (brak) throw new Error(`nie ma pliku ${sciezka}, choć indeks dane/obiekty.json go wymienia`);
      const obrysy = $('#dn-obrysy').checked;
      if (obrysy && typeof turf === 'undefined') ctx.ustawStan('Nie wczytano biblioteki Turf z internetu – obrysy nie zostaną policzone.', 'blad');
      wynik = await sprawdzRok({ rok: r, obiekty, indeks, zasady, ...(await katalogi()), granice, obrysy, przerwa });
      if (moj !== numer) return;
      rysujKafle();
      rysujProblemy();
      rysujKategorie();
      rysujObiekty();
      ctx.ustawStan(`Dane ${r}: ${odmiana(obiekty.length, ['obiekt', 'obiekty', 'obiektów'])}, ${odmiana(wynik.bledy.length, ['błąd', 'błędy', 'błędów'])}, ${odmiana(wynik.uwagi.length, ['uwaga', 'uwagi', 'uwag'])}.`,
        wynik.bledy.length ? 'blad' : 'ok');
    } catch (e) {
      console.error(e);
      $('#dn-kafle').innerHTML = `<div class="komunikat blad">Nie wczytano danych roku ${r}: ${esc(e.message)}</div>`;
    }
  }

  function kafel(liczba, opis, klasa = '', tytul = '') {
    return `<div class="zk-kafel ${klasa}"${tytul ? ` title="${esc(tytul)}"` : ''}><b>${liczba.toLocaleString('pl-PL')}</b><span>${opis}</span></div>`;
  }
  function rysujKafle() {
    const ile = wynik.ile;
    const wlasne = obiekty.length - wynik.zDokumentu;
    $('#dn-kafle').innerHTML =
      kafel(obiekty.length, `obiektów w <code>${esc(sciezka ?? '—')}</code>`, 'duzy') +
      Object.keys(NAZWY_TYPOW).map(t => kafel(ile[t] ?? 0, `${IKONY_TYPOW[t]} ${NAZWY_TYPOW[t]}`)).join('') +
      kafel(wynik.zDokumentu, '📄 opis z dokumentu', '', 'Obiekty z polem zrodloInformacji – opis przepisany z dokumentu PDF') +
      kafel(wlasne, '✎ własny opis', '', 'Obiekty bez pola zrodloInformacji – opis napisany samodzielnie (limit zdań z zasady.json)') +
      kafel(wynik.bledy.length, 'błędów', wynik.bledy.length ? 'blad' : 'ok') +
      kafel(wynik.uwagi.length, 'uwag', wynik.uwagi.length ? 'uwaga' : 'ok') +
      (wynik.obrysy != null ? kafel(wynik.obrysy, 'policzonych obrysów') : '');
  }

  // ---------- błędy i uwagi ----------
  function rysujProblemy() {
    const b = wynik.bledy.length, u = wynik.uwagi.length;
    if (filtrProblemow === 'bledy' && !b && u) filtrProblemow = 'uwagi';
    $('#dn-filtry-problemow').innerHTML = `
      <button type="button" class="zk-chip blad" data-filtr="bledy" aria-pressed="${filtrProblemow === 'bledy'}">Błędy (${b})</button>
      <button type="button" class="zk-chip uwaga" data-filtr="uwagi" aria-pressed="${filtrProblemow === 'uwagi'}">Uwagi (${u})</button>`;
    const lista = filtrProblemow === 'bledy' ? wynik.bledy : wynik.uwagi;
    if (!lista.length) {
      $('#dn-problemy').innerHTML = `<div class="zk-pusto ok">✔ ${filtrProblemow === 'bledy' ? 'Brak błędów' : 'Brak uwag'} w roku ${rok}.</div>`;
      return;
    }
    const pokaz = wszystkieProblemy ? lista : lista.slice(0, LIMIT_PROBLEMOW);
    const nazwy = new Map(obiekty.map(o => [o.id, o.nazwa]));
    $('#dn-problemy').innerHTML = pokaz.map((p, i) => `
      <button type="button" class="zk-problem ${filtrProblemow === 'bledy' ? 'blad' : 'uwaga'}" data-nr="${i}" title="${p.id ? 'Otwórz plik roku w tym miejscu' : 'Otwórz indeks obiektów'}">
        <span class="zk-znak">${filtrProblemow === 'bledy' ? 'BŁĄD' : 'UWAGA'}</span>
        <span class="zk-problem-tekst">${p.id ? `<b>${esc(nazwy.get(p.id) || p.id)}</b> <span class="wyciszony">${esc(p.id)}</span><br>` : ''}${esc(p.tekst)}</span>
      </button>`).join('') +
      (pokaz.length < lista.length ? `<button type="button" class="przycisk maly" data-akcja="wszystkie-problemy">Pokaż wszystkie (${lista.length})</button>` : '');
  }

  // ---------- obiekty ----------
  const pasujeDoFiltrow = (o, typ, kat, zr, szukaj) =>
    (!typ || o.typ === typ) && (!kat || o.kat === kat) &&
    (!zr || (zr === 'dok' ? !!o.zrodloInformacji : !o.zrodloInformacji)) &&
    (!szukaj || `${o.nazwa} ${o.id} ${o.opis} ${o.data} ${(o.panstwa ?? []).join(' ')}`.toLowerCase().includes(szukaj));
  function rysujObiekty() {
    const typ = $('#dn-typ').value, kat = $('#dn-kat').value, zr = $('#dn-zrodlo').value;
    const szukaj = $('#dn-szukaj').value.trim().toLowerCase();
    const lista = obiekty.map((o, i) => [o, i]).filter(([o]) => pasujeDoFiltrow(o, typ, kat, zr, szukaj));
    const kategorie = nazwyKategorii(indeks);
    $('#dn-ile-obiektow').textContent = lista.length === obiekty.length ? `(${obiekty.length})` : `(${lista.length} z ${obiekty.length})`;
    $('#dn-obiekty').innerHTML = `<thead><tr><th></th><th>Nazwa</th><th>Data</th><th>Kategoria</th><th>Państwa</th><th>Źródło</th><th></th></tr></thead><tbody>` +
      lista.slice(0, ileObiektow).map(([o, i]) => `<tr data-nr="${i}">
        <td title="${esc(NAZWY_TYPOW[o.typ] ?? o.typ)}">${IKONY_TYPOW[o.typ] ?? '?'}</td>
        <td><b>${esc(o.nazwa ?? '')}</b><div class="wyciszony zk-maly">${esc(o.id ?? '')}</div></td>
        <td>${esc(o.data ?? '')}</td>
        <td>${esc(kategorie.get(o.kat) ?? o.kat ?? '')}</td>
        <td>${esc((o.panstwa ?? []).slice(0, 3).join(', '))}${(o.panstwa?.length ?? 0) > 3 ? ` <span class="wyciszony">+${o.panstwa.length - 3}</span>` : ''}</td>
        <td>${o.zrodloInformacji ? `<span title="${esc(o.zrodloInformacji)}">📄 dokument</span>` : '<span class="wyciszony">✎ własny</span>'}</td>
        <td class="zk-akcje"><button type="button" class="przycisk maly" data-akcja="plik" title="Otwórz plik roku w tym miejscu">📝</button>
          <button type="button" class="przycisk maly" data-akcja="mapa" title="Pokaż rok na mapie w studiu">🗺</button></td>
      </tr>`).join('') + '</tbody>';
    if (!lista.length) $('#dn-obiekty').innerHTML += '<tbody><tr><td colspan="7" class="wyciszony">Nic nie pasuje do filtrów.</td></tr></tbody>';
    $('#dn-wiecej').hidden = lista.length <= ileObiektow;
  }

  function rysujKategorie() {
    const ile = new Map();
    for (const o of obiekty) {
      const w = ile.get(o.kat) ?? { razem: 0 };
      w.razem++;
      w[o.typ] = (w[o.typ] ?? 0) + 1;
      ile.set(o.kat, w);
    }
    const kategorie = nazwyKategorii(indeks);
    const posort = [...ile].sort((a, b) => b[1].razem - a[1].razem);
    const wybrana = $('#dn-kat').value;
    $('#dn-kat').innerHTML = '<option value="">Wszystkie kategorie</option>' + [...ile.keys()]
      .sort((a, b) => String(kategorie.get(a) ?? a).localeCompare(String(kategorie.get(b) ?? b), 'pl'))
      .map(k => `<option value="${esc(k)}"${k === wybrana ? ' selected' : ''}>${esc(kategorie.get(k) ?? k)}</option>`).join('');
    $('#dn-kategorie').innerHTML = `<thead><tr><th>Kategoria</th><th>Obiektów</th>${Object.keys(NAZWY_TYPOW).map(t => `<th title="${NAZWY_TYPOW[t]}">${IKONY_TYPOW[t]}</th>`).join('')}</tr></thead><tbody>` +
      posort.map(([k, w]) => `<tr data-kat="${esc(k)}" title="Pokaż obiekty tej kategorii">
        <td><b>${esc(kategorie.get(k) ?? k)}</b> <span class="wyciszony zk-maly">${esc(k)}</span>${kategorie.has(k) ? '' : ' <span class="zk-znak-maly blad">brak w indeksie</span>'}</td>
        <td>${w.razem}</td>${Object.keys(NAZWY_TYPOW).map(t => `<td>${w[t] ?? ''}</td>`).join('')}</tr>`).join('') + '</tbody>';
  }

  // ---------- przegląd wszystkich lat ----------
  async function przegladLat() {
    if (przegladTrwa) { przerwijPrzeglad = true; return; }
    przegladTrwa = true;
    przerwijPrzeglad = false;
    $('#dn-wszystkie').textContent = '⏹ Zatrzymaj przegląd';
    $('#dn-karta-lat').hidden = false;
    const tabela = $('#dn-tabela-lat');
    tabela.innerHTML = `<thead><tr><th>Rok</th><th>Obiektów</th>${Object.keys(NAZWY_TYPOW).map(t => `<th title="${NAZWY_TYPOW[t]}">${IKONY_TYPOW[t]}</th>`).join('')}<th>📄 z dokumentu</th><th>Błędy</th><th>Uwagi</th></tr></thead><tbody></tbody>`;
    const cialo = tabela.querySelector('tbody');
    const { symbole, rodzajeRuchow } = await katalogi();
    let sumaB = 0, sumaU = 0, n = 0, zlePliki = 0;
    for (const r of lata) {
      if (przerwijPrzeglad) break;
      $('#dn-lata-stan').textContent = `– sprawdzanie ${r}… (${++n}/${lata.length})`;
      try {
        const { obiekty: ob, brak, sciezka: s } = await obiektyRokuZ(ctx.korzen(), indeks, r);
        if (brak) throw new Error(`nie ma pliku ${s}`);
        const w = await sprawdzRok({ rok: r, obiekty: ob, indeks, zasady, symbole, rodzajeRuchow, granice: null, przerwa });
        sumaB += w.bledy.length; sumaU += w.uwagi.length;
        cialo.insertAdjacentHTML('beforeend', `<tr data-rok="${r}" title="Otwórz rok ${r}"><td><b>${r}</b></td><td>${ob.length}</td>
          ${Object.keys(NAZWY_TYPOW).map(t => `<td>${w.ile[t] ?? ''}</td>`).join('')}<td>${w.zDokumentu || ''}</td>
          <td class="${w.bledy.length ? 'zk-liczba-blad' : 'zk-liczba-ok'}">${w.bledy.length}</td>
          <td class="${w.uwagi.length ? 'zk-liczba-uwaga' : 'zk-liczba-ok'}">${w.uwagi.length}</td></tr>`);
      } catch (e) {
        zlePliki++;
        cialo.insertAdjacentHTML('beforeend', `<tr data-rok="${r}"><td><b>${r}</b></td><td colspan="9" class="zk-liczba-blad">${esc(e.message)}</td></tr>`);
      }
      await przerwa();
    }
    $('#dn-lata-stan').textContent = przerwijPrzeglad
      ? `– zatrzymano po ${n} latach`
      : `– ${lata.length} lat: ${odmiana(sumaB, ['błąd', 'błędy', 'błędów'])}, ${odmiana(sumaU, ['uwaga', 'uwagi', 'uwag'])}${zlePliki ? `, ${odmiana(zlePliki, ['rok', 'lata', 'lat'])} bez pliku albo z uszkodzonym plikiem` : ''}`;
    $('#dn-wszystkie').textContent = '📊 Przegląd wszystkich lat';
    przegladTrwa = false;
  }

  // ---------- zdarzenia ----------
  $('#dn-rok').addEventListener('change', e => wczytajRok(+e.target.value));
  $('#dn-sprawdz').addEventListener('click', () => odswiez());
  $('#dn-obrysy').addEventListener('change', () => rok != null && wczytajRok(rok));
  $('#dn-wszystkie').addEventListener('click', przegladLat);
  for (const id of ['#dn-typ', '#dn-kat', '#dn-zrodlo']) $(id).addEventListener('change', () => { ileObiektow = NA_STRONE; rysujObiekty(); });
  $('#dn-szukaj').addEventListener('input', () => { ileObiektow = NA_STRONE; rysujObiekty(); });
  $('#dn-wiecej').addEventListener('click', () => { ileObiektow += NA_STRONE; rysujObiekty(); });
  el.addEventListener('click', e => {
    const t = e.target;
    const filtr = t.closest('[data-filtr]');
    if (filtr) { filtrProblemow = filtr.dataset.filtr; wszystkieProblemy = false; rysujProblemy(); return; }
    if (t.closest('[data-akcja="wszystkie-problemy"]')) { wszystkieProblemy = true; rysujProblemy(); return; }
    const problem = t.closest('.zk-problem');
    if (problem) {
      const lista = filtrProblemow === 'bledy' ? wynik.bledy : wynik.uwagi;
      const p = lista[+problem.dataset.nr];
      if (p?.id && sciezka) ctx.otworzWEdytorze(sciezka, { szukaj: `"id": "${p.id}"` });
      else ctx.otworzWEdytorze(PLIK_INDEKSU);
      return;
    }
    const wiersz = t.closest('#dn-obiekty tr[data-nr]');
    if (wiersz) {
      const o = obiekty[+wiersz.dataset.nr];
      if (t.closest('[data-akcja="mapa"]')) ctx.pokazNaMapie({ rok });
      else ctx.otworzWEdytorze(sciezka, { szukaj: `"id": "${o.id}"` });
      return;
    }
    const kat = t.closest('#dn-kategorie tr[data-kat]');
    if (kat) {
      $('#dn-kat').value = kat.dataset.kat;
      ileObiektow = NA_STRONE;
      rysujObiekty();
      const tresc = el.querySelector('.zk-tresc');
      tresc.scrollTo({ top: $('#dn-obiekty').closest('.zk-karta').getBoundingClientRect().top - tresc.getBoundingClientRect().top + tresc.scrollTop - 10, behavior: 'smooth' });
      return;
    }
    const wRok = t.closest('#dn-tabela-lat tr[data-rok]');
    if (wRok) {
      $('#dn-rok').value = wRok.dataset.rok;
      wczytajRok(+wRok.dataset.rok);
      el.querySelector('.zk-tresc').scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  async function odswiez() {
    try {
      indeks = await wczytajIndeks(ctx.korzen());
      zasady = (await czytajJsonZ(ctx.korzen(), PLIK_ZASAD).catch(() => null))?.dane ?? null;
    } catch (e) {
      $('#dn-kafle').innerHTML = `<div class="komunikat blad">Nie wczytano indeksu obiektów: ${esc(e.message)}</div>`;
      return;
    }
    lata = lataIndeksu(indeks);
    if (rok == null || !lata.includes(rok)) rok = rokStartowy(lata);
    $('#dn-rok').innerHTML = opcjeLat(lata, rok);
    if (rok != null) await wczytajRok(rok);
  }

  return {
    ustawKorzen() { wczytano = false; indeks = null; rok = null; $('#dn-karta-lat').hidden = true; },
    /** Pokazanie zakładki – za pierwszym razem wczytuje dane. */
    async pokaz() {
      if (wczytano) return;
      wczytano = true;
      await odswiez();
    },
    odswiez,
    /** Do testów i innych zakładek: wynik ostatniej kontroli. */
    wynik: () => wynik
  };
}
