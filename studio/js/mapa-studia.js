// Widok „Mapa lat” – prawdziwa mapa projektu w ramce (studio/mapa.html, kod ramki: mapa-ramka.js).
//
// Studio udostępnia ramce swoje usługi (window.studioUslugi: folder projektu, kopie zapasowe, pasek stanu,
// okienka z pytaniem, edytor plików, notatki), a ramka studiu – window.studioMapa (rok, widok, punkty robocze).
// Ten plik ma to samo API co dawny podgląd mapy, więc reszta studia (notatki, zadania, eksport) działa bez zmian.

import { utworzDane, sciezkaRoku, PLIK_PANSTW, wpisPanstwa } from './dane-mapy.js';

const KLUCZ = 'studio:mapa';
const MAPY = ['mapa-historyczna', 'mapa-historyczno-gospodarcza', 'mapa-geograficzna'];

/**
 * el.kontener – element widoku mapy; uslugi – { ustawStan, otworzWEdytorze, akcjeNotatek, kopie, zapytaj, skrotWidoku }
 */
export function utworzPodgladMapy({ el, uslugi }) {
  const dane = utworzDane();            // tylko dla słownika państw (pole „Państwo” w notatkach i zadaniach)
  let korzen = null;
  let ramka = null;
  let api = null;                       // window.studioMapa z ramki (po starcie mapy)
  let notatki = [];
  let widoczny = false;
  let gotowa, rozwiaz;
  const nowaObietnica = () => { gotowa = new Promise(r => { rozwiaz = r; }); };
  nowaObietnica();

  const stan = () => { try { return JSON.parse(localStorage.getItem(KLUCZ)) ?? {}; } catch { return {}; } };

  window.studioUslugi = {
    ...uslugi,
    korzen: () => korzen,
    /** Ramka gotowa (mapa wystartowała, narzędzia studia podłączone). */
    ramkaGotowa(a) {
      api = a;
      a.ustawKorzen(korzen);
      a.ustawNotatki(notatki);
      rozwiaz(a);
    },
    /** Ramka przechodzi na inny adres (inna mapa, przeładowanie po „Przenieś na mapę”). */
    ramkaZnika() {
      if (!api) return;
      api = null;
      nowaObietnica();
    }
  };

  // W czasie kroniki klawisze naciśnięte w panelu studia też sterują kroniką (←/→, spacja), a skróty studia nie działają.
  window.addEventListener('keydown', e => { if (widoczny && api?.klawiszKroniki?.(e)) e.stopImmediatePropagation(); }, true);

  function adresStartowy() {
    const st = stan();
    const u = new URL('mapa.html', location.href);
    const k = MAPY.includes(st.mapa) ? st.mapa : MAPY[0];
    u.searchParams.set('mapa', k);
    if (Number.isFinite(st.rok) && k !== 'mapa-geograficzna') u.searchParams.set('rok', st.rok);
    if (Array.isArray(st.srodek) && Number.isFinite(st.zoom)) {
      u.searchParams.set('widok', `${(+st.srodek[0]).toFixed(4)},${(+st.srodek[1]).toFixed(4)},${st.zoom}`);
    }
    return u.href.replaceAll('%2C', ',');
  }

  function utworzRamke() {
    if (ramka) return;
    ramka = document.createElement('iframe');
    ramka.className = 'ramka-mapy';
    ramka.id = 'ramka-mapy';
    ramka.title = 'Mapa projektu';
    ramka.allow = 'fullscreen';                    // przycisk „Pełny ekran” w kronice
    ramka.allowFullscreen = true;
    ramka.src = adresStartowy();
    el.kontener.replaceChildren(ramka);
  }

  return {
    /** Nowy folder projektu. */
    ustawKorzen(nowy) {
      korzen = nowy;
      dane.ustawKorzen(nowy);
      api?.ustawKorzen(nowy);
    },
    /** Ctrl+S w widoku mapy. */
    zapiszPunkt: () => api?.zapisz(),
    /** Klucz wyświetlanej mapy (mapa-historyczna / mapa-historyczno-gospodarcza / mapa-geograficzna). */
    tryb: () => api?.klucz ?? stan().mapa ?? MAPY[0],
    /** Widoczny obszar mapy { s, n, w, e } albo null. */
    granice: () => api?.granice() ?? null,
    brudnyPunkt: () => !!api?.brudny(),
    ustawNotatki(lista) {
      notatki = lista ?? [];
      api?.ustawNotatki(notatki);
    },
    /** Państwa na mapie w danym roku (dla pola „Państwo” w notatce i zadaniu): [{ gw, nazwa }]. Bez roku – najnowszy. */
    async slownikPanstw(r) {
      const lata = await dane.dostepneLata();
      if (!lata.length) return [];
      const ktory = r == null ? lata.at(-1) : Math.min(lata.at(-1), Math.max(lata[0], r));
      const panstwa = await dane.czytajJson(PLIK_PANSTW).then(w => w.dane).catch(() => null);
      const { dane: geo } = await dane.czytajJson(sciezkaRoku(ktory));
      return (geo.features ?? []).map(f => ({
        gw: String(f.id),
        nazwa: wpisPanstwa(panstwa, String(f.id), ktory)?.nazwa ?? f.properties?.name ?? `kod ${f.id}`
      })).sort((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl'));
    },
    /** Pokaż rok i państwo (z notatki, zadania); edytor: 'punkty' | 'rysunki' – otwórz też edytor studia. */
    async idzDo(cel = {}) {
      await this.pokaz();
      for (let proba = 0; proba < 3; proba++) {
        const a = await gotowa;
        if ((await a.idzDo(cel)) !== 'przeladowanie') return;
      }
    },
    /** Pokazanie widoku (za pierwszym razem tworzy ramkę z mapą). */
    async pokaz() {
      widoczny = true;
      if (!korzen) return;
      utworzRamke();
      api?.odswiez();
    },
    ukryj() {
      widoczny = false;
      api?.ukryj();
    },
    czyWidoczny: () => widoczny
  };
}
