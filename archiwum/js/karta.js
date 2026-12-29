// Karta wydarzenia: opis, data, państwa, miejsca, przejście na mapę, odnośnik do teczki, sąsiednie i powiązane wydarzenia.
import { esc, podswietl, wczytajOpisy, opisyGotowe, opisMiejsca, przypisDoPracy } from './dane.js';
import { symbol, wiersz } from './lista.js';
import { wTymCzasie, wPoblizu } from './powiazane.js';
import { gwiazdka, kopiuj } from './pamiec.js';
import { metryczki } from './spis-teczek.js';

const adresMapy = (w, m) => `../mapa-historyczna/index.html?rok=${w.rok}&widok=${m.lat},${m.lng},6&obiekt=${encodeURIComponent(m.id)}`;
const IKONA_MAPY = '<svg class="ikona" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/></svg>';
const STRZALKA = d => `<svg class="ikona" viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
// [tekst](https://…) w źródłach zapisanych w danych → link
const zLinkami = t => esc(t).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

function opisHtml(w, slowa) {
  const o = w.miejsca.map(m => ({ m, ...opisMiejsca(m.id) }));
  const rozne = new Set(o.map(x => x.opis)).size > 1;           // zwykle opis jest wspólny dla wszystkich miejsc
  const tresc = (rozne ? o : o.slice(0, 1)).map(x => `${rozne ? `<h3>${esc(x.m.nazwa)}</h3>` : ''}<p class="karta-opis">${podswietl(x.opis, slowa, true)}</p>`).join('');
  const dodatki = o.find(x => x.uwagi || x.zrodla);
  return tresc + (dodatki ? `<details><summary>Źródła i uwagi</summary>${dodatki.uwagi ? `<h3>Uwagi</h3><p>${zLinkami(dodatki.uwagi)}</p>` : ''}${dodatki.zrodla ? `<h3>Źródła</h3><p>${zLinkami(dodatki.zrodla)}</p>` : ''}</details>` : '');
}
const grupa = (tytul, lista) => (lista.length ? `<section><h3>${tytul}</h3><ol>${lista.map(x => wiersz(x.w, [], x.dopisek)).join('')}</ol></section>` : '');

/** zamknij() – zamknięcie karty; sasiad(w, ±1) – poprzednie lub następne wydarzenie z bieżącej listy; przejdz(w) – pokazanie go */
export function utworzKarte(dialog, { zamknij, sasiad, przejdz }) {
  let otwarte = null, slowaKarty = [];
  const krok = d => { const w = otwarte && sasiad(otwarte, d); if (w) przejdz(w); };
  dialog.addEventListener('cancel', e => { e.preventDefault(); zamknij(); });
  dialog.addEventListener('click', e => {
    if (e.target === dialog || e.target.closest('.karta-zamknij')) zamknij();                 // tło albo przycisk
    else if (e.target.closest('[data-ponow]')) wstawOpis(otwarte);
    else if (e.target.closest('[data-krok]')) krok(+e.target.closest('[data-krok]').dataset.krok);
    else if (e.target.closest('[data-przypis]')) kopiuj(przypisDoPracy(otwarte.nazwa, 'w=' + encodeURIComponent(otwarte.id)), e.target.closest('[data-przypis]'));
  });
  dialog.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'ArrowLeft') krok(-1); else if (e.key === 'ArrowRight') krok(1);
  });

  async function wstawOpis(w) {
    const pole = dialog.querySelector('.karta-tekst');
    if (!opisyGotowe(w.rok)) {
      pole.innerHTML = '<p class="cichy">Wczytywanie opisu…</p>';
      try { await wczytajOpisy(w.rok); } catch {
        if (otwarte === w) pole.innerHTML = '<p>Nie udało się wczytać opisu. Sprawdź połączenie z internetem.</p><p><button type="button" class="przycisk przycisk--cichy" data-ponow>Spróbuj ponownie</button></p>';
        return;
      }
      if (otwarte !== w) return;
    }
    pole.innerHTML = opisHtml(w, slowaKarty);
  }
  async function wstawTeczke(w) {
    const { teczki } = await metryczki();
    const t = teczki.find(x => x.wydarzenia.some(id => w.miejsca.some(m => m.id === id)));
    if (t && otwarte === w) dialog.querySelector('.karta-teczka').innerHTML = `<a href="?teczka=${t.id}" data-teczka="${t.id}"><img src="teczki/${t.id}/${t.obraz}" alt=""><span><b>Przeczytaj całą historię</b><span>${esc(t.tytul)}, ${t.minuty} min czytania</span></span></a>`;
  }

  return {
    otworz(w, slowa, D) {
      slowaKarty = slowa;
      if (otwarte === w) return;
      const zKlawiatury = dialog.open && document.activeElement?.closest('[data-krok]')?.dataset.krok;
      otwarte = w;
      const regiony = [...new Set(w.miejsca.map(m => m.region).filter(Boolean))], wiele = w.miejsca.length > 1;
      const link = (m, tekst, opis) => `<a class="przycisk" href="${adresMapy(w, m)}"${opis ? ` aria-label="${esc(opis)}"` : ''}>${IKONA_MAPY}${tekst}</a>`;
      const strona = d => { const s = sasiad(w, d); return `<button type="button" data-krok="${d}"${s ? ` title="${esc(s.nazwa)}"` : ' disabled'}>${d < 0 ? STRZALKA(d) + 'Poprzednie' : 'Następne' + STRZALKA(d)}</button>`; };
      dialog.innerHTML = `<article class="karta-srodek">
        <header>
          <p class="karta-temat">${symbol(w)}<span>${esc(w.tematy.length ? w.temat.nazwa : '')}</span></p>
          <button type="button" class="karta-zamknij" aria-label="Zamknij kartę"><svg class="ikona" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button>
          <h2 id="karta-tytul">${esc(w.nazwa)}</h2>
          <p class="karta-data">${esc(w.data)}</p>
        </header>
        <dl>
          <div><dt>Państwa</dt><dd>${esc(w.panstwa.join(', '))}</dd></div>
          ${w.strona ? `<div><dt>Strony</dt><dd>${esc(w.strona)}</dd></div>` : ''}
          ${regiony.length ? `<div><dt>Miejsce</dt><dd>${regiony.map(esc).join('<br>')}</dd></div>` : ''}
        </dl>
        ${wiele ? `<ul class="karta-miejsca">${w.miejsca.map(m => `<li><span>${esc(m.nazwa)}</span>${link(m, 'Pokaż na mapie', `Pokaż na mapie: ${m.nazwa}`)}</li>`).join('')}</ul>` : ''}
        <p class="karta-akcja">${wiele ? '' : link(w.miejsca[0], 'Pokaż na mapie')}${gwiazdka('w:' + w.id)}<button type="button" class="przycisk przycisk--cichy" data-przypis><span>Kopiuj przypis</span></button></p>
        <div class="karta-teczka"></div>
        <div class="karta-tekst"></div>
        <nav class="karta-kroki" aria-label="Sąsiednie wydarzenia">${strona(-1)}${strona(1)}</nav>
        <div class="karta-powiazane">${grupa('W tym samym czasie na świecie', wTymCzasie(w, D.wydarzenia))}${grupa('W pobliżu', wPoblizu(w, D.wydarzenia))}</div>
      </article>`;
      if (!dialog.open) dialog.showModal();
      else (dialog.querySelector(`[data-krok="${zKlawiatury}"]:not(:disabled)`) ?? dialog.querySelector('.karta-zamknij')).focus({ preventScroll: true });
      dialog.scrollTop = 0;
      wstawOpis(w);
      wstawTeczke(w).catch(e => console.warn('Teczki:', e.message));
    },
    zamknij() { otwarte = null; if (dialog.open) dialog.close(); }
  };
}
