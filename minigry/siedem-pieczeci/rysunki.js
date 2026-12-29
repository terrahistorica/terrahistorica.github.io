// Rysunki: lakowe pieczęcie i plansze zagadek rozwiązywanych na miejscu
(function () {
  'use strict';
  const RZYM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const Z = {
    kilof: '<path d="M-17-9C-8-19 8-19 17-9M0-15V18"/><path d="M-17-9l3 5M17-9l-3 5"/>', wagonik: '<path d="M-17-8h34l-5 17h-24z"/><circle cx="-8" cy="14" r="4"/><circle cx="8" cy="14" r="4"/>', zorza: '<path d="M-17 12C-12-14-6 8-1-12S11 6 17-14M-17 18h34"/>',
    gora: '<path d="M-19 14L-5-14 4 3l5-8 10 19zM-6 14v-7h8v7"/>', lancuch: '<ellipse cx="-10" cy="0" rx="9" ry="6"/><ellipse cx="10" cy="0" rx="9" ry="6"/><path d="M-5 0H5"/>', rzeka: '<path d="M2-18C-10-9 12-5 0 4M0 4L-13 17M0 4v14M0 4l13 13"/>', oko: '<path d="M-19 0C-9-13 9-13 19 0 9 13-9 13-19 0z"/><circle r="6"/>'
  };
  const plama = ziarno => { const n = 26, p = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, r = 43 + 3.4 * Math.sin(i * 2.3 + ziarno * 1.7) + 2.4 * Math.sin(i * 1.1 + ziarno * 3.1); return [Math.cos(a) * r, Math.sin(a) * r]; }), s = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].map(v => v.toFixed(1)).join(' '); return `M${s(p[n - 1], p[0])}` + p.map((q, i) => `Q${q.map(v => v.toFixed(1)).join(' ')} ${s(q, p[(i + 1) % n])}`).join('') + 'z'; };
  let nr = 0;
  /** lak: stan 'cala' | 'zlamana'; po złamaniu widać znak miejsca i pęknięcie */
  function lak(i, zlamana, znak) {
    const n = ++nr, d = plama(i), srodek = zlamana ? `<g class="lak-znak">${Z[znak]}</g>` : `<text class="lak-nr" y="10">${RZYM[i]}</text>`;
    const cialo = `<path d="${d}" fill="url(#lk${n})"/><path d="${d}" fill="none" stroke="#ffb7a4" stroke-opacity=".35" stroke-width="1.5" transform="translate(-1 -1.500)"/><circle r="31" fill="url(#ld${n})"/><circle r="31" fill="none" stroke="#3b0808" stroke-opacity=".7" stroke-width="2"/><circle r="29" fill="none" stroke="#ff9d88" stroke-opacity=".32"/>${srodek}`;
    const pek = '6,-60 -3,-34 7,-20 -5,-4 6,12 -4,28 5,60';
    return `<svg class="lak ${zlamana ? 'zlamana' : ''}" viewBox="-54 -54 108 108" aria-hidden="true"><defs><radialGradient id="lk${n}" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="#d9503f"/><stop offset=".5" stop-color="#a02620"/><stop offset="1" stop-color="#5c0f10"/></radialGradient><radialGradient id="ld${n}" cx=".65" cy=".7" r=".8"><stop offset="0" stop-color="#b8352c"/><stop offset="1" stop-color="#721314"/></radialGradient>
      <clipPath id="ll${n}"><polygon points="-60,-60 ${pek} -60,60"/></clipPath><clipPath id="lp${n}"><polygon points="60,-60 ${pek} 60,60"/></clipPath></defs>${zlamana ? `<g class="pol lewa-p"><g clip-path="url(#ll${n})">${cialo}</g></g><g class="pol prawa-p"><g clip-path="url(#lp${n})">${cialo}</g></g>` : cialo}</svg>`;
  }

  // ── Kotlina Jeleniogórska: trzy papiery i plan ─────────────────────────────
  const KOTLINA = { stacje: [['Jelenia Góra', 50.903, 15.755, 'g'], ['Mysłakowice', 50.838, 15.79, 'l'], ['Kowary', 50.793, 15.834, 'p'], ['Kamienna Góra', 50.782, 16.03, 'g']], miasta: [['Cieplice', 50.862, 15.682, 'l'], ['Karpacz', 50.777, 15.752, 'd'], ['Szklarska Poręba', 50.827, 15.522, 'd'], ['Bolków', 50.921, 16.1, 'd'], ['Lubawka', 50.704, 15.999, 'd']], tor: [[50.903, 15.755], [50.873, 15.793], [50.838, 15.79], [50.812, 15.82], [50.793, 15.834], [50.772, 15.868], [50.771, 15.935], [50.758, 15.98], [50.782, 16.03]], odnoga: [[50.838, 15.79], [50.806, 15.762], [50.777, 15.752]] };
  function kotlina() {
    const m = MAPKI.kotlina, P = (a, b) => PIECZECIE.xy(m, a, b).map(v => v.toFixed(1)), linia = l => 'M' + l.map(q => P(...q).join(' ')).join('L');
    const napis = ([t, a, b, k]) => { const [x, y] = P(a, b).map(Number), [dx, dy, s] = { g: [0, -22, 'middle'], d: [0, 40, 'middle'], l: [-20, 9, 'end'], p: [20, 9, 'start'] }[k]; return `<circle cx="${x}" cy="${y}" r="8" class="st"/><text x="${x + dx}" y="${y + dy}" text-anchor="${s}">${t}</text>`; };
    return `<section class="papiery" aria-label="Papiery z teczki">
      <article class="papier pocz"><h3>Koperta, 1931 rok</h3><div class="koperta"><p>An die Verwaltung der Grube<br><i>Freiheit</i></p><svg class="stempel-p" viewBox="-60 -60 120 120" role="img" aria-label="Stempel pocztowy: SCHMIEDEBERG, dopisek RIESENGEB."><defs><path id="luk" d="M-41 0A41 41 0 0 1 41 0"/><path id="luk2" d="M-48 0A48 48 0 0 0 48 0"/></defs><circle r="54"/><circle r="34"/><text><textPath href="#luk" startOffset="50%" text-anchor="middle">SCHMIEDEBERG</textPath></text><text class="mn"><textPath href="#luk2" startOffset="50%" text-anchor="middle">RIESENGEB.</textPath></text><text class="data" y="6" text-anchor="middle">14.5.31</text></svg></div><p class="dop">Na odwrocie ołówkiem: „ta sama kopalnia, tylko teraz bez nazwy”.</p></article>
      <article class="papier"><h3>Skorowidz nazw, 1946 rok</h3><table><thead><tr><th>Dawniej</th><th>Teraz</th><th>Uwagi</th></tr></thead><tbody><tr><td>Hirschberg</td><td>Jelenia Góra</td><td>Hirsch: jeleń, Berg: góra</td></tr><tr><td>Krummhübel</td><td>Karpacz</td><td>krumm: krzywy, Hübel: pagórek. Nowa nazwa, nie tłumaczenie</td></tr><tr><td>Zillerthal-Erdmannsdorf</td><td>Mysłakowice</td><td>nowa nazwa</td></tr><tr><td>Landeshut</td><td>Kamienna Góra</td><td>nowa nazwa</td></tr><tr class="oderw"><td>Schmie</td><td colspan="2">dalej kartka oderwana</td></tr></tbody></table></article>
      <article class="papier"><h3>Dawny rozkład jazdy</h3><ol class="rozk"><li>Hirschberg</li><li>Zillerthal-Erdmannsdorf</li><li>Schmiedeberg</li><li>Landeshut</li></ol><p class="dop">Dopisek: „z Erdmannsdorf osobny tor do Krummhübel”.</p></article>
      <figure class="plan"><svg viewBox="0 0 ${m.w} ${m.h}" role="img" aria-label="Plan okolic Jeleniej Góry z torami i miastami: Jelenia Góra, Cieplice, Mysłakowice, Karpacz, Kowary, Szklarska Poręba, Kamienna Góra, Lubawka, Bolków"><rect width="${m.w}" height="${m.h}" class="obce"/><path class="lad" d="${m.lad}"/><path class="tor" d="${linia(KOTLINA.tor)}"/><path class="tor k" d="${linia(KOTLINA.tor)}"/><path class="tor" d="${linia(KOTLINA.odnoga)}"/><path class="tor k" d="${linia(KOTLINA.odnoga)}"/>${KOTLINA.miasta.map(x => napis(x)).join('')}${KOTLINA.stacje.map(x => napis(x)).join('')}</svg><figcaption>Dzisiejszy plan okolicy. Przebieg torów jest uproszczony.</figcaption></figure></section>`;
  }
  window.RYSUNKI = { lak, RZYM, kotlina };
})();
