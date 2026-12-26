// Język kroniki (etap 21): polski albo angielski, przełączany przyciskiem PL / EN na pasku (zapamiętany w przeglądarce).
//   • napisy interfejsu odtwarzacza – słownik SLOWA (polski tekst → angielski),
//   • treść kroniki – pole "en" w kroku i w całej kronice: { "en": { "tytul": "…", "tekst": "…" } }; czego brak, zostaje po polsku,
//   • daty – zamieniane same („1–3 września 1939 r.” → „1–3 September 1939”).
const KLUCZ = 'studio:kronika-jezyk';
let jezyk = 'pl';
export const jezykTeraz = () => jezyk;
export const zapamietanyJezyk = () => { try { return localStorage.getItem(KLUCZ) === 'en' ? 'en' : 'pl'; } catch { return 'pl'; } };
export function ustawJezyk(j, zapamietaj = false) {
  jezyk = j === 'en' ? 'en' : 'pl';
  if (zapamietaj) { try { localStorage.setItem(KLUCZ, jezyk); } catch { /* bez pamięci przeglądarki */ } }
}
const SLOWA = {
  "pl": "en",
  "Karta pracy": "Worksheet",
  "Zadania do tej kroniki do wydrukowania, z kluczem odpowiedzi.": "Printable tasks for this chronicle, with an answer key.",
  "Dalej": "Next",
  "Dobrze!": "Correct!",
  "Gotowe!": "Done!",
  "Komentarz historyka": "Historian's comment",
  "Pytanie do widza": "Question for the viewer",
  "Miejsce": "Place",
  "Na swoim miejscu": "In the right place",
  "Najlepszy wynik": "Best score",
  "Nie tym razem.": "Not this time.",
  "Niżej": "Down",
  "Wyżej": "Up",
  "Pokaż dobrą kolejność": "Show the right order",
  "Pomiń": "Skip",
  "Popraw": "Try to fix it",
  "Sprawdź": "Check",
  "Spróbuj jeszcze raz": "Try again",
  "Jeszcze raz": "Again",
  "Twój wynik": "Your score",
  "Za pierwszym razem": "First try",
  "Źródło": "Source",
  "Źródła": "Sources",
  "Źródła i rozbieżności": "Sources and discrepancies",
  "Rozbieżności:": "Discrepancies:",
  "Data": "Date",
  "Drukuj": "Print",
  "Imię i nazwisko": "Name",
  "Klasa": "Class",
  "Klucz odpowiedzi": "Answer key",
  "Klucz odpowiedzi jest na ostatniej stronie.": "The answer key is on the last page.",
  "Następna": "Next",
  "Notatki": "Notes",
  "Notatki dla prowadzącego": "Teacher's notes",
  "Do tej sceny nie ma notatki.": "There is no note for this scene.",
  "Odpowiedz własnymi słowami.": "Answer in your own words.",
  "odpowiedzi otwarte": "open answers",
  "Osobne okno – na ekran, którego nie widzi klasa": "Separate window, for a screen the class cannot see",
  "Pokaż albo schowaj (N)": "Show or hide (N)",
  "Ponumeruj wydarzenia od najwcześniejszego do ostatniego. Dopisz daty, które pamiętasz.": "Number the events from the earliest to the latest. Add the dates you remember.",
  "Połącz pojęcia z objaśnieniami: wpisz literę obok pojęcia.": "Match the terms with their explanations: write the letter next to the term.",
  "Przeglądarka zablokowała nowe okno – zezwól na wyskakujące okna": "The browser blocked a new window. Please allow pop-ups.",
  "Scena": "Scene",
  "Ta kronika nie ma pytań ani gier, z których powstaje karta pracy.": "This chronicle has no questions or games to make a worksheet from.",
  "Wpisz nazwy obok numerów z mapy.": "Write the names next to the numbers from the map.",
  "Zaznacz poprawną odpowiedź.": "Mark the correct answer.",
  "Quiz": "Quiz",
  "pytanie": "question",
  "z": "of",
  "Następne pytanie": "Next question",
  "Wynik": "Result",
  "Gra na mapie": "Map game",
  "Przeciągnij nazwy na właściwe miejsca.": "Drag the names to the right places.",
  "Ułóż wydarzenia od najwcześniejszego.": "Arrange the events from the earliest.",
  "Co było pierwsze?": "What came first?",
  "Wydarzenie": "Event",
  "Ruch wojsk": "Troop movement",
  "Obszar": "Area",
  "Linia na mapie": "Line on the map",
  "Zdjęcie": "Photograph",
  "Film": "Film",
  "Nagranie archiwalne": "Archive recording",
  "Nagranie": "Recording",
  "Zakład przemysłowy lub złoże": "Industrial plant or deposit",
  "Obiekt": "Object",
  "Strona": "Side",
  "Państwa": "Countries",
  "Zależność": "Dependency",
  "Brak opisu.": "No description.",
  "strona pliku": "file page",
  "Następna kronika": "Next chronicle",
  "Oglądaj": "Watch",
  "Wznowienie kroniki": "Resume the chronicle",
  "Którą wersję chcesz obejrzeć?": "Which version would you like to watch?",
  "Oglądaj dalej": "Continue",
  "Od początku": "From the start",
  "Cała kronika": "Full chronicle",
  "Wersja skrócona": "Short version",
  "Zamknij": "Close",
  "Zamknij (Esc)": "Close (Esc)",
  "Kronika": "Chronicle",
  "Poprzednia scena (←)": "Previous scene (←)",
  "Następna scena (→)": "Next scene (→)",
  "Odtwórz / wstrzymaj (spacja)": "Play / pause (space)",
  "Odtwórz (spacja)": "Play (space)",
  "Wstrzymaj (spacja)": "Pause (space)",
  "Rozdziały": "Chapters",
  "Rozdziały kroniki": "Chapters of the chronicle",
  "Wycisz muzykę": "Mute music",
  "Włącz muzykę": "Unmute music",
  "Głośność muzyki": "Music volume",
  "Ustawienia kroniki": "Chronicle settings",
  "Kopiuj link do tej sceny": "Copy a link to this scene",
  "Pełny ekran": "Full screen",
  "Wyjdź z pełnego ekranu": "Exit full screen",
  "Zakończ kronikę": "Close the chronicle",
  "Kliknij, żeby przejść do sceny": "Click to go to a scene",
  "Lektor": "Narrator",
  "Prędkość": "Speed",
  "normalnie": "normal",
  "Bez lektora": "No narrator",
  "domyślny": "default",
  "Nagrany lektor": "Recorded narrator",
  "Ta przeglądarka nie ma polskiego głosu. Najwięcej głosów ma Microsoft Edge.": "This browser has no suitable voice. Microsoft Edge has the most voices.",
  "Lektor włączony – od następnej sceny": "Narrator on from the next scene",
  "Lektor wyłączony": "Narrator off",
  "Zdjęcia w sepii": "Photographs in sepia",
  "Zdjęcia bez sepii": "Photographs without sepia",
  "Oś wydarzeń włączona": "Timeline on",
  "Oś wydarzeń ukryta": "Timeline hidden",
  "Ukryj oś wydarzeń": "Hide the timeline",
  "Pokaż oś wydarzeń": "Show the timeline",
  "Opis obiektu": "Object description",
  "Sepia: włączona (kliknij, żeby wyłączyć)": "Sepia: on (click to turn off)",
  "Sepia: stary, brązowy odcień zdjęć": "Sepia: an old, brown tone for photographs",
  "Wyłącz efekty dźwiękowe": "Turn sound effects off",
  "Włącz efekty dźwiękowe": "Turn sound effects on",
  "Lektor: włączony (kliknij, żeby zmienić głos albo wyłączyć)": "Narrator: on (click to change the voice or turn it off)",
  "Lektor: wyłączony (kliknij, żeby wybrać głos)": "Narrator: off (click to choose a voice)",
  "Przeglądarka nie pozwoliła na pełny ekran": "The browser did not allow full screen",
  "Wersja skrócona (kliknij, żeby oglądać wszystkie sceny)": "Short version (click to watch every scene)",
  "Wszystkie sceny": "All scenes",
  "Przygotowanie…": "Preparing…",
  "Kronika czeka na odpowiedź": "Waiting for your answer",
  "Tryb lekcji: klik w mapę, spacja albo → – następna scena": "Lesson mode: click the map, press space or → for the next scene",
  "Wstrzymano – ▶ albo spacja, żeby wznowić": "Paused. ▶ or space to resume",
  "Powrót do kroniki…": "Back to the chronicle…",
  "Wstrzymano – wznowienie za 5 s": "Paused. Resuming in 5 s",
  "Koniec kroniki – ↺ od początku albo ✕": "The end. ↺ from the start or ✕",
  "Wstrzymano – wybierz rozdział albo zamknij listę": "Paused. Choose a chapter or close the list",
  "Wstrzymano – wybierz lektora albo zamknij listę": "Paused. Choose a narrator or close the list",
  "Wstrzymano – wróci 5 s po zamknięciu ustawień": "Paused. Resumes 5 s after you close settings",
  "Wstrzymano – wróci 5 s po zamknięciu opisu": "Paused. Resumes 5 s after you close the description",
  "Kliknij, żeby przeczytać cały opis": "Click to read the full description",
  "Kronika gra mimo ruchu myszki": "Keep playing when the mouse moves",
  "Włączone: ruch myszki nie zatrzymuje kroniki. Zatrzyma ją klik w mapę, spacja albo przycisk pauzy.": "On: moving the mouse does not pause the chronicle. A click on the map, space or the pause button does.",
  "Efekty na mapie": "Map effects",
  "Śnieg, rozbłyski, reflektor i zaciskające się okrążenia.": "Snow, flashes, a spotlight and closing encirclements.",
  "Liczby i zakłady na mapie": "Figures and industry on the map",
  "Licznik ludności zajętych ziem oraz znaki kopalń i fabryk.": "Population of the occupied lands and symbols of mines and factories.",
  "Pytania i gry": "Questions and games",
  "Kronika zatrzymuje się na pytaniach do widza, quizie i grach na mapie.": "The chronicle stops for questions, the quiz and map games.",
  "Tryb lekcji": "Lesson mode",
  "Następna scena dopiero po kliknięciu, spacji albo →. Widać notatki dla prowadzącego.": "The next scene starts only after a click, space or →. Teacher's notes are shown.",
  "linia przybliżona": "approximate line",
  "Linia frontu": "Front line",
  "Nacjonaliści generała Franco": "General Franco’s Nationalists",
  "Armia Czerwona": "Red Army",
  "Grecja": "Greece",
  "Wielka Brytania i sojusznicy": "Britain and allies",
  "Alianci zachodni": "Western Allies",
  "Armia Czerwona i sojusznicy": "Red Army and allies",
  "Oś (Niemcy i Włochy)": "Axis (Germany and Italy)",
  "Alianci": "Allies",
  "Brytyjczycy na Madagaskarze": "The British on Madagascar",
  "Komuniści": "Communists",
  "Japonia": "Japan",
  "Austro-Węgry, Niemcy i Bułgaria": "Austria-Hungary, Germany and Bulgaria",
  "Wielka Brytania, Rosja i powstańcy arabscy": "Britain, Russia and the Arab rebels",
  "Niemcy, Austro-Węgry i Bułgaria": "Germany, Austria-Hungary and Bulgaria",
  "Austro-Węgry i Niemcy": "Austria-Hungary and Germany",
  "Niemcy i Austro-Węgry": "Germany and Austria-Hungary",
  "Rosja": "Russia",
  "Koalicja": "Coalition",
  "Irak": "Iraq",
  "Izrael": "Israel",
  "Ziemie zajęte przez Izrael": "Land taken by Israel",
  "Korea Północna i Chiny": "North Korea and China",
  "Zasięg Japonii": "Japanese advance",
  "Państwo Islamskie": "Islamic State",
  "Biali i ich sojusznicy": "The Whites and their allies",
  "Opozycja syryjska": "Syrian opposition",
  "Wietnam Północny i Viet Cong": "North Vietnam and the Viet Cong",
  "Ludność zajętych ziem": "Population of the occupied lands",
  "ludność wg spisu z 1931 r.": "population according to the 1931 census",
  "ludność wg spisu z 1939 r.": "population according to the 1939 census",
  "zakład lub złoże": "plant or deposit",
  "zajęte": "occupied",
  "Niemcy": "Germany",
  "Niemcy i sojusznicy": "Germany and allies",
  "Polska": "Poland",
  "ZSRR": "USSR",
  "Wielka Brytania": "Britain",
  "Francja": "France",
  "Słowacja": "Slovakia",
  "Włochy": "Italy",
  "Rumunia": "Romania",
  "Węgry": "Hungary",
  "Finlandia": "Finland",
  "Siły zbrojne (COW)": "Armed forces (COW)",
  "Siły zbrojne (Harrison, źródła krajowe)": "Armed forces (Harrison, national sources)",
  "Samoloty pierwszej linii": "Front-line aircraft",
  "Czołgi": "Tanks",
  "Artyleria": "Artillery",
  "Zabici i zaginieni": "Killed and missing",
  "Ranni": "Wounded",
  "PKB": "GDP",
  "Ludność": "Population",
  "Produkcja stali": "Steel output",
  "Wydobycie ropy": "Oil output",
  "brak danych": "no data",
  "Brak danych do wykresu.": "No data for the chart.",
  "Policzone z przybliżonej linii frontu.": "Calculated from the approximate front line.",
  "Złap linię i przesuń ją": "Grab the line and move it",
  "Tymczasem…": "Meanwhile…",
  "Autor": "Author",
  "Zdjęcia, dokumenty i filmy": "Photographs, documents and films",
  "Portrety": "Portraits",
  "Nagrania archiwalne": "Archive recordings",
  "Cytaty i prasa": "Quotations and press",
  "Front, granice i plany": "Front, borders and plans",
  "Liczby i dane": "Figures and data",
  "Porównania państw": "Country comparisons",
  "Muzyka": "Music",
  "Muzyka tworzona na żywo przez kronikę (Terra Historica)": "Music generated live by the chronicle (Terra Historica)",
  "Potencjał państw w wojnie 1939–1943 (dane mapy)": "War potential of the countries, 1939–1943 (map data)",
  "Zmień język": "Change language",
  "dzień wojny": "day of the war",
  "dzień wojny z ZSRR": "day of the war with the USSR",
  "Zagłębie węglowe: Górny Śląsk i Dąbrowa": "Coalfield: Upper Silesia and Dąbrowa",
  "Huty Górnego Śląska": "Steelworks of Upper Silesia",
  "Huta Częstochowa": "Częstochowa steelworks",
  "Huta Ostrowiec": "Ostrowiec steelworks",
  "Zakłady Starachowickie (działa)": "Starachowice works (guns)",
  "Łódzki okręg włókienniczy": "Łódź textile district",
  "Zakłady lniarskie w Żyrardowie": "Żyrardów linen mills",
  "Zakłady Cegielskiego w Poznaniu": "Cegielski works in Poznań",
  "Zakłady Azotowe w Mościcach": "Nitrogen works in Mościce",
  "Stocznia Gdynia": "Gdynia shipyard",
  "Ropa Borysławia i Drohobycza": "Oil of Borysław and Drohobycz",
  "Gaz ziemny Daszawy": "Natural gas of Daszawa",
  "Sole potasowe Kałusza i Stebnika": "Potash of Kałusz and Stebnik",
  "Kopalnia soli w Wieliczce": "Wieliczka salt mine",
  "Cynk i ołów Olkusza": "Zinc and lead of Olkusz",
  "Ruda żelaza Krzywego Rogu": "Iron ore of Kryvyi Rih",
  "Mangan Nikopola": "Manganese of Nikopol",
  "Zagłębie Donieckie (Donbas)": "Donets coalfield (Donbas)",
  "Huta w Stalino (dziś Donieck)": "Steelworks in Stalino (now Donetsk)",
  "Huta w Makiejewce": "Steelworks in Makiivka",
  "Huta w Jenakijewie": "Steelworks in Yenakiieve",
  "Huta w Alczewsku": "Steelworks in Alchevsk",
  "Huty Mariupola (Azowstal, im. Iljicza)": "Steelworks of Mariupol (Azovstal, Ilyich)",
  "Zaporiżstal i huta aluminium w Zaporożu": "Zaporizhstal and the aluminium works in Zaporizhzhia",
  "Huty Dniepropietrowska": "Steelworks of Dnipropetrovsk",
  "Huta w Dnieprodzierżyńsku": "Steelworks in Dniprodzerzhynsk",
  "Huta w Krzywym Rogu": "Steelworks in Kryvyi Rih",
  "Huta w Taganrogu": "Steelworks in Taganrog",
  "Fabryki Charkowa (traktory, turbiny)": "Factories of Kharkiv (tractors, turbines)",
  "Fabryka maszyn w Kramatorsku": "Machine works in Kramatorsk",
  "Fabryka lokomotyw w Woroszyłowgradzie (Ługańsk)": "Locomotive works in Voroshilovgrad (Luhansk)",
  "Fabryka maszyn w Bieżycy (Briańsk)": "Machine works in Bezhitsa (Bryansk)",
  "Gomsielmasz w Homlu": "Gomselmash in Gomel",
  "Zakłady im. Frunzego w Sumach": "Frunze works in Sumy",
  "Ruda żelaza Kerczu": "Iron ore of Kerch",
  "Łupki naftowe Estonii": "Oil shale of Estonia",
  "Fabryki Rygi (wagony, VEF)": "Factories of Riga (railway cars, VEF)",
  "Zagłębie Podmoskiewskie (Tuła)": "Moscow coal basin (Tula)",
  "Fabryka wagonów w Kalininie (Twer)": "Railway car works in Kalinin (Tver)",
  "Zakłady chemiczne w Stalinogorsku": "Chemical works in Stalinogorsk",
  "Zakłady Leningradu („Elektrosiła”, LMZ)": "Leningrad works (Elektrosila, LMZ)",
  "Fabryki Moskwy (ZiS, „Sierp i Mołot”)": "Moscow factories (ZiS, Hammer and Sickle)",
  "Fabryka lokomotyw w Kołomnie": "Locomotive works in Kolomna",
  "Boksyty Tichwina": "Bauxite of Tikhvin",
  "Rostsielmasz (Rostów nad Donem)": "Rostselmash (Rostov-on-Don)",
  "Wisła": "Vistula",
  "Bug": "Bug",
  "Dniepr": "Dnieper",
  "Dźwina": "Daugava",
  "Oś i jej sojusznicy": "The Axis and its allies",
  "Wiaczesław Mołotow": "Vyacheslav Molotov",
  "Co by było, gdyby…": "What if…",
  "plan, który się nie spełnił": "a plan that did not come true",
  "kampania wrześniowa": "September Campaign",
  "Niemcy: tylko front wschodni; ZSRR: razem z jeńcami i zgonami pozabojowymi": "Germany: eastern front only; USSR: including prisoners and non-combat deaths",
  "Ludność powiatów (spis 1931)": "Population of counties (1931 census)",
  "Ludność obwodów ZSRR (spis 1939)": "Population of Soviet regions (1939 census)",
  "Ludność okręgu białostockiego (spis 1931)": "Population of the Białystok district (1931 census)",
  "Zakłady i złoża": "Plants and deposits",
  "opisy mapy Terra Historica": "descriptions on the Terra Historica map",
  "sty": "Jan",
  "lut": "Feb",
  "kwi": "Apr",
  "maj": "May",
  "cze": "Jun",
  "lip": "Jul",
  "sie": "Aug",
  "wrz": "Sep",
  "paź": "Oct",
  "lis": "Nov",
  "gru": "Dec"
};
/** Napis interfejsu w języku widza. */
/** nazwy rzek z rzeki.json po angielsku (gdy inne niż polskie) */
const RZEKI = {"Wisła": "Vistula", "Bug": "Bug", "Odra": "Oder", "Niemen": "Neman", "Wilia": "Neris", "Dźwina": "Daugava", "Prypeć": "Pripyat", "Horyń": "Horyn", "Dniestr": "Dniester", "Boh": "Southern Bug", "Berezyna": "Berezina", "Dniepr": "Dnieper", "Soż": "Sozh", "Ługa": "Luga", "Newa": "Neva", "Wołchow": "Volkhov", "Świr": "Svir", "Wołga": "Volga", "Doniec": "Donets", "Dunaj": "Danube", "Ren": "Rhine", "Moza": "Meuse", "Tygrys": "Tigris", "Eufrat": "Euphrates", "Sawa": "Sava", "Somma": "Somme", "Piawa": "Piave", "Marna": "Marne", "Jangcy": "Yangtze", "Huang He": "Yellow River", "Jalu": "Yalu", "Naktong": "Nakdong", "Rzeka Czerwona": "Red River", "Szatt al-Arab": "Shatt al-Arab", "Kanał Sueski": "Suez Canal", "Nil": "Nile"};
export const nazwaRzeki = n => (jezyk === 'en' ? RZEKI[n] ?? n : n);
export const T = t => (jezyk === 'en' ? SLOWA[t] ?? t : t);
export const braki = lista => lista.filter(t => !(t in SLOWA));

const MIESIACE = [['stycznia', 'styczeń', 'stycz', 'I', 'January'], ['lutego', 'luty', 'lut', 'II', 'February'], ['marca', 'marzec', 'mar', 'III', 'March'], ['kwietnia', 'kwiecień', 'kwi', 'IV', 'April'],
  ['maja', 'maj', 'maj', 'V', 'May'], ['czerwca', 'czerwiec', 'cze', 'VI', 'June'], ['lipca', 'lipiec', 'lip', 'VII', 'July'], ['sierpnia', 'sierpień', 'sie', 'VIII', 'August'],
  ['września', 'wrzesień', 'wrz', 'IX', 'September'], ['października', 'październik', 'paź', 'X', 'October'], ['listopada', 'listopad', 'lis', 'XI', 'November'], ['grudnia', 'grudzień', 'gru', 'XII', 'December']];
const NA_EN = new Map(MIESIACE.flatMap(m => [[m[0], m[4]], [m[1], m[4]], [m[2], m[4].slice(0, 3)]]));
const RZYMSKIE = new Map(MIESIACE.map(m => [m[3], m[4].slice(0, 3)]));
const DNI = { poniedziałek: 'Monday', wtorek: 'Tuesday', środa: 'Wednesday', czwartek: 'Thursday', piątek: 'Friday', sobota: 'Saturday', niedziela: 'Sunday' };
const ZWROTY = [[/\bpocz[aą]tek\b/giu, 'early'], [/\bpo[lł]owa\b/giu, 'mid-'], [/\bkoniec\b/giu, 'late'], [/^plan z (?=\d)/i, 'plan of '], [/, wydanie poranne/i, ', morning edition'], [/, wydanie wieczorne/i, ', evening edition'], [/^plan z (?=\d)/i, 'plan of '], [/, wydanie poranne/i, ', morning edition'], [/, wydanie wieczorne/i, ', evening edition'], [/^plan z (?=\d)/i, 'plan of '], [/, wydanie poranne/i, ', morning edition'], [/, wydanie wieczorne/i, ', evening edition'], [/(^|\s)od\s(?=\d)/giu, '$1from '], [/(^|\s)do\s(?=\d)/giu, '$1until '], [/jesień(?!\p{L})/giu, 'autumn'], [/\blato\b/giu, 'summer'], [/\bwiosna\b/giu, 'spring'], [/\bzima\b/giu, 'winter']];
/** Polska data w języku widza (w wersji polskiej bez zmian). */
export function dataT(t) {
  if (jezyk !== 'en' || t == null || t === false) return t;
  let s = String(t).replace(/\s*(?:\br\.|\broku)(?=\s|$|[,)])/gu, '');
  s = s.replace(/\p{L}+/gu, w => NA_EN.get(w.toLowerCase()) ?? DNI[w.toLowerCase()] ?? w);
  s = s.replace(/(\d)\s+(XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)(?![\p{L}\d])/gu, (_, d, m) => `${d} ${RZYMSKIE.get(m)}`);
  for (const [z, na] of ZWROTY) s = s.replace(z, na);
  return s.replace('mid- ', 'mid-').replace(/^\p{L}/u, x => x.toUpperCase());
}

/** Łączy tłumaczenie z polską treścią: obiekty pole po polu, listy pozycja po pozycji. */
export function zlacz(pl, en) {
  if (en == null) return pl;
  if (Array.isArray(pl) && Array.isArray(en)) return pl.map((x, i) => zlacz(x, en[i]));
  if (pl && typeof pl === 'object' && typeof en === 'object' && !Array.isArray(en)) { const w = { ...pl }; for (const [k, v] of Object.entries(en)) w[k] = zlacz(pl[k], v); return w; }
  return en;
}
/** Czy kronika ma wersję angielską. */
export const maAngielski = d => !!d?.en || (d?.kroki ?? []).some(k => k?.en);
/** Kronika w wybranym języku (polska – bez zmian). */
export function wJezyku(d, j = jezyk) {
  if (j !== 'en' || !maAngielski(d)) return d;
  const { en, ...reszta } = d;
  const w = zlacz(reszta, Object.fromEntries(Object.entries(en ?? {}).filter(([k]) => k !== 'wlasne')));
  if (en?.wlasne) w.wlasne = (d.wlasne ?? []).map(o => (en.wlasne[o.id] ? { ...o, ...en.wlasne[o.id] } : o));
  w.kroki = (d.kroki ?? []).map(k => { if (!k?.en) return k; const { en: t, ...r } = k; return { ...zlacz(r, t), maEn: true }; });
  return w;
}

// ---------- pola do tłumaczenia (edytor w studiu i kontrola przed publikacją) ----------
const POLA = new Set(['tytul', 'podtytul', 'tekst', 'podpis', 'cytat', 'funkcja', 'gazeta', 'pytanie', 'wyjasnienie', 'polecenie', 'nazwa', 'opis', 'uwaga', 'jednostka', 'miejsce', 'portretPodpis', 'planTytul', 'planPodpis', 'przed', 'po', 'notatka', 'rozdzial', 'notatki']);
const LISTY = new Set(['punkty', 'wiersze', 'odpowiedzi', 'wydarzenia', 'napisy', 'kolumny', 'strony', 'serie', 'galeria', 'elementy', 'daty', 'wykres', 'licznik', 'pytania', 'czesci', 'tlumaczenia']);
/** Teksty kroku do tłumaczenia: [{ gdzie: 'kolumny.0.nazwa', tekst }]. o – obiekt mapy (jego nazwa i opis, gdy krok nie ma własnych). */
export function tekstyDoTlumaczenia(k, o = null, skrot = x => x) {
  const w = [];
  const idz = (x, sc) => {
    if (sc.includes('serie') && sc.includes('punkty')) return;            // punkty wykresu: „data | liczba”
    if (typeof x === 'string') { if (/\p{L}/u.test(x)) w.push({ gdzie: sc.join('.'), tekst: x }); return; }
    if (Array.isArray(x)) { x.forEach((y, i) => idz(y, [...sc, i])); return; }
    if (x && typeof x === 'object') for (const [n, v] of Object.entries(x)) if (typeof v === 'string' ? POLA.has(n) || n === 'autor' : LISTY.has(n)) idz(v, [...sc, n]);
  };
  const { opis, opisUwagi, en, ...reszta } = k;             // długi opis karty zostaje po polsku
  if (k.typ === 'obiekt' && o) {
    if (!k.tytul && !k.czesci?.length) w.push({ gdzie: 'tytul', tekst: o.nazwa ?? '' });
    if (k.dymek !== false && k.tekst == null && !k.czesci?.length && o.opis) w.push({ gdzie: 'tekst', tekst: skrot(o.opis) });
  }
  if (k.typ === 'obiekt' && k.dymek === false) return w.filter(x => x.gdzie !== 'tytul');
  idz(reszta, []);
  return w.filter(x => x.tekst.trim());
}
export const zeSciezki = (o, sc) => sc.split('.').reduce((a, n) => a?.[n], o);
/** Wpisuje tekst pod ścieżkę w obiekcie "en" (dziury w listach = null, czyli „bez zmian”); pusty tekst usuwa. */
export function wpiszSciezke(o, sc, tekst) {
  const c = sc.split('.');
  let x = o;
  c.forEach((n, i) => {
    if (i === c.length - 1) { if (tekst) x[n] = tekst; else if (Array.isArray(x)) x[n] = null; else delete x[n]; return; }
    x = (x[n] ??= /^\d+$/.test(c[i + 1]) ? [] : {});
    if (Array.isArray(x) && /^\d+$/.test(c[i + 1])) for (let j = 0; j < +c[i + 1]; j++) if (x[j] === undefined) x[j] = null;
  });
  return o;
}

// ---------- interfejs po angielsku: gotowe napisy odtwarzacza zamieniane na ekranie ----------
// Odtwarzacz pisze wszystko po polsku. W wersji angielskiej obserwator podmienia znane napisy (SLOWA), wzory (WZORY), daty i liczby
// tylko w elementach kroniki. Treść kroniki (dymki, plansze) jest już przetłumaczona w danych, a długie opisy na karcie zostają po polsku.
const WZORY = [
  // źródła i licencje pod zdjęciami, cytatami i planszami
  [/domena publiczna/g, 'public domain'], [/autor nieznany/g, 'unknown author'], [/tłumaczenie własne( z angielskiego)?/g, 'own translation'], [/Wikiźródła/g, 'Wikisource'], [/\(ros\.\)/g, '(Russian)'],
  [/dziennik Franza Haldera/g, 'the diary of Franz Halder'], [/\(za: /g, '(after: '], [/przemówienie Józefa Becka w Sejmie RP/g, "Józef Beck's speech in the Sejm"], [/skan orędzia/g, 'scan of the proclamation'],
  [/(,? )skan w Wikimedia/g, '$1scan on Wikimedia'], [/, skan: /g, ', scan: '], [/„([^“”„]*)”/g, '“$1”'], [/” nr (\d)/g, '” no. $1'], [/, t\. (\d)/g, ', vol. $1'], [/, s\. (\d)/g, ', p. $1'], [/przedmowa/g, 'foreword'],
  [/i składy armii 1939 r\./, 'and the 1939 orders of battle'], [/składy wojsk w operacji/, 'orders of battle of Operation'], [/treść rozkazu: /, 'text of the order: '], [/fotograf agencji TASS/, 'TASS photographer'],
  [/Instytut Pamięci Narodowej/g, 'Institute of National Remembrance'], [/Ministerstwo Spraw Wojskowych/, 'Ministry of Military Affairs'], [/Ministerstwo Obrony Rosji/, 'Ministry of Defence of Russia'], [/mapa niemieckiego planu/, 'map of the German plan'],
  [/Narodowe Archiwum Cyfrowe/, 'National Digital Archives'], [/Centralne Archiwum Wojskowe/, 'Central Military Archives'], [/Archiwum Główne Akt Dawnych/, 'Central Archives of Historical Records'], [/Instytut Polski w Londynie/, 'Polish Institute in London'],
  [/Gospodarka wojenna ZSRR w okresie Wojny Ojczyźnianej/, 'The War Economy of the USSR in the Patriotic War'], [/fotografia urzędowa Królestwa Włoch/, 'official photograph of the Kingdom of Italy'], [/fotograf Armii Radzieckiej, zdjęcie powojenne/, 'Soviet Army photographer, post-war photograph'], [/\(kadr\)/, '(cropped)'],
  [/Centralny Urząd Statystyczny ZSRR/, 'Central Statistical Administration of the USSR'], [/Mały Rocznik Statystyczny 1939, GUS/, 'Concise Statistical Year-Book of Poland 1939 (Mały Rocznik Statystyczny, GUS)'], [/(p\. \d+[–\d]*) i (?=\d)/, '$1 and '],
  [/meldunki niemieckie/, 'German reports'], [/liczba radziecka/, 'Soviet figure'], [/straty niemieckie/, 'German losses'], [/tajny protokół z 23 sierpnia 1939 r\. z uściśleniem z 28 sierpnia/, 'secret protocol of 23 August 1939, amended on 28 August'], [/Dyrektywa nr 21/, 'Directive No. 21'], [/\(dokument\)/, '(document)'],
  [/^▶ (.+)$/, (_, t) => `▶ ${T(t)}`], [/^↺ (.+)$/, (_, t) => `↺ ${T(t)}`], [/^🖨 (.+)$/, (_, t) => `🖨 ${T(t)}`],
  [/^((?:od )?)(\d{4}(?:[–\/]\d{2,4})?) r\.$/, (_, o, r) => (o ? 'since ' : '') + r],
  [/^▶ Następna kronika: (.*)$/, '▶ Next chronicle: $1'],
  [/Źródło: ?/, 'Source: '], [/^Dane mapy: .*/, 'Map data: War potential of the countries, 1939–1943'],
  [/^Wstrzymano – wznowienie za (\d+) s$/, 'Paused. Resuming in $1 s'],
  [/^Ostatnio: scena (\d+) z (\d+)/, 'Last time: scene $1 of $2'],
  [/^Wersja skrócona: (\d+) najważniejsz\S+ scen(?:, ok\. (.*))?$/, (_, n, c) => `Short version: ${n} key scenes${c ? `, about ${c}` : ''}`],
  [/^Scena (\d+)/, 'Scene $1'], [/^Link do sceny (\d+)/, 'Link to scene $1'], [/^Skopiowano link do sceny (\d+)$/, 'Copied a link to scene $1'],
  [/^Prędkość:? (\S+)(?: \(kliknij, żeby zmienić\))?$/, 'Speed $1'], [/^Strona ([A-G])$/, 'Side $1'],
  [/^Front (?=\d)/, 'Front line '], [/(\d+)\. (dzień wojny(?: z ZSRR)?)$/, (_, n, t) => `Day ${n}${t.includes('ZSRR') ? ' of the war with the USSR' : ' of the war'}`],
  [/(\d+)\. (day of the war.*)$/, 'Day $1 $2'], [/^Day (\d+) day /, 'Day $1 '], [/^ok\. (?=\d+ (min|s)$)/, 'about ']
];
const LICZBA = /^[^\p{L}]*(?:(?:ok|tys|mln|mld|szt|os|t|km²|baryłek|bbl|dział|dywizji)[^\p{L}]*)*$/u;
const MIESIAC = new RegExp(`(?<!\\p{L})(?:${MIESIACE.flatMap(m => [m[0], m[1]]).join('|')})(?!\\p{L})`, 'iu');
/** Napis z ekranu po angielsku (nieznany – bez zmian). */
export function napisEn(t) {
  const s = t.trim();
  if (!s) return t;
  let w = SLOWA[s] ?? DNI[s];
  if (w == null) {
    w = s;
    for (const [z, na] of WZORY) w = w.replace(z, na);
    if (w.length <= 70 && (MIESIAC.test(w) || /^(jesień|wiosna|lato|zima)(?!\p{L})/iu.test(w))) w = dataT(w);
    if (LICZBA.test(w)) w = w.replace(/ok\.\s*/g, 'about ').replace(/tys\./g, 'thousand').replace(/mln/g, 'million').replace(/mld/g, 'billion').replace(/szt\./g, '').replace(/(?<![\p{L}])os\./gu, 'people').replace(/dział/g, 'guns').replace(/baryłek/g, 'barrels').replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2').replace(/([\d.]+) ?billion \$/, '$$$1 billion').trim();
    w = w.replace(/(\d)[\u00a0\u202f](?=\d{3}(?!\d))/g, '$1,');
  }
  return w === s ? t : t.replace(s, () => w);
}
let zmienione = [];                        // co zostało podmienione – po powrocie do polskiego wracają stare napisy
const zapisz = (n, a, pl, en) => { zmienione.push({ n, a, pl, en }); if (zmienione.length > 3000) zmienione = zmienione.filter(x => x.n.isConnected); };
const NAPISY = '[class*="kronika"]:not(#map):not(html):not(body)', POMIN = 'body [lang="pl"], script, style, textarea';
function przetlumacz(el) {
  if (el.nodeType === 3) { const r = el.parentElement; if (r?.closest(NAPISY) && !r.closest(POMIN)) { const n = napisEn(el.data); if (n !== el.data) { zapisz(el, null, el.data, n); el.data = n; } } return; }
  if (el.nodeType !== 1 || el.matches(POMIN)) return;
  if (el.closest(NAPISY) && !el.closest(POMIN)) for (const x of [el, ...el.querySelectorAll('[title], [aria-label]')]) for (const a of ['title', 'aria-label']) { const v = x.getAttribute(a); if (v) { const n = napisEn(v); if (n !== v) { zapisz(x, a, v, n); x.setAttribute(a, n); } } }
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const l = [];
  while (w.nextNode()) l.push(w.currentNode);
  l.forEach(przetlumacz);
}
let obserwator = null;
/** Włącza (en) albo wyłącza (pl) podmianę napisów odtwarzacza. */
export function tlumaczEkran() {
  document.documentElement.classList.toggle('kronika-en', jezyk === 'en');
  obserwator?.disconnect();
  obserwator = null;
  if (jezyk !== 'en') {
    for (const { n, a, pl, en } of zmienione.reverse()) if (a ? n.getAttribute(a) === en : n.data === en) { if (a) n.setAttribute(a, pl); else n.data = pl; }
    zmienione = [];
    return;
  }
  for (const el of document.querySelectorAll(NAPISY)) przetlumacz(el);
  obserwator = new MutationObserver(l => {
    for (const m of l) {
      if (m.type === 'childList') m.addedNodes.forEach(przetlumacz);
      else if (m.type === 'characterData') przetlumacz(m.target);
      else { const v = m.target.getAttribute(m.attributeName); if (v && m.target.closest(NAPISY) && !m.target.closest(POMIN)) { const n = napisEn(v); if (n !== v) { zapisz(m.target, m.attributeName, v, n); m.target.setAttribute(m.attributeName, n); } } }
    }
  });
  obserwator.observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['title', 'aria-label'] });
}
