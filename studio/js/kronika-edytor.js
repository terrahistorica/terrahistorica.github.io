// Studio – edytor kronik (etap 10b): układanie scenariusza kroniki na mapie, bez pisania JSON.
//
// Dwa panele w wyglądzie atlasu (granat i złoto):
//   • po lewej: zapis i odtwarzanie oraz zakładki – Sceny (lista, dodawanie), Ustawienia (tytuł, muzyka, czas, ekran),
//     Narzędzia (szablony, kontrola, wersje…) i Publikacja (mapa historyczna, plik kroniki),
//   • po prawej: duże okno wybranej sceny (klik na liście albo w punkt / strzałkę na mapie) z zakładkami
//     Treść, Wygląd, Kamera i czas, Dźwięk, Więcej; ‹ › przechodzi do sąsiedniej sceny,
//   • „Nowy punkt” i „Nowa strzałka” – własny obiekt kroniki (pole "wlasne"); przycisk „Dodaj do mapy historycznej”
//     wpisuje go też do pliku mapy (na-mape.js, zawsze po pytaniu i z kopią zapasową),
//   • na mapie: środek kamery, trasa przelotu, miejsce napisu i własnego punktu – do przeciągania,
//   • zapis do studio/kroniki/<nazwa>.json (z kopią zapasową), cofanie, usuwanie pliku,
//   • publikacja (etap 10d): kopia kroniki w mapa-historyczna/kroniki/<nazwa>.json + spis.json.

import { MIN_SKROTU, przygotujScenariusz, krotkiOpis, podzielTrase, czasZeZmiana, czasKroku, czasCzytania, tekstyKroku, nazwaRozdzialu, TEMPO_CZYTANIA, ZMIANA_CZASU, PLIKI_ZDJEC, PLIKI_FILMOW, PLIKI_DZWIEKU, napisyNagrania, MAKS_STRON } from '../../wspolne/kronika/kronika.js';
import { zapiszJsonZKopia, zapiszTekstZKopia, usunZKopia, plikiFolderu, czytajTekstZ, czytajJsonZ, folderZ, tekstJson, dzis, NAZWY_TYPOW } from './pliki-studia.js';
import { oknoRoznic } from './roznice.js';
import { zapytaj } from './okno.js';
import { esc } from './pomocnicze.js';
import { STYLE_PLANSZ } from '../../wspolne/kronika/kronika-plansze.js';
import { utworzMuzyke, STYLE_MUZYKI, GRUPY_MUZYKI, czyStylMuzyki } from '../../wspolne/kronika/kronika-muzyka.js';
import { EFEKTY, ODGLOSY, utworzDzwieki } from '../../wspolne/kronika/kronika-dzwieki.js';
import { polskieGlosy, tekstDlaLektora } from '../../wspolne/kronika/kronika-lektor.js';
import { czytajDate, dzienTekst, dataKrotka } from '../../wspolne/kronika/kronika-czas.js';
import { zdjeciaKroku, najazd, prostokat } from '../../wspolne/kronika/kronika-zdjecia.js';
import { ZETONY, OSTRZALY, WZORY, opisEfektow, wczytajRzeki } from '../../wspolne/kronika/kronika-efekty.js';
import { FRONTY } from '../../wspolne/kronika/kronika-front.js';
import { ile as odmiana, kontrola, scenyKroniki } from './kronika-narzedzia.js';
import { utworzOkna } from './kronika-okna.js';
import { utworzMiniatury } from './kronika-miniatury.js';
import { utworzOs } from './kronika-os.js';
import { utworzRozmiar, htmlPrzyciskuRozmiaru } from './panel-rozmiar.js';
import { podKursorem } from '../../wspolne/kronika/kronika-klik.js';
import { polaWykresu, wykresZPola, akcjaWykresu, nowyKrokNauki, polaNauki, naukaZPola, akcjaNauki, opisNauki, polaAngielskie } from './kronika-pola.js';
import { CZAS_NAUKI } from '../../wspolne/kronika/kronika-nauka.js';
import { drukujKarte } from '../../wspolne/kronika/kronika-karty.js';
import { tekstyDoTlumaczenia, wpiszSciezke, maAngielski } from '../../wspolne/kronika/kronika-jezyk.js';
import { ik, ikonaObiektu, svgSymbolu, svgRodzaju } from './kronika-ikony.js';
import { utworzNaMape, lataObiektu } from './na-mape.js';
import { bezOgonkow } from './punkty-dane.js';
import { nagrajFilm } from './kronika-film.js';
import { uchwytZeSciezki } from './folder.js';
import { szukajZdjec, pobierzZdjecie, tekstZrodla } from './commons.js';

const NAZWY_KROKOW = {
  obiekt: 'Obiekt', kamera: 'Kamera', trasa: 'Przelot po trasie', napis: 'Napis', plansza: 'Plansza', porownanie: 'Porównanie',
  zdjecie: 'Zdjęcie', film: 'Film', nagranie: 'Nagranie głosu', czekaj: 'Pauza', wyczysc: 'Wyczyść mapę', rok: 'Zmiana roku',
  linia: 'Linia', przedpo: 'Suwak „przed i po”', tymczasem: 'Tymczasem…', pytanie: 'Pytanie do widza', quiz: 'Quiz', gra: 'Gra na mapie', kolejnosc: 'Układanie wydarzeń', komentarz: 'Komentarz historyka'
};
/** Kroki, których czas liczy się z długości tekstu. */
const TYPY_Z_TEKSTEM = ['obiekt', 'napis', 'plansza', 'zdjecie', 'linia', 'przedpo', 'tymczasem', 'komentarz'];
const TYPY_NAUKI = ['pytanie', 'quiz', 'gra', 'kolejnosc', 'komentarz'];
/** Katalogi mapy wczytane przez silnik (wspolne/ruchy.js, wspolne/symbole.js). */
const rodzajeRuchu = () => Object.entries(window.MojaMapaRuchy?.rodzaje ?? {});
const opcjeRodzaju = (wybrany, pusta) => `<option value="">${esc(pusta)}</option>` + rodzajeRuchu()
  .map(([id, r]) => `<option value="${esc(id)}"${id === wybrany ? ' selected' : ''}>${esc(r.nazwa ?? id)}</option>`).join('');
const KAMERA_OBIEKTU = [['', 'automatycznie (gdy obiektu nie widać)'], ['true', 'zawsze przelot do obiektu'], ['false', 'kamera stoi'], ['sledz', 'jedzie za strzałką']];
const MAKS_COFNIEC = 60;
/** Mapy, na których można publikować kroniki: klucz mapy → folder kronik mapy (tam też spis.json i muzyka/). */
export const FOLDERY_PUBLIKACJI = { 'mapa-historyczna': 'mapa-historyczna/kroniki' };
const OPIS_SPISU = 'Kroniki opublikowane na mapie (przycisk „Kronika” na dolnym pasku). Plik zapisuje studio – edytor kroniki → „Opublikuj na mapie” / „Usuń z mapy”; ręcznie go nie zmieniaj. Instrukcja: wspolne/kronika/CZYTAJ-MNIE.md';
/** Kronika w wersji na mapę: bez opisu „tylko dla Ciebie”, własna muzyka jako kopia w folderze kronik mapy (muzyka/<plik>). */
export function doPublikacji(d) {
  const p = structuredClone(d);
  delete p.opis;
  delete p.materialy;                       // lista zdjęć do wybrania – tylko dla autora
  if (typeof p.muzyka === 'string' && !czyStylMuzyki(p.muzyka)) p.muzyka = `muzyka/${p.muzyka.split('/').pop()}`;
  for (const k of (p.kroki ?? []).flatMap(zGaleria)) for (const pole of POLA_PLIKOW) if (plikPola(k, pole)) k[pole] = naMapiePlik(k[pole]);
  return p;
}
/** Pola kroku, które mogą być ścieżką pliku: zdjęcie / film / nagranie, obraz przy nagraniu, muzyka od tej sceny, nagranie lektora. */
const POLA_PLIKOW = ['plik', 'obraz', 'muzyka', 'lektor', 'portret'];
/** Krok i zdjęcia jego galerii. */
const zGaleria = k => [k, ...(Array.isArray(k?.galeria) ? k.galeria.filter(Boolean) : [])];
/** Pola, które ma każde zdjęcie galerii (w formularzu: wybrane zdjęcie). */
const POLA_ZDJECIA = new Set(['plik', 'tytul', 'podpis', 'cytat', 'zrodlo', 'link', 'efektZdjecia', 'skala']);
/** Ścieżka pliku z folderu projektu; adres https (np. film z Wikimedia Commons) gra z internetu i nie jest kopiowany. */
const plikPola = (k, pole) => (typeof k?.[pole] === 'string' && k[pole].includes('/') && !/^https?:/i.test(k[pole]) ? k[pole] : null);
/** Pliki, których używa kronika (muzyka, zdjęcia, filmy, nagrania, lektor): [ścieżka w kronice…]. */
export function plikiKroniki(d) {
  const w = new Set();
  if (typeof d?.muzyka === 'string' && !czyStylMuzyki(d.muzyka)) w.add(d.muzyka);
  for (const k of (d?.kroki ?? []).flatMap(zGaleria)) for (const pole of POLA_PLIKOW) if (plikPola(k, pole)) w.add(k[pole]);
  return [...w];
}
/** Miejsce kopii pliku kroniki na mapie: media/, nagrania/, lektor/ albo muzyka/<plik> (względem folderu kronik mapy). */
export function naMapiePlik(s) {
  const f = PLIKI_ZDJEC.test(s) || PLIKI_FILMOW.test(s) ? 'media' : /(^|\/)(nagrania|lektor)\/[^/]+$/.exec(s)?.[2] ?? 'muzyka';
  return `${f}/${s.split('/').pop()}`;
}
const zaokr = (v, n = 4) => Math.round(v * 10 ** n) / 10 ** n;
const rodzajKroku = k => (k.typ === 'kamera' && Array.isArray(k.trasa) ? 'trasa' : k.typ);
/** Wskaźniki planszy porównania wybrane na start (żołnierze, samoloty, czołgi, działa). */
export const WSKAZNIKI_STARTOWE = ['silyCow', 'samoloty', 'czolgi', 'artyleria'];

/** Nazwa pliku z tytułu: „Operacja „Barbarossa” 1941” → operacja-barbarossa-1941. */
export function nazwaPliku(tytul) {
  const PL = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };
  const s = String(tytul ?? '').toLowerCase().replace(/[ąćęłńóśźż]/g, z => PL[z])
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
  return s || 'kronika';
}

/** Przybliżony czas kroniki w sekundach (najdłuższy krok sceny + opóźnienia). */
function odcinekTrasy(o, k) {
  const pkt = o?.pkt ?? [];
  if (!Array.isArray(k.odcinek)) return pkt;
  const a = Math.max(0, +k.odcinek[0]), b = Math.min(pkt.length - 1, +k.odcinek[1]);
  return b > a ? pkt.slice(a, b + 1) : pkt;
}
/**
 * Czasy scen: [{ czas, kroki: [i…], glowny: i najdłuższego kroku }].
 * auto – kronika z "czasAuto" (czas z długości tekstu); obiektKroku(k, i) → obiekt mapy (gdy krok nie ma własnego tekstu).
 */
export function czasyScen(kroki, zmiana = 0, { auto = false, obiektKroku = () => null } = {}) {
  const sceny = [];
  const cz = (v, d) => czasZeZmiana(Number(v) || d, zmiana);
  const czT = (k, i, n = null) => {
    const c = n == null ? k : { ...k, czas: k.czesci?.[n]?.czas ?? k.czas };
    return czasZeZmiana(czasKroku(c, k.typ, auto, ...tekstyKroku(k, k.typ === 'obiekt' ? obiektKroku(k, i) : null, n)), zmiana);
  };
  for (const [i, k] of (kroki ?? []).entries()) {
    if (!k.razem || !sceny.length) sceny.push({ czas: 0, kroki: [], glowny: i });
    const po = Number(k.po) || 0;
    let t = 0;
    switch (rodzajKroku(k)) {
      case 'obiekt': {
        const lot = k.kamera === false ? 0 : k.kamera === 'sledz' ? 1.4 : 0.9;
        const ile = Array.isArray(k.podziel) ? k.podziel.length + 1 : 0;
        if (!ile) t = czT(k, i) + lot; else for (let n = 0; n < ile; n++) t += czT(k, i, n) + lot;
        break;
      }
      case 'porownanie': t = cz(k.czas, 12); break;
      case 'kamera': t = Number(k.lot ?? 2.5) + 0.15; break;
      case 'trasa': t = cz(k.lot, 6) + 1.2; break;
      case 'napis': t = czT(k, i); break;
      case 'plansza': case 'linia': case 'komentarz': t = czT(k, i); break;
      case 'pytanie': case 'quiz': case 'gra': case 'kolejnosc': t = CZAS_NAUKI[k.typ]; break;
      case 'przedpo': t = czT(k, i) + Number(k.lot ?? 1.8) + 0.5; break;
      case 'tymczasem': t = czT(k, i) + 0.6; break;
      case 'zdjecie': t = czT(k, i); break;
      case 'film': t = Number(k.czas) > 0 ? cz(k.czas, 10) : Number(k.do) > (Number(k.od) || 0) ? Number(k.do) - (Number(k.od) || 0) : 10; break;
      case 'nagranie': t = (Number(k.do) > (Number(k.od) || 0) ? Number(k.do) - (Number(k.od) || 0) : 15) + 0.6; break;
      case 'czekaj': t = cz(k.czas, 2); break;
      case 'wyczysc': t = 0.4; break;
      case 'rok': t = 1.5; break;
    }
    const s = sceny.at(-1);
    s.kroki.push(i);
    if (po + t > s.czas) { s.czas = po + t; s.glowny = i; }
  }
  return sceny;
}
export const czasKroniki = (kroki, zmiana, opcje) => Math.round(czasyScen(kroki, zmiana, opcje).reduce((a, s) => a + s.czas, 0));
const zmianaTekst = z => (!z ? 'domyślnie' : `${z > 0 ? '+' : '−'}${Math.abs(z)} s na scenę`);
const czasTekst = s => (s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`);

/**
 * mapa, L – mapa Leaflet; rodzic – element na panel; klucz – mapa (mapa-historyczna…); folder – studio/kroniki
 * rok() / ustawRok(r) – rok mapy; obiektyRoku(r) → Promise<[obiekt…]>
 * korzen() – folder projektu; kopie – kopie zapasowe; ustawStan(tekst, rodzaj)
 * odtworz(dane, odSceny) – podgląd kroniki; kronikaTrwa() – czy kronika jest teraz odtwarzana
 * otworzWEdytorze(sciezka) – plik w edytorze kodu studia; przedOtwarciem() → Promise<bool> (np. zamknięcie Edytora studia)
 * naZapis() – po zapisie / usunięciu (np. odświeżenie listy kronik)
 * daneMapy, kopieMapy – dane mapy studia i kopie zapasowe jej plików („Dodaj do mapy historycznej”)
 * poZamknieciu(rok | null) – autor zamknął edytor; rok – rok mapy, do którego coś dopisano (mapa wczyta się od nowa)
 * mapaKroniki – obiekty kroniki na mapie zamiast zwykłych: { pokaz(dane|null, opcje), zaznacz(krok), zasieg() } (odtwarzacz)
 * potencjal() → Promise z danymi okna „Potencjał” mapy (plansze porównań)
 * zestawyMapy() → Promise<[{ id, nazwa }]> – gotowe zestawy mapy (pole „Zestaw na mapie”)
 */
export function utworzEdytorKronik({ mapa, L, rodzic, klucz, folder, rok, ustawRok, obiektyRoku, korzen, kopie, ustawStan,
  odtworz, odtworzFilm = null, gracz = null, kronikaTrwa, mapaKroniki = { pokaz: async () => {}, zaznacz() {}, zasieg: () => null }, otworzWEdytorze, przedOtwarciem = async () => true, naZapis = () => {}, daneMapy, kopieMapy = kopie, poZamknieciu = () => {}, potencjal = async () => null, zestawyMapy = async () => [] }) {
  let dane = null;                // scenariusz w edycji
  let sciezka = null;             // plik (null = jeszcze niezapisana kronika)
  let zapisany = '';              // tekst ostatnio zapisanej wersji (porównanie = niezapisane zmiany)
  let wybrany = -1;               // indeks rozwiniętego kroku
  let szukanie = false, szukanyTekst = '', szukanyTyp = '';     // wyszukiwarka obiektów mapy
  let koniecTrybu = -1e4;
  let tryb = null;                // { rodzaj: 'trasa' | 'napis', punkty: [] }
  let cofnij = [], poprzedni = '';
  const obiekty = new Map();      // rok → Map(id → obiekt) | Promise
  const tekst = () => JSON.stringify(dane);
  const FOLDER_MUZYKI = `${folder}/muzyka`;
  let plikiMuzyki = [];
  let odsluch = null, odsluchGra = null;           // podgląd muzyki w edytorze: id rodzaju albo ścieżka pliku, null = cisza
  /** Gra podaną muzykę; ta sama jeszcze raz (albo null) – cisza. */
  async function odsluchaj(m, wlacz = m != null && odsluchGra !== m) {
    odsluchGra = null;
    odsluch?.stop(true);
    if (wlacz && dane) {
      if (probaGra) zatrzymajProbe();
      let zrodlo = m;
      if (!czyStylMuzyki(m)) {
        try { zrodlo = URL.createObjectURL(await (await uchwytZeSciezki(korzen(), m)).getFile()); }
        catch { ustawStan(`Kronika: nie ma pliku muzyki ${m}`, 'blad'); zrodlo = null; }
      }
      if (zrodlo) { odsluch ??= utworzMuzyke(); odsluchGra = m; await odsluch.start(zrodlo); }
    }
    for (const b of panel.querySelectorAll('[data-sluchaj]')) { const gra = b.dataset.sluchaj === odsluchGra; b.classList.toggle('gra', gra); b.innerHTML = ik(gra ? 'stop' : 'graj'); }
  }
  /** Wybór muzyki: całej kroniki ('meta') albo od wybranej sceny ('krok'). */
  function wybierzMuzyke(gdzie, id) {
    if (gdzie === 'meta') { if (id === 'wbudowana') delete dane.muzyka; else dane.muzyka = id === 'brak' ? false : id; }
    else { const k = dane.kroki[wybrany]; if (!k) return; if (!id) delete k.muzyka; else k.muzyka = id === 'cisza' ? false : id; }
    if (odsluchGra) odsluchaj(STYLE_MUZYKI.some(s => s.id === id) || id.includes('/') ? id : null, STYLE_MUZYKI.some(s => s.id === id) || id.includes('/'));   // słuchana muzyka zmienia się od razu
    zatwierdz();
    rysuj();
  }
  // podgląd efektu, odgłosów albo lektora wybranego kroku (▶ przy polu)
  let probaGra = null, probaDzwieki = null, probaMuzyka = null, probaKoniec = null, probaAudio = null;
  function zatrzymajProbe() {
    clearTimeout(probaKoniec);
    probaDzwieki?.stop(true);
    probaMuzyka?.stop(true);
    probaAudio?.pause();
    probaAudio = null;
    window.speechSynthesis?.cancel();
    probaGra = null;
    panel.querySelectorAll('[data-akcja="proba"]').forEach(b => { b.innerHTML = ik('graj'); });
  }
  async function proba(co, k, i, przycisk) {
    const byla = probaGra;
    zatrzymajProbe();
    if (byla === co) return;
    let s = 6;
    if (co === 'lektor') {
      if (k.lektor) {
        try { probaAudio = new Audio(URL.createObjectURL(await (await uchwytZeSciezki(korzen(), k.lektor)).getFile())); probaAudio.onended = zatrzymajProbe; probaAudio.play(); s = 600; }
        catch { ustawStan(`Kronika: nie ma pliku ${k.lektor}`, 'blad'); return; }
      } else {
        const g = polskieGlosy()[0];
        if (!g) { ustawStan('Kronika: ta przeglądarka nie ma polskiego głosu (najwięcej ma Microsoft Edge).', 'blad'); return; }
        const u = new SpeechSynthesisUtterance(tekstDlaLektora(k.lektorTekst ?? tekstDomyslnyLektora(k, i)));
        u.voice = g; u.lang = g.lang; u.rate = 1.05; u.onend = () => { if (probaGra === 'lektor') zatrzymajProbe(); };
        window.speechSynthesis.speak(u);
        s = 120;
      }
    } else {
      probaMuzyka ??= utworzMuzyke();
      probaDzwieki ??= utworzDzwieki(probaMuzyka);
      await probaMuzyka.start('cisza');
      if (!probaMuzyka.efektyWlaczone()) { ustawStan('Kronika: efekty są wyłączone przyciskiem na pasku kroniki – włącz je tam, żeby je słyszeć.', 'blad'); return; }
      if (co === 'efekt') { if (!k.efekt) return; probaDzwieki.efekt(k.efekt); s = (EFEKTY.find(e => e.id === k.efekt)?.czas ?? 4) + 0.5; }
      else { if (!k.odglosy) return; probaDzwieki.odglosy(k.odglosy); s = 8; }
    }
    probaGra = co;
    if (przycisk?.isConnected) przycisk.innerHTML = ik('stop');
    probaKoniec = setTimeout(zatrzymajProbe, s * 1000);
  }
  const tekstDomyslnyLektora = (k, i) => tekstyKroku(k, k.typ === 'obiekt' ? obiektKroku(k, i) : null).map(t => String(t ?? '').trim()).filter(Boolean).map(t => (/[.!?…]$/.test(t) ? t : `${t}.`)).join(' ');
  const FOLDER_NAGRAN = `${folder}/nagrania`, FOLDER_LEKTORA = `${folder}/lektor`;
  let plikiNagran = [], plikiLektora = [];
  async function wczytajNagrania() {
    const lista = async f => (await plikiFolderu(korzen(), f, n => PLIKI_DZWIEKU.test(n)).catch(() => [])).map(x => `${f}/${x.nazwa}`);
    const [n, l] = await Promise.all([lista(FOLDER_NAGRAN), lista(FOLDER_LEKTORA)]);
    if (n.join() !== plikiNagran.join() || l.join() !== plikiLektora.join()) { plikiNagran = n; plikiLektora = l; rysuj(); }
  }
  const FOLDER_MEDIA = `${folder}/media`;
  let plikiMedia = [];            // zdjęcia i filmy w folderze studio/kroniki/media (lista w kroku „Zdjęcie” / „Film”)
  let inneKroniki = [];           // [{ nazwa, tytul }] – kroniki do pola „Następna kronika”
  async function wczytajKroniki() {
    const p = await plikiFolderu(korzen(), folder, n => n.endsWith('.json')).catch(() => []);
    const nowe = await Promise.all(p.map(async x => ({ nazwa: x.nazwa.replace(/\.json$/i, ''), tytul: (await czytajJsonZ(korzen(), `${folder}/${x.nazwa}`).catch(() => null))?.dane?.tytul || x.nazwa })));
    if (JSON.stringify(nowe) !== JSON.stringify(inneKroniki)) { inneKroniki = nowe; rysuj(); }
  }
  const podglady = new Map();     // ścieżka → adres blob: (miniatura w formularzu)
  let quizy = [], quizyCzytane = false;     // [{ nazwa, tytul }] z folderu quizy/dane
  async function wczytajQuizy() {
    if (quizyCzytane) return;
    quizyCzytane = true;
    const p = await plikiFolderu(korzen(), 'quizy/dane', n => n.endsWith('.json')).catch(() => []);
    const wszystkie = await Promise.all(p.map(async x => ({ nazwa: x.nazwa.replace(/\.json$/i, ''), dane: (await czytajJsonZ(korzen(), `quizy/dane/${x.nazwa}`).catch(() => null))?.dane })));
    quizy = wszystkie.filter(q => Array.isArray(q.dane?.pytania) && q.dane.pytania[0]?.odpowiedzi).map(q => ({ nazwa: q.nazwa, tytul: q.dane.tytul || q.nazwa }));
    if (quizy.length && !panel.hidden) rysuj();
  }
  async function wczytajMedia() {
    wczytajKroniki();
    const p = await plikiFolderu(korzen(), FOLDER_MEDIA, n => PLIKI_ZDJEC.test(n) || PLIKI_FILMOW.test(n)).catch(() => []);
    const nowe = p.map(x => `${FOLDER_MEDIA}/${x.nazwa}`);
    if (nowe.join() !== plikiMedia.join()) { plikiMedia = nowe; rysuj(); }
  }
  function podglad(sciezka) {
    if (!sciezka) return null;
    if (/^https:/i.test(sciezka)) return sciezka;             // plik z internetu (Wikimedia Commons)
    if (!podglady.has(sciezka)) {
      podglady.set(sciezka, null);
      uchwytZeSciezki(korzen(), sciezka).then(u => u.getFile()).then(pl => { podglady.set(sciezka, URL.createObjectURL(pl)); if (!panel.hidden) rysuj(); })
        .catch(() => podglady.set(sciezka, 'brak'));
    }
    return podglady.get(sciezka);
  }
  async function wczytajMuzyke() {
    const p = await plikiFolderu(korzen(), FOLDER_MUZYKI, n => /\.(mp3|ogg|m4a|wav)$/i.test(n)).catch(() => []);
    const nowe = p.map(x => `${FOLDER_MUZYKI}/${x.nazwa}`);
    if (nowe.join() !== plikiMuzyki.join()) { plikiMuzyki = nowe; rysuj(); }
  }
  // ---------- publikacja na mapie (etap 10d) ----------
  let zestawy = null, stanZestawow = 'nie';
  function wczytajZestawy() {
    if (stanZestawow !== 'nie') return;
    stanZestawow = 'laduje';
    zestawyMapy().then(l => { zestawy = Array.isArray(l) ? l : []; stanZestawow = 'ok'; })
      .catch(e => { console.error(e); zestawy = []; stanZestawow = 'blad'; })
      .finally(() => { if (!panel.hidden) rysuj(); });
  }
  let pub = { stan: 'nie' };        // nie (mapa bez kronik / niezapisana) | sprawdzam | ok { tekst: plik na mapie albo null, wpis } | blad
  const folderPublikacji = () => FOLDERY_PUBLIKACJI[dane?.mapa] ?? null;
  const nazwaKroniki = () => sciezka?.split('/').pop().replace(/\.json$/i, '') ?? null;
  const sciezkaPublikacji = () => `${folderPublikacji()}/${nazwaKroniki()}.json`;
  async function sprawdzPublikacje() {
    if (!folderPublikacji() || !nazwaKroniki() || !korzen()) { pub = { stan: 'nie' }; odswiezPublikacje(); return; }
    pub = { stan: 'sprawdzam' };
    odswiezPublikacje();
    try {
      const plik = await czytajTekstZ(korzen(), sciezkaPublikacji());
      const spis = await czytajJsonZ(korzen(), `${folderPublikacji()}/spis.json`).catch(() => null);
      pub = { stan: 'ok', tekst: plik?.tekst ?? null, wpis: spis?.dane?.kroniki?.find?.(k => k.nazwa === nazwaKroniki()) ?? null };
    } catch (e) { pub = { stan: 'blad', blad: e.message }; }
    odswiezPublikacje();
  }
  /** Stan publikacji: brak / aktualna / nieaktualna (porównanie z tym, co jest teraz w edytorze). */
  function stanPublikacji() {
    if (pub.stan !== 'ok') return pub.stan;
    if (!pub.tekst || !pub.wpis) return 'brak';
    return pub.tekst === tekstJson(doPublikacji(dane)) ? 'aktualna' : 'nieaktualna';
  }
  function odswiezPublikacje() {
    const el = panel.querySelector('.ke-publikacja');
    if (!el || !dane) return;
    const s = stanPublikacji();
    const opis = {
      nie: sciezka ? 'tej mapy nie da się jeszcze publikować' : 'najpierw zapisz kronikę',
      sprawdzam: 'sprawdzam…',
      blad: `⚠ ${esc(pub.blad ?? '')}`,
      brak: 'nieopublikowana – kronikę widzisz tylko w studiu',
      aktualna: `<b class="ke-pub-ok">opublikowana</b>${pub.wpis?.opublikowano ? ` (${esc(pub.wpis.opublikowano)})` : ''} – na mapie jest ta sama wersja`,
      nieaktualna: `<b class="ke-pub-stara">na mapie jest starsza wersja</b>${pub.wpis?.opublikowano ? ` (${esc(pub.wpis.opublikowano)})` : ''} – kliknij „Opublikuj”, żeby ją podmienić`
    }[s];
    el.querySelector('.ke-pub-stan').innerHTML = `Na mapie: ${opis}`;
    const op = el.querySelector('[data-ke="opublikuj"]');
    op.disabled = !sciezka || s === 'sprawdzam' || s === 'aktualna' || s === 'blad';
    op.innerHTML = ik('opublikuj') + (s === 'nieaktualna' ? 'Opublikuj nową wersję' : 'Opublikuj na mapie');
    el.querySelector('[data-ke="zdejmij"]').disabled = !(s === 'aktualna' || s === 'nieaktualna' || (pub.stan === 'ok' && (pub.tekst || pub.wpis)));
  }
  /** Kopia pliku binarnego (muzyka) – istniejący inny plik trafia do kopii zapasowych. */
  async function kopiujPlik(k, z, doSciezki) {
    const zrodlo = await (await uchwytZeSciezki(k, z)).getFile();
    const bajty = new Uint8Array(await zrodlo.arrayBuffer());
    const czesci = doSciezki.split('/');
    const d = await folderZ(k, czesci.slice(0, -1).join('/'), true);
    let stary = null;
    try { stary = await (await d.getFileHandle(czesci.at(-1))).getFile(); } catch { /* nowy plik */ }
    if (stary) {
      const sb = new Uint8Array(await stary.arrayBuffer());
      if (sb.length === bajty.length && sb.every((b, i) => b === bajty[i])) return false;
      await kopie.zrobKopie(doSciezki, sb);
    }
    const w = await (await d.getFileHandle(czesci.at(-1), { create: true })).createWritable();
    try { await w.write(bajty); await w.close(); } catch (e) { await w.abort().catch(() => {}); throw e; }
    return true;
  }
  const sortujSpis = l => l.sort((a, b) => (a.rok ?? 0) - (b.rok ?? 0) || String(a.tytul).localeCompare(String(b.tytul), 'pl'));
  async function opublikuj() {
    const f = folderPublikacji(), k = korzen();
    if (!f || !k || !dane) return;
    const bledy = przygotujScenariusz(dane).bledy;
    if (bledy.length) { ustawStan(`Kronika ma błędy – popraw je przed publikacją: ${bledy[0]}`, 'blad'); return; }
    if (brudny() || !sciezka) {
      if (!(await zapisz())) return;
      ustawStan('Kronika zapisana przed publikacją.');
    }
    if (!(await okna.przedPublikacja())) return;
    const n = nazwaKroniki();
    const doMapy = doPublikacji(dane);
    const sciezkaPub = sciezkaPublikacji();
    await wczytajObiektyKroniki();                     // czas z długości tekstu potrzebuje opisów obiektów
    const stary = (await czytajTekstZ(k, sciezkaPub))?.tekst ?? '';
    const nowy = tekstJson(doMapy);
    const pr = przygotujScenariusz(doMapy);
    const wpis = { nazwa: n, plik: `${n}.json`, tytul: doMapy.tytul || n, rok: pr.rok ?? null };
    if (doMapy.en?.tytul) wpis.tytulEn = doMapy.en.tytul;
    if (doMapy.zestaw) wpis.zestaw = doMapy.zestaw;
    if (doMapy.seria) Object.assign(wpis, { seria: doMapy.seria, rozdzialSerii: doMapy.rozdzialSerii });     // rozdział serii (serie.json)
    Object.assign(wpis, { sceny: pr.sceny.length, czas: czasCalosci(), ...(pr.wazne.length >= MIN_SKROTU ? { czasSkrotu: czasSkrotu() } : {}), opublikowano: dzis() });
    const spisStary = (await czytajJsonZ(k, `${f}/spis.json`).catch(() => null))?.dane;
    const inne = (Array.isArray(spisStary?.kroniki) ? spisStary.kroniki : []).filter(x => x?.nazwa !== n);
    const spis = { opis: OPIS_SPISU, kroniki: sortujSpis([...inne, wpis]) };
    const pliki = plikiKroniki(dane);
    const zestaw = doMapy.zestaw ? (zestawy?.find(x => x.id === doMapy.zestaw)?.nazwa ?? doMapy.zestaw) : null;
    const { wartosc } = await oknoRoznic({
      tytul: `Opublikować „${doMapy.tytul || n}” na mapie?`,
      stary, nowy,
      opis: `<p>Kronika pojawi się na <b>mapie historycznej</b>: przycisk „Kronika” na dolnym pasku${zestaw ? ` i „▶ Kronika” w zestawie <b>${esc(zestaw)}</b>` : ''}.
        Link: <code>mapa-historyczna/index.html?kronika=${esc(n)}</code></p>
        <p>Zmienią się pliki mapy: <code>${esc(sciezkaPub)}</code> (${stary ? 'nowa wersja – poniżej różnice' : 'nowy plik'}, bez pola „Opis” – jest tylko dla Ciebie),
        <code>${esc(f)}/spis.json</code> (lista kronik mapy)${pliki.length ? `, kopie plików kroniki (muzyka, zdjęcia, filmy, nagrania): ${pliki.map(p => `<code>${esc(f)}/${esc(naMapiePlik(p))}</code>`).join(', ')}` : ''}.
        Poprzednie wersje trafią do kopii zapasowych studia.</p>`,
      przyciski: [{ tekst: 'Anuluj', wartosc: null }, { tekst: 'Opublikuj', wartosc: 'tak', glowny: true }]
    });
    if (wartosc !== 'tak') return;
    try {
      for (const p of pliki) await kopiujPlik(k, p, `${f}/${naMapiePlik(p)}`);
      await zapiszTekstZKopia(k, kopie, sciezkaPub, nowy);
      await zapiszJsonZKopia(k, kopie, `${f}/spis.json`, spis);
      ustawStan(`Opublikowano kronikę „${wpis.tytul}” na mapie historycznej (${sciezkaPub}).`, 'ok');
    } catch (e) {
      console.error(e);
      ustawStan(`Kronika: nie opublikowano (${e.message})`, 'blad');
    }
    await sprawdzPublikacje();
    naZapis();
  }
  async function zdejmij() {
    const f = folderPublikacji(), k = korzen(), n = nazwaKroniki();
    if (!f || !k || !n) return;
    const w = await zapytaj({
      tytul: 'Usunąć kronikę z mapy?',
      tresc: `<p>Kronika <b>${esc(dane.tytul || n)}</b> zniknie z mapy historycznej (lista „Kronika”, przycisk w zestawie, link).
        Plik <code>${esc(sciezkaPublikacji())}</code> (i jej muzyka, zdjęcia, filmy, jeśli nie używa ich inna kronika) trafi do kopii zapasowych. Twoja kronika w studiu (<code>${esc(sciezka)}</code>) zostaje.</p>`,
      przyciski: [{ tekst: 'Anuluj', wartosc: false }, { tekst: 'Usuń z mapy', wartosc: true, niebezpieczny: true }]
    });
    if (!w) return;
    try {
      const spisStary = (await czytajJsonZ(k, `${f}/spis.json`).catch(() => null))?.dane;
      const zostaja = (Array.isArray(spisStary?.kroniki) ? spisStary.kroniki : []).filter(x => x?.nazwa !== n);
      // muzyka, zdjęcia i filmy tej kroniki – usuwane, gdy nie używa ich żadna inna opublikowana kronika
      const plik = await czytajJsonZ(k, sciezkaPublikacji()).catch(() => null);
      const jej = plikiKroniki(plik?.dane).filter(p => /^(muzyka|media|nagrania|lektor)\//.test(p));
      if (plik) await usunZKopia(k, kopie, sciezkaPublikacji());
      await zapiszJsonZKopia(k, kopie, `${f}/spis.json`, { opis: OPIS_SPISU, kroniki: sortujSpis(zostaja) });
      if (jej.length) {
        const uzywane = new Set();
        for (const x of zostaja) plikiKroniki((await czytajJsonZ(k, `${f}/${x.plik}`).catch(() => null))?.dane).forEach(p => uzywane.add(p));
        for (const p of jej) if (!uzywane.has(p)) await usunZKopia(k, kopie, `${f}/${p}`).catch(() => {});
      }
      ustawStan(`Kronika „${dane.tytul || n}” usunięta z mapy (kopia w studio/_kopie).`, 'ok');
    } catch (e) {
      console.error(e);
      ustawStan(`Kronika: nie usunięto z mapy (${e.message})`, 'blad');
    }
    await sprawdzPublikacje();
    naZapis();
  }

  let danePot = null, stanPot = 'nie';    // dane „Potencjał” (plansze porównań): nie / laduje / ok / blad
  function wczytajPotencjal() {
    if (stanPot === 'nie') {
      stanPot = 'laduje';
      potencjal().then(p => { danePot = p ?? null; stanPot = p ? 'ok' : 'blad'; })
        .catch(e => { console.error(e); stanPot = 'blad'; })
        .finally(() => { if (!panel.hidden) rysuj(); });
    }
    return danePot;
  }

  // ---------- panel ----------
  // panel – osłona obu okien (display: contents): lewy – kronika i lista scen, prawy – duże okno wybranej sceny
  const panel = document.createElement('div'), lewy = document.createElement('div'), prawy = document.createElement('div');
  panel.id = 'studio-kronika-edytor';
  panel.className = 'studio-edytor studio-kronika-ed';
  lewy.className = 'panel atlas-panel atlas-lewy ke-lewy';
  prawy.className = 'panel atlas-panel atlas-prawy ke-prawy';
  lewy.setAttribute('aria-label', 'Edytor kroniki');
  prawy.setAttribute('aria-label', 'Wybrana scena');
  panel.hidden = lewy.hidden = prawy.hidden = true;
  panel.append(lewy, prawy);
  rodzic.append(panel);
  L.DomEvent.disableScrollPropagation(panel);
  L.DomEvent.disableClickPropagation(panel);

  if (!mapa.getPane('kronikaEd')) mapa.createPane('kronikaEd').style.zIndex = 650;     // nad znacznikami kroniki (630) – uchwyty da się chwycić
  const nakladka = L.layerGroup().addTo(mapa);
  const podpowiedz = document.createElement('div');
  podpowiedz.className = 'ke-tryb';
  podpowiedz.hidden = true;
  document.body.append(podpowiedz);
  L.DomEvent.disableClickPropagation(podpowiedz);

  // ---------- mapa pod edytorem: obiekty kroniki albo zwykła mapa ----------
  const KLUCZ_MAPY = 'studio:kronika-mapa-edytora';
  const WIDOKI = { calosc: ['Cała kronika', 'Na mapie są wszystkie obiekty tej kroniki naraz. Klik w obiekt otwiera jego scenę.'],
    scena: ['Do tej sceny', 'Mapa wygląda tak, jak widzi ją widz na koniec wybranej sceny'],
    zwykla: ['Zwykła mapa', 'Zwykłe obiekty mapy, np. żeby dodać je do kroniki przyciskiem w ich oknie'] };
  const zapamietanyWidok = () => { const w = localStorage.getItem(KLUCZ_MAPY); return WIDOKI[w] ? w : 'calosc'; };
  let widokMapy = zapamietanyWidok();
  let czekaPodglad = null;
  /** Rok obiektów, na których pracuje edytor (w podglądzie mapa pokazuje rok tła, a obiekty są z roku kroku). */
  const rokObiektow = () => (widokMapy === 'zwykla' ? rok() : rokKroku(Math.max(0, wybrany)) ?? rok());
  function odswiezMape() {                 // po każdej zmianie kroniki, z krótkim opóźnieniem
    clearTimeout(czekaPodglad);
    czekaPodglad = setTimeout(async () => {
      if (panel.hidden || !dane || kronikaTrwa()) return;
      if (widokMapy === 'zwykla') { mapaKroniki.pokaz(null); return; }
      await mapaKroniki.pokaz(structuredClone(dane), { doKroku: widokMapy === 'scena' ? (wybrany >= 0 ? wybrany : dane.kroki.length - 1) : null, naKlik: wybierzZMapy });
      mapaKroniki.zaznacz(dane?.kroki[wybrany] ? { ...dane.kroki[wybrany], nr: wybrany } : null);
    }, 120);
  }
  function wybierzZMapy(nr, ile = 1) {
    if (tryb || !dane?.kroki[nr] || performance.now() - koniecTrybu < 600) return;      // ten sam klik właśnie postawił punkt
    pokazKrok(nr);
    if (ile > 1) ustawStan(`Kronika: w tym miejscu ${ile < 5 ? 'są' : 'jest'} ${odmiana(ile, 'obiekt', 'obiekty', 'obiektów')} – kliknij jeszcze raz, żeby wybrać następny.`);
  }
  async function ustawWidokMapy(w, { zapamietaj = true, rokuKroniki = true } = {}) {
    if (!WIDOKI[w] || w === widokMapy) return;
    widokMapy = w;
    if (zapamietaj) localStorage.setItem(KLUCZ_MAPY, w);
    if (w === 'zwykla') { mapaKroniki.pokaz(null); const r = rokKroku(Math.max(0, wybrany)); if (rokuKroniki && r != null && r !== rok()) await ustawRok(r); }
    rysuj();
  }
  /** Miejsce zasłonięte przez okna edytora (px) – żeby pokazywany obiekt był między nimi. */
  const odstepy = () => ({ paddingTopLeft: [lewy.offsetWidth + 40, 90], paddingBottomRight: [(prawy.hidden ? 0 : prawy.offsetWidth) + 40, 110] });
  function pokazCaloscNaEkranie() {
    const z = mapaKroniki.zasieg();
    if (z) mapa.flyToBounds(z, { ...odstepy(), maxZoom: 7, duration: 0.8 });
  }

  // ---------- obiekty mapy ----------
  function obiektyZRoku(r) {
    if (r == null) return null;
    const w = obiekty.get(r);
    if (w instanceof Map) return w;
    if (!w) {
      obiekty.set(r, obiektyRoku(r).then(lista => {
        obiekty.set(r, new Map((lista ?? []).map(o => [o.id, o])));
        if (!panel.hidden) rysuj();
      }).catch(e => { console.error(e); obiekty.set(r, new Map()); }));
    }
    return null;
  }
  /** Rok obowiązujący w kroku i (rok startowy albo ostatni krok „rok” przed nim / ten krok). */
  function rokKroku(i) {
    let r = Number.isInteger(+dane.rok) ? +dane.rok : null;
    for (let j = 0; j <= i && j < dane.kroki.length; j++) if (dane.kroki[j].typ === 'rok' && Number.isInteger(+dane.kroki[j].rok)) r = +dane.kroki[j].rok;
    return r;
  }
  /** Numer sceny kroku i (krok „razem” należy do sceny poprzedniego). */
  function scenaKroku(i) {
    let n = -1;
    for (let j = 0; j <= i; j++) if (!dane.kroki[j].razem || n < 0) n++;
    return Math.max(0, n);
  }

  // ---------- czas scen a czytanie ----------
  const wlasny = id => (Array.isArray(dane?.wlasne) ? dane.wlasne.find(o => o.id === id) : null) ?? null;     // punkt albo strzałka tylko z kroniki
  const obiektKroku = (k, i) => wlasny(k.id) ?? obiektyZRoku(rokKroku(i))?.get(k.id) ?? null;
  const czasCalosci = () => czasKroniki(dane.kroki, dane.zmianaCzasu, { auto: dane.czasAuto === true, obiektKroku });
  const czasy = () => czasyScen(dane.kroki, dane.zmianaCzasu, { auto: dane.czasAuto === true, obiektKroku });
  /** Najważniejsze sceny (wersja skrócona): numery od 0. */
  const wazne = () => scenyKroniki(dane).flatMap((s, n) => (s.kroki.some(i => dane.kroki[i].wazna) ? [n] : []));
  const czasSkrotu = () => { const c = czasy(); return Math.round(wazne().reduce((a, n) => a + c[n].czas, 0)); };
  /** Obiekty wszystkich lat kroniki w pamięci. */
  async function wczytajObiektyKroniki() {
    for (const r of new Set(dane.kroki.map((k, i) => rokKroku(i)))) { if (r != null) { obiektyZRoku(r); await obiekty.get(r); } }
  }
  /** Czytanie w kroku i: [{ n, znaki, czytanie, scena, zaKrotko }] – dla strzałki podzielonej po jednym na część; bez tekstu []. */
  function czytanieKroku(k, i) {
    if (!TYPY_Z_TEKSTEM.includes(k.typ)) return [];
    const o = k.typ === 'obiekt' ? obiektKroku(k, i) : null;
    if (k.typ === 'obiekt' && !o && k.tekst == null) return [];                      // obiekt jeszcze się wczytuje
    const czesci = k.typ === 'obiekt' && k.podziel?.length ? [...Array(k.podziel.length + 1).keys()] : [null];
    return czesci.map(n => {
      const t = tekstyKroku(k, o, n);
      const czytanie = czasCzytania(...t);
      const scena = czasZeZmiana(czasKroku(n == null ? k : { ...k, czas: k.czesci?.[n]?.czas ?? k.czas }, k.typ, dane.czasAuto === true, ...t), dane.zmianaCzasu);
      return { n, znaki: String(t.at(-1) ?? '').trim().length, czytanie, scena, zaKrotko: czytanie > scena };
    }).filter(c => c.czytanie);
  }
  const zaKrotkie = () => dane.kroki.map((k, i) => (czytanieKroku(k, i).some(c => c.zaKrotko) ? i : -1)).filter(i => i >= 0);
  const sek = s => `${String(Math.round(s * 10) / 10).replace('.', ',')} s`;
  /** Licznik pod polem tekstu: znaki, czas czytania, czas sceny i ostrzeżenie. */
  function licznikTekstu(k, i, n = null) {
    const c = czytanieKroku(k, i).find(x => x.n === n);
    if (!c) return '';
    return `${c.znaki} zn. · czytanie ok. ${sek(c.czytanie)} · scena ${sek(c.scena)}${c.zaKrotko ? ` <b>⚠ za krótka o ${sek(c.czytanie - c.scena)}</b>` : ' ✓'}`;
  }
  const poleLicznika = (k, i, n = null) => `<p class="ke-licznik wyciszony" data-licznik="${n ?? ''}" title="Tempo czytania: ${TEMPO_CZYTANIA} znaków na sekundę (liczy się też tytuł)">${licznikTekstu(k, i, n)}</p>`;
  function odswiezLiczniki(i) {
    prawy.querySelectorAll(`.ke-okno-kroku[data-i="${i}"] .ke-licznik`).forEach(el => { el.innerHTML = licznikTekstu(dane.kroki[i], i, el.dataset.licznik === '' ? null : +el.dataset.licznik); });
  }
  /** Czas kroku na liście („7,5 s”, „auto 7,5 s”). */
  const czasNaLiscie = (k, i) => {
    const o = k.typ === 'obiekt' ? obiektKroku(k, i) : null;
    const auto = dane.czasAuto === true && !(Number(k.czas) > 0);
    return `${auto ? 'auto ' : ''}${sek(czasKroku(k, k.typ, dane.czasAuto === true, ...tekstyKroku(k, o)))}`;
  };
  const zWpisanymCzasem = () => dane.kroki.filter(k => TYPY_Z_TEKSTEM.includes(k.typ) && (Number(k.czas) > 0 || k.czesci?.some(c => Number(c.czas) > 0)));

  // ---------- zmiany, cofanie ----------
  function zatwierdz() {
    const t = tekst();
    if (t === poprzedni) return;
    cofnij.push(poprzedni);
    if (cofnij.length > MAKS_COFNIEC) cofnij.shift();
    poprzedni = t;
    odswiezNaglowek();
  }
  function wycofaj() {
    zatwierdz();
    const t = cofnij.pop();
    if (t == null) { ustawStan('Kronika: nie ma już czego cofnąć.'); return; }
    dane = JSON.parse(t);
    poprzedni = t;
    if (wybrany >= dane.kroki.length) wybrany = dane.kroki.length - 1;
    rysuj();
  }
  const brudny = () => !!dane && tekst() !== zapisany;

  // ---------- rysowanie panelu ----------
  /** Dźwięki kroku na liście: „♪ bitwa · 🔊 syrena alarmowa · 🌊 morze…”. */
  function opisDzwieku(k) {
    const nazwa = (l, id) => l.find(x => x.id === id)?.nazwa ?? id;
    return [
      k.muzyka === undefined ? '' : `muzyka: ${k.muzyka === false ? 'cisza' : k.muzyka === 'glowna' ? 'muzyka główna' : czyStylMuzyki(k.muzyka) ? nazwa(STYLE_MUZYKI, k.muzyka) : String(k.muzyka).split('/').pop()}`,
      k.efekt ? `dźwięk: ${nazwa(EFEKTY, k.efekt)}` : '',
      k.odglosy === undefined ? '' : `tło: ${k.odglosy === false ? 'koniec odgłosów' : nazwa(ODGLOSY, k.odglosy)}${k.odglosyDalej ? ' (dalej)' : ''}`,
      k.lektor ? 'nagrany lektor' : ''].filter(Boolean).join(' · ');
  }
  function opisKroku(k, i) {
    const o = opisBezDzwieku(k, i), ef = opisEfektow(k), d = [opisDzwieku(k), ef].filter(Boolean).join(' · ');
    return d ? { ...o, dol: o.dol ? `${d} · ${o.dol}` : d } : o;
  }
  function opisBezDzwieku(k, i) {
    const r = rodzajKroku(k);
    if (r === 'obiekt') {
      const mapaObiektow = obiektyZRoku(rokKroku(i));
      const o = wlasny(k.id) ?? mapaObiektow?.get(k.id);
      const brak = mapaObiektow && !o;
      return {
        ikona: o ? ikonaObiektu(o, { rodzajRuchu: k.rodzajRuchu }) : ik('punkt'), rodzaj: o ? [`${NAZWY_TYPOW[o.typ] ?? o.typ}${wlasny(k.id) ? ' tej kroniki' : ' z mapy'}`, k.tytul && k.tytul !== o.nazwa ? o.nazwa : '', o.data].filter(Boolean).join(' · ') : null,
        tytul: k.tytul || o?.nazwa || k.id || '(bez obiektu)',
        dol: brak ? `⚠ nie ma obiektu „${k.id}” w roku ${rokKroku(i) ?? '?'}` :
          [o ? NAZWY_TYPOW[o.typ] + (wlasny(k.id) ? ' (tylko w kronice)' : '') : 'wczytywanie…', czasNaLiscie(k, i), Array.isArray(k.odcinek) ? `odcinek: punkty ${+k.odcinek[0] + 1}–${+k.odcinek[1] + 1}` : '', k.podziel?.length ? `podzielona na ${k.podziel.length + 1} strzałki` : '', k.rodzajRuchu ? `wygląd: ${window.MojaMapaRuchy?.rodzaje?.[k.rodzajRuchu]?.nazwa ?? k.rodzajRuchu}` : '', k.kamera === 'sledz' ? 'kamera jedzie za strzałką' : k.kamera === true ? 'przelot kamery' : k.kamera === false ? 'kamera stoi' : '',
            k.dymek === false ? 'bez dymka' : ''].filter(Boolean).join(' · '),
        blad: brak
      };
    }
    if (r === 'kamera') return { ikona: ik('kamera'), tytul: 'Kamera', dol: `${(+k.srodek?.[0]).toFixed(2)}, ${(+k.srodek?.[1]).toFixed(2)} · przybliżenie ${k.zoom} · ${Number(k.lot ?? 2.5) > 0 ? `przelot ${k.lot ?? 2.5} s` : 'od razu'}` };
    if (r === 'trasa') return { ikona: ik('trasa'), tytul: 'Przelot po trasie', dol: `${k.trasa.length} punkty · ${Number(k.lot) || 6} s · przybliżenie ${k.zoomOd ?? 'obecne'} → ${k.zoom ?? 'bez zmiany'}` };
    if (r === 'napis') return { ikona: ik('napis'), tytul: k.tytul || k.tekst || 'Napis', dol: `${k.bezMiejsca ? '⚠ wskaż miejsce · ' : ''}${czasNaLiscie(k, i)}${k.symbol ? ` · symbol: ${window.MojaMapaSymbole?.symbole?.[k.symbol]?.nazwa ?? k.symbol}` : ''}${k.tytul && k.tekst ? ` · ${k.tekst}` : ''}` };
    if (r === 'zdjecie' || r === 'film') {
      const brak = !k.plik;
      const czasF = r === 'film' ? (Number(k.czas) > 0 ? `${k.czas} s` : Number(k.do) > 0 ? `fragment ${k.od ?? 0}–${k.do} s` : 'cały film') : czasNaLiscie(k, i);
      return { ikona: ik(r), tytul: k.tytul || (k.plik ? k.plik.split('/').pop() : NAZWY_KROKOW[r]),
        dol: brak ? '⚠ wybierz plik' : [k.pokaz === 'mapa' ? 'przy miejscu na mapie' : 'duża plansza', k.galeria?.length ? `galeria: ${k.galeria.length + 1} zdjęcia` : '', prostokat(k) ? 'dokument' : '', czasF, r === 'film' && k.dzwiek === false ? 'bez dźwięku' : '', k.zrodlo ? `źródło: ${k.zrodlo}` : '⚠ bez źródła'].filter(Boolean).join(' · '),
        blad: brak };
    }
    if (r === 'nagranie') return { ikona: ik('nagranie'), tytul: k.tytul || k.plik?.split('/').pop() || 'Nagranie głosu', blad: !k.plik,
      dol: k.plik ? [Number(k.do) > 0 ? `fragment ${k.od ?? 0}–${k.do} s` : 'całe nagranie', `napisy: ${napisyNagrania(k).length}`, k.zrodlo ? `źródło: ${k.zrodlo}` : '⚠ bez źródła'].join(' · ') : '⚠ wybierz plik' };
    if (r === 'plansza') return { ikona: ik('plansza'), tytul: k.tytul || (k.styl === 'cytat' && k.autor ? `Cytat: ${k.autor}` : k.styl ? STYLE_PLANSZ.find(s => s.id === k.styl)?.nazwa.replace(/ \(.*/, '') : 'Plansza'),
      dol: `${czasNaLiscie(k, i)}${k.styl ? ` · ${STYLE_PLANSZ.find(s => s.id === k.styl)?.nazwa.replace(/ \(.*/, '') ?? k.styl}` : ''}${k.podtytul ? ` · ${k.podtytul}` : ''}` };
    if (r === 'porownanie') {
      const reczne = k.zrodlo === 'reczne';
      const kto = reczne ? (k.strony ?? []).map(s => s?.nazwa || '?') : (k.panstwa ?? []);
      return { ikona: ik('porownanie'), tytul: k.tytul || `Porównanie: ${kto.join(' i ') || '?'}`,
        dol: [kto.length > 2 ? `${kto.length} państw: ${kto.join(', ')}` : kto.join(' vs '), reczne ? `wpisane ręcznie · ${k.wiersze?.length ?? 0} wiersze` : `dane mapy ${k.rok ?? ''} · ${k.wskazniki?.length ?? 0} wskaźniki`, `${Number(k.czas) || 12} s`].filter(Boolean).join(' · ') };
    }
    if (TYPY_NAUKI.includes(r)) { const o = opisNauki(k); return { ikona: ik(r), ...o, dol: r === 'komentarz' ? `${czasNaLiscie(k, i)} · ${o.dol}` : o.dol }; }
    if (r === 'czekaj') return { ikona: ik('czekaj'), tytul: 'Pauza', dol: `${Number(k.czas) || 2} s` };
    if (r === 'wyczysc') return { ikona: ik('wyczysc'), tytul: 'Wyczyść mapę', dol: k.zostawObszary ? 'usuwa strzałki, znaczniki i dymki – zajęte obszary zostają' : 'usuwa wszystko, co narysowała kronika' };
    if (r === 'rok') return { ikona: ik('rok'), tytul: `Rok ${k.rok ?? '?'}`, dol: k.tlo != null ? `obiekty z roku ${k.rok}, granice w tle z ${k.tlo}` : 'mapa przechodzi do tego roku' };
    if (r === 'linia') return { ikona: ik('linia'), tytul: k.tytul || 'Linia', blad: !(k.pkt?.length >= 2),
      dol: k.pkt?.length >= 2 ? [czasNaLiscie(k, i), k.plan ? 'co by było, gdyby' : '', k.grot ? 'strzałka' : '', `punkty: ${k.pkt.length}`].filter(Boolean).join(' · ') : '⚠ narysuj linię na mapie' };
    if (r === 'przedpo' || r === 'tymczasem') return { ikona: ik(r), tytul: k.tytul || NAZWY_KROKOW[r],
      dol: [czasNaLiscie(k, i), ...(k.strony ?? []).map(s => (r === 'przedpo' ? s?.podpis : s?.tytul) || '?')].filter(Boolean).join(' · ') };
    return { ikona: ik('pytanie'), tytul: k.typ ?? '?', dol: 'nieznany krok', blad: true };
  }

  function odswiezNaglowek() {
    const n = lewy.querySelector('.ke-stan');
    if (!n || !dane) return;
    lewy.querySelector('.ke-tytul-kroniki').textContent = dane.tytul || 'Kronika bez tytułu';
    const sceny = dane.kroki.filter((k, i) => !k.razem || i === 0).length;
    n.innerHTML = `${sceny} ${sceny === 1 ? 'scena' : sceny % 10 >= 2 && sceny % 10 <= 4 && !(sceny % 100 >= 12 && sceny % 100 <= 14) ? 'sceny' : 'scen'} · ok. ${czasTekst(czasCalosci())}` +
      (brudny() ? ' · <b class="ke-niezapisana">niezapisana</b>' : ' · zapisana');
    const sk = wazne();
    if (sk.length) n.innerHTML += `<br>Wersja skrócona: ${odmiana(sk.length, 'scena', 'sceny', 'scen')} · ok. ${czasTekst(czasSkrotu())}${sk.length < 3 ? ' (widz zobaczy ją od 3 scen)' : ''}`;
    os.rysuj();
    const krotkie = zaKrotkie(), u = panel.querySelector('.ke-krotkie');
    if (u) u.hidden = !krotkie.length;
    if (u) u.innerHTML = krotkie.length ? `⚠ ${odmiana(krotkie.length, 'scena za krótka', 'sceny za krótkie', 'scen za krótkich')} na tekst. <button type="button" class="link" data-ke="krotka">Pokaż następną</button>` : '';
    lewy.querySelector('[data-ke="zapisz"]').disabled = !brudny();
    panel.querySelector('[data-ke="cofnij"]').disabled = !cofnij.length && tekst() === poprzedni;
    const bledy = przygotujScenariusz(dane).bledy;
    const b = panel.querySelector('.ke-bledy');
    b.hidden = !bledy.length;
    b.innerHTML = bledy.length ? `⚠ ${bledy.map(esc).join('<br>⚠ ')}` : '';
    odswiezPublikacje();
  }

  // ---------- rysowanie: lewy panel (kronika i sceny) i prawe okno (wybrana scena) ----------
  let lewaZakladka = 'sceny', dodawanie = false, filtrScen = '';
  let zakladkaKroku = 'tresc', krokOkna = null, nrOkna = -1, trzymajZakladke = false;
  const przewiniecie = {};                            // zakładka lewego panelu → miejsce przewinięcia
  const rozwiniete = new Set(['podstawowe', 'symbol']);
  const grupa = (tytul, tresc, { opis = '', klasa = '' } = {}) => (tresc.trim() ? `<section class="ke-grupa ${klasa}"><h4>${tytul}</h4>${opis ? `<p class="wyciszony">${opis}</p>` : ''}${tresc}</section>` : '');
  const rozwin = (id, tytul, tresc, obok = '') => `<details class="ke-rozwin" data-rozwin="${id}"${rozwiniete.has(id) ? ' open' : ''}><summary><b>${tytul}</b>${obok ? `<span>${obok}</span>` : ''}</summary><div>${tresc}</div></details>`;

  /** Pole, w którym jest kursor – po narysowaniu panelu od nowa wraca na swoje miejsce. */
  function zapamietajFokus() {
    const el = document.activeElement;
    if (!el || el === document.body || !panel.contains(el)) return null;
    const a = [...el.attributes].filter(x => x.name.startsWith('data-')).map(x => `[${x.name}="${CSS.escape(x.value)}"]`).join('');
    if (!a) return null;
    const w = el.closest('.ke-krok');
    return { s: `${w ? `.ke-krok[data-i="${w.dataset.i}"] ` : ''}${el.tagName.toLowerCase()}${a}${el.tagName === 'BUTTON' && el.value ? `[value="${CSS.escape(el.value)}"]` : ''}`, gdzie: prawy.contains(el) ? prawy : lewy, od: el.selectionStart, do: el.selectionEnd };
  }
  function przywrocFokus(f) {
    const el = f?.gdzie.querySelector(f.s);
    if (!el) return;
    el.focus({ preventScroll: true });
    if (f.od != null) try { el.setSelectionRange(f.od, f.do); } catch { /* pole liczbowe */ }
  }
  /** Kursor w polu wybranej sceny (zaznacz – od razu cały tekst, np. „Nowy punkt” do podmiany). */
  function fokusPola(selektor, zaznacz = false) {
    const el = prawy.querySelector(selektor);
    el?.focus();
    if (zaznacz) el?.select?.();
  }
  function rysuj() {
    if (!dane) return;
    const f = zapamietajFokus();
    rysujLewy();
    rysujPrawy();
    if (szukanie && lewaZakladka === 'sceny') wypelnijWyniki();
    przywrocFokus(f);
    rysujNakladke();
  }

  const LEWE_ZAKLADKI = [['sceny', 'Sceny', 'sceny'], ['ustawienia', 'Ustawienia', 'ustawienia'], ['narzedzia', 'Narzędzia', 'narzedzia'], ['publikacja', 'Publikacja', 'opublikuj']];
  let narysowanaZakladka = null;
  function rysujLewy() {
    if (narysowanaZakladka) przewiniecie[narysowanaZakladka] = lewy.querySelector('.ke-cialo')?.scrollTop ?? 0;
    narysowanaZakladka = lewaZakladka;
    lewy.innerHTML = `
      <div class="atlas-naglowek">${ik('kronika')}<strong>Edytor kroniki</strong>${htmlPrzyciskuRozmiaru('se-zamknij')}
        <button type="button" class="se-zamknij" data-ke="zamknij" title="Zamknij edytor kroniki" aria-label="Zamknij">${ik('zamknij')}</button></div>
      <div class="ke-pasek">
        <b class="ke-tytul-kroniki"></b>
        <p class="ke-stan"></p>
        <div class="ke-glowne">
          <button type="button" class="przycisk glowny" data-ke="zapisz" title="Zapisz w ${esc(sciezka ?? `${folder}/…`)} (Ctrl+S)">${ik('zapisz')}Zapisz</button>
          <button type="button" class="przycisk" data-ke="graj" title="Odtwórz całą kronikę (✕ na pasku kroniki wraca do edytora)">${ik('graj')}Odtwórz</button>
          <button type="button" class="przycisk" data-ke="cofnij" title="Cofnij ostatnią zmianę (Ctrl+Z poza polem tekstowym)">${ik('cofnij')}Cofnij</button>
        </div>
      </div>
      <div class="ke-zakladki" role="tablist">${LEWE_ZAKLADKI.map(([id, n, i]) => `<button type="button" role="tab" data-lewa="${id}" aria-selected="${lewaZakladka === id}">${ik(i)}<span>${n}</span></button>`).join('')}</div>
      <div class="ke-cialo" role="tabpanel">
        <div class="komunikat blad ke-bledy" hidden></div>
        ${{ sceny: htmlScen, ustawienia: htmlUstawien, narzedzia: htmlNarzedzi, publikacja: htmlPublikacji }[lewaZakladka]()}
      </div>`;
    odswiezNaglowek();
    if (lewaZakladka === 'sceny') filtrujSceny();
    lewy.querySelector('.ke-cialo').scrollTop = przewiniecie[lewaZakladka] ?? 0;      // na końcu: treść ma już pełną wysokość
    if (lewaZakladka === 'sceny' && zMiniaturami) miniatury.wypelnij(lewy);
  }

  // ---------- zakładka „Sceny” ----------
  const DODAWANIE = [
    ['Na mapie', [['napis', 'Napis', 'napis', 'Dymek w miejscu wskazanym na mapie'], ['linia', 'Linia', 'linia', 'Granica albo linia planu rysowana na oczach widza – klikaj punkty na mapie'], ['rok', 'Zmiana roku', 'rok', 'Zmiana roku mapy (rok, który teraz jest na mapie)'], ['wyczysc', 'Wyczyść mapę', 'wyczysc', 'Usuń z mapy wszystko, co narysowała kronika']]],
    ['Kamera i czas', [['kamera', 'Kamera tutaj', 'kamera', 'Kamera w miejscu, które teraz widać na mapie'], ['trasa', 'Przelot', 'trasa', 'Kamera płynie wzdłuż trasy – klikaj punkty na mapie'], ['czekaj', 'Pauza', 'czekaj', 'Pauza w opowieści']]],
    ['Plansze, zdjęcia, filmy', [['plansza', 'Plansza', 'plansza', 'Plansza na środku ekranu: tytuł, cytat, gazeta, wykres, podsumowanie'], ['zdjecie', 'Zdjęcie', 'zdjecie', 'Zdjęcie: duża plansza na środku albo ramka przy miejscu na mapie'], ['film', 'Film', 'film', 'Krótki film; muzyka kroniki na ten czas cichnie'], ['nagranie', 'Nagranie głosu', 'nagranie', 'Archiwalne nagranie głosu z napisami; muzyka na ten czas cichnie'],
      ['porownanie', 'Porównanie', 'porownanie', 'Porównanie państw (np. samoloty i czołgi) – dane z mapy albo wpisane ręcznie'], ['komentarz', 'Komentarz historyka', 'komentarz', 'Wypowiedź historyka na jasnej kartce, ze źródłem'], ['przedpo', 'Przed i po', 'przedpo', 'Dwa stany mapy na jednym ekranie, z linią przeciąganą myszką'], ['tymczasem', 'Tymczasem…', 'tymczasem', 'Ekran dzieli się na dwie mapy i pokazuje dwa miejsca naraz']]],
    ['Dla widza', [['pytanie', 'Pytanie', 'pytanie', 'Kronika staje i czeka na odpowiedź widza'], ['quiz', 'Quiz', 'quiz', 'Quiz z zakładki Quizy, np. na koniec kroniki'], ['gra', 'Gra na mapie', 'gra', 'Widz przeciąga nazwy (np. armie) na miejsca na mapie'], ['kolejnosc', 'Układanie wydarzeń', 'kolejnosc', 'Widz układa wydarzenia od najwcześniejszego']]]
  ];
  const kafel = ([id, nazwa, ikona, opis], klasa = '') => `<button type="button" class="ke-kafel${klasa}" data-dodaj="${id}" title="${esc(opis)}">${ik(ikona)}<span>${nazwa}</span></button>`;
  function htmlScen() {
    const kroki = dane.kroki;
    let nr = 0;
    return `
      <p class="komunikat ostrzezenie ke-krotkie" hidden></p>
      <div class="ke-mapa" role="group" aria-label="Co widać na mapie">
        <div class="ke-przelacznik">${Object.entries(WIDOKI).map(([id, [n, t]]) => `<button type="button" data-widok-mapy="${id}" aria-pressed="${widokMapy === id}" title="${esc(t)}">${n}</button>`).join('')}</div>
        <button type="button" class="przycisk ke-ikonowy" data-ke="zasieg" title="Pokaż na ekranie wszystkie obiekty kroniki" aria-label="Pokaż całą kronikę na ekranie"${widokMapy === 'zwykla' ? ' disabled' : ''}>${ik('zasieg')}</button></div>
      <div class="ke-dodaj">
        <div class="ke-dodaj-tytul"><b>Dodaj scenę</b><span>${wybrany >= 0 ? `wejdzie po: ${esc(opisBezDzwieku(kroki[wybrany], wybrany).tytul)}` : 'wejdzie na koniec'}</span></div>
        <div class="ke-kafle ke-kafle-duze">
          ${kafel(['punkt', 'Nowy punkt', 'punkt', 'Własny punkt: kliknij miejsce na mapie, potem wpisz nazwę i opis'])}
          ${kafel(['strzalka', 'Nowa strzałka', 'strzalka', 'Własna strzałka: klikaj trasę na mapie, potem wpisz nazwę i opis'])}
          ${kafel(['obiekt', 'Z mapy', 'mapa', 'Punkt, strzałka albo obszar, który już jest na mapie historycznej'], szukanie ? ' aktywny' : '')}
          <button type="button" class="ke-kafel${dodawanie ? ' aktywny' : ''}" data-ke="dodawanie" aria-expanded="${dodawanie}" title="Napis, plansza, zdjęcie, film, kamera, pauza, pytanie…">${ik('plansza')}<span>Inna scena</span></button>
        </div>
        ${szukanie ? `<div class="ke-szukaj">
          <div class="pk-wiersz">
            <input type="search" class="ke-szukaj-pole" data-szukaj-obiektu value="${esc(szukanyTekst)}" placeholder="Szukaj w roku ${rokObiektow() ?? ''}: nazwa, data…" aria-label="Szukaj obiektu">
            <select class="ke-szukaj-typ" data-szukaj-typu aria-label="Rodzaj obiektu"><option value="">wszystkie</option>${Object.entries(NAZWY_TYPOW).map(([t, n]) => `<option value="${t}"${t === szukanyTyp ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>
          </div>
          <div class="ps-wyniki ke-wyniki"></div>
          <p class="wyciszony ke-szukaj-rada">${widokMapy === 'zwykla' ? 'Albo kliknij obiekt na mapie' : 'Albo pokaż <button type="button" class="link" data-widok-mapy="zwykla">zwykłą mapę</button> i kliknij na niej obiekt'} – w jego oknie jest „Dodaj do kroniki”.</p>
        </div>` : ''}
        ${dodawanie ? DODAWANIE.map(([n, l]) => `<div class="ke-kafle-grupa">${n}</div><div class="ke-kafle">${l.map(x => kafel(x)).join('')}</div>`).join('') : ''}
      </div>
      <label class="ke-filtr">${ik('szukaj')}<input type="search" data-filtr-scen value="${esc(filtrScen)}" placeholder="Szukaj na liście scen" aria-label="Szukaj na liście scen"></label>
      <div class="ke-sceny${zMiniaturami ? ' z-mini' : ''}" role="list">
        ${kroki.length ? kroki.map((k, i) => {
          const razem = k.razem && i > 0;
          if (!razem) nr++;
          const o = opisKroku(k, i), roz = nazwaRozdzialu(k);
          return `${roz ? `<div class="ke-rozdzial" role="presentation">${esc(roz)}</div>` : ''}<div class="ke-krok${i === wybrany ? ' wybrany' : ''}${razem ? ' razem' : ''}${o.blad ? ' blad' : ''}" data-i="${i}" role="listitem">
              <button type="button" class="ke-opis" data-akcja="wybierz" title="Otwórz tę scenę w dużym oknie po prawej"${i === wybrany ? ' aria-current="true"' : ''}>
                <span class="ke-nr" title="${razem ? 'Razem z poprzednią sceną' : `Scena ${nr}`}">${razem ? '+' : nr}</span>
                ${zMiniaturami ? `<canvas class="ke-mini" data-mini="${i}"></canvas>` : ''}<span class="ke-ikona">${o.ikona}</span>
                <span class="ke-nazwa"><b>${esc(o.tytul)}</b><small>${esc(o.dol)}</small></span></button>
              <button type="button" class="ke-maly ke-gwiazdka${k.wazna ? ' wazna' : ''}" data-akcja="wazna" aria-pressed="${!!k.wazna}" title="${k.wazna ? 'Scena jest w wersji skróconej – klik ją wyłącza' : 'Najważniejsza scena: dodaj do wersji skróconej'}">${ik('gwiazdka')}</button>
              <button type="button" class="ke-maly" data-akcja="graj" title="Odtwórz od tej sceny">${ik('graj')}</button>
          </div>`;
        }).join('') : '<p class="sn-pusto">Kronika nie ma jeszcze scen – dodaj pierwszą przyciskami powyżej.</p>'}
        <p class="sn-pusto ke-brak-scen" hidden>Żadna scena nie pasuje do szukania.</p>
      </div>`;
  }
  function filtrujSceny() {
    const q = bezOgonkow(filtrScen).trim();
    let ile = 0;
    for (const w of lewy.querySelectorAll('.ke-krok')) { w.hidden = !!q && !bezOgonkow(w.querySelector('.ke-opis').textContent).includes(q); if (!w.hidden) ile++; }
    for (const r of lewy.querySelectorAll('.ke-rozdzial')) r.hidden = !!q;
    const b = lewy.querySelector('.ke-brak-scen');
    if (b) b.hidden = !q || ile > 0;
  }

  // ---------- zakładka „Ustawienia” ----------
  const NAZWY_MAP = { 'mapa-historyczna': 'historyczna', 'mapa-historyczno-gospodarcza': 'gospodarcza', 'mapa-geograficzna': 'geograficzna' };
  const haczykMeta = (n, tekst, tytul = '') => `<label class="ke-check" title="${esc(tytul)}"><input type="checkbox" data-meta="${n}"${dane[n] ? ' checked' : ''}> ${tekst}</label>`;
  const nazwaMuzyki = m => (m === false ? 'bez muzyki' : czyStylMuzyki(m ?? 'wbudowana') ? STYLE_MUZYKI.find(s => s.id === (m ?? 'wbudowana')).nazwa : String(m).split('/').pop());
  /** Lista muzyki do wybrania i posłuchania; gdzie: 'meta' (cała kronika) | 'krok' (od tej sceny). */
  function kartyMuzyki(gdzie, wybrana, pierwsze) {
    const karta = (id, nazwa, opis, sluchaj = true) => `<div class="ke-utwor${id === wybrana ? ' wybrany' : ''}"><button type="button" data-muzyka="${esc(id)}" data-gdzie="${gdzie}" aria-pressed="${id === wybrana}"><b>${esc(nazwa)}</b>${opis ? `<small>${esc(opis)}</small>` : ''}</button>${sluchaj ? `<button type="button" class="ke-sluchaj${odsluchGra === id ? ' gra' : ''}" data-sluchaj="${esc(id)}" title="Posłuchaj" aria-label="Posłuchaj: ${esc(nazwa)}">${ik(odsluchGra === id ? 'stop' : 'graj')}</button>` : ''}</div>`;
    const inny = typeof wybrana === 'string' && wybrana.includes('/') && !plikiMuzyki.includes(wybrana) ? [wybrana] : [];
    return `<div class="ke-utwory">${pierwsze.map(([id, n, o]) => karta(id, n, o, false)).join('')}</div>
      ${GRUPY_MUZYKI.map((g, n) => `<div class="ke-kafle-grupa">${g}</div><div class="ke-utwory">${STYLE_MUZYKI.filter(s => s.grupa === n).map(s => karta(s.id, s.nazwa, s.opis)).join('')}</div>`).join('')}
      <div class="ke-kafle-grupa">Twoje pliki</div>
      ${plikiMuzyki.length || inny.length ? `<div class="ke-utwory">${[...plikiMuzyki.map(p => karta(p, p.split('/').pop(), '')), ...inny.map(p => karta(p, p.split('/').pop(), 'brak pliku', false))].join('')}</div>` : ''}
      <p class="wyciszony">Własna muzyka: wrzuć plik MP3 do folderu ${esc(FOLDER_MUZYKI)} – pojawi się na liście.</p>`;
  }
  function htmlUstawien() {
    const zmiana = dane.zmianaCzasu ?? 0;
    return `<form class="punkt-formularz ke-meta" autocomplete="off" onsubmit="return false">
      ${rozwin('podstawowe', 'Podstawowe', `
        <label>Tytuł kroniki <input data-meta="tytul" value="${esc(dane.tytul ?? '')}" placeholder="np. Bitwa o Anglię 1940"></label>
        <div class="pk-wiersz"><label>Rok startowy <input type="number" data-meta="rok" value="${esc(dane.rok ?? '')}" step="1"></label>
          <label title="Granice państw pod kroniką z innego roku niż obiekty – np. 1940, żeby zajęcia z 1941 pojawiały się po kolei">Granice w tle z roku <input type="number" data-meta="tlo" value="${esc(dane.tlo ?? '')}" step="1" placeholder="ten sam"></label></div>
        <label>Autor <input data-meta="autor" value="${esc(dane.autor ?? '')}" placeholder="np. Terra Historica"></label>
        <label>Opis (tylko dla Ciebie) <textarea data-meta="opis" rows="2" placeholder="o czym jest ta kronika">${esc(dane.opis ?? '')}</textarea></label>
        <p class="wyciszony">Mapa: ${esc(NAZWY_MAP[dane.mapa] ?? dane.mapa)}</p>`)}
      ${rozwin('muzyka', 'Muzyka i dźwięk', `${kartyMuzyki('meta', dane.muzyka === false ? 'brak' : dane.muzyka ?? 'wbudowana', [['brak', 'bez muzyki', '']])}
        ${haczykMeta('rytm', 'Przejścia między scenami w rytmie muzyki', 'Koniec sceny wypada równo z uderzeniem muzyki (tylko muzyka wbudowana)')}
        ${haczykMeta('dzwiekSymboli', 'Cichy dźwięk przy pojawieniu się symbolu', 'Scena z własnym efektem gra tylko efekt')}`, esc(nazwaMuzyki(dane.muzyka)))}
      ${rozwin('czas', 'Czas scen', `${haczykMeta('czasAuto', 'Automatyczny czas scen (z długości tekstu)', `Scena trwa tyle, ile potrzeba na przeczytanie dymka (${TEMPO_CZYTANIA} znaków na sekundę). Dotyczy scen bez wpisanego czasu.`)}
        ${dane.czasAuto && zWpisanymCzasem().length ? `<p class="wyciszony">${odmiana(zWpisanymCzasem().length, 'scena ma', 'sceny mają', 'scen ma')} wpisany własny czas i on obowiązuje. <button type="button" class="link" data-ke="czyscCzasy">Usuń wpisane czasy</button></p>` : ''}
        <div class="ke-tempo" title="Czasy wpisane w scenach się nie zmieniają"><span>Wszystkie sceny naraz</span>
          <button type="button" class="przycisk" data-tempo="-1" title="Każda scena o 1 s krócej"${zmiana <= ZMIANA_CZASU.min ? ' disabled' : ''}>− 1 s</button>
          <b class="ke-tempo-wartosc">${zmianaTekst(dane.zmianaCzasu)}</b>
          <button type="button" class="przycisk" data-tempo="1" title="Każda scena o 1 s dłużej"${zmiana >= ZMIANA_CZASU.max ? ' disabled' : ''}>+ 1 s</button>
          <button type="button" class="przycisk" data-tempo="0" title="Powrót do czasów wpisanych w scenach"${zmiana ? '' : ' disabled'}>Domyślne</button></div>`, dane.czasAuto ? 'automatyczny' : 'wpisany')}
      ${rozwin('ekran', 'Co widać na ekranie', `${haczykMeta('kalendarz', 'Kalendarz w rogu ekranu', 'Tabliczka z datą; data zmienia się razem ze scenami')}
        ${dane.kalendarz ? `<div class="pk-wiersz"><label title="Od tej daty kalendarz liczy dni, np. „9. dzień wojny”; puste = bez licznika dni">Pierwszy dzień wojny <input data-meta="dzienWojny" value="${esc(dane.dzienWojny ?? '')}" placeholder="np. 1 września 1939"></label>
          ${dane.dzienWojny ? `<label>Podpis pod datą <input data-meta="dzienWojnyOpis" value="${esc(dane.dzienWojnyOpis ?? '')}" placeholder="dzień wojny"></label>` : ''}</div>` : ''}
        ${haczykMeta('os', 'Oś wydarzeń u góry', 'Cienka linia z datami; klik w kropkę przenosi do sceny, widz może ją ukryć')}
        <label title="Zajęte ziemie rosną z każdą sceną – położenie frontu między datami jest przybliżone">Front na mapie <select data-meta="front"><option value="">bez frontu</option>${FRONTY.map(f => `<option value="${f.id}"${String(dane.front ?? '') === f.id ? ' selected' : ''}>${esc(f.nazwa)}</option>`).join('')}${dane.front && !FRONTY.some(f => f.id === String(dane.front)) ? `<option selected value="${esc(dane.front)}">${esc(dane.front)}</option>` : ''}</select></label>
        ${dane.front ? haczykMeta('ludnosc', 'Licznik ludności zajętych ziem', 'Ilu ludzi mieszkało na zajętych ziemiach (przedwojenny spis); rośnie razem z frontem') + haczykMeta('zaklady', 'Zakłady i złoża na mapie', 'Małe znaki kopalń, hut i fabryk; gasną, gdy front je mija') : ''}`)}
      ${rozwin('widz', 'Dla widza i na lekcję', `
        <label title="Przycisk po zakończeniu kroniki i na planszy „epilog”; na mapie działa, gdy obie kroniki są opublikowane">Następna kronika <select data-meta="nastepna"><option value="">— brak —</option>
          ${inneKroniki.filter(x => `${folder}/${x.nazwa}.json` !== sciezka).map(x => `<option value="${esc(x.nazwa)}"${x.nazwa === dane.nastepna ? ' selected' : ''}>${esc(x.tytul)}</option>`).join('')}
          ${dane.nastepna && !inneKroniki.some(x => x.nazwa === dane.nastepna) ? `<option selected value="${esc(dane.nastepna)}">${esc(dane.nastepna)}</option>` : ''}</select></label>
        <label>Słowniczek <span class="wyciszony">Te słowa w dymkach są podkreślone; po najechaniu myszką widać objaśnienie.</span> <textarea data-meta="slownik" rows="4" placeholder="kocioł, kotła, kotle | wojska otoczone ze wszystkich stron">${esc((dane.slownik ?? []).join('\n'))}</textarea></label>
        <label>Pytania otwarte <span class="wyciszony">Trafiają na kartę pracy, jedno w wierszu.</span> <textarea data-meta="pytaniaOtwarte" rows="3">${esc((dane.pytaniaOtwarte ?? []).join('\n'))}</textarea></label>`)}
      ${rozwin('zrodla', 'Dodatkowe źródła', `<label><span class="wyciszony">Źródła zdjęć, filmów, nagrań, cytatów i liczb napisy końcowe zbierają same. Tu dopisz inne, jedno w wierszu.</span> <textarea data-meta="zrodla" rows="4" placeholder="co | źródło">${esc((dane.zrodla ?? []).join('\n'))}</textarea></label>`, dane.zrodla?.length ? String(dane.zrodla.length) : '')}
      ${rozwin('angielski', 'Po angielsku', polaAngielskie(tekstyMeta(), dane.en).replaceAll('data-k="en"', 'data-meta="en"'))}
    </form>`;
  }

  // ---------- zakładki „Narzędzia” i „Publikacja” ----------
  const htmlNarzedzi = () => NARZEDZIA.map(([grupaN, lista]) => `<div class="ke-kafle-grupa">${grupaN}</div><div class="ke-narzedzia">${lista.map(([id, n, t, i]) => `<button type="button" class="ke-narzedzie${(id === 'os' && os.otwarta()) || (id === 'miniatury' && zMiniaturami) ? ' aktywny' : ''}" data-narzedzie="${id}">${ik(i)}<span><b>${n}</b><small>${esc(t)}</small></span></button>`).join('')}</div>`).join('');
  const htmlPublikacji = () => `
      ${folderPublikacji() ? `<section class="ke-grupa ke-publikacja"><h4>Mapa historyczna</h4>
        <p class="ke-pub-stan"></p>
        <div class="punkt-przyciski">
          <button type="button" class="przycisk glowny" data-ke="opublikuj" title="Skopiuj kronikę na mapę historyczną (najpierw podgląd zmian)"></button>
          <button type="button" class="przycisk niebezpieczny" data-ke="zdejmij" title="Usuń kronikę z mapy (kronika w studiu zostaje)">Usuń z mapy</button>
        </div>
        <div class="punkt-formularz"><label>Zestaw na mapie <span class="wyciszony">Opublikowana kronika dostaje przycisk „Kronika” w tym zestawie (panel „Zestawy”).</span> <select data-meta="zestaw">
          <option value="">— bez zestawu —</option>
          ${(zestawy ?? []).map(x => `<option value="${esc(x.id)}"${dane.zestaw === x.id ? ' selected' : ''}>${esc(x.nazwa ?? x.id)}</option>`).join('')}
          ${dane.zestaw && !(zestawy ?? []).some(x => x.id === dane.zestaw) ? `<option selected value="${esc(dane.zestaw)}">${esc(dane.zestaw)}${stanZestawow === 'ok' ? ' (nie ma takiego zestawu)' : ''}</option>` : ''}
        </select></label></div></section>` : '<p class="wyciszony">Na tej mapie nie da się jeszcze publikować kronik.</p>'}
      <section class="ke-grupa"><h4>Plik kroniki</h4>
        <p class="zrodlo">${sciezka ? `plik: ${esc(sciezka)}` : `nowa kronika – zapisze się w ${esc(folder)}/${esc(nazwaPliku(dane.tytul))}.json`}</p>
        <div class="punkt-przyciski">
          <button type="button" class="przycisk" data-ke="json" title="Otwórz plik kroniki w edytorze kodu studia"${sciezka ? '' : ' disabled'}>${ik('json')}Otwórz plik</button>
          <button type="button" class="przycisk niebezpieczny" data-ke="usun" title="Usuń plik kroniki (z kopią zapasową)"${sciezka ? '' : ' disabled'}>${ik('usun')}Usuń kronikę</button>
        </div></section>`;

  // ---------- prawe okno: wybrana scena ----------
  const nrKroku = el => { const w = el?.closest('.ke-krok, .ke-okno-kroku'); return w ? +w.dataset.i : NaN; };
  function rysujPrawy() {
    const k = dane.kroki[wybrany], bylo = prawy.hidden;
    if (!k) { prawy.hidden = true; prawy.innerHTML = ''; krokOkna = null; return; }
    const i = wybrany, tenSam = k === krokOkna || (i === nrOkna && k.typ === krokOkna?.typ), z = zakladkiKroku(k, i);
    if (!tenSam && !trzymajZakladke) zakladkaKroku = z[0].id;
    trzymajZakladke = false;
    const teraz = z.find(x => x.id === zakladkaKroku) ?? z[0], gora = tenSam && prawy.dataset.zakladka === teraz.id ? prawy.querySelector('.ke-cialo')?.scrollTop ?? 0 : 0;
    const o = opisBezDzwieku(k, i), nr = scenaKroku(i) + 1, razem = k.razem && i > 0;
    krokOkna = k; nrOkna = i;
    prawy.hidden = false;
    prawy.dataset.zakladka = teraz.id;
    prawy.innerHTML = `
      <div class="atlas-naglowek"><strong>${razem ? `Razem ze sceną ${nr}` : `Scena ${nr}`}</strong>
        <button type="button" data-ke="poprzednia" title="Poprzednia scena" aria-label="Poprzednia scena"${i ? '' : ' disabled'}>${ik('lewo')}</button>
        <button type="button" data-ke="nastepna" title="Następna scena" aria-label="Następna scena"${i < dane.kroki.length - 1 ? '' : ' disabled'}>${ik('prawo')}</button>
        ${htmlPrzyciskuRozmiaru('se-zamknij')}
        <button type="button" data-ke="zamknijOkno" title="Zamknij okno sceny" aria-label="Zamknij okno sceny">${ik('zamknij')}</button></div>
      <div class="ke-okno-kroku" data-i="${i}">
        <div class="ke-pasek">
          <div class="ke-okno-tytul"><span class="ke-ikona">${o.ikona}</span><span><b>${esc(o.tytul)}</b><small>${esc(k.typ === 'obiekt' ? o.rodzaj ?? 'Obiekt mapy' : NAZWY_KROKOW[rodzajKroku(k)] ?? k.typ)}</small></span></div>
          <div class="ke-okno-akcje">
            <button type="button" class="przycisk" data-akcja="graj" title="Odtwórz kronikę od tej sceny">${ik('graj')}Odtwórz</button>
            ${k.typ === 'obiekt' ? `<button type="button" class="przycisk" data-akcja="pokazObiekt" title="Przesuń mapę na ten obiekt">${ik('oko')}Pokaż</button>` : ''}
            <button type="button" class="przycisk ke-ikonowy ke-gwiazdka${k.wazna ? ' wazna' : ''}" data-akcja="wazna" aria-pressed="${!!k.wazna}" aria-label="Wersja skrócona" title="${k.wazna ? 'Scena jest w wersji skróconej – klik ją wyłącza' : 'Najważniejsza scena: dodaj do wersji skróconej'}">${ik('gwiazdka')}</button>
            <button type="button" class="przycisk ke-ikonowy" data-akcja="gora" title="Przesuń scenę wcześniej" aria-label="Przesuń wcześniej"${i ? '' : ' disabled'}>${ik('gora')}</button>
            <button type="button" class="przycisk ke-ikonowy" data-akcja="dol" title="Przesuń scenę później" aria-label="Przesuń później"${i < dane.kroki.length - 1 ? '' : ' disabled'}>${ik('dol')}</button>
            <button type="button" class="przycisk ke-ikonowy" data-akcja="kopiuj" title="Powiel scenę" aria-label="Powiel scenę">${ik('kopiuj')}</button>
            <button type="button" class="przycisk ke-ikonowy niebezpieczny" data-akcja="usun" title="Usuń scenę z kroniki" aria-label="Usuń scenę">${ik('usun')}</button>
          </div>
        </div>
        <div class="ke-zakladki" role="tablist">${z.map(x => `<button type="button" role="tab" data-zakladka-kroku="${x.id}" aria-selected="${x === teraz}"><span>${x.nazwa}</span></button>`).join('')}</div>
        <div class="ke-cialo" role="tabpanel"><form class="punkt-formularz ke-forma" autocomplete="off" onsubmit="return false">${innyRok(i)}${teraz.html}</form></div>
      </div>`;
    prawy.querySelector('.ke-cialo').scrollTop = gora;
    if (bylo) { zwinPrawePanele(); rozmiarPrawy.wczytaj(); }
    odswiezNaMape();
  }
  /** „Obiekty”, „Zestawy” i „Podkład” mapy są po tej samej stronie co okno sceny – naraz widać jedno z nich. */
  const PRAWE_PANELE = [['po-reszta', 'po-naglowek'], ['ze-reszta', 'ze-naglowek'], ['atlas-podklad', 'atlas-wybor-podkladu']];
  const prawyPanelMapy = () => PRAWE_PANELE.filter(([p]) => { const el = document.getElementById(p); return el && !el.hidden && el.offsetParent !== null; });
  function zwinPrawePanele() { for (const [, b] of prawyPanelMapy()) document.getElementById(b)?.click(); }
  document.getElementById('narzedzia-mapy')?.addEventListener('click', () => setTimeout(() => {
    if (!panel.hidden && !prawy.hidden && prawyPanelMapy().length) { wybrany = -1; rysuj(); }
  }, 0));

  // ---------- narzędzia (etap 19) ----------
  const wstawKroki = (kroki, { wlasne = [], zamiast = false } = {}) => {
    if (!kroki.length) return;
    const gdzie = zamiast ? 0 : wybrany >= 0 ? wybrany + 1 : dane.kroki.length;
    dane.kroki.splice(gdzie, zamiast ? dane.kroki.length : 0, ...kroki);
    if (wlasne.length) dane.wlasne = [...(dane.wlasne ?? []), ...wlasne];
    if (dane.kroki[0]?.razem) delete dane.kroki[0].razem;
    wybrany = gdzie;
    zatwierdz();
    rysuj();
    przewinDoWybranej();
  };
  const przewinDoWybranej = (block = 'nearest') => lewy.querySelector('.ke-krok.wybrany')?.scrollIntoView({ block });
  const pokazKrok = i => { if (i !== wybrany) anulujTryb(); wybrany = i; lewaZakladka = 'sceny'; rysuj(); przewinDoWybranej('center'); };
  const nazwaTypu = k => (k.typ === 'obiekt' ? 'Obiekt' : k.typ === 'plansza' && k.styl ? STYLE_PLANSZ.find(s => s.id === k.styl)?.nazwa.replace(/ \(.*/, '') : null) ?? NAZWY_KROKOW[rodzajKroku(k)] ?? k.typ;
  /** Kontrola kroniki: błędy scenariusza, pliki na dysku, obiekty mapy, długość tekstów. */
  async function uwagi() {
    await wczytajObiektyKroniki().catch(() => {});
    const brak = [];
    for (const p of plikiKroniki(dane)) await uchwytZeSciezki(korzen(), p).then(u => u.getFile()).catch(() => brak.push(p));
    return kontrola(dane, { bledy: przygotujScenariusz(dane).bledy, brakPlikow: brak, krotkie: zaKrotkie(), pliki: k => zGaleria(k).flatMap(z => POLA_PLIKOW.map(p => plikPola(z, p)).filter(Boolean)),
      obiektKroku: (k, i) => (wlasny(k.id) ? wlasny(k.id) : obiektyZRoku(rokKroku(i)) ? obiektyZRoku(rokKroku(i)).get(k.id) ?? null : undefined) });
  }
  const okna = utworzOkna({
    dane: () => dane, rokKroku, rokTeraz: () => rokKroku(wybrany >= 0 ? wybrany : dane.kroki.length - 1), wstawKroki, pokazKrok, nazwaTypu, uwagi, wazne,
    nrSceny: i => scenaKroku(i) + 1,
    nazwaKroku: (k, i) => opisBezDzwieku(k, Math.min(i, dane.kroki.length - 1)).tytul,
    obiekty: async r => { obiektyZRoku(r); await obiekty.get(r); return obiektyZRoku(r) ?? new Map(); },
    zestawy: async () => (await zestawyMapy()) ?? [], zestaw: async id => ((await zestawyMapy()) ?? []).find(z => z.id === String(id)) ?? null,
    czasy: () => czasy().map(s => s.czas), widok: () => widokTeraz(), korzen, kopie, folder, brudny,
    /** Kronika bez własnych scen (świeżo utworzona) – szkic zastępuje jej dwa puste kroki. */
    pusta: () => !sciezka && dane.kroki.length <= 2 && dane.kroki.every(k => k.typ === 'kamera' || (k.typ === 'plansza' && !k.tekst && !k.podtytul)),
    sciezka: () => sciezka, sciezkaMapy: () => (folderPublikacji() && nazwaKroniki() ? sciezkaPublikacji() : null),
    zMapy: d => { const w = structuredClone(d), pelna = p => (/^(muzyka|media|nagrania|lektor)\/[^/]+$/.test(p) ? `${folder}/${p}` : p); if (dane.opis != null) w.opis = dane.opis; if (typeof w.muzyka === 'string') w.muzyka = pelna(w.muzyka); for (const k of (w.kroki ?? []).flatMap(zGaleria)) for (const p of POLA_PLIKOW) if (plikPola(k, p)) k[p] = pelna(k[p]); return w; },
    przywroc: d => { zatwierdz(); dane = d; wybrany = -1; zatwierdz(); rysuj(); }, ustawStan
  });
  const przelaczWazna = i => { const k = dane.kroki[i]; if (k.wazna) delete k.wazna; else k.wazna = true; zatwierdz(); rysuj(); };
  /** Czas sceny z osi: zmienia czas jej najdłuższego kroku (reszta sceny zostaje). */
  function ustawCzasSceny(n, s) {
    const sc = czasy()[n], k = dane.kroki[sc.glowny];
    const r = v => Math.max(0.5, Math.round(v * 10) / 10);
    if (k.typ === 'kamera') k.lot = r(s - (Number(k.po) || 0) - (k.trasa ? 1.2 : 0.15));
    else {
      const czesci = k.typ === 'obiekt' && k.podziel?.length ? k.podziel.length + 1 : 1;
      const teraz = czesci > 1 ? czytanieKroku(k, sc.glowny).reduce((a, c) => a + c.scena, 0) : czytanieKroku(k, sc.glowny)[0]?.scena ?? sc.czas - (Number(k.po) || 0);
      const stale = sc.czas - teraz;                                        // opóźnienie, przelot kamery
      k.czas = r((s - stale) / czesci - (Number(dane.zmianaCzasu) || 0));
      k.czesci?.forEach(c => delete c.czas);
    }
    zatwierdz(); rysuj();
  }
  function przesunScene(z, na) {
    const sceny = scenyKroniki(dane).map(s => s.kroki.map(i => dane.kroki[i]));
    const [x] = sceny.splice(z, 1);
    sceny.splice(na, 0, x);
    if (sceny[0][0].razem) delete sceny[0][0].razem;
    dane.kroki = sceny.flat();
    wybrany = dane.kroki.indexOf(x[0]);
    zatwierdz(); rysuj();
    ustawStan('Kronika: scena przesunięta („Cofnij” ją przywraca).');
  }
  const miniatury = utworzMiniatury({ mapa, L, kroki: () => dane?.kroki ?? [], obiektKroku, obraz: podglad });
  const os = utworzOs({ api: {
    sceny: () => { const s = czasy(); return s.map(x => { const k = dane.kroki[x.kroki[0]], g = dane.kroki[x.glowny]; return { ...x, tytul: opisBezDzwieku(k, x.kroki[0]).tytul, rozdzial: x.kroki.map(i => nazwaRozdzialu(dane.kroki[i])).find(Boolean) ?? null, wazna: x.kroki.some(i => dane.kroki[i].wazna), zmienny: !['rok', 'wyczysc', 'nagranie', 'film'].includes(g.typ) }; }); },
    wybrana: () => (wybrany >= 0 ? scenaKroku(wybrany) : -1), wybierz: n => pokazKrok(scenyKroniki(dane)[n].kroki[0]), graj: n => graj(n), przesun: przesunScene, ustawCzas: ustawCzasSceny,
    wazna: n => { const kr = scenyKroniki(dane)[n].kroki, w = kr.filter(i => dane.kroki[i].wazna); if (w.length) w.forEach(i => delete dane.kroki[i].wazna); else dane.kroki[kr[0]].wazna = true; zatwierdz(); rysuj(); },
    miniatury, naZamkniecie: () => { localStorage.removeItem('studio:kronika-os'); rysuj(); }
  } });
  const rozmiarPrawy = utworzRozmiar({ panel: prawy, strona: 'prawa', klucz: 'studio:szerokosc-okna-sceny', zwykla: 460, najwezsza: 360, wolne: () => innerWidth - lewy.offsetWidth - 170 });
  const rozmiar = utworzRozmiar({ panel: lewy, naZmiane: () => rozmiarPrawy.wczytaj() });
  let zMiniaturami = localStorage.getItem('studio:kronika-miniatury') === '1';
  const NARZEDZIA = [
    ['Gotowe sceny', [
      ['szablon', 'Szablon', 'Gotowy układ scen: kampania, bitwa, traktat', 'szablon'],
      ['zestaw', 'Z zestawu mapy', 'Sceny ze wszystkich obiektów zestawu, po dacie', 'zestaw'],
      ['tekst', 'Z tekstu', 'Wklej kalendarium – powstanie szkic scen', 'tekst'],
      ['inna', 'Z innej kroniki', 'Skopiuj wybrane sceny z innej kroniki', 'kopiuj']]],
    ['Widok', [
      ['os', 'Oś czasu', 'Sceny jako bloki na dole ekranu: przeciąganie i zmiana czasu myszką', 'os'],
      ['miniatury', 'Miniatury', 'Mały obrazek przy każdej scenie', 'zdjecie']]],
    ['Kontrola', [
      ['sprawdz', 'Sprawdź kronikę', 'Brakujące źródła i pliki, za długie dymki, za krótkie sceny', 'sprawdz'],
      ['liczby', 'Statystyki', 'Czas, liczba scen, obiekty zestawu, których brakuje', 'liczby'],
      ['wersje', 'Wersje', 'Co się zmieniło: wersja zapisana, opublikowana, kopie zapasowe', 'wersje']]],
    ['Do pobrania', [
      ['film', 'Nagraj film', 'Zapisuje kronikę jako plik wideo (mp4 albo webm)', 'film'],
      ['karta', 'Karta pracy', 'Zadania do wydrukowania: quiz, kolejność, mapa z numerami, słowniczek', 'drukarka']]]
  ];
  function narzedzie(id) {
    if (id === 'os') { os.pokaz(); if (os.otwarta()) localStorage.setItem('studio:kronika-os', '1'); else localStorage.removeItem('studio:kronika-os'); rysuj(); return null; }
    if (id === 'miniatury') { zMiniaturami = !zMiniaturami; localStorage.setItem('studio:kronika-miniatury', zMiniaturami ? '1' : '0'); rysuj(); return null; }
    if (id === 'karta') return drukujKarte(dane, { mapa, L });
    anulujTryb();
    if (id === 'film') return film();
    return { szablon: okna.szablon, zestaw: okna.zZestawu, tekst: okna.zTekstu, inna: okna.zInnej, sprawdz: okna.sprawdz, liczby: okna.liczby, wersje: okna.wersje }[id]?.();
  }

  async function film() {
    if (odsluchGra) odsluchaj(null);
    if (probaGra) zatrzymajProbe();
    zatwierdz();
    const pr = przygotujScenariusz(dane);
    if (pr.bledy.length) { ustawStan(`Kronika ma błędy: ${pr.bledy[0]}`, 'blad'); return; }
    await wczytajObiektyKroniki();                     // czas z długości tekstu potrzebuje opisów obiektów
    await nagrajFilm({ dane: structuredClone(dane), nazwa: (sciezka ?? dane.tytul ?? 'kronika').split('/').pop().replace(/\.json$/i, ''), maSkrot: pr.wazne.length >= MIN_SKROTU, maAngielski: maAngielski(dane),
      czas: skrot => (skrot ? czasSkrotu() : czasCalosci()), odtworz: odtworzFilm, gracz, ustawStan });
  }

  /** Teksty całej kroniki do tłumaczenia: tytuł, podpis licznika dni, słowniczek, pytania, nazwy własnych punktów. */
  function tekstyMeta() {
    const w = [];
    for (const p of ['tytul', 'dzienWojnyOpis']) if (dane[p]) w.push({ gdzie: p, tekst: dane[p] });
    for (const p of ['slownik', 'pytaniaOtwarte']) (dane[p] ?? []).forEach((t, n) => w.push({ gdzie: `${p}.${n}`, tekst: t }));
    return w;
  }

  // ---------- formularze kroków ----------
  const pole = (k, nazwa, etykieta, { typ = 'text', ph = '', krok = null, min = null, max = null, wiersze = 3 } = {}) => {
    const v = k[nazwa];
    const wart = v == null || v === false ? '' : v;
    const atr = `data-k="${nazwa}"${krok != null ? ` step="${krok}"` : ''}${min != null ? ` min="${min}"` : ''}${max != null ? ` max="${max}"` : ''}`;
    if (typ === 'textarea') return `<label>${etykieta} <textarea ${atr} rows="${wiersze}" placeholder="${esc(ph)}">${esc(wart)}</textarea></label>`;
    return `<label>${etykieta} <input type="${typ}" ${atr} value="${esc(wart)}" placeholder="${esc(ph)}"></label>`;
  };
  /** Pola planszy zależnie od jej wyglądu (STYLE_PLANSZ). */
  function polaPlanszy(k) {
    const zrodlo = ph => pole(k, 'zrodlo', 'Źródło', { ph });
    const tekst = (etykieta, ph, wiersze = 4) => pole(k, 'tekst', etykieta, { typ: 'textarea', ph, wiersze });
    const punkty = `<label>Punkty (jeden wiersz = data | wydarzenie) <textarea data-k="punkty" rows="5" placeholder="6 IX | Niemcy zajmują Kraków">${esc((k.punkty ?? []).join('\n'))}</textarea></label>`;
    const glowa = pole(k, 'tytul', 'Tytuł', { ph: 'np. Koniec 1941 r.' }) + pole(k, 'podtytul', 'Podtytuł', { ph: 'np. 22 czerwca 1941 r.' });
    switch (k.styl) {
      case 'czolowka': return glowa + tekst('Tekst', 'jedno lub dwa zdania', 3) + '<p class="wyciszony">Nad tytułem pojawia się autor kroniki (zakładka „Ustawienia” po lewej).</p>';
      case 'cytat': return tekst('Cytat', 'dosłowne słowa, bez cudzysłowu') + pole(k, 'autor', 'Kto to powiedział', { ph: 'imię i nazwisko' }) + pole(k, 'funkcja', 'Kim był/była', { ph: 'np. minister spraw zagranicznych' }) +
        pole(k, 'data', 'Data', { ph: 'np. 5 maja 1939 r.' }) + zrodlo('gdzie zapisano te słowa');
      case 'gazeta': return pole(k, 'gazeta', 'Tytuł gazety', { ph: 'nazwa dziennika' }) + pole(k, 'data', 'Data wydania', { ph: 'np. 1 września 1939 r.' }) + pole(k, 'tytul', 'Nagłówek (dosłowny)', { ph: 'nagłówek z tego wydania' }) +
        pole(k, 'podtytul', 'Drugi nagłówek', { ph: 'może zostać puste' }) + tekst('Tekst', 'może zostać puste', 3) + zrodlo('np. biblioteka cyfrowa, numer wydania');
      case 'sily': return glowa + [0, 1].map(c => { const w = k.kolumny?.[c] ?? {}; return `<fieldset><legend>Kolumna ${c + 1}</legend>
          <div class="pk-wiersz"><label>Nazwa <input data-k="kolumny" data-c="${c}" data-pole="nazwa" value="${esc(w.nazwa ?? '')}" placeholder="${c ? 'Niemcy' : 'Polska'}"></label>
          <label title="Nazwa pliku z folderu mapa-historyczna/flagi bez .png">Flaga (kod) <input data-k="kolumny" data-c="${c}" data-pole="flaga" value="${esc(w.flaga ?? '')}" placeholder="${c ? 'de_nazi' : 'pl'}"></label></div>
          <label>Armie (jeden wiersz = armia | dowódca) <textarea rows="5" data-k="kolumny" data-c="${c}" data-pole="wiersze">${esc((w.wiersze ?? []).join('\n'))}</textarea></label></fieldset>`; }).join('') + zrodlo('skąd jest ten skład');
      case 'biogram': { const zdjecia = plikiMedia.filter(p => PLIKI_ZDJEC.test(p)); return pole(k, 'tytul', 'Imię i nazwisko') + pole(k, 'lata', 'Daty życia', { ph: 'np. 1888–1944' }) + pole(k, 'podtytul', 'Funkcja', { ph: 'np. dowódca SGO „Polesie”' }) + tekst('Tekst', 'dwa, trzy zdania') +
        `<label>Zdjęcie <select data-k="plik"><option value="">bez zdjęcia</option>${zdjecia.map(p => `<option value="${esc(p)}"${p === k.plik ? ' selected' : ''}>${esc(p.split('/').pop())}</option>`).join('')}${k.plik && !zdjecia.includes(k.plik) ? `<option selected value="${esc(k.plik)}">${esc(k.plik)} (brak pliku)</option>` : ''}</select></label>` + zrodlo('autor zdjęcia, archiwum, licencja'); }
      case 'bilans': return glowa + punkty + tekst('Tekst pod punktami', 'może zostać puste', 2) + zrodlo('może zostać puste');
      case 'wykres': return glowa + polaWykresu(k, { front: dane.front }) + tekst('Tekst pod wykresem', 'może zostać puste', 2) + zrodlo('skąd są te liczby');
      case 'epilog': return glowa + punkty + tekst('Tekst', 'co było później', 3) + zrodlo('może zostać puste') + '<p class="wyciszony">Przycisk do następnej kroniki pojawia się sam, gdy wybierzesz ją w „Ustawieniach” po lewej.</p>';
      case 'napisy': return pole(k, 'tytul', 'Tytuł', { ph: 'np. Źródła' }) + tekst('Tekst na początku', 'może zostać puste', 2) + '<p class="wyciszony">Autor, źródła zdjęć, nagrań, cytatów i liczb oraz muzyka zbierają się same z całej kroniki.</p>';
      default: return glowa + tekst('Tekst', 'podsumowanie (Enter = nowa linia)');
    }
  }
  const punktPola = (k, nazwa, etykieta) => `<fieldset><legend>${etykieta}</legend><div class="pk-wiersz">
      <label>Szerokość <input type="number" data-k="${nazwa}" data-i="0" step="0.01" value="${esc(k[nazwa]?.[0] ?? '')}"></label>
      <label>Długość <input type="number" data-k="${nazwa}" data-i="1" step="0.01" value="${esc(k[nazwa]?.[1] ?? '')}"></label></div></fieldset>`;
  const innyRok = i => { const rokTu = rokKroku(i); return widokMapy === 'zwykla' && rokTu != null && rokTu !== rok() ? `<p class="komunikat ostrzezenie">Ta scena dzieje się w roku ${rokTu}, a mapa pokazuje ${rok()}. <button type="button" class="link" data-akcja="dorok" data-rok="${rokTu}">Pokaż rok ${rokTu}</button></p>` : ''; };
  /** Zakładka „Więcej”: miejsce sceny w kronice, notatka, tłumaczenie. */
  const polaWiecej = (k, i) => grupa('Kolejność i rozdziały', `
      ${i > 0 ? `<label class="ke-check"><input type="checkbox" data-k="razem"${k.razem ? ' checked' : ''}> Razem z poprzednią sceną (pokazują się naraz)</label>` : ''}
      ${pole(k, 'po', 'Opóźnienie startu (s)', { typ: 'number', ph: '0', krok: 0.5, min: 0 })}
      <label class="ke-check"><input type="checkbox" data-k="rozdzial"${k.rozdzial ? ' checked' : ''}> Tu zaczyna się rozdział</label>
      ${k.rozdzial ? `<label>Nazwa rozdziału <input data-k="nazwaRozdzialu" value="${esc(typeof k.rozdzial === 'string' ? k.rozdzial : '')}" placeholder="${esc(k.tytul || 'Rozdział')}"></label>` : ''}`)
    + grupa('Notatka dla prowadzącego', `<label><span class="wyciszony">Widać ją tylko w trybie lekcji, np. pytanie do klasy.</span> <textarea data-k="notatka" rows="4">${esc(k.notatka ?? '')}</textarea></label>`)
    + grupa('Po angielsku', polaAngielskie(doTlumaczenia(k, i), k.en));
  /** Teksty kroku do przetłumaczenia (krok obiektu bez własnego dymka pokazuje nazwę i opis z mapy). */
  const doTlumaczenia = (k, i) => tekstyDoTlumaczenia(k, k.typ === 'obiekt' ? obiektKroku(k, i) : null, krotkiOpis);
  /** Czas: data sceny w kalendarzu, front, rosnący licznik, daty wzdłuż strzałki. */
  function polaCzasu(k, i) {
    const o = k.typ === 'obiekt' ? obiektKroku(k, i) : null, rk = rokKroku(i);
    const auto = czytajDate((typeof k.data === 'string' ? k.data : null) ?? o?.data, rk);
    const zLicznikiem = ['napis', 'plansza'].includes(k.typ) || (k.typ === 'obiekt' && k.dymek !== false);
    const strzalka = o?.typ === 'ruch' || o?.typ === 'deportacja' || k.typ === 'linia';
    const zakres = z => (!z ? '' : !z.dokladnaOd ? z.tekst : z.od === z.do || !z.dokladnaDo ? dzienTekst(z.od) : `${dzienTekst(z.od)} – ${dzienTekst(z.do)}`);
    return grupa('Data w kalendarzu', `<div class="pk-wiersz"><label>Data <input data-k="kalendarz" value="${esc(typeof k.kalendarz === 'string' ? k.kalendarz : '')}" placeholder="${esc(zakres(auto) || 'jak w sąsiedniej scenie')}"${k.kalendarz === false ? ' disabled' : ''}></label>
        <label class="ke-check"><input type="checkbox" data-k="bezKalendarza"${k.kalendarz === false ? ' checked' : ''}> ukryj kalendarz</label></div>
      ${dane.front ? `<div class="pk-wiersz"><label title="Front idzie za strzałkami i za datami scen; tu można podać inną datę albo ukryć front od tej sceny">Front <select data-k="frontKroku">${[['', 'z daty sceny'], ['data', 'dochodzi do daty…'], ['nie', 'ukryj od tej sceny'], ['tak', 'pokaż znowu od tej sceny']].map(([v, n]) => `<option value="${v}"${(k.front === false ? 'nie' : k.front === true ? 'tak' : k.front != null ? 'data' : '') === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        ${typeof k.front === 'string' ? `<label>Data frontu <input data-k="front" value="${esc(k.front)}" placeholder="np. 16 września 1939"></label>` : ''}${o?.typ === 'ruch' ? `<label title="Zwykle nie trzeba nic zmieniać: ziemię zajmują natarcia, desanty i odwroty, a loty, rejsy i ewakuacje nie">Strzałka <select data-k="przesuwaFront">${[['', 'przesuwa front, jeśli to natarcie albo odwrót'], ['tak', 'zawsze przesuwa front'], ['nie', 'nie rusza frontu'], ...(typeof k.przesuwaFront === 'string' ? [['strona', `zajmuje teren (${k.przesuwaFront})`]] : [])].map(([v, n]) => `<option value="${v}"${(k.przesuwaFront === true ? 'tak' : k.przesuwaFront === false ? 'nie' : k.przesuwaFront ? 'strona' : '') === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : ''}</div>` : ''}`)
      + (strzalka ? grupa('Daty na strzałce', `${(k.daty ?? []).map((d, n) => `<div class="pk-wiersz ke-data-wiersz">
          <label>Data <input data-k="daty" data-n="${n}" data-pole="data" value="${esc(d.data ?? '')}" placeholder="np. 9 września 1939"></label>
          <label>Miejsce <input data-k="daty" data-n="${n}" data-pole="miejsce" value="${esc(d.miejsce ?? '')}" placeholder="np. Wizna"></label>
          <button type="button" class="przycisk ke-ikonowy" data-akcja="wskazDate" data-n="${n}" title="Wskaż miejsce na mapie (albo przeciągnij znak na mapie)">${ik('punkt')}</button>
          <button type="button" class="przycisk ke-ikonowy" data-akcja="usunDate" data-n="${n}" title="Usuń datę">${ik('usun')}</button></div>`).join('')}
        <button type="button" class="przycisk" data-akcja="dodajDate">${ik('plus')}Data na strzałce</button>`) : '')
      + (zLicznikiem ? grupa('Rosnący licznik', `<label>Liczba albo przedział <input data-k="licznik" data-pole="do" inputmode="numeric" value="${esc(k.licznik?.do ?? '')}" placeholder="bez licznika, np. 100000–170000"></label>
        <div class="pk-wiersz"><label>Przed liczbą <input data-k="licznik" data-pole="przed" value="${esc(k.licznik?.przed ?? '')}" placeholder="np. ok."></label>
          <label>Pod liczbą <input data-k="licznik" data-pole="opis" value="${esc(k.licznik?.opis ?? '')}" placeholder="np. jeńców"></label></div>`) : '');
  }
  /** Efekty na mapie (etap 16): żeton, droga ewakuacji, okrążenie, reflektor, nalot, ostrzał, wzór, rzeki, śnieg. */
  let nazwyRzek = null;
  function polaEfektow(k, i) {
    const o = k.typ === 'obiekt' ? obiektKroku(k, i) : null;
    const strzalka = o?.typ === 'ruch' || o?.typ === 'deportacja', obszar = o?.typ === 'obszar', punktowy = o?.typ === 'znacznik' || k.typ === 'napis';
    const opcje = (l, w, pusta) => `<option value="">${pusta}</option>${l.map(x => `<option value="${x.id}"${x.id === w ? ' selected' : ''}>${esc(x.nazwa)}</option>`).join('')}`;
    const wybor = (pole, nazwa, l, pusta, tytul = '') => `<label title="${esc(tytul)}">${nazwa} <select data-k="efektMapy" data-pole="${pole}">${opcje(l, k[pole], pusta)}</select></label>`;
    const haczyk = (pole, nazwa, tytul) => `<label class="ke-check" title="${esc(tytul)}"><input type="checkbox" data-k="efektMapy" data-pole="${pole}"${k[pole] ? ' checked' : ''}> ${nazwa}</label>`;
    const promien = (pole, wartosc, ph) => `<label>Promień (km) <input type="number" data-k="efektMapy" data-pole="${pole}" min="1" max="2000" step="1" value="${esc(wartosc ?? '')}" placeholder="${ph}"></label>`;
    if (!nazwyRzek) { nazwyRzek = []; wczytajRzeki().then(d => { nazwyRzek = Object.keys(d).sort((a, b) => a.localeCompare(b, 'pl')); if (!prawy.hidden) rysuj(); }).catch(() => { nazwyRzek = null; }); }
    return grupa('Efekty na mapie', `
      ${strzalka ? wybor('zeton', 'Żeton na czubku strzałki', ZETONY, 'bez żetonu', 'Krążek w kolorze strony, który jedzie za grotem')
        + haczyk('droga', 'Droga ewakuacji (kropkowana, z przystankami)', 'Przystanki to „Daty na strzałce” – miejsce i data; zostają na mapie jako kropki') : ''}
      ${punktowy ? `${haczyk('okrazenie', 'Okrążenie (zaciskający się pierścień)', 'Pierścień wokół tego punktu')}
        ${k.okrazenie ? promien('promienOkrazenia', k.okrazenie.promien, '25') : ''}
        ${wybor('ostrzal', 'Ostrzał', OSTRZALY, 'bez ostrzału', 'Kilka krótkich rozbłysków i dym przy punkcie')}
        <div class="ke-nalot"><span>Nalot ${k.nalot ? '– samoloty lecą z miejsca zaznaczonego na mapie' : ''}</span>
          <button type="button" class="przycisk" data-akcja="wskazNalot">${ik('samolot')}${k.nalot ? 'Zmień miejsce startu' : 'Wskaż, skąd lecą samoloty'}</button>
          ${k.nalot ? `<button type="button" class="przycisk ke-ikonowy" data-akcja="usunNalot" title="Usuń nalot">${ik('usun')}</button>` : ''}</div>` : ''}
      ${obszar ? wybor('wzor', 'Wzór na obszarze', WZORY, 'jednolity kolor', 'Tylko w kronice – zwykła mapa się nie zmienia') : ''}
      ${o || k.typ === 'napis' ? `${haczyk('reflektor', 'Reflektor (reszta mapy ciemnieje)', 'Na czas tej sceny')}${k.reflektor ? promien('promienReflektora', Number(k.reflektor) > 1 ? k.reflektor : '', 'auto') : ''}` : ''}
      ${o || ['napis', 'czekaj', 'linia'].includes(k.typ) ? `<label>Podświetlone rzeki <select data-k="efektMapy" data-pole="dodajRzeke"><option value="">dodaj rzekę…</option>${(nazwyRzek ?? []).filter(n => !k.rzeki?.includes(n)).map(n => `<option>${esc(n)}</option>`).join('')}</select></label>
        ${k.rzeki?.length ? `<div class="ke-rzeki">${k.rzeki.map(n => `<button type="button" class="przycisk" data-akcja="usunRzeke" data-rzeka="${esc(n)}" title="Usuń rzekę">${esc(n)} ✕</button>`).join('')}</div>` : ''}` : ''}
      <label title="Śnieg pada od tej sceny aż do sceny z „przestaje padać”">Śnieg <select data-k="efektMapy" data-pole="snieg"><option value="">bez zmiany</option><option value="tak"${k.snieg === true ? ' selected' : ''}>zaczyna padać od tej sceny</option><option value="nie"${k.snieg === false ? ' selected' : ''}>przestaje padać</option></select></label>`);
  }
  /** Zmiana pola w „Efekty na mapie”. */
  function efektZPola(k, el) {
    const p = el.dataset.pole, v = el.type === 'checkbox' ? el.checked : el.value.trim(), km = parseFloat(String(v).replace(',', '.'));
    if (p === 'snieg') { if (v) k.snieg = v === 'tak'; else delete k.snieg; }
    else if (p === 'dodajRzeke') { if (v) k.rzeki = [...(k.rzeki ?? []), v]; }
    else if (p === 'okrazenie') { if (v) k.okrazenie = { promien: 25 }; else delete k.okrazenie; }
    else if (p === 'promienOkrazenia') { if (k.okrazenie) { if (km > 0) k.okrazenie.promien = km; else delete k.okrazenie.promien; } return false; }
    else if (p === 'promienReflektora') { k.reflektor = km > 1 ? km : true; return false; }
    else if (v) k[p] = v;
    else delete k[p];
    return true;
  }
  /** Dźwięk sceny: muzyka od tej sceny, efekt, odgłosy tła, lektor. */
  const probaPrzycisk = (co, nazwa) => `<button type="button" class="ke-sluchaj" data-akcja="proba" data-co="${co}" title="Posłuchaj: ${nazwa}" aria-label="Posłuchaj: ${nazwa}">${ik(probaGra === co ? 'stop' : 'graj')}</button>`;
  function polaDzwieku(k, i) {
    const opcje = (l, w) => l.map(x => `<option value="${esc(x.id)}"${x.id === w ? ' selected' : ''}>${esc(x.nazwa)}</option>`).join('');
    const pliki = (l, w) => `${l.map(p => `<option value="${esc(p)}"${p === w ? ' selected' : ''}>${esc(p.split('/').pop())}</option>`).join('')}${typeof w === 'string' && w.includes('/') && !l.includes(w) ? `<option selected value="${esc(w)}">${esc(w)} (brak pliku)</option>` : ''}`;
    const mowiony = !['film', 'nagranie', 'kamera', 'czekaj', 'wyczysc', 'rok'].includes(k.typ);
    return grupa('Efekty dźwiękowe', `
      <div class="ke-z-proba"><label>Dźwięk na początku sceny <select data-k="efekt"><option value="">bez dźwięku</option>${opcje(EFEKTY, k.efekt)}</select></label>${k.efekt ? probaPrzycisk('efekt', 'efekt') : ''}</div>
      <div class="ke-z-proba"><label>Odgłosy w tle <select data-k="odglosy"><option value="">bez zmiany</option><option value="koniec"${k.odglosy === false ? ' selected' : ''}>koniec odgłosów</option>${opcje(ODGLOSY, k.odglosy)}</select></label>${k.odglosy ? probaPrzycisk('odglosy', 'odgłosy') : ''}</div>
      ${k.odglosy ? `<label class="ke-check"><input type="checkbox" data-k="odglosyDalej"${k.odglosyDalej ? ' checked' : ''}> graj także w następnych scenach (do „koniec odgłosów”)</label>` : ''}`)
      + (mowiony ? grupa('Lektor', `<label>Tekst dla lektora <textarea data-k="lektorTekst" rows="3" placeholder="${esc(tekstDomyslnyLektora(k, i) || (k.typ === 'porownanie' ? k.tytul ?? '' : '') || 'to samo co w dymku')}">${esc(k.lektorTekst ?? '')}</textarea></label>
        <div class="ke-z-proba"><label>Głos <select data-k="lektor"><option value="">głos przeglądarki</option>${pliki(plikiLektora, k.lektor)}</select></label>${probaPrzycisk('lektor', 'lektor')}</div>
        <p class="wyciszony">Własny głos: wrzuć plik MP3 do folderu ${esc(FOLDER_LEKTORA)} – pojawi się na liście.</p>`) : '')
      + grupa('Muzyka od tej sceny', kartyMuzyki('krok', k.muzyka === undefined ? '' : k.muzyka === false ? 'cisza' : k.muzyka, [['', 'bez zmiany', 'gra to, co w poprzedniej scenie'], ['glowna', 'muzyka główna', nazwaMuzyki(dane.muzyka)], ['cisza', 'cisza', 'muzyka milknie']]));
  }
  /** Napisy nagrania jako tekst: jeden wiersz = sekunda i zdanie. */
  const napisyTekst = k => napisyNagrania(k).map(n => `${String(n.od).replace('.', ',')} ${n.tekst}`).join('\n');
  const napisyZTekstu = t => t.split('\n').map(w => /^\s*(\d+(?:[.,]\d+)?)\s+(.+?)\s*$/.exec(w)).filter(Boolean).map(m => ({ od: +m[1].replace(',', '.'), tekst: m[2] }));

  // ---------- wybieranie wyglądu: kolor, symbol, rodzaj strzałki ----------
  const KOLORY = [['#ff1744', 'czerwony'], ['#ff9100', 'pomarańczowy'], ['#ffd740', 'żółty'], ['#00c853', 'zielony'], ['#26c6da', 'turkusowy'], ['#2979ff', 'niebieski'], ['#7c4dff', 'fioletowy'], ['#ff4fa3', 'różowy'], ['#a1887f', 'brązowy'], ['#eceff1', 'biały']];
  /** atr – atrybuty pola (data-k…); te same przy polu koloru i przy gotowych kolorach. */
  function poleKoloru(atr, v, domyslny, etykieta = 'Kolor') {
    const w = /^#[0-9a-f]{6}$/i.test(v ?? '') ? v.toLowerCase() : domyslny;
    return `<div class="ke-pole"><span>${etykieta}</span><div class="ke-kolory">${KOLORY.map(([c, n]) => `<button type="button" class="ke-wybor ke-barwa${c === w ? ' aktywny' : ''}" ${atr} value="${c}" style="--k:${c}" title="${n}" aria-label="${n}" aria-pressed="${c === w}"></button>`).join('')}
      <label title="Dowolny kolor"><input type="color" ${atr} value="${esc(w)}" aria-label="Dowolny kolor"></label></div></div>`;
  }
  function siatkaRuchow(atr, wybrany_, pusta, rodzajPustego = '') {
    const p = (id, nazwa, opis, rys) => `<button type="button" class="ke-wybor ke-ruch${(wybrany_ ?? '') === id ? ' aktywny' : ''}" ${atr} value="${esc(id)}" title="${esc(opis ?? '')}" aria-pressed="${(wybrany_ ?? '') === id}">${svgRodzaju(rys, 66, 20, 2.6)}<span>${esc(nazwa)}</span></button>`;
    return `<div class="ke-ruchy">${p('', pusta, '', rodzajPustego)}${rodzajeRuchu().map(([id, r]) => p(id, r.nazwa ?? id, r.opis, id)).join('')}</div>`;
  }
  function siatkaSymboli(atr, wybrany_, pusta, kolor) {
    const kat = window.MojaMapaSymbole ?? {}, sym = Object.entries(kat.symbole ?? {});
    const p = (id, nazwa, opis) => `<button type="button" class="ke-wybor ke-symbol${(wybrany_ ?? '') === id ? ' aktywny' : ''}" ${atr} value="${esc(id)}" title="${esc(nazwa)}${opis ? ` – ${esc(opis)}` : ''}" aria-label="${esc(nazwa)}" aria-pressed="${(wybrany_ ?? '') === id}">${svgSymbolu(id, null, 26)}</button>`;
    const grupy = [...(kat.grupy ?? []).map(g => [g.nazwa, sym.filter(([, s]) => s.grupa === g.id)]), ['Inne', sym.filter(([, s]) => !(kat.grupy ?? []).some(g => g.id === s.grupa))]].filter(([, l]) => l.length);
    return `<label class="ke-filtr">${ik('szukaj')}<input type="search" data-filtr-symboli placeholder="Szukaj symbolu, np. czołg" aria-label="Szukaj symbolu"></label>
      <div class="ke-symbole" style="color:${esc(kolor)}"><div class="ke-symbole-grupa">${p('', pusta)}</div>${grupy.map(([n, l]) => `<div class="ke-kafle-grupa">${esc(n)}</div><div class="ke-symbole-grupa">${l.map(([id, s]) => p(id, s.nazwa ?? id, s.opis)).join('')}</div>`).join('')}</div>`;
  }
  const nazwaSymbolu = id => window.MojaMapaSymbole?.symbole?.[id]?.nazwa ?? (id || 'kółko');
  const nazwaRuchu = id => window.MojaMapaRuchy?.rodzaje?.[id]?.nazwa ?? (id || 'zwykła strzałka');

  // ---------- punkt albo strzałka na mapie historycznej ----------
  const naMape = utworzNaMape({ L, daneMapy, kopie: kopieMapy, korzen, obiektyRoku, ustawStan });
  const stanNaMapie = new Map();                      // id|lata → rok na mapie albo null
  let dodanyRok = null;                               // ostatni rok mapy, do którego coś dopisano
  const zakresLat = (o, i) => lataObiektu(o, rokKroku(i) ?? rok());
  function trescNaMape(o, r) {
    const co = o.typ === 'znacznik' ? 'Ten punkt' : 'Ta strzałka';
    return r != null ? `<p><b class="ke-pub-ok">${ik('sprawdz')}Jest na mapie historycznej, rok ${r}</b></p><p class="wyciszony">Zmiany zrobione tutaj dotyczą tylko kroniki.</p>`
      : `<p>${co} jest na razie tylko w kronice.</p><button type="button" class="przycisk glowny" data-akcja="naMape">${ik('plus')}Dodaj do mapy historycznej</button>`;
  }
  async function odswiezNaMape() {
    const el = prawy.querySelector('.ke-na-mape'), i = wybrany, o = wlasny(dane?.kroki[i]?.id);
    if (!el || !o) return;
    const lata = zakresLat(o, i), kl = `${o.id}|${lata}`;
    if (!stanNaMapie.has(kl)) stanNaMapie.set(kl, await naMape.rokNaMapie(o.id, lata).catch(() => null));
    if (el.isConnected) el.innerHTML = trescNaMape(o, stanNaMapie.get(kl));
  }
  async function dodajNaMape(i) {
    const o = wlasny(dane.kroki[i]?.id);
    if (!o) return;
    if (!String(o.nazwa ?? '').trim()) { ustawStan('Najpierw wpisz nazwę punktu.', 'blad'); fokusPola('[data-pole="nazwa"]'); return; }
    const r = await naMape.dodaj(o, zakresLat(o, i));
    if (r == null) return;
    dodanyRok = r;
    stanNaMapie.clear();
    obiekty.delete(r);
    if (!panel.hidden && dane) rysuj();
  }
  /** Własny punkt albo strzałka: obiekt zapisany w kronice i scena, która go pokazuje. */
  function nowyWlasny(typ, gdzie) {
    const zajete = new Set((dane.wlasne ?? []).map(o => o.id));
    let id = `k-${Date.now().toString(36)}`;
    while (zajete.has(id)) id += 'x';
    const o = typ === 'znacznik' ? { id, typ, nazwa: 'Nowy punkt', lat: gdzie[0], lng: gdzie[1], kolor: '#ffd740' } : { id, typ, nazwa: 'Nowa strzałka', pkt: gdzie, kolor: '#ff1744', rodzajRuchu: 'natarcie', grubosc: 4 };
    dane.wlasne = [...(dane.wlasne ?? []), o];
    zakladkaKroku = 'tresc';
    wstaw({ typ: 'obiekt', id });
    fokusPola('[data-k="wlasny"][data-pole="nazwa"]', true);
    ustawStan(`Kronika: ${typ === 'znacznik' ? 'nowy punkt' : 'nowa strzałka'} – wpisz nazwę i opis w oknie po prawej.`);
  }

  // ---------- zakładki okna sceny ----------
  function zakladkiKroku(k, i) {
    const r = rodzajKroku(k), w = [];
    const dodaj = (id, nazwa, html) => { if (html.trim()) w.push({ id, nazwa, html }); };
    if (r === 'obiekt') zakladkiObiektu(k, i, dodaj);
    else if (r === 'napis') {
      dodaj('tresc', 'Treść', grupa('Dymek', `${pole(k, 'tytul', 'Tytuł', { ph: 'np. Moskwa' })}${pole(k, 'tekst', 'Tekst', { typ: 'textarea', ph: 'krótki tekst w dymku', wiersze: 7 })}${poleLicznika(k, i)}`));
      dodaj('wyglad', 'Wygląd', grupa('Kolor i symbol', `${poleKoloru('data-k="kolor"', k.kolor, '#efc686', 'Kolor paska i symbolu')}
        ${rozwin('symbol', 'Symbol na mapie', siatkaSymboli('data-k="symbol"', k.symbol, 'bez symbolu (sam dymek)', k.kolor || '#efc686'), esc(k.symbol ? nazwaSymbolu(k.symbol) : 'sam dymek'))}
        ${k.symbol ? `${pole(k, 'rozmiar', 'Wielkość symbolu', { typ: 'number', ph: '1', krok: 0.1, min: 0.5, max: 2 })}<p class="wyciszony">Symbol zostaje na mapie do końca roku kroniki albo do sceny „Wyczyść mapę”.</p>` : ''}`) + polaPortretu(k) + polaEfektow(k, i));
      dodaj('kamera', 'Miejsce i czas', grupa('Czas sceny', pole(k, 'czas', 'Czas (s)', { typ: 'number', ph: dane.czasAuto ? 'auto' : '5', krok: 0.5, min: 0.5 }) + poleLicznika(k, i))
        + grupa('Miejsce na mapie', `<button type="button" class="przycisk" data-akcja="gdzieNaNowo">${ik('punkt')}Wskaż miejsce na mapie</button>${punktPola(k, 'gdzie', 'Współrzędne')}`, { opis: 'Miejsce można też przeciągnąć myszką na mapie.' }) + polaCzasu(k, i));
    } else {
      dodaj('tresc', ['kamera', 'trasa', 'czekaj', 'rok', 'wyczysc'].includes(r) ? 'Ustawienia' : 'Treść', grupa('', trescKroku(k, i, r)));
      dodaj('kamera', 'Data i efekty', polaCzasu(k, i) + polaEfektow(k, i));
    }
    dodaj('dzwiek', 'Dźwięk', polaDzwieku(k, i));
    dodaj('wiecej', 'Więcej', polaWiecej(k, i));
    return w;
  }
  function zakladkiObiektu(k, i, dodaj) {
    const o = obiektKroku(k, i), moj = !!wlasny(k.id), ruch = o?.typ === 'ruch' || o?.typ === 'deportacja', wl = (n, etykieta, ph = '', wiersze = 0) => {
      const a = `data-k="wlasny" data-pole="${n}" placeholder="${esc(ph)}"`;
      return `<label>${etykieta} ${wiersze ? `<textarea ${a} rows="${wiersze}">${esc(o[n] ?? '')}</textarea>` : `<input ${a} value="${esc(o[n] ?? '')}">`}</label>`;
    };
    const wlLiczba = (n, etykieta, o2 = {}) => `<label>${etykieta} <input type="number" data-k="wlasny" data-pole="${n}" value="${esc(o[n] ?? '')}" placeholder="${o2.ph ?? ''}" step="${o2.krok ?? 0.1}"${o2.min != null ? ` min="${o2.min}"` : ''}${o2.max != null ? ` max="${o2.max}"` : ''}></label>`;
    const karta = o ? '' : `<p class="komunikat ${obiektyZRoku(rokKroku(i)) ? 'blad' : ''}">${obiektyZRoku(rokKroku(i)) ? `Nie ma obiektu „${esc(k.id)}” w roku ${rokKroku(i) ?? '?'}.` : 'Wczytywanie obiektu…'}</p>`;
    const dymek = grupa('Dymek w kronice', `
        <label class="ke-check"><input type="checkbox" data-k="dymek"${k.dymek === false ? '' : ' checked'}> pokaż dymek w tej scenie</label>
        ${pole(k, 'tytul', 'Tytuł', { ph: o?.nazwa ?? '' })}
        <div class="pk-wiersz">${pole(k, 'data', 'Data', { ph: String(o?.data ?? '').replace(/\s*\(.*\)\s*$/, '') || 'z obiektu' })}
          <label class="ke-check"><input type="checkbox" data-k="bezDaty"${k.data === false ? ' checked' : ''}> bez daty</label></div>
        ${pole(k, 'tekst', 'Tekst', { typ: 'textarea', ph: o ? krotkiOpis(o.opis) || 'pierwsze zdania opisu' : '', wiersze: 6 })}
        ${k.podziel?.length ? '' : poleLicznika(k, i)}`, { opis: 'Puste pole = tekst z opisu.' });
    dodaj('tresc', 'Treść', moj ? `${karta}
        ${FOLDERY_PUBLIKACJI[klucz] ? `<div class="ke-na-mape">${trescNaMape(o, stanNaMapie.get(`${o.id}|${zakresLat(o, i)}`) ?? null)}</div>` : ''}
        ${grupa(o.typ === 'znacznik' ? 'Punkt' : 'Strzałka', `${wl('nazwa', 'Nazwa')}${wl('data', 'Data', 'np. 2 października 1939 r.')}
          ${wl('opis', 'Opis <span class="wyciszony">(pusty wiersz = nowy akapit)</span>', 'co się tu wydarzyło', 9)}
          ${wl('opisZrodla', 'Źródła <span class="wyciszony">(link: [tytuł](adres))</span>', 'bez źródeł', 3)}
          ${wl('opisUwagi', 'Rozbieżności między źródłami', 'brak', 2)}`)}${dymek}`
      : `${karta}${dymek}${o ? rozwin('opisSceny', 'Pełny opis tylko dla tej sceny', `${pole(k, 'opis', 'Pełny opis (karta po kliknięciu)', { typ: 'textarea', ph: 'puste = opis obiektu z mapy', wiersze: 7 })}${pole(k, 'opisZrodla', 'Źródła – link: [tytuł](adres)', { typ: 'textarea', ph: 'bez źródeł', wiersze: 3 })}${pole(k, 'opisUwagi', 'Rozbieżności', { typ: 'textarea', ph: 'brak', wiersze: 2 })}`, k.opis ? 'własny' : 'z mapy') : ''}`);
    const rodzajMapy = `jak na mapie (${nazwaRuchu(o?.rodzajRuchu)})`;
    dodaj('wyglad', 'Wygląd', `${moj ? grupa('Kolor i kształt', `${poleKoloru('data-k="wlasny" data-pole="kolor"', o.kolor, '#ffd740')}
          ${o.typ === 'znacznik' ? `${wlLiczba('rozmiar', 'Wielkość', { ph: '1', min: 0.5, max: 4 })}${rozwin('symbol', 'Symbol', siatkaSymboli('data-k="wlasny" data-pole="symbol"', o.symbol, 'kółko', o.kolor || '#ffd740'), esc(nazwaSymbolu(o.symbol)))}`
    : `${wlLiczba('grubosc', 'Grubość', { ph: '4', krok: 1, min: 1, max: 14 })}${o.typ === 'ruch' ? rozwin('symbol', 'Rodzaj strzałki', siatkaRuchow('data-k="wlasny" data-pole="rodzajRuchu"', o.rodzajRuchu, 'zwykła strzałka'), esc(nazwaRuchu(o.rodzajRuchu))) : ''}`}`)
      + grupa(o.typ === 'znacznik' ? 'Miejsce' : 'Trasa', o.typ === 'znacznik' ? `<div class="pk-wiersz">${wlLiczba('lat', 'Szerokość', { krok: 0.01 })}${wlLiczba('lng', 'Długość', { krok: 0.01 })}</div>` : `<button type="button" class="przycisk" data-akcja="trasaNaNowo">${ik('olowek')}Narysuj trasę od nowa</button>`, { opis: o.typ === 'znacznik' ? 'Najwygodniej przeciągnąć znak punktu na mapie.' : `Trasa ma ${o.pkt.length} punkty – przeciągaj numery na mapie.` })
      : o?.typ === 'ruch' ? grupa('Wygląd strzałki', rozwin('symbol', 'Rodzaj strzałki', siatkaRuchow('data-k="rodzajRuchu"', k.rodzajRuchu, rodzajMapy, o.rodzajRuchu ?? ''), esc(k.rodzajRuchu ? nazwaRuchu(k.rodzajRuchu) : 'jak na mapie')), { opis: 'Tylko w kronice – mapa się nie zmienia.' })
        : o?.typ === 'obszar' || !o ? grupa('Obszar', pole(k, 'krycie', 'Krycie wypełnienia (0–1)', { typ: 'number', ph: '0.32', krok: 0.05, min: 0, max: 1 }) + `<label class="ke-check"><input type="checkbox" data-k="zaStrzalka"${k.zaStrzalka ? ' checked' : ''}> koloruj razem ze strzałką tej sceny</label>`)
          : grupa('Symbol', `<p class="wyciszony">Symbol i kolor tego punktu są z mapy. Zmienisz je w „Edytorze” mapy.</p>`)}
      ${ruch ? polaOdcinka(k, o) + polaPodzialu(k, o, i) : ''}${polaPortretu(k)}${polaEfektow(k, i)}`);
    dodaj('kamera', 'Kamera i czas', `${grupa('Czas sceny', `<div class="pk-wiersz">${pole(k, 'czas', 'Czas sceny (s)', { typ: 'number', ph: dane.czasAuto ? 'auto' : '6', krok: 0.5, min: 0.5 })}
          ${!o || ruch ? pole(k, 'rysowanie', 'Rysowanie strzałki (s)', { typ: 'number', ph: '2.6', krok: 0.1, min: 0.3 }) : ''}</div>${k.podziel?.length ? '' : poleLicznika(k, i)}`)}
        ${grupa('Kamera', `<label>Ruch kamery <select data-k="kamera">${KAMERA_OBIEKTU.filter(([v]) => v !== 'sledz' || !o || ruch).map(([v, n]) => `<option value="${v}"${String(k.kamera ?? '') === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
          <div class="pk-wiersz">${pole(k, 'zoom', 'Przybliżenie', { typ: 'number', ph: k.kamera === 'sledz' ? 'obecne' : 'najwyżej 6', krok: 0.1, min: 2, max: 12 })}
            ${pole(k, 'lot', 'Czas przelotu (s)', { typ: 'number', ph: k.kamera === 'sledz' ? '1.4' : '1.8', krok: 0.1, min: 0 })}</div>
          <button type="button" class="przycisk" data-akcja="zoomZWidoku">${ik('aparat')}Weź przybliżenie z mapy (${zaokr(mapa.getZoom(), 1)})</button>`)}
        ${polaCzasu(k, i)}`);
  }
  /** Pola pozostałych rodzajów scen (kamera, plansza, zdjęcie, pytanie…). */
  function trescKroku(k, i, r) {
    let tresc = '';
    if (r === 'kamera') {
      tresc = `${punktPola(k, 'srodek', 'Środek widoku <span class="wyciszony">(albo przeciągnij znak kamery na mapie)</span>')}
        <div class="pk-wiersz">
          ${pole(k, 'zoom', 'Przybliżenie', { typ: 'number', krok: 0.1, min: 2, max: 12 })}
          ${pole(k, 'lot', 'Czas przelotu (s)', { typ: 'number', ph: '2.5', krok: 0.1, min: 0 })}
        </div>
        <p class="wyciszony">Czas przelotu 0 = kamera od razu na miejscu.</p>
        <div class="punkt-przyciski">
          <button type="button" class="przycisk maly" data-akcja="zWidoku">${ik('aparat')}Ustaw z obecnego widoku</button>
          <button type="button" class="przycisk maly" data-akcja="pokazWidok">${ik('oko')}Pokaż ten widok</button>
        </div>`;
    } else if (r === 'trasa') {
      tresc = `<p class="wyciszony">Trasa: ${k.trasa.length} punkty – przeciągaj je na mapie.</p>
        <div class="pk-wiersz">
          ${pole(k, 'zoomOd', 'Przybliżenie na starcie', { typ: 'number', ph: 'obecne', krok: 0.1, min: 2, max: 12 })}
          ${pole(k, 'zoom', 'Przybliżenie na końcu', { typ: 'number', ph: 'bez zmiany', krok: 0.1, min: 2, max: 12 })}
        </div>
        <div class="pk-wiersz">
          ${pole(k, 'lot', 'Czas przelotu (s)', { typ: 'number', ph: '6', krok: 0.5, min: 0.5 })}
          ${pole(k, 'dolot', 'Dojazd do startu (s)', { typ: 'number', ph: '1.2', krok: 0.1, min: 0 })}
        </div>
        <div class="punkt-przyciski">
          <button type="button" class="przycisk maly" data-akcja="trasaNaNowo">${ik('olowek')}Narysuj trasę od nowa</button>
          <button type="button" class="przycisk maly" data-akcja="zoomyZWidoku">${ik('aparat')}Oba przybliżenia z widoku</button>
        </div>`;
    } else if (r === 'plansza') {
      tresc = `<label>Wygląd planszy <select data-k="styl">${STYLE_PLANSZ.map(s => `<option value="${s.id}"${(k.styl ?? '') === s.id ? ' selected' : ''}>${esc(s.nazwa)}</option>`).join('')}</select></label>
        ${polaPlanszy(k)}
        ${poleLicznika(k, i)}
        ${pole(k, 'czas', 'Czas (s)', { typ: 'number', ph: dane.czasAuto ? 'auto' : '5', krok: 0.5, min: 0.5 })}`;
    } else if (r === 'zdjecie') {
      tresc = polaZdjecia(k, i);
    } else if (r === 'film') {
      const pasujace = plikiMedia.filter(p => PLIKI_FILMOW.test(p));
      const adres = podglad(k.plik);
      tresc = `<label>Plik <select data-k="plik"><option value="">— wybierz film —</option>
          ${pasujace.map(p => `<option value="${esc(p)}"${p === k.plik ? ' selected' : ''}>${esc(p.split('/').pop())}</option>`).join('')}
          ${k.plik && !pasujace.includes(k.plik) ? `<option selected value="${esc(k.plik)}">${esc(k.plik)} (brak pliku)</option>` : ''}</select></label>
        ${adres && adres !== 'brak' ? `<video class="ke-podglad" src="${esc(adres)}" controls muted preload="metadata"></video>` : ''}
        <p class="wyciszony ke-rada-muzyki">Wrzuć film (MP4 albo WebM, najlepiej krótki – do 1 min) do folderu ${esc(FOLDER_MEDIA)} – pojawi się na liście.</p>
        ${pole(k, 'tytul', 'Tytuł', { ph: 'np. Ostrzał Westerplatte' })}
        ${pole(k, 'podpis', 'Podpis', { typ: 'textarea', ph: 'co widać, kiedy i gdzie', wiersze: 2 })}
        ${pole(k, 'zrodlo', 'Źródło (autor, archiwum, licencja)', { ph: 'np. Narodowe Archiwum Cyfrowe, domena publiczna' })}
        <div class="pk-wiersz">
          <label>Pokaż <select data-k="pokaz"><option value=""${k.pokaz !== 'mapa' ? ' selected' : ''}>dużo – plansza na środku</option><option value="mapa"${k.pokaz === 'mapa' ? ' selected' : ''}>przy miejscu na mapie</option></select></label>
          ${pole(k, 'czas', 'Czas (s, puste = cały film)', { typ: 'number', ph: 'cały film', krok: 0.5, min: 0.5 })}
        </div>
        <div class="pk-wiersz">
          ${pole(k, 'od', 'Od sekundy', { typ: 'number', ph: '0', krok: 0.5, min: 0 })}
          ${pole(k, 'do', 'Do sekundy', { typ: 'number', ph: 'do końca', krok: 0.5, min: 0 })}
        </div>
        <label class="ke-check"><input type="checkbox" data-k="dzwiek"${k.dzwiek === false ? '' : ' checked'}> dźwięk filmu (muzyka kroniki na ten czas cichnie)</label>
        ${k.pokaz === 'mapa' ? `${punktPola(k, 'gdzie', 'Miejsce <span class="wyciszony">(albo przeciągnij znak na mapie)</span>')}
          <button type="button" class="link" data-akcja="gdzieNaNowo">${ik('punkt')}Wskaż miejsce na mapie</button>` : ''}`;
    } else if (r === 'nagranie') {
      const adres = podglad(k.plik), zdjecia = plikiMedia.filter(p => PLIKI_ZDJEC.test(p));
      tresc = `<label>Plik nagrania <select data-k="plik"><option value="">— wybierz nagranie —</option>
          ${plikiNagran.map(p => `<option value="${esc(p)}"${p === k.plik ? ' selected' : ''}>${esc(p.split('/').pop())}</option>`).join('')}
          ${k.plik && !plikiNagran.includes(k.plik) ? `<option selected value="${esc(k.plik)}">${esc(k.plik)} (brak pliku)</option>` : ''}</select></label>
        ${adres && adres !== 'brak' ? `<audio class="ke-podglad" src="${esc(adres)}" controls preload="metadata"></audio>` : ''}
        <p class="wyciszony ke-rada-muzyki">Wrzuć nagranie (MP3, WAV, OGG albo M4A) do folderu ${esc(FOLDER_NAGRAN)} – pojawi się na liście.</p>
        ${pole(k, 'tytul', 'Tytuł', { ph: 'np. Neville Chamberlain, 3 września 1939 r.' })}
        ${pole(k, 'podpis', 'Podpis', { typ: 'textarea', ph: 'kto, kiedy i do kogo mówi', wiersze: 2 })}
        ${pole(k, 'zrodlo', 'Źródło (archiwum, licencja)', { ph: 'np. Wikimedia Commons, domena publiczna' })}
        <div class="pk-wiersz">
          ${pole(k, 'od', 'Od sekundy', { typ: 'number', ph: '0', krok: 0.1, min: 0 })}
          ${pole(k, 'do', 'Do sekundy', { typ: 'number', ph: 'do końca', krok: 0.1, min: 0 })}
        </div>
        <label>Napisy (jeden wiersz = sekunda i zdanie) <textarea data-k="napisy" rows="5" placeholder="0 Pierwsze zdanie po polsku&#10;6,5 Drugie zdanie">${esc(napisyTekst(k))}</textarea></label>
        <label>Zdjęcie nad nagraniem <select data-k="obraz"><option value="">bez zdjęcia (fala dźwięku)</option>
          ${zdjecia.map(p => `<option value="${esc(p)}"${p === k.obraz ? ' selected' : ''}>${esc(p.split('/').pop())}</option>`).join('')}
          ${k.obraz && !zdjecia.includes(k.obraz) ? `<option selected value="${esc(k.obraz)}">${esc(k.obraz)} (brak pliku)</option>` : ''}</select></label>`;
    } else if (r === 'linia') {
      tresc = polaLinii(k, i);
    } else if (r === 'przedpo' || r === 'tymczasem') {
      tresc = polaDwochStron(k, i);
    } else if (r === 'porownanie') {
      tresc = polaPorownania(k);
    } else if (TYPY_NAUKI.includes(r)) {
      if (r === 'quiz') wczytajQuizy();
      tresc = polaNauki(k, { quizy });
    } else if (r === 'czekaj') {
      tresc = pole(k, 'czas', 'Czas pauzy (s)', { typ: 'number', ph: '2', krok: 0.5, min: 0.5 });
    } else if (r === 'rok') {
      tresc = `<div class="pk-wiersz">${pole(k, 'rok', 'Rok obiektów', { typ: 'number', krok: 1 })}${pole(k, 'tlo', 'Tło mapy (rok)', { typ: 'number', krok: 1, ph: 'ten sam' })}</div>
        <p class="wyciszony">Zmiana roku czyści też wszystko, co kronika narysowała wcześniej. „Tło mapy” – granice państw z innego roku (np. z roku przed wydarzeniami).</p>`;
    } else if (r === 'wyczysc') {
      tresc = `<p class="wyciszony">Ta scena usuwa z mapy strzałki, punkty, obszary i dymki narysowane wcześniej przez kronikę.</p>
        <label class="ke-check"><input type="checkbox" data-k="zostawObszary"${k.zostawObszary ? ' checked' : ''}> zostaw obszary (np. zajęte ziemie, gdy tło mapy jest z wcześniejszego roku)</label>`;
    }
    return tresc;
  }

  // ---------- zdjęcia (etap 15) ----------
  let nrZdjecia = 0;              // wybrane zdjęcie galerii w otwartym kroku (0 = pierwsze)
  let nrZdjeciaKrok = null;       // krok, którego dotyczy numer
  const wybraneZdjecie = k => { if (nrZdjeciaKrok !== k || nrZdjecia > (k.galeria?.length ?? 0)) { nrZdjeciaKrok = k; nrZdjecia = 0; } return nrZdjecia ? k.galeria[nrZdjecia - 1] : k; };
  let commons = null;             // otwarte szukanie: { k, cel: 'plik' | 'portret', fraza, wyniki, dalej, stan, blad }
  const listaZdjec = wybrany_ => { const z = plikiMedia.filter(p => PLIKI_ZDJEC.test(p)); return `${z.map(p => `<option value="${esc(p)}"${p === wybrany_ ? ' selected' : ''}>${esc(p.split('/').pop())}</option>`).join('')}${wybrany_ && !z.includes(wybrany_) ? `<option selected value="${esc(wybrany_)}">${esc(wybrany_)} (brak pliku)</option>` : ''}`; };
  const efektZdjecia = z => (prostokat(z) ? 'dokument' : z.zblizenie ? 'zblizenie' : z.ruch === false ? 'stoi' : '');
  function polaZdjecia(k, i) {
    const z = wybraneZdjecie(k), adres = podglad(z.plik), ile = (k.galeria?.length ?? 0) + 1, efekt = efektZdjecia(z), cel = najazd(z), p = prostokat(z);
    const nakladka = efekt === 'dokument' ? `<i class="ke-ramka" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%"></i>` : efekt === 'zblizenie' ? `<i class="ke-cel" style="left:${cel.x}%;top:${cel.y}%"></i>` : '';
    return `<div class="ke-galeria" role="group" aria-label="Zdjęcia w tej scenie">${Array.from({ length: ile }, (_, n) => `<button type="button" class="przycisk maly${n === nrZdjecia ? ' aktywny' : ''}" data-akcja="zdjecieNr" data-n="${n}" aria-pressed="${n === nrZdjecia}">${ile > 1 ? n + 1 : 'Zdjęcie'}</button>`).join('')}
        <button type="button" class="przycisk maly" data-akcja="zdjecieDodaj" title="Kolejne zdjęcie w tej samej scenie (galeria)">${ik('plus')}zdjęcie</button>
        ${ile > 1 ? `<button type="button" class="przycisk maly" data-akcja="zdjecieWczesniej"${nrZdjecia ? '' : ' disabled'} title="Przesuń wcześniej">←</button><button type="button" class="przycisk maly" data-akcja="zdjeciePozniej"${nrZdjecia < ile - 1 ? '' : ' disabled'} title="Przesuń później">→</button><button type="button" class="przycisk maly" data-akcja="zdjecieUsun" title="Usuń to zdjęcie z galerii">✕</button>` : ''}</div>
      <label>Plik <select data-k="plik"><option value="">— wybierz zdjęcie —</option>${listaZdjec(z.plik)}</select></label>
      <button type="button" class="przycisk maly" data-akcja="commons" data-cel="plik">${ik('szukaj')}Szukaj w Wikimedia Commons</button>
      ${oknoCommons(k, 'plik')}
      ${adres && adres !== 'brak' ? `<div class="ke-obraz" data-tryb="${efekt}"><img class="ke-podglad" src="${esc(adres)}" alt="" draggable="false">${nakladka}</div>` : ''}
      ${efekt === 'zblizenie' ? '<p class="wyciszony ke-rada-muzyki">Kliknij na zdjęciu miejsce, na które najedzie kamera.</p>' : efekt === 'dokument' ? '<p class="wyciszony ke-rada-muzyki">Przeciągnij myszką po skanie, żeby zaznaczyć zdanie.</p>' : ''}
      <label>Ruch zdjęcia <select data-k="efektZdjecia">${[['', 'powolne przybliżanie'], ['stoi', 'bez ruchu'], ['zblizenie', 'zbliżenie na wybrane miejsce'], ['dokument', 'dokument z podświetlonym zdaniem']].map(([v, n]) => `<option value="${v}"${v === efekt ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      ${efekt === 'zblizenie' ? `<label>Powiększenie <input type="number" data-k="skala" step="0.1" min="1" max="6" value="${esc(z.zblizenie.skala ?? 2)}"></label>` : ''}
      ${efekt === 'dokument' ? pole(z, 'cytat', 'Zdanie z dokumentu (albo tłumaczenie)', { typ: 'textarea', ph: 'pojawi się pod skanem', wiersze: 2 }) : ''}
      <p class="wyciszony ke-rada-muzyki">Własne zdjęcia (JPG, PNG albo WebP) wrzucaj do folderu ${esc(FOLDER_MEDIA)} – pojawią się na liście.</p>
      ${pole(z, 'tytul', 'Tytuł', { ph: 'np. Żołnierze na Westerplatte' })}
      ${pole(z, 'podpis', 'Podpis', { typ: 'textarea', ph: 'co widać, kiedy i gdzie', wiersze: 2 })}
      ${poleLicznika(k, i)}
      ${pole(z, 'zrodlo', 'Źródło (autor, archiwum, licencja)', { ph: 'np. Narodowe Archiwum Cyfrowe, domena publiczna' })}
      ${pole(z, 'link', 'Strona zdjęcia w internecie', { ph: 'https://… (może zostać puste)' })}
      <div class="pk-wiersz">
        <label>Pokaż <select data-k="pokaz"><option value=""${k.pokaz !== 'mapa' ? ' selected' : ''}>dużo – plansza na środku</option><option value="mapa"${k.pokaz === 'mapa' ? ' selected' : ''}>przy miejscu na mapie</option></select></label>
        ${pole(k, 'czas', ile > 1 ? 'Czas jednego zdjęcia (s)' : 'Czas (s)', { typ: 'number', ph: dane.czasAuto ? 'auto' : '7', krok: 0.5, min: 0.5 })}
      </div>
      ${k.pokaz === 'mapa' ? `${punktPola(k, 'gdzie', 'Miejsce <span class="wyciszony">(albo przeciągnij znak na mapie)</span>')}
        <button type="button" class="link" data-akcja="gdzieNaNowo">${ik('punkt')}Wskaż miejsce na mapie</button>` : ''}`;
  }
  /** Portret w dymku (kroki „obiekt” i „napis”). */
  const polaPortretu = k => grupa('Portret w dymku', `<label>Zdjęcie <select data-k="portret"><option value="">bez portretu</option>${listaZdjec(k.portret)}</select></label>
      <button type="button" class="przycisk" data-akcja="commons" data-cel="portret">${ik('szukaj')}Szukaj w Wikimedia Commons</button>
      ${oknoCommons(k, 'portret')}
      ${k.portret ? `${pole(k, 'portretPodpis', 'Kto to jest', { ph: 'np. gen. Tadeusz Kutrzeba' })}${pole(k, 'portretZrodlo', 'Źródło portretu', { ph: 'autor, archiwum, licencja' })}` : ''}`);
  /** Szukanie w Commons pod polem „Plik”: tylko wolne licencje, autor i licencja wpisują się same. */
  function oknoCommons(k, cel) {
    if (commons?.k !== k || commons.cel !== cel) return '';
    const c = commons;
    return `<div class="ke-commons"><div class="ke-commons-pole"><input type="search" data-commons="fraza" value="${esc(c.fraza)}" placeholder="np. Westerplatte 1939" aria-label="Szukaj zdjęcia w Wikimedia Commons">
        <button type="button" class="przycisk maly" data-akcja="commonsSzukaj"${c.stan ? ' disabled' : ''}>Szukaj</button></div>
      ${c.stan ? `<p class="wyciszony">${esc(c.stan)}</p>` : c.blad ? `<p class="blad-tekst">${esc(c.blad)}</p>` : c.wyniki ? `<p class="wyciszony">${c.wyniki.length ? 'Kliknij zdjęcie, żeby je wstawić.' : 'Nic nie znaleziono – spróbuj innych słów, najlepiej po angielsku.'}${c.pominiete ? ` Pominięto ${c.pominiete} bez wolnej licencji.` : ''}</p>` : '<p class="wyciszony">Tylko zdjęcia z wolną licencją. Szukanie wysyła wpisane słowa do Wikimedia Commons.</p>'}
      ${c.wyniki?.length ? `<div class="ke-commons-wyniki">${c.wyniki.map((w, n) => `<button type="button" data-akcja="commonsWez" data-n="${n}" title="${esc([w.opis, w.data].filter(Boolean).join(' · '))}"${c.stan ? ' disabled' : ''}><img src="${esc(w.mini)}" alt="" loading="lazy"><b>${esc(w.nazwa)}</b><small>${esc(w.autor)} · ${esc(w.licencja)} · ${w.szer}×${w.wys}</small></button>`).join('')}</div>` : ''}
      ${c.dalej != null && !c.stan ? '<button type="button" class="link" data-akcja="commonsDalej">Więcej wyników</button>' : ''}</div>`;
  }
  async function szukajCommons(dalej = false) {
    const c = commons;
    if (!c?.fraza.trim()) return;
    c.stan = 'Szukam…'; c.blad = null;
    rysuj();
    try {
      const w = await szukajZdjec(c.fraza.trim(), dalej ? c.dalej : 0);
      c.wyniki = dalej ? [...(c.wyniki ?? []), ...w.wyniki] : w.wyniki;
      c.pominiete = (dalej ? c.pominiete ?? 0 : 0) + w.pominiete;
      c.dalej = w.dalej;
    } catch (e) { c.blad = `Nie udało się wyszukać: ${e.message}`; }
    c.stan = null;
    if (commons === c) rysuj();
  }
  /** Pobiera wybrane zdjęcie do studio/kroniki/media i wpisuje plik, autora, licencję i stronę. */
  async function wezZCommons(n) {
    const c = commons, w = c?.wyniki?.[n];
    if (!w || c.stan) return;
    const { k } = c, z = c.cel === 'plik' && k.typ === 'zdjecie' ? wybraneZdjecie(k) : k;
    c.stan = 'Pobieram zdjęcie…'; c.blad = null;
    rysuj();
    try {
      const { bajty, rozszerzenie } = await pobierzZdjecie(w);
      const d = await folderZ(korzen(), FOLDER_MEDIA, true), baza = nazwaPliku(w.nazwa).slice(0, 60).replace(/-+$/, '') || 'zdjecie';
      let nazwa = `${baza}.${rozszerzenie}`;
      for (let nr = 2; await d.getFileHandle(nazwa).then(() => true, () => false); nr++) nazwa = `${baza}-${nr}.${rozszerzenie}`;
      const u = await (await d.getFileHandle(nazwa, { create: true })).createWritable();
      try { await u.write(bajty); await u.close(); } catch (e) { await u.abort().catch(() => {}); throw e; }
      const sc = `${FOLDER_MEDIA}/${nazwa}`;
      if (!plikiMedia.includes(sc)) plikiMedia.push(sc);
      if (c.cel === 'portret') Object.assign(k, { portret: sc, portretZrodlo: tekstZrodla(w), portretLink: w.strona });
      else { Object.assign(z, { plik: sc, zrodlo: tekstZrodla(w), link: w.strona }); delete z.zblizenie; delete z.zaznacz; delete z.cytat; }
      if (commons === c) commons = null;
      zatwierdz();
      ustawStan(`Kronika: zdjęcie zapisane jako ${sc}. Dopisz ${c.cel === 'portret' ? 'nazwisko' : 'tytuł i podpis'}.`);
    } catch (e) { c.blad = `Nie udało się pobrać: ${e.message}`; }
    c.stan = null;
    rysuj();
  }
  /** Klikanie i przeciąganie po podglądzie zdjęcia: miejsce zbliżenia albo zaznaczone zdanie. */
  function celowanie(e) {
    const okno = e.target.closest('.ke-obraz'), tryb = okno?.dataset.tryb;
    if (!['zblizenie', 'dokument'].includes(tryb) || e.button !== 0) return;
    const k = dane.kroki[nrKroku(okno)], z = wybraneZdjecie(k), znak = okno.querySelector('i'), r = okno.getBoundingClientRect();
    const proc = ev => [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height].map(v => Math.round(Math.min(1, Math.max(0, v)) * 1000) / 10);
    const start = proc(e);
    e.preventDefault();
    okno.setPointerCapture(e.pointerId);
    const ruch = ev => {
      const [x, y] = proc(ev);
      if (tryb === 'zblizenie') { Object.assign(z.zblizenie, { x, y }); znak.style.cssText = `left:${x}%;top:${y}%`; return; }
      const w = Math.round(Math.abs(x - start[0]) * 10) / 10, h = Math.round(Math.abs(y - start[1]) * 10) / 10;
      if (w < 2 || h < 0.8) return;                       // zwykłe kliknięcie nie kasuje zaznaczenia
      z.zaznacz = { x: Math.min(x, start[0]), y: Math.min(y, start[1]), w, h };
      znak.style.cssText = `left:${z.zaznacz.x}%;top:${z.zaznacz.y}%;width:${w}%;height:${h}%`;
    };
    const koniec = () => { okno.removeEventListener('pointermove', ruch); okno.removeEventListener('pointerup', koniec); okno.removeEventListener('pointercancel', koniec); zatwierdz(); rysuj(); };
    if (tryb === 'zblizenie') ruch(e);
    okno.addEventListener('pointermove', ruch);
    okno.addEventListener('pointerup', koniec);
    okno.addEventListener('pointercancel', koniec);
  }

  /** Odcinek strzałki: tylko część trasy w tej scenie. */
  function polaOdcinka(k, o) {
    const pkt = o.pkt ?? [];
    const od = Array.isArray(k.odcinek) ? +k.odcinek[0] : 0, doP = Array.isArray(k.odcinek) ? +k.odcinek[1] : pkt.length - 1;
    const opcje = (wyb, z, doN) => pkt.map((p, n) => n >= z && n <= doN ? `<option value="${n}"${n === wyb ? ' selected' : ''}>punkt ${n + 1}</option>` : '').join('');
    if (pkt.length < 3) return '';
    return grupa('Odcinek strzałki', `<div class="pk-wiersz">
        <label>Od punktu <select data-k="odcinek" data-i="0">${opcje(od, 0, pkt.length - 2)}</select></label>
        <label>Do punktu <select data-k="odcinek" data-i="1">${opcje(doP, 1, pkt.length - 1)}</select></label>
      </div>
      ${doP < pkt.length - 1 ? `<button type="button" class="przycisk" data-akcja="dalszyOdcinek">${ik('plus')}Dalszy odcinek w nowej scenie</button>` : ''}`, { opis: 'Strzałkę można opowiedzieć w kilku scenach: ta rysuje punkty od–do, a następna dalszy ciąg.' });
  }

  /** Podział strzałki: punkty trasy, w których strzałka się kończy i zaczyna następna; każda część ma swój dymek. */
  function polaPodzialu(k, o, i) {
    const pkt = odcinekTrasy(o, k);
    const przes = Array.isArray(k.odcinek) ? +k.odcinek[0] : 0;           // numer pierwszego punktu odcinka na całej trasie
    if (pkt.length < 3) return '';
    const podziel = new Set((k.podziel ?? []).map(Number));
    const czesci = podzielTrase(pkt, k.podziel);
    return grupa('Podział strzałki', `<div class="ke-punkty">${pkt.slice(1, -1).map((p, n) => `<label class="ke-check"><input type="checkbox" data-k="podziel" data-p="${n + 1}"${podziel.has(n + 1) ? ' checked' : ''}> punkt ${przes + n + 2}
        <span class="wyciszony">(${(+p[0]).toFixed(2)}, ${(+p[1]).toFixed(2)})</span></label>`).join('')}</div>
      ${czesci.length > 1 ? czesci.map((c, n) => {
        const d = k.czesci?.[n] ?? {};
        const w = (pole_, etykieta, opcje = {}) => {
          const v = d[pole_];
          const atr = `data-k="czesci" data-c="${n}" data-pole="${pole_}"`;
          return opcje.typ === 'textarea'
            ? `<label>${etykieta} <textarea ${atr} rows="3" placeholder="${esc(opcje.ph ?? '')}">${esc(v ?? '')}</textarea></label>`
            : `<label>${etykieta} <input type="${opcje.typ ?? 'text'}" ${atr}${opcje.typ === 'number' ? ' step="0.5" min="0.5"' : ''} value="${esc(v ?? '')}" placeholder="${esc(opcje.ph ?? '')}"></label>`;
        };
        return `<div class="ke-czesc"><b>Strzałka ${n + 1} z ${czesci.length}</b> <span class="wyciszony">· punkty ${przes + pkt.indexOf(c[0]) + 1}–${przes + pkt.indexOf(c.at(-1)) + 1}</span>
          ${w('tytul', 'Tytuł w dymku', { ph: `${k.tytul || o.nazwa} (${n + 1}/${czesci.length})` })}
          ${o.typ === 'ruch' ? `<label>Wygląd <select data-k="czesci" data-c="${n}" data-pole="rodzajRuchu">${opcjeRodzaju(d.rodzajRuchu ?? '', 'jak cała strzałka')}</select></label>` : ''}
          <div class="pk-wiersz">${w('data', 'Data', { ph: n ? 'bez daty' : 'z obiektu' })}${w('czas', 'Czas (s)', { typ: 'number', ph: Number(k.czas) > 0 ? String(k.czas) : dane.czasAuto ? 'auto' : '6' })}</div>
          ${w('tekst', 'Tekst w dymku', { typ: 'textarea', ph: n ? 'bez tekstu' : 'z obiektu' })}${poleLicznika(k, i, n)}</div>`;
      }).join('') : ''}`, { klasa: 'ke-podzial', opis: 'Zaznacz punkt trasy (numery widać na mapie), w którym kończy się jedna strzałka i zaczyna następna.' });
  }

  /** Plansza porównania: dane z okna „Potencjał” mapy (rok, dwa państwa, wskaźniki) albo wpisane ręcznie. */
  function polaPorownania(k) {
    const reczne = k.zrodlo === 'reczne', ile = Math.min(MAKS_STRON, Math.max(2, (reczne ? k.strony : k.panstwa)?.length ?? 2));
    const usun = i => `<button type="button" class="ke-usun-wiersz" data-akcja="stronaUsun" data-n="${i}" title="Usuń ${reczne ? 'stronę' : 'państwo'}">✕</button>`;
    const dodaj = ile < MAKS_STRON ? `<button type="button" class="przycisk maly" data-akcja="stronaDodaj" title="Od trzech stron plansza pokazuje tabelę z paskami">${ik('plus')}${reczne ? 'Strona' : 'Państwo'}</button>` : '';
    let tresc = `${pole(k, 'tytul', 'Tytuł', { ph: reczne ? 'np. Lotnictwo w bitwie o Anglię' : 'np. Siły Niemiec i ZSRR w 1941 r.' })}
      ${pole(k, 'podtytul', 'Podtytuł', { ph: 'np. czerwiec 1941 r.' })}
      <div class="pk-wiersz">
        <label>Dane <select data-k="zrodlo"><option value="dane"${reczne ? '' : ' selected'}>automatycznie – z „Potencjału” mapy</option><option value="reczne"${reczne ? ' selected' : ''}>wpisane ręcznie</option></select></label>
        ${pole(k, 'czas', 'Czas (s)', { typ: 'number', ph: '12', krok: 0.5, min: 2 })}
      </div>`;
    if (reczne) {
      const s = i => k.strony?.[i] ?? {};
      tresc += `<fieldset><legend>Strony</legend>${Array.from({ length: ile }, (_, i) => i).map(i => `<div class="pk-wiersz">
          <label>Strona ${'ABCDEFG'[i]} <input data-k="strony" data-i="${i}" data-pole="nazwa" value="${esc(s(i).nazwa ?? '')}" placeholder="${i ? 'np. Wielka Brytania' : 'np. Niemcy'}"></label>
          <label class="ke-kolor">Kolor <input type="color" data-k="strony" data-i="${i}" data-pole="kolor" value="${esc(/^#[0-9a-f]{6}$/i.test(s(i).kolor ?? '') ? s(i).kolor : i ? '#4a90e2' : '#e5534b')}"></label>${i > 1 ? usun(i) : ''}</div>`).join('')}${dodaj}</fieldset>
        <fieldset><legend>Wiersze <span class="wyciszony">(liczby: pasek rośnie do większej z dwóch)</span></legend>
          ${(k.wiersze ?? []).map((w, n) => `<div class="ke-wiersz-por">
            <input data-k="wiersze" data-w="${n}" data-pole="nazwa" value="${esc(w.nazwa ?? '')}" placeholder="co (np. Samoloty)" aria-label="Nazwa wiersza ${n + 1}">
            <input data-k="wiersze" data-w="${n}" data-pole="a" value="${esc(w.a ?? '')}" placeholder="A" aria-label="Wartość A">
            <input data-k="wiersze" data-w="${n}" data-pole="b" value="${esc(w.b ?? '')}" placeholder="B" aria-label="Wartość B">
            ${Array.from({ length: ile - 2 }, (_, x) => `<input data-k="wiersze" data-w="${n}" data-pole="dalsze" data-n="${x}" value="${esc(w.dalsze?.[x] ?? '')}" placeholder="${'CDEFG'[x]}" aria-label="Wartość ${'CDEFG'[x]}">`).join('')}
            <input data-k="wiersze" data-w="${n}" data-pole="jednostka" value="${esc(w.jednostka ?? '')}" placeholder="uwaga" aria-label="Jednostka lub uwaga">
            <button type="button" class="ke-usun-wiersz" data-akcja="usunWiersz" data-w="${n}" title="Usuń wiersz">✕</button></div>`).join('')}
          <button type="button" class="przycisk maly" data-akcja="dodajWiersz">${ik('plus')}Wiersz</button>
        </fieldset>
        ${pole(k, 'zrodloOpis', 'Źródło (mały napis pod planszą)', { ph: 'np. Overy, Wojna powietrzna' })}`;
      return tresc;
    }
    const p = wczytajPotencjal();
    if (!p) return tresc + `<p class="wyciszony">${stanPot === 'laduje' ? 'Wczytywanie danych „Potencjał” (mapa-historyczna/dane/potencjal.json)…' : 'Nie udało się wczytać mapa-historyczna/dane/potencjal.json.'}</p>`;
    const lata = Object.keys(p.lata ?? {});
    const r = String(k.rok ?? '');
    const lato = p.lata?.[r];
    const kraje = lato?.panstwa ?? [];
    const wybor = i => `<label>Państwo ${'ABCDEFG'[i]} <select data-k="panstwa" data-i="${i}"><option value="">—</option>${kraje.map(x => `<option${k.panstwa?.[i] === x.nazwa ? ' selected' : ''}>${esc(x.nazwa)}</option>`).join('')}</select>${i > 1 ? usun(i) : ''}</label>`;
    const ab = (k.panstwa ?? []).map(n => kraje.find(x => x.nazwa === n));
    const uzywane = new Set(kraje.flatMap(x => Object.keys(x.liczby ?? {})));
    const wybrane = new Set(k.wskazniki ?? []);
    tresc += `<div class="pk-wiersz">
        <label>Rok danych <select data-k="rok">${lata.map(x => `<option${x === r ? ' selected' : ''}>${x}</option>`).join('')}${lata.includes(r) ? '' : `<option selected value="${esc(r)}">${esc(r || '—')} (brak danych)</option>`}</select></label>
      </div>
      <div class="pk-wiersz">${wybor(0)}${wybor(1)}</div>${Array.from({ length: Math.ceil((ile - 2) / 2) }, (_, w) => `<div class="pk-wiersz">${[2 + 2 * w, 3 + 2 * w].filter(i => i < ile).map(wybor).join('')}</div>`).join('')}${dodaj}
      <fieldset><legend>Co porównać</legend><div class="ke-wskazniki">${(p.wskazniki ?? []).filter(w => uzywane.has(w.id)).map(w => {
        const brak = ab.filter(Boolean).filter(x => x.liczby?.[w.id] == null).map(x => x.nazwa);
        return `<label class="ke-check${brak.length ? ' ke-brak' : ''}"><input type="checkbox" data-k="wskazniki" data-w="${esc(w.id)}"${wybrane.has(w.id) ? ' checked' : ''}> ${esc(w.nazwa)}${brak.length ? ` <span class="wyciszony">(brak: ${esc(brak.join(', '))})</span>` : ''}</label>`;
      }).join('')}</div></fieldset>
      <p class="wyciszony">Liczby z pliku mapy-historycznej/dane/potencjal.json (okno „📊 Potencjał”); przedziały „od–do” pokazują się jako pasek pełny + kreskowany.</p>`;
    return tresc;
  }

  /** Krok „linia”: granica albo linia planu. */
  const polaLinii = (k, i) => `${pole(k, 'tytul', 'Tytuł w dymku', { ph: 'np. Nowa granica' })}
      ${pole(k, 'data', 'Data w dymku', { ph: 'np. 28 września 1939 r.' })}
      ${pole(k, 'tekst', 'Tekst w dymku', { typ: 'textarea', ph: 'jedno lub dwa zdania' })}
      ${poleLicznika(k, i)}
      <label class="ke-check" title="Fioletowa, przerywana linia i tabliczka „Co by było, gdyby…”; znika po swojej scenie"><input type="checkbox" data-k="plan"${k.plan ? ' checked' : ''}> to plan („Co by było, gdyby…”)</label>
      ${k.plan ? pole(k, 'planTytul', 'Tytuł tabliczki', { ph: 'Co by było, gdyby…' }) + pole(k, 'planPodpis', 'Podpis na tabliczce', { ph: 'plan, który się nie spełnił' }) : ''}
      <label class="ke-check"><input type="checkbox" data-k="grot"${k.grot ? ' checked' : ''}> z grotem (strzałka uderzenia)</label>
      <label class="ke-check"><input type="checkbox" data-k="dymek"${k.dymek === false ? '' : ' checked'}> dymek</label>
      ${pole(k, 'zrodlo', 'Źródło', { ph: k.plan ? 'pokazuje się na tabliczce' : 'trafia do napisów końcowych' })}
      <div class="pk-wiersz">
        ${pole(k, 'czas', 'Czas sceny (s)', { typ: 'number', ph: dane.czasAuto ? 'auto' : '7', krok: 0.5, min: 0.5 })}
        ${pole(k, 'rysowanie', 'Rysowanie linii (s)', { typ: 'number', ph: '3.4', krok: 0.1, min: 0.3 })}
      </div>
      <div class="pk-wiersz">
        ${pole(k, 'grubosc', 'Grubość', { typ: 'number', ph: '5', krok: 1, min: 1, max: 14 })}
        <label>Kolor <input type="color" data-k="kolor" value="${esc(/^#[0-9a-f]{6}$/i.test(k.kolor ?? '') ? k.kolor : k.plan ? '#c98bff' : '#ffffff')}"></label>
      </div>
      <p class="wyciszony">${k.pkt?.length > 30 ? `Dokładna linia z ${k.pkt.length} punktów – pokazuje się na mapie, ale nie da się jej przeciągać punkt po punkcie.` : 'Numery na mapie można przeciągać.'}</p>
      <div class="punkt-przyciski">
        <button type="button" class="przycisk maly" data-akcja="liniaNaNowo">${ik('olowek')}Narysuj linię od nowa</button>
        <button type="button" class="przycisk maly" data-akcja="gdzieNaNowo">${ik('punkt')}Wskaż miejsce dymka</button>
      </div>`;
  /** Kroki „przedpo” i „tymczasem”: dwie strony, każda z listą obiektów mapy. */
  function polaDwochStron(k, i) {
    const suwak = k.typ === 'przedpo';
    const strona = n => {
      const s = k.strony?.[n] ?? {}, r = s.rok ?? rokKroku(i), zbior = obiektyZRoku(r);
      const w = (p, etykieta, { ph = '', typ = 'text', wiersze = 0 } = {}) => {
        const atr = `data-k="strony" data-i="${n}" data-pole="${p}" placeholder="${esc(ph)}"`;
        return wiersze ? `<label>${etykieta} <textarea ${atr} rows="${wiersze}">${esc(s[p] ?? '')}</textarea></label>` : `<label>${etykieta} <input type="${typ}" ${atr} value="${esc(s[p] ?? '')}"${typ === 'number' ? ' step="0.1"' : ''}></label>`;
      };
      const lista = (s.obiekty ?? []).map(x => (typeof x === 'string' ? { id: x } : x ?? {}));
      const doWyboru = [...(suwak ? [] : dane.wlasne ?? []), ...(zbior?.values() ?? [])].filter(o => (suwak ? o.typ === 'obszar' : true) && !lista.some(x => x.id === o.id));
      return `<fieldset class="ke-strona"><legend>${suwak ? (n ? 'Po prawej (po)' : 'Po lewej (przed)') : `Połowa ${n + 1}`}</legend>
        ${suwak ? w('podpis', 'Podpis', { ph: n ? 'np. Koniec 1939 r.' : 'np. Granice z 1938 r.' }) : w('tytul', 'Tytuł', { ph: 'np. Kuty nad Czeremoszem' }) + w('data', 'Data', { ph: 'może zostać pusta' }) + w('tekst', 'Tekst', { ph: 'jedno zdanie', wiersze: 2 })}
        ${suwak ? w('rok', 'Rok obiektów', { typ: 'number', ph: String(rokKroku(i) ?? '') }) : `<button type="button" class="przycisk maly" data-akcja="stronaZWidoku" data-strona="${n}">${ik('aparat')}Ustaw widok z mapy</button> <span class="wyciszony">${Array.isArray(s.srodek) ? `przybliżenie ${s.zoom}` : 'brak widoku'}</span>`}
        <div class="ke-obiekty-strony">${lista.map((x, m) => {
          const o = dane.wlasne?.find(q => q.id === x.id) ?? zbior?.get(x.id), atr = `data-k="obiektStrony" data-strona="${n}" data-n="${m}"`;
          return `<div class="ke-obiekt-strony"><b${!o && !x.geo && zbior ? ' class="blad-tekst"' : ''}>${esc(o?.nazwa ?? x.nazwa ?? x.id)}</b>
            <button type="button" class="przycisk maly" data-akcja="usunObStrony" data-strona="${n}" data-n="${m}" title="Usuń z tej strony">✕</button>
            ${suwak ? `<input ${atr} data-pole="nazwa" value="${esc(x.nazwa ?? o?.nazwa ?? '')}" placeholder="bez nazwy na mapie" aria-label="Nazwa na mapie"><input type="color" ${atr} data-pole="kolor" value="${esc(/^#[0-9a-f]{6}$/i.test(x.kolor ?? o?.kolor ?? '') ? x.kolor ?? o.kolor : '#ffd740')}" aria-label="Kolor">` : ''}</div>`;
        }).join('')}</div>
        <label>${zbior ? '' : 'Wczytywanie obiektów… '}<select data-k="obiektStrony" data-strona="${n}" data-pole="dodaj" aria-label="Dodaj obiekt"><option value="">${ik('plus')}dodaj ${suwak ? 'obszar' : 'znacznik, strzałkę albo obszar'}…</option>${doWyboru.map(o => `<option value="${esc(o.id)}">${esc(`${o.nazwa ?? o.id}${suwak || !o.data ? '' : ` (${String(o.data).slice(0, 30)})`}`)}</option>`).join('')}</select></label></fieldset>`;
    };
    return `${pole(k, 'tytul', 'Tytuł', { ph: suwak ? 'np. Polska przed wojną i po niej' : 'Tymczasem…' })}
      ${suwak ? '' : pole(k, 'data', 'Data', { ph: 'np. 17 września 1939' })}
      ${pole(k, 'czas', 'Czas sceny (s)', { typ: 'number', ph: dane.czasAuto ? 'auto' : suwak ? '16' : '9', krok: 0.5, min: 3 })}
      ${suwak ? `<div class="punkt-przyciski"><button type="button" class="przycisk maly" data-akcja="zWidoku">${ik('aparat')}Ustaw widok z mapy</button><button type="button" class="przycisk maly" data-akcja="pokazWidok">${ik('oko')}Pokaż ten widok</button></div>
        <p class="wyciszony">Linia sama przejeżdża przez mapę. Gdy widz ją złapie, kronika czeka, aż ją puści.</p>` : ''}
      ${strona(0)}${strona(1)}`;
  }
  /** Zmiana listy obiektów jednej strony; zwraca true, gdy trzeba narysować formularz od nowa. */
  function zmienObiektStrony(k, el) {
    const s = (k.strony ??= [{}, {}])[+el.dataset.strona] ??= {}, p = el.dataset.pole;
    if (p === 'dodaj') { if (el.value) (s.obiekty ??= []).push(el.value); return true; }
    const n = +el.dataset.n, x = typeof s.obiekty?.[n] === 'string' ? { id: s.obiekty[n] } : s.obiekty?.[n];
    if (!x) return false;
    x[p] = el.value;                       // pusta nazwa = obszar bez podpisu na mapie
    s.obiekty[n] = x;
    return false;
  }

  /** Wartość pola formularza → krok (puste pole = wartość domyślna, czyli brak klucza). */
  function zPola(el) {
    const i = nrKroku(el);
    const n = el.dataset.k;
    let k = dane.kroki[i];
    if (k?.typ === 'zdjecie' && POLA_ZDJECIA.has(n)) k = wybraneZdjecie(k);
    if (!k || !n) return null;
    if (n === 'wlasny') {
      const o = wlasny(k.id);
      const p = el.dataset.pole, x = parseFloat(String(el.value).replace(',', '.'));
      if (!o) return { i };
      if (['lat', 'lng', 'rozmiar', 'grubosc'].includes(p)) { if (Number.isFinite(x)) o[p] = x; else if (p !== 'lat' && p !== 'lng') delete o[p]; }
      else if (el.value.trim()) o[p] = el.value;
      else delete o[p];
      return { i, uklad: el.tagName === 'BUTTON' || el.type === 'color' };
    }
    if (n === 'razem') { if (el.checked) k.razem = true; else delete k.razem; return { i, uklad: true }; }
    if (n === 'rozdzial') { if (el.checked) k.rozdzial = true; else delete k.rozdzial; return { i, uklad: true }; }
    if (n === 'nazwaRozdzialu') { k.rozdzial = el.value.trim() ? el.value : true; return { i, uklad: true }; }
    if (n === 'odglosy') { if (el.value === 'koniec') k.odglosy = false; else if (el.value) k.odglosy = el.value; else delete k.odglosy; if (!k.odglosy) delete k.odglosyDalej; return { i, uklad: true }; }
    if (n === 'odglosyDalej') { if (el.checked) k.odglosyDalej = true; else delete k.odglosyDalej; return { i, uklad: true }; }
    if (n === 'efektZdjecia') {
      const cytat = k.cytat;
      for (const p of ['ruch', 'zblizenie', 'zaznacz', 'cytat']) delete k[p];
      if (el.value === 'stoi') k.ruch = false;
      else if (el.value === 'zblizenie') k.zblizenie = { x: 50, y: 40, skala: 2 };
      else if (el.value === 'dokument') { k.zaznacz = { x: 20, y: 40, w: 60, h: 10 }; if (cytat) k.cytat = cytat; }
      return { i, uklad: true };
    }
    if (n === 'skala') { const x = parseFloat(String(el.value).replace(',', '.')); if (k.zblizenie && Number.isFinite(x)) k.zblizenie.skala = Math.min(6, Math.max(1, x)); return { i }; }
    if (n === 'portret') { if (el.value) k.portret = el.value; else for (const p of ['portret', 'portretPodpis', 'portretZrodlo', 'portretLink']) delete k[p]; return { i, uklad: true }; }
    if (['efekt', 'lektor', 'obraz'].includes(n)) { if (el.value) k[n] = el.value; else delete k[n]; return { i, uklad: true }; }
    if (n === 'efektMapy') return { i, uklad: efektZPola(k, el) };
    if (n === 'frontKroku') {
      if (!el.value) delete k.front;
      else if (el.value !== 'data') k.front = el.value === 'tak';
      else { const z = czytajDate(k.kalendarz || k.data || obiektKroku(k, i)?.data, rokKroku(i)); k.front = z ? dzienTekst(z.do) : `1 stycznia ${rokKroku(i) ?? 1939}`; }
      return { i, uklad: true };
    }
    if (n === 'przesuwaFront') {
      if (el.value === 'strona') return { i };
      for (const p of ['przesuwaFront', 'przesuwaOd', 'przesuwaDo', 'szerokoscFrontu']) delete k[p];
      if (el.value) k.przesuwaFront = el.value === 'tak';
      return { i, uklad: true };
    }
    if (n === 'zaStrzalka') { if (el.checked) k.zaStrzalka = true; else delete k.zaStrzalka; return { i }; }
    if (n === 'front') { k.front = el.value.trim(); return { i }; }
    if (n === 'plan' || n === 'grot') { if (el.checked) k[n] = true; else delete k[n]; return { i, uklad: true }; }
    if (n === 'obiektStrony') return { i, uklad: zmienObiektStrony(k, el) };
    if (n === 'bezKalendarza') { if (el.checked) k.kalendarz = false; else delete k.kalendarz; return { i, uklad: true }; }
    if (n === 'licznik') {
      const l = {};
      for (const x of el.closest('.ke-grupa').querySelectorAll('[data-k="licznik"]')) {
        const p = x.dataset.pole, t = x.value.trim();
        if (t) l[p] = p === 'do' && /^[\d\s\u00a0]+$/.test(t) ? Number(t.replace(/[\s\u00a0]/g, '')) : t;
      }
      if (l.do == null) delete k.licznik; else k.licznik = l;      // sam opis bez liczby nic nie pokazuje
      return { i };
    }
    if (n === 'daty') {
      const d = k.daty?.[+el.dataset.n];
      if (d) { if (el.value.trim() || el.dataset.pole === 'data') d[el.dataset.pole] = el.value.trim(); else delete d[el.dataset.pole]; }
      return { i };
    }
    if (n === 'nauka') return { i, uklad: naukaZPola(k, el) };
    if (n === 'notatka') { if (el.value.trim()) k.notatka = el.value; else delete k.notatka; return { i }; }
    if (n === 'en') { wpiszSciezke(k.en ??= {}, el.dataset.gdzie, el.value.trim()); if (!Object.keys(k.en).length) delete k.en; return { i }; }
    if (n === 'wykres') return { i, uklad: wykresZPola(k, el) };
    if (n === 'styl') { if (el.value) k.styl = el.value; else delete k.styl; if (k.styl === 'wykres') k.wykres ??= { rodzaj: 'linia', serie: [{}] }; if (k.styl === 'biogram') wczytajMedia(); return { i, uklad: true }; }
    if (n === 'punkty') { const l = el.value.split('\n').map(x => x.trim()).filter(Boolean); if (l.length) k.punkty = l; else delete k.punkty; return { i }; }
    if (n === 'kolumny') {
      const p = el.dataset.pole;
      while ((k.kolumny ??= []).length < 2) k.kolumny.push({});
      const w = k.kolumny[+el.dataset.c];
      const v = p === 'wiersze' ? el.value.split('\n').map(x => x.trim()).filter(Boolean) : el.value.trim();
      if (v.length) w[p] = v; else delete w[p];
      return { i };
    }
    if (n === 'napisy') { const l = napisyZTekstu(el.value); if (l.length) k.napisy = l; else delete k.napisy; return { i }; }
    if (n === 'zostawObszary') { if (el.checked) k.zostawObszary = true; else delete k.zostawObszary; return { i }; }
    if (n === 'dymek') { if (el.checked) delete k.dymek; else k.dymek = false; return { i }; }
    if (n === 'kolor') { k.kolor = el.value; return { i, uklad: true }; }
    if (n === 'ruch' || n === 'dzwiek') { if (el.checked) delete k[n]; else k[n] = false; return { i, uklad: true }; }
    if (n === 'plik') { if (el.value) k.plik = el.value; else delete k.plik; return { i, uklad: true }; }
    if (n === 'pokaz') {
      if (el.value === 'mapa') { k.pokaz = 'mapa'; if (!Array.isArray(k.gdzie)) k.gdzie = [zaokr(mapa.getCenter().lat, 3), zaokr(mapa.getCenter().lng, 3)]; }
      else { delete k.pokaz; delete k.gdzie; }
      rysujNakladke();
      return { i, uklad: true };
    }
    if (n === 'bezDaty') { if (el.checked) k.data = false; else delete k.data; return { i, uklad: true }; }
    if (n === 'podziel') {
      const p = +el.dataset.p;
      const s = new Set((k.podziel ?? []).map(Number));
      if (el.checked) s.add(p); else s.delete(p);
      if (s.size) k.podziel = [...s].sort((a, b) => a - b); else { delete k.podziel; delete k.czesci; }
      return { i, uklad: true };
    }
    if (n === 'czesci') {
      const c = +el.dataset.c, p = el.dataset.pole;
      k.czesci ??= [];
      while (k.czesci.length <= c) k.czesci.push({});
      const v = el.type === 'number' ? parseFloat(String(el.value).replace(',', '.')) : el.value;
      if (el.tagName === 'SELECT') { if (v) k.czesci[c][p] = v; else delete k.czesci[c][p]; if (k.czesci.every(x => !Object.keys(x).length)) delete k.czesci; return { i }; }
      if (el.value === '' || (el.type === 'number' && !Number.isFinite(v))) delete k.czesci[c][p]; else k.czesci[c][p] = v;
      if (k.czesci.every(x => !Object.keys(x).length)) delete k.czesci;
      return { i };
    }
    if (n === 'zrodlo' && k.typ === 'porownanie') {
      k.zrodlo = el.value;
      if (el.value === 'reczne') {
        k.strony ??= (k.panstwa ?? []).length >= 2 ? k.panstwa.map(x => ({ nazwa: x })) : [{ nazwa: '' }, { nazwa: '' }];
        k.wiersze ??= [{ nazwa: '', a: '', b: '' }];
      } else {
        k.rok ??= 1941;
        k.panstwa ??= [];
        k.wskazniki ??= [...WSKAZNIKI_STARTOWE];
      }
      return { i, uklad: true };
    }
    if (n === 'panstwa') {
      k.panstwa ??= [];
      while (k.panstwa.length < 2) k.panstwa.push('');
      k.panstwa[+el.dataset.i] = el.value;
      return { i, uklad: true };
    }
    if (n === 'wskazniki') {
      const s = new Set(k.wskazniki ?? []);
      if (el.checked) s.add(el.dataset.w); else s.delete(el.dataset.w);
      const kolejnosc = (danePot?.wskazniki ?? []).map(w => w.id);
      k.wskazniki = [...s].sort((a, b) => kolejnosc.indexOf(a) - kolejnosc.indexOf(b));
      return { i };
    }
    if (n === 'strony') {
      k.strony ??= [{}, {}];
      const s = (k.strony[+el.dataset.i] ??= {});
      if (el.value === '') delete s[el.dataset.pole]; else s[el.dataset.pole] = el.type === 'number' ? parseFloat(el.value) : el.value;
      return { i };
    }
    if (n === 'wiersze') {
      const w = k.wiersze?.[+el.dataset.w];
      if (w && el.dataset.pole === 'dalsze') { const n2 = +el.dataset.n; w.dalsze ??= []; while (w.dalsze.length <= n2) w.dalsze.push(''); w.dalsze[n2] = el.value; }
      else if (w) w[el.dataset.pole] = el.value;
      return { i };
    }
    if (n === 'rok' && k.typ === 'porownanie') { k.rok = +el.value; return { i, uklad: true }; }
    if (n === 'odcinek') {
      const o = wlasny(k.id) ?? obiektyZRoku(rokKroku(i))?.get(k.id);
      const ost = (o?.pkt?.length ?? 2) - 1;
      const w = Array.isArray(k.odcinek) ? k.odcinek.map(Number) : [0, ost];
      w[+el.dataset.i] = +el.value;
      if (w[0] >= w[1]) w[+el.dataset.i ? 0 : 1] = +el.dataset.i ? Math.max(0, w[1] - 1) : Math.min(ost, w[0] + 1);
      if (w[0] === 0 && w[1] === ost) delete k.odcinek; else k.odcinek = w;
      delete k.podziel; delete k.czesci;                  // podział liczony był na innym odcinku
      return { i, uklad: true };
    }
    if (n === 'symbol' || n === 'rodzajRuchu') { if (el.value) k[n] = el.value; else delete k[n]; if (n === 'symbol' && !el.value) delete k.rozmiar; return { i, uklad: true }; }
    if (n === 'kamera') {
      const v = el.value;
      if (v === '') delete k.kamera; else k.kamera = v === 'true' ? true : v === 'false' ? false : v;
      return { i, uklad: true };
    }
    if (el.dataset.i != null && (n === 'srodek' || n === 'gdzie')) {
      const v = parseFloat(String(el.value).replace(',', '.'));
      if (!Array.isArray(k[n])) k[n] = [0, 0];
      if (Number.isFinite(v)) k[n][+el.dataset.i] = v;
      rysujNakladke();
      return { i };
    }
    const v = el.value;
    if (el.type === 'number') {
      const x = parseFloat(String(v).replace(',', '.'));
      if (v === '' || !Number.isFinite(x)) delete k[n]; else k[n] = x;
    } else if (el.type === 'color') k[n] = v;
    else if (v === '') delete k[n];
    else k[n] = v;
    return { i };
  }
  function odswiezWiersz(i) {
    const o = opisKroku(dane.kroki[i], i), w = lewy.querySelector(`.ke-krok[data-i="${i}"]`), t = opisBezDzwieku(dane.kroki[i], i);
    if (w) {
      w.querySelector('.ke-nazwa b').textContent = o.tytul;
      w.querySelector('.ke-nazwa small').textContent = o.dol;
      w.querySelector('.ke-ikona').innerHTML = o.ikona;
      w.classList.toggle('blad', !!o.blad);
    }
    if (i === wybrany && !prawy.hidden) { prawy.querySelector('.ke-okno-tytul b').textContent = t.tytul; prawy.querySelector('.ke-okno-tytul .ke-ikona').innerHTML = t.ikona; }
    odswiezLiczniki(i);
  }

  // ---------- operacje na krokach ----------
  function wstaw(krok, { zRokiem = null } = {}) {
    const gdzie = wybrany >= 0 ? wybrany + 1 : dane.kroki.length;
    const nowe = [krok];
    if (zRokiem != null) {
      if (dane.rok == null && !dane.kroki.some(k => k.typ === 'rok')) dane.rok = zRokiem;
      else if (rokKroku(gdzie - 1) !== zRokiem) nowe.unshift({ typ: 'rok', rok: zRokiem });
    }
    dane.kroki.splice(gdzie, 0, ...nowe);
    wybrany = gdzie + nowe.length - 1;
    dodawanie = false;
    zatwierdz();
    rysuj();
    przewinDoWybranej();
    if (nowe.length > 1) ustawStan(`Kronika: obiekt jest z roku ${zRokiem}, więc przed nim dodano scenę „Rok ${zRokiem}”.`);
  }
  function dodajObiekt(o, r) {
    const k = { typ: 'obiekt', id: o.id };
    if (o.typ === 'obszar') k.kamera = true;
    wstaw(k, { zRokiem: r });
    ustawStan(`Kronika: dodano „${o.nazwa ?? o.id}”.`);
  }
  /** Czas nowego kroku: przy automatycznym czasie scen – bez wpisanej liczby. */
  const czasNowego = s => (dane.czasAuto ? {} : { czas: s });
  const widokTeraz = () => ({ srodek: [zaokr(mapa.getCenter().lat, 3), zaokr(mapa.getCenter().lng, 3)], zoom: zaokr(mapa.getZoom(), 1) });

  /** Wstawia zdjęcie jako pierwsze (pola samego kroku) i zwraca poprzednie pierwsze. */
  function zamienZdjecia(k, nowe) {
    const stare = {};
    for (const p of [...POLA_ZDJECIA, 'ruch', 'zblizenie', 'zaznacz']) { if (k[p] !== undefined) stare[p] = k[p]; delete k[p]; if (nowe[p] !== undefined) k[p] = nowe[p]; }
    return stare;
  }
  async function akcjaKroku(akcja, i, el) {
    const k = dane.kroki[i];
    switch (akcja) {
      case 'wybierz': wybrany = i; anulujTryb(); rysuj(); return;
      case 'naMape': return dodajNaMape(i);
      case 'gora': case 'dol': {
        const j = akcja === 'gora' ? i - 1 : i + 1;
        if (j < 0 || j >= dane.kroki.length) return;
        [dane.kroki[i], dane.kroki[j]] = [dane.kroki[j], dane.kroki[i]];
        if (dane.kroki[0]?.razem) delete dane.kroki[0].razem;
        if (wybrany === i) wybrany = j; else if (wybrany === j) wybrany = i;
        zatwierdz(); rysuj(); return;
      }
      case 'kopiuj': dane.kroki.splice(i + 1, 0, structuredClone(k)); wybrany = i + 1; zatwierdz(); rysuj(); return;
      case 'usun':
        dane.kroki.splice(i, 1);
        if (wlasny(k.id) && !JSON.stringify(dane.kroki).includes(JSON.stringify(k.id))) dane.wlasne = dane.wlasne.filter(o => o.id !== k.id);     // własny punkt bez żadnej sceny
        if (Array.isArray(dane.wlasne) && !dane.wlasne.length) delete dane.wlasne;
        if (dane.kroki[0]?.razem) delete dane.kroki[0].razem;
        if (wybrany === i) wybrany = -1; else if (wybrany > i) wybrany--;
        zatwierdz(); rysuj();
        ustawStan('Kronika: scena usunięta („Cofnij” ją przywraca).');
        return;
      case 'wazna': przelaczWazna(i); return;
      case 'graj': return graj(scenaKroku(i));
      case 'zdjecieNr': wybraneZdjecie(k); nrZdjecia = +el.dataset.n; commons = null; rysuj(); return;
      case 'zdjecieDodaj': wybraneZdjecie(k); (k.galeria ??= []).push({}); nrZdjecia = k.galeria.length; commons = null; zatwierdz(); rysuj(); return;
      case 'zdjecieUsun': {
        if (nrZdjecia) k.galeria.splice(nrZdjecia - 1, 1); else zamienZdjecia(k, k.galeria.shift());
        if (!k.galeria.length) delete k.galeria;
        nrZdjecia = Math.max(0, nrZdjecia - 1);
        zatwierdz(); rysuj(); return;
      }
      case 'zdjecieWczesniej': case 'zdjeciePozniej': {
        const a = akcja === 'zdjecieWczesniej' ? nrZdjecia - 1 : nrZdjecia;      // zamiana zdjęć a i a + 1
        if (a < 0 || a >= k.galeria.length) return;
        if (a) [k.galeria[a - 1], k.galeria[a]] = [k.galeria[a], k.galeria[a - 1]];
        else { const pierwsze = zamienZdjecia(k, k.galeria[0]); k.galeria[0] = pierwsze; }
        nrZdjecia += akcja === 'zdjecieWczesniej' ? -1 : 1;
        zatwierdz(); rysuj(); return;
      }
      case 'commons': {
        const cel = el.dataset.cel;
        if (commons?.k === k && commons.cel === cel) commons = null;
        else commons = { k, cel, fraza: (cel === 'portret' ? String(k.portretPodpis ?? '') : String(wybraneZdjecie(k).tytul ?? '')).trim(), wyniki: null, dalej: null, stan: null, blad: null };
        rysuj();
        panel.querySelector('[data-commons]')?.focus();
        return;
      }
      case 'commonsSzukaj': szukajCommons(); return;
      case 'commonsDalej': szukajCommons(true); return;
      case 'commonsWez': wezZCommons(+el.dataset.n); return;
      case 'proba': return proba(el.dataset.co, k, i, el);
      case 'dorok': await ustawRok(+el.dataset.rok); rysuj(); return;
      case 'zWidoku': Object.assign(k, widokTeraz()); zatwierdz(); rysuj(); return;
      case 'pokazWidok': if (Array.isArray(k.srodek)) mapa.flyTo(k.srodek, +k.zoom || mapa.getZoom(), { duration: 0.8 }); return;
      case 'zoomZWidoku': k.zoom = zaokr(mapa.getZoom(), 1); zatwierdz(); rysuj(); return;
      case 'zoomyZWidoku': k.zoomOd = zaokr(mapa.getZoom(), 1); k.zoom = k.zoomOd; zatwierdz(); rysuj(); return;
      case 'wykresDodaj': case 'wykresUsun': akcjaWykresu(k, akcja, +el.dataset.n); zatwierdz(); rysuj(); return;
      case 'stronaDodaj':
        if (k.zrodlo === 'reczne') { k.strony ??= []; while (k.strony.length < 2) k.strony.push({}); k.strony.push({}); }
        else { k.panstwa ??= []; while (k.panstwa.length < 2) k.panstwa.push(''); k.panstwa.push(''); }
        zatwierdz(); rysuj(); return;
      case 'stronaUsun': {
        const n = +el.dataset.n;
        if (k.zrodlo === 'reczne') { k.strony.splice(n, 1); for (const w of k.wiersze ?? []) { w.dalsze?.splice(n - 2, 1); if (!w.dalsze?.length) delete w.dalsze; } }
        else { k.panstwa.splice(n, 1); k.strony?.splice(n, 1); }
        zatwierdz(); rysuj(); return;
      }
      case 'dodajWiersz': (k.wiersze ??= []).push({ nazwa: '', a: '', b: '' }); zatwierdz(); rysuj(); fokusPola(`[data-w="${k.wiersze.length - 1}"]`); return;
      case 'graDodaj': case 'graUsun': case 'graKadr': if (akcjaNauki(k, akcja, +el.dataset.n, widokTeraz())) { zatwierdz(); rysuj(); } return;
      case 'usunWiersz': k.wiersze?.splice(+el.dataset.w, 1); zatwierdz(); rysuj(); return;
      case 'trasaNaNowo': zacznijTryb('trasa', i); return;
      case 'dalszyOdcinek': {
        const o = wlasny(k.id) ?? obiektyZRoku(rokKroku(i))?.get(k.id);
        const ost = (o?.pkt?.length ?? 2) - 1;
        const od = Array.isArray(k.odcinek) ? +k.odcinek[1] : ost;
        if (od >= ost) return;
        const nowy = { typ: 'obiekt', id: k.id, odcinek: [od, ost], data: false };
        if (k.kamera !== undefined) nowy.kamera = k.kamera;
        if (k.rodzajRuchu) nowy.rodzajRuchu = k.rodzajRuchu;
        dane.kroki.splice(i + 1, 0, nowy);
        wybrany = i + 1;
        zatwierdz();
        rysuj();
        przewinDoWybranej();
        return;
      }
      case 'liniaNaNowo': zacznijTryb('trasa', i); return;
      case 'stronaZWidoku': Object.assign((k.strony ??= [{}, {}])[+el.dataset.strona] ??= {}, widokTeraz()); zatwierdz(); rysuj(); return;
      case 'usunObStrony': k.strony?.[+el.dataset.strona]?.obiekty?.splice(+el.dataset.n, 1); zatwierdz(); rysuj(); return;
      case 'gdzieNaNowo': zacznijTryb('napis', i); return;
      case 'dodajDate': {
        const o = obiektKroku(k, i), konc = o?.pkt?.[Array.isArray(k.odcinek) ? +k.odcinek[1] : o.pkt.length - 1] ?? [zaokr(mapa.getCenter().lat, 3), zaokr(mapa.getCenter().lng, 3)];
        const z = czytajDate((typeof k.data === 'string' ? k.data : null) ?? o?.data, rokKroku(i));
        (k.daty ??= []).push({ data: z?.dokladnaDo ? dzienTekst(z.do) : '', miejsce: '', gdzie: [konc[0], konc[1]] });
        zatwierdz(); rysuj();
        fokusPola(`[data-k="daty"][data-n="${k.daty.length - 1}"]`);
        return;
      }
      case 'usunDate': k.daty?.splice(+el.dataset.n, 1); if (!k.daty?.length) delete k.daty; zatwierdz(); rysuj(); return;
      case 'wskazDate': zacznijTryb('napis', i, +el.dataset.n); return;
      case 'wskazNalot': zacznijTryb('napis', i, 'nalot'); return;
      case 'usunNalot': delete k.nalot; zatwierdz(); rysuj(); return;
      case 'usunRzeke': k.rzeki = (k.rzeki ?? []).filter(n => n !== el.dataset.rzeka); if (!k.rzeki.length) delete k.rzeki; zatwierdz(); rysuj(); return;
      case 'pokazObiekt': {
        const o = wlasny(k.id) ?? obiektyZRoku(rokKroku(i))?.get(k.id);
        const pts = o?.pkt ?? (Number.isFinite(o?.lat) ? [[o.lat, o.lng]] : null);
        if (widokMapy === 'zwykla' && rokKroku(i) !== rok()) await ustawRok(rokKroku(i));
        if (pts) mapa.flyToBounds(L.latLngBounds(pts), { ...odstepy(), maxZoom: Math.max(6, Math.min(8, mapa.getZoom())), duration: 0.8 });
        else ustawStan('Kronika: obszar pokaże się na mapie w roku tego kroku (kształt liczy silnik mapy).');
      }
    }
  }

  // ---------- wyszukiwarka obiektów ----------
  function wypelnijWyniki() {
    const w = panel.querySelector('.ke-wyniki');
    if (!w) return;
    const r = rokObiektow();
    const zbior = obiektyZRoku(r);
    if (!zbior) { w.innerHTML = '<p class="sn-pusto">Wczytywanie obiektów roku…</p>'; return; }
    const q = szukanyTekst.trim().toLowerCase();
    const typ = szukanyTyp;
    const lista = [...zbior.values()].filter(o => (!typ || o.typ === typ) &&
      (!q || `${o.nazwa ?? ''} ${o.data ?? ''} ${o.id}`.toLowerCase().includes(q)));
    w.innerHTML = lista.slice(0, 80).map(o => `<button type="button" class="ps-wynik" data-obiekt="${esc(o.id)}" title="Dodaj do kroniki">
        <span class="ps-ikona">${ikonaObiektu(o)}</span><span><b>${esc(o.nazwa ?? o.id)}</b><br><small class="wyciszony">${esc(String(o.data ?? '').slice(0, 70))}</small></span></button>`).join('') +
      (lista.length > 80 ? `<p class="sn-pusto">…i jeszcze ${lista.length - 80} – wpisz dokładniej.</p>` : '') +
      (!lista.length ? `<p class="sn-pusto">Nic nie znaleziono w roku ${r}.</p>` : '');
  }

  // ---------- tryby na mapie: trasa, miejsce napisu ----------
  function zacznijTryb(rodzaj, i = null, data = null) {        // data – numer daty na strzałce, której miejsce wskazuje klik
    anulujTryb();
    tryb = { rodzaj, i, data, punkty: [] };
    mapa.getContainer().classList.add('tryb-dodawania');
    pokazPodpowiedz();
    rysujNakladke();
  }
  function pokazPodpowiedz() {
    if (!tryb) { podpowiedz.hidden = true; return; }
    podpowiedz.hidden = false;
    podpowiedz.innerHTML = tryb.rodzaj === 'trasa'
      ? `<b>${tryb.data === 'linia' || dane.kroki[tryb.i]?.typ === 'linia' ? 'Linia' : tryb.data === 'strzalka' ? 'Nowa strzałka' : dane.kroki[tryb.i]?.typ === 'obiekt' ? 'Trasa strzałki' : 'Przelot kamery'}:</b> klikaj kolejne punkty trasy (${tryb.punkty.length}) · <kbd>Enter</kbd> gotowe · <kbd>Backspace</kbd> cofnij punkt · <kbd>Esc</kbd> anuluj
         <button type="button" class="przycisk maly glowny" data-tryb="gotowe"${tryb.punkty.length < 2 ? ' disabled' : ''}>Gotowe</button> <button type="button" class="przycisk maly" data-tryb="anuluj">Anuluj</button>`
      : `<b>${tryb.data === 'punkt' ? 'Nowy punkt' : tryb.data === 'nalot' ? 'Skąd lecą samoloty' : tryb.data != null ? 'Data na strzałce' : 'Napis'}:</b> kliknij miejsce na mapie · <kbd>Esc</kbd> anuluj <button type="button" class="przycisk maly" data-tryb="anuluj">Anuluj</button>`;
  }
  function anulujTryb() {
    if (!tryb) return;
    tryb = null;
    koniecTrybu = performance.now();
    mapa.getContainer().classList.remove('tryb-dodawania');
    pokazPodpowiedz();
    rysujNakladke();
  }
  function zakonczTrase() {
    if (!tryb || tryb.rodzaj !== 'trasa' || tryb.punkty.length < 2) return;
    const trasa = tryb.punkty.map(p => [zaokr(p.lat, 3), zaokr(p.lng, 3)]);
    const i = tryb.i, linia = tryb.data === 'linia', strzalka = tryb.data === 'strzalka';
    anulujTryb();
    if (strzalka) { nowyWlasny('ruch', trasa); return; }
    if (i != null && wlasny(dane.kroki[i]?.id)?.pkt) { wlasny(dane.kroki[i].id).pkt = trasa; zatwierdz(); rysuj(); return; }
    if (i != null && dane.kroki[i]) { dane.kroki[i][dane.kroki[i].typ === 'linia' ? 'pkt' : 'trasa'] = trasa; zatwierdz(); rysuj(); return; }
    if (linia) { wstaw({ typ: 'linia', pkt: trasa, tytul: '', tekst: '', kamera: false, ...czasNowego(7) }); fokusPola('[data-k="tytul"]'); return; }
    const z = zaokr(mapa.getZoom(), 1);
    wstaw({ typ: 'kamera', trasa, zoomOd: z, zoom: z, lot: 6 });
  }
  function klikWTrybie(ll) {
    if (tryb.rodzaj === 'trasa') { tryb.punkty.push(ll); pokazPodpowiedz(); rysujNakladke(); return; }
    const gdzie = [zaokr(ll.lat, 3), zaokr(ll.lng, 3)];
    const { i, data } = tryb;
    anulujTryb();
    if (data === 'punkt') { nowyWlasny('znacznik', gdzie); return; }
    if (data === 'nalot') { const k = dane.kroki[i]; if (k) { k.nalot = { ...(k.nalot ?? { ile: 3 }), z: gdzie }; zatwierdz(); rysuj(); } return; }
    if (data != null) { const d = dane.kroki[i]?.daty?.[data]; if (d) { d.gdzie = gdzie; zatwierdz(); rysuj(); } return; }
    if (i != null && dane.kroki[i]) { dane.kroki[i].gdzie = gdzie; delete dane.kroki[i].bezMiejsca; zatwierdz(); rysuj(); return; }
    wstaw({ typ: 'napis', gdzie, tytul: '', tekst: '', ...czasNowego(5) });
    fokusPola('[data-k="tytul"]');
  }

  // ---------- nakładka na mapie (wybrany krok) ----------
  const ikonaNakladki = (html, klasa = '') => L.divIcon({ className: `ke-znak ${klasa}`, iconSize: [28, 28], iconAnchor: [14, 14], html });
  function rysujNakladke() {
    nakladka.clearLayers();
    if (panel.hidden || !dane) return;
    odswiezMape();
    if (tryb?.rodzaj === 'trasa' && tryb.punkty.length) {
      L.polyline(tryb.punkty, { pane: 'kronikaEd', color: '#efc686', weight: 3, dashArray: '8 6', interactive: false }).addTo(nakladka);
      tryb.punkty.forEach((p, n) => L.marker(p, { pane: 'kronikaEd', interactive: false, icon: ikonaNakladki(`<b>${n + 1}</b>`) }).addTo(nakladka));
    }
    const k = dane.kroki[wybrany];
    if (!k || tryb) return;
    const r = rodzajKroku(k);
    const przeciagany = (ll, html, naKoniec, klasa) => {
      const m = L.marker(ll, { pane: 'kronikaEd', draggable: true, keyboard: false, icon: ikonaNakladki(html, klasa) }).addTo(nakladka);
      m.on('dragend', () => { const p = m.getLatLng(); naKoniec([zaokr(p.lat, 3), zaokr(p.lng, 3)]); zatwierdz(); rysuj(); });
      return m;
    };
    if (r === 'kamera' && Array.isArray(k.srodek)) przeciagany(k.srodek, ik('kamera'), p => { k.srodek = p; }, 'kamera').bindTooltip(`Kamera · przybliżenie ${k.zoom}`, { direction: 'top', offset: [0, -14] });
    if ((r === 'zdjecie' || r === 'film') && k.pokaz === 'mapa' && Array.isArray(k.gdzie)) przeciagany(k.gdzie, ik(r), p => { k.gdzie = p; }, 'napis').bindTooltip(k.tytul || NAZWY_KROKOW[r], { direction: 'top', offset: [0, -14] });
    if (r === 'napis' && Array.isArray(k.gdzie)) przeciagany(k.gdzie, ik('napis'), p => { k.gdzie = p; delete k.bezMiejsca; }, 'napis').bindTooltip(k.tytul || 'Napis', { direction: 'top', offset: [0, -14] });
    if (Array.isArray(k.nalot?.z)) przeciagany(k.nalot.z, ik('samolot'), p => { k.nalot.z = p; }, 'napis').bindTooltip('Stąd lecą samoloty', { direction: 'top', offset: [0, -14] });
    if (r === 'obiekt') (k.daty ?? []).forEach(d => { if (Array.isArray(d.gdzie)) przeciagany(d.gdzie, ik('rok'), p => { d.gdzie = p; }, 'napis').bindTooltip(`${d.data ? dataKrotka(d.data, rokKroku(wybrany)) : ''} ${d.miejsce ?? ''}`, { direction: 'top', offset: [0, -14] }); });
    if (r === 'obiekt') {                 // ruch: numery punktów trasy (podział strzałki), punkty podziału wyróżnione
      const o = wlasny(k.id) ?? obiektyZRoku(rokKroku(wybrany))?.get(k.id);
      if (wlasny(k.id)) {                 // własny punkt / strzałka: miejsce i trasa do przeciągania
        if (o.typ === 'znacznik') przeciagany([o.lat, o.lng], ik('punkt'), p => { [o.lat, o.lng] = p; }, 'napis').bindTooltip(o.nazwa ?? '', { direction: 'top', offset: [0, -14] });
        else {
          L.polyline(o.pkt, { pane: 'kronikaEd', color: '#efc686', weight: 3, dashArray: '8 6', interactive: false }).addTo(nakladka);
          o.pkt.forEach((p, n) => przeciagany(p, `<b>${n + 1}</b>`, q => { o.pkt[n] = q; }));
        }
      } else if ((o?.typ === 'ruch' || o?.typ === 'deportacja') && (o.pkt?.length ?? 0) >= 3 && rokKroku(wybrany) === rokObiektow()) {
        const przes = Array.isArray(k.odcinek) ? +k.odcinek[0] : 0, kon = Array.isArray(k.odcinek) ? +k.odcinek[1] : o.pkt.length - 1;
        const ciecia = new Set((k.podziel ?? []).map(x => +x + przes));
        o.pkt.forEach((p, n) => L.marker(p, { pane: 'kronikaEd', interactive: false, keyboard: false,
          icon: ikonaNakladki(`<b>${n + 1}</b>`, `punkt-trasy${ciecia.has(n) ? ' podzial' : ''}${n < przes || n > kon ? ' poza' : ''}`) }).addTo(nakladka));
      }
    }
    if (r === 'linia' && k.pkt?.length) {          // własna linia do przeciągania; dokładne granice (dużo punktów) tylko do obejrzenia
      L.polyline(k.pkt, { pane: 'kronikaEd', color: k.plan ? '#c98bff' : '#efc686', weight: 3, dashArray: '8 6', interactive: false }).addTo(nakladka);
      if (k.pkt.length <= 30) k.pkt.forEach((p, n) => przeciagany(p, `<b>${n + 1}</b>`, q => { k.pkt[n] = q; }));
      if (Array.isArray(k.gdzie)) przeciagany(k.gdzie, ik('napis'), p => { k.gdzie = p; }, 'napis').bindTooltip(k.tytul || 'Dymek', { direction: 'top', offset: [0, -14] });
      (k.daty ?? []).forEach(d => { if (Array.isArray(d.gdzie)) przeciagany(d.gdzie, ik('rok'), p => { d.gdzie = p; }, 'napis').bindTooltip(d.miejsce ?? '', { direction: 'top', offset: [0, -14] }); });
    }
    if (r === 'gra') (k.elementy ?? []).forEach((e, n) => { if (Array.isArray(e.gdzie)) przeciagany(e.gdzie, `<b>${n + 1}</b>`, p => { e.gdzie = p; }).bindTooltip(e.nazwa || `Miejsce ${n + 1}`, { direction: 'top', offset: [0, -14] }); });
    if (r === 'przedpo' && Array.isArray(k.srodek)) przeciagany(k.srodek, ik('kamera'), p => { k.srodek = p; }, 'kamera').bindTooltip('Środek suwaka', { direction: 'top', offset: [0, -14] });
    if (r === 'tymczasem') (k.strony ?? []).forEach((s, n) => { if (Array.isArray(s?.srodek)) przeciagany(s.srodek, `<b>${n + 1}</b>`, p => { s.srodek = p; }, 'kamera').bindTooltip(s.tytul || `Połowa ${n + 1}`, { direction: 'top', offset: [0, -14] }); });
    if (r === 'trasa') {
      L.polyline(k.trasa, { pane: 'kronikaEd', color: '#efc686', weight: 3, dashArray: '8 6', interactive: false }).addTo(nakladka);
      k.trasa.forEach((p, n) => przeciagany(p, `<b>${n + 1}</b>`, q => { k.trasa[n] = q; }));
    }
  }

  // ---------- zdarzenia ----------
  panel.addEventListener('click', async e => {
    const na = e.target.closest('[data-narzedzie]')?.dataset.narzedzie;
    if (na) { Promise.resolve(narzedzie(na)).catch(err => { console.error(err); ustawStan(`Kronika: ${err.message}`, 'blad'); }); return; }
    const ke = e.target.closest('[data-ke]')?.dataset.ke;
    if (ke === 'zamknij') { if (await zamknij()) { const r = dodanyRok; dodanyRok = null; poZamknieciu(r); } return; }
    if (ke === 'zamknijOkno') { wybrany = -1; anulujTryb(); rysuj(); return; }
    if (ke === 'poprzednia' || ke === 'nastepna') { const n = wybrany + (ke === 'nastepna' ? 1 : -1); if (dane.kroki[n]) { trzymajZakladke = true; pokazKrok(n); } return; }
    if (ke === 'dodawanie') { dodawanie = !dodawanie; szukanie = false; rysuj(); return; }
    const lz = e.target.closest('[data-lewa]')?.dataset.lewa;
    if (lz) { lewaZakladka = lz; rysujLewy(); if (szukanie && lz === 'sceny') wypelnijWyniki(); lewy.querySelector(`[data-lewa="${lz}"]`).focus(); return; }
    const zk = e.target.closest('[data-zakladka-kroku]')?.dataset.zakladkaKroku;
    if (zk) { zakladkaKroku = zk; rysujPrawy(); prawy.querySelector(`[data-zakladka-kroku="${zk}"]`)?.focus(); return; }
    const mu = e.target.closest('[data-muzyka]');
    if (mu) { wybierzMuzyke(mu.dataset.gdzie, mu.dataset.muzyka); return; }
    const sl = e.target.closest('[data-sluchaj]')?.dataset.sluchaj;
    if (sl) { odsluchaj(sl); return; }
    const wy = e.target.closest('.ke-wybor');
    if (wy) { const w = zPola(wy); if (w) { zatwierdz(); rysuj(); } return; }
    if (ke === 'zapisz') { zapisz(); return; }
    if (ke === 'zasieg') { pokazCaloscNaEkranie(); return; }
    const wm = e.target.closest('[data-widok-mapy]')?.dataset.widokMapy;
    if (wm) { ustawWidokMapy(wm); return; }
    if (ke === 'graj') { graj(0); return; }
    if (ke === 'cofnij') { wycofaj(); return; }
    if (ke === 'json') { if (sciezka) otworzWEdytorze(sciezka); return; }
    if (ke === 'usun') { usunPlik(); return; }
    if (ke === 'krotka') {
      const l = zaKrotkie();
      if (!l.length) return;
      zakladkaKroku = 'tresc';
      pokazKrok(l.find(i => i > wybrany) ?? l[0]);
      return;
    }
    if (ke === 'czyscCzasy') {
      const ile = zWpisanymCzasem();
      for (const k of ile) { delete k.czas; k.czesci?.forEach(c => delete c.czas); if (k.czesci?.every(c => !Object.keys(c).length)) delete k.czesci; }
      zatwierdz();
      rysuj();
      ustawStan(`Kronika: usunięto wpisany czas z ${ile.length} scen („Cofnij” przywraca).`);
      return;
    }
    if (ke === 'opublikuj') { opublikuj(); return; }
    if (ke === 'zdejmij') { zdejmij(); return; }
    const tempo = e.target.closest('[data-tempo]')?.dataset.tempo;
    if (tempo != null) {
      const z = tempo === '0' ? 0 : Math.min(ZMIANA_CZASU.max, Math.max(ZMIANA_CZASU.min, (Number(dane.zmianaCzasu) || 0) + Number(tempo)));
      if (z) dane.zmianaCzasu = z; else delete dane.zmianaCzasu;
      zatwierdz();
      rysuj();
      ustawStan(z ? `Kronika: każda scena ${z > 0 ? 'dłuższa' : 'krótsza'} o ${Math.abs(z)} s (zapisz, żeby zachować).` : 'Kronika: czasy scen domyślne (zapisz, żeby zachować).');
      return;
    }
    const d = e.target.closest('[data-dodaj]')?.dataset.dodaj;
    if (d) {
      anulujTryb();
      if (d === 'obiekt') { szukanie = !szukanie; dodawanie = false; rysuj(); if (szukanie) lewy.querySelector('.ke-szukaj-pole')?.focus({ preventScroll: true }); return; }
      if (d === 'punkt') { zacznijTryb('napis', null, 'punkt'); return; }
      if (d === 'strzalka') { zacznijTryb('trasa', null, 'strzalka'); return; }
      if (d === 'kamera') { wstaw({ typ: 'kamera', ...widokTeraz(), lot: 2.5 }); return; }
      if (d === 'trasa') { zacznijTryb('trasa'); return; }
      if (d === 'napis') { zacznijTryb('napis'); return; }
      if (d === 'linia') { zacznijTryb('trasa', null, 'linia'); return; }
      if (d === 'przedpo') { wstaw({ typ: 'przedpo', tytul: '', ...widokTeraz(), strony: [{ podpis: 'Przed', obiekty: [] }, { podpis: 'Po', obiekty: [] }], czas: 16 }); return; }
      if (d === 'tymczasem') { wstaw({ typ: 'tymczasem', tytul: 'Tymczasem…', strony: [{ tytul: 'Pierwsze miejsce', ...widokTeraz(), obiekty: [] }, { tytul: 'Drugie miejsce', ...widokTeraz(), obiekty: [] }], ...czasNowego(9) }); return; }
      if (d === 'zdjecie' || d === 'film') {
        wczytajMedia();
        const pierwszy = plikiMedia.find(p => (d === 'film' ? PLIKI_FILMOW : PLIKI_ZDJEC).test(p));
        wstaw({ typ: d, ...(pierwszy ? { plik: pierwszy } : {}), tytul: '', podpis: '', zrodlo: '', ...(d === 'zdjecie' ? czasNowego(7) : {}) });
        if (!pierwszy) ustawStan(`Kronika: wrzuć ${d === 'film' ? 'film' : 'zdjęcie'} do folderu ${FOLDER_MEDIA} i wybierz go w polu „Plik”.`);
        return;
      }
      if (d === 'nagranie') {
        wczytajNagrania();
        wstaw({ typ: 'nagranie', ...(plikiNagran[0] ? { plik: plikiNagran[0] } : {}), tytul: '', podpis: '', zrodlo: '' });
        if (!plikiNagran.length) ustawStan(`Kronika: wrzuć nagranie do folderu ${FOLDER_NAGRAN} i wybierz je w polu „Plik nagrania”.`);
        return;
      }
      if (d === 'plansza') { wstaw({ typ: 'plansza', tytul: '', tekst: '', ...czasNowego(5) }); fokusPola('[data-k="tytul"]'); return; }
      if (d === 'porownanie') {
        const r = rok() >= 1939 && rok() <= 1943 ? rok() : 1941;
        const kraje = wczytajPotencjal()?.lata?.[r]?.panstwa?.map(x => x.nazwa) ?? [];
        const para = !kraje.length || ['Niemcy', 'ZSRR'].every(n => kraje.includes(n)) ? ['Niemcy', 'ZSRR'] : kraje.slice(0, 2);
        wstaw({ typ: 'porownanie', zrodlo: 'dane', rok: r, panstwa: para, wskazniki: [...WSKAZNIKI_STARTOWE], czas: 12 });
        return;
      }
      if (TYPY_NAUKI.includes(d)) { if (d === 'quiz') wczytajQuizy(); wstaw({ ...nowyKrokNauki(d, widokTeraz()), ...(d === 'komentarz' ? czasNowego(8) : {}) }); return; }
      if (d === 'czekaj') { wstaw({ typ: 'czekaj', czas: 2 }); return; }
      if (d === 'wyczysc') { wstaw({ typ: 'wyczysc' }); return; }
      if (d === 'rok') { wstaw({ typ: 'rok', rok: rokObiektow() }); return; }
    }
    const wynik = e.target.closest('[data-obiekt]');
    if (wynik) { const o = obiektyZRoku(rokObiektow())?.get(wynik.dataset.obiekt); if (o) dodajObiekt(o, rokObiektow()); return; }
    const a = e.target.closest('[data-akcja]');
    if (a) akcjaKroku(a.dataset.akcja, nrKroku(a), a);
  });
  panel.addEventListener('pointerdown', celowanie);
  panel.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.commons) { if (commons) commons.fraza = el.value; return; }
    if ('szukajObiektu' in el.dataset) { szukanyTekst = el.value; wypelnijWyniki(); return; }
    if ('filtrScen' in el.dataset) { filtrScen = el.value; filtrujSceny(); return; }
    if ('filtrSymboli' in el.dataset) { const q = bezOgonkow(el.value).trim(), s = el.closest('.ke-filtr').nextElementSibling; for (const b of s.querySelectorAll('.ke-symbol')) b.hidden = !!q && !bezOgonkow(b.title).includes(q); for (const g of s.querySelectorAll('.ke-kafle-grupa')) g.hidden = !g.nextElementSibling.querySelector('.ke-symbol:not([hidden])'); return; }
    if (el.dataset.meta) {
      const n = el.dataset.meta;
      if (['czasAuto', 'rytm', 'dzwiekSymboli', 'kalendarz', 'os', 'ludnosc', 'zaklady'].includes(n)) { if (el.checked) dane[n] = true; else delete dane[n]; }
      else if (n === 'rok' || n === 'tlo') { const x = parseInt(el.value, 10); if (Number.isInteger(x)) dane[n] = x; else delete dane[n]; }
      else if (n === 'dzienWojny' || n === 'dzienWojnyOpis') { if (el.value.trim()) dane[n] = el.value.trim(); else delete dane[n]; }
      else if (n === 'autor' || n === 'nastepna' || n === 'front') { if (el.value.trim()) dane[n] = el.value.trim(); else delete dane[n]; }
      else if (n === 'slownik' || n === 'pytaniaOtwarte') { const l = el.value.split('\n').map(x => x.trim()).filter(Boolean); if (l.length) dane[n] = l; else delete dane[n]; }
      else if (n === 'en') { wpiszSciezke(dane.en ??= {}, el.dataset.gdzie, el.value.trim()); if (!Object.keys(dane.en).length) delete dane.en; }
      else if (n === 'zrodla') { const l = el.value.split('\n').map(x => x.trim()).filter(Boolean); if (l.length) dane.zrodla = l; else delete dane.zrodla; }
      else if (n === 'zestaw') { if (el.value) dane.zestaw = el.value; else delete dane.zestaw; }
      else dane[n] = el.value;
      odswiezNaglowek();
      return;
    }
    if (el.dataset.k && el.type !== 'checkbox' && el.tagName !== 'SELECT') { const w = zPola(el); if (w) { odswiezWiersz(w.i); odswiezNaglowek(); } }
  });
  panel.addEventListener('change', e => {
    const el = e.target;
    if ('szukajTypu' in el.dataset) { szukanyTyp = el.value; wypelnijWyniki(); return; }
    if (el.dataset.meta) { zatwierdz(); if (['rok', 'czasAuto', 'kalendarz', 'os', 'dzienWojny', 'front'].includes(el.dataset.meta)) rysuj(); return; }
    if (!el.dataset.k) return;
    const w = zPola(el);
    zatwierdz();
    if (w?.uklad) rysuj(); else if (w) { odswiezWiersz(w.i); rysujNakladke(); }
  });
  panel.addEventListener('toggle', e => { const id = e.target.dataset?.rozwin; if (!id || !e.target.isConnected) return; if (e.target.open) rozwiniete.add(id); else rozwiniete.delete(id); }, true);
  panel.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.dataset?.commons) { e.preventDefault(); szukajCommons(); return; }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'z' && !e.target.closest('input, textarea')) { e.preventDefault(); wycofaj(); }
  });
  podpowiedz.addEventListener('click', e => {
    const t = e.target.closest('[data-tryb]')?.dataset.tryb;
    if (t === 'gotowe') zakonczTrase(); else if (t === 'anuluj') anulujTryb();
  });
  document.addEventListener('keydown', e => {
    if (!tryb || kronikaTrwa()) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); anulujTryb(); }
    else if (e.key === 'Enter' && tryb.rodzaj === 'trasa') { e.preventDefault(); e.stopPropagation(); zakonczTrase(); }
    else if (e.key === 'Backspace' && tryb.rodzaj === 'trasa' && !e.target.closest?.('input, textarea')) { e.preventDefault(); tryb.punkty.pop(); pokazPodpowiedz(); rysujNakladke(); }
  }, true);
  // kliknięcia w mapę w trybie trasy / napisu idą do edytora (nie otwierają okien mapy)
  const kontener = mapa.getContainer();
  let start = null;
  kontener.addEventListener('pointerdown', e => { start = [e.clientX, e.clientY]; }, true);
  kontener.addEventListener('click', e => {
    if (!tryb || panel.hidden || kronikaTrwa() || e.target.closest('.leaflet-control')) return;
    e.stopPropagation();
    e.preventDefault();
    if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 5) return;     // przesuwanie mapy
    klikWTrybie(mapa.mouseEventToLatLng(e));
  }, true);

  // Zwykła mapa pod edytorem: klik tuż obok znacznika albo strzałki trafia w nie, a nie w obszar lub państwo pod spodem
  const wagaMapy = el => (!el.matches?.('.leaflet-interactive') ? null
    : el.closest('.leaflet-punkty-pane') ? { klucz: el, ile: 0 } : el.closest('.leaflet-linie-pane') ? { klucz: el, ile: 1 } : null);
  kontener.addEventListener('click', e => {
    if (!e.isTrusted || tryb || panel.hidden || widokMapy !== 'zwykla' || kronikaTrwa() || mapa.dragging?.moved?.()) return;
    if (!e.target.closest('.leaflet-ksztalty-pane, .leaflet-kraje-pane') && e.target !== kontener) return;
    const el = podKursorem(e.clientX, e.clientY, wagaMapy)[0]?.el;
    if (!el) return;
    e.stopPropagation();
    e.preventDefault();
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX: e.clientX, clientY: e.clientY }));
  }, true);

  // „+ Dodaj do kroniki” w oknie obiektu mapy (okno silnika: #okno-obiektu, tytuł w <h2>)
  let oknoObiektu = null;
  function sledzOknoObiektu() {
    if (oknoObiektu || !(oknoObiektu = document.getElementById('okno-obiektu'))) return;
    new MutationObserver(() => dodajPrzyciskWOknie()).observe(oknoObiektu, { childList: true, attributes: true, attributeFilter: ['hidden'] });
    oknoObiektu.addEventListener('click', e => {
      const b = e.target.closest('.ke-z-okna');
      if (!b) return;
      e.stopPropagation();
      const o = obiektyZRoku(rok())?.get(b.dataset.id);
      if (o) { dodajObiekt(o, rok()); b.disabled = true; b.textContent = '✓ Dodano do kroniki'; }
    });
  }
  sledzOknoObiektu();
  async function dodajPrzyciskWOknie() {
    if (panel.hidden || !dane || !oknoObiektu || oknoObiektu.hidden || kronikaTrwa()) return;
    const h2 = oknoObiektu.querySelector('h2');
    if (!h2 || oknoObiektu.querySelector('.ke-z-okna, .ke-z-okna-brak')) return;
    const r = rok();
    if (!obiektyZRoku(r)) await obiektyRoku(r).then(lista => obiekty.set(r, new Map(lista.map(o => [o.id, o])))).catch(() => {});
    const nazwa = h2.textContent.trim();
    const pasujace = [...(obiektyZRoku(r)?.values() ?? [])].filter(o => String(o.nazwa ?? '').trim() === nazwa);
    if (oknoObiektu.querySelector('.ke-z-okna, .ke-z-okna-brak')) return;
    const el = document.createElement(pasujace.length ? 'button' : 'p');
    if (pasujace.length) {
      el.type = 'button';
      el.className = 'btn ke-z-okna';
      el.dataset.id = pasujace[0].id;
      el.textContent = '+ Dodaj do kroniki';
      el.title = `Dodaj „${nazwa}” jako scenę kroniki „${dane.tytul ?? ''}”`;
    } else {
      el.className = 'ke-z-okna-brak';
      el.textContent = 'Tego nie da się dodać do kroniki (to nie obiekt z pliku roku, np. państwo albo warstwa).';
    }
    h2.after(el);
  }

  // ---------- plik ----------
  async function zapisz() {
    if (!dane) return false;
    const k = korzen();
    if (!k) { ustawStan('Kronika: brak połączenia z folderem projektu.', 'blad'); return false; }
    const nowaSciezka = !sciezka;
    try {
      if (!sciezka) {
        const zajete = new Set((await plikiFolderu(k, folder)).map(p => p.nazwa));
        const baza = nazwaPliku(dane.tytul);
        let nazwa = `${baza}.json`;
        for (let n = 2; zajete.has(nazwa); n++) nazwa = `${baza}-${n}.json`;
        sciezka = `${folder}/${nazwa}`;
      }
      zatwierdz();
      await zapiszJsonZKopia(k, kopie, sciezka, dane);
      zapisany = tekst();
      ustawStan(`Zapisano kronikę: ${sciezka}`, 'ok');
      rysuj();
      if (nowaSciezka) await sprawdzPublikacje();
      naZapis();
      return true;
    } catch (e) {
      console.error(e);
      ustawStan(`Kronika: nie zapisano (${e.message})`, 'blad');
      return false;
    }
  }
  async function usunPlik() {
    if (!sciezka) return;
    const w = await zapytaj({
      tytul: 'Usunąć kronikę?',
      tresc: `<p>Plik <b>${esc(sciezka)}</b> zostanie usunięty. Kopia zapasowa zostaje w <code>studio/_kopie</code>.</p>${
        ['aktualna', 'nieaktualna'].includes(stanPublikacji()) ? '<p>⚠ Kronika jest opublikowana na mapie i tam zostanie. Żeby zniknęła z mapy, najpierw kliknij „Usuń z mapy”.</p>' : ''}`,
      przyciski: [{ tekst: 'Anuluj', wartosc: false }, { tekst: 'Usuń', wartosc: true, niebezpieczny: true }]
    });
    if (!w) return;
    try {
      await usunZKopia(korzen(), kopie, sciezka);
      ustawStan(`Usunięto kronikę ${sciezka} (kopia w studio/_kopie).`, 'ok');
      zapisany = tekst();
      dane = null;
      sciezka = null;
      ukryj();
      naZapis();
    } catch (e) { ustawStan(`Kronika: nie usunięto (${e.message})`, 'blad'); }
  }

  function graj(od) {
    clearTimeout(czekaPodglad);
    anulujTryb();
    if (odsluchGra) odsluchaj(null);
    if (probaGra) zatrzymajProbe();
    zatwierdz();
    const bledy = przygotujScenariusz(dane).bledy;
    if (bledy.length) { ustawStan(`Kronika ma błędy: ${bledy[0]}`, 'blad'); return; }
    const okno = document.getElementById('okno-obiektu');
    if (okno && !okno.hidden) okno.querySelector('[data-akcja="zamknij"]')?.click();
    odtworz(structuredClone(dane), od);
  }

  function ukryj() {
    anulujTryb();
    if (odsluchGra) odsluchaj(null);
    if (probaGra) zatrzymajProbe();
    panel.hidden = lewy.hidden = prawy.hidden = true;
    os.pokaz(false);
    miniatury.wyczysc();
    nakladka.clearLayers();
    oknoObiektu?.querySelectorAll('.ke-z-okna, .ke-z-okna-brak').forEach(e => e.remove());
    clearTimeout(czekaPodglad);
    mapaKroniki.pokaz(null);
    if (widokMapy !== 'zwykla' && Number.isInteger(+dane?.rok) && +dane.rok !== rok() && !kronikaTrwa()) ustawRok(+dane.rok);     // mapa wraca z roku tła
  }
  async function zamknij() {
    if (panel.hidden) return true;
    if (brudny()) {
      const w = await zapytaj({
        tytul: 'Niezapisana kronika',
        tresc: `<p>Kronika <b>${esc(dane.tytul || 'bez tytułu')}</b> ma niezapisane zmiany.</p>`,
        przyciski: [{ tekst: 'Anuluj', wartosc: null }, { tekst: 'Nie zapisuj', wartosc: 'porzuc', niebezpieczny: true }, { tekst: 'Zapisz', wartosc: 'zapisz', glowny: true }]
      });
      if (!w) return false;
      if (w === 'zapisz' && !(await zapisz())) return false;
    }
    ukryj();
    dane = null;
    return true;
  }

  /** Otwiera kronikę do edycji: { sciezka, dane } albo null = nowa kronika. */
  async function otworz(wpis = null) {
    if (!panel.hidden && !(await zamknij())) return false;
    if (!(await przedOtwarciem())) return false;
    sledzOknoObiektu();
    obiekty.clear();
    sciezka = wpis?.sciezka ?? null;
    dane = wpis?.dane && typeof wpis.dane === 'object' ? structuredClone(wpis.dane) : {
      tytul: 'Nowa kronika', opis: '', mapa: klucz, rok: rok(), czasAuto: true, rytm: true, dzwiekSymboli: true, kalendarz: true, os: true,
      kroki: [{ typ: 'kamera', ...widokTeraz(), lot: 0 }, { typ: 'plansza', tytul: 'Nowa kronika', podtytul: '', tekst: '' }]
    };
    if (!Array.isArray(dane.kroki)) dane.kroki = [];
    dane.mapa ??= klucz;
    zapisany = wpis ? tekst() : '';          // nowa kronika jest „niezapisana” od początku
    poprzedni = tekst();
    cofnij = [];
    wybrany = -1;
    szukanie = false;
    widokMapy = wpis ? zapamietanyWidok() : 'zwykla';        // nowa kronika jest pusta: najpierw widać zwykłą mapę, z której dodaje się obiekty
    panel.hidden = lewy.hidden = false;
    lewaZakladka = wpis ? 'sceny' : 'ustawienia';        // nowa kronika: najpierw tytuł i rok
    dodawanie = false; filtrScen = szukanyTekst = szukanyTyp = '';
    krokOkna = null; zakladkaKroku = 'tresc';
    for (const z of Object.keys(przewiniecie)) delete przewiniecie[z];
    narysowanaZakladka = null;
    stanNaMapie.clear();
    naMape.wyczysc();
    rozmiar.wczytaj();
    pub = { stan: 'nie' };
    miniatury.wyczysc();
    rysuj();
    if (localStorage.getItem('studio:kronika-os')) os.pokaz(true);
    wczytajMuzyke();
    wczytajMedia();
    wczytajNagrania();
    if (folderPublikacji()) { wczytajZestawy(); sprawdzPublikacje(); }
    if (widokMapy === 'zwykla') { if (Number.isInteger(+dane.rok) && +dane.rok !== rok()) await ustawRok(+dane.rok); } else if (wpis) {
      setTimeout(async () => { await wczytajObiektyKroniki().catch(() => {}); for (let i = 0; i < 100 && !mapaKroniki.zasieg(); i++) await new Promise(ok => setTimeout(ok, 100)); if (!panel.hidden && !kronikaTrwa()) pokazCaloscNaEkranie(); }, 300);
    }
    return true;
  }

  return {
    otworz,
    zamknij,
    zapisz,
    otwarty: () => !panel.hidden,
    /** Dla testów: stan podglądu muzyki. */
    odsluch: () => (odsluchGra ? odsluch?.stanDzwieku() : null),
    brudny,
    anulujTryb,
    sciezka: () => sciezka,
    /** Dla testów: stan publikacji na mapie (nie / sprawdzam / brak / aktualna / nieaktualna / blad). */
    publikacja: () => (dane ? stanPublikacji() : null),
    /** Po zakończeniu podglądu kroniki – panel wraca (nakładka i lista). */
    poKronice() {
      if (panel.hidden) return;
      if (widokMapy !== 'zwykla') document.body.classList.add('kronika-podglad');      // bez mignięcia zwykłej mapy
      if (localStorage.getItem('studio:kronika-os')) os.pokaz(true);
      rysuj();
    },
    /** Po zmianie roku mapy: wyszukiwarka i ostrzeżenia „inny rok”. */
    naRok(reczna = true) {
      if (panel.hidden || !dane) return;
      if (reczna && !kronikaTrwa() && widokMapy !== 'zwykla') { ustawWidokMapy('zwykla', { zapamietaj: false, rokuKroniki: false }); return; }        // rok zmieniony ręcznie – autor chce zobaczyć zwykłą mapę tego roku
      rysuj();
    }
  };
}
