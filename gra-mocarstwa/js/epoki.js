// ============================================================================
//  MOCARSTWA – epoki: wydarzenia z datami, nazwy sprzętu i technologie dla scenariuszy 1914, 1945, 1962 i „1936 historyczny”
//  Zasady wydarzeń: js/rywale.js (epokaRunda). Wydarzenie: { id, rok, kw, ikona, t (tytuł), o (skutek), zrob(stan), gdy(stan)? }
//  1914, 1945, 1962: równy start, a wydarzenia zmieniają tylko relacje, ceny, naukę i poparcie (żadnych narzuconych wojen).
//  1936h: prawdziwe siły i sojusze (scenariusze/1936h.js), a wydarzenia mogą też zacząć wojnę albo zmienić zależność państwa –
//  ale tylko z inicjatywy państwa, którym kieruje komputer. Daty są prawdziwe (kwartał, w którym coś się stało).
// ============================================================================
(function (global) {
  'use strict';
  const Z = global.Mocarstwa, W = Z.wew, WP = Z.WPLYWY, { wszyscy, strata, cena, zPkt, skutki } = Z.narzedziaEpoki;

  // ---- Sprzęt: nazwy z epoki (rodzaje i liczby te same) --------------------------------------------------------------------------
  const SPRZET = {
    1914: { f22: 'SPAD S.XIII', f35: 'S.E.5a', f16: 'Nieuport 28', a10: 'Airco DH.4', b2: 'Handley Page O/400', b52: 'Caproni Ca.3', c130: 'Curtiss JN-4', kc46: 'Samolot zaopatrzeniowy', e3: 'Balon obserwacyjny', mq9: 'Kettering Bug (dron)', abrams: 'Czołg Mark V', bradley: 'Samochód pancerny Rolls-Royce', stryker: 'Samochód pancerny Lanchester',
      m109: 'Haubica 155 mm', himars: 'Moździerze Stokesa', patriot: 'Działa plot. 75 mm (bateria)', apache: 'Sterowiec bojowy', blackhawk: 'Sterowiec transportowy', hemtt: 'Liberty B (ciężarówka)', m88: 'Ciągnik Holt', ford: 'Lotniskowiec Langley', burke: 'Niszczyciel Wickes', constellation: 'Niszczyciel Paulding', virginia: 'Okręt podwodny typu L', columbia: 'Pancernik New York', america: 'Transportowiec wojska' },
    1962: { f22: 'F-4 Phantom II', f35: 'F-106 Delta Dart', f16: 'F-104 Starfighter', a10: 'A-4 Skyhawk', b2: 'B-58 Hustler', b52: 'B-52 Stratofortress', c130: 'C-130 Hercules', kc46: 'KC-135 Stratotanker', e3: 'EC-121 Warning Star', mq9: 'Ryan Firebee (dron)', abrams: 'M60 Patton', bradley: 'M113', stryker: 'M114',
      m109: 'M109', himars: 'MGR-1 Honest John', patriot: 'MIM-23 Hawk (bateria)', apache: 'UH-1 Iroquois (uzbrojony)', blackhawk: 'CH-34 Choctaw', hemtt: 'M35 (ciężarówka)', m88: 'M88 (wóz zabezpieczenia)', ford: 'Lotniskowiec Enterprise', burke: 'Niszczyciel Charles F. Adams', constellation: 'Niszczyciel eskortowy Dealey', virginia: 'Okręt podwodny Skipjack', columbia: 'Okręt z rakietami jądrowymi George Washington', america: 'Okręt desantowy Iwo Jima' }
  };
  for (const [e, l] of Object.entries(SPRZET)) for (const [typ, S] of Object.entries(Z.SPRZET)) S.nazwy[e] = l[typ] || S.nazwy[1936];

  // ---- Wydarzenia z datami ----------------------------------------------------------------------------------------------------------
  const sa = (s, ...l) => l.every(n => s.narody[n] && s.narody[n].zyje), rel = (s, a, b, v) => { if (sa(s, a, b) && !Z.wWojnie(s, a, b)) Z.zmienRelacje(s, a, b, v); }, moc = s => Z.scen(s).grywalne.filter(n => s.narody[n].zyje);
  const pary = l => s => l.forEach(([a, b, v]) => rel(s, String(a), String(b), v)), zeSwiatem = (s, n, v) => { if (sa(s, n)) for (const x of moc(s)) if (x !== n) rel(s, n, x, v); }, razem = (s, v) => { const l = moc(s); l.forEach((a, i) => l.slice(i + 1).forEach(b => rel(s, a, b, v))); };
  const ceny = (l, tury) => s => { for (const [x, v] of Object.entries(l)) cena(s, x, v, tury); }, nauka = (s, ile, ...kto) => { for (const n of kto.length ? kto : moc(s)) if (sa(s, n) && s.narody[n].bad) s.narody[n].bad.p += ile; }, da = (s, n, e) => { if (sa(s, n)) skutki(s, n, e); };
  const lud = (s, u) => { for (const n of moc(s)) Z.zmienLudnosc(s, n, -Z.ludnosc(s, n) * u); }, oba = (...f) => s => { f.forEach(x => x(s)); };
  const X = (rok, kw, id, ikona, t, o, zrob, gdy) => Object.assign({ id, rok, kw, ikona, t, o, zrob }, gdy ? { gdy } : {});
  const komp = (s, n) => s.narody[n].gracz !== 'czlowiek';
  // napaść z historii: tylko gdy napastnikiem kieruje komputer; gracz sam decyduje, czy zaczyna wojnę (wtedy tylko psują się relacje)
  const napasc = (a, b) => ({ gdy: s => sa(s, a, b) && !Z.wWojnie(s, a, b) && !Z.zalezne(s, a, b) && !Z.patron(s, a) && !Z.traktat(s, a, b), zrob: s => { if (komp(s, a)) { W.wypowiedzWojne(s, a, b); return 'zaczyna się wojna'; } rel(s, a, b, -30); return 'wojny nie ma, decyzja należy do gracza'; } });
  const zaleznosc = (s0, pat) => ({ gdy: s => sa(s, s0, pat) && komp(s, s0) && komp(s, pat) && !Z.patron(s, s0) && !Z.patron(s, pat) && !Z.nietykalny(s, s0), zrob: s => W.ustanowSatelite(s, s0, pat, true) });
  const Y = (rok, kw, id, ikona, t, o, x) => X(rok, kw, id, ikona, t, o, x.zrob, x.gdy);

  Object.assign(Z.WYDARZENIA_EPOKI, {
    1914: [
      X(1914, 2, 'sarajewo', '💥', 'Zamach w Sarajewie', 'relacje Austro-Węgier z Serbią −50, z Rosją −15', pary([[300, 340, -50], [300, 365, -15]])),
      X(1914, 3, 'mobilizacja', '📯', 'Mobilizacja w Europie', 'relacje Niemiec z Rosją i Francją −25, stal i ruda żelaza drożeją', oba(pary([[255, 365, -25], [255, 220, -25], [255, 200, -15], [255, 211, -20]]), ceny({ stal: 0.3, zelazo: 0.2 }, 6))),
      X(1914, 3, 'panama', '🚢', 'Kanał Panamski działa', 'węgiel i żywność tanieją', ceny({ wegiel: -0.15, zywnosc: -0.15 }, 6)),
      X(1915, 2, 'podwodna', '🌊', 'Wojna podwodna na Atlantyku', 'relacje Niemiec ze Stanami Zjednoczonymi −20, żywność drożeje', oba(pary([[255, 2, -20]]), ceny({ zywnosc: 0.25 }, 5))),
      X(1916, 3, 'czolgi', '🛡️', 'Pierwsze czołgi na polu bitwy', 'każde mocarstwo dostaje 10 punktów badań', s => nauka(s, 10)),
      X(1917, 1, 'rosja1', '🚩', 'Rewolucja w Rosji', 'Rosja: poparcie −8%', s => da(s, '365', { pop: -1.6 })),
      X(1917, 4, 'rosja2', '🚩', 'Rosja: przewrót październikowy', 'Rosja: poparcie −5%, relacje ze wszystkimi −8', s => { da(s, '365', { pop: -1 }); zeSwiatem(s, '365', -8); }),
      X(1918, 1, 'punkty14', '📜', 'Czternaście punktów', 'relacje Stanów Zjednoczonych ze wszystkimi +6', s => zeSwiatem(s, '2', 6)),
      X(1918, 4, 'grypa', '🦠', 'Wielka epidemia grypy', 'każde mocarstwo traci 2% ludności miast', s => lud(s, 0.02)),
      X(1919, 2, 'wersal', '🖋️', 'Traktat w Wersalu', 'relacje mocarstw, które nie walczą, +4', s => razem(s, 4)),
      X(1920, 1, 'liga', '🕊️', 'Powstaje Liga Narodów', 'relacje mocarstw, które nie walczą, +3', s => razem(s, 3)),
      X(1922, 4, 'rzym', '🖤', 'Marsz na Rzym', 'Włochy: poparcie +4%, relacje ze wszystkimi −4', s => { da(s, '325', { pop: 0.8 }); zeSwiatem(s, '325', -4); }),
      X(1923, 4, 'hiperinflacja', '💸', 'Hiperinflacja w Niemczech', 'Niemcy: poparcie −4% i strata 40% podatków z jednej tury', s => { if (sa(s, '255')) { strata(s, s.narody[255], '255', 0.4); da(s, '255', { pop: -0.8 }); } }),
      X(1927, 2, 'atlantyk', '✈️', 'Samotny lot nad Atlantykiem', 'Stany Zjednoczone: poparcie +3%, każde mocarstwo dostaje 8 punktów badań', s => { da(s, '2', { pop: 0.6 }); nauka(s, 8); }),
      X(1929, 4, 'kryzys29', '📉', 'Wielki Kryzys', 'każde mocarstwo traci 40% podatków z jednej tury, stal tanieje', oba(s => wszyscy(s, (N, n) => { if (N.zyje) strata(s, N, n, 0.4); }), ceny({ stal: -0.25, zelazo: -0.2 }, 8)))
    ],
    '1936h': [
      X(1936, 1, 'nadrenia', '🪖', 'Wojska niemieckie w Nadrenii', 'relacje Niemiec z Francją −15, Niemcy: poparcie +3%', s => { rel(s, '255', '220', -15); da(s, '255', { pop: 0.6 }); }),
      Y(1936, 2, 'addis', '🏴', 'Włosi w Addis Abebie', 'Etiopia zostaje satelitą Włoch', zaleznosc('530', '325')),
      X(1936, 3, 'hiszpania', '🔥', 'Wojna domowa w Hiszpanii', 'Hiszpania: poparcie −10% i strata 50% podatków z jednej tury', s => { if (sa(s, '230')) { strata(s, s.narody[230], '230', 0.5); da(s, '230', { pop: -2 }); } }),
      X(1936, 4, 'os', '🤝', 'Oś Berlin–Rzym', 'relacje Niemiec z Włochami +25', pary([[255, 325, 25]])),
      X(1936, 4, 'antykomintern', '📜', 'Pakt przeciw ZSRR', 'relacje Niemiec z Japonią +20, obu z ZSRR −10', pary([[255, 740, 20], [255, 365, -10], [740, 365, -10]])),
      Y(1937, 3, 'chiny', '⚔️', 'Starcie na moście Marco Polo', 'Japonia uderza na Chiny', napasc('740', '710')),
      Y(1938, 1, 'anschluss', '🏴', 'Niemcy zajmują Austrię', 'Austria zostaje satelitą Niemiec', zaleznosc('305', '255')),
      X(1938, 3, 'monachium', '🖋️', 'Układ w Monachium', 'wpływy Niemiec w Czechosłowacji +30%, relacje Niemiec z Francją i Wielką Brytanią +5', s => { if (sa(s, '315', '255') && Z.malyKraj(s, '315')) WP.zmien(s, '315', '255', 30); pary([[255, 220, 5], [255, 200, 5]])(s); }),
      X(1939, 1, 'uran', '⚛️', 'Naukowcy rozbijają atom', 'uran drożeje, każde mocarstwo dostaje 10 punktów badań', oba(ceny({ uran: 0.4 }, 6), s => nauka(s, 10))),
      Y(1939, 1, 'praga', '🏴', 'Niemcy zajmują Pragę', 'Czechosłowacja zostaje satelitą Niemiec', zaleznosc('315', '255')),
      X(1939, 1, 'gwarancje', '🛡️', 'Brytyjskie gwarancje dla Polski', 'relacje Polski z Wielką Brytanią i Francją +20', pary([[290, 200, 20], [290, 220, 10]])),
      X(1939, 3, 'pakt', '📜', 'Pakt Niemiec z ZSRR', 'relacje Niemiec z ZSRR +40', pary([[255, 365, 40]])),
      Y(1939, 3, 'wrzesien', '⚔️', 'Niemcy uderzają na Polskę', 'sojusznicy Polski mogą przystąpić do wojny', napasc('255', '290')),
      Y(1939, 4, 'zimowa', '❄️', 'Wojna zimowa', 'ZSRR uderza na Finlandię', napasc('365', '375')),
      Y(1940, 2, 'zachod', '⚔️', 'Uderzenie na zachodzie', 'Niemcy uderzają na Francję', napasc('255', '220')),
      Y(1941, 2, 'barbarossa', '⚔️', 'Niemcy uderzają na ZSRR', 'pakt przestaje działać', napasc('255', '365')),
      Y(1941, 4, 'pearl', '⚔️', 'Atak na Pearl Harbor', 'Japonia uderza na Stany Zjednoczone', napasc('740', '2')),
      X(1943, 2, 'penicylina', '💊', 'Penicylina trafia do szpitali', 'każde mocarstwo: poparcie +2%', s => { for (const n of moc(s)) da(s, n, { pop: 0.4 }); }),
      X(1945, 3, 'atom', '☢️', 'Pierwszy wybuch atomowy', 'uran drożeje, Stany Zjednoczone dostają 30 punktów badań', oba(ceny({ uran: 0.6 }, 8), s => nauka(s, 30, '2'))),
      X(1945, 4, 'onz', '🕊️', 'Powstaje Organizacja Narodów Zjednoczonych', 'relacje mocarstw, które nie walczą, +6', s => razem(s, 6))
    ],
    1945: [
      X(1946, 1, 'kurtyna', '🧱', 'Żelazna kurtyna', 'relacje ZSRR ze Stanami Zjednoczonymi i Wielką Brytanią −15', pary([[365, 2, -15], [365, 200, -15]])),
      X(1947, 2, 'marshall', '💵', 'Plan odbudowy Europy', 'Wielka Brytania, Francja, Włochy i Turcja dostają pieniądze, ich relacje ze Stanami Zjednoczonymi +12', s => { for (const n of ['200', '220', '325', '640']) { da(s, n, { kasa: 0.6 }); rel(s, '2', n, 12); } }),
      X(1948, 2, 'berlin', '✈️', 'Blokada Berlina', 'relacje ZSRR ze Stanami Zjednoczonymi −20, z Wielką Brytanią i Francją −10', pary([[365, 2, -20], [365, 200, -10], [365, 220, -10]])),
      X(1948, 2, 'jugoslawia', '✊', 'Jugosławia zrywa z Moskwą', 'relacje Jugosławii z ZSRR −30, ze Stanami Zjednoczonymi +10', pary([[345, 365, -30], [345, 2, 10]])),
      X(1949, 2, 'nato', '🛡️', 'Powstaje NATO', 'relacje między Stanami Zjednoczonymi, Kanadą, Wielką Brytanią, Francją i Włochami +15', s => { const l = ['2', '20', '200', '220', '325']; l.forEach((a, i) => l.slice(i + 1).forEach(b => rel(s, a, b, 15))); }),
      X(1949, 3, 'atomZsrr', '☢️', 'ZSRR ma bombę atomową', 'uran drożeje, ZSRR dostaje 25 punktów badań', oba(ceny({ uran: 0.4 }, 6), s => nauka(s, 25, '365'))),
      X(1949, 4, 'chrl', '🚩', 'Nowa władza w Pekinie', 'relacje Chin z ZSRR +25, ze Stanami Zjednoczonymi −25', pary([[710, 365, 25], [710, 2, -25]])),
      X(1950, 2, 'korea', '🔥', 'Wojna w Korei', 'relacje Stanów Zjednoczonych z Chinami −15, stal i ruda żelaza drożeją', oba(pary([[2, 710, -15]]), ceny({ stal: 0.25, zelazo: 0.2 }, 6))),
      X(1953, 1, 'kreml', '🏛️', 'Zmiana władzy na Kremlu', 'relacje ZSRR ze wszystkimi +6', s => zeSwiatem(s, '365', 6)),
      X(1955, 2, 'uklad', '🛡️', 'Układ Warszawski', 'relacje Polski z ZSRR +20', pary([[290, 365, 20]])),
      X(1956, 4, 'suez', '🚢', 'Kryzys sueski', 'relacje Egiptu z Wielką Brytanią i Francją −25, ropa drożeje', oba(pary([[651, 200, -25], [651, 220, -25]]), ceny({ ropa: 0.35, paliwo: 0.25 }, 5))),
      X(1957, 4, 'sputnik', '🛰️', 'Pierwszy sztuczny satelita', 'ZSRR dostaje 25 punktów badań, pozostałe mocarstwa 8', s => { nauka(s, 8); nauka(s, 17, '365'); }),
      X(1961, 2, 'kosmos', '🚀', 'Pierwszy człowiek w kosmosie', 'ZSRR: poparcie +4%, każde mocarstwo dostaje 10 punktów badań', s => { da(s, '365', { pop: 0.8 }); nauka(s, 10); })
    ],
    1962: [
      X(1962, 4, 'kuba', '☢️', 'Kryzys kubański', 'relacje Stanów Zjednoczonych z ZSRR −20, z Kubą −30, uran drożeje', oba(pary([[2, 365, -20], [2, 40, -30], [365, 40, 15]]), ceny({ uran: 0.3 }, 4))),
      X(1963, 3, 'telefon', '☎️', 'Gorąca linia i zakaz prób atomowych', 'relacje Stanów Zjednoczonych z ZSRR +15', pary([[2, 365, 15]])),
      X(1964, 4, 'atomChiny', '☢️', 'Chiny mają bombę atomową', 'Chiny dostają 20 punktów badań, ich relacje z ZSRR −15', s => { nauka(s, 20, '710'); rel(s, '710', '365', -15); }),
      X(1965, 3, 'kaszmir', '⛰️', 'Walki o Kaszmir', 'relacje Indii z Pakistanem −30', pary([[750, 770, -30]])),
      X(1967, 2, 'szesciodniowa', '🔥', 'Wojna sześciodniowa', 'relacje Izraela z Egiptem −35, ropa drożeje', oba(pary([[666, 651, -35]]), ceny({ ropa: 0.25, paliwo: 0.2 }, 4))),
      X(1968, 3, 'praga68', '🌷', 'Koniec praskiej wiosny', 'relacje ZSRR ze wszystkimi −6', s => zeSwiatem(s, '365', -6)),
      X(1969, 3, 'ksiezyc', '🌕', 'Człowiek na Księżycu', 'Stany Zjednoczone: poparcie +4%, każde mocarstwo dostaje 12 punktów badań', s => { da(s, '2', { pop: 0.8 }); nauka(s, 12); }),
      X(1971, 3, 'dolar', '🥇', 'Koniec wymiany dolara na złoto', 'złoto drożeje', ceny({ zloto: 0.4 }, 8)),
      X(1973, 4, 'naftowy', '🛢️', 'Kryzys naftowy', 'ropa i paliwo mocno drożeją', ceny({ ropa: 0.7, paliwo: 0.5 }, 6)),
      X(1975, 3, 'helsinki', '🕊️', 'Akt końcowy w Helsinkach', 'relacje mocarstw, które nie walczą, +5', s => razem(s, 5)),
      X(1979, 1, 'iran', '🕌', 'Rewolucja w Iranie', 'Iran: poparcie −6%, relacje ze Stanami Zjednoczonymi −30, ropa drożeje', oba(s => da(s, '630', { pop: -1.2 }), pary([[630, 2, -30]]), ceny({ ropa: 0.4, paliwo: 0.3 }, 6))),
      X(1980, 3, 'sierpien', '✊', 'Strajki w Polsce', 'Polska: robotnicy −15, poparcie −3%', s => da(s, '290', { gr: { rob: -15 }, pop: -0.6 })),
      X(1986, 2, 'czarnobyl', '☢️', 'Wybuch w elektrowni w Czarnobylu', 'ZSRR traci 40% podatków z jednej tury, uran tanieje', oba(s => { if (sa(s, '365')) strata(s, s.narody[365], '365', 0.4); }, ceny({ uran: -0.35 }, 8))),
      X(1989, 4, 'mur', '🧱', 'Pada mur berliński', 'relacje obu państw niemieckich +40, pozostałych mocarstw +5', s => { razem(s, 5); rel(s, '260', '265', 35); })
    ]
  });

  // ---- Technologie: te same skutki, nazwy z epoki ---------------------------------------------------------------------------------
  const przerob = (baza, nazwy) => Object.fromEntries(Object.entries(Z.DRZEWKO[baza]).map(([g, G]) => [g, Object.assign({}, G, nazwy[g].tytul || {}, { l: G.l.map((T, i) => Object.assign({}, T, { id: nazwy[g][i][0], nazwa: nazwy[g][i][1] }, nazwy[g][i][2] ? { mod: nazwy[g][i][2] } : {})) })]));
  Z.dodajDrzewko('1914', przerob('1936', {
    wojsko: [['karabiny', 'Karabiny maszynowe'], ['rotacyjne', 'Silniki rotacyjne'], ['piechotalot', 'Współpraca piechoty i lotnictwa'], ['turbiny', 'Okręty na turbiny parowe'], ['nasluchdzwiek', 'Nasłuch dźwiękowy'], ['czolgi', 'Czołgi']],
    gospodarka: [['tasma14', 'Ruchoma taśma w fabryce'], ['azot', 'Nawozy azotowe'], ['kotly', 'Oszczędne maszyny parowe'], ['prad14', 'Prąd w miastach'], ['swidry', 'Obrotowe świdry'], ['stal14', 'Stal szybkotnąca']],
    spoleczenstwo: [['kino', 'Kino i kroniki filmowe'], ['wodociagi', 'Wodociągi i higiena'], ['ubezp14', 'Kasy chorych'], ['uniw14', 'Szkoły wieczorowe'], ['transfuzja', 'Przetaczanie krwi'], ['radiofonia', 'Radiofonia']],
    wywiad: [['fot14', 'Zdjęcia z balonów'], ['kody', 'Nowe szyfry wojskowe'], ['telegraf', 'Nasłuch radiotelegrafu'], ['kontr14', 'Kontrola listów'], ['plakaty', 'Plakaty i ulotki'], ['biuro', 'Biuro szyfrów']],
    energia: [['wolfram', 'Żarówki wolframowe'], ['duraluminium', 'Duraluminium'], ['bakelit', 'Bakelit'], ['wodne14', 'Elektrownie wodne'], ['rad14', 'Badania promieniowania'], ['wysokienap', 'Linie wysokiego napięcia']],
    ekspansja: [['sterowce', 'Sterowce'], ['polarne14', 'Statki polarne'], ['radiostatki', 'Radio na statkach'], ['skafandry', 'Skafandry nurkowe'], ['zyrokompas', 'Żyrokompas'], ['wodnoplaty', 'Wodnopłaty']],
    medycyna: [['rentgen14', 'Rentgen w szpitalach'], ['salwarsan', 'Salwarsan'], ['szpitalepol', 'Szpitale polowe'], ['pasteryzacja', 'Pasteryzacja mleka'], ['chinina', 'Chinina dla wszystkich'], ['surowice', 'Surowice i szczepionki']],
    informatyka: [['centrale', 'Centrale telefoniczne'], ['liczydla', 'Maszyny do liczenia'], ['kablemorskie', 'Kable podmorskie'], ['tabulatory', 'Tabulatory'], ['triody', 'Lampa wzmacniająca'], ['miedzymiastowe', 'Rozmowy międzymiastowe']]
  }));
  Z.dodajDrzewko('1962', przerob('2026', {
    wojsko: [['ppanc', 'Rakiety przeciwpancerne'], ['naddzwiek', 'Myśliwce naddźwiękowe'], ['smiglowce', 'Śmigłowce szturmowe'], ['okretyatom', 'Okręty o napędzie atomowym'], ['plot', 'Rakiety przeciwlotnicze'], ['samosterujace', 'Rakiety samosterujące']],
    gospodarka: [['automatyka', 'Automatyka w fabrykach'], ['zielona', 'Zielona rewolucja'], ['ogniwa', 'Ogniwa słoneczne'], ['seryjne', 'Seryjne elektrownie atomowe'], ['morskie', 'Wiercenia na morzu'], ['powielajace', 'Reaktory powielające']],
    spoleczenstwo: [['maszyny', 'Komputery w urzędach'], ['polio', 'Szczepionka na polio'], ['tvszkola', 'Telewizja edukacyjna'], ['elektryczne', 'Elektryczne koleje'], ['przeszczepy', 'Przeszczepy i nowe leki'], ['scalone', 'Układy scalone']],
    wywiad: [['samszpieg', 'Samoloty szpiegowskie'], ['szyfrkomp', 'Szyfry komputerowe'], ['satszpieg', 'Pierwsze satelity szpiegowskie'], ['lacznosc62', 'Ochrona łączności'], ['tvsat', 'Telewizja na cały świat'], ['satlacz', 'Rozmowy przez satelitę']],
    energia: [['tytan', 'Stopy tytanu'], ['gazociagi', 'Gazociągi na wielkie odległości'], ['szczytowe', 'Elektrownie szczytowo-pompowe', { prad: 0.12 }], ['laser62', 'Pierwsze lasery'], ['wlokna', 'Włókna węglowe'], ['nadprzew62', 'Magnesy nadprzewodzące']],
    ekspansja: [['nosne', 'Rakiety nośne'], ['stacjepol', 'Całoroczne stacje polarne'], ['batyskafy', 'Batyskafy'], ['sondy', 'Sondy kosmiczne'], ['orbitalne62', 'Stacje orbitalne'], ['jonowy', 'Silnik jonowy']],
    medycyna: [['usg', 'Ultrasonografia'], ['odra', 'Szczepionka na odrę'], ['rehab', 'Nowoczesna rehabilitacja'], ['pszenica', 'Karłowa pszenica'], ['dializa', 'Sztuczna nerka'], ['kodgen', 'Kod genetyczny']],
    informatyka: [['tranzystory', 'Tranzystory w urzędach'], ['szyfr62', 'Elektroniczne szyfry', { duchy: 0.1 }], ['mikrofale', 'Łączność mikrofalowa'], ['mikroproc', 'Mikroprocesory'], ['jezyki', 'Języki programowania', { podatki: 0.03, nauka: 0.05 }], ['siec62', 'Pierwsza sieć komputerów', { nauka: 0.15, pkb: 0.02 }]]
  }));
})(typeof window !== 'undefined' ? window : globalThis);
