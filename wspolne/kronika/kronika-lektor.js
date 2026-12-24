// Kronika: lektor – czyta teksty scen głosem przeglądarki (Web Speech API) albo odtwarza Twoje nagranie.
//
//   "lektor"      w kroku – plik z nagraniem (np. "studio/kroniki/lektor/scena-1.mp3"); ma pierwszeństwo przed głosem przeglądarki,
//   "lektorTekst" w kroku – inny tekst do czytania niż w dymku (np. rozwinięte skróty); "" = tej sceny lektor nie czyta.
// Na start lektor jest wyłączony; widz włącza go i wybiera głos na pasku kroniki (przeglądarka to pamięta).
// Scena trwa co najmniej tak długo, jak mówi lektor. Pauza kroniki przerywa czytanie, a po wznowieniu lektor powtarza
// ostatnie zdanie od początku (przeglądarki nie umieją niezawodnie wstrzymać głosu w środku zdania).

import { jezykTeraz } from './kronika-jezyk.js';

const KLUCZ = 'studio:kronika-lektor';     // '' albo brak = wyłączony | 'auto' = głos domyślny | nazwa głosu
const MESKIE = /adam|marek|jakub|krzysztof|stefan|jacek|jan\b/i;
const NATURALNE = /natural|online|neural/i;
const mowa = () => window.speechSynthesis ?? null;
const MESKIE_EN = /ryan|guy|george|christopher|eric|david|mark|brian|andrew|thomas|male\b(?<!female)/i;

/** Polskie głosy przeglądarki, najlepsze na początku: męskie przed żeńskimi, naturalne przed zwykłymi. */
export function polskieGlosy(lista = mowa()?.getVoices() ?? []) {
  if (jezykTeraz() === 'en') {              // wersja angielska: kilka najlepszych głosów angielskich (brytyjskie przed resztą)
    const ocena = g => (MESKIE_EN.test(g.name) ? 2 : 0) + (NATURALNE.test(g.name) ? 3 : 0) + (/GB/i.test(g.lang) ? 1 : 0);
    return lista.filter(g => /^en([-_]|$)/i.test(g.lang)).sort((a, b) => ocena(b) - ocena(a)).slice(0, 8);
  }
  const ocena = g => (MESKIE.test(g.name) ? 2 : 0) + (NATURALNE.test(g.name) ? 1 : 0);
  return lista.filter(g => /^pl([-_]|$)/i.test(g.lang)).sort((a, b) => ocena(b) - ocena(a));
}
/** Krótka nazwa głosu: „Microsoft Marek Online (Natural) - Polish (Poland)” → „Marek (naturalny)”. */
export const nazwaGlosu = g => `${g.name.replace(/^(Microsoft|Google)\s+/i, '').replace(/\s*-\s*(Polish|English).*$/i, '').replace(/\s*(Online|Desktop)\b|\s*\(Natural\)/gi, '').trim()}${NATURALNE.test(g.name) ? (jezykTeraz() === 'en' ? ' (natural)' : ' (naturalny)') : ''}`;

/** Tekst dla głosu przeglądarki: bez cudzysłowów, z rozwiniętymi skrótami, które da się rozwinąć w każdym zdaniu. */
export function tekstDlaLektora(t) {
  if (jezykTeraz() === 'en') return String(t ?? '').replace(/[“”"»«]/g, '').replace(/\s+/g, ' ').replace(/(\d)\s*[–—]\s*(\d)/g, '$1 to $2').replace(/\s[–—]\s/g, ', ').trim();
  return String(t ?? '').replace(/[„”"»«]/g, '').replace(/\s+/g, ' ').replace(/(?<!\d)\d{1,3}(?: \d{3})+(?!\d)/g, x => x.replace(/ /g, ''))
    .replace(/(\d{4}) r\.(?=\s+[A-ZĄĆĘŁŃÓŚŹŻ]|\s*$)/g, '$1 roku.').replace(/(\d{4}) r\./g, '$1 roku')
    .replace(/\bok\. /g, 'około ').replace(/\bOk\. /g, 'Około ').replace(/\btys\.(?=\s+[a-ząćęłńóśźż])/g, 'tysięcy').replace(/\btys\./g, 'tysięcy.')
    .replace(/(\d)\s*[–—]\s*(\d)/g, '$1 do $2').replace(/\s[–—]\s/g, ', ').trim();
}
/** Zdania do czytania po kolei (koniec zdania = kropka, po której jest spacja i wielka litera; nie po skrócie ani liczbie porządkowej). */
export function zdania(t) {
  const w = [];
  let od = 0;
  for (const m of t.matchAll(/[.!?…]+(?=\s+[A-ZĄĆĘŁŃÓŚŹŻ0-9])/g)) {
    const kon = m.index + m[0].length;
    if (m[0] === '.' && /(^|\s)(Gen|Col|Maj|Capt|Lt|Adm|St|Mr|Dr|No|gen|marsz|feldmarsz|płk|ppłk|mjr|kpt|por|adm|im|św|ul|dr|prof|np|m\.in|ds|\d+|[A-ZŁŚŻ])\.$/.test(t.slice(Math.max(0, kon - 12), kon))) continue;
    w.push(t.slice(od, kon).trim());
    od = kon;
  }
  w.push(t.slice(od).trim());
  return w.filter(Boolean);
}

/** naZmiane() – zmiana ustawień albo listy głosów; naGlos(mowi) – lektor zaczął / skończył mówić (muzyka cichnie). */
export function utworzLektora({ naZmiane = () => {}, naGlos = () => {} } = {}) {
  let wybor = '';
  try { wybor = localStorage.getItem(KLUCZ) ?? ''; } catch { /* bez zapamiętywania */ }
  let zadanie = null;                      // { zdania, nr, tempo, stoi, audio, straznik, gotowe }
  const odczytane = [];                    // dla testów
  mowa()?.addEventListener?.('voiceschanged', () => naZmiane());
  const glos = () => { const g = polskieGlosy(); return g.find(x => x.name === wybor) ?? g[0] ?? null; };

  function koniec(z) {
    if (zadanie !== z) return;
    clearTimeout(z.straznik);
    zadanie = null;
    naGlos(false);
  }
  function mowZdanie(z) {
    if (zadanie !== z || z.stoi) return;
    if (z.nr >= z.zdania.length) { koniec(z); return; }
    const t = z.zdania[z.nr], u = new SpeechSynthesisUtterance(t), g = glos();
    if (!g) { koniec(z); return; }
    u.voice = g;
    u.lang = g.lang;
    u.rate = Math.min(2, 1.05 * z.tempo);
    const bieg = ++z.bieg;                 // przerwane zdanie też zgłasza koniec – liczy się tylko bieżące
    const dalej = () => { if (zadanie === z && z.bieg === bieg && !z.stoi) { clearTimeout(z.straznik); z.nr++; mowZdanie(z); } };
    u.onend = dalej;
    u.onerror = dalej;
    z.u = u;                               // bez uchwytu Chrome potrafi zgubić zdarzenie końca
    mowa().speak(u);
    odczytane.push(t);
    if (odczytane.length > 200) odczytane.shift();
    clearTimeout(z.straznik);              // gdyby przeglądarka nie zgłosiła końca, kronika nie może stanąć na zawsze
    z.straznik = setTimeout(() => { if (zadanie === z && z.bieg === bieg) { mowa().cancel(); dalej(); } }, (t.length / 7 / z.tempo + 4) * 1000);
  }
  return {
    wlaczony: () => wybor !== '',
    wybor: () => wybor,
    ustaw(w) {
      wybor = w || '';
      try { localStorage.setItem(KLUCZ, wybor); } catch { /* bez zapamiętywania */ }
      if (!wybor) this.stop();
      naZmiane();
    },
    /** Czyta tekst albo odtwarza nagranie (adres). Poprzednie czytanie zostaje przerwane. stoi – kronika jest w pauzie (zacznie po wznowieniu). */
    mow({ tekst = '', nagranie = null, tempo = 1, stoi = false }) {
      this.stop();
      if (!wybor) return;
      if (nagranie) {
        const audio = new Audio(nagranie);
        audio.playbackRate = tempo;
        const z = zadanie = { audio, tempo, stoi };
        audio.onended = () => koniec(z);
        audio.onerror = () => koniec(z);
        odczytane.push(nagranie);
        if (stoi) return;
        naGlos(true);
        audio.play().catch(() => koniec(z));
        return;
      }
      const l = zdania(tekstDlaLektora(tekst));
      if (!l.length || !mowa() || !glos()) return;
      zadanie = { zdania: l, nr: 0, tempo, stoi, bieg: 0 };
      if (stoi) return;
      naGlos(true);
      mowZdanie(zadanie);
    },
    mowi: () => !!zadanie,
    /** Pauza kroniki (true) i wznowienie (false). */
    wstrzymaj(w) {
      const z = zadanie;
      if (!z || z.stoi === !!w) return;
      z.stoi = !!w;
      naGlos(!w);
      if (z.audio) { if (w) z.audio.pause(); else z.audio.play().catch(() => koniec(z)); return; }
      clearTimeout(z.straznik);
      if (w) { z.bieg++; mowa().cancel(); } else mowZdanie(z);
    },
    tempo(t) { if (zadanie) { zadanie.tempo = t; if (zadanie.audio) zadanie.audio.playbackRate = t; } },
    stop() {
      const z = zadanie;
      if (!z) return;
      zadanie = null;
      clearTimeout(z.straznik);
      if (z.audio) { z.audio.onended = z.audio.onerror = null; z.audio.pause(); } else mowa()?.cancel();
      naGlos(false);
    },
    /** Dla testów. */
    stan: () => ({ wybor, mowi: !!zadanie, stoi: !!zadanie?.stoi, glos: glos()?.name ?? null, odczytane: [...odczytane] })
  };
}
