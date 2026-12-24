// Liczby z linii frontu (etap 18): ludność i obszar zajętych ziem, zakłady i złoża na mapie.
// Dane: liczby-<front>.json – szeregi dzień po dniu (od „dzien0”) i lista zakładów z dniem zajęcia; metoda i źródła są w pliku.
// Kronika włącza je polami "ludnosc": true (licznik pod legendą frontu) i "zaklady": true (małe znaki na mapie, które gasną,
// gdy front je mija, i zapalają się po odzyskaniu). Widz może je ukryć w ustawieniach (kronika-ustawienia.js, „liczby”).
import { ustawienie } from './kronika-ustawienia.js';

const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const pliki = new Map();
/** Dane liczb dla frontu („1939”, „1941”); dzien0 zamieniony na numer dnia jak w kronika-front.js. */
export function daneLiczb(nazwa) {
  if (!pliki.has(nazwa)) {
    const p = fetch(new URL(`liczby-${nazwa}.json`, import.meta.url)).then(o => (o.ok ? o.json() : Promise.reject(new Error(`brak danych liczbowych dla frontu „${nazwa}”`))))
      .then(d => ({ ...d, dzien0: Date.parse(`${d.dzien0}T00:00:00Z`) / 864e5 }));
    p.catch(() => pliki.delete(nazwa));
    pliki.set(nazwa, p);
  }
  return pliki.get(nazwa);
}
/** Wartość szeregu w dniu t (liczonym od dzien0, może być ułamkowy). */
export function wDniu(szereg, t) {
  if (!szereg?.length || t <= 0) return t < 0 ? 0 : szereg?.[0] ?? 0;
  const i = Math.min(szereg.length - 1, Math.floor(t)), n = Math.min(szereg.length - 1, i + 1);
  return szereg[i] + (szereg[n] - szereg[i]) * Math.min(1, t - i);
}
const pl = (x, m) => x.toLocaleString('pl-PL', { minimumFractionDigits: m, maximumFractionDigits: m });
/** Mieszkańcy (w mln) do napisu: „14,0 mln”, „600 tys.”. */
export const ludnoscTekst = mln => (mln >= 1 ? `${pl(mln, 1)} mln` : `${pl(Math.round(mln * 100) * 10, 0)} tys.`);

/** Rodzaje zakładów: nazwa i rysunek (24×24). */
export const RODZAJE_ZAKLADOW = {
  wegiel: { nazwa: 'węgiel', d: 'M5 16l3-7 5-2 5 4 1 6-4 3H8Z' },
  huta: { nazwa: 'huta', d: 'M4 20V10l4-2v3l4-3v3l4-3V4h3v16Z' },
  ropa: { nazwa: 'ropa i gaz', d: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z' },
  ruda: { nazwa: 'ruda i sole', d: 'M12 3l7 6-3 11H8L5 9Z' },
  fabryka: { nazwa: 'fabryka', d: 'M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6ZM10.5 3h3v4h-3ZM10.5 17h3v4h-3ZM3 10.5h4v3H3ZM17 10.5h4v3h-4ZM5.4 7.5l2.1-2.1 2.6 2.6L8 10.1ZM16 13.9l2.6 2.6-2.1 2.1-2.6-2.6ZM16.5 5.4l2.1 2.1L16 10.1 13.9 8ZM8 13.9l2.1 2.1-2.6 2.6-2.1-2.1Z' }
};
const ZNAK = 20;                          // px
const svgZakladu = r => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${(RODZAJE_ZAKLADOW[r] ?? RODZAJE_ZAKLADOW.fabryka).d}"/></svg>`;

/** Warstwa liczb. oznacz(warstwa, o) – karta opisu po kliknięciu; dzienTekst(d) – data słownie. */
export function utworzLiczby({ mapa, L, oznacz, dzienTekst }) {
  if (!mapa.getPane('kronikaZaklady')) { mapa.createPane('kronikaZaklady').style.zIndex = 445; mapa.getPane('kronikaZaklady').style.pointerEvents = 'none'; }
  let dane = null, opcje = {}, znaki = [], ostatni = null, nr = 0;

  const stracony = (z, t) => z.zajety != null && t != null && t >= z.zajety && !(z.odzyskany != null && t >= z.odzyskany);
  function opisZakladu(z) {
    const kiedy = d => dzienTekst(dane.dzien0 + d);
    return `${z.zajety == null ? 'Front nie doszedł do tego miejsca.' : `Front mija to miejsce ok. ${kiedy(z.zajety)}.${z.odzyskany != null ? ` Odzyskany ok. ${kiedy(z.odzyskany)}.` : ''}`} Położenie i data są przybliżone.`;
  }
  /** Przy małym przybliżeniu znaki się nie nakładają: zostaje pierwszy z listy. */
  function rozrzedz() {
    const zajete = [];
    for (const { z, m } of znaki) {
      const p = mapa.latLngToLayerPoint([z.lat, z.lng]), el = m.getElement();
      const wolne = !zajete.some(q => Math.abs(q.x - p.x) < ZNAK && Math.abs(q.y - p.y) < ZNAK);
      if (wolne) zajete.push(p);
      if (el) el.style.display = wolne ? '' : 'none';
    }
  }
  function zbuduj() {
    if (znaki.length || !dane || !opcje.zaklady) return;
    for (const z of dane.zaklady ?? []) {
      const m = L.marker([z.lat, z.lng], { pane: 'kronikaZaklady', keyboard: false, icon: L.divIcon({ className: 'kronika-zaklad', iconSize: [ZNAK, ZNAK], html: svgZakladu(z.rodzaj) }) }).addTo(mapa);
      oznacz(m, { typ: 'zaklad', staly: true, nazwa: z.nazwa, kolor: '#efc686', opis: opisZakladu(z), zrodloInformacji: 'mapa historyczno-gospodarcza Terra Historica' });
      m.getElement().title = z.nazwa;
      znaki.push({ z, m });
    }
    rozrzedz();
    mapa.on('zoomend', rozrzedz);
  }
  function usun() {
    for (const { m } of znaki) m.remove();
    znaki = [];
    mapa.off('zoomend', rozrzedz);
  }

  return {
    async wczytaj(nazwa, o) {
      const moj = ++nr;
      usun();
      dane = null; ostatni = null; opcje = o;
      if (!nazwa || !(o.ludnosc || o.zaklady)) return;
      const d = await daneLiczb(nazwa);
      if (moj === nr) dane = d;
    },
    /** Dopisek do legendy frontu w dniu d (albo ''). */
    legenda(d) {
      if (!dane || d == null || !ustawienie('liczby')) return '';
      const t = s => (typeof d === 'object' ? d[s.id] ?? dane.dzien0 : d) - dane.dzien0;                        // według planu frontu każda strona ma swój dzień
      let h = '';
      if (opcje.ludnosc) {
        const w = dane.strony.map(s => [s, wDniu(s.ludnosc, t(s))]).filter(([, l]) => l >= 0.05);
        if (w.length) h += `<div class="kl-ludnosc"><small>Ludność zajętych ziem</small>${w.map(([s, l]) => `<b><i style="--k:${esc(s.kolor)}"></i>ok. ${ludnoscTekst(l)}</b>`).join('')}<small>${esc(dane.spis)}</small></div>`;
      }
      if (opcje.zaklady) h += `<div class="kl-zaklady"><small><i class="kronika-zaklad">${svgZakladu('huta')}</i> zakład lub złoże <i class="kronika-zaklad stracony">${svgZakladu('huta')}</i> zajęte</small></div>`;
      return h;
    },
    /** Wywoływane w każdej klatce: d – dzień frontu albo null (front ukryty); klucz i zajete(szer, dł) – stan według planu frontu. */
    klatka(d, kluczPlanu = null, zajete = null) {
      if (!dane) return;
      const klucz = d == null || !ustawienie('liczby') ? null : kluczPlanu ?? Math.floor(d - dane.dzien0 + 0.001);
      if (klucz === ostatni) return;
      ostatni = klucz;
      if (klucz == null || !opcje.zaklady) { usun(); return; }
      zbuduj();
      for (const { z, m } of znaki) m.getElement()?.classList.toggle('stracony', kluczPlanu != null ? !!zajete(z.lat, z.lng) : stracony(z, klucz));
    },
    koniec() { nr++; usun(); dane = null; ostatni = null; },
    zrodla: () => dane?.zrodla ?? [],
    /** Dla testów. */
    stan: () => ({ jest: !!dane, zaklady: znaki.length, stracone: znaki.filter(x => x.m.getElement()?.classList.contains('stracony')).length, dzien: ostatni })
  };
}
