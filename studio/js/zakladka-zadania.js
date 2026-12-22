// Zakładka „Zadania” (etap 9c): lista rzeczy do zrobienia przy mapie.
//
// Plik studio/zadania.json:
//   { "opis": "…", "zadania": [ { "id": "z-…", "tytul": "…", "opis": "…", "termin": "RRRR-MM-DD", "priorytet": "wysoki|sredni|niski",
//       "status": "do-zrobienia|w-toku|zrobione", "rok": 1942, "gw": "290", "nazwaPanstwa": "Polska",
//       "utworzono": "RRRR-MM-DD GG:MM", "zrobiono": "RRRR-MM-DD GG:MM" } ] }
// Pola "termin", "rok", "gw", "nazwaPanstwa", "opis" są nieobowiązkowe.
// Pod listą: notatki ze statusem „do zrobienia” (z zakładki Notatki) – żeby wszystko do zrobienia było w jednym miejscu.

import { esc } from './pomocnicze.js';
import { zapytaj } from './okno.js';
import { teraz } from './notatki-pliki.js';
import { czytajJsonZ, zapiszJsonZKopia, dzis, odmiana } from './pliki-studia.js';

export const PLIK_ZADAN = 'studio/zadania.json';
const PRIORYTETY = { wysoki: { nazwa: 'Wysoki', znak: '🔴', waga: 0 }, sredni: { nazwa: 'Średni', znak: '🟡', waga: 1 }, niski: { nazwa: 'Niski', znak: '🟢', waga: 2 } };
const STATUSY = { 'do-zrobienia': '☐ Do zrobienia', 'w-toku': '◐ W toku', zrobione: '☑ Zrobione' };
const OPIS_PLIKU = 'Zadania Studia Terra Historica. priorytet: wysoki/sredni/niski; status: do-zrobienia/w-toku/zrobione; termin RRRR-MM-DD; rok i gw (kod państwa z mapy) są nieobowiązkowe.';

/** Grupa zadania na liście (wg terminu). */
export function grupaZadania(z, dzisiaj = dzis()) {
  if (z.status === 'zrobione') return 'zrobione';
  if (!z.termin) return 'bez';
  if (z.termin < dzisiaj) return 'po';
  if (z.termin === dzisiaj) return 'dzis';
  const za7 = new Date(dzisiaj); za7.setDate(za7.getDate() + 7);
  return z.termin <= dzis(za7) ? 'tydzien' : 'pozniej';
}
const GRUPY = [['po', '⏰ Po terminie'], ['dzis', '📅 Dziś'], ['tydzien', 'Najbliższe 7 dni'], ['pozniej', 'Później'], ['bez', 'Bez terminu'], ['zrobione', '☑ Zrobione']];

export function utworzZakladkeZadania({ el, ctx, naZmianeListy }) {
  let zadania = [];
  let wczytano = false, lastModified = null;
  let edytowane = null;          // kopia edytowanego zadania (formularz) albo null
  let migawka = '';

  el.innerHTML = `
    <header class="zk-pasek">
      <h2>Zadania</h2>
      <select id="za-status" title="Które zadania pokazać">
        <option value="otwarte">Do zrobienia i w toku</option>
        <option value="">Wszystkie</option>
        <option value="zrobione">Tylko zrobione</option>
      </select>
      <select id="za-priorytet"><option value="">Każdy priorytet</option>${Object.entries(PRIORYTETY).map(([k, p]) => `<option value="${k}">${p.znak} ${p.nazwa}</option>`).join('')}</select>
      <input type="search" id="za-szukaj" placeholder="Szukaj…" autocomplete="off">
      <span class="zk-odstep"></span>
      <button type="button" class="przycisk maly glowny" id="za-nowe">+ Nowe zadanie</button>
    </header>
    <div class="zk-dwie-kolumny za-uklad">
      <section class="zk-podglad za-lewa">
        <div class="zk-podglad-tresc">
          <div id="za-lista"></div>
          <section class="zk-karta za-notatki">
            <h3>📒 Notatki „do zrobienia” <span id="za-ile-notatek" class="wyciszony"></span></h3>
            <div id="za-notatki"></div>
          </section>
        </div>
      </section>
      <aside class="zk-boczny za-formularz" id="za-formularz" hidden></aside>
    </div>`;
  const $ = s => el.querySelector(s);
  const brudny = () => !!edytowane && JSON.stringify(edytowane) !== migawka;

  // ---------- plik ----------
  async function wczytaj() {
    try {
      const w = await czytajJsonZ(ctx.korzen(), PLIK_ZADAN);
      zadania = Array.isArray(w?.dane?.zadania) ? w.dane.zadania : [];
      lastModified = w?.plik.lastModified ?? null;
    } catch (e) {
      zadania = [];
      ctx.ustawStan(`Plik ${PLIK_ZADAN} jest uszkodzony (${e.message}) – popraw go w zakładce „Pliki”.`, 'blad');
    }
    naZmianeListy?.(zadania);
  }
  async function zapiszPlik() {
    // ktoś zmienił plik poza studiem (np. w edytorze) – nie nadpisuj po cichu
    const teraz_ = (await czytajJsonZ(ctx.korzen(), PLIK_ZADAN).catch(() => null))?.plik.lastModified ?? null;
    if (teraz_ !== lastModified) throw new Error(`plik ${PLIK_ZADAN} zmienił się na dysku – odśwież zakładkę (przełącz na inną i z powrotem) i spróbuj jeszcze raz`);
    lastModified = await zapiszJsonZKopia(ctx.korzen(), ctx.kopie, PLIK_ZADAN, { opis: OPIS_PLIKU, zadania });
    naZmianeListy?.(zadania);
  }

  // ---------- lista ----------
  function rysujListe() {
    const status = $('#za-status').value, prio = $('#za-priorytet').value, szukaj = $('#za-szukaj').value.trim().toLowerCase();
    const widoczne = zadania.filter(z =>
      (!status || (status === 'otwarte' ? z.status !== 'zrobione' : z.status === status)) &&
      (!prio || z.priorytet === prio) &&
      (!szukaj || `${z.tytul} ${z.opis ?? ''} ${z.nazwaPanstwa ?? ''} ${z.rok ?? ''}`.toLowerCase().includes(szukaj)));
    const dzisiaj = dzis();
    const sort = (a, b) => (PRIORYTETY[a.priorytet]?.waga ?? 1) - (PRIORYTETY[b.priorytet]?.waga ?? 1) ||
      String(a.termin || '9999').localeCompare(String(b.termin || '9999')) || String(a.utworzono).localeCompare(String(b.utworzono));
    const otwarte = zadania.filter(z => z.status !== 'zrobione');
    const po = otwarte.filter(z => grupaZadania(z, dzisiaj) === 'po').length;
    let html = `<div class="za-podsumowanie">${odmiana(otwarte.length, ['zadanie otwarte', 'zadania otwarte', 'zadań otwartych'])}${po ? ` · <b class="zk-liczba-blad">${po} po terminie</b>` : ''} · ${odmiana(zadania.length - otwarte.length, ['zrobione', 'zrobione', 'zrobionych'])}</div>`;
    if (!zadania.length) html += '<div class="zk-pusto">Nie ma jeszcze zadań. Kliknij <b>„+ Nowe zadanie”</b>. Zadanie może mieć termin, priorytet, rok i państwo – wtedy jednym kliknięciem pokażesz je na mapie.</div>';
    else if (!widoczne.length) html += '<div class="zk-pusto">Żadne zadanie nie pasuje do filtrów.</div>';
    for (const [g, tytul] of GRUPY) {
      const lista = widoczne.filter(z => grupaZadania(z, dzisiaj) === g).sort(sort);
      if (!lista.length) continue;
      html += `<div class="zk-grupa za-grupa-${g}">${tytul} <span class="wyciszony">(${lista.length})</span></div>` + lista.map(z => `
        <div class="za-zadanie${z.status === 'zrobione' ? ' zrobione' : ''}${edytowane?.id === z.id ? ' aktywne' : ''}" data-id="${esc(z.id)}">
          <input type="checkbox" class="za-check" ${z.status === 'zrobione' ? 'checked' : ''} title="${z.status === 'zrobione' ? 'Oznacz jako niezrobione' : 'Oznacz jako zrobione'}">
          <span class="za-prio" title="Priorytet: ${esc(PRIORYTETY[z.priorytet]?.nazwa ?? 'Średni')}">${PRIORYTETY[z.priorytet]?.znak ?? '🟡'}</span>
          <div class="za-tresc">
            <div class="za-tytul">${esc(z.tytul)}</div>
            <div class="za-meta">${[
              z.status === 'w-toku' && '<span class="zk-znak-maly uwaga">w toku</span>',
              z.termin && `<span class="za-termin za-termin-${grupaZadania(z, dzisiaj)}">📅 ${esc(z.termin)}</span>`,
              z.rok != null && `rok ${z.rok}`,
              z.gw && `🏳 ${esc(z.nazwaPanstwa || `kod ${z.gw}`)}`,
              z.opis && `<span class="wyciszony">${esc(z.opis.length > 90 ? z.opis.slice(0, 88) + '…' : z.opis)}</span>`
            ].filter(Boolean).join(' · ')}</div>
          </div>
          ${z.rok != null || z.gw ? '<button type="button" class="przycisk maly" data-akcja="mapa" title="Pokaż rok i państwo na mapie">🗺</button>' : ''}
          <button type="button" class="przycisk maly" data-akcja="usun" title="Usuń zadanie">🗑</button>
        </div>`).join('');
    }
    $('#za-lista').innerHTML = html;
    rysujNotatki();
  }

  function rysujNotatki() {
    const lista = (ctx.notatkiLista?.() ?? []).filter(n => n.status === 'do-zrobienia');
    $('#za-ile-notatek').textContent = `(${lista.length})`;
    $('#za-notatki').innerHTML = lista.length
      ? lista.map(n => `<button type="button" class="zk-pozycja" data-notatka="${esc(n.plik)}" title="Otwórz notatkę">
          <span class="zk-pozycja-tytul">☐ ${esc(n.tytul)}</span>
          <span class="zk-pozycja-opis">${[n.rok != null && `rok ${n.rok}`, n.gw && (n.nazwaPanstwa || `kod ${n.gw}`), n.zmieniono && `zmieniona ${n.zmieniono}`].filter(Boolean).map(esc).join(' · ') || 'notatka ogólna'}</span></button>`).join('')
      : '<div class="zk-pusto">Żadna notatka nie ma statusu „do zrobienia”.</div>';
  }

  // ---------- formularz ----------
  async function pokazFormularz(z) {
    edytowane = structuredClone(z);
    migawka = z.id ? JSON.stringify(edytowane) : '';
    const f = $('#za-formularz');
    f.hidden = false;
    f.innerHTML = `
      <div class="za-form-glowa"><b>${z.id ? 'Zadanie' : 'Nowe zadanie'}</b><span class="zk-odstep"></span>
        <button type="button" class="przycisk maly" data-akcja="zamknij" title="Zamknij formularz">✕</button></div>
      <label>Tytuł <input type="text" data-pole="tytul" value="${esc(z.tytul ?? '')}" placeholder="Co trzeba zrobić?" autocomplete="off"></label>
      <label>Opis <textarea data-pole="opis" rows="4" placeholder="Szczegóły (nieobowiązkowe)">${esc(z.opis ?? '')}</textarea></label>
      <div class="za-form-rzad">
        <label>Termin <input type="date" data-pole="termin" value="${esc(z.termin ?? '')}"></label>
        <label>Priorytet <select data-pole="priorytet">${Object.entries(PRIORYTETY).map(([k, p]) => `<option value="${k}"${k === (z.priorytet ?? 'sredni') ? ' selected' : ''}>${p.znak} ${p.nazwa}</option>`).join('')}</select></label>
      </div>
      <label>Status <select data-pole="status">${Object.entries(STATUSY).map(([k, n]) => `<option value="${k}"${k === (z.status ?? 'do-zrobienia') ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <div class="za-form-rzad">
        <label>Rok <input type="number" data-pole="rok" min="1" max="2100" value="${z.rok ?? ''}" placeholder="—"></label>
        <label class="za-pole-panstwa">Państwo <input type="text" data-pole="panstwo" list="za-lista-panstw" value="${esc(z.nazwaPanstwa ?? (z.gw ? `kod ${z.gw}` : ''))}" placeholder="— (bez państwa)" autocomplete="off"></label>
      </div>
      <datalist id="za-lista-panstw"></datalist>
      ${z.utworzono ? `<p class="wyciszony zk-maly">Utworzono ${esc(z.utworzono)}${z.zrobiono ? ` · zrobiono ${esc(z.zrobiono)}` : ''}</p>` : ''}
      <div class="za-form-przyciski">
        ${z.id ? '<button type="button" class="przycisk maly" data-akcja="usun-form">🗑 Usuń</button>' : ''}
        <button type="button" class="przycisk maly" data-akcja="mapa-form" title="Pokaż rok i państwo na mapie">🗺 Na mapie</button>
        <span class="zk-odstep"></span>
        <button type="button" class="przycisk maly glowny" data-akcja="zapisz" title="Zapisz (Ctrl+S)">💾 Zapisz</button>
      </div>`;
    f.querySelector('[data-pole="tytul"]').focus();
    await uzupelnijPanstwa();
    rysujListe();
  }
  let slownik = [];
  async function uzupelnijPanstwa() {
    try { slownik = await ctx.slownikPanstw(edytowane?.rok ?? null); } catch { slownik = []; }
    const dl = $('#za-lista-panstw');
    if (dl) dl.innerHTML = slownik.map(p => `<option value="${esc(p.nazwa)}">kod ${esc(p.gw)}</option>`).join('');
  }
  function zamknijFormularz() {
    edytowane = null; migawka = '';
    $('#za-formularz').hidden = true;
    $('#za-formularz').innerHTML = '';
    rysujListe();
  }
  /** Czy można porzucić formularz (zapytaj o niezapisane zmiany). */
  async function mozeOpuscic() {
    if (!brudny()) return true;
    const w = await zapytaj({
      tytul: 'Niezapisane zadanie',
      tresc: `<p>Zadanie „${esc(edytowane.tytul || 'bez tytułu')}” ma niezapisane zmiany.</p>`,
      przyciski: [{ tekst: 'Anuluj', wartosc: null }, { tekst: 'Porzuć zmiany', wartosc: 'porzuc', niebezpieczny: true }, { tekst: '💾 Zapisz', wartosc: 'zapisz', glowny: true }]
    });
    if (w === 'zapisz') return zapisz();
    return w === 'porzuc';
  }

  async function zapisz() {
    if (!edytowane) return false;
    const z = edytowane;
    z.tytul = String(z.tytul ?? '').trim();
    if (!z.tytul) { ctx.ustawStan('Wpisz tytuł zadania.', 'blad'); $('#za-formularz [data-pole="tytul"]')?.focus(); return false; }
    const wynik = {
      id: z.id || `z-${Date.now().toString(36)}`, tytul: z.tytul, opis: String(z.opis ?? '').trim(), termin: z.termin || '',
      priorytet: z.priorytet || 'sredni', status: z.status || 'do-zrobienia',
      rok: z.rok === '' || z.rok == null || !Number.isFinite(+z.rok) ? null : Math.round(+z.rok),
      gw: z.gw || null, nazwaPanstwa: z.nazwaPanstwa || '', utworzono: z.utworzono || teraz(),
      zrobiono: z.status === 'zrobione' ? (z.zrobiono || teraz()) : ''
    };
    for (const k of ['opis', 'termin', 'gw', 'nazwaPanstwa', 'zrobiono']) if (!wynik[k]) delete wynik[k];
    if (wynik.rok == null) delete wynik.rok;
    const stare = zadania;
    const i = zadania.findIndex(x => x.id === wynik.id);
    zadania = i >= 0 ? zadania.map(x => (x.id === wynik.id ? wynik : x)) : [...zadania, wynik];
    try {
      await zapiszPlik();
    } catch (e) {
      zadania = stare;
      ctx.ustawStan(`Nie zapisano zadania: ${e.message}`, 'blad');
      return false;
    }
    edytowane = structuredClone(wynik);
    migawka = JSON.stringify(edytowane);
    ctx.ustawStan(`Zapisano zadanie „${wynik.tytul}”.`, 'ok');
    zamknijFormularz();
    return true;
  }

  async function zmienStatus(id, zrobione) {
    const stare = zadania;
    zadania = zadania.map(z => (z.id === id ? { ...z, status: zrobione ? 'zrobione' : 'do-zrobienia', ...(zrobione ? { zrobiono: teraz() } : { zrobiono: undefined }) } : z));
    try { await zapiszPlik(); } catch (e) { zadania = stare; ctx.ustawStan(`Nie zapisano: ${e.message}`, 'blad'); }
    if (edytowane?.id === id) zamknijFormularz(); else rysujListe();
  }

  async function usun(id) {
    const z = zadania.find(x => x.id === id);
    if (!z) return;
    const w = await zapytaj({
      tytul: 'Usunąć zadanie?',
      tresc: `<p>Zadanie „${esc(z.tytul)}” zostanie usunięte.</p><p class="wyciszony">Poprzednia wersja pliku trafi do kopii zapasowych (<code>studio/_kopie</code>).</p>`,
      przyciski: [{ tekst: 'Anuluj', wartosc: null }, { tekst: '🗑 Usuń', wartosc: 'tak', niebezpieczny: true }]
    });
    if (w !== 'tak') return;
    const stare = zadania;
    zadania = zadania.filter(x => x.id !== id);
    try { await zapiszPlik(); ctx.ustawStan(`Usunięto zadanie „${z.tytul}”.`, 'ok'); } catch (e) { zadania = stare; ctx.ustawStan(`Nie usunięto: ${e.message}`, 'blad'); }
    if (edytowane?.id === id) { edytowane = null; zamknijFormularz(); } else rysujListe();
  }

  function naMape(z) {
    if (z.rok == null && !z.gw) { ctx.ustawStan('Zadanie nie ma roku ani państwa.', 'blad'); return; }
    ctx.pokazNaMapie({ rok: z.rok ?? null, gw: z.gw ?? null });
  }

  // ---------- zdarzenia ----------
  for (const id of ['#za-status', '#za-priorytet']) $(id).addEventListener('change', rysujListe);
  $('#za-szukaj').addEventListener('input', rysujListe);
  $('#za-nowe').addEventListener('click', async () => {
    if (!(await mozeOpuscic())) return;
    pokazFormularz({ tytul: '', priorytet: 'sredni', status: 'do-zrobienia', rok: null });
  });
  el.addEventListener('input', e => {
    const p = e.target.dataset.pole;
    if (!p || !edytowane) return;
    if (p === 'panstwo') {
      const t = e.target.value.trim();
      const znany = slownik.find(x => x.nazwa === t) ?? slownik.find(x => `kod ${x.gw}` === t || x.gw === t);
      edytowane.gw = znany?.gw ?? null;
      edytowane.nazwaPanstwa = znany?.nazwa ?? '';
      e.target.classList.toggle('za-nieznane', !!t && !znany);
    } else edytowane[p] = e.target.value;
  });
  el.addEventListener('change', e => {
    if (e.target.dataset.pole === 'rok') uzupelnijPanstwa();
    if (e.target.classList.contains('za-check')) zmienStatus(e.target.closest('[data-id]').dataset.id, e.target.checked);
  });
  el.addEventListener('click', async e => {
    const t = e.target;
    if (t.classList.contains('za-check')) return;
    const notatka = t.closest('[data-notatka]');
    if (notatka) { ctx.akcjeNotatek.otworz(notatka.dataset.notatka); return; }
    const akcja = t.closest('[data-akcja]')?.dataset.akcja;
    const wiersz = t.closest('.za-zadanie');
    const z = wiersz ? zadania.find(x => x.id === wiersz.dataset.id) : null;
    if (akcja === 'zapisz') { zapisz(); return; }
    if (akcja === 'zamknij') { if (await mozeOpuscic()) zamknijFormularz(); return; }
    if (akcja === 'usun-form') { usun(edytowane.id); return; }
    if (akcja === 'mapa-form') { naMape(edytowane); return; }
    if (akcja === 'usun' && z) { usun(z.id); return; }
    if (akcja === 'mapa' && z) { naMape(z); return; }
    if (z && edytowane?.id !== z.id && (await mozeOpuscic())) pokazFormularz(z);
  });

  return {
    async ustawKorzen() {
      wczytano = false; edytowane = null; migawka = '';
      await wczytaj();
    },
    async pokaz() {
      if (!wczytano || !brudny()) { await wczytaj(); wczytano = true; }
      rysujListe();
    },
    /** Notatki się zmieniły – odśwież listę notatek do zrobienia. */
    odswiezNotatki() { if (wczytano) rysujNotatki(); },
    zapisz,
    brudny,
    zadania: () => zadania
  };
}
