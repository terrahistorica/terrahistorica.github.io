// Rysuje teksturę papieru (legitymacja w Kartotece, przechwycone wiadomości w Czarnym gabinecie).
//   node minigry/narzedzia/tekstury.js <folder z zainstalowanym pakietem sharp>
'use strict';
const path = require('path'), sharp = require(path.join(process.argv[2] || '.', 'node_modules/sharp')), O = path.join(__dirname, '../wspolne/tekstury/');
const zapisz = (n, svg, q = 72) => sharp(Buffer.from(svg)).flatten({ background: '#000' }).jpeg({ quality: q, mozjpeg: true }).toFile(O + n).then(i => console.log(n, i.width + '×' + i.height, Math.round(i.size / 1024) + ' KB'));
const szum = (id, fx, fy, okt, ziarno, mac) => `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${fx} ${fy}" numOctaves="${okt}" seed="${ziarno}" stitchTiles="stitch"/><feColorMatrix values="${mac}"/></filter>`;
const kafel = (w, h, tlo, warstwy) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs>${warstwy.map(x => x[0]).join('')}</defs><rect width="${w}" height="${h}" fill="${tlo}"/>${warstwy.map(x => `<rect width="${w}" height="${h}" filter="url(#${x[1]})" opacity="${x[2]}"/>`).join('')}</svg>`;
const mono = (r, g, b, wzm, prz) => `0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} ${wzm} 0 0 0 ${prz}`;
zapisz('papier.jpg', kafel(700, 700, '#f4efe2', [[szum('a', .006, .006, 4, 11, mono(.45, .3, .1, 1.7, -.72)), 'a', .5], [szum('b', .35, .35, 2, 4, mono(.25, .18, .08, 1.5, -.7)), 'b', .3], [szum('c', .02, .5, 2, 9, mono(1, 1, 1, 1.8, -.85)), 'c', .3]]), 74);
