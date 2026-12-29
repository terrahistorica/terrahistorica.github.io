// Ikony interfejsu. Symbole obiektów na mapie pozostają w katalogu symbole.js.
window.IkonyGry = (() => {
  const znaki = {
    korona: 'M3 6l5 5 4-8 4 8 5-5-2 11H5ZM6 20h12M12 12v2',
    kalendarz: 'M3 5h18v16H3ZM7 3v4m10-4v4M3 10h18M7 14h2m3 0h2m-7 3h2',
    skarb: 'M3 8a6 3 0 1 0 12 0 6 3 0 1 0-12 0v8c0 2 3 3 6 3M3 12c0 2 3 3 5 3m7-7v2m-4 6a5 5 0 1 0 10 0 5 5 0 1 0-10 0m5-2v4',
    zadania: 'M20 10a9 9 0 1 1-6-6m1 8a4 4 0 1 1-4-4m0 5 6-6V4l4-3v4h2l-3 3h-4',
    potega: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
    karty: 'M6 17 2 5l11-3 1 3M8 6h13v16H8Zm6.5 4-3 4 3 4 3-4Z',
    sklep: 'M3 9 5 3h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM9 9l1-6m5 6-1-6M5 12v9h14v-9M10 21v-6h4v6',
    wojsko: 'M3 3l4 1 12 12-3 3L4 7ZM14 20l6-6m-2 4 3 3M14 8l5-5h2v3l-5 5M9 14l-4 4m5 2-6-6m2 4-3 3',
    dyplomacja: 'M2 5h4v10H2Zm16 0h4v10h-4M6 7l4-1 2 1m6 0-5-1-5 5 2 1 3-2 5 4-6 6-6-6m8 4-3-3m5 1-3-3',
    nauka: 'M9 3h6M10 3v6L4.500 18.500A1.700 1.700 0 0 0 6 21h12a1.700 1.700 0 0 0 1.500-2.500L14 9V3M7.500 14.500h9',   // kolba
    rywale: 'M4 4h11v7a5.500 5.500 0 0 1-11 0ZM7.500 8h.01M11.500 8h.01M7.500 12q2 1.500 4 0M17 9h4v6a5 5 0 0 1-7 4.500M17.500 13h.01',   // dwie maski
    gielda: 'M3 3v18h18M7 15l4-5 3 3 6-8M15.500 5H20v4.500',   // wykres w górę
    kraj: 'M3 21h18M4 18h16M5 18V10m4.700 8V10m4.600 8V10M19 18V10M3 10h18L12 3Z',   // gmach rządu
    ranking: 'M2 21h20M4 18V9h4v9m2 0V3h4v15m2 0v-6h4v6',
    menu: 'M3 6h18M3 12h18M3 18h18',
    dalej: 'm6 6 6 6-6 6m7-12 6 6-6 6',
    dziennik: 'M5 3h12a3 3 0 0 1 3 3v14H7a3 3 0 0 1-3-3V4Zm-1 14q0-3 3-3h13M8 7h8m-8 3h5M7 17h10',
    dol: 'm5 9 7 7 7-7',
    mapa: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6-14v17',
    warstwy: 'm2 7 10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5',
    miasta: 'M2 21h20M4 21V9l5-3v15M9 21V3h7v18M16 21v-9h4v9M11 7h3m-3 4h3m-3 4h3',
    kolej: 'M7 3h10a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2ZM5 11h14M12 3v8M8.500 14.500h.01M15.500 14.500h.01M8 18l-3 3m11-3 3 3',   // pociąg
    budynki: 'M3 21V6h10v15M13 10h8v11M2 21h20M6 9h1m3 0h1m-5 4h1m3 0h1m-5 4h1m3 0h1m5-3h2m-2 4h2',
    rozwoj: 'M3 20h18M3 4v16M6 15l5-6 3 3 7-8m-5 0h5v5',
    budowa: 'M3 21V8l7 4V8l6 4V3h4l1 18ZM7 16h1m3 0h1m3 0h1',
    tajne: 'M2 12Q12-4 22 12 12 28 2 12Zm7 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    surowce: 'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10M7 5l9 5',
    flota: 'M12 7a2.5 2.5 0 1 1 .01 0V21M6 10h12M2 14l2 4 8 3 8-3 2-4m-20 0 4 1m16-1-4 1',
    lotnictwo: 'M10 9V5q2-6 4 0v4l8 5v2l-8-2v4l2 2v2l-4-1-4 1v-2l2-2v-4l-8 2v-2Z',
    tarcza: 'M12 2 3 6q0 12 9 16 9-4 9-16ZM8 12l3 3 5-6',
    technologia: 'M8 3h8m-6 0v6L3 20h18L14 9V3M7 14h10',
    stabilnosc: 'M12 2v18M6 21h12M3 6h18M6 6l-4 9q4 4 8 0ZM18 6l-4 9q4 4 8 0Z',
    wplywy: 'M12 2a10 10 0 1 0 .01 0ZM2 12h20M12 2q-9 10 0 20 9-10 0-20Z',
    ekspansja: 'M12 2a10 10 0 1 0 .01 0ZM12 2v3m0 14v3M2 12h3m14 0h3M15.500 8.500 10.500 10.500 8.500 15.500 13.500 13.500Z',   // kompas
    zamknij: 'M5 5l14 14m0-14L5 19',
    ukryj: 'M5 12h14',
    arsenal: 'M12 10.5a1.5 1.5 0 1 0 .01 0M10 9 6.5 3A10 10 0 0 0 2 11.5h7M15 11.5h7A10 10 0 0 0 17.5 3L14 9M10 15l-3.500 6a10 10 0 0 0 11 0L14 15',   // znak promieniowania
    sprzet: 'M3 15h18l-2 4H5ZM6 15v-4h10l2 4M10 11V8h4M14 9.5h8M6 19a1 1 0 1 0 .01 0m6 0a1 1 0 1 0 .01 0m6 0a1 1 0 1 0 .01 0',   // czołg
    zbrojenia: 'M3 21V9h3v3h3V9h3v3h3V9h3v12ZM3 21h18M10 21v-4a2 2 0 0 1 4 0v4'                                         // fortyfikacja
  };
  Object.assign(znaki, { wywiadZ: znaki.tajne, wywiadW: znaki.tarcza, gospodarka: znaki.budowa, korupcja: znaki.skarb });
  const ikona = k => `<svg class="ik-ui" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${znaki[k]}"/></svg>`;

  // Kolor, sylwetka, ciemne płaszczyzny i refleksy.
  const mineraly = {
    wegiel: ['#98a9bf','M2 16 5 7 14 3 21 9 22 17 13 21 6 20Z','M2 16 10 11 15 13 21 9 22 17 13 21 6 20ZM10 11 14 3 5 7Z','M5 7 10 11 2 16ZM10 11 14 3 16 6Z'],
    ropa: ['#99c9e6','M12 2C10 6 5 10 5 15a7 7 0 1 0 14 0C19 10 14 6 12 2Z','M12 5Q24 20 12 21 0 20 12 5','M9 11Q5 17 12 19Q9 16 9 11'],
    gaz: ['#ff9756','M10 1Q18 7 16 13L20 9Q24 22 12 22 0 22 5 9L8 13Q12 8 10 1','M5 9Q3 18 12 22 0 22 5 9','M13 11Q14 15 16 17 17 22 12 22 5 21 13 11'],
    zelazo: ['#e59e82','M2 14 8 6H21L16 14v5H2Zm14 5 5-7V6L16 14Z','M2 14H16v5H2Zm14 5 5-7V6L16 14Z','M2 14 8 6h4L6 14ZM8 14l6-8h2l-6 8Z'],
    uran: ['#b2dc71','M2 12A10 10 0 0 1 7 3.34l4 6.93A2 2 0 0 0 10 12Zm20 0a10 10 0 0 0-5-8.66l-4 6.93A2 2 0 0 1 14 12ZM7 20.66a10 10 0 0 0 10 0l-4-6.93h-2Z','M2 12 7 3.34 11 10ZM17 3.34 22 12H14ZM7 20.66 12 14 17 20.66Z','M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0'],
    rzadkie: ['#8ee4e3','M1 9 6 4H18L23 9 12 21Z','M1 9H23L12 21ZM6 4h12L12 9Z','M1 9 6 4 8 9ZM8 9 12 21 16 9ZM16 9 18 4 23 9Z'],
    kobalt: ['#709eff','M4 7 12 2 20 7 20 17 12 22 4 17Z','M12 12 20 7 20 17 12 22ZM4 7 12 12V22Z','M4 7 12 2 20 7 12 12ZM4 7 6 13 4 17Z'],
    stal: ['#b9c6da','M2 9 6 6H22L18 9ZM2 9H18V11H12V15H18V17L2 17V15H8V11H2ZM18 9 22 6V8L18 11ZM18 15 22 12V14L18 17Z','M18 9 22 6V8L18 11ZM18 15 22 12V14L18 17ZM8 11H12V15H8Z','M2 9 6 6H12L8 9Z'],
    paliwo: ['#ffb14e','M4 3H14V21H4ZM14 9H17L19 11V18A1.500 1.500 0 0 1 16 18V13H14Z','M6 5H12V10H6Z','M4 3H6V21H4Z'],
    zywnosc: ['#e9c65a','M12 2 15 6 12 10 9 6ZM12 22V9M5 8 10 10 11 15 6 13ZM19 8 14 10 13 15 18 13ZM5 14 10 16 11 21 6 19ZM19 14 14 16 13 21 18 19Z','M12 6 15 6 12 10ZM14 10 19 8 18 13ZM14 16 19 14 18 19Z','M12 2 9 6 12 6ZM5 8 10 10 8 11ZM5 14 10 16 8 17Z'],
    zloto: ['#f6bd4f','M2 17 5 10 13 6H20L22 13 14 18H2Z','M12 10 20 6 22 13 14 18Z','M5 10 13 6H20L12 10ZM2 17 5 10H7L5 17Z'],
    // materiały i surowce specjalne (26.12.2026)
    boksyt: ['#d98a5b','M3 16 6 9 12 7 14 11 20 10 22 17 18 21H6Z','M14 11 20 10 22 17 18 21 13 17ZM3 16 9 15 13 21H6Z','M6 9 12 7 10 11 7 12Z'],
    aluminium: ['#9fd4ff','M8 4H16L18 10H6ZM3 13H10L12 20H1ZM14 13H21L23 20H12Z','M6 10H18L17 7H7ZM1 20H12L11 17H2ZM12 20H23L22 17H13Z','M9 5H12L11 7H8.500ZM4 14H7L6 16H3.500ZM15 14H18L17 16H14.500Z'],
    elektronika: ['#7ef0c8','M6 6H18V18H6ZM8 2H10V6H8ZM14 2H16V6H14ZM8 18H10V22H8ZM14 18H16V22H14ZM2 8H6V10H2ZM2 14H6V16H2ZM18 8H22V10H18ZM18 14H22V16H18Z','M9 9H15V15H9Z','M6 6H12L6 12Z'],
    chemikalia: ['#e8a5ff','M9 2H15V4H14V9L20 19Q21 22 18 22H6Q3 22 4 19L10 9V4H9Z','M7.500 14H16.500L19 19Q19 21 17.500 21H6.500Q5 21 5 19Z','M10 9H12L7 18H5.500Z'],
    cement: ['#cfc6b8','M5 4Q12 2 19 4L18 8Q20 14 19 21H5Q4 14 6 8Z','M8 11H16V17H8Z','M5 4Q9 3 12 3L11 7H6Z'],
    kauczuk: ['#7fd6a3','M12 2A10 10 0 1 1 12 22 10 10 0 1 1 12 2Z','M12 7A5 5 0 1 1 12 17 5 5 0 1 1 12 7Z','M5 6Q8 3 12 3L12 5Q9 5 7 8Z'],
    nikiel: ['#cfd8e6','M3 9A9 4 0 1 1 21 9V15A9 4 0 1 1 3 15Z','M3 10Q5 13 12 13T21 10V15Q19 19 12 19T3 15Z','M5 8Q8 6 12 6L12 8Q8 8 6 10Z'],
    rosliny: ['#7fe08a','M4 20Q2 6 20 3Q22 17 9 18L5 22Z','M5 22 4 20Q9 12 17 6Q11 13 9 18Z','M6 14Q7 8 14 6Q9 9 6 14Z'],
    beryl: ['#7fe0b0','M8 4 12 1 16 4V19L12 23 8 19ZM2 12 5 9 8 12V20H3ZM16 11 19 8 22 11V20H17Z','M12 6 16 4V19L12 23ZM5 13 8 12V20H5ZM19 12 22 11V20H19Z','M8 4 12 1 12 6ZM2 12 5 9 5 13Z'],
    mangan: ['#a78bfa','M8 3A5 5 0 1 1 8 13 5 5 0 1 1 8 3ZM17 8A4.500 4.500 0 1 1 17 17 4.500 4.500 0 1 1 17 8ZM9 14A4 4 0 1 1 9 22 4 4 0 1 1 9 14Z','M11 5Q13 10 8 13 14 13 13 8ZM20 10Q21 15 17 17 22 16 21.500 12ZM11 15Q12 20 9 22 13 21 13 18Z','M5 6Q6 4 8 4L7 7ZM14 11Q15 9 17 9L16 12Z'],
    neodym: ['#f0abfc','M3 3H9V12A3 3 0 0 0 15 12V3H21V12A9 9 0 0 1 3 12Z','M3 3H9V7H3ZM15 3H21V7H15Z','M3 9H5V13Q6 18 10 20 3 18 3 12Z'],
    lit: ['#a7f3d0','M9 2H15V4H18V22H6V4H9Z','M13 7 8 14H11.500L11 19 16 12H12.500Z','M6 4H9V10H6Z'],
    dane: ['#93c5fd','M4 6A8 3 0 1 1 20 6V18A8 3 0 1 1 4 18Z','M4 9Q6 12 12 12T20 9V11Q18 14 12 14T4 11ZM4 14Q6 17 12 17T20 14V16Q18 19 12 19T4 16Z','M6 6Q8 4 12 4V6Q9 6 8 7Z'],
    iryd: ['#e2e8f0','M4 8 10 3 20 6 21 15 14 21 5 18Z','M12 11 20 6 21 15 14 21Z','M4 8 10 3 12 11Z'],
    hel3: ['#fde68a','M12 7A5 5 0 1 1 12 17 5 5 0 1 1 12 7ZM11 1H13V5H11ZM11 19H13V23H11ZM1 11H5V13H1ZM19 11H23V13H19ZM4 5.500 5.500 4 8 6.500 6.500 8ZM16 17.500 17.500 16 20 18.500 18.500 20ZM18.500 4 20 5.500 17.500 8 16 6.500ZM4 18.500 6.500 16 8 17.500 5.500 20Z','M13 8Q17 13 11 17 17 17 17 12 17 9 13 8Z','M9 10Q10 8 12 8L11 11Z']
  };
  const surowiec = k => {
    const [barwa, a, b, c] = mineraly[k];
    return `<svg class="mineral" viewBox="0 0 24 24" aria-hidden="true" style="color:${barwa}"><path d="${a}" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/><path d="${b}" fill="#071325" opacity=".57"/><path d="${c}" fill="white" opacity=".58"/></svg>`;
  };
  return { ikona, surowiec };
})();
