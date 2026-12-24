// Zakładka „Źródła” (etap 9c): skąd pochodzą dane wybranego roku.
//
//   • Pochodzenie obiektów – obiekty roku pogrupowane według pola "zrodloInformacji"
//     (dokument-<rok> = opis 1:1 z kalendarium PDF, dokument-ruchy-<rok> = ruch z kalendarium, brak = własny opis);
//   • Pliki źródłowe roku – mapa-historyczna/zrodla/<rok>/ (kategorie.txt, obszary.txt, uwagi.txt…), podgląd tekstu;
//   • Dokumenty PDF – wszystkie PDF-y w folderze projektu (te z rokiem w nazwie na górze), podgląd w studiu.
// Tylko do odczytu.

import { esc, rozmiar } from './pomocnicze.js';
import { uchwytZeSciezki } from './folder.js';
import {
  czytajTekstZ, plikiFolderu, wczytajIndeks, lataIndeksu, obiektyRokuZ, NAZWY_TYPOW, IKONY_TYPOW, opcjeLat, rokStartowy, odmiana
} from './pliki-studia.js';

const FOLDER_ZRODEL = 'mapa-historyczna/zrodla';
const POMIJANE = new Set(['node_modules', '.git', '.vscode', '_kopie', 'lata', 'flagi', 'grafika', 'obiekty', 'miasto cale', 'czcionki', 'dane-ne']);
const MAX_PODGLADU = 400 * 1024;
const OPISY_PLIKOW = {
  'kategorie.txt': 'kategorie wydarzeń roku',
  'obszary.txt': 'granice, okupacje, statusy (obszary)',
  'panstwa.txt': 'państwa i ich kody',
  'ruchy.txt': 'ruchy wojsk (własne)',
  'ruchy-dokument.txt': 'ruchy wojsk przepisane z kalendarium PDF',
  'uwagi.txt': 'decyzje i uwagi do roku',
  'znaczniki.txt': 'wydarzenia (znaczniki) z kalendarium',
  'ksztalty.json': 'kształty pomocnicze (wycinanie obszarów)'
};

/** Czy nazwa PDF-u dotyczy roku: rok w nazwie albo zakres lat „1900-2019”. */
export function pdfDlaRoku(nazwa, rok) {
  if (new RegExp(`(^|[^0-9])${rok}([^0-9]|$)`).test(nazwa)) return true;
  for (const m of nazwa.matchAll(/(?:^|[^0-9])(1[89]\d\d|20\d\d)\s*[-–_]\s*(1[89]\d\d|20\d\d)(?=[^0-9]|$)/g)) {
    if (+m[1] <= rok && rok <= +m[2]) return true;
  }
  return false;
}

/** Opis wartości pola zrodloInformacji. */
function opisZrodla(z, rok) {
  if (!z) return { nazwa: '✎ Własny opis', opis: 'Bez pola zrodloInformacji – opis napisany samodzielnie (limit zdań w narzedzia/zasady.json).' };
  let m = /^dokument-ruchy-(\d{4})$/.exec(z);
  if (m) return { nazwa: `📄 Ruchy z kalendarium ${m[1]}`, opis: `Ruch wojsk przepisany z kalendarium PDF roku ${m[1]} (lista w zrodla/${m[1]}/ruchy-dokument.txt).` };
  m = /^dokument-(\d{4})$/.exec(z);
  if (m) return { nazwa: `📄 Kalendarium ${m[1]}`, opis: `Opis przepisany 1:1 z kalendarium PDF roku ${m[1]}${+m[1] !== rok ? ' (obiekt z innego roku)' : ''}.` };
  if (z === 'opisy-wrzesien-1939') return { nazwa: '📄 Kampania wrześniowa 1939 – opisy', opis: 'Opis z PDF-a „Kampania wrześniowa 1939 – opisy”; lista w studio/kroniki/OPISY-WRZESIEN.md.' };
  return { nazwa: `📄 ${z}`, opis: 'Inne źródło.' };
}

export function utworzZakladkeZrodla({ el, ctx }) {
  let indeks = null, lata = [], rok = null, obiekty = [], sciezkaRoku = null;
  let pdfy = null, plikiRoku = [], wybrane = 'pochodzenie', adresPdf = null, wczytano = false, numer = 0;

  el.innerHTML = `
    <header class="zk-pasek">
      <h2>Źródła</h2>
      <label class="zk-pole">Rok <select id="zr-rok"></select></label>
      <span class="zk-odstep"></span>
      <button type="button" class="przycisk maly" id="zr-odswiez" title="Poszukaj PDF-ów w folderze projektu jeszcze raz">🔄 Odśwież listę</button>
    </header>
    <div class="zk-dwie-kolumny">
      <aside class="zk-boczny" id="zr-lista"></aside>
      <section class="zk-podglad" id="zr-podglad"></section>
    </div>`;
  const $ = s => el.querySelector(s);

  // ---------- PDF-y w projekcie ----------
  async function szukajPdf() {
    const wynik = [];
    async function przejdz(d, sciezka, glebokosc) {
      if (glebokosc > 7) return;
      for await (const [nazwa, u] of d.entries()) {
        if (u.kind === 'directory') {
          if (!POMIJANE.has(nazwa) && !nazwa.startsWith('.')) await przejdz(u, sciezka ? `${sciezka}/${nazwa}` : nazwa, glebokosc + 1);
        } else if (/\.pdf$/i.test(nazwa)) {
          const plik = await u.getFile();
          wynik.push({ nazwa, sciezka: sciezka ? `${sciezka}/${nazwa}` : nazwa, rozmiar: plik.size });
        }
      }
    }
    await przejdz(ctx.korzen(), '', 0);
    return wynik.sort((a, b) => a.sciezka.localeCompare(b.sciezka, 'pl', { numeric: true }));
  }

  // ---------- lista po lewej ----------
  function rysujListe() {
    const dlaRoku = (pdfy ?? []).filter(p => pdfDlaRoku(p.nazwa, rok));
    const pozycja = (klucz, tytul, opis, extra = '') =>
      `<button type="button" class="zk-pozycja${wybrane === klucz ? ' aktywna' : ''}" data-klucz="${esc(klucz)}"${extra}>
        <span class="zk-pozycja-tytul">${tytul}</span>${opis ? `<span class="zk-pozycja-opis">${opis}</span>` : ''}</button>`;
    const pdf = p => pozycja(`pdf:${p.sciezka}`, `📕 ${esc(p.nazwa)}`, `${esc(p.sciezka.replace(/\/[^/]*$/, '') || 'folder główny')} · ${rozmiar(p.rozmiar)}`, ` title="${esc(p.sciezka)}"`);
    $('#zr-lista').innerHTML =
      pozycja('pochodzenie', `📊 Pochodzenie obiektów ${rok ?? ''}`, 'skąd są opisy wydarzeń, ruchów i obszarów') +
      `<div class="zk-grupa">Pliki źródłowe roku <span class="wyciszony">zrodla/${rok}/</span></div>` +
      (plikiRoku.length
        ? plikiRoku.map(p => pozycja(`txt:${FOLDER_ZRODEL}/${rok}/${p.nazwa}`, `📄 ${esc(p.nazwa)}`, esc(OPISY_PLIKOW[p.nazwa] ?? ''))).join('')
        : `<div class="zk-pusto">Brak folderu <code>${FOLDER_ZRODEL}/${rok}</code>.</div>`) +
      `<div class="zk-grupa">Dokumenty PDF dla roku ${rok}</div>` +
      (pdfy == null ? '<div class="zk-pusto">Szukanie PDF-ów…</div>'
        : dlaRoku.length ? dlaRoku.map(pdf).join('')
          : '<div class="zk-pusto">W projekcie nie ma PDF-u z tym rokiem w nazwie. Kalendaria większości lat są poza projektem – możesz wrzucić PDF do dowolnego folderu projektu (np. <code>mapa-historyczna/zrodla</code>), a pojawi się tutaj.</div>') +
      (pdfy?.length ? `<details class="zk-wszystkie-pdf"><summary>Wszystkie dokumenty PDF w projekcie (${pdfy.length})</summary>${pdfy.map(pdf).join('')}</details>` : '');
  }

  // ---------- podgląd po prawej ----------
  function zwolnijPdf() {
    if (adresPdf) URL.revokeObjectURL(adresPdf);
    adresPdf = null;
  }
  function pokazPochodzenie() {
    const grupy = new Map();
    for (const o of obiekty) {
      const k = o.zrodloInformacji ?? '';
      if (!grupy.has(k)) grupy.set(k, []);
      grupy.get(k).push(o);
    }
    const zOpisem = obiekty.filter(o => o.opisZDokumentu);
    const wiersze = [...grupy].sort((a, b) => (a[0] === '') - (b[0] === '') || b[1].length - a[1].length).map(([z, lista]) => {
      const { nazwa, opis } = opisZrodla(z, rok);
      const typy = Object.keys(NAZWY_TYPOW).map(t => [t, lista.filter(o => o.typ === t).length]).filter(([, n]) => n)
        .map(([t, n]) => `${IKONY_TYPOW[t]} ${n}`).join(' · ');
      return `<details class="zk-zrodlo"><summary><b>${esc(nazwa)}</b> <span class="zk-licznik">${lista.length}</span>
          <span class="wyciszony zk-maly">${typy}</span><div class="zk-maly wyciszony">${esc(opis)}</div></summary>
        <div class="zk-lista-obiektow">${lista.slice(0, 300).map(o => `<button type="button" class="zk-obiekt" data-id="${esc(o.id)}" title="Otwórz plik roku w tym miejscu">
          ${IKONY_TYPOW[o.typ] ?? '?'} ${esc(o.nazwa ?? o.id)} <span class="wyciszony">${esc(o.data ?? '')}</span></button>`).join('')}
          ${lista.length > 300 ? `<div class="wyciszony zk-maly">… i ${lista.length - 300} więcej (pełna lista w zakładce „Dane”).</div>` : ''}</div></details>`;
    }).join('');
    $('#zr-podglad').innerHTML = `
      <div class="zk-podglad-glowa"><h3>Pochodzenie obiektów roku ${rok}</h3>
        <span class="wyciszony">${odmiana(obiekty.length, ['obiekt', 'obiekty', 'obiektów'])} w <code>${esc(sciezkaRoku ?? '—')}</code></span></div>
      <div class="zk-podglad-tresc">
        ${obiekty.length ? wiersze : '<div class="zk-pusto">Ten rok nie ma obiektów.</div>'}
        ${zOpisem.length ? `<details class="zk-zrodlo"><summary><b>📜 Opis z dokumentu (pole opisZDokumentu)</b> <span class="zk-licznik">${zOpisem.length}</span>
          <div class="zk-maly wyciszony">Obszary z dodatkowym opisem przepisanym z PDF (np. opisy kolonii z „Terra_Historica_Kolonializm_i_dekolonizacja_1900-2019.pdf”).</div></summary>
          <div class="zk-lista-obiektow">${zOpisem.slice(0, 300).map(o => `<button type="button" class="zk-obiekt" data-id="${esc(o.id)}">${IKONY_TYPOW[o.typ] ?? '?'} ${esc(o.nazwa ?? o.id)}</button>`).join('')}</div></details>` : ''}
      </div>`;
  }

  async function pokazTekst(sciezka) {
    const moj = ++numer;
    $('#zr-podglad').innerHTML = '<div class="zk-ladowanie">Wczytywanie…</div>';
    const t = await czytajTekstZ(ctx.korzen(), sciezka).catch(e => ({ blad: e }));
    if (moj !== numer) return;
    if (!t || t.blad) { $('#zr-podglad').innerHTML = `<div class="komunikat blad">Nie wczytano ${esc(sciezka)}${t?.blad ? `: ${esc(t.blad.message)}` : ''}.</div>`; return; }
    const tekst = t.tekst.length > MAX_PODGLADU ? t.tekst.slice(0, MAX_PODGLADU) : t.tekst;
    $('#zr-podglad').innerHTML = `
      <div class="zk-podglad-glowa"><h3>📄 ${esc(sciezka.split('/').pop())}</h3>
        <span class="wyciszony">${esc(sciezka)} · ${rozmiar(t.plik.size)} · ${tekst.split('\n').length.toLocaleString('pl-PL')} linii</span>
        <span class="zk-odstep"></span>
        <button type="button" class="przycisk maly" data-akcja="edytuj" data-sciezka="${esc(sciezka)}">📝 Otwórz w edytorze</button></div>
      <pre class="zk-tekst">${esc(tekst)}</pre>
      ${tekst.length < t.tekst.length ? '<div class="komunikat ostrzezenie">Plik jest duży – pokazano początek. Całość: „📝 Otwórz w edytorze”.</div>' : ''}`;
  }

  async function pokazPdf(sciezka) {
    const moj = ++numer;
    zwolnijPdf();
    $('#zr-podglad').innerHTML = '<div class="zk-ladowanie">Wczytywanie PDF…</div>';
    let plik;
    try { plik = await (await uchwytZeSciezki(ctx.korzen(), sciezka)).getFile(); } catch (e) {
      if (moj === numer) $('#zr-podglad').innerHTML = `<div class="komunikat blad">Nie wczytano ${esc(sciezka)}: ${esc(e.message)}</div>`;
      return;
    }
    if (moj !== numer) return;
    adresPdf = URL.createObjectURL(new Blob([plik], { type: 'application/pdf' }));
    $('#zr-podglad').innerHTML = `
      <div class="zk-podglad-glowa"><h3>📕 ${esc(plik.name)}</h3>
        <span class="wyciszony">${esc(sciezka)} · ${rozmiar(plik.size)}</span>
        <span class="zk-odstep"></span>
        <a class="przycisk maly" href="${adresPdf}" target="_blank" rel="noopener" title="Otwórz PDF w nowej karcie przeglądarki">↗ Nowa karta</a></div>
      <iframe class="zk-pdf" src="${adresPdf}" title="${esc(plik.name)}"></iframe>`;
  }

  function pokazWybrane() {
    if (wybrane.startsWith('txt:')) pokazTekst(wybrane.slice(4));
    else if (wybrane.startsWith('pdf:')) pokazPdf(wybrane.slice(4));
    else { numer++; zwolnijPdf(); pokazPochodzenie(); }
  }

  async function wczytajRok(r) {
    rok = r;
    try {
      [{ sciezka: sciezkaRoku, obiekty }, plikiRoku] = await Promise.all([
        obiektyRokuZ(ctx.korzen(), indeks, r),
        plikiFolderu(ctx.korzen(), `${FOLDER_ZRODEL}/${r}`)
      ]);
    } catch (e) {
      obiekty = []; plikiRoku = [];
      ctx.ustawStan(`Nie wczytano danych roku ${r}: ${e.message}`, 'blad');
    }
    if (wybrane.startsWith('txt:')) wybrane = 'pochodzenie';        // pliki innego roku
    if (wybrane.startsWith('pdf:') && !pdfDlaRoku(wybrane, r) && !el.querySelector('.zk-wszystkie-pdf[open]')) wybrane = 'pochodzenie';
    rysujListe();
    pokazWybrane();
  }

  async function odswiezPdf() {
    pdfy = null;
    rysujListe();
    try { pdfy = await szukajPdf(); } catch (e) { pdfy = []; ctx.ustawStan(`Nie przeszukano folderu: ${e.message}`, 'blad'); }
    rysujListe();
  }

  $('#zr-rok').addEventListener('change', e => wczytajRok(+e.target.value));
  $('#zr-odswiez').addEventListener('click', () => odswiezPdf());
  el.addEventListener('click', e => {
    const poz = e.target.closest('.zk-pozycja[data-klucz]');
    if (poz) {
      wybrane = poz.dataset.klucz;
      for (const p of el.querySelectorAll('.zk-pozycja')) p.classList.toggle('aktywna', p === poz);
      pokazWybrane();
      return;
    }
    const ob = e.target.closest('.zk-obiekt[data-id]');
    if (ob && sciezkaRoku) { ctx.otworzWEdytorze(sciezkaRoku, { szukaj: `"id": "${ob.dataset.id}"` }); return; }
    const ed = e.target.closest('[data-akcja="edytuj"]');
    if (ed) ctx.otworzWEdytorze(ed.dataset.sciezka);
  });

  return {
    ustawKorzen() { wczytano = false; pdfy = null; rok = null; wybrane = 'pochodzenie'; },
    async pokaz() {
      if (wczytano) return;
      wczytano = true;
      try { indeks = await wczytajIndeks(ctx.korzen()); } catch (e) {
        $('#zr-podglad').innerHTML = `<div class="komunikat blad">Nie wczytano indeksu obiektów: ${esc(e.message)}</div>`;
        return;
      }
      lata = lataIndeksu(indeks);
      rok = rokStartowy(lata);
      $('#zr-rok').innerHTML = opcjeLat(lata, rok);
      odswiezPdf();
      await wczytajRok(rok);
    },
    pdfy: () => pdfy
  };
}
