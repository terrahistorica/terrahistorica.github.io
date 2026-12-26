// Karta wydarzenia: pełny opis, data, państwa, miejsca i przejście na mapę historyczną.
import { esc, podswietl, wczytajOpisy, opisyGotowe, opisMiejsca } from './dane.js';
import { symbol } from './lista.js';

const adresMapy = (w, m) => `../mapa-historyczna/index.html?rok=${w.rok}&widok=${m.lat},${m.lng},6&obiekt=${encodeURIComponent(m.id)}`;
const IKONA_MAPY = '<svg class="ikona" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/></svg>';
// [tekst](https://…) w źródłach zapisanych w danych → link
const zLinkami = t => esc(t).replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

function opisHtml(w, slowa) {
  const o = w.miejsca.map(m => ({ m, ...opisMiejsca(m.id) }));
  const rozne = new Set(o.map(x => x.opis)).size > 1;           // zwykle opis jest wspólny dla wszystkich miejsc
  const tresc = (rozne ? o : o.slice(0, 1)).map(x => `${rozne ? `<h3>${esc(x.m.nazwa)}</h3>` : ''}<p class="karta-opis">${podswietl(x.opis, slowa, true)}</p>`).join('');
  const dodatki = o.find(x => x.uwagi || x.zrodla);
  return tresc + (dodatki ? `<details><summary>Źródła i uwagi</summary>${dodatki.uwagi ? `<h3>Uwagi</h3><p>${zLinkami(dodatki.uwagi)}</p>` : ''}${dodatki.zrodla ? `<h3>Źródła</h3><p>${zLinkami(dodatki.zrodla)}</p>` : ''}</details>` : '');
}

export function utworzKarte(dialog, zamknij) {
  let otwarte = null;
  dialog.addEventListener('cancel', e => { e.preventDefault(); zamknij(); });
  dialog.addEventListener('click', e => {
    if (e.target === dialog || e.target.closest('.karta-zamknij')) zamknij();                 // tło albo przycisk
    else if (e.target.closest('[data-ponow]')) wstawOpis(otwarte, []);
  });

  async function wstawOpis(w, slowa) {
    const pole = dialog.querySelector('.karta-tekst');
    if (!opisyGotowe()) {
      pole.innerHTML = '<p class="cichy">Wczytywanie opisu…</p>';
      try { await wczytajOpisy(); } catch {
        if (otwarte === w) pole.innerHTML = '<p>Nie udało się wczytać opisu. Sprawdź połączenie z internetem.</p><p><button type="button" class="przycisk przycisk--cichy" data-ponow>Spróbuj ponownie</button></p>';
        return;
      }
      if (otwarte !== w) return;
    }
    pole.innerHTML = opisHtml(w, slowa);
  }

  return {
    otworz(w, slowa) {
      if (otwarte === w) return;
      otwarte = w;
      const regiony = [...new Set(w.miejsca.map(m => m.region).filter(Boolean))], wiele = w.miejsca.length > 1;
      const link = (m, tekst, opis) => `<a class="przycisk" href="${adresMapy(w, m)}"${opis ? ` aria-label="${esc(opis)}"` : ''}>${IKONA_MAPY}${tekst}</a>`;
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
        ${wiele ? `<ul class="karta-miejsca">${w.miejsca.map(m => `<li><span>${esc(m.nazwa)}</span>${link(m, 'Pokaż na mapie', `Pokaż na mapie: ${m.nazwa}`)}</li>`).join('')}</ul>` : `<p class="karta-akcja">${link(w.miejsca[0], 'Pokaż na mapie')}</p>`}
        <div class="karta-tekst"></div>
      </article>`;
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      wstawOpis(w, slowa);
    },
    zamknij() { otwarte = null; if (dialog.open) dialog.close(); }
  };
}
