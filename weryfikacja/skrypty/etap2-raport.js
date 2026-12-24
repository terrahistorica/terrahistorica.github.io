// Składa weryfikacja/bledy.md z plików roboczych i ręcznie przejrzanych list. Użycie: node etap2-raport.js <cities5000.txt>
const { fs, path, WYNIKI, wczytaj } = require('./wspolne.js');
const J = f => JSON.parse(fs.readFileSync(path.join(WYNIKI, 'robocze', f), 'utf8'));
const w = wczytaj().filter(z => z._plikRok <= 2019), by = new Map(w.map(z => [z.id, z])), P = J('podstawy.json'), D = J('dodatki.json');
const geo = [0, 1, 2, 3].flatMap(i => J(`miejsca-${i}.json`)), K = J('kraj-w-tekscie.json'), S = J('spojnosc.json');
const miasto = {}; for (const l of fs.readFileSync(process.argv[2], 'utf8').split('\n')) { const k = l.split('\t'); if ((k[8] === 'KG' && /Jalal-Abad|Jalalabad|Dzhalal/i.test(k[1] + ',' + k[3]) && +k[14] > 50000 && Math.abs(k[4] - 40.93) < 0.2) || (k[8] === 'LB' && k[1] === 'Tripoli') || (k[8] === 'MX' && k[1] === 'Tlalnepantla')) miasto[k[8]] = `${(+k[4]).toFixed(2)}, ${(+k[5]).toFixed(2)}`; }
if (Object.keys(miasto).length !== 3) throw Error('brak miasta: ' + JSON.stringify(miasto));
const id = i => { if (!by.has(i)) throw Error('nie ma id ' + i); return by.get(i); }, c = s => String(s).replace(/\|/g, '/').replace(/\s+/g, ' ');
const zle = [
  ['katastrofa-przemyslowa-w-san-juan-ixhuatepec-1984', 'Punkt leży w San Juan w **Portoryko**. Pole `panstwa` zawiera przez to „Portoryko”.', `przedmieście miasta Meksyk, gmina Tlalnepantla (ok. ${miasto.MX})`],
  ['walki-o-oboz-uchodzcow-nahr-al-bared-2007', 'Punkt leży w Trypolisie w **Grecji** (Peloponez). Pole `panstwa` zawiera przez to „Grecja”.', `okolice Trypolisu w Libanie (${miasto.LB})`],
  ['przemoc-miedzyetniczna-w-poludniowym-kirgistanie-2010', 'Punkt leży w Dżalalabadzie w **Afganistanie**. Pole `panstwa` ma „Uzbekistan; Afganistan”, a nie ma w nim Kirgistanu.', `Dżalalabad w Kirgistanie (${miasto.KG}) lub Osz`],
  ['zwyciestwo-konserwatystow-w-wyborach-parlamentarnych-w-wielkiej-brytanii-1983', 'Wybory w całym kraju, a punkt leży w **Belfaście**.', 'Londyn (51.51, -0.13), jak we wpisie o wyborach z 1964 r.'],
  ['zwyciestwo-partii-pracy-w-wyborach-parlamentarnych-w-wielkiej-brytanii-1997', 'Jak wyżej: punkt leży w **Belfaście**.', 'Londyn (51.51, -0.13)'],
];
const podejrz = [
  ['bitwa-pod-kangaw-1945', 'Punkt leży tuż przy wyspie Ramree (wpis o Ramree: 19.1, 93.8), a opis mówi o drogach odwrotu na wybrzeżu Arakanu po zajęciu Akyab. Do sprawdzenia w źródle.'],
  ['miedzynarodowy-rok-geofizyczny-stacja-amundsen-scott-biegun-poludniowy-1957', 'Biegun południowy ma szerokość -84,9 zamiast -90 (inne wpisy o biegunie mają -90). Może to celowe, bo mapa nie pokazuje samych biegunów.'],
  ['dotarcie-zespolu-edmunda-hillary-ego-do-bieguna-poludniowego-1958', 'Jak wyżej: -84,9 zamiast -90.'],
  ['przeplyniecie-pod-biegunem-polnocnym-przez-uss-nautilus-1958', 'Jak wyżej: 84,9 zamiast 90.'],
];
const zn = (re, r) => { const l = w.filter(z => z._plikRok === r && re.test(z.nazwa)); if (!l.length) throw Error('brak ' + re + r); return l[0]; };
const dup = [
  [[/^Bitwa pod Suomussalmi/, 1939], [/^Bitwy pod Suomussalmi/, 1940], 'Różne daty końca: 10 i 7 stycznia 1940 r.'],
  [[/^Blokada Leningradu/, 1941], [/^Oblężenie Leningradu/, 1942], [/^Oblężenie Leningradu w 1943/, 1943], [/^Oblężenie Leningradu/, 1944], 'To samo oblężenie w czterech latach.'],
  [[/kontrofensywa pod Moskwą/i, 1941], [/Kontrofensywa radziecka pod Moskwą/, 1942], ''],
  [[/^Bitwa stalingradzka$/, 1942], [/^Bitwa stalingradzka: likwidacja/, 1943], ''],
  [[/^Bitwa o Atlantyk$/, 1942], [/^Bitwa o Atlantyk: przełom/, 1943], ''],
  [[/^Kampania na Guadalcanalu/, 1942], [/^Kampania na Guadalcanalu/, 1943], ''],
  [[/^Początek Akcji Reinhardt.*Bełżcu/, 1942], [/likwidacja obozu zagłady w Bełżcu/, 1943], 'Częściowo: początek i koniec tego samego obozu.'],
  [[/^Uruchomienie obozu zagłady w Treblince/, 1942], [/Treblinka II w 1943/, 1943], 'Częściowo.'],
  [[/^Początek wysiedleń i pacyfikacji Zamojszczyzny/, 1942], [/^Niemieckie wysiedlenia na Zamojszczyźnie/, 1943], 'Ten sam zakres dat.'],
  [[/Pierwsza ofensywa brytyjska w Arakanie/, 1942], [/^Pierwsza kampania w Arakanie/, 1943], 'Różny początek: grudzień i listopad 1942 r.'],
  [[/^Bitwa powietrzna o Berlin$/, 1943], [/^Bitwa powietrzna o Berlin \(/, 1944], 'Różny koniec: 24/25 i 31 marca 1944 r.'],
  [[/^Utworzenie Krajowej Rady Narodowej/, 1943], [/^Powołanie Krajowej Rady Narodowej/, 1944], ''],
  [[/^Wielki głód w Bengalu/, 1943], [/^Wielki głód w Bengalu/, 1944], ''],
  [[/^Operacja Nordwind/, 1944], [/^Operacja „Nordwind”/, 1945], 'Punkty oddalone o 57 km.'],
  [[/Dekemvriana/, 1944], [/Dekemvriana/, 1945], ''],
  [[/^Powołanie Rządu Tymczasowego/, 1944], [/^Powołanie Rządu Tymczasowego RP/, 1945], 'Wpis w pliku 1945 ma datę 31 grudnia 1944 r.'],
  [[/^Głodowa zima w Holandii/, 1944], [/^Głodowa zima w Holandii/, 1945], ''],
  [[/^Wielki głód w północnym Wietnamie/, 1944], [/^Wielki głód w Wietnamie/, 1945], ''],
  [[/oblężenie Budapesztu/, 1944], [/^Oblężenie Budapesztu/, 1945], 'Różny początek: 29 października i 26 grudnia 1944 r. (cała operacja i samo oblężenie).'],
  [[/^Przewrót wojskowy Jean-Bédela Bokassy/, 1965], [/^Przewrót wojskowy Jean-Bédela Bokassy/, 1966], ''],
  [[/niepodległości Transkei/, 1976], [/bantustanu Transkei/, 1976], '**Dwa razy w tym samym roku, data i punkt identyczne.**'],
  [[/^Ofensywa wietnamska i upadek rządów/, 1978], [/^Zdobycie Phnom Penh/, 1979], 'Częściowo.'],
  [[/^Pierwszy kryzys w Cieśninie Tajwańskiej/, 1954], [/^Zdobycie wysp Yijiangshan/, 1955], 'Częściowo.'],
  [[/^Rewolucja tunezyjska/, 2010], [/^Upadek rządów Zina/, 2011], 'Częściowo.'],
];
const typ = t => P.bl.filter(b => b.typ === t);
const krotkie = typ('bardzo krótki opis'), niep = typ('data oznaczona jako niepewna'), poza = typ('data spoza 1900–2019'), brakM = typ('brak miejsceRegion'), zakres = typ('początek w innym roku niż plik (zakres go obejmuje)');
const brakKraju = geo.filter(g => g.tuKraj.length && (g.kraj === 'kraj tylko w tekście' || g.kraj === 'NIEZGODNY') && !(g.panstwa || []).includes('Watykan'));
const latM = {}; brakM.forEach(b => latM[b.rok] = (latM[b.rok] || 0) + 1);
const bylo0 = ['puste pole', 'złe współrzędne', 'państwo spoza słownika', 'powtórzone id', 'dzień nie istnieje', 'koniec przed początkiem', 'zła różnica kalendarza juliańskiego', 'data nieczytelna dla skryptu'];
bylo0.forEach(t => { if (typ(t).length) throw Error('nie zero: ' + t); });
let m = `# Etap 2 – błędy znalezione skryptem

Sprawdzone: **${w.length}** znaczników z lat 1900–2019 (to ${new Set(w.map(z => z.opis)).size} różnych opisów, bo jedno wydarzenie bywa pokazane w kilku miejscach). Pominięte za zgodą: lata 2020–2026 i warstwa „Gospodarka”.

**Ten etap nie sprawdza prawdy historycznej.** Skrypt widzi tylko sprzeczności w danych. Czy data, liczba lub nazwisko są prawdziwe, sprawdzi dopiero etap 3.

## Podsumowanie

| Co | Ile | Waga |
|---|---:|---|
| Punkt w złym kraju lub mieście | ${zle.length} | POWAŻNY |
| Punkt podejrzany | ${podejrz.length} | do sprawdzenia |
| To samo wydarzenie opisane więcej niż raz | ${dup.length} grup | DROBNY / do decyzji |
| Wpis w pliku innego roku niż jego data | 1 | DROBNY |
| Koniec wydarzenia po 2019 r. | ${poza.length} | DROBNY |
| Bardzo krótki opis (poniżej 100 znaków) | ${krotkie.length} | DROBNY |
| Data z dopiskiem „niepewne”, „sporna” itp. | ${niep.length} | do sprawdzenia |
| Brak pola \`miejsceRegion\` | ${brakM.length} | DROBNY |
| Pole \`panstwa\` bez kraju, w którym leży punkt | ${brakKraju.length} | DROBNY / do decyzji |
| Ukryty znak w nazwie | ${D.znaki.length} | DROBNY |

Bez błędów (0 przypadków): pusta nazwa, data, opis, współrzędne lub państwa; powtórzone id; nieistniejący dzień (np. 31 czerwca); koniec przed początkiem; zła różnica między kalendarzem juliańskim a gregoriańskim; początek przed 1900 r. Wykrywanie złych dni i odwróconych zakresów sprawdziłem na celowo zepsutych przykładach.

## 1. Punkt w złym miejscu – POWAŻNE

Prawdopodobna przyczyna: pomylone nazwy – w trzech wpisach miejscowość o tej samej nazwie w innym kraju, w dwóch „Irlandia Północna” z pełnej nazwy państwa.

| Wpis | Plik | Co jest źle | Powinno być |
|---|---|---|---|
${zle.map(([i, a, b]) => { const z = id(i); return `| ${c(z.nazwa)}<br>\`${i}\` | ${z._plikRok}.json | ${a} Teraz: ${z.lat}, ${z.lng}. | ${b} |`; }).join('\n')}

Współrzędne w ostatniej kolumnie pochodzą ze spisu miast GeoNames i wskazują miejscowość, nie dokładne miejsce zdarzenia.

## 2. Punkt podejrzany

| Wpis | Plik | Uwaga |
|---|---|---|
${podejrz.map(([i, a]) => { const z = id(i); return `| ${c(z.nazwa)}<br>\`${i}\` | ${z._plikRok}.json | ${a} Teraz: ${z.lat}, ${z.lng}. |`; }).join('\n')}

## 3. To samo wydarzenie opisane więcej niż raz

Część powtórzeń może być zamierzona (długie wydarzenie pokazane w każdym roku). Listę wybrałem ręcznie z par wskazanych przez skrypt.

| Wpisy | Uwaga |
|---|---|
${dup.map(g => { const u = g.at(-1); return `| ${g.slice(0, -1).map(([re, r]) => { const z = zn(re, r); return `${r}: ${c(z.nazwa)} (${c(z.data)}) \`${z.id}\``; }).join('<br>')} | ${u || '–'} |`; }).join('\n')}

## 4. Daty

**Wpis w pliku innego roku:** ${typ('rok daty inny niż plik').map(b => `${c(b.nazwa)} \`${b.id}\` – ${c(b.opis)}`).join('; ')}.

**Koniec po 2019 r.** (początek mieści się w zakresie):

${poza.map(b => `- ${b.rok}: ${c(b.nazwa)} – ${c(b.opis)} \`${b.id}\``).join('\n')}

**Początek w roku wcześniejszym niż plik, ale zakres obejmuje rok pliku:** ${zakres.length} wpisów. To nie jest błąd.

**Daty z dopiskiem o niepewności** (dobre do sprawdzenia w pierwszej kolejności):

${niep.map(b => `- ${b.rok}: ${c(b.nazwa)} – ${c(b.opis)} \`${b.id}\``).join('\n')}

## 5. Puste i ubogie pola

**Bardzo krótkie opisy:**

${krotkie.map(b => `- ${b.rok}: ${c(b.nazwa)} \`${b.id}\` – ${c(b.opis)}`).join('\n')}

**Brak \`miejsceRegion\`** – ${brakM.length} wpisów, liczba w latach: ${Object.entries(latM).map(([r, n]) => `${r} (${n})`).join(', ')}.

**Ukryty znak dzielenia wyrazu:** ${D.znaki.map(b => `${b.rok}: ${c(b.nazwa)} \`${b.id}\` (pole \`${b.pole}\`)`).join('; ')}.

## 6. Pole \`panstwa\` bez kraju, w którym leży punkt

Pole zwykle wymienia uczestników, więc brak kraju nie musi być błędem (np. bitwa o Monte Cassino bez Włoch). Jeśli jednak \`panstwa\` ma służyć do wyszukiwania po kraju, tych ${brakKraju.length} wpisów nie da się znaleźć pod krajem, w którym się wydarzyły.

| Rok | Wpis | Punkt leży w | \`panstwa\` |
|---|---|---|---|
${brakKraju.map(g => `| ${g.rok} | ${c(g.nazwa)} | ${g.tuKraj.join(' / ')} | ${g.panstwa.join('; ')} |`).join('\n')}

## 7. Jak sprawdzone są współrzędne i czego to nie obejmuje

- **${D.potw}** punktów leży blisko miejscowości wymienionej we wpisie (do 25 km od miejsca z nazwy lub \`miejsceRegion\`, a gdy to się nie udało, do 40 km od miejscowości z tekstu).
- **${D.morze}** punktów leży na morzu lub na wyspach, których nie ma na mapie granic. Te na morzu przejrzałem na liście i nie widzę błędów.
- **${D.reszta.length}** punktów nie udało się powiązać z miejscowością. Zgadza się kraj, a listę przejrzałem ręcznie, ale przesunięcie w granicach tego samego kraju mogło ujść uwadze.
- Pole \`panstwa\` bywa wyliczone ze współrzędnych, dlatego nie nadaje się do ich kontroli. Sprawdzałem więc, czy kraj punktu pada w tekście wpisu.
- Dokładność do kilku kilometrów nie była sprawdzana.
`;
fs.writeFileSync(path.join(WYNIKI, 'bledy.md'), m);
console.log(Object.keys(miasto).map(k => k + ' ' + miasto[k]).join(' | '), 'grup', dup.length, 'brakKraju', brakKraju.length, 'niep', niep.length, 'bajty', m.length);
