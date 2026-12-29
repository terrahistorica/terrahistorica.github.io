// ============================================================================
//  Rysunki do Kartoteki: odznaki stopni, medale na wstążkach i przypinki za osiągnięcia (czyste SVG, bez plików)
//    ODZNAKI.stopien(0–6, klasa)   ODZNAKI.medal(0–3, klasa)   ODZNAKI.osiagniecie('pieczec', zdobyte)
// ============================================================================
(function (g) {
  'use strict';
  const METAL = {
    zelazo: ['#c3c9cf', '#7b838c', '#3c434b', '#969fa8'], braz: ['#f0c193', '#a8683a', '#5a3013', '#cf9159'],
    srebro: ['#ffffff', '#aab4bf', '#5c6671', '#dfe6ec'], zloto: ['#fff1bd', '#d9a52c', '#7a4f0b', '#f4cf6c']
  };
  let nr = 0;
  const grad = (id, m) => { const [a, b, c, d] = METAL[m]; return `<linearGradient id="${id}" x1=".1" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".38" stop-color="${b}"/><stop offset=".62" stop-color="${c}"/><stop offset=".82" stop-color="${d}"/><stop offset="1" stop-color="${b}"/></linearGradient>`; };
  const kolo = (n, r, f) => Array.from({ length: n }, (_, i) => f(i * 360 / n, r, i)).join('');
  const gwiazda = (n, R, r) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r : R; d += `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; } return d + 'z'; };
  const wawrzyn = f => [-1, 1].map(s => `<g transform="scale(${s} 1)">${Array.from({ length: 9 }, (_, i) => { const a = (168 - i * 17) * Math.PI / 180, x = Math.sin(a) * 77, y = -Math.cos(a) * 77; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="11.500" fill="${f}" stroke="#1d1206" stroke-opacity=".45" stroke-width=".8" transform="rotate(${(168 - i * 17 - 32).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join('')}</g>`).join('');
  // godła stopni (pole mniej więcej od -30 do 30)
  const GODLA = [
    '<path d="M24-32C2-30-14-14-18 8l-8 24 5 1 7-19C10 12 24-6 24-32z"/><path class="ry" d="M-19 22C-10 2 4-12 18-24M-8 6l12 1M-2-3l13-1"/>',
    '<path d="M-31-20h62v40h-62z"/><path class="ry" d="M-31-20L0 4l31-24M-31 20l22-18M31 20L9 2"/>',
    `<circle r="32"/><g class="ry"><circle r="22"/><circle r="11"/>${kolo(13, 0, a => `<path d="M0-31v8" transform="rotate(${a})"/>`)}${kolo(8, 0, a => `<path d="M0-21v9" transform="rotate(${a})"/>`)}</g>`,
    '<path fill-rule="evenodd" d="M-6-32a22 22 0 1 0 11 41l19 22 9-8-20-21A22 22 0 0 0-6-32zm0 8a14 14 0 1 1 0 28 14 14 0 0 1 0-28z"/><path class="ry" d="M-15-10h18M-11-16H0M-11-4H0"/>',
    '<circle r="31"/><path class="ry" d="M-31 0h62M0-31v62M-27-15C-10-8 10-8 27-15M-27 15C-10 8 10 8 27 15M0-31C-20-14-20 14 0 31M0-31C20-14 20 14 0 31"/>',
    '<path d="M-26-30h52v8h-6v5h-40v-5h-6zM-17-14h34v32h-34zM-26 21h52v9h-52z"/><path class="ry" d="M-10-13v30M0-13v30M10-13v30"/>',
    `<path d="M-33 25L20-31l9-4-3 9-54 56zM33 25L-20-31l-9-4 3 9 54 56z"/><path d="M-34 14l19 19 4-4-19-19zM34 14L15 33l-4-4 19-19z"/><path class="gw" d="${gwiazda(5, 19, 8)}"/>`
  ];
  const STOPNIE = [['zelazo', '#4d3524'], ['braz', '#22405c'], ['braz', '#1e4a3b'], ['srebro', '#5a2036'], ['srebro', '#1f3d78'], ['zloto', '#175045'], ['zloto', '#7c1c22']];
  const O = g.ODZNAKI = {};
  O.stopien = (i, klasa = '') => {
    const [m, em] = STOPNIE[i], n = ++nr, f = `url(#om${n})`;
    return `<svg class="odznaka ${klasa}" viewBox="-104 -104 208 208" aria-hidden="true"><defs>${grad('om' + n, m)}<radialGradient id="oe${n}" cx=".36" cy=".28" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".35" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs>
      ${i >= 2 ? `<path d="${gwiazda(i >= 5 ? 24 : 16, i >= 6 ? 102 : 97, i >= 5 ? 72 : 76)}" fill="${f}" stroke="#1d1206" stroke-opacity=".5"/>` : ''}${i === 1 ? `<path d="M-46-18C-78-48-98-40-101-24c10 0 12 6 14 12-6 0-8 4-8 8 10 0 12 8 26 12zM46-18C78-48 98-40 101-24c-10 0-12 6-14 12 6 0 8 4 8 8-10 0-12 8-26 12z" fill="${f}" stroke="#1d1206" stroke-opacity=".5"/>` : ''}
      <circle r="${i >= 4 ? 84 : 70}" fill="${i >= 4 ? '#20160c' : f}" stroke="#1d1206" stroke-opacity=".6"/>${i >= 4 ? `<circle r="83" fill="none" stroke="${f}" stroke-width="4"/>${wawrzyn(f)}` : ''}
      <circle r="62" fill="${f}" stroke="#1d1206" stroke-opacity=".5"/><g fill="#1d1206" fill-opacity=".35">${i < 4 ? kolo(40, 0, a => `<circle cy="-66" r="1.900" transform="rotate(${a})"/>`) : ''}</g>
      <circle r="53" fill="${em}" stroke="#120a04" stroke-width="2"/><circle r="53" fill="url(#oe${n})"/><circle r="47.500" fill="none" stroke="${f}" stroke-width="1.500"/><g class="godlo" transform="${i === 6 ? '' : 'scale(.98)'}" style="--m:${METAL[m][0]};--c:${em}" fill="${f}">${GODLA[i]}</g>
      ${i === 6 ? `<path d="${gwiazda(5, 15, 6)}" transform="translate(0 -84)" fill="${f}" stroke="#1d1206" stroke-opacity=".6"/>` : ''}</svg>`;
  };
  const WST = [['#5d5d5d', '#7c7c7c'], ['#2f5a48', '#e6d9b8'], ['#23406b', '#dfe6ee'], ['#8b1f28', '#f1d58a']];
  O.medal = (m, klasa = '') => {
    const met = ['zelazo', 'braz', 'srebro', 'zloto'][m], n = ++nr, f = `url(#mm${n})`, [a, b] = WST[m];
    return `<svg class="medal-duzy m${m} ${klasa}" viewBox="-60 -92 120 160" aria-hidden="true"><defs>${grad('mm' + n, met)}<linearGradient id="mw${n}"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".3" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>
      <g><path d="M-26-90h52v52L0-20l-26-18z" fill="${a}"/><path d="M-15-90h7v62l-7-5zM8-90h7v57l-7 5z" fill="${b}"/><path d="M-26-90h52v52L0-20l-26-18z" fill="url(#mw${n})"/></g><rect x="-31" y="-92" width="62" height="8" rx="2" fill="${f}" stroke="#1d1206" stroke-opacity=".5"/><circle cy="-17" r="7" fill="none" stroke="${f}" stroke-width="3.500"/>
      <g transform="translate(0 25)"><circle r="39" fill="${f}" stroke="#1d1206" stroke-opacity=".6"/>${kolo(36, 0, x => `<circle cy="-35.500" r="1.500" fill="#1d1206" fill-opacity=".35" transform="rotate(${x})"/>`)}<circle r="31" fill="none" stroke="#1d1206" stroke-opacity=".4" stroke-width="1.500"/><circle r="30" fill="#fff" fill-opacity=".1"/>${m ? `<path d="${gwiazda(5, 22, 9)}" fill="${f}" stroke="#1d1206" stroke-opacity=".65" stroke-width="1.200"/><path d="M0-22L0 0-5.300-7.300zM21-6.800L0 0l8.500-2.800zM13 17.800L0 0l0 9zM-13 17.800L0 0l-8.600 2.800zM-21-6.800L0 0l-5.300-7.300z" fill="#fff" fill-opacity=".28"/>` : '<path d="M-14 0h28" stroke="#1d1206" stroke-opacity=".6" stroke-width="5"/>'}</g></svg>`;
  };
  // znaki osiągnięć, pole 48×48
  const Z = {
    pieczec: '<path d="M24 5l5 4 6-1 2 6 6 3-1 6 4 5-4 5 1 6-6 3-2 6-6-1-5 4-5-4-6 1-2-6-6-3 1-6-4-5 4-5-1-6 6-3 2-6 6 1z"/><path class="w" d="M17 17h14M24 17v15M20 32h8"/>',
    glowa: '<path d="M22 6c-9 0-15 7-15 15 0 6 3 9 4 12v9h15v-6h6c3 0 4-2 4-5v-5l4-2-4-8C36 11 30 6 22 6z"/><path class="w" d="M22 27v-3c0-3 5-4 5-8a5 5 0 0 0-10 0M22 31v1"/>',
    cel: '<path fill-rule="evenodd" d="M24 6a18 18 0 1 0 0 36 18 18 0 0 0 0-36zm0 6a12 12 0 1 1 0 24 12 12 0 0 1 0-24z"/><circle cx="24" cy="24" r="5"/><path class="w" d="M24 24L41 7"/>',
    szuflada: '<path d="M6 9h36v30H6z"/><path class="w" d="M10 13h28v22H10zM18 18h12v6H18zM24 28v3"/>',
    klepsydra: '<path d="M11 5h26v5h-3c0 7-3 10-7 14 4 4 7 7 7 14h3v5H11v-5h3c0-7 3-10 7-14-4-4-7-7-7-14h-3z"/><path class="w" d="M19 15h10M24 24v5M18 37c2-4 10-4 12 0"/>',
    slupki: '<path d="M6 40V26h7v14zM16 40V9h7v31zM26 40V18h7v22zM36 40V30h7v10z"/><path class="w" d="M5 43h39"/>',
    antena: '<path d="M21 22h6l5 21h-5l-1.500-7h-3L21 43h-5z"/><circle cx="24" cy="17" r="4.500"/><path class="s" d="M15 26a13 13 0 0 1 0-18M33 26a13 13 0 0 0 0-18M9 30a20 20 0 0 1 0-26M39 30a20 20 0 0 0 0-26"/>',
    nozyczki: '<path fill-rule="evenodd" d="M12 30a7 7 0 1 0 6 10l6-9 6 9a7 7 0 1 0 3-9l-5-7L38 6l-4-2-10 15L14 4l-4 2 10 18-4 7a7 7 0 0 0-4-1zm0 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm24 0a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/>',
    wirnik: `<path d="${gwiazda(18, 21, 17.500)}" transform="translate(24 24)"/><g class="w" transform="translate(24 24)"><circle r="12"/><circle r="4"/></g>`,
    wirniki: `<path d="M5 8h11v32H5zM18.500 8h11v32h-11zM32 8h11v32H32z"/><path class="w" d="M5 20h11M5 28h11M18.500 20h11M18.500 28h11M32 20h11M32 28h11"/>`,
    strzalka: '<path d="M24 7a17 17 0 1 1-16 11l6 2a11 11 0 1 0 10-7v7L11 10 24 0z"/>',
    klucz: '<path fill-rule="evenodd" d="M15 6a11 11 0 0 1 10 15l17 17v6h-8v-5h-5v-5h-5l-4-4A11 11 0 1 1 15 6zm-3 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>',
    pioro: '<path d="M42 5C26 6 13 17 10 31L5 43l4 1 5-10C29 32 41 22 42 5z"/><path class="w" d="M13 32C19 22 27 15 35 11"/>',
    waga: '<path d="M22 6h4v32h8v5H14v-5h8zM7 11h34v4H7zM3 28h16c-1 6-4 8-8 8s-7-2-8-8zM29 28h16c-1 6-4 8-8 8s-7-2-8-8z"/><path class="s" d="M11 14L5 28M11 14l6 14M37 14l-6 14M37 14l6 14"/>',
    oko: '<path d="M3 24C11 12 18 9 24 9s13 3 21 15C37 36 30 39 24 39S11 36 3 24z"/><circle class="w" cx="24" cy="24" r="8"/><circle class="w" cx="24" cy="24" r="1.500"/>',
    dzwonek: '<path d="M6 34a18 18 0 0 1 36 0zM4 36h40v6H4zM21 9h6v7h-6zM17 6h14v4H17z"/><path class="w" d="M13 30a11 11 0 0 1 8-8"/>',
    rozdroze: '<path d="M21 5h6v38h-6zM8 9h28l6 5-6 5H8zM40 23H12l-6 5 6 5h28z"/><path class="w" d="M14 14h17M17 28h17"/>',
    stoper: '<path d="M19 3h10v5H19zM36 9l4 4-4 4-4-4z"/><circle cx="24" cy="27" r="17"/><circle class="w" cx="24" cy="27" r="11"/><path class="w" d="M24 27v-7M24 27l5 3"/>',
    cudzyslow: '<path d="M5 8h38v26H24L13 43v-9H5z"/><path class="w" d="M20 15c-4 1-6 4-6 10h5v-5M33 15c-4 1-6 4-6 10h5v-5"/>',
    sluchawka: '<path d="M4 19C8 8 40 8 44 19l-2 8-10-2-1-6H17l-1 6-10 2zM15 26h18l6 16H9z"/><circle class="w" cx="24" cy="34" r="4.500"/>',
    gwiazda: '<path d="M24 4l6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z"/><path class="w" d="M24 15v13M18 23l6 6 6-6"/>',
    pinezka: '<path d="M24 4a14 14 0 0 1 14 14c0 9-14 26-14 26S10 27 10 18A14 14 0 0 1 24 4z"/><circle class="w" cx="24" cy="18" r="5"/>',
    lupa: '<path fill-rule="evenodd" d="M20 5a15 15 0 1 1 0 30 15 15 0 0 1 0-30zm0 5a10 10 0 1 0 0 20 10 10 0 0 0 0-20z"/><path d="M30 33l4-4 11 11-4 4z"/><path class="s" d="M14 20a6 6 0 0 1 6-6"/>',
    kratka: '<path d="M6 6h36v36H6z"/><path class="w" d="M18 6v36M30 6v36M6 18h36M6 30h36M9.500 9.500l5 5M14.500 9.500l-5 5M21 24l2.500 3 4-6"/>',
    planik: '<path d="M4 10l13-5 14 5 13-5v33l-13 5-14-5-13 5z"/><path class="w" d="M17 6v31M31 11v31M8 30c6-10 18 4 32-14"/>',
    ogniwa: '<path d="M3 21h42v6H3z"/><circle cx="10" cy="24" r="7"/><circle cx="24" cy="24" r="7"/><circle cx="38" cy="24" r="7"/><path class="w" d="M9 21l2-1v8M22 21h4l-4 7h4M36 21h4l-3 3c4 0 4 4-1 4"/>',
    maska: '<path d="M5 10c12-5 26-5 38 0 1 17-7 30-19 34C12 40 4 27 5 10z"/><path class="w" d="M12 19c3-3 6-3 8 0M28 19c2-3 5-3 8 0M15 31c5 4 13 4 18-2"/>',
    teczka: '<path d="M4 9h15l4 5h21v27H4z"/><path class="w" d="M4 20h40M20 30h8"/>',
    pionek: '<circle cx="24" cy="12" r="8"/><path d="M15 20h18v5h-4c0 6 2 9 6 12v6H13v-6c4-3 6-6 6-12h-4z"/><path class="w" d="M14 37h20"/>',
    nic: '<path d="M12 4h24v7H12zM12 37h24v7H12zM15 13h18v22H15z"/><path class="w" d="M15 18l18-3M15 23l18-3M15 28l18-3M15 33l18-3"/><path class="s" d="M33 32c8 0 10 4 11 10"/>',
    globus: '<circle cx="24" cy="21" r="16"/><path d="M14 39h20v5H14zM22 35h4v6h-4z"/><path class="w" d="M8 21h32M24 5v32M24 5c-9 9-9 23 0 32M24 5c9 9 9 23 0 32"/>',
    lornetka: '<path d="M9 9h10v7h10V9h10l5 21v9H28V27h-8v12H4v-9z"/><path class="w" d="M4 31h16M28 31h16M19 20h10"/>',
    roza: '<path d="M24 2l5 17 17 5-17 5-5 17-5-17-17-5 17-5z"/><circle class="s" cx="24" cy="24" r="17"/><circle class="w" cx="24" cy="24" r="4"/>',
    film: '<path d="M4 9h40v30H4z"/><path class="w" d="M4 15h40M4 33h40M17 15v18M31 15v18M9 12h1M17 12h1M25 12h1M33 12h1M9 36h1M17 36h1M25 36h1M33 36h1"/>',
    tlum: '<circle cx="11" cy="17" r="6"/><circle cx="37" cy="17" r="6"/><circle cx="24" cy="13" r="8"/><path d="M2 40c0-11 3-15 9-15 3 0 5 1 6 3M46 40c0-11-3-15-9-15-3 0-5 1-6 3M11 43c0-14 4-19 13-19s13 5 13 19z"/>',
    semafor: '<path d="M30 4h6v36h6v4H24v-4h6zM30 6v10L4 12V5z"/><path class="w" d="M12 7v6"/><circle class="w" cx="33" cy="22" r="1.5"/>',
    lodka: '<path d="M3 26h42l-8 13H11zM22 5h4v19h-4zM28 7l13 15H28zM20 9v13H8z"/><path class="w" d="M9 32h30"/>',
    strzepy: '<path d="M5 5l16 2-3 8 4 7-17-2zM26 6l17-2v17l-19 2 4-8zM5 26l17 1-4 7 3 9H6zM25 28l18-3v18l-19-1 5-7z"/><path class="w" d="M9 11h7M30 11h8M10 33h6M31 34h7"/>',
    szczyt: '<path d="M2 42L18 14l7 11 5-8 16 25zM29 3h2v16h-2zM31 3l12 4-12 5z"/><path class="w" d="M13 23l4 4 3-3 3 3"/>',
    odznaka: '<path d="M24 3l17 6v13c0 11-7 18-17 23C14 40 7 33 7 22V9z"/><path class="w" d="M24 13l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"/>',
    siodemka: '<path d="M24 3l6 4 7-1 2 7 6 4-3 7 3 7-6 4-2 7-7-1-6 4-6-4-7 1-2-7-6-4 3-7-3-7 6-4 2-7 7 1z"/><path class="w" d="M17 16h14L22 33"/>',
    busola: '<circle cx="24" cy="24" r="21"/><path class="w" d="M31 17l-4 10-10 4 4-10zM24 6v4M24 38v4M6 24h4M38 24h4"/>',
    klucz2: '<path d="M15 12a12 12 0 1 0 0 24 12 12 0 0 0 11-8h5v6h6v-6h7v-8H26a12 12 0 0 0-11-8z"/><circle class="w" cx="14" cy="24" r="4"/>',
    maska: '<path d="M4 14c7-4 13-3 20 1 7-4 13-5 20-1 1 12-4 20-12 20-4 0-6-3-8-6-2 3-4 6-8 6-8 0-13-8-12-20z"/><path class="w" d="M11 21c3-3 7-2 8 2-3 2-6 2-8-2zM37 21c-3-3-7-2-8 2 3 2 6 2 8-2z"/>',
    orbita: '<circle cx="24" cy="24" r="12"/><path class="w" d="M17 20c4 2 9 0 12-3M15 27c6 2 12 2 17-2"/><circle cx="41" cy="11" r="4"/><circle cx="7" cy="37" r="3"/>',
    laki3: '<circle cx="24" cy="13" r="10"/><circle cx="12" cy="33" r="10"/><circle cx="36" cy="33" r="10"/><path class="w" d="M20 9h8l-5 9M8 29h8l-5 9M32 29h8l-5 9"/>'
  };
  const EMALIA = ['#7c1c22', '#1f3d78', '#175045', '#5a2a60', '#8a5410', '#23506b'];
  O.osiagniecie = (znak, jest) => {
    const n = ++nr, f = `url(#op${n})`, e = EMALIA[Object.keys(Z).indexOf(znak) % EMALIA.length];
    return `<svg class="przypinka ${jest ? 'jest' : 'brak'}" viewBox="-40 -40 80 80" aria-hidden="true"><defs>${grad('op' + n, jest ? 'zloto' : 'zelazo')}</defs><path d="M0-37L32-18.500V18.500L0 37-32 18.500V-18.500z" fill="${f}" stroke="#120a04" stroke-opacity=".7" stroke-linejoin="round"/><path d="M0-31L27-15.500V15.500L0 31-27 15.500V-15.500z" fill="${jest ? e : '#1b1714'}" stroke="#120a04" stroke-opacity=".6"/>${jest ? '<path d="M0-31L27-15.500V-4C8-14-14-10-27 2v-17.500z" fill="#fff" fill-opacity=".14"/>' : ''}<g class="zn" transform="translate(-17.300 -17.300) scale(.72)" fill="${jest ? f : '#4b443c'}" style="--e:${jest ? e : '#1b1714'};--l:${jest ? '#f4cf6c' : '#4b443c'}">${Z[znak]}</g></svg>`;
  };
})(window);
