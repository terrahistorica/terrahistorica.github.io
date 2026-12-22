// Widok „📒 Notatki” (etap 5).
//
// Po lewej lista notatek z wyszukiwarką, filtrem statusu i etykietami; po prawej wybrana notatka:
// tytuł, rok, państwo, status („do zrobienia” / „zrobione”), etykiety i treść w Markdown
// (zakładki „Edycja” i „Podgląd”). Zapis: przycisk albo Ctrl+S – przed nadpisaniem pliku powstaje kopia zapasowa.
// Notatki z rokiem i państwem są też widoczne na podglądzie mapy (mapa.js).

import { esc } from './pomocnicze.js';
import { utworzPlikiNotatek, FOLDER_NOTATEK, teraz } from './notatki-pliki.js';
import { zapytaj } from './okno.js';
import { FRAZY } from './edytor.js';

const $ = id => document.getElementById(id);
const bezOgonkow = t => String(t ?? '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '');
const STATUSY = { 'do-zrobienia': 'do zrobienia', zrobione: 'zrobione' };

/** Markdown → bezpieczny HTML (marked + DOMPurify z CDN). */
export function markdownNaHtml(tekst) {
  if (typeof window.marked === 'undefined' || typeof window.DOMPurify === 'undefined') {
    return `<pre>${esc(tekst)}</pre><p class="wyciszony">(Nie wczytano bibliotek Markdown z internetu – pokazano zwykły tekst.)</p>`;
  }
  const html = window.marked.parse(String(tekst ?? ''), { gfm: true, breaks: true });
  return window.DOMPurify.sanitize(html);
}

/**
 * kopie – kopie zapasowe; slownikPanstw(rok) → [{ gw, nazwa }] (z mapa.js);
 * naPokazNaMapie({ rok, gw }); naZmianeListy(notatki) – np. odświeżenie oznaczeń na mapie
 */
export function utworzNotatki({ kopie, ustawStan, slownikPanstw, naPokazNaMapie, naZmianeListy }) {
  const pliki = utworzPlikiNotatek({ kopie });
  let notatki = [];
  let biezaca = null;              // notatka otwarta w formularzu (kopia robocza)
  let migawka = '';                // stan formularza po otwarciu/zapisie – do wykrywania zmian
  let tryb = 'edycja';
  let slownik = [];                // państwa do podpowiedzi w polu „Państwo”
  const filtr = { tekst: '', status: '', etykieta: null, kontekst: null };

  // ---------- edytor treści (CodeMirror w trybie Markdown; bez internetu – zwykłe pole tekstowe) ----------
  let cmN = null, poleTekstu = null;
  if (typeof window.CodeMirror !== 'undefined') {
    cmN = window.CodeMirror($('n-edytor'), {
      mode: 'markdown', theme: 'terra', lineWrapping: true, lineNumbers: false,
      phrases: FRAZY, tabSize: 2, indentUnit: 2,
      extraKeys: { Tab: cm => cm.execCommand('insertSoftTab'), 'Ctrl-H': 'replace' }
    });
    cmN.on('changes', odswiezZmiany);
  } else {
    poleTekstu = document.createElement('textarea');
    poleTekstu.className = 'n-pole-tekstu';
    poleTekstu.addEventListener('input', odswiezZmiany);
    $('n-edytor').append(poleTekstu);
  }
  const pobierzTresc = () => (cmN ? cmN.getValue() : poleTekstu.value);
  function ustawTresc(t) {
    if (cmN) { cmN.swapDoc(window.CodeMirror.Doc(t, 'markdown')); cmN.refresh(); }
    else poleTekstu.value = t;
  }

  // ---------- formularz ----------
  function zFormularza() {
    return {
      ...biezaca,
      tytul: $('n-tytul').value.trim(),
      rok: $('n-rok').value === '' ? null : Math.round(+$('n-rok').value),
      status: $('n-status').value || null,
      tagi: $('n-tagi').value.split(',').map(s => s.trim()).filter(Boolean),
      tresc: pobierzTresc()
    };
  }
  const odcisk = n => JSON.stringify([n.tytul, n.rok, n.gw, n.status, n.tagi, n.tresc]);
  const brudna = () => !!biezaca && odcisk(zFormularza()) !== migawka;

  function wypelnij(n) {
    biezaca = { ...n, tagi: [...(n.tagi ?? [])] };
    $('n-tytul').value = n.tytul ?? '';
    $('n-rok').value = n.rok ?? '';
    $('n-panstwo').value = n.gw ? `${n.nazwaPanstwa || 'kod'} · ${n.gw}` : '';
    $('n-status').value = n.status ?? '';
    $('n-tagi').value = (n.tagi ?? []).join(', ');
    ustawTresc(n.tresc ?? '');
    migawka = odcisk(zFormularza());
    $('notatka-pusta').hidden = true;
    $('notatka-formularz').hidden = false;
    ustawTryb(n.plik && n.tresc ? tryb : 'edycja');
    odswiezZmiany();
    wczytajSlownik();
  }

  function pokazPusto() {
    biezaca = null;
    migawka = '';
    $('notatka-pusta').hidden = false;
    $('notatka-formularz').hidden = true;
    odswiezListe();
  }

  function odswiezZmiany() {
    if (!biezaca) return;
    const b = brudna();
    $('n-zapisz').disabled = !b;
    $('n-zapisz').textContent = b ? '💾 Zapisz' : '✓ Zapisane';
    $('n-plik').textContent = biezaca.plik ? `${FOLDER_NOTATEK}/${biezaca.plik}` : 'nowa notatka – jeszcze bez pliku';
    $('n-mapa').disabled = biezaca.rok == null && !biezaca.gw;
    $('n-usun').textContent = biezaca.plik ? '🗑 Usuń' : '✕ Porzuć';
    const w = $('lista-notatek').querySelector('.notatka-wiersz.aktywna .n-tytul');
    if (w) w.dataset.brudna = b ? '1' : '';
  }

  function ustawTryb(nowy) {
    tryb = nowy;
    for (const b of document.querySelectorAll('.notatka-zakladki [data-tryb]')) b.setAttribute('aria-pressed', b.dataset.tryb === tryb);
    $('n-edytor').hidden = tryb !== 'edycja';
    $('n-podglad').hidden = tryb !== 'podglad';
    if (tryb === 'podglad') {
      const t = pobierzTresc();
      $('n-podglad').innerHTML = t.trim() ? markdownNaHtml(t) : '<p class="wyciszony">Notatka nie ma jeszcze treści.</p>';
      for (const a of $('n-podglad').querySelectorAll('a[href]')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    } else cmN?.refresh();
  }

  // ---------- pole „Państwo” ----------
  async function wczytajSlownik() {
    try { slownik = await slownikPanstw(zFormularza().rok); } catch { slownik = []; }
    $('n-lista-panstw').innerHTML = slownik.map(p => `<option value="${esc(p.nazwa)} · ${esc(p.gw)}">`).join('');
  }

  function rozpoznajPanstwo(tekst) {
    tekst = tekst.trim();
    if (!tekst) return { gw: null, nazwa: '' };
    const kod = /·\s*(\d+)\s*$/.exec(tekst)?.[1] ?? (/^\d+$/.test(tekst) ? tekst : null);
    if (kod) return { gw: kod, nazwa: slownik.find(p => p.gw === kod)?.nazwa ?? (tekst.includes('·') ? tekst.split('·')[0].trim() : '') };
    const t = bezOgonkow(tekst);
    const p = slownik.find(x => bezOgonkow(x.nazwa) === t) ?? slownik.find(x => bezOgonkow(x.nazwa).includes(t));
    return p ? { gw: p.gw, nazwa: p.nazwa } : null;
  }

  $('n-panstwo').addEventListener('focus', wczytajSlownik);
  $('n-panstwo').addEventListener('change', () => {
    const p = rozpoznajPanstwo($('n-panstwo').value);
    if (!p) {
      ustawStan(`Nie rozpoznano państwa „${$('n-panstwo').value}” w roku ${zFormularza().rok ?? '(najnowszym)'} – wybierz z listy albo wpisz kod.`, 'blad');
      $('n-panstwo').classList.add('zle');
      return;
    }
    $('n-panstwo').classList.remove('zle');
    biezaca.gw = p.gw;
    biezaca.nazwaPanstwa = p.nazwa;
    $('n-panstwo').value = p.gw ? `${p.nazwa || 'kod'} · ${p.gw}` : '';
    odswiezZmiany();
  });
  $('n-rok').addEventListener('change', () => { odswiezZmiany(); wczytajSlownik(); });
  for (const id of ['n-tytul', 'n-rok', 'n-status', 'n-tagi']) $(id).addEventListener('input', odswiezZmiany);
  $('n-tytul').addEventListener('input', () => {        // tytuł na liście zmienia się razem z wpisywanym
    const w = $('lista-notatek').querySelector('.notatka-wiersz.aktywna .n-tytul');
    if (w) w.textContent = $('n-tytul').value || (biezaca?.plik ? 'Bez tytułu' : 'Nowa notatka');
  });
  for (const b of document.querySelectorAll('.notatka-zakladki [data-tryb]')) b.addEventListener('click', () => ustawTryb(b.dataset.tryb));

  // ---------- lista ----------
  function pasuje(n) {
    if (filtr.status === 'brak' ? n.status : filtr.status && n.status !== filtr.status) return false;
    if (filtr.etykieta && !n.tagi.includes(filtr.etykieta)) return false;
    const k = filtr.kontekst;
    if (k) {
      if (k.gw && n.gw !== k.gw) return false;
      if (k.rok != null && (k.gw ? n.rok != null && n.rok !== k.rok : n.rok !== k.rok)) return false;
    }
    if (filtr.tekst) {
      const t = bezOgonkow(filtr.tekst);
      if (![n.tytul, n.tresc, n.tagi.join(' '), n.nazwaPanstwa, n.rok ?? ''].some(x => bezOgonkow(x).includes(t))) return false;
    }
    return true;
  }

  const kolejnosc = (a, b) =>
    (a.status === 'do-zrobienia' ? 0 : 1) - (b.status === 'do-zrobienia' ? 0 : 1) ||
    String(b.zmieniono).localeCompare(String(a.zmieniono)) ||
    String(a.tytul).localeCompare(String(b.tytul), 'pl');

  function metaNotatki(n) {
    return [n.rok ?? null, n.gw ? (n.nazwaPanstwa || `kod ${n.gw}`) : null, n.tagi.length ? n.tagi.map(t => `#${t}`).join(' ') : null]
      .filter(x => x != null).map(x => esc(String(x))).join(' · ');
  }

  function odswiezListe() {
    const widoczne = notatki.filter(pasuje).sort(kolejnosc);
    const nowa = biezaca && !biezaca.plik
      ? `<div class="notatka-wiersz aktywna" data-plik=""><span class="n-ikona">✎</span><div class="n-opis">
          <div class="n-tytul" data-brudna="1">${esc($('n-tytul').value || 'Nowa notatka')}</div><div class="n-meta">jeszcze niezapisana</div></div></div>` : '';
    $('lista-notatek').innerHTML = nowa + (widoczne.map(n => `
      <div class="notatka-wiersz${biezaca?.plik === n.plik ? ' aktywna' : ''}${n.status === 'zrobione' ? ' zrobiona' : ''}" data-plik="${esc(n.plik)}">
        ${n.status ? `<input type="checkbox" class="n-check" ${n.status === 'zrobione' ? 'checked' : ''} title="${n.status === 'zrobione' ? 'Zrobione – kliknij, żeby oznaczyć jako do zrobienia' : 'Do zrobienia – kliknij, gdy zrobione'}">` : '<span class="n-ikona">📒</span>'}
        <div class="n-opis"><div class="n-tytul">${esc(n.tytul || 'Bez tytułu')}</div><div class="n-meta">${metaNotatki(n) || '<span class="wyciszony">ogólna</span>'}</div></div>
      </div>`).join('') || (nowa ? '' : `<div class="lista-pusta">${notatki.length ? 'Żadna notatka nie pasuje do filtrów.' : 'Nie ma jeszcze notatek. Kliknij „+ Nowa”.'}</div>`));

    // etykiety (z liczbą notatek)
    const ile = new Map();
    for (const n of notatki) for (const t of n.tagi) ile.set(t, (ile.get(t) ?? 0) + 1);
    $('etykiety-notatek').innerHTML = [...ile].sort((a, b) => a[0].localeCompare(b[0], 'pl')).map(([t, c]) =>
      `<button type="button" class="etykieta${filtr.etykieta === t ? ' aktywna' : ''}" data-etykieta="${esc(t)}">#${esc(t)} <span>${c}</span></button>`).join('');

    const k = filtr.kontekst;
    $('filtr-kontekstu').innerHTML = k ? `<button type="button" class="etykieta aktywna" data-kontekst="x" title="Pokaż wszystkie notatki">
      ${esc([k.nazwa || (k.gw ? `kod ${k.gw}` : ''), k.rok ?? ''].filter(Boolean).join(' · '))} ✕</button>` : '';
    const doZrobienia = notatki.filter(n => n.status === 'do-zrobienia').length;
    $('licznik-notatek').textContent = `${notatki.length}${doZrobienia ? ` · ☐ ${doZrobienia}` : ''}`;
    odswiezZmiany();
  }

  $('szukaj-notatek').addEventListener('input', () => { filtr.tekst = $('szukaj-notatek').value.trim(); odswiezListe(); });
  $('filtr-statusu').addEventListener('change', () => { filtr.status = $('filtr-statusu').value; odswiezListe(); });
  $('etykiety-notatek').addEventListener('click', e => {
    const t = e.target.closest('[data-etykieta]')?.dataset.etykieta;
    if (t == null) return;
    filtr.etykieta = filtr.etykieta === t ? null : t;
    odswiezListe();
  });
  $('filtr-kontekstu').addEventListener('click', e => { if (e.target.closest('[data-kontekst]')) { filtr.kontekst = null; odswiezListe(); } });
  $('lista-notatek').addEventListener('click', async e => {
    const w = e.target.closest('.notatka-wiersz');
    if (!w) return;
    const plik = w.dataset.plik;
    if (e.target.classList.contains('n-check')) { e.preventDefault(); await przelaczStatus(plik); return; }
    if (plik && plik !== biezaca?.plik) await otworz(plik);
  });

  // ---------- działania ----------
  /** Przed opuszczeniem notatki z niezapisanymi zmianami. Zwraca true, gdy można iść dalej. */
  async function moznaOpuscic() {
    if (!brudna()) return true;
    if (!biezaca.plik && !$('n-tytul').value.trim() && !pobierzTresc().trim()) return true;   // pusta nowa – nie ma czego żałować
    const w = await zapytaj({
      tytul: 'Niezapisana notatka',
      tresc: `<p>Notatka <b>${esc($('n-tytul').value || 'Bez tytułu')}</b> ma niezapisane zmiany.</p>`,
      przyciski: [
        { tekst: 'Anuluj', wartosc: null },
        { tekst: 'Porzuć zmiany', wartosc: 'porzuc', niebezpieczny: true },
        { tekst: '💾 Zapisz', wartosc: 'zapisz', glowny: true }
      ]
    });
    if (w === 'zapisz') return zapisz();
    return w === 'porzuc';
  }

  async function otworz(plik) {
    const n = notatki.find(x => x.plik === plik);
    if (!n || !(await moznaOpuscic())) return false;
    wypelnij(n);
    odswiezListe();
    return true;
  }

  async function nowa(kontekst = null) {
    if (!(await moznaOpuscic())) return false;
    wypelnij({
      plik: null, tytul: '', tresc: '', status: null, tagi: [], utworzono: teraz(),
      rok: kontekst?.rok ?? null, gw: kontekst?.gw ?? null, nazwaPanstwa: kontekst?.nazwa ?? ''
    });
    migawka = '';                  // nowa notatka liczy się jako niezapisana
    odswiezListe();
    $('n-tytul').focus();
    return true;
  }

  async function zapisz({ mimoZmian = false } = {}) {
    if (!biezaca) return false;
    const n = zFormularza();
    if ($('n-panstwo').value.trim() === '') { n.gw = null; n.nazwaPanstwa = ''; }
    if (!n.tytul) n.tytul = (n.tresc.split('\n').find(l => l.trim())?.replace(/^[#>*\-\s]+/, '').slice(0, 60)) || 'Bez tytułu';
    n.zmieniono = teraz();
    let wynik;
    try {
      wynik = await pliki.zapisz(n, { mimoZmian });
    } catch (e) {
      console.error(e);
      ustawStan(`Nie zapisano notatki: ${e.message}`, 'blad');
      return false;
    }
    if (wynik.konflikt) {
      const w = await zapytaj({
        tytul: 'Notatka zmieniła się na dysku',
        tresc: `<p>Plik <b>${esc(n.plik)}</b> został zmieniony poza studiem (np. w VS Code).</p>
          <p>Zapis zastąpi tamte zmiany (poprzednia wersja trafi do kopii zapasowych).</p>`,
        przyciski: [
          { tekst: 'Anuluj', wartosc: null, glowny: true },
          { tekst: 'Zastąp wersją ze studia', wartosc: 'tak', niebezpieczny: true }
        ]
      });
      return w ? zapisz({ mimoZmian: true }) : false;
    }
    n.plik = wynik.plik;
    n.lastModified = wynik.lastModified;
    $('n-tytul').value = n.tytul;
    biezaca = n;
    migawka = odcisk(n);
    notatki = notatki.filter(x => x.plik !== n.plik).concat({ ...n });
    odswiezListe();
    naZmianeListy?.(notatki);
    ustawStan(`Zapisano notatkę: ${FOLDER_NOTATEK}/${n.plik}`, 'ok');
    return true;
  }

  async function usun() {
    if (!biezaca) return;
    if (!biezaca.plik) {            // nowa, niezapisana – po prostu porzuć
      if (brudna() && !(await moznaOpuscic())) return;
      pokazPusto();
      return;
    }
    const w = await zapytaj({
      tytul: 'Usunąć notatkę?',
      tresc: `<p>Notatka <b>${esc(biezaca.tytul || biezaca.plik)}</b> (plik <code>${esc(biezaca.plik)}</code>) zostanie usunięta.</p>
        <p class="wyciszony">Przed usunięciem studio zrobi kopię w <code>studio/_kopie/${esc(FOLDER_NOTATEK)}/</code> – można ją stamtąd odzyskać.</p>`,
      przyciski: [
        { tekst: 'Anuluj', wartosc: null, glowny: true },
        { tekst: '🗑 Usuń', wartosc: 'tak', niebezpieczny: true }
      ]
    });
    if (!w) return;
    try {
      const kopia = await pliki.usun(biezaca.plik);
      notatki = notatki.filter(x => x.plik !== biezaca.plik);
      ustawStan(`Usunięto notatkę ${biezaca.plik}` + (kopia ? ` (kopia: ${kopia.sciezka})` : ''), 'ok');
      pokazPusto();
      naZmianeListy?.(notatki);
    } catch (e) {
      ustawStan(`Nie usunięto notatki: ${e.message}`, 'blad');
    }
  }

  /** Kliknięcie pola wyboru na liście: do zrobienia ↔ zrobione (zapisuje od razu). */
  async function przelaczStatus(plik) {
    if (biezaca?.plik === plik) {
      $('n-status').value = $('n-status').value === 'zrobione' ? 'do-zrobienia' : 'zrobione';
      await zapisz();
      return;
    }
    const n = notatki.find(x => x.plik === plik);
    if (!n) return;
    const kopiaN = { ...n, status: n.status === 'zrobione' ? 'do-zrobienia' : 'zrobione', zmieniono: teraz() };
    try {
      const wynik = await pliki.zapisz(kopiaN);
      if (wynik.konflikt) {         // ktoś zmienił plik (np. w VS Code) – najpierw wczytaj nową wersję
        ustawStan(`Notatka „${n.tytul}” zmieniła się na dysku – wczytano nową wersję, kliknij jeszcze raz.`, 'blad');
        await odswiez();
        return;
      }
      Object.assign(n, kopiaN, { lastModified: wynik.lastModified });
      ustawStan(`„${n.tytul}”: ${STATUSY[n.status]}.`, 'ok');
      odswiezListe();
      naZmianeListy?.(notatki);
    } catch (e) {
      ustawStan(`Nie zapisano statusu: ${e.message}`, 'blad');
    }
  }

  $('nowa-notatka').addEventListener('click', () => nowa(filtr.kontekst));
  $('n-zapisz').addEventListener('click', () => zapisz());
  $('n-usun').addEventListener('click', usun);
  $('n-mapa').addEventListener('click', () => {
    const n = zFormularza();
    naPokazNaMapie?.({ rok: n.rok, gw: n.gw });
  });

  /** Wczytuje notatki z dysku (np. po powrocie z VS Code). */
  async function odswiez() {
    let z;
    try { z = await pliki.wczytajWszystkie(); } catch (e) { ustawStan(`Nie wczytano notatek: ${e.message}`, 'blad'); return; }
    notatki = z;
    if (biezaca?.plik) {
      const naDysku = notatki.find(x => x.plik === biezaca.plik);
      if (!naDysku) {
        if (!brudna()) pokazPusto(); else biezaca.plik = null;      // plik usunięty poza studiem
      } else if (naDysku.lastModified !== biezaca.lastModified) {
        if (!brudna()) wypelnij(naDysku);
        else ustawStan(`Notatka ${biezaca.plik} zmieniła się na dysku – przy zapisie studio zapyta, którą wersję zostawić.`, 'blad');
      }
    }
    odswiezListe();
    naZmianeListy?.(notatki);
  }

  return {
    ustawKorzen(nowy) {
      pliki.ustawKorzen(nowy);
      notatki = [];
      pokazPusto();
    },
    odswiez,
    pokaz() { cmN?.refresh(); return odswiez(); },
    zapisz: () => zapisz(),
    nowa,
    otworz,
    /** Filtr „notatki tego państwa / roku” (z panelu mapy). */
    ustawKontekst(k) { filtr.kontekst = k; odswiezListe(); },
    lista: () => notatki,
    brudna
  };
}
