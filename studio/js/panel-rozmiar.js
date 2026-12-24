// Szerokość paneli kroniki: przycisk „Powiększ” w nagłówku i krawędź do przeciągania. Lewe panele (edytor kroniki i widok
// całej serii) mają wspólną szerokość, okno sceny po prawej – własną. Szerokości zapamiętuje przeglądarka.

const ZWYKLA = 400;                       // px
const SZEROKI = 640;
const domyslnaDuza = () => Math.min(920, Math.round(innerWidth * 0.62));

/** Przycisk do nagłówka panelu (panel rysuje się od nowa, więc obsługa jest w utworzRozmiar). */
export const htmlPrzyciskuRozmiaru = klasa => `<button type="button" class="${klasa} sp-rozmiar" title="Powiększ albo zmniejsz panel (można też przeciągnąć jego krawędź)" aria-label="Powiększ albo zmniejsz panel">
  <svg class="atlas-ikona" aria-hidden="true" viewBox="0 0 24 24"><path class="sp-wieksz" d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/><path class="sp-zmniejsz" d="M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7"/></svg></button>`;

/**
 * panel – element już wstawiony do strony; naZmiane() – po zmianie szerokości
 * strona: 'lewa' | 'prawa' – przy której krawędzi ekranu stoi panel; klucz – nazwa w localStorage
 * zwykla, najwezsza – szerokość na początek i najmniejsza; wolne() → px, ile panel może zająć najwięcej
 */
export function utworzRozmiar({ panel, naZmiane = () => {}, strona = 'lewa', klucz: KLUCZ = 'studio:szerokosc-edytora-kroniki', zwykla = ZWYKLA, najwezsza = zwykla, wolne = () => innerWidth - 140 }) {
  const KLUCZ_DUZEGO = `${KLUCZ}-duza`, PROG = zwykla + 40, znak = strona === 'prawa' ? -1 : 1;      // do PROG panel jest jeszcze „zwykły”
  const najszersza = () => Math.max(najwezsza, wolne());               // zawsze zostaje kawałek mapy, żeby było za co wrócić
  const uchwyt = document.createElement('div');
  uchwyt.className = `sp-uchwyt sp-uchwyt-${strona}`;
  uchwyt.tabIndex = 0;
  uchwyt.title = 'Przeciągnij, żeby zmienić szerokość panelu (dwa kliknięcia – duży / zwykły)';
  for (const [n, v] of [['role', 'separator'], ['aria-orientation', 'vertical'], ['aria-label', 'Szerokość panelu'], ['aria-valuemin', najwezsza]]) uchwyt.setAttribute(n, v);
  panel.classList.add('sp-panel');
  panel.after(uchwyt);

  const czytaj = k => { const v = Number(localStorage.getItem(k)); return v >= najwezsza ? v : null; };
  let szer = czytaj(KLUCZ) ?? zwykla;
  function ustaw(v, zapisz = true) {
    szer = Math.round(Math.max(najwezsza, v));
    if (Math.abs(szer - zwykla) < 14) szer = zwykla;          // przy samym brzegu wraca do zwykłej
    const px = Math.min(szer, najszersza());                  // w mniejszym oknie panel jest węższy, ale wybór zostaje
    for (const e of [panel, uchwyt]) e.style.setProperty('--sp-szer', `${px}px`);
    panel.classList.toggle('sp-duzy', px > PROG);
    panel.classList.toggle('sp-szeroki', px >= SZEROKI);      // formularze w dwóch kolumnach (studio-mapa.css)
    uchwyt.setAttribute('aria-valuenow', px);
    uchwyt.setAttribute('aria-valuemax', najszersza());
    if (zapisz) {
      localStorage.setItem(KLUCZ, szer);
      if (szer > PROG) localStorage.setItem(KLUCZ_DUZEGO, szer);
    }
    naZmiane();
  }
  const przelacz = () => ustaw(panel.classList.contains('sp-duzy') ? zwykla : czytaj(KLUCZ_DUZEGO) ?? domyslnaDuza());

  panel.addEventListener('click', e => { if (e.target.closest('.sp-rozmiar')) przelacz(); });
  uchwyt.addEventListener('dblclick', przelacz);
  uchwyt.addEventListener('keydown', e => {
    const d = { ArrowLeft: -30 * znak, ArrowRight: 30 * znak }[e.key];
    if (d) { e.preventDefault(); e.stopPropagation(); ustaw(Math.min(najszersza(), panel.offsetWidth + d)); }
  });
  uchwyt.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    uchwyt.setPointerCapture(e.pointerId);
    const x0 = e.clientX, w0 = panel.offsetWidth;
    let ruszyl = false;
    uchwyt.classList.add('ciagniety');
    const ruch = ev => { if (ruszyl || Math.abs(ev.clientX - x0) > 3) { ruszyl = true; ustaw(Math.min(najszersza(), w0 + znak * (ev.clientX - x0)), false); } };
    const koniec = () => {
      for (const [z, f] of [['pointermove', ruch], ['pointerup', koniec], ['pointercancel', koniec]]) uchwyt.removeEventListener(z, f);
      uchwyt.classList.remove('ciagniety');
      if (ruszyl) ustaw(szer);
    };
    for (const [z, f] of [['pointermove', ruch], ['pointerup', koniec], ['pointercancel', koniec]]) uchwyt.addEventListener(z, f);
  });
  addEventListener('resize', () => ustaw(szer, false));
  ustaw(szer, false);
  /** Przy otwarciu panelu: szerokość mogła się zmienić w drugim panelu. */
  return { wczytaj: () => ustaw(czytaj(KLUCZ) ?? zwykla, false) };
}
