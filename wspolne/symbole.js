// =====================================================================
//  Symbole znaczników – katalog wspólny dla wszystkich map
//
//  Znacznik z polem "symbol" (np. "symbol": "bitwa") jest na mapie
//  rysowany tym symbolem zamiast kółka. Działa tak samo jak kółko:
//  dymek z nazwą, okno z opisem, zestawy, rozsuwanie, oś czasu.
//
//  Jak zmienić wygląd symbolu albo dodać nowy – instrukcja w pliku
//  wspolne/SYMBOLE.md. W skrócie:
//    • rysunek  – kod SVG na siatce 24 × 24 (0,0 = lewy górny róg),
//    • elementy bez klasy są wypełniane kolorem znacznika,
//    • class="l"  – linia w kolorze znacznika (grubość 2),
//      class="l1" – cienka linia w kolorze znacznika (grubość 1,3),
//      class="c"  – ciemny detal (np. oczodoły czaszki, okna),
//      class="b"  – zawsze jasny detal (np. biała flaga kapitulacji),
//    • ciemny obrys wokół całego symbolu dorysowuje się sam
//      (jego kolor i grubość: wspolne/styl.css, sekcja „SYMBOLE ZNACZNIKÓW”).
//  Klucz symbolu (np. bitwa-morska) to nazwa używana w plikach danych –
//  po zmianie klucza znaczniki ze starym kluczem wrócą do kółka.
// =====================================================================
(function (katalog) {
  if (typeof module === 'object' && module.exports) module.exports = katalog;   // Node (narzędzia, np. sprawdz.js)
  else window.MojaMapaSymbole = katalog;                                         // przeglądarka (silnik.js)
})({
  // Wielkość symbolu na mapie w pikselach przy "rozmiar": 1 (zwykłe kółko ma ok. 16 px)
  rozmiar: 24,

  // Grupy w edytorze – w tej kolejności (symbol bez grupy trafia do „Inne”)
  grupy: [
    { id: 'wojsko', nazwa: 'Działania zbrojne' },
    { id: 'polityka', nazwa: 'Polityka i dyplomacja' },
    { id: 'represje', nazwa: 'Zbrodnie i represje' },
    { id: 'gospodarka', nazwa: 'Gospodarka i zasoby' },
    { id: 'ludy', nazwa: 'Ludy i kultura' },
    { id: 'inne', nazwa: 'Inne' }
  ],

  symbole: {
    // ---------- Działania zbrojne ----------
    'bitwa': {
      nazwa: 'Bitwa', grupa: 'wojsko', opis: 'skrzyżowane miecze',
      rysunek: `
        <path d="M7.5 18.7 L20.06 6.13 L20.8 3.2 L17.87 3.94 L5.3 16.5 Z"/>
        <path d="M18.7 16.5 L6.13 3.94 L3.2 3.2 L3.94 6.13 L16.5 18.7 Z"/>
        <path class="l" d="M3.3 15.3 L8.7 20.7 M20.7 15.3 L15.3 20.7 M6.4 17.6 L3.4 20.6 M17.6 17.6 L20.6 20.6"/>
        <circle cx="2.7" cy="21.3" r="1.5"/><circle cx="21.3" cy="21.3" r="1.5"/>`
    },
    'oblezenie': {
      nazwa: 'Oblężenie', grupa: 'wojsko', opis: 'twierdza w przerywanym pierścieniu oblegających',
      rysunek: `
        <circle class="l" cx="12" cy="12" r="9.6" stroke-dasharray="3.2 2.2"/>
        <path d="M7.5 16.5 V10 L9.5 8.2 V10 H10.8 V7 L12 5.8 L13.2 7 V10 H14.5 V8.2 L16.5 10 V16.5 Z"/>`
    },
    'okrazenie': {
      nazwa: 'Okrążenie / kocioł', grupa: 'wojsko', opis: 'strzałki zbiegające się do okrążonych wojsk',
      rysunek: `
        <path d="M12 5.6 L9.73 1.34 L14.27 1.34 Z M16.53 7.47 L17.94 2.86 L21.14 6.06 Z M18.4 12 L22.66 9.73 L22.66 14.27 Z M16.53 16.53 L21.14 17.94 L17.94 21.14 Z M12 18.4 L14.27 22.66 L9.73 22.66 Z M7.47 16.53 L6.06 21.14 L2.86 17.94 Z M5.6 12 L1.34 14.27 L1.34 9.73 Z M7.47 7.47 L2.86 6.06 L6.06 2.86 Z"/>
        <circle cx="12" cy="12" r="3.6"/>`
    },
    'twierdza': {
      nazwa: 'Twierdza / zamek', grupa: 'wojsko', opis: 'umocnienia, twierdza, zamek',
      rysunek: `
        <path d="M2.5 21.5 V3.5 H4.5 V5.5 H6 V3.5 H8 V9 H9.5 V7.5 H11.2 V9 H12.8 V7.5 H14.5 V9 H16 V3.5 H18 V5.5 H19.5 V3.5 H21.5 V21.5 Z"/>
        <path class="c" d="M9.5 21.5 V16.5 A2.5 2.5 0 0 1 14.5 16.5 V21.5 Z M4.6 10 H6 V12.6 H4.6 Z M18 10 H19.4 V12.6 H18 Z"/>`
    },
    'bitwa-morska': {
      nazwa: 'Bitwa morska / okręt', grupa: 'wojsko', opis: 'okręt wojenny na falach',
      rysunek: `
        <path d="M1.5 14.2 H22.5 L19.5 19 H4.5 Z"/>
        <path d="M6.5 14.2 V10.8 H16.5 V14.2 Z M9 10.8 V7.8 H13 V10.8 Z M14 10.8 V8 H16 V10.8 Z"/>
        <path d="M16.5 11.8 H21.2 V13.1 H16.5 Z M2.8 11.8 H6.5 V13.1 H2.8 Z"/>
        <path class="l" d="M11 7.8 V3.4"/>
        <path class="l1" d="M1.5 21.8 q2.625 -1.6 5.25 0 t5.25 0 t5.25 0 t5.25 0"/>`
    },
    'zatopienie': {
      nazwa: 'Zatopienie okrętu', grupa: 'wojsko', opis: 'tonący okręt',
      rysunek: `
        <g transform="translate(0 -2) rotate(-28 12 14)">
          <path d="M3 14.5 H21 L18.5 18.5 H5.5 Z"/>
          <path d="M7.5 14.5 V11.5 H15 V14.5 Z M10 11.5 V8.5 H12.5 V11.5 Z"/>
        </g>
        <path class="l" d="M1.5 19.5 q2.625 -2 5.25 0 t5.25 0 t5.25 0 t5.25 0"/>`
    },
    'lotnictwo': {
      nazwa: 'Lotnictwo / bitwa powietrzna', grupa: 'wojsko', opis: 'samolot',
      rysunek: `
        <path d="M12 1.8 C13 1.8 13.6 2.8 13.6 4.4 V9 L22.2 13.2 V15.3 L13.6 12.8 V17.8 L16.6 19.9 V21.6 L12 20.4 L7.4 21.6 V19.9 L10.4 17.8 V12.8 L1.8 15.3 V13.2 L10.4 9 V4.4 C10.4 2.8 11 1.8 12 1.8 Z"/>`
    },
    'nalot': {
      nazwa: 'Nalot / bombardowanie', grupa: 'wojsko', opis: 'spadająca bomba lotnicza',
      rysunek: `
        <path d="M12 22.5 C9.6 21 8.4 18 8.4 14.6 C8.4 11.6 9.4 9.4 10.6 8.2 H13.4 C14.6 9.4 15.6 11.6 15.6 14.6 C15.6 18 14.4 21 12 22.5 Z"/>
        <path d="M11 5.8 H13 V8.6 H11 Z M8.2 1.5 H15.8 L13.8 6.2 H10.2 Z"/>
        <path class="c" d="M8.6 12.6 H15.4 V13.8 H8.6 Z"/>`
    },
    'wybuch': {
      nazwa: 'Wybuch / eksplozja', grupa: 'wojsko', opis: 'gwiazda wybuchu z jasnym środkiem',
      rysunek: `
        <path d="M12 0.8 L13.61 7.05 L16.94 5.2 L16.21 8.94 L22.08 8.72 L17.2 12 L19.61 14.47 L16.21 15.06 L18.7 21.22 L13.61 16.95 L12 20.8 L10.39 16.95 L6 20.25 L7.79 15.06 L4.58 14.41 L6.8 12 L1.54 8.6 L7.79 8.94 L6.95 5.04 L10.39 7.05 Z"/>
        <path class="b" d="M12.78 6.45 L13.14 9.66 L15.06 8.83 L14.3 10.78 L17.32 11.06 L14.57 12.36 L15.77 13.84 L13.87 13.81 L14.72 17.12 L12.45 14.56 L11.37 16.46 L10.86 14.34 L8.39 15.74 L9.7 13.22 L7.96 12.71 L9.43 11.64 L6.97 9.55 L10.13 10.19 L9.93 8.12 L11.55 9.44 Z"/>`
    },
    'desant': {
      nazwa: 'Desant spadochronowy', grupa: 'wojsko', opis: 'spadochron',
      rysunek: `
        <path d="M2.5 11 A9.5 9 0 0 1 21.5 11 A3.17 2.2 0 0 0 15.17 11 A3.17 2.2 0 0 0 8.83 11 A3.17 2.2 0 0 0 2.5 11 Z"/>
        <path class="l1" d="M3 11.5 L10.5 18 M12 11.6 V18 M21 11.5 L13.5 18"/>
        <path d="M9.8 17.6 H14.2 V22 H9.8 Z"/>`
    },
    'kotwica': {
      nazwa: 'Port / desant morski', grupa: 'wojsko', opis: 'kotwica: port, baza floty, lądowanie z morza',
      rysunek: `
        <circle class="l" cx="12" cy="4.6" r="2.3"/>
        <path class="l" d="M12 6.9 V21 M7.8 9.6 H16.2 M4.2 14.2 C4.8 18.6 8.2 21 12 21 C15.8 21 19.2 18.6 19.8 14.2"/>
        <path d="M2.2 15.6 L4.2 12 L6.4 15.2 Z M21.8 15.6 L19.8 12 L17.6 15.2 Z"/>`
    },
    'atom': {
      nazwa: 'Broń jądrowa', grupa: 'wojsko', opis: 'znak promieniowania: wybuch atomowy, próba jądrowa',
      rysunek: `
        <path d="M13.8 8.88 L17.3 2.82 A10.6 10.6 0 0 1 22.6 12 L15.6 12 A3.6 3.6 0 0 0 13.8 8.88 Z M8.4 12 L1.4 12 A10.6 10.6 0 0 1 6.7 2.82 L10.2 8.88 A3.6 3.6 0 0 0 8.4 12 Z M13.8 15.12 L17.3 21.18 A10.6 10.6 0 0 1 6.7 21.18 L10.2 15.12 A3.6 3.6 0 0 0 13.8 15.12 Z"/>
        <circle cx="12" cy="12" r="2.1"/>`
    },
    'partyzanci': {
      nazwa: 'Partyzantka / ruch oporu', grupa: 'wojsko', opis: 'drzewo (las) – działania partyzanckie',
      rysunek: `
        <path d="M12 1.5 L17.2 8 H14.6 L19.2 14 H16.4 L20.8 19.2 H3.2 L7.6 14 H4.8 L9.4 8 H6.8 Z"/>
        <path d="M10.7 19 H13.3 V22.8 H10.7 Z"/>`
    },
    'kapitulacja': {
      nazwa: 'Kapitulacja', grupa: 'wojsko', opis: 'biała flaga (maszt w kolorze znacznika)',
      rysunek: `
        <path d="M3.6 1.8 H5.8 V22.6 H3.6 Z"/>
        <path class="b" d="M5.8 3.4 C9 1.9 12 5 15 4 C17 3.3 19 3.2 21 3.9 V13.2 C19 12.5 17 12.6 15 13.3 C12 14.3 9 11.5 5.8 13 Z"/>`
    },
    'czolg': {
      nazwa: 'Czołg / wojska pancerne', grupa: 'wojsko', opis: 'czołg z lufą',
      rysunek: `
        <path d="M5 14.4 H19 A3.2 3.2 0 0 1 19 20.8 H5 A3.2 3.2 0 0 1 5 14.4 Z"/>
        <path d="M6.6 14.4 L8 10.4 H16 L17.4 14.4 Z M9 10.4 V6.6 H15.4 L16.4 10.4 Z M15 7.4 H22.6 V9 H15 Z"/>
        <circle class="c" cx="6.8" cy="17.6" r="1.2"/><circle class="c" cx="10.6" cy="17.6" r="1.2"/>
        <circle class="c" cx="14.4" cy="17.6" r="1.2"/><circle class="c" cx="18.2" cy="17.6" r="1.2"/>`
    },
    'dzialo': {
      nazwa: 'Artyleria', grupa: 'wojsko', opis: 'działo na kole',
      rysunek: `
        <path d="M3.4 12.6 L19.4 4.2 L21 7.2 L5 15.6 Z"/>
        <path d="M18.4 3.4 L22.4 5.5 L21.6 7 L17.6 4.9 Z"/>
        <path class="l" d="M8.6 15.6 L19.5 21.4"/>
        <circle class="l" cx="8.6" cy="16.2" r="4.6"/>
        <circle cx="8.6" cy="16.2" r="1.5"/>`
    },
    'helm': {
      nazwa: 'Piechota / żołnierz', grupa: 'wojsko', opis: 'hełm stalowy',
      rysunek: `
        <path d="M3.4 15.2 C3.4 8.4 7.4 4 12 4 C16.6 4 20.6 8.4 20.6 15.2 Z"/>
        <path d="M1.6 15.8 H22.4 L21.2 18.4 H2.8 Z"/>
        <path class="c" d="M4 12.6 H20 V13.7 H4 Z"/>
        <path class="c" d="M12 6.4 L12.9 8.6 L15.2 8.6 L13.4 10 L14.1 12.2 L12 10.8 L9.9 12.2 L10.6 10 L8.8 8.6 L11.1 8.6 Z"/>`
    },
    'lodz-podwodna': {
      nazwa: 'Okręt podwodny', grupa: 'wojsko', opis: 'U-Boot z peryskopem',
      rysunek: `
        <path d="M1.5 15 C1.5 12.6 5.2 11.8 12 11.8 C18.8 11.8 22.5 12.6 22.5 15 C22.5 17.4 18.8 18.2 12 18.2 C5.2 18.2 1.5 17.4 1.5 15 Z"/>
        <path d="M9.4 11.9 V8.2 H14.4 V11.9 Z"/>
        <path class="l" d="M12 8.4 V4 H15.8"/>
        <circle class="c" cx="7.2" cy="15" r="1"/><circle class="c" cx="11.2" cy="15" r="1"/><circle class="c" cx="15.2" cy="15" r="1"/>
        <path class="l1" d="M1.5 21.6 q2.625 -1.6 5.25 0 t5.25 0 t5.25 0 t5.25 0"/>`
    },
    'lotniskowiec': {
      nazwa: 'Lotniskowiec', grupa: 'wojsko', opis: 'okręt z płaskim pokładem i samolotem',
      rysunek: `
        <path d="M1.2 12.8 H22.8 V14.6 H1.2 Z"/>
        <path d="M3.6 15.2 H21 L18.6 19.6 H6.2 Z"/>
        <path d="M14.6 12.8 V8.6 H17.8 V12.8 Z"/>
        <path class="l" d="M16.2 8.8 V5.4"/>
        <path d="M3.4 11.6 H10.4 L11.4 12.8 H3.4 Z M5.2 8.6 H6.6 L7.6 11.6 H5.2 Z"/>
        <path class="l1" d="M1.5 22 q2.625 -1.6 5.25 0 t5.25 0 t5.25 0 t5.25 0"/>`
    },
    'rakieta': {
      nazwa: 'Rakieta / pocisk', grupa: 'wojsko', opis: 'rakieta V-2: broń rakietowa, wyrzutnia',
      rysunek: `
        <path d="M12 1.2 C14.6 4 15.4 7 15.4 10 V17.4 H8.6 V10 C8.6 7 9.4 4 12 1.2 Z"/>
        <path d="M8.6 13.2 L4.6 19.4 H8.6 Z M15.4 13.2 L19.4 19.4 H15.4 Z"/>
        <path d="M9.8 18 H14.2 L12 23 Z"/>
        <circle class="c" cx="12" cy="8.6" r="1.6"/>
        <path class="c" d="M8.6 12.2 H15.4 V13.4 H8.6 Z"/>`
    },
    'mina': {
      nazwa: 'Mina morska / zapora', grupa: 'wojsko', opis: 'mina z rogami',
      rysunek: `
        <circle cx="12" cy="12" r="5.6"/>
        <path class="l" d="M12 2.4 V7 M12 17 V21.6 M2.4 12 H7 M17 12 H21.6 M18.79 5.21 L15.5 8.5 M18.79 18.79 L15.5 15.5 M5.21 18.79 L8.5 15.5 M5.21 5.21 L8.5 8.5"/>
        <circle cx="12" cy="2.6" r="1.5"/><circle cx="12" cy="21.4" r="1.5"/><circle cx="2.6" cy="12" r="1.5"/><circle cx="21.4" cy="12" r="1.5"/>
        <circle cx="18.79" cy="5.21" r="1.5"/><circle cx="18.79" cy="18.79" r="1.5"/><circle cx="5.21" cy="18.79" r="1.5"/><circle cx="5.21" cy="5.21" r="1.5"/>`
    },
    'most': {
      nazwa: 'Most / przeprawa', grupa: 'wojsko', opis: 'most łukowy: walka o most, forsowanie rzeki',
      rysunek: `
        <path d="M1.4 7.8 H22.6 V10.6 H1.4 Z"/>
        <path class="l" d="M2.8 21.6 V17.2 A4.4 4.4 0 0 1 11.6 17.2 V21.6 M12.4 21.6 V17.2 A4.4 4.4 0 0 1 21.2 17.2 V21.6"/>
        <path class="l1" d="M1.5 22.2 H22.5"/>`
    },
    'tarcza': {
      nazwa: 'Obrona / umocnienia', grupa: 'wojsko', opis: 'tarcza: obrona, linia obronna',
      rysunek: `
        <path d="M12 1.8 L21 4.8 V11.6 C21 16.8 17 20.6 12 22.4 C7 20.6 3 16.8 3 11.6 V4.8 Z"/>
        <path class="c" d="M12 5 L17.8 6.9 V11.6 C17.8 14.8 15.4 17.4 12 19 Z"/>`
    },
    'ciezarowka': {
      nazwa: 'Konwój / zaopatrzenie', grupa: 'wojsko', opis: 'ciężarówka: konwój, logistyka, transport wojsk',
      rysunek: `
        <path d="M1.4 5.6 H14.4 V17 H1.4 Z"/>
        <path d="M15.4 8.4 H19.6 L22.6 12.4 V17 H15.4 Z"/>
        <path class="c" d="M17 9.8 H19 L20.6 12.2 H17 Z"/>
        <circle class="c" cx="6" cy="18" r="3"/><circle class="c" cx="18.4" cy="18" r="3"/>
        <circle cx="6" cy="18" r="1.1"/><circle cx="18.4" cy="18" r="1.1"/>`
    },
    'szpital': {
      nazwa: 'Szpital / pomoc medyczna', grupa: 'wojsko', opis: 'krzyż równoramienny: szpital, lazaret, ewakuacja rannych',
      rysunek: `
        <path d="M8.6 2.4 H15.4 V8.6 H21.6 V15.4 H15.4 V21.6 H8.6 V15.4 H2.4 V8.6 H8.6 Z"/>`
    },
    'radio': {
      nazwa: 'Radio / radar / łączność', grupa: 'wojsko', opis: 'maszt z falami: radar, rozgłośnia, łączność, wywiad radiowy',
      rysunek: `
        <path d="M12 8.6 L6.6 22 H8.8 L12 14.2 L15.2 22 H17.4 Z"/>
        <circle cx="12" cy="7" r="1.9"/>
        <path class="l" d="M7.6 4.6 A5 5 0 0 0 7.6 9.4 M16.4 4.6 A5 5 0 0 1 16.4 9.4 M4.2 2.5 A9 9 0 0 0 4.2 11.5 M19.8 2.5 A9 9 0 0 1 19.8 11.5"/>`
    },
    'barykada': {
      nazwa: 'Obrona miasta / barykada', grupa: 'wojsko', opis: 'worki z piaskiem: obrona miasta (Lwów, Warszawa), barykada, linia obrony',
      rysunek: `
        <path class="l" d="M3 2.4 L21 15 M21 2.4 L3 15 M12 1.6 V16"/>
        <rect x="1.6" y="16.2" width="6.6" height="5.4" rx="1.6"/><rect x="8.7" y="16.2" width="6.6" height="5.4" rx="1.6"/><rect x="15.8" y="16.2" width="6.6" height="5.4" rx="1.6"/>
        <rect x="5.2" y="10.8" width="6.6" height="5" rx="1.6"/><rect x="12.2" y="10.8" width="6.6" height="5" rx="1.6"/>`
    },
    'bunkier': {
      nazwa: 'Bunkier / schron', grupa: 'wojsko', opis: 'bunkier z otworem strzelniczym: fortyfikacje, schron, linia umocnień',
      rysunek: `
        <path d="M1.8 21.6 V12.4 L5.2 8.6 H18.8 L22.2 12.4 V21.6 Z"/>
        <path class="c" d="M5.6 13.2 H18.4 V16.2 H5.6 Z"/>
        <path d="M17 13.6 H23.6 V15.8 H17 Z"/>`
    },
    'smiglowiec': {
      nazwa: 'Śmigłowiec', grupa: 'wojsko', opis: 'śmigłowiec z wirnikiem: desant powietrzny, ewakuacja, zakłady śmigłowców',
      rysunek: `
        <path class="l" d="M2 4 H22"/>
        <path d="M11.1 4 H12.9 V7.6 H11.1 Z"/>
        <path d="M4.8 12.4 C4.8 9.6 7.2 7.6 10.4 7.6 H12.8 C15.8 7.6 17.4 9.8 17.4 12.8 V14.6 C17.4 15.8 16.6 16.6 15.4 16.6 H8.4 C6.4 16.6 4.8 14.8 4.8 12.4 Z"/>
        <path class="c" d="M6.8 11.8 C7 10.2 8.2 9.4 9.8 9.4 H10.6 V12.6 H6.8 Z"/>
        <path d="M17 10.8 H22.2 V12.6 H17 Z"/><path d="M20.6 7.8 H22.6 V12.6 H20.6 Z"/>
        <path class="l" d="M5.6 20 H18.4 M9 16.6 V20 M14.6 16.6 V20"/>`
    },
    'okop': {
      nazwa: 'Okopy', grupa: 'wojsko', opis: 'linia okopów z przedpiersiem: okopy, linia frontu, wojna pozycyjna',
      rysunek: `
        <path d="M1.4 10.6 H5.8 L8.2 14.2 H11 L13.4 10.6 H16.2 L18.6 14.2 H22.6 V17.4 H17 L14.6 13.8 L12.6 17.4 H6.6 L4.4 13.8 H1.4 Z"/>
        <path class="c" d="M2.6 6.4 C3.6 5 5.4 5 6.4 6.4 C7.4 5 9.2 5 10.2 6.4 C11.2 5 13 5 14 6.4 C15 5 16.8 5 17.8 6.4 C18.8 5 20.6 5 21.6 6.4 V8.6 H2.6 Z"/>
        <path class="l" d="M2.2 20.8 H21.8"/>`
    },
    'karabin': {
      nazwa: 'Broń / walki piechoty', grupa: 'wojsko', opis: 'karabin: walki piechoty, uzbrojenie, zbrojenia',
      rysunek: `
        <g transform="rotate(-28 12 12)">
          <path d="M0.8 12.2 H8 L9.4 14.6 H2.6 C1.6 14.6 0.8 13.6 0.8 12.2 Z"/>
          <path d="M8 10.6 H14.2 V13.4 H8 Z"/>
          <path d="M14 11.4 H23.2 V12.6 H14 Z"/>
          <path d="M20.4 9.8 H21.8 V11.4 H20.4 Z"/>
          <path d="M9.6 13.4 H11.8 V17.2 H9.6 Z"/>
        </g>`
    },
    'granat': {
      nazwa: 'Granat / walka wręcz', grupa: 'wojsko', opis: 'granat: walki uliczne, atak z bliska, sabotaż',
      rysunek: `
        <path d="M12 8.6 C7.8 8.6 5.4 11.6 5.4 15 C5.4 18.8 8.4 21.6 12 21.6 C15.6 21.6 18.6 18.8 18.6 15 C18.6 11.6 16.2 8.6 12 8.6 Z"/>
        <path d="M10 5.4 H14 V8.8 H10 Z"/>
        <path class="l" d="M13.6 6.6 H18.2 L19.4 9.6"/>
        <circle class="l1" cx="17.4" cy="3.8" r="1.8"/>
        <path class="c" d="M5.4 14.2 H18.6 V15.2 H5.4 Z M11.5 9 H12.5 V21.4 H11.5 Z"/>`
    },
    'but': {
      nazwa: 'Marsz / okupacja', grupa: 'wojsko', opis: 'but żołnierski: marsz wojsk, wkroczenie, okupacja terenu',
      rysunek: `
        <path d="M6.4 2.6 H13 V12 L19.6 14.8 C21.4 15.6 22.4 17 22.4 19 V21.4 H4.8 V19 C4.8 17.4 5.4 16.4 6.4 15.6 Z"/>
        <path class="c" d="M4.8 19.4 H22.4 V21.4 H4.8 Z M6.4 5 H13 V6.2 H6.4 Z"/>`
    },
    'namiot': {
      nazwa: 'Obozowisko / sztab polowy', grupa: 'wojsko', opis: 'namiot: obóz wojskowy, obozowisko, sztab polowy, obóz uchodźców',
      rysunek: `
        <path d="M12 2.6 L22.4 20.8 H1.6 Z"/>
        <path class="c" d="M12 10.4 L16.4 20.8 H7.6 Z"/>
        <path class="l1" d="M12 2.6 V0.8"/>`
    },
    'choragiew': {
      nazwa: 'Sztandar / jednostka', grupa: 'wojsko', opis: 'chorągiew: sztandar, oddział, formowanie jednostek, armia',
      rysunek: `
        <path d="M4.2 1.8 H6.4 V22.4 H4.2 Z"/>
        <path d="M6.4 3.6 H21 L17.2 8.6 L21 13.6 H6.4 Z"/>
        <circle class="c" cx="11" cy="8.6" r="2"/>`
    },
    'lornetka': {
      nazwa: 'Rozpoznanie / obserwacja', grupa: 'wojsko', opis: 'lornetka: rozpoznanie, obserwacja, zwiad',
      rysunek: `
        <path d="M2.6 11.4 L4.8 4.6 H8.6 L9.6 11 V19.2 A2.4 2.4 0 0 1 7.2 21.6 H4.8 A2.4 2.4 0 0 1 2.6 19.2 Z"/>
        <path d="M21.4 11.4 L19.2 4.6 H15.4 L14.4 11 V19.2 A2.4 2.4 0 0 0 16.8 21.6 H19.2 A2.4 2.4 0 0 0 21.4 19.2 Z"/>
        <path d="M9.4 12 H14.6 V14.6 H9.4 Z"/>
        <circle class="c" cx="6" cy="18.8" r="1.7"/><circle class="c" cx="18" cy="18.8" r="1.7"/>`
    },
    'plan': {
      nazwa: 'Plan operacji / mapa', grupa: 'wojsko', opis: 'rozłożona mapa: plan operacji, plan wojny, naczelne dowództwo',
      rysunek: `
        <path d="M2.2 5.2 L8.8 3 L15.2 5.2 L21.8 3 V18.8 L15.2 21 L8.8 18.8 L2.2 21 Z"/>
        <path class="c" d="M8.4 3.6 H9.2 V18.4 H8.4 Z M14.8 5.6 H15.6 V20.4 H14.8 Z"/>
        <circle class="c" cx="4.8" cy="15" r="1"/><circle class="c" cx="12" cy="11" r="1"/><circle class="c" cx="18.6" cy="13.4" r="1"/>`
    },
    'medal': {
      nazwa: 'Odznaczenie / order', grupa: 'wojsko', opis: 'medal na wstążce: odznaczenie, order, nagroda',
      rysunek: `
        <path d="M7 1.8 H11.2 L13.8 10.6 H9.6 Z M17 1.8 H12.8 L10.2 10.6 H14.4 Z"/>
        <circle cx="12" cy="16.2" r="6"/>
        <path class="c" d="M12 12.8 L12.76 14.95 L15.04 15.01 L13.24 16.4 L13.88 18.59 L12 17.3 L10.12 18.59 L10.76 16.4 L8.96 15.01 L11.24 14.95 Z"/>`
    },
    'ruiny': {
      nazwa: 'Zniszczenie miasta', grupa: 'wojsko', opis: 'zburzone budynki: ruiny, zniszczenie miasta, skutki bombardowania',
      rysunek: `
        <path d="M1.6 21.8 V9.8 L4.6 7.4 L7.6 10.6 V21.8 Z"/>
        <path d="M9 21.8 V13.6 L11.4 11.2 L13 14.2 L15 12.2 V21.8 Z"/>
        <path d="M16.4 21.8 V8 L19 5.2 L20.2 8.6 L22.4 9.6 V21.8 Z"/>
        <path class="c" d="M3.4 12.6 H5.6 V14.6 H3.4 Z M3.4 16.4 H5.6 V18.4 H3.4 Z M18 11.6 H20 V13.6 H18 Z M18 15.4 H20 V17.4 H18 Z M18 19 H20 V21 H18 Z"/>`
    },
    'zestrzelenie': {
      nazwa: 'Zestrzelenie samolotu', grupa: 'wojsko', opis: 'spadający samolot: zestrzelenie, katastrofa lotnicza',
      rysunek: `
        <g transform="translate(11.4 12.6) rotate(-135) scale(0.7) translate(-12 -12)">
          <path d="M12 1.8 C13 1.8 13.6 2.8 13.6 4.4 V9 L22.2 13.2 V15.3 L13.6 12.8 V17.8 L16.6 19.9 V21.6 L12 20.4 L7.4 21.6 V19.9 L10.4 17.8 V12.8 L1.8 15.3 V13.2 L10.4 9 V4.4 C10.4 2.8 11 1.8 12 1.8 Z"/>
        </g>
        <path class="l" d="M17.4 6.4 C20.6 4.8 19.4 2.8 22 1.8"/>`
    },
    'inwazja': {
      nazwa: 'Inwazja / atak na kraj', grupa: 'wojsko', opis: 'szeroki front strzałek przekraczających granicę: napaść na państwo, inwazja, agresja zbrojna (np. Niemiec lub ZSRR na Polskę)',
      rysunek: `
        <path class="l1" d="M14.8 1.6 V22.4" stroke-dasharray="2.4 2"/>
        <path d="M1.6 3.4 H10.2 V1.2 L17.6 4.4 L10.2 7.6 V5.4 H1.6 Z"/>
        <path d="M1.6 10.8 H10.2 V8.6 L17.6 11.8 L10.2 15 V12.8 H1.6 Z"/>
        <path d="M1.6 18.2 H10.2 V16 L17.6 19.2 L10.2 22.4 V20.2 H1.6 Z"/>`
    },
    'agresja': {
      nazwa: 'Agresja / uderzenie w państwo', grupa: 'wojsko', opis: 'biała strzała przebijająca tarczę: agresja, napaść, złamanie obrony',
      rysunek: `
        <path d="M15.4 2.6 L22 5 V11.6 C22 16.2 19 19.6 15.4 21.4 C11.8 19.6 8.8 16.2 8.8 11.6 V5 Z"/>
        <path class="b" d="M1.4 10.2 H10.6 V7.6 L17.2 12 L10.6 16.4 V13.8 H1.4 Z"/>`
    },
    'ofensywa': {
      nazwa: 'Ofensywa / natarcie', grupa: 'wojsko', opis: 'potrójna strzałka: ofensywa, natarcie, przełamanie frontu (np. ofensywa w Saarze)',
      rysunek: `
        <path d="M2 4 H6.6 L12.4 12 L6.6 20 H2 L7.8 12 Z"/>
        <path d="M7.4 4 H12 L17.8 12 L12 20 H7.4 L13.2 12 Z"/>
        <path d="M12.8 4 H17.4 L23.2 12 L17.4 20 H12.8 L18.6 12 Z"/>`
    },
    'konspiracja': {
      nazwa: 'Konspiracja / podziemie', grupa: 'wojsko', opis: 'postać w kapeluszu i podniesionym kołnierzu: konspiracja, podziemie, tajna organizacja (np. powstanie Służby Zwycięstwu Polski)',
      rysunek: `
        <path d="M3.4 22.4 C3.4 18.2 6.6 16.8 9 16.6 L12 20 L15 16.6 C17.4 16.8 20.6 18.2 20.6 22.4 Z"/>
        <path d="M3.6 9.4 H20.4 V11.2 H3.6 Z M7.2 9.4 C7.2 4.6 8.8 2.8 12 2.8 C15.2 2.8 16.8 4.6 16.8 9.4 Z"/>
        <path class="c" d="M7.2 7.4 H16.8 V9 H7.2 Z M8.4 11.2 H15.6 V14.2 C15.6 16.6 14 18.2 12 18.2 C10 18.2 8.4 16.6 8.4 14.2 Z"/>
        <path class="b" d="M9.6 12.8 H11.2 V13.9 H9.6 Z M12.8 12.8 H14.4 V13.9 H12.8 Z"/>`
    },
    'pomoc': {
      nazwa: 'Pomoc / dostawy', grupa: 'wojsko', opis: 'skrzynia z zaopatrzeniem: pomoc materiałowa, dostawy broni, Lend-Lease',
      rysunek: `
        <path d="M2.4 5.4 H21.6 V21.6 H2.4 Z"/>
        <path class="c" d="M2.4 9.2 H21.6 V10.6 H2.4 Z"/>
        <path class="l1" style="stroke:#0c0f1f" d="M5 12.4 L19 19.8 M19 12.4 L5 19.8"/>`
    },
    'odwrot': {
      nazwa: 'Odwrót / ewakuacja', grupa: 'wojsko', opis: 'strzałka zawracająca: odwrót, wycofanie wojsk, ewakuacja (np. Dunkierka)',
      rysunek: `
        <path class="l" d="M19.6 21.6 V10.4 A6.4 6.4 0 0 0 6.8 10.4 V13.6"/>
        <path d="M2.2 12.4 H11.4 L6.8 19.6 Z"/>`
    },
    'dynamit': {
      nazwa: 'Sabotaż / dywersja', grupa: 'wojsko', opis: 'laski dynamitu z lontem: sabotaż, dywersja, wysadzenie, akcja minerska',
      rysunek: `
        <path d="M3.4 10.4 H8.4 V22 H3.4 Z M9.5 10.4 H14.5 V22 H9.5 Z M15.6 10.4 H20.6 V22 H15.6 Z"/>
        <path class="c" d="M3.4 14.2 H8.4 V15.6 H3.4 Z M9.5 14.2 H14.5 V15.6 H9.5 Z M15.6 14.2 H20.6 V15.6 H15.6 Z"/>
        <path class="l" d="M12 10.4 C12 7.4 15.4 7.4 15.4 4.6"/>
        <path class="b" d="M15.4 0.8 L16.3 3.2 L18.8 3.2 L16.8 4.8 L17.6 7.2 L15.4 5.8 L13.2 7.2 L14 4.8 L12 3.2 L14.5 3.2 Z"/>`
    },
    'wieniec': {
      nazwa: 'Zwycięstwo / triumf', grupa: 'wojsko', opis: 'wieniec laurowy z gwiazdą: zwycięstwo, triumf, parada zwycięstwa, kończąca bitwa',
      rysunek: `
        <path class="l1" d="M11.2 21.4 C4.4 20 2.4 12.6 5.2 5.4 M12.8 21.4 C19.6 20 21.6 12.6 18.8 5.4"/>
        <ellipse cx="4" cy="17" rx="1.5" ry="3" transform="rotate(-30 4 17)"/>
        <ellipse cx="3.2" cy="12.2" rx="1.5" ry="3" transform="rotate(-8 3.2 12.2)"/>
        <ellipse cx="4.6" cy="7.6" rx="1.5" ry="3" transform="rotate(18 4.6 7.6)"/>
        <ellipse cx="8" cy="19.6" rx="1.5" ry="2.8" transform="rotate(-62 8 19.6)"/>
        <ellipse cx="20" cy="17" rx="1.5" ry="3" transform="rotate(30 20 17)"/>
        <ellipse cx="20.8" cy="12.2" rx="1.5" ry="3" transform="rotate(8 20.8 12.2)"/>
        <ellipse cx="19.4" cy="7.6" rx="1.5" ry="3" transform="rotate(-18 19.4 7.6)"/>
        <ellipse cx="16" cy="19.6" rx="1.5" ry="2.8" transform="rotate(62 16 19.6)"/>
        <path d="M12 6.4 L13.5 10.3 L17.6 10.5 L14.4 13 L15.5 17 L12 14.7 L8.5 17 L9.6 13 L6.4 10.5 L10.5 10.3 Z"/>`
    },

    // ---------- Polityka i dyplomacja ----------
    'stolica': {
      nazwa: 'Stolica', grupa: 'polityka', opis: 'gwiazda w kole',
      rysunek: `
        <circle class="l" cx="12" cy="12" r="9.4"/>
        <path d="M12 5.9 L13.59 10.32 L18.28 10.46 L14.57 13.33 L15.88 17.84 L12 15.2 L8.12 17.84 L9.43 13.33 L5.72 10.46 L10.41 10.32 Z"/>`
    },
    'miasto': {
      nazwa: 'Miasto', grupa: 'polityka', opis: 'pierścień z kropką',
      rysunek: `
        <circle class="l" cx="12" cy="12" r="7.5"/>
        <circle cx="12" cy="12" r="3.4"/>`
    },
    'miasto-panorama': {
      nazwa: 'Miasto (panorama)', grupa: 'polityka', opis: 'panorama bloków z oknami: miasto, ośrodek miejski, aglomeracja',
      rysunek: `
        <path d="M1.8 21.8 V11.2 H7.2 V3.6 H13.8 V8 H18.8 V13.4 H22.2 V21.8 Z"/>
        <path class="c" d="M3.4 13.6 H5.4 V15.4 H3.4 Z M3.4 17.4 H5.4 V19.2 H3.4 Z M8.8 6 H10.2 V7.8 H8.8 Z M10.8 6 H12.2 V7.8 H10.8 Z M8.8 10 H10.2 V11.8 H8.8 Z M10.8 10 H12.2 V11.8 H10.8 Z M8.8 14 H10.2 V15.8 H8.8 Z M10.8 14 H12.2 V15.8 H10.8 Z M9.6 18.4 H11.4 V21.8 H9.6 Z M15.2 10.4 H17.2 V12.2 H15.2 Z M15.2 14.4 H17.2 V16.2 H15.2 Z M15.2 18.4 H17.2 V20.2 H15.2 Z M19.6 15.6 H21 V17.4 H19.6 Z"/>`
    },
    'stolica-panorama': {
      nazwa: 'Stolica (miasto z koroną)', grupa: 'polityka', opis: 'panorama bloków z koroną nad nimi: stolica państwa, miasto stołeczne',
      rysunek: `
        <path d="M6.2 7.6 L5.4 2.4 L8.8 4.8 L12 1.4 L15.2 4.8 L18.6 2.4 L17.8 7.6 Z"/>
        <path d="M1.8 21.8 V14.2 H6.4 V9.6 H13.2 V12.4 H17.8 V15.4 H22.2 V21.8 Z"/>
        <path class="c" d="M3.2 16.4 H5 V18 H3.2 Z M7.9 11.6 H9.3 V13.2 H7.9 Z M10.3 11.6 H11.7 V13.2 H10.3 Z M7.9 15 H9.3 V16.6 H7.9 Z M10.3 15 H11.7 V16.6 H10.3 Z M9 18.6 H10.6 V21.8 H9 Z M14.6 14.4 H16.4 V16 H14.6 Z M14.6 18 H16.4 V19.6 H14.6 Z M19.2 17.4 H20.8 V19 H19.2 Z"/>`
    },
    'korona': {
      nazwa: 'Monarchia / koronacja', grupa: 'polityka', opis: 'korona',
      rysunek: `
        <path d="M2.8 8.8 L7.6 13.2 L12 5.2 L16.4 13.2 L21.2 8.8 L19.2 17.8 H4.8 Z"/>
        <path d="M4.8 19.2 H19.2 V21.6 H4.8 Z"/>
        <circle cx="2.8" cy="7.6" r="1.6"/><circle cx="12" cy="3.6" r="1.6"/><circle cx="21.2" cy="7.6" r="1.6"/>`
    },
    'rzad': {
      nazwa: 'Rząd / konferencja', grupa: 'polityka', opis: 'gmach z kolumnami: rząd, parlament, konferencja, organizacja',
      rysunek: `
        <path d="M1.8 9 L12 2.6 L22.2 9 Z"/>
        <path d="M3 10 H21 V11.8 H3 Z"/>
        <path d="M4.6 12.8 H6.8 V18.4 H4.6 Z M8.8 12.8 H11 V18.4 H8.8 Z M13 12.8 H15.2 V18.4 H13 Z M17.2 12.8 H19.4 V18.4 H17.2 Z"/>
        <path d="M2.6 19.4 H21.4 V21.8 H2.6 Z"/>`
    },
    'teczka': {
      nazwa: 'Teczka (archiwum)', grupa: 'polityka', opis: 'teczka z dokumentami: wydarzenie opowiedziane w archiwum',
      rysunek: `
        <path d="M2 6 A1.800 1.800 0 0 1 3.800 4.200 H9 L11.200 6.600 H20.200 A1.800 1.800 0 0 1 22 8.400 V18.800 A1.800 1.800 0 0 1 20.200 20.600 H3.800 A1.800 1.800 0 0 1 2 18.800 Z"/>
        <path class="c" d="M2 9.200 H22 V10.300 H2 Z M7.500 13.300 H16.500 V14.700 H7.500 Z M7.500 16.200 H13.500 V17.600 H7.500 Z"/>`
    },
    'traktat': {
      nazwa: 'Traktat / układ', grupa: 'polityka', opis: 'zwój: traktat pokojowy, układ, deklaracja',
      rysunek: `
        <path d="M6 4.5 H18 V19.5 H6 Z"/>
        <path d="M4 2.5 H18.5 A2 2 0 0 1 18.5 6.5 H4 A2 2 0 0 1 4 2.5 Z"/>
        <path d="M5.5 17.5 H20 A2 2 0 0 1 20 21.5 H5.5 A2 2 0 0 1 5.5 17.5 Z"/>
        <path class="c" d="M6 6.5 H18 V7.1 H6 Z M6 16.9 H18 V17.5 H6 Z M8.5 9 H15.5 V10.2 H8.5 Z M8.5 11.6 H15.5 V12.8 H8.5 Z M8.5 14.2 H13.5 V15.4 H8.5 Z"/>`
    },
    'flaga': {
      nazwa: 'Flaga / proklamacja', grupa: 'polityka', opis: 'proklamacja, powstanie państwa, zajęcie miasta',
      rysunek: `
        <path d="M3.6 1.8 H5.8 V22.6 H3.6 Z"/>
        <path d="M5.8 3.4 C9 1.9 12 5 15 4 C17 3.3 19 3.2 21 3.9 V13.2 C19 12.5 17 12.6 15 13.3 C12 14.3 9 11.5 5.8 13 Z"/>`
    },
    'zamach': {
      nazwa: 'Zamach / zabójstwo', grupa: 'polityka', opis: 'celownik',
      rysunek: `
        <circle class="l" cx="12" cy="12" r="6.8"/>
        <path class="l" d="M12 1.6 V7.4 M12 16.6 V22.4 M1.6 12 H7.4 M16.6 12 H22.4"/>
        <circle cx="12" cy="12" r="1.7"/>`
    },
    'powstanie': {
      nazwa: 'Powstanie / rewolucja', grupa: 'polityka', opis: 'płomień: powstanie, rewolucja, zamieszki, pożar',
      rysunek: `
        <path d="M12 1.5 C13 5.8 18.5 8.5 18.5 14.6 C18.5 18.8 15.6 22.4 12 22.4 C8.4 22.4 5.5 18.8 5.5 14.6 C5.5 11.6 7 9.4 8.8 7.8 C8.8 10.4 9.8 12 11.4 12.6 C10.8 8.6 10.9 5 12 1.5 Z"/>
        <path class="b" d="M12.2 13.2 C13.8 15.2 15.2 16.4 15.2 18.6 C15.2 20.4 13.8 21.4 12 21.4 C10.2 21.4 8.8 20.4 8.8 18.6 C8.8 16.8 10.6 15.6 12.2 13.2 Z"/>`
    },
    'galazka': {
      nazwa: 'Pokój / zawieszenie broni', grupa: 'polityka', opis: 'gałązka oliwna: pokój, rozejm, zawieszenie broni',
      rysunek: `
        <path class="l" d="M3.6 21.6 C6.6 15.8 11.4 9.4 19.6 3.4"/>
        <ellipse cx="5.4" cy="14.6" rx="1.7" ry="3.5" transform="rotate(-8 5.4 14.6)"/>
        <ellipse cx="9.8" cy="18.4" rx="1.7" ry="3.5" transform="rotate(78 9.8 18.4)"/>
        <ellipse cx="8.8" cy="9.6" rx="1.7" ry="3.5" transform="rotate(-8 8.8 9.6)"/>
        <ellipse cx="13.6" cy="13.6" rx="1.7" ry="3.5" transform="rotate(78 13.6 13.6)"/>
        <ellipse cx="12.8" cy="5.2" rx="1.7" ry="3.2" transform="rotate(-8 12.8 5.2)"/>
        <ellipse cx="17.6" cy="9.4" rx="1.7" ry="3.2" transform="rotate(78 17.6 9.4)"/>
        <ellipse cx="20.2" cy="3" rx="1.5" ry="2.8" transform="rotate(40 20.2 3)"/>`
    },
    'mikrofon': {
      nazwa: 'Przemówienie / audycja', grupa: 'polityka', opis: 'mikrofon: przemówienie, orędzie, audycja radiowa',
      rysunek: `
        <path d="M9 5.6 A3 3 0 0 1 15 5.6 V11 A3 3 0 0 1 9 11 Z"/>
        <path class="l" d="M5.6 10 V11.6 A6.4 6.4 0 0 0 18.4 11.6 V10 M12 18 V21.6 M8.4 21.6 H15.6"/>
        <path class="c" d="M9 6.6 H15 V7.6 H9 Z M9 9 H15 V10 H9 Z"/>`
    },
    'pioro': {
      nazwa: 'Podpisanie / deklaracja', grupa: 'polityka', opis: 'stalówka pióra: podpisanie dokumentu, deklaracja, ultimatum',
      rysunek: `
        <path d="M12 20.4 L7.4 12.6 C6.8 9.4 8.4 5.6 12 1.8 C15.6 5.6 17.2 9.4 16.6 12.6 Z"/>
        <circle class="c" cx="12" cy="10.2" r="1.3"/>
        <path class="c" d="M11.6 11.2 H12.4 V19 H11.6 Z"/>
        <path class="l" d="M4.6 22.4 H19.4"/>`
    },
    'waga': {
      nazwa: 'Sąd / proces', grupa: 'polityka', opis: 'waga: sąd, trybunał, proces, kara',
      rysunek: `
        <circle cx="12" cy="3.6" r="1.6"/>
        <path class="l" d="M4.3 7.6 H19.7"/>
        <path d="M11 5 H13 V19.6 H11 Z M7.2 19.6 H16.8 V22 H7.2 Z"/>
        <path class="l1" d="M4.3 7.8 L1.6 14 M4.3 7.8 L7 14 M19.7 7.8 L17 14 M19.7 7.8 L22.4 14"/>
        <path d="M1.2 14 H7.4 A3.1 3.1 0 0 1 1.2 14 Z M16.6 14 H22.8 A3.1 3.1 0 0 1 16.6 14 Z"/>`
    },
    'urna': {
      nazwa: 'Wybory / plebiscyt', grupa: 'polityka', opis: 'urna wyborcza: wybory, referendum, plebiscyt',
      rysunek: `
        <path class="b" d="M8 2.6 H16 V11.4 H8 Z"/>
        <path class="c" d="M9.6 4.6 H14.4 V5.6 H9.6 Z M9.6 6.8 H14.4 V7.8 H9.6 Z"/>
        <path d="M3.4 10.6 H20.6 V21.8 H3.4 Z"/>
        <path class="c" d="M8 12.6 H16 V14.2 H8 Z"/>`
    },
    'zegar': {
      nazwa: 'Ultimatum / termin', grupa: 'polityka', opis: 'zegar: ultimatum, godzina zero, termin',
      rysunek: `
        <circle class="l" cx="12" cy="12" r="9.4"/>
        <path class="l" d="M12 6 V12 L16.2 14.6"/>
        <circle cx="12" cy="12" r="1.5"/>`
    },
    'oko': {
      nazwa: 'Wywiad / szpiegostwo', grupa: 'polityka', opis: 'oko: wywiad, rozpoznanie, obserwacja',
      rysunek: `
        <path d="M1.4 12 C4.4 6.6 8 4.8 12 4.8 C16 4.8 19.6 6.6 22.6 12 C19.6 17.4 16 19.2 12 19.2 C8 19.2 4.4 17.4 1.4 12 Z"/>
        <circle class="c" cx="12" cy="12" r="4.8"/>
        <circle cx="12" cy="12" r="2.3"/>
        <circle class="b" cx="13.1" cy="10.9" r="0.9"/>`
    },
    'telegram': {
      nazwa: 'Nota / depesza', grupa: 'polityka', opis: 'koperta: nota dyplomatyczna, depesza, telegram, list',
      rysunek: `
        <path d="M1.8 4.8 H22.2 V19.2 H1.8 Z"/>
        <path class="c" d="M2.6 6 L12 13.4 L21.4 6 V7.9 L12 15.3 L2.6 7.9 Z"/>`
    },
    'klodka': {
      nazwa: 'Tajemnica / szyfr', grupa: 'polityka', opis: 'kłódka: tajna operacja, szyfr, zamknięcie granic',
      rysunek: `
        <path class="l" d="M7.6 10.6 V7.4 A4.4 4.4 0 0 1 16.4 7.4 V10.6"/>
        <path d="M4.4 10.4 H19.6 V21.8 H4.4 Z"/>
        <circle class="c" cx="12" cy="14.8" r="1.9"/>
        <path class="c" d="M11.2 15.6 H12.8 L13.3 19.2 H10.7 Z"/>`
    },
    'rozmowy': {
      nazwa: 'Rozmowy / negocjacje', grupa: 'polityka', opis: 'dwa dymki: rozmowy, spotkanie przywódców, negocjacje (np. Beck – Hitler)',
      rysunek: `
        <rect x="1.8" y="2.2" width="13.2" height="8.8" rx="2"/>
        <path d="M4.6 10.6 V14.8 L9 10.6 Z"/>
        <rect x="9" y="12.2" width="13.2" height="8" rx="2"/>
        <path d="M19.4 19.8 V23.2 L15 19.8 Z"/>
        <circle class="c" cx="5.6" cy="6.6" r="0.95"/><circle class="c" cx="8.4" cy="6.6" r="0.95"/><circle class="c" cx="11.2" cy="6.6" r="0.95"/>
        <circle class="c" cx="13" cy="16.2" r="0.95"/><circle class="c" cx="15.6" cy="16.2" r="0.95"/><circle class="c" cx="18.2" cy="16.2" r="0.95"/>`
    },
    'pakt': {
      nazwa: 'Sojusz / pakt', grupa: 'polityka', opis: 'dwa spięte koła: sojusz, pakt, układ o współpracy',
      rysunek: `
        <circle class="l" cx="8.4" cy="12" r="6.2"/><circle class="l" cx="15.6" cy="12" r="6.2"/>`
    },
    'zakaz': {
      nazwa: 'Zakaz', grupa: 'polityka', opis: 'przekreślone koło: zakaz, embargo, wykluczenie, delegalizacja',
      rysunek: `
        <circle class="l" cx="12" cy="12" r="9.4"/>
        <path d="M4.9 7.7 L7.7 4.9 L19.1 16.3 L16.3 19.1 Z"/>`
    },
    'megafon': {
      nazwa: 'Nakaz / obwieszczenie', grupa: 'polityka', opis: 'megafon: nakaz, rozkaz, obwieszczenie, propaganda, wezwanie',
      rysunek: `
        <path d="M2.4 9.4 H7.4 L17 4.6 V19.4 L7.4 14.6 H2.4 Z"/>
        <path d="M5.8 14.6 L7.2 20.4 H10 L9 15.6 Z"/>
        <path class="l" d="M19.8 8.4 A5 5 0 0 1 19.8 15.6 M22 5.8 A8.4 8.4 0 0 1 22 18.2"/>`
    },
    'odrzucenie': {
      nazwa: 'Odrzucenie żądań', grupa: 'polityka', opis: 'krzyżyk w kole: odrzucenie żądań, odmowa, weto, sprzeciw',
      rysunek: `
        <circle class="l" cx="12" cy="12" r="9.4"/>
        <path class="l" d="M8 8 L16 16 M16 8 L8 16"/>`
    },
    'wykluczenie': {
      nazwa: 'Wykluczenie / wystąpienie', grupa: 'polityka', opis: 'wyjście przez drzwi: wykluczenie z organizacji (np. ZSRR z Ligi Narodów), wystąpienie, zerwanie stosunków',
      rysunek: `
        <path class="l" d="M12 3 H4 V21 H12"/>
        <path class="l" d="M9 12 H21 M16.6 7.6 L21 12 L16.6 16.4"/>`
    },
    'uchodzstwo': {
      nazwa: 'Uchodźstwo / rząd na uchodźstwie', grupa: 'polityka', opis: 'walizka: uchodźstwo, emigracja, rząd na uchodźstwie, ewakuacja władz',
      rysunek: `
        <path d="M2.8 8 H21.2 V20.4 H2.8 Z"/>
        <path class="l" d="M8.6 8 V5.4 A1.4 1.4 0 0 1 10 4 H14 A1.4 1.4 0 0 1 15.4 5.4 V8"/>
        <path class="c" d="M7.4 8 H8.8 V20.4 H7.4 Z M15.2 8 H16.6 V20.4 H15.2 Z"/>`
    },
    'wkroczenie': {
      nazwa: 'Wkroczenie / zajęcie terenu', grupa: 'polityka', opis: 'strzałka przekraczająca granicę: wkroczenie wojsk, zajęcie kraju (np. Czech i Moraw), aneksja',
      rysunek: `
        <path class="l1" d="M15 2.4 V21.6" stroke-dasharray="2.4 2"/>
        <path d="M1.8 10.4 H12 V7 L20.6 12 L12 17 V13.6 H1.8 Z"/>`
    },
    'szlaban': {
      nazwa: 'Blokada / zamknięcie granicy', grupa: 'polityka', opis: 'szlaban: blokada, zamknięcie granicy, kontrola przejścia',
      rysunek: `
        <path d="M2.4 5.6 H6.6 V21.6 H2.4 Z"/>
        <path d="M2.4 8.4 H22 V12.2 H2.4 Z"/>
        <path class="c" d="M8.6 8.4 H11.6 L9.8 12.2 H6.8 Z M14 8.4 H17 L15.2 12.2 H12.2 Z M19.4 8.4 H22 V12.2 H18.6 Z"/>`
    },
    'alarm': {
      nazwa: 'Alarm / mobilizacja', grupa: 'polityka', opis: 'dzwon: alarm, mobilizacja, wypowiedzenie wojny, ogłoszenie stanu wyjątkowego',
      rysunek: `
        <path d="M12 2.4 C8 2.4 6 5.6 6 9.6 V13.6 L3.6 17.2 H20.4 L18 13.6 V9.6 C18 5.6 16 2.4 12 2.4 Z"/>
        <circle cx="12" cy="20" r="2.2"/>`
    },
    'granica': {
      nazwa: 'Granica / słup graniczny', grupa: 'polityka', opis: 'słup graniczny: granica, spór graniczny, incydent graniczny',
      rysunek: `
        <path d="M10.6 8 H13.4 V22.4 H10.6 Z"/>
        <path d="M3.6 2.4 H20.4 V8.6 H3.6 Z"/>
        <path class="c" d="M7.4 2.4 H10.4 L7.4 8.6 H4.4 Z M13.4 2.4 H16.4 L13.4 8.6 H10.4 Z"/>`
    },
    'podzial': {
      nazwa: 'Podział terytorium', grupa: 'polityka', opis: 'rozłamana tarcza: podział państwa, rozbiór, strefy wpływów, linia demarkacyjna',
      rysunek: `
        <path d="M11.2 2.4 L9.2 7 L13.2 11 L9.2 16 L11.2 21.6 A9.6 9.6 0 0 1 11.2 2.4 Z"/>
        <path d="M12.8 2.4 L10.8 7 L14.8 11 L10.8 16 L12.8 21.6 A9.6 9.6 0 0 0 12.8 2.4 Z"/>`
    },
    'telefon': {
      nazwa: 'Rozmowa telefoniczna / łączność', grupa: 'polityka', opis: 'słuchawka: rozmowa telefoniczna, gorąca linia, połączenie, wiadomość',
      rysunek: `
        <path d="M3.2 6.6 C3.4 5 4.6 4 6.2 4 L8.6 3.8 L10 8.4 L7.8 10.2 C9 12.6 11.4 14.8 14 16 L15.8 13.8 L20.4 15.2 L20.2 17.6 C20 19.2 19 20.4 17.4 20.6 C9.4 20 3.8 14.4 3.2 6.6 Z"/>
        <path class="l" d="M13.4 4.6 A6 6 0 0 1 19.4 10.6 M13.4 8 A2.8 2.8 0 0 1 16 10.6"/>`
    },
    'gazeta': {
      nazwa: 'Prasa / komunikat', grupa: 'polityka', opis: 'gazeta: prasa, komunikat prasowy, propaganda, ogłoszenie',
      rysunek: `
        <path d="M2.4 4 H17.6 V20.6 H3.8 A1.4 1.4 0 0 1 2.4 19.2 Z"/>
        <path d="M17.6 8.4 H21.6 V19 A1.6 1.6 0 0 1 20 20.6 H17.6 Z"/>
        <path class="c" d="M4.4 6 H15.6 V9.2 H4.4 Z M4.4 11 H15.6 V12 H4.4 Z M4.4 13.6 H15.6 V14.6 H4.4 Z M4.4 16.2 H11.6 V17.2 H4.4 Z"/>`
    },
    'tlum': {
      nazwa: 'Wiec / manifestacja / strajk', grupa: 'polityka', opis: 'tłum: wiec, manifestacja, strajk, protest, zgromadzenie',
      rysunek: `
        <circle cx="12" cy="6.2" r="2.7"/>
        <path d="M7.6 20.6 C7.6 14.2 9 11.2 12 11.2 C15 11.2 16.4 14.2 16.4 20.6 Z"/>
        <circle cx="4.8" cy="9.4" r="2.2"/>
        <path d="M1.4 20.6 C1.4 15.4 2.4 13.2 4.8 13.2 C6.4 13.2 7.4 13.8 7.8 14.6 V20.6 Z"/>
        <circle cx="19.2" cy="9.4" r="2.2"/>
        <path d="M22.6 20.6 C22.6 15.4 21.6 13.2 19.2 13.2 C17.6 13.2 16.6 13.8 16.2 14.6 V20.6 Z"/>`
    },
    'moneta': {
      nazwa: 'Finanse / reparacje', grupa: 'polityka', opis: 'moneta: finanse, pożyczka, reparacje, waluta, pomoc finansowa',
      rysunek: `
        <circle cx="12" cy="12" r="9.8"/>
        <circle class="c" cx="12" cy="12" r="7.6"/>
        <circle cx="12" cy="12" r="6.6"/>
        <path class="c" d="M12 7.4 L16.6 12 L12 16.6 L7.4 12 Z"/>`
    },
    'glob': {
      nazwa: 'Organizacja międzynarodowa', grupa: 'polityka', opis: 'globus: Liga Narodów, ONZ, polityka światowa, konferencja międzynarodowa',
      rysunek: `
        <circle class="l" cx="12" cy="12" r="9.4"/>
        <ellipse class="l1" cx="12" cy="12" rx="4.2" ry="9.4"/>
        <path class="l1" d="M2.6 12 H21.4 M4 7.2 H20 M4 16.8 H20"/>`
    },
    'rozkaz': {
      nazwa: 'Dekret / rozkaz / ustawa', grupa: 'polityka', opis: 'dokument z pieczęcią: dekret, rozkaz, ustawa, nakaz, decyzja władz',
      rysunek: `
        <path d="M4.6 2.4 H14.8 L19.6 7.2 V21.6 H4.6 Z"/>
        <path class="c" d="M14.8 2.4 V7.2 H19.6 Z M7.2 9.4 H16.8 V10.6 H7.2 Z M7.2 12 H16.8 V13.2 H7.2 Z"/>
        <circle class="c" cx="14.2" cy="17.4" r="2.8"/><circle cx="14.2" cy="17.4" r="1.3"/>`
    },
    'zerwanie': {
      nazwa: 'Zerwanie umowy / wypowiedzenie', grupa: 'polityka', opis: 'kartka przerwana na pół: zerwanie traktatu, wypowiedzenie paktu lub deklaracji (np. przez Hitlera)',
      rysunek: `
        <path d="M2.6 2.8 H11.2 L9.6 7.2 L11.8 10.6 L9.6 14.6 L11.2 21.4 H2.6 Z"/>
        <path d="M14 3.6 L12.4 8 L14.6 11.4 L12.4 15.4 L14 22.2 H21.6 V3.6 Z"/>
        <path class="c" d="M4.4 6.4 H8.2 V7.4 H4.4 Z M4.4 9.4 H7.6 V10.4 H4.4 Z M4.4 12.4 H8.2 V13.4 H4.4 Z M4.4 15.4 H7.6 V16.4 H4.4 Z M16.2 7 H19.8 V8 H16.2 Z M16.2 10 H19.8 V11 H16.2 Z M16.2 13 H19 V14 H16.2 Z M16.2 16 H19.8 V17 H16.2 Z"/>`
    },
    'uscisk': {
      nazwa: 'Porozumienie / uścisk dłoni', grupa: 'polityka', opis: 'uścisk dłoni: zawarcie porozumienia, paktu lub sojuszu między stronami (nie dokument, tylko dogadanie się)',
      rysunek: `
        <path d="M1 7.4 H4.4 V17 H1 Z M19.6 7.4 H23 V17 H19.6 Z"/>
        <path d="M5.2 8.2 L9.8 6.8 C10.8 6.5 11.8 6.8 12.6 7.4 L13.8 8.4 L16.8 7.8 C18 7.6 19 8.2 19 9.4 V15.4 L16.4 18 C15.8 18.6 15 18.7 14.2 18.3 L13.2 19.2 C12.4 19.9 11.2 19.7 10.6 19 L9.8 18.2 C8.8 18.4 8 18 7.6 17.4 L5.2 14.6 Z"/>
        <path class="l1" style="stroke:#0c0f1f" d="M9.6 11.4 L13.4 14.8 M11.4 14.4 L13.6 16.4 M10.2 16.2 L11.6 17.4"/>`
    },
    'sojusz': {
      nazwa: 'Sojusz wojskowy', grupa: 'polityka', opis: 'dwie połączone tarcze: sojusz wojskowy, gwarancje, wzajemna obrona, wspólny front',
      rysunek: `
        <path d="M6.2 3.6 L10.4 5.1 V11 C10.4 14.6 8.8 17.4 6.2 19 C3.6 17.4 2 14.6 2 11 V5.1 Z"/>
        <path d="M17.8 3.6 L22 5.1 V11 C22 14.6 20.4 17.4 17.8 19 C15.2 17.4 13.6 14.6 13.6 11 V5.1 Z"/>
        <path class="l" d="M9.4 10.6 H14.6"/>`
    },
    'trojpakt': {
      nazwa: 'Pakt trzech stron', grupa: 'polityka', opis: 'trzy splecione koła: pakt trójstronny, trójprzymierze, koalicja trzech państw (np. Pakt Trzech)',
      rysunek: `
        <circle class="l" cx="12" cy="8" r="5.4"/><circle class="l" cx="7.8" cy="15.4" r="5.4"/><circle class="l" cx="16.2" cy="15.4" r="5.4"/>`
    },
    'stol': {
      nazwa: 'Konferencja / okrągły stół', grupa: 'polityka', opis: 'okrągły stół z uczestnikami: konferencja wielostronna (Jałta, Poczdam, Teheran), obrady, rokowania',
      rysunek: `
        <circle cx="12" cy="12" r="5"/>
        <circle class="c" cx="12" cy="12" r="2"/>
        <circle cx="20.4" cy="12" r="2.2"/><circle cx="16.2" cy="19.3" r="2.2"/><circle cx="7.8" cy="19.3" r="2.2"/>
        <circle cx="3.6" cy="12" r="2.2"/><circle cx="7.8" cy="4.7" r="2.2"/><circle cx="16.2" cy="4.7" r="2.2"/>`
    },
    'dwie-flagi': {
      nazwa: 'Dwie flagi / stosunki dwustronne', grupa: 'polityka', opis: 'skrzyżowane flagi dwóch państw: umowa dwustronna, wizyta państwowa, nawiązanie stosunków, uznanie rządu',
      rysunek: `
        <path class="l" d="M3.6 1.8 V22.2 M20.4 1.8 V22.2"/>
        <path d="M4.6 2.8 C7 1.6 9 4 11.2 3 V10.6 C9 11.6 7 9.2 4.6 10.4 Z"/>
        <path d="M19.4 2.8 C17 1.6 15 4 12.8 3 V10.6 C15 11.6 17 9.2 19.4 10.4 Z"/>`
    },
    'klucz': {
      nazwa: 'Przekazanie / klucze do miasta', grupa: 'polityka', opis: 'klucz: przekazanie władzy lub miasta, oddanie klucza, kluczowy punkt, otwarcie przejścia',
      rysunek: `
        <circle class="l" cx="7" cy="7" r="4"/>
        <path class="l" d="M10 10 L21.4 21.4 M15.6 15.6 L19 12.2 M18.6 18.6 L21.6 15.6"/>`
    },
    'wymiana': {
      nazwa: 'Wymiana / umowa handlowa', grupa: 'polityka', opis: 'dwie przeciwne strzałki: wymiana jeńców lub ludności, umowa handlowa, dwustronne dostawy',
      rysunek: `
        <path d="M2 4.6 H15.6 V1.8 L22.4 6.3 L15.6 10.8 V8 H2 Z"/>
        <path d="M22 16 H8.4 V13.2 L1.6 17.7 L8.4 22.2 V19.4 H22 Z"/>`
    },

    // ---------- Zbrodnie i represje ----------
    'masakra': {
      nazwa: 'Zbrodnia / masakra', grupa: 'represje', opis: 'czaszka',
      rysunek: `
        <path d="M12 2.4 C7 2.4 3.4 6 3.4 10.6 C3.4 13.6 4.9 15.6 7 16.6 V19.6 C7 20.7 7.9 21.6 9 21.6 H15 C16.1 21.6 17 20.7 17 19.6 V16.6 C19.1 15.6 20.6 13.6 20.6 10.6 C20.6 6 17 2.4 12 2.4 Z"/>
        <circle class="c" cx="8.7" cy="11" r="2.4"/><circle class="c" cx="15.3" cy="11" r="2.4"/>
        <path class="c" d="M12 13.8 L10.7 16.2 H13.3 Z M10 18.6 H11 V21.6 H10 Z M13 18.6 H14 V21.6 H13 Z"/>`
    },
    'oboz': {
      nazwa: 'Obóz', grupa: 'represje', opis: 'wieża strażnicza i drut kolczasty: obóz koncentracyjny, jeniecki, internowania',
      rysunek: `
        <path d="M4.8 7 L12 2 L19.2 7 Z"/>
        <path d="M6.6 7.8 H17.4 V12 H6.6 Z"/>
        <path class="c" d="M8.6 9 H15.4 V10.8 H8.6 Z"/>
        <path class="l" d="M8.4 12 L7 22 M15.6 12 L17 22"/>
        <path class="l1" d="M1.5 18.2 H22.5 M2.4 16.9 L4.2 19.5 M4.2 16.9 L2.4 19.5 M19.8 16.9 L21.6 19.5 M21.6 16.9 L19.8 19.5 M10.4 16.9 L12.2 19.5 M12.2 16.9 L10.4 19.5"/>`
    },
    'wiezienie': {
      nazwa: 'Więzienie / getto', grupa: 'represje', opis: 'kraty',
      rysunek: `
        <rect class="l" x="3.6" y="3.6" width="16.8" height="16.8" rx="1.2"/>
        <path class="l" d="M8.4 3.6 V20.4 M12 3.6 V20.4 M15.6 3.6 V20.4"/>`
    },
    'cmentarz': {
      nazwa: 'Miejsce pamięci / grób', grupa: 'represje', opis: 'krzyż: cmentarz, grób, miejsce pamięci',
      rysunek: `
        <path d="M10.4 1.8 H13.6 V6.8 H18.6 V10 H13.6 V22.2 H10.4 V10 H5.4 V6.8 H10.4 Z"/>`
    },
    'swieca': {
      nazwa: 'Pamięć / ofiary', grupa: 'represje', opis: 'świeca: pamięć o ofiarach, żałoba',
      rysunek: `
        <path d="M12 1.6 C13.8 4.2 14.9 5.9 14.9 7.7 C14.9 9.4 13.6 10.5 12 10.5 C10.4 10.5 9.1 9.4 9.1 7.7 C9.1 5.9 10.2 4.2 12 1.6 Z"/>
        <path d="M8.6 11.8 H15.4 V22 H8.6 Z"/>
        <path class="c" d="M11.6 10.6 H12.4 V12 H11.6 Z M8.6 14.4 C10 15.6 11 14.2 12 15.4 C13 16.6 14 15.2 15.4 16.2 V17.6 C14 16.6 13 18 12 16.8 C11 15.6 10 17 8.6 15.8 Z"/>`
    },
    'lancuch': {
      nazwa: 'Niewola / praca przymusowa', grupa: 'represje', opis: 'łańcuch: niewola, praca przymusowa, zsyłka',
      rysunek: `
        <rect class="l" x="1.8" y="14.4" width="11.6" height="6" rx="3" transform="rotate(-45 7.6 17.4)"/>
        <rect class="l" x="10.6" y="3.6" width="11.6" height="6" rx="3" transform="rotate(-45 16.4 6.6)"/>
        <rect class="l" x="6.2" y="9" width="11.6" height="6" rx="3" transform="rotate(45 12 12)"/>`
    },
    'szubienica': {
      nazwa: 'Egzekucja', grupa: 'represje', opis: 'szubienica: egzekucje, wyroki śmierci',
      rysunek: `
        <path class="l" d="M4.6 22 V3 H17 V6.6 M4.6 9 L10.2 3 M1.8 22 H11"/>
        <circle class="l1" cx="17" cy="9.2" r="2.6"/>`
    },
    'trumna': {
      nazwa: 'Śmierć przywódcy / pogrzeb', grupa: 'represje', opis: 'trumna: śmierć przywódcy, pogrzeb, żałoba narodowa',
      rysunek: `
        <path d="M9 1.8 H15 L19.4 8 L15.6 22.2 H8.4 L4.6 8 Z"/>
        <path class="c" d="M11.2 6 H12.8 V10 H16 V11.6 H12.8 V17 H11.2 V11.6 H8 V10 H11.2 Z"/>`
    },

    // ---------- Inne ----------
    'katastrofa': {
      nazwa: 'Katastrofa / klęska', grupa: 'inne', opis: 'trójkąt ostrzegawczy: katastrofa, klęska żywiołowa, epidemia',
      rysunek: `
        <path d="M12 2.2 L22.6 20.6 H1.4 Z"/>
        <path class="c" d="M10.9 8.4 H13.1 L12.65 15 H11.35 Z"/>
        <circle class="c" cx="12" cy="17.6" r="1.3"/>`
    },
    'nauka': {
      nazwa: 'Nauka / odkrycie', grupa: 'inne', opis: 'kolba laboratoryjna',
      rysunek: `
        <path d="M8.6 2 H15.4 V3.8 H14.2 V9.4 L20.2 19.4 C20.8 20.5 20.1 21.6 18.9 21.6 H5.1 C3.9 21.6 3.2 20.5 3.8 19.4 L9.8 9.4 V3.8 H8.6 Z"/>
        <circle class="c" cx="10.6" cy="17.4" r="1.3"/><circle class="c" cx="13.8" cy="15" r="0.9"/><circle class="c" cx="14.6" cy="18.6" r="0.8"/>`
    },
    'kultura': {
      nazwa: 'Kultura / oświata', grupa: 'inne', opis: 'otwarta książka',
      rysunek: `
        <path d="M11.2 6 C8.8 4.4 5.6 3.8 1.8 4.2 V19 C5.6 18.6 8.8 19.2 11.2 20.6 Z"/>
        <path d="M12.8 6 C15.2 4.4 18.4 3.8 22.2 4.2 V19 C18.4 18.6 15.2 19.2 12.8 20.6 Z"/>`
    },
    'przemysl': {
      nazwa: 'Przemysł / gospodarka', grupa: 'inne', opis: 'fabryka z kominem',
      rysunek: `
        <path d="M2 21.6 V10.4 L7.2 13.4 V10.4 L12.4 13.4 V10.4 L17.6 13.4 V2.6 H21.6 V21.6 Z"/>
        <path class="c" d="M4.2 16 H6.4 V18.2 H4.2 Z M9.4 16 H11.6 V18.2 H9.4 Z M14.6 16 H16.8 V18.2 H14.6 Z"/>`
    },
    'gwiazda': {
      nazwa: 'Ważne wydarzenie', grupa: 'inne', opis: 'gwiazda',
      rysunek: `
        <path d="M12 1.6 L14.7 9.08 L22.65 9.34 L16.37 14.22 L18.58 21.86 L12 17.4 L5.42 21.86 L7.63 14.22 L1.35 9.34 L9.3 9.08 Z"/>`
    },
    'pociag': {
      nazwa: 'Kolej / transport', grupa: 'inne', opis: 'lokomotywa: transporty kolejowe, kolej, transport',
      rysunek: `
        <path d="M2 9.4 H14.6 V17.4 H2 Z M14.6 6 H21.8 V17.4 H14.6 Z M3.6 5.2 H7.2 L8 9.4 H2.8 Z"/>
        <path class="c" d="M16.2 7.6 H20.2 V11.6 H16.2 Z"/>
        <circle class="c" cx="6" cy="18.6" r="3"/><circle class="c" cx="12.2" cy="18.6" r="3"/><circle class="c" cx="18.4" cy="18.6" r="3"/>
        <circle cx="6" cy="18.6" r="1.1"/><circle cx="12.2" cy="18.6" r="1.1"/><circle cx="18.4" cy="18.6" r="1.1"/>`
    },
    'ropa': {
      nazwa: 'Ropa / surowce', grupa: 'inne', opis: 'kropla ropy: ropa naftowa, surowce, paliwo',
      rysunek: `
        <path d="M12 1.8 C9.6 5.4 4.8 10.2 4.8 15.2 A7.2 7.2 0 0 0 19.2 15.2 C19.2 10.2 14.4 5.4 12 1.8 Z"/>
        <path class="b" d="M8.2 15.6 C8.2 13.6 9.2 12 10.4 10.6 C10 13 10.2 15.4 11.8 17.4 C9.6 17.6 8.2 17 8.2 15.6 Z"/>`
    },
    'zboze': {
      nazwa: 'Rolnictwo / głód', grupa: 'inne', opis: 'kłos zboża: rolnictwo, żniwa, zboże, głód',
      rysunek: `
        <path class="l" d="M12 22.4 V8"/>
        <ellipse cx="12" cy="4.4" rx="1.9" ry="3.4"/>
        <ellipse cx="8.4" cy="8.8" rx="1.8" ry="3.4" transform="rotate(-38 8.4 8.8)"/>
        <ellipse cx="15.6" cy="8.8" rx="1.8" ry="3.4" transform="rotate(38 15.6 8.8)"/>
        <ellipse cx="8.4" cy="14" rx="1.8" ry="3.4" transform="rotate(-38 8.4 14)"/>
        <ellipse cx="15.6" cy="14" rx="1.8" ry="3.4" transform="rotate(38 15.6 14)"/>`
    },
    'gory': {
      nazwa: 'Góry / przełęcz', grupa: 'inne', opis: 'szczyty: walki w górach, przełęcz, Alpy, Kaukaz',
      rysunek: `
        <path d="M0.8 21 L8.8 6.6 L12.6 13.2 L15.8 8.2 L23.2 21 Z"/>
        <path class="b" d="M8.8 6.6 L11.4 11.4 L9.8 10.6 L8.8 12.2 L7.4 10.7 L6.2 11.5 Z M15.8 8.2 L17.8 11.8 L16.6 11.2 L15.8 12.4 L14.9 11.2 L13.8 11.8 Z"/>`
    },
    'platek': {
      nazwa: 'Zima / mróz', grupa: 'inne', opis: 'płatek śniegu: zima, mróz, kampania zimowa',
      rysunek: `
        <path class="l" d="M12 2.4 V21.6"/><path class="l1" d="M9.2 4.8 L12 7.6 L14.8 4.8 M9.2 19.2 L12 16.4 L14.8 19.2"/>
        <path class="l" d="M12 2.4 V21.6" transform="rotate(60 12 12)"/><path class="l1" d="M9.2 4.8 L12 7.6 L14.8 4.8 M9.2 19.2 L12 16.4 L14.8 19.2" transform="rotate(60 12 12)"/>
        <path class="l" d="M12 2.4 V21.6" transform="rotate(120 12 12)"/><path class="l1" d="M9.2 4.8 L12 7.6 L14.8 4.8 M9.2 19.2 L12 16.4 L14.8 19.2" transform="rotate(120 12 12)"/>`
    },
    'puchar': {
      nazwa: 'Sport / igrzyska', grupa: 'inne', opis: 'puchar: igrzyska olimpijskie, zawody, nagroda',
      rysunek: `
        <path d="M6.6 2.8 H17.4 V9 C17.4 12.4 15 14.6 12 14.6 C9 14.6 6.6 12.4 6.6 9 Z"/>
        <path class="l" d="M6.6 5 H3.4 C3.4 9 4.6 10.6 7 11 M17.4 5 H20.6 C20.6 9 19.4 10.6 17 11"/>
        <path d="M10.8 14.4 H13.2 V18 H10.8 Z M7.4 18 H16.6 V21.6 H7.4 Z"/>`
    },
    'statek': {
      nazwa: 'Statek handlowy / konwój morski', grupa: 'inne', opis: 'frachtowiec z kontenerami: handel morski, konwoje, transport morski',
      rysunek: `
        <path d="M1.6 14.6 H22.4 L19 20 H5 Z"/>
        <path d="M13.2 14.6 V9.8 H18.4 V14.6 Z M14.8 9.8 V5.6 H16.8 V9.8 Z"/>
        <path d="M3.4 10.6 H7.4 V14.6 H3.4 Z M8.2 10.6 H12.2 V14.6 H8.2 Z"/>
        <path class="l1" d="M1.5 22.4 q2.625 -1.4 5.25 0 t5.25 0 t5.25 0 t5.25 0"/>`
    },
    'kopalnia': {
      nazwa: 'Kopalnia / węgiel', grupa: 'inne', opis: 'skrzyżowane kilofy: kopalnia, węgiel, górnictwo, praca w kopalni',
      rysunek: `
        <path class="l" d="M4 20.6 L19 5.4 M20 20.6 L5 5.4"/>
        <path class="l" d="M14 3.6 C18.4 3.6 21 6 21.4 9.6 M10 3.6 C5.6 3.6 3 6 2.6 9.6"/>`
    },
    'energia': {
      nazwa: 'Energia / elektrownia', grupa: 'inne', opis: 'błyskawica: energia, elektrownia, sieć elektryczna, zapora wodna',
      rysunek: `
        <path d="M14 1.4 L4.8 13.6 H10.6 L9 22.6 L19.4 9.6 H13.4 Z"/>`
    },
    'burza': {
      nazwa: 'Burza / pogoda', grupa: 'inne', opis: 'chmura z błyskawicą: burza, załamanie pogody, nawałnica',
      rysunek: `
        <path d="M6.8 15.4 C4 15.4 2.4 13.4 2.4 11.2 C2.4 8.8 4.2 7 6.6 7 C7.4 4.4 9.6 2.8 12.4 2.8 C15.8 2.8 18.2 5.2 18.6 8 C20.8 8.2 22.4 10 22.4 12.2 C22.4 14 21 15.4 19 15.4 Z"/>
        <path class="b" d="M13.4 11.4 L8.8 18 H12 L10.4 23 L16.4 15.4 H13 L14.8 11.4 Z"/>`
    },
    'kamera': {
      nazwa: 'Film / kronika filmowa', grupa: 'inne', opis: 'kamera filmowa: film, kronika filmowa, propaganda filmowa',
      rysunek: `
        <path d="M2.4 8.6 H15.4 V18.8 H2.4 Z"/>
        <path d="M15.4 11.2 L22 7.8 V19.6 L15.4 16.2 Z"/>
        <circle cx="6.2" cy="5.6" r="3.2"/><circle cx="12" cy="5.6" r="3.2"/>
        <circle class="c" cx="6.2" cy="5.6" r="1.1"/><circle class="c" cx="12" cy="5.6" r="1.1"/>`
    },
    'zloto': {
      nazwa: 'Złoto / rezerwy', grupa: 'inne', opis: 'sztaby złota: rezerwy złota, skarb państwa, wywóz złota',
      rysunek: `
        <path d="M1.8 21 L3.6 15.6 H10.8 L12.6 21 Z"/>
        <path d="M11.4 21 L13.2 15.6 H20.4 L22.2 21 Z"/>
        <path d="M6.6 14.8 L8.4 9.4 H15.6 L17.4 14.8 Z"/>`
    },
    'kompas': {
      nazwa: 'Wyprawa / kierunek', grupa: 'inne', opis: 'kompas: wyprawa, wyznaczenie kierunku, nawigacja, rozpoznanie',
      rysunek: `
        <circle class="l" cx="12" cy="12" r="9.4"/>
        <path d="M12 3.8 L15 12 H9 Z"/>
        <path class="c" d="M12 20.2 L15 12 H9 Z"/>
        <circle cx="12" cy="12" r="1.3"/>`
    },
    'lotnisko': {
      nazwa: 'Lotnisko / pas startowy', grupa: 'inne', opis: 'pas startowy: lotnisko, baza lotnicza',
      rysunek: `
        <path d="M8.4 2.4 H15.6 L21.6 21.8 H2.4 Z"/>
        <path class="c" d="M11.3 5.2 H12.7 V8.6 H11.3 Z M11 11.2 H13 V15.4 H11 Z M10.6 18 H13.4 V21.8 H10.6 Z"/>`
    },
    'wulkan': {
      nazwa: 'Wulkan / erupcja', grupa: 'inne', opis: 'wybuch wulkanu: erupcja, klęska żywiołowa',
      rysunek: `
        <path d="M1.4 21.8 L8.6 10 H15.4 L22.6 21.8 Z"/>
        <path class="b" d="M8.8 10 L9.6 5 L11.2 7.6 L12.2 2.4 L13.6 7.4 L15 5 L15.4 10 Z"/>
        <path class="c" d="M11 12.4 H13 V21.8 H11 Z"/>`
    },
    'kielek': {
      nazwa: 'Utworzenie / początek', grupa: 'inne', opis: 'kiełek: utworzenie organizacji, urzędu lub władz, początek, zawiązanie',
      rysunek: `
        <path class="l" d="M12 22 V11 M4.6 22 H19.4"/>
        <path d="M12 12.4 C6.8 12.8 3.6 9.8 3.2 4.6 C8.4 4.4 11.6 7.2 12 12.4 Z"/>
        <path d="M12 14.6 C13 9.6 16.4 6.6 21.2 6.4 C21.6 11.6 17.8 14.6 12 14.6 Z"/>`
    },

    // ---------- dalsze symbole (ucieczka, zmiany władzy, operacje, represje) ----------
    'ucieczka': {
      nazwa: 'Ucieczka', grupa: 'polityka', opis: 'biegnąca postać z liniami ruchu: ucieczka (władcy, rządu, więźniów, ludności), zbiegostwo',
      rysunek: `
        <circle cx="14.6" cy="4.4" r="2.5"/>
        <path class="l" d="M13.4 8.4 L10.2 14.2 L14.4 16.8 L12.8 21.6 M13.4 8.4 L17.8 11.2 L20.4 9.2 M12.2 10.6 L8 10.2 L5.8 12.8 M10.2 14.2 L7.4 17.8 L3.6 18"/>
        <path class="l1" d="M1.4 7.4 H6.4 M2.6 10.4 H4.6"/>`
    },
    'zmiana-rzadu': {
      nazwa: 'Zmiana w rządzie', grupa: 'polityka', opis: 'postać w pętli wymiany: zastąpienie ministra lub premiera, dymisja i nowy gabinet, zmiana na stanowisku',
      rysunek: `
        <circle cx="12" cy="9.4" r="2.9"/>
        <path d="M6.8 17.6 C6.8 13.8 9 12.6 12 12.6 C15 12.6 17.2 13.8 17.2 17.6 Z"/>
        <path class="l" d="M3.4 11.6 A9 9 0 0 1 17.4 3.8 M20.6 12.4 A9 9 0 0 1 6.6 20.2"/>
        <path d="M18.8 1.6 L19.4 7.4 L13.8 5.8 Z M5.2 22.4 L4.6 16.6 L10.2 18.2 Z"/>`
    },
    'trzesienie': {
      nazwa: 'Trzęsienie ziemi', grupa: 'inne', opis: 'pęknięty grunt i przechylony budynek: trzęsienie ziemi, tektoniczna klęska żywiołowa',
      rysunek: `
        <path d="M1.6 15 H10.4 L9 17.6 L11.6 19.4 L10 22.4 H1.6 Z"/>
        <path d="M13.8 18.4 H22.4 V22.4 H12.6 L14.4 20.4 Z"/>
        <path d="M2.8 15 V8.4 L6.2 5.6 L9.6 8.4 V15 Z"/>
        <path class="c" d="M4.6 9.4 H6.2 V11 H4.6 Z M4.6 12.2 H6.2 V13.8 H4.6 Z"/>
        <path d="M15 18.4 V12.4 L18 10 L21 12.4 V18.4 Z" transform="rotate(13 18 18.4)"/>
        <path class="l1" d="M0.8 3.4 L2.4 5 M5.4 1 V3 M10.8 3 L9.4 4.6 M20.6 3.6 L22.2 5.2"/>`
    },
    'blokada': {
      nazwa: 'Blokada morska / gospodarcza', grupa: 'wojsko', opis: 'okręt zatrzymany przed zaporą: blokada morska, blokada gospodarcza, odcięcie szlaków dostaw',
      rysunek: `
        <path d="M1.6 14.6 H13.4 L11.6 18.6 H3.8 Z"/>
        <path d="M5.6 14 V10 H10.4 V14 Z M7.8 10 V7.2 H8.8 V10 Z"/>
        <path d="M16.2 2.4 H22.2 V21.6 H16.2 Z"/>
        <path class="c" d="M16.2 6.2 H22.2 V7 H16.2 Z M16.2 10.2 H22.2 V11 H16.2 Z M16.2 14.2 H22.2 V15 H16.2 Z M16.2 18.2 H22.2 V19 H16.2 Z M18.8 2.4 H19.6 V6.2 H18.8 Z M17.6 7 H18.4 V10.2 H17.6 Z M20.2 7 H21 V10.2 H20.2 Z M18.8 11 H19.6 V14.2 H18.8 Z M17.6 15 H18.4 V18.2 H17.6 Z M20.2 15 H21 V18.2 H20.2 Z M18.8 19 H19.6 V21.6 H18.8 Z"/>
        <path class="l1" d="M1.4 20.4 C3.4 19 5 21.8 7 20.4 S10.6 19 12.8 20.4"/>`
    },
    'bohater': {
      nazwa: 'Bohater / czyn bohaterski', grupa: 'wojsko', opis: 'postać w pelerynie z gwiazdą: bohaterski czyn, poświęcenie, bohater narodowy',
      rysunek: `
        <circle cx="12" cy="4.6" r="2.8"/>
        <path d="M8.2 8.4 H15.8 L22 21.4 H2 Z"/>
        <path class="c" d="M12 11.4 L13.1 13.8 L15.7 14.1 L13.8 15.9 L14.3 18.5 L12 17.2 L9.7 18.5 L10.2 15.9 L8.3 14.1 L10.9 13.8 Z"/>`
    },
    'zajecie-bez-walk': {
      nazwa: 'Zajęcie bez walki', grupa: 'polityka', opis: 'flaga na terytorium w przerywanym obrysie i gałązka oliwna: zajęcie terytorium przez wojsko bez walk, wkroczenie bez oporu',
      rysunek: `
        <path d="M2 17.6 C4.4 12.6 19.6 12.6 22 17.6 Z"/>
        <path class="l" d="M10.4 14 V2.6"/>
        <path d="M10.8 2.8 H19.6 L17.4 5.8 L19.6 8.8 H10.8 Z"/>
        <path class="l1" d="M2.4 22 C8 20.2 16 20.2 21.6 22"/>
        <ellipse cx="6.4" cy="20.2" rx="2" ry="0.95" transform="rotate(-24 6.4 20.2)"/>
        <ellipse cx="12" cy="19.4" rx="2" ry="0.95"/>
        <ellipse cx="17.6" cy="20.2" rx="2" ry="0.95" transform="rotate(24 17.6 20.2)"/>`
    },
    'pomysl': {
      nazwa: 'Pomysł / koncepcja', grupa: 'polityka', opis: 'żarówka: pomysł, koncepcja, inicjatywa, projekt jeszcze niezrealizowany',
      rysunek: `
        <path d="M12 2.2 C7.8 2.2 5.2 5.2 5.2 8.8 C5.2 11.4 6.6 12.8 7.8 14.4 C8.6 15.4 8.8 16 8.8 17 H15.2 C15.2 16 15.4 15.4 16.2 14.4 C17.4 12.8 18.8 11.4 18.8 8.8 C18.8 5.2 16.2 2.2 12 2.2 Z"/>
        <path d="M8.8 18.4 H15.2 V20 H8.8 Z M10 21 H14 V22.2 H10 Z"/>
        <path class="c" d="M9.6 13.8 L10.8 8.8 L12 11.6 L13.2 8.8 L14.4 13.8 L13.4 13.8 L13 11.4 L12 13.6 L11 11.4 L10.6 13.8 Z"/>`
    },
    'pobor': {
      nazwa: 'Pobór / powołanie do wojska', grupa: 'wojsko', opis: 'karta powołania z hełmem: pobór wojskowy, powołanie rezerwistów, rejestracja poborowych',
      rysunek: `
        <path d="M4.4 2.2 H16 L20.2 6.4 V21.8 H4.4 Z"/>
        <path class="c" d="M16 2.2 V6.4 H20.2 Z"/>
        <path class="b" d="M7.4 11.6 C7.4 9 9.2 7.4 11.6 7.4 C14 7.4 15.8 9 15.8 11.6 Z M6.8 12.4 H16.4 V13.6 H6.8 Z"/>
        <path class="c" d="M7 15.4 H17.6 V16.6 H7 Z M7 18.4 H14.4 V19.6 H7 Z"/>`
    },
    'komandos': {
      nazwa: 'Operacja specjalna / komandosi', grupa: 'wojsko', opis: 'sztylet ze skrzydłami: operacja specjalna, rajd komandosów, desant dywersyjny, tajna misja',
      rysunek: `
        <path d="M12 1.6 L14.2 14.4 H9.8 Z"/>
        <path d="M8 14.4 H16 V16.2 H8 Z M11 16.2 H13 V19.6 H11 Z"/>
        <circle cx="12" cy="21" r="1.5"/>
        <path d="M8 13.6 C6 13.4 3.4 11.8 1.4 8.6 C4.6 9.6 6.4 9.2 8 8.4 Z M16 13.6 C18 13.4 20.6 11.8 22.6 8.6 C19.4 9.6 17.6 9.2 16 8.4 Z"/>`
    },
    'cios-w-plecy': {
      nazwa: 'Cios w plecy / zdrada', grupa: 'polityka', opis: 'sztylet wbity w plecy: cios w plecy, zdrada sojusznika, nagła napaść na dotychczasowego partnera',
      rysunek: `
        <circle cx="10.4" cy="5.6" r="3.2"/>
        <path d="M2.8 22 C2.8 14.6 6 10.8 10.4 10.8 C14.8 10.8 18 14.6 18 22 Z"/>
        <path class="c" d="M11.4 17.6 L16.6 10.4 L18.2 11.6 L12.6 18.6 Z"/>
        <path class="l" d="M17.6 11 L21.8 4.6 M15.6 8.6 L19.6 11.8"/>`
    },
    'komora-gazowa': {
      nazwa: 'Komora gazowa / zagłada', grupa: 'represje', opis: 'budynek z kominem i hermetycznymi drzwiami: komora gazowa, obóz zagłady, masowa zagłada',
      rysunek: `
        <path d="M2 21.6 V10.4 H17 V21.6 Z"/>
        <path d="M17.6 21.6 V4 H21.6 V21.6 Z"/>
        <circle cx="19.6" cy="1.9" r="1.4"/>
        <path class="c" d="M4.6 14.4 H9.2 V21.6 H4.6 Z M11.6 13.2 H14.6 V16.2 H11.6 Z"/>
        <circle class="b" cx="6.9" cy="17.4" r="1"/>`
    },
    'abdykacja': {
      nazwa: 'Abdykacja / zmiana władcy', grupa: 'polityka', opis: 'pęknięta korona: abdykacja, śmierć lub obalenie władcy, przejęcie władzy przez nowy rząd',
      rysunek: `
        <path d="M2.8 8.8 L7.6 13.2 L12 5.2 L11 10 L13 13 L11.4 17.8 H4.8 Z"/>
        <path d="M4.8 19.2 H11 V21.6 H4.8 Z"/>
        <circle cx="2.8" cy="7.6" r="1.6"/>
        <g transform="translate(2.4 3.4) rotate(12 12 18)">
          <path d="M12 5.2 L16.4 13.2 L21.2 8.8 L19.2 17.8 H11.4 L13 13 L11 10 Z"/>
          <path d="M12.4 19.2 H19.2 V21.6 H12.4 Z"/>
          <circle cx="12" cy="3.6" r="1.6"/><circle cx="21.2" cy="7.6" r="1.6"/>
        </g>`
    },
    'jednostki': {
      nazwa: 'Jednostki w gotowości / garnizon', grupa: 'wojsko', opis: 'oddział ze znakiem piechoty i flagą: przygotowane jednostki, garnizon, wojska na pozycjach (np. Brytyjczycy na Krecie)',
      rysunek: `
        <path class="l" d="M5 2.2 V8"/>
        <path d="M5.4 2.4 H12 L10.6 4.6 L12 6.8 H5.4 Z"/>
        <path d="M2.4 9.6 H21.6 V20.6 H2.4 Z"/>
        <path class="c" d="M2.4 9.6 L4.6 9.6 L21.6 19.3 V20.6 H19.4 L2.4 10.9 Z M21.6 9.6 H19.4 L2.4 19.3 V20.6 H4.6 L21.6 10.9 Z"/>`
    },
    'zdobycie': {
      nazwa: 'Zdobycie celu', grupa: 'wojsko', opis: 'strzała w tarczy celu: zdobycie miasta, obiektu lub zasobów, osiągnięcie celu operacji, zdobycz',
      rysunek: `
        <circle class="l" cx="11" cy="13" r="8.4"/>
        <circle class="l" cx="11" cy="13" r="4.6"/>
        <circle cx="11" cy="13" r="1.8"/>
        <path class="l" d="M11 13 L20.4 3.6"/>
        <path d="M17.4 1.6 L22.4 1.6 L22.4 6.6 L21 5.2 L18.8 7.4 L16.6 5.2 L18.8 3 Z"/>`
    },
    'okupacja': {
      nazwa: 'Okupacja', grupa: 'wojsko', opis: 'obszar zakreskowany jak na mapach sztabowych: okupacja terytorium, strefa okupacyjna, administracja wojskowa',
      rysunek: `
        <path d="M3 3 H21 V21 H3 Z"/>
        <path class="c" d="M8.1 3 L9.9 3 L3 9.9 L3 8.1 Z M14.1 3 L15.9 3 L3 15.9 L3 14.1 Z M20.1 3 L21 3 L21 3.9 L3.9 21 L3 21 L3 20.1 Z M21 8.1 L21 9.9 L9.9 21 L8.1 21 Z M21 14.1 L21 15.9 L15.9 21 L14.1 21 Z"/>`
    },
    'pytajnik': {
      nazwa: 'Pytanie / niewiadoma', grupa: 'inne', opis: 'pytajnik: niewiadoma, niejasne okoliczności, wydarzenie sporne lub niepotwierdzone, nierozstrzygnięty los',
      rysunek: `
        <path d="M5.8 8 A6.2 6.2 0 1 1 12 14.2 L12 11 A3 3 0 1 0 9 8 Z"/>
        <path d="M10.4 12 H13.6 V16.4 H10.4 Z"/>
        <circle cx="12" cy="20.2" r="1.9"/>`
    },
    'wtopa': {
      nazwa: 'Wpadka / fiasko / pudło', grupa: 'inne', opis: 'strzała wbita obok tarczy: wpadka, wtopa, fiasko, nieudana operacja, chybiony cel, błąd dowodzenia',
      rysunek: `
        <circle class="l" cx="9" cy="12" r="7.6"/>
        <circle class="l" cx="9" cy="12" r="3.8"/>
        <circle cx="9" cy="12" r="1.3"/>
        <path class="l" d="M20.4 20 V7.4"/>
        <path d="M18.4 18.4 L20.4 22.6 L22.4 18.4 Z"/>
        <path class="l1" d="M20.4 7.4 L17.8 4 M20.4 7.4 L23 4 M20.4 10.8 L17.8 7.4 M20.4 10.8 L23 7.4"/>`
    },
    // ---------- Gospodarka i zasoby (warstwa „Gospodarka” w menu Warstwy) ----------
    'szyb-naftowy': {
      nazwa: 'Szyb naftowy / pole naftowe', grupa: 'gospodarka', opis: 'wieża wiertnicza: złoża i wydobycie ropy naftowej, pole naftowe',
      rysunek: `
        <path class="l" d="M7.6 21 L10.9 3.2 M16.4 21 L13.1 3.2"/>
        <path class="l1" d="M8.9 14.4 H15.1 M9.9 9 H14.1 M8.9 14.4 L14.1 9 M15.1 14.4 L9.9 9 M8 19.6 L15.1 14.4 M16 19.6 L8.9 14.4"/>
        <path d="M2.6 20.2 H21.4 V22.8 H2.6 Z M9.8 1.2 H14.2 V3.8 H9.8 Z"/>`
    },
    'gaz': {
      nazwa: 'Gaz ziemny', grupa: 'gospodarka', opis: 'płomień: złoża i wydobycie gazu ziemnego, gazownia',
      rysunek: `
        <path d="M12 1.4 C13 5.4 18.8 8.4 18.8 14.8 A6.8 6.8 0 0 1 5.2 14.8 C5.2 11.2 7 9.2 8.4 7.2 C8.6 9.6 9.6 10.8 10.9 11.4 C10.4 7.8 11.1 4.4 12 1.4 Z"/>
        <path class="b" d="M12 12.4 C13.7 14.3 15.2 15.6 15.2 17.9 A3.2 3.2 0 0 1 8.8 17.9 C8.8 15.8 10.5 14.5 12 12.4 Z"/>`
    },
    'wegiel': {
      nazwa: 'Węgiel / zagłębie węglowe', grupa: 'gospodarka', opis: 'wagonik pełen bryłek węgla: kopalnie i złoża węgla, zagłębie węglowe',
      rysunek: `
        <circle cx="6.8" cy="8.2" r="2.7"/><circle cx="12" cy="6.8" r="3.2"/><circle cx="17.2" cy="8" r="2.9"/>
        <path d="M2.2 11.2 H21.8 L19.2 18.6 H4.8 Z"/>
        <path class="c" d="M4.2 13.6 H19.8 V14.8 H4.2 Z"/>
        <circle cx="7.6" cy="20.8" r="2"/><circle cx="16.4" cy="20.8" r="2"/>`
    },
    'ruda': {
      nazwa: 'Rudy metali', grupa: 'gospodarka', opis: 'bryła rudy z ziarnami metalu: złoża rud żelaza, miedzi, boksytu, niklu, cyny i innych metali',
      rysunek: `
        <path d="M2.4 18.4 L5.2 9.4 L10.8 4.8 L18.4 6.4 L21.8 13.6 L18.8 20.4 L6.8 21 Z"/>
        <circle class="b" cx="9.2" cy="11.2" r="1.5"/><circle class="b" cx="15.2" cy="10" r="1.15"/><circle class="b" cx="13.6" cy="16" r="1.7"/><circle class="b" cx="7.6" cy="16.8" r="1"/><circle class="b" cx="18.2" cy="14.4" r="0.9"/>`
    },
    'diament': {
      nazwa: 'Diamenty / kamienie szlachetne', grupa: 'gospodarka', opis: 'oszlifowany diament: złoża diamentów i kamieni szlachetnych',
      rysunek: `
        <path d="M6.2 3.4 H17.8 L22.2 9 L12 21.6 L1.8 9 Z"/>
        <path class="c" d="M2.4 8.4 H21.6 V9.6 H2.4 Z M8.4 9.6 H9.6 L12.4 19.4 L11.8 20.2 Z M14.4 9.6 H15.6 L12.6 18.8 L12.2 17.6 Z"/>`
    },
    'uran': {
      nazwa: 'Uran / surowce promieniotwórcze', grupa: 'gospodarka', opis: 'beczka ze znakiem promieniowania: złoża i kopalnie uranu',
      rysunek: `
        <path d="M5.2 4.6 C5.2 2.8 18.8 2.8 18.8 4.6 V20.6 C18.8 22.4 5.2 22.4 5.2 20.6 Z"/>
        <path class="c" d="M5.2 7.4 H18.8 V8.4 H5.2 Z M5.2 18.8 H18.8 V19.8 H5.2 Z"/>
        <path class="c" d="M12.53 12.69 L13.75 10.57 A3.5 3.5 0 0 1 15.5 13.6 L13.05 13.6 A1.05 1.05 0 0 0 12.53 12.69 Z M10.95 13.6 L8.5 13.6 A3.5 3.5 0 0 1 10.25 10.57 L11.47 12.69 A1.05 1.05 0 0 0 10.95 13.6 Z M12.53 14.51 L13.75 16.63 A3.5 3.5 0 0 1 10.25 16.63 L11.47 14.51 A1.05 1.05 0 0 0 12.53 14.51 Z"/>`
    },
    'fabryka-czolgow': {
      nazwa: 'Fabryka czołgów i pojazdów', grupa: 'gospodarka', opis: 'hala fabryczna z czołgiem: zakłady produkujące czołgi, działa samobieżne, pojazdy wojskowe',
      rysunek: `
        <path d="M1.8 21.8 V9.2 L6.8 12.2 V9.2 L11.8 12.2 V9.2 L16.8 12.2 V2.6 H21 V21.8 Z"/>
        <path class="c" d="M4 18 H18.2 L16.8 20.4 H5.4 Z M7.4 14.6 H12.8 V17.2 H7.4 Z M12.8 15.4 H18.4 V16.4 H12.8 Z"/>`
    },
    'fabryka-samolotow': {
      nazwa: 'Fabryka samolotów', grupa: 'gospodarka', opis: 'hangar z samolotem: wytwórnie samolotów i silników lotniczych',
      rysunek: `
        <path d="M1.6 21.8 V12 A10.4 9 0 0 1 22.4 12 V21.8 Z"/>
        <path class="c" d="M11.3 9.4 H12.7 V20.6 H11.3 Z M4.6 14.4 L11.3 12.8 V15.2 L4.6 16 Z M19.4 14.4 L12.7 12.8 V15.2 L19.4 16 Z M8.6 20.4 L11.3 18.8 V20.6 Z M15.4 20.4 L12.7 18.8 V20.6 Z"/>`
    },
    'stocznia': {
      nazwa: 'Stocznia okrętowa', grupa: 'gospodarka', opis: 'dźwig nad kadłubem statku: stocznie budujące okręty wojenne i statki',
      rysunek: `
        <path class="l" d="M4.6 21 V3.2 H19.8 M4.6 6.6 L8 3.2 M17.2 3.2 V8.2"/>
        <path d="M15.6 8.2 H18.8 V10 H15.6 Z"/>
        <path d="M8 13.6 H22.8 L20.4 18.8 H9.6 Z"/>
        <path class="l1" d="M1.5 22.2 q2.625 -1.4 5.25 0 t5.25 0 t5.25 0 t5.25 0"/>`
    },
    'amunicja': {
      nazwa: 'Fabryka broni i amunicji', grupa: 'gospodarka', opis: 'trzy pociski: zakłady zbrojeniowe, arsenały, produkcja broni strzeleckiej, dział i amunicji',
      rysunek: `
        <path d="M3 21.8 V12 C3 9 4.2 7 5.6 5.6 C7 7 8.2 9 8.2 12 V21.8 Z"/>
        <path d="M9.4 21.8 V9.6 C9.4 6.4 10.6 4.2 12 2.6 C13.4 4.2 14.6 6.4 14.6 9.6 V21.8 Z"/>
        <path d="M15.8 21.8 V12 C15.8 9 17 7 18.4 5.6 C19.8 7 21 9 21 12 V21.8 Z"/>
        <path class="c" d="M3 16.4 H8.2 V17.6 H3 Z M9.4 14.6 H14.6 V15.8 H9.4 Z M15.8 16.4 H21 V17.6 H15.8 Z"/>`
    },
    'elektrownia-cieplna': {
      nazwa: 'Elektrownia cieplna (węgiel, gaz, ropa)', grupa: 'gospodarka', opis: 'budynek z kominami i błyskawicą: elektrownia węglowa, gazowa lub olejowa, elektrociepłownia',
      rysunek: `
        <path d="M1.8 21.8 V11.4 H7.6 V3.6 H10.4 V11.4 H13.4 V2.2 H16.2 V11.4 H22.2 V21.8 Z"/>
        <path class="c" d="M13.4 12.8 L8.8 18.2 H11.6 L10.6 21.4 L15.6 15.6 H12.6 L14.4 12.8 Z"/>`
    },
    'elektrownia-wodna': {
      nazwa: 'Elektrownia wodna / zapora', grupa: 'gospodarka', opis: 'zapora z wodą i błyskawicą: hydroelektrownia, zapora wodna',
      rysunek: `
        <path d="M8.6 2.6 H12.6 L16.6 21.8 H6.2 Z"/>
        <path class="l1" d="M1.2 8 q1.7 -1.3 3.4 0 t3.4 0 M1.2 12.4 q1.7 -1.3 3.4 0 t3.4 0 M1.2 16.8 q1.7 -1.3 3.4 0 t3.4 0"/>
        <path d="M21.2 6.6 L17.6 12.8 H20 L18.8 18.4 L23 11.2 H20.6 L22.2 6.6 Z"/>`
    },
    'elektrownia-jadrowa': {
      nazwa: 'Elektrownia jądrowa', grupa: 'gospodarka', opis: 'chłodnia kominowa z parą i kopuła reaktora: elektrownia atomowa',
      rysunek: `
        <path d="M1.8 21.8 C3.4 17 3.8 12.6 2.8 8 H11 C10 12.6 10.4 17 12 21.8 Z"/>
        <path d="M13.4 21.8 V15 A4.7 4.7 0 0 1 22.8 15 V21.8 Z"/>
        <path class="l1" d="M5 6 C4.2 4.6 5.8 3.6 5 1.8 M8.8 6 C8 4.6 9.6 3.6 8.8 1.8"/>`
    },
    'ciesnina': {
      nazwa: 'Cieśnina strategiczna', grupa: 'gospodarka', opis: 'wąskie przejście między lądami ze strzałką żeglugi: cieśnina, wąskie gardło szlaków morskich',
      rysunek: `
        <path d="M1.6 1.8 H22.4 V7.2 C19 7.2 16.8 9.4 12 9.4 C7.2 9.4 5 7.2 1.6 7.2 Z"/>
        <path d="M1.6 22.2 H22.4 V16.8 C19 16.8 16.8 14.6 12 14.6 C7.2 14.6 5 16.8 1.6 16.8 Z"/>
        <path class="l1" d="M2.4 12 H18.6"/>
        <path d="M18 9.6 L22.6 12 L18 14.4 Z"/>`
    },
    'kanal': {
      nazwa: 'Kanał żeglugowy', grupa: 'gospodarka', opis: 'prosty kanał między brzegami ze śluzą: kanał morski lub śródlądowy (Sueski, Panamski, Kiloński…)',
      rysunek: `
        <path d="M1.6 2.6 H22.4 V8 H1.6 Z M1.6 16 H22.4 V21.4 H1.6 Z"/>
        <path class="l" d="M8.8 8.6 L11 12 L8.8 15.4 M15.2 8.6 L13 12 L15.2 15.4"/>
        <path class="l1" d="M2 12 H5.6 M18.4 12 H22"/>`
    },
    'huta': {
      nazwa: 'Huta / kombinat metalurgiczny', grupa: 'gospodarka', opis: 'kadź wylewająca płynny metal do wlewnicy: huta stali, żelaza, aluminium lub miedzi, kombinat metalurgiczny',
      rysunek: `
        <path d="M2.4 3 H14.2 L16.4 4.4 L13.6 5.4 L12.4 11.6 H4.2 Z"/>
        <path class="l1" d="M8.3 3 V0.8"/>
        <path class="l" d="M15.4 5.6 C16.6 8.6 15.4 11.8 16.2 15.4"/>
        <path d="M9.6 16.6 H22.6 V21.8 H9.6 Z"/>
        <path class="c" d="M11.2 16.6 H21 V18.4 H11.2 Z"/>
        <circle cx="19.6" cy="13.4" r="0.95"/><circle cx="12.6" cy="14" r="0.8"/><circle cx="21.4" cy="10.8" r="0.7"/>
        <path d="M1.6 21.8 V14.6 H7.6 V21.8 Z"/>`
    },
    'fabryka-samochodow': {
      nazwa: 'Fabryka samochodów i maszyn', grupa: 'gospodarka', opis: 'hala fabryczna z samochodem: zakłady samochodowe, ciągników, lokomotyw i maszyn',
      rysunek: `
        <path d="M1.8 21.8 V9.2 L6.8 12.2 V9.2 L11.8 12.2 V9.2 L16.8 12.2 V2.6 H21 V21.8 Z"/>
        <path class="c" d="M4 18.8 V16.6 L6.4 16 L8.8 13.6 H13.8 L16.2 16 L18.6 16.6 V18.8 Z"/>
        <path class="b" d="M9.4 14.4 H13.3 L14.8 16 H8 Z"/>
        <circle class="c" cx="7.4" cy="19.2" r="1.5"/><circle class="c" cx="15.4" cy="19.2" r="1.5"/>`
    },
    'zaklady-chemiczne': {
      nazwa: 'Zakłady chemiczne / rafineria', grupa: 'gospodarka', opis: 'kolumny destylacyjne z rurami i kolba: zakłady chemiczne, rafineria, synteza paliw, nawozy, kauczuk syntetyczny',
      rysunek: `
        <path d="M2.2 21.8 V6.4 A2.4 2.4 0 0 1 7 6.4 V21.8 Z"/>
        <path d="M8.8 21.8 V3.8 A2.2 2.2 0 0 1 13.2 3.8 V21.8 Z"/>
        <path class="l1" d="M7 9.4 H8.8 M13.2 7 H17.8 V10.4"/>
        <path d="M16.4 10.4 H19.2 V13.4 L22.8 21.8 H12.8 L16.4 13.4 Z"/>
        <path class="c" d="M2.2 12.4 H7 V13.6 H2.2 Z M8.8 10.2 H13.2 V11.4 H8.8 Z M14.6 18 H21 L22 20.4 H13.6 Z"/>`
    },
    'elektrownia-wiatrowa': {
      nazwa: 'Elektrownia wiatrowa / farma wiatrowa', grupa: 'gospodarka', opis: 'turbina wiatrowa z trzema łopatami: elektrownia i farma wiatrowa (lądowa lub morska)',
      rysunek: `
        <path d="M10.6 9.6 H13.4 L14.4 21.6 H9.6 Z"/>
        <path d="M10.9 8.2 L12 0.6 L13.1 8.2 Z M12.55 7.25 L18.6 12 L11.45 9.15 Z M11.45 7.25 L5.4 12 L12.55 9.15 Z"/>
        <circle cx="12" cy="8.2" r="1.8"/>
        <circle class="c" cx="12" cy="8.2" r="0.7"/>
        <path d="M6 21.2 H18 V22.8 H6 Z"/>`
    },
    'elektrownia-sloneczna': {
      nazwa: 'Elektrownia słoneczna', grupa: 'gospodarka', opis: 'słońce nad panelem fotowoltaicznym: elektrownia słoneczna (fotowoltaiczna lub skupiająca)',
      rysunek: `
        <circle cx="6.5" cy="5.5" r="2.6"/>
        <path class="l1" d="M6.5 0.6 V1.8 M6.5 9.2 V10.4 M1.6 5.5 H2.8 M10.2 5.5 H11.4 M3 2 L3.9 2.9 M9.1 8.1 L10 9 M10 2 L9.1 2.9 M3.9 8.1 L3 9"/>
        <path d="M7 11.4 H22.2 L19.6 18.6 H3.4 Z"/>
        <path class="c" d="M5 14.6 H21 L20.7 15.4 H4.7 Z M11.7 11.4 H12.5 L10.3 18.6 H9.5 Z M16.9 11.4 H17.7 L15.5 18.6 H14.7 Z"/>
        <path d="M11.4 18.6 H13.4 V21.2 H11.4 Z M7.6 21 H17.2 V22.6 H7.6 Z"/>`
    },
    magazyn: {
      nazwa: 'Magazyn / skład surowców', grupa: 'gospodarka', opis: 'hala magazynowa z bramą i skrzyniami: magazyny, składy surowców i towarów, zapasy strategiczne',
      rysunek: `
        <path d="M2.4 9.6 L12 3.2 L21.6 9.6 V21.6 H2.4 Z"/>
        <path class="c" d="M6.6 12.2 H17.4 V21.6 H6.6 Z"/>
        <path d="M8 17.2 H11.4 V20.6 H8 Z M12.6 17.2 H16 V20.6 H12.6 Z M10.3 13.4 H13.7 V16.2 H10.3 Z"/>
        <path class="c" d="M10.4 6.9 H13.6 V8.3 H10.4 Z"/>`
    },
    warsztat: {
      nazwa: 'Warsztat / mały zakład', grupa: 'gospodarka', opis: 'koło zębate: warsztat, manufaktura, mały zakład przemysłowy, rzemiosło',
      rysunek: `
        <path d="M9.7 1.3 L11.0 3.9 L13.0 3.9 L14.3 1.3 L17.9 2.9 L17.1 5.5 L18.5 6.9 L21.1 6.1 L22.7 9.7 L20.1 11.0 L20.1 13.0 L22.7 14.3 L21.1 17.9 L18.5 17.1 L17.1 18.5 L17.9 21.1 L14.3 22.7 L13.0 20.1 L11.0 20.1 L9.7 22.7 L6.1 21.1 L6.9 18.5 L5.5 17.1 L2.9 17.9 L1.3 14.3 L3.9 13.0 L3.9 11.0 L1.3 9.7 L2.9 6.1 L5.5 6.9 L6.9 5.5 L6.1 2.9 Z"/>
        <circle cx="12" cy="12" r="7.6"/>
        <circle class="c" cx="12" cy="12" r="3.3"/>`
    },
    kobalt: {
      nazwa: 'Kobalt / metale akumulatorowe', grupa: 'gospodarka', opis: 'ogniwo z błyskawicą: złoża i kopalnie kobaltu, litu i niklu, czyli metali do stopów i akumulatorów',
      rysunek: `
        <path d="M9 2.2 H15 V5.4 H9 Z"/>
        <path d="M5.4 5 H18.6 V22 H5.4 Z"/>
        <path class="c" d="M13.4 7.6 L8.6 14.2 H11.6 L10.4 19.6 L15.4 12.6 H12.4 Z"/>`
    },
    'metale-rzadkie': {
      nazwa: 'Metale ziem rzadkich', grupa: 'gospodarka', opis: 'trzy kryształy na skale: złoża metali ziem rzadkich i innych rzadkich pierwiastków',
      rysunek: `
        <path d="M12 1.6 L15.4 6.6 V18.6 H8.6 V6.6 Z"/>
        <path d="M5 8.4 L7.6 11.4 V18.6 H2.6 V11.6 Z M19 9.6 L21.4 12.4 V18.6 H16.4 V12.6 Z"/>
        <path class="c" d="M11.6 6.4 H12.4 V18.6 H11.6 Z M4.7 11.4 H5.4 V18.6 H4.7 Z M18.6 12.4 H19.3 V18.6 H18.6 Z"/>
        <path d="M1.4 18.6 H22.6 V22 H1.4 Z"/>`
    },
    'firma-zagraniczna': {
      nazwa: 'Firma zagraniczna / kapitał obcy', grupa: 'gospodarka', opis: 'fabryka pod globusem: inwestycja zagraniczna, filia obcego koncernu, kapitał zagraniczny, koncesja',
      rysunek: `
        <path d="M1.6 22 V14.4 L6.8 17.2 V14.4 L12 17.2 V14.4 L17.2 17.2 V13.2 H22.4 V22 Z"/>
        <path class="c" d="M3.8 19 H5.8 V20.6 H3.8 Z M9 19 H11 V20.6 H9 Z M14.2 19 H16.2 V20.6 H14.2 Z"/>
        <circle class="l1" cx="10" cy="6.6" r="5"/>
        <path class="l1" d="M5 6.6 H15 M10 1.6 C7.4 4.2 7.4 9 10 11.6 C12.6 9 12.6 4.2 10 1.6"/>`
    },
    'panstwo-satelickie': {
      nazwa: 'Państwo satelickie / zależne', grupa: 'polityka', opis: 'mały krążek na orbicie dużego: państwo satelickie, marionetkowe, protektorat, państwo zależne od mocarstwa',
      rysunek: `
        <circle class="l1" cx="10" cy="14" r="9.2"/>
        <circle cx="10" cy="14" r="5.6"/>
        <path class="c" d="M10 10.6 L10.9 12.9 L13.3 13 L11.4 14.5 L12.1 16.9 L10 15.5 L7.9 16.9 L8.6 14.5 L6.7 13 L9.1 12.9 Z"/>
        <circle cx="17.3" cy="8.4" r="3.4"/>
        <circle class="c" cx="17.3" cy="8.4" r="1.2"/>`
    },
    'dom-dlugi': {
      nazwa: 'Dom długi / lud', grupa: 'ludy', opis: 'długi dom na palach z rzędem drzwi: dom długi, wspólnota, rdzenny lud, osada tradycyjna',
      rysunek: `
        <path d="M1.2 10.2 L4.6 5.4 H19.4 L22.8 10.2 Z"/>
        <path d="M2.8 11 H21.2 V15.6 H2.8 Z"/>
        <path class="c" d="M5.2 12 H6.6 V15.6 H5.2 Z M9.3 12 H10.7 V15.6 H9.3 Z M13.3 12 H14.7 V15.6 H13.3 Z M17.4 12 H18.8 V15.6 H17.4 Z"/>
        <path class="l1" d="M4 15.6 V20.6 M8 15.6 V20.6 M12 15.6 V20.6 M16 15.6 V20.6 M20 15.6 V20.6 M2.4 18.4 H21.6"/>`
    },
    'maska': {
      nazwa: 'Maska / taniec obrzędowy', grupa: 'ludy', opis: 'maska z rogami i zębami: taniec w maskach, teatr obrzędowy, hudoq',
      rysunek: `
        <path d="M5.2 7 C3.4 5.6 2.6 3.8 3 1.6 C5 2.4 6.8 3.6 8 5 H16 C17.2 3.6 19 2.4 21 1.6 C21.4 3.8 20.6 5.6 18.8 7 V13 C18.8 18 15.6 22.2 12 22.2 C8.4 22.2 5.2 18 5.2 13 Z"/>
        <path class="c" d="M7 9.4 L11 11 C10.4 12.8 7.8 12.6 7 9.4 Z M17 9.4 L13 11 C13.6 12.8 16.2 12.6 17 9.4 Z M8.4 15.6 H15.6 C15.2 18.2 13.8 19.4 12 19.4 C10.2 19.4 8.8 18.2 8.4 15.6 Z"/>
        <path class="b" d="M9.6 15.6 L10.4 17.4 L11.2 15.6 Z M12.8 15.6 L13.6 17.4 L14.4 15.6 Z"/>`
    },
    'tkanina': {
      nazwa: 'Tkactwo / tkanina', grupa: 'ludy', opis: 'tkanina we wzór rombów z frędzlami: ośrodek tkacki, ikat, pua kumbu',
      rysunek: `
        <path d="M4.4 2.4 H19.6 V18 H4.4 Z"/>
        <path class="c" d="M12 4 L15 7.2 L12 10.4 L9 7.2 Z M12 10.8 L15 14 L12 17.2 L9 14 Z M5.6 7.2 L7.4 5.2 V9.2 Z M18.4 7.2 L16.6 5.2 V9.2 Z M5.6 14 L7.4 12 V16 Z M18.4 14 L16.6 12 V16 Z"/>
        <path class="l1" d="M5.4 18 V21.8 M8.1 18 V21.8 M10.7 18 V21.8 M13.3 18 V21.8 M15.9 18 V21.8 M18.6 18 V21.8"/>`
    },
    'rzezba': {
      nazwa: 'Rzeźba / słup obrzędowy', grupa: 'ludy', opis: 'rzeźbiony słup z twarzą i skrzydłami: rzeźba, totem, słup nagrobny',
      rysunek: `
        <path d="M8.6 1.8 H15.4 V22.2 H8.6 Z"/>
        <path d="M8.6 9.4 L1.8 7.4 L3.6 11.4 L8.6 12.8 Z M15.4 9.4 L22.2 7.4 L20.4 11.4 L15.4 12.8 Z"/>
        <path class="c" d="M9.8 4 H11.3 V5.6 H9.8 Z M12.7 4 H14.2 V5.6 H12.7 Z M10.2 7 H13.8 V8.2 H10.2 Z M9.8 14.2 H11.3 V15.8 H9.8 Z M12.7 14.2 H14.2 V15.8 H12.7 Z M10.2 17.4 H13.8 V18.8 H10.2 Z"/>`
    },
    'malowidlo': {
      nazwa: 'Malowidło / sztuka naskalna', grupa: 'ludy', opis: 'odcisk dłoni: malowidła naskalne i ścienne',
      rysunek: `
        <path d="M7.4 21.8 C5.6 19 3.6 16.6 1.9 14.6 C1.3 13 3.1 12.2 4.3 13.3 L6.9 15.4 L5.7 6.2 C5.7 4.4 7.9 4.3 8.3 6 L9.6 11.4 L10.1 3.4 C10.3 1.7 12.6 1.7 12.8 3.4 L13.1 11.3 L15.2 4.5 C15.8 2.9 17.9 3.4 17.7 5.2 L16.4 12.3 L19.3 8.3 C20.4 7 22.1 8.1 21.4 9.7 C19.9 13.4 18.6 18 16.8 21.8 Z"/>`
    },
    'jaskinia': {
      nazwa: 'Jaskinia / stanowisko archeologiczne', grupa: 'ludy', opis: 'skała z wejściem do jaskini: jaskinia, prehistoria, wykopaliska',
      rysunek: `
        <path d="M1.6 21 L4.6 10.6 L9 7.2 L11.4 3 L16.2 5.4 L19.4 11.4 L22.4 21 Z"/>
        <path class="c" d="M7 21 C7 14.8 9.2 11.8 12.2 11.8 C15.2 11.8 17.2 14.8 17.2 21 Z"/>
        <path d="M10.4 11.6 L11.3 15.4 L12.1 11.6 Z M13 11.6 L13.8 14.2 L14.6 12 Z"/>`
    },
    'lutnia': {
      nazwa: 'Muzyka tradycyjna', grupa: 'ludy', opis: 'lutnia sape: muzyka, instrumenty, pieśni',
      rysunek: `
        <g transform="rotate(38 12 12)"><path d="M9 11 H15 V20 C15 22 13.6 23 12 23 C10.4 23 9 22 9 20 Z"/><path d="M10.9 3 H13.1 V11 H10.9 Z M9.4 0.6 H14.6 L13.4 3.4 H10.6 Z"/>
        <path class="c" d="M10.6 18.6 H13.4 V20 H10.6 Z M11.4 12 H11.9 V18.6 H11.4 Z M12.3 12 H12.8 V18.6 H12.3 Z"/></g>`
    },
    'tatuaz': {
      nazwa: 'Tatuaż / ozdoby ciała', grupa: 'ludy', opis: 'rozeta ze spiralą (bunga terung): tatuaż, ozdoby ciała',
      rysunek: `
        <path d="M12 1.6 L14.6 5.6 L19.4 4.6 L18.4 9.4 L22.4 12 L18.4 14.6 L19.4 19.4 L14.6 18.4 L12 22.4 L9.4 18.4 L4.6 19.4 L5.6 14.6 L1.6 12 L5.6 9.4 L4.6 4.6 L9.4 5.6 Z"/>
        <circle class="c" cx="12" cy="12" r="4.8"/><path class="l1" d="M12 12 C12.6 11 14 11.6 13.6 13 C13 14.8 10 14.6 9.6 12.4 C9.3 10 11.6 8.6 13.6 9.2"/>`
    },
    'obrzed': {
      nazwa: 'Obrzęd / święto', grupa: 'ludy', opis: 'misa ofiarna z ogniem: rytuał, święto, miejsce kultu',
      rysunek: `
        <path d="M12 1.4 C14.8 4.6 16.4 6.6 16.4 9 C16.4 11.4 14.6 12.8 12 12.8 C9.4 12.8 7.6 11.4 7.6 9 C7.6 7.4 8.6 6.4 9.4 5.2 C10 6.2 10.6 6.6 11.2 6.6 C11.6 5 11.4 3.2 12 1.4 Z"/>
        <path d="M2.6 13.6 H21.4 C20.8 17 18 19 15 19.4 V20.4 H17.4 V22.4 H6.6 V20.4 H9 V19.4 C6 19 3.2 17 2.6 13.6 Z"/>`
    },
    'lodz': {
      nazwa: 'Łódź tradycyjna', grupa: 'ludy', opis: 'długa łódź z wiosłami: podróże rzeczne i morskie, regaty, kajak, kanu',
      rysunek: `
        <path d="M0.8 11.4 C3 12.8 5.4 13.2 7.6 13.2 H16.4 C18.6 13.2 21 12.8 23.2 11.4 C22 15.8 19 18 15.4 18 H8.6 C5 18 2 15.8 0.8 11.4 Z"/>
        <circle cx="8" cy="7.2" r="2"/><circle cx="15" cy="7.2" r="2"/><path d="M6 12.4 C6 10.4 6.8 9.6 8 9.6 C9.2 9.6 10 10.4 10 12.4 Z M13 12.4 C13 10.4 13.8 9.6 15 9.6 C16.2 9.6 17 10.4 17 12.4 Z"/>
        <path class="l1" d="M11 7.4 L5.4 21 M18 7.4 L12.4 21"/>`
    },
    'tipi': {
      nazwa: 'Namiot / obozowisko koczowników', grupa: 'ludy', opis: 'namiot z żerdzi: koczownicy, tipi, jurta, obozowisko',
      rysunek: `
        <path d="M12 5 L21.4 21.4 H2.6 Z"/><path class="l1" d="M12 5 L9.6 1.4 M12 5 L14.4 1.4"/><path class="c" d="M12 12.4 L15 21.4 H9 Z"/>`
    },
    'ryz': {
      nazwa: 'Uprawa ryżu / pole', grupa: 'ludy', opis: 'tarasy z kiełkującym ryżem: rolnictwo tradycyjne, pola, żniwa',
      rysunek: `
        <path d="M1.6 22 V18.4 C5 17 8.4 17 12 18.2 C15.6 19.4 19 19.4 22.4 18 V22 Z"/>
        <path class="l1" d="M6 16.4 V6 M12 17 V4 M18 17.6 V6"/><path d="M6 6 C4 6.4 3 8 3.2 10 C5.2 9.6 6 8.2 6 6 Z M6 9 C8 9.4 9 11 8.8 13 C6.8 12.6 6 11.2 6 9 Z M12 3.6 C10 4 9 5.6 9.2 7.6 C11.2 7.2 12 5.8 12 3.6 Z M12 7.6 C14 8 15 9.6 14.8 11.6 C12.8 11.2 12 9.8 12 7.6 Z M18 6 C16 6.4 15 8 15.2 10 C17.2 9.6 18 8.2 18 6 Z M18 9 C20 9.4 21 11 20.8 13 C18.8 12.6 18 11.2 18 9 Z"/>`
    },
    'muzeum': {
      nazwa: 'Muzeum / skansen', grupa: 'ludy', opis: 'waza pod daszkiem: muzeum, zbiory sztuki, skansen',
      rysunek: `
        <path d="M12 1.4 L22.4 7 V8.8 H1.6 V7 Z M2.4 20.2 H21.6 V22.4 H2.4 Z M3 9.6 H5.4 V19.4 H3 Z M18.6 9.6 H21 V19.4 H18.6 Z"/>
        <path d="M9.6 10 H14.4 V11.4 L13.6 12 C15.6 12.8 16.2 14.4 15.6 16.2 C15.2 17.4 14.4 18.4 13.8 19.4 H10.2 C9.6 18.4 8.8 17.4 8.4 16.2 C7.8 14.4 8.4 12.8 10.4 12 L9.6 11.4 Z"/>`
    },
    'megalit': {
      nazwa: 'Megalit / kamień rzeźbiony', grupa: 'ludy', opis: 'głaz z rytem spirali: megality, kamienne kręgi, ryty naskalne',
      rysunek: `
        <path d="M4.4 21.6 L5.2 8.4 L9 3 L15 2 L19.2 7 L20 21.6 Z"/><path class="l1" style="stroke:#1b1b1b" d="M12.2 11.4 C13 10.4 14.6 11.2 14.2 12.8 C13.6 15 10 14.8 9.6 12 C9.2 8.8 12 7 14.6 8 C17 9 17.4 12 16.4 14.4"/>`
    }
  }
});

