// ============================================================================
//  MOCARSTWA – kampania „Pogromca karteli”: dyżury na osi 24 godzin, schemat meldunków i pojedynek przed ławą przysięgłych
//  Szkielet: js/kampanie/rdzen.js · ekran: js/kampanie/pogromca-ekran.js · wygląd: js/kampanie/pogromca.css
//
//  Osiem rozdziałów to osiem plansz (k.g.e = stan bieżącej):
//    1 obs       dyżury sekcji w miejscach i porach; podejrzani mają stałe, ukryte zwyczaje; na końcu zasadzka
//    2 schemat   to samo + taśmy, na których słychać tylko pseudonimy; do schematu meldunków wpisuje się twarze
//    3 sad       teczka dowodów, wybór ławy, sześć posiedzeń na karty, sprzeciwy, narada dwunastu osób
//    4 droga     przewóz krawca przez sieć dróg; pościg wie tylko tyle, ile zobaczył albo usłyszał
//    5 przeciek  różne wersje planu dla różnych osób i patrzenie, która wycieknie
//    6 cien      własna doba pod obserwacją karteli: zadania, sen, warty i przynęta
//    7 sad       wielki proces: trzy dni, noce, naciski na przysięgłych, przesłuchanie szefa na osi czasu
//    8 oblawa    24 godziny na żywo: patrole na planie miasta, telefony, potem cena zamknięcia sprawy
//  Stan k.g = { fl: ustalenia z całej kampanii, sekcja: { id: { zm, dosw, zauf, jest } }, dow: [karty dowodów], formy: [czekające formularze], prot: [protokół], e: plansza }
//  Doba zaczyna się o 6:00: pory 0–7 to 6–9, 9–12, 12–15, 15–18, 18–21, 21–24, 0–3, 3–6.
//  Pola, których gracz nie widzi (ekran i bot ich nie czytają): e.P, e.prz, e.rozw, e.krety, e.pasy, e.zasadzki[].ukryte, e.zb, e.klam.
// ============================================================================
(function (global) {
  'use strict';
  const KG = global.Mocarstwa.KG, { los, szansa, rzut, wybierz, tasuj, zWag, ogr } = KG;

  // ---- Liczby do strojenia: [łatwy, średni, trudny, legenda] ----------------------------------------------------------------------------------------
  const T = {
    obs: { cel: [2, 2, 3, 3], dni: [8, 7, 7, 6], zasadzki: [4, 3, 2, 2], naDobe: 3, zmDzien: 9, zmNoc: 16, sen: 20, senWolny: 15, rozpoznanie: [20, 30, 38, 45], start: [2, 1, 1, 0] },
    schemat: { dni: [8, 6, 5, 5], proby: [4, 3, 2, 1], wpisy: [5, 3, 3, 2], start: [2, 1, 0, 0] },
    sad: { rundy: 6, kwadranse: 3, glosy: [7, 8, 9, 8], pytania: [6, 5, 4, 4], skreslenia: [4, 4, 4, 3], obrona: [0, 0.12, 0.4, 0.7], prog: 10, start: [-0.1, -0.5, -0.5, -0.6], lupa: [4, 10, 14, 20] },
    droga: { tury: [18, 13, 13, 13], pogon: [2, 3, 4, 4], ochrona: [3, 1, 1, 0], spokoj: [80, 60, 60, 50], paliwo: [9, 6, 6, 5], telefony: [3, 2, 1, 1] },
    przeciek: { dni: [8, 6, 5, 5], akcje: [4, 4, 4, 4], krety: [1, 2, 2, 2], ekipa: [3, 4, 4, 4], bledy: [1, 1, 1, 0], wyciek: 0.85, szum: [0.05, 0.18, 0.2, 0.2], konto: 0.25 },
    cien: { dni: [7, 6, 6, 6], cel: [10, 14, 14, 16], zas: [3, 4, 5, 6], zycie: [4, 3, 3, 2], wsk: [0.9, 0.65, 0.5, 0.4], zadan: [6, 6, 5, 6] },
    proces: { dni: 3, posiedzen: 2, kwadranse: 3, glosy: [8, 10, 10, 10], obrona: [0.3, 0.6, 0.9, 1], prog: 12, start: [-0.4, -1.1, -1.1, -1.4], naciski: [1, 1, 2, 2], proby: [5, 4, 4, 3] },
    oblawa: { godziny: 24, patrole: [4, 4, 4, 4], telefon: [0.45, 0.12, 0.1, 0.04], blokady: [3, 1, 1, 1], sprawy: [2, 3, 3, 3], podworka: [2, 3, 4, 5], skok: [3, 4, 4, 4], kwiaty: [4, 3, 3, 3] }
  };
  const P = (k, l) => (Array.isArray(l) ? l[KG.POZIOMY[k.poz].nr] : l);

  // ---- Miejsca, ludzie, słowa ----------------------------------------------------------------------------------------------------------------------------------
  const PORY = ['6–9', '9–12', '12–15', '15–18', '18–21', '21–24', '0–3', '3–6'], noc = b => b >= 6;
  // oczy: ilu ludzi karteli tam bywa; nakaz: podsłuch wymaga nakazu; dach: deszcz nie przeszkadza; nocleg: można tam spać (rozdział 6)
  const MIEJSCA = {
    port: { n: 'Nabrzeże', oczy: 3 }, targ: { n: 'Targ rybny', oczy: 3 }, dworzec: { n: 'Dworzec', oczy: 2, dach: 1 }, kosciol: { n: 'Święta Rita', oczy: 1, dach: 1, nocleg: 1 },
    kawiarnia: { n: 'Kawiarnia', oczy: 2, dach: 1 }, krawiec: { n: 'Krawiec', oczy: 1, dach: 1 }, hotel: { n: 'Miramar', oczy: 2, dach: 1, nakaz: 1, nocleg: 1 }, kasyno: { n: 'Kasyno', oczy: 3, dach: 1, nakaz: 1 },
    pralnia: { n: 'Pralnia', oczy: 1, dach: 1, nakaz: 1 }, warsztat: { n: 'Warsztat', oczy: 2, dach: 1, nakaz: 1 }, ratusz: { n: 'Ratusz', oczy: 2, dach: 1 }, komenda: { n: 'Komenda', oczy: 1, dach: 1, nocleg: 1 },
    ulica: { n: 'Pomarańczowa', oczy: 1 }, lotnisko: { n: 'Lotnisko' }, szosa: { n: 'Szosa' }, latarnia: { n: 'Latarnia' }, plaza: { n: 'Plaża' }, cmentarz: { n: 'Cmentarz' }, szkola: { n: 'Szkoła' }, szpital: { n: 'Szpital' }, stadion: { n: 'Stadion' }
  };
  const PELNE = { port: 'Nabrzeże Celne', targ: 'Targ rybny', dworzec: 'Dworzec Południowy', kosciol: 'Kościół Świętej Rity', kawiarnia: 'Kawiarnia „Trzecia Łyżka”', krawiec: 'Pracownia krawca', hotel: 'Hotel Miramar', kasyno: 'Kasyno „Perla”', pralnia: 'Pralnia „Biała Dama”', warsztat: 'Warsztat łodzi', ratusz: 'Ratusz', komenda: 'Komenda, piwnica', ulica: 'Ulica Pomarańczowa', lotnisko: 'Lotnisko', szosa: 'Szosa na granicę', latarnia: 'Stara latarnia', plaza: 'Plaża miejska', cmentarz: 'Cmentarz na wzgórzu', szkola: 'Szkoła numer 3', szpital: 'Szpital San Judas', stadion: 'Stadion' };
  const SEKCJA = {
    elena: { n: 'Elena Soto', k: 1, r: 'inspektorka z drogówki', tal: 'Oko', op: 'czujność +8' },
    paco: { n: 'Paco Leal', r: 'sierżant, trzydzieści lat nocnych zmian', tal: 'Nocny marek', op: 'noc męczy go jak dzień' },
    rosa: { n: 'Rosa Linares', k: 1, r: 'wywiadowczyni, dawniej listonoszka', tal: 'Ogon', op: 'wie też, skąd ktoś przyszedł' },
    kwame: { n: 'Kwame Boateng', r: 'fotograf z Akry, na kontrakcie', tal: 'Aparat', op: 'zdjęcia mocniejsze o 1' },
    andres: { n: 'Andrés Vela', r: 'aktor, grał głównie drzewa', tal: 'Drzewo', op: 'nikt go nie rozpoznaje' },
    ingrid: { n: 'Ingrid Solberg', k: 1, r: 'akustyczka z Bergen', tal: 'Ucho', op: 'na taśmie dwa wpisy więcej' }
  };
  const WYDZIAL = {
    ortega: { n: 'Fausto Ortega', r: 'komendant' }, mirta: { n: 'Mirta Lobo', k: 1, r: 'sekretarka, zna wszystkie numery' }, branco: { n: 'Teo Branco', r: 'asystent prokuratorki, z Porto' }, wrona: { n: 'Henryk Wrona', r: 'archiwista z Gdyni; statek odpłynął bez niego' },
    joao: { n: 'João Mendes', r: 'marynarz na zwolnieniu' }, felipa: { n: 'Felipa Ruiz', k: 1, r: 'siostrzenica Doñi Pilar' }, tomek: { n: 'Bruno Zeller', r: 'ochroniarz z muzeum, z Bazylei' }
  };
  const PODEJRZANI = {
    rafa: { n: 'Rafa Moncada', op: 'kuleje na deszcz' }, nilo: { n: 'Nilo Barrios', op: 'gwizda jedną melodię' }, olga: { n: 'Olga Ferrán', k: 1, op: 'parasol bez względu na pogodę' }, tito: { n: 'Tito Valdés', op: 'buty droższe od roweru' },
    casimiro: { n: 'Casimiro Rey', op: 'zawsze z gazetą sprzed tygodnia' }, dolores: { n: 'Dolores Pinto', k: 1, op: 'karmi mewy, mewy jej się boją' }, hugo: { n: 'Hugo Santángel', op: 'pije kawę bez kawy' }, ramona: { n: 'Ramona Cid', k: 1, op: 'liczy schody na głos' },
    efrain: { n: 'Efraín Toledo', op: 'kłania się radiowozom' }, marisol: { n: 'Marisol Vega', k: 1, op: 'trzy zegarki, każdy inny czas' }, octavio: { n: 'Octavio Luna', op: 'śpiewa w chórze, za głośno' }, benita: { n: 'Benita Salas', k: 1, op: 'pies większy od niej' },
    ulises: { n: 'Ulises Prado', op: 'zapałka w zębach, nie pali' }, yolanda: { n: 'Yolanda Ríos', k: 1, op: 'rękawiczki w sierpniu' }, gaspar: { n: 'Gaspar Nieto', op: 'przeprasza latarnie' }, lidia: { n: 'Lidia Fuentes', k: 1, op: 'sprzedaje losy, nikt nie wygrał' }
  };
  const PSEUDO = { proboszcz: 'Proboszcz', kotwica: 'Kotwica', liczydlo: 'Liczydło', wioslo: 'Wiosło', skrzynka: 'Skrzynka', moneta: 'Moneta', goniec: 'Goniec' };
  const NAD = { kotwica: 'proboszcz', liczydlo: 'proboszcz', wioslo: 'kotwica', skrzynka: 'kotwica', moneta: 'liczydlo', goniec: 'liczydlo' }, PSY = Object.keys(PSEUDO);
  const RODZINY = { quiroga: { n: 'Rodzina Quiroga', kr: 'Quiroga', szef: 'Anselmo Quiroga', op: 'pierwsza ławka w kościele, ostatnie słowo w porcie' }, montes: { n: 'Bracia Montes', kr: 'Montes', szef: 'Lázaro Montes', op: 'pięciu braci, jedna księgowość' }, halcones: { n: 'Los Halcones', kr: 'Halcones', szef: 'Dario Falk', op: 'głośne motocykle, ciche umowy' } };
  const osoba = id => SEKCJA[id] || WYDZIAL[id] || PODEJRZANI[id] || { n: id }, nazwa = id => osoba(id).n;
  const RODZ = { obraz: 'Zdjęcie', papier: 'Dokument', glos: 'Zeznanie', tasma: 'Taśma' }, RODZAJE = Object.keys(RODZ), ZARZUTY = ['Przemyt', 'Zastraszanie', 'Brudne pieniądze', 'Kierowanie grupą'];

  // ---- Pomocnicze ------------------------------------------------------------------------------------------------------------------------------------------------
  const zle = t => ({ ok: false, blad: t }), dobrze = (t, x) => Object.assign({ ok: true, tekst: t || '' }, x);
  const prot = (k, t) => { k.g.prot.push({ nr: k.nr, d: (k.g.e && k.g.e.dzien) || 0, t }); if (k.g.prot.length > 60) k.g.prot.shift(); };
  const sklad = k => Object.keys(SEKCJA).filter(id => k.g.sekcja[id] && k.g.sekcja[id].jest);
  const dowod = (k, n, rodz, zar, sila, pewn, x) => { const d = Object.assign({ id: 'd' + (k.g.nrDow = (k.g.nrDow || 0) + 1), n, rodz, zar, sila: ogr(sila, 1, 6), pewn: ogr(Math.round(pewn), 10, 95) }, x); k.g.dow.push(d); return d; };
  const trwa = (k, typ) => !k.wynik && !k.g.formy.length && k.g.e && (!typ || typ.includes(k.g.e.typ));
  const CZEKA = zle('Najpierw wypełnij formularz.');

  // ---- Formularze: krótkie decyzje z następstwami w dalszych rozdziałach ------------------------------------------------------------------------------
  const FORMY = {
    kurier: { nr: 'Druk 7/B: postępowanie z zatrzymanym', t: k => `${nazwa(k.g.fl.kurier)} siedzi na korytarzu z kopertą przypiętą do nadgarstka. Koperta jest pusta, za to numerowana.`, opc: k => [
      { n: 'Areszt', op: 'mocny dokument do pierwszego procesu', f() { k.g.fl.los = 'areszt'; dowod(k, 'Numerowana koperta', 'papier', 0, 5, 88); return 'Zwrócono sznurówki, kopertę zatrzymano.'; } },
      { n: 'Puścić i patrzeć, dokąd pójdzie', op: 'sześć wpisów o zwyczajach w tym rozdziale', f() { k.g.fl.los = 'wolny'; k.g.fl.wpisy = 6; return 'Wyszło tylnym wyjściem. Przed nami, bo znało drogę.'; } },
      { n: 'Zaproponować zeznania', op: 'świadek na oba procesy; w rozdziale 8 trzeba go będzie ochronić', f() { k.g.fl.los = 'swiadek'; dowod(k, `${nazwa(k.g.fl.kurier)} mówi`, 'glos', 1, 4, 62, { kto: 'kurier' }); return 'Warunek jest jeden: ktoś odda rower z depozytu.'; } }] },
    nowa: { nr: 'Druk 2/A: wzmocnienie sekcji', t: () => 'Ministerstwo przyznaje jeden etat. Troje chętnych czeka przy automacie z kawą, który nie działa.', opc: k => ['kwame', 'andres', 'ingrid'].map(id => ({ n: `${SEKCJA[id].n}, ${SEKCJA[id].r}`, op: `${SEKCJA[id].tal}: ${SEKCJA[id].op}`, kto: id, f() { k.g.sekcja[id] = { zm: 0, dosw: 1, zauf: 4, jest: 1 }; k.g.fl.pierwszy = id; return 'Biurko się znajdzie. Nogi do niego nie obiecujemy.'; } })) },
    eskorta: { nr: 'Druk 11: eskorta świadka', t: () => 'Krawiec Benigno Salazar, 71 lat, zgadza się jechać do Ciudad Alta. Do samochodu mieści się jedna osoba z sekcji.', opc: k => [
      { n: 'Paco Leal', op: 'ochrona +1', kto: 'paco', f() { k.g.fl.eskorta = 'paco'; return 'Paco sprawdził opony. Potem sprawdził, kto jeszcze je sprawdzał.'; } },
      { n: 'Rosa Linares', op: 'widać, dokąd ruszy pościg', kto: 'rosa', f() { k.g.fl.eskorta = 'rosa'; return 'Rosa przez dziewięć lat roznosiła tu listy. Zna wszystkie psy.'; } },
      { n: 'Elena Soto', op: 'paliwo +4', kto: 'elena', f() { k.g.fl.eskorta = 'elena'; return 'Elena znalazła dwa kanistry w magazynie dowodów. Podpisała kwit.'; } }] },
    kot: { nr: 'Załącznik do druku 11: zwierzęta', t: () => 'Krawiec ma kota. Kot nazywa się Naparstek i nie lubi samochodów, policji ani krawca.', opc: k => [
      { n: 'Kot jedzie', op: 'spokój krawca +3 co turę, ale ktoś dzwoni w sprawie kota co 3 tury', f() { k.g.fl.kot = 1; return 'Naparstek zajął przednie siedzenie.'; } },
      { n: 'Kot zostaje w piwnicy', op: 'wieści o was wychodzą co 4 tury', f() { k.g.fl.kot = 0; return 'Naparstek zamieszkał w szufladzie z aktami na literę N.'; } }] },
    prasa: { nr: 'Pismo od redakcji', t: () => 'Radio Verana prosi o wywiad. Trzy rodziny też słuchają radia.', opc: k => [
      { n: 'Udzielić wywiadu', op: 'więcej zadań teraz i więcej telefonów od ludzi w rozdziale 8; kartele wiedzą o tobie więcej', f() { k.g.fl.prasa = 1; return 'Po audycji zadzwoniło trzysta osób. Dwieście pytało o biurko.'; } },
      { n: 'Odmówić', op: 'kartele wiedzą mniej', f() { k.g.fl.prasa = 0; return 'Zamiast wywiadu nadano koncert na harfę.'; } }] },
    szef: { nr: 'Akt oskarżenia: wpisać nazwisko', t: () => 'Trzy rodziny, jedna sala. Oskarżyć można jedną osobę. Dowody przeciw niej liczą się podwójnie, reszta zostaje w szafie.', opc: k => Object.keys(RODZINY).map(r => ({ n: RODZINY[r].szef, op: `${RODZINY[r].n}: ${RODZINY[r].op}; zebrane dowody: ${k.g.fl.rodz ? k.g.fl.rodz[r] : 0}`, f() { k.g.fl.szef = r; return 'Maszyna do pisania zacięła się na nazwisku. Dopisano piórem.'; } })) }
  };
  const forma = k => { const id = k.g.formy[0]; if (!id) return null; const F = FORMY[id]; return { id, nr: F.nr, t: F.t(k), opc: F.opc(k).map(({ n, op, kto }) => ({ n, op, kto })) }; };
  function wypelnij(k, i) {
    const id = k.g.formy[0]; if (!id || k.wynik) return zle('Nie ma formularza.'); const o = FORMY[id].opc(k)[i]; if (!o) return zle('Zaznacz jedną kratkę.');
    const t = o.f(); k.g.formy.shift(); prot(k, `${o.n}. ${t}`); if (!k.g.formy.length && START[k.nr]) START[k.nr](k); return dobrze(t);
  }
  const START = {};   // co ułożyć na planszy, gdy formularze są już wypełnione

  // ==== Rozdziały 1 i 2: doba obserwacji ==========================================================================================================================
  const ZDARZENIA = [
    { t: 'Ulewa od rana. Na ulicy widać głównie parasole.', dwor: 1, cz: -18 }, { t: 'Procesja ku czci Świętej Rity. Tłum, świece, trzy orkiestry.', m: 'kosciol', cz: -25 }, { t: 'Awaria latarni. Po 21:00 widać tyle, ile chce księżyc.', b: [5, 6, 7], cz: -18 },
    { t: 'Strajk taksówek. Wszyscy chodzą pieszo i wolno.', cz: 6 }, { t: 'Mecz o puchar miasta. Od 18:00 nikt nie patrzy na ulicę, a my owszem.', b: [4], cz: 12 }, { t: 'Statek wycieczkowy. Na nabrzeżu dwa tysiące kapeluszy.', m: 'port', cz: -22 },
    { t: 'Dzień wypłat. Kolejka do kasyna sięga przystanku.', m: 'kasyno', cz: -20 }, { t: 'Remont w hotelu: rusztowanie z dobrym widokiem.', m: 'hotel', cz: 15 }, { t: 'Zjazd rodzinny na dworcu. Każdy kogoś wita, czasem nie tego.', m: 'dworzec', cz: -20 },
    { t: 'Doña Pilar umyła okna. Widać lepiej w obie strony.', cz: 8 }, { t: 'Nowa kelnerka w kawiarni pamięta, kto gdzie siedzi.', m: 'kawiarnia', cz: 15 }, { t: 'Mgła od morza do południa.', b: [0, 1], cz: -18 }, { t: 'Na targu promocja na ośmiornice. Ścisk.', m: 'targ', cz: -20 }, { t: 'Zwykły dzień. Automat z kawą nadal nie działa.', cz: 0 }
  ];
  const wplyw = (e, m, b) => { const z = ZDARZENIA[e.zd]; if (!z || !z.cz) return 0; if (z.m && z.m !== m) return 0; if (z.b && !z.b.includes(b)) return 0; if (z.dwor && MIEJSCA[m].dach) return 0; return z.cz; };
  // zwyczaje: dla każdej osoby dwie doby (parzysta i nieparzysta), po osiem pór; przekazania: [kto, komu, miejsce, pora, rytm 0/1/2 = co dobę]
  function ulozZwyczaje(k, osoby, kraw, M) {
    const Pl = {}, prz = []; for (const o of osoby) Pl[o] = [Array(8).fill(''), Array(8).fill('')];
    for (const [a, b] of kraw) for (let pr = 0; pr < 400; pr++) {
      const r = zWag(k, [[2, 4], [0, 3], [1, 3]]), bl = rzut(k, 0, 6), m = wybierz(k, M); if ([a, b].some(o => Pl[o][0][bl] || Pl[o][1][bl]) || (pr < 300 && prz.some(x => x.m === m && (x.bl === bl || (x.a === a || x.b === b))))) continue;
      prz.push({ a, b, m, bl, r }); for (const p of [0, 1]) if (r === 2 || r === p) { Pl[a][p][bl] = m; Pl[b][p][bl] = m; } else { Pl[a][p][bl] = wybierz(k, M.filter(x => x !== m)); Pl[b][p][bl] = szansa(k, 0.5) ? m : wybierz(k, M.filter(x => x !== m)); } break;
    }
    for (const o of osoby) {
      const sen = wybierz(k, [[6, 7], [6, 7], [5, 6], [7, 0]]); let pop = '';
      for (let b = 0; b < 8; b++) {
        if (!Pl[o][0][b]) Pl[o][0][b] = sen.includes(b) ? '-' : pop && pop !== '-' && szansa(k, 0.35) ? pop : wybierz(k, M); pop = Pl[o][0][b];
        if (!Pl[o][1][b]) Pl[o][1][b] = szansa(k, 0.86) ? Pl[o][0][b] : wybierz(k, M);
      }
    }
    return { P: Pl, prz };
  }
  const gdzie = (e, o, d, b) => { const m = e.P[o][d % 2][b]; return m === '-' || e.splosz.some(s => s.o === o && s.m === m && d <= s.do) ? null : m; };
  const wpis = (e, w) => { const j = e.noty.find(x => x.o === w.o && x.d === w.d && x.b === w.b && x.m === w.m); if (j) { if (j.z === 'trop' && w.z !== 'trop') j.z = w.z; } else e.noty.push(w); };
  const furg = (e, m, b) => e.furg.some(f => f.m === m && f.b === b), meczy = (ag, b, f) => (f ? 0 : noc(b) && ag !== 'paco' ? T.obs.zmNoc : T.obs.zmDzien);
  const bylWczoraj = (e, ag, m) => e.wczoraj.some(x => x.ag === ag && x.m === m), ryzyko = (k, ag, m, f) => (f || ag === 'andres' || !bylWczoraj(k.g.e, ag, m) ? 0 : P(k, T.obs.rozpoznanie));
  function dyzury(k) {   // rozpiska na najbliższą dobę z czujnością i ryzykiem rozpoznania
    const e = k.g.e, W = []; for (const ag of sklad(k)) { let z = k.g.sekcja[ag].zm; for (const x of e.roz.filter(q => q.ag === ag).sort((a, b) => a.b - b.b)) { const f = furg(e, x.m, x.b); W.push({ ag, m: x.m, b: x.b, cz: f ? 99 : Math.round(ogr(95 + (ag === 'elena' ? 8 : 0) + k.g.sekcja[ag].dosw * 2 - z + wplyw(e, x.m, x.b), 12, 99)), ryz: ryzyko(k, ag, x.m, f) }); z += meczy(ag, x.b, f); } }
    return W;
  }
  const naDobe = (e, ag) => e.roz.filter(x => x.ag === ag).length;
  function postaw(k, ag, m, b) {
    const e = k.g.e; if (k.g.formy.length) return CZEKA; if (!trwa(k, ['obs', 'schemat'])) return zle('Teraz nie ma dyżurów.'); if (!sklad(k).includes(ag) || !e.M.includes(m) || !(b >= 0 && b < 8)) return zle('Nie ma takiego dyżuru.');
    const jest = e.roz.findIndex(x => x.ag === ag && x.m === m && x.b === b); if (jest >= 0) { e.roz.splice(jest, 1); if (e.zas && e.roz.filter(x => x.m === e.zas.m && x.b === e.zas.b).length < 2) e.zas = null; return dobrze('Dyżur zdjęty.', { zdjety: 1 }); }
    const zak = (e.zak[ag] || {})[m]; if (zak >= e.dzien) return zle(`${nazwa(ag)}: tam już znają tę twarz (do doby ${zak}).`);
    const inny = e.roz.find(x => x.ag === ag && x.b === b); if (!inny && naDobe(e, ag) >= T.obs.naDobe) return zle(`${nazwa(ag)} ma już ${T.obs.naDobe} dyżury.`); if (e.roz.filter(x => x.m === m && x.b === b).length >= 2) return zle('W jednym miejscu i porze zmieszczą się dwie osoby.');
    if (inny) { const st = { m: inny.m, b: inny.b }; inny.m = m; if (e.zas && e.zas.m === st.m && e.zas.b === st.b) e.zas = null; } else e.roz.push({ ag, m, b }); return dobrze('');
  }
  function zasadzka(k, m, b) {
    const e = k.g.e; if (!trwa(k, ['obs'])) return zle('Teraz nie ma zasadzek.'); if (e.zas && e.zas.m === m && e.zas.b === b) { e.zas = null; return dobrze('Zasadzka odwołana.'); }
    if (e.zasLeft < 1) return zle('Nie ma już zgody na zasadzki.'); if (e.roz.filter(x => x.m === m && x.b === b).length < 2) return zle('Zasadzka wymaga dwóch osób w tym samym miejscu i porze.'); e.zas = { m, b }; return dobrze('Zasadzka przygotowana.');
  }
  function kawa(k, ag) { const e = k.g.e; if (!trwa(k, ['obs', 'schemat'])) return CZEKA; if (e.kawa < 1) return zle('Termos jest pusty.'); if (!sklad(k).includes(ag) || k.g.sekcja[ag].zm < 1) return zle('Ta osoba jest wypoczęta.'); e.kawa--; k.g.sekcja[ag].zm = Math.max(0, k.g.sekcja[ag].zm - 30); return dobrze(`${nazwa(ag)}: zmęczenie −30.`); }
  function wozObs(k, m, b) { const e = k.g.e; if (!trwa(k, ['obs', 'schemat'])) return CZEKA; if (furg(e, m, b)) { e.furg = []; e.woz++; return dobrze('Furgonetka wraca do garażu.'); } if (e.woz < 1) return zle('Furgonetka jest w naprawie.'); if (!e.roz.some(x => x.m === m && x.b === b)) return zle('Najpierw postaw tam dyżur.'); e.woz--; e.furg.push({ m, b }); return dobrze('Furgonetka „Lody Świętej Rity” stoi na miejscu.'); }
  function zeszyt(k, m) {
    const e = k.g.e; if (!trwa(k, ['obs', 'schemat'])) return CZEKA; if (e.zeszyt < 1) return zle('Doña Pilar musi kupić nowy zeszyt.'); if (e.dzien < 2) return zle('Zeszyt opisuje poprzednią dobę, a tej jeszcze nie było.'); if (!e.M.includes(m)) return zle('Wybierz miejsce.');
    e.zeszyt--; const d = e.dzien - 1, l = []; for (let b = 0; b < 8; b++) { const tu = e.os.filter(o => gdzie(e, o, d, b) === m); tu.forEach(o => { wpis(e, { d, b, m, o, z: 'oko' }); l.push(`${PORY[b]} ${nazwa(o)}`); }); przekaz(k, d, b, m, tu); }
    prot(k, `Zeszyt Doñi Pilar, ${PELNE[m]}: ${l.join(', ') || 'nikogo'}.`); sprObs(k); return dobrze(l.length ? `Doña Pilar zapisała: ${l.join(', ')}.` : 'Doña Pilar zapisała tylko trzy koty.');
  }
  function przekaz(k, d, b, m, widac) {   // czy w tej porze widać przekazanie koperty; zapisuje je i zwraca
    const e = k.g.e, l = e.prz.filter(x => x.m === m && x.bl === b && (x.r === 2 || x.r === d % 2) && gdzie(e, x.a, d, b) === m && gdzie(e, x.b, d, b) === m && widac.includes(x.a) && widac.includes(x.b));
    for (const x of l) { const j = e.prze.find(y => y.a === x.a && y.b === x.b); if (j) { if (!j.dni.includes(d)) j.dni.push(d); } else e.prze.push({ a: x.a, b: x.b, m, bl: b, dni: [d] }); } return l.map(x => [x.a, x.b]);
  }
  function doba(k) {
    const e = k.g.e; if (k.g.formy.length) return CZEKA; if (!trwa(k, ['obs', 'schemat'])) return zle('Teraz nie ma dyżurów.');
    const D = dyzury(k), d = e.dzien, rap = []; let zlapany = null, pudlo = false; e.zbl = null;
    for (let b = 0; b < 8; b++) for (const m of e.M) {
      const ek = D.filter(x => x.m === m && x.b === b); if (!ek.length) continue; const tu = e.os.filter(o => gdzie(e, o, d, b) === m), wid = tu.filter(o => ek.map(x => szansa(k, x.cz / 100)).some(Boolean)), rosa = ek.some(x => x.ag === 'rosa');
      const kto = wid.map(o => { const dok = b < 7 ? gdzie(e, o, d, b + 1) : null, sk = rosa && b > 0 ? gdzie(e, o, d, b - 1) : null; wpis(e, { d, b, m, o, z: 'oko' }); if (dok) wpis(e, { d, b: b + 1, m: dok, o, z: 'trop' }); if (sk) wpis(e, { d, b: b - 1, m: sk, o, z: 'trop' }); return { o, dok, sk, ost: b === 7 }; });
      const prz = przekaz(k, d, b, m, wid), R = { b, m, ag: ek.map(x => x.ag), kto, prz, uw: [] };
      for (const p of prz) { const A = e.prze.find(y => y.a === p[0] && y.b === p[1]); if (ek.some(x => x.ag === 'kwame')) A.kwame = 1; }
      if (e.zas && e.zas.m === m && e.zas.b === b) { if (prz.length) { zlapany = prz[0][0]; R.uw.push(`Zatrzymanie: ${nazwa(zlapany)}, z kopertą w ręku.`); } else { pudlo = true; R.uw.push('Zasadzka wyskoczyła na pustą ulicę. Wszyscy już wiedzą.'); tu.forEach(o => e.splosz.push({ o, m, do: d + 2 })); } }
      for (const x of ek) if (x.ryz && szansa(k, x.ryz / 100)) { (e.zak[x.ag] = e.zak[x.ag] || {})[m] = d + 2; tu.forEach(o => e.splosz.push({ o, m, do: d + 1 })); R.uw.push(`${nazwa(x.ag)}: ktoś pomachał. Dwie doby bez tego miejsca.`); }
      rap.push(R);
    }
    if (e.typ === 'schemat') tasma(k, d, rap);
    for (const ag of sklad(k)) { const S = k.g.sekcja[ag], moje = D.filter(x => x.ag === ag); moje.forEach(x => { S.zm += meczy(ag, x.b, furg(e, x.m, x.b)); }); S.zm = ogr(S.zm - T.obs.sen - (moje.length ? 0 : T.obs.senWolny), 0, 90); }
    e.wczoraj = e.roz.map(x => ({ ag: x.ag, m: x.m })); e.poprz = e.roz; e.roz = []; e.furg = []; if (e.zas) e.zasLeft--; e.zas = null; e.rap = { d, l: rap, tasma: e.nowaTasma || null }; e.nowaTasma = null; if (e.typ === 'obs') e.widac = null;
    if (zlapany) { e.zatrz = zlapany; k.g.fl.kurier = zlapany; prot(k, `Doba ${d}: ${nazwa(zlapany)} w rękach sekcji.`); } if (pudlo) prot(k, `Doba ${d}: zasadzka na pustej ulicy.`);
    e.dzien++; e.zd = szansa(k, 0.6) ? rzut(k, 0, ZDARZENIA.length - 1) : 13; for (const [m, dz] of Object.entries(e.nakazy || {})) if (dz === e.dzien) prot(k, `Nakaz na podsłuch: ${PELNE[m]}.`);
    sprObs(k); return dobrze('', { raport: e.rap });
  }
  function sprObs(k) {
    const e = k.g.e; if (k.wynik) return; if (e.typ === 'obs') {
      if (e.zatrz && e.prze.length >= e.cel) {
        for (const p of e.prze) dowod(k, `Koperta: ${nazwa(p.a)} i ${nazwa(p.b)}`, 'obraz', rzut(k, 0, 2), p.dni.length > 1 ? 4 : 3, 72); k.g.fl.zna = e.prze.map(p => [p.a, p.b]);
        const z = e.dzien - 1; KG.wygrana(k, z <= e.dni * 0.6 ? 3 : z <= e.dni * 0.8 ? 2 : 1, `${nazwa(e.zatrz)} niesie kopertę na komendę osobiście, bo nikt inny nie ma wolnych rąk. Zajęło to ${z} ${KG.odmiana(z, 'dobę', 'doby', 'dób')}.`);
      } else if (e.dzien > e.dni) KG.porazka(k, 'Ministerstwo zabrało listę obecności. Biurko zostawiło, bo nie zmieściło się w drzwiach.'); else if (!e.zatrz && e.zasLeft < 1) KG.porazka(k, 'Po ostatniej pustej zasadzce kurierzy chodzą środkiem ulicy i się kłaniają.');
    } else if (e.dzien > e.dni) KG.porazka(k, `Prokuratorka wyjechała na urlop. W schemacie potwierdzono ${e.potw.length} z 7 twarzy.`);
  }
  const poczatekObs = (k, typ, M, os, kraw, dni) => { const Z = ulozZwyczaje(k, os, kraw, M); return { typ, M, os, dzien: 1, dni, P: Z.P, prz: Z.prz, roz: [], zas: null, furg: [], noty: [], prze: [], zak: {}, splosz: [], wczoraj: [], poprz: [], rap: null, zd: 13, kawa: 2, zeszyt: 1, woz: 1 }; };
  const nowyUklad = (k, f, dobry) => { let x; for (let i = 0; i < 60; i++) { x = f(); if (dobry(x)) break; } return x; };
  function wieczorneWpisy(k, e, ile) { const l = []; for (const o of e.os) for (let b = 0; b < 8; b++) for (const d of [0, -1]) { const m = gdzie(e, o, d + 2, b); if (m) l.push({ d, b, m, o, z: 'oko' }); } for (const w of tasuj(k, l).slice(0, ile)) wpis(e, w); }   // doby 0 i −1: sprzed początku

  function start1(k) {
    const os = tasuj(k, Object.keys(PODEJRZANI)).slice(0, 4), M = ['port', 'targ', 'dworzec', 'kosciol', 'kawiarnia', 'krawiec'];
    const e = k.g.e = nowyUklad(k, () => poczatekObs(k, 'obs', M, os, [[os[0], os[3]], [os[1], os[3]], [os[2], os[3]]], P(k, T.obs.dni)), x => x.prz.length === 3 && x.prz.some(p => p.r === 2));
    e.zasLeft = P(k, T.obs.zasadzki); e.cel = P(k, T.obs.cel); for (const o of os) { const l = []; for (let b = 0; b < 8; b++) { const m = gdzie(e, o, 1, b); if (m) l.push({ d: -1, b, m, o, z: 'oko' }); } tasuj(k, l).slice(0, P(k, T.obs.start) + 1).forEach(w => wpis(e, w)); }
  }
  function start2(k) {
    const f = k.g.fl, znani = [...new Set((f.zna || []).flat())].filter(o => PODEJRZANI[o] && !(o === f.kurier && f.los !== 'wolny')), reszta = tasuj(k, Object.keys(PODEJRZANI).filter(o => !znani.includes(o) && o !== f.kurier)), os = tasuj(k, znani.concat(reszta).slice(0, 8)), rozw = {}; PSY.forEach((p, i) => { rozw[p] = os[i]; });
    const M = ['port', 'targ', 'dworzec', 'kosciol', 'kawiarnia', 'hotel', 'kasyno', 'pralnia'], kraw = Object.entries(NAD).map(([d, g]) => [rozw[d], rozw[g]]);
    const e = k.g.e = nowyUklad(k, () => poczatekObs(k, 'schemat', M, tasuj(k, os), kraw, P(k, T.schemat.dni)), x => x.prz.length === 6);
    Object.assign(e, { rozw, wpisane: {}, potw: [], proby: P(k, T.schemat.proby), oceny: [], tasmy: [], nakazy: {}, zapisy: [], woz: 2, kawa: 3, dop: 1 }); k.g.fl.nielSchemat = 0;
    for (const p of tasuj(k, PSY).slice(0, 2 + P(k, T.schemat.start))) { const l = []; for (let b = 0; b < 8; b++) { const m = gdzie(e, rozw[p], 1, b); if (m) l.push({ d: -1, b, m, p }); } if (l.length) e.zapisy.push(wybierz(k, l)); }   // tyle krawiec pamięta sam
    wieczorneWpisy(k, e, 4 + P(k, T.schemat.start) * 2 + (f.wpisy || 0)); for (const id of Object.keys(k.g.sekcja)) k.g.sekcja[id].zm = 0;
  }
  START[2] = start2;
  // Podsłuch: jedno miejsce na dobę; na taśmie są tylko pseudonimy
  function podsluch(k, m) {
    const e = k.g.e; if (!trwa(k, ['schemat'])) return CZEKA; if (e.tasmy.some(x => x.m === m)) { e.tasmy = e.tasmy.filter(x => x.m !== m); return dobrze('Magnetofon wraca do szafy.'); }
    if (!e.M.includes(m)) return zle('Wybierz miejsce.'); const leg = !MIEJSCA[m].nakaz || (e.nakazy[m] && e.nakazy[m] <= e.dzien); e.tasmy = [{ m, leg: leg ? 1 : 0 }]; return dobrze(leg ? 'Magnetofon ustawiony.' : 'Magnetofon ustawiony. Bez nakazu.', { leg });
  }
  function nakaz(k, m) { const e = k.g.e; if (!trwa(k, ['schemat'])) return CZEKA; if (!MIEJSCA[m].nakaz) return zle('Tu nakaz nie jest potrzebny.'); if (e.nakazy[m]) return zle('Wniosek już złożony.'); if (Object.values(e.nakazy).some(d => d > e.dzien)) return zle('Sędzia czyta jeden wniosek na dobę.'); e.nakazy[m] = e.dzien + 1; return dobrze(`Wniosek złożony. Nakaz będzie od doby ${e.dzien + 1}.`); }
  function tasma(k, d) {
    const e = k.g.e; if (!e.tasmy.length) return; const { m, leg } = e.tasmy[0], l = []; for (let b = 0; b < 8; b++) for (const p of PSY) if (gdzie(e, e.rozw[p], d, b) === m) { const x = e.prz.find(q => q.a === e.rozw[p] && q.m === m && q.bl === b && (q.r === 2 || q.r === d % 2) && gdzie(e, q.b, d, b) === m); l.push({ d, b, m, p, do: x ? NAD[p] : null, leg }); }
    const ile = P(k, T.schemat.wpisy) + (sklad(k).includes('ingrid') ? 2 : 0), w = tasuj(k, l).slice(0, ile).sort((a, b) => a.b - b.b); w.forEach(x => { if (!e.zapisy.some(y => y.p === x.p && y.b === x.b && y.m === x.m && y.d % 2 === x.d % 2 && y.d === x.d)) e.zapisy.push(x); });
    if (!leg) { k.g.fl.nielegalne = (k.g.fl.nielegalne || 0) + 1; } if (w.length && !k.g.dow.some(x => x.tasma === m)) dowod(k, `Taśma: ${MIEJSCA[m].n}`, 'tasma', rzut(k, 0, 2), leg ? 3 : 5, leg ? 80 : 60, leg ? { tasma: m } : { tasma: m, nieleg: 1 }); e.nowaTasma = { m, leg, l: w, razem: l.length }; e.tasmy = [];
  }
  function wpisz(k, p, o) { const e = k.g.e; if (!trwa(k, ['schemat'])) return CZEKA; if (e.potw.includes(p)) return zle('Ta twarz jest już potwierdzona.'); if (o && e.potw.some(q => e.wpisane[q] === o)) return zle('Ta osoba ma już potwierdzone miejsce.'); if (o) for (const q of PSY) if (e.wpisane[q] === o) delete e.wpisane[q]; if (o) e.wpisane[p] = o; else delete e.wpisane[p]; return dobrze(''); }
  function zanies(k) {
    const e = k.g.e; if (!trwa(k, ['schemat'])) return CZEKA; if (PSY.some(p => !e.wpisane[p])) return zle('Prokuratorka nie przyjmuje schematów z pustymi okienkami.'); if (e.zanies === e.dzien) return zle('Prokuratorka przyjmuje raz na dobę.');
    const ok = PSY.filter(p => e.wpisane[p] === e.rozw[p]); e.proby--; e.zanies = e.dzien; e.oceny.push({ d: e.dzien, w: Object.assign({}, e.wpisane), ile: ok.length }); if (KG.POZIOMY[k.poz].nr < 2) e.potw = ok; prot(k, `Schemat u prokuratorki: ${ok.length} z 7 twarzy się zgadza.`);
    if (ok.length === 7) {
      e.potw = ok; k.g.fl.twarze = Object.assign({}, e.rozw); k.g.fl.osk = e.rozw.kotwica; const pierw = e.oceny.length === 1; for (const [d, g] of Object.entries(NAD)) if (g !== 'liczydlo' || d === 'moneta') dowod(k, `Schemat: ${PSEUDO[d]} melduje: ${PSEUDO[g]}`, 'papier', g === 'proboszcz' ? 1 : g === 'liczydlo' ? 2 : 0, pierw ? 4 : 3, 78);
      const z = e.dzien; KG.wygrana(k, z <= e.dni * 0.65 && e.oceny.length < 3 ? 3 : z <= e.dni * 0.85 ? 2 : 1, `Siedem pseudonimów, siedem twarzy. ${nazwa(e.rozw.proboszcz)} okazuje się Proboszczem. W seminarium nikt o tej osobie nie słyszał.`);
    } else if (e.proby < 1) KG.porazka(k, 'Trzeci zły schemat trafił do kosza, a z kosza do karteli. Mają teraz własny egzemplarz, z poprawkami.');
    return dobrze(`${ok.length} z 7 twarzy się zgadza.`, { ile: ok.length });
  }

  // ---- Bot do rozdziałów 1–2: gra na podstawie samych notatek -------------------------------------------------------------------------------------------
  const wiem = (e, o, d, b) => { const l = e.noty.filter(x => x.o === o && x.b === b), t = l.find(x => (x.d - d) % 2 === 0), i = l.find(x => (x.d - d) % 2 !== 0); return t ? { m: t.m, p: t.z === 'oko' ? 0.95 : 0.9, z: t.z } : i ? { m: i.m, p: 0.75, z: 'inna' } : null; };
  function rozpiszBota(k, ocena) {
    const e = k.g.e, cel = []; for (const m of e.M) for (let b = 0; b < 8; b++) cel.push([m, b, ocena(m, b) + los(k) * 0.3]); cel.sort((a, b) => b[2] - a[2]); const S = sklad(k);
    const chce = Object.fromEntries(S.map(a => [a, k.g.sekcja[a].zm > 35 ? 1 : k.g.sekcja[a].zm > 14 ? 2 : 3]));
    for (const [m, b, w] of cel) { if (w <= 0.35) break; if (e.roz.some(x => x.m === m && x.b === b)) continue; const l = S.filter(a => naDobe(e, a) < chce[a] && !e.roz.some(x => x.ag === a && x.b === b) && !((e.zak[a] || {})[m] >= e.dzien) && !(bylWczoraj(e, a, m) && a !== 'andres')).sort((a, c) => (noc(b) ? (c === 'paco') - (a === 'paco') : 0) || k.g.sekcja[a].zm - k.g.sekcja[c].zm); if (l.length) postaw(k, l[0], m, b); }
    for (const a of S) if (k.g.sekcja[a].zm > 38 && e.kawa) kawa(k, a);
  }
  const ileRazy = (e, m, b) => new Set(e.noty.filter(x => x.m === m && x.b === b && x.z === 'oko').map(x => x.d % 2)).size;
  function bot1(k) {
    const e = k.g.e; for (let i = 0; i < 30 && !k.wynik; i++) {
      const d = e.dzien, zost = e.dni - d, bylo = e.poprzB || (e.poprzB = []);
      const pewne = e.prze.map(p => ({ p, w: p.dni.some(x => (x - d) % 2 === 0) ? 0.95 : p.dni.length > 1 ? 0.9 : 0.45 })).filter(x => !e.splosz.some(s => s.do >= d && s.m === x.p.m)).sort((a, b) => b.w - a.w)[0];
      if (!e.zatrz && pewne && (pewne.w > 0.8 || zost < 1) && e.zasLeft) { const { m, bl } = pewne.p, l = sklad(k).filter(a => !((e.zak[a] || {})[m] >= d)).sort((a, b) => bylWczoraj(e, a, m) - bylWczoraj(e, b, m) || k.g.sekcja[a].zm - k.g.sekcja[b].zm); if (l.length > 1) { postaw(k, l[0], m, bl); postaw(k, l[1], m, bl); zasadzka(k, m, bl); } }
      if (d === 3 && e.zeszyt) { const sl = e.M.map(m => [m, e.noty.filter(x => x.m === m && x.z === 'trop').length + los(k)]).sort((a, b) => b[1] - a[1])[0][0]; zeszyt(k, sl); if (k.wynik) break; }
      rozpiszBota(k, (m, b) => { const kto = e.os.map(o => [o, wiem(e, o, d, b)]).filter(x => x[1] && x[1].m === m); let w = kto.reduce((a, [, x]) => a + (x.z === 'trop' ? 1.6 : x.z === 'inna' ? 1.1 : 0.25) * x.p, 0); if (kto.length > 1 && !e.prze.some(p => p.m === m && p.bl === b)) w += bylo.includes(`${m}${b}${d % 2}`) ? 0.1 : 2; if (e.prze.some(p => p.m === m && p.bl === b)) w = 0.1; return w + (bylo.includes(`${m}${b}${d % 2}`) ? -0.5 : 0.35); });
      e.roz.forEach(x => bylo.push(`${x.m}${x.b}${d % 2}`)); doba(k);
    }
  }
  // układy twarzy zgodne z notatkami: [ocena, { pseudonim: osoba }], najlepsze pierwsze
  function uklady(k) {
    const e = k.g.e, wid = {}; for (const n of e.noty) wid[`${n.o}${((n.d % 2) + 2) % 2}${n.b}`] = n.m; const oc = {};
    for (const p of PSY) for (const o of e.os) { let s = 0; for (const z of e.zapisy.filter(x => x.p === p)) { const m = wid[`${o}${((z.d % 2) + 2) % 2}${z.b}`]; if (m === undefined) { const ek = (e.bylysmy || []).includes(`${z.d}|${z.m}|${z.b}`); s -= ek ? 2.5 : 0; } else s += m === z.m ? 2 : -50; } oc[p + o] = s; }
    const nad = {}; for (const p of e.prze) nad[p.a] = p.b; const W = [], zajete = {}, x = {};
    const idz = (i, s) => { if (i === PSY.length) { W.push([s, Object.assign({}, x)]); return; } const p = PSY[i]; for (const o of e.os) { if (zajete[o] || (e.potw.includes(p) && e.wpisane[p] !== o)) continue; const z = oc[p + o]; if (z < -20) continue; const g = NAD[p]; if (nad[o] && (!g || x[g] !== nad[o])) continue; zajete[o] = 1; x[p] = o; idz(i + 1, s + z + (g && nad[o] ? 1 : 0)); zajete[o] = 0; } delete x[p]; };
    idz(0, 0); return W.filter(([, w]) => e.oceny.every(q => PSY.filter(p => q.w[p] === w[p]).length === q.ile)).sort((a, b) => b[0] - a[0]);
  }
  function bot2(k) {
    const e = k.g.e; for (let i = 0; i < 30 && !k.wynik; i++) {
      const d = e.dzien, U = uklady(k), top = U[0] ? U[0][0] : 0, bl = U.filter(u => u[0] >= top - 1.5), ost = d === e.dni;
      if (U.length && (bl.length === 1 || (ost) || (bl.length <= 3 && e.proby > 1 && d >= e.dni - 2))) { const w = bl[Math.floor(los(k) * bl.length)][1]; for (const p of PSY) if (!e.potw.includes(p)) wpisz(k, p, null); for (const p of PSY) if (!e.potw.includes(p)) wpisz(k, p, w[p]); zanies(k); if (k.wynik) break; }
      const kand = {}; for (const p of PSY) kand[p] = new Set(bl.slice(0, 400).map(u => u[1][p])); const nie = PSY.filter(p => kand[p].size !== 1);
      // taśma: miejsce, o którym wiadomo najmniej; nakaz na zapas, bez łamania prawa
      const sl = e.M.filter(m => !MIEJSCA[m].nakaz || (e.nakazy[m] && e.nakazy[m] <= d)).map(m => [m, los(k) * 1.5 - (e.bylT || []).filter(x => x === m).length * 1.4 + e.noty.filter(x => x.m === m).length * 0.12]).sort((a, b) => b[1] - a[1]); const T1 = sl[0][0]; podsluch(k, T1); (e.bylT = e.bylT || []).push(T1);
      const bezN = e.M.filter(m => MIEJSCA[m].nakaz && !e.nakazy[m]); if (bezN.length) nakaz(k, wybierz(k, bezN));
      if (d > 2 && e.zeszyt) { const naj = e.M.map(m => [m, e.zapisy.filter(z => z.m === m && z.d === d - 1).length * 2 - e.noty.filter(z => z.m === m && z.d === d - 1 && z.z === 'oko').length]).sort((a, b) => b[1] - a[1])[0]; zeszyt(k, naj[0]); }
      rozpiszBota(k, (m, b) => { let w = m === T1 ? 0.9 : 0.1; const zn = e.os.map(o => [o, wiem(e, o, d, b)]).filter(x => x[1] && x[1].m === m); w += zn.reduce((a, [, x]) => a + (x.z === 'trop' ? 0.8 : x.z === 'inna' ? 0.5 : -0.1), 0); if (zn.length > 1 && !e.prze.some(p => p.m === m && p.bl === b)) w += 1; for (const z of e.zapisy) if (z.m === m && z.b === b && (z.d - d) % 2 === 0 && nie.includes(z.p) && !(e.bylysmy || []).includes(`${d % 2}/${m}|${b}`)) w += 1.8; return w; });
      const dz = dyzury(k); e.bylysmy = (e.bylysmy || []).concat(dz.filter(x => x.cz > 70).flatMap(x => [`${d}|${x.m}|${x.b}`, `${d % 2}/${x.m}|${x.b}`])); doba(k);
    }
  }

  // ==== Rozdziały 3 i 7: proces ==========================================================================================================================================
  // [zawód, uwaga z sali, co przekonuje, czy łatwo o łzy, 1 = z uwagi da się zgadnąć, co przekonuje]
  const ZAWODY = [
    ['fotografka ślubna', '„Widzę więcej, niż ludzie chcą pokazać”', 'obraz', 1, 1, 1], ['optyk', '„Najpierw popatrzmy”', 'obraz', 0, 1], ['kinooperator', '„Film bez obrazu to radio”', 'obraz', 0, 1], ['sędzia piłkarski', '„Uwierzę, jak zobaczę powtórkę”', 'obraz', 0, 1], ['malarka szyldów', 'Rysuje w notesie. Chyba sędziego', 'obraz', 0, 0, 1], ['kierowca autobusu', 'Przyszedł punktualnie, co do sekundy', 'obraz', 0, 0], ['ogrodniczka', 'Ma ziemię pod paznokciami i czas', 'obraz', 1, 0, 1],
    ['księgowa', '„Kwit albo nie było”', 'papier', 0, 1, 1], ['bibliotekarz', '„Proszę o źródło”', 'papier', 0, 1], ['urzędniczka pocztowa', '„Pieczątka jest czy jej nie ma?”', 'papier', 0, 1, 1], ['introligator', '„Papier pamięta dłużej niż ludzie”', 'papier', 0, 1], ['aptekarka', 'Czyta regulamin sali, drugi raz', 'papier', 0, 0, 1], ['właściciel kiosku', 'Zna wszystkie nagłówki z tygodnia', 'papier', 1, 0], ['nauczyciel geografii', 'Poprawił mapę na ścianie', 'papier', 0, 0],
    ['rybak', '„Człowiekowi patrzę w oczy, rybie w skrzela”', 'glos', 0, 1], ['fryzjerka', '„Mnie ludzie mówią wszystko”', 'glos', 1, 1, 1], ['babcia pięciorga wnuków', '„Kłamstwo poznam po oddechu”', 'glos', 1, 1, 1], ['barman', '„Kto przyszedł opowiedzieć, ten ma rację w połowie”', 'glos', 0, 1], ['pielęgniarka', 'Przyniosła termos i drugi, dla sąsiada', 'glos', 1, 0, 1], ['taksówkarz', 'Zdążył już opowiedzieć życie woźnemu', 'glos', 0, 0], ['zakonnica', 'Gra w karty na przerwach. Wygrywa', 'glos', 1, 0, 1],
    ['stroiciel fortepianów', '„Fałsz się słyszy”', 'tasma', 0, 1], ['telefonistka', '„Trzydzieści lat na linii, głosów nie mylę”', 'tasma', 0, 1, 1], ['radioamator', '„Wolę słuchać, niż patrzeć”', 'tasma', 0, 1], ['organista', '„Proszę ciszej, bo nie słyszę”', 'tasma', 1, 1], ['nauczycielka muzyki', 'Nuci. Zawsze w rytm zegara', 'tasma', 1, 0, 1], ['mechanik', 'Słucha silników pod oknem i kręci głową', 'tasma', 0, 0], ['dozorczyni', 'Wie, kto wraca po północy', 'tasma', 0, 0, 1]
  ];
  const IM = { m: ['Aurelio', 'Bento', 'Cyril', 'Demetrio', 'Emeka', 'Fabián', 'Gustav', 'Horacio', 'Ignacy', 'Jonás', 'Kofi', 'Lorenzo', 'Milan', 'Néstor', 'Omar', 'Pascual'], k: ['Adela', 'Berta', 'Carmela', 'Danuta', 'Eulalia', 'Flora', 'Greta', 'Hortensja', 'Inés', 'Jovana', 'Karin', 'Lucía', 'Mercedes', 'Nadia', 'Odette', 'Petra'] }, NAZW = ['Abad', 'Bosch', 'Correa', 'Dias', 'Escobedo', 'Farkas', 'Galván', 'Haas', 'Ibáñez', 'Jurado', 'Kovač', 'Lozano', 'Mbeki', 'Navarro', 'Okoro', 'Pardo', 'Quintana', 'Rossi', 'Serrano', 'Tamm', 'Urbina', 'Vidal', 'Weiss', 'Zamora'];
  const TECH = {
    biegly: { n: 'Opinia biegłej', op: 'jeden dowód na stole: pewność +25', koszt: 1, cel: 'dow', ile: 2 }, oczy: { n: 'Spojrzenie w oczy', op: 'wybrana osoba i jej sąsiedzi: +1', koszt: 1, cel: 'lawnik', ile: 2 }, os: { n: 'Oś czasu na tablicy', op: 'zarzut z dwoma rodzajami dowodów: podparcie +3', koszt: 1, cel: 'zar', ile: 2 },
    proba: { n: 'Próba zeznań', op: 'następne pytanie obrony przepada', koszt: 1, ile: 1 }, akta: { n: 'Sięgnij do akt', op: 'dobierz 2 karty', koszt: 0, ile: 2 }, przerwa: { n: 'Wniosek o przerwę', op: 'pierwszy ruch obrony przepada', koszt: 1, ile: 1 },
    prosto: { n: 'To samo, ale po ludzku', op: 'każdy, kto się waha (5 lub 6): +1', koszt: 1, ile: 2 }, wizja: { n: 'Wizja lokalna', op: 'usuwa alibi z zarzutu i daje podparcie +1', koszt: 1, cel: 'zar', ile: 1 }
  };
  const OBRONA = {
    podwaz: { n: 'Podważy dowód', op: 'uderza w najmniej pewny dowód na stole' }, pytanie: { n: 'Przepyta świadka', op: 'pytanie, na które trzeba zareagować' }, lzy: { n: 'Wprowadzi rodzinę', op: 'wrażliwi przysięgli −2' },
    wyklucz: { n: 'Wniosek o wykluczenie', op: 'dowód bez nakazu wypada, cała ława −1' }, alibi: { n: 'Przedstawi alibi', op: 'najmocniejszy zarzut: podparcie −4, póki stoi' }, zamet: { n: 'Zmieni temat', op: 'czworo najbardziej przekonanych −1' }
  };
  const ADWOKACI = { falcon: { n: 'Leandro Falcón', op: 'nosi lupę, także do obiadu', w: { podwaz: 5, pytanie: 2, lzy: 1, alibi: 2, zamet: 1 } }, ibarra: { n: 'Consuelo Ibarra', k: 1, op: 'pyta tak długo, aż świadek przyzna, że istnieje', w: { podwaz: 2, pytanie: 5, lzy: 1, alibi: 2, zamet: 1 } }, monti: { n: 'Aurelio Monti', op: 'śpiewał w operze, do dziś nie przestał', w: { podwaz: 2, pytanie: 2, lzy: 4, alibi: 1, zamet: 3 } } };
  const LZY = ['Matka oskarżonego wchodzi z tortem. Tort ma świeczki.', 'Na salę wchodzi wnuczka i macha. Nauczono ją tego wczoraj.', 'Oskarżony prosi o chwilę dla swojego chorego kanarka.', 'Ksiądz zaświadcza, że oskarżony kiedyś dał na dach.', 'Trzy ciotki płaczą na trzy głosy. Akustyka jest dobra.', 'Adwokat czyta wiersz oskarżonego. Wiersz jest o kocie.'];
  const ZAMET = ['Adwokat przez czterdzieści minut mówi o historii portu.', 'Adwokat pyta, kto zapłacił za krzesła. Nikt nie wie. Szmer.', 'Obrona wnosi o otwarcie okna, potem o zamknięcie.', 'Adwokat pokazuje zdjęcie zupełnie innej sprawy. Jest ładne.', 'Obrona prosi o tłumacza języka, którego nikt tu nie używa.'];
  const ALIBI = ['Klub szachowy. Sam ze sobą.', 'Wizyta u dentysty, od 18 do 3 w nocy.', 'Próba chóru. Chór potwierdza jednym głosem.', 'Chrzest siostrzenicy. Trzeci w tym miesiącu.', 'Łowił ryby. Ryby nie zeznają.'];
  // powód sprzeciwu: s = sugeruje odpowiedź, d = każe zgadywać, n = nie na temat, o = obraża świadka, x = pytanie w porządku
  const POWODY = { s: 'Sugeruje odpowiedź', d: 'Każe zgadywać', n: 'Nie na temat', o: 'Obraża świadka', x: 'Bez sprzeciwu' };
  const PYTANIA = [
    ['s', 'Prawda, że było ciemno i świadek widział tylko kształt?'], ['s', 'To był po prostu kuzyn z obiadem, zgadza się?'], ['s', 'Świadek pamięta oczywiście, że koperta była pusta, prawda?'], ['s', 'Świadek stał za daleko, żeby cokolwiek widzieć, tak?'], ['s', 'Powiedzmy wprost: świadek pomylił go z kimś innym, prawda?'], ['s', 'Przecież mój klient tylko pytał o godzinę, czyż nie?'], ['s', 'Zgodzi się świadek, że to zdjęcie zrobiono innego dnia?'], ['s', 'I wtedy świadek zrozumiał, że to nieporozumienie, prawda?'], ['s', 'Nikt świadkowi nie groził, bo to były zwykłe życzenia świąteczne, tak?'], ['s', 'Skrzynie były lekkie i pachniały rybą, zgadza się?'],
    ['d', 'Jak świadek myśli, co mój klient czuł tamtego wieczoru?'], ['d', 'Co by się stało, gdyby wtedy padało?'], ['d', 'Kto, zdaniem świadka, mógł naprawdę wysłać tę kopertę?'], ['d', 'O czym rozmawiali, skoro świadek ich nie słyszał?'], ['d', 'Co powiedziałby na to inny świadek?'], ['d', 'Co mogło być w skrzyni, gdyby nie było w niej tego, co było?'], ['d', 'Jakie plany miał mój klient na następny rok?'], ['d', 'Czy pies oskarżonego wiedział, dokąd idą?'], ['d', 'Ile może zarabiać człowiek w takich butach?'], ['d', 'Co pomyślał kelner, kiedy to zobaczył?'],
    ['n', 'Ile razy w życiu świadek był w operze?'], ['n', 'Kto wygrał w niedzielę mecz?'], ['n', 'Jaki stopień miał świadek z rysunków w szkole?'], ['n', 'Ile kosztowały zasłony w domu świadka?'], ['n', 'Czy świadek lubi papugi?'], ['n', 'Na kogo świadek głosował w wyborach króla karnawału?'], ['n', 'Jak nazywa się kot świadka i dlaczego właśnie tak?'], ['n', 'Czy szwagier świadka oddał już pożyczoną drabinę?'], ['n', 'Jaką zupę podano wczoraj u świadka w domu?'], ['n', 'Czy świadek umie pływać na plecach?'],
    ['o', 'Świadek zawsze tak kłamie czy tylko w czwartki?'], ['o', 'Ile rozumu trzeba, żeby stać osiem godzin w bramie?'], ['o', 'Mam mówić wolniej, jak do dziecka?'], ['o', 'Długo świadek ćwiczył tę minę niewiniątka?'], ['o', 'Czy rodzina też się za świadka wstydzi?'], ['o', 'Kto świadka tak ubrał i czy już go zatrzymano?'], ['o', 'Świadek w ogóle umie odczytać godzinę z zegarka?'], ['o', 'Czy ktoś taki jak świadek miał kiedyś prawdziwą pracę?'], ['o', 'Z taką pamięcią świadek trafił dziś sam do sądu?'],
    ['x', 'O której godzinie świadek przyszedł na miejsce?'], ['x', 'Gdzie dokładnie stał świadek podczas obserwacji?'], ['x', 'Kto był ze świadkiem tego wieczoru?'], ['x', 'W co był ubrany człowiek z kopertą?'], ['x', 'Ile osób było wtedy w kawiarni?'], ['x', 'Skąd świadek wie, że była dwudziesta pierwsza?'], ['x', 'Jak długo trwało to spotkanie?'], ['x', 'Kiedy świadek spisał swoją notatkę?'], ['x', 'Czy świadek nosi okulary do patrzenia w dal?'], ['x', 'Czy świadek widział oskarżonego już wcześniej?'], ['x', 'Jakie było tam oświetlenie?'], ['x', 'Czy świadek rozmawiał z kimś o tej sprawie przed procesem?']
  ];
  const TONY = { fakty: { n: 'Fakty', op: 'kogo przekonują dokumenty i taśmy: +1' }, ludzie: { n: 'Ludzie', op: 'kogo przekonują zeznania, oraz wrażliwi: +1' }, zdjecia: { n: 'Zdjęcia', op: 'kogo przekonują zdjęcia: +2' }, odwaga: { n: 'Odwaga', op: 'kto się waha (5 lub 6): +1, kto ma 3 lub mniej: −1' } };
  const ZASTEPCZE = [['Kwit celny: „gwoździe, 4 tony”', 'papier', 0], ['Skrzynie pod plandeką', 'obraz', 0], ['Strażnik z nabrzeża', 'glos', 0], ['Rozmowa o wadze gwoździ', 'tasma', 0], ['Wybita szyba piekarza', 'obraz', 1], ['Piekarz bez szyby', 'glos', 1], ['List z uprzejmą prośbą', 'papier', 1], ['Telefon o trzeciej w nocy', 'tasma', 1], ['Pralnia bez pralek', 'obraz', 2], ['Rachunek za 900 obrusów', 'papier', 2], ['Kasjerka z „Perły”', 'glos', 2], ['Liczenie na głos', 'tasma', 2], ['Zdjęcie z kolacji', 'obraz', 3], ['Kalendarz z inicjałami', 'papier', 3], ['Dawny kierowca', 'glos', 3], ['„Proszę to załatwić”', 'tasma', 3]];
  const SZEFA = { quiroga: [['Księga ofiar na dach kościoła', 'papier', 2], ['Quiroga przy kasie portu', 'obraz', 0], ['Organista z chóru', 'glos', 3], ['Spowiedź przez telefon', 'tasma', 1], ['Testament z trzema podpisami', 'papier', 3], ['Pierścień na zdjęciu', 'obraz', 1]], montes: [['Jedna księgowość, pięć podpisów', 'papier', 2], ['Montes i statek bez nazwy', 'obraz', 0], ['Szósty brat', 'glos', 3], ['Kłótnia przy obiedzie', 'tasma', 3], ['Faktury na 4000 luster', 'papier', 0], ['Pięć krzeseł, jeden pistolet', 'obraz', 1]], halcones: [['Zlecenie na serwetce', 'papier', 3], ['Motocykle przed piekarnią', 'obraz', 1], ['Mechanik od numerów', 'glos', 0], ['Falk nagrywa sam siebie', 'tasma', 3], ['Składki „na bezpieczeństwo”', 'papier', 1], ['Falk liczy w garażu', 'obraz', 2]] };
  const WINA = 7;

  function nowyPrzysiegly(k, z, st) { const kob = z[5] ? 'k' : 'm'; return { im: `${wybierz(k, IM[kob])} ${wybierz(k, NAZW)}`, k: z[5] ? 1 : 0, zaw: z[0], uw: z[1], lubi: z[2], serce: z[3], wsk: z[4], p: ogr(Math.round(1.6 + st + los(k) * 3.6), 0, 6), zn: 0, zi: rzut(k, 1, 9999) }; }
  const sasiedzi = i => [i % 6 > 0 ? i - 1 : -1, i % 6 < 5 ? i + 1 : -1, (i + 6) % 12].filter(x => x >= 0);
  const kosztD = c => (c.typ ? TECH[c.typ].koszt : c.sila >= 4 ? 2 : 1), glosy = e => e.lawa.filter(j => j.p >= WINA).length;
  const podparcie = (e, z) => { const l = e.stol.filter(c => c.zar === z), r = new Set(l.map(c => c.rodz)).size; return Math.max(0, l.reduce((a, c) => a + c.sila, 0) + Math.max(0, r - 1) * 2 + (e.dod[z] || 0) - (e.alibi && e.alibi.z === z ? 4 : 0)); };
  const udowodnione = e => e.zar.filter(z => podparcie(e, z) >= e.prog);
  const dod = (j, x) => { if (j.nacisk && x > 0) return 0; const s = j.p; j.p = ogr(j.p + x, 0, 10); return j.p - s; };
  // podgląd: jak zareaguje ława; null = o tej osobie nic nie wiemy
  const reak = (j, c) => (j.lubi === c.rodz ? (c.sila >= 4 ? 2 : 1) : 0) + (j.serce && c.rodz === 'glos' ? 1 : 0);
  const reakcja = (k, c) => k.g.e.lawa.map(j => (c.typ ? null : j.zn ? reak(j, c) : null));

  function startSad(k) {
    const f = k.g.fl, duzy = k.nr === 7, X = duzy ? T.proces : T.sad, zar = duzy ? [0, 1, 2, 3] : [0, 1, 2]; let karty = k.g.dow.slice();
    if (duzy) { const szef = f.szef || 'quiroga', pkt = f.rodz ? f.rodz[szef] : 5, L = tasuj(k, SZEFA[szef]); L.slice(0, ogr(Math.floor(pkt / 1.7), 2, 6)).forEach((d, i) => karty.push({ id: 's' + i, n: d[0], rodz: d[1], zar: d[2], sila: pkt >= 8 ? 5 : pkt >= 5 ? 4 : 3, pewn: 80 })); }
    const Z = tasuj(k, ZASTEPCZE.filter(z => zar.includes(z[2]))); let n = 0;
    for (const z of zar) while (karty.filter(c => c.zar === z).length < 3 || new Set(karty.filter(c => c.zar === z).map(c => c.rodz)).size < 2) { const i = Z.findIndex(q => q[2] === z && !karty.some(c => c.n === q[0])); if (i < 0) break; const [q] = Z.splice(i, 1); karty.push({ id: 'z' + ++n, n: q[0], rodz: q[1], zar: z, sila: rzut(k, 2, 3), pewn: rzut(k, 55, 75) }); }
    while (karty.length < (duzy ? 16 : 13) && Z.length) { const q = Z.pop(); karty.push({ id: 'z' + ++n, n: q[0], rodz: q[1], zar: q[2], sila: rzut(k, 2, 3), pewn: rzut(k, 55, 75) }); }
    karty = JSON.parse(JSON.stringify(karty)); karty.forEach(c => { c.pewn = Math.max(20, c.pewn - P(k, T.sad.lupa) - (duzy ? 8 : 0)); }); const zaw = tasuj(k, ZAWODY).slice(0, 18), st = P(k, X.start);
    const adw = duzy ? tasuj(k, Object.keys(ADWOKACI).filter(a => a !== f.adwokat))[0] : wybierz(k, Object.keys(ADWOKACI)); if (!duzy) f.adwokat = adw;
    const e = k.g.e = { typ: 'sad', duzy: duzy ? 1 : 0, faza: 'teczka', dzien: 1, karty, wybrane: [], ileKart: duzy ? 12 : 9, zar, prog: X.prog, potrzeba: P(k, X.glosy), adw, osk: duzy ? RODZINY[f.szef || 'quiroga'].szef : nazwa(f.osk || 'octavio'), oskId: duzy ? f.szef || 'quiroga' : f.osk || 'octavio',
      kand: zaw.map(z => nowyPrzysiegly(k, z, st)), pyt: P(k, T.sad.pytania), skr: P(k, T.sad.skreslenia), lawa: [], rezerwa: [], runda: 1, rund: duzy ? X.dni * X.posiedzen : X.rundy, kwLim: X.kwadranse, kw: X.kwadranse, kara: 0, reka: [], talia: [], odrz: [], stol: [], dod: {}, alibi: null, zamiary: [], oslona: 0, przerwa: 0, pytanie: null, zdarz: [], ugoda: 0, bylyP: [], wyszly: [] };
    if (duzy) { e.zb = Array.from({ length: 8 }, (_, b) => (b > 5 && szansa(k, 0.6) ? 'hotel' : wybierz(k, ['port', 'targ', 'kosciol', 'kawiarnia', 'hotel', 'kasyno', 'ratusz', 'pralnia']))); ulozPrzesluchanie(k, e); }
  }
  START[3] = startSad; START[7] = startSad;
  // Teczka i wybór ławy
  function doTeczki(k, id) { const e = k.g.e; if (!trwa(k, ['sad']) || e.faza !== 'teczka') return zle('Teczka jest już zamknięta.'); const i = e.wybrane.indexOf(id); if (i >= 0) { e.wybrane.splice(i, 1); return dobrze(''); } if (!e.karty.some(c => c.id === id)) return zle('Nie ma takiego dowodu.'); if (e.wybrane.length >= e.ileKart) return zle(`W teczce mieści się ${e.ileKart} dowodów.`); e.wybrane.push(id); return dobrze(''); }
  function zamknijTeczke(k) {
    const e = k.g.e; if (!trwa(k, ['sad']) || e.faza !== 'teczka') return zle('Teczka jest już zamknięta.'); if (e.wybrane.length < 6) return zle('Do teczki trzeba włożyć co najmniej 6 dowodów.');
    if (e.karty.some(c => c.nieleg && e.wybrane.includes(c.id))) k.g.fl.nielegWSadzie = (k.g.fl.nielegWSadzie || 0) + e.karty.filter(c => c.nieleg && e.wybrane.includes(c.id)).length;
    if (!e.duzy) { e.faza = 'lawa'; return dobrze('Teczka zamknięta. Osiemnaście osób czeka na korytarzu.'); }
    e.kand.forEach((j, i) => { if (i % 2 === 0) j.zn = 1; }); e.lawa = e.kand.slice(0, 12); e.rezerwa = e.kand.slice(12, 15); e.kand = []; rozdaj(k); return dobrze('Ława wylosowana. Nikt nie patrzy na oskarżonego.');
  }
  function zapytaj(k, i) { const e = k.g.e, j = e.kand[i]; if (!trwa(k, ['sad']) || e.faza !== 'lawa' || !j) return zle('To nie ta chwila.'); if (j.zn) return zle('Ta osoba już odpowiedziała.'); if (e.pyt < 1) return zle('Sędzia nie pozwala na więcej pytań.'); e.pyt--; j.zn = 1; return dobrze(`${j.im}: przekonuje ${RODZ[j.lubi].toLowerCase()}, na start ${j.p} z 10.`); }
  function skresl(k, i) { const e = k.g.e, j = e.kand[i]; if (!trwa(k, ['sad']) || e.faza !== 'lawa' || !j) return zle('To nie ta chwila.'); if (j.skr) { j.skr = 0; e.skr++; return dobrze(''); } if (e.skr < 1) return zle('Nie ma już skreśleń.'); j.skr = 1; e.skr--; return dobrze(''); }
  function zaprzysiegnij(k) {
    const e = k.g.e; if (!trwa(k, ['sad']) || e.faza !== 'lawa') return zle('To nie ta chwila.'); const l = e.kand.filter(j => !j.skr), po = l.slice().sort((a, b) => b.p + b.zi / 99999 - a.p - a.zi / 99999).slice(0, 2); e.obrSkr = po.map(j => j.im);
    e.lawa = l.filter(j => !po.includes(j)).slice(0, 12); e.kand = []; rozdaj(k); return dobrze(`Obrona skreśliła: ${e.obrSkr.join(' i ')}. Dwanaście osób przysięga, jedna szeptem.`);
  }
  function rozdaj(k) { const e = k.g.e, t = e.wybrane.map(id => e.karty.find(c => c.id === id)); for (const [id, X] of Object.entries(TECH)) for (let i = 0; i < X.ile; i++) t.push({ id: id + i, typ: id }); e.talia = tasuj(k, t); e.faza = 'sala'; posiedzenie(k); }
  const dobierz = (k, n) => { const e = k.g.e; for (let i = 0; i < n; i++) { if (!e.talia.length) { if (!e.odrz.length) return; e.talia = tasuj(k, e.odrz); e.odrz = []; } e.reka.push(e.talia.pop()); } };
  function posiedzenie(k) {
    const e = k.g.e; e.odrz.push(...e.reka); e.reka = []; dobierz(k, 5); if (!e.reka.some(c => !c.typ)) { const i = e.talia.findIndex(c => !c.typ); if (i >= 0) { const c = e.talia.splice(i, 1)[0]; e.talia.unshift(e.reka.pop()); e.reka.push(c); } }
    e.kw = Math.max(1, e.kwLim + (e.wyspany || 0) - e.kara); e.kara = 0; e.wyspany = 0; const W = Object.entries(ADWOKACI[e.adw].w).filter(([t]) => t !== 'alibi' || !e.alibi), ile = 1 + (szansa(k, P(k, e.duzy ? T.proces.obrona : T.sad.obrona)) ? 1 : 0); e.zamiary = [];
    for (let i = 0; i < ile; i++) e.zamiary.push(zWag(k, W.concat(e.stol.some(c => c.nieleg) ? [['wyklucz', 7]] : []).filter(([t]) => !e.zamiary.includes(t) && !(t === 'podwaz' && e.runda === 1))));
    e.ugoda = e.runda >= 5 && glosy(e) >= Math.ceil(e.potrzeba / 2) ? 1 : 0;
  }
  const najslabszy = e => e.stol.slice().sort((a, b) => a.pewn - b.pewn)[0] || null;
  function zagraj(k, nr, cel) {
    const e = k.g.e, c = e.reka[nr]; if (!trwa(k, ['sad']) || e.faza !== 'sala') return zle('Głos ma teraz kto inny.'); if (!c) return zle('Nie ma takiej karty.'); const ko = kosztD(c); if (ko > e.kw) return zle(`Potrzeba ${ko} ${KG.odmiana(ko, 'kwadransa', 'kwadransów', 'kwadransów')}, zostało: ${e.kw}.`);
    const zm = Array(12).fill(0), X = c.typ && TECH[c.typ]; let t = '';
    if (!X) { e.stol.push(c); e.lawa.forEach((j, i) => { zm[i] = dod(j, reak(j, c)); if (j.lubi === c.rodz) j.zn = 1; }); if (e.alibi && e.alibi.z === c.zar && (c.rodz === 'obraz' || c.rodz === 'tasma')) { e.alibi = null; t = 'Alibi upada: '; } t += `${c.n}. ${ZARZUTY[c.zar]}: ${podparcie(e, c.zar)} z ${e.prog}.`; }
    else {
      if (X.cel === 'dow') { const d = e.stol.find(x => x.id === cel); if (!d) return zle('Wskaż dowód na stole.'); if (d.pewn >= 95) return zle('Ten dowód jest już pewny.'); d.pewn = Math.min(95, d.pewn + 25); t = `${d.n}: pewność ${d.pewn}%.`; }
      else if (X.cel === 'lawnik') { if (!e.lawa[cel]) return zle('Wskaż osobę w ławie.'); [cel, ...sasiedzi(cel)].forEach(i => { zm[i] = dod(e.lawa[i], 1); }); t = `${e.lawa[cel].im} poprawia się na krześle.`; }
      else if (X.cel === 'zar') { if (!e.zar.includes(cel)) return zle('Wskaż zarzut.'); if (c.typ === 'os') { if (new Set(e.stol.filter(x => x.zar === cel).map(x => x.rodz)).size < 2) return zle('Ten zarzut nie ma jeszcze dwóch rodzajów dowodów.'); e.dod[cel] = (e.dod[cel] || 0) + 3; } else { if (e.alibi && e.alibi.z === cel) e.alibi = null; e.dod[cel] = (e.dod[cel] || 0) + 1; } t = `${ZARZUTY[cel]}: ${podparcie(e, cel)} z ${e.prog}.`; }
      else if (c.typ === 'proba') { e.oslona = 1; t = 'Świadek wie już, że wolno powiedzieć „nie wiem”.'; } else if (c.typ === 'przerwa') { e.przerwa = 1; t = 'Sędzia zarządza przerwę. W samą porę.'; }
      else if (c.typ === 'prosto') { e.lawa.forEach((j, i) => { if (j.p === 5 || j.p === 6) zm[i] = dod(j, 1); }); t = 'Trzy zdania bez paragrafów. Kilka osób kiwa głową.'; }
    }
    e.kw -= ko; e.reka.splice(nr, 1); if (X && c.typ === 'akta') { dobierz(k, 2); t = 'Dwie teczki więcej na stole.'; } return dobrze(t, { zmiany: zm });
  }
  function ruchObrony(k, typ) {   // zwraca opis dla ekranu; „pytanie” zatrzymuje grę do odpowiedzi
    const e = k.g.e, zm = Array(12).fill(0), R = { typ, zmiany: zm, t: '' }; const rusz = (i, x) => { zm[i] += dod(e.lawa[i], x); };
    if (typ === 'podwaz') { const d = najslabszy(e); if (!d) R.t = 'Nie ma czego podważać. Adwokat podważa krzesło.'; else if (szansa(k, d.pewn / 100)) { R.t = `${d.n}: dowód się broni.`; d.pewn = Math.min(95, d.pewn + 5); } else { e.stol = e.stol.filter(c => c !== d); e.wyszly.push(d.n); e.lawa.forEach((j, i) => { if (j.lubi === d.rodz) rusz(i, -2); else if (d.sila >= 4) rusz(i, -1); }); R.t = `${d.n}: dowód upada.`; R.zly = 1; } }
    else if (typ === 'wyklucz') { const d = e.stol.find(c => c.nieleg); if (!d) R.t = 'Wniosek nie ma już o czym mówić.'; else { e.stol = e.stol.filter(c => c !== d); e.wyszly.push(d.n); e.lawa.forEach((j, i) => rusz(i, -1)); R.t = `${d.n}: wykluczona, bo bez nakazu. Ława to słyszała.`; R.zly = 1; } }
    else if (typ === 'lzy') { e.lawa.forEach((j, i) => { if (j.serce) { rusz(i, -2); j.znS = 1; } }); R.t = wybierz(k, LZY); R.zly = 1; } else if (typ === 'zamet') { e.lawa.map((j, i) => [i, j.p]).sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([i]) => rusz(i, -1)); R.t = wybierz(k, ZAMET); R.zly = 1; }
    else if (typ === 'alibi') { const z = e.zar.slice().sort((a, b) => podparcie(e, b) - podparcie(e, a))[0]; e.alibi = { z, t: wybierz(k, ALIBI) }; R.t = `${ZARZUTY[z]}: ${e.alibi.t}`; R.zly = 1; }
    else if (typ === 'pytanie') { if (e.oslona) { e.oslona = 0; R.t = 'Świadek odpowiada: „Nie wiem”. Adwokat siada.'; } else { const l = PYTANIA.map((_, i) => i).filter(i => !e.bylyP.includes(i)), ty = wybierz(k, ['s', 'd', 'n', 'o', 'x', 'x']), m = l.filter(i => PYTANIA[i][0] === ty), nr = wybierz(k, m.length ? m : l), sw = e.stol.filter(c => c.rodz === 'glos').sort((a, b) => a.pewn - b.pewn)[0]; e.bylyP.push(nr); e.pytanie = { nr, sw: sw ? sw.id : null }; e.faza = 'pytanie'; R.t = 'Adwokat podchodzi do świadka.'; } }
    return R;
  }
  function oddajGlos(k) {
    const e = k.g.e; if (!trwa(k, ['sad']) || e.faza !== 'sala') return zle('Głos ma teraz kto inny.'); const l = []; if (e.przerwa) { e.zamiary.shift(); e.przerwa = 0; l.push({ typ: 'przerwa', zmiany: Array(12).fill(0), t: 'Po przerwie obrona nie znajduje swoich notatek.' }); }
    while (e.zamiary.length && e.faza === 'sala') l.push(ruchObrony(k, e.zamiary.shift())); if (e.faza === 'sala') nastepne(k); return dobrze('', { ruchy: l });
  }
  function odpowiedz(k, powod) {
    const e = k.g.e; if (!trwa(k, ['sad']) || e.faza !== 'pytanie') return zle('Nikt teraz o nic nie pyta.'); const [ty] = PYTANIA[e.pytanie.nr], sw = e.stol.find(c => c.id === e.pytanie.sw), zm = Array(12).fill(0), l = []; let t, dobra = ty === powod;
    const kilka = (n, x, f) => tasuj(k, e.lawa.map((j, i) => i).filter(i => !f || f(e.lawa[i]))).slice(0, n).forEach(i => { zm[i] += dod(e.lawa[i], x); });
    if (dobra && ty === 'x') { if (sw) sw.pewn = Math.min(95, sw.pewn + 10); kilka(3, 1, j => j.lubi === 'glos' || j.p >= 4); t = 'Świadek odpowiada spokojnie i na temat.'; } else if (dobra) { kilka(3, 1); t = `Sprzeciw przyjęty: ${POWODY[ty].toLowerCase()}. Pytanie skreślono z protokołu.`; }
    else if (powod === 'x') { if (sw) { sw.sila = Math.max(1, sw.sila - 1); sw.pewn = Math.max(10, sw.pewn - 15); } kilka(4, -1); t = `Świadek się gubi. Należało zgłosić: ${POWODY[ty].toLowerCase()}.`; } else { e.kara = 1; kilka(ty === 'x' ? 2 : 3, -1); t = ty === 'x' ? 'Sprzeciw oddalony. Pytanie było w porządku.' : `Sprzeciw oddalony. Należało zgłosić: ${POWODY[ty].toLowerCase()}.`; }
    e.sprzeciwy = (e.sprzeciwy || 0) + (dobra ? 1 : 0); e.pytanie = null; e.faza = 'sala'; while (e.zamiary.length && e.faza === 'sala') l.push(ruchObrony(k, e.zamiary.shift())); if (e.faza === 'sala') nastepne(k); return dobrze(t, { dobra, zmiany: zm, ruchy: l });
  }
  function nastepne(k) {
    const e = k.g.e; e.runda++; if (e.runda > e.rund) { e.faza = 'mowa'; return; }
    if (e.duzy && (e.runda - 1) % T.proces.posiedzen === 0) { e.faza = 'noc'; e.nocAkcje = P(k, [3, 2, 2, 2]); e.ochrona = 0; e.odrz.push(...e.reka); e.reka = []; return; } posiedzenie(k);
  }
  function ugoda(k) { const e = k.g.e; if (!trwa(k, ['sad']) || !e.ugoda || e.faza !== 'sala') return zle('Nikt nie proponuje ugody.'); k.g.fl[e.duzy ? 'wyrok7' : 'wyrok3'] = 'ugoda'; KG.wygrana(k, 1, `${e.osk} podpisuje ugodę piórem adwokata i chowa pióro do kieszeni. Wyrok jest, ale krótszy, niż mógł być.`); return dobrze('Ugoda podpisana.'); }
  function mowa(k, tony) {
    const e = k.g.e; if (!trwa(k, ['sad']) || e.faza !== 'mowa') return zle('Na mowę końcową jeszcze za wcześnie.'); if (!Array.isArray(tony) || new Set(tony).size !== 2 || tony.some(t => !TONY[t])) return zle('Wybierz dwa tony mowy.');
    const hist = [e.lawa.map(j => j.p)], nota = [], u = udowodnione(e); for (const t of tony) e.lawa.forEach(j => { if (t === 'fakty' && (j.lubi === 'papier' || j.lubi === 'tasma')) dod(j, 1); if (t === 'ludzie' && (j.lubi === 'glos' || j.serce)) dod(j, 1); if (t === 'zdjecia' && j.lubi === 'obraz') dod(j, 2); if (t === 'odwaga') dod(j, j.p === 5 || j.p === 6 ? 1 : j.p <= 3 ? -1 : 0); });
    hist.push(e.lawa.map(j => j.p)); nota.push('Mowa końcowa'); if (u.length) { e.lawa.forEach(j => dod(j, Math.ceil(u.length / 2))); hist.push(e.lawa.map(j => j.p)); nota.push(`Udowodnione zarzuty: ${u.length}`); }
    for (let r = 0; r < 3; r++) { const p = e.lawa.map(j => j.p); e.lawa.forEach((j, i) => { if (p[i] < 5 || p[i] > 7 || j.nacisk) return; const s = sasiedzi(i), w = s.filter(x => p[x] >= WINA).length; j.p = ogr(j.p + (w * 2 > s.length ? 1 : w * 2 < s.length ? -1 : 0), 0, 10); }); hist.push(e.lawa.map(j => j.p)); nota.push(`Narada, godzina ${r + 1}`); }
    const g = glosy(e), wina = g >= e.potrzeba; e.faza = 'koniec'; e.narada = { hist, nota, glosy: g, udow: u }; prot(k, `Głosów „winny”: ${g} z 12.`); const f = k.g.fl, tz = u.map(z => ZARZUTY[z].toLowerCase()).join(', ') || 'żaden zarzut w całości';
    if (wina) { f[e.duzy ? 'wyrok7' : 'wyrok3'] = 'wina'; KG.wygrana(k, g >= 12 || (g >= e.potrzeba + 2 && u.length >= e.zar.length - 1) ? 3 : g > e.potrzeba || u.length >= 2 ? 2 : 1, `Głosów „winny”: ${g} z 12. Udowodniono: ${tz}. ${e.osk} ${!e.duzy && osoba(e.oskId).k ? 'poprosiła' : 'poprosił'} o wodę i dostał wodę.`); }
    else KG.porazka(k, `Głosów „winny”: ${g} z 12, a potrzeba ${e.potrzeba}. ${e.osk} wychodzi głównym wejściem i wszystkim podaje rękę.`); return dobrze('', { narada: e.narada });
  }

  // Noc między dniami dużego procesu: naciski na ławę i dwie rzeczy, na które wystarczy sił
  const ZNAKI = ['patrzy w podłogę', 'przyszedł z ochroniarzem, którego nie zna', 'ma nowy zegarek', 'nie dopija wody', 'pyta woźnego o tylne wyjście', 'trzyma w ręku pocztówkę'], ZNAKI_K = ['patrzy w podłogę', 'przyszła z ochroniarzem, którego nie zna', 'ma nowy zegarek', 'nie dopija wody', 'pyta woźnego o tylne wyjście', 'trzyma w ręku pocztówkę'];
  const NOC = { ochrona: { n: 'Warta pod domami ławy', op: 'tej nocy nikt nie dotrze do przysięgłych' }, sprawdz: { n: 'Rozmowa z przysięgłym', op: 'jeśli jest pod naciskiem, wchodzi ktoś z rezerwy (5 z 10)', cel: 'lawnik' }, swiadek: { n: 'Próba ze świadkiem', op: 'jedno zeznanie z teczki: siła +1, pewność +25', cel: 'glos' }, ekspertyza: { n: 'Nocna ekspertyza', op: 'najlepszy dowód spoza teczki trafia do talii' }, sen: { n: 'Osiem godzin snu', op: 'jutro na pierwszym posiedzeniu +2 kwadranse' } };
  function nocna(k, id, cel) {
    const e = k.g.e; if (!trwa(k, ['sad']) || e.faza !== 'noc') return zle('To nie jest noc.'); if (!NOC[id]) return zle('Nie ma takiej możliwości.'); if (e.nocAkcje < 1) return zle('Na więcej nie ma już siły.'); let t;
    if (id === 'ochrona') { if (e.ochrona) return zle('Warta już stoi.'); e.ochrona = 1; t = 'Pod dwunastoma domami stoją dwa radiowozy i dziesięć rowerów.'; }
    else if (id === 'sprawdz') { const j = e.lawa[cel]; if (!j) return zle('Wskaż osobę w ławie.'); if (j.spr) return zle('Ta rozmowa już była.'); if (j.nacisk) { const n = e.rezerwa.shift() || nowyPrzysiegly(k, wybierz(k, ZAWODY), 0); n.p = 5; t = `${j.im} oddaje pocztówkę z pogróżką. Na krześle siada ${n.im}, ${n.zaw}.`; n.spr = 1; e.lawa[cel] = n; } else { j.spr = 1; j.znak = null; j.zn = 1; dod(j, 1); t = `${j.im}: wszystko w porządku, tylko krzesło jest twarde.`; } }
    else if (id === 'swiadek') { const c = [...e.talia, ...e.odrz, ...e.stol].find(x => x.id === cel && x.rodz === 'glos'); if (!c) return zle('Wskaż zeznanie.'); if (c.nocP) return zle('Ten świadek już ćwiczył.'); c.nocP = 1; c.sila = Math.min(6, c.sila + 1); c.pewn = Math.min(95, c.pewn + 25); t = `${c.n}: siła ${c.sila}, pewność ${c.pewn}%.`; }
    else if (id === 'ekspertyza') { const c = e.karty.filter(x => !e.wybrane.includes(x.id) && !x.nieleg).sort((a, b) => b.sila * b.pewn - a.sila * a.pewn)[0]; if (!c) return zle('W szafie nie ma już nic.'); e.wybrane.push(c.id); c.pewn = Math.min(95, c.pewn + 15); e.talia.push(c); t = `Do talii trafia: ${c.n}.`; } else { if (e.wyspany) return zle('Dwa razy zasnąć się nie da.'); e.wyspany = 2; t = 'Biurko jest krótkie, ale śpi się dobrze.'; }
    e.nocAkcje--; return dobrze(t);
  }
  function swit(k) {
    const e = k.g.e; if (!trwa(k, ['sad']) || e.faza !== 'noc') return zle('To nie jest noc.'); e.dzien++; let t = 'Noc minęła spokojnie.'; e.lawa.forEach(j => { if (!j.nacisk) j.znak = null; });
    const zn = j => wybierz(k, j.k ? ZNAKI_K : ZNAKI); if (!e.ochrona) { const l = tasuj(k, e.lawa.filter(j => !j.nacisk)).sort((a, b) => (b.p >= 5) - (a.p >= 5)).slice(0, P(k, T.proces.naciski)); l.forEach(j => { j.nacisk = 1; j.p = Math.min(j.p, 3); j.znak = zn(j); }); if (l.length) t = 'Rano kilka osób w ławie zachowuje się inaczej niż wczoraj.'; const f = tasuj(k, e.lawa.filter(j => !j.nacisk && !j.znak)).slice(0, 2); f.forEach(j => { j.znak = zn(j); }); } prot(k, t);
    if (e.dzien === 3) { e.faza = 'krzyz'; return dobrze(t); } e.faza = 'sala'; posiedzenie(k); return dobrze(t);
  }
  // Przesłuchanie szefa: osiem zdań o jednej dobie (14 marca 6:00 – 15 marca 6:00) i notatki, z których część dotyczy innych nocy
  function ulozPrzesluchanie(k, e) {
    const M = ['port', 'targ', 'kosciol', 'kawiarnia', 'hotel', 'kasyno', 'ratusz', 'pralnia'], klam = tasuj(k, [0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 3), inne = m => wybierz(k, M.filter(x => x !== m)), zr = tasuj(k, ['Paco Leal', 'Rosa Linares', 'Elena Soto', 'Kwame Boateng', 'Doña Pilar', 'portier z Miramar', 'Henryk Wrona', 'kelnerka z „Trzeciej Łyżki”', 'strażnik z nabrzeża', 'listonosz', 'Ingrid Solberg']);
    e.klam = klam; e.zdania = e.zb.map((m, b) => ({ b, m: klam.includes(b) ? inne(m) : m, st: 0 })); const N = []; const nota = (dob, b, m) => N.push({ zr: zr[N.length % zr.length], data: dob + (b >= 6 ? 1 : 0), b, m });
    klam.forEach(b => nota(14, b, e.zb[b])); const pr = tasuj(k, [0, 1, 2, 3, 4, 5, 6, 7].filter(b => !klam.includes(b))); nota(14, pr[0], e.zb[pr[0]]); nota(14, pr[1], e.zb[pr[1]]); nota(13, pr[2], inne(e.zdania[pr[2]].m)); nota(15, pr[3], inne(e.zdania[pr[3]].m)); nota(13, pr[4] > 5 ? pr[4] : wybierz(k, [6, 7]), inne('')); nota(szansa(k, 0.5) ? 13 : 15, klam[0], e.zdania[klam[0]].m);
    e.notatki = tasuj(k, N); e.krzyzProby = P(k, T.proces.proby); e.trafne = 0;
  }
  const dobaNotatki = n => n.data - (n.b >= 6 ? 1 : 0);
  function wytknij(k, b, n) {
    const e = k.g.e; if (!trwa(k, ['sad']) || e.faza !== 'krzyz') return zle('Szef teraz nie zeznaje.'); const z = e.zdania[b], w = e.notatki[n]; if (!z || !w) return zle('Wskaż zdanie i notatkę.'); if (z.st) return zle('To zdanie już omówiono.'); if (e.krzyzProby < 1) return zle('Sędzia patrzy na zegar.');
    e.krzyzProby--; const zm = Array(12).fill(0), traf = dobaNotatki(w) === 14 && w.b === b && w.m !== z.m; let t;
    if (traf) { z.st = 1; w.uz = 1; e.trafne++; e.dod[3] = (e.dod[3] || 0) + 3; tasuj(k, e.lawa.map((_, i) => i)).slice(0, 6).forEach(i => { zm[i] = dod(e.lawa[i], 1); }); t = `${PORY[b]}: nie ${PELNE[z.m]}, tylko ${PELNE[w.m]}. ${e.osk} prosi o powtórzenie pytania.`; }
    else { tasuj(k, e.lawa.map((_, i) => i)).slice(0, 4).forEach(i => { zm[i] = dod(e.lawa[i], -1); }); t = dobaNotatki(w) !== 14 ? 'Notatka dotyczy innej doby. Adwokat klaszcze, sam.' : w.b !== b ? 'Notatka dotyczy innej pory.' : 'Notatka mówi dokładnie to samo co oskarżony.'; } return dobrze(t, { traf, zmiany: zm });
  }
  function koniecKrzyz(k) { const e = k.g.e; if (!trwa(k, ['sad']) || e.faza !== 'krzyz') return zle('Szef teraz nie zeznaje.'); e.faza = 'sala'; posiedzenie(k); return dobrze(`Wytknięte kłamstwa: ${e.trafne}.`); }

  // ---- Bot procesu: czyta uwagi z sali, liczy podparcie, myli się przy części pytań -----------------------------------------------------------------
  function botSad(k) {
    const e = k.g.e, wie = j => (j.zn || j.wsk ? j.lubi : null), wart = c => c.sila * c.pewn / 100 + (c.nieleg ? -4 : 0); let straz = 0;
    if (e.faza === 'teczka') { const l = e.karty.slice().sort((a, b) => wart(b) - wart(a)); for (const z of e.zar) { const s = l.filter(c => c.zar === z), a = s[0], b = s.find(c => c.rodz !== a.rodz); [a, b].forEach(c => c && doTeczki(k, c.id)); } for (const c of l) if (e.wybrane.length < e.ileKart && !e.wybrane.includes(c.id) && !c.nieleg) doTeczki(k, c.id); zamknijTeczke(k); }
    if (e.faza === 'lawa') { e.kand.map((j, i) => [i, j.wsk]).sort((a, b) => a[1] - b[1]).forEach(([i]) => { if (e.pyt) zapytaj(k, i); }); e.kand.map((j, i) => [i, j.zn ? j.p : 3.3]).sort((a, b) => a[1] - b[1]).forEach(([i, p]) => { if (e.skr && p < 3) skresl(k, i); }); zaprzysiegnij(k); }
    while (!k.wynik && straz++ < 400) {
      if (e.faza === 'sala') {
        if (e.ugoda && e.runda === e.rund && glosy(e) + udowodnione(e).length * 1.5 < e.potrzeba - 2) { ugoda(k); break; }
        const oc = (c, i) => {   // [wartość na kwadrans, numer karty, cel]
          if (!c.typ) { const w = e.lawa.reduce((a, j) => { const r = wie(j) ? reak(j, c) : 0.4; return a + (j.p + r > 9 ? r * 0.3 : r); }, 0), po = podparcie(e, c.zar), nowe = po + c.sila + (e.stol.some(x => x.zar === c.zar) && !e.stol.some(x => x.zar === c.zar && x.rodz === c.rodz) ? 2 : 0) + (e.alibi && e.alibi.z === c.zar && (c.rodz === 'obraz' || c.rodz === 'tasma') ? 4 : 0); return [(w + (po < e.prog ? Math.min(nowe, e.prog) - po : 0) * 0.9 - (100 - c.pewn) / 25) / kosztD(c) + (nowe >= e.prog && po < e.prog ? 3 : 0), i]; }
          const zagr = e.zamiary.includes('podwaz') && najslabszy(e); switch (c.typ) {
            case 'akta': return [9, i]; case 'biegly': return zagr && zagr.pewn < 85 ? [zagr.sila * (100 - zagr.pewn) / 28, i, zagr.id] : [-1, i]; case 'proba': return [e.zamiary.includes('pytanie') ? 3.4 : 0.6, i]; case 'przerwa': return [e.runda > 2 ? { podwaz: zagr && zagr.pewn < 70 ? 5 : 1, lzy: 4.5, alibi: 3.5, wyklucz: 8, pytanie: 2, zamet: 3 }[e.zamiary[0]] || 0 : 0, i];
            case 'prosto': return [e.lawa.filter(j => (j.p === 5 || j.p === 6) && !j.znak).length * 1.15, i]; case 'oczy': { const w = e.lawa.map((_, x) => [x, sasiedzi(x).concat(x).filter(y => e.lawa[y].p >= 3 && e.lawa[y].p < 9 && !e.lawa[y].znak).length]).sort((a, b) => b[1] - a[1])[0]; return [w[1] * 0.85, i, w[0]]; }
            case 'os': case 'wizja': { const l = e.zar.filter(z => podparcie(e, z) < e.prog && (c.typ === 'wizja' || new Set(e.stol.filter(x => x.zar === z).map(x => x.rodz)).size > 1)).map(z => { const p = podparcie(e, z), d = c.typ === 'os' ? 3 : 1 + (e.alibi && e.alibi.z === z ? 4 : 0); return [z, Math.min(d, e.prog - p) + (p + d >= e.prog ? 5 : 0)]; }).sort((a, b) => b[1] - a[1])[0]; return l ? [l[1], i, l[0]] : [-1, i]; } default: return [0, i];
          } };
        const l = e.reka.map(oc).filter(x => kosztD(e.reka[x[1]]) <= e.kw && x[0] > 0.8).sort((a, b) => b[0] - a[0])[0]; if (l && zagraj(k, l[1], l[2]).ok) continue; oddajGlos(k);
      } else if (e.faza === 'pytanie') { const t = PYTANIA[e.pytanie.nr][0]; odpowiedz(k, szansa(k, 0.75) ? t : wybierz(k, Object.keys(POWODY))); }
      else if (e.faza === 'noc') { const pod = e.lawa.map((j, i) => [i, j.znak]).filter(x => x[1]); if (e.nocAkcje && !e.ochrona) nocna(k, 'ochrona'); for (const [i] of pod) if (e.nocAkcje) nocna(k, 'sprawdz', i); const g = [...e.talia, ...e.odrz].filter(c => c.rodz === 'glos' && !c.nocP)[0]; if (e.nocAkcje && g) nocna(k, 'swiadek', g.id); if (e.nocAkcje) nocna(k, 'sen'); swit(k); }
      else if (e.faza === 'krzyz') { const l = []; e.notatki.forEach((n, i) => { if (dobaNotatki(n) === 14 && e.zdania[n.b].m !== n.m) l.push([n.b, i]); }); for (const [b, i] of l) if (e.krzyzProby) { if (szansa(k, 0.85)) wytknij(k, b, i); else { wytknij(k, b, (i + 1) % e.notatki.length); if (e.krzyzProby) wytknij(k, b, i); } } koniecKrzyz(k); }
      else if (e.faza === 'mowa') { const s = { fakty: 0, ludzie: 0, zdjecia: 0, odwaga: 0 }; e.lawa.forEach(j => { const w = j.p >= 4 && j.p <= 6 ? 1 : 0.2; if (wie(j) === 'papier' || wie(j) === 'tasma') s.fakty += w; if (wie(j) === 'glos' || j.znS) s.ludzie += w; if (wie(j) === 'obraz') s.zdjecia += w * 1.6; if (j.p === 5 || j.p === 6) s.odwaga += 0.9; }); mowa(k, Object.keys(s).sort((a, b) => s[b] - s[a]).slice(0, 2)); }
    }
  }

  // ==== Rozdział 4: droga krawca ==========================================================================================================================================
  const WSIE = ['Las Palomas', 'Santa Eufemia', 'Dos Pozos', 'El Faro', 'Cabo Seco', 'Río Manso', 'Molino Viejo', 'Tres Cruces', 'San Telmo', 'Paso del Cuervo', 'Valle Hondo', 'La Colmena', 'Monte Calvo', 'Hacienda Ruiz', 'Puente Roto', 'Laguna Verde', 'Campo Largo', 'El Mirador', 'Agua Fría', 'Las Norias', 'Piedra Alta', 'Siete Hornos', 'La Siesta', 'Casa Quemada'];
  const DROGI = { droga: { n: 'Samochód', sp: -5 }, szlak: { n: 'Szlak', sp: -10 }, rzeka: { n: 'Łódź', sp: -3 } };
  const OPOWIESCI = ['„Kotwica zamawia kieszeń na kopertę. Zawsze o centymetr za małą”.', '„Marynarkę Proboszcza przerabiałem cztery razy. Trzy razy po pogrzebie”.', '„Kto zapłacił za garnitur sędziego? Mam rachunek. Mam wszystkie”.', '„Liczydło nosi dwie podszewki. Między nimi jest zeszyt”.', '„Szyłem też mundur. Dla kogoś z waszej piwnicy. Nie pytali o rozmiar, znali go”.'];
  const PRZYGODY = [['Krawiec poprawia ci kołnierz, w biegu.', 4, 0], ['Na stacji kawa z dwóch łyżek fusów.', 3, 0], ['Koza na drodze. Koza ma czas.', -4, 0], ['Radio gra tango z młodości krawca.', 5, 0], ['Przebita opona. Zapasowa też.', -3, -1], ['Chłopiec sprzedaje mango i kanister. Bierzemy oba.', 2, 1], ['Krawiec pyta, czy testament musi być na maszynie.', -5, 0], ['Zakonnice machają. Krawiec odmachuje, szyje im habity.', 5, 0], ['Ktoś zostawił na masce pocztówkę: „Szerokiej drogi. S.”', -7, 0], ['Deszcz zmywa ślady i pół drogi.', -2, 0], ['Krawiec ceruje siedzenie. Bez pytania.', 4, 0], ['Pies biegnie za samochodem dwa kilometry i rezygnuje.', 2, 0]];
  const sas4 = (e, a) => e.K.filter(x => x[0] === a || x[1] === a).map(x => [x[0] === a ? x[1] : x[0], x[2]]);
  function odl4(e, z) { const D = Array(e.W.length).fill(99), q = [z]; D[z] = 0; while (q.length) { const a = q.shift(); for (const [b] of sas4(e, a)) if (D[b] > D[a] + 1) { D[b] = D[a] + 1; q.push(b); } } return D; }
  function mapa4(k) {
    const roz = [1, 3, 3, 4, 3, 4, 3, 3, 1], W = [], K = [], im = tasuj(k, WSIE), wr = []; let n = 0;
    roz.forEach((ile, w) => { wr.push([]); for (let i = 0; i < ile; i++) { const id = W.length; wr[w].push(id); W.push({ n: w === 0 ? 'Puerto Claro' : w === 8 ? 'Ciudad Alta' : im[n++], x: Math.round(6 + w * 11 + (w % 8 ? (los(k) - 0.5) * 5 : 0)), y: Math.round(ile === 1 ? 50 : 14 + (72 / (ile - 1)) * i + (los(k) - 0.5) * 9), w, t: '' }); } });
    const typ = () => zWag(k, [['droga', 58], ['szlak', 25], ['rzeka', 17]]);
    for (let w = 0; w < 8; w++) { for (const a of wr[w]) { const l = wr[w + 1].slice().sort((x, y) => Math.abs(W[x].y - W[a].y) - Math.abs(W[y].y - W[a].y)); l.slice(0, w === 0 ? 3 : szansa(k, 0.6) ? 2 : 1).forEach(b => K.push([a, b, typ()])); } for (const b of wr[w + 1]) if (!K.some(x => x[1] === b)) K.push([wr[w].slice().sort((x, y) => Math.abs(W[x].y - W[b].y) - Math.abs(W[y].y - W[b].y))[0], b, typ()]); }
    for (let w = 1; w < 8; w++) for (let i = 0; i + 1 < wr[w].length; i++) if (szansa(k, 0.55)) K.push([wr[w][i], wr[w][i + 1], typ()]);
    const sr = tasuj(k, W.map((_, i) => i).filter(i => W[i].w > 0 && W[i].w < 8)); const kr = []; for (const i of sr) if (kr.length < 6 && !kr.some(j => W[j].w === W[i].w)) { kr.push(i); W[i].t = 'kryj'; } sr.filter(i => !W[i].t).slice(0, 4).forEach(i => { W[i].t = 'stacja'; }); return { W, K };
  }
  function start4(k) {
    const f = k.g.fl, M = mapa4(k), n = P(k, T.droga.pogon), e = k.g.e = Object.assign(M, { typ: 'droga', pos: 0, fin: M.W.length - 1, tura: 1, tury: P(k, T.droga.tury), pal: P(k, T.droga.paliwo) + (f.eskorta === 'elena' ? 4 : 0), och: P(k, T.droga.ochrona) + (f.eskorta === 'paco' ? 1 : 0), spok: P(k, T.droga.spokoj), frag: 0, byl: [], S: [0], pog: [], tel: P(k, T.droga.telefony), radio: 1, co: f.kot ? 3 : 4, trasa: [0], wies: [], trafienia: 0 });
    const w = tasuj(k, e.W.map((_, i) => i).filter(i => [3, 4, 5, 6].includes(e.W[i].w))); for (let i = 0; i < n; i++) e.pog.push({ w: w[i], stop: 0 }); e.max = e.spok; e.wies.push({ t: 1, tekst: 'Krawiec zamyka pracownię i oddaje klucz sąsiadce. Sąsiadka już wie.' });
  }
  START[4] = start4;
  const dzien4 = e => e.tura % 2 === 1;
  function ruchy4(k) {
    const e = k.g.e, zaj = e.pog.map(p => p.w), l = [], f = k.g.fl; const widac = c => (dzien4(e) && f.eskorta !== 'rosa' && sas4(e, c).some(([b]) => zaj.includes(b)) ? 1 : 0);
    for (const [b, r] of sas4(e, e.pos)) { if (zaj.includes(b)) continue; const pal = r === 'droga' ? 1 : 0; if (pal > e.pal) continue; l.push({ cel: b, rodz: r, pal, sp: DROGI[r].sp, widac: r === 'droga' ? widac(b) : 0 }); if (r === 'droga' && e.pal > 1) for (const [c, r2] of sas4(e, b)) if (r2 === 'droga' && c !== e.pos && !zaj.includes(c) && !l.some(x => x.cel === c && x.przez === undefined)) l.push({ cel: c, przez: b, rodz: 'droga', pal: 2, sp: -7, widac: widac(c) || widac(b) }); }
    const J = {}; for (const x of l) { const s = J[x.cel]; if (!s || (s.przez !== undefined && x.przez === undefined)) J[x.cel] = x; } const kr = e.W[e.pos].t === 'kryj'; return Object.values(J).concat({ cel: e.pos, rodz: 'postoj', pal: 0, sp: kr ? 16 : 5, widac: 0 });
  }
  const rozlej = (e, S) => { const n = new Set(S); for (const s of S) for (const [b, r] of sas4(e, s)) { n.add(b); if (r === 'droga') for (const [c, r2] of sas4(e, b)) if (r2 === 'droga') n.add(c); } n.delete(e.fin); return [...n]; };
  const wiesc4 = (e, tekst, typ) => { e.wies.unshift({ t: e.tura, tekst, typ }); if (e.wies.length > 14) e.wies.pop(); };
  function jedz(k, cel) {
    const e = k.g.e, f = k.g.fl; if (!trwa(k, ['droga'])) return CZEKA; const r = ruchy4(k).find(x => x.cel === cel); if (!r) return zle('Tam nie da się teraz dojechać.');
    const przed = e.pog.map(p => p.w), W = e.W[cel], ost = e.pos, od = []; e.pos = cel; e.pal -= r.pal; e.spok = ogr(e.spok + r.sp + (f.kot ? 3 : 0), 0, 100); if (r.przez !== undefined) e.trasa.push(r.przez); if (r.rodz !== 'postoj') e.trasa.push(cel);
    if (cel === e.fin) return dojazd(k, przed, ost, r);
    if (r.rodz === 'postoj' && W.t === 'kryj' && !e.byl.includes(cel)) { e.byl.push(cel); if (e.frag < 3) { const t = OPOWIESCI[(e.frag + (e.W[1].x % 3)) % 5]; e.frag++; wiesc4(e, t, 'dobre'); od.push(t); } }
    if (W.t === 'stacja' && r.rodz !== 'postoj') { e.pal += 2; wiesc4(e, `${W.n}: dwa kanistry spod lady.`); W.t = ''; } if (r.rodz !== 'postoj' && szansa(k, 0.32)) { const [t, s, p] = wybierz(k, PRZYGODY); e.spok = ogr(e.spok + s, 0, 100); e.pal = Math.max(0, e.pal + p); wiesc4(e, `${t} ${s ? `Spokój ${KG.znak(s)}.` : ''}`); }
    e.S = rozlej(e, e.S); let widz = 0; if (r.widac) { widz = 1; e.S = [cel]; wiesc4(e, `${W.n}: widział was ich człowiek przy szosie.`, 'zle'); } else if (e.tura % e.co === 0) { if (e.falsz !== undefined) { e.S = [e.falsz]; wiesc4(e, `Telefon do karteli: „Są w: ${e.W[e.falsz].n}”. Uwierzono.`, 'dobre'); delete e.falsz; } else { widz = 1; e.S = [cel]; wiesc4(e, `${f.kot ? 'Ktoś poznał kota' : 'Ktoś poznał krawca'}: ${W.n}. Kartele już dzwonią.`, 'zle'); } }
    poscig(k); const h = e.pog.find(p => p.w === e.pos && !p.stop), ukryty = r.rodz === 'postoj' && W.t === 'kryj' && !(e.S.length === 1 && e.S[0] === e.pos); let traf = 0;
    if (h && !ukryty) { traf = 1; e.trafienia++; h.stop = 2; e.spok = ogr(e.spok - 22, 0, 100); e.S = [e.pos]; if (e.och < 1) { wiesc4(e, 'Strzały. Krawiec nie dojechał.', 'zle'); KG.porazka(k, `${W.n}. Benigno Salazar, krawiec, 71 lat. Garnitur na pogrzeb miał gotowy od dawna, własny.`); } else { e.och--; wiesc4(e, `${W.n}: strzelanina. Samochód ma nowe okno, w drzwiach.`, 'zle'); } } else if (h) wiesc4(e, `${W.n}: chodzą po domu nad wami. Krawiec liczy guziki.`);
    if (!traf && !ukryty) e.S = e.S.filter(s => !e.pog.some(p => p.w === s)); if (!e.S.length) e.S = e.W.map((_, i) => i).filter(i => i !== e.fin && !e.pog.some(p => p.w === i)); if (!k.wynik && e.pog.some(p => !p.stop && sas4(e, e.pos).some(([b]) => b === p.w))) e.spok = ogr(e.spok - 4, 0, 100);
    e.tura++; if (!k.wynik) { if (e.spok <= 0) KG.porazka(k, 'Krawiec wysiada, dziękuje i idzie na autobus powrotny. Mówi, że nigdy niczego nie szył.'); else if (e.tura > e.tury) KG.porazka(k, 'Termin w sądzie minął. Sędzia wyczytał nazwisko krawca trzy razy.'); }
    return dobrze('', { przed, po: e.pog.map(p => p.w), traf, widz, od });
  }
  function dojazd(k, przed) {
    const e = k.g.e, d = dowod(k, 'Zeznanie: krawiec Salazar', 'glos', 3, 2 + e.frag, 45 + e.spok / 2, { kto: 'krawiec' }); k.g.fl.krawiec = 'zyje'; k.g.fl.krawiecSila = d.sila; k.g.fl.trafienia = e.trafienia; e.tura++;
    KG.wygrana(k, e.frag >= 3 && e.spok >= 40 ? 3 : e.frag >= 2 || e.spok >= 55 ? 2 : 1, `Ciudad Alta. Krawiec zeznaje ${e.frag >= 3 ? 'cztery godziny' : e.frag ? 'godzinę' : 'dziesięć minut'} i poprawia protokolantowi mankiet.`); return dobrze('', { przed, po: e.pog.map(p => p.w), meta: 1 });
  }
  function poscig(k) {
    const e = k.g.e, Df = odl4(e, e.fin), zaj = []; let cele = e.S.slice(); if (cele.length <= 2) for (const s of e.S) for (const [b] of sas4(e, s)) if (Df[b] < Df[s] && b !== e.fin) cele.push(b); const blisko = Math.min(...e.S.map(s => Df[s]));
    e.pog.forEach((p, i) => {
      if (p.stop) { p.stop--; return; } const D = odl4(e, p.w), str = i === e.pog.length - 1 && e.pog.length > 1 && blisko > 3; let l = str ? e.W.map((_, x) => x).filter(x => e.W[x].w === 7) : cele.filter(c => !zaj.includes(c)); if (!l.length) l = cele;
      const c = l.map(x => [x, D[x] + (str ? Math.min(...e.S.map(s => odlM(e, s, x))) * 0.3 : Df[x] * 0.3) + los(k) * 0.8]).sort((a, b) => a[1] - b[1])[0][0]; zaj.push(c); if (c === p.w) return; const Dc = odl4(e, c), kr = sas4(e, p.w).map(x => x[0]).filter(x => Dc[x] < Dc[p.w] && x !== e.fin); if (kr.length && !szansa(k, 0.08)) p.w = wybierz(k, kr);
    });
  }
  const odlM = (e, a, b) => Math.abs(e.W[a].w - e.W[b].w) + Math.abs(e.W[a].y - e.W[b].y) / 24;
  function telefon4(k, w) { const e = k.g.e; if (!trwa(k, ['droga'])) return CZEKA; if (e.tel < 1) return zle('Nie ma już monet do automatu.'); if (!e.W[w] || w === e.fin || w === e.pos || odl4(e, e.pos)[w] > 4) return zle('To za daleko, nikt nie uwierzy (najwyżej 4 odcinki stąd).'); e.tel--; e.S = [w]; e.falsz = w; wiesc4(e, `Zmieniony głos w słuchawce: „Są w: ${e.W[w].n}”.`, 'dobre'); return dobrze(`Pościg wierzy, że jesteście w: ${e.W[w].n}.`); }
  function radiowoz(k, i) { const e = k.g.e, p = e.pog[i]; if (!trwa(k, ['droga'])) return CZEKA; if (e.radio < 1) return zle('Radiowóz już swoje zrobił.'); if (!p) return zle('Wskaż samochód pościgu.'); e.radio--; p.stop = 3; wiesc4(e, `${e.W[p.w].n}: kontrola drogowa. Trójkąt, gaśnica, apteczka, po kolei.`, 'dobre'); return dobrze('Trzy tury kontroli drogowej.'); }
  function bot4(k) {
    const e = k.g.e; for (let i = 0; i < 60 && !k.wynik; i++) {
      const Df = odl4(e, e.fin), odP = c => Math.min(9, ...e.pog.filter(p => !p.stop).map(p => odl4(e, p.w)[c])), zost = e.tury - e.tura;
      const oc = r => { const d = Df[r.cel], h = r.cel === e.fin ? 9 : odP(r.cel), S = r.widac || (e.tura % e.co === 0 && e.falsz === undefined) ? [r.cel] : rozlej(e, e.S), w = S.length <= 2 ? 1 : S.length <= 6 ? 0.6 : 0.3, kr = r.rodz === 'postoj' && e.W[r.cel].t === 'kryj'; let s = -d * 2.6 - (h <= 1 ? 9 * w : h === 2 ? 3.5 * w : 0) * (kr && S.length > 1 ? 0.15 : 1); s += e.spok + r.sp < 12 ? -12 : r.sp * (e.spok < 40 ? 0.12 : 0.04); if (kr && !e.byl.includes(r.cel) && e.frag < 3 && zost > d / 1.4 + 3) s += 4.5; if (kr && e.spok < 45 && zost > d + 2) s += 2.5; if (d / 1.5 > zost - 1) s -= d * 3; s -= r.pal * (e.pal < 4 ? 0.5 : 0.15); if (e.W[r.cel].t === 'stacja') s += 0.8; if (r.cel === e.fin) s += 100; if (e.trasa.slice(-4).includes(r.cel) && r.rodz !== 'postoj') s -= 1.5; return s; };
      const h = odP(e.pos); if (e.tel && e.falsz === undefined && ((e.S.length <= 2 && h <= 2) || (e.tura % e.co === 0 && h <= 3))) { const l = e.W.map((_, w) => w).filter(w => w !== e.fin && w !== e.pos && odl4(e, e.pos)[w] <= 4 && odl4(e, e.pos)[w] >= 2).map(w => [w, odl4(e, e.pos)[w] - Math.max(0, e.W[w].w - e.W[e.pos].w) * 1.5]).sort((a, b) => b[1] - a[1])[0]; if (l) telefon4(k, l[0]); }
      if (e.radio) { const n = e.pog.findIndex(p => !p.stop && odl4(e, p.w)[e.pos] <= 2 && Df[p.w] <= Df[e.pos]); if (n >= 0 && (h <= 1 || Df[e.pos] <= 3)) radiowoz(k, n); }
      const l = ruchy4(k).map(r => [r, oc(r) + los(k) * 0.4]).sort((a, b) => b[1] - a[1]); jedz(k, l[0][0].cel);
    }
  }

  // ==== Rozdział 5: przeciek w wydziale ====================================================================================================================================
  const POWOD_K = { // co wyszło na jaw: [za pieniądze, pod przymusem]
    elena: ['Dług po remoncie. Remont nadal trwa.', 'Jej brat prowadził autobus, który „mógł nie dojechać”.'], paco: ['Emerytura miała nie wystarczyć. Teraz wystarczy na obrońcę.', 'Na zdjęciu z pocztówki była jego wnuczka, na huśtawce.'], rosa: ['Dziewięć lat listów za grosze. Dziesiątego roku koperty zaczęły być jej.', 'Znali drzwi jej matki. Przysłali klamkę.'], kwame: ['Obiektyw kosztował więcej niż kontrakt.', 'Zagrozili, że odbiorą wizę. Mieli w tym praktykę.'], andres: ['Obiecano mu rolę. Główną, mówioną.', 'Ktoś z dawnego teatru wiedział o nim jedną rzecz za dużo.'], ingrid: ['Przelew do Bergen, co miesiąc, tytułem „cisza”.', 'Dzwonili do niej w nocy i puszczali nagranie jej własnych kroków.'],
    ortega: ['Kupił łódź. Nazwał ją „Oszczędność”.', 'Teczka z jego dawnym śledztwem leżała nie w tym sejfie.'], mirta: ['Zna wszystkie numery, więc sprzedała kilka.', 'Mąż miał warsztat. Szyby w warsztacie miały termin.'], branco: ['Mieszkanie z widokiem na sąd. Kredyt z widokiem na kartel.', 'Fado śpiewał w złym lokalu i podpisał zły rachunek.'], wrona: ['Bilet do Gdyni kosztuje. Zebrał już na trzy.', 'Obiecali, że statek wróci. Pokazali rozkład rejsów.']
  };
  const KONTO_OK = ['Konto czyste. Jest nawet składka na choinkę.', 'Konto czyste. Stała opłata za klub szachowy.', 'Konto czyste i prawie puste.', 'Konto czyste. Najdroższy zakup: parasol.'], KONTO_ZLE = ['Wydatki dwa razy większe od pensji.', 'Trzy wpłaty gotówką, zawsze w czwartek.', 'Nowy samochód. Zapłacony monetami.', 'Wpłata tytułem „ciocia”. Ciocia nie żyje od lat.'];
  const M5 = ['port', 'targ', 'dworzec', 'hotel', 'kasyno', 'pralnia', 'warsztat', 'krawiec'];
  function nowaDoba5(k) { const e = k.g.e, m = tasuj(k, M5), b = tasuj(k, [0, 1, 2, 3, 4, 5, 6, 7]); e.cele = { akcja: { m: m[0], b: b[0] }, b: { m: m[1], b: b[1] }, c: { m: m[2], b: b[2] } }; e.przydz = {}; e.obs = null; }
  function start5(k) {
    for (const id of Object.keys(SEKCJA)) if (!k.g.sekcja[id]) k.g.sekcja[id] = { zm: 0, dosw: 0, zauf: 4, jest: 1 }; else k.g.sekcja[id].jest = 1; k.g.wydzial = { ortega: 4, mirta: 4, branco: 4, wrona: 4 };
    const os = Object.keys(SEKCJA).concat('ortega', 'mirta', 'branco', 'wrona'), n = P(k, T.przeciek.krety), tj = tasuj(k, os), krety = tj.slice(0, n);
    k.g.e = { typ: 'przeciek', dzien: 1, dni: P(k, T.przeciek.dni), os, krety, pasy: krety.map((id, i) => (n === 1 || i === 0 ? 'pieniadze' : 'przymus')), ile: n, akcje: 0, cel: P(k, T.przeciek.akcje), bledy: P(k, T.przeciek.bledy), hist: [], wsk: [], konta: {}, rap: null }; nowaDoba5(k); k.g.fl.krety = [];
  }
  START[5] = start5;
  const zauf5 = (k, id, x) => { if (k.g.sekcja[id]) k.g.sekcja[id].zauf = ogr(k.g.sekcja[id].zauf + x, 0, 5); else if (k.g.wydzial[id] !== undefined) k.g.wydzial[id] = ogr(k.g.wydzial[id] + x, 0, 5); };
  function przydziel(k, id, kol) {
    const e = k.g.e; if (!trwa(k, ['przeciek'])) return CZEKA; if (!e.os.includes(id)) return zle('Tej osoby już tu nie ma.'); if (kol === 'obs') { if (e.obs === id) e.obs = null; else { delete e.przydz[id]; e.obs = id; } return dobrze(''); } if (!['akcja', 'b', 'c', 'nic'].includes(kol)) return zle('Nie ma takiej wersji.');
    if (kol === 'akcja' && e.przydz[id] !== 'akcja' && Object.values(e.przydz).filter(x => x === 'akcja').length >= 5) return zle('W akcji bierze udział najwyżej 5 osób.'); if (e.obs === id) e.obs = null; if (kol === 'nic') delete e.przydz[id]; else e.przydz[id] = kol; return dobrze('');
  }
  function konto(k, id) { const e = k.g.e; if (!trwa(k, ['przeciek'])) return CZEKA; if (!e.os.includes(id)) return zle('Tej osoby już tu nie ma.'); if (e.kontoDzis > e.dzien) return zle(`Bank odpowie na następne pytanie w dobie ${e.kontoDzis}.`); if (e.konta[id]) return zle('To konto już znamy.'); e.kontoDzis = e.dzien + 2; const i = e.krety.indexOf(id), z = i >= 0 && e.pasy[i] === 'pieniadze' ? true : szansa(k, T.przeciek.konto); e.konta[id] = { zle: z ? 1 : 0, t: wybierz(k, z ? KONTO_ZLE : KONTO_OK) }; return dobrze(`${nazwa(id)}. ${e.konta[id].t}`, { zle: z }); }
  function doba5(k) {
    const e = k.g.e; if (!trwa(k, ['przeciek'])) return CZEKA; const gr = x => e.os.filter(o => e.przydz[o] === x), ek = gr('akcja'); if (ek.length < P(k, T.przeciek.ekipa)) return zle(`Do akcji potrzeba co najmniej ${P(k, T.przeciek.ekipa)} osób.`); if (gr('c').length && !e.obs) return zle('Trop z prawej kolumny wymaga kogoś, kto popatrzy.');
    const wyc = l => l.filter(o => e.krety.includes(o)).map(() => szansa(k, T.przeciek.wyciek)).some(Boolean), H = { d: e.dzien, przydz: Object.assign({}, e.przydz), obs: gr('c').length ? e.obs : null, cele: e.cele };
    H.akcja = wyc(ek) ? 0 : 1; if (gr('b').length) H.b = wyc(gr('b')) || szansa(k, P(k, T.przeciek.szum)) ? 1 : 0; if (gr('c').length) { const r = wyc(gr('c')) || szansa(k, P(k, T.przeciek.szum)) ? 1 : 0; H.c = e.krety.includes(e.obs) ? 0 : r; }
    if (H.akcja) e.akcje++; gr('b').concat(gr('c')).forEach(o => zauf5(k, o, -1)); if (H.akcja) ek.forEach(o => zauf5(k, o, 1)); e.hist.push(H); e.rap = H; prot(k, H.akcja ? `Akcja udana: ${PELNE[e.cele.akcja.m]}.` : `Akcja spalona: ${PELNE[e.cele.akcja.m]}. Pusto i świeżo zamiecione.`); e.dzien++; nowaDoba5(k); spr5(k); return dobrze('', { raport: H });
  }
  function spr5(k) {
    const e = k.g.e; if (k.wynik) return; const zn = e.wsk.filter(w => w.ok).length; if (zn >= e.ile && e.akcje >= e.cel) { const z = e.dzien - 1; KG.wygrana(k, z <= e.dni * 0.75 && !e.wsk.some(w => !w.ok) ? 3 : z < e.dni || !e.wsk.some(w => !w.ok) ? 2 : 1, `${e.wsk.filter(w => w.ok).map(w => nazwa(w.id)).join(' i ')}: ${KG.odmiana(zn, 'jedno nazwisko', 'dwa nazwiska', 'nazwiska')} mniej na liście obecności. W piwnicy zrobiło się ciszej, a automat do kawy zaczął działać.`); }
    else if (e.dzien > e.dni) KG.porazka(k, zn < e.ile ? 'Komisja z ministerstwa rozwiązała sekcję. Protokół rozwiązania znaleziono dzień wcześniej u karteli.' : 'Za mało udanych akcji. Ministerstwo uprzejmie pyta, co wydział robił przez cały tydzień.');
  }
  const SPOSOBY = { areszt: { n: 'Zatrzymać', op: 'dokument na proces szefa; sprawa publiczna' }, rozmowa: { n: 'Porozmawiać w cztery oczy', op: 'odejdzie i zezna na procesie szefa' }, kanal: { n: 'Zostawić i karmić plotkami', op: 'w rozdziale 6 co dobę znana jedna zasadzka; w rozdziale 8 ktoś ostrzeże uciekiniera' } };
  function wskaz(k, id, spos) {
    const e = k.g.e; if (!trwa(k, ['przeciek'])) return CZEKA; if (!e.os.includes(id)) return zle('Tej osoby już tu nie ma.'); if (!SPOSOBY[spos]) return zle('Zdecyduj, co dalej z tą osobą.'); const i = e.krety.indexOf(id);
    if (i >= 0) { const pz = e.pasy[i] === 'pieniadze'; e.wsk.push({ id, ok: 1, spos, d: e.dzien }); e.krety.splice(i, 1); e.pasy.splice(i, 1); e.os = e.os.filter(o => o !== id); delete e.przydz[id]; if (e.obs === id) e.obs = null; k.g.fl.krety.push({ id, spos, pow: pz ? 'pieniadze' : 'przymus' }); if (k.g.sekcja[id]) k.g.sekcja[id].jest = 0; const t = POWOD_K[id][pz ? 0 : 1];
      if (spos === 'areszt') dowod(k, `Lista wypłat: ${nazwa(id)}`, 'papier', 2, 4, 85); if (spos === 'rozmowa') dowod(k, `${nazwa(id)} zeznaje`, 'glos', 3, pz ? 4 : 5, pz ? 60 : 78, { kto: 'kret' }); if (spos === 'kanal') k.g.fl.kanal = 1; prot(k, `${nazwa(id)}. ${t}`); spr5(k); return dobrze(t, { traf: 1 }); }
    e.wsk.push({ id, ok: 0, d: e.dzien }); e.os = e.os.filter(o => o !== id); delete e.przydz[id]; if (e.obs === id) e.obs = null; k.g.fl.skrzywdzeni = (k.g.fl.skrzywdzeni || []).concat(id); if (k.g.sekcja[id]) { k.g.sekcja[id].jest = 0; k.g.sekcja[id].zauf = 0; } prot(k, `${nazwa(id)}: niewinna osoba oddała legitymację.`);
    if (e.bledy < 1) KG.porazka(k, `${nazwa(id)} kładzie legitymację na biurku. Biurko się przewraca. Wydział jest niewinny i pusty.`); else e.bledy--; return dobrze(`${nazwa(id)} kładzie legitymację na biurku. To nie ta osoba.`, { traf: 0 });
  }
  function szanse5(k) {   // prawdopodobieństwa z samej historii: wszystkie możliwe pary (albo jedna osoba)
    const e = k.g.e, n = e.ile - e.wsk.filter(w => w.ok).length, L = [], sz = P(k, T.przeciek.szum); if (n < 1) return {}; if (n === 1) e.os.forEach(a => L.push([a])); else e.os.forEach((a, i) => e.os.slice(i + 1).forEach(b => L.push([a, b]))); const zn = e.wsk.filter(w => w.ok).map(w => w.id), S = {}; let suma = 0; e.os.forEach(o => { S[o] = 0; });
    for (const s of L) { let p = 1; for (const h of e.hist) { const kr = s.concat(zn.filter(id => e.wsk.find(w => w.id === id).d > h.d)), ile = x => kr.filter(o => h.przydz[o] === x).length, r = (x, w) => { const c = 1 - (x === 'akcja' ? 1 : 1 - sz) * Math.pow(1 - T.przeciek.wyciek, ile(x)); return w ? c : 1 - c; }; p *= r('akcja', !h.akcja); if (h.b !== undefined) p *= r('b', h.b); if (h.c !== undefined) p *= kr.includes(h.obs) ? (h.c ? 0 : 1) : r('c', h.c); } for (const o of e.os) if (e.konta[o]) { const c = s.includes(o) ? (e.ile === 1 ? 1 : 0.62) : T.przeciek.konto; p *= e.konta[o].zle ? c : 1 - c + 0.001; } suma += p; s.forEach(o => { S[o] += p; }); }
    for (const o in S) S[o] = suma ? S[o] / suma : 1 / e.os.length; return S;
  }
  function bot5(k) {
    const e = k.g.e; for (let i = 0; i < 40 && !k.wynik; i++) {
      let S = szanse5(k), l = e.os.slice().sort((a, b) => (S[b] || 0) - (S[a] || 0)); const brak = e.ile - e.wsk.filter(w => w.ok).length; if (brak && (S[l[0]] > 0.87 || (e.dzien === e.dni && e.akcje >= e.cel - 1))) { wskaz(k, l[0], S[l[0]] > 0.8 ? 'rozmowa' : 'areszt'); continue; }
      if (brak) { const c = l.find(o => !e.konta[o]); if (c) { konto(k, c); S = szanse5(k); l = e.os.slice().sort((a, b) => S[b] - S[a]); } } const r = l.slice().reverse(); const n = P(k, T.przeciek.ekipa); r.slice(0, n).forEach(o => przydziel(k, o, 'akcja')); const reszta = r.slice(n).reverse(); if (brak && reszta.length > 2) { const ob = reszta.pop(); przydziel(k, ob, 'obs'); const pol = [0, 0]; reszta.slice(0, 6).forEach((o, j) => { if (j === 4 && S[o] < 0.12) return; const w = pol[0] <= pol[1] ? 0 : 1; pol[w] += S[o] || 0.05; przydziel(k, o, w ? 'c' : 'b'); }); }
      doba5(k);
    }
  }

  // ==== Rozdział 6: własna doba pod obserwacją ============================================================================================================================
  const M6 = ['port', 'targ', 'dworzec', 'kosciol', 'kawiarnia', 'hotel', 'kasyno', 'komenda'];
  const ZADANIA = {
    port: ['Dźwigowy z listą kontenerów', 'Celnik, który liczy głośno', 'Kwit pod kamieniem przy trzecim pachołku', 'Kapitan bez statku'], targ: ['Handlarka zna cenę milczenia', 'Lód, a pod lodem koperta', 'Rybak pamięta numer łodzi', 'Waga, która kłamie na korzyść'], dworzec: ['Skrytka 40, klucz masz od wczoraj', 'Konduktor z nocnego', 'Walizka bez właściciela, z właścicielem w środku listy', 'Zawiadowca i jego zeszyt opóźnień'], kosciol: ['Zakrystianin liczy tacę', 'Dzwonnik widzi całe miasto', 'Wdowa w ostatniej ławce'],
    kawiarnia: ['Kelner z zaplecza', 'Rachunek podpisany cudzym nazwiskiem', 'Stolik numer 7, on już czeka', 'Pianista słyszy między utworami'], hotel: ['Pokojówka z trzeciego piętra', 'Księga gości bez jednej strony', 'Portier i napiwek w kopercie'], kasyno: ['Krupier, który odchodzi z zawodu', 'Żetony z fałszywą serią', 'Kamera nad stołem nr 5', 'Szatniarka i cudzy płaszcz'], komenda: ['Protokół do podpisu', 'Ortega znalazł brakującą teczkę', 'Laboratorium oddaje wyniki']
  };
  const POCZT_M = ['„Ładnie ci w tym miejscu: {m}. Zostań na dłużej. S.”', '„{m}. Zarezerwowaliśmy ci krzesło. S.”', '„Pozdrowienia. Dziś zwiedzamy: {m}. S.”', '„Kwiaty już zamówione, dostawa: {m}. S.”'], POCZT_B = ['„Między {b} bywa chłodno. Weź szalik. S.”', '„Godziny {b}. Zegarek ci nie będzie potrzebny. S.”', '„Dobra pora na spacer: {b}. S.”', '„Zadzwonimy między {b}. Albo i nie zadzwonimy. S.”'];
  const zada6 = (e, m, b) => e.zad.find(z => !z.zr && z.m === m && z.od <= b && z.do >= b);
  const waga6 = (e, m, b) => (0.5 + e.H[m][b] * 0.9 + (noc(b) && MIEJSCA[m].nocleg ? 0.7 : 0) + (zada6(e, m, b) ? 0.45 : 0)) * (m === 'komenda' ? 0.45 : 1);
  function ryzyko6(k, m, b) {   // liczone tylko z tego, co wiadomo: ślady własnych wizyt, zadania i pocztówki
    const e = k.g.e; let p = 1; for (let i = 0; i < e.ileZas; i++) { const h = e.poczta[i] || {}; let q; if (h.m && h.b !== undefined) q = h.m === m && h.b === b ? 1 : 0; else if (h.m) q = h.m === m ? waga6(e, m, b) / [0, 1, 2, 3, 4, 5, 6, 7].reduce((a, x) => a + waga6(e, m, x), 0) : 0; else if (h.b !== undefined) q = h.b === b ? waga6(e, m, b) / e.M.reduce((a, x) => a + waga6(e, x, b), 0) : 0; else q = waga6(e, m, b) / e.M.reduce((a, x) => a + [0, 1, 2, 3, 4, 5, 6, 7].reduce((c, y) => c + waga6(e, x, y), 0), 0); p *= 1 - q; }
    return Math.round((1 - p) * 100);
  }
  const straz6 = k => k.g.e.str.map(id => ({ id, wolne: (k.g.e.wolneOd[id] || 0) <= k.g.e.dzien, zajete: Object.values(k.g.e.warty).includes(id) }));
  function poranek6(k) {
    const e = k.g.e, R = Object.keys(RODZINY); e.zad = e.zad.filter(z => !z.zr && z.ost >= e.dzien); const ile = P(k, T.cien.zadan) + (k.g.fl.prasa ? 1 : 0); let straz = 0;
    while (e.zad.length < ile && straz++ < 60) { const m = wybierz(k, e.M), r = zWag(k, R.map(x => [x, 1 + Math.max(0, e.cel - e.dow[x])])), w = zWag(k, [[1, 45], [2, 42], [3, 13]]), dl = w === 1 ? rzut(k, 2, 3) : w === 2 ? rzut(k, 1, 2) : 1, od = rzut(k, 0, 8 - dl); if (e.zad.some(z => z.m === m && z.od < od + dl && z.do >= od)) continue; const t = wybierz(k, ZADANIA[m]); if (e.zad.some(z => z.t === t)) continue; e.zad.push({ id: ++e.nrZ, m, od, do: od + dl - 1, r, w, ost: e.dzien + (szansa(k, 0.4) ? 1 : 0), t }); }
    const pola = []; for (const m of e.M) for (let b = 0; b < 8; b++) pola.push([[m, b], waga6(e, m, b)]); e.zasadzki = []; const rr = tasuj(k, R); while (e.zasadzki.length < e.ileZas) { const [m, b] = zWag(k, pola); if (!e.zasadzki.some(z => z.m === m && z.b === b)) e.zasadzki.push({ m, b, r: rr[e.zasadzki.length % 3], ukryte: 1 }); }
    e.poczta = e.zasadzki.map((z, i) => { if (i === 0 && k.g.fl.kanal) return { m: z.m, b: z.b, t: `Nasza osoba od plotek: ${PELNE[z.m]}, ${PORY[z.b]}.` }; if (!szansa(k, P(k, T.cien.wsk))) return { t: '' }; return szansa(k, 0.5) ? { m: z.m, t: wybierz(k, POCZT_M).replace('{m}', PELNE[z.m]) } : { b: z.b, t: wybierz(k, POCZT_B).replace('{b}', PORY[z.b].replace('–', ' a ')) }; });
    e.trasa = Array(8).fill(null); e.warty = {};
  }
  function start6(k) {
    const f = k.g.fl, zyc = P(k, T.cien.zycie) + (f.krawiec === 'zyje' && KG.POZIOMY[k.poz].nr > 1 ? 1 : 0), str = sklad(k).filter(id => k.g.sekcja[id].zauf > 0).slice(0, 5); for (const r of ['felipa', 'joao', 'tomek']) if (str.length < 4) str.push(r);
    const H = {}; for (const m of M6) H[m] = Array(8).fill(0); H.komenda = [1, 2, 1, 1, 1, 0, 0, 0]; H.kawiarnia[0] = 2; k.g.e = { typ: 'cien', dzien: 1, dni: P(k, T.cien.dni), M: M6, H, dow: { quiroga: 0, montes: 0, halcones: 0 }, cel: P(k, T.cien.cel), ileZas: P(k, T.cien.zas), zycie: zyc, rany: 0, zad: [], nrZ: 0, str, wolneOd: {}, warty: {}, trasa: [], zasadzki: [], poczta: [], rap: null, udar: 0 }; poranek6(k);
  }
  START[6] = start6;
  function trasa6(k, b, m) { const e = k.g.e; if (!trwa(k, ['cien'])) return CZEKA; if (!e.M.includes(m) || !(b >= 0 && b < 8)) return zle('Nie ma takiego miejsca.'); const t = e.trasa[b]; if (t && t.m === m) { if (MIEJSCA[m].nocleg && !t.sen) { t.sen = 1; return dobrze('Sen.'); } e.trasa[b] = null; delete e.warty[b]; return dobrze(''); } e.trasa[b] = { m, sen: 0 }; return dobrze(''); }
  function warta6(k, b, id) { const e = k.g.e; if (!trwa(k, ['cien'])) return CZEKA; if (e.warty[b] === id) { delete e.warty[b]; return dobrze(''); } if (!e.trasa[b]) return zle('Najpierw zaplanuj, gdzie wtedy będziesz.'); const s = straz6(k).find(x => x.id === id); if (!s) return zle('Tej osoby nie ma na liście wart.'); if (!s.wolne) return zle(`${nazwa(id)} ma dziś wolne po warcie.`); for (const q in e.warty) if (e.warty[q] === id) delete e.warty[q]; e.warty[b] = id; return dobrze(''); }
  function doba6(k) {
    const e = k.g.e; if (!trwa(k, ['cien'])) return CZEKA; if (e.trasa.filter(t => t && t.sen).length < 2) return zle('W planie muszą być dwie pory snu.'); const R = { d: e.dzien, l: [], trasa: e.trasa.map(t => t && Object.assign({}, t)), zas: e.zasadzki.map(z => ({ m: z.m, b: z.b, r: z.r })), warty: Object.assign({}, e.warty) }; let koniec = false; const byl = [];
    for (let b = 0; b < 8 && !koniec; b++) {
      const t = e.trasa[b], str = e.warty[b]; if (str) e.wolneOd[str] = e.dzien + 2; if (!t) continue; byl.push([t.m, b, t.sen]); const z = e.zasadzki.find(x => x.m === t.m && x.b === b);
      if (z) { if (str && szansa(k, 0.88)) { e.dow[z.r] += 2; e.udar++; R.l.push({ b, typ: 'udar', t: `${nazwa(str)} wyjmuje zza drzwi człowieka. ${RODZINY[z.r].kr}: dowody +2.` }); } else { e.rany++; koniec = true; R.l.push({ b, typ: 'rana', t: `${PELNE[t.m]}: strzały. ${RODZINY[z.r].kr} przesyła pozdrowienia. Reszta doby w szpitalu.` }); break; } }
      const q = !t.sen && zada6(e, t.m, b); if (q) { q.zr = 1; e.dow[q.r] += q.w; R.l.push({ b, typ: 'zad', t: `${q.t}. ${RODZINY[q.r].kr}: dowody +${q.w}.` }); }
    }
    for (const m of e.M) e.H[m] = e.H[m].map(x => KG.zaokr(x * 0.55, 2)); const mn = k.g.fl.prasa ? 1.25 : 1; for (const [m, b, s] of byl) { e.H[m][b] = KG.zaokr(e.H[m][b] + MIEJSCA[m].oczy * (s ? 0.6 : 1) * mn, 2); if (b < 7) e.H[m][b + 1] = KG.zaokr(e.H[m][b + 1] + 0.3, 2); if (b > 0) e.H[m][b - 1] = KG.zaokr(e.H[m][b - 1] + 0.3, 2); }
    e.rap = R; e.dzien++; k.g.fl.rodz = Object.assign({}, e.dow); prot(k, R.l.map(x => x.t).join(' ') || 'Doba bez zdarzeń. Podejrzane.'); const rz = Object.keys(RODZINY), z = e.dzien - 1;
    if (e.rany >= e.zycie) KG.porazka(k, 'Pogrzeb był państwowy. Przemawiali trzej ministrowie, dwóch miało to napisane wcześniej.'); else if (rz.every(r => e.dow[r] >= e.cel)) { k.g.fl.rany = e.rany; KG.wygrana(k, !e.rany && z <= e.dni - 1 ? 3 : e.rany <= 1 ? 2 : 1, `Trzy teczki pełne. ${e.udar ? `Zasadzki odwrócone: ${e.udar}. ` : ''}Pocztówki przestały przychodzić na dwa dni, potem wróciły, z lepszym znaczkiem.`); }
    else if (e.dzien > e.dni) KG.porazka(k, `Czas minął, a w teczkach brakuje: ${rz.filter(r => e.dow[r] < e.cel).map(r => RODZINY[r].kr).join(', ')}.`); else poranek6(k); return dobrze('', { raport: R });
  }
  function bot6(k) {
    const e = k.g.e; for (let i = 0; i < 20 && !k.wynik; i++) {
      const wart = z => z.w * (e.dow[z.r] >= e.cel ? 0.1 : e.dow[z.r] + z.w > e.cel ? 0.7 : 1), pl = [], uz = new Set(), wolni = straz6(k).filter(s => s.wolne).length;
      const kosztR = r => r / 100 * (e.rany >= e.zycie - 1 ? 9 : 5.5); const L = []; for (const m of e.M) for (let b = 0; b < 8; b++) { const z = zada6(e, m, b); if (z) L.push([m, b, z.id, wart(z), ryzyko6(k, m, b)]); } L.sort((a, b) => (b[3] - kosztR(b[4]) * 0.6) - (a[3] - kosztR(a[4]) * 0.6));
      for (const [m, b, id, w, r] of L) if (!pl[b] && !uz.has(id) && pl.filter(Boolean).length < 6 && w - kosztR(r) * (pl.filter(x => x && x.r > 12).length < wolni ? 0.2 : 1) > 0.25) { pl[b] = { m, r }; uz.add(id); }
      // przynęta: miejsce i pora, o których wiadomo prawie na pewno, a jest wolna warta
      for (const m of e.M) for (let b = 0; b < 8; b++) if (!pl[b] && ryzyko6(k, m, b) >= 45 && pl.filter(Boolean).length < 6 && wolni) pl[b] = { m, r: ryzyko6(k, m, b) };
      const sen = []; for (const m of e.M) if (MIEJSCA[m].nocleg) for (let b = 0; b < 8; b++) if (!pl[b]) sen.push([m, b, ryzyko6(k, m, b) + los(k)]); sen.sort((a, b) => a[2] - b[2]); let ns = 0; for (const [m, b, r] of sen) if (ns < 2 && !pl[b]) { pl[b] = { m, r, sen: 1 }; ns++; }
      for (let b = 0; b < 8; b++) if (pl[b]) { trasa6(k, b, pl[b].m); if (pl[b].sen) trasa6(k, b, pl[b].m); } const st = straz6(k).filter(s => s.wolne).map(s => s.id), kol = [0, 1, 2, 3, 4, 5, 6, 7].filter(b => pl[b]).sort((a, b) => pl[b].r - pl[a].r); const min = e.dzien === e.dni ? 0 : 7; kol.forEach((b, j) => { if (j < st.length && pl[b].r >= min) warta6(k, b, st[j]); }); doba6(k);
    }
  }

  // ==== Rozdział 8: ostatni na liście ==========================================================================================================================================
  const MIASTO = { W: { port: [13, 61], latarnia: [5, 47], kasyno: [10, 31], plaza: [8, 12], hotel: [22, 18], targ: [25, 45], krawiec: [37, 31], cmentarz: [36, 8], kawiarnia: [40, 48], warsztat: [29, 64], pralnia: [52, 61], kosciol: [52, 37], ulica: [50, 16], szkola: [65, 10], komenda: [68, 28], ratusz: [65, 46], dworzec: [74, 62], stadion: [80, 43], szpital: [84, 26], lotnisko: [93, 10], szosa: [94, 56] },
    K: 'latarnia-port latarnia-kasyno port-targ port-warsztat kasyno-targ kasyno-hotel kasyno-plaza plaza-hotel hotel-krawiec hotel-cmentarz cmentarz-ulica krawiec-targ krawiec-kosciol krawiec-ulica targ-kawiarnia kawiarnia-kosciol kawiarnia-warsztat kawiarnia-pralnia warsztat-pralnia pralnia-ratusz pralnia-dworzec kosciol-ratusz kosciol-komenda ulica-szkola ulica-komenda szkola-komenda szkola-lotnisko komenda-szpital komenda-ratusz ratusz-stadion ratusz-dworzec stadion-szpital stadion-szosa dworzec-szosa dworzec-stadion szpital-lotnisko szpital-szosa'.split(' ').map(x => x.split('-')) };
  const WYJSCIA = ['port', 'lotnisko', 'szosa'], ZALATWIA = { pralnia: 'gotówka z pralni', hotel: 'paszport z sejfu', kosciol: 'list do siostry', warsztat: 'kluczyki do łodzi', ulica: 'zdjęcie matki' }, WEZLY = Object.keys(MIASTO.W);
  const sas8 = (e, a) => e.K.filter(x => x[0] === a || x[1] === a).map(x => (x[0] === a ? x[1] : x[0]));
  function odl8(e, z, koszt) { const D = {}; WEZLY.forEach(w => { D[w] = 99; }); D[z] = 0; for (let i = 0; i < 16; i++) { let zm = false; for (const [a, b] of e.K) { const ca = koszt ? koszt(a) : 1, cb = koszt ? koszt(b) : 1; if (D[b] > D[a] + ca) { D[b] = D[a] + ca; zm = true; } if (D[a] > D[b] + cb) { D[a] = D[b] + cb; zm = true; } } if (!zm) break; } return D; }   // odległość od z; koszt = wejście bliżej celu
  const zegar8 = g => `${(6 + g) % 24}:00`, wiesc8 = (e, t, typ) => { e.wies.unshift({ g: e.godz, t, typ }); if (e.wies.length > 24) e.wies.pop(); };
  const spojne = K => { const w = new Set(['komenda']), q = ['komenda']; while (q.length) { const a = q.pop(); K.forEach(x => { const b = x[0] === a ? x[1] : x[1] === a ? x[0] : null; if (b && !w.has(b)) { w.add(b); q.push(b); } }); } return w.size === WEZLY.length; };
  const OSOBY8 = { krawiec: { n: 'Benigno Salazar', r: 'krawiec', w: 'krawiec' }, pilar: { n: 'Doña Pilar', k: 1, r: 'czternaście zeszytów', w: 'ulica' }, radio: { n: 'Amaya Ruiz', k: 1, r: 'spikerka Radia Verana', w: 'ratusz' }, kurier: { n: '', r: 'świadek z kopertą', w: 'dworzec' }, kret: { n: '', r: 'zeznania z wydziału', w: 'hotel' }, lawa: { n: 'Hortensja Vidal', k: 1, r: 'przysięgła numer 4, wstała pierwsza', w: 'kosciol' }, chlopiec: { n: 'Mateo, lat 12', r: 'rozpoznał motocykl', w: 'targ' } };
  const osoba8 = (k, id) => Object.assign({ id }, OSOBY8[id], id === 'kurier' ? { n: nazwa(k.g.fl.kurier || 'nilo'), tw: k.g.fl.kurier || 'nilo' } : id === 'kret' ? (x => ({ n: nazwa(x), tw: x }))((((k.g.fl.krety || []).find(x => x.spos === 'rozmowa')) || { id: 'mirta' }).id) : null);
  function start8(k) {
    const f = k.g.fl; let K = MIASTO.K; for (let i = 0; i < 30; i++) { const x = tasuj(k, MIASTO.K).slice(2); if (spojne(x) && WYJSCIA.every(w => x.filter(q => q.includes(w)).length >= 2)) { K = x; break; } }
    const n = P(k, T.oblawa.patrole), skl = sklad(k).sort((a, b) => k.g.sekcja[b].zauf - k.g.sekcja[a].zauf).slice(0, n); for (const r of ['felipa', 'joao', 'tomek']) if (skl.length < n) skl.push(r);
    const st = wybierz(k, ['port', 'plaza', 'kasyno', 'hotel', 'latarnia', 'warsztat', 'targ']), roz = ['komenda', 'komenda', 'ratusz', 'komenda', 'ratusz', 'komenda']; const os = ['pilar', 'radio'].concat(f.krawiec === 'zyje' ? 'krawiec' : [], f.los === 'swiadek' ? 'kurier' : [], (f.krety || []).some(x => x.spos === 'rozmowa') ? 'kret' : []), kto = tasuj(k, os).sort((a, b) => (b === 'krawiec') - (a === 'krawiec')).slice(0, P(k, T.oblawa.sprawy)), g = [1, 5, 9, 13];
    k.g.e = { typ: 'oblawa', faza: 'oblawa', godz: 0, K, zamkniete: MIASTO.K.filter(x => !K.includes(x)), pat: skl.map((id, i) => ({ id, w: roz[i], cel: null, stoi: 0 })), zb: { w: st, plan: tasuj(k, Object.keys(ZALATWIA)).slice(0, 3), stop: 0, wyj: null }, S: f.kanal ? WEZLY.filter(w => !roz.slice(0, n).includes(w)) : WEZLY.filter(w => !roz.slice(0, n).includes(w) && odl8({ K }, st)[w] <= 2), blok: {}, blokLeft: P(k, T.oblawa.blokady), zalatwione: [], jawne: [], uc: P(k, T.oblawa.podworka), sprawy: tasuj(k, kto).map((id, i) => ({ id, g: g[i] + rzut(k, 0, 2), w: OSOBY8[id].w, st: 'cisza' })), cisza: 0, wies: [], kontakty: 0 };
    wiesc8(k.g.e, f.kanal ? 'Ktoś z wydziału zadzwonił do niego pierwszy. Nie wiadomo, gdzie jest.' : `Tomás Arce, „Sąsiad”. Ostatni raz widziany w nocy, okolica: ${PELNE[st]}.`, 'wazne');
  }
  START[8] = start8;
  function kieruj(k, i, w) { const e = k.g.e, p = e.pat && e.pat[i]; if (!trwa(k, ['oblawa']) || e.faza !== 'oblawa') return zle('Patrole wróciły do bazy.'); if (!p || !MIASTO.W[w]) return zle('Wskaż patrol i miejsce.'); p.cel = p.w === w ? null : w; return dobrze(p.cel ? `${nazwa(p.id)} jedzie: ${PELNE[w]}, ${KG.liczba(Math.ceil(odl8(e, p.w)[w] / (p.id === 'rosa' ? 2 : 1)))} godz.` : `${nazwa(p.id)} zostaje i obserwuje.`); }
  function blokada(k, w) { const e = k.g.e; if (!trwa(k, ['oblawa']) || e.faza !== 'oblawa') return zle('Nie ma już czego blokować.'); if (e.blokLeft < 1) return zle('Nie ma więcej barierek.'); if (!MIASTO.W[w] || e.blok[w] > e.godz) return zle('Tam już stoją barierki.'); e.blokLeft--; e.blok[w] = e.godz + 7; wiesc8(e, `${PELNE[w]}: blokada do ${zegar8(e.blok[w])}.`); return dobrze(`${PELNE[w]}: blokada na 7 godzin.`); }
  function ustap(k, i) { const e = k.g.e, s = e.sprawy && e.sprawy[i]; if (!trwa(k, ['oblawa']) || !s || s.st !== 'czeka') return zle('Nikt teraz nie dzwoni.'); s.st = 'uklad'; e.cisza = e.godz + 5; k.g.fl.uklady = (k.g.fl.uklady || 0) + 1; wiesc8(e, `Układ przez telefon: ${osoba8(k, s.id).n} może spać spokojnie. Radio milczy do ${zegar8(e.cisza)}.`, 'wazne'); return dobrze('„Dziękuję. Zawsze można się było z tobą dogadać, jeszcze na podwórku”.'); }
  function godzina(k) {
    const e = k.g.e; if (!trwa(k, ['oblawa']) || e.faza !== 'oblawa') return zle('Doba się skończyła.'); const z = e.zb, zaj = w => e.pat.some(p => p.w === w), zab = w => zaj(w) || e.blok[w] > e.godz, R = { ruchy: [], kontakt: 0 };
    for (const p of e.pat) { const od = p.w; for (let kr = 0; kr < (p.id === 'rosa' ? 2 : 1) && p.cel; kr++) { const D = odl8(e, p.cel), n = sas8(e, p.w).sort((a, b) => D[a] - D[b])[0]; if (n) p.w = n; if (p.w === p.cel) p.cel = null; } p.stoi = od === p.w ? p.stoi + 1 : 0; R.ruchy.push({ id: p.id, od, do: p.w }); }
    e.S = e.S.filter(s => !zaj(s) || s === z.w);
    const tu = e.pat.filter(p => p.w === z.w && !p.cel); let ucieka = 0; if (!tu.length && zaj(z.w)) { e.S = [z.w]; wiesc8(e, `${nazwa(e.pat.find(p => p.w === z.w).id)} mija go bez zatrzymywania: ${PELNE[z.w]}. Ukłonił się.`, 'wazne'); } if (tu.length) {
      R.kontakt = 1; e.kontakty++; const wolne = sas8(e, z.w).filter(w => !zab(w));
      if (!wolne.length || e.uc < tu.length) { e.faza = 'final'; e.S = [z.w]; wiesc8(e, `${PELNE[z.w]}: Tomás Arce podaje ręce do kajdanek i pyta o twoją matkę.`, 'dobre'); prot(k, `${zegar8(e.godz)}: ${PELNE[z.w]}. Tomás Arce zatrzymany.`); return dobrze('Zatrzymany.', { raport: R, zlapany: 1 }); }
      e.uc -= tu.length; const Dz = odl8(e, z.w), zas = WEZLY.filter(w => w !== z.w && !zab(w) && Dz[w] <= P(k, T.oblawa.skok)), dal = zas.filter(w => Dz[w] > 1 && !sas8(e, w).some(zaj)), nw = wybierz(k, dal.length ? dal : zas); wiesc8(e, `${PELNE[z.w]}: był tu przed chwilą. Uciekł motorynką przez podwórka. Podwórek, których nie znamy: ${e.uc}.`, 'wazne'); e.S = zas; z.w = nw; z.stop = 0; z.wyj = null; ucieka = 1;
    }
    const byl = z.w; if (!ucieka) {
      if (z.wyj === z.w && !zaj(z.w)) { KG.porazka(k, `${PELNE[z.w]}, ${zegar8(e.godz + 1)}. Tomás Arce wyjechał. Po tygodniu przyszła pocztówka z palmą: „Pozdrów ulicę. S.”`); return dobrze('', { raport: R, uciekl: 1 }); }
      {
        z.stop = 0; const D = odl8(e, z.w, w => (zab(w) ? 50 : 1 + sas8(e, w).filter(zaj).length * (0.5 + KG.POZIOMY[k.poz].nr * 0.25))), l = z.plan.length ? z.plan : WYJSCIA, cel = l.map(w => [w, D[w] + los(k) * 1.2]).sort((a, b) => a[1] - b[1])[0];
        if (cel[1] < 45) { const Dc = odl8(e, cel[0], w => (zab(w) ? 50 : 1 + sas8(e, w).filter(zaj).length * (0.5 + KG.POZIOMY[k.poz].nr * 0.25))), n = sas8(e, z.w).filter(w => !zab(w)).sort((a, b) => Dc[a] - Dc[b])[0]; if (n && z.w !== cel[0]) z.w = n; } else if (sas8(e, z.w).some(zaj)) { const n = sas8(e, z.w).filter(w => !zab(w)).sort((a, b) => sas8(e, a).filter(zaj).length - sas8(e, b).filter(zaj).length)[0]; if (n) z.w = n; }
        if (z.plan.includes(z.w)) { z.plan = z.plan.filter(w => w !== z.w); e.zalatwione.push({ w: z.w, g: e.godz }); z.stop = 1; } else z.wyj = !z.plan.length && WYJSCIA.includes(z.w) ? z.w : null;
      }
      const n = new Set(e.S); for (const s of e.S) for (const w of sas8(e, s)) if (!zab(w)) n.add(w); e.S = [...n].filter(s => !zaj(s)); if (!e.S.includes(z.w)) e.S.push(z.w);
      const sz = (e.cisza > e.godz ? 0 : P(k, T.oblawa.telefon) + (k.g.fl.prasa ? 0.1 : 0)), widok = e.pat.find(p => p.stoi > 0 && sas8(e, p.w).includes(z.w));
      if (widok && szansa(k, 0.7)) { e.S = [z.w]; wiesc8(e, `${nazwa(widok.id)}: „Widzę go. ${PELNE[z.w]}”.`, 'wazne'); } else if (szansa(k, sz)) { const kto = wybierz(k, ['Kelnerka', 'Taksówkarz', 'Ksiądz', 'Pani z psem', 'Chłopiec na rowerze', 'Listonosz', 'Fryzjer', 'Sprzedawca lodów']); if (szansa(k, 0.55)) { e.S = [z.w]; wiesc8(e, `${kto} dzwoni: „${PELNE[z.w]}, teraz”.`, 'wazne'); } else { e.S = [byl].concat(sas8(e, byl)).filter(s => s === z.w || !zab(s)); wiesc8(e, `${kto} dzwoni: „${PELNE[byl]}, przed godziną”.`, 'wazne'); } }
    }
    e.godz++; for (const q of e.zalatwione) if (!q.jawne && e.godz - q.g >= 2) { q.jawne = 1; wiesc8(e, `${PELNE[q.w]}: zniknęło: ${ZALATWIA[q.w]}. Był tu około ${zegar8(q.g)}.`); }
    e.sprawy.forEach(s => { const o = osoba8(k, s.id); if (s.st === 'cisza' && e.godz >= s.g) { s.st = 'czeka'; s.do = e.godz + P(k, T.oblawa.kwiaty); wiesc8(e, `Telefon. Jego głos: „${o.n}, ${PELNE[s.w]}. Ktoś tam idzie z kwiatami, będzie o ${zegar8(s.do)}”.`, 'zle'); } if (s.st === 'czeka' && zaj(s.w)) { s.st = 'ok'; wiesc8(e, `${o.n}: patrol pod drzwiami. Kwiaty zostają na schodach.`, 'dobre'); } else if (s.st === 'czeka' && e.godz >= s.do) { s.st = 'strata'; (k.g.fl.straty = k.g.fl.straty || []).push(s.id); if (s.id === 'krawiec') k.g.fl.krawiec = 'nie'; wiesc8(e, `${o.n}. Patrol nie zdążył.`, 'zle'); prot(k, `${o.n}: nikt nie zdążył.`); } });
    if (e.godz >= T.oblawa.godziny) KG.porazka(k, 'O 6:00 nakaz stracił ważność. Tomás Arce zjadł śniadanie w kawiarni naprzeciw komendy i zostawił napiwek.'); return dobrze('', { raport: R });
  }
  const LOSY = { sad: { n: 'Proces, jak każdy inny', op: 'Pełny wyrok. Dowody zebrane bez nakazu wrócą w apelacji.' }, ugoda: { n: 'Ugoda za listę nazwisk', op: 'Krótszy wyrok. Lista wskaże ludzi w ministerstwie.' }, ulica: { n: 'Otworzyć drzwi od podwórka', op: 'Zniknie na zawsze. Zostawi zeszyt z rachunkami trzech rodzin.' } };
  const doOchrony = k => { const f = k.g.fl, st = f.straty || [], l = ['krawiec', 'pilar', 'radio'].concat(f.los === 'swiadek' ? 'kurier' : [], (f.krety || []).some(x => x.spos === 'rozmowa') ? 'kret' : [], 'lawa', 'chlopiec').filter(id => !st.includes(id)).slice(0, 5); return l.map(id => osoba8(k, id)); };
  function zamknij(k, los8, kto) {
    const e = k.g.e; if (!trwa(k, ['oblawa']) || e.faza !== 'final') return zle('Najpierw trzeba go zatrzymać.'); if (!LOSY[los8]) return zle('Zdecyduj, co z Tomásem Arce.'); const l = doOchrony(k).map(o => o.id), ile = Math.min(3, l.length); if (!Array.isArray(kto) || new Set(kto).size !== ile || kto.some(x => !l.includes(x))) return zle(`Wybierz ${ile} osoby do programu ochrony.`);
    const f = k.g.fl; f.koniec = los8; f.chronieni = kto.slice(); f.bez = l.filter(x => !kto.includes(x)); const str = (f.straty || []).length, g = e.godz + 1; KG.wygrana(k, g <= 8 && !str ? 3 : g <= 14 && str <= 1 ? 2 : 1, `Zajęło to ${g} ${KG.odmiana(g, 'godzinę', 'godziny', 'godzin')}. ${str ? `Kogo zabrakło: ${f.straty.map(x => osoba8(k, x).n).join(', ')}.` : 'Nikogo nie zabrakło.'}`); return dobrze('');
  }
  function bot8(k) {
    const e = k.g.e; for (let i = 0; i < 40 && !k.wynik && e.faza === 'oblawa'; i++) {
      const wolni = new Set(e.pat.map((_, j) => j)), O = e.pat.map(p => odl8(e, p.w)), naj = w => [...wolni].sort((a, b) => O[a][w] - O[b][w])[0], g = e.godz, zal = e.zalatwione.filter(q => q.jawne).length;
      e.sprawy.forEach((s, j) => { if (s.st !== 'czeka') return; const p = naj(s.w); if (p === undefined) return; const cz = O[p][s.w] / (e.pat[p].id === 'rosa' ? 2 : 1); if (g + cz <= s.do) { wolni.delete(p); kieruj(k, p, s.w); } else ustap(k, j); });
      const wyj = WYJSCIA.map(w => [w, Math.min(...e.S.map(s => odl8(e, s)[w]))]).sort((a, b) => a[1] - b[1]); if ((zal >= 2 || g >= 7) && e.blokLeft) { const w = wyj.find(([x, d]) => !(e.blok[x] > g + 1) && d <= 2 && !e.pat.some(p => p.w === x)); if (w) blokada(k, w[0]); }
      if (zal >= 2 || g >= 9) { const w = wyj.find(([x]) => !(e.blok[x] > g + 1)); if (w && wolni.size > 2) { const p = naj(w[0]); wolni.delete(p); kieruj(k, p, w[0]); } }
      // reszta: kto najbliżej możliwego miejsca, idzie tam; kolejni zamykają sąsiednie przejścia
      const Oc = {}; for (const s of e.S) Oc[s] = (Oc[s] || 0) + 1.2 + (ZALATWIA[s] && !e.zalatwione.some(q => q.jawne && q.w === s) ? 0.9 : 0); if (e.S.length <= 4) for (const s of e.S) for (const w of sas8(e, s)) Oc[w] = (Oc[w] || 0) + (e.S.includes(w) ? 0.4 : 0.8);
      while (wolni.size && Object.keys(Oc).length) { let best = null; for (const p of wolni) for (const w in Oc) { const s = Oc[w] - O[p][w] * 0.45 / (e.pat[p].id === 'rosa' ? 2 : 1) + los(k) * 0.05; if (!best || s > best[0]) best = [s, p, w]; } wolni.delete(best[1]); kieruj(k, best[1], best[2]); delete Oc[best[2]]; } godzina(k);
    }
    if (e.faza === 'final' && !k.wynik) zamknij(k, (k.g.fl.nielegWSadzie || 0) > 1 ? 'ugoda' : wybierz(k, ['sad', 'ugoda', 'ulica']), doOchrony(k).slice(0, 3).map(o => o.id));
  }

  // ==== Cele, zakończenia, spis ====================================================================================================================================================
  function cele(k) {
    const e = k.g.e, wyg = !!(k.wynik && k.wynik.wygrana), czas = (t, j, n, co) => ({ t, tekst: `${Math.min(j, n)} z ${n}${co ? ' ' + co : ''}`, p: Math.min(1, j / n), ok: wyg, zle: !wyg && j >= n - 1 }); if (!e) { const c = (t, n) => ({ t, jest: 0, cel: n, ok: false }); return ({ 2: [c('Twarze potwierdzone w schemacie', 7)], 4: [c('Opowieści krawca (do zeznania)', 3)], 6: Object.keys(RODZINY).map(r => c(`Dowody: ${RODZINY[r].n}`, P(k, T.cien.cel))), 7: [c('Głosy „winny” w ławie', P(k, T.proces.glosy))] }[k.nr] || []).concat(c('Formularze do wypełnienia', k.g.formy.length || 1)); }
    if (e.typ === 'obs') return [{ t: 'Zobaczone przekazania kopert', jest: e.prze.length, cel: e.cel, ok: e.prze.length >= e.cel }, { t: 'Kurier zatrzymany z kopertą', jest: e.zatrz ? 1 : 0, cel: 1, ok: !!e.zatrz }, czas('Doba', e.dzien, e.dni)];
    if (e.typ === 'schemat') return [{ t: 'Twarze potwierdzone w schemacie', jest: e.potw.length, cel: 7, ok: e.potw.length === 7 }, { t: 'Wizyty u prokuratorki', tekst: `zostało: ${e.proby}`, p: e.proby / P(k, T.schemat.proby), ok: wyg, zle: !wyg && e.proby < 2 }, czas('Doba', e.dzien, e.dni)];
    if (e.typ === 'sad') { const g = e.lawa.length ? glosy(e) : 0, u = udowodnione(e).length; return [{ t: 'Głosy „winny” w ławie', jest: g, cel: e.potrzeba, ok: g >= e.potrzeba }, { t: 'Udowodnione zarzuty', jest: u, cel: e.zar.length, ok: u >= e.zar.length }, e.duzy ? czas('Dzień procesu', e.dzien, 3) : czas('Posiedzenie', e.runda, e.rund)]; }
    if (e.typ === 'droga') { const d = odl4(e, e.fin); return [{ t: 'Odcinki do Ciudad Alta', tekst: String(d[e.pos]), p: 1 - d[e.pos] / Math.max(1, d[0]), ok: e.pos === e.fin }, { t: 'Opowieści krawca (do zeznania)', jest: e.frag, cel: 3, ok: e.frag >= 3 }, czas('Tura', e.tura, e.tury)]; }
    if (e.typ === 'przeciek') { const z = e.wsk.filter(w => w.ok).length; return [{ t: 'Znalezione przecieki', jest: z, cel: e.ile, ok: z >= e.ile }, { t: 'Udane akcje', jest: e.akcje, cel: e.cel, ok: e.akcje >= e.cel }, czas('Doba', e.dzien, e.dni)]; }
    if (e.typ === 'cien') return Object.keys(RODZINY).map(r => ({ t: `Dowody: ${RODZINY[r].n}`, jest: e.dow[r], cel: e.cel, ok: e.dow[r] >= e.cel })).concat(czas('Doba', e.dzien, e.dni), { t: 'Rany', tekst: `${e.rany} z ${e.zycie}`, p: e.rany / e.zycie, ok: wyg, zle: e.rany >= e.zycie - 1 });
    const str = e.sprawy.filter(s => s.st === 'strata').length; return [{ t: 'Tomás Arce, „Sąsiad”', tekst: e.faza === 'final' ? 'zatrzymany' : 'na wolności', p: e.faza === 'final' ? 1 : 0, ok: e.faza === 'final' }, { t: 'Ludzie, którym grozi', tekst: str ? `straceni: ${str}` : 'wszyscy cali', p: str ? 0.3 : 1, ok: !str, zle: !!str }, { t: 'Podwórka, którymi ucieknie', tekst: String(e.uc), p: 1 - e.uc / P(k, T.oblawa.podworka), ok: !e.uc }, czas('Godzina', Math.min(24, e.godz + 1), 24)];
  }
  function epilog(k) {
    const f = k.g.fl, nieleg = f.nielegWSadzie || 0, chr = f.chronieni || [], str = f.straty || [], L = [], jest = id => chr.includes(id), szef = RODZINY[f.szef || 'quiroga'].szef;
    if (f.koniec === 'sad' && nieleg >= 2) L.push(`„Wyrok z gwiazdką”. Tomás Arce dostał dwadzieścia lat, a po apelacji siedem, bo sąd policzył taśmy nagrane bez nakazu. Naliczył ich ${nieleg}. ${szef} złożył taki sam wniosek i czeka na taki sam wynik.`);
    else if (f.koniec === 'sad') L.push('„Czysta sprawa”. Tomás Arce dostał dwadzieścia lat, a obrona nie znalazła w aktach ani jednej dziury poza tą po kawie. Sędzia kazał je oprawić.');
    else if (f.koniec === 'ugoda') L.push(`„Lista”. Tomás Arce dostał sześć lat i ładną czcionkę w ugodzie. Na liście było jedenaście nazwisk z ministerstwa. Dziewięć podało się do dymisji przed obiadem, dwa po deserze.${nieleg >= 2 ? ' Taśm bez nakazu nikt już nie sprawdzał. Wszystkim to odpowiadało.' : ''}`);
    else L.push('„Podwórko”. Drzwi od podwórka zostały otwarte i Tomás Arce z nich skorzystał. Zeszyt z rachunkami trzech rodzin leżał na schodach. W Costa Verana mówią, że uciekł. Ty wiesz którędy.');
    if (str.length) L.push(`Na ścianie w piwnicy wisi ${KG.odmiana(str.length, 'jedna fotografia', 'kilka fotografii', 'kilka fotografii')}: ${str.map(x => osoba8(k, x).n).join(', ')}. Nikt nie wiesza na tej ścianie nic innego.`);
    if (!str.includes('krawiec')) L.push(jest('krawiec') ? `Krawiec szyje teraz w mieście, którego nazwy nie znamy. Przysłał ci płaszcz. Pasuje, choć nikt nie brał miary.${f.kot ? ' Na podszewce jest sierść Naparstka.' : ' Naparstek mieszka dalej w szufladzie na literę N.'}` : 'Krawiec odmówił wyjazdu, bo miejsce w programie dostał kto inny. Szyje dalej przy otwartym oknie. Codziennie ktoś z sekcji przychodzi skrócić spodnie.');
    if (f.los === 'swiadek' && !str.includes('kurier')) L.push(`${nazwa(f.kurier)} ${jest('kurier') ? 'ma nowe nazwisko i stary rower' : 'zmienia adres co miesiąc, na własny koszt'}.`); else if (f.los === 'areszt') L.push(`${nazwa(f.kurier)}: dwa lata, wyjście po czternastu miesiącach, praca na poczcie. Koperty nosi terminowo.`); else if (f.los === 'wolny') L.push(`${nazwa(f.kurier)} do dziś nie wie, kto mu wtedy otworzył tylne wyjście.`);
    for (const [i, x] of (f.krety || []).entries()) if (i && f.krety[0].spos === x.spos) L.push(`${nazwa(x.id)}: to samo, tylko ${x.spos === 'areszt' ? 'w sąsiedniej celi' : x.spos === 'rozmowa' ? 'kartka jest podpisana' : 'plotki są lepsze'}.`); else L.push(x.spos === 'areszt' ? `${nazwa(x.id)}: wyrok, a w archiwum teczka, do której nikt nie zagląda.` : x.spos === 'rozmowa' ? `${nazwa(x.id)}: zeznania, zwrócona legitymacja, kartka na święta. Bez podpisu, ale charakter pisma znasz.` : `${nazwa(x.id)}: do dziś dostaje od nas plotki i do dziś je przekazuje. Nikt nie ma serca powiedzieć, że sprawa jest zamknięta.`);
    if (f.skrzywdzeni && f.skrzywdzeni.length) L.push(`Przeprosiny do osób niesłusznie oskarżonych (${f.skrzywdzeni.map(nazwa).join(', ')}) wróciły nieotwarte.`); if (f.uklady) L.push('O układzie zawartym przez telefon wie tylko taśma. Taśma leży u ciebie.'); if (f.wyrok3 === 'ugoda') L.push(`${nazwa(f.osk || 'octavio')} z pierwszego procesu wyszedł z więzienia w dniu, gdy zamykano akta.`.replace('wyszedł', osoba(f.osk).k ? 'wyszła' : 'wyszedł'));
    L.push('Ulica Pomarańczowa numer 14 stoi pusta. Biurko nadal nie ma nogi. Podparto je kodeksem karnym, tom drugi.'); return L.join(' ');
  }
  const BOTY = { 1: bot1, 2: bot2, 3: botSad, 4: bot4, 5: bot5, 6: bot6, 7: botSad, 8: bot8 };

  KG.gra('pogromca', {
    nowa(k) { const s = { zm: 0, dosw: 0, zauf: 4, jest: 1 }; k.g = { fl: { nielegalne: 0, nielegWSadzie: 0 }, sekcja: { elena: Object.assign({}, s), paco: Object.assign({}, s), rosa: Object.assign({}, s) }, dow: [], formy: [], prot: [], nrDow: 0, e: null }; },
    zacznij(k) {
      const f = k.g.fl; k.g.e = null; k.g.prot = []; if (k.nr === 2) { f.kurier = f.kurier || 'nilo'; f.zna = f.zna || []; } if (k.nr > 1) for (const id of sklad(k)) k.g.sekcja[id].dosw = Math.min(4, k.g.sekcja[id].dosw + 1);
      if (k.nr === 5) { f.osk = f.osk || 'octavio'; if (f.krawiec !== 'zyje') f.krawiec = 'zyje'; } if (k.nr === 7 && !f.rodz) f.rodz = { quiroga: 5, montes: 5, halcones: 5 }; if (k.nr === 8) f.straty = [];
      k.g.formy = { 2: ['kurier', 'nowa'], 4: ['eskorta', 'kot'], 6: ['prasa'], 7: ['szef'] }[k.nr] || []; if (k.nr === 1) start1(k); else if (!k.g.formy.length) START[k.nr](k);
    },
    cele, epilog,
    bot(k) { for (let i = 0; i < 6 && k.g.formy.length; i++) { const F = forma(k), id = F.id; wypelnij(k, id === 'szef' ? Object.keys(RODZINY).map((r, j) => [j, k.g.fl.rodz[r]]).sort((a, b) => b[1] - a[1])[0][0] : rzut(k, 0, F.opc.length - 1)); } BOTY[k.nr](k); },
    kontrola(k) {
      const e = k.g.e; if (!e) return 'brak planszy'; if (e.typ === 'sad' && e.lawa.length && e.lawa.length !== 12) return `ława liczy ${e.lawa.length}`; if (e.typ === 'sad' && e.lawa.some(j => j.p < 0 || j.p > 10)) return 'przekonanie poza skalą'; if (e.typ === 'droga' && (e.spok < 0 || e.pal < 0 || e.och < 0)) return 'zapas poniżej zera';
      if (e.typ === 'cien' && e.dzien > e.dni + 1) return 'za długo'; if (Object.values(k.g.sekcja).some(s => s.zm < 0 || s.zm > 90)) return 'zmęczenie poza skalą'; return null;
    },
    // ruchy gracza
    forma, wypelnij, postaw, zasadzka, kawa, zeszyt, furgonetka: wozObs, doba, podsluch, nakaz, wpisz, zanies, doTeczki, zamknijTeczke, zapytaj, skresl, zaprzysiegnij, zagraj, oddajGlos, odpowiedz, ugoda, mowa, nocna, swit, wytknij, koniecKrzyz, jedz, telefon4, radiowoz, przydziel, konto, doba5, wskaz, trasa6, warta6, doba6, kieruj, blokada, ustap, godzina, zamknij,
    // odczyty dla ekranu
    dyzury, sklad, nazwa, osoba, wplyw, zdarzenie: k => ZDARZENIA[k.g.e.zd], wiem, podparcie, udowodnione, glosy, reakcja, kosztD, najslabszy, sasiedzi, dobaNotatki, ruchy4, odl4, sas4, dzien4, ryzyko6, straz6, zada6, sas8, odl8, osoba8, doOchrony, zegar8, naDobe,
    MIEJSCA, PELNE, PORY, SEKCJA, WYDZIAL, PODEJRZANI, PSEUDO, NAD, PSY, RODZINY, RODZ, RODZAJE, ZARZUTY, TECH, OBRONA, ADWOKACI, POWODY, PYTANIA, TONY, NOC, SPOSOBY, LOSY, DROGI, MIASTO, WYJSCIA, ZALATWIA, WINA, T, P
  });
})(typeof window !== 'undefined' ? window : globalThis);
