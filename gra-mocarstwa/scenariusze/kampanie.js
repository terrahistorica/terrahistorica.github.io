// ============================================================================
//  Ukryte scenariusze trybu kampanii: ta sama mapa i miasta co w zwykłej grze, ale z wymyślonym początkiem.
//  Nie widać ich na liście zwykłej gry (ukryty: true). Ten plik można poprawiać ręcznie.
//    WOLNE – miasta, które mogą ogłosić niepodległość w kampanii „Państwo z niczego”:
//      p = miejsce [szer., dł.], kraj = dawne państwo, lad = kierunek w głąb lądu [szer., dł.], zamiast = miasto, które dostaje dawne państwo
// ============================================================================
(function () {
  const S = window.SCENARIUSZE, W = window, U = (id, baza, x) => { S[id] = Object.assign({}, S[baza], { id, dane: baza, ukryty: true }, x); };

  U('2041', '2026', { nazwa: 'Wielka ciemność', rok: 2041, kwartal: 4, opis: 'Rok 2041. Na całym świecie zgasło światło.', sojusze: [], wojny: [], relacje: [] });
  U('2031', '2026', { nazwa: 'Czerwony zegar', rok: 2031, kwartal: 1, opis: 'Rok 2031. Ktoś odlicza czas do katastrofy.', wojny: [] });

  // królestwo Valdorii: wymyślone państwo na miejscu Hiszpanii na mapie z 1914 roku
  U('valdoria', '1914', {
    nazwa: 'Korona i popiół', rok: 1921, kwartal: 1, opis: 'Królestwo po siedmiu latach wojny domowej.', sojusze: [], wojny: [], relacje: [['230', '235', -10], ['230', '220', -15]],
    narody: Object.assign({}, S['1914'].narody, { 230: Object.assign({}, S['1914'].narody['230'], { nazwa: 'Królestwo Valdorii', kolor: '#b3475a' }) }),
    sily: { 230: { gospodarka: -1.5, wojsko: -1, stabilnosc: -2, skarb: 0.5 } }, dane: 'valdoria', wzor: '1914', epoka: '1936',
    terytoria: Object.assign({}, S['1914'].terytoria, { 230: Object.assign({}, S['1914'].terytoria['230'], { n: 'Valdoria' }) })
  });
  for (const x of ['MIASTA', 'ZLOZA', 'EKSPORT', 'BONUSY_STALE', 'MIASTA_TERYTORIA', 'KSZTALTY']) if (W[x] && W[x]['1914']) W[x].valdoria = Object.assign({}, W[x]['1914']);
  W.MIASTA.valdoria['230'] = W.MIASTA['1914']['230'].map((m, i) => Object.assign({}, m, { n: ['Valdemar', 'Porto Reyes', 'Alcora', 'Miralba', 'Torrena'][i] || m.n }));

  W.WOLNE = {
    GDA: { n: 'Gdańsk', nazwa: 'Wolne Miasto Gdańsk', kraj: 'POL', p: [54.35, 18.65], lad: [-1, -0.2], zamiast: { n: 'Poznań', p: [52.41, 16.93], morze: 0 } },
    HAM: { n: 'Hamburg', nazwa: 'Wolne Miasto Hamburg', kraj: 'DEU', p: [53.55, 9.99], lad: [-0.6, 0.6], zamiast: { n: 'Frankfurt', p: [50.11, 8.68], morze: 0 } },
    NEA: { n: 'Neapol', nazwa: 'Republika Neapolu', kraj: 'ITA', p: [40.85, 14.27], lad: [0.7, 0.7], zamiast: { n: 'Turyn', p: [45.07, 7.69], morze: 0 } },
    MAR: { n: 'Marsylia', nazwa: 'Republika Marsylii', kraj: 'FRA', p: [43.4, 5.4], lad: [1, 0.1], zamiast: { n: 'Tuluza', p: [43.6, 1.44], morze: 0 } },
    OSA: { n: 'Osaka', nazwa: 'Wolne Miasto Osaka', kraj: 'JPN', p: [34.69, 135.5], lad: [0.5, 0.5], zamiast: { n: 'Fukuoka', p: [33.59, 130.4], morze: 1 } },
    RIO: { n: 'Rio de Janeiro', nazwa: 'Republika Rio', kraj: 'BRA', p: [-22.75, -43.3], lad: [1, -0.2], zamiast: { n: 'Salvador', p: [-12.97, -38.5], morze: 1 } },
    PER: { n: 'Perth', nazwa: 'Republika Perth', kraj: 'AUS', p: [-31.95, 115.95], lad: [0.1, 1], zamiast: { n: 'Melbourne', p: [-37.81, 144.96], morze: 1 } },
    KAP: { n: 'Kapsztad', nazwa: 'Wolny Kapsztad', kraj: 'ZAF', p: [-33.85, 18.65], lad: [0.8, 0.6], zamiast: { n: 'Durban', p: [-29.86, 31.02], morze: 1 } }
  };
  // kształty na mapie (GeoJSON MultiPolygon): okrąg wokół miasta przycięty do granic dawnego państwa
  const G = {"GDA":[[[[17.1,53.915],[17.174,53.664],[17.487,53.5],[17.903,53.445],[18.294,53.44],[18.65,53.438],[18.996,53.466],[19.304,53.558],[19.555,53.689],[19.815,53.808],[20.152,53.928],[20.481,54.106],[20.591,54.339],[19.66,54.43],[18.7,54.44],[18.62,54.68],[17.62,54.85],[17.221,54.737],[17.303,54.529],[17.336,54.35],[17.223,54.16],[17.1,53.915]]]],"HAM":[[[[8.32,53.072],[8.495,52.842],[8.893,52.733],[9.331,52.737],[9.684,52.754],[9.99,52.719],[10.326,52.676],[10.68,52.699],[10.996,52.8],[11.279,52.939],[11.555,53.102],[11.759,53.31],[11.754,53.55],[11.514,53.757],[11.202,53.897],[11.003,54.022],[10.94,54.01],[10.943,54.119],[10.887,54.219],[10.749,54.408],[9.94,54.6],[9.94,54.607],[9.614,54.528],[9.292,54.411],[9.002,54.286],[8.778,54.124],[8.759,54.088],[8.8,54.02],[8.676,53.93],[8.674,53.927],[8.641,53.733],[8.556,53.55],[8.396,53.334],[8.32,53.072]]]],"NEA":[[[[13.229,41.229],[13.229,41.223],[13.63,41.19],[14.06,40.79],[14.7,40.6],[15,40.17],[15.07,40.15],[15.255,40.256],[15.492,40.405],[15.681,40.606],[15.698,40.85],[15.51,41.064],[15.246,41.206],[15.058,41.325],[14.956,41.501],[14.823,41.718],[14.58,41.877],[14.27,41.906],[13.972,41.837],[13.706,41.736],[13.466,41.613],[13.291,41.44],[13.229,41.229]]]],"MAR":[[[[4.209,43.817],[4.297,43.583],[4.354,43.4],[4.337,43.351],[4.56,43.4],[6.53,43.13],[6.969,43.4],[6.84,43.639],[6.556,43.804],[6.291,43.916],[6.106,44.043],[5.927,44.195],[5.687,44.312],[5.4,44.354],[5.103,44.346],[4.791,44.318],[4.478,44.24],[4.254,44.064],[4.209,43.817]]]],"OSA":[[[[134.281,34.252],[134.282,34.208],[134.463,34.01],[134.717,33.949],[134.64,34.15],[134.281,34.252]]],[[[134.29,34.5],[135.08,34.6],[135.115,33.949],[135.292,33.94],[135.5,33.851],[135.759,33.756],[136.044,33.761],[136.283,33.883],[136.459,34.061],[136.6,34.254],[136.692,34.466],[136.67,34.69],[136.528,34.883],[136.364,35.032],[136.269,35.195],[136.21,35.422],[136.07,35.663],[135.828,35.782],[135.68,35.53],[135.248,35.611],[135.245,35.609],[135.041,35.473],[134.842,35.368],[134.652,35.246],[134.518,35.079],[134.439,34.889],[134.359,34.69],[134.29,34.5]]]],"RIO":[[[[-44.372,-22.274],[-44.319,-22.535],[-44.216,-22.75],[-44.165,-22.932],[-44.149,-23.127],[-44.118,-23.222],[-43.07,-22.97],[-42.328,-22.97],[-42.311,-22.958],[-42.156,-22.75],[-42.156,-22.509],[-42.292,-22.302],[-42.474,-22.143],[-42.657,-22.006],[-42.859,-21.905],[-43.084,-21.878],[-43.3,-21.917],[-43.498,-21.948],[-43.728,-21.93],[-44.01,-21.929],[-44.264,-22.041],[-44.372,-22.274]]]],"PER":[[[[115.503,-31.255],[115.69,-31.61],[115.8,-32.21],[115.711,-32.72],[115.739,-32.733],[115.95,-32.886],[116.232,-32.999],[116.522,-32.958],[116.723,-32.772],[116.826,-32.543],[116.9,-32.338],[116.974,-32.148],[117.003,-31.95],[116.955,-31.755],[116.872,-31.573],[116.803,-31.373],[116.714,-31.137],[116.525,-30.937],[116.238,-30.88],[115.95,-30.986],[115.734,-31.146],[115.55,-31.246],[115.503,-31.255]]]],"KAP":[[[[18.166,-33.103],[18.25,-33.28],[18.24,-33.87],[18.38,-34.14],[18.42,-34],[18.86,-34.44],[19.19,-34.46],[19.341,-34.587],[19.347,-34.576],[19.406,-34.351],[19.504,-34.191],[19.672,-34.044],[19.816,-33.85],[19.838,-33.625],[19.744,-33.412],[19.599,-33.221],[19.422,-33.046],[19.185,-32.928],[18.905,-32.923],[18.65,-33.014],[18.443,-33.098],[18.218,-33.106],[18.166,-33.103]]]]};
  const B = S['2026'], K = 'WOL';
  for (const [kod, X] of Object.entries(W.WOLNE)) {
    const id = 'wolne-' + kod, rodzic = Object.keys(B.terytoria).filter(t => B.terytoria[t].w === X.kraj).sort((a, b) => odl(B.terytoria[a].s, X.p) - odl(B.terytoria[b].s, X.p))[0], T = Object.assign({}, B.terytoria), sas = { [rodzic]: 'l' };
    for (const x of Object.keys(B.terytoria[rodzic].sas || {})) if (B.terytoria[rodzic].sas[x] === 'm' || odl(B.terytoria[x].s, X.p) < 12) { sas[x] = 'm'; T[x] = Object.assign({}, T[x], { sas: Object.assign({}, T[x].sas, { [K]: 'm' }) }); }
    T[rodzic] = Object.assign({}, T[rodzic], { sas: Object.assign({}, T[rodzic].sas, { [K]: 'l' }) });
    T[K] = { n: X.n, w: K, s: X.p, sas };
    U(id, '2026', { nazwa: X.nazwa, dane: id, wzor: '2026', epoka: '2026', opis: `${X.n} ogłasza niepodległość.`, terytoria: T, narody: Object.assign({ [K]: { nazwa: X.nazwa, kolor: '#e8b84a', stolica: K, agresja: 0 } }, B.narody), grywalne: [K].concat(B.grywalne),
      relacje: (B.relacje || []).concat([[K, X.kraj, -45]]), sily: { [K]: { gospodarka: -1, wojsko: -2, technologia: -0.5, stabilnosc: 2, skarb: 0.7 } }, dodatki: [{ id: K, rodzic, s: X.p, g: G[kod] }] });
    // miasta, złoża, kształt i bonusy: dawne państwo oddaje miasto, nowe ma tylko je
    const kopia = (nazwa, x) => { if (W[nazwa] && W[nazwa]['2026']) W[nazwa][id] = Object.assign({}, W[nazwa]['2026'], x); };
    kopia('MIASTA', { [K]: [{ n: X.n, p: X.p, t: K, morze: 1 }], [X.kraj]: W.MIASTA['2026'][X.kraj].map(m => (m.n === X.n ? Object.assign({ t: rodzic }, X.zamiast) : m)) });
    kopia('ZLOZA', { [K]: { wegiel: 1, gaz: 1, zelazo: 1, ropa: 1 } });
    kopia('EKSPORT', {}); kopia('BONUSY_STALE', { [K]: { bonusy: { stabilnosc: 1, dyplomacja: 1 } } }); kopia('MIASTA_TERYTORIA', {});
    const pkt = []; for (const d of [0.12, 0.22, 0.34, 0.46]) for (const o of [-0.35, 0, 0.35]) pkt.push([+(X.p[0] + d * (X.lad[0] - o * X.lad[1])).toFixed(3), +(X.p[1] + d * (X.lad[1] + o * X.lad[0])).toFixed(3)]);
    kopia('KSZTALTY', { [K]: { h: Array.from({ length: 12 }, (_, i) => [X.p[0] + 0.6 * Math.cos(i * Math.PI / 6), X.p[1] + 0.8 * Math.sin(i * Math.PI / 6)]), m: pkt } });
  }
  function odl(a, b) { return Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos(a[0] * Math.PI / 180)); }
})();
