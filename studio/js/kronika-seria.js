// Studio – cała seria kronik na jednej mapie (np. „Edytuj całą II Wojnę Światową”).
//
// Otwiera ją ✎ przy serii na liście kronik. Zamiast zwykłych obiektów mapy widać wtedy tylko punkty i strzałki ze wszystkich
// gotowych rozdziałów (rysuje je odtwarzacz: kronika.js → podglad). Panel po lewej ma filtr rozdziału i roku, szukanie, listę
// i opis klikniętego punktu z przyciskami:
//   Dodaj do głównej mapy – wpisuje punkt albo strzałkę do pliku mapy (mapa-historyczna/dane/obiekty/<rok>.json),
//     zawsze po pytaniu (rok, kategoria, państwa, podobne punkty, które już są na mapie) i z kopią zapasową,
//   Edytuj rozdział – otwiera kronikę, z której pochodzi punkt,   Odtwórz rozdział.
//
// Zakładka „Materiały”: portrety, zdjęcia, filmy i nagrania, które autor ma jeszcze wybrać (pole "materialy" w kronice rozdziału):
//   { id, rodzaj: 'portret'|'zdjecie'|'film'|'nagranie', szukaj, tytul, podpis?, propaganda?, po: id obiektu | osoba + kroki: [id…] }
// Klik w pozycję szuka jej w Wikimedia Commons, klik w wynik wstawia ją do sceny (zdjęcia zapisuje w studio/kroniki/media,
// filmy i nagrania grają z internetu). Portret jednej osoby trafia do wszystkich rozdziałów naraz. Można też dać własny plik.
// „Opublikuj rozdziały na mapie” publikuje wszystkie nowe i zmienione rozdziały naraz (jak przycisk w edytorze kroniki).

import { esc } from './pomocnicze.js';
import { zapytaj } from './okno.js';
import { utworzRozmiar, htmlPrzyciskuRozmiaru } from './panel-rozmiar.js';
import { czytajJsonZ, czytajTekstZ, plikiFolderu, folderZ, tekstJson, zapiszJsonZKopia, zapiszTekstZKopia } from './pliki-studia.js';
import { uchwytZeSciezki } from './folder.js';
import { szukajZdjec, pobierzZdjecie, szukajNagran, tekstZrodla } from './commons.js';
import { doPublikacji, plikiKroniki, naMapiePlik, czasyScen, czasKroniki, FOLDERY_PUBLIKACJI } from './kronika-edytor.js';
import { przygotujScenariusz, MIN_SKROTU } from '../../wspolne/kronika/kronika.js';
import { bezOgonkow } from './punkty-dane.js';
import { utworzNaMape, lataObiektu, TYPY_NA_MAPE as TYPY } from './na-mape.js';
import { ik, ikonaObiektu } from './kronika-ikony.js';
import { nazwaRozdzialu, odmiana } from '../../wspolne/kronika/kronika-serie.js';

const LIMIT_LISTY = 300;                   // tyle pozycji listy naraz (resztę zawęża filtr albo szukanie)
const zLinkami = t => String(t ?? '').split(/(\[[^\]]+\]\(https?:\/\/[^\s)]+\))/).map(c => {
  const m = c.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
  return m ? `<a href="${esc(m[2])}" target="_blank" rel="noopener">${esc(m[1])}</a>` : esc(c);
}).join('');

/**
 * mapa, L – mapa Leaflet; rodzic – element na panel; klucz – mapa; folder – studio/kroniki; korzen() – folder projektu
 * dane – dane mapy studia (czytajJson); kopie – kopie zapasowe (zapis do pliku mapy)
 * mapaKroniki – { pokaz(dane | null, opcje), zaznacz(krok), zasieg() } (odtwarzacz)
 * obiektyRoku(rok) → obiekty z pliku roku mapy; rok() – rok mapy
 * poZamknieciu(rok | null) – autor zamknął panel; rok – rok mapy, do którego coś dopisano
 * odtworz(sciezka, idSerii), edytuj(sciezka) – kronika rozdziału; przedOtwarciem() → Promise<bool>
 */
export function utworzWidokSerii({ mapa, L, rodzic, klucz, folder, korzen, dane, kopie, mapaKroniki, obiektyRoku, rok, ustawStan, odtworz, edytuj, przedOtwarciem, poZamknieciu = () => {} }) {
  const mapaGlowna = utworzNaMape({ L, daneMapy: dane, kopie, korzen, obiektyRoku, ustawStan });
  let seria = null, kroniki = [], wszystkie = [], wybrany = null;      // wszystkie: [{ o, k (kronika), lata, mapy }]
  let filtr = { rozdzial: '', rok: '', tekst: '' };
  let widoczne = [];
  let dodanyRok = null;                                                // rok mapy, do którego coś dopisano
  let zakladka = 'punkty';                                             // 'punkty' | 'materialy'
  let szukanie = null;                                                 // otwarta pozycja materiałów: { klucz, fraza, wyniki, stan, blad }

  const panel = document.createElement('div');
  panel.id = 'studio-kronika-seria';
  panel.className = 'panel atlas-panel atlas-lewy studio-edytor studio-seria';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Cała seria kronik na mapie');
  rodzic.append(panel);
  const rozmiar = utworzRozmiar({ panel });
  L.DomEvent.disableScrollPropagation(panel);
  L.DomEvent.disableClickPropagation(panel);

  // ---------- dane ----------
  async function wczytaj() {
    const k = korzen(), sa = new Set((await plikiFolderu(k, folder, n => n.endsWith('.json'))).map(p => p.nazwa.replace(/\.json$/i, '')));
    kroniki = [];
    wszystkie = [];
    mapaGlowna.wyczysc();
    const zajete = new Set();
    for (const r of seria.rozdzialy.filter(x => sa.has(x.nazwa))) {
      const sciezka = `${folder}/${r.nazwa}.json`;
      const s = (await czytajJsonZ(k, sciezka).catch(e => { ustawStan(`Kronika: ${e.message}`, 'blad'); return null; }))?.dane;
      if (!s || (s.mapa ?? klucz) !== klucz) continue;
      const kr = { rozdzial: r, sciezka, dane: s, ile: 0 };
      kroniki.push(kr);
      const wlasne = new Map((s.wlasne ?? []).map(o => [o.id, o])), byly = new Set();
      let rk = +s.rok || rok(), zMapy = null;
      for (const krok of s.kroki ?? []) {
        if (krok.typ === 'rok') { rk = +krok.rok; zMapy = null; continue; }
        if (krok.typ !== 'obiekt' || byly.has(krok.id)) continue;
        byly.add(krok.id);
        let o = wlasne.get(krok.id);
        const zPlikuMapy = !o;
        if (!o) {
          zMapy ??= new Map((await obiektyRoku(rk)).map(x => [x.id, x]));
          o = zMapy.get(krok.id);
        }
        if (!o || !TYPY[o.typ]) continue;                                // obszary (zajęte ziemie) to nie punkty
        if (zajete.has(`${rk}|${o.id}`)) continue;                       // ten sam punkt mapy w dwóch rozdziałach
        zajete.add(`${rk}|${o.id}`);
        kr.ile++;
        wszystkie.push({ o, kr, rok: rk, lata: lataObiektu(o, rk), zPlikuMapy });
      }
    }
  }
  /** Rok głównej mapy, na której ten obiekt już jest, albo null. */
  async function rokNaMapie(w) {
    if (w.zPlikuMapy) return w.rok;
    return mapaGlowna.rokNaMapie(w.o.id, w.lata);
  }

  // ---------- mapa ----------
  function przefiltruj() {
    const t = bezOgonkow(filtr.tekst).trim();
    widoczne = wszystkie.filter(w => (!filtr.rozdzial || String(w.kr.rozdzial.nr) === filtr.rozdzial) &&
      (!filtr.rok || (w.lata[0] <= +filtr.rok && +filtr.rok <= w.lata[1])) &&
      (!t || bezOgonkow(`${w.o.nr ?? ''} ${w.o.nazwa} ${w.o.data}`).includes(t)));
  }
  async function pokazNaMapie(zasieg = false) {
    let rk = null;
    const kroki = [], wlasne = [];
    widoczne.forEach(w => {
      if (w.rok !== rk) { kroki.push({ typ: 'rok', rok: w.rok }); rk = w.rok; }
      w.krok = { typ: 'obiekt', id: w.o.id, nr: kroki.length };
      kroki.push(w.krok);
      if (!w.zPlikuMapy) wlasne.push(w.o);
    });
    if (!kroki.length) kroki.push({ typ: 'czekaj', czas: 1 });
    await mapaKroniki.pokaz({ tytul: seria.tytul, mapa: klucz, rok: rok(), tlo: rok(), wlasne, kroki }, { naKlik: nr => { const w = widoczne.find(x => x.krok?.nr === nr); if (w) wybierz(w, false); } });
    if (panel.hidden) return;
    mapaKroniki.zaznacz(wybrany?.krok ?? null);
    const b = zasieg && mapaKroniki.zasieg();
    if (b) mapa.fitBounds(b, { paddingTopLeft: [panel.offsetWidth + 30, 90], paddingBottomRight: [40, 90], maxZoom: 7 });
  }
  const granice = o => (o.pkt ? L.latLngBounds(o.pkt) : L.latLngBounds([[o.lat, o.lng], [o.lat, o.lng]]));
  function wybierz(w, lec = true) {
    wybrany = w;
    mapaKroniki.zaznacz(w?.krok ?? null);
    if (w && lec) mapa.flyToBounds(granice(w.o), { paddingTopLeft: [panel.offsetWidth + 30, 90], paddingBottomRight: [40, 90], maxZoom: Math.max(6, Math.min(8, mapa.getZoom())), duration: 0.8 });
    if (w && zakladka !== 'punkty') { zakladka = 'punkty'; rysuj(); }
    rysujKarte();
    panel.scrollTop = 0;                     // opis jest nad listą
    for (const b of panel.querySelectorAll('.ss-pozycja')) b.classList.toggle('wybrana', wszystkie[+b.dataset.n] === w);
  }

  // ---------- panel ----------
  function rysuj() {
    if (zakladka === 'materialy') { rysujMaterialy(); return; }
    const lata = [...new Set(wszystkie.flatMap(w => { const l = []; for (let r = w.lata[0]; r <= w.lata[1]; r++) l.push(r); return l; }))].sort((a, b) => a - b);
    panel.innerHTML = `
      <div class="atlas-naglowek">${ik('kronika')}<strong>Cała seria</strong>${htmlPrzyciskuRozmiaru('se-zamknij')}<button type="button" class="ss-zamknij" title="Zamknij i wróć do zwykłej mapy" aria-label="Zamknij">${ik('zamknij')}</button></div>
      <h2 class="ss-tytul">${esc(seria.tytul)}</h2>
      <p class="ss-stan">Na mapie są tylko punkty i strzałki z kronik: ${kroniki.length} ${odmiana(kroniki.length, 'gotowy rozdział', 'gotowe rozdziały', 'gotowych rozdziałów')} z ${seria.rozdzialy.length}.</p>
      ${htmlZakladek()}
      <div class="ss-filtry">
        <label>Rozdział <select data-f="rozdzial"><option value="">wszystkie (${wszystkie.length})</option>${kroniki.map(k => `<option value="${esc(k.rozdzial.nr)}"${filtr.rozdzial === String(k.rozdzial.nr) ? ' selected' : ''}>${esc(nazwaRozdzialu(k.rozdzial))} (${k.ile})</option>`).join('')}</select></label>
        <label>Rok wydarzenia <select data-f="rok"><option value="">wszystkie</option>${lata.map(r => `<option${filtr.rok === String(r) ? ' selected' : ''}>${r}</option>`).join('')}</select></label>
        <label class="ss-szukaj">Szukaj <input type="search" data-f="tekst" value="${esc(filtr.tekst)}" placeholder="nazwa, data albo numer, np. 4.2.9"></label>
      </div>
      <div class="ss-karta"></div>
      <div class="ss-lista"></div>`;
    rysujKarte();
    rysujListe();
  }
  function rysujListe() {
    const l = widoczne.slice(0, LIMIT_LISTY);
    panel.querySelector('.ss-lista').innerHTML = (l.map(w => `<button type="button" class="ss-pozycja${w === wybrany ? ' wybrana' : ''}" data-n="${wszystkie.indexOf(w)}">
        <span class="ke-ikona">${ikonaObiektu(w.o)}</span><span><b>${esc(w.o.nazwa)}</b><small>${esc([w.o.nr, w.o.data].filter(Boolean).join(' · '))}</small></span></button>`).join('') || '<p class="wyciszony">Nic nie pasuje do filtra.</p>')
      + (widoczne.length > l.length ? `<p class="wyciszony">Lista pokazuje ${l.length} z ${widoczne.length}. Zawęź ją filtrem albo szukaniem.</p>` : '');
  }
  let nrKarty = 0;
  async function rysujKarte() {
    const pole = panel.querySelector('.ss-karta'), w = wybrany, nr = ++nrKarty;
    if (!pole) return;
    if (!w) { pole.innerHTML = '<p class="wyciszony">Kliknij punkt albo strzałkę na mapie lub na liście.</p>'; return; }
    const r = await rokNaMapie(w).catch(() => null);
    if (nr !== nrKarty) return;
    const { o, kr } = w;
    pole.innerHTML = `
      <h3>${esc(o.nazwa)}</h3>
      <p class="ss-dane">${esc(o.data ?? '')} · rozdział ${esc(nazwaRozdzialu(kr.rozdzial))}${o.nr ? ` · wpis ${esc(o.nr)}` : ''}</p>
      <div class="punkt-przyciski">
        ${r != null ? `<span class="ss-jest">${ik('sprawdz')}Jest na głównej mapie, rok ${r}</span>`
    : `<button type="button" class="przycisk maly glowny" data-ss="dodaj" title="Wpisz ten obiekt do pliku mapy (najpierw zobaczysz pytanie)">${ik('plus')}Dodaj do głównej mapy</button>`}
        <button type="button" class="przycisk maly" data-ss="edytuj" title="Otwórz kronikę tego rozdziału w edytorze">${ik('olowek')}Edytuj rozdział</button>
        <button type="button" class="przycisk maly" data-ss="odtworz">${ik('graj')}Odtwórz rozdział</button>
      </div>
      <div class="ss-opis">${String(o.opis ?? '').split(/\n\s*\n/).filter(Boolean).map(a => `<p>${esc(a)}</p>`).join('')}
        ${o.opisZrodla ? `<details><summary>Źródła${o.opisUwagi ? ' i rozbieżności' : ''}</summary><p>${zLinkami(o.opisZrodla)}</p>${o.opisUwagi ? `<p><b>Rozbieżności:</b> ${zLinkami(o.opisUwagi)}</p>` : ''}</details>` : ''}</div>`;
  }

  // ---------- materiały do wybrania ----------
  const RODZAJE = { portret: ['Portrety', 'portret'], zdjecie: ['Zdjęcia', 'zdjecie'], film: ['Filmy', 'film'], nagranie: ['Nagrania', 'nagranie'] };
  const FOLDER_MEDIA = `${folder}/media`, FOLDER_NAGRAN = `${folder}/nagrania`;
  /** Pozycje do wybrania; portrety tej samej osoby z różnych rozdziałów to jedna pozycja. */
  function materialy() {
    const wynik = new Map();
    for (const kr of kroniki) for (const m of kr.dane.materialy ?? []) {
      if (m.gotowe || m.pominiete) continue;
      const klucz = m.osoba ? `osoba|${m.osoba}` : `${kr.rozdzial.nr}|${m.id}`;
      if (!wynik.has(klucz)) wynik.set(klucz, { klucz, m, gdzie: [] });
      wynik.get(klucz).gdzie.push({ kr, m });
    }
    return [...wynik.values()].filter(x => !filtr.rozdzial || x.gdzie.some(g => String(g.kr.rozdzial.nr) === filtr.rozdzial));
  }
  const htmlZakladek = () => {
    const n = kroniki.reduce((a, k) => a + (k.dane.materialy ?? []).filter(m => !m.gotowe && !m.pominiete && !m.osoba).length, 0)
      + new Set(kroniki.flatMap(k => (k.dane.materialy ?? []).filter(m => !m.gotowe && !m.pominiete && m.osoba).map(m => m.osoba))).size;
    return `<div class="ss-zakladki"><button type="button" data-zakladka="punkty" aria-pressed="${zakladka === 'punkty'}">Punkty</button><button type="button" data-zakladka="materialy" aria-pressed="${zakladka === 'materialy'}">Materiały${n ? ` (${n})` : ''}</button></div>`;
  };
  function rysujMaterialy() {
    const l = materialy(), gora = panel.scrollTop;
    const grupy = Object.entries(RODZAJE).map(([r, [nazwa, ikona]]) => {
      const w = l.filter(x => x.m.rodzaj === r);
      return w.length ? `<h4 class="ss-grupa">${ik(ikona)}${nazwa} (${w.length})</h4>${w.map(htmlMaterialu).join('')}` : '';
    }).join('');
    panel.innerHTML = `
      <div class="atlas-naglowek">${ik('kronika')}<strong>Cała seria</strong>${htmlPrzyciskuRozmiaru('se-zamknij')}<button type="button" class="ss-zamknij" title="Zamknij i wróć do zwykłej mapy" aria-label="Zamknij">${ik('zamknij')}</button></div>
      <h2 class="ss-tytul">${esc(seria.tytul)}</h2>
      ${htmlZakladek()}
      <p class="ss-stan">Kliknij pozycję, a potem zdjęcie z wyników. Studio wstawi je do właściwej sceny razem z autorem i licencją.</p>
      <div class="ss-filtry"><label class="ss-szukaj">Rozdział <select data-f="rozdzial"><option value="">wszystkie</option>${kroniki.map(k => `<option value="${esc(k.rozdzial.nr)}"${filtr.rozdzial === String(k.rozdzial.nr) ? ' selected' : ''}>${esc(nazwaRozdzialu(k.rozdzial))}</option>`).join('')}</select></label></div>
      ${grupy || '<p class="wyciszony">Wszystko wybrane.</p>'}
      <div class="ss-publikacja"><button type="button" class="przycisk maly glowny" data-ss="publikuj" title="Nowe i zmienione rozdziały trafią na mapę historyczną">${ik('opublikuj')}Opublikuj rozdziały na mapie</button></div>`;
    panel.scrollTop = gora;
  }
  function htmlMaterialu(x) {
    const { m } = x, rozdzialy = [...new Set(x.gdzie.map(g => g.kr.rozdzial.nr))], otwarte = szukanie?.klucz === x.klucz, s = szukanie;
    const opis = m.osoba ? `${rozdzialy.length === 1 ? 'rozdział' : 'rozdziały'} ${rozdzialy.join(', ')}` : `rozdział ${rozdzialy[0]}${m.propaganda ? ' · propagandowe' : ''}`;
    return `<div class="ss-material${otwarte ? ' otwarte' : ''}"><button type="button" class="ss-pozycja" data-material="${esc(x.klucz)}"><span><b>${esc(m.tytul)}</b><small>${esc(opis)}</small></span></button>
      ${otwarte ? `<div class="ss-commons">
        ${m.podpis ? `<p class="wyciszony">${esc(m.podpis)}</p>` : ''}
        <div class="ss-commons-pole"><input type="search" data-fraza value="${esc(s.fraza)}" aria-label="Szukaj w Wikimedia Commons"><button type="button" class="przycisk maly" data-ss="szukaj"${s.stan ? ' disabled' : ''}>Szukaj</button></div>
        ${s.stan ? `<p class="wyciszony">${esc(s.stan)}</p>` : s.blad ? `<p class="blad-tekst">${esc(s.blad)}</p>` : s.wyniki && !s.wyniki.length ? '<p class="wyciszony">Nic nie znaleziono. Spróbuj innych słów, najlepiej po angielsku.</p>' : ''}
        ${s.wyniki?.length ? (m.rodzaj === 'film' || m.rodzaj === 'nagranie'
      ? `<div class="ss-nagrania">${s.wyniki.map((w, n) => `<div><b>${esc(w.nazwa)}</b><small>${esc(w.autor)} · ${esc(w.licencja)} · ${Math.floor(w.czas / 60)} min ${w.czas % 60} s</small>${w.film ? `<video controls preload="none" src="${esc(w.adres)}"></video>` : `<audio controls preload="none" src="${esc(w.adres)}"></audio>`}<button type="button" class="przycisk maly" data-wez="${n}"${s.stan ? ' disabled' : ''}>Wstaw</button></div>`).join('')}</div>`
      : `<div class="ke-commons-wyniki">${s.wyniki.map((w, n) => `<button type="button" data-wez="${n}" title="${esc([w.opis, w.data].filter(Boolean).join(' · '))}"${s.stan ? ' disabled' : ''}><img src="${esc(w.mini)}" alt="" loading="lazy"><b>${esc(w.nazwa)}</b><small>${esc(w.autor)} · ${esc(w.licencja)}</small></button>`).join('')}</div>`) : ''}
        <div class="punkt-przyciski"><label class="przycisk maly ss-wlasny">Własny plik…<input type="file" hidden accept="${m.rodzaj === 'nagranie' ? 'audio/*' : m.rodzaj === 'film' ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp'}"></label>
          <button type="button" class="przycisk maly" data-ss="pomin" title="Usuń tę pozycję z listy">Pomiń</button></div></div>` : ''}</div>`;
  }
  async function szukaj() {
    const s = szukanie, x = materialy().find(y => y.klucz === s?.klucz);
    if (!s || !x || !s.fraza.trim()) return;
    Object.assign(s, { stan: 'Szukam w Wikimedia Commons…', blad: null, wyniki: null });
    rysujMaterialy();
    try { s.wyniki = (x.m.rodzaj === 'film' ? await szukajNagran(s.fraza.trim(), 'video') : x.m.rodzaj === 'nagranie' ? await szukajNagran(s.fraza.trim(), 'audio') : await szukajZdjec(s.fraza.trim())).wyniki; }
    catch (e) { s.blad = `Nie udało się wyszukać: ${e.message}`; }
    s.stan = null;
    if (szukanie === s && !panel.hidden) rysujMaterialy();
  }
  const slug = t => bezOgonkow(t).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'plik';
  async function zapiszPlik(gdzie, baza, roz, bajty) {
    const d = await folderZ(korzen(), gdzie, true);
    let nazwa = `${baza}.${roz}`;
    for (let n = 2; await d.getFileHandle(nazwa).then(() => true, () => false); n++) nazwa = `${baza}-${n}.${roz}`;
    const u = await (await d.getFileHandle(nazwa, { create: true })).createWritable();
    try { await u.write(bajty); await u.close(); } catch (e) { await u.abort().catch(() => {}); throw e; }
    return `${gdzie}/${nazwa}`;
  }
  /** Wpisuje wybrany plik do kronik: portret do dymków osoby (wszystkie rozdziały), reszta jako nowa scena po swoim obiekcie. */
  async function wstaw(x, plik, zrodlo, link) {
    for (const { kr, m } of x.gdzie) {
      const kroki = kr.dane.kroki;
      if (m.rodzaj === 'portret') {
        for (const k of kroki) if (k.typ === 'obiekt' && m.kroki?.includes(k.id)) Object.assign(k, { portret: plik, portretPodpis: m.tytul, portretZrodlo: zrodlo, ...(link ? { portretLink: link } : {}) });
      } else {
        let i = m.po ? kroki.findIndex(k => k.typ === 'obiekt' && k.id === m.po) : kroki.findIndex(k => k.typ === 'plansza');
        if (i < 0) i = kroki.length - 2;
        while (kroki[i + 1]?.razem) i++;
        const podpis = m.propaganda && !/propagand/i.test(m.podpis ?? '') ? `${m.podpis ?? ''} Zdjęcie propagandowe.`.trim() : m.podpis;
        kroki.splice(i + 1, 0, { typ: m.rodzaj, plik, tytul: m.tytul, ...(podpis ? { podpis } : {}), zrodlo, ...(link ? { link } : {}), ...(m.rodzaj === 'zdjecie' ? {} : { od: 0, do: 20 }) });
      }
      m.gotowe = plik;
      await zapiszJsonZKopia(korzen(), kopie, kr.sciezka, kr.dane);
    }
    const l = materialy(), dalej = l.find(y => y.m.rodzaj === x.m.rodzaj) ?? l[0];
    ustawStan(`Wstawiono: ${x.m.tytul}${x.m.rodzaj === 'film' || x.m.rodzaj === 'nagranie' ? ' (pierwsze 20 sekund – fragment i napisy ustawisz w edytorze rozdziału)' : ''}.`, 'ok');
    szukanie = null;
    if (dalej) otworzMaterial(dalej.klucz); else rysujMaterialy();
  }
  async function wez(n) {
    const s = szukanie, w = s?.wyniki?.[n], x = materialy().find(y => y.klucz === s?.klucz);
    if (!w || !x || s.stan) return;
    s.stan = 'Wstawiam…';
    rysujMaterialy();
    try {
      if (x.m.rodzaj === 'film' || x.m.rodzaj === 'nagranie') { await wstaw(x, w.adres, tekstZrodla(w), w.strona); return; }
      const { bajty, rozszerzenie } = await pobierzZdjecie(w);
      await wstaw(x, await zapiszPlik(FOLDER_MEDIA, x.m.osoba ? `portret-${slug(x.m.osoba)}` : slug(x.m.tytul), rozszerzenie, bajty), tekstZrodla(w), w.strona);
    } catch (e) { console.error(e); s.stan = null; s.blad = `Nie udało się wstawić: ${e.message}`; rysujMaterialy(); }
  }
  async function wlasnyPlik(f) {
    const x = materialy().find(y => y.klucz === szukanie?.klucz);
    if (!f || !x) return;
    try {
      const roz = (f.name.split('.').pop() || 'bin').toLowerCase();
      const plik = await zapiszPlik(x.m.rodzaj === 'nagranie' ? FOLDER_NAGRAN : FOLDER_MEDIA, x.m.osoba ? `portret-${slug(x.m.osoba)}` : slug(x.m.tytul), roz, new Uint8Array(await f.arrayBuffer()));
      await wstaw(x, plik, 'plik własny – uzupełnij źródło w edytorze', null);
    } catch (e) { console.error(e); ustawStan(`Nie udało się wstawić pliku: ${e.message}`, 'blad'); }
  }
  async function pomin() {
    const x = materialy().find(y => y.klucz === szukanie?.klucz);
    if (!x) return;
    for (const { kr, m } of x.gdzie) { m.pominiete = true; await zapiszJsonZKopia(korzen(), kopie, kr.sciezka, kr.dane); }
    szukanie = null;
    rysujMaterialy();
  }
  function otworzMaterial(k) {
    if (szukanie?.klucz === k) { szukanie = null; rysujMaterialy(); return; }
    const x = materialy().find(y => y.klucz === k);
    szukanie = { klucz: k, fraza: x?.m.szukaj ?? '', wyniki: null, stan: null, blad: null };
    szukaj().then(() => panel.querySelector('.ss-material.otwarte')?.scrollIntoView({ block: 'start' }));
  }

  // ---------- publikacja wszystkich rozdziałów ----------
  async function publikujWszystko() {
    const k = korzen(), f = FOLDERY_PUBLIKACJI[klucz];
    if (!f) return;
    ustawStan('Sprawdzam, które rozdziały są nowe albo zmienione…');
    const doZrobienia = [], bledne = [];
    for (const kr of kroniki.filter(x => !x.rozdzial.samodzielna)) {
      const p = doPublikacji(kr.dane), pr = przygotujScenariusz(p);
      if (pr.bledy.length) { bledne.push(`${nazwaRozdzialu(kr.rozdzial)}: ${pr.bledy[0]}`); continue; }
      const nowy = tekstJson(p);
      if ((await czytajTekstZ(k, `${f}/${kr.rozdzial.nazwa}.json`))?.tekst !== nowy) doZrobienia.push({ kr, p, pr, nowy });
    }
    if (!doZrobienia.length) { ustawStan(bledne.length ? `Nie opublikowano: ${bledne[0]}` : 'Na mapie są już najnowsze wersje rozdziałów.', bledne.length ? 'blad' : 'ok'); return; }
    const tak = await zapytaj({ tytul: 'Opublikować rozdziały na mapie historycznej?',
      tresc: `<p>Na mapę trafi: <b>${doZrobienia.length}</b> ${odmiana(doZrobienia.length, 'rozdział', 'rozdziały', 'rozdziałów')} (nowe i zmienione).</p><ul>${doZrobienia.map(x => `<li>${esc(nazwaRozdzialu(x.kr.rozdzial))}</li>`).join('')}</ul>
        ${bledne.length ? `<p>Pominięte, bo mają błędy: ${bledne.map(esc).join('; ')}</p>` : ''}<p>Poprzednie wersje plików trafią do kopii zapasowych.</p>`,
      przyciski: [{ tekst: 'Anuluj', wartosc: null }, { tekst: 'Opublikuj', wartosc: 'tak', glowny: true }] });
    if (tak !== 'tak') return;
    try {
      const dzis = new Date(), brakPlikow = new Set(), data = `${dzis.getFullYear()}-${String(dzis.getMonth() + 1).padStart(2, '0')}-${String(dzis.getDate()).padStart(2, '0')}`, wpisy = new Map();
      for (const { kr, p, pr, nowy } of doZrobienia) {
        ustawStan(`Publikuję: ${nazwaRozdzialu(kr.rozdzial)}…`);
        for (const plik of plikiKroniki(kr.dane)) {
          const zr = await uchwytZeSciezki(k, plik).then(u => u.getFile()).catch(() => null);
          if (!zr) { brakPlikow.add(plik); continue; }
          const cel = `${f}/${naMapiePlik(plik)}`;
          const jest = await uchwytZeSciezki(k, cel).then(u => u.getFile()).catch(() => null);
          if (jest && jest.size === zr.size) continue;
          const d = await folderZ(k, cel.split('/').slice(0, -1).join('/'), true), u = await (await d.getFileHandle(cel.split('/').pop(), { create: true })).createWritable();
          try { await u.write(zr); await u.close(); } catch (e) { await u.abort().catch(() => {}); throw e; }
        }
        await zapiszTekstZKopia(k, kopie, `${f}/${kr.rozdzial.nazwa}.json`, nowy);
        const w = new Map((p.wlasne ?? []).map(o => [o.id, o])), opcje = { auto: pr.czasAuto, obiektKroku: x => w.get(x.id) }, cz = czasyScen(p.kroki, pr.zmianaCzasu, opcje);
        wpisy.set(kr.rozdzial.nazwa, { nazwa: kr.rozdzial.nazwa, plik: `${kr.rozdzial.nazwa}.json`, tytul: p.tytul, rok: pr.rok, seria: p.seria, rozdzialSerii: p.rozdzialSerii, sceny: pr.sceny.length, czas: czasKroniki(p.kroki, pr.zmianaCzasu, opcje),
          ...(pr.wazne.length >= MIN_SKROTU ? { czasSkrotu: Math.round(pr.wazne.reduce((a, i) => a + (cz[i]?.czas ?? 0), 0)) } : {}), opublikowano: data });
      }
      const spis = (await czytajJsonZ(k, `${f}/spis.json`))?.dane ?? {};
      spis.kroniki = [...(spis.kroniki ?? []).filter(x => !wpisy.has(x.nazwa)), ...wpisy.values()].sort((a, b) => (a.rok ?? 0) - (b.rok ?? 0) || String(a.tytul).localeCompare(String(b.tytul), 'pl'));
      await zapiszJsonZKopia(k, kopie, `${f}/spis.json`, spis);
      ustawStan(`Opublikowano rozdziały na mapie historycznej: ${wpisy.size}.${brakPlikow.size ? ` Brakuje plików: ${[...brakPlikow].join(', ')}` : ''}`, brakPlikow.size ? 'blad' : 'ok');
    } catch (e) { console.error(e); ustawStan(`Publikacja przerwana: ${e.message}`, 'blad'); }
  }

  // ---------- dodanie do głównej mapy ----------
  async function dodaj(w) {
    const r = await mapaGlowna.dodaj(w.o, w.lata);
    if (r == null) return;
    dodanyRok = r;
    if (!panel.hidden) rysujKarte();
  }

  // ---------- zdarzenia ----------
  let zegar = null;
  const zmienFiltr = e => {
    const p = e.target.dataset?.f;
    if (!p || filtr[p] === e.target.value) return;
    filtr[p] = e.target.value;
    if (zakladka === 'materialy') { szukanie = null; przefiltruj(); rysujMaterialy(); return; }
    clearTimeout(zegar);
    zegar = setTimeout(() => {
      przefiltruj();
      if (wybrany && !widoczne.includes(wybrany)) { wybrany = null; rysujKarte(); }
      rysujListe();
      pokazNaMapie(p !== 'tekst' || widoczne.length < 40);
    }, p === 'tekst' ? 350 : 0);
  };
  panel.addEventListener('input', e => { if (e.target.matches('[data-fraza]')) { if (szukanie) szukanie.fraza = e.target.value; } else zmienFiltr(e); });
  panel.addEventListener('change', e => { if (e.target.type === 'file') wlasnyPlik(e.target.files[0]); else zmienFiltr(e); });
  panel.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-fraza]')) { e.preventDefault(); szukaj(); } });
  panel.addEventListener('click', e => {
    if (e.target.closest('.ss-zamknij')) { zamknij(); const r = dodanyRok; dodanyRok = null; poZamknieciu(r); return; }
    const za = e.target.closest('[data-zakladka]')?.dataset.zakladka;
    if (za) { if (za !== zakladka) { zakladka = za; szukanie = null; przefiltruj(); rysuj(); panel.scrollTop = 0; } return; }
    const ma = e.target.closest('[data-material]');
    if (ma) { otworzMaterial(ma.dataset.material); return; }
    const we = e.target.closest('[data-wez]');
    if (we) { wez(+we.dataset.wez); return; }
    const akcja = e.target.closest('[data-ss]')?.dataset.ss;
    if (akcja === 'szukaj') { szukaj(); return; }
    if (akcja === 'pomin') { pomin(); return; }
    if (akcja === 'publikuj') { publikujWszystko(); return; }
    const p = e.target.closest('.ss-pozycja');
    if (p) { wybierz(wszystkie[+p.dataset.n]); return; }
    const a = e.target.closest('[data-ss]')?.dataset.ss;
    if (!a || !wybrany) return;
    const { sciezka } = wybrany.kr;
    if (a === 'dodaj') dodaj(wybrany);
    else if (a === 'edytuj') { zamknij(); edytuj(sciezka); } else if (a === 'odtworz') odtworz(sciezka, seria.id);
  });

  function zamknij() {
    if (panel.hidden) return;
    clearTimeout(zegar);
    panel.hidden = true;
    seria = null;
    wybrany = null;
    mapaKroniki.pokaz(null);
  }
  async function otworz(s) {
    if (!(await przedOtwarciem())) return false;
    seria = s;
    wybrany = null;
    filtr = { rozdzial: '', rok: '', tekst: '' };
    zakladka = 'punkty';
    szukanie = null;
    rozmiar.wczytaj();
    panel.hidden = false;
    panel.innerHTML = `<p class="wyciszony">Wczytywanie kronik serii „${esc(s.tytul)}”…</p>`;
    try {
      await wczytaj();
      if (seria !== s || panel.hidden) return false;
      przefiltruj();
      rysuj();
      panel.scrollTop = 0;
      await pokazNaMapie(true);
    } catch (e) {
      console.error(e);
      ustawStan(`Seria kronik: ${e.message}`, 'blad');
      zamknij();
      return false;
    }
    return true;
  }
  return {
    otworz,
    zamknij,
    otwarty: () => !panel.hidden,
    /** Po obejrzeniu kroniki z panelu – punkty serii wracają na mapę. */
    poKronice() { if (!panel.hidden && seria) pokazNaMapie(); },
    /** Dla testów. */
    stan: () => ({ wszystkie: wszystkie.length, widoczne: widoczne.length, wybrany: wybrany?.o.id ?? null })
  };
}
