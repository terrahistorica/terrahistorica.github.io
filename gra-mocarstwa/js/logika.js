// ============================================================================
//  MOCARSTWA – logika gry (zasady), wersja 2
//  Działy państwa, kontrakty surowcowe, sklep, dyplomacja, wojny rozstrzygane statystykami.
//  Ten plik NIE dotyka strony (żadnego DOM) – te same zasady zadziałają później
//  na serwerze (gra online). Cały stan gry to zwykły obiekt JSON.
// ============================================================================
(function (global) {
  'use strict';
  const Z = {};
  Z.WERSJA_ZAPISU = 14;

  // ---- Działy państwa (każdy startuje od 0, potem bonusy) --------------------
  // sur = surowce potrzebne do rozwoju, mnożone przez docelowy poziom; minus = im więcej, tym gorzej
  Z.DZIALY = {
    wojsko:      { nazwa: 'Wojska lądowe', ikona: '🪖', sur: { zelazo: 2, ropa: 1 }, wojskowy: true,
                   jedn: { baza: 250, krok: 50, po: ' tys. żołnierzy', kr: ' tys.' },
                   opis: 'Armia lądowa – główna siła na froncie lądowym, rajdy komandosów, misje stabilizacyjne. Co turę zużywa rudę żelaza.' },
    flota:       { nazwa: 'Marynarka wojenna', ikona: '🚢', sur: { zelazo: 1, wegiel: 2 }, wojskowy: true,
                   jedn: { baza: 20, krok: 5, po: ' okrętów', kr: ' okr.' },
                   opis: 'Flota – wojna przez morze, desant, blokady morskie i przechwytywanie transportów. Co turę zużywa ropę.' },
    lotnictwo:   { nazwa: 'Lotnictwo', ikona: '✈️', sur: { ropa: 2, rzadkie: 0.5 }, wojskowy: true,
                   jedn: { baza: 100, krok: 20, po: ' samolotów', kr: ' sam.' },
                   opis: 'Siły powietrzne – wspierają każdy front, naloty, most powietrzny i zwiad. Co turę zużywa ropę.' },
    wywiadZ:     { nazwa: 'Wywiad zagraniczny', ikona: '🕵️', sur: { rzadkie: 1 },
                   jedn: { baza: 500, krok: 100, po: ' agentów', kr: '' },
                   opis: 'Agenci za granicą – skuteczność operacji tajnych. Co 300 dodatkowych agentów +1 operacja na turę.' },
    wywiadW:     { nazwa: 'Wywiad wewnętrzny', ikona: '🛡️', sur: { kobalt: 1 },
                   jedn: { baza: 1000, krok: 200, po: ' funkcjonariuszy', kr: '' },
                   opis: 'Kontrwywiad – obrona przed obcymi operacjami i wykrywanie sprawców.' },
    gospodarka:  { nazwa: 'Gospodarka', ikona: '🏭', sur: { wegiel: 2, gaz: 1 },
                   jedn: { po: ' mld $', kr: ' mld' },
                   opis: 'PKB państwa. Podatki to około 1% PKB na turę (kwartał).' },
    dyplomacja:  { nazwa: 'Siła dyplomacji', ikona: '🤝', sur: { zloto: 1 },
                   jedn: { baza: 50, krok: 10, po: ' placówek', kr: '' },
                   opis: 'Placówki dyplomatyczne – łatwiejsze negocjacje. Co 20 placówek +1 umowa handlowa i +1 kontrakt surowcowy.' },
    technologia: { nazwa: 'Technologia', ikona: '🔬', sur: { rzadkie: 1, uran: 0.5 },
                   jedn: { baza: 50, krok: 10, po: ' tys. naukowców', kr: ' tys.' },
                   opis: 'Każde 10 tys. naukowców: +3% podatków, +8% siły wszystkich wojsk, −3% kosztów rozwoju.' },
    stabilnosc:  { nazwa: 'Stabilność wewnętrzna', ikona: '⚖️', sur: { wegiel: 1, ropa: 0.5 },
                   jedn: { baza: 50, krok: 5, po: '% poparcia', kr: '%', proc: true },
                   opis: 'Poparcie społeczne. Każde 5% to +3% podatków; przy 30% i mniej państwo zaczyna się sypać.' },
    korupcja:    { nazwa: 'Korupcja', ikona: '💸', minus: true,
                   jedn: { baza: 0, krok: 6, po: '% budżetu', kr: '%', proc: true },
                   opis: 'Tyle podatków przepada. Każde 6% korupcji podnosi też koszty w sklepie o 3%.' },
    wplywy:      { nazwa: 'Wpływy obcych mocarstw', ikona: '🎭', minus: true,
                   jedn: { baza: 0, krok: 4, po: '% gospodarki', kr: '%', proc: true },
                   opis: 'Tyle podatków odpływa za granicę. Obce operacje tajne są łatwiejsze.' }
  };

  // ---- Surowce mineralne (cena = cena bazowa za jednostkę) ----
  // tony: true = surowiec masowy liczony w tonach (1 jednostka = 1000 t); pozostałe w kilogramach (1 jednostka = 10 kg)
  // ikona może być znakiem emoji albo małym rysunkiem SVG (ropa, złoto)
  const SVG = d => `<svg class="ik-sur" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  Z.SUROWCE = {
    wegiel:  { nazwa: 'Węgiel', tony: true, ikona: '🪨', cena: 2, waga: 3, wydobycie: 4 },
    ropa:    { nazwa: 'Ropa naftowa', tony: true, cena: 4, waga: 3, wydobycie: 3,
               ikona: SVG('<path d="M12 2.6C9.2 7 5.6 10.5 5.6 14.6a6.4 6.4 0 0 0 12.8 0C18.4 10.5 14.8 7 12 2.6z" fill="#07070a" stroke="#aab0cc" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 14.6a3.1 3.1 0 0 0 2.2 3" fill="none" stroke="#7b82a8" stroke-width="1.2" stroke-linecap="round"/>') },
    gaz:     { nazwa: 'Gaz ziemny', tony: true, ikona: '🔥', cena: 3, waga: 3, wydobycie: 3 },
    zelazo:  { nazwa: 'Ruda żelaza', tony: true, ikona: '⛓️', cena: 3, waga: 2, wydobycie: 3 },
    uran:    { nazwa: 'Uran', ikona: '☢️', cena: 8, waga: 1, wydobycie: 1.5 },
    rzadkie: { nazwa: 'Metale rzadkie', ikona: '💎', cena: 7, waga: 1, wydobycie: 1.5 },
    kobalt:  { nazwa: 'Kobalt', ikona: '🔵', cena: 6, waga: 1, wydobycie: 1.5 },
    zloto:   { nazwa: 'Złoto', cena: 10, waga: 1, wydobycie: 1, sprzedaz: 0.7,
               ikona: SVG('<path d="M7.5 8h9l4.5 9H3z" fill="#f5c542" stroke="#8a6a12" stroke-width="1.2" stroke-linejoin="round"/><path d="M8.6 10.4h6.8" stroke="#fff3c4" stroke-width="1.2" stroke-linecap="round"/>') }
  };

  // ---- Infrastruktura (koszt + sur + tury = budowa od zera; kupno = odkup od prywatnych inwestorów, 1 tura) ----
  // Budynki mają 4 poziomy. Liczby w „efekt” i „koszt” opisują PEŁNĄ wartość (mnożnik 1 = poziom 2);
  // nowy budynek to poziom 1: 60% efektu za 60% ceny (ZASADY.rozbudowa), rozbudowa podnosi go do 100%, 150% i 225%.
  const lb = x => String(Math.round(x * 100) / 100).replace('.', ',');
  Z.BUDYNKI = {
    firma:         { nazwa: 'Firma', ikona: '🏢', efekt: m => `+${lb(5 * m)} mld $ PKB`, koszt: 25, sur: { wegiel: 4, gaz: 3 }, tury: 2, kupno: 50, wzrost: 0.15 },
    magazyn:       { nazwa: 'Magazyn', ikona: '📦', efekt: m => `magazyny mieszczą o ${lb(20 * m)} tys. t surowców masowych i ${lb(200 * m)} kg cennych więcej`, koszt: 16, sur: { zelazo: 4 }, tury: 1, kupno: 28, wzrost: 0.1 },
    kopalnia:      { nazwa: 'Kopalnia', ikona: '⛏️', efekt: m => `co turę wydobywa wybrany surowiec: ${lb(100 * m)}% zwykłej ilości (razy wielkość złoża)`, koszt: 32, sur: { zelazo: 5 }, tury: 2, kupno: 60, wzrost: 0.25, wybor: true },
    elektrownia:   { nazwa: 'Elektrownia', ikona: '⚡', efekt: m => `obywatele zużywają o ${lb(1000 * m)} t paliw mniej na turę (najpierw węgiel, potem gaz, potem ropa)`, koszt: 38, sur: { zelazo: 4, uran: 2 }, tury: 2, kupno: 65, max: 2 },
    port:          { nazwa: 'Port i kolej', ikona: '⚓', efekt: m => `+${Math.floor(2 * m + 1e-9)} do limitu kontraktów surowcowych`, koszt: 32, sur: { zelazo: 6 }, tury: 2, kupno: 60, max: 1 },
    zbrojeniownia: { nazwa: 'Fabryka zbrojeniowa', ikona: '🔩', efekt: m => `+${lb(10 * m)}% siły wszystkich wojsk`, koszt: 48, sur: { zelazo: 8, kobalt: 3 }, tury: 2, kupno: 90, max: 3 },
    // małe budynki: tanie, gotowe w 1 turę, bez odkupu od inwestorów, mniejsze korzyści
    // pkb = mld $ do PKB; pojemnosc = dodatkowe miejsce w magazynach; coTure = ułamek kroku działu dodawany co turę
    szyb:          { nazwa: 'Mała kopalnia', ikona: '🪓', maly: true, efekt: m => `co turę wydobywa wybrany surowiec: ${lb(50 * m)}% tego, co zwykła kopalnia (razy wielkość złoża)`, koszt: 12, sur: { zelazo: 2 }, tury: 1, wzrost: 0.15, max: 4, wybor: true },
    warsztat:      { nazwa: 'Warsztat', ikona: '🔧', maly: true, efekt: m => `+${lb(2 * m)} mld $ PKB`, koszt: 10, sur: { wegiel: 2 }, tury: 1, wzrost: 0.15, max: 5, pkb: 2 },
    sklad:         { nazwa: 'Skład surowców', ikona: '🛢️', maly: true, efekt: m => `magazyny mieszczą o ${lb(5 * m)} tys. t surowców masowych i ${lb(50 * m)} kg cennych więcej`, koszt: 6, sur: { zelazo: 2 }, tury: 1, wzrost: 0.1, max: 5, pojemnosc: 5 },
    koszary:       { nazwa: 'Koszary', ikona: '🏕️', maly: true, efekt: m => `co turę +${lb(5 * m)} tys. żołnierzy`, koszt: 12, sur: { zelazo: 2 }, tury: 1, max: 1, coTure: { wojsko: 0.1 } },
    stocznia:      { nazwa: 'Stocznia', ikona: '🛠️', maly: true, efekt: m => `+${lb(5 * m)} okrętów na 10 tur`, koszt: 13, sur: { zelazo: 3 }, tury: 1, max: 1, coTure: { flota: 0.1 } },
    lotnisko:      { nazwa: 'Lotnisko wojskowe', ikona: '🛫', maly: true, efekt: m => `+${lb(20 * m)} samolotów na 10 tur`, koszt: 13, sur: { ropa: 2 }, tury: 1, max: 1, coTure: { lotnictwo: 0.1 } },
    uczelnia:      { nazwa: 'Uczelnia techniczna', ikona: '🎓', maly: true, efekt: m => `co turę +${lb(1000 * m)} naukowców`, koszt: 12, sur: { gaz: 2 }, tury: 1, max: 1, coTure: { technologia: 0.1 } },
    szpital:       { nazwa: 'Szpital', ikona: '🏥', maly: true, efekt: m => `co turę poparcie +${lb(0.5 * m)}%`, koszt: 10, sur: { wegiel: 2 }, tury: 1, max: 1, coTure: { stabilnosc: 0.1 } },
    konsulat:      { nazwa: 'Konsulat generalny', ikona: '🏛️', maly: true, efekt: m => `+${lb(10 * m)} placówek dyplomatycznych na 10 tur`, koszt: 10, sur: { gaz: 1 }, tury: 1, max: 1, coTure: { dyplomacja: 0.1 } },
    osrodek:       { nazwa: 'Ośrodek wywiadu', ikona: '📡', maly: true, efekt: m => `co turę +${lb(10 * m)} agentów i +${lb(20 * m)} funkcjonariuszy kontrwywiadu`, koszt: 13, sur: { zelazo: 1, gaz: 1 }, tury: 1, max: 1, coTure: { wywiadZ: 0.1, wywiadW: 0.1 } }
  };

  // ---- Znaczniki na mapie ---------------------------------------------------------------
  // Każdy obiekt na mapie to symbol + kolor, tak jak na mapie historycznej. Pierwsza wartość to klucz symbolu
  // z katalogu wspolne/symbole.js (lista: wspolne/SYMBOLE.md), druga – kolor. Kopalnie biorą symbol surowca.
  Z.ZNAKI = {
    budynki: {
      firma: ['przemysl', '#f5c542'], warsztat: ['warsztat', '#f5c542'],
      magazyn: ['magazyn', '#dcb07a'], sklad: ['magazyn', '#dcb07a'],
      elektrownia: ['energia', '#fde047'], port: ['kotwica', '#7dd3fc'],
      zbrojeniownia: ['amunicja', '#fb923c'], koszary: ['namiot', '#fb923c'], stocznia: ['stocznia', '#fb923c'], lotnisko: ['lotnisko', '#fb923c'],
      uczelnia: ['nauka', '#c4b5fd'], szpital: ['szpital', '#f9a8d4'], konsulat: ['rzad', '#5eead4'], osrodek: ['oko', '#cbd5e1']
    },
    surowce: {
      wegiel: ['wegiel', '#c2c8d8'], ropa: ['szyb-naftowy', '#b9a3ff'], gaz: ['gaz', '#ffa45c'], zelazo: ['ruda', '#f0997b'],
      uran: ['uran', '#a3e635'], rzadkie: ['metale-rzadkie', '#67e8f9'], kobalt: ['kobalt', '#6fb1ff'], zloto: ['zloto', '#f5c542']
    },
    inwestycja: ['firma-zagraniczna', '#34d399'],
    stolica: ['stolica', '#f5c542'], stolicaWroga: ['stolica', '#f87171'], stolicaSojusznika: ['stolica', '#4ade80'], stolicaInna: ['stolica', '#e8ecff'],
    ciesnina: ['ciesnina', '#7dd3fc'], kanal: ['kanal', '#7dd3fc'],
    szlak: ['statek', '#bfe3ff'], szlakMoj: ['statek', '#f5c542'], blokada: ['blokada', '#f87171'],
    // znacznik wojny na terytorium walczącego państwa – kolor mówi, jak mu idzie; satelita dostaje kolor patrona
    wojnaWygrana: ['bitwa', '#4ade80'], wojnaRemis: ['bitwa', '#f5c542'], wojnaPrzegrana: ['bitwa', '#f87171'], satelita: ['panstwo-satelickie', '#e8ecff']
  };
  // symbol i kolor znacznika budynku (o = { typ, s }) – kopalnie i małe kopalnie pokazują wydobywany surowiec
  Z.znakBudynku = o => (o.s && Z.ZNAKI.surowce[o.s]) || Z.ZNAKI.budynki[o.typ] || ['przemysl', '#f5c542'];

  // ---- Operacje tajne (skuteczność: twój wywiad zagraniczny przeciw wywiadowi wewnętrznemu celu) ----
  Z.OPERACJE = {
    terror:   { nazwa: 'Atak terrorystyczny', ikona: '💣', koszt: 40, opis: 'poparcie społeczne w państwie celu −10%' },
    sabotaz:  { nazwa: 'Sabotaż infrastruktury', ikona: '💥', koszt: 50, opis: 'niszczy losowy budynek lub budowę (rozbudowany traci jeden poziom); gdy ich nie ma: PKB celu −10 mld $' },
    // dywersje: dzial = który rodzaj wojsk traci jeden krok (nie niżej niż ZASADY.minWojsko)
    dywersja: { nazwa: 'Dywersja w armii', ikona: '🧨', koszt: 50, dzial: 'wojsko', opis: 'armia celu −50 tys. żołnierzy (nie spadnie poniżej 100 tys.)' },
    dywersjaF: { nazwa: 'Dywersja we flocie', ikona: '⚓', koszt: 50, dzial: 'flota', opis: 'flota celu −5 okrętów (nie spadnie poniżej 5)' },
    dywersjaL: { nazwa: 'Dywersja w lotnictwie', ikona: '🛩️', koszt: 50, dzial: 'lotnictwo', opis: 'lotnictwo celu −20 samolotów (nie spadnie poniżej 40)' },
    korupcja: { nazwa: 'Korumpowanie urzędników', ikona: '💸', koszt: 35, opis: 'korupcja w państwie celu +6%' },
    wplywy:   { nazwa: 'Siatka wpływów', ikona: '🎭', koszt: 35, opis: 'wpływy obcych mocarstw w państwie celu +4%' },
    kradziez: { nazwa: 'Kradzież technologii', ikona: '💾', koszt: 60, opis: 'twoja technologia +10 tys. naukowców (cel musi mieć ich więcej)' }
  };

  // ---- Tanie programy (sklep): mały krok w dziale, raz na turę --------------------
  Z.PROGRAMY = {
    wojsko: 'Szkolenie rezerwistów', flota: 'Remont okrętów', lotnictwo: 'Szkolenie pilotów', wywiadZ: 'Werbunek agentów', wywiadW: 'Kurs kontrwywiadu',
    gospodarka: 'Dotacje dla przedsiębiorców', dyplomacja: 'Nowe konsulaty', technologia: 'Stypendia naukowe',
    stabilnosc: 'Kampania społeczna', korupcja: 'Kontrola urzędów', wplywy: 'Przegląd obcych inwestycji'
  };

  // ---- Działania wojenne (tylko przeciw państwu, z którym trwa wojna; każde raz na turę na wroga) ----
  Z.ATAKI = {
    ofensywa:  { nazwa: 'Ofensywa', ikona: '⚔️', koszt: 8, sur: { ropa: 2, zelazo: 2 }, opis: 'natychmiastowe natarcie – front przesuwa się od razu (w stronę silniejszego), obie strony tracą żołnierzy' },
    nalot:     { nazwa: 'Nalot na infrastrukturę', ikona: '✈️', koszt: 10, sur: { ropa: 2 }, opis: 'niszczy losowy budynek wroga (gdy ich nie ma: PKB −5 mld $) i obniża poparcie o 1%' },
    uderzenie: { nazwa: 'Uderzenie rakietowe na armię', ikona: '🚀', koszt: 8, sur: { zelazo: 1, ropa: 1 }, opis: 'armia wroga −25 tys. żołnierzy' },
    // front: true = działanie od razu przesuwa front; lad: true = potrzebna granica lądowa z wrogiem
    artyleria: { nazwa: 'Ostrzał artyleryjski', ikona: '💥', koszt: 5, sur: { zelazo: 2 }, front: true, lad: true, opis: 'pewny, mały krok: front przesuwa się o kilka punktów na twoją korzyść, wróg traci 10 tys. żołnierzy' },
    pancerne:  { nazwa: 'Uderzenie pancerne', ikona: '🚜', koszt: 16, sur: { ropa: 4, zelazo: 4 }, front: true, lad: true, opis: 'ryzykowne przełamanie: udane przesuwa front o 25, nieudane cofa go o 8 i kosztuje 30 tys. żołnierzy' },
    powietrzne: { nazwa: 'Ofensywa powietrzna', ikona: '🛩️', koszt: 10, sur: { ropa: 3 }, front: true, rodzaj: 'lotnictwo', opis: 'lotnictwo przeciw lotnictwu: przewaga w powietrzu przesuwa front (od −10 do +20), obie strony tracą samoloty' },
    morskie:   { nazwa: 'Wsparcie floty', ikona: '🚢', koszt: 10, sur: { ropa: 3 }, front: true, rodzaj: 'flota', opis: 'flota przeciw flocie: ostrzał wybrzeża i odcięcie dostaw przesuwają front (od −10 do +20), obie strony tracą okręty' },
    kontratak: { nazwa: 'Kontratak', ikona: '↩️', koszt: 8, sur: { ropa: 2, zelazo: 2 }, front: true, opis: 'tylko gdy przegrywasz: natarcie z premią +30% siły odzyskuje teren, ale nie przesunie frontu dalej niż do punktu wyjścia' }
  };

  // ---- Operacje specjalne wojsk (jedna na turę dla każdego rodzaju wojsk) ----------------
  // rodzaj = który rodzaj wojsk ją wykonuje; min = potrzebny poziom; wrogie = o ile psuje relacje z celem;
  // wojna = tylko przeciw państwu, z którym trwa wojna; cel = czy wybiera się państwo; pewna = zawsze się udaje
  Z.SPECJALNE = {
    rajd:     { rodzaj: 'wojsko', nazwa: 'Rajd komandosów', ikona: '🗡️', min: 2, koszt: 8, sur: { ropa: 1 }, cel: true, wrogie: 30,
                opis: 'łup: 10% skarbca celu (najwyżej 400 mln $) i do 8 000 t (80 kg) jego najcenniejszego zapasu' },
    misja:    { rodzaj: 'wojsko', nazwa: 'Misja stabilizacyjna', ikona: '🕊️', min: 1, koszt: 6, sur: { ropa: 1 }, cel: true, pewna: true,
                opis: 'żołnierze pomagają innemu państwu: jego poparcie +2,5%, wasze relacje +15, a ty zyskujesz 2 placówki dyplomatyczne' },
    blokada:  { rodzaj: 'flota', nazwa: 'Blokada portów', ikona: '⛔', min: 2, koszt: 12, sur: { ropa: 2 }, cel: true, wrogie: 30,
                opis: 'przez 4 tury cel płaci za surowce masowe z kontraktów +50% i czeka na nie o turę dłużej – a tę dopłatę dostajesz ty' },
    konwoj:   { rodzaj: 'flota', nazwa: 'Przechwycenie transportu', ikona: '🏴‍☠️', min: 2, koszt: 8, sur: { ropa: 1 }, cel: true, wrogie: 25,
                opis: 'przejmujesz największą dostawę surowców płynącą do celu (dotrze do ciebie za 1 turę)' },
    desant:   { rodzaj: 'flota', nazwa: 'Desant morski', ikona: '🚢', min: 3, koszt: 16, sur: { ropa: 3, zelazo: 2 }, cel: true, wojna: true,
                opis: 'tylko w czasie wojny: front od razu przesuwa się o 25 na twoją korzyść – także bez granicy lądowej' },
    most:     { rodzaj: 'lotnictwo', nazwa: 'Most powietrzny', ikona: '📦', min: 1, koszt: 3, sur: { ropa: 1 }, pewna: true,
                opis: 'wszystkie twoje dostawy, które są w drodze, docierają natychmiast' },
    zwiad:    { rodzaj: 'lotnictwo', nazwa: 'Zwiad lotniczy', ikona: '🛰️', min: 1, koszt: 4, sur: { ropa: 1 }, cel: true, wrogie: 5,
                opis: 'przez 4 tury widzisz zadania, skarbiec, zapasy i tarcze celu (kliknij jego państwo na mapie)' },
    blokadaSzlaku: { rodzaj: 'flota', nazwa: 'Blokada szlaku morskiego', ikona: '🚫', min: 3, koszt: 18, sur: { ropa: 3 }, szlak: true, wrogie: 20,
                opis: 'przez 3 tury wszystkie państwa korzystające ze szlaku (oprócz ciebie i sojuszników) płacą za surowce masowe +50%, czekają turę dłużej i mają o połowę mniejszy dochód z umów handlowych; dopłaty trafiają do ciebie. Szansa zależy od przewagi nad najsilniejszą flotą na szlaku' },
    kaperstwo: { rodzaj: 'flota', nazwa: 'Przejmowanie statków', ikona: '⚓', min: 2, koszt: 8, sur: { ropa: 1 }, szlak: true, wrogie: 25,
                opis: 'przejmujesz najcenniejszy transport płynący wybranym szlakiem (nie swój i nie sojusznika); szansa zależy od przewagi twojej floty nad flotą państwa, do którego płynie; okradzione państwo przez 3 tury pływa w konwojach i jest bezpieczne' },
    bombowce: { rodzaj: 'lotnictwo', nazwa: 'Nalot z zaskoczenia', ikona: '💥', min: 3, koszt: 15, sur: { ropa: 3 }, cel: true, wrogie: 45,
                opis: 'bez wypowiadania wojny: niszczy losowy budynek celu, do tego PKB −5 mld $ i poparcie −2,5%' }
  };


  // ---- Przerób surowców cennych (Sklep → Surowce): każdy projekt raz na turę ---------------
  // skutek = ułamki kroków działów; max = ile najwyżej (głowice)
  Z.PRZEROB = {
    atom:        { nazwa: 'Energetyka jądrowa', ikona: '⚛️', sur: { uran: 3 }, koszt: 5, opis: 'PKB +5 mld $', skutek: { gospodarka: 0.5 } },
    glowica:     { nazwa: 'Głowica jądrowa', ikona: '☢️', sur: { uran: 8 }, koszt: 30, opis: 'odstraszanie: każda głowica to +10% siły w obronie (najwyżej 3)', max: 3 },
    stopy:       { nazwa: 'Stopy kobaltu dla wojska', ikona: '🔩', sur: { kobalt: 3 }, koszt: 5, opis: 'modernizacja: wojska lądowe, flota i lotnictwo po 1/5 kroku w górę', skutek: { wojsko: 0.2, flota: 0.2, lotnictwo: 0.2 } },
    akumulatory: { nazwa: 'Akumulatory i elektronika', ikona: '🔋', sur: { kobalt: 3 }, koszt: 5, opis: 'technologia +5 tys. naukowców', skutek: { technologia: 0.5 } }
  };

  // ---- Szlaki morskie -------------------------------------------------------------------
  // Główne światowe trasy żeglugowe. punkty = odcinki [szerokość, długość] (szlak przez Pacyfik ma dwie części,
  // bo mapa kończy się na 180°); kanaly = numery odcinków biegnących kanałem albo wąską cieśniną.
  // Każde państwo korzysta ze szlaku, który przebiega najbliżej jego stolicy: tamtędy płyną jego dostawy i handel.
  Z.SZLAKI = {
    atlantyk: {"nazwa": "Szlak północnoatlantycki", "punkty": [[[27.5, -90], [24.6, -84.5], [23.9, -81.5], [25.6, -79.75], [29, -79.2], [33, -76.2], [37, -73.6], [40.3, -72.5], [41, -60], [45, -40], [48.5, -20], [48.8, -9]]]},
    polnocny: {"nazwa": "Szlak północnoeuropejski", "punkty": [[[48.8, -9], [49.8, -4], [50.25, -0.8], [50.95, 1.45], [53.5, 3.5], [57.7, 7.5], [57.95, 10.6], [57.2, 11.5], [56.3, 12.1], [55.7, 12.7], [54.95, 13.1], [55.0, 15.5], [55.6, 18.5]]], "kanaly": [8, 9]},
    srodziemny: {"nazwa": "Szlak śródziemnomorski", "punkty": [[[36, -9], [35.9, -5.75], [36.1, -3.6], [36.6, -1.5], [37.8, 4], [37.9, 9.6], [36.4, 13.2], [34.5, 20], [33, 28], [31.7, 32.3]]]},
    czerwony: {"nazwa": "Szlak Suez – Ocean Indyjski", "kanaly": [0, 1, 2], "punkty": [[[31.7, 32.3], [29.9, 32.55], [28.9, 32.9], [27.6, 33.9], [26.2, 35], [22, 37.9], [16, 41.2], [12.6, 43.4], [12.2, 47], [13, 55], [10, 65], [6, 77], [5.6, 80.8]]]},
    perski: {"nazwa": "Szlak z Zatoki Perskiej", "punkty": [[[28.5, 50], [26.6, 52.5], [26.4, 56.4], [24.8, 58.3], [20, 62], [13, 55]]]},
    malakka: {"nazwa": "Szlak Malakka – Daleki Wschód", "punkty": [[[5.6, 80.8], [6, 92], [5.6, 97.8], [4, 99.9], [2.5, 101.4], [1.35, 103.0], [1.05, 103.7], [1.3, 104.5], [3, 105.6], [8, 109.5], [15, 113.5], [21, 116], [24.5, 119.6], [30, 124], [34.2, 129.2]]]},
    pacyfik: {"nazwa": "Szlak północnopacyficzny", "punkty": [[[34.3, 141.5], [40, 155], [45, 170], [47, 180]], [[47, -180], [48, -160], [46, -140], [40, -128], [37, -123.8]]]},
    panama: {"nazwa": "Szlak panamski", "kanaly": [5], "punkty": [[[40.3, -72.5], [30, -71], [22, -63.5], [15, -66], [13.6, -73], [10.2, -79.8], [8.2, -79.4], [6, -80.6], [8, -88], [14, -98], [22, -112.5], [32, -120.5], [37, -123.8]]]},
    przyladek: {"nazwa": "Szlak wokół Afryki", "punkty": [[[36, -9], [31, -12.5], [20, -19], [8, -17.5], [0, -8], [-15, 5], [-30, 13], [-36, 18], [-36.5, 25], [-33, 40], [-28, 52], [-15, 58], [0, 62], [10, 65]]]},
    poludniowy: {"nazwa": "Szlak południowoatlantycki", "punkty": [[[20, -19], [5, -28], [-8, -32], [-23, -39], [-34, -50], [-36, -54.5]]]},
    australijski: {"nazwa": "Szlak australijski", "punkty": [[[5.6, 80.8], [-10, 95], [-25, 108], [-35.5, 113.5], [-37, 125], [-37.5, 134]], [[-34.2, 152.8], [-22, 157], [-11.5, 164.5], [5, 158], [20, 148], [34.3, 141.5]]]}
  };

  // ---- Koncesje wymuszane groźbą (akcja „ultimatum”) ----
  Z.KONCESJE = {
    gospodarcza: { nazwa: 'Koncesja gospodarcza', ikona: '💰', opis: 'przez 8 tur oddaje ci 10% swoich podatków, a od razu przekazuje część najcenniejszego zapasu surowców (do 8 000 t albo 80 kg)' },
    polityczna:  { nazwa: 'Koncesja polityczna', ikona: '🏛️', opis: 'zrywa wszystkie swoje sojusze i przez 8 tur nie zawrze nowych; rosną u niego obce wpływy, a twoja dyplomacja zyskuje pół kroku' },
    wojskowa:    { nazwa: 'Koncesja wojskowa', ikona: '🪖', opis: 'demobilizuje część wojsk (każdy rodzaj −1/2 kroku) i na 8 tur oddaje ci bazy: twoje wojska +10% siły, a on traci premię obrońcy przeciw tobie' }
  };

  // ---- Katastrofy ---------------------------------------------------------------------
  Z.KATASTROFY = {
    lokalne: ['trzesienie', 'huragan', 'powodz', 'tornado', 'susza', 'epidemia'],
    globalne: {
      kryzysNaftowy: { nazwa: 'Kryzys naftowy', opis: 'ropa i gaz w nowych kontraktach i na czarnym rynku droższe o 60%', tury: 3 },
      recesja:       { nazwa: 'Światowa recesja', opis: 'podatki wszystkich państw niższe o 15%', tury: 3 },
      zator:         { nazwa: 'Zator w cieśninie', opis: 'surowce płynące tą drogą są dla wszystkich droższe o 50% i idą o turę dłużej', tury: 2 },
      pandemia:      { nazwa: 'Pandemia', opis: 'poparcie w każdym państwie −5%, podatki niższe o 10%', tury: 2 },
      krachZlota:    { nazwa: 'Krach na rynku złota', opis: 'złoto sprzedaje się o 30% taniej', tury: 3 }
    }
  };

  // ---- Zdolności specjalne państw ------------------------------------------------
  // Które państwo ma którą zdolność (i jakie stałe bonusy) – zapisane w scenariusze/bonusy-stale.js.
  // Tu jest tylko to, co dana zdolność robi; liczby można zmieniać.
  Z.ZDOLNOSCI = {
    dolar:       { nazwa: 'Dolar walutą świata', opis: 'kontrakty surowcowe tańsze o 10%', rabatKart: 0.9 },
    dyscyplina:  { nazwa: 'Żelazna dyscyplina', opis: 'korupcja zawsze wynosi 0%', bezKorupcji: true },
    gazociagi:   { nazwa: 'Gazociągi', opis: 'co turę +1 000 t gazu za darmo', surowce: { gaz: 1 } },
    obrona:      { nazwa: 'Wojna obronna', opis: 'jako obrońca ma +50% siły zamiast +20%', obronca: 1.5 },
    mosad:       { nazwa: 'Mosad', opis: 'co turę +20 agentów wywiadu zagranicznego', przyrost: { wywiadZ: 0.2 } },
    opor:        { nazwa: 'Gospodarka oporu', opis: 'obce blokady cieśnin na to państwo nie działają', bezBlokad: true },
    rezerwisci:  { nazwa: 'Rezerwiści', opis: 'mobilizacja nie kosztuje surowców', darmowaMobilizacja: true },
    niezaangazowanie: { nazwa: 'Niezaangażowanie', opis: 'miejsce na 2 dodatkowe umowy handlowe', umowy: 2 },
    gielda:      { nazwa: 'Giełda w Londynie', opis: 'sprzedaje surowce za 85% ceny zamiast 60%', sprzedaz: 0.85 },
    atom:        { nazwa: 'Energetyka jądrowa', opis: 'zaczyna grę z gotową elektrownią', start: { elektrownia: 1 } },
    przemysl:    { nazwa: 'Przemysł', opis: 'budowa infrastruktury trwa o 1 turę krócej', szybszaBudowa: 1 },
    armia:       { nazwa: 'Modernizacja armii', opis: 'rozwój wojska tańszy o 30%', rabatRozwoju: { wojsko: 0.7 } },
    madeinitaly: { nazwa: 'Made in Italy', opis: 'każda firma daje 7 mld $ PKB zamiast 5', pkbFirmy: 7 },
    kaizen:      { nazwa: 'Kaizen', opis: 'rozwój technologii tańszy o 30%', rabatRozwoju: { technologia: 0.7 } },
    most:        { nazwa: 'Most między kontynentami', opis: 'umowy handlowe dają +9% podatków zamiast +6%', podatkiUmowa: 0.09 },
    ruda:        { nazwa: 'Zagłębie rudy', opis: 'co turę +2 000 t rudy żelaza za darmo', surowce: { zelazo: 2 } },
    czebole:     { nazwa: 'Czebole', opis: 'odkup budynków od inwestorów tańszy o 30%', rabatKupna: 0.7 },
    nikiel:      { nazwa: 'Nikiel i kobalt', opis: 'co turę +10 kg kobaltu za darmo', surowce: { kobalt: 1 } },
    ropa:        { nazwa: 'Pola naftowe', opis: 'co turę +1 000 t ropy za darmo', surowce: { ropa: 1 } },
    suez:        { nazwa: 'Opłaty za Kanał Sueski', opis: '+50 mln $ co turę, dopóki kontroluje kanał', oplaty: { ciesnina: 'suez', kwota: 5 } },
    oczy:        { nazwa: 'Pięcioro Oczu', opis: 'zawsze poznaje sprawcę operacji tajnej przeciw sobie', wykrywa: true },
    kryzysy:     { nazwa: 'Zahartowani kryzysami', opis: 'chaos przy niskim poparciu nie niszczy działów', bezChaosu: true }
  };
  // parametry zdolności państwa (pusty obiekt, gdy państwo żadnej nie ma)
  Z.zd = (stan, n) => Z.ZDOLNOSCI[stan.narody[n].zdolnosc] || {};
  const zdN = N => Z.ZDOLNOSCI[N.zdolnosc] || {};

  // ---- Cieśniny i kanały (kto je kontroluje, zapisane w scenariuszu) ----------
  // sur = surowce, których zamówienia drożeją i opóźniają się państwu objętemu blokadą
  Z.CIESNINY = {
    ormuz:   { nazwa: 'Cieśnina Ormuz', s: [26.6, 56.4], sur: ['ropa', 'gaz'] },
    bab:     { nazwa: 'Bab al-Mandab', s: [12.6, 43.4], sur: ['ropa', 'uran'] },
    suez:    { nazwa: 'Kanał Sueski', kanal: true, s: [30.5, 32.4], sur: ['wegiel', 'uran'] },
    bosfor:  { nazwa: 'Bosfor', s: [41.1, 29.1], sur: ['wegiel', 'zelazo'] },
    malakka: { nazwa: 'Cieśnina Malakka', s: [2.6, 101.3], sur: ['rzadkie', 'kobalt'] },
    panama:  { nazwa: 'Kanał Panamski', kanal: true, s: [9.1, -79.7], sur: ['zloto', 'zelazo'] }
  };

  // ---- Ustawienia zasad (tu najłatwiej zmieniać balans gry) -------------------
  Z.ZASADY = {
    maxPoziom: 10, minPoziom: -5, minStabilnosc: -5,
    minWojsko: -3,                 // najniższy poziom wojsk lądowych, floty i lotnictwa: 100 tys. żołnierzy, 5 okrętów, 40 samolotów – niżej nic ich nie zbije
    skarbStart: 60,
    zapasStart: { wegiel: 8, gaz: 8, ropa: 8, zelazo: 5 },
    // bonusy przed grą
    zestawowOdkrytych: 3, zestawowZakrytych: 2,   // zakryte = „high risk high reward”
    punktyZestawu: 14,             // suma plusów w zwykłym zestawie (każdy dział dostaje co najmniej +1)
    // podatki
    podatkiBaza: 30, podatkiZaGospodarke: 10, podatkiZaFirme: 5,
    podatkiTech: 0.03, podatkiStab: 0.03, podatkiKorupcja: 0.06, podatkiWplywy: 0.04, podatkiUmowa: 0.08,
    okupacja: 0.5,                 // zdobyte ziemie dają połowę
    // sklep
    kosztRozwoju: 16,              // × docelowy poziom
    kosztRedukcji: 50,             // obniżenie korupcji / wpływów o 1 (+10 za każdy obecny poziom)
    znizkaTech: 0.03, doplataKorupcja: 0.03,
    // wojna pozycyjna: postawa na każdym froncie (natarcie / równowaga / obrona) i okopy.
    // natarcie, obrona = mnożnik siły przy ruchu frontu na koniec tury; strona w obronie nie posuwa się naprzód, ale co turę buduje okopy
    // (każdy poziom +okop do obrony, najwyżej okopyMax); poza obroną okopy słabną o poziom na turę, szturm lądowy albo natarcie je porzuca;
    // straty = ile kroku wojsk lądowych co turę kosztuje natarcie; wyczerpanie = o ile słabnie nacierający przy froncie +100 (liniowo)
    pozycyjna: { natarcie: 1.15, obrona: 1.25, okop: 0.1, okopyMax: 3, straty: 0.1, wyczerpanie: 0.3 },
    // sojusz (traktat, nie zależność): wspólne manewry (+siła wojsk za każdego sojusznika, najwyżej manewryMax), wymiana wywiadowcza
    // (obce operacje tajne trudniejsze o „wywiad” za sojusznika), tańsze kontrakty między sojusznikami, słabszy technologicznie dogania silniejszego
    sojusz: { manewry: 0.05, manewryMax: 3, wywiad: 0.04, kontrakty: 0.15, technologia: 0.08 },
    // staż umów: co „co” tur trwania umowy handlowej jej dochód rośnie o „podatki” (najwyżej „max” razy),
    // a relacje partnerów handlowych i sojuszników rosną dodatkowo o „relacje”
    staz: { co: 4, podatki: 0.01, max: 4, relacje: 2 },
    // pakt o nieagresji: trwa „tury”; relacje +start przy podpisaniu i +relacje co turę; złamanie (wypowiedzenie wojny):
    // poparcie −stabilnosc kroków i relacje −opinia u wszystkich mocarstw
    pakt: { tury: 8, start: 10, relacje: 2, stabilnosc: 1, opinia: 10 },
    // rozbudowa budynków: mnożnik efektu na poziomach 1–4 (poziom 2 = pełna wartość z listy BUDYNKI);
    // nowy budynek kosztuje „poziomy[1]” pełnej ceny, rozbudowa = przyrost mnożnika × pełna cena × cena
    rozbudowa: { poziomy: [0, 0.6, 1, 1.5, 2.25], cena: 0.85 },
    zbrojeniowniaMax: 4.5,         // fabryki zbrojeniowe razem dają najwyżej +45% siły wojsk
    // złoża mocarstw (plik scenariusze/zloza.js): wielkość złoża 0–5 → mnożnik wydobycia każdej kopalni tego surowca;
    // 0 = brak złoża, kopalni nie da się zbudować; zdobyte = wielkość złoża, gdy mocarstwo zdobędzie terytorium eksportera
    zloza: { mnoznik: { 1: 0.5, 2: 0.75, 3: 1, 4: 1.25, 5: 1.5 }, nazwy: ['brak', 'ubogie', 'małe', 'średnie', 'bogate', 'ogromne'], zdobyte: 3 },
    // kontrakty surowcowe (zamiast kart): państwo-eksporter sprzedaje co turę stałą ilość surowca po cenie ustalonej przy podpisaniu
    kontrakty: {
      // łączna podaż surowca u zwykłych państw = liczba mocarstw w scenariuszu × tyle jednostek na turę (× mnoznik);
      // poziomy z pliku scenariusze/eksport.js dzielą tę podaż między eksporterów
      podaz: { wegiel: 2.2, ropa: 4.8, gaz: 2.2, zelazo: 2.6, uran: 0.5, rzadkie: 0.6, kobalt: 0.5, zloto: 0.6 }, mnoznik: 1,
      czas: { 4: 1, 8: 0.95, 12: 0.9 },   // długość kontraktu (tury) → mnożnik ceny
      // cena zależy od relacji z dostawcą: ≥ przyjazne taniej, < chlodne drożej, < minRelacje odmowa
      przyjazne: 60, rabatPrzyjazny: 0.1, chlodne: 20, doplataChlodna: 0.15, minRelacje: -20,
      rabatUmowy: 0.1,             // umowa handlowa z dostawcą
      rabatSatelity: 0.25,         // państwo satelickie sprzedaje patronowi taniej i nigdy mu nie odmawia
      naftowy: 1.6,                // kryzys naftowy: ropa i gaz w nowych kontraktach i na czarnym rynku
      // ile kontraktów naraz: limit + 1 za każde „dyplomacja” kroków dyplomacji (1 krok = 10 placówek) + port + umowy handlowe
      limit: 3, dyplomacja: 2, port: 2, umowa: 1,
      kara: 2, relacjeZerwania: 15,    // zerwanie: wartość tylu dostaw dla drugiej strony i tyle punktów relacji mniej
      brakMax: 2,                  // tyle nieopłaconych dostaw z rzędu zrywa kontrakt (z karą)
      wojnaDostawcy: 0.5,          // dostawca w stanie wojny dostarcza tę część
      zyskEksportera: 0.5,         // tyle ceny trafia do skarbca zwykłego państwa-eksportera (reszta to koszty wydobycia i transportu)
      zdobyte: 0.5,                // mocarstwo, które zdobyło terytorium eksportera: tyle jego eksportu trafia co turę do magazynów mocarstwa
      eksportMax: 12,              // mocarstwo może wystawić na eksport najwyżej tyle jednostek surowca na turę
      relacje: 2,                  // podpisanie kontraktu poprawia relacje
      // czarny rynek: mała ilość od ręki, drogo, raz na turę (dostawa w następnej turze)
      czarny: { ile: 5, cena: 2 },
      // zwykłe państwa (nie mocarstwa) nie podpisują kontraktów – zaopatrują się same na rynku krajowym
      krajowy: { ile: 10, cena: 1.15, naTure: 2 }
    },
    sprzedaz: 0.6,                 // sprzedaż surowca: 60% ceny bazowej (złoto: 70%)
    // tanie programy: 1/5 kroku działu za 25% ceny pełnego kroku, bez surowców, raz na turę w każdym dziale
    program: { czesc: 0.2, cena: 0.25 },
    // operacje tajne ponad darmowy limit: każda kolejna droższa o 50%; najwyżej tyle operacji na turę
    operacjaDoplata: 0.5, operacjiMax: 6,
    // bank złota: złoto w banku drożeje co turę o 7,5% (najwyżej +200%)
    bank: { procent: 0.075, max: 2 },
    potegaBudynkiMax: 10,          // budynki dają najwyżej tyle punktów potęgi
    // katastrofy: szansa lokalnej (dla każdego państwa co turę) i globalnej (dla świata co turę)
    katastrofy: { lokalna: 0.06, globalna: 0.07 },
    szczescie: 0.07,               // szansa na dobre wydarzenie w państwie (co turę)
    // spory graniczne: co turę taka szansa, że dwa losowe sąsiadujące państwa się pokłócą (relacje −35)
    sporGraniczny: 0.5,
    pojemnosc: 30, pojemnoscMagazynu: 20,
    // utrzymanie (co turę)
    zuzycieObywateli: { wegiel: 1, gaz: 1, ropa: 1 },
    // utrzymanie wojsk: × poziom danego rodzaju wojsk, zaokrąglone w górę
    zuzycieWojska: { wojsko: { zelazo: 0.5 }, flota: { ropa: 0.5 }, lotnictwo: { ropa: 0.5 } },
    zuzycieWojna: 2,               // w czasie wojny wojsko zużywa 2× więcej
    mobilizacja: { sur: { zelazo: 4, ropa: 2 }, premia: 1.3 },
    // wojna
    // tempo = jak szybko front rusza się sam na koniec tury; tempoOfensywy = skala ofensywy i kontrataku
    wojna: { tempo: 110, tempoOfensywy: 130, obronca: 1.2, sojusznik: 0.5, los: 0.15, niezaopatrzone: 0.5, kontrybucja: 0.25, zmeczenie: 4 },
    // dyplomacja
    umowyBaza: 2, przywilejProcent: 0.08, przywilejTury: 8, blokadaTury: 6, blokadaCena: 1.5,
    // zwycięstwo
    // zadania: wygrywa ten, kto pierwszy uzbiera tyle punktów za wykonane zadania
    // male = ile małych zadań dostaje państwo na początku gry (nowych potem nie ma – można tylko wymieniać);
    // wymiana = cena pierwszej wymiany małego zadania, każda następna × wzrost
    zadania: { cel: 60, male: 5, wojskowe: 2, wymiana: 10, wzrost: 1.5 },   // wojskowe = ile z małych zadań wymaga operacji wojskowych
    // siła na froncie: udział rodzajów wojsk (front lądowy – jest granica lądowa; morski – tylko przez morze)
    front: { lad: { wojsko: 0.7, lotnictwo: 0.3, flota: 0 }, morze: { flota: 0.5, lotnictwo: 0.3, wojsko: 0.2 }, ogolna: { wojsko: 0.5, flota: 0.25, lotnictwo: 0.25 } },
    // operacje specjalne: jedna na turę dla każdego rodzaju wojsk; blokada morska i wgląd ze zwiadu trwają tyle tur
    // rajd: łup = część skarbca celu (z górną granicą) i tyle jednostek jego najcenniejszego zapasu
    specjalne: { blokadaTury: 4, zwiadTury: 4, desant: 25, strata: 0.2, lupSkarb: 0.1, lupMax: 40, lupSurowca: 8 },
    // ochrona prewencyjna: jedna „tarcza” odpiera jeden dowolny atak (operację tajną, operację specjalną, działanie wojenne);
    // działa tyle tur, naraz można mieć najwyżej max, każda kolejna droższa o wzrost
    ochrona: { koszt: 12, wzrost: 0.5, max: 3, tury: 4 },
    // dobre relacje: każde państwo z relacjami ≥ prog daje +podatki (najwyżej max państw);
    // umowa handlowa z państwem o relacjach ≥ umowaProg liczy się jak umowaMnoznik umowy
    przyjazn: { prog: 40, podatki: 0.02, max: 6, umowaProg: 60, umowaMnoznik: 1.5 },
    // wygrana bitwa o terytorium: zwycięzca przejmuje tę część budynków stojących na zdobytej ziemi i część skarbca pokonanego
    lupy: { budynki: 0.5, skarb: 0.15 },
    // prośba do sojusznika: daje część skarbca (do max) i brakujący surowiec; o pomoc można prosić raz na tyle tur
    prosba: { tury: 4, czesc: 0.1, max: 30, surowiec: 5 },
    glowicaObrona: 0.1,            // każda głowica jądrowa: +10% siły w obronie
    // umowy handlowe: oprócz podatków każda daje +1 kontrakt surowcowy i tańsze kontrakty u tego partnera (kontrakty.rabatUmowy);
    // przy zablokowanym szlaku morskim umowy dają tylko tę część dochodu
    handel: { zablokowany: 0.5 },
    // firma zagraniczna: droższa od zwykłej, daje inwestorowi pkb (mld $), a gospodarzowi pkbGospodarza;
    // gospodarz przejmuje ją (nacjonalizacja), gdy relacje spadną do progu albo wybuchnie wojna
    inwestycje: { koszt: 45, tury: 2, pkb: 8, pkbGospodarza: 3, naPanstwo: 2, max: 5, relacje: 0, nacjonalizacja: -30 },
    // szlaki morskie: blokada szlaku trwa tyle tur i psuje relacje z każdym, kto z niego korzysta
    szlaki: { blokadaTury: 3, relacje: 8, konwoj: 3 },   // konwoj: tyle tur po przejęciu statków transporty okradzionego państwa są nietykalne
    // państwo satelickie (pokój z zapisem o zależności): oddaje patronowi część podatków, wychodzi z sojuszy, nie wypowiada wojen;
    // patron i satelita bronią się nawzajem jak sojusznicy; każdy satelita to punkty potęgi dla patrona
    satelita: { trybut: 0.2, wplywy: 2, potega: 3, relacje: -30 },
    // kontyngent: patron prosi państwo satelickie o wojska – po tyle kroków każdego rodzaju wojsk (1 krok = 50 tys. żołnierzy,
    // 5 okrętów, 20 samolotów) na tyle tur; potem wojska wracają. Bunt, uwolnienie albo przewrót odsyłają je od razu.
    kontyngent: { tury: 6, kroki: 1, relacje: 5 },
    // koncesje wymuszane groźbą: potrzebna przewaga wojskowa (siła żądającego / obrona celu razem z sojusznikami);
    // koncesja trwa „tury”; gospodarcza: część podatków + surowiec, polityczna: zerwane sojusze, wojskowa: demobilizacja i bazy
    koncesje: { przewaga: 1.3, tury: 8, podatki: 0.1, surowiec: 8, demobilizacja: 0.5, bazy: 0.1, bazyMax: 3, wplywy: 2, dyplomacja: 0.5,
                relacje: 15, odmowa: 25, opinia: 5, przerwa: 6, casus: 3, poparcie: 0.3 },
    // finansowanie opozycji: stała opłata co turę, poparcie w państwie celu spada; wykrycie kończy finansowanie i psuje relacje;
    // gdy poparcie spadnie do „przewrotOd”, co turę jest szansa „przewrot” na przewrót i przyjazny rząd
    opozycja: { koszt: 6, efekt: 0.3, max: 2, wykrycie: 0.1, przewrotOd: -3, przewrot: 0.25, relacje: 40, poPrzewrocie: 60 }
  };

  // opis budynku: co daje nowy (poziom 1) i co po pełnej rozbudowie
  Z.poziomyBudynku = () => Z.ZASADY.rozbudowa.poziomy;
  Z.maxPoziomBudynku = () => Z.ZASADY.rozbudowa.poziomy.length - 1;
  Z.efektBudynku = (typ, poz) => Z.BUDYNKI[typ].efekt(Z.ZASADY.rozbudowa.poziomy[poz || 1]);
  for (const [typ, B] of Object.entries(Z.BUDYNKI)) B.opis = `${Z.efektBudynku(typ, 1)}; po pełnej rozbudowie (poziom ${Z.maxPoziomBudynku()}): ${Z.efektBudynku(typ, Z.maxPoziomBudynku())}`;

  // ---- Losowanie z ziarnem (ten sam wynik u wszystkich graczy online) --------
  function los(stan) {
    let t = (stan.los = (stan.los + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  Z.los = los;
  const wybierz = (stan, lista) => lista[Math.floor(los(stan) * lista.length)];
  const zaokr = (x, m = 10) => Math.round(x * m) / m;
  const ogr = (x, a, b) => Math.max(a, Math.min(b, x));
  // liczby wpisane przez gracza: puste pole albo śmieci liczą się jako 0
  const calk = x => (Number.isFinite(+x) ? Math.floor(+x) : 0);
  const kwotaOk = x => (Number.isFinite(+x) ? zaokr(+x) : 0);
  const klucz = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const KW = ['I', 'II', 'III', 'IV'];

  // ---- Jednostki: tylko wygląd. Zasady liczą na wewnętrznych liczbach, tu zamieniamy je na mln $, tony, żołnierzy… ----
  // liczba po polsku: spacja co trzy cyfry, przecinek dziesiętny
  function liczba(x, miejsc = 0) {
    const v = Math.abs(x);
    let [c, u] = v.toFixed(miejsc).split('.');
    c = c.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
    u = (u || '').replace(/0+$/, '');
    const zero = +v.toFixed(miejsc) === 0;
    return (x < 0 && !zero ? '−' : '') + c + (u ? ',' + u : '');
  }
  Z.liczba = liczba;
  // pieniądze: 1 wewnętrzna jednostka = 10 mln $
  Z.MLN = 10;
  Z.kasa = function (x) {
    const mln = x * Z.MLN;
    return Math.abs(mln) >= 1000 ? `${liczba(mln / 1000, 2)} mld $` : `${liczba(mln)} mln $`;
  };
  // surowce: masowe w tonach (×1000 t), cenne w kg (×10 kg; od 1000 kg w tonach)
  Z.mnoznikSurowca = s => (Z.SUROWCE[s].tony ? 1000 : 10);
  Z.jednostkaSurowca = s => (Z.SUROWCE[s].tony ? 't' : 'kg');
  Z.ilosc = function (s, ile) {
    if (Z.SUROWCE[s].tony) return `${liczba(ile * 1000)} t`;
    const kg = ile * 10;
    return Math.abs(kg) >= 1000 ? `${liczba(kg / 1000, 2)} t` : `${liczba(kg)} kg`;
  };
  // działy: poziom → prawdziwa wartość (np. poziom 2 wojska = 350 tys. żołnierzy)
  Z.pkb = L => (L >= 0 ? Z.ZASADY.podatkiBaza + Z.ZASADY.podatkiZaGospodarke * L : Z.ZASADY.podatkiBaza * (1 + L / 6));
  Z.wartoscDzialu = (k, L) => (k === 'gospodarka' ? Z.pkb(L) : Z.DZIALY[k].jedn.baza + Z.DZIALY[k].jedn.krok * L);
  Z.fmtDzial = (k, L, krotko) => liczba(Z.wartoscDzialu(k, L), 1) + (krotko ? Z.DZIALY[k].jedn.kr : Z.DZIALY[k].jedn.po);
  // zmiana między dwoma poziomami, np. „+50 tys. żołnierzy”
  Z.zmiana = function (k, od, ku) {
    const r = Z.wartoscDzialu(k, ku) - Z.wartoscDzialu(k, od), J = Z.DZIALY[k].jedn;
    return (r > 0 ? '+' : r < 0 ? '−' : '') + liczba(Math.abs(r), 1) + (J.proc ? J.kr : J.po);
  };
  Z.silaPkt = x => Math.round(x * 100);   // siła wojska pokazywana w punktach (100 = armia startowa)

  Z.scen = stan => global.SCENARIUSZE[stan.scenariusz];
  Z.nazwaT = (stan, t) => Z.scen(stan).terytoria[t].n;
  Z.sasiedzi = (stan, t) => Z.scen(stan).terytoria[t].sas;
  Z.data = stan => `${KW[stan.kwartal - 1]} kw. ${stan.rok}`;
  Z.naTurze = stan => stan.kolejnosc[stan.kolej];

  // Państwa o nazwach w liczbie mnogiej: „Niemcy odrzucają”, a nie „Niemcy odrzuca”
  const MNOGIE = ['Stany Zjednoczone', 'Chiny', 'Niemcy (III Rzesza)', 'Niemcy', 'Włochy', 'Indie', 'Węgry', 'Czechy', 'Filipiny', 'Bahamy', 'Wyspy Salomona', 'Zjednoczone Emiraty Arabskie'];
  const CZAS = { zrywa: 'zrywają', traci: 'tracą', łamie: 'łamią', znosi: 'znoszą', zamyka: 'zamykają', wypowiada: 'wypowiadają', wygrywa: 'wygrywają', udaremnia: 'udaremniają',
    przestaje: 'przestają', przekazuje: 'przekazują', osiąga: 'osiągają', odrzuca: 'odrzucają', odradza: 'odradzają', dotrzymuje: 'dotrzymują', przyjmuje: 'przyjmują',
    zdobywa: 'zdobywają', wysyła: 'wysyłają', sprzedaje: 'sprzedają', kupuje: 'kupują', otrzymuje: 'otrzymują', kontroluje: 'kontrolują', chce: 'chcą', ma: 'mają', jest: 'są' };
  const CZAS2 = [['– chce ', '– chcą '], ['to, co dostaje', 'to, co dostają'], ['wycenia na', 'wyceniają na'], ['a oczekuje', 'a oczekują'], ['– uważa, że wygrywa', '– uważają, że wygrywają'], ['nie zyskuje', 'nie zyskują'], ['– nie wystąpi ', '– nie wystąpią '], [' i wypowiada wojnę', ' i wypowiadają wojnę']];
  const GRAM = new RegExp('(' + MNOGIE.map(x => x.replace(/[()]/g, '\\$&')).join('|') + ') (nie )?(' + Object.keys(CZAS).join('|') + ')(?=[ .,!:;]|$)', 'g');
  function gram(t) {
    if (typeof t !== 'string') return t;
    let bylo = false;
    t = t.replace(GRAM, (c, nazwa, nie, cz) => { bylo = true; return nazwa + ' ' + (nie || '') + CZAS[cz]; });
    if (bylo) for (const [a, b] of CZAS2) t = t.replace(a, b);
    return t;
  }
  Z.gram = gram;
  function wpis(stan, tekst, typ = 'info', kto = [], tylko = null) {
    tekst = gram(tekst);
    stan.dziennikNr = (stan.dziennikNr || 0) + 1;
    stan.dziennik.push({ nr: stan.dziennikNr, r: stan.runda, d: Z.data(stan), tekst, typ, kto, tylko });
    if (stan.dziennik.length > 400) stan.dziennik.splice(0, stan.dziennik.length - 400);
  }
  Z.wpis = wpis;

  // ---- Nowa gra -----------------------------------------------------------------
  // ustawienia: { scenariusz: '1936', gracze: ['255','290'], ziarno?: liczba }
  Z.nowaGra = function (ust) {
    const sc = global.SCENARIUSZE[ust.scenariusz];
    const stan = {
      wersja: Z.WERSJA_ZAPISU, scenariusz: sc.id, runda: 1, rok: sc.rok, kwartal: sc.kwartal,
      los: ust.ziarno || (Date.now() & 0x7fffffff), narody: {}, t: {}, t0: {},
      sojusze: JSON.parse(JSON.stringify(sc.sojusze)), wojny: [], relacje: {}, propozycje: [],
      umowy: [], przywileje: [], blokady: [], blokadyMorskie: [], blokadySzlakow: [], inwestycje: [],
      satelity: [], koncesje: [], opozycja: [], kontyngenty: [],
      pakty: [],       // pakty o nieagresji: { a, b, od, do }
      kontrakty: [],   // kontrakty surowcowe: { id, od (dostawca), dla (kupiec), s, ile (na turę), cena (za jednostkę), zostalo, tury }   // zależności (s = satelita, p = patron), koncesje (od → dla), finansowanie opozycji (od → cel)
      dziennik: [], dziennikNr: 0, kolejnosc: [], kolej: 0, nastepneId: 1, koniec: null, kryzys: null
    };
    for (const [id, t] of Object.entries(sc.terytoria)) {
      stan.t[id] = { w: t.w, r: t.w };
      stan.t0[t.w] = (stan.t0[t.w] || 0) + 1;
    }
    const stale = (global.BONUSY_STALE || {})[sc.id] || {};
    for (const [id, n] of Object.entries(sc.narody)) {
      const d = {}; for (const k in Z.DZIALY) d[k] = 0;
      const sur = {}; for (const s in Z.SUROWCE) sur[s] = Z.ZASADY.zapasStart[s] || 0;
      const N = stan.narody[id] = {
        nazwa: n.nazwa, kolor: n.kolor, stolica: n.stolica, agresja: n.agresja || 0.03,
        gracz: ust.gracze.includes(id) && (!sc.grywalne || sc.grywalne.includes(id)) ? 'czlowiek' : 'ai', zyje: true, skarb: Z.ZASADY.skarbStart,
        d, sur, bud: Object.fromEntries(Object.keys(Z.BUDYNKI).filter(t => !Z.BUDYNKI[t].wybor).map(t => [t, 0])), kopalnie: {}, szyby: {}, urobek: {},
        budowy: [], dostawy: [], eksport: {}, czarny: 0, krajowy: {}, rozw: {}, ops: [], mob: 0, zaop: true, tura: 0, raport: [],
        stale: null, zdolnosc: null, ul: {}, zestawy: null, zestaw: null,
        obiekty: [], czeka: [], bank: { ile: 0, premia: 0 }, prog: {}, ataki: [],
        licz: Object.assign({ ops: 0, programy: 0, pomoc: 0, spec: 0, bojowe: 0, zdobyte: 0 }, Object.fromEntries(Object.keys(Z.SPECJALNE).map(k => ['s_' + k, 0]))), dary: [], spec: [], wglad: {}, tarcze: [], napad: 0, przerob: [], glowice: 0, prosby: {}, zad: null, casus: {}, ultimata: {}, ult: 0, konwoj: 0
      };
      // stałe bonusy państwa (plik scenariusze/bonusy-stale.js – po kodzie albo po nazwie)
      // nowy zapis: { bonusy: {…}, zdolnosc: '…' }; stary: sama lista działów
      const st = stale[id] || stale[n.nazwa];
      if (st) {
        const bon = st.bonusy || (st.zdolnosc === undefined ? st : null);
        if (bon) { N.stale = bon; dodajBonus(N, bon); }
        if (Z.ZDOLNOSCI[st.zdolnosc]) {
          N.zdolnosc = st.zdolnosc;
          for (const [b, ile] of Object.entries(zdN(N).start || {})) for (let i = 0; i < ile; i++) { N.bud[b]++; N.obiekty.push({ typ: b, s: null, t: n.stolica, p: sc.terytoria[n.stolica].s.slice(), poz: 2 }); }
        }
      }
      // 3 zestawy odkryte + 2 zakryte („high risk high reward”) – komputer wybiera od razu, człowiek przed pierwszą turą
      N.zestawy = [];
      for (let i = 0; i < Z.ZASADY.zestawowOdkrytych; i++) N.zestawy.push({ b: losujZestaw(stan, false), ukryty: false });
      for (let i = 0; i < Z.ZASADY.zestawowZakrytych; i++) N.zestawy.push({ b: losujZestaw(stan, true), ukryty: true });
      if (zdN(N).bezKorupcji) N.zestawy.forEach(z => { z.b.korupcja = 0; });
      if (N.gracz === 'ai') wybierzZestaw(N, Math.floor(los(stan) * N.zestawy.length));
    }
    for (const [a, b] of sc.wojny) stan.wojny.push({ a, b, od: 1, postep: 0 });
    for (const s of stan.sojusze) for (const a of s.czlonkowie) for (const b of s.czlonkowie) if (a < b) stan.relacje[klucz(a, b)] = 70;
    for (const [a, b, v] of sc.relacje) stan.relacje[klucz(a, b)] = v;
    for (const w of stan.wojny) stan.relacje[klucz(w.a, w.b)] = -100;
    // zadania dostają gracze i mocarstwa z listy „grywalne” (reszta świata jest tłem i nie może wygrać)
    for (const [id, N] of Object.entries(stan.narody)) {
      if (N.gracz !== 'czlowiek' && sc.grywalne && !sc.grywalne.includes(id)) continue;
      N.zad = { duze: null, male: [], pkt: 0, zrobione: [], wymiany: 0, rozdane: false };
      for (let i = 0; i < Z.ZASADY.zadania.male; i++) N.zad.male.push(null);
    }
    ustalKolejnosc(stan);
    wpis(stan, `Początek gry: ${sc.nazwa}.`, 'wazne');
    return stan;
  };

  // Dolna granica poziomu: działy „na plus” mogą spaść poniżej zera, korupcja i wpływy nie
  const minPoziom = k => (Z.DZIALY[k].minus ? 0 : k === 'stabilnosc' ? Z.ZASADY.minStabilnosc : Z.DZIALY[k].wojskowy ? Z.ZASADY.minWojsko : Z.ZASADY.minPoziom);
  Z.minPoziom = minPoziom;
  function dodajBonus(N, b) {
    for (const [k, v] of Object.entries(b)) {
      if (!Z.DZIALY[k]) continue;
      N.d[k] = ogr(N.d[k] + v, minPoziom(k), Z.ZASADY.maxPoziom);
    }
  }
  // Ułamek kroku działu (np. +0,2 = 10 tys. żołnierzy). Po zebraniu pełnego kroku poziom rośnie; działa też w dół.
  function dodajUlamek(N, k, v) {
    const R = Z.ZASADY;
    N.ul = N.ul || {};
    let u = Math.round(((N.ul[k] || 0) + v) * 1000) / 1000;
    while (u >= 1 && N.d[k] < R.maxPoziom) { u -= 1; N.d[k]++; }
    while (u < 0 && N.d[k] > minPoziom(k)) { u += 1; N.d[k]--; }
    if (N.d[k] >= R.maxPoziom || u < 0) u = 0;
    N.ul[k] = Math.round(Math.min(u, 0.999) * 1000) / 1000;
  }
  // poziomy działów razem z ułamkami – do wzorów ciągłych (podatki, siła wojska, szanse operacji)
  function poziomy(N) {
    const p = {};
    for (const k in N.d) p[k] = N.d[k] + ((N.ul || {})[k] || 0);
    return p;
  }
  Z.poziomy = poziomy;
  function wybierzZestaw(N, i) {
    N.zestaw = N.zestawy[i].b;
    dodajBonus(N, N.zestaw);
    if (zdN(N).bezKorupcji) N.d.korupcja = 0;
    N.zestawy = null;
  }
  function potasuj(stan, lista) {
    const t = lista.slice();
    for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(los(stan) * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
    return t;
  }
  // Każdy zestaw ma wartość dla WSZYSTKICH działów.
  // Zwykły: każdy dział „na plus” dostaje +1…+4 (razem 12), korupcja i wpływy 0 albo +1.
  // Zakryty (high risk high reward): 2–4 działy +4…+7, dwa działy −1…−3, reszta 0…+2, korupcja i wpływy +1…+3.
  function losujZestaw(stan, ryzykowny) {
    const plus = Object.keys(Z.DZIALY).filter(d => !Z.DZIALY[d].minus);
    const k3 = () => Math.floor(los(stan) * 3);
    const b = {};
    if (!ryzykowny) {
      for (const d of plus) b[d] = 1;
      let pkt = Z.ZASADY.punktyZestawu - plus.length;
      while (pkt > 0) { const d = wybierz(stan, plus); if (b[d] < 4) { b[d]++; pkt--; } }
      b.korupcja = los(stan) < 0.35 ? 1 : 0;
      b.wplywy = los(stan) < 0.35 ? 1 : 0;
    } else {
      const mocne = 2 + k3();
      potasuj(stan, plus).forEach((d, i) => {
        b[d] = i < mocne ? 4 + Math.floor(los(stan) * 4) : i < mocne + 2 ? -(1 + k3()) : k3();
      });
      b.korupcja = 1 + k3();
      b.wplywy = 1 + k3();
    }
    // kolejność jak na liście działów
    const wynik = {};
    for (const d in Z.DZIALY) wynik[d] = b[d];
    return wynik;
  }

  function ustalKolejnosc(stan) {
    stan.kolejnosc = Object.keys(stan.narody).filter(n => stan.narody[n].zyje)
      .sort((a, b) => Z.potega(stan, b) - Z.potega(stan, a) || (a < b ? -1 : 1));
    stan.kolej = 0;
  }

  // ---- Zapytania o stan ---------------------------------------------------------
  Z.terytoriaNarodu = (stan, n) => Object.keys(stan.t).filter(t => stan.t[t].w === n);
  // „Ziemie”: 1,0 = cały własny kraj. Każde państwo jest warte tyle samo, niezależnie od liczby regionów.
  Z.ziemie = function (stan, n) {
    let s = 0;
    for (const t of Object.values(stan.t)) if (t.w === n) s += (t.r === n ? 1 : Z.ZASADY.okupacja) / stan.t0[t.r];
    // okupacja frontowa: front przesunięty o X/100 = X% spornego terytorium zajęte przez nacierającego
    for (const w of stan.wojny) {
      if (!w.postep || (w.a !== n && w.b !== n)) continue;
      const zw = w.postep > 0 ? w.a : w.b, prz = zw === w.a ? w.b : w.a, c = Z.celFrontu(stan, zw, prz);
      if (!c) continue;
      const T = stan.t[c.cel], u = Math.min(1, Math.abs(w.postep) / 100) / stan.t0[T.r];
      if (prz === n) s -= u * (T.r === n ? 1 : Z.ZASADY.okupacja); else s += u * Z.ZASADY.okupacja;
    }
    return Math.max(0, s);
  };
  // Terytorium, o które toczy się walka: to, które padnie pierwsze, gdy „zw” wygra kampanię przeciw „prz”
  // (z = terytorium zwycięzcy, z którego idzie natarcie; typ: l = granica lądowa, m = morska). null = brak styku.
  Z.celFrontu = function (stan, zw, prz) {
    const P = stan.narody[prz];
    let najl = null, ocena = -1;
    for (const t of Z.terytoriaNarodu(stan, zw)) for (const [x, typ] of Object.entries(Z.sasiedzi(stan, t))) {
      if (stan.t[x].w !== prz) continue;
      const o = (typ === 'l' ? 30 : typ === 'm' ? 20 : 10) + (P.stolica === x ? 0 : 5) + (stan.t[x].r === zw ? 3 : 0);
      if (o > ocena || (o === ocena && x < najl.cel)) { ocena = o; najl = { z: t, cel: x, typ }; }
    }
    return najl;
  };
  // Lista okupacji frontowych do narysowania na mapie: kto, komu, które terytorium, skąd idzie natarcie, jaka część zajęta
  Z.okupacjeFrontowe = function (stan) {
    const lista = [];
    for (const w of stan.wojny) {
      if (!w.postep) continue;
      const zw = w.postep > 0 ? w.a : w.b, prz = zw === w.a ? w.b : w.a, c = Z.celFrontu(stan, zw, prz);
      if (c) lista.push({ kto: zw, komu: prz, t: c.cel, z: c.z, ulamek: Math.min(1, Math.abs(w.postep) / 100) });
    }
    return lista;
  };
  // „Wynik” wojny z punktu widzenia państwa n: front (−100…100), zajęte i stracone terytoria, czas trwania
  Z.wynikWojny = function (stan, n, x) {
    const w = Z.wojna(stan, n, x);
    if (!w) return null;
    const postep = w.a === n ? w.postep : -w.postep, T = Object.values(stan.t);
    const c = postep > 0 ? Z.celFrontu(stan, n, x) : postep < 0 ? Z.celFrontu(stan, x, n) : null;
    return { postep, zajete: T.filter(t => t.w === n && t.r === x).length, stracone: T.filter(t => t.w === x && t.r === n).length,
             tury: stan.runda - w.od + 1, front: Z.rodzajFrontu(stan, n, x), sporne: c ? c.cel : null,
             postawa: Z.postawa(stan, n, x), postawaWroga: Z.postawa(stan, x, n), okopy: Z.okopy(stan, n, x), okopyWroga: Z.okopy(stan, x, n) };
  };
  Z.umowyNarodu = (stan, n) => stan.umowy.filter(u => u.a === n || u.b === n).map(u => (u.a === n ? u.b : u.a));
  Z.maUmowe = (stan, a, b) => stan.umowy.some(u => (u.a === a && u.b === b) || (u.a === b && u.b === a));
  // dobre relacje się opłacają: przyjazne państwa (relacje ≥ prog) podnoszą podatki, a umowa z bliskim przyjacielem jest warta więcej
  // firmy zagraniczne (działające): należące do państwa n oraz stojące na jego ziemi
  Z.inwestycjeNarodu = (stan, n) => (stan.inwestycje || []).filter(i => i.od === n && !(i.za > 0) && stan.narody[i.w].zyje);
  Z.inwestycjeW = (stan, n) => (stan.inwestycje || []).filter(i => i.w === n && !(i.za > 0) && stan.narody[i.od].zyje);
  Z.kosztInwestycji = (stan, n) => zaokr(Z.ZASADY.inwestycje.koszt * (1 + 0.15 * (stan.inwestycje || []).filter(i => i.od === n).length) * doplata(stan.narody[n]));
  Z.przyjaciele = function (stan, n) {
    const w = [], prog = Z.ZASADY.przyjazn.prog;
    for (const x in stan.narody) if (x !== n && stan.narody[x].zyje && (stan.relacje[klucz(n, x)] || 0) >= prog) w.push(x);
    return w;
  };
  Z.wagaUmow = (stan, n) => Z.umowyNarodu(stan, n).reduce((a, x) => a + (Z.relacja(stan, n, x) >= Z.ZASADY.przyjazn.umowaProg ? Z.ZASADY.przyjazn.umowaMnoznik : 1), 0);
  // o ile umowy handlowe podnoszą podatki (0.16 = +16%); zablokowany szlak morski zmniejsza to o połowę
  Z.premiaHandlowa = (stan, n) => ((Z.zd(stan, n).podatkiUmowa || Z.ZASADY.podatkiUmowa) * Z.wagaUmow(stan, n) + Z.premiaStazu(stan, n)) * (Z.szlakZablokowany(stan, n) ? Z.ZASADY.handel.zablokowany : 1);
  Z.limitUmow = (stan, n) => Math.max(0, Z.ZASADY.umowyBaza + Math.floor(stan.narody[n].d.dyplomacja / 2)) + (Z.zd(stan, n).umowy || 0);
  Z.wolneUmowy = (stan, n) => Z.limitUmow(stan, n) - Z.umowyNarodu(stan, n).length;

  function brutto(stan, n) {
    const N = stan.narody[n], R = Z.ZASADY, d = poziomy(N);
    const zd = zdN(N);
    const male = Object.entries(Z.BUDYNKI).reduce((a, [typ, B]) => a + (B.pkb && N.bud[typ] ? B.pkb * mocTypu(N, typ) : 0), 0);   // warsztaty i inne małe budynki z PKB
    const inw = Z.inwestycjeNarodu(stan, n).length * R.inwestycje.pkb + Z.inwestycjeW(stan, n).length * R.inwestycje.pkbGospodarza;   // firmy zagraniczne: własne za granicą i cudze u siebie
    const podstawa = (Z.pkb(d.gospodarka) + (zd.pkbFirmy || R.podatkiZaFirme) * mocTypu(N, 'firma') + male + inw) * Z.ziemie(stan, n);   // PKB w mld $; podatki ≈ 1% PKB na turę
    const mnoznik = (1 + R.podatkiTech * d.technologia) * (1 + R.podatkiStab * d.stabilnosc) * (1 - R.podatkiKorupcja * d.korupcja)
      * (1 - R.podatkiWplywy * d.wplywy) * (1 + Z.premiaHandlowa(stan, n))
      * (1 + R.przyjazn.podatki * Math.min(R.przyjazn.max, Z.przyjaciele(stan, n).length))
      * (stan.kryzys && stan.kryzys.typ === 'recesja' ? 0.85 : stan.kryzys && stan.kryzys.typ === 'pandemia' ? 0.9 : 1);
    return { podstawa, mnoznik, brutto: Math.max(0, podstawa * mnoznik) };
  }
  // Co państwo oddaje innym ze swoich podatków: przywileje handlowe, koncesje gospodarcze i trybut dla patrona (razem najwyżej 60%)
  Z.daniny = function (stan, n, br) {
    const R = Z.ZASADY, b = br === undefined ? brutto(stan, n).brutto : br, lista = [];
    for (const x of stan.przywileje) if (x.od === n && stan.narody[x.dla].zyje) lista.push({ dla: x.dla, cz: R.przywilejProcent, co: 'przywilej' });
    for (const x of stan.koncesje) if (x.typ === 'gospodarcza' && x.od === n && stan.narody[x.dla].zyje) lista.push({ dla: x.dla, cz: R.koncesje.podatki, co: 'koncesja' });
    const pat = Z.patron(stan, n);
    if (pat) lista.push({ dla: pat, cz: R.satelita.trybut, co: 'trybut' });
    const suma = lista.reduce((a, x) => a + x.cz, 0), skala = suma > 0.6 ? 0.6 / suma : 1;
    for (const x of lista) x.ile = b * x.cz * skala;
    return lista;
  };
  Z.podatki = function (stan, n) {
    const p = brutto(stan, n);
    const oddaje = Z.daniny(stan, n, p.brutto).reduce((a, x) => a + x.ile, 0);
    let dostaje = 0;
    const platnicy = new Set(stan.przywileje.filter(x => x.dla === n).map(x => x.od).concat(stan.koncesje.filter(x => x.dla === n && x.typ === 'gospodarcza').map(x => x.od), Z.satelityNarodu(stan, n)));
    for (const x of platnicy) if (stan.narody[x].zyje) for (const d of Z.daniny(stan, x)) if (d.dla === n) dostaje += d.ile;
    // stały dochód ze zdolności (np. opłaty za Kanał Sueski)
    const o = Z.zd(stan, n).oplaty;
    const inne = o && Z.kontroler(stan, o.ciesnina) === n ? o.kwota : 0;
    return { podstawa: zaokr(p.podstawa), mnoznik: zaokr(p.mnoznik, 100), brutto: zaokr(p.brutto), oddaje: zaokr(oddaje), dostaje: zaokr(dostaje), inne, netto: zaokr(p.brutto - oddaje) };
  };

  Z.pojemnosc = (stan, n) => Math.floor(Z.ZASADY.pojemnosc + Z.ZASADY.pojemnoscMagazynu * mocTypu(stan.narody[n], 'magazyn')
    + Object.entries(Z.BUDYNKI).reduce((a, [typ, B]) => a + (B.pojemnosc && stan.narody[n].bud[typ] ? B.pojemnosc * mocTypu(stan.narody[n], typ) : 0), 0) + 1e-9);
  Z.wDrodze = (stan, n, s) => stan.narody[n].dostawy.reduce((x, d) => x + (d.s === s ? d.ile : 0), 0);
  // Złoża mocarstwa: wielkość 0–5 (zwykłe państwo nie ma wpisu – kopie wszystko jak na złożu średnim).
  // Mocarstwo bez własnego złoża, które zdobyło terytorium eksportera tego surowca, ma złoże „zdobyte”.
  Z.zloze = function (stan, n, s) {
    const wpis = ((global.ZLOZA || {})[stan.scenariusz] || {})[n];
    if (!wpis) return 3;
    const r = Math.max(0, Math.min(5, Math.round(wpis[s] || 0)));
    return r || ((Z.zlozaNarodu(stan, n)[s] || 0) > 0 ? Z.ZASADY.zloza.zdobyte : 0);
  };
  // mnożnik wydobycia kopalń; kopalnia zdobyta na wojnie (bez własnego złoża) pracuje zwyczajnie – stoi na cudzym złożu
  Z.mnoznikZloza = (stan, n, s) => Z.ZASADY.zloza.mnoznik[Z.zloze(stan, n, s)] || 1;
  Z.nazwaZloza = (stan, n, s) => Z.ZASADY.zloza.nazwy[Z.zloze(stan, n, s)];
  // mała kopalnia wydobywa połowę tego, co duża
  Z.wydobycieSzybu = s => Z.SUROWCE[s].wydobycie / 2;
  // gdzie państwo trzyma liczbę kopalń danego typu (surowiec → ile)
  const kopalnie = (N, typ) => (typ === 'kopalnia' ? N.kopalnie : typ === 'szyb' ? N.szyby : null);
  // „Moc” budynków danego typu: suma mnożników ich poziomów (kopalnie: dla jednego surowca).
  // Budynek, który jeszcze nie stoi na mapie (czeka na wskazanie miejsca), liczy się jak poziom 1.
  function mocTypu(N, typ, s) {
    const K = kopalnie(N, typ), mam = K ? (K[s] || 0) : (N.bud[typ] || 0);
    if (!mam) return 0;
    const P = Z.ZASADY.rozbudowa.poziomy;
    let w = 0, ile = 0;
    for (const o of N.obiekty) if (o.typ === typ && (!K || o.s === s)) { w += P[o.poz || 1] || P[1]; ile++; }
    return w + Math.max(0, mam - ile) * P[1];
  }
  Z.mocBudynkow = (stan, n, typ, s) => mocTypu(stan.narody[n], typ, s);
  // elektrownie: ile tys. t paliw obywatele oszczędzają na turę – najpierw węgiel, potem gaz, potem ropa (po 1 na surowiec)
  const oszczednosci = N => { const e = mocTypu(N, 'elektrownia'); return e ? { wegiel: Math.min(1, e), gaz: Math.min(1, Math.max(0, e - 1)), ropa: Math.min(1, Math.max(0, e - 2)) } : null; };
  Z.wydobycie = function (stan, n) {
    const w = {};
    const N = stan.narody[n];
    for (const s of Object.keys(N.kopalnie)) w[s] = mocTypu(N, 'kopalnia', s) * Z.SUROWCE[s].wydobycie * Z.mnoznikZloza(stan, n, s);
    for (const s of Object.keys(N.szyby)) w[s] = (w[s] || 0) + mocTypu(N, 'szyb', s) * Z.wydobycieSzybu(s) * Z.mnoznikZloza(stan, n, s);   // małe kopalnie
    // elektrownie: niepełny tysiąc ton oszczędności wraca do magazynu (pełne tysiące zmniejszają zużycie obywateli)
    const osz = oszczednosci(N);
    if (osz) for (const [s, q] of Object.entries(osz)) { const reszta = Math.round((q - Math.floor(q + 1e-9)) * 100) / 100; if (reszta > 0) w[s] = (w[s] || 0) + reszta; }
    for (const [s, ile] of Object.entries(Z.zd(stan, n).surowce || {})) w[s] = (w[s] || 0) + ile;   // darmowe surowce ze zdolności
    if (Z.mocarstwo(stan, n)) for (const [s, ile] of Object.entries(Z.zlozaNarodu(stan, n))) w[s] = (w[s] || 0) + ile * Z.ZASADY.kontrakty.zdobyte;   // zdobyte złoża eksportowe
    return w;
  };
  // Zużycie na turę: obywatele + wojsko
  Z.zuzycie = function (stan, n) {
    const N = stan.narody[n], R = Z.ZASADY;
    const cyw = Object.assign({}, R.zuzycieObywateli);
    const osz = oszczednosci(N);
    if (osz) for (const [s, q] of Object.entries(osz)) cyw[s] = Math.max(0, (cyw[s] || 0) - Math.floor(q + 1e-9));
    const wojna = Z.wrogowie(stan, n).length ? R.zuzycieWojna : 1;
    const woj = {};
    for (const [k, co] of Object.entries(R.zuzycieWojska)) for (const [s, q] of Object.entries(co)) woj[s] = (woj[s] || 0) + Math.ceil(q * Math.max(0, N.d[k])) * wojna;
    const razem = {};
    for (const x of [cyw, woj]) for (const [s, q] of Object.entries(x)) razem[s] = (razem[s] || 0) + q;
    return { cyw, woj, razem };
  };
  Z.blokadySurowcow = function (stan, n) {
    const s = new Set();
    if (stan.kryzys && stan.kryzys.typ === 'zator') Z.CIESNINY[stan.kryzys.c].sur.forEach(x => s.add(x));   // zator dotyka wszystkich
    if (Z.zd(stan, n).bezBlokad) return s;
    for (const b of stan.blokady) if (b.cel === n) Z.CIESNINY[b.c].sur.forEach(x => s.add(x));
    if (Z.blokadaMorska(stan, n) || Z.szlakZablokowany(stan, n)) for (const x in Z.SUROWCE) if (Z.SUROWCE[x].tony) s.add(x);   // blokada portów albo szlaku: wszystkie surowce masowe
    return s;
  };
  // szlak, z którego korzysta państwo: ten, który przebiega najbliżej stolicy (liczone raz na stolicę)
  const pamiecSzlakow = {};
  Z.szlakNarodu = function (stan, n) {
    const N = stan.narody[n], klucz2 = stan.scenariusz + '|' + N.stolica;
    if (pamiecSzlakow[klucz2]) return pamiecSzlakow[klucz2];
    const s0 = Z.scen(stan).terytoria[N.stolica].s;
    let najl = null, min = Infinity;
    for (const [id, S] of Object.entries(Z.SZLAKI)) for (const czesc of S.punkty) for (let i = 0; i < czesc.length - 1; i++) for (let u = 0; u <= 1; u += 0.25) {
      const lat = czesc[i][0] + (czesc[i + 1][0] - czesc[i][0]) * u, lng = czesc[i][1] + (czesc[i + 1][1] - czesc[i][1]) * u;
      let dl = Math.abs(lng - s0[1]); if (dl > 180) dl = 360 - dl;
      const d = Math.hypot(lat - s0[0], dl * Math.cos(s0[0] * Math.PI / 180));
      if (d < min) { min = d; najl = id; }
    }
    return (pamiecSzlakow[klucz2] = najl);
  };
  Z.uzytkownicySzlaku = (stan, szlak) => Object.keys(stan.narody).filter(x => stan.narody[x].zyje && Z.szlakNarodu(stan, x) === szlak);
  // blokada szlaku dotyka wszystkich jego użytkowników oprócz blokującego i jego sojuszników
  Z.blokadaSzlaku = (stan, szlak) => (stan.blokadySzlakow || []).find(b => b.szlak === szlak && b.do >= stan.runda) || null;
  Z.szlakZablokowany = function (stan, n) {
    const b = Z.blokadaSzlaku(stan, Z.szlakNarodu(stan, n));
    return b && b.kto !== n && !Z.wSojuszu(stan, n, b.kto) && !Z.zd(stan, n).bezBlokad ? b : null;
  };
  // kto pobiera dopłaty od zablokowanego państwa (blokada portów albo szlaku)
  Z.blokujacy = (stan, n) => { const b = Z.blokadaMorska(stan, n) || Z.szlakZablokowany(stan, n); return b ? b.kto : null; };
  Z.blokadaMorska = (stan, n) => (stan.blokadyMorskie || []).find(b => b.cel === n && b.do >= stan.runda) || null;
  Z.kontroler = (stan, c) => { const t = Z.scen(stan).ciesniny[c]; return t ? stan.t[t].w : null; };
  Z.ciesninyNarodu = (stan, n) => Object.keys(Z.CIESNINY).filter(c => Z.kontroler(stan, c) === n);

  Z.liczbaBudynkow = function (stan, n, typ, zBudowami) {
    const N = stan.narody[n];
    let ile = kopalnie(N, typ) ? Object.values(kopalnie(N, typ)).reduce((a, b) => a + b, 0) : N.bud[typ];
    if (zBudowami) ile += N.budowy.filter(b => b.typ === typ).length;
    return ile;
  };
  Z.wszystkieBudynki = (stan, n) => Object.keys(Z.BUDYNKI).reduce((s, typ) => s + Z.liczbaBudynkow(stan, n, typ), 0);
  // punkty potęgi za budynki: duży 1, mały pół
  Z.punktyBudynkow = (stan, n) => Object.keys(Z.BUDYNKI).reduce((s, typ) => s + Z.liczbaBudynkow(stan, n, typ) * (Z.BUDYNKI[typ].maly ? 0.5 : 1), 0);

  // Potęga – główny wynik państwa (ranking i warunek zwycięstwa)
  Z.potega = function (stan, n) {
    const N = stan.narody[n], d = N.d;
    let p = 0;
    for (const k in Z.DZIALY) p += Z.DZIALY[k].minus ? -d[k] : d[k];
    return Math.round(p + 10 * Z.ziemie(stan, n) + Math.min(Z.ZASADY.potegaBudynkiMax, Z.punktyBudynkow(stan, n)) + 2 * Z.umowyNarodu(stan, n).length + Z.ZASADY.satelita.potega * Z.satelityNarodu(stan, n).length);
  };

  // Siła wojska (bez dywizji – liczą się statystyki)
  // Trzy rodzaje wojsk: lądowe, morskie, lotnicze. Siła rodzaju = 1 + poziom (ujemny poziom: 1/2, 1/3, …)
  // × technologia, fabryki zbrojeniowe, poparcie, zaopatrzenie, mobilizacja.
  Z.WOJSKA = Object.keys(Z.DZIALY).filter(k => Z.DZIALY[k].wojskowy);
  Z.silaRodzaju = function (stan, n, k) {
    const N = stan.narody[n], R = Z.ZASADY, d = poziomy(N);
    const baza = d[k] >= 0 ? 1 + d[k] : 1 / (1 - d[k]);
    return baza * (1 + 0.08 * d.technologia) * (1 + 0.1 * Math.min(R.zbrojeniowniaMax, N.bud.zbrojeniownia ? mocTypu(N, 'zbrojeniownia') : 0)) * (1 + 0.02 * d.stabilnosc)
      * (N.zaop ? 1 : R.wojna.niezaopatrzone) * (N.mob === stan.runda ? R.mobilizacja.premia : 1) * (1 + Z.premiaManewrow(stan, n));
  };
  // front: 'lad' (jest granica lądowa), 'morze' (tylko przez morze) albo nic = ogólna siła państwa (ranking, odstraszanie)
  Z.silaWojska = function (stan, n, front) {
    const wagi = Z.ZASADY.front[front || 'ogolna'];
    return Z.WOJSKA.reduce((s, k) => s + (wagi[k] || 0) * Z.silaRodzaju(stan, n, k), 0) * (1 + Z.ZASADY.koncesje.bazy * Z.bazy(stan, n));   // bazy z koncesji wojskowych
  };
  Z.frontLadowy = function (stan, a, b) {
    for (const t of Z.terytoriaNarodu(stan, a)) for (const [x, typ] of Object.entries(Z.sasiedzi(stan, t))) if (typ === 'l' && stan.t[x].w === b) return true;
    return false;
  };
  Z.rodzajFrontu = (stan, a, b) => (Z.frontLadowy(stan, a, b) ? 'lad' : 'morze');
  // Siła na jednym froncie: własna (dzielona między wojny) + sojusznicy walczący z tym samym wrogiem
  Z.silaNaFroncie = function (stan, n, wrog) {
    const front = Z.rodzajFrontu(stan, n, wrog);
    const wlasna = x => Z.silaWojska(stan, x, front) / Math.sqrt(Math.max(1, Z.wrogowie(stan, x).length));
    let s = wlasna(n);
    for (const x of Z.wrogowie(stan, wrog)) if (x !== n && Z.wSojuszu(stan, x, n)) s += wlasna(x) * Z.ZASADY.wojna.sojusznik;
    return s;
  };
  // jeden rodzaj wojsk (lotnictwo, flota) na froncie – z sojusznikami walczącymi z tym samym wrogiem, tak jak cała siła na froncie
  Z.silaRodzajuNaFroncie = function (stan, n, wrog, k) {
    const wlasna = x => Z.silaRodzaju(stan, x, k) / Math.sqrt(Math.max(1, Z.wrogowie(stan, x).length));
    let s = wlasna(n);
    for (const x of Z.wrogowie(stan, wrog)) if (x !== n && Z.wSojuszu(stan, x, n)) s += wlasna(x) * Z.ZASADY.wojna.sojusznik;
    return s;
  };
  // ile z siły na froncie dają sojusznicy (do pokazania w oknie wojny)
  Z.silaSojusznikowNaFroncie = function (stan, n, wrog) {
    const front = Z.rodzajFrontu(stan, n, wrog);
    let s = 0;
    for (const x of Z.wrogowie(stan, wrog)) if (x !== n && Z.wSojuszu(stan, x, n)) s += Z.silaWojska(stan, x, front) / Math.sqrt(Math.max(1, Z.wrogowie(stan, x).length)) * Z.ZASADY.wojna.sojusznik;
    return s;
  };
  // ---- Wojna pozycyjna: postawy i okopy ------------------------------------------
  Z.POSTAWY = {
    natarcie:  { nazwa: 'Natarcie', ikona: '⚔️', opis: 'siła +15% przy ruchu frontu na koniec tury, ale co turę tracisz 5 tys. żołnierzy i porzucasz okopy' },
    rownowaga: { nazwa: 'Równowaga', ikona: '⚖️', opis: 'bez premii i bez strat; okopy, które masz, słabną o poziom na turę' },
    obrona:    { nazwa: 'Obrona', ikona: '🧱', opis: 'siła +25% w obronie i co turę nowy poziom okopów (+10% każdy, do 3), ale na koniec tury front nie przesunie się na twoją korzyść' }
  };
  const stronaWojny = (w, n) => (w.a === n ? 'a' : 'b');
  Z.postawa = (stan, n, x) => { const w = Z.wojna(stan, n, x); return (w && w['p' + stronaWojny(w, n)]) || 'rownowaga'; };
  Z.postawaZmieniona = (stan, n, x) => { const w = Z.wojna(stan, n, x); return !!w && w['z' + stronaWojny(w, n)] === stan.runda; };
  Z.okopy = (stan, n, x) => { const w = Z.wojna(stan, n, x); return (w && w['o' + stronaWojny(w, n)]) || 0; };
  // wyczerpanie natarcia: im głębiej front wszedł na teren wroga, tym słabiej naciera strona, która go przesunęła
  Z.wyczerpanie = (stan, n, x) => 1 - Z.ZASADY.pozycyjna.wyczerpanie * Math.max(0, Math.min(100, Z.postep(stan, n, x))) / 100;
  // siła, z jaką n naciera na x (działania lądowe): siła na froncie × wyczerpanie × premia za postawę „natarcie”
  Z.silaNatarcia = (stan, n, x) => Z.silaNaFroncie(stan, n, x) * Z.wyczerpanie(stan, n, x) * (Z.postawa(stan, n, x) === 'natarcie' ? Z.ZASADY.pozycyjna.natarcie : 1);
  // siła, z jaką n broni się przed działaniem x: siła na froncie × premia obrońcy × postawa „obrona” × okopy
  Z.silaObrony = (stan, n, x) => Z.silaNaFroncie(stan, n, x) * Z.premiaObroncy(stan, n, x) * (Z.postawa(stan, n, x) === 'obrona' ? Z.ZASADY.pozycyjna.obrona : 1) * (1 + Z.ZASADY.pozycyjna.okop * Z.okopy(stan, n, x));
  // spodziewany ruch frontu na koniec tury z punktu widzenia n (bez losu)
  Z.prognozaFrontu = function (stan, n, x) {
    const w = Z.wojna(stan, n, x);
    if (!w) return 0;
    const r = ruchFrontu(stan, w, 1, 1);
    return Math.round(w.a === n ? r : -r);
  };
  function ruchFrontu(stan, w, la, lb) {
    const W = Z.ZASADY.wojna, P = Z.ZASADY.pozycyjna, mn = p => (p === 'natarcie' ? P.natarcie : p === 'obrona' ? P.obrona : 1);
    const pa = w.pa || 'rownowaga', pb = w.pb || 'rownowaga';
    const A = Z.silaNaFroncie(stan, w.a, w.b) * Z.wyczerpanie(stan, w.a, w.b) * mn(pa) * (1 + P.okop * (w.oa || 0)) * la;
    const B = Z.silaNaFroncie(stan, w.b, w.a) * Z.premiaObroncy(stan, w.b, w.a) * Z.wyczerpanie(stan, w.b, w.a) * mn(pb) * (1 + P.okop * (w.ob || 0)) * lb;
    let ruch = (A / (A + B) - 0.5) * W.tempo;
    if ((ruch > 0 && pa === 'obrona') || (ruch < 0 && pb === 'obrona')) ruch = 0;   // kto się broni, ten nie idzie naprzód
    return ruch;
  }
  // szturm lądowy (ofensywa, uderzenie pancerne, kontratak): wojsko wychodzi z okopów
  function szturm(stan, w, n) { const k = stronaWojny(w, n); w['o' + k] = 0; w['s' + k] = stan.runda; }
  // Siła odstraszania: państwo + sojusznicy, którzy przystąpiliby do wojny
  Z.silaKoalicji = function (stan, n, bezKogo) {
    let s = Z.silaWojska(stan, n);
    for (const a of Z.sojusznicy(stan, n)) if (a !== bezKogo && !Z.wSojuszu(stan, a, bezKogo)) s += Z.silaWojska(stan, a) * Z.ZASADY.wojna.sojusznik;
    return s;
  };

  Z.relacja = (stan, a, b) => stan.relacje[klucz(a, b)] || 0;
  Z.zmienRelacje = function (stan, a, b, o) {
    const k = klucz(a, b);
    stan.relacje[k] = ogr((stan.relacje[k] || 0) + Math.round(o), -100, 100);
  };
  Z.wWojnie = (stan, a, b) => stan.wojny.some(w => (w.a === a && w.b === b) || (w.a === b && w.b === a));
  Z.wojna = (stan, a, b) => stan.wojny.find(w => (w.a === a && w.b === b) || (w.a === b && w.b === a));
  // postęp wojny z punktu widzenia państwa n (−100…100; plus = n wygrywa)
  Z.postep = (stan, n, x) => { const w = Z.wojna(stan, n, x); return w ? (w.a === n ? w.postep : -w.postep) : 0; };
  Z.wrogowie = (stan, n) => stan.wojny.filter(w => w.a === n || w.b === n).map(w => (w.a === n ? w.b : w.a));
  // Państwa satelickie: patron (p) i satelita (s) są wobec siebie jak sojusznicy – nie atakują się i bronią nawzajem
  Z.patron = (stan, n) => { const z = (stan.satelity || []).find(x => x.s === n); return z && stan.narody[z.p].zyje ? z.p : null; };
  Z.satelityNarodu = (stan, n) => (stan.satelity || []).filter(x => x.p === n && stan.narody[x.s].zyje).map(x => x.s);
  Z.zalezne = (stan, a, b) => Z.patron(stan, a) === b || Z.patron(stan, b) === a;
  // Kontyngent: wojska państwa satelickiego służące przez kilka tur w armii patrona
  const RODZAJE_WOJSK = ['wojsko', 'flota', 'lotnictwo'];
  Z.kontyngent = (stan, sat) => (stan.kontyngenty || []).find(k => k.od === sat) || null;
  Z.kontyngentyNarodu = (stan, n) => (stan.kontyngenty || []).filter(k => k.dla === n);
  // ile kroków każdego rodzaju wojsk satelita może teraz wysłać (nie odda więcej, niż ma)
  Z.mozliwyKontyngent = function (stan, sat) {
    const P = poziomy(stan.narody[sat]), w = {};
    for (const k of RODZAJE_WOJSK) { const x = Math.round(Math.min(Z.ZASADY.kontyngent.kroki, P[k] - minPoziom(k)) * 1000) / 1000; if (x > 0) w[k] = x; }
    return w;
  };
  Z.opisKontyngentu = w => RODZAJE_WOJSK.filter(k => w[k] > 0).map(k => { const J = Z.DZIALY[k].jedn; return Math.round(w[k] * J.krok) + J.po; }).join(', ');
  function zwrocKontyngent(stan, k, powod) {
    const P = stan.narody[k.dla], S = stan.narody[k.od];
    stan.kontyngenty = stan.kontyngenty.filter(x => x !== k);
    if (P && P.zyje) for (const [r, x] of Object.entries(k.wzial)) dodajUlamek(P, r, -x);
    if (S && S.zyje) for (const [r, x] of Object.entries(k.dal)) dodajUlamek(S, r, x);
    if (P && S && S.zyje) wpis(stan, `🪖 Kontyngent wraca do domu: ${S.nazwa} (${Z.opisKontyngentu(k.dal)}) – ${powod}.`, 'dyplomacja', [k.dla, k.od]);
  }
  // odsyła kontyngenty, którym minął czas albo których państwo przestało być satelitą
  function porzadkujKontyngenty(stan) {
    for (const k of (stan.kontyngenty || []).slice()) {
      const S = stan.narody[k.od], P = stan.narody[k.dla];
      if (!S || !S.zyje || !P || !P.zyje) zwrocKontyngent(stan, k, 'państwo upadło');
      else if (Z.patron(stan, k.od) !== k.dla) zwrocKontyngent(stan, k, 'koniec zależności');
      else if (stan.runda >= k.do) zwrocKontyngent(stan, k, 'minął czas służby');
    }
  }
  // koncesje: bazy wojskowe (kto ma bazy u kogo), liczba baz, zakaz sojuszy po koncesji politycznej, wszystkie koncesje państwa
  Z.maBazy = (stan, kto, u) => (stan.koncesje || []).some(x => x.typ === 'wojskowa' && x.dla === kto && x.od === u);
  Z.bazy = (stan, n) => Math.min(Z.ZASADY.koncesje.bazyMax, (stan.koncesje || []).filter(x => x.typ === 'wojskowa' && x.dla === n && stan.narody[x.od].zyje).length);
  Z.bezSojuszy = (stan, n) => (stan.koncesje || []).some(x => x.typ === 'polityczna' && x.od === n);
  // Sojusznicy z traktatu (bez patrona i państw satelickich) – to im przysługują manewry, wymiana wywiadowcza, tańsze kontrakty i technologia
  Z.sojusznicyTraktatowi = function (stan, n) {
    const s = new Set();
    for (const g of stan.sojusze) if (g.czlonkowie.includes(n)) for (const c of g.czlonkowie) if (c !== n && stan.narody[c].zyje) s.add(c);
    return [...s];
  };
  Z.traktat = (stan, a, b) => stan.sojusze.some(g => g.czlonkowie.includes(a) && g.czlonkowie.includes(b));
  Z.premiaManewrow = (stan, n) => (stan.sojusze.length ? Z.ZASADY.sojusz.manewry * Math.min(Z.ZASADY.sojusz.manewryMax, Z.sojusznicyTraktatowi(stan, n).length) : 0);
  // pakty o nieagresji
  Z.pakt = (stan, a, b) => (stan.pakty || []).find(p => ((p.a === a && p.b === b) || (p.a === b && p.b === a)) && p.do > stan.runda) || null;
  Z.paktyNarodu = (stan, n) => (stan.pakty || []).filter(p => (p.a === n || p.b === n) && p.do > stan.runda).map(p => (p.a === n ? p.b : p.a));
  // staż umowy handlowej: ile razy urosła (co kilka tur trwania)
  Z.stazUmowy = (stan, u) => Math.min(Z.ZASADY.staz.max, Math.floor(Math.max(0, stan.runda - (u.od || stan.runda)) / Z.ZASADY.staz.co));
  Z.premiaStazu = (stan, n) => stan.umowy.reduce((a, u) => a + (u.a === n || u.b === n ? Z.stazUmowy(stan, u) * Z.ZASADY.staz.podatki : 0), 0);
  Z.sojusznicy = function (stan, n) {
    const s = new Set();
    for (const g of stan.sojusze) if (g.czlonkowie.includes(n)) g.czlonkowie.forEach(c => c !== n && stan.narody[c].zyje && s.add(c));
    const pat = Z.patron(stan, n);
    if (pat) s.add(pat);
    for (const x of Z.satelityNarodu(stan, n)) s.add(x);
    return [...s];
  };
  Z.wSojuszu = (stan, a, b) => stan.sojusze.some(g => g.czlonkowie.includes(a) && g.czlonkowie.includes(b)) || Z.zalezne(stan, a, b);
  // Przewaga wojskowa potrzebna do groźby: siła żądającego wobec obrony celu (z sojusznikami i premią obrońcy)
  Z.przewaga = (stan, n, cel) => Z.silaWojska(stan, n) / Math.max(0.01, Z.silaKoalicji(stan, cel, n) * Z.premiaObroncy(stan, cel, n));
  // Szansa, że państwo ustąpi przed ultimatum (0 = groźba niewiarygodna)
  Z.szansaUltimatum = function (stan, n, cel) {
    const R = Z.ZASADY.koncesje, p = Z.przewaga(stan, n, cel);
    if (p < R.przewaga) return 0;
    const N = poziomy(stan.narody[n]), C = poziomy(stan.narody[cel]);
    return ogr(0.3 + 0.35 * (p - R.przewaga) + 0.04 * (N.dyplomacja - C.dyplomacja) - 0.04 * C.stabilnosc + (Z.styk(stan, n, cel) ? 0.1 : -0.1)
      + (Z.patron(stan, cel) === n ? 0.4 : 0) - (Z.wrogowie(stan, n).length ? 0.15 : 0), 0.05, 0.9);
  };
  // finansowanie opozycji: skuteczność (0,2–1) i szansa wykrycia na turę zależą od wywiadu obu stron
  Z.kosztOpozycji = (stan, n) => zaokr(Z.ZASADY.opozycja.koszt * (1 + Z.ZASADY.doplataKorupcja * stan.narody[n].d.korupcja));   // rata na turę
  Z.opozycjaNarodu = (stan, n) => (stan.opozycja || []).filter(o => o.od === n && stan.narody[o.cel].zyje).map(o => o.cel);
  Z.skutecznoscOpozycji = (stan, n, cel) => ogr(0.6 + 0.1 * (poziomy(stan.narody[n]).wywiadZ - poziomy(stan.narody[cel]).wywiadW), 0.2, 1);
  Z.wykrycieOpozycji = (stan, n, cel) => ogr(Z.ZASADY.opozycja.wykrycie + 0.04 * (poziomy(stan.narody[cel]).wywiadW - poziomy(stan.narody[n]).wywiadZ), 0.03, 0.4);
  Z.sasiedniNarody = function (stan, n) {
    const s = new Set();
    for (const t of Z.terytoriaNarodu(stan, n)) for (const x in Z.sasiedzi(stan, t)) { const w = stan.t[x].w; if (w !== n) s.add(w); }
    return [...s];
  };
  Z.styk = function (stan, a, b) {
    for (const t of Z.terytoriaNarodu(stan, a)) for (const x in Z.sasiedzi(stan, t)) if (stan.t[x].w === b) return true;
    return false;
  };

  // ---- Ceny i koszty --------------------------------------------------------------
  const doplata = N => 1 + Z.ZASADY.doplataKorupcja * N.d.korupcja;
  // Koszt rozwoju działu o 1 (dla korupcji i wpływów: obniżenia o 1). null = nie da się.
  Z.kosztRozwoju = function (stan, n, dzial) {
    const N = stan.narody[n], D = Z.DZIALY[dzial], R = Z.ZASADY, L = N.d[dzial];
    if (D.minus) return L <= 0 ? null : { pieniadze: zaokr((R.kosztRedukcji + 10 * L) * doplata(N)), sur: {} };
    if (L >= R.maxPoziom) return null;
    const p = L < 0 ? 2 : L + 1;   // wychodzenie z minusa kosztuje jak poziom 2
    const sur = {};
    for (const [s, q] of Object.entries(D.sur)) sur[s] = Math.ceil(q * Math.ceil(p / 2));   // surowce rosną co dwa poziomy (pieniądze – co poziom)
    const rabat = (zdN(N).rabatRozwoju || {})[dzial] || 1;
    return { pieniadze: zaokr(R.kosztRozwoju * p * (D.drozej || 1) * (1 - R.znizkaTech * N.d.technologia) * doplata(N) * rabat), sur };
  };
  const czescSurowcow = (sur, cz) => Object.fromEntries(Object.entries(sur || {}).map(([x, q]) => [x, Math.max(1, Math.ceil(q * cz - 1e-9))]));
  // Koszt rozbudowy budynku nr i (N.obiekty[i]) o jeden poziom; null = nie ma takiego budynku albo to już najwyższy poziom
  Z.kosztRozbudowy = function (stan, n, i) {
    const N = stan.narody[n], o = N.obiekty[i], R = Z.ZASADY.rozbudowa;
    if (!o || (o.poz || 1) >= R.poziomy.length - 1) return null;
    const B = Z.BUDYNKI[o.typ], poz = o.poz || 1, przyrost = R.poziomy[poz + 1] - R.poziomy[poz];
    return { pieniadze: zaokr(B.koszt * przyrost * R.cena * doplata(N)), sur: czescSurowcow(B.sur, przyrost * R.cena), poziom: poz + 1 };
  };
  Z.kosztBudowy = function (stan, n, typ, tryb) {
    const N = stan.narody[n], B = Z.BUDYNKI[typ];
    const mn = (1 + (B.wzrost || 0) * Z.liczbaBudynkow(stan, n, typ, true)) * doplata(N);
    const zd = zdN(N);
    const p1 = Z.ZASADY.rozbudowa.poziomy[1];   // nowy budynek to poziom 1: część pełnej ceny
    if (tryb === 'kupno') return B.kupno ? { pieniadze: zaokr(B.kupno * p1 * mn * (zd.rabatKupna || 1)), sur: {}, tury: 1 } : null;   // małych budynków się nie odkupuje
    return { pieniadze: zaokr(B.koszt * p1 * mn), sur: czescSurowcow(B.sur, p1), tury: Math.max(1, B.tury - (N.d.technologia >= 5 ? 1 : 0) - (zd.szybszaBudowa || 0)) };
  };
  // ---- Kontrakty surowcowe ------------------------------------------------------
  // Mocarstwo = państwo, którym można grać (albo którym gra człowiek). Tylko mocarstwa podpisują kontrakty.
  Z.mocarstwo = (stan, n) => (Z.scen(stan).grywalne || []).includes(n) || stan.narody[n].gracz === 'czlowiek';
  const eksportScen = stan => (global.EKSPORT || {})[stan.scenariusz] || {};
  // tabela eksportu jako płaska lista [surowiec, terytorium, jednostki na turę, poziom z pliku] – liczona raz na scenariusz
  const listyZloz = {};
  function listaZloz(stan) {
    if (!listyZloz[stan.scenariusz]) {
      // poziomy z pliku to proporcje między eksporterami; łączną podaż surowca gra ustawia sama:
      // liczba mocarstw w scenariuszu × kontrakty.podaz[surowiec] (każdy eksporter dostaje co najmniej 1 jednostkę na turę)
      const l = [], K = Z.ZASADY.kontrakty, mocarstw = (Z.scen(stan).grywalne || []).length || 16;
      for (const [s, T] of Object.entries(eksportScen(stan))) {
        if (!Z.SUROWCE[s]) continue;
        const wpisy = Object.entries(T).filter(([t, poziom]) => poziom > 0 && stan.t[t]), suma = wpisy.reduce((a, x) => a + x[1], 0);
        const m = suma > 0 ? mocarstw * (K.podaz[s] || 1) / suma * K.mnoznik : 0;
        for (const [t, poziom] of wpisy) l.push([s, t, Math.max(1, Math.round(poziom * m)), poziom]);
      }
      listyZloz[stan.scenariusz] = l;
    }
    return listyZloz[stan.scenariusz];
  }
  // złoża eksportowe państwa: ile jednostek surowca na turę dają razem jego terytoria (plik scenariusze/eksport.js)
  Z.zlozaNarodu = function (stan, n) {
    const w = {};
    for (const x of listaZloz(stan)) if (stan.t[x[1]].w === n) w[x[0]] = (w[x[0]] || 0) + x[2];
    return w;
  };
  // złoża jednego terytorium (do opisu na mapie): surowiec → jednostki na turę
  Z.zlozaTerytorium = function (stan, t) {
    const w = {};
    for (const x of listaZloz(stan)) if (x[1] === t) w[x[0]] = x[2];
    return w;
  };
  // ile jednostek surowca na turę państwo może sprzedawać w kontraktach: zwykłe państwo – ze złóż, mocarstwo – tyle, ile wystawiło
  Z.podazEksportu = function (stan, n, s) {
    const N = stan.narody[n];
    if (!N || !N.zyje) return 0;
    if (Z.mocarstwo(stan, n)) return Math.max(0, ((N.eksport || {})[s] || {}).ile || 0);
    return Z.zlozaNarodu(stan, n)[s] || 0;
  };
  Z.sprzedane = (stan, n, s) => (stan.kontrakty || []).reduce((a, k) => a + (k.od === n && k.s === s ? k.ile : 0), 0);
  Z.wolnyEksport = (stan, n, s) => Math.max(0, Z.podazEksportu(stan, n, s) - Z.sprzedane(stan, n, s));
  Z.kontraktyNarodu = (stan, n) => (stan.kontrakty || []).filter(k => k.dla === n);     // to, co państwo kupuje
  Z.kontraktySprzedazy = (stan, n) => (stan.kontrakty || []).filter(k => k.od === n);   // to, co państwo sprzedaje
  Z.limitKontraktow = function (stan, n) {
    const N = stan.narody[n], K = Z.ZASADY.kontrakty;
    return Math.max(1, K.limit + Math.floor(N.d.dyplomacja / K.dyplomacja)) + Math.floor(K.port * mocTypu(N, 'port') + 1e-9) + K.umowa * Z.umowyNarodu(stan, n).length;
  };
  Z.wolneKontrakty = (stan, n) => Z.limitKontraktow(stan, n) - Z.kontraktyNarodu(stan, n).length;
  // ile surowca co turę przychodzi państwu z kontraktów
  Z.zKontraktow = (stan, n, s) => Z.kontraktyNarodu(stan, n).reduce((a, k) => a + (k.s === s ? k.ile : 0), 0);
  const naftowy = (stan, s) => (stan.kryzys && stan.kryzys.typ === 'kryzysNaftowy' && (s === 'ropa' || s === 'gaz') ? Z.ZASADY.kontrakty.naftowy : 1);
  // Cena jednostki surowca w kontrakcie kupca n z dostawcą od na „tury” tur: { cena, odmowa, czynniki }
  Z.cenaKontraktu = function (stan, n, od, s, tury) {
    const K = Z.ZASADY.kontrakty, S = Z.SUROWCE[s], D = stan.narody[od], rel = Z.relacja(stan, n, od), sat = Z.patron(stan, od) === n;
    const czynniki = [];
    let m = 1, odmowa = null;
    if (!D || !D.zyje || od === n) odmowa = 'nie ma takiego dostawcy';
    else if (Z.wWojnie(stan, n, od)) odmowa = 'trwa wojna';
    else if ((((D.eksport || {})[s] || {}).zakaz || []).includes(n)) odmowa = 'nie sprzedaje tobie';
    else if (!sat && rel < K.minRelacje) odmowa = `zbyt złe relacje (${rel}, potrzeba co najmniej ${K.minRelacje})`;
    if (rel >= K.przyjazne) { m *= 1 - K.rabatPrzyjazny; czynniki.push(`przyjazne relacje −${Math.round(K.rabatPrzyjazny * 100)}%`); }
    else if (rel < K.chlodne) { m *= 1 + K.doplataChlodna; czynniki.push(`chłodne relacje +${Math.round(K.doplataChlodna * 100)}%`); }
    if (K.czas[tury] && K.czas[tury] !== 1) { m *= K.czas[tury]; czynniki.push(`${tury} tur −${Math.round((1 - K.czas[tury]) * 100)}%`); }
    if (Z.maUmowe(stan, n, od)) { m *= 1 - K.rabatUmowy; czynniki.push(`umowa handlowa −${Math.round(K.rabatUmowy * 100)}%`); }
    if (Z.traktat(stan, n, od)) { m *= 1 - Z.ZASADY.sojusz.kontrakty; czynniki.push(`sojusz −${Math.round(Z.ZASADY.sojusz.kontrakty * 100)}%`); }
    if (sat) { m *= 1 - K.rabatSatelity; czynniki.push(`twój satelita −${Math.round(K.rabatSatelity * 100)}%`); }
    const zd = Z.zd(stan, n).rabatKart;
    if (zd) { m *= zd; czynniki.push(`${Z.zd(stan, n).nazwa} −${Math.round((1 - zd) * 100)}%`); }
    if (naftowy(stan, s) !== 1) { m *= naftowy(stan, s); czynniki.push('kryzys naftowy +60%'); }
    // nigdy taniej niż tyle, żeby surowca z kontraktu nie dało się od razu odsprzedać z zyskiem
    m = Math.max(m, Z.cenaSprzedazy(stan, n, s) / S.cena + 0.05);
    return { cena: zaokr(S.cena * m, 100), odmowa, czynniki };
  };
  // Podaż wszystkich dostawców naraz: dostawca → surowiec → jednostki na turę
  function puleEksportu(stan) {
    const pule = {}, moc = new Set(Z.scen(stan).grywalne || []);
    for (const [s, t, poziom] of listaZloz(stan)) {
      const od = stan.t[t].w, D = stan.narody[od];
      if (!D.zyje || moc.has(od) || D.gracz === 'czlowiek') continue;
      (pule[od] = pule[od] || {})[s] = (pule[od][s] || 0) + poziom;
    }
    for (const [od, D] of Object.entries(stan.narody)) if (D.zyje && D.eksport && (moc.has(od) || D.gracz === 'czlowiek')) for (const [s, e] of Object.entries(D.eksport)) if (e.ile > 0) (pule[od] = pule[od] || {})[s] = e.ile;
    return pule;
  }
  // Wszystkie oferty świata dla kupca n (opcjonalnie tylko jeden surowiec): kto ile ma jeszcze wolne i po ile
  Z.ofertyKontraktow = function (stan, n, tylko) {
    const pule = puleEksportu(stan);   // dostawca → surowiec → podaż
    const sprzedane = {};
    for (const k of stan.kontrakty || []) sprzedane[k.od + '|' + k.s] = (sprzedane[k.od + '|' + k.s] || 0) + k.ile;
    const w = [];
    for (const [od, P] of Object.entries(pule)) {
      if (od === n) continue;
      for (const [s, podaz] of Object.entries(P)) {
        if (podaz <= 0 || (tylko && s !== tylko)) continue;
        const c = Z.cenaKontraktu(stan, n, od, s, 4);
        w.push({ od, s, podaz, wolne: Math.max(0, podaz - (sprzedane[od + '|' + s] || 0)), cena: c.cena, odmowa: c.odmowa, czynniki: c.czynniki, ladem: Z.styk(stan, n, od) });
      }
    }
    return w;
  };
  Z.cenaCzarnegoRynku = (stan, n, s) => zaokr(Z.SUROWCE[s].cena * Z.ZASADY.kontrakty.czarny.cena * naftowy(stan, s), 100);
  Z.cenaKrajowa = (stan, n, s) => zaokr(Z.SUROWCE[s].cena * Z.ZASADY.kontrakty.krajowy.cena * naftowy(stan, s) * (Z.blokadySurowcow(stan, n).has(s) ? Z.ZASADY.blokadaCena : 1), 100);
  const opisKontraktu = k => `${Z.SUROWCE[k.s].nazwa} – ${Z.ilosc(k.s, k.ile)} na turę`;
  // Koniec kontraktu przed czasem. kto = strona, która zrywa (płaci karę drugiej stronie); bez kto = bez kary (wojna, upadek, utrata złóż)
  function zakonczKontrakt(stan, k, powod, kto) {
    stan.kontrakty = stan.kontrakty.filter(x => x !== k);
    const K = Z.ZASADY.kontrakty, A = stan.narody[k.dla], B = stan.narody[k.od];
    let kara = 0;
    if (kto && A.zyje && B.zyje) {
      const P = stan.narody[kto], D = kto === k.dla ? B : A;
      kara = zaokr(Math.min(Math.max(0, P.skarb), K.kara * k.ile * k.cena));
      P.skarb = zaokr(P.skarb - kara); D.skarb = zaokr(D.skarb + kara);
      Z.zmienRelacje(stan, k.dla, k.od, -K.relacjeZerwania);
    }
    const tekst = `📦 Koniec kontraktu: ${opisKontraktu(k)} (${B.nazwa} → ${A.nazwa}) – ${powod}${kara ? `; kara ${Z.kasa(kara)}` : ''}.`;
    const ludzie = [k.dla, k.od].filter(x => stan.narody[x].gracz === 'czlowiek');
    for (const x of ludzie) wpis(stan, tekst, 'dyplomacja', [k.dla, k.od], x);   // tylko dla graczy, których dotyczy
    return kara;
  }
  // Kolejna dostawa z kontraktu wyrusza do kupca (dotrze na początku jego następnej tury). Zwraca krótki opis do raportu.
  function dostawaKontraktu(stan, k) {
    const R = Z.ZASADY, K = R.kontrakty, N = stan.narody[k.dla], D = stan.narody[k.od], co = `${Z.SUROWCE[k.s].nazwa} (${D.nazwa})`;
    k.zostalo--;   // czas kontraktu biegnie także wtedy, gdy dostawa nie dotrze
    const ladem = Z.styk(stan, k.dla, k.od);   // sąsiad lądowy dostarcza koleją – blokady morskie go nie dotyczą
    if (!ladem && Z.szlakZablokowany(stan, k.dla)) return `⛔ Kontrakt: ${co} – dostawa wstrzymana, twój szlak morski jest zablokowany (nie płacisz).`;
    let ile = k.ile, uwaga = '';
    if (Z.wrogowie(stan, k.od).length) { ile = Math.max(1, Math.ceil(ile * K.wojnaDostawcy)); uwaga = ' – dostawca prowadzi wojnę, przysyła mniej'; }
    if (Z.mocarstwo(stan, k.od)) {
      // mocarstwo sprzedaje z własnych magazynów
      ile = Math.min(ile, Math.floor(D.sur[k.s]));
      if (ile <= 0) {
        k.pusto = (k.pusto || 0) + 1;
        if (k.pusto >= K.brakMax) { zakonczKontrakt(stan, k, `${D.nazwa} nie ma czego dostarczyć`); Z.zmienRelacje(stan, k.dla, k.od, -K.relacjeZerwania); return `⚠ Kontrakt: ${co} – dostawca drugi raz nie miał towaru, kontrakt wygasa.`; }
        return `⚠ Kontrakt: ${co} – dostawca nie ma towaru w magazynach, dostawa przepada.`;
      }
      k.pusto = 0;
    }
    const koszt = zaokr(ile * k.cena), drozej = !ladem && Z.blokadySurowcow(stan, k.dla).has(k.s);
    const clo = drozej ? zaokr(koszt * (R.blokadaCena - 1)) : 0;
    if (N.skarb < koszt + clo) {
      k.brak = (k.brak || 0) + 1;
      if (k.brak >= K.brakMax) { const kara = zakonczKontrakt(stan, k, `${N.nazwa} nie płaci za dostawy`, k.dla); return `⚠ Kontrakt: ${co} – druga nieopłacona dostawa z rzędu, kontrakt zerwany (kara ${Z.kasa(kara)}, relacje −${K.relacjeZerwania}).`; }
      return `⚠ Kontrakt: ${co} – brak ${Z.kasa(koszt + clo)} na dostawę, surowiec nie przypłynie. Druga taka tura zerwie kontrakt.`;
    }
    k.brak = 0;
    N.skarb = zaokr(N.skarb - koszt - clo);
    if (Z.mocarstwo(stan, k.od)) { D.sur[k.s] -= ile; D.skarb = zaokr(D.skarb + koszt); }
    else D.skarb = zaokr(D.skarb + koszt * K.zyskEksportera);
    if (clo) { const blok = Z.blokujacy(stan, k.dla); if (blok && stan.narody[blok].zyje && Z.SUROWCE[k.s].tony) stan.narody[blok].skarb = zaokr(stan.narody[blok].skarb + clo); }
    N.dostawy.push({ s: k.s, ile, za: 1 + (drozej ? 1 : 0), k: k.id });
    return `📦 Kontrakt: ${co} – ${Z.ilosc(k.s, ile)} w drodze, zapłacono ${Z.kasa(koszt + clo)}${clo ? ' (blokada: +50%, o turę dłużej)' : ''}${uwaga}${k.zostalo > 0 ? `; zostało dostaw: ${k.zostalo}` : '; to ostatnia dostawa'}.`;
  }
  // Porządek w kontraktach: wojna między stronami, upadek państwa, dostawca stracił złoża (albo zakazał sprzedaży) – bez kary
  function porzadkujKontrakty(stan, podaz) {
    if (!stan.kontrakty || !stan.kontrakty.length) return;
    for (const k of stan.kontrakty.slice()) {
      const A = stan.narody[k.dla], B = stan.narody[k.od];
      if (!A || !B || !A.zyje || !B.zyje) zakonczKontrakt(stan, k, 'państwo upadło');
      else if (Z.wWojnie(stan, k.dla, k.od)) zakonczKontrakt(stan, k, 'wojna między stronami');
    }
    if (!podaz) return;
    // dostawca sprzedał więcej, niż teraz może (stracił terytorium ze złożami): odpadają najnowsze kontrakty
    const suma = {}, pule = puleEksportu(stan);
    for (const k of stan.kontrakty) suma[k.od + '|' + k.s] = (suma[k.od + '|' + k.s] || 0) + k.ile;
    for (const [kl, ile] of Object.entries(suma)) {
      const [od, s] = kl.split('|');
      let nadmiar = ile - ((pule[od] || {})[s] || 0);
      if (nadmiar <= 0) continue;
      for (const k of stan.kontrakty.filter(x => x.od === od && x.s === s).reverse()) { if (nadmiar <= 0) break; nadmiar -= k.ile; zakonczKontrakt(stan, k, `${stan.narody[od].nazwa} nie ma już tego surowca na eksport`); }
    }
  }
  Z.szansaOperacji = function (stan, n, cel) {
    const N = poziomy(stan.narody[n]), C = poziomy(stan.narody[cel]);
    const wywiadSojuszu = stan.sojusze.length ? Z.ZASADY.sojusz.wywiad * Math.min(Z.ZASADY.sojusz.manewryMax, Z.sojusznicyTraktatowi(stan, cel).length) : 0;   // sojusznicy celu ostrzegają jego służby
    return ogr(0.5 + 0.08 * (N.wywiadZ - C.wywiadW) + 0.03 * C.wplywy - wywiadSojuszu, 0.1, 0.9);
  };
  // koszt operacji: w darmowym limicie zwykła cena, każda kolejna w tej turze droższa o 50%
  Z.kosztOperacji = function (stan, n, rodzaj) {
    const N = stan.narody[n], ponad = Math.max(0, N.ops.length - Z.limitOperacji(stan, n) + 1);
    return zaokr(Z.OPERACJE[rodzaj].koszt * doplata(N) * (1 + Z.ZASADY.operacjaDoplata * ponad));
  };
  // tani program: koszt i skutek (null = niedostępny)
  Z.kosztProgramu = function (stan, n, dzial) {
    const N = stan.narody[n], D = Z.DZIALY[dzial], R = Z.ZASADY, L = N.d[dzial], u = (N.ul || {})[dzial] || 0;
    if (D.minus) return L + u <= 0 ? null : zaokr((R.kosztRedukcji + 10 * Math.max(1, L)) * doplata(N) * R.program.cena);
    const k = Z.kosztRozwoju(stan, n, dzial);
    return k ? zaokr(k.pieniadze * R.program.cena) : null;
  };
  // szansa powodzenia nalotu / uderzenia rakietowego
  // Czego się spodziewać po działaniu, które przesuwa front: { ruch: przeciętny ruch frontu, szansa: szansa powodzenia (uderzenie pancerne) }
  Z.prognozaAtaku = function (stan, n, cel, rodzaj) {
    const A = Z.ATAKI[rodzaj], W = Z.ZASADY.wojna;
    if (!A || !Z.wWojnie(stan, n, cel)) return null;
    const sa = Z.silaNatarcia(stan, n, cel), sb = Z.silaObrony(stan, cel, n), r = sa / (sa + sb);
    if (rodzaj === 'ofensywa') return { ruch: Math.round((r - 0.5) * W.tempoOfensywy) };
    if (rodzaj === 'artyleria') return { ruch: Math.max(1, Math.round(2 + 10 * r)) };
    if (rodzaj === 'pancerne') { const szansa = ogr(r + 0.04 * (poziomy(stan.narody[n]).technologia - poziomy(stan.narody[cel]).technologia), 0.15, 0.85); return { szansa, ruch: Math.round(szansa * 25 - (1 - szansa) * 8) }; }
    if (A.rodzaj) { const x = Z.silaRodzajuNaFroncie(stan, n, cel, A.rodzaj), y = Z.silaRodzajuNaFroncie(stan, cel, n, A.rodzaj); return { ruch: Math.round(ogr((x / (x + y) - 0.4) * 50, -10, 20)) }; }
    if (rodzaj === 'kontratak') { const p = Z.postep(stan, n, cel), s2 = Z.silaNaFroncie(stan, n, cel) * 1.3, o2 = Z.silaObrony(stan, cel, n) / Z.premiaObroncy(stan, cel, n) * Z.wyczerpanie(stan, cel, n); return { ruch: p >= 0 ? 0 : Math.min(-p, Math.max(0, Math.round((s2 / (s2 + o2) - 0.35) * W.tempoOfensywy * 0.85))) }; }
    return null;
  };
  Z.szansaAtaku = function (stan, n, cel) {
    const N = poziomy(stan.narody[n]), C = poziomy(stan.narody[cel]);
    return ogr(0.55 + 0.04 * (N.technologia - C.technologia) + 0.07 * (N.lotnictwo - C.lotnictwo), 0.15, 0.9);   // naloty i rakiety: twoje lotnictwo przeciw jego obronie powietrznej
  };
  // operacje specjalne: szansa zależy od przewagi w tym rodzaju wojsk, który je wykonuje
  Z.szansaSpecjalnej = function (stan, n, cel, rodzaj) {
    const S = Z.SPECJALNE[rodzaj];
    if (S.pewna || !cel || !stan.narody[cel]) return 1;
    const N = poziomy(stan.narody[n]), C = poziomy(stan.narody[cel]);
    return ogr(0.6 + 0.08 * (N[S.rodzaj] - C[S.rodzaj]) + 0.03 * (N.technologia - C.technologia), 0.15, 0.9);
  };
  Z.kosztSpecjalnej = (stan, n, rodzaj) => ({ pieniadze: zaokr(Z.SPECJALNE[rodzaj].koszt * doplata(stan.narody[n])), sur: Z.SPECJALNE[rodzaj].sur });
  // ochrona prewencyjna: aktywne tarcze (do której tury działają) i cena następnej
  Z.tarcze = (stan, n) => (stan.narody[n].tarcze || []).filter(d => d >= stan.runda).sort((a, b) => a - b);
  Z.kosztOchrony = (stan, n) => zaokr(Z.ZASADY.ochrona.koszt * (1 + Z.ZASADY.ochrona.wzrost * Z.tarcze(stan, n).length) * doplata(stan.narody[n]));
  Z.wglad = (stan, n, cel) => ((stan.narody[n].wglad || {})[cel] || 0) >= stan.runda;
  Z.kosztAtaku = (stan, n, rodzaj) => ({ pieniadze: zaokr(Z.ATAKI[rodzaj].koszt * doplata(stan.narody[n])), sur: Z.ATAKI[rodzaj].sur });
  // wartość złota w banku przy sprzedaży
  Z.wartoscBanku = (stan, n, ile) => { const B = stan.narody[n].bank || { ile: 0, premia: 0 }; return zaokr((ile === undefined ? B.ile : ile) * Z.cenaSprzedazy(stan, n, 'zloto') * (1 + B.premia)); };
  Z.kryzys = stan => (stan.kryzys ? Object.assign({ zostalo: stan.kryzys.do - stan.runda }, Z.KATASTROFY.globalne[stan.kryzys.typ], stan.kryzys) : null);
  // cena sprzedaży jednej jednostki surowca i koszt mobilizacji (zależą od zdolności państwa)
  Z.cenaSprzedazy = (stan, n, s) => Z.SUROWCE[s].cena * Math.max(Z.SUROWCE[s].sprzedaz || Z.ZASADY.sprzedaz, Z.zd(stan, n).sprzedaz || 0)
    * (s === 'zloto' && stan.kryzys && stan.kryzys.typ === 'krachZlota' ? 0.7 : 1);
  Z.kosztMobilizacji = (stan, n) => ({ pieniadze: 0, sur: Z.zd(stan, n).darmowaMobilizacja ? {} : Z.ZASADY.mobilizacja.sur });
  // przeciw = napastnik; kto ma u obrońcy bazy (koncesja wojskowa), przeciw temu obrońca nie ma zwykłej premii
  Z.premiaObroncy = (stan, n, przeciw) => (przeciw && Z.maBazy(stan, przeciw, n) ? 1 : Z.zd(stan, n).obronca || Z.ZASADY.wojna.obronca) + Z.ZASADY.glowicaObrona * (stan.narody[n].glowice || 0);
  // stan działu razem z „ułamkiem kroku” (np. Mosad: 520 agentów między 500 a 600)
  Z.fmtStan = (stan, n, k, krotko) => Z.fmtDzial(k, stan.narody[n].d[k] + ((stan.narody[n].ul || {})[k] || 0), krotko);
  Z.limitOperacji = (stan, n) => 1 + Math.floor(Math.max(0, stan.narody[n].d.wywiadZ) / 3);

  // Każdy atak na państwo przechodzi tędy: zapamiętujemy, że było celem, i – jeśli ma ochronę prewencyjną –
  // zużywamy jedną tarczę (tę, która wygasa najwcześniej). Zwraca true, gdy atak został odparty.
  function odparty(stan, cel) {
    const C = stan.narody[cel];
    C.napad = stan.runda;
    const t = Z.tarcze(stan, cel);
    if (!t.length) return false;
    C.tarcze.splice(C.tarcze.indexOf(t[0]), 1);
    return true;
  }
  function niestac(N, k) {
    if (N.skarb < k.pieniadze - 1e-9) return `Za mało pieniędzy (potrzeba ${Z.kasa(k.pieniadze)}).`;
    for (const [s, q] of Object.entries(k.sur || {})) if (N.sur[s] < q) return `Brakuje surowca: ${Z.SUROWCE[s].nazwa} (potrzeba ${Z.ilosc(s, q)}, masz ${Z.ilosc(s, N.sur[s])}).`;
    return null;
  }
  function zaplac(N, k) {
    N.skarb = zaokr(N.skarb - k.pieniadze);
    for (const [s, q] of Object.entries(k.sur || {})) N.sur[s] -= q;
  }
  // Dodaje surowiec do magazynu; nadwyżka ponad pojemność jest od razu sprzedawana za pół ceny
  function dodajSurowiec(stan, n, s, ile) {
    const N = stan.narody[n], cap = Z.pojemnosc(stan, n);
    const nadw = Math.max(0, N.sur[s] + ile - cap);
    N.sur[s] = Math.min(cap, N.sur[s] + ile);
    if (nadw > 0) {
      const kw = zaokr(nadw * Z.SUROWCE[s].cena * 0.5);
      N.skarb = zaokr(N.skarb + kw);
      N.raport.push(`Magazyny pełne: ${Z.SUROWCE[s].nazwa} – nadwyżkę ${Z.ilosc(s, nadw)} sprzedano za ${Z.kasa(kw)}.`);
    }
  }

  // ---- Budynki na mapie ---------------------------------------------------------------
  // Komputer (i gracz, który nie wskazał miejsca) stawia budynek sam: w stolicy albo na losowej własnej ziemi
  function postawSam(stan, n, b) {
    const N = stan.narody[n], sc = Z.scen(stan);
    const moje = Z.terytoriaNarodu(stan, n);
    if (!moje.length) return;
    const rdzen = moje.filter(t => stan.t[t].r === n);
    const t = stan.t[N.stolica].w === n && los(stan) < 0.5 ? N.stolica : wybierz(stan, rdzen.length ? rdzen : moje);
    const s0 = sc.terytoria[t].s;
    N.obiekty.push({ typ: b.typ, s: b.s || null, t, p: [zaokr(s0[0] + (los(stan) - 0.5) * 0.8, 100), zaokr(s0[1] + (los(stan) - 0.5) * 1.2, 100)] });
  }
  function zdejmijBudynek(N, typ, sur) {
    const K = kopalnie(N, typ);
    if (K) { K[sur] = (K[sur] || 0) - 1; if (K[sur] <= 0) delete K[sur]; }
    else N.bud[typ] = Math.max(0, N.bud[typ] - 1);
  }
  // Niszczy losowy budynek albo budowę państwa. Zwraca nazwę zniszczonego obiektu albo null.
  function zniszczBudynek(stan, n) {
    const C = stan.narody[n], cele = [];
    for (const typ in C.bud) for (let i = 0; i < C.bud[typ]; i++) cele.push({ typ });
    for (const typ of ['kopalnia', 'szyb']) for (const s in kopalnie(C, typ)) for (let i = 0; i < kopalnie(C, typ)[s]; i++) cele.push({ typ, s });
    C.budowy.forEach((b, i) => cele.push({ budowa: i, typ: b.typ }));
    if (!cele.length) return null;
    const x = wybierz(stan, cele);
    if (x.budowa !== undefined) C.budowy.splice(x.budowa, 1);
    else {
      const pasuje = o => o.typ === x.typ && (!kopalnie(C, x.typ) || o.s === x.s);
      // spośród budynków tego typu obrywa najbardziej rozbudowany: traci jeden poziom zamiast zniknąć
      const kand = C.obiekty.filter(pasuje).sort((a, b) => (b.poz || 1) - (a.poz || 1))[0];
      if (kand && (kand.poz || 1) > 1) { kand.poz--; return `${Z.BUDYNKI[x.typ].nazwa} (traci poziom – zostaje ${kand.poz})`; }
      zdejmijBudynek(C, x.typ, x.s);
      let i = C.obiekty.findIndex(pasuje);
      if (i >= 0) C.obiekty.splice(i, 1); else { i = C.czeka.findIndex(pasuje); if (i >= 0) C.czeka.splice(i, 1); }
    }
    return Z.BUDYNKI[x.typ].nazwa + (x.budowa !== undefined ? ' (w budowie)' : '');
  }
  // Państwo traci budynki stojące na utraconym terytorium
  // Państwo traci budynki stojące na utraconym terytorium. Gdy ziemię zdobył ktoś w wojnie (zdobywca),
  // przejmuje część tych budynków (ZASADY.lupy.budynki); reszta zostaje zniszczona.
  function stracBudynki(stan, n, t, zdobywca) {
    const N = stan.narody[n], stracone = (N.obiekty || []).filter(o => o.t === t);
    if (!stracone.length) return;
    for (const o of stracone) zdejmijBudynek(N, o.typ, o.s);
    N.obiekty = N.obiekty.filter(o => o.t !== t);
    const przejete = [];
    if (zdobywca && stan.narody[zdobywca].zyje) {
      const ZW = stan.narody[zdobywca], ile = Math.ceil(stracone.length * Z.ZASADY.lupy.budynki);
      // najpierw najcenniejsze
      for (const o of stracone.slice().sort((x, y) => Z.BUDYNKI[y.typ].koszt - Z.BUDYNKI[x.typ].koszt).slice(0, ile)) {
        const B = Z.BUDYNKI[o.typ], K = kopalnie(ZW, o.typ);
        if (B.max && Z.liczbaBudynkow(stan, zdobywca, o.typ, true) >= B.max) { ZW.skarb = zaokr(ZW.skarb + B.koszt / 2); continue; }   // ma już komplet – sprzedaje wyposażenie
        if (K) K[o.s] = (K[o.s] || 0) + 1; else ZW.bud[o.typ]++;
        ZW.obiekty.push({ typ: o.typ, s: o.s || null, t, p: o.p, poz: o.poz || 1 });   // zdobyty budynek zachowuje poziom
        przejete.push(B.nazwa);
      }
    }
    wpis(stan, `${N.nazwa} traci budynki (${stracone.length}) na utraconym terytorium: ${Z.nazwaT(stan, t)}${przejete.length ? ` – ${stan.narody[zdobywca].nazwa} przejmuje: ${przejete.join(', ')}` : ''}.`, 'wojna', zdobywca ? [n, zdobywca] : [n]);
  }

  // ---- Katastrofy -----------------------------------------------------------------------
  function katastrofaLokalna(stan, n) {
    const N = stan.narody[n], typ = wybierz(stan, Z.KATASTROFY.lokalne);
    let tekst;
    if (typ === 'trzesienie') {
      const co = zniszczBudynek(stan, n);
      if (co) tekst = `Trzęsienie ziemi – zniszczone: ${co}`;
      else { const kw = zaokr(N.skarb * 0.08); N.skarb = zaokr(N.skarb - kw); tekst = `Trzęsienie ziemi – odbudowa kosztuje ${Z.kasa(kw)}`; }
    } else if (typ === 'huragan') {
      const masowe = Object.keys(Z.SUROWCE).filter(s => Z.SUROWCE[s].tony && N.sur[s] > 1);
      const straty = [];
      for (let i = 0; i < 2 && masowe.length; i++) {
        const s = masowe.splice(Math.floor(los(stan) * masowe.length), 1)[0], ile = Math.floor(N.sur[s] / 2);
        N.sur[s] -= ile; straty.push(`${Z.SUROWCE[s].nazwa} ${Z.ilosc(s, ile)}`);
      }
      tekst = straty.length ? `Huragan niszczy magazyny – stracono: ${straty.join(', ')}` : 'Huragan przechodzi bokiem – bez większych strat';
    } else if (typ === 'powodz') {
      const kw = zaokr(N.skarb * 0.1); N.skarb = zaokr(N.skarb - kw); dodajUlamek(N, 'stabilnosc', -0.2);
      tekst = `Powódź – straty ${Z.kasa(kw)}, poparcie −1%`;
    } else if (typ === 'tornado') {
      if (N.budowy.length) { const b = N.budowy.splice(Math.floor(los(stan) * N.budowy.length), 1)[0]; tekst = `Tornado niszczy plac budowy: ${Z.BUDYNKI[b.typ].nazwa}`; }
      else { const kw = zaokr(N.skarb * 0.05); N.skarb = zaokr(N.skarb - kw); tekst = `Tornado – straty ${Z.kasa(kw)}`; }
    } else if (typ === 'susza') {
      dodajUlamek(N, 'gospodarka', -0.2); tekst = 'Susza – PKB −2 mld $';
    } else {
      N.d.stabilnosc = Math.max(Z.ZASADY.minStabilnosc, N.d.stabilnosc - 1); tekst = 'Epidemia – poparcie −5%';
    }
    N.raport.push(`🌪 Katastrofa: ${tekst}.`);
    if (N.gracz === 'czlowiek' || (Z.scen(stan).grywalne || []).includes(n)) wpis(stan, `🌪 ${N.nazwa}: ${tekst}.`, 'katastrofa', [n]);
  }
  // Dobre wydarzenia – przeciwwaga dla katastrof
  function dobreWydarzenie(stan, n) {
    const N = stan.narody[n], typ = wybierz(stan, ['zloze', 'boom', 'przelom', 'entuzjazm', 'ochotnicy']);
    let tekst;
    if (typ === 'zloze') {
      const sur = wybierz(stan, Object.keys(Z.SUROWCE).filter(x => Z.SUROWCE[x].tony)), ile = 6;
      dodajSurowiec(stan, n, sur, ile); tekst = `Odkryto nowe złoże – ${Z.SUROWCE[sur].nazwa}: +${Z.ilosc(sur, ile)}`;
    } else if (typ === 'boom') {
      const kw = zaokr(Z.podatki(stan, n).netto * 0.6); N.skarb = zaokr(N.skarb + kw); tekst = `Boom eksportowy – dodatkowe wpływy ${Z.kasa(kw)}`;
    } else if (typ === 'przelom') {
      dodajUlamek(N, 'technologia', 0.4); tekst = 'Przełom naukowy – technologia w górę (+4 tys. naukowców)';
    } else if (typ === 'entuzjazm') {
      dodajUlamek(N, 'stabilnosc', 0.6); tekst = 'Fala entuzjazmu – poparcie +3%';
    } else {
      const k = wybierz(stan, Z.WOJSKA); dodajUlamek(N, k, 0.4); tekst = `Napływ ochotników – ${Z.DZIALY[k].nazwa.toLowerCase()} rosną`;
    }
    N.raport.push(`✨ ${tekst}.`);
    if (N.gracz === 'czlowiek' || (Z.scen(stan).grywalne || []).includes(n)) wpis(stan, `✨ ${N.nazwa}: ${tekst}.`, 'info', [n]);
  }
  function kryzysGlobalny(stan) {
    const R = Z.ZASADY, ludzie = Object.keys(stan.narody).filter(n => stan.narody[n].gracz === 'czlowiek');
    if (stan.kryzys && stan.kryzys.do <= stan.runda) {
      wpis(stan, `🌍 Koniec kryzysu: ${Z.KATASTROFY.globalne[stan.kryzys.typ].nazwa}.`, 'wazne', ludzie);
      stan.kryzys = null;
    }
    if (stan.kryzys || stan.runda < 3 || los(stan) >= R.katastrofy.globalna) return;
    const typ = wybierz(stan, Object.keys(Z.KATASTROFY.globalne)), K = Z.KATASTROFY.globalne[typ];
    stan.kryzys = { typ, do: stan.runda + K.tury };
    let opis = K.opis;
    if (typ === 'zator') { stan.kryzys.c = wybierz(stan, Object.keys(Z.scen(stan).ciesniny)); opis = `${Z.CIESNINY[stan.kryzys.c].nazwa} zablokowana przez wypadek – ${Z.CIESNINY[stan.kryzys.c].sur.map(x => Z.SUROWCE[x].nazwa.toLowerCase()).join(' i ')}: +50% ceny i tura dłużej dla wszystkich`; }
    if (typ === 'pandemia') for (const N of Object.values(stan.narody)) if (N.zyje) N.d.stabilnosc = Math.max(R.minStabilnosc, N.d.stabilnosc - 1);
    wpis(stan, `🌍 Katastrofa globalna: ${K.nazwa} – ${opis} (${K.tury} tury).`, 'wazne', ludzie);
  }

  // ---- Początek tury państwa: podatki, budowy, dostawy, kontrakty, zużycie --------
  Z.rozpocznijTure = function (stan) {
    const n = Z.naTurze(stan), N = stan.narody[n], R = Z.ZASADY;
    if (!N || !N.zyje || N.tura === stan.runda) return;
    porzadkujKontyngenty(stan); porzadkujKontrakty(stan, Z.kontraktyNarodu(stan, n).length > 0);   // pełne sprawdzenie podaży, zanim kupiec dostanie dostawy
    N.tura = stan.runda; N.raport = []; N.rozw = {}; N.ops = []; N.prog = {}; N.ataki = []; N.dary = []; N.spec = []; N.przerob = []; N.ul = N.ul || {};
    N.tarcze = N.tarcze.filter(d => d >= stan.runda);   // wygasła ochrona prewencyjna
    while (N.czeka.length) postawSam(stan, n, N.czeka.shift());   // budynki, którym gracz nie wskazał miejsca
    const zd = zdN(N);
    if (zd.bezKorupcji) N.d.korupcja = 0;
    // 1. podatki (i przywileje dla innych państw)
    const p = Z.podatki(stan, n);
    N.skarb = zaokr(N.skarb + p.netto + p.inne);
    if (p.inne) N.raport.push(`${zd.nazwa}: +${Z.kasa(p.inne)}.`);
    const daniny = Z.daniny(stan, n, p.brutto), nazwyDanin = { przywilej: 'przywileje', koncesja: 'koncesje', trybut: 'trybut dla patrona' };
    N.raport.push(`Podatki: +${Z.kasa(p.netto)}${p.oddaje ? ` (kolejne ${Z.kasa(p.oddaje)} oddano innym państwom: ${[...new Set(daniny.map(x => nazwyDanin[x.co]))].join(', ')})` : ''}.`);
    for (const x of daniny) stan.narody[x.dla].skarb = zaokr(stan.narody[x.dla].skarb + x.ile);
    finansujOpozycje(stan, n);
    // bank złota: złoto leżące w banku drożeje
    if (N.bank && N.bank.ile > 0) N.bank.premia = Math.min(R.bank.max, Math.round((N.bank.premia + R.bank.procent) * 1000) / 1000);
    // małe budynki, które co turę trochę rozwijają dział (koszary, uczelnia, szpital…)
    for (const [typ, B] of Object.entries(Z.BUDYNKI)) if (B.coTure && N.bud[typ]) for (const [k, v] of Object.entries(B.coTure)) dodajUlamek(N, k, v * mocTypu(N, typ));
    for (const i of stan.inwestycje) if (i.od === n && i.za > 0 && --i.za <= 0) N.raport.push(`Gotowe: firma zagraniczna – ${stan.narody[i.w].nazwa} (+${R.inwestycje.pkb} mld $ do twojego PKB).`);
    // 2. budowy
    for (const b of N.budowy) b.za--;
    for (const b of N.budowy.filter(b => b.za <= 0)) {
      const K = kopalnie(N, b.typ);
      if (K) K[b.s] = (K[b.s] || 0) + 1; else N.bud[b.typ]++;
      // człowiek wskazuje miejsce na mapie w tej turze; komputer stawia sam
      if (N.gracz === 'czlowiek') N.czeka.push({ typ: b.typ, s: b.s || null }); else postawSam(stan, n, b);
      N.raport.push(`Gotowe: ${Z.BUDYNKI[b.typ].nazwa}${b.s ? ' (' + Z.SUROWCE[b.s].nazwa + ')' : ''}${N.gracz === 'czlowiek' ? ' – wskaż miejsce na mapie' : ''}.`);
    }
    N.budowy = N.budowy.filter(b => b.za > 0);
    // 3. dostawy i wydobycie
    for (const d of N.dostawy) d.za--;
    for (const d of N.dostawy.filter(d => d.za <= 0)) {
      N.raport.push(`Dostawa: ${Z.SUROWCE[d.s].nazwa} – ${Z.ilosc(d.s, d.ile)}.`);
      dodajSurowiec(stan, n, d.s, d.ile);
    }
    N.dostawy = N.dostawy.filter(d => d.za > 0);
    //    kontrakty: kolejna dostawa wyrusza (płatność teraz, surowiec dotrze na początku następnej tury)
    for (const k of Z.kontraktyNarodu(stan, n)) {
      N.raport.push(dostawaKontraktu(stan, k));
      if (k.zostalo <= 0 && stan.kontrakty.includes(k)) { stan.kontrakty = stan.kontrakty.filter(x => x !== k); N.raport.push(`Kontrakt wygasł: ${opisKontraktu(k)} (${stan.narody[k.od].nazwa}). Możesz podpisać nowy.`); }
    }
    //    wydobycie może być ułamkowe (mała kopalnia surowca cennego: 5 kg na turę) – do magazynu trafiają pełne jednostki
    for (const [s, ile] of Object.entries(Z.wydobycie(stan, n))) {
      const razem = Math.round(((N.urobek[s] || 0) + ile) * 10000) / 10000, pelne = Math.floor(razem + 1e-9);   // zaokrąglenie: mnożniki poziomów i złóż dają długie ułamki
      N.urobek[s] = Math.max(0, Math.round((razem - pelne) * 10000) / 10000);
      if (pelne > 0) dodajSurowiec(stan, n, s, pelne);
    }
    // 4. zużycie: najpierw obywatele, potem wojsko
    const z = Z.zuzycie(stan, n);
    const zuzyj = potrzeby => {
      let brak = [];
      for (const [s, q] of Object.entries(potrzeby)) {
        if (N.sur[s] >= q) N.sur[s] -= q; else { N.sur[s] = 0; brak.push(Z.SUROWCE[s].nazwa); }
      }
      return brak;
    };
    const brakC = zuzyj(z.cyw);
    if (brakC.length) {
      N.d.stabilnosc = Math.max(R.minStabilnosc, N.d.stabilnosc - 1);
      N.raport.push(`⚠ Obywatelom zabrakło: ${brakC.join(', ')} – poparcie społeczne −5%.`);
    }
    const brakW = zuzyj(z.woj);
    N.zaop = !brakW.length;
    if (brakW.length) N.raport.push(`⚠ Wojsko bez zaopatrzenia (${brakW.join(', ')}) – walczy z połową siły.`);
    // 5. kryzys państwa przy bardzo niskiej stabilności
    // stały przyrost ze zdolności (np. Mosad: +20 agentów co turę; pełny krok po zebraniu 100)
    for (const [k, v] of Object.entries(zd.przyrost || {})) dodajUlamek(N, k, v);
    // wymiana technologii: sojusznik z wyższą technologią pomaga nadrabiać
    if (stan.sojusze.length && Z.sojusznicyTraktatowi(stan, n).some(x => stan.narody[x].d.technologia > N.d.technologia)) dodajUlamek(N, 'technologia', R.sojusz.technologia);
    // katastrofa lokalna
    if (stan.runda > 1 && los(stan) < R.katastrofy.lokalna) katastrofaLokalna(stan, n);
    if (stan.runda > 1 && los(stan) < R.szczescie) dobreWydarzenie(stan, n);
    if (!zd.bezChaosu && N.d.stabilnosc <= -4 && los(stan) < 0.3) {
      const mozliwe = Object.keys(Z.DZIALY).filter(k => !Z.DZIALY[k].minus && k !== 'stabilnosc' && N.d[k] > 0);
      if (mozliwe.length) {
        const k = wybierz(stan, mozliwe);
        N.d[k]--;
        N.raport.push(`⚠ Chaos w państwie: ${Z.DZIALY[k].nazwa} ${Z.zmiana(k, N.d[k] + 1, N.d[k])}.`);
      }
    }
    // 7. zadania: nowe w miejsce wykonanych, sprawdzenie postępu
    uzupelnijZadania(stan, n);
    sprawdzZadania(stan, n);
  };

  // ---- Akcje graczy (jedyna droga zmiany stanu w trakcie tury) ------------------
  // Zwraca { ok: true, tekst } albo { ok: false, blad }
  const GROZNE = new Set(['wojna', 'atak', 'specjalna', 'odpowiedz', 'ultimatum', 'prosba', 'operacja', 'koniecTury', 'eksport', 'opozycja']);
  Z.akcja = function (stan, n, a) {
    if (stan.koniec && stan.koniec.zamknieta) return { ok: false, blad: 'Gra zakończona.' };
    const N = stan.narody[n];
    if (!N || !N.zyje) return { ok: false, blad: 'To państwo nie istnieje.' };
    const zawsze = a.typ === 'odpowiedz' || a.typ === 'wybierzZestaw';
    if (!zawsze && Z.naTurze(stan) !== n) return { ok: false, blad: 'To nie jest tura tego państwa.' };
    if (!zawsze && N.zestawy) return { ok: false, blad: 'Najpierw wybierz zestaw bonusów.' };
    const f = AKCJE[a.typ];
    if (!f) return { ok: false, blad: 'Nieznana akcja.' };
    const zrobione = N.zad ? N.zad.zrobione.length : 0;
    const w = f(stan, n, a, N);
    if (w.ok && (stan.kontyngenty || []).length) porzadkujKontyngenty(stan);
    if (w.ok && (stan.kontrakty || []).length && GROZNE.has(a.typ)) porzadkujKontrakty(stan);   // po akcjach, które mogą wywołać wojnę albo upadek państwa
    if (w.ok && N.zad) {
      sprawdzZadania(stan, n);
      if (N.zad.zrobione.length > zrobione) w.zadania = N.zad.zrobione.slice(zrobione).map(z => `Zadanie wykonane: ${z.nazwa} (+${z.pkt} pkt)`);
    }
    if (w.tekst) w.tekst = gram(w.tekst);
    if (w.blad) w.blad = gram(w.blad);
    return w;
  };
  const zywy = (stan, n, cel) => stan.narody[cel] && stan.narody[cel].zyje && cel !== n;

  // Kogo dotyczy operacja na szlaku: użytkownicy szlaku bez sprawcy i jego sojuszników
  Z.celeNaSzlaku = (stan, n, szlak) => Z.uzytkownicySzlaku(stan, szlak).filter(x => x !== n && !Z.wSojuszu(stan, n, x));
  // najcenniejszy transport na szlaku (dla „przejmowania statków”); pomija państwa, które po niedawnym napadzie pływają w konwojach
  Z.wKonwoju = (stan, n) => stan.narody[n].konwoj >= stan.runda;
  Z.lupNaSzlaku = function (stan, n, szlak) {
    let naj = null;
    for (const x of Z.celeNaSzlaku(stan, n, szlak)) if (!Z.wKonwoju(stan, x)) stan.narody[x].dostawy.forEach((d, i) => { const w = d.ile * Z.SUROWCE[d.s].cena; if (!naj || w > naj.w) naj = { kto: x, i, w, d }; });
    return naj;
  };
  Z.szansaNaSzlaku = function (stan, n, szlak, rodzaj) {
    const N = poziomy(stan.narody[n]);
    // przejmowanie statków: liczy się flota państwa, do którego płynie transport (jego eskorta);
    // blokada szlaku: najsilniejsza flota, która z niego korzysta
    const lup = rodzaj === 'kaperstwo' ? Z.lupNaSzlaku(stan, n, szlak) : null;
    const cele = lup ? [lup.kto] : Z.celeNaSzlaku(stan, n, szlak);
    const flota = cele.length ? Math.max(...cele.map(x => poziomy(stan.narody[x]).flota)) : 0;
    return ogr(0.6 + 0.08 * (N.flota - flota), 0.15, 0.9);
  };
  function operacjaNaSzlaku(stan, n, a, N, S) {
    const R = Z.ZASADY, Sz = Z.SZLAKI[a.szlak], D = Z.DZIALY[S.rodzaj];
    if (!Sz) return { ok: false, blad: 'Wybierz szlak morski.' };
    if (N.d[S.rodzaj] < S.min) return { ok: false, blad: `Za słabe: ${D.nazwa} – potrzeba ${Z.fmtDzial(S.rodzaj, S.min)}.` };
    if (N.spec.includes(S.rodzaj)) return { ok: false, blad: `${D.nazwa}: operacja specjalna była już w tej turze.` };
    const lup = a.rodzaj === 'kaperstwo' ? Z.lupNaSzlaku(stan, n, a.szlak) : null;
    if (a.rodzaj === 'kaperstwo' && !lup) return { ok: false, blad: 'Tym szlakiem nie płynie teraz żaden obcy transport.' };
    if (a.rodzaj === 'blokadaSzlaku' && Z.blokadaSzlaku(stan, a.szlak)) return { ok: false, blad: 'Ten szlak jest już zablokowany.' };
    const k = Z.kosztSpecjalnej(stan, n, a.rodzaj), b = niestac(N, k);
    if (b) return { ok: false, blad: b };
    zaplac(N, k); N.spec.push(S.rodzaj);
    const tarcza = lup ? odparty(stan, lup.kto) : false;   // ochrona prewencyjna właściciela transportu
    const udana = los(stan) < Z.szansaNaSzlaku(stan, n, a.szlak, a.rodzaj) && !tarcza;
    let skutek, kto = [n];
    if (!udana) {
      dodajUlamek(N, S.rodzaj, -R.specjalne.strata);
      skutek = `${tarcza ? '🛡️ atak odparty – transport był chroniony' : 'operacja nieudana'} – straty własne (${D.nazwa.toLowerCase()})`;
      if (lup) { kto.push(lup.kto); Z.zmienRelacje(stan, n, lup.kto, -S.wrogie); }
    } else if (a.rodzaj === 'kaperstwo') {
      const C = stan.narody[lup.kto], d = C.dostawy.splice(lup.i, 1)[0];
      N.dostawy.push({ s: d.s, ile: d.ile, za: 1 });
      C.konwoj = stan.runda + R.szlaki.konwoj;   // przez kilka tur jego statki pływają w konwoju i nie da się ich przejąć
      Z.zmienRelacje(stan, n, lup.kto, -S.wrogie); kto.push(lup.kto);
      skutek = `przejęto statki: ${Z.SUROWCE[d.s].nazwa} – ${Z.ilosc(d.s, d.ile)} (transport państwa ${C.nazwa})`;
    } else {
      stan.blokadySzlakow.push({ szlak: a.szlak, kto: n, do: stan.runda + R.szlaki.blokadaTury });
      const cele = Z.celeNaSzlaku(stan, n, a.szlak);
      for (const x of cele) Z.zmienRelacje(stan, n, x, -R.szlaki.relacje);
      kto = kto.concat(cele);
      skutek = `szlak zamknięty na ${R.szlaki.blokadaTury} tury – dotyczy ${cele.length} państw`;
    }
    if (udana) { N.licz.spec++; N.licz['s_' + a.rodzaj]++; N.licz.bojowe++; }
    wpis(stan, `${S.ikona} ${N.nazwa}: ${S.nazwa.toLowerCase()} (${Sz.nazwa}) – ${skutek}.`, 'wojna', kto);
    return { ok: true, udana, tekst: `${S.nazwa}: ${skutek}.` };
  }

  const AKCJE = {
    wybierzZestaw(stan, n, a, N) {
      if (!N.zestawy || !N.zestawy[a.i]) return { ok: false, blad: 'Brak zestawu do wyboru.' };
      wybierzZestaw(N, a.i);
      return { ok: true, tekst: 'Bonusy wybrane.' };
    },
    // --- surowce ---
    // kontrakt z dostawcą: { od, s, ile (na turę), tury (4/8/12) } – pierwsza dostawa wyrusza od razu
    kontrakt(stan, n, a, N) {
      const K = Z.ZASADY.kontrakty, S = Z.SUROWCE[a.s], D = stan.narody[a.od], ile = calk(a.ile), tury = calk(a.tury);
      if (!Z.mocarstwo(stan, n)) return { ok: false, blad: 'Kontrakty podpisują tylko mocarstwa.' };
      if (!S || !D || !zywy(stan, n, a.od)) return { ok: false, blad: 'Nie ma takiej oferty.' };
      if (!K.czas[tury]) return { ok: false, blad: `Kontrakt można podpisać na ${Object.keys(K.czas).join(', ')} tur.` };
      if (ile < 1) return { ok: false, blad: 'Podaj ilość na turę (co najmniej 1).' };
      if (Z.wolneKontrakty(stan, n) <= 0) return { ok: false, blad: `Masz już ${Z.kontraktyNarodu(stan, n).length} kontraktów – to twój limit. Więcej dają placówki dyplomatyczne, port i umowy handlowe.` };
      const c = Z.cenaKontraktu(stan, n, a.od, a.s, tury);
      if (c.odmowa) return { ok: false, blad: `${D.nazwa} odmawia: ${c.odmowa}.` };
      const wolne = Z.wolnyEksport(stan, a.od, a.s);
      if (wolne <= 0) return { ok: false, blad: `${D.nazwa}: cały eksport (${S.nazwa}) jest już sprzedany innym.` };
      if (ile > wolne) return { ok: false, blad: `${D.nazwa} ma jeszcze wolne tylko ${Z.ilosc(a.s, wolne)} na turę.` };
      const pierwsza = zaokr(ile * c.cena * (!Z.styk(stan, n, a.od) && Z.blokadySurowcow(stan, n).has(a.s) ? Z.ZASADY.blokadaCena : 1));
      if (N.skarb < pierwsza) return { ok: false, blad: `Za mało pieniędzy na pierwszą dostawę (potrzeba ${Z.kasa(pierwsza)}).` };
      const k = { id: stan.nastepneId++, od: a.od, dla: n, s: a.s, ile, cena: c.cena, zostalo: tury, tury, start: stan.runda, brak: 0 };
      stan.kontrakty.push(k);
      Z.zmienRelacje(stan, n, a.od, K.relacje);
      N.licz.kontrakty = (N.licz.kontrakty || 0) + 1;
      const dost = dostawaKontraktu(stan, k);
      if (D.gracz === 'czlowiek') wpis(stan, `📦 ${N.nazwa} kupuje od: ${D.nazwa} – ${opisKontraktu(k)} przez ${tury} tur po ${Z.kasa(c.cena)}.`, 'dyplomacja', [n, a.od], a.od);
      return { ok: true, tekst: `Kontrakt podpisany: ${D.nazwa}, ${opisKontraktu(k)} przez ${tury} tur po ${Z.kasa(c.cena)} za ${Z.jednostkaSurowca(a.s) === 't' ? '1000 t' : '10 kg'}. ${dost.replace(/^📦 Kontrakt: [^–]*– /, 'Pierwsza dostawa: ')}` };
    },
    // zerwanie kontraktu przez kupca albo dostawcę – z karą dla drugiej strony
    zerwijKontrakt(stan, n, a, N) {
      const k = (stan.kontrakty || []).find(x => x.id === a.id && (x.dla === n || x.od === n));
      if (!k) return { ok: false, blad: 'Nie ma takiego kontraktu.' };
      const druga = stan.narody[k.dla === n ? k.od : k.dla];
      const kara = zakonczKontrakt(stan, k, `${N.nazwa} zrywa kontrakt`, n);
      return { ok: true, tekst: `Kontrakt zerwany (${druga.nazwa}). Kara ${Z.kasa(kara)}, relacje −${Z.ZASADY.kontrakty.relacjeZerwania}.` };
    },
    // oferta eksportu mocarstwa: ile surowca na turę jest na sprzedaż i komu nie sprzedawać { s, ile, zakaz: [państwa] }
    eksport(stan, n, a, N) {
      const K = Z.ZASADY.kontrakty, S = Z.SUROWCE[a.s], ile = calk(a.ile);
      if (!Z.mocarstwo(stan, n)) return { ok: false, blad: 'Ofertę eksportu wystawiają tylko mocarstwa.' };
      if (!S) return { ok: false, blad: 'Nie ma takiego surowca.' };
      if (ile < 0 || ile > K.eksportMax) return { ok: false, blad: `Na eksport możesz wystawić od 0 do ${Z.ilosc(a.s, K.eksportMax)} na turę.` };
      const sprzedane = Z.sprzedane(stan, n, a.s);
      if (ile < sprzedane) return { ok: false, blad: `Masz podpisane kontrakty na ${Z.ilosc(a.s, sprzedane)} na turę – najpierw je zerwij albo poczekaj, aż wygasną.` };
      N.eksport = N.eksport || {};
      const zakaz = [...new Set((Array.isArray(a.zakaz) ? a.zakaz : ((N.eksport[a.s] || {}).zakaz || [])).filter(x => stan.narody[x] && x !== n))];
      if (ile === 0 && !zakaz.length) delete N.eksport[a.s]; else N.eksport[a.s] = { ile, zakaz };
      return { ok: true, tekst: ile ? `Na eksport: ${S.nazwa} – ${Z.ilosc(a.s, ile)} na turę${zakaz.length ? `; nie sprzedajesz: ${zakaz.map(x => stan.narody[x].nazwa).join(', ')}` : ''}. Kupcy sami podpisują kontrakty, a surowiec idzie z twoich magazynów.` : `${S.nazwa}: wycofano z eksportu.` };
    },
    // czarny rynek: mała ilość od ręki za podwójną cenę, raz na turę
    czarnyRynek(stan, n, a, N) {
      const K = Z.ZASADY.kontrakty.czarny, S = Z.SUROWCE[a.s], ile = calk(a.ile);
      if (!Z.mocarstwo(stan, n)) return { ok: false, blad: 'Czarny rynek jest dla mocarstw.' };
      if (!S || ile < 1) return { ok: false, blad: 'Wybierz surowiec i ilość.' };
      if (ile > K.ile) return { ok: false, blad: `Na czarnym rynku kupisz najwyżej ${Z.ilosc(a.s, K.ile)} naraz.` };
      if (N.czarny === stan.runda) return { ok: false, blad: 'Z czarnego rynku można skorzystać raz na turę.' };
      const koszt = zaokr(ile * Z.cenaCzarnegoRynku(stan, n, a.s));
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt); N.czarny = stan.runda;
      N.dostawy.push({ s: a.s, ile, za: 1 });
      return { ok: true, tekst: `Czarny rynek: ${S.nazwa} – ${Z.ilosc(a.s, ile)} za ${Z.kasa(koszt)}, dostawa w następnej turze.` };
    },
    // rynek krajowy zwykłych państw (nie mocarstw): same się zaopatrują, nie zabierają podaży z kontraktów
    zaopatrzenie(stan, n, a, N) {
      const K = Z.ZASADY.kontrakty.krajowy, S = Z.SUROWCE[a.s], ile = calk(a.ile);
      if (Z.mocarstwo(stan, n)) return { ok: false, blad: 'Mocarstwa kupują surowce w kontraktach.' };
      if (!S || ile < 1 || ile > K.ile) return { ok: false, blad: 'Zła ilość.' };
      N.krajowy = N.krajowy && N.krajowy.r === stan.runda ? N.krajowy : { r: stan.runda, ile: 0 };
      if (N.krajowy.ile >= K.naTure) return { ok: false, blad: 'Limit zakupów w tej turze.' };
      const koszt = zaokr(ile * Z.cenaKrajowa(stan, n, a.s));
      if (N.skarb < koszt) return { ok: false, blad: 'Za mało pieniędzy.' };
      N.skarb = zaokr(N.skarb - koszt); N.krajowy.ile++;
      N.dostawy.push({ s: a.s, ile, za: 1 + (Z.blokadySurowcow(stan, n).has(a.s) ? 1 : 0) });
      return { ok: true, tekst: `Zakup: ${S.nazwa} – ${Z.ilosc(a.s, ile)}.` };
    },
    sprzedaj(stan, n, a, N) {
      const S = Z.SUROWCE[a.s], ile = Math.min(calk(a.ile), S ? N.sur[a.s] : 0);
      if (!S || ile <= 0) return { ok: false, blad: 'Nie masz tego surowca.' };
      const kw = zaokr(ile * Z.cenaSprzedazy(stan, n, a.s));
      N.sur[a.s] -= ile; N.skarb = zaokr(N.skarb + kw);
      return { ok: true, tekst: `Sprzedano: ${S.nazwa} – ${Z.ilosc(a.s, ile)} za ${Z.kasa(kw)}.` };
    },
    mobilizacja(stan, n, a, N) {
      if (N.mob === stan.runda) return { ok: false, blad: 'Mobilizacja już trwa w tej turze.' };
      const k = Z.kosztMobilizacji(stan, n), b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k); N.mob = stan.runda;
      return { ok: true, tekst: 'Mobilizacja: siła wojska +30% do końca tej tury.' };
    },
    // --- sklep ---
    rozwin(stan, n, a, N) {
      const D = Z.DZIALY[a.dzial];
      if (!D) return { ok: false, blad: 'Nie ma takiego działu.' };
      const k = Z.kosztRozwoju(stan, n, a.dzial);
      if (!k) return { ok: false, blad: D.minus ? 'Tu nie ma już czego obniżać.' : 'Najwyższy poziom.' };
      const b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k);
      N.d[a.dzial] += D.minus ? -1 : 1;
      if (N.d[a.dzial] >= Z.ZASADY.maxPoziom) N.ul[a.dzial] = 0;
      return { ok: true, tekst: `${D.nazwa}: ${Z.fmtStan(stan, n, a.dzial)}.` };
    },
    // tani program: mały krok w dziale (raz na turę w każdym dziale)
    program(stan, n, a, N) {
      const D = Z.DZIALY[a.dzial];
      if (!D) return { ok: false, blad: 'Nie ma takiego działu.' };
      if (N.prog[a.dzial]) return { ok: false, blad: 'Ten program był już uruchomiony w tej turze.' };
      const koszt = Z.kosztProgramu(stan, n, a.dzial);
      if (koszt === null) return { ok: false, blad: D.minus ? 'Tu nie ma już czego obniżać.' : 'Najwyższy poziom.' };
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt); N.prog[a.dzial] = 1; N.licz.programy++;
      dodajUlamek(N, a.dzial, (D.minus ? -1 : 1) * Z.ZASADY.program.czesc);
      return { ok: true, tekst: `${Z.PROGRAMY[a.dzial]}: ${D.nazwa} – ${Z.fmtStan(stan, n, a.dzial)}.` };
    },
    // bank złota
    bankWplac(stan, n, a, N) {
      const ile = Math.min(calk(a.ile), N.sur.zloto);
      if (!(ile > 0)) return { ok: false, blad: 'Nie masz złota w magazynie.' };
      N.sur.zloto -= ile;
      N.bank.premia = Math.round(N.bank.premia * N.bank.ile / (N.bank.ile + ile) * 1000) / 1000;   // nowe złoto nie ma jeszcze premii
      N.bank.ile += ile;
      return { ok: true, tekst: `Do banku trafia ${Z.ilosc('zloto', ile)} złota.` };
    },
    bankWyplac(stan, n, a, N) {
      const ile = Math.min(calk(a.ile), N.bank.ile, Z.pojemnosc(stan, n) - N.sur.zloto);
      if (!(ile > 0)) return { ok: false, blad: N.bank.ile > 0 ? 'Magazyn złota jest pełny.' : 'Bank jest pusty.' };
      N.bank.ile -= ile; N.sur.zloto += ile;
      if (!N.bank.ile) N.bank.premia = 0;
      return { ok: true, tekst: `Z banku wraca ${Z.ilosc('zloto', ile)} złota – bez premii.` };
    },
    bankSprzedaj(stan, n, a, N) {
      const ile = Math.min(calk(a.ile), N.bank.ile);
      if (!(ile > 0)) return { ok: false, blad: 'Bank jest pusty.' };
      const kw = Z.wartoscBanku(stan, n, ile);
      N.bank.ile -= ile; N.skarb = zaokr(N.skarb + kw);
      if (!N.bank.ile) N.bank.premia = 0;
      return { ok: true, tekst: `Bank sprzedaje ${Z.ilosc('zloto', ile)} złota za ${Z.kasa(kw)}.` };
    },
    // gracz wskazuje na mapie miejsce gotowego budynku
    postaw(stan, n, a, N) {
      const b = N.czeka[a.i || 0];
      if (!b) return { ok: false, blad: 'Nie ma budynku do postawienia.' };
      if (!stan.t[a.t] || stan.t[a.t].w !== n || !Array.isArray(a.p)) return { ok: false, blad: 'Wybierz miejsce na terenie swojego państwa.' };
      N.czeka.splice(a.i || 0, 1);
      N.obiekty.push({ typ: b.typ, s: b.s, t: a.t, p: [zaokr(a.p[0], 100), zaokr(a.p[1], 100)] });
      return { ok: true, tekst: `${Z.BUDYNKI[b.typ].nazwa}: ${Z.nazwaT(stan, a.t)}.` };
    },
    // postawa na froncie wobec jednego wroga { cel, postawa } – raz na turę na każdy front, bez kosztu
    postawa(stan, n, a, N) {
      const w = Z.wojna(stan, n, a.cel), D = Z.POSTAWY[a.postawa];
      if (!w || !zywy(stan, n, a.cel)) return { ok: false, blad: 'Nie prowadzisz wojny z tym państwem.' };
      if (!D) return { ok: false, blad: 'Nie ma takiej postawy.' };
      const k = stronaWojny(w, n);
      if ((w['p' + k] || 'rownowaga') === a.postawa) return { ok: false, blad: `Twoje wojska już stoją w postawie: ${D.nazwa.toLowerCase()}.` };
      if (w['z' + k] === stan.runda) return { ok: false, blad: 'Postawę na tym froncie zmieniałeś już w tej turze.' };
      w['p' + k] = a.postawa; w['z' + k] = stan.runda;
      if (a.postawa === 'natarcie') w['o' + k] = 0;
      return { ok: true, tekst: `Front (${stan.narody[a.cel].nazwa}): ${D.nazwa.toLowerCase()} – ${D.opis}.` };
    },
    // rozbudowa budynku stojącego na mapie o jeden poziom { i: numer w N.obiekty } – od razu, raz na turę na budynek
    rozbuduj(stan, n, a, N) {
      const i = calk(a.i), o = N.obiekty[i];
      if (!o || !Z.BUDYNKI[o.typ]) return { ok: false, blad: 'Nie ma takiego budynku.' };
      const B = Z.BUDYNKI[o.typ], k = Z.kosztRozbudowy(stan, n, i);
      if (!k) return { ok: false, blad: `${B.nazwa}: to już najwyższy poziom.` };
      if (o.rozb === stan.runda) return { ok: false, blad: `${B.nazwa}: ten budynek był już rozbudowany w tej turze.` };
      const b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k); o.poz = k.poziom; o.rozb = stan.runda;
      N.licz.rozbudowy = (N.licz.rozbudowy || 0) + 1;
      return { ok: true, tekst: `${B.nazwa}${o.s ? ' (' + Z.SUROWCE[o.s].nazwa + ')' : ''}: poziom ${k.poziom} – ${Z.efektBudynku(o.typ, k.poziom)}.` };
    },
    // działania wojenne
    atak(stan, n, a, N) {
      const A = Z.ATAKI[a.rodzaj], cel = a.cel;
      if (!A || !zywy(stan, n, cel)) return { ok: false, blad: 'Nieprawidłowy atak.' };
      const w = Z.wojna(stan, n, cel);
      if (!w) return { ok: false, blad: 'Najpierw wypowiedz wojnę.' };
      if (N.ataki.includes(a.rodzaj + ':' + cel)) return { ok: false, blad: 'To działanie było już użyte przeciw temu państwu w tej turze.' };
      if (A.lad && !Z.frontLadowy(stan, n, cel)) return { ok: false, blad: `${A.nazwa}: potrzebna granica lądowa z wrogiem.` };
      if (a.rodzaj === 'kontratak' && Z.postep(stan, n, cel) >= 0) return { ok: false, blad: 'Kontratak ma sens tylko wtedy, gdy przegrywasz na tym froncie.' };
      const k = Z.kosztAtaku(stan, n, a.rodzaj), b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k); N.ataki.push(a.rodzaj + ':' + cel);
      const C = stan.narody[cel];
      const tarcza = odparty(stan, cel);   // ochrona prewencyjna celu
      if (tarcza && (a.rodzaj === 'ofensywa' || A.front)) {
        dodajUlamek(N, A.rodzaj || 'wojsko', -0.2);
        const tekst = `${A.nazwa} przeciw: ${C.nazwa} – 🛡️ natarcie rozbiło się o przygotowaną obronę (ochrona prewencyjna), front stoi w miejscu`;
        wpis(stan, `⚔ ${N.nazwa}: ${tekst}.`, 'wojna', [n, cel]);
        return { ok: true, udana: false, tekst: tekst + '.' };
      }
      if (a.rodzaj === 'ofensywa') {
        const W = Z.ZASADY.wojna;
        const pa = Z.silaNatarcia(stan, n, cel) * (1 - W.los + 2 * W.los * los(stan));
        const pb = Z.silaObrony(stan, cel, n) * (1 - W.los + 2 * W.los * los(stan));
        const r = pa / (pa + pb), ruch = Math.round((r - 0.5) * W.tempoOfensywy);
        szturm(stan, w, n);   // wojsko wychodzi z okopów
        dodajUlamek(N, 'wojsko', -0.4 * (1 - r)); dodajUlamek(C, 'wojsko', -0.4 * r);
        w.postep = zaokr(w.postep + (w.a === n ? ruch : -ruch));
        const tekst = `Ofensywa przeciw: ${C.nazwa} – ${ruch > 0 ? `front przesuwa się naprzód (+${ruch})` : ruch < 0 ? `natarcie odparte, front cofa się (${ruch})` : 'front stoi w miejscu'}`;
        wpis(stan, `⚔ ${N.nazwa}: ${tekst}.`, 'wojna', [n, cel]);
        if (w.postep >= 100) zdobycz(stan, w, w.a, w.b); else if (w.postep <= -100) zdobycz(stan, w, w.b, w.a);
        if (ruch > 0) N.licz.bojowe++;
        return { ok: true, udana: ruch > 0, tekst: tekst + '.' };
      }
      if (A.front) {
        // działania, które od razu przesuwają front
        const W = Z.ZASADY.wojna, P = Z.prognozaAtaku(stan, n, cel, a.rodzaj), traf = () => 1 - W.los + 2 * W.los * los(stan);
        let ruch = 0, opis = '';
        if (a.rodzaj === 'artyleria') {
          ruch = Math.max(1, Math.round(P.ruch * traf())); dodajUlamek(C, 'wojsko', -0.2);
          const kc = stronaWojny(w, cel), byly = w['o' + kc] || 0;
          if (byly > 0) w['o' + kc] = byly - 1;   // ostrzał burzy jeden poziom okopów
          opis = `front +${ruch}, wróg traci 10 tys. żołnierzy${byly > 0 ? ` i poziom okopów (zostaje ${byly - 1})` : ''}`;
        } else if (a.rodzaj === 'pancerne') {
          szturm(stan, w, n);
          if (los(stan) < P.szansa) { ruch = 25; dodajUlamek(C, 'wojsko', -0.5); dodajUlamek(N, 'wojsko', -0.2); opis = 'przełamanie! front +25, wróg traci 25 tys. żołnierzy'; }
          else { ruch = -8; dodajUlamek(N, 'wojsko', -0.6); opis = 'natarcie załamało się – front −8, tracisz 30 tys. żołnierzy'; }
        } else if (A.rodzaj) {
          const x = Z.silaRodzajuNaFroncie(stan, n, cel, A.rodzaj) * traf(), y = Z.silaRodzajuNaFroncie(stan, cel, n, A.rodzaj) * traf(), u = x / (x + y), J = Z.DZIALY[A.rodzaj].jedn;
          ruch = Math.round(ogr((u - 0.4) * 50, -10, 20));
          dodajUlamek(N, A.rodzaj, -0.3 * (1 - u)); dodajUlamek(C, A.rodzaj, -0.3 * u);
          opis = `${ruch > 0 ? `przewaga – front +${ruch}` : ruch < 0 ? `wróg górą – front ${ruch}` : 'bez rozstrzygnięcia'}; straty: ty ${Math.round(0.3 * (1 - u) * J.krok)}, wróg ${Math.round(0.3 * u * J.krok)}${J.po}`;
        } else if (a.rodzaj === 'kontratak') {
          const pa = Z.silaNaFroncie(stan, n, cel) * 1.3 * traf(), pb = Z.silaObrony(stan, cel, n) / Z.premiaObroncy(stan, cel, n) * Z.wyczerpanie(stan, cel, n) * traf(), r = pa / (pa + pb);
          ruch = Math.min(-Z.postep(stan, n, cel), Math.max(0, Math.round((r - 0.35) * W.tempoOfensywy * 0.85)));
          szturm(stan, w, n);
          dodajUlamek(N, 'wojsko', -0.3 * (1 - r)); dodajUlamek(C, 'wojsko', -0.3 * r);
          opis = ruch > 0 ? `odzyskujesz teren – front +${Math.round(ruch)}` : 'kontratak odparty, front stoi w miejscu';
        }
        w.postep = zaokr(w.postep + (w.a === n ? ruch : -ruch));
        const tekst = `${A.nazwa} przeciw: ${C.nazwa} – ${opis}`;
        wpis(stan, `${A.ikona} ${N.nazwa}: ${tekst}.`, 'wojna', [n, cel]);
        if (w.postep >= 100) zdobycz(stan, w, w.a, w.b); else if (w.postep <= -100) zdobycz(stan, w, w.b, w.a);
        if (ruch > 0) N.licz.bojowe++;
        return { ok: true, udana: ruch > 0, ruch, tekst: tekst + '.' };
      }
      const udana = los(stan) < Z.szansaAtaku(stan, n, cel) && !tarcza;
      if (udana) N.licz.bojowe++;
      let skutek = tarcza ? '🛡️ atak odparty – cel miał ochronę prewencyjną' : 'atak nieskuteczny – obrona przeciwlotnicza zadziałała';
      if (udana && a.rodzaj === 'nalot') {
        const co = zniszczBudynek(stan, cel);
        if (!co) dodajUlamek(C, 'gospodarka', -0.5);
        dodajUlamek(C, 'stabilnosc', -0.2);
        skutek = co ? `zniszczono: ${co}` : 'zniszczenia w przemyśle – PKB −5 mld $';
      } else if (udana) {
        dodajUlamek(C, 'wojsko', -0.5);
        skutek = 'armia wroga traci 25 tys. żołnierzy';
      }
      wpis(stan, `${A.ikona} ${N.nazwa} → ${C.nazwa}: ${A.nazwa.toLowerCase()} – ${skutek}.`, 'wojna', [n, cel]);
      return { ok: true, udana, tekst: `${A.nazwa}: ${skutek}.` };
    },
    // firma zagraniczna: droższa od zwykłej, większy zysk dla inwestora, a gospodarzowi rośnie PKB
    inwestuj(stan, n, a, N) {
      const R = Z.ZASADY.inwestycje, cel = a.cel;
      if (!zywy(stan, n, cel)) return { ok: false, blad: 'Wybierz państwo, w którym chcesz zainwestować.' };
      const C = stan.narody[cel];
      if (Z.wWojnie(stan, n, cel)) return { ok: false, blad: 'Nie zainwestujesz w państwie, z którym walczysz.' };
      if (Z.relacja(stan, n, cel) < R.relacje) return { ok: false, blad: `${C.nazwa}: za słabe relacje na inwestycję (potrzeba co najmniej ${R.relacje}).` };
      const moje = stan.inwestycje.filter(i => i.od === n);
      if (moje.length >= R.max) return { ok: false, blad: `Możesz mieć najwyżej ${R.max} firm zagranicznych.` };
      if (moje.filter(i => i.w === cel).length >= R.naPanstwo) return { ok: false, blad: `${C.nazwa}: najwyżej ${R.naPanstwo} twoje firmy w jednym państwie.` };
      const koszt = Z.kosztInwestycji(stan, n);
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt);
      const t = C.stolica, s0 = Z.scen(stan).terytoria[t].s;
      stan.inwestycje.push({ od: n, w: cel, t, p: [zaokr(s0[0] + (los(stan) - 0.5) * 1.2, 100), zaokr(s0[1] + (los(stan) - 0.5) * 1.8, 100)], za: R.tury });
      Z.zmienRelacje(stan, n, cel, 6);
      if ([n, cel].some(x => stan.narody[x].gracz === 'czlowiek' || (Z.scen(stan).grywalne || []).includes(x))) wpis(stan, `🏭 ${N.nazwa} inwestuje w firmę w państwie: ${C.nazwa}.`, 'dyplomacja', [n, cel]);   // drobne państwa między sobą – bez wpisu
      return { ok: true, tekst: `Firma zagraniczna (${C.nazwa}): ruszy za ${R.tury} tury – tobie +${R.pkb} mld $ PKB, gospodarzowi +${R.pkbGospodarza} mld $. Relacje +6.` };
    },
    // przerób uranu albo kobaltu (każdy projekt raz na turę)
    przerob(stan, n, a, N) {
      const P = Z.PRZEROB[a.rodzaj];
      if (!P) return { ok: false, blad: 'Nie ma takiego projektu.' };
      if (N.przerob.includes(a.rodzaj)) return { ok: false, blad: 'Ten projekt był już realizowany w tej turze.' };
      if (P.max && N.glowice >= P.max) return { ok: false, blad: `Najwyżej ${P.max} (${P.nazwa}).` };
      const k = { pieniadze: zaokr(P.koszt * doplata(N)), sur: P.sur }, b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k); N.przerob.push(a.rodzaj);
      for (const [d, v] of Object.entries(P.skutek || {})) dodajUlamek(N, d, v);
      if (a.rodzaj === 'glowica') { N.glowice++; wpis(stan, `☢️ ${N.nazwa} ma nową głowicę jądrową (razem ${N.glowice}).`, 'wazne', [n]); }
      return { ok: true, tekst: `${P.nazwa}: ${P.opis}.` };
    },
    // prośba do sojusznika o pomoc: pieniądze, brakujący surowiec, a w czasie wojny – przystąpienie do niej
    prosba(stan, n, a, N) {
      const cel = a.cel, R = Z.ZASADY.prosba;
      if (!zywy(stan, n, cel) || !Z.wSojuszu(stan, n, cel)) return { ok: false, blad: 'O pomoc możesz prosić tylko sojusznika.' };
      const C = stan.narody[cel], ost = N.prosby[cel];
      if (ost && stan.runda - ost < R.tury) return { ok: false, blad: `${C.nazwa}: o pomoc można prosić raz na ${R.tury} tury (jeszcze ${R.tury - (stan.runda - ost)}).` };
      N.prosby[cel] = stan.runda;
      const kwota = zaokr(Math.min(R.max, C.skarb * R.czesc));
      if (C.gracz === 'czlowiek') {
        // drugi gracz sam decyduje – dostaje prośbę jako propozycję układu
        const w = propozycja(stan, n, cel, { typ: 'oferta', daje: [], chce: kwota > 0 ? [{ typ: 'pieniadze', ile: Math.max(1, Math.floor(kwota)) }] : [], umowa: false });
        return w.ok ? { ok: true, tekst: `Prośba o pomoc wysłana – ${C.nazwa} odpowie w swojej turze.` } : w;
      }
      const dal = [];
      if (kwota >= 1) { C.skarb = zaokr(C.skarb - kwota); N.skarb = zaokr(N.skarb + kwota); dal.push(Z.kasa(kwota)); }
      // surowiec, którego proszącemu brakuje najbardziej (liczone w turach zużycia), a sojusznik ma zapas
      const zuz = Z.zuzycie(stan, n).razem, zuzC = Z.zuzycie(stan, cel).razem;
      const sur = Object.keys(zuz).filter(x => zuz[x] > 0 && C.sur[x] - R.surowiec >= (zuzC[x] || 0) * 3).sort((x, y) => N.sur[x] / zuz[x] - N.sur[y] / zuz[y])[0];
      if (sur) { C.sur[sur] -= R.surowiec; dodajSurowiec(stan, n, sur, R.surowiec); dal.push(`${Z.SUROWCE[sur].nazwa} – ${Z.ilosc(sur, R.surowiec)}`); }
      // w czasie wojny sojusznik staje po stronie proszącego
      const nowe = [];
      for (const w of Z.wrogowie(stan, n)) if (w !== cel && !Z.wWojnie(stan, cel, w) && !Z.wSojuszu(stan, cel, w) && C.zyje && stan.narody[w].zyje) { wypowiedzWojne(stan, cel, w); nowe.push(stan.narody[w].nazwa); }
      Z.zmienRelacje(stan, n, cel, -5);
      const opis = dal.length || nowe.length ? [dal.length ? 'przekazuje ' + dal.join(' i ') : '', nowe.length ? 'wypowiada wojnę: ' + nowe.join(', ') : ''].filter(Boolean).join(', ') : 'nie ma czym pomóc';
      wpis(stan, `🆘 ${N.nazwa} prosi o pomoc sojusznika – ${C.nazwa} ${opis}.`, 'dyplomacja', [n, cel]);
      return { ok: true, udana: !!(dal.length || nowe.length), tekst: `${C.nazwa} ${opis}.` };
    },
    // ochrona prewencyjna: tarcza, która odeprze jeden dowolny atak
    ochrona(stan, n, a, N) {
      const R = Z.ZASADY.ochrona, mam = Z.tarcze(stan, n).length;
      if (mam >= R.max) return { ok: false, blad: `Możesz mieć naraz najwyżej ${R.max} tarcze ochronne.` };
      const koszt = Z.kosztOchrony(stan, n);
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt);
      N.tarcze.push(stan.runda + R.tury - 1);
      return { ok: true, tekst: `Ochrona prewencyjna wykupiona za ${Z.kasa(koszt)} – odeprze jeden atak, działa ${R.tury} tury (masz ${mam + 1}).` };
    },
    // operacja specjalna jednego z rodzajów wojsk
    specjalna(stan, n, a, N) {
      const S = Z.SPECJALNE[a.rodzaj], R = Z.ZASADY.specjalne;
      if (!S) return { ok: false, blad: 'Nie ma takiej operacji.' };
      if (S.szlak) return operacjaNaSzlaku(stan, n, a, N, S);
      const D = Z.DZIALY[S.rodzaj], cel = S.cel ? a.cel : null, C = cel ? stan.narody[cel] : null;
      if (S.cel && !zywy(stan, n, cel)) return { ok: false, blad: 'Wybierz państwo, którego dotyczy operacja.' };
      if (N.d[S.rodzaj] < S.min) return { ok: false, blad: `Za słabe: ${D.nazwa} – potrzeba ${Z.fmtDzial(S.rodzaj, S.min)}.` };
      if (N.spec.includes(S.rodzaj)) return { ok: false, blad: `${D.nazwa}: operacja specjalna była już w tej turze.` };
      const wojna = !!cel && Z.wWojnie(stan, n, cel);
      if (S.wojna && !wojna) return { ok: false, blad: 'Ta operacja jest możliwa tylko przeciw państwu, z którym trwa wojna.' };
      if (a.rodzaj === 'misja' && wojna) return { ok: false, blad: 'Nie wyślesz misji do państwa, z którym walczysz.' };
      if (a.rodzaj === 'konwoj' && !C.dostawy.length) return { ok: false, blad: 'Do tego państwa nic teraz nie płynie.' };
      if (a.rodzaj === 'most' && !N.dostawy.length) return { ok: false, blad: 'Nie masz żadnych dostaw w drodze.' };
      if (a.rodzaj === 'blokada' && Z.zd(stan, cel).bezBlokad) return { ok: false, blad: `${C.nazwa}: to państwo jest odporne na blokady.` };
      const k = Z.kosztSpecjalnej(stan, n, a.rodzaj), b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k); N.spec.push(S.rodzaj);
      const tarcza = !!cel && !!(S.wrogie || S.wojna) && odparty(stan, cel);   // ochrona prewencyjna celu
      const udana = los(stan) < Z.szansaSpecjalnej(stan, n, cel, a.rodzaj) && !tarcza;
      let skutek;
      if (!udana) {
        dodajUlamek(N, S.rodzaj, -R.strata);
        skutek = `${tarcza ? '🛡️ atak odparty – cel miał ochronę prewencyjną' : 'operacja nieudana'} – straty własne (${D.nazwa.toLowerCase()})`;
      } else if (a.rodzaj === 'rajd') {
        // łup: część skarbca i najcenniejszy zapas
        const kw = zaokr(Math.min(R.lupMax, C.skarb * R.lupSkarb));
        C.skarb = zaokr(C.skarb - kw); N.skarb = zaokr(N.skarb + kw);
        const sur = Object.keys(C.sur).sort((x, y) => C.sur[y] * Z.SUROWCE[y].cena - C.sur[x] * Z.SUROWCE[x].cena)[0], ile = Math.min(R.lupSurowca, Math.floor(C.sur[sur]));
        if (ile > 0) { C.sur[sur] -= ile; dodajSurowiec(stan, n, sur, ile); }
        skutek = `łup: ${Z.kasa(kw)}${ile > 0 ? ` i ${Z.SUROWCE[sur].nazwa} – ${Z.ilosc(sur, ile)}` : ''}`;
      } else if (a.rodzaj === 'misja') {
        dodajUlamek(C, 'stabilnosc', 0.5); Z.zmienRelacje(stan, n, cel, 15); dodajUlamek(N, 'dyplomacja', 0.2);
        skutek = 'poparcie w państwie gospodarza +2,5%, relacje +15, u ciebie +2 placówki dyplomatyczne';
      } else if (a.rodzaj === 'blokada') {
        stan.blokadyMorskie = stan.blokadyMorskie.filter(x => x.cel !== cel);
        stan.blokadyMorskie.push({ kto: n, cel, do: stan.runda + R.blokadaTury });
        skutek = `porty zablokowane na ${R.blokadaTury} tury – surowce masowe droższe o 50% (dopłata trafia do blokującego), dostawy o turę dłużej`;
      } else if (a.rodzaj === 'konwoj') {
        const wart = d => d.ile * Z.SUROWCE[d.s].cena;
        const i = C.dostawy.reduce((naj, d, j) => (wart(d) > wart(C.dostawy[naj]) ? j : naj), 0), d = C.dostawy.splice(i, 1)[0];
        N.dostawy.push({ s: d.s, ile: d.ile, za: 1 });
        skutek = `przejęto transport: ${Z.SUROWCE[d.s].nazwa} – ${Z.ilosc(d.s, d.ile)}`;
      } else if (a.rodzaj === 'desant') {
        const w = Z.wojna(stan, n, cel);
        w.postep = zaokr(w.postep + (w.a === n ? 1 : -1) * R.desant);
        skutek = `przyczółek zdobyty – front +${R.desant}`;
        if (w.postep >= 100) zdobycz(stan, w, w.a, w.b); else if (w.postep <= -100) zdobycz(stan, w, w.b, w.a);
      } else if (a.rodzaj === 'most') {
        const ile = N.dostawy.length;
        for (const d of N.dostawy) dodajSurowiec(stan, n, d.s, d.ile);
        N.dostawy = [];
        skutek = `dostawy na miejscu (${ile})`;
      } else if (a.rodzaj === 'zwiad') {
        N.wglad[cel] = stan.runda + R.zwiadTury - 1;
        skutek = `przez ${R.zwiadTury} tury widzisz zadania i zapasy: ${C.nazwa}`;
      } else if (a.rodzaj === 'bombowce') {
        const co = zniszczBudynek(stan, cel);
        dodajUlamek(C, 'gospodarka', -0.5); dodajUlamek(C, 'stabilnosc', -0.5);
        skutek = `${co ? 'zniszczono: ' + co + ', ' : ''}PKB −5 mld $, poparcie −2,5%`;
      }
      if (udana) { N.licz.spec++; N.licz['s_' + a.rodzaj]++; if (S.wrogie >= 20 || S.wojna) N.licz.bojowe++; }
      // zwiad jest cichy, gdy się uda; pozostałe operacje przeciw innemu państwu są jawne i (wrogie) psują relacje
      const jawna = !!cel && !(a.rodzaj === 'zwiad' && udana);
      if (jawna && S.wrogie && !wojna) Z.zmienRelacje(stan, n, cel, -S.wrogie);
      if (jawna) wpis(stan, `${S.ikona} ${N.nazwa} → ${C.nazwa}: ${S.nazwa.toLowerCase()} – ${skutek}.`, S.wrogie || S.wojna ? 'wojna' : 'dyplomacja', [n, cel]);
      return { ok: true, udana, tekst: `${S.nazwa}: ${skutek}.` };
    },
    buduj(stan, n, a, N) {
      const B = Z.BUDYNKI[a.budynek];
      if (!B) return { ok: false, blad: 'Nie ma takiego budynku.' };
      if (B.wybor && !Z.SUROWCE[a.s]) return { ok: false, blad: 'Wybierz surowiec dla kopalni.' };
      if (B.wybor && Z.zloze(stan, n, a.s) === 0) return { ok: false, blad: `${N.nazwa}: brak złóż (${Z.SUROWCE[a.s].nazwa}) – tej kopalni nie da się tu zbudować. Kup surowiec w kontraktach albo zdobądź terytorium ze złożem.` };
      if (B.max && Z.liczbaBudynkow(stan, n, a.budynek, true) >= B.max) return { ok: false, blad: `Najwyżej ${B.max} (${B.nazwa}).` };
      if (a.tryb === 'kupno' && !B.kupno) return { ok: false, blad: `${B.nazwa}: tego nie da się odkupić – budowa trwa tylko 1 turę.` };
      const k = Z.kosztBudowy(stan, n, a.budynek, a.tryb === 'kupno' ? 'kupno' : 'budowa'), b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k);
      N.budowy.push({ typ: a.budynek, s: B.wybor ? a.s : null, za: k.tury });
      return { ok: true, tekst: `${B.nazwa}: ${a.tryb === 'kupno' ? 'odkupiono od inwestorów' : 'rozpoczęto budowę'} – gotowe za ${k.tury} ${k.tury === 1 ? 'turę' : 'tury'}.` };
    },
    operacja(stan, n, a, N) {
      const O = Z.OPERACJE[a.rodzaj], cel = a.cel;
      if (!O || !zywy(stan, n, cel)) return { ok: false, blad: 'Nieprawidłowa operacja.' };
      if (N.ops.length >= Z.ZASADY.operacjiMax) return { ok: false, blad: `Najwyżej ${Z.ZASADY.operacjiMax} operacji w jednej turze.` };
      const C = stan.narody[cel];
      if (a.rodzaj === 'kradziez' && C.d.technologia <= N.d.technologia) return { ok: false, blad: 'Cel nie ma wyższej technologii.' };
      if (O.dzial && poziomy(C)[O.dzial] <= minPoziom(O.dzial) + 1e-9) return { ok: false, blad: `${C.nazwa}: ${Z.DZIALY[O.dzial].nazwa.toLowerCase()} są już na minimum (${Z.fmtDzial(O.dzial, minPoziom(O.dzial))}) – dywersja nic nie da.` };
      const koszt = Z.kosztOperacji(stan, n, a.rodzaj);
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt); N.ops.push(cel);
      const tarcza = odparty(stan, cel);   // ochrona prewencyjna: operacja nieudana, sprawca znany
      const udana = los(stan) < Z.szansaOperacji(stan, n, cel) && !tarcza;
      const wykryty = tarcza || Z.zd(stan, cel).wykrywa || los(stan) < (udana ? ogr(0.1 + 0.06 * (C.d.wywiadW - N.d.wywiadZ), 0, 0.6) : ogr(0.5 + 0.05 * C.d.wywiadW, 0, 0.9));
      let skutek = '';
      if (udana) {
        const R = Z.ZASADY; N.licz.ops++;
        if (a.rodzaj === 'terror') { C.d.stabilnosc = Math.max(R.minStabilnosc, C.d.stabilnosc - 2); skutek = 'zamach – poparcie społeczne −10%'; }
        else if (O.dzial) {
          // dywersja: cały krok danego rodzaju wojsk (albo tyle, ile zostało do minimum)
          const J = Z.DZIALY[O.dzial].jedn, przed = poziomy(C)[O.dzial];
          dodajUlamek(C, O.dzial, -1);
          const ubylo = Math.round((przed - poziomy(C)[O.dzial]) * J.krok);
          skutek = `${O.nazwa.toLowerCase()} – ubyło ${ubylo}${J.po}`;
        } else if (a.rodzaj === 'korupcja') {
          if (Z.zd(stan, cel).bezKorupcji) skutek = 'próba przekupienia urzędników – bez skutku';
          else { C.d.korupcja = Math.min(R.maxPoziom, C.d.korupcja + 1); skutek = 'afera korupcyjna – korupcja +6%'; }
        }
        else if (a.rodzaj === 'wplywy') { C.d.wplywy = Math.min(R.maxPoziom, C.d.wplywy + 1); skutek = 'obca agentura – wpływy obcych mocarstw +4%'; }
        else if (a.rodzaj === 'kradziez') { N.d.technologia = Math.min(R.maxPoziom, N.d.technologia + 1); skutek = 'wykradziono technologie'; }
        else if (a.rodzaj === 'sabotaz') {
          const co = zniszczBudynek(stan, cel);
          if (co) skutek = `sabotaż – zniszczono: ${co}`;
          else if (C.d.gospodarka > -2) { dodajUlamek(C, 'gospodarka', -1); skutek = 'sabotaż – PKB −10 mld $'; }
          else skutek = 'sabotaż bez większych strat';
        }
        wpis(stan, `${C.nazwa}: ${skutek}. Sprawca: ${wykryty ? N.nazwa : 'nieznany'}.`, 'tajne', [cel], wykryty ? null : cel);
      } else if (tarcza) {
        wpis(stan, `🛡️ ${C.nazwa}: ochrona prewencyjna udaremnia operację (${O.nazwa.toLowerCase()}) – sprawca: ${N.nazwa}.`, 'tajne', [n, cel]);
      } else if (wykryty) {
        wpis(stan, `${C.nazwa} udaremnia operację (${O.nazwa.toLowerCase()}) i wskazuje sprawcę: ${N.nazwa}.`, 'tajne', [n, cel]);
      } else {
        wpis(stan, `${C.nazwa}: służby udaremniły obcą operację. Sprawca nieznany.`, 'tajne', [cel], cel);
      }
      if (wykryty) {
        Z.zmienRelacje(stan, n, cel, -40);
        for (const s of Z.sojusznicy(stan, cel)) if (s !== n) Z.zmienRelacje(stan, n, s, -15);
      }
      return { ok: true, udana, wykryty, tekst: `${O.nazwa}: ${tarcza ? 'cel miał ochronę prewencyjną – operacja udaremniona' : udana ? 'operacja udana' : 'operacja nieudana'}${wykryty ? ' – i wykryto, kto za nią stoi!' : ', sprawca pozostał nieznany.'}` };
    },
    // --- dyplomacja ---
    wojna(stan, n, a) {
      if (!zywy(stan, n, a.cel)) return { ok: false, blad: 'Nieprawidłowy cel.' };
      if (Z.wWojnie(stan, n, a.cel)) return { ok: false, blad: 'Już trwa wojna.' };
      const pat = Z.patron(stan, n);
      if (pat && pat !== a.cel) return { ok: false, blad: `Państwo satelickie nie wypowiada wojen. Najpierw wyzwól się spod zależności (wojna z patronem: ${stan.narody[pat].nazwa}).` };
      const zlamany = !!Z.pakt(stan, n, a.cel);
      if (zlamany) zlamPakt(stan, n, a.cel);
      wypowiedzWojne(stan, n, a.cel);
      return { ok: true, tekst: `Wypowiedziano wojnę: ${stan.narody[a.cel].nazwa}.${zlamany ? ` Złamałeś pakt o nieagresji: poparcie −${Z.ZASADY.pakt.stabilnosc * 5}%, relacje z mocarstwami −${Z.ZASADY.pakt.opinia}.` : ''}` };
    },
    sojusz(stan, n, a) { return propozycja(stan, n, a.cel, { typ: 'sojusz' }); },
    pakt(stan, n, a) { return propozycja(stan, n, a.cel, { typ: 'pakt' }); },   // pakt o nieagresji
    // pokój; warunek 'satelita' = cel zostaje twoim państwem satelickim, 'poddanie' = ty zostajesz jego satelitą
    pokoj(stan, n, a) {
      if (a.warunek && a.warunek !== 'satelita' && a.warunek !== 'poddanie') return { ok: false, blad: 'Nieznany warunek pokoju.' };
      return propozycja(stan, n, a.cel, a.warunek ? { typ: 'pokoj', satelita: a.warunek === 'satelita' ? a.cel : n } : { typ: 'pokoj' });
    },
    // patron zwalnia państwo satelickie z zależności
    uwolnij(stan, n, a, N) {
      if (!zywy(stan, n, a.cel) || Z.patron(stan, a.cel) !== n) return { ok: false, blad: 'To nie jest twoje państwo satelickie.' };
      stan.satelity = stan.satelity.filter(x => !(x.s === a.cel && x.p === n));
      Z.zmienRelacje(stan, n, a.cel, 40);
      wpis(stan, `🕊 ${N.nazwa} zwalnia z zależności: ${stan.narody[a.cel].nazwa}.`, 'wazne', [n, a.cel]);
      return { ok: true, tekst: `${stan.narody[a.cel].nazwa}: koniec zależności. Relacje +40.` };
    },
    // patron prosi państwo satelickie o kontyngent wojsk (na kilka tur)
    kontyngent(stan, n, a, N) {
      const cel = a.cel, R = Z.ZASADY.kontyngent;
      if (!zywy(stan, n, cel) || Z.patron(stan, cel) !== n) return { ok: false, blad: 'O kontyngent możesz prosić tylko swoje państwo satelickie.' };
      const C = stan.narody[cel], jest = Z.kontyngent(stan, cel);
      if (jest) return { ok: false, blad: `${C.nazwa}: kontyngent już u ciebie służy (jeszcze ${Math.max(1, jest.do - stan.runda)} tur).` };
      const dal = Z.mozliwyKontyngent(stan, cel);
      if (!Object.keys(dal).length) return { ok: false, blad: `${C.nazwa} nie ma już wojsk, które można wysłać.` };
      const wzial = {};
      for (const [r, x] of Object.entries(dal)) {
        const przed = poziomy(N)[r];
        dodajUlamek(C, r, -x); dodajUlamek(N, r, x);
        wzial[r] = Math.round((poziomy(N)[r] - przed) * 1000) / 1000;
      }
      stan.kontyngenty.push({ od: cel, dla: n, do: stan.runda + R.tury, dal, wzial });
      Z.zmienRelacje(stan, n, cel, -R.relacje);
      const opis = Z.opisKontyngentu(dal);
      wpis(stan, `🪖 ${C.nazwa} wysyła kontyngent do państwa: ${N.nazwa} (${opis}) na ${R.tury} tur.`, 'wazne', [n, cel]);
      return { ok: true, tekst: `${C.nazwa} wysyła kontyngent: ${opis}. Wojska wrócą za ${R.tury} tur. Relacje −${R.relacje}.` };
    },
    // żądanie koncesji pod groźbą ataku
    ultimatum(stan, n, a, N) {
      const R = Z.ZASADY.koncesje, cel = a.cel, K = Z.KONCESJE[a.rodzaj];
      if (!K) return { ok: false, blad: 'Nie ma takiej koncesji.' };
      if (!zywy(stan, n, cel)) return { ok: false, blad: 'Nieprawidłowy cel.' };
      const C = stan.narody[cel];
      if (Z.wWojnie(stan, n, cel)) return { ok: false, blad: 'Trwa wojna – żądania stawia się przy pokoju.' };
      if (Z.patron(stan, n) === cel) return { ok: false, blad: 'Nie postawisz ultimatum swojemu patronowi.' };
      if (Z.pakt(stan, n, cel)) return { ok: false, blad: 'Macie pakt o nieagresji – nie możesz grozić atakiem.' };
      if (Z.wSojuszu(stan, n, cel) && Z.patron(stan, cel) !== n) return { ok: false, blad: 'To twój sojusznik.' };
      if (N.ult === stan.runda) return { ok: false, blad: 'Możesz postawić jedno ultimatum na turę.' };
      if (N.ultimata[cel] && stan.runda - N.ultimata[cel] < R.przerwa) return { ok: false, blad: `${C.nazwa}: następne ultimatum dopiero za ${R.przerwa - (stan.runda - N.ultimata[cel])} tur.` };
      if (stan.koncesje.some(x => x.od === cel && x.dla === n && x.typ === a.rodzaj)) return { ok: false, blad: 'Ta koncesja już obowiązuje.' };
      if (stan.propozycje.some(x => x.od === n && x.do === cel && x.typ === 'ultimatum')) return { ok: false, blad: 'Poprzednie ultimatum czeka jeszcze na odpowiedź.' };
      const prz = Z.przewaga(stan, n, cel);
      if (prz < R.przewaga) return { ok: false, blad: `Groźba niewiarygodna: twoja siła to ${Z.liczba(prz, 1)}× jego obrony (z sojusznikami), a potrzeba co najmniej ${Z.liczba(R.przewaga, 1)}×.` };
      N.ult = stan.runda; N.ultimata[cel] = stan.runda;
      Z.zmienRelacje(stan, n, cel, -R.relacje);
      for (const x in stan.narody) if (x !== n && x !== cel && stan.narody[x].zyje && Z.relacja(stan, x, cel) > 20) Z.zmienRelacje(stan, x, n, -R.opinia);
      return propozycja(stan, n, cel, { typ: 'ultimatum', rodzaj: a.rodzaj });
    },
    // finansowanie opozycji: opłata co turę, poparcie w państwie celu spada; zakończenie: opozycjaStop
    opozycja(stan, n, a, N) {
      const R = Z.ZASADY.opozycja, cel = a.cel;
      if (!zywy(stan, n, cel)) return { ok: false, blad: 'Nieprawidłowy cel.' };
      const C = stan.narody[cel];
      if (stan.opozycja.some(o => o.od === n && o.cel === cel)) return { ok: false, blad: 'Już finansujesz opozycję w tym państwie.' };
      if (Z.opozycjaNarodu(stan, n).length >= R.max) return { ok: false, blad: `Możesz finansować opozycję najwyżej w ${R.max} państwach naraz.` };
      const koszt = Z.kosztOpozycji(stan, n);
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy (pierwsza rata: ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt);
      if (odparty(stan, cel)) {   // ochrona prewencyjna: siatka wpada od razu
        Z.zmienRelacje(stan, n, cel, -R.relacje);
        wpis(stan, `🛡️ ${C.nazwa} rozbija siatkę finansującą opozycję – pieniądze płynęły z państwa: ${N.nazwa}.`, 'tajne', [n, cel]);
        return { ok: true, udana: false, wykryty: true, tekst: `${C.nazwa} było chronione – siatka wpadła, pieniądze przepadły, relacje −${R.relacje}.` };
      }
      stan.opozycja.push({ od: n, cel, r: stan.runda });
      return { ok: true, udana: true, tekst: `Opozycja w państwie ${C.nazwa} dostaje pieniądze: co turę ${Z.kasa(koszt)}, poparcie rządu spada.` };
    },
    opozycjaStop(stan, n, a) {
      const i = stan.opozycja.findIndex(o => o.od === n && o.cel === a.cel);
      if (i < 0) return { ok: false, blad: 'Nie finansujesz tam opozycji.' };
      stan.opozycja.splice(i, 1);
      return { ok: true, tekst: 'Finansowanie opozycji wstrzymane.' };
    },
    umowa(stan, n, a) { return propozycja(stan, n, a.cel, { typ: 'umowa' }); },
    oferta(stan, n, a) { return propozycja(stan, n, a.cel, { typ: 'oferta', daje: a.daje || [], chce: a.chce || [], umowa: !!a.umowa, sojusz: !!a.sojusz }); },
    zerwij(stan, n, a, N) {
      if (!Z.wSojuszu(stan, n, a.cel)) return { ok: false, blad: 'Nie jesteście w sojuszu.' };
      if (Z.zalezne(stan, n, a.cel)) return { ok: false, blad: 'To zależność, nie sojusz: patron może państwo satelickie uwolnić, a satelita – zbuntować się (wojna).' };
      opuscSojusze(stan, n, a.cel);
      Z.zmienRelacje(stan, n, a.cel, -30);
      wpis(stan, `${N.nazwa} zrywa sojusz z: ${stan.narody[a.cel].nazwa}.`, 'dyplomacja', [n, a.cel]);
      return { ok: true, tekst: 'Sojusz zerwany.' };
    },
    zerwijUmowe(stan, n, a, N) {
      if (!Z.maUmowe(stan, n, a.cel)) return { ok: false, blad: 'Nie macie umowy handlowej.' };
      usunUmowe(stan, n, a.cel);
      Z.zmienRelacje(stan, n, a.cel, -15);
      wpis(stan, `${N.nazwa} zrywa umowę handlową z: ${stan.narody[a.cel].nazwa}.`, 'dyplomacja', [n, a.cel]);
      return { ok: true, tekst: 'Umowa handlowa zerwana.' };
    },
    // pomoc: pieniądze albo surowiec
    dar(stan, n, a, N) {
      if (!zywy(stan, n, a.cel)) return { ok: false, blad: 'Nie można wysłać pomocy.' };
      const C = stan.narody[a.cel];
      let wartosc, co;
      if (a.s) {
        const ile = Z.SUROWCE[a.s] ? Math.min(calk(a.ile), N.sur[a.s]) : 0;
        if (ile <= 0) return { ok: false, blad: 'Nie masz tego surowca.' };
        N.sur[a.s] -= ile; dodajSurowiec(stan, a.cel, a.s, ile);
        wartosc = ile * Z.SUROWCE[a.s].cena; co = `${Z.SUROWCE[a.s].nazwa}: ${Z.ilosc(a.s, ile)}`;
      } else {
        const kwota = Math.min(kwotaOk(a.kwota), N.skarb);
        if (!(kwota > 0)) return { ok: false, blad: 'Skarbiec jest pusty.' };
        N.skarb = zaokr(N.skarb - kwota); C.skarb = zaokr(C.skarb + kwota);
        wartosc = kwota; co = Z.kasa(kwota);
      }
      N.licz.pomoc = zaokr(N.licz.pomoc + wartosc);
      wpis(stan, `${N.nazwa} przekazuje pomoc (${co}) dla: ${C.nazwa}.`, 'dyplomacja', [n, a.cel]);
      // relacje poprawia tylko pierwsza pomoc dla danego państwa w turze (żeby nie dało się ich „nabić” drobnymi przelewami)
      if (N.dary.includes(a.cel)) return { ok: true, tekst: 'Pomoc wysłana.' };
      N.dary.push(a.cel);
      const wzgl = wartosc / Math.max(10, Z.podatki(stan, a.cel).brutto);
      Z.zmienRelacje(stan, n, a.cel, Math.min(25, (4 + wzgl * 12) * (1 + 0.1 * N.d.dyplomacja)));
      return { ok: true, tekst: 'Pomoc wysłana, relacje lepsze.' };
    },
    blokuj(stan, n, a, N) {
      if (Z.kontroler(stan, a.c) !== n) return { ok: false, blad: 'Nie kontrolujesz tej cieśniny.' };
      if (!zywy(stan, n, a.cel)) return { ok: false, blad: 'Nieprawidłowy cel blokady.' };
      if (stan.blokady.some(b => b.c === a.c && b.cel === a.cel)) return { ok: false, blad: 'Ta blokada już trwa.' };
      zalozBlokade(stan, n, a.c, a.cel, null);
      return { ok: true, tekst: `${Z.CIESNINY[a.c].nazwa}: blokada dla ${stan.narody[a.cel].nazwa}.` };
    },
    odblokuj(stan, n, a, N) {
      const b = stan.blokady.find(b => b.c === a.c && b.cel === a.cel && b.kto === n);
      if (!b) return { ok: false, blad: 'Nie ma takiej blokady.' };
      if (b.do && b.do > stan.runda) return { ok: false, blad: `Blokada wynika z zawartej umowy – obowiązuje jeszcze ${b.do - stan.runda} tur.` };
      stan.blokady.splice(stan.blokady.indexOf(b), 1);
      Z.zmienRelacje(stan, n, a.cel, 10);
      wpis(stan, `${N.nazwa} znosi blokadę (${Z.CIESNINY[a.c].nazwa}) wobec: ${stan.narody[a.cel].nazwa}.`, 'dyplomacja', [n, a.cel]);
      return { ok: true, tekst: 'Blokada zniesiona.' };
    },
    odpowiedz(stan, n, a) {
      const i = stan.propozycje.findIndex(p => p.id === a.id && p.do === n);
      if (i < 0) return { ok: false, blad: 'Brak takiej propozycji.' };
      const p = stan.propozycje.splice(i, 1)[0];
      const w = rozstrzygnij(stan, p, a.zgoda);
      return w && w.blad ? { ok: false, blad: w.blad } : { ok: true, tekst: a.zgoda ? 'Przyjęto.' : 'Odrzucono.' };
    },
    // wymiana małego zadania na inne – za pieniądze, każda kolejna wymiana drożej
    wymienZadanie(stan, n, a, N) {
      const Zd = N.zad, z = Zd && Zd.male[a.i];
      if (!z) return { ok: false, blad: 'Nie ma takiego zadania.' };
      const koszt = Z.kosztWymiany(stan, n);
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(koszt)}).` };
      const nowe = noweZadanie(stan, n, 'male', Zd.male.filter(Boolean).map(x => x.t), !!Z.ZADANIA.male[z.t].woj);   // inny typ niż wszystkie obecne; wojskowe wymienia się na wojskowe
      if (!nowe) return { ok: false, blad: 'Nie ma teraz innego zadania do wylosowania.' };
      N.skarb = zaokr(N.skarb - koszt); Zd.wymiany++; Zd.male[a.i] = nowe;
      return { ok: true, tekst: `Nowe zadanie: ${Z.zadanieInfo(stan, n, nowe).opis} (+${nowe.pkt} pkt). Wymiana kosztowała ${Z.kasa(koszt)}.` };
    },
    koniecTury(stan, n, a, N) {
      while (N.czeka.length) postawSam(stan, n, N.czeka.shift());
      nastepny(stan);
      return { ok: true };
    }
  };

  // ---- Dyplomacja: propozycje i ich skutki ----------------------------------------
  const NAZWY_PROP = { sojusz: 'sojuszu', pokoj: 'pokoju', umowa: 'umowy handlowej', oferta: 'układu', ultimatum: 'ultimatum', pakt: 'paktu o nieagresji' };

  // Opis oferty słowami (dla okien i dziennika)
  Z.opisPozycji = function (stan, x) {
    if (x.typ === 'pieniadze') return Z.kasa(x.ile);
    if (x.typ === 'surowiec') return `${Z.SUROWCE[x.s].nazwa} ${Z.ilosc(x.s, x.ile)}`;
    if (x.typ === 'przywilej') return `📜 przywileje handlowe (${Math.round(Z.ZASADY.przywilejProcent * 100)}% podatków przez ${Z.ZASADY.przywilejTury} tur)`;
    if (x.typ === 'blokada') return `⛔ blokada: ${Z.CIESNINY[x.c].nazwa} wobec ${stan.narody[x.cel].nazwa} (${Z.ZASADY.blokadaTury} tur)`;
    return '?';
  };
  function sprawdzPozycje(stan, dawca, odbiorca, lista) {
    const D = stan.narody[dawca];
    for (const x of lista) {
      if (x.typ === 'pieniadze') { if (!(x.ile > 0) || !Number.isFinite(x.ile)) return 'Nieprawidłowa kwota.'; if (D.skarb < x.ile) return `${D.nazwa}: za mało pieniędzy.`; }
      else if (x.typ === 'surowiec') { if (!Z.SUROWCE[x.s] || !(x.ile > 0) || !Number.isInteger(x.ile)) return 'Nieprawidłowa ilość surowca.'; if (D.sur[x.s] < x.ile) return `${D.nazwa}: za mało surowca (${Z.SUROWCE[x.s].nazwa}).`; }
      else if (x.typ === 'przywilej') { if (stan.przywileje.some(p => p.od === dawca && p.dla === odbiorca)) return 'Takie przywileje już obowiązują.'; }
      else if (x.typ === 'blokada') {
        if (!Z.CIESNINY[x.c] || Z.kontroler(stan, x.c) !== dawca) return `${D.nazwa} nie kontroluje tej cieśniny.`;
        if (!zywy(stan, dawca, x.cel)) return 'Nieprawidłowy cel blokady.';
        if (stan.blokady.some(b => b.c === x.c && b.cel === x.cel)) return 'Ta blokada już trwa.';
      } else return 'Nieznany składnik układu.';
    }
    return null;
  }
  Z.sprawdzOferte = function (stan, p) {
    if (!p.daje.length && !p.chce.length && !p.umowa && !p.sojusz) return 'Układ jest pusty.';
    if (p.sojusz && Z.wSojuszu(stan, p.od, p.do)) return 'Już jesteście w sojuszu.';
    if (p.umowa) {
      if (Z.maUmowe(stan, p.od, p.do)) return 'Umowa handlowa już obowiązuje.';
      if (Z.wolneUmowy(stan, p.od) <= 0) return `${stan.narody[p.od].nazwa}: brak miejsca na kolejną umowę handlową.`;
      if (Z.wolneUmowy(stan, p.do) <= 0) return `${stan.narody[p.do].nazwa}: brak miejsca na kolejną umowę handlową.`;
    }
    return sprawdzPozycje(stan, p.od, p.do, p.daje) || sprawdzPozycje(stan, p.do, p.od, p.chce);
  };
  function przekaz(stan, dawca, odbiorca, lista) {
    const D = stan.narody[dawca], O = stan.narody[odbiorca], R = Z.ZASADY;
    for (const x of lista) {
      if (x.typ === 'pieniadze') { D.skarb = zaokr(D.skarb - x.ile); O.skarb = zaokr(O.skarb + x.ile); }
      else if (x.typ === 'surowiec') { D.sur[x.s] -= x.ile; dodajSurowiec(stan, odbiorca, x.s, x.ile); }
      else if (x.typ === 'przywilej') stan.przywileje.push({ od: dawca, dla: odbiorca, do: stan.runda + R.przywilejTury });
      else if (x.typ === 'blokada') zalozBlokade(stan, dawca, x.c, x.cel, stan.runda + R.blokadaTury);
    }
  }
  function zalozBlokade(stan, kto, c, cel, doRundy) {
    stan.blokady.push({ c, kto, cel, do: doRundy });
    Z.zmienRelacje(stan, kto, cel, -30);
    wpis(stan, `⛔ ${stan.narody[kto].nazwa} zamyka ${Z.CIESNINY[c].nazwa} dla: ${stan.narody[cel].nazwa}.`, 'wazne', [kto, cel]);
  }
  function usunUmowe(stan, a, b) {
    stan.umowy = stan.umowy.filter(u => !((u.a === a && u.b === b) || (u.a === b && u.b === a)));
  }
  function opuscSojusze(stan, a, b) {
    for (const g of stan.sojusze) if (g.czlonkowie.includes(a) && g.czlonkowie.includes(b)) g.czlonkowie = g.czlonkowie.filter(c => c !== a);
    stan.sojusze = stan.sojusze.filter(g => g.czlonkowie.length > 1);
  }

  function propozycja(stan, n, cel, dane) {
    const C = stan.narody[cel], typ = dane.typ;
    if (!zywy(stan, n, cel)) return { ok: false, blad: 'Nieprawidłowy cel.' };
    if (typ === 'sojusz' && (Z.wSojuszu(stan, n, cel) || Z.wWojnie(stan, n, cel))) return { ok: false, blad: 'Sojusz niemożliwy.' };
    if (typ === 'sojusz' || dane.sojusz) {
      const b = zakazSojuszu(stan, n, cel);
      if (b) return { ok: false, blad: b };
    }
    if (typ === 'pokoj' && !Z.wWojnie(stan, n, cel)) return { ok: false, blad: 'Nie ma wojny.' };
    if (typ === 'pakt' && Z.pakt(stan, n, cel)) return { ok: false, blad: `Pakt o nieagresji już obowiązuje (jeszcze ${Z.pakt(stan, n, cel).do - stan.runda} tur).` };
    if (typ === 'pakt' && Z.wSojuszu(stan, n, cel)) return { ok: false, blad: 'Sojusznikom i państwom zależnym pakt nie jest potrzebny.' };
    if (typ !== 'pokoj' && typ !== 'sojusz' && Z.wWojnie(stan, n, cel)) return { ok: false, blad: 'Trwa wojna – najpierw pokój.' };
    const p = Object.assign({ id: stan.nastepneId++, od: n, do: cel, r: stan.runda }, dane);
    if (typ === 'umowa') { p.typ = 'oferta'; p.daje = []; p.chce = []; p.umowa = true; p.prosta = true; }
    if (p.typ === 'oferta') { const b = Z.sprawdzOferte(stan, p); if (b) return { ok: false, blad: b }; }
    if (stan.propozycje.some(x => x.od === n && x.do === cel && x.typ === p.typ)) return { ok: false, blad: 'Poprzednia propozycja czeka jeszcze na odpowiedź.' };
    if (C.gracz === 'ai') {
      const odp = global.MocarstwaAI ? global.MocarstwaAI.ocenPropozycje(stan, p) : false;
      const zgoda = odp === true || (odp && odp.zgoda);
      const w = rozstrzygnij(stan, p, zgoda);
      if (w && w.blad) return { ok: false, blad: w.blad };
      const co = p.prosta ? 'umowy handlowej' : NAZWY_PROP[p.typ];
      if (typ === 'ultimatum') return { ok: true, zgoda, udana: zgoda, tekst: zgoda ? `${C.nazwa} ustępuje: ${Z.KONCESJE[p.rodzaj].nazwa.toLowerCase()}.`
        : `${C.nazwa} odrzuca ultimatum. Masz powód do wojny: przez ${Z.ZASADY.koncesje.casus} tury jej wypowiedzenie nie obniży poparcia.` };
      const dopisek = typ === 'pokoj' && p.satelita && zgoda ? ` – ${stan.narody[p.satelita].nazwa} zostaje państwem satelickim (patron: ${stan.narody[p.satelita === n ? cel : n].nazwa})` : '';
      return { ok: true, zgoda, tekst: `${C.nazwa} ${zgoda ? 'przyjmuje' : 'odrzuca'} propozycję ${co}${dopisek}${!zgoda && odp && odp.powod ? ' – ' + odp.powod : ''}.` };
    }
    stan.propozycje.push(p);
    return { ok: true, tekst: `Propozycja wysłana do: ${C.nazwa} (odpowie w swojej turze).` };
  }

  function rozstrzygnij(stan, p, zgoda) {
    const A = stan.narody[p.od], B = stan.narody[p.do];
    if (!A.zyje || !B.zyje) return null;
    if (p.typ === 'ultimatum') {
      const K = Z.KONCESJE[p.rodzaj], R = Z.ZASADY.koncesje;
      if (Z.wWojnie(stan, p.od, p.do)) return null;
      if (zgoda) { nadajKoncesje(stan, p.od, p.do, p.rodzaj); return null; }
      Z.zmienRelacje(stan, p.od, p.do, -R.odmowa);
      A.casus[p.do] = stan.runda + R.casus;        // powód do wojny
      dodajUlamek(B, 'stabilnosc', R.poparcie);     // naród staje za rządem
      if (wazne(stan, p.od, p.do)) wpis(stan, `✊ ${B.nazwa} odrzuca ultimatum (${K.nazwa.toLowerCase()}) – żądał: ${A.nazwa}.`, 'wazne', [p.od, p.do]);
      return null;
    }
    const co = p.prosta ? 'umowy handlowej' : NAZWY_PROP[p.typ];
    // zwykłe umowy handlowe między państwami komputera nie zaśmiecają dziennika
    const cicho = p.prosta && A.gracz === 'ai' && B.gracz === 'ai';
    if (!zgoda) {
      Z.zmienRelacje(stan, p.od, p.do, -3);
      if (!cicho) wpis(stan, `${B.nazwa} odrzuca propozycję ${co} od: ${A.nazwa}.`, 'dyplomacja', [p.od, p.do]);
      return null;
    }
    if (p.typ === 'pakt') {
      const R = Z.ZASADY.pakt;
      if (Z.wWojnie(stan, p.od, p.do) || Z.pakt(stan, p.od, p.do)) return { blad: 'Pakt nie jest już możliwy.' };
      stan.pakty = (stan.pakty || []).filter(x => !((x.a === p.od && x.b === p.do) || (x.a === p.do && x.b === p.od)));
      stan.pakty.push({ a: p.od, b: p.do, od: stan.runda, do: stan.runda + R.tury });
      Z.zmienRelacje(stan, p.od, p.do, R.start);
      if (wazne(stan, p.od, p.do)) wpis(stan, `🕊 Pakt o nieagresji: ${A.nazwa} i ${B.nazwa} (na ${R.tury} tur).`, 'dyplomacja', [p.od, p.do]);
    } else if (p.typ === 'sojusz') {
      if (Z.wWojnie(stan, p.od, p.do) || Z.wSojuszu(stan, p.od, p.do) || zakazSojuszu(stan, p.od, p.do)) return { blad: 'Sojusz nie jest już możliwy.' };
      stan.sojusze.push({ nazwa: `${A.nazwa} – ${B.nazwa}`, czlonkowie: [p.od, p.do], od: stan.runda });
      Z.zmienRelacje(stan, p.od, p.do, 30);
      wpis(stan, `🤝 Sojusz: ${A.nazwa} i ${B.nazwa}.`, 'wazne', [p.od, p.do]);
    } else if (p.typ === 'pokoj') {
      stan.wojny = stan.wojny.filter(w => !((w.a === p.od && w.b === p.do) || (w.a === p.do && w.b === p.od)));
      stan.relacje[klucz(p.od, p.do)] = -60;
      if (p.satelita === p.od || p.satelita === p.do) {
        const pat = p.satelita === p.od ? p.do : p.od;
        ustanowSatelite(stan, p.satelita, pat);
        wpis(stan, `🕊 Pokój: ${A.nazwa} i ${B.nazwa} – ${stan.narody[p.satelita].nazwa} zostaje państwem satelickim (patron: ${stan.narody[pat].nazwa}); granice zostają jak na froncie.`, 'wazne', [p.od, p.do]);
      } else wpis(stan, `🕊 Pokój: ${A.nazwa} i ${B.nazwa} (granice zostają jak na froncie).`, 'wazne', [p.od, p.do]);
    } else if (p.typ === 'oferta') {
      const b = Z.wWojnie(stan, p.od, p.do) ? 'Trwa wojna.' : (p.sojusz && zakazSojuszu(stan, p.od, p.do)) || Z.sprawdzOferte(stan, p);
      if (b) { wpis(stan, `Układ ${A.nazwa} – ${B.nazwa} nie doszedł do skutku (${b})`, 'dyplomacja', [p.od, p.do]); return { blad: b }; }
      przekaz(stan, p.od, p.do, p.daje);
      przekaz(stan, p.do, p.od, p.chce);
      if (p.umowa) stan.umowy.push({ a: p.od, b: p.do, od: stan.runda });
      if (p.sojusz && !Z.wSojuszu(stan, p.od, p.do)) { stan.sojusze.push({ nazwa: `${A.nazwa} – ${B.nazwa}`, czlonkowie: [p.od, p.do], od: stan.runda }); Z.zmienRelacje(stan, p.od, p.do, 30); }
      Z.zmienRelacje(stan, p.od, p.do, 10 + A.d.dyplomacja);
      const czesci = [];
      if (p.sojusz) czesci.push('🤝 sojusz');
      if (p.umowa) czesci.push('umowa handlowa');
      if (p.daje.length) czesci.push(`${A.nazwa} → ${B.nazwa}: ${p.daje.map(x => Z.opisPozycji(stan, x)).join(', ')}`);
      if (p.chce.length) czesci.push(`${B.nazwa} → ${A.nazwa}: ${p.chce.map(x => Z.opisPozycji(stan, x)).join(', ')}`);
      if (!cicho) wpis(stan, `📜 Układ: ${A.nazwa} i ${B.nazwa} – ${czesci.join('; ')}.`, p.prosta ? 'dyplomacja' : 'wazne', [p.od, p.do]);
    }
    return null;
  }

  // czy sprawa dotyczy gracza albo mocarstwa (drobne państwa między sobą nie zaśmiecają dziennika)
  const wazne = (stan, ...kto) => kto.some(x => stan.narody[x].gracz === 'czlowiek' || (Z.scen(stan).grywalne || []).includes(x));
  // kto nie może zawierać sojuszy: państwo satelickie i państwo po koncesji politycznej
  function zakazSojuszu(stan, a, b) {
    for (const x of [a, b]) {
      if (Z.patron(stan, x)) return `${stan.narody[x].nazwa} to państwo satelickie – nie zawiera sojuszy.`;
      if (Z.bezSojuszy(stan, x)) return `${stan.narody[x].nazwa}: koncesja polityczna zabrania nowych sojuszy.`;
    }
    return null;
  }
  // Państwo s zostaje satelitą państwa pat (traktat pokojowy z zapisem o zależności)
  function ustanowSatelite(stan, s, pat) {
    const R = Z.ZASADY, S = stan.narody[s];
    stan.satelity = stan.satelity.filter(x => x.s !== s && !(x.s === pat && x.p === s));
    stan.satelity.push({ s, p: pat, od: stan.runda });
    for (const g of stan.sojusze) g.czlonkowie = g.czlonkowie.filter(c => c !== s);   // satelita wychodzi z sojuszy
    stan.sojusze = stan.sojusze.filter(g => g.czlonkowie.length > 1);
    // koniec wojen satelity z sojusznikami i satelitami patrona
    stan.wojny = stan.wojny.filter(w => !((w.a === s || w.b === s) && Z.wSojuszu(stan, pat, w.a === s ? w.b : w.a)));
    stan.propozycje = stan.propozycje.filter(p => !((p.od === s || p.do === s) && (p.typ === 'sojusz' || p.sojusz)));
    stan.relacje[klucz(s, pat)] = R.satelita.relacje;
    S.d.wplywy = Math.min(R.maxPoziom, S.d.wplywy + R.satelita.wplywy);
    stan.narody[pat].licz.satelity = (stan.narody[pat].licz.satelity || 0) + 1;
  }
  // Skutki koncesji wymuszonej groźbą: n = kto zyskuje, cel = kto ustąpił
  function nadajKoncesje(stan, n, cel, rodzaj) {
    const R = Z.ZASADY.koncesje, N = stan.narody[n], C = stan.narody[cel], K = Z.KONCESJE[rodzaj];
    let skutek;
    stan.koncesje = stan.koncesje.filter(x => !(x.od === cel && x.dla === n && x.typ === rodzaj));
    stan.koncesje.push({ od: cel, dla: n, typ: rodzaj, do: stan.runda + R.tury });
    if (rodzaj === 'gospodarcza') {
      const x = Object.keys(C.sur).sort((p, q) => C.sur[q] * Z.SUROWCE[q].cena - C.sur[p] * Z.SUROWCE[p].cena)[0];   // najcenniejszy zapas
      const ile = Math.min(R.surowiec, Math.floor(C.sur[x]));
      if (ile > 0) { C.sur[x] -= ile; dodajSurowiec(stan, n, x, ile); }
      skutek = `${Math.round(R.podatki * 100)}% podatków przez ${R.tury} tur${ile > 0 ? ` oraz ${Z.SUROWCE[x].nazwa} – ${Z.ilosc(x, ile)}` : ''}`;
    } else if (rodzaj === 'polityczna') {
      for (const g of stan.sojusze) g.czlonkowie = g.czlonkowie.filter(c => c !== cel);
      stan.sojusze = stan.sojusze.filter(g => g.czlonkowie.length > 1);
      stan.propozycje = stan.propozycje.filter(p => !((p.od === cel || p.do === cel) && (p.typ === 'sojusz' || p.sojusz)));
      C.d.wplywy = Math.min(Z.ZASADY.maxPoziom, C.d.wplywy + R.wplywy);
      dodajUlamek(N, 'dyplomacja', R.dyplomacja);
      skutek = `zrywa sojusze i przez ${R.tury} tur nie zawrze nowych, rosną w nim obce wpływy`;
    } else {
      for (const k of Z.WOJSKA) dodajUlamek(C, k, -R.demobilizacja);
      skutek = `demobilizuje część wojsk i na ${R.tury} tur oddaje bazy`;
    }
    N.licz.koncesje = (N.licz.koncesje || 0) + 1;
    if (wazne(stan, n, cel)) wpis(stan, `📜 ${C.nazwa} ustępuje przed groźbą – ${K.nazwa.toLowerCase()} dla: ${N.nazwa} (${skutek}).`, 'wazne', [n, cel]);
  }
  // Finansowanie opozycji – rozliczane na początku tury państwa, które płaci
  function finansujOpozycje(stan, n) {
    const R = Z.ZASADY.opozycja, N = stan.narody[n];
    for (const o of stan.opozycja.filter(x => x.od === n)) {
      const C = stan.narody[o.cel], usun = () => { stan.opozycja = stan.opozycja.filter(x => x !== o); };
      if (!C.zyje) { usun(); continue; }
      if (o.r === stan.runda) continue;   // pierwsza rata zapłacona przy rozpoczęciu
      const koszt = Z.kosztOpozycji(stan, n);
      if (N.skarb < koszt) { usun(); N.raport.push(`⚠ Zabrakło pieniędzy na opozycję w państwie ${C.nazwa} – finansowanie przerwane.`); continue; }
      N.skarb = zaokr(N.skarb - koszt);
      const spadek = zaokr(R.efekt * Z.skutecznoscOpozycji(stan, n, o.cel), 1000);
      dodajUlamek(C, 'stabilnosc', -spadek);
      if (los(stan) < Z.wykrycieOpozycji(stan, n, o.cel)) {
        usun();
        Z.zmienRelacje(stan, n, o.cel, -R.relacje);
        dodajUlamek(C, 'stabilnosc', 0.5);
        wpis(stan, `🕵️ ${C.nazwa} wykrywa, że jego opozycję finansuje: ${N.nazwa}. Siatka rozbita, relacje −${R.relacje}.`, 'tajne', [n, o.cel]);
        N.raport.push(`⚠ Finansowanie opozycji w państwie ${C.nazwa} wykryte – siatka rozbita.`);
        continue;
      }
      N.raport.push(`Opozycja – ${C.nazwa}: −${Z.kasa(koszt)}, poparcie rządu ${Z.fmtDzial('stabilnosc', C.d.stabilnosc + ((C.ul || {}).stabilnosc || 0), true)}.`);
      if (C.gracz === 'czlowiek') wpis(stan, 'Opozycja rośnie w siłę – ktoś finansuje ją z zagranicy. Poparcie spada.', 'tajne', [o.cel], o.cel);
      if (C.d.stabilnosc <= R.przewrotOd && los(stan) < R.przewrot) przewrot(stan, o.cel, n);
    }
  }
  // Przewrót: opozycja przejmuje władzę i wiąże państwo ze sponsorem
  function przewrot(stan, cel, sponsor) {
    const R = Z.ZASADY.opozycja, C = stan.narody[cel], S = stan.narody[sponsor];
    stan.opozycja = stan.opozycja.filter(o => o.cel !== cel);
    stan.satelity = stan.satelity.filter(x => x.s !== cel);                       // nowy rząd zrywa zależność od patrona
    for (const g of stan.sojusze) g.czlonkowie = g.czlonkowie.filter(c => c !== cel);
    stan.sojusze = stan.sojusze.filter(g => g.czlonkowie.length > 1);
    stan.wojny = stan.wojny.filter(w => !((w.a === cel && w.b === sponsor) || (w.a === sponsor && w.b === cel)));
    stan.relacje[klucz(cel, sponsor)] = R.poPrzewrocie;
    C.d.stabilnosc = Math.max(C.d.stabilnosc, -1); C.ul.stabilnosc = 0;
    C.d.wplywy = Math.min(Z.ZASADY.maxPoziom, C.d.wplywy + 2);
    S.licz.ops++; S.licz.przewroty = (S.licz.przewroty || 0) + 1;
    wpis(stan, `🔥 Przewrót: ${C.nazwa} – władzę przejmuje opozycja opłacana przez: ${S.nazwa}. Nowy rząd zrywa sojusze i wiąże się ze sponsorem (relacje +${R.poPrzewrocie}).`, 'wazne', [cel, sponsor]);
  }

  // Złamanie paktu o nieagresji: wypowiedzenie wojny mimo paktu kosztuje poparcie w kraju i zaufanie innych mocarstw
  function zlamPakt(stan, n, cel) {
    const R = Z.ZASADY.pakt, N = stan.narody[n];
    stan.pakty = stan.pakty.filter(x => !((x.a === n && x.b === cel) || (x.a === cel && x.b === n)));
    N.d.stabilnosc = Math.max(Z.ZASADY.minStabilnosc, N.d.stabilnosc - R.stabilnosc);
    for (const x of Z.scen(stan).grywalne || []) if (x !== n && x !== cel && stan.narody[x].zyje) Z.zmienRelacje(stan, n, x, -R.opinia);
    wpis(stan, `💥 ${N.nazwa} łamie pakt o nieagresji z: ${stan.narody[cel].nazwa}! Poparcie w kraju −${R.stabilnosc * 5}%, mocarstwa tracą zaufanie (relacje −${R.opinia}).`, 'wazne', [n, cel]);
  }
  function wypowiedzWojne(stan, a, b) {
    const A = stan.narody[a], B = stan.narody[b];
    if (Z.zalezne(stan, a, b)) {
      const bunt = Z.patron(stan, a) === b;
      stan.satelity = stan.satelity.filter(x => !((x.s === a && x.p === b) || (x.s === b && x.p === a)));
      wpis(stan, bunt ? `✊ ${A.nazwa} wypowiada posłuszeństwo – wojna o niepodległość przeciw: ${B.nazwa}!` : `${A.nazwa} zrywa układ ze swoim państwem satelickim: ${B.nazwa}.`, 'wazne', [a, b]);
    } else if (Z.wSojuszu(stan, a, b)) {
      opuscSojusze(stan, a, b);
      wpis(stan, `${A.nazwa} łamie sojusz z: ${B.nazwa}!`, 'wazne', [a, b]);
    }
    const zacznij = (x, y) => {
      stan.wojny.push({ a: x, b: y, od: stan.runda, postep: 0 });
      stan.relacje[klucz(x, y)] = -100;
      usunUmowe(stan, x, y);
      stan.przywileje = stan.przywileje.filter(p => !((p.od === x && p.dla === y) || (p.od === y && p.dla === x)));
      stan.propozycje = stan.propozycje.filter(p => !((p.od === x && p.do === y) || (p.od === y && p.do === x)));
    };
    zacznij(a, b);
    wpis(stan, `⚔ ${A.nazwa} wypowiada wojnę: ${B.nazwa}.`, 'wazne', [a, b]);
    if (!(A.casus && A.casus[b] >= stan.runda)) A.d.stabilnosc = Math.max(Z.ZASADY.minStabilnosc, A.d.stabilnosc - 1);   // odrzucone ultimatum = powód do wojny, poparcie nie spada
    // sojusznicy obrońcy przystępują do wojny (sojusze obronne; także patron i państwa satelickie)
    for (const s of Z.sojusznicy(stan, b)) {
      if (s === a || Z.wWojnie(stan, s, a) || Z.wSojuszu(stan, s, a)) continue;
      zacznij(s, a);
      wpis(stan, `${stan.narody[s].nazwa} dotrzymuje sojuszu i wypowiada wojnę: ${A.nazwa}.`, 'wazne', [s, a]);
    }
    for (const x in stan.narody) if (x !== a && x !== b && stan.narody[x].zyje && Z.relacja(stan, x, b) > 20) Z.zmienRelacje(stan, x, a, -10);
  }

  // ---- Wojny: co rundę przesuwa się front, przy 100 punktach pada terytorium -----
  function rozstrzygnijWojny(stan) {
    const W = Z.ZASADY.wojna;
    for (const w of stan.wojny.slice()) {
      if (!stan.wojny.includes(w)) continue;
      const P = Z.ZASADY.pozycyjna;
      w.postep = zaokr(w.postep + ruchFrontu(stan, w, 1 - W.los + 2 * W.los * los(stan), 1 - W.los + 2 * W.los * los(stan)));
      // postawy: natarcie kosztuje żołnierzy; w obronie rosną okopy (chyba że w tej turze był szturm), poza obroną słabną
      for (const k of ['a', 'b']) {
        const p = w['p' + k] || 'rownowaga', X = stan.narody[w[k]];
        if (p === 'natarcie') { dodajUlamek(X, 'wojsko', -P.straty); w['o' + k] = 0; }
        else if (p === 'obrona') { if (w['s' + k] !== stan.runda) w['o' + k] = Math.min(P.okopyMax, (w['o' + k] || 0) + 1); }
        else w['o' + k] = Math.max(0, (w['o' + k] || 0) - 1);
      }
      if (w.postep >= 100) zdobycz(stan, w, w.a, w.b);
      else if (w.postep <= -100) zdobycz(stan, w, w.b, w.a);
      // zmęczenie wojną
      if (stan.wojny.includes(w) && (stan.runda - w.od) % W.zmeczenie === W.zmeczenie - 1) {
        for (const x of [w.a, w.b]) stan.narody[x].d.stabilnosc = Math.max(Z.ZASADY.minStabilnosc, stan.narody[x].d.stabilnosc - 1);
      }
    }
  }
  function zdobycz(stan, w, zw, prz) {
    const ZW = stan.narody[zw], P = stan.narody[prz];
    w.postep = 0; w.oa = 0; w.ob = 0;   // nowa linia frontu – okopy trzeba budować od nowa
    // terytorium przegranego przy granicy zwycięzcy: najpierw lądem, stolica na końcu (to samo, które było okupowane w miarę postępów frontu)
    const c = Z.celFrontu(stan, zw, prz), najl = c ? c.cel : null;
    if (!najl) {
      const kw = zaokr(P.skarb * Z.ZASADY.wojna.kontrybucja);
      P.skarb = zaokr(P.skarb - kw); ZW.skarb = zaokr(ZW.skarb + kw);
      P.d.stabilnosc = Math.max(Z.ZASADY.minStabilnosc, P.d.stabilnosc - 1);
      // Bez wspólnej granicy nie ma terytorium do zajęcia, więc wygrana na froncie kończy wojnę:
      // pokonany kapituluje, płaci kontrybucję i zostaje państwem satelickim zwycięzcy.
      stan.wojny = stan.wojny.filter(x => x !== w);
      ustanowSatelite(stan, prz, zw);
      wpis(stan, `🏳 ${P.nazwa} kapituluje – wojnę wygrywa: ${ZW.nazwa}. Kontrybucja ${Z.kasa(kw)}; ${P.nazwa} zostaje państwem satelickim (patron: ${ZW.nazwa}).`, 'wazne', [zw, prz]);
      return;
    }
    const odzysk = stan.t[najl].r === zw;
    wpis(stan, `${ZW.nazwa} ${odzyskuje(odzysk)}: ${Z.nazwaT(stan, najl)}${odzysk ? '' : ' (' + P.nazwa + ')'}.`, 'wojna', [zw, prz]);
    zmienWlasciciela(stan, najl, zw);
  }
  const odzyskuje = o => (o ? 'odzyskuje' : 'zdobywa');

  function zmienWlasciciela(stan, t, nowy) {
    const T = stan.t[t], stary = T.w, S = stan.narody[stary];
    T.w = nowy;
    stan.narody[nowy].licz.zdobyte++;
    stan.inwestycje = stan.inwestycje.filter(i => i.t !== t);   // firmy zagraniczne na zdobytej ziemi przepadają
    stracBudynki(stan, stary, t, nowy);
    // kontrybucja: część skarbca pokonanego
    const kw = zaokr(S.skarb * Z.ZASADY.lupy.skarb);
    if (kw > 0) { S.skarb = zaokr(S.skarb - kw); stan.narody[nowy].skarb = zaokr(stan.narody[nowy].skarb + kw); wpis(stan, `${stan.narody[nowy].nazwa} bierze kontrybucję od: ${S.nazwa} – ${Z.kasa(kw)}.`, 'wojna', [nowy, stary]); }
    S.d.stabilnosc = Math.max(Z.ZASADY.minStabilnosc, S.d.stabilnosc - 1);
    const reszta = Z.terytoriaNarodu(stan, stary);
    if (!reszta.length) { upadek(stan, stary, nowy); return; }
    if (S.stolica === t) {
      S.stolica = reszta.sort((a, b) => (stan.t[b].r === stary) - (stan.t[a].r === stary) || (a < b ? -1 : 1))[0];
      wpis(stan, `${S.nazwa} traci stolicę! Nowa siedziba rządu: ${Z.nazwaT(stan, S.stolica)}.`, 'wazne', [stary]);
    }
  }

  // Gospodarz przejmuje cudze firmy, gdy wybuchła między nimi wojna albo relacje bardzo się popsuły
  function nacjonalizuj(stan) {
    const R = Z.ZASADY.inwestycje;
    for (const i of stan.inwestycje.slice()) {
      if (!stan.narody[i.od].zyje || !stan.narody[i.w].zyje) { stan.inwestycje.splice(stan.inwestycje.indexOf(i), 1); continue; }
      if (!Z.wWojnie(stan, i.od, i.w) && Z.relacja(stan, i.od, i.w) > R.nacjonalizacja) continue;
      stan.inwestycje.splice(stan.inwestycje.indexOf(i), 1);
      const G = stan.narody[i.w];
      if (stan.t[i.t] && stan.t[i.t].w === i.w && !(i.za > 0)) { G.bud.firma++; G.obiekty.push({ typ: 'firma', s: null, t: i.t, p: i.p, poz: 2 }); }
      wpis(stan, `🏭 ${G.nazwa} nacjonalizuje firmę zagraniczną – traci ją: ${stan.narody[i.od].nazwa}.`, 'wazne', [i.od, i.w]);
    }
  }
  function upadek(stan, n, zwyciezca) {
    const N = stan.narody[n];
    N.zyje = false;
    if (zwyciezca) {
      // zdobywca całego państwa bierze resztę skarbca, zapasy i złoto z banku
      stan.narody[zwyciezca].skarb = zaokr(stan.narody[zwyciezca].skarb + N.skarb);
      for (const x in N.sur) { const ile = Math.floor(N.sur[x] + (x === 'zloto' ? N.bank.ile : 0)); if (ile > 0) dodajSurowiec(stan, zwyciezca, x, ile); N.sur[x] = 0; }
      N.bank = { ile: 0, premia: 0 };
    }
    N.skarb = 0;
    stan.wojny = stan.wojny.filter(w => w.a !== n && w.b !== n);
    stan.propozycje = stan.propozycje.filter(p => p.od !== n && p.do !== n);
    stan.umowy = stan.umowy.filter(u => u.a !== n && u.b !== n);
    stan.przywileje = stan.przywileje.filter(p => p.od !== n && p.dla !== n);
    stan.blokady = stan.blokady.filter(b => b.kto !== n && b.cel !== n);
    stan.blokadyMorskie = stan.blokadyMorskie.filter(b => b.kto !== n && b.cel !== n);
    stan.blokadySzlakow = stan.blokadySzlakow.filter(b => b.kto !== n);
    stan.inwestycje = stan.inwestycje.filter(i => i.od !== n && i.w !== n);
    stan.satelity = stan.satelity.filter(x => x.s !== n && x.p !== n);
    stan.koncesje = stan.koncesje.filter(x => x.od !== n && x.dla !== n);
    stan.opozycja = stan.opozycja.filter(o => o.od !== n && o.cel !== n);
    for (const g of stan.sojusze) g.czlonkowie = g.czlonkowie.filter(c => c !== n);
    stan.sojusze = stan.sojusze.filter(g => g.czlonkowie.length > 1);
    wpis(stan, `${N.nazwa} przestaje istnieć – całe terytorium zajęte${zwyciezca ? ' przez: ' + stan.narody[zwyciezca].nazwa : ''}.`, 'wazne', [n]);
    const i = stan.kolejnosc.indexOf(n);
    if (i >= 0) { stan.kolejnosc.splice(i, 1); if (i < stan.kolej) stan.kolej--; }
  }

  // ---- Zadania ---------------------------------------------------------------------
  // Każde mocarstwo dostaje na początku jedno zadanie główne (30 pkt) i kilka małych (ok. 10 pkt). Kto pierwszy
  // uzbiera ZASADY.zadania.cel punktów, wygrywa. Małe zadanie można wymienić za pieniądze – każda wymiana jest droższa.
  // Opis zadania: nowe(stan, n, N) losuje parametry (albo null, gdy zadanie nie pasuje do państwa),
  // czesci(stan, n, N, z) zwraca warunki: { opis, jest, cel } – zadanie jest wykonane, gdy każde jest ≥ cel.
  const czDzial = (N, k, cel) => ({ opis: `${Z.DZIALY[k].nazwa}: ${Z.fmtDzial(k, cel)}`, jest: N.d[k], cel, p: (N.d[k] + ((N.ul || {})[k] || 0)) / cel });
  const czZero = (N, k) => ({ opis: `${Z.DZIALY[k].nazwa}: 0%`, jest: -N.d[k], cel: 0, p: 1 - N.d[k] / 5 });
  const doDziesiatek = x => Math.ceil(x / 10) * 10;
  const morskie = N => N.licz.s_blokada + N.licz.s_konwoj + N.licz.s_blokadaSzlaku + N.licz.s_kaperstwo;
  const czLicz = (N, k, cel, opis) => ({ opis: `${opis}: ${cel}`, jest: N.licz[k], cel });
  Z.ZADANIA = {
    // Zadania główne (30 pkt): każde wymaga rozwoju państwa ORAZ działań wojskowych.
    // „operacje bojowe” = udane: rajd, blokada morska, przechwycenie transportu, nalot z zaskoczenia, desant albo działanie wojenne
    duze: {
      gospodarka:  { pkt: 30, nazwa: 'Potęga gospodarcza', nowe: () => ({}), czesci: (stan, n, N) => [czDzial(N, 'gospodarka', 10), { opis: 'Firmy: 2', jest: N.bud.firma, cel: 2 }, czLicz(N, 'bojowe', 6, 'Udane operacje bojowe')] },
      armia:       { pkt: 30, nazwa: 'Machina wojenna', nowe: () => ({}), czesci: (stan, n, N) => [czDzial(N, 'wojsko', 6), czDzial(N, 'flota', 4), czDzial(N, 'lotnictwo', 4), czLicz(N, 'bojowe', 8, 'Udane operacje bojowe')] },
      wywiad:      { pkt: 30, nazwa: 'Imperium wywiadu', nowe: () => ({}), czesci: (stan, n, N) => [czDzial(N, 'wywiadZ', 8), czDzial(N, 'wywiadW', 6), czLicz(N, 'ops', 5, 'Udane operacje tajne'), czLicz(N, 's_zwiad', 3, 'Udane zwiady lotnicze'), czLicz(N, 'bojowe', 3, 'Udane operacje bojowe')] },
      technologia: { pkt: 30, nazwa: 'Lider technologii', nowe: () => ({}), czesci: (stan, n, N) => [czDzial(N, 'technologia', 9), { opis: 'Elektrownia: 1', jest: N.bud.elektrownia, cel: 1 }, czLicz(N, 'bojowe', 6, 'Udane operacje bojowe')] },
      dyplomacja:  { pkt: 30, nazwa: 'Hegemon dyplomacji', nowe: () => ({}), czesci: (stan, n, N) => [czDzial(N, 'dyplomacja', 9), { opis: 'Umowy handlowe naraz: 5', jest: Z.umowyNarodu(stan, n).length, cel: 5 }, czLicz(N, 's_misja', 6, 'Misje stabilizacyjne'), czLicz(N, 'bojowe', 4, 'Udane operacje bojowe')] },
      lad:         { pkt: 30, nazwa: 'Państwo wzorowe', nowe: () => ({}), czesci: (stan, n, N) => [czDzial(N, 'stabilnosc', 9), czDzial(N, 'wywiadW', 6), czZero(N, 'korupcja'), czZero(N, 'wplywy'), czLicz(N, 's_misja', 4, 'Misje stabilizacyjne'), czLicz(N, 'bojowe', 5, 'Udane operacje bojowe')] },
      // tylko dla ludzi: komputer nie zaczyna wojen dla zadania
      podboj:      { pkt: 30, nazwa: 'Zdobywca',
        nowe: (stan, n, N) => (N.gracz === 'czlowiek' && Z.sasiedniNarody(stan, n).length ? { start: Z.terytoriaNarodu(stan, n).length } : null),
        czesci: (stan, n, N, z) => [{ opis: 'Zajęte obce terytoria: 3', jest: Z.terytoriaNarodu(stan, n).length - z.start, cel: 3 }] }
    },
    // Małe zadania (8–12 pkt). woj: true = zadanie wojskowe – każde państwo dostaje co najmniej dwa takie.
    male: {
      bojowe: { nazwa: 'Siły specjalne', woj: true,
        nowe: (stan, n, N) => ({ start: N.licz.bojowe, pkt: 12 }),
        czesci: (stan, n, N, z) => [{ opis: 'Przeprowadź 3 udane operacje bojowe (rajd, blokada, przechwycenie, nalot, desant, działanie wojenne)', jest: N.licz.bojowe - z.start, cel: 3 }] },
      rajdy: { nazwa: 'Komandosi', woj: true,
        nowe: (stan, n, N) => ({ start: N.licz.s_rajd, pkt: 10 }),
        czesci: (stan, n, N, z) => [{ opis: 'Przeprowadź 2 udane rajdy komandosów', jest: N.licz.s_rajd - z.start, cel: 2 }] },
      blokada: { nazwa: 'Panowanie na morzu', woj: true,
        nowe: (stan, n, N) => ({ start: morskie(N), pkt: 10 }),
        czesci: (stan, n, N, z) => [{ opis: 'Przeprowadź 2 udane operacje floty (blokada portów lub szlaku, przechwycenie transportu, przejmowanie statków)', jest: morskie(N) - z.start, cel: 2 }] },
      naloty: { nazwa: 'Uderzenie z powietrza', woj: true,
        nowe: (stan, n, N) => ({ start: N.licz.s_bombowce, pkt: 12 }),
        czesci: (stan, n, N, z) => [{ opis: 'Przeprowadź 2 udane naloty z zaskoczenia', jest: N.licz.s_bombowce - z.start, cel: 2 }] },
      misje: { nazwa: 'Błękitne hełmy', woj: true,
        nowe: (stan, n, N) => ({ start: N.licz.s_misja, pkt: 8 }),
        czesci: (stan, n, N, z) => [{ opis: 'Wyślij 4 misje stabilizacyjne', jest: N.licz.s_misja - z.start, cel: 4 }] },
      zwiady: { nazwa: 'Oczy na niebie', woj: true,
        nowe: (stan, n, N) => ({ start: N.licz.s_zwiad, pkt: 8 }),
        czesci: (stan, n, N, z) => [{ opis: 'Przeprowadź 3 udane zwiady lotnicze', jest: N.licz.s_zwiad - z.start, cel: 3 }] },
      rozwoj: { nazwa: 'Reforma',
        nowe(stan, n, N) {
          const k = wybierz(stan, Object.keys(Z.DZIALY).filter(x => !Z.DZIALY[x].minus && N.d[x] <= Z.ZASADY.maxPoziom - 4));
          return k ? { k, start: N.d[k], cel: N.d[k] + 4, pkt: N.d[k] + 4 >= 7 ? 12 : 10 } : null;
        },
        czesci: (stan, n, N, z) => [{ opis: `${Z.DZIALY[z.k].nazwa}: rozwiń do ${Z.fmtDzial(z.k, z.cel)}`, jest: N.d[z.k] - z.start, cel: z.cel - z.start, p: (N.d[z.k] + ((N.ul || {})[z.k] || 0) - z.start) / (z.cel - z.start) }] },
      zapas: { nazwa: 'Rezerwy strategiczne',
        nowe(stan, n, N) { const s = wybierz(stan, ['uran', 'rzadkie', 'kobalt'].filter(x => N.sur[x] < 5)); return s ? { s, cel: 20, pkt: 10 } : null; },
        czesci: (stan, n, N, z) => [{ opis: `Zgromadź w magazynie: ${Z.SUROWCE[z.s].nazwa} – ${Z.ilosc(z.s, z.cel)}`, jest: N.sur[z.s], cel: z.cel }] },
      operacje: { nazwa: 'Tajna wojna',
        nowe: (stan, n, N) => ({ start: N.licz.ops, pkt: 12 }),
        czesci: (stan, n, N, z) => [{ opis: 'Przeprowadź 4 udane operacje tajne', jest: N.licz.ops - z.start, cel: 4 }] },
      bank: { nazwa: 'Rezerwa złota',
        nowe: (stan, n, N) => ({ start: N.bank.ile, cel: N.bank.ile + 15, pkt: 10 }),
        czesci: (stan, n, N, z) => [{ opis: `Miej w banku złota: ${Z.ilosc('zloto', z.cel)}`, jest: N.bank.ile, cel: z.cel, p: (N.bank.ile - z.start) / (z.cel - z.start) }] },
      skarb: { nazwa: 'Pełny skarbiec',
        nowe(stan, n, N) { const cel = Math.max(300, doDziesiatek(6 * Z.podatki(stan, n).netto)); return N.skarb < cel * 0.6 ? { cel, pkt: 8 } : null; },
        czesci: (stan, n, N, z) => [{ opis: `Zgromadź w skarbcu ${Z.kasa(z.cel)}`, jest: N.skarb, cel: z.cel }] },
      programy: { nazwa: 'Program rządowy',
        nowe: (stan, n, N) => ({ start: N.licz.programy, pkt: 8 }),
        czesci: (stan, n, N, z) => [{ opis: 'Uruchom 12 tanich programów', jest: N.licz.programy - z.start, cel: 12 }] },
      podatki: { nazwa: 'Wzrost dochodów',
        nowe(stan, n) { const p = Z.podatki(stan, n).netto; return { start: p, cel: Math.ceil(p * 1.6), pkt: 10 }; },
        czesci: (stan, n, N, z) => { const p = Z.podatki(stan, n).netto; return [{ opis: `Podnieś podatki do ${Z.kasa(z.cel)} na turę`, jest: p, cel: z.cel, p: (p - z.start) / (z.cel - z.start) }]; } },
      potega: { nazwa: 'Rosnąca potęga',
        nowe(stan, n) { const p = Z.potega(stan, n); return { start: p, cel: p + 12, pkt: 10 }; },
        czesci: (stan, n, N, z) => { const p = Z.potega(stan, n); return [{ opis: `Osiągnij ${z.cel} punktów potęgi (⭐)`, jest: p, cel: z.cel, p: (p - z.start) / (z.cel - z.start) }]; } },
      relacje: { nazwa: 'Ocieplenie stosunków',
        nowe(stan, n) {
          const gr = Z.scen(stan).grywalne || Object.keys(stan.narody);
          const kto = wybierz(stan, gr.filter(x => x !== n && stan.narody[x] && stan.narody[x].zyje && !Z.wWojnie(stan, n, x) && Z.relacja(stan, n, x) < 10));
          return kto ? { kto, start: Z.relacja(stan, n, kto), cel: 45, pkt: 10 } : null;
        },
        nieaktualne: (stan, n, N, z) => !stan.narody[z.kto].zyje || Z.wWojnie(stan, n, z.kto),
        czesci: (stan, n, N, z) => { const r = Z.relacja(stan, n, z.kto); return [{ opis: `Popraw relacje z: ${stan.narody[z.kto].nazwa} do +${z.cel}`, jest: r, cel: z.cel, p: (r - z.start) / (z.cel - z.start) }]; } }
    }
  };
  // Czego zadania wymagają – w postaci, z której korzysta komputer: docelowe poziomy działów, budynki, surowce,
  // liczba operacji… (bojowe = wrogie operacje specjalne; do nich potrzebne są rozwinięte wojska)
  const WOJ = { wojsko: 3, lotnictwo: 3 };
  const POTRZEBY = {
    gospodarka: (N) => ({ d: Object.assign({ gospodarka: 10 }, WOJ), bud: { firma: 2 }, bojowe: 6 - N.licz.bojowe }),
    armia: (N) => ({ d: { wojsko: 6, flota: 4, lotnictwo: 4 }, bojowe: 8 - N.licz.bojowe }),
    wywiad: (N) => ({ d: Object.assign({ wywiadZ: 8, wywiadW: 6 }, WOJ), ops: 5 - N.licz.ops, zwiady: 3 - N.licz.s_zwiad, bojowe: 3 - N.licz.bojowe }),
    technologia: (N) => ({ d: Object.assign({ technologia: 9 }, WOJ), bud: { elektrownia: 1 }, bojowe: 6 - N.licz.bojowe }),
    dyplomacja: (N) => ({ d: Object.assign({ dyplomacja: 9 }, WOJ), umowy: 5, misje: 6 - N.licz.s_misja, bojowe: 4 - N.licz.bojowe }),
    lad: (N) => ({ d: Object.assign({ stabilnosc: 9, wywiadW: 6, korupcja: 0, wplywy: 0 }, WOJ), misje: 4 - N.licz.s_misja, bojowe: 5 - N.licz.bojowe }),
    bojowe: (N, z) => ({ d: WOJ, bojowe: 3 - (N.licz.bojowe - z.start) }),
    rajdy: (N, z) => ({ d: { wojsko: 3 }, rajd: 2 - (N.licz.s_rajd - z.start) }),
    blokada: (N, z) => ({ d: { flota: 3 }, morskie: 2 - (morskie(N) - z.start) }),
    naloty: (N, z) => ({ d: { lotnictwo: 4 }, nalot: 2 - (N.licz.s_bombowce - z.start) }),
    misje: (N, z) => ({ d: { wojsko: 1 }, misje: 4 - (N.licz.s_misja - z.start) }),
    zwiady: (N, z) => ({ d: { lotnictwo: 2 }, zwiady: 3 - (N.licz.s_zwiad - z.start) }),
    rozwoj: (N, z) => ({ d: { [z.k]: z.cel } }),
    zapas: (N, z) => ({ sur: { [z.s]: z.cel } }),
    operacje: (N, z) => ({ ops: 4 - (N.licz.ops - z.start) }),
    bank: (N, z) => ({ zloto: z.cel }),
    programy: (N, z) => ({ programy: 12 - (N.licz.programy - z.start) }),
    podatki: () => ({ d: { gospodarka: 10 } }),
    relacje: (N, z) => ({ relacje: [z.kto] })
  };
  Z.potrzebyZadan = function (stan, n) {
    const N = stan.narody[n], w = { d: {}, bud: {}, sur: {}, ops: 0, spec: 0, bojowe: 0, rajd: 0, morskie: 0, nalot: 0, misje: 0, zwiady: 0, umowy: 0, zloto: 0, programy: 0, pomoc: 0, relacje: [] };
    if (!N.zad) return w;
    for (const z of [N.zad.duze].concat(N.zad.male).filter(Boolean)) {
      const p = POTRZEBY[z.t] ? POTRZEBY[z.t](N, z) : {};
      for (const k in p.d || {}) w.d[k] = Z.DZIALY[k].minus ? Math.min(w.d[k] === undefined ? 99 : w.d[k], p.d[k]) : Math.max(w.d[k] || 0, p.d[k]);
      for (const k in p.bud || {}) w.bud[k] = Math.max(w.bud[k] || 0, p.bud[k]);
      for (const k in p.sur || {}) w.sur[k] = Math.max(w.sur[k] || 0, p.sur[k]);
      for (const k of ['ops', 'spec', 'bojowe', 'rajd', 'morskie', 'nalot', 'misje', 'zwiady', 'programy', 'pomoc']) w[k] += Math.max(0, p[k] || 0);
      w.umowy = Math.max(w.umowy, p.umowy || 0); w.zloto = Math.max(w.zloto, p.zloto || 0);
      if (p.relacje) w.relacje.push(...p.relacje);
    }
    return w;
  };
  const defZadania = z => Z.ZADANIA.duze[z.t] || Z.ZADANIA.male[z.t];
  // losuje zadanie danego rodzaju ('duze' / 'male'), które pasuje do państwa; bez = typy, których nie brać
  function noweZadanie(stan, n, rodzaj, bez, wojskowe) {
    const N = stan.narody[n], defs = Z.ZADANIA[rodzaj], typy = Object.keys(defs).filter(t => !bez.includes(t) && (wojskowe === undefined || !!defs[t].woj === wojskowe));
    while (typy.length) {
      const t = typy.splice(Math.floor(los(stan) * typy.length), 1)[0], par = defs[t].nowe(stan, n, N);
      if (par) return Object.assign({ t, pkt: defs[t].pkt, od: stan.runda }, par);
    }
    return null;
  }
  // Wszystko, co trzeba wiedzieć o zadaniu, żeby je pokazać: nazwa, opis, punkty, warunki z postępem
  Z.zadanieInfo = function (stan, n, z) {
    const D = defZadania(z), N = stan.narody[n];
    if (!D) return { nazwa: 'Zadanie usunięte z gry', pkt: z.pkt, duze: false, czesci: [], opis: 'tego zadania już nie ma – na początku tury dostaniesz inne', gotowe: false };
    const czesci = D.czesci(stan, n, N, z).map(c => Object.assign({}, c, { ok: c.jest >= c.cel, p: c.jest >= c.cel ? 1 : ogr(c.p !== undefined ? c.p : c.jest / c.cel, 0, 0.99) || 0 }));
    return { nazwa: D.nazwa, pkt: z.pkt, duze: !!Z.ZADANIA.duze[z.t], czesci, opis: czesci.map(c => c.opis).join(' · '), gotowe: czesci.every(c => c.ok) };
  };
  Z.kosztWymiany = (stan, n) => zaokr(Z.ZASADY.zadania.wymiana * Math.pow(Z.ZASADY.zadania.wzrost, stan.narody[n].zad ? stan.narody[n].zad.wymiany : 0), 1);
  Z.punktyZadan = (stan, n) => (stan.narody[n].zad ? stan.narody[n].zad.pkt : null);
  // Pierwsza tura: rozdanie małych zadań (każde innego typu). Później nowych nie ma – tylko zadanie,
  // które stało się niewykonalne (np. państwo z zadania przestało istnieć), jest za darmo zamieniane na inne.
  function uzupelnijZadania(stan, n) {
    const N = stan.narody[n], Zd = N.zad;
    if (!Zd || N.zestawy) return;
    for (let i = 0; i < Zd.male.length; i++) {
      const z = Zd.male[i], D = z && Z.ZADANIA.male[z.t];
      const zepsute = z && (!D || (D.nieaktualne && D.nieaktualne(stan, n, N, z)));   // !D = zadanie usunięte z gry (stary zapis)
      if (zepsute) N.raport.push(`🎯 Zadanie „${D ? D.nazwa : 'z poprzedniej wersji gry'}” ${D ? 'stało się niewykonalne' : 'zostało usunięte z gry'} – dostajesz inne.`);
      if (!zepsute && (z || Zd.rozdane)) continue;
      // pierwsze dwa miejsca to zadania wojskowe, reszta – pozostałe; zamiana zachowuje rodzaj
      const woj = z && D ? !!D.woj : z ? false : i < Z.ZASADY.zadania.wojskowe;
      Zd.male[i] = null;
      Zd.male[i] = noweZadanie(stan, n, 'male', Zd.male.filter(Boolean).map(x => x.t), woj);
    }
    // zadanie główne – losowane po wyborze zestawu, spośród tych, do których państwo ma daleko
    // (żeby szczęśliwy zestaw bonusów nie dawał 30 punktów za darmo)
    if (!Zd.rozdane) {
      // „daleko” = do wykonania zostało co najmniej 5 kroków rozwoju
      const daleko = t => { const p = POTRZEBY[t] ? POTRZEBY[t](N, {}).d || {} : {}, k = Object.keys(p).filter(x => !Z.DZIALY[x].minus); return !k.length || k.reduce((a, x) => a + Math.max(0, p[x] - N.d[x]), 0) >= 5; };
      const latwe = Object.keys(Z.ZADANIA.duze).filter(t => !daleko(t));
      Zd.duze = noweZadanie(stan, n, 'duze', latwe) || noweZadanie(stan, n, 'duze', []);
    }
    Zd.rozdane = true;
  }
  // Zalicza wykonane zadania; kto pierwszy uzbiera komplet punktów, wygrywa
  function sprawdzZadania(stan, n) {
    const N = stan.narody[n], Zd = N.zad, cel = Z.ZASADY.zadania.cel;
    if (!Zd || !N.zyje || N.zestawy || stan.koniec) return;
    const zalicz = z => {
      const info = Z.zadanieInfo(stan, n, z);
      if (!info.gotowe) return false;
      Zd.pkt += z.pkt;
      Zd.zrobione.push({ nazwa: info.duze ? info.nazwa : info.opis, pkt: z.pkt, r: stan.runda, duze: info.duze });
      wpis(stan, `🎯 ${N.nazwa}: wykonane zadanie${info.duze ? ' główne' : ''} „${info.duze ? info.nazwa : info.opis}” (+${z.pkt} pkt, razem ${Zd.pkt}/${cel}).`, 'zadanie', [n]);
      return true;
    };
    if (Zd.duze && zalicz(Zd.duze)) Zd.duze = null;
    Zd.male.forEach((z, i) => { if (z && zalicz(z)) Zd.male[i] = null; });
    if (Zd.pkt >= cel) {
      stan.koniec = { zwyciezca: n, powod: 'zadania', zamknieta: false };
      wpis(stan, `🏆 ${N.nazwa} wykonuje zadania warte ${Zd.pkt} punktów – zwycięstwo!`, 'wazne', [n]);
    }
  }

  // ---- Kolejność tur ---------------------------------------------------------------
  function nastepny(stan) {
    stan.kolej++;
    if (stan.kolej >= stan.kolejnosc.length) koniecRundy(stan);
  }

  // Uruchamia tury komputera, aż przyjdzie kolej człowieka (albo koniec gry).
  Z.dalej = function (stan, limitRund = 1) {
    const start = stan.runda;
    while (!(stan.koniec && stan.koniec.zamknieta)) {
      const n = Z.naTurze(stan), N = stan.narody[n];
      if (N && N.zyje) {
        Z.rozpocznijTure(stan);
        if (N.gracz === 'czlowiek') return n;
        if (global.MocarstwaAI) global.MocarstwaAI.tura(stan, n); else nastepny(stan);   // AI sama kończy turę
      } else nastepny(stan);
      if (stan.runda - start >= limitRund && !Object.values(stan.narody).some(x => x.zyje && x.gracz === 'czlowiek')) return null;
    }
    return null;
  };

  function koniecRundy(stan) {
    rozstrzygnijWojny(stan);
    // staż umów: co kilka tur partnerzy handlowi i sojusznicy zbliżają się dodatkowo
    const Rs = Z.ZASADY.staz, rocznica = od => { const wiek = stan.runda - (od || stan.runda); return wiek > 0 && wiek % Rs.co === 0; };
    for (const u of stan.umowy) if (rocznica(u.od) && !Z.wWojnie(stan, u.a, u.b)) Z.zmienRelacje(stan, u.a, u.b, Rs.relacje);
    for (const g of stan.sojusze) { if (g.od === undefined) g.od = stan.runda; if (rocznica(g.od)) for (let i = 0; i < g.czlonkowie.length; i++) for (let j = i + 1; j < g.czlonkowie.length; j++) Z.zmienRelacje(stan, g.czlonkowie[i], g.czlonkowie[j], Rs.relacje); }
    // pakty o nieagresji: relacje rosną, pakt wygasa po czasie (albo gdy strony i tak znalazły się w stanie wojny)
    for (const p of (stan.pakty || []).slice()) {
      const A = stan.narody[p.a], B = stan.narody[p.b];
      if (!A.zyje || !B.zyje || Z.wWojnie(stan, p.a, p.b)) stan.pakty = stan.pakty.filter(x => x !== p);
      else if (p.do <= stan.runda + 1) { stan.pakty = stan.pakty.filter(x => x !== p); if ([p.a, p.b].some(x => stan.narody[x].gracz === 'czlowiek')) wpis(stan, `Pakt o nieagresji wygasł: ${A.nazwa} – ${B.nazwa}.`, 'dyplomacja', [p.a, p.b]); }
      else Z.zmienRelacje(stan, p.a, p.b, Z.ZASADY.pakt.relacje + 1);   // +1 wyrównuje zwykły powrót relacji do zera
    }
    // relacje: sojusznicy i partnerzy handlowi się zbliżają, reszta powoli wraca do zera
    for (const k in stan.relacje) {
      const [a, b] = k.split('|');
      if (Z.wWojnie(stan, a, b)) continue;
      const v = stan.relacje[k];
      if (Z.wSojuszu(stan, a, b)) stan.relacje[k] = Math.min(80, v + 1);
      else if (Z.maUmowe(stan, a, b)) stan.relacje[k] = Math.min(60, v + 1);
      else if (v > 0) stan.relacje[k] = v - 1;
      else if (v < 0) stan.relacje[k] = v + 1;
    }
    for (const u of stan.umowy) if (!((klucz(u.a, u.b)) in stan.relacje)) stan.relacje[klucz(u.a, u.b)] = 1;
    // wygasanie przywilejów, blokad z umów i starych propozycji; blokady po zmianie właściciela cieśniny
    stan.przywileje = stan.przywileje.filter(p => p.do > stan.runda);
    stan.blokady = stan.blokady.filter(b => Z.kontroler(stan, b.c) === b.kto && (!b.do || b.do > stan.runda));
    stan.blokadyMorskie = stan.blokadyMorskie.filter(b => b.do > stan.runda);
    stan.blokadySzlakow = stan.blokadySzlakow.filter(b => b.do > stan.runda && stan.narody[b.kto].zyje);
    nacjonalizuj(stan);
    stan.koncesje = stan.koncesje.filter(x => x.do > stan.runda && stan.narody[x.od].zyje && stan.narody[x.dla].zyje);
    stan.satelity = stan.satelity.filter(x => stan.narody[x.s].zyje && stan.narody[x.p].zyje);
    for (const p of stan.propozycje.filter(p => p.typ === 'ultimatum' && stan.runda - p.r >= 2)) rozstrzygnij(stan, p, false);   // brak odpowiedzi na ultimatum = odmowa
    stan.propozycje = stan.propozycje.filter(p => stan.runda - p.r < 2);
    // powstania na okupowanych ziemiach państw pogrążonych w chaosie
    for (const [id, t] of Object.entries(stan.t)) {
      if (t.r === t.w) continue;
      const W = stan.narody[t.w];
      if (W.d.stabilnosc > -3 || los(stan) > 0.1) continue;
      const R = stan.narody[t.r], stary = t.w, nazwa = Z.nazwaT(stan, id);
      if (!R.zyje) {
        R.zyje = true; R.gracz = 'ai'; R.skarb = 20; R.stolica = id; R.d.stabilnosc = 0; R.tura = stan.runda;
        stan.kolejnosc.push(t.r);
        wpis(stan, `Powstanie! ${R.nazwa} odradza się w: ${nazwa}.`, 'wazne', [t.r, stary]);
      } else wpis(stan, `Powstanie w: ${nazwa} – terytorium wraca do: ${R.nazwa}.`, 'wazne', [t.r, stary]);
      t.w = t.r;
      stracBudynki(stan, stary, id);
      const reszta = Z.terytoriaNarodu(stan, stary);
      if (!reszta.length) { upadek(stan, stary, t.r); continue; }
      if (W.stolica === id) W.stolica = reszta[0];
    }
    kryzysGlobalny(stan);
    // spór graniczny między losowymi sąsiadami – źródło napięć w świecie, który zaczyna od neutralnych relacji
    if (los(stan) < Z.ZASADY.sporGraniczny) {
      const zywe = Object.keys(stan.narody).filter(n => stan.narody[n].zyje);
      const a = wybierz(stan, zywe), sasiedzi = Z.sasiedniNarody(stan, a).filter(b => !Z.wWojnie(stan, a, b) && !Z.wSojuszu(stan, a, b));
      if (sasiedzi.length) {
        const b = wybierz(stan, sasiedzi);
        Z.zmienRelacje(stan, a, b, -35);
        const wazne = [a, b].some(x => stan.narody[x].gracz === 'czlowiek' || (Z.scen(stan).grywalne || []).includes(x));
        if (wazne) wpis(stan, `Spór graniczny: ${stan.narody[a].nazwa} i ${stan.narody[b].nazwa} – relacje wyraźnie gorsze.`, 'dyplomacja', [a, b]);
      }
    }
    sprawdzZwyciestwo(stan);
    stan.runda++;
    stan.kwartal++;
    if (stan.kwartal > 4) { stan.kwartal = 1; stan.rok++; }
    ustalKolejnosc(stan);
  }

  function sprawdzZwyciestwo(stan) {
    if (stan.koniec) return;
    const ludzie = Object.keys(stan.narody).filter(n => stan.narody[n].gracz === 'czlowiek');
    const zywi = ludzie.filter(n => stan.narody[n].zyje);
    for (const n of Object.keys(stan.narody)) sprawdzZadania(stan, n);   // np. ziemie zdobyte po rozstrzygnięciu wojen
    if (stan.koniec) return;
    if (ludzie.length && !zywi.length) {
      stan.koniec = { zwyciezca: null, powod: 'porazka', zamknieta: true };
      wpis(stan, 'Wszystkie państwa graczy upadły. Koniec gry.', 'wazne');
    } else if (ludzie.length > 1 && zywi.length === 1) {
      stan.koniec = { zwyciezca: zywi[0], powod: 'ostatni', zamknieta: false };
      wpis(stan, `🏆 ${stan.narody[zywi[0]].nazwa} – ostatni gracz na placu boju!`, 'wazne', zywi);
    }
  }

  Z.ranking = function (stan) {
    return Object.keys(stan.narody).filter(n => stan.narody[n].zyje).map(n => ({
      id: n, nazwa: stan.narody[n].nazwa, kolor: stan.narody[n].kolor, gracz: stan.narody[n].gracz,
      potega: Z.potega(stan, n), sila: Z.silaWojska(stan, n), ziemie: Z.ziemie(stan, n), d: stan.narody[n].d, zdolnosc: stan.narody[n].zdolnosc,
      zadania: stan.narody[n].zad ? stan.narody[n].zad.pkt : null
    })).sort((a, b) => (b.zadania || 0) - (a.zadania || 0) || b.potega - a.potega || b.sila - a.sila || (a.id < b.id ? -1 : 1));
  };

  global.Mocarstwa = Z;
  if (typeof module !== 'undefined') module.exports = Z;
})(typeof window !== 'undefined' ? window : globalThis);
