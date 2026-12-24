// Ustawienia oglądania kroniki – wspólne dla studia i mapy, zapamiętane w przeglądarce widza.
//   • „Kronika gra mimo ruchu myszki” (domyślnie wyłączone) – włączone: kronikę zatrzymuje dopiero klik, spacja albo ⏸,
//   • „Efekty na mapie” (śnieg, ostrzał, reflektor, okrążenia) – dla osób wrażliwych na ruch,
//   • „Liczby i zakłady na mapie” – licznik ludności zajętych ziem i znaki zakładów (kronika-liczby.js),
//   • „Pytania i gry” – pytania do widza, quiz i mini-gry (kronika-nauka.js),
//   • „Tryb lekcji” – następna scena po kliknięciu, z notatkami dla prowadzącego (kronika.js).
// Te same przełączniki są w dwóch miejscach: ⚙ na pasku kroniki (kronika.js) i w oknie „Ustawienia” mapy.

const USTAWIENIA = {
  mysz: { klucz: 'studio:kronika-mysz', domyslnie: () => false, nazwa: 'Kronika gra mimo ruchu myszki',
    opis: 'Włączone: ruch myszki nie zatrzymuje kroniki. Zatrzyma ją klik w mapę, spacja albo przycisk pauzy.' },
  efekty: { klucz: 'studio:kronika-efekty-mapy', domyslnie: () => !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, nazwa: 'Efekty na mapie',
    opis: 'Śnieg, rozbłyski, reflektor i zaciskające się okrążenia.' },
  liczby: { klucz: 'studio:kronika-liczby', domyslnie: () => true, nazwa: 'Liczby i zakłady na mapie',
    opis: 'Licznik ludności zajętych ziem oraz znaki kopalń i fabryk.' },
  pytania: { klucz: 'studio:kronika-pytania', domyslnie: () => true, nazwa: 'Pytania i gry',
    opis: 'Kronika zatrzymuje się na pytaniach do widza, quizie i grach na mapie.' },
  lekcja: { klucz: 'studio:kronika-lekcja', domyslnie: () => false, nazwa: 'Tryb lekcji',
    opis: 'Następna scena dopiero po kliknięciu, spacji albo →. Widać notatki dla prowadzącego.' }
};
const sluchacze = new Set();
const esc = t => String(t).replace(/[&<>"]/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[z]));

/** Wartość przełącznika: 'mysz', 'efekty', 'liczby', 'pytania' albo 'lekcja' → true / false. */
export function ustawienie(id) {
  let w = null;
  try { w = localStorage.getItem(USTAWIENIA[id].klucz); } catch { /* bez pamięci przeglądarki */ }
  return w == null ? USTAWIENIA[id].domyslnie() : w === '1';
}
export function zmienUstawienie(id, wl) {
  try { localStorage.setItem(USTAWIENIA[id].klucz, wl ? '1' : '0'); } catch { /* bez zapamiętywania */ }
  document.querySelectorAll(`[data-ku="${id}"]`).forEach(b => b.setAttribute('aria-checked', String(!!wl)));
  for (const f of sluchacze) f(id, !!wl);
}
export const naZmianeUstawien = f => { sluchacze.add(f); };

/** Przełączniki jako HTML; kliknięcia obsługuje klikUstawien. */
export const htmlUstawien = () => Object.entries(USTAWIENIA).map(([id, u]) => `<button type="button" class="ku-wiersz" role="switch" aria-checked="${ustawienie(id)}" data-ku="${id}">
    <span class="ku-tekst"><b>${esc(u.nazwa)}</b><small>${esc(u.opis)}</small></span><i class="ku-suwak" aria-hidden="true"></i></button>`).join('');
export function klikUstawien(e) {
  const b = e.target.closest?.('[data-ku]');
  if (!b) return null;
  zmienUstawienie(b.dataset.ku, b.getAttribute('aria-checked') !== 'true');
  return b.dataset.ku;
}

/** Dopisuje sekcję „Kronika” w oknie „⚙ Ustawienia” mapy (okno buduje silnik – tu tylko dokładamy swoją część). */
let podlaczone = false;
export function podlaczOknoUstawien() {
  if (podlaczone) return;
  podlaczone = true;
  new MutationObserver(() => {
    const okno = document.querySelector('#okno-ustawien .modal-ustawienia');
    if (!okno || okno.querySelector('.ku-sekcja')) return;
    const s = document.createElement('section');
    s.className = 'ku-sekcja';
    s.innerHTML = `<b class="us-sekcja">▶ Kronika</b>${htmlUstawien()}`;
    s.addEventListener('click', klikUstawien);
    (okno.querySelector('.us-zakladki') ?? okno.querySelector('.us-strona'))?.before(s);
  }).observe(document.body, { childList: true });
}
