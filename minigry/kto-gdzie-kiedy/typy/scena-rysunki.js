// Rysunki do „Co tu nie pasuje?” (960×560). Grupa <g data-r="id"> to rzecz, którą można kliknąć.
(function (g) {
  'use strict';
  const r = (x, y, w, h, f, d = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${d}/>`, p = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${x}/>`, c = (x, y, q, f, d = '') => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" ${d}/>`;
  const l = (d, s, w = 2, x = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`, t = (x, y, s, tx, f = '#f3eee2', d = '') => `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" text-anchor="middle" ${d}>${tx}</text>`;
  const k = (id, s) => `<g data-r="${id}" role="button" tabindex="0">${s}</g>`, sz = "font-family='Lora,serif'";
  const okna = (x, y, kol, rz, dx, dy, w, h, zap) => { let o = '', n = 0; for (let j = 0; j < rz; j++) for (let i = 0; i < kol; i++, n++) o += r(x + i * dx, y + j * dy, w, h, zap.includes(n) ? '#f2c66d' : '#16263b', 'stroke="#0a1524" stroke-width="2"') + l(`M${x + i * dx + w / 2} ${y + j * dy}v${h}M${x + i * dx} ${y + j * dy + h * .4}h${w}`, zap.includes(n) ? '#a87b2c' : '#0a1524', 1.5); return o; };
  const osoba = (x, y, pl, sp, gl = '', wys = 1) => `<g transform="translate(${x} ${y}) scale(${wys})">${l('M-7-48V-4M7-48V-4', sp, 10)}${p('M-9-4h-8a5 5 0 0 1 5-6h5zM9-4h8a5 5 0 0 0-5-6h-5z', '#0c1420')}${p('M-19-52c-1-26 2-52 7-56h24c5 4 8 30 7 56-12 5-26 5-38 0z', pl)}${c(0, -122, 12, '#e8c39e')}${gl}</g>`;
  const S = g.SCENY = {};
  // ── Warszawa 1936 ────────────────────────────────────────────────────────
  S.ulica = () => {
    let o = r(0, 0, 960, 560, '#16243b') + p('M0 0h960v300H0z', '#1b2f4d') + p('M0 210h960v120H0z', '#294467', 'opacity=".6"');
    o += k('wiezowiec', r(548, 40, 74, 330, '#33496a') + r(560, 16, 50, 30, '#33496a') + okna(556, 58, 4, 11, 16, 26, 9, 15, [2, 5, 9, 14, 16, 23, 27, 30, 34, 41]));
    o += r(0, 60, 250, 350, '#5a4a4c') + r(0, 52, 262, 14, '#75605f') + okna(20, 88, 4, 3, 58, 74, 34, 48, [1, 6, 11]) + r(0, 300, 250, 10, '#75605f');
    o += r(640, 96, 320, 314, '#4a4f63') + r(628, 86, 332, 14, '#656b82') + okna(662, 122, 5, 2, 60, 78, 36, 50, [0, 3, 7, 9]) + r(640, 280, 320, 8, '#656b82');
    // balkon i antena
    o += r(120, 188, 96, 6, '#8a7573') + l('M124 188v-24M140 188v-24M156 188v-24M172 188v-24M188 188v-24M212 188v-24M120 164h96', '#1b2434', 3);
    o += k('antena', l('M196 164v-22', '#c9d3df', 4) + `<ellipse cx="204" cy="134" rx="20" ry="24" fill="#dfe6ee" stroke="#8b98a8" stroke-width="3" transform="rotate(-24 204 134)"/>` + l('M204 134l20-10', '#76849a', 3) + c(226, 122, 4, '#76849a'));
    // sklep radiowy
    o += r(20, 318, 206, 92, '#0e1826') + r(24, 322, 140, 84, '#f0cf8a', 'opacity=".9"') + r(172, 322, 50, 88, '#3a2f35') + r(178, 330, 38, 46, '#c9a45c', 'opacity=".7"') + r(16, 306, 214, 20, '#8b2f33') + t(122, 321, 15, 'RADIO · ELEKTRO', '#ffe9bd');
    o += k('radio', r(34, 362, 52, 38, '#6b3e22', 'rx="7"') + p('M44 392v-14a10 10 0 0 1 20 0v14z', '#c99b5a') + c(75, 384, 5, '#e9d3a0') + r(68, 368, 14, 6, '#ffe9a8'));
    o += k('odkurzacz', p('M100 398c0-10 8-14 20-14h22c8 0 10 6 10 14z', '#b9c4d0') + c(108, 400, 5, '#2b3442') + c(144, 400, 5, '#2b3442') + l('M104 388c-12-20 4-34 14-44', '#2b3442', 5));
    o += k('kod', r(180, 334, 34, 38, '#fff') + (() => { let q = '', w = g.TYPY.los(7); for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const rog = (i < 3 && j < 3) || (i > 5 && j < 3) || (i < 3 && j > 5); if (rog ? !((i % 6 === 1) && (j % 6 === 1)) || true : w() > .5) q += r(184 + i * 3, 338 + j * 3, 3, 3, '#111'); } return q + [[184, 338], [202, 338], [184, 356]].map(([a, b]) => r(a + 1.500, b + 1.500, 6, 6, '#fff') + r(a + 3, b + 3, 3, 3, '#111')).join(''); })());
    // kino i neon
    o += k('neon', r(668, 236, 160, 40, '#0c1526', 'rx="6" stroke="#ff6b7a" stroke-width="3"') + t(748, 265, 28, 'KINO', '#ffb0b8', `${sz} style="filter:drop-shadow(0 0 7px #ff4a60)"`)) + r(668, 300, 270, 110, '#0e1826') + r(676, 306, 78, 98, '#e9d9b4') + t(715, 344, 14, 'DZIŚ', '#7c2430') + t(715, 366, 14, 'FILM', '#7c2430') + r(770, 306, 60, 104, '#3a2f35') + r(842, 306, 88, 98, '#1c2d45');
    // jezdnia
    o += r(0, 410, 960, 24, '#66707f') + r(0, 434, 960, 126, '#262f3d') + l('M0 474h960M0 494h960', '#8794a6', 3);
    o += k('zebra', [0, 1, 2, 3, 4, 5].map(i => p(`M${470 + i * 30} 436h18l${8 + i * 2} 122h-24z`, '#dfe3e8')).join(''));
    o += k('tramwaj', r(256, 330, 262, 132, '#a12b2f', 'rx="10"') + r(256, 330, 262, 14, '#7f1f24', 'rx="6"') + r(256, 398, 262, 12, '#ecdcb6') + [0, 1, 2, 3, 4].map(i => r(272 + i * 48, 350, 38, 40, '#f6d98f')).join('') + c(306, 464, 13, '#111a26') + c(468, 464, 13, '#111a26') + r(362, 312, 60, 20, '#ecdcb6', 'rx="3"') + t(392, 328, 16, '18', '#5c1519') + l('M376 312l14-42 14 42M364 265h52', '#7d899a', 3)) + l('M250 264h378', '#7d899a', 1.500);
    // latarnia z kamerą, światła
    o += l('M596 430V210c0-14 8-22 26-22', '#0b1320', 7) + p('M612 190h24l8 20h-40z', '#0b1320') + c(624, 214, 9, '#ffe7a3');
    o += k('kamera', r(566, 246, 30, 14, '#e6ebf1', 'rx="3"') + p('M566 248l-10-3v16l10-3z', '#9aa7b8') + c(558, 253, 4, '#101a28') + l('M584 260v8h12', '#e6ebf1', 3) + c(590, 250, 2, '#ff5247'));
    o += k('swiatla', r(646, 300, 24, 62, '#101a28', 'rx="5" stroke="#5b6b80"') + c(658, 312, 7, '#ff5d4e') + c(658, 331, 7, '#5a4a20') + c(658, 350, 7, '#1d4a35') + l('M658 362v70', '#101a28', 6));
    // ludzie i przedmioty
    o += k('gazeciarz', osoba(60, 548, '#3c5a7d', '#23344b', p('M-14-126c2-14 26-14 28 0l6 3h-34z', '#1c2a3d')) + r(72, 454, 44, 32, '#efe6d0', 'transform="rotate(-8 94 470)"') + l('M78 464l30-4M79 470l30-4M80 476l20-3', '#5b5648', 2));
    o += k('telefon', osoba(888, 548, '#7a3f58', '#e2bd98', p('M-14-124c0-18 28-18 28 0-4 3-24 3-28 0z', '#7c2f35')) + l('M876 456l-24-6', '#7a3f58', 9) + r(836, 428, 15, 28, '#0d141e', 'rx="3" stroke="#aab6c4"') + r(838, 432, 11, 19, '#8fd0ff'));
    o += r(150, 506, 130, 9, '#7a5536') + r(150, 484, 130, 7, '#7a5536') + l('M162 515v28M268 515v28', '#0c1420', 6);
    o += k('butelka', p('M176 506v-26c0-6 4-8 5-14h8c1 6 5 8 5 14v26z', '#bfe3f2', 'opacity=".85" stroke="#e9f8ff"') + r(180, 460, 10, 7, '#2a7fd0') + r(176, 484, 18, 12, '#2a7fd0') + l('M178 500h14', '#e9f8ff', 1.500));
    o += k('termos', r(236, 464, 18, 42, '#8f3b32', 'rx="4"') + r(238, 456, 14, 12, '#d9dee4', 'rx="3"') + l('M236 480h18', '#d9dee4', 2));
    o += k('rower', `<g transform="translate(0 -28)">` + l('M704 520a24 24 0 1 0 .1 0M798 520a24 24 0 1 0 .1 0', '#c7d0dc', 3, 'transform="translate(0 0)"') + l('M704 544l26-40h42l26 40M730 504l18 40h-44M748 544l24-40M724 498h16M772 504l-4-14h14', '#d06a45', 4) + '</g>');
    return o;
  };
  // ── Belgia 1917: pociąg ───────────────────────────────────────────────────
  S.pociag = () => {
    let o = r(0, 0, 960, 560, '#0e1a2e') + p('M0 0h960v320H0z', '#14253f'); const w = g.TYPY.los(3); for (let i = 0; i < 46; i++) o += c(Math.round(w() * 960), Math.round(w() * 200), w() > .8 ? 1.8 : 1.1, '#cfdcf0', 'opacity=".7"');
    o += p('M786 58a34 34 0 1 0 26 56 28 28 0 1 1-26-56z', '#f5e6b8');
    o += p('M0 300c90-40 170-34 250-10s190 8 300-14 260 0 410 20v60H0z', '#0b1626');
    // nastawnia i dworzec
    o += r(70, 170, 118, 150, '#54454a') + p('M58 172l72-46 72 46z', '#7a3b36') + r(84, 252, 38, 40, '#f3cd77') + l('M103 252v40M84 270h38', '#8a6a2c', 2) + r(138, 262, 34, 58, '#241d26') + c(129, 206, 26, '#f4ecd8', 'stroke="#241d26" stroke-width="4"');
    { const kat = (m, dl) => { const a = m * Math.PI / 180; return `L${129 + Math.sin(a) * dl} ${206 - Math.cos(a) * dl}`; }; o += l(`M129 206${kat(290, 13)}`, '#1b1520', 4) + l(`M129 206${kat(240, 20)}`, '#1b1520', 2.500); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; o += c(129 + Math.sin(a) * 21, 206 - Math.cos(a) * 21, i % 3 ? 1 : 2, '#1b1520'); } }
    o += r(262, 232, 210, 46, '#e9dfc6', 'rx="4"') + l('M282 278v44M452 278v44', '#2b3444', 6) + t(367, 262, 21, '← Liège · Namur →', '#1b2433', 'font-weight="700"');
    o += l('M610 322V150', '#8492a6', 7) + p('M606 150l-66-34 5-12 68 32z', '#e0493d') + p('M560 118l10 5 5-12-10-5z', '#fff') + c(612, 168, 6, '#59d98c');
    // peron, żołnierz, tory
    o += r(0, 318, 960, 20, '#3b4658') + osoba(520, 322, '#5b6a5c', '#46524a', p('M-14-126c0-16 28-16 28 0z', '#7f8a7a') + p('M-3-146h6v10h-6z', '#7f8a7a'), .72) + l('M536 318v-92', '#8b98a8', 4);
    o += r(0, 454, 960, 106, '#101a28') + l('M0 470h960', '#9aa7b8', 5); for (let i = 0; i < 27; i++) o += r(i * 37, 474, 20, 8, '#3a2f2a');
    // cały skład, trochę zmniejszony, żeby zmieścił się w oknie
    o += '<g transform="translate(22 24) scale(.95)">';
    // dym leci do tyłu
    o += [[70, 292, 20], [104, 274, 26], [150, 262, 30], [204, 258, 26], [258, 262, 20]].map(([x, y, q]) => c(x, y + 60, q, '#c3ccd8', 'opacity=".32"')).join('');
    // parowóz jedzie w lewo
    o += r(24, 390, 96, 46, '#1f2d40', 'rx="20"') + r(110, 356, 48, 82, '#1f2d40') + r(104, 348, 60, 10, '#a43a34') + r(120, 368, 24, 22, '#f3cd77') + p('M42 392l-6-34h26l-6 34z', '#1f2d40') + r(32, 352, 34, 8, '#a43a34') + p('M24 436l-18 22h34z', '#a43a34') + c(24, 410, 7, '#ffe9a8') + [48, 80, 112, 142].map(x => c(x, 452, 15, '#0b1320', 'stroke="#a43a34" stroke-width="4"')).join('') + l('M48 452h94', '#c7d0dc', 4) + r(164, 396, 46, 42, '#172234') + p('M164 396h46l-6-12h-34z', '#05090f') + c(178, 454, 10, '#0b1320', 'stroke="#8492a6" stroke-width="3"') + c(198, 454, 10, '#0b1320', 'stroke="#8492a6" stroke-width="3"');
    const kola = x => c(x + 18, 456, 9, '#0b1320', 'stroke="#8492a6" stroke-width="3"') + c(x + 72, 456, 9, '#0b1320', 'stroke="#8492a6" stroke-width="3"');
    [0, 1, 2].forEach(i => { const x = 216 + i * 94; o += r(x, 372, 90, 74, '#3e5a49', 'rx="4"') + r(x - 1, 366, 92, 8, '#26382f', 'rx="3"') + [0, 1, 2, 3].map(j => { const z = i !== 1; return r(x + 7 + j * 20, 384, 15, 24, z ? '#1a2620' : '#f3cd77') + (z ? l(`M${x + 9 + j * 20} 387v18M${x + 14 + j * 20} 387v18M${x + 19 + j * 20} 387v18`, '#31473b', 2) : c(x + 14.500 + j * 20, 399, 5, '#5b4a30') + r(x + 9 + j * 20, 402, 11, 6, '#5b4a30')); }).join('') + kola(x); });
    [0, 1, 2].forEach(i => { const x = 498 + i * 94; o += r(x, 370, 90, 76, '#7d3f33', 'rx="2"') + r(x - 1, 364, 92, 8, '#53281f') + l(`M${x + 8} 380v60M${x + 82} 380v60M${x + 20} 372v72M${x + 70} 372v72`, '#5e2d24', 2) + r(x + 28, 380, 36, 66, '#2a1613') + p(`M${x + 36} 446v-30c-2-10 2-16 8-20l-2-8 8 5c8 4 12 12 13 18l-6 4-8-5c0 12 4 20 5 36z`, '#b98a5a') + c(x + 51, 400, 1.500, '#111') + r(x + 26, 418, 40, 5, '#7d3f33') + kola(x); });
    [0, 1].forEach(i => { const x = 780 + i * 92; o += r(x, 430, 88, 14, '#5a4632') + c(x + 34, 418, 17, 'none', 'stroke="#aeb9c6" stroke-width="5"') + l(`M${x + 34} 402v32M${x + 18} 418h32`, '#aeb9c6', 3) + l(`M${x + 24} 414L${x + 80} 384`, '#aeb9c6', 9) + p(`M${x + 14} 402h26v18h-26z`, '#7f8c9b') + kola(x); });
    o += '</g>';
    // rama okna, parapet
    o += r(0, 520, 960, 40, '#5e4330') + r(0, 516, 960, 7, '#8a6548') + p('M0 0h960v560H0zM18 14v502h924V14z', '#3f2d21', 'fill-rule="evenodd"') + p('M18 14c60 30 50 150 14 230-6 20-14 20-14 20z', '#8d8571', 'opacity=".85"') + p('M942 14c-60 30-50 150-14 230 6 20 14 20 14 20z', '#8d8571', 'opacity=".85"');
    o += [0, 1, 2, 3].map(i => c(640 + i * 17, 532, 6, '#f1e6cd')).join('') + [0, 1, 2].map(i => c(730 + i * 17, 532, 6, '#7a4a2a')).join('') + r(800, 526, 60, 12, '#f1e6cd', 'transform="rotate(-3 830 532)"') + l('M806 534l40-2', '#7a7466', 2);
    return o;
  };
  // ── Anglia 1943: walizka ─────────────────────────────────────────────────
  S.walizka = () => {
    let o = r(0, 0, 960, 560, '#17222f') + p('M0 0h960v560H0z', '#2a2420', 'opacity=".5"');
    o += r(30, 24, 900, 512, '#6d4428', 'rx="26"') + r(44, 38, 872, 484, '#8c5a36', 'rx="18"') + r(62, 54, 836, 452, '#c5b08a', 'rx="8"') + l('M62 280h836', '#a8926b', 3) + r(430, 14, 100, 16, '#3d2718', 'rx="8"');
    o += k('koszula', p('M92 90l54-20h50l54 20 22 50-30 16-8-14v92H108v-92l-8 14-30-16z', '#eef1f4', 'stroke="#aab4c0" stroke-width="2"') + p('M146 70l25 26 25-26', 'none', 'stroke="#aab4c0" stroke-width="3"') + l('M171 98v134', '#aab4c0', 2) + r(142, 104, 58, 26, '#1f3358', 'rx="3"') + t(171, 115, 9.500, 'TAILOR', '#fff') + t(171, 126, 9.500, 'LONDON W1', '#fff'));
    o += k('okulary', c(330, 112, 23, 'rgba(210,230,245,.45)', 'stroke="#33251b" stroke-width="5"') + c(388, 112, 23, 'rgba(210,230,245,.45)', 'stroke="#33251b" stroke-width="5"') + l('M353 108q6-6 12 0M307 106l-16-14M411 106l16-14', '#33251b', 5));
    o += k('bilet', `<g transform="rotate(-6 380 200)">${r(300, 168, 164, 66, '#d8cfae', 'rx="4" stroke="#8d8460"')}${t(382, 188, 13, 'S.N.C.F. · 2e CLASSE', '#3c3a2a')}${t(382, 208, 16, 'PARIS → LYON', '#3c3a2a', 'font-weight="700"')}${t(382, 226, 13, '3 MAI 1943', '#8a2f2a')}</g>`);
    o += k('gazeta', `<g transform="rotate(4 590 150)">${r(500, 78, 180, 156, '#e9e3d2', 'stroke="#a49c86"')}${t(590, 104, 21, 'LE JOURNAL', '#22252b', sz + ' font-weight="700"')}${t(590, 121, 11.500, 'LYON · 2 MAI 1943', '#22252b')}${l('M510 128h160M512 142h74M512 152h74M512 162h70M512 172h74M512 182h60M512 192h74M512 202h74M512 212h50M596 194h72M596 204h72M596 214h60', '#8f8873', 2)}${r(596, 138, 72, 46, '#a8a18d')}</g>`);
    o += k('zapalki', `<g transform="rotate(8 790 110)">${r(738, 82, 104, 58, '#d2453a', 'rx="3" stroke="#7c211b" stroke-width="2"')}${r(738, 132, 104, 9, '#4d342a')}${t(790, 106, 15, 'MATCHES', '#fff3d0', 'font-weight="700"')}${t(790, 123, 10, 'MADE IN ENGLAND', '#fff3d0')}</g>`);
    o += k('metro', `<g transform="rotate(-10 800 200)">${r(752, 174, 98, 50, '#cfe0c5', 'rx="3" stroke="#718a66"')}${t(801, 192, 11.500, 'UNDERGROUND', '#23362a', 'font-weight="700"')}${t(801, 206, 10.500, 'to BAKER STREET', '#23362a')}${t(801, 219, 10.500, '3d.', '#23362a')}</g>`);
    o += k('chusteczka', `<g transform="rotate(-5 160 370)">${r(92, 306, 136, 124, '#f4f2ec', 'rx="4" stroke="#c2bda9"')}${l('M100 314h120v108H100z', '#7c93b5', 2)}${t(196, 412, 24, 'J.B.', '#28508c', sz + ' font-style="italic"')}</g>`);
    o += k('korkociag', r(270, 316, 96, 18, '#7a4b29', 'rx="9"') + l('M318 334v18', '#9aa5b2', 6) + l('M318 352q14 6 0 12t0 12 0 12 0 12l0 12', '#9aa5b2', 5));
    o += k('papierosy', `<g transform="rotate(5 450 370)">${r(404, 314, 92, 108, '#3f78b4', 'rx="4" stroke="#1f4a78" stroke-width="2"')}${t(450, 342, 14, 'GAULOISES', '#fff', 'font-weight="700"')}${p('M432 384c0-20 8-30 20-30l22 4-10 4c4 8 2 18-4 26z', '#e8eef5')}${[0, 1, 2].map(i => r(414 + i * 13, 298, 9, 20, '#f6f1e2')).join('')}${t(450, 412, 11, 'CAPORAL', '#fff')}</g>`);
    o += k('zegarek', l('M560 300v36M560 404v40', '#5a3a24', 20) + c(560, 370, 36, '#e9edf1', 'stroke="#8692a1" stroke-width="6"') + l('M560 370v-20M560 370l14 8', '#1b2433', 4) + [0, 3, 6, 9].map(i => c(560 + Math.sin(i * Math.PI / 6) * 27, 370 - Math.cos(i * Math.PI / 6) * 27, 2.500, '#1b2433')).join(''));
    o += k('zdjecie', `<g transform="rotate(-4 680 370)">${r(626, 300, 112, 128, '#efe7d3', 'stroke="#b8ab8c"')}${r(636, 310, 92, 98, '#8d8676')}${c(682, 346, 17, '#d8cfba')}${p('M664 344c-4-26 40-28 36 2 6 14 0 20-2 20-4-20-8-24-18-24-8 0-14 4-14 24-4-4-6-12-2-22z', '#3d382f')}${p('M652 408c2-26 14-38 30-38s28 12 30 38z', '#5d574a')}${t(682, 422, 13, 'Maman', '#4a4234', sz + ' font-style="italic"')}</g>`);
    o += k('obraczka', c(804, 330, 22, 'none', 'stroke="#e9b949" stroke-width="8"') + l('M788 318a22 22 0 0 1 18-9', '#fff3c4', 3));
    o += k('brzytwa', l('M770 424l74-22', '#2d3038', 13) + p('M782 414l60-18-4-14-58 18z', '#d5dce4', 'stroke="#8692a1"'));
    o += k('moneta', c(296, 454, 20, '#c7ced6', 'stroke="#87919d" stroke-width="3"') + t(296, 452, 15, '1', '#39424e', 'font-weight="700"') + t(296, 465, 9.500, 'FRANC', '#39424e'));
    return o;
  };
  // ── Szkocja 1900: latarnia. Patrzymy na południe: wschód po lewej, zachód po prawej ───────
  S.latarnia = () => {
    let o = `<defs><linearGradient id="lat-n" x1="0" x2="1"><stop offset="0" stop-color="#e9b98a"/><stop offset=".35" stop-color="#8fa3b8"/><stop offset="1" stop-color="#5d7690"/></linearGradient></defs>` + r(0, 0, 960, 560, 'url(#lat-n)') + c(120, 300, 54, '#ffe9bf', 'opacity=".4"') + c(120, 300, 30, '#fff0cc');
    o += p('M0 330h960v230H0z', '#2d4a63') + l('M30 352h90M160 366h70M20 392h60M820 356h90M740 384h70M880 404h60M60 430h80M850 450h70', '#7d9ab2', 3);
    // statek płynie w lewo (na wschód): dziób po lewej, ślad po prawej
    o += p('M250 342h92l-10 20h-66z', '#1c2838') + r(280, 326, 40, 16, '#e7dcc4') + r(296, 304, 10, 24, '#a43a34') + l('M344 356c20 4 30-4 50 0s30-3 44 0M346 364c18 3 30-2 46 0', '#e2ecf4', 3) + l('M262 342v-34', '#1c2838', 3);
    // wyspa ze śniegiem, ciemny mokry pas = odpływ
    o += p('M380 560c-20-60-10-120 40-150s70-60 120-64h210c40 6 50 40 80 70s70 80 60 144z', '#4d5560') + p('M384 560c-16-46-14-80 8-108 60 26 130 30 220 28s180-14 250-40c18 34 26 74 26 120z', '#28313b') + p('M396 520q14-18 28 0M470 536q14-18 28 0M560 530q14-18 28 0M660 534q14-18 28 0M760 526q14-18 28 0M830 510q12-16 24 0', 'none', 'stroke="#5d7a4c" stroke-width="7" stroke-linecap="round"');
    o += p('M432 408c40-30 60-56 112-60h204c30 6 42 34 66 58-60 22-120 26-190 26s-136-4-192-24z', '#eef3f7');
    // dom i wieża
    o += r(560, 100, 58, 260, '#e9edf0') + p('M618 100h12v260h-12z', '#aab7c3') + r(552, 88, 86, 14, '#39434f') + r(570, 50, 46, 38, '#26313d', 'stroke="#0f1822" stroke-width="3"') + l('M585 50v38M601 50v38', '#5b6a79', 3) + p('M562 52l31-24 31 24z', '#39434f') + r(582, 150, 14, 24, '#26313d') + r(582, 220, 14, 24, '#26313d');
    o += r(630, 252, 170, 112, '#dfe3e2') + p('M618 254l96-52 98 52z', '#4a5461') + r(762, 196, 22, 40, '#6b5148') + r(650, 282, 40, 34, '#26313d') + l('M670 282v34M650 299h40', '#8fa0b0', 2);
    // otwarte drzwi: trzy kołki, jeden płaszcz
    o += r(716, 276, 60, 88, '#141c26') + p('M776 276l26 10v84l-26-6z', '#7a4b35') + l('M722 292h48', '#7a5c44', 4) + [0, 1, 2].map(i => c(730 + i * 16, 294, 3, '#d9c39a')).join('') + p('M756 296h12l5 36h-22z', '#d8a03c');
    // zegar nad drzwiami
    o += c(746, 244, 25, '#f6efdc', 'stroke="#26313d" stroke-width="4"') + Array.from({ length: 12 }, (_, i) => { const x = Math.sin(i * Math.PI / 6), y = -Math.cos(i * Math.PI / 6), q = i % 3 ? 20 : 17; return l(`M${(746 + x * q).toFixed(1)} ${(244 + y * q).toFixed(1)}L${(746 + x * 22).toFixed(1)} ${(244 + y * 22).toFixed(1)}`, '#26313d', i % 3 ? 1 : 2); }).join('') + (() => { const a = (d, q) => `M746 244L${(746 + Math.sin(d * Math.PI / 180) * q).toFixed(1)} ${(244 - Math.cos(d * Math.PI / 180) * q).toFixed(1)}`; return l(a(276, 9), '#1b2433', 4.5) + l(a(72, 17), '#1b2433', 2.500); })();
    // flaga: powiewa w lewo = wiatr z zachodu
    o += l('M500 352V196', '#39434f', 6) + p('M497 200c-26-10-40 10-72 0l6 20-6 18c32 10 46-10 72 0z', '#c33d35');
    // ślady stóp od drzwi do prawego nabrzeża
    o += [[748, 376], [764, 380], [778, 388], [794, 392], [806, 402]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3" fill="#8fa3b6"/>`).join('');
    // żurawie: lewy cały, prawy złamany
    o += l('M452 412v-58l-44-26M452 372l-26-34', '#2a2f38', 6) + l('M410 328v40', '#2a2f38', 2) + l('M838 432v-46', '#2a2f38', 6) + l('M838 386l34 30-6 30', '#2a2f38', 6) + l('M826 384l10-6 6 8', '#d8a03c', 3);
    // róża kierunków
    o += `<g transform="translate(888 74)">${c(0, 0, 44, 'rgba(12,22,36,.75)', 'stroke="#efc686" stroke-width="2"')}${p('M-28 0L0-7L28 0L0 7z', '#efc686')}${p('M0-24L6 0L0 24L-6 0z', '#efc686', 'opacity=".45"')}</g>` + t(824, 81, 18, 'E', '#12202f', 'font-weight="700"') + t(946, 81, 18, 'W', '#12202f', 'font-weight="700"');
    return o;
  };
  // powiększenia rysuje sama gra: przycisk + i lupa
})(typeof window === 'undefined' ? globalThis : window);
