// Studio – edytor kronik (etap 10b): układanie scenariusza kroniki na mapie, bez pisania JSON.
//
// Panel po lewej stronie mapy (wygląd paneli atlasu, jak Edytor studia):
//   • tytuł, rok startowy i opis kroniki,
//   • lista kroków (sceny ponumerowane; krok „razem z poprzednią” jest wcięty), każdy z formularzem,
//     przyciskami ▶ (odtwórz od tej sceny), ↑ ↓ (kolejność), ⧉ (kopia), ✕ (usuń),
//   • dodawanie: obiekt mapy (wyszukiwarka albo „＋ Dodaj do kroniki” w oknie klikniętego obiektu),
//     kamera z obecnego widoku, przelot po trasie (klikane punkty), napis (wskazany na mapie), plansza,
//     pauza, wyczyszczenie, zmiana roku, plansza porównania dwóch państw (dane z „Potencjału” mapy albo wpisane ręcznie),
//   • strzałkę ruchu można w kronice podzielić na części (np. najpierw na Kalinin, potem na Klin) – każda z własnym dymkiem,
//   • na mapie: środek kamery, trasa przelotu i miejsce napisu wybranego kroku – do przeciągania,
//   • 💾 zapis do studio/kroniki/<nazwa>.json (z kopią zapasową), ↶ cofanie, 🗑 usuwanie pliku,
//   • (etap 10d) „➡ Opublikuj na mapie” / „Usuń z mapy”: kopia kroniki w mapa-historyczna/kroniki/<nazwa>.json + spis.json
//     (podgląd zmian, kopie zapasowe); „Zestaw na mapie” – kronika dostaje przycisk „▶ Kronika” w tym zestawie.
// Plików mapy edytor nie zmienia poza publikacją – kronika odwołuje się do obiektów mapy przez ich id.

import { przygotujScenariusz, krotkiOpis, podzielTrase, czasZeZmiana, ZMIANA_CZASU, PLIKI_ZDJEC, PLIKI_FILMOW } from '../../wspolne/kronika/kronika.js';
import { zapiszJsonZKopia, zapiszTekstZKopia, usunZKopia, plikiFolderu, czytajTekstZ, czytajJsonZ, folderZ, tekstJson, dzis, IKONY_TYPOW, NAZWY_TYPOW } from './pliki-studia.js';
import { oknoRoznic } from './roznice.js';
import { zapytaj } from './okno.js';
import { esc } from './pomocnicze.js';
import { utworzMuzyke, STYLE_MUZYKI, czyStylMuzyki } from '../../wspolne/kronika/kronika-muzyka.js';
import { uchwytZeSciezki } from './folder.js';

const IKONY_KROKOW = { kamera: '◎', trasa: '⤳', napis: '💬', plansza: '▭', porownanie: '⚖', zdjecie: '🖼', film: '🎬', czekaj: '⏱', wyczysc: '⌫', rok: '📅' };
const NAZWY_KROKOW = {
  obiekt: 'Obiekt mapy', kamera: 'Kamera', trasa: 'Przelot po trasie', napis: 'Napis', plansza: 'Plansza', porownanie: 'Porównanie',
  zdjecie: 'Zdjęcie', film: 'Film', czekaj: 'Pauza', wyczysc: 'Wyczyść mapę', rok: 'Zmiana roku'
};
/** Katalogi mapy wczytane przez silnik (wspolne/ruchy.js, wspolne/symbole.js). */
const rodzajeRuchu = () => Object.entries(window.MojaMapaRuchy?.rodzaje ?? {});
const symboleMapy = () => Object.entries(window.MojaMapaSymbole?.symbole ?? {});
const opcjeRodzaju = (wybrany, pusta) => `<option value="">${esc(pusta)}</option>` + rodzajeRuchu()
  .map(([id, r]) => `<option value="${esc(id)}"${id === wybrany ? ' selected' : ''}>${esc(r.nazwa ?? id)}</option>`).join('');
const KAMERA_OBIEKTU = [['', 'automatycznie (gdy obiektu nie widać)'], ['true', 'zawsze przelot do obiektu'], ['false', 'kamera stoi'], ['sledz', 'jedzie za strzałką']];
const MAKS_COFNIEC = 60;
/** Mapy, na których można publikować kroniki: klucz mapy → folder kronik mapy (tam też spis.json i muzyka/). */
export const FOLDERY_PUBLIKACJI = { 'mapa-historyczna': 'mapa-historyczna/kroniki' };
const OPIS_SPISU = 'Kroniki opublikowane na mapie (przycisk „Kronika” na dolnym pasku). Plik zapisuje studio – edytor kroniki → „➡ Opublikuj na mapie” / „Usuń z mapy”; ręcznie go nie zmieniaj. Instrukcja: wspolne/kronika/CZYTAJ-MNIE.md';
/** Kronika w wersji na mapę: bez opisu „tylko dla Ciebie”, własna muzyka jako kopia w folderze kronik mapy (muzyka/<plik>). */
export function doPublikacji(d) {
  const p = structuredClone(d);
  delete p.opis;
  if (typeof p.muzyka === 'string' && !czyStylMuzyki(p.muzyka)) p.muzyka = `muzyka/${p.muzyka.split('/').pop()}`;
  for (const k of p.kroki ?? []) if ((k.typ === 'zdjecie' || k.typ === 'film') && typeof k.plik === 'string' && k.plik) k.plik = `media/${k.plik.split('/').pop()}`;
  return p;
}
/** Pliki, których używa kronika (muzyka i zdjęcia / filmy): [ścieżka w kronice…]. */
export function plikiKroniki(d) {
  const w = new Set();
  if (typeof d?.muzyka === 'string' && !czyStylMuzyki(d.muzyka)) w.add(d.muzyka);
  for (const k of d?.kroki ?? []) if ((k.typ === 'zdjecie' || k.typ === 'film') && typeof k.plik === 'string' && k.plik) w.add(k.plik);
  return [...w];
}
/** Miejsce kopii pliku kroniki na mapie: muzyka/<plik> albo media/<plik> (względem folderu kronik mapy). */
const naMapiePlik = s => `${PLIKI_ZDJEC.test(s) || PLIKI_FILMOW.test(s) ? 'media' : 'muzyka'}/${s.split('/').pop()}`;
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
export function czasKroniki(kroki, zmiana = 0) {
  let suma = 0, scena = 0;
  const cz = (v, d) => czasZeZmiana(Number(v) || d, zmiana);
  for (const k of kroki ?? []) {
    if (!k.razem) { suma += scena; scena = 0; }
    const po = Number(k.po) || 0;
    let t = 0;
    switch (rodzajKroku(k)) {
      case 'obiekt': t = (cz(k.czas, 6) + (k.kamera === false ? 0 : k.kamera === 'sledz' ? 1.4 : 0.9)) * ((Array.isArray(k.podziel) ? k.podziel.length : 0) + 1); break;
      case 'porownanie': t = cz(k.czas, 12); break;
      case 'kamera': t = Number(k.lot ?? 2.5) + 0.15; break;
      case 'trasa': t = cz(k.lot, 6) + 1.2; break;
      case 'napis': t = cz(k.czas, 5); break;
      case 'plansza': t = cz(k.czas, 5); break;
      case 'zdjecie': t = cz(k.czas, 7); break;
      case 'film': t = Number(k.czas) > 0 ? cz(k.czas, 10) : Number(k.do) > (Number(k.od) || 0) ? Number(k.do) - (Number(k.od) || 0) : 10; break;
      case 'czekaj': t = cz(k.czas, 2); break;
      case 'wyczysc': t = 0.4; break;
      case 'rok': t = 1.5; break;
    }
    scena = Math.max(scena, po + t);
  }
  return Math.round(suma + scena);
}
const zmianaTekst = z => (!z ? 'domyślnie' : `${z > 0 ? '+' : '−'}${Math.abs(z)} s na scenę`);
const czasTekst = s => (s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`);

/**
 * mapa, L – mapa Leaflet; rodzic – element na panel; klucz – mapa (mapa-historyczna…); folder – studio/kroniki
 * rok() / ustawRok(r) – rok mapy; obiektyRoku(r) → Promise<[obiekt…]>
 * korzen() – folder projektu; kopie – kopie zapasowe; ustawStan(tekst, rodzaj)
 * odtworz(dane, odSceny) – podgląd kroniki; kronikaTrwa() – czy kronika jest teraz odtwarzana
 * otworzWEdytorze(sciezka) – plik w edytorze kodu studia; przedOtwarciem() → Promise<bool> (np. zamknięcie Edytora studia)
 * naZapis() – po zapisie / usunięciu (np. odświeżenie listy kronik)
 * potencjal() → Promise z danymi okna „Potencjał” mapy (plansze porównań)
 * zestawyMapy() → Promise<[{ id, nazwa }]> – gotowe zestawy mapy (pole „Zestaw na mapie”)
 */
export function utworzEdytorKronik({ mapa, L, rodzic, klucz, folder, rok, ustawRok, obiektyRoku, korzen, kopie, ustawStan,
  odtworz, kronikaTrwa, otworzWEdytorze, przedOtwarciem = async () => true, naZapis = () => {}, potencjal = async () => null, zestawyMapy = async () => [] }) {
  let dane = null;                // scenariusz w edycji
  let sciezka = null;             // plik (null = jeszcze niezapisana kronika)
  let zapisany = '';              // tekst ostatnio zapisanej wersji (porównanie = niezapisane zmiany)
  let wybrany = -1;               // indeks rozwiniętego kroku
  let szukanie = false;           // otwarta wyszukiwarka obiektów
  let tryb = null;                // { rodzaj: 'trasa' | 'napis', punkty: [] }
  let cofnij = [], poprzedni = '';
  const obiekty = new Map();      // rok → Map(id → obiekt) | Promise
  const tekst = () => JSON.stringify(dane);
  const FOLDER_MUZYKI = `${folder}/muzyka`;
  let plikiMuzyki = [];
  let odsluch = null, odsluchGra = false;          // podgląd muzyki w edytorze (osobny od kroniki)
  async function przelaczOdsluch(wlacz = !odsluchGra) {
    odsluchGra = false;
    odsluch?.stop(true);
    if (wlacz && dane && dane.muzyka !== false) {
      const m = dane.muzyka ?? 'wbudowana';
      let zrodlo = m;
      if (!czyStylMuzyki(m)) {
        try { zrodlo = URL.createObjectURL(await (await uchwytZeSciezki(korzen(), m)).getFile()); }
        catch { ustawStan(`Kronika: nie ma pliku muzyki ${m}`, 'blad'); zrodlo = null; }
      }
      if (zrodlo) { odsluch ??= utworzMuzyke(); await odsluch.start(zrodlo); odsluchGra = true; }
    }
    const b = panel.querySelector('[data-ke="odsluch"]');
    if (b) { b.textContent = odsluchGra ? '■ Zatrzymaj' : '▶ Posłuchaj'; b.classList.toggle('aktywny', odsluchGra); }
  }           // pliki w folderze muzyki kronik (lista w polu „Muzyka”)
  const FOLDER_MEDIA = `${folder}/media`;
  let plikiMedia = [];            // zdjęcia i filmy w folderze studio/kroniki/media (lista w kroku „Zdjęcie” / „Film”)
  const podglady = new Map();     // ścieżka → adres blob: (miniatura w formularzu)
  async function wczytajMedia() {
    const p = await plikiFolderu(korzen(), FOLDER_MEDIA, n => PLIKI_ZDJEC.test(n) || PLIKI_FILMOW.test(n)).catch(() => []);
    const nowe = p.map(x => `${FOLDER_MEDIA}/${x.nazwa}`);
    if (nowe.join() !== plikiMedia.join()) { plikiMedia = nowe; rysuj(); }
  }
  function podglad(sciezka) {
    if (!sciezka) return null;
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
      nie: sciezka ? 'tej mapy nie da się jeszcze publikować' : 'najpierw zapisz kronikę (💾)',
      sprawdzam: 'sprawdzam…',
      blad: `⚠ ${esc(pub.blad ?? '')}`,
      brak: 'nieopublikowana – kronikę widzisz tylko w studiu',
      aktualna: `<b class="ke-pub-ok">opublikowana</b>${pub.wpis?.opublikowano ? ` (${esc(pub.wpis.opublikowano)})` : ''} – na mapie jest ta sama wersja`,
      nieaktualna: `<b class="ke-pub-stara">na mapie jest starsza wersja</b>${pub.wpis?.opublikowano ? ` (${esc(pub.wpis.opublikowano)})` : ''} – kliknij „Opublikuj”, żeby ją podmienić`
    }[s];
    el.querySelector('.ke-pub-stan').innerHTML = `🗺 Na mapie: ${opis}`;
    const op = el.querySelector('[data-ke="opublikuj"]');
    op.disabled = !sciezka || s === 'sprawdzam' || s === 'aktualna' || s === 'blad';
    op.textContent = s === 'nieaktualna' ? '➡ Opublikuj nową wersję' : '➡ Opublikuj na mapie';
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
    const n = nazwaKroniki();
    const doMapy = doPublikacji(dane);
    const sciezkaPub = sciezkaPublikacji();
    const stary = (await czytajTekstZ(k, sciezkaPub))?.tekst ?? '';
    const nowy = tekstJson(doMapy);
    const pr = przygotujScenariusz(doMapy);
    const wpis = { nazwa: n, plik: `${n}.json`, tytul: doMapy.tytul || n, rok: pr.rok ?? null };
    if (doMapy.zestaw) wpis.zestaw = doMapy.zestaw;
    Object.assign(wpis, { sceny: pr.sceny.length, czas: czasKroniki(doMapy.kroki, doMapy.zmianaCzasu), opublikowano: dzis() });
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
        <code>${esc(f)}/spis.json</code> (lista kronik mapy)${pliki.length ? `, kopie plików kroniki (muzyka, zdjęcia, filmy): ${pliki.map(p => `<code>${esc(f)}/${esc(naMapiePlik(p))}</code>`).join(', ')}` : ''}.
        Poprzednie wersje trafią do kopii zapasowych studia.</p>`,
      przyciski: [{ tekst: 'Anuluj', wartosc: null }, { tekst: '➡ Opublikuj', wartosc: 'tak', glowny: true }]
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
      const jej = plikiKroniki(plik?.dane).filter(p => /^(muzyka|media)\//.test(p));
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
  const panel = document.createElement('div');
  panel.id = 'studio-kronika-edytor';
  panel.className = 'panel atlas-panel atlas-lewy studio-edytor studio-kronika-ed';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Edytor kroniki');
  rodzic.append(panel);
  L.DomEvent.disableScrollPropagation(panel);
  L.DomEvent.disableClickPropagation(panel);

  if (!mapa.getPane('kronikaEd')) mapa.createPane('kronikaEd').style.zIndex = 620;
  const nakladka = L.layerGroup().addTo(mapa);
  const podpowiedz = document.createElement('div');
  podpowiedz.className = 'ke-tryb';
  podpowiedz.hidden = true;
  document.body.append(podpowiedz);
  L.DomEvent.disableClickPropagation(podpowiedz);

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
  function opisKroku(k, i) {
    const r = rodzajKroku(k);
    if (r === 'obiekt') {
      const mapaObiektow = obiektyZRoku(rokKroku(i));
      const o = mapaObiektow?.get(k.id);
      const brak = mapaObiektow && !o;
      return {
        ikona: o ? IKONY_TYPOW[o.typ] ?? '•' : '•',
        tytul: k.tytul || o?.nazwa || k.id || '(bez obiektu)',
        dol: brak ? `⚠ nie ma obiektu „${k.id}” w roku ${rokKroku(i) ?? '?'}` :
          [o ? NAZWY_TYPOW[o.typ] : 'wczytywanie…', `${Number(k.czas) || 6} s`, Array.isArray(k.odcinek) ? `odcinek: punkty ${+k.odcinek[0] + 1}–${+k.odcinek[1] + 1}` : '', k.podziel?.length ? `podzielona na ${k.podziel.length + 1} strzałki` : '', k.rodzajRuchu ? `wygląd: ${window.MojaMapaRuchy?.rodzaje?.[k.rodzajRuchu]?.nazwa ?? k.rodzajRuchu}` : '', k.kamera === 'sledz' ? 'kamera jedzie za strzałką' : k.kamera === true ? 'przelot kamery' : k.kamera === false ? 'kamera stoi' : '',
            k.dymek === false ? 'bez dymka' : ''].filter(Boolean).join(' · '),
        blad: brak
      };
    }
    if (r === 'kamera') return { ikona: IKONY_KROKOW.kamera, tytul: 'Kamera', dol: `${(+k.srodek?.[0]).toFixed(2)}, ${(+k.srodek?.[1]).toFixed(2)} · przybliżenie ${k.zoom} · ${Number(k.lot ?? 2.5) > 0 ? `przelot ${k.lot ?? 2.5} s` : 'od razu'}` };
    if (r === 'trasa') return { ikona: IKONY_KROKOW.trasa, tytul: 'Przelot po trasie', dol: `${k.trasa.length} punkty · ${Number(k.lot) || 6} s · przybliżenie ${k.zoomOd ?? 'obecne'} → ${k.zoom ?? 'bez zmiany'}` };
    if (r === 'napis') return { ikona: IKONY_KROKOW.napis, tytul: k.tytul || k.tekst || 'Napis', dol: `${Number(k.czas) || 5} s${k.symbol ? ` · symbol: ${window.MojaMapaSymbole?.symbole?.[k.symbol]?.nazwa ?? k.symbol}` : ''}${k.tytul && k.tekst ? ` · ${k.tekst}` : ''}` };
    if (r === 'zdjecie' || r === 'film') {
      const brak = !k.plik;
      const czasF = r === 'film' ? (Number(k.czas) > 0 ? `${k.czas} s` : Number(k.do) > 0 ? `fragment ${k.od ?? 0}–${k.do} s` : 'cały film') : `${Number(k.czas) || 7} s`;
      return { ikona: IKONY_KROKOW[r], tytul: k.tytul || (k.plik ? k.plik.split('/').pop() : NAZWY_KROKOW[r]),
        dol: brak ? '⚠ wybierz plik' : [k.pokaz === 'mapa' ? 'przy miejscu na mapie' : 'duża plansza', czasF, r === 'film' && k.dzwiek === false ? 'bez dźwięku' : '', k.zrodlo ? `źródło: ${k.zrodlo}` : '⚠ bez źródła'].filter(Boolean).join(' · '),
        blad: brak };
    }
    if (r === 'plansza') return { ikona: IKONY_KROKOW.plansza, tytul: k.tytul || 'Plansza', dol: `${Number(k.czas) || 5} s${k.podtytul ? ` · ${k.podtytul}` : ''}` };
    if (r === 'porownanie') {
      const reczne = k.zrodlo === 'reczne';
      const kto = reczne ? (k.strony ?? []).map(s => s?.nazwa || '?') : (k.panstwa ?? []);
      return { ikona: IKONY_KROKOW.porownanie, tytul: k.tytul || `Porównanie: ${kto.join(' i ') || '?'}`,
        dol: [kto.join(' vs '), reczne ? `wpisane ręcznie · ${k.wiersze?.length ?? 0} wiersze` : `dane mapy ${k.rok ?? ''} · ${k.wskazniki?.length ?? 0} wskaźniki`, `${Number(k.czas) || 12} s`].filter(Boolean).join(' · ') };
    }
    if (r === 'czekaj') return { ikona: IKONY_KROKOW.czekaj, tytul: 'Pauza', dol: `${Number(k.czas) || 2} s` };
    if (r === 'wyczysc') return { ikona: IKONY_KROKOW.wyczysc, tytul: 'Wyczyść mapę', dol: k.zostawObszary ? 'usuwa strzałki, znaczniki i dymki – zajęte obszary zostają' : 'usuwa wszystko, co narysowała kronika' };
    if (r === 'rok') return { ikona: IKONY_KROKOW.rok, tytul: `Rok ${k.rok ?? '?'}`, dol: k.tlo != null ? `obiekty z roku ${k.rok}, granice w tle z ${k.tlo}` : 'mapa przechodzi do tego roku' };
    return { ikona: '?', tytul: k.typ ?? '?', dol: 'nieznany krok', blad: true };
  }

  function odswiezNaglowek() {
    const n = panel.querySelector('.ke-stan');
    if (!n || !dane) return;
    const sceny = dane.kroki.filter((k, i) => !k.razem || i === 0).length;
    n.innerHTML = `${sceny} ${sceny === 1 ? 'scena' : sceny % 10 >= 2 && sceny % 10 <= 4 && !(sceny % 100 >= 12 && sceny % 100 <= 14) ? 'sceny' : 'scen'} · ok. ${czasTekst(czasKroniki(dane.kroki, dane.zmianaCzasu))}` +
      (brudny() ? ' · <b class="ke-niezapisana">niezapisana</b>' : ' · zapisana');
    panel.querySelector('[data-ke="zapisz"]').disabled = !brudny();
    panel.querySelector('[data-ke="cofnij"]').disabled = !cofnij.length && tekst() === poprzedni;
    const bledy = przygotujScenariusz(dane).bledy;
    const b = panel.querySelector('.ke-bledy');
    b.hidden = !bledy.length;
    b.innerHTML = bledy.length ? `⚠ ${bledy.map(esc).join('<br>⚠ ')}` : '';
    odswiezPublikacje();
  }

  function rysuj() {
    if (!dane) return;
    const przewin = panel.querySelector('.ke-sceny')?.scrollTop ?? 0;
    const kroki = dane.kroki;
    let nr = 0;
    panel.innerHTML = `
      <div class="atlas-naglowek"><svg class="atlas-ikona" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 5h16v12H4ZM2 21h20M8 9l3 2-3 2Zm5 0h4m-4 4h4"/></svg><strong>Edytor kroniki</strong>
        <button type="button" class="se-zamknij" data-ke="zamknij" title="Zamknij edytor kroniki" aria-label="Zamknij">
          <svg class="atlas-ikona" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M6 18 18 6"/></svg></button></div>
      <form class="punkt-formularz ke-meta" autocomplete="off" onsubmit="return false">
        <label>Tytuł <input data-meta="tytul" value="${esc(dane.tytul ?? '')}" placeholder="np. Bitwa o Anglię 1940"></label>
        <div class="pk-wiersz">
          <label>Rok startowy <input type="number" data-meta="rok" value="${esc(dane.rok ?? '')}" step="1"></label>
          <label>Mapa <input value="${esc({ 'mapa-historyczna': 'historyczna', 'mapa-historyczno-gospodarcza': 'gospodarcza', 'mapa-geograficzna': 'geograficzna' }[dane.mapa] ?? dane.mapa)}" disabled></label>
        </div>
        <div class="pk-wiersz">
          <label title="Granice państw pod kroniką z innego roku niż obiekty – np. 1940, żeby zajęcia z 1941 pojawiały się po kolei">Tło mapy (rok) <input type="number" data-meta="tlo" value="${esc(dane.tlo ?? '')}" step="1" placeholder="jak rok kroniki"></label>
          <label>Muzyka <select data-meta="muzyka">
            <optgroup label="Wbudowana (bez plików)">${STYLE_MUZYKI.map(s => `<option value="${s.id}"${(dane.muzyka ?? 'wbudowana') === s.id ? ' selected' : ''}>${esc(s.nazwa)}</option>`).join('')}</optgroup>
            <option value=""${dane.muzyka === false ? ' selected' : ''}>bez muzyki</option>
            ${plikiMuzyki.length ? `<optgroup label="Twoje pliki (${esc(FOLDER_MUZYKI)})">${plikiMuzyki.map(p => `<option value="${esc(p)}"${dane.muzyka === p ? ' selected' : ''}>${esc(p.split('/').pop())}</option>`).join('')}</optgroup>` : ''}
            ${typeof dane.muzyka === 'string' && !czyStylMuzyki(dane.muzyka) && !plikiMuzyki.includes(dane.muzyka) ? `<option selected value="${esc(dane.muzyka)}">${esc(dane.muzyka)} (brak pliku)</option>` : ''}
          </select></label>
        </div>
        <div class="ke-tempo" title="Wszystkie sceny naraz krócej albo dłużej – czasy wpisane w krokach się nie zmieniają">
          <span>Czas wszystkich scen</span>
          <button type="button" class="przycisk maly" data-tempo="-1" title="Każda scena o 1 s krócej"${(dane.zmianaCzasu ?? 0) <= ZMIANA_CZASU.min ? ' disabled' : ''}>− 1 s</button>
          <b class="ke-tempo-wartosc">${zmianaTekst(dane.zmianaCzasu)}</b>
          <button type="button" class="przycisk maly" data-tempo="1" title="Każda scena o 1 s dłużej"${(dane.zmianaCzasu ?? 0) >= ZMIANA_CZASU.max ? ' disabled' : ''}>+ 1 s</button>
          <button type="button" class="przycisk maly" data-tempo="0" title="Powrót do czasów domyślnych (wpisanych w krokach)"${dane.zmianaCzasu ? '' : ' disabled'}>↺ Domyślne</button>
        </div>
        <div class="ke-odsluch"><button type="button" class="przycisk maly${odsluchGra ? ' aktywny' : ''}" data-ke="odsluch" title="Posłuchaj wybranej muzyki bez odtwarzania kroniki"${dane.muzyka === false ? ' disabled' : ''}>${odsluchGra ? '■ Zatrzymaj' : '▶ Posłuchaj'}</button></div>
        <p class="wyciszony ke-rada-muzyki">Własna muzyka: wrzuć plik MP3 do folderu ${esc(FOLDER_MUZYKI)} – pojawi się na liście.</p>
        ${folderPublikacji() ? `<label title="Opublikowana kronika dostaje przycisk „▶ Kronika” w tym gotowym zestawie mapy (panel „Zestawy”)">Zestaw na mapie <select data-meta="zestaw">
          <option value="">— bez zestawu —</option>
          ${(zestawy ?? []).map(x => `<option value="${esc(x.id)}"${dane.zestaw === x.id ? ' selected' : ''}>${esc(x.nazwa ?? x.id)}</option>`).join('')}
          ${dane.zestaw && !(zestawy ?? []).some(x => x.id === dane.zestaw) ? `<option selected value="${esc(dane.zestaw)}">${esc(dane.zestaw)}${stanZestawow === 'ok' ? ' (nie ma takiego zestawu)' : ''}</option>` : ''}
        </select></label>` : ''}
        <label>Opis (tylko dla Ciebie) <textarea data-meta="opis" rows="2" placeholder="o czym jest ta kronika">${esc(dane.opis ?? '')}</textarea></label>
      </form>
      <p class="ke-stan wyciszony"></p>
      <div class="komunikat blad ke-bledy" hidden></div>
      <div class="punkt-przyciski ke-glowne">
        <button type="button" class="przycisk maly glowny" data-ke="zapisz" title="Zapisz w ${esc(sciezka ?? `${folder}/…`)} (Ctrl+S)">💾 Zapisz</button>
        <button type="button" class="przycisk maly" data-ke="graj" title="Odtwórz całą kronikę (✕ na pasku kroniki wraca do edytora)">▶ Odtwórz</button>
        <button type="button" class="przycisk maly" data-ke="cofnij" title="Cofnij ostatnią zmianę (Ctrl+Z poza polem tekstowym)">↶ Cofnij</button>
        <button type="button" class="przycisk maly" data-ke="json" title="Otwórz plik kroniki w edytorze kodu studia"${sciezka ? '' : ' disabled'}>{ } JSON</button>
        <button type="button" class="przycisk maly niebezpieczny" data-ke="usun" title="Usuń plik kroniki (z kopią zapasową)"${sciezka ? '' : ' disabled'}>🗑</button>
      </div>
      ${folderPublikacji() ? `<div class="ke-publikacja">
        <p class="ke-pub-stan wyciszony"></p>
        <div class="punkt-przyciski">
          <button type="button" class="przycisk maly" data-ke="opublikuj" title="Skopiuj kronikę na mapę historyczną – zobaczą ją wszyscy, którzy otworzą mapę (najpierw podgląd zmian)">➡ Opublikuj na mapie</button>
          <button type="button" class="przycisk maly niebezpieczny" data-ke="zdejmij" title="Usuń kronikę z mapy (kronika w studiu zostaje)">Usuń z mapy</button>
        </div></div>` : ''}
      <div class="ke-sceny" role="list">
        ${kroki.length ? kroki.map((k, i) => {
          const razem = k.razem && i > 0;
          if (!razem) nr++;
          const o = opisKroku(k, i);
          return `<div class="ke-krok${i === wybrany ? ' wybrany' : ''}${razem ? ' razem' : ''}${o.blad ? ' blad' : ''}" data-i="${i}" role="listitem">
            <div class="ke-wiersz">
              <span class="ke-nr" title="${razem ? 'Razem z poprzednią sceną' : `Scena ${nr}`}">${razem ? '↳' : nr}</span>
              <span class="ke-ikona">${o.ikona}</span>
              <button type="button" class="ke-opis" data-akcja="wybierz" title="${i === wybrany ? 'Zwiń' : 'Rozwiń i edytuj'}"><b>${esc(o.tytul)}</b><small>${esc(o.dol)}</small></button>
              <span class="ke-akcje">
                <button type="button" data-akcja="graj" title="Odtwórz od tej sceny">▶</button>
                <button type="button" data-akcja="gora" title="W górę"${i === 0 ? ' disabled' : ''}>↑</button>
                <button type="button" data-akcja="dol" title="W dół"${i === kroki.length - 1 ? ' disabled' : ''}>↓</button>
                <button type="button" data-akcja="kopiuj" title="Powiel krok">⧉</button>
                <button type="button" data-akcja="usun" title="Usuń krok">✕</button>
              </span>
            </div>
            ${i === wybrany ? formularz(k, i) : ''}
          </div>`;
        }).join('') : '<p class="sn-pusto">Kronika nie ma jeszcze kroków – dodaj pierwszy przyciskami poniżej.</p>'}
      </div>
      <div class="ke-dodaj">
        <div class="ke-dodaj-tytul">Dodaj ${wybrany >= 0 ? `po kroku ${wybrany + 1}` : 'na końcu'}</div>
        <div class="ke-dodaj-przyciski">
          <button type="button" class="przycisk maly${szukanie ? ' aktywny' : ''}" data-dodaj="obiekt" title="Ruch wojsk, wydarzenie albo obszar z mapy (albo kliknij obiekt na mapie i „＋ Dodaj do kroniki”)">${IKONY_TYPOW.ruch} Obiekt</button>
          <button type="button" class="przycisk maly" data-dodaj="kamera" title="Kamera w miejscu, które teraz widać na mapie">${IKONY_KROKOW.kamera} Kamera</button>
          <button type="button" class="przycisk maly" data-dodaj="trasa" title="Kamera płynie wzdłuż trasy – klikaj punkty na mapie">${IKONY_KROKOW.trasa} Przelot</button>
          <button type="button" class="przycisk maly" data-dodaj="napis" title="Dymek w miejscu wskazanym na mapie">${IKONY_KROKOW.napis} Napis</button>
          <button type="button" class="przycisk maly" data-dodaj="plansza" title="Plansza na środku ekranu: tytuł, podsumowanie">${IKONY_KROKOW.plansza} Plansza</button>
          <button type="button" class="przycisk maly" data-dodaj="porownanie" title="Plansza porównania dwóch państw (np. samoloty i czołgi) – dane z mapy albo wpisane ręcznie">${IKONY_KROKOW.porownanie} Porównanie</button>
          <button type="button" class="przycisk maly" data-dodaj="zdjecie" title="Zdjęcie: duża plansza na środku albo ramka przy miejscu na mapie (pliki z folderu ${esc(FOLDER_MEDIA)})">${IKONY_KROKOW.zdjecie} Zdjęcie</button>
          <button type="button" class="przycisk maly" data-dodaj="film" title="Krótki film: duża plansza albo ramka przy miejscu na mapie; muzyka kroniki na ten czas cichnie">${IKONY_KROKOW.film} Film</button>
          <button type="button" class="przycisk maly" data-dodaj="czekaj" title="Pauza w opowieści">${IKONY_KROKOW.czekaj} Pauza</button>
          <button type="button" class="przycisk maly" data-dodaj="wyczysc" title="Usuń z mapy wszystko, co narysowała kronika">${IKONY_KROKOW.wyczysc} Wyczyść</button>
          <button type="button" class="przycisk maly" data-dodaj="rok" title="Zmiana roku mapy (rok, który teraz jest na mapie)">${IKONY_KROKOW.rok} Rok</button>
        </div>
        ${szukanie ? `<div class="ke-szukaj">
          <div class="pk-wiersz">
            <input type="search" class="ke-szukaj-pole" placeholder="Szukaj w roku ${rok() ?? ''}: nazwa, data…" aria-label="Szukaj obiektu">
            <select class="ke-szukaj-typ" aria-label="Rodzaj obiektu"><option value="">wszystkie</option>${Object.entries(NAZWY_TYPOW).map(([t, n]) => `<option value="${t}">${esc(n)}</option>`).join('')}</select>
          </div>
          <div class="ps-wyniki ke-wyniki"></div>
          <p class="wyciszony ke-szukaj-rada">Albo kliknij obiekt na mapie – w jego oknie jest „＋ Dodaj do kroniki”.</p>
        </div>` : ''}
      </div>
      <p class="zrodlo">${sciezka ? `plik: ${esc(sciezka)}` : `nowa kronika – zapisze się w ${esc(folder)}/${esc(nazwaPliku(dane.tytul))}.json`}</p>`;
    panel.querySelector('.ke-sceny').scrollTop = przewin;
    odswiezNaglowek();
    if (szukanie) { wypelnijWyniki(); panel.querySelector('.ke-szukaj-pole')?.focus({ preventScroll: true }); }
    rysujNakladke();
  }

  // ---------- formularze kroków ----------
  const pole = (k, nazwa, etykieta, { typ = 'text', ph = '', krok = null, min = null, max = null, wiersze = 3 } = {}) => {
    const v = k[nazwa];
    const wart = v == null || v === false ? '' : v;
    const atr = `data-k="${nazwa}"${krok != null ? ` step="${krok}"` : ''}${min != null ? ` min="${min}"` : ''}${max != null ? ` max="${max}"` : ''}`;
    if (typ === 'textarea') return `<label>${etykieta} <textarea ${atr} rows="${wiersze}" placeholder="${esc(ph)}">${esc(wart)}</textarea></label>`;
    return `<label>${etykieta} <input type="${typ}" ${atr} value="${esc(wart)}" placeholder="${esc(ph)}"></label>`;
  };
  const punktPola = (k, nazwa, etykieta) => `<fieldset><legend>${etykieta}</legend><div class="pk-wiersz">
      <label>Szerokość <input type="number" data-k="${nazwa}" data-i="0" step="0.01" value="${esc(k[nazwa]?.[0] ?? '')}"></label>
      <label>Długość <input type="number" data-k="${nazwa}" data-i="1" step="0.01" value="${esc(k[nazwa]?.[1] ?? '')}"></label></div></fieldset>`;
  const wspolnePola = (k, i) => `<div class="pk-wiersz ke-wspolne">
      ${i > 0 ? `<label class="ke-check"><input type="checkbox" data-k="razem"${k.razem ? ' checked' : ''}> Razem z poprzednią sceną</label>` : ''}
      ${pole(k, 'po', 'Opóźnienie startu (s)', { typ: 'number', ph: '0', krok: 0.5, min: 0 })}</div>`;

  function formularz(k, i) {
    const r = rodzajKroku(k);
    const rokTu = rokKroku(i);
    const innyRok = rokTu != null && rokTu !== rok() ? `<p class="komunikat ostrzezenie">Ten krok dzieje się w roku ${rokTu}, a mapa pokazuje ${rok()}. <button type="button" class="link" data-akcja="dorok" data-rok="${rokTu}">Pokaż rok ${rokTu}</button></p>` : '';
    let tresc = '';
    if (r === 'obiekt') {
      const o = obiektyZRoku(rokTu)?.get(k.id);
      tresc = `
        <p class="ke-obiekt">${o ? `${IKONY_TYPOW[o.typ] ?? ''} <b>${esc(o.nazwa ?? k.id)}</b> <span class="wyciszony">· ${esc(NAZWY_TYPOW[o.typ] ?? o.typ)} · ${esc(o.data ?? '')}</span>` : `<span class="blad-tekst">Nie ma obiektu „${esc(k.id)}” w roku ${rokTu ?? '?'}.</span>`}
          <button type="button" class="link" data-akcja="pokazObiekt">🔍 Pokaż na mapie</button></p>
        ${pole(k, 'tytul', 'Tytuł w dymku', { ph: o?.nazwa ?? '' })}
        <div class="pk-wiersz">
          ${pole(k, 'data', 'Data w dymku', { ph: String(o?.data ?? '').replace(/\s*\(.*\)\s*$/, '') || 'z obiektu' })}
          <label class="ke-check"><input type="checkbox" data-k="bezDaty"${k.data === false ? ' checked' : ''}> bez daty</label>
        </div>
        ${pole(k, 'tekst', 'Tekst w dymku', { typ: 'textarea', ph: o ? krotkiOpis(o.opis) || 'pierwsze zdania opisu obiektu' : '', wiersze: 4 })}
        <div class="pk-wiersz">
          ${pole(k, 'czas', 'Czas sceny (s)', { typ: 'number', ph: '6', krok: 0.5, min: 0.5 })}
          <label class="ke-check"><input type="checkbox" data-k="dymek"${k.dymek === false ? '' : ' checked'}> dymek</label>
        </div>
        <fieldset><legend>Kamera</legend>
          <label>Ruch kamery <select data-k="kamera">${KAMERA_OBIEKTU.filter(([v]) => v !== 'sledz' || !o || o.typ === 'ruch' || o.typ === 'deportacja')
            .map(([v, n]) => `<option value="${v}"${String(k.kamera ?? '') === v ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
          <div class="pk-wiersz">
            ${pole(k, 'zoom', 'Przybliżenie', { typ: 'number', ph: k.kamera === 'sledz' ? 'obecne' : 'najwyżej 6', krok: 0.1, min: 2, max: 12 })}
            ${pole(k, 'lot', 'Czas przelotu (s)', { typ: 'number', ph: k.kamera === 'sledz' ? '1.4' : '1.8', krok: 0.1, min: 0 })}
          </div>
          <button type="button" class="link" data-akcja="zoomZWidoku">📷 Przybliżenie z obecnego widoku (${zaokr(mapa.getZoom(), 1)})</button>
        </fieldset>
        ${!o || o.typ === 'ruch' || o.typ === 'deportacja' ? pole(k, 'rysowanie', 'Rysowanie strzałki (s)', { typ: 'number', ph: '2.6', krok: 0.1, min: 0.3 }) : ''}
        ${o && (o.typ === 'ruch' || o.typ === 'deportacja') ? polaOdcinka(k, o) + polaPodzialu(k, o) : ''}
        ${!o || o.typ === 'obszar' ? pole(k, 'krycie', 'Krycie wypełnienia obszaru (0–1)', { typ: 'number', ph: '0.32', krok: 0.05, min: 0, max: 1 }) : ''}`;
    } else if (r === 'kamera') {
      tresc = `${punktPola(k, 'srodek', 'Środek widoku <span class="wyciszony">(albo przeciągnij ◎ na mapie)</span>')}
        <div class="pk-wiersz">
          ${pole(k, 'zoom', 'Przybliżenie', { typ: 'number', krok: 0.1, min: 2, max: 12 })}
          ${pole(k, 'lot', 'Czas przelotu (s)', { typ: 'number', ph: '2.5', krok: 0.1, min: 0 })}
        </div>
        <p class="wyciszony">Czas przelotu 0 = kamera od razu na miejscu.</p>
        <div class="punkt-przyciski">
          <button type="button" class="przycisk maly" data-akcja="zWidoku">📷 Ustaw z obecnego widoku</button>
          <button type="button" class="przycisk maly" data-akcja="pokazWidok">🔍 Pokaż ten widok</button>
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
          <button type="button" class="przycisk maly" data-akcja="trasaNaNowo">✏ Narysuj trasę od nowa</button>
          <button type="button" class="przycisk maly" data-akcja="zoomyZWidoku">📷 Oba przybliżenia z widoku</button>
        </div>`;
    } else if (r === 'napis') {
      tresc = `${pole(k, 'tytul', 'Tytuł', { ph: 'np. Moskwa' })}
        ${pole(k, 'tekst', 'Tekst', { typ: 'textarea', ph: 'krótki tekst w dymku' })}
        <div class="pk-wiersz">
          ${pole(k, 'czas', 'Czas (s)', { typ: 'number', ph: '5', krok: 0.5, min: 0.5 })}
          <label>Kolor paska <input type="color" data-k="kolor" value="${esc(/^#[0-9a-f]{6}$/i.test(k.kolor ?? '') ? k.kolor : '#efc686')}"></label>
        </div>
        <div class="pk-wiersz">
          <label>Symbol na mapie <select data-k="symbol"><option value="">bez symbolu (sam dymek)</option>${symboleMapy().map(([id, s]) => `<option value="${esc(id)}"${id === k.symbol ? ' selected' : ''}>${esc(s.nazwa ?? id)}</option>`).join('')}</select></label>
          ${k.symbol ? pole(k, 'rozmiar', 'Wielkość symbolu', { typ: 'number', ph: '1', krok: 0.1, min: 0.5, max: 2 }) : ''}
        </div>
        ${k.symbol ? '<p class="wyciszony">Symbol zostaje na mapie do końca roku kroniki (albo do kroku „Wyczyść”); kolor paska = kolor symbolu.</p>' : ''}
        ${punktPola(k, 'gdzie', 'Miejsce <span class="wyciszony">(albo przeciągnij 💬 na mapie)</span>')}
        <button type="button" class="link" data-akcja="gdzieNaNowo">📍 Wskaż miejsce na mapie</button>`;
    } else if (r === 'plansza') {
      tresc = `${pole(k, 'tytul', 'Tytuł', { ph: 'np. Koniec 1941 r.' })}
        ${pole(k, 'podtytul', 'Podtytuł', { ph: 'np. 22 czerwca 1941 r.' })}
        ${pole(k, 'tekst', 'Tekst', { typ: 'textarea', ph: 'podsumowanie (Enter = nowa linia)', wiersze: 4 })}
        ${pole(k, 'czas', 'Czas (s)', { typ: 'number', ph: '5', krok: 0.5, min: 0.5 })}`;
    } else if (r === 'zdjecie' || r === 'film') {
      const film = r === 'film';
      const pasujace = plikiMedia.filter(p => (film ? PLIKI_FILMOW : PLIKI_ZDJEC).test(p));
      const adres = podglad(k.plik);
      tresc = `<label>Plik <select data-k="plik"><option value="">— wybierz ${film ? 'film' : 'zdjęcie'} —</option>
          ${pasujace.map(p => `<option value="${esc(p)}"${p === k.plik ? ' selected' : ''}>${esc(p.split('/').pop())}</option>`).join('')}
          ${k.plik && !pasujace.includes(k.plik) ? `<option selected value="${esc(k.plik)}">${esc(k.plik)} (brak pliku)</option>` : ''}</select></label>
        ${adres && adres !== 'brak' ? (film ? `<video class="ke-podglad" src="${esc(adres)}" controls muted preload="metadata"></video>` : `<img class="ke-podglad" src="${esc(adres)}" alt="">`) : ''}
        <p class="wyciszony ke-rada-muzyki">Wrzuć ${film ? 'film (MP4 albo WebM, najlepiej krótki – do 1 min)' : 'zdjęcie (JPG, PNG albo WebP)'} do folderu ${esc(FOLDER_MEDIA)} – pojawi się na liście.</p>
        ${pole(k, 'tytul', 'Tytuł', { ph: film ? 'np. Ostrzał Westerplatte' : 'np. Żołnierze na Westerplatte' })}
        ${pole(k, 'podpis', 'Podpis', { typ: 'textarea', ph: 'co widać, kiedy i gdzie', wiersze: 2 })}
        ${pole(k, 'zrodlo', 'Źródło (autor, archiwum, licencja)', { ph: 'np. Narodowe Archiwum Cyfrowe, domena publiczna' })}
        <div class="pk-wiersz">
          <label>Pokaż <select data-k="pokaz"><option value=""${k.pokaz !== 'mapa' ? ' selected' : ''}>dużo – plansza na środku</option><option value="mapa"${k.pokaz === 'mapa' ? ' selected' : ''}>przy miejscu na mapie</option></select></label>
          ${pole(k, 'czas', film ? 'Czas (s, puste = cały film)' : 'Czas (s)', { typ: 'number', ph: film ? 'cały film' : '7', krok: 0.5, min: 0.5 })}
        </div>
        ${film ? `<div class="pk-wiersz">
          ${pole(k, 'od', 'Od sekundy', { typ: 'number', ph: '0', krok: 0.5, min: 0 })}
          ${pole(k, 'do', 'Do sekundy', { typ: 'number', ph: 'do końca', krok: 0.5, min: 0 })}
        </div>
        <label class="ke-check"><input type="checkbox" data-k="dzwiek"${k.dzwiek === false ? '' : ' checked'}> dźwięk filmu (muzyka kroniki na ten czas cichnie)</label>`
        : `<label class="ke-check"><input type="checkbox" data-k="ruch"${k.ruch === false ? '' : ' checked'}> powolne przybliżanie zdjęcia</label>`}
        ${k.pokaz === 'mapa' ? `${punktPola(k, 'gdzie', 'Miejsce <span class="wyciszony">(albo przeciągnij 📷 na mapie)</span>')}
          <button type="button" class="link" data-akcja="gdzieNaNowo">📍 Wskaż miejsce na mapie</button>` : ''}`;
    } else if (r === 'porownanie') {
      tresc = polaPorownania(k);
    } else if (r === 'czekaj') {
      tresc = pole(k, 'czas', 'Czas pauzy (s)', { typ: 'number', ph: '2', krok: 0.5, min: 0.5 });
    } else if (r === 'rok') {
      tresc = `<div class="pk-wiersz">${pole(k, 'rok', 'Rok obiektów', { typ: 'number', krok: 1 })}${pole(k, 'tlo', 'Tło mapy (rok)', { typ: 'number', krok: 1, ph: 'ten sam' })}</div>
        <p class="wyciszony">Zmiana roku czyści też wszystko, co kronika narysowała wcześniej. „Tło mapy” – granice państw z innego roku (np. z roku przed wydarzeniami).</p>`;
    } else if (r === 'wyczysc') {
      tresc = `<p class="wyciszony">Ten krok usuwa z mapy strzałki, punkty, obszary i dymki narysowane wcześniej przez kronikę.</p>
        <label class="ke-check"><input type="checkbox" data-k="zostawObszary"${k.zostawObszary ? ' checked' : ''}> zostaw obszary (np. zajęte ziemie, gdy tło mapy jest z wcześniejszego roku)</label>`;
    }
    return `<form class="punkt-formularz ke-forma" autocomplete="off" onsubmit="return false">${innyRok}${tresc}${wspolnePola(k, i)}</form>`;
  }

  /** Odcinek strzałki (tylko część trasy w tej scenie) i jej wygląd w kronice. */
  function polaOdcinka(k, o) {
    const pkt = o.pkt ?? [];
    const od = Array.isArray(k.odcinek) ? +k.odcinek[0] : 0, doP = Array.isArray(k.odcinek) ? +k.odcinek[1] : pkt.length - 1;
    const opcje = (wyb, z, doN) => pkt.map((p, n) => n >= z && n <= doN ? `<option value="${n}"${n === wyb ? ' selected' : ''}>punkt ${n + 1}</option>` : '').join('');
    return `<fieldset class="ke-odcinek"><legend>Odcinek i wygląd <span class="wyciszony">(tylko w kronice – mapa się nie zmienia)</span></legend>
      ${o.typ === 'ruch' ? `<label>Wygląd strzałki (rodzaj ruchu) <select data-k="rodzajRuchu">${opcjeRodzaju(k.rodzajRuchu ?? '', `jak na mapie${o.rodzajRuchu ? ` (${window.MojaMapaRuchy?.rodzaje?.[o.rodzajRuchu]?.nazwa ?? o.rodzajRuchu})` : ''}`)}</select></label>` : ''}
      ${pkt.length >= 3 ? `<p class="wyciszony">Strzałkę można opowiedzieć w kilku scenach: ta scena rysuje punkty od–do, a następna (przycisk niżej) dalszy ciąg. Między nimi wstaw np. znacznik bitwy.</p>
      <div class="pk-wiersz">
        <label>Od punktu <select data-k="odcinek" data-i="0">${opcje(od, 0, pkt.length - 2)}</select></label>
        <label>Do punktu <select data-k="odcinek" data-i="1">${opcje(doP, 1, pkt.length - 1)}</select></label>
      </div>
      ${doP < pkt.length - 1 ? '<button type="button" class="przycisk maly" data-akcja="dalszyOdcinek">➕ Dalszy odcinek tej strzałki (nowa scena)</button>' : ''}` : ''}
    </fieldset>`;
  }

  /** Podział strzałki: punkty trasy, w których strzałka się kończy i zaczyna następna; każda część ma swój dymek. */
  function polaPodzialu(k, o) {
    const pkt = odcinekTrasy(o, k);
    const przes = Array.isArray(k.odcinek) ? +k.odcinek[0] : 0;           // numer pierwszego punktu odcinka na całej trasie
    if (pkt.length < 3) return '';
    const podziel = new Set((k.podziel ?? []).map(Number));
    const czesci = podzielTrase(pkt, k.podziel);
    return `<fieldset class="ke-podzial"><legend>Podział strzałki <span class="wyciszony">(tylko w kronice – mapa się nie zmienia)</span></legend>
      <p class="wyciszony">Zaznacz punkt trasy (numery widać na mapie), w którym kończy się jedna strzałka i zaczyna następna.</p>
      <div class="ke-punkty">${pkt.slice(1, -1).map((p, n) => `<label class="ke-check"><input type="checkbox" data-k="podziel" data-p="${n + 1}"${podziel.has(n + 1) ? ' checked' : ''}> punkt ${przes + n + 2}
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
          <div class="pk-wiersz">${w('data', 'Data', { ph: n ? 'bez daty' : 'z obiektu' })}${w('czas', 'Czas (s)', { typ: 'number', ph: String(Number(k.czas) || 6) })}</div>
          ${w('tekst', 'Tekst w dymku', { typ: 'textarea', ph: n ? 'bez tekstu' : 'z obiektu' })}</div>`;
      }).join('') : ''}</fieldset>`;
  }

  /** Plansza porównania: dane z okna „Potencjał” mapy (rok, dwa państwa, wskaźniki) albo wpisane ręcznie. */
  function polaPorownania(k) {
    const reczne = k.zrodlo === 'reczne';
    let tresc = `${pole(k, 'tytul', 'Tytuł', { ph: reczne ? 'np. Lotnictwo w bitwie o Anglię' : 'np. Siły Niemiec i ZSRR w 1941 r.' })}
      ${pole(k, 'podtytul', 'Podtytuł', { ph: 'np. czerwiec 1941 r.' })}
      <div class="pk-wiersz">
        <label>Dane <select data-k="zrodlo"><option value="dane"${reczne ? '' : ' selected'}>automatycznie – z „Potencjału” mapy</option><option value="reczne"${reczne ? ' selected' : ''}>wpisane ręcznie</option></select></label>
        ${pole(k, 'czas', 'Czas (s)', { typ: 'number', ph: '12', krok: 0.5, min: 2 })}
      </div>`;
    if (reczne) {
      const s = i => k.strony?.[i] ?? {};
      tresc += `<fieldset><legend>Strony</legend>${[0, 1].map(i => `<div class="pk-wiersz">
          <label>${i ? 'Strona B' : 'Strona A'} <input data-k="strony" data-i="${i}" data-pole="nazwa" value="${esc(s(i).nazwa ?? '')}" placeholder="${i ? 'np. Wielka Brytania' : 'np. Niemcy'}"></label>
          <label class="ke-kolor">Kolor <input type="color" data-k="strony" data-i="${i}" data-pole="kolor" value="${esc(/^#[0-9a-f]{6}$/i.test(s(i).kolor ?? '') ? s(i).kolor : i ? '#4a90e2' : '#e5534b')}"></label></div>`).join('')}</fieldset>
        <fieldset><legend>Wiersze <span class="wyciszony">(liczby: pasek rośnie do większej z dwóch)</span></legend>
          ${(k.wiersze ?? []).map((w, n) => `<div class="ke-wiersz-por">
            <input data-k="wiersze" data-w="${n}" data-pole="nazwa" value="${esc(w.nazwa ?? '')}" placeholder="co (np. Samoloty)" aria-label="Nazwa wiersza ${n + 1}">
            <input data-k="wiersze" data-w="${n}" data-pole="a" value="${esc(w.a ?? '')}" placeholder="A" aria-label="Wartość A">
            <input data-k="wiersze" data-w="${n}" data-pole="b" value="${esc(w.b ?? '')}" placeholder="B" aria-label="Wartość B">
            <input data-k="wiersze" data-w="${n}" data-pole="jednostka" value="${esc(w.jednostka ?? '')}" placeholder="uwaga" aria-label="Jednostka lub uwaga">
            <button type="button" class="ke-usun-wiersz" data-akcja="usunWiersz" data-w="${n}" title="Usuń wiersz">✕</button></div>`).join('')}
          <button type="button" class="przycisk maly" data-akcja="dodajWiersz">＋ Wiersz</button>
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
    const wybor = i => `<label>${i ? 'Państwo B' : 'Państwo A'} <select data-k="panstwa" data-i="${i}"><option value="">—</option>${kraje.map(x => `<option${k.panstwa?.[i] === x.nazwa ? ' selected' : ''}>${esc(x.nazwa)}</option>`).join('')}</select></label>`;
    const ab = (k.panstwa ?? []).map(n => kraje.find(x => x.nazwa === n));
    const uzywane = new Set(kraje.flatMap(x => Object.keys(x.liczby ?? {})));
    const wybrane = new Set(k.wskazniki ?? []);
    tresc += `<div class="pk-wiersz">
        <label>Rok danych <select data-k="rok">${lata.map(x => `<option${x === r ? ' selected' : ''}>${x}</option>`).join('')}${lata.includes(r) ? '' : `<option selected value="${esc(r)}">${esc(r || '—')} (brak danych)</option>`}</select></label>
      </div>
      <div class="pk-wiersz">${wybor(0)}${wybor(1)}</div>
      <fieldset><legend>Co porównać</legend><div class="ke-wskazniki">${(p.wskazniki ?? []).filter(w => uzywane.has(w.id)).map(w => {
        const brak = ab.filter(Boolean).filter(x => x.liczby?.[w.id] == null).map(x => x.nazwa);
        return `<label class="ke-check${brak.length ? ' ke-brak' : ''}"><input type="checkbox" data-k="wskazniki" data-w="${esc(w.id)}"${wybrane.has(w.id) ? ' checked' : ''}> ${esc(w.nazwa)}${brak.length ? ` <span class="wyciszony">(brak: ${esc(brak.join(', '))})</span>` : ''}</label>`;
      }).join('')}</div></fieldset>
      <p class="wyciszony">Liczby z pliku mapy-historycznej/dane/potencjal.json (okno „📊 Potencjał”); przedziały „od–do” pokazują się jako pasek pełny + kreskowany.</p>`;
    return tresc;
  }

  /** Wartość pola formularza → krok (puste pole = wartość domyślna, czyli brak klucza). */
  function zPola(el) {
    const i = +el.closest('.ke-krok').dataset.i;
    const k = dane.kroki[i];
    const n = el.dataset.k;
    if (!k || !n) return null;
    if (n === 'razem') { if (el.checked) k.razem = true; else delete k.razem; return { i, uklad: true }; }
    if (n === 'zostawObszary') { if (el.checked) k.zostawObszary = true; else delete k.zostawObszary; return { i }; }
    if (n === 'dymek') { if (el.checked) delete k.dymek; else k.dymek = false; return { i }; }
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
        k.strony ??= (k.panstwa ?? []).length === 2 ? k.panstwa.map(x => ({ nazwa: x })) : [{ nazwa: '' }, { nazwa: '' }];
        k.wiersze ??= [{ nazwa: '', a: '', b: '' }];
      } else {
        k.rok ??= 1941;
        k.panstwa ??= [];
        k.wskazniki ??= [...WSKAZNIKI_STARTOWE];
      }
      return { i, uklad: true };
    }
    if (n === 'panstwa') {
      k.panstwa = [k.panstwa?.[0] ?? '', k.panstwa?.[1] ?? ''];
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
      if (el.value === '') delete s[el.dataset.pole]; else s[el.dataset.pole] = el.value;
      return { i };
    }
    if (n === 'wiersze') {
      const w = k.wiersze?.[+el.dataset.w];
      if (w) w[el.dataset.pole] = el.value;
      return { i };
    }
    if (n === 'rok' && k.typ === 'porownanie') { k.rok = +el.value; return { i, uklad: true }; }
    if (n === 'odcinek') {
      const o = obiektyZRoku(rokKroku(i))?.get(k.id);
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
    const w = panel.querySelector(`.ke-krok[data-i="${i}"]`);
    if (!w) return;
    const o = opisKroku(dane.kroki[i], i);
    w.querySelector('.ke-opis b').textContent = o.tytul;
    w.querySelector('.ke-opis small').textContent = o.dol;
    w.classList.toggle('blad', !!o.blad);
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
    zatwierdz();
    rysuj();
    panel.querySelector('.ke-krok.wybrany')?.scrollIntoView({ block: 'nearest' });
    if (nowe.length > 1) ustawStan(`Kronika: obiekt jest z roku ${zRokiem}, więc przed nim dodano krok „Rok ${zRokiem}”.`);
  }
  function dodajObiekt(o, r) {
    const k = { typ: 'obiekt', id: o.id };
    if (o.typ === 'obszar') k.kamera = true;
    wstaw(k, { zRokiem: r });
    ustawStan(`Kronika: dodano „${o.nazwa ?? o.id}”.`);
  }
  const widokTeraz = () => ({ srodek: [zaokr(mapa.getCenter().lat, 3), zaokr(mapa.getCenter().lng, 3)], zoom: zaokr(mapa.getZoom(), 1) });

  async function akcjaKroku(akcja, i, el) {
    const k = dane.kroki[i];
    switch (akcja) {
      case 'wybierz': wybrany = wybrany === i ? -1 : i; anulujTryb(); rysuj(); return;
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
        if (dane.kroki[0]?.razem) delete dane.kroki[0].razem;
        if (wybrany === i) wybrany = -1; else if (wybrany > i) wybrany--;
        zatwierdz(); rysuj();
        ustawStan('Kronika: krok usunięty (↶ Cofnij przywraca).');
        return;
      case 'graj': return graj(scenaKroku(i));
      case 'dorok': await ustawRok(+el.dataset.rok); rysuj(); return;
      case 'zWidoku': Object.assign(k, widokTeraz()); zatwierdz(); rysuj(); return;
      case 'pokazWidok': if (Array.isArray(k.srodek)) mapa.flyTo(k.srodek, +k.zoom || mapa.getZoom(), { duration: 0.8 }); return;
      case 'zoomZWidoku': k.zoom = zaokr(mapa.getZoom(), 1); zatwierdz(); rysuj(); return;
      case 'zoomyZWidoku': k.zoomOd = zaokr(mapa.getZoom(), 1); k.zoom = k.zoomOd; zatwierdz(); rysuj(); return;
      case 'dodajWiersz': (k.wiersze ??= []).push({ nazwa: '', a: '', b: '' }); zatwierdz(); rysuj(); panel.querySelector(`.ke-krok.wybrany [data-w="${k.wiersze.length - 1}"]`)?.focus(); return;
      case 'usunWiersz': k.wiersze?.splice(+el.dataset.w, 1); zatwierdz(); rysuj(); return;
      case 'trasaNaNowo': zacznijTryb('trasa', i); return;
      case 'dalszyOdcinek': {
        const o = obiektyZRoku(rokKroku(i))?.get(k.id);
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
        panel.querySelector('.ke-krok.wybrany')?.scrollIntoView({ block: 'nearest' });
        return;
      }
      case 'gdzieNaNowo': zacznijTryb('napis', i); return;
      case 'pokazObiekt': {
        const o = obiektyZRoku(rokKroku(i))?.get(k.id);
        const pts = o?.pkt ?? (Number.isFinite(o?.lat) ? [[o.lat, o.lng]] : null);
        if (rokKroku(i) !== rok()) await ustawRok(rokKroku(i));
        if (pts) mapa.flyToBounds(L.latLngBounds(pts), { padding: [60, 60], maxZoom: 6, duration: 0.8 });
        else ustawStan('Kronika: obszar pokaże się na mapie w roku tego kroku (kształt liczy silnik mapy).');
      }
    }
  }

  // ---------- wyszukiwarka obiektów ----------
  function wypelnijWyniki() {
    const w = panel.querySelector('.ke-wyniki');
    if (!w) return;
    const r = rok();
    const zbior = obiektyZRoku(r);
    if (!zbior) { w.innerHTML = '<p class="sn-pusto">Wczytywanie obiektów roku…</p>'; return; }
    const q = panel.querySelector('.ke-szukaj-pole').value.trim().toLowerCase();
    const typ = panel.querySelector('.ke-szukaj-typ').value;
    const lista = [...zbior.values()].filter(o => (!typ || o.typ === typ) &&
      (!q || `${o.nazwa ?? ''} ${o.data ?? ''} ${o.id}`.toLowerCase().includes(q)));
    w.innerHTML = lista.slice(0, 80).map(o => `<button type="button" class="ps-wynik" data-obiekt="${esc(o.id)}" title="Dodaj do kroniki">
        <span class="ps-ikona">${IKONY_TYPOW[o.typ] ?? '•'}</span><span><b>${esc(o.nazwa ?? o.id)}</b><br><small class="wyciszony">${esc(String(o.data ?? '').slice(0, 70))}</small></span></button>`).join('') +
      (lista.length > 80 ? `<p class="sn-pusto">…i jeszcze ${lista.length - 80} – wpisz dokładniej.</p>` : '') +
      (!lista.length ? `<p class="sn-pusto">Nic nie znaleziono w roku ${r}.</p>` : '');
  }

  // ---------- tryby na mapie: trasa, miejsce napisu ----------
  function zacznijTryb(rodzaj, i = null) {
    anulujTryb();
    tryb = { rodzaj, i, punkty: [] };
    mapa.getContainer().classList.add('tryb-dodawania');
    pokazPodpowiedz();
    rysujNakladke();
  }
  function pokazPodpowiedz() {
    if (!tryb) { podpowiedz.hidden = true; return; }
    podpowiedz.hidden = false;
    podpowiedz.innerHTML = tryb.rodzaj === 'trasa'
      ? `<b>Przelot kamery:</b> klikaj kolejne punkty trasy (${tryb.punkty.length}) · <kbd>Enter</kbd> gotowe · <kbd>Backspace</kbd> cofnij punkt · <kbd>Esc</kbd> anuluj
         <button type="button" class="przycisk maly glowny" data-tryb="gotowe"${tryb.punkty.length < 2 ? ' disabled' : ''}>Gotowe</button> <button type="button" class="przycisk maly" data-tryb="anuluj">Anuluj</button>`
      : `<b>Napis:</b> kliknij miejsce na mapie · <kbd>Esc</kbd> anuluj <button type="button" class="przycisk maly" data-tryb="anuluj">Anuluj</button>`;
  }
  function anulujTryb() {
    if (!tryb) return;
    tryb = null;
    mapa.getContainer().classList.remove('tryb-dodawania');
    pokazPodpowiedz();
    rysujNakladke();
  }
  function zakonczTrase() {
    if (!tryb || tryb.rodzaj !== 'trasa' || tryb.punkty.length < 2) return;
    const trasa = tryb.punkty.map(p => [zaokr(p.lat, 3), zaokr(p.lng, 3)]);
    const i = tryb.i;
    anulujTryb();
    if (i != null && dane.kroki[i]) { dane.kroki[i].trasa = trasa; zatwierdz(); rysuj(); return; }
    const z = zaokr(mapa.getZoom(), 1);
    wstaw({ typ: 'kamera', trasa, zoomOd: z, zoom: z, lot: 6 });
  }
  function klikWTrybie(ll) {
    if (tryb.rodzaj === 'trasa') { tryb.punkty.push(ll); pokazPodpowiedz(); rysujNakladke(); return; }
    const gdzie = [zaokr(ll.lat, 3), zaokr(ll.lng, 3)];
    const i = tryb.i;
    anulujTryb();
    if (i != null && dane.kroki[i]) { dane.kroki[i].gdzie = gdzie; zatwierdz(); rysuj(); return; }
    wstaw({ typ: 'napis', gdzie, tytul: '', tekst: '', czas: 5 });
    panel.querySelector('.ke-krok.wybrany [data-k="tytul"]')?.focus();
  }

  // ---------- nakładka na mapie (wybrany krok) ----------
  const ikonaNakladki = (html, klasa = '') => L.divIcon({ className: `ke-znak ${klasa}`, iconSize: [28, 28], iconAnchor: [14, 14], html });
  function rysujNakladke() {
    nakladka.clearLayers();
    if (panel.hidden || !dane) return;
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
    if (r === 'kamera' && Array.isArray(k.srodek)) przeciagany(k.srodek, '◎', p => { k.srodek = p; }, 'kamera').bindTooltip(`Kamera · przybliżenie ${k.zoom}`, { direction: 'top', offset: [0, -14] });
    if ((r === 'zdjecie' || r === 'film') && k.pokaz === 'mapa' && Array.isArray(k.gdzie)) przeciagany(k.gdzie, r === 'film' ? '🎬' : '📷', p => { k.gdzie = p; }, 'napis').bindTooltip(k.tytul || NAZWY_KROKOW[r], { direction: 'top', offset: [0, -14] });
    if (r === 'napis' && Array.isArray(k.gdzie)) przeciagany(k.gdzie, '💬', p => { k.gdzie = p; }, 'napis').bindTooltip(k.tytul || 'Napis', { direction: 'top', offset: [0, -14] });
    if (r === 'obiekt') {                 // ruch: numery punktów trasy (podział strzałki), punkty podziału wyróżnione
      const o = obiektyZRoku(rokKroku(wybrany))?.get(k.id);
      if ((o?.typ === 'ruch' || o?.typ === 'deportacja') && (o.pkt?.length ?? 0) >= 3 && rokKroku(wybrany) === rok()) {
        const przes = Array.isArray(k.odcinek) ? +k.odcinek[0] : 0, kon = Array.isArray(k.odcinek) ? +k.odcinek[1] : o.pkt.length - 1;
        const ciecia = new Set((k.podziel ?? []).map(x => +x + przes));
        o.pkt.forEach((p, n) => L.marker(p, { pane: 'kronikaEd', interactive: false, keyboard: false,
          icon: ikonaNakladki(`<b>${n + 1}</b>`, `punkt-trasy${ciecia.has(n) ? ' podzial' : ''}${n < przes || n > kon ? ' poza' : ''}`) }).addTo(nakladka));
      }
    }
    if (r === 'trasa') {
      L.polyline(k.trasa, { pane: 'kronikaEd', color: '#efc686', weight: 3, dashArray: '8 6', interactive: false }).addTo(nakladka);
      k.trasa.forEach((p, n) => przeciagany(p, `<b>${n + 1}</b>`, q => { k.trasa[n] = q; }));
    }
  }

  // ---------- zdarzenia ----------
  panel.addEventListener('click', async e => {
    const ke = e.target.closest('[data-ke]')?.dataset.ke;
    if (ke === 'zamknij') { zamknij(); return; }
    if (ke === 'zapisz') { zapisz(); return; }
    if (ke === 'graj') { graj(0); return; }
    if (ke === 'cofnij') { wycofaj(); return; }
    if (ke === 'json') { if (sciezka) otworzWEdytorze(sciezka); return; }
    if (ke === 'usun') { usunPlik(); return; }
    if (ke === 'odsluch') { przelaczOdsluch(); return; }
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
      if (d === 'obiekt') { szukanie = !szukanie; rysuj(); return; }
      if (d === 'kamera') { wstaw({ typ: 'kamera', ...widokTeraz(), lot: 2.5 }); return; }
      if (d === 'trasa') { zacznijTryb('trasa'); return; }
      if (d === 'napis') { zacznijTryb('napis'); return; }
      if (d === 'zdjecie' || d === 'film') {
        wczytajMedia();
        const pierwszy = plikiMedia.find(p => (d === 'film' ? PLIKI_FILMOW : PLIKI_ZDJEC).test(p));
        wstaw({ typ: d, ...(pierwszy ? { plik: pierwszy } : {}), tytul: '', podpis: '', zrodlo: '', ...(d === 'zdjecie' ? { czas: 7 } : {}) });
        if (!pierwszy) ustawStan(`Kronika: wrzuć ${d === 'film' ? 'film' : 'zdjęcie'} do folderu ${FOLDER_MEDIA} i wybierz go w polu „Plik”.`);
        return;
      }
      if (d === 'plansza') { wstaw({ typ: 'plansza', tytul: '', tekst: '', czas: 5 }); panel.querySelector('.ke-krok.wybrany [data-k="tytul"]')?.focus(); return; }
      if (d === 'porownanie') {
        const r = rok() >= 1939 && rok() <= 1943 ? rok() : 1941;
        const kraje = wczytajPotencjal()?.lata?.[r]?.panstwa?.map(x => x.nazwa) ?? [];
        const para = ['Niemcy', 'ZSRR'].every(n => kraje.includes(n)) ? ['Niemcy', 'ZSRR'] : kraje.slice(0, 2);
        wstaw({ typ: 'porownanie', zrodlo: 'dane', rok: r, panstwa: para, wskazniki: [...WSKAZNIKI_STARTOWE], czas: 12 });
        return;
      }
      if (d === 'czekaj') { wstaw({ typ: 'czekaj', czas: 2 }); return; }
      if (d === 'wyczysc') { wstaw({ typ: 'wyczysc' }); return; }
      if (d === 'rok') { wstaw({ typ: 'rok', rok: rok() }); return; }
    }
    const wynik = e.target.closest('[data-obiekt]');
    if (wynik) { const o = obiektyZRoku(rok())?.get(wynik.dataset.obiekt); if (o) dodajObiekt(o, rok()); return; }
    const a = e.target.closest('[data-akcja]');
    if (a) akcjaKroku(a.dataset.akcja, +a.closest('.ke-krok')?.dataset.i, a);
  });
  panel.addEventListener('input', e => {
    const el = e.target;
    if (el.closest('.ke-szukaj')) { wypelnijWyniki(); return; }
    if (el.dataset.meta) {
      const n = el.dataset.meta;
      if (n === 'rok' || n === 'tlo') { const x = parseInt(el.value, 10); if (Number.isInteger(x)) dane[n] = x; else delete dane[n]; }
      else if (n === 'zestaw') { if (el.value) dane.zestaw = el.value; else delete dane.zestaw; }
      else if (n === 'muzyka') {
        if (el.value === 'wbudowana') delete dane.muzyka; else dane.muzyka = el.value || false;
        const b = panel.querySelector('[data-ke="odsluch"]');
        if (b) b.disabled = dane.muzyka === false;
        if (odsluchGra || dane.muzyka === false) przelaczOdsluch(odsluchGra && dane.muzyka !== false);   // słuchana muzyka zmienia się od razu
      }
      else dane[n] = el.value;
      odswiezNaglowek();
      if (n === 'tytul' && !sciezka) panel.querySelector('.zrodlo').textContent = `nowa kronika – zapisze się w ${folder}/${nazwaPliku(dane.tytul)}.json`;
      return;
    }
    if (el.dataset.k && el.type !== 'checkbox' && el.tagName !== 'SELECT') { const w = zPola(el); if (w) { odswiezWiersz(w.i); odswiezNaglowek(); } }
  });
  panel.addEventListener('change', e => {
    const el = e.target;
    if (el.closest('.ke-szukaj')) { wypelnijWyniki(); return; }
    if (el.dataset.meta) { zatwierdz(); if (el.dataset.meta === 'rok') rysuj(); return; }
    if (!el.dataset.k) return;
    const w = zPola(el);
    zatwierdz();
    if (w?.uklad) rysuj(); else if (w) { odswiezWiersz(w.i); rysujNakladke(); }
  });
  panel.addEventListener('keydown', e => {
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

  // „＋ Dodaj do kroniki” w oknie obiektu mapy (okno silnika: #okno-obiektu, tytuł w <h2>)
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
      el.textContent = '＋ Dodaj do kroniki';
      el.title = `Dodaj „${nazwa}” jako krok kroniki „${dane.tytul ?? ''}”`;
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
      przyciski: [{ tekst: 'Anuluj', wartosc: false }, { tekst: '🗑 Usuń', wartosc: true, niebezpieczny: true }]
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
    anulujTryb();
    if (odsluchGra) przelaczOdsluch(false);
    zatwierdz();
    const bledy = przygotujScenariusz(dane).bledy;
    if (bledy.length) { ustawStan(`Kronika ma błędy: ${bledy[0]}`, 'blad'); return; }
    const okno = document.getElementById('okno-obiektu');
    if (okno && !okno.hidden) okno.querySelector('[data-akcja="zamknij"]')?.click();
    odtworz(structuredClone(dane), od);
  }

  function ukryj() {
    anulujTryb();
    if (odsluchGra) przelaczOdsluch(false);
    panel.hidden = true;
    nakladka.clearLayers();
    oknoObiektu?.querySelectorAll('.ke-z-okna, .ke-z-okna-brak').forEach(e => e.remove());
  }
  async function zamknij() {
    if (panel.hidden) return true;
    if (brudny()) {
      const w = await zapytaj({
        tytul: 'Niezapisana kronika',
        tresc: `<p>Kronika <b>${esc(dane.tytul || 'bez tytułu')}</b> ma niezapisane zmiany.</p>`,
        przyciski: [{ tekst: 'Anuluj', wartosc: null }, { tekst: 'Nie zapisuj', wartosc: 'porzuc', niebezpieczny: true }, { tekst: '💾 Zapisz', wartosc: 'zapisz', glowny: true }]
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
      tytul: 'Nowa kronika', opis: '', mapa: klucz, rok: rok(),
      kroki: [{ typ: 'kamera', ...widokTeraz(), lot: 0 }, { typ: 'plansza', tytul: 'Nowa kronika', podtytul: '', tekst: '', czas: 5 }]
    };
    if (!Array.isArray(dane.kroki)) dane.kroki = [];
    dane.mapa ??= klucz;
    zapisany = wpis ? tekst() : '';          // nowa kronika jest „niezapisana” od początku
    poprzedni = tekst();
    cofnij = [];
    wybrany = -1;
    szukanie = false;
    panel.hidden = false;
    pub = { stan: 'nie' };
    rysuj();
    panel.scrollTop = 0;
    wczytajMuzyke();
    wczytajMedia();
    if (folderPublikacji()) { wczytajZestawy(); sprawdzPublikacje(); }
    if (Number.isInteger(+dane.rok) && +dane.rok !== rok()) await ustawRok(+dane.rok);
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
    poKronice() { if (!panel.hidden) rysuj(); },
    /** Po zmianie roku mapy: wyszukiwarka i ostrzeżenia „inny rok”. */
    naRok() { if (!panel.hidden && dane) rysuj(); }
  };
}
