// =====================================================================
//  Silnik map projektu „Moje mapy”
//  Wspólny dla wszystkich map: buduje interfejs, mapę Leaflet, edytor,
//  warstwy, a na mapie historycznej także oś czasu i panel obiektów.
//  Użycie na stronie mapy:  MojaMapa.start({ ...ustawienia })
// =====================================================================
(() => {
  'use strict';

  // ===== Narzędzia ogólne =====
  const ZNAKI_HTML = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = tekst => String(tekst).replace(/[&<>"']/g, z => ZNAKI_HTML[z]);
  const gdy = (warunek, html) => (warunek ? html : '');
  // Tekst do wyszukiwania: małe litery, bez polskich znaków i akcentów („Łódź” → „lodz”)
  const bezOgonkow = t => String(t).toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '');

  // Wczytywanie z wyprzedzeniem (np. sąsiednie lata osi czasu): tekst pliku jest pobierany w tle i trzymany tu,
  // a pobierzJson bierze go stąd zamiast sięgać do sieci. Każdy odbiorca dostaje świeżo sparsowany obiekt,
  // więc dane nie są współdzielone (silnik je później zmienia).
  const wyprzedzone = new Map();     // pełny adres -> obietnica z tekstem pliku
  const kluczAdresu = adres => new URL(adres, location.href).href;
  function wyprzedz(adres) {
    const k = kluczAdresu(adres);
    if (!wyprzedzone.has(k)) {
      const obietnica = fetch(k).then(odp => {
        if (!odp.ok) throw new Error(`HTTP ${odp.status}: ${k}`);
        return odp.text();
      });
      wyprzedzone.set(k, obietnica);
      obietnica.catch(() => wyprzedzone.delete(k));        // nieudane pobranie nie zostaje w pamięci
    }
    return wyprzedzone.get(k).catch(() => {});             // czekającemu na kolejkę błąd nie przeszkadza
  }
  // Zostawia w pamięci tylko wskazane adresy (okno wokół bieżącego roku), reszta jest zwalniana
  function zwolnijWyprzedzone(zachowaj) {
    for (const k of [...wyprzedzone.keys()]) if (!zachowaj.has(k)) wyprzedzone.delete(k);
  }

  async function pobierzJson(adres) {
    const wyprzedzony = wyprzedzone.get(kluczAdresu(adres));
    if (wyprzedzony) {
      try { return JSON.parse(await wyprzedzony); } catch { /* nie wyszło – zwykłe pobranie poniżej */ }
    }
    const odp = await fetch(adres);
    if (!odp.ok) throw new Error(`HTTP ${odp.status}: ${adres}`);
    return odp.json();
  }

  // Granice państw roku (mapa-historyczna/granice/<rok>.json). Ten sam kształt powtarza się w wielu latach, więc plik roku
  // ma tylko listę państw z kluczami kształtów, a kształty są w paczkach granice/ksztalty/<nazwa>.json (zapisuje je
  // mapa-historyczna/narzedzia/granice.js). Raz pobrana paczka zostaje w pamięci jako tekst – wszystkie razem mają ok. 30 MB.
  // Wynik to zwykły GeoJSON, przy każdym wywołaniu świeży obiekt. Zwykły plik GeoJSON (bez pola „paczki”) też działa.
  const paczkiGranic = new Map();     // pełny adres -> obietnica z tekstem paczki
  function pobierzPaczke(adres, opcje) {
    if (opcje || !paczkiGranic.has(adres)) {
      const obietnica = fetch(adres, opcje).then(odp => {
        if (!odp.ok) throw new Error(`HTTP ${odp.status}: ${adres}`);
        return odp.text();
      });
      paczkiGranic.set(adres, obietnica);
      obietnica.catch(() => { if (paczkiGranic.get(adres) === obietnica) paczkiGranic.delete(adres); });
    }
    return paczkiGranic.get(adres);
  }
  const adresyPaczek = (adres, rok) => rok.paczki.map(n => new URL(`ksztalty/${n}.json`, kluczAdresu(adres)).href);
  async function pobierzGranice(adres) {
    const zloz = async opcje => {
      const rok = opcje ? await fetch(adres, opcje).then(odp => {
        if (!odp.ok) throw new Error(`HTTP ${odp.status}: ${adres}`);
        return odp.json();
      }) : await pobierzJson(adres);
      if (!rok.paczki) return rok;
      const teksty = await Promise.all(adresyPaczek(adres, rok).map(a => pobierzPaczke(a, opcje)));
      const ksztalty = Object.assign({}, ...teksty.map(t => JSON.parse(t)));
      for (const f of rok.features) {
        if (f.geometry == null) continue;
        if (!ksztalty[f.geometry]) throw new Error(`brak kształtu ${f.geometry}: ${adres}`);
        f.geometry = ksztalty[f.geometry];
      }
      return { type: 'FeatureCollection', features: rok.features };
    };
    // Druga próba omija pamięć podręczną przeglądarki: po publikacji nowych granic mogła mieć pliki z dwóch wersji
    try { return await zloz(); } catch { return zloz({ cache: 'reload' }); }
  }
  async function wyprzedzGranice(adres) {
    await wyprzedz(adres);
    try {
      const rok = JSON.parse(await wyprzedzone.get(kluczAdresu(adres)));
      if (rok.paczki) await Promise.all(adresyPaczek(adres, rok).map(a => pobierzPaczke(a)));
    } catch { /* nie wyszło – pliki pobiorą się przy zmianie roku */ }
  }

  // Tworzy element DOM, np. el('button', { className: 'btn', onclick: f }, 'Tekst')
  function el(tag, wlasciwosci = {}, ...dzieci) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(wlasciwosci)) {
      if (v == null || v === false) continue;
      if (k === 'dataset') Object.assign(e.dataset, v);
      else if (k === 'style') Object.assign(e.style, v);
      else if (k in e) e[k] = v;
      else e.setAttribute(k, v);
    }
    e.append(...dzieci.filter(d => d != null && d !== false));
    return e;
  }

  // Bezpieczny dostęp do pamięci przeglądarki (może być zablokowana lub pełna)
  const pamiec = {
    czytaj(klucz, domyslnie) {
      try {
        const tekst = localStorage.getItem(klucz);
        return tekst == null ? domyslnie : JSON.parse(tekst);
      } catch {
        return domyslnie;
      }
    },
    zapisz(klucz, wartosc) {
      try { localStorage.setItem(klucz, JSON.stringify(wartosc)); } catch { /* brak miejsca albo blokada */ }
    },
    usun(klucz) {
      try { localStorage.removeItem(klucz); } catch { /* blokada */ }
    }
  };

  // Domyślne organizacje. Każda mapa wybiera, które chce (opcja "organizacje"),
  // i może dodać własne (opcja "wlasneOrganizacje").
  const ORGANIZACJE_DOMYSLNE = {
    nato: {
      nazwa: 'NATO', ikona: '🛡️',
      kraje: ['ALB', 'BEL', 'BGR', 'CAN', 'HRV', 'CZE', 'DNK', 'EST', 'FIN', 'FRA', 'DEU', 'GRC', 'HUN', 'ISL', 'ITA', 'LVA',
              'LTU', 'LUX', 'MNE', 'NLD', 'MKD', 'NOR', 'POL', 'PRT', 'ROU', 'SVK', 'SVN', 'ESP', 'SWE', 'TUR', 'GBR', 'USA']
    },
    brics: {
      nazwa: 'BRICS+', ikona: '🔗',
      kraje: ['BRA', 'RUS', 'IND', 'CHN', 'ZAF', 'EGY', 'ETH', 'IRN', 'SAU', 'ARE', 'IDN']
    },
    opec: {
      nazwa: 'OPEC', ikona: '🛢️',
      kraje: ['DZA', 'COG', 'GNQ', 'GAB', 'IRN', 'IRQ', 'KWT', 'LBY', 'NGA', 'SAU', 'VEN']
    },
    nuklearne: {
      nazwa: 'Państwa atomowe', ikona: '☢️',
      kraje: ['USA', 'RUS', 'GBR', 'FRA', 'CHN', 'IND', 'PAK', 'PRK', 'ISR']
    },
    ue: {
      nazwa: 'UE', ikona: '⭐',
      kraje: ['AUT', 'BEL', 'BGR', 'HRV', 'CYP', 'CZE', 'DNK', 'EST', 'FIN', 'FRA', 'DEU', 'GRC', 'HUN', 'IRL', 'ITA', 'LVA',
              'LTU', 'LUX', 'MLT', 'NLD', 'POL', 'PRT', 'ROU', 'SVK', 'SVN', 'ESP', 'SWE']
    }
  };

  const USTAWIENIA_DOMYSLNE = {
    klucz: 'moja-mapa',            // pod tą nazwą zapisują się dane tej mapy w przeglądarce
    tytul: 'Moja mapa',
    podtytul: '',
    naglowek: 'pelny',             // 'pelny' = tytuł, podtytuł i link; 'link' = tylko „← wszystkie mapy”
    menu: '../index.html',         // adres strony głównej (pusty tekst = bez linku)
    podklad: 'kraje',              // 'kraje' = granice państw z edytorem, 'szczegolowa' = drogi i miasta
    dane: null,                    // plik ze stałymi punktami, np. 'dane.json'
    zakladki: ['malowanie', 'konflikt', 'punkty'],
    organizacje: null,             // null = wszystkie domyślne, [] = żadne
    wlasneOrganizacje: {},
    organizacjeZPliku: null,       // które organizacje brać z pliku "organizacjePlik": lista kluczy (np. ['opec', 'efta']); null = wszystkie
    panstwa: null,                 // plik z informacjami o państwach (np. 'dane/panstwa.json'): kliknięcie państwa bez narzędzia otwiera
                                   // okno z informacjami – takie jak okno obiektu – zamiast przybliżać mapę (instrukcja: wspolne/PANSTWA.md)
    handel: null,                  // folder z plikami handlu (np. 'dane/handel/': indeks.json + handel-<rok>.json) dla zakładek
                                   // okna państwa z polem typ: 'handel' (Eksport | Import, towary i partnerzy; wspolne/PANSTWA.md)
    warstwyDanych: [],             // dodatkowe warstwy linii z plików
    warstwyObiektow: null,         // plik z warstwami obiektów (np. 'dane/gospodarka.json'): { warstwy: [...], obiekty: [...] } –
                                   // znaczniki i ruchy włączane w menu „Warstwy”, z danymi w dymku (pole "gospodarka"); może być lista plików
    teczki: null,                  // adres archiwum (np. '../archiwum/index.html'): obiekt z polem "teczka" ma w oknie przycisk „Otwórz teczkę”
    potencjal: null,               // plik porównania potencjału państw (np. 'dane/potencjal.json' z narzedzia/robocze/potencjal.js):
                                   // przycisk „📊 Potencjał” obok „Warstwy”, widoczny w latach, które ma plik; okno rysuje wspolne/potencjal.js
    szlaki: null,                  // plik z domyślnymi, edytowalnymi szlakami
    koloryPanstw: null,            // plik z domyślnymi wypełnieniami państw ({ kraje: { kod: styl } }), wczytywany raz,
                                   // gdy mapa w tej przeglądarce nie ma jeszcze żadnych wypełnień państw
    widok: { srodek: [25, 10], zoom: 2 },
    lata: null,                    // { od, do, start, plik: 'granice/{rok}.json' } = oś czasu; od = do (jeden rok, np. mapa geograficzna)
                                   // = granice tego roku bez widocznej osi czasu
    flagi: null,                   // { folder: 'flagi/', indeks: 'flagi/flagi.json' } = wypełnianie flagami
    obiekty: null,                 // indeks gotowych obiektów: kategorie, kształty pomocnicze i pliki z obiektami
                                   // (każdy plik z zakresem lat; wczytywany dopiero dla roku, który go potrzebuje)
    gotoweTypy: null,              // rodzaje gotowych obiektów wczytywanych z cfg.obiekty, np. ['obszar'] = tylko kolonie, aneksje,
                                   // okupacje i inne terytoria (bez wydarzeń, ruchów wojsk i deportacji); null = wszystkie.
                                   // Gotowe zestawy: tylko te, których wszystkie obiekty są tych rodzajów (pole "typy" zestawu)
    ruchyWojsk: true,              // false = mapa bez ruchów wojsk i deportacji: bez tych narzędzi w edytorze, rodzajów w panelu
                                   // obiektów, pozycji eksportu i wpisów w legendzie
    warstwyObiektowWlaczone: false, // true = przy pierwszym otwarciu mapy wszystkie warstwy z cfg.warstwyObiektow są włączone
    mapy: null,                    // przełącznik map pod osią czasu: [{ klucz, nazwa, ikona, adres, opis }] (klucz = cfg.klucz mapy;
                                   // ta z kluczem bieżącej mapy jest zaznaczona). Przejście przenosi rok, kwartał, widok i podkład
                                   // w adresie (?rok=1939&kw=2&widok=52.1,19.4,5&podklad=fizyczna) – mapa docelowa zaczyna od nich
    zestawy: false,                // true = panel „Zestawy” pod panelem „Obiekty na mapie” (na telefonie pod przyciskiem Edytor); ręcznie składane zestawy obiektów
    akcjeZestawu: null,            // funkcja (zestaw) → lista elementów HTML dopisywanych do przycisków rozwiniętego zestawu
                                   // (np. „▶ Kronika” – wspolne/kronika/start.js); zestaw z pliku ma id "g-<id z pliku>" i staly: true
    ustawienia: false,             // true = przycisk „⚙ Ustawienia” w miejscu linku „← wszystkie mapy” (link jest w oknie
                                   // ustawień): legenda mapy oraz skróty klawiszowe z możliwością zmiany klawiszy
    obiektyOdZoomu: null,          // np. 5 = znaczniki, ruchy wojsk i deportacje widać dopiero od tego przybliżenia
                                   // (są stale narysowane, przy oddaleniu tylko niewidoczne); null = widać zawsze
    podklady: false,               // true = przycisk „🗺 Podkład” (prawy dolny róg): brak / fizyczna / fizyczna szczegółowa;
                                   // każdy podkład ma własny wygląd i własne kolory państw (patrz PODKLADY niżej)
    podkladStart: 'brak',          // podkład przy pierwszym otwarciu mapy w przeglądarce (potem zapamiętany wybór użytkownika)
    kopieSwiata: 'wszystkie'       // 'wszystkie' = świat zawsze w 3 kopiach (lewa, środkowa, prawa) – stan sprzed optymalizacji;
                                   // 'widoczne' = rysowane tylko kopie, które są (albo zaraz będą) w widoku – mniej SVG, szybsza mapa.
                                   // Adres ?kopie=wszystkie albo ?kopie=widoczne nadpisuje to ustawienie (do porównań)
  };
  const ADRES_GRANIC = 'https://raw.githubusercontent.com/johan/world.geo.json/master/countries.geo.json';
  const SVG_NS = 'http://www.w3.org/2000/svg';

  // ===== Podkłady mapy (opcja „podklady”) =====
  // Kafelki leżą pod granicami państw. „wyglad” to domyślny wygląd mapy na danym podkładzie – użytkownik zmienia go
  // w panelu „🗺 Podkład” osobno dla każdego podkładu:
  //   krajeKrycie   – krycie kolorów państw z edytora (w % krycia ustawionego przy kolorze),
  //   tloKrycie     – krycie tła państw bez koloru (ciemnogranatowe wypełnienie z podkładu „Brak”),
  //   obszaryKrycie – krycie obszarów: kolonii, okupacji, stref, własnych obszarów (w % ich krycia),
  //   graniceKolor / graniceKrycie / graniceGrubosc – linie granic państw,
  //   jasnosc / nasycenie – filtr kafelków (100 = bez zmian).
  // „Brak” z domyślnym wyglądem rysuje mapę dokładnie tak, jak przed dodaniem podkładów.
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
  const PODKLADY = {
    brak: {
      nazwa: 'Brak', ikona: '◼', opis: 'Ciemne tło – same granice i kolory państw (dotychczasowy wygląd mapy).',
      kafelki: [],
      wyglad: { krajeKrycie: 100, tloKrycie: 100, obszaryKrycie: 100, graniceKolor: '#4a5299', graniceKrycie: 100, graniceGrubosc: 1, jasnosc: 100, nasycenie: 100 }
    },
    fizyczna: {
      nazwa: 'Fizyczna', ikona: '⛰', opis: 'Ukształtowanie terenu i dna mórz, bez nazw i bez współczesnych granic.',
      kafelki: [
        // ogólna mapa fizyczna istnieje do przybliżenia 8, dalej cieniowany teren z rzekami (do 13, potem powiększany)
        { adres: `${ESRI}/World_Physical_Map/MapServer/tile/{z}/{y}/{x}`, maxZoom: 8, attribution: 'Tiles © Esri — Source: US National Park Service' },
        { adres: `${ESRI}/World_Terrain_Base/MapServer/tile/{z}/{y}/{x}`, minZoom: 9, maxNativeZoom: 13, maxZoom: 19, attribution: 'Tiles © Esri — Source: USGS, Esri, TANA, DeLorme, NPS' }
      ],
      wyglad: { krajeKrycie: 45, tloKrycie: 0, obszaryKrycie: 75, graniceKolor: '#262b52', graniceKrycie: 80, graniceGrubosc: 1, jasnosc: 85, nasycenie: 90 }
    },
    szczegolowa: {
      nazwa: 'Fizyczna szczegółowa', ikona: '🏙', opis: 'Teren, rzeki, miasta i drogi. Nazwy i granice na samym podkładzie są współczesne.',
      kafelki: [
        { adres: `${ESRI}/World_Topo_Map/MapServer/tile/{z}/{y}/{x}`, maxNativeZoom: 18, maxZoom: 19, attribution: 'Tiles © Esri — Esri, HERE, Garmin, USGS, FAO, NPS, NRCAN i społeczność GIS' }
      ],
      wyglad: { krajeKrycie: 30, tloKrycie: 0, obszaryKrycie: 55, graniceKolor: '#262b52', graniceKrycie: 85, graniceGrubosc: 1.5, jasnosc: 95, nasycenie: 100 }
    }
  };

  // ===== Symbole znaczników =====
  // Katalog symboli jest w pliku wspolne/symbole.js (obok silnika) – wczytywany sam, strony map nie muszą
  // go dołączać. Znacznik z polem "symbol" (klucz z katalogu) jest rysowany symbolem zamiast kółka.
  // Instrukcja: wspolne/SYMBOLE.md.
  const ADRES_SILNIKA = document.currentScript?.src;
  // Dołącza plik z katalogiem leżący obok silnika (globalna = nazwa zmiennej, którą plik ustawia)
  const wczytajKatalog = (plik, globalna) => new Promise(gotowe => {
    if (window[globalna] || !ADRES_SILNIKA) { gotowe(); return; }
    const s = document.createElement('script');
    s.src = new URL(plik, ADRES_SILNIKA).href;
    s.onload = s.onerror = () => gotowe();
    document.head.append(s);
  });
  const wczytanieSymboli = wczytajKatalog('symbole.js', 'MojaMapaSymbole');
  // Rodzaje ruchów wojsk (wspolne/ruchy.js, instrukcja: wspolne/RUCHY.md): wzór linii i kształt grotu strzałki
  const wczytanieRuchow = wczytajKatalog('ruchy.js', 'MojaMapaRuchy');
  const katalogRuchow = () => window.MojaMapaRuchy?.rodzaje ?? {};
  const rodzajRuchuZnany = k => typeof k === 'string' && k !== '' && Object.hasOwn(katalogRuchow(), k);
  // Groty strzałek w układzie 22 × 22, skierowane w prawo; środek (11, 11) leży na końcu trasy
  const GROTY_RUCHOW = {
    pelny: k => `<polygon points="1,2 21,11 1,20 6,11" fill="${k}"/>`,
    otwarty: k => `<polyline points="4,3 19,11 4,19" fill="none" stroke="${k}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    podwojny: k => `<polyline points="1.5,3 10.5,11 1.5,19" fill="none" stroke="${k}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<polyline points="10,3 19.5,11 10,19" fill="none" stroke="${k}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    potrojny: k => ['1,4 6,11 1,18', '7,3.5 12.5,11 7,18.5', '13,3 20,11 13,19']
      .map(p => `<polyline points="${p}" fill="none" stroke="${k}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`).join(''),
    pusty: k => `<polygon points="3,3.5 19.5,11 3,18.5 7.5,11" fill="none" stroke="${k}" stroke-width="2.4" stroke-linejoin="round"/>`,
    krzyzyk: k => `<path d="M5 5 L17 17 M17 5 L5 17" fill="none" stroke="${k}" stroke-width="4" stroke-linecap="round"/>`,
    poprzeczka: k => `<line x1="11" y1="1.5" x2="11" y2="20.5" stroke="${k}" stroke-width="4.4" stroke-linecap="round"/>`,
    kolo: k => `<circle cx="11" cy="11" r="6.4" fill="${k}"/>`,
    romb: k => `<polygon points="1.5,11 11,3 20.5,11 11,19" fill="${k}"/>`,
    // pełny grot z otwartą strzałką za nim: natarcie większe niż zwykły atak
    'pelny-otwarty': k => `<polygon points="9,2 21,11 9,20 12.5,11" fill="${k}"/>` +
      `<polyline points="1.5,3.5 7.5,11 1.5,18.5" fill="none" stroke="${k}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    // masywny pełny grot z szeroką poprzeczką frontu za nim: pełnoskalowa inwazja
    front: k => `<polygon points="8.5,0.5 21.5,11 8.5,21.5" fill="${k}"/>` +
      `<rect x="1.5" y="1" width="4.4" height="20" rx="1.4" fill="${k}"/>`,
    // skrzynia z małym grotem: szlak handlowy, przewóz towarów
    towar: k => `<rect x="1.5" y="4" width="13" height="14" rx="1.6" fill="${k}"/>` +
      `<path d="M3.5 8.6 H12.5 M3.5 13.4 H12.5" stroke="#0c0f1f" stroke-width="1.4"/>` +
      `<polygon points="15.5,5 21.5,11 15.5,17" fill="${k}"/>`,
    // kropla skierowana do przodu: rurociąg (ropa, gaz)
    kropla: k => `<path d="M21.5 11 C16.5 6.6 12.6 3.4 8 3.4 A7.6 7.6 0 0 0 8 18.6 C12.6 18.6 16.5 15.4 21.5 11 Z" fill="${k}"/>` +
      `<circle cx="8" cy="11" r="2.6" fill="#0c0f1f"/>`,
    // kółko z jasnym środkiem: stacja końcowa linii kolejowej
    stacja: k => `<circle cx="11" cy="11" r="7" fill="#ffffff" stroke="${k}" stroke-width="3.6"/>`
  };
  const grotRuchu = (rodzaj, kolor) => (GROTY_RUCHOW[katalogRuchow()[rodzaj]?.grot] ?? GROTY_RUCHOW.pelny)(kolor);
  // Wzór linii rodzaju ruchu dla danej grubości (null = ciągła). Końce linii są zaokrąglone, więc kreska ma
  // „długość − grubość”, a przerwa „przerwa + grubość” – dzięki temu widoczne kreski i przerwy mają zadane proporcje.
  // Nakładka rodzaju ruchu (pole "nakladka" w wspolne/ruchy.js): druga, węższa linia rysowana na wierzchu –
  // np. ciemne kreski na linii kolejowej albo ciemny środek rury. { kolor, szer (ułamek grubości), kreska (wielokrotności
  // grubości, końce proste) } – zwraca { kolor, grubosc, kreska } dla danej grubości linii albo null.
  function nakladkaRodzaju(rodzaj, grubosc) {
    const n = katalogRuchow()[rodzaj]?.nakladka;
    if (!n) return null;
    const g = Math.max(1, grubosc * (n.szer ?? 0.5));
    return {
      kolor: n.kolor ?? '#0c0f1f', grubosc: +g.toFixed(1),
      kreska: Array.isArray(n.kreska) && n.kreska.length >= 2 ? n.kreska.map(v => +(v * grubosc).toFixed(1)).join(' ') : null
    };
  }
  function kreskaRodzaju(rodzaj, grubosc) {
    const wzor = katalogRuchow()[rodzaj]?.kreska;
    if (!Array.isArray(wzor) || wzor.length < 2) return null;
    return wzor.map((v, i) => (i % 2 === 0 ? Math.max(0.1, (v - 1) * grubosc) : (v + 1) * grubosc)).map(v => +v.toFixed(1)).join(' ');
  }
  // Miniatura rodzaju ruchu (linia ze wzorem i grotem) w kolorze currentColor – do siatki wyboru rodzaju.
  // rodzaj '' = zwykła strzałka.
  function svgRodzajuRuchu(rodzaj, szer = 56, wys = 22, grubosc = 2.6) {
    const r = Math.min(wys - 2, Math.round(10 + grubosc * 2)), y = wys / 2;
    const kreska = (rodzaj && kreskaRodzaju(rodzaj, grubosc)) || '';
    const nak = rodzaj ? nakladkaRodzaju(rodzaj, grubosc * 1.5) : null;
    return `<svg class="rz" width="${szer}" height="${wys}" viewBox="0 0 ${szer} ${wys}" aria-hidden="true">` +
      `<line x1="3" y1="${y}" x2="${szer - r / 2 - 2}" y2="${y}" stroke="currentColor" stroke-width="${nak ? grubosc * 1.5 : grubosc}" stroke-linecap="round"${kreska ? ` stroke-dasharray="${kreska}"` : ''}/>` +
      (nak ? `<line x1="5" y1="${y}" x2="${szer - r / 2 - 4}" y2="${y}" stroke="${nak.kolor}" stroke-width="${nak.grubosc}"${nak.kreska ? ` stroke-dasharray="${nak.kreska}"` : ''}/>` : '') +
      `<svg x="${szer - r - 2}" y="${y - r / 2}" width="${r}" height="${r}" viewBox="0 0 22 22">${grotRuchu(rodzaj, 'currentColor')}</svg></svg>`;
  }
  // Siatka wyboru rodzaju ruchu: pierwszy przycisk = zwykła strzałka. Przyciski mają data-rodzaj-ruchu (pusty = zwykła strzałka);
  // kolor miniatur dziedziczą z elementu nadrzędnego (CSS color).
  function siatkaRuchow(wybrany) {
    const przycisk = (klucz, nazwa, opis) => `<button type="button" class="rz-przycisk${(klucz || '') === (wybrany || '') ? ' aktywny' : ''}" data-rodzaj-ruchu="${esc(klucz)}"` +
      ` title="${esc(nazwa)}${opis ? ` – ${esc(opis)}` : ''}${klucz ? ` (w pliku: &quot;rodzajRuchu&quot;: &quot;${esc(klucz)}&quot;)` : ''}">${svgRodzajuRuchu(klucz)}</button>`;
    const rodzaje = Object.entries(katalogRuchow());
    return `<div class="rz-siatka">${przycisk('', 'Zwykła strzałka', 'linia ciągła z pełnym grotem, bez rodzaju')}` +
      `${rodzaje.map(([k, r]) => przycisk(k, r.nazwa ?? k, r.opis)).join('')}</div>`;
  }
  const katalogSymboli = () => window.MojaMapaSymbole?.symbole ?? {};
  const symbolZnany = k => typeof k === 'string' && k !== '' && Object.hasOwn(katalogSymboli(), k);
  const rozmiarSymbolu = () => window.MojaMapaSymbole?.rozmiar ?? 24;
  // Wielkości do wyboru w edytorze (pole "rozmiar" znacznika = mnożnik wielkości)
  const ROZMIARY_ZNACZNIKOW = [[0.75, 'Mały'], [1, 'Zwykły'], [1.35, 'Duży'], [1.75, 'Bardzo duży']];
  // SVG symbolu: pod spodem ciemny obrys (ten sam rysunek, grubiej), na wierzchu rysunek w kolorze znacznika.
  // kolor = null: kolor dziedziczony z otoczenia (CSS color), np. w siatce wyboru symboli.
  function svgSymbolu(klucz, kolor, px) {
    const rysunek = katalogSymboli()[klucz]?.rysunek ?? '';
    return `<svg class="sz" viewBox="0 0 24 24" width="${px}" height="${px}"${kolor ? ` style="color:${esc(kolor)}"` : ''} aria-hidden="true">` +
      `<g class="sz-obrys">${rysunek}</g><g class="sz-rys">${rysunek}</g></svg>`;
  }
  // Siatka wyboru symbolu (kółko + symbole z katalogu w grupach); wybrany = klucz albo null (kółko).
  // Przyciski mają data-symbol (pusty = kółko); kolor symboli dziedziczą z elementu nadrzędnego.
  function siatkaSymboli(wybrany, px = 22) {
    const K = window.MojaMapaSymbole;
    const przycisk = (klucz, nazwa, opis, ikona) => `<button type="button" class="sz-przycisk${(klucz || null) === (wybrany || null) ? ' aktywny' : ''}"` +
      ` data-symbol="${esc(klucz)}" title="${esc(nazwa)}${opis ? ` – ${esc(opis)}` : ''}${klucz ? ` (w pliku: &quot;symbol&quot;: &quot;${esc(klucz)}&quot;)` : ''}">${ikona}</button>`;
    const kolko = `<svg class="sz" viewBox="0 0 24 24" width="${px}" height="${px}" aria-hidden="true"><circle cx="12" cy="12" r="6.5" fill="currentColor" stroke="#0c0f1f" stroke-width="2"/></svg>`;
    let html = `<div class="sz-siatka">${przycisk('', 'Kółko', 'domyślny wygląd znacznika', kolko)}</div>`;
    if (!K?.symbole) return html + '<p class="podpowiedz-mala">Nie wczytano katalogu symboli (wspolne/symbole.js).</p>';
    const grupy = (K.grupy ?? []).map(g => ({ ...g, symbole: [] }));
    const grupaInne = () => grupy.find(g => g.id === 'inne') ?? grupy[grupy.push({ id: 'inne', nazwa: 'Inne', symbole: [] }) - 1];
    for (const [k, d] of Object.entries(K.symbole)) (grupy.find(g => g.id === d.grupa) ?? grupaInne()).symbole.push([k, d]);
    return html + grupy.filter(g => g.symbole.length).map(g => `<div class="sz-grupa">${esc(g.nazwa)}</div>` +
      `<div class="sz-siatka">${g.symbole.map(([k, d]) => przycisk(k, d.nazwa ?? k, d.opis, svgSymbolu(k, null, px))).join('')}</div>`).join('');
  }
  // Dowolny kolor CSS (np. „hsl(…)” własnych znaczników) jako #rrggbb – do pola wyboru koloru
  function kolorNaHex(kolor) {
    const c = document.createElement('canvas').getContext('2d');
    c.fillStyle = '#888888';
    c.fillStyle = String(kolor ?? '');
    return /^#[0-9a-f]{6}$/i.test(c.fillStyle) ? c.fillStyle : '#888888';
  }

  // ===== Interfejs (tytuł, edytor, warstwy) =====
  function wstrzyknijInterfejs(cfg) {
    const ma = nazwa => cfg.zakladki.includes(nazwa);

    // z ustawieniami link „← wszystkie mapy” przenosi się do okna ustawień, a jego miejsce zajmuje przycisk
    const link = cfg.ustawienia
      ? '<button type="button" class="wstecz" id="ustawienia-przycisk" title="Legenda mapy, skróty klawiszowe i link do wszystkich map">⚙ Ustawienia</button>'
      : gdy(cfg.menu, `<a class="wstecz" href="${esc(cfg.menu)}">← wszystkie mapy</a>`);
    const naglowek = cfg.naglowek === 'link'
      ? gdy(cfg.menu || cfg.ustawienia, `<div class="tytul tylko-link">${link}</div>`)
      : `<div class="tytul"><h1>${esc(cfg.tytul)}</h1>${gdy(cfg.podtytul, `<p>${esc(cfg.podtytul)}</p>`)}${link}</div>`;

    // Przełącznik map (cfg.mapy) – pod osią czasu, na środku. Odnośnik do innej mapy dostaje przy kliknięciu
    // bieżący rok, kwartał, widok i podkład (start → adresZmianyMapy)
    const mapy = (cfg.mapy ?? []).filter(m => m?.adres && m?.nazwa);
    const zawartoscMapy = m => `<span class="zm-ikona" aria-hidden="true">${esc(m.ikona ?? '🗺')}</span><span class="zm-nazwa">${esc(m.nazwa)}</span>`;
    const przelacznikMap = gdy(mapy.length > 1, `
      <nav id="zmiana-mapy" aria-label="Zmiana mapy">
        ${mapy.map(m => (m.klucz === cfg.klucz
          ? `<span class="zm-mapa aktywna" aria-current="page" title="${esc(m.opis ?? m.nazwa)} – otwarta">${zawartoscMapy(m)}</span>`
          : `<a class="zm-mapa" href="${esc(m.adres)}" data-adres="${esc(m.adres)}" title="Przełącz na: ${esc(m.opis ?? m.nazwa)} (ten sam rok, widok i podkład)">${zawartoscMapy(m)}</a>`)).join('')}
      </nav>`);

    const bezRuchow = cfg.ruchyWojsk === false;
    const ZAKLADKI = [
      ['malowanie', '🎨 Terytoria'],
      ['konflikt', bezRuchow ? '🏴 Aneksje i okupacje' : '⚔ Operacje wojskowe'],
      ['szlaki', '🚢 Szlaki handlowe'],
      ['punkty', '📍 Znaczniki']
    ];
    // Rysowanie obszaru wielokątem jest w zakładce „Operacje wojskowe”; mapa bez tej zakładki ma je w „Terytoriach”
    const wielokat = ['teren', 'Obszar: wielokąt'];
    const NARZEDZIA = {
      malowanie: [['kraj', 'Wypełnij państwo'], ['prostokat', 'Obszar: prostokąt'], ['lasso', 'Obszar: odręcznie'],
                  ...(ma('konflikt') ? [] : [wielokat]), ['edycja', 'Edytuj obiekt'], ['gumka', 'Usuń obiekt']],
      konflikt: [...(bezRuchow ? [] : [['strzalka', 'Dodaj ruch wojsk'], ['deportacja', 'Dodaj deportację']]), wielokat,
                 ['zajecie', 'Aneksja / okupacja'], ['edycja', 'Edytuj obiekt'], ['gumka', 'Usuń obiekt']],
      szlaki: [['szlak', 'Dodaj szlak'], ['edycja', 'Edytuj szlak'], ['gumka', 'Usuń szlak']],
      punkty: [['punkt', 'Dodaj znacznik'], ['edycja-znacznika', 'Edytuj znacznik']]
    };
    const DODATKI = {
      szlaki: `<button class="btn" id="szlak-nazwa">Właściwości szlaku</button>
               <button class="btn" id="szlaki-domyslne">↺ Przywróć szlaki domyślne</button>`
    };

    const zakladki = ZAKLADKI.filter(([id]) => ma(id))
      .map(([id, nazwa]) => `<button class="btn" data-zakladka="${id}">${nazwa}</button>`).join('');
    const grupy = Object.entries(NARZEDZIA).filter(([z]) => ma(z)).map(([z, lista]) => `
      <div class="narzedzia" data-dla="${z}" hidden>
        ${lista.map(([n, nazwa]) => `<button class="btn" data-narzedzie="${n}">${nazwa}</button>`).join('')}
        ${DODATKI[z] ?? ''}
      </div>`).join('');

    const blokFlag = gdy(cfg.flagi, `
      <div id="blok-flagi" hidden>
        <label class="etykieta"><input type="checkbox" id="flaga-auto" checked> Automatyczna flaga państwa (zależna od roku)</label>
        <input type="search" id="flaga-szukaj" placeholder="Szukaj państwa, np. Francja…" autocomplete="off">
        <div class="etykieta" id="flaga-licznik"></div>
        <div id="flagi-siatka"></div>
        <button class="btn" id="flagi-wszystkie" title="Każde państwo otrzymuje własną flagę, we wszystkich latach">🏳 Zastosuj flagi do wszystkich państw</button>
      </div>`);

    document.body.insertAdjacentHTML('afterbegin', `
      ${naglowek}
      ${przelacznikMap}
      <div id="edytor">
        <button id="edytor-przycisk">✎ Edytor</button>
        <div id="edytor-panel" class="panel" data-tryb="${cfg.zakladki[0]}" hidden>
          <div class="zakladki">${zakladki}</div>
          ${grupy}
          <p class="podpowiedz" id="podpowiedz">Wybierz narzędzie powyżej.</p>

          <span class="etykieta">Kolor</span>
          <div class="paleta" id="paleta"></div>
          <input type="color" id="kolor" value="#c0392b">
          <span class="etykieta">Nasycenie</span>
          <input type="range" id="nasycenie" min="0" max="100" value="100">

          ${gdy(ma('punkty'), `
          <div class="tylko-punkty">
            <span class="etykieta">Symbol nowego znacznika</span>
            <div class="sz-wybor" id="symbol-nowego"></div>
            <span class="etykieta">Wielkość nowego znacznika</span>
            <select id="rozmiar-nowego">
              ${ROZMIARY_ZNACZNIKOW.map(([r, nazwa]) => `<option value="${r}"${r === 1 ? ' selected' : ''}>${nazwa}</option>`).join('')}
            </select>
          </div>`)}

          <div class="tylko-malowanie">
            <span class="etykieta">Krycie wypełnienia</span>
            <input type="range" id="krycie" min="10" max="100" value="75">
            <span class="etykieta">Styl wypełnienia</span>
            <select id="wzor">
              <option value="jednolity">Jednolity</option>
              <option value="pasy">Kreskowanie ukośne</option>
              <option value="poziome">Kreskowanie poziome</option>
              <option value="kratka">Siatka</option>
              <option value="kropki">Kropkowanie</option>
              ${gdy(cfg.flagi, '<option value="flaga">🏳 Flaga państwa</option>')}
            </select>
            <div id="blok-kolor2" hidden>
              <label class="etykieta"><input type="checkbox" id="uzyj-kolor2"> <span id="etykieta-kolor2"></span></label>
              <input type="color" id="kolor2" value="#f1c40f">
            </div>
            ${blokFlag}
          </div>

          <div class="tylko-konflikt">
            <span class="etykieta">Grubość linii</span>
            <input type="range" id="grubosc" min="1" max="10" value="4">
            <label class="etykieta"><input type="checkbox" id="przerywana"> Linia przerywana</label>
          </div>

          ${gdy(ma('konflikt') && !bezRuchow, `
          <div class="tylko-ruch">
            <span class="etykieta">Rodzaj nowego ruchu wojsk</span>
            <div class="rz-wybor" id="ruch-siatka"></div>
            <p class="podpowiedz-mala" id="ruch-rodzaj-opis"></p>
          </div>`)}

          ${gdy(ma('konflikt'), `
          <div class="tylko-zajecie">
            <span class="etykieta">Rodzaj zajęcia</span>
            <select id="zajecie-rodzaj">
              <option value="aneksja">Aneksja całego państwa (fiolet + flaga państwa zaanektowanego)</option>
              <option value="czesc">Aneksja części terytorium (szary)</option>
              <option value="okupacja">Okupacja (niebieski + flaga państwa okupowanego)</option>
            </select>
            <span class="etykieta">Państwo anektujące / okupujące</span>
            <select id="zajecie-wladca"><option value="">— wybierz państwo —</option></select>
            <p class="podpowiedz-mala">Zajęty obszar staje się na mapie częścią tego państwa.</p>
          </div>`)}

          <div class="podglad" id="podglad-koloru"></div>

          <div class="stopka">
            <button class="btn" id="cofnij" title="Ctrl+Z">↶ Cofnij</button>
            <button class="btn" id="ponow" title="Ctrl+Y">↷ Ponów</button>
            <button class="btn" id="usun-zaznaczony" hidden>Usuń zaznaczone</button>
          </div>
          <div class="stopka">
            <button class="btn" id="eksport" title="Eksportuj wybrane dane tej mapy do pliku JSON">⬇ Eksportuj dane</button>
            <button class="btn" id="import" title="Importuj dane mapy z pliku JSON">⬆ Importuj dane</button>
            <input type="file" id="import-plik" accept=".json,application/json" hidden>
            <button class="btn niebezp" id="wyczysc">🗑 Wyczyść dane…</button>
          </div>
        </div>
        ${gdy(cfg.zestawy, '<div id="panel-zestawow" class="panel"></div>')}
      </div>

      <div id="pasek-rysowania" hidden>
        <button class="btn aktywny" id="rys-zakoncz">✓ Zatwierdź</button>
        <button class="btn" id="rys-cofnij">↶ Cofnij wierzchołek</button>
        <button class="btn niebezp" id="rys-anuluj">✕ Anuluj</button>
      </div>

      <div id="warstwy">
        <div id="warstwy-lista" class="panel" hidden></div>
        <div class="warstwy-rzad">
          <button id="warstwy-przycisk">☰ Warstwy</button>
          ${gdy(cfg.potencjal, '<button type="button" id="potencjal-przycisk" hidden>📊 Potencjał<span class="tylko-szeroki"> państw</span></button>')}
        </div>
      </div>`);

    if (!document.getElementById('map')) document.body.insertAdjacentHTML('beforeend', '<div id="map"></div>');
  }

  // ===== Start mapy =====
  function start(ustawienia = {}) {
    const cfg = { ...USTAWIENIA_DOMYSLNE, ...ustawienia };
    cfg.wlasneOrganizacje ??= {};
    cfg.warstwyDanych ??= [];

    // Stan przekazany przez przełącznik map (cfg.mapy): ?rok=1939&kw=2&widok=52.1,19.4,5&podklad=fizyczna – mapa zaczyna
    // od tego roku, kwartału, widoku i podkładu. ?rok=1953&obiekt=<id z pliku roku> (linki ze strony archiwum/) – mapa pokazuje
    // ten obiekt i otwiera jego opis (pokazObiektZAdresu). Parametry są potem usuwane z adresu (inne, np. ?kopie=, zostają).
    const PARAMETRY_STANU = ['rok', 'kw', 'widok', 'podklad', 'obiekt'];
    const adresStrony = new URL(location.href);
    const parametry = adresStrony.searchParams;
    const rokZAdresu = parseInt(parametry.get('rok'), 10);
    if (cfg.lata && rokZAdresu >= cfg.lata.od && rokZAdresu <= cfg.lata.do) cfg.lata = { ...cfg.lata, start: rokZAdresu };
    let kwartalZAdresu = cfg.lata ? parseInt(parametry.get('kw'), 10) : 0;   // 1–4; zużywany przy pierwszym wczytaniu roku
    if (!(kwartalZAdresu >= 1 && kwartalZAdresu <= 4)) kwartalZAdresu = 0;
    const [latZAdresu, lngZAdresu, zoomZAdresu] = (parametry.get('widok') ?? '').split(',').map(v => (v.trim() === '' ? NaN : Number(v)));
    if ([latZAdresu, lngZAdresu, zoomZAdresu].every(Number.isFinite)) {
      cfg.widok = { srodek: [Math.max(-85, Math.min(85, latZAdresu)), lngZAdresu], zoom: zoomZAdresu };
    }
    const podkladZAdresu = parametry.get('podklad');
    const obiektZAdresu = parametry.get('obiekt');
    if (PARAMETRY_STANU.some(p => parametry.has(p))) {
      PARAMETRY_STANU.forEach(p => parametry.delete(p));
      const reszta = parametry.toString();
      try { history.replaceState(history.state, '', `${adresStrony.pathname}${reszta ? `?${reszta}` : ''}${adresStrony.hash}`); } catch { /* np. file:// */ }
    }

    // Mapa szczegółowa nie ma granic krajów do malowania, więc ma tylko punkty
    const szczegolowa = cfg.podklad === 'szczegolowa';
    if (szczegolowa) Object.assign(cfg, { zakladki: ['punkty'], organizacje: [], wlasneOrganizacje: {} });
    if (!cfg.zakladki?.length) cfg.zakladki = ['malowanie'];

    document.title = cfg.tytul;
    wstrzyknijInterfejs(cfg);

    const $ = id => document.getElementById(id);
    const waskiEkran = () => matchMedia('(max-width: 760px), (max-height: 500px)').matches;   // telefon (też poziomo) – jak @media w styl.css
    const zestawyPodObiektami = () => Boolean($('panel-zestawow')?.closest('#panele-prawe'));   // panel zestawów stoi w prawej kolumnie
    const KLUCZ = cfg.klucz;
    const KOPIE_WSZYSTKIE = [-360, 0, 360];   // świat powtórzony w lewo i w prawo
    const TRYB_KOPII = new URLSearchParams(location.search).get('kopie') ?? cfg.kopieSwiata;
    let KOPIE = KOPIE_WSZYSTKIE;           // kopie aktualnie rysowane (przy trybie „widoczne” – tylko te potrzebne w widoku)
    const ORGANIZACJE = { ...ORGANIZACJE_DOMYSLNE, ...cfg.wlasneOrganizacje };
    const kluczeOrg = [...new Set([...(cfg.organizacje ?? Object.keys(ORGANIZACJE_DOMYSLNE)), ...Object.keys(cfg.wlasneOrganizacje)])]
      .filter(k => ORGANIZACJE[k]);

    // ---------- Stan programu ----------
    let narzedzie = null;
    let wybrany = null;              // zaznaczony kształt: { id, dx }
    let wybranyKraj = null;          // zaznaczony kraj (do zmiany koloru)
    let rys = null;                  // rysowanie punkt po punkcie w toku
    let zaznaczanie = null;          // zaznaczanie prostokątem / odręczne w toku
    let edytorOtwarty = false;
    let rodzajNowego = '';           // rodzaj nowych ruchów wojsk (klucz z wspolne/ruchy.js; pusty = zwykła strzałka)
    let stylZapamietany = false;
    let biezacyRok = null;
    // Rok może być podzielony na kwartały (pliki obiektów z polem "kwartal" w indeksie, np. 1939-I.json…1939-IV.json):
    // przyciski I–IV na osi czasu wybierają kwartał, a obiekt trwający dłużej niż kwartał jest w plikach każdego z nich.
    let biezacyKwartal = 0;              // domyślnie cały rok (I–IV); po zmianie roku znów 0
    const latyKwartalne = new Set();     // lata podzielone na kwartały
    const RZYMSKIE_KWARTALY = ['I', 'II', 'III', 'IV'];
    // Kwartał 0 = cały rok bez podziału: obiekty z pliku całego roku (wpis indeksu z "kwartal": 0, np. 1939.json)
    const kwartalnyRok = () => biezacyRok != null && latyKwartalne.has(biezacyRok);
    let odswiezKwartaly = () => {};      // oś czasu wpisuje tu odświeżenie przycisków kwartałów
    let przejdzDoKwartalu = null;        // oś czasu wpisuje tu funkcję zmiany kwartału
    let rokDanychKrajow = null;      // rok, którego granice są obecnie w daneKraje
    let FLAGI = null;                // dane flag (cfg.flagi.indeks)
    let wybranaFlaga = null;         // flaga wybrana w siatce
    let GOTOWE = null;               // gotowe obiekty z pliku (cfg.obiekty)
    const gotoweKsztalty = [];       // gotowe obszary i ruchy wojsk (w formacie kształtów edytora)
    const gotoweZnaczniki = [];
    let odswiezPanelObiektow = null; // panel po prawej wpisuje tu swoją funkcję
    let odswiezPanelZestawow = null; // panel zestawów (pod panelem obiektów) wpisuje tu swoją funkcję
    let przejdzDoRoku = null;        // oś czasu wpisuje tu funkcję zmiany roku
    let opisSkrotu = () => '';       // skróty klawiszowe wpisują tu funkcję: id komendy -> nazwa klawisza (do podpowiedzi)
    let otworzLegende = null;        // okno ustawień wpisuje tu funkcję otwierającą je na zakładce „Legenda”
    let obiektWOknie = null;
    let celZAdresu = null;           // id obiektu z adresu (?obiekt=): widoczny mimo filtrów, ze złotym pierścieniem – do otwarcia innego obiektu
    let krajWOknie = null;           // klucz państwa, którego informacje pokazuje okno (cfg.panstwa)
    let zakladkaKraju = null;        // nazwa otwartej zakładki okna państwa (null = pierwsza); zostaje przy zmianie roku, inne państwo zaczyna od pierwszej
    let warstwaKrajuWOknie = null;   // kliknięta część tego państwa na mapie (do przycisku „Przybliż do państwa”)
    let INFO_PANSTW = null;          // informacje o państwach z pliku cfg.panstwa: { klucz państwa: [wpisy] }
    let ZRODLA_PANSTW = {};          // wspólne opisy źródeł z tego pliku: wpis podaje je jako "@klucz"
    let handelKierunek = 'eksport', handelTowar = null;   // zakładka „Handel” okna państwa: Eksport/Import i rozwinięty towar (kod HS)
    let zakladkaOkna = 'opis', idZakladkiOkna = null;   // aktywna karta okna ruchu wojsk: 'opis' albo 'szczegoly'
    let zestawyZPliku = null;        // gotowe zestawy z indeksu obiektów (przeliczone do formatu stanu)
    let filtrZestawow;               // undefined = do przeliczenia, null = żaden zestaw nie jest włączony, Set = id obiektów

    const zapisany = pamiec.czytaj(KLUCZ, null) ?? {};
    let stan = {
      kraje: zapisany.kraje ?? {}, ksztalty: zapisany.ksztalty ?? [], punkty: zapisany.punkty ?? [],
      zestawy: zapisany.zestawy ?? [],      // własne zestawy obiektów: { id, nazwa, opis, obiekty: [{ id, nazwa, rok, rokDo }] }
      wyglad: zapisany.wyglad ?? {},        // wygląd gotowych znaczników zmieniony w tej przeglądarce: id -> { symbol, kolor, rozmiar }
      // Z podkładami (cfg.podklady) każdy podkład ma własne kolory państw: „kraje” należą do podkładu „podkladKrajow”,
      // kolory pozostałych podkładów leżą w „krajePodkladow” (podkład -> kraje)
      ...(cfg.podklady ? { podkladKrajow: zapisany.podkladKrajow ?? 'brak', krajePodkladow: zapisany.krajePodkladow ?? {} } : {})
    };

    function zapisz() {
      filtrZestawow = undefined;
      pamiec.zapisz(KLUCZ, stan);
      planujOdswiezeniePanelu();
    }
    const noweId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

    // ---------- Cofanie (Ctrl+Z) i ponawianie (Ctrl+Y) ----------
    const cofnijStos = [];
    const ponowStos = [];

    function odswiezPrzyciskiHistorii() {
      $('cofnij').disabled = !cofnijStos.length;
      $('ponow').disabled = !ponowStos.length;
    }
    function zapamietaj() {
      cofnijStos.push(JSON.stringify(stan));
      if (cofnijStos.length > 100) cofnijStos.shift();
      ponowStos.length = 0;
      odswiezPrzyciskiHistorii();
    }
    function cofnij() {
      if (!cofnijStos.length) return;
      ponowStos.push(JSON.stringify(stan));
      stan = JSON.parse(cofnijStos.pop());
      przerysujWszystko();
    }
    function ponow() {
      if (!ponowStos.length) return;
      cofnijStos.push(JSON.stringify(stan));
      stan = JSON.parse(ponowStos.pop());
      przerysujWszystko();
    }
    function przerysujWszystko() {
      dopasujKrajeDoPodkladu();      // po cofnięciu / imporcie kolory państw mogą należeć do innego podkładu
      filtrZestawow = undefined;
      wybrany = null;
      wybranyKraj = null;
      uchwyty.clearLayers();
      $('usun-zaznaczony').hidden = true;
      warstwyKsztaltow.forEach(warstwy => warstwy.forEach(l => map.removeLayer(l)));
      warstwyKsztaltow.clear();
      usunWzoryFlag('fl-s-');
      stan.ksztalty.forEach(narysujKsztalt);
      gotoweKsztalty.forEach(narysujKsztalt);
      Object.keys(warstwyKrajow).forEach(odswiezKraj);
      narysujPunkty();
      odswiezPodkladJesliTrzeba();
      zamknijOkno();
      zapisz();
      odswiezPrzyciskiHistorii();
    }

    // ---------- Mapa ----------
    const map = L.map('map', {
      minZoom: 2,
      zoomControl: false,
      doubleClickZoom: false,
      maxBounds: [[-85, -540], [85, 540]],
      maxBoundsViscosity: 1.0
    }).setView(cfg.widok.srodek, cfg.widok.zoom);
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Kopie świata (tryb „widoczne”): środkowa jest zawsze; lewa i prawa tylko, gdy widok (z zapasem pół szerokości
    // ekranu) zachodzi na ich obszar. Dzięki temu przy dużym przybliżeniu SVG ma 3× mniej punktów.
    function potrzebneKopie() {
      if (TRYB_KOPII !== 'widoczne') return KOPIE_WSZYSTKIE;
      const b = map.getBounds();
      const zapas = (b.getEast() - b.getWest()) / 2;
      return KOPIE_WSZYSTKIE.filter(dx => dx === 0 || (b.getEast() + zapas > dx - 180 && b.getWest() - zapas < dx + 180));
    }
    KOPIE = potrzebneKopie();

    map.createPane('kraje').style.zIndex = 410;
    map.createPane('ksztalty').style.zIndex = 420;
    map.createPane('linie').style.zIndex = 425;      // ruchy wojsk, deportacje i szlaki – zawsze nad obszarami
    map.createPane('dane').style.zIndex = 430;
    map.createPane('odnosniki').style.zIndex = 445;   // linie od rozsuniętych znaczników do ich miejsca
    map.createPane('punkty').style.zIndex = 450;
    const rendKraje = L.svg({ pane: 'kraje' }).addTo(map);
    const rendKsztalty = L.svg({ pane: 'ksztalty' }).addTo(map);
    const rendLinie = L.svg({ pane: 'linie' }).addTo(map);

    const warstwyKsztaltow = new Map();               // id kształtu -> warstwy na mapie
    const uchwyty = L.layerGroup().addTo(map);        // kropki do edycji kształtu
    const podglad = L.layerGroup().addTo(map);        // podgląd rysowania
    const grupaPunktow = L.layerGroup().addTo(map);   // znaczniki
    const grupaOdnosnikow = L.layerGroup().addTo(map); // linie do miejsc rozsuniętych znaczników
    const grupaIkon = L.layerGroup().addTo(map);      // ikony organizacji
    const warstwyPunktow = new Map();                 // id znacznika -> jego kółka na mapie (wszystkie kopie świata)

    // Podpisy na mapie: obiekty "typ": "napis" z pliku warstw (cfg.warstwyObiektow), np. nazwa ludu i jego podgrup.
    // Pola: nazwa, lat, lng, wielkosc ('duzy' – rozstrzelone wersaliki | 'maly'), kolor, odZoomu / doZoomu (zakres przybliżeń).
    // Widoczne, gdy ich warstwa jest włączona w menu „Warstwy”; nie reagują na mysz (nie zasłaniają obszarów).
    map.createPane('napisy').style.zIndex = 440;
    map.getPane('napisy').style.pointerEvents = 'none';
    const gotoweNapisy = [];
    const grupaNapisow = L.layerGroup().addTo(map);
    function narysujNapisy() {
      grupaNapisow.clearLayers();
      const z = map.getZoom();
      for (const s of gotoweNapisy) {
        if (!widoczny(s) || z < (s.odZoomu ?? 0) || z > (s.doZoomu ?? Infinity)) continue;
        const html = `<span class="napis-mapy-tekst napis-${s.wielkosc === 'duzy' ? 'duzy' : 'maly'}"${s.kolor ? ` style="color:${esc(s.kolor)}"` : ''}>${esc(s.nazwa ?? '')}</span>`;
        for (const dx of KOPIE_WSZYSTKIE) {
          grupaNapisow.addLayer(L.marker([s.lat, s.lng + dx], {
            pane: 'napisy', interactive: false, keyboard: false,
            icon: L.divIcon({ className: 'napis-mapy', html, iconSize: null })
          }));
        }
      }
    }
    map.on('zoomend', () => { if (gotoweNapisy.length) narysujNapisy(); });   // napisy dochodzą dopiero z wczytanego pliku warstw
    const DYMEK = { sticky: true, className: 'dymek-obiektu' };

    // Znaczniki, ruchy wojsk i deportacje widać dopiero od przybliżenia cfg.obiektyOdZoomu. Przy mniejszym są dalej
    // narysowane – ukrywa je tylko klasa CSS – więc przy przybliżaniu nic nie trzeba wczytywać ani rysować od nowa.
    // Przy otwartym edytorze nic nie jest ukrywane; obiekt otwarty w oknie widać zawsze (klasa obiekt-wyrozniony).
    function odswiezUkrycieObiektow() {
      if (!cfg.obiektyOdZoomu) return;
      map.getContainer().classList.toggle('obiekty-ukryte', !edytorOtwarty && map.getZoom() < cfg.obiektyOdZoomu);
    }
    map.on('zoomend', odswiezUkrycieObiektow);
    odswiezUkrycieObiektow();

    function ustawWyroznienie() {
      map.getContainer().querySelectorAll('.obiekt-z-adresu').forEach(e => e.classList.remove('obiekt-z-adresu'));
      if (celZAdresu && obiektWOknie && obiektWOknie.id !== celZAdresu) celZAdresu = null;
      // pary [symbol albo kółko, pole kliknięcia]: klasę (pierścień, wygląd w styl.css) dostaje pierwszy element pary
      (warstwyPunktow.get(celZAdresu) ?? []).forEach((l, i) => { if (i % 2 === 0) l.getElement?.()?.classList.add('obiekt-z-adresu'); });
      if (!cfg.obiektyOdZoomu) return;
      map.getContainer().querySelectorAll('.obiekt-wyrozniony').forEach(e => e.classList.remove('obiekt-wyrozniony'));
      if (!obiektWOknie) return;
      const warstwy = [...(warstwyKsztaltow.get(obiektWOknie.id) ?? []), ...(warstwyPunktow.get(obiektWOknie.id) ?? [])];
      for (const l of warstwy) l.getElement?.()?.classList.add('obiekt-wyrozniony');
    }

    // Po przewinięciu poza ±180° wracamy do głównej kopii świata
    map.on('moveend', () => {
      const c = map.getCenter();
      if (Math.abs(c.lng) <= 180) return;
      const przesuw = Math.sign(c.lng) * 360;
      map.setView([c.lat, c.lng - przesuw], map.getZoom(), { animate: false });
      if (wybrany) { wybrany.dx -= przesuw; pokazUchwyty(); }
    });

    // ---------- Kolory i wzory ----------
    function hexToHsl(hex) {
      const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const l = (max + min) / 2;
      let h = 0, s = 0;
      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h *= 60;
      }
      return [h, s * 100, l * 100];
    }
    // alfa (opcjonalnie): 0..1, żeby dostać kolor półprzezroczysty
    function kolorZNasyceniem(hex, nasycenie, alfa) {
      const [h, s, l] = hexToHsl(hex);
      const czesc = `${Math.round(h)}, ${Math.round(s * nasycenie / 100)}%, ${Math.round(l)}%`;
      return alfa !== undefined && alfa < 1 ? `hsla(${czesc}, ${alfa})` : `hsl(${czesc})`;
    }

    // k = kolor główny, k2 = drugi kolor (albo null). Bez drugiego koloru tłem jest blady kolor główny.
    function budujWzor(id, wzor, k, k2) {
      const tlo = k2
        ? `<rect width="8" height="8" fill="${k2}"/>`
        : `<rect width="8" height="8" fill="${k}" fill-opacity="0.25"/>`;
      const WZORY = {
        pasy: [' patternTransform="rotate(45)"', `<rect width="4" height="8" fill="${k}"/>`],
        poziome: ['', `<rect width="8" height="${k2 ? 4 : 3}" fill="${k}"/>`],
        kratka: ['', `<rect width="8" height="2" fill="${k}"/><rect width="2" height="8" fill="${k}"/>`],
        kropki: ['', `<circle cx="4" cy="4" r="2" fill="${k}"/>`]
      };
      const [obrot, rysunek] = WZORY[wzor] ?? WZORY.kropki;
      return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="8" height="8"${obrot}>${tlo}${rysunek}</pattern>`;
    }

    function defsRend(rend) {
      const svg = rend._container;
      let defs = svg.querySelector('defs');
      if (!defs) {
        defs = document.createElementNS(SVG_NS, 'defs');
        svg.prepend(defs);
      }
      return defs;
    }

    // ---------- Flagi państw ----------
    // Flaga (id) kraju o danym kluczu w danym roku; gdy w tym roku jej nie ma – najbliższy okres
    function flagaKraju(klucz, rok) {
      const lista = FLAGI && klucz != null ? FLAGI.kraje[String(klucz).split('|')[0]] : null;
      if (!lista?.length) return null;
      rok ??= lista[0][0];
      let naj = null, odl = Infinity;
      for (const [od, doRoku, flaga] of lista) {
        if (od <= rok && rok <= doRoku) return flaga;
        const d = rok < od ? od - rok : rok - doRoku;
        if (d < odl) { odl = d; naj = flaga; }
      }
      return naj;
    }
    const adresFlagi = id => `${cfg.flagi.folder}${id}.png`;

    // Flaga do pokazania w stylu (st.flaga = 'auto' albo konkretne id)
    function rozwiazFlage(st, klucz) {
      if (st.wzor !== 'flaga' || !FLAGI) return null;
      if (st.flaga && st.flaga !== 'auto') return st.flaga;
      return flagaKraju(klucz, biezacyRok);
    }

    // Zakres [minSzer, minDł, maxSzer, maxDł] zagnieżdżonej tablicy punktów.
    // lngLat = true dla GeoJSON ([dł, szer]), false dla kształtów edytora ([szer, dł]).
    function zakresPunktow(wsp, lngLat) {
      const z = [Infinity, Infinity, -Infinity, -Infinity];
      const przejdz = t => {
        if (typeof t[0] !== 'number') { t.forEach(przejdz); return; }
        const [lat, lng] = lngLat ? [t[1], t[0]] : t;
        z[0] = Math.min(z[0], lat);
        z[1] = Math.min(z[1], lng);
        z[2] = Math.max(z[2], lat);
        z[3] = Math.max(z[3], lng);
      };
      przejdz(wsp);
      return z;
    }

    // Flaga jest „przyklejona” do współrzędnych geograficznych: jej prostokąt to zakres obiektu
    // przeliczony na piksele, odświeżany po zmianie przybliżenia.
    const wzoryFlag = new Map();      // id wzoru -> { wzor, obraz, flaga, zakres }
    function ustawWzorFlagi(w) {
      const nw = map.latLngToLayerPoint([w.zakres[2], w.zakres[1]]);
      const se = map.latLngToLayerPoint([w.zakres[0], w.zakres[3]]);
      const szer = Math.max(1, se.x - nw.x), wys = Math.max(1, se.y - nw.y);
      for (const [atr, wartosc] of Object.entries({ x: nw.x, y: nw.y, width: szer, height: wys })) w.wzor.setAttribute(atr, wartosc);
      w.obraz.setAttribute('width', szer);
      w.obraz.setAttribute('height', wys);
      // Gdy kształt jest zbliżony do proporcji flagi – kadrowanie bez zniekształceń, inaczej rozciąganie
      const proporcje = FLAGI?.wg?.[w.flaga]?.p ?? 0;
      const rel = proporcje ? (szer / wys) / proporcje : 0;
      w.obraz.setAttribute('preserveAspectRatio', rel >= 0.6 && rel <= 1.6 ? 'xMidYMid slice' : 'none');
    }
    function wypelnienieFlaga(rend, idWzoru, idFlagi, zakres) {
      let w = wzoryFlag.get(idWzoru);
      if (!w) {
        const wzor = document.createElementNS(SVG_NS, 'pattern');
        wzor.setAttribute('id', idWzoru);
        wzor.setAttribute('patternUnits', 'userSpaceOnUse');
        const obraz = document.createElementNS(SVG_NS, 'image');
        obraz.setAttribute('x', 0);
        obraz.setAttribute('y', 0);
        wzor.append(obraz);
        defsRend(rend).append(wzor);
        w = { wzor, obraz, flaga: null, zakres };
        wzoryFlag.set(idWzoru, w);
      }
      w.zakres = zakres;
      if (w.flaga !== idFlagi) {
        w.flaga = idFlagi;
        w.obraz.setAttribute('href', adresFlagi(idFlagi));
      }
      ustawWzorFlagi(w);
      return `url(#${idWzoru})`;
    }
    function usunWzoryFlag(prefiks) {
      for (const [id, w] of wzoryFlag) {
        if (id.startsWith(prefiks)) { w.wzor.remove(); wzoryFlag.delete(id); }
      }
    }
    map.on('zoomend viewreset', () => wzoryFlag.forEach(ustawWzorFlagi));

    // klucz = klucz kraju (dla flagi „auto”), kotwica = { id, zakres() } – obiekt, do którego przyklejamy flagę
    function wypelnienie(rend, st, klucz, kotwica) {
      const kolor = kolorZNasyceniem(st.kolor, st.nasycenie);
      if (st.wzor === 'flaga') {
        const flaga = rozwiazFlage(st, klucz);
        return flaga && kotwica ? wypelnienieFlaga(rend, kotwica.id, flaga, kotwica.zakres()) : kolor;
      }
      if (st.wzor === 'jednolity') return kolor;
      const kolor2 = st.kolor2 ? kolorZNasyceniem(st.kolor2, st.nasycenie) : null;
      const bezpiecznie = t => t.replace(/[^a-z0-9]/gi, '_');
      const id = `wz-${rend === rendKraje ? 'k' : 's'}-${st.wzor}-${bezpiecznie(kolor)}${kolor2 ? '-' + bezpiecznie(kolor2) : ''}`;
      const defs = defsRend(rend);
      if (!defs.querySelector(`#${id}`)) defs.insertAdjacentHTML('beforeend', budujWzor(id, st.wzor, kolor, kolor2));
      return `url(#${id})`;
    }

    // ---------- Podkład mapy: brak / fizyczna / fizyczna szczegółowa (cfg.podklady) ----------
    // Wybrany podkład i wygląd każdego podkładu (tylko różnice od domyślnego z PODKLADY) są zapamiętywane
    // w przeglądarce pod <klucz>-podklad. Kolory państw z edytora też są osobne dla każdego podkładu (stan.kraje
    // należy do stan.podkladKrajow, pozostałe w stan.krajePodkladow) – pierwsze otwarcie podkładu kopiuje kolory
    // z podkładu „Brak”. Zmiana wyglądu albo kolorów na jednym podkładzie nie rusza pozostałych.
    const podkladyWlaczone = Boolean(cfg.podklady) && !szczegolowa;
    const KLUCZ_PODKLADU = `${KLUCZ}-podklad`;
    const zapisanyPodklad = podkladyWlaczone ? (pamiec.czytaj(KLUCZ_PODKLADU, null) ?? {}) : {};
    let aktywnyPodklad = !podkladyWlaczone ? 'brak'
      : Object.hasOwn(PODKLADY, zapisanyPodklad.wybrany) ? zapisanyPodklad.wybrany
      : Object.hasOwn(PODKLADY, cfg.podkladStart) ? cfg.podkladStart : 'brak';
    const wygladPodkladow = {};      // podkład -> zmienione pola wyglądu (tylko te, które różnią się od domyślnych)
    for (const [k, p] of Object.entries(PODKLADY)) {
      const z = zapisanyPodklad.wyglad?.[k];
      wygladPodkladow[k] = Object.fromEntries(Object.entries(z && typeof z === 'object' ? z : {})
        .filter(([pole, v]) => pole in p.wyglad && typeof v === typeof p.wyglad[pole]));
    }
    const wygladPodkladu = (p = aktywnyPodklad) => ({ ...PODKLADY[p].wyglad, ...wygladPodkladow[p] });
    const zapiszPodklad = () => pamiec.zapisz(KLUCZ_PODKLADU, { wybrany: aktywnyPodklad, wyglad: wygladPodkladow });
    // podkład przeniesiony z innej mapy przełącznikiem map (?podklad=) staje się wybranym podkładem tej mapy
    if (podkladyWlaczone && podkladZAdresu && Object.hasOwn(PODKLADY, podkladZAdresu) && podkladZAdresu !== aktywnyPodklad) {
      aktywnyPodklad = podkladZAdresu;
      zapiszPodklad();
    }

    // Przełącza stan.kraje na kolory aktywnego podkładu (kolory poprzedniego odkłada do stan.krajePodkladow)
    function dopasujKrajeDoPodkladu() {
      if (!cfg.podklady) return;
      stan.krajePodkladow ??= {};
      stan.podkladKrajow ??= 'brak';
      if (stan.podkladKrajow === aktywnyPodklad) return;
      const koloryBraku = stan.podkladKrajow === 'brak' ? stan.kraje : stan.krajePodkladow.brak;
      stan.krajePodkladow[stan.podkladKrajow] = stan.kraje;
      stan.kraje = stan.krajePodkladow[aktywnyPodklad] ?? structuredClone(koloryBraku ?? {});
      delete stan.krajePodkladow[aktywnyPodklad];
      stan.podkladKrajow = aktywnyPodklad;
    }
    dopasujKrajeDoPodkladu();

    // Kafelki: warstwy podkładu tworzone przy pierwszym użyciu; leżą w tilePane, pod granicami państw
    const warstwyPodkladu = {};
    function ustawKafelki() {
      for (const [k, warstwy] of Object.entries(warstwyPodkladu)) {
        if (k !== aktywnyPodklad) warstwy.forEach(l => map.removeLayer(l));
      }
      warstwyPodkladu[aktywnyPodklad] ??= PODKLADY[aktywnyPodklad].kafelki.map(({ adres, ...opcje }) => L.tileLayer(adres, opcje));
      warstwyPodkladu[aktywnyPodklad].forEach(l => { if (!map.hasLayer(l)) l.addTo(map); });
    }
    // Wygląd aktywnego podkładu: filtr kafelków, style państw i krycie obszarów (bez przerysowywania obszarów –
    // każdy wielokąt obszaru pamięta swoje krycie z edytora / pliku w polu kryciePodstawowe)
    function zastosujWygladPodkladu() {
      const w = wygladPodkladu();
      map.getPane('tilePane').style.filter = w.jasnosc === 100 && w.nasycenie === 100 ? '' : `brightness(${w.jasnosc}%) saturate(${w.nasycenie}%)`;
      Object.keys(warstwyKrajow).forEach(odswiezKraj);
      for (const warstwy of warstwyKsztaltow.values()) {
        for (const l of warstwy) if (l.kryciePodstawowe != null) l.setStyle({ fillOpacity: l.kryciePodstawowe * w.obszaryKrycie / 100 });
      }
    }
    let odswiezPanelPodkladu = () => {};
    function ustawPodklad(p) {
      if (!podkladyWlaczone || !Object.hasOwn(PODKLADY, p)) return;
      if (p !== aktywnyPodklad) {
        if (wybranyKraj) wybierz(null);
        aktywnyPodklad = p;
        dopasujKrajeDoPodkladu();
        zapisz();
        zapiszPodklad();
      }
      ustawKafelki();
      zastosujWygladPodkladu();
      odswiezPanelPodkladu();
    }
    const nastepnyPodklad = () => {
      const lista = Object.keys(PODKLADY);
      ustawPodklad(lista[(lista.indexOf(aktywnyPodklad) + 1) % lista.length]);
    };

    // Przycisk „🗺 Podkład” (np. „Brak”) pod przyciskiem „Edytor” i panel nad nim: wybór podkładu oraz wygląd
    // mapy na tym podkładzie. Na wąskim ekranie (telefon) stoi w prawym dolnym rogu nad przybliżaniem.
    if (podkladyWlaczone) {
      const POLA_WYGLADU = [
        { klucz: 'krajeKrycie', nazwa: 'Kolory państw – krycie', min: 0, max: 100, krok: 5, jedn: '%' },
        { klucz: 'tloKrycie', nazwa: 'Państwa bez koloru – krycie tła', min: 0, max: 100, krok: 5, jedn: '%' },
        { klucz: 'obszaryKrycie', nazwa: 'Obszary (kolonie, okupacje, strefy…) – krycie', min: 0, max: 100, krok: 5, jedn: '%' },
        { klucz: 'graniceKolor', nazwa: 'Granice państw – kolor', kolor: true },
        { klucz: 'graniceKrycie', nazwa: 'Granice państw – krycie', min: 0, max: 100, krok: 5, jedn: '%' },
        { klucz: 'graniceGrubosc', nazwa: 'Granice państw – grubość', min: 0.5, max: 4, krok: 0.5, jedn: ' px' },
        { klucz: 'jasnosc', nazwa: 'Podkład – jasność', min: 30, max: 130, krok: 5, jedn: '%', kafelki: true },
        { klucz: 'nasycenie', nazwa: 'Podkład – nasycenie kolorów', min: 0, max: 150, krok: 5, jedn: '%', kafelki: true }
      ];
      const panel = el('div', { className: 'panel pk-panel', hidden: true });
      const przycisk = el('button', { type: 'button', className: 'pk-przycisk' });
      const kontener = el('div', { className: 'leaflet-control pk' }, panel, przycisk);
      L.DomEvent.disableClickPropagation(kontener);
      L.DomEvent.disableScrollPropagation(kontener);
      panel.innerHTML = `
        <div class="pk-pasek"><b>🗺 Podkład mapy</b><button type="button" class="btn" data-akcja="zamknij" title="Zamknij">✕</button></div>
        <div class="pk-wybor">${Object.entries(PODKLADY).map(([k, p]) =>
          `<button type="button" class="btn" data-podklad="${k}" title="${esc(p.opis)}"><span class="ik">${p.ikona}</span>${esc(p.nazwa)}</button>`).join('')}</div>
        <p class="podpowiedz-mala pk-opis"></p>
        <div class="pk-sekcja">Wygląd na podkładzie „<span class="pk-nazwa"></span>”</div>
        <p class="podpowiedz-mala">Każdy podkład ma własne ustawienia poniżej i własne kolory państw z edytora – zmiana tutaj nie zmienia pozostałych podkładów.</p>
        ${POLA_WYGLADU.map(p => `
          <label class="pk-pole${p.kolor ? ' pk-kolor' : ''}"${p.kafelki ? ' data-kafelki' : ''}>
            <span>${esc(p.nazwa)}${p.kolor ? '' : ` <output data-wartosc="${p.klucz}"></output>`}</span>
            ${p.kolor ? `<input type="color" data-pole="${p.klucz}">`
              : `<input type="range" data-pole="${p.klucz}" min="${p.min}" max="${p.max}" step="${p.krok}">`}
          </label>`).join('')}
        <div class="stopka"><button type="button" class="btn" data-akcja="domyslne">↺ Domyślny wygląd tego podkładu</button></div>`;

      const pokazWartosc = (klucz, v) => {
        const pole = POLA_WYGLADU.find(p => p.klucz === klucz);
        const o = panel.querySelector(`output[data-wartosc="${klucz}"]`);
        if (o && pole) o.textContent = `${String(v).replace('.', ',')}${pole.jedn}`;
      };
      odswiezPanelPodkladu = () => {
        const p = PODKLADY[aktywnyPodklad], w = wygladPodkladu();
        if (cfg.interfejsAtlasu) przycisk.dataset.wariant = p.nazwa;
        else przycisk.innerHTML = `<span class="ik">🗺</span>${esc(p.nazwa)}`;
        const skrot = opisSkrotu('podklad-nastepny');
        przycisk.title = `Podkład mapy i jego wygląd${skrot ? ` (następny podkład: ${skrot})` : ''}`;
        panel.querySelectorAll('[data-podklad]').forEach(b => b.classList.toggle('aktywny', b.dataset.podklad === aktywnyPodklad));
        panel.querySelector('.pk-opis').textContent = p.opis;
        panel.querySelector('.pk-nazwa').textContent = p.nazwa;
        panel.querySelectorAll('[data-kafelki]').forEach(e => { e.hidden = !p.kafelki.length; });
        panel.querySelectorAll('[data-pole]').forEach(i => {
          i.value = w[i.dataset.pole];
          pokazWartosc(i.dataset.pole, w[i.dataset.pole]);
        });
        panel.querySelector('[data-akcja="domyslne"]').disabled = !Object.keys(wygladPodkladow[aktywnyPodklad]).length;
      };

      // Suwaki działają na żywo (najwyżej raz na klatkę obrazu), zapis do przeglądarki po puszczeniu suwaka
      let klatka = null;
      panel.addEventListener('input', e => {
        const klucz = e.target.dataset.pole;
        if (!klucz) return;
        const domyslna = PODKLADY[aktywnyPodklad].wyglad[klucz];
        const v = typeof domyslna === 'number' ? Number(e.target.value) : e.target.value;
        if (v === domyslna) delete wygladPodkladow[aktywnyPodklad][klucz];
        else wygladPodkladow[aktywnyPodklad][klucz] = v;
        pokazWartosc(klucz, v);
        panel.querySelector('[data-akcja="domyslne"]').disabled = !Object.keys(wygladPodkladow[aktywnyPodklad]).length;
        if (klatka == null) klatka = requestAnimationFrame(() => { klatka = null; zastosujWygladPodkladu(); });
      });
      panel.addEventListener('change', e => { if (e.target.dataset.pole) zapiszPodklad(); });
      panel.addEventListener('click', e => {
        const cel = e.target.closest('[data-podklad], [data-akcja]');
        if (!cel) return;
        if (cel.dataset.podklad) ustawPodklad(cel.dataset.podklad);
        else if (cel.dataset.akcja === 'zamknij') { panel.hidden = true; przycisk.classList.remove('otwarty'); }
        else if (cel.dataset.akcja === 'domyslne') {
          wygladPodkladow[aktywnyPodklad] = {};
          zapiszPodklad();
          zastosujWygladPodkladu();
          odswiezPanelPodkladu();
        }
      });
      przycisk.addEventListener('click', () => {
        panel.hidden = !panel.hidden;
        przycisk.classList.toggle('otwarty', !panel.hidden);
        if (!panel.hidden) odswiezPanelPodkladu();
      });

      const kontrolka = L.control({ position: 'bottomright' });
      kontrolka.onAdd = () => kontener;
      // Szeroki ekran: pod przyciskiem „Edytor” (w kolumnie #edytor, za jego panelem); wąski: róg mapy nad przybliżaniem
      const umiescPodklad = () => {
        const kolumna = $('edytor');
        if (kolumna && (cfg.interfejsAtlasu || !waskiEkran())) {
          kontrolka.remove();
          kolumna.append(kontener);
          kontener.classList.add('pk-w-edytorze');
        } else {
          kontener.classList.remove('pk-w-edytorze');
          if (!kontrolka._map) kontrolka.addTo(map);     // dodana po przybliżaniu, więc stoi nad nim
        }
      };
      umiescPodklad();
      matchMedia('(max-width: 760px), (max-height: 500px)').addEventListener('change', umiescPodklad);
      odswiezPanelPodkladu();
    }

    // ---------- Kraje ----------
    const STYL_BAZOWY = { fillColor: '#12162e' };    // państwo bez koloru (krycie tła i granice z wyglądu podkładu)
    const warstwyKrajow = {};
    const daneKraje = {};            // oryginalne granice krajów (do przycinania zaznaczeń i obszarów)

    const kluczKraju = f => (cfg.lata ? String(f.id) : `${f.id ?? ''}|${f.properties.name}`);

    // f = obiekt GeoJSON danej warstwy (do przyklejenia flagi do jego położenia)
    function stylKraju(k, f) {
      const p = stan.kraje[k];
      const w = wygladPodkladu();
      const kotwica = f && { id: `fl-k-${f.fid}`, zakres: () => (f.zakres ??= zakresPunktow(f.geometry.coordinates, true)) };
      const granica = { color: w.graniceKolor, weight: w.graniceGrubosc, opacity: w.graniceKrycie / 100 };
      const s = p
        ? { fillColor: wypelnienie(rendKraje, p, k, kotwica), fillOpacity: p.krycie * w.krajeKrycie / 100, ...granica }
        : { ...STYL_BAZOWY, fillOpacity: w.tloKrycie / 100, ...granica };
      if (wybranyKraj === k) Object.assign(s, { color: '#ffffff', weight: 2.5, opacity: 1, dashArray: '6 4' });
      else {
        s.dashArray = null;
        if (krajWOknie === k) Object.assign(s, { color: '#ffffff', weight: 2.5, opacity: 1 });   // państwo otwarte w oknie informacji
      }
      return s;
    }
    function odswiezKraj(k) {
      warstwyKrajow[k]?.forEach(l => l.setStyle(stylKraju(k, l.feature)));
    }
    const krajNaWierzch = k => warstwyKrajow[k]?.forEach(l => l.bringToFront());

    // Przybliżenie do największej części kraju (bez biegunów): kliknięcie kraju bez narzędzia, a na mapach z oknem
    // informacji o państwie (cfg.panstwa) – przycisk w tym oknie
    // zOknem = zostaw miejsce na otwarte okno informacji i panele (przycisk „Przybliż do państwa” w oknie państwa)
    function przyblizDoKraju(warstwa, zOknem = false) {
      const ll = warstwa.getLatLngs();
      const wielokaty = Array.isArray(ll[0][0]) ? ll : [ll];
      let b = warstwa.getBounds(), naj = -1;
      for (const w of wielokaty) {
        const bb = L.latLngBounds(w[0]);
        const pole = (bb.getNorth() - bb.getSouth()) * (bb.getEast() - bb.getWest());
        if (pole > naj) { naj = pole; b = bb; }
      }
      const bezpieczne = L.latLngBounds([Math.max(b.getSouth(), -80), b.getWest()], [Math.min(b.getNorth(), 80), b.getEast()]);
      if (b.getEast() - b.getWest() > 300) map.flyTo(bezpieczne.getCenter(), 2, { duration: 0.8 });   // np. Antarktyda
      else if (zOknem && !okno.hidden && !waskiEkran()) {
        map.flyToBounds(bezpieczne, { paddingTopLeft: [300, 90], paddingBottomRight: [okno.offsetWidth + 40, 60], maxZoom: 6, duration: 0.8 });
      } else map.flyToBounds(bezpieczne, { padding: [40, 40], maxZoom: 6, duration: 0.8 });
    }

    const mapaKraje = L.geoJSON(null, {
      pane: 'kraje',
      renderer: rendKraje,
      style: f => stylKraju(kluczKraju(f), f),
      onEachFeature: (kraj, warstwa) => {
        const k = kluczKraju(kraj);
        (warstwyKrajow[k] ??= []).push(warstwa);

        warstwa.on('mouseover', () => {
          const s = stylKraju(k, kraj);
          if (wybranyKraj !== k && krajWOknie !== k) Object.assign(s, { color: '#aab0ff', weight: 2, opacity: 1 });
          // państwo bez koloru: na ciemnym tle jaśniejszy granat, na przezroczystym (podkład z kafelkami) – lekka poświata
          if (!stan.kraje[k]) Object.assign(s, s.fillOpacity >= 0.5 ? { fillColor: '#222a5c' } : { fillColor: '#ffffff', fillOpacity: 0.15 });
          warstwa.setStyle(s);
          warstwa.bringToFront();
        });
        warstwa.on('mouseout', () => {
          warstwa.setStyle(stylKraju(k, kraj));
          if (krajWOknie && krajWOknie !== k) krajNaWierzch(krajWOknie);   // obrys państwa z okna zostaje nad sąsiadami
        });

        warstwa.on('click', e => {
          if (narzedzie === 'kraj') {
            zapamietaj();
            stan.kraje[k] = biezacyStyl();
            odswiezKraj(k);
            zapisz();
          } else if (narzedzie === 'gumka' && stan.kraje[k]) {
            zapamietaj();
            delete stan.kraje[k];
            odswiezKraj(k);
            zapisz();
          } else if (narzedzie === 'edycja') {
            L.DomEvent.stopPropagation(e);
            wybierzKraj(k);
          } else if (narzedzie === null) {
            // z plikiem informacji o państwach klik otwiera okno państwa (przybliżenie jest w nim pod przyciskiem)
            if (cfg.panstwa) { L.DomEvent.stopPropagation(e); otworzOknoKraju(k, warstwa); }
            else przyblizDoKraju(warstwa);
          }
        });
      }
    });

    const przesunWspolrzedne = (c, dx) => (typeof c[0] === 'number' ? [c[0] + dx, c[1]] : c.map(x => przesunWspolrzedne(x, dx)));
    let licznikObiektow = 0;       // unikalny numer każdego narysowanego obiektu (do wzorów flag)
    const kopiaSwiata = (dane, dx) => ({
      type: 'FeatureCollection',
      features: dane.features.map(f => ({
        type: 'Feature',
        fid: ++licznikObiektow,
        id: f.id,
        properties: f.properties,
        geometry: { type: f.geometry.type, coordinates: przesunWspolrzedne(f.geometry.coordinates, dx) }
      }))
    });

    // ---------- Obiekty: lata, kategorie i widoczność ----------
    // Każdy dodany obiekt dostaje rok (rok) i ostatni rok pokazywania (rokDo) – domyślnie rok z osi czasu.
    // Obiekty należą do kategorii (gotowe z pliku albo „Moje obiekty”) i typów (podkategorii).
    let czasPanelu = null;
    function planujOdswiezeniePanelu() {
      if (!odswiezPanelObiektow && !odswiezPanelZestawow) return;
      clearTimeout(czasPanelu);
      czasPanelu = setTimeout(() => { odswiezPanelObiektow?.(); odswiezPanelZestawow?.(); }, 60);
    }
    const znacznikRoku = () => (cfg.lata ? { rok: biezacyRok, rokDo: biezacyRok } : {});

    const TYPY_OBIEKTOW = {
      znacznik: { nazwa: 'Znaczniki', jeden: 'Znacznik', ikona: '📍' },
      obszar: { nazwa: 'Obszary', jeden: 'Obszar', ikona: '🗺' },
      ruch: { nazwa: 'Ruchy wojsk', jeden: 'Ruch wojsk', ikona: '⚔' },
      deportacja: { nazwa: 'Deportacje', jeden: 'Deportacja', ikona: '⛓' },
      szlak: { nazwa: 'Szlaki handlowe', jeden: 'Szlak handlowy', ikona: '🚢' }
    };
    const TYP_KSZTALTU = { teren: 'obszar', strzalka: 'ruch', deportacja: 'deportacja', szlak: 'szlak' };
    const LINIE_RYSOWANE = ['teren', 'strzalka', 'deportacja', 'szlak'];   // narzędzia rysujące punkt po punkcie
    const typObiektu = s => TYP_KSZTALTU[s.typ] ?? 'znacznik';
    const nazwaObiektu = s => s.nazwa || `${TYPY_OBIEKTOW[typObiektu(s)].jeden} bez nazwy`;
    const katObiektu = s => (s.staly ? s.kat : 'moje');
    const kolorObiektu = s => (s.lat != null ? wygladZnacznika(s).kolor : null) || (s.typ === 'strzalka' ? wygladRuchu(s).kolor : null) || s.kolor || s.styl?.kolor || '#888';

    // Wygląd ruchu wojsk: rodzaj (klucz z wspolne/ruchy.js; '' = zwykła strzałka), kolor i grubość. Gotowy ruch z pliku
    // może mieć je zmienione w tej przeglądarce (stan.wyglad[id]) – zmiana ma pierwszeństwo przed plikiem.
    function wygladRuchu(s) {
      const zm = s.staly ? stan.wyglad?.[s.id] : null;
      const rodzaj = zm && 'rodzajRuchu' in zm ? zm.rodzajRuchu : s.rodzajRuchu;
      return {
        rodzaj: rodzajRuchuZnany(rodzaj) ? rodzaj : '',
        kolor: zm?.kolor || s.styl?.kolor || '#888888',
        grubosc: Number(zm?.grubosc) || s.styl?.grubosc || 4
      };
    }

    // Wygląd znacznika: symbol (klucz z wspolne/symbole.js; null = kółko), kolor i rozmiar (mnożnik wielkości).
    // Gotowy znacznik z pliku może mieć wygląd zmieniony w tej przeglądarce (stan.wyglad[id]) – zmiana ma
    // pierwszeństwo przed polami z pliku; "symbol": "" w zmianie = kółko mimo symbolu w pliku.
    const ostrzezoneSymbole = new Set();
    function wygladZnacznika(p) {
      const zm = p.staly ? stan.wyglad?.[p.id] : null;
      const symbol = zm && 'symbol' in zm ? zm.symbol : p.symbol;
      if (symbol && !symbolZnany(symbol) && window.MojaMapaSymbole && !ostrzezoneSymbole.has(symbol)) {
        ostrzezoneSymbole.add(symbol);
        console.warn(`Nieznany symbol znacznika „${symbol}” (np. w „${p.nazwa}”) – rysuję kółko. Klucze symboli: wspolne/symbole.js.`);
      }
      const rozmiar = Number(zm?.rozmiar ?? p.rozmiar ?? 1);
      return {
        symbol: symbolZnany(symbol) ? symbol : null,
        kolor: zm?.kolor || p.kolor || '#ffd740',
        rozmiar: rozmiar > 0 ? Math.min(4, Math.max(0.5, rozmiar)) : 1
      };
    }
    // Mały symbol znacznika do list i nagłówka okna (null = obiekt bez symbolu – zwykły kwadracik koloru)
    function ikonaObiektu(s, px = 14) {
      if (s.lat == null) return null;
      const w = wygladZnacznika(s);
      return w.symbol ? svgSymbolu(w.symbol, w.kolor, px) : null;
    }

    // Widok panelu (zapamiętywany w przeglądarce): wyłączone kategorie nadrzędne (nad), kategorie (kat),
    // podkategorie (pod) i gotowe obiekty (obj) oraz wybrane państwo (panstwo = pokaż tylko obiekty z nim związane)
    const zapisanyWidok = pamiec.czytaj(`${KLUCZ}-widok`, null) ?? {};
    const widokObiektow = {
      nad: zapisanyWidok.nad ?? {}, kat: zapisanyWidok.kat ?? {}, pod: zapisanyWidok.pod ?? {}, obj: zapisanyWidok.obj ?? {},
      panstwo: zapisanyWidok.panstwo ?? null,
      zestawy: zapisanyWidok.zestawy ?? {},     // włączone zestawy (id -> true)
      rodzaje: zapisanyWidok.rodzaje ?? {}      // wyłączone rodzaje obiektów (klucz -> false)
    };
    const zapiszWidok = () => pamiec.zapisz(`${KLUCZ}-widok`, widokObiektow);
    const nadrzednaKategorii = id => GOTOWE?.kategorie.find(k => k.id === id)?.nadrzedna ?? null;

    // Gotowy obszar zastąpiony własną kopią do edycji (kopia ma pole „zastepuje”) nie jest pokazywany
    const zastapiony = s => s.staly && stan.ksztalty.some(x => x.zastepuje === s.id);

    function wlaczonyWPanelu(s) {
      if (zastapiony(s)) return false;
      const k = katObiektu(s);
      const nad = s.staly ? nadrzednaKategorii(k) : null;
      if ((nad && widokObiektow.nad[nad] === false) || widokObiektow.kat[k] === false || widokObiektow.pod[`${k}|${typObiektu(s)}`] === false) return false;
      return s.staly ? widokObiektow.obj[s.id] !== false : !s.ukryty;
    }
    function wRoku(s) {
      if (!cfg.lata || s.rok == null) return true;
      if (!(biezacyRok != null && s.rok <= biezacyRok && biezacyRok <= (s.rokDo ?? s.rok))) return false;
      // obiekt z plików kwartałów: tylko w kwartałach, w których pliku występuje (własne obiekty są w każdym)
      return !s.kwartaly || !kwartalnyRok() || s.kwartaly.has(biezacyKwartal);
    }

    // Państwa związane z obiektem: gotowe obiekty mają je w danych ("panstwa"), własne obiekty – według
    // państw (z mapy bieżącego roku), w których leżą ich punkty. Nazwy i kody państw pochodzą z indeksu obiektów.
    const panstwaWlasnych = new Map();     // id obiektu -> { klucz, nazwy }
    function panstwaObiektu(s) {
      if (s.staly) return s.panstwa ?? [];
      const pts = s.lat != null ? [[s.lat, s.lng]] : (s.pkt ?? []);
      const klucz = `${rokDanychKrajow}|${pts.length}|${pts[0]}|${pts.at(-1)}`;
      const zapis = panstwaWlasnych.get(s.id);
      if (zapis?.klucz === klucz) return zapis.nazwy;
      const krok = Math.max(1, Math.ceil(pts.length / 12));      // do 12 próbek na kształt
      const kody = new Set(pts.filter((_, i) => i % krok === 0).map(([lat, lng]) => krajWPunkcie(L.latLng(lat, lng))).filter(Boolean));
      const nazwy = (GOTOWE?.panstwa ?? []).filter(p => p.gw.some(k => kody.has(String(k)))).map(p => p.nazwa);
      panstwaWlasnych.set(s.id, { klucz, nazwy });
      return nazwy;
    }
    const pasujeDoPanstwa = s => !widokObiektow.panstwo || panstwaObiektu(s).includes(widokObiektow.panstwo);

    // ---------- Zestawy obiektów ----------
    // Zestaw to ręcznie złożona lista obiektów, także z różnych lat. Własne zestawy są w stan.zestawy
    // (zapisywane jak reszta danych mapy, z cofaniem). Obiekt w zestawie: { id, nazwa, rok, rokDo }, gdzie id to
    // id obiektu na mapie: gotowy obiekt z pliku ma „g-” + id z pliku, własny – swoje id. Nazwa i lata są
    // zapamiętane, żeby zestaw dało się pokazać także wtedy, gdy plik z obiektem nie jest jeszcze wczytany.
    // Gotowe zestawy przychodzą z indeksu obiektów (lista "zestawy") i są tylko do odczytu.
    // Gdy włączony jest jakiś zestaw, mapa pokazuje wyłącznie obiekty z włączonych zestawów (w ich latach),
    // bez względu na przełączniki kategorii i filtr państwa w panelu po prawej (wyjątek: rodzaje terytorialne, patrz widoczny()).
    // Przy cfg.gotoweTypy tylko zestawy, których wszystkie obiekty są dozwolonego rodzaju (pole "typy" z narzedzia/robocze/zestawy.js;
    // zestaw bez tego pola jest wtedy pomijany, bo nie wiadomo, co zawiera)
    const zestawDozwolony = z => !cfg.gotoweTypy || (Array.isArray(z.typy) && z.typy.length > 0 && z.typy.every(t => cfg.gotoweTypy.includes(t)));
    function gotoweZestawy() {
      if (!GOTOWE?.zestawy?.length) return [];
      return (zestawyZPliku ??= GOTOWE.zestawy.filter(z => z?.id != null && zestawDozwolony(z)).map(z => ({
        id: `g-${z.id}`, staly: true, nazwa: z.nazwa ?? String(z.id), opis: z.opis ?? '',
        obiekty: (z.obiekty ?? []).map(o => (typeof o === 'object' ? o : { id: o })).filter(o => o && (o.id != null || o.wlasny != null))
          .map(o => ({ id: o.wlasny != null ? String(o.wlasny) : `g-${o.id}`, nazwa: o.nazwa, rok: o.rok, rokDo: o.rokDo }))
      })));
    }
    const wszystkieZestawy = () => [...stan.zestawy, ...gotoweZestawy()];
    const wlaczoneZestawy = () => wszystkieZestawy().filter(z => widokObiektow.zestawy[z.id]);
    function idyWlaczonychZestawow() {
      if (filtrZestawow !== undefined) return filtrZestawow;
      const wlaczone = wlaczoneZestawy();
      return (filtrZestawow = wlaczone.length ? new Set(wlaczone.flatMap(z => z.obiekty.map(o => o.id))) : null);
    }
    const trybZestawow = () => idyWlaczonychZestawow() !== null;
    // id, pod którymi obiekt może być w zestawie (własna kopia gotowej aneksji występuje pod id oryginału)
    const idyObiektu = s => [s.id, s.zastepuje].filter(x => x != null);
    const wZestawach = s => idyObiektu(s).some(id => idyWlaczonychZestawow().has(id));
    const zestawyObiektu = s => { const idy = idyObiektu(s); return wszystkieZestawy().filter(z => z.obiekty.some(o => idy.includes(o.id))); };

    // Rodzaje obiektów (przyciski pod nagłówkiem panelu obiektów): wyłączony rodzaj znika z mapy w całości –
    // we wszystkich kategoriach, także we własnych obiektach i w włączonych zestawach
    const RODZAJE_OBIEKTOW = [
      { klucz: 'znacznik', nazwa: 'Znaczniki', ikona: '📍', opis: 'wszystkie znaczniki' },
      { klucz: 'zajecie', nazwa: 'Terytoria przejęte', ikona: '🏴', opis: 'aneksje całych państw, aneksje części terytorium i okupacje' },
      { klucz: 'obszar', nazwa: 'Kolonie i inne obszary', ikona: '🗺', opis: 'kolonie, protektoraty, mandaty, państwa marionetkowe i satelickie oraz pozostałe obszary' },
      { klucz: 'ruch', nazwa: 'Ruchy wojsk', ikona: '⚔', opis: 'strzałki ruchów wojsk' },
      { klucz: 'deportacja', nazwa: 'Deportacje', ikona: '⛓', opis: 'trasy deportacji ludności' },
      { klucz: 'szlak', nazwa: 'Szlaki', ikona: '🚢', opis: 'szlaki handlowe' }
    ].filter(r => cfg.ruchyWojsk !== false || !['ruch', 'deportacja'].includes(r.klucz));   // mapa bez ruchów wojsk i deportacji
    const rodzajObiektu = s => (s.zajecie ? 'zajecie' : typObiektu(s));
    const rodzajWlaczony = s => widokObiektow.rodzaje[rodzajObiektu(s)] !== false;

    // Włączony zestaw filtruje mapę, ale rodzaje terytorialne – „Kolonie i inne obszary” oraz „Terytoria przejęte” (aneksje,
    // okupacje, kontrole wojskowe) – zostają cały czas włączone: ich obiekty (w bieżącym roku) są widoczne niezależnie od zestawów,
    // kategorii i filtra państwa, więc tło terytorialne nie znika po włączeniu zestawu.
    const RODZAJE_TERYTORIALNE = new Set(['obszar', 'zajecie']);
    // Obiekty warstw (np. gospodarka: złoża, fabryki, szlaki) pokazuje przełącznik warstwy w menu „Warstwy” – niezależnie
    // od zestawów, rodzajów, kategorii i filtra państwa w panelu „Obiekty na mapie” (w panelu ich nie ma)
    // null = ta przeglądarka nie zapisała jeszcze wyboru warstw (przy cfg.warstwyObiektowWlaczone włączone są wtedy wszystkie)
    const zapisaneWarstwyObiektow = pamiec.czytaj(`${KLUCZ}-warstwy-obiektow`, null);
    const aktywneWarstwyObiektow = new Set(Array.isArray(zapisaneWarstwyObiektow) ? zapisaneWarstwyObiektow : []);
    const przyciskiWarstwObiektow = new Map();     // id warstwy ('*' + nazwa grupy = cała grupa) -> przycisk w menu „Warstwy”
    let warstwyObiektowGotowe = Promise.resolve();  // spełniona po wczytaniu plików z cfg.warstwyObiektow
    const widoczny = s => (s.id === celZAdresu && wRoku(s)) || (s.warstwa ? aktywneWarstwyObiektow.has(s.warstwa) && wRoku(s) && !zastapiony(s) : rodzajWlaczony(s) && (trybZestawow()
      ? !zastapiony(s) && wRoku(s) && (RODZAJE_TERYTORIALNE.has(rodzajObiektu(s)) || wZestawach(s))
      : wlaczonyWPanelu(s) && wRoku(s) && pasujeDoPanstwa(s)));

    // ---------- Dane obiektów warstw (pole "gospodarka") ----------
    // "gospodarka": lista okresów [{ od, do, wielkosc, produkcja, kto, odbiorcy: [[nazwa, %], …], wskazniki: [[nazwa, wartość], …], uwaga }]
    // (albo jeden taki obiekt). Pokazywany jest okres obejmujący bieżący rok. Etykiety pól daje definicja warstwy ("etykiety").
    const WARSTWY_OBIEKTOW = new Map();     // id warstwy -> definicja z pliku warstw
    const ETYKIETY_DOMYSLNE = { wielkosc: 'Wielkość', produkcja: 'Produkcja', kto: 'Eksploatuje', odbiorcy: 'Odbiorcy', wskazniki: 'Inne wskaźniki' };
    function okresDanych(s) {
      const g = s.zrodlo?.gospodarka;
      if (!g) return null;
      const okresy = Array.isArray(g) ? g : [g];
      const r = biezacyRok;
      return okresy.find(o => r == null || ((o.od ?? -Infinity) <= r && r <= (o.do ?? Infinity)))
        ?? okresy.reduce((naj, o) => (r != null && Math.abs((o.od ?? r) - r) < Math.abs((naj.od ?? r) - r) ? o : naj), okresy[0]);
    }
    // Treść danych (bez nazwy): tabelka pól, odbiorcy z paskami udziałów, wskaźniki
    function htmlDanychWarstwy(s) {
      const d = okresDanych(s);
      if (!d) return '';
      const et = { ...ETYKIETY_DOMYSLNE, ...(WARSTWY_OBIEKTOW.get(s.warstwa)?.etykiety ?? {}) };
      const pola = ['wielkosc', 'produkcja', 'kto'].filter(k => d[k]).map(k => `<dt>${esc(et[k])}</dt><dd>${esc(d[k])}</dd>`).join('');
      const odbiorcy = (d.odbiorcy ?? []).filter(o => Array.isArray(o) && o.length >= 2);
      const naj = Math.max(1, ...odbiorcy.map(([, p]) => Number(p) || 0));
      const htmlOdbiorcow = odbiorcy.length ? `<div class="dg-sekcja">${esc(et.odbiorcy)}</div><div class="dg-odbiorcy">${odbiorcy.map(([n, p]) =>
        `<span class="dg-n">${esc(n)}</span><span class="dg-pasek"><i style="width:${Math.round((Number(p) || 0) / naj * 100)}%"></i></span><span class="dg-p">${typeof p === 'number' ? `${p}%` : esc(p)}</span>`).join('')}</div>` : '';
      const wskazniki = (d.wskazniki ?? []).filter(w => Array.isArray(w) && w.length >= 2);
      const htmlWsk = wskazniki.length ? `<div class="dg-sekcja">${esc(et.wskazniki)}</div><dl class="dg-pola">${wskazniki.map(([n, w]) => `<dt>${esc(n)}</dt><dd>${esc(w)}</dd>`).join('')}</dl>` : '';
      const okres = d.od != null || d.do != null ? `dane dla lat ${d.od ?? '…'}–${d.do ?? '…'}` : '';
      return `${pola ? `<dl class="dg-pola">${pola}</dl>` : ''}${htmlOdbiorcow}${htmlWsk}` +
        `<div class="dg-stopka">${esc([okres, d.uwaga ?? 'wartości przybliżone'].filter(Boolean).join(' · '))}</div>`;
    }
    function dymekWarstwy(s) {
      const def = WARSTWY_OBIEKTOW.get(s.warstwa);
      return `<div class="dg"><div class="dg-tytul">${esc(nazwaObiektu(s))}</div>` +
        `${def ? `<div class="dg-warstwa">${esc(def.ikona ?? '')} ${esc(def.nazwa ?? '')}</div>` : ''}${htmlDanychWarstwy(s)}` +
        // "dymek": krótki opis w dymku (np. lud na warstwie „Ludy”); pełny tekst jest w oknie po kliknięciu
        `${s.zrodlo?.dymek ? `<div class="dg-dymek">${esc(s.zrodlo.dymek)}</div>` : ''}</div>`;
    }

    // Obiekt o danym id (własny albo gotowy z wczytanego już pliku); gotowy obiekt zastąpiony własną kopią – kopia
    function znajdzObiekt(id) {
      return stan.ksztalty.find(x => x.zastepuje === id) ?? stan.ksztalty.find(x => x.id === id) ?? stan.punkty.find(x => x.id === id)
        ?? gotoweKsztalty.find(x => x.id === id) ?? gotoweZnaczniki.find(x => x.id === id) ?? null;
    }
    // Po każdej zmianie zestawów: zapis i – gdy zestawy filtrują mapę – przerysowanie obiektów
    function zmianaZestawow() {
      const przed = trybZestawow();
      zapisz();
      if (przed || trybZestawow()) przerysujObiekty();
    }
    function nowyZestaw(nazwa, opis = '', obiekty = []) {
      const z = { id: noweId(), nazwa, opis, obiekty };
      stan.zestawy.push(z);
      return z;
    }
    const wpisZestawu = s => ({ id: s.zastepuje ?? s.id, nazwa: nazwaObiektu(s), rok: s.rok, rokDo: s.rokDo });
    function dodajDoZestawu(idZestawu, s) {
      const z = stan.zestawy.find(x => x.id === idZestawu);
      const idy = idyObiektu(s);
      if (!z || z.obiekty.some(o => idy.includes(o.id))) return;
      zapamietaj();
      z.obiekty.push(wpisZestawu(s));
      zmianaZestawow();
    }
    function usunZZestawu(idZestawu, idy) {
      const z = stan.zestawy.find(x => x.id === idZestawu);
      if (!z) return;
      zapamietaj();
      z.obiekty = z.obiekty.filter(o => !idy.includes(o.id));
      zmianaZestawow();
    }
    // Usunięte własne obiekty znikają też z zestawów (gotowe obiekty z plików zostają)
    function oczyscZestawy() {
      const istnieja = new Set([...stan.ksztalty, ...stan.punkty].map(x => x.id));
      for (const z of stan.zestawy) z.obiekty = z.obiekty.filter(o => o.id.startsWith('g-') || istnieja.has(o.id));
    }
    function przelaczZestaw(id, wlaczony) {
      if (wlaczony) widokObiektow.zestawy[id] = true;
      else delete widokObiektow.zestawy[id];
      zapiszWidok();
      filtrZestawow = undefined;
      przerysujObiekty();
    }
    function wylaczZestawy() {
      widokObiektow.zestawy = {};
      zapiszWidok();
      filtrZestawow = undefined;
      przerysujObiekty();
    }
    // Otwiera obiekt z zestawu: gdy jest z innego roku, najpierw przestawia oś czasu
    const oczekujaceNaRok = [];
    const poWczytaniuRoku = rok => (rokDanychKrajow === rok && biezacyRok === rok
      ? Promise.resolve() : new Promise(r => oczekujaceNaRok.push({ rok, r })));
    async function przejdzDoObiektu(p) {
      let s = znajdzObiekt(p.id);
      const od = s ? s.rok : p.rok;
      const doRoku = s ? (s.rokDo ?? s.rok) : (p.rokDo ?? p.rok);
      if (cfg.lata && przejdzDoRoku && od != null && !(biezacyRok >= od && biezacyRok <= doRoku)) {
        przejdzDoRoku(od);
        await poWczytaniuRoku(od);
        s = znajdzObiekt(p.id);
      }
      if (!s) { alert(`Nie znaleziono obiektu „${p.nazwa ?? p.id}” – mógł zostać usunięty albo zmieniony w plikach.`); return; }
      if (s.kwartaly && kwartalnyRok() && !s.kwartaly.has(biezacyKwartal) && przejdzDoKwartalu) przejdzDoKwartalu([...s.kwartaly].filter(k => k > 0).sort()[0] ?? 0);
      otworzOkno(s);
      pokazNaMapie(s);
    }

    // Obiekt wskazany w adresie (?rok=1953&obiekt=<id>), np. przyciskiem „Pokaż na mapie” w archiwum
    async function pokazObiektZAdresu(id) {
      await Promise.all([poWczytaniuRoku(cfg.lata.start), warstwyObiektowGotowe]);
      const s = znajdzObiekt(`g-${id}`);
      if (!s) { console.warn(`Adres strony: nie ma obiektu „${id}” w ${cfg.lata.start} r.`); return; }
      celZAdresu = s.id;
      przerysujObiekty();                        // obiekt może być ukryty wyłączoną kategorią, zestawem albo filtrem państwa
      if (waskiEkran() && s.lat != null) {       // telefon: okno opisu zasłoniłoby całą mapę – sam znacznik, opis po dotknięciu
        map.setView([s.lat, s.lng], Math.max(map.getZoom(), cfg.obiektyOdZoomu ?? 0), { animate: false });
      } else await przejdzDoObiektu({ id: s.id, rok: s.rok, rokDo: s.rokDo, nazwa: nazwaObiektu(s) });
    }

    // Przerysowuje wszystkie obiekty (po zmianie roku albo widoczności)
    function przerysujObiekty() {
      filtrZestawow = undefined;
      if (wybrany) {
        const w = znajdz(wybrany.id);
        if (!w || !widoczny(w)) wybierz(null);
      }
      przygotujObszaryGotowe();
      stan.ksztalty.forEach(narysujKsztalt);
      gotoweKsztalty.forEach(narysujKsztalt);
      narysujPunkty();
      narysujNapisy();
      odswiezPodkladJesliTrzeba();
      planujOdswiezeniePanelu();
    }

    // ---------- Geometria gotowych obszarów ----------
    // Obszar z pliku to państwa z mapy danego roku ("gw"), przycięte do kształtów ("przytnij")
    // i pomniejszone o inne kształty ("odejmij"). Kształt to nazwa kształtu pomocniczego, lista punktów
    // albo państwa { gw: [...], rok } – także z mapy innego roku (np. Finlandia 1939 minus Finlandia 1940).
    // "rok" przy obszarze bierze państwa z mapy tego roku (np. Litwa z 1939 r. na mapie 1940 r.).
    // geo może być też listą takich części – wtedy części są łączone w jeden obrys.
    const geometrieObszarow = {};      // "id@rok" -> wielokąty ([szer, dł]) albo null
    const granicePozostalychLat = new Map();   // rok -> { klucz kraju: obiekt GeoJSON } (granice innych lat)

    function wielokatTurf(pts) {
      const pierscien = pts.map(([lat, lng]) => [lng, lat]);
      return turf.polygon([[...pierscien, pierscien[0]]]);
    }
    const doWielokatowEdytora = geometria => {
      const wiele = geometria.type === 'Polygon' ? [geometria.coordinates] : geometria.type === 'MultiPolygon' ? geometria.coordinates : [];
      return wiele.map(p => p.map(r => r.slice(0, -1).map(([lng, lat]) => [lat, lng])));
    };
    const krajeRoku = rok => (rok == null || rok === rokDanychKrajow ? daneKraje : granicePozostalychLat.get(rok) ?? {});
    const panstwa = ({ gw = [], rok }) => gw.map(k => krajeRoku(rok)[String(k)]).filter(Boolean);
    function obrysy(ksztalt) {
      if (typeof ksztalt === 'string') {
        const pts = GOTOWE?.ksztalty?.[ksztalt];
        return pts ? [wielokatTurf(pts)] : [];
      }
      return Array.isArray(ksztalt) ? [wielokatTurf(ksztalt)] : panstwa(ksztalt);
    }
    function czescObszaru(g) {
      const przytnij = (g.przytnij ?? []).flatMap(obrysy);
      const odejmij = (g.odejmij ?? []).flatMap(obrysy);
      const wynik = [];
      for (const f of panstwa(g)) {
        const czesci = przytnij.length ? przytnij.map(p => turf.intersect(f, p)).filter(Boolean) : [f];
        for (let c of czesci) {
          for (const o of odejmij) if (c) c = turf.difference(c, o);
          if (c) wynik.push(c);
        }
      }
      return wynik;
    }
    function geometriaObszaru(g) {
      if (!g) return null;
      try {
        let czesci = (Array.isArray(g) ? g : [g]).flatMap(czescObszaru);
        if (Array.isArray(g) && czesci.length > 1) czesci = [czesci.reduce((a, b) => turf.union(a, b) ?? a)];
        const wynik = czesci.flatMap(c => doWielokatowEdytora(c.geometry));
        return wynik.length ? wynik : null;
      } catch (e) {
        console.warn('Nie udało się wyliczyć obszaru:', e);
        return null;
      }
    }
    // Lata (inne niż bieżący), z których granic korzystają obszary widoczne w danym roku
    function lataGranicObszarow(rok) {
      const lata = new Set();
      const zbierz = g => {
        if (Array.isArray(g)) { g.forEach(zbierz); return; }
        if (!g || typeof g !== 'object') return;
        if (g.rok != null && g.rok !== rok) lata.add(g.rok);
        [...(g.przytnij ?? []), ...(g.odejmij ?? [])].forEach(k => { if (k && typeof k === 'object' && !Array.isArray(k)) zbierz(k); });
      };
      for (const s of gotoweKsztalty) {
        if (s.auto && s.rok <= rok && rok <= (s.rokDo ?? s.rok)) zbierz(s.zrodlo.geo);
      }
      return [...lata];
    }
    async function wczytajGraniceRoku(rok) {
      if (granicePozostalychLat.has(rok)) return;
      const kraje = await pobierzGranice(cfg.lata.plik.replace('{rok}', rok));
      const mapa = {};
      for (const f of kraje.features) {
        f.bbox = turf.bbox(f);
        mapa[kluczKraju(f)] = f;
      }
      granicePozostalychLat.set(rok, mapa);
    }
    function przygotujObszaryGotowe() {
      const mozna = GOTOWE && typeof turf !== 'undefined' && (!cfg.lata || rokDanychKrajow === biezacyRok);
      for (const s of gotoweKsztalty) {
        if (!s.auto) continue;
        const klucz = `${s.id}@${cfg.lata ? biezacyRok : ''}`;
        if (klucz in geometrieObszarow) s.wiele = geometrieObszarow[klucz];
        else if (!mozna || !wRoku(s)) s.wiele = null;
        else s.wiele = geometrieObszarow[klucz] = geometriaObszaru(s.zrodlo.geo);
      }
    }

    // ---------- Odcinanie małych, odległych części krajów ----------
    // Część kraju oddalona o więcej niż ODSTEP_STOPNI od reszty i mniejsza niż MIN_UDZIAL głównej
    // grupy (np. Alaska dla USA) dostaje osobny obiekt, więc nie rozciąga flagi głównej części.
    const ODSTEP_STOPNI = 4;
    const MIN_UDZIAL = 0.35;

    function opisCzesci(poly) {
      const r = poly[0];
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, s = 0;
      r.forEach((p, i) => {
        const q = r[(i + 1) % r.length];
        x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]);
        y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]);
        s += p[0] * q[1] - q[0] * p[1];
      });
      return { poly, x0, x1, y0, y1, pole: Math.abs(s / 2) * Math.cos((y0 + y1) / 2 * Math.PI / 180) };
    }
    function odstepCzesci(a, b) {
      const dy = Math.max(0, a.y0 - b.y1, b.y0 - a.y1);
      // uwzględnia linię zmiany daty
      const dx = Math.min(...[-360, 0, 360].map(p => Math.max(0, a.x0 - (b.x1 + p), (b.x0 + p) - a.x1)));
      return Math.max(dx, dy);
    }
    function rozdzielOdlegle(dane) {
      const wynik = [];
      for (const f of dane.features) {
        const g = f.geometry;
        if (g?.type !== 'MultiPolygon' || g.coordinates.length < 2) { wynik.push(f); continue; }
        const czesci = g.coordinates.map(opisCzesci);
        const rodzic = czesci.map((_, i) => i);
        const korzen = i => { while (rodzic[i] !== i) { rodzic[i] = rodzic[rodzic[i]]; i = rodzic[i]; } return i; };
        czesci.forEach((a, i) => {
          for (let j = i + 1; j < czesci.length; j++) {
            if (korzen(i) !== korzen(j) && odstepCzesci(a, czesci[j]) <= ODSTEP_STOPNI) rodzic[korzen(i)] = korzen(j);
          }
        });
        const grupy = new Map();
        czesci.forEach((c, i) => {
          const gr = grupy.get(korzen(i)) ?? { czesci: [], pole: 0 };
          gr.czesci.push(c.poly);
          gr.pole += c.pole;
          grupy.set(korzen(i), gr);
        });
        const lista = [...grupy.values()].sort((p, q) => q.pole - p.pole);
        if (lista.length < 2) { wynik.push(f); continue; }
        const [glownaGrupa, ...reszta] = lista;
        const glowna = [...glownaGrupa.czesci];
        const odlegle = [];
        for (const gr of reszta) {
          if (gr.pole >= glownaGrupa.pole * MIN_UDZIAL) glowna.push(...gr.czesci);
          else odlegle.push(gr);
        }
        const kopia = (wielokaty, dodatkowy) => ({
          type: 'Feature', id: f.id,
          properties: dodatkowy ? { ...f.properties, dodatkowy: true } : { ...f.properties },
          geometry: { type: 'MultiPolygon', coordinates: wielokaty }
        });
        wynik.push(kopia(glowna, false), ...odlegle.map(gr => kopia(gr.czesci, true)));
      }
      return { type: 'FeatureCollection', features: wynik };
    }

    // ---------- Podkład i granice krajów ----------
    function dodajGraniceKrajow(kraje) {
      for (const f of kraje.features) {
        if (typeof turf !== 'undefined') f.bbox = turf.bbox(f);   // przyspiesza szukanie kraju w punkcie
        daneKraje[kluczKraju(f)] = f;
      }
    }
    async function wczytajPodklad() {
      if (szczegolowa) {
        // Mapa szczegółowa: drogi, miasta, granice prowincji (ciemna wersja OpenStreetMap)
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap', className: 'ciemna-mapa' }).addTo(map);
        return;
      }
      mapaKraje.addTo(map);
      ustawPodklad(aktywnyPodklad);        // kafelki i wygląd zapamiętanego podkładu (bez opcji „podklady” – nic)
      if (cfg.lata) return;                // na mapie historycznej granice przychodzą z plików lat
      try {
        const kraje = await pobierzJson(ADRES_GRANIC);
        dodajGraniceKrajow(kraje);
        podkladZrodlo = kraje;
        narysujPodklad();
      } catch (e) {
        console.warn('Nie wczytano granic państw:', e.message);
      }
    }

    // ---------- Obszary zaanektowane i okupowane jako część terytorium zajmującego państwa ----------
    // Na mapie podkładowej obszar aneksji lub okupacji jest wycinany z dotychczasowego państwa i dołączany
    // do państwa anektującego / okupującego (jego nazwa w dymku, jego kolor lub flaga przy wypełnieniu).
    // Granice w daneKraje zostają oryginalne – z nich wycinane są obszary obiektów.
    let podkladZrodlo = null;        // granice państw, z których rysowany jest podkład (bieżący rok)
    let podpisZajec = null;          // stan zajęć, dla którego narysowano podkład
    const podkladyZajec = new Map();  // "rok|podpis zajęć" -> podkład z wyciętymi i połączonymi zajęciami
    const nazwaKraju = k => daneKraje[k]?.properties?.name ?? k?.split('|')[1] ?? String(k ?? '');

    function obszarZajecia(s) {
      const wiele = s.auto ? s.wiele : (s.pkt?.length >= 3 ? [[s.pkt]] : null);
      return wiele?.length ? wiele : null;
    }
    // Zajęcia obowiązujące w bieżącym roku – niezależnie od włączenia obiektów w panelu (wyłączenie
    // ukrywa tylko zaznaczenie obszaru); pomijany jest gotowy obszar zastąpiony własną kopią do edycji
    function aktywneZajecia() {
      return [...gotoweKsztalty, ...stan.ksztalty].filter(s => s.typ === 'teren' && s.zajecie?.wladca && wRoku(s)
        && !zastapiony(s) && obszarZajecia(s));
    }
    const podpisAktywnychZajec = () => aktywneZajecia()
      .map(s => `${s.id}:${s.zajecie.wladca}:${obszarZajecia(s).length}:${JSON.stringify(obszarZajecia(s)[0][0][0])}`).join('|');

    function geojsonObszaru(wiele) {
      const czesci = wiele.map(w => w.map(r => { const p = r.map(([lat, lng]) => [lng, lat]); return [...p, p[0]]; }));
      return { type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: czesci } };
    }
    // Prosty obszar: całe państwa z mapy bieżącego roku (bez przycinania) – wystarczy zmienić ich przynależność
    const calePanstwa = s => {
      const g = s.zrodlo?.geo;
      return g && !Array.isArray(g) && g.rok == null && !g.przytnij?.length && !g.odejmij?.length ? (g.gw ?? []).map(String) : null;
    };

    function podkladZZajeciami(dane) {
      const zajecia = typeof turf === 'undefined' ? [] : aktywneZajecia();
      if (!zajecia.length) return dane;
      const kraje = dane.features.map(f => ({ ...f, bbox: f.bbox ?? turf.bbox(f) }));
      const dodane = [];
      for (const s of zajecia) {
        const { wladca } = s.zajecie;
        const cale = calePanstwa(s);
        let obszar = null, przeniesiono = false;
        for (const f of kraje) {
          const k = kluczKraju(f);
          if (!f.geometry || k === wladca) continue;
          if (cale) {
            if (cale.includes(k)) { f.geometry = null; przeniesiono = true; }
            continue;
          }
          obszar ??= { ...geojsonObszaru(obszarZajecia(s)) };
          obszar.bbox ??= turf.bbox(obszar);
          if (!bboxNakladaja(f.bbox, obszar.bbox)) continue;
          try {
            if (!turf.intersect(f, obszar)) continue;
            const reszta = turf.difference(f, obszar);
            f.geometry = reszta?.geometry ?? null;
            if (f.geometry) f.bbox = turf.bbox(f);
            przeniesiono = true;
          } catch (e) {
            console.warn('Nie udało się wyciąć obszaru z państwa:', s.id, e);
          }
        }
        if (!przeniesiono) continue;                // obszar już należał do tego państwa
        const geom = obszar?.geometry ?? geojsonObszaru(obszarZajecia(s)).geometry;
        const wzor = daneKraje[wladca];
        dodane.push({
          type: 'Feature',
          id: wzor?.id ?? wladca.split('|')[0],
          properties: { ...(wzor?.properties ?? { name: nazwaKraju(wladca) }) },
          geometry: geom
        });
      }
      return { type: 'FeatureCollection', features: polaczZajecia(kraje.filter(f => f.geometry), dodane) };
    }

    // Państwo zajmujące i jego aneksje / okupacje tworzą jeden organizm: obszary, które się stykają (z państwem
    // albo ze sobą nawzajem), są łączone w jeden obiekt mapy – z jedną flagą i jednym podświetleniem.
    // Obszary niestykające się (np. Norwegia dla Niemiec) zostają osobnymi obiektami tego państwa.
    // Kolonie i państwa zależne nie są zajęciami, więc nie są łączone.
    function polaczZajecia(kraje, dodane) {
      if (!dodane.length) return kraje;
      const wgWladcy = new Map();
      for (const f of dodane) {
        const k = kluczKraju(f);
        if (!wgWladcy.has(k)) wgWladcy.set(k, []);
        wgWladcy.get(k).push(f);
      }
      const wynik = kraje.filter(f => !wgWladcy.has(kluczKraju(f)));
      for (const [k, kawalki] of wgWladcy) {
        const elementy = [...kraje.filter(f => kluczKraju(f) === k), ...kawalki];
        try {
          wynik.push(...scalStykajace(elementy));
        } catch (e) {
          console.warn('Nie udało się połączyć obszarów zajętych przez', nazwaKraju(k), e);
          wynik.push(...elementy);
        }
      }
      return wynik;
    }
    const wielokatyGeometrii = g => (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []);
    // Suma obszarów (union scala wspólne granice), potem podział sumy na grupy: części sumy, w których leżą
    // wielokąty stykających się obiektów, należą do jednej grupy. Wyspy obiektu zostają w jego grupie.
    function scalStykajace(elementy) {
      if (elementy.length < 2) return elementy;
      let suma = elementy[0];
      for (const f of elementy.slice(1)) suma = turf.union(suma, f) ?? suma;
      const czesci = wielokatyGeometrii(suma.geometry).map(w => ({ w, bbox: turf.bbox(turf.polygon(w)) }));
      const rodzic = elementy.map((_, i) => i);
      const korzen = i => { while (rodzic[i] !== i) { rodzic[i] = rodzic[rodzic[i]]; i = rodzic[i]; } return i; };
      const wlasciciel = czesci.map(() => -1);         // indeks obiektu, do którego należy część sumy
      elementy.forEach((f, i) => {
        for (const w of wielokatyGeometrii(f.geometry)) {
          let pkt;
          try { pkt = turf.pointOnFeature(turf.polygon(w)).geometry.coordinates; } catch { continue; }
          const j = czesci.findIndex(c => pkt[0] >= c.bbox[0] && pkt[0] <= c.bbox[2] && pkt[1] >= c.bbox[1] && pkt[1] <= c.bbox[3]
            && turf.booleanPointInPolygon(pkt, turf.polygon(c.w)));
          if (j < 0) continue;
          if (wlasciciel[j] < 0) wlasciciel[j] = i;
          else rodzic[korzen(i)] = korzen(wlasciciel[j]);
        }
      });
      const grupy = new Map();                          // korzeń -> wielokąty grupy
      czesci.forEach((c, j) => {
        const g = korzen(wlasciciel[j] < 0 ? 0 : wlasciciel[j]);
        if (!grupy.has(g)) grupy.set(g, []);
        grupy.get(g).push(c.w);
      });
      return [...grupy].map(([g, wielokaty]) => {
        const f = { ...elementy[g], geometry: { type: 'MultiPolygon', coordinates: wielokaty } };
        f.bbox = turf.bbox(f);
        return f;
      });
    }

    function narysujPodklad() {
      if (!podkladZrodlo) return;
      podpisZajec = podpisAktywnychZajec();
      mapaKraje.clearLayers();
      usunWzoryFlag('fl-k-');
      for (const k of Object.keys(warstwyKrajow)) delete warstwyKrajow[k];
      // wycinanie i łączenie zajęć trwa (ok. 0,5 s) – wynik zapamiętany dla roku i zestawu zajęć
      const kluczPodkladu = `${rokDanychKrajow}|${podpisZajec}`;
      let dane = podkladyZajec.get(kluczPodkladu);
      if (!dane) {
        dane = podkladZZajeciami(podkladZrodlo);
        podkladyZajec.set(kluczPodkladu, dane);
        if (podkladyZajec.size > 12) podkladyZajec.delete(podkladyZajec.keys().next().value);
      }
      // Przy flagach małe, odległe części kraju (np. Alaska) są osobnymi obiektami
      if (cfg.flagi) dane = rozdzielOdlegle(dane);
      KOPIE.forEach(dx => mapaKraje.addData(kopiaSwiata(dane, dx)));
      if (cfg.lata) {
        mapaKraje.eachLayer(l => {
          const nazwa = l.feature?.properties?.name;
          if (nazwa) l.bindTooltip(esc(nazwa), { sticky: true });
        });
      }
      odswiezIkony();
      odswiezListeWladcow();
      if (krajWOknie) krajNaWierzch(krajWOknie);     // obrys państwa z okna informacji nad sąsiadami
    }
    // Po dodaniu, zmianie lub usunięciu aneksji / okupacji podkład jest rysowany od nowa
    function odswiezPodkladJesliTrzeba() {
      if (!podkladZrodlo || (cfg.lata && rokDanychKrajow !== biezacyRok)) return;
      if (podpisAktywnychZajec() !== podpisZajec) narysujPodklad();
    }

    // ---------- Oś czasu (mapa historyczna) ----------
    // Po wczytaniu roku mapa po cichu pobiera pliki sąsiednich lat (granice i obiekty), żeby kolejna zmiana roku
    // nie czekała na sieć. Najpierw ±1 rok, potem ±2; pobieranie idzie po jednym pliku i przerywa się, gdy wybrano inny rok.
    const PROMIEN_WYPRZEDZENIA = 2;
    let czasWyprzedzenia = null;
    function planujWyprzedzenie(rok) {
      clearTimeout(czasWyprzedzenia);
      if (!cfg.lata || navigator.connection?.saveData) return;
      czasWyprzedzenia = setTimeout(async () => {
        const indeks = await indeksGotowych;
        const adresyRoku = r => [
          cfg.lata.plik.replace('{rok}', r),
          ...(indeks?.pliki ?? []).filter(p => p.od <= r && r <= p.do).map(p => new URL(p.plik, adresIndeksu).href)
        ];
        const zachowaj = new Set(), kolejka = [], granice = new Set();
        for (let d = 0; d <= PROMIEN_WYPRZEDZENIA; d++) {
          for (const r of d ? [rok + d, rok - d] : [rok]) {
            if (r < cfg.lata.od || r > cfg.lata.do) continue;
            granice.add(cfg.lata.plik.replace('{rok}', r));
            for (const a of adresyRoku(r)) {
              zachowaj.add(kluczAdresu(a));
              if (d && !plikiGotowych.has(a)) kolejka.push(a);   // bieżący rok jest już wczytany
            }
          }
        }
        zwolnijWyprzedzone(zachowaj);
        for (const a of kolejka) {
          if (biezacyRok !== rok) return;
          await (granice.has(a) ? wyprzedzGranice(a) : wyprzedz(a));
        }
      }, 400);
    }

    async function wczytajRok(rok) {
      if (rok !== biezacyRok) biezacyKwartal = 0;     // nowy rok zawsze zaczyna od widoku całego roku (I–IV)
      if (kwartalZAdresu && rok === cfg.lata.start) biezacyKwartal = kwartalZAdresu;   // kwartał z przełącznika map (raz, na starcie)
      kwartalZAdresu = 0;
      biezacyRok = rok;
      document.dispatchEvent(new CustomEvent('mojamapa:rok', { detail: { rok } }));   // np. przycisk „📊 Potencjał” (wspolne/potencjal.js)
      odswiezKwartaly();
      przerysujObiekty();
      const adres = cfg.lata.plik.replace('{rok}', rok);
      let kraje;
      try {
        // granice roku i obiekty roku równolegle, potem granice innych lat potrzebne obszarom
        [kraje] = await Promise.all([pobierzGranice(adres), wczytajObiektyRoku(rok)]);
        if (typeof turf !== 'undefined') {
          await Promise.all(lataGranicObszarow(rok).map(r => wczytajGraniceRoku(r)
            .catch(e => console.warn(`Nie wczytano granic ${r} r. dla obszarów:`, e.message))));
        }
      } catch (e) {
        console.warn(`Nie wczytano roku ${rok}:`, e.message);
        return;
      }
      if (biezacyRok !== rok) return;            // w międzyczasie wybrano inny rok
      for (const k of Object.keys(daneKraje)) delete daneKraje[k];
      wybranyKraj = null;
      odswiezPrzyciskUsun();
      dodajGraniceKrajow(kraje);
      rokDanychKrajow = rok;
      podkladZrodlo = kraje;
      podpisZajec = null;                        // podkład tego roku jeszcze nie narysowany
      przerysujObiekty();                        // obszary są wycinane z granic tego roku, potem rysowany jest podkład
      // okno państwa: informacje z nowego roku, a gdy państwa w tym roku nie ma – zamknięcie
      if (krajWOknie) { if (daneKraje[krajWOknie]) otworzOknoKraju(krajWOknie); else zamknijOkno(); }
      for (let i = oczekujaceNaRok.length - 1; i >= 0; i--) {
        if (oczekujaceNaRok[i].rok === rok) oczekujaceNaRok.splice(i, 1)[0].r();
      }
      planujWyprzedzenie(rok);
    }

    // ---------- Kształty: obszary, ruchy wojsk i szlaki ----------
    const znajdz = id => stan.ksztalty.find(s => s.id === id);
    const przesun = (pts, dx) => pts.map(([lat, lng]) => [lat, lng + dx]);
    function katStrzalki(a, b) {
      const P = L.Projection.SphericalMercator;
      const p1 = P.project(L.latLng(a)), p2 = P.project(L.latLng(b));
      return Math.atan2(-(p2.y - p1.y), p2.x - p1.x) * 180 / Math.PI;
    }

    function klikKsztaltu(s, e, dx) {
      // Gotowe obiekty z pliku można oglądać; edytuje się je na własnej kopii (oryginał zostaje ukryty), usunięcie
      // kopii przywraca oryginał. Dotyczy obszarów (aneksje, okupacje, państwa satelickie, kolonie…), ruchów wojsk i deportacji.
      if (s.staly) {
        if (narzedzie === 'edycja' && mozeBycKopiowany(s)) { L.DomEvent.stopPropagation(e); edytujKopieGotowego(s, dx); return; }
        if ([null, 'edycja', 'gumka'].includes(narzedzie)) { L.DomEvent.stopPropagation(e); otworzOkno(s); }
        return;
      }
      if (narzedzie === 'edycja') { L.DomEvent.stopPropagation(e); wybierz(s.id, dx); }
      else if (narzedzie === 'gumka') { L.DomEvent.stopPropagation(e); usunKsztalt(s.id); }
      else if (narzedzie === null) { L.DomEvent.stopPropagation(e); otworzOkno(s); }
    }

    function narysujKsztalt(s) {
      warstwyKsztaltow.get(s.id)?.forEach(l => map.removeLayer(l));
      warstwyKsztaltow.delete(s.id);
      if (!widoczny(s) || (s.auto && !s.wiele?.length)) return;

      const warstwy = [];
      // ruch wojsk: rodzaj, kolor i grubość mogą być zmienione w tej przeglądarce także w gotowym ruchu z pliku
      const wr = s.typ === 'strzalka' ? wygladRuchu(s) : null;
      const st = wr ? { ...s.styl, kolor: wr.kolor, grubosc: wr.grubosc } : s.styl;
      const kolor = kolorZNasyceniem(st.kolor, st.nasycenie);
      const zazn = wybrany?.id === s.id;
      const dymek = s.warstwa ? dymekWarstwy(s) : esc(nazwaObiektu(s));
      const opcjeDymka = s.warstwa ? { ...DYMEK, className: 'dymek-obiektu dymek-gosp' } : DYMEK;
      // Obszary leżą niżej; linie (ruchy, deportacje, szlaki) mają własną warstwę nad nimi, żeby obszar
      // ich nie przykrywał – ani wizualnie, ani przy najechaniu i kliknięciu
      const wspolne = s.typ === 'teren' ? { pane: 'ksztalty', renderer: rendKsztalty } : { pane: 'linie', renderer: rendLinie };

      const deportacja = s.typ === 'deportacja';

      for (const dx of KOPIE) {
        if (s.typ === 'teren') {
          const geom = s.auto ? s.wiele.map(w => w.map(r => przesun(r, dx))) : przesun(s.pkt, dx);
          const obszar = L.polygon(geom, {
            ...wspolne,
            fillColor: wypelnienie(rendKsztalty, st, null, { id: `fl-s-${s.id}-${dx}`, zakres: () => zakresPunktow(geom, false) }),
            fillOpacity: st.krycie * wygladPodkladu().obszaryKrycie / 100,
            color: zazn ? '#ffffff' : (s.kontur ?? kolor),
            weight: zazn ? 2.5 : (s.kontur ? 2.5 : 1.5),
            dashArray: zazn ? '6 4' : null
          });
          obszar.kryciePodstawowe = st.krycie;     // suwak krycia obszarów w panelu podkładu mnoży to krycie
          obszar.on('click', e => klikKsztaltu(s, e, dx));
          obszar.bindTooltip(dymek, opcjeDymka);
          warstwy.push(obszar.addTo(map));
          continue;
        }

        // Linia (ruch wojsk, deportacja albo szlak): widoczna linia + szeroka, niewidoczna linia nad nią,
        // która powiększa pole najechania i kliknięcia. Deportacja to łańcuch kropek z otwartym grotem.
        const pts = przesun(s.pkt, dx);
        // obiekt warstwy (włączonej w menu „Warstwy”) widać też przy małym przybliżeniu (cfg.obiektyOdZoomu)
        const klasa = [s.typ === 'szlak' ? 'szlak-linia' : '', s.warstwa ? 'obiekt-warstwy' : ''].filter(Boolean).join(' ');
        // Rodzaj ruchu wojsk (wspolne/ruchy.js) decyduje o wzorze linii i grocie; bez rodzaju – zwykła strzałka
        const rodzajRuchu = wr?.rodzaj || null;
        const kreska = deportacja ? `0.1 ${st.grubosc * 2 + 4}`
          : (rodzajRuchu && kreskaRodzaju(rodzajRuchu, st.grubosc)) || (st.przerywana ? '10 8' : null);
        if (deportacja) {
          warstwy.push(L.polyline(pts, {
            ...wspolne, interactive: false, color: kolor, weight: Math.max(1.5, st.grubosc / 3), opacity: 0.55, lineJoin: 'round'
          }).addTo(map));
        }
        const linia = L.polyline(pts, {
          ...wspolne, interactive: false, className: klasa,
          color: kolor, weight: st.grubosc, opacity: 0.95, lineCap: 'round', lineJoin: 'round', dashArray: kreska
        });
        const pole = L.polyline(pts, {
          ...wspolne, className: klasa,
          color: kolor, opacity: 0, weight: Math.max(18, st.grubosc + 14), lineCap: 'round', lineJoin: 'round'
        });
        // nakładka rodzaju ruchu (np. podkłady kolejowe, środek rury) – nad linią, pod polem najechania
        const nak = rodzajRuchu ? nakladkaRodzaju(rodzajRuchu, st.grubosc) : null;
        const linia2 = nak && L.polyline(pts, {
          ...wspolne, interactive: false, className: klasa,
          color: nak.kolor, weight: nak.grubosc, opacity: 0.95, lineCap: 'butt', lineJoin: 'round', dashArray: nak.kreska
        });
        pole.on('click', e => klikKsztaltu(s, e, dx));
        pole.on('mouseover', () => linia.setStyle({ weight: st.grubosc + 2 }));
        pole.on('mouseout', () => linia.setStyle({ weight: st.grubosc }));
        pole.bindTooltip(dymek, opcjeDymka);
        warstwy.push(linia.addTo(map));
        if (linia2) warstwy.push(linia2.addTo(map));
        warstwy.push(pole.addTo(map));

        if ((s.typ === 'strzalka' || deportacja) && pts.length >= 2) {
          const [a, b] = pts.slice(-2);
          const r = Math.round(12 + st.grubosc * 3);
          const grot = deportacja
            ? `<polyline points="4,3 19,11 4,19" fill="none" stroke="${kolor}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`
            : grotRuchu(rodzajRuchu, kolor);
          const glowa = L.marker(b, {
            interactive: false,
            icon: L.divIcon({
              className: s.warstwa ? 'strzalka-glowa obiekt-warstwy' : 'strzalka-glowa',
              iconSize: [r, r],
              iconAnchor: [r / 2, r / 2],
              html: `<svg width="${r}" height="${r}" viewBox="0 0 22 22" style="transform:rotate(${katStrzalki(a, b)}deg)">${grot}</svg>`
            })
          });
          warstwy.push(glowa.addTo(map));
        }
      }
      warstwyKsztaltow.set(s.id, warstwy);
      if (s.id === obiektWOknie?.id) ustawWyroznienie();
    }

    function usunKsztalt(id) {
      const s = znajdz(id);
      if (!s) return;
      zapamietaj();
      warstwyKsztaltow.get(id)?.forEach(l => map.removeLayer(l));
      warstwyKsztaltow.delete(id);
      usunWzoryFlag(`fl-s-${id}-`);
      stan.ksztalty = stan.ksztalty.filter(x => x.id !== id);
      oczyscZestawy();
      if (wybrany?.id === id) wybierz(null);
      zapisz();
      // usunięta aneksja / okupacja albo kopia gotowego obiektu: podkład od nowa, a zastąpiony gotowy obiekt wraca na mapę
      if (s.zajecie || s.zastepuje) przerysujObiekty();
    }

    function wybierz(id, dx = 0) {
      if (wybranyKraj) {
        const poprzedniKraj = wybranyKraj;
        wybranyKraj = null;
        odswiezKraj(poprzedniKraj);
      }
      const poprzedni = wybrany?.id;
      wybrany = id ? { id, dx } : null;
      stylZapamietany = false;
      if (poprzedni && poprzedni !== id) {
        const p = znajdz(poprzedni);
        if (p) narysujKsztalt(p);
      }
      const s = id ? znajdz(id) : null;
      if (s) {
        narysujKsztalt(s);
        wczytajStylDoUI(s.styl);
      }
      // typ zaznaczonego kształtu decyduje, które ustawienia stylu pokazuje panel (np. wypełnienie obszaru)
      $('edytor-panel').dataset.wybrany = s?.typ ?? '';
      $('edytor-panel').dataset.zajecie = s?.zajecie ? '1' : '';
      if (s?.zajecie) wczytajZajecieDoUI(s.zajecie);
      pokazUchwyty();
      odswiezPrzyciskUsun();
      odswiezSiatkeRuchow();
    }
    function odswiezPrzyciskUsun() {
      $('usun-zaznaczony').hidden = !(wybrany || (wybranyKraj && stan.kraje[wybranyKraj]));
    }

    // Zaznacza kraj do edycji koloru (klik w kraj narzędziem „Edytuj obiekt”)
    function wybierzKraj(k) {
      wybierz(null);
      wybranyKraj = k;
      stylZapamietany = false;
      odswiezKraj(k);
      if (stan.kraje[k]) wczytajStylDoUI(stan.kraje[k]);
      odswiezPrzyciskUsun();
    }

    function usunZaznaczony() {
      if (wybrany) { usunKsztalt(wybrany.id); return; }
      if (wybranyKraj && stan.kraje[wybranyKraj]) {
        zapamietaj();
        delete stan.kraje[wybranyKraj];
        odswiezKraj(wybranyKraj);
        zapisz();
        odswiezPrzyciskUsun();
      }
    }

    // Kropki do zmiany obrysu zaznaczonego kształtu
    function pokazUchwyty() {
      uchwyty.clearLayers();
      if (!wybrany) return;
      const s = znajdz(wybrany.id);
      if (!s || s.auto) return;       // obszary z zaznaczenia nie mają kropek (za dużo punktów)
      const { dx } = wybrany;
      const n = s.pkt.length;
      const minPkt = s.typ === 'teren' ? 3 : 2;
      const odswiezPozniej = () => setTimeout(pokazUchwyty, 0);

      s.pkt.forEach(([lat, lng], i) => {
        const m = L.marker([lat, lng + dx], { draggable: true, icon: L.divIcon({ className: 'uchwyt', iconSize: [14, 14] }) });
        m.on('dragstart', zapamietaj);
        m.on('drag', () => {
          const ll = m.getLatLng();
          s.pkt[i] = [ll.lat, ll.lng - dx];
          narysujKsztalt(s);
        });
        m.on('dragend', () => { zapisz(); odswiezPozniej(); });
        m.on('contextmenu', e => {
          e.originalEvent.preventDefault();
          if (s.pkt.length <= minPkt) return;
          zapamietaj();
          s.pkt.splice(i, 1);
          narysujKsztalt(s);
          zapisz();
          odswiezPozniej();
        });
        uchwyty.addLayer(m);
      });

      const ileOdcinkow = s.typ === 'teren' ? n : n - 1;
      for (let i = 0; i < ileOdcinkow; i++) {
        const a = s.pkt[i], b = s.pkt[(i + 1) % n];
        const srodek = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const m = L.marker([srodek[0], srodek[1] + dx], { icon: L.divIcon({ className: 'uchwyt srodek', iconSize: [10, 10] }) });
        m.on('click', () => {
          zapamietaj();
          s.pkt.splice(i + 1, 0, srodek);
          narysujKsztalt(s);
          zapisz();
          odswiezPozniej();
        });
        uchwyty.addLayer(m);
      }
    }

    // ---------- Rysowanie obszarów, ruchów wojsk i szlaków punkt po punkcie ----------
    const pasekRysowania = $('pasek-rysowania');

    function odswiezPodglad() {
      podglad.clearLayers();
      if (!rys) return;
      const st = biezacyStyl();
      const kolor = kolorZNasyceniem(st.kolor, st.nasycenie);
      const opcje = { pane: 'ksztalty', renderer: rendKsztalty, color: kolor, weight: 2, dashArray: '6 6', fillColor: kolor, fillOpacity: 0.2, interactive: false };
      for (const dx of KOPIE_WSZYSTKIE) {
        const pts = przesun(rys.pkt, dx);
        if (rys.typ === 'teren' && pts.length >= 3) L.polygon(pts, opcje).addTo(podglad);
        else if (pts.length >= 2) L.polyline(pts, opcje).addTo(podglad);
        pts.forEach(p => L.circleMarker(p, {
          pane: 'punkty', radius: 4, color: '#fff', weight: 1.5, fillColor: kolor, fillOpacity: 1, interactive: false
        }).addTo(podglad));
      }
    }

    function anulujRysowanie() {
      rys = null;
      podglad.clearLayers();
      pasekRysowania.hidden = true;
    }

    function zakonczRysowanie() {
      if (!rys) return;
      const min = rys.typ === 'teren' ? 3 : 2;
      if (rys.pkt.length < min) { alert(`Za mało wierzchołków (minimum: ${min}).`); return; }
      zapamietaj();
      const s = { id: noweId(), typ: rys.typ, pkt: rys.pkt, styl: biezacyStyl(), ...znacznikRoku() };
      if (s.typ === 'strzalka' && rodzajRuchuZnany(rodzajNowego)) s.rodzajRuchu = rodzajNowego;
      if (s.typ === 'szlak') {
        s.nazwa = prompt('Nazwa szlaku:')?.trim() || 'Nowy szlak';
        s.opis = prompt('Opis (może być pusty):') ?? '';
      }
      stan.ksztalty.push(s);
      narysujKsztalt(s);
      zapisz();
      anulujRysowanie();
    }

    $('rys-zakoncz').addEventListener('click', zakonczRysowanie);
    $('rys-anuluj').addEventListener('click', anulujRysowanie);
    $('rys-cofnij').addEventListener('click', () => {
      if (!rys) return;
      rys.pkt.pop();
      odswiezPodglad();
    });

    // ---------- Zaznaczanie prostokątem i odręczne (przycinane do pierwszego napotkanego kraju) ----------
    function krajWPunkcie(ll) {
      if (typeof turf === 'undefined') return null;
      const w = map.wrapLatLng(ll);
      return Object.keys(daneKraje).find(k => turf.booleanPointInPolygon([w.lng, w.lat], daneKraje[k])) ?? null;
    }
    function sprawdzKraj(ll) {
      if (zaznaczanie && !zaznaczanie.klucz) zaznaczanie.klucz = krajWPunkcie(ll);   // pierwszy napotkany kraj
    }

    map.on('mousedown', e => {
      if (!['prostokat', 'lasso', 'zajecie'].includes(narzedzie) || e.originalEvent.button !== 0) return;
      e.originalEvent.preventDefault();
      const wr = map.wrapLatLng(e.latlng);
      const opcje = {
        pane: 'ksztalty', renderer: rendKsztalty, interactive: false,
        color: '#ffffff', weight: 1.5, dashArray: '5 5', fillColor: '#ffffff', fillOpacity: 0.12
      };
      zaznaczanie = {
        typ: narzedzie,
        pkt: [e.latlng],
        ostatni: e.latlng,
        dx: Math.round((e.latlng.lng - wr.lng) / 360) * 360,
        klucz: null,
        podglad: (narzedzie === 'prostokat' ? L.rectangle([e.latlng, e.latlng], opcje) : L.polygon([e.latlng], opcje)).addTo(map)
      };
      sprawdzKraj(e.latlng);
    });

    map.on('mousemove', e => {
      const z = zaznaczanie;
      if (!z) return;
      if (!z.klucz) {
        // Sprawdzamy też punkty pośrednie, żeby szybki ruch myszy nie przeskoczył kraju
        const a = map.latLngToContainerPoint(z.ostatni), b = map.latLngToContainerPoint(e.latlng);
        const kroki = Math.min(40, Math.ceil(a.distanceTo(b) / 5));
        for (let i = 1; i <= kroki && !z.klucz; i++) {
          const t = i / kroki;
          sprawdzKraj(L.latLng(z.ostatni.lat + (e.latlng.lat - z.ostatni.lat) * t, z.ostatni.lng + (e.latlng.lng - z.ostatni.lng) * t));
        }
      }
      z.ostatni = e.latlng;
      if (z.typ === 'lasso' || z.typ === 'zajecie') {
        const lp = z.pkt.at(-1);
        if (map.latLngToContainerPoint(lp).distanceTo(map.latLngToContainerPoint(e.latlng)) >= 3) {
          z.pkt.push(e.latlng);
          z.podglad.setLatLngs(z.pkt);
        }
      } else {
        z.podglad.setBounds(L.latLngBounds(z.pkt[0], e.latlng));
      }
    });

    function anulujZaznaczanie() {
      if (!zaznaczanie) return;
      map.removeLayer(zaznaczanie.podglad);
      zaznaczanie = null;
    }

    const bboxNakladaja = (a, b) => !(a[0] > b[2] || a[2] < b[0] || a[1] > b[3] || a[3] < b[1]);
    function przytnij(ksztalty, kraj) {
      return ksztalty.flatMap(sh => {
        const g = turf.intersect(sh, kraj)?.geometry;
        if (!g) return [];
        return g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
      });
    }
    function najlepszyKraj(ksztalty) {
      const bb = turf.bbox(turf.featureCollection(ksztalty));
      let najK = null, najA = 0;
      for (const [k, f] of Object.entries(daneKraje)) {
        if (f.bbox && !bboxNakladaja(f.bbox, bb)) continue;
        try {
          const w = przytnij(ksztalty, f);
          if (!w.length) continue;
          const a = turf.area({ type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: w } });
          if (a > najA) { najA = a; najK = k; }
        } catch { /* nieudane przecięcie – pomijamy ten kraj */ }
      }
      return najK;
    }

    function zakonczZaznaczanie() {
      const z = zaznaczanie;
      if (!z) return;
      zaznaczanie = null;
      map.removeLayer(z.podglad);
      if (z.typ === 'zajecie') { zakonczZajecie(z); return; }

      if (typeof turf === 'undefined') { alert('Nie wczytała się biblioteka Turf (potrzebny internet). Odśwież stronę.'); return; }
      if (!Object.keys(daneKraje).length) { alert('Granice państw jeszcze się nie wczytały. Spróbuj za chwilę.'); return; }

      const { dx } = z;
      try {
        let ksztalty;
        if (z.typ === 'prostokat') {
          const b = L.latLngBounds(z.pkt[0], z.ostatni);
          if (Math.abs(b.getEast() - b.getWest()) < 0.05 || Math.abs(b.getNorth() - b.getSouth()) < 0.05) return;
          ksztalty = [turf.bboxPolygon([b.getWest() - dx, b.getSouth(), b.getEast() - dx, b.getNorth()])];
        } else {
          if (z.pkt.length < 3) return;
          const pierscien = z.pkt.map(p => [p.lng - dx, p.lat]);
          const wielokat = turf.polygon([[...pierscien, pierscien[0]]]);
          if (turf.area(wielokat) < 1) return;
          ksztalty = [wielokat];
          try {
            const rozbite = turf.unkinkPolygon(wielokat).features;
            if (rozbite.length) ksztalty = rozbite;
          } catch { /* kształt bez samoprzecięć */ }
        }

        const klucz = z.klucz || najlepszyKraj(ksztalty);
        if (!klucz) { alert('W zaznaczonym obszarze nie ma żadnego państwa.'); return; }
        const wielokaty = przytnij(ksztalty, daneKraje[klucz]);
        if (!wielokaty.length) { alert('W zaznaczonym obszarze nie ma terytorium tego państwa.'); return; }

        const wiele = wielokaty.map(w => w.map(pier => pier.slice(0, -1).map(([lng, lat]) => [lat, lng])));
        zapamietaj();
        const styl = biezacyStyl();
        // Flaga „auto” = flaga kraju, na którym leży zaznaczenie (w roku z osi czasu)
        if (styl.wzor === 'flaga' && (!styl.flaga || styl.flaga === 'auto')) styl.flaga = flagaKraju(klucz, biezacyRok) || 'auto';
        // narzedzie: 'prostokat' albo 'lasso' – którym narzędziem zaznaczono obszar (wybór przy eksporcie danych)
        const s = { id: noweId(), typ: 'teren', auto: true, narzedzie: z.typ, wiele, styl, ...znacznikRoku() };
        stan.ksztalty.push(s);
        narysujKsztalt(s);
        zapisz();
      } catch (e) {
        console.error(e);
        alert('Nie udało się przyciąć zaznaczenia do granic państwa. Spróbuj prostszego kształtu.');
      }
    }
    document.addEventListener('mouseup', zakonczZaznaczanie);

    // ---------- Aneksje i okupacje (zakładka „Operacje wojskowe”) ----------
    // Obszar zajęcia to zwykły obszar edytora z polem zajecie: { rodzaj, wladca, panstwo }.
    // Styl wynika z rodzaju; obszar jest na mapie podkładowej częścią państwa „wladca”.
    const RODZAJE_ZAJECIA = {
      aneksja: { nazwa: 'Aneksja', opis: 'aneksja całego państwa', kolor: '#9c27b0', krycie: 0.55, kontur: '#ce93d8' },
      czesc: { nazwa: 'Aneksja części terytorium', opis: 'aneksja części terytorium', kolor: '#9e9e9e', krycie: 0.5, kontur: null },
      okupacja: { nazwa: 'Okupacja', opis: 'okupacja', kolor: '#1e88e5', krycie: 0.5, kontur: '#90caf9' }
    };
    const nazwaZajecia = z => `${RODZAJE_ZAJECIA[z.rodzaj].nazwa}: ${nazwaKraju(z.panstwo)} → ${nazwaKraju(z.wladca)}`;
    function ustawRodzajZajecia(s, rodzaj, wladca) {
      const r = RODZAJE_ZAJECIA[rodzaj];
      s.zajecie = { ...s.zajecie, rodzaj, wladca };
      s.styl = { kolor: r.kolor, kolor2: null, nasycenie: 100, krycie: r.krycie, wzor: 'jednolity', flaga: 'auto', grubosc: 4, przerywana: false };
      if (r.kontur) s.kontur = r.kontur;
      else delete s.kontur;
    }

    // Lista państw bieżącego roku do wyboru państwa anektującego / okupującego
    function odswiezListeWladcow() {
      const sel = $('zajecie-wladca');
      if (!sel) return;
      const poprzedni = sel.value;
      const kraje = Object.keys(daneKraje).map(k => [k, nazwaKraju(k)]).sort((a, b) => a[1].localeCompare(b[1], 'pl'));
      sel.replaceChildren(new Option('— wybierz państwo —', ''), ...kraje.map(([k, n]) => new Option(n, k)));
      ustawWladceWLiscie(poprzedni);
    }
    function ustawWladceWLiscie(k) {
      const sel = $('zajecie-wladca');
      if (k && ![...sel.options].some(o => o.value === k)) sel.append(new Option(nazwaKraju(k), k));
      sel.value = k ?? '';
    }
    function wczytajZajecieDoUI(z) {
      if (!$('zajecie-rodzaj')) return;
      $('zajecie-rodzaj').value = z.rodzaj;
      ustawWladceWLiscie(z.wladca);
    }

    // Klik w państwo = zajęcie całego państwa; obrysowanie (przytrzymany przycisk) = zajęcie części
    // (przycięte do państwa, w którym zaczęto). Aneksja całego państwa zawsze obejmuje całe państwo.
    function zakonczZajecie(z) {
      if (typeof turf === 'undefined' || !Object.keys(daneKraje).length) { alert('Granice państw jeszcze się nie wczytały. Spróbuj za chwilę.'); return; }
      const rodzaj = $('zajecie-rodzaj').value;
      const wladca = $('zajecie-wladca').value;
      if (!wladca) { alert('Najpierw wybierz w panelu edytora państwo anektujące lub okupujące.'); return; }
      const b = L.latLngBounds(z.pkt);
      const rozmiar = map.latLngToContainerPoint(b.getNorthEast()).distanceTo(map.latLngToContainerPoint(b.getSouthWest()));
      const calosc = rodzaj === 'aneksja' || z.pkt.length < 3 || rozmiar < 12;
      let klucz = krajWPunkcie(z.pkt[0]) ?? z.klucz;
      let wiele;
      try {
        if (calosc) {
          if (!klucz) { alert('Kliknij państwo na mapie.'); return; }
          wiele = doWielokatowEdytora(daneKraje[klucz].geometry);
        } else {
          const pierscien = z.pkt.map(p => [p.lng - z.dx, p.lat]);
          let ksztalty = [turf.polygon([[...pierscien, pierscien[0]]])];
          try {
            const rozbite = turf.unkinkPolygon(ksztalty[0]).features;
            if (rozbite.length) ksztalty = rozbite;
          } catch { /* kształt bez samoprzecięć */ }
          klucz = z.klucz || najlepszyKraj(ksztalty);
          if (!klucz) { alert('W obrysowanym obszarze nie ma żadnego państwa.'); return; }
          wiele = przytnij(ksztalty, daneKraje[klucz]).map(w => w.map(pier => pier.slice(0, -1).map(([lng, lat]) => [lat, lng])));
        }
      } catch (e) {
        console.error(e);
        alert('Nie udało się wyznaczyć obszaru. Spróbuj prostszego kształtu.');
        return;
      }
      if (!wiele?.length) { alert('W obrysowanym obszarze nie ma terytorium tego państwa.'); return; }
      if (klucz === wladca) { alert('Państwo nie może zająć własnego terytorium – wybierz inne państwo anektujące lub okupujące.'); return; }
      zapamietaj();
      const s = { id: noweId(), typ: 'teren', auto: true, wiele, zajecie: { rodzaj, wladca, panstwo: klucz }, ...znacznikRoku() };
      ustawRodzajZajecia(s, rodzaj, wladca);
      s.nazwa = nazwaZajecia(s.zajecie);
      stan.ksztalty.push(s);
      narysujKsztalt(s);
      zapisz();
      odswiezPodkladJesliTrzeba();
    }

    // Zmiana rodzaju lub państwa zajmującego przy zaznaczonym obszarze (narzędzie „Edytuj obiekt”)
    function zmianaZajecia() {
      if (narzedzie !== 'edycja' || !wybrany) return;
      const s = znajdz(wybrany.id);
      if (!s?.zajecie) return;
      const wladca = $('zajecie-wladca').value || s.zajecie.wladca;
      if (wladca === s.zajecie.panstwo) {
        alert('Państwo nie może zająć własnego terytorium.');
        wczytajZajecieDoUI(s.zajecie);
        return;
      }
      zapamietaj();
      const automatycznaNazwa = s.nazwa === nazwaZajecia(s.zajecie);
      ustawRodzajZajecia(s, $('zajecie-rodzaj').value, wladca);
      if (automatycznaNazwa) s.nazwa = nazwaZajecia(s.zajecie);
      wczytajStylDoUI(s.styl);
      narysujKsztalt(s);
      zapisz();
      odswiezPodkladJesliTrzeba();
      if (obiektWOknie?.id === s.id) otworzOkno(s);
    }
    if ($('zajecie-rodzaj')) {
      $('zajecie-rodzaj').addEventListener('change', zmianaZajecia);
      $('zajecie-wladca').addEventListener('change', zmianaZajecia);
    }

    // Gotowy obszar (aneksja, okupacja, państwo satelickie, kolonia…), ruch wojsk albo deportacja:
    // edycja na własnej kopii, która zastępuje oryginał na mapie (usunięcie kopii przywraca oryginał)
    const mozeBycKopiowany = s => s.staly && !zastapiony(s)
      && (s.typ === 'teren' ? Boolean(s.wiele?.length || s.pkt?.length >= 3) : s.pkt?.length >= 2);
    // Pola opisowe z pliku, które kopia przenosi ze sobą (okno obiektu pokazuje je tak samo jak w oryginale)
    const POLA_OPISOWE_KOPII = ['data', 'strona', 'zaleznyOd', 'status', 'liczba', 'rodzajDzialan', 'trasa', 'celStrategiczny', 'rezultat', 'szczegoly', 'zrodloInformacji', 'opisZDokumentu'];

    function edytujKopieGotowego(s, dx) {
      if (!confirm(`„${nazwaObiektu(s)}” to gotowy obiekt mapy. Utworzyć jego kopię do edycji? Kopia zastąpi go na mapie, a jej usunięcie przywróci oryginał.`)) return;
      zapamietaj();
      const zrodlo = s.zrodlo ?? {};
      const kopia = {
        id: noweId(), typ: s.typ, styl: { ...s.styl }, nazwa: s.nazwa, opis: zrodlo.opis ?? s.opis ?? '',
        zastepuje: s.id, rok: s.rok, rokDo: s.rokDo
      };
      if (s.typ === 'teren' && s.wiele?.length) { kopia.auto = true; kopia.wiele = JSON.parse(JSON.stringify(s.wiele)); }
      else kopia.pkt = JSON.parse(JSON.stringify(s.pkt));
      if (s.zajecie) kopia.zajecie = { ...s.zajecie };
      if (s.kontur) kopia.kontur = s.kontur;
      if (s.srodekFlagi) kopia.srodekFlagi = s.srodekFlagi;
      if (s.typ === 'strzalka' && zrodlo.rodzajRuchu) kopia.rodzajRuchu = zrodlo.rodzajRuchu;
      for (const p of POLA_OPISOWE_KOPII) if (zrodlo[p] != null) kopia[p] = JSON.parse(JSON.stringify(zrodlo[p]));
      if (s.panstwa?.length) kopia.panstwa = [...s.panstwa];
      stan.ksztalty.push(kopia);
      zapisz();
      przerysujObiekty();                  // oryginał znika z mapy, podkład się odświeża
      wybierz(kopia.id, dx);
    }

    // ---------- Znaczniki ----------
    // Znacznik z powiększonym polem klikalności: widoczne kółko (albo symbol) + większe, przezroczyste kółko nad nim.
    // symbol = klucz z wspolne/symbole.js (rysowany w kolorze wyglad.fillColor), rozmiar = mnożnik wielkości.
    // klasa = dodatkowa klasa CSS (np. 'obiekt-warstwy'), klasaDymka = dodatkowa klasa dymka (np. 'dymek-gosp')
    function dodajZnacznik(grupa, latlng, wyglad, { dymek, klik, popup, symbol = null, rozmiar = 1, klasa = '', klasaDymka = '' } = {}) {
      let kolko, powieksz, polowa;
      if (symbol) {
        const px = Math.round(rozmiarSymbolu() * rozmiar);
        polowa = px / 2;
        kolko = L.marker(latlng, {
          pane: 'punkty', interactive: false, keyboard: false,
          icon: L.divIcon({ className: `symbol-znacznika${klasa ? ` ${klasa}` : ''}`, iconSize: [px, px], html: svgSymbolu(symbol, wyglad.fillColor, px) })
        });
        powieksz = tak => kolko.getElement()?.classList.toggle('najechany', tak);
      } else {
        const promien = (wyglad.radius ?? 7) * rozmiar;
        polowa = promien;
        kolko = L.circleMarker(latlng, { pane: 'punkty', ...wyglad, radius: promien, interactive: false, ...(klasa ? { className: klasa } : {}) });
        powieksz = tak => kolko.setRadius(promien + (tak ? 2 : 0));
      }
      const pole = L.circleMarker(latlng, { pane: 'punkty', radius: Math.max(15, polowa + 4), stroke: false, fillColor: '#000', fillOpacity: 0, ...(klasa ? { className: klasa } : {}) });
      if (dymek) pole.bindTooltip(dymek, { direction: 'top', offset: [0, -Math.max(10, polowa + 2)], className: `dymek-obiektu${klasaDymka ? ` ${klasaDymka}` : ''}` });
      if (popup) pole.bindPopup(popup);
      if (klik) pole.on('click', klik);
      pole.on('mouseover', () => powieksz(true));
      pole.on('mouseout', () => powieksz(false));
      grupa.addLayer(kolko).addLayer(pole);
      return { kolko, pole };
    }

    // Znaczniki leżące bardzo blisko siebie (np. kilka w jednym mieście) są na ekranie rozsuwane,
    // żeby się nie zasłaniały; cienka linia z kropką prowadzi od znacznika do jego prawdziwego miejsca.
    // Dane obiektów się nie zmieniają – rozsunięcie liczone jest od nowa po każdej zmianie przybliżenia.
    const ODSTEP_ZNACZNIKOW = 22;        // najmniejsza odległość środków znaczników na ekranie (px)
    const ROZSUWANIE_OD_ZOOMU = 4;       // na widoku całego świata znaczników jest za dużo, by je rozsunąć
    const ODNOSNIK_OD_PX = 6;            // linia do prawdziwego miejsca dopiero przy wyraźnym przesunięciu
    let rozsuwane = [];                  // [{ ll, kopie: [{ dx, kolko, pole }] }]

    function rozsunZnaczniki() {
      grupaOdnosnikow.clearLayers();
      if (!rozsuwane.length) return;
      const z = map.getZoom();
      const prawdziwe = rozsuwane.map(r => map.project(r.ll, z));
      const poz = prawdziwe.map(p => p.clone());
      if (z >= ROZSUWANIE_OD_ZOOMU) {
        // Pary, które po rozsunięciu mogą się zetknąć (na ekranie niedaleko siebie)
        const pary = [];
        for (let i = 0; i < poz.length; i++) {
          for (let j = i + 1; j < poz.length; j++) {
            if (Math.abs(poz[i].x - poz[j].x) < 150 && Math.abs(poz[i].y - poz[j].y) < 150) pary.push([i, j]);
          }
        }
        // Odpychanie par znaczników, które na ekranie są bliżej niż ODSTEP_ZNACZNIKOW (wzajemny układ zostaje zachowany)
        for (let krok = 0; krok < 300; krok++) {
          let ruch = false;
          for (const [i, j] of pary) {
            let vx = poz[j].x - poz[i].x, vy = poz[j].y - poz[i].y;
            const d = Math.hypot(vx, vy);
            if (d >= ODSTEP_ZNACZNIKOW - 0.5) continue;
            if (d < 0.01) { const kat = (i * 7 + j) * 2.39996; vx = Math.cos(kat); vy = Math.sin(kat); }   // ten sam punkt
            else { vx /= d; vy /= d; }
            const pol = (ODSTEP_ZNACZNIKOW - d) / 2;
            poz[i].x -= vx * pol; poz[i].y -= vy * pol;
            poz[j].x += vx * pol; poz[j].y += vy * pol;
            ruch = true;
          }
          if (!ruch) break;
        }
      }
      const kropki = new Set();
      rozsuwane.forEach((r, i) => {
        const przes = poz[i].subtract(prawdziwe[i]);
        const dlugosc = Math.hypot(przes.x, przes.y);
        for (const k of r.kopie) {
          const ll = L.latLng(r.ll.lat, r.ll.lng + k.dx);
          const pokaz = dlugosc > 0.5 ? map.unproject(map.project(ll, z).add(przes), z) : ll;
          k.kolko.setLatLng(pokaz);
          k.pole.setLatLng(pokaz);
          if (dlugosc < ODNOSNIK_OD_PX) continue;
          grupaOdnosnikow.addLayer(L.polyline([ll, pokaz], { pane: 'odnosniki', color: '#fff', weight: 1, opacity: 0.55, interactive: false }));
          const klucz = `${ll.lat},${ll.lng}`;
          if (!kropki.has(klucz)) {
            kropki.add(klucz);
            grupaOdnosnikow.addLayer(L.circleMarker(ll, { pane: 'odnosniki', radius: 2, stroke: false, fillColor: '#fff', fillOpacity: 0.85, interactive: false }));
          }
        }
      });
    }
    // W widoku ogólnym pomijamy punkty gospodarcze, zachowując linie szlaków.
    const ukryjPunktyWarstw = () => map.getZoom() < (cfg.punktyWarstwOdZoomu ?? 0);
    let punktyWarstwUkryte = ukryjPunktyWarstw();
    map.on('zoomend', () => {
      if (punktyWarstwUkryte !== ukryjPunktyWarstw()) narysujPunkty();
      else rozsunZnaczniki();
    });

    function narysujPunkty() {
      grupaPunktow.clearLayers();
      warstwyPunktow.clear();
      rozsuwane = [];
      punktyWarstwUkryte = ukryjPunktyWarstw();
      for (const p of [...stan.punkty, ...gotoweZnaczniki]) {
        if ((punktyWarstwUkryte && p.warstwa) || !widoczny(p)) continue;
        const w = wygladZnacznika(p);
        const wyglad = { color: p.staly ? '#0c0f1f' : '#dfe3ff', weight: p.staly ? 2 : 1.5, fillColor: w.kolor, fillOpacity: 0.95 };
        const kopie = KOPIE.map(dx => ({
          dx,
          ...dodajZnacznik(grupaPunktow, [p.lat, p.lng + dx], wyglad, {
            dymek: p.warstwa ? dymekWarstwy(p) : esc(nazwaObiektu(p)),
            klasa: p.warstwa ? 'obiekt-warstwy' : '',
            klasaDymka: p.warstwa ? 'dymek-gosp' : '',
            symbol: w.symbol,
            rozmiar: w.rozmiar,
            klik: e => {
              if (![null, 'edycja', 'gumka', 'edycja-znacznika'].includes(narzedzie)) return;   // narzędzia rysowania mają pierwszeństwo
              L.DomEvent.stopPropagation(e);
              otworzOkno(p);
            }
          })
        }));
        rozsuwane.push({ ll: L.latLng(p.lat, p.lng), kopie });
        warstwyPunktow.set(p.id, kopie.flatMap(k => [k.kolko, k.pole]));
      }
      rozsunZnaczniki();
      ustawWyroznienie();
    }

    // Zmiana zestawu rysowanych kopii świata (tryb „widoczne”): nowa kopia pojawia się od razu po ruchu mapy,
    // a nadmiarowe są usuwane dopiero po chwili spokoju, żeby przesuwanie przez linię zmiany daty nie migało.
    let czasKopii = null;
    function przerysujKopie() {
      narysujPodklad();
      stan.ksztalty.forEach(narysujKsztalt);
      gotoweKsztalty.forEach(narysujKsztalt);
      narysujPunkty();
    }
    function sprawdzKopie() {
      if (TRYB_KOPII !== 'widoczne') return;
      clearTimeout(czasKopii);
      const potrzebne = potrzebneKopie();
      const brakuje = potrzebne.some(dx => !KOPIE.includes(dx));
      if (brakuje) {
        KOPIE = [...new Set([...KOPIE, ...potrzebne])].sort((a, b) => a - b);
        przerysujKopie();
        czasKopii = setTimeout(sprawdzKopie, 1500);        // potem sprawdzamy, czy coś można zdjąć
      } else if (potrzebne.length !== KOPIE.length) {
        czasKopii = setTimeout(() => { KOPIE = potrzebneKopie(); przerysujKopie(); }, 1500);
      }
    }
    map.on('moveend resize', sprawdzKopie);
    // W czasie ruchu (np. lotu kamery kroniki) nie przerysowujemy: granice trafiłyby w złe miejsce. „moveend” odlicza od nowa.
    map.on('zoomstart movestart', () => clearTimeout(czasKopii));

    // Dymki z punktów i warstw danych nie otwierają się w trakcie rysowania
    map.on('popupopen', () => {
      if ([...LINIE_RYSOWANE, 'prostokat', 'lasso'].includes(narzedzie)) map.closePopup();
    });

    // ---------- Kliknięcia w mapę ----------
    map.on('click', e => {
      if (LINIE_RYSOWANE.includes(narzedzie)) {
        if (!rys) { rys = { typ: narzedzie, pkt: [] }; pasekRysowania.hidden = false; }
        let lng;
        if (!rys.pkt.length) {
          lng = map.wrapLatLng(e.latlng).lng;
        } else {
          // kolejny punkt po tej samej stronie linii zmiany daty co poprzedni
          const poprzedni = rys.pkt.at(-1)[1];
          lng = poprzedni + ((((e.latlng.lng - poprzedni + 180) % 360) + 360) % 360 - 180);
        }
        rys.pkt.push([e.latlng.lat, lng]);
        odswiezPodglad();
      } else if (narzedzie === 'punkt') {
        const nazwa = prompt('Nazwa znacznika:')?.trim();
        if (!nazwa) return;
        const opis = prompt('Opis (może być pusty):') ?? '';
        const ll = map.wrapLatLng(e.latlng);
        const st = biezacyStyl();
        zapamietaj();
        const nowy = { id: noweId(), nazwa, opis, lat: ll.lat, lng: ll.lng, kolor: kolorZNasyceniem(st.kolor, st.nasycenie), ...znacznikRoku() };
        if (symbolZnany(symbolNowego)) nowy.symbol = symbolNowego;            // symbol i wielkość wybrane w zakładce „Znaczniki”
        const rozmiar = +($('rozmiar-nowego')?.value ?? 1);
        if (rozmiar > 0 && rozmiar !== 1) nowy.rozmiar = rozmiar;
        stan.punkty.push(nowy);
        narysujPunkty();
        zapisz();
      } else if (narzedzie === 'edycja') {
        wybierz(null);
      }
    });

    // ---------- Okno z opisem obiektu (pół ekranu) ----------
    const okno = el('div', { id: 'okno-obiektu', hidden: true, role: 'dialog', 'aria-modal': 'false' });
    document.body.append(okno);

    function granicePunktow(s) {
      if (s.lat != null) return L.latLngBounds([[s.lat, s.lng], [s.lat, s.lng]]);
      const pts = s.auto ? (s.wiele ?? []).flat(2) : (s.pkt ?? []);
      return pts.length ? L.latLngBounds(pts) : null;
    }
    // Przybliża mapę do obiektu, zostawiając miejsce na otwarte okno i panele
    function pokazNaMapie(s) {
      const b = granicePunktow(s);
      if (!b) return;
      const prawo = okno.hidden ? 340 : okno.offsetWidth + 40;
      map.flyToBounds(b, { paddingTopLeft: [300, 90], paddingBottomRight: [prawo, 60], maxZoom: s.lat != null ? 6 : 7, duration: 0.8 });
    }
    function zamknijOkno() {
      okno.hidden = true;
      okno.replaceChildren();
      obiektWOknie = null;
      ustawKrajWOknie(null);
      zakladkaKraju = null;
      ustawWyroznienie();
    }
    // Państwo otwarte w oknie informacji ma biały obrys (stylKraju); warstwa = kliknięta część państwa (do przybliżenia)
    function ustawKrajWOknie(k, warstwa = null) {
      const poprzedni = krajWOknie;
      krajWOknie = k;
      warstwaKrajuWOknie = k ? (warstwa ?? (poprzedni === k ? warstwaKrajuWOknie : null)) : null;
      if (poprzedni && poprzedni !== k) odswiezKraj(poprzedni);
      if (k) { odswiezKraj(k); krajNaWierzch(k); }
    }
    // Aktualna wersja własnego obiektu (po cofnięciu / ponowieniu obiekty w stanie są nowe)
    function aktualnyObiekt(s) {
      if (s.staly) return s;
      return stan.ksztalty.find(x => x.id === s.id) ?? stan.punkty.find(x => x.id === s.id) ?? null;
    }
    const akapity = tekst => tekst.split(/\n\s*\n/).map(a => `<p>${esc(a.trim()).replace(/\n/g, '<br>')}</p>`).join('');

    // Źródła opisu (pola opisZrodla i opisUwagi, np. punkty z kronik): zwykły tekst, a [tytuł](https://adres) staje się linkiem
    const zLinkami = t => String(t ?? '').split(/(\[[^\]]+\]\(https?:\/\/[^\s)]+\))/).map(c => {
      const m = c.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      return m ? `<a href="${esc(m[2])}" target="_blank" rel="noopener">${esc(m[1])}</a>` : esc(c);
    }).join('');

    // Druga karta okna gotowego ruchu wojsk: dane z pola "szczegoly" obiektu (instrukcja: wspolne/RUCHY-SZCZEGOLY.md).
    // [klucz w pliku, nazwa pokazywana, jednostka dopisywana do liczb]
    const SZCZEGOLY_RUCHU = [
      ['dowodztwo', 'Dowództwo'], ['podporzadkowanie', 'Podporządkowanie operacyjne'],
      ['stanOsobowy', 'Stan osobowy'],
      ['teren', 'Ukształtowanie terenu'], ['warunki', 'Warunki atmosferyczne'],
      ['przygotowanie', 'Poziom przygotowania operacyjnego']
    ];
    // Tekst, liczba albo lista (łączona przecinkami); puste = null
    function wartoscSzczegolu(w, jednostka) {
      if (Array.isArray(w)) w = w.map(x => String(x).trim()).filter(Boolean).join(', ');
      if (typeof w === 'number' && Number.isFinite(w)) return `${w.toLocaleString('pl-PL')}${jednostka ? ` ${jednostka}` : ''}`;
      w = String(w ?? '').trim();
      return w || null;
    }

    // Obrazy w oknie gotowego obiektu: pole "obrazy" obiektu (pierwszy = duże zdjęcie pod tytułem) i kart z pola "zakladki".
    // Wpis: { plik, tytul, podpis, autor, licencja, link } – plik względem strony mapy; kliknięcie powiększa.
    let obrazyOkna = [];                 // wszystkie obrazy otwartego okna (numer = data-nr miniatury)
    const listaObrazow = l => (Array.isArray(l) ? l : []).filter(o => o && typeof o === 'object' && String(o.plik ?? '').trim());
    function htmlObrazow(lista, klasa = '') {
      if (!lista.length) return '';
      return `<div class="oo-obrazy${klasa ? ` ${klasa}` : ''}">${lista.map(o => {
        const nr = obrazyOkna.push(o) - 1;
        return `<button type="button" class="oo-obraz" data-akcja="obraz" data-nr="${nr}" title="Powiększ">
          <img src="${esc(o.plik)}" alt="${esc(o.tytul ?? '')}" loading="lazy"><span>${esc(o.tytul ?? '')}</span></button>`;
      }).join('')}</div>`;
    }
    // przycisk = kliknięta miniatura; strzałki przechodzą po obrazach tej samej karty okna
    function powiekszObraz(przycisk) {
      const miniatury = [...(przycisk.closest('.oo-panel') ?? okno).querySelectorAll('.oo-obraz')];
      const lista = miniatury.map(b => obrazyOkna[+b.dataset.nr]).filter(Boolean);
      const start = miniatury.indexOf(przycisk);
      if (!lista[start]) return;
      const poprzedniFokus = document.activeElement;
      const tlo = document.createElement('div');
      tlo.className = 'modal-tlo obraz-tlo';
      let nr = start;
      const rysuj = () => {
        const o = lista[nr];
        const zrodlo = [o.autor, o.licencja].filter(Boolean).map(esc).join(' · ');
        tlo.innerHTML = `<figure class="obraz-duzy" role="dialog" aria-modal="true" aria-label="${esc(o.tytul ?? 'Obraz')}">
          <img src="${esc(o.plik)}" alt="${esc(o.tytul ?? '')}">
          <figcaption><b>${esc(o.tytul ?? '')}</b>${gdy(o.podpis, `<p>${esc(o.podpis)}</p>`)}
            <small>${zrodlo}${gdy(/^https:\/\//.test(o.link ?? ''), ` · <a href="${esc(o.link)}" target="_blank" rel="noopener">źródło obrazu</a>`)}${gdy(lista.length > 1, ` · ${nr + 1} z ${lista.length}`)}</small></figcaption>
          <button type="button" class="btn obraz-x" data-ruch="0" title="Zamknij (Esc)" aria-label="Zamknij">✕</button>
          ${gdy(lista.length > 1, `<button type="button" class="btn obraz-lewo" data-ruch="-1" title="Poprzedni (←)" aria-label="Poprzedni obraz">‹</button>
          <button type="button" class="btn obraz-prawo" data-ruch="1" title="Następny (→)" aria-label="Następny obraz">›</button>`)}</figure>`;
      };
      const przejdz = o => { nr = (nr + o + lista.length) % lista.length; rysuj(); tlo.querySelector(o < 0 ? '.obraz-lewo' : '.obraz-prawo')?.focus(); };
      const zamknij = () => { window.removeEventListener('keydown', klawisz, true); tlo.remove(); poprzedniFokus?.focus?.(); };
      // faza przechwytywania na window: Esc zamyka tylko powiększenie (okno obiektu zostaje), strzałki nie ruszają mapy
      const klawisz = e => {
        if (!['Escape', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Escape') zamknij();
        else if (lista.length > 1) przejdz(e.key === 'ArrowLeft' ? -1 : 1);
      };
      tlo.addEventListener('click', e => {
        const b = e.target.closest('[data-ruch]');
        if (b) { if (+b.dataset.ruch) przejdz(+b.dataset.ruch); else zamknij(); } else if (e.target === tlo) zamknij();
      });
      window.addEventListener('keydown', klawisz, true);
      rysuj();
      document.body.append(tlo);
      tlo.querySelector('.obraz-x').focus();
    }

    function otworzOkno(obiekt) {
      const s = aktualnyObiekt(obiekt);
      if (!s) { zamknijOkno(); return; }
      obiektWOknie = s;
      ustawKrajWOknie(null);
      ustawWyroznienie();
      const T = TYPY_OBIEKTOW[typObiektu(s)];
      const z = s.zrodlo ?? s;
      const kat = s.staly ? GOTOWE?.kategorie.find(k => k.id === s.kat) : null;
      const defWarstwy = s.warstwa ? WARSTWY_OBIEKTOW.get(s.warstwa) : null;
      const meta = [];
      if (z.data) meta.push(['Data', z.data]);
      else if (s.rok != null) meta.push(['Lata', s.rokDo != null && s.rokDo !== s.rok ? `${s.rok}–${s.rokDo}` : String(s.rok)]);
      if (z.zaleznyOd) meta.push(['Zależność', z.zaleznyOd + (z.status ? ` – ${z.status}` : '')]);
      else if (s.zajecie && RODZAJE_ZAJECIA[s.zajecie.rodzaj]) {
        meta.push(['Zależność', `${nazwaKraju(s.zajecie.wladca)} – ${RODZAJE_ZAJECIA[s.zajecie.rodzaj].opis}`]);
      }
      if (z.strona) meta.push([{ deportacja: 'Sprawca', ruch: 'Strona konfliktu' }[typObiektu(s)] ?? 'Strona', z.strona]);
      if (typObiektu(s) === 'ruch' && s.warstwa) {
        const rodzajRuchu = wygladRuchu(s).rodzaj;
        if (rodzajRuchu && !edytorOtwarty) meta.push(['Rodzaj', katalogRuchow()[rodzajRuchu].nazwa]);
      } else if (typObiektu(s) === 'ruch') {
        const rodzajRuchu = wygladRuchu(s).rodzaj;
        if (rodzajRuchu && !edytorOtwarty) meta.push(['Rodzaj ruchu', katalogRuchow()[rodzajRuchu].nazwa]);   // przy otwartym edytorze rodzaj pokazuje sekcja „Wygląd ruchu”
        if (z.rodzajDzialan) meta.push(['Rodzaj działań wojskowych', z.rodzajDzialan]);
        if (z.trasa) meta.push(['Trasa przemieszczania wojsk', z.trasa]);
        if (z.celStrategiczny) meta.push(['Cel strategiczny', z.celStrategiczny]);
        if (z.rezultat) meta.push(['Rezultat działań', z.rezultat]);
      }
      if (z.liczba) meta.push(['Liczba osób', z.liczba]);
      const opis = String(z.opis ?? '').trim();
      const dokument = z.opisZDokumentu;
      const opisDokumentu = String(dokument?.tekst ?? '').trim();
      const edycja = !s.staly && edytorOtwarty;
      // Gotowy ruch wojsk ma dwie karty: „Opis” (data, strona, rodzaj działań, trasa, cel, rezultat, opis) i „Szczegóły” (6 pól: dowodzenie, siły, teren, warunki, przygotowanie)
      const szczegoly = typObiektu(s) === 'ruch' && !s.warstwa && (s.staly || z.szczegoly)
        ?SZCZEGOLY_RUCHU.map(([k, nazwa, jedn]) => [nazwa, wartoscSzczegolu(z.szczegoly?.[k], jedn)]) : null;
      if (idZakladkiOkna !== s.id) { idZakladkiOkna = s.id; zakladkaOkna = 'opis'; }
      const naSzczegolach = Boolean(szczegoly) && zakladkaOkna === 'szczegoly';
      // Dodatkowe karty gotowego obiektu z pola "zakladki": [{ nazwa, dane: [[etykieta, wartość]], opis, zrodlo }] – format jak
      // w oknie państwa (wspolne/PANSTWA.md); pierwsza karta to zwykły „Opis” (np. lud na warstwie „Ludy”: Nazwa, Język, Historia…)
      const karty = !szczegoly && s.staly && Array.isArray(z.zakladki) ? z.zakladki
        .filter(k => k && typeof k === 'object' && String(k.nazwa ?? '').trim())
        .map((k, i) => ({
          klucz: `z${i}`, nazwa: String(k.nazwa).trim(), opis: String(k.opis ?? '').trim(), zrodlo: wartoscSzczegolu(k.zrodlo),
          dane: (Array.isArray(k.dane) ? k.dane : []).map(p => (Array.isArray(p) ? [String(p[0] ?? '').trim(), wartoscSzczegolu(p[1])] : []))
            .filter(([n, w]) => n && w),
          obrazy: listaObrazow(k.obrazy), linki: k.linki === true   // linki: true = [tytuł](https://adres) w opisie staje się linkiem
        })) : [];
      const obrazy = s.staly ? listaObrazow(z.obrazy) : [];
      obrazyOkna = [];
      const kartaWlasna = karty.find(k => k.klucz === zakladkaOkna) ? zakladkaOkna : 'opis';
      const naOpisie = !naSzczegolach && kartaWlasna === 'opis';

      okno.innerHTML = `
        <div class="oo-pasek">
          <span class="oo-typ"><span class="oo-ikona">${znaczekOkna(s)}</span>${defWarstwy
            ? `${esc(defWarstwy.ikona ?? '')} ${esc(defWarstwy.nazwa ?? '')} · ${esc(defWarstwy.grupa ?? 'Warstwa')}`
            : `${T.ikona} ${T.jeden} · ${esc(kat ? kat.nazwa : 'Moje obiekty')}`}</span>
          <button class="btn" data-akcja="zamknij" title="Zamknij (Esc)">✕</button>
        </div>
        <h2>${esc(nazwaObiektu(s))}</h2>
        ${gdy(szczegoly, `<div class="oo-karty" role="tablist">
          <button type="button" role="tab" class="oo-karta${naSzczegolach ? '' : ' aktywna'}" data-akcja="karta" data-karta="opis">Opis</button>
          <button type="button" role="tab" class="oo-karta${naSzczegolach ? ' aktywna' : ''}" data-akcja="karta" data-karta="szczegoly">Szczegóły</button>
        </div>`)}
        ${gdy(karty.length, `<div class="oo-karty oo-karty-kraju" role="tablist">
          <button type="button" role="tab" class="oo-karta${naOpisie ? ' aktywna' : ''}" data-akcja="karta" data-karta="opis">${esc(z.nazwaZakladki ?? 'Opis')}</button>
          ${karty.map(k => `<button type="button" role="tab" class="oo-karta${k.klucz === kartaWlasna ? ' aktywna' : ''}" data-akcja="karta" data-karta="${k.klucz}">${esc(k.nazwa)}</button>`).join('')}
        </div>`)}
        <div class="oo-panel" data-panel="opis"${naOpisie ? '' : ' hidden'}>
          ${gdy(meta.length, `<dl class="oo-meta">${meta.map(([n, w]) => `<dt>${esc(n)}</dt><dd>${esc(w)}</dd>`).join('')}</dl>`)}
          ${gdy(edytorOtwarty && s.lat != null, blokWygladu(s))}
          ${gdy(edytorOtwarty && s.typ === 'strzalka', blokWygladuRuchu(s))}
          ${gdy(s.warstwa && okresDanych(s), `<div class="dg dg-okno">${s.warstwa ? htmlDanychWarstwy(s) : ''}</div>`)}
          ${gdy(cfg.teczki && z.teczka, `<p><a class="oo-teczka" href="${esc(cfg.teczki ?? '')}?teczka=${encodeURIComponent(z.teczka ?? '')}">Otwórz teczkę</a></p>`)}
          ${htmlObrazow(obrazy.slice(0, 1), 'oo-obraz-glowny')}
          <div class="oo-opis">
            ${opis ? akapity(opis) : ''}
            ${opisDokumentu ? `${akapity(opisDokumentu)}<p><small>${esc(dokument.plik)}, s. ${esc(dokument.strona)}</small></p>` : ''}
            ${opis || opisDokumentu ? '' : `<p class="oo-brak">Brak opisu.${s.staly ? '' : ' Otwórz edytor, aby go dodać.'}</p>`}
          </div>
          ${gdy(s.staly && /^https?:\/\//.test(z.www?.adres ?? ''), `<p><a class="oo-teczka" href="${esc(z.www?.adres ?? '')}" target="_blank" rel="noopener">🔗 ${esc(z.www?.nazwa ?? 'Strona internetowa')}</a></p>`)}
          ${htmlObrazow(obrazy.slice(1))}
          ${gdy(z.opisZrodla || z.opisUwagi, `<details class="oo-zrodla"><summary>Źródła${z.opisUwagi ? ' i rozbieżności' : ''}</summary>
            ${gdy(z.opisZrodla, `<p>${zLinkami(z.opisZrodla)}</p>`)}
            ${gdy(z.opisUwagi, `<p><b>Rozbieżności:</b> ${zLinkami(z.opisUwagi)}</p>`)}</details>`)}
        </div>
        ${gdy(szczegoly, `<div class="oo-panel" data-panel="szczegoly"${naSzczegolach ? '' : ' hidden'}>
          <dl class="oo-meta oo-szczegoly">${(szczegoly ?? []).map(([n, w]) => `<dt>${esc(n)}</dt><dd${w ? '' : ' class="oo-brak"'}>${w ? esc(w) : '—'}</dd>`).join('')}</dl>
          ${gdy((szczegoly ?? []).every(([, w]) => !w), '<p class="oo-brak">Dla tego ruchu nie podano jeszcze szczegółów.</p>')}
        </div>`)}
        ${karty.map(k => `<div class="oo-panel" data-panel="${k.klucz}"${k.klucz === kartaWlasna ? '' : ' hidden'}>
          ${gdy(k.dane.length, `<dl class="oo-meta oo-kraj">${k.dane.map(([n, w]) => `<dt>${esc(n)}</dt><dd>${esc(w)}</dd>`).join('')}</dl>`)}
          ${gdy(k.opis, `<div class="oo-opis">${k.linki ? k.opis.split(/\n\s*\n/).map(a => `<p>${zLinkami(a.trim()).replace(/\n/g, '<br>')}</p>`).join('') : akapity(k.opis)}</div>`)}
          ${htmlObrazow(k.obrazy)}
          ${gdy(k.zrodlo, `<p class="oo-zrodlo">Źródła: ${esc(k.zrodlo)}</p>`)}
        </div>`).join('')}
        ${gdy(cfg.zestawy, blokZestawowOkna(s))}
        ${gdy(edycja, `
          <form class="oo-edycja" data-akcja="formularz">
            <b>Edycja obiektu</b>
            <label>Nazwa<input name="nazwa" maxlength="100"></label>
            <label>Opis (pusta linia rozdziela akapity)<textarea name="opis" rows="9"></textarea></label>
            ${gdy(cfg.lata, '<div class="oo-lata">Widoczny w latach <input type="number" name="od"> – <input type="number" name="do"></div>')}
            <div class="oo-akcje">
              <button class="btn aktywny" type="submit">Zapisz zmiany</button>
              <button class="btn niebezp" type="button" data-akcja="usun">Usuń obiekt</button>
            </div>
          </form>`)}`;
      okno.hidden = false;

      const form = okno.querySelector('form');
      if (!form) return;
      form.elements.nazwa.value = s.nazwa ?? '';
      form.elements.opis.value = s.opis ?? '';
      if (cfg.lata) {
        form.elements.od.value = s.rok ?? '';
        form.elements.do.value = s.rok != null ? (s.rokDo ?? s.rok) : '';
      }
    }

    // ---------- Okno z informacjami o państwie (cfg.panstwa) ----------
    // Kliknięcie państwa bez narzędzia otwiera to samo okno co obiekty. Treść pochodzi z pliku cfg.panstwa:
    // { panstwa: { "<kod państwa>": [{ od, do, nazwa, dane: [["Stolica", "Warszawa"], …], opis, zrodlo, zakladki }] } } – wpis
    // obowiązuje w latach od–do (bez nich: zawsze); pierwszy pasujący do roku mapy wygrywa. Pola dane / opis / zrodlo wpisu
    // to pierwszy widok („Ogólne”); zakladki: [{ nazwa, dane, opis, zrodlo }] to kolejne karty u góry okna.
    // zrodlo zaczynające się od @ wskazuje tekst z pola zrodla pliku (jeden opis źródeł dla wielu państw).
    // Instrukcja: wspolne/PANSTWA.md.
    function wpisPanstwa(k) {
      const lista = INFO_PANSTW?.[k] ?? INFO_PANSTW?.[String(k).split('|')[0]];
      if (!lista) return null;
      const rok = cfg.lata ? biezacyRok : null;
      return [lista].flat().find(w => w && typeof w === 'object'
        && (rok == null || ((w.od ?? -Infinity) <= rok && rok <= (w.do ?? Infinity)))) ?? null;
    }
    function otworzOknoKraju(k, warstwa = null) {
      if (!daneKraje[k]) { zamknijOkno(); return; }
      obiektWOknie = null;
      ustawWyroznienie();
      if (krajWOknie !== k) { zakladkaKraju = null; handelTowar = null; }   // nowe państwo zawsze otwiera się na pierwszym widoku
      ustawKrajWOknie(k, warstwa);
      const w = wpisPanstwa(k);
      // karty: pierwsza z pól samego wpisu, kolejne z pola zakladki; pusta karta dodatkowa jest pomijana
      const karta = (z, nazwa) => ({
        nazwa: String(nazwa ?? '').trim(),
        handel: z?.typ === 'handel' && Boolean(cfg.handel),   // zakładka „Handel”: treść z plików cfg.handel
        // wykres kołowy nad tabelką: { tytul, jednostka, czesci: [[nazwa, liczba]], reszta } (wspolne/PANSTWA.md)
        wykres: Array.isArray(z?.wykres?.czesci) && z.wykres.czesci.some(c => Array.isArray(c) && c[1] > 0)
          ? { ...z.wykres, czesci: z.wykres.czesci.filter(c => Array.isArray(c) && Number.isFinite(+c[1])).map(c => [String(c[0]), +c[1]]) } : null,
        dane: (Array.isArray(z?.dane) ? z.dane : [])
          .map(p => (Array.isArray(p) ? [String(p[0] ?? '').trim(), wartoscSzczegolu(p[1])] : []))
          .filter(([etykieta, wartosc]) => etykieta && wartosc),
        opis: String(z?.opis ?? '').trim(),
        zrodlo: wartoscSzczegolu(typeof z?.zrodlo === 'string' && z.zrodlo.startsWith('@') ? ZRODLA_PANSTW[z.zrodlo.slice(1)] : z?.zrodlo)
      });
      // rok bez wpisu państwa (np. przed 2000 na mapie gospodarczej): przy cfg.handel sama zakładka „Handel”
      const dodatkowe = (Array.isArray(w?.zakladki) ? w.zakladki : !w && cfg.handel ? [{ nazwa: 'Handel', typ: 'handel' }] : [])
        .filter(z => z && typeof z === 'object').map(z => karta(z, z.nazwa))
        .filter(z => z.nazwa && (z.dane.length || z.opis || z.handel || z.wykres));
      const karty = [karta(w, dodatkowe.length ? (w?.nazwaZakladki ?? 'Ogólne') : ''), ...dodatkowe];
      const aktywna = Math.max(0, karty.findIndex(z => z.nazwa === zakladkaKraju));
      const panel = (z, i) => `
        <div class="oo-panel" data-panel="kraj-${i}"${karty.length > 1 ? ' role="tabpanel"' : ''}${i === aktywna ? '' : ' hidden'}>
          ${z.wykres ? wykresZakladki(z.wykres) : ''}
          ${gdy(z.dane.length, `<dl class="oo-meta oo-kraj">${z.dane.map(([n, wartosc]) => `<dt>${esc(n)}</dt><dd>${esc(wartosc)}</dd>`).join('')}</dl>`)}
          ${z.handel ? `<div class="handel">${trescHandlu(k)}</div>` : ''}
          <div class="oo-opis">
            ${z.opis ? akapity(z.opis) : ''}
            ${z.opis || z.dane.length || z.handel || z.wykres ? '' : '<p class="oo-brak">Brak informacji o tym państwie.</p>'}
          </div>
          ${gdy(z.zrodlo, `<p class="oo-zrodlo">Źródła: ${esc(z.zrodlo)}</p>`)}
        </div>`;
      okno.innerHTML = `
        <div class="oo-pasek">
          <span class="oo-typ">🏳 Państwo${cfg.lata && biezacyRok != null ? ` · ${biezacyRok} r.` : ''}</span>
          <button class="btn" data-akcja="zamknij" title="Zamknij (Esc)">✕</button>
        </div>
        <h2>${esc(String(w?.nazwa ?? '').trim() || nazwaKraju(k))}</h2>
        ${gdy(karty.length > 1, `<div class="oo-karty oo-karty-kraju" role="tablist">${karty.map((z, i) => `
          <button type="button" role="tab" aria-selected="${i === aktywna}" class="oo-karta${i === aktywna ? ' aktywna' : ''}" data-akcja="karta" data-karta="kraj-${i}">${esc(z.nazwa)}</button>`).join('')}
        </div>`)}
        ${karty.map(panel).join('')}
        <div class="oo-akcje"><button class="btn" type="button" data-akcja="przybliz-kraj" title="Przybliż mapę do tego państwa">🔍 Przybliż do państwa</button></div>`;
      okno.hidden = false;
    }
    // Przybliżenie z okna państwa: do klikniętej części, a gdy podkład narysowano od nowa (np. po zmianie roku) –
    // do głównej części państwa na kopii świata najbliższej środkowi widoku
    function przyblizDoKrajuZOkna() {
      if (!krajWOknie) return;
      let warstwa = warstwaKrajuWOknie && map.hasLayer(warstwaKrajuWOknie) ? warstwaKrajuWOknie : null;
      if (!warstwa) {
        const srodek = map.getCenter().lng;
        const odleglosc = l => Math.abs(l.getBounds().getCenter().lng - srodek) + (l.feature?.properties?.dodatkowy ? 1000 : 0);
        warstwa = [...(warstwyKrajow[krajWOknie] ?? [])].sort((a, b) => odleglosc(a) - odleglosc(b))[0];
      }
      if (!warstwa) return;
      if (waskiEkran()) zamknijOkno();        // na telefonie okno zasłania całą mapę
      przyblizDoKraju(warstwa, true);
    }

    // ---------- Zakładka „Handel” okna państwa (zakładka z typ: 'handel', pliki z folderu cfg.handel) ----------
    // indeks.json: { lata: [...], kody: { "<rok>": { "<kod mapy>": "ISO3" } } } (generuje handel-indeks.js);
    // handel-<rok>.json: { kraje: { ISO3: { eksport|import: { suma, dobra: [{ kod, wartosc, partnerzy: [[ISO3, w]], pozostali }] } } },
    // nazwyKrajow, towary }. Indeks i pliki roczne są pobierane przy pierwszym użyciu i zostają w pamięci.
    const handelWczytywane = new Set();      // klucze ('indeks' albo rok), których pobieranie już ruszyło
    const handelGotowe = new Map();          // klucz -> wczytany plik (null po błędzie – wtedy „brak danych”)
    function wczytajHandel(klucz, adres) {
      if (handelWczytywane.has(klucz)) return;
      handelWczytywane.add(klucz);
      // indeks zawsze świeży (mały, a po dodaniu roku zmienia się pod tym samym adresem); pliki roczne mogą być z pamięci przeglądarki
      pobierzJson(cfg.handel + adres + (klucz === 'indeks' ? `?t=${Date.now()}` : ''))
        .then(d => { handelGotowe.set(klucz, d); }, e => { handelGotowe.set(klucz, null); console.warn(`Nie wczytano danych handlu ${adres}:`, e.message); })
        .then(odswiezHandel);
    }
    // kwoty po polsku: 13,1 mld USD / 901 mln USD
    function kwotaUSD(v) {
      const f = (x, c) => x.toLocaleString('pl-PL', { minimumFractionDigits: c, maximumFractionDigits: c });
      if (v >= 1e12) return `${f(v / 1e12, 2)} bln USD`;
      if (v >= 1e9) return `${f(v / 1e9, 1)} mld USD`;
      if (v >= 1e6) return `${f(v / 1e6, v >= 1e7 ? 0 : 1)} mln USD`;
      if (v >= 1e3) return `${f(v / 1e3, 0)} tys. USD`;
      return `${f(v, 0)} USD`;
    }
    const udzialProc = (v, suma) => (!suma ? '—' : v > 0 && v / suma < 0.005 ? '<1%' : `${Math.round(v / suma * 100)}%`);
    // Wykres kołowy (pierścień) w SVG: czesci = [{ nazwa, wartosc, kolor, opis, akcja: { akcja, kod } }]; wycinki z 2-px przerwą
    // w kolorze panelu, dymek z opisem (title), opcjonalny podpis w środku. Kolory: paleta kategorii sprawdzona na ciemnym
    // tle okna (#0c0f1f), najwyżej 7 barw – dalsze części idą do szarej „reszty”.
    const KOLORY_WYKRESU = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef'];
    const KOLOR_RESZTY = '#4b5274';
    function wykresKolowy(czesci, srodek = '') {
      const R = 70, r = 42, C = 80;
      const suma = czesci.reduce((a, c) => a + Math.max(0, c.wartosc), 0);
      if (!(suma > 0)) return '';
      const punkt = (kat, promien) => [(C + promien * Math.sin(kat)).toFixed(2), (C - promien * Math.cos(kat)).toFixed(2)];
      let kat = 0;
      const wycinki = czesci.filter(c => c.wartosc > 0).map(c => {
        const ulamek = c.wartosc / suma, k0 = kat, k1 = kat + ulamek * 2 * Math.PI;
        kat = k1;
        const akcja = c.akcja ? ` data-akcja="${c.akcja.akcja}" data-kod="${esc(c.akcja.kod)}"` : '';
        const dymek = `<title>${esc(c.opis ?? c.nazwa)}</title>`;
        if (ulamek > 0.9999) {
          return `<circle class="wk-wycinek"${akcja} cx="${C}" cy="${C}" r="${(R + r) / 2}" fill="none" style="stroke:${c.kolor}">${dymek}</circle>`;
        }
        const duzy = k1 - k0 > Math.PI ? 1 : 0;
        const [x0, y0] = punkt(k0, R), [x1, y1] = punkt(k1, R), [x2, y2] = punkt(k1, r), [x3, y3] = punkt(k0, r);
        return `<path class="wk-wycinek"${akcja} fill="${c.kolor}" d="M${x0} ${y0}A${R} ${R} 0 ${duzy} 1 ${x1} ${y1}L${x2} ${y2}A${r} ${r} 0 ${duzy} 0 ${x3} ${y3}Z">${dymek}</path>`;
      }).join('');
      const podpis = srodek ? `<text class="wk-srodek" x="${C}" y="${C + 4}" text-anchor="middle">${esc(srodek)}</text>` : '';
      return `<svg class="wk-kolo" viewBox="0 0 160 160" role="img" aria-label="Wykres kołowy">${wycinki}${podpis}</svg>`;
    }
    // Wykres z pola wykres zakładki: { tytul, jednostka: '%', czesci: [[nazwa, liczba]], reszta } – dla „%” brakująca do 100
    // część dostaje nazwę z pola reszta; legenda podaje wartości z pliku (bez przeliczania)
    function wykresZakladki(w) {
      const czesci = w.czesci.map(([nazwa, wartosc], i) => ({ nazwa, wartosc, kolor: KOLORY_WYKRESU[i] ?? KOLOR_RESZTY }));
      const suma = czesci.reduce((a, c) => a + c.wartosc, 0);
      if (w.jednostka === '%' && w.reszta && suma < 99.95) czesci.push({ nazwa: w.reszta, wartosc: 100 - suma, kolor: KOLOR_RESZTY, reszta: true });
      const jedn = w.jednostka === '%' ? '%' : w.jednostka ? ` ${w.jednostka}` : '';
      const liczba = v => `${v.toLocaleString('pl-PL', { maximumFractionDigits: 1 })}${jedn}`;
      czesci.forEach(c => { c.opis = `${c.nazwa}: ${liczba(c.wartosc)}`; });
      const legenda = czesci.map(c => `
        <li${c.reszta ? ' class="wk-reszta"' : ''}><i style="background:${c.kolor}"></i><span>${esc(c.nazwa)}</span><b>${esc(liczba(c.wartosc))}</b></li>`).join('');
      return `<div class="wk">
        ${gdy(w.tytul, `<div class="wk-tytul">${esc(w.tytul)}</div>`)}
        <div class="wk-uklad">${wykresKolowy(czesci)}<ul class="wk-legenda">${legenda}</ul></div>
      </div>`;
    }
    function trescHandlu(k) {
      const brak = tekst => `<p class="oo-brak handel-brak">${esc(tekst)}</p>`;
      if (!handelGotowe.has('indeks')) { wczytajHandel('indeks', 'indeks.json'); return brak('Wczytywanie danych handlu…'); }
      const indeks = handelGotowe.get('indeks');
      const lata = (indeks?.lata ?? []).map(Number).sort((a, b) => a - b);
      if (!lata.length) return brak('brak danych');
      const ostatni = lata[lata.length - 1];
      const rok = biezacyRok ?? ostatni;
      // rok po ostatnim pliku → ostatni dostępny (z ostrzeżeniem niżej); rok bez pliku (przed pierwszym albo w luce) → brak danych
      const rokDanych = rok > ostatni ? ostatni : lata.includes(rok) ? rok : null;
      if (rokDanych == null) return brak('brak danych');
      const iso = indeks.kody?.[rokDanych]?.[String(k).split('|')[0]];
      if (!iso) return brak('brak danych');
      if (!handelGotowe.has(rokDanych)) { wczytajHandel(rokDanych, `handel-${rokDanych}.json`); return brak('Wczytywanie danych handlu…'); }
      const plik = handelGotowe.get(rokDanych);
      const kierunek = plik?.kraje?.[iso]?.[handelKierunek];
      const przelacznik = `<div class="handel-przelacznik" role="group">${[['eksport', 'Eksport'], ['import', 'Import']].map(([w, n]) => `
        <button type="button" class="btn${w === handelKierunek ? ' aktywny' : ''}" data-akcja="handel-kierunek" data-kierunek="${w}" aria-pressed="${w === handelKierunek}">${n}</button>`).join('')}</div>`;
      // dane starsze niż rok na osi: wyraźne ostrzeżenie, żeby nie brać ich za stan bieżący
      const ostrzezenie = gdy(rokDanych !== rok, `<div class="handel-ostrzezenie" role="note">⚠ <b>Dane z ${rokDanych} r., nie z ${rok} r.</b>
        Najnowszy rok w Atlasie Harvardu to ${rokDanych} – kierunki i wartości handlu mogą nie oddawać sytuacji z ${rok} r.</div>`);
      if (!kierunek || !kierunek.dobra?.length) return przelacznik + ostrzezenie + brak('brak danych');
      const eksport = handelKierunek === 'eksport';
      // klasyfikacja towarów (pole klasyfikacja pliku; pliki od 1995 bez pola są w HS); przy roku sąsiadującym
      // z inną klasyfikacją (1994/1995) krótka uwaga, że listy towarów nie są wprost porównywalne
      const klasyfikacjaRoku = r => (r === rokDanych ? plik.klasyfikacja : indeks.klasyfikacje?.[r]) ?? (r >= 1995 ? 'HS' : '');
      const klasyfikacja = klasyfikacjaRoku(rokDanych);
      const poz = lata.indexOf(rokDanych);
      const [przed, po] = [lata[poz - 1], lata[poz + 1]];
      const granica = przed != null && klasyfikacjaRoku(przed) !== klasyfikacja ? [przed, rokDanych]
        : po != null && klasyfikacjaRoku(po) !== klasyfikacja ? [rokDanych, po] : null;
      const uwagaKlasyfikacji = granica && klasyfikacjaRoku(granica[0]) && klasyfikacjaRoku(granica[1])
        ? `<div class="handel-podpis handel-klasyfikacja" role="note">ℹ Lista towarów przed ${granica[1]} r. jest w klasyfikacji ${esc(klasyfikacjaRoku(granica[0]))},
          od ${granica[1]} r. w ${esc(klasyfikacjaRoku(granica[1]))} – kategorie nie są wprost porównywalne.</div>` : '';
      const nazwaKrajuH = i => plik.nazwyKrajow?.[i] ?? i;
      const nazwaTowaru = g => plik.towary?.[g.kod] ?? `towar ${g.kod}`;
      const N = KOLORY_WYKRESU.length;
      const dobra = kierunek.dobra.slice(0, 10);
      // towary: 7 największych w kolorach, reszta (8.–10. i wszystkie dalsze) w szarym wycinku „pozostałe towary”
      const resztaTowarow = Math.max(0, kierunek.suma - dobra.slice(0, N).reduce((a, g) => a + g.wartosc, 0));
      const opisCzesci = (nazwa, v, suma) => `${nazwa}: ${kwotaUSD(v)} (${udzialProc(v, suma)})`;
      const kolo = wykresKolowy([
        ...dobra.slice(0, N).map((g, i) => ({ wartosc: g.wartosc, kolor: KOLORY_WYKRESU[i],
          opis: opisCzesci(nazwaTowaru(g), g.wartosc, kierunek.suma), akcja: { akcja: 'handel-towar', kod: g.kod } })),
        { wartosc: resztaTowarow, kolor: KOLOR_RESZTY, opis: opisCzesci('pozostałe towary', resztaTowarow, kierunek.suma) }
      ], eksport ? 'eksport' : 'import');
      const towary = dobra.map((g, i) => {
        const otwarty = g.kod === handelTowar;
        const partnerzy = (g.partnerzy ?? []).slice(0, 10);
        const wiersz = (nazwa, v, kolor, pozostale = false) => `
          <li class="handel-partner${pozostale ? ' handel-pozostale' : ''}">
            <i style="background:${kolor}"></i>
            <span class="handel-kraj">${esc(nazwa)}</span>
            <span class="handel-kwota">${kwotaUSD(v)}</span>
            <span class="handel-udzial">${esc(udzialProc(v, g.wartosc))}</span>
          </li>`;
        let rozwiniecie = '';
        if (otwarty) {
          // partnerzy: 7 największych w kolorach, 8.–10. i „pozostali” razem w szarym wycinku
          const resztaKrajow = partnerzy.slice(N).reduce((a, p) => a + p[1], 0) + Math.max(0, g.pozostali ?? 0);
          const koloPartnerow = wykresKolowy([
            ...partnerzy.slice(0, N).map(([p, v], j) => ({ wartosc: v, kolor: KOLORY_WYKRESU[j], opis: opisCzesci(nazwaKrajuH(p), v, g.wartosc) })),
            { wartosc: resztaKrajow, kolor: KOLOR_RESZTY, opis: opisCzesci('pozostałe kraje', resztaKrajow, g.wartosc) }
          ]);
          rozwiniecie = `<div class="handel-partnerzy">
            <div class="handel-podpis">${eksport ? 'Eksport tego towaru — dokąd' : 'Import tego towaru — skąd'} (${partnerzy.length} ${eksport ? 'największych odbiorców' : 'największych dostawców'})</div>
            <div class="wk-uklad">${koloPartnerow}
              <ul class="handel-partnerzy-lista">
                ${partnerzy.map(([p, v], j) => wiersz(nazwaKrajuH(p), v, KOLORY_WYKRESU[j] ?? KOLOR_RESZTY)).join('')}
                ${gdy(g.pozostali > 0, wiersz('pozostałe kraje', g.pozostali, KOLOR_RESZTY, true))}
              </ul>
            </div>
          </div>`;
        }
        return `
          <div class="handel-towar${otwarty ? ' otwarty' : ''}">
            <button type="button" class="handel-towar-przycisk" data-akcja="handel-towar" data-kod="${esc(g.kod)}" aria-expanded="${otwarty}"${i >= N ? ' title="Na wykresie w części „pozostałe towary”"' : ''}>
              <i class="handel-znak" style="background:${KOLORY_WYKRESU[i] ?? KOLOR_RESZTY}"></i>
              <span class="handel-nazwa">${esc(nazwaTowaru(g))} <small>· ${esc(g.kod)}</small></span>
              <b class="handel-wartosc">${kwotaUSD(g.wartosc)}</b>
              <span class="handel-udzial">${esc(udzialProc(g.wartosc, kierunek.suma))}</span>
              <span class="handel-strzalka" aria-hidden="true">${otwarty ? '⌄' : '›'}</span>
            </button>
            ${rozwiniecie}
          </div>`;
      }).join('');
      return `${przelacznik}${ostrzezenie}
        <div class="wk-uklad handel-gora">${kolo}
          <div class="handel-podsumowanie">
            <div class="handel-ogolem">Ogółem: <b>${kwotaUSD(kierunek.suma)}</b> <span class="handel-rok">${rokDanych}${klasyfikacja ? ` · ${esc(klasyfikacja)}` : ''}</span></div>
            <div class="handel-reszta-opis"><i style="background:${KOLOR_RESZTY}"></i>pozostałe towary: ${kwotaUSD(resztaTowarow)} (${esc(udzialProc(resztaTowarow, kierunek.suma))})</div>
            <div class="handel-reszta-opis">kolory wycinków = znaczniki na liście niżej</div>
          </div>
        </div>
        ${uwagaKlasyfikacji}
        <div class="handel-podpis">Główne towary (${esc(klasyfikacja || 'HS')}, 4 cyfry) – kliknij towar albo wycinek, żeby zobaczyć ${eksport ? 'odbiorców' : 'dostawców'}:</div>
        <div class="handel-lista">${towary}</div>`;
    }
    function odswiezHandel() {
      const pojemnik = krajWOknie && okno.querySelector('.handel');
      if (pojemnik) pojemnik.innerHTML = trescHandlu(krajWOknie);
    }

    if (cfg.panstwa) {
      // bez pliku (albo z pustym) okno też działa – pokazuje nazwę państwa i „Brak informacji”
      pobierzJson(cfg.panstwa).then(d => {
        INFO_PANSTW = d?.panstwa && typeof d.panstwa === 'object' ? d.panstwa : {};
        ZRODLA_PANSTW = d?.zrodla && typeof d.zrodla === 'object' ? d.zrodla : {};
        if (krajWOknie) otworzOknoKraju(krajWOknie);
      }).catch(e => console.warn(`Nie wczytano informacji o państwach ${cfg.panstwa}:`, e.message));
    }

    function zapiszObiektZOkna(form) {
      const o = obiektWOknie && aktualnyObiekt(obiektWOknie);
      if (!o) { zamknijOkno(); return; }
      zapamietaj();
      const nazwa = form.elements.nazwa.value.trim();
      if (nazwa) o.nazwa = nazwa;
      else if (o.lat == null) delete o.nazwa;          // znacznik musi mieć nazwę
      o.opis = form.elements.opis.value.trim();
      if (cfg.lata) {
        const od = parseInt(form.elements.od.value, 10);
        const doRoku = parseInt(form.elements.do.value, 10);
        if (Number.isNaN(od)) {
          delete o.rok;
          delete o.rokDo;
        } else {
          o.rok = Math.max(cfg.lata.od, Math.min(cfg.lata.do, od));
          o.rokDo = Number.isNaN(doRoku) ? o.rok : Math.max(o.rok, Math.min(cfg.lata.do, doRoku));
        }
      }
      zapisz();
      przerysujObiekty();
      if (widoczny(o)) otworzOkno(o);
      else zamknijOkno();
    }

    function usunObiektZOkna() {
      const o = obiektWOknie && aktualnyObiekt(obiektWOknie);
      if (!o || !confirm(`Usunąć obiekt „${nazwaObiektu(o)}”?`)) return;
      if (o.lat != null) {
        zapamietaj();
        stan.punkty = stan.punkty.filter(x => x.id !== o.id);
        oczyscZestawy();
        narysujPunkty();
        zapisz();
      } else {
        usunKsztalt(o.id);
      }
      zamknijOkno();
    }

    // ---------- Wygląd znacznika (sekcja okna znacznika przy otwartym edytorze) ----------
    // Symbol, kolor i wielkość zmieniają się od razu (Ctrl+Z cofa). Własny znacznik zapisuje je w sobie
    // (pola symbol, kolor, rozmiar); gotowy znacznik z pliku – w stan.wyglad, czyli tylko w tej przeglądarce,
    // a sekcja podpowiada, co dopisać w pliku danych, żeby zmiana była na stałe (instrukcja: wspolne/SYMBOLE.md).
    const znaczekOkna = s => ikonaObiektu(s, 16) ?? `<i class="oo-kolor" style="background:${esc(kolorObiektu(s))}"></i>`;

    function blokWygladu(s) {
      const w = wygladZnacznika(s);
      const rozmiary = [...ROZMIARY_ZNACZNIKOW];
      if (!rozmiary.some(([r]) => r === w.rozmiar)) rozmiary.push([w.rozmiar, `Własny (${w.rozmiar})`]);
      return `
        <section class="oo-wyglad">
          <b>Wygląd znacznika</b>
          <div class="sz-wybor" style="color:${esc(w.kolor)}">${siatkaSymboli(w.symbol, 26)}</div>
          <div class="oo-wyglad-wiersz">
            <label>Kolor<input type="color" data-wyglad="kolor" value="${kolorNaHex(w.kolor)}"></label>
            <label>Wielkość<select data-wyglad="rozmiar">${rozmiary.map(([r, n]) => `<option value="${r}"${r === w.rozmiar ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
          </div>
          <div class="oo-wyglad-stan">${stanWygladu(s)}</div>
        </section>`;
    }

    // Pod wyborem wyglądu: skąd jest znacznik, a przy zmienionym gotowym – co i gdzie poprawić w pliku
    function stanWygladu(s) {
      const co = s.lat != null ? 'znacznik' : 'ruch';
      if (!s.staly) return `<p class="podpowiedz-mala">Własny ${co} – wygląd zapisuje się razem z nim (w tej przeglądarce i w eksporcie danych).</p>`;
      const info = `<p class="podpowiedz-mala">Gotowy ${co} z pliku – zmiana wyglądu zapisuje się tylko w tej przeglądarce (eksport danych: „Wygląd gotowych znaczników i ruchów”).</p>`;
      const zm = stan.wyglad[s.id];
      if (!zm) return info;
      const { dopisz, usun } = zmianyDoPliku(zm);
      const plik = s.plik ? `pliku <code>${esc(s.plik)}</code>` : 'pliku z obiektami tego roku';
      return `${info}
        <div class="oo-plik">
          <div>Na stałe (u wszystkich): w ${plik} znajdź obiekt <code>"id": ${esc(JSON.stringify(s.zrodlo?.id ?? s.id))}</code>${dopisz.length ? ' i dopisz w nim (pole, które już jest, popraw):' : '.'}</div>
          ${gdy(dopisz.length, `<pre>${esc(dopisz.join('\n'))}</pre>`)}
          ${gdy(usun.length, `<div>Usuń z niego ${usun.map(p => `<code>"${p}"</code>`).join(' i ')} – wtedy wróci wygląd domyślny.</div>`)}
          <div class="oo-akcje">
            ${gdy(dopisz.length, '<button class="btn" type="button" data-akcja="wyglad-kopiuj">⧉ Kopiuj tekst do pliku</button>')}
            <button class="btn" type="button" data-akcja="wyglad-z-pliku" title="Usuń zmianę z tej przeglądarki">↺ Wygląd z pliku</button>
          </div>
        </div>`;
    }
    // Linie do dopisania w pliku danych i pola do usunięcia (powrót do wyglądu domyślnego)
    function zmianyDoPliku(zm) {
      const dopisz = [], usun = [];
      if ('symbol' in zm) { if (zm.symbol) dopisz.push(`"symbol": ${JSON.stringify(zm.symbol)},`); else usun.push('symbol'); }
      if ('kolor' in zm) dopisz.push(`"kolor": ${JSON.stringify(zm.kolor)},`);
      if ('rozmiar' in zm) { if (zm.rozmiar !== 1) dopisz.push(`"rozmiar": ${zm.rozmiar},`); else usun.push('rozmiar'); }
      if ('rodzajRuchu' in zm) { if (zm.rodzajRuchu) dopisz.push(`"rodzajRuchu": ${JSON.stringify(zm.rodzajRuchu)},`); else usun.push('rodzajRuchu'); }
      if ('grubosc' in zm) dopisz.push(`"grubosc": ${zm.grubosc},`);
      return { dopisz, usun };
    }

    // ---------- Wygląd ruchu wojsk (sekcja okna ruchu przy otwartym edytorze) ----------
    // Rodzaj (siatka z miniaturami), kolor i grubość zmieniają się od razu (Ctrl+Z cofa). Własny ruch zapisuje je w sobie
    // (rodzajRuchu, styl.kolor, styl.grubosc); gotowy ruch z pliku – w stan.wyglad (tylko ta przeglądarka),
    // a sekcja podpowiada, co dopisać w pliku danych (instrukcja: wspolne/RUCHY.md). Trasę zmienia „Edytuj obiekt”.
    const GRUBOSCI_RUCHU = [1, 2, 3, 4, 5, 6, 8, 10];
    function blokWygladuRuchu(s) {
      const w = wygladRuchu(s);
      const grubosci = GRUBOSCI_RUCHU.includes(w.grubosc) ? GRUBOSCI_RUCHU : [...GRUBOSCI_RUCHU, w.grubosc].sort((a, b) => a - b);
      const opis = w.rodzaj ? `${katalogRuchow()[w.rodzaj].nazwa} – ${katalogRuchow()[w.rodzaj].opis ?? ''}` : 'Zwykła strzałka: linia ciągła z pełnym grotem.';
      return `
        <section class="oo-wyglad oo-wyglad-r">
          <b>Wygląd ruchu wojsk</b>
          <div class="rz-wybor" style="color:${esc(w.kolor)}">${siatkaRuchow(w.rodzaj)}</div>
          <p class="podpowiedz-mala oo-rodzaj-opis">${esc(opis)}</p>
          <div class="oo-wyglad-wiersz">
            <label>Kolor<input type="color" data-wyglad-ruchu="kolor" value="${kolorNaHex(w.kolor)}"></label>
            <label>Grubość linii<select data-wyglad-ruchu="grubosc">${grubosci.map(g => `<option value="${g}"${g === w.grubosc ? ' selected' : ''}>${g}</option>`).join('')}</select></label>
          </div>
          <div class="oo-wyglad-stan">${stanWygladu(s)}</div>
        </section>`;
    }
    // Zmiana wyglądu ruchu (zmiana: { rodzajRuchu, kolor, grubosc }; rodzajRuchu '' = zwykła strzałka).
    // ciagla = przeciąganie w wyborze koloru (jeden krok cofania).
    function zmienWygladRuchu(o, zmiana, ciagla = false) {
      if (!o || o.typ !== 'strzalka') return null;
      if (!wygladZapamietany) { zapamietaj(); wygladZapamietany = ciagla; }
      if (o.staly) {
        // w stan.wyglad zostaje tylko to, co różni się od pliku
        const zm = { ...stan.wyglad[o.id], ...zmiana };
        const zr = o.zrodlo ?? {};
        const zPliku = { rodzajRuchu: zr.rodzajRuchu || '', kolor: zr.kolor || o.styl.kolor, grubosc: zr.grubosc || o.styl.grubosc };
        for (const k of Object.keys(zm)) if (String(zm[k] ?? '').toLowerCase() === String(zPliku[k] ?? '').toLowerCase()) delete zm[k];
        if (Object.keys(zm).length) stan.wyglad[o.id] = zm;
        else delete stan.wyglad[o.id];
      } else {
        if ('rodzajRuchu' in zmiana) { if (zmiana.rodzajRuchu) o.rodzajRuchu = zmiana.rodzajRuchu; else delete o.rodzajRuchu; }
        if ('kolor' in zmiana) o.styl.kolor = zmiana.kolor;
        if ('grubosc' in zmiana) o.styl.grubosc = zmiana.grubosc;
        if (wybrany?.id === o.id) wczytajStylDoUI(o.styl);
      }
      zapisz();
      narysujKsztalt(o);
      return o;
    }
    // calosc = false: tylko kolor miniatur i informacja o pliku (pole koloru zostaje, można dalej przeciągać)
    function odswiezWygladRuchuOkna(o, calosc = true) {
      const sekcja = okno.querySelector('.oo-wyglad-r');
      if (sekcja) {
        if (calosc) sekcja.outerHTML = blokWygladuRuchu(o);
        else {
          sekcja.querySelector('.rz-wybor').style.color = wygladRuchu(o).kolor;
          sekcja.querySelector('.oo-wyglad-stan').innerHTML = stanWygladu(o);
        }
      }
      const znaczek = okno.querySelector('.oo-ikona');
      if (znaczek) znaczek.innerHTML = znaczekOkna(o);
      odswiezSiatkeRuchow();
    }

    // Zmiana wyglądu znacznika otwartego w oknie. ciagla = przeciąganie w wyborze koloru (jeden krok cofania).
    let wygladZapamietany = false;
    function zmienWyglad(zmiana, ciagla = false) {
      const o = obiektWOknie && aktualnyObiekt(obiektWOknie);
      if (!o || o.lat == null) return null;
      if (!wygladZapamietany) { zapamietaj(); wygladZapamietany = ciagla; }
      if (o.staly) {
        // w stan.wyglad zostaje tylko to, co różni się od pliku
        const zm = { ...stan.wyglad[o.id], ...zmiana };
        const zPliku = { symbol: o.symbol || '', kolor: o.kolor || '', rozmiar: o.rozmiar ?? 1 };
        for (const k of Object.keys(zm)) if (String(zm[k] ?? '').toLowerCase() === String(zPliku[k] ?? '').toLowerCase()) delete zm[k];
        if (Object.keys(zm).length) stan.wyglad[o.id] = zm;
        else delete stan.wyglad[o.id];
      } else {
        for (const [k, v] of Object.entries(zmiana)) {
          if (v === '' || v == null || (k === 'rozmiar' && v === 1)) delete o[k];
          else o[k] = v;
        }
      }
      zapisz();
      narysujPunkty();
      return o;
    }
    // calosc = false: tylko kolor symboli w siatce i informacja o pliku (pole koloru zostaje, można dalej przeciągać)
    function odswiezWygladOkna(o, calosc = true) {
      const sekcja = okno.querySelector('.oo-wyglad');
      if (sekcja) {
        if (calosc) sekcja.outerHTML = blokWygladu(o);
        else {
          sekcja.querySelector('.sz-wybor').style.color = wygladZnacznika(o).kolor;
          sekcja.querySelector('.oo-wyglad-stan').innerHTML = stanWygladu(o);
        }
      }
      const znaczek = okno.querySelector('.oo-ikona');
      if (znaczek) znaczek.innerHTML = znaczekOkna(o);
    }
    function przywrocWygladZPliku() {
      const o = obiektWOknie && aktualnyObiekt(obiektWOknie);
      if (!o?.staly || !stan.wyglad[o.id]) return;
      zapamietaj();
      delete stan.wyglad[o.id];
      zapisz();
      if (o.typ === 'strzalka') { narysujKsztalt(o); odswiezWygladRuchuOkna(o); return; }
      narysujPunkty();
      odswiezWygladOkna(o);
    }
    function kopiujWyglad(przycisk) {
      const o = obiektWOknie && aktualnyObiekt(obiektWOknie);
      const zm = o?.staly && stan.wyglad[o.id];
      if (!zm) return;
      const zaznacz = () => {
        const pre = okno.querySelector('.oo-plik pre');
        if (pre) getSelection().selectAllChildren(pre);
        przycisk.textContent = 'Zaznaczono – skopiuj Ctrl+C';
      };
      const tekst = zmianyDoPliku(zm).dopisz.join('\n');
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(tekst).then(() => { przycisk.textContent = '✓ Skopiowano'; }, zaznacz);
      else zaznacz();
    }

    // Zestawy w oknie obiektu: do których należy obiekt oraz przyciski „Dodaj do zestawu” i „Usuń z zestawu”
    // (każdy rozwija listę zestawów do wyboru)
    function blokZestawowOkna(s) {
      const nalezy = zestawyObiektu(s);
      const wlasne = nalezy.filter(z => !z.staly);
      const nazwy = nalezy.map(z => `<b>${esc(z.nazwa)}</b>${z.staly ? ' <i class="ze-z-pliku">(z pliku)</i>' : ''}`).join(', ');
      return `
        <div class="oo-zestawy">
          <div class="oo-zestawy-info">${nalezy.length ? `🗂 W zestawach: ${nazwy}` : '🗂 Obiekt nie należy do żadnego zestawu.'}</div>
          <div class="oo-akcje">
            <button class="btn" type="button" data-akcja="zestaw-dodaj">＋ Dodaj do zestawu</button>
            <button class="btn" type="button" data-akcja="zestaw-usun"${wlasne.length ? '' : ' disabled title="Obiekt nie należy do żadnego z Twoich zestawów"'}>− Usuń z zestawu</button>
          </div>
          <div class="oo-menu" hidden></div>
        </div>`;
    }
    function menuZestawowOkna(rodzaj) {
      const menu = okno.querySelector('.oo-menu');
      const s = obiektWOknie && aktualnyObiekt(obiektWOknie);
      if (!menu || !s) return;
      if (!menu.hidden && menu.dataset.rodzaj === rodzaj) { menu.hidden = true; return; }
      const idy = idyObiektu(s);
      const zawiera = z => z.obiekty.some(o => idy.includes(o.id));
      const lista = stan.zestawy.filter(z => (rodzaj === 'dodaj') !== zawiera(z));
      menu.dataset.rodzaj = rodzaj;
      menu.replaceChildren(...[
        el('b', { textContent: rodzaj === 'dodaj' ? 'Dodaj do zestawu:' : 'Usuń z zestawu:' }),
        ...lista.map(z => el('button', { className: 'btn', type: 'button', dataset: { akcja: `zestaw-${rodzaj}-wybor`, zestaw: z.id } },
          el('span', { textContent: z.nazwa }), el('small', { textContent: z.obiekty.length }))),
        rodzaj === 'dodaj' && !lista.length && el('span', {
          className: 'oo-brak', textContent: stan.zestawy.length ? 'Obiekt jest już we wszystkich Twoich zestawach.' : 'Nie masz jeszcze zestawów.'
        }),
        rodzaj === 'dodaj' && el('button', { className: 'btn', type: 'button', dataset: { akcja: 'zestaw-nowy' }, textContent: '＋ Nowy zestaw z tym obiektem…' })
      ].filter(Boolean));
      menu.hidden = false;
    }
    function akcjaZestawuOkna(akcja, cel) {
      const s = obiektWOknie && aktualnyObiekt(obiektWOknie);
      if (!s) return;
      if (akcja === 'zestaw-dodaj' || akcja === 'zestaw-usun') { menuZestawowOkna(akcja.slice(7)); return; }
      if (akcja === 'zestaw-dodaj-wybor') dodajDoZestawu(cel.dataset.zestaw, s);
      else if (akcja === 'zestaw-usun-wybor') usunZZestawu(cel.dataset.zestaw, idyObiektu(s));
      else if (akcja === 'zestaw-nowy') {
        const nazwa = prompt('Nazwa nowego zestawu:')?.trim();
        if (!nazwa) return;
        zapamietaj();
        nowyZestaw(nazwa, '', [wpisZestawu(s)]);
        zmianaZestawow();
      }
      otworzOkno(s);
    }

    const biezacyRuchWOknie = () => {
      const o = obiektWOknie && aktualnyObiekt(obiektWOknie);
      return o?.typ === 'strzalka' ? o : null;
    };
    okno.addEventListener('click', e => {
      const symbol = e.target.closest('.oo-wyglad [data-symbol]');
      if (symbol) {
        const o = zmienWyglad({ symbol: symbol.dataset.symbol });
        if (o) odswiezWygladOkna(o);
        return;
      }
      const rodzaj = e.target.closest('.oo-wyglad-r [data-rodzaj-ruchu]');
      if (rodzaj) {
        const o = zmienWygladRuchu(biezacyRuchWOknie(), { rodzajRuchu: rodzaj.dataset.rodzajRuchu });
        if (o) odswiezWygladRuchuOkna(o);
        return;
      }
      const cel = e.target.closest('[data-akcja]');
      const akcja = cel?.dataset.akcja;
      if (akcja === 'zamknij') zamknijOkno();
      else if (akcja === 'obraz') powiekszObraz(cel);
      else if (akcja === 'karta') {
        const karta = cel.dataset.karta;
        if (krajWOknie) zakladkaKraju = cel.textContent.trim();   // okno państwa pamięta kartę po nazwie
        else zakladkaOkna = karta;
        okno.querySelectorAll('.oo-karta').forEach(k => {
          k.classList.toggle('aktywna', k.dataset.karta === karta);
          if (k.hasAttribute('aria-selected')) k.setAttribute('aria-selected', k.dataset.karta === karta);
        });
        okno.querySelectorAll('.oo-panel').forEach(p => { p.hidden = p.dataset.panel !== karta; });
        if (krajWOknie || /^z\d+$/.test(karta) || obiektWOknie?.zrodlo?.zakladki) okno.scrollTop = 0;   // długie karty: od góry
      }
      else if (akcja === 'handel-kierunek') {
        if (handelKierunek !== cel.dataset.kierunek) { handelKierunek = cel.dataset.kierunek; handelTowar = null; odswiezHandel(); }
      }
      else if (akcja === 'handel-towar') {
        handelTowar = handelTowar === cel.dataset.kod ? null : cel.dataset.kod;   // jeden towar otwarty naraz
        odswiezHandel();
      }
      else if (akcja === 'przybliz-kraj') przyblizDoKrajuZOkna();
      else if (akcja === 'usun') usunObiektZOkna();
      else if (akcja === 'wyglad-z-pliku') przywrocWygladZPliku();
      else if (akcja === 'wyglad-kopiuj') kopiujWyglad(cel);
      else if (akcja?.startsWith('zestaw-')) akcjaZestawuOkna(akcja, cel);
    });
    // Kolor znacznika: podgląd na żywo w trakcie wybierania (najwyżej raz na klatkę), jeden krok cofania
    let klatkaKoloru = null;
    okno.addEventListener('input', e => {
      if (e.target.dataset?.wyglad !== 'kolor') return;
      const kolor = e.target.value;
      cancelAnimationFrame(klatkaKoloru);
      klatkaKoloru = requestAnimationFrame(() => {
        const o = zmienWyglad({ kolor }, true);
        if (o) odswiezWygladOkna(o, false);
      });
    });
    // Wygląd ruchu wojsk: kolor na żywo (jak u znacznika), grubość po wyborze z listy
    let klatkaKoloruRuchu = null;
    okno.addEventListener('input', e => {
      if (e.target.dataset?.wygladRuchu !== 'kolor') return;
      const kolor = e.target.value;
      cancelAnimationFrame(klatkaKoloruRuchu);
      klatkaKoloruRuchu = requestAnimationFrame(() => {
        const o = zmienWygladRuchu(biezacyRuchWOknie(), { kolor }, true);
        if (o) odswiezWygladRuchuOkna(o, false);
      });
    });
    okno.addEventListener('change', e => {
      const poleRuchu = e.target.dataset?.wygladRuchu;
      if (!poleRuchu) return;
      cancelAnimationFrame(klatkaKoloruRuchu);
      const o = zmienWygladRuchu(biezacyRuchWOknie(), poleRuchu === 'kolor' ? { kolor: e.target.value } : { grubosc: +e.target.value }, poleRuchu === 'kolor');
      wygladZapamietany = false;
      if (o) odswiezWygladRuchuOkna(o, poleRuchu !== 'kolor');
    });
    okno.addEventListener('change', e => {
      const pole = e.target.dataset?.wyglad;
      if (pole === 'kolor') {
        cancelAnimationFrame(klatkaKoloru);
        const o = zmienWyglad({ kolor: e.target.value }, true);
        wygladZapamietany = false;
        if (o) odswiezWygladOkna(o, false);
      } else if (pole === 'rozmiar') {
        const o = zmienWyglad({ rozmiar: +e.target.value });
        if (o) odswiezWygladOkna(o);
      }
    });
    okno.addEventListener('submit', e => {
      e.preventDefault();
      zapiszObiektZOkna(e.target);
    });

    // Kliknięcie poza oknem (bez przeciągania mapy) zamyka je.
    // Wyjątek: przycisk „Edytor”, który przełącza w oknie formularz edycji.
    let poczatekKlikniecia = null;
    document.addEventListener('pointerdown', e => {
      const naZewnatrz = !okno.hidden && !okno.contains(e.target) && !e.target.closest?.('#edytor-przycisk');
      poczatekKlikniecia = naZewnatrz ? { x: e.clientX, y: e.clientY } : null;
    }, true);
    document.addEventListener('pointerup', e => {
      const p = poczatekKlikniecia;
      poczatekKlikniecia = null;
      if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) zamknijOkno();
    }, true);

    // Przełącznik włącz / wyłącz (panel obiektów i panel zestawów)
    function przelacznik(wlaczony, zmiana) {
      const pole = el('input', { type: 'checkbox', checked: wlaczony, onchange: () => zmiana(pole.checked) });
      return el('label', { className: 'przelacznik', title: wlaczony ? 'Ukryj na mapie' : 'Pokaż na mapie', onclick: e => e.stopPropagation() }, pole, el('span'));
    }

    // ---------- Oś czasu i panel obiektów (mapa historyczna) ----------
    if (cfg.lata) {
      const { od: pierwszy, do: ostatni } = cfg.lata;
      // Jeden rok (od = do, np. mapa geograficzna): oś czasu jest ukryta. Element zostaje w dokumencie, bo układ paneli
      // (styl.css: body:has(#os-czasu)) liczy od niego miejsce – ukryta oś zajmuje tylko górny margines (ustawOsDol)
      const jedenRok = pierwszy === ostatni;
      document.body.append(el('div', { id: 'os-czasu', className: 'panel', hidden: jedenRok }));
      $('os-czasu').innerHTML = `
        <button class="btn" id="rok-wstecz" title="Rok wstecz">◀</button>
        <div class="os-tor">
          <input id="rok-suwak" type="range" min="${pierwszy}" max="${ostatni}" step="1">
          <div class="os-znaczniki" id="os-znaczniki"></div>
        </div>
        <button class="btn" id="rok-dalej" title="Rok naprzód">▶</button>
        <input id="rok-etykieta" type="number" min="${pierwszy}" max="${ostatni}" title="Kliknij i wpisz rok, potem Enter">
        <div class="os-kwartaly" id="os-kwartaly" role="group" aria-label="Kwartał roku" hidden></div>`;

      const suwak = $('rok-suwak');
      const poleRoku = $('rok-etykieta');
      let opoznienie = null;
      // Znaczniki ważnych lat pod suwakiem (cfg.lata.znaczniki). Etykiety, które by na siebie
      // nachodziły, trafiają do kolejnych rzędów; układ liczony od nowa przy zmianie szerokości.
      const pasekZnacznikow = $('os-znaczniki');
      const lataZnacznikow = [...new Set(cfg.lata.znaczniki ?? [])].filter(r => r >= pierwszy && r <= ostatni).sort((a, b) => a - b);
      const KCIUK = 16, WYS_RZEDU = 12, ODSTEP = 3;
      const etykiety = lataZnacznikow.map(r => el('button', {
        type: 'button', className: 'os-znacznik', textContent: r, title: `Przejdź do ${r} r.`, onclick: () => ustawRok(r)
      }));
      pasekZnacznikow.append(...etykiety);
      function ulozZnaczniki() {
        const szer = suwak.offsetWidth;
        if (!szer || !etykiety.length) return;
        const konceRzedow = [];
        etykiety.forEach((e, i) => {
          const x = KCIUK / 2 + (lataZnacznikow[i] - pierwszy) / (ostatni - pierwszy) * (szer - KCIUK);
          const w = e.offsetWidth;
          let rzad = konceRzedow.findIndex(koniec => koniec + ODSTEP <= x - w / 2);
          if (rzad < 0) rzad = konceRzedow.length;
          konceRzedow[rzad] = x + w / 2;
          e.style.left = `${x}px`;
          e.style.top = `${rzad * WYS_RZEDU}px`;
          e.style.setProperty('--kreska', `${rzad * WYS_RZEDU + 4}px`);
        });
        pasekZnacznikow.style.height = `${konceRzedow.length * WYS_RZEDU + 2}px`;
      }
      // Na telefonie przyciski i panele stoją pod osią czasu, a jej wysokość zależy od rzędów etykiet i kwartałów:
      // dolna krawędź osi trafia do zmiennej CSS --os-dol (styl.css, blok „TELEFON”). Liczona po ułożeniu
      // etykiet, a nie osobnym obserwatorem osi (Safari zgłaszał wtedy „ResizeObserver loop”).
      const osCzasu = $('os-czasu');
      // ukryta oś (jeden rok): 8 px, żeby przełącznik map i rząd przycisków stały przy górnej krawędzi jak inne przyciski
      const ustawOsDol = () => document.documentElement.style.setProperty('--os-dol', `${jedenRok ? 8 : Math.round(osCzasu.getBoundingClientRect().bottom)}px`);
      new ResizeObserver(() => { ulozZnaczniki(); ustawOsDol(); }).observe(suwak);

      const ustawRok = r => {
        r = Math.max(pierwszy, Math.min(ostatni, r));
        suwak.value = r;
        poleRoku.value = r;
        etykiety.forEach((e, i) => e.classList.toggle('aktywny', lataZnacznikow[i] === r));
        clearTimeout(opoznienie);
        opoznienie = setTimeout(() => wczytajRok(r), 120);
      };
      przejdzDoRoku = ustawRok;

      // Kwartały roku (I–IV): przyciski widać tylko w latach, których pliki obiektów są podzielone na kwartały
      const przyciskiKwartalow = ['I–IV', ...RZYMSKIE_KWARTALY].map((nazwa, k) => el('button', {
        type: 'button', className: k ? 'os-kwartal' : 'os-kwartal os-caly-rok', textContent: nazwa,
        title: k ? `${nazwa} kwartał (${['styczeń–marzec', 'kwiecień–czerwiec', 'lipiec–wrzesień', 'październik–grudzień'][k - 1]})` : 'Cały rok bez podziału na kwartały',
        onclick: () => ustawKwartal(k)
      }));
      $('os-kwartaly').append(...przyciskiKwartalow);
      odswiezKwartaly = () => {
        $('os-kwartaly').hidden = !kwartalnyRok();
        ustawOsDol();
        przyciskiKwartalow.forEach((b, i) => {
          b.classList.toggle('aktywny', i === biezacyKwartal);
          b.setAttribute('aria-pressed', String(i === biezacyKwartal));
        });
      };
      function ustawKwartal(k) {
        if (k === biezacyKwartal) return;
        biezacyKwartal = k;
        odswiezKwartaly();
        if (kwartalnyRok()) przerysujObiekty();
      }
      przejdzDoKwartalu = ustawKwartal;
      odswiezKwartaly();

      suwak.addEventListener('input', () => ustawRok(+suwak.value));
      poleRoku.addEventListener('focus', () => poleRoku.select());
      poleRoku.addEventListener('change', () => {
        const r = parseInt(poleRoku.value, 10);
        ustawRok(Number.isNaN(r) ? +suwak.value : r);
      });
      poleRoku.addEventListener('keydown', e => {
        if (e.key === 'Enter') poleRoku.blur();
        else if (e.key === 'Escape') { poleRoku.value = suwak.value; poleRoku.blur(); }
      });
      $('rok-wstecz').addEventListener('click', () => ustawRok(+suwak.value - 1));
      $('rok-dalej').addEventListener('click', () => ustawRok(+suwak.value + 1));

      // ----- Panel po prawej: kategorie → podkategorie (typy) → obiekty, każdy poziom z przełącznikiem -----
      const panel = el('div', { id: 'panel-obiektow', className: 'panel' });
      panel.innerHTML = `
        <button type="button" class="po-naglowek" id="po-naglowek" aria-expanded="true" aria-controls="po-reszta">
          <b>Obiekty na mapie</b><span id="po-rok"></span><span class="po-strzalka" aria-hidden="true">▾</span>
        </button>
        <div id="po-reszta">
          <div class="po-rodzaje" id="po-rodzaje" role="group" aria-label="Rodzaje obiektów"></div>
          <div class="po-podpowiedz">Najedź na obiekt na mapie, aby zobaczyć jego nazwę. Kliknij go, aby przeczytać opis.</div>
          <div class="ze-info" id="po-zestawy-info" hidden></div>
          <div class="po-narzedzia">
            <button type="button" class="btn" id="po-wlacz" title="Włącz wszystkie kategorie (np. „Terytoria zależne USA”)">Włącz wszystko</button>
            <button type="button" class="btn" id="po-wylacz" title="Wyłącz wszystkie kategorie (np. „Terytoria zależne USA”)">Wyłącz wszystko</button>
          </div>
          <label class="po-panstwo" title="Pokaż tylko obiekty związane z wybranym państwem">
            <span>Państwo</span><select id="po-panstwo"></select>
          </label>
          <input type="search" id="po-szukaj" class="po-szukaj" placeholder="Szukaj obiektu (nazwa, data, opis)…" autocomplete="off"
                 title="Enter otwiera pierwszy znaleziony obiekt, Esc czyści pole">
          <div id="po-lista"></div>
          <div class="po-legenda">
            <span><i class="lg lg-pasy"></i>kolonia, protektorat, mandat</span>
            <span><i class="lg lg-utracone"></i>zdobyte i utracone w ciągu roku (fioletowe pasy)</span>
            <span><i class="lg lg-nieuznane"></i>państwo nieuznane lub obszar de facto (czerwono-żółte pasy)</span>
            <span><i class="lg lg-pelny"></i>aneksja części terytorium</span>
            <span><i class="lg lg-panstwo"></i>aneksja całego państwa (mała flaga państwa zaanektowanego)</span>
            <span><i class="lg lg-okupacja"></i>okupacja (mała flaga państwa okupowanego)</span>
            <span><i class="lg lg-kropki"></i>państwo marionetkowe lub satelickie</span>
            ${gdy(cfg.ruchyWojsk !== false, `
            <span><i class="lg lg-linia lg-ruch"></i>ruch wojsk</span>
            <span><i class="lg lg-linia lg-deportacja"></i>deportacja ludności</span>`)}
            <small>Obszary zaanektowane i okupowane należą na mapie do państwa anektującego lub okupującego. Kolor kolonii i państw zależnych oznacza państwo, od którego zależą.${gdy(cfg.ruchyWojsk !== false, ' Kolor strzałki oznacza stronę albo sprawcę.')}</small>
            ${gdy(cfg.ustawienia, '<button type="button" class="btn po-legenda-pelna" id="po-legenda-pelna" title="Kolory stron, sprawców deportacji, kolonii i znaczników oraz symbole">🗺 Pełna legenda</button>')}
          </div>
        </div>`;
      // Prawa kolumna: „Obiekty na mapie”, pod nim „Zestawy” (przenosi go tu panel zestawów na szerokim ekranie)
      const kolumnaPrawa = el('div', { id: 'panele-prawe' });
      kolumnaPrawa.append(panel);
      document.body.append(kolumnaPrawa);
      $('po-legenda-pelna')?.addEventListener('click', () => otworzLegende?.());
      const lista = $('po-lista');
      const rozwiniete = new Set();      // klucze rozwiniętych kategorii i podkategorii
      const KOLEJNOSC_TYPOW = ['znacznik', 'obszar', 'ruch', 'deportacja', 'szlak'];

      // Całe pole nagłówka zwija i rozwija panel. Po otwarciu mapy panel jest zwinięty (na telefonie zasłaniałby mapę),
      // a rozwinięcie go zwija panel „Zestawy” (na telefonie i w prawej kolumnie pod nim), żeby nie nachodziły na siebie.
      const ustawZwiniecie = zwiniety => {
        $('po-reszta').hidden = zwiniety;
        panel.classList.toggle('zwiniety', zwiniety);
        $('po-naglowek').setAttribute('aria-expanded', String(!zwiniety));
        if (!zwiniety && (waskiEkran() || zestawyPodObiektami()) && $('ze-reszta')?.hidden === false) $('ze-naglowek').click();
      };
      $('po-naglowek').addEventListener('click', () => ustawZwiniecie(!$('po-reszta').hidden));
      ustawZwiniecie(true);

      // Obiekty bieżącego roku (obszar bez geometrii w tym roku nie trafia do listy)
      const wlasneWRoku = () => [...stan.punkty, ...stan.ksztalty].filter(wRoku);
      const gotoweWRoku = () => [...gotoweZnaczniki, ...gotoweKsztalty].filter(s => !s.warstwa && wRoku(s) && !(s.auto && !s.wiele) && !zastapiony(s));

      // Obiekty widoczne w bieżącym roku (i pasujące do wybranego państwa), pogrupowane:
      // kategoria nadrzędna → kategoria → typ → lista. „Moje obiekty” są osobną kategorią na górze.
      // Wyszukiwanie w panelu: każde słowo zapytania musi być początkiem jakiegoś słowa w nazwie, dacie, statusie,
      // stronie, opisie obiektu albo w nazwie jego kategorii i kategorii nadrzędnej (bez względu na wielkość
      // liter i polskie znaki). Zawęża tylko listę – nie mapę.
      const poleSzukania = $('po-szukaj');
      let slowaSzukania = [];
      const naSlowa = t => bezOgonkow(t).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
      // Odmiana: od słowa z zapytania (min. 5 liter) odcinamy końcowe samogłoski, by „kampania” znalazła
      // też „kampanii”, a „Warszawa” – „Warszawie” (zostają co najmniej 4 litery)
      const rdzen = w => {
        if (w.length < 5 || /^\d+$/.test(w)) return w;
        const r = w.replace(/[aeiouy]{1,2}$/, '');
        return r.length >= 4 ? r : w.slice(0, 4);
      };
      function tekstDoSzukania(s) {
        const z = s.zrodlo ?? s;
        const kat = s.staly ? GOTOWE?.kategorie.find(k => k.id === s.kat) : null;
        const nad = kat ? GOTOWE?.nadrzedne?.find(n => n.id === kat.nadrzedna) : null;
        const t = () => ` ${naSlowa([nazwaObiektu(s), z.data, z.status, z.zaleznyOd, z.strona, z.opis, z.opisZDokumentu?.tekst, z.rodzajDzialan, z.trasa, z.celStrategiczny, z.rezultat, wartoscSzczegolu(z.szczegoly?.dowodztwo),
          kat?.nazwa ?? (s.staly ? '' : 'Moje obiekty'), nad?.nazwa].filter(Boolean).join(' '))}`;
        return s.staly ? (s.szuk ??= t()) : t();     // własne obiekty mogą się zmieniać – bez zapamiętywania
      }
      const pasujeDoSzukania = s => !slowaSzukania.length || slowaSzukania.every(w => tekstDoSzukania(s).includes(` ${w}`));
      let czasSzukania = null;
      poleSzukania.addEventListener('input', () => {
        clearTimeout(czasSzukania);
        czasSzukania = setTimeout(() => {
          slowaSzukania = naSlowa(poleSzukania.value).split(' ').filter(Boolean).map(rdzen);
          lista.scrollTop = 0;
          odswiezPanel();
        }, 150);
      });
      poleSzukania.addEventListener('keydown', e => {
        if (e.key === 'Escape' && poleSzukania.value) {
          e.stopPropagation();
          poleSzukania.value = '';
          poleSzukania.dispatchEvent(new Event('input'));
        } else if (e.key === 'Enter' && pierwszyWynik) {
          otworzOkno(pierwszyWynik);
          pokazNaMapie(pierwszyWynik);
        }
      });
      let pierwszyWynik = null;          // pierwszy obiekt na liście wyników (Enter go otwiera)

      function grupyObiektow() {
        const doGrup = obiekty => {
          const typy = {};
          for (const s of obiekty) (typy[typObiektu(s)] ??= []).push(s);
          return typy;
        };
        const filtr = s => pasujeDoPanstwa(s) && pasujeDoSzukania(s);
        const moje = doGrup(wlasneWRoku().filter(filtr));
        const gotowe = gotoweWRoku().filter(filtr);
        const kategorie = [];
        for (const k of GOTOWE?.kategorie ?? []) {
          const typy = doGrup(gotowe.filter(s => s.kat === k.id));
          if (Object.keys(typy).length) kategorie.push({ ...k, typy });
        }
        const nadrzedne = (GOTOWE?.nadrzedne ?? []).map(n => ({ ...n, kategorie: kategorie.filter(k => k.nadrzedna === n.id) }));
        return {
          moje: Object.keys(moje).length ? { id: 'moje', nazwa: 'Moje obiekty', opis: 'Obiekty dodane przez Ciebie w edytorze.', typy: moje } : null,
          nadrzedne,
          bezNadrzednej: kategorie.filter(k => !nadrzedne.some(n => n.id === k.nadrzedna))   // starszy format danych
        };
      }
      const ileWKategorii = g => KOLEJNOSC_TYPOW.reduce((suma, t) => suma + (g.typy[t]?.length ?? 0), 0);

      // Lista państw: tylko te, z którymi związany jest jakiś obiekt w bieżącym roku (z liczbą obiektów)
      const wyborPanstwa = $('po-panstwo');
      function odswiezWyborPanstwa() {
        const obiekty = [...wlasneWRoku(), ...gotoweWRoku()];
        const ile = new Map();
        for (const s of obiekty) for (const p of panstwaObiektu(s)) ile.set(p, (ile.get(p) ?? 0) + 1);
        const wybrane = widokObiektow.panstwo;
        if (wybrane && !ile.has(wybrane)) ile.set(wybrane, 0);
        const opcje = [...ile].sort((a, b) => a[0].localeCompare(b[0], 'pl'));
        wyborPanstwa.replaceChildren(
          el('option', { value: '', textContent: `Wszystkie państwa (${obiekty.length})` }),
          ...opcje.map(([p, n]) => el('option', { value: p, textContent: `${p} (${n})` }))
        );
        wyborPanstwa.value = wybrane ?? '';
        wyborPanstwa.closest('.po-panstwo').classList.toggle('aktywny', Boolean(wybrane));
      }
      wyborPanstwa.addEventListener('change', () => {
        widokObiektow.panstwo = wyborPanstwa.value || null;
        zapiszWidok();
        przerysujObiekty();
        odswiezPanel();
      });

      // Włącz / Wyłącz wszystko działają na kategorie drugiego rzędu (np. „Terytoria zależne USA”, „Moje obiekty”).
      // Przełączniki kategorii nadrzędnych, podkategorii i pojedynczych obiektów zostają bez zmian.
      $('po-wlacz').addEventListener('click', () => {
        widokObiektow.kat = {};
        zapiszWidok();
        przerysujObiekty();
        odswiezPanel();
      });
      $('po-wylacz').addEventListener('click', () => {
        for (const k of GOTOWE?.kategorie ?? []) widokObiektow.kat[k.id] = false;
        widokObiektow.kat.moje = false;
        zapiszWidok();
        przerysujObiekty();
        odswiezPanel();
      });

      // Jeden wiersz drzewa. o: { klasa, klucz, wlaczony, zmiana, nazwa, tytul, ile, kolor, dzieci(), klik }
      function wezel(o) {
        // podczas wyszukiwania wszystkie gałęzie z wynikami są rozwinięte
        const otwarty = Boolean(o.dzieci) && (slowaSzukania.length > 0 || rozwiniete.has(o.klucz));
        const wiersz = el('div', { className: 'po-wiersz' },
          el('span', { className: 'po-rozwin', textContent: o.dzieci ? (otwarty ? '▾' : '▸') : '' }),
          przelacznik(o.wlaczony, o.zmiana),
          o.ikona ? el('span', { className: 'po-symbol', innerHTML: o.ikona })
            : o.kolor && el('span', { className: 'po-kolor', style: { background: o.kolor } }),
          el('span', { className: 'po-nazwa', textContent: o.nazwa, title: o.tytul }),
          o.ile != null && el('small', { textContent: o.ile })
        );
        wiersz.addEventListener('click', o.dzieci
          ? () => { if (otwarty) rozwiniete.delete(o.klucz); else rozwiniete.add(o.klucz); odswiezPanel(); }
          : o.klik);
        return el('div', { className: `po-wezel ${o.klasa}${o.wlaczony && !o.przygaszony ? '' : ' wylaczony'}` },
          wiersz,
          otwarty && el('div', { className: 'po-dzieci' }, ...o.dzieci())
        );
      }

      function zmienWidok(rodzaj, klucz, wlaczony) {
        if (wlaczony) delete widokObiektow[rodzaj][klucz];
        else widokObiektow[rodzaj][klucz] = false;
        zapiszWidok();
        przerysujObiekty();
        odswiezPanel();
      }
      function zmienObiekt(s, wlaczony) {
        if (s.staly) { zmienWidok('obj', s.id, wlaczony); return; }
        zapamietaj();
        s.ukryty = !wlaczony;
        zapisz();
        przerysujObiekty();
        odswiezPanel();
      }

      // Przyciski rodzajów obiektów: klik włącza / wyłącza cały rodzaj, Ctrl+klik zostawia tylko ten rodzaj
      // (drugi Ctrl+klik na jedynym włączonym rodzaju włącza wszystkie). Liczba = obiekty rodzaju w bieżącym roku.
      const poleRodzajow = $('po-rodzaje');
      function zmienRodzaje(klucz, tylkoTen) {
        const r = widokObiektow.rodzaje;
        const jedyny = RODZAJE_OBIEKTOW.every(x => (x.klucz === klucz) === (r[x.klucz] !== false));
        if (tylkoTen) widokObiektow.rodzaje = jedyny ? {} : Object.fromEntries(RODZAJE_OBIEKTOW.filter(x => x.klucz !== klucz).map(x => [x.klucz, false]));
        else if (r[klucz] === false) delete r[klucz];
        else r[klucz] = false;
        zapiszWidok();
        przerysujObiekty();
      }
      function odswiezRodzaje() {
        const ile = {};
        for (const s of [...wlasneWRoku(), ...gotoweWRoku()]) ile[rodzajObiektu(s)] = (ile[rodzajObiektu(s)] ?? 0) + 1;
        const wylaczone = RODZAJE_OBIEKTOW.filter(r => widokObiektow.rodzaje[r.klucz] === false).length;
        poleRodzajow.replaceChildren(...[
          ...RODZAJE_OBIEKTOW
            .filter(r => r.klucz !== 'szlak' || ile.szlak || cfg.zakladki.includes('szlaki'))
            .map(r => {
              const wlaczony = widokObiektow.rodzaje[r.klucz] !== false;
              const skrot = opisSkrotu(`rodzaj-${r.klucz}`);
              return el('button', {
                type: 'button', className: `po-rodzaj${wlaczony ? ' aktywny' : ''}`,
                title: `${r.nazwa}: ${r.opis}. Kliknij, aby ${wlaczony ? 'ukryć' : 'pokazać'} na mapie cały ten rodzaj obiektów. Ctrl+klik – pokaż tylko ten rodzaj.${skrot ? ` Skrót: ${skrot}.` : ''}`,
                'aria-pressed': String(wlaczony),
                onclick: e => zmienRodzaje(r.klucz, e.ctrlKey || e.metaKey)
              }, el('span', { textContent: `${r.ikona} ${r.nazwa}` }), el('small', { textContent: ile[r.klucz] ?? 0 }));
            }),
          wylaczone > 0 && el('button', {
            type: 'button', className: 'po-rodzaj po-rodzaj-wszystkie', textContent: '↺ Wszystkie',
            title: 'Pokaż wszystkie rodzaje obiektów', onclick: () => { widokObiektow.rodzaje = {}; zapiszWidok(); przerysujObiekty(); }
          })
        ].filter(Boolean));
      }

      let nadrzedneRozwiniete = false;     // kategorie nadrzędne są na start rozwinięte
      function odswiezPanel() {
        const przewin = lista.scrollTop;
        $('po-rok').textContent = biezacyRok != null ? `${biezacyRok} r.${kwartalnyRok() ? `, ${biezacyKwartal === 0 ? 'cały rok' : `${RZYMSKIE_KWARTALY[biezacyKwartal - 1]} kwartał`}` : ''}` : '';
        odswiezWyborPanstwa();
        odswiezRodzaje();
        // włączone zestawy decydują o mapie zamiast przełączników tego panelu
        const infoZestawow = $('po-zestawy-info');
        const wlaczoneZ = trybZestawow() ? wlaczoneZestawy() : [];
        infoZestawow.hidden = !wlaczoneZ.length;
        if (wlaczoneZ.length) {
          infoZestawow.replaceChildren(
            el('span', { textContent: `Mapa pokazuje tylko obiekty z zestaw${wlaczoneZ.length > 1 ? 'ów' : 'u'}: ${wlaczoneZ.map(z => `„${z.nazwa}”`).join(', ')} (oraz kolonie, okupacje i inne obszary). Przełączniki poniżej zaczną działać po wyłączeniu zestawów.` }),
            el('button', { className: 'btn', type: 'button', textContent: 'Wyłącz zestawy', onclick: wylaczZestawy })
          );
        }
        if (!nadrzedneRozwiniete && GOTOWE?.nadrzedne) {
          GOTOWE.nadrzedne.forEach(n => rozwiniete.add(`nad:${n.id}`));
          nadrzedneRozwiniete = true;
        }
        const szukam = slowaSzukania.length > 0;
        const { moje, nadrzedne: wszystkieNadrzedne, bezNadrzednej } = grupyObiektow();
        // podczas wyszukiwania kategorie nadrzędne bez wyników są ukryte; na mapie z wybranymi rodzajami gotowych obiektów
        // (cfg.gotoweTypy, np. same terytoria) puste kategorie nadrzędne są ukryte zawsze (np. „Nauka i Świat” ma same znaczniki)
        const nadrzedne = szukam || cfg.gotoweTypy ? wszystkieNadrzedne.filter(n => n.kategorie.length) : wszystkieNadrzedne;
        const kategorieWKolejnosci = [...(moje ? [moje] : []), ...nadrzedne.flatMap(n => n.kategorie), ...bezNadrzednej];
        const posortowane = g => KOLEJNOSC_TYPOW.flatMap(t => [...(g.typy[t] ?? [])].sort((a, b) => nazwaObiektu(a).localeCompare(nazwaObiektu(b), 'pl')));
        pierwszyWynik = szukam ? (kategorieWKolejnosci.map(posortowane).find(l => l.length)?.[0] ?? null) : null;
        poleSzukania.classList.toggle('brak-wynikow', szukam && !pierwszyWynik);

        const wezlyKategorii = kategorie => kategorie.map(wezelKategorii);
        const wezly = [
          ...(moje ? [wezelKategorii(moje)] : []),
          ...nadrzedne.map(n => wezel({
            klasa: 'po-nad', klucz: `nad:${n.id}`, nazwa: n.nazwa, tytul: n.opis,
            ile: n.kategorie.reduce((suma, k) => suma + ileWKategorii(k), 0),
            wlaczony: widokObiektow.nad[n.id] !== false,
            zmiana: wl => zmienWidok('nad', n.id, wl),
            dzieci: () => (n.kategorie.length
              ? wezlyKategorii(n.kategorie)
              : [el('div', { className: 'po-pusto', textContent: widokObiektow.panstwo ? 'Brak obiektów związanych z wybranym państwem w tym roku.' : 'Brak obiektów w tym roku.' })])
          })),
          ...wezlyKategorii(bezNadrzednej)
        ];
        const pusto = !moje && !bezNadrzednej.length && nadrzedne.every(n => !n.kategorie.length);
        if (pusto) {
          wezly.push(el('div', {
            className: 'po-pusto',
            textContent: szukam
              ? `Brak obiektów pasujących do „${poleSzukania.value.trim()}” w tym roku${widokObiektow.panstwo ? ` (filtr państwa: ${widokObiektow.panstwo})` : ''}.`
              : widokObiektow.panstwo
              ? `Brak obiektów związanych z państwem „${widokObiektow.panstwo}” w tym roku. Wybierz „Wszystkie państwa”, aby zobaczyć pozostałe.`
              : `Brak obiektów w ${kwartalnyRok() && biezacyKwartal > 0 ? 'tym kwartale' : 'tym roku'}. Nowy obiekt dodany w edytorze zostanie przypisany do roku ${biezacyRok}.`
          }));
        }
        lista.replaceChildren(...wezly);
        lista.scrollTop = przewin;
      }

      // Kategoria → podkategorie (typy) → obiekty
      function wezelKategorii(g) {
        return wezel({
          klasa: 'po-kat', klucz: g.id, nazwa: g.nazwa, tytul: g.opis,
          ile: ileWKategorii(g),
          wlaczony: widokObiektow.kat[g.id] !== false,
          zmiana: wl => zmienWidok('kat', g.id, wl),
          dzieci: () => KOLEJNOSC_TYPOW.filter(t => g.typy[t]).map(t => {
            const kp = `${g.id}|${t}`;
            const elementy = [...g.typy[t]].sort((a, b) => nazwaObiektu(a).localeCompare(nazwaObiektu(b), 'pl'));
            return wezel({
              klasa: 'po-pod', klucz: kp, nazwa: `${TYPY_OBIEKTOW[t].ikona} ${TYPY_OBIEKTOW[t].nazwa}`, ile: elementy.length,
              wlaczony: widokObiektow.pod[kp] !== false,
              zmiana: wl => zmienWidok('pod', kp, wl),
              dzieci: () => elementy.map(s => wezel({
                klasa: 'po-obj',
                przygaszony: !rodzajWlaczony(s),       // cały rodzaj wyłączony przyciskiem nad listą
                nazwa: nazwaObiektu(s),
                tytul: `${nazwaObiektu(s)}${s.zrodlo?.data ? ` · ${s.zrodlo.data}` : ''} — kliknij, aby przeczytać opis`,
                kolor: kolorObiektu(s),
                ikona: ikonaObiektu(s),
                wlaczony: s.staly ? widokObiektow.obj[s.id] !== false : !s.ukryty,
                zmiana: wl => zmienObiekt(s, wl),
                klik: () => { otworzOkno(s); pokazNaMapie(s); }
              }))
            });
          })
        });
      }
      odswiezPanelObiektow = odswiezPanel;

      ustawRok(cfg.lata.start || pierwszy);
    }

    // ---------- Panel edytora ----------
    const PODPOWIEDZI = {
      kraj: 'Kliknij państwo, aby wypełnić je wybranym kolorem, stylem lub flagą.',
      prostokat: 'Przeciągnij prostokąt. Zaznaczenie zostanie przycięte do pierwszego państwa, na które natrafi kursor, i nie obejmie kolejnego (można zacząć na morzu). Do obszarów spornych pasuje kreskowanie ukośne.',
      lasso: 'Przytrzymaj przycisk myszy i narysuj dowolny kształt wokół obszaru. Po puszczeniu kształt zamknie się automatycznie i zostanie przycięty do pierwszego państwa, na które natrafi linia (można zacząć na morzu).',
      teren: 'Klikaj kolejne wierzchołki obszaru. Zatwierdź przyciskiem lub klawiszem Enter. Ten obszar nie jest przycinany do granic państwa.',
      edycja: 'Kliknij państwo lub obiekt, aby go zaznaczyć (biała przerywana ramka). Zmiany koloru, stylu i suwaków są widoczne od razu. Przy obiektach przeciągaj białe punkty, aby zmienić obrys; prawy przycisk myszy na punkcie usuwa wierzchołek. Delete usuwa wypełnienie państwa lub obiekt, Esc odznacza. Gotowy ruch wojsk, obszar lub państwo satelickie z pliku edytujesz na własnej kopii (program zapyta o jej utworzenie; usunięcie kopii przywraca oryginał). Rodzaj zaznaczonego ruchu wojsk zmienisz w siatce rodzajów (pod kolorem); bez narzędzia kliknij ruch, a w oknie po prawej zmienisz jego rodzaj, kolor i grubość.',
      gumka: 'Kliknij wypełnione państwo, obszar, ruch wojsk lub szlak, aby je usunąć.',
      strzalka: 'Klikaj kolejne punkty trasy ruchu wojsk. Ostatni punkt otrzymuje grot. Zatwierdź przyciskiem lub klawiszem Enter. Rodzaj ruchu (wzór linii i grot) wybierz w siatce niżej – miniatury pokazują wygląd w bieżącym kolorze.',
      deportacja: 'Klikaj kolejne punkty trasy deportacji (od miejsca wywiezienia do miejsca zesłania). Deportacja jest rysowana łańcuchem kropek z otwartym grotem. Zatwierdź przyciskiem lub klawiszem Enter.',
      punkt: 'Kliknij na mapie, aby dodać znacznik. Podasz jego nazwę i opis. Kolor wybierasz wyżej, a symbol i wielkość – niżej.',
      'edycja-znacznika': 'Kliknij znacznik – własny albo gotowy z pliku. W jego oknie, w sekcji „Wygląd znacznika”, zmienisz symbol, kolor i wielkość (od razu, Ctrl+Z cofa); własnemu znacznikowi także nazwę, opis i lata.',
      szlak: 'Klikaj kolejne punkty szlaku (omijaj lądy). Zatwierdź przyciskiem lub klawiszem Enter, a następnie podaj nazwę i opis. Kolor, grubość i styl linii ustawiasz niżej.',
      zajecie: 'Wybierz niżej rodzaj i państwo anektujące lub okupujące. Potem kliknij państwo, aby zająć je całe, albo – przy aneksji części terytorium i okupacji – przytrzymaj przycisk myszy i obrysuj zajmowaną część. Obszar zostanie włączony do terytorium wybranego państwa. Aby zmienić obszar (także gotowy), użyj „Edytuj obiekt”.'
    };
    const NARZEDZIA_RYSUJACE = ['kraj', 'prostokat', 'lasso', 'zajecie', ...LINIE_RYSOWANE, 'punkt', 'gumka'];

    function ustawNarzedzie(n) {
      if (rys) anulujRysowanie();
      anulujZaznaczanie();
      if (n !== 'edycja') wybierz(null);
      narzedzie = n;
      if (['prostokat', 'lasso', 'zajecie'].includes(n)) map.dragging.disable();
      else map.dragging.enable();
      document.querySelectorAll('[data-narzedzie]').forEach(b => b.classList.toggle('aktywny', b.dataset.narzedzie === n));
      const kontener = map.getContainer();
      kontener.classList.toggle('rysowanie', NARZEDZIA_RYSUJACE.includes(n));
      // Bez narzędzia obiekty są klikalne (dymek z nazwą, okno z opisem)
      kontener.classList.toggle('ksztalty-klikalne', [null, 'edycja', 'gumka'].includes(n));
      $('edytor-panel').dataset.narzedzie = n ?? '';
      $('podpowiedz').textContent = n ? PODPOWIEDZI[n] : 'Wybierz narzędzie powyżej.';
      odswiezSiatkeRuchow();
    }

    function ustawZakladke(z) {
      ustawNarzedzie(null);
      document.querySelectorAll('.zakladki [data-zakladka]').forEach(b => b.classList.toggle('aktywny', b.dataset.zakladka === z));
      document.querySelectorAll('.narzedzia').forEach(g => { g.hidden = g.dataset.dla !== z; });
      $('edytor-panel').dataset.tryb = z;
    }

    document.querySelectorAll('.zakladki [data-zakladka]').forEach(b => {
      b.addEventListener('click', () => ustawZakladke(b.dataset.zakladka));
    });
    document.querySelectorAll('[data-narzedzie]').forEach(b => {
      b.addEventListener('click', () => ustawNarzedzie(narzedzie === b.dataset.narzedzie ? null : b.dataset.narzedzie));
    });

    $('edytor-przycisk').addEventListener('click', () => {
      const otwieramy = $('edytor-panel').hidden;
      $('edytor-panel').hidden = !otwieramy;
      $('edytor-przycisk').classList.toggle('otwarty', otwieramy);
      edytorOtwarty = otwieramy;
      odswiezUkrycieObiektow();
      if (!otwieramy) ustawNarzedzie(null);
      if (obiektWOknie) otworzOkno(obiektWOknie);   // pokaż / ukryj formularz edycji w oknie obiektu
      // na telefonie edytor zajmuje całą szerokość – rozwinięty panel obiektów by go zasłonił
      if (otwieramy && waskiEkran() && $('po-reszta')?.hidden === false) $('po-naglowek').click();
    });

    function biezacyStyl() {
      return {
        kolor: $('kolor').value,
        kolor2: $('uzyj-kolor2').checked ? $('kolor2').value : null,   // drugi kolor kreskowania / tło kropek i siatki
        nasycenie: +$('nasycenie').value,
        krycie: +$('krycie').value / 100,
        wzor: $('wzor').value,
        flaga: $('flaga-auto') && !$('flaga-auto').checked && wybranaFlaga ? wybranaFlaga : 'auto',
        grubosc: +$('grubosc').value,
        przerywana: $('przerywana').checked
      };
    }

    // Pokazuje / ukrywa pola zależne od stylu wypełnienia
    function odswiezBlokKolor2() {
      const w = $('wzor').value;
      $('blok-kolor2').hidden = ['jednolity', 'flaga'].includes(w);
      if ($('blok-flagi')) $('blok-flagi').hidden = w !== 'flaga';
      $('etykieta-kolor2').textContent = ['pasy', 'poziome'].includes(w)
        ? 'Kolor dodatkowy kreskowania (zamiast bladego tła)'
        : 'Kolor tła';
      $('kolor2').disabled = !$('uzyj-kolor2').checked;
    }

    // Podgląd pokazuje prawdziwy wzór
    function odswiezPodgladKoloru() {
      const st = biezacyStyl();
      const c1 = kolorZNasyceniem(st.kolor, st.nasycenie);
      const c2 = st.kolor2 ? kolorZNasyceniem(st.kolor2, st.nasycenie) : null;
      const tlo = c2 ?? kolorZNasyceniem(st.kolor, st.nasycenie, 0.25);
      const flaga = st.flaga && st.flaga !== 'auto' ? st.flaga : null;
      const grubosc = c2 ? 4 : 3;
      const PODGLADY = {
        flaga: () => (flaga && FLAGI
          ? `url(${adresFlagi(flaga)}) center / 100% 100% no-repeat`
          : 'linear-gradient(90deg, #ffffff 33%, #3a6fd8 33% 66%, #d8362f 66%)'),
        pasy: () => `repeating-linear-gradient(45deg, ${c1} 0, ${c1} 4px, ${tlo} 4px, ${tlo} 8px)`,
        poziome: () => `repeating-linear-gradient(0deg, ${c1} 0, ${c1} ${grubosc}px, ${tlo} ${grubosc}px, ${tlo} 8px)`,
        kratka: () => `linear-gradient(${c1} 2px, transparent 2px) 0 0 / 8px 8px, linear-gradient(90deg, ${c1} 2px, transparent 2px) 0 0 / 8px 8px, ${tlo}`,
        kropki: () => `radial-gradient(circle at 4px 4px, ${c1} 2px, transparent 2.5px) 0 0 / 8px 8px, ${tlo}`
      };
      const podgladKoloru = $('podglad-koloru');
      podgladKoloru.style.background = PODGLADY[st.wzor]?.() ?? c1;
      podgladKoloru.style.opacity = st.krycie;
      if ($('symbol-nowego')) $('symbol-nowego').style.color = c1;     // symbole do wyboru w kolorze nowego znacznika
      if ($('ruch-siatka')) $('ruch-siatka').style.color = c1;         // miniatury rodzajów ruchu w kolorze nowego ruchu
    }

    // Symbol nowych znaczników (zakładka „Znaczniki”), zapamiętywany w przeglądarce; pusty = kółko.
    // Wybór symbolu włącza od razu narzędzie „Dodaj znacznik”.
    let symbolNowego = String(pamiec.czytaj(`${KLUCZ}-symbol-nowego`, '') ?? '');
    function odswiezSymbolNowego() {
      const pole = $('symbol-nowego');
      if (!pole) return;
      pole.innerHTML = siatkaSymboli(symbolZnany(symbolNowego) ? symbolNowego : null, 20);
      odswiezPodgladKoloru();
    }
    $('symbol-nowego')?.addEventListener('click', e => {
      const b = e.target.closest('[data-symbol]');
      if (!b) return;
      symbolNowego = b.dataset.symbol;
      pamiec.zapisz(`${KLUCZ}-symbol-nowego`, symbolNowego);
      $('symbol-nowego').querySelectorAll('[data-symbol]').forEach(x => x.classList.toggle('aktywny', x === b));
      if (narzedzie !== 'punkt') ustawNarzedzie('punkt');
    });
    wczytanieSymboli.then(() => {
      if (!window.MojaMapaSymbole) console.warn('Nie wczytano wspolne/symbole.js – znaczniki z symbolami są rysowane jako kółka.');
      odswiezSymbolNowego();
      narysujPunkty();
      planujOdswiezeniePanelu();
      if (obiektWOknie) otworzOkno(obiektWOknie);
    });

    // ---------- Rodzaje ruchów wojsk (siatka w panelu edytora) ----------
    // Tak jak symbol nowych znaczników: rodzaj nowych ruchów wybiera się w siatce (od razu widać wygląd strzałki
    // w bieżącym kolorze), jest zapamiętywany w przeglądarce, a wybór włącza narzędzie „Dodaj ruch wojsk”.
    // Przy zaznaczonym ruchu (narzędzie „Edytuj obiekt”) siatka pokazuje i zmienia rodzaj tego ruchu.
    rodzajNowego = String(pamiec.czytaj(`${KLUCZ}-ruch-nowego`, '') ?? '');
    function zaznaczonyRuch() {
      const s = narzedzie === 'edycja' && wybrany ? znajdz(wybrany.id) : null;
      return s?.typ === 'strzalka' ? s : null;
    }
    function odswiezSiatkeRuchow() {
      const pole = $('ruch-siatka');
      if (!pole) return;
      const OPIS_ZWYKLEJ_STRZALKI = 'Zwykła strzałka: linia ciągła (albo przerywana, jeśli zaznaczysz „Linia przerywana”) z pełnym grotem.';
      const s = zaznaczonyRuch();
      const rodzaj = s ? wygladRuchu(s).rodzaj : (rodzajRuchuZnany(rodzajNowego) ? rodzajNowego : '');
      const st = biezacyStyl();
      pole.style.color = kolorZNasyceniem(st.kolor, st.nasycenie);
      pole.innerHTML = siatkaRuchow(rodzaj);
      $('ruch-rodzaj-opis').textContent = `${s ? 'Zaznaczony ruch: ' : ''}${rodzaj ? `${katalogRuchow()[rodzaj].nazwa} – ${katalogRuchow()[rodzaj].opis ?? ''}` : OPIS_ZWYKLEJ_STRZALKI}`;
    }
    $('ruch-siatka')?.addEventListener('click', e => {
      const przycisk = e.target.closest('[data-rodzaj-ruchu]');
      if (!przycisk) return;
      const rodzaj = przycisk.dataset.rodzajRuchu;
      const s = zaznaczonyRuch();
      if (s) {
        const o = zmienWygladRuchu(s, { rodzajRuchu: rodzaj });
        if (o && obiektWOknie?.id === o.id) otworzOkno(o);
      } else {
        rodzajNowego = rodzaj;
        pamiec.zapisz(`${KLUCZ}-ruch-nowego`, rodzajNowego);
        if (narzedzie !== 'strzalka') ustawNarzedzie('strzalka');
      }
      odswiezSiatkeRuchow();
    });
    wczytanieRuchow.then(() => {
      if (!window.MojaMapaRuchy) console.warn('Nie wczytano wspolne/ruchy.js – ruchy wojsk są rysowane jako zwykłe strzałki.');
      odswiezSiatkeRuchow();
      // ruchy narysowane przed wczytaniem katalogu mają jeszcze zwykłe groty
      [...stan.ksztalty, ...gotoweKsztalty].filter(s => s.typ === 'strzalka' && (s.rodzajRuchu || stan.wyglad[s.id]?.rodzajRuchu)).forEach(narysujKsztalt);
      if (obiektWOknie) otworzOkno(obiektWOknie);
    });

    function wczytajStylDoUI(st) {
      $('kolor').value = st.kolor;
      $('uzyj-kolor2').checked = Boolean(st.kolor2);
      if (st.kolor2) $('kolor2').value = st.kolor2;
      $('nasycenie').value = st.nasycenie;
      $('krycie').value = Math.round(st.krycie * 100);
      $('wzor').value = st.wzor;
      if ($('flaga-auto')) {
        const wlasna = st.flaga && st.flaga !== 'auto';
        $('flaga-auto').checked = !wlasna;
        wybranaFlaga = wlasna ? st.flaga : null;
        odswiezZaznaczenieFlagi();
      }
      $('grubosc').value = st.grubosc;
      $('przerywana').checked = st.przerywana;
      odswiezBlokKolor2();
      odswiezPodgladKoloru();
    }

    // Zmiana stylu w panelu od razu zmienia zaznaczony kształt albo kraj
    function zmianaStylu() {
      odswiezBlokKolor2();
      odswiezPodgladKoloru();
      if (narzedzie === 'edycja' && wybrany) {
        const s = znajdz(wybrany.id);
        if (s) {
          if (!stylZapamietany) { zapamietaj(); stylZapamietany = true; }
          s.styl = biezacyStyl();
          narysujKsztalt(s);
          zapisz();
        }
      } else if (narzedzie === 'edycja' && wybranyKraj) {
        if (!stylZapamietany) { zapamietaj(); stylZapamietany = true; }
        stan.kraje[wybranyKraj] = biezacyStyl();
        odswiezKraj(wybranyKraj);
        zapisz();
        odswiezPrzyciskUsun();
      }
      if (rys) odswiezPodglad();
    }
    for (const id of ['kolor', 'uzyj-kolor2', 'kolor2', 'nasycenie', 'krycie', 'wzor', 'grubosc', 'przerywana', ...(cfg.flagi ? ['flaga-auto'] : [])]) {
      $(id).addEventListener('input', zmianaStylu);
      $(id).addEventListener('change', () => { stylZapamietany = false; });
    }

    // Klik w kolor z palety = kolor główny, Shift+klik = kolor dodatkowy (gdy styl go używa)
    const PALETA = ['#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#16a085', '#2980b9', '#5b5bf0', '#8e44ad', '#e84393', '#95a5a6', '#ecf0f1', '#2c3e50'];
    $('paleta').append(...PALETA.map(k => el('button', {
      className: 'kolorek',
      title: `${k} (Shift+klik = kolor dodatkowy)`,
      style: { background: k },
      onclick: e => {
        if (e.shiftKey && !$('blok-kolor2').hidden) {
          $('kolor2').value = k;
          $('uzyj-kolor2').checked = true;
        } else {
          $('kolor').value = k;
        }
        stylZapamietany = false;
        zmianaStylu();
        stylZapamietany = false;
      }
    })));

    $('cofnij').addEventListener('click', cofnij);
    $('ponow').addEventListener('click', ponow);
    $('usun-zaznaczony').addEventListener('click', usunZaznaczony);

    // ---------- Zapis i wczytywanie z pliku ----------
    function pobierzPlikJson(nazwaPliku, dane) {
      const tresc = JSON.stringify(dane, null, 2);
      const a = el('a', { href: URL.createObjectURL(new Blob([tresc], { type: 'application/json' })), download: nazwaPliku });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }

    // Okno z listą pól wyboru (eksport danych, eksport zestawów). opcje: [{ klucz, nazwa (HTML), ile, zaznaczona }];
    // pusta opcja (ile = 0) jest wyłączona. Przycisk akcji działa, gdy coś jest zaznaczone; wykonaj(wybrane klucze).
    function oknoWyboru({ id, tytul, opis, opcje, przycisk, wykonaj }) {
      if ($(id)) return;
      const tlo = el('div', { id, className: 'modal-tlo' });
      tlo.innerHTML = `
        <div class="panel modal">
          <b class="modal-tytul">${esc(tytul)}</b>
          <p class="podpowiedz">${opis}</p>
          ${opcje.map((o, i) => `
            <label class="cz-opcja${o.ile ? '' : ' puste'}">
              <input type="checkbox" data-i="${i}"${o.ile ? '' : ' disabled'}${o.ile && o.zaznaczona ? ' checked' : ''}><span>${o.nazwa}</span><small>${o.ile}</small>
            </label>`).join('')}
          <div class="stopka">
            <button class="btn" data-akcja="wszystko">Zaznacz wszystko</button>
            <button class="btn aktywny" data-akcja="wykonaj">${esc(przycisk)}</button>
            <button class="btn" data-akcja="anuluj">Anuluj</button>
          </div>
        </div>`;
      document.body.append(tlo);
      const pola = () => [...tlo.querySelectorAll('input[data-i]:not(:disabled)')];
      const przyciskAkcji = tlo.querySelector('[data-akcja="wykonaj"]');
      const odswiezPrzycisk = () => { przyciskAkcji.disabled = !pola().some(p => p.checked); };
      const klawisz = e => { if (e.key === 'Escape') { e.stopPropagation(); zamknij(); } };
      const zamknij = () => { tlo.remove(); document.removeEventListener('keydown', klawisz, true); };
      document.addEventListener('keydown', klawisz, true);
      tlo.addEventListener('change', odswiezPrzycisk);
      tlo.addEventListener('click', e => {
        if (e.target === tlo) { zamknij(); return; }
        const akcja = e.target.closest('[data-akcja]')?.dataset.akcja;
        if (akcja === 'anuluj') zamknij();
        else if (akcja === 'wszystko') {
          const wszystkie = pola().every(p => p.checked);
          pola().forEach(p => { p.checked = !wszystkie; });
          odswiezPrzycisk();
        } else if (akcja === 'wykonaj') {
          const wybrane = pola().filter(p => p.checked).map(p => opcje[+p.dataset.i].klucz);
          if (!wybrane.length) return;
          zamknij();
          wykonaj(wybrane);
        }
      });
      odswiezPrzycisk();
    }

    // ---------- Eksport danych mapy z wyborem rodzajów obiektów ----------
    // wybor(s) mówi, które kształty należą do rodzaju. Obszary zaznaczone przed oznaczaniem narzędzia
    // (bez pola „narzedzie”) mają osobną pozycję, widoczną tylko wtedy, gdy takie istnieją.
    const ma = zakladka => cfg.zakladki.includes(zakladka);
    const terenBezZajecia = s => s.typ === 'teren' && !s.zajecie;
    const RODZAJE_EKSPORTU = [
      { klucz: 'strzalki', nazwa: '⚔ Ruchy wojsk', ksztalty: s => s.typ === 'strzalka', pokaz: () => ma('konflikt') && cfg.ruchyWojsk !== false },
      { klucz: 'kraje', get nazwa() { return `🎨 Kolory państw${podkladyWlaczone ? ` (podkład „${PODKLADY[aktywnyPodklad].nazwa}”)` : ''}`; }, pokaz: () => !szczegolowa },
      { klucz: 'prostokat', nazwa: '▭ Obszary: prostokąt', ksztalty: s => terenBezZajecia(s) && s.auto && s.narzedzie === 'prostokat', pokaz: () => !szczegolowa },
      { klucz: 'lasso', nazwa: '✎ Obszary: odręcznie', ksztalty: s => terenBezZajecia(s) && s.auto && s.narzedzie === 'lasso', pokaz: () => !szczegolowa },
      { klucz: 'zaznaczone', nazwa: '🗺 Obszary zaznaczone wcześniej (prostokąt lub odręcznie)', ksztalty: s => terenBezZajecia(s) && s.auto && !s.narzedzie, pokaz: () => false },
      { klucz: 'wielokat', nazwa: '⬠ Obszary: wielokąt', ksztalty: s => terenBezZajecia(s) && !s.auto, pokaz: () => !szczegolowa },
      { klucz: 'deportacje', nazwa: '⛓ Deportacje', ksztalty: s => s.typ === 'deportacja', pokaz: () => ma('konflikt') && cfg.ruchyWojsk !== false },
      { klucz: 'zajecia', nazwa: '🏴 Aneksje i okupacje', ksztalty: s => s.typ === 'teren' && Boolean(s.zajecie), pokaz: () => ma('konflikt') },
      { klucz: 'punkty', nazwa: '📍 Znaczniki', pokaz: () => ma('punkty') },
      { klucz: 'wyglad', nazwa: '🔣 Wygląd gotowych znaczników i ruchów', pokaz: () => Boolean(cfg.obiekty) },
      { klucz: 'szlaki', nazwa: '🚢 Szlaki handlowe', ksztalty: s => s.typ === 'szlak', pokaz: () => ma('szlaki') },
      { klucz: 'zestawy', nazwa: '🗂 Zestawy obiektów', pokaz: () => Boolean(cfg.zestawy) }
    ];
    function ileWRodzaju(r) {
      if (r.klucz === 'kraje') return Object.keys(stan.kraje).length;
      if (r.klucz === 'punkty') return stan.punkty.length;
      if (r.klucz === 'wyglad') return Object.keys(stan.wyglad).length;
      if (r.klucz === 'zestawy') return stan.zestawy.length;
      return stan.ksztalty.filter(r.ksztalty).length;
    }
    function eksportujDane(klucze) {
      const wybrane = RODZAJE_EKSPORTU.filter(r => klucze.includes(r.klucz));
      const dostepne = RODZAJE_EKSPORTU.filter(r => ileWRodzaju(r) > 0);
      // wszystko, co jest na mapie = pełny zapis (import zastępuje dane mapy); część = import dopisuje do obecnych danych
      const calosc = dostepne.every(r => klucze.includes(r.klucz));
      const dane = calosc ? stan : {
        kraje: klucze.includes('kraje') ? stan.kraje : {},
        ksztalty: stan.ksztalty.filter(s => wybrane.some(r => r.ksztalty?.(s))),
        punkty: klucze.includes('punkty') ? stan.punkty : [],
        zestawy: klucze.includes('zestawy') ? stan.zestawy : [],
        wyglad: klucze.includes('wyglad') ? stan.wyglad : {}
      };
      const zapis = { wersja: 1, mapa: KLUCZ, ...(calosc ? {} : { czesciowy: true, zawartosc: wybrane.map(r => r.nazwa.replace(/^\S+\s/, '')) }), dane };
      const nazwa = calosc ? 'zapis' : wybrane.length === 1 ? `zapis-${wybrane[0].klucz}` : 'zapis-wybrane';
      pobierzPlikJson(`${KLUCZ}-${nazwa}.json`, zapis);
    }
    $('eksport').addEventListener('click', () => oknoWyboru({
      id: 'okno-eksportu',
      tytul: 'Eksportuj dane',
      opis: 'Zaznacz, co chcesz zapisać w pliku JSON. Plik z częścią danych przy imporcie zostanie dopisany do obecnych danych mapy, a plik ze wszystkim – zastąpi je.',
      opcje: RODZAJE_EKSPORTU.map(r => ({ klucz: r.klucz, nazwa: esc(r.nazwa), ile: ileWRodzaju(r), zaznaczona: true }))
        .filter((o, i) => o.ile > 0 || RODZAJE_EKSPORTU[i].pokaz()),
      przycisk: '⬇ Eksportuj',
      wykonaj: eksportujDane
    }));

    // Plik z częścią danych (eksport z wyborem): dopisywany do obecnych danych; obiekt o tym samym id
    // jest zastępowany wersją z pliku
    function scalDane(d) {
      Object.assign(stan.kraje, d.kraje ?? {});
      const scal = (lista, nowe) => {
        for (const x of nowe ?? []) {
          const i = x?.id != null ? lista.findIndex(y => y.id === x.id) : -1;
          if (i >= 0) lista[i] = x;
          else lista.push(x);
        }
      };
      scal(stan.ksztalty, d.ksztalty);
      scal(stan.punkty, d.punkty);
      scal(stan.zestawy, d.zestawy);
      if (d.wyglad && typeof d.wyglad === 'object') Object.assign(stan.wyglad, d.wyglad);
    }

    // Plik z eksportu zestawów: zestawy są dopisywane do własnych (obecne zostają), a własne obiekty z pliku,
    // których tu nie ma, wracają na mapę
    function importujZestawy(o) {
      const nowe = o.zestawy.filter(z => z && typeof z === 'object' && Array.isArray(z.obiekty));
      if (!nowe.length) throw new Error('brak zestawów');
      if (!confirm(`Dodać do Twoich zestawów ${nowe.length === 1 ? 'zestaw' : `${nowe.length} zestawy`} z pliku (${nowe.map(z => `„${z.nazwa ?? z.id}”`).join(', ')})? Obecne zestawy zostaną bez zmian (operację można cofnąć: Ctrl+Z).`)) return;
      zapamietaj();
      const istnieja = new Set([...stan.ksztalty, ...stan.punkty].map(x => x.id));
      for (const w of Array.isArray(o.obiektyWlasne) ? o.obiektyWlasne : []) {
        if (!w?.id || istnieja.has(w.id)) continue;
        (w.lat != null ? stan.punkty : stan.ksztalty).push(w);
        istnieja.add(w.id);
      }
      for (const z of nowe) {
        const obiekty = z.obiekty.map(p => (typeof p === 'object' ? p : { id: p })).filter(p => p && (p.id != null || p.wlasny != null))
          .map(p => ({ id: p.wlasny != null ? String(p.wlasny) : `g-${p.id}`, nazwa: p.nazwa, rok: p.rok, rokDo: p.rokDo }));
        nowyZestaw(String(z.nazwa ?? z.id ?? 'Zestaw'), String(z.opis ?? ''), obiekty);
      }
      przerysujWszystko();
    }
    $('import').addEventListener('click', () => $('import-plik').click());
    $('import-plik').addEventListener('change', async e => {
      const plik = e.target.files[0];
      e.target.value = '';
      if (!plik) return;
      try {
        const o = JSON.parse(await plik.text());
        if (Array.isArray(o?.zestawy) && !o.dane && !o.kraje && !o.ksztalty && !o.punkty) { importujZestawy(o); return; }
        const d = o.dane ?? o;
        const poprawne = d && typeof d === 'object' && (d.kraje || d.ksztalty || d.punkty || d.zestawy || d.wyglad) &&
          (!d.ksztalty || Array.isArray(d.ksztalty)) && (!d.punkty || Array.isArray(d.punkty)) && (!d.zestawy || Array.isArray(d.zestawy));
        if (!poprawne) throw new Error('zły format');
        if (o.czesciowy) {
          const co = Array.isArray(o.zawartosc) && o.zawartosc.length ? ` (${o.zawartosc.join(', ')})` : '';
          if (!confirm(`Plik zawiera część danych mapy${co}. Dodać je do obecnych danych? Pozostała zawartość mapy zostanie bez zmian, a obiekty o tym samym id zostaną zastąpione wersją z pliku (operację można cofnąć: Ctrl+Z).`)) return;
          zapamietaj();
          scalDane(d);
          przerysujWszystko();
          return;
        }
        if (!confirm('Zaimportować dane z pliku? Obecna zawartość tej mapy zostanie zastąpiona (operację można cofnąć: Ctrl+Z).')) return;
        zapamietaj();
        // starszy zapis bez zestawów (albo bez wyglądu gotowych znaczników) nie usuwa obecnych
        stan = {
          kraje: d.kraje ?? {}, ksztalty: d.ksztalty ?? [], punkty: d.punkty ?? [], zestawy: d.zestawy ?? stan.zestawy,
          wyglad: d.wyglad && typeof d.wyglad === 'object' ? d.wyglad : stan.wyglad,
          // kolory państw na podkładach: z pliku, a w starszym pliku (bez nich) kolory są dla bieżącego podkładu,
          // a kolory pozostałych podkładów zostają
          ...(cfg.podklady ? (d.krajePodkladow && typeof d.krajePodkladow === 'object' && Object.hasOwn(PODKLADY, d.podkladKrajow)
            ? { podkladKrajow: d.podkladKrajow, krajePodkladow: d.krajePodkladow }
            : { podkladKrajow: aktywnyPodklad, krajePodkladow: stan.krajePodkladow ?? {} }) : {})
        };
        przerysujWszystko();
      } catch {
        alert('Nie udało się zaimportować pliku. Nieprawidłowy format danych mapy.');
      }
    });

    // ---------- Klawiatura ----------
    document.addEventListener('keydown', e => {
      const klawisz = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && ['z', 'y'].includes(klawisz)) {
        e.preventDefault();
        if (klawisz === 'y' || e.shiftKey) ponow();
        else if (rys?.pkt.length) { rys.pkt.pop(); odswiezPodglad(); }
        else cofnij();
        return;
      }
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.key === 'Enter' && rys) zakonczRysowanie();
      else if (e.key === 'Escape') {
        if (obiektWOknie || krajWOknie) zamknijOkno();
        else if (zaznaczanie) anulujZaznaczanie();
        else if (rys) anulujRysowanie();
        else if (wybrany || wybranyKraj) wybierz(null);
      } else if (['Delete', 'Backspace'].includes(e.key) && (wybrany || wybranyKraj)) {
        usunZaznaczony();
      }
    });

    // ---------- Warstwy organizacji (kilka naraz) ----------
    const aktywneOrg = new Set();
    const listaOrg = $('warstwy-lista');

    // Środek ciężkości największej części kraju
    function srodekWarstwy(warstwa) {
      const ll = warstwa.getLatLngs();
      const wielokaty = Array.isArray(ll[0][0]) ? ll : [ll];
      let wynik = null, naj = 0;
      for (const [r] of wielokaty) {
        let a = 0, cx = 0, cy = 0;
        r.forEach((p, i) => {
          const q = r[(i + 1) % r.length];
          const f = p.lng * q.lat - q.lng * p.lat;
          a += f;
          cx += (p.lng + q.lng) * f;
          cy += (p.lat + q.lat) * f;
        });
        a /= 2;
        if (a !== 0 && Math.abs(a) > naj) {
          naj = Math.abs(a);
          wynik = [cy / (6 * a), cx / (6 * a)];
        }
      }
      return wynik;
    }

    // Członkostwo w danym roku: organizacje z polem "czlonkowie" ({ kod: [[od, do], ...] }) zależą od roku mapy,
    // pozostałe (stała lista "kraje") są takie same w każdym roku
    const zakresWRoku = zakresy => zakresy?.some(([od, doRoku]) => biezacyRok >= od && biezacyRok <= doRoku);
    const czlonekOrg = (k, iso) => ORGANIZACJE[k].czlonkowie ? !!zakresWRoku(ORGANIZACJE[k].czlonkowie[iso]) : ORGANIZACJE[k].kraje.includes(iso);
    const liczbaCzlonkow = k => ORGANIZACJE[k].czlonkowie
      ? Object.values(ORGANIZACJE[k].czlonkowie).filter(zakresWRoku).length
      : ORGANIZACJE[k].kraje.length;

    function odswiezIkony() {
      odswiezPrzyciskiWarstwObiektow();
      grupaIkon.clearLayers();
      // Organizacja bez państw członkowskich w tym roku jest ukryta; gdy nie zostaje żadna, znikają też „Wyłącz / Włącz wszystkie”
      let widoczne = 0;
      listaOrg.querySelectorAll('small[data-licznik]').forEach(m => {
        const n = liczbaCzlonkow(m.dataset.licznik);
        m.textContent = n;
        m.parentElement.hidden = n === 0;
        if (n) widoczne++;
      });
      listaOrg.querySelectorAll('.warstwa-btn[data-org=""], .warstwa-btn[data-org="*"]').forEach(b => { b.hidden = !widoczne; });
      const aktywne = kluczeOrg.filter(k => aktywneOrg.has(k));
      if (!aktywne.length) return;
      for (const [klucz, warstwy] of Object.entries(warstwyKrajow)) {
        const iso = klucz.split('|')[0];
        const ikony = aktywne.filter(k => czlonekOrg(k, iso)).map(k => ORGANIZACJE[k].ikona);
        if (!ikony.length) continue;
        // Kilka ikon jednego kraju układamy obok siebie (do 3 w rzędzie)
        const n = ikony.length;
        const wiersze = Math.ceil(n / 3);
        const html = ikony.map((ikona, i) => {
          const w = Math.floor(i / 3);
          const wWierszu = Math.min(3, n - w * 3);
          const x = ((i % 3) - (wWierszu - 1) / 2) * 1.08;
          const y = (w - (wiersze - 1) / 2) * 1.08;
          return `<span class="ikona-org" style="left:calc(var(--r, 16px) * ${x});top:calc(var(--r, 16px) * ${y})">${ikona}</span>`;
        }).join('');
        for (const l of warstwy) {
          const c = srodekWarstwy(l);
          if (!c) continue;
          L.marker(c, { interactive: false, keyboard: false, icon: L.divIcon({ className: 'ikona-wrap', iconSize: [0, 0], html }) }).addTo(grupaIkon);
        }
      }
    }

    const rozmiarIkon = () => map.getContainer().style.setProperty('--r', `${Math.min(34, 14 + (map.getZoom() - 2) * 5)}px`);
    map.on('zoomend', rozmiarIkon);
    rozmiarIkon();

    // k = klucz organizacji (przełącza ją), null = wyłącz wszystkie, '*' = włącz / wyłącz wszystkie
    function ustawOrg(k) {
      if (k === null) aktywneOrg.clear();
      else if (k === '*') {
        if (aktywneOrg.size === kluczeOrg.length) aktywneOrg.clear();
        else kluczeOrg.forEach(x => aktywneOrg.add(x));
      } else if (aktywneOrg.has(k)) aktywneOrg.delete(k);
      else aktywneOrg.add(k);

      listaOrg.querySelectorAll('.warstwa-btn[data-org]').forEach(b => {
        const klucz = b.dataset.org;
        const wlaczony = klucz === '*'
          ? kluczeOrg.length > 0 && aktywneOrg.size === kluczeOrg.length
          : klucz ? aktywneOrg.has(klucz) : aktywneOrg.size === 0;
        b.classList.toggle('aktywny', wlaczony);
      });
      odswiezIkony();
    }

    const przyciskWarstwy = (ikona, nazwa, wlasciwosci = {}, ile = null) => el('button', { className: 'btn warstwa-btn', ...wlasciwosci },
      el('span', { className: 'ik', textContent: ikona }), nazwa, ile != null && el('small', { textContent: ile, dataset: { licznik: wlasciwosci.dataset?.org ?? '' } }));

    if (!kluczeOrg.length && !cfg.warstwyDanych.length && !cfg.szlaki && !cfg.organizacjePlik && !cfg.warstwyObiektow) {
      if (cfg.potencjal) $('warstwy-przycisk').hidden = true;     // w rogu zostaje sam przycisk „📊 Potencjał”
      else $('warstwy').hidden = true;
    }
    const zbudujPrzyciskiOrg = () => {
      if (!kluczeOrg.length) return;
      const przyciski = [{ k: null, ikona: '✕', nazwa: 'Wyłącz wszystkie' }];
      if (kluczeOrg.length > 1) przyciski.push({ k: '*', ikona: '✔', nazwa: 'Włącz wszystkie' });
      przyciski.push(...kluczeOrg.map(k => ({ k, ikona: ORGANIZACJE[k].ikona, nazwa: ORGANIZACJE[k].nazwa, ile: liczbaCzlonkow(k) })));
      listaOrg.prepend(...przyciski.map(o => przyciskWarstwy(o.ikona, o.nazwa, { dataset: { org: o.k ?? '' }, onclick: () => ustawOrg(o.k) }, o.ile)));
      ustawOrg(null);
    };
    if (cfg.organizacjePlik) {
      // Organizacje z pliku (członkostwo w latach) – dopisywane do wbudowanych
      pobierzJson(cfg.organizacjePlik).then(lista => {
        for (const [k, o] of Object.entries(lista)) {
          if (cfg.organizacjeZPliku && !cfg.organizacjeZPliku.includes(k)) continue;   // mapa bierze tylko wybrane organizacje
          ORGANIZACJE[k] = o;   // plik ma pierwszeństwo przed wbudowaną listą o tym samym kluczu
          if (!kluczeOrg.includes(k)) kluczeOrg.push(k);
        }
        zbudujPrzyciskiOrg();
      }).catch(e => console.warn(`Nie wczytano organizacji ${cfg.organizacjePlik}:`, e.message));
    } else zbudujPrzyciskiOrg();

    // ---------- Warstwy obiektów (cfg.warstwyObiektow, np. gospodarka) ----------
    // Plik: { warstwy: [{ id, nazwa, ikona, grupa, opis, etykiety }], obiekty: [...] } – obiekty jak w plikach lat
    // (znaczniki i ruchy) z polem "warstwa" = id warstwy. Przełączniki są w menu „Warstwy” pod nagłówkiem grupy,
    // z liczbą obiektów w bieżącym roku (warstwa bez obiektów w danym roku jest ukryta). Stan zapamiętuje przeglądarka.
    const obiektyWarstw = () => [...gotoweZnaczniki, ...gotoweKsztalty].filter(s => s.warstwa);
    function odswiezPrzyciskiWarstwObiektow() {
      if (!przyciskiWarstwObiektow.size) return;
      const ile = new Map();
      for (const s of obiektyWarstw()) if (wRoku(s)) ile.set(s.warstwa, (ile.get(s.warstwa) ?? 0) + 1);
      const widoczne = new Set();                  // grupy, które mają obiekty w bieżącym roku
      for (const [id, b] of przyciskiWarstwObiektow) {
        if (id.startsWith('*')) continue;
        const n = ile.get(id) ?? 0;
        b.querySelector('small').textContent = n;
        b.hidden = n === 0;
        b.classList.toggle('aktywny', aktywneWarstwyObiektow.has(id));
        if (n) widoczne.add(grupaWarstwy(id));
      }
      for (const [id, b] of przyciskiWarstwObiektow) {
        if (!id.startsWith('*')) continue;
        b.classList.toggle('aktywny', warstwyGrupy(id.slice(1)).every(x => aktywneWarstwyObiektow.has(x)));
        b.hidden = !widoczne.has(id.slice(1));
      }
      listaOrg.querySelectorAll('.warstwy-grupa').forEach(n => { n.hidden = !widoczne.has(n.textContent); });
    }
    const grupaWarstwy = id => WARSTWY_OBIEKTOW.get(id)?.grupa ?? 'Warstwy';
    const warstwyGrupy = g => [...WARSTWY_OBIEKTOW.keys()].filter(id => grupaWarstwy(id) === g);
    function ustawWarstweObiektow(id) {
      if (id.startsWith('*')) {
        const ids = warstwyGrupy(id.slice(1));
        if (ids.every(x => aktywneWarstwyObiektow.has(x))) ids.forEach(x => aktywneWarstwyObiektow.delete(x));
        else ids.forEach(x => aktywneWarstwyObiektow.add(x));
      } else if (aktywneWarstwyObiektow.has(id)) aktywneWarstwyObiektow.delete(id);
      else aktywneWarstwyObiektow.add(id);
      pamiec.zapisz(`${KLUCZ}-warstwy-obiektow`, [...aktywneWarstwyObiektow]);
      odswiezPrzyciskiWarstwObiektow();
      przerysujObiekty();
    }
    if (cfg.warstwyObiektow) {
      const pliki = [cfg.warstwyObiektow].flat();
      warstwyObiektowGotowe = Promise.all(pliki.map(plik => pobierzJson(plik)
        .catch(e => { console.warn(`Nie wczytano warstw obiektów ${plik}:`, e.message); return null; }))).then(wczytane => {
        const defs = wczytane.flatMap(dane => dane?.warstwy ?? []).filter(w => w?.id);
        for (const w of defs) WARSTWY_OBIEKTOW.set(w.id, w);
        if (cfg.warstwyObiektowWlaczone && !Array.isArray(zapisaneWarstwyObiektow)) defs.forEach(w => aktywneWarstwyObiektow.add(w.id));
        // warstwa z polem "wlaczona": true włącza się sama jeden raz w każdej przeglądarce (także z zapisanym już wyborem warstw)
        const poznane = pamiec.czytaj(`${KLUCZ}-warstwy-poznane`, []);
        const nowe = defs.filter(w => w.wlaczona && !poznane.includes(w.id)).map(w => w.id);
        if (nowe.length) {
          nowe.forEach(id => aktywneWarstwyObiektow.add(id));
          pamiec.zapisz(`${KLUCZ}-warstwy-poznane`, [...poznane, ...nowe]);
          pamiec.zapisz(`${KLUCZ}-warstwy-obiektow`, [...aktywneWarstwyObiektow]);
        }
        wczytane.forEach((dane, i) => dodajGotowe((dane?.obiekty ?? []).filter(o => WARSTWY_OBIEKTOW.has(o.warstwa)), sciezkaDanych(pliki[i])));
        // przełączniki zapamiętane dla warstw, których już nie ma w plikach, są pomijane (chyba że któregoś pliku nie wczytano)
        if (wczytane.every(Boolean)) for (const id of [...aktywneWarstwyObiektow]) if (!WARSTWY_OBIEKTOW.has(id)) aktywneWarstwyObiektow.delete(id);
        for (const g of new Set(defs.map(w => w.grupa ?? 'Warstwy'))) {
          listaOrg.append(el('div', { className: 'warstwy-grupa', textContent: g }));
          if (warstwyGrupy(g).length > 1) {
            const b = przyciskWarstwy('✔', `Cała warstwa „${g}”`, { onclick: () => ustawWarstweObiektow(`*${g}`), title: 'Włącz / wyłącz wszystkie warstwy tej grupy' });
            przyciskiWarstwObiektow.set(`*${g}`, b);
            listaOrg.append(b);
          }
          for (const w of defs.filter(x => (x.grupa ?? 'Warstwy') === g)) {
            // licznik bez data-licznik (ten atrybut mają liczniki organizacji)
            const b = przyciskWarstwy(w.ikona ?? '•', w.nazwa ?? w.id, { onclick: () => ustawWarstweObiektow(w.id), title: w.opis ?? '' });
            b.append(el('small', { textContent: '0' }));
            przyciskiWarstwObiektow.set(w.id, b);
            listaOrg.append(b);
          }
        }
        odswiezPrzyciskiWarstwObiektow();
        przerysujObiekty();
      }).catch(e => console.warn('Warstwy obiektów:', e.message));
    }

    // ---------- Warstwy danych (linie z plików, np. szlaki) ----------
    for (const def of cfg.warstwyDanych) {
      const grupa = L.layerGroup();
      let wczytane = null;          // obietnica wczytania (wczytujemy tylko raz)

      const wczytaj = () => (wczytane ??= pobierzJson(def.plik).then(lista => {
        for (const r of lista) {
          const kolor = r.kolor || def.kolor || '#4fc3f7';
          const grubosc = 1.2 + (r.waga || 1) * 1.1;
          for (const dx of KOPIE_WSZYSTKIE) {
            const linia = L.polyline(przesun(r.pkt, dx), {
              pane: 'dane', color: kolor, weight: grubosc, opacity: 0.85,
              lineCap: 'round', lineJoin: 'round', dashArray: r.przerywana ? '8 6' : null
            });
            linia.bindTooltip(esc(r.nazwa), { sticky: true });
            linia.bindPopup(`<b>${esc(r.nazwa)}</b>${r.opis ? `<br>${esc(r.opis)}` : ''}`);
            linia.on('mouseover', () => linia.setStyle({ weight: grubosc + 2, opacity: 1 }));
            linia.on('mouseout', () => linia.setStyle({ weight: grubosc, opacity: 0.85 }));
            grupa.addLayer(linia);
          }
        }
      }).catch(e => {
        wczytane = null;
        console.warn(`Nie wczytano warstwy ${def.plik}:`, e.message);
      }));

      const przycisk = przyciskWarstwy(def.ikona || '▬', def.nazwa, {
        onclick: async () => {
          const wlaczona = map.hasLayer(grupa);
          przycisk.classList.toggle('aktywny', !wlaczona);
          if (wlaczona) map.removeLayer(grupa);
          else { await wczytaj(); grupa.addTo(map); }
        }
      });
      listaOrg.append(przycisk);
      if (def.domyslnie) przycisk.click();
    }

    $('warstwy-przycisk').addEventListener('click', () => {
      listaOrg.hidden = !listaOrg.hidden;
      $('warstwy-przycisk').classList.toggle('otwarty', !listaOrg.hidden);
    });

    // ---------- Okno „Wyczyść dane mapy” ----------
    function oknoCzyszczenia() {
      if ($('okno-czyszczenia')) return;
      const ile = {
        punkty: stan.punkty.length,
        kraje: Object.keys(stan.kraje).length,
        tereny: stan.ksztalty.filter(s => s.typ === 'teren').length,
        strzalki: stan.ksztalty.filter(s => s.typ === 'strzalka').length,
        deportacje: stan.ksztalty.filter(s => s.typ === 'deportacja').length,
        szlaki: stan.ksztalty.filter(s => s.typ === 'szlak').length,
        zestawy: stan.zestawy.length,
        wyglad: Object.keys(stan.wyglad).length
      };
      const KATEGORIE = [
        ['punkty', '📍 Znaczniki'],
        ...(cfg.obiekty ? [['wyglad', '🔣 Wygląd gotowych znaczników i ruchów (zmiany w tej przeglądarce)']] : []),
        ['kraje', `🎨 Wypełnienia państw${podkladyWlaczone ? ` (podkład „${esc(PODKLADY[aktywnyPodklad].nazwa)}”)` : ''}`],
        ['tereny', '🗺 Obszary (zaznaczone i narysowane)'],
        ['strzalki', '⚔ Ruchy wojsk'],
        ['deportacje', '⛓ Deportacje'],
        ['szlaki', '🚢 Szlaki handlowe'],
        ...(cfg.zestawy ? [['zestawy', '🗂 Zestawy obiektów']] : [])
      ];
      const tlo = el('div', { id: 'okno-czyszczenia', className: 'modal-tlo' });
      tlo.innerHTML = `
        <div class="panel modal">
          <b class="modal-tytul">Wyczyść dane mapy</b>
          <p class="podpowiedz">Wybierz kategorie do usunięcia. Operację można cofnąć (Ctrl+Z).</p>
          ${KATEGORIE.map(([k, nazwa]) => `
            <label class="cz-opcja${ile[k] ? '' : ' puste'}">
              <input type="checkbox" data-kat="${k}"${ile[k] ? '' : ' disabled'}><span>${nazwa}</span><small>${ile[k]}</small>
            </label>`).join('')}
          <div class="stopka">
            <button class="btn" data-akcja="wszystko">Zaznacz wszystko</button>
            <button class="btn niebezp" data-akcja="usun">Usuń zaznaczone</button>
            <button class="btn" data-akcja="anuluj">Anuluj</button>
          </div>
        </div>`;
      document.body.append(tlo);

      const pola = () => [...tlo.querySelectorAll('input[data-kat]:not(:disabled)')];
      const zamknij = () => tlo.remove();
      tlo.addEventListener('click', e => {
        if (e.target === tlo) { zamknij(); return; }
        const akcja = e.target.closest('[data-akcja]')?.dataset.akcja;
        if (akcja === 'anuluj') zamknij();
        else if (akcja === 'wszystko') {
          const wszystkie = pola().every(p => p.checked);
          pola().forEach(p => { p.checked = !wszystkie; });
        } else if (akcja === 'usun') {
          const wybrane = pola().filter(p => p.checked).map(p => p.dataset.kat);
          if (wybrane.length) {
            zapamietaj();
            if (wybrane.includes('punkty')) stan.punkty = [];
            if (wybrane.includes('wyglad')) stan.wyglad = {};
            if (wybrane.includes('kraje')) stan.kraje = {};
            const TYPY = { tereny: 'teren', strzalki: 'strzalka', deportacje: 'deportacja', szlaki: 'szlak' };
            const doUsuniecia = wybrane.map(k => TYPY[k]).filter(Boolean);
            if (doUsuniecia.length) stan.ksztalty = stan.ksztalty.filter(s => !doUsuniecia.includes(s.typ));
            if (wybrane.includes('zestawy')) stan.zestawy = [];
            oczyscZestawy();
            przerysujWszystko();
          }
          zamknij();
        }
      });
    }
    $('wyczysc').addEventListener('click', oknoCzyszczenia);

    // ---------- Flagi: wyszukiwarka i siatka ----------

    function odswiezZaznaczenieFlagi() {
      const siatka = $('flagi-siatka');
      if (!siatka) return;
      const auto = $('flaga-auto').checked;
      siatka.querySelectorAll('.flaga-karta').forEach(b => b.classList.toggle('aktywny', !auto && b.dataset.id === wybranaFlaga));
    }
    function filtrujFlagi() {
      if (!FLAGI) return;
      const slowa = bezOgonkow($('flaga-szukaj').value.trim()).split(/\s+/).filter(Boolean);
      let ile = 0;
      for (const f of FLAGI.flagi) {
        const pasuje = slowa.every(s => f.szuk.includes(s));
        f.karta.hidden = !pasuje;
        if (pasuje) ile++;
      }
      $('flaga-licznik').textContent = slowa.length && !ile ? 'Brak wyników' : `${slowa.length ? 'Znaleziono: ' : 'Dostępne flagi: '}${ile || ''}`;
    }
    function wybierzFlage(id) {
      wybranaFlaga = id;
      $('flaga-auto').checked = false;
      odswiezZaznaczenieFlagi();
      zmianaStylu();
    }

    async function wczytajFlagi() {
      try {
        FLAGI = await pobierzJson(cfg.flagi.indeks);
      } catch (e) {
        console.warn('Nie wczytano flag:', e.message);
        return;
      }
      FLAGI.wg = {};
      $('flagi-siatka').append(...FLAGI.flagi.map(f => {
        FLAGI.wg[f.id] = f;
        f.szuk = bezOgonkow(`${f.nazwa} ${f.alias ?? ''}`);
        f.karta = el('button', { className: 'flaga-karta', title: f.nazwa, dataset: { id: f.id }, onclick: () => wybierzFlage(f.id) },
          el('img', { loading: 'lazy', alt: '', src: adresFlagi(f.id) }),
          el('span', { textContent: f.nazwa }));
        return f.karta;
      }));
      filtrujFlagi();
      odswiezZaznaczenieFlagi();
      // Flagi już są: przemaluj kraje i kształty, które ich używają (także flagi aneksji)
      Object.keys(warstwyKrajow).forEach(odswiezKraj);
      [...stan.ksztalty, ...gotoweKsztalty].forEach(narysujKsztalt);
    }

    if (cfg.flagi) {
      $('flaga-szukaj').addEventListener('input', filtrujFlagi);
      $('flaga-szukaj').addEventListener('keydown', e => {
        // Enter przy jednej znalezionej fladze wybiera ją
        if (e.key !== 'Enter' || !FLAGI) return;
        const widoczne = FLAGI.flagi.filter(f => !f.karta.hidden);
        if (widoczne.length === 1) wybierzFlage(widoczne[0].id);
      });
      $('flagi-wszystkie').addEventListener('click', () => {
        if (!FLAGI) return;
        if (!confirm('Każde państwo otrzyma własną flagę (we wszystkich latach). Dotychczasowe wypełnienia państw zostaną zastąpione. Operację można cofnąć (Ctrl+Z). Kontynuować?')) return;
        zapamietaj();
        const st = { ...biezacyStyl(), wzor: 'flaga', flaga: 'auto' };
        for (const gw of Object.keys(FLAGI.kraje)) stan.kraje[gw] = { ...st };
        Object.keys(warstwyKrajow).forEach(odswiezKraj);
        zapisz();
      });
      wczytajFlagi();
    }

    // ---------- Gotowe obiekty z plików (kategorie, znaczniki, obszary, ruchy wojsk, deportacje) ----------
    // cfg.obiekty to indeks: { kategorie, ksztalty, pliki: [{ od, do, plik }] }. Plik z obiektami
    // jest wczytywany dopiero wtedy, gdy wybrany rok mieści się w jego zakresie lat.
    // (Starszy format z listą "obiekty" bezpośrednio w indeksie też działa.)
    const TYP_GOTOWEGO = { ruch: 'strzalka', deportacja: 'deportacja', obszar: 'teren' };
    // plik = ścieżka pliku z obiektami (do podpowiedzi „co poprawić w pliku” przy zmianie wyglądu znacznika)
    // kwartal = numer kwartału pliku (1–4) albo null; obiekt o tym samym id z pliku innego kwartału nie jest dublowany –
    // dostaje tylko kolejny kwartał w "kwartaly" (pierwsza wczytana wersja obiektu jest tą pokazywaną)
    const gotoweWgId = new Map();
    function dodajGotowe(lista, plik = null, kwartal = null) {
      for (const o of lista) {
        if (kwartal != null) {
          const juz = gotoweWgId.get(o.id);
          if (juz) { juz.kwartaly.add(kwartal); continue; }
        }
        const wspolne = {
          kwartaly: kwartal != null ? new Set([kwartal]) : null, id: `g-${o.id}`, staly: true, zrodlo: o, kat: o.kat, nazwa: o.nazwa, opis: o.opis, rok: o.rok, rokDo: o.rokDo, panstwa: o.panstwa ?? [],
          warstwa: o.warstwa ?? null };   // warstwa = obiekt z pliku warstw (cfg.warstwyObiektow), włączany w menu „Warstwy”
        if (o.typ === 'napis') {
          // podpis na mapie (tylko z pliku warstw – patrz narysujNapisy)
          if (o.warstwa) gotoweNapisy.push({ ...wspolne, lat: o.lat, lng: o.lng, wielkosc: o.wielkosc, kolor: o.kolor, odZoomu: o.odZoomu, doZoomu: o.doZoomu });
        } else if (o.typ === 'znacznik') {
          // symbol (klucz z wspolne/symbole.js) i rozmiar – opcjonalny wygląd zamiast zwykłego kółka
          const nowy = { ...wspolne, lat: o.lat, lng: o.lng, kolor: o.kolor || '#ffd740', symbol: o.symbol || null, rozmiar: o.rozmiar, plik };
          gotoweZnaczniki.push(nowy);
          if (kwartal != null) gotoweWgId.set(o.id, nowy);
        } else if (TYP_GOTOWEGO[o.typ]) {
          const nowy = {
            ...wspolne,
            plik,
            typ: TYP_GOTOWEGO[o.typ],
            auto: o.typ === 'obszar',
            wiele: null,
            pkt: o.pkt,
            // aneksja / okupacja: obszar należy do państwa „wladca”, flaga państwa „panstwo” na środku
            zajecie: o.rodzaj && o.wladcaGw != null
              ? { rodzaj: o.rodzaj, wladca: String(o.wladcaGw), panstwo: o.panstwoGw != null ? String(o.panstwoGw) : null }
              : null,
            srodekFlagi: o.srodekFlagi,
            rodzajRuchu: o.typ === 'ruch' ? o.rodzajRuchu : undefined,   // klucz z wspolne/ruchy.js (wzór linii i grot)
            kontur: o.kontur,             // wyraźny kontur w podanym kolorze
            styl: {
              kolor: o.kolor || '#ffffff', kolor2: o.kolor2 || null, nasycenie: 100,
              krycie: o.krycie ?? 0.6, wzor: o.wzor || 'jednolity',
              grubosc: o.grubosc || 5, przerywana: Boolean(o.przerywana)
            }
          };
          gotoweKsztalty.push(nowy);
          if (kwartal != null) gotoweWgId.set(o.id, nowy);
        }
      }
    }

    const adresIndeksu = cfg.obiekty ? new URL(cfg.obiekty, location.href) : null;
    // Ścieżka pliku danych do pokazania człowiekowi: od folderu z mapami, np. „mapa-historyczna/dane/obiekty/1944.json”
    // (także dla danych innej mapy, np. „../mapa-historyczna/dane/…” w mapie historyczno-gospodarczej)
    function sciezkaDanych(wzgledna) {
      try {
        const baza = new URL('../', location.href).pathname;
        const pelna = new URL(String(wzgledna), location.href).pathname;
        return decodeURIComponent(pelna.startsWith(baza) ? pelna.slice(baza.length) : pelna.replace(/^\//, ''));
      } catch {
        return String(wzgledna);
      }
    }
    // Rodzaje gotowych obiektów wczytywanych z cfg.obiekty (cfg.gotoweTypy; null = wszystkie). Nie dotyczy warstw (cfg.warstwyObiektow).
    const gotowyDozwolony = o => !cfg.gotoweTypy || cfg.gotoweTypy.includes(o?.typ);
    const indeksGotowych = !cfg.obiekty ? Promise.resolve(null) : pobierzJson(adresIndeksu.href)
      .then(indeks => {
        GOTOWE = indeks;
        indeks.kategorie ??= [];
        for (const p of indeks.pliki ?? []) if (p.kwartal != null) for (let r = p.od; r <= p.do; r++) latyKwartalne.add(r);
        odswiezKwartaly();
        dodajGotowe((indeks.obiekty ?? []).filter(gotowyDozwolony), sciezkaDanych(cfg.obiekty));
        return indeks;
      })
      .catch(e => {
        console.warn(`Nie wczytano obiektów ${cfg.obiekty}:`, e.message);
        return null;
      });
    const plikiGotowych = new Map();       // adres pliku -> obietnica wczytania

    // rok = null: wszystkie pliki (mapa bez osi czasu)
    async function wczytajObiektyRoku(rok) {
      const indeks = await indeksGotowych;
      if (!indeks?.pliki) return;
      const pliki = indeks.pliki.filter(p => rok == null || (p.od <= rok && rok <= p.do));
      await Promise.all(pliki.map(p => {
        const adres = new URL(p.plik, adresIndeksu).href;
        if (!plikiGotowych.has(adres)) {
          plikiGotowych.set(adres, pobierzJson(adres)
            .then(dane => dodajGotowe((dane.obiekty ?? []).filter(gotowyDozwolony), sciezkaDanych(cfg.obiekty.replace(/[^/]*$/, '') + p.plik), p.kwartal ?? null))
            .catch(e => {
              plikiGotowych.delete(adres);       // przy następnej zmianie roku spróbujemy ponownie
              console.warn(`Nie wczytano obiektów ${p.plik}:`, e.message);
            }));
        }
        return plikiGotowych.get(adres);
      }));
    }
    // Mapa bez osi czasu wczytuje od razu wszystko (z osią czasu robi to wczytajRok)
    if (cfg.obiekty && !cfg.lata) wczytajObiektyRoku(null).then(przerysujObiekty);

    // ---------- Szlaki domyślne (z pliku), edytowalne w przeglądarce ----------
    const KLUCZ_ZASIANE = `${KLUCZ}-zasiane`;
    async function zasiejSzlaki() {
      if (!cfg.szlaki) return;
      const zasiane = pamiec.czytaj(KLUCZ_ZASIANE, []);
      let lista;
      try {
        lista = await pobierzJson(cfg.szlaki);
      } catch (e) {
        console.warn(`Nie wczytano szlaków ${cfg.szlaki}:`, e.message);
        return;
      }
      let dodano = false;
      for (const r of lista) {
        const id = `plik-${r.id}`;
        if (zasiane.includes(id) || znajdz(id)) continue;
        const s = {
          id, typ: 'szlak', zrodlo: 'plik', nazwa: r.nazwa, opis: r.opis || '', pkt: r.pkt,
          styl: { kolor: r.kolor || '#4fc3f7', kolor2: null, nasycenie: 100, krycie: 0.75, wzor: 'jednolity', grubosc: r.grubosc || 4, przerywana: Boolean(r.przerywana) }
        };
        stan.ksztalty.push(s);
        zasiane.push(id);
        narysujKsztalt(s);
        dodano = true;
      }
      if (dodano) {
        zapisz();
        pamiec.zapisz(KLUCZ_ZASIANE, zasiane);
      }
    }

    // ---------- Domyślne wypełnienia państw (z pliku) ----------
    // Wczytywane raz na przeglądarkę i tylko wtedy, gdy mapa nie ma jeszcze żadnych wypełnień państw.
    // Potem są zwykłymi danymi mapy: można je zmieniać i wyczyścić, a same już nie wracają.
    // Wyjątek: kody dopisane do pliku później (nieznane przy poprzednim zasiewie) dostają domyślny styl,
    // jeśli mapa ma już wypełnienia, a dla tych kodów nie ma własnego.
    const KLUCZ_KOLORY_ZASIANE = `${KLUCZ}-kolory-zasiane`;
    async function zasiejKoloryPanstw() {
      if (!cfg.koloryPanstw) return;
      const zasiane = pamiec.czytaj(KLUCZ_KOLORY_ZASIANE, false);
      let plik;
      try {
        plik = await pobierzJson(cfg.koloryPanstw);
      } catch (e) {
        if (!zasiane) console.warn(`Nie wczytano kolorów państw ${cfg.koloryPanstw}:`, e.message);
        return;
      }
      if (!plik?.kraje || typeof plik.kraje !== 'object') return;
      const kody = Object.keys(plik.kraje);
      // Starszy zapis „true” nie pamięta listy kodów: nowe są wtedy tylko te z pola „dopisane” pliku
      const znane = Array.isArray(zasiane) ? new Set(zasiane)
        : zasiane ? new Set(kody.filter(k => !(plik.dopisane ?? []).includes(k))) : null;
      pamiec.zapisz(KLUCZ_KOLORY_ZASIANE, kody);
      const mapaMaKolory = Object.keys(stan.kraje).length > 0;
      if (znane ? !mapaMaKolory : mapaMaKolory) return;
      let zmiana = false;
      // kody dopisane do pliku trafiają też do kolorów pozostałych podkładów (tych, które mają już jakieś kolory);
      // pierwszy zasiew wypełnia też puste kolory pozostałych podkładów (mapa z cfg.podkladStart innym niż „brak”)
      const zestawy = [stan.kraje, ...Object.values(stan.krajePodkladow ?? {}).filter(z => (znane ? Object.keys(z).length > 0 : !Object.keys(z).length))];
      for (const [k, st] of Object.entries(plik.kraje)) {
        if (!st || typeof st !== 'object' || znane?.has(k)) continue;
        for (const kraje of zestawy) {
          if (znane && kraje[k]) continue;
          kraje[k] = { ...st };
          zmiana = true;
        }
      }
      if (!zmiana) return;
      Object.keys(warstwyKrajow).forEach(odswiezKraj);
      zapisz();
    }

    $('szlak-nazwa')?.addEventListener('click', () => {
      const s = wybrany && znajdz(wybrany.id);
      if (s?.typ !== 'szlak') { alert('Najpierw wybierz narzędzie „Edytuj szlak” i kliknij szlak.'); return; }
      const nazwa = prompt('Nazwa szlaku:', s.nazwa || '');
      if (nazwa === null) return;
      const opis = prompt('Opis szlaku:', s.opis || '');
      zapamietaj();
      s.nazwa = nazwa.trim() || s.nazwa;
      if (opis !== null) s.opis = opis;
      narysujKsztalt(s);
      zapisz();
    });

    $('szlaki-domyslne')?.addEventListener('click', () => {
      if (!cfg.szlaki) { alert('Ta mapa nie ma domyślnych szlaków.'); return; }
      if (!confirm('Przywrócić szlaki domyślne? Zmiany w szlakach wczytanych z pliku zostaną zastąpione. Szlaki dodane przez Ciebie pozostaną bez zmian.')) return;
      zapamietaj();
      stan.ksztalty = stan.ksztalty.filter(s => s.zrodlo !== 'plik');
      pamiec.usun(KLUCZ_ZASIANE);
      przerysujWszystko();
      zasiejSzlaki();
    });

    // Przycisk w menu Warstwy: pokaż / ukryj szlaki
    if (cfg.szlaki) {
      const przycisk = przyciskWarstwy('🚢', 'Szlaki handlowe', {
        onclick: () => {
          const ukryte = map.getContainer().classList.toggle('ukryj-szlaki');
          for (const s of stan.ksztalty) {
            if (s.typ !== 'szlak') continue;
            warstwyKsztaltow.get(s.id)?.forEach(l => {
              const e = l.getElement?.();
              if (e) e.style.display = ukryte ? 'none' : '';
            });
          }
          przycisk.classList.toggle('aktywny', !ukryte);
        }
      });
      przycisk.classList.add('aktywny');
      listaOrg.append(przycisk);
    }

    // ---------- Stałe punkty z pliku tej mapy ----------
    async function wczytajPunktyMapy() {
      try {
        const punkty = await pobierzJson(cfg.dane);
        const grupa = L.layerGroup().addTo(map);
        for (const p of punkty) {
          for (const dx of KOPIE_WSZYSTKIE) {
            dodajZnacznik(grupa, [p.lat, p.lng + dx], { color: '#8b8bff', fillColor: p.kolor || '#5b5bf0', fillOpacity: 0.9, weight: 2 },
              { popup: `<b>${esc(p.nazwa)}</b><br>${esc(p.opis)}`, symbol: symbolZnany(p.symbol) ? p.symbol : null, rozmiar: +p.rozmiar || 1 });
          }
        }
      } catch (e) {
        console.warn(`Nie wczytano pliku z punktami ${cfg.dane}:`, e.message);
      }
    }

    // ---------- Panel „Zestawy” (pod panelem „Obiekty na mapie”; na telefonie pod przyciskiem Edytor) ----------
    // Lista zestawów: przełącznik (pokaż na mapie tylko obiekty włączonych zestawów), rozwinięcie z opisem,
    // akcjami i obiektami. Klik w obiekt przestawia oś czasu na jego rok, otwiera opis i przybliża mapę.
    if (cfg.zestawy) {
      const panelZ = $('panel-zestawow');
      // Szeroki ekran: pod „Obiekty na mapie” w prawej kolumnie (ta sama szerokość); telefon: pod przyciskiem Edytor, w lewej połowie
      const umiescPanelZestawow = () => ($('panele-prawe') && (cfg.interfejsAtlasu || !waskiEkran()) ? $('panele-prawe') : $('edytor')).append(panelZ);
      umiescPanelZestawow();
      matchMedia('(max-width: 760px), (max-height: 500px)').addEventListener('change', umiescPanelZestawow);
      panelZ.innerHTML = `
        <button type="button" class="po-naglowek" id="ze-naglowek" aria-expanded="true" aria-controls="ze-reszta">
          <b>🗂 Zestawy</b><span id="ze-ile"></span><span class="po-strzalka" aria-hidden="true">▾</span>
        </button>
        <div id="ze-reszta">
          <div class="po-podpowiedz">Obiekt dodasz do zestawu przyciskiem w oknie jego opisu. Włączony zestaw sprawia, że mapa pokazuje tylko jego obiekty.</div>
          <div class="po-narzedzia">
            <button type="button" class="btn" id="ze-nowy" title="Utwórz nowy, pusty zestaw">＋ Nowy</button>
            <button type="button" class="btn" id="ze-import" title="Wczytaj zestawy z pliku JSON (z eksportu zestawów)">⬆ Importuj</button>
            <button type="button" class="btn" id="ze-eksport" title="Zapisz wybrane zestawy do pliku JSON">⬇ Eksportuj</button>
          </div>
          <div class="ze-info" id="ze-tryb" hidden></div>
          <div id="ze-lista"></div>
        </div>`;
      const listaZ = $('ze-lista');
      const rozwinieteZ = new Set();         // id rozwiniętych zestawów
      let edytowany = null;                  // id zestawu w edycji, 'nowy' = tworzenie nowego
      let szkic = null;                      // wpisywane w formularzu nazwa i opis (przetrwają odświeżenie panelu)
      const lataDoczytane = new Map();       // rok -> 'wczytywanie' | 'gotowe' (pliki z obiektami spoza bieżącego roku)

      // Po otwarciu mapy zwinięty; rozwinięcie zwija panel „Obiekty na mapie” (na telefonie i w prawej kolumnie nad nim)
      const ustawZwiniecieZ = zwiniety => {
        $('ze-reszta').hidden = zwiniety;
        panelZ.classList.toggle('zwiniety', zwiniety);
        $('ze-naglowek').setAttribute('aria-expanded', String(!zwiniety));
        if (!zwiniety && (waskiEkran() || zestawyPodObiektami()) && $('po-reszta')?.hidden === false) $('po-naglowek').click();
      };
      $('ze-naglowek').addEventListener('click', () => ustawZwiniecieZ(!$('ze-reszta').hidden));
      ustawZwiniecieZ(true);

      const przyciskZ = (tekst, klik, klasa = '') => el('button', { className: `btn ${klasa}`, type: 'button', textContent: tekst, onclick: klik });
      const lataWpisu = (s, p) => {
        const od = s ? s.rok : p.rok, doRoku = s ? (s.rokDo ?? s.rok) : (p.rokDo ?? p.rok);
        return od == null ? '' : doRoku != null && doRoku !== od ? `${od}–${doRoku}` : String(od);
      };

      // Gotowe obiekty z niewczytanych jeszcze plików (inne lata): wczytanie pliku ich roku, żeby pokazać nazwę i kolor
      function doczytaj(p) {
        if (!p.id.startsWith('g-') || p.rok == null || lataDoczytane.has(p.rok)) return;
        lataDoczytane.set(p.rok, 'wczytywanie');
        wczytajObiektyRoku(p.rok).finally(() => { lataDoczytane.set(p.rok, 'gotowe'); planujOdswiezeniePanelu(); });
      }

      function zapiszFormularz() {
        const nazwa = szkic.nazwa.trim();
        if (!nazwa) { alert('Podaj nazwę zestawu.'); return; }
        zapamietaj();
        if (edytowany === 'nowy') {
          const z = nowyZestaw(nazwa, szkic.opis.trim());
          rozwinieteZ.add(z.id);
        } else {
          const z = stan.zestawy.find(x => x.id === edytowany);
          if (z) { z.nazwa = nazwa; z.opis = szkic.opis.trim(); }
        }
        edytowany = null;
        szkic = null;
        zmianaZestawow();
        odswiezZestawy();
      }
      function anulujFormularz() {
        edytowany = null;
        szkic = null;
        odswiezZestawy();
      }
      function otworzFormularz(id) {
        const z = stan.zestawy.find(x => x.id === id);
        edytowany = id;
        szkic = { nazwa: z?.nazwa ?? '', opis: z?.opis ?? '', fokus: true };
        if (z) rozwinieteZ.add(z.id);
        ustawZwiniecieZ(false);
        odswiezZestawy();
      }
      function formularzZestawu() {
        const nazwa = el('input', { type: 'text', maxLength: 100, placeholder: 'Nazwa zestawu', value: szkic.nazwa, oninput: () => { szkic.nazwa = nazwa.value; } });
        const opis = el('textarea', { rows: 3, placeholder: 'Opis (nieobowiązkowy)', value: szkic.opis, oninput: () => { szkic.opis = opis.value; } });
        const form = el('form', {
          className: 'ze-formularz',
          onsubmit: e => { e.preventDefault(); zapiszFormularz(); },
          onkeydown: e => { if (e.key === 'Escape') { e.stopPropagation(); anulujFormularz(); } }
        },
          el('b', { textContent: edytowany === 'nowy' ? 'Nowy zestaw' : 'Edycja zestawu' }), nazwa, opis,
          el('div', { className: 'ze-akcje' },
            el('button', { className: 'btn aktywny', type: 'submit', textContent: edytowany === 'nowy' ? 'Utwórz' : 'Zapisz' }),
            przyciskZ('Anuluj', anulujFormularz)));
        if (szkic.fokus) { szkic.fokus = false; setTimeout(() => nazwa.focus(), 0); }
        return form;
      }

      function usunZestaw(z) {
        if (!confirm(`Usunąć zestaw „${z.nazwa}”? Obiekty zostaną na mapie – znika tylko zestaw (operację można cofnąć: Ctrl+Z).`)) return;
        zapamietaj();
        stan.zestawy = stan.zestawy.filter(x => x.id !== z.id);
        if (widokObiektow.zestawy[z.id]) { delete widokObiektow.zestawy[z.id]; zapiszWidok(); przerysujObiekty(); }
        zmianaZestawow();
      }
      function kopiujZestaw(z) {
        zapamietaj();
        const kopia = nowyZestaw(`${z.nazwa} (kopia)`, z.opis ?? '', z.obiekty.map(p => ({ ...p })));
        rozwinieteZ.add(kopia.id);
        zmianaZestawow();
      }

      function wierszObiektu(z, p) {
        const s = znajdzObiekt(p.id);
        if (!s) doczytaj(p);
        const brak = !s && (!p.id.startsWith('g-') || lataDoczytane.get(p.rok) === 'gotowe' || p.rok == null);
        const nazwa = s ? nazwaObiektu(s) : `${p.nazwa ?? p.id.replace(/^g-/, '')}${brak ? ' (nie znaleziono)' : ''}`;
        const lata = lataWpisu(s, p);
        const wTymRoku = !cfg.lata || (s ? wRoku(s) : p.rok == null || (biezacyRok >= p.rok && biezacyRok <= (p.rokDo ?? p.rok)));
        const wiersz = el('div', {
          className: `po-wiersz ze-obiekt${wTymRoku ? '' : ' inny-rok'}`,
          title: `${nazwa}${lata ? ` · ${lata}` : ''} — kliknij, aby ${wTymRoku ? '' : 'przejść do jego roku i '}przeczytać opis`
        },
          el('span', { className: 'po-kolor', style: { background: s ? kolorObiektu(s) : '#3a4066' } }),
          el('span', { className: 'po-nazwa', textContent: nazwa }),
          lata && el('small', { textContent: lata }),
          !z.staly && el('button', {
            className: 'ze-usun', type: 'button', title: 'Usuń z zestawu', textContent: '✕',
            onclick: e => { e.stopPropagation(); usunZZestawu(z.id, [p.id]); }
          }));
        wiersz.addEventListener('click', () => przejdzDoObiektu(p));
        return wiersz;
      }

      function wezelZestawu(z) {
        if (edytowany === z.id) return formularzZestawu();
        const otwarty = rozwinieteZ.has(z.id);
        const wlaczony = Boolean(widokObiektow.zestawy[z.id]);
        const wiersz = el('div', { className: 'po-wiersz', title: z.opis || z.nazwa },
          el('span', { className: 'po-rozwin', textContent: otwarty ? '▾' : '▸' }),
          przelacznik(wlaczony, wl => przelaczZestaw(z.id, wl)),
          el('span', { className: 'po-nazwa', textContent: z.nazwa }),
          el('small', { textContent: z.obiekty.length }));
        wiersz.addEventListener('click', () => {
          if (otwarty) rozwinieteZ.delete(z.id); else rozwinieteZ.add(z.id);
          odswiezZestawy();
        });
        const dzieci = () => [
          z.opis && el('div', { className: 'ze-opis', textContent: z.opis }),
          el('div', { className: 'ze-akcje' }, ...(cfg.akcjeZestawu?.(z) ?? []), ...(z.staly
            ? [el('span', { className: 'ze-z-pliku', textContent: 'Zestaw z pliku (tylko do odczytu)' }), przyciskZ('⧉ Kopiuj do moich', () => kopiujZestaw(z))]
            : [przyciskZ('✎ Edytuj', () => otworzFormularz(z.id)), przyciskZ('⧉ Kopiuj', () => kopiujZestaw(z)), przyciskZ('🗑 Usuń', () => usunZestaw(z), 'niebezp')])),
          ...(z.obiekty.length
            ? z.obiekty.map(p => wierszObiektu(z, p))
            : [el('div', { className: 'po-pusto', textContent: 'Zestaw jest pusty. Kliknij obiekt na mapie albo na liście po prawej i użyj przycisku „Dodaj do zestawu”.' })])
        ];
        return el('div', { className: `po-wezel po-kat${wlaczony ? ' ze-wlaczony' : ''}` },
          wiersz,
          otwarty && el('div', { className: 'po-dzieci' }, ...dzieci()));
      }

      // Zestaw bez obiektów w bieżącym roku jest ukryty (na mapach bez osi lat – zawsze widoczny). Nie ukrywamy zestawu
      // w edycji, włączonego (filtruje mapę) ani własnego, który jeszcze jest pusty – inaczej nowy zestaw znikałby od razu.
      const zestawWRoku = z => z.obiekty.some(p => p.rok == null || (biezacyRok >= p.rok && biezacyRok <= (p.rokDo ?? p.rok)));
      const zestawWidoczny = z => !cfg.lata || zestawWRoku(z) || edytowany === z.id || Boolean(widokObiektow.zestawy[z.id]) || (!z.staly && !z.obiekty.length);
      const formaZestawow = n => (n === 1 ? 'zestaw' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'zestawy' : 'zestawów');

      function odswiezZestawy() {
        const przewin = listaZ.scrollTop;
        const wlasne = stan.zestawy, gotowe = gotoweZestawy();
        const wlasneWidoczne = wlasne.filter(zestawWidoczny), gotoweWidoczne = gotowe.filter(zestawWidoczny);
        const widoczne = wlasneWidoczne.length + gotoweWidoczne.length;
        const ukryte = wlasne.length + gotowe.length - widoczne;
        $('ze-ile').textContent = widoczne ? String(widoczne) : '';
        const wlaczone = trybZestawow() ? wlaczoneZestawy() : [];
        const tryb = $('ze-tryb');
        tryb.hidden = !wlaczone.length;
        if (wlaczone.length) {
          tryb.replaceChildren(
            el('span', { textContent: `Mapa pokazuje tylko obiekty z włączonych zestawów (${wlaczone.length}).` }),
            przyciskZ('Wyłącz wszystkie', wylaczZestawy));
        }
        const wezly = [];
        if (edytowany === 'nowy') wezly.push(formularzZestawu());
        if (edytowany && edytowany !== 'nowy' && !wlasne.some(z => z.id === edytowany)) { edytowany = null; szkic = null; }
        if (!wlasne.length && edytowany !== 'nowy') {
          wezly.push(el('div', { className: 'po-pusto', textContent: 'Nie masz jeszcze zestawów. Kliknij „＋ Nowy” albo otwórz opis obiektu i użyj przycisku „Dodaj do zestawu”.' }));
        }
        wezly.push(...wlasneWidoczne.map(wezelZestawu));
        if (gotoweWidoczne.length) wezly.push(el('div', { className: 'ze-grupa', textContent: 'Zestawy z plików' }), ...gotoweWidoczne.map(wezelZestawu));
        if (ukryte) wezly.push(el('div', { className: 'po-pusto', textContent: `Ukryto ${ukryte} ${formaZestawow(ukryte)} bez obiektów w ${biezacyRok} r.` }));
        listaZ.replaceChildren(...wezly.filter(Boolean));
        listaZ.scrollTop = przewin;
      }
      odswiezPanelZestawow = odswiezZestawy;

      // Eksport: okno z wyborem zestawów, plik JSON gotowy do dopisania do listy "zestawy" w indeksie obiektów
      const naId = t => bezOgonkow(t).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      function eksportujZestawy(wybrane) {
        const uzyte = new Set((GOTOWE?.zestawy ?? []).map(z => String(z.id)));
        const wlasneObiekty = new Map();
        const zestawy = wybrane.map(z => {
          let id = z.staly ? z.id.slice(2) : null;
          if (!id) {
            const baza = naId(z.nazwa) || 'zestaw';
            id = baza;
            for (let n = 2; uzyte.has(id); n++) id = `${baza}-${n}`;
          }
          uzyte.add(id);
          const obiekty = z.obiekty.map(p => {
            const s = znajdzObiekt(p.id);
            const gotowy = p.id.startsWith('g-');
            const wpis = gotowy ? { id: p.id.slice(2) } : { wlasny: p.id };
            const od = s ? s.rok : p.rok, doRoku = s ? s.rokDo : p.rokDo;
            if (od != null) wpis.rok = od;
            if (doRoku != null && doRoku !== od) wpis.rokDo = doRoku;
            wpis.nazwa = s ? nazwaObiektu(s) : (p.nazwa ?? '');
            if (!gotowy) {
              const w = stan.ksztalty.find(x => x.id === p.id) ?? stan.punkty.find(x => x.id === p.id);
              if (w) wlasneObiekty.set(w.id, w);
            }
            return wpis;
          });
          return { id, nazwa: z.nazwa, ...(z.opis ? { opis: z.opis } : {}), obiekty };
        });
        const dane = {
          wersja: 1,
          mapa: KLUCZ,
          opis: 'Zestawy obiektów. Aby dodać je do mapy na stałe, skopiuj elementy listy „zestawy” do listy „zestawy” w pliku dane/obiekty.json. ' +
            'Obiekt z plików ma „id” (id z pliku z obiektami), obiekt dodany w edytorze ma „wlasny” – jego dane są w liście „obiektyWlasne”. ' +
            'Ten plik można też wczytać przyciskiem „Importuj” w panelu zestawów.',
          zestawy,
          ...(wlasneObiekty.size ? { obiektyWlasne: [...wlasneObiekty.values()] } : {})
        };
        const nazwaPliku = zestawy.length === 1 ? `${KLUCZ}-zestaw-${zestawy[0].id}.json` : `${KLUCZ}-zestawy.json`;
        pobierzPlikJson(nazwaPliku, dane);
      }
      function oknoEksportuZestawow() {
        const zestawy = wszystkieZestawy();
        if (!zestawy.length) { alert('Nie ma jeszcze żadnych zestawów do eksportu.'); return; }
        oknoWyboru({
          id: 'okno-eksportu-zestawow',
          tytul: 'Eksportuj zestawy',
          opis: 'Zaznacz zestawy do zapisania w pliku JSON. Listę „zestawy” z tego pliku można dopisać do listy „zestawy” w pliku <code>dane/obiekty.json</code> – staną się wtedy gotowymi zestawami mapy.',
          opcje: zestawy.map(z => ({
            klucz: z.id, ile: z.obiekty.length, zaznaczona: false,
            nazwa: `${esc(z.nazwa)}${z.staly ? ' <i class="ze-z-pliku">(z pliku)</i>' : ''}`
          })),
          przycisk: '⬇ Eksportuj',
          wykonaj: idy => eksportujZestawy(zestawy.filter(z => idy.includes(z.id)))
        });
      }

      $('ze-nowy').addEventListener('click', () => otworzFormularz('nowy'));
      $('ze-import').addEventListener('click', () => $('import-plik').click());
      $('ze-eksport').addEventListener('click', oknoEksportuZestawow);
      // gotowe zestawy z indeksu: po jego wczytaniu panel i (gdy któryś jest włączony) mapa od nowa
      indeksGotowych.then(() => {
        zestawyZPliku = null;
        filtrZestawow = undefined;
        if (gotoweZestawy().some(z => widokObiektow.zestawy[z.id])) przerysujObiekty();
        else planujOdswiezeniePanelu();
      });
      odswiezZestawy();
    }

    // ---------- Przełącznik map (cfg.mapy) ----------
    // Odnośnik do innej mapy dostaje tuż przed przejściem bieżący rok (z suwaka), kwartał, środek i przybliżenie mapy
    // oraz podkład – mapa docelowa zaczyna od nich (odczyt na początku start()). Granice lat, flagi i obiekty mają w obu
    // mapach te same adresy, więc po przełączeniu przeglądarka bierze je z pamięci podręcznej.
    function adresZmianyMapy(adres) {
      const u = new URL(adres, location.href);
      const rok = cfg.lata ? Number($('rok-suwak')?.value ?? biezacyRok) : null;
      if (Number.isFinite(rok)) u.searchParams.set('rok', rok);
      if (rok === biezacyRok && kwartalnyRok() && biezacyKwartal) u.searchParams.set('kw', biezacyKwartal);
      const c = map.getCenter();
      u.searchParams.set('widok', `${c.lat.toFixed(4)},${c.lng.toFixed(4)},${map.getZoom()}`);
      if (podkladyWlaczone) u.searchParams.set('podklad', aktywnyPodklad);
      return u.href;
    }
    const odnosnikiMap = [...document.querySelectorAll('#zmiana-mapy a[data-adres]')];
    for (const a of odnosnikiMap) {
      const odswiezAdres = () => { a.href = adresZmianyMapy(a.dataset.adres); };
      // także przed otwarciem w nowej karcie (środkowy przycisk, menu kontekstowe) – adres jest już aktualny
      for (const zdarzenie of ['pointerdown', 'focus', 'mouseenter', 'contextmenu', 'click']) a.addEventListener(zdarzenie, odswiezAdres);
    }
    // następna mapa z listy (skrót klawiszowy)
    const nastepnaMapa = () => {
      const lista = (cfg.mapy ?? []).filter(m => m?.adres && m?.nazwa);
      const cel = lista[(lista.findIndex(m => m.klucz === cfg.klucz) + 1) % lista.length];
      if (cel && cel.klucz !== cfg.klucz) location.href = adresZmianyMapy(cel.adres);
    };

    // ---------- Ustawienia: legenda i skróty klawiszowe (cfg.ustawienia) ----------
    // Przycisk „⚙ Ustawienia” w nagłówku otwiera okno z linkiem do wszystkich map, legendą i listą komend z klawiszami.
    // Skrót to modyfikatory + kod fizycznego klawisza (e.code), np. "ArrowLeft", "Digit1", "Shift+KeyW" – działa tak samo
    // przy każdym układzie klawiatury. Zmienione skróty są zapamiętywane w przeglądarce ("" = komenda bez skrótu).
    // Skróty nie działają podczas pisania w polach tekstowych ani przy otwartym oknie (np. eksportu).
    if (cfg.ustawienia) {
      const KLUCZ_SKROTOW = `${KLUCZ}-skroty`;
      let zmienioneSkroty = pamiec.czytaj(KLUCZ_SKROTOW, {}) ?? {};
      const NAZWY_KLAWISZY = {
        ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Spacja', Minus: '-', Equal: '=',
        BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
        Backslash: '\\', Backquote: '`', PageUp: 'Page Up', PageDown: 'Page Down', Ctrl: 'Ctrl', Meta: 'Win/⌘'
      };
      const nazwaSkrotu = s => s.split('+').map(c => NAZWY_KLAWISZY[c] ?? c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ')).join(' + ');
      // klawisze, których używa już mapa (rysowanie, okna, cofanie)
      const ZAREZERWOWANE = new Set(['Escape', 'Enter', 'Tab', 'Shift+Tab', 'Delete', 'Backspace',
        'Ctrl+KeyZ', 'Ctrl+KeyY', 'Ctrl+Shift+KeyZ', 'Meta+KeyZ', 'Meta+KeyY', 'Meta+Shift+KeyZ']);
      function skrotZdarzenia(e) {
        if (['Control', 'Alt', 'Shift', 'Meta', 'AltGraph', 'CapsLock', 'OS'].includes(e.key)) return null;   // sam modyfikator
        return [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Meta', e.code || e.key].filter(Boolean).join('+');
      }

      // Komendy: { id, grupa, nazwa, klawisz (domyślny), wykonaj, powtarzaj (działa przy przytrzymaniu klawisza) }
      const ustawRodzaje = rodzaje => { widokObiektow.rodzaje = rodzaje; zapiszWidok(); przerysujObiekty(); };
      const KOMENDY = [];
      if (cfg.lata) {
        const rokOsi = () => +$('rok-suwak').value;
        KOMENDY.push(
          { id: 'rok-wstecz', grupa: 'Oś czasu', nazwa: 'Poprzedni rok', klawisz: 'ArrowLeft', powtarzaj: true, wykonaj: () => przejdzDoRoku?.(rokOsi() - 1) },
          { id: 'rok-dalej', grupa: 'Oś czasu', nazwa: 'Następny rok', klawisz: 'ArrowRight', powtarzaj: true, wykonaj: () => przejdzDoRoku?.(rokOsi() + 1) },
          ...RODZAJE_OBIEKTOW.filter(r => r.klucz !== 'szlak' || ma('szlaki')).map((r, i) => ({
            id: `rodzaj-${r.klucz}`, grupa: 'Rodzaje obiektów na mapie', nazwa: `Pokaż / ukryj: ${r.nazwa.toLowerCase()}`, klawisz: `Digit${i + 1}`,
            wykonaj: () => {
              const ukryj = widokObiektow.rodzaje[r.klucz] !== false;
              const rodzaje = { ...widokObiektow.rodzaje };
              if (ukryj) rodzaje[r.klucz] = false; else delete rodzaje[r.klucz];
              ustawRodzaje(rodzaje);
              pokazKomunikat(`${r.ikona} ${r.nazwa}: ${ukryj ? 'ukryte' : 'widoczne'}`);
            }
          })),
          { id: 'rodzaje-wlacz', grupa: 'Rodzaje obiektów na mapie', nazwa: 'Włącz wszystkie rodzaje', klawisz: 'KeyW',
            wykonaj: () => { ustawRodzaje({}); pokazKomunikat('Wszystkie rodzaje obiektów: widoczne'); } },
          { id: 'rodzaje-wylacz', grupa: 'Rodzaje obiektów na mapie', nazwa: 'Wyłącz wszystkie rodzaje', klawisz: 'Shift+KeyW',
            wykonaj: () => { ustawRodzaje(Object.fromEntries(RODZAJE_OBIEKTOW.map(r => [r.klucz, false]))); pokazKomunikat('Wszystkie rodzaje obiektów: ukryte'); } },
          { id: 'kategorie-wlacz', grupa: 'Kategorie w panelu obiektów', nazwa: 'Włącz wszystkie kategorie (przycisk „Włącz wszystko”)', klawisz: '',
            wykonaj: () => { $('po-wlacz').click(); pokazKomunikat('Wszystkie kategorie: włączone'); } },
          { id: 'kategorie-wylacz', grupa: 'Kategorie w panelu obiektów', nazwa: 'Wyłącz wszystkie kategorie (przycisk „Wyłącz wszystko”)', klawisz: '',
            wykonaj: () => { $('po-wylacz').click(); pokazKomunikat('Wszystkie kategorie: wyłączone'); } }
        );
      }
      if (cfg.zestawy) {
        KOMENDY.push({
          id: 'zestaw-dodaj', grupa: 'Zestawy', nazwa: 'Dodaj do zestawu (przy otwartym opisie obiektu)', klawisz: 'KeyD',
          wykonaj: () => {
            const menu = okno.querySelector('.oo-menu');
            if (!obiektWOknie || !menu) { pokazKomunikat('Otwórz opis obiektu, aby dodać go do zestawu'); return; }
            if (menu.hidden || menu.dataset.rodzaj !== 'dodaj') menuZestawowOkna('dodaj');
            menu.querySelector('button')?.focus();      // Enter dodaje do wskazanego zestawu, Tab przechodzi do następnego
          }
        });
      }
      if (podkladyWlaczone) {
        KOMENDY.push({
          id: 'podklad-nastepny', grupa: 'Podkład mapy', nazwa: 'Następny podkład (brak → fizyczna → fizyczna szczegółowa)', klawisz: 'KeyP',
          wykonaj: () => { nastepnyPodklad(); pokazKomunikat(`🗺 Podkład: ${PODKLADY[aktywnyPodklad].nazwa}`); }
        });
      }
      if (odnosnikiMap.length) {
        KOMENDY.push({
          id: 'mapa-nastepna', grupa: 'Mapy', nazwa: 'Przełącz mapę (przycisk pod osią czasu; ten sam rok, widok i podkład)', klawisz: 'KeyM',
          wykonaj: nastepnaMapa
        });
      }
      const skrotKomendy = k => zmienioneSkroty[k.id] ?? k.klawisz;
      opisSkrotu = id => { const k = KOMENDY.find(x => x.id === id); return k && skrotKomendy(k) ? nazwaSkrotu(skrotKomendy(k)) : ''; };

      // Krótki komunikat u góry ekranu (np. „📍 Znaczniki: ukryte”)
      const komunikat = el('div', { id: 'komunikat-skrotu', className: 'panel', role: 'status', hidden: true });
      document.body.append(komunikat);
      let czasKomunikatu = null;
      function pokazKomunikat(tekst) {
        komunikat.textContent = tekst;
        komunikat.hidden = false;
        clearTimeout(czasKomunikatu);
        czasKomunikatu = setTimeout(() => { komunikat.hidden = true; }, 1600);
      }

      // Podpowiedzi przy przyciskach osi czasu i przy rodzajach obiektów
      function odswiezPodpowiedziSkrotow() {
        if (cfg.lata) {
          const s = id => (opisSkrotu(id) ? ` (${opisSkrotu(id)})` : '');
          $('rok-wstecz').title = `Rok wstecz${s('rok-wstecz')}`;
          $('rok-dalej').title = `Rok naprzód${s('rok-dalej')}`;
        }
        for (const a of odnosnikiMap) {
          a.dataset.tytul ??= a.title;
          a.title = `${a.dataset.tytul}${opisSkrotu('mapa-nastepna') ? ` – skrót: ${opisSkrotu('mapa-nastepna')}` : ''}`;
        }
        odswiezPanelPodkladu();            // podpowiedź przycisku „🗺 Podkład” ze skrótem
        planujOdswiezeniePanelu();
      }
      odswiezPodpowiedziSkrotow();

      // Wykonanie komendy. Faza przechwytywania: skrót wyprzedza klawiaturę mapy Leaflet (strzałki przesuwają mapę)
      // i suwak roku (strzałki zmieniają rok o jeden – bez podwójnego kroku).
      const pisanie = t => t.isContentEditable || ['TEXTAREA', 'SELECT'].includes(t.tagName)
        || (t.tagName === 'INPUT' && !['range', 'checkbox', 'radio', 'button', 'color'].includes(t.type))
        || (t.tagName === 'INPUT' && Boolean(t.closest('.pk-panel')));   // suwaki panelu podkładu: strzałki przesuwają suwak, nie rok
      document.addEventListener('keydown', e => {
        if (pisanie(e.target) || document.querySelector('.modal-tlo')) return;
        const s = skrotZdarzenia(e);
        const k = s && KOMENDY.find(x => skrotKomendy(x) === s);
        if (!k) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat && !k.powtarzaj) return;
        k.wykonaj();
      }, true);

      // ----- Legenda (zakładka okna ustawień) -----
      // Budowana z gotowych obiektów mapy, więc pokazuje kolory, które naprawdę są na mapie: ruchy wojsk (kolor =
      // strona), deportacje (kolor = sprawca), kolonie i państwa zależne (kolor = państwo, od którego zależą),
      // znaczniki (opisy kolorów z indeksu obiektów: "legenda": { "znaczniki": { "#rrggbb": "opis" } }), a do tego
      // style terytoriów przejętych i symbole znaczników. Zakres: bieżący rok albo wszystkie lata.
      const kolorLegendy = k => (/^#[0-9a-f]{6}$/i.test(String(k ?? '').trim()) ? String(k).trim().toLowerCase() : null);
      // Nazwy stron i państw w legendzie są ogólne: bez nawiasów z dopiskami („III Rzesza (Wehrmacht, Heer)” → „III Rzesza”),
      // bez dopisków typu „wsparcie Turcji” czy „i pozostali alianci”, z rozbiciem „A i B” / „A; B” na osobne nazwy i ze
      // zrównaniem nazw tego samego państwa („USA”, „US Army” → „Stany Zjednoczone”), więc każde państwo jest wypisane raz.
      const NAZWY_Z_I = ['Bośnia i Hercegowina', 'Trynidad i Tobago', 'Antigua i Barbuda', 'Saint Kitts i Nevis', 'Saint Vincent i Grenadyny',
        'Turks i Caicos', 'Wyspy Świętego Tomasza i Książęca', 'Wallis i Futuna', 'Saint-Pierre i Miquelon', 'Sint Eustatius i Saba'];
      const ZAMIANY_NAZW = new Map(Object.entries({
        'Stany Zjednoczone': ['USA', 'US Army', 'U.S. Army', 'US Navy', 'US Army Air Forces', 'USAAF', 'US Marine Corps'],
        'Wielka Brytania': ['Zjednoczone Królestwo', 'Wspólnota Brytyjska', 'Indie Brytyjskie', 'Royal Navy', 'Royal Air Force', 'RAF', 'Royal Marines', 'British Army'],
        'III Rzesza': ['Wehrmacht', 'Heer', 'Luftwaffe', 'Kriegsmarine', 'Waffen-SS', 'SS', 'Volkssturm'],
        'ZSRR': ['Armia Czerwona', 'NKWD', 'Flota Czarnomorska', 'Flota Północna'],
        'Japonia': ['Cesarstwo Japonii', 'Cesarska Marynarka Wojenna', 'Cesarska Armia Japońska'],
        'Polska': ['RP', 'Rzeczpospolita Polska', 'II Rzeczpospolita', 'Polskie Siły Zbrojne'],
        'Włochy': ['Królestwo Włoch'], 'Węgry': ['Królestwo Węgier'], 'Rumunia': ['Królestwo Rumunii'], 'Bułgaria': ['Królestwo Bułgarii'],
        'Grecja': ['Królestwo Grecji'], 'Jugosławia': ['Królestwo Jugosławii'], 'Norwegia': ['Królestwo Norwegii'], 'Dania': ['Królestwo Danii'],
        'Belgia': ['Królestwo Belgii'], 'Holandia': ['Niderlandy', 'Królestwo Niderlandów'], 'Finlandia': ['Republika Finlandii'],
        'Francja': ['Francja Vichy', 'Państwo Francuskie', 'Republika Francuska'], 'Australia': ['Royal Australian Navy'], 'Indie': ['Royal Indian Navy'],
        'Czechosłowacja': ['Czecho-Słowacja', 'Republika Czechosłowacka'], 'Słowacja': ['Państwo Słowackie', 'Republika Słowacka'],
        'Estonia': ['Republika Estońska'], 'Łotwa': ['Republika Łotewska'], 'Litwa': ['Republika Litewska'], 'Boliwia': ['Republika Boliwii'],
        'Indonezja': ['Republika Indonezji'], 'Irak': ['Królestwo Iraku'], 'Tajlandia': ['Królestwo Tajlandii'], 'Etiopia': ['Cesarstwo Etiopii'],
        'Niezależne Państwo Chorwackie': ['Niepodległe Państwo Chorwackie', 'NDH'], 'Ukraińska Powstańcza Armia': ['UPA'],
        'Żydowska Organizacja Bojowa': ['ŻOB'], 'Wspólnota Narodów': ['Commonwealth']
      }).flatMap(([ogolna, formy]) => formy.map(f => [f.toLowerCase(), ogolna])));
      const OGOLNE_SLOWA = new Set(['Zarząd', 'Rząd', 'Władze', 'Siły', 'Wojska', 'Administracja', 'Mocarstwa', 'Państwa']);
      const SLOWO_NAZWY = /^(?:[A-ZĄĆĘŁŃÓŚŹŻ0-9]|(?:de|von|van|of|the|del|la|le|al|el|bin|ibn)$)/;
      const jestNazwa = t => t.split(' ').every(w => SLOWO_NAZWY.test(w));
      const bezNawiasow = t => {
        let w = String(t ?? '');
        for (let p; p !== w;) { p = w; w = w.replace(/\([^()]*\)/g, ' '); }
        return w.replace(/[()]/g, ' ').replace(/\s+/g, ' ').replace(/\s+([,;])/g, '$1').trim();
      };
      function ogolneNazwy(tekst) {
        const czysty = bezNawiasow(tekst).replace(/^[,;\s]+|[,;\s]+$/g, '');
        if (!czysty) return [];
        let t = czysty;
        for (const n of NAZWY_Z_I) t = t.split(n).join(n.replace(/ i /g, '\u0001'));
        const wynik = new Map();
        const dodaj = n => {
          n = n.replace(/\u0001/g, ' i ').replace(/\s+/g, ' ').trim();
          const ogolna = n ? (ZAMIANY_NAZW.get(n.toLowerCase()) ?? n) : '';
          if (ogolna && !wynik.has(ogolna.toLowerCase())) wynik.set(ogolna.toLowerCase(), ogolna);
        };
        for (const seg of t.split(/\s*[;,]\s*/)) {
          if (!/^[A-ZĄĆĘŁŃÓŚŹŻ0-9]/.test(seg)) continue;          // „wsparcie Turcji”, „żydowscy więźniowie” – dopiski, nie nazwy stron
          const czesci = seg.split(/ (?:i|oraz) /);
          let biezaca = czesci[0];
          for (const c of czesci.slice(1)) {
            if (jestNazwa(biezaca) && jestNazwa(c)) { dodaj(biezaca); biezaca = c; }                                        // „III Rzesza i Włochy”
            else if (jestNazwa(biezaca) && !OGOLNE_SLOWA.has(biezaca) && /^[a-ząćęłńóśźż]/.test(c)) break;                   // „Kanada i alianci” – dopisek
            else biezaca += ` i ${c}`;
          }
          dodaj(biezaca);
        }
        return wynik.size ? [...wynik.values()] : [czysty.replace(/\u0001/g, ' i ')];
      }

      // [{ kolor, ile, nazwy: [od najczęstszej] }], od najczęstszego koloru; nazwa(s) to tekst albo lista nazw.
      // surowa(s) (opcjonalna) to pełny opis z danych: gdy dwa kolory dostałyby w legendzie identyczny tekst
      // (np. „Francja (Vichy)” i „Francja (władze w Algierze)”), wiersze dostają najczęstszy pełny opis, żeby dało się je odróżnić.
      function grupujKolory(lista, kolor, nazwa, surowa = null) {
        const grupy = new Map();
        for (const s of lista) {
          const k = kolorLegendy(kolor(s));
          if (!k) continue;
          const g = grupy.get(k) ?? { kolor: k, ile: 0, nazwy: new Map(), surowe: new Map() };
          g.ile++;
          for (const n of [nazwa(s)].flat()) if (n) g.nazwy.set(n, (g.nazwy.get(n) ?? 0) + 1);
          const r = surowa?.(s);
          if (r) g.surowe.set(r, (g.surowe.get(r) ?? 0) + 1);
          grupy.set(k, g);
        }
        const najczestsze = m => [...m].sort((a, b) => b[1] - a[1]).map(([n]) => n);
        const wynik = [...grupy.values()].sort((a, b) => b.ile - a.ile)
          .map(g => ({ kolor: g.kolor, ile: g.ile, nazwy: najczestsze(g.nazwy), surowe: najczestsze(g.surowe) }));
        if (!surowa) return wynik;
        // Ten sam tekst w kilku kolorach: gdy mają ten sam pełny opis – jeden wiersz (liczby się sumują, kolor najliczniejszej
        // grupy); gdy opisy się różnią – każdy wiersz dostaje swój pełny opis
        const poTekscie = new Map();
        for (const g of wynik) {
          const klucz = g.nazwy.join('\n');
          if (!poTekscie.has(klucz)) poTekscie.set(klucz, []);
          poTekscie.get(klucz).push(g);
        }
        const wiersze = [];
        for (const [klucz, grupyTekstu] of poTekscie) {
          if (!klucz || grupyTekstu.length === 1) { wiersze.push(...grupyTekstu); continue; }
          const poOpisie = new Map();
          for (const g of grupyTekstu) {
            const r = g.surowe[0] ?? '';
            if (!poOpisie.has(r)) poOpisie.set(r, []);
            poOpisie.get(r).push(g);
          }
          for (const [r, lista] of poOpisie) {
            const g = lista[0];
            g.ile = lista.reduce((n, x) => n + x.ile, 0);
            if (poOpisie.size > 1 && r) g.nazwy = [r];
            wiersze.push(g);
          }
        }
        return wiersze.sort((a, b) => b.ile - a.ile);
      }
      const WZ = 'class="lg-wz" viewBox="0 0 34 14" width="34" height="14" aria-hidden="true"';
      const PROBKI = {
        ruch: k => `<svg ${WZ}><line x1="2" y1="7" x2="24" y2="7" stroke="${k}" stroke-width="3"/><polygon points="22,1.5 33,7 22,12.5" fill="${k}"/></svg>`,
        deportacja: k => `<svg ${WZ}><g fill="${k}"><circle cx="3" cy="7" r="2"/><circle cx="10" cy="7" r="2"/><circle cx="17" cy="7" r="2"/><circle cx="24" cy="7" r="2"/></g>` +
          `<polyline points="27,2 32.5,7 27,12" fill="none" stroke="${k}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
        znacznik: k => `<svg ${WZ}><circle cx="17" cy="7" r="5.5" fill="${k}" stroke="#0c0f1f" stroke-width="1.5"/></svg>`,
        odnosnik: () => `<svg ${WZ}><line x1="4" y1="11" x2="26" y2="4" stroke="#fff" stroke-opacity=".55"/><circle cx="4" cy="11" r="2" fill="#fff" fill-opacity=".85"/><circle cx="27" cy="4" r="3.5" fill="#ffd740" stroke="#0c0f1f"/></svg>`,
        flaga: () => '<i class="lg-obszar" style="background:linear-gradient(90deg, #ffffff 33%, #3a6fd8 33% 66%, #d8362f 66%)"></i>',
        pasy: k => `<i class="lg-obszar" style="background:repeating-linear-gradient(45deg, ${k} 0 3px, ${k}40 3px 6px)"></i>`,
        pasy2: (k, k2) => `<i class="lg-obszar" style="background:repeating-linear-gradient(45deg, ${k} 0 3px, ${k2} 3px 6px)"></i>`,
        kropki: k => `<i class="lg-obszar" style="background:radial-gradient(circle at 3px 3px, ${k} 1.5px, transparent 2px) 0 0 / 6px 6px, ${k}33"></i>`,
        pelny: (k, kontur) => `<i class="lg-obszar" style="background:${k}8c${kontur ? `;border:2px solid ${kontur}` : ''}"></i>`,
        symbol: klucz => `<span class="lg-sym">${svgSymbolu(klucz, '#dfe3ff', 20)}</span>`
      };
      const wierszLegendy = (probka, tekst, ile = null, { tytul = '', klasa = '' } = {}) =>
        `<div class="lg-wiersz${klasa ? ` ${klasa}` : ''}"${tytul ? ` title="${esc(tytul)}"` : ''}>${probka}<span>${tekst}</span>${ile != null ? `<small>${ile}</small>` : ''}</div>`;
      const MAKS_NAZW = 10;
      const listaNazw = (nazwy, brak = 'bez opisu') => (nazwy.length
        ? esc(nazwy.slice(0, MAKS_NAZW).join(', ')) + (nazwy.length > MAKS_NAZW ? ` <i>i ${nazwy.length - MAKS_NAZW} innych</i>` : '')
        : `<i>${esc(brak)}</i>`);
      const sekcjaLegendy = (tytul, opis, wiersze, klasa = '') => (wiersze.length
        ? `<div class="lg-sekcja"><b>${tytul}</b>${opis ? `<p class="podpowiedz-mala">${opis}</p>` : ''}<div class="${klasa}">${wiersze.join('')}</div></div>`
        : '');

      function legendaHtml(wszystkieLata) {
        const wZakresie = s => wszystkieLata || wRoku(s);
        const z = s => s.zrodlo ?? {};
        const ksztalty = gotoweKsztalty.filter(s => !s.warstwa && wZakresie(s));   // obiekty warstw (gospodarka) mają własne menu
        const obszary = ksztalty.filter(s => s.typ === 'teren');
        const rodzajZajecia = s => s.zajecie?.rodzaj ?? z(s).rodzaj ?? null;
        // Obszar zdobyty w ciągu roku, ale utracony przed jego końcem ("utracone": true): fioletowe pasy, osobna sekcja legendy
        const utracone = s => z(s).utracone === true;
        // Państwo nieuznane lub obszar de facto ("nieuznane": true): czerwono-żółte pasy, osobna sekcja legendy
        const nieuznane = s => z(s).nieuznane === true;
        const wolne = obszary.filter(s => !rodzajZajecia(s) && !utracone(s) && !nieuznane(s));
        const wzorObszaru = s => s.styl?.wzor ?? 'jednolity';
        const zalezne = lista => grupujKolory(lista, s => s.styl?.kolor, s => (z(s).zaleznyOd ? ogolneNazwy(z(s).zaleznyOd) : bezNawiasow(s.nazwa)), s => z(s).zaleznyOd || s.nazwa);
        const znaczniki = gotoweZnaczniki.filter(s => !s.warstwa && wZakresie(s));
        const opisyKolorow = Object.fromEntries(Object.entries(GOTOWE?.legenda?.znaczniki ?? {}).map(([k, v]) => [String(k).toLowerCase(), String(v)]));
        const nazwaKategorii = id => GOTOWE?.kategorie.find(k => k.id === id)?.nazwa ?? id;

        const ogolne = [
          wierszLegendy(PROBKI.znacznik('#ffd740'), 'znacznik wydarzenia – kliknij, aby przeczytać opis (kolor = rodzaj wydarzenia, niżej)'),
          wierszLegendy(PROBKI.odnosnik(), 'linia do prawdziwego miejsca znacznika, który został odsunięty od sąsiednich, żeby się nie zasłaniały'),
          ...(cfg.flagi ? [wierszLegendy(PROBKI.flaga(), 'państwa są wypełnione flagą obowiązującą w wybranym roku')] : [])
        ];
        const ruchy = grupujKolory(ksztalty.filter(s => s.typ === 'strzalka'), s => s.styl?.kolor, s => ogolneNazwy(z(s).strona), s => z(s).strona)
          .map(g => wierszLegendy(PROBKI.ruch(g.kolor), listaNazw(g.nazwy, 'strona nieopisana'), g.ile, { tytul: g.nazwy.join(', ') }));
        const deportacje = grupujKolory(ksztalty.filter(s => s.typ === 'deportacja'), s => s.styl?.kolor, s => ogolneNazwy(z(s).strona), s => z(s).strona)
          .map(g => wierszLegendy(PROBKI.deportacja(g.kolor), listaNazw(g.nazwy, 'sprawca nieopisany'), g.ile, { tytul: g.nazwy.join(', ') }));
        const OPISY_ZAJEC = {
          aneksja: 'aneksja całego państwa – obszar należy do państwa anektującego',
          czesc: 'aneksja części terytorium – obszar należy do państwa anektującego',
          okupacja: 'okupacja – obszar należy na mapie do okupanta'
        };
        const zajecia = Object.entries(RODZAJE_ZAJECIA).map(([klucz, r]) => {
          const ile = obszary.filter(s => rodzajZajecia(s) === klucz).length;
          return wierszLegendy(PROBKI.pelny(r.kolor, r.kontur), esc(OPISY_ZAJEC[klucz] ?? r.opis), ile, { klasa: ile ? '' : 'lg-brak' });
        });
        const zdobyteUtracone = grupujKolory(obszary.filter(utracone), s => s.styl?.kolor, s => bezNawiasow(s.nazwa))
          .map(g => wierszLegendy(PROBKI.pasy(g.kolor), listaNazw(g.nazwy), g.ile, { tytul: g.nazwy.join(', ') }));
        const listaNieuznanych = obszary.filter(s => nieuznane(s) && !rodzajZajecia(s));
        const drugiKolor = k => listaNieuznanych.find(s => kolorLegendy(s.styl?.kolor) === k)?.styl?.kolor2 || `${k}40`;
        const panstwaNieuznane = grupujKolory(listaNieuznanych, s => s.styl?.kolor, s => bezNawiasow(s.nazwa).split(' – ')[0])
          .map(g => wierszLegendy(PROBKI.pasy2(g.kolor, drugiKolor(g.kolor)), listaNazw(g.nazwy), g.ile, { tytul: g.nazwy.join(', ') }));
        const kolonie = zalezne(wolne.filter(s => wzorObszaru(s) === 'pasy'))
          .map(g => wierszLegendy(PROBKI.pasy(g.kolor), listaNazw(g.nazwy), g.ile, { tytul: g.nazwy.join(', ') }));
        const marionetki = zalezne(wolne.filter(s => wzorObszaru(s) === 'kropki'))
          .map(g => wierszLegendy(PROBKI.kropki(g.kolor), listaNazw(g.nazwy), g.ile, { tytul: g.nazwy.join(', ') }));
        const inne = zalezne(wolne.filter(s => !['pasy', 'kropki'].includes(wzorObszaru(s))))
          .map(g => wierszLegendy(PROBKI.pelny(g.kolor), listaNazw(g.nazwy), g.ile, { tytul: g.nazwy.join(', ') }));
        const koloryZnacznikow = grupujKolory(znaczniki, s => wygladZnacznika(s).kolor, s => nazwaKategorii(s.kat))
          .map(g => wierszLegendy(PROBKI.znacznik(g.kolor),
            opisyKolorow[g.kolor] ? esc(opisyKolorow[g.kolor]) : `<i>kategorie:</i> ${listaNazw(g.nazwy.slice(0, 3))}`,
            g.ile, { tytul: `Kategorie: ${g.nazwy.join(', ')}` }));

        // Symbole znaczników: cały katalog, użyte w zakresie (gotowe i własne znaczniki) – z liczbą
        const uzyte = new Map();
        for (const s of [...znaczniki, ...stan.punkty.filter(wZakresie)]) {
          const sym = wygladZnacznika(s).symbol;
          if (sym) uzyte.set(sym, (uzyte.get(sym) ?? 0) + 1);
        }
        const katalog = window.MojaMapaSymbole;
        const symbole = Object.entries(katalog?.symbole ?? {}).sort(([a], [b]) => (uzyte.get(b) ?? 0) - (uzyte.get(a) ?? 0))
          .map(([k, d]) => wierszLegendy(PROBKI.symbol(k), `${esc(d.nazwa ?? k)} <code>${esc(k)}</code>`, uzyte.get(k) ?? null,
            { tytul: d.opis ?? '', klasa: uzyte.has(k) ? 'lg-uzyty' : '' }));
        const opisSymboli = uzyte.size
          ? 'Kształt znacznika oznacza rodzaj wydarzenia, kolor – jak przy kółkach. Liczba = znaczniki z danym symbolem.'
          : 'W tym zakresie żaden znacznik nie ma jeszcze symbolu. Symbol nadasz w edytorze (Znaczniki → Edytuj znacznik) albo w pliku danych – instrukcja: wspolne/SYMBOLE.md.';

        const zakres = !cfg.lata ? 'na mapie' : wszystkieLata ? 'we wszystkich latach' : `w roku ${biezacyRok}`;
        return `
          <p class="podpowiedz-mala">Kolory gotowych obiektów użyte ${esc(zakres)}. Liczba z prawej to liczba obiektów. Własne obiekty mają kolory wybrane w edytorze.</p>
          ${sekcjaLegendy('Oznaczenia ogólne', '', ogolne)}
          ${sekcjaLegendy('⚔ Ruchy wojsk', 'Kolor strzałki to strona, która wykonuje ruch – taki sam we wszystkich latach.', ruchy)}
          ${sekcjaLegendy('⛓ Deportacje', 'Łańcuch kropek z otwartym grotem; kolor to sprawca.', deportacje)}
          ${sekcjaLegendy('🏴 Terytoria przejęte', 'Styl zależy od rodzaju zajęcia, nie od państwa – na mapie obszar staje się częścią państwa zajmującego.', zajecia)}
          ${sekcjaLegendy('🟣 Zdobyte i utracone w ciągu roku', 'Fioletowe ukośne pasy: teren zajęty w tym roku, ale utracony przed jego końcem (granice na mapie pokazują stan z końca roku).', zdobyteUtracone)}
          ${sekcjaLegendy('🟥 Państwa nieuznane i obszary de facto', 'Czerwono-żółte ukośne pasy: władze bez uznania międzynarodowego (albo uznane przez nieliczne państwa), które faktycznie kontrolowały terytorium.', panstwaNieuznane)}
          ${sekcjaLegendy('🗺 Kolonie, protektoraty, mandaty', 'Ukośne pasy w kolorze państwa, od którego terytorium zależy.', kolonie)}
          ${sekcjaLegendy('🗺 Państwa marionetkowe i satelickie', 'Kropki w kolorze państwa, od którego zależą.', marionetki)}
          ${sekcjaLegendy('🗺 Inne obszary', '', inne)}
          ${sekcjaLegendy('📍 Znaczniki – kolory', 'Kolor kółka (albo symbolu) oznacza rodzaj wydarzenia.', koloryZnacznikow)}
          ${sekcjaLegendy('🔣 Symbole znaczników', opisSymboli, symbole, 'lg-symbole')}`;
      }

      // Okno ustawień: zakładki „Legenda” i „Skróty klawiszowe” (ostatnio otwarta jest zapamiętywana)
      const KLUCZ_ZAKLADKI_USTAWIEN = `${KLUCZ}-ustawienia-zakladka`;
      let zakresLegendy = 'rok';
      let numerLegendy = 0;
      function oknoUstawien(zakladka = null) {
        if ($('okno-ustawien')) { if (zakladka) $('okno-ustawien').querySelector(`[data-akcja="zakladka"][data-cel="${zakladka}"]`)?.click(); return; }
        let czeka = null;                     // id komendy, dla której czekamy na nowy klawisz
        const tlo = el('div', { id: 'okno-ustawien', className: 'modal-tlo' });
        tlo.innerHTML = `
          <div class="panel modal modal-ustawienia" role="dialog" aria-label="Ustawienia">
            <div class="us-pasek">
              <b class="modal-tytul">⚙ Ustawienia</b>
              <button class="btn" type="button" data-akcja="zamknij" title="Zamknij (Esc)">✕</button>
            </div>
            ${gdy(cfg.menu, `<a class="btn us-link" href="${esc(cfg.menu)}">← Wszystkie mapy</a>`)}
            ${gdy(KOMENDY.length, `
              <div class="us-zakladki" role="tablist">
                <button class="btn" type="button" role="tab" data-akcja="zakladka" data-cel="legenda">🗺 Legenda</button>
                <button class="btn" type="button" role="tab" data-akcja="zakladka" data-cel="skroty">⌨ Skróty klawiszowe</button>
              </div>`)}
            <section class="us-strona" data-strona="legenda">
              ${gdy(!KOMENDY.length, '<b class="us-sekcja">🗺 Legenda</b>')}
              ${gdy(cfg.lata, `
                <div class="lg-zakres">
                  <span>Pokaż kolory użyte</span>
                  <button class="btn" type="button" data-akcja="lg-zakres" data-zakres="rok">w roku <span class="lg-rok"></span></button>
                  <button class="btn" type="button" data-akcja="lg-zakres" data-zakres="wszystko">we wszystkich latach</button>
                </div>`)}
              <div class="lg-tresc"></div>
            </section>
            ${gdy(KOMENDY.length, `
              <section class="us-strona" data-strona="skroty">
                <p class="podpowiedz">Kliknij klawisz przy komendzie i naciśnij nowy (może być z Ctrl, Alt lub Shift). Esc anuluje, ✕ usuwa skrót. Skróty nie działają podczas pisania w polach tekstowych.</p>
                <div class="us-skroty"></div>
                <p class="us-info" hidden></p>
                <div class="stopka"><button class="btn" type="button" data-akcja="domyslne">↺ Przywróć domyślne skróty</button></div>
              </section>`)}
          </div>`;
        document.body.append(tlo);
        const lista = tlo.querySelector('.us-skroty');
        const info = tlo.querySelector('.us-info');
        const pokazInfo = tekst => { if (!info) return; info.textContent = tekst; info.hidden = !tekst; };

        // Zakładki
        function pokazZakladke(cel) {
          if (!tlo.querySelector(`[data-strona="${cel}"]`)) cel = 'legenda';
          tlo.querySelectorAll('[data-strona]').forEach(s => { s.hidden = s.dataset.strona !== cel; });
          tlo.querySelectorAll('[data-akcja="zakladka"]').forEach(b => {
            b.classList.toggle('aktywny', b.dataset.cel === cel);
            b.setAttribute('aria-selected', String(b.dataset.cel === cel));
          });
          if (cel !== 'skroty' && czeka) { czeka = null; pokazInfo(''); odswiez(); }
          pamiec.zapisz(KLUCZ_ZAKLADKI_USTAWIEN, cel);
        }
        // Legenda w wybranym zakresie; „wszystkie lata” najpierw wczytuje pliki obiektów pozostałych lat
        async function pokazLegende() {
          const pole = tlo.querySelector('.lg-tresc');
          const numer = ++numerLegendy;
          const wszystkie = !cfg.lata || zakresLegendy === 'wszystko';
          tlo.querySelectorAll('[data-akcja="lg-zakres"]').forEach(b => b.classList.toggle('aktywny', b.dataset.zakres === zakresLegendy));
          tlo.querySelectorAll('.lg-rok').forEach(e => { e.textContent = biezacyRok ?? ''; });
          if (wszystkie && cfg.lata) {
            pole.innerHTML = '<p class="podpowiedz">Wczytywanie obiektów wszystkich lat…</p>';
            await wczytajObiektyRoku(null);
          }
          if (numer !== numerLegendy || !tlo.isConnected) return;   // w międzyczasie zmieniono zakres albo zamknięto okno
          pole.innerHTML = legendaHtml(wszystkie);
        }

        function odswiez() {
          if (!lista) return;
          let grupa = null;
          lista.replaceChildren(...KOMENDY.flatMap(k => {
            const s = skrotKomendy(k);
            const wiersz = el('div', { className: 'us-wiersz' },
              el('span', { textContent: k.nazwa }),
              el('button', {
                type: 'button', className: `btn us-klawisz${czeka === k.id ? ' aktywny' : s ? '' : ' brak'}`,
                textContent: czeka === k.id ? 'Naciśnij klawisz…' : s ? nazwaSkrotu(s) : 'brak',
                title: 'Kliknij i naciśnij nowy klawisz', dataset: { akcja: 'zmien', komenda: k.id }
              }),
              el('button', { type: 'button', className: 'btn us-usun', textContent: '✕', title: 'Usuń skrót', disabled: !s, dataset: { akcja: 'usun', komenda: k.id } })
            );
            const naglowekGrupy = k.grupa !== grupa && el('div', { className: 'us-grupa', textContent: k.grupa });
            grupa = k.grupa;
            return [naglowekGrupy, wiersz].filter(Boolean);
          }));
        }
        function ustawSkrot(id, s) {
          const k = KOMENDY.find(x => x.id === id);
          if (s === k.klawisz) delete zmienioneSkroty[id]; else zmienioneSkroty[id] = s;
          pamiec.zapisz(KLUCZ_SKROTOW, zmienioneSkroty);
        }

        const klawisz = e => {
          if (czeka) {
            e.preventDefault();
            e.stopPropagation();
            if (e.key === 'Escape') { czeka = null; pokazInfo(''); odswiez(); return; }
            const s = skrotZdarzenia(e);
            if (!s) return;                   // sam Ctrl / Alt / Shift – czekamy na właściwy klawisz
            if (ZAREZERWOWANE.has(s)) { pokazInfo(`Klawisza „${nazwaSkrotu(s)}” używa już mapa (rysowanie, zamykanie okien, cofanie). Wybierz inny.`); return; }
            const inna = KOMENDY.find(x => x.id !== czeka && skrotKomendy(x) === s);
            if (inna) ustawSkrot(inna.id, '');
            ustawSkrot(czeka, s);
            pokazInfo(inna ? `„${nazwaSkrotu(s)}” był przypisany do komendy „${inna.nazwa}” – ta komenda nie ma już skrótu.` : '');
            czeka = null;
            odswiez();
            odswiezPodpowiedziSkrotow();
            return;
          }
          if (e.key === 'Escape') { e.stopPropagation(); zamknij(); }
        };
        const zamknij = () => { tlo.remove(); document.removeEventListener('keydown', klawisz, true); $('ustawienia-przycisk')?.focus(); };
        document.addEventListener('keydown', klawisz, true);
        tlo.addEventListener('click', e => {
          if (e.target === tlo) { zamknij(); return; }
          const cel = e.target.closest('[data-akcja]');
          const akcja = cel?.dataset.akcja;
          if (akcja === 'zamknij') zamknij();
          else if (akcja === 'zakladka') pokazZakladke(cel.dataset.cel);
          else if (akcja === 'lg-zakres') { zakresLegendy = cel.dataset.zakres; pokazLegende(); }
          else if (akcja === 'zmien') { czeka = czeka === cel.dataset.komenda ? null : cel.dataset.komenda; pokazInfo(''); odswiez(); }
          else if (akcja === 'usun') { ustawSkrot(cel.dataset.komenda, ''); czeka = null; pokazInfo(''); odswiez(); odswiezPodpowiedziSkrotow(); }
          else if (akcja === 'domyslne') {
            zmienioneSkroty = {};
            pamiec.usun(KLUCZ_SKROTOW);
            czeka = null;
            pokazInfo('Przywrócono domyślne skróty.');
            odswiez();
            odswiezPodpowiedziSkrotow();
          }
        });
        odswiez();
        pokazZakladke(zakladka ?? pamiec.czytaj(KLUCZ_ZAKLADKI_USTAWIEN, 'legenda'));
        pokazLegende();
        tlo.querySelector('[data-akcja="zamknij"]').focus();
      }
      $('ustawienia-przycisk')?.addEventListener('click', () => oknoUstawien());
      otworzLegende = () => oknoUstawien('legenda');
    }

    // ---------- Start ----------
    if (cfg.potencjal) {                       // porównanie potencjału państw – okno w osobnym pliku wspolne/potencjal.js
      if (window.MojaMapaPotencjal) window.MojaMapaPotencjal.start({ plik: cfg.potencjal, przycisk: $('potencjal-przycisk'), rok: () => biezacyRok, flagi: cfg.flagi?.folder ?? null, klucz: KLUCZ });
      else console.warn('cfg.potencjal: index.html nie wczytuje wspolne/potencjal.js – przycisk „Potencjał” pominięty');
    }
    wczytajPodklad();
    ustawZakladke(cfg.zakladki[0]);
    odswiezBlokKolor2();
    odswiezPodgladKoloru();
    odswiezPrzyciskiHistorii();
    stan.ksztalty.forEach(narysujKsztalt);
    narysujPunkty();
    zasiejSzlaki();
    zasiejKoloryPanstw();
    if (obiektZAdresu && cfg.lata) pokazObiektZAdresu(obiektZAdresu);
    cfg.interfejsAtlasu?.({ map, cfg, widokDomyslny: USTAWIENIA_DOMYSLNE.widok });
    if (cfg.dane) wczytanieSymboli.then(wczytajPunktyMapy);    // stałe punkty mogą mieć symbole
  }

  window.MojaMapa = { start, pobierzGranice };     // pobierzGranice: też dla wspolne/kronika/kronika-mapa.js
})();
